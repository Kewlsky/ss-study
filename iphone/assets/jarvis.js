/* Jarvis: a study assistant you talk to (or type to).
   This file is the body: the floating orb, the chat panel, the Jarvis tab, the voice, and the first brain (open places,
   read cards, quiz from the Q bank, the app FAQ, search the cards). v3.1 Nexus adds the rest in its own files, which
   jarvis.js asks first through window.JX: jx-brain.js (understanding, memory, the lecture knowledge), jx-mind.js
   (your mastery, spaced repetition, the dashboard, tips), jx-modes.js (Tutor, Recall, Lecture, Focus, Emergency) and
   jx-clinic.js (Clinical cases and the Examiner). The orb's art is assets/jx-looks.js.
   Everything is free and offline for everyone. On the creator's own devices it can also ask Claude (the phone app keeps
   the key natively; the PC exe keeps it in its local server). Never on the website.
   Voice: the phone app's speech recognizer and text-to-speech (SSApp.jv*), or the browser's own where it has them. */
(function () {
  'use strict';
  var H = window.HUBX;   // app.js: how Jarvis drives the app
  if (!H || window.HUB_EXAM_ONLY || window.HUB_WRITTEN) return;
  var NATIVE = !!(window.SSApp && SSApp.jvListen);
  var LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);   // the PC exe / the local server: AI through /jarvis
  var Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  var IOS = document.documentElement.classList.contains('is-ios');   // set by app.js
  function JXon(f) { return window.JX && typeof JX[f] === 'function'; }

  /* ---------- small helpers ---------- */
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function norm(s) { return String(s || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9%.+\- ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function mixQ(q) {   // a copy of a bank question with its choices in a new order (the bank lists the answer first); fixed-order questions stay as they are
    if (!q || q.f || !q.o || q.o.length < 2) return q;
    var p = shuffle(q.o.map(function (o, j) { return j; })), c = {}, k;
    for (k in q) if (Object.prototype.hasOwnProperty.call(q, k)) c[k] = q[k];
    c.o = p.map(function (j) { return q.o[j]; }); c.a = p.indexOf(q.a); c.perm = p;   // perm[shown] = the bank's own position: answers are saved in the bank's order
    return c;
  }
  var STOP = ' the a an of on in at to for and or me my about please jarvis zeno some is are was what whats tell explain define describe who why how does do can you could would i im it its this that with from by be give show open go lecture lectures card cards quiz test ask questions question on which has have get gets got ';
  function words(s) { return norm(s).replace(/\./g, ' ').split(' ').filter(function (w) { return w.length > 1 && STOP.indexOf(' ' + w + ' ') < 0; }); }
  function wordsMatch(a, b) { return a === b || (a.length >= 4 && b.length >= 4 && (a.indexOf(b) === 0 || b.indexOf(a) === 0)); }
  function cleanCard(t) {   // a card's search text as something to say out loud
    return String(t || '').replace(/\b(Slides?|Pages?) [\d–\-, ]+/g, ' ').replace(/·\s*tap to zoom/gi, ' ').replace(/\btap to zoom\b/gi, ' ')
      .replace(/\s+([,.;:!?])/g, '$1').replace(/\s*→\s*/g, ', then ').replace(/↑/g, ' up ').replace(/↓/g, ' down ').replace(/\s+/g, ' ').trim();
  }
  function firstWords(t, n) { var w = t.split(' '); if (w.length <= n) return t; var s = w.slice(0, n).join(' '), k = Math.max(s.lastIndexOf('. '), s.lastIndexOf('; ')); return (k > 60 ? s.slice(0, k + 1) : s + '…'); }
  function points(text) { return JXon('tablePts') && JX.tablePts(text) || points0(text); }   // a card with a table: one point per row (jx-find.js)
  function points0(text) {   // a card's text as short points: [[label or '', text]] ("Spread: meat, eggs" → ['Spread', 'meat, eggs'])
    var s = cleanCard(text).replace(/\s*•\s*/g, '. ').replace(/([^.!?])\s+(Memory hook|Exam trap|Remember|Note|Tip):\s/g, '$1. $2: ')
      .replace(/\b(e\.g|i\.e|vs|approx|etc|cf)\./gi, function (w) { return w.replace(/\./g, '․'); })
      .replace(/\b([A-Z])\. (?=[A-Za-z])/g, '$1․ ');
    var out = [];
    s.split(/[.!?]\s+(?=[A-Z0-9(“"'])/).forEach(function (x) {
      x = x.replace(/․/g, '.').replace(/[;,\s]+$/, '').replace(/\.$/, '').trim();
      if (!x) return;
      var m = x.match(/^([A-Z][A-Za-z0-9 \-\/&']{1,26}):\s+(.+)$/);
      out.push(m ? [m[1], firstWords(m[2], 40)] : ['', firstWords(x, 40)]);
    });
    return out;
  }
  function askedFirst(pts, ws) {   // a line with the question's own words ("pregnancy") that would be hidden under "+2 more" comes first
    var max = ptsMax();
    if (!ws.length || pts.length <= max) return pts;
    var lead = pts.filter(function (p, i) { return i >= max && words(p[0] + ' ' + p[1]).some(function (x) { return ws.some(function (w) { return wordsMatch(w, x); }); }); }).slice(0, 2);
    return lead.concat(pts.filter(function (p) { return lead.indexOf(p) < 0; }));
  }
  function ptsMax() { return JXon('lenWords') ? (JX.lenWords() <= 30 ? 3 : JX.lenWords() >= 100 ? 9 : 5) : 5; }
  function cells(s) {   // a table row: each column on its own line, its name first
    var a = s.split(' · '); if (a.length < 2) return esc(s);
    return a.map(function (c) { var m = c.match(/^([^:]{1,44}): (.+)$/); return '<span class="jx-cell">' + (m ? '<b>' + esc(m[1]) + '</b> ' + esc(m[2]) : esc(c)) + '</span>'; }).join(' ');
  }
  function ptsCut(pts) {   // how many points an answer shows: a table's rows count as one point, so a list of ten steps isn't cut in the middle
    var m = ptsMax(), n = 0, last = 0, i;
    for (i = 0; i < pts.length; i++) { var tb = m > 3 ? pts[i][2] : 0; if (!tb || tb !== last) n++; last = tb; if (n > m) return i; }
    return pts.length;
  }
  function ansCard(title, sub, pts, btnHtml, moreLabel) {   // the look of an answer: a title, short points, a "more" line, the open button
    var max = ptsCut(pts), more = pts.length - max;
    return '<span class="jx-ans"><span class="jx-ans-h"><b>' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>' +
      '<span class="jx-facts">' + pts.slice(0, max).map(function (x) { return '<span>' + (x[0] ? '<i>' + esc(x[0]) + '</i>' : '') + (x[2] ? cells(x[1]) : esc(x[1])) + '</span>'; }).join('') + '</span>' +
      (more > 0 ? '<span class="jx-ans-more">+' + more + ' more ' + (moreLabel || 'on the card') + '. Say: tell me more.</span>' : '') +
      (btnHtml ? '<span class="jx-ans-act">' + btnHtml + arBtn((btnHtml.match(/data-jvopen="[^"|]*\|([^"]+)"/) || [])[1]) + '</span>' : '') + '</span>';
  }
  function arBtn(key) { return key && JXon('arabicOf') ? ' <button type="button" class="jv-link jv-arb" lang="ar" data-jvar="' + esc(key) + '">بالعربي</button>' : ''; }   // the same thing in Egyptian Arabic (jx-arabic.js)
  function ansSay(title, pts) { return title + '. ' + pts.slice(0, ptsCut(pts)).map(function (x) { return (x[0] ? x[0] + ': ' : '') + x[1]; }).join('. ') + '.'; }
  var loading = {};
  function needJs(src, test, cb) {   // load assets/<src> once (the search index, the Q bank, the knowledge)
    if (test()) { cb(true); return; }
    if (loading[src]) { loading[src].push(cb); return; }
    loading[src] = [cb];
    var sc = document.createElement('script'); sc.src = src;
    var done = function () { var l = loading[src]; delete loading[src]; l.forEach(function (f) { f(test()); }); };
    sc.onload = done; sc.onerror = done;
    document.body.appendChild(sc);
  }
  function needSearch(cb) { needJs('assets/search.js', function () { return !!window.SEARCH; }, cb); }
  function needExam(cb) { needJs('assets/exam.js', function () { return !!window.EXAM; }, cb); }

  /* ---------- the lectures: aliases so "H pylori", "amoeba", "bilirubin" find the right one ---------- */
  var ALIAS = {
    'anat-01-stomach': 'stomach anatomy stomach bed curvatures',
    'anat-02-intestine': 'intestine small intestine large intestine duodenum jejunum ileum colon caecum cecum mesentery',
    'physio-02-gastric-secretion': 'gastric secretion gastric juice acid hcl parietal cell stomach physiology pepsin',
    'bio-01-digestion-absorption': 'digestion absorption enzymes carbohydrates proteins lipids',
    'bio-02-bile-acids': 'bile acids bile salts cholesterol',
    'bio-03-heme-bilirubin': 'heme bilirubin jaundice haem porphyrin',
    'micro-01-h-pylori': 'h pylori hpylori helicobacter pylori helicobacter ulcer urease',
    'micro-02-diarrhea': 'diarrhea diarrhoea organisms causing diarrhoea cholera shigella salmonella e coli',
    'micro-03-prelab-gi-infections': 'prelab gi infections micro prelab',
    'para-01-giardia': 'giardia giardiasis lamblia',
    'para-02-cryptosporidium': 'cryptosporidium crypto cryptosporidiosis',
    'para-03-entamoeba': 'entamoeba amoeba amoebiasis amebiasis histolytica',
    'para-04-blastocystis': 'blastocystis blasto hominis',
    'commu-01-outbreak-investigation': 'outbreak investigation epidemic community',
    'anat-03-pancreas': 'pancreas pancreas anatomy',
    'physio-03-liver': 'liver liver functions liver physiology',
    'physio-04-pancreatic-secretion': 'pancreatic secretion pancreatic juice pancreas physiology',
    'physio-05-prelab-git-innervation': 'prelab physio prelab innervation git nerves gut nerves',
    'para-05-enterobius': 'enterobius vermicularis pinworm pin worm oxyuris',
    'para-06-taenia': 'taenia tapeworm tapeworms saginata solium beef tapeworm pork tapeworm taeniasis cysticercosis cysticercus',
    'histo-01-oral-cavity-esophagus': 'oral cavity oesophagus esophagus histology',
    'patho-01-esophagus-gastric-diseases': 'esophagus oesophagus stomach pathology gastric diseases gastritis barrett gerd peptic ulcer gastric cancer polyps',
    'pharma-01-peptic-ulcer': 'peptic ulcer drugs ulcer treatment antacids ppi h2 blockers cimetidine omeprazole sucralfate misoprostol',
    'pharma-02-constipation-diarrhea': 'constipation diarrhea diarrhoea treatment drugs purgatives laxatives loperamide castor oil lactulose',
    'pharma-03-prelab-emetics': 'prelab pharma prelab pharmacology emetics antiemetics vomiting prokinetics metoclopramide',
    'anat-04-liver-biliary': 'liver anatomy anatomy of the liver biliary system gallbladder common bile duct porta hepatis',
    'histo-02-stomach': 'stomach histology histology of the stomach fundic glands parietal cells chief cells',
    'histo-03-intestine': 'intestine histology histology of the intestine small intestine histology large intestine histology colon histology villi goblet cells',
    'physio-06-prelab-git-motility': 'prelab motility git motility gut motility slow waves peristalsis swallowing gastric emptying defecation',
    'bio-04-prelab-liver-function-tests': 'prelab bio prelab biochemistry liver function tests lft lfts liver enzymes bilirubin test alt ast alp ggt',
    'para-07-fasciola': 'fasciola fascioliasis liver fluke liver flukes gigantica hepatica',
    'para-08-prelab-git-parasites': 'prelab para prelab parasitology prelab parasites slides coccidia heterophyes trichuris schistosoma',
    'commu-02-polio': 'polio poliomyelitis poliovirus acute flaccid paralysis afp opv ipv',
    'commu-03-peptic-ulcer-epidemiology': 'peptic ulcer epidemiology epidemiology of peptic ulcer ulcer community',
    'commu-04-typhoid': 'typhoid paratyphoid enteric fever typhoid fever',
    'commu-05-viral-hepatitis': 'viral hepatitis hepatitis epidemiology hepatitis a hepatitis b hepatitis c hepatitis e',
    'patho-02-gallbladder-biliary': 'gallbladder pathology gallbladder diseases biliary diseases cholecystitis gallstones',
    'patho-03-hepatitis': 'hepatitis pathology pathology of hepatitis acute hepatitis chronic hepatitis liver pathology',
    'patho-04-prelab-gallbladder-liver-colon': 'prelab patho prelab pathology gallbladder liver colon cirrhosis hepatocellular carcinoma colon polyps colon carcinoma',
    'physio-04b-intestine': 'intestinal absorption intestine physiology physiology of the intestine colon physiology water absorption electrolyte transport aldosterone short chain fatty acids',
    'micro-02b-enteric-fever': 'enteric fever typhoid salmonella typhi widal typhoid microbiology',
    'micro-02c-hepatitis-viruses': 'hepatitis viruses hepatitis virology hepatitis microbiology hepatitis a hepatitis e hav hev',
    'histo-04-salivary-glands-pancreas': 'salivary glands salivary gland parotid submandibular sublingual exocrine pancreas pancreas histology histology of the pancreas glands acini'
  };
  function lectures() {
    var out = [];
    (H.cat() || []).forEach(function (s) { s.lectures.forEach(function (l, i) { out.push({ id: l.id, title: l.title, sid: s.id, sname: s.name, cards: l.cards || 0, n: i + 1 }); }); });
    return out;
  }
  function scoreText(q, text) {   // how well the asked words match a text: 0..1
    if (!q.length) return 0;
    var t = words(text), hit = 0;
    q.forEach(function (w) { if (t.some(function (x) { return wordsMatch(w, x); })) hit++; });
    return hit / q.length;
  }
  function findLecture(phrase, strict) {   // the lecture someone means, or null (strict: by its title only, no aliases)
    var q = words(phrase);
    if (!q.length) return null;
    var best = null, bs = 0;
    lectures().forEach(function (l) {
      var s = scoreText(q, l.title + (strict ? '' : ' ' + l.id.replace(/-/g, ' ') + ' ' + (ALIAS[l.id] || '')));
      if (s > bs) { bs = s; best = l; }
    });
    return bs >= 0.5 ? best : null;
  }
  function findSubject(phrase) {
    var q = words(phrase), best = null;
    (H.cat() || []).forEach(function (s) {
      var nm = norm(s.name) + ' ' + s.id + (s.id === 'micro' ? ' micro' : s.id === 'para' ? ' para parasites' : s.id === 'bio' ? ' biochem biochemistry' : s.id === 'physio' ? ' physio' : s.id === 'anat' ? ' anatomy' : s.id === 'commu' ? ' community commu' : '');
      if (q.length && scoreText(q, nm) >= 0.99) best = s;
    });
    return best;
  }

  /* ---------- the orb (assets/jx-looks.js draws it; the look comes from the shop) ---------- */
  var lookNow = '';
  function lookId() { try { return (H.look && H.look()) || 'jarvis_classic'; } catch (e) { return 'jarvis_classic'; } }
  function orbHtml() { return window.JXLOOK ? JXLOOK.svg(lookId()) : '<i></i><i></i><i></i><b></b>'; }
  function refreshLook(force) {
    var id = lookId();
    if (id === lookNow && !force) return;
    lookNow = id;
    Array.prototype.forEach.call(document.querySelectorAll('.jv-orb, .jv-btn .jv-core'), function (o) { o.innerHTML = orbHtml(); });
  }

  /* ---------- the panel ---------- */
  var btn = el('button', 'jv-btn', '<span class="jv-core" aria-hidden="true"></span><span class="jv-ring" aria-hidden="true"></span>');
  btn.type = 'button'; btn.setAttribute('aria-label', 'ZENO: talk to your study assistant'); btn.title = 'ZENO (Ctrl+J)';
  var CHATS_I = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-5 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/><path d="M8 9.5h8M8 12.5h5"/></svg>';
  var pane = el('section', 'jv', '');
  pane.setAttribute('role', 'dialog'); pane.setAttribute('aria-label', 'ZENO'); pane.hidden = true;
  pane.innerHTML =
    '<div class="jv-head"><button type="button" class="jv-menub" data-jvmenu="main" aria-expanded="false" aria-controls="jv-menu" aria-label="Menu: modes, chats, dashboard, settings" title="Menu"><span class="jv-orb" aria-hidden="true"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg></button>' +
      '<div class="jv-tt"><b>ZENO</b><span class="jv-state mono">Ready</span></div>' +
      '<button type="button" class="jv-x jv-new" aria-label="New chat" title="New chat">+</button>' +
      '<button type="button" class="jv-x jv-hist" aria-label="Your chats" title="Your chats">' + CHATS_I + '</button>' +
      '<button type="button" class="jv-x jv-dash" aria-label="Your study dashboard" title="Dashboard">▦</button>' +
      '<button type="button" class="jv-x jv-gear" aria-label="ZENO settings" title="Settings">⚙</button>' +
      '<button type="button" class="jv-x jv-close" aria-label="Close ZENO">✕</button></div>' +
    '<div class="jv-menu" id="jv-menu" role="group" aria-label="ZENO menu" hidden></div>' +
    '<div class="jv-modebar" hidden></div>' +
    '<div class="jv-log" aria-live="polite"></div>' +
    '<div class="jv-chips"></div>' +
    '<div class="jv-ed" hidden><span>Editing. The chat restarts from this message.</span><button type="button">Cancel</button></div>' +
    '<form class="jv-in"><input type="text" autocomplete="off" enterkeyhint="send" placeholder="Ask, or say: teach me Giardia"><button type="button" class="jv-mic" aria-label="Talk">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg></button>' +
      '<button type="submit" class="jv-send" aria-label="Send">➤</button></form>';
  document.body.appendChild(btn); document.body.appendChild(pane);
  var log = pane.querySelector('.jv-log'), input = pane.querySelector('input'), mic = pane.querySelector('.jv-mic'),
    stateEl = pane.querySelector('.jv-state'), chips = pane.querySelector('.jv-chips'), gear = pane.querySelector('.jv-gear'), modebar = pane.querySelector('.jv-modebar');
  if (!NATIVE && !Rec) mic.hidden = true;   // no speech recognition here (most PC browsers): type instead
  refreshLook(true);

  var LABEL = { idle: 'Ready', listen: 'Listening…', think: 'Thinking…', search: 'Searching your lectures…', talk: 'Speaking', party: 'Well done!', warn: 'Heads up',
    sleep: 'Resting · tap to wake', error: 'Something went wrong', teach: 'Teaching', exam: 'Examining', clinic: 'Clinical' };
  var curState = 'idle', stateLabel = '', flashT = 0;
  function base() { return JXon('baseState') ? JX.baseState() : null; }
  function setState(s, label) {   // the orb's state (12 of them, drawn by app.css); idle falls back to the open mode's own state
    if (s === 'idle') { var b = base(); if (b) { s = b.s; label = label || b.label; } }
    curState = s; stateLabel = label || LABEL[s] || '';
    pane.setAttribute('data-s', s); btn.setAttribute('data-s', s);
    stateEl.textContent = stateLabel;
    wake();
  }
  function flash(s, ms, label) {   // a passing state (celebrating, warning, error), then back to normal
    clearTimeout(flashT);
    if (JXon('cfgFx') && !JX.cfgFx() && s === 'party') return;
    setState(s, label);
    flashT = setTimeout(function () { if (curState === s) setState('idle'); }, ms || 2200);
  }
  var sleepT = 0;
  function wake() {   // the floating orb dozes after five quiet minutes
    clearTimeout(sleepT);
    if (btn.getAttribute('data-s') === 'sleep' && curState !== 'sleep') btn.setAttribute('data-s', curState);
    sleepT = setTimeout(function () { if (pane.hidden && (curState === 'idle') && !base()) { btn.setAttribute('data-s', 'sleep'); } }, 5 * 60e3);
  }
  var thinkEl = null, whyNext = '', thinkT = 0;
  function clearThinking() { if (thinkEl && thinkEl.parentNode) thinkEl.parentNode.removeChild(thinkEl); thinkEl = null; clearTimeout(thinkT); }
  function thinking(t, raw, go) {   // "Thinking…", then what I understood, then the answer (the line stays on top of the answer)
    clearThinking();
    var u = '';
    try { u = JXon('understand') ? JX.understand(t, raw) || '' : ''; } catch (e) { u = ''; }
    whyNext = u;
    thinkEl = el('p', 'jv-j jx-thinking', '<span class="jx-think"><span class="jx-dots"><i></i><i></i><i></i></span><span class="jx-think-t">Thinking\u2026</span></span>');
    log.appendChild(thinkEl); log.scrollTop = log.scrollHeight;
    setState('think');
    var n = t.split(' ').length, wait = 430 + Math.min(320, n * 28);
    if (u) setTimeout(function () { var x = thinkEl && thinkEl.querySelector('.jx-think-t'); if (x) x.textContent = 'Understood: ' + u; }, Math.round(wait * 0.45));
    setTimeout(function () { if (curState === 'think') setState('idle'); go(); thinkT = setTimeout(function () { clearThinking(); whyNext = ''; }, 9000); }, wait);
  }
  /* the small buttons on each line: "say it out loud" on mine, "edit" on yours. No text inside them, so reading a line never reads its button */
  var SAY_B = '<button type="button" class="jv-act jv-sayb" data-jvsayit="1" aria-label="Say it out loud" title="Say it out loud"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/></svg></button>';
  var EDIT_B = '<button type="button" class="jv-act jv-editb" data-jvedit="1" aria-label="Edit this message" title="Edit this message"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.5L16 4.5a1.8 1.8 0 0 1 2.6 0l.9.9a1.8 1.8 0 0 1 0 2.6L8.5 19z"/><path d="M14.5 6l3.5 3.5"/></svg></button>';
  function act(p) {
    if (p.querySelector('.jv-act') || !p.textContent.trim()) return;
    if (p.classList.contains('jv-u')) { if (!quiz && !(JXon('mode') && JX.mode())) p.insertAdjacentHTML('beforeend', EDIT_B); return; }   // an answer in a quiz or a mode is already marked: it stays
    if (p.classList.contains('jx-thinking') || (p.children.length === 1 && p.firstElementChild.classList.contains('jx-qnote'))) return;
    p.insertAdjacentHTML('beforeend', SAY_B);
  }
  function lineText(p) {   // a line as words to say: without its buttons and my "understood" note
    if (p._say) return p._say;
    var x = p.cloneNode(true);
    Array.prototype.forEach.call(x.querySelectorAll('.jv-act, .jx-why, .jx-ans-act, .jv-link, .jx-go, .jx-ans-more, svg, small.jx-qnote'), function (n) { n.parentNode.removeChild(n); });
    Array.prototype.forEach.call(x.querySelectorAll('li, tr, td, th, .jx-facts > span, .jx-ans-h, button, b'), function (n) { n.appendChild(document.createTextNode(/^(TD|TH|B|BUTTON)$/.test(n.tagName) ? ' ' : '. ')); });
    return cleanCard(x.textContent).replace(/([.:?!])\s*\./g, '$1');
  }
  function lastSay() { var a = log.querySelectorAll('.jv-j .jv-sayb'); return a.length ? a[a.length - 1].parentNode : null; }
  function sayLine(p) {   // the button, or "say it out loud": this one line. Again: stop
    if (!p) return false;
    var md = JXon('mode') && JX.mode(), lec = md && md.id === 'lecture' ? md : null, on = p.classList.contains('jv-saying'), next = afterSay, mic0 = curState === 'listen';
    shut();
    if (mic0) stopListen();   // or I'd hear myself
    if (lec) { lec.loud = !on; if (on && lec.auto) { lec.auto = false; if (JXon('modeBar')) JX.modeBar(); } }
    function go() { if (next) next(); else if (mic0) listenIfVoice(); }   // what was waiting for my voice (the next question) still comes
    if (on) { if (!lec) setTimeout(go, 30); return true; }
    p.classList.add('jv-saying');
    say(lineText(p), go, 'tap');
    return true;
  }
  /* editing one of your lines: it goes back into the box, and sending it restarts the chat from there */
  var editing = null;
  function startEdit(p) {
    endEdit();
    editing = p; p.classList.add('jv-editing');
    pane.querySelector('.jv-ed').hidden = false;
    input.value = p._raw || p.textContent.trim(); input.focus();
    try { input.setSelectionRange(input.value.length, input.value.length); } catch (e) {}
  }
  function endEdit(clear) {
    if (editing) editing.classList.remove('jv-editing');
    editing = null; pane.querySelector('.jv-ed').hidden = true;
    if (clear) input.value = '';
  }
  function rewind(p) {   // everything from this line on goes, and so does what I had in mind since then
    var st = p._st;
    shut(); stopListen(); queue = []; quiz = null; voiceMode = false; clearThinking(); whyNext = '';
    if (JXon('rewind')) JX.rewind();   // a mode that's on ends; the chat is an ordinary one again (jx-modes.js)
    while (p.nextSibling) log.removeChild(p.nextSibling);
    var kept = []; Array.prototype.forEach.call(log.children, function (x) { if (x !== p) kept.push({ role: x.classList.contains('jv-u') ? 'user' : 'assistant', content: lineText(x) }); });
    log.removeChild(p);
    history = st ? st.h : kept.slice(-12);
    lastHit = st ? st.hit : null;
    if (window.JX && JX.ctx) { JX.ctx.ents = st ? st.ents : []; JX.ctx.intent = st ? st.intent : null; JX.ctx.more = null; JX.ctx.list = null; }
    if (JXon('cancelPending')) JX.cancelPending();
    if (window.JX && JX.intent && JX.intent.state) JX.intent.state.await = null;
    if (JXon('rewound')) JX.rewound();
    setChips([]);
  }
  function addLine(who, text, html) {
    if (demoMute && who !== 'u') return document.createElement('p');   // the web demo: a blocked mode's lines go nowhere
    if (who === 'j') { clearThinking(); if (whyNext) { html = '<small class="jx-why">' + esc(whyNext) + '</small>' + (html || esc(text)); whyNext = ''; } }
    if (who === 'u') { clearThinking(); whyNext = ''; }
    var p = el('p', 'jv-' + who, html || esc(text));
    act(p);
    log.appendChild(p);
    while (log.children.length > 60) log.removeChild(log.firstChild);
    log.scrollTop = log.scrollHeight;
    return p;
  }
  function setChips(list) {
    if (demoMute) return;
    if (DEMO) list = (list || []).filter(function (c) { return !DEMO_ASK.test(norm(c)); });   // the web demo: no chips for what it can't do
    chips.innerHTML = '';
    chips.scrollLeft = 0;
    (list || []).forEach(function (c) { var b = el('button', 'jv-chip', esc(c)); b.type = 'button'; b.onclick = function () { hear(c); }; chips.appendChild(b); });
    setTimeout(function () { edgeFade(chips); }, 0);
  }
  /* Rows of chips scroll sideways: drag them with the mouse (a finger already swipes), the mouse wheel moves them too,
     and a soft fade at the edge shows there are more. A drag never counts as a tap on a chip. */
  var SIDEWAYS = '.jv-chips, .jxe-tabs, .sk-tools';
  function edgeFade(box) {
    var more = box.scrollWidth > box.clientWidth + 2;
    box.classList.toggle('jv-fl', more && box.scrollLeft > 2);
    box.classList.toggle('jv-fr', more && box.scrollLeft + box.clientWidth < box.scrollWidth - 2);
  }
  (function () {
    var d = null, dragged = 0;
    function rowOf(e) { var t = e.target; return t && t.closest ? t.closest(SIDEWAYS) : null; }
    document.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      var box = rowOf(e);
      if (box && box.scrollWidth > box.clientWidth + 2) d = { box: box, x: e.clientX, s: box.scrollLeft, moved: false };
    });
    window.addEventListener('pointermove', function (e) {
      if (!d) return;
      var dx = e.clientX - d.x;
      if (!d.moved && Math.abs(dx) > 6) { d.moved = true; d.box.classList.add('jv-drag'); }
      if (d.moved) { d.box.scrollLeft = d.s - dx; e.preventDefault(); }
    });
    function up() { if (!d) return; if (d.moved) { dragged = Date.now(); d.box.classList.remove('jv-drag'); } d = null; }
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    document.addEventListener('click', function (e) {   // the click at the end of a drag is not a tap
      if (dragged && Date.now() - dragged < 400 && rowOf(e)) { e.stopPropagation(); e.preventDefault(); }
      dragged = 0;
    }, true);
    document.addEventListener('wheel', function (e) {
      var box = rowOf(e);
      if (!box || box.scrollWidth <= box.clientWidth + 2 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      box.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 16 : 1);
      e.preventDefault();
    }, { passive: false });
    document.addEventListener('scroll', function (e) { var t = e.target; if (t && t.classList && t.classList.contains('jv-chips')) edgeFade(t); }, true);
    window.addEventListener('resize', function () { edgeFade(chips); });
  })();
  function homeChips() {
    if (JXon('modeChips')) { var mc = JX.modeChips(); if (mc) { setChips(mc); return; } }
    if (DEMO) { setChips(demoChips()); return; }
    var l = lectureHere();
    setChips(l ? ['Read this card out loud', 'Teach me this lecture', 'Quiz me on this lecture', 'Lecture mode'] : ['What should I study?', 'Teach me Giardia', 'Make me a random exam', 'Recall my weak topics', 'Start a clinical case', 'Focus for 25 minutes']);
  }
  function inPage() { return pane.classList.contains('jv-page'); }
  function open(listenNow) {
    if (!pane.hidden) { if (listenNow) listen(); return; }
    if (pane.parentNode !== document.body) document.body.appendChild(pane);
    pane.hidden = false; btn.classList.add('on');
    refreshLook();
    if (JXon('know')) JX.know(function () {});   // the lecture knowledge loads in the background
    if (!log.children.length) {
      var nm = myName();
      addLine('j', (nm ? 'Hello, ' + nm + '. ' : 'Hello. ') + (DEMO ? 'Ask me anything about your lectures, or say "teach me the stomach" or "what should I study".' : 'Ask me anything about your lectures, or say "teach me Giardia", "quiz me" or "what should I study".'));
    }
    homeChips();
    if (JXon('opened')) JX.opened();
    if (listenNow) listen(); else if (!('ontouchstart' in window)) input.focus();
  }
  function close() { menu(''); if (inPage()) { shut(); stopListen(); setState('idle'); return; } pane.hidden = true; btn.classList.remove('on'); shut(); stopListen(); setState('idle'); }
  function myName() { return JXon('name') ? JX.name() : H.name(); }
  function greet() {   // the live dot: "Hello, how can I help?" on screen, and Jarvis listens (where it can hear)
    var nm = myName(), g = JXon('greeting') ? JX.greeting() : (nm ? 'Hello, ' + nm + '. ' : 'Hello. ') + 'How can I help?';
    addLine('j', g);
    say(g, function () { if (NATIVE || Rec) { pane.setAttribute('data-heard', 'voice'); listen(); } });
  }
  function dotOn() { return localStorage.getItem('jv-dot') !== '0'; }
  /* one rule: ZENO is silent until you tap the speaker under a line (or say "say it out loud"). Speaker mode (off, the default) reads everything by itself */
  if (localStorage.getItem('jv-voice') === '0') { localStorage.setItem('jv-speaker', '0'); localStorage.setItem('jv-voice', '1'); }   // the old "talks out loud" switch is gone: muted stays silent
  function speakerOn() { return localStorage.getItem('jv-speaker') === '1'; }
  function setSpeaker(on) { localStorage.setItem('jv-speaker', on ? '1' : '0'); Array.prototype.forEach.call(document.querySelectorAll('[data-jvset="jv-speaker"]'), function (b) { b.checked = on; }); if (!on) shut(); }
  function speakable(kind) {   // 'tap': you asked for this line out loud
    if (kind === 'tap' || speakerOn()) return true;
    var md = JXon('mode') && JX.mode();
    return !!(md && md.id === 'lecture' && md.loud);   // Lecture mode: one tap on the speaker (or "keep going") and I read this card and the next ones
  }
  function showDot() { btn.hidden = !dotOn() || document.body.classList.contains('jv-tab'); }
  showDot();

  /* the floating orb: tap to talk, drag to move it (it remembers where) */
  var drag = null;
  function placeBtn() {
    var p = null; try { p = JSON.parse(localStorage.getItem('jx-pos') || 'null'); } catch (e) {}
    if (p && typeof p.r === 'number' && typeof p.b === 'number') {
      var w = window.innerWidth, h = window.innerHeight;
      btn.style.right = Math.max(4, Math.min(w - 60, p.r)) + 'px'; btn.style.bottom = Math.max(4, Math.min(h - 60, p.b)) + 'px';
    } else { btn.style.right = ''; btn.style.bottom = ''; }
  }
  placeBtn();
  window.addEventListener('resize', placeBtn);
  btn.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY, r: btn.getBoundingClientRect(), moved: false, id: e.pointerId }; });
  window.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 8) return;
    drag.moved = true; btn.classList.add('drag');
    var w = window.innerWidth, h = window.innerHeight;
    btn.style.right = Math.max(4, Math.min(w - drag.r.width - 4, w - drag.r.right - dx)) + 'px';
    btn.style.bottom = Math.max(4, Math.min(h - drag.r.height - 4, h - drag.r.bottom - dy)) + 'px';
  });
  window.addEventListener('pointerup', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var moved = drag.moved; drag = null; btn.classList.remove('drag');
    if (moved) { try { localStorage.setItem('jx-pos', JSON.stringify({ r: parseFloat(btn.style.right), b: parseFloat(btn.style.bottom) })); } catch (x) {} btn._noclick = Date.now(); }
  });
  btn.addEventListener('click', function () {
    if (btn._noclick && Date.now() - btn._noclick < 400) return;
    if (pane.hidden) { open(false); greet(); } else close();
  });
  pane.querySelector('.jv-close').addEventListener('click', close);
  gear.addEventListener('click', function () { if (JXon('settings')) JX.settings(); else aiSettings(); });
  pane.querySelector('.jv-new').addEventListener('click', function () { if (JXon('newChat')) JX.newChat(); });
  pane.querySelector('.jv-hist').addEventListener('click', function () { if (JXon('chatsSheet')) JX.chatsSheet(); });
  pane.querySelector('.jv-dash').addEventListener('click', function () { if (JXon('dashboard')) JX.dashboard(); else reply('The dashboard is still loading.'); });
  pane.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); var t = input.value.trim(), p = editing; input.value = ''; if (p) endEdit(); if (!t) return; if (p && log.contains(p)) rewind(p); hear(t); });
  pane.querySelector('.jv-ed button').addEventListener('click', function () { endEdit(true); });
  log.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.jv-act'); if (!b) return;
    e.stopPropagation();
    if (b.hasAttribute('data-jvedit')) startEdit(b.parentNode); else sayLine(b.parentNode);
  });
  mic.addEventListener('click', function () { if (pane.getAttribute('data-s') === 'listen') stopListen(); else { shut(); listen(); } });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.key === 'j' || e.key === 'J')) { e.preventDefault(); if (pane.hidden) open(false); else close(); }
    else if (e.key === 'Escape' && !pane.hidden && editing) { e.preventDefault(); e.stopPropagation(); endEdit(true); }
    else if (e.key === 'Escape' && !pane.hidden && !document.querySelector('.jx-sheet, .jxe')) { e.stopPropagation(); close(); }
  }, true);

  /* ---------- the Jarvis tab: the same chat, filling its own page ---------- */
  var MODES = [['tutor', 'Tutor', 'Teach me'], ['recall', 'Recall', 'Test my memory'], ['lecture', 'Lecture', 'Card by card'], ['clinical', 'Clinical', 'Talk through a case'],
    ['examiner', 'Examiner', 'OSCE-style case'], ['focus', 'Focus', 'Study timer'], ['emergency', 'Emergency', 'Exam soon']];
  function mountPage(host) {
    var nm = myName();
    host.innerHTML = '';
    pane.classList.add('jv-page');
    pane.hidden = false;
    host.appendChild(pane);
    document.body.classList.add('jv-tab'); showDot();
    if (!log.children.length) addLine('j', (nm ? 'Hello, ' + nm + '. ' : 'Hello. ') + (DEMO ? 'What are we studying today? Ask me anything about your lectures.' : 'What are we studying today? Ask me anything, or tap my orb up here for the modes.'));
    homeChips();
    if (JXon('know')) JX.know(function () {});
    if (JXon('opened')) JX.opened();
    log.scrollTop = log.scrollHeight;
  }
  /* the menu under the orb: Modes (its own list), Chats, New chat, Dashboard, Settings */
  var menuBox = pane.querySelector('.jv-menu'), menuBtn = pane.querySelector('.jv-menub');
  function menuRow(attr, icon, name, note, cls) { return '<button type="button" class="jv-mi' + (cls || '') + '" ' + attr + '><i aria-hidden="true">' + icon + '</i><span><b>' + esc(name) + '</b><small>' + esc(note) + '</small></span></button>'; }
  function menu(view) {   // 'main', 'modes', or '' to close it
    if (!view) { if (menuBox.hidden) return false; menuBox.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); return true; }
    var md = JXon('mode') && JX.mode();
    menuBox.innerHTML = view === 'modes'
      ? menuRow('data-jvmenu="main"', '‹', 'Modes', 'Back to the menu', ' jv-mback') + MODES.map(function (x) { var on = md && md.id === x[0], off = DEMO && !DEMO_MODES.test(x[0]); return menuRow('data-jxmode="' + x[0] + '"' + (on ? ' aria-current="true"' : ''), '', x[1], on ? 'On now' : off ? 'In the full app' : x[2], ' m-' + x[0] + (on ? ' on' : '') + (off ? ' demo-off' : '')); }).join('')
      : menuRow('data-jvmenu="modes"', '◎', 'Modes', md ? md.name + ' is on' : 'Tutor, Recall, Examiner and more', ' jv-more') +
        menuRow('data-jxchats="1"', CHATS_I, 'Chats', 'Your old chats') + menuRow('data-jxnewchat="1"', '+', 'New chat', 'Start fresh') +
        menuRow('data-jxdash="1"', '▦', 'Dashboard', 'How you\'re doing') + menuRow('data-jxsets="1"', '⚙', 'Settings', 'Personality, voice, language');
    menuBox.hidden = false; menuBox.scrollTop = 0; menuBtn.setAttribute('aria-expanded', 'true');
    return true;
  }
  document.addEventListener('pointerdown', function (e) { if (!(e.target.closest && e.target.closest('.jv-menu, .jv-menub'))) menu(''); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu('')) { e.stopPropagation(); menuBtn.focus(); } }, true);
  function leaving() {   // app.js is drawing another screen: the chat goes back to being the floating panel (closed)
    refreshLook();
    if (JXon('onEvent')) JX.onEvent('render');
    if (!inPage()) return;
    menu(''); pane.classList.remove('jv-page'); pane.hidden = true; btn.classList.remove('on');
    document.body.appendChild(pane);
    document.body.classList.remove('jv-tab'); showDot();
    shut(); stopListen(); setState('idle');
  }
  document.addEventListener('click', function (e) {   // the tab's buttons, and links Jarvis writes in its replies
    var t = e.target.closest && e.target.closest('[data-jvmenu], [data-jxmode], [data-jxdash], [data-jxsets], [data-jxsay], [data-jxchats], [data-jxnewchat]');
    if (!t) return;
    if (t.hasAttribute('data-jvmenu')) {
      menu(t === menuBtn && !menuBox.hidden ? '' : t.getAttribute('data-jvmenu'));
      if (!e.detail && !menuBox.hidden) menuBox.firstChild.focus();   // opened with the keyboard
      return;
    }
    menu('');
    if (t.hasAttribute('data-jxchats')) { if (JXon('chatsSheet')) JX.chatsSheet(); return; }
    if (t.hasAttribute('data-jxnewchat')) { if (JXon('newChat')) JX.newChat(); return; }
    if (t.hasAttribute('data-jxmode')) { if (JXon('startMode')) JX.startMode(t.getAttribute('data-jxmode')); return; }
    if (t.hasAttribute('data-jxdash')) { if (JXon('dashboard')) JX.dashboard(); return; }
    if (t.hasAttribute('data-jxsets')) { if (JXon('settings')) JX.settings(); return; }
    if (t.hasAttribute('data-jxsay')) { if (pane.hidden) open(false); hear(t.getAttribute('data-jxsay')); }
  });
  document.addEventListener('change', function (e) {   // the two switches (on the tab and in the ⚙ settings)
    var k = e.target && e.target.getAttribute && e.target.getAttribute('data-jvset');
    if (!k) return;
    localStorage.setItem(k, e.target.checked ? '1' : '0');
    Array.prototype.forEach.call(document.querySelectorAll('[data-jvset="' + k + '"]'), function (b) { b.checked = e.target.checked; });
    if (k === 'jv-speaker' && !e.target.checked) shut();
    showDot();
  });
  function addSettings() {   // the ⚙ Appearance dialog (assets/omega.js) gets a Jarvis section
    var d = document.querySelector('.omega-settings-dialog');
    if (!d || d.querySelector('.jv-sets')) return;
    var box = el('div', 'jv-sets', '<span class="ux-kicker">ZENO</span>' +
      '<label class="jvp-set"><input type="checkbox" data-jvset="jv-dot"' + (dotOn() ? ' checked' : '') + '> Live orb: ZENO floats on every screen. Tap it to talk to ZENO; drag it to move it.</label>' +
      '<label class="jvp-set"><input type="checkbox" data-jvset="jv-speaker"' + (speakerOn() ? ' checked' : '') + '> Speaker mode: ZENO reads everything out loud by himself. Off: he talks only when you tap the speaker under an answer.</label>' +
      '<button type="button" class="linkish" data-jxsets="1">More ZENO settings: personality, voice speed, tips, orb</button>');
    var p = d.querySelector('p');
    d.insertBefore(box, p || null);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addSettings); else setTimeout(addSettings, 0);
  document.addEventListener('click', function (e) { if (e.target && e.target.id === 'omega-settings') addSettings(); }, true);

  /* ---------- voice ---------- */
  var rec = null, sayId = 0, afterSay = null, voice = null;
  function rate() { return JXon('cfgRate') ? JX.cfgRate() : 1.02; }
  function pickVoice() {
    if (!window.speechSynthesis) return null;
    var v = speechSynthesis.getVoices() || [], best = null;
    v.forEach(function (x) { if (/^en[-_]GB/i.test(x.lang) && /male|ryan|george|daniel|arthur|guy|thomas/i.test(x.name) && !/female/i.test(x.name)) best = best || x; });
    v.forEach(function (x) { if (!best && /^en[-_]GB/i.test(x.lang)) best = x; });
    v.forEach(function (x) { if (!best && /^en/i.test(x.lang)) best = x; });
    return best;
  }
  if (window.speechSynthesis) { voice = pickVoice(); speechSynthesis.onvoiceschanged = function () { voice = pickVoice(); }; }
  var ARAB = /[\u0600-\u06FF]/;
  function arVoice() { var v = (window.speechSynthesis && speechSynthesis.getVoices() || []).filter(function (x) { return /^ar\b/i.test(x.lang); }); return v.filter(function (x) { return /EG/i.test(x.lang); })[0] || v[0] || null; }
  var toldNoAr = false;
  function noArabic() {   // no Arabic voice here: say how to get one (once), the text stays on screen
    hushed();
    if (toldNoAr) return; toldNoAr = true;
    addLine('j', '', '<small class="jx-qnote">' + esc(NATIVE ? (SSApp.jvArabic ? 'No Arabic voice on this phone yet. Add it in the phone\'s settings: search "text-to-speech", open Google\'s voice, Install voice data, Arabic.' : 'Update the app to hear Arabic out loud.') : 'This browser has no Arabic voice, so I can only write it here.') + '</small>');
  }
  function spoken(t) { if (ARAB.test(t)) return String(t).replace(/[✦*_#`]/g, '').replace(/%/g, ' في المية').replace(/→/g, '، وبعدين ').replace(/↑/g, ' بيزيد ').replace(/↓/g, ' بيقل ').replace(/Z\.E\.N\.O\.|\bZENO\b/g, 'Zeno').replace(/\s+/g, ' ').trim(); return String(t).replace(/Z\.E\.N\.O\.|\bZENO\b/g, 'Zeno').replace(/[✦*_#`]/g, '').replace(/\bvs\b/g, 'versus').replace(/\be\.g\./gi, 'for example').replace(/\bi\.e\./gi, 'that is').replace(/≥/g, ' at least ').replace(/≤/g, ' at most ').replace(/%/g, ' percent').replace(/H₂S/g, 'H 2 S').replace(/_____/g, 'blank'); }
  var nativeRate = 0;
  function say(text, then, kind) {   // speak, if I may (speakable); then() runs when the voice is done, or at once when I stay silent
    var t = spoken(text), loud = t.trim() && speakable(kind);
    if (!loud && log.querySelector('.jv-saying')) { if (then) setTimeout(function () { if (!pane.hidden || JXon('modeOn') && JX.modeOn()) then(); }, 30); return; }   // a silent line never cuts off the one you're listening to
    var id = ++sayId;
    afterSay = then || null;
    if (!loud) { setTimeout(function () { said(String(id)); }, 30); return; }
    var sp = log.querySelector('.jv-saying');
    if (!sp || lineText(sp) !== text) { hushed(); sp = lastSay(); if (sp && sp._say === text) sp.classList.add('jv-saying'); }   // read by itself: its speaker lights up, and stops it
    var isAr = ARAB.test(t), av = isAr && !NATIVE ? arVoice() : null;
    if (isAr && (NATIVE ? !SSApp.jvArabic : !av)) { if (kind === 'tap') noArabic(); setTimeout(function () { said(String(id)); }, 30); return; }
    if (NATIVE && SSApp.jvSay) {
      if (SSApp.jvRate && nativeRate !== rate()) { nativeRate = rate(); try { SSApp.jvRate(String(nativeRate)); } catch (e) {} }
      setState('talk'); SSApp.jvSay(t, String(id)); return;
    }
    if (window.speechSynthesis && voice !== undefined) {
      try {
        speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(t);
        if (av) { u.voice = av; u.lang = av.lang; } else if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-GB';
        u.rate = rate();
        u.onend = u.onerror = function () { said(String(id)); };
        if (IOS) { var began = false; u.onstart = function () { began = true; }; setTimeout(function () { if (!began) said(String(id)); }, 3000); }   // iPhones can refuse to speak without saying so: carry on
        setState('talk'); speechSynthesis.speak(u); return;
      } catch (e) {}
    }
    setTimeout(function () { said(String(id)); }, 50);
  }
  function said(id) {   // the voice finished (native: SSApp calls Jarvis.said)
    if (String(sayId) !== String(id)) return;
    hushed();
    if (curState === 'talk') setState('idle');
    var f = afterSay; afterSay = null;
    if (f && (!pane.hidden || JXon('modeOn') && JX.modeOn())) f();
  }
  function hushed() { Array.prototype.forEach.call(log.querySelectorAll('.jv-saying'), function (p) { p.classList.remove('jv-saying'); }); }
  function shut() { sayId++; afterSay = null; hushed(); try { if (NATIVE && SSApp.jvShut) SSApp.jvShut(); else if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} if (curState === 'talk') setState('idle'); }
  var partial = null;
  function micLang() { return !quiz && JXon('micAr') && JX.micAr() ? 'ar-EG' : 'en-US'; }   // Arabic when you chose it; quiz answers are letters, in English
  function listen() {
    if (pane.hidden) return;
    if (NATIVE) { setState('listen'); if (SSApp.jvListenIn) SSApp.jvListenIn(micLang()); else SSApp.jvListen(); return; }
    if (!Rec) { input.focus(); return; }
    try {
      stopListen();
      rec = new Rec(); rec.lang = micLang() === 'ar-EG' ? 'ar-EG' : 'en-GB'; rec.interimResults = true; rec.maxAlternatives = 1;
      rec.onresult = function (e) {
        var r = e.results[e.results.length - 1], t = r[0].transcript;
        if (r.isFinal) heard(t); else heardPart(t);
      };
      rec.onerror = function (e) { listenEnd(e.error === 'no-speech' ? 'quiet' : /not-allowed/.test(e.error) ? 'denied' : e.error); };
      rec.onend = function () { rec = null; if (curState === 'listen') listenEnd('quiet'); };
      setState('listen'); rec.start();
    } catch (e) { listenEnd('error'); }
  }
  function stopListen() { try { if (NATIVE && SSApp.jvStop) SSApp.jvStop(); else if (rec) rec.abort(); } catch (e) {} rec = null; if (curState === 'listen') setState('idle'); }
  function heardPart(t) { if (!partial) partial = addLine('u', ''); partial.textContent = t; partial.classList.add('jv-part'); }
  function heard(t) {   // the recognizer's final words
    if (partial) { partial.parentNode && partial.parentNode.removeChild(partial); partial = null; }
    setState('idle');
    if (t && t.trim()) hear(t.trim());
  }
  function listenEnd(why) {
    if (partial) { partial.parentNode && partial.parentNode.removeChild(partial); partial = null; }
    setState('idle');
    if (IOS && why && why !== 'quiet' && why !== 'aborted') { addLine('j', 'I can\'t use the microphone here. Tap the box and use the mic on your iPhone\'s keyboard, or type.'); input.focus(); return; }
    if (why === 'denied') addLine('j', 'I need the microphone. Allow it for ' + ((window.MODULE && window.MODULE.app) || 'the app') + ', then tap the mic again.');
    else if (why && why !== 'quiet' && why !== 'aborted') { addLine('j', 'I couldn\'t hear that (' + why + '). Tap the mic and try again, or type.'); flash('error', 1600); }
  }

  /* ---------- where you are ---------- */
  function lectureHere() { var e = H.cur(); return e && e.t === 'lecture' ? e.lid : null; }
  function cardHere() {   // the card nearest the top of the screen in the open lecture
    var cs = Array.prototype.slice.call(document.querySelectorAll('#view .chunk[id]'));
    if (!cs.length) return null;
    var best = cs[0], top = 90;
    cs.forEach(function (c) { var r = c.getBoundingClientRect(); if (r.top <= top + 40) best = c; });
    return best;
  }
  function cardText(c) {   // a card as words: its title, then the body without buttons and picture captions
    var h = c.querySelector('h3'), b = c.querySelector('.body') || c, x = b.cloneNode(true);
    Array.prototype.forEach.call(x.querySelectorAll('button, .gotrow, .pg, figure, img, svg, script'), function (n) { n.parentNode.removeChild(n); });
    Array.prototype.forEach.call(x.querySelectorAll('p, li, div, h3, h4, td, th, dt, dd, br'), function (n) { n.parentNode.insertBefore(document.createTextNode(' '), n.nextSibling); });   // blocks run together in textContent
    return cleanCard((h ? h.textContent + '. ' : '') + x.textContent);
  }

  /* ---------- the web demo (window.HUB_DEMO: only the QR web copy, see app.js "the web demo"). I explain the lectures and
     answer questions there, but nothing that questions you: no quizzes, no exams, and of the modes only Lecture and Focus
     (the owner, 2026-12-23: "someone can say to it make me an exam or quiz me"). "Teach me X" becomes "explain X". Four
     gates: typed requests (think), startQuiz / startQuizPool, the modes' buttons (jx-modes.js JX.startMode) and, under
     them all, entering a mode (jx-modes.js enter), which also silences the rest of that step (demoSilence). ---------- */
  var DEMO = !!window.HUB_DEMO, DEMO_URL = 'https://t.me/X_studylevel/1', DEMO_MODES = /^(lecture|focus)$/, demoMute = 0;
  var DEMO_ASK = new RegExp([
    '\\b(quiz|quizz|quizzes|mcqs?|flash ?cards?)\\b',
    '\\b(test|examine|exam|grill|drill|assess) (me|us)\\b|\\btest my (knowledge|memory|understanding)\\b|\\bask me\\b.*\\b(questions?|mcqs?)\\b',
    '\\b(make|give|create|generate|prepare|set|build|write|send|start|begin|run|try|open|want|wanna|lets do|let us do|can we do)\\b(?: (?:me|us|an?|the|my|some|another|more|few|\\d+|mock|practice|sample|short|quick|full|real|mini|ebe|ospe|final|osce))* ' +
      '(exams?|questions?|mcqs?|mock|(?:mock|practice|sample|short|quick|full|mini|final) tests?)\\b(?! (?:traps?|tips?|points?|facts?|hooks?|yield|dates?|days?|time|schedule)\\b)',
    '\\bmock (exams?|tests?)\\b',
    '\\b(recall|examiner|osce|skill ?lab|socratic|feynman|first principles?|boss (?:mode|battle|fight|level)|emergency mode|clinical (?:cases?|mode|scenarios?)|(?:a|another|new|random) (?:case|patient)|case (?:study|studies|scenarios?)|tutor)\\b'
  ].join('|'));
  function demoChips() { return lectureHere() ? ['Read this card out loud', 'Teach me this lecture', 'Lecture mode'] : ['What should I study?', 'Teach me the stomach', 'What is H. pylori?', 'Focus for 25 minutes']; }
  var DEMO_LINK = ' <a class="jv-link jv-demo" href="' + DEMO_URL + '" target="_blank" rel="noopener">Download the full app</a>';
  function demoNo(what) {   // the reply when the demo can't do it: what it is, what I can do here, and the full app
    demoMute = 0;
    reply((what || 'Quizzes and exams are') + ' in the full app. In this web demo I explain your lectures and answer your questions. To be quizzed and examined, get the full app.', null, DEMO_LINK);
    setChips(demoChips());
    return true;
  }
  function demoSilence() { demoMute = 1; setTimeout(function () { demoMute = 0; }, 0); }   // what a blocked mode says next, in the same step, is not shown
  /* and 10 messages to me in all (the owner: "add msgs aswell like 10 msgs"), kept on that browser like the demo's minutes.
     Every message counts: typed, spoken, or a chip or button that says something for you. The box shows how many are left. */
  var DEMO_MSGS = 10, DEMO_MKEY = 'lx-web-demo-msgs';
  function demoLeft() { var n = 0; try { n = +localStorage.getItem(DEMO_MKEY) || 0; } catch (e) {} return Math.max(0, DEMO_MSGS - n); }
  function demoPlace() { var l = demoLeft(); input.placeholder = l ? 'Ask me · ' + l + (l === 1 ? ' free message' : ' free messages') + ' left' : 'Your ' + DEMO_MSGS + ' free messages are used'; }
  function demoSpend(text) {   // one of the demo's messages; true when they are all used (and the reply is given instead)
    var l = demoLeft();
    if (!l) {
      addLine('u', text); demoMute = 0;
      reply('That was all ' + DEMO_MSGS + ' of your free messages in the web demo. To keep talking to me, with no limit, get the full app.', null, DEMO_LINK);
      setChips([]); demoPlace();
      return true;
    }
    try { localStorage.setItem(DEMO_MKEY, String(DEMO_MSGS - l + 1)); } catch (e) {}
    demoPlace();
    return false;
  }
  if (DEMO) demoPlace();

  /* ---------- the quiz ---------- */
  var quiz = null, lastHit = null, history = [], quizN = 0;   // quizN: "10 questions on giardia" (jx-short.js)
  function startQuiz(phrase) {
    if (DEMO) { demoNo('Quizzes are'); return; }
    needExam(function (ok) {
      if (!ok) { reply('I couldn\'t open the question bank. Try again in a moment.'); return; }
      var lec = phrase ? findLecture(phrase) : null, sub = !lec && phrase ? findSubject(phrase) : null, here = lectureHere();
      if (!lec && !sub && !phrase && here) lec = { id: here, title: H.lecTitle(here) };
      var pool = [];
      ((lec ? window.QALL : 0) || window.EXAM || []).forEach(function (s) {   // QALL also has the prelabs' questions (never in the EBE): only when that lecture is asked for
        (s.qs || []).forEach(function (q, i) {
          var lid = q.lk && q.lk[0];
          if (lec ? lid === lec.id : sub ? s.id === sub.id : true) pool.push({ q: q, sid: s.id, qi: i });
        });
      });
      if (phrase && !lec && !sub) { reply('I don\'t have a lecture called "' + phrase + '". Try: quiz me on H. pylori, or quiz me on parasitology.'); return; }
      startQuizPool(pool, lec ? lec.title : sub ? sub.name : 'everything');
    });
  }
  function startQuizPool(pool, what, n) {   // pool: [{q, sid, qi}]; five questions (or n) from it
    if (DEMO) { demoNo('Quizzes are'); return; }
    if (!pool.length) { reply('There are no questions for ' + what + ' yet.'); return; }
    quiz = { qs: shuffle(pool.slice()).slice(0, n || quizN || 5).map(function (x) { var y = {}, k; for (k in x) if (Object.prototype.hasOwnProperty.call(x, k)) y[k] = x[k]; y.q = mixQ(x.q); return y; }), k: 0, right: 0, what: what };
    reply((quiz.qs.length === 1 ? 'One question' : quiz.qs.length + ' questions') + ' on ' + what + '. Answer with the letter, or say skip.', askQ);
  }
  var L = 'ABCDE';
  function askQ() {
    if (!quiz) return;
    var q = quiz.qs[quiz.k].q;
    var text = 'Question ' + (quiz.k + 1) + '. ' + q.q + ' ' + q.o.map(function (o, i) { return L[i] + ': ' + o + '.'; }).join(' ');
    var html = '<b>Q' + (quiz.k + 1) + '.</b> ' + esc(q.q) + '<span class="jv-opts">' + q.o.map(function (o, i) { return '<button type="button" data-jva="' + i + '"><b>' + L[i] + '</b> ' + esc(o) + '</button>'; }).join('') + '</span>';
    addLine('j', '', html)._say = text;
    setChips(['Repeat', 'Skip', 'Stop the quiz']);
    quiz.t0 = Date.now();
    say(text, function () { if (quiz) quiz.t0 = Date.now(); listenIfVoice(); });
  }
  var voiceMode = false;   // you spoke last: Jarvis listens again after a question
  function listenIfVoice() { if (voiceMode && (NATIVE || Rec) && (JXon('cfgAuto') ? JX.cfgAuto() : true)) listen(); }
  log.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-jva]');
    if (b && quiz) { voiceMode = false; shut(); answer(+b.getAttribute('data-jva')); }
    var ab = e.target.closest && e.target.closest('[data-jvar]');
    if (ab) { shut(); JX.arabicOf(ab.getAttribute('data-jvar')); return; }
    var o = e.target.closest && e.target.closest('[data-jvopen]');
    if (o) { var h = o.getAttribute('data-jvopen').split('|'); if (h[1]) H.openHit(h[0], h[1]); else H.openLec(h[0]); }
  });
  var SOUNDS = [['a', 'ay', 'eh', 'hey'], ['b', 'be', 'bee', 'bea'], ['c', 'see', 'sea', 'si', 'cee'], ['d', 'dee', 'de', 'di'], ['e', 'ee', 'eee']],
    ORD = [['1', 'one', 'first'], ['2', 'two', 'second', 'to', 'too'], ['3', 'three', 'third'], ['4', 'four', 'fourth', 'for'], ['5', 'five', 'fifth']];
  function parseAnswer(t, q) {   // which option was said: a letter, a number, or the option's own words
    var n = nameIn(norm(t)).replace(/\b(please|jarvis)\b/g, ' ').replace(/^\s*((i think|i say|i guess|its|it is|the answer is|my answer is|answer|maybe)\s+)+/, '').replace(/^(option|letter|choice|number)\s+/, '').trim();
    var w = n.split(' ').filter(Boolean), i;
    if (w.length && w.length <= 2) {
      for (i = 0; i < 5; i++) if (SOUNDS[i].indexOf(w[0]) >= 0) return i;
      for (i = 0; i < 5; i++) if (ORD[i].indexOf(w[0]) >= 0) return i;
    }
    var best = -1, bs = 0;
    q.o.forEach(function (o, i) { var s = scoreText(words(t), o); if (s > bs) { bs = s; best = i; } });
    return bs >= 0.6 ? best : -1;
  }
  function P(k, v, d) { return JXon('P') ? JX.P(k, v) || d : d; }
  function endMsg(r, n) {
    var s = r + ' out of ' + n, p = r / n;
    return p >= .8 ? P('endGood', { s: s }, 'That\'s the end: ' + s + '. Great work.') : p >= .5 ? P('endOk', { s: s }, 'That\'s the end: ' + s + '. Good work.') : P('endBad', { s: s }, 'That\'s the end: ' + s + '. Read the cards again and try once more.');
  }
  function answer(i) {
    var x = quiz.qs[quiz.k], q = x.q, ok = i === q.a, why = q.w ? ' ' + q.w : '';
    if (ok) quiz.right++;
    if (JXon('record')) JX.record({ kind: 'mcq', key: x.sid + ':' + x.qi, lid: q.lk && q.lk[0], card: q.lk && q.lk[1], ok: ok ? 1 : 0, ms: Date.now() - (quiz.t0 || Date.now()), mode: 'quiz', pick: q.perm ? q.perm[i] : i, ans: q.perm ? q.perm[q.a] : q.a });
    if (H.markQ) H.markQ(x.sid, x.qi, ok);   // a wrong answer joins your Mistakes review, as in the exams
    quiz.k++;
    var msg = (ok ? P('right', null, pick(['Correct.', 'Yes, that\'s right.', 'Spot on.'])) : P('wrong', null, 'Not quite.') + ' It\'s ' + L[q.a] + ': ' + q.o[q.a] + '.') + why;
    var more = quiz.k < quiz.qs.length;
    if (!more) msg += ' ' + endMsg(quiz.right, quiz.qs.length);
    var lk = q.lk;
    if (ok) flash('party', 1400); else flash('warn', 1400, 'Not quite');
    var r = quiz.right, n = quiz.qs.length;
    reply(msg, more ? askQ : null, lk ? ' <button type="button" class="jv-link" data-jvopen="' + esc(lk[0] + '|' + lk[1]) + '">Open the card</button>' : '');
    if (!more) { quiz = null; homeChips(); if (r / n >= .8) flash('party', 2600); if (JXon('onEvent')) JX.onEvent('quizEnd', { right: r, n: n }); after(); }
  }

  /* ---------- the brain ---------- */
  function reply(text, then, extraHtml, kind) {
    if (demoMute) return;
    if (JXon('vet')) text = JX.vet(text);
    if (JXon('arLine')) { var al = JX.arLine(text); if (al) { extraHtml = extraHtml || ''; text = al; } }   // jx-arabic.js: my short lines, when you talk to me in Arabic
       // jx-sense.js: "Opening X." only when X opened
    addLine('j', '', (ARAB.test(text) && JXon('arHtml') ? JX.arHtml(text) : esc(text)) + (extraHtml || ''))._say = text;
    remember('assistant', text);
    say(text, function () { if (then) then(); else if (voiceMode && quiz) listenIfVoice(); after(); }, kind);
  }
  function replyHtml(html, speakText, then, kind) {   // a reply with its own markup (a table, a list): shown as is, spoken as plain words
    if (demoMute) return;
    addLine('j', '', html)._say = speakText;
    remember('assistant', speakText);
    say(speakText, function () { if (then) then(); after(); }, kind);
  }
  function remember(role, text) { history.push({ role: role, content: text }); if (history.length > 12) history.splice(0, history.length - 12); }
  var queue = [];   // "open giardia and then quiz me": what's left to do
  function after() {
    if (!queue.length || quiz || (JXon('busy') && JX.busy())) return;
    var next = queue.shift();
    setTimeout(function () { addLine('u', '↳ ' + next).classList.add('jv-q'); if (quiz || (JXon('mode') && JX.mode())) think(next, next); else thinking(next, next, function () { think(next, next); }); }, 250);
  }
  // his name, the ways it's typed (zeno, Z.E.N.O.) and misheard, and his first name: one word for the rest of the code
  function nameIn(t) {
    return String(t || '').replace(/\bz[. -]{0,2}e[. -]{0,2}n[. -]{0,2}o\b\.?/g, 'jarvis').replace(/\b(zeenoh?|zenno|xeno|xino|zino|zinno|zen oh|jervis|jarvi)\b/g, 'jarvis').replace(/\bzenos\b/g, 'jarvis')
      .replace(/^(hey|hi|hello|ok|okay) (zero|zen|zena|seno|sino|xena|senor|travis)\b/, '$1 jarvis').replace(/^(who is|whos|who are|what is|whats) zero$/, '$1 jarvis');   // the mic often hears "zero"
  }
  function hear(text) {   // something you said or typed
    stopListen();
    if (DEMO && String(text || '').trim() && demoSpend(String(text).trim())) return;   // the web demo: 10 messages
    var said0 = text; if (JXon('dropHello')) text = JX.dropHello(text);   // jx-chat.js: "صباح الخير، اشرحلي المعدة"
    var ar = JXon('fromArabic') ? JX.fromArabic(text) : null;   // jx-arabic.js: Arabic (or Arabic in English letters) → the same request in English
    if (ar) text = ar;
    if (window.JX) JX.rawNow = text;
    quizN = 0;
    if (JXon('shortForms') && !(quiz && text.split(/\s+/).length < 3)) text = JX.shortForms(text);   // jx-short.js: "ttt of PUD", "s/s" (never a quiz answer)
    var t = nameIn(norm(text)); t = /^(hey |ok |okay )?jarvis$/.test(t) ? '' : t.replace(/^(hey |ok |okay )?jarvis (?!stands? |means? |(?:meaning|acronym|full form)$|is |was |sucks?$)/, '').trim();
    if (JXon('beforeHear')) JX.beforeHear(text);   // after a mode's chat has ended: a new chat
    if (editing) endEdit();
    var ul = addLine('u', said0);
    if (ARAB.test(said0)) ul.setAttribute('dir', 'auto');
    ul._raw = said0; ul._st = { h: history.slice(), hit: lastHit, ents: window.JX && JX.ctx && JX.ctx.ents ? JX.ctx.ents.slice() : [], intent: window.JX && JX.ctx ? JX.ctx.intent : null };   // how things stood, if this line is edited later
    remember('user', said0);
    voiceMode = pane.getAttribute('data-heard') === 'voice'; pane.removeAttribute('data-heard');
    shut();
    if (JXon('fix')) t = JX.fix(t);
    queue = [];
    JX.saidNow = { said: said0, t: t };   // jx-chat.js reads your own words, not the translation
    var parts = JXon('split') && !quiz && !(JXon('mode') && JX.mode() && JX.mode().nosplit) ? JX.split(t) : [t];
    if (parts.length > 1) { JX.saidNow = null; queue = parts.slice(1); addLine('j', '', '<small class="jx-qnote">I\'ll do ' + parts.length + ' things, in order: ' + parts.map(esc).join(' → ') + '</small>'); }
    if (JXon('onEvent')) JX.onEvent('heard');
    var first = parts[0], raw0 = parts.length > 1 ? parts[0] : text;
    if (quiz || !first || (JXon('mode') && JX.mode()) || (JXon('pending') && JX.pending())) { think(first, raw0); return; }   // answers in a quiz or a mode: no pause
    var u0 = ''; try { u0 = JXon('understand') ? JX.understand(first, raw0) : ''; } catch (e) {}
    if (!u0) { think(first, raw0); return; }   // hello, thanks, stop: no pause
    thinking(first, raw0, function () { think(first, raw0); });
  }
  function has(t, re) { return re.test(t); }
  // the last thing opened or answered, again: "open it", "open it again", "open that one", "reopen", "show me", "bring it back up", "take me back there"
  var REOPEN = /^(?:(?:(?:re)?open|show(?: me)?)(?: (?:it|that|this|the)(?: (?:one|card|lecture|page))?)?|bring (?:it|that|this)(?: one)?)(?: up| back(?: up)?)?(?: again)?$|^(?:take me|go)(?: back)? there(?: again)?$/;
  function think(t, raw) {
    if (!t) { if (JXon('onlyFaces') && JX.saidNow && JX.onlyFaces(JX.saidNow.said)) return; reply('Yes?'); return; }
    if (DEMO && !quiz) {   // the web demo: "teach me X" is explained, quizzes and exams are in the full app
      var tm = t.match(/^(?:please |can you |could you )?(?:teach|tutor) (?:me|us)(?: about| on)?\s+(.+)$/);
      if (tm) { t = 'explain ' + tm[1]; raw = t; if (JX.saidNow) JX.saidNow.t = t; }
      if (DEMO_ASK.test(t)) { demoNo(); return; }
    }
    if (quiz && JXon('interrupt')) { try { if (JX.interrupt(t, raw)) return; } catch (e) { if (window.console) console.error(e); } }   // a question mid-quiz (jx-sense.js)
    if (!quiz && JXon('think')) { try { if (JX.think(t, raw)) return; } catch (e) { if (window.console) console.error(e); flash('error', 1800); } }
    think0(t, raw);
  }
  function think0(t, raw) {   // the first brain: what jx-brain.js leaves to it
    if (has(t, /^(stop|cancel|quiet|shut up|be quiet|enough|never mind|nevermind)\b/)) {
      if (quiz) { var r = quiz.right, k = quiz.k; quiz = null; homeChips(); reply('Quiz stopped. You got ' + r + ' of ' + k + '.'); }
      else { shut(); queue = []; setState('idle'); }
      return;
    }
    if (quiz) {
      if (has(t, /^(repeat|again|say (it|that) again|what was the question|pardon)\b/)) { askQ(); return; }
      if (has(t, /^(skip|next|pass|i dont know|dont know|no idea)\b/)) {
        var x0 = quiz.qs[quiz.k], q0 = x0.q; quiz.k++;
        if (JXon('record')) JX.record({ kind: 'mcq', key: x0.sid + ':' + x0.qi, lid: q0.lk && q0.lk[0], card: q0.lk && q0.lk[1], ok: 0, ms: 0, mode: 'quiz', skip: 1 });
        var more = quiz.k < quiz.qs.length; reply('The answer was ' + L[q0.a] + ': ' + q0.o[q0.a] + '.' + (more ? '' : ' ' + endMsg(quiz.right, quiz.qs.length)), more ? askQ : null); if (!more) { quiz = null; homeChips(); } return;
      }
      if (has(t, /^(stop the quiz|end the quiz|stop quiz|end quiz|im done|finish)\b/)) { think0('stop'); return; }
      var a = parseAnswer(t, quiz.qs[quiz.k].q);
      if (a >= 0) { answer(a); return; }
      reply('Say a letter from A to E, or skip.', listenIfVoice); return;
    }
    var m;
    if ((m = t.match(/^(?:quiz|test|ask|drill)(?: me)?(?: some)?(?: questions)?(?: (?:on|about|in|from))?(?: the)?\s*(.*)$/))) {
      var ph = m[1].replace(/\b(lecture|questions?)\b/g, '').trim();
      if (/^(this|this one|it|this lecture)$/.test(ph)) ph = '';
      if (!ph && !lectureHere() && JXon('askBack')) {
        var subs = (H.cat() || []).map(function (s) { return s.name; });
        JX.askBack('On what? Pick a subject, or say everything.', subs.concat(['Everything']), function (i, txt) { startQuiz(i < 0 ? txt : i >= subs.length ? '' : subs[i]); });
        return;
      }
      startQuiz(ph); return;
    }
    if (has(t, /^(help|what can you do|commands|how do (i|you) use you)\b/)) {
      reply('Ask me about any topic: what is Shigella, how is Giardia diagnosed, compare Campylobacter and H. pylori, which organisms are urease positive. Or say: teach me Entamoeba, recall my weak topics, lecture mode, start a clinical case, examine me, make me a random exam, focus for 25 minutes, exam emergency, what should I study, show my dashboard. You can chain them: open Giardia and then quiz me.');
      setChips(['Teach me Giardia', 'Compare Shigella and Salmonella', 'What should I study?', 'Start a clinical case']);
      return;
    }
    if (has(t, /^(hi|hello|hey|good (morning|afternoon|evening)|yo|sup|whats up)\b/) && t.split(' ').length <= 4) { var nm = myName(); reply(pick(['Hello', 'Hi', 'At your service']) + (nm ? ', ' + nm : '') + '. What are we studying?'); return; }
    if (has(t, /^(thanks|thank you|cheers|nice|great|cool)\b/) && t.split(' ').length <= 4) { reply(pick(['You\'re welcome.', 'Any time.', 'My pleasure.'])); return; }
    if (has(t, /^(what time|whats the time|time)\b/)) { reply('It\'s ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + '.'); return; }
    if (has(t, /^(what day|whats the date|what is the date|date today|todays date)\b/)) { reply('Today is ' + new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' }) + '.'); return; }
    if (has(t, /(how many|my) (star )?(orbs|coins)|my level|my xp|my stats/)) { var s = H.stats(); reply(s ? 'You have ' + s.coins.toLocaleString() + ' star orbs, you\'re level ' + s.level + ' with ' + s.xp.toLocaleString() + ' XP, and you\'ve finished ' + s.lecsDone + ' of ' + s.lecs + ' lectures.' : 'Rewards are off here.'); return; }
    if (has(t, /^(continue|resume|where was i|where did i (stop|leave off)|carry on|pick up where)/)) { var last = H.last(); if (last) { reply('Opening ' + H.lecTitle(last) + '.'); H.openLec(last); } else reply('You haven\'t opened a lecture yet. Say: open the stomach.'); return; }
    if (has(t, /what should i (study|do|read)|what next|whats next|study plan|recommend/)) { var nx = H.nextLec(); if (nx) { reply('Next up: ' + nx.title + ', ' + nx.left + ' card' + (nx.left === 1 ? '' : 's') + ' left. Say open it, or quiz me on it.'); lastHit = { lid: nx.id }; } else reply('You\'ve finished every lecture. Try a mock exam: say open exams.'); return; }
    var faq = appHelp(t);
    if (faq) { reply(faq); return; }
    var here = lectureHere();
    if (here && has(t, /^(read|read (this|the|me the|me this|it)( card)?|whats on (this|the) card|read the card|read this card)( out loud)?$/)) { var c = cardHere(); if (c) reply((JXon('spotInfo') && JX.spotInfo(c.id) || '') + ' ' + cardText(c), null, '', / out loud$/.test(t) ? 'tap' : ''); else reply('I can\'t find a card on the screen.'); return; }
    if (here && has(t, /^(next card|next one|next|go on|keep going)$/)) { var c1 = cardHere(), nxt = c1 && c1.nextElementSibling; while (nxt && !(nxt.classList.contains('chunk') && nxt.id)) nxt = nxt.nextElementSibling; if (nxt) { nxt.scrollIntoView({ block: 'start', behavior: 'smooth' }); reply(cardText(nxt)); } else reply('That was the last card of this lecture.'); return; }
    if (here && has(t, /^(previous card|go back a card|last card|back a card)$/)) { var c2 = cardHere(), pv = c2 && c2.previousElementSibling; while (pv && !(pv.classList.contains('chunk') && pv.id)) pv = pv.previousElementSibling; if (pv) { pv.scrollIntoView({ block: 'start', behavior: 'smooth' }); reply(cardText(pv)); } else reply('This is the first card.'); return; }
    if (here && has(t, /^(got it|mark (it|this|this card)( as)? (done|read)|done|tick it|i got it)$/)) { var c3 = cardHere(), g = c3 && c3.querySelector('[data-got]'); if (g && !c3.classList.contains('done')) { g.click(); reply('Ticked.'); } else reply('That card is already ticked.'); return; }
    var t2 = t.replace(/\bplease\b/g, ' ').replace(/\s+/g, ' ').trim();
    if (has(t2, REOPEN)) {   // "open it", "open it again", "reopen that", "bring it back up", "take me back there"
      if (!lastHit) { reply('Open what? Say a lecture or a subject, like: open the stomach.'); return; }
      if (lastHit.key && !/\blecture\b/.test(t2)) H.openHit(lastHit.lid, lastHit.key); else H.openLec(lastHit.lid);   // "open the lecture again": the whole lecture
      reply('Here it is.'); return;
    }
    if ((m = t.match(/^(open|go to|show(?: me)?|take me to|start|launch)\s+(?:the\s+)?(.+?)(?:\s+again)?$/))) { if (openPlace(m[2])) return; if (/^(open|go to|take me to)$/.test(m[1])) { openMiss(m[2]); return; } }
    if (has(t, /^(surprise me|random lecture|any lecture)$/)) { openPlace('a random lecture'); return; }
    if (has(t, /^(back|go back)$/)) { H.back(); reply('Done.'); return; }
    if (JXon('gate')) { try { if (JX.gate(t, raw)) return; } catch (e) { if (window.console) console.error(e); } }   // jx-intent.js: a command or a word that isn't about the lectures is never searched; unsure → ask
    answerQ(t, raw);
  }
  var HELP = [   // questions about the app itself: [words that must all be there (any of each group), the answer]
    [[['orb', 'orbs', 'coins', 'coin'], ['get', 'earn', 'make', 'win', 'more', 'how']], 'You earn star orbs by finishing lectures (tick every card), passing Q bank levels and finishing mock exams. Better scores pay more, and a finished update gift waits for a Claim tap.'],
    [[['xp', 'level', 'rank', 'levels'], ['get', 'earn', 'up', 'how', 'work']], 'XP comes with every reward: lectures, Q bank levels and exams. It never goes down, and your level and rank grow with it.'],
    [[['shop', 'theme', 'themes', 'frame', 'frames', 'banner', 'look', 'looks'], ['buy', 'get', 'how', 'change', 'wear', 'equip', 'use']], 'Open the shop from the star orbs at the top. Buy an item with star orbs, then wear it from Loadout. Themes change the whole app, and ZENO looks change my orb.'],
    [[['ebe', 'mock'], ['what', 'how', 'work', 'exam', 'start']], 'The EBE is a timed mock exam of text MCQs from your lectures, marked like the real one. Say start the EBE, or open Exams; you can review every answer after. Want your own numbers? Tell me: 8 para and the rest random.'],
    [[['ospe'], ['what', 'how', 'work', 'is']], 'The OSPE tab has picture spotting and the prelabs. Its questions for GIT are still on the way.'],
    [[['q bank', 'qbank', 'question bank', 'stars', 'star', 'bank'], ['how', 'work', 'pass', 'levels', 'what']], 'Pick a subject, then one lecture or all of them mixed. Each has endless banks with three levels. Pass a level for its star; three stars complete a bank. Every answer shows why.'],
    [[['link', 'sync', 'devices', 'device', 'phone', 'pc', 'laptop'], ['link', 'sync', 'progress', 'move', 'transfer', 'other']], 'Go to Profile, then Link your devices. Your progress, looks and star orbs then follow you between phone and PC.'],
    [[['reminder', 'reminders', 'countdown', 'date', 'dates'], ['exam', 'set', 'add', 'how']], 'Open the Study home, then When are your exams, and set the dates. You get a countdown and reminders, and I plan around them.'],
    [[['dark', 'light', 'night'], ['mode', 'theme']], 'Tap the moon at the top to switch between light and dark.'],
    [[['update', 'updates', 'new', 'version'], ['what', 'whats', 'check', 'latest']], 'Open the Release center in the menu to see what\'s new and check for updates.']
  ];
  function appHelp(t) {
    var n = ' ' + norm(t) + ' ';
    if (JXon('findEnts') && JX.findEnts(n.trim()).length || JXon('titleWord') && n.trim().split(' ').some(function (w) { return JX.titleWord(w) && !/^(?:exams?|points?|start|clear)$/.test(w); })) return null;   // "how does an ulcer look": about the lectures, not the looks in the shop
    for (var i = 0; i < HELP.length; i++) {
      if (HELP[i][0].every(function (grp) { return grp.some(function (w) { return n.indexOf(' ' + w + ' ') >= 0; }); })) return HELP[i][1];
    }
    return null;
  }
  function openPlace(p) {
    var tabs = [[/^(home|subjects?|study|lectures)$/, 'tab', 'study', 'Your subjects.'], [/^(exams?|mock exams?|ebe|mock ebe|the exam)$/, 'tab', 'exam', 'The exams.'], [/^(?:custom|my own|my custom)(?: mock)? exams?$/, 'cx', '', 'Your own exam. Pick how many questions, and how many from each subject.'], [/^(q ?bank|question bank|questions)$/, 'tab', 'qbank', 'The question bank.'],
      [/^(ospe|pictures|prelabs?)$/, 'tab', 'ospe', 'The OSPE.'], [/^(written|written questions)$/, 'tab', 'written', 'The written questions.'], [/^(shop|store|item shop)$/, 'nav', 'shop', 'The shop.'], [/^(profile|my profile)$/, 'nav', 'profile', 'Your profile.'],
      [/^(updates|whats new|release center)$/, 'nav', 'updates', 'What\'s new.'], [/^(jarvis|assistant)$/, 'tab', 'jarvis', 'I\'m right here.'], [/^(reminders?|exam reminders?)$/, 'nav', 'remind', 'Your reminders.']];
    for (var i = 0; i < tabs.length; i++) if (tabs[i][0].test(p)) { if (tabs[i][1] === 'tab') H.tab(tabs[i][2]); else if (tabs[i][1] === 'cx') H.customExam(); else H.nav(tabs[i][2]); reply(tabs[i][3]); return true; }
    var ORD = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, '1st': 1, '2nd': 2, '3rd': 3, '4th': 4, '5th': 5, '6th': 6, last: -1 };
    var one = /^(a|an|any|some|one)\s/.test(p) || /\b(random|any|surprise me|whatever)\b/.test(p);
    var nm = p.match(/\b(?:lecture|lec|lesson|number|no)\s*(\d{1,2})\b/), ow = p.match(/\b(first|second|third|fourth|fifth|sixth|1st|2nd|3rd|4th|5th|6th|last)\b/);
    var num = nm ? +nm[1] : ow ? ORD[ow[1]] : 0;
    var bare = p.replace(/^(a|an|any|some|one)\s+/, '').replace(/\b(random|any|one|surprise me|whatever|the|my)\b/g, ' ')
      .replace(/\b(lectures?|lessons?|lec|topics?|number|no|of|from|in|on|for)\b/g, ' ').replace(/\b\d{1,2}\b/g, ' ')
      .replace(/\b(first|second|third|fourth|fifth|sixth|1st|2nd|3rd|4th|5th|6th|last)\b/g, ' ').replace(/\s+/g, ' ').trim();
    if (one || num || /\blectures?\b/.test(p)) {   // "a random biochemistry lecture", "biochemistry lecture 2", "any lecture"
      var sb = bare ? findSubject(bare) : null;
      if (!bare && num) { var hereL = lectureHere(); if (hereL) sb = (H.cat() || []).filter(function (x) { return x.lectures.some(function (y) { return y.id === hereL; }); })[0] || null; }
      if (sb || (!bare && one)) {
        var pool = lectures().filter(function (x) { return !sb || x.sid === sb.id; });
        var where = sb ? sb.name : 'your subjects';
        if (!pool.length) { reply(where + ' has no lectures yet. ' + (sb ? 'Its lectures come in a later update.' : '')); return true; }
        var pickL;
        if (num) {
          pickL = num === -1 ? pool[pool.length - 1] : pool[num - 1];
          if (!pickL) { reply(where + ' has ' + pool.length + ' lecture' + (pool.length === 1 ? '' : 's') + '. Say a number from 1 to ' + pool.length + '.'); return true; }
        } else {
          var dn = (H.progress && H.progress().done) || {};
          var left = pool.filter(function (x) { return !x.cards || (dn[x.id] || 0) < x.cards; });
          pickL = pick(left.length ? left : pool);
        }
        H.openLec(pickL.id); lastHit = { lid: pickL.id };
        reply(num ? 'Opening ' + where + ' lecture ' + (num === -1 ? pool.length : num) + ': ' + pickL.title + '.'
          : 'Opening a random ' + (sb ? sb.name + ' ' : '') + 'lecture: ' + pickL.title + '.');
        return true;
      }
    }
    var l = findLecture(bare || p);
    if (l) { H.openLec(l.id); lastHit = { lid: l.id }; reply('Opening ' + l.title + '.'); return true; }
    var s = findSubject(bare || p);
    if (s) { H.openSub(s.id); reply(s.name + '.'); return true; }
    return false;
  }
  function openMiss(p) {   // "open <something I can't find>": a card by its title, or say so (never a random fact)
    needSearch(function () {
      var q = words(p), hit = window.SEARCH && window.SEARCH.filter(function (c) { return scoreText(q, c[2]) >= 0.99; })[0];
      if (hit) { lastHit = { lid: hit[0], key: hit[1] }; H.openHit(hit[0], hit[1]); reply('Opening the card: ' + hit[2] + '.'); return; }
      var subs = (H.cat() || []).filter(function (x) { return x.lectures.length; }).map(function (x) { return x.name; });
      reply('I couldn\'t find "' + p + '" to open. Try a lecture or subject name, or say: open a random lecture.');
      setChips(['Open a random lecture'].concat(subs.slice(0, 3).map(function (x) { return 'Open ' + x; })));
    });
  }
  var CTX = {}, LABELS = /\b(Memory hook|Exam trap|Clinical|Doctor's tip):/g;   // the build's callout labels: not part of what a card is about ("hooks" is not a memory hook)
  function lecCtx(lid) {   // a lecture's own name and nicknames: its cards seldom repeat them ("the infective stage of Enterobius")
    if (!CTX[lid]) { var l = lectures().filter(function (x) { return x.id === lid; })[0]; CTX[lid] = words((l ? l.title : '') + ' ' + (ALIAS[lid] || '')); }
    return CTX[lid];
  }
  function searchCards(t, n) {   // the cards that best match the words, best first
    var q = words(t);
    if (!q.length || !window.SEARCH) return [];
    return window.SEARCH.map(function (c) {
      var title = scoreText(q, c[2]), tw = words(c[3].replace(LABELS, ' ')), cx = lecCtx(c[0]), own = 0, ctx = 0;
      q.forEach(function (w) {
        if (tw.some(function (x) { return wordsMatch(w, x); })) own++;
        else if (cx.some(function (x) { return wordsMatch(w, x); })) ctx++;   // only the lecture's name has it: nearly as good
      });
      var body = (own + 0.7 * ctx) / q.length;
      return { c: c, s: body + title * 0.6 - (/[:?]\s*$/.test(c[2]) ? 0.8 : 0) };   // quiz cards (a question as the title) come last
    }).filter(function (x) { return x.s >= 0.5; }).sort(function (a, b) { return b.s - a.s; }).slice(0, n || 4);
  }
  var lastQ = '';
  function answerQ(t, raw) {
    lastQ = t;
    setState('search');
    needSearch(function () {
      var hits = searchCards(t, 4);
      if (curState === 'search') setState('idle');
      if (aiOn()) { var bh = JXon('studyHits') ? JX.studyHits(t) : []; askAI(raw, bh.length ? bh : hits); return; }
      answerFree(t, hits);
    });
  }
  function answerFree(t, hits) {
    var lec = words(t).length <= 3 ? findLecture(t, true) : null;
    if (lec && scoreText(words(t), lec.title) < 0.99) lec = null;   // only when the question names just the lecture ("what is giardia"), not "taenia hooks"
    if (lec) {   // "what is giardia": the lecture's own summary
      needJs('lectures/' + lec.id + '.js', function () { return !!(window.LEC && LEC[lec.id]); }, function (ok) {
        var d = ok && el('div', '', LEC[lec.id]), b = d && d.querySelector('.big3');
        if (!b) { lec = null; answerFree2(t, hits); return; }
        var h3 = b.querySelector('h3'); if (h3) h3.parentNode.removeChild(h3);
        lastHit = { lid: lec.id };
        Array.prototype.forEach.call(b.querySelectorAll('p, li'), function (n) { n.appendChild(document.createTextNode(' ')); });
        var pl = points(b.textContent);
        replyHtml(ansCard(lec.title, 'Lecture in short', pl, '<button type="button" class="jv-link" data-jvopen="' + esc(lec.id + '|') + '">Open the lecture</button>', 'in the lecture'), ansSay(lec.title + ', in short', pl));
      });
      return;
    }
    answerFree2(t, hits);
  }
  function answerFree2(t, hits) {
    if (JXon('study') && JXon('know') && !(answerFree2.k === t)) {   // jx-find.js: the card that fits the question best, or an honest "not in your lectures"
      JX.know(function () { needExam(function () { if (JX.study(t, { last: true })) return; if (JX.nothingToFind && JX.nothingToFind(t)) { reply('I don\'t have an answer for that one, and I don\'t want to show you a random card. Tell me the topic, or ask me what to study.'); setChips(['What should I study?', 'My plan for today', 'Help']); return; } answerFree2.k = t; answerFree2(t, hits); answerFree2.k = ''; }); });
      return;
    }
    needSearch(function () {
      hits = hits || searchCards(t, 4);
      if ((!hits.length || hits[0].s < 0.8) && JXon('retrieve')) {   // jx-graph.js: the same question with synonyms and the graph's names (BM25)
        var g = JX.retrieve(t);
        if (g) {
          lastHit = { lid: g.l.id, key: g.k };
          var pg = points(g.c.x);
          replyHtml(ansCard(g.c.t.replace(/[:\s]+$/, ''), H.lecTitle(g.l.id) + ' · matched: ' + g.why.slice(0, 4).join(', '), pg, '<button type="button" class="jv-link" data-jvopen="' + esc(g.l.id + '|' + g.k) + '">Open the card</button>'), ansSay(g.c.t.replace(/[:\s]+$/, ''), pg));
          return;
        }
      }
      if (!hits.length) { reply(P('unknown', null, 'I don\'t know that one from your lectures.') + ' Try other words, or say help.'); return; }
      if (hits[0].s < 0.8) {   // only half the words matched, and not in a title: a guess would be a random fact
        var near = hits.slice(0, 3).map(function (x) { return x.c[2].replace(/[:?\s]+$/, ''); }).filter(function (x, i, a) { return a.indexOf(x) === i; });
        reply('I\'m not sure what you mean. ' + (near.length ? 'The closest things in your lectures are ' + near.join(', ') + '. Tap one, or ask in other words.' : 'Try other words, or say help.'));
        setChips(near.concat(['Help']).slice(0, 4));
        return;
      }
      var h = hits[0].c;
      lastHit = { lid: h[0], key: h[1] };
      var pf = points(h[3].replace(new RegExp('^' + h[2].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*'), ''));
      var inT = words(h[2]); pf = askedFirst(pf, words(t).filter(function (w) { return w.length > 3 && !inT.some(function (x) { return wordsMatch(w, x); }); }));
      replyHtml(ansCard(h[2].replace(/[:\s]+$/, ''), H.lecTitle(h[0]), pf, '<button type="button" class="jv-link" data-jvopen="' + esc(h[0] + '|' + h[1]) + '">Open the card</button>'), ansSay(h[2].replace(/[:\s]+$/, ''), pf));
    });
  }

  /* ---------- AI (creator only, own key; phone: native, PC: the local server) ---------- */
  function aiPossible() { return H.isMe() && (NATIVE ? !!SSApp.jvAsk : LOCAL); }
  var aiReady = null;
  function aiOn() {
    if (!aiPossible()) return false;
    if (NATIVE) return !!(SSApp.jvHasKey && SSApp.jvHasKey());
    return aiReady === true;
  }
  if (aiPossible() && !NATIVE) fetch('/jarvis/status', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { aiReady = !!j.ready; }).catch(function () { aiReady = false; });
  var aiLine = null, aiText = '', aiSaid = 0, aiBusy = false;
  function aiContext(hits, q) {
    var here = lectureHere(), c = here && cardHere(), parts = [];
    if (JXon('aboutMe') && /\b(i|im|ive|me|my|mine|myself|exams?|ospe|ebe|plan|ready|score|scores|marks?|weak|weakest|progress|left|behind|days?|week)\b/.test(norm(q))) {
      try { parts.push('About the student (their own progress in this app, not lecture facts): ' + JX.aboutMe()); } catch (e) {}
    }
    if (here) parts.push('The student has this lecture open: ' + H.lecTitle(here) + (c ? '. The card on screen: ' + cardText(c) : ''));
    hits.forEach(function (h) { parts.push('Card "' + h.c[2] + '" (lecture: ' + H.lecTitle(h.c[0]) + '): ' + cleanCard(h.c[3]).slice(0, 1400)); });
    return parts.join('\n\n');
  }
  var aiBack = null, aiCard = null;   // aiBack: just talking (jx-chat.js), and what he says himself when the AI can't; aiCard: the card this answer came from
  function askAI(raw, hits, talk) {
    if (aiBusy) { reply('One moment, I\'m still answering.'); return; }
    aiBusy = true; aiText = ''; aiSaid = 0; aiBack = talk || null; aiCard = null;
    if (JX.saidNow && ARAB.test(JX.saidNow.said)) raw = JX.saidNow.said;   // Arabic goes as you wrote it, so the answer comes back in Arabic
    setState('think');
    aiLine = addLine('j', '…');
    var body = { name: myName() || '', context: talk ? '' : aiContext(hits, raw), history: history.slice(0, -1).slice(talk ? -12 : -8), question: raw, chat: !!talk };
    if (hits[0]) { lastHit = { lid: hits[0].c[0], key: hits[0].c[1] }; if (hits[0].s >= 0.8) aiCard = lastHit; }
    if (NATIVE && talk) body.question = TALKNOTE + raw;   // the phone's AI app has its own instructions, written for lecture questions
    if (NATIVE) { SSApp.jvAsk(JSON.stringify(body)); return; }
    fetch('/jarvis/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) {
      if (!r.ok || !r.body) return r.text().then(function (x) { throw new Error(x || ('HTTP ' + r.status)); });
      var rd = r.body.getReader(), dec = new TextDecoder();
      function pump() { return rd.read().then(function (p) { if (p.done) { aiDone(); return; } aiChunk(dec.decode(p.value, { stream: true })); return pump(); }); }
      return pump();
    }).catch(function (e) { aiErr(e.message); });
  }
  var TALKNOTE = '[Just talking, not a lecture question. Your name is ZENO. Answer like a warm, quick friend, in the language and dialect of the message (Egyptian Arabic in Arabic letters when it is Arabic), one to three short sentences, about whatever they bring up. Do not steer back to studying unless they do. You are an AI: do not pretend to have a body or to see live news.]\n';
  function aiChunk(t) {   // more of the answer: show it, and speak each finished sentence while the rest arrives
    if (!aiLine) return;
    aiText += t; aiLine.textContent = aiText;
    log.scrollTop = log.scrollHeight;
    var m = /^[^]*[.!?](?=\s)/.exec(aiText.slice(aiSaid));   // up to the last finished sentence
    if (m && m[0].length > 30) { queueSay(m[0]); aiSaid += m[0].length; }
  }
  var sayQ = [], saying = false;
  function queueSay(t) { sayQ.push(t); if (!saying) nextSay(); }
  function nextSay() { var t = sayQ.shift(); if (!t) { saying = false; if (!aiBusy) setState('idle'); return; } saying = true; say(t, nextSay, 'long'); if (pane.hidden) { sayQ = []; saying = false; } }
  function aiDone() {
    aiBusy = false;
    var rest = aiText.slice(aiSaid).trim();
    if (rest) queueSay(rest);
    if (aiText) remember('assistant', aiText);
    if (!aiText && aiBack) { aiErr('empty'); return; }
    aiBack = null;
    if (aiCard && aiLine) aiLine.insertAdjacentHTML('beforeend', ' <button type="button" class="jv-link" data-jvopen="' + esc(aiCard.lid + '|' + aiCard.key) + '">Open the card</button>');
    if (aiLine && aiText) { aiLine._say = aiText; act(aiLine); }   // the streamed text replaced its buttons
    aiLine = null;
    if (!saying) setState('idle');
  }
  function aiErr(msg) {
    aiBusy = false;
    if (aiLine) { aiLine.parentNode.removeChild(aiLine); aiLine = null; }
    var m = String(msg || ''), back = aiBack; aiBack = null;
    if (back && !/^4\d\d\b|auth|rate|credit/i.test(m)) { setState('idle'); back(); return; }   // just talking: he answers in his own words (but a key or credit problem is said, or you'd never know)
    flash('error', 1800);
    if (m === 'nojarvis') { reply('AI answers need the ZENO app on this phone. For now, here is what your lectures say.'); answerFree(lastQ); return; }
    if (m === 'nokey') { reply('The ZENO app has no Claude key yet. Open it and paste the key. For now, from your lectures:'); answerFree(lastQ); return; }
    reply(/credit/i.test(m) ? 'Your Claude account has no credit left, so the AI can\'t answer. Add some at platform.claude.com, under Billing.' : /401|auth|key/i.test(m) ? 'My AI key isn\'t working. Check it in my settings.' : /429|rate|overloaded|529/i.test(m) ? 'The AI is busy right now. Try again in a minute.' : /network|connect|resolve|timeout|offline/i.test(m) ? 'I can\'t reach the AI. Check the internet.' : 'The AI didn\'t answer (' + m.slice(0, 80) + ').');
  }
  function aiSettings() {
    if (NATIVE) {   // the phone: the key lives in the Jarvis app, so both Jarvises share it
      if (SSApp.jvHasKey()) { SSApp.jvSetKey(''); reply('Opening the ZENO app. Paste your Claude key there.'); }
      else reply('AI answers come from the ZENO app. Install it on this phone, then paste your Claude key in it.');
      return;
    }
    fetch('/jarvis/status', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      aiReady = !!j.ready;
      var mine = /saved on this PC/.test(j.how || '');
      // a box of my own: prompt() doesn't open in every window, and it shows the key in clear
      var s = JX.sheet('jx-key', 'AI answers', '<p><b>' + (j.ready ? 'On' : 'Off') + '</b> <span class="jx-muted">(' + esc(j.how || '') + ')</span></p>' +
        '<label for="jx-key-in">Claude API key</label><input id="jx-key-in" type="password" autocomplete="off" spellcheck="false" placeholder="sk-ant-...">' +
        '<p class="jx-key-say" role="status" aria-live="polite"></p>' +
        '<p class="jx-row"><button type="button" class="jx-go" data-jxkey="save">Save</button>' + (mine ? ' <button type="button" class="linkish jx-bad" data-jxkey="forget">Remove the saved key</button>' : '') + '</p>' +
        '<p class="jx-muted jx-foot">It stays on this PC and is only sent to Claude. Each AI answer uses a little of your Claude credit.</p>');
      var box = s.querySelector('#jx-key-in'), tell = s.querySelector('.jx-key-say'), busy = false;
      function send(k) {
        if (busy) return; busy = true;
        fetch('/jarvis/key', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: k }) }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (j2) {
          box.value = ''; aiReady = !!j2.ready; JX.closeSheet();
          reply(k ? (j2.ready ? 'Key saved. Say anything to me to try it.' : 'I saved the key, but the AI isn\'t ready: ' + j2.how + '.') : j2.ready ? 'I removed the saved key. The AI is still on through ' + j2.how + '.' : 'AI answers are off. I\'ll answer by myself.');
        }).catch(function () { busy = false; tell.textContent = 'I couldn\'t save that. Is the app\'s server still running?'; });
      }
      function save() {
        var k = box.value.trim();
        if (!/^sk-ant-\S{20,}$/.test(k)) { tell.textContent = k ? 'That doesn\'t look like a whole Claude key. It starts with sk-ant-.' : 'Paste your key first.'; box.focus(); return; }
        if (/^sk-ant-admin/.test(k)) { tell.textContent = 'That is an Admin key. ZENO needs a normal API key.'; box.focus(); return; }
        send(k);
      }
      s.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-jxkey]'); if (b) { if (b.getAttribute('data-jxkey') === 'save') save(); else send(''); } });
      box.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); save(); } });
      box.focus();
    }).catch(function () { reply('The local server doesn\'t have ZENO AI. Update GIT Study.exe.'); });
  }

  /* ---------- what the v3.1 files use (window.JXCORE) ---------- */
  window.JXCORE = {
    H: H, NATIVE: NATIVE, REC: !!Rec, el: el, esc: esc, norm: norm, pick: pick, shuffle: shuffle, mixQ: mixQ, words: words, scoreText: scoreText, cleanCard: cleanCard, firstWords: firstWords, points: points, ptsCut: ptsCut, askedFirst: askedFirst, ansCard: ansCard, ansSay: ansSay, arBtn: arBtn, quizSize: function (n) { quizN = n > 0 ? Math.min(n, 30) : 0; }, ptsMax: ptsMax,
    needJs: needJs, needSearch: needSearch, needExam: needExam, lectures: lectures, findLecture: findLecture, findSubject: findSubject,
    askAI: askAI, appHelp: appHelp, noLabel: function () { whyNext = ''; clearThinking(); }, menu: menu, sayLine: sayLine, lastSay: lastSay, lineText: lineText, act: act, startEdit: startEdit, rewind: rewind,
    pane: pane, log: log, btn: btn, modebar: modebar, addLine: addLine, setChips: setChips, homeChips: homeChips, setState: setState, flash: flash, state: function () { return curState; },
    reply: reply, replyHtml: replyHtml, say: say, shut: shut, listen: listen, stopListen: stopListen, listenIfVoice: listenIfVoice, voiceOn: speakerOn, speakerOn: speakerOn, setSpeaker: setSpeaker, speakable: speakable, isVoice: function () { return voiceMode; },
    hear: hear, nameIn: nameIn, aiOn: aiOn, think0: think0, open: open, close: close, answerQ: answerQ, searchCards: searchCards, lastHit: function () { return lastHit; }, inPage: inPage, lectureHere: lectureHere, cardHere: cardHere, cardText: cardText,
    demo: DEMO, demoModes: DEMO_MODES, demoNo: demoNo, demoSilence: demoSilence, demoLeft: demoLeft, demoMsgs: DEMO_MSGS,
    startQuiz: startQuiz, startQuizPool: startQuizPool, quizOn: function () { return !!quiz; }, askQ: function () { if (quiz) askQ(); },
    quizNow: function () { return quiz && quiz.qs[quiz.k] ? { k: quiz.k, n: quiz.qs.length, q: quiz.qs[quiz.k].q, key: quiz.qs[quiz.k].sid + ':' + quiz.qs[quiz.k].qi } : null; }, parseAnswer: parseAnswer, setLastHit: function (h) { lastHit = h; },
    clearQueue: function () { queue = []; }, forget: function () { history.length = 0; }, after: after, REOPEN: REOPEN, aiPossible: aiPossible, aiSettings: aiSettings, refreshLook: refreshLook, orbHtml: orbHtml, placeBtn: placeBtn, MODES: MODES
  };

  /* ---------- the phone app calls these ---------- */
  window.Jarvis = {
    open: function (cmd) { open(!cmd); if (cmd) hear(cmd); },
    mountPage: mountPage, leaving: leaving,   // from the phone Jarvis app: "quiz me on giardia"
    partial: function (t) { pane.setAttribute('data-heard', 'voice'); heardPart(t); },
    heard: function (t) { pane.setAttribute('data-heard', 'voice'); heard(t); },
    listenEnd: listenEnd,
    said: said, noArabic: noArabic,
    aiChunk: aiChunk, aiDone: aiDone, aiErr: aiErr,
    event: function (type, data) { if (JXon('onEvent')) JX.onEvent(type, data); },
    look: function () { refreshLook(); }
  };
  if (Rec) {   // the browser's recognizer: mark what it heard as spoken, so a quiz keeps listening
    var heard0 = heard;
    heard = function (t) { pane.setAttribute('data-heard', 'voice'); heard0(t); };
  }
  setState('idle');
})();
