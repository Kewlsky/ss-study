/* GIT Study (v3.1 Nexus) — Jarvis Skill lab: the neurological examination stations, live.
   Virtual patient: a named patient with a complaint ("Omar, 56, woke up with his face drooping…"). You examine by picking a tool and
   tapping a body part, or by typing or talking ("close your eyes", "test the right biceps reflex", "Rinne on both ears"). The patient
   reacts on screen and answers. Then you report what you found (a structured report, marked field by field) and answer a short viva.
   Out of 100: conduct 10, steps 60 (the handout's checklist), report 15, viva 15. A patient case can run several stations in a row.
   Training: pick the patient, step chips, hints, a live checklist, no clock. OSCE: a normal classmate volunteer and a clock.
   Final: a hidden patient case and a clock.
   With a partner: examine a classmate in front of the supervisor, who ticks the checklist; How? shows the technique with a demo.
   The checklist wording is from the skill lab handout; findings, patients, tips and viva answers are standard medicine drafts:
   check them with your tutor. ES5. */
(function () {
  'use strict';
  var C = window.JXCORE, JX = window.JX, SK = window.SKILLS, SC = window.SKSCENE;
  if (!C || !JX || !SK || !SC) return;
  var esc = C.esc, el = C.el, sd = SK.sd, op = SK.op;
  var ST = {}; SK.stations.forEach(function (s) { ST[s.id] = s; });
  var CASE = {}; SK.cases.forEach(function (c) { CASE[c.id] = c; });
  var MIN = { cn: 9, motor: 8, sens: 8, gait: 6, mse: 7 };
  var LVN = { training: 'Training', osce: 'OSCE', final: 'Final' };
  var TOOLC = { cotton: '#ffffff', pin: '#ff8f8f', hot: '#ff9f5a', cold: '#7fd1ff', f128: '#cfd8e3', f512: '#cfd8e3', hammer: '#e2574c', stick: '#f2a65a', torch: '#fff3b0', perc: '#b9f3ff', steth: '#cfd8e3', tape: '#ffd76a' };
  function cap(t) { return t ? t.charAt(0).toUpperCase() + t.slice(1) : ''; }
  function norm(t) { return String(t || '').toLowerCase().replace(/[‘’'`]/g, '').replace(/[.;!?]+(\s|$)/g, ', ').replace(/[^a-z0-9\/\s,]+/g, ' ').replace(/\s*,[\s,]*/g, ', ').replace(/\s+/g, ' ').replace(/^[\s,]+|[\s,]+$/g, ''); }
  var EXCL = { 'm-inspect': /\b(tone|power|strength|reflex(es)?|jerks?|clonus|plantar|drift|rigid\w*|spastic\w*|sensation|touch|pin)\b/, 'vii-taste': /posterior|back of (the )?tongue|epiglott/ };
  function matches(st, p) {   // every action named in this part; the longest wins where two overlap
    var ms = [];
    st.acts.forEach(function (a) { if (!a.kw || (EXCL[a.id] && EXCL[a.id].test(p))) return; var m = a.kw.exec(p); if (m && m[0].length) ms.push({ a: a, i: m.index, e: m.index + m[0].length }); });
    var pre = ms.filter(function (m) { return m.a.id === 'close' || m.a.id === 'open'; }), keep = [];
    ms.filter(function (m) { return m.a.id !== 'close' && m.a.id !== 'open'; }).sort(function (u, v) { return (v.e - v.i) - (u.e - u.i); }).forEach(function (m) { if (!keep.some(function (k) { return m.i < k.e && k.i < m.e; })) keep.push(m); });
    keep.sort(function (u, v) { return u.i - v.i; });
    return { pre: pre, main: keep };
  }
  function fmt(n) { return String(Math.round(n * 2) / 2); }
  function assign(o, p) { for (var k in p) o[k] = p[k]; return o; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function has(t, w) {   // a word or phrase in the text, not straight after "no", "not", "without"
    var i = -1, k = ' ' + w;
    while ((i = t.indexOf(k, i + 1)) >= 0) {
      if (!/\b(no|not|without|absent|negative for|isnt|non)\s+(\w+\s+)?$/.test(t.slice(Math.max(0, i - 20), i) + ' ')) return true;
    }
    return false;
  }
  function allItems(st) { return st.conduct.concat(st.items); }
  function scnOf(st, id) { return st.scn.filter(function (x) { return x.id === id; })[0] || st.scn[0]; }

  /* ---------- reading what you say ---------- */
  function sidesOf(t) {
    var r = /\b(right|rt)\b/.test(t), l = /\b(left|lt)\b/.test(t);
    if (/\b(both|bilateral\w*|each side|either side|two sides|each (eye|ear|nostril|hand|arm|leg|foot|side|way))\b/.test(t) || (r && l)) return ['R', 'L'];
    return r ? ['R'] : l ? ['L'] : [];
  }
  var RW = [
    [/\b(forehead|brow|v1|ophthalmic)\b/, 'forehead'], [/\b(cheeks?|v2|maxillary)\b/, 'cheek'], [/\b(jaw|chin|mandib\w*|v3)\b/, 'jaw'],
    [/\b(eyes?|cornea\w*|pupils?)\b/, 'eye'], [/\b(ears?|mastoid|concha|tragus)\b/, 'ear'], [/\b(nose|nostrils?)\b/, 'nose'], [/\b(mouth|tongue|palate|uvula|throat|lips?)\b/, 'mouth'], [/\bneck\b/, 'neck'],
    [/\b(big toe|toes?|hallux)\b/, 'toe'], [/\b(foot|feet|soles?)\b/, 'foot'], [/\b(ankles?|malleol\w*|achilles)\b/, 'ankle'], [/\b(shins?|calf|calves|lower leg)\b/, 'shin'], [/\b(knees?|patell\w*)\b/, 'knee'],
    [/\b(inner thigh|medial thigh)\b/, 'ithigh'], [/\b(thighs?|quadriceps)\b/, 'thigh'], [/\b(hips?|iliac)\b/, 'hip'], [/\b(abdomen|abdominal|belly|tummy|umbilicus|t10)\b/, 'abdomen'], [/\b(chest|sternum|nipple|t4)\b/, 'chest'],
    [/\b(fingers?|fingertips?)\b/, 'finger'], [/\b(hands?|palms?)\b/, 'hand'], [/\b(wrists?|styloid|brachioradialis|supinator)\b/, 'wrist'], [/\bforearms?\b/, 'forearm'], [/\b(elbows?|olecranon|triceps)\b/, 'elbow'],
    [/\b(upper arms?|biceps|deltoid)\b/, 'arm'], [/\b(shoulders?|clavicle)\b/, 'shoulder'],
    [/\b(right iliac fossa|rif|mcburney\w*|right lower quadrant|rlq)\b/, 'rif'], [/\b(left iliac fossa|lif|left lower quadrant|llq)\b/, 'lif'],
    [/\b(right hypochondri\w*|right upper quadrant|ruq|under the right (ribs?|costal margin))\b/, 'rhc'], [/\b(left hypochondri\w*|left upper quadrant|luq|under the left (ribs?|costal margin))\b/, 'lhc'],
    [/\bepigastri\w*/, 'epi'], [/\b(umbilical region|periumbilical|around the (umbilicus|belly button|navel)|central abdomen)\b/, 'umb'], [/\b(suprapubic|hypogastri\w*)\b/, 'hyp'],
    [/\bright (flank|lumbar)\b/, 'rflank'], [/\bleft (flank|lumbar)\b/, 'lflank'], [/\bright (kidney|loin|renal angle)\b/, 'rloin'], [/\bleft (kidney|loin|renal angle)\b/, 'lloin'],
    // "the left side of the abdomen": the three regions down that side (a flank test takes the flank)
    [/\bright (side|half)\b(?! of (the |your )?(bed|couch|patient))/, 'rhc'], [/\bright (side|half)\b(?! of (the |your )?(bed|couch|patient))/, 'rflank'], [/\bright (side|half)\b(?! of (the |your )?(bed|couch|patient))/, 'rif'],
    [/\bleft (side|half)\b(?! of (the |your )?(bed|couch|patient))/, 'lhc'], [/\bleft (side|half)\b(?! of (the |your )?(bed|couch|patient))/, 'lflank'], [/\bleft (side|half)\b(?! of (the |your )?(bed|couch|patient))/, 'lif'],
    [/\bright (groin|inguinal|femoral)\b/, 'rgroin'], [/\bleft (groin|inguinal|femoral)\b/, 'lgroin'], [/\bover the liver\b/, 'rhc'], [/\bover the spleen\b/, 'lhc']
  ];
  function regsOf(t) { var out = []; RW.forEach(function (r) { if (r[0].test(t) && out.indexOf(r[1]) < 0) out.push(r[1]); }); return out; }
  function wordOf(t) { return /\b(legs?|lower limbs?)\b/.test(t) ? 'leg' : /\b(arms?|upper limbs?)\b/.test(t) ? 'arm' : ''; }
  var GEN = { arm: ['forearm', 'finger', 'wrist', 'hand', 'arm', 'elbow', 'shoulder'], leg: ['shin', 'toe', 'ankle', 'foot', 'thigh', 'knee', 'hip'] };
  var REGW = { arm: 'bic', elbow: 'tri', wrist: 'br', forearm: 'br', knee: 'knee', thigh: 'knee', shin: 'knee', ankle: 'ank', foot: 'ank' };
  var REFREG = { bic: 'arm', tri: 'elbow', br: 'wrist', knee: 'knee', ank: 'ankle' };
  var FACEDIV = { 'v-touch': 1, 'v-pin': 1, 'v-temp': 1 };
  function whichWord(t) { return /biceps/.test(t) ? 'bic' : /triceps/.test(t) ? 'tri' : /brachioradialis|supinator/.test(t) ? 'br' : /knee|patell|quadriceps/.test(t) ? 'knee' : /ankle|achilles/.test(t) ? 'ank' : ''; }
  function parts(t) {
    t = t.replace(/\b(left|right|direct|flex(?:ion)?|front|finger|heel|knee|up|push|warm|hot|sharp|open|table|apple)\s+and\s+/g, '$1 & ');
    return t.split(/\s*(?:,|;|\bthen\b|\bafter that\b|\band\b)\s*/).map(function (p) { return p.replace(/ & /g, ' and ').trim(); }).filter(Boolean);
  }

  /* ---------- tool icons ---------- */
  var ICON = {
    look: '<path d="M2 12 Q12 4 22 12 Q12 20 2 12Z"/><circle cx="12" cy="12" r="3.2"/>',
    say: '<path d="M4 5 H20 V15 H11 L6 19 V15 H4 Z"/>',
    hands: '<path d="M7 21 V5 a1.5 1.5 0 0 1 3 0 V11 M10 10 V4 a1.5 1.5 0 0 1 3 0 V10 M13 10 V5 a1.5 1.5 0 0 1 3 0 V12 M16 11 V8 a1.5 1.5 0 0 1 3 0 V15 Q19 21 13 21 H7"/>',
    finger: '<path d="M9 21 V13 L6 10 M9 13 V4 a1.5 1.5 0 0 1 3 0 V12 H16 Q19 12 19 15 V18 Q19 21 16 21 H9"/>',
    cotton: '<path d="M5 19 L15 9"/><ellipse cx="17.5" cy="6.5" rx="3.6" ry="2.5" transform="rotate(-45 17.5 6.5)"/>',
    pin: '<path d="M4 20 L13.5 10.5"/><circle cx="16.5" cy="7.5" r="3.6"/>',
    hot: '<rect x="9" y="3" width="6" height="17" rx="3"/><path d="M12 12 V17"/>',
    cold: '<rect x="9" y="3" width="6" height="17" rx="3"/><path d="M10.5 14 H13.5 M12 12.5 V15.5"/>',
    f128: '<path d="M12 22 V14 M8 3 V11 Q8 14 12 14 Q16 14 16 11 V3"/>',
    f512: '<path d="M12 22 V14 M8 3 V11 Q8 14 12 14 Q16 14 16 11 V3"/>',
    hammer: '<path d="M6 20 L15 9"/><rect x="12" y="2" width="9" height="6" rx="3" transform="rotate(45 16.5 5)"/>',
    stick: '<path d="M4 20 L20 4"/>',
    torch: '<rect x="3" y="10" width="11" height="5" rx="2"/><path d="M15 12.5 L21 9 M15 12.5 L21 16"/>',
    snellen: '<rect x="5" y="2" width="14" height="20" rx="1.5"/><path d="M9 6 H15 M9 6 V12 M9 9 H13 M9 12 H15 M10 16 H14 M10.5 19 H13.5"/>',
    scope: '<rect x="8" y="2" width="8" height="8" rx="2"/><circle cx="12" cy="6" r="1.6"/><path d="M10 10 V21 H14 V10"/>',
    coffee: '<path d="M4 9 H16 V15 Q16 20 10 20 Q4 20 4 15 Z M16 11 H18 Q20 11 20 13 Q20 15 18 15 H16 M8 3 Q9 5 8 7 M12 3 Q13 5 12 7"/>',
    salt: '<path d="M7 9 Q7 6 12 6 Q17 6 17 9 V20 H7 Z M9 6 Q9 3 12 3 Q15 3 15 6"/>',
    depr: '<rect x="3" y="9" width="18" height="6" rx="3"/>',
    coin: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="5"/>',
    pen: '<path d="M4 20 L6 14 L16 4 L20 8 L10 18 Z M14 6 L18 10"/>',
    perc: '<rect x="2.5" y="15" width="17" height="4.5" rx="2.2"/><path d="M13 3 Q17 4 16 8 L14.5 12.5"/><path d="M11 6 Q9 9 11 11 L14.5 12.5"/><path d="M18.5 10 L20.5 8.5 M18.5 12.5 L21 12.5"/>',
    steth: '<path d="M6 3 V8.5 a5 5 0 0 0 10 0 V3"/><path d="M11 13.5 V16.5 a3.2 3.2 0 0 0 6.4 0 V14.6"/><circle cx="17.4" cy="12.4" r="2.3"/>',
    tape: '<rect x="2" y="8" width="20" height="8" rx="1.5"/><path d="M6 8 V11 M10 8 V12.5 M14 8 V11 M18 8 V12.5"/>'
  };
  function icon(k) { return '<svg class="sk-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + (ICON[k] || ICON.say) + '</svg>'; }

  /* ---------- technique demos for How? (the normal response, then abnormal ones to compare) ---------- */
  var DEMO = {
    'cn2-acuity': { k: 'snellen', line: 7 }, 'cn2-dir': { k: 'vfield', s: 'R' }, 'cn2-fundus': { k: 'fundus' }, 'cn2-plr': { k: 'pupil', lit: 'R' }, 'viii-rinne': { k: 'rinne', s: 'R' }, 'viii-weber': { k: 'weber' }, 'x-aah': { k: 'mouth' },
    'tone-arm': { k: 'arm', mode: 'tone', q: 'normal' }, 'tone-leg': { k: 'leg', mode: 'tone', q: 'normal' }, 'pow-arm': { k: 'arm', mode: 'power', g: 5 }, 'pow-leg': { k: 'leg', mode: 'power', g: 5 },
    'dtr-bic': { k: 'arm', mode: 'reflex', w: 'bic', g: 2 }, 'dtr-tri': { k: 'arm', mode: 'reflex', w: 'tri', g: 2 }, 'dtr-br': { k: 'arm', mode: 'reflex', w: 'br', g: 2 }, 'dtr-knee': { k: 'leg', mode: 'reflex', g: 2 },
    'dtr-ank': { k: 'foot', mode: 'reflex', g: 2 }, 'clonus': { k: 'foot', mode: 'clonus', beats: 0 }, 'sup-plant': { k: 'sole', up: false }, 'jps-ll': { k: 'foot', mode: 'jps', dir: 'up' }, 'jps-ul': { k: 'foot', mode: 'jps', dir: 'up', finger: true },
    'walk': { k: 'walk', g: 'normal' }, 'tandem': { k: 'walk', g: 'normal', tandem: 1 }, 'rom-open': { k: 'romberg', sway: .05 }, 'rom-closed': { k: 'romberg', sway: .08, closed: 1 }, 'dysd': { k: 'dysd' },
    'f2f': { k: 'f2n', f2f: 1 }, 'f2n-open': { k: 'f2n' }, 'f2n-closed': { k: 'f2n', closed: 1 }, 'hks': { k: 'hks' }
  };
  var BRISK = [{ n: 'Brisk 3+', g: 3 }, { n: 'Clonus 4+', g: 4 }, { n: 'Absent', g: 0 }];
  var ABN = {
    'cn2-plr': [{ n: 'Right III palsy', R: false, big: 'R' }], 'viii-rinne': [{ n: 'Conductive loss', bc: true }], 'viii-weber': [{ n: 'Right conductive', to: 'R' }, { n: 'Right sensorineural', to: 'L' }], 'x-aah': [{ n: 'Left vagus lesion', dev: 'L' }],
    'tone-arm': [{ n: 'Spastic', q: 'spastic' }, { n: 'Lead-pipe', q: 'lead' }, { n: 'Cogwheel', q: 'cog' }, { n: 'Floppy', q: 'low' }], 'tone-leg': [{ n: 'Spastic', q: 'spastic' }, { n: 'Rigid', q: 'lead' }],
    'pow-arm': [{ n: 'MRC 4', g: 4 }, { n: 'MRC 3', g: 3 }, { n: 'MRC 2', g: 2 }], 'pow-leg': [{ n: 'MRC 4', g: 4 }, { n: 'MRC 3', g: 3 }],
    'dtr-bic': BRISK, 'dtr-tri': BRISK, 'dtr-br': BRISK, 'dtr-knee': BRISK, 'dtr-ank': BRISK, 'clonus': [{ n: '5 beats', beats: 5 }], 'sup-plant': [{ n: 'Babinski (extensor)', up: true }],
    'walk': [{ n: 'Cerebellar', g: 'cereb', side: 'L' }, { n: 'Sensory ataxia', g: 'sensory' }, { n: 'Parkinsonian', g: 'park' }], 'tandem': [{ n: 'Ataxic', g: 'cereb', side: 'L' }],
    'rom-closed': [{ n: 'Romberg positive', sway: 1, fall: true }], 'rom-open': [{ n: 'Cerebellar: unsteady', sway: .6 }], 'dysd': [{ n: 'Cerebellar', bad: true }, { n: 'Parkinsonian', slow: true }],
    'f2f': [{ n: 'Intention tremor', bad: true }], 'f2n-open': [{ n: 'Intention tremor', bad: true }], 'f2n-closed': [{ n: 'Sensory ataxia', bad: true }], 'hks': [{ n: 'Ataxic', bad: true }]
  };
  // the action a Training chip does for an item: [action, body part] or words to act on
  var EXTRA = {
    'ms-arms': ['m-inspect', 'arm'], 'ms-legs': ['m-inspect', 'thigh'], 'tone-arm': ['m-tone', 'forearm'], 'tone-leg': ['m-tone', 'shin'], 'pow-arm': ['m-power', 'forearm'], 'pow-leg': ['m-power', 'thigh'],
    'dtr-bic': ['m-ref', 'arm'], 'dtr-tri': ['m-ref', 'elbow'], 'dtr-br': ['m-ref', 'wrist'], 'dtr-knee': ['m-ref', 'knee'], 'dtr-ank': ['m-ref', 'ankle'],
    'lt-ul': ['s-touch', 'hand'], 'lt-ll': ['s-touch', 'foot'], 'pp-ul': ['s-pin', 'hand'], 'pp-ll': ['s-pin', 'foot'], 'tp-ul': ['s-cold', 'hand'], 'tp-ll': ['s-cold', 'foot'],
    'vib-ll': ['s-vib', 'toe'], 'vib-ul': ['s-vib', 'finger'], 'jps-ll': ['s-jps', 'toe'], 'jps-ul': ['s-jps', 'finger'], 'distal': ['s-touch', 'toe'], 'level': 'pinprick on the right foot, shin and thigh',
    'demo': 'demonstrate on your sternum with your eyes open first, then close your eyes', 'f2n-open': 'finger to nose with your eyes open', 'f2n-closed': 'finger to nose with your eyes closed', 'rom-closed': 'now close your eyes', 'gcs': ['m-obey'], 'mem-recall': ['m-recall'],
    'cn1-eyes': ['close'], 'cn2-cover': ['cn2-cover'], 'safe': ['g-safe']
  };
  SK.stations.forEach(function (s) { if (s.demo) assign(DEMO, s.demo); if (s.abn) assign(ABN, s.abn); if (s.extra) assign(EXTRA, s.extra); if (s.excl) assign(EXCL, s.excl); if (s.min) MIN[s.id] = s.min; });   // stations added by other files (jx-skill-abd.js)

  /* ================= the run (one patient, one or more stations) ================= */
  var R = null;   // the open run
  function X() { return R && R.X; }
  function freshX(st, sc, P) {
    var live = function (i) { return !i.when || i.when(P || {}); }, items = st.items.filter(live), conduct = st.conduct.filter(live), it = {};
    conduct.concat(items).forEach(function (i) { it[i.id] = i; });
    return { st: st, sc: sc, P: P, IT: it, items: items, conduct: conduct, n: 0, done: {}, did: {}, warns: [], log: [], closed: false, exposed: false, lv2: {}, manual: {} }; }
  function frac(x, it) {
    if (x.manual[it.id] != null) return x.manual[it.id];
    if (it.id === 'compare') { var n = 0; Object.keys(x.done).forEach(function (id) { var ks = Object.keys(x.done[id]).join(' '); if (/(^| )R/.test(ks) && /(^| )L/.test(ks)) n++; }); return n >= 2 ? 1 : n ? .5 : 0; }
    var d = x.done[it.id]; return d ? Math.min(1, Object.keys(d).length / (it.need || 1)) : 0;
  }
  function credit(id, key) { var x = X(); if (!x || !x.IT[id]) return; (x.done[id] = x.done[id] || {})[key] = 1; }
  function keyOf(id, s, reg) { var it = X().IT[id]; return it && (it.need > 2 || it.byReg) ? s + reg : (s || '-'); }
  function stepScore(x) {
    var c = 0, cm = 0, s = 0, sm = 0;
    x.conduct.forEach(function (it) { c += it.m * frac(x, it); cm += it.m; });
    x.items.forEach(function (it) { s += it.m * frac(x, it); sm += it.m; });
    return { conduct: cm ? 10 * c / cm : 0, steps: sm ? 60 * s / sm : 0 };
  }

  function defSide(a) {
    var x = X();
    if (a.id === 'cn1-block') return x.nos ? op(x.nos) : 'R';
    if (a.id === 'cn1-smell' && x.nos) return op(x.nos);
    if ((a.id === 'cn2-fields' || a.id === 'cn2-acuity') && x.cover) return op(x.cover);
    if (a.oneSide) return x.cover ? op(x.cover) : 'L';
    return x.did[a.id + ':R'] && !x.did[a.id + ':L'] ? 'L' : 'R';
  }
  function exec(a, o) {   // do an action: on one or both sides, on one or more body parts
    var x = X(), p = o.p || '', ps = sidesOf(p), rs = regsOf(p), w = wordOf(p) || o.word || '';
    x.part = o.part != null ? o.part : p;   // the whole phrase, for context ("…as you breathe in")
    var sides = o.sides && o.sides.length ? o.sides : ps.length ? ps : (o.allSides || []);
    var regs0 = o.regs && o.regs.length ? o.regs : rs.length ? rs : (o.allRegs || []);
    var regs = a.reg.length ? regs0.filter(function (r) { return a.reg.indexOf(r) >= 0; }) : [''];
    if (a.reg.length && !regs.length && rs.length && o.allRegs && o.allRegs.length) regs = o.allRegs.filter(function (r) { return a.reg.indexOf(r) >= 0; });   // "left side" is no region for this test
    if (a.reflex && !regs.length && !whichWord(p) && !o.tap) { sys('Which reflex? Biceps, triceps, brachioradialis, knee or ankle.'); return 0; }
    if (a.reg.length && !regs.length) {
      var g = a.reflex && whichWord(p) ? REFREG[whichWord(p)] : w && GEN[w] ? GEN[w].filter(function (r) { return a.reg.indexOf(r) >= 0; })[0] : '';
      regs = g ? [g] : FACEDIV[a.id] ? ['forehead', 'cheek', 'jaw'] : a.allReg ? (a.allReg === '*' ? ['*'] : a.allReg.slice()) : [a.reg[0]];
    }
    var sl = !a.sided ? [''] : sides.length ? sides : [defSide(a)];
    if (a.oneSide) sl = [sl[0]];
    regs.forEach(function (reg) { sl.forEach(function (s) { once(a, s, reg, p, o.tool, regs.length > 1); }); });
    return 1;
  }
  function once(a, s, reg, p, tool, multi) {
    var x = X(), r;
    x.n++; x.text = p; x.tool = tool || a.tool;
    x.which = a.reflex ? ((multi || !whichWord(p) ? REGW[reg] : whichWord(p)) || 'knee') : '';
    if (x.st.scene === 'face') {   // what the patient holds (one eye shut or covered, a nostril blocked, eyes closed) stays until you say, or the next test needs it
      var hn = [];
      if (x.closed && /^(cn2-(acuity|fields|fundus|plr|accom)|eom-(look|h|dip|nyst)|v-corneal)$/.test(a.id)) { x.closed = false; hn.push('The patient opens their eyes to look.'); }
      if (x.cover && !/^(cn2-(acuity|fields|cover|shut|sit|uncover)|explain|close|open)$/.test(a.id)) { hn.push(x.shut ? 'The patient opens their ' + sd(x.cover) + ' eye again.' : 'The patient lowers their hand from their eye.'); x.cover = null; x.shut = false; }
      if (x.nos && !/^(cn1-\w+|explain|close|open|cn2-uncover)$/.test(a.id)) { hn.push('The patient takes their finger off their nostril.'); x.nos = null; }
      hn.forEach(function (t) { logLine('see', t); });
    }
    try { r = (a.r && a.r(x.P, s, x, reg)) || {}; } catch (e) { r = {}; }
    if (r.say) r.say = String(r.say).replace(/\{name\}/g, x.P.name || 'Omar');
    if (!r.nocredit) {
      (a.it || []).concat(r.it || []).forEach(function (id) { (r.regs || [reg]).forEach(function (rg) { credit(id, keyOf(id, s, rg)); }); });
      if (r.gcs) credit('gcs', r.gcs);
    }
    x.did[a.id + ':' + s] = 1;
    if (s && a.sideWord === 'eye') x.lastEye = s;
    if (a.sens && reg) {   // sensory method: distal first, a level, demonstrate then eyes closed
      var limb = SK.UPPER[reg] || SK.LOWER[reg];
      if (limb && x.firstDistal == null) { x.firstDistal = !!SK.DISTAL[reg]; if (x.firstDistal) credit('distal', '-'); }
      var lv = x.lv2[a.sens + s] = x.lv2[a.sens + s] || {}; lv[reg] = 1;
      if (Object.keys(lv).length >= 3 || ((reg === 'chest' || reg === 'abdomen') && Object.keys(x.lv2).length > 1)) credit('level', '-');
      if (x.demo && x.closed && !r.nocredit) credit('demo', '-');
    }
    if (R.mode === 'partner') return;
    show(a, s, reg, r);
  }
  function act(text, quiet) {   // what you typed or said, in the virtual station
    var x = X(), t = norm(text);
    if (!t || !x) return;
    if (!quiet) logLine('you', text);
    var all = sidesOf(t), regs = regsOf(t), word = wordOf(t), last = null, did = 0, ran = {};
    parts(t).forEach(function (p) {
      var mm = matches(x.st, p), pre = mm.pre, main = mm.main;
      if (main.length) {
        if (pre.length) { x.closed = pre[0].a.id === 'close'; if (!x.closed && x.shut) { x.cover = null; x.shut = false; } }
        main.forEach(function (m, j) { if ((m.a.once1 || (!m.a.sided && !m.a.reg.length)) && ran[m.a.id]) return; ran[m.a.id] = 1; var sub = main.length > 1 ? p.slice(m.i, j + 1 < main.length ? main[j + 1].i : p.length) : p; exec(m.a, { p: sub, part: p, allSides: sidesOf(sub).length ? [] : all, allRegs: regsOf(sub).length ? [] : regs, word: wordOf(sub) || word }); last = m.a; did++; });
      } else if (pre.length) { exec(pre[0].a, { p: p }); last = null; did++; }
      else if (last && (last.reg.length || last.sided) && (regsOf(p).length || sidesOf(p).length || wordOf(p))) { exec(last, { p: p, allSides: all, word: wordOf(p) || word }); did++; }
    });
    if (did) { refresh(); return; }
    if (/\b(hi|hello|good (morning|afternoon|evening)|salam|marhaba)\b/.test(t)) { patient('Hello, doctor.'); return; }
    if (/\bhow are you\b|\bcomfortable\b|\bany pain\b/.test(t)) { patient('I\'m fine, thank you.'); return; }
    if (/^(hint|help|what next|whats next)\b/.test(t)) { hint(); return; }
    patient('Sorry, doctor?');
    sys(R.lv === 'training' ? 'Not sure what you did there. Use a tool, tap a step below, or say it plainly: "close your eyes", "test the right knee reflex".' : 'Say it as you would to the patient or examiner, e.g. "Rinne on the right ear".');
  }

  /* ---------- the screen ---------- */
  function q(s) { return R && R.o ? R.o.querySelector(s) : null; }
  function logLine(k, t) {
    var lg = q('.sk-log'); if (!lg) return;
    var who = { you: 'You', pt: R.X.P.name || 'Patient', see: 'You see', warn: 'Examiner', sys: 'ZENO', hint: 'Hint' }[k];
    var p = el('p', 'sk-l sk-' + k, '<b>' + esc(who) + '</b> ' + esc(t));
    lg.appendChild(p); lg.scrollTop = lg.scrollHeight;
    R.X.log.push([k, t]);
  }
  function sys(t) { logLine('sys', t); }
  function patient(t) { bubble(t); logLine('pt', t); if (C.voiceOn()) C.say(t, null, 'case'); if (R.scene && R.scene.talk) R.scene.talk(900); }
  function bubble(t) { var b = q('.sk-say'); if (!b) return; b.textContent = t; b.hidden = false; clearTimeout(R.bt); R.bt = setTimeout(function () { if (b) b.hidden = true; }, 3800); }
  function show(a, s, reg, r) {
    var sc = R.scene, P = R.X.P, xx = R.X;
    if (sc.hold) { var hk = [xx.closed ? 1 : 0, xx.cover || '', xx.shut ? 1 : 0, xx.nos || ''].join(); if (hk !== sc.hk) { sc.hk = hk; sc.hold({ closed: !!xx.closed, cover: xx.cover || '', shut: !!xx.shut, nos: xx.nos || '' }); if (sc.kind === 'face' && !r.face && !r.say) sc.set('rest'); } }   // keep what they hold
    if (r.say) { bubble(r.say); logLine('pt', r.say); if (C.voiceOn()) C.say(r.say, null, 'case'); }
    if (sc.kind === 'face') {
      if (r.face && r.face !== 'talk' && r.face !== 'drowsy') sc.set(r.face); else if (r.say) sc.talk(Math.min(2600, 500 + r.say.length * 45));
      if (r.blink) setTimeout(function () { if (R && R.scene === sc) sc.blink(r.blink); }, 250);
    } else if (r.body) sc.set(r.body);
    var tc = TOOLC[R.X.tool] || '#ffd76a';
    if (r.seq && sc.seq) sc.seq(r.seq, tc);
    else if (r.touch) { var m = /^([a-z]+?)(R|L)?$/.exec(r.touch); if (m) sc.touch(m[1], m[2] || '', tc); }
    else if (reg && a.tool !== 'say' && a.tool !== 'look') sc.touch(reg, s, tc);
    if (r.map && sc.mark) sc.mark(r.map.reg, r.map.s, r.map.v, r.map.m || a.sens || (a.tool === 'pin' ? 'pain' : a.tool === 'cotton' ? 'touch' : 'temp'));
    if (r.see) { var cp = q('.sk-cap'); if (cp) cp.textContent = r.see; logLine('see', r.see); }
    if (r.warn && R.X.warns.indexOf(r.warn) < 0) { logLine('warn', r.warn); R.X.warns.push(r.warn); }
    var ins = r.inset || (r.face === 'aah' ? { k: 'mouth', dev: P.x || '' } : null);
    if (ins) {
      ins = assign({}, ins);
      if (ins.k === 'romberg' && ins.closed == null) ins.closed = R.X.closed;
      if (ins.k === 'foot' && ins.mode === 'jps' && r.say) ins.said = r.say.replace(/\.$/, '').toLowerCase();
      if (ins.k === 'f2n' && ins.closed == null) ins.closed = R.X.closed;
      if (ins.after && !SC.still()) { var sc0 = R.scene; clearTimeout(R.it); R.it = setTimeout(function () { if (R && R.scene === sc0) SC.inset(q('.sk-ins'), ins, ''); }, ins.after); }   // after your hand has finished
      else SC.inset(q('.sk-ins'), ins, '');
    }
  }
  function refresh() {   // the chips, the live checklist and the progress
    var x = X(); if (!x || R.mode !== 'virtual') return;
    if (R.lv === 'training') { chips(); renderCk(); }
  }
  function nextItems(n) {
    var x = X(), its = x.conduct.filter(function (i) { return i.id === 'explain' || i.id === 'expose' || i.id === 'safe' || i.id === 'demo' || i.id === 'warm' || i.id === 'dignity'; }).concat(x.items).concat(x.conduct.filter(function (i) { return i.id === 'thank'; }));
    if (x.regAt != null && x.n - x.regAt < 4) its = its.filter(function (it) { return it.id !== 'mem-recall'; }).concat(its.filter(function (it) { return it.id === 'mem-recall'; }));   // recall comes after a few other tests
    var waits = function (it) { return (it.id === 'cn1-eyes' && x.closed) || (it.id === 'demo' && x.demo && x.closed) || (it.id === 'cn2-cover' && x.cover); };   // done; it counts with the next test (eyes closed)
    return its.filter(function (it) { return frac(x, it) < 1 && !waits(it); }).slice(0, n);
  }
  function chips() {
    var box = q('.sk-chips'); if (!box) return;
    box.innerHTML = nextItems(4).map(function (it) { return '<button type="button" data-chip="' + it.id + '">' + esc(C.firstWords(it.t.replace(/\s*\(.*$/, ''), 7)) + '</button>'; }).join('');
  }
  function hint() {
    var it = nextItems(1)[0];
    if (!it) { sys('You\'ve done every step. Press Finish and report what you found.'); return; }
    logLine('hint', it.t + (it.how ? '. ' + it.how : ''));
  }
  function itemRow(x, it, partner) {
    var f = frac(x, it), st = f >= 1 ? 'y' : f > 0 ? 'h' : 'n';
    return '<div class="sk-row ' + st + '" data-id="' + it.id + '"><button type="button" class="sk-tick"' + (partner ? ' data-tick="' + it.id + '"' : ' tabindex="-1"') + '><span class="sk-box" aria-hidden="true"></span>' +
      '<span class="sk-rt">' + esc(it.t) + (it.need > 1 ? ' <small>' + esc(it.lab || (it.need === 2 ? 'both sides' : it.id === 'gcs' ? 'eyes, verbal, motor' : 'all six areas')) + '</small>' : '') + '</span><b class="mono">' + fmt(it.m) + '</b></button>' +
      (it.how || DEMO[it.id] ? '<button type="button" class="sk-how" data-how="' + it.id + '" aria-expanded="false">How?</button>' : '') + '<div class="sk-howbox" hidden></div></div>';
  }
  function ckHtml(x, partner) {
    var secs = [['Conduct', x.conduct || x.st.conduct]], seen = {};
    (x.items || x.st.items).forEach(function (it) { if (!seen[it.sec]) { seen[it.sec] = []; secs.push([it.sec, seen[it.sec]]); } seen[it.sec].push(it); });
    return secs.map(function (s) { return '<section class="sk-sec"><h4>' + esc(s[0]) + '</h4>' + s[1].map(function (it) { return itemRow(x, it, partner); }).join('') + '</section>'; }).join('');
  }
  function renderCk() {
    var box = q('.sk-ck'); if (!box) return;
    var open = {}; Array.prototype.forEach.call(box.querySelectorAll('.sk-howbox:not([hidden])'), function (b) { open[b.parentNode.getAttribute('data-id')] = 1; });
    if (!box.innerHTML || R.mode === 'partner') { box.innerHTML = ckHtml(X(), R.mode === 'partner'); }
    Array.prototype.forEach.call(box.querySelectorAll('.sk-row'), function (row) {
      var it = X().IT[row.getAttribute('data-id')], f = frac(X(), it);
      row.className = 'sk-row ' + (f >= 1 ? 'y' : f > 0 ? 'h' : 'n');
      if (open[it.id]) { var hb = row.querySelector('.sk-howbox'); if (hb && hb.hidden) toggleHow(row, it); }
    });
    var pr = q('.sk-prog');
    if (pr) { var sc = stepScore(X()); pr.textContent = 'Conduct ' + fmt(sc.conduct) + '/10 · Steps ' + fmt(sc.steps) + '/60'; }
  }
  function toggleHow(row, it) {
    var hb = row.querySelector('.sk-howbox'), b = row.querySelector('.sk-how');
    if (!hb.hidden) { hb.hidden = true; hb.innerHTML = ''; if (b) b.setAttribute('aria-expanded', 'false'); return; }
    var ab = ABN[it.id] || [];
    hb.innerHTML = '<p>' + esc(it.how || 'Follow the checklist wording.') + '</p>' + (DEMO[it.id] ? '<div class="sk-demo-b"><button type="button" class="on" data-demo="-1">Normal</button>' + ab.map(function (x, i) { return '<button type="button" data-demo="' + i + '">' + esc(x.n) + '</button>'; }).join('') + '</div><div class="sk-ins sk-demo"></div>' : '');
    hb.hidden = false; if (b) b.setAttribute('aria-expanded', 'true');
    if (DEMO[it.id]) SC.inset(hb.querySelector('.sk-demo'), DEMO[it.id], '');
  }
  function demoBtn(btn) {
    var row = btn.closest('.sk-row'), id = row.getAttribute('data-id'), i = +btn.getAttribute('data-demo'), ab = ABN[id] || [];
    Array.prototype.forEach.call(btn.parentNode.children, function (b) { b.classList.toggle('on', b === btn); });
    SC.inset(row.querySelector('.sk-demo'), assign(assign({}, DEMO[id]), i >= 0 ? ab[i] : {}), '');
  }

  /* ---------- the overlay ---------- */
  function shell(title, sub, cls) {
    closeR(true);
    if (C.pane.hidden && !C.inPage()) C.open(false);
    var o = el('div', 'jxe sk ' + (cls || ''), '');
    o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Skill lab station');
    o.innerHTML = '<header class="jxe-top"><span class="jxe-orb" data-s="exam">' + C.orbHtml() + '</span><div class="jxe-tt"><b>' + esc(title) + '</b><small>' + esc(sub) + '</small></div>' +
      '<span class="jxe-clock mono" aria-live="off">no clock</span><button type="button" class="jxe-end">End</button></header>' +
      '<div class="jxe-draft">Checklist: your skill lab handout. The patient\'s findings, tips and answers are standard medicine: check them with your tutor.</div><div class="sk-wrap"></div>';
    document.body.appendChild(o);
    document.body.classList.add('jxe-open');
    return o;
  }
  function clock(min) {
    clearInterval(R.timer);
    var c = q('.jxe-clock'); if (!c) return;
    c.classList.remove('low', 'over');
    if (!min) { c.textContent = 'no clock'; return; }
    var end = Date.now() + min * 60e3;
    c.textContent = min + ':00';
    R.timer = setInterval(function () {
      var left = end - Date.now();
      if (left <= 0) { clearInterval(R.timer); c.textContent = '0:00'; c.classList.add('over'); if (R.mode === 'virtual' && R.phase === 'work') { sys('Time\'s up. Report what you found.'); C.say('Time is up. Please report your findings.'); report(); } return; }
      var s = Math.ceil(left / 1000); c.textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); c.classList.toggle('low', s <= 60);
    }, 500);
  }
  function mode(name) {
    var m = { id: 'skill', name: 'Skill lab', s: 'exam', keep: false, nosplit: true, waiting: false, scope: 'exam',
      label: function () { return 'Skill lab'; }, where: function () { return name; }, chips: function () { return ['End the station']; },
      stop: function (silent) { if (!R || R.m !== m) return; closeR(true); if (!silent) C.reply('Station closed.'); },
      // The station has its own vocabulary. Lecture autocorrection can turn "dullness" into "illness".
      input: function (t, raw) { if (/^(end|close) the station/.test(t)) { closeR(); return true; } if (R && R.input) R.input(raw || t); return true; } };
    R.m = m; JX.enterMode(m);
    var obs = new MutationObserver(function () {
      var st = C.pane.getAttribute('data-s'), mic = R && R.o && R.o.querySelectorAll('.jxe-mic, .sk-listen');
      if (mic) Array.prototype.forEach.call(mic, function (b) { b.classList.toggle('on', st === 'listen' || (b.classList.contains('sk-listen') && R.listen)); });
      if (R && R.listen && st !== 'listen') { clearTimeout(R.lt); R.lt = setTimeout(function () { if (R && R.listen && C.pane.getAttribute('data-s') !== 'listen') C.listen(); }, 700); }
    });
    obs.observe(C.pane, { attributes: true, attributeFilter: ['data-s'] });
    R.obs = obs;
  }
  function closeR(fromMode) {
    if (!R) return;
    clearInterval(R.timer); clearTimeout(R.bt); clearTimeout(R.lt);
    R.listen = false;
    if (R.obs) R.obs.disconnect();
    if (R.scene && R.scene.destroy) R.scene.destroy();
    if (R.o && R.o.parentNode) R.o.parentNode.removeChild(R.o);
    document.body.classList.remove('jxe-open');
    var mm = R.m; R = null;
    C.shut();
    if (!fromMode && JX.mode && JX.mode() === mm) JX.leaveMode(true);
  }

  /* ================= virtual patient ================= */
  function virtual(run) {   // run: { parts: [[station, patient]], n, age, sex, c, task, lv, caseId }
    var o = shell('Skill lab · ' + LVN[run.lv], (run.n ? run.n + (run.age ? ', ' + run.age : '') + ' · ' : '') + run.parts.map(function (p) { return ST[p[0]].n; }).join(' → '), 'skv');
    R = assign(run, { mode: 'virtual', o: o, i: 0, res: [], phase: 'work' });
    mode(R.parts.map(function (p) { return ST[p[0]].n; }).join(', '));
    R.input = function (t) {
      if (R.phase === 'work') { act(t); return; }
      var ta = R.o.querySelector('.sk-wrap textarea'); if (ta) { ta.value = (ta.value ? ta.value + ' ' : '') + t; ta.focus(); }
    };
    o.addEventListener('click', onClick);
    o.addEventListener('submit', onSubmit);
    startPart(0);
  }
  function startPart(i) {
    R.i = i; R.phase = 'work';
    var pp = R.parts[i], st = ST[pp[0]], sc = scnOf(st, pp[1]), P = assign({}, sc.P);
    P.name = R.n || (R.sex === 'f' ? 'Mariam' : 'Omar');
    R.X = freshX(st, sc, P);
    var trn = R.lv === 'training', many = R.parts.length > 1;
    var who = R.n ? '<b>' + esc(R.n + (R.age ? ', ' + R.age : '')) + '</b>' : '<b>' + esc(st.n) + '</b>';
    var w = q('.sk-wrap');
    w.innerHTML = '<section class="sk-card"><span class="jxe-av" aria-hidden="true">' + esc((R.n || 'Pt').slice(0, 2).toUpperCase()) + '</span><div>' + who +
        '<small>' + (many ? 'Part ' + (i + 1) + ' of ' + R.parts.length + ' · ' : '') + esc(st.n) + (R.n ? '' : ' · ' + esc(sc.n)) + '</small>' +
        '<p>' + (R.c ? esc(R.c) + ' ' : '') + '<i>' + esc(many || R.task ? (R.task || st.task) : st.task) + '</i></p></div></section>' +
      '<div class="sk-main"><div class="sk-left">' +
        '<div class="sk-stage"><div class="sk-scene"></div><div class="sk-say" hidden></div><div class="sk-ins" hidden></div><div class="sk-pop" hidden></div><p class="sk-cap" aria-live="polite">' + (st.scene === 'face' ? 'Tap a tool, then the face. Or type or talk.' : st.scene === 'abd' ? 'Tap a tool, then a part of the abdomen. Or type or talk.' : 'Tap a tool, then a body part. Or type or talk.') + '</p></div>' +
        '<div class="sk-tools" role="toolbar" aria-label="Your tools">' + st.tools.map(function (k) { var t = SK.tools[k] || [k, '']; return '<button type="button" class="sk-tool" data-tool="' + k + '" aria-pressed="false" title="' + esc(t[1]) + '">' + icon(k) + '<span>' + esc(t[0]) + '</span></button>'; }).join('') + '</div>' +
        '<p class="sk-hint" aria-live="polite"></p>' +
        (trn ? '<div class="sk-chips" aria-label="Next steps"></div>' : '') +
        '<form class="jxe-in sk-in"><input type="text" autocomplete="off" enterkeyhint="send" placeholder="' + esc(st.ph || 'Say or do… e.g. close your eyes · right biceps reflex') + '"><button type="button" class="jxe-mic" aria-label="Talk">●</button><button type="submit" aria-label="Do it">➤</button></form>' +
        '<div class="sk-acts">' + (trn ? '<button type="button" class="linkish sk-hintb">Hint</button>' : '') + '<button type="button" class="jx-go sk-fin">Finish: report what you found</button></div>' +
      '</div><aside class="sk-side">' + (trn ? '<nav class="sk-tabs"><button type="button" data-v="log" class="on">What happened</button><button type="button" data-v="ck">Checklist</button></nav>' : '<h4 class="sk-sideh">What happened</h4>') +
        '<div class="sk-log" aria-live="polite"></div>' + (trn ? '<div class="sk-ck" hidden></div><p class="sk-prog mono"></p>' : '') + '</aside></div>';
    if (R.scene && R.scene.destroy) R.scene.destroy();
    R.scene = st.scene === 'face' ? SC.Face(q('.sk-scene'), P, R.sex || st.sex) : st.scene === 'abd' && SC.Abd ? SC.Abd(q('.sk-scene'), P, R.sex || st.sex) : SC.Body(q('.sk-scene'), P, R.sex || st.sex);
    var regs = {}; st.acts.forEach(function (a) { a.reg.forEach(function (r) { regs[r] = 1; }); });
    var hl = []; Object.keys(regs).forEach(function (r) { if (st.scene === 'abd') hl.push([r, '', r === 'head' ? 12 : 10]); else if (r === 'mouth' || r === 'head' || r === 'abdomen' && st.id === 'motor') hl.push([r, '', r === 'mouth' ? 12 : 11]); else if (r !== 'face' && r !== 'body') { hl.push([r, 'R', r === 'nose' ? 5 : r === 'eye' ? 9 : 9]); hl.push([r, 'L', r === 'nose' ? 5 : r === 'eye' ? 9 : 9]); } });
    R.scene.hots(hl);
    R.tool = '';
    clock(R.lv === 'training' ? 0 : MIN[st.id] - (R.lv === 'final' ? 1 : 0));
    sys(trn ? 'Training: no clock. Steps that score turn green in the Checklist tab. Tap a step chip, use a tool, or type or talk.' : 'The clock is running. Examine as in the exam: explain, then each step on both sides. Finish when you\'re done.');
    refresh();
    C.say((R.n ? R.n + ', ' + R.age + '. ' + (R.c || '') : st.n + ' station.') + ' ' + (R.task || st.task), null, 'case');
    setTimeout(function () { var inp = q('.sk-in input'); if (inp && !('ontouchstart' in window) && window.innerWidth >= 900) inp.focus(); }, 60);
  }
  function setTool(k) {
    R.tool = R.tool === k ? '' : k;
    Array.prototype.forEach.call(R.o.querySelectorAll('.sk-tool'), function (b) { var on = b.getAttribute('data-tool') === R.tool; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    var st = X().st, acts = st.acts.filter(function (a) { return !a.notap && (a.tool === R.tool || (a.tools2 || []).indexOf(R.tool) >= 0); });
    var live = {}; acts.forEach(function (a) { a.reg.forEach(function (r) { live[r] = 1; }); });
    Array.prototype.forEach.call(R.o.querySelectorAll('.sk-hot'), function (h) { h.classList.toggle('live', !!live[h.getAttribute('data-reg')]); });
    var hp = q('.sk-hint');
    if (!R.tool) { hp.textContent = ''; hidePop(); return; }
    var t = SK.tools[R.tool] || [R.tool, ''];
    if (st.tips && st.tips[R.tool]) t = [t[0], st.tips[R.tool]];
    hp.textContent = t[0] + ': ' + t[1] + '. ' + (Object.keys(live).length ? 'Tap where to use it, or pick below.' : 'Pick what to do.');
    pop(t[0], acts.map(function (a) { return { a: a, reg: '', both: !!a.sided }; }));
  }
  function pop(title, list) {
    var p = q('.sk-pop'); if (!p) return;
    if (!list.length) { p.hidden = true; return; }
    R.popList = list;
    p.innerHTML = '<div class="sk-pop-h"><b>' + esc(title) + '</b><button type="button" class="sk-pop-x" aria-label="Close">×</button></div><div class="sk-pop-l">' + list.map(function (e, i) {
      if (e.both) return '<div class="sk-pop-r">' + icon(e.a.tool) + '<span>' + esc(e.a.n) + '</span><button type="button" data-pi="' + i + '" data-ps="R">Right</button><button type="button" data-pi="' + i + '" data-ps="L">Left</button></div>';
      return '<button type="button" class="sk-pop-b" data-pi="' + i + '">' + icon(e.a.tool) + '<span>' + esc(e.a.n) + '</span></button>';
    }).join('') + '</div>';
    p.hidden = false;
  }
  function hidePop() { var p = q('.sk-pop'); if (p) p.hidden = true; }
  function hotTap(reg, side) {
    var st = X().st, acts = st.acts.filter(function (a) { return !a.notap && a.reg.indexOf(reg) >= 0 && (!R.tool || a.tool === R.tool || (a.tools2 || []).indexOf(R.tool) >= 0); });
    var nm = (SK.REGN[reg] || reg) + (side ? ' · ' + sd(side) : '');
    if (!acts.length) { var hp = q('.sk-hint'); if (hp) hp.textContent = R.tool ? 'Nothing to do on the ' + nm + ' with that. Try another tool.' : 'Nothing to test there.'; return; }
    if (acts.length === 1) { doTap(acts[0], side, reg); return; }
    pop(cap(nm), acts.map(function (a) { return { a: a, reg: reg, s: side, both: a.sided && !side }; }));
  }
  function doTap(a, s, reg) {
    hidePop();
    logLine('you', a.n + (a.sided && s ? ' (' + sd(s) + ')' : ''));
    exec(a, { sides: s ? [s] : [], regs: reg ? [reg] : [], tap: true, tool: R.tool || a.tool });
    refresh();
  }
  function doItem(id) {
    var x = X(), m = EXTRA[id];
    if (typeof m === 'string') { var k0 = ' ' + Object.keys(x.done[id] || {}).join(' '); act(m + (/\b(left|right)\b/.test(m) ? '' : / R/.test(k0) && !/ L/.test(k0) ? ' on the left' : / L/.test(k0) && !/ R/.test(k0) ? ' on the right' : '')); return; }   // the side this step still needs
    if (id === 'gcs') { var g = x.done.gcs || {}; m = [!g.E ? 'm-loc' : !g.V ? 'm-time' : 'm-obey']; }   // the GCS part still missing: eyes (watch), verbal (orientation), motor (a command)
    var aid = m ? m[0] : '';
    if (!aid) x.st.acts.some(function (a) { if ((a.it || []).indexOf(id) >= 0) { aid = a.id; return true; } return false; });
    var a = x.st.acts.filter(function (z) { return z.id === aid; })[0];
    if (!a) { var it = x.IT[id]; logLine('hint', it.t + (it.how ? '. ' + it.how : '')); return; }
    if (id === 'hks' && !x.lying) { var lie = x.st.acts.filter(function (z) { return z.id === 'g-lie'; })[0]; if (lie) doTap(lie, '', ''); }   // heel-knee-shin is done lying flat
    var sdH = '';
    if (a.id === 'cn2-fields' || a.id === 'cn2-acuity' || a.id === 'cn1-smell') {   // one eye / nostril at a time: the other one covered or blocked first
      var hb = x.st.acts.filter(function (z) { return z.id === (a.id === 'cn1-smell' ? 'cn1-block' : 'cn2-cover'); })[0], hc = a.id === 'cn1-smell' ? x.nos : x.cover, kh = ' ' + Object.keys(x.done[id] || {}).join(' ');
      sdH = kh.indexOf(' R') < 0 ? 'R' : kh.indexOf(' L') < 0 ? 'L' : hc ? op(hc) : 'R';
      if (hb && hc !== op(sdH)) doTap(hb, op(sdH), '');
    }
    var sd0 = '';   // the side this step still needs: the arms' record mustn't send the legs back to the right forever
    if (a.sided && !a.oneSide && !sdH) { var ks = ' ' + Object.keys(x.done[id] || {}).join(' '), hR = / R/.test(ks), hL = / L/.test(ks); sd0 = hR && !hL ? 'L' : hL && !hR ? 'R' : ''; }
    doTap(a, sdH || sd0, m && m[1] ? m[1] : '');
  }
  function onClick(e) {
    var t = e.target, b = t.closest && t.closest('button, .sk-hot');
    if (!b || !R) return;
    if (b.classList.contains('jxe-end')) {
      if (R.phase === 'done' || b.classList.contains('sure')) { closeR(); return; }
      b.classList.add('sure'); b.textContent = 'Tap again: end unmarked';
      setTimeout(function () { if (b.parentNode) { b.classList.remove('sure'); b.textContent = 'End'; } }, 3500);
      return;
    }
    if (b.classList.contains('sk-hot')) { hotTap(b.getAttribute('data-reg'), b.getAttribute('data-side')); return; }
    if (b.hasAttribute('data-tool')) { setTool(b.getAttribute('data-tool')); return; }
    if (b.hasAttribute('data-pi')) { var en = R.popList[+b.getAttribute('data-pi')]; if (en) doTap(en.a, b.getAttribute('data-ps') || en.s || '', en.reg); return; }
    if (b.classList.contains('sk-pop-x')) { hidePop(); return; }
    if (b.classList.contains('sk-ins-x')) { var ib = b.closest('.sk-ins'); if (ib) { if (ib.classList.contains('sk-demo')) ib.innerHTML = ''; else ib.hidden = true; } return; }
    if (b.hasAttribute('data-chip')) { doItem(b.getAttribute('data-chip')); return; }
    if (b.hasAttribute('data-how')) { var row = b.closest('.sk-row'); toggleHow(row, X().IT[b.getAttribute('data-how')]); return; }
    if (b.hasAttribute('data-demo')) { demoBtn(b); return; }
    if (b.hasAttribute('data-tick')) { tick(b.getAttribute('data-tick')); return; }
    if (b.hasAttribute('data-v') && b.closest('.sk-tabs')) {
      var v = b.getAttribute('data-v');
      Array.prototype.forEach.call(R.o.querySelectorAll('.sk-tabs button'), function (x) { x.classList.toggle('on', x === b); });
      q('.sk-log').hidden = v !== 'log'; q('.sk-ck').hidden = v !== 'ck';
      if (v === 'ck') renderCk();
      return;
    }
    if (b.classList.contains('sk-hintb')) { hint(); return; }
    if (b.classList.contains('sk-fin')) { report(); return; }
    if (b.classList.contains('jxe-mic')) { C.shut(); C.listen(); return; }
    if (b.classList.contains('sk-listen')) { R.listen = !R.listen; b.setAttribute('aria-pressed', R.listen); b.querySelector('span').textContent = 'Auto-tick from what you say: ' + (R.listen ? 'on' : 'off'); if (R.listen) { C.shut(); C.listen(); } else C.shut(); return; }
    if (b.classList.contains('sk-mc')) { var on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); b.classList.toggle('on', on); return; }
    if (b.classList.contains('sk-allnorm')) { allNormal(); return; }
    if (b.hasAttribute('data-skn')) { startPart(R.i + 1); return; }
    if (b.hasAttribute('data-vskip')) { R.viva.push(''); nextViva(); return; }
    if (b.hasAttribute('data-rate')) { rate(b); return; }
    if (b.hasAttribute('data-reveal')) { var an = b.parentNode.querySelector('.sk-ans'); if (an) an.hidden = false; b.hidden = true; return; }
    if (b.hasAttribute('data-pmark')) { partnerResult(); return; }
    if (b.hasAttribute('data-again')) { var r0 = R, again = { parts: r0.parts, n: r0.n, age: r0.age, sex: r0.sex, c: r0.c, task: r0.task, lv: r0.lv, caseId: r0.caseId }; if (r0.mode === 'partner') partner(r0.X.st.id, r0.lv); else virtual(again); return; }
    if (b.hasAttribute('data-another')) { var lv = R.lv, sid = R.mode === 'partner' ? R.X.st.id : R.parts[0][0]; closeR(); if (R === null && lv === 'training') chooser(sid, lv); else JX.skillOpen(sid, lv, 'v'); return; }
    if (b.hasAttribute('data-harder')) { var r1 = R; virtual({ parts: r1.parts, n: r1.n, age: r1.age, sex: r1.sex, c: r1.c, task: r1.task, lv: r1.lv === 'training' ? 'osce' : 'final', caseId: r1.caseId }); return; }
    if (b.hasAttribute('data-closex')) { closeR(); return; }
  }
  function onSubmit(e) {
    e.preventDefault();
    var f = e.target;
    if (f.classList.contains('sk-in')) { var inp = f.querySelector('input'), t = inp.value.trim(); inp.value = ''; if (t) { hidePop(); act(t); } return; }
    if (f.classList.contains('sk-repf')) { submitReport(f); return; }
    if (f.classList.contains('sk-vf')) { R.viva.push(f.a.value.trim()); nextViva(); }
  }

  /* ---------- the report ---------- */
  function fieldHtml(f) {
    function sel(name) { return '<select name="' + name + '"><option value="">Choose…</option>' + f.o.map(function (o) { return '<option>' + esc(o) + '</option>'; }).join('') + '</select>'; }
    if (f.multi) return '<fieldset class="sk-f sk-multi" data-f="' + f.id + '"><legend>' + esc(f.t) + '</legend><div>' + f.multi.map(function (o) { return '<button type="button" class="sk-mc" data-mv="' + esc(o) + '" aria-pressed="false">' + esc(o) + '</button>'; }).join('') + '</div></fieldset>';
    if (f.sided) return '<div class="sk-f sk-sided"><span>' + esc(f.t) + '</span><label><small>Right</small>' + sel(f.id + ':R') + '</label><label><small>Left</small>' + sel(f.id + ':L') + '</label></div>';
    return '<label class="sk-f"><span>' + esc(f.t) + '</span>' + sel(f.id) + '</label>';
  }
  function report() {
    if (!R || R.phase !== 'work') return;
    R.phase = 'report'; clearInterval(R.timer); C.shut();
    var x = X(), st = x.st, F = SK.rep[st.id] || [], last = R.i === R.parts.length - 1;
    R.X.steps = stepScore(x);
    if (R.scene && R.scene.destroy) R.scene.destroy();
    R.scene = null;
    q('.sk-wrap').innerHTML = '<div class="sk-endp"><h3>Your report · ' + esc(st.n) + (R.n ? ' · ' + esc(R.n) : '') + '</h3>' +
      '<p class="jx-muted">Report what you found, as you would to the examiner. Each finding is marked against the patient.</p>' +
      '<button type="button" class="linkish sk-allnorm">Start from "all normal"</button>' +
      '<form class="sk-repf">' + F.map(fieldHtml).join('') +
      '<label class="sk-f sk-sum"><span>In your own words (optional, not marked)</span><textarea name="sum" rows="3" placeholder="' + esc(st.sumPh || 'e.g. Left lower motor neuron facial palsy: the whole left half of the face is weak, forehead included.') + '"></textarea></label>' +
      '<button type="submit" class="jx-go">' + (last ? 'Submit the report' : 'Submit, then part ' + (R.i + 2)) + '</button></form></div>';
  }
  function allNormal() {
    var f = R.o.querySelector('.sk-repf'); if (!f) return;
    Array.prototype.forEach.call(f.querySelectorAll('select'), function (s) { s.selectedIndex = 1; });
    Array.prototype.forEach.call(f.querySelectorAll('.sk-mc'), function (b) { b.setAttribute('aria-pressed', 'false'); b.classList.remove('on'); });
  }
  function jac(a, b) { if (!a.length && !b.length) return 1; var i = 0; a.forEach(function (x) { if (b.indexOf(x) >= 0) i++; }); var u = a.length + b.length - i; return u ? i / u : 1; }
  function markRep(st, scId, ans) {
    var F = SK.rep[st.id] || [], T = SK.truth[st.id + ':' + scId] || {}, rows = [], got = 0, tot = 0;
    F.forEach(function (f) {
      (f.sided ? ['R', 'L'] : ['']).forEach(function (s) {
        var k = f.id + (s ? ':' + s : ''), tv = T[k] != null ? T[k] : (f.multi ? [] : f.o[0]), a = ans[k], ok, w = f.w || 1;
        if (f.multi) { var alts = tv.length && Array.isArray(tv[0]) ? tv : [tv]; ok = 0; alts.forEach(function (al) { ok = Math.max(ok, jac(al, a || [])); }); }
        else ok = a && (Array.isArray(tv) ? tv : [tv]).indexOf(a) >= 0 ? 1 : 0;
        got += w * ok; tot += w;
        rows.push({ k: f.t + (s ? ' · ' + sd(s) : ''), you: f.multi ? ((a || []).join(', ') || 'none') : (a || 'not given'), right: f.multi ? ((tv.length && Array.isArray(tv[0]) ? tv[0] : tv).join(', ') || 'none') : (Array.isArray(tv) ? tv.join(' or ') : tv), ok: ok });
      });
    });
    return { m: tot ? 15 * got / tot : 0, rows: rows };
  }
  function submitReport(f) {
    var x = X(), ans = {}, miss = 0;
    Array.prototype.forEach.call(f.querySelectorAll('select'), function (s) { ans[s.name] = s.value; if (!s.value) miss++; });
    Array.prototype.forEach.call(f.querySelectorAll('.sk-multi'), function (fs) { ans[fs.getAttribute('data-f')] = Array.prototype.filter.call(fs.querySelectorAll('.sk-mc'), function (b) { return b.getAttribute('aria-pressed') === 'true'; }).map(function (b) { return b.getAttribute('data-mv'); }); });
    if (miss && !f.classList.contains('warned')) { f.classList.add('warned'); var p = el('p', 'sk-warn', esc(miss + ' finding' + (miss > 1 ? 's are' : ' is') + ' still blank. Fill them in, or submit again to leave them blank.')); f.insertBefore(p, f.lastElementChild); return; }
    var rep = markRep(x.st, x.sc.id, ans);
    R.res.push({ X: x, rep: rep, sum: f.sum.value.trim() });
    if (R.i < R.parts.length - 1) {
      var nx = ST[R.parts[R.i + 1][0]];
      q('.sk-wrap').innerHTML = '<div class="sk-endp sk-mid"><h3>Part ' + (R.i + 1) + ' done</h3><p>Your report is saved; the marks come at the end.</p><p>Next: <b>' + esc(nx.n) + '</b>' + (R.n ? ' on ' + esc(R.n) : '') + '.</p><button type="button" class="jx-go" data-skn="1">Start part ' + (R.i + 2) + ': ' + esc(nx.n) + '</button></div>';
      return;
    }
    startViva();
  }

  /* ---------- the viva ---------- */
  function startViva() {
    R.phase = 'viva';
    var pool = [];
    R.parts.forEach(function (p, i) { shuffle(ST[p[0]].viva).forEach(function (v, j) { pool.push({ v: v, o: j * 10 + i }); }); });
    pool.sort(function (a, b) { return a.o - b.o; });
    R.vq = pool.slice(0, 3).map(function (x) { return x.v; }); R.vi = 0; R.viva = [];
    askViva();
  }
  function askViva() {
    var v = R.vq[R.vi];
    q('.sk-wrap').innerHTML = '<div class="sk-endp"><div class="jxe-viva"><span class="mono">VIVA · ' + (R.vi + 1) + ' of ' + R.vq.length + '</span><p class="jxe-vq">' + esc(v[0]) + '</p>' +
      '<form class="sk-vf"><textarea rows="4" name="a" placeholder="Answer in a line or two (or tap the mic and talk)"></textarea><div class="jxe-vacts"><button type="button" class="jxe-mic" aria-label="Talk">●</button><button type="button" class="linkish" data-vskip="1">Skip</button><button type="submit" class="jx-go">Answer</button></div></form></div></div>';
    C.say('Viva question ' + (R.vi + 1) + '. ' + v[0]);
    var ta = q('.sk-vf textarea'); if (ta && !('ontouchstart' in window)) ta.focus();
  }
  function nextViva() { R.vi++; if (R.vi < R.vq.length) askViva(); else results(); }
  function markViva(v, ans) {
    var t = ' ' + norm(ans) + ' ', g = v[2] || [], hits = g.filter(function (grp) { return grp.some(function (w) { return has(t, norm(w)); }); }).length, need = Math.max(1, Math.ceil(g.length * .67));
    return ans ? Math.round(5 * Math.min(1, hits / need) * 2) / 2 : 0;
  }

  /* ---------- results ---------- */
  function ckDetails(x) {
    var secs = [['Conduct', x.conduct || x.st.conduct]], seen = {};
    (x.items || x.st.items).forEach(function (it) { if (!seen[it.sec]) { seen[it.sec] = []; secs.push([it.sec, seen[it.sec]]); } seen[it.sec].push(it); });
    return secs.map(function (s) {
      var g = 0, m = 0; s[1].forEach(function (it) { g += it.m * frac(x, it); m += it.m; });
      return '<details class="jxe-ck"' + (g < m ? ' open' : '') + '><summary>' + esc(s[0]) + ' <b>' + fmt(g) + '/' + fmt(m) + '</b></summary><ul>' + s[1].map(function (it) {
        var f = frac(x, it);
        return '<li class="' + (f >= 1 ? 'y' : f > 0 ? 'h' : 'n') + '"><span>' + esc(it.t) + (f < 1 && it.how ? ' <small>' + esc(it.how) + '</small>' : '') + '</span><b>' + fmt(it.m * f) + '/' + fmt(it.m) + '</b></li>';
      }).join('') + '</ul></details>';
    }).join('');
  }
  function bars(list) { return '<div class="jxe-bars">' + list.map(function (s) { return '<span><i>' + esc(s[0]) + '</i><em style="--w:' + Math.round(100 * Math.max(0, s[1]) / s[2]) + '%"></em><b>' + fmt(s[1]) + '/' + s[2] + '</b></span>'; }).join('') + '</div>'; }
  function results() {
    R.phase = 'done'; clearInterval(R.timer); C.shut();
    var n = R.res.length, con = 0, stp = 0, rep = 0;
    R.res.forEach(function (r) { con += r.X.steps.conduct; stp += r.X.steps.steps; rep += r.rep.m; });
    con /= n; stp /= n; rep /= n;
    var viva = 0, vrows = R.vq.map(function (v, i) { var m = markViva(v, R.viva[i]); viva += m; return { v: v, a: R.viva[i], m: m }; });
    var total = Math.round(Math.max(0, Math.min(100, con + stp + rep + viva)));
    var rec = JX.recordCase ? JX.recordCase('skill:' + (R.caseId ? 'case:' + R.caseId : R.parts[0][0]), total, R.lv) : 0;
    var grade = total >= 80 ? 'Excellent' : total >= 60 ? 'Pass' : 'Not yet a pass';
    var h = '<div class="sk-endp"><div class="jxe-score"><div class="jxe-big"><b>' + total + '</b><small>/ 100 · ' + esc(grade) + '</small></div>' + bars([['Conduct', con, 10], ['Steps', stp, 60], ['Report', rep, 15], ['Viva', viva, 15]]) + '</div>' +
      (rec === 'nexus' ? '<div class="jxe-nexus">Nexus prime unlocked: a Legacy ZENO look. Wear it from ZENO settings or your Loadout.</div>' : '');
    R.res.forEach(function (r, i) {
      var x = r.X, sc = x.sc, part = x.steps.conduct + x.steps.steps + r.rep.m;
      h += '<h3>' + (n > 1 ? 'Part ' + (i + 1) + ' · ' : '') + esc(x.st.n) + ' <small class="mono">' + fmt(part) + '/85</small></h3>' +
        '<p class="sk-dx"><b>' + esc(R.n ? R.n + ' had: ' : 'The patient: ') + esc(sc.dx.name) + '.</b> ' + esc(sc.teach || '') + '</p>' +
        '<details class="jxe-ck" open><summary>Your report <b>' + fmt(r.rep.m) + '/15</b></summary><ul>' + r.rep.rows.map(function (w) {
          return '<li class="' + (w.ok >= 1 ? 'y' : w.ok > 0 ? 'h' : 'n') + '"><span>' + esc(w.k) + ' <small>You: ' + esc(w.you) + (w.ok >= 1 ? '' : ' · Answer: ' + esc(w.right)) + '</small></span><b>' + (w.ok >= 1 ? '✓' : w.ok > 0 ? '½' : '✗') + '</b></li>';
        }).join('') + '</ul></details>' + (r.sum ? '<p class="jx-muted">Your words: “' + esc(r.sum) + '”</p>' : '') +
        ckDetails(x) +
        (x.warns.length ? '<details class="jxe-ck" open><summary>What the examiner noticed <b>' + x.warns.length + '</b></summary><ul>' + x.warns.filter(function (w, j, a) { return a.indexOf(w) === j; }).map(function (w) { return '<li class="x"><span>' + esc(w) + '</span></li>'; }).join('') + '</ul></details>' : '');
    });
    h += '<h3>Viva <small class="mono">' + fmt(viva) + '/15</small></h3>' + vrows.map(function (r) { return '<p class="sk-vr"><b>' + esc(r.v[0]) + '</b><br><small>You: ' + esc(r.a || '(skipped)') + '</small><br><small class="sk-model">Model answer: ' + esc(r.v[1]) + '</small> <b class="mono">' + fmt(r.m) + '/5</b></p>'; }).join('') +
      '<p class="jxe-draft">The checklist is from your skill lab handout. Patients, findings, tips and answers are standard medicine drafts: check them with your tutor.</p>' +
      '<div class="jxe-acts"><button type="button" class="jx-go" data-another="1">Another patient</button><button type="button" class="jx-go ghost" data-again="1">Same again</button>' + (R.lv !== 'final' ? '<button type="button" class="jx-go ghost" data-harder="1">Same, ' + (R.lv === 'training' ? 'OSCE' : 'Final') + '</button>' : '') + '<button type="button" class="linkish" data-closex="1">Close</button></div></div>';
    q('.sk-wrap').innerHTML = h;
    var c = q('.jxe-clock'); if (c) c.textContent = total + '/100';
    C.say('You scored ' + total + ' out of 100. ' + (total >= 80 ? 'Excellent work.' : total >= 60 ? 'A pass.' : 'Not a pass yet: the checklist shows what was missed.'));
    if (total >= 80 || rec === 'nexus') C.flash('party', 3000);
    if (rec === 'nexus') C.refreshLook(true);
  }

  /* ================= with a partner (the supervisor ticks) ================= */
  function partner(sid, lv) {
    var st = ST[sid] || ST.cn;
    var o = shell('Skill lab · with a partner', st.n + ' · ' + LVN[lv], 'skp');
    R = { mode: 'partner', o: o, lv: lv, phase: 'work', listen: false };
    R.X = freshX(st, st.scn[0], { name: 'your partner' });
    mode(st.n + ' with a partner');
    R.input = function (t) {   // heard: tick what was said
      if (R.phase !== 'work') return;
      var x = X(), before = {};
      Object.keys(x.IT).forEach(function (id) { before[id] = frac(x, x.IT[id]); });
      var tt = norm(t), all = sidesOf(tt), regs = regsOf(tt);
      parts(tt).forEach(function (p) {
        var mm = matches(x.st, p);
        mm.pre.forEach(function (m) { exec(m.a, { p: p, tap: true }); });
        mm.main.forEach(function (m, j) { var sub = mm.main.length > 1 ? p.slice(m.i, j + 1 < mm.main.length ? mm.main[j + 1].i : p.length) : p; exec(m.a, { p: sub, part: p, allSides: sidesOf(sub).length ? [] : all, allRegs: regsOf(sub).length ? [] : regs, tap: true }); });
      });
      var got = Object.keys(x.IT).filter(function (id) { return frac(x, x.IT[id]) > before[id]; });
      var hd = q('.sk-heard'); if (hd) hd.textContent = 'Heard: “' + t + '”' + (got.length ? ' · ticked ' + got.length : '');
      renderCk();
      got.forEach(function (id) { var row = R.o.querySelector('.sk-row[data-id="' + id + '"]'); if (row) { row.classList.add('flash'); setTimeout(function () { row.classList.remove('flash'); }, 900); } });
    };
    var canTalk = C.REC || C.NATIVE;
    q('.sk-wrap').innerHTML = '<section class="sk-card"><div><b>' + esc(st.n) + ' · with a partner</b><p>Your partner plays the patient. Examine them as in the exam while the supervisor (or a friend) taps each step as you do it: one tap = done, another = half, another = clear. Tap <b>How?</b> for the technique and a short demo.</p></div></section>' +
      '<div class="sk-ptools">' + (canTalk ? '<button type="button" class="sk-listen" aria-pressed="false">● <span>Auto-tick from what you say: off</span></button>' : '') + '<span class="sk-heard"></span><span class="sk-prog mono"></span></div>' +
      '<div class="sk-ck sk-plist"></div><div class="sk-pfoot"><button type="button" class="jx-go" data-pmark="1">Finish and mark</button></div>';
    o.addEventListener('click', onClick);
    o.addEventListener('submit', onSubmit);
    renderCk();
    clock(lv === 'training' ? 0 : MIN[st.id] - (lv === 'final' ? 1 : 0));
  }
  function tick(id) {
    var x = X(), it = x.IT[id], f = frac(x, it);
    x.manual[id] = f >= 1 ? (it.need > 1 ? .5 : 0) : f > 0 ? 0 : 1;
    renderCk();
  }
  function partnerResult() {
    var x = X(); if (R.phase !== 'work') return;
    R.phase = 'rate'; clearInterval(R.timer); R.listen = false; C.shut();
    R.X.steps = stepScore(x);
    R.vq = shuffle(x.st.viva).slice(0, 3); R.rates = { f: null, v: [null, null, null] };
    var nm = x.st.scn[0];
    q('.sk-wrap').innerHTML = '<div class="sk-endp"><h3>The supervisor marks</h3>' +
      '<div class="sk-rate"><p><b>Findings and conclusion</b> stated clearly and correctly? <small>For a healthy classmate: "' + esc(nm.dx.name) + '".</small></p><div class="sk-rb" data-q="f"><button type="button" data-rate="0">No · 0</button><button type="button" data-rate="7.5">Partly · 7.5</button><button type="button" data-rate="15">Yes · 15</button></div></div>' +
      R.vq.map(function (v, i) { return '<div class="sk-rate"><p><b>Viva ' + (i + 1) + ':</b> ' + esc(v[0]) + '</p><button type="button" class="linkish" data-reveal="1">Show the model answer</button><p class="sk-ans" hidden><small>' + esc(v[1]) + '</small></p><div class="sk-rb" data-q="' + i + '"><button type="button" data-rate="0">0</button><button type="button" data-rate="2.5">Half · 2.5</button><button type="button" data-rate="5">Full · 5</button></div></div>'; }).join('') +
      '<div class="jxe-acts"><button type="button" class="jx-go sk-pdone" disabled data-closex="0">See the result</button></div></div>';
    q('.sk-pdone').addEventListener('click', function (e) { e.stopPropagation(); partnerScore(); });
  }
  function rate(b) {
    var g = b.parentNode, k = g.getAttribute('data-q'), v = +b.getAttribute('data-rate');
    Array.prototype.forEach.call(g.children, function (x) { x.classList.toggle('on', x === b); });
    if (k === 'f') R.rates.f = v; else R.rates.v[+k] = v;
    var ok = R.rates.f != null && R.rates.v.every(function (x) { return x != null; }), d = q('.sk-pdone'); if (d) d.disabled = !ok;
  }
  function partnerScore() {
    var x = X(), s = x.steps, viva = R.rates.v.reduce(function (a, b) { return a + b; }, 0), total = Math.round(s.conduct + s.steps + R.rates.f + viva);
    R.phase = 'done';
    if (JX.recordCase) JX.recordCase('skill:' + x.st.id + ':partner', total, 'partner');
    var missed = allItems(x.st).filter(function (it) { return frac(x, it) < 1; });
    q('.sk-wrap').innerHTML = '<div class="sk-endp"><div class="jxe-score"><div class="jxe-big"><b>' + total + '</b><small>/ 100 · ' + (total >= 80 ? 'Excellent' : total >= 60 ? 'Pass' : 'Not yet a pass') + '</small></div>' +
      bars([['Conduct', s.conduct, 10], ['Steps', s.steps, 60], ['Findings', R.rates.f, 15], ['Viva', viva, 15]]) + '</div>' +
      (missed.length ? '<h3>To practise next time</h3><ul class="sk-miss">' + missed.map(function (it) { return '<li><b>' + esc(it.t) + '</b>' + (it.how ? '<br><small>' + esc(it.how) + '</small>' : '') + '</li>'; }).join('') + '</ul>' : '<p>Every step done. Well examined.</p>') +
      '<div class="jxe-acts"><button type="button" class="jx-go" data-again="1">Again</button><button type="button" class="linkish" data-closex="1">Close</button></div></div>';
    var c = q('.jxe-clock'); if (c) c.textContent = total + '/100';
  }

  /* ================= opening: the Examiner picker, the skill lab sheet, Training's patient list ================= */
  function casesFor(sid) { return SK.cases.filter(function (c) { return c.parts.some(function (p) { return p[0] === sid; }); }); }
  function caseRun(c, lv, only) {
    var parts = only ? c.parts.filter(function (p) { return p[0] === only; }) : c.parts;
    return { parts: parts, n: c.n, age: c.age, sex: c.sex, c: c.c, task: only && c.parts.length > 1 ? ST[only].task : c.task, lv: lv, caseId: only ? '' : c.id };
  }
  function bestOf(id) { var b = JX.model && JX.model.ex && JX.model.ex[id]; return b ? Math.max(b.best.training || 0, b.best.osce || 0, b.best.final || 0) : null; }
  JX.skillPickerHtml = function (only) {
    var sts = only ? [ST[only]] : SK.stations;
    return '<h3>Skill lab · live clinical examination</h3><div class="jx-cases sk-pick">' + sts.map(function (s) {
      var bb = bestOf('skill:' + s.id);
      return '<div class="jx-case sk-st"><b>' + esc(s.n) + '</b><small>' + s.items.length + ' steps · ' + casesFor(s.id).length + ' patients</small>' + (bb != null ? '<i class="mono">best ' + bb + '</i>' : '') +
        '<span class="sk-two"><button type="button" class="jx-go" data-jxskill="' + s.id + '|v">Virtual patient</button><button type="button" class="jx-go ghost" data-jxskill="' + s.id + '|p">With a partner</button></span></div>';
    }).join('') + '</div>' +
      (only ? '' : '<h3>Patient cases · report what you find</h3><button type="button" class="jx-go jx-rand" data-jxskill="*|c">Random patient case</button><div class="jx-cases">' + SK.cases.map(function (c) {
        var bb = bestOf('skill:case:' + c.id);
        return '<button type="button" class="jx-case" data-jxskill="' + c.id + '|c"><b>' + esc(c.n + ', ' + c.age) + '</b><small>' + esc(c.c) + '</small><small class="sk-parts">' + esc(c.parts.map(function (p) { return ST[p[0]].n; }).join(' → ')) + '</small>' + (bb != null ? '<i class="mono">best ' + bb + '</i>' : '') + '</button>';
      }).join('') + '</div>');
  };
  JX.skillOpen = function (id, lv, how) {
    if (C.demo) { C.demoNo('The skill lab is'); return; }   // the web demo (jarvis.js "the web demo")
    lv = LVN[lv] ? lv : 'osce';
    if (how === 'c') { var c = id === '*' ? shuffle(SK.cases)[0] : CASE[id]; if (c) virtual(caseRun(c, lv)); return; }
    if (!ST[id]) return;
    if (how === 'p') { partner(id, lv); return; }
    if (lv === 'training') { chooser(id, lv); return; }
    if (lv === 'final') { var cs = casesFor(id); virtual(caseRun(shuffle(cs)[0], lv, id)); return; }
    virtual({ parts: [[id, 'normal']], n: '', sex: ST[id].sex, c: 'A classmate volunteers as your patient.', task: ST[id].task, lv: lv });
  };
  function chooser(sid, lv) {
    var st = ST[sid], cs = casesFor(sid);
    var h = '<p class="jx-muted">Pick who to examine. No clock, step chips and hints. The patients\' findings are standard medicine drafts: check them with your tutor.</p><div class="jx-cases">' +
      '<button type="button" class="jx-case" data-skp="*normal"><b>Classmate volunteer</b><small>A healthy volunteer: practise the full routine.</small></button>' +
      cs.map(function (c) { return '<button type="button" class="jx-case" data-skp="' + c.id + '"><b>' + esc(c.n + ', ' + c.age) + '</b><small>' + esc(c.c) + '</small></button>'; }).join('') + '</div>';
    var s = JX.sheet('jx-skc', st.n + ' · Training', h);
    s.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-skp]'); if (!b) return;
      var id = b.getAttribute('data-skp'); JX.closeSheet();
      if (id === '*normal') virtual({ parts: [[sid, 'normal']], n: '', sex: st.sex, c: 'A classmate volunteers as your patient.', task: st.task, lv: lv });
      else virtual(caseRun(CASE[id], lv, sid));
    });
  }
  function levels(lv) {
    var L = { training: 'no clock, hints', osce: 'a classmate, a clock', final: 'a hidden patient, a clock' };
    return '<div class="jx-seg jx-lv">' + Object.keys(LVN).map(function (k) { return '<label class="jx-opt' + (k === lv ? ' on' : '') + '"><input type="radio" name="jx-elv" value="' + k + '"' + (k === lv ? ' checked' : '') + '>' + LVN[k] + '<small>' + L[k] + '</small></label>'; }).join('') + '</div>';
  }
  function menu(only) {
    if (C.demo) { C.demoNo('The skill lab is'); return; }   // the web demo
    var lv = localStorage.getItem('jx-elv') || 'osce';
    var h = '<p class="jx-muted">The neurological and abdominal examinations from your skill lab handout, done live. <b>Virtual patient</b>: examine with your tools; the patient reacts and answers; report what you find; a short viva; out of 100. <b>With a partner</b>: examine a classmate while the supervisor ticks the checklist.</p>' + levels(lv) + JX.skillPickerHtml(only);
    var s = JX.sheet('jx-skl', 'Skill lab', h);
    s.addEventListener('change', function (e) { if (e.target.name === 'jx-elv') { lv = e.target.value; localStorage.setItem('jx-elv', lv); Array.prototype.forEach.call(s.querySelectorAll('.jx-lv .jx-opt'), function (o) { o.classList.toggle('on', o.querySelector('input').checked); }); } });
    s.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-jxskill]'); if (!b) return; var p = b.getAttribute('data-jxskill').split('|'); JX.closeSheet(); JX.skillOpen(p[0], lv, p[1]); });
  }
  function stOf(w) { return /abdom/.test(w) ? 'abd' : /cranial|^cn/.test(w) ? 'cn' : /motor/.test(w) ? 'motor' : /sens/.test(w) ? 'sens' : /gait|coord|cerebell/.test(w) ? 'gait' : /mental|mse/.test(w) ? 'mse' : ''; }
  function starter(t) {
    if (/^(?:start |open |do |begin |lets do |practi[sc]e |try )?(?:the |a |my )?(?:skill ?lab|skills lab|neuro(?:logical)? (?:exam(?:ination)?|stations?|skill ?lab))\b/.test(t)) return { st: '' };
    if (/^(?:start |open |do |begin |lets do |practi[sc]e |try |examine )?(?:the |an? |my )?(?:abdomen|abdominal(?: exam(?:ination)?| station)?|tummy exam(?:ination)?)\b(?! pain)/.test(t) && /abdom\w* (exam|station)|^(examine|lets examine) (the )?abdomen|tummy exam/.test(t)) return { st: 'abd' };
    var m = t.match(/^(?:start |open |do |begin |lets do |practi[sc]e |try )?(?:the |a |an )?(cranial nerves?|motor system|motor|sensory system|sensory|gait|coordination|cerebellar|mental state|mse)(?: exam(?:ination)?| station| assessment)\b/) || t.match(/^(?:examine|lets examine) (?:the )?(cranial nerves|motor system|sensory system|gait|coordination|mental state)\b/);
    return m ? { st: stOf(m[1]) } : null;
  }
  JX.addStarter(function (t) { var s = starter(t); if (!s) return false; menu(s.st); return true; });
  if (JX.understand) {
    var u0 = JX.understand;
    JX.understand = function (t) { var s = starter(norm(t)); return s ? 'Skill lab · ' + (s.st ? ST[s.st].n : 'clinical stations') : u0(t); };
  }
  JX.skillMenu = menu;
  JX.skillOpenNow = function () { return !!R; };
  JX.skillTest = { act: act, R: function () { return R; }, X: X, markRep: markRep, frac: frac, stepScore: stepScore, report: report, parts: parts, regsOf: regsOf, sidesOf: sidesOf };
})();
