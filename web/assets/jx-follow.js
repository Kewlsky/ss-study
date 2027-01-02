/* ZENO follows what you do (the last of his files, after jx-make.js). The owner: "i told ZENO open a random lecture then i closed it
   my self then i said again ... i want it to understand wht iam doing".
   1. The trail: every page that opens or closes, and whether you did it or I did.
   2. "again", "do it again", "another one": the last thing you asked for, once more (another random lecture, the lecture you closed,
      one more exam), or the last answer. Jokes and facts keep their own "another one" (jx-chat.js).
   3. "the lecture I just closed", "what I was reading": a real lecture's name, inside any request ("quiz me on what I just read");
      "go back to what I was doing" opens it. "Quiz me" right after you close a lecture is about that lecture.
   4. "what am I doing?", "where am I?", "what did I just close?": from the trail. */
(function () {
  'use strict';
  var C = window.JXCORE, JX = window.JX;
  if (!C || !JX || !JX.think || !C.H) return;
  var H = C.H, KEY = 'jx-follow', AR = /[\u0600-\u06FF]/, MIN = 60e3, KEEP = 12;
  var S = (function () { try { var v = JSON.parse(localStorage.getItem(KEY) || 'null'); return v && v.v === 1 && Array.isArray(v.trail) ? v : null; } catch (e) { return null; } })() || { v: 1, trail: [], cmd: null };
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function now() { return Date.now(); }
  function fold(s) { return JX.makeExam && JX.makeExam.fold ? JX.makeExam.fold(s) : String(s || '').toLowerCase(); }

  /* ---------- 1. the trail ---------- */
  var touched = 0, asked = 0, order = 0, askedAt = 0;   // your last tap outside the chat, your last message to me: which came later, and when the message was
  function touch(e) { var t = e.target; if (t && t.closest && t.closest('.jv-pane, .jv-btn, .jv-menu') || C.pane && t && C.pane.contains(t) || C.btn && t && C.btn.contains && C.btn.contains(t)) return; touched = ++order; }
  ['pointerdown', 'click', 'keydown'].forEach(function (k) { document.addEventListener(k, touch, true); });
  window.addEventListener('popstate', function () { touched = ++order; });
  var hb0 = window.hubBack; if (hb0) window.hubBack = function () { touched = ++order; return hb0.apply(window, arguments); };   // the phone's back button
  function who() { return touched > asked || now() - askedAt > 6000 ? 'you' : 'me'; }
  function idOf(c) { return [c.t, c.lid || '', c.sid || '', c.t === 'exam' ? c.v || '' : ''].join('|'); }
  function here() { return S.trail[S.trail.length - 1] || null; }
  function note() {   // the page has changed (jarvis.js calls this each time the app draws a page)
    var c = H.cur && H.cur(); if (!c || !c.t || c.t === 'splash') return;
    var id = idOf(c), p = here(), w = who(), d = H.depth ? H.depth() : 1, tb = H.tabNow ? H.tabNow() : '';
    if (p && p.id === id && !p.end) return;
    if (p && !p.end) { p.end = now(); p.endBy = w; p.left = p.tab !== tb || d > p.d ? 1 : 0; }   // left: it's still open behind this page
    S.trail.push({ id: id, t: c.t, lid: c.lid || '', sid: c.sid || '', v: c.v || '', by: w, at: now(), end: 0, d: d, tab: tb, back: p && d < p.d ? 1 : 0 });   // back: you came here by closing something
    if (S.trail.length > KEEP) S.trail.splice(0, S.trail.length - KEEP);
    if (c.t === 'lecture' && w === 'you' && C.setLastHit) C.setLastHit({ lid: c.lid });   // "open it again" also means a lecture you opened yourself
    save();
  }
  var ev0 = JX.onEvent;
  JX.onEvent = function (type) { var r = ev0 && ev0.apply(JX, arguments); if (type === 'render') { try { note(); } catch (e) {} } return r; };
  var PAGE = { home: 'the Study home', exams: 'the Exams tab', qhome: 'the Q bank', qlecs: 'the Q bank', qsub: 'the Q bank', qplay: 'a Q bank level', shop: 'the shop', sbundle: 'the shop', profile: 'your profile', updates: 'What\'s new', remind: 'your reminders', ospe: 'the OSPE tab', oexam: 'the OSPE exam', wtest: 'the written test', jarvis: 'my page' };
  var PAGE_AR = { home: 'الصفحة الرئيسية', exams: 'صفحة الامتحانات', exam: 'صفحة الامتحان', qhome: 'بنك الأسئلة', qlecs: 'بنك الأسئلة', qsub: 'بنك الأسئلة', qplay: 'بنك الأسئلة', shop: 'المتجر', sbundle: 'المتجر', profile: 'البروفايل بتاعك', updates: 'صفحة التحديثات', remind: 'المواعيد بتاعتك', ospe: 'صفحة الـ OSPE', oexam: 'امتحان الـ OSPE', wtest: 'الاختبار الكتابي', jarvis: 'الصفحة بتاعتي' };
  function sub(sid) { return (H.cat() || []).filter(function (s) { return s.id === sid; })[0]; }
  function subOf(lid) { return (H.cat() || []).filter(function (s) { return s.lectures.some(function (l) { return l.id === lid; }); })[0]; }
  function name(e, ar) {
    if (e.t === 'lecture') return H.lecTitle(e.lid);
    if (ar) { var a = e.t === 'subject' && sub(e.sid); return a ? 'مادة ' + a.name : PAGE_AR[e.t] || 'صفحة'; }
    if (e.t === 'subject') { var s = sub(e.sid); return s ? 'the ' + s.name + ' page' : 'a subject'; }
    if (e.t === 'exam') return e.v === 'custom' ? 'the Custom exam page' : e.v === 'mist' ? 'your mistakes review' : e.v === 'q' ? 'your exam' : e.v === 'result' || e.v === 'review' ? 'your exam\'s result' : 'the EBE page';
    return PAGE[e.t] || 'a page';
  }
  function lastLec(ms) {   // the last lecture that was open and isn't now
    for (var i = S.trail.length - 1; i >= 0; i--) { var e = S.trail[i]; if (e.t === 'lecture' && e.end && !(C.lectureHere() === e.lid) && (!ms || now() - e.end < ms)) return e; }
    return null;
  }
  function lastShut() { for (var i = S.trail.length - 1; i >= 0; i--) { var e = S.trail[i]; if (e.end && !/^(?:home|jarvis|exams|qhome)$/.test(e.t) && !(e.back && e.end - e.at < 10e3) && !(here() && here().id === e.id && !here().end)) return e; } return null; }
  function lastPlace() {   // the last page that was more than a stop on the way
    var c = here(); for (var i = S.trail.length - (c && !c.end ? 2 : 1); i >= 0; i--) { var e = S.trail[i]; if (!/^(?:home|jarvis|exams|qhome)$/.test(e.t) && !(c && c.id === e.id) && !(e.back && e.end - e.at < 10e3)) return e; }
    return null;
  }
  function reopen(e) {
    if (e.t === 'lecture') { H.openLec(e.lid); if (C.setLastHit) C.setLastHit({ lid: e.lid }); }
    else if (e.t === 'subject') H.openSub(e.sid);
    else if (e.t === 'exam') { var x = H.examNow && H.examNow(); if (e.v === 'custom') H.customExam(); else if (e.v === 'q' && x && x.open) H.resumeExam(); else H.tab('exam'); }
    else if (/^q/.test(e.t)) H.tab('qbank'); else if (e.t === 'oexam' || e.t === 'ospe') H.tab('ospe'); else if (e.t === 'wtest') H.tab('written');
    else H.nav(e.t === 'sbundle' ? 'shop' : e.t);
  }

  /* ---------- 2. "again" ---------- */
  var FILL = '(?:(?:ok|okay|now|and|yes|yeah|yep|please|pls|zeno|jarvis|bro|lol|then|so) )*', END = '(?: (?:please|pls|bro|now|zeno|jarvis|yk|for me))*';
  var AGAIN = new RegExp('^' + FILL + '(?:again(?: again)?|once more|one more time|once again|(?:do|run|try|play|start|make) (?:it|that|this|the same(?: thing)?)(?: (?:again|once more|one more time|another time))|repeat(?: it| that)?|redo(?: it| that)?|(?:the )?same(?: thing)? again|(?:the )?same thing|do the same(?: thing)?)' + END + '$');
  var OTHER = new RegExp('^' + FILL + '(?:(?:give me|show me|open|make me|make|do|try|start|i want) )?(?:another(?: one)?|one more|a different one|different one|a new one|other one)' + END + '$');
  var AGAIN_AR = /^(?:تاني(?: مره)?|كمان مره|مره (?:تانيه|كمان)|(?:اعملها|اعمله|اعمل كده|شغلها|جرب) (?:تاني|كمان مره)|نفس الحاجه|كرر|عيدها|عيد)$/, OTHER_AR = /^(?:(?:هات|هاتلي|افتح|افتحلي|اعمل|اعملي|عايز) )?(?:واحده?|غيرها|غيره)(?: (?:تاني|تانيه|كمان|غيرها|غيره))?$/;
  var ACT = /^(?:(?:please|can you|could you|will you|would you|i want you to|i want to|i wanna|lets|ok|okay|now|zeno) )*(?:open|reopen|go to|go back|take me|bring|start|launch|play|make|create|generate|give me|close|quiz|test|drill|teach|recall|examine|focus|random|surprise|any lecture|next|back|read|turn|switch|set|wear|put|dark|light|resume|continue|begin|run)\b/;
  var SHUT = /^(?:(?:please|ok|okay|now|can you|could you) )*(?:close|shut|exit|leave|hide|dismiss|stop|cancel|quit)\b/;
  var RAND = /\b(?:random|surprise me|any lecture|any|whatever)\b/, REPLAY = / (joke|fact|story|askme) /;
  var cand = null, depth = 0;
  function said(t, raw) { var n = JX.saidNow; return n && n.t === t ? n.said : raw || t; }
  function hitKey() { var h = C.lastHit && C.lastHit(); return h ? h.lid + '|' + (h.key || '') : ''; }
  function settle() {   // your last message: something I did, something I answered, or just talk?
    var c = cand; if (!c) return;
    cand = null;
    var lec = S.trail.filter(function (e) { return e.t === 'lecture' && e.at >= c.at && e.by === 'me' && e.at - c.at < 6000; })[0];
    var moved = S.trail.some(function (e) { return e.by === 'me' && e.at >= c.at && e.at - c.at < 6000; });
    var ans = JX.ctx && JX.ctx.t >= c.at || hitKey() !== c.hit;
    if (SHUT.test(c.t)) return;   // "open a random lecture", "close it", "again": the lecture, not the closing
    if (c.talk) { if (REPLAY.test(' ' + c.talk + ' ')) S.cmd = { k: 'talk', at: c.at }; }   // "thanks", "lol": what you asked before them still counts
    else if (moved || ACT.test(c.t) || c.exam) S.cmd = { k: 'act', t: c.t, raw: c.raw, said: c.said, at: c.at, lid: lec ? lec.lid : '', any: RAND.test(c.t) ? 1 : 0 };
    else if (ans) S.cmd = { k: 'ans', t: c.t, raw: c.raw, said: c.said, at: c.at };
    save();
  }
  function wants(t, raw) {   // 1 the same again, 2 another one, 0 neither
    var s = said(t, raw);
    if (AR.test(s)) { s = fold(s); return AGAIN_AR.test(s) ? 1 : OTHER_AR.test(s) ? 2 : 0; }
    s = fold(s); return AGAIN.test(s) ? 1 : OTHER.test(s) ? 2 : 0;
  }
  function rerun(p) { JX.saidNow = { said: p.said, t: p.t }; if (!JX.think(p.t, p.raw)) C.think0(p.t, p.raw); }
  function again(k, ar) {
    var p = S.cmd;
    if (!p || now() - p.at > 12 * 60 * MIN) {
      C.reply(ar ? 'أعيد إيه بالظبط؟ قولي مثلا: افتح محاضرة عشوائية.' : 'What should I do again? Tell me, like: open a random lecture.');
      C.setChips(['Open a random lecture', 'Make me a random exam', 'What should I study?']); return;
    }
    if (p.k === 'place') { reopen(p.e); C.reply(ar ? 'اتفضل: ' + name(p.e, 1) + '.' : 'Here it is: ' + name(p.e) + '.'); return; }
    if (p.k === 'act' && p.lid && !p.any) {   // one lecture by its name
      if (k === 2) { var s = subOf(p.lid); rerun({ t: 'open a random ' + (s ? s.name.toLowerCase() + ' ' : '') + 'lecture', raw: 'open a random ' + (s ? s.name + ' ' : '') + 'lecture', said: ar ? p.said : 'open a random ' + (s ? s.name + ' ' : '') + 'lecture' }); return; }
      if (C.lectureHere() === p.lid) { C.reply(ar ? H.lecTitle(p.lid) + ' مفتوحة قدامك أهي.' : H.lecTitle(p.lid) + ' is already open.'); return; }
    }
    rerun(p);
  }

  /* ---------- 3. "the lecture I just closed" ---------- */
  var DID = '(?:closed|opened|left|read|reading|on|in|studying|studied|looking at|had open|saw|finished|had)';
  var REF = new RegExp('\\b(?:(?:the|that|this|my) )?(?:last |previous )?(?:lecture|lec|one|thing|page|stuff)(?: that| which)? i (?:(?:just|was|have|had|only) )*' + DID + '\\b(?: (?:just now|before|last|now|a minute ago|by myself|myself|my self))*' +
    '|\\bwhat(?:ever)? i (?:(?:just|was|have|had) )*' + DID + '\\b(?: (?:just now|before|last|now|myself))*|\\b(?:my|the) (?:last|previous) (?:opened |closed )?(?:lecture|lec)\\b');
  var BACKTO = /^(?:(?:please|ok|okay|now|zeno) )*(?:(?:go|take me|bring me|get me|return|send me) )?(?:back )?(?:to )?(?:continue |resume )?(?:what|where|the page|the thing)(?: that)? i (?:was|just was|had been)(?: (?:doing|on|at|in|reading|studying|looking at))?(?: (?:before|just now|a minute ago))?$/;
  var BACKTO_AR = /^(?:(?:رجعني|ارجع|ارجعلي|وديني|افتح|افتحلي|افتحها|كمل) )(?:تاني )?(?:(?:ل|لل|علي) ?)?(?:اللي|للي|المحاضره اللي|الصفحه اللي|للمحاضره اللي|للصفحه اللي|مكان ما) (?:كنت|كان|قفلت|قفلته|قفلتها|فتحته|فتحتها)(?: .{0,24})?$/;
  var ONIT = /^(?:(?:ok|okay|now|then|and|please) )*(?:((?:quiz|test|drill) me)(?: on (?:it|that|this|that lecture|this lecture))?|(explain|teach me|summari[sz]e|recall|read) (?:it|that|that lecture))(?: please)?$/;
  function swap(t, raw) {   // → {t, e} with the lecture's own name in it, or null
    var s = fold(said(t, raw)), e, m;
    if (AR.test(s)) return null;
    if (REF.test(s) && !/^(?:what|which|when|did|do|does|is|was|why|how)\b/.test(s)) {
      if (/\b(?:my|the) (?:last|previous) (?:lecture|lec)$/.test(s) && C.lectureHere()) return null;   // in a lecture: the subject's last one
      e = lastLec(); if (!e) return null;
      m = s.replace(REF, ' ' + H.lecTitle(e.lid).toLowerCase() + ' ').replace(/\s+/g, ' ').trim();
      m = m.replace(/^(?:(?:please|ok|okay|now|then|and|zeno|can you|could you|i want to|i wanna|lets) )+/, '');
      if (m === H.lecTitle(e.lid).toLowerCase()) m = 'open ' + m;   // just "the lecture I closed"
      return /^(?:open|reopen|quiz|test|drill|explain|teach|summari[sz]e|recall|read|tell|give|make|start|examine|go|take|show)\b/.test(m) ? { t: m, e: e } : null;   // "I finished the lecture I was reading" is just talk
    }
    m = s.match(ONIT); e = m && !C.lectureHere() && lastLec(20 * MIN);
    var top = Math.max(JX.sense && JX.sense.state.topic ? JX.sense.state.topic.t || 0 : 0, JX.ctx && JX.ctx.t || 0);
    if (e && e.end > top) return { t: m[1] ? m[1] + ' on ' + H.lecTitle(e.lid).toLowerCase() : m[2] + ' ' + H.lecTitle(e.lid).toLowerCase(), e: e };
    return null;
  }

  /* ---------- 4. "what am I doing?" ---------- */
  var WHAT = /^(?:(?:hey|ok|okay|so|zeno|do you know|do you see|can you see|tell me|guess|you know) )*(?:what (?:am i|im|i am) (?:doing|on|at|reading|studying|looking at)|where (?:am i|i am|im)(?: at)?|what (?:page|lecture|screen) (?:am i|i am|im) (?:on|in|at|reading)|what (?:is|s) open|whats open|what did i (?:just )?(?:do|close|open|read|closed|opened)|what (?:was i|i was) (?:just )?(?:doing|on|reading|studying|looking at)|what have i (?:been doing|just done))(?: (?:right|now|rn|just now|last|before|here|a minute ago|in the app))*$/;
  var WHAT_AR = /^(?:يا زينو )?(?:انا )?(?:(?:فين|بعمل ايه|بذاكر ايه|في انهي (?:صفحه|محاضره)|فاتح ايه)|كنت (?:بعمل|بذاكر|بقرا|فاتح) ايه|(?:قفلت|فتحت|عملت) ايه)(?: دلوقتي| من شويه| اخر مره)?$/;
  function ago(ms) { var m = Math.round(ms / MIN); return m < 1 ? 'just now' : m === 1 ? 'a minute ago' : m < 60 ? m + ' minutes ago' : 'earlier'; }
  function tell(ar, shut) {
    var c = here(), p = lastPlace(), d, l, h = '', chips = [], z = shut && lastShut();
    if (shut) {
      if (!z) { C.reply(ar ? 'مش شايف إنك قفلت حاجة لسه.' : 'I haven\'t seen you close anything yet.'); return; }
      C.reply(ar ? (z.left ? 'إنت سبت ' : z.endBy === 'you' ? 'إنت قفلت ' : 'أنا قفلت ') + name(z, 1) + '. أفتحها تاني؟' : (z.left ? 'You left ' : z.endBy === 'you' ? 'You closed ' : 'I closed ') + name(z) + ' ' + ago(now() - z.end) + (z.left ? ', and it\'s still open.' : '.') + ' Want it back?');
      C.setChips(['Open what I just closed'].concat(z.t === 'lecture' ? ['Quiz me on what I just read'] : [])); return;
    }
    if (c && c.t === 'lecture') {
      d = (H.progress().done || {})[c.lid] || 0; l = null; (H.cat() || []).forEach(function (s) { s.lectures.forEach(function (x) { if (x.id === c.lid) l = { s: s.name, n: x.cards }; }); });
      h = ar ? 'إنت فاتح محاضرة ' + name(c, 1) + (l && l.n ? '، وخلصت ' + d + ' من ' + l.n + ' كارت.' : '.') : 'You\'re reading ' + name(c) + (l ? ' (' + l.s + ')' : '') + (l && l.n ? ', with ' + d + ' of ' + l.n + ' cards ticked.' : '.');
      chips = ['Quiz me on this lecture', 'Explain this'];
    } else if (c && c.t === 'exam' && c.v === 'q') { var x = H.examNow(); h = ar ? 'إنت في امتحان: جاوبت ' + x.done + ' من ' + x.n + '.' : 'You\'re in an exam: ' + x.done + ' of ' + x.n + ' answered.'; }
    else h = ar ? 'إنت في ' + name(c || { t: 'home' }, 1) + '.' : 'You\'re on ' + name(c || { t: 'home' }) + '.';
    if (p) {
      var o = name(p, ar), open = Math.round((p.end - p.at) / MIN);
      h += ar ? ' قبلها ' + (p.by === 'you' ? 'فتحت ' : 'فتحتلك ') + o + (p.endBy === 'you' ? p.left ? ' وسبتها مفتوحة.' : ' وإنت قفلتها.' : '.')
        : ' Before that, ' + (p.by === 'you' ? 'you' : 'I') + ' opened ' + o + (open > 0 ? ' for ' + open + ' minute' + (open === 1 ? '' : 's') : '') + (p.endBy === 'you' ? (p.by === 'you' ? ' and ' : ', and you ') + (p.left ? 'left it ' : 'closed it ') + ago(now() - p.end) : '') + '.';
      if (p.t === 'lecture' && !(c && c.t === 'exam')) chips = ['Open what I just closed', 'Quiz me on what I just read'].concat(chips);
    }
    C.reply(h); if (chips.length) C.setChips(chips.slice(0, 4));
  }

  /* ---------- before the rest of ZENO ---------- */
  function free() { return !C.quizOn() && !(JX.mode && JX.mode()) && !(JX.pending && JX.pending()); }
  var REOPEN = /^(?:(?:please|ok|okay|now|can you|zeno) )*(?:(?:open|show|bring|get|put) (?:it|that|this)(?: (?:back|up))*(?: again)?|reopen(?: (?:it|that))?|open again)(?: (?:please|now))?$/;
  function plan(t, raw) {   // → what this message is, when it's about what you did
    if (!t || depth || !free()) return null;
    var s = fold(said(t, raw)), k = wants(t, raw), w;
    if (k) {
      settle();
      if (k === 2 && S.cmd && S.cmd.k === 'ans') return null;   // "another one" after an answer: another what? The rest of ZENO asks
      if (S.cmd && S.cmd.k === 'talk') return null;   // another joke
      return { k: 'again', n: k };
    }
    if (WHAT.test(s) || WHAT_AR.test(s)) return { k: 'what', shut: /\bclosed?\b|قفلت/.test(s) };
    if (/^(?:(?:please|ok|okay|now) )*(?:open|reopen|show me|bring back|get back) (?:what|the one|the thing|the page)(?: that)? i (?:just |have |had )*(?:closed|left|had open)(?: just now| again)?$/.test(s)) { w = lastShut(); return w ? { k: 'back', e: w } : null; }
    if (BACKTO.test(s) && /\b(?:back|go|take|bring|get|return|send|continue|resume)\b/.test(s) || BACKTO_AR.test(s)) { w = lastPlace(); return w ? { k: 'back', e: w } : null; }
    if (REOPEN.test(s)) {   // the shop, the Q bank, an exam you had open: "open it again" (a lecture: jarvis.js knows)
      w = lastShut(); var c = here(); if (w && w.t !== 'lecture' && w.t !== 'subject' && !w.left && c && !c.end && c.at - w.end < 1000 && w.end > Math.max(JX.ctx && JX.ctx.t || 0, JX.sense && JX.sense.state.topic.t || 0)) return { k: 'back', e: w };
    }
    w = swap(t, raw); return w ? { k: 'swap', t: w.t, e: w.e } : null;
  }
  var th = JX.think;
  JX.think = function (t, raw) {
    var p = plan(t, raw), s = said(t, raw), ar = AR.test(s), r;
    if (!depth) { asked = ++order; askedAt = now(); if (p) settle(); }
    if (p) {
      depth++;
      try {
        if (p.k === 'what') tell(ar, p.shut);
        else if (p.k === 'back') { reopen(p.e); S.cmd = { k: 'place', e: { t: p.e.t, lid: p.e.lid, sid: p.e.sid, v: p.e.v }, raw: 'open ' + name(p.e), at: now() }; save(); C.reply(ar ? 'اتفضل، رجعتلك ' + name(p.e, 1) + '.' : 'Here it is: ' + name(p.e) + '.'); }
        else if (p.k === 'swap') { JX.saidNow = { said: p.t, t: p.t }; keep(p.t, p.t, p.t); r = JX.think(p.t, p.t); if (!r) C.think0(p.t, p.t); after(); }
        else { if (S.cmd && S.cmd.k !== 'talk') { S.cmd.at = now(); save(); } again(p.n, ar); }
      } finally { depth--; }
      return true;
    }
    if (depth || !t || !free()) return th(t, raw);
    settle(); keep(t, raw, s);
    r = th(t, raw); after(); return r;
  };
  function keep(t, raw, s) { cand = { t: t, raw: raw || t, said: s, at: now(), hit: hitKey(), exam: JX.makeExam && JX.makeExam.read(s) ? 1 : 0, talk: '' }; }
  function after() { var st = JX.chat && JX.chat.state; if (cand && st && st.at === st.n && st.t >= cand.at) cand.talk = st.id || 'talk'; }
  var un0 = JX.understand;
  JX.understand = function (t, raw) {
    var p = plan(t, raw);
    if (!p) return un0 ? un0.apply(JX, arguments) : '';
    if (p.k === 'what') return p.shut ? 'What you closed' : 'What you\'re doing';
    if (p.k === 'back' || p.k === 'swap') return 'You mean ' + name(p.e);
    settle(); var c = S.cmd && S.cmd.k !== 'talk' ? S.cmd : null; return (p.n === 2 && !(c && c.any) ? 'Another one' : 'Again') + (c && c.raw && !(p.n === 2 && !c.any) ? ': ' + c.raw : '');
  };
  var sp0 = JX.split;
  JX.split = function (t) { return plan(t, t) ? [t] : sp0 ? sp0.apply(JX, arguments) : [t]; };
  var vet0 = JX.vet;
  JX.vet = function (text) {   // "close it" when you had closed it yourself
    if (text === 'Nothing is open to close.') { var c = here(), p = lastPlace(); if (p && p.endBy === 'you' && !p.left && now() - p.end < 5 * MIN && (!c || c.t === 'home')) return 'You already closed ' + name(p) + '.'; }
    return vet0 ? vet0.apply(JX, arguments) : text;
  };
  JX.follow = { state: S, here: here, lastLec: lastLec, plan: plan, note: note, tell: tell, _reset: function () { S.trail.length = 0; S.cmd = null; cand = null; touched = asked = askedAt = 0; save(); }, _you: function () { touched = ++order; } };
  note();
})();
