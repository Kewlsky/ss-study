/* Jarvis · Project Sentience, phase III (Adaptation): Tutor 2.0, six ways to teach, all from your own lectures.
   Tutor, Recall, Lecture, Focus and Emergency stay as they are (jx-modes.js); these are added as their own modes:
   - Socratic: questions first, then graduated hints (the card it's on → how the answer starts → half of it shown),
     the answer only when you ask or after three tries. Hints and tries are logged with each answer.
   - Feynman: you teach Jarvis; your explanation is checked against a rubric built from the topic's checked facts
     (what it causes, how it spreads, its tests and treatment...) or, for a lecture topic, its key words. Covered,
     missed and contradicted points are listed, then one focused follow-up on the first gap.
   - First principles: the topics it builds on first (where it lives → that anatomy lecture), each checked with a
     question before moving on, then how it works, card by card, each checked.
   - Boss: a study scenario built only from the topic's checked facts (the findings, how it was caught), then
     which organism, why, which test, which treatment: each step marked separately, so a right diagnosis with the
     wrong reason is credited and the reasoning gap logged on its own. Round 2 gives fewer clues.
   - Low-energy: three short multiple-choice questions, kind feedback, stop any time with nothing lost.
   - Discovery: examples of a property (these are urease positive, these aren't): you find the rule, then predict a
     new case; the rule is checked against the facts.
   The suggested style ("how should I learn X") gives its reason and can always be overridden. Fatigue is never
   assumed: a drop in your recent answers only brings an offer of a shorter session.
   Scenarios are for study from the lecture facts, not about real patients. */
