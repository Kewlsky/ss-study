/* Jarvis · Project Sentience, phase V (Nexus): Examiner 2.0, the performance clock and the local-model slot.
   Examiner 2.0 sits on the Examiner you know (jx-clinic.js) and changes none of its marks:
   - A seeded patient: each attempt gets a seed (the case and how many times you've done it), which fixes the
     patient's manner and their worry and hope for the visit (ideas, concerns, expectations). The seed is saved with
     the attempt, so the same attempt can be replayed. The seed never changes a clinical fact: history, signs and
     results always come from the case file.
   - The patient and the examiner stay separate: the patient answers what you ask them (they now also answer
     "are you worried about anything?", "what were you hoping for?", "can you confirm your name?" and a summary),
     and the examiner only marks.
   - Communication is marked from what you actually said (introduced yourself, checked who the patient is, started
     with an open question, asked about worries, asked "anything else?", summarised), out of 10, shown on its own:
     it is not added to the 100, so old scores and Nexus prime stay comparable.
   - Domain scores across your cases (history, examination, tests, diagnosis, differentials, management, viva,
     communication), each with how many cases it's built from; fewer than 3 cases says "not enough evidence".
   - A review after each case: what cost the most marks, with a way to practise each one.
   The local-model slot: Jarvis can use an on-phone model if one is ever installed, through JX.localModel. None is
   installed (the owner chose not to download one), so everything runs on Jarvis's own rules and your lectures, and
   it says so when asked. Nothing here downloads anything.
   The performance clock: JX.perf times each reply (think) so slow paths show up in the tests. */
