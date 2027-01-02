(function () {
  'use strict';
  var ONLY_EXAM = !!window.HUB_EXAM_ONLY;   // the stand-alone exam page: no Study tab, and progress saved apart from the study app's
  var WRITTEN = !!window.HUB_WRITTEN;       // the written-questions page: Learn + Test me tabs, its own catalog and saved progress
  var CAT = WRITTEN ? [] : window.CATALOG || [];   // the study lectures
  var WCAT = window.WCATALOG || [];                // the written questions' lectures (the Written tab, or the whole written page)
  var OCAT = WRITTEN ? [] : window.OCATALOG || [];   // the OSPE tab: picture spotting + the prelabs (same lectures as in Study)
  var BOTH = CAT.concat(WCAT, OCAT);
  var KEY = WRITTEN ? 'ss-written-v1' : ONLY_EXAM ? 'ss-ebe-exam-v1' : 'ss-study-hub-v1';
  var store = { done: {}, last: null };
  try {
    var raw = localStorage.getItem(KEY);
    if (!raw && window.SSApp && SSApp.kept) raw = SSApp.kept() || null;   // the app keeps a copy: progress survives opening a downloaded update
    var saved = JSON.parse(raw || 'null');
    if (saved && saved.done) { store = saved; if (!localStorage.getItem(KEY)) localStorage.setItem(KEY, raw); }
  } catch (e) {}
  var keepT = 0;
  function keepCopy() { try { if (window.SSApp && SSApp.keep) SSApp.keep(JSON.stringify(store)); } catch (e) {} }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {}
    if (window.SSApp && SSApp.keep) { clearTimeout(keepT); keepT = setTimeout(keepCopy, 1000); }
    syncSoon();
  }
  keepCopy();
  /* modules (v3.0): the app teaches one module at a time (window.MODULE, from modules/<id>/module.json). Study progress
     belongs to its module: the first time another module opens, the old module's progress is put away in store.mods[old]
     (kept, never deleted, so it comes back if that module is switched on again) and the new one's comes out (empty the
     first time). Rewards, looks, settings, reminders and device linking stay shared. */
  var MOD = window.MODULE || { id: 'ss', name: 'Special Senses', short: 'SS', app: 'SS Study', words: ['SPECIAL', 'SENSES'], labs: true };
  var MOD_KEYS = ['done', 'doneT', 'last', 'exam', 'oex', 'examLog', 'oexLog', 'qb', 'wt', 'wlog', 'wlast', 'seen', 'oseen', 'miss', 'rv', 'exams', 'cx'];
  if (!WRITTEN && !ONLY_EXAM && (store.module || 'ss') !== MOD.id) (function () {
    var was = store.module || 'ss', mods = store.mods || (store.mods = {}), put = {}, back = mods[MOD.id] || {};
    MOD_KEYS.forEach(function (k) { if (store[k] !== undefined) put[k] = store[k]; delete store[k]; });
    mods[was] = put;
    MOD_KEYS.forEach(function (k) { if (back[k] !== undefined) store[k] = back[k]; });
    delete mods[MOD.id];
    if (!store.done) store.done = {};
    if (store.last === undefined) store.last = null;
    store.module = MOD.id;
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {}
    keepCopy();
  })();
  if (store.exam && store.exam.qs && !store.exam.qs.length) delete store.exam;   // a mock exam drawn from an empty bank is no exam
  if (store.oex && store.oex.qs && !store.oex.qs.length) delete store.oex;
  function modK(k) { return MOD.id === 'ss' ? k : MOD.id + '-' + k; }   // reward keys: another module's lectures and Q bank levels pay again
  if (!MOD.labs) Array.prototype.forEach.call(document.querySelectorAll('[data-nav="labs"]'), function (b) { b.hidden = true; });   // the Labs are the SS pack's
  var RN = window.RENAMED || {}, moved = 0;   // cards whose titles changed keep their ticks
  for (var old in RN) if (store.done[old]) { store.done[RN[old]] = store.done[old]; delete store.done[old]; moved++; }
  if (moved) save();
  function $(id) { return document.getElementById(id); }
  function brandH() { var a = MOD.app || 'SS Study', i = a.lastIndexOf(' '); return i > 0 ? esc(a.slice(0, i)) + ' <span>' + esc(a.slice(i + 1)) + '</span>' : esc(a); }   // "Level X" -> Level <span>X</span>
  var LOGO = MOD.logo || MOD.short + ' STUDY';   // the app's name in capitals, for the screens in the shop's previews
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var view = $('view');

  /* ---------- catalog helpers ---------- */
  function inW() { return WRITTEN || tab === 'written'; }   // is the open tab showing the written questions?
  function C() { return tab === 'ospe' ? OCAT : inW() ? WCAT : CAT; }
  function modEmpty() { return !CAT.some(function (s) { return s.lectures.length; }); }   // the module's lectures haven't arrived yet
  function soonHtml(what) {   // the card an empty module shows in place of its lectures, exams or questions
    return '<div class="soon"><span class="soon-ic" aria-hidden="true">🌱</span><div><b>' + esc(MOD.name) + ' ' + what + ' are on the way</b>' +
      '<p>They appear here as each lecture is added. Your Star Orbs, level, badges and looks all came with you' +
      (MOD.id !== 'ss' ? ', and Special Senses is saved in its own pack with your progress.' : '.') + '</p></div></div>';
  }
  function bankSize(src) { return (src || []).reduce(function (n, s) { return n + ((s && s.qs) || []).length; }, 0); }
  function lastKey() { return tab === 'written' ? 'lastw' : tab === 'ospe' ? 'lasto' : 'last'; }   // each tab has its own "Continue" lecture
  function subject(sid, cat) { cat = cat || C(); for (var i = 0; i < cat.length; i++) if (cat[i].id === sid) return cat[i]; return null; }
  function findLec(lid) {
    for (var i = 0; i < BOTH.length; i++) for (var j = 0; j < BOTH[i].lectures.length; j++)
      if (BOTH[i].lectures[j].id === lid) return { s: BOTH[i], l: BOTH[i].lectures[j], n: j + 1 };
    return null;
  }
  function doneIn(lid) { var p = lid + ':', n = 0; for (var k in store.done) if (k.indexOf(p) === 0) n++; return n; }
  function pct(a, b) { return b ? Math.min(100, Math.round(100 * a / b)) : 0; }
  function subjStats(s) {
    var d = 0, c = 0; s.lectures.forEach(function (l) { d += Math.min(doneIn(l.id), l.cards); c += l.cards; });
    return { done: d, cards: c };
  }
  var BADGE = { Parasitology: 'Ps', Pharmacology: 'Rx', 'Mix-ups': 'Mx' };   // names whose first two letters clash with another subject
  function badge(name) { var b = name.replace(/ (prelabs|pictures)$/, ''); return BADGE[name] || BADGE[b] || b.slice(0, 2); }   // 'Physiology prelabs', 'Parasitology pictures': their subject's badge
  function scol(id) { return 'var(--s-' + String(id).replace(/^prelab-/, '') + ')'; }   // the OSPE tab's 'prelab-physio' is in Physiology's colour

  /* ---------- navigation: three tabs (Study, EBE exam, Written), each with its own screen stack ---------- */
  var stacks = { study: [{ t: 'home' }], exam: [WRITTEN ? { t: 'wtest', v: 'intro' } : ONLY_EXAM ? { t: 'exam', v: 'intro' } : { t: 'exams' }], written: [{ t: 'home' }], ospe: [{ t: 'home' }], qbank: [{ t: 'qhome' }], jarvis: [{ t: 'jarvis' }] };
  var tab = ONLY_EXAM || location.hash === '#exam' ? 'exam' : location.hash === '#written' && !WRITTEN && (window.WTEST || []).length ? 'written'
    : location.hash === '#ospe' && OCAT.length ? 'ospe' : location.hash === '#qbank' && !WRITTEN ? 'qbank' : 'study', stack = stacks[tab];
  function top() { return stack[stack.length - 1]; }
  var navDir = 'tab';   // how the next screen arrives: 'fwd' slides in from the right, 'back' from the left, 'tab' fades; '' = the same screen redrawn
  function go(entry) { top().y = window.scrollY; stack.push(entry); navDir = 'fwd'; render(true); }
  function switchTab(name) {
    if (name === tab) { if (stack.length > 1) { stack.length = 1; navDir = 'back'; render(true); } return; }   // tapping the open tab goes to its first screen
    top().y = window.scrollY; tab = name; stack = stacks[name]; navDir = 'tab'; render(false);
  }
  function back() {
    if (document.querySelector('.chr')) { chClose(0); return true; }
    if (document.querySelector('.sheet-wrap')) { closeSheet(); return true; }
    if (document.querySelector('.gsx, .gsu')) { gsClose(); return true; }
    if (gsEdit && top().t === 'shop') { gsEditEnd(false); return true; }
    if (!$('lightbox').hidden) { closeLb(); return true; }
    if (focusing) { exitFocus(); return true; }
    if (stack.length > 1) { stack.pop(); navDir = 'back'; render(false); return true; }
    if (tab !== 'study' && !ONLY_EXAM) { switchTab('study'); return true; }
    return false;
  }
  window.hubBack = function () { return back() ? 'handled' : 'exit'; };
  $('back').addEventListener('click', back);
  // Website only: one spare history entry, so the browser / phone back button steps back inside the app instead of leaving it.
  var WEB = !!window.HUB_WEB, guard = false;
  /* the iPhone version (kewlsky.github.io/ss-study/iphone/, made by make_update's fill_phone, which sets HUB_PWA): the whole
     app, opened from an icon on the Home Screen (HOMED) and kept on the phone for no internet (its sw.js) */
  var PWA = !!window.HUB_PWA, HOMED = !!navigator.standalone || !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  var IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (IOS) document.documentElement.classList.add('is-ios');
  function canBack() { return !$('lightbox').hidden || focusing || stack.length > 1 || (tab !== 'study' && !ONLY_EXAM); }
  function guardBack() { if (WEB && !guard && canBack()) { try { history.pushState({ hub: 1 }, ''); guard = true; } catch (e) {} } }
  window.addEventListener('popstate', function () { if (!guard) return; guard = false; back(); guardBack(); });

  function setBar(title, small, inLecture) {
    $('back').hidden = stack.length < 2;
    $('bar-title').innerHTML = title ? (small ? '<small>' + esc(small) + '</small>' : '') + esc(title) : '<span class="brand">' + (WRITTEN ? esc(MOD.short) + ' <span>Written</span>' : brandH()) + '</span>';
    $('bar-tools').hidden = !inLecture;
    $('track').hidden = !inLecture;
    if ($('tabs')) $('tabs').hidden = ONLY_EXAM || stack.length > 1;
    var tt = top().t, here = tt === 'shop' || tt === 'sbundle' || tt === 'chex' || tt === 'rbreak' ? 'shop' : ['profile', 'labs', 'medical', 'specimen', 'updates'].indexOf(tt) >= 0 ? tt : '';   // the shop and the profile have their own places in the nav
    Array.prototype.forEach.call(document.querySelectorAll('[data-tab]'), function (b) {
      var on = !here && b.getAttribute('data-tab') === tab; b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'page' : 'false');
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-nav]'), function (b) {
      var on = b.getAttribute('data-nav') === here; b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'page' : 'false');
    });
    document.body.classList.toggle('in-lec', !!inLecture);
    document.body.classList.toggle('deep', stack.length > 1);
    var run = WRITTEN ? store.wt : store.exam, xOn = !!((run && !run.done) || (!WRITTEN && store.oex && !store.oex.done)), wOn = !!(store.wt && !store.wt.done);
    Array.prototype.forEach.call(document.querySelectorAll('.tabdot'), function (d) { d.hidden = !xOn; });
    Array.prototype.forEach.call(document.querySelectorAll('.wtabdot'), function (d) { d.hidden = !wOn; });
    meBar();
  }
  function meBar() {   // the bar's coins and avatar, and the sidebar's level box
    var c = $('bar-coins'), a = $('bar-av'), sb = $('side-box');
    if (!c) return;
    c.hidden = a.hidden = !RWON;
    if (sb) sb.hidden = !RWON;
    if (!RWON) return;
    var r = store.rw, p = RW.getLevelProgress(r.xp), rk = RW.rankFor(p.level);
    c.innerHTML = '✦ <span>' + r.coins.toLocaleString() + '</span>'; c.setAttribute('aria-label', r.coins + ' Star Orbs: open the shop');
    a.innerHTML = avatarHtml(34, null, 'deco_none');
    if (sb) sb.innerHTML = '<b>Level ' + p.level + '</b><small>' + rk.icon + ' ' + esc(rk.name) + '</small><span class="rwbar"><i style="width:' + Math.round(p.fraction * 100) + '%"></i></span>' +
      '<small>' + p.earnedWithinLevel + ' / ' + p.requiredWithinLevel + ' XP to level ' + (p.level + 1) + '</small>';
    $('btn-mode').hidden = RW.equipped(r, 'theme').id !== 'theme_default';   // a theme from the shop sets its own colours
  }
  /* inside the phone app: no web page feel (app.css .is-app), a light haptic tap on the main actions, and the phone's
     status and navigation bars painted in the colours of the page's own bars */
  var APP = !!window.SSApp || /; wv\)/.test(navigator.userAgent);
  if (APP || (PWA && HOMED)) document.documentElement.classList.add('is-app');
  function haptic() { try { if (window.SSApp && SSApp.haptic) SSApp.haptic(); } catch (e) {} }
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.bnav button, .snav button, [data-got], #f-next, [data-rwbuy], [data-rwbundle], [data-giftclaim], .xopt, .opt')) haptic();
  }, true);
  function rgbaOf(c) { var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(c || ''); return m ? [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]] : null; }
  function hexOf(c, under) {   // a CSS colour as "#rrggbb"; a see-through one is mixed over under (another CSS colour)
    var a = rgbaOf(c), b = rgbaOf(under) || [247, 246, 251, 1];
    if (!a || a[3] === 0) a = b;
    else if (a[3] < 1) a = [0, 1, 2].map(function (i) { return Math.round(a[i] * a[3] + b[i] * (1 - a[3])); });
    return '#' + a.slice(0, 3).map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
  }
  function lightHex(h) { var n = parseInt(h.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255 > .6; }
  var barsKey = '', barsT = 0;
  function syncBars() {
    if (!PWA && (!window.SSApp || !SSApp.setBars)) return;
    clearTimeout(barsT);
    barsT = setTimeout(function () {
      var sp = document.querySelector('.splash'), bar = document.querySelector('.bar'), bn = document.querySelector('.bnav');
      var page = bar ? getComputedStyle(bar, '::before').backgroundColor : '';   // the page colour (solid in every theme)
      var own = sp ? getComputedStyle(sp).getPropertyValue('--bar').trim() : '';   // an opening's own colour at the top and bottom of its scene
      var top = sp ? (/^#[0-9a-f]{6}$/i.test(own) ? own : hexOf(getComputedStyle(sp).backgroundColor, page)) : hexOf(bar && getComputedStyle(bar).backgroundColor, page);
      var ownB = sp ? getComputedStyle(sp).getPropertyValue('--bar2').trim() : '';
      var bot = sp ? (/^#[0-9a-f]{6}$/i.test(ownB) ? ownB : top) : hexOf(bn && getComputedStyle(bn).getPropertyValue('--surface').trim() ? probe('--surface') : '', page);
      var k = top + bot;
      if (k === barsKey) return;
      barsKey = k;
      if (PWA) { var tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.setAttribute('content', top); return; }   // the iPhone's status bar
      try { SSApp.setBars(top, bot, lightHex(top), lightHex(bot)); } catch (e) {}
    }, 60);
  }
  function probe(v) { var e = document.createElement('i'); e.style.cssText = 'position:absolute;width:0;height:0;color:var(' + v + ')'; (document.querySelector('.bar') || document.documentElement).appendChild(e); var c = getComputedStyle(e).color; e.parentNode.removeChild(e); return c; }   // a variable's colour, resolved
  if (window.MutationObserver) new MutationObserver(syncBars).observe(document.body, { childList: true });   // the opening, sheets and celebrations come and go
  /* the keyboard is open: the bottom bar steps aside, like in an app */
  var tallest = window.innerHeight;
  window.addEventListener('resize', function () {
    tallest = Math.max(tallest, window.innerHeight);
    var a = document.activeElement, typing = a && /^(INPUT|TEXTAREA)$/.test(a.tagName);
    var was = document.body.classList.contains('kb'), now = !!typing && window.innerHeight < tallest - 120;
    document.body.classList.toggle('kb', now);
    if (was && !now && typing && window.innerHeight >= tallest - 40) a.blur();   // the keyboard was put away: let go of the text box too (no cursor handle left behind)
  });
  var touchY = null;   // scrolling the page puts the keyboard away, like in an app
  document.addEventListener('touchstart', function (e) { touchY = e.touches[0] && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName) ? e.touches[0].clientY : null; }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    var a = document.activeElement;
    if (touchY != null && e.touches[0] && Math.abs(e.touches[0].clientY - touchY) > 24 && a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) { a.blur(); touchY = null; }
  }, { passive: true });
  document.addEventListener('focusout', function () { setTimeout(function () { var a = document.activeElement; if (!a || !/^(INPUT|TEXTAREA)$/.test(a.tagName)) document.body.classList.remove('kb'); }, 50); });

  /* light or dark: follows the phone until you pick one with the ☾ / ☀ button (only the standard theme; shop themes set their own colours) */
  function modeNow() { var m = document.documentElement.getAttribute('data-theme'); return m || (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); }
  function applyMode() {
    if (store.mode === 'dark' || store.mode === 'light') document.documentElement.setAttribute('data-theme', store.mode); else document.documentElement.removeAttribute('data-theme');
    var b = $('btn-mode'), d = modeNow() === 'dark';
    if (b) { b.innerHTML = d ? '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></g></svg>' : '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5a8.6 8.6 0 1 0 11.1 11.1Z" fill="currentColor"/></svg>'; b.setAttribute('aria-label', d ? 'Switch to light mode' : 'Switch to dark mode'); }
  }
  applyMode();
  if ($('btn-mode')) $('btn-mode').addEventListener('click', function () { store.mode = modeNow() === 'dark' ? 'light' : 'dark'; save(); applyMode(); syncBars(); });
  if (window.matchMedia) try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { applyMode(); syncBars(); }); } catch (e) {}

  function render(fresh) {
    exitFocus(true);
    shopStop();
    if (top().t !== 'rbreak') rbUnmount();   // Reality Breaker's page lives on <body>: it goes when you leave it
    if (window.OmegaX) OmegaX.cleanup();   // a medical studio tool (3D model, slide) lets go of what it holds
    if (window.UXLabs && UXLabs.cleanup) UXLabs.cleanup();   // a lab's animation (the hearing wave) stops
    if (window.Jarvis && Jarvis.leaving) Jarvis.leaving();   // the Jarvis tab's chat goes back to being the floating panel
    var e = top();
    if (DEMO && !demoOk(e)) demoLock();   // the web demo: only ZENO and the lectures open
    else if (e.t === 'home') renderHome();
    else if (e.t === 'subject') renderSubject(e.sid);
    else if (e.t === 'exam') renderExam();
    else if (e.t === 'wtest') renderTest();
    else if (e.t === 'updates') renderUpdates();
    else if (e.t === 'remind') renderRemind();
    else if (e.t === 'creator') renderCreator();
    else if (e.t === 'qhome') renderQHome();
    else if (e.t === 'qlecs') renderQLecs(e);
    else if (e.t === 'qsub') renderQSub(e);
    else if (e.t === 'qplay') renderQPlay();
    else if (e.t === 'qdone') renderQDone();
    else if (e.t === 'exams') renderExams();
    else if (e.t === 'oexam') renderOExam();
    else if (e.t === 'profile') renderProfile();
    else if (e.t === 'shop') renderShop();
    else if (e.t === 'labs' && window.UXLabs) { setBar('Labs', 'Physiology & pharmacology'); UXLabs.mount(view); }
    else if (e.t === 'medical' && window.OmegaX) { setBar('Medical studio', 'Arcade'); OmegaX.mount(view); }
    else if (e.t === 'specimen' && window.ApexSpecimen) { setBar('Specimen studio', 'Visual lab'); ApexSpecimen.mount(view); }
    else if (e.t === 'sbundle') renderSBundle(e.bid);
    else if (e.t === 'chex') renderChEx();
    else if (e.t === 'rbreak') renderRB();
    else if (e.t === 'jarvis') renderJarvis();
    else if (e.t === 'hunt') renderHunt();
    else if (e.t === 'hmode') renderHMode();
    else renderLecture(e.lid);
    window.scrollTo(0, fresh ? 0 : (e.y || 0));
    view.setAttribute('data-anim', navDir); navDir = '';
    guardBack();
    syncBars();
  }
  function redraw(show) {   // the same screen again (a choice picked, an answer checked): stay where the reader is
    var y = window.scrollY;
    render(false);
    window.scrollTo(0, y);
    var el = show && view.querySelector(show);   // and bring what just appeared into view, only if it is below the screen
    if (el && el.getBoundingClientRect().bottom > window.innerHeight) el.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }

  /* ---------- the web demo: only the copy behind the slides' QR (kewlsky.github.io/ss-study/web/), which make_update's
     fill_web flags with window.HUB_DEMO. ZENO and the lectures open; every other place says it is in the full app. After
     15 minutes in total on that browser (counted only while the page is in view, kept across visits) a screen sends
     people to the full app on Telegram. The phone app, the website and the local copies never set the flag. ---------- */
  var DEMO = !!window.HUB_DEMO, DEMO_APP = (window.MODULE && MOD.app) || 'Level X', DEMO_MS = 15 * 60000, DEMO_URL = 'https://t.me/X_studylevel/1', DEMO_KEY = 'lx-web-demo';
  var DEMO_TAB = { exam: 'Mock exams', qbank: 'The question bank', ospe: 'The OSPE section', written: 'Written questions' };
  var DEMO_NAME = { profile: 'Your profile', shop: 'The shop', sbundle: 'The shop', chex: 'The shop', rbreak: 'The shop', updates: 'The release center',
    remind: 'Exam reminders', labs: 'The labs', medical: 'The medical studio', specimen: 'The specimen studio', creator: 'This page' };
  var DEMO_LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.6"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><circle cx="12" cy="15.6" r="1.3"/></svg>';
  var demoUsed = 0, demoLast = 0, demoOver = false, demoPill = null;
  function demoOk(e) { return !WRITTEN && !ONLY_EXAM && (tab === 'study' || tab === 'jarvis') && /^(home|subject|lecture|jarvis)$/.test(e.t); }
  function demoMins() { return Math.max(1, Math.ceil((DEMO_MS - demoUsed) / 60000)); }
  function demoLock() {
    var what = WRITTEN ? 'Written questions' : ONLY_EXAM ? 'Mock exams' : DEMO_TAB[tab] || DEMO_NAME[top().t] || 'This part';
    setBar(what);
    view.innerHTML = '<div class="demo-lock"><div class="dl-ic">' + DEMO_LOCK + '</div><h2>' + esc(what) + (/s$/.test(what) ? ' are' : ' is') + ' in the full app</h2>' +
      '<p>This web version is a free demo with ZENO and the lectures. Download ' + esc(DEMO_APP) + ' for everything: mock exams, the Q bank, OSPE, rewards and more, and it works offline.</p>' +
      '<div class="demo-acts"><a class="btn demo-go" href="' + DEMO_URL + '" target="_blank" rel="noopener">Download the full app</a>' +
      (WRITTEN || ONLY_EXAM ? '<a class="btn ghost" href="index.html">Back to the lectures</a>' : '<button type="button" class="btn ghost" data-demo-back>Back to the lectures</button>') + '</div>' +
      '<small>' + demoMins() + ' min of your demo left</small></div>';
  }
  function demoSheet(over) {   // over: the time is up (stays, nothing behind it works); otherwise the demo pill's "how long is left" sheet
    var old = $('demo-end');
    if (old) { if (!over || /\bover\b/.test(old.className)) return; old.parentNode.removeChild(old); }
    if (over) {
      demoOver = true;
      try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
      Array.prototype.forEach.call(document.querySelectorAll('.app, #bnav, #focusbar, #lightbox'), function (x) { x.setAttribute('inert', ''); x.setAttribute('aria-hidden', 'true'); });
      if (demoPill) demoPill.hidden = true;
    }
    var d = document.createElement('div');
    d.id = 'demo-end'; d.className = 'demo-end' + (over ? ' over' : '');
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'demo-h');
    d.innerHTML = '<div class="de-card"><img class="de-logo" src="icon.png" alt="">' +
      '<h2 id="demo-h">' + (over ? 'Your free demo is over' : 'You’re using the web demo') + '</h2>' +
      '<p>' + (over ? 'Thanks for trying ' + esc(DEMO_APP) + '! Want the full version? Download it now from Telegram: every lecture, ZENO, mock exams, the Q bank and OSPE, and it works offline.'
        : demoMins() + ' min' + (window.JXCORE && JXCORE.demoLeft ? ' and ' + JXCORE.demoLeft() + ' of ' + JXCORE.demoMsgs + ' ZENO messages' : '') + ' left. Here you can try ZENO and the lectures; the full app has everything, with no limits, offline.') + '</p>' +
      '<a class="btn demo-go" href="' + DEMO_URL + '" target="_blank" rel="noopener">Download the full app</a>' +
      '<small class="de-url">t.me/X_studylevel/1</small>' +
      (over ? '' : '<button type="button" class="btn ghost" data-demo-close>Keep trying the demo</button>') + '</div>';
    document.body.appendChild(d);
    var go = d.querySelector('.demo-go'); if (go) try { go.focus({ preventScroll: true }); } catch (e) {}
  }
  function demoTick() {
    var now = Date.now(), dt = now - demoLast; demoLast = now;
    if (demoOver) return;
    try { demoUsed = Math.max(demoUsed, +(JSON.parse(localStorage.getItem(DEMO_KEY) || '{}').used) || 0); } catch (e) {}   // another tab's time counts too
    if (!document.hidden) demoUsed += Math.min(Math.max(dt, 0), 15000);
    try { localStorage.setItem(DEMO_KEY, JSON.stringify({ used: demoUsed })); } catch (e) {}
    if (demoPill) demoPill.innerHTML = 'Demo · <span>' + demoMins() + ' min</span>';
    if (demoUsed >= DEMO_MS) demoSheet(true);
  }
  if (DEMO) {
    document.documentElement.classList.add('is-demo');
    Array.prototype.forEach.call(document.querySelectorAll('[data-tab="exam"], [data-tab="qbank"], [data-tab="ospe"], [data-tab="written"], [data-nav], #bar-coins, #bar-av'),
      function (b) { b.classList.add('demo-off'); });
    if ($('bar-me')) {
      demoPill = document.createElement('button'); demoPill.type = 'button'; demoPill.id = 'demo-pill'; demoPill.className = 'pill demo-pill';
      demoPill.setAttribute('aria-label', 'Web demo: time left and the full app');
      $('bar-me').insertBefore(demoPill, $('bar-me').firstChild);
    }
    document.addEventListener('click', function (ev) {
      var t = ev.target.closest && ev.target.closest('#demo-pill, [data-demo-close], [data-demo-back]');
      if (!t) return;
      if (t.id === 'demo-pill') demoSheet(false);
      else if (t.hasAttribute('data-demo-close')) { var d = $('demo-end'); if (d && !demoOver) d.parentNode.removeChild(d); }
      else if (stack.length > 1) back();
      else switchTab('study');
    });
    document.addEventListener('keydown', function (ev) { var d = $('demo-end'); if (ev.key === 'Escape' && d && !demoOver) d.parentNode.removeChild(d); });
    document.addEventListener('visibilitychange', function () { demoLast = Date.now(); });   // time away from the page is not counted
    demoLast = Date.now(); demoTick(); setInterval(demoTick, 5000);
  }

  /* ---------- rewards (assets/rewards.js): XP, levels, coins, medals, badges, the profile and a cosmetic shop.
     Saved with the rest of the progress, on this device only; they never change or lock any study content. Paid out
     only from the one place each activity finishes (never on a redraw). ---------- */
  var RWON = !!window.RW && !WRITTEN && !ONLY_EXAM;
  if (RWON) store.rw = RW.ensure(store.rw);
  var RW_TOPUP = RWON && RW.topUp ? RW.topUp(store.rw, Date.now()) : null;   // once: what was earned before the coins went up (v2.20) is raised to the new rates
  if (RW_TOPUP) save();
  function rwSync() {   // another tab may have saved since: start from the newest saved rewards before changing them
    try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.rw) store.rw = s.rw; } catch (e) {}
    store.rw = RW.ensure(store.rw);
    return store.rw;
  }
  /* TEST COINS (temporary, the creator asked on 19 Nov 2026 to try the shop): only on this computer's local copy
     (localhost), never online. Once per browser. To remove: take this block out and add the removal (it takes back
     the test coins and whatever was bought with them, keeping anything really earned). */
  var localHost = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var localShopTest = localHost && location.protocol === 'http:' && location.port === '8769';
  var TEST_COINS = 260000;
  if (RWON && localHost) {
    var TC = store.rw.test || { coins: 0, at: Date.now() };
    var sharedTopUp = Math.max(0, TEST_COINS - TC.coins);
    var localTopUp = localShopTest ? Math.max(0, (+window.SS_LOCAL_ORB_TARGET || 0) - TC.coins - sharedTopUp) : 0;
    var migratedLocalCoins = !!TC.localOnly;
    if (migratedLocalCoins) {
      // The previous local build recorded the total grant, but not its remaining private balance.
      TC.localCoins = Math.max(0, Math.min(store.rw.coins, TC.coins - TEST_COINS));
      delete TC.localOnly;
    }
    if (sharedTopUp || localTopUp || migratedLocalCoins) {
      store.rw.coins += sharedTopUp + localTopUp;
      TC.coins += sharedTopUp + localTopUp;
      if (localTopUp) TC.localCoins = (TC.localCoins || 0) + localTopUp;
      store.rw.test = TC;
      save();
    }
  }
  function testNote() {
    var t = RWON && store.rw.test;
    return t ? '<p class="xhint rwtest">🧪 Testing: ' + t.coins.toLocaleString() + ' test ✦ Star Orbs were added on this computer only. They (and what you buy with them) will be removed.</p>' : '';
  }
  if (RWON) window.addEventListener('storage', function (e) {   // another tab earned or spent: show the same balance and looks here
    if (e.key !== KEY) return;
    rwSync(); applyTheme();
    var t = top().t;
    if (t === 'home' || t === 'profile' || t === 'shop' || t === 'rbreak') redraw();
  });
  function profName() { var n = RWON && store.rw.name; return n ? String(n) : ME ? CREATOR : ''; }
  function avInner(r) {
    return r.photo && r.usePhoto !== false ? '<img src="' + esc(r.photo) + '" alt="">' : '<span class="rwav-e">' + RW.equipped(r, 'avatar').icon + '</span>';
  }
  /* ---------- drawn looks: the decorations are small vector drawings (their moving parts are separate layers, so only
     transform and opacity move), and the Black hole theme has its own layer ---------- */
  var CROWN_D = 'M12 56L5 20L25 37L33 12L43 33L50 4L57 33L67 12L75 37L95 20L88 56Z', BAND_D = 'M10 51Q50 43 90 51L89 65Q50 57 11 65Z';
  var RWDEFS = '<svg class="rwdefs" aria-hidden="true" focusable="false"><defs>' +
    '<linearGradient id="rwg-errbar" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff6070"/><stop offset=".55" stop-color="#d0182f"/><stop offset="1" stop-color="#7a0a1c"/></linearGradient>' +
    '<linearGradient id="rwg-errwin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22090e"/><stop offset="1" stop-color="#0e0507"/></linearGradient>' +
    '<linearGradient id="rwg-errtri" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe066"/><stop offset="1" stop-color="#ffb020"/></linearGradient>' +
    '<linearGradient id="rwg-odring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22e5ff"/><stop offset=".5" stop-color="#8a5cff"/><stop offset="1" stop-color="#ff2e88"/></linearGradient>' +
    '<radialGradient id="rwg-odcore"><stop offset="0" stop-color="#fff"/><stop offset=".22" stop-color="#c9fbff"/><stop offset=".46" stop-color="#22e5ff"/><stop offset=".74" stop-color="#5a2cff" stop-opacity=".7"/><stop offset="1" stop-color="#5a2cff" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="rwg-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff7d6"/><stop offset=".2" stop-color="#ffe08a"/><stop offset=".46" stop-color="#e7ac36"/><stop offset=".72" stop-color="#a86b14"/><stop offset="1" stop-color="#f0c45a"/></linearGradient>' +
    '<linearGradient id="rwg-gold2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffeab0"/><stop offset=".5" stop-color="#d49a2c"/><stop offset="1" stop-color="#7d4c0b"/></linearGradient>' +
    '<linearGradient id="rwg-shade" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="#5a3000" stop-opacity="0"/><stop offset="1" stop-color="#5a3000" stop-opacity=".45"/></linearGradient>' +
    '<linearGradient id="rwg-halo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3c14a"/><stop offset=".45" stop-color="#ffd86e"/><stop offset=".75" stop-color="#fff1b8"/><stop offset="1" stop-color="#fffbe6"/></linearGradient>' +
    '<radialGradient id="rwg-ruby" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffe0e8"/><stop offset=".3" stop-color="#ff3d6a"/><stop offset=".75" stop-color="#a00c32"/><stop offset="1" stop-color="#4d0016"/></radialGradient>' +
    '<radialGradient id="rwg-sapph" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#e3f1ff"/><stop offset=".3" stop-color="#4a96ff"/><stop offset=".75" stop-color="#0e3fa6"/><stop offset="1" stop-color="#041a4d"/></radialGradient>' +
    '<radialGradient id="rwg-emer" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#e0fff0"/><stop offset=".3" stop-color="#2fd88a"/><stop offset=".75" stop-color="#087040"/><stop offset="1" stop-color="#022b18"/></radialGradient>' +
    '<radialGradient id="rwg-pearl" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#f2ece2"/><stop offset="1" stop-color="#a99f92"/></radialGradient>' +
    '<radialGradient id="rwg-velvet" cx=".5" cy=".25" r=".9"><stop offset="0" stop-color="#e8406a"/><stop offset=".6" stop-color="#8e0f33"/><stop offset="1" stop-color="#3d0414"/></radialGradient>' +
    '<linearGradient id="rwg-board" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5a6582"/><stop offset=".45" stop-color="#252c3e"/><stop offset="1" stop-color="#0d1017"/></linearGradient>' +
    '<linearGradient id="rwg-skull" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#090b11"/><stop offset=".32" stop-color="#2c3348"/><stop offset=".6" stop-color="#191e2b"/><stop offset="1" stop-color="#06080c"/></linearGradient>' +
    '<radialGradient id="rwg-steel" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#ffffff"/><stop offset=".42" stop-color="#d6dce5"/><stop offset=".8" stop-color="#8b94a4"/><stop offset="1" stop-color="#596273"/></radialGradient>' +
    '<radialGradient id="rwg-fire1" gradientUnits="userSpaceOnUse" cx="88" cy="62" r="92"><stop offset="0" stop-color="#fff6c4"/><stop offset=".2" stop-color="#ffd04a"/><stop offset=".46" stop-color="#ff8a1c"/><stop offset=".72" stop-color="#e2361c"/><stop offset="1" stop-color="#6e0818"/></radialGradient>' +
    '<radialGradient id="rwg-fire2" gradientUnits="userSpaceOnUse" cx="88" cy="62" r="64"><stop offset="0" stop-color="#fffbe0"/><stop offset=".35" stop-color="#ffd85a"/><stop offset=".72" stop-color="#ff9a24"/><stop offset="1" stop-color="#d9481a"/></radialGradient>' +
    '<linearGradient id="rwg-wp" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffc24a"/><stop offset=".45" stop-color="#ff6a1f"/><stop offset=".8" stop-color="#d0201a"/><stop offset="1" stop-color="#7a0614"/></linearGradient>' +
    '<linearGradient id="rwg-ws" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffd86a"/><stop offset=".5" stop-color="#ff8a22"/><stop offset="1" stop-color="#d9361a"/></linearGradient>' +
    '<linearGradient id="rwg-wc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff6c8"/><stop offset=".55" stop-color="#ffd04a"/><stop offset="1" stop-color="#ff9a26"/></linearGradient>' +
    '<linearGradient id="rwg-flo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff2a00" stop-opacity=".2"/><stop offset=".25" stop-color="#ff4a00"/><stop offset=".6" stop-color="#ff9500"/><stop offset="1" stop-color="#ffd84d"/></linearGradient>' +
    '<linearGradient id="rwg-fli" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd84d"/><stop offset=".55" stop-color="#fff2a8"/><stop offset="1" stop-color="#fffdf0"/></linearGradient>' +
    '<linearGradient id="rwg-branch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4434"/><stop offset="1" stop-color="#3a1a16"/></linearGradient>' +
    '<radialGradient id="rwg-pet" cx=".5" cy=".7" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#ffe1ec"/><stop offset=".85" stop-color="#ffb0cb"/><stop offset="1" stop-color="#ff8fb5"/></radialGradient>' +
    '<linearGradient id="rwg-hill1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a4a9a"/><stop offset="1" stop-color="#4a2266"/></linearGradient>' +
    '<linearGradient id="rwg-hill2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a2470"/><stop offset="1" stop-color="#34143f"/></linearGradient>' +
    '<linearGradient id="rwg-cloud" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#dde8f6"/></linearGradient>' +
    '<radialGradient id="rwg-moon" cx=".4" cy=".38" r=".7"><stop offset="0" stop-color="#fffef6"/><stop offset=".6" stop-color="#f6efd2"/><stop offset="1" stop-color="#d8cfa8"/></radialGradient>' +
    '<linearGradient id="rwg-snowm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2f6ff"/><stop offset=".18" stop-color="#b8c6e6"/><stop offset=".42" stop-color="#4a5a8a"/><stop offset=".7" stop-color="#1c2547"/><stop offset="1" stop-color="#0c1228"/></linearGradient>' +
    '<radialGradient id="rwg-lmday" cx=".42" cy=".4" r=".66"><stop offset="0" stop-color="#fffdf4"/><stop offset=".55" stop-color="#f1ecdc"/><stop offset=".85" stop-color="#d9d2bb"/><stop offset="1" stop-color="#b8af96"/></radialGradient>' +
    '<radialGradient id="rwg-lmred" cx=".42" cy=".36" r=".7"><stop offset="0" stop-color="#f08048"/><stop offset=".42" stop-color="#c4461f"/><stop offset=".76" stop-color="#8a2412"/><stop offset="1" stop-color="#45090a"/></radialGradient>' +
    '<radialGradient id="rwg-lmlimb"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset=".9" stop-color="#000" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></radialGradient>' +
    '<linearGradient id="rwg-crsh" x1="0" y1="1" x2="1" y2="0"><stop offset=".35" stop-color="#2a2616" stop-opacity="0"/><stop offset="1" stop-color="#2a2616" stop-opacity=".35"/></linearGradient>' +
    '<linearGradient id="rwg-wisp" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b9c3ec" stop-opacity="0"/><stop offset=".3" stop-color="#b9c3ec" stop-opacity=".5"/><stop offset=".7" stop-color="#b9c3ec" stop-opacity=".45"/><stop offset="1" stop-color="#b9c3ec" stop-opacity="0"/></linearGradient>' +
    '<radialGradient id="rwg-cor" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="100"><stop offset=".24" stop-color="#fff" stop-opacity=".6"/><stop offset=".32" stop-color="#f8f6ff" stop-opacity=".32"/><stop offset=".5" stop-color="#e8e4ff" stop-opacity=".1"/><stop offset=".75" stop-color="#dcd8ff" stop-opacity=".05"/><stop offset="1" stop-color="#dcd8ff" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="rwg-cori"><stop offset="0" stop-color="#fff"/><stop offset=".46" stop-color="#fff"/><stop offset=".52" stop-color="#fff" stop-opacity=".75"/><stop offset=".64" stop-color="#eef0ff" stop-opacity=".3"/><stop offset=".82" stop-color="#e4e6ff" stop-opacity=".08"/><stop offset="1" stop-color="#e4e6ff" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="rwg-egf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2a0"/><stop offset=".35" stop-color="#ffd23a"/><stop offset=".7" stop-color="#f2b012"/><stop offset="1" stop-color="#c98a08"/></linearGradient>' +
    '<linearGradient id="rwg-egl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="rwg-visor" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a5ab8"/><stop offset=".5" stop-color="#4a2a8a"/><stop offset="1" stop-color="#0c1030"/></linearGradient>' +
    '<radialGradient id="rwg-pln" cx=".38" cy=".34" r=".7"><stop offset="0" stop-color="#ffd6a0"/><stop offset=".45" stop-color="#e8925a"/><stop offset=".8" stop-color="#a84a6a"/><stop offset="1" stop-color="#4a1f4f"/></radialGradient>' +
    '<radialGradient id="rwg-plsh" cx=".3" cy=".3" r=".9"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>' +
    '<radialGradient id="rwg-aieye"><stop offset="0" stop-color="#eaffff"/><stop offset=".35" stop-color="#5af0ff"/><stop offset=".75" stop-color="#0088c8"/><stop offset="1" stop-color="#003a5a"/></radialGradient>' +
    '<linearGradient id="rwg-aw1" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#e8eefa"/><stop offset=".85" stop-color="#c4cfe6"/><stop offset="1" stop-color="#9fb0d4"/></linearGradient>' +
    '<linearGradient id="rwg-aw2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#eef2fb"/><stop offset="1" stop-color="#cdd7ec"/></linearGradient>' +
    '<linearGradient id="rwg-aw3" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#fbfcff"/><stop offset="1" stop-color="#e3e9f6"/></linearGradient>' +
    '<linearGradient id="rwg-cbank" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#f6f2ff"/><stop offset="1" stop-color="#d8d4f0"/></linearGradient>' +
    '<linearGradient id="rwg-cbase" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6e2f6"/><stop offset="1" stop-color="#cfd6f0"/></linearGradient>' +
    '<radialGradient id="rwg-void" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="100"><stop offset="0" stop-color="#ffffff" stop-opacity=".9"/><stop offset=".08" stop-color="#d8c0ff" stop-opacity=".8"/><stop offset=".35" stop-color="#8a4aff" stop-opacity=".5"/><stop offset=".7" stop-color="#4a0aa8" stop-opacity=".18"/><stop offset="1" stop-color="#2a0060" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="rwg-sclera" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#f4e8ff"/><stop offset=".7" stop-color="#c8a8e8"/><stop offset="1" stop-color="#6a3a8a"/></radialGradient>' +
    '<radialGradient id="rwg-eyeiris"><stop offset="0" stop-color="#ffe0fa"/><stop offset=".3" stop-color="#ff5ae0"/><stop offset=".7" stop-color="#8a2aff"/><stop offset="1" stop-color="#2a0060"/></radialGradient>' +
    '<linearGradient id="rwg-cbankp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#ffe6f2"/><stop offset="1" stop-color="#f4c4e0"/></linearGradient>' +
    '<radialGradient id="rwg-plush" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#f8dcbc"/><stop offset=".6" stop-color="#e8b48a"/><stop offset="1" stop-color="#c88a5a"/></radialGradient>' +
    '<linearGradient id="rwg-page" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff8e4"/><stop offset="1" stop-color="#e8d4a8"/></linearGradient>' +
    '<clipPath id="rwc-crown"><path d="' + CROWN_D + '"/><path d="' + BAND_D + '"/></clipPath>' +
    '<radialGradient id="rwg-chface" cx="50%" cy="42%" r="60%"><stop offset="0" stop-color="#33246a"/><stop offset=".55" stop-color="#170e3a"/><stop offset="1" stop-color="#07041a"/></radialGradient>' +
    '</defs></svg>';
  function gem(x, y, r, g, ry) {   // a cut stone in a gold setting, with a glint
    ry = ry || r;
    return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + (r + 1.3) + '" ry="' + (ry + 1.2) + '" fill="url(#rwg-gold2)" stroke="#5c3806" stroke-width=".6"/>' +
      '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r + '" ry="' + ry + '" fill="url(#rwg-' + g + ')"/>' +
      '<ellipse cx="' + (x - r * .35) + '" cy="' + (y - ry * .4) + '" rx="' + (r * .32) + '" ry="' + (ry * .22) + '" fill="#fff" opacity=".85"/>';
  }
  function pearl(x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="url(#rwg-pearl)" stroke="#6b5636" stroke-opacity=".5" stroke-width=".5"/>'; }
  var CROWN_SVG = '<svg viewBox="0 0 100 72"><path d="M17 52Q50 12 83 52Z" fill="url(#rwg-velvet)"/>' +
    '<path d="' + CROWN_D + '" fill="url(#rwg-gold)" stroke="#5c3806" stroke-width="1.3" stroke-linejoin="round"/>' +
    '<path d="' + CROWN_D + '" fill="url(#rwg-shade)"/>' +
    '<path d="M6.3 24L25 40L33 16.5L43 36.5L50 8.5L57 36.5L67 16.5L75 40L93.7 24" fill="none" stroke="#fff6d0" stroke-width=".9" opacity=".75"/>' +
    '<path d="M25 37L33 12M43 33L50 4M57 33L67 12M75 37" stroke="#7a4d0a" stroke-width=".6" opacity=".55"/>' +
    '<path d="' + BAND_D + '" fill="url(#rwg-gold)" stroke="#5c3806" stroke-width="1.2" stroke-linejoin="round"/>' +
    '<path d="M11 54.5Q50 46.5 89 54.5" fill="none" stroke="#fff3c4" stroke-width=".8" opacity=".85"/><path d="M11 62Q50 54 89 62" fill="none" stroke="#6b4308" stroke-width=".7" opacity=".7"/>' +
    gem(50, 56.6, 5, 'ruby', 4.2) + gem(30, 58.3, 3.2, 'sapph') + gem(70, 58.3, 3.2, 'sapph') + gem(17.5, 60.2, 2.1, 'emer') + gem(82.5, 60.2, 2.1, 'emer') +
    gem(33, 25, 1.8, 'ruby') + gem(67, 25, 1.8, 'ruby') + gem(50, 20, 2.2, 'sapph') +
    pearl(5, 20, 3.4) + pearl(33, 12, 3.4) + pearl(67, 12, 3.4) + pearl(95, 20, 3.4) + pearl(50, 4, 4) +
    '<g clip-path="url(#rwc-crown)"><rect class="shn" x="0" y="-4" width="11" height="80" fill="#fffdf2" opacity=".6"/></g></svg>';
  var CAP_SVG = '<svg viewBox="0 0 100 64"><path d="M26 30L26 47Q50 60 74 47L74 30Z" fill="url(#rwg-skull)"/>' +
    '<path d="M26 47Q50 60 74 47" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="1"/><path d="M33 33L33 49" stroke="#fff" stroke-opacity=".08" stroke-width="2"/>' +
    '<path d="M2 22L50 40L98 22L98 25.6L50 43.6L2 25.6Z" fill="#07090d"/><path d="M2 25.6L50 43.6L98 25.6" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width=".6"/>' +
    '<path d="M50 4L98 22L50 40L2 22Z" fill="url(#rwg-board)"/><path d="M50 4L98 22L74 31L26 13Z" fill="#fff" opacity=".06"/>' +
    '<path d="M50 8.6L88.5 22L50 35.4L11.5 22Z" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width=".5" stroke-dasharray="1.6 1.4"/>' +
    '<path d="M2 22L50 4L98 22" fill="none" stroke="#fff" stroke-opacity=".34" stroke-width=".8"/>' +
    '<path d="M50 22Q72 22.6 93 25" fill="none" stroke="#c9902a" stroke-width="2.1" stroke-linecap="round"/><path d="M50 21.4Q72 22 93 24.4" fill="none" stroke="#ffe7a0" stroke-width=".7" stroke-linecap="round"/>' +
    '<ellipse cx="50" cy="22" rx="3.8" ry="2.3" fill="url(#rwg-gold)" stroke="#5c3806" stroke-width=".5"/></svg>';
  var TASSEL_SVG = '<svg viewBox="0 0 20 46"><path d="M10 0L10 16.5" stroke="#c9902a" stroke-width="2" stroke-linecap="round"/><path d="M9.5 .5L9.5 16" stroke="#ffe7a0" stroke-width=".6"/>' +
    '<path d="M7.4 21.5L3.8 43.2Q10 46.4 16.2 43.2L12.6 21.5Z" fill="url(#rwg-gold)" stroke="#6b4308" stroke-width=".4"/>' +
    '<path d="M8.4 22.5L6 43.6M9.6 22.5L8.9 44.6M10.8 22.5L11.4 44.6M12 22.5L14.2 43.6" stroke="#6e460a" stroke-opacity=".55" stroke-width=".5"/>' +
    '<path d="M8.9 23L7.7 40" stroke="#fffbe6" stroke-opacity=".75" stroke-width=".6"/>' +
    '<rect x="6.4" y="15" width="7.2" height="7" rx="2" fill="url(#rwg-gold)" stroke="#5c3806" stroke-width=".5"/><path d="M6.6 18.5L13.4 18.5" stroke="#7a4d0a" stroke-width=".5"/></svg>';
  var HALO_SVG = '<svg viewBox="0 0 100 34"><ellipse cx="50" cy="17" rx="42" ry="11" fill="none" stroke="#ffd36e" stroke-opacity=".22" stroke-width="10"/>' +
    '<ellipse cx="50" cy="17" rx="42" ry="11" fill="none" stroke="#9a640c" stroke-width="5.8"/>' +
    '<ellipse cx="50" cy="17" rx="42" ry="11" fill="none" stroke="url(#rwg-halo)" stroke-width="4.3"/>' +
    '<ellipse cx="50" cy="17.6" rx="42" ry="11" fill="none" stroke="#fffdf0" stroke-width=".9" opacity=".9"/>' +
    '<ellipse class="hs" cx="50" cy="17" rx="42" ry="11" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" pathLength="100" stroke-dasharray="6 94"/></svg>';
  var STAR4 = '<i class="sp"></i>';
  function bez(p0, p1, p2, u) {   // a point on the wing bone (a quadratic curve)
    var v = 1 - u;
    return [v * v * p0[0] + 2 * v * u * p1[0] + u * u * p2[0], v * v * p0[1] + 2 * v * u * p1[1] + u * u * p2[1]];
  }
  function featherRow(n, from, to, a0, a1, l0, l1, w, fill, cls) {   // n feathers rooted along the bone from u=from to u=to, angles a0..a1, lengths l0..l1
    var s = '', i, u, q, ang, L, f;
    for (i = 0; i < n; i++) {
      f = n > 1 ? i / (n - 1) : 0; u = from + (to - from) * f; q = bez([88, 62], [64, 22], [30, 22], u);
      ang = a0 + (a1 - a0) * f; L = l0 + (l1 - l0) * f;
      s += '<g transform="translate(' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + ') rotate(' + ang.toFixed(1) + ')">' +
        '<path class="' + cls + '" fill="' + fill + '" d="M0 ' + (-w * .4).toFixed(1) + 'C' + (L * .35).toFixed(1) + ' ' + (-w).toFixed(1) + ' ' + (L * .78).toFixed(1) + ' ' + (-w * .95).toFixed(1) + ' ' + L.toFixed(1) +
        ' ' + (w * .1).toFixed(1) + 'C' + (L * .8).toFixed(1) + ' ' + (w * .8).toFixed(1) + ' ' + (L * .35).toFixed(1) + ' ' + (w * .85).toFixed(1) + ' 0 ' + (w * .4).toFixed(1) + 'Z"/>' +
        '<path class="vn" d="M' + (L * .08).toFixed(1) + ' 0Q' + (L * .5).toFixed(1) + ' ' + (-w * .12).toFixed(1) + ' ' + (L * .92).toFixed(1) + ' ' + (w * .08).toFixed(1) + '"/></g>';
    }
    return s;
  }
  // the long flight feathers (behind), then the shorter ones along the forearm, then rows of small covering feathers and the leading edge
  var WING_P = '<svg viewBox="0 0 100 100">' + featherRow(9, .58, 1, 122, 168, 36, 46, 6.6, 'url(#rwg-wp)', 'fe') + '</svg>';
  var WING_S = '<svg viewBox="0 0 100 100">' + featherRow(8, .1, .64, 96, 122, 30, 38, 7.2, 'url(#rwg-ws)', 'fe') +
    featherRow(9, .08, .9, 100, 150, 19, 23, 6.6, 'url(#rwg-wc)', 'fe f2') + featherRow(10, .04, .96, 108, 165, 11, 13, 5.6, 'url(#rwg-wc)', 'fe f3') +
    '<path class="lead" d="M88 62Q64 22 30 22"/></svg>';
  var STETHO_F = '<svg viewBox="0 0 120 120"><g fill="none" stroke-linecap="round">' +
    '<path d="M22 68C17 80 18 90 24 96M98 68C103.5 80 103.5 91 98 100" stroke="#5c0f25" stroke-width="5.6"/>' +
    '<path d="M22 68C17 80 18 90 24 96M98 68C103.5 80 103.5 91 98 100" stroke="#8e1a3d" stroke-width="4.4"/>' +
    '<path d="M21.2 69C16.6 80 17.4 89.6 23 95.4M97.2 69C102 80 102.2 90.4 97.4 99" stroke="#ff9cb8" stroke-opacity=".55" stroke-width="1.1"/>' +
    '<path d="M24 96C20 103 17.5 108 16.5 113.5M24 96C27.5 103 29.5 108 30 113.5" stroke="#6f7888" stroke-width="2.7"/>' +
    '<path d="M23.8 96.4C19.9 103 17.4 108 16.4 113M24.3 96.4C27.6 103 29.4 108 29.8 113" stroke="#f4f7fb" stroke-width="1"/>' +
    '<path d="M18.6 104.6Q23.2 102.6 27.8 104.6" stroke="#aab2bf" stroke-width="1.1"/><path d="M18.9 106.2Q23.2 104.2 27.5 106.2" stroke="#aab2bf" stroke-width=".8"/></g>' +
    '<path d="M15.5 112.5Q14 116 11.4 117.4" fill="none" stroke="#8a93a3" stroke-width="2.2" stroke-linecap="round"/><path d="M31 112.5Q32.6 116 35.2 117.4" fill="none" stroke="#8a93a3" stroke-width="2.2" stroke-linecap="round"/>' +
    '<ellipse cx="10" cy="118" rx="3.2" ry="2.4" transform="rotate(-20 10 118)" fill="#242a35"/><ellipse cx="9.2" cy="117.2" rx="1.2" ry=".6" fill="#fff" opacity=".5"/>' +
    '<ellipse cx="36.6" cy="118" rx="3.2" ry="2.4" transform="rotate(20 36.6 118)" fill="#242a35"/><ellipse cx="35.8" cy="117.2" rx="1.2" ry=".6" fill="#fff" opacity=".5"/>' +
    '<circle cx="24" cy="96" r="2.8" fill="url(#rwg-steel)" stroke="#596273" stroke-width=".5"/></svg>';
  var CHEST_SVG = '<svg viewBox="0 0 120 120"><rect x="96.4" y="99" width="3.2" height="5.5" rx="1.2" fill="url(#rwg-steel)" stroke="#596273" stroke-width=".4"/>' +
    '<circle cx="98" cy="111" r="8.6" fill="url(#rwg-steel)" stroke="#4d5565" stroke-width=".8"/><circle cx="98" cy="111" r="6.3" fill="#eef1f6" stroke="#8f98a8" stroke-width="1"/>' +
    '<circle cx="98" cy="111" r="3.2" fill="none" stroke="#7d8696" stroke-opacity=".45" stroke-width=".6"/>' +
    '<path d="M93.4 108.4A5.4 5.4 0 0 1 98.6 105.7" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/></svg>';
  function dnaHtml() {   // a DNA double helix turning beside the avatar: each rung is a pair of bases swinging round, with the bond between them
    var s = '', j;
    for (j = 0; j < 11; j++) s += '<span class="r" style="top:' + (j * 9 + 4) + '%;--d:' + (-3.6 - j * .31).toFixed(2) + 's"><b></b><i class="a"><i></i></i><i class="c"><i></i></i></span>';
    return '<span class="dna">' + s + '</span>';
  }
  function orbHtml(front) {   // two lights on tilted orbits; each is drawn behind the avatar and in front, and shows in whichever half it is in, with a short trail
    var s = '', k, j;
    for (k = 1; k <= 2; k++) for (j = 0; j < 4; j++) s += '<span class="o o' + k + (j ? ' t' + j : ' hd') + '"><span class="oy"><i class="' + (front ? 'of' : 'ob') + '"></i></span></span>';
    return '<span class="orb"><svg viewBox="-80 -30 160 60"><path class="l1" d="M64 0A64 19 0 0 ' + (front ? 1 : 0) + ' -64 0"/><path class="l2" d="M79 0A79 25 0 0 ' + (front ? 1 : 0) + ' -79 0"/></svg>' + s + '</span>';
  }
  function decoParts(d) {   // [behind the avatar, in front of it]
    if (d === 'deco_chronos') return chWatchParts();
    if (d === 'deco_crown') return ['', '<span class="cr">' + CROWN_SVG + STAR4 + '</span>'];
    if (d === 'deco_cap') return ['', '<span class="cap">' + CAP_SVG + '<span class="ts">' + TASSEL_SVG + '</span></span>'];
    if (d === 'deco_halo') return ['', '<span class="ha"><span class="hb"></span><span class="hr">' + HALO_SVG + '</span>' + STAR4 + STAR4 + STAR4 + '</span>'];
    if (d === 'deco_orbit') return [orbHtml(false), orbHtml(true)];
    if (d === 'deco_dna') return ['', dnaHtml()];
    if (d === 'deco_wings') return ['<span class="wglow"></span><span class="wg l"><span class="ws wp">' + WING_P + '</span><span class="ws wsc">' + WING_S + '</span></span>' +
      '<span class="wg r"><span class="ws wp">' + WING_P + '</span><span class="ws wsc">' + WING_S + '</span></span>', '<i class="em"></i><i class="em"></i><i class="em"></i><i class="em"></i><i class="em"></i>'];
    if (d === 'deco_stetho') return ['', '<span class="st">' + STETHO_F + '<span class="chp">' + CHEST_SVG + '</span></span>'];
    if (d === 'deco_404') return ['', '<span class="f4"><span class="s4">' + SVG404 + '</span><span class="s4 sl t1">' + SVG404 + '</span><span class="s4 sl t2">' + SVG404 + '</span><i class="pb"></i><i class="pb"></i><i class="pb"></i><i class="pb"></i><i class="pb"></i></span>'];
    if (d === 'deco_error') { var ew = errWin('ERR 0x5S', 'ERROR'); return ['', '<span class="erp"><span class="ew">' + ew + '</span><span class="ew sl s1">' + ew + '</span><span class="ew sl s2">' + ew + '</span><i class="pd"></i><i class="pd"></i><i class="pd"></i><i class="pd"></i><i class="pd"></i><i class="pd"></i></span>']; }
    if (d === 'deco_spellbook') return ['<span class="sbg"></span>', '<span class="sbk">' + BOOK_SVG + '<i class="pgf"></i><span class="srn"><i></i><i></i><i></i><i></i></span></span>'];
    if (d === 'deco_plushie') return ['', '<span class="plu">' + PLUSH_SVG + '</span>' + STAR4];
    if (d === 'deco_eye') return ['<span class="eya"></span>', '<span class="eyw"><i class="wsp w1"></i><i class="wsp w2"></i><i class="wsp w3"></i><span class="eyb">' + EYE_SVG + '</span></span>'];
    if (d === 'deco_angelwings') return ['<span class="awglow"></span><span class="wg l"><span class="ws wp">' + WING_AP + '</span><span class="ws wsc">' + WING_AS + '</span></span>' +
      '<span class="wg r"><span class="ws wp">' + WING_AP + '</span><span class="ws wsc">' + WING_AS + '</span></span>', STAR4 + STAR4 + STAR4];
    if (d === 'deco_holo') return ['', '<span class="hol"><i class="hbeam"></i><span class="hglobe">' + HOLO_SVG + '<i class="hscan"></i></span><i class="hbase"></i></span>'];
    if (d === 'deco_fangs') return ['<span class="vcol">' + COLLAR_SVG + '</span>', '<span class="vfg">' + FANGS_SVG + '<i class="vdr"></i></span>'];
    if (d === 'deco_lunardust') return [dustRing(), dustRing() + STAR4 + STAR4];
    if (d === 'deco_astronaut') return ['', '<span class="ast"><span class="tt"><svg viewBox="0 0 100 100"><path d="M38 80C60 98 2 80 22 52" fill="none" stroke="#cfd6e3" stroke-width="2.2" stroke-linecap="round"/></svg></span><span class="aa">' + ASTRO_SVG + '</span></span>' + STAR4 + STAR4];
    if (d === 'deco_glasses') return ['', '<span class="egl">' + GLASSES_SVG + '</span>'];
    if (d === 'deco_crescent') return ['<span class="lcg"></span>', '<span class="lc"><span class="hs h1">' + HSTAR + '</span><span class="hs h2">' + HSTAR + '</span>' + CRESCENT_SVG + '</span>' + STAR4 + STAR4 + STAR4];
    return ['', ''];
  }
  var FLAME = '<svg viewBox="0 0 20 32"><path d="M10 31C3.5 31 1.5 25.5 3 21C4.5 16.5 7.5 15 8 9.5C8.3 6 7 3.5 6.5 1.5C11.5 4 17.5 10 17.5 19C17.5 26 15 31 10 31Z" fill="url(#rwg-flo)"/>' +
    '<path d="M10 30.2C6.6 30.2 5.6 27.2 6.4 24.6C7.3 21.8 9.4 20.6 9.7 17.2C11.9 19 14 22 13.8 25.2C13.6 28.2 12.2 30.2 10 30.2Z" fill="url(#rwg-fli)"/></svg>';
  var DETAILED = { frame_gold: 1, frame_neon: 1, frame_crystal: 1, frame_blossom: 1, frame_galaxy: 1,
    frame_inferno: '<i class="fl"><b>' + FLAME + '</b></i><i class="fl"><b>' + FLAME + '</b></i><i class="fl"><b>' + FLAME + '</b></i><i class="fl"><b>' + FLAME + '</b></i><i class="fl"><b>' + FLAME + '</b></i>' +
      '<i class="sk"></i><i class="sk"></i><i class="sk"></i><i class="sk"></i>',
    frame_glitch: '<em class="gv"></em><i class="gr r"></i><i class="gr c"></i><s class="gs"></s><b class="gk k1"></b><b class="gk k2"></b><b class="gk k3"></b><u class="gp p1"></u><u class="gp p2"></u><u class="gp p3"></u><u class="gp p4"></u><u class="gp p5"></u>' };
  function zigArc(a0, a1, n, seed) {   // an electric arc along the ring (100 x 100 box, radius 47), jagged in and out
    var d = '', k, a, r, s = seed;
    for (k = 0; k <= n; k++) { s = (s * 9301 + 49297) % 233280; a = (a0 + (a1 - a0) * k / n) * Math.PI / 180; r = 47 + (k % 2 ? 1 : -1) * (1.1 + 2.2 * s / 233280) * (k && k < n ? 1 : 0);
      d += (k ? 'L' : 'M') + (50 + Math.cos(a) * r).toFixed(1) + ' ' + (50 + Math.sin(a) * r).toFixed(1); }
    return '<svg viewBox="0 0 100 100"><path d="' + d + '" fill="none" stroke="#ffb02a" stroke-opacity=".45" stroke-width="4" stroke-linejoin="round"/><path d="' + d + '" fill="none" stroke="#fffbe6" stroke-width="1.3" stroke-linejoin="round"/></svg>';
  }
  DETAILED.frame_overload = '<i class="og"></i><b class="oa">' + zigArc(-80, -20, 16, 3) + zigArc(60, 105, 12, 11) + zigArc(160, 230, 18, 19) + '</b><b class="oa o2">' + zigArc(10, 50, 11, 7) + zigArc(120, 150, 9, 23) + zigArc(250, 320, 16, 5) + '</b>' +
    '<u class="sp"></u><u class="sp"></u><u class="sp"></u><u class="sp"></u><u class="sp"></u>';
  function pix404() {   // "404" in a 5 x 7 pixel font
    var F = { '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'], '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'] }, s = '';
    '404'.split('').forEach(function (ch, n) { F[ch].forEach(function (row, y) { row.split('').forEach(function (b, x) { if (b === '1') s += '<rect x="' + (n * 6 + x) + '" y="' + y + '" width="1.02" height="1.02"/>'; }); }); });
    return s;
  }
  var SVG404 = (function () {
    var p = pix404();
    return '<svg viewBox="-1.6 -1.6 20.2 13.4"><rect x="-1.2" y="-1.2" width="19.4" height="12.6" rx=".9" fill="#07080d" stroke="#00f0ff" stroke-opacity=".55" stroke-width=".22"/>' +
      '<path d="M-1.2 9.2h19.4" stroke="#00f0ff" stroke-opacity=".25" stroke-width=".12"/>' +
      '<g fill="#ff2bd6" transform="translate(-.2 0)">' + p + '</g><g fill="#00f0ff" transform="translate(.2 0)">' + p + '</g><g fill="#f4f7ff">' + p + '</g>' +
      '<text x="8.5" y="10.75" text-anchor="middle" font-size="1.7" font-family="ui-monospace,Consolas,monospace" font-weight="700" fill="#8ff7ff" letter-spacing=".22">NOT FOUND</text></svg>';
  })();
  function avatarHtml(size, frame, deco) {   // the avatar; its frame (a ring on ::after, plus a layer of parts for the detailed ones); its decoration (drawn parts behind and in front)
    var r = store.rw, f = frame || RW.equipped(r, 'frame').id, d = deco || RW.equipped(r, 'deco').id, p = decoParts(d);
    return '<span class="rwav ' + f + ' ' + d + '" style="--av:' + size + 'px" aria-hidden="true">' + (p[0] ? '<span class="rwdeco rwdeco-b">' + p[0] + '</span>' : '') + avInner(r) +
      (DETAILED[f] ? '<span class="rwfr">' + (DETAILED[f] === 1 ? '<i></i><b></b><u></u>' : DETAILED[f]) + '</span>' : '') + (p[1] ? '<span class="rwdeco">' + p[1] + '</span>' : '') + '</span>';
  }
  function bhLayer(on) {   // the Black hole theme: a black hole drifting in the middle; the stars around it fall in ring by ring, it flares, then the stars come back
    var el = document.getElementById('rwbh');
    if (!on) { if (el) el.parentNode.removeChild(el); return; }
    if (el) return;
    var tmp = document.createElement('div'); tmp.innerHTML = bhHtml(Math.max(window.innerWidth || 0, 360), Math.max(window.innerHeight || 0, 640));
    document.body.insertBefore(tmp.firstChild, document.body.firstChild);
  }
  function bhHtml(W, H) {   // the black hole's markup for a screen W x H (the app, or a shop window)
    var D = Math.min(Math.sqrt(W * W + H * H) / 2 + 40, 1100),
      edges = [.12, .25, .4, .58, .78, 1], cols = ['#fff', '#fff', '#fff', '#fff', '#dbe6ff', '#cfd9ff', '#fff0d6', '#ffe2c0'], h = '', k, j, n, a, rr, sh, e0, e1;
    for (k = 0; k < 5; k++) {
      e0 = edges[k] * edges[k]; e1 = edges[k + 1] * edges[k + 1];
      n = Math.min(Math.round((e1 - e0) * D * D * Math.PI / 2400), 260); sh = [];
      for (j = 0; j < n; j++) {
        a = Math.random() * Math.PI * 2; rr = D * Math.sqrt(e0 + Math.random() * (e1 - e0));
        sh.push(Math.round(Math.cos(a) * rr) + 'px ' + Math.round(Math.sin(a) * rr) + 'px 0 ' + (Math.random() < .1 ? '1.2px' : Math.random() < .35 ? '.6px' : '0') + ' ' + cols[(Math.random() * cols.length) | 0]);
      }
      h += '<i class="bh-s s' + k + '" style="box-shadow:' + sh.join(',') + '"></i>';
    }
    return '<div id="rwbh" aria-hidden="true">' + '<div class="bh-m"><i class="bh-glow"></i>' + h + '<i class="bh-disk bk"><b></b></i><i class="bh-lens"><b></b></i><i class="bh-hole"></i><i class="bh-disk fr"><b></b></i><i class="bh-flash"></i></div>' + '</div>';
  }
  /* profile themes drawn as small scenes: still drawings (svg) plus moving layers on top (only transform and opacity move) */
  function rnd7() { rnd7.s = (rnd7.s * 9301 + 49297) % 233280; return rnd7.s / 233280; }
  function flower(x, y, r, rot) {   // a five-petal cherry blossom with stamens
    var s = '', k;
    for (k = 0; k < 5; k++) s += '<ellipse cx="' + x + '" cy="' + (y - r * .55).toFixed(1) + '" rx="' + (r * .44).toFixed(1) + '" ry="' + (r * .58).toFixed(1) + '" transform="rotate(' + (k * 72 + rot) + ' ' + x + ' ' + y + ')" fill="url(#rwg-pet)"/>';
    for (k = 0; k < 6; k++) s += '<circle cx="' + (x + Math.cos(k * 1.05 + rot) * r * .32).toFixed(1) + '" cy="' + (y + Math.sin(k * 1.05 + rot) * r * .32).toFixed(1) + '" r="' + (r * .07).toFixed(2) + '" fill="#c2185b"/>';
    return s + '<circle cx="' + x + '" cy="' + y + '" r="' + (r * .2).toFixed(1) + '" fill="#ffd27a"/>';
  }
  function bud(x, y, r, rot) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + (r * .55) + '" ry="' + r + '" transform="rotate(' + rot + ' ' + x + ' ' + y + ')" fill="#ff8fb5" stroke="#d24d7e" stroke-width=".5"/>'; }
  var BRANCH = '<svg viewBox="0 0 400 120" preserveAspectRatio="xMinYMin slice"><g fill="url(#rwg-branch)">' +
    '<path d="M-10 2C40 10 80 22 130 30C160 35 190 34 222 29L223 33C190 39 160 41 128 37C80 30 40 20-10 14Z"/>' +
    '<path d="M70 20C80 36 86 48 84 62L81.5 62C82 50 76 38 65.5 22Z"/><path d="M150 33C162 44 170 52 187 56L186 58.5C168 56 157 48 146 36Z"/>' +
    '<path d="M110 28C118 18 128 12 141 9.5L141.5 12C129 15 121 21 113.5 30Z"/></g>' +
    '<path d="M-6 6C40 13 82 24 130 31.5C160 35.6 190 34.6 220 30.4" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width=".8"/>' +
    flower(40, 14, 9, 10) + flower(84, 62, 8, 30) + flower(128, 34, 10, 4) + flower(187, 57, 7.5, 22) + flower(141, 10, 7, 40) + flower(222, 31, 8.5, 14) + flower(101, 25, 6, 50) + flower(58, 19, 5.5, 0) +
    bud(166, 44, 3.4, 30) + bud(76, 46, 3, -20) + bud(204, 33, 3, 60) + bud(118, 23, 2.6, -40) + '</svg>';
  var HILLS = '<svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMax slice"><g transform="translate(0 40) scale(1 .667)">' +
    '<path d="M0 84C40 68 80 72 120 78C160 84 190 64 240 68C290 72 320 60 360 64C380 66 392 70 400 72L400 120L0 120Z" fill="url(#rwg-hill1)"/>' +
    '<path d="M0 98C30 88 70 86 110 94C150 102 180 88 220 90C260 92 300 100 340 92C370 86 390 88 400 90L400 120L0 120Z" fill="url(#rwg-hill2)"/>' +
    '<path d="M0 108C50 100 90 104 140 110C190 116 240 104 290 106C340 108 370 112 400 106L400 120L0 120Z" fill="#250c2c"/></g></svg>';
  var BIRDS = '<svg viewBox="0 0 60 20"><path d="M2 8q4-4 8 0q4-4 8 0M24 14q3-3 6 0q3-3 6 0M44 4q3.5-3.5 7 0q3.5-3.5 7 0" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>';
  function wave(fill, foam) {
    var d = 'M0 16Q50 4 100 16T200 16T300 16T400 16';
    return '<svg viewBox="0 0 400 40" preserveAspectRatio="none"><path d="' + d + 'L400 40L0 40Z" fill="' + fill + '"/>' +
      (foam ? '<path d="' + d + '" fill="none" stroke="#fff" stroke-opacity="' + foam + '" stroke-width="1.6" vector-effect="non-scaling-stroke"/>' : '') + '</svg>';
  }
  var CLOUD = '<svg viewBox="0 0 100 40"><g fill="url(#rwg-cloud)"><ellipse cx="42" cy="29" rx="32" ry="9"/><ellipse cx="30" cy="25" rx="18" ry="10"/><ellipse cx="52" cy="19" rx="18" ry="14"/><ellipse cx="72" cy="26" rx="18" ry="10"/></g></svg>';
  var MOON = '<svg viewBox="4 4 32 32"><circle cx="20" cy="20" r="16" fill="url(#rwg-moon)"/><g fill="#cfc59e"><circle cx="14" cy="15" r="3.4" opacity=".7"/><circle cx="24.5" cy="25" r="4.6" opacity=".55"/><circle cx="26" cy="13" r="2" opacity=".7"/>' +
    '<circle cx="12" cy="26" r="1.8" opacity=".6"/><circle cx="19" cy="30.5" r="1.3" opacity=".6"/></g><circle cx="20" cy="20" r="16" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".6"/></svg>';
  function skyline() {   // a city at night; the same buildings every time
    var d = 'M0 44', win = '', x = 0, bw, h, i, j; rnd7.s = 7;
    while (x < 400) {
      bw = 14 + rnd7() * 22; h = 12 + rnd7() * 26;
      d += 'L' + x.toFixed(1) + ' ' + (44 - h).toFixed(1) + 'L' + (x + bw).toFixed(1) + ' ' + (44 - h).toFixed(1);
      for (i = 0; i < 5; i++) for (j = 0; j < 3; j++) if (rnd7() < .3 && 44 - h + 4 + i * 6 < 41) win += '<rect x="' + (x + 3 + j * (bw - 6) / 3).toFixed(1) + '" y="' + (44 - h + 4 + i * 6).toFixed(1) + '" width="2.2" height="2.6"/>';
      x += bw;
    }
    return '<svg viewBox="0 0 400 44" preserveAspectRatio="xMidYMax slice"><path fill="#070c24" d="' + d + 'L400 44Z"/><g fill="#ffd98a" opacity=".85">' + win + '</g></svg>';
  }
  function pines(y0, col, seed) {
    var d = '', x = -4, h; rnd7.s = seed;
    while (x < 404) { h = 10 + rnd7() * 14; d += 'M' + x.toFixed(1) + ' ' + y0 + 'L' + (x + 4.5).toFixed(1) + ' ' + (y0 - h).toFixed(1) + 'L' + (x + 9).toFixed(1) + ' ' + y0 + 'Z'; x += 5 + rnd7() * 5; }
    return '<path d="' + d + '" fill="' + col + '"/>';
  }
  var AURORA_LAND = '<svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMax slice">' +
    '<path d="M0 120L0 92L40 70L62 82L100 50L130 76L160 62L200 88L240 56L270 74L300 62L340 86L370 70L400 82L400 120Z" fill="url(#rwg-snowm)"/>' +
    pines(120, '#06101e', 3) + '<rect x="0" y="118" width="400" height="2" fill="#06101e"/></svg>';
  var BN_ART = {
    banner_sunset: '<span class="ray"></span><span class="sun"></span><span class="art">' + HILLS + '</span><span class="birds">' + BIRDS + '</span>',
    banner_ocean: '<span class="sun"></span><span class="cl c1">' + CLOUD + '</span><span class="cl c2">' + CLOUD + '</span><span class="glit"></span>' +
      '<span class="wv w1">' + wave('#2c8fd6', .35) + '</span><span class="wv w2">' + wave('#1667b5', .45) + '</span><span class="wv w3">' + wave('#0b4685', .55) + '</span><span class="birds">' + BIRDS + '</span>',
    banner_night: '<span class="tw"></span><span class="moon">' + MOON + '</span><span class="cl c1">' + CLOUD + '</span><span class="cl c2">' + CLOUD + '</span><span class="shoot"></span><span class="art">' + skyline() + '</span>',
    banner_aurora: '<span class="tw"></span><span class="art">' + AURORA_LAND + '</span>',
    banner_rainbow: '<span class="arc"></span><span class="shim"></span><span class="cl c1">' + CLOUD + '</span><span class="cl c2">' + CLOUD + '</span><i class="sp"></i><i class="sp"></i><i class="sp"></i>',
    banner_blossom: '<span class="bk"></span><span class="art">' + BRANCH + '</span>',
    banner_nosignal: '<span class="nz"></span><span class="tc"><i class="bars"></i><i class="mid"></i><i class="pl"></i><i class="tr"></i><b class="ns">NO SIGNAL</b></span><span class="sc"></span><span class="rl"></span>'
  };
  function bnHtml(bn) { return bn && bn !== 'banner_none' ? '<span class="rwbn" aria-hidden="true">' + (BN_ART[bn] || '<i></i><b></b>') + '</span>' : ''; }   // a profile theme's own parts
  // each effect: where its pieces start ('r' anywhere, 'm' high up for meteors, or a top %), its shortest run and the random extra (s)
  var FXK = { runes: [104, 4, 3], hearts: [104, 4.4, 3], voidp: [104, 3.2, 2.6], feathers: [-12, 4.8, 3], binary: [-30, 2.4, 2.2], bats: ['r', 3.2, 2.4], corrupt: ['r', 1.8, 2.6], epulse: ['r', 1.4, 1.6], flare: ['r', 2.2, 2], shimmer: ['r', 1.8, 2.2], npulse: ['r', 1.6, 1.8], planets: [104, 5, 3], suns: [104, 4.2, 3], moons: [104, 4.6, 3], popups: ['r', 2.6, 2.6], datarain: [-34, 2.4, 2.2], rain: [-10, .55, .45], lightning: [-10, .55, .45], snow: [-10, 3.5, 3], petals: [-12, 4.5, 3], bubbles: [104, 3.2, 2.6],
    embers: [102, 2.2, 1.8], meteors: ['m', 2.8, 2.2], sparkles: ['r', 1.6, 2.4], fireflies: ['r', 1.6, 2.4] };
  var BOLT = '<svg viewBox="0 0 40 100" preserveAspectRatio="none"><path d="M25 0L13 40L22 40L9 70L17 70L5 100L31 56L22 56L35 26L26 26L33 0Z" fill="#fffbe0"/>' +
    '<path d="M16 34L4 50L10 49L2 64" fill="none" stroke="#e8f0ff" stroke-width="1.6" stroke-linejoin="round"/><path d="M27 52L38 66L33 66L39 80" fill="none" stroke="#e8f0ff" stroke-width="1.3" stroke-linejoin="round"/>' +
    '<path d="M25 0L13 40L22 40L9 70L17 70L5 100" fill="none" stroke="#fff" stroke-width=".8"/></svg>';
  function fxHtml(id, n) {   // a profile effect: n small animated pieces in a layer over the profile (still with reduced motion)
    if (!id || id === 'fx_none') return '';
    var k = id.replace('fx_', ''), c = FXK[k] || ['r', 2, 2], s = '', i, top, sz;
    for (i = 0; i < n; i++) {
      top = c[0] === 'r' ? Math.random() * 90 : c[0] === 'm' ? Math.random() * 50 - 35 : c[0];
      sz = k === 'planets' ? 8 + Math.random() * 6 : k === 'suns' ? 8 + Math.random() * 7 : k === 'moons' ? 7 + Math.random() * 7 : k === 'bubbles' ? 5 + Math.random() * 9 : k === 'petals' ? 7 + Math.random() * 5 : k === 'embers' ? 2 + Math.random() * 3 : 0;
      s += '<i style="left:' + (k === 'meteors' ? Math.random() * 90 - 25 : Math.random() * 100).toFixed(1) + '%;top:' + top.toFixed(1) + '%;' +
        (sz ? 'width:' + sz.toFixed(1) + 'px;height:' + (k === 'petals' ? sz * .72 : sz).toFixed(1) + 'px;' : '') +
        'animation-delay:-' + (Math.random() * 5).toFixed(2) + 's;animation-duration:' + (c[1] + Math.random() * c[2]).toFixed(2) + 's"></i>';
    }
    if (k === 'rain' || k === 'lightning') for (i = 0; i < Math.ceil(n / 3); i++) s += '<s style="left:' + (Math.random() * 96 + 2).toFixed(1) + '%;animation-delay:-' + (Math.random()).toFixed(2) + 's;animation-duration:' + (.7 + Math.random() * .6).toFixed(2) + 's"></s>';
    return '<span class="rwfx fx-' + k + '" aria-hidden="true">' + s + (k === 'lightning' ? '<b class="bolt">' + BOLT + '</b>' : '') + (k === 'shimmer' ? '<b class="sweep"></b>' : '') + '</span>';
  }
  /* ---------- the glitch family of app themes: Glitch, Error, Overload and Overdrive ----------
     Each one has a layer of moving parts behind the app (#rwtl, rebuilt when the theme changes); only transform and opacity
     move. Overdrive has its own story, like the Black hole: a reactor core charges up segment by segment, boosts (the grid
     speeds up, speed lines, the screen tears), bursts into OVERDRIVE with a flash and a shockwave, cools down and charges
     again (16 s). */
  function tlR(a, b) { return a + Math.random() * (b - a); }
  var MONO = 'ui-monospace,Consolas,monospace';
  function errWin(code, title) {   // a small system error window (the Error theme's windows and the Error popup decoration)
    return '<svg viewBox="0 0 160 86"><rect x=".6" y=".6" width="158.8" height="84.8" rx="5" fill="url(#rwg-errwin)" stroke="#ff4a5a" stroke-opacity=".8" stroke-width="1.2"/>' +
      '<path d="M.6 5.6a5 5 0 0 1 5-5h148.8a5 5 0 0 1 5 5v12.4H.6Z" style="fill:url(#rwg-errbar)"/><path d="M6 3h118" stroke="#fff" stroke-opacity=".38" stroke-width=".8"/>' +
      '<text x="9" y="13.2" font-size="8.4" font-family="' + MONO + '" font-weight="700" fill="#fff" letter-spacing=".6">' + (title || 'SYSTEM ERROR') + '</text>' +
      '<rect x="140.5" y="3.6" width="13" height="10.4" rx="2" fill="#3a0a12" stroke="#ffb3bb" stroke-width=".7"/><path d="M143.8 5.9l6.4 5.8m0-5.8l-6.4 5.8" stroke="#ffe3e6" stroke-width="1.2" stroke-linecap="round"/>' +
      '<path d="M23 26.5l13.5 23.5H9.5Z" style="fill:url(#rwg-errtri)" stroke="#8a5200" stroke-width="1.1" stroke-linejoin="round"/><path d="M23 33.5v8.6" stroke="#2a1600" stroke-width="2.6" stroke-linecap="round"/><circle cx="23" cy="46.2" r="1.5" fill="#2a1600"/>' +
      '<text x="46" y="33.5" font-size="7.6" font-family="' + MONO + '" font-weight="700" fill="#ffd6da">' + code + '</text>' +
      '<rect x="46" y="39.5" width="98" height="3" rx="1.5" fill="#ff4a5a" opacity=".4"/><rect x="46" y="45.5" width="72" height="3" rx="1.5" fill="#ff4a5a" opacity=".28"/><rect x="46" y="51.5" width="84" height="3" rx="1.5" fill="#ff4a5a" opacity=".2"/>' +
      '<rect x="10" y="64" width="80" height="6" rx="3" fill="#2a0a10" stroke="#ff4a5a" stroke-opacity=".55" stroke-width=".6"/><rect x="11" y="65" width="47" height="4" rx="2" fill="url(#rwg-errbar)"/>' +
      '<rect x="104" y="61" width="46" height="15" rx="3.4" fill="#2a0a10" stroke="#ff8a95" stroke-width=".9"/><text x="127" y="71.4" text-anchor="middle" font-size="7.8" font-family="' + MONO + '" font-weight="700" fill="#ffe3e6">OK</text></svg>';
  }
  var ARC_SVG = '<svg viewBox="0 0 120 40" preserveAspectRatio="none"><path d="M2 20L16 12L24 26L38 8L48 28L60 14L70 30L84 10L94 24L106 16L118 20" fill="none" stroke="#ffb02a" stroke-opacity=".35" stroke-width="5" stroke-linejoin="round"/>' +
    '<path d="M2 20L16 12L24 26L38 8L48 28L60 14L70 30L84 10L94 24L106 16L118 20" fill="none" stroke="#fffbe6" stroke-width="1.4" stroke-linejoin="round"/><path d="M38 8L33 1M70 30L76 39M94 24L101 33M16 12L11 5" fill="none" stroke="#fff3b0" stroke-width=".9"/></svg>';
  function odCore() {   // Overdrive's reactor core: a ring of ticks, 16 power segments, a dashed ring, two hexagons and a glowing heart
    var t = '', s = '', k, a, a0, a1, r, r0 = 69, r1 = 79, P = function (v) { return v.toFixed(2); };
    for (k = 0; k < 72; k++) { a = k * 5 * Math.PI / 180; r = k % 6 ? 92 : 86; t += 'M' + P(Math.cos(a) * r) + ' ' + P(Math.sin(a) * r) + 'L' + P(Math.cos(a) * 97) + ' ' + P(Math.sin(a) * 97); }
    for (k = 0; k < 16; k++) {
      a0 = (-90 + k * 22.5 + 1.8) * Math.PI / 180; a1 = (-90 + (k + 1) * 22.5 - 1.8) * Math.PI / 180;
      s += '<path class="s' + k + '" d="M' + P(Math.cos(a0) * r1) + ' ' + P(Math.sin(a0) * r1) + 'A' + r1 + ' ' + r1 + ' 0 0 1 ' + P(Math.cos(a1) * r1) + ' ' + P(Math.sin(a1) * r1) +
        'L' + P(Math.cos(a1) * r0) + ' ' + P(Math.sin(a1) * r0) + 'A' + r0 + ' ' + r0 + ' 0 0 0 ' + P(Math.cos(a0) * r0) + ' ' + P(Math.sin(a0) * r0) + 'Z"/>';
    }
    function hex(rr) { var p = '', j; for (j = 0; j < 6; j++) { a = (j * 60 - 90) * Math.PI / 180; p += (j ? 'L' : 'M') + P(Math.cos(a) * rr) + ' ' + P(Math.sin(a) * rr); } return p + 'Z'; }
    var it = '', zz = '', j2, b0, b1, rr2;
    for (k = 0; k < 36; k++) { a = k * 10 * Math.PI / 180; it += 'M' + P(Math.cos(a) * 47) + ' ' + P(Math.sin(a) * 47) + 'L' + P(Math.cos(a) * (k % 3 ? 50 : 53)) + ' ' + P(Math.sin(a) * (k % 3 ? 50 : 53)); }
    for (k = 0; k < 6; k++) {   // a jagged arc from each corner of the hexagon out to the power ring
      b0 = (k * 60 - 90) * Math.PI / 180; var zd = 'M' + P(Math.cos(b0) * 42) + ' ' + P(Math.sin(b0) * 42);
      for (j2 = 1; j2 <= 5; j2++) { rr2 = 42 + j2 * 5.4; b1 = b0 + (j2 % 2 ? 1 : -1) * (.06 + .05 * ((k * 7 + j2 * 3) % 5) / 5); zd += 'L' + P(Math.cos(b1) * rr2) + ' ' + P(Math.sin(b1) * rr2); }
      zz += '<g><path class="w" d="' + zd + '"/><path d="' + zd + '"/></g>';
    }
    return '<svg viewBox="-100 -100 200 200"><g class="o1"><path d="' + t + '" stroke="#22e5ff" stroke-width="1.1" stroke-opacity=".65"/><circle r="99" fill="none" stroke="#22e5ff" stroke-opacity=".25" stroke-width=".6"/></g>' +
      '<g class="o3"><circle r="89.5" fill="none" stroke="#8a5cff" stroke-width="2.2" stroke-dasharray="26 9 4 9" opacity=".7"/></g>' +
      '<g class="rgb"><circle class="rc" r="84" fill="none" stroke="#22e5ff" stroke-width="2.4"/><circle class="rm" r="84" fill="none" stroke="#ff2e88" stroke-width="2.4"/></g>' +
      '<circle r="84" fill="none" stroke="url(#rwg-odring)" stroke-width=".9" opacity=".75"/><g class="segs">' + s + '</g>' +
      '<g class="o2"><circle r="61" fill="none" stroke="#ff2e88" stroke-width="2" stroke-dasharray="3 7" opacity=".85"/><circle cx="61" r="2.6" fill="#ffc2de"/><circle cx="-30.5" cy="52.83" r="2.2" fill="#ffc2de"/><circle cx="-30.5" cy="-52.83" r="1.8" fill="#ffc2de"/></g>' +
      '<g class="o4"><path d="' + it + '" stroke="#22e5ff" stroke-width=".8" stroke-opacity=".6"/></g><g class="zz">' + zz + '</g>' +
      '<g class="hx"><path d="' + hex(42) + '" fill="rgba(34,229,255,.07)" stroke="#22e5ff" stroke-width="1.4"/><path d="' + hex(30) + '" fill="none" stroke="#8a5cff" stroke-width="1.1"/>' +
      '<path d="M0-42V-30M36.37-21L25.98-15M36.37 21L25.98 15M0 42V30M-36.37 21L-25.98 15M-36.37-21L-25.98-15" stroke="#22e5ff" stroke-width=".9" opacity=".75"/></g>' +
      '<circle class="hc" r="22" fill="url(#rwg-odcore)"/><circle r="8.5" fill="#fff" opacity=".92"/></svg>';
  }
  var TLAYER = {
    glitch: function () {   // scanlines crawling down, an old-TV roll bar, screen tears in cyan and magenta, and blinking pixel blocks
      var h = '<i class="gl-scan"></i><i class="gl-roll"></i>', k;
      for (k = 0; k < 7; k++) h += '<i class="gl-tear" style="top:' + tlR(4, 92).toFixed(1) + '%;height:' + Math.round(tlR(3, 20)) + 'px;animation-duration:' + tlR(5, 11).toFixed(2) + 's;animation-delay:-' + tlR(0, 10).toFixed(2) + 's"><b></b><u></u></i>';
      for (k = 0; k < 16; k++) h += '<i class="gl-px c' + (k % 3) + '" style="left:' + tlR(2, 96).toFixed(1) + '%;top:' + tlR(3, 95).toFixed(1) + '%;width:' + Math.round(tlR(4, 18)) + 'px;height:' + Math.round(tlR(3, 10)) + 'px;animation-duration:' + tlR(2.4, 6).toFixed(2) + 's;animation-delay:-' + tlR(0, 6).toFixed(2) + 's"></i>';
      return h;
    },
    error: function () {   // a faint warning sign, error windows drifting and blinking, an error log scrolling up, a red scan line and a critical flash now and then
      var codes = ['ERR 0x0000005S', 'FATAL: CORE_DUMP', 'SEGMENTATION FAULT', 'STACK OVERFLOW', 'E_ACCESSDENIED', 'KERNEL PANIC 0x1F', 'MEMORY LEAK 0xDEAD', 'SIGNAL LOST'], h = '<i class="er-grid"></i><i class="er-sign"></i>', k, log = '';
      for (k = 0; k < 4; k++) h += '<i class="er-win w' + k + '">' + errWin(codes[k * 2]) + '</i>';
      for (k = 0; k < 26; k++) log += '<span>[' + (2041 + k * 37) + '] ' + codes[(k * 3) % codes.length] + '</span>';
      return h + '<i class="er-log"><b>' + log + '</b><b>' + log + '</b></i><i class="er-scan"></i><i class="er-flash"></i>';
    },
    overload: function () {   // a bank of LED meters slamming into the red, electric arcs, sparks flying up and the heat rising
      var h = '<i class="ol-heat"></i><i class="ol-trace"></i><div class="ol-bars">', k;
      for (k = 0; k < 30; k++) h += '<i><b style="--lo:' + tlR(.2, .55).toFixed(2) + ';animation-duration:' + tlR(.45, 1.1).toFixed(2) + 's;animation-delay:-' + tlR(0, 1.1).toFixed(2) + 's"></b></i>';
      h += '</div>';
      for (k = 0; k < 3; k++) h += '<i class="ol-arc a' + k + '">' + ARC_SVG + '</i>';
      for (k = 0; k < 18; k++) h += '<i class="ol-sp" style="left:' + tlR(2, 98).toFixed(1) + '%;--x:' + Math.round(tlR(-60, 60)) + 'px;animation-duration:' + tlR(1.6, 3.4).toFixed(2) + 's;animation-delay:-' + tlR(0, 3.4).toFixed(2) + 's"></i>';
      return h + '<i class="ol-warn"></i>';
    },
    overdrive: function () {   // the story: charge, boost, OVERDRIVE, cool down (16 s, all on one clock)
      var h = '<div class="od-floor"><i class="od-grid g1"></i><i class="od-grid g2"></i></div><i class="od-tint"></i><div class="od-speed">', k;
      for (k = 0; k < 40; k++) h += '<i style="--a:' + tlR(0, 360).toFixed(1) + 'deg;--l:' + tlR(8, 24).toFixed(1) + 'vmax;animation-duration:' + tlR(.45, .9).toFixed(2) + 's;animation-delay:-' + tlR(0, .9).toFixed(2) + 's"></i>';
      h += '</div><div class="od-in">';
      for (k = 0; k < 18; k++) h += '<i style="--a:' + tlR(0, 360).toFixed(1) + 'deg;--r:' + tlR(22, 46).toFixed(1) + 'vmin;animation-duration:' + tlR(1.4, 2.4).toFixed(2) + 's;animation-delay:-' + tlR(0, 2.4).toFixed(2) + 's"></i>';
      h += '</div><div class="od-core"><i class="od-glow"></i>' + odCore() + '</div><div class="od-burst">';
      for (k = 0; k < 28; k++) h += '<i style="--a:' + (k * 360 / 28 + tlR(-5, 5)).toFixed(1) + 'deg;--d:' + tlR(30, 62).toFixed(1) + 'vmax"></i>';
      h += '</div><i class="od-ring r1"></i><i class="od-ring r2"></i><i class="od-ring r3"></i><i class="od-shock"></i><i class="od-flash"></i>' +
        '<div class="od-hud l"><span class="hl">CORE OUTPUT</span><b class="bar"><i></i><u></u></b><span class="hs">PWR</span></div>' +
        '<div class="od-hud r"><span class="hl">CORE TEMP</span><b class="bar"><i></i><u></u></b><span class="hs">TMP</span></div>' +
        '<div class="od-tape t"><b>' + new Array(9).join('⚠ OVERDRIVE&nbsp;&nbsp;') + '</b></div><div class="od-tape b"><b>' + new Array(9).join('⚠ OVERDRIVE&nbsp;&nbsp;') + '</b></div>' +
        '<div class="od-pct">' + ['0', '6', '12', '19', '25', '31', '38', '44', '50', '56', '62', '69', '75', '81', '88', '94', '100', '120', '140', '80', '40', '0'].map(function (v, i) { return '<span class="p' + i + '">' + v + '%</span>'; }).join('') + '</div><div class="od-tears">';
      for (k = 0; k < 7; k++) h += '<i style="top:' + tlR(5, 92).toFixed(1) + '%;height:' + Math.round(tlR(4, 26)) + 'px;animation-duration:' + tlR(.6, 1.4).toFixed(2) + 's;animation-delay:-' + tlR(0, 1.4).toFixed(2) + 's"></i>';
      return h + '</div><div class="od-label"><span class="l0">CHARGING CORE</span><span class="l1">BOOSTING…</span><span class="l2" data-t="OVERDRIVE">OVERDRIVE</span><span class="l3">COOLING DOWN</span></div>';
    }
  };
  BN_ART.banner_crash = (function () {   // the System crash profile theme: five error windows cascading in, a beacon, a hazard stripe, scanlines
    var w = '', k, codes = ['ERR 0x0000005S', 'FATAL: CORE_DUMP', 'STACK OVERFLOW', 'KERNEL PANIC 0x1F', 'SIGNAL LOST'];
    for (k = 0; k < 5; k++) w += '<span class="cw w' + k + '">' + errWin(codes[k]) + '</span>';
    return '<span class="gr"></span><span class="bc"></span>' + w + '<span class="hz"></span><span class="sc"></span>';
  })();
  DETAILED.frame_warning = '<i class="wr"></i><b class="wb"><i></i><i></i></b><u class="wt t1"></u><u class="wt t2"></u><u class="wt t3"></u>';
  /* ---------- the Lunar eclipse set: one drawn full moon (and a blood-red copy of it); Earth's shadow is a round window
     that slides across the moon showing the red copy, with a soft penumbra over its edge (only transform and opacity move) ---------- */
  function blobD(cx, cy, rx, ry, n) {   // a soft irregular patch (a lunar sea) as one smooth closed path (uses rnd7)
    var p = [], k, a, f, d, P = function (v) { return v.toFixed(1); }, mid = function (u, v) { return P((u[0] + v[0]) / 2) + ' ' + P((u[1] + v[1]) / 2); };
    for (k = 0; k < n; k++) { a = k / n * Math.PI * 2; f = .78 + rnd7() * .34; p.push([cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f]); }
    d = 'M' + mid(p[n - 1], p[0]);
    for (k = 0; k < n; k++) d += 'Q' + P(p[k][0]) + ' ' + P(p[k][1]) + ' ' + mid(p[k], p[(k + 1) % n]);
    return d + 'Z';
  }
  function moonSvg(red) {   // the full moon: a limb-darkened disc, the dark seas, small craters, Tycho's rays and the bright young craters
    var C = red ? { sea: '#4a0e08', sea2: '#300704', cs: '#2a0603', cl: '#ff8a52', ray: '#ffb48a', br: '#ffc8a0', ro: '.09', g: 'lmred' } :
      { sea: '#8f8a78', sea2: '#77725f', cs: '#6f6a58', cl: '#fffdf2', ray: '#ffffff', br: '#ffffff', ro: '.14', g: 'lmday' };
    var seas = [[-52, 8, 28, 44], [-40, -26, 22, 20], [-25, -38, 26, 23], [-2, -64, 40, 7], [-34, -61, 20, 6], [18, -34, 16, 15], [31, -6, 21, 16], [65, -26, 11, 9.5],
      [52, 14, 13, 17], [33, 22, 8, 8], [1, -17, 8, 6], [-14, 31, 18, 13], [-46, 31, 9, 9], [-28, 6, 10, 8]], s = '', cr = '', rays = '', k, x, y, r, a, t;
    rnd7.s = 41;
    seas.forEach(function (m) { s += '<path style="fill:' + C.sea + '" opacity=".55" d="' + blobD(m[0], m[1], m[2], m[3], 9) + '"/>'; });
    [[-25, -38, 15, 13], [18, -34, 9, 8], [65, -26, 6, 5], [31, -8, 11, 8], [-56, 14, 14, 22]].forEach(function (m) { s += '<path style="fill:' + C.sea2 + '" opacity=".35" d="' + blobD(m[0], m[1], m[2], m[3], 8) + '"/>'; });
    for (k = 0; k < 46; k++) {   // small craters: a dark bowl with a lit floor
      a = rnd7() * Math.PI * 2; t = Math.sqrt(rnd7()) * 88; x = Math.cos(a) * t; y = Math.sin(a) * t; r = 1 + rnd7() * 2.6;
      cr += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="' + C.cs + '" opacity=".3"/><circle cx="' + (x + r * .2).toFixed(1) + '" cy="' + (y + r * .2).toFixed(1) + '" r="' + (r * .66).toFixed(1) + '" fill="' + C.cl + '" opacity=".22"/>';
    }
    function rayset(cx, cy, n, l0, l1) { for (var j = 0, L; j < n; j++) { a = rnd7() * Math.PI * 2; L = l0 + rnd7() * (l1 - l0); rays += 'M' + cx + ' ' + cy + 'L' + (cx + Math.cos(a) * L).toFixed(1) + ' ' + (cy + Math.sin(a) * L).toFixed(1); } }
    rayset(-8, 60, 16, 26, 80); rayset(-26, -2, 9, 9, 22); rayset(-48, -4, 7, 7, 13);
    function bright(cx, cy, rr) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + (rr * 2.4) + '" fill="' + C.br + '" opacity=".14"/><circle cx="' + cx + '" cy="' + cy + '" r="' + rr + '" fill="' + C.br + '" opacity=".85"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (rr * .45) + '" fill="' + C.cs + '" opacity=".35"/>'; }
    return '<svg viewBox="-100 -100 200 200"><circle r="100" fill="url(#rwg-' + C.g + ')"/>' + s +
      '<path d="' + rays + '" style="fill:none" stroke="' + C.ray + '" stroke-opacity="' + C.ro + '" stroke-width="1.3" stroke-linecap="round"/>' + cr +
      bright(-8, 60, 3.6) + bright(-26, -2, 3.8) + bright(-48, -4, 2.4) + bright(-60, -24, 2.2) + '<circle cx="-12" cy="-62" r="4" fill="' + C.sea2 + '" opacity=".6"/>' +
      '<circle r="100" fill="url(#rwg-lmlimb)"/></svg>';
  }
  var MOON_DAY = moonSvg(0), MOON_RED = moonSvg(1);
  function eclMoon() {   // a glow behind (white, then red), the moon, Earth's shadow over it (a window onto the red moon, dark until totality) and the penumbra
    return '<span class="ecl"><i class="eg w"></i><i class="eg r"></i><i class="ed"><i class="dd">' + MOON_DAY + '</i><i class="du"><b>' + MOON_RED + '</b><u></u></i><i class="dp"></i></i></span>';
  }
  var WISP = '<svg viewBox="0 0 200 30" preserveAspectRatio="none"><g fill="url(#rwg-wisp)"><ellipse cx="100" cy="16" rx="98" ry="4.5"/><ellipse cx="72" cy="12.5" rx="52" ry="5"/><ellipse cx="128" cy="14" rx="46" ry="4.2"/>' +
    '<ellipse cx="96" cy="19.5" rx="70" ry="3.2"/><ellipse cx="150" cy="18" rx="34" ry="2.6"/></g></svg>';
  var LUNAR_LAND = '<svg viewBox="0 0 400 60" preserveAspectRatio="xMidYMax slice">' +
    '<path d="M0 60L0 30C30 22 54 26 80 20C108 14 130 24 160 22C196 19 214 8 250 12C282 15 300 26 330 22C358 18 380 24 400 20L400 60Z" fill="#141a38"/>' +
    '<path d="M0 30C30 22 54 26 80 20C108 14 130 24 160 22C196 19 214 8 250 12C282 15 300 26 330 22C358 18 380 24 400 20" fill="none" stroke="#a9b4ec" stroke-opacity=".2" stroke-width=".7"/>' +
    '<path d="M0 60L0 42C40 36 70 40 110 36C150 32 180 40 220 38C260 36 300 42 340 38C370 35 390 38 400 37L400 60Z" fill="#0b0f24"/>' +
    pines(60, '#05070f', 13) + '<rect y="57" width="400" height="3" fill="#05070f"/></svg>';
  TLAYER.lunar = function () {   // the story (20 s, all on one clock): full moon; Earth's shadow slides across; totality turns it blood red, the sky darkens and the faint stars come out; the moon comes back
    return '<i class="lu-sky"></i><i class="lu-tint"></i>' +
      '<div class="lu-sw"><i class="lu-st" style="box-shadow:' + starField(90, ['#fff', '#e8edff', '#fff4e2']) + '"></i></div>' +
      '<div class="lu-sw w2"><i class="lu-st s2" style="box-shadow:' + starField(110, ['#fff', '#dfe6ff']) + '"></i></div>' +
      '<div class="lu-sw w3"><i class="lu-st s3" style="box-shadow:' + starField(170, ['#fff', '#ffe0d0', '#d6deff']) + '"></i></div>' +
      '<div class="lu-m">' + eclMoon() + '</div><div class="lu-cw"><i class="lu-cl c1">' + WISP + '</i><i class="lu-cl c2">' + WISP + '</i></div><i class="lu-shoot"></i>' +
      '<div class="lu-land">' + LUNAR_LAND + '</div><div class="lu-lake"><i class="lu-refl"><b></b><u></u></i></div>';
  };
  BN_ART.banner_lunar = '<span class="tw"></span><span class="rt"></span><span class="mn">' + eclMoon() + '</span><span class="ws">' + WISP + '</span><span class="art">' + LUNAR_LAND + '</span>';
  DETAILED.frame_bloodmoon = '<em class="lg"></em><i class="lr"></i><s class="lo"></s><b class="lb"><i></i></b><u class="ls s1"></u><u class="ls s2"></u><u class="ls s3"></u>';
  function star5(cx, cy, R, r) { var p = '', k, a, q; for (k = 0; k < 10; k++) { a = -Math.PI / 2 + k * Math.PI / 5; q = k % 2 ? r : R; p += (k ? 'L' : 'M') + (cx + Math.cos(a) * q).toFixed(2) + ' ' + (cy + Math.sin(a) * q).toFixed(2); } return p + 'Z'; }
  var CRESCENT_D = 'M46.82 6.11A44 44 0 1 0 90.48 67.27A38 38 0 1 1 46.82 6.11Z';
  var CRESCENT_SVG = (function () {   // a crescent (the moon's disc minus a bigger circle) with two seas, craters, a lit outer edge, and a blood-red copy that fades in now and then
    var cr = [[18, 44, 4], [16, 58, 3], [30, 74, 3.4], [24, 28, 2.2], [40, 84, 2], [12, 48, 1.6]], day = '', red = '';
    rnd7.s = 5;
    var s1 = blobD(20, 50, 6, 11, 8), s2 = blobD(30, 76, 6, 5, 7);
    cr.forEach(function (c) {
      day += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="#77725f" opacity=".45"/><circle cx="' + (c[0] + c[2] * .2) + '" cy="' + (c[1] + c[2] * .2) + '" r="' + (c[2] * .62) + '" fill="#fffdf2" opacity=".32"/>';
      red += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="#3a0905" opacity=".45"/><circle cx="' + (c[0] + c[2] * .2) + '" cy="' + (c[1] + c[2] * .2) + '" r="' + (c[2] * .62) + '" fill="#ff9a62" opacity=".3"/>';
    });
    return '<svg viewBox="0 0 100 100"><path d="' + CRESCENT_D + '" fill="url(#rwg-lmday)"/><path d="' + s1 + '" fill="#8f8a78" opacity=".5"/><path d="' + s2 + '" fill="#8f8a78" opacity=".45"/>' + day +
      '<path d="' + CRESCENT_D + '" fill="url(#rwg-crsh)"/><path d="M90.48 67.27A38 38 0 1 1 46.82 6.11" fill="none" stroke="#6f6a58" stroke-opacity=".45" stroke-width="1.2"/>' +
      '<g class="rd"><path d="' + CRESCENT_D + '" fill="url(#rwg-lmred)"/><path d="' + s1 + '" fill="#5a120b" opacity=".5"/><path d="' + s2 + '" fill="#5a120b" opacity=".45"/>' + red +
      '<path d="' + CRESCENT_D + '" fill="url(#rwg-crsh)"/></g><path d="M34.95 8.65A44 44 0 0 0 8.65 65.05" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.1" stroke-linecap="round"/></svg>';
  })();
  var HSTAR = '<svg viewBox="0 0 20 56"><path d="M10 0V41" stroke="#e4ddc6" stroke-width=".7" stroke-opacity=".85"/><path d="' + star5(10, 47.5, 7.5, 3.2) + '" fill="url(#rwg-gold)" stroke="#8a5c10" stroke-width=".5" stroke-linejoin="round"/>' +
    '<path d="' + star5(10, 47.5, 3.4, 1.4) + '" fill="#fffbe6" opacity=".8"/></svg>';
  /* ---------- the Solar eclipse set: the sun is a bright disc (its texture slowly turning) and the moon a black disc that crosses it
     inside the sun's own round window, so it only shows where it covers the sun. At totality: the white corona, pink prominences
     and the chromosphere; Baily's beads and the diamond ring at second and third contact (only transform and opacity move) ---------- */
  function coronaSvg(rot, k, R, core) {   // the corona: tapered streamers fading outward from radius R (the sun is 25 in this 200 box), polar plumes, an inner glow
    var s = '', pl = '', P = function (v) { return v.toFixed(1); }, a, L, w, m, j;
    [[8, 88, 16], [40, 56, 12], [72, 42, 10], [112, 66, 14], [150, 82, 18], [188, 92, 16], [216, 58, 12], [252, 44, 9], [290, 46, 9], [324, 68, 14], [352, 60, 11], [130, 50, 9], [200, 66, 10], [26, 62, 10], [96, 48, 8], [236, 52, 8], [306, 50, 8]].forEach(function (q) {
      a = (q[0] + rot) * Math.PI / 180; L = R + (q[1] - 24) * k; w = q[2] * Math.PI / 180; m = R + (L - R) * .5;
      s += '<path style="fill:url(#rwg-cor)" d="M' + P(Math.cos(a - w) * R) + ' ' + P(Math.sin(a - w) * R) + 'Q' + P(Math.cos(a - w * .4) * m) + ' ' + P(Math.sin(a - w * .4) * m) + ' ' + P(Math.cos(a) * L) + ' ' + P(Math.sin(a) * L) +
        'Q' + P(Math.cos(a + w * .4) * m) + ' ' + P(Math.sin(a + w * .4) * m) + ' ' + P(Math.cos(a + w) * R) + ' ' + P(Math.sin(a + w) * R) + 'Z"/>';
    });
    for (j = 0; j < 9; j++) {   // thin plumes over the poles, fanning out
      a = (254 + j * 4 + rot) * Math.PI / 180; L = R + (8 + (j % 3) * 4) * k * 1.4;
      pl += 'M' + P(Math.cos(a) * (R + 1)) + ' ' + P(Math.sin(a) * (R + 1)) + 'L' + P(Math.cos(a) * L) + ' ' + P(Math.sin(a) * L);
      a += Math.PI; pl += 'M' + P(Math.cos(a) * (R + 1)) + ' ' + P(Math.sin(a) * (R + 1)) + 'L' + P(Math.cos(a) * L) + ' ' + P(Math.sin(a) * L);
    }
    return '<svg viewBox="-100 -100 200 200">' + (core ? '<circle r="52" fill="url(#rwg-cori)"/>' : '') + s + '<path d="' + pl + '" style="fill:none" stroke="#fff" stroke-opacity=".16" stroke-width=".5" stroke-linecap="round"/></svg>';
  }
  var PROM_SVG = (function () {   // prominences: pink flames and a loop standing on the sun's edge, seen round the moon at totality
    var s = '', P = function (v) { return v.toFixed(2); }, pt = function (r, a) { return P(Math.cos(a) * r) + ' ' + P(Math.sin(a) * r); };
    [[28, 3.4, 1], [146, 2.6, -1], [208, 4, 1], [316, 2.4, -1], [84, 2, 1]].forEach(function (q) {
      var a = q[0] * Math.PI / 180, h = q[1], c = q[2] * .05;
      s += '<path style="fill:#ff3d6a" opacity=".92" d="M' + pt(24.6, a - .1) + 'Q' + pt(25.2 + h, a - .13 + c) + ' ' + pt(25.4 + h, a + c * 1.6) + 'Q' + pt(25 + h * .7, a + .15 + c) + ' ' + pt(24.6, a + .1) + 'Z"/>' +
        '<path style="fill:#ff7a98" opacity=".8" d="M' + pt(24.8, a - .045) + 'Q' + pt(25 + h * .6, a - .05 + c) + ' ' + pt(25.1 + h * .7, a + c * 1.4) + 'Q' + pt(24.9 + h * .4, a + .07 + c) + ' ' + pt(24.8, a + .045) + 'Z"/>';
    });
    return '<svg viewBox="-100 -100 200 200">' + s + '</svg>';
  })();
  var SUN_TEX = (function () {   // the sun's surface: faint granules and two sunspot groups (dark umbra in a lighter penumbra)
    var s = '', k, a, t; rnd7.s = 19;
    for (k = 0; k < 140; k++) { a = rnd7() * Math.PI * 2; t = Math.sqrt(rnd7()) * 96; s += '<circle cx="' + (Math.cos(a) * t).toFixed(1) + '" cy="' + (Math.sin(a) * t).toFixed(1) + '" r="' + (1.5 + rnd7() * 3).toFixed(1) + '" fill="' + (k % 2 ? '#fff6d0' : '#e8901a') + '" opacity=".14"/>'; }
    s += '<circle cx="-34" cy="18" r="7" fill="#b8560c" opacity=".35"/><circle cx="-34" cy="18" r="3.6" fill="#5a2204" opacity=".75"/><circle cx="-26" cy="22" r="3.2" fill="#b8560c" opacity=".35"/><circle cx="-26" cy="22" r="1.6" fill="#5a2204" opacity=".7"/>' +
      '<circle cx="30" cy="-28" r="5" fill="#b8560c" opacity=".3"/><circle cx="30" cy="-28" r="2.4" fill="#5a2204" opacity=".7"/>';
    return '<svg viewBox="-100 -100 200 200">' + s + '</svg>';
  })();
  var COR1 = coronaSvg(0, 1, 24, 1);
  function solEcl() {   // glow and rays, the corona (two layers), prominences, the sun with the moon crossing it, the chromosphere, Baily's beads, the two diamond rings
    var b = '', k;
    for (k = 1; k <= 8; k++) b += '<i class="sb b' + k + '"></i>';
    return '<span class="sol"><i class="sg"></i><i class="sr"></i><i class="sc c1">' + COR1 + '</i><i class="sc c2"></i><i class="sc c3"></i><i class="spm">' + PROM_SVG + '</i>' +
      '<i class="ss"><b>' + SUN_TEX + '</b><u></u></i><i class="sch"></i>' + b + '<i class="sd d1"></i><i class="sd d2"></i></span>';
  }
  function ridgeD(lo, hi, step, seed) {   // a mountain ridge: sharp peaks and valleys at random heights between lo and hi, with rocky slopes
    var p = [], x = -10, up = true, d = 'M-10 60', k, a, b, P = function (v) { return v.toFixed(1); }; rnd7.s = seed;
    while (x <= 420) { p.push([x, up ? lo + (hi - lo) * rnd7() * .5 : lo + (hi - lo) * (.55 + rnd7() * .45)]); x += step * (.6 + rnd7() * .8); up = !up; }
    for (k = 0; k < p.length; k++) {
      if (k) { a = p[k - 1]; b = p[k]; d += 'L' + P(a[0] + (b[0] - a[0]) * .35) + ' ' + P(a[1] + (b[1] - a[1]) * .35 + (rnd7() - .5) * 2.4) + 'L' + P(a[0] + (b[0] - a[0]) * .68) + ' ' + P(a[1] + (b[1] - a[1]) * .68 + (rnd7() - .5) * 2.4); }
      d += 'L' + P(p[k][0]) + ' ' + P(p[k][1]);
    }
    return d + 'L420 60Z';
  }
  var SOLAR_LAND = (function () {
    var far = ridgeD(8, 34, 22, 3), mid = ridgeD(30, 44, 18, 9), near = ridgeD(47, 54, 26, 21);
    return '<svg viewBox="0 0 400 60" preserveAspectRatio="xMidYMax slice"><path d="' + far + '" fill="#171b38"/><path d="' + far.replace(/^M-10 60L/, 'M').replace(/L420 60Z$/, '') + '" fill="none" stroke="#ffc48a" stroke-opacity=".2" stroke-width=".6"/>' +
      '<path d="' + mid + '" fill="#0d1024"/><path d="' + near + '" fill="#06070f"/></svg>';
  })();
  TLAYER.solar = function () {   // the story (20 s, all on one clock): the sun; the moon slides across; beads and the diamond ring; totality with the corona, stars, Venus and a sunset all round; the sun comes back
    return '<i class="so-day"></i><i class="so-night"></i><i class="so-hz"></i>' +
      '<div class="so-sw"><i class="so-st" style="box-shadow:' + starField(150, ['#fff', '#e8edff', '#fff4e2']) + '"></i></div><i class="so-ven"></i>' +
      '<div class="so-m">' + solEcl() + '</div><div class="so-land">' + SOLAR_LAND + '</div>';
  };
  BN_ART.banner_solar = '<span class="dy"></span><span class="tw"></span><span class="hz"></span><span class="mn">' + solEcl() + '</span><span class="art">' + SOLAR_LAND + '</span>';
  DETAILED.frame_corona = '<i class="cr1"></i><i class="cr2"></i><b class="cpm">' + PROM_SVG + '</b><u class="cdi"><i></i></u>';
  var GLASSES_SVG = (function () {   // cardboard eclipse glasses: a golden frame with a nose notch and ECLIPSE printed on it, dark lenses with a shine, and the sun in them (a crescent, then a ring)
    var FR = 'M10 4H110Q118 4 118 12V28Q118 36 110 36H70Q66 28 60 28Q54 28 50 36H10Q2 36 2 28V12Q2 4 10 4Z';
    function cres(x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="4.6" fill="#ffae3a"/><circle cx="' + (x + 2.2) + '" cy="' + (y - 1.2) + '" r="4.3" fill="#0b0b10"/>'; }
    function ring(x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="6" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="2"/><circle cx="' + x + '" cy="' + y + '" r="4.2" fill="#050507" stroke="#fff" stroke-width=".9" stroke-opacity=".95"/>'; }
    return '<svg viewBox="0 0 120 40"><path d="M3 12L-6 8.5M117 12L126 8.5" stroke="#b8860b" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="' + FR + '" fill="url(#rwg-egf)" stroke="#6b4300" stroke-width=".8"/><path d="M10 5.4H110" stroke="#fffbe0" stroke-opacity=".7" stroke-width=".7"/>' +
      '<ellipse cx="32" cy="20" rx="20" ry="12.5" fill="#0b0b10" stroke="#3a2600" stroke-width="1.2"/><ellipse cx="88" cy="20" rx="20" ry="12.5" fill="#0b0b10" stroke="#3a2600" stroke-width="1.2"/>' +
      '<g class="r1">' + cres(27, 16) + cres(83, 16) + '</g><g class="r2">' + ring(27, 16) + ring(83, 16) + '</g>' +
      '<ellipse cx="32" cy="17" rx="18" ry="9" fill="url(#rwg-egl)"/><ellipse cx="88" cy="17" rx="18" ry="9" fill="url(#rwg-egl)"/>' +
      '<path class="gl" d="M36 28L44 12h3.4L39.4 28ZM92 28L100 12h3.4L95.4 28Z" fill="#fff"/>' +
      '<text x="60" y="9.4" text-anchor="middle" font-size="4.4" font-weight="800" fill="#7a3a00" letter-spacing=".5" font-family="sans-serif">ECLIPSE</text></svg>';
  })();
  /* ---------- the Terminal theme, and more 404 and space looks ---------- */
  TLAYER.terminal = function () {   // a green phosphor screen: a soft glow, a log and a hex dump scrolling, a blinking prompt, scanlines, a refresh bar, a vignette and a faint flicker
    var L = ['$ ss-study --boot', '[ OK ] mounted /lectures', '[ OK ] loaded anatomy.md', '[ OK ] loaded physiology.md', '> indexing 403 cards ... done', '> cache warm: 98%', '[ OK ] q-bank ready',
      '> ping brain.local: 12 ms', '[WARN] coffee level low', '> compiling neurons ... ok', '[ OK ] exam mode armed', '> uptime 04:12:33', '[ OK ] streak saved', '> git commit -m "study more"'], log = '', hex = '', k, j, row;
    for (k = 0; k < 28; k++) log += '<span>' + esc(L[k % L.length]) + '</span>';
    rnd7.s = 31;
    for (k = 0; k < 30; k++) { row = (0x1000 + k * 16).toString(16).toUpperCase() + '  '; for (j = 0; j < 8; j++) row += ('0' + ((rnd7() * 256) | 0).toString(16)).slice(-2).toUpperCase() + ' '; hex += '<span>' + row + '</span>'; }
    return '<i class="tm-glow"></i><i class="tm-log"><b>' + log + '</b><b>' + log + '</b></i><i class="tm-hex"><b>' + hex + '</b><b>' + hex + '</b></i>' +
      '<i class="tm-pr">student@ss-study:~$ <u></u></i><i class="tm-scan"></i><i class="tm-roll"></i><i class="tm-vig"></i><i class="tm-fl"></i>';
  };
  var ASTRO_SVG = '<svg viewBox="0 0 60 72"><rect x="13" y="22" width="34" height="27" rx="6" fill="#c3cad8" stroke="#7d869a" stroke-width=".8"/>' +
    '<path d="M18 31Q8 34 6.5 44" fill="none" stroke="#7d869a" stroke-width="9.6" stroke-linecap="round"/><path d="M18 31Q8 34 6.5 44" fill="none" stroke="#eef1f7" stroke-width="8" stroke-linecap="round"/><circle cx="6.5" cy="45" r="4.2" fill="#56607a"/>' +
    '<path d="M42 31Q51 26 53.5 16" fill="none" stroke="#7d869a" stroke-width="9.6" stroke-linecap="round"/><path d="M42 31Q51 26 53.5 16" fill="none" stroke="#eef1f7" stroke-width="8" stroke-linecap="round"/><circle cx="53.5" cy="15" r="4.2" fill="#56607a"/>' +
    '<g transform="rotate(8 23 50)"><rect x="18" y="46" width="10.5" height="17" rx="4.5" fill="#eef1f7" stroke="#7d869a" stroke-width=".8"/><rect x="17" y="59" width="12.5" height="7" rx="3.2" fill="#56607a"/></g>' +
    '<g transform="rotate(-14 37 50)"><rect x="31.5" y="46" width="10.5" height="17" rx="4.5" fill="#eef1f7" stroke="#7d869a" stroke-width=".8"/><rect x="30.5" y="59" width="12.5" height="7" rx="3.2" fill="#56607a"/></g>' +
    '<rect x="16" y="26" width="28" height="27" rx="10" fill="#f4f6fa" stroke="#7d869a" stroke-width=".8"/><path d="M19 30Q30 27 41 30" fill="none" stroke="#fff" stroke-width="1"/>' +
    '<rect x="23.5" y="33" width="13" height="9" rx="2" fill="#d3dae6" stroke="#8a93a6" stroke-width=".5"/><circle cx="27" cy="37.5" r="1.3" fill="#ff5a6a"/><circle cx="30.2" cy="37.5" r="1.3" fill="#39d98a"/><circle cx="33.4" cy="37.5" r="1.3" fill="#4aa8ff"/>' +
    '<circle cx="30" cy="17" r="14" fill="#f4f6fa" stroke="#7d869a" stroke-width=".9"/><ellipse cx="30" cy="18" rx="10.2" ry="8.4" fill="url(#rwg-visor)" stroke="#3a4260" stroke-width=".8"/>' +
    '<path d="M23.5 14.5Q26 11 30.5 10.8" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.3" stroke-linecap="round"/><circle cx="35" cy="21" r=".9" fill="#fff" opacity=".8"/>' +
    '<path d="M19 9.5Q23 4.5 30 4" fill="none" stroke="#fff" stroke-width="1" stroke-opacity=".9" stroke-linecap="round"/></svg>';
  var PLANET_SVG = '<svg viewBox="0 0 100 100"><g transform="rotate(-18 50 50)"><path d="M8 50A42 12 0 0 1 92 50" fill="none" stroke="#e6cfa0" stroke-opacity=".7" stroke-width="3.2"/></g>' +
    '<circle cx="50" cy="50" r="28" fill="url(#rwg-pln)"/><path d="M24 44Q50 38 76 46M23 54Q50 50 77 57M27 63Q50 61 72 67" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="2.4"/><circle cx="50" cy="50" r="28" fill="url(#rwg-plsh)"/>' +
    '<g transform="rotate(-18 50 50)"><path d="M92 50A42 12 0 0 1 8 50" fill="none" stroke="#f2dcae" stroke-width="3.2"/><path d="M95.5 50A45.5 13.6 0 0 1 4.5 50" fill="none" stroke="#c9a978" stroke-opacity=".6" stroke-width="1.4"/></g></svg>';
  BN_ART.banner_lost = '<span class="tw"></span><span class="b4"><svg viewBox="-1 -1 19 9"><g fill="#cfd8ff">' + pix404() + '</g></svg></span><span class="pl">' + PLANET_SVG + '</span>' +
    '<span class="as"><span class="tt"><svg viewBox="0 0 100 60"><path d="M100 30C82 8 66 52 44 36C34 29 26 38 16 32" fill="none" stroke="#cfd6e3" stroke-width="1.6" stroke-linecap="round"/><path d="M16 32L11 29M16 32L12 36" stroke="#cfd6e3" stroke-width="1.2" stroke-linecap="round"/></svg></span>' + ASTRO_SVG + '</span>' +
    '<span class="nf">ERROR 404 · PAGE NOT FOUND</span>';
  DETAILED.frame_saturn = '<i class="sf"></i><u class="ls s1"></u><u class="ls s2"></u><u class="ls s3"></u>';
  /* ---------- 2026-11-23 additions to the old collections ---------- */
  function dustRing() {   // moon dust on a tilted orbit: each speck swings in x and in y a quarter-turn apart, so it runs round an ellipse
    var s = '', k, T = 12, d;
    for (k = 0; k < 34; k++) {
      d = -(T * 2 * k / 34);
      s += '<i style="--R:' + (.72 + (k % 5) * .03).toFixed(2) + ';--r:' + (.19 + (k % 3) * .025).toFixed(3) + ';animation-delay:' + d.toFixed(2) + 's"><b class="' + (k % 11 === 0 ? 'pb' : k % 4 === 0 ? 'gl' : '') +
        '" style="animation-delay:' + (d - T / 2).toFixed(2) + 's"></b></i>';
    }
    return '<span class="ldw"><u class="ldh"></u>' + s + '</span>';
  }
  var ECG_RING = (function () {   // a heartbeat trace bent round a ring (radius 44 in a 100 box): four beats, each a P wave, the QRS spike and a T wave
    var d = '', k, a, u, r, P = function (v) { return v.toFixed(2); };
    for (k = 0; k <= 720; k++) {
      u = (k / 2) % 90;
      r = 44 + (u > 14 && u < 24 ? 1.4 * Math.sin((u - 14) / 10 * Math.PI) : 0) +
        (u >= 34 && u < 36 ? -(u - 34) * 1.2 : u >= 36 && u < 38.5 ? -2.4 + (u - 36) * 4 : u >= 38.5 && u < 41 ? 7.6 - (u - 38.5) * 4.4 : u >= 41 && u < 43 ? -3.4 + (u - 41) * 1.7 : 0) +
        (u > 52 && u < 68 ? 2.2 * Math.sin((u - 52) / 16 * Math.PI) : 0);
      a = (k / 2 - 90) * Math.PI / 180;
      d += (k ? 'L' : 'M') + P(Math.cos(a) * r) + ' ' + P(Math.sin(a) * r);
    }
    return d;
  })();
  var HEART_SVG = '<svg viewBox="0 0 24 22"><path d="M12 21C5 15.5 1 11.6 1 7A5.6 5.6 0 0 1 12 4.6A5.6 5.6 0 0 1 23 7C23 11.6 19 15.5 12 21Z" fill="url(#rwg-ruby)" stroke="#5a0016" stroke-width=".6"/>' +
    '<path d="M5.2 4.6Q3 5.6 3.2 8.4" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.1" stroke-linecap="round"/></svg>';
  DETAILED.frame_ecg = '<i class="eg"></i><b class="et"><svg viewBox="-50 -50 100 100"><path d="' + ECG_RING + '" fill="none" stroke="#39ff88" stroke-opacity=".28" stroke-width=".9"/></svg></b>' +
    '<b class="ew"><b class="eh2"><svg viewBox="-50 -50 100 100"><path d="' + ECG_RING + '" fill="none" stroke="#39ff88" stroke-opacity=".35" stroke-width="3.2" stroke-linejoin="round"/>' +
    '<path d="' + ECG_RING + '" fill="none" stroke="#c8ffdc" stroke-width="1.1" stroke-linejoin="round"/></svg></b></b><u class="ehr">' + HEART_SVG + '</u>';
  DETAILED.frame_prism = '<i class="pr"><b class="pf f1"></b><b class="pf f2"></b><b class="pbm"></b></i><i class="prim"></i><u class="ls s1"></u><u class="ls s2"></u><u class="ls s3"></u>';
  function inlFill(s) { return s.replace(/ fill="(url\(#[^)]+\)|#[0-9a-fA-F]+)"/g, ' style="fill:$1"'); }   // inside openings `.splash path { fill: none }` wins over fill attributes
  var BRANCH_I = BRANCH.replace(/(<g fill="url\(#rwg-branch\)">)([\s\S]*?)(<\/g>)/, function (m, a, b, c) { return a + b.replace(/<path /g, '<path style="fill:url(#rwg-branch)" ') + c; });
  /* ---------- the Blood Moon / Vampire collection ---------- */
  var BAT_SVG = '<svg viewBox="0 0 60 30"><path d="M27 11C20 4 10 3 2 6C6 8 8 10 9 13C12 11 14 12 15 15C17 12 20 13 22 16C24 13 26 13 27 14Z M33 11C40 4 50 3 58 6C54 8 52 10 51 13C48 11 46 12 45 15C43 12 40 13 38 16C36 13 34 13 33 14Z" style="fill:#14060b"/>' +
    '<path d="M27 8.6L27.4 4.8L29 7.2H31L32.6 4.8L33 8.6C33.6 10 33.6 15 30 19C26.4 15 26.4 10 27 8.6Z" style="fill:#14060b"/><circle cx="28.8" cy="9.6" r=".7" fill="#ff3a4a"/><circle cx="31.2" cy="9.6" r=".7" fill="#ff3a4a"/>' +
    '<path d="M27 11C20 4 10 3 2 6M33 11C40 4 50 3 58 6" style="fill:none" stroke="#d0384e" stroke-width=".7" opacity=".75"/></svg>';
  function batsHtml(n, cls) {   // bats crossing: the outer piece flies the path, the bat inside flaps
    var s = '', k;
    for (k = 0; k < n; k++) s += '<i class="' + cls + '" style="top:' + tlR(4, 60).toFixed(1) + '%;--y:' + Math.round(tlR(-14, 14)) + 'vh;--s:' + tlR(.55, 1.15).toFixed(2) + ';animation-duration:' + tlR(14, 26).toFixed(1) + 's;animation-delay:-' + tlR(0, 26).toFixed(1) + 's"><b style="animation-duration:' + tlR(.24, .36).toFixed(2) + 's">' + BAT_SVG + '</b></i>';
    return s;
  }
  var CASTLE_SVG = (function () {   // a gothic castle on a hill: towers with pointed roofs, battlements, a gate, and windows lit by candles
    var s = '', w = '';
    function tower(x, y, wd, h, roof) {
      s += '<rect x="' + x + '" y="' + y + '" width="' + wd + '" height="' + h + '"/><path d="M' + (x - 2) + ' ' + y + 'L' + (x + wd / 2) + ' ' + (y - roof) + 'L' + (x + wd + 2) + ' ' + y + 'Z"/>';
    }
    function win(x, y, cls) { w += '<path class="' + (cls || 'wl') + '" d="M' + x + ' ' + (y + 7) + 'V' + (y + 2) + 'a2 2 0 0 1 4 0V' + (y + 7) + 'Z"/>'; }
    tower(140, 52, 22, 46, 26); tower(250, 56, 20, 42, 24); tower(199, 26, 14, 30, 22); tower(122, 70, 14, 28, 16); tower(272, 72, 13, 26, 15);
    s += '<rect x="150" y="70" width="112" height="28"/><rect x="185" y="44" width="42" height="54"/>';
    [185, 193, 201, 209, 217].forEach(function (x) { s += '<rect x="' + x + '" y="40" width="5" height="5"/>'; });
    [150, 158, 166, 174, 232, 240, 248].forEach(function (x) { s += '<rect x="' + x + '" y="66" width="5" height="5"/>'; });
    win(147, 62); win(147, 78, 'wl w2'); win(256, 66, 'wl w3'); win(204, 34, 'wl w2'); win(193, 54); win(213, 54, 'wl w3'); win(166, 78); win(240, 78, 'wl w2'); win(126, 78, 'wl w3');
    return '<svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMax slice"><path d="M0 120L0 102C60 94 120 92 170 96C210 99 250 96 300 98C340 100 370 102 400 103L400 120Z" fill="#12040a"/>' +
      '<g fill="#07020a">' + s + '<path d="M198 98V84a8 8 0 0 1 16 0V98Z" fill="#020102"/></g><g fill="#ffb347">' + w + '</g>' +
      '<path d="M40 104L44 86L41 80M44 86L50 82M44 92L38 90M340 106L343 90L339 84M343 90L349 85" fill="none" stroke="#07020a" stroke-width="1.6" stroke-linecap="round"/></svg>';
  })();
  TLAYER.crimson = function () {   // a blood moon behind drifting dark clouds, bats crossing, a castle on the horizon and red mist rolling along the ground
    return '<i class="cn-sky"></i><div class="cn-moon"><i class="cn-glow"></i><span class="cn-m">' + MOON_RED + '</span></div><i class="cn-cl c1"></i><i class="cn-cl c2"></i>' +
      '<div class="cn-bats">' + batsHtml(7, 'cn-bat') + '</div><div class="cn-castle">' + CASTLE_SVG + '</div><i class="cn-mist m1"></i><i class="cn-mist m2"></i>';
  };
  BN_ART.banner_castle = '<span class="tw"></span><span class="hl"></span><span class="mo"><i></i>' + MOON_RED + '</span><span class="art">' + CASTLE_SVG.replace('xMidYMax slice', 'xMaxYMax meet') + '</span><span class="bt">' + batsHtml(4, 'bb') + '</span><span class="ms"></span>';
  function thornRing() {   // two vines twisting round the ring (radius 46 in a 100 box) with thorns, and a red rose
    var a, k, d1 = '', d2 = '', th = '', P = function (v) { return v.toFixed(2); }, r;
    for (k = 0; k <= 360; k += 2) {
      a = (k - 90) * Math.PI / 180;
      r = 46 + 2.4 * Math.sin(k * 8 * Math.PI / 180); d1 += (k ? 'L' : 'M') + P(Math.cos(a) * r) + ' ' + P(Math.sin(a) * r);
      r = 46 - 2.4 * Math.sin(k * 8 * Math.PI / 180); d2 += (k ? 'L' : 'M') + P(Math.cos(a) * r) + ' ' + P(Math.sin(a) * r);
    }
    for (k = 0; k < 360; k += 15) {
      var out = (k / 15) % 2 ? 1 : -1, b = (k - 90) * Math.PI / 180, r0 = 46 + out * 1.6, r1 = 46 + out * 6, wa = .045;
      th += 'M' + P(Math.cos(b - wa) * r0) + ' ' + P(Math.sin(b - wa) * r0) + 'L' + P(Math.cos(b + .02) * r1) + ' ' + P(Math.sin(b + .02) * r1) + 'L' + P(Math.cos(b + wa) * r0) + ' ' + P(Math.sin(b + wa) * r0) + 'Z';
    }
    var rose = '<g transform="translate(-31 33)"><circle r="7.4" fill="url(#rwg-ruby)"/><path d="M-5 -3C-2 -7 4 -6 5 -2C6 2 2 5 -1 4C-4 3 -4 -1 -1 -2C1 -2.6 2 0 0 1" fill="none" stroke="#5a0016" stroke-width="1" stroke-linecap="round"/>' +
      '<path d="M-7 1C-9 5 -6 8 -2 7M6 1C8 5 5 8 1 7" fill="none" stroke="#ff8aa0" stroke-opacity=".6" stroke-width=".8"/><path d="M-6 6L-12 10L-8 4Z M4 6L11 9L6 3Z" fill="#1f3a14"/></g>';
    return '<svg viewBox="-50 -50 100 100"><path d="' + d1 + '" fill="none" stroke="#1a0508" stroke-width="2.2"/><path d="' + d1 + '" fill="none" stroke="#4a1218" stroke-width=".7"/>' +
      '<path d="' + d2 + '" fill="none" stroke="#1a0508" stroke-width="2.2"/><path d="' + d2 + '" fill="none" stroke="#4a1218" stroke-width=".7"/><path d="' + th + '" fill="#1a0508"/>' + rose + '</svg>';
  }
  DETAILED.frame_thorn = '<i class="tg"></i><b class="tv">' + thornRing() + '</b><u class="td d1"></u><u class="td d2"></u><u class="td d3"></u><u class="td d4"></u>';
  var FANGS_SVG = '<svg viewBox="0 0 60 26"><path d="M8 4Q30 15 52 4Q30 24 8 4Z" fill="#3a0610"/><path d="M8 4Q30 15 52 4" fill="none" stroke="#8a1a2a" stroke-width="1.2" stroke-linecap="round"/>' +
    '<path d="M17 6.4L20.6 19L24.2 8.2Z" fill="#f6f2ea" stroke="#9a948a" stroke-width=".5" stroke-linejoin="round"/><path d="M35.8 8.2L39.4 19L43 6.4Z" fill="#f6f2ea" stroke="#9a948a" stroke-width=".5" stroke-linejoin="round"/>' +
    '<path d="M18.4 7.2L20.6 16" stroke="#fff" stroke-width=".7" stroke-linecap="round"/><path d="M37 8.6L39.2 16" stroke="#fff" stroke-width=".7" stroke-linecap="round"/>' +
    '<path d="M24.2 8.4h11.6" stroke="#e8e2d6" stroke-width="1.4"/></svg>';
  var COLLAR_SVG = '<svg viewBox="0 0 120 100"><path d="M60 96L16 66L2 6L24 30L34 2L46 38Z" fill="#0b0407"/><path d="M60 96L104 66L118 6L96 30L86 2L74 38Z" fill="#0b0407"/>' +
    '<path d="M58 90L22 64L11 20L27 38L35 16L46 44Z" fill="url(#rwg-velvet)"/><path d="M62 90L98 64L109 20L93 38L85 16L74 44Z" fill="url(#rwg-velvet)"/>' +
    '<path d="M11 20L22 64M109 20L98 64M35 16L46 44M85 16L74 44" stroke="#ff6a86" stroke-opacity=".35" stroke-width=".8"/></svg>';
  /* ---------- the Cybernetic / AI collection ---------- */
  var PCB_SVG = (function () {   // circuit traces with 45-degree bends, vias and chips (the same board every time)
    var d = '', n = '', c = '', k, x, y, j, dir, P = function (v) { return v.toFixed(1); }; rnd7.s = 23;
    for (k = 0; k < 34; k++) {
      x = Math.round(rnd7() * 40) * 10; y = Math.round(rnd7() * 30) * 10; d += 'M' + x + ' ' + y; n += '<circle cx="' + x + '" cy="' + y + '" r="2.2"/>';
      for (j = 0; j < 4; j++) {
        dir = (rnd7() * 4) | 0; var L = 20 + Math.round(rnd7() * 4) * 10;
        if (dir === 0) x += L; else if (dir === 1) y += L; else if (dir === 2) { x += L * .7; y += L * .7; } else { x -= L * .7; y += L * .7; }
        d += 'L' + P(x) + ' ' + P(y);
      }
      n += '<circle class="' + (k % 3 ? '' : 'nd') + '" cx="' + P(x) + '" cy="' + P(y) + '" r="2.6"/>';
    }
    for (k = 0; k < 6; k++) { x = 30 + rnd7() * 330; y = 20 + rnd7() * 250; c += '<rect x="' + P(x) + '" y="' + P(y) + '" width="26" height="16" rx="2"/>'; }
    return '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice"><path d="' + d + '" fill="none" stroke="#00e5ff" stroke-opacity=".22" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<g fill="#061a24" stroke="#00e5ff" stroke-opacity=".35" stroke-width=".8">' + c + '</g><g fill="#00e5ff" fill-opacity=".45">' + n + '</g></svg>';
  })();
  var AICORE_SVG = (function () {   // a holographic AI core: rings that turn at different speeds round an iris
    var t = '', k, a, P = function (v) { return v.toFixed(2); };
    for (k = 0; k < 60; k++) { a = k * 6 * Math.PI / 180; t += 'M' + P(Math.cos(a) * 88) + ' ' + P(Math.sin(a) * 88) + 'L' + P(Math.cos(a) * (k % 5 ? 92 : 96)) + ' ' + P(Math.sin(a) * (k % 5 ? 92 : 96)); }
    return '<svg viewBox="-100 -100 200 200"><g class="r1"><path d="' + t + '" style="fill:none" stroke="#00e5ff" stroke-width="1"/></g>' +
      '<g class="r2"><circle r="76" fill="none" stroke="#7cf0ff" stroke-width="2.2" stroke-dasharray="40 14 6 14"/></g><g class="r3"><circle r="62" fill="none" stroke="#00e5ff" stroke-width="1.2" stroke-dasharray="2 6"/></g>' +
      '<g class="r4"><circle r="50" fill="none" stroke="#7cf0ff" stroke-width="3" stroke-dasharray="70 30"/></g><circle r="34" fill="rgba(0,229,255,.08)" stroke="#00e5ff" stroke-width="1.4"/>' +
      '<circle r="18" fill="url(#rwg-aieye)"/><circle r="6" fill="#eaffff"/></svg>';
  })();
  TLAYER.cyber = function () {   // a circuit board: data packets racing along the grid, nodes pulsing, a holographic core turning, a scan line sweeping down
    var pk = '', k, h;
    for (k = 0; k < 16; k++) { h = k % 2; pk += '<i class="cy-pk ' + (h ? 'h' : 'v') + '" style="' + (h ? 'top:' + (6 + Math.round(tlR(0, 11)) * 8) + '%' : 'left:' + (4 + Math.round(tlR(0, 11)) * 8) + '%') + ';animation-duration:' + tlR(5, 11).toFixed(1) + 's;animation-delay:-' + tlR(0, 11).toFixed(1) + 's"></i>'; }
    return '<i class="cy-grid"></i><div class="cy-pcb">' + PCB_SVG + '</div>' + pk + '<div class="cy-core">' + AICORE_SVG + '</div><i class="cy-scan"></i><i class="cy-vig"></i>';
  };
  BN_ART.banner_neural = (function () {   // layers of nodes wired together; each wave lights the links and nodes layer by layer
    var Lx = [8, 29, 50, 71, 92], Ly = [[25, 50, 75], [14, 38, 62, 86], [20, 40, 60, 80], [28, 50, 72], [36, 64]], e = '', n = '', k, i, j;
    for (k = 0; k < 4; k++) {
      var g = '';
      for (i = 0; i < Ly[k].length; i++) for (j = 0; j < Ly[k + 1].length; j++) g += 'M' + Lx[k] + ' ' + Ly[k][i] + 'L' + Lx[k + 1] + ' ' + Ly[k + 1][j];
      e += '<path d="' + g + '" stroke="#00e5ff" stroke-opacity=".16" stroke-width="1" vector-effect="non-scaling-stroke"/><path class="lk" style="animation-delay:' + (k * .45) + 's" d="' + g + '" stroke="#9ff8ff" stroke-width="1.2" vector-effect="non-scaling-stroke"/>';
    }
    for (k = 0; k < 5; k++) for (i = 0; i < Ly[k].length; i++) n += '<i style="left:' + Lx[k] + '%;top:' + Ly[k][i] + '%;animation-delay:' + (k * .45 - .1).toFixed(2) + 's"></i>';
    return '<span class="gd"></span><span class="nn"><svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">' + e + '</svg></span><span class="nd">' + n + '</span>';
  })();
  var CIRCUIT_SVG = (function () {   // a circuit-board ring (the avatar is radius 41.7 in this 120 box): band, gold traces out to solder pads, two chips
    var tr = '', pads = '', sp = '', k, a, a2, P = function (v) { return v.toFixed(2); }, pt = function (r, ang) { return P(Math.cos(ang) * r) + ' ' + P(Math.sin(ang) * r); };
    for (k = 0; k < 14; k++) {
      a = (k * 360 / 14 + 8) * Math.PI / 180; a2 = a + (k % 2 ? 1 : -1) * .07;
      tr += 'M' + pt(49, a) + 'L' + pt(53, a) + 'L' + pt(55.5, a2) + 'L' + pt(58, a2);
      pads += '<circle class="' + (k % 3 ? 'pd' : 'pd tw') + '" cx="' + P(Math.cos(a2) * 58.6) + '" cy="' + P(Math.sin(a2) * 58.6) + '" r="1.5"/>';
    }
    for (k = 0; k < 36; k++) { a = k * 10; sp += '<rect x="-0.7" y="-48" width="1.4" height="2" transform="rotate(' + a + ')"/>'; }
    function chip(ang) { return '<g transform="rotate(' + ang + ') translate(0 -46.5)"><rect x="-4.6" y="-2.6" width="9.2" height="5.2" rx=".6" fill="#0c1418" stroke="#e8b84a" stroke-width=".35"/>' +
      '<path d="M-3.4 -2.6v-1M-1.2 -2.6v-1M1 -2.6v-1M3.2 -2.6v-1M-3.4 2.6v1M-1.2 2.6v1M1 2.6v1M3.2 2.6v1" stroke="#e8b84a" stroke-width=".5"/><circle cx="-3" cy="-1.2" r=".5" fill="#e8b84a"/></g>'; }
    return '<svg viewBox="-60 -60 120 120"><circle r="46.5" fill="none" stroke="#0a2a2e" stroke-width="5.4"/><circle r="43.8" fill="none" stroke="#e8b84a" stroke-width=".5"/><circle r="49.2" fill="none" stroke="#e8b84a" stroke-width=".5"/>' +
      '<g fill="#e8b84a" opacity=".75">' + sp + '</g><path d="' + tr + '" fill="none" stroke="#e8b84a" stroke-width=".8" stroke-linejoin="round"/><g fill="#ffe08a" stroke="#6a4a0a" stroke-width=".4">' + pads + '</g>' + chip(40) + chip(220) +
      '<g class="pl"><circle r="46.5" fill="none" stroke="#00e5ff" stroke-opacity=".35" stroke-width="3.2" stroke-dasharray="8 40" stroke-linecap="round"/><circle r="46.5" fill="none" stroke="#c8fbff" stroke-width="1.1" stroke-dasharray="8 40" stroke-linecap="round"/></g></svg>';
  })();
  DETAILED.frame_circuit = '<i class="cg"></i><b class="cc">' + CIRCUIT_SVG + '</b>';
  var HOLO_SVG = '<svg viewBox="-50 -50 100 100"><circle r="30" fill="rgba(0,229,255,.07)" stroke="#7cf0ff" stroke-width="1.1"/>' +
    '<ellipse rx="30" ry="9" fill="none" stroke="#00e5ff" stroke-opacity=".55" stroke-width=".7"/><ellipse cy="-15" rx="26" ry="7.6" fill="none" stroke="#00e5ff" stroke-opacity=".45" stroke-width=".6"/><ellipse cy="15" rx="26" ry="7.6" fill="none" stroke="#00e5ff" stroke-opacity=".45" stroke-width=".6"/>' +
    '<ellipse class="mr m1" rx="30" ry="30" fill="none" stroke="#9ff8ff" stroke-width=".8"/><ellipse class="mr m2" rx="30" ry="30" fill="none" stroke="#9ff8ff" stroke-width=".8"/><ellipse class="mr m3" rx="30" ry="30" fill="none" stroke="#9ff8ff" stroke-width=".8"/>' +
    '<g class="hd"><circle cx="30" r="2" fill="#eaffff"/><circle cx="-30" r="1.4" fill="#eaffff"/></g></svg>';
  /* ---------- the Celestial / Angelic collection ---------- */
  var WING_AP = '<svg viewBox="0 0 100 100">' + featherRow(9, .58, 1, 122, 168, 36, 46, 6.6, 'url(#rwg-aw1)', 'fe') + '</svg>';
  var WING_AS = '<svg viewBox="0 0 100 100">' + featherRow(8, .1, .64, 96, 122, 30, 38, 7.2, 'url(#rwg-aw2)', 'fe') +
    featherRow(9, .08, .9, 100, 150, 19, 23, 6.6, 'url(#rwg-aw3)', 'fe f2') + featherRow(10, .04, .96, 108, 165, 11, 13, 5.6, 'url(#rwg-aw3)', 'fe f3') + '<path class="lead" d="M88 62Q64 22 30 22"/></svg>';
  function cloudBank(seed, n) {   // a long bank of puffy clouds, each puff shaded white on top and lavender below
    var s = '', k, x = -10, r; rnd7.s = seed;
    for (k = 0; k < n; k++) { r = 14 + rnd7() * 20; s += '<ellipse cx="' + x.toFixed(1) + '" cy="' + (56 - r * .55).toFixed(1) + '" rx="' + (r * 1.25).toFixed(1) + '" ry="' + r.toFixed(1) + '"/>'; x += 410 / n + rnd7() * 8; }
    return '<svg viewBox="0 0 400 80" preserveAspectRatio="none"><g fill="url(#rwg-cbank)">' + s + '</g><rect y="52" width="400" height="28" fill="url(#rwg-cbase)"/></svg>';
  }
  TLAYER.heaven = function () {   // sunlit cloud banks drifting, rays of golden light falling from above, specks of light floating up
    var r = '', m = '', k;
    for (k = 0; k < 7; k++) r += '<i style="--a:' + (-36 + k * 12) + 'deg;animation-duration:' + tlR(5, 9).toFixed(1) + 's;animation-delay:-' + tlR(0, 9).toFixed(1) + 's"></i>';
    for (k = 0; k < 22; k++) m += '<i style="left:' + tlR(2, 98).toFixed(1) + '%;animation-duration:' + tlR(9, 16).toFixed(1) + 's;animation-delay:-' + tlR(0, 16).toFixed(1) + 's"></i>';
    return '<i class="hv-sun"></i><div class="hv-rays">' + r + '</div><div class="hv-cl c3">' + cloudBank(31, 14) + '</div><div class="hv-cl c2">' + cloudBank(17, 12) + '</div><div class="hv-cl c1">' + cloudBank(5, 10) + '</div><div class="hv-mt">' + m + '</div>';
  };
  BN_ART.banner_clouds = '<span class="sn"></span><span class="ry"></span><span class="cb b3">' + cloudBank(12, 10) + '</span><span class="cb b2">' + cloudBank(44, 9) + '</span><span class="cb b1">' + cloudBank(8, 8) + '</span><span class="birds">' + BIRDS + '</span>';
  DETAILED.frame_halo = '<i class="hr"></i><i class="ho"></i><b class="hg"></b><u class="ls s1"></u><u class="ls s2"></u><u class="ls s3"></u>';
  /* ---------- The Void collection ---------- */
  function voidSpiral(arms, w, rot) {   // tapered arms of a logarithmic spiral (r = 4 e^(0.2555 θ), out to r 100), filled with a violet glow that fades outward
    var s = '', k, j, th, r, a, o = [], i = [], P = function (v) { return v.toFixed(1); };
    for (k = 0; k < arms; k++) {
      o = []; i = [];
      for (j = 0; j <= 48; j++) {
        th = j * .2625; r = 4 * Math.exp(.2555 * th); a = th + k * 2 * Math.PI / arms + rot;
        o.push(P(Math.cos(a) * r * (1 + w)) + ' ' + P(Math.sin(a) * r * (1 + w))); i.push(P(Math.cos(a + .05) * r * (1 - w)) + ' ' + P(Math.sin(a + .05) * r * (1 - w)));
      }
      s += '<path style="fill:url(#rwg-void)" d="M' + o.join('L') + 'L' + i.reverse().join('L') + 'Z"/>';
    }
    return '<svg viewBox="-100 -100 200 200">' + s + '</svg>';
  }
  var VOID_A = voidSpiral(5, .055, 0), VOID_B = voidSpiral(9, .03, .4);
  TLAYER.abyss = function () {   // a violet whirlpool of nothing turning, specks of light spiralling into the core, two eyes opening in the deep now and then
    var p = '', k;
    for (k = 0; k < 30; k++) p += '<i style="--a:' + Math.round(tlR(0, 360)) + 'deg;--r:' + tlR(26, 60).toFixed(1) + 'vmax;animation-duration:' + tlR(6, 12).toFixed(1) + 's;animation-delay:-' + tlR(0, 12).toFixed(1) + 's"></i>';
    return '<i class="ab-glow"></i><div class="ab-vx"><span class="v1">' + VOID_A + '</span><span class="v2">' + VOID_B + '</span></div><div class="ab-p">' + p + '</div><i class="ab-core"></i><i class="ab-eyes"><b></b><b></b></i>';
  };
  BN_ART.banner_horizon = (function () {
    var p = '', k;
    for (k = 0; k < 10; k++) p += '<i style="--a:' + Math.round(tlR(120, 240)) + 'deg;animation-delay:-' + tlR(0, 4).toFixed(2) + 's;animation-duration:' + tlR(3, 5).toFixed(1) + 's"></i>';
    return '<span class="tw"></span><span class="ls"></span><span class="eh"><i class="ad bk"></i><i class="bh"></i><i class="ph"></i><i class="ad fr"></i><span class="st">' + p + '</span></span>';
  })();
  DETAILED.frame_singularity = '<i class="sh"></i><i class="s2"></i><i class="ln"></i><b class="so o1"><i></i></b><b class="so o2"><i></i></b><b class="so o3"><i></i></b>';
  var EYE_SVG = (function () {   // an eye with a slit pupil and iris fibres, in an almond-shaped lid
    var fib = '', k, a;
    for (k = 0; k < 36; k++) { a = k * 10 * Math.PI / 180; fib += 'M' + (Math.cos(a) * 6).toFixed(1) + ' ' + (Math.sin(a) * 6).toFixed(1) + 'L' + (Math.cos(a) * 15).toFixed(1) + ' ' + (Math.sin(a) * 15).toFixed(1); }
    return '<svg viewBox="-50 -30 100 60"><g class="lid"><path d="M-46 0Q0 -40 46 0Q0 40 -46 0Z" fill="url(#rwg-sclera)" stroke="#3a0a5a" stroke-width="1.6"/>' +
      '<g class="iris"><circle r="17" fill="url(#rwg-eyeiris)"/><path d="' + fib + '" stroke="#ffb8f0" stroke-opacity=".35" stroke-width=".7"/><circle r="17" fill="none" stroke="#2a0040" stroke-width="2"/>' +
      '<ellipse rx="3.2" ry="13" fill="#07000c"/><ellipse cx="-6" cy="-7" rx="3.4" ry="2.4" fill="#fff" opacity=".85"/><circle cx="6" cy="6" r="1.4" fill="#fff" opacity=".6"/></g>' +
      '<path d="M-46 0Q0 -40 46 0" fill="none" stroke="#c8a0ff" stroke-opacity=".5" stroke-width="1"/></g></svg>';
  })();
  /* ---------- the Dreamcore / Pastel collection ---------- */
  function floaters(n, cls) {   // pastel hearts and stars rising and swaying
    var s = '', k;
    for (k = 0; k < n; k++) s += '<i class="' + cls + (k % 3 ? ' h' : ' s') + ' c' + (k % 4) + '" style="left:' + tlR(2, 98).toFixed(1) + '%;--x:' + Math.round(tlR(-30, 30)) + 'px;--z:' + tlR(.6, 1.3).toFixed(2) + ';animation-duration:' + tlR(10, 18).toFixed(1) + 's;animation-delay:-' + tlR(0, 18).toFixed(1) + 's"></i>';
    return s;
  }
  TLAYER.dream = function () {   // a pastel sky, a soft rainbow, candy-coloured clouds drifting, hearts and stars floating up, twinkles
    return '<i class="dr-sky"></i><i class="dr-bow"></i><div class="dr-cl c2">' + cloudBank(27, 11).replace(/rwg-cbank\)/g, 'rwg-cbankp)') + '</div><div class="dr-cl c1">' + cloudBank(9, 10) + '</div>' +
      '<div class="dr-fl">' + floaters(20, 'df') + '</div><i class="dr-tw"></i>';
  };
  BN_ART.banner_candy = '<span class="rb"></span><span class="tw"></span><span class="cb b2">' + cloudBank(33, 9).replace(/rwg-cbank\)/g, 'rwg-cbankp)') + '</span><span class="cb b1">' + cloudBank(14, 8).replace(/rwg-cbank\)/g, 'rwg-cbankp)') + '</span><span class="ss"></span>';
  DETAILED.frame_pastelstar = '<i class="pg"></i><b class="pst"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></b>';
  var PLUSH_SVG = '<svg viewBox="0 0 60 66"><g class="bd"><circle cx="15" cy="12" r="8" fill="url(#rwg-plush)" stroke="#a8724a" stroke-width=".6"/><circle cx="15" cy="12" r="4" fill="#f6cdb4"/><circle cx="45" cy="12" r="8" fill="url(#rwg-plush)" stroke="#a8724a" stroke-width=".6"/><circle cx="45" cy="12" r="4" fill="#f6cdb4"/>' +
    '<ellipse cx="16" cy="47" rx="5" ry="8" transform="rotate(30 16 47)" fill="url(#rwg-plush)" stroke="#a8724a" stroke-width=".6"/><ellipse cx="30" cy="50" rx="15" ry="13" fill="url(#rwg-plush)" stroke="#a8724a" stroke-width=".6"/>' +
    '<ellipse cx="30" cy="52" rx="8" ry="7" fill="#f6dcc6"/><path d="M30 56.4C26.6 53.8 25.6 52 26.4 50.6C27.2 49.4 29 49.6 30 51C31 49.6 32.8 49.4 33.6 50.6C34.4 52 33.4 53.8 30 56.4Z" fill="#ff8ab0"/>' +
    '<path d="M22.6 45.6a8 7 0 0 0 0 13M37.4 45.6a8 7 0 0 1 0 13" fill="none" stroke="#a8724a" stroke-width=".5" stroke-dasharray="1.2 1.2"/>' +
    '<ellipse cx="21" cy="61" rx="6" ry="4.5" fill="url(#rwg-plush)" stroke="#a8724a" stroke-width=".6"/><ellipse cx="39" cy="61" rx="6" ry="4.5" fill="url(#rwg-plush)" stroke="#a8724a" stroke-width=".6"/><ellipse cx="21" cy="61.6" rx="3" ry="2.2" fill="#f6cdb4"/><ellipse cx="39" cy="61.6" rx="3" ry="2.2" fill="#f6cdb4"/>' +
    '<circle cx="30" cy="25" r="17" fill="url(#rwg-plush)" stroke="#a8724a" stroke-width=".6"/><path d="M30 8.4V18" stroke="#a8724a" stroke-width=".5" stroke-dasharray="1.2 1.2"/>' +
    '<ellipse cx="30" cy="31" rx="8" ry="6" fill="#f6dcc6"/><ellipse cx="30" cy="28.6" rx="2.6" ry="1.9" fill="#5a3a2a"/><path d="M30 30.4v2.2M27.4 33.2q2.6 1.8 5.2 0" fill="none" stroke="#5a3a2a" stroke-width=".8" stroke-linecap="round"/>' +
    '<circle cx="23.4" cy="23" r="2.3" fill="#2a1a1a"/><circle cx="36.6" cy="23" r="2.3" fill="#2a1a1a"/><circle cx="22.7" cy="22.2" r=".8" fill="#fff"/><circle cx="35.9" cy="22.2" r=".8" fill="#fff"/>' +
    '<ellipse cx="19.6" cy="29" rx="2.8" ry="1.7" fill="#ff9ab8" opacity=".6"/><ellipse cx="40.4" cy="29" rx="2.8" ry="1.7" fill="#ff9ab8" opacity=".6"/>' +
    '<g transform="translate(45 7)"><path d="M0 0L-5 -3.4V3.4ZM0 0L5 -3.4V3.4Z" fill="#ff8ab0" stroke="#d0507a" stroke-width=".5"/><circle r="1.6" fill="#ffb0cc" stroke="#d0507a" stroke-width=".4"/></g></g>' +
    '<g class="wv"><ellipse cx="44.6" cy="44" rx="5" ry="8" transform="rotate(-30 44.6 44)" fill="url(#rwg-plush)" stroke="#a8724a" stroke-width=".6"/></g></svg>';
  /* ---------- the Arcane Scholar collection ---------- */
  var RUNES = ['M5 1V13M5 3L9 6M5 7L9 10', 'M2 1V13M2 1L8 5L2 9', 'M1 1L9 13M9 1L1 13M5 1V4', 'M5 1V13M1 5L5 1L9 5', 'M2 13V1L8 7V13', 'M1 1H9L1 13H9', 'M5 1V13M1 7L5 3L9 7L5 11Z', 'M2 1V13M2 7L8 1M2 7L8 13', 'M1 4L5 1L9 4V10L5 13L1 10Z', 'M5 1L9 7L5 13L1 7ZM5 4V10'];
  function runeAt(i, x, y, s, rot, cls) { return '<path' + (cls ? ' class="' + cls + '"' : '') + ' style="fill:none" transform="translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ') rotate(' + rot.toFixed(1) + ') scale(' + s + ') translate(-5 -7)" d="' + RUNES[i % RUNES.length] + '"/>'; }
  function magicCircle(inner) {   // a magic circle: two rings with runes between them, a compass star and an inner ring (the inner parts only for the opening)
    var r = '', k, a, hx = '', P = function (v) { return v.toFixed(2); };
    for (k = 0; k < 16; k++) { a = k * 22.5; r += runeAt(k, Math.cos((a - 90) * Math.PI / 180) * 44, Math.sin((a - 90) * Math.PI / 180) * 44, .42, a, 'rn r' + k); }
    for (k = 0; k < 6; k++) { a = (k * 60 - 90) * Math.PI / 180; hx += (k % 2 ? 'L' : (k ? 'M' : 'M')) + P(Math.cos(a) * 32) + ' ' + P(Math.sin(a) * 32); }
    var st = '', sf = '', q, b;   // a compass star: long points north/east/south/west (to the r 32 ring), short ones between, each point half shaded
    for (k = 0; k < 16; k++) { a = (k * 22.5 - 90) * Math.PI / 180; q = k % 4 === 0 ? 32 : k % 2 ? 6.5 : 19; st += (k ? 'L' : 'M') + P(Math.cos(a) * q) + ' ' + P(Math.sin(a) * q); }
    for (k = 0; k < 16; k += 2) { a = (k * 22.5 - 90) * Math.PI / 180; b = ((k + 1) * 22.5 - 90) * Math.PI / 180; q = k % 4 ? 19 : 32;
      sf += '<path style="fill:#c8a8ff;fill-opacity:' + (k % 4 ? '.18' : '.34') + ';stroke:none" d="M0 0L' + P(Math.cos(a) * q) + ' ' + P(Math.sin(a) * q) + 'L' + P(Math.cos(b) * 6.5) + ' ' + P(Math.sin(b) * 6.5) + 'Z"/>'; }
    return '<svg viewBox="-50 -50 100 100" fill="none"><g class="mc1" stroke="#ffd36e" stroke-width=".7"><circle r="48.5"/><circle r="39.5"/><g stroke-width=".9" stroke-linecap="round" stroke-linejoin="round">' + r + '</g></g>' +
      (inner ? '<g class="mc2" stroke="#c8a8ff" stroke-width=".8">' + sf + '<path style="fill:none" stroke-linejoin="round" d="' + st + 'Z"/><circle r="32"/><circle r="14"/></g><g class="mc3"><circle r="6" fill="#ffe9a8" fill-opacity=".9"/><circle r="10" stroke="#ffd36e" stroke-width=".6" stroke-dasharray="1.5 2"/></g>' : '') + '</svg>';
  }
  var ARCANE_RING = (function () {   // the frame: two rune rings turning opposite ways round the avatar (radius 41.7 in this 120 box) with sigil points
    var r1 = '', r2 = '', sp = '', k, a, P = function (v) { return v.toFixed(2); };
    for (k = 0; k < 14; k++) { a = k * 360 / 14; r1 += runeAt(k, Math.cos((a - 90) * Math.PI / 180) * 47.2, Math.sin((a - 90) * Math.PI / 180) * 47.2, .5, a); }
    for (k = 0; k < 8; k++) { a = (k * 45 - 90) * Math.PI / 180; var b = .09; sp += 'M' + P(Math.cos(a - b) * 52.5) + ' ' + P(Math.sin(a - b) * 52.5) + 'L' + P(Math.cos(a) * 58.5) + ' ' + P(Math.sin(a) * 58.5) + 'L' + P(Math.cos(a + b) * 52.5) + ' ' + P(Math.sin(a + b) * 52.5); }
    return '<svg viewBox="-60 -60 120 120" fill="none"><g class="ar1" stroke="#ffd36e"><circle r="43" stroke-width=".8"/><circle r="51.5" stroke-width=".8"/><g stroke-width=".9" stroke-linecap="round" stroke-linejoin="round">' + r1 + '</g></g>' +
      '<g class="ar2" stroke="#c8a8ff" stroke-width=".8" stroke-linejoin="round"><path d="' + sp + '"/><circle r="58.5" stroke-dasharray="2 3" stroke-opacity=".7"/></g></svg>';
  })();
  DETAILED.frame_arcane = '<i class="ag"></i><b class="ac">' + ARCANE_RING + '</b><u class="ls s1"></u><u class="ls s2"></u><u class="ls s3"></u>';
  var SHELF_SVG = (function () {   // a tall bookshelf: dark wood, rows of book spines in muted colours with gold bands
    var s = '', k, x, y, w, h, c, cols = ['#6a1a1a', '#1a3a2a', '#1a2a4a', '#4a2a14', '#5a3a1a', '#3a1a3a', '#2a3a1a', '#7a4a1a']; rnd7.s = 41;
    for (y = 0; y < 7; y++) {
      x = 6;
      while (x < 94) { w = 5 + rnd7() * 7; h = 28 + rnd7() * 10; c = cols[(rnd7() * cols.length) | 0];
        s += '<rect x="' + x.toFixed(1) + '" y="' + (y * 46 + 44 - h).toFixed(1) + '" width="' + (w - .8).toFixed(1) + '" height="' + h.toFixed(1) + '" rx=".8" fill="' + c + '"/><rect x="' + x.toFixed(1) + '" y="' + (y * 46 + 48 - h).toFixed(1) + '" width="' + (w - .8).toFixed(1) + '" height="1.6" fill="#c8a04a" opacity=".7"/>';
        x += w; }
      s += '<rect x="0" y="' + (y * 46 + 44) + '" width="100" height="4" fill="#2a1a10"/>';
    }
    return '<svg viewBox="0 0 100 322" preserveAspectRatio="xMidYMax slice"><rect width="100" height="322" fill="#140c08"/>' + s + '<rect x="0" width="6" height="322" fill="#2a1a10"/><rect x="94" width="6" height="322" fill="#2a1a10"/></svg>';
  })();
  TLAYER.library = function () {   // shelves of old books either side, candles floating and flickering, runes drifting, magic dust
    var c = '', r = '', k;
    for (k = 0; k < 7; k++) c += '<i class="lb-cd" style="left:' + tlR(14, 86).toFixed(1) + '%;top:' + tlR(8, 70).toFixed(1) + '%;--s:' + tlR(.7, 1.2).toFixed(2) + ';animation-duration:' + tlR(5, 9).toFixed(1) + 's;animation-delay:-' + tlR(0, 9).toFixed(1) + 's"><b></b></i>';
    for (k = 0; k < 12; k++) r += '<i style="left:' + tlR(10, 90).toFixed(1) + '%;animation-duration:' + tlR(12, 20).toFixed(1) + 's;animation-delay:-' + tlR(0, 20).toFixed(1) + 's"><svg viewBox="0 0 10 14" fill="none"><path d="' + RUNES[k % RUNES.length] + '" stroke="#ffd36e" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg></i>';
    return '<i class="lb-glow"></i><div class="lb-sh l">' + SHELF_SVG + '</div><div class="lb-sh r">' + SHELF_SVG + '</div><div class="lb-rn">' + r + '</div>' + c + '<i class="lb-dust"></i>';
  };
  BN_ART.banner_manuscript = (function () {   // parchment with an illuminated letter, lines of script, a quill still writing and a wax seal
    var l = '', k, d;
    for (k = 0; k < 4; k++) { d = 'M0 ' + (8 + k * 8); for (var x = 0; x < 100; x += 6) d += 'q1.5 ' + (k % 2 ? -2.4 : -3) + ' 3 0t3 0'; l += '<path d="' + d + '"/>'; }
    return '<span class="pf"></span><span class="il"><b>S</b></span><span class="sc"><svg viewBox="0 0 100 40" preserveAspectRatio="none" fill="none" stroke="#3a2410" stroke-width=".9" stroke-opacity=".55" vector-effect="non-scaling-stroke">' + l + '</svg><i class="cv"></i></span>' +
      '<span class="ql"><svg viewBox="0 0 20 44"><path d="M3 43L14 6C15 3 18 1 19 1C19 4 18 9 15 13C13 16 10 20 8 24Z" fill="#f4ecdc" stroke="#8a7a5a" stroke-width=".6"/><path d="M3 43L13 10" stroke="#8a7a5a" stroke-width=".7"/><path d="M2.4 44L4 39" stroke="#1a1008" stroke-width="1.4"/></svg></span><span class="ws"></span>';
  })();
  var BOOK_SVG = '<svg viewBox="0 0 80 52"><path d="M40 12C30 6 14 6 2 10V48C14 44 30 44 40 50C50 44 66 44 78 48V10C66 6 50 6 40 12Z" fill="#5a1a1a"/><path d="M40 10C30 4 16 4 5 8V45C16 41 30 41 40 46Z" fill="url(#rwg-page)"/>' +
    '<path d="M40 10C50 4 64 4 75 8V45C64 41 50 41 40 46Z" fill="url(#rwg-page)"/><path d="M40 10V46" stroke="#8a6a3a" stroke-width=".8"/>' +
    '<g stroke="#6a4a2a" stroke-opacity=".45" stroke-width=".7" fill="none"><path d="M10 14q12-3 24 1M10 19q12-3 24 1M10 24q12-3 24 1M10 29q12-3 24 1M10 34q12-3 24 1"/><circle cx="58" cy="22" r="8"/><path d="M52 22h12M58 16v12M53 17l10 10M63 17l-10 10"/><path d="M48 35q10-3 22 1M48 39q10-3 22 1"/></g>' +
    '<path d="M2 10L5 8M78 10L75 8M2 48L5 45M78 48L75 45" stroke="#e8b84a" stroke-width="1.6"/></svg>';
  /* ---------- Eternal Paradox: Reality Breaker (Legacy: the 0.1% prize of the Chronos spin) ----------
     One 28 s clock, so the theme's own page can pause it, replay it and jump in it:
        0 s  stillness: a deep sky with a ringed planet, a moon, a far galaxy, glints and rainbow meteors
        4 s  first fracture: something strikes the glass of the sky; cracks run out from the point in three waves
        9 s  beyond the veil: the shards drift apart and another universe shines through every vein
       19 s  shatter: the whole sky bursts towards you in 3D round a turning vortex, splinters flying
       23 s  reconstruction: every shard flies back into its place; the seams flash and heal
     Each cycle shows the next universe behind the glass (four realms, 112 s). The glass is a spider-web of shards cut round
     the point of impact (clip-path polygons), each holding its own copy of the sky; only transforms and opacity move. */
  var PX_T = 28, PX_REALMS = [['I', 'Ember rift'], ['II', 'Aurora sea'], ['III', 'Clockwork cosmos'], ['IV', 'Prism void']];
  var PX_PH = [[0, 'Stillness'], [4, 'First fracture'], [9, 'Beyond the veil'], [19, 'Shatter'], [23, 'Reconstruction']];
  var PX_I = [61, 37], pxGeoC = null;
  function pxP(t) { return (t / PX_T * 100).toFixed(3) + '%'; }
  function pxF(v) { return (+v).toFixed(2); }
  function pxClip(poly, lo, hi) {   // a polygon cut to the box lo..hi (Sutherland-Hodgman)
    [[0, lo, 1], [0, hi, -1], [1, lo, 1], [1, hi, -1]].forEach(function (e) {
      var out = [], ax = e[0], v = e[1], sg = e[2], i, p, q, ip, iq, t;
      for (i = 0; i < poly.length; i++) {
        p = poly[i]; q = poly[(i + 1) % poly.length];
        ip = (p[ax] - v) * sg >= 0; iq = (q[ax] - v) * sg >= 0;
        if (ip) out.push(p);
        if (ip !== iq) { t = (v - p[ax]) / (q[ax] - p[ax]); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
      }
      poly = out;
    });
    return poly;
  }
  function pxGeo() {   // the glass: radial cracks from the point of impact, crossed by rings of cracks; some shards are merged
    if (pxGeoC) return pxGeoC;
    rnd7.s = 1717;
    var I = PX_I, N = 8, RR = [9, 21, 37, 60, 150], th = [], P = [], M = [], spans = [], cells = [], segs = [], k, j, b;
    var pt = function (a, r) { return [I[0] + Math.cos(a) * r, I[1] + Math.sin(a) * r * 1.1]; };
    for (k = 0; k < N; k++) th.push((k + (rnd7() - .5) * .5) / N * Math.PI * 2 - 1.9);
    for (j = 0; j < RR.length; j++) {
      P.push([]); M.push([]);
      for (k = 0; k < N; k++) P[j].push(pt(th[k] + (rnd7() - .5) * .14, RR[j] * (.88 + rnd7() * .24)));
      for (k = 0; k < N; k++) M[j].push(pt((th[k] + (k === N - 1 ? th[0] + Math.PI * 2 : th[k + 1])) / 2 + (rnd7() - .5) * .1, RR[j] * (.84 + rnd7() * .32)));
    }
    for (b = 0; b < RR.length; b++) {
      var pm = [0, 0, .3, .45, .6][b], sp = [], cur = [0, 0];
      for (k = 1; k < N; k++) { if (cur[1] - cur[0] < 2 && rnd7() < pm) cur[1] = k; else { sp.push(cur); cur = [k, k]; } }
      sp.push(cur); spans.push(sp);
    }
    for (b = 0; b < RR.length; b++) spans[b].forEach(function (s) {
      var poly = [], kk, nx = (s[1] + 1) % N;
      if (!b) poly.push(I.slice());
      else { for (kk = s[0]; kk <= s[1]; kk++) poly.push(P[b - 1][kk], M[b - 1][kk]); poly.push(P[b - 1][nx]); }
      poly.push(P[b][nx]);
      for (kk = s[1]; kk >= s[0]; kk--) poly.push(M[b][kk], P[b][kk]);
      poly = pxClip(poly, -1, 101);
      if (poly.length > 2) cells.push({ b: b, poly: poly });
      segs.push([b ? P[b - 1][s[0]] : I, P[b][s[0]]]);   // the radial crack where this shard starts
      if (b && b < 4) {   // and a hairline spur off it
        var a = P[b - 1][s[0]], z = P[b][s[0]], u = .3 + rnd7() * .4, o = [a[0] + (z[0] - a[0]) * u, a[1] + (z[1] - a[1]) * u], ang = Math.atan2(z[1] - a[1], z[0] - a[0]) + (rnd7() < .5 ? -1 : 1) * (.45 + rnd7() * .4), L = 1.8 + rnd7() * 3.4;
        segs.push([o, [o[0] + Math.cos(ang) * L, o[1] + Math.sin(ang) * L], [o[0] + Math.cos(ang + .3) * L * 1.6, o[1] + Math.sin(ang + .3) * L * 1.6]]);
      }
    });
    for (j = 0; j < RR.length - 1; j++) for (k = 0; k < N; k++) segs.push([P[j][k], M[j][k], P[j][(k + 1) % N]]);
    var shards = cells.map(function (c) {
      var p = c.poly, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, cx = 0, cy = 0;
      p.forEach(function (q) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); cx += q[0]; cy += q[1]; });
      cx /= p.length; cy /= p.length;
      var dx = cx - I[0], dy = cy - I[1], dl = Math.sqrt(dx * dx + dy * dy) || 1, push = [1, 1.5, 2.1, 2.7, 3.2][c.b], far = 60 + rnd7() * 60;
      dx /= dl; dy /= dl;
      return { b: c.b, poly: p, x: x0, y: y0, w: x1 - x0, h: y1 - y0, cx: cx, cy: cy, sc: [.8, .89, .93, .95, .96][c.b], tx: dx * push, ty: dy * push * 1.1,
        bx: dx * far + (rnd7() - .5) * 30, by: dy * far + (rnd7() - .5) * 30, bz: 120 + rnd7() * 620, rx: (rnd7() - .5) * 240, ry: (rnd7() - .5) * 240, rz: (rnd7() - .5) * 200 };
    });
    segs = segs.map(function (s) { var a = s[0], z = s[s.length - 1], mx = (a[0] + z[0]) / 2 - I[0], my = (a[1] + z[1]) / 2 - I[1], d = Math.sqrt(mx * mx + my * my); return { d: 'M' + s.map(function (q) { return pxF(q[0]) + ' ' + pxF(q[1]); }).join('L'), g: d < 15 ? 0 : d < 33 ? 1 : 2 }; });
    return (pxGeoC = { segs: segs, shards: shards });
  }
  function pxSpiral(a0, turns, r0, k, n) { var d = '', i, t, r; for (i = 0; i <= n; i++) { t = i / n * turns * Math.PI * 2; r = r0 * Math.exp(k * t); d += (i ? 'L' : 'M') + pxF(Math.cos(a0 + t) * r) + ' ' + pxF(Math.sin(a0 + t) * r); } return d; }
  function pxArm(a0, r0, k, turns, w0, n) {   // a spiral arm as a filled band that tapers to its tip
    var L = [], R = [], i, t, r, a, w;
    for (i = 0; i <= n; i++) {
      t = i / n * turns * Math.PI * 2; r = r0 * Math.exp(k * t); a = a0 + t; w = w0 * r * (1 - i / n * .75);
      L.push(pxF(Math.cos(a) * (r - w)) + ' ' + pxF(Math.sin(a) * (r - w))); R.push(pxF(Math.cos(a) * (r + w)) + ' ' + pxF(Math.sin(a) * (r + w)));
    }
    return 'M' + L.join('L') + 'L' + R.reverse().join('L') + 'Z';
  }
  function pxGear(n, R, Rr) {   // a gear's toothed outline round 0 0
    var d = '', i, a, st = Math.PI * 2 / n, f = function (r, a) { return pxF(Math.cos(a) * r) + ' ' + pxF(Math.sin(a) * r); };
    for (i = 0; i < n; i++) { a = i * st; d += (i ? 'L' : 'M') + f(Rr, a - st * .3) + 'L' + f(R, a - st * .16) + 'L' + f(R, a + st * .16) + 'L' + f(Rr, a + st * .3) + 'A' + Rr + ' ' + Rr + ' 0 0 1 ' + f(Rr, a + st * .7); }
    return d + 'Z';
  }
  function pxGearSvg(n, spokes, app) {   // a gold gear: teeth, a rim with engraved ticks, windows between the spokes, a hub with rivets (app: the app's own gold gradients)
    var G1 = app ? 'rwg-gold' : 'pxg-gold', G2 = app ? 'rwg-gold2' : 'pxg-gold2', f = function (r, a) { return pxF(Math.cos(a) * r) + ' ' + pxF(Math.sin(a) * r); }, s = Math.PI * 2 / spokes, win = '', tk = '', rv = '', k;
    for (k = 0; k < spokes; k++) { var a0 = k * s + .16, a1 = (k + 1) * s - .16; win += 'M' + f(70, a0) + 'A70 70 0 0 1 ' + f(70, a1) + 'L' + f(27, a1 - .2) + 'A27 27 0 0 0 ' + f(27, a0 + .2) + 'Z'; }
    for (k = 0; k < n * 2; k++) tk += 'M' + f(80.5, k * Math.PI / n) + 'L' + f(84, k * Math.PI / n);
    for (k = 0; k < 8; k++) rv += '<circle cx="' + pxF(Math.cos(k * Math.PI / 4 + .39) * 19) + '" cy="' + pxF(Math.sin(k * Math.PI / 4 + .39) * 19) + '" r="1.9" fill="url(#' + G1 + ')" stroke="#4a2c04" stroke-width=".6"/>';
    return '<svg viewBox="-100 -100 200 200"><circle r="99" fill="#ffcf6a" opacity=".06"/><path d="' + pxGear(n, 96, 86) + win + '" style="fill:url(#' + G1 + ')" fill-rule="evenodd" stroke="#4a2c04" stroke-width="1.3"/>' +
      '<path d="' + win + '" fill="none" stroke="#fff0c0" stroke-opacity=".5" stroke-width="1"/><circle r="78" fill="none" stroke="#5a3606" stroke-width="2.2"/><circle r="75.5" fill="none" stroke="#fff3c8" stroke-opacity=".45" stroke-width=".8"/>' +
      '<path d="' + tk + '" stroke="#5a3606" stroke-width="1" stroke-opacity=".7"/><circle r="27" fill="url(#' + G2 + ')" stroke="#4a2c04" stroke-width="1.2"/><circle r="15" fill="url(#' + G1 + ')" stroke="#5a3606" stroke-width=".8"/>' + rv +
      '<circle r="5.5" fill="#2a1802"/><circle r="5.5" fill="none" stroke="#ffe7a0" stroke-opacity=".6" stroke-width=".7"/><path d="M-58 -60A84 84 0 0 1 40 -76" fill="none" stroke="#fffbe8" stroke-opacity=".55" stroke-width="2.4" stroke-linecap="round"/></svg>';
  }
  var PX_DEFS = '<svg class="px-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>' +
    '<radialGradient id="pxg-pl" cx="36%" cy="30%" r="78%"><stop offset="0" stop-color="#ffe6c4"/><stop offset=".26" stop-color="#f2a374"/><stop offset=".56" stop-color="#a8487a"/><stop offset=".84" stop-color="#3a1850"/><stop offset="1" stop-color="#1a0a2a"/></radialGradient>' +
    '<radialGradient id="pxg-plsh" cx="24%" cy="20%" r="92%"><stop offset=".46" stop-color="#0a0418" stop-opacity="0"/><stop offset=".8" stop-color="#0a0418" stop-opacity=".62"/><stop offset="1" stop-color="#05020c" stop-opacity=".94"/></radialGradient>' +
    '<radialGradient id="pxg-plg" r="50%"><stop offset=".5" stop-color="#ff9ad0" stop-opacity=".22"/><stop offset="1" stop-color="#ff9ad0" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="pxg-ring" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffd9f0" stop-opacity=".12"/><stop offset=".3" stop-color="#ffc9a0" stop-opacity=".9"/><stop offset=".55" stop-color="#d9a0ff" stop-opacity=".75"/><stop offset=".8" stop-color="#9ad0ff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity=".15"/></linearGradient>' +
    '<clipPath id="pxc-pl"><circle r="30"/></clipPath>' +
    '<radialGradient id="pxg-mo" cx="38%" cy="34%" r="70%"><stop offset="0" stop-color="#fbf7ff"/><stop offset=".55" stop-color="#bdb4d8"/><stop offset="1" stop-color="#4a4268"/></radialGradient>' +
    '<radialGradient id="pxg-mog" r="50%"><stop offset=".55" stop-color="#d8ccff" stop-opacity=".28"/><stop offset="1" stop-color="#d8ccff" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="pxg-gx" r="50%"><stop offset="0" stop-color="#fff8f0"/><stop offset=".16" stop-color="#ffd8f0" stop-opacity=".9"/><stop offset=".5" stop-color="#9a7bff" stop-opacity=".32"/><stop offset="1" stop-color="#4a3aa8" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="pxg-sun" cx="42%" cy="40%" r="62%"><stop offset="0" stop-color="#fff6cf"/><stop offset=".22" stop-color="#ffd36a"/><stop offset=".5" stop-color="#ff7d24"/><stop offset=".78" stop-color="#d22e0c"/><stop offset="1" stop-color="#6e0b05"/></radialGradient>' +
    '<radialGradient id="pxg-cor" r="50%"><stop offset=".84" stop-color="#ff9a3a" stop-opacity=".6"/><stop offset=".92" stop-color="#ff5a1a" stop-opacity=".2"/><stop offset="1" stop-color="#ff3a0a" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="pxg-limb" r="50%"><stop offset=".62" stop-color="#5a0000" stop-opacity="0"/><stop offset="1" stop-color="#4a0000" stop-opacity=".62"/></radialGradient>' +
    '<linearGradient id="pxg-prom" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe08a"/><stop offset=".55" stop-color="#ff6a1a"/><stop offset="1" stop-color="#ff2a0a" stop-opacity=".25"/></linearGradient>' +
    '<linearGradient id="pxg-lava" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset=".3" stop-color="#ffb02e"/><stop offset=".7" stop-color="#e8420c"/><stop offset="1" stop-color="#7a1204"/></linearGradient>' +
    '<linearGradient id="pxg-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c8"/><stop offset=".28" stop-color="#f4c552"/><stop offset=".55" stop-color="#b07a1c"/><stop offset=".78" stop-color="#e8b444"/><stop offset="1" stop-color="#7a4c0c"/></linearGradient>' +
    '<linearGradient id="pxg-gold2" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#6a3e08"/><stop offset=".5" stop-color="#c99030"/><stop offset="1" stop-color="#ffe7a0"/></linearGradient>' +
    '<linearGradient id="pxg-aur1" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#2ef6d2" stop-opacity="0"/><stop offset=".07" stop-color="#9affea" stop-opacity=".95"/><stop offset=".28" stop-color="#21d6c0" stop-opacity=".62"/><stop offset=".66" stop-color="#2a7dff" stop-opacity=".22"/><stop offset="1" stop-color="#7a5cff" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="pxg-aur2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#5a8bff" stop-opacity="0"/><stop offset=".08" stop-color="#b6c8ff" stop-opacity=".9"/><stop offset=".3" stop-color="#6a7dff" stop-opacity=".55"/><stop offset=".7" stop-color="#b05cff" stop-opacity=".2"/><stop offset="1" stop-color="#ff5ad0" stop-opacity="0"/></linearGradient>' +
    '<radialGradient id="pxg-vx" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="100"><stop offset="0" stop-color="#fff"/><stop offset=".1" stop-color="#e6d8ff"/><stop offset=".3" stop-color="#9b6bff"/><stop offset=".55" stop-color="#3ad1ff" stop-opacity=".75"/><stop offset=".8" stop-color="#ff5ad0" stop-opacity=".35"/><stop offset="1" stop-color="#ff5ad0" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="pxg-vx2" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="100"><stop offset="0" stop-color="#fff"/><stop offset=".2" stop-color="#ffd6f4"/><stop offset=".5" stop-color="#ff7ad8" stop-opacity=".6"/><stop offset="1" stop-color="#7a5cff" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="pxg-core" r="50%"><stop offset="0" stop-color="#fff"/><stop offset=".26" stop-color="#f4ecff"/><stop offset=".55" stop-color="#b48cff" stop-opacity=".62"/><stop offset="1" stop-color="#7a4cff" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="pxg-cry" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".3" stop-color="#ff9ad8" stop-opacity=".45"/><stop offset=".55" stop-color="#8ad8ff" stop-opacity=".4"/><stop offset=".8" stop-color="#b8ff9a" stop-opacity=".35"/><stop offset="1" stop-color="#ffe08a" stop-opacity=".5"/></linearGradient>' +
    '<radialGradient id="pxg-ga" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="78"><stop offset="0" stop-color="#fff"/><stop offset=".16" stop-color="#ffe2f6"/><stop offset=".42" stop-color="#ff86d6" stop-opacity=".85"/><stop offset=".75" stop-color="#8a6bff" stop-opacity=".5"/><stop offset="1" stop-color="#5a4cff" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="pxg-gb" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="80"><stop offset="0" stop-color="#fff"/><stop offset=".2" stop-color="#d6ecff"/><stop offset=".5" stop-color="#5ab0ff" stop-opacity=".7"/><stop offset="1" stop-color="#3a5cff" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="pxg-gh" r="50%"><stop offset="0" stop-color="#e8d8ff" stop-opacity=".55"/><stop offset=".35" stop-color="#a88cff" stop-opacity=".25"/><stop offset="1" stop-color="#6a4cff" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="pxg-gcore" r="50%"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#fff2fb"/><stop offset=".6" stop-color="#ffc4ec" stop-opacity=".55"/><stop offset="1" stop-color="#ff9ad8" stop-opacity="0"/></radialGradient>' +
    '</defs></svg>';
  var PX_BIGGAL = (function () {   // the bright spiral galaxy behind the great diagonal crack: two bright arms, two blue ones, dark dust lanes, clusters, a white heart
    var arms = '', dust = '', dots = '', k, a, r;
    rnd7.s = 71;
    for (k = 0; k < 2; k++) arms += '<path d="' + pxArm(k * Math.PI, 4, .3, 1.5, .24, 90) + '" fill="url(#pxg-ga)" opacity=".92"/>';
    for (k = 0; k < 2; k++) arms += '<path d="' + pxArm(k * Math.PI + .55, 5, .3, 1.25, .13, 70) + '" fill="url(#pxg-gb)" opacity=".8"/>';
    for (k = 0; k < 2; k++) dust += '<path d="' + pxSpiral(k * Math.PI + .25, 1.4, 5, .3, 90) + '" fill="none" stroke="#1a0a30" stroke-opacity=".5" stroke-width="2.4" stroke-linecap="round"/>';
    for (k = 0; k < 110; k++) { a = rnd7() * Math.PI * 2; r = 8 + Math.pow(rnd7(), .8) * 86; dots += '<circle cx="' + pxF(Math.cos(a) * r) + '" cy="' + pxF(Math.sin(a) * r) + '" r="' + pxF(.3 + rnd7() * 1.1) + '" fill="' + ['#fff', '#ffd6f2', '#cfe6ff', '#fff4d8'][k % 4] + '" opacity="' + pxF(.45 + rnd7() * .5) + '"/>'; }
    return '<svg viewBox="-100 -100 200 200"><circle r="100" fill="url(#pxg-gh)"/>' + arms + dust + dots + '<circle r="24" fill="url(#pxg-gcore)"/><circle r="7.5" fill="#fff"/></svg>';
  })();
  function pxWarp(n) {   // stars running backwards into the distance (time reversed): streaks falling in to a point
    var o = '', k;
    for (k = 0; k < n; k++) o += '<i style="transform:rotate(' + Math.round(rnd7() * 360) + 'deg)"><b style="width:' + pxF(4 + rnd7() * 9) + 'vmin;animation-duration:' + pxF(.75 + rnd7() * .65) + 's;animation-delay:-' + pxF(rnd7() * 1.4) + 's"></b></i>';
    return o;
  }
  var PX_PLANET = (function () {   // a ringed gas giant: banded clouds, a storm, a night side, a thin glowing air, five rings in front and behind
    var bands = '', ring = function (sw) { return [[40, 9.6, 2.6, '#f6c9a8', .55], [44.6, 10.7, 3.4, 'url(#pxg-ring)', .85], [49.4, 11.9, 1.8, '#d8b4ff', .6], [53.2, 12.8, 1.2, '#fff', .42], [56.4, 13.6, .7, '#9ad0ff', .55]].map(function (q) {
      return '<path d="M' + -q[0] + ' 0A' + q[0] + ' ' + q[1] + ' 0 0 ' + sw + ' ' + q[0] + ' 0" fill="none" stroke="' + q[3] + '" stroke-width="' + q[2] + '" opacity="' + q[4] + '"/>'; }).join(''); }, k, y;
    rnd7.s = 31;
    for (k = 0; k < 10; k++) { y = -31 + k * 6.6 + rnd7() * 2; bands += '<path d="M-34 ' + pxF(y) + 'Q-14 ' + pxF(y - 2 - rnd7() * 3) + ' 0 ' + pxF(y + 1) + 'T34 ' + pxF(y) + 'V' + pxF(y + 2 + rnd7() * 3.4) + 'Q14 ' + pxF(y + 5) + ' 0 ' + pxF(y + 3) + 'T-34 ' + pxF(y + 3) + 'Z" fill="' + ['#ffd2a8', '#b3567e', '#7a2e6e', '#f3a77a', '#5a2a7a'][k % 5] + '" opacity="' + pxF(.2 + rnd7() * .26) + '"/>'; }
    return '<svg viewBox="-62 -46 124 92"><circle r="44" fill="url(#pxg-plg)"/><g transform="rotate(-16)">' + ring(1) + '<circle r="30" fill="url(#pxg-pl)"/><g clip-path="url(#pxc-pl)">' + bands +
      '<ellipse cx="9" cy="8" rx="5.5" ry="2.6" fill="#ffe0c0" opacity=".55"/><ellipse cx="9" cy="8" rx="3" ry="1.3" fill="#c2507a" opacity=".6"/><path d="M-30 -2Q0 -6 30 -2" stroke="#fff" stroke-opacity=".12" stroke-width="1.2" fill="none"/></g>' +
      '<circle r="30" fill="url(#pxg-plsh)"/><circle r="30.5" fill="none" stroke="#ffc0e0" stroke-opacity=".38" stroke-width="1"/><path d="M-22 -20A30 30 0 0 1 4 -29.6" fill="none" stroke="#fff6ea" stroke-opacity=".6" stroke-width="1.2" stroke-linecap="round"/>' + ring(0) + '</g></svg>';
  })();
  var PX_MOON = '<svg viewBox="-12 -12 24 24"><circle r="11.5" fill="url(#pxg-mog)"/><circle r="7" fill="url(#pxg-mo)"/><circle cx="-2.4" cy="-1.6" r="1.4" fill="#8c84a8" opacity=".55"/><circle cx="1.8" cy="2.2" r="1.9" fill="#8c84a8" opacity=".45"/>' +
    '<circle cx="2.6" cy="-3" r=".8" fill="#8c84a8" opacity=".5"/><circle cx="-1" cy="4" r=".7" fill="#8c84a8" opacity=".5"/><path d="M3 -6.3A7 7 0 0 1 3 6.3A9 9 0 0 0 3 -6.3Z" fill="#1a1230" opacity=".55"/></svg>';
  var PX_GALAXY = (function () {
    var dots = '', k, a, r; rnd7.s = 53;
    for (k = 0; k < 40; k++) { a = rnd7() * Math.PI * 2; r = 6 + rnd7() * 34; dots += '<circle cx="' + pxF(Math.cos(a) * r) + '" cy="' + pxF(Math.sin(a) * r) + '" r="' + pxF(.4 + rnd7() * .7) + '" fill="#f4ecff" opacity="' + pxF(.4 + rnd7() * .5) + '"/>'; }
    return '<svg viewBox="-50 -30 100 60"><g transform="rotate(-22) scale(1 .42)"><circle r="46" fill="url(#pxg-gx)" opacity=".75"/><path d="' + pxSpiral(0, 1.25, 3, .3, 60) + 'M' + pxSpiral(Math.PI, 1.25, 3, .3, 60).slice(1) + '" fill="none" stroke="#e8d8ff" stroke-opacity=".55" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="' + pxSpiral(.35, 1.1, 3.4, .3, 50) + 'M' + pxSpiral(Math.PI + .35, 1.1, 3.4, .3, 50).slice(1) + '" fill="none" stroke="#ffb8e8" stroke-opacity=".3" stroke-width="1.2"/>' + dots + '<circle r="6" fill="#fff" opacity=".85"/><circle r="3" fill="#fff"/></g></svg>';
  })();
  var PX_SPARK = '<svg viewBox="-10 -10 20 20"><path d="M0 -10L1.6 -1.6L10 0L1.6 1.6L0 10L-1.6 1.6L-10 0L-1.6 -1.6Z" fill="#fff"/><circle r="2.4" fill="#fff"/></svg>';
  function pxSky() {   // the sky on the glass (the seal and every shard hold the same copy, so the cracks line up with the stars)
    return '<i class="px-st s1"></i><i class="px-st s2"></i><i class="px-st s3"></i><i class="px-gx">' + PX_GALAXY + '</i><i class="px-pl">' + PX_PLANET + '</i><i class="px-mo">' + PX_MOON + '</i>';
  }
  function pxRealms() {   // the four universes behind the glass; one shows per 28 s cycle
    var h = '', k, s, a, r;
    rnd7.s = 41;
    // I · Ember rift: a red giant with prominences, rivers of magma, embers rising through a burning sky
    var gr = '', prom = '';
    for (k = 0; k < 80; k++) { a = rnd7() * Math.PI * 2; r = Math.sqrt(rnd7()) * 172; gr += '<circle cx="' + pxF(200 + Math.cos(a) * r) + '" cy="' + pxF(200 + Math.sin(a) * r) + '" r="' + pxF(3 + rnd7() * 9) + '" fill="' + (rnd7() < .5 ? '#ffe7a0' : '#a8240a') + '" opacity="' + pxF(.1 + rnd7() * .16) + '"/>'; }
    [-2.3, -1.2, .2, 1.4, 2.6].forEach(function (al, i) {
      var c = function (an, rr) { return pxF(200 + Math.cos(an) * rr) + ' ' + pxF(200 + Math.sin(an) * rr); }, w = .07 + i % 2 * .05, hgt = 222 + (i * 17) % 40;
      prom += '<path d="M' + c(al - w, 180) + 'C' + c(al - w * 1.6, hgt + 18) + ' ' + c(al + w * 1.6, hgt + 18) + ' ' + c(al + w, 180) + '" fill="none" stroke="url(#pxg-prom)" stroke-width="' + (5 + i % 3 * 2) + '" stroke-linecap="round" opacity=".85"/>' +
        '<path d="M' + c(al - w * .5, 181) + 'C' + c(al - w, hgt) + ' ' + c(al + w, hgt) + ' ' + c(al + w * .5, 181) + '" fill="none" stroke="#fff1b0" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>';
    });
    var lava = '';
    [[150, 30, '#pxg-lava', 1], [230, 22, '#pxg-lava', .85], [300, 26, '#pxg-lava', .7]].forEach(function (L, i) {
      var top = [], bot = [], x, n = 64;
      for (k = 0; k <= n; k++) { x = k / n * 2000; top.push(pxF(x) + ' ' + pxF(L[0] + 26 * Math.sin(x / 1000 * Math.PI * 2 * (i + 1) + i) + 10 * Math.sin(x / 250 * Math.PI * 2 + i))); bot.push(pxF(x) + ' ' + pxF(L[0] + L[1] + 26 * Math.sin(x / 1000 * Math.PI * 2 * (i + 1) + i) + 6 * Math.sin(x / 500 * Math.PI * 2 + i * 2))); }
      lava += '<path d="M' + top.join('L') + 'L' + bot.reverse().join('L') + 'Z" fill="url(' + L[2] + ')" opacity="' + L[3] + '"/><path d="M' + top.join('L') + '" fill="none" stroke="#fff6c8" stroke-width="2" opacity=".7"/>';
      for (k = 0; k < 14; k++) { x = (k * 143 + i * 61) % 1000; lava += '<ellipse cx="' + x + '" cy="' + pxF(L[0] + L[1] * .55 + 26 * Math.sin(x / 1000 * Math.PI * 2 * (i + 1) + i)) + '" rx="' + (18 + k % 4 * 9) + '" ry="' + (3 + k % 3) + '" fill="#3a0802" opacity=".55"/>' +
        '<ellipse cx="' + (x + 1000) + '" cy="' + pxF(L[0] + L[1] * .55 + 26 * Math.sin((x + 1000) / 1000 * Math.PI * 2 * (i + 1) + i)) + '" rx="' + (18 + k % 4 * 9) + '" ry="' + (3 + k % 3) + '" fill="#3a0802" opacity=".55"/>'; }
    });
    var em = '';
    for (k = 0; k < 22; k++) { s = .5 + rnd7() * 1.1; em += '<i style="left:' + pxF(rnd7() * 100) + '%;width:' + pxF(s) + 'vmin;height:' + pxF(s) + 'vmin;animation-duration:' + pxF(7 + rnd7() * 8) + 's,' + pxF(1.2 + rnd7() * 1.6) + 's;animation-delay:-' + pxF(rnd7() * 14) + 's,-' + pxF(rnd7() * 2) + 's"></i>'; }
    h += '<div class="px-rm r0"><i class="px-sky"></i><i class="px-e-sun"><svg viewBox="0 0 400 400"><circle cx="200" cy="200" r="200" fill="url(#pxg-cor)"/>' + prom + '<circle cx="200" cy="200" r="182" fill="url(#pxg-sun)"/>' + gr +
      '<circle cx="150" cy="242" r="12" fill="#4a0a04" opacity=".5"/><circle cx="150" cy="242" r="6" fill="#200402" opacity=".7"/><circle cx="248" cy="150" r="7" fill="#4a0a04" opacity=".5"/><circle cx="248" cy="150" r="3.4" fill="#200402" opacity=".7"/>' +
      '<circle cx="200" cy="200" r="182" fill="url(#pxg-limb)"/><path d="M78 120A140 140 0 0 1 190 60" fill="none" stroke="#fff6cf" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/></svg></i>' +
      '<i class="px-e-glow"></i><i class="px-e-lava"><svg viewBox="0 0 2000 340" preserveAspectRatio="none">' + lava + '</svg></i><div class="px-e-em">' + em + '</div></div>';
    // II · Aurora sea: curtains of green and blue light over a dark sea, ripples of light spreading on the water, a few stars
    var aur = function (ribs) {
      var o = '';
      ribs.forEach(function (R, i) {
        var top = [], bot = [], rays = '', x, yb, n = 100;
        for (k = 0; k <= n; k++) { x = k / n * 2000; yb = R[0] + R[1] * Math.sin(x / 1000 * Math.PI * 2 + R[3]) + R[1] * .4 * Math.sin(x / 500 * Math.PI * 2 + R[3] * 2); bot.push(pxF(x) + ' ' + pxF(yb)); top.push(pxF(x) + ' ' + pxF(yb - R[2] - R[2] * .25 * Math.sin(x / 250 * Math.PI * 2 + R[3] + 1))); }
        for (x = 0; x <= 2000; x += 9) { yb = R[0] + R[1] * Math.sin(x / 1000 * Math.PI * 2 + R[3]) + R[1] * .4 * Math.sin(x / 500 * Math.PI * 2 + R[3] * 2); rays += 'M' + x + ' ' + pxF(yb - 2) + 'V' + pxF(yb - R[2] * (.45 + ((x * 7 + i * 13) % 50) / 80)); }
        o += '<path d="M' + top.join('L') + 'L' + bot.reverse().join('L') + 'Z" fill="url(#' + R[4] + ')"/><path d="' + rays + '" stroke="#d8fff6" stroke-opacity=".13" stroke-width="2.2"/><path d="M' + bot.slice().reverse().join('L') + '" fill="none" stroke="#e8fffa" stroke-opacity=".75" stroke-width="2.2"/>';
      });
      return '<svg viewBox="0 0 2000 600" preserveAspectRatio="none">' + o + '</svg>';
    };
    var tw = '';
    for (k = 0; k < 14; k++) tw += '<i style="left:' + pxF(rnd7() * 100) + '%;top:' + pxF(rnd7() * 46) + '%;animation-duration:' + pxF(2 + rnd7() * 3) + 's;animation-delay:-' + pxF(rnd7() * 4) + 's"></i>';
    var sea = '';
    for (k = 0; k < 46; k++) { var sx = (k * 97) % 1000, sy = 20 + (k * 37) % 300, sw = 30 + (k * 53) % 120; sea += 'M' + sx + ' ' + sy + 'h' + sw + 'M' + (sx + 1000) + ' ' + sy + 'h' + sw; }
    h += '<div class="px-rm r1"><i class="px-sky"></i><div class="px-a-tw">' + tw + '</div><i class="px-a-b1">' + aur([[330, 60, 230, 0, 'pxg-aur1'], [400, 40, 180, 2.1, 'pxg-aur1']]) + '</i><i class="px-a-b2">' + aur([[290, 70, 210, 1, 'pxg-aur2'], [360, 46, 160, 3.3, 'pxg-aur2']]) + '</i>' +
      '<i class="px-a-sea"><svg viewBox="0 0 2000 340" preserveAspectRatio="none"><path d="' + sea + '" stroke="#7affe6" stroke-opacity=".35" stroke-width="2.4" stroke-linecap="round"/></svg></i>' +
      '<div class="px-a-rp"><i></i><i></i><i></i><i></i></div></div>';
    // III · Clockwork cosmos: great gold gears turning in a bronze dark, a dial of Roman numerals turning back, hands running backwards, gold dust
    var dial = '', nums = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'], mo = '';
    for (k = 0; k < 60; k++) { a = k * Math.PI / 30; dial += '<path d="M' + pxF(Math.sin(a) * 90) + ' ' + pxF(-Math.cos(a) * 90) + 'L' + pxF(Math.sin(a) * (k % 5 ? 86 : 82)) + ' ' + pxF(-Math.cos(a) * (k % 5 ? 86 : 82)) + '" stroke="#ffd98a" stroke-width="' + (k % 5 ? .6 : 1.4) + '"/>'; }
    nums.forEach(function (n, i) { dial += '<text transform="rotate(' + i * 30 + ') translate(0 -70)" text-anchor="middle" font-size="10" font-family="Georgia, serif" fill="#ffdc8a">' + n + '</text>'; });
    for (k = 0; k < 18; k++) { s = .3 + rnd7() * .6; mo += '<i style="left:' + pxF(rnd7() * 100) + '%;top:' + pxF(rnd7() * 100) + '%;width:' + pxF(s) + 'vmin;height:' + pxF(s) + 'vmin;animation-duration:' + pxF(6 + rnd7() * 6) + 's;animation-delay:-' + pxF(rnd7() * 10) + 's"></i>'; }
    h += '<div class="px-rm r2"><i class="px-sky"></i><i class="px-c-beam"></i><i class="px-c-dial"><svg viewBox="-100 -100 200 200"><circle r="96" fill="none" stroke="#ffd98a" stroke-width="1.6"/><circle r="92" fill="none" stroke="#ffd98a" stroke-width=".5"/><circle r="58" fill="none" stroke="#ffd98a" stroke-width=".8" stroke-dasharray="2 4"/>' + dial + '</svg></i>' +
      '<i class="px-c-g g1">' + pxGearSvg(28, 6) + '</i><i class="px-c-g g2">' + pxGearSvg(18, 5) + '</i><i class="px-c-g g3">' + pxGearSvg(12, 4) + '</i><i class="px-c-g g4">' + pxGearSvg(10, 3) + '</i>' +
      '<i class="px-c-h hr"><svg viewBox="-10 -100 20 200"><path d="M0 -46L4 -8L0 6L-4 -8Z" fill="url(#pxg-gold)" stroke="#4a2c04" stroke-width=".8"/></svg></i><i class="px-c-h mn"><svg viewBox="-10 -100 20 200"><path d="M0 -74L2.6 -6L0 10L-2.6 -6Z" fill="url(#pxg-gold)" stroke="#4a2c04" stroke-width=".8"/><circle r="4" fill="url(#pxg-gold2)"/></svg></i>' +
      '<div class="px-c-mo">' + mo + '</div></div>';
    // IV · Prism void: rays of split light, a turning ring of colour, crystals of glass floating and turning, a band of rainbow sliding past
    var cr = '';
    [[12, 18, 15], [72, 12, 11], [30, 62, 18], [84, 58, 14], [54, 30, 9], [8, 78, 10], [62, 80, 12]].forEach(function (c, i) {
      cr += '<i class="px-p-cr" style="left:' + c[0] + '%;top:' + c[1] + '%;width:' + c[2] + 'vmin;height:' + pxF(c[2] * 2) + 'vmin;animation-duration:' + (9 + i * 1.7) + 's;animation-delay:-' + i * 2.3 + 's"><svg viewBox="-30 -60 60 120">' +
        '<path d="M0 -58L22 -30V30L0 58L-22 30V-30Z" fill="url(#pxg-cry)" stroke="#fff" stroke-opacity=".75" stroke-width="1"/><path d="M0 -58V58M-22 -30L0 -16L22 -30M-22 30L0 16L22 30M0 -16V16" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".8"/>' +
        '<path d="M-22 -30L0 -16V16L-22 30Z" fill="#ff9ad8" opacity=".22"/><path d="M22 -30L0 -16V16L22 30Z" fill="#8ad8ff" opacity=".25"/><path d="M-12 -40L-4 -24" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/></svg></i>';
    });
    var ringS = '';
    ['#ff5a6a', '#ffb02e', '#ffe85a', '#5aff9a', '#3ad1ff', '#7a5cff', '#e05aff'].forEach(function (c, i) { ringS += '<circle r="' + (86 - i * 3.2) + '" fill="none" stroke="' + c + '" stroke-width="2.4" stroke-dasharray="' + (30 + i * 9) + ' ' + (14 + i * 5) + '" stroke-dashoffset="' + i * 23 + '" opacity=".7"/>'; });
    h += '<div class="px-rm r3"><i class="px-sky"></i><i class="px-p-ray"></i><i class="px-p-ring"><svg viewBox="-100 -100 200 200">' + ringS + '<circle r="60" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width=".6" stroke-dasharray="1 3"/></svg></i><i class="px-p-bnd"></i>' + cr + '</div>';
    return h;
  }
  function pxVortex() {   // the core between the universes: two sets of spiral arms turning against each other round a white heart
    var A = '', B = '', k;
    for (k = 0; k < 6; k++) A += '<path d="' + pxArm(k * Math.PI / 3, 5, .2, 1.45, .2, 70) + '" fill="url(#pxg-vx)" opacity=".8"/>';
    for (k = 0; k < 4; k++) B += '<path d="' + pxArm(k * Math.PI / 2 + .4, 4, .26, 1.05, .14, 60) + '" fill="url(#pxg-vx2)" opacity=".7"/>';
    return '<div class="px-vx"><i class="v0"></i><i class="v1"><svg viewBox="-100 -100 200 200">' + A + '</svg></i><i class="v2"><svg viewBox="-100 -100 200 200">' + B + '</svg></i><i class="v4">' + pxWarp(26) + '</i><i class="v3"><svg viewBox="-50 -50 100 100"><circle r="50" fill="url(#pxg-core)"/><circle r="9" fill="#fff"/></svg></i></div>';
  }
  TLAYER.paradox = function () {
    var g = pxGeo(), sky = pxSky(), css = '', sh = '', rim = '', cr = ['', '', ''], db = '', gl = '', k;
    g.shards.forEach(function (s, i) {
      var cl = s.poly.map(function (q) { return pxF((q[0] - s.x) / s.w * 100) + '% ' + pxF((q[1] - s.y) / s.h * 100) + '%'; }).join(',');
      sh += '<i class="px-sh" style="left:' + pxF(s.x) + '%;top:' + pxF(s.y) + '%;width:' + pxF(s.w) + '%;height:' + pxF(s.h) + '%;clip-path:polygon(' + cl + ');-webkit-clip-path:polygon(' + cl + ');transform-origin:' +
        pxF((s.cx - s.x) / s.w * 100) + '% ' + pxF((s.cy - s.y) / s.h * 100) + '%;animation-name:pxs' + i + '"><b class="px-art" style="left:' + pxF(-s.x / s.w * 100) + '%;top:' + pxF(-s.y / s.h * 100) + '%;width:' + pxF(10000 / s.w) + '%;height:' + pxF(10000 / s.h) + '%">' + sky + '</b></i>';
      var V = 'translate3d(' + pxF(s.tx / s.w * 100) + '%,' + pxF(s.ty / s.h * 100) + '%,0) rotateX(0deg) rotateY(0deg) rotateZ(0deg) scale(' + s.sc + ')',
        B = 'translate3d(' + pxF(s.bx / s.w * 100) + '%,' + pxF(s.by / s.h * 100) + '%,' + Math.round(s.bz) + 'px) rotateX(' + Math.round(s.rx) + 'deg) rotateY(' + Math.round(s.ry) + 'deg) rotateZ(' + Math.round(s.rz) + 'deg) scale(' + s.sc + ')',
        t0 = 9 + s.b * .35, tb = 19 + s.b * .07, tr = 22.8 + s.b * .1, ta = 25.1 + s.b * .26;
      css += '@keyframes pxs' + i + '{0%,' + pxP(t0) + '{transform:none;opacity:1;animation-timing-function:cubic-bezier(.45,0,.2,1)}' + pxP(12.4) + ',' + pxP(tb) + '{transform:' + V + ';opacity:1;animation-timing-function:cubic-bezier(.1,.68,.25,1)}' +
        pxP(tb + 1.3) + '{opacity:.85}' + pxP(tb + 2.3) + ',' + pxP(tr) + '{transform:' + B + ';opacity:0;animation-timing-function:cubic-bezier(.55,0,.22,1)}' + pxP(tr + .6) + '{opacity:1}' + pxP(ta) + ',100%{transform:none;opacity:1}}';
      rim += 'M' + s.poly.map(function (q) { return pxF(s.cx + s.tx + (q[0] - s.cx) * s.sc) + ' ' + pxF(s.cy + s.ty + (q[1] - s.cy) * s.sc); }).join('L') + 'Z';
    });
    g.segs.forEach(function (s) { cr[s.g] += s.d; });
    rnd7.s = 97;
    for (k = 0; k < 26; k++) {   // splinters: out from the point at the shatter, back in at the rebuild
      var a = rnd7() * Math.PI * 2, d = 30 + rnd7() * 60, rz = Math.round((rnd7() - .5) * 900), dx = pxF(Math.cos(a) * d), dy = pxF(Math.sin(a) * d);
      db += '<i class="px-db" style="animation-name:pxd' + k + ';width:' + pxF(.8 + rnd7() * 1.4) + 'vmin;height:' + pxF(2.4 + rnd7() * 3.2) + 'vmin"></i>';
      css += '@keyframes pxd' + k + '{0%,67.9%{transform:translate(0,0) rotate(0deg) scale(.2);opacity:0}68.3%{opacity:1}' + pxP(19 + 1.2 + rnd7() * .8) + '{opacity:.9}' + pxP(21.6) + ',' + pxP(23.2) + '{transform:translate(' + dx + 'vmax,' + dy + 'vmax) rotate(' + rz + 'deg) scale(1);opacity:0}' +
        pxP(23.6) + '{opacity:.85}' + pxP(25.4) + ',100%{transform:translate(0,0) rotate(0deg) scale(.3);opacity:0}}';
    }
    for (k = 0; k < 9; k++) gl += '<i style="left:' + pxF(4 + rnd7() * 92) + '%;top:' + pxF(4 + rnd7() * 88) + '%;width:' + pxF(1.6 + rnd7() * 2.4) + 'vmin;height:' + pxF(1.6 + rnd7() * 2.4) + 'vmin;animation-duration:' + pxF(2.6 + rnd7() * 2.6) + 's;animation-delay:-' + pxF(rnd7() * 5) + 's">' + PX_SPARK + '</i>';
    css += '.tl-paradox .px-st.s1{box-shadow:' + starField(150, ['#fff', '#e8e2ff', '#d8e6ff']) + '}.tl-paradox .px-st.s2{box-shadow:' + starField(110, ['#fff', '#ffd8f0', '#d0f0ff']) + '}.tl-paradox .px-st.s3{box-shadow:' + starField(36, ['#fff', '#fff6d8']) + '}';
    var J = [[-2, 74]], jd, jA, jB, jl, edge, fl = '';
    for (k = 1; k < 9; k++) J.push([-2 + k * 13 + (rnd7() - .5) * 4, 74 - k * 6.5 + (rnd7() - .5) * 6]);
    J.push([102, 22]);
    jd = J.map(function (q) { return pxF(q[0]) + '% ' + pxF(q[1]) + '%'; });
    jA = '-2% -2%,102% -2%,' + jd.slice().reverse().join(','); jB = jd.join(',') + ',102% 102%,-2% 102%';
    jl = 'M' + J.map(function (q) { return pxF(q[0]) + ' ' + pxF(q[1]); }).join('L');
    edge = '<svg class="px-jwe" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="' + jl + '" fill="none" stroke="#b08cff" stroke-opacity=".6" stroke-width="12" vector-effect="non-scaling-stroke"/><path d="' + jl + '" fill="none" stroke="#f4eeff" stroke-width="3.4" vector-effect="non-scaling-stroke"/></svg>';
    for (k = 0; k < 11; k++) {   // flakes of the sky coming loose, rising, crumbling into stardust
      var fp = [[50, 0], [100, 40 + rnd7() * 30], [20 + rnd7() * 30, 100], [0, 30 + rnd7() * 30]].map(function (q) { return pxF(q[0]) + '% ' + pxF(q[1]) + '%'; }).join(','), fs = 1 + rnd7() * 1.8;
      fl += '<i style="left:' + pxF(6 + rnd7() * 88) + '%;top:' + pxF(30 + rnd7() * 66) + '%;animation-duration:' + pxF(9 + rnd7() * 7) + 's;animation-delay:-' + pxF(rnd7() * 14) + 's"><b style="width:' + pxF(fs) + 'vmin;height:' + pxF(fs * (.8 + rnd7() * .6)) + 'vmin;clip-path:polygon(' + fp + ');-webkit-clip-path:polygon(' + fp + ')"></b><u></u></i>';
    }
    var reveal = '<div class="px-ur"><i class="px-ur-gx"><b><span>' + PX_BIGGAL + '</span></b></i><i class="px-ur-rw">' + pxWarp(30) + '</i></div>' +
      '<i class="px-jw a" style="clip-path:polygon(' + jA + ');-webkit-clip-path:polygon(' + jA + ')"><b class="px-art px-full">' + sky + '</b>' + edge + '</i>' +
      '<i class="px-jw b" style="clip-path:polygon(' + jB + ');-webkit-clip-path:polygon(' + jB + ')"><b class="px-art px-full">' + sky + '</b>' + edge + '</i>' +
      '<svg class="px-urf" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="' + jl + '" fill="none" stroke="#c8b0ff" stroke-opacity=".5" stroke-width="16" vector-effect="non-scaling-stroke"/><path d="' + jl + '" fill="none" stroke="#fff" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>';
    var crk = function (i) { return '<svg class="px-cr c' + i + '" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="' + cr[i] + '" fill="none" stroke="#9a7bff" stroke-opacity=".35" stroke-width="7" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<path d="' + cr[i] + '" fill="none" stroke="#d6c8ff" stroke-width="2.4" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/><path d="' + cr[i] + '" fill="none" stroke="#fff" stroke-width="1" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>'; };
    return '<style>' + css + '</style>' + PX_DEFS + '<i class="px-clk"></i><div class="px-realms">' + pxRealms() + '</div>' + pxVortex() +
      '<div class="px-glass"><svg class="px-rim" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="' + rim + '" fill="none" stroke="#9a6bff" stroke-opacity=".38" stroke-width="9" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>' +
      '<path d="' + rim + '" fill="none" stroke="#d2c2ff" stroke-width="2.8" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>' +
      '<svg class="px-rimf" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="' + rim + '" fill="none" stroke="#c9a8ff" stroke-opacity=".55" stroke-width="16" vector-effect="non-scaling-stroke" stroke-linejoin="round"/><path d="' + rim + '" fill="none" stroke="#fff" stroke-width="4" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>' +
      '<div class="px-shs" style="left:0;top:0;width:100%;height:100%;perspective:1100px;perspective-origin:var(--pxx) var(--pxy)">' + sh + '</div><b class="px-seal">' + sky + '</b>' + reveal + crk(0) + crk(1) + crk(2) +   // the shards in one box that is drawn only while they can be seen
      '<svg class="px-crf" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="' + cr.join('') + '" fill="none" stroke="#c9a8ff" stroke-opacity=".6" stroke-width="14" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/><path d="' + cr.join('') + '" fill="none" stroke="#fff" stroke-width="3.6" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/></svg></div>' +
      '<div class="px-gl">' + gl + '</div><div class="px-fl">' + fl + '</div><i class="px-me m0"><b></b></i><i class="px-me m1"><b></b></i><i class="px-me m2"><b></b></i>' +
      '<div class="px-hit"><i class="px-if"></i><i class="px-sw"></i><i class="px-sw w2"></i>' + db + '</div><i class="px-sf"></i>';
  };
  /* ---------- Chronos (the limited event, 2026-11-26): the looks of the Fractured Timeline ----------
     One clock dial drawn once (CH_FACE) and used everywhere: the app theme's broken cosmic clock, the profile theme, the frame,
     the pocket watch, the opening and the card animation. Paths are filled through style="" so the openings' own
     ".splash path { fill: none }" rule leaves them alone. */
  var CH_FACE = (function () {   // the dial: a knurled gold bezel, a midnight face with stars and a nebula, a guilloche rosette, sixty ticks, Roman numerals, a sub-dial, a star window, the glass's glare
    var t = '', T = '', n = '', ros = '', st = '', sub = '', kn = '', k, a, r;
    for (k = 0; k < 60; k++) { a = k * Math.PI / 30; (k % 5 ? function (d) { t += d; } : function (d) { T += d; })('M' + pxF(Math.sin(a) * 85) + ' ' + pxF(-Math.cos(a) * 85) + 'L' + pxF(Math.sin(a) * (k % 5 ? 81 : 76)) + ' ' + pxF(-Math.cos(a) * (k % 5 ? 81 : 76))); }
    for (k = 0; k < 120; k++) { a = k * Math.PI / 60; kn += 'M' + pxF(Math.sin(a) * 95.5) + ' ' + pxF(-Math.cos(a) * 95.5) + 'L' + pxF(Math.sin(a) * 98.4) + ' ' + pxF(-Math.cos(a) * 98.4); }
    ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach(function (x, i) { n += '<text transform="rotate(' + i * 30 + ') translate(0 -63)" text-anchor="middle" dominant-baseline="middle">' + x + '</text>'; });
    for (k = 0; k < 12; k++) { a = k * Math.PI / 6; ros += '<circle cx="' + pxF(Math.sin(a) * 14) + '" cy="' + pxF(-Math.cos(a) * 14) + '" r="14"/>'; }
    rnd7.s = 83;
    for (k = 0; k < 30; k++) { a = rnd7() * Math.PI * 2; r = 24 + rnd7() * 48; st += '<circle cx="' + pxF(Math.cos(a) * r) + '" cy="' + pxF(Math.sin(a) * r) + '" r="' + pxF(.3 + rnd7() * .8) + '"/>'; }
    for (k = 0; k < 12; k++) { a = k * Math.PI / 6; sub += 'M' + pxF(Math.sin(a) * 11.5) + ' ' + pxF(40 - Math.cos(a) * 11.5) + 'L' + pxF(Math.sin(a) * 9) + ' ' + pxF(40 - Math.cos(a) * 9); }
    return '<svg viewBox="-100 -100 200 200"><circle r="99.5" fill="url(#rwg-gold)"/><path d="' + kn + '" stroke="#5a3606" stroke-opacity=".55" stroke-width=".9"/><circle r="99.5" fill="none" stroke="#4a2c04" stroke-width="1"/>' +
      '<circle r="94.6" fill="none" stroke="#fff3c8" stroke-opacity=".6" stroke-width=".8"/><circle r="92" fill="url(#rwg-chface)"/><circle r="92" fill="none" stroke="#2a1804" stroke-width="1.8"/>' +
      '<ellipse cx="-20" cy="-26" rx="40" ry="20" fill="#8a5cff" opacity=".16" transform="rotate(-24)"/><ellipse cx="26" cy="30" rx="30" ry="14" fill="#ff7ad8" opacity=".09" transform="rotate(30)"/>' +
      '<g fill="#fff6e0" opacity=".8">' + st + '</g><g fill="none" stroke="#f4c552" stroke-opacity=".3" stroke-width=".55">' + ros + '</g><circle r="28.5" fill="none" stroke="#f4c552" stroke-opacity=".55" stroke-width=".7"/>' +
      '<circle r="87" fill="none" stroke="#f4c552" stroke-width="1"/><circle r="73" fill="none" stroke="#f4c552" stroke-opacity=".5" stroke-width=".6"/><circle r="52" fill="none" stroke="#f4c552" stroke-opacity=".25" stroke-width=".5" stroke-dasharray="1.5 2.5"/>' +
      '<path d="' + t + '" stroke="#f6d27a" stroke-width=".9"/><path d="' + T + '" stroke="#ffe7a6" stroke-width="2.2"/>' +
      '<g font-family="Georgia, serif" font-size="12.5" fill="#ffe7a6">' + n + '</g>' +
      '<circle cy="40" r="13.5" fill="#0c0824" stroke="#f4c552" stroke-width=".9"/><path d="' + sub + '" stroke="#f6d27a" stroke-width=".7"/><path d="M0 40L6 33" stroke="#ffe7a6" stroke-width="1.1" stroke-linecap="round"/><circle cy="40" r="1.4" fill="#ffe7a6"/>' +
      '<path style="fill:#1a0f40" d="M-15 -41A16 16 0 0 1 15 -41L10.5 -34.5A10 10 0 0 0 -10.5 -34.5Z" stroke="#f4c552" stroke-width=".8"/><circle cx="-4" cy="-40" r="1.1" fill="#fff"/><circle cx="5" cy="-42" r=".7" fill="#fff"/><circle cx="1" cy="-37.6" r=".5" fill="#fff"/>' +
      '<path style="fill:#fff" opacity=".09" d="M-72 -48A88 88 0 0 1 42 -79A94 94 0 0 0 -72 -48Z"/></svg>';
  })();
  var CH_HR = '<svg viewBox="-10 -100 20 200"><path style="fill:url(#rwg-gold)" stroke="#4a2c04" stroke-width=".7" d="M0 -50C2.6 -44 3.4 -39 2.6 -33L3.4 -14L1.6 0H-1.6L-3.4 -14L-2.6 -33C-3.4 -39 -2.6 -44 0 -50Z"/>' +
    '<circle cy="-37" r="4.2" fill="#120a2a" stroke="#f4c552" stroke-width="1.7"/><path style="fill:url(#rwg-gold2)" d="M-1.4 0L-2 12H2L1.4 0Z"/></svg>';
  var CH_MN = '<svg viewBox="-10 -100 20 200"><path style="fill:url(#rwg-gold)" stroke="#4a2c04" stroke-width=".6" d="M0 -82L2.6 -64L2.2 -6L1.4 0H-1.4L-2.2 -6L-2.6 -64Z"/><circle cy="-63" r="3.8" fill="#120a2a" stroke="#f4c552" stroke-width="1.5"/>' +
    '<path style="fill:url(#rwg-gold2)" d="M-1.2 0L-1.8 16H1.8L1.2 0Z"/></svg>';
  var CH_SC = '<svg viewBox="-10 -100 20 200"><path d="M0 -88V20" stroke="#ffd36e" stroke-width="1"/><path style="fill:#fff1c0" d="M0 -91L1.7 -84H-1.7Z"/><circle cy="18" r="3" fill="url(#rwg-gold)"/>' +
    '<circle r="4.4" fill="url(#rwg-gold)" stroke="#4a2c04" stroke-width=".7"/><circle r="1.5" fill="#2a1802"/></svg>';
  function chPieces(n, seed, R) {   // a dial broken into n wedges along zigzag cracks from its middle: each wedge's clip polygon (% of the dial's box), its middle angle, and the cracks
    rnd7.s = seed;
    var B = [], out = [], crk = '', k, j;
    for (k = 0; k < n; k++) {
      var a0 = (k + (rnd7() - .5) * .3) / n * Math.PI * 2 - Math.PI / 2, b = [[50, 50]];
      [13, 26, 38, 49].forEach(function (r) { var a = a0 + (rnd7() - .5) * .24; b.push([50 + Math.cos(a) * r, 50 + Math.sin(a) * r]); });
      b.push([50 + Math.cos(a0) * (R || 66), 50 + Math.sin(a0) * (R || 66)]);
      B.push({ a: a0, p: b });
      crk += 'M' + b.slice(0, 5).map(function (q) { return pxF(q[0]) + ' ' + pxF(q[1]); }).join('L');
      var s0 = b[2], sa = a0 + (rnd7() < .5 ? -1 : 1) * (.5 + rnd7() * .4);
      crk += 'M' + pxF(s0[0]) + ' ' + pxF(s0[1]) + 'L' + pxF(s0[0] + Math.cos(sa) * 7) + ' ' + pxF(s0[1] + Math.sin(sa) * 7) + 'L' + pxF(s0[0] + Math.cos(sa + .4) * 11) + ' ' + pxF(s0[1] + Math.sin(sa + .4) * 11);
    }
    for (k = 0; k < n; k++) {
      var A = B[k], Z = B[(k + 1) % n], a1 = Z.a + (k === n - 1 ? Math.PI * 2 : 0), arc = [];
      for (j = 1; j < 4; j++) { var aa = A.a + (a1 - A.a) * j / 4; arc.push([50 + Math.cos(aa) * (R || 66), 50 + Math.sin(aa) * (R || 66)]); }
      out.push({ poly: A.p.concat(arc, Z.p.slice().reverse()).map(function (q) { return pxF(q[0]) + '% ' + pxF(q[1]) + '%'; }).join(','), mid: (A.a + a1) / 2 });
    }
    return { pcs: out, crk: crk };
  }
  function chPcs(geo, cls, kf) {   // the wedges, each a full copy of the dial cut by its own polygon
    return geo.pcs.map(function (p, i) {
      return '<i class="' + cls + '" style="clip-path:polygon(' + p.poly + ');-webkit-clip-path:polygon(' + p.poly + ');transform-origin:' + pxF(50 + Math.cos(p.mid) * 26) + '% ' + pxF(50 + Math.sin(p.mid) * 26) + '%;animation-name:' + kf + i + '">' + CH_FACE + '</i>';
    }).join('');
  }
  TLAYER.chronos = function () {   // the story (16 s, one clock): the hands run; time freezes (a ripple, frost on the glass); they spin backwards; the dial cracks and shatters round a core of light; it pulls itself back together. Gears drift, gold motes rise, stop and fall back
    var geo = chPieces(6, 211), css = '', g = '', mo = '', k;
    geo.pcs.forEach(function (p, i) {
      var D = 11 + (i % 3) * 2.5, dx = pxF(Math.cos(p.mid) * D), dy = pxF(Math.sin(p.mid) * D), r = (i % 2 ? 1 : -1) * (14 + i * 3);
      css += '@keyframes chp' + i + '{0%,59.375%{transform:none;animation-timing-function:cubic-bezier(.12,.8,.3,1)}70%{transform:translate(' + dx + '%,' + dy + '%) rotate(' + r + 'deg) scale(.95)}' +
        '76%{transform:translate(' + pxF(dx * 1.16) + '%,' + pxF(dy * 1.16) + '%) rotate(' + Math.round(r * 1.2) + 'deg) scale(.95);animation-timing-function:cubic-bezier(.6,0,.3,1)}87.5%,100%{transform:none}}';
    });
    rnd7.s = 233;
    [[4, 8, 30, 28, 1], [78, 4, 22, 36, 0], [-6, 62, 34, 48, 0], [82, 66, 26, 24, 1], [44, 84, 16, 18, 0]].forEach(function (q, i) {
      g += '<i class="ch-gw" style="left:' + q[0] + '%;top:' + q[1] + '%;width:' + q[2] + 'vmin;height:' + q[2] + 'vmin;animation-duration:' + (14 + i * 3) + 's;animation-delay:-' + i * 4 + 's"><b class="ch-g" style="animation-duration:' + q[3] + 's' + (q[4] ? ';animation-direction:reverse' : '') + '">' + pxGearSvg([24, 16, 20, 14, 10][i], [6, 5, 5, 4, 3][i], 1) + '</b></i>';
    });
    for (k = 0; k < 34; k++) { var sz = .5 + rnd7() * 1.1; mo += '<i class="m' + (k % 3) + '" style="left:' + pxF(rnd7() * 100) + '%;top:' + pxF(20 + rnd7() * 76) + '%;width:' + pxF(sz) + 'vmin;height:' + pxF(sz) + 'vmin"></i>'; }
    return '<style>' + css + '</style><i class="ch-sky"></i><i class="ch-st" style="box-shadow:' + starField(130, ['#fff', '#fff3d6', '#e6dcff']) + '"></i><i class="ch-st s2" style="box-shadow:' + starField(90, ['#fff', '#ffe7a6']) + '"></i>' +
      '<div class="ch-gs">' + g + '</div><div class="ch-clk"><i class="ch-halo"></i><i class="ch-orb"><svg viewBox="-100 -100 200 200"><circle r="96" fill="none" stroke="#f4c552" stroke-opacity=".5" stroke-width=".6"/><circle r="92" fill="none" stroke="#f4c552" stroke-opacity=".35" stroke-width="2.4" stroke-dasharray=".6 5.4"/>' +
      '<circle r="99" fill="none" stroke="#c9a8ff" stroke-opacity=".35" stroke-width=".5" stroke-dasharray="14 6 2 6"/></svg></i><i class="ch-core"></i>' + chPcs(geo, 'ch-pc', 'chp') +
      '<svg class="ch-crk" viewBox="0 0 100 100"><path d="' + geo.crk + '" fill="none" stroke="#ffcf6a" stroke-opacity=".55" stroke-width="2.2" stroke-linejoin="round"/><path d="' + geo.crk + '" fill="none" stroke="#fff8e0" stroke-width=".6" stroke-linejoin="round"/></svg>' +
      '<i class="ch-frost"></i><i class="ch-h hr">' + CH_HR + '</i><i class="ch-h mn">' + CH_MN + '</i><i class="ch-h sc">' + CH_SC + '</i><i class="ch-frz"></i><i class="ch-fl"></i></div><div class="ch-mo">' + mo + '</div>';
  };
  BN_ART.banner_chronos = (function () {   // a broken clock in a violet nebula: its four pieces drift apart and back, its hands run backwards, gears turn, gold dust drifts
    var geo = chPieces(4, 97, 70), d = '', k;
    for (k = 0; k < 9; k++) d += '<i style="left:' + (6 + k * 10.5) + '%;top:' + (30 + (k * 37) % 60) + '%;animation-delay:-' + (k * .7).toFixed(1) + 's;animation-duration:' + (4 + k % 3) + 's"></i>';
    return '<span class="tw"></span><span class="rb">' + '<svg viewBox="0 0 400 100" preserveAspectRatio="none"><path d="M0 70C60 50 110 86 170 64S290 40 400 58" fill="none" stroke="#f4c552" stroke-opacity=".35" stroke-width="1.4"/><path d="M0 78C70 60 120 92 180 72S300 50 400 66" fill="none" stroke="#c9a8ff" stroke-opacity=".3" stroke-width="1"/></svg></span>' +
      '<span class="g1">' + pxGearSvg(16, 5, 1) + '</span><span class="g2">' + pxGearSvg(11, 4, 1) + '</span><span class="ck"><span class="hl"></span>' + chPcs(geo, 'bp', 'chbp') +
      '<span class="bh hr">' + CH_HR + '</span><span class="bh mn">' + CH_MN + '</span></span><span class="ds">' + d + '</span>';
  })();
  FXK.chronos = [104, 5.5, 3];
  DETAILED.frame_chronos = (function () {   // a gold clock ring: sixty ticks and Roman numerals, gear teeth turning outside, a hand sweeping backwards, a crack with shards drifting off it
    var tk = '', nm = '', k, a;
    for (k = 0; k < 60; k++) { a = k * Math.PI / 30; tk += 'M' + pxF(Math.sin(a) * 47) + ' ' + pxF(-Math.cos(a) * 47) + 'L' + pxF(Math.sin(a) * (k % 5 ? 44.5 : 42.5)) + ' ' + pxF(-Math.cos(a) * (k % 5 ? 44.5 : 42.5)); }
    ['XII', 'III', 'VI', 'IX'].forEach(function (x, i) { nm += '<text transform="rotate(' + i * 90 + ') translate(0 -38.6)" text-anchor="middle" dominant-baseline="middle">' + x + '</text>'; });
    return '<em class="cg"></em><s class="gt"><svg viewBox="-50 -50 100 100"><path style="fill:url(#rwg-gold)" fill-rule="evenodd" stroke="#4a2c04" stroke-width=".5" d="' + pxGear(40, 50, 47.2) + 'M0 -45.5A45.5 45.5 0 1 0 0 45.5A45.5 45.5 0 1 0 0 -45.5Z"/></svg></s>' +
      '<i class="cr"><svg viewBox="-50 -50 100 100"><path style="fill:url(#rwg-gold)" fill-rule="evenodd" d="M0 -48A48 48 0 1 0 0 48A48 48 0 1 0 0 -48ZM0 -36A36 36 0 1 1 0 36A36 36 0 1 1 0 -36Z"/>' +
      '<path style="fill:#140c30" fill-rule="evenodd" d="M0 -46.4A46.4 46.4 0 1 0 0 46.4A46.4 46.4 0 1 0 0 -46.4ZM0 -37.4A37.4 37.4 0 1 1 0 37.4A37.4 37.4 0 1 1 0 -37.4Z" opacity=".88"/>' +
      '<path d="' + tk + '" stroke="#ffe7a6" stroke-width=".7"/><g font-family="Georgia, serif" font-size="5.2" fill="#ffe7a6">' + nm + '</g><circle r="36" fill="none" stroke="#fff3c8" stroke-opacity=".7" stroke-width=".5"/>' +
      '<path d="M30 -30L26 -24L31 -19L27 -14M26 -24L21 -25" fill="none" stroke="#fff8e0" stroke-width=".7"/></svg></i>' +
      '<b class="hd"><i></i></b><u class="sd s1"></u><u class="sd s2"></u><u class="sd s3"></u>';
  })();
  var CH_WATCH = (function () {   // a gold pocket watch: crown and bow, a cracked glass, hands spinning backwards, a gear turning behind the glass
    var geo = chPieces(5, 61, 60);
    return '<svg class="wt" viewBox="-60 -82 120 150"><path d="M-8 -66A8 8 0 0 1 8 -66" fill="none" stroke="url(#rwg-gold)" stroke-width="3.4" stroke-linecap="round"/><path style="fill:url(#rwg-gold)" stroke="#4a2c04" stroke-width=".6" d="M-5 -68H5V-58H-5Z"/>' +
      '<path style="fill:url(#rwg-gold2)" d="M-7 -60H7L5 -52H-5Z"/><circle r="56" fill="url(#rwg-gold)" stroke="#4a2c04" stroke-width="1.2"/><circle r="51" fill="none" stroke="#fff3c8" stroke-opacity=".6" stroke-width=".7"/></svg>' +
      '<span class="wf"><span class="wgr">' + pxGearSvg(14, 4, 1) + '</span>' + chPcs(geo, 'wp', 'chwp') + '<svg class="wck" viewBox="0 0 100 100"><path d="' + geo.crk + '" fill="none" stroke="#fff8e0" stroke-width="1" stroke-linejoin="round"/></svg>' +
      '<span class="wh hr">' + CH_HR + '</span><span class="wh mn">' + CH_MN + '</span><span class="wgl"></span></span>';
  })();
  function chWatchParts() {
    return ['<span class="wch"><svg viewBox="0 0 100 100"><path d="M70 28C28 6 14 58 40 94" fill="none" stroke="#7a4c0c" stroke-width="4.6" stroke-linecap="round"/><path d="M70 28C28 6 14 58 40 94" fill="none" stroke="url(#rwg-gold)" stroke-width="3.4" stroke-dasharray="3.6 2.2" stroke-linecap="round"/><circle cx="40" cy="94" r="3.4" fill="url(#rwg-gold)" stroke="#7a4c0c" stroke-width=".8"/></svg></span>', '<span class="pw">' + CH_WATCH + '</span><i class="psh p1"></i><i class="psh p2"></i><i class="psh p3"></i>'];
  }
  (function () {   // the profile theme's and the pocket watch's pieces each drift on their own keyframes
    var css = '', g1 = chPieces(4, 97, 70), g2 = chPieces(5, 61, 60), st = document.createElement('style');
    g1.pcs.forEach(function (p, i) { css += '@keyframes chbp' + i + '{0%,22%{transform:none}46%,60%{transform:translate(' + pxF(Math.cos(p.mid) * 9) + '%,' + pxF(Math.sin(p.mid) * 9) + '%) rotate(' + (i % 2 ? 16 : -16) + 'deg)}84%,100%{transform:none}}'; });
    g2.pcs.forEach(function (p, i) { css += '@keyframes chwp' + i + '{0%,40%{transform:none}55%,72%{transform:translate(' + pxF(Math.cos(p.mid) * 4) + '%,' + pxF(Math.sin(p.mid) * 4) + '%) rotate(' + (i % 2 ? 8 : -8) + 'deg)}88%,100%{transform:none}}'; });
    st.id = 'ch-kf'; st.textContent = css; document.head.appendChild(st);
  })();
  function themeLayer(on) {   // the glitch family's moving layer: built for the theme you wear, removed for any other
    var el = document.getElementById('rwtl');
    if (el && el.getAttribute('data-k') === on) return;
    if (el) el.parentNode.removeChild(el);
    if (!TLAYER[on]) return;
    el = document.createElement('div'); el.id = 'rwtl'; el.className = 'tl-' + on + (on === 'paradox' && gsReduce() ? ' px-low' : ''); el.setAttribute('data-k', on); el.setAttribute('aria-hidden', 'true');
    el.innerHTML = TLAYER[on]();
    document.body.insertBefore(el, document.body.firstChild);
  }
  var THEMES = ['chronos', 'paradox', 'nebula', 'night', 'ocean', 'sakura', 'rainbow', 'emerald', 'aurora', 'synth', 'gold', 'blackhole', 'glitch', 'error', 'overload', 'overdrive', 'lunar', 'solar', 'terminal', 'crimson', 'cyber', 'heaven', 'abyss', 'dream', 'library'];
  /* tab styles from the shop: a class on <html> restyles every tile (subjects, lectures, levels, exams), the tabs and the opening choices */
  var TILES = ['chronos', 'glass', 'paper', 'clay', 'neon', 'holo', 'gold', 'glitch', 'error', 'lunar', 'solar', 'terminal', 'cosmic', 'crimson', 'cyber', 'heaven', 'void', 'dream', 'arcane'];
  function tilesCls(id) { return 'tiles-' + String(id || '').replace('tiles_', ''); }
  function setTiles(id) {
    var on = String(id || 'tiles_default').replace('tiles_', ''), cl = document.documentElement.classList;
    TILES.forEach(function (k) { cl.toggle('tiles-' + k, k === on); });
  }
  /* card styles from the shop: a class on <html> restyles every lecture card (its header, the Got it button, the done look) */
  var CARDS = ['chronos', 'index', 'glass', 'clip', 'neon', 'holo', 'gold', 'glitch', 'error', 'lunar', 'solar', 'terminal', 'crimson', 'cyber', 'heaven', 'void', 'dream', 'arcane'];
  function cardsCls(id) { return 'cards-' + String(id || '').replace('cards_', ''); }
  function setCards(id) {
    var on = String(id || 'cards_default').replace('cards_', ''), cl = document.documentElement.classList;
    CARDS.forEach(function (k) { cl.toggle('cards-' + k, k === on); });
  }
  var CARD_SAMPLE = '<article class="chunk"><div class="chunk-top"><h3>Shape of the orbit</h3><span class="pg mono">Slide 3</span></div><div class="body"><ul><li>Each orbit is a <b>four-sided pyramid</b>: apex <b>behind</b> at the optic canal, base in <b>front</b>.</li>' +
    '<li><span class="chip hook">Exam</span> The <b>lateral walls</b> are at a <b>right angle</b> to each other.</li></ul></div><div class="gotrow"><span class="got">Got it</span></div></article>';
  function cardsDemo(id) {   // the shop's full-size sample: one card to do and one done
    return '<div class="rwcdemo rwpv ' + cardsCls(id) + '" aria-hidden="true" style="--sc:var(--s-anat)">' + CARD_SAMPLE +
      CARD_SAMPLE.replace('class="chunk"', 'class="chunk done"').replace('>Got it<', '>Got it \u2713<').replace('Shape of the orbit', 'Walls of the orbit') + '</div>';
  }
  function tilesDemo(id) {   // the shop's full-size sample of a tab style
    return '<div class="rwtdemo rwpv ' + tilesCls(id) + '" aria-hidden="true"><div class="tabs"><button type="button" tabindex="-1" class="on">Study</button><button type="button" tabindex="-1">Exams</button><button type="button" tabindex="-1">Q bank</button></div>' +
      '<div class="list"><div style="--i:0"><span class="tile" style="--sc:var(--s-anat)"><span class="badge">A</span><span class="t"><b>Anatomy</b><span>3 lectures · 42 cards</span><span class="meter"><i style="width:64%"></i></span></span><span class="pct">64%</span></span></div>' +
      '<div style="--i:1"><span class="tile" style="--sc:var(--s-physio)"><span class="num">1</span><span class="t"><b>The eye: coats and chambers</b><span>About 12 min · 18 cards</span><span class="meter"><i style="width:100%"></i></span></span><span class="pct">✓</span></span></div></div></div>';
  }
  function setTheme(id) {   // the app theme from the shop: a class on <html> (app.css has the colours and the moving layers)
    var on = (id || 'theme_default').replace('theme_', ''), cl = document.documentElement.classList;
    THEMES.forEach(function (k) { cl.toggle('theme-' + k, k === on); });
    bhLayer(on === 'blackhole');
    themeLayer(on);
  }
  var tryT = 0;
  function applyTheme() { document.documentElement.classList.remove('gs-try'); if (RWON) { clearTimeout(tryT); setTheme(RW.equipped(store.rw, 'theme').id); setTiles(RW.equipped(store.rw, 'tiles').id); setCards(RW.equipped(store.rw, 'cards').id); } syncBars(); }
  if (RWON) document.body.insertAdjacentHTML('beforeend', RWDEFS);   // the shared colours (gold, gems, steel, fire) the drawn decorations use
  applyTheme();
  function trySecs(id) { return id === 'theme_paradox' ? 26 : id === 'theme_lunar' || id === 'theme_solar' ? 20 : id === 'theme_chronos' ? 16 : id === 'theme_blackhole' || id === 'theme_overdrive' ? 16 : 6; }   // the story themes need one whole cycle to show their story
  function badgeDef(id) { for (var i = 0; i < RW.BADGES.length; i++) if (RW.BADGES[i].id === id) return RW.BADGES[i]; return { icon: '🏅', name: id }; }
  function lvBar(r) {
    var p = RW.getLevelProgress(r.xp), rk = RW.rankFor(p.level);
    return '<div class="rwlv"><span class="rwlv-t"><b>Level ' + p.level + '</b> · ' + rk.icon + ' ' + esc(rk.name) + '</span>' +
      '<span class="rwbar" role="progressbar" aria-valuemin="0" aria-valuemax="' + p.requiredWithinLevel + '" aria-valuenow="' + p.earnedWithinLevel + '" aria-label="XP in this level"><i style="width:' + Math.round(p.fraction * 100) + '%"></i></span>' +
      '<span class="rwlv-n mono">' + p.earnedWithinLevel + ' / ' + p.requiredWithinLevel + ' XP to level ' + (p.level + 1) + '</span></div>';
  }
  function lecsDone() {   // lectures with every card ticked (Study and the OSPE tab, each counted once)
    var seen = {}, n = 0;
    CAT.concat(OCAT).forEach(function (s) { s.lectures.forEach(function (l) { if (!seen[l.id]) { seen[l.id] = 1; if (l.cards && doneIn(l.id) >= l.cards) n++; } }); });
    return n;
  }
  function shelf() {
    var m = store.rw.medals || {};
    return '<div class="rwshelf" aria-label="Your trophy shelf">' + ['diamond', 'gold', 'silver', 'bronze'].map(function (k) {
      return '<span title="' + RW.MEDAL[k].name + ' medals">' + RW.MEDAL[k].icon + ' <b>' + (m[k] || 0) + '</b></span>';
    }).join('') + '<span title="Lectures finished">📘 <b>' + lecsDone() + '</b></span></div>';
  }
  function rwChip() {   // the Study home: who you are, your level and coins; tap for the profile
    if (!RWON) return '';
    var r = store.rw, p = RW.getLevelProgress(r.xp), rk = RW.rankFor(p.level), ti = RW.equipped(r, 'title');
    var bn = RW.equipped(r, 'banner').id, fx = RW.equipped(r, 'fx').id, deco = bn !== 'banner_none' || fx !== 'fx_none';
    return '<button class="rwchip ' + bn + (deco ? ' decor' : '') + '" type="button" data-profile="1">' + bnHtml(bn) + fxHtml(fx, 12) + avatarHtml(48) + '<span class="rwchip-m"><b>' + esc(profName() || 'Your profile') + '</b>' +
      (ti.id !== 'title_none' ? '<span class="rwtitle ' + ti.id + '">' + esc(ti.name) + '</span>' : '') +
      '<span class="rwchip-l">Level ' + p.level + ' · ' + rk.icon + ' ' + esc(rk.name) + '</span><span class="rwbar"><i style="width:' + Math.round(p.fraction * 100) + '%"></i></span></span>' +
      '<span class="rwcoins" aria-label="' + r.coins + ' Star Orbs">✦ ' + r.coins + '</span></button>' + shelf() + (giftWaiting() ? giftLine('rwgiftwait') : '');
  }
  function rwWhy(res, kind) {   // why an attempt earned nothing, kindly
    var exam = kind === 'exam';
    return ({
      below: 'No XP this time: a level pays from 50%. The ones you missed come back later.',
      'not-better': exam ? 'Today’s reward for this exam is already yours. Beat your best today (' + res.best + '%) for a bonus, or come back tomorrow.'
        : 'This level already paid its reward. Beat your best (' + res.best + '%) for a bonus.',
      capped: 'New best! The bonus for this one is used up.',
      'old-bank': 'This bank repeats questions you have already seen, so it pays no XP. Medals still count.',
      'too-few': 'Too few questions for a reward.',
      already: kind === 'lecture' ? 'You finished this lecture before, so no XP this time.' : 'Already rewarded.',
      'below-pass': 'No XP: a mock exam passes at ' + RW.CFG.EXAM_PASS_PCT + '%. Keep going: your mistakes show what to review.',
      blank: 'Most questions were left blank, so this attempt doesn’t count.'
    })[res.reason] || '';
  }
  function newBadges(res) {
    return (res.badges || []).map(function (b) { var B = badgeDef(b); return '<span class="rwbadge-new">' + B.icon + ' Badge unlocked: <b>' + esc(B.name) + '</b></span>'; }).join('');
  }
  function giftWaiting() { return RWON && !!RW.claimGift && !!APPV && !!RW.CFG.UPDATE_GIFT && !store.rw.claims['gift:' + APPV]; }
  /* The new version gift: finishing a lecture, a Q bank level or a mock exam in this version unlocks it
     (store.giftReady = the version), and the Claim button pays it (the creator's wish: you tap Claim to get it). */
  function giftReady() { return giftWaiting() && store.giftReady === APPV; }
  function claimBtn() { return '<button class="btn rwclaim" type="button" data-giftclaim="1">Claim ✦ +' + RW.CFG.UPDATE_GIFT + '</button>'; }
  function giftLine(cls) {
    return giftReady() ? '<p class="' + cls + ' ready">🎁 <b>Your new version gift is ready!</b> ' + claimBtn() + '</p>'
      : '<p class="' + cls + '">🎁 <b>New version gift: ✦ +' + RW.CFG.UPDATE_GIFT + '</b> Finish a lecture, a Q bank level or a mock exam to unlock it, then tap Claim.</p>';
  }
  function rwGift(R, res, now) {   // a finished lecture, Q bank level or mock exam unlocks the gift (it is paid by Claim)
    res = hBoost(R, res);   // a secret's Double XP / Double Star Orbs
    if (!res || res.reason === 'blank' || res.reason === 'too-few' || !giftWaiting()) return res;
    store.giftReady = APPV; res.giftReady = 1;
    return res;
  }
  function giftGot(res) {
    if (!res || !res.giftReady) return '';
    return giftWaiting() ? '<span class="rwgift">🎁 Gift unlocked!</span>' + claimBtn() : '<span class="rwgift">🎁 Gift claimed</span>';
  }
  function giftClaim() {
    if (!giftReady()) return;
    var R = rwSync(), g = RW.claimGift(R, APPV, Date.now());
    delete store.giftReady; save();
    if (!g) return;
    if (top().t === 'home') redraw();
    else Array.prototype.forEach.call(document.querySelectorAll('[data-giftclaim]'), function (b) { var s = document.createElement('span'); s.className = 'rwgift'; s.textContent = '🎁 Claimed: ✦ +' + g; b.parentNode.replaceChild(s, b); });
    celebrate('gift', { xp: 0, coins: g, reason: '', badges: [], levelBefore: 1, levelAfter: 1 }, '');
  }
  function rwBox(res, medal, kind) {   // under a result: the medal, what this attempt earned (or why not), the new totals
    if (!RWON || !res) return '';
    var m = medal ? RW.MEDAL[medal] : null;
    return '<div class="rwbox">' + (m ? '<span class="rwmedal">' + m.icon + ' ' + m.name + ' medal</span>' : '') +
      (res.xp || res.coins ? '<b class="rwgain">+' + res.xp + ' XP · ✦ +' + res.coins + '</b>' : '<span class="rwwhy">' + esc(rwWhy(res, kind)) + '</span>') + giftGot(res) +
      (res.levelAfter > res.levelBefore ? '<span class="rwup">Level up! Level ' + res.levelAfter + (res.rankAfter !== res.rankBefore ? ' · ' + esc(res.rankAfter) : '') + '</span>' : '') +
      newBadges(res) + lvBar(store.rw) + '<span class="rwtot mono">' + store.rw.xp + ' XP in all · ✦ ' + store.rw.coins + '</span>' +
      '<button class="linkish" type="button" data-profile="1">Your profile and the shop</button></div>';
  }
  var CHEER = {
    lecture: ['Lecture done!', 'Another lecture down!', 'Finished. Well done!', 'That lecture is yours!'],
    none: ['Keep going!', 'Every try teaches you something.', 'Good effort. Review, then try again.'],
    bronze: ['Bronze! Nicely done.', 'Passed with bronze!', 'Bronze earned!'],
    silver: ['Silver! So close to perfect.', 'Silver medal!', 'Great score: silver!'],
    gold: ['Gold! Brilliant.', 'Gold medal!', 'Outstanding: gold!'],
    diamond: ['Diamond! A perfect paper.', 'Perfect score: diamond!'],
    gift: ['Gift claimed!', 'Enjoy your gift!', 'Your gift is yours!']
  };
  function pickOne(a) { return a[Math.floor(Math.random() * a.length)]; }
  function celebrate(kind, res, medal) {   // a short celebration that grows with the score; tap (or Esc) closes it
    if (!RWON || !res) return;
    var old = document.querySelector('.rwcele'); if (old) old.parentNode.removeChild(old);
    var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var power = kind === 'lecture' ? 2 : kind === 'gift' ? 3 : ({ bronze: 1, silver: 2, gold: 3, diamond: 4 })[medal] || 0, up = res.levelAfter > res.levelBefore, bits = '', i;
    if (up && power < 2) power = 2;
    if (!reduced) for (i = 0; i < [0, 16, 34, 60, 100][power]; i++) {
      bits += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;animation-delay:' + (Math.random() * .5).toFixed(2) + 's;--r:' + Math.floor(Math.random() * 360) + 'deg" class="c' + (i % 6) + '"></i>';
    }
    var el = document.createElement('div');
    el.className = 'rwcele p' + power;
    el.setAttribute('role', 'status');
    el.innerHTML = '<div class="rwconf" aria-hidden="true">' + bits + '</div><div class="rwcard">' +
      '<span class="rwbig" aria-hidden="true">' + (kind === 'lecture' ? '📘' : kind === 'gift' ? '🎁' : medal ? RW.MEDAL[medal].icon : '💪') + '</span>' +
      '<b class="rwhead">' + esc(pickOne(CHEER[kind === 'lecture' || kind === 'gift' ? kind : medal || 'none'])) + '</b>' +
      (res.xp || res.coins ? '<span class="rwgain">' + (res.xp ? '+' + res.xp + ' XP · ' : '') + '✦ +' + res.coins + '</span>' : '<span class="rwwhy">' + esc(rwWhy(res, kind)) + '</span>') + giftGot(res) +
      (up ? '<span class="rwup">Level up! Level ' + res.levelAfter + (res.rankAfter !== res.rankBefore ? ' · ' + esc(res.rankAfter) : '') + '</span>' : '') +
      newBadges(res) + '<span class="rwhint">Tap to close</span></div>';
    document.body.appendChild(el);
    var gone = false, close = function () {
      if (gone) return; gone = true; document.removeEventListener('keydown', esc1, true);
      el.classList.add('out'); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 250);
    }, esc1 = function (e) { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); close(); } };
    el.addEventListener('click', close);
    document.addEventListener('keydown', esc1, true);
    setTimeout(close, res.giftReady ? 7000 : up || (res.badges && res.badges.length) ? 4500 : 2800);
  }
  function lecTicked() {   // a card was just ticked: a study day; and the lecture's reward if every card is now ticked
    if (!RWON || !curLec) return;
    var now = Date.now(), all = chunks.length > 0 && chunks.every(function (c) { return store.done[c.id]; });
    if (!all) {   // most ticks: just mark today as a study day (saved only when the day is new), nothing heavier
      var d0 = store.rw.days[0]; RW.touchDay(store.rw, now); if (store.rw.days[0] !== d0) save();
      return;
    }
    var r = rwSync();
    RW.touchDay(r, now);
    var res = rwGift(r, RW.claimLecture(r, modK(curLec.l.id), curLec.l.title, now), now);
    save();
    celebrate('lecture', res, '');
  }
  function rwSay(msg) { var s = $('rw-state'); if (s) s.textContent = msg; }
  function wearRow(kind, label) {   // the free and owned items of one kind, to wear
    var r = store.rw, on = RW.equipped(r, kind).id, items = RW.SHOP.filter(function (s) { return s.kind === kind && (s.free || r.owned[s.id]); });
    return '<div class="rwwear"><span class="mono">' + label + '</span>' + items.map(function (s) {
      return '<button type="button" class="rwpill' + (s.id === on ? ' on' : '') + '" data-rweq="' + s.id + '" aria-pressed="' + (s.id === on) + '">' + esc(s.name) + '</button>';
    }).join('') + '</div>';
  }
  function howHtml() {
    var C = RW.CFG;
    return '<table class="rwtable"><tr><th>Activity</th><th>XP</th><th>✦</th></tr>' +
      '<tr><td>Finish a lecture (every card ticked), first time</td><td>' + C.LECTURE.xp + '</td><td>' + C.LECTURE.coins + '</td></tr>' +
      C.QB_TIERS.map(function (t, i) { return '<tr><td>Q bank level ' + (t.min === 100 ? '100' : t.min + '–' + (i ? C.QB_TIERS[i - 1].min - 1 : 100)) + '%, first time</td><td>' + t.xp + '</td><td>' + t.coins + '</td></tr>'; }).join('') +
      '<tr><td>Q bank level under 50%</td><td>0</td><td>0</td></tr>' +
      C.EXAM_TIERS.map(function (t, i) { return '<tr><td>Mock exam pass, ' + (t.min === 100 ? '100' : (t.min || C.EXAM_PASS_PCT) + '–' + (i ? C.EXAM_TIERS[i - 1].min - 1 : 100)) + '%</td><td>' + t.xp + '</td><td>' + t.coins + '</td></tr>'; }).join('') +
      '<tr><td>Mock exam under ' + C.EXAM_PASS_PCT + '%</td><td>0</td><td>0</td></tr>' +
      (C.UPDATE_GIFT ? '<tr><td>New version gift: after each update, finish a lecture, a Q bank level or a mock exam, then tap Claim</td><td>0</td><td>' + C.UPDATE_GIFT + '</td></tr>' : '') + '</table>' +
      '<ul class="rwnotes"><li>Each lecture pays once. Each Q bank level pays its first time at 50% or more; after that, beating your own best pays a small bonus (at most ' + C.BONUS_CAP.xp + ' XP and ' + C.BONUS_CAP.coins + ' ✦ Star Orbs per level). Banks that only repeat questions you have seen pay no XP.</li>' +
      '<li>Mock exams are drawn afresh each time, so each exam (EBE, OSPE all written, OSPE 50/50) can pay once a day, when you pass (' + C.EXAM_PASS_PCT + '%).</li>' +
      '<li>Medals (🥉 🥈 🥇 💎) are for every attempt and only for show. Badges unlock once and give no XP. Ranks come with levels and can’t be bought.</li>' +
      '<li>✦ Star Orbs only buy looks: titles, frames, decorations, themes, animations and styles. Nothing in the shop changes the lectures, the questions or your scores.</li>' +
      '<li>Your rewards, name and photo are saved on this device, like your ticks, and on your linked devices if you link them (below). Clearing the app’s data on an unlinked device resets them. They are for fun, not proof of anything: a device’s owner could edit them.</li></ul>';
  }
  function renderProfile() {
    setBar('Your profile', 'Rewards');
    var r = store.rw, p = RW.getLevelProgress(r.xp), rk = RW.rankFor(p.level), ti = RW.equipped(r, 'title'), st = RW.streak(r, Date.now());
    var canPhoto = !window.SSApp || !!window.SSApp.canPickFiles, got = RW.BADGES.filter(function (b) { return r.badges[b.id]; }).length;
    var bn = RW.equipped(r, 'banner').id, fx = RW.equipped(r, 'fx').id, deco = bn !== 'banner_none' || fx !== 'fx_none';
    var h = '<section class="screen rwprof"><div class="rwhead-p rwprofc"><div class="rwcover decor ' + bn + '">' + bnHtml(bn) + fxHtml(fx, 26) + '</div><div class="rwc-top">' + avatarHtml(92) + '<div class="rwc-id"><h1>' + esc(profName() || 'Student') + '</h1>' +
      (ti.id !== 'title_none' ? '<span class="rwtitle ' + ti.id + '">' + esc(ti.name) + '</span>' : '') + '<span class="rwrank">' + rk.icon + ' ' + esc(rk.name) + '</span></div></div></div>' +
      lvBar(r) + '<div class="rwstats"><span><b>' + r.xp + '</b>XP in all</span><span><b>✦ ' + r.coins + '</b>Star Orbs</span><span><b>' + (st ? '🔥 ' + st : '0') + '</b>day streak</span></div>' + shelf() +
      testNote() + '<div class="xacts"><button class="btn big" type="button" data-shop="1">Shop</button><button class="btn ghost" type="button" data-rwshare="1">Copy my profile</button></div><p class="xhint" id="rw-state" aria-live="polite"></p>';
    h += '<h3 class="wpick">Name and picture</h3><div class="rwedit"><label class="cm-until"><span>Your name (the app greets you with it)</span><input id="rw-name" type="text" maxlength="24" value="' + esc(r.name || '') + '" placeholder="Your name" autocomplete="nickname"></label>' +
      '<div class="xacts"><button class="btn" type="button" data-rwname="1">Save name</button>' +
      (canPhoto ? '<label class="btn ghost rwfile"><input id="rw-photo" type="file" accept="image/*">' + (r.photo ? 'Change photo' : 'Choose a photo') + '</label>' : '') +
      (r.photo ? (r.usePhoto === false ? '<button class="btn ghost" type="button" data-rwphoto="use">Use my photo</button>' : '') + '<button class="btn ghost" type="button" data-rwphoto="del">Remove photo</button>' : '') + '</div>' +
      (canPhoto ? '' : '<p class="xhint">Install the new app version to use a photo from your phone.</p>') +
      '<p class="xhint">Your name and photo stay on this device. If you link your devices (below), they go to your linked devices too, and nowhere else.</p></div>';
    if (!WRITTEN && !ONLY_EXAM) h += '<h3 class="wpick" id="sy-h">Link your devices</h3><div class="rwlink" id="sy-box">' + syInner() + '</div>';
    h += '<h3 class="wpick">Avatar</h3><div class="rwavs">' + RW.SHOP.filter(function (s) { return s.kind === 'avatar'; }).map(function (a) {
      var on = RW.equipped(r, 'avatar').id === a.id && !(r.photo && r.usePhoto !== false);
      return '<button type="button" class="rwavpick' + (on ? ' on' : '') + '" data-rweq="' + a.id + '" aria-label="' + esc(a.name) + '" aria-pressed="' + on + '">' + a.icon + '</button>';
    }).join('') + '</div>';
    h += '<h3 class="wpick">Wear</h3>' + wearRow('title', 'Title') + wearRow('frame', 'Frame') + wearRow('deco', 'Decoration') + wearRow('banner', 'Profile theme') +
      wearRow('fx', 'Profile effect') + wearRow('cardfx', 'Card animation (Focus mode)') + wearRow('jarvis', 'ZENO look') + wearRow('tiles', 'Tab style') + wearRow('cards', 'Card style') + wearRow('intro', 'Opening animation') + wearRow('theme', 'App theme');
    h += '<h3 class="wpick">Badges · ' + got + ' of ' + RW.BADGES.length + '</h3><ul class="rwbadges">' + RW.BADGES.map(function (b) {
      var at = r.badges[b.id];
      return '<li class="' + (at ? 'on' : 'off') + '"><span class="i" aria-hidden="true">' + (at ? b.icon : '🔒') + '</span><span class="t"><b>' + esc(b.name) + '</b><span>' + esc(b.desc) + '</span>' +
        (at ? '<span class="mono">Unlocked ' + esc(when(new Date(at))) + '</span>' : '<span class="mono">Locked</span>') + '</span></li>';
    }).join('') + '</ul>';
    h += '<h3 class="wpick">Recent</h3>' + (r.log.length ? '<ul class="rwlog">' + r.log.slice(0, 10).map(function (x) {
      return '<li><span>' + esc(x.what) + '</span><b>' + (x.xp ? '+' + x.xp + ' XP ' : '') + (x.coins ? '✦ ' + (x.coins > 0 ? '+' : '') + x.coins : '') + '</b></li>';
    }).join('') + '</ul>' : '<p class="xhint">Finish a lecture, a Q bank level or a mock exam to earn your first XP.</p>');
    view.innerHTML = h + '<details class="rwhow"><summary>How rewards work</summary>' + howHtml() + '</details></section>';
  }
  function shopPreview(s, big) {
    if (s.kind === 'title') return '<span class="rwtitle ' + s.id + '">' + esc(s.name) + '</span>';
    if (s.kind === 'jarvis') return '<span class="jxlook-pv" data-s="idle" aria-hidden="true">' + (window.JXLOOK ? JXLOOK.svg(s.id) : '') + '</span>';   // assets/jx-looks.js
    if (s.kind === 'frame') return avatarHtml(big ? 84 : 52, s.id, 'deco_none');
    if (s.kind === 'deco') return avatarHtml(big ? 84 : 52, 'frame_plain', s.id);
    if (s.kind === 'banner') return '<span class="rwbanner-pv ' + s.id + '" aria-hidden="true">' + bnHtml(s.id) + '</span>';
    if (s.kind === 'fx') return '<span class="rwfx-pv" aria-hidden="true">' + fxHtml(s.id, big ? 18 : 10) + '</span>';
    if (s.kind === 'cardfx') return '<span class="rwcard-pv" data-cfx="' + s.id.replace('cardfx_', '') + '" aria-hidden="true"><i></i><i></i><i></i></span>';
    if (s.kind === 'intro') return '<span class="rwintro-pv" aria-hidden="true">' + (INTRO_PV[s.id] || (s.id === 'intro_pen' && MOD.logo === 'LEVEL X' ? INTRO_PV_LX : '')) + '</span>';
    if (s.kind === 'cards') return '<span class="rwcst-pv rwpv ' + cardsCls(s.id) + '" aria-hidden="true" style="--sc:var(--s-anat)">' + CARD_SAMPLE + '</span>';
    if (s.kind === 'tiles') return '<span class="rwtile-pv rwpv ' + tilesCls(s.id) + '" aria-hidden="true"><span class="tile" style="--sc:var(--s-anat)"><span class="badge">A</span><span class="t"><b>Anatomy</b><span class="meter"><i style="width:62%"></i></span></span></span></span>';
    if (s.kind === 'theme' && big) return '<span class="thwin" data-thpv="' + s.id + '"><span class="rwswatch ' + s.id + '" aria-hidden="true"><i></i><i></i><i></i></span></span>';
    return '<span class="rwswatch ' + s.id + '" aria-hidden="true"><i></i><i></i><i></i></span>';
  }
  /* the shop's theme windows: a small live copy of the app wearing that theme (its colours and moving layers), built only while it is on screen */
  var THPV_MOCK = '<main class="wrap thmock"><div class="hello"><span class="mono eyebrow">' + MOD.short + ' module</span><h1>Welcome!</h1></div><ul class="list">' +
    '<li><span class="tile" style="--sc:var(--s-anat)"><span class="badge">An</span><span class="t"><b>Anatomy</b><span>2 lectures · 55 cards</span><span class="meter"><i style="width:62%"></i></span></span><span class="pct">62%</span></span></li>' +
    '<li><span class="tile" style="--sc:var(--s-physio)"><span class="badge">Ph</span><span class="t"><b>Physiology</b><span>4 lectures · 54 cards</span><span class="meter"><i style="width:30%"></i></span></span><span class="pct">30%</span></span></li></ul></main>';
  function thMount(box) {
    if (box.querySelector('iframe')) return;
    var on = box.getAttribute('data-thpv').replace('theme_', ''), f = document.createElement('iframe');
    f.className = 'thpv-f'; f.setAttribute('tabindex', '-1'); f.setAttribute('aria-hidden', 'true'); f.title = 'Theme preview';
    f.style.opacity = '0'; f.addEventListener('load', function () { f.style.opacity = ''; });
    f.srcdoc = '<!doctype html><html class="theme-' + on + '"><head><meta charset="utf-8"><link rel="stylesheet" href="fonts/fonts.css"><link rel="stylesheet" href="assets/app.css"></head><body class="thpv-doc">' + RWDEFS +
      (on === 'blackhole' ? bhHtml(540, 360) : '') + (TLAYER[on] ? '<div id="rwtl" class="tl-' + on + '" data-k="' + on + '" aria-hidden="true">' + TLAYER[on]() + '</div>' : '') + THPV_MOCK + '</body></html>';
    box.appendChild(f);
  }
  var winObs = null, cfxLoops = [];
  function cfxLoop(pv, on) {   // a card animation's window plays it over and over while it is on screen
    clearInterval(pv._loop); pv._loop = 0;
    if (!on || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    var play = function () {
      pv.classList.remove('cfx-out', 'cfx-in'); void pv.offsetWidth; pv.classList.add('cfx-out');
      setTimeout(function () { pv.classList.remove('cfx-out'); void pv.offsetWidth; pv.classList.add('cfx-in'); setTimeout(function () { pv.classList.remove('cfx-in'); }, 800); }, cfxOut(pv.getAttribute('data-cfx')) + 20);
    };
    play(); pv._loop = setInterval(play, 2800); cfxLoops.push(pv);
  }
  function shopStop() {   // leaving the shop (or drawing it again): stop the windows and the timers; leaving it, the shop's own backdrop goes
    if (winObs) { winObs.disconnect(); winObs = null; }
    cfxLoops.forEach(function (pv) { clearInterval(pv._loop); pv._loop = 0; }); cfxLoops = [];
    gsHalt();
    if (!gsIn()) { gsArena(false); gsClose(); gsEdit = null; }
  }
  /* ---------- the shop, built like a game's item shop ----------
     One category at a time, with tabs along the top (Today first: a carousel of bundles and the daily picks). Cards rise in as
     you scroll, and at the bottom of a category a "Next up" gate charges while you keep scrolling, then a banner sweeps across
     the screen and the next category comes in under it. Rarity (common, rare, epic, legendary) is by price within each kind;
     legendary items get double-width tiles. Tap a picture to inspect it; buying plays an unlock screen. While you are in the
     shop the app goes dark with its own moving backdrop, except while you try a theme. */
  var gsTick = 0, gsCar = 0, gsCarHold = 0, gsRv = null, gsGateObs = null, gsCharge = 0, gsMoved = false, gsY0 = 0, gsArm = 0, gsGateOn = false, gsBusy = false, gsSlide = 0, gsFocus = '', gsLast = '';
  var RAR = null, RARN = [['common', 'Common'], ['rare', 'Rare'], ['epic', 'Epic'], ['legendary', 'Legendary'], ['mythic', 'Mythic'], ['legacy', 'Legacy']], RIDX = { common: 0, rare: 1, epic: 2, legendary: 3, mythic: 4, legacy: 5 };
  var GSCAT = { chronos: ['Chronos', '⏳', 'Limited event · never returns'], today: ['Today', '⭐', 'Featured bundles and today’s picks'], loadout: ['Loadout', '🎒', 'What you’re wearing, slot by slot'], vault: ['Vault', '🔐', 'Everything you own, in one place'], bundle: ['Bundles', '🎁', 'Whole collections for less'], theme: ['App themes', '🎨', 'Restyle the whole app'],
    banner: ['Profile themes', '🖼️', 'The scene behind your profile'], fx: ['Profile effects', '✨', 'Effects that play on your profile'], frame: ['Frames', '⭕', 'Rings around your avatar'],
    deco: ['Decorations', '👑', 'Pieces worn on your avatar'], intro: ['Openings', '🎬', 'What plays when the app opens'], tiles: ['Tab styles', '🗂️', 'How every tile and tab looks'],
    cards: ['Card styles', '🃏', 'How every lecture card looks'], cardfx: ['Card animations', '🌀', 'How cards fly away in Focus mode'], jarvis: ['ZENO looks', '🔮', 'How your assistant’s orb looks'], title: ['Titles', '🏷️', 'A title under your name'] };
  var GSKIND = { theme: 'App theme', banner: 'Profile theme', fx: 'Profile effect', frame: 'Frame', deco: 'Decoration', intro: 'Opening', tiles: 'Tab style', cards: 'Card style', cardfx: 'Card animation', jarvis: 'ZENO look', title: 'Title' };   // short names for the carousel tiles
  function gsCats() { return (chLive() ? ['chronos'] : []).concat(['today', 'loadout', 'vault']).concat(SHOPK.map(function (k) { return k[0]; })); }
  function gsReduce() { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function rarity(s) {   // by price within its own kind (the dearest themes are legendary, so are the dearest titles); same price, same rarity
    if (!RAR) {
      RAR = {}; var by = {};
      RW.SHOP.forEach(function (x) { if (!x.free && !x.rar) (by[x.kind] = by[x.kind] || []).push(x); });
      Object.keys(by).forEach(function (k) {
        var a = by[k];
        a.forEach(function (x) {
          var below = a.filter(function (y) { return y.price < x.price; }).length, f = below / a.length;
          RAR[x.id] = f >= .85 ? 3 : f >= .6 ? 2 : f >= .25 ? 1 : 0;
        });
      });
    }
    return RARN[s.rar ? RIDX[s.rar] : RAR[s.id] || 0];
  }
  function rarN(s) { rarity(s); return s.rar ? RIDX[s.rar] : RAR[s.id] || 0; }
  function gsLeft() {   // the featured bundle and the daily picks change at 00:00 UTC
    var ms = 864e5 - Date.now() % 864e5, h = Math.floor(ms / 36e5), m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  function gsDaily(n) {   // the same few items for everyone all day (bought ones stay, marked Owned)
    var seed = (Math.floor(Date.now() / 864e5) * 2654435761) >>> 0, a = RW.SHOP.filter(function (s) { return !s.free && !s.event && s.kind !== 'title'; });
    var rnd = function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a.slice(0, n);
  }
  function winFit(w) {   // a picture window's scale: wide ones (legendary tiles, the inspect view) fit their height, themes fill the width
    var k = Math.min(w.clientWidth / 300, w.clientHeight / 200);
    if (w.querySelector('[data-thpv]')) k = w.clientWidth / 300;
    if (k > 0) w.style.setProperty('--wk', k.toFixed(3));
  }
  function winSize() {
    var w = view.querySelector('.sitem:not(.big) .swin'), sh = view.querySelector('.screen.shop');
    if (w && sh) sh.style.setProperty('--wk', (w.clientWidth / 300).toFixed(3));
    Array.prototype.forEach.call(view.querySelectorAll('.sitem.big .swin'), function (w) { if (w.closest('.gs-flat')) w.style.removeProperty('--wk'); else winFit(w); });
    var x = document.querySelector('.gsx .swin'); if (x) winFit(x);
    Array.prototype.forEach.call(view.querySelectorAll('.chp-swin'), function (w) { winFit(w); });
  }
  window.addEventListener('resize', function () { if (gsIn()) { winSize(); gsInd(false); gsArtFit(); gsRailBar(); } });
  function gsArtFit() {   // a theme's drawn swatch in a carousel tile: scaled up whole to fit the tile, never stretched
    Array.prototype.forEach.call(view.querySelectorAll('.gsf-it'), function (t) {
      if (!t.querySelector(':scope > .rwswatch')) return;
      var cap = t.querySelector('.gsf-cap'), k = Math.min(t.clientWidth * .84 / 56, (t.clientHeight - (cap ? cap.offsetHeight : 0)) * .84 / 36);
      if (k > 0) t.style.setProperty('--k', k.toFixed(2));
    });
  }
  function winWatch() {
    shopStop(); winSize();
    if (!('IntersectionObserver' in window)) return;
    winObs = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var box = e.target, f = box.querySelector('iframe');
        if (box.hasAttribute('data-thpv')) {
          if (!e.isIntersecting) { if (f) f.style.display = 'none'; }
          else if (f) f.style.display = '';
          else { thMount(box); thLive.push(box); thTrim(); }
        }
        else cfxLoop(box, e.isIntersecting);
      });
    }, { rootMargin: '900px 0px' });
    Array.prototype.forEach.call(view.querySelectorAll('.swin [data-thpv], .swin .rwcard-pv'), function (b) { winObs.observe(b); });
  }
  var thLive = [];
  function thTrim() {   // at most 10 live theme windows: the oldest hidden ones go first
    thLive = thLive.filter(function (b) { return b.isConnected && b.querySelector('iframe'); });
    for (var i = 0; thLive.length > 10 && i < thLive.length;) {
      var f = thLive[i].querySelector('iframe');
      if (f && f.style.display === 'none') { thLive[i].removeChild(f); thLive.splice(i, 1); } else i++;
    }
  }
  function bundleLi(b, r, d) {   // a bundle in the list: its name, story, price (only for the ones you don't own yet) and View bundle
    var p = RW.bundlePrice(r, b.id), n = b.items.length, own = n - p.left.length;
    return '<li class="rwbundle gs-rv' + (p.left.length ? '' : ' is-own') + '" id="b-' + b.id + '" style="--d:' + (d || 0) + '"><span class="rwinfo"><span class="gs-tags"><span class="gs-rar">Bundle · ' + n + ' items</span>' +
      (p.left.length ? '<span class="gs-off">−' + Math.round(RW.BUNDLE_OFF * 100) + '%</span>' : '<span class="gs-own">✓ Owned</span>') + '</span><b>' + esc(b.icon + ' ' + b.name) + '</b><span>' + esc(b.desc) + '</span>' +
      '<span class="mono">' + (p.left.length ? '✦ ' + p.price.toLocaleString() + ' <s>' + p.full.toLocaleString() + '</s> <b class="save">save ' + p.save.toLocaleString() + '</b>' + (own ? ' · you own ' + own + ' of ' + n + ', so you pay only for the rest' : '') : 'You own all ' + n + ' items') + '</span></span>' +
      '<button class="btn' + (p.left.length ? '' : ' ghost') + '" type="button" data-shopgo="' + b.id + '">View bundle</button>' +
      '</li>';   // no strip of pictures here (it made the list feel laggy): the bundle's page shows every item
  }
  var shopF = 'today';
  var SHOPK = [['bundle', 'Bundles', 'Bundle'], ['theme', 'App themes', 'App theme'], ['banner', 'Profile themes', 'Profile theme'], ['fx', 'Profile effects', 'Profile effect'], ['frame', 'Frames', 'Frame'],
    ['deco', 'Decorations', 'Decoration'], ['intro', 'Openings', 'Opening animation'], ['tiles', 'Tab styles', 'Tab style'], ['cards', 'Card styles', 'Card style'], ['cardfx', 'Card animations', 'Card animation · Focus mode'], ['jarvis', 'ZENO looks', 'ZENO look'], ['title', 'Titles', 'Title']];
  function gsItems(k) {   // a category's items, legendary first (the strongest item leads, as in game shops), otherwise in catalogue order
    return RW.SHOP.filter(function (s) { return s.kind === k && !s.free && !s.event; }).map(function (s, i) { return [s, i]; })   // event items live on their event's page
      .sort(function (a, b) { return rarN(b[0]) - rarN(a[0]) || a[1] - b[1]; }).map(function (x) { return x[0]; });
  }
  function gsCount(k) { return k === 'today' || k === 'chronos' ? '' : k === 'vault' ? gsVault(store.rw).length : k === 'bundle' ? (RW.BUNDLES || []).length : gsItems(k).length; }
  function gsVault(r) {   // the Vault: every item you own, rarest first, then the newest (owned[id] holds when you got it)
    return RW.SHOP.filter(function (s) { return !s.free && r.owned[s.id]; }).sort(function (a, b) { return rarN(b) - rarN(a) || gsGot(r, b) - gsGot(r, a); });
  }
  function gsGot(r, s) { var t = r.owned[s.id]; return typeof t === 'number' && t > 1e12 ? t : 0; }   // when you got it (older saves may only say 'owned': no date for those)
  function gsNext(k) { var c = gsCats(), i = c.indexOf(k); return c[(i + 1) % c.length]; }
  function renderShop() {
    var r = store.rw, cats = gsCats();
    if (cats.indexOf(shopF) < 0) shopF = 'today';
    setBar('Shop', '✦ ' + r.coins.toLocaleString() + ' Star Orbs');
    gsArena(true);
    var all = RW.SHOP.filter(function (s) { return !s.free; }), mine = all.filter(function (s) { return r.owned[s.id]; }).length;
    var h = '<section class="screen shop"><div class="gshead"><span class="gs-eyebrow">Looks only · nothing here changes your study</span><h1>Item shop</h1>' +
      '<div class="gs-meta"><span class="gs-wallet" title="Your Star Orbs">✦ <b>' + r.coins.toLocaleString() + '</b></span>' +
      '<span class="gs-reset" title="The featured bundle and the daily picks change then">New in <b class="gs-timer">' + gsLeft() + '</b></span>' +
      '<button type="button" class="gs-lo" data-gscat="loadout"><span aria-hidden="true">🎒</span> Loadout</button></div>' +
      '<div class="gs-coll" data-gscat="vault" role="button" tabindex="0" title="Open your Vault"><span>Collection <b>' + mine + '</b> / ' + all.length + '</span><span class="gs-collbar"><i style="width:' + pct(mine, all.length) + '%"></i></span></div>' +
      '<p>Earn ✦ Star Orbs by finishing lectures, Q bank levels and mock exams.</p></div>' + testNote() + '<p class="xhint" id="rw-state" aria-live="polite"></p>' +
      '<div class="gsrail-wrap"><button type="button" class="gsrail-nav" data-gsrailstep="-1" aria-label="Previous category"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
      '<nav class="gsrail" id="gsrail" aria-label="Shop categories"><span class="gsrail-in">' + cats.map(function (k) {
        return '<button type="button" data-gscat="' + k + '" aria-pressed="' + (k === shopF) + '"' + (k === shopF ? ' class="on"' : '') + '><span aria-hidden="true">' + GSCAT[k][1] + '</span>' + GSCAT[k][0] + '</button>';
      }).join('') + '<i class="gsrail-ind" aria-hidden="true"></i></span></nav>' +
      '<span class="gsrail-bar" aria-hidden="true"><i></i></span><button type="button" class="gsrail-nav" data-gsrailstep="1" aria-label="Next category"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>' +
      '<div class="gspage" id="gspage" data-cat="' + shopF + '">' + gsPageHtml(shopF, r) + '</div>';
    var again = gsLast === shopF && !!view.querySelector('.screen.shop');   // drawn again (bought, wore, tried): no cards rising in again
    gsLast = shopF;
    view.innerHTML = h + '</section>';
    if (again) { view.querySelector('.screen.shop').classList.add('gs-still'); Array.prototype.forEach.call(view.querySelectorAll('.gs-rv'), function (e) { e.classList.add('in'); }); }
    winWatch(); gsStart(); gsInd(false);
  }
  function gsPageHtml(k, r) {
    var h = '', B = RW.BUNDLES || [];
    if (k === 'chronos') h += chPage(r);
    else if (k === 'today') {
      if (chLive()) h += '<button type="button" class="chpromo gs-rv" data-gscat="chronos"><span class="chx-art rwbanner-pv banner_chronos" aria-hidden="true">' + bnHtml('banner_chronos') + '</span><span class="chpromo-t"><span class="chx-tag">⧗ Limited event</span><b>Chronos · The Fractured Timeline</b><small>Ends in <b class="ch-timer">' + chLeft() + '</b> · spin for the Legacy theme</small></span><span class="chpromo-go" aria-hidden="true">›</span></button>';
      var day = Math.floor(Date.now() / 864e5), slides = B.length ? [0, 1, 2].map(function (i) { return B[(day + i) % B.length]; }).filter(function (b, i, a) { return a.indexOf(b) === i; }) : [];
      if (slides.length) {
        gsSlide = Math.min(gsSlide, slides.length - 1);
        h += '<div class="gscar gs-rv"><div class="gscar-view"><div class="gscar-track" id="gscar">' + slides.map(function (b, i) { return gsSlideHtml(b, r, i); }).join('') + '</div>' +
          (slides.length > 1 ? '<button type="button" class="gscar-nav prev" data-gsstep="-1" aria-label="Previous bundle"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
            '<button type="button" class="gscar-nav next" data-gsstep="1" aria-label="Next bundle"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>' : '') + '</div>' +
          (slides.length > 1 ? '<div class="gscar-dots">' + slides.map(function (b, i) { return '<button type="button" data-gsslide="' + i + '" aria-label="Show ' + esc(b.name) + '"' + (i === gsSlide ? ' class="on"' : '') + '><i></i></button>'; }).join('') + '</div>' : '') + '</div>';
      }
      var hrs = Math.ceil((864e5 - Date.now() % 864e5) / 36e5);
      h += gsSecHead('Daily picks', '⏱ <b class="gs-timer">' + gsLeft() + '</b>') + '<ul class="rwshop sgrid gsdaily">' +
        gsDaily(6).map(function (s, i) { return itemLi(s, r, i, hrs); }).join('') + '</ul>';
      var all = RW.SHOP.filter(function (s) { return !s.free; });
      h += gsSecHead('Your collection', '') + '<div class="gscoll gs-rv">' + RARN.slice().reverse().map(function (rn) {
        var of = all.filter(function (s) { return rarity(s)[0] === rn[0]; }), got = of.filter(function (s) { return r.owned[s.id]; }).length;
        return '<div class="r-' + rn[0] + '"><b>' + got + '<small> / ' + of.length + '</small></b><span>' + rn[1] + '</span><span class="gs-collbar"><i style="width:' + pct(got, of.length) + '%"></i></span></div>';
      }).join('') + '</div>';
    } else if (k === 'loadout') h += gsLoadout(r);
    else if (k === 'vault') {
      var vs = gsVault(r), vt = [0, 0, 0, 0, 0, 0], worth = 0;
      vs.forEach(function (s) { vt[rarN(s)]++; worth += s.price || 0; });
      h += '<div class="gsban gs-rv"><span class="gsban-ic" aria-hidden="true">' + GSCAT.vault[1] + '</span><span class="gs-eyebrow">' + GSCAT.vault[2] + '</span><h2>Vault</h2>' +
        '<span class="gsban-n">' + vs.length + (vs.length === 1 ? ' item' : ' items') + (worth ? ' · worth ✦ ' + worth.toLocaleString() : '') + '</span>' +
        '<span class="gsban-r">' + [5, 4, 3, 2, 1, 0].filter(function (i) { return vt[i]; }).map(function (i) { return '<span class="r-' + RARN[i][0] + '">' + vt[i] + ' ' + RARN[i][1] + '</span>'; }).join('') + '</span></div>';
      if (!vs.length) h += '<p class="gsvault-empty gs-rv">Your vault is empty. Everything you buy lands here, with when you got it.</p>';
      else h += gsFiltHtml('vault', vs) + '<ul class="rwshop sgrid gsvault">' + vs.map(function (s, i) {
        var t = gsGot(r, s), d = t ? new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '';
        return itemLi(s, r, i % 3).replace(' data-p=', ' data-t="' + t + '" data-p=').replace(/(<span class="sname"[^>]*><b>[^<]*<\/b><small>)([^<]*)/, '$1$2' + (d ? ' · added ' + d : ''));
      }).join('') + '</ul><p class="gsempty" hidden>Nothing matches these filters. <button type="button" class="linkish" data-gsreset="1">Reset filters</button></p>';
    }
    else {
      var items = k === 'bundle' ? [] : gsItems(k), tally = [0, 0, 0, 0, 0, 0];
      items.forEach(function (s) { tally[rarN(s)]++; });
      h += '<div class="gsban gs-rv"><span class="gsban-ic" aria-hidden="true">' + GSCAT[k][1] + '</span><span class="gs-eyebrow">' + GSCAT[k][2] + '</span><h2>' + GSCAT[k][0] + '</h2>' +
        '<span class="gsban-n">' + (k === 'bundle' ? B.length + ' bundles · ' + Math.round(RW.BUNDLE_OFF * 100) + '% off what you don’t own' : items.length + ' items') + '</span>' +
        (k === 'bundle' ? '' : '<span class="gsban-r">' + (function () { var nn = items.filter(function (x) { return RW.isNew && RW.isNew(x.id); }).length; return nn ? '<span class="r-new">✨ ' + nn + ' new</span>' : ''; })() + [5, 4, 3, 2, 1, 0].filter(function (i) { return tally[i]; }).map(function (i) { return '<span class="r-' + RARN[i][0] + '">' + tally[i] + ' ' + RARN[i][1] + '</span>'; }).join('') + '</span>') + '</div>';
      if (k === 'bundle') h += '<ul class="rwshop bgrid">' + B.map(function (b, i) { return bundleLi(b, r, i % 2); }).join('') + '</ul>';
      else h += gsFiltHtml(k, items) + '<ul class="rwshop sgrid">' + items.map(function (s, i) { return itemLi(s, r, i % 3); }).join('') + '</ul>' +
        '<p class="gsempty" hidden>Nothing matches these filters. <button type="button" class="linkish" data-gsreset="1">Reset filters</button></p>';
    }
    if (k === 'loadout' && gsEdit) return h;
    var nx = gsNext(k);
    return h + '<button type="button" class="gsgate" data-gscat="' + nx + '" data-gsdir="next"><span class="gsg-k">' + (nx === 'today' ? 'Back to the start' : 'Next up') + '</span>' +
      '<b><span aria-hidden="true">' + GSCAT[nx][1] + '</span> ' + GSCAT[nx][0] + '</b><span class="gsg-n">' + (nx === 'today' ? 'Featured and daily picks' : nx === 'loadout' ? 'What you’re wearing' : nx === 'vault' ? gsCount(nx) + ' items you own' : nx === 'chronos' ? 'Limited event' : gsCount(nx) + (nx === 'bundle' ? ' bundles' : ' items')) + '</span>' +
      '<span class="gsg-bar"><i></i></span><span class="gsg-hint"><span aria-hidden="true">↓</span> Keep scrolling or tap</span></button>';
  }
  /* the filters on a category: rarity, a price range (two handles on one slider), sort by rarity or price, hide what you own */
  var gsF = { rar: -1, lo: null, hi: null, sort: 'rar', hide: false, cat: '', fresh: false, kind: '' }, gsFOpen = false;
  function gsFiltHtml(k, items) {
    if (gsF.cat !== k) { gsF.cat = k; gsF.lo = gsF.hi = null; }   // a new category starts with its whole price range
    if (!items.length) return '';
    var ps = items.map(function (s) { return s.price || 0; }), mn = Math.floor(Math.min.apply(null, ps) / 50) * 50, mx = Math.ceil(Math.max.apply(null, ps) / 50) * 50;   // the Chronos prizes have no Star Orb price: they count as 0 (a missing one made the range NaN and hid the whole Vault)
    var lo = gsF.lo == null ? mn : Math.max(mn, Math.min(gsF.lo, mx)), hi = gsF.hi == null ? mx : Math.min(mx, Math.max(gsF.hi, lo));
    return '<div class="gsfbar"><button type="button" class="gsf-toggle" data-gsftoggle="1" aria-expanded="' + gsFOpen + '" aria-controls="gsfilt">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>Filters<span class="gsf-badge" hidden></span></button><span class="gsf-count" id="gscount"></span></div>' +
      '<div class="gsfilt" id="gsfilt" data-mn="' + mn + '" data-mx="' + mx + '"' + (gsFOpen ? '' : ' hidden') + '><div class="gsf-rar" role="group" aria-label="Rarity">' +
      [-1, 5, 4, 3, 2, 1, 0].filter(function (i) { return i < 4 || items.some(function (x) { return rarN(x) === i; }); }).map(function (i) {
        return '<button type="button" data-gsrar="' + i + '" class="' + (i >= 0 ? 'r-' + RARN[i][0] : 'r-all') + (gsF.rar === i ? ' on' : '') + '" aria-pressed="' + (gsF.rar === i) + '">' + (i < 0 ? 'All' : RARN[i][1]) + '</button>';
      }).join('') + '</div>' +
      (mx > mn && k !== 'vault' ? '<div class="gsf-price"><span class="gsf-lab">Price</span><span class="gsf-range"><i></i>' +
        '<input type="range" id="gsmin" min="' + mn + '" max="' + mx + '" step="50" value="' + lo + '" aria-label="Lowest price">' +
        '<input type="range" id="gsmax" min="' + mn + '" max="' + mx + '" step="50" value="' + hi + '" aria-label="Highest price"></span>' +
        '<b class="gsf-val" id="gsrange"></b></div>' : '') +
      (k === 'vault' ? '<div class="gsf-more"><label class="gsf-sort"><span>Kind</span><select id="gskind"><option value="">All kinds (' + items.length + ')</option>' + SHOPK.filter(function (x) { return x[0] !== 'bundle'; }).map(function (x) {
        var n = items.filter(function (s) { return s.kind === x[0]; }).length;
        return n ? '<option value="' + x[0] + '"' + (gsF.kind === x[0] ? ' selected' : '') + '>' + x[1] + ' (' + n + ')</option>' : '';
      }).join('') + '</select></label></div>' : '') +
      '<div class="gsf-more"><label class="gsf-sort"><span>Sort</span><select id="gssort">' +
        (k === 'vault' ? [['rar', 'Rarity'], ['hi', 'Star Orbs: high to low'], ['lo', 'Star Orbs: low to high'], ['new', 'Date added: newest first'], ['old', 'Date added: oldest first']]
          : [['rar', 'Rarity'], ['new', 'Newest first'], ['old', 'Oldest first'], ['lo', 'Price: low to high'], ['hi', 'Price: high to low']]).map(function (o) { return '<option value="' + o[0] + '"' + (gsF.sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' +
      (k === 'vault' ? '' : '<label class="gsf-own"><input type="checkbox" id="gshide"' + (gsF.hide ? ' checked' : '') + '> Hide owned</label>') +
      (items.some(function (x) { return RW.isNew && RW.isNew(x.id); }) ? '<button type="button" class="gsf-new' + (gsF.fresh ? ' on' : '') + '" data-gsnew="1" aria-pressed="' + gsF.fresh + '">✨ New only</button>' : '') +
      '<button type="button" class="gsf-reset" data-gsreset="1" hidden>Reset</button></div></div>';
  }
  function gsApply() {   // show and order the cards to match the filters (no redrawing: the pictures keep playing)
    var f = $('gsfilt'), grid = f && view.querySelector('#gspage .sgrid');
    if (!f || !grid) return;
    var mn = +f.getAttribute('data-mn'), mx = +f.getAttribute('data-mx'), a = $('gsmin'), b = $('gsmax'), lo = a ? +a.value : mn, hi = b ? +b.value : mx;
    if (lo > hi) { if (document.activeElement === a) { hi = lo; b.value = hi; } else { lo = hi; a.value = lo; } }
    gsF.lo = lo === mn ? null : lo; gsF.hi = hi === mx ? null : hi;
    if ($('gsrange')) $('gsrange').textContent = '✦ ' + lo.toLocaleString() + ' – ' + hi.toLocaleString();
    var rng = f.querySelector('.gsf-range');
    if (rng && mx > mn) { rng.style.setProperty('--a', ((lo - mn) / (mx - mn) * 100).toFixed(2) + '%'); rng.style.setProperty('--b', ((hi - mn) / (mx - mn) * 100).toFixed(2) + '%'); }
    gsF.sort = $('gssort') ? $('gssort').value : 'rar'; if ($('gshide')) gsF.hide = $('gshide').checked; if ($('gskind')) gsF.kind = $('gskind').value;
    var lis = Array.prototype.slice.call(grid.children), shown = 0;
    lis.forEach(function (li) {
      var pr = +li.getAttribute('data-p'), ok = pr >= lo && pr <= hi && (gsF.rar < 0 || +li.getAttribute('data-r') === gsF.rar) && !(gsF.hide && $('gshide') && li.classList.contains('is-own')) && !(gsF.fresh && $('gsfilt').querySelector('[data-gsnew]') && !li.classList.contains('is-new')) && !(gsF.kind && $('gskind') && !li.classList.contains('k-' + gsF.kind));
      li.hidden = !ok; if (ok) shown++;
    });
    var flat = gsF.sort !== 'rar', by = gsF.sort === 'new' || gsF.sort === 'old' ? (grid.classList.contains('gsvault') ? 'data-t' : 'data-a') : 'data-p';   // date added: the day you got it (Vault) or the day it came to the shop   // the Vault also sorts by when you got each item
    var ord = lis.slice().sort(function (x, y) { var d = (+x.getAttribute(by) || 0) - (+y.getAttribute(by) || 0); return gsF.sort === 'hi' || gsF.sort === 'new' ? -d : d; });
    lis.forEach(function (li) { li.style.order = flat ? ord.indexOf(li) : ''; });
    if (grid.classList.contains('gs-flat') !== flat) { grid.classList.toggle('gs-flat', flat); winSize(); }
    $('gscount').textContent = shown === lis.length ? lis.length + ' items' : 'Showing ' + shown + ' of ' + lis.length;
    var on = (gsF.rar >= 0 ? 1 : 0) + (gsF.lo != null || gsF.hi != null ? 1 : 0) + (flat ? 1 : 0) + (gsF.hide && $('gshide') ? 1 : 0) + (gsF.fresh && f.querySelector('[data-gsnew]') ? 1 : 0) + (gsF.kind && $('gskind') ? 1 : 0), bd = view.querySelector('.gsf-badge');
    var rs = f.querySelector('[data-gsreset]'); if (rs) rs.hidden = !on;
    if (bd) { bd.hidden = !on; bd.textContent = on; }
    var em = view.querySelector('.gsempty'); if (em) em.hidden = shown > 0;
    var nb = f.querySelector('[data-gsnew]'); if (nb) { nb.classList.toggle('on', gsF.fresh); nb.setAttribute('aria-pressed', gsF.fresh); }
    Array.prototype.forEach.call(f.querySelectorAll('[data-gsrar]'), function (bt) { var on = +bt.getAttribute('data-gsrar') === gsF.rar; bt.classList.toggle('on', on); bt.setAttribute('aria-pressed', on); });
  }
  function gsReset() {
    var f = $('gsfilt'); gsF.rar = -1; gsF.lo = gsF.hi = null; gsF.sort = 'rar'; gsF.hide = false;
    if (f) { if ($('gsmin')) $('gsmin').value = f.getAttribute('data-mn'); if ($('gsmax')) $('gsmax').value = f.getAttribute('data-mx'); $('gssort').value = 'rar'; if ($('gshide')) $('gshide').checked = false; gsF.fresh = false; gsF.kind = ''; if ($('gskind')) $('gskind').value = ''; }
    gsApply();
  }
  document.addEventListener('input', function (e) { var id = e.target && e.target.id; if (id === 'gsmin' || id === 'gsmax') gsApply(); });
  document.addEventListener('change', function (e) { var id = e.target && e.target.id; if (id === 'gssort' || id === 'gshide' || id === 'gskind') gsApply(); });

  /* the Loadout: your profile as others see it, then every slot with what you wear in it; Change opens the looks you own for it */
  var gsSlotOpen = '';
  /* Saved looks: up to four named outfits. Save current keeps what you wear in every slot; Equip puts it all back on at once
     (anything you no longer own is skipped); Clear empties it. Kept with your progress, so they follow you to linked devices. */
  var LOOKN = 4, LOOKK = ['theme', 'banner', 'fx', 'frame', 'deco', 'intro', 'tiles', 'cards', 'cardfx', 'jarvis', 'title'];
  function looks() { var a = store.looks || (store.looks = []); while (a.length < LOOKN) a.push({ name: '', eq: null }); return a; }
  function lookNow(r) { var o = {}; LOOKK.forEach(function (k) { o[k] = RW.equipped(r, k).id; }); return o; }
  function lookName(i) { var L = looks()[i]; return (L && L.name) || 'Loadout ' + (i + 1); }
  function gsLooksHtml(r) {   // the saved loadouts: tap one (or Edit) to change it slot by slot
    var now = lookNow(r);
    return gsSecHead('Saved loadouts', 'Up to ' + LOOKN) + '<div class="gslk">' + looks().map(function (L, i) {
      var full = !!L.eq, wearing = full && LOOKK.every(function (k) { return !L.eq[k] || L.eq[k] === now[k]; });
      return '<div class="gslk-c' + (full ? ' full' : '') + (wearing ? ' on' : '') + '" data-lookopen="' + i + '"><div class="gslk-top">' +
        '<span class="gslk-n">' + (i + 1) + '</span><input type="text" maxlength="20" data-looknm="' + i + '" value="' + esc(L.name || '') + '" placeholder="Loadout ' + (i + 1) + '" aria-label="Name of loadout ' + (i + 1) + '" autocomplete="off">' +
        '<span class="gslk-st">' + (wearing ? '✓ Wearing' : full ? 'Saved' : 'Empty slot') + '</span></div>' +
        '<div class="gslk-btns"><button type="button" class="gslk-save" data-looksave="' + i + '">Save current</button>' +
        '<button type="button" class="gslk-eq" data-lookeq="' + i + '"' + (full && !wearing ? '' : ' disabled') + '>Equip</button></div>' +
        '<div class="gslk-btns2"><button type="button" class="gslk-vw" data-lookview="' + i + '"' + (full ? '' : ' disabled') + '>View</button><button type="button" class="gslk-ed" data-lookedit="' + i + '">✎ Edit</button>' +
        '<button type="button" class="gslk-clr" data-lookclr="' + i + '"' + (full ? '' : ' disabled') + '>Clear</button></div></div>';
    }).join('') + '</div>';
  }
  /* editing a saved loadout: the same slots as the Loadout, but picks go into the loadout (nothing changes on you), with its
     name, a preview of your profile wearing it, and Cancel / Save pinned at the bottom */
  var gsEdit = null;
  function gsEditStart(i, view) {
    var L = looks()[i], eq = {}, cur = L.eq || lookNow(rwSync());
    LOOKK.forEach(function (k) { eq[k] = cur[k] || RW.equipped(store.rw, k).id; });
    gsEdit = { i: i, name: L.name || '', eq: eq, view: !!view }; gsSlotOpen = '';
  }
  function gsEditEnd(keep) {
    if (!gsEdit) return;
    var E = gsEdit, L = looks()[E.i];
    if (keep) { L.eq = E.eq; L.name = E.name; save(); }
    gsEdit = null; gsSlotOpen = '';
    redraw(); gsTop(false);
    rwSay(keep ? 'Saved ' + lookName(E.i) + '. Tap Equip to wear it.' : '');
  }
  function gsLookEditor(r) {
    var E = gsEdit, d = E.eq, keep = r.eq, x;
    r.eq = {}; for (x in keep) r.eq[x] = keep[x];   // the profile card, drawn wearing this loadout for a moment (then put back)
    LOOKK.forEach(function (k) { r.eq[k] = d[k]; });
    var bn = RW.equipped(r, 'banner').id, fx = RW.equipped(r, 'fx').id, ti = RW.equipped(r, 'title'), av = avatarHtml(84), lv = RW.getLevelProgress(r.xp).level;
    r.eq = keep;
    var V = E.view, now = lookNow(r), wearing = LOOKK.every(function (k) { return d[k] === now[k]; });
    var h = '<div class="gsban gs-rv gsed-head"><span class="gsban-ic" aria-hidden="true">' + (V ? '🎒' : '✎') + '</span><span class="gs-eyebrow">' + (V ? 'Loadout ' + (E.i + 1) : 'Editing loadout ' + (E.i + 1)) + '</span>' +
      '<h2>' + esc(E.name || 'Loadout ' + (E.i + 1)) + '</h2><span class="gsban-n">' + (V ? (wearing ? '✓ You’re wearing this loadout' : 'Saved loadout · tap Equip to wear it all at once') : 'Pick a look for each slot, then Save. Nothing changes on you until you equip it.') + '</span></div>' +
      (V ? '' : '<div class="gsed-name"><span class="gs-eyebrow">Name</span><input type="text" maxlength="20" data-lookednm="1" value="' + esc(E.name) + '" placeholder="Loadout ' + (E.i + 1) + '" aria-label="Name of this loadout" autocomplete="off"></div>') +
      '<div class="gslo-show gs-rv"><span class="rwcover decor ' + bn + '" aria-hidden="true">' + bnHtml(bn) + fxHtml(fx, 12) + '</span>' +
      '<div class="gslo-me"><span class="gslo-av">' + av + '</span><span class="gslo-id"><b>' + esc(profName() || 'You') + '</b>' +
      (ti.id !== 'title_none' ? '<span class="rwtitle ' + ti.id + '">' + esc(ti.name) + '</span>' : '') + '<small>Level ' + lv + ' · preview</small></span></div></div>' +
      gsSecHead('Slots', '') + '<div class="gslo-grid">';
    SHOPK.forEach(function (g) {
      var k = g[0]; if (k === 'bundle') return;
      var it = RW.item(d[k]) || RW.item(RW.DEFAULTS[k]), q = it.free ? null : rarity(it), open = gsSlotOpen === k;
      var opts = RW.SHOP.filter(function (y) { return y.kind === k && (y.free || r.owned[y.id]); });
      h += '<div class="gslo-slot gs-rv ' + (q ? 'r-' + q[0] : 'r-none') + (open ? ' open' : '') + '"><span class="gslo-k"><span aria-hidden="true">' + GSCAT[k][1] + '</span> ' + GSKIND[k] + '</span>' +
        '<span class="gslo-pv">' + shopPreview(it) + '</span><span class="gslo-nm"><b>' + esc(it.name) + '</b><small>' + (q ? q[1] : 'Default') + '</small></span>' +
        (V ? '' : '<button type="button" class="gslo-chg" data-gsslot="' + k + '" aria-expanded="' + open + '">' + (open ? 'Close' : 'Change') + '<small>' + (opts.length - 1) + ' owned</small></button>') + '</div>';
      if (open && !V) h += '<div class="gslo-pick">' + opts.map(function (y) {
        var on = y.id === it.id, yq = y.free ? null : rarity(y);
        return '<button type="button" class="gslo-opt ' + (yq ? 'r-' + yq[0] : 'r-none') + (on ? ' on' : '') + '"' + (on ? ' disabled aria-pressed="true"' : ' data-lookpick="' + k + '|' + y.id + '"') + '>' +
          '<span class="gslo-pv">' + shopPreview(y) + '</span><b>' + esc(y.name) + '</b><small>' + (on ? '✓ Picked' : yq ? yq[1] : 'Default') + '</small></button>';
      }).join('') + '</div>';
    });
    if (V) return h + '</div><div class="gsed-bar three"><button type="button" class="gsed-cancel" data-lookcancel="1">Back</button>' +
      '<button type="button" class="gsed-cancel gsed-edit" data-lookedit="' + E.i + '">✎ Edit</button>' +
      '<button type="button" class="gs-cta gsed-ok" data-lookeq="' + E.i + '"' + (wearing ? ' disabled' : '') + '>' + (wearing ? '✓ Wearing' : 'Equip') + '</button></div>';
    return h + '</div><div class="gsed-bar"><button type="button" class="gsed-cancel" data-lookcancel="1">Cancel</button><button type="button" class="gs-cta gsed-ok" data-lookok="1">Save</button></div>';
  }
  document.addEventListener('input', function (e) {   // a look's name is saved as you type
    var t = e.target; if (!t || !t.getAttribute) return;
    if (t.getAttribute('data-lookednm') != null && gsEdit) { gsEdit.name = t.value.replace(/\s+/g, ' ').slice(0, 20); return; }
    if (t.getAttribute('data-looknm') == null) return;
    looks()[+t.getAttribute('data-looknm')].name = t.value.replace(/\s+/g, ' ').slice(0, 20); save();
  });
  /* ---------- the Chronos event page: a limited spin for Time Fragments, the Chronos set, the Legacy theme ----------
     The wheel is a cracked cosmic clock with 12 segments; the result comes from RW.spin (the odds), and the wheel then turns
     to a segment showing that result. Ten spins turn once, then the ten results flip over one by one. */
  var FRAG = '<svg class="frag-ic" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 .6L13.6 5.2L11.6 15.2H4.4L2.4 5.2Z" fill="#e9a72e"/><path d="M8 .6L13.6 5.2L8 7.4Z" fill="#fff3c4"/><path d="M8 .6L2.4 5.2L8 7.4Z" fill="#ffd36e"/>' +
    '<path d="M2.4 5.2L8 7.4L4.4 15.2Z" fill="#c98419"/><path d="M8 7.4L13.6 5.2L11.6 15.2Z" fill="#f6c14a"/><circle cx="8" cy="9.6" r="2.4" fill="none" stroke="#5a3608" stroke-width=".8"/><path d="M8 8.2V9.6L9 10.3" fill="none" stroke="#5a3608" stroke-width=".7" stroke-linecap="round"/></svg>';
  var CH_SEG = ['f1', 'f2', 'f1', 'f3', 'f1', 'f5', 'f2', 'f1', 'f10', 'f1', 'set', 'legacy'];
  var CH_LAB = { f1: ['1', 'common'], f2: ['2', 'rare'], f3: ['3', 'epic'], f5: ['5', 'legendary'], f10: ['10', 'mythic'], set: ['SET', 'mythic'], legacy: ['∞', 'legacy'] };
  var CH_RANK = { f1: 0, f2: 1, f3: 2, f5: 3, f10: 4, set: 5, legacy: 6 };
  var chRot = 0, chBusy = false;
  function chLive() { return !!(RW.EVENT && RW.eventLive(Date.now())); }
  function chLeft() {   // time left in the event, as 13d 21h 04m (or 21h 04m 09s on the last day)
    var ms = Math.max(0, RW.EVENT.end - Date.now()), d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60, p = function (x) { return (x < 10 ? '0' : '') + x; };
    return d ? d + 'd ' + p(h) + 'h ' + p(m) + 'm' : p(h) + 'h ' + p(m) + 'm ' + p(s) + 's';
  }
  function chWheel() {   // the wheel: a cracked cosmic clock, 12 segments (30 degrees each, the first one starting at 12 o'clock)
    var g = '', k, a0, a1, mid, R = 46, r = 15, P = function (a, rr) { return (Math.sin(a) * rr).toFixed(2) + ' ' + (-Math.cos(a) * rr).toFixed(2); };
    for (k = 0; k < 12; k++) {
      a0 = k * Math.PI / 6; a1 = (k + 1) * Math.PI / 6; mid = (k + .5) * Math.PI / 6;
      var lab = CH_LAB[CH_SEG[k]];
      g += '<path class="cw-s cw-' + lab[1] + '" d="M' + P(a0, r) + 'L' + P(a0, R) + 'A' + R + ' ' + R + ' 0 0 1 ' + P(a1, R) + 'L' + P(a1, r) + 'A' + r + ' ' + r + ' 0 0 0 ' + P(a0, r) + 'Z"/>' +
        '<g transform="translate(' + P(mid, 32) + ') rotate(' + (k * 30 + 15) + ')">' + (CH_SEG[k] === 'set' ? '<text class="cw-t cw-ts" y="1.6">SET</text>' : CH_SEG[k] === 'legacy' ? '<text class="cw-t cw-tl" y="3">∞</text>' :
          '<g transform="translate(-3.2 -7.6) scale(.4)">' + FRAG.replace('<svg class="frag-ic" viewBox="0 0 16 16" aria-hidden="true">', '').replace('</svg>', '') + '</g><text class="cw-t" y="7.4">×' + lab[0] + '</text>') + '</g>';
    }
    var ticks = '';
    for (k = 0; k < 60; k++) ticks += '<path d="M' + P(k * Math.PI / 30, 48.2) + 'L' + P(k * Math.PI / 30, k % 5 ? 49.6 : 50.6) + '"/>';
    return '<svg viewBox="-52 -52 104 104" aria-hidden="true"><defs><radialGradient id="cw-face" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#2c1f5a"/><stop offset=".7" stop-color="#140d2e"/><stop offset="1" stop-color="#07051a"/></radialGradient>' +
      '<linearGradient id="cw-leg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5a6a"/><stop offset=".2" stop-color="#ffb02e"/><stop offset=".4" stop-color="#5aff9a"/><stop offset=".6" stop-color="#3ad1ff"/><stop offset=".8" stop-color="#7a5cff"/><stop offset="1" stop-color="#e05aff"/></linearGradient>' +
      '<linearGradient id="cw-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".35" stop-color="#f6c14a"/><stop offset=".7" stop-color="#b9781a"/><stop offset="1" stop-color="#ffe08a"/></linearGradient></defs>' +
      '<circle r="51" fill="url(#cw-gold)"/><circle r="47" fill="url(#cw-face)"/><g class="cw-segs">' + g + '</g><g stroke="#ffe7a6" stroke-width=".7" stroke-linecap="round">' + ticks + '</g>' +
      '<path class="cw-crack" d="M8 -46L4 -30L11 -19L6 -8M4 -30L-6 -24M11 -19L22 -16M-38 26L-26 20L-22 30L-12 24M-26 20L-30 9" fill="none" stroke="#fff6d6" stroke-width=".9" stroke-linejoin="round"/>' +
      '<circle r="14.6" fill="none" stroke="url(#cw-gold)" stroke-width="1.4"/></svg>';
  }
  function chItemLi(s, r, i) { return itemLi(s, r, i % 3); }
  var CH_EXI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function chPage(r) {   // the spin: your fragments and the Exchange down the side, the wheel in the middle, the grand prize beside it
    var E = RW.EVENT, items = RW.eventItems(), legacy = RW.item('theme_paradox'), lown = !!r.owned[legacy.id], own = items.filter(function (s) { return r.owned[s.id]; }).length;
    var h = '<div class="chx gs-rv"><span class="chx-art rwbanner-pv banner_chronos" aria-hidden="true">' + bnHtml('banner_chronos') + '</span><div class="chx-in"><span class="chx-tag">⧗ Limited event · never returns</span>' +
      '<h2>Chronos</h2><p class="chx-sub">' + esc(E.title) + '</p><span class="chx-end">Ends in <b class="ch-timer">' + chLeft() + '</b></span></div></div>';
    h += '<div class="chstage-w gs-rv"><div class="chstage">' +
      '<aside class="chside" aria-label="Your Time Fragments and the Exchange">' +
        '<div class="chs-fr"><span class="chs-k">My fragments</span><span class="chs-fv">' + FRAG + '<b id="ch-frag">' + (r.frag || 0).toLocaleString() + '</b></span><small>Time Fragments</small></div>' +
        '<button type="button" class="chs-ex" data-chex="1"><span class="chs-exi">' + CH_EXI + '</span><b>Exchange</b><small>' + own + ' / ' + items.length + ' unlocked</small></button>' +
        '<button type="button" class="chs-od" data-chodds="1">Drop rates</button>' +
      '</aside>' +
      '<div class="chspin"><div class="chs-wheel"><i class="chs-glow" aria-hidden="true"></i><div class="chs-rot" id="ch-rot" style="transform:rotate(' + chRot + 'deg)">' + chWheel() + '</div>' +
        '<i class="chs-ptr" aria-hidden="true"></i><span class="chs-hub" aria-hidden="true"><i class="hh"></i><i class="mh"></i><b></b></span></div>' +
        '<div class="chs-btns"><button type="button" class="chs-b" data-chspin="1"' + (r.coins < E.spin1 ? ' disabled' : '') + '><b>Spin ×1</b><small>✦ ' + E.spin1 + '</small></button>' +
        '<button type="button" class="chs-b x10" data-chspin="10"' + (r.coins < E.spin10 ? ' disabled' : '') + '><b>Spin ×10</b><small>✦ ' + E.spin10 + '</small></button></div>' +
        '<span class="chs-orbs">You have ✦ <b>' + r.coins.toLocaleString() + '</b> Star Orbs</span><span class="chs-orbs">Your spins: <b>' + (r.spins || 0) + '</b> · the set can drop from spin ' + RW.EVENT.setFrom + ', Legacy from spin ' + RW.EVENT.legacyFrom + '</span></div>' +
      '<div class="chprize r-legacy"><span class="chp-k"><i>✦</i> Grand prize</span>' +
        '<button type="button" class="chp-win" data-rbopen="1" aria-label="See the Reality Breaker theme"><span class="swin chp-swin">' + shopPreview(legacy, true) + '</span><span class="chp-pct">0.1%</span><span class="chp-leg">Legacy</span></button>' +
        '<b class="chp-n">Reality Breaker</b><small class="chp-s">Eternal Paradox · app theme</small>' +
        '<button type="button" class="chp-go" data-rbopen="1">' + (lown ? '✓ Yours · open it' : 'See it in full') + '</button></div>' +
    '</div></div>';
    h += '<p class="chs-note">Every spin drops 1, 2, 3, 5 or 10 Time Fragments. Trade them in the Exchange for any Chronos item, or win the whole set (0.5% from your ' + RW.EVENT.setFrom + 'th spin) or the Legacy theme (0.1% from your ' + RW.EVENT.legacyFrom + 'th) straight from the wheel.</p>';
    return h;
  }
  function chExOpen() {   // to the Exchange, after the band sweeps across
    if (gsSweepFinish && view.querySelector('.chstage')) gsSweepFinish();
    if (gsBusy) return;
    var open = function () { go({ t: 'chex' }); };
    if (gsReduce()) { open(); return; }
    gsSweep('Chronos', '<span>⇄</span> Exchange', 'Time Fragments for Chronos items', open);
  }
  function renderChEx() {   // the Exchange: every Chronos item for Time Fragments, and the whole set for less
    var r = store.rw, items = RW.eventItems(), sp = RW.setPrice(r), own = items.filter(function (s) { return r.owned[s.id]; }).length, live = chLive();
    setBar('Exchange', 'Chronos · Time Fragments');
    gsArena(true);
    var again = !!view.querySelector('.chex');
    view.innerHTML = '<section class="screen shop chex">' + testNote() + '<p class="xhint" id="rw-state" aria-live="polite"></p>' +
      '<div class="chex-head gs-rv"><span class="chx-art rwbanner-pv banner_chronos" aria-hidden="true">' + bnHtml('banner_chronos') + '</span><div class="chex-in"><span class="chx-tag">⇄ Chronos exchange</span><h1>Exchange</h1>' +
        '<p>Gacha exclusive: Time Fragments only come from the spin, and no Chronos item can be bought with Star Orbs. Trade your fragments for any item, or the whole set at once.</p>' +
        '<div class="chex-w"><span class="chex-f">' + FRAG + '<b>' + (r.frag || 0).toLocaleString() + '</b><small>Time Fragments</small></span>' + (live ? '<span class="chex-t">Ends in <b class="ch-timer">' + chLeft() + '</b></span>' : '<span class="chex-t">Event ended</span>') + '</div></div></div>' +
      '<div class="chset gs-rv"><span class="chset-ic" aria-hidden="true">⏳</span><span class="chset-t"><b>The whole Chronos set</b><small>' + (sp.left.length ? sp.left.length + ' items you don’t own yet · save ' + sp.save + ' fragments' : 'You own every Chronos item') + '</small></span>' +
        (sp.left.length ? '<button type="button" class="chset-b" data-chset="1"' + ((r.frag || 0) < sp.price || !live ? ' disabled' : '') + '>' + FRAG + ' ' + sp.price + ' <s>' + sp.full + '</s></button>' : '<span class="gs-own">✓ Complete</span>') + '</div>' +
      gsSecHead('Chronos items', own + ' of ' + items.length + ' unlocked') + '<ul class="rwshop sgrid chgrid">' + items.map(function (s, i) { return itemLi(s, r, i % 3); }).join('') + '</ul>' +
      '<button type="button" class="chex-back gs-rv" data-chback="1"><span aria-hidden="true">⟲</span> Back to the spin</button></section>';
    if (again) { view.querySelector('.chex').classList.add('gs-still'); Array.prototype.forEach.call(view.querySelectorAll('.gs-rv'), function (e) { e.classList.add('in'); }); }
    winWatch(); gsStart();
  }

  /* ---------- Reality Breaker's own page: the Legacy theme full screen, its story on a clock you can pause, replay and jump in ---------- */
  var rb = null;
  function rbAnims() { return rb && rb.stage.getAnimations ? rb.stage.getAnimations({ subtree: true }) : []; }
  function rbClock() { var c = rb && rb.stage.querySelector('.px-clk'), l = c && c.getAnimations ? c.getAnimations() : []; return l.length ? (+l[0].currentTime || 0) : 0; }
  function rbJump(target) {   // the whole stage moves forward to `target` (ms on the 112 s clock): forward only, so nothing falls before its start
    var d = ((target - rbClock() % 112000) % 112000 + 112000) % 112000;
    if (d) rbAnims().forEach(function (a) { try { a.currentTime = (+a.currentTime || 0) + d; } catch (e) {} });
  }
  function rbSync() {   // after Low motion swaps animations, the new ones start again on the stage's clock
    var G = rbClock();
    rbAnims().forEach(function (a) { try { var d = a.effect && a.effect.getTiming ? a.effect.getTiming().duration : 0; if (d === 28000 || d === 56000 || d === 112000) a.currentTime = G; if (rb.paused) a.pause(); } catch (e) {} });
  }
  function rbUnmount() {
    if (!rb) return;
    clearTimeout(rb.tick); if (rb.el.parentNode) rb.el.parentNode.removeChild(rb.el);
    rb = null; document.documentElement.classList.remove('rb-on');
  }
  function rbHero() {
    var r = store.rw, own = !!r.owned.theme_paradox, on = RW.equipped(r, 'theme').id === 'theme_paradox';
    return own ? (on ? '<span class="rb-own">✓ You are wearing it</span>' : '<button type="button" class="rb-wear" data-rweq="theme_paradox">Wear Reality Breaker</button>') :
      '<span class="rb-lock">0.1% from a Chronos spin · it can never be bought</span>' + (chLive() ? '<button type="button" class="rb-wear" data-rbspin="1">Go to the spin</button>' : '');
  }
  function renderRB() {   // the page lives on <body> (over the whole app); the screen under it stays empty
    setBar('Reality Breaker', 'Legacy theme');
    view.innerHTML = '<section class="screen rbhold"></section>';
    if (rb && rb.el.isConnected) { rb.el.querySelector('.rb-act').innerHTML = rbHero(); return; }
    var el = document.createElement('div'), reduce = gsReduce();
    el.className = 'rbp'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Reality Breaker, Legacy theme');
    el.innerHTML = '<div class="rb-stage tl-paradox' + (reduce ? ' px-low' : '') + '" aria-hidden="true">' + TLAYER.paradox() + '</div><i class="rb-shade" aria-hidden="true"></i><i class="rb-fl" aria-hidden="true"></i>' +
      '<div class="rb-ui"><header class="rb-top"><button type="button" class="rb-x" data-rbx="1" aria-label="Back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
        '<span class="rb-brand"><b>' + esc(MOD.logo || MOD.short + ' / STUDY') + '</b><small>' + esc(MOD.name) + ' · theme preview</small></span><span class="rb-chip">✦ 0.1% · LEGACY</span></header>' +
        '<div class="rb-sig"><small>Reality signature</small><b id="rb-realm">I / EMBER RIFT</b></div>' +
        '<div class="rb-hero"><span class="rb-k">Legacy 001 <i>/</i> Dimensional anomaly</span><h1>Reality<br>Breaker<em>.</em></h1>' +
          '<p>The universe was never meant to bend this far. Watch existence fracture, reveal impossible worlds, and rebuild itself.</p><div class="rb-act">' + rbHero() + '</div></div>' +
        '<div class="rb-cards"><div class="rb-c"><small>01 / Anatomy</small><b>Visual pathway</b><span class="rwbar"><i style="width:72%"></i></span><em>72% complete</em></div>' +
          '<div class="rb-c"><small>02 / Physiology</small><b>Hearing &amp; balance</b><span class="rwbar"><i style="width:46%"></i></span><em>46% complete</em></div>' +
          '<div class="rb-c"><small>03 / Histology</small><b>Layers of the retina</b><span class="rwbar"><i style="width:85%"></i></span><em>85% complete</em></div></div></div>' +
      '<div class="rb-dock"><div class="rb-ph"><b id="rb-phase">Stillness</b><span class="rb-bar"><i id="rb-fill"></i></span><small id="rb-time">0.0 / 28s · live preview</small></div>' +
        '<div class="rb-btns"><button type="button" data-rb="replay">Replay</button><button type="button" data-rb="break">Break reality</button><button type="button" data-rb="realm">Next realm</button>' +
        '<button type="button" data-rb="pause" aria-pressed="false">Pause</button><button type="button" data-rb="ui" aria-pressed="false">Hide UI</button><button type="button" data-rb="low" aria-pressed="' + reduce + '">Low motion</button></div></div>';
    document.body.appendChild(el);
    document.documentElement.classList.add('rb-on');
    rb = { el: el, stage: el.querySelector('.rb-stage'), paused: false, tick: 0, phase: el.querySelector('#rb-phase'), time: el.querySelector('#rb-time'), fill: el.querySelector('#rb-fill'), realm: el.querySelector('#rb-realm'), last: -1 };
    rbLoop();
  }
  function rbLoop() {   // the dock's readout: the phase, the time in the cycle and the realm showing (ten times a second)
    if (!rb) return;
    clearTimeout(rb.tick);
    if (!rb.el.isConnected) { rbUnmount(); return; }
    var G = rbClock() % 112000, realm = Math.floor(G / 28000), t = (G % 28000) / 1000, ph = PX_PH[0][1];
    PX_PH.forEach(function (p) { if (t >= p[0]) ph = p[1]; });
    rb.phase.textContent = ph; rb.time.textContent = t.toFixed(1) + ' / 28s · ' + (rb.paused ? 'paused' : 'live preview'); rb.fill.style.width = (t / 28 * 100).toFixed(2) + '%';
    if (realm !== rb.last) { rb.last = realm; rb.realm.textContent = (PX_REALMS[realm][0] + ' / ' + PX_REALMS[realm][1]).toUpperCase(); rb.el.setAttribute('data-realm', realm); }
    rb.tick = setTimeout(rbLoop, 100);
  }
  function rbFlash() { if (!rb) return; var f = rb.el.querySelector('.rb-fl'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
  function rbAct(k, btn) {
    if (!rb) return;
    var G = rbClock() % 112000, realm = Math.floor(G / 28000), t = G % 28000;
    if (k === 'replay') { rbJump(realm * 28000); rbFlash(); }
    else if (k === 'break') rbJump(realm * 28000 + 18300);
    else if (k === 'realm') { rbJump(((realm + 1) % 4) * 28000 + (t >= 12600 && t < 24000 ? t : 12600)); rbFlash(); }
    else if (k === 'pause') {
      rb.paused = !rb.paused;
      rbAnims().forEach(function (a) { try { if (rb.paused) a.pause(); else a.play(); } catch (e) {} });
      btn.setAttribute('aria-pressed', rb.paused); btn.textContent = rb.paused ? 'Play' : 'Pause';
    }
    else if (k === 'ui') { var hid = rb.el.classList.toggle('rb-noui'); btn.setAttribute('aria-pressed', hid); btn.textContent = hid ? 'Show UI' : 'Hide UI'; }
    else if (k === 'low') { var lo = rb.stage.classList.toggle('px-low'); btn.setAttribute('aria-pressed', lo); requestAnimationFrame(function () { if (rb) rbSync(); }); }
    rbLoop();
  }
  function pxAssemble(sh) {   // Reality Breaker's pop-ups: glass shards fly together where the panel will be, then it settles in under them
    if (!sh || !document.documentElement.classList.contains('theme-paradox') || gsReduce() || !sh.animate) return;
    var r = sh.getBoundingClientRect(), o = document.createElement('div'), P = [], i, j, k = 0, h = '';
    if (!r.width) return;
    for (i = 0; i <= 3; i++) { P.push([]); for (j = 0; j <= 3; j++) P[i].push([i / 3 * 100 + (i % 3 ? (Math.random() - .5) * 16 : 0), j / 3 * 100 + (j % 3 ? (Math.random() - .5) * 16 : 0)]); }
    var tri = function (a, b, c) { var pts = [a, b, c].map(function (q) { return q[0].toFixed(1) + '% ' + q[1].toFixed(1) + '%'; }).join(',');
      h += '<i style="clip-path:polygon(' + pts + ');-webkit-clip-path:polygon(' + pts + ')"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><polygon points="' + [a, b, c].map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ') + '" fill="none" stroke="#e6dcff" stroke-width="2.4" vector-effect="non-scaling-stroke"/></svg></i>'; };
    for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) { if ((i + j) % 2) { tri(P[i][j], P[i + 1][j], P[i + 1][j + 1]); tri(P[i][j], P[i + 1][j + 1], P[i][j + 1]); } else { tri(P[i][j], P[i + 1][j], P[i][j + 1]); tri(P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]); } }
    o.className = 'px-asm'; o.setAttribute('aria-hidden', 'true');
    o.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;border-radius:18px';
    o.innerHTML = h; document.body.appendChild(o);
    Array.prototype.forEach.call(o.children, function (p) {
      var a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 120;
      p.animate([{ transform: 'translate(' + (Math.cos(a) * d).toFixed(0) + 'px,' + (Math.sin(a) * d).toFixed(0) + 'px) rotate(' + ((Math.random() - .5) * 120).toFixed(0) + 'deg) scale(.7)', opacity: 0 },
        { opacity: 1, offset: .5 }, { transform: 'none', opacity: 1 }], { duration: 360 + k++ * 9, easing: 'cubic-bezier(.2, .8, .25, 1)', fill: 'both' });
    });
    o.animate([{ opacity: 1 }, { opacity: 1, offset: .55 }, { opacity: 0 }], { duration: 720, fill: 'forwards' });
    setTimeout(function () { if (o.parentNode) o.parentNode.removeChild(o); }, 760);
  }
  document.addEventListener('pointerdown', function (e) {   // Reality Breaker: a press sends a dimensional ripple through the button
    if (!document.documentElement.classList.contains('theme-paradox') || !e.target.closest || gsReduce()) return;
    var b = e.target.closest('.btn, .pill, .gs-cta, .gsu-ok, .chs-b, .rb-btns button');
    if (!b || b.disabled) return;
    var r = b.getBoundingClientRect(), s = document.createElement('i'), d = Math.max(r.width, r.height) * 2.4;
    s.className = 'px-rip'; s.setAttribute('aria-hidden', 'true');
    s.style.cssText = 'left:' + (e.clientX - r.left) + 'px;top:' + (e.clientY - r.top) + 'px;width:' + d + 'px;height:' + d + 'px';
    b.appendChild(s); setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 720);
  }, true);
  function chOdds() {
    var nm = { f1: '1 Time Fragment', f2: '2 Time Fragments', f3: '3 Time Fragments', f5: '5 Time Fragments', f10: '10 Time Fragments', set: 'The whole Chronos set', legacy: 'Legacy: Eternal Paradox' };
    sheet('Chronos', 'Drop rates', '<table class="chodds"><tbody>' + RW.POOL.map(function (p) { return '<tr class="r-' + CH_LAB[p.k][1] + '"><td>' + nm[p.k] + '</td><td>' + p.p + '%</td></tr>'; }).join('') + '</tbody></table>' +
      '<p>One spin costs ✦ ' + RW.EVENT.spin1 + ', ten cost ✦ ' + RW.EVENT.spin10 + '. Every spin pays at least one fragment, so the exchange is your guarantee: there is no hidden counter.</p>' +
      '<p>The jackpots are locked at first: the whole set can only drop from your ' + RW.EVENT.setFrom + 'th spin and the Legacy theme from your ' + RW.EVENT.legacyFrom + 'th. Before that those slots pay 1 Time Fragment.</p><p>If you win the set or the Legacy theme again, you get ' + RW.EVENT.dupSet + ' or ' + RW.EVENT.dupLegacy + ' fragments instead. The event ends on ' + new Date(RW.EVENT.end).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) + ' and never returns.</p>');
  }
  function chSpin(n) {
    if (chBusy) return;
    var screen = top();
    var r = rwSync(), res = RW.spin(r, n, Date.now());
    if (!res.ok) { rwSay(res.reason === 'coins' ? 'You need ✦ ' + res.need.toLocaleString() + ' more Star Orbs.' : res.reason === 'ended' ? 'Chronos has ended.' : 'That spin can’t be done.'); return; }
    save(); chBusy = true; haptic();
    var best = res.results.slice().sort(function (a, b) { return CH_RANK[b.k] - CH_RANK[a.k]; })[0], idx = [], k, rot = $('ch-rot');
    CH_SEG.forEach(function (s, i) { if (s === best.k) idx.push(i); });
    k = idx[Math.floor(Math.random() * idx.length)];
    var cur = ((chRot % 360) + 360) % 360, target = (360 - (k * 30 + 15)) % 360, jitter = (Math.random() - .5) * 18;
    chRot += 360 * (n === 10 ? 4 : 6) + ((target - cur + 360) % 360) + jitter;
    var ms = gsReduce() ? 0 : n === 10 ? 2600 : 3800;
    Array.prototype.forEach.call(view.querySelectorAll('[data-chspin]'), function (b) { b.disabled = true; });
    if (rot) { rot.style.transition = 'transform ' + ms + 'ms cubic-bezier(.12, .78, .14, 1)'; rot.style.transform = 'rotate(' + chRot + 'deg)'; }
    var wh = view.querySelector('.chs-wheel'); if (wh) wh.classList.add('spinning');
    setTimeout(function () {
      if (wh) wh.classList.remove('spinning');
      if (top() === screen && shopF === 'chronos') chReveal(res, n);
      else chBusy = false;
    }, ms + 150);
  }
  function chReveal(res, n) {   // the results: one card, or ten that flip over one after another; a set or Legacy win gets its own moment
    var el = document.createElement('div');
    var jackpots = res.results.filter(function (x) { return !x.dup && (x.k === 'legacy' || x.k === 'set'); });
    var legacy = jackpots.some(function (x) { return x.k === 'legacy'; });
    var actions = legacy ? '<button type="button" class="gs-cta chr-see" data-rweq="theme_paradox">Wear Reality Breaker</button>' +
      '<button type="button" class="gsu-ok" data-rbopen="1">See the theme</button>' : '';
    var card = function (x, i) {
      var lab = CH_LAB[x.k], t = x.k === 'legacy' ? (x.dup ? 'Legacy again: +' + x.frag : 'LEGACY') : x.k === 'set' ? (x.dup ? 'Set again: +' + x.frag : 'THE SET') : '+' + x.frag;
      return '<span class="chr-c r-' + lab[1] + (x.k === 'legacy' && !x.dup ? ' leg' : '') + '" style="--i:' + i + '"><span class="chr-in"><span class="chr-back" aria-hidden="true">⧗</span><span class="chr-front">' +
        (x.k === 'legacy' || x.k === 'set' ? '<b class="chr-big">' + (x.k === 'legacy' ? '∞' : '⏳') + '</b>' : FRAG) + '<b>' + t + '</b><small>' + (x.k === 'legacy' ? (x.dup ? 'Time Fragments' : 'Eternal Paradox') : x.k === 'set' ? (x.dup ? 'Time Fragments' : 'All Chronos items') : 'Time Fragment' + (x.frag > 1 ? 's' : '')) + '</small></span></span></span>';
    };
    el.className = 'chr' + (jackpots.length ? (legacy ? ' win-legacy' : ' win-set') : '') + (n === 10 ? ' ten' : '');
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Spin results');
    el.innerHTML = '<div class="chr-bg" aria-hidden="true"></div>' + (legacy ? '<svg class="chr-crack" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M50 50L38 30L42 14L30 0M38 30L18 26L0 30M50 50L66 34L72 18L88 4M66 34L86 40L100 36M50 50L58 70L52 86L60 100M58 70L78 74L100 82M50 50L30 62L14 60L0 70M30 62L26 82L18 100"/></svg>' : '') +
      '<div class="chr-in0"><span class="chr-k">' + (legacy ? 'Legacy unlocked' : jackpots.length ? 'Jackpot · the whole set' : n === 10 ? '10 spins' : 'Spin result') + '</span>' +
      '<b class="chr-sum">+' + res.got + ' Time Fragment' + (res.got === 1 ? '' : 's') + (res.items.length ? ' · ' + res.items.length + ' new item' + (res.items.length > 1 ? 's' : '') : '') + '</b>' +
      '<div class="chr-grid">' + res.results.map(card).join('') + '</div><span class="chr-btns">' + actions + '<button type="button" class="gs-cta" data-chagain="' + n + '">Spin ×' + n + ' again</button><button type="button" class="gsu-ok" data-chdone="1">Done</button></span></div>';
    if (jackpots.length) {   // show all new prizes, with Legacy first if it landed anywhere in the batch
      var won = res.items.map(function (id) { return RW.item(id); }).filter(Boolean);
      if (legacy && won.length > 1) won.sort(function (a, b) { return Number(!!b.gacha) - Number(!!a.gacha); });
      el.classList.add('cg');
      el.querySelector('.chr-in0').setAttribute('hidden', '');
      el.insertAdjacentHTML('beforeend', '<div class="chr-cg" role="button" tabindex="0" data-chcg="1"><i class="chr-cg-rays" aria-hidden="true"></i><span class="chr-cg-k">' + (legacy ? '✦ Legacy unlocked' : '⏳ Jackpot · 0.5%') + '</span>' +
        '<b class="chr-cg-t">Congratulations!</b><span class="chr-cg-s">' + (legacy ? 'Eternal Paradox: Reality Breaker is yours.' : 'You won the whole Chronos set: ' + won.length + ' items.') + '</span><small class="chr-cg-tap">Tap to see what you won</small></div>' +
        '<div class="chr-show" hidden><span class="chr-k">' + (legacy ? 'Legacy · the rarest look' : 'The Chronos set') + '</span><b class="chr-sum">' + (legacy && won.length === 1 ? 'Reality Breaker' : won.length + ' new items') + '</b>' +
        '<div class="chr-sg' + (won.length === 1 ? ' one' : '') + '">' + won.map(function (it, i) {
          var kind = ''; SHOPK.forEach(function (k) { if (k[0] === it.kind) kind = k[2]; });
          return '<span class="chr-it r-' + rarity(it)[0] + '" style="--i:' + i + '"><span class="chr-pv">' + (it.kind === 'theme' ? '<span class="rwswatch ' + it.id + '" aria-hidden="true"><i></i><i></i><i></i></span>' : shopPreview(it, false)) + '</span><b>' + esc(it.name) + '</b><small>' + esc(kind) + '</small></span>';
        }).join('') + '</div><span class="chr-btns">' + actions + '<button type="button" class="gs-cta" data-chcont="1">Continue</button></span></div>');
    }
    document.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('open'); });
    if (jackpots.length) { haptic(); el._cg = setTimeout(function () { chCgNext(el); }, 2600); }
  }
  function chCgNext(el) {   // Congratulations -> the items won -> (Continue) the spin's results
    if (!el || !el.isConnected) return;
    clearTimeout(el._cg);
    var cg = el.querySelector('.chr-cg'), sh = el.querySelector('.chr-show');
    if (cg && !cg.hidden) { cg.hidden = true; if (sh) sh.hidden = false; return; }
    if (sh && !sh.hidden) { sh.hidden = true; el.classList.remove('cg'); el.querySelector('.chr-in0').removeAttribute('hidden'); }
  }
  function chClose(again) {
    var el = document.querySelector('.chr'); if (el) el.parentNode.removeChild(el);
    chBusy = false; redraw();
    if (again) setTimeout(function () { chSpin(again); }, 60);
  }
  function gsLoadout(r) {
    if (gsEdit) return gsLookEditor(r);
    var lv = RW.getLevelProgress(r.xp).level, bn = RW.equipped(r, 'banner').id, fx = RW.equipped(r, 'fx').id, ti = RW.equipped(r, 'title');
    var all = RW.SHOP.filter(function (s) { return !s.free; }), mine = all.filter(function (s) { return r.owned[s.id]; }).length;
    var h = '<div class="gsban gs-rv"><span class="gsban-ic" aria-hidden="true">🎒</span><span class="gs-eyebrow">' + GSCAT.loadout[2] + '</span><h2>Loadout</h2>' +
      '<span class="gsban-n">' + mine + ' of ' + all.length + ' looks owned · tap Change to swap a slot</span></div>' +
      '<div class="gslo-show gs-rv"><span class="rwcover decor ' + bn + '" aria-hidden="true">' + bnHtml(bn) + fxHtml(fx, 12) + '</span>' +
      '<div class="gslo-me"><span class="gslo-av">' + avatarHtml(84) + '</span><span class="gslo-id"><b>' + esc(profName() || 'You') + '</b>' +
      (ti.id !== 'title_none' ? '<span class="rwtitle ' + ti.id + '">' + esc(ti.name) + '</span>' : '') + '<small>Level ' + lv + '</small></span></div></div>' + gsLooksHtml(r) + gsSecHead('Slots', '') + '<div class="gslo-grid">';
    SHOPK.forEach(function (g) {
      var k = g[0]; if (k === 'bundle') return;
      var eq = RW.equipped(r, k), q = eq.free ? null : rarity(eq), open = gsSlotOpen === k;
      var have = RW.SHOP.filter(function (x) { return x.kind === k && !x.free && r.owned[x.id]; }).length;
      h += '<div class="gslo-slot gs-rv ' + (q ? 'r-' + q[0] : 'r-none') + (open ? ' open' : '') + '"><span class="gslo-k"><span aria-hidden="true">' + GSCAT[k][1] + '</span> ' + GSKIND[k] + '</span>' +
        '<span class="gslo-pv">' + shopPreview(eq) + '</span><span class="gslo-nm"><b>' + esc(eq.name) + '</b><small>' + (q ? q[1] : 'Default') + '</small></span>' +
        '<button type="button" class="gslo-chg" data-gsslot="' + k + '" aria-expanded="' + open + '">' + (open ? 'Close' : 'Change') + '<small>' + have + ' owned</small></button></div>';
      if (open) {
        h += '<div class="gslo-pick">' + RW.SHOP.filter(function (x) { return x.kind === k && (x.free || r.owned[x.id]); }).map(function (x) {
          var on = x.id === eq.id, xq = x.free ? null : rarity(x);
          return '<button type="button" class="gslo-opt ' + (xq ? 'r-' + xq[0] : 'r-none') + (on ? ' on' : '') + '"' + (on ? ' disabled aria-pressed="true"' : ' data-rweq="' + x.id + '"') + '>' +
            '<span class="gslo-pv">' + shopPreview(x) + '</span><b>' + esc(x.name) + '</b><small>' + (on ? '✓ Wearing' : xq ? xq[1] : 'Default') + '</small></button>';
        }).join('') + '<button type="button" class="gslo-opt gslo-more" data-gscat="' + k + '"><span class="gslo-pv">+</span><b>Get more</b><small>' + g[1] + '</small></button></div>';
      }
    });
    return h + '</div>';
  }
  /* click and drag to scroll sideways with a mouse (fingers already can): it follows the pointer, then glides on a little.
     A drag never counts as a tap, so letting go over a tab does not open it. */
  function gsDrag(el, o) {
    if (!el || el._drag) return;
    el._drag = 1; o = o || {};
    var down = false, moved = false, x0 = 0, lx = 0, lt = 0, vx = 0, raf = 0;
    el.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; moved = false; x0 = lx = e.clientX; el._s0 = el.scrollLeft; lt = Date.now(); vx = 0; cancelAnimationFrame(raf);
    });
    el.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - x0;
      if (!moved) {
        if (Math.abs(dx) < 6) return;
        moved = true; el.classList.add('dragging'); if (o.start) o.start(el);
        try { el.setPointerCapture(e.pointerId); } catch (er) {}
      }
      el.scrollLeft = el._s0 - dx;
      var now = Date.now(); vx = (e.clientX - lx) / Math.max(1, now - lt); lx = e.clientX; lt = now;
    });
    var up = function (e) {
      if (!down) return;
      down = false;
      if (!moved) return;
      el.classList.remove('dragging'); el._dragAt = Date.now();
      if (o.end) { o.end(el, e.clientX - x0); return; }
      var v = -vx * 16;   // the glide: carry on at the release speed, slowing down
      var step = function () { if (Math.abs(v) < .4) return; el.scrollLeft += v; v *= .93; raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('click', function (e) { if (el._dragAt && Date.now() - el._dragAt < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
  }
  function gsRailBar() {   // the slider under the category bar: shows where you are, and can be dragged (or tapped) too
    var rail = $('gsrail'), bar = view.querySelector('.gsrail-bar'), th = bar && bar.firstChild;
    if (!rail || !th) return;
    var draw = function () {
      var all = rail.scrollWidth, see = rail.clientWidth, k = see / Math.max(1, all);
      bar.hidden = k >= .995;
      th.style.width = (k * 100).toFixed(2) + '%';
      th.style.left = (all > see ? rail.scrollLeft / (all - see) * (1 - k) * 100 : 0).toFixed(2) + '%';
    };
    draw();
    if (rail._bar) return;
    rail._bar = 1;
    rail.addEventListener('scroll', draw, { passive: true });
    var down = false, x0 = 0, s0 = 0;
    bar.addEventListener('pointerdown', function (e) {
      var r = bar.getBoundingClientRect(), t = th.getBoundingClientRect();
      if (e.clientX < t.left || e.clientX > t.right) rail.scrollLeft += (e.clientX < t.left ? -1 : 1) * rail.clientWidth * .8;   // a tap beside the thumb pages along
      down = true; x0 = e.clientX; s0 = rail.scrollLeft; bar.classList.add('dragging');
      try { bar.setPointerCapture(e.pointerId); } catch (er) {}
      e.preventDefault();
    });
    bar.addEventListener('pointermove', function (e) { if (down) rail.scrollLeft = s0 + (e.clientX - x0) * rail.scrollWidth / Math.max(1, bar.clientWidth); });
    var up = function () { down = false; bar.classList.remove('dragging'); };
    bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
  }
  function gsSecHead(t, right) { return '<div class="sechead gs-sec gs-rv"><h2>' + t + '</h2>' + (right ? '<span class="mono">' + right + '</span>' : '') + '</div>'; }
  function gsSlideHtml(b, r, i) {
    var p = RW.bundlePrice(r, b.id), fx = b.items.map(function (id) { return RW.item(id); }).filter(function (s) { return s && s.kind !== 'title'; })
      .sort(function (x, y) { return rarN(y) - rarN(x); });
    var n = fx.length >= 6 ? 6 : Math.min(fx.length, 4);
    return '<section class="gsslide gsfeat" aria-roledescription="slide"><div class="gsf-art' + (n < 6 ? ' stack' : '') + '" style="--rows:' + Math.max(1, n - 1) + '" aria-hidden="true">' + fx.slice(0, n).map(function (s, j) {
        return '<span class="gsf-it r-' + rarity(s)[0] + (j ? '' : ' big') + '">' + shopPreview(s) + '<span class="gsf-cap"><b>' + esc(s.name) + '</b><small>' + (GSKIND[s.kind] || '') + '</small></span></span>';
      }).join('') + '</div>' +
      '<div class="gsf-info"><span class="gs-tags">' + (i ? '<span class="gs-rar">Bundle</span>' : '<span class="gs-rib">★ Featured</span>') + (p.left.length ? '<span class="gs-off">−' + Math.round(RW.BUNDLE_OFF * 100) + '%</span>' : '') + '</span>' +
      '<h2>' + esc(b.icon + ' ' + b.name.replace(/ bundle$/, '')) + '</h2><p>' + b.items.length + ' items' + (i ? '' : ' · leaves in <b class="gs-timer">' + gsLeft() + '</b>') + '</p>' +
      '<div class="gsf-buy">' + (p.left.length ? '<span class="gs-price">✦ <b>' + p.price.toLocaleString() + '</b><s>' + p.full.toLocaleString() + '</s></span>' : '<span class="gs-price own">✓ You own all of it</span>') +
      '<button class="gs-cta" type="button" data-shopgo="' + b.id + '">View bundle</button></div></div></section>';
  }
  function itemLi(s, r, d, hrs) {   // one item: its window (tap it to inspect) with the rarity, its name and kind, a Try button where it has one, the price and Buy / Wear
    var own = !!r.owned[s.id], on = RW.equipped(r, s.kind).id === s.id, short = s.price - r.coins, rr = rarity(s), kind = '';
    SHOPK.forEach(function (k) { if (k[0] === s.kind) kind = k[2]; });
    var tryB = s.kind === 'intro' ? 'Play it' : s.kind === 'tiles' || s.kind === 'cards' ? 'See it' : s.kind === 'theme' ? 'Try it · ' + trySecs(s.id) + 's' : '';
    var ad = RW.addedIn ? RW.addedIn(s.id) : { rank: 0 }, fresh = RW.isNew && RW.isNew(s.id);
    return '<li class="sitem gs-rv k-' + s.kind + ' r-' + rr[0] + (rr[0] === 'legendary' && !hrs ? ' big' : '') + (own ? ' is-own' : '') + (on ? ' is-on' : '') + (fresh ? ' is-new' : '') + '" data-p="' + (s.price || 0) + '" data-r="' + rarN(s) + '" data-a="' + (ad.rank * 1000 + RW.SHOP.indexOf(s)) + '" style="--d:' + (d || 0) + '">' +
      '<span class="swin" data-gsinspect="' + s.id + '" role="button" tabindex="0" aria-label="Inspect ' + esc(s.name) + '">' + shopPreview(s, true) +
      '<span class="srar">' + rr[1] + '</span>' + (own ? '<span class="sown">' + (on ? '✓ Wearing' : '✓ Owned') + '</span>' : hrs ? '<span class="sleave">⏱ ' + hrs + 'h</span>' : '') + '</span>' +
      '<span class="sname" data-gsinspect="' + s.id + '"><b>' + esc(s.name) + (fresh ? ' <i class="snew">NEW</i>' : '') + (s.event ? ' <i class="slim">' + (s.gacha ? 'LEGACY' : 'GACHA EXCLUSIVE') + '</i>' : '') + '</b><small>' + kind + '</small></span>' + (s.desc ? '<span class="sdesc">' + esc(s.desc) + '</span>' : '') +
      (tryB ? '<button class="linkish" type="button" data-rwtry="' + s.id + '">' + tryB + '</button>' : '') + gsBuy(s, r, own, on, short) + '</li>';
  }
  function gsBuy(s, r, own, on, short) {
    if (s.earn && !own) return '<span class="sbuy"><span class="ch-only">Earned in the ZENO Examiner</span></span>';   // can never be bought
    if (s.event && !own) return '<span class="sbuy">' + (s.gacha ? '<span class="ch-only">Spin only · 0.1%</span><button class="btn ghost" type="button" data-rbopen="1">See it</button>' : '<b class="coin">' + FRAG + ' ' + s.frag + '</b><button class="btn" type="button" data-chunlock="' + s.id + '"' +
      ((r.frag || 0) < s.frag || !chLive() ? ' disabled' : '') + '>' + (!chLive() ? 'Event ended' : (r.frag || 0) < s.frag ? 'Need ' + (s.frag - (r.frag || 0)) + ' more' : 'Unlock') + '</button>') + '</span>';
    return '<span class="sbuy">' + (own ? '' : '<b class="coin">✦ ' + s.price.toLocaleString() + '</b>') +
      (own ? (on ? '<button class="btn" type="button" data-rwuneq="' + s.kind + '" aria-pressed="true">Wearing ✓</button>' : '<button class="btn ghost" type="button" data-rweq="' + s.id + '">Wear</button>')
        : '<button class="btn" type="button" data-rwbuy="' + s.id + '"' + (short > 0 ? ' disabled' : '') + '>' + (short > 0 ? 'Need ' + short.toLocaleString() + ' more' : 'Buy') + '</button>') + '</span>';
  }

  /* the moving parts: the countdowns, the carousel, cards rising in, the Next up gate */
  var gsVis = null;
  function gsHalt() {
    if (gsVis) { gsVis.disconnect(); gsVis = null; }
    clearInterval(gsTick); gsTick = 0; clearInterval(gsCar); gsCar = 0; clearTimeout(gsCarHold); gsCarHold = 0; clearTimeout(gsCharge); gsCharge = 0;
    if (gsRv) { gsRv.disconnect(); gsRv = null; }
    if (gsGateObs) { gsGateObs.disconnect(); gsGateObs = null; }
    gsGateOn = false;
  }
  function gsStart() {
    var day = Math.floor(Date.now() / 864e5);
    gsTick = setInterval(function () {   // the countdowns tick while the shop is open; at midnight the new picks come in
      var t = gsLeft(), els = view.querySelectorAll('.gs-timer');
      if (!gsIn()) { clearInterval(gsTick); gsTick = 0; return; }
      if (Math.floor(Date.now() / 864e5) !== day) { redraw(); return; }
      Array.prototype.forEach.call(els, function (e) { e.textContent = t; });
      var ct = view.querySelectorAll('.ch-timer'); if (ct.length) { if (!chLive()) { redraw(); return; } var cl = chLeft(); Array.prototype.forEach.call(ct, function (e) { e.textContent = cl; }); }
      if (gsRv) Array.prototype.forEach.call(view.querySelectorAll('.gs-rv:not(.in)'), function (el) { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('in'); });
    }, 1000);
    var reduce = gsReduce(), sdt = !reduce && !!(window.CSS && CSS.supports && CSS.supports('animation-timeline: view()'));
    document.documentElement.classList.toggle('gs-sdt', sdt);
    document.documentElement.classList.toggle('gs-anim', !reduce && !sdt && 'IntersectionObserver' in window);
    gsArtFit();
    if (!reduce && !sdt && 'IntersectionObserver' in window) {
      gsRv = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); gsRv.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -6% 0px', threshold: .08 });
      Array.prototype.forEach.call(view.querySelectorAll('.gs-rv'), function (el) { gsRv.observe(el); });
    }
    if ('IntersectionObserver' in window) {
      gsVis = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('gs-vis', e.isIntersecting); }); }, { rootMargin: '80px 0px' });
      Array.prototype.forEach.call(view.querySelectorAll('.sitem, .rwbundle, .gsslide, .gscoll, .gsban'), function (el) { gsVis.observe(el); });
    } else Array.prototype.forEach.call(view.querySelectorAll('.sitem, .rwbundle, .gsslide'), function (el) { el.classList.add('gs-vis'); });
    var gate = view.querySelector('.gsgate');
    gsMoved = false; gsY0 = window.scrollY; gsArm = Date.now() + 400;   // the app's own scrolling right after drawing is not you scrolling
    if (gate && 'IntersectionObserver' in window) {
      gsGateObs = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          gsGateOn = e.intersectionRatio >= .9;
          if (gsGateOn && gsMoved) gsChargeGo(); else if (!gsGateOn) gsChargeStop();
        });
      }, { threshold: [0, .5, .9, 1] });
      gsGateObs.observe(gate);
    }
    gsApply();
    gsDrag($('gsrail'));
    Array.prototype.forEach.call(view.querySelectorAll('.gslo-pick, .gsf-rar'), function (el) { gsDrag(el); });
    gsDrag($('gscar'), {   // the carousel: free while dragged, then it settles on a slide (one over if you dragged far enough)
      start: function (el) { el.style.scrollSnapType = 'none'; gsCarPause(); },
      end: function (el, dx) { el.style.scrollSnapType = ''; var w = Math.max(1, el.clientWidth), from = Math.round(el._s0 / w); gsSlideTo(Math.abs(dx) > 40 ? from + (dx < 0 ? 1 : -1) : from); }
    });
    gsRailBar();
    var car = $('gscar');
    if (car && car.children.length > 1) {
      car.scrollLeft = gsSlide * car.clientWidth;
      var t0 = 0;
      car.addEventListener('scroll', function () {   // swiping: the dots follow, and the carousel waits before it moves on again
        clearTimeout(t0); t0 = setTimeout(function () { var i = Math.round(car.scrollLeft / Math.max(1, car.clientWidth)); if (i !== gsSlide) { gsSlide = i; gsDots(); } }, 60);
      }, { passive: true });
      ['pointerdown', 'touchstart'].forEach(function (ev) { car.addEventListener(ev, gsCarPause, { passive: true }); });
      if (!reduce) gsCar = setInterval(function () { gsSlideTo(gsSlide + 1); }, 6000);
      gsDots();
    }
  }
  function gsCarPause() { clearInterval(gsCar); gsCar = 0; clearTimeout(gsCarHold); gsCarHold = setTimeout(function () { if (top().t === 'shop' && $('gscar') && !gsReduce()) gsCar = setInterval(function () { gsSlideTo(gsSlide + 1); }, 6000); }, 9000); }
  function gsSlideTo(i) {
    var car = $('gscar'); if (!car) return;
    var n = car.children.length; gsSlide = ((i % n) + n) % n;
    try { car.scrollTo({ left: gsSlide * car.clientWidth, behavior: 'smooth' }); } catch (e) { car.scrollLeft = gsSlide * car.clientWidth; }
    gsDots();
  }
  function gsDots() {
    Array.prototype.forEach.call(view.querySelectorAll('[data-gsslide]'), function (b, i) {
      b.classList.remove('on'); if (i === gsSlide) { void b.offsetWidth; b.classList.add('on'); }
      b.setAttribute('aria-current', i === gsSlide ? 'true' : 'false');
    });
    var c = view.querySelector('.gscar'); if (c) c.classList.toggle('held', !gsCar);
  }
  window.addEventListener('scroll', function () {
    if (Date.now() < gsArm) { gsY0 = window.scrollY; return; }
    if (!gsMoved && Math.abs(window.scrollY - gsY0) > 40) { gsMoved = true; if (gsGateOn) gsChargeGo(); }
  }, { passive: true });
  function gsPush(e) {   // already at the bottom: another scroll down (wheel or a swipe up) charges the gate too
    if (top().t !== 'shop' || !gsGateOn || Date.now() < gsArm) return;
    if (e.type === 'wheel' && e.deltaY <= 0) return;
    gsMoved = true; gsChargeGo();
  }
  window.addEventListener('wheel', gsPush, { passive: true });
  var gsTouchY = 0;
  window.addEventListener('touchstart', function (e) { gsTouchY = e.touches[0] ? e.touches[0].clientY : 0; }, { passive: true });
  window.addEventListener('touchmove', function (e) { if (e.touches[0] && gsTouchY - e.touches[0].clientY > 24) gsPush(e); }, { passive: true });
  function gsChargeGo() {
    var g = view.querySelector('.gsgate');
    if (!g || gsCharge || gsBusy) return;
    g.classList.add('charging');
    gsCharge = setTimeout(function () { gsCharge = 0; if (g.isConnected && g.classList.contains('charging')) gsGo(g.getAttribute('data-gscat'), 'next'); }, gsReduce() ? 400 : 1100);
  }
  function gsChargeStop() { clearTimeout(gsCharge); gsCharge = 0; var g = view.querySelector('.gsgate'); if (g) g.classList.remove('charging'); }
  function gsInd(anim) {   // the tab bar's sliding underline, under the open category, and that tab scrolled into view
    var rail = $('gsrail'), on = rail && rail.querySelector('button.on'), ind = rail && rail.querySelector('.gsrail-ind');
    if (!on || !ind) return;
    ind.style.transition = anim ? '' : 'none';
    ind.style.width = on.offsetWidth + 'px'; ind.style.transform = 'translateX(' + on.offsetLeft + 'px)';
    if (!anim) { void ind.offsetWidth; ind.style.transition = ''; }
    var left = on.offsetLeft - (rail.clientWidth - on.offsetWidth) / 2;
    try { rail.scrollTo({ left: left, behavior: anim ? 'smooth' : 'auto' }); } catch (e) { rail.scrollLeft = left; }
  }
  function gsGo(k, how) {   // to another category: a banner sweeps across, the page changes under it, the new cards rise in
    if (gsBusy || !k || !GSCAT[k] || !$('gspage')) return;
    if (k !== 'loadout') { gsEdit = null; gsSlotOpen = ''; }
    gsChargeStop();
    if (k === shopF && !gsFocus) { gsTop(true); return; }
    shopF = k;
    if (gsReduce()) { gsSwap(); return; }
    gsSweep(how === 'next' ? 'Next up' : 'Item shop', '<span>' + GSCAT[k][1] + '</span> ' + GSCAT[k][0], GSCAT[k][2], gsSwap);
  }
  var gsSweepFinish = null;
  function gsSweep(kick, title, sub, change) {   // a slanted band sweeps across and the page changes under it; a tap on it skips it
    gsBusy = true;
    var w = document.createElement('div');
    w.className = 'gswipe'; w.setAttribute('aria-hidden', 'true');
    w.innerHTML = '<div class="gsw-band"><span class="gsw-k">' + kick + '</span><b>' + title + '</b><small>' + sub + '</small></div>';
    document.body.appendChild(w);
    var band = w.firstChild, swapped = false, t1, t2, t3;   // the page changes only once the band covers the screen, however slow the phone
    var done = function () { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); if (w.parentNode) w.parentNode.removeChild(w); gsBusy = false; gsSweepFinish = null; };
    var swap = function () {
      if (swapped) return;
      swapped = true; change();
      if (change === gsSwap && shopF === 'chronos') w.classList.add('chronos-ready');
      t3 = setTimeout(function () { w.classList.add('out'); }, 300);
    };
    gsSweepFinish = function () { swap(); done(); };
    band.addEventListener('animationend', function (e) { if (e.animationName === 'gswin') swap(); else if (e.animationName === 'gswout') done(); });
    w.addEventListener('click', function (e) { e.stopPropagation(); swap(); done(); });
    t1 = setTimeout(swap, 1000); t2 = setTimeout(done, 2400);
  }
  function gsIn() { var t = top().t; return t === 'shop' || t === 'sbundle' || t === 'chex'; }
  function gsOpenBundle(id) {   // a bundle's own page, after the band sweeps across with its name
    var b = RW.bundle(id);
    if (!b || gsBusy) return;
    var open = function () { go({ t: 'sbundle', bid: id }); };
    if (gsReduce()) { open(); return; }
    gsSweep('Bundle · ' + b.items.length + ' items', '<span>' + esc(b.icon) + '</span> ' + esc(b.name.replace(/ bundle$/, '')), Math.round(RW.BUNDLE_OFF * 100) + '% off what you don’t own yet', open);
  }
  function renderSBundle(id) {   // a bundle's page: its name, story and price with Buy bundle, then every item, moving, each one buyable on its own too
    var r = store.rw, b = RW.bundle(id);
    if (!b) { stack.pop(); renderShop(); return; }
    setBar(b.name, '✦ ' + r.coins.toLocaleString() + ' Star Orbs');
    gsArena(true);
    var p = RW.bundlePrice(r, id), short = p.price - r.coins, n = b.items.length, own = n - p.left.length, off = Math.round(RW.BUNDLE_OFF * 100);
    var items = b.items.map(function (x) { return RW.item(x); }).filter(Boolean).map(function (s, i) { return [s, i]; })
      .sort(function (x, y) { return rarN(y[0]) - rarN(x[0]) || x[1] - y[1]; }).map(function (x) { return x[0]; });
    var again = !!view.querySelector('.gsb[data-bid="' + id + '"]');
    view.innerHTML = '<section class="screen shop gsb" data-bid="' + esc(id) + '">' + testNote() + '<p class="xhint" id="rw-state" aria-live="polite"></p>' +
      '<div class="gsbhead' + (p.left.length ? '' : ' is-own') + '"><span class="gsbh-ic" aria-hidden="true">' + esc(b.icon) + '</span>' +
      '<span class="gs-tags"><span class="gs-rar">Bundle · ' + n + ' items</span>' + (p.left.length ? '<span class="gs-off">−' + off + '%</span>' : '<span class="gs-own">✓ Owned</span>') + '</span>' +
      '<h1>' + esc(b.name.replace(/ bundle$/, '')) + '</h1><p>' + esc(b.desc) + '</p>' +
      '<div class="gs-coll"><span>You own <b>' + own + '</b> / ' + n + '</span><span class="gs-collbar"><i style="width:' + pct(own, n) + '%"></i></span></div>' +
      '<div class="gsf-buy">' + (p.left.length ? '<span class="gs-price">✦ <b>' + p.price.toLocaleString() + '</b><s>' + p.full.toLocaleString() + '</s></span>' +
        '<button class="gs-cta" type="button" data-rwbundle="' + esc(id) + '"' + (short > 0 ? ' disabled' : '') + '>' + (short > 0 ? 'Need ' + short.toLocaleString() + ' more' : 'Buy bundle') + '</button>'
        : '<span class="gs-price own">✓ You own all of it</span>') + '</div>' +
      (p.left.length && own ? '<p class="gsb-note">You already own ' + own + ' of these, so you pay only for the other ' + p.left.length + '.</p>' : '') + '</div>' +
      gsSecHead('In this bundle', n + ' items') + '<ul class="rwshop sgrid">' + items.map(function (s, i) { return itemLi(s, r, i % 3); }).join('') + '</ul></section>';
    if (again) { view.querySelector('.gsb').classList.add('gs-still'); Array.prototype.forEach.call(view.querySelectorAll('.gs-rv'), function (e) { e.classList.add('in'); }); }
    winWatch(); gsStart();
  }
  function gsSwap() {
    var pg = $('gspage'); if (!pg || top().t !== 'shop') return;
    Array.prototype.forEach.call(document.querySelectorAll('#gsrail [data-gscat]'), function (b) { var on = b.getAttribute('data-gscat') === shopF; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    pg.setAttribute('data-cat', shopF); gsLast = shopF;
    var sc = view.querySelector('.screen.shop'); if (sc) sc.classList.remove('gs-still');
    pg.innerHTML = gsPageHtml(shopF, store.rw);
    winWatch(); gsTop(false); gsStart(); gsInd(true);
    pg.classList.remove('gs-enter'); void pg.offsetWidth; pg.classList.add('gs-enter'); setTimeout(function () { pg.classList.remove('gs-enter'); }, 1200);
    if (gsFocus) {   // "View bundle": that bundle, lit up, with its items unfolded
      var bl = $('b-' + gsFocus); gsFocus = '';
      if (bl) { bl.classList.add('in', 'gs-hot'); bl.scrollIntoView({ block: 'center' }); var dt = bl.querySelector('details'); if (dt) dt.open = true; setTimeout(function () { bl.classList.remove('gs-hot'); }, 2400); }
    }
  }
  function gsTop(smooth) {   // the top of the category, just under the tab bar
    var pg = $('gspage'), rail = document.querySelector('.gsrail-wrap') || $('gsrail'), bar = document.querySelector('.bar');
    if (!pg) return;
    var y = Math.max(0, pg.getBoundingClientRect().top + window.scrollY - (bar ? bar.offsetHeight : 0) - (rail ? rail.offsetHeight : 0) - 10);
    if (window.scrollY > y || !smooth) { try { window.scrollTo({ top: y, behavior: smooth ? 'smooth' : 'auto' }); } catch (e) { window.scrollTo(0, y); } }
    gsY0 = y; gsMoved = false;
  }
  function gsArena(on) {   // the shop's own dark space with its moving backdrop (the theme you try still shows: gs-try)
    var de = document.documentElement, bg = $('gsbg');
    if (on === de.classList.contains('gs-on') && (!on || bg)) return;
    de.classList.toggle('gs-on', on);
    if (!on) de.classList.remove('gs-try', 'gs-anim', 'gs-sdt');
    if (on && !bg) document.body.insertAdjacentHTML('beforeend', '<div id="gsbg" aria-hidden="true"><i></i><i></i><i></i><b></b><s></s></div>');
    else if (!on && bg) bg.parentNode.removeChild(bg);
    syncBars();
  }

  /* inspect: the picture big, with rays in its rarity's colour; buy, wear or try from there */
  function gsInspect(id) {
    var s = RW.item(id), r = store.rw; if (!s) return;
    gsClose();
    var own = !!r.owned[s.id], on = RW.equipped(r, s.kind).id === s.id, rr = rarity(s), kind = '';
    SHOPK.forEach(function (k) { if (k[0] === s.kind) kind = k[2]; });
    var tryB = s.kind === 'intro' ? 'Play it' : s.kind === 'theme' ? 'Try it · ' + trySecs(s.id) + 's' : '';
    var el = document.createElement('div');
    el.className = 'gsx r-' + rr[0];
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', s.name);
    el.innerHTML = '<div class="gsx-rays" aria-hidden="true"></div><div class="gsx-card"><button type="button" class="gsx-close" data-gsxclose="1" aria-label="Close">✕</button>' +
      '<span class="swin">' + shopPreview(s, true) + '</span><div class="gsx-info"><span class="gs-tags"><span class="srar">' + rr[1] + '</span><span class="gsx-kind">' + kind + '</span>' +
      (own ? '<span class="gs-own">' + (on ? '✓ Wearing' : '✓ Owned') + '</span>' : '') + '</span><h2>' + esc(s.name) + '</h2>' + (s.desc ? '<p>' + esc(s.desc) + '</p>' : '') +
      (tryB ? '<button class="linkish" type="button" data-rwtry="' + s.id + '">' + tryB + '</button>' : '') + gsBuy(s, r, own, on, s.price - r.coins) + '</div></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      var t = e.target;
      if (t === el || t.closest('[data-gsxclose]')) { gsClose(); return; }
      if (t.closest('[data-rwbuy], [data-rweq], [data-rwuneq], [data-rwtry]')) gsClose();   // the app's own click handler does the rest
    });
    var w = el.querySelector('.swin'); winFit(w);
    var tb = w.querySelector('[data-thpv]'); if (tb) thMount(tb);
    var cp = w.querySelector('.rwcard-pv'); if (cp) cfxLoop(cp, true);
    try { el.querySelector('.gsx-close').focus({ preventScroll: true }); } catch (e) {}
  }
  function gsClose() {
    Array.prototype.forEach.call(document.querySelectorAll('.gsx, .gsu'), function (x) {
      var cp = x.querySelector('.rwcard-pv'); if (cp) { clearInterval(cp._loop); cp._loop = 0; }
      x.parentNode.removeChild(x);
    });
  }
  /* bought: the reward screen. A mystery card shakes harder and harder with light leaking out of it, bursts open in a white
     flash and a shockwave, CONGRATULATIONS slams down, the item pops out and confetti falls. Tap to skip the shaking. */
  function gsUnlock(ids, b) {
    ids = (ids || []).map(function (x) { return typeof x === 'string' ? RW.item(x) : x; }).filter(Boolean);
    if (!ids.length || !gsIn()) return;
    gsClose();
    var best = ids.slice().sort(function (x, y) { return rarN(y) - rarN(x); }), s = best[0], rr = rarity(s), one = ids.length === 1 && !b;
    var el = document.createElement('div'), i, sparks = '', conf = '', cols = ['var(--rc)', '#ffcf4a', '#ffffff', '#ff6fa8', '#5ec8ff', 'var(--rc)'];
    for (i = 0; i < 16; i++) sparks += '<i style="--a:' + Math.round(i * 22.5 + (i % 3) * 7) + 'deg;--r:' + (120 + (i % 4) * 34) + 'px;--t:' + (i % 5) * 30 + 'ms"></i>';
    for (i = 0; i < 28; i++) conf += '<i style="--l:' + ((i * 37) % 100) + '%;--x:' + (((i * 53) % 60) - 30) + 'px;--d:' + ((i * 89) % 900) + 'ms;--t:' + (2200 + (i * 131) % 1600) + 'ms;--c:' + cols[i % cols.length] + ';--s:' + (i % 3 ? 1 : .7) + '"></i>';
    el.className = 'gsu r-' + rr[0];
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', one ? 'Unlocked ' + s.name : 'Bundle unlocked');
    el.innerHTML = '<div class="gsu-rays" aria-hidden="true"></div><div class="gsu-ring" aria-hidden="true"></div><div class="gsu-burst" aria-hidden="true">' + sparks + '</div>' +
      '<div class="gsu-conf" aria-hidden="true">' + conf + '</div><div class="gsu-flash" aria-hidden="true"></div><div class="gsu-in">' +
      '<div class="gsu-cong"><span>Congratulations</span></div><span class="gsu-k">' + (one ? 'You unlocked a new item' : 'Bundle unlocked · ' + ids.length + ' new items') + '</span>' +
      '<div class="gsu-stage"><span class="gsu-box">' + (one ? '<span class="swin">' + shopPreview(s, true) + '</span>' : '<span class="gsu-fan">' + best.filter(function (x) { return x.kind !== 'title'; }).slice(0, 5).map(function (x) {
        return '<span class="gsf-it r-' + rarity(x)[0] + '">' + shopPreview(x) + '</span>'; }).join('') + '</span>') + '</span>' +
      '<span class="gsu-cover" aria-hidden="true"><b>?</b></span></div>' +
      '<b class="gsu-name">' + esc(one ? s.name : b.icon + ' ' + b.name) + '</b>' + (one ? '<span class="srar">' + rr[1] + '</span>' : '') +
      '<span class="gsu-btns">' + (one && s.kind !== 'intro' ? '<button class="gs-cta" type="button" data-rweq="' + s.id + '">Wear it</button>' : '') +
      '<button class="gsu-ok" type="button" data-gsxclose="1">' + (one && s.kind !== 'intro' ? 'Keep shopping' : 'Awesome!') + '</button></span>' +
      '<span class="gsu-tap">Tap to open</span></div>';
    document.body.appendChild(el);
    var opened = false, open = function () {
      if (opened || !el.isConnected) return;
      opened = true; clearTimeout(tm); el.classList.add('open'); haptic();
      try { el.querySelector('.gsu-btns button').focus({ preventScroll: true }); } catch (e) {}
    }, tm = setTimeout(open, gsReduce() ? 0 : 1250);
    el.addEventListener('click', function (e) {
      var t = e.target;
      if (!opened) { open(); return; }
      if (t.closest('[data-gsxclose]') || t.closest('[data-rweq]')) gsClose();
    });
    var w = el.querySelector('.swin');
    if (w) { winFit(w); var tb = w.querySelector('[data-thpv]'); if (tb) thMount(tb); var cp = w.querySelector('.rwcard-pv'); if (cp) cfxLoop(cp, true); }
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.querySelector('.gsx, .gsu')) { gsClose(); return; }
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.getAttribute && e.target.getAttribute('data-gsinspect') && e.target.classList.contains('swin')) { e.preventDefault(); gsInspect(e.target.getAttribute('data-gsinspect')); }
  });
  function rwClick(t) {
    if (!RWON) return false;
    var el, r, id;
    if (syClick(t)) return true;
    if (t.closest('.rwhead-p .rwav') && store.rw.photo && store.rw.usePhoto !== false) { openLb(store.rw.photo, PFP_SIZE, PFP_SIZE, ''); return true; }
    if (t.closest('[data-giftclaim]')) { giftClaim(); return true; }
    if (t.closest('[data-profile]')) { go({ t: 'profile' }); return true; }
    if (t.closest('[data-shop]')) { go({ t: 'shop' }); return true; }
    if ((el = t.closest('[data-gscat]'))) { gsGo(el.getAttribute('data-gscat'), el.getAttribute('data-gsdir') || 'tab'); return true; }
    if ((el = t.closest('[data-gsslide]'))) { gsCarPause(); gsSlideTo(+el.getAttribute('data-gsslide')); return true; }
    if ((el = t.closest('[data-gsrar]'))) { gsF.rar = +el.getAttribute('data-gsrar'); gsApply(); return true; }
    if ((el = t.closest('[data-gsnew]'))) { gsF.fresh = !gsF.fresh; gsApply(); return true; }
    if ((el = t.closest('[data-chspin]'))) { if (!el.disabled) chSpin(+el.getAttribute('data-chspin')); return true; }
    if ((el = t.closest('[data-chagain]'))) { chClose(+el.getAttribute('data-chagain')); return true; }
    if ((el = t.closest('[data-chdone]'))) { chClose(0); return true; }
    if ((el = t.closest('[data-chcg], [data-chcont]'))) { chCgNext(el.closest('.chr')); return true; }
    if ((el = t.closest('[data-chodds]'))) { chOdds(); return true; }
    if ((el = t.closest('[data-chex]'))) { chExOpen(); return true; }
    if ((el = t.closest('[data-chback]'))) { back(); return true; }
    if ((el = t.closest('[data-rbopen]'))) { if (document.querySelector('.chr')) chClose(0); gsClose(); go({ t: 'rbreak' }); return true; }
    if ((el = t.closest('[data-rbx]'))) { back(); return true; }
    if ((el = t.closest('[data-rb]'))) { rbAct(el.getAttribute('data-rb'), el); return true; }
    if ((el = t.closest('[data-rbspin]'))) { var pv = stack[stack.length - 2]; shopF = 'chronos'; if (pv && pv.t === 'shop') back(); else { stack.pop(); go({ t: 'shop' }); } return true; }
    if ((el = t.closest('[data-chunlock]'))) {   // one Chronos item for Time Fragments
      if (el.disabled) return true; el.disabled = true;
      var cid = el.getAttribute('data-chunlock'), cr = RW.unlockFrag(rwSync(), cid, Date.now());
      if (cr.ok) save(); redraw(); if (cr.ok) gsUnlock([cid]);
      rwSay(cr.ok ? 'Unlocked ' + RW.item(cid).name + '!' : cr.reason === 'frag' ? 'You need ' + cr.need + ' more Time Fragments.' : cr.reason === 'ended' ? 'Chronos has ended.' : 'You already own it.');
      return true;
    }
    if ((el = t.closest('[data-chset]'))) {   // the whole set for Time Fragments
      if (el.disabled) return true; el.disabled = true;
      var cs = RW.unlockSet(rwSync(), Date.now());
      if (cs.ok) save(); redraw(); if (cs.ok) gsUnlock(cs.items, { icon: '⏳', name: 'Chronos set' });
      rwSay(cs.ok ? 'The Chronos set is yours: ' + cs.items.length + ' new items!' : cs.reason === 'frag' ? 'You need ' + cs.need + ' more Time Fragments.' : cs.reason === 'ended' ? 'Chronos has ended.' : 'You own every Chronos item.');
      return true;
    }
    if (t.closest('[data-gsreset]')) { gsReset(); return true; }
    if ((el = t.closest('[data-gsftoggle]'))) {   // open or close the filters (they stay as they are while closed)
      gsFOpen = !gsFOpen; el.setAttribute('aria-expanded', gsFOpen);
      var fp = $('gsfilt'); if (fp) fp.hidden = !gsFOpen;
      return true;
    }
    if ((el = t.closest('[data-looksave]'))) { var li = +el.getAttribute('data-looksave'); looks()[li].eq = lookNow(rwSync()); save(); redraw(); rwSay('Saved what you’re wearing as ' + lookName(li) + '.'); return true; }
    if ((el = t.closest('[data-lookeq]'))) {
      var le = +el.getAttribute('data-lookeq'), L = looks()[le];
      if (L && L.eq) { r = rwSync(); LOOKK.forEach(function (k) { if (L.eq[k]) RW.equip(r, L.eq[k]); }); save(); applyTheme(); redraw(); rwSay('Now wearing ' + lookName(le) + '.'); }
      return true;
    }
    if ((el = t.closest('[data-lookclr]'))) { var lc = +el.getAttribute('data-lookclr'); looks()[lc].eq = null; save(); redraw(); rwSay(lookName(lc) + ' is empty now.'); return true; }
    if ((el = t.closest('[data-lookpick]'))) { var lp = el.getAttribute('data-lookpick').split('|'); if (gsEdit) { gsEdit.eq[lp[0]] = lp[1]; redraw(); } return true; }
    if (t.closest('[data-lookok]')) { gsEditEnd(true); return true; }
    if (t.closest('[data-lookcancel]')) { gsEditEnd(false); return true; }
    if ((el = t.closest('[data-lookview]'))) { gsEditStart(+el.getAttribute('data-lookview'), true); redraw(); gsTop(false); return true; }
    if ((el = t.closest('[data-lookedit]'))) { gsEditStart(+el.getAttribute('data-lookedit')); redraw(); gsTop(false); return true; }
    if ((el = t.closest('[data-lookopen]')) && !t.closest('input, button')) { var lo = +el.getAttribute('data-lookopen'); gsEditStart(lo, !!looks()[lo].eq); redraw(); gsTop(false); return true; }
    if ((el = t.closest('[data-gsslot]'))) { var sk = el.getAttribute('data-gsslot'); gsSlotOpen = gsSlotOpen === sk ? '' : sk; redraw(); return true; }
    if ((el = t.closest('[data-gsrailstep]'))) { var cs = gsCats(), ci = cs.indexOf(shopF), cn = cs.length; gsGo(cs[(ci + (+el.getAttribute('data-gsrailstep')) + cn) % cn], 'tab'); return true; }
    if ((el = t.closest('[data-gsstep]'))) { gsCarPause(); gsSlideTo(gsSlide + (+el.getAttribute('data-gsstep'))); return true; }
    if ((el = t.closest('[data-shopgo]'))) { gsOpenBundle(el.getAttribute('data-shopgo')); return true; }
    if ((el = t.closest('[data-gsinspect]')) && !t.closest('.gsx, .gsu')) { gsInspect(el.getAttribute('data-gsinspect')); return true; }
    if ((el = t.closest('[data-rwbundle]'))) {   // a bundle: like one purchase, every item you don't own yet
      if (el.disabled) return true;
      el.disabled = true; id = el.getAttribute('data-rwbundle');
      r = rwSync(); var bb = RW.buyBundle(r, id, Date.now());
      if (bb.ok) save();
      redraw();
      if (bb.ok) gsUnlock(bb.items, RW.bundle(id));
      rwSay(bb.ok ? 'Bought the ' + RW.bundle(id).name + ': ' + bb.items.length + ' new items! Tap Wear on any of them.' : bb.reason === 'owned' ? 'You already own everything in it.' : bb.reason === 'coins' ? 'You need ✦ ' + bb.need.toLocaleString() + ' more Star Orbs.' : 'This can’t be bought.');
      return true;
    }
    if ((el = t.closest('[data-rwbuy]'))) {   // one tap, one purchase: the button is disabled at once and buy() refuses a second
      if (el.disabled) return true;
      el.disabled = true; id = el.getAttribute('data-rwbuy');
      r = rwSync(); var b = RW.buy(r, id, Date.now());
      if (b.ok) save();
      redraw();
      if (b.ok) gsUnlock([id]);
      rwSay(b.ok ? 'Bought ' + RW.item(id).name + '! Tap Wear to use it.' : b.reason === 'owned' ? 'You already own it.' : b.reason === 'coins' ? 'You need ✦ ' + b.need.toLocaleString() + ' more Star Orbs.' : 'This can’t be bought.');
      return true;
    }
    if ((el = t.closest('[data-rweq]'))) {
      r = rwSync(); id = el.getAttribute('data-rweq');
      var equipped = RW.equip(r, id).ok;
      if (equipped) { if (RW.item(id).kind === 'avatar') r.usePhoto = false; save(); applyTheme(); }
      if (el.closest('.chr')) {
        chClose(0);
        rwSay(equipped ? 'Now wearing Reality Breaker.' : 'Reality Breaker could not be found in your Vault.');
        return true;
      }
      redraw(); return true;
    }
    if ((el = t.closest('[data-rwtry]'))) {   // shop previews: play a card animation, or wear a theme for a few seconds
      id = el.getAttribute('data-rwtry');
      if (RW.item(id).kind === 'intro') { splash(id); return true; }
      if (RW.item(id).kind === 'tiles' || RW.item(id).kind === 'cards') {
        var row = el.closest('li'), dm = row.querySelector('.rwtdemo, .rwcdemo');
        if (dm) dm.parentNode.removeChild(dm); else row.insertAdjacentHTML('beforeend', RW.item(id).kind === 'tiles' ? tilesDemo(id) : cardsDemo(id));
        el.textContent = dm ? 'See it' : 'Hide'; return true;
      }
      if (RW.item(id).kind === 'cardfx') {
        var pv = el.closest('li').querySelector('.rwcard-pv');
        pv.classList.remove('cfx-out', 'cfx-in'); void pv.offsetWidth; pv.classList.add('cfx-out');
        setTimeout(function () { pv.classList.remove('cfx-out'); void pv.offsetWidth; pv.classList.add('cfx-in'); setTimeout(function () { pv.classList.remove('cfx-in'); }, 800); }, cfxOut(pv.getAttribute('data-cfx')) + 20);
      } else {
        clearTimeout(tryT); setTheme(id); document.documentElement.classList.add('gs-try'); syncBars(); rwSay('Trying the ' + RW.item(id).name + '\u2026');
        tryT = setTimeout(function () { applyTheme(); rwSay(''); }, trySecs(id) * 1000);
      }
      return true;
    }
    if ((el = t.closest('[data-rwuneq]'))) { r = rwSync(); RW.unequip(r, el.getAttribute('data-rwuneq')); save(); applyTheme(); redraw(); return true; }
    if (t.closest('[data-rwname]')) {
      var v = (($('rw-name') || {}).value || '').replace(/\s+/g, ' ').trim().slice(0, 24);
      r = rwSync(); if (v) r.name = v; else delete r.name; save(); redraw();
      rwSay(v ? 'Saved. The app will greet you as ' + v + '.' : 'Name removed.');
      return true;
    }
    if ((el = t.closest('[data-rwphoto]'))) {
      r = rwSync(); if (el.getAttribute('data-rwphoto') === 'use') r.usePhoto = true; else { delete r.photo; delete r.usePhoto; }
      save(); redraw(); return true;
    }
    if (t.closest('[data-rwshare]')) {   // a short text about you, to paste anywhere: no photo, nothing private
      r = store.rw; var p = RW.getLevelProgress(r.xp), ti = RW.equipped(r, 'title'), m = r.medals || {};
      var txt = (profName() || 'A student') + ' on ' + MOD.app + ': Level ' + p.level + ', ' + RW.rankFor(p.level).name + (ti.id !== 'title_none' ? ', ' + ti.name : '') +
        '. Badges ' + RW.BADGES.filter(function (x) { return r.badges[x.id]; }).length + ' of ' + RW.BADGES.length + '. Medals: 💎 ' + (m.diamond || 0) + ' 🥇 ' + (m.gold || 0) + ' 🥈 ' + (m.silver || 0) + ' 🥉 ' + (m.bronze || 0) + '.';
      var done = function () { rwSay('Copied: ' + txt); };
      try { navigator.clipboard.writeText(txt).then(done, function () { rwSay(txt); }); } catch (e) { rwSay(txt); }
      return true;
    }
    return false;
  }
  document.addEventListener('change', function (e) {   // a photo from the device: placed in the circle by you, made small, kept on the device
    if (!RWON || !e.target || e.target.id !== 'rw-photo') return;
    var f = e.target.files && e.target.files[0];
    e.target.value = '';   // so picking the same picture again still opens it
    if (!f) return;
    if (!/^image\//.test(f.type)) { rwSay('Please choose a picture.'); return; }
    var fr = new FileReader();
    fr.onload = function () { pfpCrop(fr.result); };
    fr.onerror = function () { rwSay('That picture could not be opened.'); };
    fr.readAsDataURL(f);
  });

  /* Placing the photo, like WhatsApp or Discord: the picture fills a square with a round frame on it; drag it to move,
     the slider, − / + (or pinch, or the mouse wheel) to zoom. What is in the frame is saved, PFP_SIZE pixels square. */
  var PFP_SIZE = 512;
  function pfpCrop(src) {
    sheet('Your photo', 'Move and zoom', '<div class="pfpstage" id="pfp-stage"><img id="pfp-img" alt="" draggable="false"><i class="pfpring" aria-hidden="true"></i></div>' +
      '<div class="pfpzoom"><button class="pfpz" type="button" id="pfp-out" aria-label="Zoom out">−</button><input id="pfp-zoom" type="range" min="1" max="4" step="0.01" value="1" aria-label="Zoom">' +
      '<button class="pfpz" type="button" id="pfp-in" aria-label="Zoom in">+</button></div><p class="xhint pfphint">Drag the photo to place it in the circle. Zoom with the slider.</p>',
      [['Save photo', 'data-pfpsave'], ['Cancel', 'data-wnok']]);
    var wrap = lastSheet(), stage = $('pfp-stage'), im = $('pfp-img'), zoom = $('pfp-zoom'), ok = wrap && wrap.querySelector('[data-pfpsave]');
    if (!stage || !im || !zoom) return;
    var S = { s: 1, x: 0, y: 0, iw: 0, ih: 0 }, ptr = {}, pinch = null;
    var W = function () { return stage.clientWidth || 260; };
    var K = function () { return Math.max(W() / S.iw, W() / S.ih) * S.s; };   // picture pixels -> screen pixels (at zoom 1 it just fills the square)
    function draw() {
      if (!S.iw) return;
      var k = K(), w = W(), mx = Math.max(0, (S.iw * k - w) / 2), my = Math.max(0, (S.ih * k - w) / 2);
      S.x = Math.max(-mx, Math.min(mx, S.x)); S.y = Math.max(-my, Math.min(my, S.y));   // the picture always covers the circle
      im.style.width = (S.iw * k) + 'px'; im.style.height = (S.ih * k) + 'px';
      im.style.transform = 'translate(-50%, -50%) translate(' + S.x.toFixed(1) + 'px, ' + S.y.toFixed(1) + 'px)';
      zoom.value = S.s;
    }
    function setZoom(v) { var o = S.s; S.s = Math.max(1, Math.min(4, v)); S.x *= S.s / o; S.y *= S.s / o; draw(); }   // zoom about the middle of the circle
    im.onload = function () { S.iw = im.naturalWidth; S.ih = im.naturalHeight; draw(); };
    im.onerror = function () { if (wrap && wrap.parentNode) wrap.parentNode.removeChild(wrap); setTimeout(nextSheet, 350); rwSay('That picture could not be opened.'); };
    im.src = src;
    zoom.addEventListener('input', function () { setZoom(+zoom.value); });
    $('pfp-out').addEventListener('click', function () { setZoom(S.s - 0.25); });
    $('pfp-in').addEventListener('click', function () { setZoom(S.s + 0.25); });
    stage.addEventListener('wheel', function (e) { e.preventDefault(); setZoom(S.s * (e.deltaY < 0 ? 1.1 : 1 / 1.1)); }, { passive: false });
    stage.addEventListener('pointerdown', function (e) {
      try { stage.setPointerCapture(e.pointerId); } catch (x) {}
      ptr[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(ptr);
      if (ids.length === 2) { var a = ptr[ids[0]], b = ptr[ids[1]]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: S.s }; }
    });
    stage.addEventListener('pointermove', function (e) {
      var p = ptr[e.pointerId]; if (!p) return;
      var ids = Object.keys(ptr);
      if (ids.length === 1) { S.x += e.clientX - p.x; S.y += e.clientY - p.y; }
      p.x = e.clientX; p.y = e.clientY;
      if (ids.length === 2 && pinch) { var a = ptr[ids[0]], b = ptr[ids[1]]; setZoom(pinch.s * (Math.hypot(a.x - b.x, a.y - b.y) || 1) / pinch.d); return; }
      draw();
    });
    var up = function (e) { delete ptr[e.pointerId]; if (Object.keys(ptr).length < 2) pinch = null; };
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    if (ok) ok.addEventListener('click', function () {
      if (!S.iw) return;
      var k = K(), w = W(), side = w / k, c = document.createElement('canvas'), g = c.getContext('2d');
      c.width = c.height = PFP_SIZE;
      g.fillStyle = '#fff'; g.fillRect(0, 0, PFP_SIZE, PFP_SIZE);
      g.drawImage(im, S.iw / 2 - (w / 2 + S.x) / k, S.ih / 2 - (w / 2 + S.y) / k, side, side, 0, 0, PFP_SIZE, PFP_SIZE);
      var r = rwSync(); r.photo = c.toDataURL('image/jpeg', 0.85); r.usePhoto = true; save();
      if (wrap && wrap.parentNode) wrap.parentNode.removeChild(wrap); setTimeout(nextSheet, 350); redraw(); rwSay('Photo saved. Tap it to see it big.');
    });
  }

  /* ---------- screens ---------- */
  function renderHome() {
    setBar(null);
    var W = inW(), O = tab === 'ospe', h = O ? '<section class="screen"><div class="hello"><span class="mono eyebrow">' + MOD.short + ' module · OSPE</span><h1>OSPE</h1><p>Learn to spot the pictures and what the arrows point at, then go over the prelabs and the other lectures the OSPE tests. They are the same lectures as in Study, so your ticks count in both.</p></div>'
      : !W ? '<section class="screen home"><div class="hello"><span class="mono eyebrow">' + MOD.short + ' module · EBE revision</span><h1>' + greeting() + (profName() ? ', <span class="hname">' + esc(profName()) + '</span>' : '') + '</h1>' +
        '<p>' + (store[lastKey()] ? 'Pick up where you left off, or choose a subject below.' : 'Start with one short lecture: about ten minutes, card by card.') + '</p></div>'
      : WRITTEN ? '<section class="screen"><div class="hello"><span class="mono eyebrow">' + MOD.short + ' module · written questions</span><h1>Welcome!</h1><p>Pick a subject. Each question is split into small cards with a memory hook. When you finish a lecture, tap <b>Test me</b>.</p></div>'
      : '<section class="screen"><div class="hello"><span class="mono eyebrow">' + MOD.short + ' module · ' + WT.length + ' written questions</span><h1>Written questions</h1><p>Learn each question in small cards with a memory hook. Then tap <b>Test me</b> and answer from memory.</p></div>';
    var last = store[lastKey()] && findLec(store[lastKey()]), i = 0;
    /* the Study home, in the order you need it: what to study next and how long you have, then search, how far you
       are, your rewards card (your profile theme is its cover), and every subject */
    if (!W && !O) h = omegaHome(last);
    else if (!W) h += examBanner();
    if (!W && !O && modEmpty()) h += soonHtml('lectures');
    else if (O && !OCAT.some(function (s) { return s.lectures.length; })) h += soonHtml('OSPE pictures and prelabs');
    if (!W && !O) h += '<div class="sechead"><h2>Subjects</h2><span class="mono">' + (modEmpty() ? CAT.length + ' coming' : CAT.filter(function (s) { return s.lectures.length; }).length + ' subjects') + '</span></div>';
    h += '<ul class="list' + (!W && !O ? ' grid2' : '') + '" id="tiles">';
    if (last && (W || O)) {
      var dl = doneIn(last.l.id);
      h += '<li style="--i:' + (i++) + '"><button class="tile cont" type="button" data-lec="' + esc(last.l.id) + '" style="--sc:var(--s-' + last.s.id + ')">' +
        '<span class="badge">▶</span><span class="t"><b>Continue: ' + esc(last.l.title) + '</b><span>' + esc(last.s.name) + ' · ' + dl + ' of ' + last.l.cards + ' cards done</span></span><span class="go">›</span></button></li>';
    }
    if (tab === 'written') {   // the written page has Test me as a tab; here it is the first tile
      var wt = store.wt, going = wt && !wt.done && wt.qs.length;
      h += '<li style="--i:' + (i++) + '"><button class="tile" type="button" data-wopen="' + (going ? 'q' : 'intro') + '" style="--sc:var(--eosin)">' +
        '<span class="badge">✎</span><span class="t"><b>' + (going ? 'Resume test: ' + esc(wtName(wt.scope)) : 'Test me') + '</b><span>' +
        (going ? wtShown(wt) + ' of ' + wt.qs.length + ' done' : 'Answer from memory, then tick what you remembered') + '</span></span><span class="go">›</span></button></li>';
    }
    C().forEach(function (s) {
      var st = subjStats(s), ready = s.lectures.length > 0, p = pct(st.done, st.cards);
      h += '<li style="--i:' + (i++) + '"><button class="tile" type="button" data-sub="' + s.id + '" style="--sc:' + scol(s.id) + '"' + (ready ? '' : ' disabled') + '>' +
        '<span class="badge">' + esc(badge(s.name)) + '</span><span class="t"><b>' + esc(s.name) + '</b><span>' +
        (ready ? s.lectures.length + (s.lectures.length === 1 ? ' lecture' : ' lectures') + ' · ' + (W ? s.lectures.reduce(function (n, l) { return n + l.qs; }, 0) + ' questions' : st.cards + ' cards') : 'Coming soon') + '</span>' +
        (ready ? '<span class="meter"><i style="width:' + p + '%"></i></span>' : '') + '</span>' +
        (ready ? '<span class="pct">' + p + '%</span>' : '<span></span>') + '</button></li>';
    });
    view.innerHTML = h + '</ul>' + (!W && !O ? omegaShortcuts() + toolsHtml() : '') + '</section>';   // your level and rewards live on Profile and in the shop, not here
    if (!W && query) find(query);
  }

  function rwCard() {   // the Study home: your level, XP, streak, coins; your profile theme is the card's cover
    if (!RWON) return '';
    var r = store.rw, p = RW.getLevelProgress(r.xp), rk = RW.rankFor(p.level), ti = RW.equipped(r, 'title'), m = r.medals || {};
    var bn = RW.equipped(r, 'banner').id, fx = RW.equipped(r, 'fx').id;
    return '<section class="rwhome">' +
      '<button class="rwcover decor ' + bn + '" type="button" data-profile="1" aria-label="Open your profile">' + bnHtml(bn) + fxHtml(fx, 12) + '</button>' +
      '<div class="rwc-top"><button class="rwc-av" type="button" data-profile="1" aria-label="Open your profile">' + avatarHtml(60) + '</button>' +
      '<div class="rwc-id"><b>' + esc(profName() || 'Your profile') + '</b>' + (ti.id !== 'title_none' ? '<span class="rwtitle ' + ti.id + '">' + esc(ti.name) + '</span>' : '') +
      '<span>Level ' + p.level + ' · ' + rk.icon + ' ' + esc(rk.name) + '</span></div><span class="chip hook">Level ' + p.level + '</span></div>' +
      '<div class="rwc-xp"><span>XP toward level ' + (p.level + 1) + '</span><b>' + p.earnedWithinLevel.toLocaleString() + ' / ' + p.requiredWithinLevel.toLocaleString() + ' XP</b></div>' +
      '<span class="rwbar big" role="progressbar" aria-label="XP in this level" aria-valuemin="0" aria-valuemax="' + p.requiredWithinLevel + '" aria-valuenow="' + p.earnedWithinLevel + '"><i style="width:' + Math.round(p.fraction * 100) + '%"></i></span>' +
      (giftWaiting() ? giftLine('rwgiftwait') : '') +
      '<div class="rwc-bot"><span class="rwc-wallet"><span class="rwc-coins">✦ <b>' + r.coins.toLocaleString() + '</b> <small>Star Orbs</small></span>' +
      '<span class="rwc-meds" aria-label="Medals">' + ['diamond', 'gold', 'silver', 'bronze'].map(function (k) { return '<span title="' + RW.MEDAL[k].name + ' medals">' + RW.MEDAL[k].icon + '<b>' + (m[k] || 0) + '</b></span>'; }).join('') + '</span></span>' +
      '<span class="rwc-links"><button class="btn ghost" type="button" data-profile="1">Profile</button><button class="btn" type="button" data-shop="1">Rewards shop →</button></span></div></section>';
  }
  function omegaHome(last) {
    var tot = 0, got = 0, today = 0, dT = store.doneT || {}, td = new Date().toDateString(), goal = 10, nx = nextExam(), k;
    CAT.forEach(function (s) { if (!s.lectures.length) return; var a = subjStats(s); tot += a.cards; got += a.done; });
    for (k in dT) if (store.done[k] && new Date(dT[k]).toDateString() === td) today++;
    var gp = Math.min(100, Math.round(today / goal * 100)), st = RWON ? RW.streak(store.rw, Date.now()) || 0 : 0;
    return '<section class="screen home apex-home"><div class="ux-welcome"><div><span class="ux-kicker">' + esc(MOD.name.toUpperCase()) + ' / YOUR LEARNING SPACE</span><h1>Make knowledge your superpower.</h1>' +
      (nyDays() ? nyHello() + '<p>' : '<p><span class="hxg">' + greeting() + (profName() ? ', ' + esc(profName()) : '') + '.</span> ') + (store[lastKey()] ? 'Pick up where you left off, or choose a subject below.' : 'Start with one short lecture: about ten minutes, card by card.') + '</p>' + hChip() + hqChips() + '</div>' +
      (nx ? '<button type="button" class="ux-status" data-remind="1">● The ' + esc(nx.name) + ' ' + inDays(nx.d) + '</button>' : '') + '</div>' +
      '<div class="apex-dashboard">' + heroCont(last) + '<section class="apex-goal"><span class="ux-kicker">DAILY TARGET</span>' +
      '<div class="apex-ring" style="--progress:' + gp + '%" role="img" aria-label="' + today + ' of ' + goal + ' cards today"><div><strong>' + gp + '%</strong><small>' + today + ' / ' + goal + ' cards</small></div></div>' +
      '<small>' + (today >= goal ? 'Target hit. Great work!' : st ? '🔥 ' + st + '-day streak · every card counts' : 'Every card counts.') + '</small></section></div>' +
      '<div class="apex-summary"><div class="ux-stat"><small>MODULE PROGRESS</small><strong>' + pct(got, tot) + '%</strong><span class="meter"><i style="width:' + pct(got, tot) + '%"></i></span></div>' +
      '<div class="ux-stat"><small>CARDS MASTERED</small><strong>' + got.toLocaleString() + ' <em>/ ' + tot.toLocaleString() + '</em></strong><small>' + lecsDone() + ' lectures completed</small></div>' +
      (RWON ? '<button type="button" class="ux-quick" data-nav="shop"><span>✦ STAR ORBS</span><b>✦ ' + store.rw.coins.toLocaleString() + '</b><small>Browse the item shop →</small></button>'
        : '<div class="ux-stat"><small>LECTURES</small><strong>' + lecsDone() + '</strong><small>completed</small></div>') + '</div>' +
      '<div class="cdowns">' + examBanner() + '</div>' +
      '<div class="finder"><input id="find" type="search" placeholder="Search your learning library' + (MOD.eg ? ' (e.g. ' + esc(MOD.eg) + ')' : '') + '" aria-label="Search every card" autocomplete="off" value="' + esc(query) + '"><div id="hits" aria-live="polite"></div></div>';
  }
  function omegaShortcuts() {
    return '<div class="apex-shortcuts">' + [['data-tab="qbank"', 'PRACTICE', 'Question bank', 'Every lecture, level by level'], ['data-tab="exam"', 'MOCK EXAMS', 'Exams', 'EBE and OSPE, like the real ones'],
      ['data-nav="labs"', 'PHYSIOLOGY STUDIO', 'Labs', 'Vision, hearing and the eye drugs, step by step'], ['data-nav="medical"', 'MEDICAL STUDIO', 'Anatomy & histology', '3D models, slides, visual fields'],
      ['data-nav="specimen"', 'VISUAL LAB', 'Specimen studio', 'Two images side by side'], ['data-nav="shop"', 'COLLECTION', 'Item shop', 'Themes, frames, openings and more']].filter(function (x) {   // a section hidden in the sidebar (the studios, for now) gets no shortcut
      var b = document.querySelector('.snav [' + x[0] + ']'); return !b || !b.hidden;
    }).map(function (x) {
      return '<button type="button" class="ux-quick" ' + x[0] + '><span>' + x[1] + '</span><b>' + x[2] + ' →</b><small>' + x[3] + '</small></button>';
    }).join('') + '</div>';
  }
  /* New Year (the owner's ask, 2027-01-02): on the home screen, "Happy New Year" with balloons tied to it and a small 2027 under it,
     in place of "Good afternoon" etc., for the first two weeks of January 2027 (the same days as the newYear() greeting) */
  function nyDays() { var d = new Date(); return d.getFullYear() === 2027 && d.getMonth() === 0 && d.getDate() <= 14; }
  function nyHello() {
    var B = [['#ffd36b', '#c98a12', 14, 17, -7], ['#ff6b6b', '#c0182f', 33, 11, 0], ['#5fe1ff', '#1a7fb0', 52, 19, 8]], g = '', d = '';
    B.forEach(function (b, j) {   // [light, dark, centre x, centre y, lean]: gold, red, blue, each on its own string, all tied to the end of the words at (3, 56); each has a tap target (the balloon secret)
      var x = b[2], y = b[3];
      d += '<radialGradient id="nygg' + j + '" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".25" stop-color="' + b[0] + '"/><stop offset="1" stop-color="' + b[1] + '"/></radialGradient>';
      g += '<g class="nyg-bl" data-nb="' + (j + 1) + '" style="--t:' + (2.6 + j * 0.45) + 's;--k:' + (j * -0.7) + 's;--r:' + b[4] + 'deg">' +
        '<path d="M3 56Q' + ((x + 3) / 2 + 2) + ' ' + ((y + 56) / 2 + 6) + ' ' + x + ' ' + (y + 11.2) + '" stroke="currentColor" stroke-opacity=".55" stroke-width=".8" fill="none"/>' +
        '<g class="nyg-bi"><ellipse cx="' + x + '" cy="' + y + '" rx="8.2" ry="10" fill="url(#nygg' + j + ')"/><path d="M' + (x - 1.5) + ' ' + (y + 11.2) + 'l1.5-2 1.5 2z" fill="' + b[1] + '"/>' +
        '<ellipse cx="' + (x - 3) + '" cy="' + (y - 4) + '" rx="1.7" ry="3.1" transform="rotate(-24 ' + (x - 3) + ' ' + (y - 4) + ')" fill="#fff" opacity=".55"/></g>' +
        '<ellipse class="nyg-hit" cx="' + x + '" cy="' + y + '" rx="10.5" ry="13" fill="transparent"/></g>';
    });
    return '<div class="nyg"><span class="nyg-t">Happy New Year' + (profName() ? ', <span class="hname">' + esc(profName()) + '</span>' : '') +
      '<svg class="nyg-b" viewBox="0 0 66 58" aria-hidden="true"><defs>' + d + '</defs>' + g + '<circle cx="3" cy="56" r="1.3" fill="currentColor" opacity=".6"/></svg></span>' +
      '<span class="nyg-y">2027</span></div>';
  }
  /* The two secrets (the owner's asks, 2027-01-02), only while the Happy New Year line shows on the home screen:
     1. tap the words 7 times (each tap: the balloons hop, the 2027 glows more): a Lucky 7 slot machine, the lever pulls, the reels land
        on 7 7 7, JACKPOT, star coins fly out of the tray, party-popper confetti, "Lucky 7 for your 2027";
     2. tap the balloons gold, red, blue, gold, red, blue, then red again: the red balloon flies to the middle, blows up, shakes and pops,
        "Here's to a 2027 with no red marks", then a balloon release to pop (with a counter) and a Done button. */
  var NYC = 0, NYL = 0, NYE = 0, NYS = 0, NYSL = 0, NYSEQ = [1, 2, 3, 1, 2, 3, 2];
  document.addEventListener('click', function (e) {
    var n = e.target && e.target.closest && e.target.closest('.nyg, .hxg'), now = Date.now(), bl;
    if (!n || NYE) return;
    bl = e.target.closest('[data-nb]');
    if (bl) {   // a balloon: it bounces; the right order opens the second secret
      var k = +bl.getAttribute('data-nb');
      bl.classList.remove('nyg-tapb'); void n.offsetWidth; bl.classList.add('nyg-tapb');
      if (now - NYSL > 4000) NYS = 0;
      NYSL = now;
      NYS = k === NYSEQ[NYS] ? NYS + 1 : (k === NYSEQ[0] ? 1 : 0);
      if (NYS >= NYSEQ.length) { NYS = 0; NYC = 0; nyPop(n); }
      return;
    }
    NYC = now - NYL < 1600 ? NYC + 1 : 1; NYL = now;
    n.classList.remove('nyg-hop'); void n.offsetWidth; n.classList.add('nyg-hop');
    n.style.setProperty('--ng', Math.min(1, NYC / 6).toFixed(2));
    if (NYC >= 7) { NYC = 0; NYS = 0; hSeven(n); }
  }, true);
  function nyCalm() { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function nyStars(k) { var s = '', i; for (i = 0; i < k; i++) s += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 100).toFixed(1) + '%;--d:' + (Math.random() * 3).toFixed(2) + 's;--s:' + (1 + Math.random() * 1.8).toFixed(1) + 'px"></i>'; return s; }
  function nyBalloon(c1, c2, gid, tall) {   // a shiny balloon on a string (tall: a long curly string)
    return '<svg viewBox="0 0 60 ' + (tall ? 150 : 124) + '" aria-hidden="true"><defs><radialGradient id="' + gid + '" cx=".36" cy=".3" r=".78"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".22" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></radialGradient></defs>' +
      '<path d="' + (tall ? 'M30 80c-7 9 7 15 0 24s-8 15 0 22 6 14-1 23' : 'M30 80 C24 92 37 101 29 122') + '" stroke="rgba(235,235,255,.6)" stroke-width="1.3" fill="none"/>' +
      '<path d="M30 4C13 4 3 18 3 34c0 19 15 35 25 41h4c10-6 25-22 25-41C57 18 47 4 30 4z" fill="url(#' + gid + ')"/><path d="M25.5 80l4.5-6 4.5 6z" fill="' + c2 + '"/>' +
      '<ellipse cx="18.5" cy="22" rx="4.6" ry="9" transform="rotate(-24 18.5 22)" fill="#fff" opacity=".5"/><circle cx="24" cy="11.5" r="1.8" fill="#fff" opacity=".7"/></svg>';
  }
  function nyConf(cv) {   // confetti on a canvas: paper pieces that flip, curls and dots, with gravity, air and a flutter
    var cx = cv.getContext && cv.getContext('2d'), P = [], W = 0, H = 0, dpr = Math.min(2, window.devicePixelRatio || 1), raf = 0, last = 0, dead = false;
    var COLS = ['#ffd36b', '#ff7ac8', '#9feaff', '#b9a7ff', '#7dffb0', '#ff9f5c', '#ffffff', '#ff5b6e'];
    function size() { W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); if (cx) cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function tick(ts) {
      raf = 0; if (dead) return;
      var dt = last ? Math.min(2.5, (ts - last) / 16.7) : 1; last = ts;
      cx.clearRect(0, 0, W, H);
      for (var q = P.length - 1; q >= 0; q--) {
        var p = P[q], air = Math.pow(p.air, dt);   // each piece has its own drag and weight, so a burst never falls as one flat line
        p.vx *= air; p.vy = p.vy * air + p.g * dt; if (p.vy > p.vmax) p.vy = p.vmax;
        p.f += p.vf * dt; p.r += p.vr * dt;
        p.x += (p.vx + Math.sin(p.f) * (p.vy > 0 ? 0.9 : 0)) * dt; p.y += p.vy * dt;
        if (p.y > H + 30 || p.x < -60 || p.x > W + 60) { P.splice(q, 1); continue; }
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = cx.strokeStyle = p.c;
        if (p.k === 'c') { cx.beginPath(); cx.arc(0, 0, p.h * 0.75, 0, 6.283); cx.fill(); }
        else if (p.k === 's') { cx.lineWidth = 2.2; cx.lineCap = 'round'; cx.beginPath(); for (var s = 0; s <= 6; s++) { var sx = -9 + s * 3, sy = Math.sin(s * 1.1 + p.f) * 3; if (s) cx.lineTo(sx, sy); else cx.moveTo(sx, sy); } cx.stroke(); }
        else { cx.scale(1, Math.cos(p.f)); cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
        cx.restore();
      }
      if (P.length) raf = requestAnimationFrame(tick); else { cx.clearRect(0, 0, W, H); last = 0; }
    }
    function burst(x, y, n, ang, spread, sp) {   // n pieces from (x, y), aimed at ang (radians) within spread, speed about sp px a frame
      if (!cx || dead) return;
      for (var i = 0; i < n; i++) {
        var a = ang + (Math.random() - 0.5) * spread, v = sp * (spread > 3 ? 0.15 + Math.sqrt(Math.random()) * 0.95 : 0.45 + Math.random() * 0.7), k = Math.random();
        P.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - Math.random() * sp * 0.25, g: 0.17 + Math.random() * 0.13, air: 0.955 + Math.random() * 0.02, vmax: 2.6 + Math.random() * 1.6, w: 7 + Math.random() * 6, h: 3.5 + Math.random() * 3.5, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3,
          f: Math.random() * 6.28, vf: 0.07 + Math.random() * 0.12, c: COLS[Math.floor(Math.random() * COLS.length)], k: k < 0.16 ? 'c' : k < 0.3 ? 's' : 'r' });
      }
      if (!raf) { last = 0; raf = requestAnimationFrame(tick); }
    }
    size();
    return { burst: burst, size: size, W: function () { return W; }, H: function () { return H; }, stop: function () { dead = true; if (raf) cancelAnimationFrame(raf); } };
  }
  function nyShow(cls, label, html, tapClose, done) {   // the night-sky stage both secrets play on; any key closes it
    NYE = 1;
    var el = document.createElement('div'), T = [], closed = false, opened = Date.now(), o;
    el.className = 'nyo ' + cls + (nyCalm() ? ' calm' : '');
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', label);
    el.innerHTML = '<div class="nyr-sky" aria-hidden="true">' + nyStars(70) + '</div>' + html + '<canvas class="nyo-cf" aria-hidden="true"></canvas>';
    document.body.appendChild(el);
    var conf = nyConf(el.querySelector('.nyo-cf'));
    function onKey(e) { e.preventDefault(); e.stopPropagation(); if (e.repeat || (o.key && o.key(e))) return; o.close(); }
    function onSize() { conf.size(); }
    window.addEventListener('keydown', onKey, true); window.addEventListener('resize', onSize);
    el.addEventListener('click', function (e) { e.stopPropagation(); if (tapClose && Date.now() - opened > 1500) o.close(); });
    o = { el: el, conf: conf, calm: el.classList.contains('calm'),
      at: function (ms, f) { T.push(setTimeout(function () { if (!closed) f(); }, ms)); },
      close: function () {
        if (closed) return; closed = true;
        T.forEach(clearTimeout); conf.stop();
        window.removeEventListener('keydown', onKey, true); window.removeEventListener('resize', onSize);
        el.classList.add('out');
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); NYE = 0; if (done) done(); }, 560);
      } };
    setTimeout(function () { el.classList.add('on'); }, 30);
    return o;
  }
  function nyLucky(n, M, done) {   // a 7-tap show: the Lucky 7 slot machine (M: the words and the clue, from hSeven)
    var nm = profName(), h1 = document.querySelector('.ux-welcome h1'), fam = ((h1 && getComputedStyle(h1).fontFamily) || 'system-ui, sans-serif').replace(/"/g, "'");
    var ft = ' style="font-family:' + fam + '"';
    var SYM = {
      seven: '<svg viewBox="0 0 60 60"><text x="30" y="51" text-anchor="middle" font-size="56" font-weight="800"' + ft + ' fill="url(#nys7g)" stroke="#ffcf5a" stroke-width="2.6" paint-order="stroke" stroke-linejoin="round">7</text></svg>',
      star: '<svg viewBox="0 0 60 60"><path d="M30 5l7.3 15.6 17 2.1-12.5 11.7 3.2 16.9L30 43.1 15 51.3l3.2-16.9L5.7 22.7l17-2.1z" fill="url(#nysgold)" stroke="#b36b0c" stroke-width="2" stroke-linejoin="round"/><path d="M24 20l4-9 2 9z" fill="#fff" opacity=".55"/></svg>',
      cherry: '<svg viewBox="0 0 60 60"><path d="M21 36c4-12 10-21 20-28M39 38c-1-10 0-19 2-30" stroke="#2f8a3a" stroke-width="2.8" fill="none" stroke-linecap="round"/><path d="M41 8c7-3 13 0 15 5-7 3-12 1-15-5z" fill="#4cc45e"/><circle cx="20" cy="43" r="11" fill="url(#nyscher)"/><circle cx="40" cy="45" r="11" fill="url(#nyscher)"/><circle cx="16" cy="39" r="2.6" fill="#fff" opacity=".7"/><circle cx="36" cy="41" r="2.6" fill="#fff" opacity=".7"/></svg>',
      balloon: '<svg viewBox="0 0 60 60"><path d="M30 6C19 6 12 15 12 26c0 12 10 22 16 25h4c6-3 16-13 16-25C48 15 41 6 30 6z" fill="url(#nysbal)"/><path d="M27.5 51l2.5-3.5 2.5 3.5z" fill="#1a7fb0"/><path d="M30 51c-3 4 3 5 0 9" stroke="#8f86b8" stroke-width="1.4" fill="none"/><ellipse cx="22" cy="19" rx="3" ry="6" transform="rotate(-24 22 19)" fill="#fff" opacity=".55"/></svg>',
      x: '<svg viewBox="0 0 60 60"><text x="30" y="49" text-anchor="middle" font-size="50" font-weight="800"' + ft + ' fill="url(#nysx)" stroke="#2a1470" stroke-width="2.2" paint-order="stroke" stroke-linejoin="round">X</text></svg>'
    };
    var FILL = ['star', 'cherry', 'balloon', 'x', 'star', 'cherry', 'balloon', 'x', 'seven'];
    var reels = [0, 1, 2].map(function (i) {   // a long strip of symbols that ends on a 7
      var cells = [], n = 16 + i * 6, j;
      for (j = 0; j < n - 1; j++) cells.push(FILL[Math.floor(Math.random() * (j ? FILL.length : FILL.length - 1))]);
      cells.push('seven');
      return '<div class="nys-reel"><div class="nys-bump"><div class="nys-strip">' + cells.map(function (c) { return '<span>' + SYM[c] + '</span>'; }).join('') + '</div></div></div>';
    }).join('');
    var bulbs = function () { var s = '', i; for (i = 0; i < 11; i++) s += '<i></i>'; return '<div class="nys-bulbs" aria-hidden="true">' + s + '</div>'; };
    var defs = '<linearGradient id="nys7g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8a8a"/><stop offset=".5" stop-color="#e8142f"/><stop offset="1" stop-color="#9c0a1e"/></linearGradient>' +
      '<linearGradient id="nysgold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#ffc83d"/><stop offset="1" stop-color="#d08a12"/></linearGradient>' +
      '<radialGradient id="nyscher" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffb3b3"/><stop offset=".35" stop-color="#e8142f"/><stop offset="1" stop-color="#7a0614"/></radialGradient>' +
      '<radialGradient id="nysbal" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#5fe1ff"/><stop offset="1" stop-color="#1a7fb0"/></radialGradient>' +
      '<linearGradient id="nysx" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c8b5ff"/><stop offset="1" stop-color="#5fe1d0"/></linearGradient>';
    var html = '<svg class="nys-defs" width="0" height="0" aria-hidden="true"><defs>' + defs + '</defs></svg>' +
      '<div class="nys-wrap"><div class="nys-jp" aria-hidden="true">JACKPOT</div>' +
      '<div class="nys-m"><span class="nys-title">LUCKY 7</span>' + bulbs() + '<div class="nys-win">' + reels + '</div>' + bulbs() +
        '<div class="nys-tray"></div><div class="nys-lever" aria-hidden="true"><span class="arm"></span></div></div>' +
      hMsg(M) + '</div>' +
      '<span class="nyo-x">Tap to close</span>';
    var o = nyShow('nys', M.label, html, true, done), el = o.el, rs = [].slice.call(el.querySelectorAll('.nys-reel'));
    function land(r) { var s = r.querySelector('.nys-strip'), c = s.children, ch = c[0].getBoundingClientRect().height; return 'translateY(' + (-(c.length - 1) * ch).toFixed(1) + 'px)'; }
    function spin(r, ms) {
      var s = r.querySelector('.nys-strip');
      s.style.transition = 'transform ' + ms + 'ms cubic-bezier(.16, .55, .22, 1)'; s.style.transform = land(r);
      r.classList.add('spin');
      o.at(ms - 320, function () { r.classList.remove('spin'); });
      o.at(ms, function () { r.classList.add('stop', 'win7'); });
    }
    function coins(n) {   // star coins fountain out of the tray
      var t = el.querySelector('.nys-tray').getBoundingClientRect(), x0 = t.left + t.width / 2, y0 = t.top + 4, W = o.conf.W(), H = o.conf.H(), box = document.createElement('div'), h = '', i;
      for (i = 0; i < n; i++) h += '<i class="nys-coin" style="left:' + x0.toFixed(0) + 'px;top:' + y0.toFixed(0) + 'px;--x:' + ((Math.random() - 0.5) * W * 0.9).toFixed(0) + 'px;--h:' + (-(H * (0.2 + Math.random() * 0.42))).toFixed(0) + 'px;--t:' + (1.7 + Math.random() * 0.9).toFixed(2) + 's;--w:' + (i * 0.035).toFixed(2) + 's;--f:' + (0.35 + Math.random() * 0.4).toFixed(2) + 's"><b><u></u></b></i>';
      box.innerHTML = h; el.appendChild(box);
      setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 4600);
    }
    function poppers(n) { var W = o.conf.W(), H = o.conf.H(); o.conf.burst(0, H * 0.92, n, -1.0, 0.75, H / 34); o.conf.burst(W, H * 0.92, n, -2.14, 0.75, H / 34); }
    if (o.calm) { rs.forEach(function (r) { r.querySelector('.nys-strip').style.transform = land(r); r.classList.add('win7'); }); el.classList.add('jp', 'show'); o.at(11000, o.close); return; }
    o.at(800, function () { el.querySelector('.nys-lever').classList.add('pull'); });
    o.at(1050, function () { rs.forEach(function (r, i) { spin(r, 1400 + i * 600); }); });
    o.at(3850, function () {   // 7 7 7
      el.classList.add('jp'); el.querySelector('.nys-m').classList.add('win');
      coins(30); poppers(90);
      o.at(600, function () { el.classList.add('show'); });
      o.at(1000, function () { coins(24); });
      o.at(1700, function () { poppers(70); });
      o.at(9000, o.close);
    });
  }
  function nyPop(n) {   // secret 2: the red balloon pops, then a balloon release to pop
    var nm = profName(), red = n.querySelector('[data-nb="2"]'), popped = 0, total = 0;
    if (red) red.classList.add('nyg-gone');
    var html = '<div class="nyp-big" aria-hidden="true"><div class="nyp-sw"><div class="nyp-inf">' + nyBalloon('#ff6b6b', '#b8142b', 'nypbig', true) + '</div></div></div>' +
      '<div class="nyo-msg nyp-msg"><span class="k">✦ Secret found ✦</span><b>You popped the red one!</b><span class="s">Here\'s to a 2027 with no red marks' + (nm ? ', <span class="hname">' + esc(nm) + '</span>' : '') + '.</span></div>' +
      '<div class="nyp-field"></div><div class="nyp-count" aria-live="polite"></div><button type="button" class="nyp-done">Done</button>';
    var o = nyShow('nyp', 'Secret found: you popped the red balloon', html, false, function () {
      hFind('balloons');
      var r = document.querySelector('.nyg [data-nb="2"]');
      if (r) { r.classList.remove('nyg-gone'); r.classList.add('nyg-drop'); setTimeout(function () { r.classList.remove('nyg-drop'); }, 900); }
    }), el = o.el;
    el.querySelector('.nyp-done').addEventListener('click', function (e) { e.stopPropagation(); o.close(); });
    function bits(x, y, c, k, sc) {   // torn rubber flying out, and a ring
      var box = document.createElement('div'), h = '<i class="nyp-ring" style="left:' + x.toFixed(0) + 'px;top:' + y.toFixed(0) + 'px;--k:' + sc + '"></i>', i;
      for (i = 0; i < k; i++) {
        var a = Math.random() * 6.283, d = (50 + Math.random() * 90) * sc;
        h += '<i class="nyp-sh" style="left:' + x.toFixed(0) + 'px;top:' + y.toFixed(0) + 'px;--k:' + sc + ';--x:' + (Math.cos(a) * d).toFixed(0) + 'px;--y:' + (Math.sin(a) * d + 40 * sc).toFixed(0) + 'px;--r:' + ((Math.random() < 0.5 ? -1 : 1) * (200 + Math.random() * 500)).toFixed(0) + 'deg">' +
          '<svg viewBox="0 0 20 14"><path d="M1 8C4 2 11 0 19 3c-4 2-6 6-7 10C9 9 5 8 1 8z" fill="' + c + '"/></svg></i>';
      }
      box.innerHTML = h; el.appendChild(box);
      setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 1300);
    }
    function count() { el.querySelector('.nyp-count').textContent = popped ? popped + ' popped' : 'Pop them!'; }
    function field() {   // a balloon release; tap one to pop it
      var cols = [['#ffd36b', '#c98a12'], ['#ff6b6b', '#c0182f'], ['#5fe1ff', '#1a7fb0'], ['#b9a7ff', '#5b3fd6'], ['#7dffb0', '#1f9a5c'], ['#ff9fd6', '#c2307f'], ['#ff9f5c', '#c2521a']], f = el.querySelector('.nyp-field'), h = '', i;
      total = 22;
      for (i = 0; i < total; i++) {
        var c = cols[i % cols.length];
        h += '<button type="button" class="nyp-fb" aria-label="Pop a balloon" data-c="' + c[1] + '" style="left:' + (3 + Math.random() * 86).toFixed(1) + '%;--sz:' + (50 + Math.random() * 30).toFixed(0) + 'px;--t:' + (7 + Math.random() * 4).toFixed(2) + 's;--d:' + (i * 0.2 + Math.random() * 0.4).toFixed(2) + 's;--s:' + (2.2 + Math.random() * 1.4).toFixed(2) + 's">' + nyBalloon(c[0], c[1], 'nypf' + i) + '</button>';
      }
      f.innerHTML = h; el.classList.add('field'); count();
      f.addEventListener('click', function (e) {
        var b = e.target.closest('.nyp-fb'); if (!b || b.classList.contains('pop')) return;
        e.stopPropagation();
        var r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * 0.3;
        b.classList.add('pop'); popped++; count();
        bits(x, y, b.getAttribute('data-c'), 6, 0.7);
        o.conf.burst(x, y, 28, 0, 6.283, o.conf.H() / 80);
        if (popped === total) {
          o.at(350, function () { el.querySelector('.nyp-count').textContent = 'All ' + total + ' popped!'; o.conf.burst(o.conf.W() / 2, o.conf.H() * 0.4, 170, 0, 6.283, o.conf.H() / 40); });
          o.at(2700, o.close);
        }
      });
    }
    if (o.calm) { el.classList.add('popped', 'show'); o.at(7000, o.close); return; }
    o.at(2000, function () { el.classList.add('grow'); });
    o.at(3350, function () { el.classList.add('shake'); });
    o.at(3750, function () {   // POP
      var b = el.querySelector('.nyp-inf').getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height * 0.27;
      el.classList.add('popped');
      bits(x, y, '#e8142f', 10, 1.5);
      o.conf.burst(x, y, 170, 0, 6.283, o.conf.H() / 42);
      o.at(250, function () { el.classList.add('show'); });
      o.at(1500, field);
      o.at(17500, o.close);
    });
  }

  /* ---------- The Hunt (the owner's ask, 2027-01-02: "more secrets through the app, from easy ones to hard ones, worth
     hunting, not cosmetic"). Secrets hide around the app; each one gives something that helps with studying: power-ups
     (50/50, Peek, Second chance), streak shields, 24-hour Double XP or Double Star Orbs, mystery boxes, and three hidden
     modes (Speed Round, Sudden Death, Boss Fight). Tapping the home greeting 7 times plays a different show each time
     (slot machine, fortune cookie, scratch card, treasure chest), and every show reveals a clue to a secret not found yet.
     All of it is in store.hunt on this device: f (found: {id: time}), inv (power-ups), b (boosts: {xp, c} = until),
     m (modes unlocked), best (mode bests), cl (clues seen), sv (shows seen), n7 (7-tap shows played), code (this device's
     scratch-card code), px (perfect Q bank levels in a row), bw (boss wins), keyx (Peek never runs out). ---------- */
  var HON = !ONLY_EXAM && !WRITTEN;
  var HUNT = [
    { id: 'seven', tier: 1, name: 'Seven taps', how: 'Tapped the greeting on the home screen 7 times.', clue: 'The home screen says hello. Say it back, seven times.', prize: { ff: 3 } },
    { id: 'search', tier: 1, name: 'Ask the search', how: 'Searched for "secret".', clue: 'The box that finds lectures can find other things too. Ask it for one of the things you are hunting.', prize: { pk: 3 } },
    { id: 'owl', tier: 1, name: 'Night owl', how: 'Opened the app between midnight and 4 AM.', clue: 'Owls study while everyone else sleeps. Open the app when they do.', prize: { sh: 1 } },
    { id: 'seven10', tier: 2, name: 'Lucky seven', how: 'Scored exactly 7 of 10 on a Q bank level.', clue: 'Seven is lucky here. On a Q bank level, do not aim for ten out of ten. Aim for lucky.', prize: { sc: 3 } },
    { id: 'hold', tier: 2, name: 'Hold on', how: 'Held the Level X logo for 3 seconds.', clue: 'A tap will not open it. Patience will. Try it on the name above everything.', prize: { xp2: 1 } },
    { id: 'shows', tier: 2, name: 'Collector', how: 'Saw 3 different 7-tap shows.', clue: 'One show is luck, two is a pattern, three makes you a collector.', prize: { mode: 'speed' } },
    { id: 'code', tier: 3, name: 'The code', how: 'Typed the scratch card\'s code into the search.', clue: 'Four digits sleep under silver. The box that searches is their door.', prize: { mode: 'death' } },
    { id: 'perfect3', tier: 3, name: 'Hat trick', how: 'Got 3 perfect Q bank levels in a row.', clue: 'One perfect Q bank level is good. Three in a row is a hat trick.', prize: { mode: 'boss', box: 1 } },
    { id: 'speed12', tier: 3, name: 'Lightning', how: 'Got 12 or more right in one Speed Round.', clue: 'Sixty seconds, twelve truths.', prize: { ff: 3, pk: 3, sh: 1 } },
    { id: 'death15', tier: 4, name: 'Untouchable', how: 'Answered 15 in a row in Sudden Death.', clue: 'Where one wrong answer ends everything, get fifteen right first.', prize: { box: 3, c2: 1 } },
    { id: 'flawless', tier: 4, name: 'Flawless', how: 'Beat the Boss without losing a heart.', clue: 'Three beats. The Examiner must fall hearing every one.', prize: { ff: 5, pk: 5, sc: 5, sh: 2 } },
    { id: 'all', tier: 4, name: 'Master key', how: 'Found every other secret.', clue: 'Eleven keys make the twelfth.', prize: { keyx: 1 } },
    { id: 'balloons', tier: 2, ev: 'New Year 2027', until: new Date(2027, 0, 15).getTime(), name: 'The red balloon', how: 'Tapped the New Year balloons gold, red, blue, gold, red, blue, red.', clue: 'Gold, red, blue. Twice. Then red.', prize: { c2: 1, box: 1 } }
  ];
  var HPU = {
    ff: { n: '50/50', d: 'Hides wrong answers until only two are left. In the Q bank and mock exams.' },
    pk: { n: 'Peek', d: 'Shows where the answer is taught, before you answer. In the Q bank and mock exams.' },
    sc: { n: 'Second chance', d: 'Turn it on before you check: if you are wrong, it doesn\'t count and you try again. In the Q bank.' },
    sh: { n: 'Streak shield', d: 'Used by itself if you miss one day, so your streak goes on.' },
    box: { n: 'Mystery box', d: 'Open it for a random prize.' }
  };
  var HMD = {
    speed: { n: 'Speed Round', key: 'shows', d: '60 seconds on the clock. Answer as many as you can: a wrong answer only costs time.', r: 'All subjects mixed, from the EBE question bank. Tap an answer and the next one comes straight away. You see what you got wrong at the end.' },
    death: { n: 'Sudden Death', key: 'code', d: 'Questions keep coming until your first mistake. How far can you go?', r: 'All subjects mixed, from the EBE question bank. The first wrong answer ends the run and shows you why.' },
    boss: { n: 'Boss Fight', key: 'perfect3', d: 'Bring down The Examiner: 10 right answers beat it. You have 3 hearts.', r: 'Every right answer hits The Examiner for 10. Every wrong answer costs you a heart. Lose all 3 and it wins.' }
  };
  var HEART = '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2.2 0 3.9 1.3 5.4 3.2 1.5-1.9 3.2-3.2 5.4-3.2 3.6 0 5.7 3.7 4.2 7.2C19.5 16.4 12 21 12 21z" fill="currentColor"/></svg>';
  var HI = {
    ff: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 3.4a8.6 8.6 0 0 1 0 17.2z" fill="currentColor"/></svg>',
    pk: '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.4" fill="currentColor"/></svg>',
    sc: '<svg viewBox="0 0 24 24"><path d="M4.6 12.5a7.5 7.5 0 1 0 2.3-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M4.4 3.6v4.8h4.8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    sh: '<svg viewBox="0 0 24 24"><path d="M12 2.5l8 3v6c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10v-6z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M12 7.2c2.3 2 3.1 3.7 3.1 5.4a3.1 3.1 0 0 1-6.2 0c0-1 .4-1.9 1-2.7.3 1 .9 1.6 1.6 1.7-.3-1.7.1-3 .5-4.4z" fill="currentColor"/></svg>',
    box: '<svg viewBox="0 0 24 24"><rect x="3.8" y="10" width="16.4" height="10.5" rx="1.6" fill="none" stroke="currentColor" stroke-width="2.1"/><rect x="2.6" y="6.6" width="18.8" height="4" rx="1.1" fill="currentColor"/><path d="M12 6.6v13.9" stroke="currentColor" stroke-width="2.1"/><path d="M12 6.4C10.4 3.2 6.6 3 6.9 5.2c.2 1.3 2.6 1.3 5.1 1.2zm0 0c1.6-3.2 5.4-3.4 5.1-1.2-.2 1.3-2.6 1.3-5.1 1.2z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    xp2: '<svg viewBox="0 0 24 24"><path d="M13.6 2 5 13.6h6.1L9.6 22 19 9.8h-6.2z" fill="currentColor"/></svg>',
    c2: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.8" fill="none" stroke="currentColor" stroke-width="2.1"/><path d="M12 6.4l1.6 3.9 4.1.3-3.2 2.7 1 4-3.5-2.2-3.5 2.2 1-4-3.2-2.7 4.1-.3z" fill="currentColor"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.2" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>',
    key: '<svg viewBox="0 0 24 24"><circle cx="7.4" cy="12" r="4.4" fill="none" stroke="currentColor" stroke-width="2.3"/><circle cx="7.4" cy="12" r="1.5" fill="currentColor"/><path d="M11.8 12h9.6M18.2 12v3.6M21.2 12v2.6" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/></svg>',
    speed: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13.6" r="7.6" fill="none" stroke="currentColor" stroke-width="2.1"/><path d="M10 2.6h4M12 2.6V6M18.4 6.4l1.5-1.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M12 13.6l3.6-3.4" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/><circle cx="12" cy="13.6" r="1.4" fill="currentColor"/></svg>',
    death: '<svg viewBox="0 0 24 24"><path d="M12 2.4c-4.7 0-8 3.3-8 7.7 0 2.6 1.2 4.4 3 5.5v3.1c0 .9.7 1.6 1.6 1.6h6.8c.9 0 1.6-.7 1.6-1.6v-3.1c1.8-1.1 3-2.9 3-5.5 0-4.4-3.3-7.7-8-7.7z" fill="currentColor"/><circle cx="8.8" cy="11" r="2.1" style="fill:var(--hx-hole,#1b1530)"/><circle cx="15.2" cy="11" r="2.1" style="fill:var(--hx-hole,#1b1530)"/><path d="M11 15.6h2l-1-2.1z" style="fill:var(--hx-hole,#1b1530)"/><path d="M10 18.1v2.3M12 18.1v2.3M14 18.1v2.3" style="stroke:var(--hx-hole,#1b1530)" stroke-width="1.2"/></svg>',
    boss: '<svg viewBox="0 0 24 24"><path d="M4 3.6l3.6 4.6M20 3.6l-3.6 4.6" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M2.4 14s3.6-6 9.6-6 9.6 6 9.6 6-3.6 6-9.6 6-9.6-6-9.6-6z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><ellipse cx="12" cy="14" rx="2.1" ry="3.7" fill="currentColor"/></svg>'
  };

  function hunt() {
    var H = store.hunt || (store.hunt = {});
    ['f', 'inv', 'b', 'm', 'best', 'cl', 'sv'].forEach(function (k) { if (!H[k] || typeof H[k] !== 'object') H[k] = {}; });
    if (!H.n7) H.n7 = 0;
    if (!H.code) H.code = String(1000 + Math.floor(Math.random() * 9000));
    return H;
  }
  function hDef(id) { for (var i = 0; i < HUNT.length; i++) if (HUNT[i].id === id) return HUNT[i]; return null; }
  function hHas(k) { var H = hunt(); return k === 'pk' && H.keyx ? 99 : H.inv[k] || 0; }
  function hUse(k) { var H = hunt(); if (k === 'pk' && H.keyx) return true; if (!(H.inv[k] > 0)) return false; H.inv[k]--; save(); return true; }
  function hGive(p) {
    var H = hunt(), now = Date.now(), k;
    for (k in p) {
      if (HPU[k]) H.inv[k] = (H.inv[k] || 0) + p[k];
      else if (k === 'xp2') H.b.xp = Math.max(now, H.b.xp || 0) + 864e5 * p[k];
      else if (k === 'c2') H.b.c = Math.max(now, H.b.c || 0) + 864e5 * p[k];
      else if (k === 'mode') H.m[p.mode] = H.m[p.mode] || now;
      else if (k === 'keyx') H.keyx = 1;
    }
  }
  function hPrize(p) {   // a prize in words: ['50/50 ×3', 'Double XP for 24 hours', …]
    var out = [], k;
    for (k in p) {
      if (HPU[k]) out.push(HPU[k].n + ' ×' + p[k]);
      else if (k === 'xp2') out.push('Double XP for 24 hours');
      else if (k === 'c2') out.push('Double Star Orbs for 24 hours');
      else if (k === 'mode') out.push('Unlocks ' + HMD[p.mode].n);
      else if (k === 'keyx') out.push('Peek never runs out');
    }
    return out;
  }
  function hTier(s) { return s.ev ? 'Limited time' : ['', 'Easy ★', 'Medium ★★', 'Hard ★★★', 'Legendary ✦'][s.tier]; }
  function hQueue(f) { if (NYE || document.querySelector('.sheet-wrap')) setTimeout(function () { hQueue(f); }, 400); else f(); }
  var HTQ = [], HTON = false;   // the cards wait in line: two secrets found at once show one after the other
  function hToast(kick, title, lines, link) { HTQ.push([kick, title, lines, link]); if (!HTON) hToastNext(); }
  function hToastNext() {   // a gold card that drops in at the top for a few seconds
    var a = HTQ.shift(), old = document.querySelector('.hx-toast'), el, t;
    if (!a) { HTON = false; return; }
    HTON = true;
    if (old && old.parentNode) old.parentNode.removeChild(old);
    el = document.createElement('div'); el.className = 'hx-toast'; el.setAttribute('role', 'status');
    el.innerHTML = '<span class="hx-tk">' + HI.key + '</span><div><span class="k">' + esc(a[0]) + '</span><b>' + esc(a[1]) + '</b>' +
      a[2].map(function (l) { return '<span class="p">' + esc(l) + '</span>'; }).join('') +
      (a[3] ? '<button type="button" class="hx-tb" data-hopen="1">See my secrets →</button>' : '') + '</div>';
    document.body.appendChild(el);
    setTimeout(function () { el.classList.add('on'); }, 30);
    function gone() { clearTimeout(t); el.classList.remove('on'); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); hToastNext(); }, 480); }
    t = setTimeout(gone, HTQ.length ? 4600 : 7500);
    el.addEventListener('click', function () { setTimeout(gone, 60); });
  }
  function hBuzz(p) { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); } catch (e) {} }
  function hFind(id) {   // a secret is found: its prize is given and a card says so
    if (!HON) return false;
    var H = hunt(), s = hDef(id), now = Date.now();
    if (!s || H.f[id] || (s.until && now >= s.until)) return false;
    H.f[id] = now; hGive(s.prize); save();
    hBuzz([30, 40, 60]);
    hQueue(function () {
      if (id === 'all') hAllShow();   // 12 of 12: the big one, not a card
      else hToast('Secret found · ' + hTier(s), s.name, hPrize(s.prize).map(function (x) { return '🎁 ' + x; }), 1);
      if (top().t === 'hunt' || (id === 'seven' && top().t === 'home')) render(false);
    });
    if (id !== 'all' && HUNT.every(function (x) { return x.ev || x.id === 'all' || H.f[x.id]; })) setTimeout(function () { hFind('all'); }, 8000);
    return true;
  }
  function hNextClue(force) {   // the clue a show reveals: the next secret (easiest first) whose clue hasn't been shown
    var H = hunt(), left, s;
    if (force === 'code') { H.cl.code = 1; save(); return 'Code ' + H.code + '. Remember it: the box that finds lectures is also a lock.'; }
    left = HUNT.filter(function (x) { return !x.ev && x.id !== 'seven' && !H.f[x.id]; });
    s = left.filter(function (x) { return !H.cl[x.id] && x.tier > 1; })[0] || left.filter(function (x) { return !H.cl[x.id]; })[0] || left[Math.floor(Math.random() * left.length)];
    if (!s) return 'You have found every secret. Nothing in Level X is hidden from you now.';
    H.cl[s.id] = 1; save();
    return s.clue;
  }
  function hSearch(qs) {   // the search box: "secret", and this device's scratch-card code
    if (!HON) return;
    var s = String(qs || '').trim().toLowerCase();
    if (s === 'secret' || s === 'secrets') hFind('search');
    else if (store.hunt && store.hunt.code && /^\d[\d\s-]{3,6}$/.test(s) && s.replace(/[\s-]/g, '') === store.hunt.code) hFind('code');
  }
  function hStart() {   // a few seconds after opening: the night owl, and a streak shield for a day missed
    if (!HON) return;
    var now = new Date(), R, today, st;
    if (now.getHours() < 4) hFind('owl');
    if (!RWON || !store.hunt || !hHas('sh')) return;
    R = rwSync(); today = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 864e5);
    if (R.days[0] !== today - 2) return;   // only one day missed (yesterday) can be covered
    R.days.unshift(today - 1); hUse('sh'); save();
    st = RW.streak(R, now.getTime());
    hQueue(function () { hToast('Streak shield used', 'Your ' + st + '-day streak is safe', ['You missed yesterday, so a shield covered it. Study today to keep it going.']); });
  }
  setTimeout(hStart, 5200);
  function hQbDone(got, n) {   // a Q bank level finished: Lucky seven (exactly 7 of 10) and Hat trick (3 perfect in a row)
    if (!HON) return;
    var H = hunt();
    H.px = got === n && n >= 5 ? (H.px || 0) + 1 : 0;
    if (n === 10 && got === 7) hFind('seven10');
    if (H.px >= 3) hFind('perfect3');
  }
  function hBoost(R, res) {   // Double XP / Double Star Orbs from a secret: what this activity paid is paid again
    var H = store.hunt, now = Date.now(), x, c;
    if (!H || !H.b || !res) return res;
    x = H.b.xp > now && res.xp > 0 ? res.xp : 0; c = H.b.c > now && res.coins > 0 ? res.coins : 0;
    if (!x && !c) return res;
    R.xp += x; R.coins += c;
    R.log.unshift({ at: now, what: 'Secret boost (' + [x ? '2× XP' : '', c ? '2× Star Orbs' : ''].filter(Boolean).join(', ') + ')', xp: x, coins: c });
    if (R.log.length > 40) R.log.length = 40;
    res.xp += x; res.coins += c; res.boost = 1;
    res.totalXp = R.xp; res.totalCoins = R.coins; res.progress = RW.getLevelProgress(R.xp);
    res.levelAfter = res.progress.level; res.rank = res.rankAfter = RW.rankFor(res.levelAfter).name;
    return res;
  }

  /* power-ups on the question on screen: the Q bank (run: hx hidden choices, hff 50/50 used, hpk peeked, hsc second
     chance on, hscw second chance spent) and the mock exam (exam: hx, hpk) */
  function hOut(r, j) { return !!(r.hx && r.hx[r.cur] && r.hx[r.cur].indexOf(j) >= 0); }
  function hXOut(ex, i, k) { return !!(ex.hx && ex.hx[i] && ex.hx[i].indexOf(k) >= 0); }
  function hBtn(k, where) {
    return '<button type="button" class="hx-pu" data-hpu="' + k + '" data-hx="' + where + '"><span class="i">' + HI[k] + '</span>' + HPU[k].n +
      '<em>' + (k === 'pk' && hunt().keyx ? '∞' : '×' + hHas(k)) + '</em></button>';
  }
  function hBarQ(r, q, typing, perm) {
    if (!HON || !store.hunt) return '';
    var c = r.cur, w = qbWhere(q), out = '', b = [];
    if (r.hpk && r.hpk[c] && w) out += '<p class="hx-note">' + HI.pk + '<span>Taught in: <b>' + esc(w.label) + '</b></span></p>';
    if (r.checked) return out;
    if (r.hscw === c) out += '<p class="hx-note bad">' + HI.sc + '<span>Not that one. This is your second chance: try again.</span></p>';
    else if (r.hsc === c) out += '<p class="hx-note">' + HI.sc + '<span>Second chance is on for this question.</span></p>';
    if (!typing && perm.length >= 3 && !(r.hff && r.hff[c]) && hHas('ff')) b.push('ff');
    if (w && !(r.hpk && r.hpk[c]) && hHas('pk')) b.push('pk');
    if (r.hsc !== c && r.hscw !== c && hHas('sc')) b.push('sc');
    return (b.length ? '<div class="hx-bar" role="group" aria-label="Power-ups">' + b.map(function (k) { return hBtn(k, 'qb'); }).join('') + '</div>' : '') + out;
  }
  function hBarX(ex, i, q) {
    if (!HON || !store.hunt) return '';
    var out = ex.hpk && ex.hpk[i] ? '<p class="hx-note">' + HI.pk + '<span>From: <b>' + esc(q.ref) + '</b></span></p>' : '', b = [];
    if (q.o.length >= 3 && !(ex.hx && ex.hx[i]) && hHas('ff')) b.push('ff');
    if (q.ref && !(ex.hpk && ex.hpk[i]) && hHas('pk')) b.push('pk');
    return (b.length ? '<div class="hx-bar" role="group" aria-label="Power-ups">' + b.map(function (k) { return hBtn(k, 'ex'); }).join('') + '</div>' : '') + out;
  }
  function hPU(k, where) {   // a power-up used on the question on screen
    var wrong = [], r, c, s, qq, right, done;
    if (where === 'ex') {
      var ex = store.exam, i, q;
      if (!ex || ex.done) return;
      i = ex.cur; q = ex.qs[i];
      if (k === 'ff') {
        if ((ex.hx && ex.hx[i]) || !hUse('ff')) return;
        q.o.forEach(function (o, n) { if (n !== q.a) wrong.push(n); });
        shuffle(wrong); wrong.length = Math.max(0, q.o.length - 2);   // the right answer and one wrong one stay
        (ex.hx || (ex.hx = {}))[i] = wrong;
        if (wrong.indexOf(q.pick) >= 0) q.pick = -1;
      } else if (k === 'pk') { if ((ex.hpk && ex.hpk[i]) || !hUse('pk')) return; (ex.hpk || (ex.hpk = {}))[i] = 1; }
      save(); drawQ(); return;
    }
    r = store.qb && store.qb.run;
    if (!r || r.checked) return;
    c = r.cur; QBM = r.m || 'ebe';
    if (k === 'ff') {
      if ((r.hff && r.hff[c]) || r.kind === 'typed') return;
      s = qbS(r.sid); qq = oq(s.qs[r.ids[c]], qbSeed(r, c, false)); right = r.perm[c].indexOf(QBM === 'ospe' ? 0 : qq.a); done = (r.hx && r.hx[c]) || [];
      r.perm[c].forEach(function (x, n) { if (n !== right && done.indexOf(n) < 0) wrong.push(n); });
      if (wrong.length < 2 || !hUse('ff')) return;
      shuffle(wrong); wrong.length = wrong.length - 1;   // one wrong answer stays
      (r.hx || (r.hx = {}))[c] = done.concat(wrong); (r.hff || (r.hff = {}))[c] = 1;
      if (hOut(r, r.pick)) r.pick = -1;
    } else if (k === 'pk') { if ((r.hpk && r.hpk[c]) || !hUse('pk')) return; (r.hpk || (r.hpk = {}))[c] = 1; }
    else if (k === 'sc') { if (r.hsc === c || r.hscw === c || !hUse('sc')) return; r.hsc = c; }
    save(); redraw();
  }

  /* the home greeting's chip, once the first secret is found */
  function hChip() {
    if (!HON || !store.hunt || !store.hunt.f || !store.hunt.f.seven) return '';
    var H = hunt(), all = HUNT.filter(function (s) { return !s.ev; }), got = all.filter(function (s) { return H.f[s.id]; }).length, now = Date.now();
    return '<button type="button" class="hx-chip' + (got === all.length ? ' hx-done' : '') + '" data-hopen="1"><span class="i">' + HI.key + '</span>Secrets ' +
      (got === all.length ? '<b class="hx-cg">✦ Completed</b>' : '<b>' + got + '/' + all.length + '</b>') +
      (H.b.xp > now ? '<span class="bo">' + HI.xp2 + '2× XP</span>' : '') + (H.b.c > now ? '<span class="bo">' + HI.c2 + '2× Orbs</span>' : '') + '</button>';
  }

  /* the Secrets page */
  function renderHunt() {
    setBar('Secrets', 'The hunt');
    var H = hunt(), now = Date.now(), all = HUNT.filter(function (s) { return !s.ev; }), got = all.filter(function (s) { return H.f[s.id]; }).length, bo = [], ev;
    var done = got === all.length;   // all found: the page turns prismatic, the found secrets a rainbow, Completed in gold
    var h = '<section class="screen hx-page' + (done ? ' hx-done' : '') + '"><div class="hx-hero">' + (done ? '<div class="hx-prism" aria-hidden="true"></div>' : '') +
      '<span class="hx-hk" data-hqk="play" aria-hidden="true">' + HI.key + '</span><span class="mono eyebrow">The hunt</span><h1>Secrets</h1>' +
      (done ? '<p>You found every secret. Nothing in Level X is hidden from you now.</p>'
        : '<p>Secrets are hidden all over the app, from easy to legendary, and every one gives you something that helps you study. Tap the greeting on the home screen 7 times for a new show and a new clue.</p>') +
      '<div class="hx-prog" role="img" aria-label="' + got + ' of ' + all.length + ' found"><i style="width:' + pct(got, all.length) + '%"></i></div>' +
      (done ? '<div class="hx-dn"><button type="button" class="hx-cpl" data-hall="1">✦ Completed</button><span class="hx-pn">All ' + all.length + ' found · tap to watch again</span></div>'
        : '<span class="hx-pn"><b>' + got + '</b> of ' + all.length + ' found</span>') + '</div>';
    if (H.b.xp > now) bo.push(['xp2', 'Double XP', H.b.xp]);
    if (H.b.c > now) bo.push(['c2', 'Double Star Orbs', H.b.c]);
    if (bo.length) h += '<div class="hx-boosts">' + bo.map(function (b) { var hr = Math.ceil((b[2] - now) / 36e5); return '<div class="hx-boost"><span class="i">' + HI[b[0]] + '</span><b>' + b[1] + '</b><span>on for ' + hr + ' more hour' + (hr === 1 ? '' : 's') + '</span></div>'; }).join('') + '</div>';
    h += hqCards();
    h += '<h2 class="hx-h">Power-ups</h2><div class="hx-pus">';
    ['ff', 'pk', 'sc', 'sh', 'box'].forEach(function (k) {
      var n = hHas(k);
      h += '<div class="hx-card' + (n ? '' : ' none') + '"><span class="i">' + HI[k] + '</span><em>' + (k === 'pk' && H.keyx ? '∞' : '×' + n) + '</em><b>' + HPU[k].n + '</b><p>' + HPU[k].d + '</p>' +
        (k === 'box' && n ? '<button type="button" class="btn" data-hbox="1">Open one</button>' : '') + '</div>';
    });
    h += '</div><h2 class="hx-h">Hidden modes</h2><div class="hx-modes">';
    ['speed', 'death', 'boss'].forEach(function (m) {
      var D = HMD[m], best = H.best[m];
      h += H.m[m] ? '<button type="button" class="hx-mode on m-' + m + '" data-hmode="' + m + '"><span class="i">' + HI[m] + '</span><b>' + D.n + '</b><p>' + D.d + '</p><span class="go">' +
          (best != null ? (m === 'boss' ? 'Best win: ' + best + ' ♥ left' : 'Best: ' + best) + ' · ' : '') + 'Play →</span></button>'
        : '<div class="hx-mode m-' + m + '"><span class="i">' + HI.lock + '</span><b>' + D.n + '</b><p>' + D.d + '</p><span class="go">Locked · a ' + hTier(hDef(D.key)) + ' secret opens it</span></div>';
    });
    h += '</div>';
    [[1, 'Easy', '★'], [2, 'Medium', '★★'], [3, 'Hard', '★★★'], [4, 'Legendary', '✦']].forEach(function (t) {
      h += '<h2 class="hx-h">' + t[1] + ' <span>' + t[2] + '</span></h2><ul class="hx-list">' + HUNT.filter(function (s) { return !s.ev && s.tier === t[0]; }).map(hRow).join('') + '</ul>';
    });
    ev = HUNT.filter(function (s) { return s.ev && (H.f[s.id] || now < s.until); });
    if (ev.length) h += '<h2 class="hx-h">Limited time</h2><ul class="hx-list">' + ev.map(hRow).join('') + '</ul>';
    view.innerHTML = h + '</section>';
  }
  function hRow(s) {
    var H = hunt(), f = H.f[s.id], see = f || s.tier === 1 || H.cl[s.id] || s.ev, hu = HUNT.filter(function (x) { return !x.ev; }).indexOf(s);
    return '<li class="hx-s' + (f ? ' hx-got' : '') + '"' + (hu >= 0 ? ' style="--hu:' + hu * 30 + '"' : '') + '><span class="st">' + (f ? '✓' : HI.lock) + '</span><div><b>' + (f ? esc(s.name) : '? ? ?') + '</b>' +
      '<span class="c">' + (f ? esc(s.how) + ' · ' + new Date(f).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : see ? '<i>Clue:</i> ' + esc(s.clue) : 'Clue hidden. Tap the home greeting 7 times to reveal clues.') + '</span>' +
      (s.ev && !f ? '<span class="c">Only until ' + new Date(s.until - 1).toLocaleDateString(undefined, { day: 'numeric', month: 'long' }) + '.</span>' : '') +
      '<span class="pz">' + hPrize(s.prize).map(function (x) { return '<i>' + (f ? '' : 'Prize: ') + esc(x) + '</i>'; }).join('') + '</span></div></li>';
  }
  var HBOX = [[{ ff: 2 }, 22], [{ pk: 2 }, 22], [{ sc: 2 }, 20], [{ sh: 1 }, 14], [{ xp2: 1 }, 10], [{ c2: 1 }, 8], [{ ff: 1, pk: 1, sc: 1 }, 4]];
  function hOpenBox() {
    if (!hUse('box')) return;
    var x = Math.random() * 100, acc = 0, p = HBOX[0][0], i;
    for (i = 0; i < HBOX.length; i++) { acc += HBOX[i][1]; if (x < acc) { p = HBOX[i][0]; break; } }
    hGive(p); save();
    if (top().t === 'hunt') render(false);
    hBoxShow(p);
  }
  function hBoxShow(p) {   // the box drops in, shakes, the lid and bow fly off, light and the prize come out
    var box = '<svg class="hxb-body" viewBox="0 0 200 130" aria-hidden="true"><defs>' +
      '<linearGradient id="hxbx" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a5cff"/><stop offset=".55" stop-color="#5a2fd6"/><stop offset="1" stop-color="#2e1380"/></linearGradient>' +
      '<linearGradient id="hxbr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b87a10"/><stop offset=".35" stop-color="#ffe28a"/><stop offset=".6" stop-color="#f4bf3a"/><stop offset="1" stop-color="#9c620c"/></linearGradient>' +
      '<linearGradient id="hxbl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a27bff"/><stop offset="1" stop-color="#4a22b8"/></linearGradient></defs>' +
      '<rect x="14" y="4" width="172" height="122" rx="8" fill="url(#hxbx)" stroke="#1d0b57" stroke-width="2.4"/>' +
      '<path d="M22 12h60M22 20h30" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".2"/>' +
      '<g fill="#fff" opacity=".22"><circle cx="46" cy="60" r="4"/><circle cx="150" cy="44" r="3"/><circle cx="160" cy="100" r="4.5"/><circle cx="38" cy="104" r="3"/><path d="M148 72l2.4 5.6 5.6 2.4-5.6 2.4-2.4 5.6-2.4-5.6-5.6-2.4 5.6-2.4z"/><path d="M52 80l2 4.5 4.5 2-4.5 2-2 4.5-2-4.5-4.5-2 4.5-2z"/></g>' +
      '<rect x="86" y="4" width="28" height="122" fill="url(#hxbr)" stroke="#7a4a08" stroke-width="1.2"/></svg>';
    var lid = '<svg class="hxb-lid" viewBox="0 0 220 96" aria-hidden="true">' +
      '<path d="M108 54C88 20 52 14 46 34c-5 17 30 24 62 20z" fill="url(#hxbr)" stroke="#7a4a08" stroke-width="1.6"/><path d="M112 54c20-34 56-40 62-20 5 17-30 24-62 20z" fill="url(#hxbr)" stroke="#7a4a08" stroke-width="1.6"/>' +
      '<path d="M100 50C84 30 62 26 58 36" fill="none" stroke="#7a4a08" stroke-width="1.4" opacity=".6"/><path d="M120 50c16-20 38-24 42-14" fill="none" stroke="#7a4a08" stroke-width="1.4" opacity=".6"/>' +
      '<rect x="4" y="52" width="212" height="40" rx="7" fill="url(#hxbl)" stroke="#1d0b57" stroke-width="2.4"/><path d="M14 60h90" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".25"/>' +
      '<rect x="95" y="52" width="30" height="40" fill="url(#hxbr)" stroke="#7a4a08" stroke-width="1.2"/><ellipse cx="110" cy="54" rx="12" ry="9" fill="url(#hxbr)" stroke="#7a4a08" stroke-width="1.4"/></svg>';
    var won = hPrize(p).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    var html = '<div class="hxb-wrap"><div class="hxb-stage"><div class="hxh-rays"></div><div class="hxh-glow"></div>' +
      '<div class="hxb-card"><span class="t">✦ You got ✦</span><ul>' + won + '</ul></div>' +
      '<div class="hxb-box">' + box + lid + '</div></div>' +
      '<div class="nyo-msg hx-msg"><span class="k">Mystery box</span><b>' + (won.indexOf('</li><li>') > 0 ? 'A big one!' : 'Opened!') + '</b></div></div><span class="nyo-x">Tap to close</span>';
    var o = nyShow('hxb', 'Mystery box', html, true), el = o.el;
    if (o.calm) { el.classList.add('open', 'show'); o.at(9000, o.close); return; }
    o.at(650, function () { el.classList.add('rattle'); });
    o.at(1650, function () {
      el.classList.remove('rattle'); el.classList.add('open');
      hBuzz([20, 30, 50]);
      var c = el.querySelector('.hxb-box').getBoundingClientRect();
      o.conf.burst(c.left + c.width / 2, c.top + c.height * 0.2, 110, -Math.PI / 2, 1.5, o.conf.H() / 30);
    });
    o.at(2250, function () { el.classList.add('show'); });
    o.at(9000, o.close);
  }
  function hClick(t) {
    var el;
    if (t.closest('[data-hall]')) { if (hDone()) hAllShow(); return true; }
    if (t.closest('[data-hopen]')) {
      if (top().t === 'hmode' && stack.length > 1 && stack[stack.length - 2].t === 'hunt') back();
      else if (top().t !== 'hunt') { top().y = window.scrollY; go({ t: 'hunt' }); }
      return true;
    }
    if ((el = t.closest('[data-hpu]'))) { hPU(el.getAttribute('data-hpu'), el.getAttribute('data-hx')); return true; }
    if (t.closest('[data-hbox]')) { hOpenBox(); return true; }
    if ((el = t.closest('[data-hmode]'))) { top().y = window.scrollY; go({ t: 'hmode', m: el.getAttribute('data-hmode') }); return true; }
    if (top().t === 'hmode') {
      if (t.closest('[data-hmgo]')) { hmStart(top().m); return true; }
      if ((el = t.closest('[data-hmpick]'))) { hmPick(+el.getAttribute('data-hmpick')); return true; }
    }
    return false;
  }
  function hKey(e) {   // the hidden modes: A–E or 1–5 answers
    if (top().t !== 'hmode' || top().v !== 'play' || !HM || HM.over) return false;
    if (e.target.closest && e.target.closest('input,textarea')) return false;
    var k = (e.key || '').toLowerCase(), j = /^[1-9]$/.test(k) ? +k - 1 : /^[a-e]$/.test(k) ? k.charCodeAt(0) - 97 : -1;
    if (j < 0) return false;
    hmPick(j); return true;
  }

  /* the hidden modes: questions from the EBE bank (assets/exam.js), all subjects mixed */
  var HM = null;   // the run: {m, qs, i, n (right), hp, hearts, wrong, end (Speed Round), lock, over, win, newBest}
  function hmPool() {
    var out = [];
    window.EXAM.forEach(function (sub) {
      sub.qs.forEach(function (q) {
        var o = q.o.map(function (x, k) { return k; });
        if (!q.f) shuffle(o);
        out.push({ s: sub.id, q: q.q, o: o.map(function (k) { return q.o[k]; }), a: o.indexOf(q.a), w: q.w, ref: q.ref });
      });
    });
    return shuffle(out);
  }
  function renderHMode() {
    var e = top(), D = HMD[e.m];
    if (!D || !hunt().m[e.m]) { stack.pop(); render(false); return; }
    setBar(D.n, 'Hidden mode');
    if (!window.EXAM) {
      view.innerHTML = '<p class="loading">Opening the questions…</p>';
      var sc = document.createElement('script');
      sc.src = 'assets/exam.js';
      sc.onload = function () { if (top().t === 'hmode') renderHMode(); };
      sc.onerror = function () { view.innerHTML = '<p class="loading">The questions could not be loaded. Go back and try again.</p>'; };
      document.body.appendChild(sc);
      return;
    }
    if (!bankSize(window.EXAM)) { view.innerHTML = soonHtml('EBE questions'); return; }
    if (e.v === 'play' && HM && HM.m === e.m && !HM.over) hmDraw();
    else if (e.v === 'end' && HM && HM.m === e.m && HM.over) hmEnd();
    else { e.v = ''; hmIntro(e.m); }
  }
  function hmArt(m) { return m === 'boss' ? hmBossSvg() : HI[m]; }
  function hmIntro(m) {
    var D = HMD[m], best = hunt().best[m];
    view.innerHTML = '<section class="screen hx-mpage m-' + m + '"><div class="hx-mhero"><span class="hx-mi">' + hmArt(m) + '</span><span class="mono eyebrow">Hidden mode</span><h1>' + D.n + '</h1><p>' + D.d + '</p>' +
      '<p class="hx-rules">' + D.r + '</p>' + (best != null ? '<p class="hx-best">' + (m === 'boss' ? 'Best win: <b>' + best + ' ♥</b> left' : 'Your best: <b>' + best + '</b>') + '</p>' : '') +
      '<div class="xacts"><button class="btn big" type="button" data-hmgo="1">Start</button></div></div></section>';
  }
  function hmStart(m) {
    HM = { m: m, qs: hmPool(), i: 0, n: 0, hp: 100, hearts: 3, wrong: [], lock: false, over: false };
    if (m === 'speed') HM.end = Date.now() + 60000;
    top().v = 'play'; render(true);
    if (m === 'speed') hmTick();
  }
  function hmTick() {
    clearTimeout(hmTick.t);
    if (!HM || HM.m !== 'speed' || HM.over) return;
    if (top().t !== 'hmode') { HM = null; return; }
    var left = HM.end - Date.now(), bar = view.querySelector('.hx-timer i'), tx = view.querySelector('.hx-secs');
    if (left <= 0) { hmFinish(); return; }
    if (bar) bar.style.width = (left / 600).toFixed(2) + '%';
    if (tx) { tx.textContent = Math.ceil(left / 1000) + 's'; tx.classList.toggle('low', left < 10000); }
    hmTick.t = setTimeout(hmTick, 100);
  }
  function hmDraw() {
    var q = HM.qs[HM.i % HM.qs.length], m = HM.m, head, left;
    if (m === 'speed') {
      left = Math.max(0, HM.end - Date.now());
      head = '<div class="hx-mhead"><span class="hx-secs' + (left < 10000 ? ' low' : '') + '">' + Math.ceil(left / 1000) + 's</span><span class="hx-score"><b>' + HM.n + '</b> right</span></div><div class="hx-timer"><i style="width:' + (left / 600).toFixed(2) + '%"></i></div>';
    } else if (m === 'death') head = '<div class="hx-mhead"><span class="hx-skull">' + HI.death + '</span><span class="hx-score"><b>' + HM.n + '</b> in a row</span></div>';
    else head = '<div class="hx-boss"><div class="hx-bart">' + hmBossSvg() + '<span class="hx-dmg"></span></div><div class="hx-hp"><span>The Examiner</span><div class="bar"><i style="width:' + HM.hp + '%"></i></div><b>' + HM.hp + ' / 100 HP</b></div>' +
      '<div class="hx-hearts" aria-label="' + HM.hearts + ' hearts left">' + [0, 1, 2].map(function (k) { return '<span class="' + (k < HM.hearts ? 'on' : 'off') + '">' + HEART + '</span>'; }).join('') + '</div></div>';
    var h = '<section class="screen exam hx-play m-' + m + '" style="--sc:var(--s-' + q.s + ')">' + head + '<h2 class="xq">' + esc(q.q) + '</h2><div class="xopts">';
    q.o.forEach(function (o, k) { h += '<button class="xopt" type="button" data-hmpick="' + k + '"><span class="k">' + LETTERS[k] + '</span><span>' + esc(o) + '</span></button>'; });
    view.innerHTML = h + '</div><p class="xhint">Keys: A–E or 1–5 to answer.</p></section>';
  }
  function hmPick(k) {
    if (!HM || HM.over || HM.lock) return;
    var q = HM.qs[HM.i % HM.qs.length], m = HM.m, ok = k === q.a, btns = view.querySelectorAll('[data-hmpick]'), dead;
    if (k >= q.o.length || !btns[k]) return;
    HM.lock = true;
    btns[k].classList.add(ok ? 'right' : 'wrong');
    if (!ok && btns[q.a]) btns[q.a].classList.add('right');
    if (ok) HM.n++; else HM.wrong.push(q);
    if (m === 'speed') { var sc = view.querySelector('.hx-score b'); if (sc) sc.textContent = HM.n; }
    if (m === 'death' && ok) { var dc = view.querySelector('.hx-score b'); if (dc) dc.textContent = HM.n; }
    if (m === 'boss') { if (ok) { HM.hp = Math.max(0, HM.hp - 10); hmHit(); } else { HM.hearts--; hmHurt(); } }
    dead = (m === 'death' && !ok) || (m === 'boss' && (HM.hp <= 0 || HM.hearts <= 0));
    setTimeout(function () {
      if (!HM || HM.over || top().t !== 'hmode') return;
      HM.i++; HM.lock = false;
      if (dead) hmFinish();
      else if (m !== 'speed' || Date.now() < HM.end) hmDraw();
    }, m === 'speed' ? (ok ? 240 : 650) : ok ? 560 : dead && m === 'death' ? 1100 : 1300);
  }
  function hmHit() {
    var b = view.querySelector('.hx-bart'), i = view.querySelector('.hx-hp i'), t = view.querySelector('.hx-hp b'), d = view.querySelector('.hx-dmg');
    if (i) i.style.width = HM.hp + '%';
    if (t) t.textContent = HM.hp + ' / 100 HP';
    if (b) { b.classList.remove('hx-hit'); void b.offsetWidth; b.classList.add('hx-hit'); }
    if (d) { d.textContent = '−10'; d.classList.remove('go'); void d.offsetWidth; d.classList.add('go'); }
  }
  function hmHurt() {
    var p = view.querySelector('.hx-play'), hs = view.querySelectorAll('.hx-hearts span');
    if (hs[HM.hearts]) hs[HM.hearts].className = 'off lost';
    if (p) { p.classList.remove('hurt'); void p.offsetWidth; p.classList.add('hurt'); }
    hBuzz(120);
  }
  function hmFinish() {
    if (!HM || HM.over) return;
    HM.over = true; clearTimeout(hmTick.t);
    var H = hunt(), m = HM.m, win = m === 'boss' && HM.hp <= 0, sc = m === 'boss' ? (win ? HM.hearts : -1) : HM.n, old = H.best[m];
    HM.win = win; HM.newBest = sc > 0 && (m !== 'boss' || win) && (old == null || sc > old);
    if (HM.newBest) H.best[m] = sc;
    if (win) H.bw = (H.bw || 0) + 1;
    if (RWON && HM.i > 0) RW.touchDay(rwSync(), Date.now());   // it was study: it counts for the streak
    save();
    if (m === 'speed' && HM.n >= 12) hFind('speed12');
    if (m === 'speed') hqSpeed(HM.n);
    if (m === 'death' && HM.n >= 15) hFind('death15');
    if (win && HM.hearts === 3) hFind('flawless');
    top().v = 'end'; render(true);
  }
  function hmEnd() {
    var m = HM.m, D = HMD[m], best = hunt().best[m], big, sub, h;
    if (m === 'speed') { big = HM.n; sub = 'right in 60 seconds'; }
    else if (m === 'death') { big = HM.n; sub = HM.n === 1 ? 'right before the first mistake' : 'in a row before the first mistake'; }
    else { big = HM.win ? 'Victory!' : 'Defeated'; sub = HM.win ? 'The Examiner is down, and you still have ' + HM.hearts + ' heart' + (HM.hearts === 1 ? '' : 's') + '.' : 'The Examiner still has ' + HM.hp + ' HP. You landed ' + HM.n + ' hit' + (HM.n === 1 ? '' : 's') + '.'; }
    h = '<section class="screen hx-mpage hx-end m-' + m + (m === 'boss' ? (HM.win ? ' win' : ' lose') : '') + '"><div class="hx-mhero"><span class="hx-mi">' + hmArt(m) + '</span><span class="mono eyebrow">' + D.n + '</span>' +
      '<b class="hx-big">' + big + '</b><p>' + sub + '</p>' + (HM.newBest ? '<p class="hx-nb">★ New best!</p>' : best != null ? '<p class="hx-best">' + (m === 'boss' ? 'Best win: <b>' + best + ' ♥</b> left' : 'Your best: <b>' + best + '</b>') + '</p>' : '') +
      '<div class="xacts"><button class="btn big" type="button" data-hmgo="1">Play again</button><button class="btn ghost big" type="button" data-hopen="1">Back to secrets</button></div></div>';
    if (HM.wrong.length) {
      h += '<h2 class="hx-h">' + (m === 'death' ? 'The one that ended it' : 'What you got wrong (' + HM.wrong.length + ')') + '</h2>';
      HM.wrong.forEach(function (q) {
        h += '<article class="chunk xrev bad" style="--sc:var(--s-' + q.s + ')"><h3>' + esc(q.q) + '</h3><div class="opts"><div class="opt right"><b>' + LETTERS[q.a] + '.</b> ' + esc(q.o[q.a]) + ' <span class="tag">correct</span></div></div>' +
          '<div class="qfb"><b>Why:</b> ' + esc(q.w) + '<span class="mono src">Source: ' + esc(q.ref) + '</span></div></article>';
      });
    }
    view.innerHTML = h + '</section>';
    if ((HM.win || HM.newBest) && !nyCalm()) {   // confetti over the page
      var cv = document.createElement('canvas'), cf;
      cv.className = 'hx-cf'; document.body.appendChild(cv);
      cf = nyConf(cv);
      cf.burst(cf.W() * 0.5, cf.H() * 0.3, HM.win ? 180 : 110, -Math.PI / 2, 3.4, cf.H() / 32);
      setTimeout(function () { cf.stop(); if (cv.parentNode) cv.parentNode.removeChild(cv); }, 4800);
    }
  }
  function hmBossSvg() {   // The Examiner: a horned orb with one big eye
    return '<svg class="hx-bsvg" viewBox="0 0 120 120" aria-hidden="true"><defs>' +
      '<radialGradient id="hxbb" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#7d5cf0"/><stop offset=".5" stop-color="#2e176b"/><stop offset="1" stop-color="#0c0624"/></radialGradient>' +
      '<radialGradient id="hxbi" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6c2"/><stop offset=".45" stop-color="#ffc83d"/><stop offset="1" stop-color="#c2410c"/></radialGradient>' +
      '<radialGradient id="hxba" cx=".5" cy=".5" r=".5"><stop offset=".5" stop-color="#ff3d7f" stop-opacity=".5"/><stop offset="1" stop-color="#ff3d7f" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="hxbh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9a4ff"/><stop offset="1" stop-color="#2a1463"/></linearGradient></defs>' +
      '<circle class="aura" cx="60" cy="64" r="58" fill="url(#hxba)"/>' +
      '<path d="M33 40C19 27 19 12 27 2c1 12 8 20 17 27z" fill="url(#hxbh)" stroke="#12061f" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M87 40c14-13 14-28 6-38-1 12-8 20-17 27z" fill="url(#hxbh)" stroke="#12061f" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<circle cx="60" cy="65" r="40" fill="url(#hxbb)" stroke="#9d85ff" stroke-width="1.8"/>' +
      '<path d="M40 96l5-6-2-7M80 96l-5-6 2-7M60 104v-7" stroke="#9d85ff" stroke-width="1.3" fill="none" opacity=".6" stroke-linecap="round"/>' +
      '<path d="M27 65c12-17 54-17 66 0-12 17-54 17-66 0z" fill="#f4efff" stroke="#12061f" stroke-width="1.6"/>' +
      '<circle class="iris" cx="60" cy="65" r="14.5" fill="url(#hxbi)"/>' +
      '<ellipse class="pupil" cx="60" cy="65" rx="4.2" ry="11.5" fill="#12061f"/>' +
      '<circle cx="54.5" cy="59.5" r="3.1" fill="#fff" opacity=".95"/>' +
      '<path d="M26 51c15-12 28-8 34-3 6-5 19-9 34 3" fill="none" stroke="#12061f" stroke-width="5.5" stroke-linecap="round"/>' +
      '<g class="ko"><path d="M27 65c12-17 54-17 66 0-12 17-54 17-66 0z" fill="#d9d0f5" stroke="#12061f" stroke-width="1.6"/><path d="M50 56l20 18M70 56l-20 18" stroke="#12061f" stroke-width="4.6" stroke-linecap="round"/>' +
        '<g class="ko-st"><path d="M60 4l2 5 5 1-5 2-2 5-2-5-5-2 5-1z" fill="#ffd45e"/><path d="M26 22l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" fill="#ffd45e"/><path d="M94 22l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" fill="#ffd45e"/></g></g>' +
      '</svg>';
  }

  /* the 7-tap shows: a different one each time, each ending with a clue (hSeven is called by the greeting's 7th tap) */
  function hMsg(M, noClue) {
    return '<div class="nyo-msg hx-msg"><span class="k">' + esc(M.k) + '</span><b>' + M.b + '</b>' +
      (M.c && !noClue ? '<span class="hx-clue"><em>Clue</em>' + esc(M.c) + '</span>' : '') + '</div>';
  }
  function hSeven(n) {
    if (!HON) { nyLucky(n, { k: '✦ Lucky 7 ✦', b: 'Lucky 7', c: '', label: 'Lucky 7' }); return; }
    var H = hunt(), order = ['slot', 'cookie', 'scratch', 'chest'], show = order[H.n7 % order.length], first = !H.f.seven, nm = profName();
    var who = nm ? ', <span class="hname">' + esc(nm) + '</span>' : '', code = show === 'scratch' && !H.f.code;
    H.n7++; save();
    var clue = hNextClue(code ? 'code' : null);
    var T = { slot: ['Lucky 7', 'Lucky 7' + (new Date().getFullYear() === 2027 ? ' for your 2027' : '') + who], cookie: ['Fortune cookie', 'Your fortune' + who], scratch: ['Scratch card', 'You scratched it' + who + '!'], chest: ['Treasure chest', 'Treasure found' + who + '!'] }[show];
    var M = { k: first ? '✦ Secret found ✦' : '✦ ' + T[0] + ' ✦', b: T[1], c: clue, code: code, label: (first ? 'Secret found. ' : '') + T[0] + '. Clue: ' + clue };
    function done() { H.sv[show] = 1; save(); hFind('seven'); if (Object.keys(H.sv).length >= 3) hFind('shows'); }
    if (show === 'slot') nyLucky(n, M, done); else if (show === 'cookie') hCookie(M, done); else if (show === 'scratch') hScratch(M, done); else hChest(M, done);
  }
  function hCookie(M, done) {   // a fortune cookie drops in, wobbles, cracks in two and the fortune (the clue) unrolls
    var L = 'M120 20C66 20 18 50 12 96C10 108 21 112 31 105C55 90 86 84 109 91L120 81Z', R = 'M120 20C174 20 222 50 228 96C230 108 219 112 209 105C185 90 154 84 131 91L120 81Z';
    function dots(x0, x1) { var s = '', i; for (i = 0; i < 18; i++) s += '<circle cx="' + (x0 + Math.random() * (x1 - x0)).toFixed(1) + '" cy="' + (26 + Math.random() * 80).toFixed(1) + '" r="' + (0.9 + Math.random() * 1.3).toFixed(1) + '"/>'; return s; }
    var crumbs = '', i;
    for (i = 0; i < 12; i++) crumbs += '<i class="hxc-cb" style="--x:' + ((Math.random() - 0.5) * 260).toFixed(0) + 'px;--y:' + (40 + Math.random() * 140).toFixed(0) + 'px;--r:' + (Math.random() * 360).toFixed(0) + 'deg;--s:' + (0.6 + Math.random() * 0.8).toFixed(2) + '"></i>';
    var svg = '<svg viewBox="0 0 240 150" aria-hidden="true"><defs>' +
      '<radialGradient id="hxcg" cx=".45" cy=".3" r=".85"><stop offset="0" stop-color="#ffecb8"/><stop offset=".5" stop-color="#f2b457"/><stop offset="1" stop-color="#b8681c"/></radialGradient>' +
      '<linearGradient id="hxcf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d98c3a"/><stop offset="1" stop-color="#8f4c10"/></linearGradient>' +
      '<clipPath id="hxccl"><path d="' + L + '"/></clipPath><clipPath id="hxccr"><path d="' + R + '"/></clipPath></defs>' +
      '<rect x="114" y="84" width="12" height="32" rx="1.5" fill="#fffdf5" stroke="#e2d3ad" stroke-width=".8" transform="rotate(-6 120 100)"/>' +
      '<g class="hxc-l"><path d="' + L + '" fill="url(#hxcg)" stroke="#9c5416" stroke-width="1.6"/><g clip-path="url(#hxccl)" fill="#9c5416" opacity=".32">' + dots(20, 118) + '</g>' +
        '<path d="M120 20C109 36 104 64 109 91L120 81Z" fill="url(#hxcf)" opacity=".9"/><path d="M32 102C56 88 86 83 106 88" fill="none" stroke="#ffe2a0" stroke-width="3.2" stroke-linecap="round" opacity=".55"/><path d="M34 64C48 40 78 28 104 26" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".28"/></g>' +
      '<g class="hxc-r"><path d="' + R + '" fill="url(#hxcg)" stroke="#9c5416" stroke-width="1.6"/><g clip-path="url(#hxccr)" fill="#9c5416" opacity=".32">' + dots(122, 220) + '</g>' +
        '<path d="M120 20C131 36 136 64 131 91L120 81Z" fill="url(#hxcf)" opacity=".9"/><path d="M208 102C184 88 154 83 134 88" fill="none" stroke="#ffe2a0" stroke-width="3.2" stroke-linecap="round" opacity=".45"/><path d="M206 64C192 40 162 28 136 26" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".18"/></g>' +
      '<path class="hxc-crease" d="M120 22C116 42 116 62 120 81" fill="none" stroke="#7a3e0c" stroke-width="1.8" stroke-linecap="round"/><path class="hxc-crease" d="M109 91C113 85 117 82 120 81 123 82 127 85 131 91 125 95 115 95 109 91Z" fill="#5e2a06"/></svg>';
    var html = '<div class="hxc-wrap"><div class="hxc-ck">' + svg + crumbs + '<div class="hxc-paper"><span class="t">✦ Your fortune ✦</span><p>' + esc(M.c) + '</p><span class="n">Lucky numbers 7 · 20 · 27</span></div></div>' +
      hMsg(M, true) + '</div><span class="nyo-x">Tap to close</span>';
    var o = nyShow('hxc', M.label, html, true, done), el = o.el;
    if (o.calm) { el.classList.add('crack', 'paper', 'show'); o.at(12000, o.close); return; }
    o.at(950, function () { el.classList.add('wob'); });
    o.at(2050, function () { el.classList.remove('wob'); el.classList.add('crack'); });
    o.at(2350, function () { el.classList.add('paper'); var W = o.conf.W(), Hh = o.conf.H(); o.conf.burst(W / 2, Hh * 0.38, 70, -Math.PI / 2, 3.4, Hh / 42); });
    o.at(3200, function () { el.classList.add('show'); });
    o.at(14000, o.close);
  }
  function hScratch(M, done) {   // a golden scratch card: scratch the silver off (or let it scratch itself) to see the code or the clue
    var H = hunt(), under = M.code ? '<span class="l">Your secret code</span><b class="code">' + esc(H.code) + '</b><span class="s">Type it into the search box on the home screen</span>' : '<span class="l">Clue</span><p>' + esc(M.c) + '</p>';
    var html = '<div class="hxs-wrap"><div class="hxs-card"><div class="hxs-top"><span>✦</span>SCRATCH &amp; WIN<span>✦</span></div><div class="hxs-area"><div class="hxs-under">' + under + '</div><canvas class="hxs-foil" aria-label="Silver to scratch"></canvas></div>' +
      '<div class="hxs-foot">Scratch the silver with your finger</div></div>' + hMsg(M, true) +
      '<div class="hxs-acts"><button type="button" class="hxs-auto">Scratch it for me</button><button type="button" class="hxs-done">Done</button></div></div>';
    var o = nyShow('hxs', M.label, html, false, done), el = o.el, cv = el.querySelector('.hxs-foil'), ctx = cv.getContext('2d'), rev = false, last = null, moves = 0;
    function paint() {
      var r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1, g, x, y, row;
      if (!r.width) return;
      cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); ctx.setTransform(d, 0, 0, d, 0, 0);
      g = ctx.createLinearGradient(0, 0, r.width, r.height);
      g.addColorStop(0, '#cfd4de'); g.addColorStop(0.3, '#f6f7fa'); g.addColorStop(0.52, '#aab1bf'); g.addColorStop(0.72, '#eceef3'); g.addColorStop(1, '#9aa1ae');
      ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = g; ctx.fillRect(0, 0, r.width, r.height);
      ctx.fillStyle = 'rgba(80, 88, 104, .22)'; ctx.font = '700 14px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (y = 12, row = 0; y < r.height + 10; y += 24, row++) for (x = row % 2 ? 26 : 10; x < r.width + 10; x += 32) ctx.fillText(row % 3 ? '✦' : '7', x, y);
      ctx.fillStyle = 'rgba(255, 255, 255, .55)'; ctx.fillRect(0, r.height / 2 - 15, r.width, 30);
      ctx.fillStyle = 'rgba(52, 58, 72, .8)'; ctx.font = '800 13px system-ui, sans-serif'; ctx.fillText('S C R A T C H   H E R E', r.width / 2, r.height / 2 + 1);
      ctx.globalCompositeOperation = 'destination-out'; ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(28, r.width * 0.12);
    }
    function at(e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    function line(a, b) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0] + 0.01, b[1]); ctx.stroke(); if (++moves % 6 === 0) check(); }
    function check() {
      if (rev || !cv.width) return;
      var data = ctx.getImageData(0, 0, cv.width, cv.height).data, n = 0, c = 0, i;
      for (i = 3; i < data.length; i += 64) { n++; if (data[i] < 40) c++; }
      if (c / n > 0.52) reveal();
    }
    function reveal() {
      if (rev) return; rev = true;
      el.classList.add('rev', 'show');
      var r = el.querySelector('.hxs-area').getBoundingClientRect();
      o.conf.burst(r.left + r.width / 2, r.top + r.height / 2, 130, -Math.PI / 2, 3.4, o.conf.H() / 34);
      hBuzz([20, 30, 50]);
    }
    function auto() {
      if (rev) return;
      var r = cv.getBoundingClientRect(), W = r.width, Hh = r.height, t0 = 0, prev = null;
      function step(t) {
        if (rev) return;
        if (!t0) t0 = t;
        var k = Math.min(1, (t - t0) / 1400), p = [W * (-0.05 + 1.1 * k), Hh * (0.5 + 0.44 * Math.sin(k * Math.PI * 9))];
        line(prev || p, p); prev = p;
        if (k < 1) requestAnimationFrame(step); else reveal();
      }
      requestAnimationFrame(step);
    }
    o.key = function () { if (!rev) { auto(); return true; } return false; };
    el.querySelector('.hxs-auto').addEventListener('click', auto);
    el.querySelector('.hxs-done').addEventListener('click', function () { o.close(); });
    if (o.calm) { rev = true; el.classList.add('rev', 'show'); return; }
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} last = at(e); line(last, last); });
    cv.addEventListener('pointermove', function (e) { if (!last) return; var p = at(e); line(last, p); last = p; });
    ['pointerup', 'pointercancel'].forEach(function (ev) { cv.addEventListener(ev, function () { last = null; check(); }); });
    o.at(120, paint);
  }
  function hChest(M, done) {   // a treasure chest rattles, the lid flies open, light and coins burst out and a map (the clue) rises and unrolls
    var lid = '<svg viewBox="0 0 200 66" aria-hidden="true"><defs>' +
      '<linearGradient id="hxhw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c2743a"/><stop offset="1" stop-color="#6e3412"/></linearGradient>' +
      '<linearGradient id="hxhb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a95f2a"/><stop offset="1" stop-color="#5a2a0e"/></linearGradient>' +
      '<linearGradient id="hxhg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2b8"/><stop offset=".45" stop-color="#f4bf3a"/><stop offset="1" stop-color="#9c620c"/></linearGradient>' +
      '<clipPath id="hxhc"><path d="M8 64V40C8 10 192 10 192 40V64Z"/></clipPath></defs>' +
      '<path d="M8 64V40C8 10 192 10 192 40V64Z" fill="url(#hxhw)" stroke="#3f1c08" stroke-width="2.2"/>' +
      '<g clip-path="url(#hxhc)"><path d="M0 44C40 34 160 34 200 44M0 55C40 47 160 47 200 55" stroke="#3f1c08" stroke-width="1.3" opacity=".45" fill="none"/>' +
        '<rect x="34" y="0" width="15" height="66" fill="url(#hxhg)" stroke="#7a4a08" stroke-width="1"/><rect x="151" y="0" width="15" height="66" fill="url(#hxhg)" stroke="#7a4a08" stroke-width="1"/>' +
        '<path d="M10 38C12 16 188 16 190 38" fill="none" stroke="#f0b27a" stroke-width="2" opacity=".45"/></g>' +
      '<rect x="3" y="57" width="194" height="9" rx="2.5" fill="url(#hxhg)" stroke="#7a4a08" stroke-width="1.2"/>' +
      '<circle cx="41.5" cy="30" r="2" fill="#7a4a08"/><circle cx="158.5" cy="30" r="2" fill="#7a4a08"/></svg>';
    var lido = '<svg class="hxh-lo" viewBox="0 0 200 76" aria-hidden="true"><defs>' +
      '<linearGradient id="hxhi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3e1c07"/><stop offset="1" stop-color="#6e3512"/></linearGradient>' +
      '<radialGradient id="hxhr" cx=".5" cy="1" r=".75"><stop offset="0" stop-color="#ffd76a" stop-opacity=".85"/><stop offset="1" stop-color="#ffd76a" stop-opacity="0"/></radialGradient></defs>' +
      '<path d="M13 74L3 14C3 3 197 3 197 14L187 74Z" fill="url(#hxhi)" stroke="#3f1c08" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M19 30C60 24 140 24 181 30M16 50C60 45 140 45 184 50" stroke="#1e0c02" stroke-width="1.4" opacity=".55" fill="none"/>' +
      '<path d="M31 7L38 74H52L46 6Z" fill="url(#hxhg)" stroke="#7a4a08" stroke-width="1"/><path d="M169 7L162 74H148L154 6Z" fill="url(#hxhg)" stroke="#7a4a08" stroke-width="1"/>' +
      '<path d="M13 74L3 14C3 3 197 3 197 14L187 74Z" fill="url(#hxhr)"/>' +
      '<path d="M13 74L3 14C3 3 197 3 197 14L187 74" fill="none" stroke="url(#hxhg)" stroke-width="5" stroke-linejoin="round"/></svg>';
    var heap = '<svg class="hxh-heap" viewBox="0 0 200 34" aria-hidden="true"><path d="M8 34C22 14 58 5 100 5C142 5 178 14 192 34Z" fill="url(#hxhg)" stroke="#9c620c" stroke-width="1.2"/>' +
      '<ellipse cx="107.4" cy="8.6" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M103.4 7.4h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="123.5" cy="9.9" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M119.5 8.7h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="92.7" cy="10.2" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M88.7 9.0h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="105.6" cy="10.6" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M101.6 9.4h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="72.5" cy="10.9" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M68.5 9.7h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="112.0" cy="11.1" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M108.0 9.9h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="121.7" cy="11.8" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M117.7 10.6h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="128.1" cy="13.0" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M124.1 11.8h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="135.8" cy="13.2" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M131.8 12.0h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="88.2" cy="14.1" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M84.2 12.9h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="103.9" cy="14.2" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M99.9 13.0h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="71.0" cy="14.2" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M67.0 13.0h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="119.9" cy="15.6" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M115.9 14.4h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="70.1" cy="15.9" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M66.1 14.7h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="60.1" cy="16.0" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M56.1 14.8h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="44.5" cy="16.5" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M40.5 15.3h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="155.9" cy="17.8" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M151.9 16.6h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="145.9" cy="18.2" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M141.9 17.0h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="41.3" cy="18.2" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M37.3 17.0h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="50.2" cy="18.3" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M46.2 17.1h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="32.9" cy="19.9" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M28.9 18.7h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="31.3" cy="21.2" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M27.3 20.0h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="174.3" cy="22.1" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M170.3 20.9h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="174.9" cy="22.9" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M170.9 21.7h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="31.0" cy="23.4" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M27.0 22.2h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/><ellipse cx="27.8" cy="24.0" rx="8.5" ry="3.6" fill="#ffd45e" stroke="#9c620c" stroke-width="1"/><path d="M23.8 22.8h6" stroke="#fff6c8" stroke-width="1.1" stroke-linecap="round" opacity=".8"/>' +
      '<path d="M128 6l6 -5 6 5 -6 9z" fill="#ff3b6b" stroke="#8a0f2e" stroke-width=".9"/><path d="M131 5l3 -2.4 3 2.4z" fill="#ffc2d1"/>' +
      '<path d="M62 12l7 -4 7 4 -7 8z" fill="#35d0ff" stroke="#0c5a7a" stroke-width=".9"/>' +
      '<path class="hxh-tw" d="M92 -2l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2z" fill="#fff"/><path class="hxh-tw" d="M160 10l1.5 4.5 4.5 1.5 -4.5 1.5 -1.5 4.5 -1.5 -4.5 -4.5 -1.5 4.5 -1.5z" fill="#fff"/></svg>';
    var base = '<svg viewBox="0 0 200 98" aria-hidden="true">' +
      '<rect x="8" y="0" width="184" height="90" rx="3" fill="url(#hxhb)" stroke="#3f1c08" stroke-width="2.2"/>' +
      '<path d="M10 30H190M10 60H190" stroke="#3f1c08" stroke-width="1.3" opacity=".45"/>' +
      '<rect x="34" y="0" width="15" height="90" fill="url(#hxhg)" stroke="#7a4a08" stroke-width="1"/><rect x="151" y="0" width="15" height="90" fill="url(#hxhg)" stroke="#7a4a08" stroke-width="1"/>' +
      '<circle cx="41.5" cy="16" r="2" fill="#7a4a08"/><circle cx="41.5" cy="74" r="2" fill="#7a4a08"/><circle cx="158.5" cy="16" r="2" fill="#7a4a08"/><circle cx="158.5" cy="74" r="2" fill="#7a4a08"/>' +
      '<rect x="3" y="86" width="194" height="11" rx="3" fill="url(#hxhg)" stroke="#7a4a08" stroke-width="1.2"/>' +
      '<rect x="85" y="2" width="30" height="36" rx="5" fill="url(#hxhg)" stroke="#7a4a08" stroke-width="1.4"/>' +
      '<circle cx="100" cy="16" r="4.6" fill="#3a1c05"/><path d="M97.6 18h4.8l1.6 11h-8z" fill="#3a1c05"/></svg>';
    var html = '<div class="hxh-wrap"><div class="hxh-stage"><div class="hxh-rays"></div><div class="hxh-scroll"><i class="rod"></i><div class="pp"><span class="t">✦ Treasure map ✦</span><p>' + esc(M.c) + '</p></div><i class="rod"></i></div>' +
      '<div class="hxh-glow"></div><div class="hxh-chest"><div class="hxh-lid">' + lid + lido + '</div><div class="hxh-base">' + base + heap + '</div></div></div>' + hMsg(M, true) + '</div><span class="nyo-x">Tap to close</span>';
    var o = nyShow('hxh', M.label, html, true, done), el = o.el;
    if (o.calm) { el.classList.add('open', 'scroll', 'show'); o.at(12000, o.close); return; }
    o.at(800, function () { el.classList.add('rattle'); });
    o.at(1950, function () {
      el.classList.remove('rattle'); el.classList.add('open');
      var c = el.querySelector('.hxh-chest').getBoundingClientRect();
      hCoins(o, c.left + c.width / 2, c.top + c.height * 0.4, 26);
      o.conf.burst(c.left + c.width / 2, c.top + c.height * 0.35, 90, -Math.PI / 2, 1.6, o.conf.H() / 30);
    });
    o.at(2500, function () { el.classList.add('scroll'); });
    o.at(3400, function () { el.classList.add('show'); });
    o.at(2900, function () { var c = el.querySelector('.hxh-chest').getBoundingClientRect(); hCoins(o, c.left + c.width / 2, c.top + c.height * 0.4, 18); });
    o.at(15000, o.close);
  }
  function hCoins(o, x0, y0, n) {   // star coins fountain out of a point (the slot machine's coins)
    var W = o.conf.W(), Hh = o.conf.H(), box = document.createElement('div'), h = '', i;
    for (i = 0; i < n; i++) h += '<i class="nys-coin" style="left:' + x0.toFixed(0) + 'px;top:' + y0.toFixed(0) + 'px;--x:' + ((Math.random() - 0.5) * W * 0.9).toFixed(0) + 'px;--h:' + (-(Hh * (0.2 + Math.random() * 0.42))).toFixed(0) + 'px;--t:' + (1.7 + Math.random() * 0.9).toFixed(2) + 's;--w:' + (i * 0.035).toFixed(2) + 's;--f:' + (0.35 + Math.random() * 0.4).toFixed(2) + 's"><b><u></u></b></i>';
    box.innerHTML = h; o.el.appendChild(box);
    setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 4600);
  }

  /* ---------- the quests: PLAY and BLITZ. A few steps each, done in order, all over the app; the last one opens the mode for good
     (the Play page ships in play/, and its gate.js checks store.hunt.m.play / .blitz). PLAY and BLITZ open apart. ---------- */
  HI.gp = '<svg viewBox="0 0 24 24"><path d="M7 7h10a5 5 0 0 1 4.9 6l-.8 3.6a2.6 2.6 0 0 1-4.5 1.2L14.4 16H9.6l-2.2 1.8a2.6 2.6 0 0 1-4.5-1.2L2.1 13A5 5 0 0 1 7 7z" fill="currentColor"/><path d="M7.5 10v4M5.5 12h4" stroke="#1b1036" stroke-width="1.8" stroke-linecap="round"/><circle cx="16" cy="11" r="1.25" fill="#1b1036"/><circle cx="18.2" cy="13.3" r="1.25" fill="#1b1036"/></svg>';
  HI.bolt = '<svg viewBox="0 0 24 24"><path d="M13.6 2 4.6 13.6h6.2L9.6 22l9.2-12.2h-6.3z" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/></svg>';
  var HQ = {
    play: { n: 'PLAY', d: 'A lecture becomes a boss. Its key words hide, and you win them back card by card.', steps: [
      { k: 'pic', lec: 'anat-01-stomach', card: 3, clue: 'The stomach has two doors. In the first anatomy lecture, find the card that shows them, and tap its picture three times.' },
      { k: 'qb', m: 'ospe', sub: 'physio', lv: 2, run: 3, clue: 'The Q bank has two sides. Take the one that is not the EBE, then the subject of how the body works. One level above the first, get three right in a row.' },
      { k: 'badge', lec: 'ospe-histo-01-book-ospe', card: 3, b: '3', clue: 'The gland that listens beside the ear keeps three marks. Knock three times on the last.' },
      { k: 'key', clue: 'A key is made to be turned. Turn the gold key on the Secrets page, three times.' }
    ] },
    blitz: { n: 'BLITZ', d: 'Exam preparation: the fastest way through the whole syllabus before the exam.', after: 'play', steps: [
      { k: 'badge', lec: 'ospe-anat-01-lecture-pictures', card: 4, b: '7', clue: 'Eleven numbers line the large bowel among the pictures. Fortune favours one of them: three taps.' },
      { k: 'qb', m: 'ebe', sub: 'micro', lv: 3, run: 4, clue: 'This time take the EBE side of the Q bank, and the subject of germs. On the top level, get four right in a row.' },
      { k: 'pic', lec: 'histo-02-stomach', card: 5, clue: 'Six live where the acid is made. Their picture wants three knocks.' },
      { k: 'speed', n: 10, clue: 'One minute on the clock, in the mode made for speed. Get ten right before it runs out.' },
      { k: 'bolt', clue: 'BLITZ is a storm, and its card wears the storm\'s mark. Tap it three times.' }
    ] }
  };
  function hqAt(id) { var H = hunt(); return (H.q || {})[id] || 0; }
  function hqStep(id) { var H = hunt(), Q = HQ[id]; if (H.m[id] || (Q.after && !H.m[Q.after])) return null; return Q.steps[hqAt(id)] || null; }
  function hqNow(kind, test) {   // the quest whose current step is this kind (and passes the test): [id, step]
    if (!HON) return null;
    for (var id in HQ) { var s = hqStep(id); if (s && s.k === kind && (!test || test(s))) return [id, s]; }
    return null;
  }
  function hqDone(id) {   // a step is done: the next clue, or the mode opens
    var H = hunt(), Q = HQ[id], q = H.q || (H.q = {}), at = (q[id] || 0) + 1;
    q[id] = at; H.qr = 0; H.qx = '';
    if (at >= Q.steps.length) {
      H.m[id] = Date.now(); save();
      hQueue(function () { if (id === 'blitz') hBlitzShow(); else hPlayShow(); if (top().t === 'hunt') render(false); });
      return;
    }
    save();
    hQueue(function () {
      hToast(Q.n + ' quest · step ' + at + ' of ' + Q.steps.length + ' ✓', 'On to step ' + (at + 1), ['Next: ' + Q.steps[at].clue], 1);
      if (top().t === 'hunt') render(false);
    });
  }
  var HQT = { k: '', n: 0, t: 0 };
  function hqTap(a, el) {   // 3 taps in a row on the right thing: each one glows, the third does the step
    var key = a[0] + ':' + hqAt(a[0]), now = Date.now();
    if (HQT.k !== key || now - HQT.t > 4000) { HQT.k = key; HQT.n = 0; }
    HQT.n++; HQT.t = now;
    el.classList.remove('hxq-p1', 'hxq-p2', 'hxq-p3'); void el.offsetWidth;
    if (HQT.n >= 3) { HQT.n = 0; HQT.k = ''; el.classList.add('hxq-p3'); setTimeout(function () { el.classList.remove('hxq-p3'); }, 1000); hBuzz([20, 30, 60]); hqDone(a[0]); }
    else { el.classList.add(HQT.n === 1 ? 'hxq-p1' : 'hxq-p2'); hBuzz(15); }
  }
  function hqCardNo(c) {   // which card of its lecture this is, counting from 1
    var lid = c.id.split(':')[0], all = view.querySelectorAll('.chunk[id^="' + lid + ':"]');
    return Array.prototype.indexOf.call(all, c) + 1;
  }
  function hqHitBadge(el, b, e) {   // did the tap land on the numbered badge b of this OSPE picture?
    var ts = el.querySelectorAll('svg.oar text'), i, r, cx, cy, rad;
    if (!e || !e.clientX && !e.clientY) return false;
    for (i = 0; i < ts.length; i++) if (ts[i].textContent.trim() === b) {
      r = ts[i].getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; rad = Math.max(24, r.height * 1.7);
      if (Math.sqrt(Math.pow(e.clientX - cx, 2) + Math.pow(e.clientY - cy, 2)) <= rad) return true;
    }
    return false;
  }
  function hqClick(t, e) {
    var el, c, a, lid, n;
    if ((el = t.closest('[data-hqopen]'))) { hqOpen(el.getAttribute('data-hqopen')); return true; }
    if ((el = t.closest('[data-hqk]'))) { a = hqNow(el.getAttribute('data-hqk') === 'play' ? 'key' : 'bolt'); if (a) { hqTap(a, el); return true; } return false; }
    if ((el = t.closest('.dz')) && (c = el.closest('.chunk')) && c.id && c.id.indexOf(':') > 0) {
      lid = c.id.split(':')[0]; n = hqCardNo(c);
      a = hqNow('pic', function (s) { return s.lec === lid && s.card === n; });
      if (a) { hqTap(a, el); return true; }
      a = hqNow('badge', function (s) { return s.lec === lid && s.card === n; });
      if (a && hqHitBadge(el, a[1].b, e)) { hqTap(a, el); return true; }
    }
    return false;
  }
  function hqQb(r, ok) {   // a Q bank answer: right answers in a row, in the right subject, side and level
    var a = hqNow('qb', function (s) { return (r.m || 'ebe') === s.m && String(r.sid).split('/')[0] === s.sub && +r.lv === s.lv; }), H, ctx;
    if (!a) return;
    H = hunt(); ctx = a[0] + ':' + r.sid + ':' + r.lv;
    if (H.qx !== ctx) { H.qx = ctx; H.qr = 0; }
    if (!ok) { H.qr = 0; return; }   // qbGo saves after this
    H.qr = (H.qr || 0) + 1;
    if (H.qr >= a[1].run) hqDone(a[0]);
  }
  function hqSpeed(n) { var a = hqNow('speed'); if (a && n >= a[1].n) hqDone(a[0]); }
  function hqOpen(id) {   // the Play page, as PLAY or as BLITZ (they open apart; to change, come back and pick the other)
    if (!hunt().m[id]) return;
    save();
    location.href = 'play/index.html' + (id === 'blitz' ? '#blitz' : '');
  }
  function hqCards() {   // the Secrets page: the two quests
    var H = hunt(), h = '<h2 class="hx-h">Quests <span>two big ones</span></h2><div class="hx-qs">';
    ['play', 'blitz'].forEach(function (id) {
      var Q = HQ[id], at = hqAt(id), on = !!H.m[id], wait = !!(Q.after && !H.m[Q.after]), s = Q.steps[at];
      h += '<div class="hx-q q-' + id + (on ? ' on' : wait ? ' wait' : '') + '"><span class="hx-qi"' + (id === 'blitz' ? ' data-hqk="blitz"' : '') + '>' + HI[id === 'play' ? 'gp' : 'bolt'] + '</span>' +
        '<span class="mono eyebrow">' + (id === 'play' ? 'Hard ★★★' : 'Legendary ✦') + ' · ' + (on ? 'unlocked' : 'quest') + '</span><b class="hx-qn">' + Q.n + '</b><p>' + Q.d + '</p>';
      if (on) h += '<button type="button" class="hx-qgo" data-hqopen="' + id + '">Open ' + Q.n + ' →</button>';
      else if (wait) h += '<p class="hx-qw">' + HI.lock + '<span>Finish the PLAY quest first.</span></p>';
      else h += '<div class="hx-qdots">' + Q.steps.map(function (x, i) { return '<i class="' + (i < at ? 'ok' : i === at ? 'now' : '') + '"></i>'; }).join('') + '<span>Step ' + (at + 1) + ' of ' + Q.steps.length + '</span></div>' +
        '<p class="hx-qc"><em>Clue</em>' + esc(s.clue) + (s.k === 'speed' && !H.m.speed ? ' First you need the Speed Round: it is a Medium secret.' : '') + '</p>';
      h += '</div>';
    });
    return h + '</div>';
  }
  function hqChips() {   // the home screen: PLAY and BLITZ, once open
    var H = store.hunt && store.hunt.m;
    if (!HON || !H) return '';
    return (H.play ? '<button type="button" class="hx-chip hx-pc q-play" data-hqopen="play"><span class="i">' + HI.gp + '</span>PLAY</button>' : '') +
      (H.blitz ? '<button type="button" class="hx-chip hx-pc q-blitz" data-hqopen="blitz"><span class="i">' + HI.bolt + '</span>BLITZ</button>' : '');
  }

  /* the two openings: PLAY drops in letter by letter over a neon grid; BLITZ strikes out of a storm */
  function hqShowBtns(o, id) {
    var el = o.el;
    function go() { o.close(); setTimeout(function () { hqOpen(id); }, 620); }
    el.querySelector('.hxp-go').addEventListener('click', go);
    el.querySelector('.hxp-no').addEventListener('click', function () { o.close(); });
    o.key = function (e) { if (e.key === 'Enter') { go(); return true; } return false; };
  }
  function hPlayShow() {
    var html = '<div class="hxp-sun" aria-hidden="true"></div><div class="hxp-floor" aria-hidden="true"></div>' +
      '<div class="hxp-wrap"><span class="hxp-k">✦ Quest complete ✦</span>' +
      '<div class="hxp-logo" role="img" aria-label="PLAY">' + 'PLAY'.split('').map(function (ch, i) { return '<span style="--i:' + i + '">' + ch + '</span>'; }).join('') + '</div>' +
      '<span class="hxp-tag">New mode unlocked</span>' +
      '<p class="hxp-sub">' + HQ.play.d + '</p>' +
      '<div class="hxp-acts"><button type="button" class="hxp-go">▶ Open PLAY</button><button type="button" class="hxp-no">Later</button></div>' +
      '<span class="hxp-note">It stays open for good: on the home screen and in Secrets.</span></div>';
    var o = nyShow('hxp', 'PLAY unlocked', html, false), el = o.el, L = el.querySelectorAll('.hxp-logo span'), i;
    hqShowBtns(o, 'play');
    if (o.calm) { for (i = 0; i < L.length; i++) L[i].classList.add('in'); el.classList.add('lit', 'show'); return; }
    Array.prototype.forEach.call(L, function (s, i) {
      o.at(650 + i * 320, function () {
        s.classList.add('in');
        o.at(230, function () {
          el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
          var r = s.getBoundingClientRect(); o.conf.burst(r.left + r.width / 2, r.top + r.height * 0.85, 22, -Math.PI / 2, 1.2, o.conf.H() / 46);
          hBuzz(22);
        });
      });
    });
    o.at(650 + L.length * 320 + 380, function () {
      el.classList.add('lit');
      var r = el.querySelector('.hxp-logo').getBoundingClientRect();
      o.conf.burst(r.left + r.width / 2, r.top + r.height / 2, 130, -Math.PI / 2, 2, o.conf.H() / 26);
    });
    o.at(650 + L.length * 320 + 1000, function () { el.classList.add('show'); });
  }
  function hBlitzShow() {
    var bolt = '<svg class="hxz-bolt" viewBox="0 0 120 240" aria-hidden="true"><path pathLength="1" d="M74 0 58 58 80 63 44 128 68 133 38 240M58 58 30 84M44 128 20 150M68 133 92 160"/></svg>';
    var html = '<div class="hxz-dark" aria-hidden="true"></div><div class="hxz-rain" aria-hidden="true"></div>' + bolt + bolt.replace('hxz-bolt', 'hxz-bolt b2') + '<div class="hxz-flash" aria-hidden="true"></div>' +
      '<div class="hxp-wrap hxz-wrap"><span class="hxp-k hxz-k">✦ Legendary quest complete ✦</span><div class="hxz-logo" data-t="BLITZ">BLITZ</div><span class="hxp-tag hxz-tag">New mode unlocked</span>' +
      '<p class="hxp-sub">' + HQ.blitz.d + '</p>' +
      '<div class="hxp-acts"><button type="button" class="hxp-go hxz-go">⚡ Open BLITZ</button><button type="button" class="hxp-no">Later</button></div>' +
      '<span class="hxp-note">It stays open for good: on the home screen and in Secrets.</span></div>';
    var o = nyShow('hxz', 'BLITZ unlocked', html, false), el = o.el;
    function flash() { el.classList.remove('fl'); void el.offsetWidth; el.classList.add('fl'); }
    hqShowBtns(o, 'blitz');
    if (o.calm) { el.classList.add('lit', 'show'); return; }
    o.at(800, function () { el.classList.add('s1'); flash(); });
    o.at(1900, function () {
      el.classList.add('s2'); flash(); hBuzz([40, 30, 90]);
      o.at(140, function () {
        el.classList.add('lit'); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
        var r = el.querySelector('.hxz-logo').getBoundingClientRect();
        o.conf.burst(r.left + r.width / 2, r.top + r.height / 2, 140, -Math.PI / 2, 2.2, o.conf.H() / 24);
      });
    });
    o.at(2700, function () { el.classList.add('show'); });
    o.at(5200, flash);
  }

  /* 12 of 12: every secret found. Twelve gold stars (one a secret) fly out and orbit each other in two rings that turn
     opposite ways and swap places, spiral into one core that bursts, a star medal comes out, then everything turns prismatic
     and a gold COMPLETED stamp lands. After it the Secrets page and the home chip stay rainbow. Tap Completed to watch again. */
  function hDone() { var H = store.hunt; return !!(H && H.f) && HUNT.every(function (s) { return s.ev || H.f[s.id]; }); }
  function hAllShow() {
    var n = HUNT.filter(function (s) { return !s.ev; }).length, r1 = '', r2 = '', i, j, pts = [];
    var ST = '<svg viewBox="0 0 40 40"><path d="M20 2.5l4.6 11.2 12 .9-9.2 7.8 2.9 11.8L20 27.8 9.7 34.2l2.9-11.8-9.2-7.8 12-.9z" fill="url(#hxag)" stroke="#fff6cc" stroke-width="1.3" stroke-linejoin="round"/><path d="M16.5 12.5l2.6-6 1 6.4z" fill="#fff" opacity=".7"/></svg>';
    for (i = 0; i < n; i++) {
      var arm = '<i class="hxa-arm" style="--a:' + ((i % 6) * 60 + (i < 6 ? 0 : 30)) + 'deg;--k:' + i + '"><b class="hxa-st">' + ST + '</b></i>';
      if (i < 6) r1 += arm; else r2 += arm;
    }
    for (j = 0; j < 24; j++) { var a = (j * 15 - 90) * Math.PI / 180, r = j % 2 ? 40 : 50; pts.push((50 + r * Math.cos(a)).toFixed(2) + '% ' + (50 + r * Math.sin(a)).toFixed(2) + '%'); }
    var html = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="hxag" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff7c9"/><stop offset=".45" stop-color="#ffd24a"/><stop offset="1" stop-color="#e58a0c"/></linearGradient></defs></svg>' +
      '<div class="hxa-tint" aria-hidden="true"></div><div class="hxa-sweep" aria-hidden="true"></div><div class="hxa-flash" aria-hidden="true"></div>' +
      '<div class="hxp-wrap hxa-wrap"><span class="hxp-k hxa-k">✦ ' + n + ' of ' + n + ' secrets ✦</span>' +
      '<div class="hxa-stage"><div class="hxa-rays" aria-hidden="true"></div>' +
        '<div class="hxa-sys" aria-hidden="true"><div class="hxa-ring r1">' + r1 + '</div><div class="hxa-ring r2">' + r2 + '</div></div>' +
        '<div class="hxa-core" aria-hidden="true"></div><div class="hxa-wave" aria-hidden="true"></div>' +
        '<div class="hxa-medal" role="img" aria-label="' + n + ' of ' + n + ' secrets found"><div class="hxa-ms" style="clip-path:polygon(' + pts.join(',') + ')"><i class="hxa-mp"></i><i class="hxa-mg"></i></div>' +
          '<div class="hxa-mi"><span class="hxa-mk">' + HI.key + '</span><b>' + n + '/' + n + '</b></div></div></div>' +
      '<h2 class="hxa-t">Every secret found</h2><span class="hx-cpl hxa-cpl">Completed</span>' +
      '<p class="hxp-sub">You found all ' + n + ' secrets in Level X. Nothing here is hidden from you now, and the Master key is yours: Peek never runs out.</p>' +
      '<div class="hxp-acts"><button type="button" class="hxp-go hxa-go">See my secrets</button><button type="button" class="hxp-no">Close</button></div></div>';
    var o = nyShow('hxa', 'Every secret found', html, false), el = o.el;
    function see() {   // "See my secrets": the show closes, then the Secrets page (the app's own go(), not this one)
      o.close();
      setTimeout(function () { if (top().t === 'hunt') return; if (top().t === 'hmode' && stack.length > 1 && stack[stack.length - 2].t === 'hunt') back(); else { top().y = window.scrollY; go({ t: 'hunt' }); } }, 600);
    }
    el.querySelector('.hxa-go').addEventListener('click', see);
    el.querySelector('.hxp-no').addEventListener('click', function () { o.close(); });
    o.key = function (e) { if (e.key === 'Enter') { see(); return true; } return false; };
    if (o.calm) { el.classList.add('lit', 'pri', 'show'); return; }
    function mid() { var r = el.querySelector('.hxa-stage').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
    o.at(400, function () { el.classList.add('s1'); hBuzz(15); });
    o.at(1750, function () { el.classList.add('s2'); });
    o.at(2950, function () { el.classList.add('s3'); });
    o.at(3800, function () {
      el.classList.add('lit'); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
      var c = mid(); o.conf.burst(c[0], c[1], 190, -Math.PI / 2, 6.28, o.conf.H() / 24); hBuzz([50, 40, 120]);
    });
    o.at(4750, function () {
      el.classList.add('pri');
      var W = o.conf.W(), Hh = o.conf.H();
      o.conf.burst(0, Hh, 90, -Math.PI / 3, 0.8, Hh / 21); o.conf.burst(W, Hh, 90, -2 * Math.PI / 3, 0.8, Hh / 21);
    });
    o.at(5550, function () {
      el.classList.add('show');
      o.at(260, function () { var r = el.querySelector('.hxa-cpl').getBoundingClientRect(); o.conf.burst(r.left + r.width / 2, r.top + r.height / 2, 60, -Math.PI / 2, 3, o.conf.H() / 40); hBuzz(30); });
    });
    o.at(8200, function () { var c = mid(); o.conf.burst(c[0], c[1] - 40, 70, -Math.PI / 2, 2.4, o.conf.H() / 30); });
  }

  function greeting() { var hr = new Date().getHours(); return hr < 5 ? 'Up late' : hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening'; }
  function heroCont(last) {   // the Study home: pick up the last lecture, or (the first time) the first one, with how far it got
    var first = null;
    if (!last) CAT.some(function (s) { return s.lectures.length && (first = { s: s, l: s.lectures[0] }); });
    var it = last || first;
    if (!it) return '';
    var dl = Math.min(doneIn(it.l.id), it.l.cards), p = pct(dl, it.l.cards);
    return '<section class="hero" style="--sc:var(--s-' + it.s.id + ')"><span class="tag">' + (last ? '✦ Pick up where you left off' : '✦ Start here') + '</span>' +
      '<h2>' + esc(it.l.title) + '</h2><p>' + esc(it.s.name) + (last ? ' · ' + dl + ' of ' + it.l.cards + ' cards done' : ' · about ' + it.l.minutes + ' min · ' + it.l.cards + ' cards') + '</p>' +
      (last ? '<span class="hmeter" role="progressbar" aria-label="Cards done in this lecture" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p + '"><i style="width:' + p + '%"></i></span>' : '') +
      '<button class="hbtn" type="button" data-lec="' + esc(it.l.id) + '">' + (last ? 'Continue studying' : 'Start the first lecture') + ' <span aria-hidden="true">→</span></button></section>';
  }
  function homeNums() {   // the Study home: how far you are, in one strip
    var d = 0, c = 0, subs = 0, st = RWON ? RW.streak(store.rw, Date.now()) || 0 : -1;
    CAT.forEach(function (s) { if (!s.lectures.length) return; subs++; var ss = subjStats(s); d += ss.done; c += ss.cards; });
    var p = pct(d, c);
    return '<div class="nums' + (st >= 0 ? ' four' : '') + '"><div class="ring" style="--p:' + p + '"><b>' + p + '%</b><small>Study progress</small></div>' +
      '<div><b>' + lecsDone() + '</b><small>Lectures finished</small></div><div><b>' + d.toLocaleString() + '</b><small>Cards ticked</small></div>' +
      (st >= 0 ? '<div><b>' + st + ' <span aria-hidden="true">🔥</span></b><small>Day streak</small></div>' : '') + '</div>';
  }
  function toolsHtml() {   // the Study home: everything else, as cards
    var t = [['data-remind="1"', '📅', 'Exams &amp; reminders', 'Your exam dates and reminder times']];
    if (APPV) t.push(['data-updates="1"', '✧', 'What’s new · ' + vNameH(UPD[0]), window.BUILT ? 'Content updated ' + esc(when(new Date(window.BUILT))) : 'Release notes and updates']);
    t.push(['data-suggest="1"', '💡', 'Suggest something', 'An idea for the app? Send it']);
    if (RWON) t.push(['data-profile="1"', '🔗', 'Link your devices', 'Share your progress with your other phone or computer']);
    if (ME) t.push(['data-creator="1"', '✉️', 'Messages &amp; ringtone', 'Creator · only you see this']);
    return '<div class="sechead"><h2>Study tools</h2></div><div class="tools">' + t.map(function (x) {
      return '<button class="tool" type="button" ' + x[0] + '><span class="ti" aria-hidden="true">' + x[1] + '</span><b>' + x[2] + '</b><small>' + x[3] + '</small></button>';
    }).join('') + '</div>';
  }

  /* ---------- updates: "What's new" once per version, and the Updates page (log + check now) ---------- */
  var UPD = window.UPDATES || [], APPV = UPD.length ? UPD[0].version : '';
  function vName(u) { return u ? 'v' + u.version + (u.name ? ' ' + u.name : '') : ''; }   // a big update's name goes beside its number: v2.26 Aurora
  var VMK = 0, CYB = {   // the cyber letters for an update whose name is drawn as a wordmark ("style": "cyber" in updates.json), 10 × 14 each
    N: 'M0 14V2L2 0H3.4L7.6 8.6V0H10V12L8 14H6.6L2.4 5.4V14Z', E: 'M0 2L2 0H10V2.4H2.4V5.8H8V8.2H2.4V11.6H10V14H0Z',
    X: 'M0 0H2.8L5 4.6L7.2 0H10L6.4 7L10 14H7.2L5 9.4L2.8 14H0L3.6 7Z', U: 'M0 0H2.4V11.6H7.6V0H10V12L8 14H0Z',
    S: 'M10 0V2.4H2.4V5.8H8L10 7.8V12L8 14H0V11.6H7.6V8.2H2L0 6.2V2L2 0Z',
    T: 'M0 0H10V2.4H6.2V14H3.8V2.4H0Z', I: 'M1.5 0H8.5V2.4H6.2V11.6H8.5V14H1.5V11.6H3.8V2.4H1.5Z', C: 'M2 0H10V2.4H2.4V11.6H10V14H2L0 12V2Z',
    V: 'M0 0H2.4L5 10.4L7.6 0H10L6.4 14H3.6Z', G: 'M2 0H10V2.4H2.4V11.6H7.6V8.2H5V5.8H10V12L8 14H2L0 12V2Z',   // v3.3 Investigations
    A: 'M0 14V2L2 0H8L10 2V14H7.6V8.2H2.4V14ZM2.4 2.4V5.8H7.6V2.4Z', O: 'M2 0H8L10 2V12L8 14H2L0 12V2ZM2.4 2.4V11.6H7.6V2.4Z'   // their holes wind the other way
  };
  function noirMark(name) {   // v3.3 Investigations: white letters on a black card, and a magnifying glass that slides over the word, enlarging it
    var L = String(name || '').toUpperCase().split('');
    if (!L.length || !L.every(function (c) { return CYB[c]; })) return '<span class="vn-noir vn-txt">' + esc(name) + '</span>';
    var id = 'vmk' + (++VMK), w = L.length * 13.2 - 3.2, S = 1.5, cy = 7, r = 7.2, W = w + 10, H = 24, f = function (n) { return (+n).toFixed(1); };
    var ST = ';stroke-dasharray:none;animation:none;opacity:1';   // the opening's own rules for svg paths must not touch it
    var P = function (st) { return L.map(function (c, i) { return '<path transform="translate(' + f(i * 13.2) + ' 0)" d="' + CYB[c] + '" style="' + st + ST + '"/>'; }).join(''); };
    var x0 = 4, x1 = w - 4, still = w * 0.4, calm = nyCalm();
    var KT = ' keyTimes="0;.42;.5;.92;1" calcMode="spline" keySplines=".45 0 .55 1;0 0 1 1;.45 0 .55 1;0 0 1 1" dur="9s" repeatCount="indefinite"';
    function move(k, y) {   // a translate that follows the glass: k times its x (1 for the glass, 1 - S for the enlarged copy)
      if (calm) return ' transform="translate(' + f(k * still) + ' ' + y + ')">';
      return '><animateTransform attributeName="transform" type="translate" values="' + [x0, x1, x1, x0, x0].map(function (x) { return f(k * x) + ' ' + y; }).join(';') + '"' + KT + '/>';
    }
    var lens = '<circle cx="' + (calm ? f(still) : x0) + '" cy="' + cy + '" r="' + r + '">' + (calm ? '' : '<animate attributeName="cx" values="' + [x0, x1, x1, x0, x0].map(f).join(';') + '"' + KT + '/>') + '</circle>';
    var pl = function (k) { return 'style="' + k + ST + '"'; };
    return '<svg class="vn-noir" viewBox="-5 -5 ' + f(W) + ' ' + H + '" role="img" aria-label="' + esc(name) + '" style="width:' + (W / H * 1.3).toFixed(2) + 'em">' +
      '<defs><linearGradient id="' + id + 'g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#e4e4e4"/><stop offset="1" stop-color="#a8a8a8"/></linearGradient>' +
      '<radialGradient id="' + id + 'p" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#242424"/><stop offset="1" stop-color="#050505"/></radialGradient>' +
      '<radialGradient id="' + id + 'l" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#ffffff" stop-opacity=".22"/><stop offset=".6" stop-color="#ffffff" stop-opacity=".05"/><stop offset="1" stop-color="#ffffff" stop-opacity=".12"/></radialGradient>' +
      '<clipPath id="' + id + 'c">' + lens + '</clipPath></defs>' +
      '<rect x="-3.5" y="-3.2" width="' + f(w + 7) + '" height="20.4" rx="2.6" ' + pl('fill:url(#' + id + 'p);stroke:#f4f4f4;stroke-width:.6') + '/>' +
      '<rect x="-2.3" y="-2" width="' + f(w + 4.6) + '" height="18" rx="1.8" ' + pl('fill:none;stroke:#ffffff;stroke-width:.3;stroke-opacity:.28') + '/>' +
      '<g>' + P('fill:url(#' + id + 'g);stroke:#000;stroke-width:.6;paint-order:stroke;stroke-linejoin:round') + '</g>' +
      '<g clip-path="url(#' + id + 'c)"><g transform="translate(0 ' + f((1 - S) * cy) + ')"><g' + move(1 - S, 0) + '<g transform="scale(' + S + ')">' +
        '<rect x="-6" y="-4" width="' + f(w + 12) + '" height="22" ' + pl('fill:#0b0b0b;stroke:none') + '/>' + P('fill:#ffffff;stroke:#000;stroke-width:.5;paint-order:stroke;stroke-linejoin:round') + '</g></g></g></g>' +
      '<g' + move(1, 0) +
        '<circle cx="0" cy="' + cy + '" r="' + r + '" ' + pl('fill:url(#' + id + 'l);stroke:none') + '/>' +
        '<path d="M-4.6 3.5A5.8 5.8 0 0 1 .4 1.2" ' + pl('fill:none;stroke:#ffffff;stroke-width:.75;stroke-linecap:round;stroke-opacity:.85') + '/>' +
        '<circle cx="0" cy="' + cy + '" r="' + (r + 0.75) + '" ' + pl('fill:none;stroke:#000;stroke-width:.5;stroke-opacity:.8') + '/>' +
        '<circle cx="0" cy="' + cy + '" r="' + r + '" ' + pl('fill:none;stroke:#efefef;stroke-width:1.3') + '/>' +
        '<path d="M5.4 12.4L6.9 13.9" ' + pl('fill:none;stroke:#d6d6d6;stroke-width:2.5;stroke-linecap:butt') + '/>' +
        '<path d="M6.9 13.9L10.5 17.5" ' + pl('fill:none;stroke:#141414;stroke-width:2.9;stroke-linecap:round') + '/>' +
        '<path d="M6.7 14.3L10.2 17.8" ' + pl('fill:none;stroke:#9a9a9a;stroke-width:.45;stroke-linecap:round') + '/>' +
      '</g></svg>';
  }
  function cyberMark(name) {   // v3.1 Nexus: the name as glowing cyan-to-violet cyber letters, with a light sweeping across
    var L = String(name || '').toUpperCase().split('');
    if (!L.length || !L.every(function (c) { return CYB[c]; })) return '<span class="vn-cyber vn-txt">' + esc(name) + '</span>';
    var id = 'vmk' + (++VMK), w = L.length * 13.2 - 3.2, W = w + 3, P = function (st) { return L.map(function (c, i) { return '<path transform="translate(' + (i * 13.2).toFixed(1) + ' 0)" d="' + CYB[c] + '"' + (st ? ' style="' + st + '"' : '') + '/>'; }).join(''); };   // inline styles: the opening's own path rules can't blank them
    return '<svg class="vn-cyber" viewBox="-1.5 -1.5 ' + W.toFixed(1) + ' 17" role="img" aria-label="' + esc(name) + '" style="width:' + (W / 17 * 1.08).toFixed(2) + 'em">' +
      '<defs><linearGradient id="' + id + 'g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5df2ff"/><stop offset=".5" stop-color="#6f9dff"/><stop offset="1" stop-color="#c77dff"/></linearGradient>' +
      '<linearGradient id="' + id + 'h" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<clipPath id="' + id + 'c">' + P('') + '</clipPath></defs>' +
      '<g>' + P('fill:url(#' + id + 'g);stroke:#06101f;stroke-width:.8;paint-order:stroke;stroke-linejoin:round;stroke-dasharray:none;animation:none;opacity:1') + '</g>' +
      '<g clip-path="url(#' + id + 'c)"><rect x="0" y="0" width="' + w.toFixed(1) + '" height="1.2" style="fill:#fff;opacity:.4"/><rect x="0" y="9.3" width="' + w.toFixed(1) + '" height=".45" style="fill:#06101f;opacity:.55"/>' +
      '<rect class="vn-shine" x="-16" y="-2" width="9" height="19" style="fill:url(#' + id + 'h)"/></g></svg>';
  }
  function vNameH(u) { return u ? esc('v' + u.version) + (u.name ? ' ' + (u.style === 'cyber' ? cyberMark(u.name) : u.style === 'noir' ? noirMark(u.name) : esc(u.name)) : '') : ''; }   // vName as HTML, with the wordmark
  function when(d) { return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ', ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }); }
  function notes(u) {   // the creator also sees their own notes (u.mine), never shown to anyone else
    var mine = ME ? mineNotes(u) : [];
    var mg = '<svg class="wn-mg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.3" fill="none" stroke="currentColor" stroke-width="2.3"/>' +   // a magnifying glass, drawn (no emoji needed)
      '<path d="M6.9 8.2a3.7 3.7 0 0 1 2.7-2.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" opacity=".55"/><path d="M14.7 14.7l5.7 5.7" fill="none" stroke="currentColor" stroke-width="3.1" stroke-linecap="round"/></svg>';
    return (u.tag ? '<p class="wn-tag">' + mg + '<span>' + esc(u.tag) + '</span></p>' : '') +   // a version's own line (v3.3: "Not everything is meant to be found.")
      '<ul>' + u.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') +
      mine.map(function (n) { return '<li class="mine"><span class="mono">Only you</span> ' + esc(n) + '</li>'; }).join('') + '</ul>';
  }
  function sheet(eyebrow, title, body, buttons) {   // a card that slides up over the app; buttons: [[label, attribute]]
    var el = document.createElement('div');
    el.className = 'sheet-wrap';
    el.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sh-t"><span class="mono eyebrow">' + esc(eyebrow) + '</span>' +
      '<h2 id="sh-t">' + (title && title.h ? title.h : esc(title)) + '</h2>' + body + (buttons || [['Got it', 'data-wnok']]).map(function (b, i) {
        return '<button class="btn big' + (i ? ' ghost' : '') + '" type="button" ' + b[1] + '="1">' + esc(b[0]) + '</button>';
      }).join('') + '</div>';
    document.body.appendChild(el);
    pxAssemble(el.querySelector('.sheet'));
    el.addEventListener('click', function (e) {
      e.stopPropagation();
      var t = e.target.closest ? e.target : null;
      if (t && t.closest('[data-uinstall]') && window.SSApp) { closeSheet(); window.SSApp.install(); return; }
      if (e.target === el || (t && t.closest('[data-wnok]'))) { closeSheet(); setTimeout(nextSheet, 350); }
    });
    try { el.querySelector('.sheet .btn').focus({ preventScroll: true }); } catch (e) {}
  }
  var sheets = [];   // cards waiting for the one on screen to close
  function nextSheet() { if (!document.querySelector('.sheet-wrap') && sheets.length) sheets.shift()(); }
  function queueSheet(show) { sheets.push(show); nextSheet(); }
  /* Notes added to the current version later (a public change pushed under the same version name) show on their own,
     once: only the notes you haven't seen, never the whole update again (the creator's wish). Seen notes are kept as
     short hashes of their text, for the current version only. */
  function noteHash(s) { var h = 5381, i; s = String(s); for (i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function markNotesSeen() { store.seenNotes = (UPD[0] && UPD[0].notes || []).map(noteHash); }
  function newNotes() {
    if (!UPD[0] || store.seenVer !== APPV) return [];
    if (!store.seenNotes) {   // saw this version before notes were tracked: v2.20's first two notes are the ones that never changed
      store.seenNotes = (APPV === '2.20' ? UPD[0].notes.slice(0, 2) : UPD[0].notes).map(noteHash); save();
    }
    return UPD[0].notes.filter(function (n) { return store.seenNotes.indexOf(noteHash(n)) < 0; });
  }
  function whatsNew() {   // after an update, its notes show once; the Updates page keeps them all
    if (!APPV || DEMO || (PWA && IOS && !HOMED)) return;   // in Safari the iPhone version only shows how to add it (pwGuide); the web demo's visitors never had an older version: no release notes eating their minutes
    if (store.seenVer === APPV) {   // the same version, with notes added since you last looked: just those
      var fresh = newNotes();
      if (!fresh.length) return;
      markNotesSeen(); save();
      queueSheet(function () {
        sheet('Updated', { h: 'New in ' + vNameH(UPD[0]) }, '<ul>' + fresh.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' +
          (giftWaiting() ? giftLine('rwgiftnote') : '') + '<p class="xhint">You can read every note any time: Study home → Updates.</p>');
      });
      return;
    }
    var from = store.seenVer, at = -1;   // everything since the version you last saw (v2.6 → v2.7 … the latest), in one log
    for (var i = 0; i < UPD.length; i++) if (UPD[i].version === from) at = i;
    var missed = at > 0 ? UPD.slice(0, at) : [UPD[0]];   // a first visit (or a version not in the log): just the latest
    store.seenVer = APPV; markNotesSeen(); save();
    queueSheet(function () {
      var body = missed.length === 1 ? notes(missed[0]) : missed.map(function (u) { return '<h3 class="wn-v mono">' + vNameH(u) + '</h3>' + notes(u); }).join('');
      sheet(missed.length === 1 ? 'Updated' : 'Updated · ' + missed.length + ' updates in one', missed.length === 1 ? { h: 'What’s new in ' + vNameH(UPD[0]) } : 'What\'s new since v' + from,
        body + (RW_TOPUP ? '<p class="rwgiftnote">✦ <b>Star Orbs went up.</b> What you had already finished now pays the new amounts: <b>✦ +' + RW_TOPUP.coins + '</b> added.</p>' : '') +
        (giftWaiting() ? giftLine('rwgiftnote') : '') + '<p class="xhint">You can read this again any time: Study home → Updates.</p>');
    });
  }
  function closeSheet() { var s = document.querySelector('.sheet-wrap'); if (s) s.parentNode.removeChild(s); }
  function lastSheet() { var a = document.querySelectorAll('.sheet-wrap'); return a[a.length - 1] || null; }   // the sheet just opened (another may be under it)

  /* ---------- messages to everyone: messages.json beside the updates, each message shown once ---------- */
  /* where updates, messages and the ringtone live (GitHub Pages). It was ss-study until build 31; that address stays up and
     gets the same files, for phones with an older app (tools/make_update.py). MainActivity.UPDATE_URL must match SITE. */
  var REPO_NAME = 'level-x', REPO = 'Kewlsky/' + REPO_NAME, OLD_REPO = 'Kewlsky/ss-study', SITE = 'https://kewlsky.github.io/' + REPO_NAME + '/';
  var MSG_URL = SITE + 'messages.json';
  var NATIVE_MSGS = !!(window.SSApp && window.SSApp.nativeMessages);   // the app (v2.4+) shows them as phone notifications itself
  function checkMessages() {
    if (ONLY_EXAM || WRITTEN || !window.fetch || NATIVE_MSGS || DEMO) return;   // the web demo: no backlog of messages meant for the app's users
    fetch(MSG_URL + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : []; }).then(function (list) {
      if (PWA && !store.msgSeen) { store.msgSeen = (list || []).map(function (m) { return m && m.id; }).filter(Boolean); save(); return; }   // a new iPhone starts with no backlog
      var seen = store.msgSeen || (store.msgSeen = []), fresh = [];
      (list || []).forEach(function (m) {
        if (!m || !m.id || seen.indexOf(m.id) >= 0 || (m.until && daysTo(m.until) != null && daysTo(m.until) < 0)) return;
        seen.push(m.id); fresh.push(m);
      });
      if (fresh.length) save();
      if (fresh.length === 1) queueSheet(function () {
        var m = fresh[0];
        sheet('Message' + (m.date ? ' · ' + m.date : ''), m.title || MOD.app, '<p class="msg" dir="auto">' + esc(m.text || '').replace(/\n/g, '<br>') + '</p>');
      });
      else if (fresh.length) queueSheet(function () {   // several at once (a first visit, or a long time away): one card, newest first, not a chain of them
        var top = fresh.slice(-5).reverse(), more = fresh.length - top.length;
        sheet('Messages · ' + fresh.length + ' new', 'While you were away', '<div class="msgs">' + top.map(function (m) {
          return '<article class="msgi"><span class="mono">' + esc(m.date || '') + '</span><b>' + esc(m.title || MOD.app) + '</b><p class="msg" dir="auto">' + esc(m.text || '').replace(/\n/g, '<br>') + '</p></article>';
        }).join('') + '</div>' + (more ? '<p class="xhint">And ' + more + ' older message' + (more === 1 ? '' : 's') + '.</p>' : ''));
      });
      // the app (v2.3+) also checks while closed and rings; tell it which ones were already shown here
      if (window.SSApp && window.SSApp.seenMessages) window.SSApp.seenMessages(JSON.stringify(seen));
    }).catch(function () {});
  }
  setInterval(function () { if (!document.hidden) checkMessages(); }, 60000);   // the website and older apps: every minute while open
  var awayAt = 0;   // coming back to the app after a while: look for messages and updates without restarting
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { awayAt = Date.now(); return; }
    checkIn();   // at most once a day; also counts a phone that only ever resumes the app instead of restarting it
    if (!awayAt || Date.now() - awayAt < 10 * 60000) return;
    awayAt = 0;
    checkMessages(); keyNag(); pwCheck();
    if (window.SSApp && window.SSApp.check) window.SSApp.check();
  });
  /* ---------- the iPhone version (PWA): how to add it to the Home Screen, saving it for no internet, and its updates.
     The icon's copy keeps its own progress, apart from Safari's (an iOS rule), so the guide comes before anything else. */
  var pwReg = null, pwAsked = false, pwTries = 0;
  function pwReady() { return !!(navigator.serviceWorker && navigator.serviceWorker.controller); }
  function pwState(html) { var s = $('ustate'); if (s) s.innerHTML = '<p>' + html + '</p>'; }
  function pwNote(text, end) {   // a small line above the bottom bar while the app is being saved
    var n = $('pw-note');
    if (!n) { n = document.createElement('div'); n.id = 'pw-note'; n.className = 'pw-note'; n.setAttribute('role', 'status'); document.body.appendChild(n); }
    n.textContent = text; n.classList.toggle('ok', end === 'ok');
    clearTimeout(n._t); if (end) n._t = setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); }, end === 'ok' ? 3500 : 7000);
  }
  var PW_SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.5M8 7l4-3.8L16 7"/><path d="M8.5 10.5H7a2 2 0 0 0-2 2V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6.5a2 2 0 0 0-2-2h-1.5"/></svg>';
  function pwSheet() {
    sheet('iPhone and iPad', 'Add ' + MOD.app + ' to your Home Screen', '<ol class="pw-steps"><li><span>Tap <b>Share</b> ' + PW_SHARE + ' in Safari. On newer iPhones, tap <b>•••</b> first.</span></li>' +
      '<li><span>Tap <b>Add to Home Screen</b>, then <b>Add</b>.</span></li><li><span>Open it from its new icon and wait for <b>Saved</b> (about 18 MB, once).</span></li></ol>' +
      '<p class="pw-why">Then it opens full screen and works with no internet. <b>Do this before you study:</b> the icon keeps its own progress, separate from Safari.</p>' +
      '<p class="xhint">Can’t find it? Open this page in Safari, not inside Telegram.</p>', [['Got it', 'data-wnok'], ['Don’t show this again', 'data-pwno']]);
    var el = lastSheet(), no = el && el.querySelector('[data-pwno]');
    if (no) no.addEventListener('click', function () { store.pwNo = 1; save(); if (navigator.serviceWorker) pwStart(); closeSheet(); setTimeout(nextSheet, 350); });
  }
  function pwGuide() { if (PWA && IOS && !HOMED && !store.pwNo) queueSheet(pwSheet); }
  function pwNew() {   // a newer version is saved and waiting
    pwState('<b>An update is ready.</b>');
    if (pwAsked) return; pwAsked = true;
    queueSheet(function () {
      sheet('Update ready', 'A new version is ready', '<p>It’s already downloaded. It takes a second and keeps your progress.</p>', [['Update now', 'data-pwgo'], ['Later', 'data-wnok']]);
      var el = lastSheet(), b = el && el.querySelector('[data-pwgo]');
      if (b) b.addEventListener('click', function () {
        closeSheet();
        if (!pwReg || !pwReg.waiting) { location.reload(); return; }
        navigator.serviceWorker.addEventListener('controllerchange', function () { location.reload(); });
        pwReg.waiting.postMessage('go');
      });
    });
  }
  function pwWatch(w, first) {   // a version being saved
    if (!w || w._lx) return;
    w._lx = 1;
    w.addEventListener('statechange', function () {
      if (w.state === 'installed' && !first) pwNew();
      else if (w.state === 'activated' && first) { pwNote('Saved. It works with no internet now', 'ok'); pwState('Saved on this phone. It opens with no internet.'); }
      else if (w.state === 'redundant' && first && !pwReady()) {   // cut off (a slow or lost connection): the files already saved are kept, so go on from there
        if (++pwTries > 40) { pwNote('Saving stopped. It carries on next time you open the app with internet', 'end'); return; }
        pwNote('Waiting for the internet to finish saving');
        setTimeout(pwStart, Math.min(30000, 3000 * pwTries));
      }
    });
  }
  function pwStart() {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) {
      if (pwReg !== reg) reg.addEventListener('updatefound', function () { pwWatch(reg.installing, !pwReady()); });
      pwReg = reg;
      if (reg.waiting && pwReady()) pwNew();
      pwWatch(reg.installing, !pwReady());
    }).catch(function () { if (!pwReady() && ++pwTries <= 40) setTimeout(pwStart, 30000); });
  }
  function pwCheck(tap) {
    if (!PWA || !pwReg) { if (tap) pwState(IOS && !HOMED ? 'Safari always opens the newest version.' : 'This browser can’t save the app for offline.'); return; }
    if (tap) pwState('Checking…');
    pwReg.update().then(function () {
      if (pwReg.waiting) { pwAsked = pwAsked && !tap; pwNew(); }
      else if (tap) pwState(pwReg.installing ? 'Downloading the update…' : 'You have the newest version.');
    }).catch(function () { if (tap) pwState('Could not reach the update server. Try again when you have internet.'); });
  }
  if (PWA && navigator.serviceWorker && !ONLY_EXAM && !WRITTEN) {
    navigator.serviceWorker.addEventListener('message', function (e) {
      var m = e.data || {};
      if (m.lx === 'saving' && !pwReady()) pwNote('Saving for offline · ' + Math.min(99, Math.floor(100 * m.n / m.of)) + '%');
    });
    window.addEventListener('load', function () { if (!IOS || HOMED || store.pwNo) pwStart(); });   // in Safari, before it's on the Home Screen, don't download it: the icon saves its own copy
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  }

  /* ---------- creator mode (phone app only): the creator's file → "Welcome, Zero", Messages and Your song ----------
     The creator chooses their file once (window.SSApp.pickCreatorFile: tap "You have v…" on the Updates page 5 times);
     the app keeps a private copy and reads it at every launch (SSApp.creatorFile). The SHA-256 of the file's secret
     must match CREATOR_HASH. The secret itself is only in that file, never in the app or online. */
  var CREATOR = 'Zero', CREATOR_HASH = '902569c7a91316fbc163bb318533911573a977dfb678d0f9920e28ee32e5223c';
  var ME = false, GH = '';   // GH: a GitHub key the creator pasted, so this phone can publish messages
  function rr(x, n) { return (x >>> n) | (x << (32 - n)); }
  function sha256(str) {   // hex SHA-256 of a UTF-8 string; plain JS so it works offline in the app's file:// page
    var s = unescape(encodeURIComponent(str)), K = [], H = [], w = [], words = [], p, i, j, n = 0, bits = s.length * 8;
    for (p = 2; n < 64; p++) {
      for (j = 2; j * j <= p && p % j; j++);
      if (j * j > p) { if (n < 8) H[n] = (Math.pow(p, 1 / 2) % 1) * 4294967296 | 0; K[n++] = (Math.pow(p, 1 / 3) % 1) * 4294967296 | 0; }
    }
    s += '\x80';
    while (s.length % 64 !== 56) s += '\x00';
    for (j = 0; j < s.length; j++) words[j >> 2] |= s.charCodeAt(j) << (3 - (j & 3)) * 8;
    words.push((bits / 4294967296) | 0, bits | 0);
    for (j = 0; j < words.length; j += 16) {
      var a = H.slice(0);
      for (i = 0; i < 64; i++) {
        if (i < 16) w[i] = words[j + i] | 0;
        else w[i] = (w[i - 16] + (rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3)) + w[i - 7] + (rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10))) | 0;
        var e = a[4], t1 = (a[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & a[5]) ^ (~e & a[6])) + K[i] + w[i]) | 0,
          t2 = ((rr(a[0], 2) ^ rr(a[0], 13) ^ rr(a[0], 22)) + ((a[0] & a[1]) ^ (a[0] & a[2]) ^ (a[1] & a[2]))) | 0;
        a = [(t1 + t2) | 0].concat(a); a[4] = (a[4] + t1) | 0; a.length = 8;
      }
      for (i = 0; i < 8; i++) H[i] = (H[i] + a[i]) | 0;
    }
    return H.map(function (x) { return ('0000000' + (x >>> 0).toString(16)).slice(-8); }).join('');
  }
  function readCreator() {
    var txt = window.SSApp && window.SSApp.creatorFile ? String(window.SSApp.creatorFile() || '')
      : store.creatorKey ? 'creator: ' + store.creatorKey : '';   // the website: the secret this browser kept from the file
    var m = /creator:\s*(\S+)/.exec(txt);
    ME = !!(m && sha256(m[1]) === CREATOR_HASH);
    GH = ME && store.ghRepo === REPO ? store.gh || '' : '';   // a key made for the old address can't change this one
    // the creator's phone joins a private topic for users' suggestions; its name comes from the creator file, so
    // nobody else can work it out ("" leaves it when creator mode is off)
    if (window.SSApp && window.SSApp.creatorTopic) try { window.SSApp.creatorTopic(ME ? 'c' + sha256('ss-suggest:' + m[1]).slice(0, 40) : ''); } catch (e) {}
    return ME;
  }
  readCreator();
  /* the creator's own Chronos test (27 Nov 2026): what Chronos gave this account before the jackpot floor existed is taken
     back (the items, the Legacy theme, the Time Fragments and the spin count) and the Star Orbs spent on those spins come back.
     Creator only. Items dated after the floor stay; it runs again after a sync, in case an old copy brings them back. */
  var CH_UNDO = Date.UTC(2026, 10, 27, 12);
  function chUndo() {
    if (!ME || !RWON || !RW.EVENT || !store.rw) return false;
    var r = store.rw, gone = 0, back = 0;
    RW.SHOP.forEach(function (s) {
      var t = r.owned[s.id];
      if (s.event !== RW.EVENT.id || !t || (typeof t === 'number' && t >= CH_UNDO)) return;
      delete r.owned[s.id]; gone++;
      Object.keys(r.eq || {}).forEach(function (k) { if (r.eq[k] === s.id) delete r.eq[k]; });
    });
    if (!r.chUndo) {
      (r.log || []).forEach(function (l) { if (/^Chronos /.test(l.what || '') && l.at < CH_UNDO && l.coins < 0) back -= l.coins; });
      r.coins += back; r.frag = 0; r.spins = 0; r.chUndo = Date.now();
      r.log.unshift({ at: Date.now(), what: 'Chronos test taken back: ' + gone + ' items' + (back ? ', ✦ ' + back.toLocaleString() + ' Star Orbs returned' : ''), xp: 0, coins: back });
    }
    if (gone || back) save();
    return !!(gone || back);
  }
  if (chUndo()) applyTheme();
  function mineNotes(u) { try { return u && u.mine ? JSON.parse(decodeURIComponent(escape(atob(u.mine)))) : []; } catch (e) { return []; } }
  function welcome() {   // once, the first time this phone opens as the creator's
    if (!ME || store.creatorHi) return;
    store.creatorHi = 1; save();
    queueSheet(function () {
      sheet('Creator mode', 'Welcome, ' + CREATOR + '!', '<p>Your creator file checks out, so this ' + (window.SSApp ? 'phone' : 'browser') + ' is yours. The Study home now has <b>Messages &amp; ringtone</b>, and the update log shows your own notes. Nobody else sees them.</p>');
    });
  }
  var DAY = 86400000;
  function dayStr(t) { return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); }
  function keyLeft() { return Math.ceil((store.ghExp - Date.now()) / DAY); }
  if (store.gh && !store.ghSaved) { store.ghSaved = Date.now(); store.ghExp = Date.now() + 90 * DAY; save(); }   // a key saved before this: 90 days, made 15 Nov 2026
  function keyMoved() {   // creator only, once: the key saved on this device belongs to the old address
    if (!ME || !store.gh || store.ghRepo === REPO || store.ghMoved === REPO) return;
    store.ghMoved = REPO; save();
    queueSheet(function () {
      sheet('Creator · GitHub key', 'Level X has a new address', '<p>Your saved GitHub key only works on the old one, so sending messages from here is off for now.</p>' +
        '<p>Make a new key (github.com → Settings → Developer settings → Fine-grained tokens: <b>' + REPO_NAME + '</b> only, Contents read and write), then paste it in <b>Messages</b> → Turn on sending.</p>');
    });
  }
  function keyNag() {   // creator only: once a month after the GitHub key was saved, the days it has left; once more when it runs out
    keyMoved();
    if (!ME || !GH || !store.ghExp || !store.ghSaved) return;
    var left = keyLeft(), mark = left <= 0 ? 'out' : Math.floor((Date.now() - store.ghSaved) / (30 * DAY));
    if (!mark || store.ghNag === mark) return;   // month 0: it was just saved
    store.ghNag = mark; save();
    queueSheet(function () {
      sheet('Creator · GitHub key', left <= 0 ? 'Your GitHub key has expired' : 'Your GitHub key expires in ' + left + (left === 1 ? ' day' : ' days'),
        (left <= 0 ? '<p>Sending messages from here stopped on ' + dayStr(store.ghExp) + '.</p>' : '<p>It stops working on <b>' + dayStr(store.ghExp) + '</b>. Sending messages from here stops then.</p>') +
        '<p>Make a new key the same way (github.com → Settings → Developer settings → Fine-grained tokens: ' + REPO_NAME + ' only, Contents read and write), then paste it in <b>Messages</b> → Turn on sending.' + (left > 0 ? ' Next reminder in a month.' : '') + '</p>');
    });
  }
  window.onCreatorFile = function (ok, bad) {   // the app copied the file the creator chose (or the website read it)
    if (!ok) { if (bad) queueSheet(function () { sheet('Creator file', 'That\'s not the creator file', '<p>Choose SS-Study-creator.txt.</p>'); }); return; }
    var was = ME;
    readCreator();
    if (!ME) { queueSheet(function () { sheet('Creator file', 'That\'s not the creator file', '<p>Choose SS-Study-creator.txt.</p>'); }); return; }
    if (!was) { delete store.creatorHi; welcome(); render(); }
  };

  function pickCreator() {   // the phone app has its own picker; a browser reads the file here and keeps only the secret
    if (window.SSApp && window.SSApp.pickCreatorFile) { window.SSApp.pickCreatorFile(); return; }
    var input = document.createElement('input');
    input.type = 'file'; input.accept = '.txt,text/plain'; input.style.display = 'none';
    input.addEventListener('change', function () {
      var f = input.files && input.files[0];
      if (input.parentNode) input.parentNode.removeChild(input);
      if (!f || f.size > 4096) { if (f) window.onCreatorFile(false, true); return; }
      var r = new FileReader();
      r.onload = function () {
        var m = /creator:\s*(\S+)/.exec(String(r.result || ''));
        if (m && sha256(m[1]) === CREATOR_HASH) { store.creatorKey = m[1]; save(); }
        window.onCreatorFile(true);
      };
      r.readAsText(f);
    });
    document.body.appendChild(input);
    input.click();
  }
  var ctrlM = 0;   // the website: hold Ctrl, press M then C (key positions, so any keyboard layout works)
  document.addEventListener('keydown', function (e) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    if (e.code === 'KeyM') { ctrlM = Date.now(); e.preventDefault(); return; }
    if (e.code === 'KeyC' && Date.now() - ctrlM < 2000) { ctrlM = 0; e.preventDefault(); e.stopPropagation(); pickCreator(); }
  }, true);

  /* ---------- how many use the app: each phone/browser gets a random id (nothing personal) and checks in once a day
     to the Firebase Realtime Database; only the creator page shows the numbers. */
  var COUNT_DB = 'https://ss-study-f66f5-default-rtdb.firebaseio.com/phones';
  function isApp() { return !!window.SSApp || /; wv\)/.test(navigator.userAgent); }
  function pid() {   // this phone's random id (made once, kept): the same phone always counts once
    if (!store.pid) {
      var a = new Uint8Array(20), abc = 'abcdefghijklmnopqrstuvwxyz0123456789';
      if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a); else for (var i = 0; i < 20; i++) a[i] = Math.floor(Math.random() * 256);
      store.pid = Array.prototype.map.call(a, function (x) { return abc[x % 36]; }).join('');
      store.pidFirst = Date.now(); save();
    }
    return store.pid;
  }

  /* ---------- suggestions: anyone can send an idea for the app. It goes to the Firebase database (nobody can read it
     there); a GitHub Action pushes each new one to the creator's phone only, and the creator page lists them. ---------- */
  var SUGGEST_DB = 'https://ss-study-f66f5-default-rtdb.firebaseio.com/suggest';
  function suggestBox() {
    sheet('Suggest something', 'What should the app add?', '<textarea id="sg-text" class="wtype" rows="5" maxlength="600" placeholder="Your idea: something to add, change or fix" aria-label="Your suggestion">' +
      esc(store.sgDraft || '') + '</textarea><p class="xhint" id="sg-state" aria-live="polite">It is sent privately. Please don’t write anything personal.</p>',
      [['Send', 'data-sgsend'], ['Cancel', 'data-wnok']]);
    var w = document.querySelector('.sheet-wrap'), ta = $('sg-text'), st = $('sg-state'), btn = w && w.querySelector('[data-sgsend]');
    if (!btn) return;
    try { ta.focus({ preventScroll: true }); } catch (e) {}
    ta.addEventListener('input', function () { store.sgDraft = ta.value; save(); });
    btn.addEventListener('click', function () {
      var txt = ta.value.trim();
      if (txt.length < 3) { st.textContent = 'Write a few words first.'; return; }
      if (store.sgLast && Date.now() - store.sgLast < 60000) { st.textContent = 'Thanks! Please wait a minute before sending another.'; return; }
      if (!window.fetch) { st.textContent = 'This browser can’t send it.'; return; }
      btn.disabled = true; st.textContent = 'Sending…';
      fetch(SUGGEST_DB + '.json', { method: 'POST', body: JSON.stringify({ t: txt.slice(0, 600), at: { '.sv': 'timestamp' }, d: pid(), v: APPV, app: isApp() }) })
        .then(function (r) {
          if (!r.ok) throw new Error('the server answered ' + r.status);
          store.sgLast = Date.now(); delete store.sgDraft; save();
          closeSheet(); sheet('Suggest something', 'Thank you!', '<p>Your idea was sent.</p>');
        }).catch(function (e) {
          btn.disabled = false;
          st.textContent = 'Couldn’t send it (' + (e && e.message || e) + '). Your text is kept here: try again later.';
        });
    });
  }
  function drawSug() {   // the creator page: the suggestions this phone received
    var box = $('cm-sug');
    if (!box) return;
    if (!(window.SSApp && window.SSApp.suggestions)) {
      box.innerHTML = '<p class="xhint">' + (window.SSApp ? 'Install the new app version to get suggestions on this phone.' : 'Suggestions arrive on your phone (in creator mode) as notifications, and the list is kept there.') + '</p>';
      return;
    }
    var list = [];
    try { list = JSON.parse(window.SSApp.suggestions() || '[]'); } catch (e) {}
    box.innerHTML = list.length ? '<ul class="cm-sugs">' + list.map(function (s) {
      return '<li><span class="mono">' + (s.at ? esc(when(new Date(+s.at))) : '') + (s.v ? ' · v' + esc(s.v) : '') + (s.app === 'false' ? ' · website' : '') + '</span>' + esc(s.t || '') + '</li>';
    }).join('') + '</ul><div class="xacts"><button class="btn ghost" type="button" data-csug="clear">Clear the list</button></div>'
      : '<p class="xhint">None yet. Each new one arrives as a notification on this phone, usually within about 5–15 minutes of being sent.</p>';
  }
  function checkIn(force, done) {   // force: count again now (the creator page's button); done(ok, why)
    if (ONLY_EXAM || WRITTEN || !window.fetch || !window.crypto || !crypto.getRandomValues) { if (done) done(false, 'this browser can\'t'); return; }
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) { if (done) done(false, 'pages on this computer (localhost) aren\'t counted'); return; }   // previews and the PC copy
    var day = today();
    if (store.pingDay === day && !force) return;
    pid();
    fetch(COUNT_DB + '/' + store.pid + '.json', { method: 'PUT', body: JSON.stringify({ first: store.pidFirst, last: Date.now(), app: isApp(), v: APPV }) })
      .then(function (r) {
        if (r.ok) { store.pingDay = day; store.pingOk = Date.now(); delete store.pingErr; }
        else store.pingErr = 'the database answered ' + r.status;
        save(); if (done) done(r.ok, store.pingErr);
      }).catch(function (e) { store.pingErr = String(e && e.message || e); save(); if (done) done(false, store.pingErr); });
  }
  function thisDevice() {
    return 'This device: ' + (isApp() ? 'the phone app' : 'a browser') + (store.pid ? ' (' + esc(store.pid.slice(0, 4)) + '…)' : '') + ', ' +
      (store.pingErr ? 'not counted: ' + esc(store.pingErr) : store.pingOk ? 'counted ' + when(new Date(store.pingOk)) : 'not counted yet') + '.';
  }
  setTimeout(checkIn, 4000);   // a few seconds after the page opens, whether or not the opening animation ran

  /* ---------- when the app is opened (the creator sees it in the Firebase console only: /opens can't be read from
     outside), the phone app under opens/app and the website under opens/web: this phone's random id, its maker, model
     code and shop name (from Android, app v2.16 build 27+; else the model code in the browser identity, like RMX3201;
     the website only gives Android / Windows …), and its last 20 opens with the date and time. Nothing personal. */
  var OPENS_DB = 'https://ss-study-f66f5-default-rtdb.firebaseio.com/opens';
  function deviceModel() {
    var ua = navigator.userAgent || '', m = /Android [^;)]*;\s*([^;)]+?)(?:\s+Build\/[^;)]*)?\s*(?:;|\))/.exec(ua);
    if (m && m[1] && m[1] !== 'K' && m[1] !== 'wv') return m[1].trim().slice(0, 40);
    return /Android/.test(ua) ? 'Android' : /iPad/.test(ua) ? 'iPad' : /iPhone/.test(ua) ? 'iPhone' : /Windows/.test(ua) ? 'Windows'
      : /Macintosh/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'unknown';
  }
  function stamp(d) {   // "12:43 AM 18/11/2026", the phone's own time
    var p = function (x) { return (x < 10 ? '0' : '') + x; }, h = d.getHours();
    return p(h % 12 || 12) + ':' + p(d.getMinutes()) + ' ' + (h < 12 ? 'AM' : 'PM') + ' ' + p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear();
  }
  function deviceInfo() {   // {model, maker?, name?}: from Android when the app can ask it, else the browser identity
    if (window.SSApp && window.SSApp.deviceInfo) {
      try {
        var o = JSON.parse(window.SSApp.deviceInfo() || '{}'), out = { model: String(o.model || '').slice(0, 60) };
        if (o.maker) out.maker = String(o.maker).slice(0, 40);
        if (o.name) out.name = String(o.name).slice(0, 60);
        if (out.model) return out;
      } catch (e) {}
    }
    return { model: deviceModel() };
  }
  function logOpen() {
    if (ONLY_EXAM || WRITTEN || !window.fetch) return;
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;   // previews and the PC copy
    var n = (store.openN || 0) + 1, now = stamp(new Date()), body = deviceInfo();
    body.v = APPV; body.n = n; body.last = { '.sv': 'timestamp' }; body.lastLocal = now;
    store.openN = n; save();
    if (store.pidFirst) body.first = store.pidFirst;
    body['t/' + ((n - 1) % 20)] = { at: { '.sv': 'timestamp' }, local: now };   // the last 20 opens, oldest overwritten
    fetch(OPENS_DB + '/' + (isApp() ? 'app' : 'web') + '/' + pid() + '.json', { method: 'PATCH', body: JSON.stringify(body) }).catch(function () {});
  }
  setTimeout(logOpen, 4500);

  /* ---------- Link devices: your phone and your computer share one copy of your progress ----------
     One device makes a code, the other types it in. The code itself never goes online: the shared space is named
     after a hash of it (sync/<40 hex> in the app's Firebase database, which can't be listed, so only someone with the
     code can find it). Each device writes only its own part (d/<device>) and reads everyone's; assets/sync.js merges
     them. t is the time of the last change, so the other devices only need to read a tiny value to know. */
  var SYNC_DB = 'https://ss-study-f66f5-default-rtdb.firebaseio.com/sync/', syT = 0, syBusy = false, syQuiet = false, sySeen = null, syLast = '', syMsg = '', syOffAt = 0;
  function syOn() { return !!(RWON && window.SY && store.sync && store.sync.id); }
  function syncSoon() { if (syQuiet || !syOn()) return; clearTimeout(syT); syT = setTimeout(syRun, 4000); }
  function sySave() { syQuiet = true; save(); syQuiet = false; }
  function syId(code) { return sha256('ss-sync:' + code).slice(0, 40); }
  function syBytes(n) {
    var a = new Uint8Array(n), i;
    try { crypto.getRandomValues(a); } catch (e) { for (i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 256); }
    return a;
  }
  function syName() {   // how this device shows in the list, like "POCO F3" or "Computer (Windows)"
    var d = deviceInfo();
    if (isApp()) return String(d.name || ((d.maker ? d.maker + ' ' : '') + (d.model || 'Phone'))).slice(0, 60);
    return /Android|iPhone|iPad/.test(d.model) ? d.model + ' (browser)' : 'Computer (' + (d.model || 'browser') + ')';
  }
  function syJson(res) { if (!res.ok) throw new Error(res.status === 401 || res.status === 403 ? 'denied' : 'net'); return res.json(); }
  function syApply(nodes) {   // every device's pack: merge the others into this device, then refresh what's on the screen
    var S = store.sync, others = [], devs = [], k, n, p;
    if (!S) return;
    for (k in nodes || {}) {
      n = nodes[k];
      if (!n || typeof n.s !== 'string') continue;
      devs.push({ dev: k, n: String(n.n || 'Device').slice(0, 60), at: +n.at || 0 });
      if (k === S.dev) continue;
      try { p = JSON.parse(n.s); } catch (e) { continue; }
      others.push(p);
    }
    store.rw = RW.ensure(store.rw);
    SY.stamp(S, store.rw, Date.now());   // anything earned while the request was on its way
    var changed = SY.merge(store, S, others, RW.CFG.LOG_KEEP);
    if (chUndo()) changed = true;   // an old copy from another device brought the creator's Chronos test back
    S.devs = devs.sort(function (a, b) { return b.at - a.at; }); S.ok = Date.now(); S.err = ''; syMsg = '';
    sySave();
    if (changed) {
      applyTheme();
      var t = top().t;
      if (t === 'home' || t === 'profile' || t === 'shop' || t === 'subject' || t === 'qlecs' || t === 'qsub') redraw();
      else if (t === 'lecture') paint();
    } else syShow();
  }
  function syRun() {   // send this device's pack (only if it changed) and read everyone's
    if (!syOn() || !window.fetch) return;
    if (syBusy) { syncSoon(); return; }
    var S = store.sync, url = SYNC_DB + S.id;
    store.rw = RW.ensure(store.rw);
    SY.stamp(S, store.rw, Date.now());
    var s = SY.canon(SY.pack(store, S));
    syBusy = true;
    var send = s === syLast ? Promise.resolve() :
      fetch(url + '/d/' + S.dev + '.json', { method: 'PUT', body: JSON.stringify({ at: Date.now(), n: syName(), v: APPV, s: s }) }).then(syJson)
        .then(function () { syLast = s; return fetch(url + '/t.json', { method: 'PUT', body: JSON.stringify({ '.sv': 'timestamp' }) }); })
        .then(syJson).then(function (t) { sySeen = t; });
    send.then(function () { return fetch(url + '/d.json'); }).then(syJson).then(syApply)
      .catch(function (e) { if (store.sync) { store.sync.err = e && e.message === 'denied' ? 'denied' : 'offline'; sySave(); syShow(); } })
      .then(function () { syBusy = false; });
  }
  function syCheck() {   // every minute while the app is open, and when you come back to it: did another device change anything?
    if (!syOn() || syBusy || document.hidden || !window.fetch) return;
    fetch(SYNC_DB + store.sync.id + '/t.json').then(syJson).then(function (t) { if (t !== sySeen) { sySeen = t; syRun(); } }).catch(function () {});
  }
  function syLink(code, maker) {
    var id = syId(code), old = store.syncOld && store.syncOld.id === id ? store.syncOld : null, S = SY.start(store.rw, maker, old), b = syBytes(16), dev = '', i;
    for (i = 0; i < 16; i++) dev += SY.ABC[b[i] % SY.ABC.length].toLowerCase();
    S.code = code; S.id = id; S.dev = old ? old.dev : dev; S.at = Date.now(); S.devs = [];
    store.sync = S; delete store.syncOld; syLast = ''; syMsg = maker ? 'Linked. Now type this code on your other device.' : 'Linked. Getting your progress…';
    sySave(); redraw(); syRun();
  }
  function syMake() {
    var b = syBytes(12);
    syLink(SY.makeCode(function (i) { return b[i]; }), true);
  }
  function syJoin(raw) {
    var code = SY.norm(raw);
    if (!code) { syNote('That code doesn’t look right. It has 12 letters and numbers, like K7QM-4XRT-P2WN.'); return; }
    if (!window.fetch) return;
    syNote('Checking the code…');
    fetch(SYNC_DB + syId(code) + '/t.json').then(syJson).then(function (t) {
      if (t == null) { syNote('No device is using this code yet. Check it, or make a code on your other device first.'); return; }
      syLink(code, false);
    }).catch(function (e) { syNote(e && e.message === 'denied' ? 'The database refused. The new Firebase rule may be missing.' : 'You need the internet to link. Try again when you’re online.'); });
  }
  function syOff() {   // this device leaves: its part is taken off; it keeps what it has
    var S = store.sync;
    if (!S) return;
    SY.stamp(S, store.rw, Date.now());
    if (window.fetch) fetch(SYNC_DB + S.id + '/d/' + S.dev + '.json', { method: 'DELETE' }).catch(function () {});
    store.syncOld = { id: S.id, dev: S.dev, own: S.own, base: S.base };
    delete store.sync; syMsg = 'This device is no longer linked. It keeps everything it has.'; sySave(); redraw();
  }
  function syAgo(t) { var s = Math.round((Date.now() - t) / 1000); return s < 60 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : when(new Date(t)); }
  function syStatus() {
    var S = store.sync;
    if (syMsg) return syMsg;
    if (S.err === 'denied') return 'The database refused. The new Firebase rule may be missing.';
    if (S.err === 'offline') return 'Offline right now. It will sync when you’re back online.';
    return S.ok ? 'Last synced ' + syAgo(S.ok) + '.' : 'Syncing…';
  }
  function syInner() {
    var S = store.sync;
    if (!S) return '<p class="xhint">Keep the same progress, ✦ Star Orbs and looks on your phone and your computer. Make a code on one device, then type it on the other.</p>' +
      '<div class="xacts"><button class="btn" type="button" data-sync="make">Make a link code</button></div>' +
      '<label class="cm-until"><span>Got a code from your other device?</span><input id="sy-code" type="text" maxlength="16" placeholder="K7QM-4XRT-P2WN" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>' +
      '<div class="xacts"><button class="btn ghost" type="button" data-sync="join">Link this device</button></div><p class="xhint" id="sy-state" aria-live="polite">' + esc(syMsg) + '</p>';
    var others = (S.devs || []).filter(function (d) { return d.dev !== S.dev; });
    return '<p class="sy-linked"><b>Linked ✓</b><span>Your code</span><span class="mono sy-code">' + esc(SY.fmt(S.code)) + '</span></p>' +
      '<p class="xhint">Type it on your other device: Profile → Link your devices. Keep it private: anyone with it could see or change this progress.</p>' +
      (others.length ? '<ul class="rwlog sy-devs"><li><span>This device</span><b>' + esc(syName()) + '</b></li>' + others.map(function (d) {
        return '<li><span>' + esc(d.n) + '</span><b>' + (d.at ? esc(syAgo(d.at)) : '') + '</b></li>';
      }).join('') + '</ul>' : '<p class="xhint">No other device yet.</p>') +
      '<div class="xacts"><button class="btn" type="button" data-sync="now">Sync now</button><button class="btn ghost" type="button" data-sync="copy">Copy the code</button>' +
      '<button class="btn ghost" type="button" data-sync="off">' + (syOffAt && Date.now() - syOffAt < 5000 ? 'Tap again to unlink' : 'Unlink this device') + '</button></div>' +
      '<p class="xhint" id="sy-state" aria-live="polite">' + esc(syStatus()) + '</p>';
  }
  function syShow() { var b = $('sy-box'); if (b && store.sync) b.innerHTML = syInner(); }
  function syNote(t) { syMsg = t; var e = $('sy-state'); if (e) e.textContent = t; }
  function syClick(t) {
    var el = t.closest('[data-sync]'), a;
    if (!el) return false;
    a = el.getAttribute('data-sync');
    if (a === 'make') syMake();
    else if (a === 'join') syJoin(($('sy-code') || {}).value);
    else if (a === 'now') { syMsg = ''; syLast = ''; syNote('Syncing…'); syRun(); }
    else if (a === 'copy') {
      var c = SY.fmt(store.sync.code);
      try { navigator.clipboard.writeText(c).then(function () { syNote('Code copied.'); }, function () { syNote('Your code: ' + c); }); } catch (e) { syNote('Your code: ' + c); }
    } else if (a === 'off') {
      if (syOffAt && Date.now() - syOffAt < 5000) { syOffAt = 0; syOff(); } else { syOffAt = Date.now(); syShow(); setTimeout(syShow, 5100); }
    }
    return true;
  }
  if (RWON && !WRITTEN && !ONLY_EXAM) {
    setTimeout(function () { if (syOn()) syRun(); }, 2500);
    setInterval(syCheck, 60000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) syCheck(); });
    window.addEventListener('online', function () { if (syOn()) syRun(); });
  }
  var hiddenAt = 0;   // coming back to the app after half an hour away counts as opening it again
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > 30 * 60000) { hiddenAt = 0; logOpen(); }
  });
  function releases(repo) {
    return fetch('https://api.github.com/repos/' + repo + '/releases?per_page=100', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });
  }
  function loadCount() {
    var box = $('cm-count');
    if (!box) return;
    Promise.all([
      fetch(COUNT_DB + '.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('the counter answered ' + r.status)); }),
      releases(REPO), releases(OLD_REPO)   // downloads from before the move still count
    ]).then(function (res) {
      var now = Date.now(), app = { all: 0, week: 0, day: 0 }, web = { all: 0, week: 0 }, dl = 0, rel = 0;
      Object.keys(res[0] || {}).forEach(function (k) {
        var x = res[0][k] || {}, t = x.app ? app : web;
        t.all++;
        if (now - x.last < 7 * DAY) t.week++;
        if (x.app && now - x.last < DAY) app.day++;
      });
      (res[1] || []).concat(res[2] || []).forEach(function (r) { rel++; (r.assets || []).forEach(function (a) { if (/\.apk$/i.test(a.name)) dl += a.download_count || 0; }); });
      box.innerHTML = '<p class="cm-count"><b>' + app.all + '</b><span>phones have the app</span></p>' +
        '<p class="cm-count"><b>' + app.week + '</b><span>opened it this week</span></p>' +
        '<p class="cm-count"><b>' + app.day + '</b><span>today</span></p>' +
        '<p class="xhint">Website: ' + web.all + ' browsers, ' + web.week + ' this week. ' +
        (rel ? 'APK downloads from your release link: <b>' + dl + '</b>.' : 'No GitHub release yet, so no download count.') +
        ' A phone counts once it opens an app version from today on; one that deleted the app stays in the total, so "this week" is the real number.</p>' +
        '<p class="xhint" id="cm-me">' + thisDevice() + ' <button class="linkish" type="button" data-cping="1">Count this device now</button></p>';
    }, function (e) { box.innerHTML = '<p class="xhint">Couldn\'t count: ' + esc(e.message) + '</p>'; });
  }

  function gh(path, opt) {
    opt = opt || {};
    return fetch('https://api.github.com/repos/' + REPO + path, { method: opt.method || 'GET', cache: 'no-store',
      headers: { Authorization: 'Bearer ' + GH, Accept: 'application/vnd.github+json' }, body: opt.body ? JSON.stringify(opt.body) : undefined })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.ok) { if (j && typeof j === 'object') j._exp = r.headers.get('github-authentication-token-expiration'); return j; }
          var e = new Error(j.message || 'GitHub answered ' + r.status); e.status = r.status; throw e;
        });
      });
  }
  var sent = null;   // the messages: {sha (when read through GitHub), list}
  function b64e(s) { return btoa(unescape(encodeURIComponent(s))); }
  function readSent() {
    if (!GH) return fetch(MSG_URL + '?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : []; }).then(function (l) { return (sent = { sha: null, list: l || [] }); });
    return gh('/contents/messages.json?ref=main&t=' + Date.now()).then(function (f) {
      return (sent = { sha: f.sha, list: JSON.parse(decodeURIComponent(escape(atob(String(f.content).replace(/\s/g, ''))))) || [] });
    }, function (e) { if (e.status === 404) return (sent = { sha: null, list: [] }); throw e; });
  }
  function writeSent(list, why) {
    var body = { message: why, content: b64e(JSON.stringify(list, null, 2) + '\n'), branch: 'main' };
    if (sent.sha) body.sha = sent.sha;
    return gh('/contents/messages.json', { method: 'PUT', body: body }).then(function (r) { sent = { sha: r.content.sha, list: list }; });
  }
  function drawSent() {
    var box = $('cm-list');
    if (!box || !sent) return;
    box.innerHTML = sent.list.length ? sent.list.slice().reverse().map(function (m) {
      return '<article class="ulog"><div class="ulog-top"><b>' + esc(m.title || '') + '</b><span class="mono">' + esc(m.date || '') + '</span></div><p>' + esc(m.text || '').replace(/\n/g, '<br>') + '</p>' +
        (m.until ? '<p class="xhint">Hidden after ' + esc(m.until) + '</p>' : '') + (GH ? '<button class="btn ghost" type="button" data-cdel="' + esc(m.id) + '">Delete</button>' : '') + '</article>';
    }).join('') : '<p class="xhint">No messages yet.</p>';
  }
  function cmState(html) { var s = $('cm-state'); if (s) s.innerHTML = html; }
  function renderCreator() {
    setBar('Messages & ringtone', 'Creator · only you see this');
    view.innerHTML = '<section class="screen"><div class="subhead" style="--sc:var(--eosin)"><span class="mono eyebrow">Creator mode · only you see this</span><h1>Hi, ' + CREATOR + '</h1>' +
      '<p>Send a message to everyone who has the app, and choose the ringtone their phones play.</p></div>' +
      '<h3 class="wpick">New message</h3><div class="compose">' +
      '<input id="cm-title" type="text" maxlength="80" placeholder="Title" aria-label="Message title">' +
      '<textarea id="cm-text" class="wtype" rows="4" maxlength="800" placeholder="What do you want to tell everyone?" aria-label="Message"></textarea>' +
      '<label class="cm-until"><span>Hide it after (optional)</span><input id="cm-until" type="date"></label></div>' +
      '<div class="xacts"><button class="btn big" type="button" data-csend="1">Send to everyone</button></div>' +
      '<p class="xhint" id="cm-state" aria-live="polite">It reaches phones in about half a minute, even with the app closed and the phone asleep, and rings on the alarm volume, so silent mode doesn\'t stop it. Messages are public on the update site: never send anything private.</p>' +
      (GH ? '<p class="xhint">Sending from this ' + (window.SSApp ? 'phone' : 'browser') + ' is on. <button class="linkish" type="button" data-cgh="off">Turn it off</button></p>' +
          '<p class="cm-exp' + (keyLeft() <= 14 ? ' soon' : '') + '"><span>' + (keyLeft() > 0 ? 'GitHub key: <b>' + keyLeft() + (keyLeft() === 1 ? ' day' : ' days') + ' left</b>' : '<b>GitHub key expired</b>') +
          '</span><label>Expires <input type="date" id="cm-ghexp" value="' + new Date(store.ghExp).toISOString().slice(0, 10) + '" aria-label="GitHub key expires on"></label></p>'
        : '<details class="cm-gh" id="cm-gh"><summary>Turn on sending from this ' + (window.SSApp ? 'phone' : 'browser') + ' (once)</summary>' +
          '<p>Messages live on your GitHub update site, so GitHub has to let this phone change it. Make a key that can only do that:</p>' +
          '<ol><li>github.com → your picture → <b>Settings</b> → <b>Developer settings</b> → <b>Personal access tokens</b> → <b>Fine-grained tokens</b> → <b>Generate new token</b>.</li>' +
          '<li>Repository access: <b>Only select repositories</b> → <b>' + REPO_NAME + '</b>. Permissions: <b>Contents</b> → <b>Read and write</b>.</li>' +
          '<li>Generate, copy it, paste it here. It stays on this ' + (window.SSApp ? 'phone' : 'browser') + '.</li></ol>' +
          '<input id="cm-ghkey" type="password" autocomplete="off" placeholder="github_pat_…" aria-label="GitHub key">' +
          '<label class="cm-until"><span>It expires on</span><input type="date" id="cm-ghexp0" value="' + new Date(Date.now() + 90 * DAY).toISOString().slice(0, 10) + '"></label><div class="xacts"><button class="btn" type="button" data-cgh="save">Save</button></div></details>') +
      '<h3 class="wpick">Who has the app</h3><div id="cm-count"><p class="xhint">Counting…</p></div>' +
      '<p class="xhint">Each phone’s model and the times it opened the app are in the Firebase console (console.firebase.google.com → ss-study-f66f5 → Realtime Database → Data → opens: app for the phone app, web for the website). Only you can see them there.</p>' +
      '<h3 class="wpick">Suggestions from users</h3><div id="cm-sug"></div>' +
      '<h3 class="wpick">Sent</h3><div id="cm-list"><p class="xhint">Loading…</p></div>' +
      '<h3 class="wpick">Ringtone · everyone hears it</h3><p class="xhint">Every phone with the app plays it for your messages and for its reminders, for as long as you set below, even on silent. ' +
      'Phones download a new one in about a minute. It is kept on your public update site, so anyone could download it.</p>' +
      '<p class="cm-song"><span class="mono">Now</span><b id="cm-ring">…</b></p>' +
      '<label class="cm-until"><span>Rings for (seconds)</span><span class="cm-secs"><input id="cm-ringsecs" type="number" min="1" step="1" value="' + ringSecs + '" inputmode="numeric">' +
      '<button class="btn" type="button" data-cring="secs">Save</button></span></label>' +
      '<label class="cm-until"><span>Start the clip at (seconds into the song)</span><input id="cm-ringstart" type="number" min="0" step="1" value="0" inputmode="numeric"></label>' +
      '<div class="xacts"><button class="btn big" type="button" data-cring="pick">Choose a song</button><button class="btn ghost" type="button" data-cring="off">Use the alarm tone</button>' +
      (window.SSApp && window.SSApp.testReminder ? '<button class="btn ghost" type="button" data-csong="test">Play a test reminder</button>' : '') +
      '</div><p class="xhint" id="cm-songstate" aria-live="polite"></p>' +
      '<h3 class="wpick">This ' + (window.SSApp ? 'phone' : 'browser') + '</h3><p class="xhint">Creator mode comes from your creator file. To make this ' + (window.SSApp ? 'phone' : 'browser') + ' normal again, turn it off here.</p>' +
      '<div class="xacts"><button class="btn ghost" type="button" data-cforget="1">Turn off creator mode here</button></div></section>';
    if (sent) drawSent();
    loadRing();
    loadCount();
    drawSug();
    readSent().then(drawSent, function (e) { var b = $('cm-list'); if (b) b.innerHTML = '<p class="xhint">Couldn\'t load them: ' + esc(e.message) + '</p>'; });
  }
  /* the ringtone everyone hears: ring.json + ring/ring-<v>.mp3 on the update site; the app downloads it (Sound.refresh) */
  function songState(html) { var s = $('cm-songstate'); if (s) s.innerHTML = html; }
  var ringSecs = 25, MAX_SECS = 55;   // how long phones ring (ring.json "secs"); the shared clip is always MAX_SECS long,
  // so this can change any time. Android stops a background app's work after about a minute, hence the 55 s ceiling.
  function secsWanted() { var n = Math.round(parseFloat(($('cm-ringsecs') || {}).value)); return n >= 1 ? Math.min(n, MAX_SECS) : 0; }
  function secsTyped() { return Math.round(parseFloat(($('cm-ringsecs') || {}).value)) || 0; }
  function loadRing() {
    fetch(SITE + 'ring.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (r) {
        var b = $('cm-ring'); if (b) b.textContent = r.file ? r.name || 'your song' : 'The phone\'s alarm tone';
        if (r.secs) { ringSecs = r.secs; var i = $('cm-ringsecs'); if (i && document.activeElement !== i) i.value = r.secs; }
      }, function () { var b = $('cm-ring'); if (b) b.textContent = '?'; });
  }
  function bytesB64(b) { var s = ''; for (var i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return btoa(s); }
  function b64Bytes(t) { var bin = atob(t), b = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); return b; }
  function mp3Clip(b, start, len) {   // the MP3 frames from `start` seconds for `len` seconds (no re-encoding), or null if it isn't an MP3
    var i = 0, t = 0, from = -1, to = -1, frames = 0;
    if (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) i = 10 + ((b[6] & 127) << 21 | (b[7] & 127) << 14 | (b[8] & 127) << 7 | (b[9] & 127));   // skip the ID3 tag
    var V1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], V2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
    var SR = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };
    while (i + 4 <= b.length) {
      if (b[i] !== 0xFF || (b[i + 1] & 0xE0) !== 0xE0) { i++; continue; }
      var ver = (b[i + 1] >> 3) & 3, layer = (b[i + 1] >> 1) & 3, bri = b[i + 2] >> 4, sri = (b[i + 2] >> 2) & 3, pad = (b[i + 2] >> 1) & 1;
      if (ver === 1 || layer !== 1 || bri === 0 || bri === 15 || sri === 3) { i++; continue; }
      var sr = SR[ver][sri], size = Math.floor((ver === 3 ? 144000 : 72000) * (ver === 3 ? V1 : V2)[bri] / sr) + pad;
      if (size < 24) { i++; continue; }
      var head = String.fromCharCode.apply(null, b.subarray(i + 4, i + 40));
      if (frames === 0 && /Xing|Info|VBRI/.test(head)) { i += size; frames++; continue; }   // a header frame, not sound
      frames++;
      if (from < 0 && t >= start) from = i;
      t += (ver === 3 ? 1152 : 576) / sr;
      i += size;
      if (from >= 0 && t >= start + len) { to = i; break; }
    }
    return frames > 20 && from >= 0 ? b.slice(from, to < 0 ? Math.min(i, b.length) : to) : null;
  }
  function ghJson(path) {   // a JSON file in the repo with its sha, or null when it isn't there
    return gh('/contents/' + path + '?ref=main&t=' + Date.now()).then(function (f) {
      return { sha: f.sha, data: JSON.parse(decodeURIComponent(escape(atob(String(f.content).replace(/\s/g, ''))))) };
    }, function (e) { if (e.status === 404) return null; throw e; });
  }
  function setRing(info, why) {   // writes ring.json, then deletes the song file it replaced
    return ghJson('ring.json').then(function (old) {
      var body = { message: why, content: b64e(JSON.stringify(info) + '\n'), branch: 'main' };
      if (old) body.sha = old.sha;
      return gh('/contents/ring.json', { method: 'PUT', body: body }).then(function () {
        var was = old && old.data && old.data.file;
        if (!was || was === info.file) return;
        return gh('/contents/' + was + '?ref=main').then(function (f) {
          return gh('/contents/' + was, { method: 'DELETE', body: { message: 'Remove the old ringtone', sha: f.sha, branch: 'main' } });
        }).catch(function () {});
      });
    });
  }
  function shareRing(bytes, name) {
    var start = Math.max(0, parseFloat(($('cm-ringstart') || {}).value) || 0), clip = mp3Clip(bytes, start, MAX_SECS), secs = secsWanted() || ringSecs;
    if (!clip) {
      if (bytes.length > 1.5 * 1048576) { songState('That one can\'t be trimmed and is too big to share. Pick an MP3.'); return; }
      clip = bytes;
    }
    var v = Math.floor(Date.now() / 1000), path = 'ring/ring-' + v + '.mp3';
    songState('Sharing ' + esc(name) + ' (' + Math.max(1, Math.round(clip.length / 1024)) + ' KB)…');
    gh('/contents/' + path, { method: 'PUT', body: { message: 'Ringtone: ' + name, content: bytesB64(clip), branch: 'main' } })
      .then(function () { return setRing({ v: v, file: path, name: name, secs: secs }, 'Ringtone: ' + name); })
      .then(function () {
        ringSecs = secs; songState('<b>Shared.</b> Phones download it in about a minute. It rings for ' + secs + ' seconds.');
        var b = $('cm-ring'); if (b) b.textContent = name;
        if (window.SSApp && window.SSApp.refreshRing) setTimeout(window.SSApp.refreshRing, 90000);   // this phone: the trimmed copy
      }, function (e) { songState('Not shared: ' + esc(e.message)); });
  }
  var ringPending = false;
  window.onSong = function (name) {   // the app copied the song the creator picked
    if (top().t !== 'creator') return;
    if (!name) { ringPending = false; songState('No song was chosen.'); return; }
    if (ringPending && window.SSApp.songBase64) { ringPending = false; shareRing(b64Bytes(window.SSApp.songBase64()), name); }
    else songState('Saved on this phone. Install the newest app version to share it with everyone.');
  };
  function pickRing() {
    if (!GH) { songState('Turn on sending first (under New message): sharing a ringtone needs the same GitHub key.'); var d = $('cm-gh'); if (d) d.open = true; return; }
    if (window.SSApp && window.SSApp.pickSong) { ringPending = true; window.SSApp.pickSong(); return; }
    var input = document.createElement('input');
    input.type = 'file'; input.accept = 'audio/*,.mp3'; input.style.display = 'none';
    input.addEventListener('change', function () {
      var f = input.files && input.files[0];
      if (input.parentNode) input.parentNode.removeChild(input);
      if (!f) return;
      if (f.size > 15 * 1048576) { songState('That file is over 15 MB. Pick a smaller MP3.'); return; }
      var r = new FileReader();
      r.onload = function () { shareRing(new Uint8Array(r.result), f.name.replace(/\.[a-z0-9]+$/i, '')); };
      r.readAsArrayBuffer(f);
    });
    document.body.appendChild(input);
    input.click();
  }
  var sending = false;
  function creatorClick(t) {
    var el;
    if (t.closest('[data-creator]')) { go({ t: 'creator' }); return true; }
    if (t.closest('[data-csend]')) {
      if (sending) return true;
      var title = $('cm-title').value.trim(), text = $('cm-text').value.trim(), until = $('cm-until').value;
      if (!title || !text) { cmState('Write a title and a message first.'); return true; }
      if (!GH) { cmState('Turn on sending from this phone first (just below), or ask Claude to send it.'); var d = $('cm-gh'); if (d) d.open = true; return true; }
      var now = new Date(), msg = { id: 'm' + Math.floor(now / 1000), date: now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }), title: title, text: text };
      if (until) msg.until = until;
      sending = true; cmState('Sending…');
      readSent().then(function () { return writeSent(sent.list.concat([msg]).slice(-20), 'Message: ' + title); }).then(function () {
        sending = false;
        store.msgSeen = (store.msgSeen || []).concat([msg.id]); save();   // you wrote it: this phone doesn't need to ring
        if (window.SSApp && window.SSApp.seenMessages) window.SSApp.seenMessages(JSON.stringify(store.msgSeen));
        $('cm-title').value = ''; $('cm-text').value = ''; $('cm-until').value = '';
        cmState('<b>Sent.</b> Phones get it in about half a minute.');
        drawSent();
      }, function (e) {
        sending = false;
        cmState('Not sent: ' + esc(e.message) + (e.status === 401 || e.status === 403 ? '. Check the GitHub key: ' + REPO_NAME + ' only, Contents: Read and write.' : ''));
      });
      return true;
    }
    if ((el = t.closest('[data-cgh]'))) {
      if (el.getAttribute('data-cgh') === 'off') { delete store.gh; delete store.ghRepo; delete store.ghExp; delete store.ghSaved; delete store.ghNag; save(); GH = ''; render(); return true; }
      var key = $('cm-ghkey').value.trim();
      if (!key) return true;
      GH = key; cmState('Checking the key with GitHub…');
      gh('').then(function (repo) {
        if (!(repo.permissions && repo.permissions.push)) throw new Error('that key can\'t change ' + REPO);
        var exp = repo._exp && Date.parse(repo._exp.replace(' UTC', 'Z').replace(' ', 'T')), typed = $('cm-ghexp0') && $('cm-ghexp0').value;
        store.gh = key; store.ghRepo = REPO; store.ghSaved = Date.now(); store.ghNag = 0;
        store.ghExp = exp || (typed ? Date.parse(typed + 'T12:00:00') : Date.now() + 90 * DAY);
        save(); render(); cmState('<b>Sending is on.</b> Write your message above.');
      }).catch(function (e) { GH = ''; cmState('That key didn\'t work: ' + esc(e.message)); });
      return true;
    }
    if ((el = t.closest('[data-cdel]'))) {
      var id = el.getAttribute('data-cdel');
      el.disabled = true; cmState('Deleting…');
      readSent().then(function () { return writeSent(sent.list.filter(function (m) { return m.id !== id; }), 'Delete a message'); })
        .then(function () { cmState('Deleted. Phones that already showed it keep the notification.'); drawSent(); }, function (e) { el.disabled = false; cmState('Not deleted: ' + esc(e.message)); });
      return true;
    }
    if (t.closest('[data-cping]')) {
      var me = $('cm-me'); if (me) me.textContent = 'Counting this device…';
      checkIn(true, function () { loadCount(); });
      return true;
    }
    if ((el = t.closest('[data-cring]'))) {
      if (el.getAttribute('data-cring') === 'pick') { pickRing(); return true; }
      if (!GH) { songState('Turn on sending first (under New message).'); return true; }
      if (el.getAttribute('data-cring') === 'secs') {
        var n = secsWanted();
        if (!n) { songState('Type how many seconds, for example 10.'); return true; }
        var capped = secsTyped() > MAX_SECS;
        if (capped) $('cm-ringsecs').value = n;
        songState('Saving…');
        ghJson('ring.json').then(function (old) {
          var d = old && old.data || { file: '', name: '' };
          return setRing({ v: Math.floor(Date.now() / 1000), file: d.file || '', name: d.name || '', secs: n }, 'Ring for ' + n + ' seconds');
        }).then(function () {
          ringSecs = n;
          songState('<b>Saved.</b> Phones ring for ' + n + ' seconds from about a minute from now.' +
            (capped ? ' (55 is the longest: Android stops an app\'s background work after about a minute.)' : ''));
        },
          function (e) { songState('Not saved: ' + esc(e.message)); });
        return true;
      }
      songState('Switching everyone to the alarm tone…');
      setRing({ v: Math.floor(Date.now() / 1000), file: '', name: '', secs: secsWanted() || ringSecs }, 'Ringtone: the alarm tone').then(function () {
        if (window.SSApp && window.SSApp.clearSong) window.SSApp.clearSong();
        var b = $('cm-ring'); if (b) b.textContent = 'The phone\'s alarm tone';
        songState('<b>Done.</b> Phones switch back to their alarm tone when the app opens or within half an hour.');
      }, function (e) { songState('Not changed: ' + esc(e.message)); });
      return true;
    }
    if (t.closest('[data-csong]')) {
      pushReminders(); window.SSApp.testReminder(); songState('Playing… open the app or swipe the notification away to stop it.');
      return true;
    }
    if (t.closest('[data-cforget]')) {
      if (window.SSApp && window.SSApp.forgetCreator) window.SSApp.forgetCreator();
      delete store.creatorKey; delete store.gh; delete store.ghRepo; delete store.ghMoved; delete store.creatorHi; save();
      readCreator(); stack.length = 1; render(true);
      if (ME) queueSheet(function () { sheet('Creator mode', 'Still on', '<p>Your creator file is also in Android/data/com.study.cnshub/files. Delete creator.txt there too.</p>'); });
      return true;
    }
    return false;
  }
  document.addEventListener('change', function (e) {
    if (!e.target || e.target.id !== 'cm-ghexp' || !e.target.value) return;
    store.ghExp = Date.parse(e.target.value + 'T12:00:00'); store.ghNag = 0; save(); render();
  });
  var vtaps = 0, vtapAt = 0;   // the Updates page: tap "You have v…" 5 times to choose the creator file (phone or browser)
  function versionTap() {
    var now = Date.now();
    vtaps = now - vtapAt < 1500 ? vtaps + 1 : 1; vtapAt = now;
    if (vtaps >= 5) { vtaps = 0; pickCreator(); }
  }
  function renderUpdates() {
    setBar('Release center', MOD.app + ' · ' + vName(UPD[0]));
    var h = '<section class="screen"><div class="subhead" style="--sc:var(--eosin)"><span class="mono eyebrow" data-vtap="1">You have ' + vNameH(UPD[0]) +
      (window.BUILT ? ' · content of ' + new Date(window.BUILT).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : '') +
      (!WEB && location.protocol === 'file:' ? (location.href.indexOf('/android_asset/') >= 0 ? ' · built into the app' : ' · downloaded update') : '') + '</span><h1>Release center.</h1><p>' +
      (PWA ? 'New lectures arrive by themselves when you open the app with internet. You can also check now.' : WEB ? 'The website always opens the newest version.' : 'The app checks by itself every time it opens with internet. You can also check now, without closing the app.') + '</p></div>';
    if (PWA) h += '<div class="xacts"><button class="btn big" type="button" data-pwcheck="1">Check for updates</button>' + (IOS && !HOMED ? '<button class="btn ghost" type="button" data-pwguide="1">Add it to your Home Screen</button>' : '') +
      '</div><div class="ustate" id="ustate" aria-live="polite"><p>' + (pwReady() ? 'Saved on this phone. It opens with no internet.' : IOS && !HOMED ? 'This is the Safari copy. Add it to your Home Screen to use it with no internet.' : 'Not saved for offline yet. Keep it open for a minute with internet.') + '</p></div>';
    if (!WEB) h += '<div class="xacts"><button class="btn big" type="button" data-ucheck="1">Check for updates</button></div><div class="ustate" id="ustate" aria-live="polite"></div>';
    /* every release as a box: its number and name, the date and how many changes; tap it to open its notes */
    var named = UPD.filter(function (u) { return u.name; }).length;
    h += '<div class="sechead"><h2>Update log</h2><span class="mono">' + UPD.length + ' releases · ' + named + ' named</span></div><div class="ulist">';
    UPD.forEach(function (u, i) {
      var n = (u.notes || []).length, dm = /^(\d{1,2}) (\w+) (\d{4})$/.exec(u.date || ''), dt = dm ? dm[2] + ' ' + dm[1] + ', ' + dm[3] : (u.date || '');
      h += '<details class="ubox' + (i ? '' : ' now') + (u.name ? ' named' : '') + '"><summary><span class="ub-t"><b>' + esc(u.version) + '</b>' + (u.name ? '<span class="ub-name">' + esc(u.name) + '</span>' : '') + '</span>' +
        (i ? '' : '<span class="ub-cur">Current</span>') + '<span class="ub-d">' + esc(dt) + '</span><span class="ub-c">' + n + (n === 1 ? ' update' : ' updates') + '</span><i class="ub-ch" aria-hidden="true"></i></summary>' +
        '<div class="ub-body">' + notes(u) + '</div></details>';
    });
    h += '</div>';
    view.innerHTML = h + '</section>';
  }
  window.onUpdateCheck = function (r) {   // the app's answer to SSApp.check(): {status: latest | available | apk | offline | error, name, size}
    var st = $('ustate');
    if (!st) {   // a quiet check (coming back to the app): only speak up when there is something new
      if (r.status === 'available') queueSheet(function () {
        sheet('Update ready', 'v' + (r.name || 'new') + ' is ready', '<p>' + (r.size ? (r.size / 1048576).toFixed(1) + ' MB. ' : '') + 'It takes a few seconds and keeps your progress.</p>',
          [['Update now', 'data-uinstall'], ['Later', 'data-wnok']]);
      });
      return;
    }
    st.innerHTML = r.status === 'latest' ? '<p>You have the newest version.</p>'
      : r.status === 'available' ? '<p><b>v' + esc(r.name || 'new') + ' is ready</b>' + (r.size ? ' (' + (r.size / 1048576).toFixed(1) + ' MB)' : '') + '.</p><button class="btn big" type="button" data-uinstall="1">Download and install</button>'
      : r.status === 'apk' ? '<p><b>A new app version is ready.</b> It needs a quick install.</p><button class="btn big" type="button" data-uapk="1">Download the app</button>'
      : r.status === 'offline' ? '<p>No internet right now. Try again when you are online.</p>'
      : '<p>Could not reach the update server. Try again in a bit.</p>';
  };
  function updatesClick(t) {
    if (t.closest('[data-updates]')) { go({ t: 'updates' }); return true; }
    if (t.closest('[data-suggest]')) { suggestBox(); return true; }
    if (t.closest('[data-csug]')) { if (window.SSApp && window.SSApp.clearSuggestions) window.SSApp.clearSuggestions(); drawSug(); return true; }
    if (t.closest('[data-vtap]')) { versionTap(); return true; }
    if (t.closest('[data-pwguide]')) { pwSheet(); return true; }
    if (t.closest('[data-pwcheck]')) { pwCheck(true); return true; }
    if (t.closest('[data-ucheck]')) {
      var st = $('ustate');
      if (window.SSApp) { st.innerHTML = '<p>Checking…</p>'; window.SSApp.check(); }
      else st.innerHTML = '<p>This button needs the newest app. <a href="' + SITE + 'get.html">Download it</a>, then install it over this one.</p>';
      return true;
    }
    if (t.closest('[data-uinstall]') && window.SSApp) { window.SSApp.install(); return true; }
    if (t.closest('[data-uapk]') && window.SSApp) { window.SSApp.openApk(); return true; }
    return false;
  }

  /* ---------- exams and reminders: a countdown on the Study home and, in the app, gentle reminder notifications ---------- */
  var EXAMS0 = window.EXAMS || [{ name: 'OSPE', date: '' }, { name: 'EBE', date: '' }];   // content/exams.json
  if (!store.exams) store.exams = EXAMS0.map(function (x) { return { name: x.name, date: x.date || '' }; });
  EXAMS0.forEach(function (d) {   // a date added to the app later fills in an exam you left empty
    store.exams.forEach(function (x) { if (x.name === d.name && !x.date && d.date) x.date = d.date; });
  });
  if (!store.remind) store.remind = { on: false, loud: true, times: ['20:00'] };
  function daysTo(date) {   // whole days from today to YYYY-MM-DD; null when there is no valid date
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || '');
    if (!m) return null;
    var now = new Date();
    return Math.round((new Date(+m[1], +m[2] - 1, +m[3]) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  }
  function comingExams() {   // exams still ahead, soonest first: {name, d (days), needs}
    var out = [];
    store.exams.forEach(function (x) { var d = daysTo(x.date); if (x.name && d != null && d >= 0) out.push({ name: x.name, d: d, needs: needsOf(x.name) }); });
    return out.sort(function (a, b) { return a.d - b.d; });
  }
  function nextExam() { return comingExams()[0] || null; }
  function needsOf(name) {   // what an exam tests (content/exams.json): {subjects: [...], idHas: 'prelab', label}; none = every lecture
    for (var i = 0; i < EXAMS0.length; i++) if (EXAMS0[i].name === name && EXAMS0[i].needs) return EXAMS0[i].needs;
    return null;
  }
  function lecLeft(needs) {   // lectures with cards still unticked, among the ones this exam needs (Mix-ups is extra, never counted)
    var n = 0, total = 0, seen = {};   // an exam with needs (the OSPE) also counts the OSPE tab's picture-spotting lectures
    (needs ? CAT.concat(OCAT.filter(function (s) { return s.id.indexOf('prelab') !== 0; })) : CAT).forEach(function (s) {
      if (s.id === 'mix') return;
      s.lectures.forEach(function (l) {
        if (needs && needs.subjects.indexOf(s.id) < 0 && !(needs.idHas && l.id.indexOf(needs.idHas) >= 0) && (needs.lectures || []).indexOf(l.id) < 0) return;
        if (needs && (needs.skip || []).indexOf(l.id) >= 0) return;   // a lecture of a counted subject that this exam doesn't test (the inner ear is EBE only)
        if (seen[l.id]) return;   // the OSPE tab shows some Study lectures again: count them once
        seen[l.id] = 1;
        if (!needs && l.id.indexOf('prelab') >= 0) return;   // the EBE doesn't test the prelabs (they are OSPE)
        total++; if (doneIn(l.id) < l.cards) n++;
      });
    });
    return { n: n, total: total };
  }
  function inDays(d) { return d === 0 ? 'is today' : d === 1 ? 'is tomorrow' : 'is in ' + d + ' days'; }
  /* The reminder wording: kind, not guilt-tripping (the user has ADHD; shame makes people avoid the app). It counts what
     is done and offers one small next step. The phone app gets these lines too ({done} {total} {lecs} {days} {name}). */
  var REMIND = {
    lines: ['{done} of {total} done. One more lecture today?',
      'Got 10 minutes? A few cards keep it moving.',
      'Future you will thank you for one short session today.',
      '{lecs} to go and {days} days to do them. Start with the easiest one.',
      'Go at your own pace. The Q bank is ready when you are.'],
    start: 'Start with one short lecture today. A few cards is enough.',
    soon: "Tomorrow's the day. Go over your mistakes in the Q bank, then rest.",
    today: "You've prepared. Good luck today!",
    done: 'Every lecture is ticked. A mock exam keeps it fresh.'
  };
  function remindLine(tpl, x, left) {
    return tpl.replace('{done}', left.total - left.n).replace('{total}', left.total).replace('{lecs}', lecs(left.n))
      .replace('{days}', x ? x.d : '').replace('{name}', x ? x.name : '');
  }
  function lecs(n) { return n + (n === 1 ? ' lecture' : ' lectures'); }
  var canNag = !!(window.SSApp && window.SSApp.setReminders), sentNag = '';
  function pushReminders() {   // the app keeps a copy of the soonest exam and what it still needs, so it can remind while closed
    if (!canNag) return;
    var r = store.remind, x = nextExam(), left = lecLeft(x && x.needs);
    var json = JSON.stringify({ on: !!r.on, loud: !!r.loud, times: r.times, left: left.n, total: left.total, msg: REMIND,
      exams: store.exams.filter(function (e) { return x && e.name === x.name; }) });
    if (json !== sentNag) { sentNag = json; window.SSApp.setReminders(json); }
  }
  function examBanner() {
    var xs = comingExams().slice(0, 2);
    if (!xs.length) return '<button class="countdown none" type="button" data-remind="1"><b>When are your exams?</b><span>Set the dates for a countdown and reminders</span></button>';
    return xs.map(function (x, i) {
      var left = lecLeft(x.needs), what = x.needs ? ' (' + x.needs.label + ')' : '';
      return '<button class="countdown' + (x.d <= 3 ? ' soon' : '') + (i ? ' later' : '') + '" type="button" data-remind="1"><b>The ' + esc(x.name) + ' ' + inDays(x.d) + '</b><span>' +
        (!left.n ? 'All ' + lecs(left.total) + esc(what) + ' finished. A mock exam keeps it fresh.'
          : left.n === left.total ? lecs(left.total) + esc(what) + ' to go. Start with one short lecture today.'
          : (left.total - left.n) + ' of ' + lecs(left.total) + esc(what) + ' done. A few cards today is enough.') + '</span></button>';
    }).join('');
  }
  function renderRemind() {
    setBar('Exams & reminders', MOD.app);
    var r = store.remind, x = nextExam(), left = lecLeft(x && x.needs);
    var h = '<section class="screen"><div class="subhead" style="--sc:var(--eosin)"><span class="mono eyebrow">' + (x ? 'The ' + esc(x.name) + ' ' + inDays(x.d) : 'No exam date yet') + '</span><h1>Exams &amp; reminders</h1>' +
      '<p>Set your exam dates. The Study home counts down, and the app can send you a gentle reminder while lectures are still unfinished.</p></div><h3 class="wpick">Exam dates</h3><div class="exlist">';
    store.exams.forEach(function (e, i) {
      h += '<div class="exrow"><input type="text" data-exname="' + i + '" value="' + esc(e.name) + '" placeholder="Exam name" aria-label="Exam name">' +
        '<input type="date" data-exdate="' + i + '" value="' + esc(e.date) + '" aria-label="Date of ' + esc(e.name || 'the exam') + '">' +
        '<button type="button" class="btn ghost" data-exdel="' + i + '" aria-label="Remove ' + esc(e.name || 'this exam') + '">✕</button></div>' +
        (needsOf(e.name) ? '<p class="exneeds">Counts ' + esc(needsOf(e.name).label) + ' (' + lecs(lecLeft(needsOf(e.name)).total) + ')</p>' : '');
    });
    h += '</div><button class="btn ghost" type="button" data-exadd="1">+ Add an exam</button><h3 class="wpick">Reminders</h3>';
    if (!canNag) h += '<p class="xhint">' + (PWA ? 'The iPhone version can’t send reminders. You still get the countdown here.' : WEB ? 'Reminders and sounds work in the phone app. Here you still get the countdown.' : 'Reminders need the newest app. Install the new version when the app offers it.') + '</p>';
    else {
      h += '<label class="switch"><input type="checkbox" data-rem="on"' + (r.on ? ' checked' : '') + '><span><b>Remind me</b><span>A notification at the times below while an exam is coming</span></span></label>' +
        '<label class="switch"><input type="checkbox" data-rem="loud"' + (r.loud ? ' checked' : '') + '><span><b>Ring even when my phone is on silent</b><span>Plays through the alarm volume, like an alarm clock</span></span></label><div class="exlist">';
      r.times.forEach(function (t, i) {
        h += '<div class="exrow time"><span>Remind me at</span><input type="time" data-remtime="' + i + '" value="' + esc(t) + '" aria-label="Reminder time ' + (i + 1) + '">' +
          (r.times.length > 1 ? '<button type="button" class="btn ghost" data-remdel="' + i + '" aria-label="Remove this time">✕</button>' : '<span></span>') + '</div>';
      });
      h += '</div>' + (r.times.length < 4 ? '<button class="btn ghost" type="button" data-remadd="1">+ Add another time</button>' : '') +
        '<div class="xacts"><button class="btn big" type="button" data-remtest="1">Send a test reminder now</button></div><p class="xhint" id="remstate" aria-live="polite">' +
        (x ? 'It will say something like: "The ' + esc(x.name) + ' ' + inDays(x.d) + '. ' + esc(remindLine(!left.n ? REMIND.done : x.d === 0 ? REMIND.today : x.d === 1 ? REMIND.soon : left.n === left.total ? REMIND.start : REMIND.lines[0], x, left)) + '"'
          : 'Add an exam date first: reminders only go out while an exam is coming.') + '</p>';
    }
    view.innerHTML = h + '</section>';
  }
  function remindClick(t) {
    var el, r = store.remind;
    if (t.closest('[data-remind]')) { go({ t: 'remind' }); return true; }
    if (top().t !== 'remind') return false;
    if (t.closest('[data-exadd]')) store.exams.push({ name: '', date: '' });
    else if ((el = t.closest('[data-exdel]'))) store.exams.splice(+el.getAttribute('data-exdel'), 1);
    else if (t.closest('[data-remadd]')) r.times.push('08:00');
    else if ((el = t.closest('[data-remdel]'))) r.times.splice(+el.getAttribute('data-remdel'), 1);
    else if (t.closest('[data-remtest]')) {
      pushReminders(); window.SSApp.testReminder();
      $('remstate').textContent = 'Sent. If nothing shows up, allow notifications for ' + MOD.app + ' in your phone settings.';
      return true;
    } else return false;
    save(); pushReminders(); renderRemind();
    return true;
  }
  function remindInput(e) {   // typing a name, picking a date or time, flipping a switch: saved at once, no redraw (keeps the keyboard open)
    var t = e.target, a = function (n) { return t.getAttribute && t.getAttribute(n); }, r = store.remind;
    if (a('data-exname') != null) store.exams[+a('data-exname')].name = t.value.trim();
    else if (a('data-exdate') != null) store.exams[+a('data-exdate')].date = t.value;
    else if (a('data-remtime') != null) { if (t.value) r.times[+a('data-remtime')] = t.value; }
    else if (a('data-rem')) r[a('data-rem')] = t.checked;
    else return;
    save(); pushReminders();
  }
  document.addEventListener('input', remindInput);
  document.addEventListener('change', remindInput);

  /* ---------- search every card (Study tab) ---------- */
  var query = '';
  function find(qs) {
    var hits = $('hits'), tiles = $('tiles');
    hSearch(qs);
    query = qs;
    if (!hits) return;
    var words = qs.toLowerCase().split(/\s+/).filter(function (w) { return w.length > 1; });
    tiles.hidden = !!words.length;
    if (!words.length) { hits.innerHTML = ''; return; }
    if (!window.SEARCH) {   // the index loads the first time you search
      hits.innerHTML = '<p class="loading">Loading the search…</p>';
      if (!find.loading) {
        find.loading = true;
        var sc = document.createElement('script');
        sc.src = 'assets/search.js';
        sc.onload = function () { if (query) find(query); };
        sc.onerror = function () { find.loading = false; hits.innerHTML = '<p class="loading">Search could not be loaded.</p>'; };
        document.body.appendChild(sc);
      }
      return;
    }
    var found = window.SEARCH.filter(function (c) {
      var t = (c[2] + ' ' + c[3]).toLowerCase();
      return words.every(function (w) { return t.indexOf(w) >= 0; });
    });
    found.sort(function (a, b) {   // cards whose title has the word come first
      var at = a[2].toLowerCase().indexOf(words[0]) >= 0, bt = b[2].toLowerCase().indexOf(words[0]) >= 0;
      return at === bt ? 0 : at ? -1 : 1;
    });
    var re = new RegExp('(' + words.map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')', 'gi');
    var mark = function (s) { return esc(s).replace(re, '<mark>$1</mark>'); };
    var h = '<p class="mono hitcount">' + (found.length ? found.length + (found.length === 1 ? ' card' : ' cards') + (found.length > 40 ? ', showing the first 40' : '') : 'No card mentions that. Try another word.') + '</p><ul class="hitlist">';
    found.slice(0, 40).forEach(function (c) {
      var f = findLec(c[0]); if (!f) return;
      var t = c[3], at = t.toLowerCase().indexOf(words[0]), from = Math.max(0, at - 50);
      var snip = (from ? '…' : '') + t.slice(from, from + 150) + (from + 150 < t.length ? '…' : '');
      h += '<li><button type="button" class="hit" data-hit="' + esc(c[0] + '|' + c[1]) + '" style="--sc:var(--s-' + f.s.id + ')"><b>' + mark(c[2]) + '</b>' +
        '<span class="mono">' + esc(f.s.name) + ' · ' + esc(f.l.title) + '</span><span class="snip">' + mark(snip) + '</span></button></li>';
    });
    hits.innerHTML = h + '</ul>';
  }
  function openHit(lid, cid) {   // a search result opens its lecture at that card; back returns to the results
    var f = findLec(lid);
    if (!f) return;
    top().y = window.scrollY;
    stack.push({ t: 'subject', sid: f.s.id }, { t: 'lecture', lid: lid, card: cid });
    store[lastKey()] = lid; save(); render(true);
  }

  /* ---------- Question bank tab: each subject's questions as endless banks (Bank 1, 2, 3…), each with three levels
     (easy, medium, hard) of 10 questions. Pick, check, see why, next. Pass a level (7 of 10) for its star; three stars
     complete the bank and open the next one. Wrong answers come back in later banks until you get them right.
     Two sides: EBE (window.EXAM, text MCQs) and OSPE (window.OSPE: pictures with my arrows; answer by choices or typing).
     A bank belongs to a subject ('anat': all its lectures mixed) or to one lecture ('anat/anat-01-stomach'). Question numbers
     and the mistakes list are the subject's in both; levels, banks and stars are kept for each one separately. */
  var QB_N = 10, QB_PASS = 0.7, QB_LV = ['Level 1 · easy', 'Level 2 · medium', 'Level 3 · hard'], ABC = 'abcde';
  var QBM = 'ebe';   // which side is showing: 'ebe' or 'ospe'
  function qb() { return store.qb || (store.qb = { best: {}, miss: {} }); }
  function qbSrc(m) { return (m || QBM) === 'ospe' ? window.OSPE : window.EXAM; }
  function qbSid(sc) { return String(sc).split('/')[0]; }
  function qbLid(sc) { return String(sc).split('/')[1] || ''; }
  function qbS(sc) { var a = qbSrc() || [], sid = qbSid(sc); for (var i = 0; i < a.length; i++) if (a[i].id === sid) return a[i]; return { id: sid, name: sid, qs: [] }; }
  function qbK(sid) { return (QBM === 'ospe' ? 'o:' : '') + sid; }   // where progress is kept (EBE keys stay as before)
  function qbHas(sc, q) { var lid = qbLid(sc); return !!q && (!lid || (q.lk || [])[0] === lid); }
  function qbIn(sc) { var out = []; qbS(sc).qs.forEach(function (q, i) { if (qbHas(sc, q)) out.push(i); }); return out; }
  function bySubj(src) {   // the same order as the Study tab
    var order = CAT.map(function (c) { return c.id; });
    return src.slice().sort(function (x, y) { return (order.indexOf(x.id) + 99) % 99 - (order.indexOf(y.id) + 99) % 99; });
  }
  function qbLecs(sid) {   // the subject's lectures that have questions, in their order: {sc, name: 'Lec 2', title, size}
    var by = {}, out = [];
    qbS(sid).qs.forEach(function (q) { var l = (q.lk || [])[0]; if (l) by[l] = (by[l] || 0) + 1; });
    Object.keys(by).forEach(function (lid) {
      var f = findLec(lid);
      if (f) out.push({ sc: sid + '/' + lid, o: BOTH.indexOf(f.s) * 100 + f.n, n: f.n, name: (f.s.id === sid ? 'Lec ' : f.s.name + ' lec ') + f.n, title: f.l.title, size: by[lid] });
    });
    return out.sort(function (a, b) { return a.o - b.o; });
  }
  function qbLec(sc) { return qbLecs(qbSid(sc)).filter(function (l) { return l.sc === sc; })[0] || null; }
  function qbName(sc) {   // 'Anatomy · Lec 1', 'Anatomy · All lectures'
    var l = qbLid(sc) && qbLec(sc);
    return qbS(sc).name + (l ? ' · ' + l.name : qbLecs(qbSid(sc)).length > 1 ? ' · All lectures' : '');
  }
  function needJs(name, m, done) {   // exam.js / ospe.js load the first time they are needed
    if (qbSrc(m)) return true;
    view.innerHTML = '<p class="loading">Opening the questions…</p>';
    var sc = document.createElement('script');
    sc.src = 'assets/' + name;
    sc.onload = done;
    sc.onerror = function () { view.innerHTML = '<p class="loading">The questions could not be loaded. Go back and try again.</p>'; };
    document.body.appendChild(sc);
    return false;
  }
  function qbReady() { return needJs(QBM === 'ospe' ? 'ospe.js' : 'exam.js', QBM, function () { if (tab === 'qbank') render(false); }); }
  function seeded(seed) {   // a repeatable random sequence, so Bank 3 is the same Bank 3 every time
    var h = 2166136261;
    for (var i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () { h += 0x6D2B79F5; var t = h; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function mixed(d, key) {   // the list in a random order that is always the same for this key
    var r = seeded(key);
    for (var i = d.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = d[i]; d[i] = d[j]; d[j] = x; }
    return d;
  }
  function qbDeck(s, t, cyc) {   // the questions of difficulty t, in this cycle's order (a new order each time round)
    var key = qbK(s.id) + ':' + t + ':' + cyc, d = qbDeck.c[key];
    if (d) return d;
    d = []; s.qs.forEach(function (q, i) { if ((q.lv || 1) === t) d.push(i); });
    return (qbDeck.c[key] = mixed(d, key));
  }
  qbDeck.c = {};
  function qbBase(s, bank, lv) {   // bank b, level lv: 10 questions, its own difficulty first, then the nearest ones
    var n = Math.min(QB_N, s.qs.length), out = [];
    [[1, 2, 3], [2, 1, 3], [3, 2, 1]][lv - 1].forEach(function (t) {
      var m = qbDeck(s, t, 0).length, k = Math.min(n - out.length, m);
      for (var x = bank * k, got = 0, guard = 0; got < k && guard < 3 * m; x++, guard++) {
        var qi = qbDeck(s, t, Math.floor(x / m))[x % m];
        if (out.indexOf(qi) < 0) { out.push(qi); got++; }
      }
    });
    return out;
  }
  function qbSize(sc) {   // questions in one level: 10, or a third of a short lecture (5 at least)
    var L = qbIn(sc).length;
    return Math.min(L, QB_N, qbLid(sc) ? Math.max(5, Math.ceil(Math.min(3 * QB_N, L) / 3)) : L);
  }
  function qbPart(sc, bank, lv) {   // one lecture: a bank is the whole lecture (30 questions at most), its easiest third first
    var s = qbS(sc), all = qbIn(sc), L = all.length, size = Math.min(3 * QB_N, L), n = qbSize(sc), out = [], cyc = -1, d = [];
    for (var x = bank * size; L && out.length < size; x++) {
      if (Math.floor(x / L) !== cyc) { cyc = Math.floor(x / L); d = mixed(all.slice(), qbK(sc) + ':' + cyc); }
      if (out.indexOf(d[x % L]) < 0) out.push(d[x % L]);
    }
    var pos = {}; out.forEach(function (qi, i) { pos[qi] = i; });
    out.sort(function (a, b) { return (s.qs[a].lv || 1) - (s.qs[b].lv || 1) || pos[a] - pos[b]; });
    var from = Math.round((size - n) * (lv - 1) / 2);
    return out.slice(from, from + n);
  }
  function qbMiss(sc) { var sid = qbSid(sc), m = qb().miss || (qb().miss = {}); return m[qbK(sid)] || (m[qbK(sid)] = []); }
  function qbBanks(sid) { return qb().best[qbK(sid)] || (qb().best[qbK(sid)] = []); }   // per bank: [best %, best %, best %]
  function qbPassed(p) { return p != null && p >= QB_PASS * 100; }
  function qbStars(sid, b) { var r = qbBanks(sid)[b] || []; return [0, 1, 2].filter(function (k) { return qbPassed(r[k]); }).length; }
  function qbCurrent(sid) { var b = 0; while (qbStars(sid, b) === 3) b++; return b; }   // the first bank not completed
  function qbOpen(sid, b, lv) { return b <= qbCurrent(sid) && (lv === 1 || qbPassed((qbBanks(sid)[b] || [])[lv - 2])); }
  function starsHtml(n) { return '<span class="qstars" aria-label="' + n + ' of 3 stars">' + [0, 1, 2].map(function (k) { return '<i' + (k < n ? ' class="on"' : '') + '>★</i>'; }).join('') + '</span>'; }
  function qbWhere(q) {   // where a question is taught: {lid, cid, label: 'Anatomy lec 1 · Slide 8', title}
    var lk = q.lk || [], f = lk[0] && findLec(lk[0]);
    if (!f) return null;
    return { lid: lk[0], cid: lk[1] || '', label: f.s.name + ' lec ' + f.n + ' · ' + (lk[1] ? lk[2] || 'the card' : 'all'), title: f.l.title };
  }
  function qbRow(lid, cid, label, sub) {
    return '<li><span class="t"><b>' + esc(label) + '</b><span>' + esc(sub) + '</span></span><button class="btn" type="button" data-qcard="' + esc(lid + '|' + cid) + '">Go</button></li>';
  }
  function qbSpots(sid, list, title, intro) {   // wrong questions grouped by the card that teaches them; 3+ in one lecture: the whole lecture too
    var s = qbS(sid), cards = {}, lecs = {}, order = [], rows = '';
    list.forEach(function (qi) {
      var w = s.qs[qi] && qbWhere(s.qs[qi]);
      if (!w) return;
      var k = w.lid + '|' + w.cid;
      if (!cards[k]) { cards[k] = { w: w, n: 0 }; order.push(k); }
      cards[k].n++;
      (lecs[w.lid] = lecs[w.lid] || { n: 0, w: w }).n++;
    });
    if (!order.length) return '';
    Object.keys(lecs).forEach(function (lid) {
      var x = lecs[lid];
      if (x.n >= 3) rows += qbRow(lid, '', x.w.label.replace(/ · .*$/, ' · all'), x.w.title + ' · ' + x.n + ' wrong here: go over the whole lecture');
    });
    order.sort(function (a, b) { return cards[b].n - cards[a].n; }).forEach(function (k) {
      var c = cards[k];
      rows += qbRow(c.w.lid, c.w.cid, c.w.label, c.w.title + ' · ' + c.n + ' wrong');
    });
    return '<h3 class="wpick">' + title + '</h3>' + (intro ? '<p class="xhint">' + intro + '</p>' : '') + '<ul class="qspots">' + rows + '</ul>';
  }

  /* ---------- OSPE pictures: the picture as it is in the lecture, without its labels, and my own yellow arrows ---------- */
  var picQ = null, picAt = [];   // the question whose picture is on screen (tap it to zoom, arrows included); picAt: when one screen has several
  function arrowsSvg(q) {
    if (!q.ar || !q.ar.length) return '';
    // slim arrows: a thin yellow line with a dark edge and a small sharp head, so they point without hiding the organ
    var W = q.iw, H = q.ih, m = Math.min(W, H), sw = Math.max(2, m / 140), ow = Math.max(1.2, sw * 0.45), r = Math.max(9, m / 36);
    var s = '<svg class="oar" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
    q.ar.forEach(function (a) {
      var tx = a[0] * W, ty = a[1] * H, sx = a[2] * W, sy = a[3] * H, dx = tx - sx, dy = ty - sy, L = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / L, uy = dy / L;
      var hl = Math.min(sw * 4, L * 0.45), hw = hl * 0.42, bx = tx - ux * hl * 0.8, by = ty - uy * hl * 0.8, hx = tx - ux * hl, hy = ty - uy * hl;
      var head = [tx, ty, hx - uy * hw, hy + ux * hw, bx, by, hx + uy * hw, hy - ux * hw].map(function (v) { return v.toFixed(1); }).join(' ');
      var line = 'M' + sx.toFixed(1) + ' ' + sy.toFixed(1) + 'L' + bx.toFixed(1) + ' ' + by.toFixed(1);
      if (L > 2) s += '<path d="' + line + '" stroke="#000" stroke-opacity=".75" stroke-width="' + (sw + 2 * ow).toFixed(1) + '" stroke-linecap="round" fill="none"/>' +
        '<polygon points="' + head + '" fill="#000" fill-opacity=".75" stroke="#000" stroke-opacity=".75" stroke-width="' + (2 * ow).toFixed(1) + '" stroke-linejoin="round"/>' +
        '<path d="' + line + '" stroke="#ffd400" stroke-width="' + sw.toFixed(1) + '" stroke-linecap="round" fill="none"/><polygon points="' + head + '" fill="#ffd400"/>';   // tip = tail: just a number badge, on the end of the picture's own leader line
      if (a[4]) s += '<circle cx="' + sx.toFixed(1) + '" cy="' + sy.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="#ffd400" stroke="#000" stroke-width="' + (ow * 1.6).toFixed(1) + '"/>' +
        '<text x="' + sx.toFixed(1) + '" y="' + sy.toFixed(1) + '" dy=".36em" text-anchor="middle" font-size="' + (r * 1.25).toFixed(1) + '" font-weight="700" font-family="sans-serif" fill="#000">' + esc(a[4]) + '</text>';
    });
    return s + '</svg>';
  }
  function picHtml(q, more) {
    if (!q.img) return '';
    var at = '1';
    if (more) { at = 'm' + picAt.length; picAt.push(q); } else picQ = q;
    return '<button class="opic" type="button" data-opic="' + at + '" style="--ar:' + (q.iw / q.ih).toFixed(3) + '" aria-label="Zoom the picture">' +
      '<img src="' + esc(osrc(q.img)) + '" alt="OSPE picture" width="' + q.iw + '" height="' + q.ih + '" draggable="false">' + arrowsSvg(q) + '<span class="zoomhint">Tap to zoom</span></button>';
  }
  function picFor(el) { var a = el.getAttribute('data-opic') || ''; return a.charAt(0) === 'm' ? picAt[+a.slice(1)] : picQ; }
  function onorm(t) {
    return String(t || '').toLowerCase().replace(/α/g, ' alpha ').replace(/β/g, ' beta ').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ')
      .replace(/\b(the|a|an|of|in|on|at|is|its|it)\b/g, ' ').replace(/(\w{3,})s\b/g, '$1').replace(/\s+/g, ' ').trim();
  }
  function lev(a, b) {
    var p = [], i, j;
    for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) {
      var prev = p[0]; p[0] = i;
      for (j = 1; j <= b.length; j++) { var t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; }
    }
    return p[b.length];
  }
  function onums(t) { return (String(t || '').replace(/(\d),(?=\d{3}(?!\d))/g, '$1').match(/\d+(?:\.\d+)?/g) || []).map(Number); }   // '1,000 or 22.8' -> [1000, 22.8]
  function oscore(t, tn, a) {   // how well a typed answer (normalised t, its numbers tn) matches one answer form: 0 = not at all
    var n = onorm(a), an = onums(a);
    if (!n) return 0;
    if (an.length && (an.length !== tn.length || an.some(function (v, i) { return Math.abs(v - tn[i]) > Math.abs(v) * 0.015 + 1e-9; }))) return 0;   // the numbers must be right
    var rom = function (x) { return x.split(' ').filter(function (w) { return /^(i|ii|iii|iv|v|vi|vii|viii|ix|x|xi|xii)$/.test(w); }).join(' '); };
    if (rom(n) && rom(n) !== rom(t)) return 0;   // so are Roman numerals: type I is not type IV, IX is not X
    if (t === n) return 1000;
    if (an.length) {   // a number answer (the number, rounded or not, and at most its unit)
      var words = function (x) { return x.split(' ').filter(function (w) { return !/^\d+$/.test(w); }); }, nn = words(n), tt = words(t);
      if (nn.length <= 2 && tt.every(function (w) { return nn.indexOf(w) >= 0; })) return 950;
    }
    if (lev(t, n) <= Math.max(1, Math.floor(n.length * 0.2))) return 900;
    var tw = t.split(' '), nw = n.split(' ');
    return tw.length <= nw.length + 2 && nw.every(function (w) { return tw.some(function (x) { return x === w || (w.length > 4 && lev(x, w) <= 1); }); }) ? nw.length : 0;
  }
  function typedOk(typed, acc, wrong) {   // a typed answer counts if it matches an accepted answer (small slips allowed) better than any wrong one
    var t = onorm(typed), tn = onums(typed);
    if (!t) return false;
    var best = function (list) { return (list || []).reduce(function (m, a) { return Math.max(m, oscore(t, tn, a)); }, 0); }, b = best(acc);
    return b > 0 && b > best(wrong);
  }
  function owrong(q) { return (q.o || []).concat(q.x || []); }   // the wrong choices, and other ways of writing them
  function ochoices(q, sid) { return [q.a[0]].concat(q.o.slice(0, sid === 'anat' ? 3 : 4)); }   // anatomy MCQs have 4 options, the rest 5

  /* ---------- Calculation and rule questions (?calc lines in content/ospe-q): each time, one of the slot's types is picked
     and new numbers drawn, from a seed, so the same question comes back in its review. All of it is from the prelab slides. ---------- */
  function oq(q, seed) {
    if (!q || !q.gen) return q;
    var r = seeded(String(seed)), g = OGEN[q.gen[Math.floor(r() * q.gen.length)]], x = g ? g(r) : {}, out = {}, k;
    for (k in q) out[k] = q[k];
    for (k in x) out[k] = x[k];
    return out;
  }
  function cpick(r, a) { return a[Math.floor(r() * a.length)]; }
  function cmix(r, a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function cnum(x) { return String(Math.round(x * 100) / 100); }
  function cbig(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }   // 1000000 -> 1,000,000
  function ccm(x) { return cnum(x) + ' cm'; }
  function cdb(x) { return x + ' dB'; }
  function ccap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function cwrong(r, ans, first, more) {   // 4 different wrong choices: the likeliest mistakes first, then others
    var out = [], seen = {};
    seen[String(ans).toLowerCase()] = 1;
    function add(x) { var k = String(x).toLowerCase(); if (x && out.length < 4 && !seen[k] && !/^-|^0 cm$|NaN|Infinity/.test(k)) { seen[k] = 1; out.push(String(x)); } }
    first.forEach(add); cmix(r, more || []).forEach(add);
    return out;
  }
  var LENS = (function () {   // whole-number object distance, focal length and image distance (cm) with 1/o + 1/i = 1/f
    var a = [];
    for (var o = 10; o <= 120; o++) for (var f = 4; f < o; f++) { var i = o * f / (o - f); if (i % 1 === 0 && i <= 240 && i !== o) a.push([o, f, i]); }
    return a;
  })();
  function lensSized(r) {   // a lens set-up and an object height whose image height comes out in tenths
    for (var k = 0; k < 80; k++) {
      var t = cpick(r, LENS), h = cpick(r, [2, 3, 4, 5, 6, 8, 10, 12]), H = h * t[2] / t[0];
      if (Math.abs(H * 10 - Math.round(H * 10)) < 1e-9 && H !== h) return { o: t[0], f: t[1], i: t[2], h: h, H: Math.round(H * 10) / 10 };
    }
    return { o: 30, f: 20, i: 60, h: 4, H: 8 };
  }
  var SNELLEN = [60, 36, 24, 18, 12, 9];
  var ISH = { 1: ['12', '12', '12'], 2: ['29', '70', 'X'], 3: ['5', '2', 'X'], 4: ['6', 'X', 'X'], 5: ['7', 'X', 'X'], 6: ['X', '5', 'X'] };   // normal, red-green, total
  var ISH_X = ['x', 'cannot read it', 'cannot read', 'can not read it', 'cant read it', 'nothing', 'unreadable', 'not readable'];
  function ishRead(v) { return v === 'X' ? 'Cannot read it (X)' : v; }
  function ishRd(v) { return v === 'X' ? 'cannot read it' : 'reads ' + v; }
  function ishSay(p, v) { return v === 'X' ? 'cannot read plate ' + p : 'reads plate ' + p + ' as ' + v; }
  function ishWhy(p) { return 'Plate ' + p + ': a normal person ' + ishRd(ISH[p][0]) + ', red-green deficiency ' + ishRd(ISH[p][1]) + ', total colour blindness ' + ishRd(ISH[p][2]) + '.'; }
  var DB = [[0, '0.0002', 'the absolute threshold of hearing', 'The absolute threshold', ['threshold', 'absolute threshold', 'threshold of hearing']],
    [20, '0.002', 'a faint whisper', 'A faint whisper', ['whisper', 'faint whisper']],
    [40, '0.02', 'a quiet office', 'A quiet office', ['quiet office', 'office']],
    [60, '0.2', 'ordinary conversation', 'Conversation', ['conversation', 'normal conversation', 'talking']],
    [80, '2', 'a city bus', 'A city bus', ['city bus', 'bus']],
    [100, '20', 'a subway train', 'A subway train', ['subway train', 'subway', 'train']],
    [120, '200', 'loud thunder', 'Loud thunder', ['thunder', 'loud thunder']],
    [140, '2,000', 'the level that causes pain and damage', 'Pain and damage', ['pain', 'pain and damage', 'damage', 'pain threshold']]];
  function dbWrong(r, L) { return cwrong(r, cdb(L), [cdb(L / 2), cdb(L + 20), cdb(L - 20)], [0, 20, 40, 60, 80, 100, 120, 140].map(cdb)); }
  function forkFacts(E, O, cond) {   // [what is true, what is false] for deafness of ear E: each [shown text, typed forms]
    var weber = function (s) { return ['Weber\'s test lateralises to the ' + s + ' ear', ['weber ' + s, 'weber to ' + s, 'weber to ' + s + ' ear', 'weber lateralises to ' + s, 'weber lateralises to ' + s + ' ear', 'weber louder in ' + s + ' ear', s + ' weber']]; };
    var equal = ['Weber\'s test is heard equally on both sides', ['weber equal', 'weber central', 'weber midline', 'weber in middle', 'weber heard equally', 'weber centre', 'weber center', 'weber not lateralised']];
    var rneg = ['Rinne\'s test is negative in the ' + E + ' ear (BC > AC)', ['rinne negative', 'negative rinne', 'rinne negative in ' + E + ' ear', 'rinne ' + E + ' negative', 'bc > ac', 'bc more than ac', 'bone better than air', 'bone more than air']];
    var rpos = ['Rinne\'s test is positive in the ' + E + ' ear (AC > BC)', ['rinne positive', 'positive rinne', 'rinne positive in ' + E + ' ear', 'rinne ' + E + ' positive', 'ac > bc', 'ac more than bc', 'air better than bone', 'air more than bone']];
    var slong = ['Schwabach\'s test is lengthened', ['schwabach lengthened', 'lengthened schwabach', 'schwabach prolonged', 'schwabach longer', 'schwabach increased', 'long schwabach']];
    var sshort = ['Schwabach\'s test is shortened', ['schwabach shortened', 'shortened schwabach', 'schwabach reduced', 'schwabach shorter', 'schwabach decreased', 'short schwabach']];
    return cond ? [[weber(E), rneg, slong], [weber(O), equal, rpos, sshort]] : [[weber(O), rpos, sshort], [weber(E), equal, rneg, slong]];
  }
  var OGEN = {
    'lens-i': function (r) {
      var t = cpick(r, LENS), o = t[0], f = t[1], i = t[2];
      return { q: 'An object is ' + o + ' cm from a convex lens with a focal length of ' + f + ' cm. How far from the lens is its image?',
        a: [i + ' cm', String(i)], o: cwrong(r, i + ' cm', [ccm(o * f / (o + f)), ccm(o - f)], [o + f, f, o, 2 * f, 2 * i, i / 2].map(ccm)),
        w: '1/o + 1/i = 1/f, all in cm: 1/i = 1/' + f + ' − 1/' + o + ' = 1/' + i + ', so the image is ' + i + ' cm from the lens.' };
    },
    'lens-o': function (r) {
      var t = cpick(r, LENS), o = t[0], f = t[1], i = t[2];
      return { q: 'A convex lens with a focal length of ' + f + ' cm forms an image ' + i + ' cm from the lens. How far from the lens is the object?',
        a: [o + ' cm', String(o)], o: cwrong(r, o + ' cm', [ccm(f * i / (f + i)), ccm(i - f)], [i + f, f, i, 2 * f, 2 * o].map(ccm)),
        w: '1/o + 1/i = 1/f, so 1/o = 1/' + f + ' − 1/' + i + ' = 1/' + o + ': the object is ' + o + ' cm from the lens.' };
    },
    'lens-f': function (r) {
      var t = cpick(r, LENS), o = t[0], f = t[1], i = t[2];
      return { q: 'An object ' + o + ' cm from a convex lens forms its image ' + i + ' cm from the lens. What is the focal length of the lens?',
        a: [f + ' cm', String(f)], o: cwrong(r, f + ' cm', [ccm(o + i), ccm(Math.abs(o - i))], [(o + i) / 2, o * i / Math.abs(o - i), o, i].map(ccm)),
        w: '1/f = 1/o + 1/i = 1/' + o + ' + 1/' + i + ' = 1/' + f + ', so the focal length is ' + f + ' cm.' };
    },
    'lens-size': function (r) {
      var s = lensSized(r), why = 'Size of object ÷ size of image = object distance ÷ image distance: ';
      if (r() < 0.5) return { q: 'An object ' + s.h + ' cm tall is ' + s.o + ' cm from a lens, and its image forms ' + s.i + ' cm from the lens. How tall is the image?',
        a: [ccm(s.H), cnum(s.H)], o: cwrong(r, ccm(s.H), [ccm(s.h * s.o / s.i), ccm(s.h)], [s.H * 2, s.H / 2, s.H + 1, s.i, s.o].map(ccm)),
        w: why + s.h + ' ÷ image = ' + s.o + ' ÷ ' + s.i + ', so the image is ' + s.h + ' × ' + s.i + ' ÷ ' + s.o + ' = ' + cnum(s.H) + ' cm tall.' };
      return { q: 'An object is ' + s.o + ' cm from a lens. Its image forms ' + s.i + ' cm from the lens and is ' + cnum(s.H) + ' cm tall. How tall is the object?',
        a: [ccm(s.h), String(s.h)], o: cwrong(r, ccm(s.h), [ccm(s.H * s.i / s.o), ccm(s.H)], [s.h * 2, s.h / 2, s.h + 1, s.o].map(ccm)),
        w: why + 'object ÷ ' + cnum(s.H) + ' = ' + s.o + ' ÷ ' + s.i + ', so the object is ' + cnum(s.H) + ' × ' + s.o + ' ÷ ' + s.i + ' = ' + s.h + ' cm tall.' };
    },
    'lens-worked': function (r) {
      var s = lensSized(r);
      return { q: 'A bulb ' + s.h + ' cm tall is ' + s.o + ' cm from a double convex lens with a focal length of ' + s.f + ' cm. How tall is its image?',
        a: [ccm(s.H), cnum(s.H)], o: cwrong(r, ccm(s.H), [ccm(s.h * s.o / s.i), ccm(s.i)], [s.h * s.f / s.o, s.h, s.H * 2, s.H / 2].map(ccm)),
        w: 'First the image distance: 1/i = 1/' + s.f + ' − 1/' + s.o + ' = 1/' + s.i + ', so i = ' + s.i + ' cm. Then the size: ' + s.h + ' ÷ image = ' + s.o + ' ÷ ' + s.i + ', so the image is ' + cnum(s.H) + ' cm tall.' };
    },
    'va-calc': function (r) {
      var D = cpick(r, SNELLEN), ans = '6/' + D;
      return { q: 'From 6 m, a patient can read Snellen\'s chart only down to the line that a normal eye reads at ' + D + ' m. What is the visual acuity?',
        a: [ans].concat([60, 24, 12].indexOf(D) >= 0 ? [String(6 / D)] : []), o: cwrong(r, ans, [D + '/6', '6/6'], SNELLEN.map(function (x) { return '6/' + x; })),
        w: 'VA = d/D: d = 6 m, where the patient reads the line; D = ' + D + ' m, where a normal eye reads it. So VA = 6/' + D + '.' };
    },
    'va-d': function (r) {
      var D = cpick(r, SNELLEN), m = function (x) { return x + ' m'; };
      return { q: 'A patient\'s visual acuity is 6/' + D + '. At what distance would a normal eye read the letters that this patient reads at 6 m?',
        a: [m(D), String(D), D + ' metres', D + ' meters'], o: cwrong(r, m(D), [m(6), m(cnum(D / 6))], [6 * D].concat(SNELLEN).map(m)),
        w: 'VA = d/D: d = 6 m is where the patient reads the letters; D = ' + D + ' m is where a normal eye reads them.' };
    },
    'va-walk': function (r) {
      var x = cpick(r, [1, 2, 3, 4, 5]), ans = x + '/60';
      return { q: 'A patient cannot read the top letter of Snellen\'s chart (the 60 m line) from 6 m, so walks towards the chart and first reads it at ' + x + ' m. What is the visual acuity?',
        a: [ans], o: cwrong(r, ans, ['6/60', '60/' + x], [x + '/6', x + '/36', '1/60', '2/60', '3/60', '4/60', '5/60']),
        w: 'Below 6/60 the subject walks towards the chart until the top letter is read: VA = d/D = ' + x + '/60 (read at ' + x + ' m; a normal eye reads it at 60 m).' };
    },
    'va-low': function (r) {
      var L = [[', but can count the fingers you hold up', 'Counting fingers (CF)', ['counting fingers', 'cf', 'count fingers', 'finger counting']],
        [' and cannot count fingers, but can see your hand moving', 'Hand movements (HM)', ['hand movements', 'hm', 'hand movement', 'hand motion']],
        [' and cannot see a hand move, but can tell when a light shines into the eye', 'Perception of light (PL)', ['perception of light', 'pl', 'light perception', 'perceives light']],
        [' and cannot even tell when a light shines into the eye', 'No perception of light (no PL)', ['no perception of light', 'no pl', 'no light perception', 'npl', 'nlp']]];
      var k = Math.floor(r() * 4), c = L[k], x = ['1/60'], o = ['1/60'];
      L.forEach(function (e, j) { if (j !== k) { x = x.concat(e[2]); o.push(e[1]); } });
      return { q: 'A patient cannot read the top letter of Snellen\'s chart even at 1 m' + c[0] + '. How is the visual acuity recorded?',
        a: [c[1]].concat(c[2]), o: cwrong(r, c[1], [], o), x: x,
        w: 'Below 1/60, acuity is recorded as counting fingers (CF), hand movements (HM), perception of light (PL) or no perception of light (no PL).' };
    },
    'colour-name': function (r) {
      var all = [];
      [['Prot', 'red'], ['Deuter', 'green'], ['Trit', 'blue']].forEach(function (p) {
        [['anomaly', 'weakness', 'weak '], ['anopia', 'blindness', 'blind to ']].forEach(function (s) {
          all.push({ term: p[0] + s[0], mean: p[1] + ' colour ' + s[1], forms: [p[1] + ' colour ' + s[1], p[1] + ' color ' + s[1], p[1] + ' ' + s[1], s[2] + p[1]] });
        });
      });
      var k = Math.floor(r() * 6), c = all[k], others = all.filter(function (e, j) { return j !== k; });
      var w = 'Prot- = red, deuter- = green, trit- = blue; -anomaly = colour weakness, -anopia = colour blindness. So ' + c.term.toLowerCase() + ' = ' + c.mean + '.';
      if (r() < 0.5) return { q: 'What does ' + c.term.toLowerCase() + ' mean?', a: [ccap(c.mean)].concat(c.forms),
        o: cwrong(r, ccap(c.mean), [], others.map(function (e) { return ccap(e.mean); })), x: [].concat.apply([], others.map(function (e) { return e.forms; })), w: w };
      return { q: 'What is the name for ' + c.mean + '?', a: [c.term], o: cwrong(r, c.term, [], others.map(function (e) { return e.term; })), w: w };
    },
    'ishihara': function (r) {
      var p = cpick(r, [1, 2, 2, 3, 3, 4, 5, 6, 6]), who = Math.floor(r() * 3), v = ISH[p][who], ans = ishRead(v);
      var person = ['a person with normal colour vision', 'a person with red-green deficiency', 'a person with total colour blindness'][who];
      return { q: 'On Ishihara plate ' + p + (who ? ' (a normal person ' + ishRd(ISH[p][0]) + ')' : '') + ', what does ' + person + ' read?',
        a: v === 'X' ? [ans].concat(ISH_X) : [v], o: cwrong(r, ans, ISH[p].map(ishRead), ['12', '29', '70', '5', '2', '6', '7', 'X'].map(ishRead)), x: v === 'X' ? [] : ISH_X,
        w: ishWhy(p) };
    },
    'ishihara-dx': function (r) {
      var who = Math.floor(r() * 3), plates = [2, 6];
      var unique = function (ps) { return [0, 1, 2].every(function (o) { return o === who || ps.some(function (p) { return ISH[p][o] !== ISH[p][who]; }); }); };
      for (var k = 0; k < 40; k++) { var ps = cmix(r, [2, 3, 4, 5, 6]).slice(0, 2).sort(); if (unique(ps)) { plates = ps; break; } }
      var N = [['Normal colour vision', 'normal', 'normal colour vision', 'normal color vision', 'normal vision'],
        ['Red-green colour deficiency', 'red green deficiency', 'red green', 'red green colour blindness', 'red green color blindness', 'red green defect', 'red green colour deficiency'],
        ['Total colour blindness', 'total colour blindness', 'total color blindness', 'totally colour blind', 'total']], x = ['tritanopia', 'blue colour blindness'], o = [];
      N.forEach(function (n, j) { if (j !== who) { x = x.concat(n); o.push(n[0]); } });
      return { q: 'On Ishihara\'s plates, a subject ' + ishSay(plates[0], ISH[plates[0]][who]) + ' and ' + ishSay(plates[1], ISH[plates[1]][who]) + '. What is their colour vision?',
        a: N[who], o: cwrong(r, N[who][0], o.concat(['Blue colour blindness (tritanopia)']), []), x: x, w: plates.map(ishWhy).join(' ') };
    },
    'db-fold': function (r) {
      var k = 1 + Math.floor(r() * 6), N = cbig(Math.pow(10, k)), L = 20 * k;
      return { q: 'One sound has ' + N + ' times the sound pressure of another. How many decibels louder is it?',
        a: [cdb(L), String(L), L + ' decibels'], o: dbWrong(r, L),
        w: 'dB = 20 log (P/Pref) = 20 log ' + N + ' = 20 × ' + k + ' = ' + L + ' dB. Every 10-fold rise in pressure adds 20 dB.' };
    },
    'db-back': function (r) {
      var k = 1 + Math.floor(r() * 6), L = 20 * k, N = Math.pow(10, k), times = function (n) { return n >= 2 ? cbig(n) + ' times' : ''; };
      return { q: 'Two sounds differ by ' + L + ' dB. How many times greater is the sound pressure of the louder one?',
        a: [times(N), cbig(N), String(N), N + ' times', '10^' + k, '10 to the power ' + k],
        o: cwrong(r, times(N), [times(Math.pow(10, 2 * k)), times(L)], [k, 10 * N, N / 10, 10, 100, 1000, 10000, 100000, 1000000].map(times)),
        w: L + ' dB = 20 log (P/Pref), so log (P/Pref) = ' + L + ' ÷ 20 = ' + k + ', and the pressure is 10^' + k + ' = ' + cbig(N) + ' times greater.' };
    },
    'db-level': function (r) {
      var k, d, L;
      if (r() < 0.5) {
        k = Math.floor(r() * 8); d = DB[k]; L = d[0];
        return { q: 'A sound has a pressure of ' + d[1] + ' dynes/cm². What is its level in dB? (0 dB = 0.0002 dyne/cm², the threshold at 1,000 Hz.)',
          a: [cdb(L), String(L), L + ' decibels'], o: dbWrong(r, L),
          w: 'dB = 20 log (P/Pref) = 20 log (' + d[1] + ' ÷ 0.0002) = 20 log ' + cbig(Math.pow(10, k)) + ' = ' + L + ' dB: about ' + d[2] + '.' };
      }
      k = 1 + Math.floor(r() * 7); d = DB[k]; L = d[0];
      var P = function (x) { return x + ' dynes/cm²'; };
      return { q: 'A sound is at ' + L + ' dB. What is its pressure in dynes/cm²? (0 dB = 0.0002 dyne/cm², the threshold at 1,000 Hz.)',
        a: [P(d[1]), d[1], d[1] + ' dynes/cm2', d[1] + ' dyne/cm2', d[1] + ' dynes'],
        o: cwrong(r, P(d[1]), [P(DB[k - 1][1]), P((DB[k + 1] || DB[k - 2])[1])], DB.map(function (e) { return P(e[1]); })),
        w: L + ' dB = 20 log (P ÷ 0.0002), so P = 0.0002 × 10^' + k + ' = ' + d[1] + ' dynes/cm²: about ' + d[2] + '.' };
    },
    'db-table': function (r) {
      var k = Math.floor(r() * 8), d = DB[k], x = [];
      DB.forEach(function (e, j) { if (j !== k) x = x.concat(e[4]); });
      var w = 'The decibel table: 0 dB threshold, 20 faint whisper, 40 quiet office, 60 conversation, 80 city bus, 100 subway train, 120 loud thunder, 140 pain and damage. Each +20 dB is 10 times the pressure.';
      if (r() < 0.5) return { q: 'About what sound level, in dB, is ' + d[2] + '?', a: [cdb(d[0]), String(d[0])],
        o: cwrong(r, cdb(d[0]), [cdb(d[0] + 20), cdb(d[0] - 20)], DB.map(function (e) { return cdb(e[0]); })), w: w };
      return { q: 'On the decibel table, what is heard at about ' + d[0] + ' dB?', a: [d[3]].concat(d[4]), o: cwrong(r, d[3], [], DB.map(function (e) { return e[3]; })), x: x, w: w };
    },
    'wavelength': function (r) {
      var F = [250, 500, 1000, 2000, 4000, 8000], f = cpick(r, F), A = f === 1000 ? [2000, 17] : f === 2000 ? [1000, 34] : cpick(r, [[1000, 34], [2000, 17]]);
      var lam = 34000 / f, given = 'In air, a ' + cbig(A[0]) + ' Hz tone has a wavelength of about ' + A[1] + ' cm. ', hz = function (g) { return cbig(g) + ' Hz'; };
      var w = 'Wavelength is inversely related to frequency (1,000 Hz ≈ 34 cm, 2,000 Hz ≈ 17 cm in air): double the frequency, half the wavelength. So ' + cbig(f) + ' Hz ≈ ' + cnum(lam) + ' cm.';
      if (r() < 0.5) return { q: given + 'About what is the wavelength of ' + (f === 8000 ? 'an ' : 'a ') + cbig(f) + ' Hz tone?', a: [ccm(lam), cnum(lam)],
        o: cwrong(r, ccm(lam), [ccm(A[1] * f / A[0]), ccm(A[1])], F.map(function (g) { return ccm(34000 / g); })), w: w };
      return { q: given + 'Which frequency has a wavelength of about ' + cnum(lam) + ' cm?', a: [hz(f), String(f), f + ' hz'].concat(f >= 1000 ? [f / 1000 + ' khz'] : []),
        o: cwrong(r, hz(f), [hz(A[0] * lam / A[1])], F.map(hz)), w: w };
    },
    'hl-grade': function (r) {
      var G = [['Normal hearing', [-10, -5, 0, 5, 10, 15, 20, 25], ['normal', 'normal hearing']],
        ['Mild hearing loss', [30, 35, 40], ['mild', 'mild loss', 'mild deafness']],
        ['Moderate hearing loss', [45, 50, 55], ['moderate', 'moderate loss', 'moderate deafness']],
        ['Moderately severe hearing loss', [60, 65, 70], ['moderately severe', 'moderately severe loss', 'moderately severe deafness']],
        ['Severe hearing loss', [75, 80, 85, 90], ['severe', 'severe loss', 'severe deafness']],
        ['Profound hearing loss', [95, 100, 105, 110], ['profound', 'profound loss', 'profound deafness']]];
      var k = Math.floor(r() * 6), v = cpick(r, G[k][1]), x = [];
      G.forEach(function (g, j) { if (j !== k) x = x.concat(g[2]); });
      return { q: 'On an audiogram, a patient\'s hearing threshold is ' + String(v).replace('-', '−') + ' dB HL. How is the hearing graded?', a: [G[k][0]].concat(G[k][2]),
        o: cwrong(r, G[k][0], [(G[k + 1] || G[k - 2])[0], (G[k - 1] || G[k + 2])[0]], G.map(function (g) { return g[0]; })), x: x,
        w: '−10 to 25 dB HL normal, 26–40 mild, 41–55 moderate, 56–70 moderately severe, 71–90 severe, > 90 profound. So ' + String(v).replace('-', '−') + ' dB HL is ' + G[k][0].toLowerCase() + '.' };
    },
    'fork-result': function (r) {
      var E = r() < 0.5 ? 'right' : 'left', O = E === 'right' ? 'left' : 'right', cond = r() < 0.5, F = forkFacts(E, O, cond), t = cpick(r, F[0]), a = [t[0]], x = [];
      F[0].forEach(function (f) { a = a.concat([f[0]], f[1]); });
      F[1].forEach(function (f) { x = x.concat(f[1]); });
      return { q: 'A patient has ' + (cond ? 'conductive' : 'partial sensorineural') + ' deafness of the ' + E + ' ear. Which tuning-fork result do you expect?',
        a: a, o: cwrong(r, t[0], [], F[1].map(function (f) { return f[0]; })), x: x,
        w: cond ? 'Conductive deafness: everything points to the sick ear. Weber lateralises to the ' + E + ' ear, Rinne is negative there (BC > AC) and Schwabach is lengthened.'
          : 'Sensorineural deafness: the healthy ear wins. Weber lateralises to the ' + O + ' ear, Rinne stays positive (AC > BC) while the deafness is partial, and Schwabach is shortened.' };
    },
    'fork-dx': function (r) {
      var D = [['right', 1], ['left', 1], ['right', 0], ['left', 0]], all = [], x = [], o = [];
      D.forEach(function (d) {
        var t = d[1] ? 'conductive' : 'sensorineural', s = d[0];
        all.push([ccap(s) + ' ' + t + ' deafness', s + ' ' + t + ' deafness', s + ' ' + t, s + ' ' + t + ' hearing loss', t + ' deafness ' + s + ' ear', s + ' ear ' + t].concat(d[1] ? [] : [s + ' nerve deafness', s + ' perceptive deafness']));
      });
      all.push(['Normal hearing', 'normal', 'normal hearing']);
      var k = r() < 0.12 ? 4 : Math.floor(r() * 4), clue;
      if (k === 4) clue = 'Weber\'s test is heard equally on both sides and Rinne\'s test is positive in both ears';
      else {
        var E = D[k][0], O = E === 'right' ? 'left' : 'right';
        clue = D[k][1] ? cpick(r, ['Weber\'s test lateralises to the ' + E + ' ear and Rinne\'s test is negative in the ' + E + ' ear', 'Weber\'s test lateralises to the ' + E + ' ear and Schwabach\'s test is lengthened', 'Rinne\'s test is negative in the ' + E + ' ear and Schwabach\'s test is lengthened'])
          : cpick(r, ['Weber\'s test lateralises to the ' + O + ' ear and Rinne\'s test is positive in both ears', 'Weber\'s test lateralises to the ' + O + ' ear and Schwabach\'s test is shortened']);
      }
      all.forEach(function (e, j) { if (j !== k) { x = x.concat(e.slice(1)); o.push(e[0]); } });
      return { q: 'Tuning-fork tests: ' + clue + '. What is the diagnosis?', a: all[k], o: cwrong(r, all[k][0], [], o), x: x,
        w: 'Conductive deafness: Weber lateralises to the sick ear, Rinne is negative (BC > AC), Schwabach is lengthened. Sensorineural: Weber goes to the healthy ear, Rinne stays positive, Schwabach is shortened. Normal: Weber heard equally, Rinne positive.' };
    },
    /* ---------- GIT physiology prelab (slides 10, 13–18): a new slow-wave recording each time ---------- */
    'sw-total': function (r) {
      var g = swMake(r, { n: 3 + Math.floor(r() * 3) }), T = swSum(g.k);
      return { q: 'This is an electrical recording from gut smooth muscle. How many action potentials fired in all?', img: swPic(g), iw: g.W, ih: g.H,
        a: [T + ' action potentials', String(T), T + ' spikes', T + ' spike potentials'], o: cwrong(r, T + ' action potentials', [g.k.length + ' action potentials', (T + 1) + ' action potentials', (T - 1) + ' action potentials'], [T + 2, T - 2, Math.max.apply(null, g.k), T + g.k.length].map(function (v) { return v + ' action potentials'; })),
        w: 'Count the spikes on top of each slow wave: ' + g.k.join(' + ') + ' = ' + T + '. The ' + g.k.length + ' slow waves themselves are not action potentials (slides 13–14).' };
    },
    'sw-wave': function (r) {
      var g = swMake(r, { n: 3 + Math.floor(r() * 3) }), j = Math.floor(r() * g.k.length), v = g.k[j];
      return { q: 'In this recording from gut smooth muscle, how many action potentials fired on slow wave ' + (j + 1) + '?', img: swPic(g), iw: g.W, ih: g.H,
        a: [v + ' action potentials', String(v), v + ' spikes'], o: cwrong(r, v + ' action potentials', [swSum(g.k) + ' action potentials', (v + 1) + ' action potentials', (v - 1) + ' action potentials'], g.k.concat([1, 2, 3, 4, 5, 6, 7, 8]).map(function (x) { return x + ' action potentials'; })),
        w: 'Slow wave ' + (j + 1) + ' carries ' + v + ' spikes (action potentials) at its top. Action potentials fire only at the top of a slow wave, when it reaches threshold (slide 13).' };
    },
    'sw-strong': function (r) {
      var g = swMake(r, { n: 4 + Math.floor(r() * 2), uniq: 1 }), j = g.k.indexOf(Math.max.apply(null, g.k)), o = [];
      g.k.forEach(function (x, i) { if (i !== j) o.push('Slow wave ' + (i + 1)); });
      o.push('All equal: the slow waves are the same size');
      return { q: 'Which slow wave in this recording is followed by the strongest contraction?', img: swPic(g), iw: g.W, ih: g.H,
        a: ['Slow wave ' + (j + 1), 'wave ' + (j + 1), String(j + 1), 'number ' + (j + 1)], o: cwrong(r, 'Slow wave ' + (j + 1), [], o),
        w: 'Slow wave ' + (j + 1) + ' has the most action potentials (' + g.k[j] + '). More action potentials = a bigger contraction: they add up into one long contraction (slide 18).' };
    },
    'sw-sub': function (r) {
      var g = swMake(r, { n: 3 + Math.floor(r() * 2), sub: 1, thr: 1 }), j = g.k.indexOf(0);
      if (r() < 0.5) return { q: 'Why did slow wave ' + (j + 1) + ' fire no action potentials?', img: swPic(g), iw: g.W, ih: g.H,
        a: ['It did not reach threshold', 'did not reach threshold', 'below threshold', 'not reach threshold', 'subthreshold', 'didnt reach threshold', 'under threshold'],
        o: ['Nerves slowed down the slow-wave rate', 'Its K⁺ channels opened at the top', 'It was itself an action potential', 'The interstitial cells of Cajal stopped working'],
        x: ['nerves', 'slow wave rate', 'k channels', 'action potential itself', 'cajal stopped'],
        w: 'Action potentials fire only when the top of a slow wave reaches threshold (dashed line). Slow wave ' + (j + 1) + ' stays below it (slides 13, 18).' };
      return { q: 'Slow wave ' + (j + 1) + ' stays below threshold. According to slide 18, what contraction follows it?', img: swPic(g), iw: g.W, ih: g.H,
        a: ['A weak basal (tonic) contraction', 'weak basal contraction', 'weak tonic contraction', 'basal tonic contraction', 'weak contraction', 'tonic contraction', 'basal contraction'],
        o: ['A strong phasic contraction', 'A single twitch, as in skeletal muscle', 'Its strongest contraction', 'A mass movement'],
        x: ['strong', 'phasic', 'twitch', 'mass movement'],
        w: 'Slow wave below threshold: a weak basal (tonic) contraction. Slow wave + action potentials: a strong phasic contraction (slide 18).' };
    },
    'sw-rate': function (r) {
      var P = [[3, 'The stomach', ['stomach']], [12, 'The duodenum', ['duodenum']], [9, 'The ileum', ['ileum']]], p = cpick(r, P), g = swMake(r, { n: p[0], min: 1, keep: r() < 0.5 });
      if (r() < 0.75) return { q: 'This recording of gut smooth muscle lasts exactly 1 minute. From which part of the gut is it most likely to come?', img: swPic(g), iw: g.W, ih: g.H,
        a: [p[1]].concat(p[2]), o: cwrong(r, p[1], [], ['The stomach', 'The duodenum', 'The ileum', 'The oesophagus', 'The rectum']),
        w: 'Count the slow waves: ' + p[0] + ' in 1 minute. Stomach 3/min (lowest), ileum 9/min, duodenum 12/min (highest) (slide 15).' };
      return { q: 'This 1-minute recording comes from the ' + p[1].replace('The ', '') + '. What sets the rate of its slow waves?', img: swPic(g), iw: g.W, ih: g.H,
        a: ['The interstitial cells of Cajal', 'interstitial cells of cajal', 'cajal', 'icc', 'cells of cajal', 'pacemaker cells', 'interstitial cells'],
        o: ['The vagus nerve', 'Gastrin and motilin', 'The sympathetic ganglia', 'Meissner\'s plexus only'],
        x: ['vagus', 'gastrin', 'motilin', 'sympathetic', 'meissner'],
        w: 'Slow waves start in the interstitial cells of Cajal, in the myenteric plexus: the gut\'s pacemaker. Nerves and hormones don\'t change the slow-wave rate (slides 15–16).' };
    },
    'sw-shift': function (r) {
      var up = r() < 0.5, g = swMake(r, { n: 4, shift: up ? 1 : -1, thr: 1 }), A = up ? ['Acetylcholine', 'Stretch of the gut wall', 'Parasympathetic stimulation'] : ['Noradrenaline', 'Sympathetic stimulation'],
        B = up ? ['Noradrenaline', 'Sympathetic stimulation'] : ['Acetylcholine', 'Stretch of the gut wall', 'Parasympathetic stimulation'], a = cpick(r, A), k = Math.floor(r() * 3);
      if (k === 0) return { q: 'Something was given at the dashed line. After it, the resting potential ' + (up ? 'rises (depolarises) and more' : 'falls (hyperpolarises) and fewer') + ' action potentials fire. Which of these could it be?', img: swPic(g), iw: g.W, ih: g.H,
        a: [a, a.toLowerCase()], o: B.concat(['A hormone that speeds up the slow waves', 'Blocking the interstitial cells of Cajal']).slice(0, 4),
        w: 'Depolarisation (easier to contract): stretch, acetylcholine, parasympathetics. Hyperpolarisation (harder to contract): noradrenaline, sympathetics (slide 10).' };
      if (k === 1) return { q: 'Something was given at the dashed line. Look at the slow waves before and after it: did their rate change?', img: swPic(g), iw: g.W, ih: g.H,
        a: ['No: nerves and hormones change the action potentials, not the slow-wave rate', 'no', 'no change', 'same rate', 'did not change', 'unchanged'],
        o: ['Yes: the slow waves got faster', 'Yes: the slow waves got slower', 'Yes: the slow waves stopped', 'Yes: each slow wave became an action potential'],
        x: ['yes', 'faster', 'slower', 'stopped'],
        w: 'The slow-wave rate stays the same; only the number of action potentials (and the strength of contraction) changes. Nerves and hormones don\'t change the slow-wave rate (slide 16).' };
      return { q: 'Something was given at the dashed line. What happens to the contractions after it?', img: swPic(g), iw: g.W, ih: g.H,
        a: up ? ['They get stronger (more action potentials)', 'stronger', 'stronger contractions', 'increase', 'bigger contractions'] : ['They get weaker (fewer action potentials)', 'weaker', 'weaker contractions', 'decrease', 'smaller contractions'],
        o: [up ? 'They get weaker (fewer action potentials)' : 'They get stronger (more action potentials)', 'They get faster, because the slow waves speed up', 'They stop at once, because the slow waves stop', 'No change: contraction depends only on the slow waves'],
        x: up ? ['weaker', 'decrease'] : ['stronger', 'increase'],
        w: 'More action potentials = a bigger contraction (slide 18). The resting potential went ' + (up ? 'up (depolarised), so more spikes reach threshold' : 'down (hyperpolarised), so fewer spikes reach threshold') + ' (slide 10).' };
    },
    'sw-ion': function (r) {
      var g = swMake(r, { n: 1, ion: 1 }), L = [['A', 'Ca²⁺ channels open and Ca²⁺ goes in', ['calcium in', 'ca in', 'ca2 in', 'calcium influx', 'ca influx', 'calcium enters', 'ca channels open']],
        ['B', 'Ca²⁺ keeps going in (the plateau)', ['calcium in', 'ca in', 'calcium still in', 'ca still in', 'calcium influx', 'ca influx', 'plateau calcium']],
        ['C', 'K⁺ channels open and K⁺ goes out', ['potassium out', 'k out', 'potassium efflux', 'k efflux', 'potassium leaves', 'k channels open']]], k = Math.floor(r() * 3);
      return { q: 'A, B and C mark the three phases of one slow wave. Which ion movement causes phase ' + L[k][0] + '?', img: swPic(g), iw: g.W, ih: g.H,
        a: [L[k][1]].concat(L[k][2]), o: cwrong(r, L[k][1], [], ['Ca²⁺ channels open and Ca²⁺ goes in', 'Ca²⁺ keeps going in (the plateau)', 'K⁺ channels open and K⁺ goes out', 'Na⁺ channels open and Na⁺ goes in', 'K⁺ channels open and K⁺ goes in', 'Cl⁻ channels open and Cl⁻ goes out']),
        x: k === 2 ? ['calcium', 'ca in', 'sodium'] : ['potassium', 'k out', 'sodium'],
        w: 'A, depolarisation: Ca²⁺ channels open, Ca²⁺ in. B, plateau: Ca²⁺ still going in. C, repolarisation: K⁺ channels open, K⁺ out (slide 17).' };
    },
    'sw-label': function (r) {
      var g = swMake(r, { n: 3, ten: 1, lab: 1 }), L = [['P', 'A burst of action potentials (spike potentials)', ['action potentials', 'spike potentials', 'spikes', 'burst of action potentials', 'action potential']],
        ['S', 'A slow wave', ['slow wave', 'slow waves', 'basic electrical rhythm']], ['T', 'The tension (contraction) of the muscle', ['tension', 'contraction', 'muscle tension', 'mechanical activity']]], k = Math.floor(r() * 3);
      return { q: 'Electrical and mechanical activity of gut smooth muscle. What is marked ' + L[k][0] + '?', img: swPic(g), iw: g.W, ih: g.H,
        a: [L[k][1]].concat(L[k][2]), o: cwrong(r, L[k][1], [], ['A burst of action potentials (spike potentials)', 'A slow wave', 'The tension (contraction) of the muscle', 'The threshold', 'The resting membrane potential']),
        x: L.filter(function (e, j) { return j !== k; }).reduce(function (m, e) { return m.concat(e[2]); }, []),
        w: 'P: spike potentials, true action potentials through slow voltage-gated Ca²⁺ channels. S: the slow wave, 5–15 mV, from the interstitial cells of Cajal. T (dotted): the tension, which comes just after the electrical activity (slides 10, 13–14).' };
    },
    'sw-tension': function (r) {
      var g = swMake(r, { n: 3, ten: 1 });
      return { q: 'The dotted line is the tension of the muscle. How is it timed against the electrical activity?', img: swPic(g), iw: g.W, ih: g.H,
        a: ['It comes just after the action potentials', 'after the action potentials', 'after', 'follows the action potentials', 'just after', 'after the spikes', 'follows the spikes'],
        o: ['It comes before the slow wave starts', 'It peaks between the slow waves', 'It has nothing to do with the electrical activity', 'It follows the slow wave even without spikes, at full strength'],
        x: ['before', 'between', 'nothing to do'],
        w: 'The contraction comes after the electrical activity: the tension rises just after the burst of action potentials on top of each slow wave (slides 13–14).' };
    },

    /* ---------- GIT biochemistry prelab: liver function tests and bilirubin, new results each time ---------- */
    'lft-pattern': function (r) {
      var hep = r() < 0.5, en = cpick(r, ['AST', 'ALT']), f1 = hep ? cpick(r, [3, 4, 5, 6, 8]) : cpick(r, [1.25, 1.5]), f2 = hep ? cpick(r, [1.1, 1.25, 1.5]) : cpick(r, [2.5, 3, 4, 5]);
      var e = Math.round(40 * f1), p = Math.round(120 * f2), a = hep ? 'Hepatocellular injury' : 'Cholestatic injury';
      return { q: 'A patient\'s ' + en + ' is ' + e + ' IU/ml (normal up to 40) and ALP is ' + p + ' IU/ml (normal up to 120). Which pattern is this?',
        a: [a, hep ? 'hepatocellular' : 'cholestatic', hep ? 'hepatocellular damage' : 'cholestasis', hep ? 'liver cell injury' : 'bile duct injury'], o: cwrong(r, a, [hep ? 'Cholestatic injury' : 'Hepatocellular injury'], ['Bone disease', 'Haemolysis only', 'A normal liver', 'Myocardial infarction']),
        x: hep ? ['cholestatic', 'cholestasis'] : ['hepatocellular'],
        w: en + ' is ' + cnum(e / 40) + ' times its limit; ALP is ' + cnum(p / 120) + ' times its limit. ' + (hep ? 'AST and ALT rise more than ALP' : 'ALP rises more than AST and ALT') + ' = ' + a.toLowerCase() + '. Compare how many times above its own limit each one is, not the raw numbers (LFT slide 27).' };
    },
    'lft-alp': function (r) {
      var ex = r() < 0.5, f = ex ? cpick(r, [3.5, 4, 5, 6]) : cpick(r, [1.5, 2, 2.5]), p = Math.round(120 * f), a = ex ? 'Extrahepatic' : 'Intrahepatic';
      return { q: 'A patient with blocked bile flow has an ALP of ' + p + ' IU/ml (normal up to 120). Is the block more likely extrahepatic or intrahepatic?',
        a: [ex ? 'Extrahepatic (e.g. a stone or cancer of the head of the pancreas)' : 'Intrahepatic (e.g. cancer spreading in the liver)', a.toLowerCase(), a.toLowerCase() + ' obstruction', a.toLowerCase() + ' block'],
        o: [ex ? 'Intrahepatic (e.g. cancer spreading in the liver)' : 'Extrahepatic (e.g. a stone or cancer of the head of the pancreas)', 'Neither: this ALP is normal', 'Bone disease, not the liver', 'Haemolysis'],
        x: [ex ? 'intrahepatic' : 'extrahepatic', 'normal', 'bone'],
        w: 'ALP is ' + cnum(f) + ' times its limit. More than 3 times = extrahepatic block (a stone, cancer of the head of the pancreas); less than 3 times = intrahepatic (cancer spreading in the liver) (LFT slide 26).' };
    },
    'lft-bone': function (r) {
      var bone = r() < 0.5, p = Math.round(120 * cpick(r, [2, 2.5, 3, 4])), t = cpick(r, ['GGT', '5\' nucleotidase']);
      return { q: 'ALP is ' + p + ' IU/ml (normal up to 120) and ' + t + ' is ' + (bone ? 'normal' : 'high') + '. Where does the high ALP come from?',
        a: bone ? ['Bone', 'bone', 'bone disease', 'from bone'] : ['The liver (hepatobiliary)', 'liver', 'hepatobiliary', 'biliary', 'liver disease', 'bile ducts'],
        o: [bone ? 'The liver (hepatobiliary)' : 'Bone', 'The heart muscle', 'Haemolysed red cells', 'Skeletal muscle injury'],
        x: bone ? ['liver', 'hepatobiliary'] : ['bone'],
        w: '5\' nucleotidase and GGT stay normal in bone disease. High ALP + high GGT or 5NT = liver; high ALP + normal GGT and 5NT = bone (LFT slides 28–32).' };
    },
    'lft-vitk': function (r) {
      var ok = r() < 0.5, pt = cpick(r, [17, 18, 19, 20, 22, 24]), after = ok ? cpick(r, [12, 13]) : pt - cpick(r, [0, 1]);
      return { q: 'Prothrombin time is ' + pt + ' s (normal 12 s). After an injection of vitamin K it is ' + after + ' s. What does this mean?',
        a: ok ? ['Extrahepatic obstruction (the liver works; it only lacked vitamin K)', 'extrahepatic obstruction', 'obstruction', 'obstructive', 'biliary obstruction'] : ['Hepatic disease (the liver cannot make prothrombin)', 'hepatic disease', 'hepatocellular', 'liver disease', 'hepatocellular damage'],
        o: [ok ? 'Hepatic disease (the liver cannot make prothrombin)' : 'Extrahepatic obstruction (the liver works; it only lacked vitamin K)', 'A normal liver', 'Haemolytic jaundice', 'Bone disease'],
        x: ok ? ['hepatic disease', 'hepatocellular', 'liver disease'] : ['obstruction', 'obstructive', 'extrahepatic'],
        w: 'PT improves after vitamin K = extrahepatic obstruction: bile salts were missing, so vitamin K wasn\'t absorbed. PT doesn\'t improve = hepatic disease: the liver can\'t make prothrombin (LFT slides 16–19).' };
    },
    'lft-gal': function (r) {
      var sick = r() < 0.5, v = [], s = 0, i;
      for (i = 0; i < 4; i++) { v.push(sick ? 40 + Math.floor(r() * 9) * 5 : 15 + Math.floor(r() * 6) * 5); s += v[i]; }
      if (sick && s <= 160) { v[3] += 165 - s; s = 165; }
      if (!sick && s > 160) { v[3] -= s - 160; s = 160; }
      return { q: 'Galactose tolerance test: 40 g galactose by mouth, fasting. Blood galactose every half hour for 2 hours: ' + v.join(', ') + ' mg%. What is the galactose index, and what does it mean?',
        a: [s + ' mg%: ' + (sick ? 'liver disease' : 'normal'), String(s), s + ' mg', s + ' ' + (sick ? 'liver disease' : 'normal'), s + ' mg% ' + (sick ? 'liver disease' : 'normal')],
        o: cwrong(r, s + ' mg%: ' + (sick ? 'liver disease' : 'normal'), [s + ' mg%: ' + (sick ? 'normal' : 'liver disease'), Math.round(s / 4) + ' mg%: normal'], [s + 40, s - 40, Math.max.apply(null, v), 160].map(function (x) { return x + ' mg%: ' + (x > 160 ? 'liver disease' : 'normal'); })),
        w: 'The galactose index is the sum of the 4 readings: ' + v.join(' + ') + ' = ' + s + ' mg%. Normal ≤ 160 mg%; higher = liver disease (the sick liver can\'t turn galactose into glucose) (LFT slide 13).' };
    },
    'bili-calc': function (r) {
      var At = cpick(r, [0.05, 0.08, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4]), Ad = cpick(r, [0.01, 0.02, 0.03, 0.05, 0.1]), T = Math.round(At * 10.8 * 100) / 100, D = Math.round(Ad * 14.4 * 100) / 100, k = Math.floor(r() * 3);
      if (D >= T) { Ad = 0.01; D = 0.14; }
      var I = Math.round((T - D) * 100) / 100, md = function (x) { return cnum(x) + ' mg/dl'; };
      if (k === 0) return { q: 'Total bilirubin: the sample reads an absorbance of ' + At + ' at 578 nm against its blank. What is the total bilirubin?',
        a: [md(T), cnum(T)], o: cwrong(r, md(T), [md(At * 14.4), md(At * 1.08)], [T * 2, T / 2, At * 10, T + 1].map(md)),
        w: 'Total bilirubin (mg/dl) = absorbance at 578 nm × 10.8 = ' + At + ' × 10.8 = ' + cnum(T) + ' mg/dl. Normal 0.3–1.2; over 1.2 = hyperbilirubinaemia; over 2 = jaundice (Bilirubin slides 5–8, 14).' };
      if (k === 1) return { q: 'Direct bilirubin: the sample reads an absorbance of ' + Ad + ' at 546 nm against its blank. What is the direct bilirubin?',
        a: [md(D), cnum(D)], o: cwrong(r, md(D), [md(Ad * 10.8), md(Ad * 1.44)], [D * 2, D / 2, Ad * 100, D + 1].map(md)),
        w: 'Direct bilirubin (mg/dl) = absorbance at 546 nm × 14.4 = ' + Ad + ' × 14.4 = ' + cnum(D) + ' mg/dl. Normal direct: 0–0.3 mg/dl (Bilirubin slides 5–8, 14).' };
      return { q: 'Total bilirubin is ' + md(T) + ' and direct bilirubin is ' + md(D) + '. What is the indirect bilirubin?',
        a: [md(I), cnum(I)], o: cwrong(r, md(I), [md(T + D), md(D - T > 0 ? D - T : T / D)], [T, D, I * 2, I + 0.5].map(md)),
        w: 'Indirect (unconjugated) bilirubin is calculated: total − direct = ' + cnum(T) + ' − ' + cnum(D) + ' = ' + cnum(I) + ' mg/dl (Bilirubin slides 5–8, 14).' };
    },
    'jaundice-type': function (r) {
      var J = [['Haemolytic (prehepatic) jaundice', ['haemolytic', 'hemolytic', 'prehepatic', 'haemolytic jaundice', 'hemolytic jaundice', 'pre hepatic'],
          ['indirect bilirubin is high', 'there is no bilirubin in the urine', 'the stool is dark', 'urobilinogen in the urine is high and the urine darkens on standing', 'ALT and ALP are normal', 'there is anaemia']],
        ['Hepatic (hepatocellular) jaundice', ['hepatic', 'hepatocellular', 'hepatic jaundice', 'hepatocellular jaundice', 'liver cell'],
          ['both direct and indirect bilirubin are high', 'the urine is dark with bilirubin', 'the stool is pale', 'ALT and AST are high']],
        ['Obstructive (posthepatic) jaundice', ['obstructive', 'posthepatic', 'obstructive jaundice', 'cholestatic', 'post hepatic'],
          ['direct bilirubin is very high', 'the urine is dark with bilirubin', 'the stool is very pale', 'ALP is very high, with high 5\' nucleotidase and GGT', 'cholesterol and bile acids are high']]], k = Math.floor(r() * 3), c = cmix(r, J[k][2]).slice(0, 3), x = [], o = [];
      J.forEach(function (e, j) { if (j !== k) { o.push(e[0]); x = x.concat(e[1]); } });
      return { q: 'A jaundiced patient: ' + c.join(', ') + '. Which kind of jaundice is it?', a: [J[k][0]].concat(J[k][1]), o: o.concat(['No jaundice: these results are normal', 'Bone disease']), x: x,
        w: 'Haemolytic: indirect ↑, no bilirubin in the urine (acholuric), dark stool. Hepatic: both ↑, dark urine, pale stool, ALT and AST ↑. Obstructive: direct ↑↑, dark urine, very pale stool, ALP ↑↑ (Bilirubin slides 9–13).' };
    },
  };

  /* ---------- the slow-wave recordings drawn for the GIT physiology questions (an SVG picture, as a data: URL) ---------- */
  function swSum(a) { return a.reduce(function (m, x) { return m + x; }, 0); }
  function swInt(r, lo, hi) { return lo + Math.floor(r() * (hi - lo + 1)); }
  function swMake(r, o) {   // o.n waves; sub: one stays below threshold; uniq: one clear maximum; min: a 1-minute strip (keep: with spikes);
    var n = o.n, k = [], i, j, tries = 0;   // shift: +1/-1 resting potential half-way; thr: threshold line; ten: tension lane; lab: P/S/T; ion: A/B/C
    do {
      k = [];
      for (i = 0; i < n; i++) k.push(o.ion ? 0 : o.min ? (o.keep ? swInt(r, 1, 3) : 0) : swInt(r, 2, 7));
      if (o.sub) { j = Math.floor(r() * n); k[j] = 0; }
      if (o.shift) for (i = Math.floor(n / 2); i < n; i++) k[i] = o.shift > 0 ? Math.min(8, k[i - Math.floor(n / 2)] + swInt(r, 2, 3)) : swInt(r, 0, 1);
      if (o.shift && o.shift < 0) for (i = 0; i < Math.floor(n / 2); i++) k[i] = Math.max(k[i], 3);
      var mx = Math.max.apply(null, k), cnt = k.filter(function (x) { return x === mx; }).length;
    } while (o.uniq && cnt > 1 && ++tries < 40);
    return { o: o, k: k, W: 720, H: o.ten ? 360 : o.min ? 300 : 280 };
  }
  function swPic(g) {
    var o = g.o, W = g.W, H = g.H, n = g.k.length, x0 = 82, x1 = 700, yb = 196, yT = yb - 66, sw = (x1 - x0) / n, s = [], i, t;
    var f = function (v) { return v.toFixed(1); }, mid = x0 + sw * Math.floor(n / 2);
    function base(x) { var u = o.shift ? Math.max(0, Math.min(1, (x - mid) / 14)) : 0; return yb - 16 * (o.shift || 0) * u * u * (3 - 2 * u); }
    function hgt(i) { return o.ion ? 120 : g.k[i] ? (o.min ? 60 : 84) : o.min ? 52 : 46; }
    function crest(i, x) { var a = x0 + sw * (i + 0.14), b = x0 + sw * (i + 0.86), tt = (x - a) / (b - a); return tt <= 0 || tt >= 1 ? base(x) : base(x) - hgt(i) * Math.pow(Math.sin(Math.PI * tt), o.ion ? 0.4 : 0.85); }
    s.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" font-family="Arial, Helvetica, sans-serif">');
    s.push('<rect width="' + W + '" height="' + H + '" fill="#ffffff"/><rect x="1" y="1" width="' + (W - 2) + '" height="' + (H - 2) + '" fill="none" stroke="#c9ccd6" stroke-width="2"/>');
    var yEnd = o.ten ? yb + 120 : yb + (o.shift ? 26 : 10);
    s.push('<path d="M64 26V' + yEnd + 'H' + (x1 + 8) + '" fill="none" stroke="#222" stroke-width="2.5"/>');
    s.push('<text transform="translate(34 ' + (o.ten ? 110 : 112) + ') rotate(-90)" text-anchor="middle" font-size="15" fill="#222">' + (o.ten ? 'Voltage' : 'Membrane potential') + '</text>');
    s.push('<text x="' + (x1 - 4) + '" y="' + (o.ten ? yEnd + 22 : o.min ? yb + 26 : yb + (o.shift ? 74 : 62)) + '" text-anchor="end" font-size="14" fill="#444">Time →</text>');
    if (o.thr || o.shift) s.push('<path d="M' + x0 + ' ' + yT + 'H' + x1 + '" stroke="#d9472b" stroke-width="2" stroke-dasharray="9 6"/><text x="' + x1 + '" y="' + (yT - 7) + '" text-anchor="end" font-size="14" fill="#d9472b">Threshold</text>');
    if (o.shift) s.push('<path d="M' + f(mid) + ' 24V' + (yb + 24) + '" stroke="#555" stroke-width="2" stroke-dasharray="4 5"/><text x="' + f(mid + 6) + '" y="22" font-size="13" fill="#555">given here</text>');
    var d = 'M' + x0 + ' ' + f(base(x0));
    for (var x = x0 + 1.5; x <= x1 + 0.01; x += 1.5) { i = Math.min(n - 1, Math.floor((x - x0) / sw)); d += 'L' + f(x) + ' ' + f(crest(i, x)); }
    s.push('<path d="' + d + '" fill="none" stroke="#1d9bb2" stroke-width="4" stroke-linejoin="round"/>');
    for (i = 0; i < n; i++) {   // the spikes on top
      var c = x0 + sw * (i + 0.5), kk = g.k[i], sp = Math.min(11, sw * 0.56 / Math.max(kk, 1)), cy = yb + (o.shift ? 46 : 30);
      for (t = 0; t < kk; t++) { var xs = c + (t - (kk - 1) / 2) * sp, yc = crest(i, xs); s.push('<path d="M' + f(xs) + ' ' + f(yc - 2) + 'V' + f(yc - (o.min ? 24 : 36)) + '" stroke="#4b44c4" stroke-width="' + (sp < 8 ? 2.2 : 2.6) + '" stroke-linecap="round"/>'); }
      if (!o.min && !o.ion) s.push('<circle cx="' + f(c) + '" cy="' + cy + '" r="12" fill="#eef1f8" stroke="#8a90a6" stroke-width="1.5"/><text x="' + f(c) + '" y="' + (cy + 5) + '" text-anchor="middle" font-size="14" font-weight="700" fill="#333">' + (i + 1) + '</text>');
    }
    if (o.ten) {   // the tension lane: an arch just after each burst, bigger with more spikes
      var tb = yb + 112, td = 'M' + x0 + ' ' + tb;
      s.push('<text x="' + x0 + '" y="' + (yb + 54) + '" font-size="13" fill="#b86a00">Tension</text>');
      for (i = 0; i < n; i++) {
        var a2 = x0 + sw * (i + 0.26), b2 = x0 + sw * (i + 0.98), h2 = g.k[i] ? 14 + g.k[i] * 6 : 6;
        td += 'L' + f(a2) + ' ' + tb;
        for (t = 1; t <= 20; t++) { var x2 = a2 + (b2 - a2) * t / 20; td += 'L' + f(x2) + ' ' + f(tb - h2 * Math.sin(Math.PI * t / 20)); }
      }
      td += 'L' + x1 + ' ' + tb;
      s.push('<path d="' + td + '" fill="none" stroke="#f0a020" stroke-width="4" stroke-dasharray="3 5" stroke-linecap="round"/>');
    }
    if (o.lab) {
      var lab = function (x, y, L) { return '<text x="' + f(x) + '" y="' + f(y) + '" text-anchor="middle" font-size="22" font-weight="700" fill="#111" stroke="#fff" stroke-width="5" paint-order="stroke">' + L + '</text>'; };
      var c1 = x0 + sw * 1.5, c0 = x0 + sw * (0 + 0.25), c2 = x0 + sw * 2.62;
      s.push(lab(c1, crest(1, c1) - 46, 'P'), lab(c0 - 14, crest(0, c0) - 6, 'S'), lab(c2 + 26, yb + 112 - 26, 'T'));
    }
    if (o.ion) {
      var L = [[0.06, 'A', -24, 0], [0.5, 'B', 0, -18], [0.94, 'C', 24, 0]];
      L.forEach(function (e) {
        var xa = x0 + sw * (0.14 + 0.72 * e[0]), ya = crest(0, xa);
        s.push('<circle cx="' + f(xa) + '" cy="' + f(ya) + '" r="6" fill="#d9472b"/><text x="' + f(xa + e[2]) + '" y="' + f(ya + e[3] + 7) + '" text-anchor="middle" font-size="22" font-weight="700" fill="#111" stroke="#fff" stroke-width="5" paint-order="stroke">' + e[1] + '</text>');
      });
    }
    if (o.min) s.push('<path d="M' + x0 + ' ' + (yb + 44) + 'v-8M' + x0 + ' ' + (yb + 40) + 'H' + x1 + 'M' + x1 + ' ' + (yb + 44) + 'v-8" stroke="#333" stroke-width="2" fill="none"/><text x="' + ((x0 + x1) / 2) + '" y="' + (yb + 64) + '" text-anchor="middle" font-size="15" font-weight="700" fill="#333">1 minute</text>');
    s.push('</svg>');
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s.join(''));
  }
  function osrc(img) { return /^data:/.test(img || '') ? img : 'img/o/' + img; }   // an OSPE picture: a file in img/o, or one drawn here

  function renderQHome() {
    setBar(null);
    QBM = qb().mode || 'ebe';
    if (!qbReady()) return;
    var src = qbSrc(), h = '<section class="screen"><div class="hello"><span class="mono eyebrow">' + MOD.short + ' module · question bank</span><h1>Question bank</h1>' +
      '<p>' + (QBM === 'ospe' ? 'OSPE pictures with my arrows, ' + (MOD.ospeLong || 'the prelabs') + '. Answer with choices or by typing.' : 'Pick a subject, then one lecture or all of them together. Answer, check it, see why.') +
      ' Pass a level for its star; three stars complete a bank and open the next one. The banks never run out.</p></div>' +
      '<div class="qmode" role="group" aria-label="Exam"><button type="button" data-qmode="ebe"' + (QBM === 'ebe' ? ' class="on" aria-pressed="true"' : '') + '>EBE</button>' +
      '<button type="button" data-qmode="ospe"' + (QBM === 'ospe' ? ' class="on" aria-pressed="true"' : '') + '>OSPE</button></div><ul class="list">';
    bySubj(src).forEach(function (s, i) {
      var b = qbCurrent(s.id), ls = qbLecs(s.id), got = 0;
      ls.forEach(function (l) { got += qbCurrent(l.sc) ? 3 : qbStars(l.sc, 0); });
      h += '<li style="--i:' + i + '"><button class="tile" type="button" data-qsub="' + s.id + '" style="--sc:var(--s-' + s.id + ')">' +
        '<span class="badge">' + esc(badge(s.name)) + '</span><span class="t"><b>' + esc(s.name) + '</b><span>' + (ls.length > 1 ? ls.length + ' lectures' : 'Bank ' + (b + 1)) + ' · ' + s.qs.length + ' questions' +
        (b ? ' · ' + b + (ls.length > 1 ? ' mixed' : '') + (b === 1 ? ' bank' : ' banks') + ' completed' : '') + '</span></span>' +
        (ls.length > 1 ? '<span class="pct" aria-label="' + got + ' of ' + 3 * ls.length + ' lecture stars">★ ' + got + '/' + 3 * ls.length + '</span>' : starsHtml(qbStars(s.id, b))) + '</button></li>';
    });
    view.innerHTML = h + '</ul>' + (bankSize(src) ? '' : soonHtml(QBM === 'ospe' ? 'OSPE questions' : 'questions')) + '</section>';
  }
  function renderQLecs(e) {   // a subject: Lec 1, Lec 2, Lec 3… each with its own banks, then all of them mixed
    QBM = e.m || QBM;
    if (!qbReady()) return;
    var s = qbS(e.sid), ls = qbLecs(e.sid), run = qb().run;
    setBar(s.name, QBM === 'ospe' ? 'OSPE question bank' : 'Question bank');
    var row = function (sc, i, num, title, sub) {
      var b = qbCurrent(sc);
      return '<li style="--i:' + i + '"><button class="tile" type="button" data-qsc="' + esc(sc) + '"><span class="num">' + num + '</span><span class="t"><b>' + esc(title) + '</b><span>' + esc(sub) + ' · Bank ' + (b + 1) + '</span></span>' +
        starsHtml(qbStars(sc, b)) + '</button></li>';
    };
    var h = '<section class="screen" style="--sc:var(--s-' + e.sid + ')"><div class="subhead"><span class="mono eyebrow">' + (QBM === 'ospe' ? 'OSPE' : 'EBE') + ' question bank · ' + s.qs.length + ' questions</span>' +
      '<h1>' + esc(s.name) + '</h1><p>Practise one lecture, or all of them mixed.</p></div>';
    if (run && qbSid(run.sid) === e.sid && (run.m || 'ebe') === QBM) h += qbCont(run);
    h += '<ul class="list">';
    ls.forEach(function (l, i) { h += row(l.sc, i, l.n, l.name + ' · ' + l.title, l.size + ' questions'); });
    view.innerHTML = h + row(e.sid, ls.length, 'All', 'All lectures', s.qs.length + ' questions, mixed') + '</ul></section>';
  }
  function qbCont(run) {
    return '<button class="tile cont" type="button" data-qresume="1"><span class="num">▶</span><span class="t"><b>Continue ' + esc(qbLid(run.sid) && qbLec(run.sid) ? qbLec(run.sid).name + ' · ' : '') + 'Bank ' + (run.bank + 1) + ' · Level ' + run.lv + '</b><span>Question ' + (run.cur + 1) + ' of ' + run.ids.length + '</span></span><span class="go">›</span></button>';
  }
  function renderQSub(e) {
    QBM = e.m || QBM;
    if (!qbReady()) return;
    var lec = qbLid(e.sid) && qbLec(e.sid), size = qbSize(e.sid);
    setBar(qbName(e.sid), QBM === 'ospe' ? 'OSPE question bank' : 'Question bank');
    var cur = qbCurrent(e.sid), b = e.bank == null || e.bank > cur ? cur : e.bank, st = qbStars(e.sid, b), res = qbBanks(e.sid)[b] || [], run = qb().run;
    var h = '<section class="screen" style="--sc:var(--s-' + qbSid(e.sid) + ')"><div class="subhead"><span class="mono eyebrow">' + (QBM === 'ospe' ? 'OSPE' : 'EBE') + ' question bank · ' + esc(qbName(e.sid)) + '</span>' +
      (lec ? '<b class="qlec">' + esc(lec.title) + '</b>' : '') + '<h1>Bank ' + (b + 1) + ' ' + starsHtml(st) + '</h1><p>' + (st === 3 ? '<b class="qdone">Completed.</b> Replay a level, or go on to Bank ' + (cur + 1) + '.'
        : 'Get ' + Math.ceil(QB_PASS * size) + ' of ' + size + ' right to pass a level and earn its star. Three stars complete the bank and open Bank ' + (b + 2) + '.') + '</p></div>';
    if (run && run.sid === e.sid && (run.m || 'ebe') === QBM) h += qbCont(run);
    h += '<ul class="list">';
    [1, 2, 3].forEach(function (lv) {
      var open = qbOpen(e.sid, b, lv), best = res[lv - 1], ok = qbPassed(best);
      h += '<li style="--i:' + (lv - 1) + '"><button class="tile' + (open ? '' : ' locked') + '" type="button"' + (open ? ' data-qlv="' + e.sid + '|' + b + '|' + lv + '"' : ' disabled') + '>' +
        '<span class="num">' + (ok ? '★' : lv) + '</span><span class="t"><b>' + QB_LV[lv - 1] + '</b><span>' + size + ' questions' +
        (best != null ? ' · best ' + best + '%' : '') + (open ? '' : ' · pass level ' + (lv - 1) + ' first') + '</span></span><span class="pct">' + (ok ? '★' : open ? '›' : '🔒') + '</span></button></li>';
    });
    h += '</ul>';
    if (cur > 0) {   // every bank so far: replay a completed one
      h += '<h3 class="wpick">Banks</h3><div class="qbanks">';
      for (var k = 0; k <= cur; k++) h += '<button type="button" class="' + (k === b ? 'on' : '') + '" data-qbank="' + k + '">Bank ' + (k + 1) + ' ' + starsHtml(qbStars(e.sid, k)) + '</button>';
      h += '</div>';
    }
    h += qbSpots(e.sid, qbMiss(e.sid).filter(function (qi) { return qbHas(e.sid, qbS(e.sid).qs[qi]); }), 'Study more', 'Questions you got wrong and haven\'t got right since, by the slide that teaches them.');
    view.innerHTML = h + '</section>';
  }
  function qbStart(sid, b, lv) {
    var s = qbS(sid), one = qbLid(sid), ids = one ? qbPart(sid, b, lv) : qbBase(s, b, lv);
    var miss = one && qbIn(sid).length <= 3 * QB_N ? []   // a bank of this lecture already asks every question in it
      : qbMiss(sid).filter(function (qi) { return qbHas(sid, s.qs[qi]) && ids.indexOf(qi) < 0 && (s.qs[qi].lv || 1) === lv; });
    for (var k = 0; k < 3 && k < miss.length && ids.length > 3; k++) ids[ids.length - 1 - k] = miss[miss.length - 1 - k];   // your recent mistakes come back
    shuffle(ids);
    var seed = Date.now().toString(36);   // calculation questions draw their numbers from it
    qb().run = { m: QBM, sid: sid, bank: b, lv: lv, ids: ids, cur: 0, pick: -1, typed: '', checked: false, got: [], picks: [], typeds: [], seed: seed,
      perm: ids.map(function (qi, k) {   // the order the choices are shown in (OSPE: 0 is the answer)
        var q = oq(s.qs[qi], seed + ':' + k), p = (QBM === 'ospe' ? ochoices(q, qbSid(sid)) : q.o).map(function (o, j) { return j; });
        return q.f ? p : shuffle(p);
      }) };
    save();
    while (stack.length > 1 && top().t !== 'qsub') stack.pop();
    if (top().t === 'qsub') { top().sid = sid; top().bank = b; top().m = QBM; } else stack.push({ t: 'qsub', sid: sid, bank: b, m: QBM });
    go({ t: 'qplay' });
  }
  function qbTyping() { return QBM === 'ospe' && qb().otype === 'typed'; }
  function qbSeed(r, k, typed) { return r.seed + ':' + k + (typed ? ':t' : ''); }   // typing gets its own numbers, not the ones shown with choices
  function qbPerm(s, r, k) { return shuffle(ochoices(oq(s.qs[r.ids[k]], qbSeed(r, k)), qbSid(r.sid)).map(function (o, j) { return j; })); }
  function qbSwap(r) {   // switching between Choices and Typing: a different question, so neither form gives the other away
    var s = qbS(r.sid), cur = r.ids[r.cur], peek = r.peek || (r.peek = []);   // (a calculation just gets new numbers); false: nothing left to swap in
    if (!s.qs[cur] || s.qs[cur].gen) return true;
    if (peek.indexOf(cur) < 0) peek.push(cur);   // seen with its choices: not brought back in this run
    var pool = [];
    qbIn(r.sid).forEach(function (i) { if (r.ids.indexOf(i) < 0 && peek.indexOf(i) < 0) pool.push(i); });
    var same = pool.filter(function (i) { return (s.qs[i].lv || 1) === r.lv; }), pick = same.length ? same : pool;
    if (pick.length) { r.ids[r.cur] = pick[Math.floor(Math.random() * pick.length)]; r.perm[r.cur] = qbPerm(s, r, r.cur); return true; }
    for (var k = r.cur + 1; k < r.ids.length; k++) if (peek.indexOf(r.ids[k]) < 0) {   // a small bank: bring a later one forward
      r.ids[r.cur] = r.ids[k]; r.ids[k] = cur; r.perm[r.cur] = qbPerm(s, r, r.cur); r.perm[k] = qbPerm(s, r, k); return true;
    }
    return false;
  }
  function qbRight(r, q) {   // is the current answer right?
    if (r.m !== 'ospe') return r.perm[r.cur][r.pick] === q.a;
    return r.kind === 'typed' ? !!r.ov || typedOk(r.typed, q.a, owrong(q)) : r.perm[r.cur][r.pick] === 0;
  }
  function renderQPlay() {
    var r = qb().run;
    if (!r) { stack.pop(); render(false); return; }
    QBM = r.m || 'ebe';
    if (!qbReady()) return;
    if (!r.checked) r.kind = r.hold || (qbTyping() ? 'typed' : 'mcq');
    var s = qbS(r.sid), q = oq(s.qs[r.ids[r.cur]], qbSeed(r, r.cur, r.kind === 'typed')), perm = r.perm[r.cur], last = r.cur + 1 === r.ids.length, O = QBM === 'ospe';
    var typing = O && r.kind === 'typed', opts = O ? ochoices(q, qbSid(r.sid)) : q.o, ok = r.checked && qbRight(r, q);
    if (perm.length !== opts.length) perm = r.perm[r.cur] = shuffle(opts.map(function (o, j) { return j; }));   // a run saved before the bank changed
    setBar(qbName(r.sid), (O ? 'OSPE · ' : '') + 'Bank ' + (r.bank + 1) + ' · Level ' + r.lv);
    var h = '<section class="screen exam qplay" style="--sc:var(--s-' + qbSid(r.sid) + ')"><div class="xhead"><span class="mono">Question ' + (r.cur + 1) + ' of ' + r.ids.length + '</span>' +
      '<span class="xsub">' + r.got.filter(Boolean).length + ' right</span></div><div class="xbar"><i style="width:' + pct(r.cur + (r.checked ? 1 : 0), r.ids.length) + '%"></i></div>' +
      (O ? '<div class="otype" role="group" aria-label="Answer by"><span>Answer by</span><button type="button" data-otype="mcq"' + (!typing ? ' class="on"' : '') + (r.checked ? ' disabled' : '') + '>Choices</button>' +
        '<button type="button" data-otype="typed"' + (typing ? ' class="on"' : '') + (r.checked ? ' disabled' : '') + '>Typing</button></div>' + picHtml(q) : '') +
      (O && r.hold && !r.checked && r.hold !== (qbTyping() ? 'typed' : 'mcq') ? '<p class="xhint">No other question is left to swap in, so this one stays as it is. ' +
        (qbTyping() ? 'Typing' : 'Choices') + ' starts with the next question.</p>' : '') +
      '<h2 class="xq">' + esc(q.q) + '</h2>';
    h += hBarQ(r, q, typing, perm);
    if (typing) {
      h += '<input class="otyped' + (r.checked ? (ok ? ' right' : ' wrong') : '') + '" id="otyped" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type your answer, then Enter" value="' + esc(r.typed) + '"' + (r.checked ? ' disabled' : '') + '>';
    } else {
      h += '<div class="xopts" role="radiogroup" aria-label="Answers">';
      perm.forEach(function (k, j) {
        var right = O ? k === 0 : k === q.a;
        var cls = r.checked ? (right ? ' right' : j === r.pick ? ' wrong' : ' dim') : (j === r.pick ? ' on' : '');
        if (!r.checked && hOut(r, j)) cls += ' hx-out';
        h += '<button class="xopt' + cls + '" type="button" role="radio" aria-checked="' + (j === r.pick) + '" data-qpick="' + j + '"' + (r.checked || hOut(r, j) ? ' disabled' : '') + '>' +
          '<span class="k">' + ABC[j] + '</span><span>' + esc(opts[k]) + '</span></button>';
      });
      h += '</div>';
    }
    if (r.checked) {
      var w = qbWhere(q), ans = O ? q.a[0] : '';
      h += '<div class="qfeed ' + (ok ? 'ok' : 'no') + '" role="status"><b>' + (ok ? '✓ Right!' : O ? '✗ The answer is: ' + esc(ans) : '✗ Not quite: the answer is ' + ABC[perm.indexOf(q.a)] + '.') + '</b>' +
        (typing && ok && onorm(r.typed) !== onorm(ans) ? '<p class="mono">Full answer: ' + esc(ans) + '</p>' : '') + '<p>' + esc(q.w) + '</p>' +
        (typing && !ok ? '<button class="linkish" type="button" data-qov="1">My answer means the same: count it right</button><br>' : '') +
        (w ? '<button class="linkish" type="button" data-qcard="' + esc(w.lid + '|' + w.cid) + '">Read it: ' + esc(w.label) + '</button>' : '') + '</div>';
    }
    h += '<div class="xnav"><button class="btn big" type="button" data-qgo="1"' + (!r.checked && !typing && r.pick < 0 ? ' disabled' : '') + '>' + (!r.checked ? 'Check' : last ? 'See my result' : 'Next question →') + '</button></div>' +
      '<p class="xhint qkeys">' + (typing ? 'Type, then Enter to check; Enter again for the next question.' : 'Keys: 1–' + perm.length + ' or a–' + ABC[perm.length - 1] + ' to pick, Enter to check, Enter again for the next question.') + '</p></section>';
    view.innerHTML = h;
    var inp = $('otyped');
    if (inp && !r.checked) { inp.addEventListener('input', function () { r.typed = inp.value; }); try { inp.focus({ preventScroll: true }); } catch (e) {} }
  }
  function qbGo() {   // Check, then Next, then the result
    var r = qb().run;
    if (!r) return;
    QBM = r.m || 'ebe';
    var s = qbS(r.sid), qi = r.ids[r.cur], q = oq(s.qs[qi], qbSeed(r, r.cur, r.kind === 'typed')), inp = $('otyped');
    if (!r.checked) {
      if (inp) r.typed = inp.value;
      if (r.kind === 'typed' ? !r.typed.trim() : r.pick < 0) return;
      if (r.hsc === r.cur && !qbRight(r, q)) {   // a secret's Second chance: this try doesn't count, one more go
        r.hsc = -1; r.hscw = r.cur;
        if (r.kind !== 'typed') (r.hx || (r.hx = {}))[r.cur] = (r.hx[r.cur] || []).concat([r.pick]);
        r.pick = -1; r.typed = ''; save(); redraw(); return;
      }
      r.checked = true; r.picks[r.cur] = r.pick; r.typeds[r.cur] = r.kind === 'typed' ? r.typed : null;
      qbMark(r, qi, qbRight(r, q));
      save(); redraw('.xnav'); return;
    }
    if (r.cur + 1 < r.ids.length) { r.cur++; r.pick = -1; r.typed = ''; r.ov = false; r.checked = false; r.hold = null; save(); render(true); return; }
    var n = r.ids.length, got = r.got.filter(Boolean).length, p = Math.round(got / n * 100), banks = qbBanks(r.sid), res = banks[r.bank] || (banks[r.bank] = [null, null, null]);
    if (res[r.lv - 1] == null || p > res[r.lv - 1]) res[r.lv - 1] = p;
    hQbDone(got, n);
    qb().last = { m: r.m, sid: r.sid, bank: r.bank, lv: r.lv, p: p, got: got, n: n, ids: r.ids, perm: r.perm, picks: r.picks, typeds: r.typeds, res: r.got, seed: r.seed };
    if (RWON) {   // the level's reward and medal, paid here once (the result screen only shows them)
      var R = rwSync(), nowT = Date.now();
      RW.touchDay(R, nowT);
      qb().last.rw = rwGift(R, RW.claimQBank(R, { mode: r.m || 'ebe', sid: modK(r.sid), bank: r.bank, lv: r.lv, got: got, n: n, paidBanks: Math.max(1, Math.ceil(qbIn(r.sid).length / RW.CFG.QB_BANK_SIZE)), part: !!qbLid(r.sid), name: qbName(r.sid) }, nowT), nowT);
      qb().last.medal = RW.medal(R, 'qb', p); qb().last.cele = 1;
    }
    delete qb().run; save();
    stack[stack.length - 1] = { t: 'qdone' }; render(true);
  }
  function qbMark(r, qi, ok) {   // right: off the mistakes list; wrong: it comes back in later banks until you get it right
    var m = qbMiss(r.sid), at = m.indexOf(qi);
    hqQb(r, ok);
    r.got[r.cur] = ok ? 1 : 0;
    if (at >= 0) m.splice(at, 1);
    if (!ok) m.push(qi);
  }
  function renderQDone() {
    var L = qb().last;
    if (!L) { stack.pop(); render(false); return; }
    QBM = L.m || 'ebe';
    if (!qbReady()) return;
    var s = qbS(L.sid), pass = qbPassed(L.p), st = qbStars(L.sid, L.bank), done = st === 3, O = QBM === 'ospe', wrong = L.ids.filter(function (qi, i) { return !L.res[i]; });
    setBar(qbName(L.sid), (O ? 'OSPE · ' : '') + 'Bank ' + (L.bank + 1) + ' · Level ' + L.lv);
    var h = '<section class="screen" style="--sc:var(--s-' + qbSid(L.sid) + ')"><div class="qresult ' + (pass ? 'pass' : 'fail') + '"><span class="mono eyebrow">' + esc(qbLid(L.sid) && qbLec(L.sid) ? qbLec(L.sid).name + ' · ' : '') + 'Bank ' + (L.bank + 1) + ' · ' + QB_LV[L.lv - 1] + '</span>' +
      '<b class="big">' + L.got + ' / ' + L.n + '</b><p>' + (done ? '<b class="qdone">Bank ' + (L.bank + 1) + ' completed!</b> ' + starsHtml(3) + '<br>Bank ' + (L.bank + 2) + ' is open.'
        : pass ? '★ Level passed! ' + starsHtml(st) : 'Not passed yet: you need ' + Math.ceil(QB_PASS * L.n) + ' of ' + L.n + '.') + '</p></div>';
    h += rwBox(L.rw, L.medal, 'qb');
    h += wrong.length ? qbSpots(L.sid, wrong, 'Study more', 'Go to the slide that teaches each one you got wrong.') : '<p class="xhint">All right. Nothing to review.</p>';
    if (wrong.length) {
      h += '<details class="qmist"><summary>Your mistakes (' + wrong.length + ')</summary>';
      L.ids.forEach(function (qi, i) {
        if (L.res[i]) return;
        var q = oq(s.qs[qi], L.seed + ':' + i + (L.typeds[i] != null ? ':t' : '')), yours = O ? (L.typeds[i] != null ? L.typeds[i] : ochoices(q, qbSid(L.sid))[L.perm[i][L.picks[i]]]) : q.o[L.perm[i][L.picks[i]]];
        h += '<div class="qm"><p><b>' + esc(q.q) + '</b></p><p class="no">You: ' + esc(yours || '(nothing)') + '</p><p class="ok">Answer: ' + esc(O ? q.a[0] : q.o[q.a]) + '</p></div>';
      });
      h += '</details>';
    }
    var next = done ? [L.bank + 1, 1] : pass && L.lv < 3 ? [L.bank, L.lv + 1] : null;
    h += '<div class="xacts">' + (next ? '<button class="btn big" type="button" data-qlv="' + L.sid + '|' + next[0] + '|' + next[1] + '">' + (next[1] === 1 ? 'Start Bank ' + (next[0] + 1) : 'Next: Level ' + next[1]) + '</button>' : '') +
      '<button class="btn' + (next ? ' ghost' : ' big') + '" type="button" data-qlv="' + L.sid + '|' + L.bank + '|' + L.lv + '">Try this level again</button>' +
      '<button class="btn ghost" type="button" data-qback="1">Back to the levels</button></div></section>';
    view.innerHTML = h;
    if (L.cele) { delete L.cele; save(); celebrate('qb', L.rw, L.medal); }
  }
  function qbClick(t) {
    var el, r = store.qb && store.qb.run;
    if (t.closest('[data-opic]') && picQ) { openLb(osrc(picQ.img), picQ.iw, picQ.ih, arrowsSvg(picQ)); return true; }
    if ((el = t.closest('[data-qmode]'))) { qb().mode = QBM = el.getAttribute('data-qmode'); save(); render(false); return true; }
    if ((el = t.closest('[data-qsub]'))) { var qs = el.getAttribute('data-qsub'); go({ t: qbLecs(qs).length > 1 ? 'qlecs' : 'qsub', sid: qs, m: QBM }); return true; }
    if ((el = t.closest('[data-qsc]'))) { go({ t: 'qsub', sid: el.getAttribute('data-qsc'), m: QBM }); return true; }
    if ((el = t.closest('[data-qlv]'))) { var p = el.getAttribute('data-qlv').split('|'); qbStart(p[0], +p[1], +p[2]); return true; }
    if ((el = t.closest('[data-qbank]'))) { top().bank = +el.getAttribute('data-qbank'); redraw(); return true; }
    if (t.closest('[data-qresume]')) { go({ t: 'qplay' }); return true; }
    if ((el = t.closest('[data-otype]'))) {
      if (r && !r.checked) { var nk = el.getAttribute('data-otype'), want = nk === 'typed' ? 'typed' : 'mcq'; QBM = r.m || QBM;
        if (r.hold && r.hold === want) r.hold = null; else if (want !== r.kind && !qbSwap(r)) r.hold = r.kind;
        qb().otype = nk; r.pick = -1; r.typed = ''; save(); redraw(); }
      return true;
    }
    if ((el = t.closest('[data-qpick]'))) { if (r && !r.checked) { r.pick = +el.getAttribute('data-qpick'); save(); redraw(); } return true; }
    if (t.closest('[data-qov]')) {   // the typed answer meant the same: count it
      if (r && r.checked && !r.got[r.cur]) { r.ov = true; QBM = r.m; qbMark(r, r.ids[r.cur], true); save(); redraw(); }
      return true;
    }
    if (t.closest('[data-qgo]')) { qbGo(); return true; }
    if ((el = t.closest('[data-qcard]'))) {   // a lecture, at the card; back returns here
      var c = el.getAttribute('data-qcard').split('|');
      top().y = window.scrollY; stack.push({ t: 'lecture', lid: c[0], card: c[1] || undefined }); render(true); return true;
    }
    if (t.closest('[data-qback]')) { back(); return true; }
    return false;
  }
  function qbKey(e) {   // 1–5 or a–e picks, Enter checks, Enter again goes on (typing: Enter only)
    var r = store.qb && store.qb.run;
    if (tab !== 'qbank' || top().t !== 'qplay' || !r) return false;
    if (e.key === 'Enter' && (!e.target.closest || !e.target.closest('textarea'))) { qbGo(); return true; }
    if (e.target.closest && e.target.closest('input,textarea')) return false;
    if (r.kind === 'typed') return false;
    var k = e.key.toLowerCase(), n = r.perm[r.cur].length, j = /^[1-9]$/.test(k) ? +k - 1 : /^[a-e]$/.test(k) ? k.charCodeAt(0) - 97 : -1;
    if (j >= 0) { if (j < n && !r.checked && !hOut(r, j)) { r.pick = j; save(); redraw(); } return true; }
    return false;
  }

  /* ---------- Exams tab: the EBE exam and the OSPE exam ---------- */
  function renderExams() {
    setBar(null);
    var ex = store.exam, ox = store.oex, h = '<section class="screen"><div class="hello"><span class="mono eyebrow">' + MOD.short + ' module · mock exams</span><h1>Exams</h1><p>Full mock exams like the real ones. The score and the explanations come at the end.</p></div><ul class="list">';
    h += '<li style="--i:0"><button class="tile" type="button" data-exopen="ebe" style="--sc:var(--hema)"><span class="badge">EB</span><span class="t"><b>EBE exam</b><span>' +
      (ex && !ex.done && !ex.cx ? 'In progress · ' + answered(ex) + ' of ' + ex.qs.length + ' answered' : (window.EXAM_TOTAL || '') + ' text MCQs, one mark each') + '</span></span><span class="go">›</span></button></li>';
    var oldO = ox && !ox.done && !ox.st;   // an OSPE in progress from before the new structure: its settings (switch to the new one) sit beside it
    h += '<li style="--i:1"' + (oldO ? ' class="exrow"' : '') + '><button class="tile" type="button" data-exopen="ospe" style="--sc:var(--eosin)"><span class="badge">OS</span><span class="t"><b>OSPE exam</b><span>' +
      (ox && !ox.done ? 'In progress · question ' + (ox.cur + 1) + ' of ' + oSt(ox).length : (MOD.ospe || 'Pictures and prelabs') + ' · all written, or half MCQ') + '</span></span><span class="go">›</span></button>' +
      (oldO ? '<button class="exset" type="button" data-osettings="1" aria-label="OSPE settings" title="OSPE settings">⚙</button>' : '') + '</li>';
    h += '<li style="--i:2"><button class="tile" type="button" data-exopen="custom" style="--sc:var(--s-histo, var(--hema))"><span class="badge">CU</span><span class="t"><b>Custom exam</b><span>' +
      (ex && !ex.done && ex.cx ? 'In progress · ' + answered(ex) + ' of ' + ex.qs.length + ' answered' : 'Your own numbers: how many questions, and how many from each subject') + '</span></span><span class="go">›</span></button></li>';
    view.innerHTML = h + '</ul></section>';
  }
  function ospeReady() { return needJs('ospe.js', 'ospe', function () { if (top().t === 'oexam') render(false); }); }
  function oSub(sid) { var a = window.OSPE || []; for (var i = 0; i < a.length; i++) if (a[i].id === sid) return a[i]; return { id: sid, name: sid, qs: [] }; }
  function renderOExam() {
    var v = top().v || 'intro';
    setBar('OSPE exam', '' + MOD.short + ' module · mock exam');
    if (!ospeReady()) return;
    if (v === 'q' && store.oex && !store.oex.done) { drawOQ(); oAskNew(); return; }
    if (v === 'result' && store.oex && store.oex.done) return drawOResult();
    if (v === 'review' && store.oex && store.oex.done) return drawOReview();
    var ox = store.oex, total = 0, h = '<section class="screen exam"><div class="subhead" style="--sc:var(--eosin)"><span class="mono eyebrow">Mock exam · OSPE</span><h1>OSPE exam</h1>' +
      '<p>Question by question: pictures with arrows, ' + (MOD.ospeLong || 'the prelabs') + '. Some questions have parts (1a, 1b, 1c), one mark each. Choose how you want to answer.</p></div><h3 class="wpick">Marks</h3><div class="blueprint">';
    window.OSPE.forEach(function (s) { var n = oMarks(s); total += n; h += '<span style="--sc:var(--s-' + s.id + ')"><b>' + esc(s.name) + '</b><i>' + n + '</i></span>'; });
    h += '<span class="sum"><b>Total</b><i>' + total + '</i></span></div><h3 class="wpick">How do you want to answer?</h3>';
    if (ox && !ox.done) h += '<div class="xacts"><button class="btn big" type="button" data-oresume="1">Continue: question ' + (ox.cur + 1) + ' of ' + oSt(ox).length + '</button></div><h3 class="wpick">Or start a new one</h3>';
    h += '<div class="omodes"><button class="omode" type="button" data-onew="written"><b>All written</b><span>Type every answer, like the real OSPE.</span></button>' +
      '<button class="omode" type="button" data-onew="mix"><b>50 / 50</b><span>Half MCQs, half written.</span></button></div>' +
      ((store.oexLog || []).length ? '<p class="xhint">Your last OSPE: ' + store.oexLog[store.oexLog.length - 1].got + ' / ' + store.oexLog[store.oexLog.length - 1].total + '.</p>' +
        (ox && ox.done ? '<div class="xacts"><button class="btn ghost big" type="button" data-oreview="1">Review my last OSPE</button></div>' : '') : '') + '</section>';
    view.innerHTML = h;
  }
  /* The OSPE's marks per subject come from content/ospe-q (front matter "marks"); each mark is one part. Written questions
     are a mix, different each exam: some single, some with 2 parts (1a, 1b), and in the subjects with "parts: 4"
     (physiology, anatomy, microbiology) also 3 or 4 parts. Parts go together on the same picture when they can, else on
     the same topic (subjects with "mix: groups" take one part from each topic in turn), and never so that one part gives
     away another's answer. In the 50/50 mode half the marks are MCQs, one mark each. */
  function oSizes(n, most) {   // n marks as questions of 1 to `most` parts (2 marks: one question of 2 parts, or two single ones)
    var a = [];
    while (n > 0) { var k = 1 + Math.floor(Math.random() * Math.min(most, n)); a.push(k); n -= k; }
    return a;
  }
  function oMarks(s) { return Math.min(s.marks || s.stations || 2, s.qs.length); }
  function oLeak(x, y) {   // would one question give away the other's answer? ("Name the layer at arrow 4" gives away "Arrow 4")
    function gives(p, q) { var t = ' ' + onorm(q.q) + ' '; return (p.a || []).some(function (a) { var n = onorm(a); return n.length >= 4 && t.indexOf(' ' + n + ' ') >= 0; }); }
    return gives(x, y) || gives(y, x);
  }
  function oPlan(s, seen) {   // one subject's questions for a new exam: [[i, i, i], [i, i], …] (indexes into s.qs)
    var order = s.qs.map(function (q, i) { return i; }), rank = {}, used = {}, gUsed = {}, out = [], pics = {}, groups = {};
    shuffle(order);
    order.sort(function (a, b) { return (seen[s.id + ':' + a] || 0) - (seen[s.id + ':' + b] || 0); });   // the ones you have seen least first
    order.forEach(function (i, k) { rank[i] = k; var q = s.qs[i], g = q.g || 0; (groups[g] || (groups[g] = [])).push(i); if (q.img) (pics[q.img] || (pics[q.img] = [])).push(i); });
    var gOf = function (i) { return s.qs[i].g || 0; }, ok = function (i, got) { return !used[i] && got.indexOf(i) < 0 && got.every(function (j) { return !oLeak(s.qs[i], s.qs[j]); }); };
    var picL = Object.keys(pics).map(function (k) { return pics[k]; }), groupL = Object.keys(groups).map(function (k) { return groups[k]; });
    oSizes(oMarks(s), s.parts || 2).forEach(function (k) {
      // the best list that gives k parts: its topic used least in this exam, then one picture, then the least-seen question
      var cands = (k > 1 ? picL.map(function (L) { return [L, 0]; }) : []).concat(s.mix ? [] : groupL.map(function (L) { return [L, 1]; })), got = null, key = null;
      cands.forEach(function (c) {
        var g = []; c[0].forEach(function (i) { if (g.length < k && ok(i, g)) g.push(i); });
        if (g.length < k) return;
        var kk = [gUsed[gOf(g[0])] || 0, c[1], rank[g[0]]];
        if (!key || kk[0] < key[0] || (kk[0] === key[0] && (kk[1] < key[1] || (kk[1] === key[1] && kk[2] < key[2])))) { key = kk; got = g; }
      });
      if (!got) {   // one part from each topic in turn (the least used first)
        got = [];
        var gl = groupL.slice().sort(function (a, b) { return (gUsed[gOf(a[0])] || 0) - (gUsed[gOf(b[0])] || 0) || rank[a[0]] - rank[b[0]]; });
        for (var more = true; more && got.length < k;) {
          more = false;
          gl.forEach(function (L) { if (got.length >= k) return; for (var x = 0; x < L.length; x++) if (ok(L[x], got)) { got.push(L[x]); more = true; return; } });
        }
        order.forEach(function (i) { if (got.length < k && !used[i] && got.indexOf(i) < 0) got.push(i); });   // last resort
      }
      got.sort(function (a, b) { return a - b; });   // the bank's order: naming the structure comes before the questions about it
      got.forEach(function (i) { used[i] = 1; gUsed[gOf(i)] = (gUsed[gOf(i)] || 0) + 1; });
      if (got.length) out.push(got);
    });
    return out;
  }
  function newOExam(mode) {
    var seen = store.oseen || (store.oseen = {}), st = [];   // st: the numbered questions, each a list of parts {s, i}
    window.OSPE.forEach(function (s) {
      oPlan(s, seen).forEach(function (L) { st.push(L.map(function (i) { seen[s.id + ':' + i] = (seen[s.id + ':' + i] || 0) + 1; return { s: s.id, i: i }; })); });
    });
    if (mode !== 'written') {   // 50/50: about half the marks are MCQs (a question picked for MCQs becomes one MCQ per part)
      var marks = st.reduce(function (m, L) { return m + L.length; }, 0), want = Math.floor(marks / 2), got = 0, k, flat = [];
      shuffle(st.map(function (L, j) { return j; })).forEach(function (j) { if (got + st[j].length <= want) { st[j].mcq = 1; got += st[j].length; } });
      for (k = st.length - 1; k >= 0 && got < want; k--) if (!st[k].mcq && st[k].length > 1) { var one = [st[k].pop()]; one.mcq = 1; st.splice(k + 1, 0, one); got++; k++; }
      st.forEach(function (L) { if (L.mcq) L.forEach(function (p) { var o = [p]; o.mcq = 1; flat.push(o); }); else flat.push(L); });
      st = flat;
    }
    var qs = [], idx = [], t0 = Date.now().toString(36);
    st.forEach(function (L) {
      idx.push(L.map(function (p) {
        p.seed = t0 + ':' + qs.length;
        var item = oq(oSub(p.s).qs[p.i], p.seed);
        p.kind = L.mcq ? 'mcq' : 'typed';
        p.perm = shuffle(ochoices(item, p.s).map(function (o, j) { return j; }));
        p.pick = -1; p.typed = ''; p.ov = false;
        qs.push(p); return qs.length - 1;
      }));
    });
    store.oex = { v: 2, mode: mode, qs: qs, st: idx, cur: 0, done: false };
    save();
  }
  function oSt(ox) { return ox.st || ox.qs.map(function (q, i) { return [i]; }); }
  function oAskNew() {   // an OSPE started before the new structure (v2.19): once, offer to switch to a new one in the new structure
    var ox = store.oex;
    if (!ox || ox.done || ox.st || ox.askedNew) return;
    ox.askedNew = 1; save();
    queueSheet(function () {
      if (store.oex !== ox || ox.done) return;
      sheet('OSPE exam', 'New exam structure', '<p>The OSPE now has 27 marks: physiology 7, anatomy 5, microbiology 5 and 2 for every other subject, and some questions have parts (1a, 1b…).</p>' +
        '<p>Your OSPE in progress is from before (question ' + (ox.cur + 1) + ' of ' + ox.qs.length + ', ' + oAnswered(ox) + ' answered). Switch to a new OSPE in the new structure, or keep going with this one?</p>' +
        '<p class="xhint">You’re only asked once.</p>', [['Switch to the new structure', 'data-onewst'], ['Keep my exam', 'data-wnok']]);
      var w = lastSheet(), b = w && w.querySelector('[data-onewst]');
      if (b) b.addEventListener('click', function () {
        if (w.parentNode) w.parentNode.removeChild(w); setTimeout(nextSheet, 350);
        newOExam(ox.mode);
        if (top().t === 'oexam') { top().v = 'q'; render(true); }
      });
    });
  }   // the numbered questions (lists of parts); an exam started before had one part each
  function oDone(q) { return q.kind === 'typed' ? !!q.typed.trim() : q.pick >= 0; }
  function oAnswered(ox) { return ox.qs.filter(oDone).length; }
  function oItem(q) { return oq(oSub(q.s).qs[q.i], q.seed); }
  function oLab(L, k, j) { return (k + 1) + (L.length > 1 ? 'abcdef'.charAt(j) : ''); }
  function oPics(items) {   // what to show for one question's parts: pic[j] = the picture above part j (or null), q[j] = its wording
    var q = items.map(function (x) { return x.q; }), pic = [], prev = '';
    if (items.length > 1 && items.every(function (x) { return x.img && x.img === items[0].img && (x.ar || []).length === 1 && !x.ar[0][4] && /\bthe arrow\b/i.test(x.q); })) {
      var ar = [], keys = [], num = [];   // the same picture with one arrow each: one picture, the arrows numbered 1, 2, 3
      items.forEach(function (x) { var a = x.ar[0], key = a.slice(0, 4).join(','), at = keys.indexOf(key); if (at < 0) { at = keys.length; keys.push(key); ar.push([a[0], a[1], a[2], a[3], '']); } num.push(at + 1); });
      if (ar.length > 1) {
        ar.forEach(function (a, n) { a[4] = String(n + 1); });
        q = items.map(function (x, j) { return x.q.replace(/\bthe arrow\b/gi, function (m) { return (m.charAt(0) === 'T' ? 'Arrow ' : 'arrow ') + num[j]; }); });
      }
      return { q: q, pic: items.map(function (x, j) { return j ? null : { img: x.img, iw: x.iw, ih: x.ih, ar: ar }; }) };
    }
    items.forEach(function (x) { var key = x.img ? x.img + JSON.stringify(x.ar || []) : ''; pic.push(key && key !== prev ? x : null); if (key) prev = key; });   // a picture once, until it changes
    return { q: q, pic: pic };
  }
  function oRight(q) { var item = oq(oSub(q.s).qs[q.i], q.seed); return q.kind === 'typed' ? q.ov || typedOk(q.typed, item.a, owrong(item)) : q.perm[q.pick] === 0; }
  function drawOQ(confirming) {
    var ox = store.oex, S = oSt(ox), k = ox.cur, L = S[k], n = S.length, M = ox.qs.length, q0 = ox.qs[L[0]], sub = oSub(q0.s), typed = q0.kind === 'typed', many = L.length > 1;
    var items = L.map(function (pi) { return oItem(ox.qs[pi]); }), P = oPics(items), blank = M - oAnswered(ox);
    picQ = null; picAt = [];
    var h = '<section class="screen exam" style="--sc:var(--s-' + q0.s + ')"><div class="xhead"><span class="mono">Question ' + (k + 1) + ' of ' + n + '</span><span class="xsub">' + esc(sub.name) + ' · ' + (typed ? 'written' : 'MCQ') + ' · ' + L.length + (many ? ' marks' : ' mark') + '</span></div>' +
      '<div class="xbar"><i style="width:' + pct(M - blank, M) + '%"></i></div>';
    L.forEach(function (pi, j) {
      var q = ox.qs[pi];
      if (P.pic[j]) h += picHtml(P.pic[j], true);
      h += '<h2 class="xq">' + (many ? '<span class="xpart">' + oLab(L, k, j) + '</span>' : '') + esc(P.q[j]) + '</h2>';
      if (q.kind === 'typed') { h += '<input class="otyped" data-opart="' + pi + '" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + (many ? 'Your answer to ' + oLab(L, k, j) : 'Your answer') + '" value="' + esc(q.typed) + '">'; return; }
      var opts = ochoices(items[j], q.s);
      if (q.perm.length !== opts.length) { q.perm = shuffle(opts.map(function (o, x) { return x; })); q.pick = -1; }   // an exam saved before the bank changed
      h += '<div class="xopts" role="radiogroup" aria-label="Answers">';
      q.perm.forEach(function (o, x) { h += '<button class="xopt' + (q.pick === x ? ' on' : '') + '" type="button" role="radio" aria-checked="' + (q.pick === x) + '" data-opick="' + x + '"><span class="k">' + ABC[x] + '</span><span>' + esc(opts[o]) + '</span></button>'; });
      h += '</div>';
    });
    h += '<div class="xnav"><button class="btn ghost" type="button" data-ostep="-1"' + (k ? '' : ' disabled') + '>← Previous</button>' +
      (k < n - 1 ? '<button class="btn" type="button" data-ostep="1">Next →</button>' : '<button class="btn" type="button" data-ofinish="1">Finish exam</button>') + '</div>';
    if (confirming) h += '<div class="xconfirm" role="alert"><p><b>' + blank + (blank === 1 ? ' answer is' : ' answers are') + ' still blank.</b> Blank answers score zero.</p><div class="xnav"><button class="btn" type="button" data-ofinish="2">Finish anyway</button></div></div>';
    h += '<div class="xgrid" aria-label="Jump to a question">';
    S.forEach(function (L2, j) { h += '<button type="button" class="' + (L2.every(function (pi) { return oDone(ox.qs[pi]); }) ? 'a' : '') + (j === k ? ' cur' : '') + '" data-ogo="' + j + '">' + (j + 1) + '</button>'; });
    h += '</div><p class="xhint">' + (M - blank) + ' of ' + M + ' marks answered. ' + (typed ? (many ? 'Enter goes to the next part, then the next question.' : 'Enter for the next question.') : 'Keys: a–' + ABC[q0.perm.length - 1] + ' or 1–' + q0.perm.length + ', Enter for next.') + '</p>' +
      (k < n - 1 ? '<button class="btn ghost" type="button" data-ofinish="1">Finish and see my score</button>' : '') + '</section>';
    view.innerHTML = h;
    var ins = Array.prototype.slice.call(view.querySelectorAll('input[data-opart]'));
    ins.forEach(function (inp) { inp.addEventListener('input', function () { ox.qs[+inp.getAttribute('data-opart')].typed = inp.value; save(); }); });
    var first = ins.filter(function (x) { return !x.value.trim(); })[0] || ins[0];
    if (first) try { first.focus({ preventScroll: true }); } catch (e) {}
  }
  function goO(k) { var ox = store.oex; ox.cur = Math.max(0, Math.min(oSt(ox).length - 1, k)); save(); drawOQ(); window.scrollTo(0, 0); }
  function finishO(force) {
    var ox = store.oex;
    if (!force && oAnswered(ox) < ox.qs.length) { drawOQ(true); return; }
    ox.done = true;
    var lastO = oScore(true);
    if (RWON) {   // the exam's reward and medal, paid here once (a later "count it right" doesn't pay again)
      var R = rwSync(), nowT = Date.now();
      RW.touchDay(R, nowT);
      ox.rw = rwGift(R, RW.claimExam(R, { type: ox.mode === 'written' ? 'ospe-written' : 'ospe-mix', got: lastO.got, n: lastO.total, answered: oAnswered(ox), name: 'OSPE' }, nowT), nowT);
      ox.medal = ox.rw.reason === 'blank' ? '' : RW.medal(R, 'exam', ox.rw.pct); ox.cele = 1; save();
    }
    top().v = 'result'; render(true);
  }
  function oScore(log) {   // the score (again after "count it right"), by subject
    var ox = store.oex, got = 0, by = {};
    ox.qs.forEach(function (q) { var ok = oRight(q), b = by[q.s] || (by[q.s] = [0, 0]); b[1]++; if (ok) { got++; b[0]++; } });
    var r = { got: got, total: ox.qs.length, by: by, mode: ox.mode, at: Date.now() }, L = store.oexLog || (store.oexLog = []);
    if (log) L.push(r); else if (L.length) L[L.length - 1] = r;
    save();
    return r;
  }
  function drawOResult() {
    var r = (store.oexLog || [])[store.oexLog.length - 1] || oScore(true), p = pct(r.got, r.total), wrong = r.total - r.got;
    var h = '<section class="screen exam"><div class="xscore"><span class="mono">OSPE · ' + (r.mode === 'written' ? 'all written' : '50 / 50') + '</span><b>' + r.got + '<small> / ' + r.total + '</small></b><span class="pctl">' + p + '%</span>' +
      '<p>' + (p >= 85 ? 'Excellent. You are ready.' : p >= 70 ? 'Good work. Review the ones you missed.' : 'Go over the review, revise those slides, and try a new one.') + '</p></div>' + rwBox(store.oex && store.oex.rw, store.oex && store.oex.medal, 'exam') + '<div class="xsubs"><h3>By subject</h3>';
    window.OSPE.forEach(function (s) {
      var b = r.by[s.id]; if (!b) return;
      h += '<div class="row" style="--sc:var(--s-' + s.id + ')"><span>' + esc(s.name) + '</span><span class="m"><i style="width:' + pct(b[0], b[1]) + '%"></i></span><b>' + b[0] + ' / ' + b[1] + '</b></div>';
    });
    h += '</div><div class="xacts">' + (wrong ? '<button class="btn big" type="button" data-oreview="1">Review my answers (' + wrong + ' wrong)</button>' : '<button class="btn big" type="button" data-oreview="1">Review my answers</button>') +
      '<button class="btn ghost big" type="button" data-onew="' + r.mode + '">Start a new OSPE</button></div></section>';
    view.innerHTML = h;
    var ox = store.oex;
    if (ox && ox.cele) { delete ox.cele; save(); celebrate('exam', ox.rw, ox.medal); }
  }
  function drawOReview() {
    var ox = store.oex, S = oSt(ox), h = '<section class="screen exam"><div class="subhead" style="--sc:var(--eosin)"><span class="mono eyebrow">OSPE · review</span><h1>Your answers</h1>' +
      '<p>For a written answer marked wrong that means the same thing, tap "Count it right".</p></div>';
    S.forEach(function (L, k) {
      var items = L.map(function (pi) { return oItem(ox.qs[pi]); }), P = oPics(items), s0 = ox.qs[L[0]].s, oks = L.map(function (pi) { return oRight(ox.qs[pi]); }), got = oks.filter(Boolean).length, many = L.length > 1;
      h += '<article class="chunk xrev ' + (got === L.length ? 'ok' : 'bad') + '" style="--sc:var(--s-' + s0 + ')"><div class="xhead"><span class="mono">Question ' + (k + 1) + ' · ' +
        (many ? got + ' of ' + L.length + ' marks' : oks[0] ? 'Correct' : oDone(ox.qs[L[0]]) ? 'Wrong' : 'Not answered') + '</span><span class="xsub">' + esc(oSub(s0).name) + '</span></div>';
      L.forEach(function (pi, j) {
        var q = ox.qs[pi], item = items[j], ok = oks[j], w = qbWhere(item), pic = P.pic[j], yours = q.kind === 'typed' ? q.typed : q.pick >= 0 ? ochoices(item, q.s)[q.perm[q.pick]] : '';
        h += (pic ? '<div class="orev" style="--ar:' + (pic.iw / pic.ih).toFixed(3) + '"><img src="' + esc(osrc(pic.img)) + '" alt="" loading="lazy">' + arrowsSvg(pic) + '</div>' : '') +
          '<div class="xrpart' + (many ? ' many ' + (ok ? 'ok' : 'bad') : '') + '"><h3>' + (many ? '<span class="xpart">' + oLab(L, k, j) + '</span>' : '') + esc(P.q[j]) + '</h3>' +
          '<div class="opts"><div class="opt' + (ok ? ' right' : ' wrong') + '"><b>You:</b> ' + esc(yours || '(blank)') + '</div><div class="opt right"><b>Answer:</b> ' + esc(item.a[0]) + '</div></div>' +
          '<div class="qfb"><b>Why:</b> ' + esc(item.w) + '<span class="mono src">Source: ' + esc(item.ref) + '</span>' +
          (q.kind === 'typed' && yours && !typedOk(q.typed, item.a, owrong(item)) ? '<button class="linkish" type="button" data-oov="' + pi + '">' + (q.ov ? 'Undo: count it wrong' : 'Count it right') + '</button> ' : '') +
          (w ? '<button class="linkish" type="button" data-qcard="' + esc(w.lid + '|' + w.cid) + '">Read it: ' + esc(w.label) + '</button>' : '') + '</div></div>';
      });
      h += '</article>';
    });
    view.innerHTML = h + '<div class="xacts"><button class="btn big" type="button" data-onew="' + ox.mode + '">Start a new OSPE</button></div></section>';
  }
  function oSettings() {   // the OSPE settings (only while an old-structure OSPE is in progress): switch it to the new structure
    var ox = store.oex;
    if (!ox || ox.done || ox.st) return;
    sheet('OSPE exam', 'Settings', '<p>Your OSPE in progress uses the old structure (' + ox.qs.length + ' questions, one mark each; ' + oAnswered(ox) + ' answered).</p>' +
      '<p>Switch to the new structure: 27 marks, physiology 7, anatomy 5, microbiology 5 and 2 for every other subject, some questions in parts. A new OSPE starts in its place.</p>',
      [['Switch to the new structure', 'data-onewst'], ['Cancel', 'data-wnok']]);
    var w = lastSheet(), b = w && w.querySelector('[data-onewst]');
    if (b) b.addEventListener('click', function () {
      if (w.parentNode) w.parentNode.removeChild(w); setTimeout(nextSheet, 350);
      var go = function () { if (store.oex === ox && !ox.done) newOExam(ox.mode); redraw(); };
      if (needJs('ospe.js', 'ospe', go)) go();   // from the Exams tab the OSPE questions may not be loaded yet
    });
  }
  function oexClick(t) {
    var el;
    if (t.closest('[data-osettings]')) { oSettings(); return true; }
    if ((el = t.closest('[data-exopen]'))) { var xo = el.getAttribute('data-exopen'); go(xo === 'ebe' ? { t: 'exam', v: 'intro' } : xo === 'custom' ? { t: 'exam', v: 'custom' } : { t: 'oexam', v: store.oex && !store.oex.done ? 'q' : 'intro' }); return true; }
    if (top().t !== 'oexam') return false;
    if ((el = t.closest('[data-opic]'))) { var pq = picFor(el); if (pq) openLb(osrc(pq.img), pq.iw, pq.ih, arrowsSvg(pq)); return true; }
    if (t.closest('[data-onew]') && !bankSize(window.OSPE)) { sheet('OSPE exam', 'No questions yet', soonHtml('OSPE questions')); return true; }
    if ((el = t.closest('[data-onew]'))) { newOExam(el.getAttribute('data-onew')); while (stack.length > 1 && top().t === 'oexam' && top().v === 'review') stack.pop(); top().v = 'q'; render(true); return true; }
    if (t.closest('[data-oresume]')) { top().v = 'q'; render(true); return true; }
    if ((el = t.closest('[data-opick]'))) { var ox = store.oex; ox.qs[oSt(ox)[ox.cur][0]].pick = +el.getAttribute('data-opick'); save(); drawOQ(); return true; }
    if ((el = t.closest('[data-ostep]'))) { goO(store.oex.cur + +el.getAttribute('data-ostep')); return true; }
    if ((el = t.closest('[data-ogo]'))) { goO(+el.getAttribute('data-ogo')); return true; }
    if ((el = t.closest('[data-ofinish]'))) { finishO(el.getAttribute('data-ofinish') === '2'); return true; }
    if (t.closest('[data-oreview]')) { go({ t: 'oexam', v: 'review' }); return true; }
    if ((el = t.closest('[data-oov]'))) { var q = store.oex.qs[+el.getAttribute('data-oov')]; q.ov = !q.ov; oScore(false); redraw(); return true; }
    if ((el = t.closest('[data-qcard]'))) { var c = el.getAttribute('data-qcard').split('|'); top().y = window.scrollY; stack.push({ t: 'lecture', lid: c[0], card: c[1] || undefined }); render(true); return true; }
    return false;
  }
  function oexKey(e) {
    if (top().t !== 'oexam' || top().v !== 'q' || !store.oex || store.oex.done) return false;
    var ox = store.oex, S = oSt(ox), q = ox.qs[S[ox.cur][0]];
    if (e.key === 'Enter') {   // in a question with parts: the next part first
      var all = Array.prototype.slice.call(view.querySelectorAll('input[data-opart]')), at = all.indexOf(e.target);
      if (at >= 0 && at < all.length - 1) { try { all[at + 1].focus(); } catch (x) {} return true; }
      if (ox.cur < S.length - 1) goO(ox.cur + 1); else finishO(false); return true;
    }
    if (e.target.closest && e.target.closest('input,textarea')) return false;
    if (q.kind === 'typed') return false;
    var k = e.key.toLowerCase(), j = /^[1-9]$/.test(k) ? +k - 1 : /^[a-e]$/.test(k) ? k.charCodeAt(0) - 97 : -1;
    if (j >= 0 && j < q.perm.length) { q.pick = j; save(); drawOQ(); return true; }
    if (e.key === 'ArrowRight') { goO(ox.cur + 1); return true; }
    if (e.key === 'ArrowLeft') { goO(ox.cur - 1); return true; }
    return false;
  }

  function renderSubject(sid) {
    var s = subject(sid);
    setBar(s.name);
    var ss = subjStats(s), n = s.lectures.length;
    var h = '<section class="screen" style="--sc:' + scol(s.id) + '"><div class="subhead"><span class="mono eyebrow">' + n + (n === 1 ? ' lecture' : ' lectures') + ' · ' + ss.cards + ' cards · ' + pct(ss.done, ss.cards) + '% done</span><h1>' + esc(s.name) + '</h1><p>Choose the lecture you want to study.</p></div><ul class="list">';
    s.lectures.forEach(function (l, i) {
      var d = Math.min(doneIn(l.id), l.cards), p = pct(d, l.cards);
      h += '<li style="--i:' + i + '"><button class="tile" type="button" data-lec="' + esc(l.id) + '">' +
        '<span class="num">' + (i + 1) + '</span><span class="t"><b>' + esc(l.title) + '</b><span>' + (l.qs ? l.qs + (l.qs === 1 ? ' question' : ' questions') : 'About ' + l.minutes + ' min') + ' · ' + l.cards + ' cards' + (d ? ' · ' + d + ' done' : '') + '</span>' +
        '<span class="meter"><i style="width:' + p + '%"></i></span></span><span class="pct">' + (p === 100 ? '✓' : p + '%') + '</span></button></li>';
    });
    view.innerHTML = h + '</ul></section>';
  }

  var chunks = [], curLec = null;
  function renderLecture(lid) {
    var f = findLec(lid);
    curLec = f;
    setBar(f.l.title, f.s.name + ' · Lecture ' + f.n, true);
    if (!window.LEC || !window.LEC[lid]) {
      view.innerHTML = '<p class="loading">Opening the lecture…</p>';
      var sc = document.createElement('script');
      sc.src = 'lectures/' + lid + '.js';
      sc.onload = function () { if (top().lid === lid) { renderLecture(lid); window.scrollTo(0, top().y || 0); } };
      sc.onerror = function () { view.innerHTML = '<p class="loading">This lecture could not be loaded. Go back and try again.</p>'; };
      document.body.appendChild(sc);
      return;
    }
    var next = f.s.lectures[f.n], under = stack[stack.length - 2];
    view.innerHTML = '<section class="screen lecture" style="--sc:var(--s-' + f.s.id + ')">' +
      '<div class="lec-head"><span class="mono eyebrow">' + esc(f.s.name) + ' · Lecture ' + f.n + ' · about ' + f.l.minutes + ' min</span><h1>' + esc(f.l.title) + '</h1>' +
      (f.l.intro ? '<p>' + esc(f.l.intro) + '</p>' : '') + (f.l.source ? '<p class="mono">From: ' + esc(f.l.source) + '</p>' : '') +
      ((f.l.legend || []).length ? '<div class="legend">' + f.l.legend.map(function (c) { return '<span class="chip ' + esc(c[0]) + '">' + esc(c[1]) + '</span>'; }).join('') + '</div>' : '') + '</div>' +
      '<div class="lprog"><div><b>Lecture progress</b><span class="mono" id="lprog-n"></span></div><span class="rwbar"><i id="lprog-i"></i></span></div>' +
      '<div class="fprog"><div><span>One card at a time</span><span id="fprog-n"></span></div><span class="rwbar"><i id="fprog-i"></i></span></div>' +
      window.LEC[lid] +
      '<div class="lec-end"><p id="end-msg"></p>' +
      (f.l.qs ? '<button class="btn big" type="button" data-wtest="lec:' + esc(lid) + '">Test me on these ' + f.l.qs + ' questions</button>' : '') +
      '<button class="btn' + (f.l.qs ? ' ghost' : '') + '" type="button" data-backto="1">' + (under && under.t === 'wtest' ? 'Back to my test result' : 'Back to the lectures') + '</button>' +
      (next ? '<button class="btn ghost" type="button" data-next="' + esc(next.id) + '">Next lecture: ' + esc(next.title) + ' →</button>' : '') + '</div></section>';
    chunks = Array.prototype.slice.call(view.querySelectorAll('.chunk'));
    chunks.forEach(function (c) {
      var row = document.createElement('div'); row.className = 'gotrow';
      var b = document.createElement('button'); b.type = 'button'; b.className = 'got'; b.setAttribute('data-got', c.id);
      row.appendChild(b); c.appendChild(row);
    });
    paint();
    var jump = top().card && document.getElementById(top().card);   // opened from a test result: go to that question's card
    if (jump) { delete top().card; setTimeout(function () { jump.scrollIntoView({ block: 'start' }); }, 0); }
  }

  function paint() {
    if (!curLec) return;
    var n = 0;
    chunks.forEach(function (c) {
      var d = !!store.done[c.id]; if (d) n++;
      c.classList.toggle('done', d);
      var b = c.querySelector('.got'); b.textContent = d ? 'Got it ✓' : 'Got it'; b.setAttribute('aria-pressed', String(d));
    });
    $('track-fill').style.width = pct(n, chunks.length) + '%';
    if ($('lprog-n')) { $('lprog-n').textContent = n + ' / ' + chunks.length + ' cards'; $('lprog-i').style.width = pct(n, chunks.length) + '%'; $('fprog-i').style.width = pct(n, chunks.length) + '%'; }
    var m = $('end-msg');
    if (m) m.textContent = n === chunks.length ? 'Lecture complete. Nice work.' : n + ' of ' + chunks.length + ' cards ticked.';
  }
  function toggle(id, force) { var was = !!store.done[id]; if (force === true || (force == null && !store.done[id])) store.done[id] = 1; else delete store.done[id]; if (was !== !!store.done[id]) (store.doneT || (store.doneT = {}))[id] = Date.now(); save(); paint(); pushReminders(); if (!was && store.done[id]) { lecTicked(); if (window.Jarvis && Jarvis.event) Jarvis.event('tick', id); } }
  function firstUndone() { for (var i = 0; i < chunks.length; i++) if (!store.done[chunks[i].id]) return i; return Math.max(0, chunks.length - 1); }

  /* ---------- EBE exam (its own tab) ---------- */
  // Each attempt takes `marks` questions per subject (least-seen first), mixes all subjects in random order and shuffles every question's options.
  var LETTERS = 'ABCDE';
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function runs(qs) { var n = 0; for (var i = 1; i < qs.length; i++) if (qs[i].s === qs[i - 1].s) n++; return n; }
  // (the EBE's own question count is bankSize(window.EXAM): a second bankSize() here used to replace the general one above,
  //  so every "no questions yet" check counted the EBE bank and the empty OSPE exam opened and broke)
  function answered(ex) { return ex.qs.filter(function (q) { return q.pick >= 0; }).length; }
  function exSub(sid) { for (var i = 0; i < window.EXAM.length; i++) if (window.EXAM[i].id === sid) return window.EXAM[i]; return { name: sid }; }
  function newExam(plan) {   // plan ({sid: how many}): a custom exam; without it, each subject gives its own marks (the EBE)
    var seen = store.seen || (store.seen = {}), qs = [];
    window.EXAM.forEach(function (sub) {
      var pool = shuffle(sub.qs.map(function (q, i) { return i; }));
      pool.sort(function (a, b) { return (seen[sub.id + ':' + a] || 0) - (seen[sub.id + ':' + b] || 0); });
      // unseen questions first; within each "times seen" tier, one per lecture group before a group repeats
      var want = plan ? plan[sub.id] || 0 : sub.marks, picked = [], used = {}, times = function (i) { return seen[sub.id + ':' + i] || 0; };
      var take = function (ok) { pool.forEach(function (i) { if (picked.length < want && picked.indexOf(i) < 0 && ok(i)) { picked.push(i); used[sub.qs[i].g] = 1; } }); };
      pool.map(times).filter(function (c, k, a) { return a.indexOf(c) === k; }).forEach(function (c) {
        take(function (i) { return times(i) === c && !used[sub.qs[i].g]; });
        take(function (i) { return times(i) === c; });
      });
      picked.forEach(function (i) {
        var q = sub.qs[i], order = q.o.map(function (x, k) { return k; });
        if (!q.f) shuffle(order);   // keep the book's order when an option says "all of the above"
        seen[sub.id + ':' + i] = (seen[sub.id + ':' + i] || 0) + 1;
        qs.push({ s: sub.id, i: i, q: q.q, o: order.map(function (k) { return q.o[k]; }), a: order.indexOf(q.a), w: q.w, ref: q.ref, pick: -1 });
      });
    });
    var best = shuffle(qs.slice());   // keep the order that puts the fewest same-subject questions back to back
    for (var t = 0; t < 40 && runs(best); t++) { var c = shuffle(qs.slice()); if (runs(c) < runs(best)) best = c; }
    store.exam = { qs: best, cur: 0, done: false };
    if (plan) store.exam.cx = 1;
    save();
  }
  function openExam(v) { if (tab !== 'exam') { top().y = window.scrollY; tab = 'exam'; stack = stacks.exam; } stack.length = 1; go({ t: 'exam', v: v }); }
  function finishExam() {
    var ex = store.exam, by = {}, got = 0;
    ex.qs.forEach(function (q) { var b = by[q.s] || (by[q.s] = [0, 0]); b[1]++; if (q.pick === q.a) { b[0]++; got++; } });
    ex.done = true;
    ex.added = 0;
    ex.qs.forEach(function (q) { if (q.i != null && q.pick !== q.a) { mark(q.s + ':' + q.i, false); ex.added++; } });
    var row = { t: Date.now(), got: got, total: ex.qs.length, by: by };
    if (ex.cx) row.cx = 1;
    store.examLog = (store.examLog || []).concat([row]).slice(-20);
    if (RWON && ex.cx && ex.qs.length < CX_PAID) RW.touchDay(rwSync(), Date.now());   // a short custom exam: it counts for the streak, but pays nothing
    else if (RWON) {   // the exam's reward and medal, paid here once
      var R = rwSync(), nowT = Date.now();
      RW.touchDay(R, nowT);
      ex.rw = rwGift(R, RW.claimExam(R, { type: 'ebe', got: got, n: ex.qs.length, answered: answered(ex), name: ex.cx ? 'Custom' : 'EBE' }, nowT), nowT);
      ex.medal = ex.rw.reason === 'blank' ? '' : RW.medal(R, 'exam', ex.rw.pct); ex.cele = 1;
    }
    save();
  }

  /* ---------- mistakes review: wrong exam answers come back on later days until you get each one right twice ---------- */
  function today() { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); }
  function mark(key, right) {   // n = right answers in a row; 2 in a row and it leaves the list
    var m = store.miss || (store.miss = {}), e = m[key];
    if (right) { if (!e) return; e.n++; e.due = today() + 1; if (e.n >= 2) delete m[key]; }
    else m[key] = { n: 0, due: today() + (e ? 1 : 0) };   // a new mistake can be reviewed today; a repeat one waits a day
  }
  function missQ(key) { var p = key.split(':'), s = exSub(p[0]); return s.qs && s.qs[+p[1]] ? { s: p[0], q: s.qs[+p[1]] } : null; }
  function dueKeys() {
    var m = store.miss || {}, d = today();
    return Object.keys(m).filter(function (k) { return m[k].due <= d && (!window.EXAM || missQ(k)); });
  }
  function missCount() { return Object.keys(store.miss || {}).length; }
  function startMist() {
    var keys = shuffle(dueKeys());
    store.rv = { qs: keys.map(function (k) { var x = missQ(k), order = x.q.o.map(function (o, j) { return j; }); if (!x.q.f) shuffle(order); return { k: k, order: order, pick: -1 }; }), cur: 0, right: 0 };
    save();
  }
  function drawMist() {
    var rv = store.rv;
    if (!rv || rv.cur >= rv.qs.length) {   // the end of today's round
      var left = missCount(), due = dueKeys().length;
      view.innerHTML = '<section class="screen exam"><div class="xscore"><span class="mono">Mistakes review</span>' +
        (rv && rv.qs.length ? '<b>' + rv.right + '<small> / ' + rv.qs.length + ' right</small></b><p>' + (rv.right === rv.qs.length ? 'All right this time. ' : 'The ones you missed come back tomorrow. ') + 'A question leaves the list after you get it right twice in a row.</p>' : '<p>Nothing to review right now.</p>') +
        '</div><p class="xhint">' + (left ? left + (left === 1 ? ' question is' : ' questions are') + ' still on your list' + (due ? ', ' + due + ' due now.' : '; the next ones are due tomorrow.') : 'Your list is empty. Wrong exam answers are added here automatically.') + '</p>' +
        '<div class="xacts">' + (due ? '<button class="btn big" type="button" data-mstart="1">Review the ' + due + ' due now</button>' : '') + '<button class="btn ghost big" type="button" data-mback="1">Back to the EBE exam</button></div></section>';
      return;
    }
    var x = rv.qs[rv.cur], f = missQ(x.k);
    if (!f) { rv.cur++; save(); drawMist(); return; }
    var q = f.q, a = x.order.indexOf(q.a), sub = exSub(f.s), shown = x.pick >= 0;
    var h = '<section class="screen exam" style="--sc:var(--s-' + f.s + ')"><div class="xhead"><span class="mono">Mistake ' + (rv.cur + 1) + ' of ' + rv.qs.length + '</span><span class="xsub">' + esc(sub.name) + '</span></div>' +
      '<div class="xbar"><i style="width:' + pct(rv.cur + (shown ? 1 : 0), rv.qs.length) + '%"></i></div>' +
      '<h2 class="xq">' + esc(q.q) + '</h2><div class="xopts" role="radiogroup" aria-label="Answers">';
    x.order.forEach(function (j, k) {
      var cls = !shown ? '' : k === a ? ' right' : k === x.pick ? ' wrong' : '';
      h += '<button class="xopt' + cls + '" type="button" data-mpick="' + k + '"' + (shown ? ' disabled' : '') + '><span class="k">' + LETTERS[k] + '</span><span>' + esc(q.o[j]) + '</span></button>';
    });
    h += '</div>';
    if (shown) h += '<div class="qfb mfb"><b>' + (x.pick === a ? 'Right. ' : 'Not this time. The answer is ' + LETTERS[a] + '. ') + '</b>' + esc(q.w) + '<span class="mono src">Source: ' + esc(q.ref) + '</span></div>' +
      '<div class="xnav"><button class="btn" type="button" data-mnext="1">' + (rv.cur < rv.qs.length - 1 ? 'Next →' : 'Finish') + '</button></div>';
    else h += '<p class="xhint">Pick an answer to see if you have it now. Keys: A–E or 1–5.</p>';
    view.innerHTML = h + '</section>';
  }
  function pickMist(k) {
    var rv = store.rv, x = rv.qs[rv.cur], f = missQ(x.k);
    if (!f || x.pick >= 0 || k >= x.order.length) return;
    x.pick = k;
    var right = x.order[k] === f.q.a;
    if (right) rv.right++;
    mark(x.k, right); save(); drawMist();
  }

  /* ---------- the custom exam: any number of questions, and for each subject a number or "random". Subjects with a number
     give exactly that many; the rest of the total comes at random from the subjects left on random. store.cx remembers it. ---------- */
  var CX_MAX = 200, CX_PAID = 20, CX_QUICK = [20, 30, 50, 100];   // CX_PAID: shorter ones are practice, with no XP (a 1-question exam would be free orbs)
  function exName(ex) { return ex && ex.cx ? 'Custom exam' : 'EBE exam'; }
  function cx() { var c = store.cx; return c && c.sub ? c : (store.cx = { n: 20, sub: {} }); }   // sub[sid]: how many; missing = random
  function cxSubs() { return bySubj(window.EXAM).filter(function (s) { return s.qs.length; }); }
  function cxPlan() {   // {n: questions in all, set: the ones with a number, rest: random ones, auto: subjects on random, max}
    var c = cx(), set = 0, room = 0, auto = 0;
    cxSubs().forEach(function (s) { var v = c.sub[s.id]; if (v == null) { auto++; room += s.qs.length; } else set += Math.min(v, s.qs.length); });
    var max = Math.max(set, Math.min(CX_MAX, set + room)), n = auto ? Math.min(Math.max(c.n, set), max) : set;
    return { n: n, set: set, rest: n - set, auto: auto, max: max };
  }
  function cxDeal() {   // how many from each subject this time: {sid: number}
    var c = cx(), out = {}, open = [];
    cxSubs().forEach(function (s) { var v = c.sub[s.id]; if (v == null) { out[s.id] = 0; open.push({ id: s.id, room: s.qs.length }); } else out[s.id] = Math.min(v, s.qs.length); });
    for (var k = cxPlan().rest; k > 0 && open.length; k--) {
      var i = Math.floor(Math.random() * open.length), o = open[i];
      out[o.id]++;
      if (!--o.room) open.splice(i, 1);
    }
    return out;
  }
  function cxLine(p) {   // the plan in words
    var c = cx(), own = cxSubs().filter(function (s) { return c.sub[s.id] > 0; }).map(function (s) { return Math.min(c.sub[s.id], s.qs.length) + ' ' + s.name; });
    if (p.n > CX_MAX) return CX_MAX + ' questions at most: you have ' + p.n + '.';
    if (!p.n) return p.auto ? 'Type how many questions you want.' : 'Give at least one subject a number.';
    var from = p.auto === cxSubs().length ? 'all ' + p.auto + ' subjects' : p.auto === 1 ? 'the subject left on random' : 'the ' + p.auto + ' subjects left on random';
    return (own.length ? own.join(' + ') : '') + (p.rest ? (own.length ? ' + ' : '') + p.rest + ' random from ' + from : '') + '.';
  }
  function cxStep(key, val, name) {
    return '<span class="cxstep"><button type="button" data-cxstep="' + key + '|-1" aria-label="Fewer: ' + esc(name) + '">−</button>' +
      '<input type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" data-cxn="' + key + '" value="' + val + '"' + (key ? ' placeholder="Random"' : '') + ' aria-label="' + esc(name) + '">' +
      '<button type="button" data-cxstep="' + key + '|1" aria-label="More: ' + esc(name) + '">+</button></span>';
  }
  function drawCustom() {
    var ex = store.exam, c = cx(), p = cxPlan();
    var h = '<section class="screen exam"><div class="subhead" style="--sc:var(--eosin)"><span class="mono eyebrow">Mock exam · your own</span><h1>Custom exam</h1>' +
      '<p>Pick how many questions you want. Give a subject a number to get exactly that many, or leave it on Random. 0 leaves it out.</p></div>';
    if (ex && !ex.done) h += '<button class="tile cont" type="button" data-xresume="1"><span class="num">▶</span><span class="t"><b>Resume the ' + (ex.cx ? 'custom' : 'EBE') + ' exam</b><span>' + answered(ex) + ' of ' + ex.qs.length + ' answered · starting a new one replaces it</span></span><span class="go">›</span></button>';
    h += '<div class="cxbox"><div class="cxrow total"><span class="t"><b>Questions in all</b><small id="cx-tot"></small></span>' + cxStep('', p.n, 'Questions in all') + '</div>' +
      '<div class="qbanks cxq">' + CX_QUICK.map(function (n) { return '<button type="button" data-cxq="' + n + '">' + n + '</button>'; }).join('') + '</div></div>' +
      '<div class="cxhead"><h3 class="wpick">From each subject</h3><span class="qbanks"><button type="button" data-cxall="random">All random</button><button type="button" data-cxall="ebe">Like the EBE</button></span></div><div class="cxbox">';
    cxSubs().forEach(function (s) {
      h += '<div class="cxrow" style="--sc:var(--s-' + s.id + ')"><span class="t"><b>' + esc(s.name) + '</b><small>' + s.qs.length + ' in the bank</small></span>' + cxStep(s.id, c.sub[s.id] == null ? '' : c.sub[s.id], s.name) + '</div>';
    });
    view.innerHTML = h + '</div><div class="xacts cxgo"><p class="cxsum" id="cx-sum" role="status"></p><button class="btn big" type="button" data-cxgo="1"></button>' +
      (RWON ? '<p class="xhint">With ' + CX_PAID + ' questions or more it earns XP and Star Orbs like the EBE (one reward a day for both).</p>' : '') + '</div></section>';
    cxPaint();
  }
  function cxPaint(typing) {   // the numbers after a change; the box being typed in is left alone
    var c = cx(), p = cxPlan(), go = view.querySelector('[data-cxgo]');
    if (!go) return;
    Array.prototype.forEach.call(view.querySelectorAll('[data-cxn]'), function (i) {
      var k = i.getAttribute('data-cxn'), v = k ? (c.sub[k] == null ? '' : c.sub[k]) : p.n;
      if (i !== typing) i.value = v;
      i.parentNode.parentNode.classList.toggle('set', !!k && v !== '');
      if (!k) i.disabled = !p.auto;
    });
    Array.prototype.forEach.call(view.querySelectorAll('[data-cxstep^="|"], [data-cxq]'), function (b) { b.disabled = !p.auto; });
    Array.prototype.forEach.call(view.querySelectorAll('[data-cxq]'), function (b) { b.classList.toggle('on', p.auto > 0 && +b.getAttribute('data-cxq') === p.n); });
    $('cx-tot').textContent = p.auto ? 'up to ' + p.max : 'the sum of your numbers';
    $('cx-sum').textContent = cxLine(p);
    go.disabled = !p.n || p.n > CX_MAX;
    go.textContent = 'Start · ' + p.n + (p.n === 1 ? ' question' : ' questions');
  }
  function cxSet(key, v) {   // key '': the total. v null: random
    var c = cx(), s = key && exSub(key);
    if (!key) c.n = Math.max(0, Math.min(CX_MAX, v || 0));
    else if (v == null) delete c.sub[key];
    else c.sub[key] = Math.max(0, Math.min(s.qs.length, v));
    save();
  }
  function cxClick(t) {
    var el;
    if ((el = t.closest('[data-cxstep]'))) {
      var a = el.getAttribute('data-cxstep').split('|'), d = +a[1], v = a[0] ? cx().sub[a[0]] : cxPlan().n;
      if (!a[0]) cxSet('', Math.max(1, v + d));
      else if (v == null) { if (d > 0) cxSet(a[0], 1); }
      else cxSet(a[0], v + d < 0 ? null : v + d);   // below 0: back to random
      cxPaint(); return true;
    }
    if ((el = t.closest('[data-cxq]'))) { cxSet('', +el.getAttribute('data-cxq')); cxPaint(); return true; }
    if ((el = t.closest('[data-cxall]'))) {
      var ebe = el.getAttribute('data-cxall') === 'ebe', c = cx();
      c.sub = {}; if (ebe) cxSubs().forEach(function (s) { c.sub[s.id] = Math.min(s.marks, s.qs.length); });
      save(); cxPaint(); return true;
    }
    if (t.closest('[data-cxgo]')) {
      var p = cxPlan();
      if (!p.n || p.n > CX_MAX) return true;
      newExam(cxDeal()); if (top().v === 'review') stack.pop(); top().v = 'q'; render(true); return true;
    }
    if (t.closest('[data-cxopen]')) { if (top().v === 'result') { top().v = 'custom'; render(true); } else go({ t: 'exam', v: 'custom' }); return true; }
    return false;
  }
  document.addEventListener('input', function (e) {
    var k = e.target && e.target.getAttribute && e.target.getAttribute('data-cxn');
    if (k == null) return;
    var d = e.target.value.replace(/[^0-9]/g, '');
    if (d !== e.target.value) e.target.value = d;
    cxSet(k, d === '' ? null : +d); cxPaint(e.target);
  });
  document.addEventListener('change', function (e) {   // leaving a box: it shows what counts (at most what the bank has)
    if (e.target && e.target.getAttribute && e.target.getAttribute('data-cxn') != null) { if (!cx().n) cxSet('', 20); cxPaint(); }
  });

  function renderExam() {
    var xv = top().v;
    setBar(xv === 'custom' ? 'Custom exam' : xv === 'q' || xv === 'result' || xv === 'review' ? exName(store.exam) : 'EBE exam', '' + MOD.short + ' module · mock exam');
    if (!window.EXAM) {
      view.innerHTML = '<p class="loading">Opening the exam…</p>';
      var sc = document.createElement('script');
      sc.src = 'assets/exam.js';
      sc.onload = function () { if (top().t === 'exam') renderExam(); };
      sc.onerror = function () { view.innerHTML = '<p class="loading">The exam could not be loaded. Go back and try again.</p>'; };
      document.body.appendChild(sc);
      return;
    }
    var v = top().v;
    if (v === 'q' && store.exam && !store.exam.done) drawQ();
    else if (v === 'result' && store.exam && store.exam.done) drawResult();
    else if (v === 'review' && store.exam && store.exam.done) drawReview();
    else if (v === 'mist') drawMist();
    else if (v === 'custom') drawCustom();
    else drawIntro();
  }

  function drawIntro() {
    var ex = store.exam, log = store.examLog || [], total = 0;
    var marks = window.EXAM.reduce(function (n, s) { return n + s.marks; }, 0);
    var h = '<section class="screen exam"><div class="subhead" style="--sc:var(--eosin)"><span class="mono eyebrow">Mock exam · ' + marks + ' marks</span><h1>EBE exam</h1>' +
      '<p>' + marks + ' questions, 1 mark each, all text with no pictures. Every attempt draws the questions you have seen least from a bank of ' + bankSize(window.EXAM) + ', and mixes the subjects in a random order. You get your score and the explanations at the end.</p></div>' +
      '<div class="blueprint">';
    window.EXAM.forEach(function (s) { total += s.marks; h += '<span style="--sc:var(--s-' + s.id + ')"><b>' + esc(s.name) + '</b><i>' + s.marks + '</i></span>'; });
    h += '<span class="sum"><b>Total</b><i>' + total + '</i></span></div><div class="xacts">';
    if (ex && !ex.done) h += '<button class="btn big" type="button" data-xresume="1">Resume ' + (ex.cx ? 'my custom exam' : 'exam') + ' · ' + answered(ex) + ' of ' + ex.qs.length + ' answered</button><button class="btn ghost big" type="button" data-xnew="1">Start a new exam</button>';
    else h += '<button class="btn big" type="button" data-xnew="1">Start the exam</button>' + (ex && ex.done ? '<button class="btn ghost big" type="button" data-xresult="1">See my last result</button>' : '');
    h += '<button class="btn ghost big" type="button" data-cxopen="1">Custom exam: choose the numbers</button></div>';
    var mc = missCount(), md = dueKeys().length;
    if (mc) h += '<button class="tile cont mistile" type="button" data-mopen="1" style="--sc:var(--eosin)"><span class="badge">↻</span><span class="t"><b>Review my mistakes</b><span>' +
      (md ? md + ' due now' : 'The next ones are due tomorrow') + ' · ' + mc + ' on the list</span></span><span class="go">›</span></button>';
    if (log.length) {
      h += '<div class="xlog"><h3>Past attempts (' + log.length + ' exam' + (log.length === 1 ? '' : 's') + ' done)</h3><ul>';
      log.slice(-5).reverse().forEach(function (r) {
        var d = new Date(r.t);
        h += '<li><span>' + d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ', ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) + (r.cx ? ' · custom' : '') + '</span><b>' + r.got + ' / ' + r.total + '</b><i>' + pct(r.got, r.total) + '%</i></li>';
      });
      h += '</ul></div>';
    }
    view.innerHTML = h + '</section>';
  }

  function drawQ(confirming) {
    var ex = store.exam, i = ex.cur, q = ex.qs[i], n = ex.qs.length, left = n - answered(ex), sub = exSub(q.s);
    var h = '<section class="screen exam" style="--sc:var(--s-' + q.s + ')"><div class="xhead"><span class="mono">Question ' + (i + 1) + ' of ' + n + '</span><span class="xsub">' + esc(sub.name) + '</span></div>' +
      '<div class="xbar"><i style="width:' + pct(n - left, n) + '%"></i></div>' +
      '<h2 class="xq">' + esc(q.q) + '</h2>' + hBarX(ex, i, q) + '<div class="xopts" role="radiogroup" aria-label="Answers">';
    q.o.forEach(function (o, k) {
      h += '<button class="xopt' + (q.pick === k ? ' on' : '') + (hXOut(ex, i, k) ? ' hx-out" disabled="disabled' : '') + '" type="button" role="radio" aria-checked="' + (q.pick === k) + '" data-xpick="' + k + '"><span class="k">' + LETTERS[k] + '</span><span>' + esc(o) + '</span></button>';
    });
    h += '</div><div class="xnav"><button class="btn ghost" type="button" data-xstep="-1"' + (i ? '' : ' disabled') + '>← Previous</button>' +
      (i < n - 1 ? '<button class="btn" type="button" data-xstep="1">Next →</button>' : '<button class="btn" type="button" data-xfinish="1">Finish exam</button>') + '</div>';
    if (confirming) {
      h += '<div class="xconfirm" role="alert"><p><b>' + left + (left === 1 ? ' question is' : ' questions are') + ' still unanswered.</b> Unanswered questions score zero.</p>' +
        '<div class="xnav"><button class="btn ghost" type="button" data-xgo="' + firstBlank(ex) + '">Go to the first one</button><button class="btn" type="button" data-xfinish="2">Finish anyway</button></div></div>';
    }
    h += '<div class="xgrid" aria-label="Jump to a question">';
    ex.qs.forEach(function (x, k) { h += '<button type="button" class="' + (x.pick >= 0 ? 'a' : '') + (k === i ? ' cur' : '') + '" data-xgo="' + k + '" aria-label="Question ' + (k + 1) + '">' + (k + 1) + '</button>'; });
    h += '</div><p class="xhint">' + hint(ex) + '</p>' +
      (i < n - 1 ? '<button class="btn ghost" type="button" data-xfinish="1">Finish and see my score</button>' : '') + '</section>';
    view.innerHTML = h;
  }
  function firstBlank(ex) { for (var k = 0; k < ex.qs.length; k++) if (ex.qs[k].pick < 0) return k; return 0; }
  function goQ(k) { store.exam.cur = Math.max(0, Math.min(store.exam.qs.length - 1, k)); save(); drawQ(); window.scrollTo(0, 0); }
  function hint(ex) { return answered(ex) + ' of ' + ex.qs.length + ' answered. Keys: A–E or 1–5 to answer, Enter or → for next, ← for previous.'; }
  function pick(k) {   // update in place, so the screen doesn't redraw (and fade) on every tap
    var ex = store.exam, q = ex.qs[ex.cur];
    if (k >= q.o.length || hXOut(ex, ex.cur, k)) return;
    q.pick = k; save();
    Array.prototype.forEach.call(view.querySelectorAll('.xopt'), function (b, j) { b.classList.toggle('on', j === k); b.setAttribute('aria-checked', String(j === k)); });
    view.querySelector('[data-xgo="' + ex.cur + '"]').classList.add('a');
    view.querySelector('.xbar i').style.width = pct(answered(ex), ex.qs.length) + '%';
    view.querySelector('.xhint').textContent = hint(ex);
    var c = view.querySelector('.xconfirm'); if (c) c.parentNode.removeChild(c);
  }
  function tryFinish(force) {
    if (!force && answered(store.exam) < store.exam.qs.length) { drawQ(true); var c = view.querySelector('.xconfirm'); if (c) c.scrollIntoView({ block: 'center' }); return; }
    finishExam(); top().v = 'result'; render(true);
  }

  function drawResult() {
    var ex = store.exam, r = (store.examLog || [])[store.examLog.length - 1], p = pct(r.got, r.total);
    var msg = p >= 85 ? 'Excellent. You are ready.' : p >= 70 ? 'Good work. Review the ones you missed.' : p >= 50 ? 'You passed the halfway mark. Go over the explanations, then try again.' : 'Keep going. Read the explanations, revise those lectures and try a new exam.';
    var h = '<section class="screen exam"><div class="xscore"><span class="mono">Exam ' + store.examLog.length + ' · your score</span><b>' + r.got + '<small> / ' + r.total + '</small></b><span class="pctl">' + p + '%</span><p>' + msg + '</p></div>' + rwBox(ex.rw, ex.medal, 'exam') +
      '<div class="xsubs"><h3>By subject</h3>';
    window.EXAM.forEach(function (s) {
      var b = r.by[s.id]; if (!b) return;
      h += '<div class="row" style="--sc:var(--s-' + s.id + ')"><span>' + esc(s.name) + '</span><span class="m"><i style="width:' + pct(b[0], b[1]) + '%"></i></span><b>' + b[0] + ' / ' + b[1] + '</b></div>';
    });
    var wrong = ex.qs.filter(function (q) { return q.pick !== q.a; }).length;
    h += '</div>' + (ex.added ? '<p class="xhint mnote">' + ex.added + (ex.added === 1 ? ' wrong or blank answer was' : ' wrong or blank answers were') + ' added to your mistakes review. They come back until you get each one right twice.</p>' : '') +
      (ex.cx && ex.qs.length < CX_PAID && RWON ? '<p class="xhint">Practice exam: custom exams with ' + CX_PAID + ' questions or more also earn XP and Star Orbs.</p>' : '') +
      '<div class="xacts">' + (ex.cx ? '<button class="btn big" type="button" data-cxgo="1">Another one with these numbers</button><button class="btn ghost big" type="button" data-cxopen="1">Change the numbers</button>'
        : '<button class="btn big" type="button" data-xnew="1">Start a new exam (exam ' + (store.examLog.length + 1) + ')</button>') +
      (ex.added ? '<button class="btn ghost big" type="button" data-mopen="1">Review my mistakes now</button>' : '') +
      (wrong ? '<button class="btn ghost big" type="button" data-xreview="wrong">Review my ' + wrong + ' wrong or blank answers</button>' : '') +
      '<button class="btn ghost big" type="button" data-xreview="all">Review all ' + ex.qs.length + ' answers</button></div></section>';
    view.innerHTML = h;
    if (ex.cele) { delete ex.cele; save(); celebrate('exam', ex.rw, ex.medal); }
  }

  function drawReview() {
    var ex = store.exam, only = top().only === 'wrong';
    var again = '<div class="xacts"><button class="btn big" type="button" ' + (ex.cx ? 'data-cxgo="1">Another one with these numbers' : 'data-xnew="1">Start a new exam') + '</button></div>';
    var h = '<section class="screen exam"><div class="subhead" style="--sc:var(--eosin)"><span class="mono eyebrow">' + exName(ex) + ' · review</span><h1>' + (only ? 'Wrong and blank answers' : 'All answers') + '</h1></div>' + again;
    ex.qs.forEach(function (q, k) {
      var ok = q.pick === q.a;
      if (only && ok) return;
      h += '<article class="chunk xrev ' + (ok ? 'ok' : 'bad') + '" style="--sc:var(--s-' + q.s + ')"><div class="xhead"><span class="mono">Q' + (k + 1) + ' · ' + (ok ? 'Correct' : q.pick < 0 ? 'Not answered' : 'Wrong') + '</span><span class="xsub">' + esc(exSub(q.s).name) + '</span></div>' +
        '<h3>' + esc(q.q) + '</h3><div class="opts">';
      q.o.forEach(function (o, j) {
        var cls = j === q.a ? ' right' : j === q.pick ? ' wrong' : '';
        h += '<div class="opt' + cls + '"><b>' + LETTERS[j] + '.</b> ' + esc(o) + (j === q.a ? ' <span class="tag">correct</span>' : j === q.pick ? ' <span class="tag">your answer</span>' : '') + '</div>';
      });
      h += '</div><div class="qfb"><b>Why:</b> ' + esc(q.w) + '<span class="mono src">Source: ' + esc(q.ref) + '</span></div></article>';
    });
    view.innerHTML = h + again + '</section>';
  }

  function examClick(t) {
    var el;
    if ((el = t.closest('[data-tab]'))) { switchTab(el.getAttribute('data-tab')); return true; }
    if ((el = t.closest('[data-wtest]'))) { startTest(el.getAttribute('data-wtest')); return true; }
    if ((el = t.closest('[data-wcard]'))) { var wc = el.getAttribute('data-wcard').split('|'); openCard(wc[0], wc[1]); return true; }
    if ((el = t.closest('[data-wopen]'))) { go({ t: 'wtest', v: el.getAttribute('data-wopen') }); return true; }
    if (top().t === 'wtest') return testClick(t);
    if (top().t !== 'exam') return false;
    if (t.closest('[data-cxopen], [data-cxgo]') && !bankSize(window.EXAM)) { sheet('Custom exam', 'No questions yet', soonHtml('EBE questions')); return true; }
    if (cxClick(t)) return true;
    if (t.closest('[data-xnew]') && !bankSize(window.EXAM)) { sheet('EBE exam', 'No questions yet', soonHtml('EBE questions')); return true; }
    if (t.closest('[data-xnew]')) { newExam(); if (top().v === 'review') stack.pop(); top().v = 'q'; render(true); return true; }
    if (t.closest('[data-xresume]')) { top().v = 'q'; render(true); return true; }
    if (t.closest('[data-xresult]')) { top().v = 'result'; render(true); return true; }
    if ((el = t.closest('[data-xpick]'))) { pick(+el.getAttribute('data-xpick')); return true; }
    if ((el = t.closest('[data-xstep]'))) { goQ(store.exam.cur + +el.getAttribute('data-xstep')); return true; }
    if ((el = t.closest('[data-xgo]'))) { goQ(+el.getAttribute('data-xgo')); return true; }
    if ((el = t.closest('[data-xfinish]'))) { tryFinish(el.getAttribute('data-xfinish') === '2'); return true; }
    if ((el = t.closest('[data-xreview]'))) { go({ t: 'exam', v: 'review', only: el.getAttribute('data-xreview') }); return true; }
    if (t.closest('[data-mopen]')) { if (!store.rv || store.rv.cur >= store.rv.qs.length) startMist(); go({ t: 'exam', v: 'mist' }); return true; }
    if (t.closest('[data-mstart]')) { startMist(); render(true); return true; }
    if ((el = t.closest('[data-mpick]'))) { pickMist(+el.getAttribute('data-mpick')); return true; }
    if (t.closest('[data-mnext]')) { store.rv.cur++; save(); render(true); return true; }
    if (t.closest('[data-mback]')) { back(); return true; }
    return false;
  }
  function examKey(e) {
    if (top().t === 'wtest') return testKey(e);
    if (top().t === 'exam' && top().v === 'mist' && store.rv && store.rv.cur < store.rv.qs.length) {
      var mk = e.key.toUpperCase(), mn = LETTERS.indexOf(mk), x = store.rv.qs[store.rv.cur];
      if (mn < 0 && /^[1-5]$/.test(mk)) mn = +mk - 1;
      if (x.pick < 0 && mn >= 0 && mk.length === 1) { pickMist(mn); return true; }
      if (x.pick >= 0 && (e.key === 'ArrowRight' || (e.key === 'Enter' && !(e.target.closest && e.target.closest('button'))))) { store.rv.cur++; save(); render(true); return true; }
      return false;
    }
    if (top().t !== 'exam' || top().v !== 'q' || !store.exam || store.exam.done) return false;
    var k = e.key.toUpperCase(), n = LETTERS.indexOf(k);
    if (n < 0 && /^[1-5]$/.test(k)) n = +k - 1;
    if (n >= 0 && k.length === 1) { pick(n); return true; }
    if (e.key === 'ArrowRight' || e.key === 'Enter') {
      if (e.key === 'Enter' && e.target.closest && e.target.closest('button')) return false;   // let Enter press the focused button
      if (store.exam.cur < store.exam.qs.length - 1) goQ(store.exam.cur + 1); else tryFinish(false);
      return true;
    }
    if (e.key === 'ArrowLeft') { goQ(store.exam.cur - 1); return true; }
    return false;
  }

  /* ---------- written questions: Test me (answer from memory, reveal, tick the points you remembered) ---------- */
  var WT = window.WTEST || [], WTI = {};
  WT.forEach(function (q) { WTI[q.id] = q; });
  function wtSub(sid) { return subject(sid, WCAT) || { name: sid }; }
  function wtLec(lid) { var f = findLec(lid); return f ? f.l : { title: '' }; }
  function qnum(q) { return q.q.match(/^Q\d+/)[0]; }
  function qtext(q) { return q.q.replace(/^Q\d+\.\s*/, ''); }
  function wGot(x) { return x.got.filter(Boolean).length; }
  function wtShown(t) { return t.qs.filter(function (x) { return x.shown; }).length; }
  function wtPool(scope) {   // 'all', 'missed' (below full marks last time), 'sub:<id>' or 'lec:<id>'
    var p = scope.split(':');
    return WT.filter(function (q) {
      if (p[0] === 'all') return true;
      if (p[0] === 'missed') return (store.wlast || {})[q.id] < 1;
      return p[0] === 'sub' ? q.s === p[1] : q.lec === p[1];
    }).map(function (q) { return q.id; });
  }
  function wtName(scope) {
    var p = scope.split(':');
    return p[0] === 'all' ? 'All subjects' : p[0] === 'missed' ? 'The ones I missed' : p[0] === 'retry' ? 'Retest' : p[0] === 'sub' ? wtSub(p[1]).name : wtLec(p[1]).title;
  }
  function startTest(scope, ids) {
    ids = shuffle((ids || wtPool(scope)).slice());
    if (!ids.length) return;
    store.wt = { scope: scope, qs: ids.map(function (id) { return { id: id, got: [], shown: false, typed: '' }; }), cur: 0, done: false };
    save();
    if (WRITTEN) {   // the test is a tab of its own
      if (tab !== 'exam') { exitFocus(true); top().y = window.scrollY; tab = 'exam'; stack = stacks.exam; }
      stack.length = 1; stack[0].v = 'q';
    } else if (top().t === 'wtest') top().v = 'q';   // started (or restarted) from the test screens
    else { exitFocus(true); top().y = window.scrollY; stack.push({ t: 'wtest', v: 'q' }); }   // from a lecture's end: back returns to it
    render(true);
  }
  function openCard(lid, cid) {   // from a test result back to the question's first card
    var f = findLec(lid);
    if (!f) return;
    top().y = window.scrollY;
    if (WRITTEN) { tab = 'study'; stack = stacks.study; stack.length = 1; stack.push({ t: 'subject', sid: f.s.id }, { t: 'lecture', lid: lid, card: cid }); }
    else stack.push({ t: 'lecture', lid: lid, card: cid });   // back returns to the test result
    store[lastKey()] = lid; save(); render(true);
  }
  function finishTest() {
    var t = store.wt, got = 0, total = 0, full = 0, by = {};
    store.wlast = store.wlast || {};
    t.qs.forEach(function (x) {
      var q = WTI[x.id];
      if (!q) return;
      var g = wGot(x), n = q.pts.length, b = by[q.s] || (by[q.s] = [0, 0]);
      got += g; total += n; b[0] += g; b[1] += n; if (g === n) full++;
      store.wlast[x.id] = g / n;
    });
    t.done = true;
    store.wlog = (store.wlog || []).concat([{ t: Date.now(), scope: t.scope, got: got, total: total, full: full, n: t.qs.length, by: by }]).slice(-20);
    save();
  }

  function renderTest() {
    setBar('Test me', 'Written questions');
    var v = top().v, t = store.wt;
    t && (t.qs = t.qs.filter(function (x) { return WTI[x.id]; }));   // drop questions the notes no longer have
    if (v === 'q' && t && !t.done && t.qs.length) drawWQ();
    else if (v === 'result' && t && t.done) drawWResult();
    else drawWIntro();
  }

  function drawWIntro() {
    var t = store.wt, log = store.wlog || [], missed = wtPool('missed').length;
    var h = '<section class="screen exam"><div class="subhead" style="--sc:var(--eosin)"><span class="mono eyebrow">Written questions · ' + WT.length + ' in total</span><h1>Test me</h1>' +
      '<p>One question at a time, answered from memory like the real paper. No options to pick from.</p></div>' +
      '<ol class="steps wsteps"><li><span><b>Read</b> the question.</span></li><li><span><b>Answer it</b>: type it, write it on paper, or say it out loud.</span></li>' +
      '<li><span>Tap <b>Show the answer</b>.</span></li><li><span><b>Tick each point</b> you remembered. Be honest with yourself.</span></li></ol>';
    if (t && !t.done && t.qs.length) h += '<div class="xacts"><button class="btn big" type="button" data-wresume="1">Resume: ' + esc(wtName(t.scope)) + ' · ' + wtShown(t) + ' of ' + t.qs.length + ' done</button></div>';
    var opts = [['all', 'Everything', WT.length, '']];
    if (missed) opts.push(['missed', 'Only the ones I missed', missed, '']);
    WCAT.forEach(function (s) { var n = wtPool('sub:' + s.id).length; if (n) opts.push(['sub:' + s.id, s.name, n, s.id]); });
    h += '<h3 class="wpick">What should I test you on?</h3><ul class="list">';
    opts.forEach(function (o, i) {
      h += '<li style="--i:' + i + '"><button class="tile" type="button" data-wtest="' + o[0] + '" style="--sc:var(--' + (o[3] ? 's-' + o[3] : 'eosin') + ')">' +
        '<span class="badge">' + (o[3] ? esc(badge(o[1])) : o[0] === 'all' ? '★' : '↻') + '</span><span class="t"><b>' + esc(o[1]) + '</b><span>' +
        o[2] + (o[2] === 1 ? ' question' : ' questions') + ', in a random order</span></span><span class="go">›</span></button></li>';
    });
    h += '</ul>';
    if (log.length) {
      h += '<div class="xlog"><h3>Past tests (' + log.length + ')</h3><ul>';
      log.slice(-5).reverse().forEach(function (r) {
        var d = new Date(r.t);
        h += '<li><span>' + d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ' · ' + esc(wtName(r.scope)) + '</span><b>' + r.got + ' / ' + r.total + '</b><i>' + pct(r.got, r.total) + '%</i></li>';
      });
      h += '</ul></div>';
    }
    view.innerHTML = h + '</section>';
  }

  function drawWQ(confirming) {
    var t = store.wt, i = t.cur, x = t.qs[i], q = WTI[x.id], n = t.qs.length, left = n - wtShown(t);
    var h = '<section class="screen exam wtest" style="--sc:var(--s-' + q.s + ')"><div class="xhead"><span class="mono">Question ' + (i + 1) + ' of ' + n + '</span><span class="xsub">' + esc(wtSub(q.s).name) + '</span></div>' +
      '<div class="xbar"><i style="width:' + pct(n - left, n) + '%"></i></div>' +
      '<div class="wqhead"><span class="mono wfrom">' + esc(qnum(q)) + ' · ' + esc(wtLec(q.lec).title) + '</span><h2 class="xq">' + esc(qtext(q)) + '</h2></div>' +
      (x.shown ? '' : '<p class="wcount">This answer has <b>' + q.pts.length + ' points</b>. Try to list all ' + q.pts.length + ' before you look.</p>') +
      '<label class="wtype-l" for="wt-typed">Your answer (optional)</label>' +
      '<textarea id="wt-typed" class="wtype" rows="5" placeholder="Type it here, write it on paper, or say it out loud.">' + esc(x.typed || '') + '</textarea>';
    if (!x.shown) h += '<button class="btn big" type="button" data-wshow="1">Show the answer</button>';
    else {
      h += '<div class="wpts"><h3>Tick what you remembered</h3>';
      q.pts.forEach(function (p, k) {
        h += '<button type="button" class="wpt' + (x.got[k] ? ' on' : '') + '" data-wpt="' + k + '" aria-pressed="' + !!x.got[k] + '"><span class="box" aria-hidden="true"></span><span>' + esc(p) + '</span></button>';
      });
      h += '<p class="wscore">' + wGot(x) + ' of ' + q.pts.length + ' points remembered</p></div>' +
        '<details class="wfull"><summary>See the full model answer</summary><div class="wans">' + q.a + '</div></details>';
    }
    h += '<div class="xnav"><button class="btn ghost" type="button" data-wstep="-1"' + (i ? '' : ' disabled') + '>← Previous</button>' +
      (i < n - 1 ? '<button class="btn" type="button" data-wstep="1">Next →</button>' : '<button class="btn" type="button" data-wfinish="1">Finish test</button>') + '</div>';
    if (confirming) {
      var first = 0; while (first < n && t.qs[first].shown) first++;
      h += '<div class="xconfirm" role="alert"><p><b>' + left + (left === 1 ? ' question is' : ' questions are') + ' not answered yet.</b> They count as zero points.</p>' +
        '<div class="xnav"><button class="btn ghost" type="button" data-wgo="' + first + '">Go to the first one</button><button class="btn" type="button" data-wfinish="2">Finish anyway</button></div></div>';
    }
    h += '<div class="xgrid" aria-label="Jump to a question">';
    t.qs.forEach(function (y, k) { h += '<button type="button" class="' + (y.shown ? 'a' : '') + (k === i ? ' cur' : '') + '" data-wgo="' + k + '" aria-label="Question ' + (k + 1) + '">' + (k + 1) + '</button>'; });
    h += '</div><p class="xhint">' + (x.shown ? 'Keys: 1–9 tick a point, → next, ← previous.' : 'Key: Enter shows the answer (when you are not typing).') + '</p>' +
      (i < n - 1 ? '<button class="btn ghost" type="button" data-wfinish="1">Finish and see my score</button>' : '') + '</section>';
    view.innerHTML = h;
  }
  function reveal() {
    store.wt.qs[store.wt.cur].shown = true; save(); drawWQ();
    var p = view.querySelector('.wpts'); if (p) p.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  function tick(k) {   // in place, so the screen doesn't redraw on every tap
    var x = store.wt.qs[store.wt.cur], q = WTI[x.id];
    if (!x.shown || k >= q.pts.length) return;
    x.got[k] = !x.got[k]; save();
    var b = view.querySelector('[data-wpt="' + k + '"]'); b.classList.toggle('on', x.got[k]); b.setAttribute('aria-pressed', String(x.got[k]));
    view.querySelector('.wscore').textContent = wGot(x) + ' of ' + q.pts.length + ' points remembered';
  }
  function goWQ(k) { store.wt.cur = Math.max(0, Math.min(store.wt.qs.length - 1, k)); save(); drawWQ(); window.scrollTo(0, 0); }
  function tryFinishTest(force) {
    if (!force && wtShown(store.wt) < store.wt.qs.length) { drawWQ(true); var c = view.querySelector('.xconfirm'); if (c) c.scrollIntoView({ block: 'center' }); return; }
    finishTest(); top().v = 'result'; render(true);
  }

  function drawWResult() {
    var t = store.wt, r = store.wlog[store.wlog.length - 1], p = pct(r.got, r.total);
    var msg = p >= 85 ? 'Excellent. You can write these.' : p >= 65 ? 'Good. Go over the points you missed below.' : p >= 40 ? 'Halfway there. Study the cards for the ones below, then retest just those.' : 'This is how memorising starts. Study the cards below, then retest just those.';
    var miss = t.qs.filter(function (x) { var q = WTI[x.id]; return q && wGot(x) < q.pts.length; });
    var h = '<section class="screen exam"><div class="xscore"><span class="mono">' + esc(wtName(t.scope)) + ' · your score</span><b>' + r.got + '<small> / ' + r.total + ' points</small></b><span class="pctl">' + p + '%</span>' +
      '<p>' + r.full + ' of ' + r.n + (r.n === 1 ? ' question' : ' questions') + ' fully remembered. ' + msg + '</p></div>';
    var subs = WCAT.filter(function (s) { return r.by[s.id]; });
    if (subs.length > 1) {
      h += '<div class="xsubs"><h3>By subject</h3>';
      subs.forEach(function (s) { var b = r.by[s.id]; h += '<div class="row" style="--sc:var(--s-' + s.id + ')"><span>' + esc(s.name) + '</span><span class="m"><i style="width:' + pct(b[0], b[1]) + '%"></i></span><b>' + b[0] + ' / ' + b[1] + '</b></div>'; });
      h += '</div>';
    }
    h += '<div class="xacts">' + (miss.length ? '<button class="btn big" type="button" data-wretry="1">Retest only the ' + miss.length + ' I missed</button>' : '') +
      '<button class="btn ' + (miss.length ? 'ghost ' : '') + 'big" type="button" data-wagain="1">Test me again on all ' + t.qs.length + '</button>' +
      '<button class="btn ghost big" type="button" data-whome="1">Choose another test</button></div>';
    if (miss.length) {
      h += '<h3 class="wpick">What you missed</h3>';
      miss.forEach(function (x) {
        var q = WTI[x.id];
        h += '<article class="chunk xrev bad" style="--sc:var(--s-' + q.s + ')"><div class="xhead"><span class="mono">' + esc(qnum(q)) + ' · ' + wGot(x) + ' of ' + q.pts.length + ' points</span><span class="xsub">' + esc(wtSub(q.s).name) + '</span></div>' +
          '<h3>' + esc(qtext(q)) + '</h3><ul class="wmiss">';
        q.pts.forEach(function (pt, k) { h += '<li class="' + (x.got[k] ? 'ok' : 'no') + '">' + esc(pt) + '</li>'; });
        h += '</ul><button class="btn ghost" type="button" data-wcard="' + esc(q.lec + '|' + q.c) + '">Study this question\'s cards</button></article>';
      });
    }
    view.innerHTML = h + '</section>';
  }

  function testClick(t) {
    var el, ts = store.wt, ids = function (only) { return ts.qs.filter(function (x) { var q = WTI[x.id]; return q && (!only || wGot(x) < q.pts.length); }).map(function (x) { return x.id; }); };
    if (t.closest('[data-wresume]')) { top().v = 'q'; render(true); return true; }
    if (t.closest('[data-whome]')) { top().v = 'intro'; render(true); return true; }
    if (t.closest('[data-wretry]')) { startTest('retry', ids(true)); return true; }
    if (t.closest('[data-wagain]')) { startTest(ts.scope, ids(false)); return true; }
    if (t.closest('[data-wshow]')) { reveal(); return true; }
    if ((el = t.closest('[data-wpt]'))) { tick(+el.getAttribute('data-wpt')); return true; }
    if ((el = t.closest('[data-wstep]'))) { goWQ(ts.cur + +el.getAttribute('data-wstep')); return true; }
    if ((el = t.closest('[data-wgo]'))) { goWQ(+el.getAttribute('data-wgo')); return true; }
    if ((el = t.closest('[data-wfinish]'))) { tryFinishTest(el.getAttribute('data-wfinish') === '2'); return true; }
    return false;
  }
  function testKey(e) {
    if (top().t !== 'wtest' || top().v !== 'q' || !store.wt || store.wt.done) return false;
    if (e.target.closest && e.target.closest('textarea, input')) return false;
    var x = store.wt.qs[store.wt.cur], onBtn = e.target.closest && e.target.closest('button');
    if (e.key === 'Enter' && onBtn) return false;   // let Enter press the focused button
    if (!x.shown && e.key === 'Enter') { reveal(); return true; }
    if (x.shown && /^[1-9]$/.test(e.key)) { tick(+e.key - 1); return true; }
    if (e.key === 'ArrowRight' || e.key === 'Enter') { if (store.wt.cur < store.wt.qs.length - 1) goWQ(store.wt.cur + 1); else tryFinishTest(false); return true; }
    if (e.key === 'ArrowLeft') { goWQ(store.wt.cur - 1); return true; }
    return false;
  }
  document.addEventListener('input', function (e) {
    if (e.target.id === 'wt-typed' && store.wt && !store.wt.done) { store.wt.qs[store.wt.cur].typed = e.target.value; save(); }
    if (e.target.id === 'find') find(e.target.value);
  });

  /* ---------- focus mode ---------- */
  var focusing = false, cur = 0;
  function cardFx() {   // the card animation bought in the shop ('' = Classic, or the phone asks for reduced motion, or motion is set to quiet)
    if (localStorage.getItem('omega-motion') === 'quiet') return '';
    var id = RWON ? RW.equipped(store.rw, 'cardfx').id : 'cardfx_none';
    return id === 'cardfx_none' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) ? '' : id.replace('cardfx_', '');
  }
  var fxBusy = false;
  var CFX_MS = { chronos: 720, race: 640, portal: 580, pageturn: 560, swoosh: 560, fold: 500, glitchout: 520, crash: 560, eclipse: 600, diamond: 640, supernova: 700, bats: 620, digitize: 640, ascend: 640, eventh: 640, bubble: 660, spell: 660 };
  function cfxOut(fx) { return CFX_MS[fx] || 440; }   // how long a card takes to leave (app.css), before the next one comes
  function show(i) {
    cur = Math.max(0, Math.min(chunks.length - 1, i));
    chunks.forEach(function (c, k) { c.classList.toggle('current', k === cur); });
    var fx = focusing && cardFx(), cc = chunks[cur];
    if (fx && cc) { cc.setAttribute('data-cfx', fx); cc.classList.remove('cfx-in', 'cfx-out'); void cc.offsetWidth; cc.classList.add('cfx-in'); setTimeout(function () { cc.classList.remove('cfx-in'); }, 800); }
    if (focusing && cc && !fx && localStorage.getItem('omega-motion') !== 'quiet' && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) && cc.animate)
      cc.animate([{ opacity: 0, transform: 'translateY(13px) scale(.985)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
    if ($('fprog-n')) $('fprog-n').textContent = 'Card ' + (cur + 1) + ' / ' + chunks.length;
    window.scrollTo(0, 0);
  }
  function enterFocus(i) { if (!chunks.length) return; focusing = true; document.body.classList.add('focusing'); $('focusbar').hidden = false; $('btn-focus').textContent = 'Exit focus'; show(i); guardBack(); }
  function exitFocus(quiet) {
    if (!focusing) return;
    focusing = false; document.body.classList.remove('focusing'); $('focusbar').hidden = true; $('btn-focus').textContent = 'Focus';
    var c = chunks[cur]; chunks.forEach(function (x) { x.classList.remove('current'); });
    if (!quiet && c) c.scrollIntoView({ block: 'start' });
  }
  function nextCard() {   // tick it. With a card animation the card leaves first, the next one arrives, and only then is the tick saved
    if (fxBusy) return;
    var c = chunks[cur], fx = focusing && cardFx();
    if (!c) return;
    if (!fx) { toggle(c.id, true); if (cur < chunks.length - 1) show(cur + 1); else exitFocus(); return; }
    fxBusy = true;
    c.setAttribute('data-cfx', fx); c.classList.remove('cfx-in'); void c.offsetWidth; c.classList.add('cfx-out');
    setTimeout(function () {
      fxBusy = false; c.classList.remove('cfx-out');
      var last = cur >= chunks.length - 1;
      if (focusing && !last) show(cur + 1);
      // two frames later, so saving (and any reward) never lands in the middle of an animation
      var saved = false, fin = function () { if (saved) return; saved = true; toggle(c.id, true); if (focusing && last) exitFocus(); };
      requestAnimationFrame(function () { requestAnimationFrame(fin); });
      setTimeout(fin, 120);   // frames stop when the app is in the background: the tick is still saved
    }, cfxOut(fx));
  }
  $('btn-focus').addEventListener('click', function () { if (focusing) exitFocus(); else enterFocus(firstUndone()); });
  $('btn-resume').addEventListener('click', function () { var i = firstUndone(); if (focusing) show(i); else if (chunks[i]) chunks[i].scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  $('f-prev').addEventListener('click', function () { show(cur - 1); });
  $('f-next').addEventListener('click', nextCard);
  $('f-exit').addEventListener('click', function () { exitFocus(); });


  /* the Hunt's "Hold on" secret: press and hold the Level X logo for 3 seconds */
  var HHT = 0;
  document.addEventListener('pointerdown', function (e) {
    var b = e.target && e.target.closest && e.target.closest('#bar-title .brand, .side-logo');
    if (!b || !HON) return;
    function stop() { clearTimeout(HHT); b.classList.remove('hx-holding'); ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { b.removeEventListener(ev, stop); }); }
    stop();
    b.classList.add('hx-holding');
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { b.addEventListener(ev, stop); });
    HHT = setTimeout(function () { b.classList.remove('hx-holding'); hFind('hold'); }, 3000);
  });
  document.addEventListener('contextmenu', function (e) { if (e.target && e.target.closest && e.target.closest('#bar-title .brand, .side-logo')) e.preventDefault(); });

  /* ---------- clicks ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t.closest) return;
    var el;
    if (hqClick(t, e)) return;
    if (hClick(t)) return;
    if (examClick(t)) return;
    if (oexClick(t)) return;
    if (updatesClick(t)) return;
    if (remindClick(t)) return;
    if (creatorClick(t)) return;
    if (qbClick(t)) return;
    if ((el = t.closest('[data-nav]'))) {
      var nv = el.getAttribute('data-nav');
      if (top().t !== nv) { if (tab !== 'study') { top().y = window.scrollY; tab = 'study'; stack = stacks.study; } go({ t: nv }); }
      return;
    }
    if (rwClick(t)) return;
    if ((el = t.closest('[data-hit]'))) { var hit = el.getAttribute('data-hit').split('|'); openHit(hit[0], hit[1]); return; }
    if ((el = t.closest('[data-sub]'))) { go({ t: 'subject', sid: el.getAttribute('data-sub') }); return; }
    if ((el = t.closest('[data-lec]'))) {
      var lid = el.getAttribute('data-lec'), f = findLec(lid);
      if (top().t === 'home') { top().y = window.scrollY; stack.push({ t: 'subject', sid: f.s.id }); }
      store[lastKey()] = lid; save(); go({ t: 'lecture', lid: lid }); return;
    }
    if ((el = t.closest('[data-next]'))) { var nid = el.getAttribute('data-next'); store[lastKey()] = nid; save(); stack.pop(); go({ t: 'lecture', lid: nid }); return; }
    if (t.closest('[data-backto]')) { back(); return; }
    if ((el = t.closest('[data-got]'))) {
      var id = el.getAttribute('data-got'); toggle(id);
      if (!focusing && store.done[id]) { var k = chunks.indexOf(document.getElementById(id)); if (chunks[k + 1]) chunks[k + 1].scrollIntoView({ block: 'start', behavior: 'smooth' }); }
      return;
    }
    if ((el = t.closest('.opt'))) {
      var q = el.closest('.quizq'), opts = Array.prototype.slice.call(q.querySelectorAll('.opt')), ans = +q.getAttribute('data-ans'), pick = opts.indexOf(el), fb = q.querySelector('.qfb');
      opts.forEach(function (x, j) { x.classList.toggle('right', j === ans); x.classList.toggle('wrong', j === pick && j !== ans); });
      fb.hidden = false;
      fb.innerHTML = (pick === ans ? '<b>Correct.</b> ' : '<b>Not quite.</b> The answer is ' + 'abcdefg'[ans] + '. ') + esc(q.getAttribute('data-why') || '');
      return;
    }
    if ((el = t.closest('.dz'))) { var img = el.querySelector('img'), oar = el.querySelector('svg.oar'); openLb(img.getAttribute('src'), img.naturalWidth || +img.getAttribute('width'), img.naturalHeight || +img.getAttribute('height'), oar ? oar.outerHTML : ''); }   // an OSPE picture card keeps its badges
  });
  document.addEventListener('keydown', function (e) {
    if (splashKey && splashKey(e)) return;
    if (document.querySelector('.sheet-wrap')) {   // the What's new sheet: Escape or Enter closes it
      if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); closeSheet(); }
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!$('lightbox').hidden) {
      if (e.key === 'Escape') { e.preventDefault(); closeLb(); }
      else if (e.key === '+' || e.key === '=') zoomBy(1.5);
      else if (e.key === '-') zoomBy(1 / 1.5);
      else if (e.key === '0') fitZ();
      return;
    }
    if (e.key === 'Escape') { e.preventDefault(); back(); return; }
    if (hKey(e)) { e.preventDefault(); return; }
    if (qbKey(e)) { e.preventDefault(); return; }
    if (oexKey(e)) { e.preventDefault(); return; }
    if (examKey(e)) { e.preventDefault(); return; }
    if (!focusing) return;
    if (e.key === 'ArrowRight' || (e.key === 'Enter' && !t2(e))) { e.preventDefault(); nextCard(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); show(cur - 1); }
  });
  function t2(e) { return e.target.closest && e.target.closest('button,summary'); }

  /* ---------- diagram zoom (pinch, double-tap, wheel, buttons) ---------- */
  var lb = $('lightbox'), ZMAX = 6, Z = { s: 1, tx: 0, ty: 0, base: null, el: null };
  var ptrs = {}, gesture = null, lastTap = 0, lastTapXY = null, tapTimer = null;
  function openLb(src, w, h, extra) {   // extra: drawn over the picture (an OSPE picture's arrows)
    $('lb-body').innerHTML = '<div class="zf" id="zf" style="--ar:' + ((w && h) ? (w / h).toFixed(3) : '1.4') + '"><img src="' + esc(src) + '" alt="Zoomed diagram" draggable="false">' + (extra || '') + '</div>';
    lb.hidden = false; document.documentElement.classList.add('lb-open');
    Z.el = $('zf'); Z.base = null; fitZ(); guardBack();
  }
  function closeLb() { clearTimeout(tapTimer); ptrs = {}; gesture = null; lb.hidden = true; document.documentElement.classList.remove('lb-open'); $('lb-body').innerHTML = ''; Z.el = null; }
  function measure() {
    var t = Z.el.style.transform; Z.el.style.transform = 'none';
    var r = Z.el.getBoundingClientRect(), v = lb.getBoundingClientRect(); Z.el.style.transform = t;
    Z.base = { x: r.left - v.left, y: r.top - v.top, w: r.width, h: r.height, vw: v.width, vh: v.height, ox: v.left, oy: v.top };
  }
  function clampZ() {
    var b = Z.base;
    if (Z.s <= 1.001) { Z.s = 1; Z.tx = 0; Z.ty = 0; return; }
    var w = b.w * Z.s, h = b.h * Z.s;
    Z.tx = w <= b.vw ? (b.vw - w) / 2 - b.x : Math.min(-b.x, Math.max(b.vw - w - b.x, Z.tx));
    Z.ty = h <= b.vh ? (b.vh - h) / 2 - b.y : Math.min(-b.y, Math.max(b.vh - h - b.y, Z.ty));
  }
  function applyZ() {
    if (!Z.el) return;
    if (!Z.base) measure();
    clampZ();
    Z.el.style.transform = 'translate(' + Z.tx + 'px,' + Z.ty + 'px) scale(' + Z.s + ')';
    $('lb-pct').textContent = Math.round(Z.s * 100) + '%';
    $('lb-hint').hidden = Z.s > 1;
  }
  function zoomAt(fx, fy, s2) {
    if (!Z.el) return;
    if (!Z.base) measure();
    var px = fx - Z.base.ox, py = fy - Z.base.oy;
    s2 = Math.max(1, Math.min(ZMAX, s2));
    var cx = (px - Z.base.x - Z.tx) / Z.s, cy = (py - Z.base.y - Z.ty) / Z.s;
    Z.s = s2; Z.tx = px - Z.base.x - cx * s2; Z.ty = py - Z.base.y - cy * s2;
    applyZ();
  }
  function zoomBy(f) { if (!Z.el) return; if (!Z.base) measure(); zoomAt(Z.base.ox + Z.base.vw / 2, Z.base.oy + Z.base.vh / 2, Z.s * f); }
  function fitZ() { Z.s = 1; Z.tx = 0; Z.ty = 0; applyZ(); }
  function dist(a, b) { return Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)) || 1; }
  lb.addEventListener('pointerdown', function (e) {
    if (!Z.el || (e.target.closest && e.target.closest('button'))) return;
    if (!Z.base) measure();
    try { lb.setPointerCapture(e.pointerId); } catch (err) {}
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(ptrs);
    if (ids.length === 1) gesture = { kind: 'pan', x0: e.clientX, y0: e.clientY, tx0: Z.tx, ty0: Z.ty, moved: false, onPic: !!(e.target.closest && e.target.closest('#zf')) };
    else if (ids.length === 2) {
      clearTimeout(tapTimer);
      var a = ptrs[ids[0]], b = ptrs[ids[1]], mx = (a.x + b.x) / 2 - Z.base.ox, my = (a.y + b.y) / 2 - Z.base.oy;
      gesture = { kind: 'pinch', d0: dist(a, b), s0: Z.s, cx: (mx - Z.base.x - Z.tx) / Z.s, cy: (my - Z.base.y - Z.ty) / Z.s };
    }
  });
  lb.addEventListener('pointermove', function (e) {
    if (!ptrs[e.pointerId] || !gesture) return;
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(ptrs);
    if (gesture.kind === 'pinch' && ids.length >= 2) {
      var a = ptrs[ids[0]], b = ptrs[ids[1]], mx = (a.x + b.x) / 2 - Z.base.ox, my = (a.y + b.y) / 2 - Z.base.oy;
      var s2 = Math.max(1, Math.min(ZMAX, gesture.s0 * dist(a, b) / gesture.d0));
      Z.s = s2; Z.tx = mx - Z.base.x - gesture.cx * s2; Z.ty = my - Z.base.y - gesture.cy * s2; applyZ();
    } else if (gesture.kind === 'pan') {
      var dx = e.clientX - gesture.x0, dy = e.clientY - gesture.y0;
      if (Math.abs(dx) + Math.abs(dy) > 8) gesture.moved = true;
      if (gesture.moved && Z.s > 1) { Z.tx = gesture.tx0 + dx; Z.ty = gesture.ty0 + dy; applyZ(); }
    }
  });
  function endPtr(e) {
    if (!ptrs[e.pointerId]) return;
    delete ptrs[e.pointerId];
    var left = Object.keys(ptrs);
    if (gesture && gesture.kind === 'pinch') {
      if (left.length === 1) { var p = ptrs[left[0]]; gesture = { kind: 'pan', x0: p.x, y0: p.y, tx0: Z.tx, ty0: Z.ty, moved: true }; }
      else if (!left.length) gesture = null;
      return;
    }
    if (gesture && gesture.kind === 'pan' && !gesture.moved && e.type === 'pointerup') {
      var now = Date.now(), near = lastTapXY && Math.abs(lastTapXY.x - e.clientX) < 30 && Math.abs(lastTapXY.y - e.clientY) < 30;
      if (now - lastTap < 320 && near) { lastTap = 0; clearTimeout(tapTimer); if (Z.s > 1.05) fitZ(); else zoomAt(e.clientX, e.clientY, 2.5); }
      else { lastTap = now; lastTapXY = { x: e.clientX, y: e.clientY }; if (!gesture.onPic && Z.s <= 1.001) tapTimer = setTimeout(closeLb, 330); }
    }
    if (!left.length) gesture = null;
  }
  lb.addEventListener('pointerup', endPtr);
  lb.addEventListener('pointercancel', endPtr);
  lb.addEventListener('wheel', function (e) { e.preventDefault(); zoomAt(e.clientX, e.clientY, Z.s * Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
  $('lb-in').addEventListener('click', function () { zoomBy(1.5); });
  $('lb-out').addEventListener('click', function () { zoomBy(1 / 1.5); });
  $('lb-fit').addEventListener('click', fitZ);
  $('lb-close').addEventListener('click', closeLb);
  window.addEventListener('resize', function () { if (Z.el) { Z.base = null; fitZ(); } });

  /* ---------- opening animations from the shop ----------
     Each one builds its own stage behind the logo (a heart monitor, an equaliser, a brick wall, a night sky, an eye, a star tunnel)
     and app.css times it; the logo is the same drawing, revealed its own way. When it ends (or is skipped) the stage fades
     and the usual choices come up. */
  function ecgPath(W, H) {   // four heartbeats across W x H pixels: P wave, the QRS spike, T wave
    var sx = W / 1000, sy = H / 200, d = 'M0 ' + 100 * sy, x;
    function p(a, b) { return (a * sx).toFixed(1) + ' ' + (b * sy).toFixed(1); }
    for (x = 0; x < 1000; x += 250) d += 'L' + p(x + 40, 100) + 'Q' + p(x + 55, 84) + ' ' + p(x + 70, 100) + 'L' + p(x + 92, 100) + 'L' + p(x + 98, 111) + 'L' + p(x + 106, 16) + 'L' + p(x + 114, 140) +
      'L' + p(x + 121, 100) + 'L' + p(x + 150, 100) + 'Q' + p(x + 172, 76) + ' ' + p(x + 195, 100) + 'L' + p(x + 250, 100);
    return d;
  }
  function ecgRun(st) {   // the monitor dot: it moves across at a steady speed (like a real monitor), drawing the trace, with a bright piece just behind it
    var box = st.querySelector('.ecg'), W = box.clientWidth || 400, H = box.clientHeight || 200, d = ecgPath(W, H), HEAD = 54, DELAY = 250, DUR = 1700;
    box.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '"><path class="eg" d="' + d + '"/><path class="el" d="' + d + '"/><path class="eh" d="' + d + '"/><circle class="halo" r="13"/><circle class="halo h2" r="7"/><circle class="dot" r="3.6"/></svg>';
    var ps = box.querySelectorAll('path'), L = ps[1].getTotalLength(), dots = box.querySelectorAll('circle'), N = 400, xs = [], k, t0 = null;
    for (k = 0; k <= N; k++) xs.push(ps[1].getPointAtLength(L * k / N).x);
    [ps[0], ps[1]].forEach(function (q) { q.style.strokeDasharray = L + ' ' + L; q.style.strokeDashoffset = L; });
    ps[2].style.strokeDasharray = HEAD + ' ' + (L + HEAD); ps[2].style.strokeDashoffset = HEAD;
    function lenAt(x) { var lo = 0, hi = N, m; while (hi - lo > 1) { m = (lo + hi) >> 1; if (xs[m] < x) lo = m; else hi = m; } return L * hi / N; }
    function frame(now) {
      if (!st.parentNode || st.parentNode.classList.contains('settled')) return;
      if (t0 == null) t0 = now;
      var e = Math.max(0, now - t0 - DELAY), f = Math.min(1, e / DUR), len = f >= 1 ? L : lenAt(f * W), q = ps[1].getPointAtLength(len), i;
      ps[0].style.strokeDashoffset = ps[1].style.strokeDashoffset = L - len; ps[2].style.strokeDashoffset = HEAD - len;
      for (i = 0; i < dots.length; i++) { dots[i].setAttribute('cx', q.x.toFixed(1)); dots[i].setAttribute('cy', q.y.toFixed(1)); }
      if (f < 1) requestAnimationFrame(frame); else box.classList.add('end');
    }
    requestAnimationFrame(frame);
  }
  function starField(n, cols) {   // n stars over the whole screen, as the shadows of one tiny dot
    var W = window.innerWidth || 400, H = window.innerHeight || 800, s = [], i;
    for (i = 0; i < n; i++) s.push(Math.round(Math.random() * W) + 'px ' + Math.round(Math.random() * H) + 'px 0 ' + (Math.random() < .15 ? '1px' : '0') + ' ' + cols[(Math.random() * cols.length) | 0]);
    return s.join(',');
  }
  function sparkle(x, y, r) {
    var a = r * .28, f = function (v) { return v.toFixed(1); };
    return '<path class="cc" d="M' + f(x) + ' ' + f(y - r) + 'L' + f(x + a) + ' ' + f(y - a) + 'L' + f(x + r) + ' ' + f(y) + 'L' + f(x + a) + ' ' + f(y + a) + 'L' + f(x) + ' ' + f(y + r) + 'L' + f(x - a) + ' ' + f(y + a) + 'L' + f(x - r) + ' ' + f(y) + 'L' + f(x - a) + ' ' + f(y - a) + 'Z"/>';
  }
  /* ---------- the openings, richer on phones (2026-11-24): each fills the tall screen with its own scene (app.css .ph, portrait only) ---------- */
  function phRnd(a, b) { return a + Math.random() * (b - a); }
  function ecgScene() {   // a full bedside monitor: header, a V1 lead, pleth and breathing traces, and the vital signs
    return '<div class="ph mon"><div class="mon-top"><span><b>' + esc(LOGO) + '</b> · BED 01 · ADULT</span><span>ICU · LEAD II <i class="mt-bat"></i></span></div>' +
      '<div class="lead v1"><span class="ll">V1</span><div class="trace"></div></div>' +
      '<div class="lead pl"><span class="ll">PLETH</span><div class="trace"></div></div>' +
      '<div class="lead rs"><span class="ll">RESP</span><div class="trace"></div></div>' +
      '<div class="vit"><div class="v hr"><small>HR</small><b>72</b><span>bpm · sinus</span><i>♥</i></div><div class="v sp"><small>SpO₂</small><b>98</b><span>%</span></div>' +
      '<div class="v rr"><small>RESP</small><b>16</b><span>rpm</span></div><div class="v bp"><small>NIBP</small><b>118/76</b><span>(90) mmHg</span></div><div class="v tp"><small>TEMP</small><b>36.8</b><span>°C</span></div></div></div>';
  }
  function waveScene() {   // a music player around the equaliser: now playing, a spectrum, controls, notes drifting up
    var bars = '', notes = '', k;
    for (k = 0; k < 30; k++) bars += '<i style="--h:' + phRnd(.25, 1).toFixed(2) + ';animation-duration:' + phRnd(.32, .7).toFixed(2) + 's;animation-delay:-' + phRnd(0, .7).toFixed(2) + 's"></i>';
    for (k = 0; k < 9; k++) notes += '<i style="left:' + phRnd(4, 92).toFixed(1) + '%;animation-delay:' + phRnd(0, 3).toFixed(2) + 's;animation-duration:' + phRnd(3.2, 5).toFixed(2) + 's;font-size:' + phRnd(14, 26).toFixed(0) + 'px">' + (k % 3 ? '♪' : '♫') + '</i>';
    return '<div class="ph studio"><div class="np"><span class="art"><i></i><i></i><i></i></span><span class="np-t"><b>' + MOD.name + ' · focus mix</b><small>' + MOD.app + '</small>' +
      '<span class="np-bar"><i></i></span><span class="np-time"><span>1:24</span><span>3:30</span></span></span></div>' +
      '<div class="spec">' + bars + '</div><div class="ctrl"><i class="c-prev"></i><i class="c-play"></i><i class="c-next"></i></div><div class="notes">' + notes + '</div></div>';
  }
  function neonScene() {   // a night street: an OPEN sign on its wires, a small heart sign, rain, and the wet street reflecting it all
    var rain = '', k;
    for (k = 0; k < 46; k++) rain += '<i style="left:' + phRnd(-5, 100).toFixed(1) + '%;animation-delay:-' + phRnd(0, 1.2).toFixed(2) + 's;animation-duration:' + phRnd(.55, .9).toFixed(2) + 's;height:' + phRnd(14, 30).toFixed(0) + 'px"></i>';
    return '<div class="ph street"><div class="rain">' + rain + '</div><span class="wire w1"></span><span class="wire w2"></span><span class="open">OPEN</span><span class="hrs">24/7</span>' +
      '<span class="nheart">♥</span><span class="narrow">→</span><div class="puddle"><i class="r1"></i><i class="r2"></i><i class="r3"></i></div></div>';
  }
  function starScene() {   // the night sky over a hill: the Milky Way, nebula clouds, a moon, glinting stars, more shooting stars, an observatory
    var glint = '', k;
    for (k = 0; k < 7; k++) glint += '<i style="left:' + phRnd(6, 92).toFixed(1) + '%;top:' + phRnd(5, 70).toFixed(1) + '%;animation-delay:-' + phRnd(0, 2.4).toFixed(2) + 's;--s:' + phRnd(.6, 1.2).toFixed(2) + '"></i>';
    return '<div class="ph night"><i class="milky"><i class="mw-st" style="box-shadow:' + starField(160, ['#fff', '#fff3e0', '#dfe6ff']) + '"></i></i><i class="neb n1"></i><i class="neb n2"></i>' +
      '<span class="moon">' + CRESCENT_SVG + '</span><div class="glints">' + glint + '</div><i class="shoot2"></i><i class="shoot3"></i>' +
      '<svg class="hills" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true"><path style="fill:#151b40" d="M0 70 C40 50 80 56 120 66 C170 78 210 40 260 46 C310 52 340 70 400 58 V120 H0Z"/>' +
      '<path style="fill:#080b1e" d="M0 92 C50 80 90 86 140 94 C190 102 240 78 300 84 C340 88 370 96 400 90 V120 H0Z"/>' +
      '<g style="fill:#080b1e">' + [24, 38, 52, 330, 346, 362, 378].map(function (x, i) { var h = 18 + (i % 3) * 6; return '<path d="M' + x + ' ' + (92 - h) + 'L' + (x - 7) + ' 94H' + (x + 7) + 'Z"/>'; }).join('') + '</g>' +
      '<path style="fill:#070917" d="M196 66 a14 14 0 0 1 28 0 v8 h-28z"/><path style="fill:#ffd27a" d="M209 54 h4 v6 h-4z" opacity=".85"/><path style="fill:#ffd27a" d="M203 68 h3 v3 h-3z" opacity=".6"/></svg></div>';
  }
  function eyeScene() {   // an eye exam around the eye: the letter chart, a scan frame with readings, a prescription
    var rows = [['E', 1], ['F P', .74], ['T O Z', .56], ['L P E D', .42], ['P E C F D', .32], ['E D F C Z P', .24], ['F E L O P Z D', .18]];
    return '<div class="ph exam"><div class="chart">' + rows.map(function (r, i) { return '<b style="font-size:' + (r[1] * 2.3).toFixed(2) + 'rem">' + r[0] + '</b>' + (i === 5 ? '<i class="line20"><span>20/20</span></i>' : ''); }).join('') + '</div>' +
      '<div class="scan"><i class="c tl"></i><i class="c tr"></i><i class="c bl"></i><i class="c br"></i><i class="sweep"></i><span class="rd l">IOP 15 mmHg</span><span class="rd r">VA 20/20</span></div>' +
      '<div class="rx"><span><small>OD</small>SPH −0.25 · CYL −0.50 · AX 90</span><span><small>OS</small>SPH −0.50 · CYL −0.25 · AX 85</span></div></div>';
  }
  function warpScene() {   // the jump from a cockpit: tunnel rings, a ringed planet going past, canopy struts and a glowing console
    var rings = '', lights = '', k;
    for (k = 0; k < 6; k++) rings += '<i style="animation-delay:' + (k * .32).toFixed(2) + 's"></i>';
    for (k = 0; k < 18; k++) lights += '<i style="animation-delay:-' + phRnd(0, 1.4).toFixed(2) + 's;background:' + ['#5dffc0', '#ffd24f', '#7cc0ff', '#ff8ae4'][k % 4] + '"></i>';
    return '<div class="ph jump"><div class="rings">' + rings + '</div><span class="planet"><i></i></span><i class="strut s1"></i><i class="strut s2"></i>' +
      '<div class="dash"><div class="hud"><span><small>WARP</small><b>9.9</b></span><span class="bars"><i></i><i></i><i></i><i></i><i></i><i></i></span><span><small>HEADING</small><b>SS-01</b></span></div><div class="lights">' + lights + '</div></div></div>';
  }
  function spellScene() {   // a wizard's desk around the circle: an arch of runes, drifting motes, candles and an open spellbook with a glowing sigil
    var arch = '', mote = '', k, x, y, txt = '';
    for (k = 0; k < 11; k++) { x = 5 + k * 20; y = 4 + (k - 5) * (k - 5) * .9; arch += '<path transform="translate(' + x + ' ' + y.toFixed(1) + ')" d="' + RUNES[k % RUNES.length] + '" style="animation-delay:' + (.3 + k * .12).toFixed(2) + 's"/>'; }
    for (k = 0; k < 18; k++) mote += '<i style="left:' + phRnd(3, 97).toFixed(1) + '%;top:' + phRnd(12, 90).toFixed(1) + '%;animation-delay:-' + phRnd(0, 4).toFixed(2) + 's;animation-duration:' + phRnd(3, 5).toFixed(2) + 's;background:' + (k % 3 ? '#ffd36e' : '#c79bff') + '"></i>';
    for (k = 0; k < 7; k++) { y = 50 + k * 8; txt += '<path d="M30 ' + y + 'Q70 ' + (y - 5) + ' ' + (k === 6 ? 80 : 108) + ' ' + (y + 2) + '"/>'; }
    function cdl(h) { return '<span class="c" style="height:' + h + 'px"><i class="fl"></i></span>'; }
    return '<div class="ph desk"><svg class="sp-arch" viewBox="0 0 220 46" aria-hidden="true">' + arch + '</svg><div class="sp-mt">' + mote + '</div>' +
      '<div class="sp-cd l">' + cdl(46) + cdl(72) + cdl(32) + '</div><div class="sp-cd r">' + cdl(30) + cdl(64) + cdl(42) + '</div><i class="sp-bg"></i>' +
      '<svg class="sp-bk" viewBox="0 0 240 132" aria-hidden="true"><path d="M8 40Q120 22 232 40L236 118Q120 100 4 118Z" style="fill:#3a1d2e" stroke="#b08a3e" stroke-width="1.5"/>' +
      '<path d="M18 112Q70 100 118 114M122 114Q170 100 222 112" stroke="#d8c49c" stroke-width="2.5" fill="none"/>' +
      '<path d="M18 36Q70 26 118 40V110Q70 96 18 108Z" style="fill:#f1e2c0"/><path d="M122 40Q170 26 222 36V108Q170 96 122 110Z" style="fill:#f1e2c0"/>' +
      '<path d="M120 40V112" stroke="#c9b48a" stroke-width="1.4"/><g stroke="#8a6d4a" stroke-width="1.2" stroke-linecap="round" fill="none" opacity=".7">' + txt + '</g>' +
      '<g class="sp-sg" fill="none" stroke="#9b5cff" stroke-width="1.4"><circle cx="172" cy="72" r="20"/><circle cx="172" cy="72" r="14"/><path pathLength="140" stroke-linejoin="round" d="M172 52L173.53 68.3L180.49 63.51L175.7 70.47L192 72L175.7 73.53L180.49 80.49L173.53 75.7L172 92L170.47 75.7L163.51 80.49L168.3 73.53L152 72L168.3 70.47L163.51 63.51L170.47 68.3Z"/></g>' +
      '<path d="M150 104V128L155 123L160 128V102" style="fill:#8a1f3a"/></svg></div>';
  }
  function sysScene() {   // a boot console around the AI core: a status bar, a module checklist, load meters and a live graph
    var rows = ['MEMORY', 'LECTURES', 'FLASHCARDS', 'DIAGRAMS', 'Q BANK', 'FOCUS MODULE'], log = '', g = '', k;
    rows.forEach(function (r, i) { log += '<p style="animation-delay:' + (.35 + i * .3).toFixed(2) + 's"><span>' + r + '</span><i></i><b>[ OK ]</b></p>'; });
    for (k = 0; k < 28; k++) g += '<i style="--h:' + phRnd(.2, 1).toFixed(2) + ';animation-delay:-' + phRnd(0, .5).toFixed(2) + 's"></i>';
    function mt(n, v) { return '<div class="mt"><small>' + n + '</small><b><i style="--to:' + (v / 100) + '"></i></b><em>' + v + '%</em></div>'; }
    return '<div class="ph sys"><div class="sy-top"><span><i class="dot"></i>SS-OS 2.26</span><span>NODE 01 · SECURE LINK</span></div><div class="sy-log">' + log + '</div>' +
      '<div class="sy-m">' + mt('CPU', 86) + mt('MEM', 64) + mt('SYNC', 100) + '</div><div class="sy-g">' + g + '</div></div>';
  }
  function cmdScene() {   // a late-night coding desk around the terminal: a menu bar at 03:47, an exam reminder, the build log and a status bar
    var logs = [['$', ' npm run cram', ''], ['>', ' ss-study@2.26 cram', 'mu'], ['✓', ' lectures loaded', 'ok'], ['✓', ' flashcards loaded', 'ok'], ['!', ' warning: sleep() is deprecated', 'wa'], ['!', ' warning: caffeine level critical', 'wa'], ['✗', ' error: brain.cards overflow', 'er']], p = '';
    logs.forEach(function (l, i) { p += '<p class="' + l[2] + '" style="animation-delay:' + (.45 + i * .3).toFixed(2) + 's"><b>' + l[0] + '</b>' + esc(l[1]) + '</p>'; });
    return '<div class="ph term"><div class="tm-bar"><b>●</b><span>Study</span><span>File</span><span>Edit</span><span>Run</span><em><i class="bat"></i>4% · 03:47</em></div>' +
      '<div class="tm-toast"><small>REMINDER</small><b>Exam tomorrow</b><span>8:00 AM · ' + MOD.name + '</span></div>' +
      '<div class="tm-log"><div class="tm-h"><span>TERMINAL</span><span>PROBLEMS <u>3</u></span><span>OUTPUT</span></div>' + p + '</div>' +
      '<div class="tm-st"><span>⎇ main</span><span>! 2 ✗ 1</span><em>Ln 6, Col 24 · UTF-8 · JavaScript</em></div></div>';
  }
  function bsodScene() {   // the blue screen's QR code and support lines, like the real one
    var N = 21, d = '', x, y;
    function fin(a, b) { return 'M' + a + ' ' + b + 'h7v7h-7zM' + (a + 1) + ' ' + (b + 1) + 'v5h5v-5zM' + (a + 2) + ' ' + (b + 2) + 'h3v3h-3z'; }
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      if ((x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)) continue;
      if (y === 6 || x === 6 ? (x + y) % 2 === 0 : Math.random() < .48) d += 'M' + x + ' ' + y + 'h1v1h-1z';
    }
    return '<div class="ph bqr"><svg viewBox="-1 -1 23 23" aria-hidden="true"><rect x="-1" y="-1" width="23" height="23" style="fill:#fff"/><path fill-rule="evenodd" style="fill:#0b3aa8" d="' + fin(0, 0) + fin(14, 0) + fin(0, 14) + d + '"/></svg>' +
      '<div><p>For more information about this issue and possible fixes, visit <b>level-x/stopcode</b></p><p>If you call a study buddy, give them this info:<br>Stop code: TOO_MUCH_KNOWLEDGE</p></div></div>';
  }
  function phVB(frac, vbH) {   // a scene strip's viewBox width matching the screen (frac = the strip's share of the height): a wide screen gets more of the drawing, not a blown-up copy
    var w = window.innerWidth || 400, h = (window.innerHeight || 800) * frac;
    return Math.max(400, Math.round(vbH * w / Math.max(1, h)));
  }
  function phTile(W, part) {   // a 400-wide drawing repeated across a strip W wide, centred
    var o = (W - 400) / 2, s = '', x;
    for (x = o - Math.ceil(o / 400) * 400; x < W; x += 400) s += '<g transform="translate(' + x.toFixed(1) + ' 0)">' + part + '</g>';
    return s;
  }
  function rebirthScene() {   // a volcanic night around the phoenix: ash drifting up, sparks, glowing cracks in the ground, feathers falling after the wings open
    var sp = '', fe = '', k, F = '<svg viewBox="0 0 12 40" aria-hidden="true"><path d="M6 0C10.5 8 11.5 21 6 37C.5 21 1.5 8 6 0Z" style="fill:#ffab3d"/><path d="M6 2C8.5 10 8.8 21 6 33C3.2 21 3.5 10 6 2Z" style="fill:#ffe08a" opacity=".7"/><path d="M6 4V40" stroke="#fff4c8" stroke-width=".8"/></svg>';
    for (k = 0; k < 20; k++) sp += '<i style="left:' + phRnd(3, 97).toFixed(1) + '%;--x:' + phRnd(-10, 10).toFixed(0) + 'vw;animation-delay:-' + phRnd(0, 3).toFixed(2) + 's;animation-duration:' + phRnd(2.2, 3.8).toFixed(2) + 's"></i>';
    for (k = 0; k < 7; k++) fe += '<i style="left:' + (8 + k * 13 + phRnd(-4, 4)).toFixed(1) + '%;--x:' + phRnd(-14, 14).toFixed(0) + 'vw;--r:' + phRnd(-220, 220).toFixed(0) + 'deg;animation-delay:' + phRnd(2.3, 2.9).toFixed(2) + 's;animation-duration:' + phRnd(2.4, 3.2).toFixed(2) + 's">' + F + '</i>';
    var W = phVB(.19, 120), edge = 'M0 40C60 30 110 44 160 38C220 30 260 46 320 36C360 30 380 38 400 40',
      ck = 'M20 50L34 58L30 70L44 82L40 96L52 120M34 58L48 55L60 60M44 82L58 86M100 44L96 56L108 66L102 80L114 94L110 120M108 66L124 64L132 70M102 80L88 88M170 40L176 52L166 64L178 76L170 92L180 120M176 52L192 50M178 76L194 82M240 42L232 56L244 68L236 84L246 100M244 68L260 66L268 72M236 84L222 92M300 40L306 54L296 66L310 78L302 96L312 120M306 54L322 52M310 78L326 84M360 36L354 50L366 62L358 78M366 62L382 60';
    return '<div class="ph pyre"><i class="py-ash" style="box-shadow:' + starField(70, ['#8a7a74', '#5d504c', '#c9a49a']) + '"></i><i class="py-ash a2" style="box-shadow:' + starField(40, ['#ffb070', '#9a8780']) + '"></i>' +
      '<div class="py-sp">' + sp + '</div><svg class="py-gr" viewBox="0 0 ' + W + ' 120" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' +
      phTile(W, '<path d="' + edge + 'V120H0Z" style="fill:#1e0907"/><path d="' + edge + '" fill="none" stroke="#ff6a1a" stroke-opacity=".45" stroke-width="1.4"/>' +
        '<path d="' + ck + '" fill="none" stroke="#6a2008" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>') + '</svg>' +
      '<svg class="py-ck" viewBox="0 0 ' + W + ' 120" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + phTile(W, '<path d="' + ck + '" fill="none" stroke="#ff8a24" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>') + '</svg>' +
      '<div class="py-fe">' + fe + '</div></div>';
  }
  function bloodScene() {   // a gothic night under the blood moon: a castle with lit windows, two dead trees, graves and an iron fence
    var fence = '', k, Wc = phVB(.27, 200), Wy = phVB(.10, 50), dc = ((Wc - 400) / 2).toFixed(1), dy = ((Wy - 400) / 2).toFixed(1);
    var tree = '<svg viewBox="0 0 120 260" preserveAspectRatio="xMinYMax meet" aria-hidden="true"><g fill="none" stroke="#0b0206" stroke-linecap="round">' +
      '<path d="M60 262C58 220 64 190 56 160C50 136 60 112 52 88" stroke-width="10"/><path d="M56 160C40 146 26 140 10 120M58 130C76 116 90 104 104 80" stroke-width="5.5"/>' +
      '<path d="M52 88C44 70 40 54 26 40M52 88C60 66 70 52 82 30" stroke-width="4.5"/><path d="M26 40C20 30 14 26 6 22M82 30C86 20 94 14 102 10M104 80C110 74 116 72 120 70M10 120C6 112 2 108 -2 104M40 146C36 136 30 132 24 130M70 52C76 48 80 48 86 50" stroke-width="2.4"/></g></svg>';
    for (k = 0; k <= Wy; k += 13) fence += 'M' + k + ' 50V24M' + (k - 2.5) + ' 26L' + k + ' 18L' + (k + 2.5) + ' 26';
    return '<div class="ph goth"><i class="gt-glow"></i><svg class="gt-cas" viewBox="0 0 ' + Wc + ' 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g class="sil" style="fill:#120208">' +
      '<path d="M0 174H' + Wc + 'V200H0Z"/><g transform="translate(' + dc + ' 0)">' +
      '<path d="M0 172C80 152 140 142 200 144C270 146 330 158 400 170V200H0Z"/><path d="M170 150V74h8v-6h8v6h8v-6h12v6h8v-6h8v6h8V150Z"/><path d="M190 76V32h20v44Z"/><path d="M186 34L200 4L214 34Z"/>' +
      '<path d="M128 150V88h22v62Z"/><path d="M124 90L139 58L154 90Z"/><path d="M250 150V82h24v68Z"/><path d="M246 84L262 48L278 84Z"/>' +
      '<path d="M150 150V112h4v-5h6v5h4v-5h6v5V150Z"/><path d="M230 150V114h5v-5h5v5h5v-5h5v41Z"/><path d="M100 152V122h5v-5h6v5h6v-5h6v5h5v30Z"/><path d="M274 152V120h6v-5h6v5h6v-5h6v5h6v32Z"/></g></g></svg>' +
      '<svg class="gt-win" viewBox="0 0 ' + Wc + ' 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g class="sil" style="fill:#ff5a3c"><g transform="translate(' + dc + ' 0)"><path d="M197 48h6v10h-6zM181 92h6v10h-6zM213 92h6v10h-6zM136 102h5v8h-5zM259 96h5v8h-5zM195 122a5 5 0 0 1 10 0v12h-10z"/></g></g></svg>' +
      '<span class="gt-tree l">' + tree + '</span><span class="gt-tree r">' + tree + '</span>' +
      '<svg class="gt-yard" viewBox="0 0 ' + Wy + ' 50" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g class="sil" style="fill:#070104"><g transform="translate(' + dy + ' 0)"><path d="M60 50V30a11 11 0 0 1 22 0V50Z"/><path d="M96 50V36a8 8 0 0 1 16 0V50Z"/><path d="M296 50V22h6v6h8v6h-8v16Z"/><path d="M318 50V32a10 10 0 0 1 20 0V50Z"/></g></g>' +
      '<path d="' + fence + 'M0 30H' + Wy + 'M0 44H' + Wy + '" fill="none" stroke="#070104" stroke-width="2.2"/></svg></div>';
  }
  function lunarScene() {   // the eclipse's phases along the top, a pine forest on the horizon and a lake whose reflection turns red with the moon
    var W = phVB(.132, 60), tr = '', x, h, j, w;
    for (x = -4; x < W + 10; x += phRnd(7, 12)) {
      h = phRnd(16, 42); w = h * .3;
      for (j = 0; j < 3; j++) tr += 'M' + (x - w * (.55 + j * .3)).toFixed(1) + ' ' + (60 - h + h * (.12 + j * .26)).toFixed(1) + 'L' + x.toFixed(1) + ' ' + (60 - h + j * h * .26).toFixed(1) + 'L' + (x + w * (.55 + j * .3)).toFixed(1) + ' ' + (60 - h + h * (.12 + j * .26)).toFixed(1) + 'Z';
    }
    return '<div class="ph lake"><div class="lu-ph"><small>TOTAL LUNAR ECLIPSE</small><span><i></i><i></i><i></i><i></i><i></i></span></div>' +
      '<svg class="lu-tr" viewBox="0 0 ' + W + ' 60" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + phTile(W, '<path d="M0 46C80 34 150 42 220 38C300 34 350 44 400 46V60H0Z" style="fill:#0b0e24"/>') +
      '<path d="' + tr + 'M0 58H' + W + 'V60H0Z" style="fill:#04050d"/></svg>' +
      '<div class="lu-lk"><i class="lu-rf w"></i><i class="lu-rf r"></i></div></div>';
  }
  function solarScene() {   // the partial phases arcing across the top, mountains on the horizon and people watching with a telescope
    function man(x, s, arm) {
      var y = 68, f = function (n) { return (n * s).toFixed(1); };
      return '<circle cx="' + x + '" cy="' + (y - 31 * s).toFixed(1) + '" r="' + f(4.2) + '"/><path d="M' + (x - 5 * s) + ' ' + (y - 26 * s) + 'Q' + x + ' ' + (y - 28 * s) + ' ' + (x + 5 * s) + ' ' + (y - 26 * s) + 'L' + (x + 6 * s) + ' ' + (y - 12 * s) + 'L' + (x + 3.5 * s) + ' ' + (y - 12 * s) + 'L' + (x + 3.5 * s) + ' ' + y + 'L' + (x + .8 * s) + ' ' + y + 'L' + x + ' ' + (y - 10 * s) + 'L' + (x - .8 * s) + ' ' + y + 'L' + (x - 3.5 * s) + ' ' + y + 'L' + (x - 3.5 * s) + ' ' + (y - 12 * s) + 'L' + (x - 6 * s) + ' ' + (y - 12 * s) + 'Z"/>' +
        (arm ? '<path d="M' + (x + 4 * s) + ' ' + (y - 24 * s) + 'L' + (x + 13 * s) + ' ' + (y - 37 * s) + '" stroke="#06070f" stroke-width="' + f(2.4) + '" stroke-linecap="round"/>' : '');
    }
    var W = phVB(.17, 90), d = ((W - 400) / 2).toFixed(1);
    return '<div class="ph eclp"><div class="so-ph"><span><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><small>TOTAL SOLAR ECLIPSE</small></div>' +
      '<svg class="so-gr" viewBox="0 0 ' + W + ' 90" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + phTile(W, '<path d="M0 44L40 38L70 46L110 26L150 44L190 34L230 48L270 30L310 42L350 28L400 44V90H0Z" style="fill:#121430"/>') +
      '<g class="sil" style="fill:#06070f"><path d="M0 67H' + W + 'V90H0Z"/><g transform="translate(' + d + ' 0)"><path d="M0 70C80 62 160 66 240 64C300 62 350 66 400 64V90H0Z"/>' + man(150, 1, 1) + man(166, .72, 0) + man(236, .95, 0) +
      '<path d="M262 68L270 50L278 68M270 50V68" stroke="#06070f" stroke-width="1.6" style="fill:none"/><rect x="258" y="43" width="26" height="6" rx="2" transform="rotate(-35 270 46)"/></g></g></svg></div>';
  }
  function eyeStage() {   // an eye: white with faint veins, an iris of fibres with an amber ring, the pupil and two catchlights, eyelids and lashes
    var fib = '', lash = '', k, a, c, t, x, y;
    for (k = 0; k < 72; k++) {
      a = k * 5 * Math.PI / 180; c = k % 3 === 0 ? '#d4f3ff' : k % 3 === 1 ? '#1a62a6' : '#5ab8ea';
      fib += '<path d="M' + (Math.cos(a) * 14.5).toFixed(1) + ' ' + (Math.sin(a) * 14.5).toFixed(1) + 'L' + (Math.cos(a + .06) * 33).toFixed(1) + ' ' + (Math.sin(a + .06) * 33).toFixed(1) + '" stroke="' + c + '" stroke-width="' + (k % 2 ? .8 : 1.3) + '" opacity=".5"/>';
    }
    for (t = .12; t < .9; t += .065) {   // lashes along the upper lid, curling outward
      x = (1 - t) * (1 - t) * -98 + t * t * 98; y = 2 * t * (1 - t) * -78;
      lash += '<path class="lash" d="M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'q' + ((t - .5) * 10).toFixed(1) + ' -9 ' + ((t - .5) * 24).toFixed(1) + ' -13"/>';
    }
    return '<div class="eyewrap"><div class="eye"><div class="ball"><svg viewBox="-100 -60 200 120" preserveAspectRatio="none">' +
      '<defs><radialGradient id="eyw" cx=".5" cy=".5" r=".62"><stop offset="0" stop-color="#ffffff"/><stop offset=".68" stop-color="#f1ecf4"/><stop offset="1" stop-color="#b9adc9"/></radialGradient>' +
      '<radialGradient id="eyi" cx=".5" cy=".5" r=".5"><stop offset=".3" stop-color="#9de0ff"/><stop offset=".72" stop-color="#2a7fc4"/><stop offset="1" stop-color="#0b2f5c"/></radialGradient>' +
      '<linearGradient id="eys" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1a3a" stop-opacity=".45"/><stop offset=".38" stop-color="#2a1a3a" stop-opacity="0"/></linearGradient></defs>' +
      '<rect x="-100" y="-60" width="200" height="120" fill="url(#eyw)"/>' +
      '<path d="M-96 6Q-82 1-71 9M-92-8Q-80-5-69-12M96 4Q83 0 73 8M90-10Q80-7 70-14" fill="none" stroke="#e69aae" stroke-width=".8" opacity=".55"/>' +
      '<rect x="-100" y="-60" width="200" height="120" fill="url(#eys)"/></svg></div>' +
      '<div class="irisL"><svg viewBox="-34 -34 68 68"><circle r="34" fill="url(#eyi)"/>' + fib + '<circle r="18.5" fill="none" stroke="#ffd58a" stroke-width="2.4" opacity=".5"/><circle r="33.5" fill="none" stroke="#06203f" stroke-width="3.2"/></svg><i class="pp"></i><svg viewBox="-34 -34 68 68"><ellipse cx="-11" cy="-13" rx="6.5" ry="4.6" fill="#fff" opacity=".9"/><circle cx="10" cy="9" r="2.4" fill="#fff" opacity=".65"/></svg></div>' +
      '<i class="lid up"></i><i class="lid dn"></i></div>' +
      '<svg class="eyeline" viewBox="-100 -60 200 120" preserveAspectRatio="none"><path d="M-98 0Q0-78 98 0Q0 78-98 0Z"/>' + lash + '</svg></div>';
  }
  /* ---------- the pens of the openings: each set's opening writes the logo with its own tip ---------- */
  var TIPS = {
    blood: '<circle r="10" style="fill:#ff2a3a" opacity=".22"/><path style="fill:#c2142e" d="M0 -10C3 -5 6.4 -1 6.4 3A6.4 6.4 0 0 1 -6.4 3C-6.4 -1 -3 -5 0 -10Z"/><ellipse cx="-2.2" cy="2" rx="1.5" ry="2.4" style="fill:#ff9aa8" opacity=".85"/>',
    moon: '<circle r="16" style="fill:#ff5a3a" opacity=".15"/><circle r="10" style="fill:#ff7a4a" opacity=".22"/><circle r="6.6" style="fill:#9c2c1b"/><circle cx="-1" cy="-1" r="5.2" style="fill:#c94a30" opacity=".6"/>' +   // a blood moon in eclipse: red, with a thin lit edge
      '<circle cx="1.9" cy="-2.1" r="1.3" style="fill:#6e1c10" opacity=".75"/><circle cx="2.6" cy="2.4" r=".9" style="fill:#6e1c10" opacity=".65"/><circle cx="-1.4" cy="3" r=".7" style="fill:#6e1c10" opacity=".55"/>' +
      '<path style="fill:#fff1dc" d="M0 -6.6A6.6 6.6 0 0 0 0 6.6A8.2 8.2 0 0 1 0 -6.6Z"/>',
    sun: '<circle r="16" style="fill:#ffb02e" opacity=".16"/><circle r="10.5" style="fill:#ffd86b" opacity=".28"/>' + (function () {   // a little sun: twelve rays, long and short
      var d = '', k, a, R, b = .24;
      for (k = 0; k < 12; k++) { a = k * Math.PI / 6; R = k % 2 ? 8.8 : 12; d += 'M' + (Math.cos(a - b) * 5.2).toFixed(2) + ' ' + (Math.sin(a - b) * 5.2).toFixed(2) + 'L' + (Math.cos(a) * R).toFixed(2) + ' ' + (Math.sin(a) * R).toFixed(2) + 'L' + (Math.cos(a + b) * 5.2).toFixed(2) + ' ' + (Math.sin(a + b) * 5.2).toFixed(2) + 'Z'; }
      return '<path style="fill:#ffc23a" d="' + d + '"/>';
    })() + '<circle r="5.8" style="fill:#ff8f1c"/><circle r="4.6" style="fill:#ffd23f"/><circle cx="-1.4" cy="-1.4" r="2" style="fill:#fff6c8"/>',
    glitch: '<rect x="-7" y="-8" width="10" height="16" style="fill:#00f0ff" opacity=".85"/><rect x="-3" y="-8" width="10" height="16" style="fill:#ff2bd6" opacity=".85"/><rect x="-5" y="-8" width="10" height="16" style="fill:#f4f7ff"/>',
    boot: '<rect x="-8" y="-11" width="16" height="22" style="fill:#3fd68a" opacity=".2"/><rect x="-5" y="-8" width="10" height="16" style="fill:#3fd68a"/>',
    bsod: '<rect x="-8" y="-11" width="16" height="22" style="fill:#fff" opacity=".18"/><rect x="-5" y="-8" width="10" height="16" style="fill:#fff"/>',
    cmd: '<rect x="-8" y="-11" width="16" height="22" style="fill:#39ff88" opacity=".2"/><rect x="-5" y="-8" width="10" height="16" style="fill:#39ff88"/>',
    laser: '<circle r="12" style="fill:#00e5ff" opacity=".18"/><circle r="7" style="fill:none" stroke="#7cf0ff" stroke-width="1"/><path style="fill:none" stroke="#7cf0ff" stroke-width="1" d="M-13 0H-5M5 0H13M0 -13V-5M0 5V13"/><circle r="3" style="fill:#eaffff"/>',
    quill: '<circle r="11" style="fill:#ffe08a" opacity=".25"/><g transform="rotate(-38) translate(-3 -42)"><path style="fill:#fffdf6" stroke="#d4a43a" stroke-width=".8" d="M3 42C-2 32 -4 18 2 4C4 0 9 -2 11 -2C10 6 9 16 7 24C6 31 4 37 3 42Z"/><path style="fill:none" stroke="#d4a43a" stroke-width=".9" d="M3 42C5 27 7 13 10 0"/></g><circle r="2.6" style="fill:#ffe08a"/>',
    spark: '<circle r="15" style="fill:#7c4dff" opacity=".2"/><g transform="rotate(-20)"><ellipse rx="11" ry="3.4" style="fill:none" stroke="#b48cff" stroke-width="1.6" opacity=".8"/>' +   // a tiny black hole: disc behind, dark core, disc in front
      '<circle r="5.4" style="fill:#c9a8ff" opacity=".35"/><circle r="4.2" style="fill:#05010c" stroke="#f4eaff" stroke-width=".8"/><path style="fill:none" stroke="#fff4ff" stroke-width="1.6" stroke-linecap="round" d="M-11 0A11 3.4 0 0 0 11 0"/></g>',
    heart: '<circle r="13" style="fill:#ffd0e8" opacity=".35"/><path style="fill:#ff7ab4" d="M0 7C-5 3 -8 .4 -8 -2.8A3.9 3.9 0 0 1 0 -4.6A3.9 3.9 0 0 1 8 -2.8C8 .4 5 3 0 7Z"/><circle cx="-3.2" cy="-2.6" r="1.2" style="fill:#fff" opacity=".8"/>',
    wand: '<circle r="14" style="fill:#ffd36e" opacity=".2"/><g transform="rotate(-40)"><rect x="-1.3" y="4" width="2.6" height="21" rx="1.3" style="fill:#3b2414"/><rect x="-1.6" y="6" width="3.2" height="1.4" style="fill:#d9a640"/><rect x="-1.6" y="19" width="3.2" height="2.2" style="fill:#d9a640"/></g>' +   // a wand: dark rod, gold bands, a turning star at its tip
      '<g class="ts"><path style="fill:#ffe9a8" stroke="#c8902a" stroke-width=".6" d="' + star5(0, 0, 7.5, 3.1) + '"/></g><circle cx="-8" cy="-6" r=".9" style="fill:#fff3c4"/><circle cx="6.5" cy="-8.5" r=".7" style="fill:#fff3c4"/><circle cx="-5" cy="8" r=".6" style="fill:#fff3c4"/>',
    petal: '<ellipse rx="7.4" ry="4.8" transform="rotate(30)" style="fill:#ff9ab8"/><ellipse rx="3" ry="1.6" transform="rotate(30) translate(1 -1)" style="fill:#fff" opacity=".7"/>',
    flame: '<circle r="13" style="fill:#ff8a1c" opacity=".25"/><g transform="translate(-6 -17) scale(.6)">' + inlFill(FLAME).replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</g>'
  };
  var INKS = {   // the mark each pen leaves where a stroke ends
    moon: '<path style="fill:#fff6e0" d="M0 -6L1.4 -1.4L6 0L1.4 1.4L0 6L-1.4 1.4L-6 0L-1.4 -1.4Z"/>',
    sun: '<circle r="5" style="fill:none" stroke="#fff6d0" stroke-width="1.4"/><circle r="2" style="fill:#fff"/>',
    glitch: '<rect x="-6" y="-3" width="6" height="3" style="fill:#00f0ff"/><rect x="1" y="1" width="5" height="3" style="fill:#ff2bd6"/><rect x="-2" y="-1" width="3" height="3" style="fill:#f4f7ff"/>',
    laser: '<circle r="4.2" style="fill:#04202e" stroke="#00e5ff" stroke-width="1.2"/><circle r="1.6" style="fill:#eaffff"/>',
    quill: '<path style="fill:#ffe08a" d="M0 -5.5L1.3 -1.3L5.5 0L1.3 1.3L0 5.5L-1.3 1.3L-5.5 0L-1.3 -1.3Z"/>',
    spark: '<circle r="6" style="fill:#c8a8ff" opacity=".5"/><circle r="2.4" style="fill:#fff"/>',
    heart: '<path style="fill:#ff9ac8" d="M0 4.4C-3 2 -5 .3 -5 -1.8A2.4 2.4 0 0 1 0 -2.9A2.4 2.4 0 0 1 5 -1.8C5 .3 3 2 0 4.4Z"/>',
    wand: '<path style="fill:none" stroke="#ffd36e" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" transform="scale(.7) translate(-5 -7)" d="M5 1V13M1 7L5 3L9 7L5 11Z"/>',
    petal: '<ellipse rx="4.6" ry="2.8" transform="rotate(-20)" style="fill:#ffb3cc"/>',
    flame: '<circle r="2.6" style="fill:#ffd36e"/><circle r="5" style="fill:#ff8a1c" opacity=".35"/>'
  };
  function inkMark(kind) { return function (o, g, at) { var q = at(o, o.L); g.insertAdjacentHTML('beforeend', '<g transform="translate(' + q.x.toFixed(1) + ' ' + q.y.toFixed(1) + ')"><g class="ik ik-' + kind + '">' + INKS[kind] + '</g></g>'); }; }
  function bloodInk(o, g, at) {   // a drip of blood hangs from the lowest point of each stroke the drop has written
    var best = null, k, q;
    for (k = 0; k <= 16; k++) { q = at(o, o.L * k / 16); if (!best || q.y > best.y) best = q; }
    if (best) g.insertAdjacentHTML('beforeend', '<g transform="translate(' + best.x.toFixed(1) + ' ' + (best.y + 2).toFixed(1) + ')"><path class="drip" style="fill:#a00c22" d="M-1.7 0V' + (k = (5 + Math.random() * 6).toFixed(1)) + 'A1.7 1.7 0 0 0 1.7 ' + k + 'V0Z"/></g>');
  }
  var INTROS = {
    intro_ecg: { ms: 3400, run: ecgRun, stage: function () {
      return '<div class="ecg-grid"></div><div class="ecg"></div><span class="bpm"><b>♥</b> 72 BPM</span><i class="pulse"></i><i class="pulse p2"></i>' + ecgScene();
    } },
    intro_wave: { ms: 3300, stage: function () {
      var s = '', k;
      for (k = 0; k < 44; k++) s += '<i style="--k:' + k + ';--h:' + (.22 + Math.random() * .78).toFixed(2) + ';animation-duration:' + (.28 + Math.random() * .3).toFixed(2) + 's;animation-delay:-' + (Math.random() * .6).toFixed(2) + 's"></i>';
      return '<div class="eqz"><div class="eq">' + s + '</div></div><i class="sring"></i><i class="sring"></i><i class="sring"></i>' + waveScene();
    } },
    intro_neon: { ms: 3100, glow: 1, stage: function () { return '<div class="wall"></div><i class="wash"></i>' + neonScene(); } },
    intro_stars: { ms: 3500, stars: 1, stage: function () {
      return '<div class="sky"></div><i class="st1" style="box-shadow:' + starField(90, ['#fff', '#dfe6ff', '#fff0d0']) + '"></i><i class="st2" style="box-shadow:' + starField(60, ['#fff', '#cfd9ff']) + '"></i><i class="shoot"></i>' + starScene();
    } },
    intro_eye: { ms: 3700, stage: function () { return eyeStage() + eyeScene(); } },
    intro_spell: { ms: 4300, tip: 'wand', t0: 2650, ink: inkMark('wand'), stage: function () {   // a magic circle draws itself, its runes light up one by one, power gathers in the middle and bursts out
      var r = '', k, a;
      for (k = 0; k < 16; k++) { a = k * 22.5; r += '<i style="--a:' + a + 'deg;--d:' + tlR(30, 55).toFixed(0) + 'vmax"><svg viewBox="0 0 10 14" fill="none"><path style="fill:none" d="' + RUNES[k % RUNES.length] + '" stroke="#ffd36e" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg></i>'; }
      return '<div class="spbg"></div>' + spellScene() + '<i class="spglow"></i><span class="spc">' + magicCircle(1) + '</span><div class="spr">' + r + '</div><i class="spfl"></i>';
    } },
    intro_dreamy: { ms: 4400, tip: 'heart', t0: 2350, ink: inkMark('heart'), stage: function () {   // a sleepy pastel night: the crescent moon dozes (z z z), clouds drift in, a rainbow arcs over, soap bubbles float up and pop into sparkles, the sky turns to a pastel morning and the logo writes itself
      var b = '', z = '', s = '', k;
      for (k = 0; k < 13; k++) b += '<i class="bub" style="left:' + tlR(4, 90).toFixed(1) + '%;--z:' + tlR(6, 14).toFixed(1) + 'vmin;--x:' + Math.round(tlR(-26, 26)) + 'px;animation-delay:' + tlR(1, 2.5).toFixed(2) + 's;animation-duration:' + tlR(1.5, 2.2).toFixed(2) + 's"><b></b></i>';
      for (k = 0; k < 3; k++) z += '<i style="animation-delay:' + (.5 + k * .42).toFixed(2) + 's">z</i>';
      for (k = 0; k < 22; k++) s += '<i style="left:' + tlR(3, 97).toFixed(1) + '%;top:' + tlR(3, 62).toFixed(1) + '%;animation-delay:-' + tlR(0, 1.6).toFixed(2) + 's"></i>';
      return '<div class="dmnight"></div><div class="dmday"></div><div class="dmst">' + s + '</div><i class="dmbow"></i>' +
        '<span class="dmmoon"><i class="mg"></i>' + inlFill(CRESCENT_SVG) + '<span class="zz">' + z + '</span></span>' +
        '<span class="dmcl l">' + cloudBank(41, 8).replace(/rwg-cbank\)/g, 'rwg-cbankp)') + '</span><span class="dmcl r">' + cloudBank(23, 8) + '</span><div class="dmbb">' + b + '</div><div class="dmfl">' + floaters(14, 'dmf') + '</div><i class="dmglow"></i>';
    } },
    intro_collapse: { ms: 4600, tip: 'spark', t0: 2700, ink: inkMark('spark'), stage: function () {   // a hit cracks the screen, the cracks spread, it shatters into glass shards that tumble away into a violet void, light bursts out of it and the logo appears
      var C = [56, 42], A = [], R = [11, 27, 175], P = [], sh = '', cr = '', gl = '', st = '', k, j, r;
      for (k = 0; k < 13; k++) A.push((k * 360 / 13 + tlR(-9, 9)) * Math.PI / 180);
      for (j = 0; j < 3; j++) { P.push([]); for (k = 0; k < 13; k++) { r = R[j] * (j < 2 ? tlR(.78, 1.22) : 1); P[j].push([C[0] + Math.cos(A[k]) * r, C[1] + Math.sin(A[k]) * r]); } }
      function poly(ps) { return ps.map(function (q) { return q[0].toFixed(1) + '% ' + q[1].toFixed(1) + '%'; }).join(','); }
      function shard(ps) {
        var cx = 0, cy = 0; ps.forEach(function (q) { cx += q[0]; cy += q[1]; }); cx /= ps.length; cy /= ps.length;
        var dx = cx - C[0], dy = cy - C[1], dist = Math.min(Math.sqrt(dx * dx + dy * dy), 70);
        sh += '<i class="rcs" style="clip-path:polygon(' + poly(ps) + ');transform-origin:' + cx.toFixed(1) + '% ' + cy.toFixed(1) + '%;--x:' + (dx * tlR(.5, 1)).toFixed(1) + 'vw;--y:' + (dy * tlR(.4, .9) + tlR(40, 80)).toFixed(1) + 'vh;--z:' + Math.round(tlR(-320, 160)) +
          'px;--rx:' + Math.round(tlR(-140, 140)) + 'deg;--ry:' + Math.round(tlR(-140, 140)) + 'deg;--rz:' + Math.round(tlR(-100, 100)) + 'deg;--g:' + Math.round(tlR(95, 170)) + 'deg;animation-delay:' + (.95 + dist * .007 + tlR(0, .07)).toFixed(2) + 's"></i>';
      }
      for (k = 0; k < 13; k++) { j = (k + 1) % 13; shard([C, P[0][k], P[0][j]]); shard([P[0][k], P[1][k], P[1][j], P[0][j]]); shard([P[1][k], P[2][k], P[2][j], P[1][j]]); }
      for (k = 0; k < 13; k++) cr += '<path pathLength="100" style="fill:none;animation-delay:' + (.3 + k * .025).toFixed(3) + 's" d="M' + C.join(' ') + 'L' + P[0][k].map(function (v) { return v.toFixed(1); }).join(' ') + 'L' + P[1][k].map(function (v) { return v.toFixed(1); }).join(' ') + 'L' + P[2][k].map(function (v) { return v.toFixed(1); }).join(' ') + '"/>';
      for (j = 0; j < 2; j++) { var d = 'M' + P[j][0].map(function (v) { return v.toFixed(1); }).join(' '); for (k = 1; k <= 13; k++) d += 'L' + P[j][k % 13].map(function (v) { return v.toFixed(1); }).join(' '); cr += '<path class="rg" pathLength="100" style="fill:none;animation-delay:' + (.5 + j * .16) + 's" d="' + d + '"/>'; }
      for (k = 0; k < 24; k++) gl += '<i style="--a:' + Math.round(tlR(0, 360)) + 'deg;--d:' + tlR(14, 48).toFixed(0) + 'vmax;--r:' + Math.round(tlR(-540, 540)) + 'deg;width:' + Math.round(tlR(5, 15)) + 'px;animation-delay:' + tlR(.88, 1).toFixed(2) + 's"></i>';
      for (k = 0; k < 54; k++) st += '<i style="--a:' + Math.round(tlR(0, 360)) + 'deg;--l:' + tlR(6, 20).toFixed(1) + 'vmax;animation-duration:' + tlR(.55, 1.05).toFixed(2) + 's;animation-delay:-' + tlR(0, 1).toFixed(2) + 's"></i>';
      return '<div class="rcbg"></div><div class="rcvx"><span class="v1">' + VOID_A + '</span><span class="v2">' + VOID_B + '</span></div><div class="rcst">' + st + '</div><i class="rccore"></i><i class="rcbu"></i>' +
        '<div class="rcsh">' + sh + '<svg class="rccr" viewBox="0 0 100 100" preserveAspectRatio="none">' + cr + '</svg></div><i class="rcimp"></i><div class="rcgl">' + gl + '</div><i class="rcfl"></i>';
    } },
    intro_ascend: { ms: 4400, tip: 'quill', t0: 2800, ink: inkMark('quill'), stage: function () {   // a column of light falls through the clouds, they part, golden rays burst, angel wings unfold, feathers drift down
      var r = '', f = '', k, W = '<span class="ws wp">' + inlFill(WING_AP) + '</span><span class="ws wsc">' + inlFill(WING_AS) + '</span>';
      for (k = 0; k < 12; k++) r += '<i style="--a:' + (k * 30 + tlR(-6, 6)).toFixed(0) + 'deg"></i>';
      for (k = 0; k < 16; k++) f += '<i style="left:' + tlR(5, 95).toFixed(1) + '%;--x:' + Math.round(tlR(-10, 10)) + 'vw;animation-duration:' + tlR(2.2, 3.2).toFixed(2) + 's;animation-delay:' + tlR(2, 2.8).toFixed(2) + 's"></i>';
      return '<div class="asbg"></div><i class="asday"></i><i class="aslt"></i><div class="asry">' + r + '</div><span class="asw"><span class="wg l">' + W + '</span><span class="wg r">' + W + '</span></span>' +
        '<span class="ascl l">' + cloudBank(5, 9) + '</span><span class="ascl r">' + cloudBank(19, 9) + '</span><div class="asf">' + f + '</div><i class="asfl"></i>';
    } },
    intro_sysinit: { ms: 4300, tip: 'laser', t0: 2850, ink: inkMark('laser'), stage: function () {   // a hex grid lights up, HUD rings lock into place, an AI eye opens, the core runs to 100% and goes ONLINE
      var n = '', k;
      for (k = 0; k <= 10; k++) n += '<span>' + (k * 10) + '%</span>';
      return '<div class="sibg"></div><i class="sihex"></i>' + sysScene() + '<span class="sihud">' + AICORE_SVG + '</span><i class="siring"></i>' +
        '<div class="sitx"><b>INITIALIZING NEURAL CORE</b><span class="sin"><span class="sins">' + n + '</span></span><em>SYSTEM ONLINE</em></div>';
    } },
    intro_bloodmist: { ms: 4300, tip: 'blood', t0: 2400, ink: bloodInk, stage: function () {   // red mist rolls in, a blood moon rises, bats burst out of it, blood drips down, then the logo in crimson
      var b = '', d = '', k, a;
      for (k = 0; k < 14; k++) { a = tlR(0, 360); b += '<i style="--a:' + a.toFixed(0) + 'deg;--d:' + tlR(16, 40).toFixed(0) + 'vmax;--s:' + tlR(.8, 1.5).toFixed(2) + ';animation-delay:' + tlR(1.5, 1.9).toFixed(2) + 's"><b style="animation-duration:' + tlR(.2, .3).toFixed(2) + 's">' + BAT_SVG + '</b></i>'; }
      for (k = 0; k < 9; k++) d += '<i style="left:' + (6 + k * 11 + tlR(-3, 3)).toFixed(1) + '%;--h:' + tlR(8, 26).toFixed(0) + 'vh;animation-delay:' + tlR(2, 2.6).toFixed(2) + 's"></i>';
      return '<div class="bmbg"></div><i class="bmm m1"></i><i class="bmm m2"></i><i class="bmm m3"></i>' + bloodScene() + '<span class="bmo"><i></i>' + MOON_RED + '</span><div class="bmb">' + b + '</div><div class="bmd">' + d + '</div>';
    } },
    intro_bsod: { ms: 4600, tip: 'bsod', t0: 3400, stage: function () {   // a blue crash screen powers on, its message appears, the counter runs to 100%, the screen switches off like an old monitor, then the logo
      var n = '', k;
      for (k = 0; k <= 10; k++) n += '<span>' + (k * 10) + '</span>';
      return '<div class="bbg"></div><div class="bsd"><b class="bf">x_x</b><p class="b1">Your brain ran into too much knowledge and needs a quick restart.</p>' +
        '<p class="b2">Saving your progress first…</p><p class="b3"><span class="bn"><span class="bns">' + n + '</span></span>% complete</p>' +
        '<p class="b4">Error: BRAIN_OVERFLOW (0x0000005S)<br>Module: flashcards.sys</p>' + bsodScene() + '</div><i class="boff"></i>';
    } },
    intro_cmd: { ms: 5000, tip: 'cmd', t0: 3600, pre: function (g) {
      g.insertAdjacentHTML('beforeend', '<text class="wel" x="130" y="-6" text-anchor="middle">' + 'WELCOME TO'.split('').map(function (c, i) { return '<tspan style="animation-delay:' + (3.15 + i * .045).toFixed(3) + 's">' + (c === ' ' ? ' ' : c) + '</tspan>'; }).join('') + '</text>');
    }, stage: function () {   // a terminal types code, the system crashes, WELCOME TO, and a cursor writes the logo
      var code = [['const', ' brain = load("' + MOD.name.toLowerCase().replace(/ /g, '-') + '");'], ['for', ' (const card of brain.cards) {'], ['', '  learn(card);'], ['', '}'], ['', 'cram(403, { sleep: false });'], ['//', ' what could go wrong?']], p = '', t = .35;
      code.forEach(function (x, i) {
        var n = x[0].length + x[1].length + 1;
        p += '<p class="cl" style="--n:' + n + ';--t:' + t.toFixed(2) + 's"><u>' + (i + 1) + '</u> <em' + (x[0] === '//' ? ' class="cm"' : '') + '>' + esc(x[0]) + '</em>' + esc(x[1]) + '<s></s></p>';
        t += n * .011 + .06;
      });
      return '<div class="cmbg"></div>' + cmdScene() + '<div class="cmw"><div class="cmk"><div class="cmt"><i></i><i></i><i></i><span>study.js — student@ss-study</span></div><div class="cmb">' + p + '</div>' +
        '<div class="cmerr"><b>⚠ SYSTEM CRASHED</b><span>segmentation fault (core dumped)</span><span>brain.cards overflow at 0x0000005S</span></div></div></div>';
    } },
    intro_blossom: { ms: 3900, tip: 'petal', t0: 1000, ink: inkMark('petal'), stage: function () {   // cherry branches sway over a soft pink sky while petals fall
      var p = '', k;
      for (k = 0; k < 54; k++) p += '<i style="left:' + tlR(-10, 100).toFixed(1) + '%;--x:' + Math.round(tlR(8, 30)) + 'vw;--r:' + Math.round(tlR(300, 720)) + 'deg;width:' + tlR(11, 20).toFixed(1) + 'px;animation-duration:' + tlR(2.6, 4).toFixed(2) + 's;animation-delay:' + tlR(-1.5, 1.6).toFixed(2) + 's"></i>';
      return '<div class="fbg"></div><i class="fsun"></i><span class="fbr l">' + BRANCH_I + '</span><span class="fbr r">' + BRANCH_I + '</span><div class="fpt">' + p + '</div>';
    } },
    intro_rebirth: { ms: 4400, tip: 'flame', t0: 2500, ink: inkMark('flame'), stage: function () {   // embers in a pile of ash, fire bursts up, a phoenix rises and spreads its wings in a flash
      var e = '', k, W = '<span class="ws wp">' + inlFill(WING_P) + '</span><span class="ws wsc">' + inlFill(WING_S) + '</span>';
      for (k = 0; k < 34; k++) e += '<i style="left:' + tlR(38, 62).toFixed(1) + '%;--x:' + Math.round(tlR(-14, 14)) + 'vw;width:' + tlR(2, 5).toFixed(1) + 'px;animation-duration:' + tlR(1.4, 2.6).toFixed(2) + 's;animation-delay:' + tlR(0, 2.4).toFixed(2) + 's"></i>';
      return '<div class="rbg"></div>' + rebirthScene() + '<i class="rglow"></i><i class="rash"></i><div class="remb">' + e + '</div><i class="rfire"></i>' +
        '<span class="rph"><span class="rw l">' + W + '</span><span class="rw r">' + W + '</span><span class="rcore">' + inlFill(FLAME) + '</span></span><i class="rflash"></i><i class="rring"></i>';
    } },
    intro_solar: { ms: 4100, tip: 'sun', t0: 2000, ink: inkMark('sun'), stage: function () {   // the sun; the moon slides over it; Baily's beads, the diamond ring; the corona opens and the stars come out
      return '<div class="ssky"></div><i class="sday"></i><i class="sst" style="box-shadow:' + starField(130, ['#fff', '#e8edff', '#fff4e2']) + '"></i><i class="shz"></i><span class="smo">' + solEcl() + '</span>' + solarScene();
    } },
    intro_lunar: { ms: 4000, tip: 'moon', t0: 1700, ink: inkMark('moon'), stage: function () {   // a starry sky, the full moon rises, Earth's shadow sweeps across it and it turns blood red as the faint stars come out
      return '<div class="lsky"></div><i class="lst" style="box-shadow:' + starField(110, ['#fff', '#e8edff', '#fff4e2']) + '"></i><i class="lst l2" style="box-shadow:' + starField(120, ['#fff', '#ffe0d0', '#d6deff']) + '"></i>' +
        '<span class="lmo">' + eclMoon() + '</span>' + lunarScene();
    } },
    intro_crash: { ms: 3500, tip: 'boot', t0: 2500, stage: function () {   // error windows cascade across the screen, FATAL ERROR, black, a reboot bar fills, the logo comes back
      var w = '', k, codes = ['ERR 0x0000005S', 'FATAL: CORE_DUMP', 'STACK OVERFLOW', 'KERNEL PANIC 0x1F', 'SIGNAL LOST', 'E_ACCESSDENIED', 'MEMORY LEAK 0xDEAD', 'SEGMENTATION FAULT'];
      for (k = 0; k < 13; k++) w += '<i class="cw" style="--k:' + k + ';left:calc(4% + ' + k + ' * 5.4%);top:calc(6% + ' + k + ' * 5.2%)">' + errWin(codes[k % codes.length]) + '</i>';
      return '<div class="cbg"></div><div class="cws">' + w + '</div><i class="cflash"></i><div class="fatal"><b data-t="FATAL ERROR">FATAL ERROR</b><span>0x5S · ' + LOGO.replace(/ /g, '_') + '.EXE has stopped</span></div>' +
        '<div class="rb"><span>REBOOTING…</span><b><i></i></b></div>';
    } },
    intro_glitch: { ms: 3300, tip: 'glitch', t0: 1250, speed: 1.6, ink: inkMark('glitch'), rgb: 1, stage: function () {   // static and a terminal boot log, a crash, then the logo glitches in (split into cyan and magenta) and steadies
      var t = '', tears = '', k, L = ['> ' + LOGO.replace(/ /g, '_') + '.EXE', '> LOADING MODULE: ' + MOD.name.toUpperCase(), '> ERROR 0x5S: SIGNAL CORRUPTED', '> REBOOTING…'];
      L.forEach(function (x, i) { t += '<p' + (i === 2 ? ' class="bad"' : '') + ' style="--k:' + i + '">' + esc(x) + '</p>'; });
      for (k = 0; k < 7; k++) tears += '<i style="top:' + tlR(8, 90).toFixed(1) + '%;height:' + Math.round(tlR(4, 24)) + 'px;animation-delay:' + tlR(.9, 2.1).toFixed(2) + 's"></i>';
      return '<div class="gbg"></div><div class="noise"></div><div class="term">' + t + '<p class="ok" style="--k:4">&gt; SYSTEM RESTORED ✓</p></div><div class="tears">' + tears + '</div><i class="scan"></i><i class="roll"></i><i class="gflash"></i>';
    } },
    intro_warp: { ms: 3000, stage: function () {
      var s = '', k;
      for (k = 0; k < 90; k++) s += '<i style="--a:' + (Math.random() * 360).toFixed(1) + 'deg;--l:' + (6 + Math.random() * 14).toFixed(1) + 'vmax;animation-duration:' + (.4 + Math.random() * .5).toFixed(2) + 's;animation-delay:-' + (Math.random() * .9).toFixed(2) + 's"></i>';
      return '<div class="tunnel"></div>' + warpScene() + '<div class="warp">' + s + '</div><i class="flash"></i><i class="shock"></i>';
    } }
  };
  // little pictures for the shop
  // the app icon's own shapes, traced from android/level-x-logo.png (its coordinates, 0–1254): the star's two halves, the orbit ring's
  // two parts and the sparkle; the comet's way; and the wordmark. The update screen reads this line too (tools/build_web.py)
  var LXM = {"at": "34 -70) scale(.15", "up": "M376 357 C381.2 360.1 386.3 363.6 391.5 366.8 C437.8 394.8 562.9 470.5 615 456 C650.6 446.1 682.1 412.6 708.8 388.5 C769.9 333.3 829.1 273 883.5 212.5 C840.2 278.9 722.1 441.5 707.2 512.8 C704.8 524.7 706.2 533.9 707.5 546 C640.1 580.2 570 604.8 496.5 622 C506.7 600.4 518.9 577.2 520.2 553 C523.8 489.8 418.7 396.3 376 357 Z", "lo": "M484.5 643 C532.3 628 578.7 614.7 625 598 C656.5 586.6 687.6 571.5 719.5 562 C740.1 613.6 800 680.1 841.5 717.8 C846.1 721.9 851 725.8 855.5 730 C850.3 726.9 845.2 723.4 840 720.2 C788.6 689.1 676.4 620.6 615.8 635.8 C579.4 644.8 547.4 671.4 519 694.8 C457.6 745 400.4 803.2 346.5 860.5 C350.9 854.2 355.6 848.1 360 841.8 C404.8 778 448.3 711.6 484.5 643 Z", "rl": "M507 518.5 C465.4 538 352.9 590 336.5 632.2 C330.2 648.5 346.1 653.3 359 655.2 C394.5 660.7 431.7 652.5 466.2 646.8 C470.9 646 476.8 646.1 481.2 644.5 C484 643.5 483.7 641.4 486 640.2 C491.9 637.2 541.7 625.4 552 622.5 C519.5 629.6 487.3 639 454.2 642.2 C435.8 644 386.4 647.7 373.2 633.2 C343.7 600.9 484.1 530.1 507 518.5 Z", "rr": "M719.5 562 C749.7 546.7 922.2 470.1 900.2 428 C882.8 394.5 780.7 415.6 754 420.3 C797.4 412.3 842.4 403.2 886.5 410.5 C899.2 412.6 916.8 416.7 921.5 430.5 C936.3 474.2 754.7 550.8 721.5 568.6 Z", "spark": "M920 340.5 C923 357.5 930.5 365 947.5 368 C930.5 371 923 378.5 920 395.5 C917 378.5 909.5 371 892.5 368 C909.5 365 917 357.5 920 340.5 Z", "orbit": "M507 518.5 C470 537 336 590 351 638 C362 662 440 651 486 641 C566 624 640 600 720 565 C800 530 926 470 910 426 C904 408 914 390 920 368", "back": "M910 426 C895 398 800 412 754 420.3", "gap": "M730 554 C650 588 570 614 476 636", "word": ["M43.27 68 L43.27 83.66 L58.11 83.66", "M87.98 69.24 L72.73 69.24 L72.73 83.66 L87.98 83.66 M72.73 76.45 L86.95 76.45", "M100.34 68 L109.81 83.45 L119.29 68", "M148.75 69.24 L133.3 69.24 L133.3 83.66 L148.75 83.66 M133.3 76.45 L147.72 76.45", "M163.58 68 L163.58 83.66 L178.41 83.66", "M198.8 68 L216.73 84.89 M216.73 68 L198.8 84.89"]};
  var INTRO_PV_LX = '<svg viewBox="0 0 58 40"><defs><radialGradient id="pvlxs" cx="760" cy="400" r="500" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#a6f5fd"/><stop offset=".36" stop-color="#97dffd"/><stop offset=".57" stop-color="#8fa8fd"/><stop offset="1" stop-color="#9a92fd"/></radialGradient>' +
    '<radialGradient id="pvlxn"><stop offset="0" stop-color="#4b3bd0" stop-opacity=".75"/><stop offset="1" stop-color="#110151" stop-opacity="0"/></radialGradient></defs><rect width="58" height="40" fill="#110151"/><ellipse cx="29" cy="20" rx="27" ry="19" fill="url(#pvlxn)"/>' +
    [[5, 7, .5], [11, 30, .4], [16, 12, .35], [47, 32, .5], [53, 21, .4], [50, 6, .35], [36, 4, .3], [8, 19, .3], [42, 36, .3]].map(function (s) { return '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="' + s[2] + '" fill="#dfe6ff"/>'; }).join('') +
    '<g transform="translate(-3 -8.2) scale(.0515)"><path d="' + LXM.up + LXM.lo + '" fill="url(#pvlxs)"/><path d="' + LXM.rl + LXM.rr + '" fill="#fff"/><path d="' + LXM.spark + '" fill="#b5f4fd"/></g></svg>';
  var INTRO_PV = {
    intro_ecg: '<svg viewBox="0 0 58 40"><path d="M2 22H14L17 18L20 22H24L27 5L31 35L34 22H40Q44 15 48 22H56" fill="none" stroke="#5dffc0" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    intro_wave: '<svg viewBox="0 0 58 40">' + [10, 18, 26, 14, 30, 22, 12, 24, 16].map(function (h, i) { return '<rect x="' + (6 + i * 5.4) + '" y="' + (20 - h / 2) + '" width="3" height="' + h + '" rx="1.5" fill="hsl(' + (180 + i * 18) + ' 90% 68%)"/>'; }).join('') + '</svg>',
    intro_neon: '<svg viewBox="0 0 58 40"><text x="29" y="27" text-anchor="middle" font-size="19" font-weight="700" fill="none" stroke="#ff4fd8" stroke-opacity=".35" stroke-width="5">' + MOD.short + '</text><text x="29" y="27" text-anchor="middle" font-size="19" font-weight="700" fill="none" stroke="#ffb3f0" stroke-width="1.4">' + MOD.short + '</text></svg>',
    intro_stars: '<svg viewBox="0 0 58 40"><path d="M14 10L26 16L20 26L34 30L44 14" fill="none" stroke="#ffe3a3" stroke-width=".9" opacity=".8"/>' + [[14, 10], [26, 16], [20, 26], [34, 30], [44, 14]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.6" fill="#fff"/>'; }).join('') + '</svg>',
    intro_spell: '<svg viewBox="0 0 58 40"><rect width="58" height="40" fill="#0e0818"/><circle cx="29" cy="20" r="16" fill="none" stroke="#ffd36e" stroke-width=".7"/><circle cx="29" cy="20" r="12.6" fill="none" stroke="#ffd36e" stroke-width=".6"/>' +
      '<path d="M29 20L29 9L29.88 17.88Z" fill="#c8a8ff" fill-opacity=".38"/><path d="M29 20L33.53 15.47L31.12 19.12Z" fill="#c8a8ff" fill-opacity=".2"/><path d="M29 20L40 20L31.12 20.88Z" fill="#c8a8ff" fill-opacity=".38"/><path d="M29 20L33.53 24.53L29.88 22.12Z" fill="#c8a8ff" fill-opacity=".2"/><path d="M29 20L29 31L28.12 22.12Z" fill="#c8a8ff" fill-opacity=".38"/><path d="M29 20L24.47 24.53L26.88 20.88Z" fill="#c8a8ff" fill-opacity=".2"/><path d="M29 20L18 20L26.88 19.12Z" fill="#c8a8ff" fill-opacity=".38"/><path d="M29 20L24.47 15.47L28.12 17.88Z" fill="#c8a8ff" fill-opacity=".2"/><path d="M29 9L29.88 17.88L33.53 15.47L31.12 19.12L40 20L31.12 20.88L33.53 24.53L29.88 22.12L29 31L28.12 22.12L24.47 24.53L26.88 20.88L18 20L26.88 19.12L24.47 15.47L28.12 17.88Z" fill="none" stroke="#c8a8ff" stroke-width=".6" stroke-linejoin="round"/><circle cx="29" cy="20" r="3" fill="#ffe9a8"/><circle cx="29" cy="20" r="7" fill="#ffd36e" opacity=".18"/></svg>',
    intro_dreamy: '<svg viewBox="0 0 58 40"><defs><linearGradient id="dmpv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd6ec"/><stop offset=".5" stop-color="#e4d6ff"/><stop offset="1" stop-color="#cdeffa"/></linearGradient></defs><rect width="58" height="40" fill="url(#dmpv)"/>' +
      '<circle cx="12" cy="28" r="7" fill="#fff" opacity=".5"/><circle cx="44" cy="12" r="9" fill="#fff" opacity=".4"/><path d="M29 26C25 22.6 23.4 20.6 24.4 18.8C25.4 17.2 27.6 17.4 29 19.2C30.4 17.4 32.6 17.2 33.6 18.8C34.6 20.6 33 22.6 29 26Z" fill="#ff9ac8"/>' +
      '<path d="M46 30l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" fill="#b89aff"/><path d="M10 8l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z" fill="#ffb0d8"/></svg>',
    intro_collapse: '<svg viewBox="0 0 58 40"><rect width="58" height="40" fill="#07000e"/><circle cx="29" cy="20" r="16" fill="#8a4aff" opacity=".22"/><circle cx="29" cy="20" r="9" fill="#a87cff" opacity=".35"/><circle cx="29" cy="20" r="4.5" fill="#05000a" stroke="#e8d8ff" stroke-width=".8"/>' +
      '<path d="M2 2L12 9L8 14M56 4L46 10L50 16M4 38L14 30M54 36L44 30L47 26" fill="none" stroke="#e8d8ff" stroke-width=".8"/><path d="M0 0H14L29 20ZM58 40H44L29 20Z" fill="#155e66" opacity=".85"/></svg>',
    intro_ascend: '<svg viewBox="0 0 58 40"><rect width="58" height="40" fill="#f4efe0"/><path d="M24 0h10l6 40H18Z" fill="#fff6d0" opacity=".9"/>' +
      '<path d="M29 18C24 12 15 10 7 12C14 14 19 17 23 21Z M29 18C34 12 43 10 51 12C44 14 39 17 35 21Z" fill="#fff" stroke="#c4cfe6" stroke-width=".5"/>' +
      '<g fill="#fff" stroke="#d8d4f0" stroke-width=".4"><ellipse cx="8" cy="34" rx="10" ry="6"/><ellipse cx="20" cy="37" rx="10" ry="5"/><ellipse cx="40" cy="37" rx="11" ry="5"/><ellipse cx="52" cy="34" rx="9" ry="6"/></g>' +
      '<circle cx="29" cy="10" r="3.4" fill="none" stroke="#e7ac36" stroke-width="1"/></svg>',
    intro_sysinit: '<svg viewBox="0 0 58 40"><rect width="58" height="40" fill="#020c14"/><circle cx="29" cy="18" r="13" fill="none" stroke="#00e5ff" stroke-width="1.2" stroke-dasharray="10 4 2 4"/>' +
      '<circle cx="29" cy="18" r="9" fill="none" stroke="#7cf0ff" stroke-width=".8" stroke-dasharray="1 2"/><circle cx="29" cy="18" r="5" fill="#5af0ff"/><circle cx="29" cy="18" r="2" fill="#eaffff"/>' +
      '<rect x="15" y="34" width="28" height="2" rx="1" fill="#00e5ff" opacity=".7"/></svg>',
    intro_bloodmist: '<svg viewBox="0 0 58 40"><rect width="58" height="40" fill="#14040a"/><circle cx="29" cy="16" r="13" fill="#ff2a3a" opacity=".16"/><circle cx="29" cy="16" r="9" fill="url(#rwg-lmred)"/>' +
      '<ellipse cx="14" cy="36" rx="18" ry="6" fill="#8a0a1c" opacity=".55"/><ellipse cx="44" cy="37" rx="18" ry="6" fill="#8a0a1c" opacity=".5"/>' +
      '<path d="M14 10q3-3 6 0q-3-1 -3 1q0-2 -3-1ZM40 8q3-3 6 0q-3-1 -3 1q0-2 -3-1ZM44 24q2.4-2.4 4.8 0q-2.4-.8 -2.4.8q0-1.6 -2.4-.8Z" fill="#000"/>' +
      '<path d="M8 0v5a1.6 1.6 0 0 0 3.2 0V0ZM48 0v8a1.6 1.6 0 0 0 3.2 0V0Z" fill="#b8001c"/></svg>',
    intro_bsod: '<svg viewBox="0 0 58 40"><rect width="58" height="40" fill="#0b3aa8"/><text x="7" y="17" font-size="10" font-weight="700" fill="#fff" font-family="sans-serif">x_x</text>' +
      '<rect x="7" y="22" width="40" height="2" rx="1" fill="#fff" opacity=".85"/><rect x="7" y="26.5" width="30" height="2" rx="1" fill="#fff" opacity=".6"/><rect x="7" y="31" width="14" height="2" rx="1" fill="#fff" opacity=".85"/></svg>',
    intro_cmd: '<svg viewBox="0 0 58 40"><rect width="58" height="40" fill="#050806"/><rect x="5" y="5" width="48" height="30" rx="2.5" fill="#0b0f0c" stroke="#1f3a28" stroke-width=".6"/><rect x="5" y="5" width="48" height="5" rx="2.5" fill="#16221a"/>' +
      '<circle cx="8.5" cy="7.5" r="1" fill="#ff5f57"/><circle cx="11.5" cy="7.5" r="1" fill="#febc2e"/><circle cx="14.5" cy="7.5" r="1" fill="#28c840"/>' +
      '<rect x="8" y="14" width="26" height="1.8" rx=".9" fill="#39ff88"/><rect x="8" y="19" width="18" height="1.8" rx=".9" fill="#39ff88" opacity=".7"/><rect x="8" y="24" width="30" height="2.4" fill="none" stroke="#39ff88" stroke-width=".6"/><rect x="8.6" y="24.6" width="20" height="1.2" fill="#39ff88"/><rect x="8" y="29" width="3" height="3" fill="#39ff88"/></svg>',
    intro_blossom: '<svg viewBox="0 0 58 40"><rect width="58" height="40" fill="#ffd6e4"/><path d="M-2 3C14 6 26 10 40 8" fill="none" stroke="#5a2a22" stroke-width="1.6" stroke-linecap="round"/>' +
      [[8, 5], [20, 8], [32, 9], [14, 20], [30, 24], [44, 16], [22, 32], [48, 30], [38, 34]].map(function (p, i) { return '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="' + (i < 3 ? 3 : 2) + '" ry="' + (i < 3 ? 3 : 1.4) + '" fill="' + (i < 3 ? '#ff9fc0' : '#ffb3cc') + '" transform="rotate(' + (i * 37) + ' ' + p[0] + ' ' + p[1] + ')"/>'; }).join('') + '</svg>',
    intro_rebirth: '<svg viewBox="0 0 58 40"><rect width="58" height="40" fill="#160605"/><ellipse cx="29" cy="34" rx="12" ry="2.6" fill="#e0501a" opacity=".8"/>' +
      '<path d="M29 22C22 14 12 12 4 15C12 17 18 20 22 25Z" fill="#ff8a1c"/><path d="M29 22C36 14 46 12 54 15C46 17 40 20 36 25Z" fill="#ff8a1c"/><path d="M29 22C24 16 16 14 9 15C16 18 21 21 24 25Z" fill="#ffd04a"/><path d="M29 22C34 16 42 14 49 15C42 18 37 21 34 25Z" fill="#ffd04a"/>' +
      '<path d="M29 31C25 31 25 26 27 23C28 21 29 19 29 17C32 20 33 24 32 27C31.6 29.6 30.6 31 29 31Z" fill="#fff2a8"/></svg>',
    intro_solar: '<svg viewBox="0 0 58 40"><rect width="58" height="40" fill="#0a0a1a"/><circle cx="29" cy="20" r="16" fill="#fff" opacity=".08"/><circle cx="29" cy="20" r="12" fill="#fff" opacity=".18"/>' +
      '<path d="M29 20L29 3M29 20L41 8M29 20L46 22M29 20L39 34M29 20L18 35M29 20L12 18M29 20L17 7" stroke="#fff" stroke-opacity=".22" stroke-width="1.6" stroke-linecap="round"/>' +
      '<circle cx="29" cy="20" r="8.6" fill="#fff"/><circle cx="29.4" cy="20" r="8.3" fill="#050507"/><circle cx="20.8" cy="20" r="1.8" fill="#fff"/><path d="M14 20h13.6M20.8 13.4v13.2" stroke="#fff" stroke-width=".55"/>' +
      '<path d="M34 12.6q1.4-1.6 2.4-.4" stroke="#ff4a72" stroke-width="1.1" fill="none"/>' + [[6, 6], [52, 8], [50, 33], [8, 32]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r=".6" fill="#fff"/>'; }).join('') + '</svg>',
    intro_lunar: '<svg viewBox="0 0 58 40"><rect width="58" height="40" fill="#060918"/><circle cx="31" cy="19" r="17" fill="#ff5a3a" opacity=".16"/><circle cx="31" cy="19" r="11.5" fill="url(#rwg-lmred)"/>' +
      '<circle cx="27" cy="16" r="2.4" fill="#5a120b" opacity=".5"/><circle cx="34" cy="22" r="3" fill="#5a120b" opacity=".45"/><circle cx="33" cy="14" r="1.4" fill="#5a120b" opacity=".5"/>' +
      '<path d="M20.6 23.6A11.5 11.5 0 0 1 26.4 8.5" fill="none" stroke="#fff6e0" stroke-width="1.6" stroke-linecap="round" opacity=".9"/>' +
      [[6, 6], [12, 30], [50, 8], [52, 32], [9, 18], [46, 24]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r=".7" fill="#fff"/>'; }).join('') + '</svg>',
    intro_crash: '<svg viewBox="0 0 58 40"><rect width="58" height="40" fill="#140507"/>' + [0, 1, 2, 3].map(function (k) { var x = 6 + k * 7, y = 5 + k * 6;
      return '<rect x="' + x + '" y="' + y + '" width="26" height="15" rx="1.6" fill="#1e080c" stroke="#ff4a5a" stroke-width=".7"/><rect x="' + x + '" y="' + y + '" width="26" height="3.6" rx="1.4" fill="#d0182f"/><path d="M' + (x + 4.5) + ' ' + (y + 6) + 'l3 5.2h-6z" fill="#ffcc2e"/>'; }).join('') + '</svg>',
    intro_glitch: '<svg viewBox="0 0 58 40"><rect width="58" height="40" fill="#07080d"/><path d="M0 6h58M0 12h58M0 18h58M0 24h58M0 30h58M0 36h58" stroke="#fff" stroke-opacity=".06"/>' +
      '<g font-size="19" font-weight="800" text-anchor="middle" font-family="sans-serif"><text x="26.6" y="27" fill="#ff2bd6">' + MOD.short + '</text><text x="31.4" y="27" fill="#00f0ff">' + MOD.short + '</text><text x="29" y="27" fill="#f4f7ff">' + MOD.short + '</text></g>' +
      '<rect x="0" y="15" width="58" height="3.2" fill="#00f0ff" opacity=".55"/><rect x="10" y="24" width="30" height="2" fill="#ff2bd6" opacity=".65"/><rect x="40" y="9" width="7" height="3" fill="#f4f7ff" opacity=".8"/></svg>',
    intro_eye: '<svg viewBox="0 0 58 40"><path d="M6 20Q29 2 52 20Q29 38 6 20Z" fill="#f4eff7" stroke="#1a1026" stroke-width="1.2"/><circle cx="29" cy="20" r="8" fill="#2a7fc4"/><circle cx="29" cy="20" r="3.4" fill="#05060a"/><circle cx="26.6" cy="17.4" r="1.4" fill="#fff"/></svg>',
    intro_warp: '<svg viewBox="0 0 58 40">' + [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(function (a) { var r = a * Math.PI / 180; return '<path d="M' + (29 + Math.cos(r) * 5).toFixed(1) + ' ' + (20 + Math.sin(r) * 5).toFixed(1) + 'L' + (29 + Math.cos(r) * 26).toFixed(1) + ' ' + (20 + Math.sin(r) * 26).toFixed(1) + '" stroke="#dce8ff" stroke-width="1.1" stroke-linecap="round" opacity=".8"/>'; }).join('') + '</svg>'
  };
  /* ---------- Chronos: Time reversal (opening) ---------- */
  TIPS.chrono = '<circle r="14" style="fill:#ffd36e" opacity=".2"/><g transform="rotate(-35)"><path style="fill:#f4c552" stroke="#7a4c0c" stroke-width=".6" d="M0 0L2.6 -12L1.8 -28L0 -33L-1.8 -28L-2.6 -12Z"/>' +
    '<circle cy="-21" r="2.6" style="fill:#140c30" stroke="#f4c552" stroke-width="1"/></g><circle r="2.4" style="fill:#fff3c8"/>';
  INKS.chrono = '<circle r="3.4" style="fill:none" stroke="#ffd36e" stroke-width="1.1" stroke-dasharray="1.3 1"/><circle r="1.4" style="fill:#fff3c8"/>';
  function chronoScene() {   // the tall screen's extras: a time readout rewinding up top, an hourglass below whose sand runs upwards
    return '<div class="ph crph"><div class="crt"><small>TEMPORAL FRACTURE</small><b class="crd">23:59:59</b><span>⟲ REWINDING</span></div><div class="crh"><svg viewBox="0 0 60 100">' +
      '<path style="fill:rgba(220,210,255,.1)" stroke="#e6dcff" stroke-opacity=".55" stroke-width="1" d="M14 10H46C46 30 34 42 31 50C34 58 46 70 46 90H14C14 70 26 58 29 50C26 42 14 30 14 10Z"/>' +
      '<path class="su" style="fill:#f4c552" d="M16.5 12H43.5C43 22 38 30 34 36H26C22 30 17 22 16.5 12Z"/><path class="sb" style="fill:#f4c552" d="M18 88H42C41 78 36 70 30 66C24 70 19 78 18 88Z"/>' +
      '<path class="ss" d="M30 64V38" stroke="#ffe7a6" stroke-width="1.4" stroke-dasharray="2 2"/><path style="fill:#fff" opacity=".14" d="M17 13C20 26 25 34 28 40L26 40C22 34 18 26 17 13Z"/>' +
      '<rect x="8" y="4" width="44" height="6" rx="2" style="fill:url(#rwg-gold)"/><rect x="8" y="90" width="44" height="6" rx="2" style="fill:url(#rwg-gold)"/><path d="M11 10V90M49 10V90" stroke="url(#rwg-gold)" stroke-width="2.4"/></svg></div></div>';
  }
  INTROS.intro_chronos = { ms: 4700, tip: 'chrono', t0: 2600, speed: .9, ink: inkMark('chrono'), run: function (stg) {   // the readout rewinds a whole day in 2.5 s
      var d = stg.querySelector('.crd'), t0 = Date.now(), p = function (x) { return (x < 10 ? '0' : '') + x; };
      if (!d) return;
      var iv = setInterval(function () {
        var f = Math.min(1, (Date.now() - t0) / 2500), s = Math.round(86399 * (1 - f * f));
        d.textContent = p(Math.floor(s / 3600)) + ':' + p(Math.floor(s / 60) % 60) + ':' + p(s % 60);
        if (f >= 1 || !stg.isConnected) clearInterval(iv);
      }, 40);
    }, stage: function () {   // shards fly backwards into a cosmic clock; its hands race, freeze (a ripple, frost) and spin backwards; it cracks and shatters; a gold clock hand writes the logo
      var geo = chPieces(10, 151), css = '', wp = '', mo = '', k;
      geo.pcs.forEach(function (p, i) {
        var D = 70 + (i % 4) * 18, dx = Math.cos(p.mid) * D, dy = Math.sin(p.mid) * D, r = (i % 2 ? 1 : -1) * (120 + i * 17);
        css += '@keyframes crp' + i + '{0%{transform:translate(' + pxF(dx) + '%,' + pxF(dy) + '%) rotate(' + r + 'deg) scale(.55);opacity:0}8%{opacity:1}' + pxF(22 + i * .6) + '%{transform:none;opacity:1}' +
          '73.5%{transform:none;opacity:1;animation-timing-function:cubic-bezier(.12,.8,.3,1)}97%,100%{transform:translate(' + pxF(dx * 1.6) + '%,' + pxF(dy * 1.6) + '%) rotate(' + Math.round(-r * .8) + 'deg) scale(.8);opacity:0}}';
      });
      for (k = 0; k < 18; k++) wp += '<i style="transform:rotate(' + Math.round(k * 20 + Math.random() * 14) + 'deg)"><b style="width:' + pxF(6 + Math.random() * 10) + 'vmin;animation-delay:' + pxF(Math.random() * .25) + 's"></b></i>';
      for (k = 0; k < 22; k++) mo += '<i style="transform:rotate(' + Math.round(Math.random() * 360) + 'deg)"><b style="animation-delay:' + pxF(Math.random() * .2) + 's"></b></i>';
      return '<style>' + css + '</style><div class="cr-sky"></div><i class="cr-st" style="box-shadow:' + starField(130, ['#fff', '#fff3d6', '#e6dcff']) + '"></i><div class="cr-wp">' + wp + '</div><div class="cr-mo">' + mo + '</div>' +
        '<div class="cr-clk"><i class="cr-halo"></i>' + chPcs(geo, 'cr-pc', 'crp') + '<svg class="cr-crk" viewBox="0 0 100 100"><path d="' + geo.crk + '" stroke="#ffcf6a" stroke-opacity=".6" stroke-width="2"/><path d="' + geo.crk + '" stroke="#fff8e0" stroke-width=".6"/></svg>' +
        '<i class="cr-frost"></i><i class="cr-h hr">' + CH_HR + '</i><i class="cr-h mn">' + CH_MN + '</i><i class="cr-h sc">' + CH_SC + '</i><i class="cr-frz"></i><i class="cr-fl"></i></div>' + chronoScene();
    } };
  INTRO_PV.intro_chronos = (function () {
    var t = '', k, a;
    for (k = 0; k < 12; k++) { a = k * Math.PI / 6; t += 'M' + (29 + Math.sin(a) * 12.4).toFixed(2) + ' ' + (20 - Math.cos(a) * 12.4).toFixed(2) + 'L' + (29 + Math.sin(a) * (k % 3 ? 11.4 : 10.4)).toFixed(2) + ' ' + (20 - Math.cos(a) * (k % 3 ? 11.4 : 10.4)).toFixed(2); }
    return '<svg viewBox="0 0 58 40"><rect width="58" height="40" fill="#0a0718"/><circle cx="29" cy="20" r="19" fill="#8a5cff" opacity=".18"/><circle cx="29" cy="20" r="15" fill="url(#rwg-gold)"/><circle cx="29" cy="20" r="13.6" fill="url(#rwg-chface)"/>' +
      '<path d="' + t + '" stroke="#ffe7a6" stroke-width=".7"/><path d="M29 20L29 10.5M29 20L35.5 23" stroke="#ffe7a6" stroke-width="1.3" stroke-linecap="round"/><circle cx="29" cy="20" r="1.3" fill="#ffe7a6"/>' +
      '<path d="M33 7.5L30.6 13L34 17L31.5 24" fill="none" stroke="#fff8e0" stroke-width=".6"/><path d="M47 7L51 5.5L50 10.5Z" fill="#f4c552"/><path d="M7 29L11 26.5L12 31.5Z" fill="#f4c552"/><path d="M48 30L52 31L49 34Z" fill="#c9a8ff"/>' +
      '<circle cx="9" cy="9" r=".8" fill="#ffe7a6"/><circle cx="51" cy="19" r=".7" fill="#fff"/><circle cx="14" cy="35" r=".6" fill="#fff"/><circle cx="42" cy="36" r=".8" fill="#ffe7a6"/></svg>';
  })();

  /* ---------- Happy New Year (the owner's ask, 2027-01-02): "HAPPY NEW YEAR 2026", the 6 glitches and falls, a gold 7 drops in,
     then a 2027 party: party poppers fire confetti, confetti rains, balloons rise, fireworks. Once per device, in the first two weeks
     of January 2027, right after the opening; a tap or any key skips to the party, a second one closes it. ---------- */
  function newYear(then) {
    var now = new Date();
    if (ONLY_EXAM || store.ny2027 || now.getFullYear() !== 2027 || now.getMonth() !== 0 || now.getDate() > 14) return then();
    store.ny2027 = 1; save();
    var calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches), T = [], landed = false, closed = false, raf = 0;
    var COLS = ['#ffd36b', '#ff7ac8', '#9feaff', '#b9a7ff', '#7dffb0', '#ff9f5c', '#ffffff'];
    var BAL = [['#ffd36b', '#c98a12'], ['#ff7ac8', '#b3246f'], ['#5fe1ff', '#1a7fb0'], ['#b9a7ff', '#5b3fd6'], ['#7dffb0', '#1f9a5c'], ['#ff9f5c', '#c2521a']];
    var el = document.createElement('div'), stars = '', i, defs = '';
    for (i = 0; i < 80; i++) stars += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 100).toFixed(1) + '%;--d:' + (Math.random() * 3).toFixed(2) + 's;--s:' + (1 + Math.random() * 1.8).toFixed(1) + 'px"></i>';
    BAL.forEach(function (c, j) { defs += '<radialGradient id="nyrg' + j + '" cx=".36" cy=".3" r=".78"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".22" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></radialGradient>'; });
    defs += '<linearGradient id="nyrcg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffb347"/><stop offset=".45" stop-color="#ffe08a"/><stop offset="1" stop-color="#e08a1e"/></linearGradient>';
    var hi = 'HAPPY NEW YEAR'.split('').map(function (c, j) { return c === ' ' ? '<span class="sp"> </span>' : '<span style="--i:' + j + '">' + c + '</span>'; }).join('');
    function balloon(j, x, d, s) {   // a shiny balloon on a string, rising and swaying
      return '<div class="nyr-bal" style="left:' + x + '%;--cy:-' + (22 + Math.random() * 46).toFixed(0) + 'vh;--d:' + d + 's;--t:' + (6 + Math.random() * 2.2).toFixed(2) + 's;--s:' + s + ';--w:' + (2.6 + Math.random() * 1.4).toFixed(2) + 's"><svg viewBox="0 0 60 124" aria-hidden="true">' +
        '<path d="M30 80 C24 92 37 101 29 122" stroke="rgba(235,235,255,.6)" stroke-width="1.3" fill="none"/>' +
        '<path d="M30 4C13 4 3 18 3 34c0 19 15 35 25 41h4c10-6 25-22 25-41C57 18 47 4 30 4z" fill="url(#nyrg' + j + ')"/>' +
        '<path d="M25.5 80l4.5-6 4.5 6z" fill="' + BAL[j][1] + '"/>' +
        '<ellipse cx="18.5" cy="22" rx="4.6" ry="9" transform="rotate(-24 18.5 22)" fill="#fff" opacity=".5"/><circle cx="24" cy="11.5" r="1.8" fill="#fff" opacity=".7"/></svg></div>';
    }
    function cone() {   // a party popper: a striped gold cone, its open mouth at the top, a tassel at the tip
      var band = function (y0, y1) { var h = function (y) { return 36 * (136 - y) / 106; }, a0 = h(y0), a1 = h(y1);
        return '<path d="M' + (50 - a0).toFixed(1) + ' ' + y0 + 'Q50 ' + (y0 + 7) + ' ' + (50 + a0).toFixed(1) + ' ' + y0 + 'L' + (50 + a1).toFixed(1) + ' ' + y1 + 'Q50 ' + (y1 + 6) + ' ' + (50 - a1).toFixed(1) + ' ' + y1 + 'z" fill="#ff5fae"/>'; };
      return '<svg viewBox="0 0 100 150" aria-hidden="true"><path d="M50 136L14 30h72z" fill="url(#nyrcg)"/>' + band(46, 58) + band(74, 85) + band(101, 110) +
        '<path d="M50 136L14 30h10z" fill="#000" opacity=".12"/><ellipse cx="50" cy="30" rx="36" ry="9.5" fill="#2b0f62" stroke="#ffe9a8" stroke-width="2.4"/>' +
        '<path d="M50 134c-4 6-7 9-10 14M50 134c0 6 0 10 1 15M50 134c4 6 7 9 10 14" stroke="#ff5fae" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg><i class="mouth"></i>';
    }
    var bals = '', bx = [6, 17, 29, 41, 58, 70, 82, 93, 50], bd = [0, .5, .2, .8, .35, .65, .1, .45, 1.1];
    bx.forEach(function (x, j) { bals += balloon(j % BAL.length, x + Math.random() * 4 - 2, bd[j], (0.75 + Math.random() * 0.45).toFixed(2)); });
    el.className = 'nyr' + (calm ? ' calm' : '');
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Happy New Year 2027');
    el.innerHTML = '<svg class="nyr-defs" width="0" height="0" aria-hidden="true"><defs>' + defs + '</defs></svg>' +
      '<div class="nyr-sky" aria-hidden="true">' + stars + '</div><div class="nyr-bals" aria-hidden="true">' + bals + '</div><div class="nyr-fw" aria-hidden="true"></div>' +
      '<div class="nyr-in"><p class="nyr-hi">' + hi + '</p>' +
      '<div class="nyr-year" aria-hidden="true"><span class="d" style="--i:0">2</span><span class="d" style="--i:1">0</span><span class="d" style="--i:2">2</span>' +
        '<span class="slot"><span class="d six" style="--i:3" data-t="6">6</span><span class="d seven">7</span><b class="err">ERR</b><i class="nyr-ring"></i></span></div>' +
      '<p class="nyr-sub">A new year. A new level.</p></div>' +
      '<div class="nyr-pop l" aria-hidden="true">' + cone() + '</div><div class="nyr-pop r" aria-hidden="true">' + cone() + '</div>' +
      '<canvas class="nyr-cf" aria-hidden="true"></canvas><span class="nyr-skip">Tap to continue</span>';
    document.body.appendChild(el);
    function at(ms, f) { T.push(setTimeout(f, ms)); }
    function burst(x, y, n, big) {   // a firework: streaks flying out from one point, drooping as they fade
      var fw = el.querySelector('.nyr-fw'), b = document.createElement('div'), c0 = COLS[Math.floor(Math.random() * COLS.length)], h = '';
      b.className = 'bst'; b.style.left = x + '%'; b.style.top = y + '%';
      for (var k = 0; k < n; k++) h += '<i style="--a:' + (k * 360 / n + Math.random() * 8).toFixed(1) + 'deg;--r:' + ((big ? 120 : 70) + Math.random() * (big ? 110 : 70)).toFixed(0) + 'px;--g:' + (18 + Math.random() * 42).toFixed(0) + 'px;--c:' + (Math.random() < 0.7 ? c0 : COLS[Math.floor(Math.random() * COLS.length)]) + ';--w:' + (Math.random() * 0.08).toFixed(2) + 's"></i>';
      b.innerHTML = h; fw.appendChild(b);
      setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 1900);
    }
    /* confetti on a canvas: paper pieces that tumble (they flip as they turn), curls of streamer and dots, with gravity, air and a flutter */
    var cv = el.querySelector('.nyr-cf'), cx = cv.getContext && cv.getContext('2d'), PS = [], W = 0, H = 0, dpr = Math.min(2, window.devicePixelRatio || 1), rainLeft = 0, last = 0;
    function size() { W = el.clientWidth; H = el.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); if (cx) cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function piece(x, y, vx, vy) {
      var k = Math.random();
      PS.push({ x: x, y: y, vx: vx, vy: vy, w: 7 + Math.random() * 6, h: 3.5 + Math.random() * 3.5, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3, f: Math.random() * 6.28, vf: 0.07 + Math.random() * 0.12,
        c: COLS[Math.floor(Math.random() * COLS.length)], k: k < 0.16 ? 'c' : k < 0.3 ? 's' : 'r' });
    }
    function pop(side) {   // a party popper fires: recoil, a puff, and a cone of confetti
      var p = el.querySelector('.nyr-pop.' + side); if (!p) return;
      p.classList.remove('fire'); void p.offsetWidth; p.classList.add('fire');
      var m = p.querySelector('.mouth').getBoundingClientRect(), o = el.getBoundingClientRect(), x = m.left + m.width / 2 - o.left, y = m.top + m.height / 2 - o.top;
      var base = side === 'l' ? -0.92 : -2.22, sp = Math.max(13, H / 36);
      for (var k = 0; k < 90; k++) { var a = base + (Math.random() - 0.5) * 0.75, v = sp * (0.55 + Math.random() * 0.6); piece(x, y, Math.cos(a) * v, Math.sin(a) * v); }
      go();
    }
    function go() { if (!raf && cx) { last = 0; raf = requestAnimationFrame(tick); } }
    function tick(ts) {
      raf = 0; if (closed) return;
      var dt = last ? Math.min(2.2, (ts - last) / 16.7) : 1; last = ts;
      if (rainLeft > 0) { for (var n = 0; n < 3 && rainLeft > 0; n++, rainLeft--) piece(Math.random() * W, -12 - Math.random() * 40, (Math.random() - 0.5) * 1.2, 1 + Math.random() * 2); }
      cx.clearRect(0, 0, W, H);
      for (var q = PS.length - 1; q >= 0; q--) {
        var p = PS[q], air = Math.pow(0.965, dt);
        p.vx *= air; p.vy = p.vy * air + 0.24 * dt; if (p.vy > 3.4) p.vy = 3.4;
        p.f += p.vf * dt; p.r += p.vr * dt;
        p.x += (p.vx + Math.sin(p.f) * (p.vy > 0 ? 0.9 : 0)) * dt; p.y += p.vy * dt;
        if (p.y > H + 30 || p.x < -60 || p.x > W + 60) { PS.splice(q, 1); continue; }
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = cx.strokeStyle = p.c;
        if (p.k === 'c') { cx.beginPath(); cx.arc(0, 0, p.h * 0.75, 0, 6.283); cx.fill(); }
        else if (p.k === 's') { cx.lineWidth = 2.2; cx.lineCap = 'round'; cx.beginPath(); for (var s = 0; s <= 6; s++) { var sx = -9 + s * 3, sy = Math.sin(s * 1.1 + p.f) * 3; if (s) cx.lineTo(sx, sy); else cx.moveTo(sx, sy); } cx.stroke(); }
        else { cx.scale(1, Math.cos(p.f)); cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
        cx.restore();
      }
      if (PS.length || rainLeft > 0) raf = requestAnimationFrame(tick); else cx.clearRect(0, 0, W, H);
    }
    function land() {   // the 7 lands: a jolt, a ring, the year turns gold, then the party
      if (landed) return; landed = true;
      el.classList.add('land');
      burst(50, 44, 38, true);
      at(140, function () { el.classList.add('party'); });
      at(420, function () { pop('l'); }); at(560, function () { pop('r'); });
      at(700, function () { rainLeft = 160; go(); });
      at(2300, function () { pop('r'); }); at(2450, function () { pop('l'); });
      at(4300, function () { rainLeft += 90; go(); }); at(5200, function () { pop('l'); }); at(5330, function () { pop('r'); });
      [[22, 24], [79, 21], [52, 12], [13, 44], [87, 40]].forEach(function (p, j) { at(900 + j * 650, function () { burst(p[0] + Math.random() * 6 - 3, p[1] + Math.random() * 6 - 3, 28, false); }); });
      at(8600, close);
    }
    function close() {
      if (closed) return; closed = true;
      T.forEach(clearTimeout); if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey, true); window.removeEventListener('resize', size);
      el.classList.add('out');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); then(); }, 520);
    }
    function skip() {   // before the 7 lands: straight to 2027 and the party; after: close
      if (landed) return close();
      T.forEach(clearTimeout); T = [];
      el.classList.add('on', 'skip', 'fall', 'drop'); land();
    }
    function onKey(e) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) skip(); }
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', size);
    el.addEventListener('click', function (e) { e.stopPropagation(); skip(); });
    size();
    if (calm) { landed = true; el.classList.add('on', 'land', 'party'); at(4500, close); return; }
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('on'); }); });
    at(1550, function () { el.classList.add('glitch'); });
    at(2750, function () { el.classList.add('fall'); });
    at(3400, function () { el.classList.add('drop'); });
    at(4020, land);
  }

  /* ---------- opening animation: a pen dot writes SS STUDY, then (in the study app) you choose where to start ---------- */
  var splashKey = null, CHOOSE = !WRITTEN && !ONLY_EXAM, startIds = [];
  function starts() {
    var ex = store.exam, wt = store.wt, last = store.last && findLec(store.last);
    var opts = [['study', 'Study', last ? 'Continue: ' + last.l.title : 'Learn the lectures, card by card'],
      ['exam', 'Exams', (ex && !ex.done ? exName(ex) + ' in progress · ' + answered(ex) + ' of ' + ex.qs.length + ' answered' : 'EBE, OSPE, or your own custom exam') +
        (dueKeys().length ? ' · ' + dueKeys().length + ' mistakes to review' : '')],
      ['qbank', 'Question bank', 'Every lecture, level by level · check each answer'],
      ['ospe', 'OSPE', MOD.ospe || 'Pictures and prelabs'],
      ['written', 'Written', wt && !wt.done && wt.qs.length ? 'Test in progress · ' + wtShown(wt) + ' of ' + wt.qs.length + ' done' : WT.length + ' questions · learn them, then Test me'],
      ['jarvis', 'ZENO', DEMO ? 'Ask anything about your lectures' : 'Your assistant · ask anything, or get quizzed']];
    opts = opts.filter(function (o) { return (o[0] !== 'written' || WT.length) && (o[0] !== 'ospe' || OCAT.length); });   // tabs with no content yet stay hidden
    if (DEMO) {   // the web demo: ZENO and the lectures first, the rest says it is in the full app
      var open = function (o) { return o[0] === 'study' || o[0] === 'jarvis'; };
      opts = opts.filter(open).concat(opts.filter(function (o) { return !open(o); }).map(function (o) { return [o[0], o[1], 'In the full app · ' + o[2], 1]; }));
    }
    startIds = opts.map(function (o) { return o[0]; });
    return '<div class="starts">' + (profName() ? '<p class="hi">Welcome, ' + esc(profName()) + '</p>' : '') + '<p>Where do you want to start?</p>' + opts.map(function (o, k) {
      return '<button type="button" data-start="' + o[0] + '"' + (o[3] ? ' class="demo-off"' : '') + ' style="--k:' + k + '"><span class="n">' + (k + 1) + '</span><span class="t"><b>' + o[1] + '</b><span>' + esc(o[2]) + '</span></span><span class="go">›</span></button>';
    }).join('') + '</div>';
  }
  function splash(pv) {   // pv: an opening animation played from the shop
    var IID = pv || (RWON ? RW.equipped(store.rw, 'intro').id : 'intro_pen'), ALT = INTROS[IID] || null, choose = CHOOSE && !pv;
    var G = { C: ['M30.4 6.4 A17 25 0 1 0 30.4 43.6'], N: ['M0 50 L0 0 L30 50 L30 0'], S: ['M29 7 C26 1 4 -1 2 12 C0 24 30 22 30 36 C30 50 6 53 1 43'],
      T: ['M0 0 L30 0', 'M15 0 L15 50'], U: ['M0 0 L0 33 C0 55 30 55 30 33 L30 0'], D: ['M0 50 L0 0 L9 0 C38 0 38 50 9 50 L0 50'], Y: ['M0 0 L15 24 L30 0', 'M15 24 L15 50'],
      P: ['M0 50 L0 0 L14 0 C34 0 34 27 14 27 L0 27'], R: ['M0 50 L0 0 L14 0 C34 0 34 27 14 27 L0 27', 'M13 27 L29 50'], O: ['M15 0 C-5 0 -5 50 15 50 C35 50 35 0 15 0'],
      G: ['M30.4 6.4 A17 25 0 1 0 30.4 43.6 L30.4 26 L17 26'], E: ['M27 0 L0 0 L0 50 L27 50', 'M0 25 L21 25'], I: ['M2 0 L2 50'], A: ['M0 50 L15 0 L30 50', 'M6 32 L24 32'], L: ['M0 0 L0 50 L26 50'],
      V: ['M0 0 L15 50 L30 0'], X: ['M0 0 L30 50', 'M30 0 L0 50'], ' ': [] };
    var GW = { C: 34, N: 30, S: 30, T: 30, U: 30, D: 31, Y: 30, P: 28, R: 29, O: 30, G: 34, E: 27, I: 4, A: 30, L: 26, V: 30, X: 30, ' ': 16 };
    function word(txt, scale, gap, y, cls, sw) {
      var total = 0, x, out = [];
      txt.split('').forEach(function (ch, i) { total += GW[ch] * scale + (i ? gap : 0); });
      x = (260 - total) / 2;
      txt.split('').forEach(function (ch, li) { G[ch].forEach(function (d) { out.push({ d: d, x: x, y: y, s: scale, cls: cls, sw: sw, li: li }); }); x += GW[ch] * scale + gap; });
      return out;
    }
    var nLec = 0, nSub = 0; CAT.forEach(function (s) { if (s.lectures.length) nSub++; nLec += s.lectures.length; });
    // the study app first writes the module's name (SPECIAL SENSES, GASTRO INTESTINAL TRACT); all but each word's first
    // letter fade, and those glide up to become the small short name (SS, GIT)
    var MW = MOD.words || [], ok = MW.length >= 2 && MW.concat(MOD.short).every(function (w) { return w.split('').every(function (ch) { return G[ch]; }); });
    // Level X: its own default opening is the app icon coming to life (cineSvg, cineRun: a star ignites, a comet draws its orbit
    // ring and becomes the sparkle, LEVEL X appears, then "GIT ◆ SEASON III" and the slogan). The shop's openings draw outlines
    // that fill. (Other modules keep the pen writing their name, then STUDY.)
    var LG = !WRITTEN && MOD.logo === 'LEVEL X', SL = 0.18, CINE = LG && !ALT;   // SL: the logo's slant
    function slant(x, y) { return (x + (58 - y) * SL).toFixed(1) + ' ' + y; }
    function polyD(p, dx, dy) { var d = '', i; for (i = 0; i < p.length; i += 2) d += (i ? ' L' : 'M') + slant(dx + p[i], dy + p[i + 1]); return d + ' Z'; }
    var LT = { L: [0, 3, 3, 0, 9, 0, 9, 32, 26, 32, 26, 40, 0, 40], E: [0, 0, 26, 0, 26, 8, 9, 8, 9, 16, 22, 16, 22, 24, 9, 24, 9, 32, 26, 32, 26, 40, 0, 40],
      V: [0, 0, 9.33, 0, 16, 24.25, 22.67, 0, 32, 0, 21, 40, 11, 40], M: [0, 0, 9, 0, 9, 32, 26, 32, 26, 37, 23, 40, 0, 40] };   // M: the last L, its corner cut
    var LETTERS = [['L', 0], ['E', 30], ['V', 60], ['E', 96], ['M', 126]].map(function (a) { return polyD(LT[a[0]], 25 + a[1], 38); });
    function cineSvg() {   // the icon comes to life: LXM's shapes, drawn in the icon's own coordinates (0–1254) and scaled into the logo
      var st = function (q) { return '<stop offset="' + q[0] + '" stop-color="' + q[1] + '"' + (q[2] == null ? '' : ' stop-opacity="' + q[2] + '"') + '/>'; };
      var rad = function (id, s, at) { return '<radialGradient id="' + id + '"' + (at || '') + '>' + s.map(st).join('') + '</radialGradient>'; };
      var AT = ' transform="translate(' + LXM.at + ')"', sp = '', k, p = function (d, c, f) { return '<path class="' + c + '" d="' + d + '"' + (f ? ' style="fill: ' + f + '"' : '') + '/>'; };
      for (k = 0; k < 14; k++) sp += '<circle class="cv-in" cx="640" cy="536" r="' + (k % 3 ? 8 : 12) + '" style="--a:' + (k * 25.7 + (k % 2) * 9).toFixed(0) + 'deg;--r:' + (330 + (k * 97) % 190) + 'px;--w:' + ((k * 37) % 220) + 'ms"/>';
      var h = '<defs>' + rad('lxStar', [[0, '#a6f5fd'], [0.3, '#9beafc'], [0.41, '#93d2fd'], [0.57, '#8fa8fd'], [1, '#9a92fd']], ' cx="760" cy="400" r="500" gradientUnits="userSpaceOnUse"') +
        rad('lxBloom', [[0, '#9feaff', 0.5], [0.45, '#8f8cff', 0.2], [1, '#8f8cff', 0]]) + rad('lxFlash', [[0, '#fff'], [0.22, '#d9f8ff', 0.9], [0.55, '#8fb4ff', 0.3], [1, '#8f8cff', 0]]) +
        rad('lxHead', [[0, '#fff'], [0.18, '#e9fbff', 0.95], [0.45, '#8fdcff', 0.35], [1, '#8f8cff', 0]]) +
        '<linearGradient id="lxShine" x1="0" y1="0" x2="1" y2="0">' + [[0, '#fff', 0], [0.5, '#fff', 0.85], [1, '#fff', 0]].map(st).join('') + '</linearGradient>' +
        '<mask id="lxRing" maskUnits="userSpaceOnUse" x="250" y="330" width="760" height="400"><path class="cv-rm" d="' + LXM.orbit + '"/><path class="cv-rm cv-rb" d="' + LXM.back + '"/></mask>' +
        '<clipPath id="lxGap"><path d="M708.5 541 L494 619 L481 647 L722 566 Z"/></clipPath>' +
        '<clipPath id="lxShape"><path d="' + LXM.up + LXM.lo + '"/></clipPath></defs>';
      h += '<g class="cv"><g' + AT + '>' +
        '<ellipse class="cv-bloom" cx="640" cy="536" rx="560" ry="480" fill="url(#lxBloom)"/>' + sp + '<g class="cv-float">' +
        '<g transform="rotate(-20 640 536)"><ellipse class="cv-wave" cx="640" cy="536" rx="300" ry="112"/></g>' +
        '<g class="cv-star"><g clip-path="url(#lxGap)"><path class="cv-gap" d="' + LXM.gap + '" stroke="url(#lxStar)"/></g>' + p(LXM.up + LXM.lo, 'cv-s', 'url(#lxStar)') +
        '<g clip-path="url(#lxShape)"><rect class="cv-shine" x="150" y="100" width="190" height="900" fill="url(#lxShine)"/></g></g>' +
        '<g mask="url(#lxRing)">' + p(LXM.rl + LXM.rr, 'cv-ring') + '</g>' +
        '<g class="cv-comet">' + [[230, 5, 0.35], [140, 11, 0.5], [64, 18, 0.9]].map(function (q) { return '<path class="cv-tail" d="' + LXM.orbit + '" data-n="' + q[0] + '" style="stroke-width:' + q[1] + 'px;opacity:' + q[2] + '"/>'; }).join('') +
        '<circle class="cv-head" r="74" fill="url(#lxHead)"/></g>' +
        '<g class="cv-spark"><circle class="cv-glint" cx="920" cy="368" r="80" fill="url(#lxHead)"/>' + p(LXM.spark, 'cv-sp') + '</g>' +
        '<path class="cv-ray" d="M640 -60 L651 525 L1240 536 L651 547 L640 1130 L629 547 L40 536 L629 525 Z"/><circle class="cv-flash" cx="640" cy="536" r="420" fill="url(#lxFlash)"/></g></g>';
      h += '<g class="cv-word">' + LXM.word.map(function (d, i) { return '<path class="cl" style="--i:' + i + '" d="' + d + '"/>'; }).join('') + '</g></g>';
      return h;
    }
    function cineRun(ms0, ms1) {   // the comet flies the orbit and draws the ring behind it; where it passes in front of the star, the star opens
      var q = function (c) { return el.querySelector(c); }, rm = q('.cv-rm'), rb = q('.cv-rb'), gap = q('.cv-gap'), head = q('.cv-head'), com = q('.cv-comet'), sp = q('.cv-spark');
      var tails = Array.prototype.slice.call(el.querySelectorAll('.cv-tail')), way = tails[0], L = way.getTotalLength(), M = rb.getTotalLength(), GL = gap.getTotalLength(), t0 = null;
      function near(x, y) { var b = 0, bd = 1e9, s, o, d; for (s = 0; s <= L; s += 8) { o = way.getPointAtLength(s); d = (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y); if (d < bd) { bd = d; b = s; } } return b; }
      var g0 = near(485, 641), g1 = near(720, 565), far = near(905, 425);
      rm.style.strokeDasharray = L + ' ' + L; rb.style.strokeDasharray = M + ' ' + M; gap.style.strokeDasharray = GL + ' ' + GL; gap.style.visibility = 'visible';
      function draw(f) {
        var s = L * f, o = way.getPointAtLength(s);
        rm.style.strokeDashoffset = (L - s).toFixed(1);
        rb.style.strokeDashoffset = (M * Math.max(0, Math.min(1, 1 - (s - far) / Math.max(1, L - far)))).toFixed(1);   // the ring's thin end, going back behind the star
        gap.style.strokeDashoffset = (GL * Math.max(0, Math.min(1, (s - g0) / (g1 - g0)))).toFixed(1);
        head.setAttribute('transform', 'translate(' + o.x.toFixed(1) + ' ' + o.y.toFixed(1) + ')');
        tails.forEach(function (t) { var n = Math.min(+t.getAttribute('data-n'), s); t.style.strokeDasharray = n.toFixed(1) + ' ' + (L * 2); t.style.strokeDashoffset = (n - s).toFixed(1); });
      }
      function rest() { [rm, rb].forEach(function (p) { p.style.strokeDasharray = 'none'; p.style.strokeDashoffset = 0; }); gap.style.visibility = 'hidden'; com.style.opacity = 0; sp.classList.add('on'); }
      draw(0);
      function fr(now) {
        if (done || choosing) { rest(); return; }
        if (t0 == null) t0 = now;
        var e = now - t0, f = (e - ms0) / (ms1 - ms0);
        if (f >= 1) { rest(); return; }
        if (f > 0) { com.style.opacity = Math.min(1, f * 8); draw(f < 0.5 ? 2 * f * f : 1 - 2 * (1 - f) * (1 - f)); }
        requestAnimationFrame(fr);
      }
      requestAnimationFrame(fr);
    }
    var INTRO = !WRITTEN && !ONLY_EXAM && !ALT && ok && !LG, small = word(ok ? MOD.short : 'SS', 0.5, 8, 16, 'ink-small', 9), kept = 0;
    var big = MW.length === 2 ? [[MW[0], 0.8, 8, 26], [MW[1], 0.8, 8, 84]] : MW.map(function (w, i) { return [w, 0.7, 6, 4 + i * 56]; });
    var strokes = !INTRO ? small : [].concat.apply([], big.map(function (b) { return word(b[0], b[1], b[2], b[3], 'ink-big', 8); })).map(function (k) {
      k.intro = 1; if (k.li === 0) k.to = small[kept++]; return k;
    });
    if (CINE) strokes = [];
    else if (LG) {
      strokes = LETTERS.map(function (d) { return { d: d, x: 0, y: 0, s: 1, cls: 'ink-big lx', sw: 1.6 }; });
      // the X: two blades, \ in the letters' ink behind / in the accent; their ends are cut flat like the letters' (lxclip)
      strokes.push({ d: 'M' + slant(189.1, 22) + ' L' + slant(232.9, 94), x: 0, y: 0, s: 1, cls: 'ink-big xb', sw: 11, clip: 'lxclip' });
      strokes.push({ d: 'M' + slant(189.1, 94) + ' L' + slant(232.9, 22), x: 0, y: 0, s: 1, cls: 'ink-small xb', sw: 11, clip: 'lxclip' });
    } else {
      strokes = strokes.concat(word('STUDY', 0.95, 11, 56, 'ink-big', 8));
      strokes.push({ d: 'M0 0 L150 0', x: 55, y: 126, s: 1, cls: 'ink-line', sw: 6 });
    }
    var svg = '<svg viewBox="' + (CINE ? '22 -42 216 178' : '0 0 260 160') + '" aria-hidden="true">' + (CINE ? cineSvg() : LG ? '<defs><clipPath id="lxclip"><rect x="0" y="30" width="260" height="56"/></clipPath></defs>' : '') + '<g class="lg">';
    strokes.forEach(function (k, i) { svg += '<path id="sp' + i + '" class="' + k.cls + '" d="' + k.d + '" transform="translate(' + k.x + ' ' + k.y + ') scale(' + k.s + ')" stroke-width="' + k.sw + '"' + (k.clip ? ' clip-path="url(#' + k.clip + ')"' : '') + '/>'; });
    var INFO = (WRITTEN ? WT.length + ' WRITTEN QUESTIONS' : (nLec ? nSub + ' SUBJECTS · ' + nLec + ' LECTURES' : MOD.short + ' MODULE · LECTURES COMING SOON')) + (WEB ? '' : ' · OFFLINE');
    svg += '</g>' + (LG ? '<g class="tag lxt"><path class="rule" d="M36 104.5 H62 M198 104.5 H224"/>' +
        '<text class="ssn" x="130" y="108" text-anchor="middle" textLength="' + (MOD.season ? 124 : 40) + '" lengthAdjust="spacing"><tspan class="sgit">' + esc(MOD.short) + '</tspan>' +
        (MOD.season ? '<tspan class="sdot"> ◆ </tspan>' + esc(MOD.season.toUpperCase()) : '') + '</text>' +
        '<text class="slg" x="130" y="130" text-anchor="middle">' + esc(MOD.slogan ? MOD.slogan.toUpperCase() : INFO) + '</text></g>'
      : '<text class="tag" x="130" y="150" text-anchor="middle">' + INFO + '</text>') +
      '<circle class="ring" cx="0" cy="0" r="0" stroke-width="2" opacity="0"/><circle class="pen" cx="0" cy="0" r="4.5" opacity="0"/></svg>';
    var el = document.createElement('div');
    el.className = 'splash' + (choose ? ' pickable' : '') + (CINE ? ' cine' : '');
    if (choose) { el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Choose where to start'); }
    else el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="splash-in">' + svg + (choose ? starts() : '') + '</div><span class="skip">Tap to skip</span>' + (APPV ? '<span class="ver">' + vNameH(UPD[0]) + '</span>' : '');
    if (CINE) {   // the opening's stage: a night sky with twinkling stars, two nebulas, faint orbits and a planet's edge (app.css: .cine-bg)
      var cbg = document.createElement('div'), sp = '', q, rnd = Math.random;
      for (q = 0; q < 64; q++) {
        var sx = rnd() * 100, sy = rnd() * 88;
        if (sx > 10 && sx < 90 && (sy > 19 && sy < 38 || sy > 50 && sy < 69)) sx = sx < 50 ? sx / 5 : 100 - (100 - sx) / 5;   // none between the letters, up or down
        sp += '<i style="--x:' + sx.toFixed(1) + '%;--y:' + sy.toFixed(1) + '%;--d:' + (2.2 + rnd() * 3.6).toFixed(2) + 's;--w:-' + (rnd() * 5).toFixed(2) + 's;--z:' + (q % 9 ? 0.5 + rnd() * 0.7 : 1.5).toFixed(2) + ';--c:' + ['#fff', '#c9c6ff', '#a9f0ff'][q % 3] + '"></i>';
      }
      cbg.className = 'cine-bg';
      cbg.innerHTML = '<b class="neb n1"></b><b class="neb n2"></b><svg class="orbs" viewBox="0 0 800 800"><g transform="rotate(-20 400 400)"><ellipse cx="400" cy="400" rx="250" ry="92"/><ellipse cx="400" cy="400" rx="330" ry="128"/><ellipse cx="400" cy="400" rx="395" ry="164"/><circle cx="163" cy="371" r="4.5"/><circle cx="700" cy="453" r="6.5"/></g></svg>' + sp + '<u></u><u></u><b class="planet"></b>';
      el.insertBefore(cbg, el.firstChild);
    }
    document.body.appendChild(el);
    var done = false, choosing = false, shownAt = 0, logo = el.querySelector('.splash-in svg');
    function centre() {   // the pen writes in the middle of the screen; then the logo slides up to make room for the choices
      if (!choose || choosing) return;
      logo.style.transition = 'none'; logo.style.transform = 'none';   // measure where it ends up, without animating there
      var r = logo.getBoundingClientRect(), v = el.getBoundingClientRect();
      el.style.setProperty('--lx', (v.left + v.width / 2 - r.left - r.width / 2) + 'px');
      el.style.setProperty('--ly', (v.top + v.height / 2 - r.top - r.height / 2) + 'px');
      logo.style.transform = ''; logo.getBoundingClientRect(); logo.style.transition = '';
    }
    centre();
    window.addEventListener('resize', centre);
    function close(name) {
      if (done) return; done = true; splashKey = null;
      window.removeEventListener('resize', centre);
      if (pv) { el.classList.add('out'); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 480); return; }
      if (name && name !== tab) switchTab(name);
      el.classList.add('out'); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); newYear(function () { pwGuide(); whatsNew(); checkMessages(); welcome(); keyNag(); checkIn(); }); }, 480);   // the new-year greeting first (January 2027), then the sheets
    }
    function finish() {   // the drawing is done or skipped: close, or show the three choices
      if (done || choosing) return;
      if (ALT) el.classList.add('settled');   // the logo stops where it ends; the stage fades away
      if (CINE) el.classList.add('cine-end');   // skipped: every part jumps to where it ends
      if (!choose) { close(); return; }
      choosing = true; shownAt = Date.now();
      paths.forEach(function (o) { o.p.style.strokeDashoffset = 0; o.p.style.visibility = ''; }); settle();
      pen.setAttribute('opacity', 0); ring.setAttribute('opacity', 0); tagOn();
      el.classList.add('choosing');
      try { el.querySelector('[data-start]').focus({ preventScroll: true }); } catch (e) {}
    }
    splashKey = function (e) {
      if (!choosing) { e.preventDefault(); finish(); return true; }
      var n = '123456789'.indexOf(e.key);
      if (e.repeat) e.preventDefault();   // a key held down to skip the drawing doesn't also pick
      else if (n >= 0 && n < startIds.length && e.key.length === 1) { e.preventDefault(); close(startIds[n]); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
      return true;   // Tab and Enter still move between the buttons and press them
    };
    el.addEventListener('pointerdown', function () { if (!choosing) finish(); });
    el.addEventListener('click', function (e) {
      e.stopPropagation();
      var b = e.target.closest && e.target.closest('[data-start]');
      if (b && choosing && Date.now() - shownAt > 600) close(b.getAttribute('data-start'));   // not the same tap that skipped the drawing
    });
    var paths = strokes.map(function (k, i) {
      var p = el.querySelector('#sp' + i), L = p.getTotalLength();
      p.style.strokeDasharray = L + ' ' + L; p.style.strokeDashoffset = L;
      return { p: p, L: L, k: k };
    });
    var pen = el.querySelector('.pen'), ring = el.querySelector('.ring'), tag = el.querySelector('.tag');
    function tagOn() { tag.classList.add('on'); lxFill(); }   // the end of the drawing: the tagline comes up
    function lxFill() {   // Level X's outlined letters fill with their own ink (each shop opening has its own)
      paths.forEach(function (o) { if (/\blx\b/.test(o.k.cls) && !o.p.style.fill) o.p.style.fill = getComputedStyle(o.p).stroke; });
    }
    var keep = paths.filter(function (o) { return o.k.to; });
    function place(o, f) {   // a kept S, part way (f = 0..1) from its place in SPECIAL SENSES to its place in "SS"
      var a = o.k, b = a.to, g = ease(f);
      o.p.setAttribute('transform', 'translate(' + (a.x + (b.x - a.x) * g) + ' ' + (a.y + (b.y - a.y) * g) + ') scale(' + (a.s + (b.s - a.s) * g) + ')');
    }
    function fadeIntro() {
      paths.forEach(function (o) { if (o.k.intro && !o.k.to) o.p.classList.add('gone'); });
      keep.forEach(function (o) { o.p.setAttribute('class', 'ink-small'); });
    }
    function settle() {   // skipped: no fade, the letters just go
      paths.forEach(function (o) { if (o.k.intro && !o.k.to) o.p.style.transition = 'none'; });
      fadeIntro(); keep.forEach(function (o) { place(o, 1); });
    }
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) {
      paths.forEach(function (o) { o.p.style.strokeDashoffset = 0; }); settle(); tagOn(); setTimeout(finish, choose ? 0 : 900); return;
    }
    if (ALT) {   // an opening animation from the shop: its stage goes behind the logo and app.css runs the timing
      el.classList.add('alt', 'intro-' + IID.slice(6));
      paths.forEach(function (o, i) { o.p.style.setProperty('--L', o.L.toFixed(1)); o.p.style.setProperty('--i', i); });
      var stg = document.createElement('div'); stg.className = 'sfx'; stg.innerHTML = ALT.stage(); el.insertBefore(stg, el.firstChild);
      if (ALT.run) ALT.run(stg);
      if (ALT.glow) paths.forEach(function (o, i) {   // neon: each letter is an unlit glass tube, with its glow and its lit tube on top
        o.p.style.strokeDashoffset = 0;
        ['ng', 'nt'].forEach(function (c) {
          var q = o.p.cloneNode(false); q.removeAttribute('id'); q.style.strokeDasharray = 'none'; q.style.strokeDashoffset = '0';
          q.setAttribute('class', o.p.getAttribute('class') + ' ' + c + (o.k.d === G.U[0] ? ' u' : '')); o.p.parentNode.appendChild(q);
        });
      });
      if (ALT.stars) paths.forEach(function (o, i) {   // constellation: stars along each line, each appearing as the line reaches it
        var n = o.L * o.k.s > 70 ? 4 : 2, h = '', j, f, q;
        for (j = 0; j <= n; j++) {
          f = j / n; q = at(o, o.L * f);
          h += '<g class="cs" style="--d:' + Math.round(500 + i * 160 + f * 700) + 'ms"><circle class="cg" cx="' + q.x.toFixed(1) + '" cy="' + q.y.toFixed(1) + '" r="3.4"/>' + sparkle(q.x, q.y, 2.8) + '</g>';
        }
        o.p.parentNode.insertAdjacentHTML('beforeend', h);
      });
      if (ALT.rgb) {   // System glitch: a cyan and a magenta copy of the logo behind it, jittering while it glitches in
        var lg0 = el.querySelector('.lg');
        ['rg-c', 'rg-m'].forEach(function (c) {
          var q = lg0.cloneNode(true); q.setAttribute('class', 'lg rg ' + c);
          Array.prototype.forEach.call(q.querySelectorAll('path'), function (p) { p.removeAttribute('id'); p.style.strokeDasharray = 'none'; p.style.strokeDashoffset = '0'; });
          lg0.parentNode.insertBefore(q, lg0);
        });
      }
      var endAt = ALT.ms;
      if (ALT.tip) endAt = Math.max(endAt, penDraw() + 350);
      setTimeout(lxFill, Math.max(0, endAt - 700));
      setTimeout(finish, endAt);
      return;
    }
    if (CINE) {   // app.css runs the opening (the lx* keyframes), cineRun the comet; the season line and slogan come up near its end
      cineRun(950, 1900);
      setTimeout(function () { if (!done) tagOn(); }, 2350);
      setTimeout(finish, 3150);
      return;
    }
    function penDraw() {   // the opening's own pen writes the logo stroke by stroke; it returns when the writing ends (ms)
      el.classList.add('tipped');
      var g = el.querySelector('.lg:not(.rg)'), tip = document.createElementNS('http://www.w3.org/2000/svg', 'g'), seq = [], t = ALT.t0 || 1000, sp = ALT.speed || .8, start = null;
      if (ALT.pre) ALT.pre(g);
      tip.setAttribute('class', 'tip t-' + ALT.tip); tip.setAttribute('opacity', '0'); tip.innerHTML = '<g class="ti">' + (TIPS[ALT.tip] || TIPS.spark) + '</g>'; g.appendChild(tip);
      paths.forEach(function (o) { var dur = Math.max(70, o.L * o.k.s / sp); seq.push({ o: o, t0: t, t1: t + dur }); t += dur + 45; });
      function fr(now) {
        if (done || choosing || el.classList.contains('settled')) { tip.setAttribute('opacity', '0'); return; }
        if (start == null) start = now;
        var e = now - start, cur = null;
        seq.forEach(function (q) {
          var f = e <= q.t0 ? 0 : e >= q.t1 ? 1 : (e - q.t0) / (q.t1 - q.t0);
          q.o.p.style.strokeDashoffset = (q.o.L * (1 - f)).toFixed(2);
          q.o.p.style.visibility = f > 0 ? '' : 'hidden';   // round caps would leave a dot where an unwritten stroke starts
          if (f > 0 && f < 1) cur = { q: q, f: f };
          if (f === 1 && !q.inked) { q.inked = 1; if (ALT.ink) ALT.ink(q.o, g, at); }
        });
        if (cur) { var pt = at(cur.q.o, cur.q.o.L * cur.f); tip.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1) + ')'); tip.setAttribute('opacity', '1'); }
        else if (e > t) { tip.setAttribute('opacity', '0'); return; }
        requestAnimationFrame(fr);
      }
      requestAnimationFrame(fr);
      return t;
    }
    function at(o, len) { var q = o.p.getPointAtLength(len); return { x: o.k.x + q.x * o.k.s, y: o.k.y + q.y * o.k.s }; }
    var tl = [], t = 200, SPEED = 0.78, LIFT = 34;
    paths.forEach(function (o, i) {
      if (i && paths[i - 1].k.intro && !o.k.intro) {   // SPECIAL SENSES is written: fade "pecial" and "enses", then the S's glide up
        tl.push({ fx: fadeIntro, t0: t + 250 }); t += 250 + 500;
        tl.push({ mv: 1, t0: t, t1: t + 750 }); t += 750 + 150;
      }
      if (i) { tl.push({ a: at(paths[i - 1], paths[i - 1].L), b: at(o, 0), t0: t, t1: t + LIFT }); t += LIFT; }
      var dur = Math.max(70, o.L * o.k.s / (o.k.intro ? 1.05 : SPEED)); tl.push({ o: o, t0: t, t1: t + dur }); t += dur;
    });
    var END = t, start = null;
    function ease(x) { return 0.5 - Math.cos(Math.PI * x) / 2; }
    function frame(now) {
      if (done || choosing) return;
      if (start == null) start = now;
      var e = now - start, pos = at(paths[0], 0);
      pen.setAttribute('opacity', Math.min(1, e / 160));
      for (var i = 0; i < tl.length && e >= tl[i].t0; i++) {
        var seg = tl[i];
        if (seg.fx) { if (!seg.ran) { seg.ran = 1; seg.fx(); } continue; }
        var f = Math.min(1, (e - seg.t0) / (seg.t1 - seg.t0));
        if (seg.mv) { keep.forEach(function (o) { place(o, f); }); continue; }
        if (seg.o) { var g = ease(f); seg.o.p.style.strokeDashoffset = seg.o.L * (1 - g); pos = at(seg.o, seg.o.L * g); }
        else pos = { x: seg.a.x + (seg.b.x - seg.a.x) * f, y: seg.a.y + (seg.b.y - seg.a.y) * f };
      }
      pen.setAttribute('cx', pos.x); pen.setAttribute('cy', pos.y);
      if (e < END) { requestAnimationFrame(frame); return; }
      var last = at(paths[paths.length - 1], paths[paths.length - 1].L), b0 = null;
      ring.setAttribute('cx', last.x); ring.setAttribute('cy', last.y); tagOn();
      (function burst(n2) {
        if (done || choosing) return;
        if (b0 == null) b0 = n2;
        var f2 = Math.min(1, (n2 - b0) / 420);
        ring.setAttribute('r', 3 + 18 * f2); ring.setAttribute('opacity', 1 - f2); pen.setAttribute('r', 4.5 * (1 - f2));
        if (f2 < 1) requestAnimationFrame(burst);
      })(now);
      setTimeout(finish, choose ? 450 : 950);
    }
    requestAnimationFrame(frame);
    setTimeout(finish, END + 3000);   // never block the app, even if animation frames stall
  }

  window.HUBX = {   // Jarvis (assets/jarvis.js) drives the app through these
    vMark: cyberMark,
    cat: function () { return CAT; },
    cur: function () { return top(); },
    tabNow: function () { return tab; },   // jx-follow.js: did you close the page, or go to another tab?
    name: function () { return profName(); },
    isMe: function () { return ME; },
    lecTitle: function (lid) { var f = findLec(lid); return f ? f.l.title : lid; },
    last: function () { return store.last && findLec(store.last) ? store.last : null; },
    openLec: function (lid) {
      var f = findLec(lid); if (!f) return;
      if (tab !== 'study') { top().y = window.scrollY; tab = 'study'; stack = stacks.study; }
      top().y = window.scrollY; stack.length = 1; stack.push({ t: 'subject', sid: f.s.id }, { t: 'lecture', lid: lid });
      store.last = lid; save(); navDir = 'fwd'; render(true);
    },
    openHit: function (lid, cid) { if (tab !== 'study') { top().y = window.scrollY; tab = 'study'; stack = stacks.study; } stack.length = 1; openHit(lid, cid); },
    openSub: function (sid) { if (tab !== 'study') { top().y = window.scrollY; tab = 'study'; stack = stacks.study; } stack.length = 1; go({ t: 'subject', sid: sid }); },
    tab: function (name) { if (stacks[name]) switchTab(name); },
    nav: function (t) { if (top().t !== t) { if (tab !== 'study') { top().y = window.scrollY; tab = 'study'; stack = stacks.study; } go({ t: t }); } },
    back: back,
    depth: function () { return stack.length; },   // Jarvis (jx-intent.js): is there a page to close?
    stats: function () {
      if (!RWON) return null;
      var n = 0; CAT.forEach(function (s) { n += s.lectures.length; });
      return { coins: store.rw.coins, xp: store.rw.xp, level: RW.getLevelProgress(store.rw.xp).level, lecsDone: lecsDone(), lecs: n };
    },
    progress: function () {   // a copy of what Jarvis's student model reads (it never writes progress, except through markQ)
      var d = {}, qm = {}, k, m = (store.qb && store.qb.miss) || {}, dT = store.doneT || {}, td = new Date().toDateString(), tday = 0;
      for (k in store.done) { var l = k.split(':')[0]; d[l] = (d[l] || 0) + 1; }
      for (k in m) if (k.indexOf('o:') !== 0 && Array.isArray(m[k])) qm[k] = m[k].slice();
      for (k in dT) if (store.done[k] && new Date(dT[k]).toDateString() === td) tday++;
      return { done: d, qbMiss: qm, miss: JSON.parse(JSON.stringify(store.miss || {})), day: today(), ticksToday: tday,
        examLog: (store.examLog || []).slice(-10), exams: comingExams(), last: store.last || null };
    },
    isDone: function (key) { return !!store.done[key]; },
    markQ: function (sid, qi, right) { if (window.EXAM && exSub(sid).qs && exSub(sid).qs[qi]) { mark(sid + ':' + qi, !!right); save(); } },   // a Jarvis answer joins Mistakes review
    dueMistakes: function () { return window.EXAM ? dueKeys().length : 0; },
    makeExam: function (x) {   // ZENO's orders (jx-make.js): x {n, sub: {sid: how many}} | {ebe} | {same}. It starts at question 1
      if (!window.EXAM || !bankSize(window.EXAM)) return null;
      var ebe = !!x.ebe || !!x.same && !!store.exam && !store.exam.cx, old = store.cx;
      if (!ebe && !x.same) store.cx = { n: Math.max(0, Math.min(CX_MAX, x.n || 0)), sub: JSON.parse(JSON.stringify(x.sub || {})) };
      if (!ebe) { var p = cxPlan(); if (p.set > CX_MAX || !p.n) { store.cx = old; return p.n ? { over: p.set } : { none: 1 }; } if (!x.same && p.n < 20) { store.cx = old; return { few: p.n }; } }   // under 20 it's a quiz, not an exam
      newExam(ebe ? null : cxDeal()); openExam('q');
      return { n: store.exam.qs.length, ebe: ebe, subs: cxSubs().map(function (s) { return { id: s.id, name: s.name, room: s.qs.length }; }), x: { n: x.same ? 0 : x.n || 0, sub: x.same ? cx().sub : x.sub || {} } };
    },
    examNow: function () { var e = store.exam; return e ? { open: !e.done, n: e.qs.length, done: answered(e), cx: !!e.cx, free: !!e.cx && !Object.keys(cx().sub).length } : null; },
    resumeExam: function () { openExam('q'); },
    customExam: function () { openExam('custom'); },
    mistakes: function () {   // Mistakes review, as the Exams tab opens it
      if (!window.EXAM || !dueKeys().length) return false;
      if (tab !== 'exam') { top().y = window.scrollY; tab = 'exam'; stack = stacks.exam; }
      stack.length = 1; if (!store.rv || store.rv.cur >= store.rv.qs.length) startMist(); go({ t: 'exam', v: 'mist' }); return true;
    },
    look: function () { return RWON ? RW.equipped(store.rw, 'jarvis').id : 'jarvis_classic'; },
    looks: function () { return RWON ? RW.SHOP.filter(function (x) { return x.kind === 'jarvis' && (x.free || store.rw.owned[x.id]); }).map(function (x) { return { id: x.id, name: x.name }; }) : []; },
    wear: function (id) { if (!RWON) return false; var r = RW.equip(store.rw, id); if (r.ok) save(); return r.ok; },
    busyScreen: function () { var t = top().t; return t === 'exam' || t === 'qplay' || t === 'oexam' || t === 'wtest' || t === 'chex' || t === 'splash'; },   // no Jarvis tips over a test
    earnLook: function (id) { if (!RWON || !RW.earn) return false; var r = RW.earn(store.rw, id, Date.now()); if (r.ok) save(); return r.ok; },
    nextLec: function () {   // the first lecture (Continue first) with cards still to tick
      var all = [], i, j;
      for (i = 0; i < CAT.length; i++) for (j = 0; j < CAT[i].lectures.length; j++) all.push(CAT[i].lectures[j]);
      if (store.last) all.sort(function (a, b) { return (b.id === store.last) - (a.id === store.last); });
      for (i = 0; i < all.length; i++) if (all[i].cards && doneIn(all[i].id) < all[i].cards) return { id: all[i].id, title: all[i].title, left: all[i].cards - doneIn(all[i].id) };
      return null;
    }
  };
  function renderJarvis() {   // the Jarvis tab: the assistant's chat on its own page (assets/jarvis.js)
    setBar('ZENO', 'Your personal study assistant');
    view.innerHTML = '<section class="screen jvp"></section>';
    if (window.Jarvis && Jarvis.mountPage) Jarvis.mountPage(view.firstChild);
  }
  function hideTab(sel, off) { if (off) Array.prototype.forEach.call(document.querySelectorAll(sel), function (b) { b.hidden = true; }); }
  hideTab('[data-tab="written"]', !WT.length);   // no written questions yet: no Written tab
  hideTab('[data-tab="qbank"]', WRITTEN || ONLY_EXAM);
  hideTab('[data-tab="jarvis"]', WRITTEN || ONLY_EXAM);
  hideTab('[data-tab="ospe"]', !OCAT.length);
  hideTab('[data-nav]', !RWON);
  if (ONLY_EXAM) document.body.classList.add('only-exam');
  pushReminders();
  if (!ONLY_EXAM) splash();   // its "subjects · lectures" line means nothing without the lectures
  render(true);
})();
