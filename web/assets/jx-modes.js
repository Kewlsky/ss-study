/* Jarvis's modes (v3.1 Nexus): Tutor, Recall, Lecture, Focus and Emergency (Clinical and the Examiner are jx-clinic.js).
   One mode at a time. While a mode is open it hears your words first ("next", "skip", your answers); a real question
   ("what is urease?") still goes to the brain, and the mode waits. "Stop" ends it; starting another one pauses it and
   "resume" brings it back, also next time you open the app (Tutor, Recall, Lecture).
   Answers you say or type are marked by their meaning words, not their exact wording: most of the key words = right,
   some = partly right; an opposite ("negative" for "positive") = wrong. You can always say "I was right". */
(function () {
  'use strict';
  var C = window.JXCORE, JX = window.JX;
  if (!C || !JX) return;
  var H = C.H, esc = C.esc, cfg = JX.cfg;

  /* ---------- the framework ---------- */
  var mode = null, paused = null, STARTERS = [], MODESTART = {};
  JX.mode = function () { return mode; };
  JX.modeOn = function () { return !!mode; };
  JX.baseState = function () { return mode ? { s: mode.s, label: mode.label ? mode.label() : mode.name } : null; };
  JX.modeChips = function () { return mode && mode.chips ? mode.chips() : null; };
  JX.busy = function () { return !!(mode && mode.waiting); };
  JX.quietNow = function () { return !!(mode && mode.quiet); };
  JX.addStarter = function (f) { STARTERS.push(f); };
  JX.addMode = function (id, f) { MODESTART[id] = f; };
  function bar() {   // the strip under the chat's head: which mode is on, and how far along
    var b = C.modebar;
    if (!mode) { b.hidden = true; b.innerHTML = ''; return; }
    b.hidden = false;
    b.className = 'jv-modebar m-' + mode.id;
    b.innerHTML = '<b>' + esc(mode.name) + '</b><span>' + esc(mode.where ? mode.where() : '') + '</span>' + (mode.prog ? '<i style="--w:' + Math.round(mode.prog() * 100) + '%"></i>' : '') + '<button type="button" data-jxstop="1" aria-label="End ' + esc(mode.name) + '">End</button>';
  }
  JX.modeBar = bar;
  C.modebar.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-jxstop]')) C.hear('stop'); });
  function enter(m) {
    if (C.demo && !C.demoModes.test(m.id)) { C.demoNo((m.name || 'This') + ' mode is'); C.demoSilence(); return; }   // the web demo: only Lecture and Focus (jarvis.js "the web demo")
    if (mode && mode !== m) {
      if (mode.lobby && fam(m.id) === fam(mode.id)) m.back = mode;   // a station picked from the Examiner's menu: the menu waits behind it
      else if (mode.keep) { paused = mode; C.addLine('j', '', '<small class="jx-qnote">' + esc(mode.name + ' is paused. Say "resume" to go back to it.') + '</small>'); }
      else { var old = mode; if (old.back && fam(old.id) === fam(m.id)) m.back = old.back; old.back = null; old.stop(true); }
    }
    chatFor(m);
    mode = m; C.clearQueue && 0;
    C.setState('idle'); bar();
  }
  function leave(silent) {
    var m = mode; mode = null;
    if (m && m.back) {   // a station ended: back to the Examiner's menu, in the same chat
      var b = m.back; m.back = null; mode = b; bar(); C.setState('idle'); C.homeChips();
      C.addLine('j', '', '<small class="jx-qnote">' + esc(b.backMsg || 'Back to ' + b.name + '.') + '</small>');
      C.after(); return;
    }
    bar(); C.setState('idle'); C.homeChips();
    if (m && m.keep && JX.mem.resume && JX.mem.resume.m === m.id) { JX.mem.resume = null; JX.saveMem(); }
    if (m && fam(m.id) === cur.m) cur.done = true;   // this mode's chat is over: what you type next starts a normal chat
    if (!silent && paused) C.addLine('j', '', '<small class="jx-qnote">' + esc(paused.name + ' is still paused. Say "resume" to go back.') + '</small>');
    C.after();
  }
  JX.enterMode = enter; JX.leaveMode = leave;
  function endMode() {   // a new chat or an old one: the mode that's on is paused (Tutor, Recall, Lecture) or ended
    if (!mode) return;
    var m0 = mode; m0.back = null;
    if (m0.keep) { paused = m0; mode = null; bar(); }
    else { m0.stop(true); if (mode === m0) { mode = null; bar(); } }
    C.setState('idle');
  }

  /* ---------- chats: every mode opens its own chat; old chats wait in a list (on this phone only) ---------- */
  var CHATS = 'jx-chats', MAXC = 20, MAXL = 60, saveT = 0;
  var NAMES = { '': 'Chat', tutor: 'Tutor', recall: 'Recall', lecture: 'Lecture', clinical: 'Clinical', examiner: 'Examiner', focus: 'Focus', emergency: 'Emergency' };
  function fam(id) { return id === 'skill' ? 'examiner' : id || ''; }
  function newId() { return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  var cur = { id: newId(), m: '', t: Date.now(), sig: '' };
  function loadChats() { try { var a = JSON.parse(localStorage.getItem(CHATS) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function writeChats(a) {
    for (var n = a.length; n >= 0; n--) { try { localStorage.setItem(CHATS, JSON.stringify(a.slice(0, n))); return; } catch (e) {} }   // full storage: keep fewer
  }
  function findChat(id) { return loadChats().filter(function (c) { return c.id === id; })[0]; }
  function isUser(l) { return /(^| )jv-u( |$)/.test(l[0]); }
  function txt(html) { var d = document.createElement('div'); d.innerHTML = html; return (d.textContent || '').replace(/\s+/g, ' ').trim(); }
  function snap() {
    var out = [];
    Array.prototype.forEach.call(C.log.children, function (p) {
      if (p.classList.contains('jx-thinking') || p.classList.contains('jx-chatnote')) return;
      out.push([p.className, p.innerHTML.length > 6000 ? p.innerHTML.slice(0, 6000) : p.innerHTML]);
    });
    return out.slice(-MAXL);
  }
  function sig(lines) { var l = lines[lines.length - 1]; return lines.length + '|' + (l ? l[1].length + l[1].slice(-60) : ''); }
  function titleNow(lines) {
    if (mode && fam(mode.id) === cur.m && !mode.lobby) { var w = mode.where ? mode.where() : ''; cur.n = (mode.id === 'skill' ? 'Skill lab' : mode.name) + (w ? ' · ' + w : ''); }
    if (cur.n) return cur.n;
    if (cur.m) return NAMES[cur.m] || 'Chat';
    var u = lines.filter(isUser)[0];
    return u ? C.firstWords(txt(u[1]), 9) : 'Chat';
  }
  function saveCur() {
    clearTimeout(saveT);
    var lines = snap();
    if (!lines.some(isUser) || sig(lines) === cur.sig) return;   // nothing said yet, or nothing new
    var all = loadChats().filter(function (c) { return c.id !== cur.id; });
    all.unshift({ id: cur.id, m: cur.m, n: titleNow(lines), t: cur.t, u: Date.now(), lines: lines });
    writeChats(all.slice(0, MAXC));
    cur.sig = sig(lines);
  }
  JX.saveChat = saveCur;
  new MutationObserver(function () { clearTimeout(saveT); saveT = setTimeout(saveCur, 900); }).observe(C.log, { childList: true, subtree: true, characterData: true });
  document.addEventListener('visibilitychange', function () { if (document.hidden) saveCur(); });
  window.addEventListener('pagehide', saveCur);
  function lastAsk() {   // your line that started this ("teach me Giardia"), if nothing has answered it yet
    for (var p = C.log.lastElementChild; p; p = p.previousElementSibling) {
      if (p.classList.contains('jv-u')) return p;
      if (!(p.classList.contains('jx-thinking') || (p.children.length === 1 && p.firstElementChild.classList.contains('jx-qnote')))) return null;
    }
    return null;
  }
  function wipe() {   // a different chat: my short memory of this one goes
    if (C.forget) C.forget();
    var cx = JX.ctx; if (cx) { cx.ents = []; cx.intent = null; cx.more = null; cx.list = null; }
    if (JX.cancelPending) JX.cancelPending();
  }
  function newChat(f, carry) {
    var ask = carry ? lastAsk() : null;
    if (ask) ask.parentNode.removeChild(ask);
    saveCur();
    cur = { id: newId(), m: f || '', t: Date.now(), sig: '' };
    C.log.innerHTML = ''; C.log.classList.remove('jv-old');
    if (ask) C.log.appendChild(ask);
    wipe();
  }
  JX.rewind = function () {   // you edited an earlier line (jarvis.js): any mode ends, and this chat goes on as an ordinary one
    if (mode) { var m0 = mode; m0.back = null; m0.stop(true); if (mode === m0) { mode = null; bar(); } C.setState('idle'); }
    if (paused && paused.chat === cur.id) paused = null;
    cur.m = ''; cur.n = ''; cur.done = false; cur.sig = '';
    C.log.classList.remove('jv-old');
  };
  JX.rewound = function () {   // nothing left of it: the saved copy goes too (the next line saves it again)
    if (!snap().some(isUser)) writeChats(loadChats().filter(function (c) { return c.id !== cur.id; }));
  };
  function chatFor(m) {   // a mode gets its own chat; a station opened from the Examiner's menu stays in the Examiner's chat
    var f = fam(m.id);
    if (cur.m !== f || cur.done) newChat(f, true);
    cur.done = false; m.chat = cur.id;
  }
  function showChat(c, live, carry) {
    var ask = carry ? lastAsk() : null;
    if (ask) ask.parentNode.removeChild(ask);
    saveCur();
    cur = { id: c.id, m: c.m || '', n: c.n, t: c.t, done: !live && !!c.m };
    C.log.innerHTML = c.lines.map(function (l) { return '<p class="' + esc(l[0]) + '">' + l[1] + '</p>'; }).join('');
    if (!c.m && C.act) Array.prototype.forEach.call(C.log.children, C.act);   // chats saved before these buttons existed
    cur.sig = sig(snap());
    C.log.classList.toggle('jv-old', !live && !!c.m);
    if (ask) C.log.appendChild(ask);
    wipe();
    if (cur.done) { var p = C.addLine('j', '', '<small class="jx-qnote">' + esc('This ' + (NAMES[c.m] || '') + ' chat has ended. Type to start a new chat, or tap ' + (NAMES[c.m] || 'the mode') + ' to go again.') + '</small>'); if (p) p.classList.add('jx-chatnote'); }
    C.homeChips();
    C.log.scrollTop = C.log.scrollHeight;
  }
  JX.newChat = function (quiet) {   // the + button, or "new chat"
    endMode(); newChat('');
    if (!quiet) C.addLine('j', 'New chat. What shall we study?');
    C.homeChips(); C.after();
  };
  JX.beforeHear = function () {   // you type after a mode's chat has ended (or in an old one): a fresh, normal chat
    if (!mode && cur.done) newChat('');
  };
  function openChat(id) {
    if (id === cur.id) return;
    var c = findChat(id); if (!c) return;
    var p = paused && paused.chat === id ? paused : null;
    endMode();
    if (p) { paused = p; resume(); return; }   // a paused Tutor/Recall/Lecture: back to it, in its own chat
    showChat(c, !c.m, false);
  }
  function ago(t) {
    var s = (Date.now() - t) / 1000;
    return s < 60 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? Math.round(s / 3600) + ' h ago' : s < 172800 ? 'yesterday' : new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  }
  function chatsSheet() {
    saveCur();
    var all = loadChats();
    var h = '<div class="jx-chtop"><button type="button" class="jx-go" data-jxnew="1">+ New chat</button><small class="jx-muted">Each mode opens its own chat. Your last ' + MAXC + ' chats stay here, on this phone only.</small></div>' +
      (all.length ? '<div class="jx-chlist">' + all.map(function (c) {
        var n = c.lines.filter(isUser).length, on = c.id === cur.id;
        return '<div class="jx-chrow m-' + esc(c.m || 'chat') + (on ? ' on' : '') + '"><button type="button" class="jx-chopen" data-jxchat="' + esc(c.id) + '"><i>' + esc(NAMES[c.m] || 'Chat') + (paused && paused.chat === c.id ? ' · paused' : '') + '</i><b>' + esc(c.n || 'Chat') + '</b>' +
          '<small>' + (on ? 'Open now · ' : '') + ago(c.u || c.t) + ' · ' + n + (n === 1 ? ' message' : ' messages') + '</small></button>' +
          '<button type="button" class="jx-chdel" data-jxchatdel="' + esc(c.id) + '" aria-label="Delete this chat" title="Delete this chat">✕</button></div>';
      }).join('') + '</div><button type="button" class="linkish jx-chclear" data-jxchatclear="1">Delete all chats</button>'
        : '<p class="jx-muted">No chats yet. Ask me something, or tap my orb for the modes.</p>');
    var s = JX.sheet('jx-chats', 'Your chats', h);
    s.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button');
      if (!b || !s.contains(b)) return;
      if (b.hasAttribute('data-jxnew')) { JX.closeSheet(); JX.newChat(); return; }
      if (b.hasAttribute('data-jxchat')) { JX.closeSheet(); openChat(b.getAttribute('data-jxchat')); return; }
      if (b.hasAttribute('data-jxchatdel')) {
        var id = b.getAttribute('data-jxchatdel');
        writeChats(loadChats().filter(function (c) { return c.id !== id; }));
        if (id === cur.id) { cur.sig = sig(snap()); cur.id = newId(); }   // the open chat stays on screen, saved again only if you add to it
        var row = b.closest('.jx-chrow'); if (row) row.parentNode.removeChild(row);
        return;
      }
      if (b.hasAttribute('data-jxchatclear')) {
        if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'Tap again to delete all your chats'; return; }
        writeChats([]); cur.sig = sig(snap()); cur.id = newId();
        JX.closeSheet();
      }
    });
  }
  JX.chatsSheet = chatsSheet;
  function keepSpot(o) { JX.mem.resume = o; JX.mem.resume.t = Date.now(); JX.mem.resume.chat = cur.id; JX.saveMem(); }
  JX.modeThink = function (t, raw) {
    if (/^(new chat|start a new chat|open a new chat|fresh chat|clear (the |this )?chat)$/.test(t)) { JX.newChat(); return true; }
    if (/^((show |open )?(me )?(my |the |old )?(chats|chat history|old chats|past chats|previous chats))$/.test(t)) { chatsSheet(); return true; }
    if (!mode) {
      if (/^(resume|continue (where we (left off|stopped)|the (session|tutor|recall|lesson|lecture mode))|back to (it|the (tutor|recall|lesson|session|lecture)))$/.test(t) || (t === 'continue' && (paused || JX.mem.resume))) return resume();
      return false;
    }
    // In an examination, "close your eyes" is an instruction for the patient.
    if (mode.id === 'skill' && /^close\b.*\b(eyes?|eyelids?|mouth|fists?|hands?)\b/i.test(raw || t)) return mode.input(t, raw);
    if (/^(stop|exit|end|quit|leave|cancel|close|finish)\b/.test(t) && t.split(' ').length <= 4 && !/\b(recording|talking|voice)\b/.test(t)) { var m0 = mode; mode.stop(); if (mode === m0) leave(true); return true; }
    if (/^(help|what can i say|commands)$/.test(t)) { C.reply(mode.help || 'Say stop to end ' + mode.name + '.'); return true; }
    if (/^(resume|continue)$/.test(t) && mode.resumeHere) { mode.resumeHere(); return true; }
    if (mode.input(t, raw)) return true;
    if (mode.waiting && !/^(what|how|why|which|who|where|when|explain|tell|compare|define|describe|can you|could you|open|show|go to|quiz|teach|recall|focus|start|call me|remember|be |speak|talk|mute|settings|dashboard)\b/.test(t)) { mode.input('__answer__ ' + t, raw); return true; }
    if (mode.scope === 'exam') {   // Examiner, Clinical, the skill lab: examining only, no lecture answers mixed in
      C.reply(mode.offTopic ? mode.offTopic(t) : 'We\'re in ' + mode.name + ' mode, so I only examine you here. For lecture questions, start a new chat (+) or say stop.');
      if (mode.chips) C.setChips(mode.chips());
      return true;
    }
    return false;
  };
  function resume() {
    if (paused) {
      var p = paused; paused = null; if (mode) { mode.back = null; mode.stop(true); }
      var pc = p.chat && p.chat !== cur.id ? findChat(p.chat) : null;
      if (pc) showChat(pc, true, true); else if (cur.m !== fam(p.id)) newChat(fam(p.id), true);
      cur.m = fam(p.id); cur.done = false; p.chat = cur.id;
      mode = p; bar(); C.reply('Back to ' + p.name + '.'); if (p.resumeHere) p.resumeHere(); return true;
    }
    var r = JX.mem.resume;
    if (r && Date.now() - r.t < 4 * 864e5 && MODESTART[r.m]) {
      var rc = r.chat ? findChat(r.chat) : null;
      if (rc && rc.id !== cur.id) showChat(rc, true, true);
      if (rc) { cur.m = fam(r.m); cur.done = false; }
      C.reply('Picking up where we left off.'); MODESTART[r.m](r.arg, r.i || 0); return true;
    }
    C.reply('There\'s nothing to resume. Say: teach me Giardia.');
    return true;
  }
  JX.modeEvent = function (type, data) { if (mode && mode.event) mode.event(type, data); };
  JX.startMode = function (id) {   // the Jarvis tab's mode buttons: a new chat for the mode
    if (C.pane.hidden && !C.inPage()) C.open(false);
    var f = MODESTART[id];
    if (!f) return;
    if (C.demo && !C.demoModes.test(id)) { C.demoNo((NAMES[id] || 'This') + ' mode is'); return; }   // the web demo
    endMode(); newChat(fam(id)); C.homeChips();
    if (id === 'tutor' || id === 'recall' || id === 'lecture') {
      var here = C.lectureHere();
      if (here) { f({ lid: here }); return; }
      if (id === 'recall' && JX.due().length >= 3) { f({ due: true }); return; }
      JX.know(function () {
        var subs = (H.cat() || []);
        JX.askBack(id === 'tutor' ? 'What shall I teach? Pick a subject, or say a topic like Giardia.' : id === 'recall' ? 'Recall what? Pick a subject, or say: my weak topics.' : 'Which lecture shall I read? Say its name.',
          id === 'lecture' ? C.lectures().map(function (l) { return l.title; }).slice(0, 14) : subs.map(function (s) { return s.name; }).concat(id === 'recall' ? ['My weak topics'] : []),
          function (i, txt) {
            if (id === 'lecture') { var L = C.lectures()[i] || C.findLecture(txt || ''); if (L) f({ lid: L.id }); else C.reply('I couldn\'t find that lecture.'); return; }
            if (id === 'recall' && i === subs.length) { f({ weak: true }); return; }
            var target = i >= 0 && subs[i] ? { sid: subs[i].id, sn: subs[i].name } : targetOf(txt || '');
            if (!target) { C.reply('I couldn\'t find that. Try: ' + id + ' Giardia.'); return; }
            f(target);
          });
      });
      return;
    }
    f({});
  };
  JX.startThink = function (t, raw) {
    for (var i = 0; i < STARTERS.length; i++) if (STARTERS[i](t, raw)) return true;
    return false;
  };
  function targetOf(rest) {   // "giardia" / "this lecture" / "bile acids" / "microbiology" → what a mode works on
    rest = (rest || '').replace(/^(me |us )?(on |about |in |from |the |for )*/, '').replace(/\b(please|now|lecture|topic|again)\b/g, '').trim();
    if (!rest || /^(this|it|this one|here|that)$/.test(rest)) {
      var here = C.lectureHere();
      if (here) return { lid: here };
      if (JX.ctx.ents && JX.ctx.ents[0] && rest) return { ent: JX.ctx.ents[0] };
      return null;
    }
    var ents = JX.findEnts(rest);
    if (ents.length && ents[0].kind !== 'topic') return { ent: ents[0] };
    var l = C.findLecture(rest);
    if (l) return { lid: l.id };
    if (ents.length) return { lid: ents[0].lid[0] };
    var s = C.findSubject(rest);
    if (s) return { sid: s.id, sn: s.name };
    if (/^(everything|all|all of it|anything|random)$/.test(rest)) return { all: true };
    return null;
  }
  JX.targetOf = targetOf;
  function cardsOf(target) {   // the cards (not quiz cards) a mode goes through, in lecture order
    if (target.ent) return target.ent.keys.map(function (k) { return JX.card(k); }).filter(Boolean);
    var lids = target.lid ? [target.lid] : C.lectures().filter(function (l) { return target.all || l.sid === target.sid; }).map(function (l) { return l.id; });
    var out = [];
    lids.forEach(function (lid) { var l = JX.lec(lid); if (l) l.cards.forEach(function (c) { if (!c.q) out.push({ c: c, l: l }); }); });
    return out;
  }
  function nameOf(target) { return target.ent ? target.ent.sh : target.lid ? (JX.lec(target.lid) || {}).t || H.lecTitle(target.lid) : target.sn || (target.due ? 'your due reviews' : target.weak ? 'your weak topics' : target.repeated ? 'your repeated mistakes' : 'everything'); }

  /* ---------- marking a said or typed answer ---------- */
  var GSTOP = ' the and with from that this into are its for has have was were which then than only also more less very each can cause causes caused called its it is a an of on in at to by or as be so their there they them these those when where what who how why does do did one some any all both may might will would should could about after before over under out up down just like such ';
  var OPP = [['positive', 'negative'], ['aerobic', 'anaerobic'], ['conjugated', 'unconjugated'], ['increased', 'decreased'], ['raised', 'low'], ['high', 'low'], ['acidic', 'alkaline'], ['present', 'absent'], ['motile', 'nonmotile'], ['fermenter', 'nonfermenter'], ['invasive', 'noninvasive'], ['dark', 'pale']];
  function cw(s) { return JX.toks(String(s).replace(/\bnon[- ](\w)/gi, 'non$1')).filter(function (w) { return /^\d/.test(w) || (w.length > 2 && GSTOP.indexOf(' ' + w + ' ') < 0); }); }
  function hit(w, set) {
    if (set[w]) return true;
    for (var a in set) {
      if (/^\d/.test(w) || /^\d/.test(a)) continue;
      if (a.length >= 4 && w.length >= 4 && (a.indexOf(w) === 0 || w.indexOf(a) === 0)) return true;
      if (a.length >= 5 && w.length >= 5 && JX.dist(a, w, 1) <= 1) return true;
    }
    return false;
  }
  function grade(ans, expect, core) {   // → {ok: 1 | .5 | 0}
    var a = cw(ans), set = {};
    a.forEach(function (w) { set[w] = 1; });
    if (!a.length) return { ok: 0 };
    var head = core || (function () { var m = /^([^:;(—]{3,}?)\s*[:;(—]/.exec(expect); return m && cw(m[1]).length && cw(expect).length > cw(m[1]).length + 2 ? m[1] : expect; })();
    var need = cw(head), all = cw(expect);
    if (!need.length) need = all;
    for (var i = 0; i < OPP.length; i++) {   // said the opposite: wrong
      var p = OPP[i], e = ' ' + all.join(' ') + ' ', s = ' ' + a.join(' ') + ' ';
      if ((e.indexOf(' ' + p[0]) >= 0 && s.indexOf(' ' + p[1]) >= 0 && s.indexOf(' ' + p[0]) < 0) || (e.indexOf(' ' + p[1]) >= 0 && s.indexOf(' ' + p[0]) >= 0 && s.indexOf(' ' + p[1]) < 0)) return { ok: 0, opp: true };
    }
    var n1 = need.filter(function (w) { return hit(w, set); }).length / need.length, n2 = all.filter(function (w) { return hit(w, set); }).length / all.length;
    return { ok: n1 >= .6 || (need.length === 1 && n1 === 1) ? 1 : n1 >= .3 || n2 >= .4 ? .5 : 0 };
  }
  JX.grade = grade;
  function fixLast(key) {   // "I was right": count the last answer as right
    var it = JX.item(key), M = JX.model;
    if (!it) return;
    for (var i = M.log.length - 1; i >= 0; i--) if (M.log[i][1] === key) { it.r += 1 - M.log[i][3]; if (M.log[i][3] === 0) it.w = Math.max(0, it.w - 1); M.log[i][3] = 1; break; }
    it.s = Math.max(1, it.s); it.iv = Math.max(1, it.iv); it.due = JX.today() + it.iv;
    try { localStorage.setItem('jx-mind', JSON.stringify(M)); } catch (e) {}
  }

  /* ---------- questions about a card (for Tutor, Recall, Lecture mode) ---------- */
  function itemsFor(keys, lids) {   // open questions (the lecture's checks and fill-in-the-blanks) and Q bank MCQs
    var out = [], kset = {};
    (keys || []).forEach(function (k) { kset[k] = 1; });
    (lids || []).forEach(function (lid) {
      var l = JX.lec(lid); if (!l) return;
      l.checks.forEach(function (c, i) { if (!keys || kset[c.card]) out.push({ key: 'c:' + lid + ':' + i, kind: 'open', q: c.q, a: c.a, card: c.card, lid: lid }); });
      (l.cloze || []).forEach(function (z, i) { if (!keys || kset[z.card]) out.push({ key: 'z:' + lid + ':' + i, kind: 'open', q: 'Fill the blank: ' + z.t, a: z.a, core: z.a, card: z.card, lid: lid }); });
    });
    (window.QALL || window.EXAM || []).forEach(function (s) { s.qs.forEach(function (q, i) { if (q.lk && (keys ? kset[q.lk[1]] : (lids || []).indexOf(q.lk[0]) >= 0)) { var mq = C.mixQ ? C.mixQ(q) : q; out.push({ key: s.id + ':' + i, kind: 'mcq', q: q.q, o: mq.o, ans: mq.a, perm: mq.perm, why: q.w, card: q.lk[1], lid: q.lk[0], sid: s.id, qi: i }); } }); });
    return out;
  }
  function itemByKey(k, raw) {   // raw: the bank's own choice order (for reading saved answers)
    var p = k.split(':');
    if (p[0] === 'c' || p[0] === 'z') {
      var l = JX.lec(p[1]), x = l && (p[0] === 'c' ? l.checks : l.cloze || [])[+p[2]];
      if (!x) return null;
      return p[0] === 'c' ? { key: k, kind: 'open', q: x.q, a: x.a, card: x.card, lid: p[1] } : { key: k, kind: 'open', q: 'Fill the blank: ' + x.t, a: x.a, core: x.a, card: x.card, lid: p[1] };
    }
    var s = (window.QALL || window.EXAM || []).filter(function (e) { return e.id === p[0]; })[0], q = s && s.qs[+p[1]];
    var mq = q && C.mixQ && !raw ? C.mixQ(q) : q;
    return q ? { key: k, kind: 'mcq', q: q.q, o: mq.o, ans: mq.a, perm: mq.perm, why: q.w, card: q.lk && q.lk[1], lid: q.lk && q.lk[0], sid: s.id, qi: +p[1] } : null;
  }
  JX.itemsFor = itemsFor; JX.itemByKey = itemByKey;
  var LET = 'ABCDE';
  function askItem(it, label, after) {   // put a question in the chat (and say it)
    it.t0 = Date.now();
    var html = '<b>' + esc(label) + '</b> ' + esc(it.q) + (it.kind === 'mcq' ? '<span class="jv-opts">' + it.o.map(function (o, i) { return '<button type="button" data-jxans="' + LET[i] + '"><b>' + LET[i] + '</b> ' + esc(o) + '</button>'; }).join('') + '</span>' : '');
    C.addLine('j', '', html);
    C.say(label + ' ' + it.q + (it.kind === 'mcq' ? ' ' + it.o.map(function (o, i) { return LET[i] + ': ' + o + '.'; }).join(' ') : ''), function () { it.t0 = Date.now(); if (after) after(); C.listenIfVoice(); });
  }
  C.log.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-jxans]'); if (b && mode && mode.waiting) C.hear(b.getAttribute('data-jxans')); });
  function mark(it, t, mname) {   // → {ok, text (feedback)}
    var ok, fb;
    if (it.kind === 'mcq') {
      var i = C.parseAnswer(t, { o: it.o });
      if (i < 0) return null;
      ok = i === it.ans ? 1 : 0;
      fb = ok ? JX.P('right') : JX.P('wrong') + ' It\'s ' + LET[it.ans] + ': ' + it.o[it.ans] + '.';
      if (it.why && (!ok || cfg.len === 'detailed')) fb += ' ' + it.why;
      if (H.markQ) H.markQ(it.sid, it.qi, !!ok);
    } else {
      var g = grade(t, it.a, it.core);
      ok = g.ok;
      fb = (ok === 1 ? JX.P('right') : ok ? JX.P('partial') : JX.P('wrong')) + (ok === 1 && cfg.len === 'short' ? '' : ' ' + (ok === 1 ? 'The full answer: ' : 'Answer: ') + it.a);
    }
    JX.record({ kind: it.kind, key: it.key, lid: it.lid, card: it.card, ok: ok, ms: Date.now() - (it.t0 || Date.now()), mode: mname });
    if (ok === 1) C.flash('party', 1300); else if (!ok) C.flash('warn', 1300, 'Not quite');
    return { ok: ok, text: fb };
  }
  function cardLink(it) { var cd = it.card && JX.card(it.card); return cd ? JX.link(cd.l.id, it.card, 'Open the card') : ''; }
  function isSkip(t) { return /^(skip|pass|i dont know|dont know|no idea|not sure|i forgot|forgot|next question)\b/.test(t); }
  function hint(it) {
    if (it.kind === 'mcq') { var wrong = [0, 1, 2, 3, 4].filter(function (i) { return i !== it.ans && it.o[i]; }); return 'It isn\'t ' + LET[wrong[0]] + ' or ' + LET[wrong[1]] + '.'; }
    var a = String(it.core || it.a).split(/[:;(]/)[0].trim(), w = a.split(' ');
    return 'It starts with "' + (w[0].length > 3 ? w[0].slice(0, Math.ceil(w[0].length / 2)) + '…' : w[0] + (w[1] ? ' ' + w[1].charAt(0) + '…' : '')) + '" (' + w.length + ' word' + (w.length === 1 ? '' : 's') + ').';
  }

  /* ---------- Tutor: a topic step by step, a question after each step ---------- */
  function tutor(target, at) {
    if (!target) { C.reply('What shall I teach? Say: teach me Giardia, or teach me bile acids.'); return; }
    C.needExam(function () { JX.know(function () {
      var cards = cardsOf(target), who = nameOf(target);
      if (!cards.length) { C.reply('I have nothing to teach on ' + who + ' yet.'); return; }
      var m = { id: 'tutor', on: target, name: 'Tutor', s: 'teach', keep: true, i: Math.min(at || 0, cards.length - 1), right: 0, asked: 0, q: null, waiting: false,
        label: function () { return 'Teaching · ' + (m.i + 1) + ' of ' + cards.length; }, where: function () { return who + ' · step ' + (m.i + 1) + ' of ' + cards.length; }, prog: function () { return (m.i + 1) / cards.length; },
        help: 'Say next, explain again, simpler, ask me a question, open the card, back, or stop.',
        chips: function () { return m.waiting ? ['Hint', 'I don\'t know', 'Repeat the question'] : ['Next', 'Explain it simpler', 'Ask me a question', 'Open the card']; },
        stop: function (silent) { leave(silent); if (!silent) C.reply('Lesson over. ' + (m.asked ? 'You got ' + m.right + ' of ' + m.asked + ' questions.' : '') + ' Say resume any time.'); },
        resumeHere: function () { explain(); },
        input: function (t) {
          var ans = /^__answer__ /.test(t); t = t.replace(/^__answer__ /, '');
          if (m.waiting && m.q) {
            if (/^(hint|clue|give me a hint)/.test(t)) { C.reply(hint(m.q), C.listenIfVoice); return true; }
            if (/^(repeat|again|repeat the question|say it again)/.test(t)) { askItem(m.q, 'Question:'); return true; }
            if (/^(i was right|that was right|mark (it|me) right|i got it right)/.test(t)) return false;
            if (isSkip(t)) { m.waiting = false; JX.record({ kind: m.q.kind, key: m.q.key, lid: m.q.lid, card: m.q.card, ok: 0, ms: 0, mode: 'tutor', skip: 1 }); C.reply('The answer: ' + (m.q.kind === 'mcq' ? LET[m.q.ans] + ', ' + m.q.o[m.q.ans] : m.q.a) + '.', next); return true; }
            if (!ans && /^(next|explain|simpler|stop|open)/.test(t)) { m.waiting = false; }
            else {
              var r = mark(m.q, t, 'tutor');
              if (!r) { C.reply('Say a letter from A to E.', C.listenIfVoice); return true; }
              m.asked++; if (r.ok === 1) m.right++;
              m.waiting = false; m.last = m.q;
              C.reply(r.text, next, cardLink(m.q));
              if (r.ok < 1 && m.q.kind === 'open') C.setChips(['I was right', 'Next']);
              return true;
            }
          }
          if (/^(i was right|that was right|mark (it|me) right|i got it right)/.test(t) && m.last) { fixLast(m.last.key); m.right++; C.reply('Fair enough, counted as right.', next); return true; }
          if (/^(next|go on|continue|got it|ok|okay|understood|i understand|yes|yep|carry on|move on)\b/.test(t)) { next(); return true; }
          if (/^(back|previous|go back|last one)/.test(t)) { m.i = Math.max(0, m.i - 1); explain(); return true; }
          if (/^(repeat|again|say (it|that) again|explain (it )?again|one more time)/.test(t)) { explain(); return true; }
          if (/simpler|simple|easier|dont (get|understand)|i dont get it|confus|eli5|break it down/.test(t)) { simpler(); return true; }
          if (/^(ask me|question|test me|quiz me|check me)/.test(t)) { if (!question(true)) C.reply('I have no question for this step. Say next.'); return true; }
          if (/^(open|show)( (me )?(the|this))? card/.test(t)) { var cd = cards[m.i]; H.openHit(cd.l.id, cd.c.k); C.reply('Here it is. Say next when you\'re ready.'); return true; }
          return false;
        }
      };
      function explain() {
        var cd = cards[m.i], n = cfg.len === 'short' ? 45 : cfg.len === 'detailed' ? 140 : 80;
        var txt = C.firstWords(C.cleanCard(cd.c.x), n), hook = cd.c.hook && cd.c.hook[0];
        keepSpot({ m: 'tutor', arg: target.ent ? { entId: target.ent.id } : target, i: m.i });
        C.reply('Step ' + (m.i + 1) + ' of ' + cards.length + ': ' + cd.c.t + '. ' + txt + (hook ? ' Memory hook: ' + hook : ''), function () { if (!question(false)) C.setChips(m.chips()); }, JX.link(cd.l.id, cd.c.k, 'Open the card'));
        C.setChips(m.chips()); bar();
      }
      function question(force) {   // after each step, a question on it (when the lecture has one)
        var cd = cards[m.i], its = itemsFor([cd.c.k], [cd.l.id]).filter(function (x) { return x.kind === 'open'; });
        if (!its.length) its = itemsFor([cd.c.k], [cd.l.id]);
        if (!its.length) return false;
        if (!force && m.i % 1 !== 0) return false;
        m.q = C.shuffle(its)[0]; m.waiting = true;
        askItem(m.q, 'Quick question:'); C.setChips(m.chips());
        return true;
      }
      function simpler() {
        var cd = cards[m.i], bits = [];
        var first = C.cleanCard(cd.c.x).split(/(?:\. |; )/)[0];
        bits.push('In plain words: ' + first + '.');
        if (cd.c.hook && cd.c.hook[0]) bits.push('Remember it like this: ' + cd.c.hook[0]);
        if (cd.c.trap && cd.c.trap[0]) bits.push('Don\'t fall for this: ' + cd.c.trap[0]);
        if (bits.length < 2 && cd.c.kw && cd.c.kw.length) bits.push('The words to know: ' + cd.c.kw.slice(0, 5).join(', ') + '.');
        C.reply(bits.join(' '));
        C.setChips(['Next', 'Ask me a question', 'Open the card']);
      }
      function next() {
        if (m.i + 1 >= cards.length) {
          var r = m.right, a = m.asked;
          leave(true);
          C.reply('That\'s the whole of ' + who + '! ' + (a ? (r / a >= .8 ? JX.P('endGood', { s: r + ' of ' + a }) : r / a >= .5 ? JX.P('endOk', { s: r + ' of ' + a }) : JX.P('endBad', { s: r + ' of ' + a })) : '') + ' Recall it again tomorrow and it sticks.');
          if (a && r / a >= .8) C.flash('party', 2600);
          C.setChips(['Recall ' + who, 'What should I study?']);
          return;
        }
        m.i++; explain();
      }
      enter(m);
      C.reply('Let\'s learn ' + who + ', ' + cards.length + ' step' + (cards.length === 1 ? '' : 's') + '. After each one I\'ll check you got it. Say next, simpler, or stop any time.', explain);
    }); });
  }
  MODESTART.tutor = function (arg, i) { tutor(arg && arg.entId ? { ent: JX.ent(arg.entId) } : arg, i); };
  STARTERS.push(function (t) {
    var m = t.match(/^(?:teach|tutor|coach|lesson on|walk me through|help me (?:understand|learn)|explain step by step|i want to learn|lets learn|learn)(?: me| us)?(?: about| on)?\s*(.*)$/);
    if (!m) return false;
    JX.know(function () {
      var tg = targetOf(m[1]);
      if (!tg && !m[1]) { JX.startMode('tutor'); return; }
      if (!tg) { C.reply('I don\'t have a lecture on "' + m[1] + '". Try: teach me Giardia, or teach me bile acids.'); return; }
      tutor(tg);
    });
    return true;
  });

  /* ---------- Recall: questions back to back, with spaced repetition ---------- */
  function recall(target, at, keysIn) {
    C.needExam(function () { JX.know(function () {
      var its = [], who = nameOf(target || {});
      if (keysIn) its = keysIn.map(itemByKey).filter(Boolean);
      else if (target.due) its = JX.due().map(itemByKey).filter(Boolean);
      else if (target.repeated) its = JX.repeated().map(itemByKey).filter(Boolean);
      else if (target.weak) {
        var ms = JX.mastery().filter(function (l) { return l.cov > 0 || l.n; }).sort(function (a, b) { return a.m - b.m; }).slice(0, 2);
        if (!ms.length) ms = JX.mastery().slice(0, 2);
        who = 'your weak topics (' + ms.map(function (l) { return l.t; }).join(', ') + ')';
        its = itemsFor(null, ms.map(function (l) { return l.id; }));
      } else {
        var lids = target.ent ? target.ent.lid : target.lid ? [target.lid] : C.lectures().filter(function (l) { return target.all || l.sid === target.sid; }).map(function (l) { return l.id; });
        its = itemsFor(target.ent ? target.ent.keys : null, lids);
      }
      if (!its.length) { C.reply(target && target.due ? 'Nothing is due. Say: recall my weak topics.' : 'I have no recall questions on ' + who + ' yet.'); return; }
      var d = JX.today(), score = function (x) { var it = JX.item(x.key); return !it ? 1 : it.due <= d ? 0 : 2 + Math.random(); };
      if (!keysIn && !target.due && !target.repeated) { C.shuffle(its); its.sort(function (a, b) { return score(a) - score(b) || (a.kind === 'open' ? -1 : 1) * .1; }); }
      var open = its.filter(function (x) { return x.kind === 'open'; }), mcq = its.filter(function (x) { return x.kind === 'mcq'; });
      if (!keysIn && !target.due && !target.repeated) its = open.slice(0, 7).concat(mcq.slice(0, 10 - Math.min(7, open.length)));
      its = its.slice(0, 10);
      var m = { id: 'recall', on: target, name: 'Recall', s: 'teach', keep: true, k: Math.min(at || 0, its.length - 1), right: 0, half: 0, waiting: false, miss: [],
        label: function () { return 'Recall · ' + (m.k + 1) + ' of ' + its.length; }, where: function () { return who + ' · ' + (m.k + 1) + ' of ' + its.length; }, prog: function () { return (m.k + 1) / its.length; },
        help: 'Answer in your own words, or say hint, skip, repeat, I was right, or stop.',
        chips: function () { return m.waiting ? ['Hint', 'I don\'t know', 'Repeat'] : ['Next']; },
        stop: function (silent) { leave(silent); if (!silent) C.reply('Recall stopped: ' + m.right + ' right so far. Say resume to carry on.'); },
        resumeHere: function () { ask(); },
        input: function (t) {
          t = t.replace(/^__answer__ /, '');
          var it = its[m.k];
          if (/^(i was right|that was right|mark (it|me) right|i got it right)/.test(t) && m.last) { fixLast(m.last.key); m.right++; m.miss = m.miss.filter(function (x) { return x !== m.last; }); C.reply('Fair enough, counted as right.'); return true; }
          if (!m.waiting) { if (/^(next|go on|continue|ok|okay|yes)\b/.test(t)) { nextQ(); return true; } return false; }
          if (/^(hint|clue|give me a hint)/.test(t)) { C.reply(hint(it), C.listenIfVoice); return true; }
          if (/^(repeat|again|say it again|what was the question)/.test(t)) { ask(); return true; }
          if (isSkip(t)) { m.waiting = false; m.miss.push(it); JX.record({ kind: it.kind, key: it.key, lid: it.lid, card: it.card, ok: 0, ms: 0, mode: 'recall', skip: 1 }); C.reply('The answer: ' + (it.kind === 'mcq' ? LET[it.ans] + ', ' + it.o[it.ans] : it.a) + '.', nextQ, cardLink(it)); return true; }
          var r = mark(it, t, 'recall');
          if (!r) { C.reply('Say a letter from A to E.', C.listenIfVoice); return true; }
          m.waiting = false; m.last = it;
          if (r.ok === 1) m.right++; else if (r.ok) { m.half++; m.miss.push(it); } else m.miss.push(it);
          C.reply(r.text, nextQ, cardLink(it));
          if (r.ok < 1 && it.kind === 'open') C.setChips(['I was right', 'Next']);
          return true;
        }
      };
      function ask() {
        var it = its[m.k]; m.waiting = true;
        keepSpot({ m: 'recall', arg: target && target.ent ? { entId: target.ent.id } : target, i: m.k, keys: keysIn });
        askItem(it, (m.k + 1) + ' of ' + its.length + ':'); C.setChips(m.chips()); bar();
      }
      function nextQ() {
        if (m.k + 1 >= its.length) { finish(); return; }
        m.k++; setTimeout(ask, 250);
      }
      function finish() {
        var n = its.length, r = m.right, miss = m.miss.slice();
        leave(true);
        var s = r + ' of ' + n + (m.half ? ' (and ' + m.half + ' half right)' : '');
        var msg = r / n >= .8 ? JX.P('endGood', { s: s }) : r / n >= .5 ? JX.P('endOk', { s: s }) : JX.P('endBad', { s: s });
        C.replyHtml(esc(msg) + (miss.length ? '<span class="jx-miss"><i>Go over these</i>' + miss.slice(0, 6).map(function (x) { var cd = x.card && JX.card(x.card); return '<span>' + esc(C.firstWords(x.q.replace(/^Fill the blank: /, ''), 12)) + (cd ? JX.link(cd.l.id, x.card, 'Card') : '') + '</span>'; }).join('') + '</span>' : ''),
          msg + (miss.length ? ' I\'ll bring the ones you missed back tomorrow.' : ' Next review in a few days.'));
        if (r / n >= .8) C.flash('party', 2600);
        C.setChips(miss.length ? ['Teach me ' + (target && target.ent ? target.ent.sh : 'this'), 'What should I study?'] : ['What should I study?']);
      }
      enter(m);
      C.reply('Recall on ' + who + ': ' + its.length + ' question' + (its.length === 1 ? '' : 's') + '. Answer in your own words; I\'ll mark the meaning, not the exact wording.', ask);
    }); });
  }
  MODESTART.recall = function (arg, i) { var r = JX.mem.resume; recall(arg && arg.entId ? { ent: JX.ent(arg.entId) } : arg || { all: true }, i, r && r.m === 'recall' && i ? r.keys : null); };
  STARTERS.push(function (t) {
    if (/^(drill|recall|review|go over|practi[sc]e) (my )?(repeated|recurring|same) (mistakes|errors)/.test(t)) { recall({ repeated: true }); return true; }
    var m = t.match(/^(?:recall|flash ?cards?|active recall|test my memory|memory test|review|spaced (?:repetition|review)|quiz my memory|practi[sc]e)(?: me)?(?: on| about| from| of)?\s*(.*)$/);
    if (!m) return false;
    var rest = m[1].trim();
    if (/^(my )?mistakes/.test(rest)) return false;   // "review my mistakes": jx-mind.js
    JX.know(function () {
      if (!rest || /^(due|whats due|what is due|everything due|fading|today)$/.test(rest)) { if (JX.due().length) recall({ due: true }); else if (rest) C.reply('Nothing is due today. Say: recall my weak topics.'); else JX.startMode('recall'); return; }
      if (/weak|worst/.test(rest)) { recall({ weak: true }); return; }
      var tg = targetOf(rest);
      if (!tg) { C.reply('I couldn\'t find "' + rest + '". Try: recall Giardia, or recall my weak topics.'); return; }
      recall(tg);
    });
    return true;
  });
  JX.recall = recall;

  /* ---------- Lecture: a lecture card by card; out loud once you tap the speaker, or say "keep going" or "read it to me" (m.loud) ---------- */
  function lectureMode(target, at, loud) {
    var lid = target && (target.lid || (target.ent && target.ent.lid[0]));
    if (!lid) { C.reply('Which lecture? Say: lecture mode Giardia.'); return; }
    H.openLec(lid);
    setTimeout(function () {
      var cards = Array.prototype.slice.call(document.querySelectorAll('#view .chunk[id]:not(.quizq)'));
      if (!cards.length) { C.reply('I couldn\'t open that lecture.'); return; }
      var i0 = at || 0;
      if (!at) for (var j = 0; j < cards.length; j++) if (!cards[j].classList.contains('done')) { i0 = j; break; }
      var title = H.lecTitle(lid);
      var m = { id: 'lecture', on: { lid: lid }, name: 'Lecture', s: 'teach', keep: true, i: i0, auto: false, loud: !!loud, waiting: false,
        label: function () { return (m.auto ? 'Reading · ' : 'Lecture · ') + (m.i + 1) + ' of ' + cards.length; }, where: function () { return title + ' · card ' + (m.i + 1) + ' of ' + cards.length + (m.auto ? ' · reading on' : ''); }, prog: function () { return (m.i + 1) / cards.length; },
        help: 'Tap the speaker to hear a card, and the next ones too. Say next, back, repeat, keep going (I read on out loud by myself), pause, got it (ticks the card), quiz me on this, or stop.',
        chips: function () { return m.auto ? ['Pause', 'Got it', 'Stop'] : ['Next', 'Keep going', 'Got it', 'Quiz me on this card']; },
        stop: function (silent) { mark0(); leave(silent); if (!silent) C.reply('Stopped reading. Say resume to carry on from card ' + (m.i + 1) + '.'); },
        resumeHere: function () { if (C.lectureHere() !== lid) { H.openLec(lid); setTimeout(function () { cards = Array.prototype.slice.call(document.querySelectorAll('#view .chunk[id]:not(.quizq)')); read(); }, 350); } else read(); },
        event: function (type) { if (type === 'render' && C.lectureHere() !== lid && m.auto) { m.auto = false; C.shut(); } },
        input: function (t) {
          t = t.replace(/^__answer__ /, '');
          if (m.q && m.waiting) {
            if (isSkip(t)) { m.waiting = false; C.reply('The answer: ' + (m.q.kind === 'mcq' ? LET[m.q.ans] + ', ' + m.q.o[m.q.ans] : m.q.a) + '.'); m.q = null; return true; }
            if (!/^(next|back|repeat|stop|pause|keep going)/.test(t)) {
              var r = mark(m.q, t, 'lecture'); if (!r) { C.reply('Say a letter from A to E.'); return true; }
              m.waiting = false; C.reply(r.text); m.q = null; return true;
            }
            m.waiting = false; m.q = null;
          }
          if (/^(next|next card|go on|continue|ok|okay)\b/.test(t)) { m.i = Math.min(cards.length - 1, m.i + 1); if (m.i === cards.length - 1 && t === 'next' && m.endSaid) { finish(); return true; } read(); return true; }
          if (/^(back|previous|go back|last card)/.test(t)) { m.i = Math.max(0, m.i - 1); read(); return true; }
          if (/^(repeat|again|read it again|say it again)/.test(t)) { read(); return true; }
          if (/^(keep going|read on|continuous|read (it )?all|auto|dont stop|read everything|read the rest)/.test(t)) { m.auto = m.loud = true; bar(); read(); return true; }
          if (/^(pause|wait|hold on|stop reading)/.test(t)) { var l0 = m.loud && !/reading/.test(t); m.auto = m.loud = false; C.shut(); bar(); C.reply('Paused on card ' + (m.i + 1) + '. Say next or keep going.'); m.loud = l0; return true; }
          if (/^(got it|tick( it)?|mark (it|this)( as)? (done|read)|done|i got it)$/.test(t)) { var g = cards[m.i] && cards[m.i].querySelector('[data-got]'); if (g && !cards[m.i].classList.contains('done')) g.click(); C.reply('Ticked.', m.auto ? function () { m.i++; read(); } : null); return true; }
          if (/^(quiz|test|ask) me( on)?( this)?( card)?$|^question$/.test(t)) {
            JX.know(function () { var its = itemsFor([cards[m.i].id], [lid]); if (!its.length) { C.reply('This card has no question. Say next.'); return; } m.q = C.shuffle(its)[0]; m.waiting = true; askItem(m.q, 'Question:'); });
            return true;
          }
          return false;
        }
      };
      function mark0() { cards.forEach(function (c) { c.classList.remove('jx-reading'); }); }
      function read() {
        var c = cards[m.i]; if (!c) return;
        mark0(); c.classList.add('jx-reading'); c.scrollIntoView({ block: 'start', behavior: 'smooth' });
        keepSpot({ m: 'lecture', arg: { lid: lid }, i: m.i });
        bar(); C.setChips(m.chips());
        var last = m.i === cards.length - 1;
        var hy = JX.spotInfo ? JX.spotInfo(c.id) : null;
        C.reply((hy ? hy + ' ' : '') + C.cardText(c), function () {
          if (last) { m.endSaid = true; finish(); return; }
          if (m.auto && mode === m) setTimeout(function () { if (m.auto && mode === m) { m.i++; read(); } }, 900);
        });
      }
      function finish() {
        mark0(); leave(true);
        C.reply('That\'s the end of ' + title + '. Want to test it? Say: recall ' + title + '.');
        C.setChips(['Recall ' + title, 'Quiz me on this lecture']);
      }
      enter(m);
      C.reply('Lecture mode: ' + title + ', ' + cards.length + ' cards' + (i0 ? ', starting at card ' + (i0 + 1) + ' (your first unticked one)' : '') + '. Say next, or keep going and I\'ll read on' + (m.loud || C.speakerOn() ? '.' : ' out loud. To hear one card, tap the speaker under it.'), read);
    }, 380);
  }
  MODESTART.lecture = function (arg, i) { lectureMode(arg, i); };
  STARTERS.push(function (t) {
    var m = t.match(/^(?:lecture mode|read (?:me )?(?:the |this )?(?:whole |full )?lecture|read (?:it|this) to me|read aloud|narrate|read me)(?: on| about| of)?\s*(.*)$/);
    if (!m) return false;
    var rest = m[1].trim();
    JX.know(function () {
      var tg = rest ? targetOf(rest) : (C.lectureHere() ? { lid: C.lectureHere() } : null);
      if (!tg) { JX.startMode('lecture'); return; }
      lectureMode(tg.ent ? { lid: tg.ent.lid[0] } : tg, 0, /\bto me\b|aloud|narrate|\bread me\b/.test(t));
    });
    return true;
  });

  /* ---------- Focus: a study timer; Jarvis stays quiet until it rings ---------- */
  var ftimer = 0;
  function fmt(ms) { var s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function focus(mins) {
    mins = Math.max(1, Math.min(180, mins || cfg.focusMin));
    var m = { id: 'focus', name: 'Focus', s: 'focus', quiet: true, keep: false, phase: 'work', len: mins * 60e3, end: Date.now() + mins * 60e3, left: 0, rounds: 0,
      label: function () { return (m.phase === 'break' ? 'Break ' : m.phase === 'paused' ? 'Paused ' : m.phase === 'done' ? 'Focus done' : 'Focus ') + (m.phase === 'done' ? '' : fmt(m.phase === 'paused' ? m.left : m.end - Date.now())); },
      where: function () { return m.phase === 'break' ? 'Break · ' + fmt(m.end - Date.now()) + ' left' : m.phase === 'paused' ? 'Paused at ' + fmt(m.left) : m.phase === 'done' ? 'Ready for another round?' : fmt(m.end - Date.now()) + ' left of ' + mins + ' min'; },
      prog: function () { return m.phase === 'work' ? 1 - (m.end - Date.now()) / m.len : m.phase === 'paused' ? 1 - m.left / m.len : 1; },
      help: 'Say pause, resume, how long is left, add 5 minutes, skip the break, or stop.',
      chips: function () { return m.phase === 'done' ? ['Another round', 'Stop'] : m.phase === 'paused' ? ['Resume', 'Stop'] : m.phase === 'break' ? ['Skip the break', 'Stop'] : ['How long is left?', 'Pause', 'Stop']; },
      stop: function (silent) { clearInterval(ftimer); var done = m.phase === 'work' ? Math.round((Date.now() - (m.end - m.len)) / 60e3) : 0; if (done > 0) JX.logFocus(done); setProg(null); leave(silent); if (!silent) C.reply('Focus ended.' + (m.rounds ? ' ' + m.rounds + ' round' + (m.rounds === 1 ? '' : 's') + ' done today.' : '')); },
      input: function (t) {
        if (/^(pause|hold on|wait)/.test(t) && m.phase === 'work') { m.left = m.end - Date.now(); m.phase = 'paused'; C.reply('Paused with ' + fmt(m.left) + ' left.'); tick(); return true; }
        if (/^(resume|continue|go|start again|unpause)/.test(t) && m.phase === 'paused') { m.end = Date.now() + m.left; m.phase = 'work'; C.reply('Back to it.'); tick(); return true; }
        if (/(how (long|much)|time) (is )?(left|remaining)|how long|time left/.test(t)) { C.reply(m.where() + '.'); return true; }
        var a = t.match(/^(?:add|extend|plus|give me)(?: another)? (\d+)(?: more)? ?(?:min|minutes?)?/);
        if (a && (m.phase === 'work' || m.phase === 'break')) { m.end += +a[1] * 60e3; m.len += +a[1] * 60e3; C.reply('Added ' + a[1] + ' minutes.'); return true; }
        if (/^(skip (the )?break|no break|im ready|another round|again|one more|yes|start)/.test(t) && (m.phase === 'break' || m.phase === 'done')) { round(); return true; }
        return false;
      }
    };
    function setProg(p) { Array.prototype.forEach.call(document.querySelectorAll('.jxo .o-prog'), function (c) { c.style.strokeDashoffset = p == null ? '' : String(100 - Math.round(p * 100)); }); }
    function tick() {
      if (mode !== m) { clearInterval(ftimer); setProg(null); return; }
      var now = Date.now();
      if (m.phase === 'work' && now >= m.end) {
        m.rounds++; JX.logFocus(Math.round(m.len / 60e3));
        m.phase = 'break'; m.end = now + cfg.breakMin * 60e3; m.len = cfg.breakMin * 60e3;
        C.open(false); C.flash('party', 3000); C.reply(JX.P('focusBreak', { m: cfg.breakMin })); C.setChips(m.chips());
      } else if (m.phase === 'break' && now >= m.end) {
        m.phase = 'done'; C.open(false); C.reply(JX.P('focusBack')); C.setChips(m.chips());
      }
      setProg(m.phase === 'done' ? null : m.prog());
      C.setState('idle'); bar();
    }
    function round() { m.phase = 'work'; m.len = mins * 60e3; m.end = Date.now() + m.len; C.reply(JX.P('focusGo', { m: mins })); C.setChips(m.chips()); tick(); }
    enter(m);
    clearInterval(ftimer); ftimer = setInterval(tick, 1000);
    C.reply(JX.P('focusGo', { m: mins }) + ' Tap the orb if you need me.');
    C.setChips(m.chips()); tick();
  }
  MODESTART.focus = function () { focus(); };
  STARTERS.push(function (t) {
    var m = t.match(/^(?:start )?(?:focus|pomodoro|study timer|focus mode|deep work|start a timer|timer|set a timer)(?: mode)?(?: session)?(?: for)?\s*(\d+)?\s*(?:min|mins|minutes?|hours?|hrs?)?/);
    if (!m || /^timer (is|left)/.test(t)) return false;
    var n = m[1] ? +m[1] : 0; if (/hour|hr/.test(t) && n) n *= 60;
    focus(n);
    return true;
  });

  /* ---------- Emergency: an exam is close, so only what matters most ---------- */
  function emergency() {
    C.needExam(function () { JX.know(function () {
      var prog = H.progress(), ex = prog.exams && prog.exams[0], ms = JX.mastery(prog), needs = ex && ex.needs, lecs = ms;
      if (needs) lecs = ms.filter(function (l) { return (!needs.subjects || needs.subjects.indexOf(l.sid) >= 0) && (!needs.idHas || l.id.indexOf(needs.idHas) >= 0) && (!needs.lectures || needs.lectures.indexOf(l.id) >= 0 || needs.subjects); });
      if (!lecs.length) lecs = ms;
      lecs = lecs.slice().sort(function (a, b) { return a.m - b.m; });
      var weak = lecs.slice(0, 3), when = ex ? ex.name + ' is ' + (ex.d === 0 ? 'today' : ex.d === 1 ? 'tomorrow' : 'in ' + ex.d + ' days') : 'No exam date is set, so I\'ll use everything';
      var hy = [];   // high yield: the exam traps first, then the memory hooks, weakest lectures first
      weak.forEach(function (l) { var L = JX.lec(l.id); if (L) L.cards.forEach(function (c) { (c.trap || []).forEach(function (x) { hy.push({ t: 'Trap', x: x, l: L, k: c.k }); }); }); });
      weak.forEach(function (l) { var L = JX.lec(l.id); if (L) L.cards.forEach(function (c) { (c.hook || []).forEach(function (x) { if (hy.length < 24) hy.push({ t: 'Hook', x: x, l: L, k: c.k }); }); }); });
      var m = { id: 'emergency', name: 'Emergency', s: 'warn', keep: false, phase: 'menu', i: 0, rf: null, right: 0,
        label: function () { return m.phase === 'hy' ? 'High yield · ' + (m.i + 1) + '/' + hy.length : m.phase === 'rf' ? 'Rapid fire · ' + (m.i + 1) + '/' + m.rf.length : 'Emergency'; },
        where: function () { return when; }, waiting: false,
        help: 'Say high yield, rapid fire, cram sheet, next, or stop.',
        chips: function () { return m.phase === 'hy' ? ['Next', 'Rapid fire', 'Cram sheet'] : m.phase === 'rf' ? ['Skip'] : ['High yield', 'Rapid fire', 'Cram sheet']; },
        stop: function (silent) { leave(silent); if (!silent) C.reply('Emergency mode off. Sleep matters too: a rested brain recalls more. Good luck!'); },
        input: function (t) {
          t = t.replace(/^__answer__ /, '');
          if (m.phase === 'rf' && m.waiting) {
            var it = m.rf[m.i];
            if (isSkip(t)) { m.waiting = false; C.reply(LET[it.ans] + ': ' + it.o[it.ans] + '.', rfNext); return true; }
            var r = mark(it, t, 'emergency');
            if (!r) { C.reply('A letter, A to E.', C.listenIfVoice); return true; }
            m.waiting = false; if (r.ok) m.right++;
            C.reply(r.ok ? JX.P('right') : 'No: ' + LET[it.ans] + ', ' + it.o[it.ans] + '.', rfNext); return true;
          }
          if (/high ?yield|traps?|hooks?/.test(t)) { m.phase = 'hy'; m.i = 0; hyShow(); return true; }
          if (/rapid|fire|questions|quiz/.test(t)) { rapid(); return true; }
          if (/cram|sheet|summary|summaries/.test(t)) { sheet(); return true; }
          if (/^(next|go on|ok|okay|continue)\b/.test(t)) { if (m.phase === 'hy') { m.i++; if (m.i >= hy.length) { C.reply('That\'s all the traps and hooks. Rapid fire next?'); m.phase = 'menu'; C.setChips(['Rapid fire', 'Cram sheet']); } else hyShow(); return true; } }
          return false;
        }
      };
      function hyShow() {
        var h = hy[m.i];
        if (!h) { C.reply('Your weak lectures have no traps or hooks. Try rapid fire.'); return; }
        bar(); C.setChips(m.chips());
        C.reply(h.t + ' (' + h.l.t + '): ' + h.x, null, JX.link(h.l.id, h.k, 'Card'));
      }
      function rapid() {
        var keys = Object.keys(prog.miss || {}).concat(JX.repeated()), pool = [];
        keys.forEach(function (k) { var it = itemByKey(k); if (it && it.kind === 'mcq' && !pool.some(function (x) { return x.key === it.key; })) pool.push(it); });
        C.shuffle(itemsFor(null, weak.map(function (l) { return l.id; })).filter(function (x) { return x.kind === 'mcq'; })).forEach(function (it) { if (pool.length < 10 && !pool.some(function (x) { return x.key === it.key; })) pool.push(it); });
        if (!pool.length) { C.reply('No questions to fire. Try the cram sheet.'); return; }
        m.rf = pool.slice(0, 10); m.i = 0; m.right = 0; m.phase = 'rf';
        C.reply('Rapid fire: ' + m.rf.length + ' questions, your mistakes first. Letters only, quick as you can.', rfAsk);
      }
      function rfAsk() { m.waiting = true; bar(); C.setChips(m.chips()); askItem(m.rf[m.i], 'Q' + (m.i + 1) + '.'); }
      function rfNext() {
        if (m.i + 1 >= m.rf.length) { m.phase = 'menu'; var s = m.right + ' of ' + m.rf.length; C.reply('Done: ' + s + '. ' + (m.right / m.rf.length >= .8 ? 'You\'re ready for those.' : 'Read the cards for the ones you missed, then the cram sheet.')); C.setChips(['Cram sheet', 'High yield', 'Stop']); bar(); return; }
        m.i++; rfAsk();
      }
      function sheet() {
        var list = lecs.slice(0, 8);
        C.replyHtml('<b>Cram sheet</b> · weakest first<div class="jx-cram">' + list.map(function (l) {
          var L = JX.lec(l.id) || { sum: [], cards: [] }, traps = [];
          L.cards.forEach(function (c) { (c.trap || []).forEach(function (x) { if (traps.length < 2) traps.push(x); }); });
          return '<section><h4>' + esc(l.t) + ' <small>' + l.m + '%</small></h4><p>' + esc((L.sum || [])[0] || '') + '</p>' + traps.map(function (x) { return '<p class="jx-trap"><i>Trap</i>' + esc(x) + '</p>'; }).join('') + JX.link(l.id, '', 'Open') + '</section>';
        }).join('') + '</div>', 'Here is your cram sheet: one summary line and the top exam traps for each lecture, weakest first. Read it twice, then sleep.');
        C.setChips(['Rapid fire', 'High yield', 'Stop']);
      }
      enter(m);
      C.reply(when + '. Weakest: ' + weak.map(function (l) { return l.t + ' ' + l.m + '%'; }).join(', ') + '. The plan: one, the high-yield traps and hooks. Two, rapid fire on your mistakes. Three, a cram sheet. Say high yield to start.');
      C.setChips(m.chips());
    }); });
  }
  MODESTART.emergency = function () { emergency(); };
  STARTERS.push(function (t) {
    if (!/\b(emergency|panic|cram|crash course|last minute|exam (is )?(tomorrow|today|in \d+ (hours|days)|soon)|help me pass|im going to fail)\b/.test(t) || /^(what|how) /.test(t)) return false;
    emergency();
    return true;
  });
})();
