/* Jarvis · Project Sentience, phase III (Adaptation): the learning profile, the misconception hunter, retention
   forecasts and the memory dashboard. Everything is computed from your real answers in the memory bank (jx-store.js):
   nothing is invented, and a measure with too little evidence says "not enough evidence" instead of a number.
   - MasteryEstimator: seven dimensions (recognition, recall, understanding, clinical application, long-term
     retention, confidence calibration, independent reasoning, skills), each with its evidence count, how recent it
     is and its uncertainty (a 90% Wilson interval). Concept mastery weights a spaced attempt (a day or more after the
     last one on that question) fully, a first attempt at .8 and an immediate repeat at .3.
   - MisconceptionTracker: why answers go wrong, only when the evidence supports it: forgot (right before, wrong a
     day later), confused (the wrong option names another organism), mechanism (wrong on how-it-works cards),
     clinical transfer (facts right, cases wrong), lucky guess (right but you said you guessed), incomplete (part
     marks), procedural (skill-lab steps missed again). One error is "possible", two or more "likely"; it is
     "resolved" after two later right answers on different days. Each kind has its own fix.
   - ReviewScheduler: the app's own spaced repetition (jx-mind.js) still sets the due dates (nothing reset). FSRS-4.5
     (with its published default parameters: not personalised) estimates how well each item is remembered, for the
     forecast and for ranking what is due; its predictions are checked against your later answers (calibration).
   - Memory dashboard: the seven memory types, to read, correct, delete, switch off, export or reset.
   Tests: prototypes/sentience/tests.js. */
