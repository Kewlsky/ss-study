/* ZENO makes an exam and opens it (loaded after jx-chat.js, so an order for an exam is read before anything else).
   "make me a random exam", "20 questions, 8 para and the rest random", "5 anatomy the rest random", "3 4 2 1 2 4 5 3",
   "exam on para and micro", "an exam without pharma", "5 from each subject", "another exam", "start the ebe",
   "اعملي امتحان 8 بارا والباقي عشوائي". read() turns the words into {n, sub}; app.js H.makeExam deals it and opens question 1
   (the same exam as Exams › Custom exam). A word it doesn't know means it isn't an order for an exam ("make me an exam plan",
   "my exam is on Monday", "exam tips"), and the message goes on to the rest of ZENO as before. */
(function () {
  'use strict';
  var C = window.JXCORE, JX = window.JX;
  if (!C || !JX || !JX.think || !C.H || !C.H.makeExam) return;
  var H = C.H, AR = /[\u0600-\u06FF]/, LEAST = 20, USUAL = 50, MOST = 200, lastN = 0;   // LEAST: anything shorter is a quiz, not an exam (the owner). No number said: a random one, LEAST to USUAL (any: 1, roll())

  /* ---------- 1. the words ---------- */
  var LEX = {}, ID = {};
  function put(code, list) { list.split(' ').forEach(function (w) { LEX[w] = code; }); }
  put('f', 'please pls plz can could would will you u ya zeno jarvis me us for a an the of with and to it its that this in on about from by i id im like just only so now then yk bro hey hi hello ok okay let is are be up out has have having where which containing including includes contains contain include subject subjects lectures lecs text mixed mix fully go ahead one ones some also too all there thing possible if my medicine kind sort than etc put exactly them they should must were was module git sure ur your as');
  put('x', 'exam exams exm exma exame examm eaxm exem examen mock mocks');
  put('xt', 'test tests');
  put('v', 'make mke maek create generate build prepare start begin give gimme want wanna need do run try set take get write design lets launch');
  put('o', 'open');
  put('q', 'question questions q qs ques quest qustion qustions questin questins mcq mcqs mark marks');
  put('r', 'random randomly randomized randomised rand rndm randm randomm radnom ranodm any anything everything whatever whichever surprise');
  put('rr', 'rest others other remaining remainder left else');
  put('t', 'total totally altogether overall');
  put('z', 'without except excluding exclude no not minus skip besides but dont');
  put('l', 'each every per apiece');
  put('e', 'ebe');
  put('e2', 'real official actual full');
  put('n', 'new fresh');
  put('a', 'another again same repeat');
  put('c', 'custom customized customised own personalized personalised');
  put('z10', 'short quick small mini little'); put('z30', 'medium'); put('z50', 'long big large huge');
  // Egyptian Arabic (after fold(): one alef, ه for ة, ي for ى and ئ, و for ؤ)
  put('f', 'من في فيه فيها علي عن مع و يا زينو لو سمحت ممكن تقدر انا لي ليا يكون يبقي يبقوا بس ده دي هو كله كلها كلهم مواد ماده كده بقي اللي واحد طب حيويه حاجه كل يكونوا فضلك');
  put('x', 'امتحان امتحانات اختبار اكزام اكزامات موك'); put('xt', 'تست');
  put('v', 'اعمل اعملي اعمللي اعملنا تعمل تعملي تعمللي عمل هات هاتلي هاتلنا اديني ديني عايز عايزه عاوز عاوزه محتاج محتاجه ابدا ابدالي نبدا يلا جهز جهزلي حضر حضرلي حط حطلي خليه نفسي طلع طلعلي');
  put('o', 'افتح افتحه افتحهولي افتحلي'); put('q', 'سوال اسيله اساله سواله'); put('r', 'عشوايي عشواييه عشوايه عشوائي رندوم راندوم راندم اي'); put('rr', 'باقي بقيه تانيين');
  put('t', 'مجموع مجموعهم اجمالي'); put('z', 'غير بدون ماعدا عدا الا بلاش'); put('n', 'جديد جديده'); put('a', 'تاني كمان نفس'); put('e2', 'حقيقي'); put('z10', 'صغير قصير سريع'); put('z50', 'كبير طويل');
  var NUM = { zero: 0, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, hundred: 100,
    'تلاته': 3, 'ثلاثه': 3, 'اربعه': 4, 'خمسه': 5, 'خمس': 5, 'سته': 6, 'سبعه': 7, 'تمانيه': 8, 'تمن': 8, 'تسعه': 9, 'عشره': 10, 'عشر': 10, 'خمستاشر': 15, 'عشرين': 20, 'تلاتين': 30, 'اربعين': 40, 'خمسين': 50, 'ميه': 100 };
  var SUBJ = { ana: 'anatomy', phy: 'physiology', phys: 'physiology', hist: 'histology', bio: 'biochemistry', para: 'parasitology', parasite: 'parasitology', parasites: 'parasitology', path: 'pathology', com: 'community', comm: 'community' };
  [['anatomy', 'تشريح اناتومي اناتوميا'], ['physiology', 'فسيولوجي فسيولوجيا فسيو فيسيولوجي فيسيو فيزيو'], ['histology', 'هستولوجي هستو هيستو هيستولوجي انسجه'], ['biochemistry', 'بايو بيو بايوكيمستري بيوكيمستري بايوكيم بيوكيم كيميا'],
    ['microbiology', 'ميكرو مايكرو ميكروبيولوجي'], ['parasitology', 'بارا باراسيتولوجي براسيتولوجي طفيليات'], ['pathology', 'باثو باثولوجي'], ['pharmacology', 'فارما فارماكولوجي فارماكو ادويه'], ['community', 'كوميونيتي كوميونتي كميونتي كوميو مجتمع']
  ].forEach(function (x) { x[1].split(' ').forEach(function (w) { SUBJ[w] = x[0]; }); });

  function fold(s) {
    return String(s || '').toLowerCase().replace(/[’']/g, '').replace(/[\u064B-\u0652\u0640\u0621]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى|ئ/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و')
      .replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x660); }).replace(/(\d)(?=[a-z\u0600-\u06FF])/g, '$1 ').replace(/([a-z\u0600-\u06FF])(?=\d)/g, '$1 ')
      .replace(/[^a-z0-9%\u0600-\u06FF]+/g, ' ').replace(/[؟،؛]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function subs() { return (H.cat() || []).filter(function (s) { return !window.EXAM || window.EXAM.some(function (e) { return e.id === s.id && (e.qs || []).length; }); }); }
  function subjOf(w) {   // "para", "parasitology", "بارا" → the subject's id here
    w = SUBJ[w] || w; var l = H.cat() || [], i, f;
    if (w === 'his') return null;
    for (i = 0; i < l.length; i++) if (l[i].id === w) return l[i].id;
    for (i = 0; i < l.length; i++) { f = String(l[i].name).toLowerCase().split(' ')[0]; if (w.length >= 3 && f.indexOf(w) === 0) return l[i].id; }
    for (i = 0; i < l.length; i++) { f = String(l[i].name).toLowerCase().split(' ')[0]; if (w.length >= 6 && near(w, f)) return l[i].id; }
    return null;
  }
  function near(a, b) {   // at most two letters wrong ("anatomey", "parasitolgy")
    var p = [], c, i, j; if (Math.abs(a.length - b.length) > 2 || a.slice(0, 3) !== b.slice(0, 3)) return false;
    for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) { c = [i]; for (j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
    return p[b.length] <= 2;
  }
  function has1(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function tok(w) {   // one word → {c: its kind, v: a number, id: a subject}
    if (/^\d+$/.test(w)) return { c: 'N', v: +w };
    if (has1(NUM, w)) return { c: 'N', v: NUM[w] };
    if (has1(LEX, w)) return { c: LEX[w] };
    var id = subjOf(w); if (id) return { c: 'S', id: id };
    if (AR.test(w)) {   // و، ف، ال، لل، بال، ب، ل at the front
      var m = w.replace(/^[وف](?=.{3})/, ''), l = [m, m.replace(/^(?:بال|لل|ال)(?=.{2})/, ''), m.replace(/^[بل](?=.{3})/, '')];
      for (var i = 0; i < l.length; i++) if (l[i] !== w) { var t = has1(NUM, l[i]) || has1(LEX, l[i]) || subjOf(l[i]) || /^\d+$/.test(l[i]) ? tok(l[i]) : null; if (t) return t; }
    }
    return { c: '?', w: w };
  }

  /* ---------- 2. the order ---------- */
  var NOT = /^(?:what|whats|how|why|when|where|which|who|whos|is|are|does|did|explain|describe|define|tell|remind|quiz|compare|examine|test|if|because|my|the exam|do (?:i|you|we|they)|i (?:have|had|got|ve|took|did|failed|passed)|ive|im)\b(?! about (?:a|an|another)\b)/;
  function read(said) {   // → what to make, or null: not an order for an exam
    var s = fold(said).replace(/(?:من |ل)?كل ماده/g, ' each ').replace(/\b(?:leave out|do not include|dont include|remove)\b/g, 'without').replace(/\bin all\b/g, 'total').replace(/\b\d+ (exams|mocks|tests)\b/g, '$1').replace(/\s+/g, ' ').trim();   // one exam at a time
    if (!s || s.length > 220 || /%/.test(s)) return null;
    s = s.replace(/^(?:(?:hey|hi|hello|ok|okay|so|and|now|then|please|zeno|jarvis|bro|يا|زينو) )+/, '').replace(/^(?:what|how) about /, 'make ');
    var m;
    if (/^(?:resume|continue|finish|go back to|back to|return to|carry on(?: with)?|كمل|نكمل) (?:(?:my|the|this|last|old|ال) ?)*(?:unfinished )?(?:mock |custom )?(?:exam|mock|ebe|امتحان|الامتحان|امتحاني)$/.test(s)) return { kind: 'resume' };
    if (NOT.test(s) || /\bto test\b/.test(s)) return null;
    var w = s.split(' '), T = w.map(tok), n = {}, i, j;
    T.forEach(function (t) { n[t.c] = (n[t.c] || 0) + 1; });
    var x = n.x || n.e || n.xt, order = n.v || n.r || n.rr || n.N || n.S || n.n || n.a || n.e2 || n.z10 || n.z30 || n.z50 || /^an? /.test(s);
    if (/\b(?:ospe|osce)\b/.test(s)) return n.v && (/\bospe\b/.test(s)) && T.every(function (t) { return t.c !== '?' || /^ospes?$/.test(t.w); }) ? { kind: 'ospe' } : null;
    if (n['?']) return x ? topic(s, T, n) : null;
    var pairs = 0; for (i = 0; i < T.length; i++) if (T[i].c === 'N') { for (j = i + 1; j < T.length && /^(?:f|q)$/.test(T[j].c); j++); if (T[j] && T[j].c === 'S') pairs++; }
    if (!(x && order) && !(pairs && (n.rr || n.r)) && pairs < 2) return null;   // "8 para and the rest random" needs no "exam"
    if (n.c && !(n.N || n.S || n.r || n.rr || n.z)) return n.v ? { kind: 'custom' } : null;
    if (n.o && !n.v && !(n.N || n.S || n.r || n.rr || n.n || n.a || n.z)) return null;   // "open the exam", "open mock exam": the Exams tab
    return plan(T, n);
  }
  function plan(T0, n) {
    var T = [], own = [], lead = T0.filter(function (t) { return t.c === 'N' || t.c === 'S'; })[0], ownBy = {}, no = {}, loose = [], total = null, rest = null, each = null, i, k, t;
    T0.forEach(function (t, i) { if (t.c === 'f' || t.c === 'v' || t.c === 'o' || t.c === 'c' || t.c === 'n' || t.c === 'xt' || t.c === 'x' && !(T.length && T[T.length - 1].c === 'N')) return; T.push(t); });
    // without: every subject after it, until something else
    for (i = 0; i < T.length; i++) if (T[i].c === 'z') { for (k = i + 1; k < T.length && (T[k].c === 'S' || T[k].c === 'q' || T[k].c === 'z'); k++) if (T[k].c === 'S' && !(T[k + 1] && T[k + 1].c === 'N')) { no[T[k].id] = 1; T[k].c = '-'; } T[i].c = '-'; }
    T = T.filter(function (t) { return t.c !== '-'; });
    // numbers that aren't a subject's: "30 question exam", "total 20", "12 random", "5 each"
    for (i = 0; i < T.length; i++) {
      if (T[i].c !== 'N') continue;
      var nx = T[i + 1], q = nx && nx.c === 'q', af = q ? T[i + 2] : nx, pv = T[i - 1], a = af && af.c, b = pv && pv.c;
      if (a === 'l' || b === 'l') { each = T[i].v; T[i].c = '-'; }
      else if (a === 't' || b === 't') { total = T[i].v; T[i].c = '-'; }
      else if (a === 'x') { total = T[i].v; T[i].c = '-'; }
      else if (n.S && (a === 'r' || a === 'rr') && (b !== 'S' || lead.c === 'N')) { rest = T[i].v; T[i].c = '-'; }
    }
    T = T.filter(function (t) { return t.c !== '-' && t.c !== 'x'; });
    var seq = T.filter(function (t) { return t.c === 'N' || t.c === 'S' || t.c === 'q' || t.c === 'r' || t.c === 'rr'; }), nums = seq.filter(function (t) { return t.c === 'N'; }), ns = seq.filter(function (t) { return t.c === 'N' || t.c === 'S'; }), S = ns.filter(function (t) { return t.c === 'S'; });
    function set(id, v) { if (!has1(ownBy, id)) own.push(id); ownBy[id] = v; }
    if (!S.length && nums.length >= 3) {   // "3 4 2 1 2 4 5 3": in the order the subjects are listed
      if (seq[0].c === 'N' && seq[1] && seq[1].c === 'q') { total = nums[0].v; nums.shift(); }
      subs().forEach(function (s, i) { if (i < nums.length) set(s.id, nums[i].v); });
      return done({ list: Math.min(nums.length, subs().length) });
    }
    var first = ns[0], last = ns[ns.length - 1], after;
    if (first && first.c === 'S') {   // "para 8, anatomy 5"; but "para and micro, 30 questions" and "anatomy and 8 para"
      after = last.c === 'N' || nums.length >= S.length;
      if (last.c === 'N' && S.length > nums.length) { total = total == null ? last.v : total; ns.pop(); after = nums.length > 1; }
    }
    else if (first && S.length && nums.length === S.length + 1 && last.c === 'N') {   // "20: para 8, anatomy 5", or "8 para, 5 anatomy, 20"
      var sum = 0; nums.forEach(function (t) { sum += t.v; });
      after = seq[seq.length - 1].c !== 'q' && first.v >= sum - first.v;
    }
    for (i = 0; i < ns.length; i++) {
      t = ns[i];
      if (t.c === 'S') { if (after && ns[i + 1] && ns[i + 1].c === 'N') { set(t.id, ns[i + 1].v); i++; } else loose.push(t.id); }
      else if (!after && ns[i + 1] && ns[i + 1].c === 'S') { set(ns[i + 1].id, t.v); i++; }
      else total = total == null ? t.v : total;
    }
    return done({});

    function done(o) {
      var sub = {}, sum = 0, size = n.z10 ? LEAST : n.z30 ? 30 : n.z50 ? 50 : 0, all = subs().map(function (s) { return s.id; });
      loose = loose.filter(function (id) { return !has1(ownBy, id) && !no[id]; });
      if (each != null) { (loose.length ? loose : all).forEach(function (id) { if (!has1(ownBy, id) && !no[id]) set(id, each); }); loose = []; if (own.length < all.length && !n.rr) all.forEach(function (id) { if (!has1(ownBy, id)) no[id] = 1; }); }
      own.forEach(function (id) { sub[id] = ownBy[id]; sum += ownBy[id]; });
      all.forEach(function (id) { if (no[id] && !has1(ownBy, id)) sub[id] = 0; });
      var asked = own.length || loose.length || Object.keys(no).length || total != null || size || n.rr;
      if (!asked && (n.e || n.e2) && !n.r) return { kind: 'make', ebe: 1 };
      if (n.e && !own.length && !loose.length && total == null) return { kind: 'make', ebe: 1 };
      if (!asked && n.a) return n.r ? { kind: 'make', sub: sub, any: 1 } : { kind: 'make', same: 1 };
      if (total != null && rest != null) rest = null;
      if (own.length && !loose.length) {
        var others = n.rr || n.r || rest != null || total != null && total > sum;
        if (!others) all.forEach(function (id) { if (!has1(sub, id)) sub[id] = 0; });
        var n1 = !others ? sum : rest != null ? sum + rest : total != null ? Math.max(total, sum) : 0, up = n1 && n1 < LEAST ? 1 : 0;
        if (!n1) return { kind: 'make', sub: sub, any: 1 };
        if (up && after && own.length === 1 && !others) sub[own[0]] = LEAST;   // "para exam 10 questions": 20 of Parasitology
        else if (up && !others) all.forEach(function (id) { if (!has1(ownBy, id) && !no[id]) delete sub[id]; });   // "8 para 5 anatomy": the other 7 come at random
        return { kind: 'make', sub: sub, n: Math.max(n1, LEAST), up: up };
      }
      if (loose.length) {   // only the ones you named
        if (!n.rr) all.forEach(function (id) { if (!has1(sub, id) && loose.indexOf(id) < 0) sub[id] = 0; });
        var m = total != null ? Math.max(total, sum) : rest != null ? sum + rest : size, m0 = m; if (!m) return { kind: 'make', sub: sub, any: 1, only: loose };
        m = Math.max(m, LEAST);
        if (loose.length === 1 && !n.rr) sub[loose[0]] = m - sum;
        return { kind: 'make', sub: sub, n: m, only: loose, up: m > m0 ? 1 : 0 };
      }
      var n2 = total != null ? total : size; if (!n2 && total == null) return { kind: 'make', sub: sub, any: 1 };
      return { kind: 'make', sub: sub, n: Math.max(n2, LEAST), up: n2 < LEAST ? 1 : 0 };
    }
  }
  function topic(s, T, n) {   // "an exam on giardia", "exam on para lec 3": one lecture or one topic, asked here in the chat
    if (!n.x && !n.e && !/^(?:make|create|generate|build|prepare|give)\b.*\btests? (?:on|about)\b/.test(s)) return null;   // "the test for giardia" is how it's diagnosed
    var m = s.match(/\b(?:on|about|from|for|in)\s+(?!.*\b(?:on|about|from)\b)(.+)$|(?:^| )(?:في|علي|عن|من)\s+(.+)$/), p = m && (m[1] || m[2]), k = 0, l;
    T.forEach(function (t) { if (t.c === 'N' && !k) k = t.v; });
    var lec = s.match(/\blec(?:ture)? (\d+)\b/), sid = null;
    if (lec) { T.forEach(function (t) { if (t.c === 'S') sid = t.id; }); l = sid && lecNo(sid, +lec[1]); return l ? { kind: 'topic', p: l.title, n: k === +lec[1] ? 0 : k } : null; }
    if (!p || s.replace(p, '').trim().split(' ').some(function (w) { return tok(w).c === '?'; })) return null;   // "findings on exam in giardia"
    p = p.replace(/^(?:the|a|an) /, '').replace(/ (?:please|pls|now|and open it)$/, '');
    if (/^this (?:lecture|lec|one|card)$/.test(p)) return C.lectureHere() ? { kind: 'topic', p: 'this lecture', n: k } : null;
    if (AR.test(p) || p.split(' ').length > 5 || /\b(?:plan|schedule|date|tips?|mode|results?|scores?|monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|today|week|month|day|days)\b/.test(s)) return null;
    if (C.findLecture(p) || JX.findEnts && JX.findEnts(p).length) return { kind: 'topic', p: p, n: k };
    return JX.know && !(JX.allEnts && JX.allEnts().length) ? { kind: 'topic', p: p, n: k, look: 1 } : null;   // my knowledge isn't loaded yet: look again then
  }
  function lecNo(sid, k) { var r = null; (H.cat() || []).forEach(function (s) { if (s.id === sid) r = s.lectures.filter(function (l) { return !/prelab/i.test(l.id + l.title); })[k - 1] || null; }); return r; }

  /* ---------- 3. making it ---------- */
  function name(id) { var r = id; (H.cat() || []).forEach(function (s) { if (s.id === id) r = s.name; }); return r; }
  function qs(n, ar) { return ar ? n + (n > 2 && n < 11 ? ' أسئلة' : ' سؤال') : n + (n === 1 ? ' question' : ' questions'); }
  function told(x, r, ar) {   // what's in it, in one line
    var own = [], sum = 0, open = 0, less = [];
    r.subs.forEach(function (s) { var v = x.sub && x.sub[s.id]; if (v == null) open++; else if (v > 0) { var g = Math.min(v, s.room); own.push(g + (ar ? ' من ' : ' ') + s.name); sum += g; if (v > s.room) less.push(s.name + (ar ? ' فيها ' + s.room + ' بس' : ' only has ' + s.room)); } });
    var left = r.n - sum, one = own.length === 1 && !left, h;
    if (one) h = ar ? qs(r.n, 1) + '، كلهم ' + own[0].replace(/^\d+ من /, '') : qs(r.n) + ', all ' + own[0].replace(/^\d+ /, '');
    else if (!own.length) h = ar ? qs(r.n, 1) + ' عشوائي من ' + (open === r.subs.length ? 'كل المواد' : open + ' مواد') : r.n + ' random ' + (r.n === 1 ? 'question' : 'questions') + ' from ' + (open === r.subs.length ? 'all ' + open + ' subjects' : open + ' subjects');
    else h = qs(r.n, ar) + (ar ? ': ' : ', ') + own.join(ar ? ' و' : ' + ') + (left ? (ar ? ' و' : ' + ') + left + (ar ? ' عشوائي' : ' random') : '');
    if (!less.length && x.n > r.n) less.push(ar ? 'أكتر عدد ينفع هنا ' + r.n : 'that\'s the most it can have');
    return h + '.' + (less.length ? ' (' + less.join(', ') + '.)' : '');
  }
  function roll(x) {   // no number said: a random length, and never the same one twice in a row
    var y = { kind: 'make', sub: {}, only: x.only }, sum = 0, room = 0, k, i, one = null, lo, hi;
    for (k in x.sub) if (has1(x.sub, k)) y.sub[k] = x.sub[k];
    (window.EXAM || []).forEach(function (s) { var v = y.sub[s.id], r = (s.qs || []).length; if (!r) return; if (v == null) { room += r; one = one == null ? s.id : ''; } else sum += Math.min(v, r); });
    hi = Math.min(MOST, sum + room, Math.max(USUAL, sum + 20)); lo = Math.min(hi, Math.max(LEAST, sum + 5));
    for (i = 0; i < 8; i++) { y.n = lo + Math.floor(Math.random() * (hi - lo + 1)); if (y.n !== lastN) break; }
    if (one) y.sub[one] = y.n - sum;   // one subject only
    return y;
  }
  function make(x, ar) {
    if (x.same && H.examNow() && H.examNow().free) x = { any: 1, sub: {} };   // "another exam" after a random one: a new random one
    if (x.any) x = roll(x);
    var r = H.makeExam(x); if (r && r.n) lastN = r.n;
    if (!r) { C.reply(ar ? 'مفيش أسئلة امتحان هنا لسه.' : 'There are no exam questions here yet.'); return; }
    if (r.over) { C.reply(ar ? 'أكتر حاجة 200 سؤال، وإنت طلبت ' + r.over + '. قلل الأرقام شوية.' : '200 questions at most: you asked for ' + r.over + '. Give me smaller numbers.'); return; }
    if (r.few) { C.reply(ar ? 'كده ' + r.few + ' بس، والامتحان على الأقل ' + LEAST + ' سؤال. زود الأرقام شوية.' : 'That\'s only ' + r.few + ' questions, and an exam needs at least ' + LEAST + '. Give me bigger numbers, or say quiz me.'); return; }
    if (r.none) { C.reply(ar ? 'كده الامتحان فاضي. عايز كام سؤال؟' : 'That leaves no questions. How many do you want?'); return; }
    C.reply(r.ebe ? (ar ? 'الـ EBE مفتوح قدامك: ' + qs(r.n, 1) + ' بنفس أرقام الامتحان الحقيقي. بالتوفيق!' : 'Your EBE is open: ' + qs(r.n) + ', with the real numbers. Good luck!')
      : (ar ? 'امتحانك مفتوح قدامك، ' : 'Your exam is open: ') + told(r.x, r, ar) + (x.up ? (ar ? ' (خليته ' + r.n + ': أقل من كده يبقى quiz مش امتحان.)' : ' (I made it ' + r.n + ': anything shorter is a quiz, not an exam.)') : '') + (ar ? ' بالتوفيق!' : ' Good luck!'));
    C.homeChips();
    if (!C.inPage() && !C.pane.hidden) setTimeout(function () { if (H.cur().t === 'exam' && !C.speakerOn()) C.close(); }, 2600);   // the chat over the page goes away, so the question can be read
  }
  var asked = null;   // the order waiting for "replace the unfinished one?"
  function reply2(s) {   // the answer to that: 0 a new one, 1 the old one, -1 something else
    return /^(?:1|yes|yeah|yep|sure|ok|okay|new|new exam|new one|a new one|replace(?: it)?|make a new one|do it|امتحان جديد|جديد|واحد جديد|ايوه|اه|ماشي)$/.test(s) ? 0 : /^(?:2|no|nope|old|old one|the old one|finish(?: the old one| it)?|continue(?: it)?|resume(?: it)?|keep it|اكمل القديم|كمل القديم|القديم|لا)$/.test(s) ? 1 : -1;
  }
  function run(x, said, t, raw) {
    var ar = AR.test(said);
    if (x.look) { JX.know(function () { x = read(said); if (x && !x.look) run(x, said, t, raw); else if (!th(t, raw)) C.think0(t, raw); }); return; }
    if (C.demo) { C.demoNo('Exams are'); return; }
    if (x.kind === 'topic') { C.quizSize(Math.max(3, x.n || 10)); C.reply(ar ? 'ده موضوع واحد، فهسألك فيه هنا.' : 'That\'s one topic, so I\'ll ask you right here.'); C.think0('quiz me on ' + x.p, 'quiz me on ' + x.p); return; }
    C.needExam(function (ok) {
      if (!ok) { C.reply(ar ? 'معرفتش أفتح بنك الأسئلة. جرب تاني كمان شوية.' : 'I couldn\'t open the question bank. Try again in a moment.'); return; }
      if (x.kind === 'ospe') { H.tab('exam'); C.reply(ar ? 'الـ OSPE له صفحته هنا في Exams. أنا بعمل امتحانات الـ MCQ بس.' : 'The OSPE has its own page here in Exams. The exams I make are text MCQs.'); return; }
      if (x.kind === 'custom') { H.customExam(); C.reply(ar ? 'اختار عدد الأسئلة، أو قولي مثلا: 8 بارا والباقي عشوائي.' : 'Choose your numbers here, or tell me, like: 8 para and the rest random.'); return; }
      var now = H.examNow();
      if (x.kind === 'resume') { if (now && now.open) { H.resumeExam(); C.reply(ar ? 'كمل من هنا: جاوبت ' + now.done + ' من ' + now.n + '.' : 'Here it is: ' + now.done + ' of ' + now.n + ' answered.'); } else C.reply(ar ? 'مفيش امتحان مفتوح. أعملك واحد؟ قولي: امتحان عشوائي.' : 'You have no unfinished exam. Say: make me a random exam.'); return; }
      if (now && now.open && now.done) {   // never thrown away without asking
        asked = { x: x, ar: ar };
        JX.askBack(ar ? 'عندك امتحان لسه مخلصش (' + now.done + ' من ' + now.n + '). أعمل واحد جديد مكانه؟' : 'You have an unfinished exam (' + now.done + ' of ' + now.n + ' answered). Replace it with a new one?', ar ? ['امتحان جديد', 'أكمل القديم'] : ['New exam', 'Finish the old one'], function (i) { if (i < 0) return false; decide(i); });
        return;
      }
      make(x, ar);
    });
  }

  function decide(i) {
    var a = asked; asked = null; if (!a) return;
    if (i === 0) make(a.x, a.ar); else { H.resumeExam(); C.reply(a.ar ? 'تمام، كمل من هنا.' : 'Okay, here it is.'); }
  }

  /* ---------- 4. before the rest of ZENO ---------- */
  function said(t, raw) { var n = JX.saidNow; return n && n.t === t ? n.said : raw || t; }
  function hit(t, raw) {   // an order for an exam, now? In the Examiner and the clinical cases, no: there I only examine
    var md = JX.mode && JX.mode(); if (md && md.scope === 'exam') return null;
    var x = read(said(t, raw)); return x;
  }
  var th = JX.think;
  JX.think = function (t, raw) {
    if (asked && !(JX.pending && JX.pending())) asked = null;
    var i = asked && t ? reply2(fold(said(t, raw))) : -1;
    if (i >= 0) { JX.cancelPending(); C.homeChips(); decide(i); return true; }   // "New exam" here is the answer, not one more order
    var x = !C.quizOn() && t ? hit(t, raw) : null;
    if (!x) return th(t, raw);
    if (JX.pending && JX.pending()) JX.cancelPending();
    if (JX.mode && JX.mode() && JX.mode().id !== 'focus') JX.leaveMode(true);
    run(x, said(t, raw), t, raw); return true;
  };
  var it0 = JX.interrupt;
  JX.interrupt = function (t, raw) {   // in the middle of a chat quiz: the quiz ends, the exam opens
    var x = hit(t, raw); if (!x || !/exam|mock|ebe|امتحان/.test(fold(said(t, raw)))) return it0 ? it0.apply(JX, arguments) : false;
    C.think0('stop', 'stop'); run(x, said(t, raw), t, raw); return true;
  };
  var sp0 = JX.split;
  JX.split = function (t) { return hit(t, t) ? [t] : sp0 ? sp0.apply(JX, arguments) : [t]; };   // "make a random exam and open it" is one job
  var un0 = JX.understand;
  JX.understand = function (t, raw) { return hit(t, raw) ? 'Making your exam' : un0 ? un0.apply(JX, arguments) : ''; };
  JX.makeExam = { read: read, fold: fold };
})();
