/* Jarvis · Project Sentience, phase II (Cognition): the knowledge graph, reasoning over it, and answer checking.
   - MedicalKnowledgeGraph: assets/graph.js (tools/graph_index.py, rebuilt from the lectures on every build). Nodes are
     subjects, lectures, cards, organisms, conditions, topics and concepts; every edge says where it comes from (the
     cards that support it, or "no card found"). Nothing here is generated: a link is a checked fact, a sentence in a
     card, or the lecture structure.
   - ReasoningEngine: mechanism chains ("how does X lead to Y": only the steps the lectures support, and the gap said
     out loud), connections ("how is X related to Y", "what is X linked to"), background topics before a subject,
     comparisons lined up attribute by attribute with "not in your lectures" where one side has nothing, and
     "where is that from?". Bounded: at most 3 steps, at most 400 nodes looked at.
   - ResponseVerifier: every line of a graph answer carries its source cards; a line with none is marked
     "source not found". If the lectures don't support an answer, Jarvis says so instead of filling the gap.
   - Hybrid retrieval (JX.retrieve): BM25 over the cards, with medical synonyms and the graph's names, for questions the
     first search can't place. No embeddings (there is no on-device model): synonyms and the graph stand in for them.
   Educational only: not advice about real patients. Tests: prototypes/sentience/tests.js. */
