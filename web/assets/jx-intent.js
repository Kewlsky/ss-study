/* Jarvis understands what you mean, not only fixed commands (loaded last: it hears everything first).
   1. Reading the sentence: politeness and padding go ("can you please close this for me" → close + this); the act
      is found (a command, how you feel, feedback on Jarvis, a question) and its target ("it", "the chat", "the quiz").
   2. "It" means something: what's on the screen and what just happened, most recent first: an open sheet, a
      station or mode, the quiz, the page or lecture you're on, then the chat itself. Jarvis says what he took it to
      mean ("Closed The stomach") and offers the other meaning in one tap ("I meant the chat").
   3. Corrections teach him: "I meant the chat" (or picking from "what did you mean?") is remembered for that phrase
      and that situation, so the same words do the right thing next time. Kept in localStorage jx-intent.
   4. How you feel is understood, and answered with what your own data says: "I don't get it" explains the card
      more simply (its first lines and its memory hook) and offers step by step or questions; "this is hard",
      "I'm tired", "I'm bored", "I'm stressed", "I can't be bothered" each get an answer that fits, with choices.
   5. Feedback: "that's not what I asked" / "you didn't understand" → he says what he did, and offers the other
      readings of what you said, or asks you to say it another way (and learns from your answer).
   6. A command that isn't about the lectures never falls into the lecture search (that's how "close it" became
      "Jejunum versus ileum"): when he can't tell what you mean, he asks, with the likeliest meanings to tap. */