(function () {
  'use strict';
  var C = window.JXCORE, JX = window.JX;
  if (!C || !JX) return;
  var H = C.H, esc = C.esc, KEY = 'jx-exam2', MIN_CASES = 3;
  var S = { v: 1, att: {}, hist: [] };
  try { var raw = JSON.parse(localStorage.getItem(KEY) || 'null'); if (raw && raw.v === 1) S = raw; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  /* ---------- the seed ---------- */
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul ? Math.imul(h, 16777619) : (h * 16777619) % 4294967296; } return h >>> 0; }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  var MANNER = ['calm', 'anxious', 'chatty'];
  var WORRY = ['I\'m worried it could be something serious.', 'I\'m worried about missing more work.', 'I\'m worried I\'ll pass it on to my family.', 'Mostly I just want to know what\'s causing it.'];
  var WORRY_BABY = ['I\'m worried because they\'re so little.', 'I\'m worried it\'s something serious.', 'I\'m worried I did something wrong.'];
  var HOPE = ['I was hoping for something to make it stop.', 'I\'d like to know what it is, maybe a test.', 'Some reassurance, really.'];
  var IDEA = ['I don\'t really know. That\'s why I came.', 'I wondered if it was something I ate, but I\'m not sure.', 'I haven\'t a clue, to be honest.'];
  function patientState(cs, attempt) {
    var seed = hash(cs.id + ':' + attempt), r = rng(seed), baby = !!(cs.patient && (cs.patient.months || cs.patient.days));
    function pick(a) { return a[Math.floor(r() * a.length)]; }
    return { seed: seed, attempt: attempt, manner: pick(MANNER), worry: pick(baby ? WORRY_BABY : WORRY), hope: pick(HOPE), idea: pick(IDEA), baby: baby, comm: {}, said: 0 };
  }

  /* ---------- the patient: extra things they answer (never clinical facts) ---------- */
  var RX = {
    intro: /\b(my name is|im (a |an |the )?(doctor|dr|student|medical student|junior doctor|fy1|foundation)|i am (a |an |the )?(doctor|dr|student|medical student)|nice to meet you)\b/,
    id: /\b(confirm|check) (your|the) (name|full name|date of birth|age|details)|\b(whats|what is|may i have|can i (have|get)|tell me) your (full )?name\b|\bhow old are you\b|\byour date of birth\b/,
    open: /^(hello |hi |good (morning|afternoon|evening) )?(what brings you|how can i help|what can i do for you|whats (been )?(wrong|going on|the (problem|matter))|what seems to be|tell me (about )?(what|whats|why)|what happened|how have you been|how are you feeling|what made you come)/,
    worry: /\b(worried|worry|worries|worrying|concern|concerns|concerned|scared|frightened|anxious about)\b/,
    hope: /\b(hoping|hope|expect|expecting|expectations?|want(ed)? (from|out of) (today|this visit|the visit)|like (us|me) to do)\b/,
    idea: /\b(what do you think (it is|is going on|is causing|caused)|any ideas? (about|what|why)|what (are|were) your thoughts|do you have any idea what)\b/,
    more: /\banything else\b/,
    sum: /^(so |okay so |ok so )?(to summari[sz]e|let me (just )?summari[sz]e|just to summari[sz]e|in summary|so you(ve| have) (had|been)|so far you(ve| have))\b/
  };
  JX.caseEngine2 = function (E, cs) {
    var attempt = (S.att[cs.id] || 0) + 1, st = patientState(cs, attempt), ask0 = E.ask, p = cs.patient || {};
    E.state = st; E.seed = st.seed;
    E.ask = function (t, forced) {
      if (forced) return ask0.apply(E, arguments);
      var n = JX.nrm(t), r = null;
      st.said++;
      if (RX.intro.test(n)) st.comm.intro = 1;
      if (st.said <= 3 && RX.open.test(n)) st.comm.open = 1;
      if (RX.more.test(n)) st.comm.more = 1;
      if (RX.sum.test(n)) { st.comm.sum = 1; r = { text: 'Yes, that\'s right.' + (st.manner === 'chatty' ? ' You\'ve got it all.' : ''), ids: [], got: [] }; }
      else if (RX.id.test(n)) { st.comm.id = 1; r = { text: st.baby ? 'This is ' + (p.name || 'my baby') + '.' : 'Yes, I\'m ' + (p.name || 'the patient') + (p.age ? ', ' + p.age : '') + '.', ids: [], got: [] }; }
      else if (RX.worry.test(n) && /\b(you|your)\b/.test(n)) { st.comm.ice = 1; r = { text: st.worry, ids: [], got: [] }; }
      else if (RX.hope.test(n) && /\b(you|your)\b/.test(n)) { st.comm.ice = 1; r = { text: st.hope, ids: [], got: [] }; }
      else if (RX.idea.test(n)) { st.comm.ice = 1; r = { text: st.idea, ids: [], got: [] }; }
      if (!r) r = ask0.apply(E, arguments);
      if ((!r || !r.text) && RX.intro.test(n)) r = { text: st.manner === 'anxious' ? 'Hello. Thank you for seeing me.' : 'Hello, nice to meet you.', ids: [], got: [] };
      if (r && st.manner === 'anxious' && !st.pref && r.text) { st.pref = 1; r.text = 'Sorry, I\'m a bit nervous. ' + r.text; }
      return r;
    };
  };
  var COMM = [['intro', 'Introduced yourself', 2], ['id', 'Checked who the patient is', 1], ['open', 'Started with an open question', 2], ['ice', 'Asked about their worries, ideas or hopes', 2], ['more', 'Asked "anything else?"', 1], ['sum', 'Summarised back to the patient', 2]];
  JX.caseScore2 = function (E, cs) {
    var c = (E.state && E.state.comm) || {}, e = cs ? entOf(cs) : null, items = COMM.map(function (x) { return { t: x[1], m: x[2], got: c[x[0]] ? x[2] : 0 }; }), m = 0;
    items.forEach(function (x) { m += x.got; });
    return { n: 'Communication', of: 10, m: m, items: items, seed: E.seed, attempt: E.state && E.state.attempt, concepts: e ? [e.id] : [] };
  };

  /* ---------- after the case: what cost marks, and how to practise it ---------- */
  function entOf(cs) { var e = JX.findEnts ? JX.findEnts(JX.nrm(cs.topic || '')).filter(function (x) { return x.kind !== 'topic'; })[0] : null; return e || (JX.findEnts ? JX.findEnts(JX.nrm(cs.topic || ''))[0] : null); }
  var PRACTICE = {
    History: function (cs) { return ['Same patient, ask more', 'examine me on ' + (cs.topic || '')]; },
    Examination: function (cs) { return ['Another patient', 'examine me on ' + (cs.system || cs.topic || '')]; },
    Investigations: function (cs, e) { return e ? ['How ' + e.sh + ' is diagnosed', 'socratic ' + e.sh] : null; },
    Diagnosis: function (cs, e) { return e ? ['Explain ' + e.sh + ' back to me', 'feynman ' + e.sh] : null; },
    Differentials: function (cs, e) { return e ? ['Tell it apart: a Boss round', 'boss ' + e.sh] : null; },
    Management: function (cs, e) { return e ? ['Quiz on ' + e.sh, 'quiz me on ' + e.sh] : null; },
    Viva: function (cs, e) { return e ? ['Build it from the basics', 'first principles ' + e.sh] : null; }
  };
  function fmt(n) { return (Math.round(n * 2) / 2).toString(); }
  JX.caseReview = function (cs, res, lv, E) {
    var e = entOf(cs), lost = [];
    res.secs.forEach(function (s) { (s.items || []).forEach(function (it) { if (it.m > 0 && it.got < it.m) lost.push({ sec: s.n, t: it.t, lost: it.m - it.got }); else if (it.m < 0) lost.push({ sec: s.n, t: it.t, lost: -it.m }); }); if (!s.items && s.m < s.of) lost.push({ sec: s.n, t: s.n, lost: s.of - s.m }); });
    lost.sort(function (a, b) { return b.lost - a.lost; });
    var secs = {}, acts = [];
    lost.slice(0, 4).forEach(function (x) { if (!secs[x.sec]) { secs[x.sec] = 1; var p = PRACTICE[x.sec] && PRACTICE[x.sec](cs, e); if (p) acts.push(p); } });
    var h = '<div class="jx2-rev"><h3>Your review</h3>';
    h += lost.length ? '<ol>' + lost.slice(0, 4).map(function (x) { return '<li>' + esc(x.t) + ' <small>(' + esc(x.sec) + ', −' + fmt(x.lost) + ')</small></li>'; }).join('') + '</ol>' : '<p>Nothing lost. Try the next level.</p>';
    if (acts.length) h += '<p class="jl-acts">' + acts.slice(0, 3).map(function (a) { return '<button type="button" class="jx-go" data-jxdo="' + esc(a[1]) + '">' + esc(a[0]) + '</button>'; }).join(' ') + '</p>';
    var cm = res.comm;
    if (cm) h += '<details class="jxe-ck"' + (cm.m < 6 ? ' open' : '') + '><summary>Communication <b>' + cm.m + '/10</b> <small>(on its own, not in the 100)</small></summary><ul>' + cm.items.map(function (it) { return '<li class="' + (it.got ? 'y' : 'n') + '"><span>' + esc(it.t) + '</span><b>' + it.got + '/' + it.m + '</b></li>'; }).join('') + '</ul></details>';
    h += '<small class="jx-muted">Patient seed ' + (cm && cm.seed) + ' · attempt ' + (cm && cm.attempt || (E && E.state && E.state.attempt) || 1) + '. The seed sets the patient\'s manner and worries only; the clinical facts come from the case.</small></div>';
    return h;
  };
  var rc0 = JX.recordCase;
  if (rc0) JX.recordCase = function (id, score, lvl, res) {
    if (res && res.secs && !/^skill:/.test(id)) {
      res.concepts = res.comm && res.comm.concepts || []; res.seed = res.comm && res.comm.seed;
      S.att[id] = (S.att[id] || 0) + 1;
      var dom = {}; res.secs.forEach(function (s) { if (s.of > 0) dom[s.n] = Math.round(100 * Math.max(0, Math.min(s.of, s.m)) / s.of); }); if (res.comm) dom.Communication = res.comm.m * 10;
      S.hist.push({ id: id, lv: lvl, t: Date.now(), seed: res.seed, total: score, dom: dom }); if (S.hist.length > 60) S.hist.shift();
      save();
    }
    return rc0.apply(JX, arguments);
  };
  function domains() {   // averages per domain over your last 20 cases, each with its count
    var h = S.hist.slice(-20), o = {};
    h.forEach(function (x) { Object.keys(x.dom || {}).forEach(function (k) { var d = o[k] || (o[k] = { n: 0, s: 0 }); d.n++; d.s += x.dom[k]; }); });
    return Object.keys(o).map(function (k) { return { name: k, n: o[k].n, avg: Math.round(o[k].s / o[k].n), enough: o[k].n >= MIN_CASES }; }).sort(function (a, b) { return a.avg - b.avg; });
  }
  function domainReply() {
    var d = domains(), n = S.hist.length;
    if (!n) { C.reply('You haven\'t finished an Examiner case yet. Say examine me to start one.'); return; }
    var ok = d.filter(function (x) { return x.enough; });
    if (!ok.length) { C.reply('Not enough evidence yet: ' + n + ' case' + (n === 1 ? '' : 's') + ' finished, I need ' + MIN_CASES + ' before I compare your domains.'); return; }
    var w = ok[0], s = ok[ok.length - 1];
    C.replyHtml('<div class="jv-ans"><b class="jv-at">Examiner domains · last ' + Math.min(20, n) + ' cases</b><ul class="jx-list">' + d.map(function (x) { return '<li><b>' + esc(x.name) + '</b> ' + (x.enough ? x.avg + '%' : 'not enough evidence') + ' <small>' + x.n + ' case' + (x.n === 1 ? '' : 's') + '</small></li>'; }).join('') + '</ul></div>',
      'Your weakest domain is ' + w.name + ' at ' + w.avg + '%, over ' + w.n + ' cases. Your strongest is ' + s.name + ' at ' + s.avg + '%.');
  }

  /* ---------- the local-model slot (interface only: nothing installed, nothing downloaded) ---------- */
  JX.localModel = {
    profiles: [
      { id: 'rules', name: 'ZENO\'s own rules and your lectures', ready: true, note: 'what runs now, on every phone' },
      { id: 'phone-small', name: 'A small on-phone model', ready: false, note: 'not installed: the owner chose not to download one' }
    ],
    available: function () { return !!(window.SSApp && typeof SSApp.llmReady === 'function' && SSApp.llmReady()); },
    active: function () { return JX.localModel.available() ? 'phone-small' : 'rules'; },
    generate: function (prompt, cb) { if (!JX.localModel.available()) { cb('absent', null); return; } cb('absent', null); }   // the bridge would go here; until then every caller falls back to the rules
  };

  /* ---------- the performance clock ---------- */
  var perf = { n: 0, slow: [] };
  JX.perf = perf;
  var th = JX.think;
  JX.think = function (t, raw) {
    var t0 = (window.performance && performance.now) ? performance.now() : Date.now();
    var m, r;
    if (!(JX.pending && JX.pending()) && !(JX.mode && JX.mode())) {
      if (/^(?:my |show (?:me )?my )?examiner (?:scores|domains|profile|stats|results)$|^how am i doing (?:in|on|at) (?:the )?examiner$/.test(t)) { domainReply(); r = true; }
      else if (/^(?:local model|on ?phone (?:ai|model)|offline (?:ai|model)|which (?:ai|model) are you using|are you (?:using )?(?:an? )?(?:local|offline) (?:ai|model))\??$/.test(t)) {
        var lm = JX.localModel;
        C.reply(lm.available() ? 'An on-phone model is installed and ready.' : 'No on-phone model is installed: the owner chose not to download one. I run on my own rules and your lectures' + '. The owner\'s copy can also ask Claude when its key is set.');
        r = true;
      }
    }
    if (!r) r = th(t, raw);
    var ms = ((window.performance && performance.now) ? performance.now() : Date.now()) - t0;
    perf.n++; perf.last = ms;
    if (ms > 150) { perf.slow.push([t.slice(0, 40), Math.round(ms)]); if (perf.slow.length > 20) perf.slow.shift(); }
    return r;
  };
  JX.exam2 = { state: S, patientState: patientState, domains: domains, hash: hash };
})();
