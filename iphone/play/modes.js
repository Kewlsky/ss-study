/* Level X · Play · the Rebirth pilot.
   Energy home, Quick Start, recommendations you can skip, Comeback mode, optional end-of-session reasons,
   Detective cases, Find the Error, Nemeses and the mastery map. All local: no servers, no paid AI.
   It runs on the stomach (one lecture in every subject); content lives in pilot/*.js. play.js shows it and feeds it events. */
(function () {
  'use strict';
  var DAY = 864e5, HOUR = 36e5;
  var PILOT = ['anat-01-stomach', 'histo-02-stomach', 'physio-02-gastric-secretion', 'micro-01-h-pylori', 'pharma-01-peptic-ulcer', 'patho-01-esophagus-gastric-diseases'];
  var CASES = [], CBY = {}, ERRS = [], LINKS = [];
  var LV = ['Undiscovered', 'Introduced', 'Understood', 'Applied', 'Mastered', 'Long-term'];
  var NEXT = [
    'Read its card: in a boss run, or when a lab or an error hunt shows it to you.',
    'Recall its words a few steps after reading (boss runs do this), or win a recall duel.',
    'Use it: get it right in a boss attack, a case, a lab or an error hunt.',
    'Show it three different ways (recall, a question, a case or an error hunt), with no nemesis on it.',
    'Get it right again a week or more after you first learned it.',
    'Locked in. It still comes back now and then, so it stays that way.'
  ];
  var ENERGY = { low: { t: 'Low', s: '60–90 seconds' }, normal: { t: 'Normal', s: '5–10 minutes' }, high: { t: 'High', s: '15–25 minutes' } };
  var REASONS = [['bored', 'I got bored'], ['hard', 'Too hard'], ['easy', 'Too easy'], ['tired', 'I’m wiped out'], ['distracted', 'I got distracted'], ['goal', 'Goal done']];
  var REPLY = { bored: 'Got it: next time, something different.', hard: 'Got it: smaller, guided steps next time.', easy: 'Got it: a harder one next time.',
    tired: 'Rest. Next time starts with a 90-second one.', distracted: 'Fair. Next time, something shorter.', goal: 'Nice. That’s a good place to stop.' };
  var ICON = {
    mech: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="11" height="8" rx="2.5"/><rect x="22" y="14" width="11" height="8" rx="2.5"/><rect x="3" y="23" width="11" height="8" rx="2.5"/><path d="M14 9 C20 9 22 11 22 15 M22 21 C22 25 20 27 14 27"/><path d="M19.5 12.5 l2.5 2.5 2.5 -2.5 M16.5 24.5 l-2.5 2.5 2.5 2.5" stroke-width="1.8"/></svg>',
    rev: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M30 9 H13 a8 8 0 0 0 0 16 H22"/><path d="M18 20 l5 5 -5 5"/><circle cx="30" cy="9" r="2.6" fill="currentColor"/></svg>',
    disc: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 24 C10 21.5 8.5 18.5 8.5 15 a9.5 9.5 0 0 1 19 0 c0 3.5 -1.5 6.5 -5 9 v3 h-9 z"/><path d="M14 31 h8 M18 10 v3 M13 15 h-2 M25 15 h-2" stroke-width="1.7"/></svg>',
    vis: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="28" height="26" rx="4"/><circle cx="14" cy="16" r="4"/><path d="M18 16 h6" stroke-width="1.6"/><rect x="22" y="12.5" width="7" height="7" rx="1.8" stroke-dasharray="2 2"/><path d="M8 27 l6 -5 4 3 4 -3 6 5" stroke-width="1.6"/></svg>',
    inv: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10 a2 2 0 0 1 2 -2 h8 l3 3 h15 a2 2 0 0 1 2 2 v15 a2 2 0 0 1 -2 2 h-26 a2 2 0 0 1 -2 -2 z"/><circle cx="17" cy="19" r="4.2"/><path d="M20.2 22.2 l4.3 4.3"/><path d="M9 14 h2 M9 18 h2 M9 22 h2" stroke-width="1.6"/></svg>',
    nem: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M18 3 L31 10.5 V25.5 L18 33 L5 25.5 V10.5 Z"/><path d="M11 14.5 l5 2.6 M25 14.5 l-5 2.6" stroke-linecap="round"/><circle cx="13.6" cy="20" r="1.7" fill="currentColor"/><circle cx="22.4" cy="20" r="1.7" fill="currentColor"/></svg>',
    one: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="8" y="5" width="20" height="26" rx="4"/><path d="M13 13 h10 M13 18 h10 M13 23 h6"/></svg>',
    boss: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M18 3 L29 12 L25 31 H11 L7 12 Z"/><path d="M7 12 H29 M18 3 L14 12 L18 31 L22 12 Z" stroke-width="1.3"/></svg>',
    lab: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M14 4 h8 M15 4 v9 L7 29 a2.4 2.4 0 0 0 2 3.5 h18 a2.4 2.4 0 0 0 2 -3.5 L21 13 V4"/><path d="M10 23 h16" stroke-width="1.6"/></svg>',
    case: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="15" cy="15" r="9"/><path d="M22 22 L31 31"/><path d="M10.6 15 a4.4 4.4 0 0 1 4.4 -4.4" stroke-width="1.6"/></svg>',
    error: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 10 h28 M4 18 h7 M25 18 h7 M4 26 h20"/><rect x="12" y="13.5" width="12" height="9" rx="3" stroke="#ff8a80"/></svg>',
    chain: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="7" cy="18" r="4"/><circle cx="18" cy="18" r="4"/><circle cx="29" cy="18" r="4"/><path d="M11 18 h3 M22 18 h3"/></svg>',
    warm: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 26 h24 M11 26 a7 7 0 0 1 14 0"/><path d="M18 8 v4 M8.5 13 l2.6 2.6 M27.5 13 l-2.6 2.6"/></svg>',
    map: '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="18" cy="18" r="4"/><circle cx="6" cy="8" r="2.6"/><circle cx="30" cy="8" r="2.6"/><circle cx="6" cy="28" r="2.6"/><circle cx="30" cy="28" r="2.6"/><path d="M15 15.5 L8 10 M21 15.5 L28 10 M15 20.5 L8 26 M21 20.5 L28 26"/></svg>'
  };

  /* ---------- small helpers ---------- */
  function api() { return window.LXPLAYAPI; }
  function $(id) { return document.getElementById(id); }
  function each(l, f) { Array.prototype.forEach.call(l, f); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function nems(n) { return n + (n === 1 ? ' nemesis' : ' nemeses'); }
  function S() {
    var s = api().store();
    s.cx = s.cx || {}; s.nem = s.nem || {}; s.hist = s.hist || []; s.ends = s.ends || []; s.cases = s.cases || {}; s.errs = s.errs || {}; s.kinds = s.kinds || {};
    return s;
  }
  function save() { api().save(); }
  function lidOf(cid) { return String(cid).split(':')[0]; }
  function subOf(lid) { var f = api().LECS[lid]; return f ? f.s.id : 'mix'; }
  function colOf(lid) { return api().col(subOf(lid)); }
  function lecName(lid) { var f = api().LECS[lid]; return f ? f.l.title : lid; }
  function cardTitle(cid) { var p = api().parsed(lidOf(cid)); var c = p && p.byId[cid]; return c ? c.title : cid.split(':')[1].replace(/-/g, ' '); }
  function loadAll(lids, cb) {   // load lectures, then call back once all are in
    var left = 0, seen = {};
    lids.forEach(function (l) { if (!seen[l]) { seen[l] = 1; left++; } });
    if (!left) return cb();
    Object.keys(seen).forEach(function (l) { api().getLec(l, function () { if (--left === 0) cb(); }); });
  }
  function ago(t) { var d = Math.floor((Date.now() - t) / DAY); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d + ' days ago'; }
  function when(t) {
    var ms = t - Date.now();
    if (ms <= 0) return 'now';
    if (ms < HOUR) return 'in ' + Math.max(1, Math.round(ms / 6e4)) + ' min';
    if (ms < DAY) return 'in ' + Math.round(ms / HOUR) + ' h';
    var d = Math.round(ms / DAY); return d === 1 ? 'tomorrow' : 'in ' + d + ' days';
  }

  /* ---------- content ---------- */
  function addCase(d) { CASES.push(d); CBY[d.id] = d; }
  function addErrors(list) {
    list.forEach(function (e, i) {
      e.cid = e.lid + ':' + e.c; e.id = e.lid.split('-')[0] + '-' + e.c + '-' + i;
      var m = /\{([^|}]+)\|([^}]+)\}/.exec(e.t); e.bad = m[1]; e.good = m[2]; e.pre = e.t.slice(0, m.index); e.post = e.t.slice(m.index + m[0].length);
      ERRS.push(e);
    });
  }
  function addLinks(list) { LINKS = LINKS.concat(list); }

  /* ---------- evidence, mastery, nemeses ---------- */
  // fmt: blank (a card's words, recalled later), recall, mcq, pic, table, error, case, lab. "read" = right after reading: practice, not proof.
  var APPLIED = { mcq: 1, pic: 1, table: 1, error: 1, case: 1, lab: 1, mech: 1, rev: 1, disc: 1, vis: 1 };
  var BORN = [];
  function ev(lid, cid, fmt, ok, meta) {
    if (!cid) return;
    meta = meta || {};
    var s = S(), c = s.cx[cid] || (s.cx[cid] = { l: lid, ok: 0, bad: 0, f: {} }), now = Date.now();
    if (meta.first || meta.hint) fmt = 'read';
    if (ok) { c.ok++; c.f[fmt] = now; if (fmt !== 'read') { if (!c.t1) c.t1 = now; c.tl = now; } }
    else { c.bad++; c.tb = now; if (!meta.first && !meta.noNem) born(cid, lid); }
    if (meta.hint) c.h = (c.h || 0) + 1;
    save();
  }
  function born(cid, lid) {
    var s = S(), n = s.nem[cid], now = Date.now();
    if (n && !n.beat) return n;
    if (n && n.beat) { n.beat = 0; n.hp = 2; n.due = now + 3 * HOUR; n.back = (n.back || 0) + 1; BORN.push(cid); return n; }
    n = s.nem[cid] = { l: lid, t0: now, hp: 3, due: now + 3 * HOUR, wins: 0, n: 0 };   // spaced: it comes back later, not straight away
    BORN.push(cid);
    return n;
  }
  function nemAll() { var s = S(), out = []; for (var k in s.nem) out.push({ cid: k, n: s.nem[k] }); return out; }
  function nemDue() { var now = Date.now(); return nemAll().filter(function (x) { return x.n.due <= now; }).sort(function (a, b) { return (a.n.beat ? 1 : 0) - (b.n.beat ? 1 : 0) || a.n.due - b.n.due; }); }
  function nemActive() { return nemAll().filter(function (x) { return !x.n.beat; }); }
  function nemFmt(cid) {
    var n = S().nem[cid] || { hp: 3 };
    var have = { recall: 1, mcq: (api().BYCARD[cid] || []).length > 0, error: ERRS.some(function (e) { return e.cid === cid; }) };
    var order = n.beat ? ['error', 'mcq', 'recall'] : n.hp >= 3 ? ['recall', 'mcq', 'error'] : n.hp === 2 ? ['mcq', 'error', 'recall'] : ['error', 'mcq', 'recall'];
    var ok = order.filter(function (f) { return have[f]; });
    for (var i = 0; i < ok.length; i++) if (ok[i] !== n.lastF) return ok[i];   // never the same form twice in a row
    return ok[0] || 'recall';
  }
  function nemHit(cid, ok, fmt) {
    var n = S().nem[cid], now = Date.now(); if (!n) return '';
    n.n = (n.n || 0) + 1; n.lastF = fmt;
    var out;
    if (n.beat) {
      if (ok) { n.due = now + 30 * DAY; n.held = (n.held || 0) + 1; out = 'held'; }
      else { n.beat = 0; n.hp = 2; n.due = now + DAY; out = 'back'; }
    } else if (ok) {
      n.hp--; n.wins = (n.wins || 0) + 1;
      if (n.hp <= 0) { n.beat = now; n.hp = 1; n.due = now + 14 * DAY; out = 'beat'; }
      else { n.due = now + (n.hp === 2 ? 1 : 3) * DAY; out = 'hit'; }
    } else { n.due = now + DAY; out = 'miss'; }
    save();
    return out;
  }
  function nemPeek(cid) { var n = S().nem[cid]; if (n) { n.due = Date.now() + DAY; n.n = (n.n || 0) + 1; save(); } return 'peek'; }
  var NEMSAY = {
    peek: function () { return 'You peeked, so this one doesn’t count as a hit. It’s back tomorrow.'; },
    hit: function (n) { return 'Hit! ' + plural(n.hp, 'HP') + ' left. It comes back ' + when(n.due) + ', in a different form.'; },
    beat: function () { return 'Nemesis defeated. It may come back in two weeks, just to check it stayed beaten.'; },
    miss: function () { return 'It slipped away this time. No harm done: it’s back tomorrow, and now you’ve seen the answer.'; },
    held: function () { return 'It stayed beaten. Next check in a month.'; },
    back: function () { return 'It got back up. It returns tomorrow.'; }
  };

  function level(cid) {
    var s = S(), lid = lidOf(cid), rec = s.lec[lid], r = rec && rec.c ? rec.c[cid] : null, c = s.cx[cid], n = s.nem[cid];
    var f = c ? c.f : {}, fm = Object.keys(f).filter(function (k) { return k !== 'read'; });
    var understood = (r && r.b >= 1) || f.blank || f.recall, appliedN = fm.filter(function (k) { return APPLIED[k]; }).length;
    var lv = 0;
    if ((r && r.s) || c) lv = 1;
    if (lv && (understood || appliedN)) lv = 2;
    if (lv >= 2 && ((understood && appliedN) || appliedN >= 2)) lv = 3;
    if (lv >= 3 && fm.length >= 3 && !(n && !n.beat)) lv = 4;
    if (lv >= 4 && ((c && c.t1 && c.tl - c.t1 >= 7 * DAY) || (r && r.b >= 3))) lv = 5;
    return lv;
  }
  function pilotCards() {
    var out = [];
    PILOT.forEach(function (lid) { var p = api().parsed(lid); if (p) p.cards.forEach(function (c) { out.push(c.id); }); });
    return out;
  }

  /* ---------- history: what you did, what you left, why you stopped ---------- */
  var LAST = null;
  function done(info) {
    var s = S(), k = s.kinds[info.k] || (s.kinds[info.k] = { fin: 0, left: 0 });
    info.t = Date.now();
    if (info.fin) k.fin++; else k.left++;
    s.hist.push({ t: info.t, k: info.k, id: info.id, ok: info.ok || 0, bad: info.bad || 0, ms: info.ms || 0, fin: info.fin ? 1 : 0 });
    s.hist = s.hist.slice(-80);
    if (s.sess && s.sess.q[s.sess.i] && s.sess.q[s.sess.i].k === info.k && s.sess.q[s.sess.i].id === info.id) { s.sess.i++; s.sess.last = info.t; }
    LAST = info;
    save();
  }
  function lastActive() {
    var s = S(), t = 0;
    if (s.hist.length) t = s.hist[s.hist.length - 1].t;
    if (s.log && s.log.length) t = Math.max(t, s.log[s.log.length - 1].t);
    for (var k in s.labs) t = Math.max(t, s.labs[k].last || 0);
    return t;
  }
  function lastReason(hours) { var s = S(), r = s.ends[s.ends.length - 1]; return r && Date.now() - r.t < (hours || 72) * HOUR ? r : null; }
  function todayCount() { var s = S(), d0 = new Date(); d0.setHours(0, 0, 0, 0); return s.hist.filter(function (h) { return h.t >= d0.getTime(); }).length; }
  function reasonRow(k, id, leave) {
    return '<div class="reasons" data-k="' + esc(k) + '" data-id="' + esc(id || '') + '"><span class="soft">' + (leave ? 'If you like, say why (it shapes what comes next):' : 'Stopping here? Say why, if you like:') + '</span>' +
      '<div class="rchips">' + REASONS.map(function (r) { return '<button class="rchip" type="button" data-act="m-reason" data-r="' + r[0] + '"' + (leave ? ' data-leave="1"' : '') + '>' + r[1] + '</button>'; }).join('') + '</div></div>';
  }
  function reason(r, k, id) {
    var s = S(); s.ends.push({ t: Date.now(), r: r, k: k, id: id }); s.ends = s.ends.slice(-40);
    if (r === 'tired') s.set.energy = 'low';
    if (r === 'distracted' && s.set.energy === 'high') s.set.energy = 'normal';
    save();
  }
  function shouldAsk(info) {
    if (lastReason(18)) return false;   // asked recently: don't nag
    return !info || !info.fin || todayCount() >= 2 || (info.ms || 0) >= 8 * 6e4;
  }
  // Under an activity's results: the next step of your session, new nemeses, and (sometimes) the optional reason chips.
  function endExtras(k, id) {
    var s = S(), out = '';
    if (BORN.length) {
      loadAll(BORN.map(lidOf), function () {});
      out += '<div class="xnote nemnote"><span class="xi">' + ICON.nem + '</span><span><b>' + (BORN.length === 1 ? 'A new nemesis' : BORN.length + ' new nemeses') + ':</b> ' +
        BORN.slice(0, 4).map(function (c) { return esc(cardTitle(c)); }).join(', ') + (BORN.length > 4 ? '…' : '') +
        '. ' + (BORN.length === 1 ? 'It comes' : 'They come') + ' back later today in a different form. Beat ' + (BORN.length === 1 ? 'it' : 'each') + ' three times, days apart.</span></div>';
      BORN = [];
    }
    if (s.sess && s.sess.q.length) {
      var q = s.sess.q, i = s.sess.i;
      if (i >= q.length) { out += '<div class="xnote sessnote done"><span class="xi">' + ICON.chain + '</span><span><b>Session done.</b> All ' + q.length + ' parts. That’s the whole plan.</span><button class="btn ghost" type="button" data-act="m-stop">Back home</button></div>'; s.sess = null; save(); }
      else out += '<div class="xnote sessnote"><span class="xi">' + ICON.chain + '</span><span><b>Session · ' + i + ' of ' + q.length + ' done.</b> Up next: ' + esc(q[i].t) + ' <small class="soft">(' + esc(q[i].m) + ')</small></span>' +
        '<button class="btn" type="button" data-act="m-next">Go</button><button class="btn ghost" type="button" data-act="m-stop">Stop here</button></div>';
    }
    if (shouldAsk(LAST)) out += reasonRow(k, id, false);
    return out;
  }

  /* ---------- comeback: back after a break ---------- */
  function comeback() {
    var s = S(), t = lastActive(); if (!t) return null;
    var gap = Date.now() - t;
    if (gap < 4 * DAY) return null;
    if (s.cb && s.cb.t > t) return s.cb;
    s.cb = { t: Date.now(), days: Math.floor(gap / DAY) };
    var sp = spread(); s.cb.n = sp.n; s.cb.moved = sp.moved; s.cb.spreadDays = sp.days;
    save();
    return s.cb;
  }
  function spread() {   // lots of overdue cards: keep 10 for today, spread the rest over the next days (nothing is lost)
    var s = S(), now = Date.now(), due = [];
    for (var lid in s.lec) { var c = s.lec[lid].c || {}; for (var cid in c) { var r = c[cid]; if (r.b > 0 && r.d <= now) due.push(r); } }
    if (due.length <= 12) return { n: due.length, moved: 0, days: 0 };
    due.sort(function (a, b) { return a.b - b.b || a.d - b.d; });
    var keep = 10, per = 10;
    due.slice(keep).forEach(function (r, i) { r.d = now + (Math.floor(i / per) + 1) * DAY; });
    return { n: due.length, moved: due.length - keep, days: Math.ceil((due.length - keep) / per) };
  }
  function comebackHtml(cb) {
    var s = S(), won = 0, labs = 0, mast = 0;
    for (var l in s.lec) if (s.lec[l].won) won++;
    for (var k in s.labs) if (s.labs[k].stars) labs++;
    pilotCards().forEach(function (c) { if (level(c) >= 4) mast++; });
    var keep = [won ? plural(won, 'boss') + ' beaten' : '', labs ? plural(labs, 'lab') + ' with stars' : '', mast ? plural(mast, 'concept') + ' mastered' : ''].filter(Boolean);
    return '<section class="cback"><span class="xi big">' + ICON.warm + '</span><div class="tx"><span class="mono">Welcome back</span>' +
      '<h2>It’s been ' + plural(cb.days, 'day') + '. Nothing was lost.</h2>' +
      '<p>' + (keep.length ? 'Still yours: ' + keep.join(', ') + '. ' : 'Everything you did is still saved. ') +
      (cb.moved ? 'You had ' + cb.n + ' cards waiting, so I kept 10 for today and moved the other ' + cb.moved + ' to ' + (cb.spreadDays === 1 ? 'tomorrow' : 'the next ' + cb.spreadDays + ' days') + '. ' : '') +
      'Start small: a two-minute warm-up on things you already learned shows what stuck and what faded.</p>' +
      '<div class="row"><button class="btn big" type="button" data-act="m-warm">Warm up · 2 min</button><button class="btn ghost" type="button" data-act="m-cbx">Not now</button></div></div></section>';
  }

  /* ---------- what to do now: candidates, scored, with the reasons shown ---------- */
  var REC = { e: null, list: [], i: 0 };
  function kindStats() { return S().kinds; }
  function recentAcc() {
    var h = S().hist.filter(function (x) { return x.ok + x.bad > 0; }).slice(-5), ok = 0, n = 0;
    h.forEach(function (x) { ok += x.ok; n += x.ok + x.bad; });
    return n >= 8 ? ok / n : null;
  }
  function errPool(n, lid) {
    var s = S(), now = Date.now();
    var pool = ERRS.filter(function (e) { return !lid || e.lid === lid; });
    pool.forEach(function (e) { var lv = level(e.cid); e._s = (lv >= 1 ? 0 : 3) + (s.errs[e.id] ? Math.max(0, 4 - (now - s.errs[e.id]) / DAY) : -1) + Math.random() * 2.5; });
    pool.sort(function (a, b) { return a._s - b._s; });
    var out = [], by = {};
    pool.forEach(function (e) { if (out.length < n && (by[e.lid] || 0) < Math.ceil(n / 3)) { out.push(e); by[e.lid] = (by[e.lid] || 0) + 1; } });
    pool.forEach(function (e) { if (out.length < n && out.indexOf(e) < 0) out.push(e); });
    return out;
  }
  function caseReady(d) {
    var cs = [d.name.c].concat(d.clues.map(function (c) { return c.c; }), d.after.map(function (q) { return q.c; })), n = 0;
    cs.forEach(function (c) { if (level(c) >= 1) n++; });
    return n / cs.length;
  }
  function candidates(e) {
    var A = api(), s = S(), now = Date.now(), out = [];
    var due = nemDue();
    if (due.length) out.push({ k: 'nem', id: 'due', e: due.length >= 3 ? ['low', 'normal'] : ['low'], t: 'Nemesis duel: ' + nems(Math.min(3, due.length)) + ' back',
      sub: 'Old mistakes, in a new form', m: Math.max(1, Math.min(3, due.length)) + ' min', mins: Math.min(3, due.length) * 0.6, base: 3.2, why: [nems(due.length) + ' due'], hard: 0, guided: 0 });
    var lecs = [];
    A.CAT.forEach(function (sb) {
      (sb.lectures || []).forEach(function (l) {
        var st = A.status(l.id, now), pilot = PILOT.indexOf(l.id) >= 0;
        if (!pilot && (st.fresh || st.beaten)) return;
        var base = 0, why = [];
        if (st.due) { base += 2.6 + Math.min(2, st.due / 4); why.push(plural(st.due, 'card') + ' due again'); }
        else if (!st.fresh && !st.beaten) { base += 1.8; why.push('you started this one'); }
        else if (st.fresh) { base += 1.1; why.push('new: read it first, then recall'); }
        else { base += 0.2; why.push('beaten: a light practice'); }
        if (pilot) base += 0.4;
        lecs.push({ l: l, s: sb, st: st, base: base, why: why });
      });
    });
    lecs.sort(function (a, b) { return b.base - a.base; });
    lecs.slice(0, 4).forEach(function (x) {
      var c = A.col(x.s.id);
      out.push({ k: 'one', id: x.l.id, e: ['low'], t: 'One card · ' + x.l.title, sub: x.s.name, m: '1–2 min', mins: 1.5, base: x.base - 0.3, why: x.why.slice(), col: c, guided: 1 });
      out.push({ k: 'boss', id: x.l.id, n: 4, e: ['normal'], t: 'Quick boss run · ' + x.l.title, sub: x.s.name, m: '5–8 min', mins: 6.5, base: x.base, why: x.why.slice(), col: c });
      out.push({ k: 'boss', id: x.l.id, n: 8, e: ['high'], t: 'Boss run · ' + x.l.title, sub: x.s.name, m: '10–15 min', mins: 12, base: x.base - 0.2, why: x.why.slice(), col: c, hard: 1 });
    });
    (window.LXLAB ? window.LXLAB.list() : []).forEach(function (d) {
      var r = s.labs[d.id], base = r ? (r.stars < 3 ? 0.9 : 0.1) : 2.1, why = [r ? (r.stars < 3 ? 'go for 3 stars' : 'a replay') : 'a lab you haven’t tried'];
      if (r && r.last && now - r.last < 2 * DAY) base -= 1.5;
      out.push({ k: 'lab', id: d.id, e: ['normal'], t: 'Lab · ' + d.title, sub: A.subName(d.subject), m: d.minutes || '8 min', mins: 8.5, base: base, why: why, col: A.col(d.subject), guided: 1, icon: d.icon });
    });
    CASES.forEach(function (d) {
      var r = s.cases[d.id], ready = caseReady(d), base = (r ? (r.best < 90 ? 0.8 : 0) : 1.9) + (ready >= 0.4 ? 0.6 : -1.4), why = [];
      why.push(r ? (r.best < 90 ? 'crack it cleaner' : 'a replay') : 'an unsolved case');
      if (ready < 0.4) why.push('better after the stomach lectures');
      if (r && r.last && now - r.last < 2 * DAY) base -= 1.5;
      out.push({ k: 'case', id: d.id, e: ['normal'], t: 'Case · ' + d.title, sub: 'Clinical detective', m: d.minutes, mins: 7, base: base, why: why, col: '#ffd36b', hard: 1 });
    });
    var mk = MECH.filter(function (x) { return level(x.cid) >= 1; }).length, rk = REV.filter(function (x) { return level(x.cid) >= 1; }).length;
    if (MECH.length) {
      out.push({ k: 'mech', id: 'one', n: 1, e: ['low'], t: 'Mechanism builder · one chain', sub: 'Put the steps in order', m: '1–2 min', mins: 1.5, base: mk ? 1.5 : 0.7, why: [mk ? 'a chain from cards you’ve met' : 'new cards: you read each one first'], col: '#5fe1ff', guided: 1, icon: ICON.mech });
      out.push({ k: 'mech', id: 'mix', n: 3, e: ['normal'], t: 'Mechanism builder · 3 chains', sub: 'Rebuild how it works, step by step', m: '4–6 min', mins: 5, base: mk >= 2 ? 1.7 : 0.9, why: [mk >= 2 ? 'chains from cards you’ve met' : 'new cards: you read each one first'], col: '#5fe1ff', guided: 1, icon: ICON.mech });
    }
    if (REV.length) out.push({ k: 'rev', id: 'mix', n: 3, e: ['low', 'normal'], t: 'Reverse reasoning · 3 diagnoses', sub: 'From the disease back to its features', m: '3–4 min', mins: 3.5, base: rk >= 2 ? 1.6 : 0.6, why: [rk >= 2 ? 'diseases you’ve read about' : 'new cards: you read each one first'], col: '#ff9a7a', hard: 1, icon: ICON.rev });
    DISC.forEach(function (d) {
      var seen = (s.xseen || {})[d.id];
      out.push({ k: 'disc', id: d.id, e: ['normal'], t: 'Discovery · ' + d.title, sub: 'Puzzle first, then experiments', m: '3–4 min', mins: 3.5, base: seen ? (now - seen < 3 * DAY ? -0.5 : 0.5) : 1.7, why: [seen ? 'a replay' : 'figure it out before you’re told'], col: '#6ee7a8', guided: 1, icon: ICON.disc });
    });
    if (window.LXLAB && window.LXLAB.list().length) out.push({ k: 'vis', id: 'mix', n: 2, e: ['normal'], t: 'Visual reconstruction · 2 diagrams', sub: 'Put the labels back', m: '3–5 min', mins: 4, base: 1.2, why: ['labels from the labs'], col: '#9d8cff', guided: 1, icon: ICON.vis });
    INVS.forEach(function (d) {
      var r = (s.inv || {})[d.id], mid = r && r.ch > 0 && r.ch < d.ch.length;
      out.push({ k: 'inv', id: d.id, e: ['normal', 'high'], t: 'Investigation · ' + d.title + (mid ? ' · chapter ' + (r.ch + 1) : ''), sub: d.ch.length + ' chapters, one patient', m: '6–9 min', mins: 7.5,
        base: mid ? 2.4 : r && r.solved ? 0.2 : 1.5, why: [mid ? 'chapter ' + (r.ch + 1) + ' of ' + d.ch.length + ' is waiting' : r && r.solved ? 'solved: a replay' : 'a mystery in ' + d.ch.length + ' chapters'], col: '#ffd36b', icon: ICON.inv });
    });
    var known = ERRS.filter(function (x) { return level(x.cid) >= 1; }).length;
    out.push({ k: 'error', id: 'mix3', n: 3, e: ['low'], t: 'Find the error · 3 statements', sub: 'One word is wrong in each', m: '1–2 min', mins: 1.5,
      base: known >= 3 ? 1.6 : 0.4, why: [known >= 3 ? 'about cards you’ve read' : 'new cards: you read each one first'], col: '#ff8a80', hard: 1 });
    out.push({ k: 'error', id: 'mix6', n: 6, e: ['normal'], t: 'Find the error · 6 statements', sub: 'One word is wrong in each', m: '3–4 min', mins: 3.5,
      base: known >= 6 ? 1.4 : 0.2, why: [known >= 6 ? 'about cards you’ve read' : 'new cards: you read each one first'], col: '#ff8a80', hard: 1 });
    return out;
  }
  function score(c, ctx) {
    var sc = c.base, why = c.why.slice(), k = c.k === 'one' ? 'boss' : c.k;
    if (ctx.last && (ctx.last.k === c.k || (ctx.last.k === 'one' && c.k === 'boss') || (ctx.last.k === 'boss' && c.k === 'one'))) {
      sc -= 1.4;
      if (ctx.last2 && ctx.last2.k === ctx.last.k) sc -= 1.6;
    } else if (ctx.last && ctx.lastRun >= 2) why.push('a change from ' + ctx.lastRun + ' ' + label(ctx.last.k) + ' in a row');
    if (ctx.last && ctx.last.id === c.id) sc -= 2.2;
    var r = ctx.reason;
    if (r) {
      if (r.r === 'bored' && (r.k === c.k || (r.k === 'one' && k === 'boss'))) sc -= 2.4;
      if (r.r === 'hard') { if (c.guided) { sc += 1.4; why.push('you said last time was too hard: a guided one'); } if (c.hard) sc -= 1.4; }
      if (r.r === 'easy') { if (c.hard) { sc += 1.4; why.push('you said last time was too easy: a harder one'); } if (c.guided) sc -= 0.9; }
    }
    if (ctx.acc != null) {
      if (ctx.acc < 0.6 && c.guided) { sc += 1.1; why.push('smaller steps while it’s tough'); }
      if (ctx.acc > 0.88 && c.hard) { sc += 1.1; why.push('you’re on a roll: something harder'); }
    }
    var ks = ctx.kinds[k];
    if (ks) sc += Math.max(-1, Math.min(0.8, (ks.fin - ks.left * 1.5) / 8));
    sc += Math.random() * 0.5;
    return { c: c, s: sc, why: why };
  }
  var SHORT = { boss: 'a boss run', one: 'one card', lab: 'a lab', 'case': 'a case', error: 'an error hunt', nem: 'a nemesis duel', mech: 'a mechanism build', rev: 'reverse reasoning', disc: 'a discovery', vis: 'a diagram rebuild', inv: 'an investigation chapter' };
  function label(k) { return { boss: 'boss runs', one: 'one-card runs', lab: 'labs', case: 'cases', error: 'error hunts', nem: 'nemesis duels', warm: 'warm-ups', mech: 'mechanism builds', rev: 'reverse-reasoning rounds', disc: 'discoveries', vis: 'diagram rebuilds', inv: 'investigation chapters' }[k] || k; }
  function context() {
    var h = S().hist, last = h[h.length - 1] || null, last2 = h[h.length - 2] || null, run = 0;
    for (var i = h.length - 1; i >= 0 && last && h[i].k === last.k; i--) run++;
    return { last: last, last2: last2, lastRun: run, reason: lastReason(72), acc: recentAcc(), kinds: kindStats() };
  }
  function recommend(e) {
    var ctx = context(), all = candidates(e);
    var mine = all.filter(function (c) { return c.e.indexOf(e) >= 0; }).map(function (c) { return score(c, ctx); });
    mine.sort(function (a, b) { return b.s - a.s; });
    if (e === 'high') {   // build sessions: 2–3 different kinds of activity adding up to 15–25 minutes
      var pool = all.filter(function (c) { return c.e.indexOf('normal') >= 0 || c.k === 'nem'; }).map(function (c) { return score(c, ctx); }).sort(function (a, b) { return b.s - a.s; });
      var chains = [];
      for (var start = 0; start < 3 && start < pool.length; start++) {
        var parts = [], kinds = {}, mins = 0, adapt = [];
        for (var j = start; j < pool.length && parts.length < 3 && mins < 15; j++) {
          var p = pool[j].c; if (kinds[p.k]) continue;
          kinds[p.k] = 1; parts.push(p); mins += p.mins;
          pool[j].why.forEach(function (w) { if (/^(you said|smaller steps|you’re on a roll|a change from)/.test(w) && adapt.indexOf(w) < 0) adapt.push(w); });
        }
        if (parts.length >= 2 && mins >= 12) {
          var key = parts.map(function (p) { return p.k + p.id; }).join('|');
          if (!chains.some(function (c) { return c.key === key; })) chains.push({ key: key, c: { k: 'chain', id: key, parts: parts, t: 'Session: ' + parts.map(function (p) { return SHORT[p.k] || p.k; }).join(', then '), sub: parts.length + ' parts, each different', alt: parts.map(function (p) { return p.t.split(' · ')[1] || p.t; }).join(' + '),
            m: Math.round(mins) + ' min', mins: mins, col: '#ffd36b' }, s: pool[start].s + 0.5, why: adapt.slice(0, 2).concat(['you’ve got energy: a real session', 'each part is a different kind']) });
        }
      }
      mine = chains.concat(mine).sort(function (a, b) { return b.s - a.s; });
    }
    return mine;
  }
  function energyNow() {
    var s = S(), r = lastReason(24);
    if (r && r.r === 'tired') return 'low';
    if (comeback() && !(s.cb && s.cb.picked)) return 'low';
    return s.set.energy || 'normal';
  }
  function recCard(x, e) {
    var c = x.c, ic = c.k === 'lab' && c.icon ? c.icon : ICON[c.k] || ICON.one;
    var body = c.k === 'chain' ? '<ol class="steps">' + c.parts.map(function (p) { return '<li><b>' + esc(p.t) + '</b> <small class="soft">' + esc(p.m) + '</small></li>'; }).join('') + '</ol>' : '<small>' + esc(c.sub || '') + '</small>';
    return '<span class="rbicon" style="--c:' + (c.col || '#9d8cff') + '">' + ic + '</span>' +
      '<div class="tx"><span class="mono">' + esc(ENERGY[e].t) + ' energy · ' + esc(c.m) + '</span><b>' + esc(c.t) + '</b>' + body +
      '<div class="why">' + x.why.slice(0, 3).map(function (w) { return '<span>' + esc(w) + '</span>'; }).join('') + '</div></div>';
  }
  function renderRec() {
    var box = $('rbrec'); if (!box) return;
    var x = REC.list[REC.i];
    if (!x) { box.innerHTML = '<div class="tx"><b>Nothing to suggest yet.</b><small>Pick any boss or lab below.</small></div>'; return; }
    box.style.setProperty('--c', x.c.col || '#9d8cff');
    box.innerHTML = recCard(x, REC.e);
    var alt = $('rbalt');
    if (alt) {
      var o = [];
      for (var k = 1; k <= 3 && o.length < 2; k++) { var y = REC.list[(REC.i + k) % REC.list.length]; if (y && y !== x) o.push({ y: y, j: (REC.i + k) % REC.list.length }); }
      alt.innerHTML = o.length ? '<span class="soft">or</span>' + o.map(function (z) { return '<button class="altb" type="button" data-act="m-pick" data-i="' + z.j + '">' + esc(z.y.c.alt || z.y.c.t) + ' <small>' + esc(z.y.c.m) + '</small></button>'; }).join('') : '';
    }
  }
  function setEnergy(e) {
    var s = S(); s.set.energy = e; if (s.cb) s.cb.picked = 1; save();
    REC.e = e; REC.list = recommend(e); REC.i = 0;
    each(document.querySelectorAll('.ebtn'), function (b) { b.classList.toggle('on', b.getAttribute('data-e') === e); });
    renderRec();
  }

  /* ---------- the home screen's top ---------- */
  function homeTop(o) {
    var s = S(), cb = comeback(), e = energyNow();
    REC.e = e; REC.list = recommend(e); REC.i = 0;
    var nA = nemActive().length, nD = nemDue().length, mast = 0, found = 0;
    pilotCards().forEach(function (c) { if (level(c) >= 4) mast++; });
    LINKS.forEach(function (l) { if (level(l[0]) >= 2 && level(l[1]) >= 2) found++; });
    var greet = cb ? 'Good to see you.' : todayCount() ? 'Back for more?' : 'Ready when you are.';
    var tired = lastReason(24);
    return (cb && !cb.dismissed ? comebackHtml(cb) : '') +
      '<section class="rb">' +
        '<div class="rbq"><h1>' + greet + ' <span>What have you got right now?</span></h1>' +
          (tired && tired.r === 'tired' ? '<p class="soft">Last time you were wiped out, so this starts small. Pick more if you feel like it.</p>' : '') +
          '<div class="energy">' + ['low', 'normal', 'high'].map(function (k, i) {
            return '<button class="ebtn' + (k === e ? ' on' : '') + '" type="button" data-act="m-energy" data-e="' + k + '"><kbd>' + (i + 1) + '</kbd><b>' + ENERGY[k].t + '</b><small>' + ENERGY[k].s + '</small>' +
              '<i class="bars">' + [0, 1, 2].map(function (b) { return '<i class="' + (b <= i ? 'f' : '') + '"></i>'; }).join('') + '</i></button>';
          }).join('') + '</div></div>' +
        '<div class="rbgo"><div class="rbrec" id="rbrec"></div>' +
          '<div class="rbbtns"><button class="btn big qs" type="button" data-act="m-go">Quick Start <kbd>Enter</kbd></button><button class="btn ghost" type="button" data-act="m-skip">Something else <kbd>S</kbd></button></div>' +
          '<div class="rbalt" id="rbalt"></div></div>' +
        '<div class="stats"><div><b>' + o.beat + '</b><span>of ' + o.tot + ' bosses beaten</span></div><div><b>' + o.runs + '</b><span>' + (o.runs === 1 ? 'run' : 'runs') + ' played</span></div>' +
          '<div><b id="stMast">' + mast + '</b><span>stomach concepts mastered</span></div><div><b id="stLinks">' + found + '/' + LINKS.length + '</b><span>connections found</span></div>' +
          (nA ? '<div class="nemst"><b>' + nA + '</b><span>' + (nA === 1 ? 'nemesis' : 'nemeses') + (nD ? ' · ' + nD + ' back now' : '') + '</span></div>' : '') + '</div>' +
      '</section>';
  }
  function homeModes() {
    var s = S(), A = api(), today = Math.floor(Date.now() / DAY);
    var unsolved = CASES.filter(function (d) { return !(s.cases[d.id] && s.cases[d.id].solved); }), daily = (unsolved.length ? unsolved : CASES)[today % Math.max(1, (unsolved.length ? unsolved : CASES).length)];
    var nA = nemActive().length, nD = nemDue().length, mast = 0, tot = 0;
    pilotCards().forEach(function (c) { tot++; if (level(c) >= 4) mast++; });
    var tiles = CASES.map(function (d) {
      var r = s.cases[d.id];
      return '<button class="ltile" type="button" data-act="m-case" data-id="' + d.id + '" style="--c:#ffd36b"><span class="licon">' + ICON.case + '</span><span class="tx">' +
        '<span class="mono">Detective' + (d === daily ? ' · today’s case' : '') + '</span><b>' + esc(d.title) + '</b><small>' + esc(d.blurb) + '</small>' +
        '<span class="lmeta"><span class="mono soft">' + esc(d.minutes) + (r ? ' · best ' + r.best + '%' : '') + '</span>' + (r && r.solved ? '<span class="solved">solved</span>' : '') + '</span></span></button>';
    }).join('') +
      '<button class="ltile" type="button" data-act="m-errors" style="--c:#ff8a80"><span class="licon">' + ICON.error + '</span><span class="tx"><span class="mono">Find the error</span><b>One word is wrong</b><small>Spot the mistake in a statement, then fix it. New cards are shown to you first.</small><span class="lmeta"><span class="mono soft">' + ERRS.length + ' statements · 3–4 min</span></span></span></button>' +
      '<button class="ltile" type="button" data-act="m-nems" style="--c:#c38cff"><span class="licon">' + ICON.nem + '</span><span class="tx"><span class="mono">Nemeses</span><b>' + (nA ? nems(nA) + ' hunting you' : 'No nemeses yet') + '</b><small>Every miss becomes one. It comes back days later in new forms, until you beat it three times.</small><span class="lmeta"><span class="mono soft">' + (nD ? nD + ' back now' : nA ? 'none due yet' : 'miss something to meet one') + '</span></span></span></button>' +
      '<button class="ltile" type="button" data-act="m-map" style="--c:#5fe1ff"><span class="licon">' + ICON.map + '</span><span class="tx"><span class="mono">Mastery map</span><b>The stomach, every subject</b><small>Each card is a leaf: undiscovered → introduced → understood → applied → mastered → long-term. Links light up across subjects.</small><span class="lmeta"><span class="mono soft" id="stMapT">' + mast + ' of ' + (tot || '…') + ' mastered</span></span></span></button>';
    var inv = INVS[0], ir = inv ? (s.inv || {})[inv.id] : null, ich = ir && ir.ch < (inv ? inv.ch.length : 0) ? ir.ch : 0;
    var tile = function (act, col, icon, kind, title, blurb, meta, extra) { return '<button class="ltile" type="button" data-act="' + act + '"' + (extra || '') + ' style="--c:' + col + '"><span class="licon">' + icon + '</span><span class="tx"><span class="mono">' + kind + '</span><b>' + title + '</b><small>' + blurb + '</small><span class="lmeta"><span class="mono soft">' + meta + '</span></span></span></button>'; };
    var more = (inv ? tile('m-inv', '#ffd36b', ICON.inv, 'Investigation · ' + inv.ch.length + ' chapters', esc(inv.title), esc(inv.blurb), (ir && ir.solved ? 'solved · replay' : ich ? 'chapter ' + (ich + 1) + ' waiting' : 'chapter 1') + ' · 6–9 min each', ' data-id="' + inv.id + '"') : '') +
      tile('m-mech', '#5fe1ff', ICON.mech, 'Mechanism builder', 'Put the steps in order', 'Rebuild how acid is made, how H. pylori settles in, how a PPI works… A wrong step bounces back with a nudge.', MECH.length + ' chains · 4–6 min') +
      tile('m-rev', '#ff9a7a', ICON.rev, 'Reverse reasoning', 'From the diagnosis back', 'You get the disease; pick every feature, test, spread or effect that fits it. Look-alikes are mixed in.', REV.length + ' diagnoses · 3–4 min') +
      tile('m-disc', '#6ee7a8', ICON.disc, 'Discovery', 'Puzzle first, answer later', 'A problem before the explanation. Guess, run the experiments, then work out why.', DISC.length + ' puzzles · 3–4 min') +
      tile('m-vis', '#9d8cff', ICON.vis, 'Visual reconstruction', 'Put the labels back', 'Lab diagrams with labels missing: rebuild them, with the rest as landmarks.', 'from ' + (window.LXLAB ? window.LXLAB.list().length : 0) + ' labs · 3–5 min');
    return '<section class="subj modes"><h2><i></i>Cases, hunts and nemeses <small class="soft">use what you learned: diagnose it, catch the mistake, beat your weak spots</small></h2><div class="ltiles">' + tiles + '</div></section>' +
      '<section class="subj modes"><h2><i></i>Build, reason, discover <small class="soft">rebuild a mechanism, reason backwards, find it out before you’re told</small></h2><div class="ltiles">' + more + '</div></section>';
  }
  function afterHome() {
    renderRec();
    loadAll(PILOT, function () {   // the stomach lectures: titles, the map, and the counts that need them
      var m = 0, t = 0, f = 0;
      pilotCards().forEach(function (c) { t++; if (level(c) >= 4) m++; });
      LINKS.forEach(function (l) { if (level(l[0]) >= 2 && level(l[1]) >= 2) f++; });
      var a = $('stMast'), b = $('stLinks'), c2 = $('stMapT');
      if (a) a.textContent = m; if (b) b.textContent = f + '/' + LINKS.length; if (c2) c2.textContent = m + ' of ' + t + ' mastered';
    });
    api().setKeys(function (e) {
      if (e.key === 'Enter') { go(REC.list[REC.i]); return true; }
      if (e.key === 's' || e.key === 'S') { skip(); return true; }
      var d = +e.key; if (d >= 1 && d <= 3) { setEnergy(['low', 'normal', 'high'][d - 1]); return true; }
      return false;
    });
  }
  function skip() { if (!REC.list.length) return; REC.i = (REC.i + 1) % REC.list.length; renderRec(); }
  function go(x) {
    if (!x) return;
    var c = x.c, s = S();
    if (c.k === 'chain') { s.sess = { q: c.parts.map(function (p) { return { k: p.k, id: p.id, n: p.n, t: p.t, m: p.m }; }), i: 0, t0: Date.now() }; save(); launch(s.sess.q[0]); return; }
    s.sess = null; save();
    launch(c);
  }
  function launch(c) {
    var A = api();
    if (c.k === 'boss') A.begin(c.id, { n: c.n });
    else if (c.k === 'one') A.begin(c.id, { n: 1 });
    else if (c.k === 'lab') A.showLab(c.id);
    else if (c.k === 'case') runCase(c.id);
    else if (c.k === 'error') runErrors(c.n || 6, null, c.id);
    else if (c.k === 'nem') runNem();
    else if (c.k === 'warm') runWarm();
    else if (c.k === 'mech') runMech(c.n || 3, null, c.id);
    else if (c.k === 'rev') runRev(c.n || 3);
    else if (c.k === 'disc') runDisc(c.id);
    else if (c.k === 'vis') runVis(c.n || 2);
    else if (c.k === 'inv') runInv(c.id);
  }

  /* ---------- a round: a short run of mixed questions (error hunts, nemesis duels, warm-ups, practice) ---------- */
  var RN = null, CS = null;
  function stop() {
    if (RN && RN.tick) clearInterval(RN.tick);
    if (CS && CS.tick) clearInterval(CS.tick);
    RN = null; CS = null;
    if (TYPE) { clearInterval(TYPE.t); TYPE = null; } OB = null;
  }
  function mult(combo) { return combo >= 15 ? 4 : combo >= 10 ? 3 : combo >= 5 ? 2 : 1; }
  function hudHtml(tag, title, n, colr) {
    return '<header class="hud labhud rhud" style="--c:' + colr + '"><button class="leave" type="button" data-act="m-leave" title="Leave (Esc)">✕</button>' +
      '<div class="lti"><span class="mono">' + esc(tag) + '</span><b>' + esc(title) + '</b></div>' +
      '<div class="ldots" id="rdots">' + new Array(n + 1).join('<i></i>') + '</div>' +
      '<div class="hs"><div class="combo" id="rcombo"><b id="rcx">0</b><span>combo</span></div><div><b id="rscore">0</b><span>score</span></div><div class="clk"><b id="rclock">0:00</b><span>time</span></div></div></header>';
  }
  function tickClock(o) { o.tick = setInterval(function () { var e = $('rclock'); if (e) e.textContent = api().mmss(Date.now() - o.t0); }, 1000); }
  function dots(i, n) { var d = $('rdots'); if (!d) return; each(d.children, function (x, k) { x.className = k < i ? 'is-done' : k === i ? 'is-on' : ''; }); }
  function bump(o, ok, el, base) {
    var A = api();
    if (ok) {
      o.combo++; if (o.combo > o.best) o.best = o.combo;
      var m = mult(o.combo), pts = base * m; o.score += pts;
      A.pop('+' + pts, el, 'plus'); A.sfx.right(o.combo);
      if (o.combo === 5 || o.combo === 10) { A.banner('COMBO ×' + m + '!', 'combo'); A.sfx.combo(); }
    } else { o.combo = 0; A.sfx.wrong(); A.shake(el); }
    var cx = $('rcx'), sc = $('rscore'); if (cx) cx.textContent = o.combo; if (sc) sc.textContent = o.score;
  }
  function panel(tag, title, inner, cls) {
    return '<article class="panel ' + (cls || '') + '"><div class="eyebrow mono">' + tag + '</div>' + (title ? '<h2>' + title + '</h2>' : '') + inner + '</article>';
  }
  function hintBtn() { return '<div class="rhint"><button class="btn ghost sm" type="button" data-act="m-hint">Show me the card</button></div>'; }

  // specs: [{cid, fmt, nem}] → items; lectures load first
  function build(specs, cb, used0) {
    loadAll(specs.map(function (x) { return lidOf(x.cid); }), function () {
      var used = used0 || {}, items = [];
      specs.forEach(function (sp) {
        var it = null, f = sp.fmt, order = f === 'error' ? ['error', 'mcq', 'recall'] : f === 'mcq' ? ['mcq', 'recall'] : f === 'recall' || !f ? ['recall', 'mcq'] : [f];
        for (var k = 0; k < order.length && !it; k++) it = make(sp.cid, order[k], used, sp.e);
        if (it) { it.nem = sp.nem; it.title = cardTitle(it.cid); if (sp.teach && it.k !== 'disc' && level(it.cid) === 0 && api().parsed(it.lid)) it.readFirst = true; items.push(it); }
      });
      cb(items);
    });
  }
  function make(cid, fmt, used, e) {
    var A = api(), lid = lidOf(cid), lec = A.parsed(lid), card = lec && lec.byId[cid];
    if (fmt === 'error') {
      var es = e ? [e] : ERRS.filter(function (x) { return x.cid === cid && !used[x.id]; });
      if (!es.length) return null;
      var er = es[Math.floor(Math.random() * es.length)]; used[er.id] = 1;
      return { k: 'error', cid: cid, lid: lid, e: er, readFirst: level(cid) === 0 && !!card };
    }
    if (fmt === 'mech' || fmt === 'rev' || fmt === 'disc') {
      var pool = fmt === 'mech' ? MECH : fmt === 'rev' ? REV : DISC, xs = e ? [e] : pool.filter(function (x) { return x.cid === cid && !used[fmt + x.id]; });
      if (!xs.length) return null;
      var x = xs[Math.floor(Math.random() * xs.length)]; used[fmt + x.id] = 1;
      return { k: fmt, cid: cid, lid: lid, x: x, readFirst: fmt !== 'disc' && level(cid) === 0 && !!card, fresh: level(cid) === 0 };
    }
    if (fmt === 'vis') {
      if (!e) return null;
      return { k: 'vis', cid: visCard(e), lid: lidOf(visCard(e)), x: e, readFirst: level(visCard(e)) === 0 };
    }
    if (fmt === 'mcq') {
      var qs = (A.BYCARD[cid] || []).filter(function (x) { return !used[x.key]; });
      if (!qs.length) return null;
      var qseen = A.store().qseen || {};
      qs.sort(function (a, b) { return ((qseen[a.key] || 0) - (qseen[b.key] || 0)) || (Math.random() - 0.5); });
      used[qs[0].key] = 1; qseen[qs[0].key] = (qseen[qs[0].key] || 0) + 1;
      return { k: 'mcq', cid: cid, lid: lid, q: qs[0].q };
    }
    if (!card) return null;
    var div = document.createElement('div'); div.innerHTML = card.html;
    var gs = A.chooseBlanks(div, lid); if (!gs.length) return null;
    var g = gs.slice().sort(function (a, b) { return b.p - a.p; })[0];
    g.els.forEach(function (el) { el.setAttribute('data-rc', '1'); });
    var leaf = g.els[0].closest('li, p, td, dd') || g.els[0].parentNode, ctx;
    if (leaf.tagName === 'TD') {
      var tr = leaf.parentNode, tb = tr.closest('table'), head = tb ? tb.querySelector('tr') : null;
      ctx = '<div class="table-scroll"><table>' + (head && head !== tr && head.querySelector('th') ? head.outerHTML : '') + tr.outerHTML + '</table></div>';
    } else ctx = leaf.tagName === 'LI' ? '<ul>' + leaf.outerHTML + '</ul>' : leaf.outerHTML;
    var box = document.createElement('div'); box.innerHTML = ctx;
    each(box.querySelectorAll('[data-rc]'), function (el) { var b = document.createElement('span'); b.className = 'blank act'; b.textContent = '?'; b.style.setProperty('--w', Math.max(4, Math.min(26, g.t.length + 2)) + 'ch'); el.parentNode.replaceChild(b, el); });
    return { k: 'recall', cid: cid, lid: lid, html: box.innerHTML, t: g.t, opts: shuffle([g.t].concat(A.distract(lec, g, cid, 2))) };
  }

  function runRound(o) {
    // o: {kind, id, tag, title, col, items, intro, onItem(it, ok), endNote(res)}
    api().stop(); stop();
    if (!o.items.length) { api().showHome(); return; }
    RN = { o: o, i: 0, ok: 0, bad: 0, hints: 0, combo: 0, best: 0, score: 0, t0: Date.now(), miss: [], outs: [] };
    $('app').innerHTML = hudHtml(o.tag, o.title, o.items.length, o.col) + '<main class="stage rstage" id="rstage" style="--c:' + o.col + '"></main>';
    tickClock(RN);
    api().setKeys(roundKeys);
    window.scrollTo(0, 0);
    if (o.intro) { $('rstage').innerHTML = panel(esc(o.tag), esc(o.title), '<p class="lead">' + o.intro + '</p><div class="row"><button class="btn big" type="button" data-act="m-rnext">Start <kbd>Enter</kbd></button></div>', 'rintro'); RN.cur = { done: true, intro: true }; RN.i = -1; return; }
    item();
  }
  function roundKeys(e) {
    if (!RN) return false;
    if (e.key === 'Escape') { leaveAsk(); return true; }
    if ((e.key === 'Enter' || e.key === ' ') && RN.o.orb && skipType()) return true;
    var c = RN.cur; if (!c) return false;
    if ((e.key === 'Enter' || e.key === ' ') && c.enter) { c.enter(); return true; }
    if ((e.key === 'Enter' || e.key === ' ') && c.done) { rnext(); return true; }
    var d = +e.key; if (d >= 1 && d <= 9 && c.digit && !c.done) { c.digit(d - 1); return true; }
    return false;
  }
  function rnext() {
    if (!RN) return;
    RN.i++;
    if (RN.i >= RN.o.items.length) return RN.o.orb ? orbEnd() : roundEnd();
    item();
  }
  function item() {
    var it = RN.o.items[RN.i], st = $('rstage'); dots(RN.i, RN.o.items.length); window.scrollTo(0, 0);
    RN.cur = { it: it, done: false, hinted: false };
    var tagBase = it.nem ? nemTag(it.cid) : esc(api().subName(subOf(it.lid))) + ' · ' + esc(it.title);
    if (RN.o.orb) { say(orbTaunt(it)); if (!it.nem) tagBase = (it.src && it.src.t === 'early' ? 'Earlier in this lecture' : 'From ' + esc(api().subName(subOf(it.lid)))) + ' · ' + esc(it.title); }
    if (it.k === 'vis' && it.readFirst && !it.read) {   // a new diagram: look at it with every label first
      var vf = typeof it.x.fig === 'function' ? it.x.fig() : it.x.fig;
      st.innerHTML = panel('New diagram · look at it first', esc(it.x.title), '<p class="lead">Take in the labels: where each part sits and what is next to it.</p><div class="labfig vfig" id="vfig">' + vf + '</div>' +
        '<div class="done learn"><span><b>Seen it?</b> ' + READNEXT.vis + '</span><button class="btn" type="button" data-act="m-read">I’ve looked at it <kbd>Enter</kbd></button></div>', 'visp first');
      figLayers($('vfig'), it.x.show);
      RN.cur.enter = function () { it.read = 1; ev(it.lid, it.cid, 'read', true); item(); };
      return;
    }
    if (it.readFirst && !it.read && READNEXT[it.k]) {
      var card = api().parsed(it.lid).byId[it.cid];
      st.innerHTML = panel('New card · read it first', esc(card.title), '<div class="cbody">' + card.html + '</div>' +
        '<div class="done learn"><span><b>Read it.</b> ' + READNEXT[it.k] + '</span><button class="btn" type="button" data-act="m-read">I’ve read it <kbd>Enter</kbd></button></div>', 'cardp first');
      RN.cur.enter = function () { it.read = 1; ev(it.lid, it.cid, 'read', true); item(); };
      return;
    }
    if (it.k === 'mcq') rMcq(it, tagBase, st);
    else if (it.k === 'recall') rRecall(it, tagBase, st);
    else if (it.k === 'mech') rMech(it, tagBase, st);
    else if (it.k === 'rev') rRev(it, tagBase, st);
    else if (it.k === 'disc') rDisc(it, tagBase, st);
    else if (it.k === 'vis') rVis(it, tagBase, st);
    else rError(it, tagBase, st);
  }
  function nemTag(cid) {
    var n = S().nem[cid] || { hp: 3 };
    return '<span class="nemtag">Nemesis · ' + esc(cardTitle(cid)) + ' <span class="pips">' + [0, 1, 2].map(function (k) { return '<i class="' + (k < (n.beat ? 1 : n.hp) ? 'on' : '') + '"></i>'; }).join('') + '</span></span>';
  }
  function opts(list, order) { return '<div class="opts big">' + order.map(function (k, i) { return '<button class="opt" type="button" data-act="m-ans" data-i="' + i + '"><kbd>' + (i + 1) + '</kbd><span>' + esc(list[k]) + '</span></button>'; }).join('') + '</div>'; }
  function rMcq(it, tag, st) {
    var q = it.q, order = q.o.map(function (x, i) { return i; });
    if (!q.f && !q.o.some(function (t) { return /\b(all|none|both) of the above\b/i.test(t); })) shuffle(order);
    st.innerHTML = panel(tag, esc(q.q), opts(q.o, order) + '<div class="fb" id="rfb"></div>' + hintBtn(), 'mcqp' + (it.nem ? ' nemp' : ''));
    RN.cur.digit = function (i) {
      var c = RN.cur; if (c.done || i >= order.length) return; c.done = true;
      var btns = st.querySelectorAll('.opts .opt'), ok = order[i] === q.a;
      each(btns, function (b, j) { b.disabled = true; if (order[j] === q.a) b.classList.add('ok'); });
      if (!ok) btns[i].classList.add('no');
      settle(it, ok, btns[i], esc(q.w || ''));
    };
  }
  function rRecall(it, tag, st) {
    st.innerHTML = panel(tag, 'Which word goes in the gap?', '<div class="cbody rctx">' + it.html + '</div>' + opts(it.opts, it.opts.map(function (x, i) { return i; })) + '<div class="fb" id="rfb"></div>' + hintBtn(), 'cardp' + (it.nem ? ' nemp' : ''));
    RN.cur.digit = function (i) {
      var c = RN.cur; if (c.done || i >= it.opts.length) return; c.done = true;
      var btns = st.querySelectorAll('.opts .opt'), ok = it.opts[i] === it.t;
      each(btns, function (b, j) { b.disabled = true; if (it.opts[j] === it.t) b.classList.add('ok'); });
      if (!ok) btns[i].classList.add('no');
      each(st.querySelectorAll('.rctx .blank'), function (b) { b.className = 'blank ' + (ok ? 'ok' : 'no'); b.innerHTML = '<b>' + esc(it.t) + '</b>'; });
      settle(it, ok, btns[i], '');
    };
  }
  function words(s) {
    return s.split(/(\s+)/).map(function (w) {
      if (!w || /^\s+$/.test(w)) return w;
      if (/^[.,;:!?)(]+$/.test(w)) return esc(w);
      return '<button class="tok" type="button" data-act="m-tok">' + esc(w) + '</button>';
    }).join('');
  }
  function rError(it, tag, st) {
    var e = it.e;
    st.innerHTML = panel(tag, 'One part of this is wrong. Tap it.', '<p class="errs" id="errs">' + words(e.pre) + '<button class="tok" type="button" data-act="m-tok" data-err="1">' + esc(e.bad) + '</button>' + words(e.post) + '</p>' +
      '<div id="rfix"></div><div class="fb" id="rfb"></div>' + hintBtn(), 'errp' + (it.nem ? ' nemp' : ''));
    RN.cur.miss = 0;
    RN.cur.tok = function (b) {
      var c = RN.cur; if (c.done || c.found) return;
      if (b.getAttribute('data-err')) {
        c.found = true; b.classList.add('found'); api().sfx.tick();
        each(st.querySelectorAll('.tok'), function (t) { t.disabled = true; });
        var order = shuffle(e.fx.map(function (x, i) { return i; }));
        $('rfix').innerHTML = '<div class="dq"><b>Found it.</b> What should it say?</div>' + opts(e.fx, order);
        c.digit = function (i) {
          if (c.done || i >= order.length) return; c.done = true;
          var btns = $('rfix').querySelectorAll('.opt'), fixed = order[i] === 0;
          each(btns, function (x, j) { x.disabled = true; if (order[j] === 0) x.classList.add('ok'); });
          if (!fixed) btns[i].classList.add('no');
          b.classList.add(fixed ? 'fixed' : 'wrongfix'); b.textContent = e.good;
          settle(it, fixed && c.miss === 0, btns[i], '<span class="fixs">' + esc(e.pre) + '<b>' + esc(e.good) + '</b>' + esc(e.post) + '</span> ' + esc(e.w),
            fixed && c.miss ? 'Fixed, on a second look.' : !fixed ? 'Found it, but the fix is “' + esc(e.good) + '”.' : '');
        };
      } else {
        if (b.classList.contains('fine')) return;
        b.classList.add('fine'); c.miss++; api().sfx.wrong(); api().shake(b);
        if (c.miss === 2) { var t = st.querySelector('.tok[data-err]'); if (t) t.classList.add('hint'); c.hinted = true; RN.hints++; }
      }
    };
    var s = S(); s.errs[e.id] = Date.now(); save();
  }
  function settle(it, ok, el, why, head) {
    var o = RN.o, c = RN.cur, fmt = { error: 1, mcq: 1, mech: 1, rev: 1, disc: 1, vis: 1 }[it.k] ? it.k : 'recall';
    ev(it.lid, it.cid, fmt, ok, { hint: c.hinted && ok, first: !!it.readFirst || !!it.again || (it.k === 'disc' && it.fresh), noNem: !!it.nem });   // straight after reading the card: practice, not proof
    if (ok) RN.ok++; else { RN.bad++; RN.miss.push(it); }
    bump(RN, ok, el, c.hinted ? 5 : 10);
    var extra = '';
    if (it.nem) { var out = c.hinted && ok ? nemPeek(it.cid) : nemHit(it.cid, ok, fmt); RN.outs.push(out); extra = NEMSAY[out] ? NEMSAY[out](S().nem[it.cid]) : ''; if (out === 'beat') { api().sfx.win(); api().confetti('#c38cff'); } }
    if (o.onItem) o.onItem(it, ok);
    $('rfb').innerHTML = '<div class="done ' + (ok ? 'ok' : 'no') + '"><span><b>' + (head || (ok ? (c.hinted ? 'Right, with a peek.' : 'Right!') : 'Not quite.')) + '</b> ' + why + (extra ? ' <em>' + esc(extra) + '</em>' : '') + '</span>' +
      '<button class="btn" type="button" data-act="m-rnext">' + (RN.i + 1 < o.items.length ? 'Next' : o.orb ? 'Finish it' : 'Results') + ' <kbd>Enter</kbd></button></div>';
    var h = document.querySelector('.rhint .btn'); if (h) h.textContent = 'Read the card';
  }
  function roundEnd() {
    var o = RN.o, ms = Date.now() - RN.t0, n = o.items.length, A = api();
    clearInterval(RN.tick); dots(n, n);
    done({ k: o.kind, id: o.id, ok: RN.ok, bad: RN.bad, ms: ms, fin: true });
    if (RN.ok === n) { A.sfx.win(); A.confetti(o.col); } else A.sfx.combo();
    var seen = {}, miss = RN.miss.filter(function (it) { if (seen[it.cid]) return false; seen[it.cid] = 1; return true; });
    var note = o.endNote ? o.endNote(RN) : '';
    $('rstage').innerHTML = panel(esc(o.tag) + ' · done', RN.ok === n ? 'Clean sweep.' : RN.ok + ' of ' + n + ' right.',
      '<div class="endstats sm"><div><b>' + RN.score + '</b><span>score</span></div><div><b>' + Math.round(RN.ok / n * 100) + '%</b><span>right</span></div><div><b>' + RN.best + '</b><span>best combo</span></div><div><b>' + A.mmss(ms) + '</b><span>time</span></div></div>' +
      (note ? '<div class="xnote">' + note + '</div>' : '') +
      (miss.length ? '<div class="missed"><h3>Worth another look</h3><div class="mchips">' + miss.map(function (it) { return '<button class="mchip" type="button" data-act="m-card" data-cid="' + esc(it.cid) + '"><b>' + esc(it.title) + '</b><small>' + esc(lecName(it.lid)) + ' · read the card</small></button>'; }).join('') + '</div></div>' : '') +
      endExtras(o.kind, o.id) +
      '<div class="endbtns"><button class="btn big" type="button" data-act="m-home">Home <kbd>Enter</kbd></button>' + (o.next ? '<button class="btn" type="button" data-act="' + o.next.act + '" data-id="' + esc(o.next.id) + '">' + esc(o.next.label) + ' →</button>' : '') + (o.again ? '<button class="btn ghost" type="button" data-act="m-again">Another round</button>' : '') + '</div>', 'rend');
    RN.cur = { done: true, enter: function () { api().showHome(); } };
  }
  function leaveAsk() {
    if (RN && RN.o.onLeave) return RN.o.onLeave();
    var kind = RN ? RN.o.kind : CS ? 'case' : '', id = RN ? RN.o.id : CS ? CS.d.id : '';
    api().overlay('<div class="obox"><h2>Stop here?</h2><p>Everything you answered is saved. Stopping is always fine.</p>' + reasonRow(kind, id, true) +
      '<div class="row"><button class="btn" type="button" data-act="m-leave-yes">Stop <kbd>Enter</kbd></button><button class="btn ghost" type="button" data-act="over-close">Keep going <kbd>Esc</kbd></button></div></div>', 'ask',
      function (e, close) { if (e.key === 'Escape') { close(); return true; } if (e.key === 'Enter') { close(); leaveNow(); return true; } return false; });
  }
  function leaveNow() {
    if (RN && RN.cur && !(RN.i >= RN.o.items.length)) done({ k: RN.o.kind, id: RN.o.id, ok: RN.ok, bad: RN.bad, ms: Date.now() - RN.t0, fin: false });
    else if (CS && !CS.over) done({ k: 'case', id: CS.d.id, ok: CS.ok, bad: CS.bad, ms: Date.now() - CS.t0, fin: false });
    api().showHome();
  }
  function showCard(cid) {
    var lid = lidOf(cid);
    api().getLec(lid, function (lec) {
      var c = lec && lec.byId[cid]; if (!c) return;
      api().overlay('<div class="cardov" style="--c:' + colOf(lid) + '">' + panel(esc(api().subName(subOf(lid))) + ' · ' + esc(lecName(lid)) + (c.pg ? ' · ' + esc(c.pg) : ''), esc(c.title), '<div class="cbody">' + c.html + '</div><div class="row"><button class="btn" type="button" data-act="over-close">Got it <kbd>Esc</kbd></button></div>', 'cardp') + '</div>', 'cardo');
    });
  }

  /* ----- the rounds themselves ----- */
  function runErrors(n, lid, id) {
    var list = errPool(n || 6, lid);
    build(list.map(function (e) { return { cid: e.cid, fmt: 'error', e: e }; }), function (items) {
      var fresh = items.filter(function (x) { return x.readFirst; }).length;
      runRound({ kind: 'error', id: id || 'mix', tag: 'Find the error', title: plural(items.length, 'statement') + ', one word wrong in each', col: '#ff8a80', items: items, again: true,
        intro: 'Each statement has <b>one</b> mistake: a word or phrase from the wrong card, the wrong side or the wrong number. Tap it, then pick the fix.' + (fresh ? ' <b>' + fresh + '</b> ' + (fresh === 1 ? 'is about a card' : 'are about cards') + ' you haven’t read yet: you’ll read ' + (fresh === 1 ? 'it' : 'each one') + ' first.' : '') });
    });
  }
  function runNem() {
    var due = nemDue().slice(0, 3);
    if (!due.length) return showNems();
    build(due.map(function (x) { return { cid: x.cid, fmt: nemFmt(x.cid), nem: 1 }; }), function (items) {
      runRound({ kind: 'nem', id: 'due', tag: 'Nemesis duel', title: plural(items.length, 'old mistake') + ', in a new form', col: '#c38cff', items: items,
        endNote: function (r) {
          var b = r.outs.filter(function (x) { return x === 'beat'; }).length, h = r.outs.filter(function (x) { return x === 'hit' || x === 'held'; }).length;
          return (b ? '<b>' + nems(b) + ' defeated.</b> ' : '') + (h ? h + ' took a hit. ' : '') + 'Each one comes back on its own schedule, in a different form each time.';
        } });
    });
  }
  function learned() {   // concepts you already learned, the ones most at risk of fading first
    var s = S(), out = [];
    for (var lid in s.lec) {
      var c = s.lec[lid].c || {};
      for (var cid in c) { var lv = level(cid); if (lv >= 2) out.push({ cid: cid, d: c[cid].d || 0, lv: lv }); }
    }
    return out.sort(function (a, b) { return a.d - b.d; });
  }
  function runWarm() {
    var s = S(); if (s.cb) s.cb.dismissed = 1; save();
    var L = learned().slice(0, 5);
    if (!L.length) { var h = s.hist[s.hist.length - 1], lid = h && api().LECS[h.id] ? h.id : PILOT[0]; api().begin(lid, { n: 1 }); return; }
    build(L.map(function (x, i) { return { cid: x.cid, fmt: i % 2 ? 'recall' : 'mcq' }; }), function (items) {
      runRound({ kind: 'warm', id: 'comeback', tag: 'Warm-up', title: 'What stuck while you were away?', col: '#ffd36b', items: items,
        intro: 'Five quick ones on things you <b>already learned</b>, starting with the ones most likely to fade. No pressure: this just shows where to start.',
        onItem: function (it, ok) { if (!ok) { var r = S().lec[it.lid] && S().lec[it.lid].c[it.cid]; if (r) { r.d = Date.now(); save(); } } },
        endNote: function (r) {
          var f = r.miss.length;
          return f ? '<b>' + (r.o.items.length - f) + ' of ' + r.o.items.length + ' stuck.</b> ' + (f === 1 ? 'The one that faded is first in line on its boss' : 'The ' + f + ' that faded are first in line on their bosses') + ' now. Quick Start picks a small next step.' :
            '<b>All of it stuck.</b> Your memory held up fine. Quick Start has a next step ready.';
        } });
    });
  }
  function runPractice(cid) {
    build([{ cid: cid, fmt: 'recall' }, { cid: cid, fmt: 'mcq' }, { cid: cid, fmt: 'error' }], function (items) {
      var seen = {}; items = items.filter(function (it) { var k = it.k + (it.q ? it.q.q : it.t || (it.e && it.e.id)); if (seen[k]) return false; seen[k] = 1; return true; });
      runRound({ kind: 'practice', id: cid, tag: 'Practice', title: cardTitle(cid), col: colOf(lidOf(cid)), items: items });
    });
  }

  /* ---------- the new modes: Mechanism Builder, Reverse Reasoning, Discovery, Visual Reconstruction, Investigations ----------
     Content lives in pilot/stomach-more.js; every fact there is from the cards. They run as rounds, so a new card is
     read first (Discovery excepted: its experiments teach), misses make nemeses, and the evidence feeds the map. */
  var MECH = [], REV = [], DISC = [], INVS = [];
  function addMech(l) { MECH = MECH.concat(l); }
  function addRev(l) { REV = REV.concat(l); }
  function addDisc(l) { DISC = DISC.concat(l); }
  function addInv(d) { INVS.push(d); }
  function xBy(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  var READNEXT = { error: 'Next comes a statement about it with one word wrong.', mech: 'Next you put its steps in order.', rev: 'Next you reason backwards from a diagnosis.',
    mcq: 'Next comes a question about it.', recall: 'Next, one of its key words goes missing.', vis: 'Next you put the labels back on a diagram.' };
  // fresh first? No: what you know a bit is best practice; brand-new ones get read first anyway
  function pickX(list, n, only) {
    var pool = list.filter(function (x) { return !only || only.indexOf(x.id) >= 0; });
    var s = S(), seen = s.xseen || (s.xseen = {});
    return shuffle(pool.slice()).sort(function (a, b) { return (seen[a.id] || 0) - (seen[b.id] || 0); }).slice(0, n);
  }
  function seenX(x) { var s = S(); s.xseen = s.xseen || {}; s.xseen[x.id] = Date.now(); save(); }
  function xSpecs(kind, list) { return list.map(function (x) { return { cid: x.cid, fmt: kind, e: x }; }); }

  function runMech(n, only, rid) {
    var list = pickX(MECH, n || 3, only);
    build(xSpecs('mech', list), function (items) {
      runRound({ kind: 'mech', id: rid || (only ? only.join(',') : 'mix'), tag: 'Mechanism builder', title: plural(items.length, 'chain') + ' to rebuild', col: '#5fe1ff', items: items, again: true,
        intro: 'The steps are shuffled. Tap them <b>in the order they happen</b> (or press their numbers). A wrong step bounces back with a nudge; two misses on one step and the right one lights up. Each step you place tells you why it’s there.' });
    });
  }
  function runRev(n) {
    var list = pickX(REV, n || 3);
    build(xSpecs('rev', list), function (items) {
      runRound({ kind: 'rev', id: 'mix', tag: 'Reverse reasoning', title: 'From the diagnosis back', col: '#ff9a7a', items: items, again: true,
        intro: 'Usually you get the clues and name the disease. Here it’s the other way round: you get the <b>diagnosis</b> and pick <b>everything that fits</b> it. Some options belong to a look-alike, so read each one.' });
    });
  }
  function runDisc(id) {
    var list = id ? [xBy(DISC, id)].filter(Boolean) : pickX(DISC, 1);
    build(xSpecs('disc', list), function (items) {
      runRound({ kind: 'disc', id: list[0] ? list[0].id : 'mix', tag: 'Discovery', title: list[0] ? list[0].title : 'A discovery', col: '#6ee7a8', items: items, again: true,
        intro: 'A puzzle comes first, before the explanation. Make a guess (it isn’t graded), run the experiments, then work out the answer from what you saw. <b>Every result comes from your cards.</b>' });
    });
  }
  function visSpecs(n) {   // one figure per lab stage that shows labels, with that stage's layers only (as the lab draws it)
    var labs = window.LXLAB ? window.LXLAB.list() : [], figs = [];
    labs.forEach(function (d) {
      var seen = {};
      (d.stages || []).forEach(function (st, i) {
        if (st.labels === false) return;
        var f = st.fig || d.svg, key = (st.fig ? 'f' + i : 'd') + '|' + (st.show || []).join(',');
        if (!f || seen[key]) return; seen[key] = 1;
        if (st.fig) { for (var j = 0; j < i; j++) if (d.stages[j].fig === st.fig && (d.stages[j].show || []).join(',') === (st.show || []).join(',')) return; }
        if (visNames({ fig: f, show: st.show }).length < 3) return;   // too few labels to rebuild
        figs.push({ id: d.id + '#' + i, lab: d, fig: f, show: st.show || null, title: st.title && st.title !== d.title ? d.title + ' · ' + st.title : d.title });
      });
    });
    return pickX(figs, n || 2).map(function (f) { return { cid: (f.lab.cards || [])[0] || f.lab.lid + ':x', fmt: 'vis', e: f }; });
  }
  function visNames(f) {   // the labels that appear once on this figure
    var tmp = document.createElement('div'), n = {}, out = [];
    tmp.innerHTML = typeof f.fig === 'function' ? f.fig() : f.fig; figLayers(tmp, f.show);
    each(tmp.querySelectorAll('.lbl text'), function (t) { var x = t.textContent.replace(/\s+/g, ' ').trim(); if (x.length >= 2) n[x] = (n[x] || 0) + 1; });
    for (var k in n) if (n[k] === 1) out.push(k);
    return out;
  }
  function figLayers(box, show) {   // the lab's layers: hide what this stage doesn't show
    if (!show) return;
    each(box.querySelectorAll('[data-layer]'), function (g) { if (show.indexOf(g.getAttribute('data-layer')) < 0) g.parentNode.removeChild(g); });
  }
  function visCard(f) {   // the lab card that mentions most of the diagram's labels
    if (f.cid) return f.cid;
    var cards = f.lab.cards || [], best = cards[0] || f.lab.lid + ':x', bs = -1, tmp = document.createElement('div'), names = [];
    tmp.innerHTML = typeof f.fig === 'function' ? f.fig() : f.fig; figLayers(tmp, f.show);
    each(tmp.querySelectorAll('.lbl text'), function (t) { names.push(t.textContent.trim().toLowerCase()); });
    cards.forEach(function (cid) {
      var p = api().parsed(lidOf(cid)), c = p && p.byId[cid]; if (!c) return;
      var txt = c.html.replace(/<[^>]+>/g, ' ').toLowerCase(), n = 0;
      names.forEach(function (nm) { if (nm.length > 2 && txt.indexOf(nm) >= 0) n++; });
      if (n > bs) { bs = n; best = cid; }
    });
    return (f.cid = best);
  }
  function runVis(n) {
    var specs = visSpecs(n || 2), lids = [];
    specs.forEach(function (sp) { (sp.e.lab.cards || []).forEach(function (c) { lids.push(lidOf(c)); }); });
    loadAll(lids, function () {
      build(specs, function (items) {
        runRound({ kind: 'vis', id: 'mix', tag: 'Visual reconstruction', title: 'Put the labels back', col: '#9d8cff', items: items, again: true,
          intro: 'Diagrams from the labs, with some labels gone. <b>Tap an empty box, then the name that belongs there</b> (or the name first, then the box). The labels still showing are your landmarks.' });
      });
    });
  }
  function invRec(d) { var s = S(); s.inv = s.inv || {}; return s.inv[d.id] || (s.inv[d.id] = { ch: 0, done: 0, t0: Date.now() }); }
  function runInv(id, chi) {
    var d = id ? xBy(INVS, id) : INVS[0]; if (!d) return api().showHome();
    var r = invRec(d); if (chi != null) r.ch = chi; if (r.ch >= d.ch.length) r.ch = 0;
    var k = r.ch, ch = d.ch[k];
    var specs = ch.items.map(function (x) {
      if (x.mech) return { cid: xBy(MECH, x.mech).cid, fmt: 'mech', e: xBy(MECH, x.mech), teach: 1 };
      if (x.rev) return { cid: xBy(REV, x.rev).cid, fmt: 'rev', e: xBy(REV, x.rev), teach: 1 };
      if (x.disc) return { cid: xBy(DISC, x.disc).cid, fmt: 'disc', e: xBy(DISC, x.disc) };
      return { cid: x.cid, fmt: x.fmt || 'mcq', teach: 1 };
    });
    build(specs, function (items) {
      runRound({ kind: 'inv', id: d.id, tag: 'Investigation · chapter ' + (k + 1) + ' of ' + d.ch.length, title: ch.t, col: '#ffd36b', items: items,
        intro: '<span class="invcase"><b>' + esc(d.title) + '.</b> ' + (k ? '<span class="soft">So far: ' + esc(d.ch[k - 1].after) + '</span>' : d.story) + '</span><span class="invch">' + ch.story + '</span>',
        endNote: function (res) {
          var last = k + 1 >= d.ch.length;
          r.ch = k + 1; r.done = Math.max(r.done || 0, k + 1); r.last = Date.now(); if (last) r.solved = Date.now(); save();
          return '<b>' + esc(ch.after) + '</b> ' + (last ? esc(d.end) : 'Next: <b>' + esc(d.ch[k + 1].t) + '</b>. Carry on now, or come back to it any time: the case waits where you left it.');
        },
        next: k + 1 < d.ch.length ? { label: 'Chapter ' + (k + 2) + ': ' + d.ch[k + 1].t, act: 'm-inv', id: d.id } : null });
    });
  }

  function rMech(it, tag, st) {
    var m = it.x, n = m.steps.length, order = shuffle(m.steps.map(function (x, i) { return i; })), c = RN.cur;
    if (order.every(function (v, i) { return v === i; })) order.reverse();
    seenX(m);
    st.innerHTML = panel(tag, esc(m.title), '<p class="lead">' + esc(m.ask) + '</p>' +
      '<ol class="mchain" id="mchain">' + m.steps.map(function (x, i) { return '<li class="mslot' + (i ? '' : ' next') + '" data-i="' + i + '"><span class="mn">' + (i + 1) + '</span><span class="mt"></span></li>'; }).join('') + '</ol>' +
      '<div class="mbank" id="mbank">' + order.map(function (k, j) { return '<button class="mstep" type="button" data-act="m-step" data-k="' + k + '"><kbd>' + (j + 1) + '</kbd><span>' + esc(m.steps[k].t) + '</span></button>'; }).join('') + '</div>' +
      '<div class="mwhy" id="mwhy"></div><div class="fb" id="rfb"></div>' + hintBtn(), 'mechp' + (it.nem ? ' nemp' : ''));
    c.at = 0; c.miss = 0; c.slip = 0;
    c.step = function (b) {
      if (c.done || b.disabled) return;
      var k = +b.getAttribute('data-k');
      if (k === c.at) {
        b.disabled = true; b.classList.add('used');
        var slot = st.querySelector('.mslot[data-i="' + k + '"]'); slot.classList.remove('next'); slot.classList.add('ok'); slot.querySelector('.mt').textContent = m.steps[k].t;
        $('mwhy').innerHTML = '<p><b>Step ' + (k + 1) + '.</b> ' + esc(m.steps[k].why) + '</p>';
        api().sfx.tick(); c.at++; c.slip = 0;
        var nx = st.querySelector('.mslot[data-i="' + c.at + '"]'); if (nx) nx.classList.add('next');
        if (c.at >= n) { c.done = true; var ok = c.miss <= 1; settle(it, ok, slot, esc(m.end || ''), ok ? (c.miss ? 'Built, with one slip.' : 'Built it, clean!') : 'Built it, with ' + c.miss + ' slips.'); }
      } else {
        c.miss++; c.slip++; api().sfx.wrong(); api().shake(b);
        $('mwhy').innerHTML = '<p class="no"><b>Not yet:</b> “' + esc(m.steps[k].t) + '” happens later. ' + (c.at ? 'What comes straight after step ' + c.at + '?' : 'What starts it all?') + '</p>';
        if (c.slip >= 2) { var h = st.querySelector('.mstep[data-k="' + c.at + '"]'); if (h) h.classList.add('hint'); if (!c.hinted) { c.hinted = true; RN.hints++; } }
      }
    };
    c.digit = function (i) { var b = st.querySelectorAll('#mbank .mstep')[i]; if (b) c.step(b); };
  }
  function rRev(it, tag, st) {
    var r = it.x, order = shuffle(r.o.map(function (x, i) { return i; })), pick = {}, c = RN.cur, need = r.o.filter(function (x) { return x.ok; }).length;
    seenX(r);
    st.innerHTML = panel(tag, esc(r.dx), '<p class="lead">' + esc(r.ask) + ' <span class="soft">Pick all that fit, then check.</span></p>' +
      '<div class="opts big multi" id="ropts">' + order.map(function (k, j) { return '<button class="opt" type="button" data-act="m-rpick" data-k="' + k + '"><kbd>' + (j + 1) + '</kbd><span>' + esc(r.o[k].t) + '</span></button>'; }).join('') + '</div>' +
      '<div class="row" id="rcrow"><button class="btn" type="button" data-act="m-rcheck">Check <kbd>Enter</kbd></button></div><div class="rwhy" id="rwhy"></div><div class="fb" id="rfb"></div>' + hintBtn(), 'revp' + (it.nem ? ' nemp' : ''));
    c.pick = function (b) { if (c.done) return; var k = b.getAttribute('data-k'); pick[k] = !pick[k]; b.classList.toggle('on', pick[k]); api().sfx.tick(); };
    c.digit = function (i) { var b = st.querySelectorAll('#ropts .opt')[i]; if (b) c.pick(b); };
    c.check = function () {
      if (c.done) return; c.done = true; c.enter = null;
      var right = 0, wrong = 0, missed = 0;
      each(st.querySelectorAll('#ropts .opt'), function (b) {
        var k = +b.getAttribute('data-k'), o = r.o[k], on = !!pick[k]; b.disabled = true;
        if (o.ok && on) { right++; b.classList.add('ok'); } else if (o.ok) { missed++; b.classList.add('ok', 'missed'); } else if (on) { wrong++; b.classList.add('no'); } else b.classList.add('dim');
      });
      $('rwhy').innerHTML = '<ul class="rlist">' + order.map(function (k) { var o = r.o[k]; return '<li class="' + (o.ok ? 'y' : 'n') + (pick[k] ? ' p' : '') + '"><b>' + (o.ok ? '✓' : '✗') + ' ' + esc(o.t) + '.</b> ' + esc(o.why || '') + '</li>'; }).join('') + '</ul>';
      var row = $('rcrow'); if (row) row.remove();
      var ok = !wrong && missed <= (need >= 4 ? 1 : 0);
      settle(it, ok, st.querySelector('#ropts'), '', !wrong && !missed ? 'All of them, and nothing extra.' : right + ' of ' + need + ' found' + (wrong ? ', and ' + plural(wrong, 'pick') + ' that ' + (wrong === 1 ? 'doesn’t' : 'don’t') + ' fit' : '') + '.');
    };
    c.enter = c.check;
  }
  function rDisc(it, tag, st) {
    var d = it.x, c = RN.cur, ran = {}, nRan = 0, fo = shuffle(d.q.o.map(function (x, i) { return i; }));
    seenX(d);
    c.ph = 'guess';
    var draw = function () {
      var h = '<p class="lead dprob">' + esc(d.problem) + '</p>';
      if (c.ph === 'guess') h += '<div class="dq"><b>Your hunch?</b> <span class="soft">Just a guess: it isn’t graded. You’ll test it next.</span></div>' + opts(d.guess, d.guess.map(function (x, i) { return i; }));
      else {
        h += '<p class="dhunch">Your hunch: <b>' + esc(d.guess[c.g]) + '</b></p><div class="dlab"><span class="mono soft">The experiments · run all ' + d.tests.length + ', in any order</span>' +
          d.tests.map(function (t, i) { return '<button class="dtest' + (ran[i] ? ' ran' : '') + '" type="button" data-act="m-dtest" data-i="' + i + '"' + (ran[i] || c.ph !== 'test' ? ' disabled' : '') + '><kbd>' + (i + 1) + '</kbd><span class="dt">' + esc(t.t) + '</span>' + (ran[i] ? '<span class="dr">' + esc(t.r) + '</span>' : '<span class="dgo mono">Run it</span>') + '</button>'; }).join('') + '</div>';
      }
      if (c.ph === 'final' || c.ph === 'done') h += '<div class="dq"><b>' + esc(d.q.q) + '</b></div>' + opts(d.q.o, fo);
      st.innerHTML = panel(tag, esc(d.title), h + '<div class="fb" id="rfb"></div>', 'discp');
    };
    c.digit = function (i) {
      if (c.ph === 'guess') { if (i >= d.guess.length) return; c.g = i; c.ph = 'test'; api().sfx.tick(); draw(); }
      else if (c.ph === 'test') { if (i >= d.tests.length || ran[i]) return; ran[i] = 1; nRan++; api().sfx.tick(); if (nRan >= d.tests.length) c.ph = 'final'; draw(); }
      else if (c.ph === 'final') {
        if (i >= fo.length) return; c.ph = 'done'; c.done = true;
        var btns = st.querySelectorAll('.opts .opt'), last = btns.length - fo.length, ok = fo[i] === d.q.a;
        for (var j = 0; j < fo.length; j++) { var b = btns[last + j]; b.disabled = true; if (fo[j] === d.q.a) b.classList.add('ok'); }
        if (!ok) btns[last + i].classList.add('no');
        settle(it, ok, btns[last + i], '<span class="dreveal">' + esc(d.why) + '</span>' + (d.g && d.g[c.g] ? ' <em>' + esc(d.g[c.g]) + '</em>' : ''), ok ? 'Discovered.' : 'Not quite: the experiments point the other way.');
        var hb = document.createElement('div'); hb.className = 'rhint'; hb.innerHTML = '<button class="btn ghost sm" type="button" data-act="m-hint">Read the card</button>'; st.querySelector('.panel').appendChild(hb);
      }
    };
    c.test = function (b) { c.digit(+b.getAttribute('data-i')); };
    draw();
  }
  function rVis(it, tag, st) {
    var v = it.x, svg = typeof v.fig === 'function' ? v.fig() : v.fig, c = RN.cur;
    seenX(v);
    st.innerHTML = panel(tag, esc(v.title), '<p class="lead" id="vlead">Some labels are gone. Tap an empty box, then its name.</p><div class="labfig vfig" id="vfig">' + svg + '</div><div class="vbank" id="vbank"></div><div class="fb" id="rfb"></div>', 'visp');
    var fig = $('vfig'), byT = {}, lbls = [];
    figLayers(fig, v.show);
    each(fig.querySelectorAll('.lbl'), function (g) { var t = g.querySelector('text'); if (!t) return; var s = t.textContent.replace(/\s+/g, ' ').trim(); if (s.length < 2) return; lbls.push({ g: g, t: t, s: s }); byT[s] = (byT[s] || 0) + 1; });
    var uniq = lbls.filter(function (x) { return byT[x.s] === 1; });
    var gaps = shuffle(uniq.slice()).slice(0, Math.min(7, Math.max(3, Math.round(uniq.length * 0.45))));
    if (gaps.length < 2) { RN.o.items.splice(RN.i, 1); RN.i--; return rnext(); }   // (visSpecs keeps these out)
    $('vlead').textContent = plural(gaps.length, 'label') + ' are gone. Tap an empty box, then its name (or the name first).';
    gaps.forEach(function (x, i) {
      var bb = x.t.getBBox(), r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      r.setAttribute('x', bb.x - 4); r.setAttribute('y', bb.y - 2); r.setAttribute('width', bb.width + 8); r.setAttribute('height', bb.height + 4); r.setAttribute('rx', 5); r.setAttribute('class', 'vbox');
      x.g.insertBefore(r, x.t); x.g.classList.add('vgap'); x.g.setAttribute('data-act', 'm-vgap'); x.g.setAttribute('data-i', i);
    });
    $('vbank').innerHTML = shuffle(gaps.map(function (x, i) { return i; })).map(function (i, j) { return '<button class="vchip" type="button" data-act="m-vchip" data-i="' + i + '"><kbd>' + (j + 1) + '</kbd>' + esc(gaps[i].s) + '</button>'; }).join('');
    c.miss = 0; c.left = gaps.length; c.sel = null; c.selChip = null; c.tries = {};
    var match = function (gi, ci, chip) {
      var g = gaps[gi];
      if (gi === ci) {
        g.g.classList.remove('vsel'); g.g.classList.add('vok'); g.g.removeAttribute('data-act'); chip.disabled = true; chip.classList.add('used'); api().sfx.tick(); c.left--;
        c.sel = null; c.selChip = null;
        if (!c.left) { c.done = true; settle(it, c.miss <= 1, chip, '', c.miss ? (c.miss <= 1 ? 'Rebuilt, with one slip.' : 'Rebuilt, with ' + c.miss + ' slips.') : 'Rebuilt, every label right!'); }
      } else {
        c.miss++; c.tries[gi] = (c.tries[gi] || 0) + 1; api().sfx.wrong(); api().shake(chip); g.g.classList.add('vno'); setTimeout(function () { g.g.classList.remove('vno'); }, 600);
        chip.classList.remove('on'); c.selChip = null;
        if (c.tries[gi] >= 2) { var h = $('vbank').querySelector('.vchip[data-i="' + gi + '"]'); if (h) h.classList.add('hint'); if (!c.hinted) { c.hinted = true; RN.hints++; } }
      }
    };
    c.gap = function (g) {
      if (c.done) return; var gi = +g.getAttribute('data-i');
      each(fig.querySelectorAll('.vsel'), function (x) { x.classList.remove('vsel'); }); g.classList.add('vsel'); c.sel = gi;
      if (c.selChip != null) { var ch = $('vbank').querySelector('.vchip[data-i="' + c.selChip + '"]'); match(gi, c.selChip, ch); }
    };
    c.chip = function (b) {
      if (c.done || b.disabled) return; var ci = +b.getAttribute('data-i');
      if (c.sel != null) return match(c.sel, ci, b);
      each($('vbank').querySelectorAll('.vchip.on'), function (x) { x.classList.remove('on'); }); b.classList.add('on'); c.selChip = ci;
    };
    c.digit = function (i) { var b = $('vbank').querySelectorAll('.vchip')[i]; if (b) c.chip(b); };
  }

  /* ---------- detective cases ---------- */
  function runCase(id) {
    var d = CBY[id]; if (!d) return api().showHome();
    api().stop(); stop();
    var n = d.clues.length + 1 + d.after.length;
    CS = { d: d, ph: 'intro', ci: -1, qi: -1, struck: {}, sel: {}, ok: 0, bad: 0, hints: 0, combo: 0, best: 0, score: 0, t0: Date.now(), miss: [], step: 0, n: n };
    var all = [d.name.c].concat(d.clues.map(function (c) { return c.c; }), d.after.map(function (q) { return q.c; }));
    loadAll(all.map(lidOf), function () {});
    $('app').innerHTML = hudHtml('Detective · case file', d.title, n, '#ffd36b') +
      '<main class="cstage"><section class="cfile" id="cfile"></section><aside class="cside" id="cside"></aside></main>';
    tickClock(CS);
    api().setKeys(caseKeys);
    window.scrollTo(0, 0);
    cFile(); cIntro();
  }
  function cFile(stamp) {
    var d = CS.d, f = $('cfile');
    f.innerHTML = '<div class="eyebrow mono">Case file</div><h2>' + esc(d.title) + '</h2><p class="story">' + d.story + '</p>' +
      '<div class="evid">' + d.clues.slice(0, CS.ci + 1).map(function (c, i) {
        return '<div class="clue' + (i === CS.ci && CS.ph === 'clue' && CS.cdone !== i ? ' new' : '') + '"><span class="ck mono">' + esc(c.k) + '</span><p>' + c.t + '</p>' +
          (CS.ph !== 'clue' || i < CS.ci || CS.cdone === i ? (c.out.length ? '<small class="soft">Ruled out: ' + c.out.map(function (o) { return esc(sus(o).t); }).join(', ') + '</small>' : '<small class="soft">Points straight at the answer.</small>') : '') + '</div>';
      }).join('') + '</div>' + (stamp ? '<div class="stamp">Case closed</div>' : '');
  }
  function sus(id) { for (var i = 0; i < CS.d.dd.length; i++) if (CS.d.dd[i].id === id) return CS.d.dd[i]; return { t: id }; }
  function board(clickable) {
    return '<div class="board"><span class="mono soft">Suspects</span>' + CS.d.dd.map(function (x, i) {
      var cls = CS.struck[x.id] ? ' out' : CS.sel[x.id] ? ' sel' : '';
      return '<button class="susp' + cls + '" type="button" data-act="m-susp" data-id="' + x.id + '"' + (CS.struck[x.id] || !clickable ? ' disabled' : '') + '><kbd>' + (i + 1) + '</kbd>' + esc(x.t) + '</button>';
    }).join('') + '</div>';
  }
  function cIntro() {
    $('cside').innerHTML = board(false) + '<div class="act"><p class="lead">Read the case file. There are ' + CS.d.dd.length + ' suspects. Each clue rules some of them out: you spot which.</p>' +
      '<p class="soft">Stuck? Every step has <b>Show me the card</b>. Peeking costs a few points, nothing more.</p>' +
      '<button class="btn big" type="button" data-act="m-cnext">First clue <kbd>Enter</kbd></button></div>';
    CS.enter = cNext;
  }
  function cNext() {
    var d = CS.d; CS.enter = null; CS.digit = null;
    if (CS.ph === 'intro' || CS.ph === 'clue') {
      if (CS.ci + 1 < d.clues.length) { CS.ci++; CS.ph = 'clue'; CS.sel = {}; dots(CS.step, CS.n); return cClue(); }
      CS.ph = 'name'; dots(CS.step, CS.n); return cQ(d.name, 'Name it', true);
    }
    if (CS.ph === 'name' || CS.ph === 'after') {
      if (CS.qi + 1 < d.after.length) { CS.qi++; CS.ph = 'after'; dots(CS.step, CS.n); return cQ(d.after[CS.qi], 'Why, and what next · ' + (CS.qi + 1) + ' of ' + d.after.length, false); }
      return cEnd();
    }
  }
  function cClue() {
    var c = CS.d.clues[CS.ci];
    cFile();
    var live = CS.d.dd.filter(function (x) { return !CS.struck[x.id]; });
    if (!c.out.length) {
      $('cside').innerHTML = board(false) + '<div class="act"><span class="mono">' + esc(c.k) + '</span><p class="lead">This clue doesn’t clear anyone: it points at the answer. Read it, then name it.</p>' +
        '<button class="btn big" type="button" data-act="m-cnext">Name it <kbd>Enter</kbd></button></div>';
      CS.step++; CS.enter = cNext; return;
    }
    $('cside').innerHTML = board(true) + '<div class="act"><span class="mono">Clue ' + (CS.ci + 1) + ' · ' + esc(c.k) + '</span><p class="lead">Which suspects does this clue rule out? Tap them, then check.</p>' +
      '<div class="row"><button class="btn" type="button" data-act="m-check">Check <kbd>Enter</kbd></button><button class="btn ghost sm" type="button" data-act="m-chint" data-cid="' + esc(c.c) + '">Show me the card</button></div><div id="cfb"></div></div>';
    CS.enter = cCheck;
    CS.digit = function (i) { var x = live.indexOf(CS.d.dd[i]) >= 0 ? CS.d.dd[i] : null; if (x) toggleSusp(x.id); };
  }
  function toggleSusp(id) {
    if (CS.ph !== 'clue' || CS.checked || CS.struck[id]) return;
    CS.sel[id] = !CS.sel[id];
    var b = document.querySelector('.susp[data-id="' + id + '"]'); if (b) b.classList.toggle('sel', !!CS.sel[id]);
    api().sfx.tick();
  }
  function cCheck() {
    var c = CS.d.clues[CS.ci], A = api(), rows = [], exact = true, fb = $('cfb');
    CS.d.dd.forEach(function (x) {
      if (CS.struck[x.id]) return;
      var should = c.out.indexOf(x.id) >= 0, did = !!CS.sel[x.id];
      if (should && did) rows.push('<li class="ok"><b>' + esc(x.t) + '</b> ruled out. ' + esc((c.why || {})[x.id] || '') + '</li>');
      else if (should) { exact = false; rows.push('<li class="no"><b>' + esc(x.t) + '</b>: this clue rules it out too. ' + esc((c.why || {})[x.id] || '') + '</li>'); }
      else if (did) { exact = false; rows.push('<li class="no"><b>' + esc(x.t) + '</b>: not by this clue. ' + (x.id === CS.d.answer ? 'It still fits.' : 'Nothing here rules it out yet.') + '</li>'); }
    });
    c.out.forEach(function (o) { CS.struck[o] = 1; });
    CS.cdone = CS.ci;
    if (exact) CS.ok++; else { CS.bad++; CS.miss.push(c.c); }
    ev(lidOf(c.c), c.c, 'case', exact, { hint: CS.hinted });   // right after a peek: practice, not proof (and never a nemesis)
    caseBump(exact, $('cside').querySelector('.btn'));
    CS.hinted = false; CS.step++;
    $('cside').innerHTML = board(false) + '<div class="act"><span class="mono">Clue ' + (CS.ci + 1) + ' · ' + esc(c.k) + '</span><ul class="verdict">' + rows.join('') + '</ul>' +
      '<button class="btn big" type="button" data-act="m-cnext">' + (CS.ci + 1 < CS.d.clues.length ? 'Next clue' : 'Name it') + ' <kbd>Enter</kbd></button></div>';
    cFile();
    CS.enter = cNext; CS.digit = null;
    if (!exact) A.sfx.wrong(); else A.sfx.right(CS.combo);
  }
  function caseBump(ok, el) {
    if (ok) { CS.combo++; if (CS.combo > CS.best) CS.best = CS.combo; var pts = (CS.hinted ? 8 : 15) * mult(CS.combo); CS.score += pts; if (el) api().pop('+' + pts, el, 'plus'); }
    else CS.combo = 0;
    var cx = $('rcx'), sc = $('rscore'); if (cx) cx.textContent = CS.combo; if (sc) sc.textContent = CS.score;
  }
  function cQ(q, tag, isName) {
    var order = q.o.map(function (x, i) { return i; }); shuffle(order);
    $('cside').innerHTML = board(false) + '<div class="act"><span class="mono">' + esc(tag) + '</span><p class="lead q">' + esc(q.q) + '</p>' +
      '<div class="opts big">' + order.map(function (k, i) { return '<button class="opt" type="button" data-act="m-cans" data-i="' + i + '"><kbd>' + (i + 1) + '</kbd><span>' + esc(q.o[k]) + '</span></button>'; }).join('') + '</div>' +
      '<div id="cfb"></div><div class="rhint"><button class="btn ghost sm" type="button" data-act="m-chint" data-cid="' + esc(q.c) + '">Show me the card</button></div></div>';
    CS.digit = function (i) {
      if (CS.answered || i >= order.length) return; CS.answered = true;
      var btns = $('cside').querySelectorAll('.opts .opt'), ok = order[i] === q.a;
      each(btns, function (b, j) { b.disabled = true; if (order[j] === q.a) b.classList.add('ok'); });
      if (!ok) btns[i].classList.add('no');
      if (ok) CS.ok++; else { CS.bad++; CS.miss.push(q.c); }
      ev(lidOf(q.c), q.c, 'case', ok, { hint: CS.hinted });
      caseBump(ok, btns[i]);
      if (ok) api().sfx.right(CS.combo); else { api().sfx.wrong(); api().shake(btns[i]); }
      CS.hinted = false; CS.step++;
      if (isName && ok) { CS.d.dd.forEach(function (x) { if (x.id !== CS.d.answer) CS.struck[x.id] = 1; }); api().banner('GOT IT', 'combo'); }
      $('cfb').innerHTML = '<div class="done ' + (ok ? 'ok' : 'no') + '"><span><b>' + (ok ? 'Right.' : 'Not this one.') + '</b> ' + esc(q.w || '') + '</span>' +
        '<button class="btn" type="button" data-act="m-cnext">' + (CS.qi + 1 < CS.d.after.length ? 'Next' : 'Close the case') + ' <kbd>Enter</kbd></button></div>';
      CS.enter = function () { CS.answered = false; cNext(); };
      CS.digit = null;
    };
    CS.enter = null;
  }
  function cEnd() {
    var d = CS.d, ms = Date.now() - CS.t0, tot = CS.ok + CS.bad, pct = tot ? Math.round(CS.ok / tot * 100) : 100, A = api(), s = S();
    clearInterval(CS.tick); CS.over = true; dots(CS.n, CS.n);
    var r = s.cases[d.id] || (s.cases[d.id] = { best: 0, runs: 0 });
    r.runs++; r.last = Date.now(); r.best = Math.max(r.best, pct); r.solved = 1; save();
    done({ k: 'case', id: d.id, ok: CS.ok, bad: CS.bad, ms: ms, fin: true });
    if (pct >= 90) { A.sfx.win(); A.confetti('#ffd36b'); } else A.sfx.combo();
    cFile(true);
    var seen = {}, miss = CS.miss.filter(function (c) { if (seen[c]) return false; seen[c] = 1; return true; });
    $('cside').innerHTML = '<div class="act"><span class="mono">Case closed · ' + esc(sus(d.answer).t) + '</span><h2>' + (pct >= 90 ? 'Sharp work.' : pct >= 70 ? 'Solved.' : 'Solved, with some bumps.') + '</h2>' +
      '<div class="endstats sm"><div><b>' + pct + '%</b><span>first try</span></div><div><b>' + CS.score + '</b><span>score</span></div><div><b>' + CS.best + '</b><span>best combo</span></div><div><b>' + A.mmss(ms) + '</b><span>time</span></div></div>' +
      '<p class="soft">This case crossed ' + d.subj.map(function (x) { return esc(A.subName(x)); }).join(', ') + '.</p>' +
      (miss.length ? '<div class="missed"><h3>Worth another look</h3><div class="mchips">' + miss.map(function (c) { return '<button class="mchip" type="button" data-act="m-card" data-cid="' + esc(c) + '"><b>' + esc(cardTitle(c)) + '</b><small>' + esc(lecName(lidOf(c))) + ' · read the card</small></button>'; }).join('') + '</div></div>' : '') +
      endExtras('case', d.id) +
      '<div class="endbtns"><button class="btn big" type="button" data-act="m-home">Home <kbd>Enter</kbd></button><button class="btn ghost" type="button" data-act="m-case" data-id="' + d.id + '">Replay</button></div></div>';
    CS.enter = function () { api().showHome(); };
  }
  function caseKeys(e) {
    if (!CS) return false;
    if (e.key === 'Escape') { if (CS.over) api().showHome(); else leaveAsk(); return true; }
    if ((e.key === 'Enter' || e.key === ' ') && CS.enter) { CS.enter(); return true; }
    var d = +e.key; if (d >= 1 && d <= 9 && CS.digit) { CS.digit(d - 1); return true; }
    return false;
  }

  /* ---------- nemeses page ---------- */
  function sigil(colr, hp, beat) {
    var cracks = beat ? 3 : 3 - hp;
    return '<svg class="sigil" viewBox="0 0 80 80" aria-hidden="true"><defs><linearGradient id="sg' + colr.slice(1) + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + colr + '"/><stop offset="1" stop-color="#2a2160"/></linearGradient></defs>' +
      '<path d="M40 5 L70 22 V58 L40 75 L10 58 V22 Z" fill="url(#sg' + colr.slice(1) + ')" stroke="#ffffff55" stroke-width="1.5" opacity="' + (beat ? '.35' : '1') + '"/>' +
      '<path d="M22 30 L35 36 M58 30 L45 36" stroke="#120f28" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="31" cy="44" r="4" fill="#fff"/><circle cx="49" cy="44" r="4" fill="#fff"/><circle cx="31" cy="44" r="1.8" fill="#120f28"/><circle cx="49" cy="44" r="1.8" fill="#120f28"/>' +
      (cracks > 0 ? '<path d="M40 5 L36 22 L44 30" stroke="#120f28" stroke-width="2" fill="none"/>' : '') + (cracks > 1 ? '<path d="M70 40 L56 46 L60 58" stroke="#120f28" stroke-width="2" fill="none"/>' : '') +
      (cracks > 2 ? '<path d="M12 50 L26 54 L22 66" stroke="#120f28" stroke-width="2" fill="none"/>' : '') + '</svg>';
  }
  function showNems() {
    api().stop(); stop();
    var all = nemAll();
    $('app').innerHTML = '<div class="page"><header class="top"><button class="btn ghost" type="button" data-act="m-home">← Home</button>' + api().toggles() + '</header><p class="loading">Gathering your nemeses…</p></div>';
    loadAll(all.map(function (x) { return lidOf(x.cid); }), function () {
      var due = nemDue(), act = all.filter(function (x) { return !x.n.beat; }), beat = all.filter(function (x) { return x.n.beat; });
      act.sort(function (a, b) { return a.n.due - b.n.due; });
      function card(x) {
        var lid = lidOf(x.cid), c = colOf(lid), n = x.n, now = Date.now();
        return '<div class="nemcard' + (n.beat ? ' beat' : '') + (!n.beat && n.due <= now ? ' due' : '') + '" style="--c:' + c + '">' + sigil(c, n.hp, n.beat) +
          '<div class="tx"><span class="mono">' + esc(api().subName(subOf(lid))) + ' · ' + esc(lecName(lid)) + '</span><b>' + esc(cardTitle(x.cid)) + '</b>' +
          '<span class="pips">' + [0, 1, 2].map(function (k) { return '<i class="' + (!n.beat && k < n.hp ? 'on' : '') + '"></i>'; }).join('') + '</span>' +
          '<small>' + (n.beat ? 'Defeated · checks back ' + when(n.due) : n.due <= now ? 'Back now' : 'Returns ' + when(n.due)) + ' · born ' + ago(n.t0) + '</small>' +
          '<button class="btn ghost sm" type="button" data-act="m-card" data-cid="' + esc(x.cid) + '">Read the card</button></div></div>';
      }
      $('app').innerHTML = '<div class="page nems"><header class="top"><button class="btn ghost" type="button" data-act="m-home">← Home</button>' + api().toggles() + '</header>' +
        '<section class="hero sm"><h1>Nemeses <span>your weak spots, made beatable</span></h1>' +
        '<p>Every miss becomes a nemesis. It comes back later, in a new form each time (a recall, then a question, then an error hunt), and it needs three wins on different days to fall. A defeated one may check back weeks later. A miss never costs you anything: it just comes back.' + (S().orbs && S().orbs.n ? ' Orbs beaten in your runs: <b>' + S().orbs.n + '</b>.' : ' Sometimes one takes the form of an orb in the middle of a run and swallows your cards.') + '</p>' +
        (due.length ? '<button class="btn big" type="button" data-act="m-nem">Duel the ' + (Math.min(3, due.length) === 1 ? 'one' : Math.min(3, due.length)) + ' that ' + (Math.min(3, due.length) === 1 ? 'is' : 'are') + ' back <kbd>Enter</kbd></button>' : '<p class="note">' + (act.length ? 'None are back yet. The next one returns ' + when(act[0].n.due) + '.' : 'No nemeses. Miss something in a run, a lab, a case or a hunt, and one is born.') + '</p>') + '</section>' +
        (act.length ? '<section class="subj"><h2><i></i>Hunting you</h2><div class="nemgrid">' + act.map(card).join('') + '</div></section>' : '') +
        (beat.length ? '<section class="subj"><h2><i></i>Defeated</h2><div class="nemgrid">' + beat.map(card).join('') + '</div></section>' : '') + '</div>';
      api().setKeys(function (e) { if (e.key === 'Enter' && due.length) { runNem(); return true; } if (e.key === 'Escape') { api().showHome(); return true; } return false; });
    });
  }

  /* ---------- the mastery map ---------- */
  var ORDER = ['anat', 'histo', 'physio', 'micro', 'pharma', 'patho'], MAPSEL = null;
  function showMap() {
    api().stop(); stop();
    $('app').innerHTML = '<div class="page"><header class="top"><button class="btn ghost" type="button" data-act="m-home">← Home</button>' + api().toggles() + '</header><p class="loading">Growing the map…</p></div>';
    MV = null; MAPK = { kind: 'pilot' };
    loadAll(PILOT, function () { drawMap(); });
  }
  /* One drawing for two places: the stomach map (six subjects as hubs) and every lecture's own knowledge tree
     (its sections as numbered hubs, under its page). Gold lines join cards that belong together: the hand-made
     stomach links, and cards anywhere that share a rare key word (term-links.js, made by tools/term_links.py). */
  var MAPK = { kind: 'pilot' }, TREEGO = null;
  var SECCOL = ['#ff7ac8', '#9d8cff', '#5fe1ff', '#ffd36b', '#6ee7a8', '#ff9a7a', '#c38cff'];
  var SUBSHORT = { anat: 'Anat', histo: 'Histo', physio: 'Physio', micro: 'Micro', pharma: 'Pharma', patho: 'Patho', bio: 'Bio', commu: 'Commu', para: 'Para' };
  function pairKey(a, b) { return a < b ? a + '|' + b : b + '|' + a; }
  function allLinks() {
    var t = window.LXTERMS || [];
    if (allLinks.v && allLinks.n === LINKS.length + t.length) return allLinks.v;
    var seen = {}, out = [];
    LINKS.forEach(function (l) { var k = pairKey(l[0], l[1]); if (!seen[k]) { seen[k] = 1; out.push({ a: l[0], b: l[1], t: l[2], s: 99 }); } });
    t.forEach(function (l) { var k = pairKey(l[0], l[1]); if (!seen[k]) { seen[k] = 1; out.push({ a: l[0], b: l[1], t: 'Both mention ' + l[2], s: l[3] }); } });
    allLinks.v = out; allLinks.n = LINKS.length + t.length; return out;
  }
  function linksOf(cid) { return allLinks().filter(function (l) { return l.a === cid || l.b === cid; }).sort(function (x, y) { return y.s - x.s; }); }
  function linkOn(l) { return level(l.a) >= 2 && level(l.b) >= 2; }
  function wrapWords(t, max, lines) {
    var out = [''];
    String(t).split(' ').forEach(function (w) { var i = out.length - 1; if (!out[i] || (out[i] + ' ' + w).length <= max) out[i] = (out[i] + ' ' + w).trim(); else out.push(w); });
    if (out.length > lines) { out = out.slice(0, lines); out[lines - 1] = out[lines - 1].replace(/[\s,:(–-]+$/, '') + '…'; }
    return out;
  }
  function hubLabel(t) {
    return '<text class="hlab" y="34" text-anchor="middle">' + wrapWords(t, 17, 2).map(function (l, i) { return '<tspan x="0" dy="' + (i ? '1.15em' : '0') + '">' + esc(l) + '</tspan>'; }).join('') + '</text>';
  }
  function mapModel() {
    var A = api();
    if (MAPK.kind === 'lec') {
      var lec = A.parsed(MAPK.lid); if (!lec || !lec.secs) return null;
      var n = lec.secs.length, sector = 360 / n;
      return { kind: 'lec', lid: MAPK.lid, center: wrapWords(lecName(MAPK.lid), 12, 3), span: Math.min(150, sector - 12),
        hubs: lec.secs.map(function (x, i) { return { key: String(i), num: i + 1, label: x.t, col: SECCOL[i % SECCOL.length], ang: -90 + i * sector, cards: x.cards.map(function (id) { return lec.byId[id]; }) }; }) };
    }
    return { kind: 'pilot', center: ['The', 'stomach'], span: 51,
      hubs: PILOT.map(function (lid) { var lec = A.parsed(lid), sid = subOf(lid); return lec ? { key: sid, lid: lid, label: SUBSHORT[sid] || sid, col: A.col(sid), ang: -90 + ORDER.indexOf(sid) * 60, cards: lec.cards } : null; }).filter(Boolean) };
  }
  function mapSvg(M) {
    var cx = 500, cy = 500, pos = {}, hubOf = {}, html = '', branches = '', hubs = '', counts = [0, 0, 0, 0, 0, 0], tot = 0, lec = M.kind === 'lec', ext = 200;
    M.hubs.forEach(function (h) {
      var ang = h.ang * Math.PI / 180, hx = cx + Math.cos(ang) * 132, hy = cy + Math.sin(ang) * 132, c = h.col, n = h.cards.length, span = M.span;
      var rings = lec ? Math.max(1, Math.min(4, Math.ceil(n / (Math.floor(span / 6) + 1)))) : n > 24 ? 4 : n > 14 ? 3 : n > 7 ? 2 : 1, per = Math.ceil(n / rings);   // stomach map: 9° left between two subjects
      h.x = hx; h.y = hy;
      hubs += '<g class="hub" data-act="m-hub" data-k="' + h.key + '" style="--c:' + c + '"><title>' + esc(lec ? h.label : lecName(h.lid)) + ' · tap to study it</title><line x1="' + cx + '" y1="' + cy + '" x2="' + hx.toFixed(1) + '" y2="' + hy.toFixed(1) + '"/>' +
        '<g transform="translate(' + hx.toFixed(1) + ' ' + hy.toFixed(1) + ')"><g class="hk">' +
        (lec ? '<circle r="22"/><text y="6" text-anchor="middle" class="hnum">' + h.num + '</text>' + hubLabel(h.label) : '<circle r="27"/><text y="4" text-anchor="middle">' + esc(h.label) + '</text>') + '</g></g></g>';
      h.cards.forEach(function (card, k) {
        var ring = k % rings, slot = Math.floor(k / rings), step = per > 1 ? span / (per - 1) : 0;
        var a = (h.ang - span / 2 + (per > 1 ? slot * step : span / 2) + (ring % 2 ? step / 2 : 0)) * Math.PI / 180;
        var r = 212 + ring * 64, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, lv = level(card.id), nm = S().nem[card.id];
        pos[card.id] = [x, y]; hubOf[card.id] = h.key; counts[lv]++; tot++; ext = Math.max(ext, r);
        branches += '<line class="br" data-cid="' + esc(card.id) + '" data-k="' + h.key + '" style="--c:' + c + '" x1="' + hx.toFixed(1) + '" y1="' + hy.toFixed(1) + '" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '"/>';
        html += '<g class="leaf lv' + lv + (nm && !nm.beat ? ' nm' : '') + '" data-act="m-leaf" data-cid="' + esc(card.id) + '" data-k="' + h.key + '" style="--c:' + c + '" transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')">' +
          '<title>' + esc(card.title) + ' · ' + LV[lv] + '</title><g class="lf"><circle class="halo" r="15"/><circle class="dot" r="8.5"/>' + (lv >= 5 ? '<circle class="gold" r="12"/>' : '') + leafLabel(card.title) + '</g></g>';
      });
    });
    var found = 0, nl = 0, links = '';
    allLinks().forEach(function (l) {
      var a = pos[l.a], b = pos[l.b]; if (!a || !b) return;
      var la = level(l.a), lb = level(l.b), on = la >= 2 && lb >= 2, near = la >= 1 && lb >= 1;
      nl++; if (on) found++;
      var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, qx = mx + (cx - mx) * 0.55, qy = my + (cy - my) * 0.55;   // an unfound link stays hidden until you tap one of its cards
      links += '<path class="lnk' + (on ? ' on' : '') + (!on && !near ? ' hid' : '') + '" data-a="' + esc(l.a) + '" data-b="' + esc(l.b) + '" d="M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + ' Q' + qx.toFixed(1) + ' ' + qy.toFixed(1) + ' ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1) + '"><title>' + esc(l.t) + (on ? '' : ' (understand both cards to light it up)') + '</title></path>';
    });
    var core = '<g transform="translate(' + cx + ' ' + cy + ')"><g class="hk"><circle r="' + (lec ? 58 : 52) + '" fill="url(#mcore)" opacity=".55"/><circle r="' + (lec ? 46 : 40) + '" class="core"/>' +
      M.center.map(function (l, i, arr) { return '<text y="' + ((i - (arr.length - 1) / 2) * (lec ? 13.5 : 18) + 5).toFixed(1) + '" text-anchor="middle" class="coret' + (lec ? ' sm' : '') + '">' + esc(l) + '</text>'; }).join('') + '</g></g>';
    var half = lec ? ext + 58 : 440;   // a lecture's tree is framed to its own size
    MBASE = { x: cx - half, y: cy - half, w: half * 2, h: half * 2 };
    return { svg: '<circle cx="' + cx + '" cy="' + cy + '" r="' + (lec ? ext + 30 : 420) + '" class="ringbg"/><circle cx="' + cx + '" cy="' + cy + '" r="182" class="ringbg"/>' + branches + hubs + links + core + html,
      counts: counts, tot: tot, found: found, links: nl, pos: pos, hubOf: hubOf };
  }
  function mapBody(M, R) {
    return '<div class="mapwrap"><div class="mapbox"><svg class="map" id="msvg" viewBox="' + MBASE.x + ' ' + MBASE.y + ' ' + MBASE.w + ' ' + MBASE.h + '" role="img" aria-label="' + esc(M.kind === 'lec' ? 'Knowledge tree of ' + lecName(M.lid) : 'Mastery map of the stomach lectures') + '">' +
      '<defs><radialGradient id="mcore"><stop offset="0" stop-color="#ffd36b"/><stop offset="1" stop-color="#ff7ac8" stop-opacity=".2"/></radialGradient></defs>' + R.svg + '</svg>' +
      '<div class="mapctl"><button class="btn ghost sm" type="button" data-act="m-zoom" data-z="in" title="Zoom in (+)">+</button><button class="btn ghost sm" type="button" data-act="m-zoom" data-z="out" title="Zoom out (−)">−</button><button class="btn ghost sm" type="button" data-act="m-zoom" data-z="fit" title="Whole map (0)">Fit</button></div>' +
      '<p class="maphint mono">Scroll to zoom · drag to move · pinch with two fingers</p></div>' +
      '<aside class="mside" id="mside"></aside></div>';
  }
  function mapAfter(M, R) {
    MAPINFO = { kind: M.kind, lid: M.lid, hubs: M.hubs, counts: R.counts, tot: R.tot, found: R.found, links: R.links, pos: R.pos, hubOf: R.hubOf };
    var go = TREEGO; TREEGO = null;
    if (go && R.pos[go]) { MAPSEL = go; MV = { w: MBASE.w / 2.2, h: MBASE.h / 2.2, x: R.pos[go][0] - MBASE.w / 4.4, y: R.pos[go][1] - MBASE.h / 4.4 }; }
    if (MAPSEL && !/^hub:/.test(MAPSEL) && !R.pos[MAPSEL]) MAPSEL = null;
    mSide();
    mapZoom($('msvg'));
    mapFocus();
    if (go && R.pos[go]) { var box = $('msvg').closest('.ktree') || $('msvg'); setTimeout(function () { box.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' }); }, 30); }
  }
  function drawMap() {
    MAPK = { kind: 'pilot' };
    var A = api(), M = mapModel(), R = mapSvg(M);
    $('app').innerHTML = '<div class="page mappage"><header class="top"><button class="btn ghost" type="button" data-act="m-home">← Home</button>' + A.toggles() + '</header>' +
      '<section class="hero sm"><h1>Mastery map <span>the stomach, in every subject</span></h1><p>Every card of the six stomach lectures is a leaf. Mastery comes from what you show, not from XP: recall it, use it, show it three ways, then keep it for a week. Gold lines join cards that belong together, lit once you understand both. Tap a subject to study it. Every lecture has its own tree too, under its page.</p></section>' +
      mapBody(M, R) + '</div>';
    mapAfter(M, R);
    A.setKeys(function (e) { if (treeKey(e)) return true; if (e.key === 'Escape') { api().showHome(); return true; } return false; });
  }
  function tree(lid, host) {   // a lecture's own knowledge tree, under its page
    if (!host) return;
    if (!(MAPK.kind === 'lec' && MAPK.lid === lid)) { MV = null; MAPSEL = null; }
    MAPK = { kind: 'lec', lid: lid };
    var M = mapModel(); if (!M) { host.innerHTML = ''; return; }
    var R = mapSvg(M);
    host.innerHTML = '<div class="kthead"><span class="mono eyebrow">Knowledge tree</span><h2>' + esc(lecName(lid)) + ', card by card</h2>' +
      '<p class="soft">Each leaf is a card, grouped by the lecture’s ' + plural(M.hubs.length, 'section') + '. It fills in as you show you know a card. Tap a card to read or practise it and see what it connects to; tap a numbered section to study just that part.</p></div>' + mapBody(M, R);
    mapAfter(M, R);
  }
  function treeKey(e) {
    if (!$('msvg')) return false;
    if (e.key === 'Escape' && MAPSEL) { MAPSEL = null; mapFocus(); mSide(); return true; }
    if (e.key === '+' || e.key === '=') { zoomBy(1.5); return true; }
    if (e.key === '-' || e.key === '_') { zoomBy(1 / 1.5); return true; }
    if (e.key === '0') { MV = null; mapView($('msvg')); return true; }
    return false;
  }
  function hubBy(k) { return MAPINFO ? MAPINFO.hubs.filter(function (h) { return h.key === k; })[0] : null; }
  function studyHub(k) {
    var h = hubBy(k); if (!h) return;
    if (MAPINFO.kind === 'lec') { var ids = h.cards.map(function (c) { return c.id; }); api().begin(MAPINFO.lid, { ids: ids, n: ids.length, part: h.label }); }
    else api().begin(h.lid);
  }
  var MAPINFO = null;

  /* ---------- zooming the map: mouse wheel, drag, two-finger pinch, + / − / 0 ---------- */
  var MBASE = { x: 60, y: 60, w: 880, h: 880 }, MV = null, MMOVED = false;
  function leafLabel(t) {   // two short lines under the leaf, shown once you zoom in
    var words = String(t).split(' '), l1 = '', l2 = '';
    words.forEach(function (w) { if (!l2 && (l1 + ' ' + w).trim().length <= 16) l1 = (l1 + ' ' + w).trim(); else l2 = (l2 + ' ' + w).trim(); });
    if (l2.length > 17) l2 = l2.slice(0, 16).replace(/[\s,:(–-]+$/, '') + '…';
    return '<text class="ll" y="10" text-anchor="middle"><tspan x="0" dy="0">' + esc(l1) + '</tspan>' + (l2 ? '<tspan x="0" dy="1.15em">' + esc(l2) + '</tspan>' : '') + '</text>';
  }
  function clampN(v, a, b) { return Math.max(a, Math.min(b, v)); }
  var DCT = 0;
  /* tap a card: its line to its subject, its gold links and the cards at their other ends light up, the rest dims */
  function mapFocus() {
    var svg = $('msvg'); if (!svg) return;
    each(svg.querySelectorAll('.hl, .hl2, .partner, .sel, .rev, .inhub'), function (x) { x.classList.remove('hl', 'hl2', 'partner', 'sel', 'rev', 'inhub'); });
    svg.classList.toggle('focus', !!MAPSEL);
    var by = function (q, attr, v) { var out = []; each(svg.querySelectorAll(q), function (x) { if (x.getAttribute(attr) === v) out.push(x); }); return out; };
    var hubOf = (MAPINFO && MAPINFO.hubOf) || {};
    if (MAPSEL && /^hub:/.test(MAPSEL)) {   // a section (or a subject): its cards light up
      var k = MAPSEL.slice(4);
      by('.hub', 'data-k', k).forEach(function (x) { x.classList.add('hl'); });
      by('.br', 'data-k', k).forEach(function (x) { x.classList.add('hl2'); });
      by('.leaf', 'data-k', k).forEach(function (x) { x.classList.add('inhub'); });
    } else if (MAPSEL) {
      var cid = MAPSEL;
      by('.leaf', 'data-cid', cid).forEach(function (x) { x.classList.add('sel'); });
      by('.br', 'data-cid', cid).forEach(function (x) { x.classList.add('hl'); });
      by('.hub', 'data-k', hubOf[cid]).forEach(function (x) { x.classList.add('hl'); });
      each(svg.querySelectorAll('.lnk'), function (p) {
        var a = p.getAttribute('data-a'), b = p.getAttribute('data-b'), o = a === cid ? b : b === cid ? a : null;
        if (!o) return;
        p.classList.add('hl'); if (b === cid) p.classList.add('rev');   // the glow flows away from the card you tapped
        by('.leaf', 'data-cid', o).forEach(function (x) { x.classList.add('partner'); });
        by('.br', 'data-cid', o).forEach(function (x) { x.classList.add('hl2'); });
        by('.hub', 'data-k', hubOf[o]).forEach(function (x) { if (!x.classList.contains('hl')) x.classList.add('hl2'); });
      });
      var top = by('.leaf', 'data-cid', cid)[0]; if (top) top.parentNode.appendChild(top);   // drawn last, above the lines
    }
    declutter(svg);
  }
  function mapGo(cid) {   // glide the map to a card, keeping the zoom
    var svg = $('msvg'); if (!svg || !MV || !MAPINFO) return;
    var h = /^hub:/.test(cid) ? hubBy(cid.slice(4)) : null, t = h ? [h.x, h.y] : MAPINFO.pos[cid]; if (!t) return;
    var x0 = MV.x, y0 = MV.y, x1 = +t[0] - MV.w / 2, y1 = +t[1] - MV.h / 2, t0 = Date.now(), dur = calm() ? 0 : 420;
    (function step() {
      var k = dur ? Math.min(1, (Date.now() - t0) / dur) : 1, e = 1 - Math.pow(1 - k, 3);
      MV.x = x0 + (x1 - x0) * e; MV.y = y0 + (y1 - y0) * e; mapView(svg);
      if (k < 1) setTimeout(step, 16);
    })();
  }
  function declutter(svg) {   // a name that would sit on another one waits until there's room (the selected card, then the best known, go first)
    clearTimeout(DCT);
    DCT = setTimeout(function () {
      if (!svg.isConnected) return;
      var zin = svg.classList.contains('zin'), box = svg.getBoundingClientRect(), placed = [];
      var all = Array.prototype.slice.call(svg.querySelectorAll('.leaf')), lit = function (l) { return l.classList.contains('sel') || l.classList.contains('partner') || l.classList.contains('inhub'); };
      var ls = zin ? all : all.filter(lit);   // zoomed out, only the names of what's lit show
      all.forEach(function (l) { if (!zin && !lit(l)) { var t = l.querySelector('.ll'); if (t) t.classList.remove('hid'); } });
      var pri = function (l) { var m = /lv(\d)/.exec(l.getAttribute('class')); return (l.classList.contains('sel') ? 100 : l.classList.contains('partner') ? 90 : l.classList.contains('inhub') ? 80 : 0) + (m ? +m[1] * 2 : 0) + (l.classList.contains('nm') ? 1 : 0); };
      var dots = all.map(function (l) { return l.querySelector('.dot').getBoundingClientRect(); });   // names never cover another card's dot
      var over = function (r, p, m) { return r.left < p.right + m && r.right > p.left - m && r.top < p.bottom + 2 && r.bottom > p.top - 2; };
      ls.map(function (l, i) { return { l: l, p: pri(l), i: i }; }).sort(function (a, b) { return b.p - a.p || a.i - b.i; }).forEach(function (o) {
        var t = o.l.querySelector('.ll'); if (!t) return;
        var r = t.getBoundingClientRect(), sel = o.l.classList.contains('sel') || o.l.classList.contains('partner');
        var vis = r.right > box.left && r.left < box.right && r.bottom > box.top && r.top < box.bottom;
        var me = all.indexOf(o.l), hit = !vis || placed.some(function (p) { return over(r, p, 6); }) || dots.some(function (d, j) { return j !== me && over(r, d, 1); });
        t.classList.toggle('hid', hit && !sel);
        if (!hit || sel) placed.push(r);
      });
    }, 50);
  }
  function mapView(svg) {
    if (!svg) return;
    if (!MV) MV = { x: MBASE.x, y: MBASE.y, w: MBASE.w, h: MBASE.h };
    var cxm = clampN(MV.x + MV.w / 2, MBASE.x, MBASE.x + MBASE.w), cym = clampN(MV.y + MV.h / 2, MBASE.y, MBASE.y + MBASE.h);
    MV.x = cxm - MV.w / 2; MV.y = cym - MV.h / 2;
    svg.setAttribute('viewBox', MV.x.toFixed(1) + ' ' + MV.y.toFixed(1) + ' ' + MV.w.toFixed(1) + ' ' + MV.h.toFixed(1));
    var r = svg.getBoundingClientRect(), ppu = r.width ? Math.min(r.width / MV.w, r.height / MV.h) : 1, p0 = r.width ? Math.min(r.width / MBASE.w, r.height / MBASE.h) : 1;
    var ks = Math.min(1, Math.pow(p0 / ppu, 0.85));   // zooming spreads the leaves apart: each dot grows only a little
    svg.style.setProperty('--ks', ks.toFixed(4));
    svg.style.setProperty('--lfs', (10.5 / (ppu * ks)).toFixed(2) + 'px');   // names stay the same size on screen
    svg.style.setProperty('--hfs', (11.5 / (ppu * ks)).toFixed(2) + 'px');
    svg.classList.toggle('zin', ppu >= p0 * 2.1);
    svg.classList.toggle('zoomed', MV.w < MBASE.w * 0.98);
    declutter(svg);
  }
  function svgPt(svg, x, y) {
    var r = svg.getBoundingClientRect(), s = Math.min(r.width / MV.w, r.height / MV.h), ox = (r.width - MV.w * s) / 2, oy = (r.height - MV.h * s) / 2;
    return { x: MV.x + (x - r.left - ox) / s, y: MV.y + (y - r.top - oy) / s, s: s };
  }
  function zoomAt(svg, k, x, y) {
    if (!MV) mapView(svg);
    var p = svgPt(svg, x, y), nw = clampN(MV.w / k, MBASE.w / 7, MBASE.w);
    k = MV.w / nw;
    MV.x = p.x - (p.x - MV.x) / k; MV.y = p.y - (p.y - MV.y) / k; MV.w = nw; MV.h = nw * MBASE.h / MBASE.w;
    mapView(svg);
  }
  function zoomBy(k) { var svg = $('msvg'); if (!svg) return; var r = svg.getBoundingClientRect(); zoomAt(svg, k, r.left + r.width / 2, r.top + r.height / 2); }
  function mapZoom(svg) {
    if (!svg) return;
    mapView(svg);
    var pts = {}, last = null, moved = 0;
    var mid = function () { var a = [], k; for (k in pts) a.push(pts[k]); return a; };
    svg.addEventListener('wheel', function (e) {
      var d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      if (d > 0 && !e.ctrlKey && MV && MV.w >= MBASE.w - 0.5) return;   // already the whole map: let the page scroll on
      e.preventDefault();
      zoomAt(svg, Math.exp(-clampN(d, -120, 120) * 0.0022 * (e.ctrlKey ? 2.5 : 1)), e.clientX, e.clientY);   // ctrl+wheel = a touchpad pinch
    }, { passive: false });
    svg.addEventListener('dblclick', function (e) { e.preventDefault(); zoomAt(svg, 1.8, e.clientX, e.clientY); });
    svg.addEventListener('click', function (e) { if (MMOVED || !MAPSEL || (e.target.closest && e.target.closest('.leaf, .hub'))) return; MAPSEL = null; mapFocus(); mSide(); });
    svg.addEventListener('pointerdown', function (e) {
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (mid().length === 1) { moved = 0; MMOVED = false; }
      last = null;
    });
    svg.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId]) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var a = mid();
      var cur = a.length >= 2 ? { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2, d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) } : { x: a[0].x, y: a[0].y, d: 0 };
      if (last && last.n === a.length) {
        var dx = cur.x - last.x, dy = cur.y - last.y;
        moved += Math.abs(dx) + Math.abs(dy) + (a.length >= 2 ? Math.abs(cur.d - last.d) : 0);
        if (moved > 6) {
          if (!MMOVED) { MMOVED = true; svg.classList.add('grabbing'); try { svg.setPointerCapture(e.pointerId); } catch (er) { /* fine */ } }
          var s = svgPt(svg, cur.x, cur.y).s;
          MV.x -= dx / s; MV.y -= dy / s;
          if (a.length >= 2 && last.d > 0) { mapView(svg); zoomAt(svg, cur.d / last.d, cur.x, cur.y); } else mapView(svg);
        }
      }
      cur.n = a.length; last = cur;
    });
    var up = function (e) { delete pts[e.pointerId]; last = null; if (!mid().length) { svg.classList.remove('grabbing'); setTimeout(function () { MMOVED = false; }, 0); } };
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up); svg.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') up(e); });
  }
  function mSide() {
    var box = $('mside'), I = MAPINFO, A = api(); if (!box || !I) return;
    var lec = I.kind === 'lec';
    if (!MAPSEL) {
      var c = I.counts;
      box.innerHTML = '<h3>' + (lec ? 'This lecture' : 'Your map') + '</h3><div class="lvlist">' + LV.map(function (n, i) { return '<div class="lvrow lv' + i + '"><i></i><span>' + n + '</span><b>' + c[i] + '</b></div>'; }).join('') + '</div>' +
        '<p class="soft">' + I.found + ' of ' + plural(I.links, 'connection') + ' found' + (lec ? ' inside this lecture' : '') + '.</p>' +
        (lec ? '<span class="mono soft">Study one part</span><div class="mparts">' + I.hubs.map(function (h) {
          var und = h.cards.filter(function (x) { return level(x.id) >= 2; }).length;
          return '<button class="mpart" type="button" data-act="m-hub" data-k="' + h.key + '" style="--c:' + h.col + '"><i>' + h.num + '</i><span>' + esc(h.label) + '<small>' + und + ' of ' + plural(h.cards.length, 'card') + ' understood</small></span></button>';
        }).join('') + '</div>' : '') +
        '<p class="soft sm">Tap any leaf to see where it stands and what it connects to. ' + (lec ? 'Tap a numbered section to study just that part.' : 'Tap a subject to study its lecture.') + '</p>';
      return;
    }
    if (/^hub:/.test(MAPSEL)) {
      var h = hubBy(MAPSEL.slice(4)); if (!h) return;
      var lid0 = lec ? I.lid : h.lid, und0 = 0, fresh0 = 0, due0 = 0, rec0 = (S().lec[lid0] || { c: {} }).c, now = Date.now();
      h.cards.forEach(function (x) { var l = level(x.id), r = rec0[x.id]; if (l >= 2) und0++; if (!l) fresh0++; else if (r && r.s && (!r.b || r.d <= now)) due0++; });
      box.innerHTML = '<span class="mono" style="color:' + h.col + '">' + (lec ? 'Section ' + h.num + ' of ' + I.hubs.length : esc(A.subName(subOf(lid0)))) + '</span><h3>' + esc(lec ? h.label : lecName(lid0)) + '</h3>' +
        '<p class="soft">' + plural(h.cards.length, 'card') + ' · ' + und0 + ' understood' + (fresh0 ? ' · ' + fresh0 + ' new' : '') + (due0 ? ' · ' + due0 + ' due again' : '') + '</p>' +
        '<div class="row"><button class="btn" type="button" data-act="m-study" data-k="' + h.key + '">' + (lec ? 'Study this section' : 'Study this lecture') + '</button>' +
        (lec ? '' : '<button class="btn ghost" type="button" data-act="boss" data-lid="' + esc(lid0) + '">Its own tree</button>') + '</div>' +
        '<p class="soft sm">' + (fresh0 ? 'New cards are shown in full first, then their key words hide.' : due0 ? 'It starts with the cards that are due again.' : 'All learned: this is a practice round.') + '</p>' +
        '<ol class="mcards">' + h.cards.map(function (x) { return '<li><button type="button" data-act="m-jump" data-cid="' + esc(x.id) + '" class="lv' + level(x.id) + '" style="--c:' + h.col + '"><i></i>' + esc(x.title) + '</button></li>'; }).join('') + '</ol>';
      return;
    }
    var cid = MAPSEL, lid = lidOf(cid), lv = level(cid), cx = S().cx[cid], nm = S().nem[cid];
    var fm = cx ? Object.keys(cx.f).filter(function (k) { return k !== 'read'; }) : [];
    var L = linksOf(cid), other = function (l) { return l.a === cid ? l.b : l.a; };
    var here = L.filter(function (l) { return I.pos[other(l)]; }), away = L.filter(function (l) { return !I.pos[other(l)]; }).slice(0, 6);
    var unread = away.map(function (l) { return lidOf(other(l)); }).filter(function (x) { return !A.parsed(x); });
    if (unread.length) loadAll(unread, function () { if (MAPSEL === cid && unread.some(function (x) { return A.parsed(x); })) mSide(); });   // real titles for cards in other lectures
    var hub = hubBy(I.hubOf[cid]);
    var item = function (l, far) {
      var o = other(l), on = linkOn(l), ol = lidOf(o), oh = hubBy(I.hubOf[o]);
      var where = far ? esc(A.subName(subOf(ol))) + ' · ' + esc(lecName(ol)) : lec && oh ? 'Section ' + oh.num : esc(A.subName(subOf(ol)));
      return '<button type="button" class="mlink' + (on ? ' on' : '') + (far ? ' far' : '') + '" data-act="m-jump" data-cid="' + esc(o) + '" title="' + (far ? 'Open that lecture’s tree at this card' : 'Go to this card on the map') + '"><span>' + (on ? '★ ' : '☆ ') + esc(l.t) + '</span>' +
        '<small style="--c:' + (far ? colOf(ol) : oh ? oh.col : colOf(ol)) + '"><i></i>' + where + ' · ' + esc(cardTitle(o)) + (far ? ' ↗' : ' →') + '</small></button>';
    };
    box.innerHTML = '<span class="mono" style="color:' + (hub ? hub.col : colOf(lid)) + '">' + (lec && hub ? 'Section ' + hub.num + ' · ' + esc(hub.label) : esc(A.subName(subOf(lid))) + ' · ' + esc(lecName(lid))) + '</span><h3>' + esc(cardTitle(cid)) + '</h3>' +
      '<div class="row top"><button class="btn" type="button" data-act="m-card" data-cid="' + esc(cid) + '">Read the card</button><button class="btn ghost" type="button" data-act="m-prac" data-cid="' + esc(cid) + '">Practise it</button></div>' +
      '<ol class="ladder">' + LV.map(function (n, i) { return '<li class="' + (i < lv ? 'past' : i === lv ? 'now' : '') + '">' + n + '</li>'; }).join('') + '</ol>' +
      '<p><b>Next:</b> ' + esc(NEXT[lv]) + '</p>' +
      (fm.length ? '<p class="soft">Shown so far: ' + fm.map(function (f) { return { blank: 'recall in a run', recall: 'recall', mcq: 'a question', pic: 'a picture', table: 'a table', error: 'an error hunt', 'case': 'a case', lab: 'a lab', mech: 'a mechanism', rev: 'reverse reasoning', disc: 'a discovery', vis: 'a diagram' }[f] || f; }).join(', ') + '.</p>' : '') +
      (nm && !nm.beat ? '<p class="note">A nemesis lives here (' + plural(nm.hp, 'HP') + '). It returns ' + when(nm.due) + '.</p>' : '') +
      (here.length ? '<div class="mlinks"><span class="mono soft">Connections · glowing on the ' + (lec ? 'tree' : 'map') + '</span>' + here.map(function (l) { return item(l, false); }).join('') + '</div>' : '') +
      (away.length ? '<div class="mlinks"><span class="mono soft">In other lectures</span>' + away.map(function (l) { return item(l, true); }).join('') + '</div>' : '') +
      (here.length || away.length ? (L.some(function (l) { return !linkOn(l); }) ? '<p class="soft sm">☆ = not found yet: understand both cards to light it for good.</p>' : '') :
        '<p class="soft sm">Its line to ' + (lec && hub ? 'its section' : esc(A.subName(subOf(lid)))) + ' is lit. No other card shares its key words yet.</p>');
  }

  /* ---------- the orb: a nemesis that eats your cards mid-run ----------
     Once per boss run, at a random point (from before the 2nd card to after the last), it swallows the cards.
     It asks about what you already studied: a nemesis that's due, a card from another lecture, an earlier card of this one.
     A miss shows the answer and it asks again (practice, not proof). Get them all right and the cards come back. */
  var OB = null, TYPE = null;
  var OBSAY = {
    arrive: ['Mmm. Fresh cards. I’ll take those.', 'Going somewhere? Not until you answer me.', 'I ate your cards. Want them back? Prove you remember.', 'Your cards look delicious. Mine now.', 'Stop right there. I have questions.'],
    right: ['Tch. Lucky.', '…Fine. Take it.', 'Ngh. You actually remember that?', 'Hmph. That one stung.', 'So you did study. Annoying.'],
    wrong: ['Ha! Wrong. I’m keeping this one. Look closely.', 'Heh. Still mine. I’ll ask again.', 'Not quite. Read it, then try me again.'],
    again: ['Again. Get it right this time.', 'Same question. You’ve seen the answer now.'],
    defeat: ['Ngh… This isn’t over. I’ll be back.', 'You win… for now. I’ll be back for the ones you forget.', 'Enjoy your cards. I’ll be waiting in the next lecture.', 'Curse you… I’ll return when you least expect it.', 'Fine. Keep them. Every card you forget makes me stronger.', 'Next time, I won’t be so generous.']
  };
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function calm() { return document.body.classList.contains('calm'); }

  function orbWant(R) {
    if (!R || R.orbDone || R.one || R.n === 1) return false;
    var st = R.steps[R.i];
    if (st && st.t === 'mcq') return false;   // never between a card and its boss attack
    if (R.orbAt == null) {
      var total = R.steps.filter(function (x) { return x.t === 'card' && x.visit === 1; }).length;
      if (total < 2) { R.orbDone = true; return false; }
      R.orbAt = 1 + Math.floor(Math.random() * total);   // 1 = before the 2nd card … total = after the last one
    }
    var n = 0; for (var i = 0; i < R.i && i < R.steps.length; i++) if (R.steps[i].t === 'card' && R.steps[i].visit === 1) n++;
    return n >= R.orbAt;
  }
  function orbPlan(R) {
    var s = S(), A = api(), cur = R.steps[R.i] && R.steps[R.i].c, seen = {}, out = [];
    if (cur) seen[cur.id] = 1;
    nemDue().some(function (x) { if (seen[x.cid]) return false; seen[x.cid] = 1; out.push({ cid: x.cid, fmt: nemFmt(x.cid), nem: 1, src: { t: 'nem' } }); return true; });
    // earlier cards of this lecture: done in this run, or before this card and studied before
    var ran = {}, order = 0, last = null, curIdx = cur ? R.lec.cards.indexOf(cur) : R.lec.cards.length;
    R.steps.slice(0, R.i).forEach(function (st) { if (st.t === 'card' && st.visit === 1) { ran[st.c.id] = ++order; last = st.c.id; } });
    var early = R.lec.cards.map(function (c, k) { return { c: c, k: k }; }).filter(function (x) {
      var r = R.rec.c[x.c.id]; return !seen[x.c.id] && (ran[x.c.id] || (x.k < curIdx && r && r.s));
    });
    if (early.length > 1) early = early.filter(function (x) { return x.c.id !== last; });   // not the card you just did
    shuffle(early);
    // other lectures you studied (any subject)
    var lecs = [];
    for (var lid in s.lec) {
      if (lid === R.lid || !A.LECS[lid]) continue;
      var cs = s.lec[lid].c || {}, ids = Object.keys(cs).filter(function (cid) { return cs[cid].s && !seen[cid]; });
      if (ids.length) lecs.push({ lid: lid, ids: shuffle(ids) });
    }
    shuffle(lecs);
    var other = [];
    lecs.forEach(function (l) { other.push(l.ids[0]); });   // one per lecture first, so it can come from anywhere
    lecs.forEach(function (l) { l.ids.slice(1, 3).forEach(function (x) { other.push(x); }); });
    var mk = function (cid, src) { if (seen[cid]) return null; seen[cid] = 1; return { cid: cid, src: src }; };
    var picks = [], o1 = other.length ? mk(other[0], { t: 'other' }) : null, e1 = early.length ? mk(early[0].c.id, { t: 'early', k: early[0].k + 1, ago: ran[early[0].c.id] ? order - ran[early[0].c.id] + 1 : 0 }) : null;
    if (o1) picks.push(o1); if (e1) picks.push(e1);
    early.slice(1).concat(other.slice(1).map(function (cid) { return { c: { id: cid }, other: 1 }; })).some(function (x) {
      if (out.length + picks.length >= 3) return true;
      var p = x.other ? mk(x.c.id, { t: 'other' }) : mk(x.c.id, { t: 'early', k: x.k + 1, ago: ran[x.c.id] ? order - ran[x.c.id] + 1 : 0 });
      if (p) picks.push(p); return false;
    });
    shuffle(picks).forEach(function (p) {
      if (out.length >= 3) return;
      var qs = (A.BYCARD[p.cid] || []).filter(function (x) { return !R.used[x.key]; });
      p.fmt = qs.length && Math.random() < 0.6 ? 'mcq' : 'recall';
      out.push(p);
    });
    return out;
  }
  function orbSvg() {
    var still = calm();
    var an = function (s) { return still ? '' : s; };
    var embers = '';
    [[0, 118, 64, 9, 2.6], [70, 126, 58, 12, 1.8], [140, 112, 70, 10.5, 2.2], [210, 130, 52, 13, 1.6], [280, 120, 66, 8.5, 2.4], [330, 108, 74, 11, 1.9], [30, 136, 48, 14, 1.4]].forEach(function (e, i) {
      embers += '<g transform="rotate(' + e[0] + ' 160 160)"><circle r="' + e[4] + '" fill="#ff7a45" cx="' + (160 + e[1]) + '" cy="160">' +
        an('<animateMotion dur="' + e[3] + 's" begin="-' + (i * 1.7) + 's" repeatCount="indefinite" path="M0 0 a' + e[1] + ' ' + e[2] + ' 0 1 0 -' + (2 * e[1]) + ' 0 a' + e[1] + ' ' + e[2] + ' 0 1 0 ' + (2 * e[1]) + ' 0"/><animate attributeName="opacity" values=".2;1;.4;.9;.2" dur="' + (2 + i * 0.4) + 's" repeatCount="indefinite"/>') + '</circle></g>';
    });
    var puff = function (id, a, b) { return '<radialGradient id="' + id + '" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="' + a + '" stop-opacity=".95"/><stop offset=".55" stop-color="' + b + '" stop-opacity=".7"/><stop offset="1" stop-color="' + b + '" stop-opacity="0"/></radialGradient>'; };
    var fturb = function (id, f, f2, oct, seed, sc, blur, dur, ch) {
      return '<filter id="' + id + '" x="-50%" y="-50%" width="200%" height="200%"><feTurbulence type="fractalNoise" baseFrequency="' + f + '" numOctaves="' + oct + '" seed="' + seed + '" result="n">' +
        an('<animate attributeName="baseFrequency" values="' + f + ';' + f2 + ';' + f + '" dur="' + dur + 's" repeatCount="indefinite"/>') + '</feTurbulence>' +
        '<feDisplacementMap in="SourceGraphic" in2="n" scale="' + sc + '" xChannelSelector="' + ch[0] + '" yChannelSelector="' + ch[1] + '" result="d"/>' + (blur ? '<feGaussianBlur in="d" stdDeviation="' + blur + '"/>' : '') + '</filter>';
    };
    return '<svg class="orbsvg" id="orbsvg" viewBox="0 0 320 320" aria-hidden="true"><defs>' +
      fturb('ob-wa', '.017', '.024', 4, 5, 88, 2.4, 13, 'RG') + fturb('ob-wb', '.026', '.034', 3, 17, 64, 1.6, 9, 'GB') +
      fturb('ob-smoke', '.012', '.016', 5, 3, 42, 0, 16, 'RB') + fturb('ob-swirl', '.03', '.04', 3, 23, 30, 1.8, 7, 'BR') +
      '<filter id="ob-glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
      puff('ob-p1', '#4a1a3e', '#24091d') + puff('ob-p2', '#6a2250', '#320d27') + puff('ob-p3', '#8e2c5a', '#43112e') +
      '<radialGradient id="ob-body" cx="46%" cy="40%" r="50%"><stop offset="0" stop-color="#2c1222"/><stop offset=".45" stop-color="#140810"/><stop offset=".8" stop-color="#070308"/><stop offset=".92" stop-color="#070308" stop-opacity=".75"/><stop offset="1" stop-color="#070308" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="ob-core" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd9bf"/><stop offset=".16" stop-color="#ff5a3c"/><stop offset=".5" stop-color="#c8142e" stop-opacity=".55"/><stop offset="1" stop-color="#7a0620" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="ob-halo" cx="50%" cy="50%" r="50%"><stop offset=".3" stop-color="#7a2458" stop-opacity=".55"/><stop offset=".58" stop-color="#5a1846" stop-opacity=".42"/><stop offset=".8" stop-color="#2c0a26" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="ob-back" cx="50%" cy="50%" r="50%"><stop offset=".6" stop-color="#ff3a6a" stop-opacity="0"/><stop offset=".72" stop-color="#d0286a" stop-opacity=".55"/><stop offset=".86" stop-color="#7a1a5a" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="ob-red" cx="50%" cy="50%" r="50%"><stop offset=".35" stop-color="#ff2440" stop-opacity=".6"/><stop offset=".68" stop-color="#b0102a" stop-opacity=".24"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<circle class="o-halo" cx="160" cy="160" r="158" fill="url(#ob-halo)"/><g class="o-back" filter="url(#ob-wb)"><circle cx="160" cy="160" r="156" fill="url(#ob-back)"/></g><circle class="o-redhalo" cx="160" cy="160" r="158" fill="url(#ob-red)"/>' +
      '<g class="o-wisps" filter="url(#ob-wa)"><circle cx="150" cy="150" r="136" fill="url(#ob-p1)"/><circle cx="182" cy="174" r="118" fill="url(#ob-p1)"/><circle cx="132" cy="182" r="104" fill="url(#ob-p2)" opacity=".7"/><circle cx="196" cy="128" r="84" fill="url(#ob-p2)" opacity=".6"/></g>' +
      '<g class="o-wisps2" filter="url(#ob-wb)"><circle cx="160" cy="160" r="122" fill="url(#ob-p2)" opacity=".75"/><circle cx="118" cy="132" r="74" fill="url(#ob-p3)" opacity=".55"/><circle cx="210" cy="196" r="70" fill="url(#ob-p3)" opacity=".5"/><circle cx="174" cy="96" r="54" fill="url(#ob-p3)" opacity=".4"/></g>' +
      '<g class="o-body" filter="url(#ob-smoke)"><circle cx="160" cy="160" r="118" fill="url(#ob-body)"/></g><g filter="url(#ob-wb)"><circle class="o-rim" cx="160" cy="160" r="102" fill="none" stroke="#ff2b45" stroke-width="12"/></g>' +
      '<g class="o-swirl" filter="url(#ob-swirl)" fill="none" stroke-linecap="round"><path d="M104 150 C122 104 204 102 214 152 S170 214 138 192" stroke="#4c1a36" stroke-width="16" opacity=".42"/>' +
        '<path d="M128 210 C94 188 98 126 142 114" stroke="#3a1229" stroke-width="12" opacity=".5"/><path d="M198 110 C236 140 224 198 180 214" stroke="#2c0e20" stroke-width="13" opacity=".55"/></g>' +
      '<g class="o-veins" filter="url(#ob-smoke)" fill="none" stroke="#ff3550" stroke-width="1.8" stroke-linecap="round"><path d="M160 168 C132 150 118 122 98 108"/><path d="M160 168 C190 146 206 120 226 112"/>' +
        '<path d="M160 168 C140 196 126 214 108 226"/><path d="M160 168 C186 194 204 206 222 222"/><path d="M160 168 C158 210 150 232 146 250"/></g>' +
      '<circle class="o-core" cx="160" cy="168" r="62" fill="url(#ob-core)"/>' +
      '<g class="o-eyes" filter="url(#ob-glow)"><path d="M112 138 L152 150 Q136 160 118 150 Z" fill="#ff3d55"/><path d="M208 138 L168 150 Q184 160 202 150 Z" fill="#ff3d55"/>' +
        '<path class="o-glint" d="M128 146 L140 149" stroke="#ffd6cf" stroke-width="2" stroke-linecap="round"/><path class="o-glint" d="M192 146 L180 149" stroke="#ffd6cf" stroke-width="2" stroke-linecap="round"/></g>' +
      '<g class="o-cracks" filter="url(#ob-glow)" fill="none" stroke="#ffc09a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
        '<path class="k1" d="M150 84 L158 108 L148 122 L160 140"/><path class="k2" d="M232 176 L208 172 L198 186 L182 180"/><path class="k3" d="M98 210 L118 196 L116 182 L134 176"/></g>' +
      '<g class="o-embers">' + embers + '</g></svg>';
  }
  function orbScene(n) {
    return '<div class="orbhost" id="orbhost"><div class="orbscene"><div class="orbwrap arrive" id="orbwrap">' + orbSvg() + '</div>' +
      '<div class="orbpips" id="orbpips">' + new Array(n + 1).join('<i class="on"></i>') + '</div>' +
      '<div class="odlg hide" id="odlg"><span class="oname mono">Nemesis</span><p id="otext"></p><i class="onext">▼</i></div></div>' +
      '<div class="rstage orbq" id="rstage"></div><div class="oghosts" id="oghosts"></div></div>';
  }
  function say(text, cb) {
    var p = $('otext'), box = $('odlg'), svg = $('orbsvg'); if (!p) return;
    if (TYPE) { clearInterval(TYPE.t); TYPE = null; }
    box.classList.remove('hide', 'wait'); p.textContent = '';
    var i = 0, A = api(), fin = function () {
      if (TYPE) { clearInterval(TYPE.t); TYPE = null; }
      p.textContent = text; box.classList.add('wait');
      if (svg) { svg.classList.remove('talk'); svg.style.setProperty('--fl', 0); }
      if (cb) cb();
    };
    if (calm()) { p.textContent = text; if (svg) svg.style.setProperty('--fl', 0.5); setTimeout(fin, 350); TYPE = { t: 0, fin: fin }; return; }
    if (svg) svg.classList.add('talk');
    TYPE = { fin: fin, t: setInterval(function () {
      if (!$('otext')) { clearInterval(TYPE.t); TYPE = null; return; }
      i++; p.textContent = text.slice(0, i);
      var ch = text.charAt(i - 1);
      if (svg) svg.style.setProperty('--fl', /[\s.,…!?]/.test(ch) ? 0.35 : 0.7 + Math.random() * 0.3);
      if (i % 2 && /\w/.test(ch) && A.sfx.blip) A.sfx.blip();
      if (i >= text.length) fin();
    }, 34) };
  }
  function skipType() { if (TYPE) { var f = TYPE.fin; clearTimeout(TYPE.t); f(); return true; } return false; }
  function orbFx(cls, ms) { var w = $('orbwrap'); if (!w || calm()) return; w.classList.remove(cls); void w.offsetWidth; w.classList.add(cls); setTimeout(function () { if (w) w.classList.remove(cls); }, ms || 600); }
  function ghosts(dir, col) {   // little cards flying into the orb (dir 1) or back out of it (dir -1)
    var host = $('oghosts'), w = $('orbwrap'); if (!host || !w || calm()) return;
    var hb = host.getBoundingClientRect(), ob = w.getBoundingClientRect(), ox = ob.left + ob.width / 2 - hb.left, oy = ob.top + ob.height / 2 - hb.top;
    for (var k = 0; k < 7; k++) {
      var g = document.createElement('div'); g.className = 'ocard'; g.style.setProperty('--c', col);
      var x = hb.width * (0.08 + Math.random() * 0.84) - 60, y = Math.min(hb.height, 520) * (0.45 + Math.random() * 0.5) - 39, rot = (Math.random() * 40 - 20).toFixed(0);
      var far = 'translate(' + x.toFixed(0) + 'px,' + y.toFixed(0) + 'px) rotate(' + rot + 'deg)', near = 'translate(' + (ox - 60).toFixed(0) + 'px,' + (oy - 39).toFixed(0) + 'px) rotate(' + (rot * 4) + 'deg) scale(.06)';
      g.style.transform = dir > 0 ? far : near; g.style.opacity = dir > 0 ? '1' : '0';
      g.style.transitionDelay = (k * 70) + 'ms';
      host.appendChild(g);
      (function (g, to, op) { setTimeout(function () { g.style.transform = to; g.style.opacity = op; }, 30); })(g, dir > 0 ? near : far, dir > 0 ? '0' : '1');
      if (dir < 0) (function (g) { setTimeout(function () { g.style.opacity = '0'; }, 900 + k * 70); })(g);
      (function (g) { setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 1900); })(g);
    }
  }

  function orb(R, stage, cbs) {
    R.orbDone = true;
    var specs = orbPlan(R);
    if (!specs.length) return cbs.done(0);
    var used = {}; for (var k in R.used) used[k] = 1;
    var old = stage.innerHTML, col = R.col, A = api(), ready = 0, items = null;
    stop();
    stage.innerHTML = orbScene(specs.length);
    $('rstage').innerHTML = '<div class="eatme" id="eatme">' + old + '</div>';
    each($('rstage').querySelectorAll('button'), function (b) { b.disabled = true; });
    A.setKeys(function (e) { return e.key === 'Escape' ? (cbs.leave(), true) : false; });
    window.scrollTo(0, 0);
    A.sfx.hit();
    var go = function () {
      if (++ready < 2) return;
      if (!items.length) return cbs.done(0);
      var eat = $('eatme'); if (eat && eat.parentNode) eat.parentNode.removeChild(eat);
      RN = { o: { kind: 'orb', id: R.lid, tag: 'Nemesis', title: '', col: '#ff3b5c', items: items, orb: true, onItem: orbItem, onLeave: cbs.leave }, i: -1, ok: 0, bad: 0, hints: 0, combo: 0, best: 0, score: 0, t0: Date.now(), miss: [], outs: [] };
      OB = { cbs: cbs, left: {}, n: 0, broke: 0, col: col, lid: R.lid };
      items.forEach(function (it) { if (!OB.left[it.cid]) { OB.left[it.cid] = 1; OB.n++; } });
      orbPips();
      A.setKeys(roundKeys);
      say(rnd(OBSAY.arrive));
      $('rstage').innerHTML = '<div class="orbgo"><p class="soft">It swallowed your cards. Answer ' + (OB.n === 1 ? 'its question' : 'its ' + OB.n + ' questions') + ' about what you already studied to get them back.</p><button class="btn big" type="button" data-act="m-rnext">Face it <kbd>Enter</kbd></button></div>';
      RN.cur = { done: true, intro: true };
    };
    build(specs, function (list) {
      list.forEach(function (it, i) { var sp = specs.filter(function (x) { return x.cid === it.cid; })[0]; it.src = sp ? sp.src : { t: 'other' }; });
      items = list; go();
    }, used);
    // the eating: the panel and a handful of cards get sucked into the orb
    requestAnimationFrame(function () {
      var eat = $('eatme'), w = $('orbwrap');
      if (eat && w && !calm()) {
        var eb = eat.getBoundingClientRect(), ob = w.getBoundingClientRect();
        eat.style.setProperty('--dx', (ob.left + ob.width / 2 - (eb.left + eb.width / 2)).toFixed(0) + 'px');
        eat.style.setProperty('--dy', (ob.top + ob.height / 2 - (eb.top + eb.height / 2)).toFixed(0) + 'px');
        requestAnimationFrame(function () { eat.classList.add('gulp'); });
        ghosts(1, col);
        setTimeout(function () { orbFx('chomp', 500); }, 820);
      } else if (eat) eat.style.opacity = '0';
    });
    setTimeout(go, calm() ? 250 : 1250);   // not inside the frame callback: a hidden tab never runs those
  }
  function orbPips() {
    var p = $('orbpips'), svg = $('orbsvg'); if (!p || !OB) return;
    p.innerHTML = new Array(OB.n + 1).join('<i></i>');
    each(p.children, function (x, k) { x.className = k < OB.n - OB.broke ? 'on' : 'off'; });
    if (svg) { var c = Math.ceil(3 * OB.broke / Math.max(1, OB.n)); svg.classList.toggle('c1', c >= 1); svg.classList.toggle('c2', c >= 2); svg.classList.toggle('c3', c >= 3); }
  }
  function orbTaunt(it) {
    var s = it.src || {};
    if (it.again) return rnd(OBSAY.again);
    if (it.nem || s.t === 'nem') return 'We’ve met before. You still owe me this one.';
    if (s.t === 'early') return s.ago ? 'Card ' + s.k + '. You read it ' + (s.ago === 1 ? 'one card' : s.ago + ' cards') + ' ago. Remember it?' : 'Card ' + s.k + ' of this lecture. You studied it before.';
    return 'This one’s from ' + api().subName(subOf(it.lid)) + ': ' + lecName(it.lid) + '. You studied it… didn’t you?';
  }
  function orbItem(it, ok) {
    if (!OB) return;
    if (ok) {
      if (OB.left[it.cid]) { delete OB.left[it.cid]; OB.broke++; orbPips(); }
      orbFx('hurt', 520); say(OB.broke >= OB.n ? 'NGH—!' : rnd(OBSAY.right));
    } else {
      var again = make(it.cid, it.k === 'mcq' ? 'recall' : 'mcq', {}) || make(it.cid, it.k === 'error' ? 'mcq' : it.k, {});
      if (!again) { again = {}; for (var k in it) again[k] = it[k]; }
      again.again = 1; again.nem = 0; again.title = it.title; again.src = it.src; again.lid = it.lid; again.cid = it.cid; again.readFirst = false; again.read = 1;
      RN.o.items.push(again);
      orbFx('laugh', 700); say(rnd(OBSAY.wrong));
    }
  }
  function orbEnd() {
    var s = S(), A = api(), o = OB; if (!o) return;
    s.orbs = s.orbs || { n: 0 }; s.orbs.n++; s.orbs.last = Date.now(); save();
    $('rstage').innerHTML = '';
    var shown = false, freed = function () {
      if (shown || !OB) return; shown = true;
      var w = $('orbwrap'); if (w) w.classList.add('gone');
      var dl = $('odlg'); if (dl) dl.classList.add('fade');
      A.sfx.win(); ghosts(-1, o.col);
      setTimeout(function () {
        var rs = $('rstage'); if (!rs || !OB) return;
        rs.innerHTML = panel('Nemesis · defeated', 'Your cards are back.', '<p class="lead">' + RN.ok + ' answered, ' + (RN.bad ? RN.bad + ' after a second look' : 'none missed') + '. <b>+' + RN.score + '</b> score.</p>' +
          '<div class="row"><button class="btn big" type="button" data-act="m-rnext">Back to the cards <kbd>Enter</kbd></button></div>', 'orbdone');
        RN.cur = { done: true, enter: orbBack };
      }, calm() ? 200 : 1100);
    };
    say(rnd(OBSAY.defeat), function () { setTimeout(freed, calm() ? 0 : 900); });
    RN.cur = { done: true, enter: function () { if (!skipType()) freed(); } };
  }
  function orbBack() {
    var o = OB, bonus = RN ? RN.score : 0;
    if (TYPE) { clearInterval(TYPE.t); TYPE = null; }
    OB = null; RN = null;
    if (o) o.cbs.done(bonus);
  }

  /* ---------- clicks (play.js passes on any data-act it doesn't know) ---------- */
  function act(a, el) {
    var A = api();
    if (a === 'm-energy') setEnergy(el.getAttribute('data-e'));
    else if (a === 'm-go') go(REC.list[REC.i]);
    else if (a === 'm-skip') skip();
    else if (a === 'm-pick') { REC.i = +el.getAttribute('data-i'); renderRec(); go(REC.list[REC.i]); }
    else if (a === 'm-warm') runWarm();
    else if (a === 'm-cbx') { var s = S(); if (s.cb) s.cb.dismissed = 1; save(); var cbx = document.querySelector('.cback'); if (cbx) cbx.remove(); }
    else if (a === 'm-case') runCase(el.getAttribute('data-id'));
    else if (a === 'm-errors') runErrors(6, null, 'mix6');
    else if (a === 'm-nems') showNems();
    else if (a === 'm-nem') runNem();
    else if (a === 'm-map') { MAPSEL = null; showMap(); }
    else if (a === 'm-zoom') { var z = el.getAttribute('data-z'); if (z === 'fit') { MV = null; mapView($('msvg')); } else zoomBy(z === 'in' ? 1.6 : 1 / 1.6); }
    else if (a === 'm-leaf') { if (MMOVED) return; var lc = el.getAttribute('data-cid'); MAPSEL = MAPSEL === lc ? null : lc; mapFocus(); mSide(); }
    else if (a === 'm-hub') { if (MMOVED) return; var hk = 'hub:' + el.getAttribute('data-k'); MAPSEL = MAPSEL === hk ? null : hk; mapFocus(); mSide(); if (MAPSEL && el.tagName !== 'g') mapGo(MAPSEL); }
    else if (a === 'm-jump') { var jc = el.getAttribute('data-cid'); if (MAPINFO && MAPINFO.pos[jc] && $('msvg')) { MAPSEL = jc; mapFocus(); mSide(); mapGo(jc); } else { TREEGO = jc; api().showBoss(lidOf(jc)); } }
    else if (a === 'm-study') studyHub(el.getAttribute('data-k'));
    else if (a === 'm-prac') runPractice(el.getAttribute('data-cid'));
    else if (a === 'm-card') showCard(el.getAttribute('data-cid'));
    else if (a === 'm-home') A.showHome();
    else if (a === 'm-again') { if (RN) { var k = RN.o.kind; if (k === 'error') runErrors(RN.o.items.length, null, RN.o.id); else if (k === 'mech') runMech(3); else if (k === 'rev') runRev(3); else if (k === 'disc') runDisc(); else if (k === 'vis') runVis(2); else A.showHome(); } }
    else if (a === 'm-mech') runMech(3);
    else if (a === 'm-rev') runRev(3);
    else if (a === 'm-disc') runDisc(el.getAttribute('data-id'));
    else if (a === 'm-vis') runVis(2);
    else if (a === 'm-inv') runInv(el.getAttribute('data-id'), el.getAttribute('data-ch') != null ? +el.getAttribute('data-ch') : null);
    else if (a === 'm-step') { if (RN && RN.cur && RN.cur.step) RN.cur.step(el); }
    else if (a === 'm-rpick') { if (RN && RN.cur && RN.cur.pick) RN.cur.pick(el); }
    else if (a === 'm-rcheck') { if (RN && RN.cur && RN.cur.check) RN.cur.check(); }
    else if (a === 'm-dtest') { if (RN && RN.cur && RN.cur.test) RN.cur.test(el); }
    else if (a === 'm-vgap') { if (RN && RN.cur && RN.cur.gap) RN.cur.gap(el); }
    else if (a === 'm-vchip') { if (RN && RN.cur && RN.cur.chip) RN.cur.chip(el); }
    else if (a === 'm-rnext') { if (RN && RN.cur && RN.cur.enter && !RN.cur.it) RN.cur.enter(); else rnext(); }
    else if (a === 'm-read') { if (RN && RN.cur && RN.cur.enter) RN.cur.enter(); }
    else if (a === 'm-ans') { if (RN && RN.cur && RN.cur.digit) RN.cur.digit(+el.getAttribute('data-i')); }
    else if (a === 'm-tok') { if (RN && RN.cur && RN.cur.tok) RN.cur.tok(el); }
    else if (a === 'm-hint') { if (RN && RN.cur && RN.cur.it) { if (!RN.cur.done && !RN.cur.hinted) { RN.cur.hinted = true; RN.hints++; } showCard(RN.cur.it.cid); } }
    else if (a === 'm-leave') leaveAsk();
    else if (a === 'm-leave-yes') { var ov = el.closest('.over'); if (ov) ov._close(); leaveNow(); }
    else if (a === 'm-reason') {
      var row = el.closest('.reasons'), r = el.getAttribute('data-r');
      reason(r, row ? row.getAttribute('data-k') : '', row ? row.getAttribute('data-id') : '');
      if (el.getAttribute('data-leave')) { var ov2 = el.closest('.over'); if (ov2) ov2._close(); if (RN || CS) { leaveNow(); return true; } return 'leave'; }
      if (row) row.innerHTML = '<span class="ok">' + esc(REPLY[r]) + '</span>';
    }
    else if (a === 'm-next') { var s2 = S(); if (s2.sess && s2.sess.q[s2.sess.i]) launch(s2.sess.q[s2.sess.i]); else A.showHome(); }
    else if (a === 'm-stop') { var s3 = S(); s3.sess = null; save(); A.showHome(); }
    else if (a === 'm-susp') { if (CS) toggleSusp(el.getAttribute('data-id')); }
    else if (a === 'm-check') { if (CS && CS.enter) CS.enter(); }
    else if (a === 'm-cnext') { if (CS && CS.enter) CS.enter(); }
    else if (a === 'm-cans') { if (CS && CS.digit) CS.digit(+el.getAttribute('data-i')); }
    else if (a === 'm-chint') { if (CS) { if (!CS.hinted) { CS.hinted = true; CS.hints++; } showCard(el.getAttribute('data-cid')); } }
    else return false;
    return true;
  }

  window.LXMODES = { orbWant: orbWant, orb: orb, tree: tree, treeKey: treeKey,
    addCase: addCase, addErrors: addErrors, addLinks: addLinks, addMech: addMech, addRev: addRev, addDisc: addDisc, addInv: addInv,
    pools: function () { return { mech: MECH, errs: ERRS }; },   // BLITZ (blitz.js) uses the pilot's chains and one-word-wrong statements
    ev: ev, done: done, endExtras: endExtras, reasonRow: reasonRow, reason: reason,
    homeTop: homeTop, homeModes: homeModes, afterHome: afterHome, act: act, stop: stop, level: level,
    // for testing from the console
    _: { cases: CASES, errs: ERRS, links: LINKS, rec: REC, recommend: recommend, nemDue: nemDue, comeback: comeback, spread: spread, run: function () { return RN; }, cs: function () { return CS; } }
  };
})();