(function () {
  'use strict';
  var C = window.JXCORE, JX = window.JX;
  if (!C || !JX || !JX.enterMode) return;
  var H = C.H, esc = C.esc, cfg = JX.cfg, LET = 'ABCDE';

  function shuffle(a) { return C.shuffle(a.slice()); }
  function ent(target) { return target && target.ent ? target.ent : null; }
  function nameOf(target) { return target.ent ? target.ent.sh : target.lid ? H.lecTitle(target.lid) : target.sn || 'everything'; }
  function keysOf(target) { if (target.ent) return target.ent.keys; if (target.lid) { var l = JX.lec(target.lid); return l ? l.cards.filter(function (c) { return !c.q; }).map(function (c) { return c.k; }) : []; } return []; }
  function lidsOf(target) { return target.ent ? target.ent.lid : target.lid ? [target.lid] : []; }
  function items(target, kind) { var its = JX.itemsFor(keysOf(target), lidsOf(target)); return kind ? its.filter(function (x) { return x.kind === kind; }) : its; }
  function clean(t) { return String(t).replace(/\b(i('| a)?m (sure|certain|not sure|guessing)|just a guess|guess|maybe|probably|definitely|i think)\b/g, ' ').replace(/\s+/g, ' ').trim(); }
  function askText(it, pre) { return (pre ? pre + ' ' : '') + it.q + (it.kind === 'mcq' ? ' ' + it.o.map(function (o, i) { return LET[i] + ': ' + o; }).join('. ') + '.' : ''); }
  function markIt(it, t) {   // → {ok, pick} or null (not an answer)
    if (it.kind === 'mcq') { var p = C.parseAnswer(clean(t), { o: it.o }); return p < 0 ? null : { ok: p === it.ans ? 1 : 0, pick: p }; }
    return JX.grade(t, it.a, it.core);
  }
  function answerOf(it) { return it.kind === 'mcq' ? LET[it.ans] + ', ' + it.o[it.ans] : it.a; }
  function link(it) { var cd = it.card && JX.card(it.card); return cd ? JX.link(cd.l.id, it.card, 'Open the card') : ''; }
  function rec(it, ok, mode, extra) { var o = { kind: extra && extra.kind || it.kind, key: it.key, lid: it.lid, card: it.card, ok: ok, ms: extra && extra.ms || 0, mode: mode, hints: extra && extra.hints || 0, attempt: extra && extra.attempt || 1 }; if (extra && extra.pick != null) { o.pick = it.perm ? it.perm[extra.pick] : extra.pick; o.ans = it.perm ? it.perm[it.ans] : it.ans; } JX.noteConf && extra && extra.raw && JX.noteConf(extra.raw); JX.record(o); }
  function baseMode(id, name, n, extra) {
    var m = { id: id, name: name, s: 'teach', keep: false, i: 0, n: n, right: 0, asked: 0, waiting: false,
      label: function () { return name + ' · ' + Math.min(m.i + 1, m.n) + ' of ' + m.n; }, where: function () { return m.what + ' · ' + Math.min(m.i + 1, m.n) + ' of ' + m.n; }, prog: function () { return Math.min(1, m.i / Math.max(1, m.n)); },
      stop: function (silent) { JX.leaveMode(silent); if (!silent) C.reply(name + ' over. ' + (m.asked ? 'You got ' + m.right + ' of ' + m.asked + '.' : '')); } };
    for (var k in extra) m[k] = extra[k];
    return m;
  }

  /* ---------- Socratic ---------- */
  function hintFor(it, level) {
    var cd = it.card && JX.card(it.card), a = answerOf(it).replace(/^[A-E], /, '');
    if (level === 1) return cd ? 'Think about the card "' + cd.c.t + '".' : 'Think about what the question is really asking.';
    if (level === 2) return it.kind === 'mcq' ? 'It isn\'t ' + LET[[0, 1, 2, 3, 4].filter(function (i) { return i !== it.ans && i < it.o.length; })[0]] + '. ' + 'The answer starts with "' + a.slice(0, 3) + '…"' : 'It starts with "' + a.split(' ')[0].slice(0, 3) + '…" and has ' + a.split(' ').length + ' word' + (a.split(' ').length === 1 ? '' : 's') + '.';
    var w = a.split(' '); return 'Almost there: ' + w.map(function (x, i) { return i % 2 ? x.replace(/\w/g, '_') : x; }).join(' ');
  }
  function socratic(target) {
    var its = shuffle(items(target, 'open')).slice(0, 4); if (its.length < 3) its = its.concat(shuffle(items(target, 'mcq')).slice(0, 4 - its.length));
    if (!its.length) { C.reply('I have no questions on ' + nameOf(target) + ' to work through.'); return; }
    var it, hints = 0, tries = 0, t0 = 0;
    var m = baseMode('socratic', 'Socratic', its.length, { what: nameOf(target), help: 'Answer, or say hint, tell me, skip, or stop.', nosplit: true,
      chips: function () { return ['Hint', 'Tell me', 'Skip']; },
      input: function (t, raw) {
        if (!m.waiting) return false;
        if (/^(hint|clue|help me|give me a hint|another hint)\b/.test(t)) { hints++; if (hints > 3) return reveal('That\'s all the hints. '); C.reply(hintFor(it, hints), C.listenIfVoice); return true; }
        if (/^(tell me|i give up|give up|show me the answer|what is it|just tell me)\b/.test(t)) return reveal('');
        if (/^(skip|pass|next)\b/.test(t)) { rec(it, 0, 'socratic', { hints: hints, attempt: tries + 1 }); m.asked++; m.i++; C.reply('Skipped. The answer was ' + answerOf(it) + '.', ask, link(it)); return true; }
        if (/^(what|why|how|which|explain|tell me about|compare)\b/.test(t) && t.split(' ').length > 3) return false;   // a real question: the brain answers, the question waits
        var r = markIt(it, raw || t); if (!r) { C.reply('Say a letter, or answer in your own words.'); return true; }
        tries++;
        if (r.ok >= 1 || tries >= 3) {
          rec(it, r.ok, 'socratic', { hints: hints, attempt: tries, ms: Date.now() - t0, pick: r.pick, raw: raw });
          m.asked++; if (r.ok >= 1) m.right++; m.i++; m.waiting = false;
          C.reply(r.ok >= 1 ? (hints ? 'Yes, with ' + hints + ' hint' + (hints === 1 ? '' : 's') + '. ' : 'Yes, on your own. ') + (it.why || '') : 'Not yet. It\'s ' + answerOf(it) + '. ' + (it.why || ''), ask, link(it));
          return true;
        }
        hints++; C.reply((r.ok > 0 ? 'Part of it. ' : 'Not quite. ') + hintFor(it, Math.min(3, hints)), C.listenIfVoice); return true;
      } });
    function reveal(pre) { rec(it, 0, 'socratic', { hints: hints, attempt: tries + 1 }); m.asked++; m.i++; m.waiting = false; C.reply(pre + 'The answer: ' + answerOf(it) + '. ' + (it.why || ''), ask, link(it)); return true; }
    function ask() {
      if (m.i >= its.length) { JX.leaveMode(true); C.reply('Done: ' + m.right + ' of ' + m.asked + ' worked out' + '. ' + (m.right === m.asked ? 'All of them.' : 'Say recall ' + nameOf(target) + ' later to check they stuck.')); return; }
      it = its[m.i]; hints = 0; tries = 0; t0 = Date.now(); m.waiting = true;
      C.reply(askText(it, 'Question ' + (m.i + 1) + ':'), C.listenIfVoice, '', 'long'); C.setChips(m.chips()); JX.modeBar && JX.modeBar();
    }
    JX.enterMode(m);
    C.reply('Socratic, on ' + nameOf(target) + ': I\'ll ask, you work it out. Say hint whenever you\'re stuck.', ask);
  }

  /* ---------- Feynman ---------- */
  var RUBRIC_REL = [['causes', 'what it causes'], ['transmitted_by', 'how it spreads'], ['investigated_by', 'how it\'s diagnosed'], ['managed_by', 'how it\'s treated'], ['located_in', 'where it lives'], ['produces', 'what it makes'], ['manifests_as', 'what you see']];
  function rubric(target) {   // [{part, label, words[], src[]}] from the graph's facts (an organism) or the lecture's key words (a topic)
    var out = [], e = ent(target);
    if (e && JX.G && JX.G.ready()) {
      var f = JX.G.facts('ent:' + e.id);
      RUBRIC_REL.forEach(function (r) { (f[r[0]] || []).slice(0, 3).forEach(function (x) { var n = JX.G.node(x.b); out.push({ part: r[1], label: n.label.replace(/^(stool|urine): /, ''), words: [n.label.replace(/^(stool|urine): |culture on /, '')].concat(n.syn), src: x.src }); }); });
    }
    if (out.length < 3) keysOf(target).forEach(function (k) { var cd = JX.card(k); if (cd) (cd.c.kw || []).slice(0, 2).forEach(function (w) { if (out.length < 10) out.push({ part: cd.c.t, label: w, words: [w], src: [k] }); }); });
    return out;
  }
  function said(text, words) { var tx = ' ' + JX.nrm(text) + ' '; return words.some(function (w) { var n = JX.nrm(w); if (!n) return false; if (tx.indexOf(' ' + n + ' ') >= 0 || tx.indexOf(' ' + n + 's ') >= 0) return true; var ws = n.split(' ').filter(function (x) { return x.length > 3; }); return ws.length > 1 && ws.every(function (x) { return tx.indexOf(x.slice(0, Math.max(4, x.length - 2))) >= 0; }); }); }
  var OPP = [['positive', 'negative'], ['motile', 'non motile'], ['invasive', 'non invasive'], ['aerobic', 'anaerobic'], ['bloody', 'no blood']];
  function contradictions(text, e) {
    if (!e) return [];
    var out = [], tx = ' ' + JX.nrm(text) + ' ';
    (e.tags || []).forEach(function (tag) {
      var p = tag.split(':'), pred = p[0], v = p[1];
      if (!/^(gram|urease|oxidase|catalase|motile|invasive|lactose)$/.test(pred)) return;
      var yes = v === 'positive' || v === 'yes', w = pred === 'motile' ? 'motile' : pred === 'invasive' ? 'invasive' : pred;
      if (pred === 'motile' || pred === 'invasive') { if (yes && tx.indexOf(' non ' + w) >= 0 || tx.indexOf(' not ' + w) >= 0 && yes) out.push('it is ' + w); else if (!yes && new RegExp(' (is|its|it s) ' + w).test(tx) && tx.indexOf('non ' + w) < 0 && tx.indexOf('not ' + w) < 0) out.push('it is not ' + w); return; }
      var rx = new RegExp(' ' + w + ' (positive|negative) '), m = tx.match(rx);
      if (m && (m[1] === 'positive') !== yes) out.push(w + ' ' + v + ', not ' + m[1]);
    });
    return out;
  }
  function feynman(target) {
    var e = ent(target), rb = rubric(target), who = nameOf(target);
    if (rb.length < 2) { C.reply('Your lectures don\'t give me enough checked points on ' + who + ' to mark an explanation. Try socratic ' + who + '.'); return; }
    var stage = 'teach', follow = null;
    var m = baseMode('feynman', 'Feynman', 2, { what: who, help: 'Explain it in your own words, as if I were a first-year. Say stop to end.', nosplit: true, waiting: true,
      chips: function () { return stage === 'teach' ? ['I\'m not sure where to start'] : ['Skip']; },
      input: function (t, raw) {
        var text = raw || t;
        if (stage === 'teach') {
          if (/^(i\'?m not sure where to start|where do i start|help)$/.test(t)) { C.reply('Start with what it is, then go through: ' + uniq(rb.map(function (r) { return r.part; })).join(', ') + '.'); return true; }
          if (t.split(' ').length < 6) { C.reply('Tell me more: a few sentences, as if teaching a friend.'); return true; }
          var got = rb.filter(function (r) { return said(text, r.words); }), miss = rb.filter(function (r) { return got.indexOf(r) < 0; }), bad = contradictions(text, e), cov = got.length / rb.length;
          JX.record({ kind: 'explain', key: 'feynman:' + (e ? e.id : target.lid), lid: lidsOf(target)[0], card: keysOf(target)[0], ok: Math.round(cov * 100) / 100, mode: 'feynman' });
          var h = '<div class="jv-ans jt-fey"><b class="jv-at">Your explanation of ' + esc(who) + ': ' + got.length + ' of ' + rb.length + ' points</b>' +
            (got.length ? '<p><b>Covered:</b> ' + esc(got.map(function (r) { return r.label; }).join(', ')) + '</p>' : '') +
            (miss.length ? '<p><b>Missed:</b> ' + miss.slice(0, 6).map(function (r) { return esc(r.label) + ' <small>(' + esc(r.part) + ')</small>'; }).join(', ') + '</p>' : '') +
            (bad.length ? '<p class="jt-bad"><b>Check this:</b> your lectures say ' + esc(bad.join('; ')) + '.</p>' : '') +
            '<small class="jg-ver">Marked against the checked facts in your lectures. If I missed a point you made in other words, say "I did mention …".</small></div>';
          C.replyHtml(h, 'You covered ' + got.length + ' of ' + rb.length + ' points.' + (bad.length ? ' One thing contradicts your lectures: ' + bad[0] + '.' : ''), function () {
            if (!miss.length) { JX.leaveMode(true); C.reply('Complete. That is how you know you understand it.'); return; }
            follow = miss[0]; stage = 'follow'; m.i = 1; C.reply('Follow-up: ' + followQ(follow, who), C.listenIfVoice); C.setChips(m.chips());
          });
          return true;
        }
        if (/^i did mention (.+)$/.test(t)) { C.reply('Fair: counted. I match the words of your lectures, so other wording can slip past me.'); JX.leaveMode(true); return true; }
        if (/^(skip|pass)/.test(t)) { JX.leaveMode(true); C.reply('Okay. The answer: ' + follow.label + '.', null, srcLink(follow)); return true; }
        var ok = said(text, follow.words);
        JX.record({ kind: 'open', key: 'feynman-follow:' + (e ? e.id : target.lid) + ':' + JX.nrm(follow.label), lid: lidsOf(target)[0], card: follow.src[0] || keysOf(target)[0], ok: ok ? 1 : 0, mode: 'feynman' });
        JX.leaveMode(true);
        C.reply(ok ? 'Yes: ' + follow.label + '. That fills the gap.' : 'Your lectures say: ' + follow.label + '.', null, srcLink(follow));
        return true;
      } });
    JX.enterMode(m);
    C.reply('Feynman mode: teach me ' + who + '. Explain it in your own words, a few sentences, as if I\'m a first-year student. I\'ll check it against your lectures.', C.listenIfVoice);
    C.setChips(m.chips());
  }
  function followQ(r, who) { return ({ 'what it causes': 'What does ' + who + ' cause?', 'how it spreads': 'How does ' + who + ' spread?', 'how it\'s diagnosed': 'How is ' + who + ' diagnosed?', 'how it\'s treated': 'How is ' + who + ' treated?', 'where it lives': 'Where in the body does ' + who + ' live?', 'what it makes': 'What toxin or product does ' + who + ' make?', 'what you see': 'What do you see in the stool or urine?' })[r.part] || 'You didn\'t mention "' + r.part + '". What do your lectures say about it?'; }
  function srcLink(r) { var cd = r.src && r.src[0] && JX.card(r.src[0]); return cd ? JX.link(cd.l.id, r.src[0], 'Open the card') : ''; }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }

  /* ---------- First principles ---------- */
  function firstPrinciples(target) {
    var e = ent(target), who = nameOf(target), steps = [];
    if (e && JX.G && JX.G.ready()) JX.G.out('ent:' + e.id, 'located_in').forEach(function (x) { JX.G.out(x.b, 'described_in').forEach(function (d) { var t = JX.G.node(d.b); if (t && t.src[0]) steps.push({ kind: 'pre', lid: t.src[0], why: who + ' lives in ' + JX.G.label(x.b) }); }); });
    var mech = keysOf(target).map(function (k) { return JX.card(k); }).filter(function (cd) { return cd && (cd.c.cat || []).some(function (c) { return /pathogenesis|lifecycle|morphology|definition/.test(c); }); });
    if (!mech.length) mech = keysOf(target).slice(0, 3).map(function (k) { return JX.card(k); }).filter(Boolean);
    mech.slice(0, 4).forEach(function (cd) { steps.push({ kind: 'card', cd: cd }); });
    steps.push({ kind: 'apply' });
    var it = null, retried = false;
    var m = baseMode('firstp', 'First principles', steps.length, { what: who, help: 'Answer the check, or say next, skip or stop.',
      chips: function () { return m.waiting ? ['I don\'t know', 'Skip'] : ['Next']; },
      input: function (t, raw) {
        if (!m.waiting) { if (/^(next|go on|ok|okay|continue|yes)\b/.test(t)) { m.i++; run(); return true; } return false; }
        if (/^(skip|pass|i dont know|dont know|no idea)/.test(t)) { rec(it, 0, 'firstp', { kind: it.kind }); m.waiting = false; m.asked++; explainAgain(); return true; }
        var r = markIt(it, raw || t); if (!r) { C.reply('Say a letter, or answer in your own words.'); return true; }
        rec(it, r.ok, 'firstp', { pick: r.pick, raw: raw }); m.asked++; m.waiting = false;
        if (r.ok >= 1) { m.right++; m.i++; retried = false; C.reply('Right, that foundation is there. ' + (it.why || ''), run, link(it)); }
        else explainAgain();
        return true;
      } });
    function explainAgain() {
      var s = steps[m.i];
      if (retried) { retried = false; m.i++; C.reply('The answer was ' + answerOf(it) + '. We\'ll keep going; come back to this one with recall.', run, link(it)); return; }
      retried = true;
      var cd = it.card && JX.card(it.card), txt = cd ? C.firstWords(C.cleanCard(cd.c.x), 50) : '';
      C.reply('Not yet. First the basis: ' + (cd ? cd.c.t + '. ' + txt : answerOf(it)) + ' One more check.', function () { check(s, true); }, link(it));
    }
    function check(s, again) {
      var pool = s.kind === 'pre' ? JX.itemsFor(null, [s.lid]) : s.kind === 'card' ? JX.itemsFor([s.cd.c.k], [s.cd.l.id]) : items(target);
      pool = shuffle(pool.filter(function (x) { return !it || x.key !== it.key; }));
      if (!pool.length) { m.i++; run(); return; }
      it = pool[0]; m.waiting = true;
      C.reply(askText(it, again ? 'Check:' : 'Check before we go on:'), C.listenIfVoice, '', 'long'); C.setChips(m.chips());
    }
    function run() {
      JX.modeBar && JX.modeBar();
      if (m.i >= steps.length) { JX.leaveMode(true); C.reply('Built up from the ground: ' + m.right + ' of ' + m.asked + ' checks right.'); return; }
      var s = steps[m.i];
      if (s.kind === 'pre') { C.reply('Foundation first: ' + H.lecTitle(s.lid) + ', because ' + s.why + '.', function () { check(s); }); return; }
      if (s.kind === 'card') { C.reply('How it works, step ' + (m.i + 1) + ': ' + s.cd.c.t + '. ' + C.firstWords(C.cleanCard(s.cd.c.x), cfg.len === 'short' ? 40 : 75), function () { check(s); }, JX.link(s.cd.l.id, s.cd.c.k, 'Open the card'), 'long'); return; }
      C.reply('Now put it together.', function () { check(s); });
    }
    JX.enterMode(m);
    C.reply('First principles, on ' + who + ': ' + steps.length + ' steps, from what it builds on to how it works. Each one is checked before we move on.', run);
  }

  /* ---------- Boss: an integrated scenario from checked facts ---------- */
  function factsOf(e) { return JX.G && JX.G.ready() ? JX.G.facts('ent:' + e.id) : {}; }
  function labels(list) { return (list || []).map(function (x) { return JX.G.label(x.b); }); }
  function boss(target) {
    var e = ent(target);
    if (!e || !JX.G || !JX.G.ready()) { C.reply('Boss needs an organism or condition with checked facts, like: boss Shigella.'); return; }
    var f = factsOf(e), rivals = JX.G.partners('ent:' + e.id).slice(0, 5).map(function (p) { return JX.ent(p.id.slice(4)); }).filter(function (x) { return x && x.kind !== 'topic'; });
    if (rivals.length < 2) rivals = JX.allEnts().filter(function (x) { return x.kind === e.kind && x.id !== e.id; }).slice(0, 3);
    var clues = labels(f.manifests_as).concat(labels(f.transmitted_by).map(function (s) { return 'after ' + s; })).concat(labels(f.affects).map(function (s) { return 'in ' + s; }));
    if (!clues.length) clues = labels(f.causes).slice(0, 2);
    if (!clues.length) { C.reply('Your lectures don\'t give enough findings on ' + e.sh + ' to build a scenario.'); return; }
    var round = 1, stage = 0, plan = [];
    function opts(right, wrongs) { var o = shuffle([right].concat(shuffle(wrongs.filter(function (w) { return w && w !== right; })).slice(0, 3))); return { o: o, ans: o.indexOf(right) }; }
    function build() {
      plan = [];
      var use = round === 1 ? clues.slice(0, 3) : shuffle(clues).slice(0, 1);
      plan.push({ q: 'A study scenario (from your lecture facts, not a real patient): a patient with ' + use.join(', ') + '. Which organism or condition fits best?', kind: 'dx' });
      var d = opts(e.sh, rivals.map(function (x) { return x.sh; })); plan[0].o = d.o; plan[0].ans = d.ans;
      plan.push({ q: 'Why? Which clue pointed you there?', kind: 'why', clues: use });
      var tests = labels(f.investigated_by);
      if (tests.length) { var tw = []; rivals.forEach(function (r) { labels(factsOf(r).investigated_by).forEach(function (x) { if (tests.indexOf(x) < 0) tw.push(x); }); }); if (tw.length >= 2) { var t1 = opts(tests[0], tw); plan.push({ q: 'Which test would you use?', kind: 'test', o: t1.o, ans: t1.ans }); } }
      var drugs = labels(f.managed_by);
      if (drugs.length) { var dw = []; rivals.forEach(function (r) { labels(factsOf(r).managed_by).forEach(function (x) { if (drugs.indexOf(x) < 0) dw.push(x); }); }); if (dw.length >= 2) { var d1 = opts(drugs[0], dw); plan.push({ q: 'And the treatment from your lectures?', kind: 'rx', o: d1.o, ans: d1.ans }); } }
      var prod = labels(f.produces).concat(labels(f.causes));
      if (prod.length) { var pw = []; rivals.forEach(function (r) { var rf = factsOf(r); labels(rf.produces).concat(labels(rf.causes)).forEach(function (x) { if (prod.indexOf(x) < 0) pw.push(x); }); }); if (pw.length >= 2) { var p1 = opts(prod[0], pw); plan.push({ q: 'Which of these does it make or cause?', kind: 'mech', o: p1.o, ans: p1.ans }); } }
    }
    var scores = {};
    var m = baseMode('boss', 'Boss', 0, { what: e.sh, help: 'Answer each step. Say stop to end.', nosplit: true, scope: 'study',
      chips: function () { return stage < plan.length && plan[stage].o ? plan[stage].o.map(function (x, i) { return LET[i]; }) : ['Skip']; },
      input: function (t, raw) {
        if (!m.waiting) return false;
        var p = plan[stage], key = 'boss:' + e.id + ':' + p.kind;
        if (p.kind === 'why') {
          var ok = p.clues.some(function (c) { return said(raw || t, [c.replace(/^(after|in) /, '')]); }) ? 1 : 0;
          JX.record({ kind: 'explain', key: key, lid: e.lid[0], card: e.keys[0], ok: ok, mode: 'boss' });
          scores.reasoning = ok;
          if (!ok && scores.dx) JX.record({ kind: 'explain', key: 'boss-gap:' + e.id, lid: e.lid[0], card: e.keys[0], ok: 0, mode: 'boss' });   // right diagnosis, reasoning not shown: logged on its own
          next(ok ? 'Good reasoning: that clue is in your lectures for ' + e.sh + '.' : 'The clues that point to it: ' + p.clues.join(', ') + '.' + (scores.dx ? ' Your diagnosis was right; the reason is the part to practise.' : ''));
          return true;
        }
        var a = C.parseAnswer(clean(raw || t), { o: p.o }); if (a < 0) { C.reply('Say a letter.'); return true; }
        var right = a === p.ans ? 1 : 0; scores[p.kind] = right;
        JX.record({ kind: 'boss', key: key + ':r' + round, lid: e.lid[0], card: e.keys[0], ok: right, mode: 'boss', pick: a });
        m.asked++; if (right) m.right++;
        next(right ? 'Correct.' : 'No: it\'s ' + LET[p.ans] + ', ' + p.o[p.ans] + '.');
        return true;
      } });
    function next(msg) { stage++; m.i = stage; C.reply(msg, ask); }
    function ask() {
      JX.modeBar && JX.modeBar();
      if (stage >= plan.length) {
        if (round === 1 && clues.length > 1) { round = 2; stage = 0; build(); m.n += plan.length; C.reply('Round 2: fewer clues.', ask); return; }
        JX.leaveMode(true);
        var parts = Object.keys(scores).map(function (k) { return ({ dx: 'diagnosis', reasoning: 'reasoning', test: 'test', rx: 'treatment', mech: 'mechanism' })[k] + ' ' + (scores[k] ? '✓' : '✗'); });
        C.reply('Boss done: ' + m.right + ' of ' + m.asked + '. Last round: ' + parts.join(', ') + '.', null, JX.link(e.lid[0], e.keys[0], 'Open ' + e.sh));
        return;
      }
      var p = plan[stage]; m.waiting = true;
      C.reply(p.q + (p.o ? ' ' + p.o.map(function (x, i) { return LET[i] + ': ' + x; }).join('. ') + '.' : ''), C.listenIfVoice, '', 'long'); C.setChips(m.chips());
    }
    build(); m.n = plan.length * (clues.length > 1 ? 2 : 1);
    JX.enterMode(m);
    C.reply('Boss: ' + e.sh + '. Several steps, each marked on its own: what it is, why, the test, the treatment.', ask);
  }

  /* ---------- Low-energy ---------- */
  function lowEnergy() {
    C.needExam(function () {
      var due = JX.due ? JX.due() : [], pool = due.map(function (k) { return JX.itemByKey(k); }).filter(function (x) { return x && x.kind === 'mcq'; });
      if (pool.length < 3) {   // nothing due: the weakest lecture you have started, else the next one to read
        var ms = JX.mastery ? JX.mastery() : [], w = ms.filter(function (l) { return l.cov > 0; }).sort(function (a, b) { return a.m - b.m; })[0], nx = H.nextLec && H.nextLec();
        var lid = w ? w.id : nx ? nx.id : ms[0] && ms[0].id;
        if (lid) pool = pool.concat(shuffle(JX.itemsFor(null, [lid]).filter(function (x) { return x.kind === 'mcq'; })));
      }
      pool = pool.slice(0, 3);
      if (!pool.length) { C.reply('Nothing small to do right now. Rest is fine too.'); return; }
      var it, t0;
      var m = baseMode('low', 'Low-energy', pool.length, { what: 'a short session', help: 'Just answer with a letter, or say stop. Stopping is fine.', quiet: true,
        chips: function () { return ['A', 'B', 'C', 'D', 'Stop here']; },
        input: function (t, raw) {
          if (/^stop here/.test(t)) { m.stop(); return true; }
          if (!m.waiting) return false;
          var a = C.parseAnswer(clean(raw || t), { o: it.o }); if (a < 0) { C.reply('Just a letter is fine.'); return true; }
          var ok = a === it.ans ? 1 : 0; rec(it, ok, 'low', { pick: a, ms: Date.now() - t0, raw: raw }); m.asked++; m.right += ok; m.i++; m.waiting = false;
          C.reply(ok ? 'Yes.' : 'It\'s ' + LET[it.ans] + '. That\'s okay, it will come back later.', function () { if (m.i < pool.length) C.reply('One more, or stop here? Either is fine.', ask); else ask(); });
          return true;
        },
        stop: function (silent) { JX.leaveMode(silent); if (!silent) C.reply('Stopped. ' + (m.asked ? m.right + ' of ' + m.asked + '. ' : '') + 'Nothing is lost; pick it up any time.'); } });
      function ask() {
        if (m.i >= pool.length) { JX.leaveMode(true); C.reply('That\'s it: ' + m.right + ' of ' + m.asked + '. Nice and easy.'); return; }
        it = pool[m.i]; t0 = Date.now(); m.waiting = true;
        C.reply(askText(it), C.listenIfVoice, '', 'long'); C.setChips(m.chips()); JX.modeBar && JX.modeBar();
      }
      JX.enterMode(m);
      C.reply('A short one: ' + pool.length + ' quick question' + (pool.length === 1 ? '' : 's') + ', stop whenever you like.', ask);
    });
  }

  /* ---------- Discovery: find the rule ---------- */
  var PROPS = { urease: 'urease', gram: 'Gram stain', lactose: 'lactose fermentation', motile: 'motility', oxidase: 'oxidase', invasive: 'invasiveness' };
  function discovery(prop) {
    var ents = (JX.allEnts ? JX.allEnts() : []).filter(function (e) { return e.kind !== 'topic'; });
    var asked = prop ? Object.keys(PROPS).filter(function (p) { return prop.indexOf(p) >= 0 || JX.nrm(PROPS[p]).indexOf(prop) >= 0; }) : [];
    function groups(p) {   // the organisms that are positive / negative for p, from their checked facts
      var pos = [], neg = [];
      ents.forEach(function (e) { var v = null; (e.tags || []).forEach(function (t) { var x = t.split(':'); if (x[0] === p) v = x[1]; }); if (v === 'positive' || v === 'yes' || v === 'fermenter') pos.push(e); else if (v === 'negative' || v === 'no' || v === 'non-fermenter') neg.push(e); });
      return pos.length >= 2 && neg.length >= 2 && pos.length + neg.length >= 5 ? { p: p, pos: shuffle(pos), neg: shuffle(neg) } : null;
    }
    var pick = null, note = '';
    asked.some(function (p) { pick = groups(p); return !!pick; });
    if (!pick) { shuffle(Object.keys(PROPS)).some(function (p) { pick = groups(p); return !!pick; }); if (pick && asked.length) note = 'Your lectures have too few examples for ' + PROPS[asked[0]] + ', so let\'s use ' + PROPS[pick.p] + '. '; }
    if (!pick) { C.reply('I couldn\'t find a property with enough examples in your lectures for that.'); return; }
    var testPos = pick.pos.length >= 3, test = testPos ? pick.pos[pick.pos.length - 1] : pick.neg[pick.neg.length - 1];
    var shown = pick.pos.filter(function (e) { return e !== test; }).slice(0, 3), shownN = pick.neg.filter(function (e) { return e !== test; }).slice(0, 3), stage = 0;
    var posWord = testPos ? 'positive' : 'negative';
    var m = baseMode('discovery', 'Discovery', 2, { what: PROPS[pick.p], help: 'Say what the first group shares. Say stop to end.', nosplit: true, waiting: true,
      chips: function () { return stage === 0 ? ['A hint'] : ['Positive', 'Negative']; },
      input: function (t, raw) {
        if (stage === 0) {
          if (/hint/.test(t)) { C.reply('It\'s one of the lab tests or features in your fact lists: ' + shuffle(Object.keys(PROPS).map(function (k) { return PROPS[k]; })).slice(0, 4).join(', ') + '.'); return true; }
          var ok = new RegExp(pick.p === 'gram' ? 'gram' : pick.p.slice(0, 5)).test(JX.nrm(raw || t)) ? 1 : 0;
          JX.record({ kind: 'open', key: 'discover:' + pick.p, card: shown[0].keys[0], lid: shown[0].lid[0], ok: ok, mode: 'discovery' });
          stage = 1; m.i = 1;
          C.reply((ok ? 'Yes, you found it: ' : 'The rule is ') + PROPS[pick.p] + '. The first group is ' + (pick.p === 'gram' ? 'Gram positive' : PROPS[pick.p] + ' positive') + ', the second isn\'t. Now predict: is ' + test.sh + ' positive or negative for ' + PROPS[pick.p] + '?', C.listenIfVoice);
          C.setChips(m.chips()); return true;
        }
        var says = /\b(positive|yes|it is|does)\b/.test(t) ? 1 : /\b(negative|no|isnt|doesnt|not)\b/.test(t) ? 0 : -1;
        if (says < 0) { C.reply('Positive or negative?'); return true; }
        var right = (says === 1) === testPos ? 1 : 0;
        JX.record({ kind: 'open', key: 'predict:' + pick.p + ':' + test.id, card: test.keys[0], lid: test.lid[0], ok: right, mode: 'discovery' });
        JX.leaveMode(true);
        C.reply((right ? 'Right: ' : 'No: ') + test.sh + ' is ' + (pick.p === 'gram' ? 'Gram ' + posWord : PROPS[pick.p] + ' ' + posWord) + ', as your lectures say.', null, JX.link(test.lid[0], test.keys[0], 'See its card'));
        return true;
      } });
    JX.enterMode(m);
    if (note) C.addLine('j', '', '<small class="jx-qnote">' + esc(note) + '</small>');
    C.replyHtml('<div class="jv-ans"><b class="jv-at">Find the rule</b><p><b>Group 1:</b> ' + esc(shown.map(function (e) { return e.sh; }).join(', ')) + '</p><p><b>Group 2:</b> ' + esc(shownN.map(function (e) { return e.sh; }).join(', ')) + '</p><p>What do the organisms in group 1 share that group 2 don\'t?</p></div>',
      'Group 1: ' + shown.map(function (e) { return e.sh; }).join(', ') + '. Group 2: ' + shownN.map(function (e) { return e.sh; }).join(', ') + '. What does group 1 share that group 2 doesn\'t?', C.listenIfVoice);
    C.setChips(m.chips());
  }

  /* ---------- the adaptive suggestion (with its reason; you can always pick another) ---------- */
  function recommend(target, cb) {
    var who = target ? nameOf(target) : 'this';
    function done(style, why) { cb({ style: style, why: why, cmd: style + (target ? ' ' + who : '') }); }
    if (cfg.style) { done(cfg.style, 'you asked me to use ' + cfg.style + ' by default'); return; }
    if (!JX.learn) { done('socratic', 'it works on any topic'); return; }
    JX.learn.load(function (evs) {
      var now = Date.now(), today = evs.filter(function (x) { return x.ok != null && now - x.ts < 6 * 3600e3; });
      var recent = today.slice(-8), before = today.slice(-24, -8);
      function acc(a) { return a.length ? a.reduce(function (s, x) { return s + x.ok; }, 0) / a.length : null; }
      if (recent.length >= 8 && before.length >= 8 && acc(before) - acc(recent) >= .3) { done('low energy', 'your last ' + recent.length + ' answers went from ' + Math.round(acc(before) * 100) + '% to ' + Math.round(acc(recent) * 100) + '% right; a shorter session might suit (only if you want)'); return; }
      var e = target && target.ent, cs = JX.learn._calc.concepts(evs), c = e ? cs.filter(function (x) { return x.id === e.id; })[0] : null, mis = JX.learn._calc.misconceptions(evs).filter(function (x) { return e && x.id === e.id && x.status !== 'resolved'; });
      var hinted = evs.filter(function (x) { return x.mode === 'socratic' && x.hints != null; }).slice(-15), hintRate = hinted.length >= 6 ? hinted.filter(function (x) { return x.hints > 0; }).length / hinted.length : null;
      if (mis.length && mis[0].cat === 'confused') { done('boss', 'you have mixed ' + e.sh + ' up with ' + mis[0].otherName + ' ' + mis[0].n + ' time' + (mis[0].n === 1 ? '' : 's') + '; a scenario makes you tell them apart'); return; }
      if (mis.length && mis[0].cat === 'mechanism') { done('first principles', 'your wrong answers on ' + e.sh + ' are on how it works; building it up from the basics helps'); return; }
      if (mis.length && mis[0].cat === 'transfer') { done('boss', 'you know the facts on ' + e.sh + ' but cases go wrong; Boss practises using them'); return; }
      if (!c || !c.enough) { done('socratic', 'I have little evidence on ' + who + ' yet (' + (c ? c.n : 0) + ' answers); guided questions show what you know'); return; }
      if (hintRate != null && hintRate > .6) { done('first principles', 'you needed hints on ' + Math.round(hintRate * 100) + '% of recent Socratic questions'); return; }
      if (c.m >= 80) { done('feynman', who + ' is at ' + c.m + '% (' + c.n + ' answers): explaining it is the next test'); return; }
      if (c.m < 50) { done('first principles', who + ' is at ' + c.m + '% (' + c.n + ' answers): start from its foundations'); return; }
      done('socratic', who + ' is at ' + c.m + '% (' + c.n + ' answers): questions with hints fill the gaps');
    });
  }
  JX.teach = { socratic: socratic, feynman: feynman, firstPrinciples: firstPrinciples, boss: boss, lowEnergy: lowEnergy, discovery: discovery, recommend: recommend, rubric: rubric, contradictions: contradictions, said: said };

  /* ---------- starting them ---------- */
  var START = [
    [/^(?:start |use |try )?socratic(?: mode| method)?(?: (?:on|for|with))?\s*(.*)$/, socratic],
    [/^(?:start |use |try )?feynman(?: mode| method)?(?: (?:on|for|with))?\s*(.*)$|^let me (?:teach|explain) (?:you )?(.+)$/, feynman],
    [/^(?:start |use |try )?first principles?(?: mode)?(?: (?:on|for|with))?\s*(.*)$|^build (?:it )?up from (?:the )?basics(?: (?:on|for))?\s*(.*)$/, firstPrinciples],
    [/^(?:start |use |try )?boss(?: mode| battle| fight| level)?(?: (?:on|for|with))?\s*(.*)$/, boss]
  ];
  JX.addStarter(function (t) {
    var m;
    if (/^(?:low energy|im tired|i am tired|easy mode|short session|something small|tiny session)(?: mode)?$/.test(t)) { lowEnergy(); return true; }
    if ((m = t.match(/^(?:discovery|discover|find the rule)(?: mode)?(?: (?:on|for|about))?\s*(.*)$/))) { JX.know(function () { discovery(JX.nrm(m[1] || '')); }); return true; }
    if ((m = t.match(/^(?:always use|use) (socratic|feynman|first principles|boss|tutor|the normal tutor)(?: (?:from now on|by default|always))$/))) { if (/tutor/.test(m[1])) delete cfg.style; else cfg.style = m[1]; JX.saveCfg(); C.reply(m[1] + ' it is, from now on. Say "always use tutor" to go back.'); return true; }
    if ((m = t.match(/^(?:how should i (?:learn|study|revise)|which (?:teaching )?(?:style|mode|method) (?:for|should i use for)|recommend a (?:teaching )?(?:style|method) for)\s*(.*)$/))) {
      JX.know(function () { JX.G ? JX.G.load(go) : go(); function go() {
        var tg = m[1] ? JX.targetOf(m[1]) : null;
        recommend(tg, function (r) { JX.askBack('I\'d use ' + r.style + ' for ' + (tg ? nameOf(tg) : 'now') + ', because ' + r.why + '. Start it?', ['Yes', 'Another style'], function (i) {
          if (i === 0) C.hear(r.cmd + (tg ? '' : '')); else C.reply('Pick one: socratic, feynman, first principles, boss, low energy or discovery' + (tg ? ' ' + nameOf(tg) : '') + '.'); }); });
      } });
      return true;
    }
    for (var i = 0; i < START.length; i++) {
      if ((m = t.match(START[i][0]))) {
        var rest = (m[1] || m[2] || '').trim(), f = START[i][1];
        JX.know(function () { C.needExam(function () { (JX.G ? JX.G.load : function (g) { g(); })(function () {
          var tg = JX.targetOf(rest);
          if (!tg) { C.reply('On what? Say it with a topic, like: ' + (f === boss ? 'boss Shigella' : f === feynman ? 'feynman Giardia' : 'socratic bile acids') + '.'); return; }
          f(tg);
        }); }); });
        return true;
      }
    }
    return false;
  });
})();