(function () {
  'use strict';
  var C = window.JXCORE, JX = window.JX;
  if (!C || !JX || !JX.record) return;
  var H = C.H, esc = C.esc, cfg = JX.cfg, DAY = 864e5, MIN_N = 8;
  var EV = null, loading = [], dismissed = {};
  if (!cfg.memOff || typeof cfg.memOff !== 'object') cfg.memOff = {};

  /* ---------- the events (all answers, oldest first) ---------- */
  function load(cb) {
    if (EV) { cb(EV); return; }
    loading.push(cb); if (loading.length > 1) return;
    var all = [];
    function fin() { all.sort(function (a, b) { return a.ts - b.ts; }); EV = all; var l = loading; loading = []; l.forEach(function (f) { f(EV); }); }
    if (!window.JXS) { fin(); return; }
    JXS.kv.get('learn.dismissed', function (e, v) { try { var d = JSON.parse(v); if (d && typeof d === 'object') dismissed = d; } catch (x) {} });
    (function page(off) { JXS.events({ limit: 1000, offset: off }, function (err, rows) { if (err || !rows) { fin(); return; } all = all.concat(rows); if (rows.length === 1000 && off < 20000) page(off + 1000); else fin(); }); })(0);
  }
  function add(e) { if (EV) { EV.push(e); } }
  var nextConf = null;   // "A, I'm sure" / "guess C": the student's own confidence for the next answer
  JX.noteConf = function (t) {
    var c = /\b(guess|guessing|guessed|no idea but|random)\b/.test(t) ? 1 : /\b(not sure|unsure|maybe|i think|probably|perhaps)\b/.test(t) ? 3 : /\b(sure|certain|definitely|confident|100)\b/.test(t) ? 5 : 0;
    if (c) nextConf = { c: c, t: Date.now() };
    return c;
  };
  var rec0 = JX.record;
  JX.record = function (o) {
    if (o && nextConf && Date.now() - nextConf.t < 15000 && o.conf == null) o.conf = nextConf.c;
    nextConf = null;
    var r = rec0.apply(JX, arguments);
    if (o && o.key) {
      var ev = { id: 'live-' + Date.now(), ts: Date.now(), kind: o.kind || 'answer', qid: o.key, lid: o.lid, cid: o.card, ok: o.ok, ms: o.skip ? null : o.ms, mode: o.mode, hints: o.hints || 0, conf: o.conf,
        concepts: o.card && JX.cardEnts ? JX.cardEnts(o.card).map(function (e) { return e.id; }) : [], extra: { pick: o.pick, ans: o.ans, skip: o.skip ? 1 : 0 } };
      add(ev); afterAnswer(ev);
    }
    return r;
  };
  var case0 = JX.recordCase;
  if (case0) JX.recordCase = function (id, score, lvl, res) {   // Examiner cases and skill-lab stations join the event log (with the domain scores when there are some)
    var r = case0.apply(JX, arguments), skill = /^skill:/.test(id), dom = null;
    if (res && res.secs) { dom = {}; res.secs.forEach(function (s) { if (s.of > 0) dom[s.n] = Math.round(100 * Math.max(0, Math.min(s.of, s.m)) / s.of) / 100; }); if (res.comm) dom.Communication = Math.round(100 * res.comm.m / res.comm.of) / 100; }
    var ev = { kind: skill ? 'skill' : 'case', qid: (skill ? '' : 'case:') + id, ok: Math.max(0, Math.min(1, (+score || 0) / 100)), mode: skill ? 'skill' : 'examiner', concepts: res && res.concepts || [], extra: { lvl: lvl, score: score, domains: dom, seed: res && res.seed } };
    if (window.JXS) JXS.log(ev);
    ev.ts = Date.now(); add(ev); afterAnswer(ev);
    return r;
  };

  /* ---------- statistics ---------- */
  function wilson(r, n) { if (!n) return [0, 1]; var z = 1.645, p = r / n, d = 1 + z * z / n, c = p + z * z / (2 * n), m = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [Math.max(0, (c - m) / d), Math.min(1, (c + m) / d)]; }
  function dim(list, name, why) {   // list: [{ok (0..1), w (weight), ts}] → a dimension, or "not enough evidence"
    var n = list.length, s = 0, w = 0, last = 0, r = 0;
    list.forEach(function (x) { var ww = x.w == null ? 1 : x.w; s += x.ok * ww; w += ww; r += x.ok; if (x.ts > last) last = x.ts; });
    var ci = wilson(r, n);
    return { name: name, why: why, n: n, enough: n >= MIN_N, score: n ? Math.round(100 * (s + 1) / (w + 2)) : null, lo: Math.round(ci[0] * 100), hi: Math.round(ci[1] * 100), last: last };
  }
  function byQ(evs) { var o = {}; evs.forEach(function (e) { if (e.qid) (o[e.qid] = o[e.qid] || []).push(e); }); return o; }
  function isAnswer(e) { return e.ok != null && !(e.extra && e.extra.skip) && (e.kind === 'mcq' || e.kind === 'open' || e.kind === 'answer' || e.kind === 'explain' || e.kind === 'boss'); }
  function spacing(evs) {   // each answer marked: first try, spaced (a day or more since the last try on it), or an immediate repeat (under an hour)
    var lastT = {};
    evs.forEach(function (e) { if (!e.qid) return; var p = lastT[e.qid]; e._gap = p == null ? null : e.ts - p; lastT[e.qid] = e.ts; });
    return evs;
  }
  function weight(e) { return e._gap == null ? .8 : e._gap >= DAY ? 1 : e._gap < 3600e3 ? .3 : .6; }
  function cardCat(key) { var cd = key && JX.card && JX.card(key); return cd && cd.c.cat || []; }

  /* ---------- MasteryEstimator ---------- */
  function profile(evs) {
    var since = Date.now() - 120 * DAY, a = spacing(evs.slice()).filter(function (e) { return e.ts >= since; });
    var ans = a.filter(isAnswer), clinical = /clinical|examiner|boss|case/;
    var dims = [
      dim(ans.filter(function (e) { return e.kind === 'mcq' && !clinical.test(e.mode || ''); }).map(function (e) { return { ok: e.ok, w: weight(e), ts: e.ts }; }), 'Recognition', 'multiple-choice answers'),
      dim(ans.filter(function (e) { return e.kind === 'open' || e.kind === 'answer' && e.mode !== 'quiz'; }).map(function (e) { return { ok: e.ok, w: weight(e), ts: e.ts }; }), 'Recall', 'answers you said or typed yourself'),
      dim(ans.filter(function (e) { return e.kind === 'explain' || cardCat(e.cid).some(function (c) { return c === 'pathogenesis' || c === 'lifecycle'; }); }).map(function (e) { return { ok: e.ok, w: weight(e), ts: e.ts }; }), 'Understanding', 'how-it-works questions and your own explanations'),
      dim(a.filter(function (e) { return e.ok != null && (e.kind === 'case' || clinical.test(e.mode || '')); }).map(function (e) { return { ok: e.ok, ts: e.ts }; }), 'Clinical application', 'Examiner cases, clinical and Boss questions'),
      dim(ans.filter(function (e) { return e._gap != null && e._gap >= DAY; }).map(function (e) { return { ok: e.ok, ts: e.ts }; }), 'Long-term retention', 'questions answered again a day or more later'),
      calibration(ans),
      dim(ans.filter(function (e) { return /socratic|tutor/.test(e.mode || '') && e.hints != null; }).map(function (e) { return { ok: e.ok >= 1 && !e.hints ? 1 : 0, ts: e.ts }; }), 'Independent reasoning', 'tutor answers right with no hint'),
      dim(a.filter(function (e) { return e.kind === 'skill'; }).map(function (e) { return { ok: e.ok, ts: e.ts }; }), 'Skills', 'skill-lab stations')
    ];
    return dims;
  }
  function calibration(ans) {   // your own confidence against how often you were right (kept apart from ability)
    var rated = ans.filter(function (e) { return e.conf != null; }), d = { name: 'Confidence calibration', why: 'answers where you said how sure you were ("sure A", "guess C")', n: rated.length, enough: rated.length >= MIN_N, score: null, last: 0 };
    if (!rated.length) return d;
    var exp = 0, act = 0;
    rated.forEach(function (e) { exp += [0, .2, .4, .6, .8, .95][e.conf] || .6; act += e.ok; if (e.ts > d.last) d.last = e.ts; });
    exp /= rated.length; act /= rated.length;
    d.score = Math.round(100 - Math.abs(exp - act) * 100); d.lo = d.hi = null;
    d.note = exp - act > .1 ? 'You tend to be more sure than right.' : act - exp > .1 ? 'You know more than you think.' : 'Your confidence matches your results.';
    return d;
  }
  function concepts(evs) {   // per organism / condition / topic: weighted accuracy with evidence counts
    var o = {}, a = spacing(evs.slice()).filter(isAnswer);
    a.forEach(function (e) {
      var ids = e.concepts && e.concepts.length ? e.concepts : e.cid && JX.cardEnts ? JX.cardEnts(e.cid).map(function (x) { return x.id; }) : [];
      ids.forEach(function (id) { var c = o[id] || (o[id] = { id: id, n: 0, s: 0, w: 0, last: 0, spacedR: 0, spacedN: 0 }); var w = weight(e); c.n++; c.s += e.ok * w; c.w += w; c.last = Math.max(c.last, e.ts); if (e._gap >= DAY) { c.spacedN++; c.spacedR += e.ok; } });
    });
    return Object.keys(o).map(function (k) { var c = o[k], ent = JX.ent && JX.ent(k); c.name = ent ? ent.sh : k; c.m = Math.round(100 * (c.s + 1) / (c.w + 2)); c.enough = c.n >= 4; return c; });
  }

  /* ---------- MisconceptionTracker ---------- */
  var CAT = {
    forgot: ['Forgot a fact', 'spaced recall', function (m) { return 'recall ' + m.name; }],
    confused: ['Mixes it up with another', 'a compare-and-quiz challenge', function (m) { return 'compare ' + m.name + ' and ' + m.otherName + ' then test me on both'; }],
    mechanism: ['How it works', 'a step-by-step explanation', function (m) { return 'first principles ' + m.name; }],
    transfer: ['Facts right, cases wrong', 'a new clinical scenario', function (m) { return 'boss ' + m.name; }],
    lucky: ['Right, but a guess', 'a follow-up "why" question', function (m) { return 'socratic ' + m.name; }],
    incomplete: ['Part of the answer missing', 'the same question, aimed at the missing part', function (m) { return 'recall ' + m.name; }],
    procedural: ['Skill-lab steps missed', 'that station again', function () { return 'skill lab'; }]
  };
  function entFor(e) { var es = e.cid && JX.cardEnts ? JX.cardEnts(e.cid) : []; var x = es.filter(function (z) { return z.kind !== 'topic'; })[0] || es[0]; return x || (e.lid && JX.lec && JX.lec(e.lid) ? { id: 'lec:' + e.lid, sh: JX.lec(e.lid).t } : null); }
  function optionEnt(e) {   // the organism the wrong option named, if it names one the item isn't about
    var it = JX.itemByKey && JX.itemByKey(e.qid, true);   // saved picks use the bank's own order
    if (!it || it.kind !== 'mcq' || !e.extra || e.extra.pick == null || !it.o) return null;
    var picked = JX.findEnts(JX.nrm(it.o[e.extra.pick] || '')).filter(function (x) { return x.kind !== 'topic'; })[0], mine = entFor(e);
    return picked && mine && picked.id !== mine.id ? picked : null;
  }
  function misconceptions(evs) {
    var a = spacing(evs.slice()), out = {}, lastRight = {}, conceptAcc = {};
    function bump(cat, ent, e, other) {
      if (!ent || cfg.memOff.misconception) return;
      var key = cat + ':' + ent.id + (other ? ':' + other.id : '');
      if (dismissed[key] && e.ts <= dismissed[key]) return;
      var m = out[key] || (out[key] = { key: key, cat: cat, id: ent.id, name: ent.sh, other: other ? other.id : '', otherName: other ? other.sh : '', n: 0, items: [], first: e.ts, last: 0, fixes: [], ev: [] });
      m.n++; m.last = e.ts; m.fixes = []; if (m.items.indexOf(e.qid) < 0) m.items.push(e.qid); m.ev.push(e.id);
    }
    a.forEach(function (e) {
      if (e.ok == null || (e.extra && e.extra.skip)) return;
      var ent = entFor(e), cid = ent && ent.id, clinical = /clinical|examiner|boss|case/.test(e.mode || '') || e.kind === 'case';
      if (cid && !clinical && isAnswer(e)) { var c = conceptAcc[cid] || (conceptAcc[cid] = { n: 0, r: 0 }); c.n++; c.r += e.ok; }
      if (e.kind === 'skill') { if (e.ok < .7) bump('procedural', { id: e.qid, sh: e.qid.replace(/^skill:/, '').replace(/:/g, ' ') }, e); return; }
      if (e.ok >= 1) {
        if (e.conf != null && e.conf <= 2) bump('lucky', ent, e);
        if (e.qid) lastRight[e.qid] = e.ts;
        Object.keys(out).forEach(function (k) { var m = out[k]; if (m.id === cid && m.cat !== 'lucky' && e.ts > m.last && !e.hints) m.fixes.push(e.ts); });   // later right answers on the concept
        return;
      }
      if (e.ok > 0 && e.ok < 1) { if (e.kind === 'open' || e.kind === 'explain') bump('incomplete', ent, e); return; }
      var other = optionEnt(e);
      if (other) bump('confused', ent, e, other);
      else if (e.qid && lastRight[e.qid] && e.ts - lastRight[e.qid] >= DAY) bump('forgot', ent, e);
      else if (clinical && conceptAcc[cid] && conceptAcc[cid].n >= 4 && conceptAcc[cid].r / conceptAcc[cid].n >= .7) bump('transfer', ent, e);
      else if (cardCat(e.cid).indexOf('pathogenesis') >= 0) bump('mechanism', ent, e);
    });
    return Object.keys(out).map(function (k) {
      var m = out[k], days = {};
      m.fixes.forEach(function (t) { days[Math.floor(t / DAY)] = 1; });
      m.status = Object.keys(days).length >= 2 ? 'resolved' : m.n >= 2 ? 'likely' : 'possible';
      m.label = CAT[m.cat][0]; m.fixName = CAT[m.cat][1]; m.cmd = CAT[m.cat][2](m);
      m.sev = m.status === 'resolved' ? 0 : Math.min(3, m.n) + (Date.now() - m.last < 3 * DAY ? 1 : 0);
      return m;
    }).sort(function (x, y) { return y.sev - x.sev || y.last - x.last; });
  }

  /* ---------- FSRS-4.5 (published default parameters) ---------- */
  var W = [0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474, 0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755], DECAY = -0.5, FACTOR = 19 / 81;
  function R(t, S) { return Math.pow(1 + FACTOR * Math.max(0, t) / S, DECAY); }
  function grade(e) { return e.ok >= 1 ? (e.conf >= 5 ? 4 : 3) : e.ok > 0 ? 2 : 1; }
  function clampD(d) { return Math.max(1, Math.min(10, d)); }
  function step(st, e) {   // one review → the new memory state {S (days), D, t (last review, ms)}
    var G = grade(e);
    if (!st) return { S: W[G - 1], D: clampD(W[4] - (G - 3) * W[5]), t: e.ts, n: 1 };
    var el = (e.ts - st.t) / DAY;
    if (el < .5) { st.n++; return st; }   // the same day: no new evidence about long-term memory
    var r = R(el, st.S), S;
    if (G === 1) S = W[11] * Math.pow(st.D, -W[12]) * (Math.pow(st.S + 1, W[13]) - 1) * Math.exp(W[14] * (1 - r));
    else S = st.S * (Math.exp(W[8]) * (11 - st.D) * Math.pow(st.S, -W[9]) * (Math.exp(W[10] * (1 - r)) - 1) * (G === 2 ? W[15] : 1) * (G === 4 ? W[16] : 1) + 1);
    var d0 = W[4], D = clampD(W[7] * d0 + (1 - W[7]) * (st.D - W[6] * (G - 3)));
    return { S: Math.max(.1, S), D: D, t: e.ts, n: st.n + 1 };
  }
  function memState(evs) {   // every question's FSRS state from its history, plus the calibration of the predictions
    var st = {}, pairs = [];
    evs.forEach(function (e) {
      if (!e.qid || e.ok == null || (e.extra && e.extra.skip) || !isAnswer(e)) return;
      var s = st[e.qid];
      if (s && (e.ts - s.t) / DAY >= .5) pairs.push([R((e.ts - s.t) / DAY, s.S), e.ok >= 1 ? 1 : 0]);
      st[e.qid] = step(s ? { S: s.S, D: s.D, t: s.t, n: s.n } : null, e);
    });
    return { st: st, pairs: pairs };
  }
  function calib(pairs) {   // predicted vs actual, in bands; log loss
    var bands = [[0, .5], [.5, .7], [.7, .85], [.85, 1.01]], out = bands.map(function (b) { return { lo: b[0], hi: Math.min(1, b[1]), n: 0, p: 0, a: 0 }; }), ll = 0;
    pairs.forEach(function (x) { var b = out.filter(function (o) { return x[0] >= o.lo && x[0] < (o.hi === 1 ? 1.01 : o.hi); })[0]; b.n++; b.p += x[0]; b.a += x[1]; var p = Math.min(.999, Math.max(.001, x[0])); ll += -(x[1] * Math.log(p) + (1 - x[1]) * Math.log(1 - p)); });
    out.forEach(function (o) { if (o.n) { o.p /= o.n; o.a /= o.n; } });
    return { n: pairs.length, bands: out, logloss: pairs.length ? ll / pairs.length : null };
  }
  function forecast(st, days) {   // mean recall estimate for the next days: with no review, and with the due reviews done (and right)
    var ids = Object.keys(st), now = Date.now(), t0 = JX.today(), out = { n: ids.length, without: [], withRev: [], scheduled: 0 };
    ids.forEach(function (id) { var it = JX.item && JX.item(id); if (it && it.due - t0 <= days) out.scheduled++; });
    if (!ids.length) return out;
    for (var k = 0; k <= days; k++) {
      var a = 0, b = 0;
      ids.forEach(function (id) {
        var s = st[id], el = (now - s.t) / DAY + k;
        a += R(el, s.S);
        var it = JX.item && JX.item(id), due = it ? it.due - t0 : 1e9;
        if (due <= k) { var dueAt = Math.max(0, due), elDue = (now - s.t) / DAY + dueAt, s2 = step({ S: s.S, D: s.D, t: 0, n: s.n }, { ts: elDue * DAY, ok: 1 }); b += R(k - dueAt, s2.S); }
        else b += R(el, s.S);
      });
      out.without.push(Math.round(100 * a / ids.length)); out.withRev.push(Math.round(100 * b / ids.length));
    }
    return out;
  }
  function atRisk(st, day) {   // questions likely below 70% on a given day (days from now), weakest first
    var now = Date.now();
    return Object.keys(st).map(function (id) { return { id: id, r: R((now - st[id].t) / DAY + day, st[id].S) }; }).filter(function (x) { return x.r < .7; }).sort(function (a, b) { return a.r - b.r; });
  }

  /* ---------- priorities (for plans and missions): why each lecture comes first ---------- */
  var PW = { due: .25, risk: .2, weak: .2, bank: .1, exam: .15, size: .1 };
  function priorities(evs, examDays) {
    var ms = JX.mastery ? JX.mastery() : [], mem = memState(evs).st, bank = {}, now = Date.now();
    (window.EXAM || []).forEach(function (s) { (s.qs || []).forEach(function (q) { if (q.lk) bank[q.lk[0]] = (bank[q.lk[0]] || 0) + 1; }); });
    var maxBank = Math.max.apply(null, [1].concat(Object.keys(bank).map(function (k) { return bank[k]; })));
    return ms.map(function (l) {
      var qs = Object.keys(mem).filter(function (id) { var it = JX.item && JX.item(id); return it && it.lid === l.id; });
      var risk = qs.length ? qs.reduce(function (s, id) { return s + (1 - R((now - mem[id].t) / DAY + (examDays || 0), mem[id].S)); }, 0) / qs.length : .5;
      var parts = { due: Math.min(1, l.due / 5), risk: risk, weak: 1 - l.m / 100, bank: (bank[l.id] || 0) / maxBank, exam: examDays == null ? 0 : examDays <= 3 ? 1 : examDays <= 7 ? .6 : .2, size: 1 - Math.min(1, (l.cards - l.done) / 25) };
      var score = 0, why = [];
      Object.keys(PW).forEach(function (k) { score += PW[k] * parts[k]; });
      if (l.due) why.push(l.due + ' review' + (l.due === 1 ? '' : 's') + ' due');
      if (qs.length && risk > .3) why.push('about ' + Math.round(risk * 100) + '% likely forgotten' + (examDays ? ' by the exam' : ''));
      if (l.m < 60) why.push('mastery ' + l.m + '%' + (l.conf === 'little' ? ' (little evidence)' : ''));
      if (l.cov < 1) why.push(Math.round((1 - l.cov) * 100) + '% not read yet');
      if ((bank[l.id] || 0) / maxBank > .6) why.push('many Q bank questions');
      return { id: l.id, t: l.t, sid: l.sid, sn: l.sn, score: Math.round(score * 100), parts: parts, why: why, left: l.cards - l.done, m: l.m, n: l.n, due: l.due };
    }).sort(function (a, b) { return b.score - a.score; });
  }

  /* ---------- after each answer: memory records (semantic, episodic, misconceptions) ---------- */
  var syncT = 0;
  function afterAnswer() { clearTimeout(syncT); syncT = setTimeout(sync, 1500); }
  function sync() {
    if (!window.JXS || !EV) return;
    var today = new Date(); today.setHours(0, 0, 0, 0);
    if (!cfg.memOff.episodic) {
      var ev = EV.filter(function (e) { return e.ts >= today.getTime() && e.ok != null; }), lec = {};
      ev.forEach(function (e) { if (e.lid) lec[e.lid] = 1; });
      if (ev.length) JXS.mem.put({ type: 'episodic', key: 'day:' + today.toISOString().slice(0, 10), value: { answers: ev.length, right: Math.round(ev.reduce(function (s, e) { return s + e.ok; }, 0)), lectures: Object.keys(lec).map(function (l) { return H.lecTitle(l); }).slice(0, 8) }, source: 'inferred', evidence: ev.slice(-20).map(function (e) { return e.id; }) });
    }
    if (!cfg.memOff.semantic) concepts(EV).filter(function (c) { return c.enough; }).forEach(function (c) { JXS.mem.put({ type: 'semantic', key: c.id, value: { name: c.name, mastery: c.m, answers: c.n, spacedRight: c.spacedR + ' of ' + c.spacedN }, source: 'inferred', conf: Math.min(1, c.n / 20), concepts: [c.id] }); });
    if (!cfg.memOff.misconception) misconceptions(EV).slice(0, 30).forEach(function (m) { JXS.mem.put({ type: 'misconception', key: m.key, value: { label: m.label, about: m.name, other: m.otherName, times: m.n, status: m.status, fix: m.fixName, questions: m.items.slice(0, 8) }, source: 'inferred', evidence: m.ev.slice(-10), conf: m.status === 'likely' ? .7 : m.status === 'resolved' ? .9 : .35, concepts: [m.id] }); });
    if (!cfg.memOff.preference) {
      var mem = JX.mem || {};
      if (mem.name) JXS.mem.put({ type: 'preference', key: 'name', value: mem.name, source: 'told' });
      JXS.mem.put({ type: 'preference', key: 'personality', value: cfg.pers, source: 'told' });
      JXS.mem.put({ type: 'preference', key: 'answer length', value: cfg.len, source: 'told' });
    }
    if (!cfg.memOff.prospective) { var p = H.progress(); (p.exams || []).slice(0, 5).forEach(function (x) { JXS.mem.put({ type: 'prospective', key: 'exam:' + x.name, value: { exam: x.name, inDays: x.d }, source: 'told' }); }); }
    if (!cfg.memOff.procedural) EV.filter(function (e) { return e.kind === 'skill'; }).slice(-20).forEach(function (e) { JXS.mem.put({ type: 'procedural', key: e.qid, value: { station: e.qid.replace(/^skill:/, ''), lastScore: Math.round(e.ok * 100) }, source: 'inferred', evidence: [e.id] }); });
  }

  /* ---------- the sheets ---------- */
  function ago(t) { if (!t) return 'never'; var d = Math.floor((Date.now() - t) / DAY); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d + ' days ago'; }
  function bar(v) { return '<span class="jx-bar"><i style="width:' + v + '%;--h:' + Math.round(v * 1.2) + '"></i></span>'; }
  function onDo(s) { s.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-jxdo]'); if (!b) return; JX.closeSheet(); if (C.pane.hidden) C.open(false); C.hear(b.getAttribute('data-jxdo')); }); }
  function profileSheet() {
    load(function (evs) {
      var ds = profile(evs), cs = concepts(evs).filter(function (c) { return c.enough; }).sort(function (a, b) { return a.m - b.m; }), mis = misconceptions(evs).filter(function (m) { return m.status !== 'resolved'; });
      var ms = memState(evs), fc = forecast(ms.st, 7), cal = calib(ms.pairs), p = H.progress(), ex = p.exams && p.exams[0];
      var h = '<p class="jl-lead">From ' + evs.filter(function (e) { return e.ok != null; }).length + ' answers on this device. A measure needs ' + MIN_N + ' answers before it gets a number; the range is how sure that number is.</p><div class="jl-dims">';
      ds.forEach(function (d) {
        h += '<div class="jl-dim"><b>' + esc(d.name) + '</b>' + (d.enough ? bar(d.score) + '<span class="jl-v">' + d.score + '%</span>' : '<span class="jl-none">Not enough evidence (' + d.n + ' of ' + MIN_N + ')</span>') +
          '<small>' + d.n + ' ' + esc(d.why) + (d.last ? ' · last ' + ago(d.last) : '') + (d.enough && d.lo != null ? ' · likely ' + d.lo + '–' + d.hi + '%' : '') + (d.note && d.enough ? ' · ' + esc(d.note) : '') + '</small></div>';
      });
      h += '</div>';
      h += '<h3>Concepts</h3>' + (cs.length ? '<ul class="jx-list">' + cs.slice(0, 5).map(function (c) { return '<li><b>' + esc(c.name) + '</b> ' + c.m + '% <small>' + c.n + ' answers · ' + c.spacedR + ' of ' + c.spacedN + ' right a day or more later</small> <button type="button" class="linkish" data-jxdo="tutor me on ' + esc(c.name) + '">Teach</button></li>'; }).join('') + '</ul>' : '<p class="jl-none">Not enough answers on any one topic yet (4 each).</p>');
      h += '<h3>Why answers go wrong</h3>' + (mis.length ? '<ul class="jx-list">' + mis.slice(0, 6).map(function (m) { return '<li><b>' + esc(m.name) + (m.otherName ? ' ↔ ' + esc(m.otherName) : '') + '</b>: ' + esc(m.label) + ' <small>' + (m.status === 'likely' ? 'likely' : 'possible, one answer so far') + ' · ' + m.n + '× · ' + ago(m.last) + '</small> <button type="button" class="linkish" data-jxdo="' + esc(m.cmd) + '">' + esc('Fix: ' + m.fixName) + '</button></li>'; }).join('') + '</ul>' : '<p class="jl-none">No pattern in your wrong answers yet.</p>');
      h += '<h3>What you\'ll remember</h3>';
      if (fc.n) {
        h += '<table class="jl-fc"><tr><th></th>' + fc.without.map(function (x, i) { return '<th>' + (i === 0 ? 'Today' : '+' + i) + '</th>'; }).join('') + '</tr><tr><th>No review</th>' + fc.without.map(function (x) { return '<td>' + x + '</td>'; }).join('') + '</tr>' + (fc.scheduled ? '<tr><th>Reviews done</th>' + fc.withRev.map(function (x) { return '<td>' + x + '</td>'; }).join('') + '</tr>' : '') + '</table>' + (fc.scheduled ? '' : '<small class="jl-note">No reviews are scheduled this week, so there is no "with reviews" line.</small>');
        h += '<small class="jl-note">An estimate (FSRS-4.5, default settings, not tuned to you) over ' + fc.n + ' questions you have answered. ' + (cal.n >= 20 ? 'Checked on ' + cal.n + ' of your later answers: ' + cal.bands.filter(function (b) { return b.n; }).map(function (b) { return 'said ' + Math.round(b.p * 100) + '%, got ' + Math.round(b.a * 100) + '% (' + b.n + ')'; }).join('; ') + '.' : 'Not checked against your answers yet (' + cal.n + ' of 20 needed).') + '</small>';
        if (ex) { var rk = atRisk(ms.st, ex.d); h += '<p>' + esc(ex.name) + ' in ' + ex.d + ' day' + (ex.d === 1 ? '' : 's') + ': ' + (rk.length ? rk.length + ' question' + (rk.length === 1 ? ' is' : 's are') + ' likely below 70% by then. <button type="button" class="linkish" data-jxdo="recall due">Review them</button>' : 'nothing you have answered is likely below 70% by then.') + ' This is not a prediction of your mark.</p>'; }
      } else h += '<p class="jl-none">Answer some questions first: the forecast is built from them.</p>';
      h += '<p class="jl-acts"><button type="button" class="jx-go" data-jlmem="1">Memory</button> <button type="button" class="jx-go" data-jxdo="what should i study">What next?</button></p>';
      var s = JX.sheet('jl-sheet', 'Learning profile', h); onDo(s);
      s.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-jlmem]')) memorySheet(); });
    });
  }
  var TYPES = [['working', 'Working', 'what we are talking about now'], ['episodic', 'Sessions', 'what you did each day'], ['semantic', 'Knowledge', 'how well you know each topic'],
    ['misconception', 'Misconceptions', 'patterns in wrong answers'], ['preference', 'Preferences', 'what you told me you like'], ['procedural', 'Skills', 'skill-lab practice'], ['prospective', 'Plans', 'exams, missions and goals']];
  function val(v) { if (v == null) return ''; if (typeof v !== 'object') return String(v); return Object.keys(v).map(function (k) { var x = v[k]; return k + ': ' + (Array.isArray(x) ? x.join(', ') : typeof x === 'object' && x ? JSON.stringify(x) : x); }).join(' · '); }
  function memorySheet(open) {
    if (!window.JXS) { C.reply('The memory bank isn\'t available here.'); return; }
    JXS.mem.list({ limit: 1000 }, function (err, rows) {
      rows = rows || [];
      var h = '<p class="jl-lead">What I keep about you, on this device only. "Told" is what you said; "inferred" is what I worked out from your answers (it never overrides what you told me). Switch a kind off and I stop keeping and using it.</p>';
      TYPES.forEach(function (t) {
        var off = !!cfg.memOff[t[0]], list = t[0] === 'working' ? workingRows() : rows.filter(function (r) { return r.type === t[0]; });
        h += '<details class="jl-mt"' + (open === t[0] ? ' open' : '') + '><summary><b>' + t[1] + '</b> <small>' + list.length + ' · ' + t[2] + '</small><label class="jl-sw"><input type="checkbox" data-jloff="' + t[0] + '"' + (off ? '' : ' checked') + '> on</label></summary>';
        h += list.length ? '<ul class="jl-recs">' + list.slice(0, 40).map(function (r) {
          return '<li><div><b>' + esc(r.key) + '</b> <small class="jl-src jl-' + r.source + '">' + r.source + '</small>' + (r.updated ? ' <small>' + ago(r.updated) + '</small>' : '') + '<div class="jl-val">' + esc(val(r.value)) + '</div></div>' +
            (r.id ? '<span><button type="button" data-jledit="' + esc(r.id) + '">Correct</button><button type="button" data-jldel="' + esc(r.id) + '" data-jlkey="' + esc(r.type + '|' + r.key) + '">Delete</button></span>' : '') + '</li>'; }).join('') + '</ul>' : '<p class="jl-none">Nothing kept.</p>';
        h += '</details>';
      });
      h += '<p class="jl-acts"><button type="button" class="jx-go" data-jlexp="1">Export my data</button> <button type="button" class="jx-go jl-danger" data-jlreset="1">Reset memory</button></p><div class="jl-out" hidden></div>';
      var s = JX.sheet('jl-sheet', 'Memory', h);
      s.addEventListener('change', function (e) { var c = e.target.getAttribute && e.target.getAttribute('data-jloff'); if (!c) return; if (e.target.checked) delete cfg.memOff[c]; else cfg.memOff[c] = true; JX.saveCfg(); });
      s.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('button'); if (!b) return;
        var id = b.getAttribute('data-jldel'), ed = b.getAttribute('data-jledit');
        if (id) { var tk = b.getAttribute('data-jlkey').split('|'); forget(tk[0], tk[1], id, function () { memorySheet(tk[0]); }); return; }
        if (ed) { var r = rows.filter(function (x) { return x.id === ed; })[0]; if (!r) return; var nv = window.prompt('Correct "' + r.key + '":', typeof r.value === 'object' ? JSON.stringify(r.value) : r.value); if (nv == null) return; var v = nv; try { v = JSON.parse(nv); } catch (x) {} correct(r, v, function () { memorySheet(r.type); }); return; }
        if (b.getAttribute('data-jlexp')) { JXS.exportAll(function (er, data) { var out = s.querySelector('.jl-out'); if (er) { out.hidden = false; out.textContent = 'Export failed: ' + er; return; } var txt = JSON.stringify(data, null, 1); try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = 'jarvis-memory-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); a.remove(); } catch (x) {} out.hidden = false; out.innerHTML = '<p>' + data.events.length + ' answers, ' + data.memory.length + ' memories. If no file was saved, copy it from here:</p><textarea readonly rows="6">' + esc(txt.slice(0, 200000)) + '</textarea>'; }); return; }
        if (b.getAttribute('data-jlreset')) { if (b.getAttribute('data-sure')) { resetAll(function () { JX.closeSheet(); C.reply('Memory reset. Your study progress in the app is untouched.'); }); } else { b.setAttribute('data-sure', '1'); b.textContent = 'Tap again: delete all ZENO memory and answers'; } }
      });
    });
  }
  function workingRows() { var st = JX.sense ? JX.sense.state : null; if (!st) return []; var t = st.topic || {}; return [{ type: 'working', key: 'topic', value: (t.ents || []).map(function (id) { var e = JX.ent(id); return e ? e.sh : id; }).join(', ') || '—', source: 'inferred', updated: t.t }].concat(st.turns.slice(-5).reverse().map(function (x, i) { return { type: 'working', key: 'turn ' + (i + 1), value: x.u + ' (' + x.i + ')', source: 'told', updated: x.t }; })); }
  function forget(type, key, id, cb) {   // deleting a record also stops what it fed: a dismissed misconception isn't rebuilt from the old answers
    if (type === 'misconception') { dismissed[key] = Date.now(); if (window.JXS) JXS.kv.set('learn.dismissed', JSON.stringify(dismissed)); }
    if (type === 'preference' && key === 'name' && JX.mem) { delete JX.mem.name; JX.saveMem(); }
    JXS.mem.del(id, function () { if (cb) cb(); });
  }
  function correct(r, v, cb) {   // a correction is what you told me: it wins over what I inferred
    if (r.type === 'preference' && r.key === 'personality' && /^(professional|friendly|strict|sarcastic)$/.test(v)) { cfg.pers = v; JX.saveCfg(); }
    if (r.type === 'preference' && r.key === 'answer length' && /^(short|normal|detailed)$/.test(v)) { cfg.len = v; JX.saveCfg(); }
    if (r.type === 'preference' && r.key === 'name' && JX.mem) { JX.mem.name = String(v); JX.saveMem(); }
    JXS.mem.put({ type: r.type, key: r.key, value: v, source: 'told', force: true }, function () { if (cb) cb(); });
  }
  function resetAll(cb) { dismissed = {}; EV = []; JXS.reset('all', function () { if (cb) cb(); }); }

  /* ---------- chat ---------- */
  var RX = {
    profile: /^(?:show |open )?(?:me )?(?:my )?(?:learning |neural |study )?profile$|^how am i (?:learning|doing)(?: really)?$|^(?:my )?(?:strengths and weaknesses|learning model)$/,
    memory: /^(?:show |open )?(?:me )?(?:my |your )?(?:memory|memories|memory dashboard)$|^what do you (?:remember|know) about me$|^what have you (?:remembered|learned) about me$/,
    mis: /^(?:show |what are )?(?:my )?(?:misconceptions|mix ?ups|what do i (?:keep )?(?:confus|mix)\w*(?: up)?|why do i get (?:things|it|them) wrong)$/,
    fc: /^(?:what will i forget|(?:my )?(?:retention|forgetting)(?: forecast| curve)?|forecast|exam readiness|am i ready(?: for (?:the|my) exam)?)$/,
    forget: /^forget (?:that |about )?(?:my )?(.+)$/
  };
  var th = JX.think;
  JX.think = function (t, raw) {
    if (!(JX.pending && JX.pending()) && !(JX.mode && JX.mode())) {
      if (RX.profile.test(t)) { C.reply('Here is your learning profile.'); profileSheet(); return true; }
      if (RX.memory.test(t)) { C.reply('Here is what I keep about you. You can correct, delete or switch off any of it.'); memorySheet(); return true; }
      if (RX.mis.test(t)) { load(function (evs) { var ms = misconceptions(evs).filter(function (m) { return m.status !== 'resolved'; });
        if (!ms.length) { C.reply('I don\'t see a pattern in your wrong answers yet. I need at least one wrong answer I can explain, and two before I call it likely.'); return; }
        var m = ms[0]; C.reply((m.status === 'likely' ? 'Most likely: ' : 'Possibly, from one answer so far: ') + m.name + (m.otherName ? ' gets mixed up with ' + m.otherName : ': ' + m.label.toLowerCase()) + ' (' + m.n + ' time' + (m.n === 1 ? '' : 's') + '). The fix: ' + m.fixName + '. Say "fix it" to start.');
        JX.askBack('Fix it now?', ['Yes', 'No'], function (i) { if (i === 0) C.hear(m.cmd); else C.reply('Okay.'); }); }); return true; }
      if (RX.fc.test(t)) { load(function (evs) { var ms = memState(evs), fc = forecast(ms.st, 7), p = H.progress(), ex = p.exams && p.exams[0];
        if (!fc.n) { C.reply('I need some answers first: the forecast is built from the questions you have answered.'); return; }
        var rk = atRisk(ms.st, ex ? ex.d : 3);
        C.reply('Estimate over ' + fc.n + ' questions: about ' + fc.without[0] + '% today, ' + fc.without[7] + '% in a week with no review, ' + fc.withRev[7] + '% if you do the reviews when they are due. ' + (ex ? rk.length + ' are likely below 70% by ' + ex.name + '. ' : '') + 'It\'s an estimate, not a mark.'); }); return true; }
      var m = t.match(RX.forget);
      if (m && window.JXS && !/^(it|that|this)$/.test(m[1])) { var k = m[1].replace(/^(the |about )/, ''); JXS.mem.list({ limit: 1000 }, function (e, rows) { var hit = (rows || []).filter(function (r) { return JX.nrm(r.key).indexOf(JX.nrm(k)) >= 0 || JX.nrm(val(r.value)).indexOf(JX.nrm(k)) >= 0; });
        if (!hit.length) { C.reply('I don\'t keep anything about "' + k + '".'); return; }
        var n = hit.length; hit.forEach(function (r) { forget(r.type, r.key, r.id); }); C.reply('Forgotten: ' + n + ' record' + (n === 1 ? '' : 's') + ' about ' + k + '.'); }); return true; }
    }
    return th(t, raw);
  };

  JX.learn = { load: load, profile: function (cb) { load(function (e) { cb(profile(e)); }); }, concepts: function (cb) { load(function (e) { cb(concepts(e)); }); },
    misconceptions: function (cb) { load(function (e) { cb(misconceptions(e)); }); }, forecast: function (days, cb) { load(function (e) { cb(forecast(memState(e).st, days)); }); },
    calibration: function (cb) { load(function (e) { cb(calib(memState(e).pairs)); }); }, atRisk: function (day, cb) { load(function (e) { cb(atRisk(memState(e).st, day)); }); },
    priorities: function (examDays, cb) { load(function (e) { cb(priorities(e, examDays)); }); }, profileSheet: profileSheet, memorySheet: memorySheet, sync: sync,
    _fsrs: { R: R, step: step, W: W }, _calc: { profile: profile, concepts: concepts, misconceptions: misconceptions, memState: memState, calib: calib, forecast: forecast, wilson: wilson },
    _reset: function () { EV = null; } };
  setTimeout(function () { load(function () { sync(); }); }, 2500);   // the history, in the background after the app has started; the memory records follow it
})();