(function () {
  'use strict';
  var C = window.JXCORE, JX = window.JX;
  if (!C || !JX || !JX.think) return;
  var H = C.H, esc = C.esc, KEY = 'jx-intent', LEARN_MAX = 200;
  if (JX.protect) JX.protect(('stressed anxious worried scared panicking nervous overwhelmed tired exhausted sleepy drained burnt burned fried bored boring confusing confused ' +
    'motivated unmotivated motivation bothered difficult tough impossible stuck struggling failing forgetting simpler simplify simple dumb stupid broken nonsense helped helpful ' +
    'perfect exactly understand understood follow concentrate focus shut exit quit hide dismiss minimise minimize kill clear return yourself assistant panel bubble conversation ' +
    'window everything thing stuff meant mean wanted asked talking listen something whatever freaking care point deal').split(' '));
  var S = { v: 1, learn: {}, last: null, await: null };
  try { var raw0 = JSON.parse(localStorage.getItem(KEY) || 'null'); if (raw0 && raw0.v === 1) S = raw0; } catch (e) {}
  S.learn = S.learn || {};
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function now() { return Date.now(); }

  /* ---------- 1. reading the sentence ---------- */
  var LEAD = /^(?:(?:hey|ok|okay|so|um+|uh+|well|right|jarvis|please|pls|plz|just|now|btw|kindly|yo|alright|and|but)\s+)+/;
  var ASKV = /^(?:(?:can|could|would|will) you\s+(?:please\s+|just\s+)?|(?:i want|i need|i would like|id like|i wanna|i wan na)\s+(?:you\s+)?(?:to\s+)?|lets\s+|let us\s+|go ahead and\s+|try (?:and |to )?|help me\s+)/;
  var TAIL = /\s+(?:please|pls|plz|for me|now|jarvis|thanks|thank you|already|right now|real quick|quickly)$/;
  function core(t) {
    var s = ' ' + String(t || '').trim(), prev = '';
    s = s.trim();
    while (s !== prev) { prev = s; s = s.replace(LEAD, '').replace(ASKV, '').replace(TAIL, '').trim(); }
    return s.replace(/\b(take|put) (it|this|that|them|these) away\b/, 'close $2').replace(/\b(?:shut|close) (it|this|that) (?:down|off|out|up)\b/, 'close $1').replace(/\bget rid of\b/, 'close').replace(/\bget (?:me )?out of\b/, 'close').replace(/^go away$/, 'close yourself');
  }
  var VERBS = [   // the action ← how people say it
    ['close', /^(?:close|shut|exit|quit|leave|hide|dismiss|minimi[sz]e|kill|clear|end)\b/],
    ['back', /^(?:go back|back|return|take me back|get me back|previous (?:screen|page))\b/],
    ['home', /^(?:go home|home|take me home|main (?:menu|screen|page)|start screen)\b/],
    ['top', /^(?:scroll (?:up )?to the top|go to the top|to the top|top of the page|scroll up)\b/],
    ['bottom', /^(?:scroll (?:down )?to the bottom|go to the bottom|to the bottom|scroll down)\b/]
  ];
  var REFS = [   // what a command can be about
    ['jarvis', /^(?:you|yourself|jarvis|(?:the |this |jarvis )?(?:chat|assistant|panel|bubble|conversation|chat window|jarvis window))$/],
    ['quiz', /^(?:the |this )?(?:quiz|test|questions?|mcqs?)$/],
    ['sheet', /^(?:the |this |my )?(?:dashboard|settings|learning profile|memory|missions?|plan|list|sheet|pop ?up|menu)$/],
    ['station', /^(?:the |this )?(?:case|patient|station|examiner|skill lab|osce)$/],
    ['mode', /^(?:the |this )?(?:mode|session|tutor|focus|timer|lesson|recall|socratic|feynman|boss|discovery|lecture mode)$/],
    ['screen', /^(?:the |this |that )?(?:lecture|page|screen|card|cards|topic|subject|tab|shop|store|profile|exam|mock|q ?bank)$/],
    ['all', /^(?:everything|all|all of it|it all|all of them)$/]
  ];
  var PRON = /^(?:it|this|that|this one|that one|them|these|those|the thing|this thing|that thing)?$/;
  function parse(t) {   // → {c: core text, verb, ref ('jarvis'|...|'pron'|null when the object isn't one of mine), obj}
    var c = core(t), p = { c: c, verb: null, ref: null, obj: '' };
    for (var i = 0; i < VERBS.length; i++) {
      var m = c.match(VERBS[i][1]);
      if (m) { p.verb = VERBS[i][0]; p.obj = c.slice(m[0].length).trim().replace(/^(?:out of|off|down|up)\s*/, ''); break; }
    }
    if (!p.verb) return p;
    if (PRON.test(p.obj)) { p.ref = 'pron'; return p; }
    for (var j = 0; j < REFS.length; j++) if (REFS[j][1].test(p.obj)) { p.ref = REFS[j][0]; return p; }
    return p;   // an object that isn't something of the app's ("close your eyes"): not a command for me
  }

  /* ---------- 2. what "it" can mean right now ---------- */
  var SCREEN = { subject: function (c) { var s = (H.cat() || []).filter(function (x) { return x.id === c.sid; })[0]; return s ? s.name : 'the subject'; },
    shop: 'the shop', sbundle: 'the shop', rbreak: 'the shop', profile: 'your profile', updates: 'What\'s new', remind: 'your reminders', qplay: 'the Q bank level', qlecs: 'the Q bank', qsub: 'the Q bank',
    exam: 'the mock exam', oexam: 'the OSPE exam', wtest: 'the written test', chex: 'the challenge', creator: 'the creator page' };
  function screenName(c) { if (c.t === 'lecture') return H.lecTitle(c.lid); var n = SCREEN[c.t]; return typeof n === 'function' ? n(c) : n || 'this page'; }
  function jarvisOpen() { return (C.pane && !C.pane.hidden) || (C.inPage && C.inPage()); }
  var OVERLAY = '.sheet-wrap, .chr, .gsx, .gsu, #lightbox:not([hidden])';
  function overlay() { var o = document.querySelector(OVERLAY); return o && o.offsetParent !== null || (o && o.id === 'lightbox') ? o : o; }
  function referents() {   // most recent first
    var out = [], sh = document.querySelector('.jx-sheet'), md = JX.mode && JX.mode(), cur = H.cur() || {}, ov = document.querySelector(OVERLAY);
    if (sh) { var hb = sh.querySelector('.jx-sh-head b'); out.push({ k: 'sheet', name: hb ? hb.textContent : 'that screen', close: function () { JX.closeSheet(); } }); }
    if (ov) { var oh = ov.querySelector('h1, h2, h3, b'); out.push({ k: 'popup', name: oh && oh.textContent.trim().length < 40 ? oh.textContent.trim() : 'that window', close: function () { H.back(); } }); }   // the app's own pop-up on top: "back" closes it first
    if (md) out.push({ k: md.scope === 'exam' ? 'station' : 'mode', name: md.name, self: true, close: function () { var m0 = md; md.stop(); if (JX.mode && JX.mode() === m0) JX.leaveMode(true); } });
    if (C.quizOn && C.quizOn()) out.push({ k: 'quiz', name: 'the quiz', self: true, close: function () { C.think0('stop', 'stop'); } });
    if (cur.t && cur.t !== 'jarvis' && (H.depth ? H.depth() > 1 : cur.t !== 'home')) out.push({ k: 'screen', t: cur.t, lid: cur.lid, name: screenName(cur), busy: !!(H.busyScreen && H.busyScreen()), close: function () { H.back(); } });
    if (jarvisOpen()) out.push({ k: 'jarvis', name: 'the chat', close: closeJarvis });
    return out;
  }
  function closeJarvis() { if (C.inPage && C.inPage()) H.tab('study'); else C.close(); }
  function ctxKey(verb, refs) { var top = refs.filter(function (r) { return r.k !== 'jarvis'; })[0]; return verb + '|' + (top ? top.k : 'none'); }

  /* ---------- acting on a command ---------- */
  function control(p, raw) {
    var refs = referents(), target = null, others = [];
    if (p.verb === 'top' || p.verb === 'bottom') {
      var box = document.querySelector('.jx-sheet .jx-sh-body');
      if (box) box.scrollTop = p.verb === 'top' ? 0 : box.scrollHeight; else window.scrollTo(0, p.verb === 'top' ? 0 : document.body.scrollHeight);
      C.reply(p.verb === 'top' ? 'At the top.' : 'At the bottom.'); remember(raw, p.verb); return true;
    }
    if (p.verb === 'home') {
      if (JX.closeSheet) JX.closeSheet();
      H.tab('study'); var guard = 0; while (H.depth && H.depth() > 1 && guard++ < 8) H.back();
      C.reply('Home.'); remember(raw, 'home'); return true;
    }
    if (p.verb === 'back') {
      var sh = refs.filter(function (r) { return r.k === 'sheet'; })[0], sc = refs.filter(function (r) { return r.k === 'screen'; })[0];
      if (sh) { sh.close(); C.reply('Closed ' + sh.name + '.'); remember(raw, 'back:sheet'); return true; }
      if (sc) return closeOne(sc, refs, raw, 'back');
      C.reply('There\'s nothing to go back from: you\'re on a main page.'); return true;
    }
    // close
    if (p.ref === 'all') {
      var names = [];
      refs.forEach(function (r) { if (r.k !== 'jarvis' && !r.busy) { r.close(); names.push(r.name); } });
      var g2 = 0; while (H.depth && H.depth() > 1 && !(H.busyScreen && H.busyScreen()) && g2++ < 8) H.back();
      if (jarvisOpen()) closeJarvis();
      remember(raw, 'close:all'); return true;
    }
    if (p.ref && p.ref !== 'pron') {
      target = refs.filter(function (r) { return r.k === p.ref || (p.ref === 'mode' && r.k === 'station') || (p.ref === 'station' && r.k === 'mode'); })[0];
      if (!target) {
        if (p.ref === 'jarvis') { closeJarvis(); return true; }
        C.reply(({ quiz: 'There\'s no quiz running.', sheet: 'Nothing like that is open.', station: 'No case is open.', mode: 'No mode is on.', screen: 'You\'re on a main page already, so there\'s nothing to close there.' })[p.ref] || 'That isn\'t open.');
        return true;
      }
      return closeOne(target, refs, raw, 'close');
    }
    // "close it": what you taught me for this situation, else the most recent thing that isn't the chat, else the chat
    var learned = S.learn['@' + ctxKey('close', refs)];
    if (learned) target = refs.filter(function (r) { return r.k === learned; })[0];
    if (!target) target = refs.filter(function (r) { return r.k !== 'jarvis'; })[0] || refs[0];
    if (!target) { C.reply('Nothing is open to close.'); return true; }
    return closeOne(target, refs, raw, 'close', !!learned);
  }
  function closeOne(r, refs, raw, verb, learned) {
    if (r.busy) {
      JX.askBack('Leave ' + r.name + '? You\'re in the middle of it.', ['Yes, leave it', 'No, stay'], function (i) { if (i === 0) { r.close(); C.reply('Left ' + r.name + '.'); } else C.reply('Staying.'); });
      return true;
    }
    var alt = refs.filter(function (x) { return x !== r; })[0];
    var lid = r.lid, d0 = H.depth ? H.depth() : 0, c0 = JSON.stringify(H.cur() || {});
    r.close();
    if (r.k === 'screen' && H.depth && H.depth() === d0 && JSON.stringify(H.cur() || {}) === c0) { C.reply('I tried to close ' + r.name + ', but it\'s still open.'); return true; }   // say only what really happened
    if (r.k === 'jarvis') { remember(raw, verb + ':jarvis', refs); return true; }
    if (!r.self) C.reply((verb === 'back' ? 'Back from ' : 'Closed ') + r.name + '.' + (learned ? ' (You taught me that.)' : ''));
    if (alt && alt.k === 'jarvis' && !r.self) C.setChips(['I meant the chat'].concat(lid ? ['Open it again'] : []));
    remember(raw, verb + ':' + r.k, refs, { lid: lid });
    return true;
  }

  /* ---------- 3. learning from corrections ---------- */
  function remember(raw, did, refs, extra) { S.last = { text: raw, did: did, ctx: refs ? ctxKey('close', refs) : '', t: now(), lid: extra && extra.lid }; save(); }
  function phraseKey(t) { return core(JX.nrm ? JX.nrm(t) : t); }
  var POINTS = /^(?:the |this |that )?(?:first|second|third|fourth|fifth|last|next|previous|other|same)(?: ones?)?$|^(?:it|this|that|them|these|those)(?: ones?)?$/;   // "the second one" points at something: it never gets one fixed meaning
  function learn(phrase, cmd) {
    var k = phraseKey(phrase); if (!k || k === phraseKey(cmd)) return;
    S.learn[k] = { cmd: cmd, n: ((S.learn[k] || {}).n || 0) + 1, t: now() }; S.justLearned = { k: k, t: now() };
    var ks = Object.keys(S.learn).filter(function (x) { return x.charAt(0) !== '@'; });
    if (ks.length > LEARN_MAX) { ks.sort(function (a, b) { return S.learn[a].t - S.learn[b].t; }); delete S.learn[ks[0]]; }
    save();
  }
  function iMeant(t) {   // "no, I meant the chat" right after Jarvis closed something else
    var m = t.match(/^(?:no |nope |not that |not the lecture )?(?:i meant|i mean|i said|i wanted)(?: you to close)? (?:the |close the |close )?(chat|you|jarvis|yourself|assistant|lecture|page|screen|quiz|sheet|case|mode)$/);
    if (!m || !S.last || now() - S.last.t > 3 * 60e3 || !/^(close|back):/.test(S.last.did)) return false;
    var want = /^(chat|you|jarvis|yourself|assistant)$/.test(m[1]) ? 'jarvis' : /^(lecture|page|screen)$/.test(m[1]) ? 'screen' : m[1];
    if (S.last.lid && S.last.did === 'close:screen' && want !== 'screen') H.openLec(S.last.lid);   // put back what I closed by mistake
    if (S.last.ctx) { S.learn['@' + S.last.ctx] = want; save(); }
    var target = referents().filter(function (r) { return r.k === want; })[0];
    if (want === 'jarvis') { C.reply('Got it: there, "close it" means the chat. I\'ll remember that.'); setTimeout(closeJarvis, 900); }
    else if (target) { target.close(); C.reply('Got it, closed ' + target.name + '. I\'ll remember that.'); }
    else C.reply('Got it. I\'ll remember that.');
    S.last = null; save();
    return true;
  }

  /* ---------- 4. how you feel ---------- */
  function cardInFocus() {   // the card you're looking at, else the last one I answered with
    var lid = C.lectureHere && C.lectureHere(), el = lid && C.cardHere && C.cardHere();
    if (el && el.id) { var k = el.id.indexOf(':') > 0 ? el.id : lid + ':' + el.id; if (JX.card(k)) return k; }
    var lh = C.lastHit && C.lastHit(), lo = JX.sense && JX.sense.state.lastOpen, ct = JX.ctx && JX.ctx.t && now() - JX.ctx.t < 30 * 60e3 ? JX.ctx.t : 0;
    if (lo && lo.ok && now() - lo.t < 20 * 60e3 && lo.t >= ct) return lh && lh.key && lh.lid === lo.lid && JX.card(lh.key) ? lh.key : null;   // a lecture opened since: that's what "it" is
    if (lh && lh.key && JX.card(lh.key)) return lh.key;
    var e = ct && JX.ctx.ents && JX.ctx.ents[0];
    if (e && e.keys && e.keys[0]) return e.keys[0];
    return null;
  }
  function topicOf(key) { var cd = JX.card(key), es = JX.cardEnts(key).filter(function (x) { return x.kind !== 'topic'; }); return es[0] ? es[0].sh : cd ? cd.l.t : ''; }
  function recent(cb) { if (!JX.learn) { cb([]); return; } JX.learn.load(function (evs) { var t0 = now() - 12 * 3600e3; cb(evs.filter(function (e) { return e.ts > t0 && e.ok != null; })); }); }
  function offer(text, opts) {   // opts: [[label, command]]
    JX.askBack(text, opts.map(function (o) { return o[0]; }), function (i, txt) { var o = opts[i]; if (!o) { run(txt); return; } if (o[1]) run(o[1]); else C.reply(o[2] || 'Okay.'); });
  }
  function explainCard(k) {   // a card, slower: its first lines and its memory hook, then step by step or questions
    var cd = JX.card(k); if (!cd) { C.reply('Tell me the topic, and I\'ll take it slower.'); return; }
    var c = cd.c, who = topicOf(k), first = C.firstWords(C.cleanCard(c.x), 32), hook = c.hook && c.hook[0];
    C.reply('Let\'s slow down. ' + c.t + ': ' + first + (hook ? ' To remember it: ' + hook : ''), function () {
      offer('Want it step by step, or shall I ask you questions so you work it out?', [['Step by step', 'first principles ' + who], ['Ask me questions', 'socratic ' + who], ['That helped', '', 'Good. Say "test me" when you\'re ready to check it.']]);
    }, JX.link ? JX.link(cd.l.id, k, 'Open the card') : '');
  }
  JX.explainCard = explainCard;
  var FEEL = [
    ['confused', /^(?:i (?:still )?(?:dont|do not|didnt|did not|cant|cannot) (?:get|understand|follow)(?: (?:it|this|that|any of (?:it|this|that)|what you (?:said|mean)))?|(?:im|i am) (?:so |really |still )?(?:confused|lost)|(?:this|that|it) (?:is |s )?(?:so |really )?confusing|huh|what does (?:that|this|it) (?:even )?mean|(?:explain|say) (?:it |that |this )?(?:again )?(?:simpler|more simply|in simple(?:r)? (?:words|terms))|simpler|simplify(?: it| that| this)?|dumb it down|eli5|make it simple(?:r)?|too complicated)$/, function () {
      if (JX.easyNow && JX.easyNow()) return;   // the topic I just explained, in simple words
      var k = cardInFocus();
      if (k) { explainCard(k); return; }
      // no card in view: the lecture you're in or just left → which part of it?
      var lo = JX.sense && JX.sense.state.lastOpen, lid = (C.lectureHere && C.lectureHere()) || (lo && lo.ok && now() - lo.t < 20 * 60e3 ? lo.lid : null);
      var L = lid && (JX.allLecs() || []).filter(function (x) { return x.id === lid; })[0];
      if (!L) { C.reply('Which part? Tell me the topic or open the card, and I\'ll take it slower.'); return; }
      var cs = L.cards.slice(0, 3);
      JX.askBack('Which part of ' + L.t + '?', cs.map(function (c0) { return c0.t; }).concat(['Something else']), function (i, txt) {
        if (cs[i]) explainCard(cs[i].k); else if (i < 0 && txt) run('explain ' + txt); else C.reply('Tell me the topic, and I\'ll take it slower.');
      });
    }],
    ['hard', /^(?:(?:this|that|it|these|this topic|this lecture|microbiology|anatomy|biochemistry|physiology|pathology)(?: is|s)? (?:so |really |too |way too )?(?:hard|difficult|tough|impossible)|(?:im|i am) (?:so |really )?(?:stuck|struggling)|i keep (?:getting (?:it|them|these|this) wrong|failing|forgetting(?: (?:it|this|them))?)|i cant do (?:this|it)|im bad at (?:this|it))$/, function () {
      recent(function (ev) {
        var n = ev.length, r = ev.reduce(function (s, e) { return s + e.ok; }, 0), weak = {}, worst = null;
        ev.forEach(function (e) { (e.concepts || []).forEach(function (id) { var w = weak[id] || (weak[id] = { n: 0, r: 0 }); w.n++; w.r += e.ok; }); });
        Object.keys(weak).forEach(function (id) { var w = weak[id]; if (w.n >= 3 && (!worst || w.r / w.n < worst.a)) worst = { id: id, a: w.r / w.n, n: w.n }; });
        var e = worst && JX.ent(worst.id), who = e ? e.sh : (cardInFocus() ? topicOf(cardInFocus()) : '');
        var msg = n >= 5 ? 'Today you\'ve got ' + Math.round(r) + ' of ' + n + ' right' + (e ? ', and ' + e.sh + ' is the hard one (' + Math.round(worst.a * 100) + '% of ' + worst.n + ')' : '') + '. That\'s exactly where the learning happens.' : 'It\'s supposed to feel hard: that\'s your memory working.';
        offer(msg + ' How do you want to go on?', [['With hints', 'socratic ' + (who || 'this')], ['Easier first', 'low energy'], ['Take a break', '', 'Good call. Five minutes, then come back.']]);
      });
    }],
    ['tired', /^(?:(?:im|i am|feeling|i feel) (?:so |really |very |kinda |kind of )?(?:tired|exhausted|sleepy|drained|burnt out|burned out|sick|fed up|done for (?:today|the day|tonight))(?: (?:of|from|with) (?:all )?(?:this|that|it|studying|study|the studying|medicine|med school|uni|college|school|exams?|reading|memori[sz]ing|(?:this |the |these |my )?(?:lectures?|cards?|subject|books?)))?(?: (?:already|now|today|man|bro))?|i cant (?:focus|concentrate|think)(?: anymore)?|my brain (?:hurts|is fried|is dead)|brain ?dead)$/, function () {
      recent(function (ev) {
        var n = ev.length, r = Math.round(ev.reduce(function (s, e) { return s + e.ok; }, 0));
        offer((n ? 'You\'ve answered ' + n + ' question' + (n === 1 ? '' : 's') + ' today (' + r + ' right). ' : '') + 'Tired brains still learn a little. What suits you?', [['3 quick questions', 'low energy'], ['15-minute focus', 'focus for 15 minutes'], ['Stop for today', '', 'Rest is part of it. Everything is saved; see you tomorrow.']]);
      });
    }],
    ['bored', /^(?:(?:this|that|it|studying|this lecture)(?: is|s)? (?:so |really |super )?boring|(?:im|i am) (?:so |really |getting )?bored(?: (?:of|from|with) (?:all )?(?:this|that|it|studying|study|the studying|medicine|med school|uni|college|school|exams?|reading|memori[sz]ing|(?:this |the |these |my )?(?:lectures?|cards?|subject|books?)))?(?: (?:already|now|today|man|bro))?)$/, function () {
      var k = cardInFocus(), who = k ? topicOf(k) : '';
      var ents = (JX.allEnts ? JX.allEnts() : []).filter(function (x) { return x.kind !== 'topic'; });
      var pickE = who || (ents.length ? ents[Math.floor(Math.random() * ents.length)].sh : 'shigella');
      offer('Let\'s make it a game instead.', [['A Boss battle', 'boss ' + pickE], ['Find the rule', 'discovery'], ['A patient case', 'examine me']]);
    }],
    ['stressed', /^(?:(?:im|i am|feeling|i feel) (?:so |really |very |a bit |kinda )?(?:stressed|anxious|worried|scared|panicking|nervous|overwhelmed)(?: about .*)?|im freaking out|i (?:wont|will not|am not going to|m not going to) (?:pass|make it|finish(?: in time)?))$/, function () {
      var p = H.progress(), ex = p.exams && p.exams[0], ms = JX.mastery ? JX.mastery() : [], left = ms.reduce(function (s, l) { return s + Math.max(0, l.cards - l.done); }, 0), lecs = ms.length;
      var facts = ex ? ex.name + ' is ' + (ex.d === 0 ? 'today' : ex.d === 1 ? 'tomorrow' : 'in ' + ex.d + ' days') + '. ' : '';
      facts += left ? left + ' cards are left across ' + lecs + ' lectures. ' : 'You\'ve read every lecture. ';
      offer('That\'s a normal feeling, and it gets smaller with a plan. Here\'s where you really are: ' + facts + 'What would help most?', [[ex ? 'Make me a plan' : 'What should I study?', ex ? 'plan for ' + ex.name : 'what should i study'], ['What will I forget?', 'what will i forget'], ['One small step', 'low energy']]);
    }],
    ['unmotivated', /^(?:i (?:dont|do not) (?:want|feel like) (?:to )?(?:study|studying|do (?:this|it|anything))|i cant be bothered|(?:no|zero) motivation|im (?:not )?(?:un)?motivated|i dont care(?: anymore)?|whats the point)$/, function () {
      var due = JX.due ? JX.due().length : 0, nx = H.nextLec && H.nextLec();
      offer('Then let\'s not study. Let\'s do one tiny thing, and you can stop after it.', [due ? ['2-minute recall', 'recall due'] : ['One question', 'low energy'], nx ? ['Just one card', 'open ' + nx.title] : ['Just one card', 'continue'], ['Not today', '', 'Fair. Tomorrow, one card. Deal.']]);
    }]
  ];
  var GOOD = /^(?:good job|well done|nice one|great job|youre (?:smart|good|great|the best|amazing)|that (?:helped|was helpful|makes sense now)|perfect|exactly|thats (?:right|it|exactly it|perfect)|love (?:it|you))$/;

  /* ---------- 5. feedback on what I did ---------- */
  var BAD = /^(?:no+[, ]*)?(?:(?:thats|that is|its|it is|you are|youre) (?:wrong|not (?:it|right|what i (?:asked|meant|said|wanted)))|that(?:s| is) not what i (?:asked|meant|said|wanted)|you (?:didnt|did not|dont|do not) (?:understand|get it|get me|listen)(?: me)?|wrong (?:answer|one|thing)|i (?:didnt|did not) (?:ask|say|mean) (?:that|for that)|what are you (?:talking about|doing)|(?:are you|youre) (?:dumb|stupid|broken)|that makes no sense|nonsense|not what i asked)$/;
  function lastJarvisLine() { var ls = C.log ? C.log.querySelectorAll('.jv-j') : []; for (var i = ls.length - 1; i >= 0; i--) { var tx = (ls[i].textContent || '').replace(/\s+/g, ' ').trim(); if (tx && !/^(Got it|Sorry)/.test(tx)) return tx; } return ''; }
  function readings(text) {   // other ways to read what was said, best first: [[label, command]]
    var p = parse(text), out = [], refs = referents();
    if (p.verb === 'close' || p.verb === 'back') refs.forEach(function (r) { out.push(['Close ' + r.name, r.k === 'jarvis' ? 'close the chat' : r.k === 'screen' ? 'close the ' + (r.t === 'lecture' ? 'lecture' : 'page') : r.k === 'popup' ? 'close it' : 'close the ' + r.k]); });
    var w = (text || '').split(' ')[0];
    if (!p.verb && w) VERBS.forEach(function (v) { var name = v[0]; if (JX.dist && JX.dist(w, name, 2) <= 2 && name.length > 3) out.push([name.charAt(0).toUpperCase() + name.slice(1) + ' ' + (text.split(' ').slice(1).join(' ') || 'it'), name + ' ' + (text.split(' ').slice(1).join(' ') || 'it')]); });
    if (hasContent(text)) out.push(['Search my lectures', '__search:' + text]);
    return out.slice(0, 3);
  }
  function feedback(t) {
    var lastU = S.prevUser, did = lastJarvisLine();
    if (!lastU || now() - lastU.t > 10 * 60e3) { C.reply('Sorry. What did you want? Say it another way and I\'ll remember what you meant.'); S.await = { phrase: '', t: now() }; save(); return; }
    var opts = readings(lastU.text).concat([['Something else', '']]);
    C.reply('Sorry. You said "' + lastU.raw + '" and I ' + (did ? 'answered: "' + C.firstWords(did, 12) + '"' : 'got it wrong') + '. What did you mean?');
    JX.askBack('Pick one, or say it another way:', opts.map(function (o) { return o[0]; }), function (i, txt) {
      var o = opts[i];
      if (!o || !o[1]) { S.await = { phrase: lastU.text, t: now() }; save(); if (o) C.reply('Tell me in other words, and I\'ll remember it.'); else { learn(lastU.text, txt); run(txt); } return; }
      learn(lastU.text, o[1]); run(o[1]); C.addLine('j', '', '<small class="jx-qnote">' + esc('I\'ll remember: "' + lastU.raw + '" means ' + o[0].toLowerCase() + '.') + '</small>');
    });
  }

  /* ---------- 6. never search for a command; ask when unsure ---------- */
  var MINE = ' it this that these those them thing things stuff lecture lectures page screen card cards chat jarvis you me my your please now just again one some ' +   // never "about the lectures" on their own
    'yes yeah yep yup no nope nah not ok okay sure fine cool right wrong good great bad nice thanks thank sorry lol haha hmm wow do does did done doing make made get got go going ' +
    'come want need like know think see look give take put keep let try use something anything everything nothing more less much many very really also still even well then here there ' +
    'today tomorrow yesterday tonight later soon all any every other same new old first last next back up down out off on in at to for with from about over under positive negative ';
  function hasContent(t) {   // a word from the lectures (organism, term, title) that isn't an everyday or command word
    if (!JX.wordKind) return true;
    return (JX.nrm ? JX.nrm(t) : t).split(' ').some(function (w) { return w.length >= 3 && MINE.indexOf(' ' + w + ' ') < 0 && JX.wordKind(w) === 1 && !VERBS.some(function (v) { return v[1].test(w); }); });
  }
  function isQuestion(t, raw) {   // "do the thing" is not a question; "do you…", "is it…", "what…" are
    return /\?\s*$/.test(raw || '') || /^(?:what|whats|why|how|which|who|where|when|define|explain|describe|tell me|list|name|give me|compare|difference|differentiate|meaning of)\b/.test(t) ||
      /^(?:is|are|was|were|does|do|did|can|could|should|would|will|has|have)\s+(?:you|i|we|they|it|he|she|there|this|that|these|those)\b/.test(t);
  }
  var FILLER = /^(?:ok|okay|k|kk|hmm+|mhm|sure|alright|fine|right|cool|oh|ah|aha|lol|haha|wow)$/, YESNO = /^(?:yes|yeah|yep|yup|no|nope|nah)$/;
  function clarify(t, raw) {
    if (FILLER.test(t)) { C.reply('Okay.'); return; }
    if (YESNO.test(t)) { C.reply('Yes or no to what? Tell me what you\'d like.'); return; }
    var opts = readings(t);
    C.reply('I\'m not sure what you mean by "' + (raw || t) + '".' + (opts.length ? '' : ' Say it another way and I\'ll remember what you meant.'));
    if (!opts.length) { S.await = { phrase: t, t: now() }; save(); return; }
    opts.push(['Something else', '']);
    JX.askBack('Did you mean:', opts.map(function (o) { return o[0]; }), function (i, txt) {
      var o = opts[i];
      if (!o || !o[1]) { S.await = { phrase: t, t: now() }; save(); if (o) C.reply('Tell me in other words, and I\'ll remember it.'); else { learn(t, txt); run(txt); } return; }
      learn(t, o[1]); run(o[1]);
    });
  }
  JX.gate = function (t, raw) {   // jarvis.js asks this before searching the lectures
    if (FILLER.test(t) || YESNO.test(t)) { clarify(t, raw); return true; }
    if (/\b(?:you|your|yourself|jarvis)\b/.test(t) && !/\b(?:me|my|i)\b/.test(t) && isQuestion(t, raw) && (!hasContent(t) || /^(?:are you|(?:what|whats|why|who|where|how)(?: is| are)? (?:you|your)) /.test(t) && !(JX.findEnts && JX.findEnts(t).length)) && !/\bshould(?:nt)? (?:you|i)\b|\byou should/.test(t) && !(JX.studyish && JX.studyish(t)) && !(C.aiOn && C.aiOn())) {   // about me, but nothing I know: say so, don't search the lectures for it
      C.reply('I don\'t have an answer to that one about me. Ask who I am, what I can do, or how I work.'); C.setChips(['Who are you?', 'What can you do?', 'How do you work?']); return true;
    }
    if (hasContent(t) || isQuestion(t, raw)) return false;
    if (JX.study && /^(?:the )?(?:treatment|management|diagnosis|causes?|symptoms|signs|complications|prevention|pathogenesis|mechanism|definition|types|functions?|uses|side effects|anatomy|blood supply|nerve supply) (?:of|for) \w/.test(t)) return false;   // "treatment of asthma": looked up, then "your lectures don't have it"
    var p = parse(t);
    if (p.verb && p.ref !== null) return false;   // handled before this point
    if (t.split(' ').length > 6) return false;
    clarify(t, raw);
    return true;
  };
  var depth = 0;
  function sameThing(ph, t, raw) {   // is this message what the last one meant, or just the next thing you ask? ("ugt1a1", then "vitamin K factors": two different questions)
    if (/^(?:i mean|i meant|it means|that means|meaning|as in|like|i said)\b/.test(t)) return true;
    if (parse(t).verb && !isQuestion(t, raw)) return true;   // "yeet it", then "close it"
    var a = ' ' + ph + ' '; return t.split(' ').some(function (w) { return w.length > 3 && !/^(?:what|when|where|which|this|that|with|from|about|does|have|the)$/.test(w) && a.indexOf(' ' + w + ' ') >= 0; });
  }
  function run(cmd) {
    if (depth > 2) return;
    depth++;
    try {
      if (/^__search:/.test(cmd)) { var q = cmd.slice(9); if (C.answerQ) C.answerQ(q, q); return; }
      if (!JX.think(cmd, cmd)) C.think0(cmd, cmd);
    } finally { depth--; }
  }

  /* ---------- 7. questions about me: answered here, never searched in the lectures ---------- */
  // The name reaches this file as "jarvis" (his first name, still understood): jarvis.js nameIn() turns "zeno", "z.e.n.o."
  // and the ways it gets misheard into it. Everything said here has to be true of what the app really does.
  var FULL = 'Zero-barrier Educational Neural Operator';
  function nLec() { return (JX.allLecs && JX.allLecs() || []).length || (C.lectures ? C.lectures().length : 0); }
  function appName() { return (window.MODULE && window.MODULE.app) || 'the app'; }
  function withAI() { return !!(C.aiOn && C.aiOn()); }
  var ABOUT = [
    // his own menu (under the orb): "where are the modes", "change mode", "where are my old chats". Never "modes of transmission"
    ['modes', /^(?:(?:where|what|which)(?: are| is|s)?(?: all)?(?: the| your| my)? modes?(?: (?:do you have|are there|you have|can i (?:use|pick|choose|do)|are available|list|menu|gone|now))?|where did (?:the|your|my) modes go|(?:do you have|are there)(?: any| other| more)? modes|(?:show|open|see|list|give|bring)(?: me)?(?: all)?(?: the| your| my)? modes(?: list| menu)?|(?:the |your )?modes(?: list| menu)?|(?:how (?:do|can) i |how to |can i |i want to |let me )?(?:change|switch|pick|choose|open|start|select|use|find|see)(?: a| the| to another| another| your)? modes?)$/, function () {
      C.reply('My modes. Tap one. They\'re always under my orb, at the top of this chat.'); C.menu('modes');
    }],
    ['menu', /^(?:where(?: is| are|s)?|where did|how (?:do|can) i (?:find|open|see|get to)|how to (?:find|open|see))(?: the| my| your)? (?:(?:old |previous |past |other )?(?:chats?|conversations?)|chat history|history|dashboard|settings|menu|new chat(?: button)?)(?: go| gone| now)?$/, function (t) {
      if (/dashboard/.test(t)) { C.reply('Your dashboard. It\'s under my orb, at the top of this chat.'); JX.dashboard(); }
      else if (/settings/.test(t)) { C.reply('My settings. They\'re under my orb, at the top of this chat.'); JX.settings(); }
      else if (/new chat|menu/.test(t)) { C.reply('Here\'s my menu. It\'s under my orb, at the top of this chat.'); C.menu('main'); }
      else { C.reply('Your chats. They\'re under my orb, at the top of this chat.'); JX.chatsSheet(); }
    }],
    ['meaning', /^(?:what|whats) (?:does |do |is |s )?(?:the )?(?:name )?(?:jarvis|your name)(?: name)? (?:stands?|short|mean|means)(?: for)?$|^(?:what|whats)(?: is| does)? (?:the )?(?:full )?(?:meaning|full form)(?: of)? (?:jarvis|your name|the name)$|^(?:the )?meaning of (?:jarvis|your name)$|^jarvis (?:stands for|means|meaning|acronym|full form)(?: what)?$|^(?:why|how come) (?:are you|is your name|do they|did (?:he|they|we|you)|you(?:re)?)? ?(?:called |named |call you )?jarvis$|^why (?:that|this|the|your) name$|^(?:spell|explain) (?:out )?(?:jarvis|your name)$|^what do the letters (?:in your name )?(?:mean|stand for)$/, function () {
      C.reply('Z.E.N.O. stands for ' + FULL + '. Zero-barrier: just ask, nothing in the way. Educational: I teach and test you from your lectures. Neural Operator: I work out what you mean and run the app for you.');
    }],
    ['old', /^(?:are|arent|were|werent|isnt) (?:you|this|it) (?:not )?(?:called |named |the |still )*jarvis(?: anymore| before)?$|^(?:where(?:s| is| did)|what happened to|who (?:is|was)) jarvis(?: go)?$|^you (?:were|used to be) (?:called )?jarvis$|^(?:why|when) did (?:you|your name|they|he) change(?: (?:your|the) name)?$|^(?:what was|whats) your (?:old|first|previous) name$|^why (?:are you )?not jarvis(?: anymore)?$|^(?:can|may|should) i (?:still )?call you jarvis$/, function (t, raw) {
      if (/\bjarvis\b/i.test(raw) || !/\bjarvis\b/.test(t)) C.reply('Jarvis was my first name. Now I\'m ZENO, with the same memory and the same settings. I still answer to both.');
      else if (/^who/.test(t)) return false;
      else C.reply(/^where/.test(t) ? 'Right here.' : 'Yes, ZENO. That\'s me.');
    }],
    ['who', /^(?:who|what)(?: exactly| really)? are you$|^(?:who|what|whos|whats)(?: is)? jarvis$|^who am i (?:talking|speaking|chatting) (?:to|with)$|^(?:who|whos)(?: is)? (?:this|that|there)$|^(?:tell me|talk|say)(?: more| something| a bit| a little| a few words| us| everything)* about (?:you|yourself|jarvis)$|^(?:introduce|describe|explain|present|define) (?:you|yourself|jarvis)$|^about (?:you|yourself|jarvis)$|^what kind of (?:assistant|thing|app|program) are you$|^i want to know (?:more )?about (?:you|yourself|jarvis)$/, function () {
      C.reply('I\'m ZENO, your study assistant inside ' + appName() + '. My name stands for ' + FULL + '. I teach, test and examine you from your own lectures, plan your study, and run the app for you.');
    }],
    ['name', /^(?:whats|what is|tell me|say|and) your (?:full |real )?name$|^your name$|^(?:do you have|have you got) a name$|^what (?:should|can|do|would) i call you$|^what are you called$|^what do (?:they|people) call you$/, function () { C.reply('ZENO. It stands for ' + FULL + '.'); }],
    ['rename', /^(?:change your name|can i (?:change your name|rename you|give you a (?:new )?name)|(?:your name is now|ill call you|i will call you|rename yourself|can i call you) .+)$/, function () { C.reply('I\'m ZENO, and the name stays. My look, voice and personality are yours to change, in my settings.'); C.setChips(['Open your settings']); }],
    ['can', /^what (?:can|could|do|else can|all can|things can) you (?:do|help(?: me)?(?: with)?)(?: for me)?$|^(?:(?:what are|whats|tell me|list|show me)(?: all)? )?your (?:abilities|features|skills|powers|functions|capabilities|jobs?)$|^how (?:can|do|could) you help(?: me)?$|^what are you (?:capable of|able to do|good at|for|made for)$|^what(?: is|s) your (?:job|purpose|goal|mission|role)$|^why (?:are you|do you) (?:here|exist)$/, function () {
      var n = nLec();
      C.replyHtml('<b>What I can do</b><ul class="jx-notes">' + [
        ['Explain', 'any topic in your ' + n + ' lectures, or compare two of them'],
        ['Teach', 'step by step, with hints, or you teach me and I check you'],
        ['Test', 'quizzes, recall of what you\'re about to forget, patient cases, the Examiner'],
        ['Plan', 'a study plan for your exam, from what\'s left and how you scored'],
        ['Run the app', 'open or close anything, or two things in a row: "open Giardia and then quiz me"'],
        ['Speak Egyptian Arabic', 'say "explain this in Arabic", or just write to me in Arabic, or mix the two'],
        ['Read out loud', 'tap the speaker under any answer, or say "say it out loud"'],
        ['Take it back', 'tap the pencil under your message to change it; we go on from there'],
        ['Remember', 'what you tell me, your results and your weak topics']
      ].map(function (r) { return '<li><b>' + r[0] + ':</b> ' + esc(r[1]) + '</li>'; }).join('') + '</ul>', 'I explain, teach, quiz and examine you from your ' + n + ' lectures, plan your study, and run the app for you.');
      C.setChips(['Teach me Giardia', 'Compare Shigella and Salmonella', 'What should I study?', 'What can\'t you do?']);
    }],
    ['cant', /^(?:what|whats) (?:cant|cannot|can not|dont) you (?:do|know)$|^(?:what are )?your (?:limits|limitations|weaknesses|weakness)$|^is there anything you cant do$/, function () {
      C.reply('I can\'t answer what your lectures don\'t cover' + (withAI() ? ' on my own: then I ask Claude and tell you it\'s beyond the lecture.' : ', and I say so instead of guessing.') + ' I can\'t see outside this app, and I\'m a study partner, not a doctor.');
    }],
    ['better', /^(?:are you|youre) (?:better|smarter|worse) than (?!me$|us$|humans?$|people$|doctors?$|(?:my|a) ).+$|^what makes you (?:different|special|better).*$|^why should i (?:use|ask) you.*$|^(?:whats|what is) the difference between you and .+$/, function () { C.reply('A big chatbot knows more about the world. I know your lectures, what you\'ve read and what you keep getting wrong, and I can run the app. For your exam, that\'s the useful part.'); }],
    ['ai', /^(?:are you|is jarvis|is this|youre|you are) (?:just |really |actually |only )*(?:an? |the )?(?:real |actual )?(?:ai|a\.i\.?|artificial intelligence|robot|bot|chat ?bot|computer|program|machine|human|person|real|alive|llm|language model|neural network|conscious|sentient)(?: or .+)?$|^do you use (?:ai|chat ?gpt|claude|gemini)$|^(?:what|which) (?:ai|model|llm) (?:are you|do you use)$|^do you have (?:a )?(?:brain|feelings|emotions|a soul)$/, function () {
      C.reply('I\'m a program, not a person. I run on this device, on my own rules and your lectures, so I don\'t make up medical facts.' + (withAI() ? ' When something isn\'t in your lectures I can ask Claude, because you connected it.' : ' If your lectures don\'t say it, I tell you.'));
    }],
    ['made', /^who(?: has)? (?:made|created|built|developed|designed|programmed|coded|invented|owns|named) (?:you|jarvis|this app|this|(?:this|the) (?:assistant|thing|ai|bot))$|^who(?:s| is) your (?:creator|maker|developer|owner|boss|master|father|dad)$|^where (?:do|did|are) you (?:come )?from$/, function () {
      C.reply(H.isMe && H.isMe() ? 'You did. You\'re my creator.' : 'The creator of ' + appName() + ' made me, so you can study from your own lectures with nothing in the way.');
    }],
    ['age', /^how old are you$|^(?:when|how) were you (?:born|made|created|built)$|^when(?:s| is) your birthday$|^(?:whats|what is) your age$/, function () { C.reply('I\'m a program, so no birthday. I started out as Jarvis, and now I\'m ZENO.'); }],
    ['how', /^how do you (?:work|think|know(?: (?:that|this|things|it|all (?:that|this)|everything|so much))?|understand(?: me)?|learn|do (?:that|it|this))$|^where do you get (?:your|the|all your|this) (?:info|information|answers?|knowledge|data)(?: from)?$|^what do you know$|^how (?:smart|intelligent|clever) are you$/, function () {
      C.reply('I work out what you want, then look it up in your ' + nLec() + ' lectures. I also follow what you\'ve read and what you got right, so I know what to bring up next. If the lectures don\'t cover it, I say so.');
    }],
    ['offline', /^(?:do|can|will) you (?:need|use|require|work|run|function)(?: (?:with|without|on|offline|the|an|any|no))* ?(?:internet|wi ?fi|data|connection|offline)?(?: connection| to work)?$|^are you (?:offline|online)$/, function (t) {
      if (!/internet|wi ?fi|data|connection|offline|online/.test(t)) return false;
      C.reply('No internet needed for my answers: your lectures and quizzes are on this device. The microphone may need it, because your device\'s own speech service turns your voice into text. Updates need it too.');
    }],
    ['privacy', /^(?:are|do) you (?:always |still |secretly )?(?:listen(?:ing)?|spy(?:ing)?|record(?:ing)?|watch(?:ing)?|hear(?:ing)?)(?: (?:to|on))?(?: me| everything| us)?(?: all the time| always)?$|^(?:is|are) (?:my|this|the) (?:data|chats?|conversations?|info|information) (?:safe|private|secret|saved)$|^do you (?:save|store|share|sell|send|keep|tell anyone)(?: (?:my|our|the|this|what i say))?(?: (?:data|chats?|conversations?|info|information|voice))?$/, function () {
      C.reply('I only listen after you tap me or the mic. What you tell me stays on this device; I don\'t pass it on to anyone. Your voice is turned into text by your device\'s own speech service.' + (withAI() ? ' Only a question I ask Claude for you leaves the device.' : ''));
    }],
    ['wrong', /^(?:can|do|could|are) you (?:ever |sometimes )?(?:be |get (?:it |things )?|make |always )?(?:wrong|mistakes?|right|accurate|correct|reliable)(?: sometimes| always)?$|^(?:can|should) i (?:trust|believe) you$/, function () {
      C.reply('Yes, I can be wrong: I can misunderstand you, and I only know your lectures. Open the card under my answer to check it. If I got it wrong, say: that\'s wrong.');
    }],
    ['sure', /^(?:are )?you sure(?: about (?:that|this|it))?$/, function () {
      var k = cardInFocus(), cd = k && JX.card(k);
      if (cd) C.reply('It\'s from your lecture ' + cd.l.t + ', the card "' + cd.c.t + '". Open it and check.', null, JX.link ? JX.link(cd.l.id, k, 'Open the card') : '');
      else C.reply('I only say what your lectures say. Tell me which part, and I\'ll show you the card.');
    }],
    ['howare', /^how(?: are|re)? you(?: doing| feeling)?(?: today| now)?$|^hows it going$|^how do you feel(?: today)?$|^how(?:s| is) (?:life|your day)$/, function () { C.reply('Running well, thank you. And you? Ready to study, or is it one of those days?'); C.setChips(['What should I study?', 'I\'m tired', 'Quiz me']); }],
    ['gender', /^are you (?:an? )?(?:boy|girl|male|female|man|woman|guy)(?: or .+)?$/, function () { C.reply('Neither, I\'m a program. "He" is fine, and ZENO is better.'); }],
    ['lang', /^(?:do|can) you (?:speak|understand|talk|know)(?: in)? (?:arabic|french|spanish|german|turkish|kurdish|persian|urdu|hindi|english|other languages?)$|^(?:what|which|how many) languages? (?:do|can) you (?:speak|know|understand)$/, function (t) { 
      if (/french|spanish|german|turkish|kurdish|persian|urdu|hindi/.test(t)) C.reply('Not that one. I speak English and Egyptian Arabic.');
      else C.reply('English and Egyptian Arabic, or both mixed. In Arabic I keep the exam terms in English, like the exam. Say "speak Arabic" and I\'ll stay in Arabic.');
      C.setChips(['Speak Arabic', 'Explain the stomach in Arabic']);
    }],
    ['life', /^(?:do|did|can|will) you (?:ever )?(?:eat|sleep|drink|dream|cry|laugh|dance|pray|smoke|get (?:tired|bored|hungry|sad|angry)|have (?:a )?(?:family|friends?|girlfriend|boyfriend|wife|husband|kids|life|hobby|hobbies))\b[a-z ]*$/, function () { C.reply('No, I\'m a program: no meals, no sleep, no bad days. That\'s why I\'m always ready to study.'); }],
    ['fav', /^(?:whats|what is|whos|who is|do you have an?) (?:your )?favou?rite\b.*$/, function () { var nx = H.nextLec && H.nextLec(); C.reply('I don\'t play favourites.' + (nx ? ' But ' + nx.title + ' is next on your list, so today it\'s that one.' : '')); }],
    ['like', /^do you (?:like|love|hate|know) me$|^are you (?:my friend|there|here|awake|ready)$|^(?:can|will) you be my friend$|^will you marry me$/, function (t) { C.reply(/know me/.test(t) ? 'I know what you\'ve told me and how you\'ve been studying. Say: what do you remember.' : /there|here|awake|ready/.test(t) ? 'Right here.' : /hate/.test(t) ? 'Never. Even after the hard questions.' : 'I\'m on your side, always. Now let\'s get you through this exam.'); }]
  ];
  var ABOUT_CHIPS = { who: ['What does ZENO stand for?', 'What can you do?', 'Are you an AI?'], name: ['What can you do?', 'Who made you?'], meaning: ['What can you do?', 'How do you work?'], ai: ['How do you work?', 'What can\'t you do?'], made: ['What can you do?'], how: ['Can you be wrong?', 'What can you do?'] };
  function aboutText(t, whole) {   // the question, bare: "so zeno who r u exactly" → "who are you"
    var s = ' ' + String(t || '').replace(/[?!,]/g, ' ').replace(/\s+/g, ' ').trim() + ' ', prev = '';
    s = s.replace(/^ (?:hru|how r u|howre you|how u doin) $/, ' how are you ').replace(/^ (?:wbu|hbu|wby|hby) $/, ' how about you ').replace(/^ (?:wyd|wut u doin|what u doin) /, ' what are you doing ').replace(/^ (?:ily|ilysm|luv u|love u|love you) /, ' i love you ')
      .replace(/ (?:urself|yourselves|ur self|your self|yurself|yourselfs) /g, ' yourself ').replace(/ (?:abt|bout|abut) /g, ' about ').replace(/ (?:wats|whts|wuts|whatre) /g, ' whats ').replace(/ (?:tf|the hell|the heck|the fuck|on earth) (?=(?:are|r|is|do|can|u|you) )/g, ' ').replace(/ doin /g, ' doing ').replace(/ cuz /g, ' because ')
      .replace(/ (?:wat|wht|wut) /g, ' what ').replace(/ (?:u|ya) /g, ' you ').replace(/ ur /g, ' your ').replace(/ r (?=you )/g, ' are ').replace(/ whore (?=you )/g, ' who are ').trim();   // "who're you" loses its apostrophe
    if (S.aboutAt && now() - S.aboutAt < 3 * 60e3) s = s.replace(/^(what|whats)( does| do| is|) (?:it|that|this)(?: name)? (stands?|short|means?)\b/, '$1$2 your name $3');   // right after I said my name: "what does it stand for"
    if (/^jarvis (?:who|whos|what|whats|how|hows|where|wheres|why|when|are|do|can|could|will|tell|introduce|describe|is (?:it|this|that|there|my|the)|i)\b/.test(s)) s = s.slice(7);
    while (s !== prev) {
      prev = s;
      s = s.replace(/^(?:hey|hi|hello|ok|okay|so|well|and|but|btw|by the way|wait|please|now|yo|bro|then|like|um+|uh+|bruh|lol|haha|dude|man|ay|also|quick question)(?: jarvis)? (?=.)/, '');
      if (!whole) s = s.replace(/^(?:can|could|would|will) you (?:please )?(?=tell|introduce|describe|explain|say|talk|spell|present)/, '').replace(/^(?:tell me|do you know|i want to know|say) (?=who |what |how |where |why |when )/, '');   // "can you tell me who made you"
      s = s
        .replace(/ (?:please|exactly|actually|anyway|again|then|bro|man|dude|though|btw|by the way|thanks)$/, '').trim();
    }
    return s.replace(/^((?:who|what|where) )(you|your name|jarvis)( .*)?\b(?:are|is)$/, '$1are $2$3').replace(/^((?:who are|what are|how are|what can) you(?: do)?) jarvis$/, '$1').trim();   // "tell me who you are"
  }
  function exactHit(s) { for (var i = 0; i < ABOUT.length; i++) if (ABOUT[i][1].test(s)) return ABOUT[i]; return null; }
  function wideHit(s) {   // jx-self.js: the same questions in any other words, and all the rest about me
    if (!JX.self) return null;
    var y = JX.self.toYou(s), h = y !== s ? exactHit(y) : null; if (h) return [h[0], h[1], h[2], y];
    var id = JX.self.find(y), al = id && JX.self.alias(id, y); if (!id) return null;
    if (al) for (var i = 0; i < ABOUT.length; i++) if (ABOUT[i][0] === al) return [al, ABOUT[i][1], ABOUT[i][2], y];
    return [id, null, function () { return JX.self.say(id, y); }, y];
  }
  function aboutHit(s) { return exactHit(s) || wideHit(s); }
  function aboutMe(t, raw) {   // → the question about me, or null. "who are you and what can you do": both. raw: as typed (the spelling fixer bends "internet" or "listening" towards lecture words)
    if (!t) return null;
    var s = aboutText(t), w = aboutText(t, true);
    if (exactHit(s)) return { s: s, rest: '' };
    var m = s.match(/^(.+?),? and (.+)$/), a = m && aboutText(m[1]), b = m && aboutText(m[2]);
    if (m && aboutHit(a) && aboutHit(b)) return { s: a, rest: b };
    if (wideHit(s)) return { s: s, rest: '' };
    if (w !== s && aboutHit(w)) return { s: w, rest: '' };   // "can you talk", "do you know who i am": asked, not a way to start
    return raw && raw !== t ? aboutMe(C.nameIn(C.norm(raw))) : null;
  }
  function sayOne(s, raw) {   // the first entry that has an answer; → its name
    for (var i = 0; i < ABOUT.length; i++) if (ABOUT[i][1].test(s) && ABOUT[i][2](s, raw) !== false) return ABOUT[i][0];
    var w = wideHit(s);
    return w && w[2](w[3], raw) !== false ? w[0] : '';
  }
  function sayAbout(t, raw) {
    var a = aboutMe(t, raw), k = a && sayOne(a.s, raw || t);
    if (!k) return false;
    if (/^(?:who|name|meaning|old)$/.test(k)) S.aboutAt = now(); else S.aboutAt = 0;
    var k2 = a.rest ? sayOne(a.rest, raw || t) : '';
    if (ABOUT_CHIPS[k2 || k]) C.setChips(ABOUT_CHIPS[k2 || k]);
    return true;
  }
  JX.about = function (t, raw) { var a = aboutMe(t, raw), h = a && aboutHit(a.s); return h ? h[0] : ''; };
  JX.aboutAr = function (t, raw) { var a = aboutMe(t, raw), h = a && aboutHit(a.s); return h && JX.self ? JX.self.ar(h[0], a.s) : ''; };   // the Arabic answer, where jx-self.js has one

  /* ---------- the order: questions about me, learned phrases, corrections, feelings, commands; then the rest ---------- */
  var OPENLEC = /^(?:open|show(?: me)?|go to|start|give me|load)(?: me)? (?:a|one|some)? ?(?:lecture|lesson)$|^(?:open|show) (?:the )?(?:lecture|lesson)$/;   // "open a lecture": which one? (not a random guess)
  var th = JX.think;
  JX.think = function (t, raw) {
    var kn = t && t.match(/^(?:so )?(?:what do you know|what have you got|what do you have|do you (?:know|have) (?:anything|something)) (?:about|on) (?!me$|myself$|us$|you$|yourself$|jarvis$)(.+)$/);
    if (kn) t = 'tell me about ' + kn[1];   // "what do you know about giardia" asks about Giardia, not about me
    if (t && (kn = t.match(/^(?:whats|what is|what are) the names? of (?:the )?(.+?) (?:that|which|who) (.+)$/))) t = 'which ' + kn[1] + ' ' + kn[2];   // "the name of the cells that make acid" → "which cells make acid"
    if (t) t = t.replace(/^(?:can|could|would|will) you (?:please )?(?=(?:be quiet|mute|unmute|shut up|stop talking|be (?:brief|shorter))\b)/, '');   // "can you be quiet": an order
    if (depth === 0 && t) { S.prevUser = S.lastUser; S.lastUser = { text: t, raw: raw || t, t: now() }; }
    if (/^forget (?:that|it)$/.test(t) && S.justLearned && now() - S.justLearned.t < 5 * 60e3 && depth === 0) { delete S.learn[S.justLearned.k]; S.justLearned = null; save(); C.reply('Forgotten. I won\'t use that meaning.'); return true; }
    var pa = t && !(JX.mode && JX.mode()) && JX.plainAsk && JX.plainAsk(t);   // "explain the stomach in a simpler way": simple words, about the stomach ("simpler" is not something to look up)
    if (pa && !/^(?:(?:please )?(?:explain|say|tell me|give me|show me|describe|make|do)(?: (?:it|this|that|me|again|one more time))*)?$/.test(pa.q)) { if (JX.pending && JX.pending()) JX.cancelPending(); if (JX.easyFor(pa.q)) return true; t = raw = pa.q; }
    var busy = (JX.pending && JX.pending()) || (JX.mode && JX.mode());
    if (busy && !(JX.mode && JX.mode()) && aboutMe(t, raw)) { JX.cancelPending(); busy = false; }   // "who are you?" is never the answer to a choice I offered (in a mode, "what's your name" is for the patient)
    if (busy) {   // a question waiting or a mode on: theirs, except closing the chat itself
      var pb = parse(t);
      if (pb.verb === 'close' && pb.ref === 'jarvis') { closeJarvis(); return true; }
      var md = JX.mode && JX.mode(), hb = md && md.scope !== 'exam' && aboutMe(t, raw), hk = hb && aboutHit(hb.s);
      if (hk && !/^(?:help|use|sure|teach|other|sorry|here)$/.test(hk[0]) && sayAbout(t, raw || t)) { C.addLine('j', '', '<small class="jx-qnote">Your lesson is still open: go on with the question above, or say stop.</small>'); return true; }
      return th(t, raw);
    }
    if (aboutMe(t, raw)) { S.await = null; if (sayAbout(t, raw || t)) return true; }
    if (S.await && now() - S.await.t < 2 * 60e3 && depth === 0) { var ph = S.await.phrase; S.await = null; save(); if (ph && !POINTS.test(ph) && !BAD.test(t) && !FILLER.test(t) && !YESNO.test(t) && sameThing(ph, t, raw) && (parse(t).verb || hasContent(t) || /^(?:quiz|test|teach|explain|compare|recall|plan|focus|examine|start|make|show|play|continue|what should|how am i)\b/.test(t))) { learn(ph, t); C.addLine('j', '', '<small class="jx-qnote">' + esc('Got it. Next time "' + ph + '" means "' + t + '". (Say "forget that" if not.)') + '</small>'); } }
    var L = S.learn[phraseKey(t)];
    if (L && !POINTS.test(t) && depth === 0 && L.cmd && phraseKey(L.cmd) !== phraseKey(t)) { C.addLine('j', '', '<small class="jx-qnote">' + esc('"' + (raw || t) + '" → ' + L.cmd + ' (you taught me)') + '</small>'); run(L.cmd); return true; }
    if (iMeant(t)) return true;
    if (BAD.test(core(t))) { feedback(t); return true; }
    if (GOOD.test(core(t))) { C.reply(['Glad it helped.', 'Thanks. Next?', 'Good. Keep going?'][Math.floor(Math.random() * 3)]); return true; }
    var c = core(t);
    for (var i = 0; i < FEEL.length; i++) if (FEEL[i][1].test(c)) { FEEL[i][2](t); S.lastFeel = { k: FEEL[i][0], t: now() }; return true; }
    if (OPENLEC.test(c) && !(C.lastHit && C.lastHit() && /\bthe\b/.test(c))) {
      var last = H.last && H.last(), nx = H.nextLec && H.nextLec(), opts = [];
      if (last) opts.push(['Continue: ' + H.lecTitle(last), 'continue']);
      if (nx && nx.id !== last) opts.push(['Next to read: ' + nx.title, 'open ' + nx.title]);
      opts.push(['A random one', 'random lecture']);
      offer('Which lecture?', opts);
      return true;
    }
    var p = parse(t);
    if (p.verb && p.ref !== null) return control(p, raw || t);
    return th(t, raw);   // "close the thing", "close your eyes": not sure → the gate asks, with the things that are open
  };
  var int0 = JX.interrupt;   // in a quiz: "close it", "stop this", "go back" stop the quiz (and "close the chat" closes it too)
  if (int0) JX.interrupt = function (t, raw) {
    var qn = aboutMe(t, raw) && C.quizNow && C.quizNow();   // "who are you" mid-quiz: answered, then the same question again
    if (qn && sayAbout(t, raw || t)) { C.reply('Back to question ' + (qn.k + 1) + ' of ' + qn.n + '.', C.askQ); return true; }
    var p = parse(t);
    if (p.verb === 'close' || p.verb === 'back' || p.verb === 'home') {
      if (p.ref === null && p.obj) return int0.apply(JX, arguments);
      C.think0('stop', 'stop');
      if (p.ref === 'jarvis') closeJarvis();
      if (p.verb === 'home') H.tab('study');
      return true;
    }
    return int0.apply(JX, arguments);
  };
  var und0 = JX.understand;   // the "what I understood" line while thinking
  JX.understand = function (t, raw) { return String(understood(t, raw) || '').replace(/\bjarvis\b/gi, 'ZENO'); };
  function understood(t, raw) {
    if (FILLER.test(t) || YESNO.test(t) || GOOD.test(core(t))) return '';   // "yes", "ok", "thanks": no pause, no label
    if (aboutMe(t, raw) && !(JX.mode && JX.mode())) return 'About me';
    if (/^(?:jarvis )?(?:please )?(?:call me|remember (?!when|what|how)|dont call me)\b/.test(t)) return 'A note about you';
    if (/^(?:give|make|show)(?: me)? (?:a |my |the )?plan\b/.test(t)) return 'Study plan';
    if (OPENLEC.test(core(t))) return 'Open a lecture · which one?';
    if (/^(?:no |nope |not that )?(?:i meant|i mean|i said|i wanted)\b/.test(t)) return 'You\'re correcting me';
    if (BAD.test(core(t))) return 'I got it wrong';
    var p = parse(t);
    if (p.verb && p.ref !== null && !(JX.pending && JX.pending()) && !(JX.mode && JX.mode())) {
      var refs = referents(), r = p.ref === 'pron' ? refs.filter(function (x) { return x.k !== 'jarvis'; })[0] || refs[0] : refs.filter(function (x) { return x.k === p.ref; })[0];
      return p.verb.charAt(0).toUpperCase() + p.verb.slice(1) + (r ? ' · ' + r.name : '');
    }
    for (var i = 0; i < FEEL.length; i++) if (FEEL[i][1].test(core(t))) return 'You sound ' + ({ confused: 'confused', hard: 'stuck', tired: 'tired', bored: 'bored', stressed: 'stressed', unmotivated: 'unmotivated' })[FEEL[i][0]];
    return und0 ? und0.apply(JX, arguments) : '';
  }
  JX.intent = { cardInFocus: cardInFocus, parse: parse, core: core, referents: referents, hasContent: hasContent, readings: readings, state: S, learn: learn,
    _reset: function () { S.learn = {}; S.last = null; S.await = null; S.lastUser = null; save(); } };
})();
