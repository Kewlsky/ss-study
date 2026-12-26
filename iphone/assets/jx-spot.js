/* Jarvis's exam spotter (v3.1 Nexus): the slides your exams ask about most.
   A slide is an "exam favourite" when 3 or more Q bank questions test it, or 2 and it has an exam trap. That is about one
   slide in seven, so it means something. Those slides get a small tag; tap it to try their questions.
   When you stay on one for a few seconds, Jarvis tells you so once (with one of its questions to try), but rarely: never two
   slides in a row, at most once a minute and four times a lecture, and each slide only once every five days. Never during
   Focus, a quiz or the Examiner. It can be switched off, or made to say it out loud, in Jarvis settings.
   It only counts your own question bank: it never claims a slide was in a past paper. */
(function () {
  'use strict';
  var C = window.JXCORE, JX = window.JX;
  if (!C || !JX) return;
  var H = C.H, esc = C.esc, cfg = JX.cfg, el = C.el;
  var S = (function () { try { var v = JSON.parse(localStorage.getItem('jx-spot') || 'null'); return v && v.seen ? v : { seen: {} }; } catch (e) { return { seen: {} }; } })();
  function saveS() {
    var now = Date.now();
    Object.keys(S.seen).forEach(function (k) { if (now - S.seen[k] > 30 * 864e5) delete S.seen[k]; });
    try { localStorage.setItem('jx-spot', JSON.stringify(S)); } catch (e) {}
  }
  var ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><circle cx="8" cy="8" r="3.4"/><circle cx="8" cy="8" r="1" class="f"/></svg>';

  /* ---------- which slides ---------- */
  var QBY = null;   // card key → [{q, sid, qi}]
  function build() {
    if (QBY || !window.EXAM) return;
    QBY = {};
    window.EXAM.forEach(function (s) { (s.qs || []).forEach(function (q, i) { if (q.lk && q.lk[1]) (QBY[q.lk[1]] = QBY[q.lk[1]] || []).push({ q: q, sid: s.id, qi: i }); }); });
  }
  function info(key) {   // → {n, qs, trap, top, title} for an exam favourite, else null
    if (!QBY) return null;
    var qs = QBY[key] || [], n = qs.length, cd = JX.card(key), trap = cd && cd.c.trap && cd.c.trap[0];
    if (!(n >= 3 || (n === 2 && trap))) return null;
    return { n: n, qs: qs, trap: trap || '', top: n >= 4, title: cd ? cd.c.t : (qs[0].q.lk[2] || 'this slide') };
  }
  function prep(cb) { C.needExam(function () { JX.know(function () { build(); cb(); }); }); }
  JX.spotInfo = function (key) {   // for Lecture mode and "read this card": a line to say before the slide
    var hy = info(key);
    if (!hy || cfg.spot === false) return null;
    S.seen[key] = Date.now(); saveS();
    return JX.P(hy.top ? 'spotTop' : 'spot') + ' ' + hy.n + ' questions in your question bank test it.';
  };

  /* ---------- the tags on the slides ---------- */
  function each(sel, f) { Array.prototype.forEach.call(document.querySelectorAll(sel), f); }
  function decorate() {
    if (!C.lectureHere() || !QBY || cfg.spot === false) return;
    each('#view .chunk[id]:not(.quizq):not([data-jxhy])', function (c) {
      var hy = info(c.id);
      c.setAttribute('data-jxhy', hy ? '1' : '0');
      if (!hy) return;
      c.classList.add('jx-hy');
      var top = c.querySelector('.chunk-top'), h3 = top && top.querySelector('h3');
      if (!top) return;
      var b = el('button', 'jx-hy-tag' + (hy.top ? ' top' : ''), ICON + '<span>Exam favourite</span><small>' + hy.n + ' Qs</small>');
      b.type = 'button'; b.setAttribute('data-jxhyq', c.id);
      b.title = hy.n + ' questions in your question bank test this slide. Tap to try them.';
      b.setAttribute('aria-label', 'Exam favourite: ' + hy.n + ' questions test this slide. Try them.');
      top.insertBefore(b, h3 ? h3.nextSibling : top.firstChild);
    });
  }
  function undecorate() {
    each('.jx-hy-tag', function (b) { b.parentNode.removeChild(b); });
    each('[data-jxhy]', function (c) { c.removeAttribute('data-jxhy'); c.classList.remove('jx-hy', 'jx-hy-on'); });
    hide();
  }
  function scan() {
    if (!C.lectureHere()) { visit = null; hide(); return; }
    if (cfg.spot === false) { undecorate(); return; }
    prep(decorate);
  }
  var view = document.getElementById('view'), scanT = 0;
  if (view && window.MutationObserver) new MutationObserver(function () { clearTimeout(scanT); scanT = setTimeout(scan, 250); }).observe(view, { childList: true, subtree: true });
  setTimeout(scan, 600);
  var apply0 = JX.applyCfg;
  JX.applyCfg = function () { if (apply0) apply0(); if (cfg.spot === false) undecorate(); else scan(); };

  /* ---------- telling you, now and then ---------- */
  var visit = null, cur = null, hideT = 0, box = null;
  function dwell() {
    var lid = C.lectureHere();
    if (!lid || cfg.spot === false || !QBY || document.hidden) return;
    if (!visit || visit.lid !== lid) visit = { lid: lid, n: 0, passed: 9, key: '', since: Date.now(), last: 0 };
    var c = C.cardHere();
    if (!c) return;
    if (c.id !== visit.key) { visit.key = c.id; visit.since = Date.now(); visit.passed++; return; }
    if (Date.now() - visit.since < 3500 || c.getAttribute('data-jxhy') !== '1' || box) return;
    if (visit.n >= 4 || visit.passed < 2 || Date.now() - visit.last < 60e3) return;
    if (S.seen[c.id] && Date.now() - S.seen[c.id] < 5 * 864e5) return;
    var m = JX.mode && JX.mode();
    if ((JX.quietNow && JX.quietNow()) || (m && (m.id === 'lecture' || m.id === 'examiner')) || C.quizOn() || document.querySelector('.jx-sheet, .jxe')) return;
    spot(c);
  }
  setInterval(dwell, 1000);
  function pickQ(hy) {   // the one to offer: one you got wrong, else one you haven't tried, else one that's due
    var d = JX.today ? JX.today() : 0;
    var sc = function (x) { var it = JX.item && JX.item(x.sid + ':' + x.qi); return !it ? 1 : it.s === 0 ? 0 : it.due <= d ? .5 : 2 + Math.random(); };
    return hy.qs.slice().sort(function (a, b) { return sc(a) - sc(b); })[0];
  }
  function spot(c) {
    var hy = info(c.id);
    if (!hy) return;
    visit.n++; visit.passed = 0; visit.last = Date.now();
    S.seen[c.id] = Date.now(); saveS();
    var x = pickQ(hy), line = JX.P(hy.top ? 'spotTop' : 'spot'), detail = hy.n + ' questions in your question bank test this slide.';
    cur = { key: c.id, hy: hy, x: x };
    c.classList.add('jx-hy-on');
    setTimeout(function () { c.classList.remove('jx-hy-on'); }, 4000);
    if (cfg.spotVoice) C.say(line + ' ' + detail, null, 'tap');   // its own switch in my settings
    if (!C.pane.hidden && !C.inPage()) {   // the chat is open: say it there
      C.addLine('j', '', '<span class="jx-tipline">' + esc(line + ' ' + detail) + '</span> <button type="button" class="jv-link" data-jxspot="ask">Try one</button> <button type="button" class="jv-link" data-jxspot="all">All ' + hy.n + '</button>');
      return;
    }
    hide();
    box = el('div', 'jx-spot', '<span class="jx-spot-orb" aria-hidden="true">' + C.orbHtml() + '</span><div class="jx-spot-tx">' +
      '<b>' + esc(line) + '</b><small>' + esc(detail) + ' “' + esc(hy.title) + '”</small>' +
      '<p class="jx-spot-q"><i>Try this</i>' + esc(C.firstWords(x.q.q, 24)) + '</p>' +
      (hy.trap ? '<p class="jx-spot-trap"><i>Trap</i>' + esc(C.firstWords(hy.trap, 26)) + '</p>' : '') +
      '<div class="jx-spot-acts"><button type="button" data-jxspot="ask">Answer it</button><button type="button" data-jxspot="all">All ' + hy.n + '</button><button type="button" class="ghost" data-jxspot="x">Not now</button></div></div>');
    box.setAttribute('role', 'status');
    var r = C.btn.hidden ? null : C.btn.getBoundingClientRect();
    box.style.bottom = Math.max(12, r && r.top > 0 ? window.innerHeight - r.top + 10 : 84) + 'px';
    document.body.appendChild(box);
    box.addEventListener('mouseenter', function () { clearTimeout(hideT); });
    box.addEventListener('focusin', function () { clearTimeout(hideT); });
    hideT = setTimeout(hide, 15000);
  }
  function hide() { clearTimeout(hideT); if (box && box.parentNode) box.parentNode.removeChild(box); box = null; }
  function quizSlide(key, one) {
    prep(function () {
      var hy = info(key) || { qs: (QBY && QBY[key]) || [], title: (JX.card(key) || { c: { t: 'this slide' } }).c.t };
      if (!hy.qs.length) { C.open(false); C.reply('No questions in your bank test this slide.'); return; }
      var pool = one && cur && cur.key === key ? [cur.x] : hy.qs;
      if (C.pane.hidden && !C.inPage()) C.open(false);
      C.startQuizPool(pool, '“' + hy.title + '”', pool.length);
    });
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-jxhyq], [data-jxspot]');
    if (!t) return;
    e.preventDefault(); e.stopPropagation();
    if (t.hasAttribute('data-jxhyq')) { hide(); quizSlide(t.getAttribute('data-jxhyq'), false); return; }
    var a = t.getAttribute('data-jxspot'), k = cur && cur.key;
    hide();
    if (a === 'x' || !k) return;
    quizSlide(k, a === 'ask');
  }, true);

  /* ---------- "is this slide important?" / "what are the exam favourites in Giardia?" ---------- */
  JX.addStarter(function (t) {
    var asksHere = /\b(is|will) (this|it|that)( slide| card| one)? (important|high yield|examined|common|asked|in the exam|come up|likely)|\b(this|the) (slide|card) (important|high yield)|is this (an? )?(common )?exam (question|favou?rite|topic)/.test(t);
    var m = t.match(/(?:exam favou?rites?|important slides|high yield (?:slides|cards)|most (?:examined|asked|important) (?:slides|cards)|which (?:slides|cards) (?:are|come up|get asked)[a-z ]*)(?: (?:in|for|of|on) (.+))?$/);
    if (!asksHere && !m) return false;
    prep(function () {
      if (asksHere) {
        var c = C.lectureHere() && C.cardHere();
        if (!c) { C.reply('Open a lecture and ask me on a slide.'); return; }
        var qs = (QBY[c.id] || []).length, hy = info(c.id), cd = JX.card(c.id);
        if (hy) { C.reply('Yes. ' + JX.P(hy.top ? 'spotTop' : 'spot') + ' ' + hy.n + ' questions in your question bank test it' + (hy.trap ? ', and it has an exam trap: ' + hy.trap : '.'), null, ' <button type="button" class="jv-link" data-jxhyq="' + esc(c.id) + '">Try them</button>'); return; }
        C.reply(qs ? 'It\'s tested, but not one of the big ones: ' + qs + ' question' + (qs === 1 ? '' : 's') + ' in your bank.' + (cd && cd.c.trap && cd.c.trap[0] ? ' Watch the trap: ' + cd.c.trap[0] : '') : 'None of your bank questions test this slide. Still worth reading, but it\'s not an exam favourite.');
        return;
      }
      var tg = m[1] ? JX.targetOf(m[1]) : (C.lectureHere() ? { lid: C.lectureHere() } : { all: true });
      var lids = !tg ? [] : tg.lid ? [tg.lid] : tg.ent ? tg.ent.lid : C.lectures().filter(function (l) { return tg.all || l.sid === tg.sid; }).map(function (l) { return l.id; });
      if (!lids.length) { C.reply('I couldn\'t find that lecture.'); return; }
      var list = [];
      lids.forEach(function (lid) { var L = JX.lec(lid); if (L) L.cards.forEach(function (c) { var hy = info(c.k); if (hy) list.push({ k: c.k, l: L, hy: hy }); }); });
      list.sort(function (a, b) { return b.hy.n - a.hy.n; });
      if (!list.length) { C.reply('No slide there has more than two bank questions on it, so no exam favourites yet.'); return; }
      list = list.slice(0, 8);
      C.replyHtml('<b>Exam favourites' + (lids.length === 1 ? ' · ' + esc(JX.lec(lids[0]).t) : '') + '</b><ul class="jx-list">' + list.map(function (x) {
        return '<li>' + esc(x.l.cards.filter(function (c) { return c.k === x.k; })[0].t) + ' <small>' + x.hy.n + ' Qs' + (lids.length > 1 ? ' · ' + esc(x.l.t) : '') + '</small>' + JX.link(x.l.id, x.k, 'Open') + ' <button type="button" class="jv-link" data-jxhyq="' + esc(x.k) + '">Try</button></li>';
      }).join('') + '</ul>', 'The most examined slides: ' + list.slice(0, 3).map(function (x) { return x.l.cards.filter(function (c) { return c.k === x.k; })[0].t; }).join(', ') + '.');
    });
    return true;
  });
})();