(function () {
  'use strict';
  var C = window.JXCORE, JX = window.JX;
  if (!C || !JX) return;
  var H = C.H, esc = C.esc;
  var G = null, N = {}, OUT = {}, IN = {}, NAME = {}, last = null;
  var REL_NAME = { causes: 'causes', manifests_as: 'shows as', investigated_by: 'is tested by', managed_by: 'is treated with', transmitted_by: 'spreads by',
    located_in: 'lives in', produces: 'makes', affects: 'affects', associated_with: 'appears with', differentiates_from: 'is told apart from', described_in: 'is in', part_of: 'is part of' };
  var REL_ROW = [['located_in', 'Where'], ['transmitted_by', 'Spread'], ['produces', 'Toxin / mechanism'], ['causes', 'Causes'], ['manifests_as', 'Findings'], ['investigated_by', 'Tests'], ['managed_by', 'Treatment'], ['affects', 'Who']];
  var MAXD = 3, MAXV = 400;

  function nrm(s) { return JX.nrm ? JX.nrm(s) : String(s || '').toLowerCase(); }
  function index() {
    G = window.GRAPH; N = {}; OUT = {}; IN = {}; NAME = {};
    G.nodes.forEach(function (n) { var o = { id: n[0], type: n[1], label: n[2], syn: n[3] || [], sub: n[4], src: n[5] || [], kind: n[6] || '' }; N[o.id] = o; OUT[o.id] = []; IN[o.id] = [];
      if (o.type !== 'card') [nrm(o.label)].concat(o.syn).forEach(function (s) { if (s && s.length >= 2) (NAME[s] = NAME[s] || []).push(o.id); }); });
    G.edges.forEach(function (e) { var o = { a: e[0], rel: e[1], b: e[2], src: e[3] || [], prov: e[4], ev: e[5] || '', q: e[6] || '' }; if (OUT[o.a]) OUT[o.a].push(o); if (IN[o.b]) IN[o.b].push(o); });
  }
  function ready() { return !!G; }
  function load(cb) {
    if (G) { cb(true); return; }
    C.needJs('assets/graph.js', function () { return !!window.GRAPH; }, function (ok) { if (ok && !G) index(); cb(!!ok); });
  }
  function out(id, rel) { return (OUT[id] || []).filter(function (e) { return !rel || e.rel === rel; }); }
  function inn(id, rel) { return (IN[id] || []).filter(function (e) { return !rel || e.rel === rel; }); }
  function find(phrase) {   // node ids for a name: an entity first (via the brain's names), then the graph's own names
    var p = nrm(phrase).replace(/^(the|a|an)\s+/, '');
    if (!p) return [];
    var es = JX.findEnts ? JX.findEnts(p) : [], ids = es.map(function (e) { return 'ent:' + e.id; }).filter(function (id) { return N[id]; });
    if (ids.length) return ids;
    if (NAME[p]) {   // "jaundice" is also a tag of other topics, but it names several kinds of jaundice: ask which
      if (NAME[p].every(function (id) { return N[id].type === 'concept'; }) && findPart(p).filter(function (id) { return N[id].type !== 'concept'; }).length > 1) return [];
      return NAME[p].slice();
    }
    var ps = p.replace(/(es|s)$/, ''); if (NAME[ps]) return NAME[ps].slice();
    return [];
  }
  function findPart(phrase) {   // nodes whose name holds every word of the phrase ("jaundice" → haemolytic, obstructive, neonatal jaundice)
    var p = nrm(phrase).replace(/^(the|a|an)\s+/, ''), ws = p.split(' ').filter(function (w) { return w.length > 2; }), out1 = [];
    if (!ws.length) return out1;
    Object.keys(N).forEach(function (id) { var n = N[id]; if (n.type === 'card' || n.type === 'lecture' || n.type === 'subject') return;
      var all = [nrm(n.label)].concat(n.syn).join(' | '); if (ws.every(function (w) { return new RegExp('(^|[^a-z])' + w + '(s|es)?([^a-z]|$)').test(all); })) out1.push(id); });
    var real = out1.filter(function (id) { return N[id].type !== 'concept'; }); if (real.length > 1) out1 = out1.filter(function (id) { return N[id].type !== 'concept' || nrm(N[id].label) !== p; });
    return out1.sort(function (a, b) { var ta = N[a].type === 'concept' ? 1 : 0, tb = N[b].type === 'concept' ? 1 : 0; return ta - tb || N[a].label.length - N[b].label.length; }).slice(0, 5);
  }
  function pick1(phrase, cb) {   // one node for a phrase, asking back when several fit; cb(id) or nothing
    var ids = find(phrase);
    if (ids.length) { cb(ids[0]); return; }
    var part = findPart(phrase);
    if (part.length === 1) { cb(part[0]); return; }
    if (!part.length) { C.reply('I don\'t know "' + phrase + '" from your lectures.'); return; }
    JX.askBack('"' + phrase + '" fits ' + part.length + ' things in your lectures. Which one?', part.map(label), function (i) { if (i >= 0) cb(part[i]); else C.reply('Okay.'); });
  }
  function label(id) { var n = N[id]; return n ? n.label : id; }
  function entOf(id) { return id.indexOf('ent:') === 0 && JX.ent ? JX.ent(id.slice(4)) : null; }

  /* ---------- traversal (bounded) ---------- */
  var CAUSAL = { causes: 1, produces: 1, manifests_as: 1 };
  function path(a, b, rels, maxd) {   // shortest chain of edges a → … → b using rels (both directions allowed for associations)
    maxd = Math.min(maxd || MAXD, MAXD);
    var prev = {}, q = [a], depth = {}, seen = 0; depth[a] = 0; prev[a] = null;
    while (q.length && seen < MAXV) {
      var x = q.shift(); seen++;
      if (x === b) break;
      if (depth[x] >= maxd) continue;
      out(x).forEach(function (e) { if ((!rels || rels[e.rel]) && !(e.b in depth)) { depth[e.b] = depth[x] + 1; prev[e.b] = e; q.push(e.b); } });
    }
    if (!(b in depth)) return null;
    var chain = [], y = b; while (prev[y]) { chain.unshift(prev[y]); y = prev[y].a; }
    return chain;
  }
  function facts(id) { var o = {}; out(id).forEach(function (e) { if (REL_NAME[e.rel] && e.rel !== 'described_in' && e.rel !== 'part_of') (o[e.rel] = o[e.rel] || []).push(e); }); return o; }
  function partners(id) {   // "the other one": comparison cards first, then shared cards, then the most similar facts
    var out1 = [], seenP = {}, mine = targets(id), kind = (N[id] || {}).type;
    function add(o, s, why) { if (o === id || seenP[o] || !N[o] || (N[o].type !== kind)) return; seenP[o] = 1; out1.push({ id: o, s: s, why: why }); }
    out(id, 'differentiates_from').concat(inn(id, 'differentiates_from')).forEach(function (e) { add(e.a === id ? e.b : e.a, .9, 'your lectures compare them'); });
    var sims = [];
    Object.keys(N).forEach(function (o) {
      if (o === id || N[o].type !== kind || seenP[o]) return;
      var t = targets(o), sh = 0; Object.keys(mine).forEach(function (k) { if (t[k]) sh++; });
      var un = Object.keys(mine).length + Object.keys(t).length - sh;
      if (sh >= 2) sims.push({ id: o, j: sh / (un || 1), sh: sh });
    });
    sims.sort(function (x, y) { return y.j - x.j; }).slice(0, 4).forEach(function (x) { add(x.id, .4 + .5 * x.j, x.sh + ' shared facts'); });
    out(id, 'associated_with').concat(inn(id, 'associated_with')).forEach(function (e) { add(e.a === id ? e.b : e.a, .45, 'named together on a card'); });
    return out1.sort(function (x, y) { return y.s - x.s; });
  }
  function targets(id) { var t = {}; out(id).forEach(function (e) { if (e.rel !== 'described_in' && e.rel !== 'part_of' && e.rel !== 'associated_with') t[e.rel + '>' + e.b] = 1; }); return t; }

  /* ---------- ResponseVerifier ---------- */
  function srcHtml(src) {   // the cards behind a line, tap to open; none: said plainly
    if (!src || !src.length) return ' <span class="jg-nosrc" title="No card in your lectures says this in these words">source not found</span>';
    return src.slice(0, 2).map(function (k) { var cd = JX.card(k); return cd ? JX.link(cd.l.id, k, cd.c.t + (cd.c.ref ? ' · ' + cd.c.ref : '')) : ''; }).join('');
  }
  function verify(lines) {   // [{text, src}] → {html, say, sourced, total}
    var sourced = 0, h = '<ul class="jg-lines">', s = [];
    lines.forEach(function (l) { if (l.src && l.src.length) sourced++; h += '<li>' + esc(l.text) + srcHtml(l.src) + '</li>'; s.push(l.text); });
    h += '</ul>';
    return { html: h, say: s.join('. ') + '.', sourced: sourced, total: lines.length };
  }
  function answer(title, sub, lines, note) {
    var v = verify(lines), all = [];
    lines.forEach(function (l) { (l.src || []).forEach(function (k) { if (all.indexOf(k) < 0) all.push(k); }); });
    last = { title: title, src: all, lines: lines, t: Date.now() };
    C.replyHtml('<div class="jv-ans jg-ans"><b class="jv-at">' + esc(title) + '</b>' + (sub ? '<small class="jv-as">' + esc(sub) + '</small>' : '') + v.html +
      (note ? '<p class="jg-note">' + esc(note) + '</p>' : '') + '<small class="jg-ver">' + v.sourced + ' of ' + v.total + ' line' + (v.total === 1 ? '' : 's') + ' backed by a card · from your lectures, for study only</small></div>',
      title + '. ' + v.say + (note ? ' ' + note : ''));
    return v;
  }
  function edgeLine(e, from) {   // one edge as a sentence
    var a = from === e.b ? e.b : e.a, b = a === e.a ? e.b : e.a, back = a !== e.a;
    var verb = back ? ({ causes: 'is caused by', investigated_by: 'is a test for', managed_by: 'treats', located_in: 'is the site of', transmitted_by: 'spreads', produces: 'is made by', manifests_as: 'is a finding in', affects: 'is affected by' })[e.rel] || REL_NAME[e.rel] : REL_NAME[e.rel];
    return { text: cap(label(a)) + ' ' + verb + ' ' + label(b) + (e.q ? ' (' + e.q + ')' : ''), src: e.src, prov: e.prov };
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  /* ---------- reasoning ---------- */
  function mechanism(aId, bId) {
    var p = path(aId, bId, CAUSAL, 3) || path(aId, bId, null, 3);
    if (!p) { answer('How ' + label(aId) + ' and ' + label(bId) + ' connect', '', [], 'Your lectures don\'t connect ' + label(aId) + ' and ' + label(bId) + '. I won\'t guess a link.'); return; }
    var lines = p.map(function (e) { return edgeLine(e, e.a); }), note = '';
    var causal = p.every(function (e) { return CAUSAL[e.rel]; });
    if (p.length === 1 && causal && !p[0].ev) note = 'Your lectures state this link but don\'t explain the steps in between; I won\'t invent them.';
    else if (!causal) note = 'Some steps are links (where it lives, tests, cards named together), not causes. Don\'t read them as a mechanism.';
    else if (p.some(function (e) { return e.q === 'may'; })) note = 'One step is a "may": it doesn\'t always happen.';
    p.forEach(function (e) { if (e.ev && e.prov === 'text') lines.push({ text: 'The card says: "' + e.ev.replace(/\s+/g, ' ').slice(0, 160) + '"', src: e.src }); });
    answer('From ' + label(aId) + ' to ' + label(bId), p.length + ' step' + (p.length === 1 ? '' : 's') + ' in your lectures', lines, note);
  }
  function connections(id) {
    var f = facts(id), lines = [];
    REL_ROW.forEach(function (r) { (f[r[0]] || []).slice(0, 4).forEach(function (e) { lines.push(edgeLine(e, id)); }); });
    inn(id, 'causes').slice(0, 5).forEach(function (e) { lines.push(edgeLine(e, id)); });
    inn(id, 'investigated_by').concat(inn(id, 'managed_by')).slice(0, 4).forEach(function (e) { lines.push(edgeLine(e, id)); });
    var ps = partners(id).slice(0, 2);
    ps.forEach(function (p) { lines.push({ text: 'Often confused with ' + label(p.id) + ' (' + p.why + ')', src: (out(id, 'differentiates_from').concat(inn(id, 'differentiates_from')).filter(function (e) { return e.a === p.id || e.b === p.id; })[0] || {}).src || [] }); });
    if (!lines.length) { answer(label(id), 'Connections', [], 'Your lectures don\'t link ' + label(id) + ' to anything else yet.'); return; }
    answer(label(id) + ': its links', lines.length + ' link' + (lines.length === 1 ? '' : 's') + ' in your lectures', lines.slice(0, 12));
  }
  function related(aId, bId) {
    var direct = out(aId).concat(inn(aId)).filter(function (e) { return (e.a === bId || e.b === bId) && e.rel !== 'described_in'; });
    if (direct.length) { answer(label(aId) + ' and ' + label(bId), 'How they are linked', direct.map(function (e) { return edgeLine(e, aId); })); return; }
    var shared = [], fa = targets(aId), fb = targets(bId);
    Object.keys(fa).forEach(function (k) { if (fb[k]) { var p = k.split('>'); shared.push({ text: 'Both: ' + (REL_NAME[p[0]] || p[0]) + ' ' + label(p[1]), src: out(aId).filter(function (e) { return e.rel === p[0] && e.b === p[1]; })[0].src }); } });
    if (shared.length) { answer(label(aId) + ' and ' + label(bId), 'What they share', shared.slice(0, 8)); return; }
    mechanism(aId, bId);
  }
  function background(id) {   // the lectures to know first: the topic lectures of where it lives, and of its subject
    var lines = [], seenL = {};
    out(id, 'located_in').forEach(function (e) { out(e.b, 'described_in').forEach(function (d) { var t = N[d.b]; if (t && !seenL[d.b]) { seenL[d.b] = 1; lines.push({ text: 'Know ' + t.label + ' first: ' + label(id) + ' lives in ' + label(e.b), src: t.src.slice(0, 1) }); } }); });
    out(id, 'causes').forEach(function (e) { var ent = entOf(e.b); if (ent) lines.push({ text: 'Then ' + ent.sh + ', which it causes', src: e.src }); });
    if (!lines.length) { answer('Before ' + label(id), '', [], 'Your lectures don\'t show a topic that ' + label(id) + ' builds on. Start with its own lecture.'); return; }
    answer('Before ' + label(id), 'Suggested from shared topics, not a rule from the lectures', lines.slice(0, 6));
  }
  function compareRows(aId, bId) {   // the brain's comparison, plus the clinical links lined up ("—" where a side has none)
    var fa = facts(aId), fb = facts(bId), rows = '';
    REL_ROW.forEach(function (r) {
      var x = (fa[r[0]] || []).map(function (e) { return label(e.b); }), y = (fb[r[0]] || []).map(function (e) { return label(e.b); });
      if (!x.length && !y.length) return;
      rows += '<tr><th>' + esc(r[1]) + '</th><td>' + (x.length ? esc(x.slice(0, 4).join(', ')) : '<i class="jg-none">not in your lectures</i>') + '</td><td>' + (y.length ? esc(y.slice(0, 4).join(', ')) : '<i class="jg-none">not in your lectures</i>') + '</td></tr>';
    });
    return rows ? '<div class="jv-ans jg-ans"><small class="jv-as">Clinical links, side by side (from the graph)</small><table class="jg-cmp"><tr><th></th><th>' + esc(label(aId)) + '</th><th>' + esc(label(bId)) + '</th></tr>' + rows + '</table></div>' : '';
  }

  /* ---------- hybrid retrieval: BM25 + synonyms + the graph's names ---------- */
  var IDX = null;
  var STOPW = ' the a an of and or to in on for with is are was were be by as at it its this that what which how why when who does do can from into about me my tell explain please ';
  function terms(s) { return nrm(s).split(' ').filter(function (w) { return w.length > 1 && STOPW.indexOf(' ' + w + ' ') < 0; }).map(function (w) { return w.length > 4 ? w.replace(/(ies)$/, 'y').replace(/(es|s)$/, '') : w; }); }
  function buildIdx() {
    if (IDX || !JX.allLecs || !JX.allLecs().length) return IDX;
    var docs = [], df = {}, tot = 0;
    JX.allLecs().forEach(function (l) { l.cards.forEach(function (c) { if (c.q) return; var tf = {}, ts = terms(c.t + ' ' + c.t + ' ' + c.x + ' ' + (c.kw || []).join(' ')); ts.forEach(function (w) { tf[w] = (tf[w] || 0) + 1; }); Object.keys(tf).forEach(function (w) { df[w] = (df[w] || 0) + 1; }); docs.push({ k: c.k, l: l, c: c, tf: tf, len: ts.length }); tot += ts.length; }); });
    IDX = { docs: docs, df: df, avg: tot / (docs.length || 1), n: docs.length };
    return IDX;
  }
  function expand(q) {   // the question's words, plus synonyms from the graph (each name's other names)
    var ws = terms(q), extra = [], p = nrm(q);
    if (G) Object.keys(NAME).forEach(function (nm) { if (nm.length >= 3 && (' ' + p + ' ').indexOf(' ' + nm + ' ') >= 0) NAME[nm].forEach(function (id) { var n = N[id]; [n.label].concat(n.syn).forEach(function (s) { terms(s).forEach(function (w) { if (ws.indexOf(w) < 0 && extra.indexOf(w) < 0) extra.push(w); }); }); }); });
    return { ws: ws, extra: extra };
  }
  function retrieve(q, n) {   // → [{k, l, c, s, why}] best first; s is BM25 (with synonyms at half weight)
    var I = buildIdx(); if (!I) return [];
    var ex = expand(q), k1 = 1.2, b = .75, res = [];
    I.docs.forEach(function (d) {
      var s = 0, hit = [];
      function add(w, wt) { var f = d.tf[w]; if (!f) return; var idf = Math.log(1 + (I.n - I.df[w] + .5) / (I.df[w] + .5)); s += wt * idf * f * (k1 + 1) / (f + k1 * (1 - b + b * d.len / I.avg)); hit.push(w); }
      ex.ws.forEach(function (w) { add(w, 1); }); ex.extra.forEach(function (w) { add(w, .5); });
      if (s > 0) res.push({ k: d.k, l: d.l, c: d.c, s: s, cover: ex.ws.filter(function (w) { return d.tf[w]; }).length / (ex.ws.length || 1), why: hit.slice(0, 6) });
    });
    return res.sort(function (x, y) { return y.s - x.s; }).slice(0, n || 4);
  }
  JX.retrieve = function (q) {   // the first search found nothing sure: a card only if most of the question's words (or their synonyms) are on it
    var r = retrieve(q, 3)[0];
    return r && r.cover >= .6 && r.s >= 3 ? r : null;
  };

  /* ---------- requests ---------- */
  function pair(t, rx, go) {   // two names from the question, each resolved (asking back if one is unclear), then go(a, b)
    var m = t.match(rx); if (!m) return false;
    var x = m.slice(1).filter(Boolean);
    if (JX.study && x.some(function (p) { return !find(p).length; }) && JX.studyBoth(t) && JX.study(t)) return true;   // "why does type A gastritis cause anaemia": the card that says it, not "which anaemia?"
    if (JX.study && x.some(function (p) { return !find(p).length && !findPart(p).length; })) return false;   // a name that isn't on the map ("why do NSAIDs cause ulcers"): the cards may still say it (jx-find.js)
    pick1(x[0], function (a) { pick1(x[1], function (b) { go(a, b); }); });
    return true;
  }
  var RX = {
    mech: /^(?:how|why) (?:does|do|can|would|might) (.+?) (?:cause|lead to|result in|produce|give|bring about|trigger) (.+?)\??$/,
    mech2: /^(?:trace|explain the mechanism from|walk me through|mechanism from|mechanism of) (.+?) (?:to|into|leading to) (.+?)\??$/,
    rel: /^(?:how (?:is|are) (.+?) (?:related|linked|connected) to (.+?)|(?:what(?:s| is) the )?(?:link|relation|relationship|connection) between (.+?) and (.+?)|connect (.+?) (?:and|to|with) (.+?))\??$/,
    conn: /^(?:what (?:is|are) (.+?) (?:linked|connected|related) to|(?:show|map)(?: me)? (?:the )?(?:links|connections|concept map|map) (?:of|for) (.+?)|(?:links|connections) of (.+?))\??$/,
    pre: /^(?:what (?:do|should) i (?:need to )?(?:know|study|learn|revise) (?:before|first for|ahead of)|prerequisites? (?:for|of)|background (?:for|to)) (.+?)\??$/,
    src: /^(?:where(?:s| is| does) (?:that|this|it) (?:from|come from)|(?:show )?(?:the )?sources?|cite (?:it|that|your sources)|which card says that|prove it)\??$/
  };
  JX.graphThink = function (t) {
    if (RX.src.test(t)) {
      if (!last || Date.now() - last.t > 15 * 60e3) return false;
      if (!last.src.length) { C.reply('That answer had no card behind it: your lectures don\'t say it in those words.'); return true; }
      C.replyHtml('<div class="jv-ans jg-ans"><b class="jv-at">Sources</b><small class="jv-as">' + esc(last.title) + '</small><p>' + srcHtml(last.src.slice(0, 6)) + '</p></div>', 'The cards behind it are on the screen.');
      return true;
    }
    var m;
    if (pair(t, RX.mech, both(mechanism)) || pair(t, RX.mech2, both(mechanism)) || pair(t, RX.rel, both(related))) return true;
    if ((m = t.match(RX.conn))) {
      var ph = m[1] || m[2] || m[3];
      var fi = find(ph); if (JX.study && (!fi.length || !Object.keys(facts(fi[0])).length && !inn(fi[0], 'causes').length) && JX.study(t)) return true;   // no links on the map ("what is the neck of the pancreas related to"): the card that says it
      if (!find(ph).length && !findPart(ph).length) return false;   // not a name on the map ("the uncinate process"): anatomy's "related to" is a search
      pick1(ph, function (c) { connections(c); remember([c]); }); return true;
    }
    if ((m = t.match(RX.pre))) { pick1(m[1], function (d) { background(d); remember([d]); }); return true; }
    return false;
  };
  function both(f) { return function (a, b) { f(a, b); remember([a, b]); }; }
  function remember(ids) { var es = ids.map(entOf).filter(Boolean); if (es.length && JX.remember) JX.remember({ ents: es, intent: es.length === 2 ? 'compare' : 'graph' }); }
  JX.G = { ready: ready, load: load, node: function (id) { return N[id]; }, out: out, inn: inn, find: find, path: path, partners: partners, facts: facts, label: label, retrieve: retrieve,
    verify: verify, answer: answer, mechanism: mechanism, connections: connections, related: related, background: background, compareRows: compareRows,
    whyLast: function () { if (!last || Date.now() - last.t > 10 * 60e3 || !last.src.length) return false; C.reply('Because your lectures say so here:', null, srcHtml(last.src.slice(0, 3))); return true; },
    stats: function () { return G ? G.stats : null; } };

  // the brain asks the graph first for these kinds of question; a comparison gets the clinical links lined up under it
  var th = JX.think;
  JX.think = function (t, raw) {
    if (!(JX.pending && JX.pending()) && !(JX.mode && JX.mode()) && /^(how|why|trace|explain the mechanism|walk me|mechanism|what(?:s| is| are| do| should)|connect|show|map|links|connections|prerequisite|background|where|which card|cite|prove|the )/.test(t) &&
        (RX.mech.test(t) || RX.mech2.test(t) || RX.rel.test(t) || RX.conn.test(t) || RX.pre.test(t) || RX.src.test(t))) {
      if (!G || !(JX.allEnts && JX.allEnts().length)) { load(function (ok) { (JX.know || function (f) { f(); })(function () { if (!(ok && JX.graphThink(t))) { if (!th(t, raw)) C.think0(t, raw); } }); }); return true; }
      if (JX.graphThink(t)) return true;
    }
    var e0 = JX.ctx ? JX.ctx.ents : null, r = th(t, raw), c = JX.ctx || {};
    if (r && c.intent === 'compare' && c.ents !== e0 && c.ents && c.ents.length === 2) tableFor(c.ents[0], c.ents[1]);
    return r;
  };
  function tableFor(a, b) { load(function (ok) { if (ok && a && b) { var h = compareRows('ent:' + a.id, 'ent:' + b.id); if (h) C.addLine('j', '', h); } }); }
  var cmp0 = JX.compare;
  if (cmp0) JX.compare = function (a, b) {
    var r = cmp0.apply(JX, arguments);
    tableFor(a, b);
    return r;
  };
  if (window.GRAPH) index();
})();
