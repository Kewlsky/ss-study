/* Jarvis's brain (v3.1 Nexus): understanding and knowledge, free and offline, no AI needed.
   - Understanding: speech and typing slips are fixed ("age pylori" → h pylori, "shigela" → shigella), a request with
     "and then" becomes a queue of commands, "it / that / they" and "what about X" follow the conversation, unclear
     requests get a question back, and preferences ("call me Sam", "be strict", "shorter answers") are remembered.
   - Knowledge: assets/know.js (built from the lecture files by tools/know_index.py): every lecture's summary, its
     cards by topic (diagnosis, treatment...), memory hooks, exam traps, check questions, and the organisms and
     conditions with their facts. It answers what X is, how X is diagnosed or treated, compares two things, finds
     "which organisms are urease positive", and suggests what fits a patient's findings, always from the lectures and
     saying so when they don't cover it. Jarvis never invents a medical fact.
   jarvis.js is the panel and the voice; jx-mind.js the student model, jx-modes.js and jx-clinic.js the modes. */
(function () {
  'use strict';
  var C = window.JXCORE;
  if (!C) return;
  var H = C.H, JX = window.JX = window.JX || {};

  /* ---------- settings and memory (kept on this device) ---------- */
  function loadJ(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } }
  var DEF = { pers: 'friendly', len: 'normal', rate: 1.02, auto: true, tips: true, qFrom: 23, qTo: 7, size: 'm', motion: true, fx: true, focusMin: 25, breakMin: 5, spot: true, spotVoice: false };
  var cfg = loadJ('jx-cfg', {}), k0;
  for (k0 in DEF) if (cfg[k0] == null || typeof cfg[k0] !== typeof DEF[k0]) cfg[k0] = DEF[k0];
  JX.cfg = cfg;
  JX.saveCfg = function () { try { localStorage.setItem('jx-cfg', JSON.stringify(cfg)); } catch (e) {} if (JX.applyCfg) JX.applyCfg(); };
  var mem = loadJ('jx-mem', {});
  if (!Array.isArray(mem.notes)) mem.notes = [];
  JX.mem = mem;
  JX.saveMem = function () { try { localStorage.setItem('jx-mem', JSON.stringify(mem)); } catch (e) {} };
  JX.name = function () { return mem.name || H.name() || ''; };

  /* ---------- personality: the same facts, said four ways ---------- */
  var PH = {
    hello: { professional: ['Good to see you{n}. What shall we work on?', 'Hello{n}. Ready when you are.'], friendly: ['Hey{n}! What are we studying today?', 'Hi{n}! Good to see you. What shall we do?'],
      strict: ['{N}. Time to work. What topic?', 'Hello{n}. No wasted minutes today. Pick a topic.'], sarcastic: ['Oh, you\'re back{n}. The lectures missed you. Barely.', 'Hello{n}. Shall we pretend to study, or actually study?'] },
    right: { professional: ['Correct.', 'That is correct.', 'Right.'], friendly: ['Yes! Spot on.', 'Correct, nice one.', 'That\'s it!'],
      strict: ['Correct. Next.', 'Right. Keep the pace.', 'Correct.'], sarcastic: ['Correct. I\'m almost impressed.', 'Look at you, knowing things.', 'Right. Don\'t let it go to your head.'] },
    wrong: { professional: ['Not quite.', 'That is not correct.'], friendly: ['Not quite, but now you\'ll remember it.', 'Nearly! Here\'s the answer.'],
      strict: ['Wrong. Learn this one.', 'Incorrect. Fix it now.'], sarcastic: ['Bold choice. Wrong, but bold.', 'An interesting theory. Also wrong.'] },
    partial: { professional: ['Partly correct.'], friendly: ['Half right, good start.', 'Partly there!'], strict: ['Incomplete. The full answer:'], sarcastic: ['Half marks. The other half is in the lecture, I checked.'] },
    endGood: { professional: ['Strong result: {s}.', 'Well done: {s}.'], friendly: ['Brilliant, {s}! You really know this.', 'Great work: {s}!'],
      strict: ['{s}. Acceptable. Keep it there.'], sarcastic: ['{s}. Fine, you\'re good at this. Don\'t tell anyone I said so.'] },
    endOk: { professional: ['{s}. Review the ones you missed.'], friendly: ['{s}. Good effort, a quick review and you\'ve got it.'],
      strict: ['{s}. Not enough. Review the misses now.'], sarcastic: ['{s}. Respectable. In a "could be worse" way.'] },
    endBad: { professional: ['{s}. This topic needs another pass.'], friendly: ['{s}. That\'s okay, this is how we find the gaps. Let\'s go over it again.'],
      strict: ['{s}. Go back to the cards. Then we test again.'], sarcastic: ['{s}. The lecture called. It wants to meet you properly.'] },
    unknown: { professional: ['I couldn\'t find that in your lectures.'], friendly: ['Hmm, I couldn\'t find that in your lectures.'], strict: ['Not in your lectures.'], sarcastic: ['I looked everywhere. Your lectures are silent on that.'] },
    focusGo: { professional: ['Focus session started: {m} minutes. I\'ll stay quiet.'], friendly: ['{m} minutes of focus, starting now. You\'ve got this!'],
      strict: ['{m} minutes. Phone down. Go.'], sarcastic: ['{m} minutes of actual focus. Historic. Starting now.'] },
    focusBreak: { professional: ['Session complete. Take a {m} minute break.'], friendly: ['Done! Great focus. Take {m} minutes, you earned it.'],
      strict: ['Time. {m} minute break, not one second more.'], sarcastic: ['You survived. {m} minute break before you forget everything.'] },
    focusBack: { professional: ['The break is over. Shall we start another session?'], friendly: ['Break\'s over! Ready for another round?'], strict: ['Break over. Back to work.'], sarcastic: ['Break\'s over. The cards are waiting, impatiently.'] },
    spot: { professional: ['This slide is a frequent exam topic.', 'Note: this slide is examined often.'], friendly: ['Heads up: this slide comes up in exams a lot!', 'Ooh, this one\'s an exam favourite.'],
      strict: ['Exam material. Learn this slide properly.', 'This slide gets examined. No skimming.'], sarcastic: ['Examiners adore this slide. Just saying.', 'Plot twist: this one is actually in the exam.'] },
    spotTop: { professional: ['This is one of the most examined slides in the lecture.'], friendly: ['This is a really good one: one of the most asked slides in the whole lecture!'],
      strict: ['Top exam slide. Know every line of it.'], sarcastic: ['Skip this slide and the exam will personally come looking for you.'] },
    tip: { professional: ['A suggestion:'], friendly: ['Quick idea:'], strict: ['Do this:'], sarcastic: ['Unsolicited advice:'] },
    thanks: { professional: ['You\'re welcome.'], friendly: ['Any time!', 'Happy to help!'], strict: ['Noted. Back to work.'], sarcastic: ['I know. I\'m wonderful.'] }
  };
  function P(key, v) {
    var g = PH[key], a = g && (g[cfg.pers] || g.friendly);
    if (!a) return '';
    var nm = JX.name();
    return C.pick(a).replace(/\{n\}/g, nm ? ', ' + nm : '').replace(/\{N\}/g, nm || 'Right').replace(/\{(\w)\}/g, function (m, x) { return v && v[x] != null ? v[x] : ''; });
  }
  JX.P = P;

  /* ---------- the knowledge (assets/know.js, loaded once) ---------- */
  var K = null, ENT = {}, ALS = [], LEC = {}, CARD = {}, CARD_ENT = {}, VOCAB = {};
  function brit(s) {   // one spelling for everything (the lectures are British)
    return s.replace(/\bdiarrh?o?ea[sl]?\b/g, function (w) { return /l$/.test(w) ? 'diarrhoeal' : 'diarrhoea'; }).replace(/\bhemoly/g, 'haemoly').replace(/\bhemorrh/g, 'haemorrh').replace(/\banemi/g, 'anaemi')
      .replace(/\bfeces\b/g, 'faeces').replace(/\bfecal\b/g, 'faecal').replace(/\bcecum\b/g, 'caecum').replace(/\bamebi/g, 'amoebi').replace(/\bameba/g, 'amoeba').replace(/\besophag/g, 'oesophag')
      .replace(/\bhematol/g, 'haematol').replace(/\bpediatr/g, 'paediatr').replace(/\bleukocyt/g, 'leucocyt').replace(/\bheme\b/g, 'haem').replace(/\bhemo/g, 'haemo').replace(/\bcolor/g, 'colour')
      .replace(/\buremic\b/g, 'uraemic').replace(/\bedema\b/g, 'oedema');
  }
  function nrm(s) {   // lower case, words only ("H. pylori" → "h pylori", "O157:H7" → "o157 h7")
    return brit(String(s || '').toLowerCase().replace(/[’']/g, '').replace(/₂/g, '2').replace(/[^a-z0-9%+ ]+/g, ' ').replace(/\s+/g, ' ').trim());
  }
  function toks(s) { return nrm(s).split(' ').filter(function (w) { return w && w !== 'the'; }); }
  function stem(w) { return w.length > 4 ? w.replace(/(ies)$/, 'y').replace(/(es|s)$/, '') : w; }
  JX.nrm = nrm; JX.toks = toks;
  function know(cb) {
    if (K) { cb(true); return; }
    C.needJs('assets/know.js', function () { return !!window.KNOW; }, function (ok) { if (ok && !K) index(); cb(!!K); });
  }
  JX.know = know;
  function index() {
    K = window.KNOW;
    K.lec.forEach(function (l) { LEC[l.id] = l; l.cards.forEach(function (c) { CARD[c.k] = { c: c, l: l }; }); });
    K.ent.forEach(function (e) {
      ENT[e.id] = e;
      [e.n, e.sh].concat(e.al || []).forEach(function (n) { var w = toks(n.replace(/\([^)]*\)/g, ' ')); if (w.length) ALS.push({ w: w, e: e }); });
      e.keys.forEach(function (k) { (CARD_ENT[k] = CARD_ENT[k] || []).push(e.id); });
    });
    ALS.sort(function (a, b) { return b.w.length - a.w.length; });
    var add = function (s) { toks(s).forEach(function (w) { if (w.length > 2) VOCAB[w] = 1; }); };
    ALS.forEach(function (a) { a.w.forEach(function (w) { VOCAB[w] = 1; }); });
    K.lec.forEach(function (l) { add(l.t); l.cards.forEach(function (c) { add(c.t); (c.kw || []).forEach(add); }); });
    K.ent.forEach(function (e) { e.tags.forEach(function (t) { add(t.replace(':', ' ')); }); });
    COMMON.split(' ').forEach(function (w) { VOCAB[w] = 2; });   // everyday words are never "corrected"
    EXTRA.forEach(function (w) { if (VOCAB[w] !== 1) VOCAB[w] = 2; });
  }
  var EXTRA = [];
  JX.protect = function (ws) { EXTRA = EXTRA.concat(ws); ws.forEach(function (w) { if (!VOCAB[w]) VOCAB[w] = 2; }); };   // more everyday words other parts need left alone (jx-intent.js)
  JX.ent = function (id) { return ENT[id]; };
  JX.wordKind = function (w) { return VOCAB[w] || 0; };   // 1 a lecture word, 2 an everyday word, 0 unknown (jx-intent.js)
  JX.lec = function (id) { return LEC[id]; };
  JX.card = function (key) { return CARD[key]; };
  JX.allEnts = function () { return K ? K.ent : []; };
  JX.allLecs = function () { return K ? K.lec : []; };
  JX.cardEnts = function (key) { return (CARD_ENT[key] || []).map(function (id) { return ENT[id]; }); };

  /* ---------- fixing what was heard or typed ---------- */
  var COMMON = 'about above after again against all also always among and another answer any anything are around ask asked back because been before being below best better between both bring but call came can cannot card cards case change check clear close come could course daily date days different difference does doing done down each easy either else end enough even every everything exam exams explain fast faster favourite find first focus follow food from full give going good great have having hello help here high home hour hours into just keep kind know last later learn lecture lectures less like list little long look made make many mark maybe mean means mind minutes mode more most much must name need never next nothing now number often once only open other over page part people pick place plan please point question questions quick quiet quiz read ready really recall remember repeat right same say second show shorter simple slower small some something sound speak start stop study sure take talk teach tell test than thank thanks that their them then there these they thing things think this those through time timer today together tomorrow topic topics turn under until very voice want were what when where which while with without word words work would write wrong year years your yours again always stood stole patient doctor child children woman women man men baby infant girl boy year old fever pain blood bloody watery stool stools vomiting nausea weeks week months month cause causes caused treatment treat diagnosis diagnose meant said asking actually third fourth fifth left off continue wait sorry nope yeah yep linked related connected link connection relation relationship trace mechanism lead leads source sources prove cite background prerequisite prerequisites mission missions profile memory memories forget delete export reset why how one ones energy tired tiny socratic feynman boss battle principles principle basics discovery discover rule rules style styles method teaching learning default normal predict hint hints objective goal goals weakest strongest pause paused cancel skip undo replan constraint constraints examiner training sunday monday tuesday wednesday thursday friday saturday deadline percent finish complete abandon unpause mixup mix tonight scores score domains domain stats results local model offline installed seed communication';
  function dist(a, b, max) {   // Damerau–Levenshtein distance, giving up past max
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) {
      var lo = max + 1;
      for (j = 1; j <= b.length; j++) {
        var c = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        if (d[i][j] < lo) lo = d[i][j];
      }
      if (lo > max) return max + 1;
    }
    return d[a.length][b.length];
  }
  JX.dist = dist;
  var SPEECH = [   // what speech recognisers (and fast thumbs) do to the lecture words
    [/\b(age|each|edge|aitch|eh|h) ?pylori\b/g, 'h pylori'], [/\bhelico ?bacter\b/g, 'helicobacter'], [/\bpie? ?lori\b/g, 'pylori'],
    [/\b(guardia|gardia|jardia|giardiya|jiardia|gerardia|garcia)\b/g, 'giardia'], [/\b(ee|he|a) coli\b/g, 'e coli'], [/\b(ecoli|equal i)\b/g, 'e coli'],
    [/\b(she ?gala|shigela|shigel la|she gella|shagella)\b/g, 'shigella'], [/\b(salmon ella|salmonela|salmonelle)\b/g, 'salmonella'],
    [/\bcampy ?lo ?bacter\b/g, 'campylobacter'], [/\bcrypto ?spori?dium\b/g, 'cryptosporidium'], [/\bblasto ?cystis\b/g, 'blastocystis'],
    [/\b(see|sea) diff(icile)?\b/g, 'c difficile'], [/\bc diff\b/g, 'c difficile'], [/\brota ?virus(es)?\b/g, 'rotavirus'], [/\bnoro ?virus(es)?\b/g, 'norovirus'],
    [/\b(billy|bili|billi|billie) ?rubin\b/g, 'bilirubin'], [/\bent ?amoeba\b/g, 'entamoeba'], [/\bentameba\b/g, 'entamoeba'], [/\bhisto ?lytica\b/g, 'histolytica'],
    [/\bvibrio (cholera|collar a|color a|kohlera)\b/g, 'vibrio cholerae'], [/\b(e tech|e tec|eetec)\b/g, 'etec'], [/\b(e hec|ee hec|e hack)\b/g, 'ehec'], [/\b(e pec|ee pec|e peck)\b/g, 'epec'],
    [/\b(e iec|e i e c)\b/g, 'eiec'], [/\b(o one five seven|o 157|oh 157|o157)\b/g, 'o157'], [/\b(h two s|h 2 s)\b/g, 'h2s'], [/\b(gillan|guillain|gillian) (barre|bar|barr)\b/g, 'guillain barre'],
    [/\bmac ?conkey\b/g, 'macconkey'], [/\bskirrows\b/g, 'skirrow'], [/\b(zeal|ziel|ziehl) ?neel?sen\b/g, 'ziehl neelsen'], [/\bquiz knee\b/g, 'quiz me'],
    [/\b(wht|wut)\b/g, 'what'], [/\btht\b/g, 'that'], [/\babt\b/g, 'about'], [/\b(bcz|cuz|coz)\b/g, 'because'], [/\bgimme\b/g, 'give me'], [/\bjst\b/g, 'just'], [/\biam\b/g, 'i am'], [/ u /g, ' you '], [/ ur /g, ' your '], [/ (yk|rq|fr|ngl)(?= )/g, ' ']   // how people text
  ];
  var NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, ninety: 90 };
  function fix(t) {
    var s = brit(' ' + (C.nameIn ? C.nameIn(String(t || '').toLowerCase()) : String(t || '').toLowerCase()) + ' ').replace(/\s+/g, ' ');
    SPEECH.forEach(function (r) { s = s.replace(r[0], r[1]); });
    s = s.replace(/\b(twenty|thirty|forty|fifty) (one|two|three|four|five|six|seven|eight|nine)\b/g, function (m, a, b) { return String(NUMW[a] + NUMW[b]); });
    s = s.trim();
    if (!K) return s;
    return s.split(' ').map(function (w) {   // a word near a lecture word, and not an everyday word, is that lecture word
      if (w.length < 5 || VOCAB[w] || /\d/.test(w)) return w;
      var best = null, bd = 9, max = w.length >= 8 ? 2 : 1;
      for (var v in VOCAB) {
        if (VOCAB[v] !== 1 || Math.abs(v.length - w.length) > max || v[0] !== w[0] && max < 2) continue;
        var d = dist(w, v, max);
        if (d < bd) { bd = d; best = v; if (d === 1 && max === 1) break; }
      }
      return best && bd <= max ? best : w;
    }).join(' ');
  }
  JX.fix = fix;
  var VERBS = /^(open|go|quiz|test|read|start|show|tell|explain|teach|tutor|compare|set|turn|stop|focus|recall|mark|tick|next|take|launch|give|play|review|drill|ask|resume|continue|begin|end|switch|change|call|remember|forget|speak|talk|make)\b/;
  function split(t) {   // "open giardia and then quiz me" → two commands, in order
    var parts = t.split(/\s*(?:,? and then |,? then |,? after that |,? and also |; )\s*/).filter(Boolean), out = [];
    parts.forEach(function (p) {
      var q = p.split(/ and (?=(?:open|go to|quiz|test|read|start|show|tell|explain|teach|tutor|compare|set|turn|stop|recall|mark|tick|take|give|review|drill)\b)/);
      if (q.length > 1 && VERBS.test(q[0])) out.push.apply(out, q); else out.push(p);
    });
    return out.length > 1 && out.every(function (x) { return x.split(' ').length <= 12; }) ? out : [t];
  }
  JX.split = split;

  /* ---------- finding what a request is about ---------- */
  function wordEq(a, b) {
    if (a === b || stem(a) === stem(b)) return true;
    if (b.length >= 5 && a.length >= 5) return dist(a, b, b.length >= 8 ? 2 : 1) <= (b.length >= 8 ? 2 : 1);
    return false;
  }
  function findEnts(t) {   // every organism / condition / topic named, in order, longest names first
    if (!K) return [];
    var w = toks(t), used = [], out = [];
    ALS.forEach(function (a) {
      var n = a.w.length;
      for (var i = 0; i + n <= w.length; i++) {
        var ok = true, j;
        for (j = 0; j < n && ok; j++) ok = !used[i + j] && wordEq(w[i + j], a.w[j]);
        if (!ok || (n === 1 && a.w[0].length < 4 && w[i] !== a.w[0])) continue;
        for (j = 0; j < n; j++) used[i + j] = 1;
        if (!out.some(function (x) { return x.e === a.e; })) out.push({ e: a.e, i: i });
      }
    });
    return out.sort(function (a, b) { return a.i - b.i; }).map(function (x) { return x.e; });
  }
  JX.findEnts = findEnts;
  var FILL = /^(what|whats|is|are|was|of|a|an|in|on|about|tell|me|explain|describe|define|its|it|does|do|how|which|why|where|who|please|jarvis|give|summary|overview|summarise|summarize|more|info|information|want|know|teach|remind|i|to|and|so|but|ok|okay|lecture|topic)$/;
  function restWords(t, e) {   // the words of a question that aren't the name of e or question words ("blood supply" in "what is the blood supply of the pancreas")
    var names = []; ALS.forEach(function (a) { if (a.e === e) names = names.concat(a.w); });
    return toks(t).filter(function (w) { return !FILL.test(w) && !names.some(function (x) { return wordEq(w, x); }); });
  }
  function nearMiss(t) {   // no name matched: the closest one, for "Did you mean ...?"
    if (!K) return null;
    var best = null, bd = 9;
    toks(t).forEach(function (w) {
      if (w.length < 5 || VOCAB[w]) return;   // a word that is in the lectures (or everyday) is no typo: let the search have it
      ALS.forEach(function (a) { a.w.forEach(function (x) { if (x.length < 5) return; var d = dist(w, x, 3); if (d < bd && d <= (w.length < 7 ? 1 : w.length < 10 ? 2 : 3) && VOCAB[x] !== 2 && !/^(?:species|caus\w+|organisms?|infections?)$/.test(x)) { bd = d; best = a.e; } }); });
    });
    return best;
  }

  /* ---------- facts as words ---------- */
  var PRED = {   // how a predicate:value tag reads
    gram: function (v) { return 'Gram-' + v; }, shape: function (v) { return v === 'rod' ? 'rod' : v; }, motile: function (v) { return v === 'yes' ? 'motile' : 'non-motile'; },
    urease: function (v) { return 'urease ' + v; }, oxidase: function (v) { return 'oxidase ' + v; }, catalase: function (v) { return 'catalase ' + v; }, indole: function (v) { return 'indole ' + v; },
    citrate: function (v) { return 'citrate ' + v; }, h2s: function (v) { return v === 'positive' ? 'makes H₂S' : 'no H₂S'; }, lactose: function (v) { return v === 'fermenter' ? 'lactose fermenter' : 'non-lactose fermenter'; },
    sorbitol: function () { return 'sorbitol non-fermenter'; }, air: function (v) { return v; }, medium: function (v) { return v === 'skirrow' ? 'grows on Skirrow\'s medium' : v === 'tcbs' ? 'yellow colonies on TCBS' : v; },
    spores: function () { return 'spore-forming'; }, genome: function (v) { return v + ' genome'; }, enveloped: function (v) { return v === 'no' ? 'non-enveloped' : 'enveloped'; },
    invasive: function (v) { return v === 'yes' ? 'invades the mucosa' : 'does not invade'; }, dose: function (v) { return v + ' infective dose'; }, infective: function (v) { return 'infective form: ' + v; },
    chlorine: function () { return 'resists normal chlorination'; }, opportunistic: function () { return 'opportunistic'; }, vaccine: function (v) { return v === 'yes' ? 'a vaccine exists' : 'no vaccine'; },
    bilirubin: function (v) { return v === 'both' ? 'both bilirubins raised' : 'raised ' + v + ' bilirubin'; }, urine: function (v) { return v === 'dark' ? 'dark urine' : v + ' in the urine'; },
    alp: function () { return 'raised ALP'; }, stool: function (v) { return v === 'no blood' ? 'no blood in the stool' : v + ' stool'; }
  };
  var GROUPS = [['Identity', ['gram', 'shape', 'motile', 'air', 'lactose', 'h2s', 'urease', 'oxidase', 'catalase', 'indole', 'citrate', 'sorbitol', 'genome', 'enveloped', 'spores', 'opportunistic']],
    ['Causes', ['causes']], ['Stool', ['stool']], ['Blood and urine', ['bilirubin', 'urine', 'alp']], ['Who', ['who']], ['Where', ['site']], ['Spread', ['spread', 'dose', 'infective', 'chlorine']],
    ['How it harms', ['toxin', 'invasive']], ['Lab', ['test', 'medium']], ['Treatment', ['drug', 'treatment']], ['Vaccine', ['vaccine']]];
  function tagText(tag) { var p = tag.split(':'), f = PRED[p[0]]; return f ? f(p[1]) : p[1]; }
  function tagsOf(e, pred) { return e.tags.filter(function (t) { return t.split(':')[0] === pred; }).map(function (t) { return t.split(':')[1]; }); }
  function factLines(e, depth) {   // [[group, "text"], ...] in reading order
    var out = [];
    GROUPS.forEach(function (g, gi) {
      if (depth === 'short' && gi > 1) return;
      if (depth === 'normal' && gi > 7) return;
      var parts = [];
      g[1].forEach(function (p) {
        var vs = tagsOf(e, p);
        if (!vs.length) return;
        if (PRED[p]) { if (p === 'shape' && vs.length > 1) vs = vs.filter(function (v) { return v !== 'curved'; }); vs.forEach(function (v) { parts.push(PRED[p](v)); }); }
        else parts.push(vs.join(', '));
      });
      if (parts.length) out.push([g[0], parts.join(', ').replace(/^stool stool/, 'stool')]);
    });
    return out;
  }
  JX.factLines = factLines; JX.tagText = tagText; JX.tagsOf = tagsOf;

  /* ---------- reply helpers ---------- */
  function esc(s) { return C.esc(s); }
  function link(lid, key, label) { return ' <button type="button" class="jv-link" data-jvopen="' + esc(lid + '|' + (key || '')) + '">' + esc(label || (key ? 'Open the card' : 'Open the lecture')) + '</button>'; }
  JX.link = link;
  function excerpt(text, n) { return C.firstWords(C.cleanCard(text), n); }
  function lenWords() { return cfg.len === 'short' ? 30 : cfg.len === 'detailed' ? 110 : 60; }
  JX.lenWords = lenWords;
  function focusText(x, e) {   // in a card about many organisms, the part about this one
    if (!e) return x;
    var low = x.toLowerCase(), names = [e.sh, e.n].concat(e.al || []).map(function (n) { return n.toLowerCase().replace(/\([^)]*\)/g, '').trim(); }), at = -1;
    names.forEach(function (n) { if (n.length < 3) return; var i = low.indexOf(n); if (i >= 0 && (at < 0 || i < at)) at = i; });
    if (at <= 0) return x;
    var dot = x.lastIndexOf('. ', at), st = dot < 0 ? 0 : dot + 2;
    if (at - st > 160) st = at;
    return x.slice(st);
  }

  /* ---------- the conversation's short memory ("it", "what about", "more") ---------- */
  var ctx = { ents: [], intent: null, cat: null, more: null, list: null, t: 0 };
  function remember(o) { for (var k in o) ctx[k] = o[k]; ctx.t = Date.now(); }
  function fresh() { if (Date.now() - ctx.t > 15 * 60e3) { ctx.ents = []; ctx.intent = null; ctx.more = null; ctx.list = null; } }
  JX.ctx = ctx; JX.remember = remember;
  var pending = null;   // a question Jarvis asked back: {opts: [labels], go(i or -1, text)}
  function askBack(q, opts, go) {
    pending = { opts: opts, go: go };
    C.reply(q + (opts.length && opts.length <= 6 ? ' ' + opts.map(function (o, i) { return (i + 1) + ': ' + o; }).join('. ') + '.' : ''), C.listenIfVoice);
    C.setChips(opts.slice(0, 6).concat(['Cancel']));
  }
  JX.askBack = askBack;
  var ORDN = { first: 0, one: 0, '1': 0, second: 1, two: 1, '2': 1, third: 2, three: 2, '3': 2, fourth: 3, four: 3, '4': 3, fifth: 4, five: 4, '5': 4, sixth: 5, six: 5, '6': 5 };
  function resolvePending(t) {
    var p = pending; pending = null;
    if (/^(cancel|never ?mind|forget it|no thanks|stop)\b/.test(t)) { C.reply('Okay.'); C.homeChips(); return true; }
    var w = t.replace(/^(the|number|option)\s+/, '').split(' ')[0], i = ORDN[w] != null ? ORDN[w] : -1;
    if (i < 0) p.opts.forEach(function (o, j) { if (i < 0 && (nrm(o) === t || t.indexOf(nrm(o)) >= 0 || nrm(o).indexOf(t) === 0)) i = j; });
    if (/^(yes|yeah|yep|sure|ok|okay|please|do it|go ahead|right)\b/.test(t) && p.opts.length <= 2) i = 0;
    if (/^(no|nope|nah)\b/.test(t) && p.opts.length === 2 && /^no/i.test(p.opts[1])) i = 1;
    if (i < 0 || i >= p.opts.length) return p.go(-1, t) !== false;
    return p.go(i, t) !== false;
  }

  /* ---------- knowledge answers ---------- */
  var ASPECT = [
    ['diagnosis', /diagnos|\btests?\b|\blab\b|detect|identif|investigat|cultur|confirm|how (do|to|would) (you|we|i) (find|know)/],
    ['treatment', /treat|\bdrugs?\b|therap|manage|\bcure|medicine|medication|antibiotic/],
    ['transmission', /spread|transmi|\bcatch|caught|source|reservoir|\broute|contract|how (do|does) (you|it|one) get/],
    ['pathogenesis', /pathogen|virulence|mechanism|how (does|do) (it|they) (cause|damage|harm|invade)|toxins?\b|invade|invasion/],
    ['complications', /complication/],
    ['clinical', /symptom|\bsigns?\b|present|clinical|picture|features|what (does|do) (it|they) cause|disease(s)? (does|do)|illness/],
    ['morphology', /morpholog|shape|look like|looks like|structure|stain|\bgram\b|appearance|forms?\b/],
    ['lifecycle', /life ?cycle|\bstages?\b|\bhosts?\b|\binfective\b|\bhabitat\b/],
    ['prevention', /prevent|control|avoid|vaccin/],
    ['definition', /\bdefin|meaning|what does .* mean/]
  ];
  var ASPECT_TAGS = { diagnosis: ['test', 'medium'], treatment: ['drug', 'treatment'], transmission: ['spread', 'infective', 'dose', 'who'], pathogenesis: ['toxin', 'invasive'],
    clinical: ['causes', 'stool', 'who'], complications: ['causes'], morphology: ['gram', 'shape', 'motile'], prevention: ['vaccine', 'chlorine'] };
  var ASPECT_NAME = { diagnosis: 'diagnosis', treatment: 'treatment', transmission: 'spread', pathogenesis: 'how it causes disease', complications: 'complications', clinical: 'clinical picture',
    morphology: 'morphology', lifecycle: 'life cycle', prevention: 'prevention', definition: 'definition' };
  function aspectOf(t) { for (var i = 0; i < ASPECT.length; i++) if (ASPECT[i][1].test(t)) return ASPECT[i][0]; return null; }
  JX.aspectOf = aspectOf;
  function aspectChips(e) {
    var have = {};
    e.keys.forEach(function (k) { var c = CARD[k]; if (c) (c.c.cat || []).forEach(function (x) { have[x] = 1; }); });
    var out = [];
    ['diagnosis', 'treatment', 'transmission', 'clinical', 'pathogenesis', 'morphology', 'lifecycle', 'prevention'].forEach(function (a) {
      if ((have[a] || (ASPECT_TAGS[a] || []).some(function (p) { return tagsOf(e, p).length; })) && out.length < 4) out.push(cap(ASPECT_NAME[a]) + ' of ' + e.sh);
    });
    return out;
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function lecSummary(l, depth) {
    var lines = l.sum || [];
    if (depth === 'short') { var f = lines.slice(0, 1).join(' '), i = f.indexOf('. '); return i > 0 ? f.slice(0, i + 1) : f; }
    return lines.slice(0, depth === 'detailed' ? 3 : 2).join(' ');
  }
  function ownCard(e) {   // the card that introduces a disease or a drug: "... definition", then a title that starts with its name, then one that has it
    if (e.kind !== 'drug' && (e.kind !== 'condition' || e.tags.length >= 12)) return '';
    var sh = nrm(e.sh), best = '', bs = 0;
    e.keys.forEach(function (k) {
      if (!CARD[k]) return;
      var tt = nrm(CARD[k].c.t), i = tt.indexOf(sh), s = i < 0 ? 0 : (/\bdefinition\b/.test(tt) ? 4 : 0) + (i === 0 ? 2 : 1);
      if (s > bs) { bs = s; best = k; }
    });
    return best || (e.kind === 'drug' || e.tags.length < 3 ? e.keys[0] || '' : '');
  }
  function wordCard(e, t) {   // of a drug's cards, the one with the question's other words ("antiemetic for chemotherapy")
    var ws = restWords(t, e), best = '', bs = 0;
    if (!ws.length) return '';
    e.keys.forEach(function (k) {
      if (!CARD[k]) return;
      var tt = toks(CARD[k].c.t), tx = toks(CARD[k].c.x), s = 0;
      ws.forEach(function (w) { if (tt.some(function (x) { return wordEq(w, x); })) s += 2; else if (tx.some(function (x) { return wordEq(w, x); })) s++; });
      if (s > bs) { bs = s; best = k; }
    });
    return best;
  }
  function define(e) {
    var lid = e.lid[0], l = LEC[lid], whole = l && e.keys.length >= l.cards.filter(function (c) { return !c.q; }).length * .8, say, html;
    remember({ ents: [e], intent: 'define', cat: null });
    C.setLastHit({ lid: lid, key: whole ? '' : e.keys[0] });
    if ((e.kind === 'topic' || whole) && l && l.sum && l.sum.length) {
      say = e.sh + ', in short: ' + lecSummary(l, cfg.len);
      html = C.ansCard(e.n, l.t, C.points(lecSummary(l, 'detailed')), link(lid, '', 'Open the lecture'), 'in the lecture');
      ctx.more = function () { var rest = (l.sum || []).slice(cfg.len === 'detailed' ? 3 : 2); if (!rest.length) return false; C.reply(rest.join(' '), null, link(lid, '')); return true; };
    } else {
      var f = factLines(e, cfg.len), own = ownCard(e);
      if (!f.length || own) {
        var k0 = own || e.keys[0], rest = e.keys.filter(function (k) { return k !== k0; });
        cardAnswer(e, k0);
        ctx.more = rest.length ? function () { var k = rest.shift(); if (!k) return false; cardAnswer(e, k); return true; } : null;
        C.setChips((rest.length ? ['Tell me more'] : []).concat(aspectChips(e), ['Quiz me on ' + e.sh]).slice(0, 5));
        return;
      }
      say = e.n + '. ' + f.map(function (x) { return (x[0] === 'Identity' ? '' : x[0] + ': ') + x[1]; }).join('. ') + '.';
      html = '<span class="jx-ans"><span class="jx-ans-h"><b>' + esc(e.n) + '</b>' + (l ? '<small>' + esc(l.t) + '</small>' : '') + '</span><span class="jx-facts">' + f.map(function (x) { return '<span>' + (x[0] === 'Identity' ? '' : '<i>' + esc(x[0]) + '</i>') + esc(x[1]) + '</span>'; }).join('') + '</span>' +
        (e.keys[0] ? '<span class="jx-ans-act">' + link(CARD[e.keys[0]] ? CARD[e.keys[0]].l.id : lid, e.keys[0], 'Open the card') + C.arBtn('e:' + e.id) + '</span>' : '') + '</span>';
      ctx.more = function () { var all = factLines(e, 'detailed').slice(f.length); if (!all.length) { cardAnswer(e, e.keys[0]); return true; } C.reply(all.map(function (x) { return x[0] + ': ' + x[1]; }).join('. ') + '.'); return true; };
    }
    C.replyHtml(html, say);
    C.setChips((e.ez ? ['Simpler'] : []).concat(aspectChips(e).slice(0, 3), ['Quiz me on ' + e.sh]).slice(0, 5));
  }
  JX.define = define;
  var askW = [];   // the question's words besides the topic's name ("pregnancy" in "is misoprostol safe in pregnancy")
  function cardAnswer(e, key, why) {
    var cd = CARD[key];
    if (!cd) { C.reply(P('unknown')); return; }
    var on = (CARD_ENT[key] || []).filter(function (id) { return ENT[id] && ENT[id].kind !== 'topic'; });
    var whole = e && (e.kind === 'topic' || (on.length === 1 && on[0] === e.id) || nrm(cd.c.t).indexOf(nrm(e.sh)) >= 0 && findEnts(cd.c.t).length === 1);   // a card about this one thing alone: all of it
    var x = whole ? cd.c.x : focusText(cd.c.x, e), n = lenWords(), text = excerpt(x, n), extra = '';
    var low = x.toLowerCase();
    if (cfg.len !== 'short' && cd.c.trap && cd.c.trap[0] && low.indexOf(cd.c.trap[0].toLowerCase().slice(0, 30)) < 0) extra = ' Exam trap: ' + cd.c.trap[0];
    else if (cfg.len !== 'short' && cd.c.hook && cd.c.hook[0] && low.indexOf(cd.c.hook[0].toLowerCase().slice(0, 30)) < 0) extra = ' Memory hook: ' + cd.c.hook[0];
    C.setLastHit({ lid: cd.l.id, key: key });
    var pts = C.askedFirst(C.points(x), askW), ttl = why ? why.replace(/[:\s]+$/, '') : cd.c.t.replace(/[:?\s]+$/, '');
    if (extra) pts.splice(Math.max(0, Math.min(pts.length, C.ptsMax() - 1)), 0, [/trap/.test(extra) ? 'Exam trap' : 'Memory hook', extra.replace(/^ (Exam trap|Memory hook): /, '')]);
    C.replyHtml(C.ansCard(ttl, cd.l.t, pts, link(cd.l.id, key, 'Open the card')), C.ansSay(ttl, pts));
  }
  JX.cardAnswer = cardAnswer;
  function aspectRe(a) { return (ASPECT.filter(function (x) { return x[0] === a; })[0] || [0, /$^/])[1]; }
  function aspectCards(e, a) {   // the cards on one part of a topic ("treatment"), the best one first
    var aRe = aspectRe(a), rank = function (c) { var tt = c.c.t.toLowerCase(); return (aRe.test(tt) || tt.indexOf(ASPECT_NAME[a]) >= 0 ? 4 : 0) + ((c.c.cat || [])[0] === a ? 2 : 0) + (tt.indexOf(e.sh.toLowerCase()) >= 0 ? 1 : 0) - ((c.c.cat || []).length > 2 ? 0.5 : 0); };
    return e.keys.map(function (k) { return CARD[k]; }).filter(function (c) { return c && (c.c.cat || []).indexOf(a) >= 0; }).sort(function (x, y) { return rank(y) - rank(x); });
  }
  JX.aspectCards = aspectCards;
  function elsewhere(e, a) {   // a card on this part (treatment …) anywhere that names e in its own words
    var aRe = aspectRe(a), nm = [e.sh, e.n].concat(e.al || []).map(nrm).filter(function (n, i, l) { return n.length > 3 && l.indexOf(n) === i; }), hit = null;
    if (!nm.length || e.kind === 'topic') return null;
    K.lec.forEach(function (l) { l.cards.forEach(function (c) {
      if (hit || !(c.cat || []).some(function (x) { return x === a; }) && !aRe.test(c.t.toLowerCase())) return;
      if (/[?:]\s*$/.test(c.t)) return;   // a quiz card
      var tx = ' ' + nrm(c.x) + ' '; if (nm.some(function (n) { return tx.indexOf(' ' + n + ' ') >= 0; })) hit = c.k;
    }); });
    return hit;
  }
  JX.elsewhere = elsewhere;
  function aspect(e, a, t) {
    remember({ ents: [e], intent: 'aspect', cat: a });
    var wk = e.kind === 'drug' && t ? wordCard(e, t) : '';
    if (wk) { cardAnswer(e, wk); C.setChips(['Quiz me on ' + e.sh]); return; }
    var cards = aspectCards(e, a), aRe = aspectRe(a);
    if (a === 'definition') { define(e); return; }
    if (cards.length && e.kind !== 'topic' && e.keys.length && cards[0].c.k !== e.keys[0] && (e.keys.indexOf(cards[0].c.k) < 0 || e.kind === 'condition' && (function (o) { return o.length && o.indexOf(e) < 0; })(findEnts(cards[0].c.t.toLowerCase())))) { var oc = ownCard(e); if (oc) { cardAnswer(e, oc); C.setChips(aspectChips(e)); return; } }   // "what does Barrett's look like": its own card, not the oesophagitis one
    var tags = [];
    (ASPECT_TAGS[a] || []).forEach(function (p) { tagsOf(e, p).forEach(function (v) { tags.push(PRED[p] ? PRED[p](v) : v); }); });
    if (cards.length) {
      var c0 = cards[0];
      var sameT = c0.c.t.toLowerCase().indexOf(ASPECT_NAME[a]) >= 0 || aRe.test(c0.c.t.toLowerCase());
      cardAnswer(e, c0.c.k, (e.sh.toLowerCase().indexOf(ASPECT_NAME[a]) === 0 ? cap(e.sh) : cap(ASPECT_NAME[a]) + ' of ' + e.sh) + (sameT ? '' : ' (' + c0.c.t.replace(/[:?\s]+$/, '') + ')') + ': ');
      ctx.list = cards.slice(1).map(function (c) { return c.c.k; });
      ctx.more = ctx.list.length ? function () { var k = ctx.list.shift(); if (!k) return false; cardAnswer(e, k); return true; } : null;
      C.setChips((ctx.list.length ? ['Tell me more'] : []).concat(aspectChips(e).filter(function (x) { return x.toLowerCase().indexOf(ASPECT_NAME[a]) !== 0; })).slice(0, 4));
      return;
    }
    if (tags.length) {
      C.reply(cap(ASPECT_NAME[a]) + ' of ' + e.sh + ', from your lectures: ' + tags.join(', ') + '.', null, e.keys[0] ? link(CARD[e.keys[0]].l.id, e.keys[0], 'Open the card') : '');
      C.setChips(aspectChips(e));
      return;
    }
    var hv = aspectChips(e).map(function (x) { return x.split(' of ')[0].toLowerCase(); });
    if (e.kind === 'drug' && e.keys[0]) { cardAnswer(e, ownCard(e)); return; }
    var el = elsewhere(e, a);   // before saying "not in your lectures": another lecture's card may have it ("Shigella: ciprofloxacin" is in pharmacology)
    if (el) { cardAnswer(e, el, cap(ASPECT_NAME[a]) + ' of ' + e.sh + ' (' + CARD[el].c.t.replace(/[:?\s]+$/, '') + ')'); C.setChips(aspectChips(e)); return; }
    C.reply('Your lectures don\'t cover the ' + ASPECT_NAME[a] + ' of ' + e.sh + ', so I won\'t guess.' + (hv.length ? ' They do cover its ' + hv.join(', ') + '.' : ''), null, e.keys[0] ? link(CARD[e.keys[0]].l.id, e.keys[0], 'Open the card') : '');
    C.setChips(aspectChips(e));
  }
  JX.aspect = aspect;
  var CMP = ['gram', 'shape', 'motile', 'air', 'medium', 'lactose', 'h2s', 'urease', 'oxidase', 'catalase', 'indole', 'sorbitol', 'genome', 'enveloped', 'bilirubin', 'urine', 'alp', 'stool', 'causes', 'toxin', 'invasive', 'dose', 'spread', 'who', 'test', 'drug', 'vaccine'];
  var CMPN = { gram: 'Gram', shape: 'Shape', motile: 'Motility', air: 'Air', medium: 'Medium', lactose: 'Lactose', h2s: 'H₂S', urease: 'Urease', oxidase: 'Oxidase', catalase: 'Catalase', indole: 'Indole',
    sorbitol: 'Sorbitol', genome: 'Genome', enveloped: 'Envelope', bilirubin: 'Bilirubin', urine: 'Urine', alp: 'ALP', stool: 'Stool', causes: 'Causes', toxin: 'Toxin', invasive: 'Invasion', dose: 'Dose',
    spread: 'Spread', who: 'Who', test: 'Tests', drug: 'Drugs', vaccine: 'Vaccine' };
  function compare(a, b) {
    remember({ ents: [a, b], intent: 'compare' });
    var rows = [], same = [], diff = [];
    CMP.forEach(function (p) {
      var x = tagsOf(a, p), y = tagsOf(b, p);
      if (!x.length && !y.length) return;
      var fx = function (v) { return v.map(function (z) { return PRED[p] ? PRED[p](z) : z; }).join(', ') || '—'; };
      var both = x.filter(function (v) { return y.indexOf(v) >= 0; });
      rows.push([CMPN[p], fx(x), fx(y)]);
      if (x.length && y.length && both.length === x.length && both.length === y.length) same.push(fx(x));
      else if (x.length && y.length && ['gram', 'motile', 'air', 'lactose', 'h2s', 'urease', 'oxidase', 'catalase', 'bilirubin', 'invasive', 'genome', 'vaccine'].indexOf(p) >= 0) diff.push(CMPN[p] + ': ' + a.sh + ' ' + fx(x) + ', ' + b.sh + ' ' + fx(y));
    });
    if (rows.length < 2) {   // a topic, not an organism: put the two summaries side by side
      var la = LEC[a.lid[0]], lb = LEC[b.lid[0]], w1 = function (e) { return nrm(e.sh).split(' ')[0]; };
      var vs = a.keys.filter(function (k) { var tt = CARD[k] ? nrm(CARD[k].c.t) : ''; return b.keys.indexOf(k) >= 0 && /\b(versus|vs)\b/.test(tt) && tt.indexOf(w1(a)) >= 0 && tt.indexOf(w1(b)) >= 0; })[0];
      if (vs) { cardAnswer(null, vs, cap(a.sh) + ' versus ' + b.sh); C.setChips(['Quiz me on ' + a.sh, 'Quiz me on ' + b.sh]); return; }
      var ka = ownCard(a), kb = ownCard(b);
      if (ka && kb && ka !== kb) {
        var pa = C.points(focusText(CARD[ka].c.x, a)), pb = C.points(focusText(CARD[kb].c.x, b));
        C.replyHtml(C.ansCard(cap(a.sh), CARD[ka].l.t, pa, link(CARD[ka].l.id, ka, 'Open the card')) + C.ansCard(cap(b.sh), CARD[kb].l.t, pb, link(CARD[kb].l.id, kb, 'Open the card')), C.ansSay(cap(a.sh), pa.slice(0, 2)) + ' ' + C.ansSay(cap(b.sh), pb.slice(0, 2)));
        C.setChips(['Quiz me on ' + a.sh, 'Quiz me on ' + b.sh]); return;
      }
      if (la && lb && la !== lb) { C.reply(a.sh + ': ' + lecSummary(la, 'short') + ' ' + b.sh + ': ' + lecSummary(lb, 'short')); return; }
      C.reply(P('unknown') + ' I can\'t compare those two from your lectures.'); return;
    }
    var trap = null;   // an exam trap that names both, if the lectures have one
    K.lec.forEach(function (l) { l.cards.forEach(function (c) { (c.trap || []).forEach(function (t) { var lt = t.toLowerCase(); if (!trap && lt.indexOf(a.sh.toLowerCase().split(' ')[0]) >= 0 && lt.indexOf(b.sh.toLowerCase().split(' ')[0]) >= 0) trap = { t: t, l: l, k: c.k }; }); }); });
    var html = '<b>' + esc(a.sh) + ' vs ' + esc(b.sh) + '</b><table class="jx-cmp"><tr><th></th><th>' + esc(a.sh) + '</th><th>' + esc(b.sh) + '</th></tr>' +
      rows.map(function (r) { return '<tr' + (r[1] === r[2] ? ' class="same"' : '') + '><th>' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td></tr>'; }).join('') + '</table>' +
      (trap ? '<span class="jx-trap"><i>Exam trap</i>' + esc(trap.t) + '</span>' + link(trap.l.id, trap.k, 'Open the card') : '');
    var say = (same.length ? 'Both: ' + same.slice(0, 4).join('; ') + '. ' : '') + (diff.length ? 'The differences: ' + diff.slice(0, 4).join('. ') + '.' : 'They differ mostly in what they cause.') + (trap ? ' Exam trap: ' + trap.t : '');
    C.replyHtml(html, say);
    C.setChips(['Quiz me on ' + a.sh, 'Quiz me on ' + b.sh]);
  }
  JX.compare = compare;

  /* "which organisms are urease positive", "what causes bloody diarrhoea", "child with watery diarrhoea and dehydration" */
  var POLAR = { gram: ['gram'], motile: ['motile', 'motility', 'moving', 'nonmotile'], urease: ['urease'], oxidase: ['oxidase'], catalase: ['catalase'], indole: ['indole'], citrate: ['citrate'],
    h2s: ['h2s', 'sulphide', 'sulfide'], lactose: ['lactose'], sorbitol: ['sorbitol'], invasive: ['invasive', 'invade', 'invades', 'invasion'], vaccine: ['vaccine', 'vaccines'], spores: ['spore', 'spores'],
    enveloped: ['enveloped', 'envelope'], opportunistic: ['opportunistic'] };
  var POS = { gram: 'positive', motile: 'yes', urease: 'positive', oxidase: 'positive', catalase: 'positive', indole: 'positive', citrate: 'positive', h2s: 'positive', lactose: 'fermenter',
    sorbitol: 'fermenter', invasive: 'yes', vaccine: 'yes', spores: 'yes', enveloped: 'yes', opportunistic: 'yes' };
  var NEG = { gram: 'negative', motile: 'no', urease: 'negative', oxidase: 'negative', catalase: 'negative', indole: 'negative', citrate: 'negative', h2s: 'negative', lactose: 'non-fermenter',
    sorbitol: 'non-fermenter', invasive: 'no', vaccine: 'no', spores: 'no', enveloped: 'no', opportunistic: 'no' };
  var SYN = { blood: 'bloody', bleeding: 'bloody', haemorrhagic: 'bloody', kids: 'children', kid: 'children', child: 'children', infant: 'children', infants: 'children', baby: 'children', babies: 'children', toddler: 'children',
    newborn: 'newborns', neonate: 'newborns', neonatal: 'newborns', hiv: 'hiv', aids: 'immunocompromised', immunosuppressed: 'immunocompromised', transplant: 'immunocompromised',
    travel: 'travellers', traveller: 'travellers', abroad: 'travellers', holiday: 'travellers', slime: 'mucus', mucous: 'mucus', mucoid: 'mucus', pale: 'clay', clay: 'clay', yellow: 'jaundice',
    ricewater: 'rice', fatty: 'greasy', oily: 'greasy', steatorrhoea: 'steatorrhoea', hus: 'hus', gbs: 'guillain', paralysis: 'guillain', weakness: 'guillain', antibiotics: 'antibiotic', hospital: 'antibiotic',
    swimming: 'water', pool: 'water', camping: 'water', stream: 'water', well: 'water', ulcers: 'ulcer', dyspepsia: 'ulcer', epigastric: 'ulcer', heartburn: 'gastritis', chicken: 'poultry', eggs: 'eggs', egg: 'eggs',
    milk: 'milk', burger: 'meat', beef: 'meat', seafood: 'shellfish', oysters: 'shellfish', shrimp: 'shellfish', tenesmus: 'tenesmus', straining: 'tenesmus', liver: 'liver', bloating: 'bloating', bloated: 'bloating', flatulence: 'bloating' };
  function qset(t) { var o = {}; toks(t).forEach(function (w) { o[w] = 1; o[stem(w)] = 1; if (SYN[w]) o[SYN[w]] = 1; }); return o; }
  function tagHits(t) {   // the tags a question asks about
    var q = qset(t), neg = /\b(non|not|negative|no|without|doesnt|dont|lacks?|nonmotile)\b|\bnon ?(motile|lactose|invasive)/.test(nrm(t)), out = {};
    for (var p in POLAR) if (POLAR[p].some(function (w) { return q[w]; })) {
      var v = /nonmotile|non motile/.test(nrm(t)) ? 'no' : neg ? NEG[p] : POS[p];
      if (p === 'gram' && q.positive) v = 'positive'; else if (p === 'gram' && q.negative) v = 'negative';
      out[p + ':' + v] = 1;
    }
    K.ent.forEach(function (e) {
      e.tags.forEach(function (tag) {
        var p = tag.split(':')[0], v = tag.split(':')[1];
        if (POLAR[p] || out[tag]) return;
        var vw = toks(v).filter(function (w) { return w.length > 2 && ['and', 'the', 'test', 'stool'].indexOf(w) < 0 || /^\d/.test(w); });
        if (!vw.length) return;
        if (vw.every(function (w) { return q[w] || q[stem(w)]; })) out[tag] = 1;
      });
    });
    if (q.rice) out['stool:rice-water'] = 1;
    if (q.clay) { out['stool:clay-coloured'] = 1; }
    if (q.jaundice) { delete out['stool:watery']; }
    var keys = Object.keys(out), vws = {};
    keys.forEach(function (k) { vws[k] = toks(k.split(':')[1]); });
    keys.forEach(function (a) {   // the longest phrase wins: "small intestine" is not also a "small" dose, "undercooked meat" not also "meat"
      if (keys.some(function (b) { return b !== a && vws[b].length > vws[a].length && vws[a].every(function (w) { return vws[b].indexOf(w) >= 0; }); })) delete out[a];
    });
    return Object.keys(out);
  }
  JX.tagHits = tagHits;
  function kindFilter(t) {
    var n = nrm(t);
    if (/\b(bacteria|bacterium|bacterial|bugs?)\b/.test(n)) return ['bacterium'];
    if (/\b(worms?|helminths?|nematodes?|cestodes?|tapeworms?|roundworms?)\b/.test(n)) return ['helminth'];
    if (/\b(protozoa|protozoan)\b/.test(n)) return ['protozoan'];
    if (/\b(parasites?|parasitic)\b/.test(n)) return ['protozoan', 'helminth'];
    if (/\b(virus|viruses|viral)\b/.test(n)) return ['virus'];
    if (/\b(jaundice)\b/.test(n) && !/\bcause/.test(n)) return ['condition'];
    return ['bacterium', 'virus', 'protozoan', 'helminth', 'condition'];
  }
  function listQ(t, tags) {
    var kinds = kindFilter(t), pool = K.ent.filter(function (e) { return kinds.indexOf(e.kind) >= 0 && !(e.id === 'e-coli' && t.indexOf('e coli') < 0 && tags.some(function (g) { return /^(causes|stool|toxin)/.test(g); })); });
    var all = pool.filter(function (e) { return tags.every(function (g) { return e.tags.indexOf(g) >= 0; }); });
    var label = tags.map(tagText).join(' and ');
    remember({ intent: 'list', ents: all.slice(0, 6) });
    if (all.length > 5 && toks(t).length > 5 && JX.studyKnown && JX.studyKnown(t)) return;   // "which germ causes diarrhoea after antibiotics": ten names answer only half of it, a card says which
    if (all.length) {
      var names = all.map(function (e) { return e.sh; }), lids = {};
      all.forEach(function (e) { e.lid.forEach(function (l) { lids[l] = 1; }); });
      C.replyHtml('<b>' + esc(cap(label)) + '</b>, in your lectures: ' + names.map(function (n, i) { return '<button type="button" class="jv-link" data-jxsay="what is ' + esc(all[i].sh) + '">' + esc(n) + '</button>'; }).join(' '),
        cap(label) + ', in your lectures: ' + names.join(', ') + '.');
      C.setChips(all.slice(0, 2).length === 2 ? ['Compare ' + all[0].sh + ' and ' + all[1].sh, 'Quiz me on ' + all[0].sh] : ['What is ' + all[0].sh]);
      return true;
    }
    var some = pool.map(function (e) { return { e: e, n: tags.filter(function (g) { return e.tags.indexOf(g) >= 0; }).length }; }).filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; });
    if (some.length) { C.reply('Nothing in your lectures has all of that (' + label + '). Closest: ' + some.slice(0, 4).map(function (x) { return x.e.sh; }).join(', ') + '.'); return true; }
    return false;
  }
  var CLIN = /\b(patient|child|kid|boy|girl|man|woman|lady|baby|infant|toddler|newborn|student|traveller|year old|years old|yo|presents?|presenting|complains?|differential|ddx|history of|came in|comes in|has had|with)\b/;
  function clinicalQ(t) {   // findings in, the lecture organisms that fit, best first, with what fits
    var tags = tagHits(t).filter(function (g) { return /^(stool|causes|who|spread|urine|bilirubin|alp|site|dose)/.test(g); });
    if (tags.length < 2) return false;
    var sc = K.ent.filter(function (e) { return e.kind !== 'topic' && e.id !== 'e-coli'; }).map(function (e) {
      var m = tags.filter(function (g) { return e.tags.indexOf(g) >= 0; });
      return { e: e, m: m, s: m.length + (m.some(function (g) { return /^stool:bloody/.test(g); }) ? .5 : 0) };
    }).filter(function (x) { return x.m.length >= Math.min(2, tags.length); }).sort(function (a, b) { return b.s - a.s; }).slice(0, 5);
    if (!sc.length) return false;
    remember({ intent: 'list', ents: sc.map(function (x) { return x.e; }) });
    C.replyHtml('<b>Fits these findings</b> (' + esc(tags.map(tagText).join(', ')) + '), from your lectures:<ol class="jx-ddx">' + sc.map(function (x) {
      return '<li><button type="button" class="jv-link" data-jxsay="what is ' + esc(x.e.sh) + '">' + esc(x.e.sh) + '</button> <small>' + esc(x.m.map(tagText).join(', ')) + '</small></li>'; }).join('') + '</ol>' +
      '<small class="jx-note">A study aid built from your lectures, not medical advice.</small>',
      'From your lectures, these fit best: ' + sc.map(function (x) { return x.e.sh; }).join(', ') + '. ' + sc[0].e.sh + ' matches ' + sc[0].m.map(tagText).join(', ') + '.');
    C.setChips(['Compare ' + sc[0].e.sh + ' and ' + (sc[1] ? sc[1].e.sh : sc[0].e.sh), 'Start a clinical case']);
    return true;
  }
  function entQuiz(e) {   // a quiz on one organism: the Q bank questions linked to its cards
    C.needExam(function (ok) {
      if (!ok) { C.reply('I couldn\'t open the question bank.'); return; }
      var pool = [];
      (window.QALL || window.EXAM || []).forEach(function (s) { (s.qs || []).forEach(function (q, i) { if (q.lk && e.keys.indexOf(q.lk[1]) >= 0) pool.push({ q: q, sid: s.id, qi: i }); }); });
      if (pool.length < 3) (window.QALL || window.EXAM || []).forEach(function (s) { (s.qs || []).forEach(function (q, i) { if (q.lk && e.lid.indexOf(q.lk[0]) >= 0 && (q.q + ' ' + q.o.join(' ')).toLowerCase().indexOf(e.sh.toLowerCase().split(' ')[0]) >= 0 && !pool.some(function (x) { return x.q === q; })) pool.push({ q: q, sid: s.id, qi: i }); }); });
      if (!pool.length) { C.reply('There are no Q bank questions on ' + e.sh + ' yet. Try: recall ' + e.sh + '.'); return; }
      C.startQuizPool(pool, e.sh);
    });
  }
  JX.entQuiz = entQuiz;

  /* ---------- preferences and memory commands ---------- */
  var PERS = { professional: 'professional', formal: 'professional', friendly: 'friendly', nice: 'friendly', kind: 'friendly', warm: 'friendly', strict: 'strict', tough: 'strict', harsh: 'strict', serious: 'strict', sarcastic: 'sarcastic', funny: 'sarcastic', sassy: 'sarcastic', cheeky: 'sarcastic' };
  function prefs(t, raw) {
    var m;
    if ((m = raw.match(/^(?:hey |ok |okay )?(?:(?:jarvis|zeno)[, ]*)?(?:please )?call me ([a-z][a-z' -]{0,24})$/i))) { mem.name = m[1].trim().replace(/\b\w/g, function (c) { return c.toUpperCase(); }); JX.saveMem(); C.reply('Okay, ' + mem.name + '.'); return true; }
    if (/^(dont call me|stop calling me|forget my name)/.test(t)) { mem.name = ''; JX.saveMem(); C.reply('Okay, I\'ll use your profile name.'); return true; }
    if ((m = t.match(/\b(?:be|sound|act|switch to|use|personality|go) (?:more |a bit |a little )?(professional|formal|friendly|nice|kind|warm|strict|tough|harsh|serious|sarcastic|funny|sassy|cheeky)\b/))) {
      cfg.pers = PERS[m[1]]; JX.saveCfg(); C.reply({ professional: 'Professional mode. Understood.', friendly: 'Friendly it is!', strict: 'Strict mode. No excuses from now on.', sarcastic: 'Sarcastic mode. Oh, this will be fun.' }[cfg.pers]); return true;
    }
    if (/\b(shorter|short|brief|briefer|less) (answers?|replies)\b|\b(be brief|keep it short|too long)\b/.test(t)) { cfg.len = 'short'; JX.saveCfg(); C.reply('Short answers from now on.'); return true; }
    if (/\b(longer|more detailed|detailed|more detail|full) (answers?|replies)\b|\b(more detail|go deeper|in detail)$/.test(t)) { cfg.len = 'detailed'; JX.saveCfg(); C.reply('Detailed answers from now on.'); return true; }
    if (/\b(normal|medium) (answers?|length)\b/.test(t)) { cfg.len = 'normal'; JX.saveCfg(); C.reply('Normal length.'); return true; }
    if (/\b(speak|talk|read) (faster|quicker|more quickly)\b|^faster$/.test(t)) { cfg.rate = Math.min(1.45, +(cfg.rate + .12).toFixed(2)); JX.saveCfg(); C.reply('Faster.'); return true; }
    if (/\b(speak|talk|read) (slower|more slowly)\b|^slower$|^(?:please |can you |could you |zeno )*slow (?:it |your voice )?down(?: please| a bit| a little)*$/.test(t)) { cfg.rate = Math.max(.75, +(cfg.rate - .12).toFixed(2)); JX.saveCfg(); C.reply('Slower.'); return true; }
    if (/^(mute|be quiet|stop talking|dont talk|dont say anything|silent mode|no voice|turn (off|of) (the )?voice|voice off)\b/.test(t)) { C.setSpeaker(false); if (cfg.spotVoice) { cfg.spotVoice = false; JX.saveCfg(); } C.reply('Okay, quiet. I\'ll only talk when you tap the speaker.'); return true; }
    if (/^((turn|switch|put) (on )?(the )?speaker( mode)?( on)?|speaker( mode)? on|(always )?read (everything|it all) (out loud|aloud)|(unmute|turn on (the )?voice|voice on|speak again|talk out loud)\b.*)$/.test(t)) { C.setSpeaker(true); C.reply('Speaker mode on. I\'ll read everything out loud, cases too.'); return true; }
    if (/^((turn|switch) (off )?(the )?speaker( mode)?( off)?|speaker( mode)? off|stop reading everything)$/.test(t)) { C.setSpeaker(false); C.reply('Speaker mode off. I\'ll only talk when you tap the speaker.'); return true; }
    if (/^(turn off|stop|no more|disable) (the )?(tips|suggestions|notifications|reminders)\b|^(no tips|tips off)$/.test(t)) { cfg.tips = false; JX.saveCfg(); C.reply('No more tips from me. Turn them on again in my settings.'); return true; }
    if (/^(turn on|enable) (the )?(tips|suggestions)\b|^tips on$/.test(t)) { cfg.tips = true; JX.saveCfg(); C.reply('Tips are on.'); return true; }
    if (/^(settings|your settings|jarvis settings|open (your |jarvis )?settings|customi[sz]e( you)?|change (your )?(look|personality|voice))$/.test(t)) { if (JX.settings) JX.settings(); return true; }
    if ((m = raw.match(/^(?:(?:hey )?(?:jarvis|zeno)[, ]*)?(?:please )?remember (?:that )?(.{3,160})$/i))) {
      var note = m[1].trim().replace(/[.!]+$/, '');
      mem.notes.push({ t: note, at: Date.now() }); if (mem.notes.length > 40) mem.notes.shift(); JX.saveMem();
      C.reply('Got it. I\'ll remember that ' + note.replace(/\bmy\b/gi, 'your').replace(/\bI am\b/gi, 'you are').replace(/\bI\b/g, 'you') + '.'); return true;
    }
    if (/^(what do you (remember|know about me)|what did i tell you|my notes|your notes|what have i told you)/.test(t)) {
      if (!mem.notes.length) { C.reply('You haven\'t asked me to remember anything yet. Say: remember that my exam is on Monday.'); return true; }
      C.replyHtml('<b>You told me</b><ul class="jx-notes">' + mem.notes.map(function (n) { return '<li>' + esc(n.t) + '</li>'; }).join('') + '</ul>', 'You told me: ' + mem.notes.map(function (n) { return n.t; }).join('. ') + '.'); return true;
    }
    if (/^forget (everything|all|it all)$/.test(t)) {
      askBack('Forget everything you told me, and the conversation? Your study progress stays.', ['Yes, forget it all', 'No, keep it'], function (i) {
        if (i === 0) { mem.notes = []; mem.name = ''; mem.resume = null; JX.saveMem(); ctx.ents = []; ctx.intent = null; C.reply('Done. Fresh start.'); } else C.reply('Kept.');
      });
      return true;
    }
    if ((m = t.match(/^forget (?:that |about )?(.+)$/)) && mem.notes.length) {
      var q = m[1], i = -1;
      mem.notes.forEach(function (n, j) { if (C.scoreText(C.words(q), n.t) >= .5) i = j; });
      if (i < 0 && /^(that|it|the last (one|thing))$/.test(q)) i = mem.notes.length - 1;
      if (i >= 0) { var gone = mem.notes.splice(i, 1)[0]; JX.saveMem(); C.reply('Forgotten: ' + gone.t + '.'); return true; }
    }
    return false;
  }

  /* ---------- the dispatcher: jarvis.js asks here first ---------- */
  var DEFINE = /^(?:so |and |but |ok |okay )?(?:what(?:s| is| are)|who(?:s| is)|tell me (?:about|more about)|explain|describe|define|teach me about|info on|information (?:on|about)|i want to know about|remind me (?:about|what)|give me (?:a )?(?:summary|overview) of|summari[sz]e)\s+(?:an? |the )?(.+?)\??$/;
  JX.pending = function () { return !!pending; };
  JX.cancelPending = function () { pending = null; };   // a new chat: a question I asked in the old one is dropped
  JX.understand = function (t) {   // what the student wants, in a few words (shown while thinking); it decides nothing
    var ents = K ? findEnts(t) : [], a = aspectOf(t), nm = ents.slice(0, 2).map(function (e) { return e.sh; }), m;
    if (/^(stop|cancel|quiet|shut up|enough|never ?mind)\b/.test(t)) return '';
    if (/^(hi|hello|hey|yo|thanks|thank you|cheers|ok|okay|cool|nice|great)\b/.test(t) && t.split(' ').length <= 4) return '';
    if (C.REOPEN && C.REOPEN.test(t.replace(/\bplease\b/g, ' ').replace(/\s+/g, ' ').trim())) return 'Open again';   // "open it again", "reopen that"
    if ((m = t.match(/^(?:open|go to|take me to|launch|show me)\s+(?:the\s+)?(.+)$/))) {
      var p = m[1], rnd = /\b(random|any|surprise)\b|^(a|an|some) /.test(p), n = p.match(/\b(?:lecture|lec|number|no)\s*(\d{1,2})\b/);
      var s = C.findSubject(p.replace(/\b(a|an|any|some|random|the|my|lectures?|lessons?|number|no|\d+)\b/g, ' ').replace(/\s+/g, ' ').trim());
      if (/\bcard\b/.test(p) && nm.length) return 'Open a card · ' + nm[0];
      if (rnd || n || /\blectures?\b/.test(p)) return 'Open a lecture' + (s ? ' · ' + s.name : '') + (n ? ' · number ' + n[1] : rnd ? ' · random pick' : '');
      var l = C.findLecture(p); if (l) return 'Open a lecture · ' + l.title;
      if (s) return 'Open a subject · ' + s.name;
      if (/^(home|study|exams?|q ?bank|question bank|ospe|shop|profile|updates|reminders?|dashboard|settings|jarvis)\b/.test(p)) return 'Open · ' + p;
      return 'Open · find "' + p + '"';
    }
    if (/\b(compare|comparison|versus|vs|difference|differences|differ|distinguish|tell apart)\b/.test(t)) return 'Compare' + (nm.length ? ' · ' + nm.join(' vs ') : '');
    if (/^(quiz|test|drill|ask)( me)?\b|\bmcqs?\b/.test(t)) return 'Quiz' + (nm.length ? ' · ' + nm[0] : '');
    if (/\b(examine me|examiner|osce|station|skill ?lab|viva)\b/.test(t)) return 'Examiner station';
    if (/\b(clinical case|a case|patient case)\b/.test(t)) return 'Clinical case';
    if (/^(teach|tutor)( me)?\b|walk me through/.test(t)) return 'Teach me' + (nm.length ? ' · ' + nm[0] : '');
    if (/what should i (study|do|read)|what next|whats next|study plan|plan my|recommend/.test(t)) return 'Study plan';
    if (/dashboard|my progress|how am i doing|my stats|weak (topics|spots|points)|my mistakes/.test(t)) return 'Your progress';
    if (/\b(recall|revise|revision|flashcards?)\b/.test(t)) return 'Recall';
    if (/\bfocus\b|pomodoro/.test(t)) return 'Focus session';
    if (/emergency|cram|exam (is )?(tomorrow|today)/.test(t)) return 'Exam emergency';
    if (/lecture mode|read (it|this|the lecture|me the lecture)( to me)?$/.test(t)) return 'Lecture mode';
    if (/settings|personality|your voice|change your (look|name)/.test(t)) return 'ZENO settings';
    if (/^(continue|resume|where was i)/.test(t)) return 'Continue where you left off';
    if (/^(which|what|list|name|give me)\b.*\b(organisms?|bacteria|bugs?|parasites?|protozoa|viruses|pathogens)\b|^(what|which) (causes?|cause|gives?|leads? to)\b/.test(t) && ents.length !== 1) return 'Which organisms fit · from your lectures';
    if (!ents.length && a && a !== 'definition' && ctx.ents.length === 1 && Date.now() - ctx.t < 15 * 60e3 && (/\b(it|its|they|them|their|this|that)\b/.test(t) || /^(and |so |then |what about |how about )?(the )?[\w-]+( [\w-]+){0,2}\??$/.test(t)))
      return 'Follow-up · ' + ctx.ents[0].sh + ' · ' + ASPECT_NAME[a];   // "and the lab diagnosis?" stays on the last topic
    if (ents.length) return 'Question · ' + nm.join(' and ') + (a && a !== 'definition' ? ' · ' + ASPECT_NAME[a] : '');
    if (CLIN.test(t)) return 'Symptoms → which organism';
    if (/^(what|which|how|why|who|where|when|define|describe|tell me|explain|list|name|is|are|does|do|can)\b/.test(t)) return 'Question · searching your lectures';
    return 'Searching your lectures';
  };
  JX.think = function (t, raw) {
    askW = [];
    fresh();
    if (pending) return resolvePending(t);
    if (JX.modeThink && JX.modeThink(t, raw)) return true;   // jx-modes.js: the open mode (Tutor, Recall, Focus...) gets first say
    if (prefs(t, raw)) return true;
    if (JX.mindThink && JX.mindThink(t, raw)) return true;   // jx-mind.js: dashboard, plan, mistakes, progress
    if (JX.startThink && JX.startThink(t, raw)) return true;   // jx-modes.js / jx-clinic.js: starting a mode
    if (/^(thanks|thank you|cheers|ta)\b/.test(t) && t.split(' ').length <= 4) { C.reply(P('thanks')); return true; }
    if (/^(hi|hello|hey|good (morning|afternoon|evening)|yo|hiya)\b/.test(t) && t.split(' ').length <= 4) { C.reply(P('hello')); return true; }
    if (!K) {   // the knowledge isn't loaded yet: load it, then think again
      if (/^(open|go|quiz|test|read|next|previous|back|stop|help|continue|what time|whats the time|what day)/.test(t)) return false;
      know(function (ok) { if (ok) { if (!JX.think(t, raw)) C.think0(t, raw); } else C.think0(t, raw); });
      return true;
    }
    return knowThink(t, raw);
  };
  function knowThink(t, raw) {
    var m, ents = findEnts(t), a = aspectOf(t);
    askW = ents.length ? restWords(t, ents[0]).filter(function (w) { return w.length > 3 && !/^(give|given|with|used|when|work|works|should|take|safe)$/.test(w); }) : [];
    // follow-ups: "it", "they", "what about X", "more"
    if (/^(more|tell me more|go on|and|continue that|keep going|what else|anything else)$/.test(t) && ctx.more) { if (ctx.more() !== false) return true; C.reply('That\'s all your lectures say on it.'); return true; }
    if (!ents.length && ctx.ents.length && /\b(it|its|that|this|they|them|their|those|these|both|one|him|her)\b/.test(t) && /\b(what|how|why|which|who|where|when|quiz|test|compare|tell|explain|treat|diagnos|spread|cause|symptom|look|shape|stain|open|show)/.test(t)) ents = ctx.ents.slice();
    if ((m = t.match(/^(?:and |so )?(?:what|how) about (.+?)\??$/)) && ents.length) {
      var e0 = ents[0];
      if (a && a !== 'definition') { aspect(e0, a); return true; }   // "what about its treatment": the part they named, not the overview again
      if (ctx.intent === 'aspect' && ctx.cat) { aspect(e0, ctx.cat); return true; }
      if (ctx.intent === 'compare' && ctx.ents[0] && ctx.ents[0] !== e0) { compare(ctx.ents[0], e0); return true; }
      define(e0); return true;
    }
    // quiz me on <organism> (a lecture's own name goes to the normal quiz)
    if ((m = t.match(/^(?:quiz|test|drill|ask)(?: me)?(?: some)?(?: questions)?(?: (?:on|about|in|from))?(?: the)?\s*(.+)$/)) && ents.length === 1) {
      if (ents[0].kind === 'topic') return false;   // a lecture's own topic ("quiz me on the pancreas"): the normal quiz, never its summary
      var whole = ents[0].lid.length === 1 && LEC[ents[0].lid[0]] && ents[0].keys.length >= LEC[ents[0].lid[0]].cards.filter(function (c) { return !c.q; }).length * .8;
      if (!whole) { entQuiz(ents[0]); return true; }
      return false;
    }
    if (/^(open|go to|show me|take me to|start|launch|read)\b/.test(t)) {
      if (ents.length && /^(show me|open)\b/.test(t) && /\bcard\b/.test(t) && ents[0].keys[0]) { var cd = CARD[ents[0].keys[0]]; H.openHit(cd.l.id, ents[0].keys[0]); C.reply('Here it is.'); return true; }
      return false;
    }
    // compare
    if (/\b(compare|comparison|versus|vs|difference|differences|differ|distinguish|tell apart|similar|similarities)\b/.test(t)) {
      if (ents.length >= 2) { compare(ents[0], ents[1]); return true; }
      if (ents.length === 1 && ents[0].kind === 'condition' && /\b(between|and|vs|versus)\b/.test(t)) {   // "type A and type B gastritis": two kinds of one disease
        var tk = wordCard(ents[0], t) || ownCard(ents[0]);
        if (tk) { remember({ ents: [ents[0]], intent: 'aspect', cat: null }); cardAnswer(null, tk); C.setChips(['Quiz me on ' + ents[0].sh]); return true; }
      }
      if (ents.length === 1 && ctx.ents[0] && ctx.ents[0] !== ents[0]) { compare(ctx.ents[0], ents[0]); return true; }
      if (JX.studyKnown && JX.studyKnown(t)) return true;   // "meissner vs auerbach"
      if (toks(t).length > 3 && JX.study && JX.study(t)) return true;   // "difference between Meissner's and Auerbach's plexus": a card says it
      if (ents.length < 2 && toks(t).length > 4 && JX.study && JX.study(t, { last: true })) return true;   // two things that aren't topics: the closest cards, not "which two?"
      if (ents.length < 2) { C.reply('Which two? Say: compare Shigella and Salmonella.'); return true; }
    }
    // which / list / what causes X
    var listy = /^(which|what|list|name|give me|show me|tell me)\b.*\b(organisms?|bacteria|bugs?|parasites?|protozoa|viruses|microbes|worms?|helminths?|tapeworms?|ones|pathogens|causes?|cause|grows?|types?|kinds?|ones)\b|^(what|which) (causes?|cause|gives?|leads? to|grows?)\b|^(organisms?|bacteria|parasites?|causes) (of|that|which|causing)\b|\bcaused by what\b/.test(t);
    if (listy && ents.length === 1 && ents[0].kind === 'condition' && /\bcauses?\b|\bcaused by\b/.test(t)) {
      var ck = ents[0].keys.filter(function (k) { return CARD[k] && /\bcauses?\b|\bwhy\b/i.test(CARD[k].c.t); })[0];
      if (ck) { remember({ ents: [ents[0]], intent: 'aspect', cat: null }); cardAnswer(null, ck); C.setChips(aspectChips(ents[0]).concat(['Quiz me on ' + ents[0].sh]).slice(0, 4)); return true; }
    }
    if (listy) {
      var tags = tagHits(t);
      var head = (t.match(/^(?:which|what)(?: (?:type|types|kind|kinds) of)? ([a-z]+)/) || [])[1] || '';   // "which antacid causes constipation": a drug, not an organism
      if (JX.study && tags.length && (!/^(?:organisms?|bacteri\w+|bugs?|germs?|parasites?|protozo\w+|virus\w*|microbes?|worms?|helminths?|tapeworms?|pathogens?|infections?|diseases?|causes?|gives?|leads?|grows?|ones?|condition|jaundice|e)$|^$/.test(head) || !K.ent.some(function (e) { return kindFilter(t).indexOf(e.kind) >= 0 && tags.every(function (g) { return e.tags.indexOf(g) >= 0; }); })) && JX.study(t)) return true;   // "what type of muscle is in the upper esophagus", "which antacid causes diarrhoea": a card, not a list of organisms
      if (tags.length && listQ(t, tags)) return true;
    }
    if (CLIN.test(t) && !ents.length && /^(?:what|which|why|how|when|where|is|are|can|does|do)\b/.test(t) && JX.studyKnown && JX.studyKnown(t)) return true;   // "what do I give a child with diarrhoea first": a card says it; not a patient to diagnose
    if (CLIN.test(t) && /^(?:what|which|how)\b.*\b(?:give|gives|treat|do for|do with)\b/.test(t) && !/\b(?:cause|organism|bacteria|bug)/.test(t) && JX.study && JX.study(t)) return true;   // "what do I give a baby with diarrhoea"
    if (CLIN.test(t) && !ents.length && clinicalQ(t)) return true;
    if (JX.keyPoints && JX.keyPoints(t)) return true;   // jx-find.js: "the most important things in the stomach lecture"
    if (ents.length && findEnts(t).length && JX.studyTopic && JX.studyTopic(t, ents, a)) return true;   // jx-find.js: a question about more than the topic's name: the card that fits it best
    if (ents.length >= 2 && /\band\b/.test(t) && /^(what|tell|explain|describe)/.test(t)) { define(ents[0]); ctx.more = function () { define(ents[1]); return true; }; return true; }
    if (ents.length) {
      if (a && a !== 'definition') { aspect(ents[0], a, t); return true; }
      if (ents[0].kind === 'topic' && ents.length === 1 && restWords(t, ents[0]).length) {   // a part of a lecture ("lymph of the pancreas"): that lecture's own card, not its summary
        var te = ents[0], rw = restWords(t, te).join(' ');
        var inLec = function () { return (C.searchCards(rw, 60) || []).filter(function (x) { return te.lid.indexOf(x.c[0]) >= 0 && CARD[x.c[1]]; })[0]; };
        if (window.SEARCH) { var h0 = inLec(); if (h0) { cardAnswer(te, h0.c[1]); return true; } return false; }
        C.needJs('assets/search.js', function () { return !!window.SEARCH; }, function () { var h1 = window.SEARCH && inLec(); if (h1) cardAnswer(te, h1.c[1]); else C.answerQ(t, raw); });
        return true;
      }
      if (DEFINE.test(t) || toks(t).length <= ents[0].sh.split(' ').length + 2 || /^(explain|summary|summarise|overview|about)\b/.test(t)) { define(ents[0]); return true; }
    }
    if (!ents.length && a && ctx.ents.length === 1 && /^(and |so |then |what about |how about )?(the )?[\w-]+( [\w-]+){0,2}( of it)?\??$/.test(t.replace(/\b(its|it|their|them)\b/g, '').replace(/\s+/g, ' ').trim())) { aspect(ctx.ents[0], a); return true; }   // "and the lab diagnosis?"
    if (!ents.length && (m = t.match(DEFINE)) && toks(m[1]).length <= 3) {
      if (JX.studyKnown && JX.studyKnown(t)) return true;   // "what is special about the ileum": a card is about it, so nothing to guess
      var nm = toks(m[1]).some(function (w) { return VOCAB[w] === 1 && !FILL.test(w); }) ? null : nearMiss(m[1]);   // "cushing ulcer": a real word is in it, so nothing is misspelt
      if (nm) { askBack('Did you mean ' + nm.sh + '?', ['Yes', 'No'], function (i) { if (i === 0) define(nm); else C.think0(t, raw); }); return true; }
    }
    return false;   // the rest: jarvis.js (quiz, opening places, reading cards, the app FAQ, search)
  }
})();
