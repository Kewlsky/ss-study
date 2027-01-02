/* Level X · Play · BLITZ: exam preparation, from the owner's spec "LEVEL X — BLITZ MODE".
   Fast syllabus coverage with three routes per lecture:
     A  first time:      Rapid scan → Blitz challenge → Knowledge repair
     B  studied before:  Diagnostic questions → Targeted reading → Knowledge repair
     C  rapid revision:  Weak concepts → Retrieval practice → Feedback
   A planner spreads the lectures left over the days before the exam (the last two kept for revision), a weak-concept queue
   ("Nemesis Lite") brings misses and guesses back later today, tomorrow, in 3 and in 7 days, and a practice exam hides the
   answers until you submit. Questions are the app's own Q bank (each linked to its card), the lectures' own quiz questions,
   the cards' key words, and the stomach pilot's chains and one-word-wrong statements. Nothing is made up.
   Progress is saved in Play's store (S.bz) after every answer and page, so it resumes where you left it; answers count as
   evidence for the same cards Play's knowledge trees show. ES5, like the rest. */
(function () {
  'use strict';
  var A = window.LXPLAYAPI; if (!A) return;
  var DAY = 864e5, HOUR = 36e5, ROOT = '../';
  var app = document.getElementById('app');
  var PAGE = null, TIMER = 0, GLIDE = 0, SCRQ = 0;
  var ACT = Date.now(), FRZ = 0, IDLE = 5 * 6e4;   // last mouse/key/scroll; when the tab was hidden; this long with no input = away

  /* ---------- small helpers ---------- */
  function MO() { return window.LXMODES; }
  function $(id) { return document.getElementById(id); }
  function each(l, f) { Array.prototype.forEach.call(l, f); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function plural(n, w, ws) { return n + ' ' + (n === 1 ? w : ws || w + 's'); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }
  function mins(m) { m = Math.max(1, Math.round(m)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : ''); }
  function lidOf(cid) { return String(cid).split(':')[0]; }
  function save() { A.save(); }
  function sum(a) { var s = 0; a.forEach(function (x) { s += x; }); return s; }

  /* ---------- drawing: vector icons, rings, the cleared seal ---------- */
  var ICON = {
    bolt: '<path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12z" class="fl"/>',
    book: '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20M8 7h8"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
    checkc: '<circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.8 2.8L16.2 9"/>',
    flag: '<path d="M5 21V4M5 4h11.5l-2.2 4.2 2.2 4.3H5"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" class="fl"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    repeat: '<path d="m17 2 3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    alert: '<path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9.5v4M12 17v.3"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.4 9.3a2.7 2.7 0 1 1 3.8 2.5c-.7.3-1.2.9-1.2 1.6v.6M12 17v.3"/>',
    dice: '<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><circle cx="8.5" cy="8.5" r="1.3" class="fl"/><circle cx="15.5" cy="15.5" r="1.3" class="fl"/><circle cx="15.5" cy="8.5" r="1.3" class="fl"/><circle cx="8.5" cy="15.5" r="1.3" class="fl"/><circle cx="12" cy="12" r="1.3" class="fl"/>',
    sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
    exam: '<rect x="5" y="4" width="14" height="17.5" rx="2"/><path d="M9 4V2.8h6V4M8.5 10l1.5 1.5 3-3M14.5 10.5H16M8.5 16h7"/>',
    wrench: '<path d="M14.5 3.6a5 5 0 0 0-4.6 6.9L3.5 17a2.1 2.1 0 0 0 3 3l6.5-6.4a5 5 0 0 0 6.9-4.6l-3 3-2.9-.9-.9-2.9z"/>',
    coffee: '<path d="M4 9h13v4.5A5.5 5.5 0 0 1 11.5 19h-2A5.5 5.5 0 0 1 4 13.5z"/><path d="M17 10.5h1.3a2.6 2.6 0 0 1 0 5.2H17M8 2.5v3M12 2.5v3"/>',
    play: '<path d="M7 4.5v15l12.5-7.5z" class="fl"/>',
    arrow: '<path d="M4.5 12h15M13.5 6l6 6-6 6"/>',
    back: '<path d="M19.5 12h-15M10.5 6l-6 6 6 6"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    fire: '<path d="M12 22a7 7 0 0 0 7-7c0-3.6-2.4-5.6-3.6-9.4-1.7 1.6-2.6 3.4-2.6 5.2-1.1-.9-1.9-2.2-1.9-4.1C8 9 5 11.4 5 15a7 7 0 0 0 7 7z"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    pen: '<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="m14.5 7.5 3 3"/>',
    flask: '<path d="M9.5 3h5M10.5 3v6.2L5 18.6A1.6 1.6 0 0 0 6.4 21h11.2a1.6 1.6 0 0 0 1.4-2.4L13.5 9.2V3"/><path d="M7.6 15h8.8"/>',
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>'
  };
  var SICON = { scan: 'eye', chal: 'bolt', repair: 'wrench', diag: 'target', read: 'book', weak: 'alert', prac: 'repeat', fb: 'checkc' };
  function ico(n, cls) { return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICON[n] || '') + '</svg>'; }
  var RID = 0;
  function rings(list, inner, size, cls) {   // concentric progress rings: [{r, w, p (0–1), g: [from, to], ticks}]
    var id = 'bzr' + (++RID), defs = '', body = '';
    list.forEach(function (q, i) {
      var c = 2 * Math.PI * q.r, p = Math.max(0, Math.min(1, q.p || 0)), gid = id + i;
      defs += '<linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:' + q.g[0] + '"/><stop offset="1" style="stop-color:' + q.g[1] + '"/></linearGradient>';
      if (q.ticks) for (var t = 0; t < 60; t++) { var a = t * 6 * Math.PI / 180, r1 = q.r + q.w / 2 + 2.5, r2 = r1 + (t % 5 ? 1.6 : 3.2); body += '<line class="rtick" x1="' + (60 + r1 * Math.sin(a)).toFixed(1) + '" y1="' + (60 - r1 * Math.cos(a)).toFixed(1) + '" x2="' + (60 + r2 * Math.sin(a)).toFixed(1) + '" y2="' + (60 - r2 * Math.cos(a)).toFixed(1) + '"/>'; }
      body += '<circle cx="60" cy="60" r="' + q.r + '" class="rtrk" stroke-width="' + q.w + '"/>' +
        (p > 0 ? '<circle cx="60" cy="60" r="' + q.r + '" class="rval" stroke="url(#' + gid + ')" stroke-width="' + q.w + '" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - p)).toFixed(1) + '" style="--len:' + c.toFixed(1) + '" transform="rotate(-90 60 60)"/>' : '');
    });
    return '<div class="bzring' + (cls ? ' ' + cls : '') + '" style="--sz:' + (size || 150) + 'px"><svg viewBox="0 0 120 120" aria-hidden="true"><defs>' + defs + '</defs>' + body + '</svg><div class="bzrc">' + inner + '</div></div>';
  }
  function seal(st) {   // the badge on the end-of-lecture screen: a vector rosette in the state's colours
    var pts = [], n = 18, id = 'bzs' + (++RID);
    for (var i = 0; i < n * 2; i++) { var a = Math.PI * i / n - Math.PI / 2, r = i % 2 ? 51 : 58; pts.push((60 + r * Math.cos(a)).toFixed(1) + ',' + (60 + r * Math.sin(a)).toFixed(1)); }
    return '<svg class="bzseal ' + st + '" viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="s1"/><stop offset="1" class="s2"/></linearGradient>' +
      '<radialGradient id="' + id + 'h" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>' +
      '<polygon points="' + pts.join(' ') + '" fill="url(#' + id + ')"/><circle cx="60" cy="60" r="43" class="sin"/><circle cx="60" cy="60" r="43" fill="url(#' + id + 'h)"/><circle cx="60" cy="60" r="37" class="sin2"/>' +
      '<path transform="translate(34 33) scale(2.15)" d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12z" class="sbolt"/></svg>';
  }
  function rbadge(r) { return '<span class="bzrb ' + r + '" title="Route ' + r + ': ' + ROUTES[r].name + '">' + r + '</span>'; }
  function attrs(o) { return ' data-act="' + o.act + '"' + (o.lid ? ' data-lid="' + esc(o.lid) + '"' : '') + (o.r ? ' data-r="' + o.r + '"' : ''); }
  function metaChips(lid, r) {
    return '<div class="bzmeta"><span class="bzmc sub" style="--c:' + A.col(subOf(lid).id) + '"><i></i>' + esc(subOf(lid).name) + ' · ' + (preOf(lid) ? 'P' : 'L') + LBY[lid].n + '</span>' +
      '<span class="bzmc">' + rbadge(r) + ROUTES[r].name + '</span><span class="bzmc">' + ico('clock') + 'about ' + mins(est(lid, r)) + '</span><span class="bzmc">' + ico('book') + plural(nCards(lid), 'card') + '</span></div>';
  }
  function stat(ic, val, lab, cls, barP) {
    return '<div class="bzstat ' + (cls || '') + '"><span class="bzsi">' + ico(ic) + '</span><div><b>' + val + '</b><span>' + lab + '</span>' + (barP != null ? '<i class="bzsb"><i style="width:' + barP + '%"></i></i>' : '') + '</div></div>';
  }
  function stack(k, g, w) {   // known / lucky guess / wrong, as one bar with its legend
    return '<div class="bzstack">' + (k ? '<i class="ok" style="flex:' + k + '"></i>' : '') + (g ? '<i class="gs" style="flex:' + g + '"></i>' : '') + (w ? '<i class="no" style="flex:' + w + '"></i>' : '') + '</div>' +
      '<div class="bzleg"><span class="ok">' + k + ' known</span>' + (g ? '<span class="gs">' + g + ' lucky ' + (g === 1 ? 'guess' : 'guesses') + '</span>' : '') + '<span class="no">' + w + ' wrong</span></div>';
  }

  /* ---------- saved progress: S.bz, inside Play's own store (lxplay.v1) ---------- */
  var DEF = { name: 'GIT exam', exam: '2027-01-09', reserve: 2, load: 'normal', th: [85, 65], timer: true, size: 1, per: 0, focus: true, intro: true, track: 'ebe', oType: 'half', nameO: 'GIT OSPE', examO: '' };
  function B() {
    var s = A.store(), b = s.bz || (s.bz = { v: 1 });
    b.cfg = b.cfg || {}; for (var k in DEF) if (b.cfg[k] == null) b.cfg[k] = DEF[k];
    b.lec = b.lec || {}; b.weak = b.weak || {}; b.day = b.day || {}; b.pin = b.pin || {}; b.log = b.log || []; b.exLog = b.exLog || []; b.xs = b.xs || {};
    return b;
  }
  function rec(lid) { var b = B(); return b.lec[lid] || (b.lec[lid] = { st: 'ns', att: [] }); }

  /* ---------- the built app's data: lectures and the Q bank ---------- */
  var LIST = [], LBY = {};
  var isPre = A.isPre || function (l) { return /^prelab\b/i.test((l && l.title) || ''); };
  var preName = A.preName || function (t) { return t; };
  // lectures and prelabs are numbered apart (Physiology · Lecture 4, Physiology · Prelab 1) and listed apart on the dashboard
  A.CAT.forEach(function (s) { var k = [0, 0]; (s.lectures || []).forEach(function (l) { var p = isPre(l) ? 1 : 0, x = { lid: l.id, s: s, l: l, n: ++k[p], pre: !!p }; LIST.push(x); LBY[l.id] = x; }); });
  // The OSPE side (the owner's ask, 2027-01-01: "I study either lectures or prelabs"): the OSPE tab's picture lectures (anatomy,
  // the histology book's OSPE, parasitology) join the list. EBE = the lectures; OSPE = the prelabs and these picture lectures.
  var OLEC = {};
  (window.OCATALOG || []).forEach(function (os) {
    if (/^prelab-/.test(os.id)) return;
    var s = A.CAT.filter(function (c) { return c.id === os.id; })[0], k = 0; if (!s) return;
    (os.lectures || []).forEach(function (l) { if (LBY[l.id]) return; var x = { lid: l.id, s: s, l: l, n: ++k, pre: false, ospe: true }; LIST.push(x); LBY[l.id] = x; (OLEC[s.id] || (OLEC[s.id] = [])).push(l.id); });
  });
  function isO(lid) { return !!(LBY[lid] && LBY[lid].ospe); }
  function trk() { return B().cfg.track === 'ospe' ? 'ospe' : 'ebe'; }
  function trOf(lid) { var x = LBY[lid]; return x && (x.pre || x.ospe) ? 'ospe' : 'ebe'; }
  function onTrack(lid) { return trOf(lid) === trk(); }
  function TL() { return LIST.filter(function (x) { return onTrack(x.lid); }); }
  function preOf(lid) { return !!(LBY[lid] && LBY[lid].pre); }
  function tagOf(lid) { var x = LBY[lid]; return x ? (x.pre ? 'Prelab ' : x.ospe ? 'Pictures ' : 'Lecture ') + x.n : ''; }
  function numOf(lid) { var x = LBY[lid]; return x ? (x.pre ? 'P' : x.ospe ? 'O' : '') + x.n : ''; }
  var EXAM = window.EXAM || [], BANK = {}, QBY = {};
  EXAM.forEach(function (sub) {
    (sub.qs || []).forEach(function (q, i) {
      var key = sub.id + ':' + i, lid = q.lk && q.lk[0]; QBY[key] = q;
      if (lid) (BANK[lid] || (BANK[lid] = [])).push({ key: key, cid: (q.lk[1] && q.lk[1].indexOf(':') > 0) ? q.lk[1] : '', sid: sub.id });
    });
  });
  var BANKOK = EXAM.length > 0;   // false if the Q bank file failed to load
  // The OSPE bank (window.OSPE), on the OSPE side only: every question with choices (the 18 drawn calculation ones need the app's
  // generator, so they stay in the app). Each has a home: its prelab or picture lecture, else its subject's picture lecture or prelab.
  // Answered by typing or with choices (cfg.oType: all typing, or 50/50), checked like the app's OSPE.
  var OB = {}, OALL = [];
  function oHome(sid, lk0) {
    if (lk0 && LBY[lk0] && (LBY[lk0].pre || LBY[lk0].ospe)) return lk0;
    var ol = OLEC[sid] || [];
    if (sid === 'para' && ol.length > 1) { var m = /^para-(\d+)/.exec(lk0 || ''); return m && +m[1] >= 5 ? ol[1] : ol[0]; }   // lectures 1–4 are the protozoa, 5–7 the helminths
    if (ol.length) return ol[0];
    var p = LIST.filter(function (x) { return x.pre && x.s.id === sid; })[0];
    return p ? p.lid : null;
  }
  function owrong(q) { return (q.o || []).concat(q.x || []); }   // the wrong choices, and other ways of writing them
  (window.OSPE || []).forEach(function (sub) {
    (sub.qs || []).forEach(function (q, i) {
      var acc = Array.isArray(q.a) ? q.a : [q.a];
      if (q.gen || !acc[0] || !(q.o && q.o.length)) return;
      var lk0 = q.lk && q.lk[0], home = oHome(sub.id, lk0);
      var x = { key: 'o:' + sub.id + ':' + i, cid: (q.lk && q.lk[1] && q.lk[1].indexOf(':') > 0) ? q.lk[1] : '', sid: sub.id, lid: home || lk0 || '', img: q.img || '', pic: q.img ? 1 : 0 };
      QBY[x.key] = { q: q.q, o: [acc[0]].concat(q.o.slice(0, sub.id === 'anat' ? 3 : 4)), a: 0, w: q.w || '', img: q.img, iw: q.iw, ih: q.ih, ar: q.ar || [], pic: x.pic, ob: 1, acc: acc, wr: owrong(q) };
      if (home) (OB[home] || (OB[home] = [])).push(x);
      OALL.push(x);
    });
  });
  function obN(lid) { return (OB[lid] || []).length; }
  function picN(lid) { return (OB[lid] || []).filter(function (x) { return x.pic; }).length; }
  var OFIX = {};
  function fixCids(lid) {   // a picture question tied to a Study lecture's card: point it at the card of this lecture with the same picture
    if (!lid || OFIX[lid] || !OB[lid]) return;
    var p = A.parsed(lid); if (!p) return;
    OFIX[lid] = 1;
    OB[lid].forEach(function (x) {
      if (p.byId[x.cid] || !x.img) return;
      for (var i = 0; i < p.cards.length; i++) if (p.cards[i].html && p.cards[i].html.indexOf(x.img) >= 0) { x.cid = p.cards[i].id; return; }
    });
  }
  // Typed answers, checked like the app's OSPE: small spelling slips are fine, numbers and Roman numerals must be right,
  // and it must match an accepted answer better than any wrong choice.
  function onorm(t) {
    return String(t || '').toLowerCase().replace(/α/g, ' alpha ').replace(/β/g, ' beta ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ')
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
  function onums(t) { return (String(t || '').replace(/(\d),(?=\d{3}(?!\d))/g, '$1').match(/\d+(?:\.\d+)?/g) || []).map(Number); }
  function oscore(t, tn, a) {
    var n = onorm(a), an = onums(a);
    if (!n) return 0;
    if (an.length && (an.length !== tn.length || an.some(function (v, i) { return Math.abs(v - tn[i]) > Math.abs(v) * 0.015 + 1e-9; }))) return 0;
    var rom = function (x) { return x.split(' ').filter(function (w) { return /^(i|ii|iii|iv|v|vi|vii|viii|ix|x|xi|xii)$/.test(w); }).join(' '); };
    if (rom(n) && rom(n) !== rom(t)) return 0;
    if (t === n) return 1000;
    if (an.length) { var words = function (x) { return x.split(' ').filter(function (w) { return !/^\d+$/.test(w); }); }, nn = words(n), tt = words(t); if (nn.length <= 2 && tt.every(function (w) { return nn.indexOf(w) >= 0; })) return 950; }
    if (lev(t, n) <= Math.max(1, Math.floor(n.length * 0.2))) return 900;
    var tw = t.split(' '), nw = n.split(' ');
    return tw.length <= nw.length + 2 && nw.every(function (w) { return tw.some(function (x) { return x === w || (w.length > 4 && lev(x, w) <= 1); }); }) ? nw.length : 0;
  }
  function typedOk(typed, acc, wrong) {
    var t = onorm(typed), tn = onums(typed);
    if (!t) return false;
    var best = function (list) { return (list || []).reduce(function (m, a) { return Math.max(m, oscore(t, tn, a)); }, 0); }, b = best(acc);
    return b > 0 && b > best(wrong);
  }
  function tyMode() { return B().cfg.oType === 'type' ? 'type' : 'half'; }
  function halfTy(items) {   // the OSPE questions of a set: all typed, or exactly half typed and half with choices
    var os = shuffle(items.filter(function (it) { var q = it.qq || QBY[it.key]; return it.key && (it.t === 'q' || !it.t) && q && q.ob; }));
    os.forEach(function (it, j) { it.ty = tyMode() === 'type' || j < os.length / 2 ? 1 : 0; });
    return items;
  }
  function picSrc(img) { return /^(data:|https?:)/.test(img) ? img : ROOT + 'img/o/' + img; }
  function arrowsSvg(q) {   // the app's slim arrows: a thin yellow line with a dark edge and a small head; a number badge where tip = tail
    if (!q.ar || !q.ar.length) return '';
    var W = q.iw, H = q.ih, m = Math.min(W, H), sw = Math.max(2, m / 140), ow = Math.max(1.2, sw * 0.45), r = Math.max(9, m / 36);
    var s = '<svg class="oar" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
    q.ar.forEach(function (a) {
      var tx = a[0] * W, ty = a[1] * H, sx = a[2] * W, sy = a[3] * H, dx = tx - sx, dy = ty - sy, L = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / L, uy = dy / L;
      var hl = Math.min(sw * 4, L * 0.45), hw = hl * 0.42, bx = tx - ux * hl * 0.8, by = ty - uy * hl * 0.8, hx = tx - ux * hl, hy = ty - uy * hl;
      var head = [tx, ty, hx - uy * hw, hy + ux * hw, bx, by, hx + uy * hw, hy - ux * hw].map(function (v) { return v.toFixed(1); }).join(' ');
      var line = 'M' + sx.toFixed(1) + ' ' + sy.toFixed(1) + 'L' + bx.toFixed(1) + ' ' + by.toFixed(1);
      if (L > 2) s += '<path d="' + line + '" stroke="#000" stroke-opacity=".75" stroke-width="' + (sw + 2 * ow).toFixed(1) + '" stroke-linecap="round" fill="none"/>' +
        '<polygon points="' + head + '" fill="#000" fill-opacity=".75" stroke="#000" stroke-opacity=".75" stroke-width="' + (2 * ow).toFixed(1) + '" stroke-linejoin="round"/>' +
        '<path d="' + line + '" stroke="#ffd400" stroke-width="' + sw.toFixed(1) + '" stroke-linecap="round" fill="none"/><polygon points="' + head + '" fill="#ffd400"/>';
      if (a[4]) s += '<circle cx="' + sx.toFixed(1) + '" cy="' + sy.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="#ffd400" stroke="#000" stroke-width="' + (ow * 1.6).toFixed(1) + '"/>' +
        '<text x="' + sx.toFixed(1) + '" y="' + sy.toFixed(1) + '" dy=".36em" text-anchor="middle" font-size="' + (r * 1.25).toFixed(1) + '" font-weight="700" font-family="sans-serif" fill="#000">' + esc(a[4]) + '</text>';
    });
    return s + '</svg>';
  }
  function picHtml(q, key, cls) {   // tap it to see it big
    if (!q || !q.img) return '';
    return '<button class="bzpic' + (cls ? ' ' + cls : '') + '" type="button" data-act="bz-zoom" data-k="' + esc(key) + '" style="--ar:' + (q.iw / q.ih).toFixed(3) + '" title="See it bigger">' +
      '<img src="' + esc(picSrc(q.img)) + '" alt="OSPE picture" width="' + q.iw + '" height="' + q.ih + '" draggable="false">' + arrowsSvg(q) + '<span class="bzzh">' + ico('eye') + '</span></button>';
  }
  function zoomPic(key) {
    var q = QBY[key]; if (!q || !q.img) return;
    A.overlay('<button class="bzpic big" type="button" data-act="over-close" style="--ar:' + (q.iw / q.ih).toFixed(3) + '" title="Close (Esc)">' +
      '<img src="' + esc(picSrc(q.img)) + '" alt="OSPE picture" width="' + q.iw + '" height="' + q.ih + '" draggable="false">' + arrowsSvg(q) + '</button>', 'zoom');
  }
  var NOBANK = '<p class="bznote warn">' + '{I} The Q bank didn’t load, so only the lectures’ own questions are offered. Reload the page (F5) to get it back.</p>';
  function title(lid) { return LBY[lid] ? LBY[lid].l.title : lid; }
  function subOf(lid) { return LBY[lid] ? LBY[lid].s : { id: 'mix', name: '' }; }
  function nCards(lid) { return LBY[lid] ? LBY[lid].l.cards || 0 : 0; }
  function cardTitle(cid) {
    var p = A.parsed(lidOf(cid)), c = p && p.byId[cid];
    if (c) return c.title;
    var w = B().weak[cid]; if (w && w.title) return w.title;
    var s = String(cid).split(':')[1] || cid; s = s.replace(/-/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function secOf(cid) { var p = A.parsed(lidOf(cid)), c = p && p.byId[cid]; return c && p.secs[c.sec] ? p.secs[c.sec].t : ''; }
  function loadAll(lids, cb) {
    var left = 0, seen = {};
    lids.forEach(function (l) { if (l && LBY[l] && !seen[l]) { seen[l] = 1; left++; } });
    if (!left) return cb();
    Object.keys(seen).forEach(function (l) { A.getLec(l, function () { if (--left === 0) cb(); }); });
  }
  // What Play's parse leaves out: the lecture's summary ("big3"), its quick checks, and its own quiz questions tied to the card before each
  var RAW = {};
  function raw(lid) {
    if (RAW[lid]) return RAW[lid];
    if (!window.LEC || !window.LEC[lid]) return { big: '', checks: '', quiz: [] };
    var box = document.createElement('div'); box.innerHTML = window.LEC[lid];
    each(box.querySelectorAll('img'), function (im) { var s = im.getAttribute('src') || ''; if (!/^(https?:|data:|\.\.?\/)/.test(s)) im.setAttribute('src', ROOT + s); im.removeAttribute('loading'); });
    each(box.querySelectorAll('button.dz'), function (b) { var im = b.querySelector('.opw') || b.querySelector('img'); if (im) b.parentNode.replaceChild(im, b); });   // .opw: an OSPE picture with its arrows
    each(box.querySelectorAll('figcaption'), function (fc) { fc.textContent = clean(fc.textContent.replace(/·\s*tap to zoom\s*$/i, '')); });
    var big = box.querySelector('.big3'), chk = box.querySelector('.checks-wrap .checks'), quiz = [], last = '';
    if (big) { var h = big.querySelector('h3'); if (h) h.parentNode.removeChild(h); }
    each(box.querySelectorAll('article.chunk'), function (a) {
      if (!a.classList.contains('quizq')) { last = a.id; return; }
      var o = []; each(a.querySelectorAll('.opt'), function (x) { o.push(clean(x.textContent)); });
      var h3 = a.querySelector('h3');
      if (o.length > 1 && h3) quiz.push({ key: 'lq:' + lid + ':' + quiz.length, cid: last, q: { q: clean(h3.textContent), o: o, a: +a.getAttribute('data-ans') || 0, w: a.getAttribute('data-why') || '' } });
    });
    return (RAW[lid] = { big: big ? big.innerHTML : '', checks: chk ? chk.innerHTML : '', quiz: quiz });
  }
  function pools() { var m = MO(); return m && m.pools ? m.pools() : { mech: [], errs: [] }; }
  function mechBy(id) { var l = pools().mech; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function errBy(id) { var l = pools().errs; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }

  /* ---------- dates and the exam ---------- */
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function mid(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function dkey(t) { var d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dname(t) { var d = new Date(t); return WD[d.getDay()] + ' ' + d.getDate() + ' ' + MN[d.getMonth()]; }
  function examT() { var c = B().cfg, m = /^(\d{4})-(\d\d)-(\d\d)$/.exec((trk() === 'ospe' ? c.examO || c.exam : c.exam) || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : 0; }
  function exName() { var c = B().cfg; return trk() === 'ospe' ? c.nameO || DEF.nameO : c.name; }
  function addDays(t, n) { var d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); }
  function daysBetween(a, b) { return Math.round((mid(b) - mid(a)) / DAY); }
  function when(t) {
    if (!t) return 'done';
    var ms = t - Date.now(); if (ms <= 0) return 'now';
    if (ms < HOUR) return 'in ' + Math.max(1, Math.round(ms / 6e4)) + ' min';
    var d = daysBetween(Date.now(), t);
    return d <= 0 ? 'later today' : d === 1 ? 'tomorrow' : dname(t);
  }

  /* ---------- lecture states and routes ---------- */
  var STN = { ns: 'Not started', ip: 'In progress', fp: 'First pass cleared', nr: 'Needs revision', rc: 'Revision completed' };
  function stOf(lid) { var r = B().lec[lid]; return (r && r.st) || 'ns'; }
  function isClr(lid) { var s = stOf(lid); return s === 'fp' || s === 'nr' || s === 'rc'; }
  function chip(lid) { var s = stOf(lid); return '<span class="bzst ' + s + '">' + STN[s] + '</span>'; }
  var ROUTES = {
    A: { name: 'First time studying', steps: ['scan', 'chal', 'repair'], blurb: 'Read it fast, test yourself, fix what slipped.' },
    B: { name: 'Studied it before', steps: ['diag', 'read', 'repair'], blurb: 'A few questions first, then read only what they show you missed.' },
    C: { name: 'Rapid revision', steps: ['weak', 'prac', 'fb'], blurb: 'Your weak spots, then fresh questions on them.' }
  };
  var STEPN = { scan: 'Rapid scan', chal: 'Blitz challenge', repair: 'Knowledge repair', diag: 'Diagnostic questions', read: 'Targeted reading', weak: 'Weak concepts', prac: 'Retrieval practice', fb: 'Feedback' };
  function chalN(lid) { return Math.max(10, Math.min(15, Math.round(nCards(lid) * 0.75))); }
  function diagN(lid) { return Math.max(6, Math.min(8, Math.round(nCards(lid) * 0.4))); }
  function scanMin(lid) { return Math.max(10, Math.round(((LBY[lid] && LBY[lid].l.minutes) || 6) * 1.6)); }   // never cut to fit: long lectures take longer
  function est(lid, r) {
    r = r || recRoute(lid);
    if (r === 'B') return Math.round(diagN(lid) * 0.8 + ((LBY[lid] && LBY[lid].l.minutes) || 6) * 0.6 + 6);
    if (r === 'C') return 8 + Math.min(8, openW(lid).length);
    return Math.round(scanMin(lid) + chalN(lid) * 0.8 + 6);
  }
  function playKnown(lid) {   // how much of it Play already has evidence for (boss runs, modes)
    var s = A.store(), seen = {}, n = 0, r = s.lec && s.lec[lid], cx = s.cx || {}, k;
    if (r && r.c) for (k in r.c) if (r.c[k] && (r.c[k].s || r.c[k].b)) seen[k] = 1;
    for (k in cx) if (cx[k] && cx[k].l === lid && cx[k].ok) seen[k] = 1;
    for (k in seen) n++;
    return Math.min(1, n / Math.max(1, nCards(lid)));
  }
  function recRoute(lid) {
    var r = B().lec[lid];
    if (r && r.run) return r.run.r;
    if (isClr(lid)) return 'C';
    if ((r && r.att && r.att.length) || playKnown(lid) >= 0.3) return 'B';
    return 'A';
  }
  function whyRoute(lid) {
    if (isClr(lid)) return openW(lid).length ? 'You cleared it; ' + plural(openW(lid).length, 'weak spot') + ' left.' : 'You cleared it. A quick check keeps it fresh.';
    var k = playKnown(lid);
    if (k >= 0.3) return 'Play shows you’ve met ' + pct(k, 1) + '% of its cards.';
    var r = B().lec[lid]; if (r && r.att && r.att.length) return 'You’ve answered its questions before.';
    return 'Nothing studied here yet.';
  }

  /* ---------- Nemesis Lite: the weak-concept queue ---------- */
  var GAPS = [0, 1, 3, 7];   // later in this session, tomorrow, in 3 days, in 7 days (if the exam leaves room)
  function weakAdd(cid, lid, key, why, conf) {
    if (!cid) return null;
    var b = B(), now = Date.now(), w = b.weak[cid];
    if (!w) w = b.weak[cid] = { cid: cid, lid: lid || lidOf(cid), title: cardTitle(cid), qs: [], err: 0, guess: 0, cw: 0, t0: now, n: 0, ok: 0 };
    if (key && w.qs.indexOf(key) < 0) w.qs.push(key);
    if (w.res) { w.res = 0; w.back = (w.back || 0) + 1; }   // forgotten again
    if (why === 'guess') w.guess++; else { w.err++; if (conf === 'sure') w.cw++; }
    w.conf = conf || w.conf || null; w.last = now; w.stage = 0; w.next = now;
    save(); return w;
  }
  function weakUndo(cid, why) {   // a confidence tap changed: take back what it added
    var b = B(), w = b.weak[cid]; if (!w) return;
    if (why === 'guess') w.guess = Math.max(0, w.guess - 1);
    if (why === 'sure') w.cw = Math.max(0, w.cw - 1);
    if (!w.err && !w.guess && !w.back) delete b.weak[cid];
    save();
  }
  function fitNext(t, stage) {
    var ex = examT(), now = Date.now();
    if (!ex || t <= ex - 12 * HOUR) return t;
    var rv = mid(addDays(ex, -B().cfg.reserve)) + 9 * HOUR;   // the morning of the first revision day
    if (rv > now + 6 * HOUR && rv < t) return rv;
    if (stage >= 2) return 0;   // no room for another check before the exam: it counts as fixed
    return Math.max(now + 6 * HOUR, Math.min(t, ex - 12 * HOUR));
  }
  function weakHit(cid, ok) {
    var b = B(), w = b.weak[cid], now = Date.now(); if (!w || w.res) return null;
    if (now - (w.last || w.t0) > 20 * HOUR) { var lr = rec(w.lid); lr.dr = lr.dr || { n: 0, ok: 0 }; lr.dr.n++; if (ok) lr.dr.ok++; }   // remembered on a later day?
    w.n++; w.last = now;
    if (ok) {
      w.ok++; w.stage = (w.stage || 0) + 1;
      var nx = w.stage >= GAPS.length ? 0 : fitNext(now + GAPS[w.stage] * DAY, w.stage);
      if (!nx) { w.res = now; w.next = 0; } else w.next = nx;
    } else { w.err++; w.stage = 1; w.next = fitNext(now + DAY, 1); }
    save(); return w;
  }
  function weakOff(cid, key) {   // a typed answer you counted right after all: take back its miss
    var b = B(), w = b.weak[cid]; if (!w) return;
    w.err = Math.max(0, w.err - 1); var i = w.qs.indexOf(key); if (i >= 0) w.qs.splice(i, 1);
    if (!w.err && !w.guess && !w.back && !w.cw) delete b.weak[cid];
    save();
  }
  function prio(w, now) { return w.err * 2 + w.cw * 3 + w.guess + (w.back || 0) * 2 + Math.max(0, (now - (w.next || now)) / DAY); }
  function openW(lid) {
    var b = B(), now = Date.now(), out = [];
    for (var k in b.weak) { var w = b.weak[k]; if (!w.res && (lid ? w.lid === lid : onTrack(w.lid))) out.push(w); }
    return out.sort(function (x, y) { return prio(y, now) - prio(x, now); });
  }
  function dueW(lid) { var now = Date.now(); return openW(lid).filter(function (w) { return w.next && w.next <= now; }); }
  function badges(w) {
    var o = [];
    if (w.cw) o.push('<span class="bzb red">sure but wrong' + (w.cw > 1 ? ' ×' + w.cw : '') + '</span>');
    if (w.err) o.push('<span class="bzb">' + plural(w.err, 'miss', 'misses') + '</span>');
    if (w.guess) o.push('<span class="bzb gold">guessed' + (w.guess > 1 ? ' ×' + w.guess : '') + '</span>');
    if (w.back) o.push('<span class="bzb red">forgotten again</span>');
    return o.join('');
  }

  /* ---------- the planner ---------- */
  var LOADF = { light: 0.7, normal: 1, intensive: 1.35 }, LOADN = { light: 'Light', normal: 'Normal', intensive: 'Intensive' };
  function queue() {   // lectures not cleared yet: started first, then those you put on today, then one subject after another
    var b = B(), today = dkey(Date.now()), ip = [], pinT = [], rest = [], later = [];
    var tl = TL(), bySub = A.CAT.map(function (s) { return tl.filter(function (x) { return x.s.id === s.id && !isClr(x.lid); }).map(function (x) { return x.lid; }); });
    var rr = [];
    for (var r = 0; r < 50; r++) { var any = false; bySub.forEach(function (l) { if (l[r]) { rr.push(l[r]); any = true; } }); if (!any) break; }
    rr.forEach(function (lid) {
      var x = b.lec[lid], pin = b.pin[lid];
      if (x && x.run) ip.push(lid);
      else if (pin === today) pinT.push(lid);
      else if (pin === 'later:' + today) later.push(lid);
      else rest.push(lid);
    });
    return { list: ip.concat(pinT, rest, later), fixed: ip.length + pinT.length, later: later };
  }
  function plan() {
    var b = B(), now = Date.now(), t0 = mid(now), ex = examT();
    var daysLeft = ex ? daysBetween(now, ex) : null;   // days before the exam day, today included
    var avail = daysLeft == null ? 7 : Math.max(1, daysLeft);
    var reserve = daysLeft == null ? 0 : Math.max(0, Math.min(b.cfg.reserve, avail - 1));
    var studyN = Math.max(1, avail - reserve);
    var Q = queue(), left = Q.list, est0 = {}, total = 0;
    left.forEach(function (lid) { est0[lid] = est(lid); total += est0[lid]; });
    var doneToday = [], doneMin = 0, seenD = {};
    b.log.forEach(function (e) { if (e.lid && e.k !== 'C' && e.t >= t0 && !seenD[e.lid] && isClr(e.lid)) { seenD[e.lid] = 1; doneToday.push(e.lid); doneMin += est(e.lid, e.k); } });
    var load = b.day[dkey(now)] || b.cfg.load, f = LOADF[load] || 1, perDay = (total + doneMin) / studyN;
    var today = [], tm = 0, laterSet = {};
    Q.later.forEach(function (l) { laterSet[l] = 1; });
    if (b.cfg.per > 0) {
      var want = Math.max(Q.fixed, Math.round(b.cfg.per * f) - doneToday.length);
      left.forEach(function (lid) { if (today.length < want && !laterSet[lid]) { today.push(lid); tm += est0[lid]; } });
    } else {
      var budget = perDay * f - doneMin;
      for (var i = 0; i < left.length; i++) {
        var lid = left[i]; if (laterSet[lid]) continue;
        if (i < Q.fixed || (!today.length && budget > 0) || tm + est0[lid] * 0.5 <= budget) { today.push(lid); tm += est0[lid]; } else break;
      }
    }
    var inToday = {}; today.forEach(function (l) { inToday[l] = 1; });
    var rest = left.filter(function (l) { return !inToday[l]; }), days = [], restT = 0;
    rest.forEach(function (l) { restT += est0[l]; });
    var fut = studyN - 1, per2 = fut > 0 ? restT / fut : restT, j = 0;
    for (var d = 1; d <= fut; d++) {
      var dl = [], dm = 0;
      while (j < rest.length && (d === fut || !dl.length || dm + est0[rest[j]] * 0.5 <= per2)) { dl.push(rest[j]); dm += est0[rest[j]]; j++; }
      days.push({ t: addDays(t0, d), lids: dl, min: dm });
    }
    var over = rest.slice(j);   // more than the days can hold (only with no exam date)
    var revDays = []; for (var r2 = 0; r2 < reserve; r2++) revDays.push(addDays(t0, studyN + r2));
    var dueN = dueW(null).length;
    return { doneToday: doneToday, ex: ex, daysLeft: daysLeft, reserve: reserve, studyN: studyN, left: left, total: total, perDay: perDay, load: load, est: est0,
      today: today, todayMin: tm, days: days, over: over, revDays: revDays, dueN: dueN, revMin: dueN ? Math.max(10, Math.round(dueN * 1.2)) : 0,
      perLec: left.length / studyN };
  }

  /* ---------- page frame, timer, keys ---------- */
  function stopAll() {
    clearInterval(TIMER); TIMER = 0; PAGE = null;
    if (A.stop) A.stop();
    var m = MO(); if (m && m.stop) m.stop();
  }
  function frame(inner, cls) { return '<div class="bz page' + (cls ? ' ' + cls : '') + '" style="--bzfs:' + (B().cfg.size || 1) + '">' + inner + '</div>'; }
  function modeSw() { if (window.LXGATE) return ''; return '<div class="modesw"><button type="button" data-act="bz-play">Play</button><button type="button" class="on" aria-current="page">' + ico('bolt') + 'BLITZ</button></div>'; }
  function trackSw(back) {   // EBE (the lectures) or OSPE (the prelabs and the pictures)
    var t = trk(), bt = function (v, a, b) { return '<button type="button" data-act="bz-track" data-v="' + v + '"' + (back ? ' data-b="' + back + '"' : '') + (t === v ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '><b>' + a + '</b><small>' + b + '</small></button>'; };
    return '<div class="bztrk" role="group" aria-label="What you study (T)" title="T switches">' + bt('ebe', 'EBE', 'lectures') + bt('ospe', 'OSPE', 'prelabs + pictures') + '</div>';
  }
  function tools(o) {
    return '<div class="bztools">' + (B().cfg.timer && o && o.timer ? '<span class="bztime mono" id="bztime"></span>' : '') +
      (o && o.focus ? '<button class="tg bzfbtn' + (B().cfg.focus !== false ? ' on' : '') + '" type="button" data-act="bz-focus" title="Focus: one card at a time (F)">' + ico('eye') + ' Focus</button>' : '') +
      (o && o.size ? '<button class="tg" type="button" data-act="bz-size" data-d="-1" title="Smaller text (−)">A−</button><button class="tg" type="button" data-act="bz-size" data-d="1" title="Bigger text (+)">A+</button>' : '') + '</div>';
  }
  function setPage(p) {
    PAGE = p; p.t = Date.now();
    clearInterval(TIMER); TIMER = 0;
    if (p.clock) {
      var tickF = function () {
        var el = $('bztime'); if (!el) return;
        var off = !p.exam && (FRZ || Date.now() - ACT > IDLE);   // the exam clock only stops when you leave the tab
        el.textContent = p.clock() + (off ? ' · paused' : ''); el.classList.toggle('off', !!(off || (p.exam && B().ex && !B().ex.end)));
      };
      tickF(); TIMER = setInterval(tickF, 1000);
    }
    A.setKeys(function (e) { return PAGE && PAGE.key ? PAGE.key(e) : false; });
  }
  /* The timer counts only while you're here: it stops the moment the tab is hidden (another tab, minimised) and after 5 minutes
     with no mouse, key or scroll (a video on another screen or the phone); the time away is left out, and you're told when you're back. */
  function clockNow() { return Math.min(FRZ || Date.now(), ACT + IDLE); }
  function spent(run) {   // time on this step: what was saved plus this visit
    return (run.ms || 0) + Math.max(0, clockNow() - (PAGE ? PAGE.t : clockNow()));
  }
  function keepTime(run) { if (run && PAGE) { run.ms = spent(run); PAGE.t = clockNow(); } }
  function cameBack(gap) {
    if (gap < 1000 || !PAGE) return;
    PAGE.t += gap;
    if (gap >= 6e4 && PAGE.clock && !PAGE.exam) awayNote('Timer paused while you were away · ' + Math.round(gap / 6e4) + ' min not counted');
  }
  function awayNote(t) {
    var n = document.createElement('div'); n.className = 'bzaway'; n.setAttribute('role', 'status');
    n.innerHTML = ico('clock') + '<span>' + esc(t) + '</span>'; document.body.appendChild(n);
    setTimeout(function () { n.classList.add('go'); }, 5200); setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); }, 5800);
  }
  function wake() {
    var n = Date.now(); if (n - ACT < 700) return;
    if (!FRZ && n - ACT > IDLE) cameBack(n - ACT - IDLE);
    ACT = n;
  }
  ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(function (ev) { window.addEventListener(ev, wake, { passive: true, capture: true }); });
  document.addEventListener('visibilitychange', function () {
    var onExam = PAGE && PAGE.exam, ex = B().ex;
    if (document.hidden) {
      if (!FRZ) FRZ = clockNow();
      if (onExam) pauseExam();
    } else if (FRZ) {
      var n = Date.now(), gap = n - FRZ; FRZ = 0; ACT = n; cameBack(gap);
      if (onExam && ex && !ex.done && ex.paused != null) { ex.end = n + ex.paused; delete ex.paused; save(); }
    }
  });
  function stdKeys(e, o) {
    var k = e.key;
    if (e.repeat && (k === 'Enter' || k === ' ' || k === 'ArrowRight')) return true;   // a held key doesn't race through
    if (k === 'Escape') { exitNow(); return true; }
    if ((k === 'Enter' || k === 'ArrowRight' || k === ' ') && o.next) { o.next(); return true; }
    if (k === 'ArrowLeft' && o.prev) { o.prev(); return true; }
    if ((k === '+' || k === '=') && o.size) { size(1); return true; }
    if ((k === '-' || k === '_') && o.size) { size(-1); return true; }
    var d = +k; if (d >= 1 && d <= 9 && o.digit) { o.digit(d - 1); return true; }
    var c = { k: 'sure', u: 'unsure', g: 'guess' }[k.toLowerCase()]; if (c && o.conf) { o.conf(c); return true; }
    return false;
  }
  function size(d) { var b = B(); b.cfg.size = Math.max(0.85, Math.min(1.5, Math.round(((b.cfg.size || 1) + d * 0.1) * 100) / 100)); save(); var el = document.querySelector('.bz'); if (el) el.style.setProperty('--bzfs', b.cfg.size); }

  function calmNow() { return !!A.store().set.calm || !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function glide(el, smooth) {   // bring a card to the reading line, below the sticky header
    var top = document.querySelector('.bztop'), hh = top ? top.getBoundingClientRect().height : 0, r = el.getBoundingClientRect(), room = window.innerHeight - hh;
    var y = window.pageYOffset + r.top - hh - (r.height < room - 48 ? (room - r.height) * 0.38 : 14);
    GLIDE = Date.now() + (smooth ? 850 : 150);
    window.scrollTo({ top: Math.max(0, y), behavior: smooth && !calmNow() ? 'smooth' : 'auto' });
  }
  window.addEventListener('scroll', function () {
    if (SCRQ || !PAGE || !PAGE.scroll) return;
    SCRQ = 1; (window.requestAnimationFrame || setTimeout)(function () { SCRQ = 0; if (PAGE && PAGE.scroll) PAGE.scroll(); });
  }, { passive: true });
  function intro() { if (B().cfg.intro !== false && !calmNow() && window.LXBLITZFX) window.LXBLITZFX.intro({ sound: !!A.store().set.sound }); }

  /* ---------- the dashboard ---------- */
  function quick(P) {
    var b = B(), dueN = P.dueN;
    if (dueN >= 8) return { act: 'bz-rev', label: 'Revise ' + plural(dueN, 'weak concept'), sub: 'About ' + mins(P.revMin) + '. Then your lectures.' };
    var nx = P.today.filter(function (l) { return !isClr(l); })[0] || P.left[0];
    if (nx) { var r = recRoute(nx), run = rec(nx).run; return { act: run ? 'bz-cont' : 'bz-route', lid: nx, r: r, label: (run ? 'Continue: ' : 'Start: ') + title(nx), sub: subOf(nx).name + ' · ' + ROUTES[r].name + ' · about ' + mins(est(nx, r)) }; }
    if (dueN) return { act: 'bz-rev', label: 'Revise ' + plural(dueN, 'weak concept'), sub: 'About ' + mins(P.revMin) };
    return { act: 'bz-exam', label: 'Practice exam', sub: 'Every lecture is cleared. Mix them in an exam.' };
  }
  function running(id) { var b = B(); if (id === '*rev') return !!b.rev; if (id === '*exam') return !!(b.ex && !b.ex.done); return !!(b.lec[id] && b.lec[id].run); }
  function runLabel(id) {
    var b = B();
    if (id === '*rev') return 'Revision · ' + STEPN[ROUTES.C.steps[b.rev.k]];
    if (id === '*exam') return 'Practice exam · ' + plural(b.ex.qs.filter(exA).length, 'answer') + ' of ' + b.ex.qs.length;
    var run = b.lec[id].run; return title(id) + ' · step ' + (run.k + 1) + ' of 3, ' + STEPN[ROUTES[run.r].steps[run.k]];
  }
  function accAll() {
    var n = 0, ok = 0, solid = 0;
    TL().forEach(function (x) { var r = B().lec[x.lid]; (r && r.att || []).forEach(function (a) { if (a.k === 'chal' || a.k === 'diag' || a.k === 'prac') { n += a.n; ok += a.ok; solid += a.solid == null ? a.ok : a.solid; } }); });
    B().exLog.forEach(function (e) { if ((e.tr || 'ebe') === trk()) { n += e.n; ok += e.ok; solid += e.ok; } });
    return { n: n, ok: ok, solid: solid };
  }
  function laterRecall() { var n = 0, ok = 0; TL().forEach(function (x) { var r = B().lec[x.lid]; if (r && r.dr) { n += r.dr.n; ok += r.dr.ok; } }); return { n: n, ok: ok }; }
  function covAll() {   // cards read in BLITZ's reader
    var n = 0, tot = 0;
    TL().forEach(function (x) { tot += nCards(x.lid); var r = B().lec[x.lid]; if (r && r.cr) n += Math.min(nCards(x.lid), Object.keys(r.cr).length); });
    return { n: n, tot: tot };
  }
  function showDash() {
    stopAll(); window.scrollTo(0, 0);
    var b = B(), s = A.store(); s.set.view = 'blitz'; if (!b.t0) b.t0 = Date.now(); save();
    var T = trk(), O = T === 'ospe', L = TL(), P = plan(), q = quick(P), clr = L.filter(function (x) { return isClr(x.lid); }).length, tot = L.length;
    var preT = L.filter(function (x) { return x.pre; }), preC = preT.filter(function (x) { return isClr(x.lid); }).length, picT = L.filter(function (x) { return x.ospe; }), picC = picT.filter(function (x) { return isClr(x.lid); }).length;
    var lecT = tot - preT.length - picT.length, lecC = clr - preC - picC;
    var acc = accAll(), lr = laterRecall(), cov = covAll(), openL = openW(null), dueL = dueW(null);
    var last = b.last && running(b.last) && (b.last.charAt(0) === '*' || onTrack(b.last)) ? b.last : null;   // the other side's lecture waits there
    var runway = P.ex ? Math.max(1, daysBetween(b.t0, P.ex)) : 1, dl = P.daysLeft == null ? 0 : Math.max(0, P.daysLeft);
    var big = !P.ex ? '—' : P.daysLeft < 0 ? '✓' : dl, unit = !P.ex ? 'no date set' : P.daysLeft < 0 ? 'exam passed' : dl === 1 ? 'day left' : dl === 0 ? 'exam day' : 'days left';

    var hero = '<div class="bzclock">' + rings([{ r: 52, w: 6, p: P.ex ? dl / runway : 0, g: ['#ffd36b', '#ff7ac8'], ticks: 1 }, { r: 41, w: 6, p: clr / tot, g: ['#5fe1ff', '#9d8cff'] }], '<b>' + big + '</b><span>' + unit + '</span>', 172, 'big') +
      '<div class="bzcl"><span class="mono">' + esc(exName()) + '</span><b>' + (P.ex ? dname(P.ex) : 'Set the date') + '</b>' +
      '<span class="bzlg"><i class="gd"></i>' + (P.ex && P.daysLeft > 0 ? P.studyN + ' study ' + (P.studyN === 1 ? 'day' : 'days') + (P.reserve ? ' + ' + P.reserve + ' for revision' : '') : 'the countdown') + '</span>' +
      '<span class="bzlg"><i class="cy"></i>' + pct(clr, tot) + '% of the syllabus cleared</span>' +
      '<button class="tg sm" type="button" data-act="bz-set">' + ico('sliders') + ' Change</button></div></div>';

    var mission;
    if (last) {
      var lr0 = last.charAt(0) === '*' ? null : last;
      mission = '<span class="mono bzeye">' + ico('play') + ' Pick up where you left off</span><h2>' + esc(last === '*rev' ? 'Revision' : last === '*exam' ? 'Practice exam' : title(last)) + '</h2>' +
        (lr0 ? metaChips(lr0, getRun(lr0).r) : '') + '<p class="soft">' + esc(runLabel(last)) + '</p>' +
        '<div class="bzmbtns"><button class="btn big bzgo1" type="button" data-act="bz-resume">' + ico('play') + ' Resume <kbd>Enter</kbd></button>' +
        (q.lid !== last ? '<button class="btn ghost" type="button"' + attrs(q) + '>' + esc(q.label) + '</button>' : '') + '</div>';
    } else if (q.lid) {
      var going = !!rec(q.lid).run;
      mission = '<span class="mono bzeye">' + ico('bolt') + (going ? ' Continue' : ' Next up') + '</span><h2>' + esc(title(q.lid)) + '</h2>' + metaChips(q.lid, q.r) +
        '<p class="soft">' + esc(ROUTES[q.r].blurb) + ' ' + esc(whyRoute(q.lid)) + '</p>' +
        '<div class="bzmbtns"><button class="btn big bzgo1" type="button"' + attrs(q) + '>' + ico('bolt') + (going ? ' Continue' : ' Start') + ' <kbd>Enter</kbd></button>' +
        '<button class="tg" type="button" data-act="bz-lec" data-lid="' + esc(q.lid) + '">Other routes</button></div>';
    } else {
      mission = '<span class="mono bzeye">' + ico('bolt') + ' Next up</span><h2>' + esc(q.label) + '</h2><p class="soft">' + esc(q.sub) + '</p>' +
        '<div class="bzmbtns"><button class="btn big bzgo1" type="button"' + attrs(q) + '>' + ico('bolt') + ' Go <kbd>Enter</kbd></button></div>';
    }
    var mC = q.lid ? A.col(subOf(q.lid).id) : last && last.charAt(0) !== '*' ? A.col(subOf(last).id) : '#ffd36b';
    if (last && last.charAt(0) !== '*') mC = A.col(subOf(last).id);

    var doneT = P.doneToday.length, todayAll = doneT + P.today.length;
    var todayRows = P.today.map(function (lid, i) {
      var r = recRoute(lid), run = rec(lid).run, c = A.col(subOf(lid).id);
      return '<li class="bztk' + (i === 0 ? ' first' : '') + (run ? ' ip' : '') + '" style="--c:' + c + '"><span class="bzhexn"><span>' + numOf(lid) + '</span></span>' +
        '<button class="bzlrow" type="button" data-act="bz-lec" data-lid="' + esc(lid) + '"><b>' + esc(title(lid)) + '</b><small>' + esc(subOf(lid).name) + (run ? ' · <em>in progress</em>' : '') + '</small></button>' +
        '<span class="bztkm">' + rbadge(r) + '<span>' + ico('clock') + mins(P.est[lid] || est(lid)) + '</span></span>' +
        '<span class="bztkb"><button class="btn sm' + (i === 0 ? '' : ' ghost') + '" type="button" data-act="' + (run ? 'bz-cont' : 'bz-route') + '" data-lid="' + esc(lid) + '" data-r="' + r + '">' + (run ? 'Continue' : 'Start') + '</button>' +
        '<button class="bzx" type="button" data-act="bz-pin" data-lid="' + esc(lid) + '" data-p="later" title="Not today: move it to another day">' + ico('x') + '</button></span></li>';
    }).join('') + P.doneToday.map(function (lid) {
      return '<li class="bztk fin" style="--c:' + A.col(subOf(lid).id) + '"><span class="bzhexn"><span>' + ico('check') + '</span></span><button class="bzlrow" type="button" data-act="bz-lec" data-lid="' + esc(lid) + '"><b>' + esc(title(lid)) + '</b><small>' + esc(subOf(lid).name) + ' · ' + STN[stOf(lid)] + '</small></button></li>';
    }).join('');

    var weakRows = openL.slice(0, 6).map(function (w) {
      var pr = prio(w, Date.now());
      return '<li><span class="bzthreat" style="--p:' + Math.min(100, Math.round(pr * 14)) + '%"><i></i></span><button class="bzlrow" type="button" data-act="bz-lec" data-lid="' + esc(w.lid) + '"><b>' + esc(w.title || cardTitle(w.cid)) + '</b><small>' + esc(title(w.lid)) + ' · back ' + when(w.next) + '</small></button><span class="bzbs">' + badges(w) + '</span></li>';
    }).join('');

    var subs = A.CAT.map(function (sb) {
      var ls = (sb.lectures || []).filter(function (l) { return !preOf(l.id); }), n = ls.filter(function (l) { return isClr(l.id); }).length, c = A.col(sb.id);
      if (!ls.length) return '';
      return '<div class="bzsub" style="--c:' + c + '">' + rings([{ r: 48, w: 13, p: n / ls.length, g: [c, '#ffffff'] }], '<b>' + n + '</b>', 50) +
        '<div class="bzsubt"><div class="bzsubh"><b>' + esc(sb.name) + '</b><span class="mono soft">' + n + ' / ' + ls.length + '</span></div><div class="bzhexes">' + ls.map(function (l) {
          return '<button class="bzhex ' + stOf(l.id) + '" type="button" data-act="bz-lec" data-lid="' + esc(l.id) + '" title="' + esc(l.title + ' · ' + STN[stOf(l.id)]) + '"><span>' + LBY[l.id].n + '</span></button>'; }).join('') + '</div></div></div>';
    }).join('');
    var grp = function (xs, lab, ic) {   // by subject, like the lectures: Physiology prelabs, Anatomy pictures…
      return A.CAT.map(function (sb) {
        var ps = xs.filter(function (x) { return x.s.id === sb.id; }), n = ps.filter(function (x) { return isClr(x.lid); }).length, c = A.col(sb.id);
        if (!ps.length) return '';
        return '<div class="bzpsub" style="--c:' + c + '"><div class="bzpsubh">' + rings([{ r: 48, w: 13, p: n / ps.length, g: [c, '#ffffff'] }], '<b>' + n + '</b>', 40) +
          '<b>' + esc(sb.name) + ' ' + lab + '</b><span class="mono soft">' + n + ' / ' + ps.length + '</span></div><div class="bzpreg">' + ps.map(function (x) {
            var st = stOf(x.lid);
            return '<button class="bzpre ' + st + '" type="button" data-act="bz-lec" data-lid="' + esc(x.lid) + '" title="' + esc(x.l.title + ' · ' + STN[st]) + '">' +
              '<span class="bzhex ' + st + '"><span>' + ico(st === 'rc' ? 'check' : ic) + '</span></span>' +
              '<span class="bzpret"><b>' + esc(preName(x.l.title)) + '</b><small><i></i>' + tagOf(x.lid) + ' · ' + STN[st] + (obN(x.lid) ? ' · ' + plural(obN(x.lid), 'OSPE question') : '') + '</small></span></button>';
          }).join('') + '</div></div>';
      }).join('');
    };
    var pres = grp(preT, 'prelabs', 'flask'), pics = grp(picT, 'pictures', 'eye');

    var tl = [{ t: Date.now(), lids: P.today, min: P.todayMin + P.revMin, cls: 'now', lab: 'Today' }]
      .concat(P.days.map(function (d) { return { t: d.t, lids: d.lids, min: d.min }; }))
      .concat(P.revDays.map(function (t) { return { t: t, rev: 1, cls: 'rev' }; }));
    if (P.ex && P.daysLeft >= 0 && P.daysLeft > 0) tl.push({ t: P.ex, cls: 'ex' });
    var maxM = Math.max.apply(null, tl.map(function (d) { return d.min || 0; }).concat([60]));
    var tlHtml = tl.map(function (d) {
      var dt = new Date(d.t), body = d.cls === 'ex' ? ico('flag') + '<small>' + esc(exName()) + '</small>' : d.rev ? ico('repeat') + '<small>Revision</small>' :
        '<span class="bzdm"><i style="height:' + Math.max(4, Math.round((d.min || 0) / maxM * 100)) + '%"></i></span><small>' + (d.lids.length ? plural(d.lids.length, 'lecture') + '<br>' + mins(d.min) : 'catch-up') + '</small>';
      return '<li class="' + (d.cls || '') + '" title="' + esc((d.lids || []).map(title).join(' · ')) + '"><span class="mono">' + (d.lab || WD[dt.getDay()]) + '</span><b>' + dt.getDate() + '</b><span class="mono soft">' + MN[dt.getMonth()] + '</span>' + body + '</li>';
    }).join('');
    var daysList = P.days.map(function (d) {
      return '<li><span class="mono">' + dname(d.t) + '</span><span>' + (d.lids.length ? d.lids.map(function (l) { return esc(title(l)); }).join(' · ') + ' <small class="soft">(' + mins(d.min) + ')</small>' : '<small class="soft">Nothing new: catch up or revise</small>') + '</span></li>';
    }).join('');
    var lastEx = b.exLog.filter(function (e) { return (e.tr || 'ebe') === T; }).slice(-4).reverse().map(function (e) { var p = pct(e.ok, e.n); return '<li><span class="mono">' + dname(e.t) + '</span><span class="bzexb"><i style="width:' + p + '%" class="' + band(p).k + '"></i></span><b>' + p + '%</b></li>'; }).join('');

    app.innerHTML = frame(
      '<header class="top bzhead"><div class="brand"><span class="lx">LEVEL X</span><span class="bzlogo">' + ico('bolt') + '<b>BLITZ</b></span></div>' + modeSw() + trackSw() +
        '<button class="tg" type="button" data-act="bz-set">' + ico('sliders') + ' Exam and settings</button></header>' +
      (BANKOK ? '' : NOBANK.replace('{I}', ico('alert'))) +
      '<section class="bzhero">' + hero + '<div class="bzmission" style="--c:' + mC + '"><div class="bzmin">' + mission + '</div></div></section>' +
      '<section class="bzstats">' +
        stat('flag', clr + '<small>/' + tot + '</small>', 'cleared · ' + (O ? picC + '/' + picT.length + ' picture sets, ' + preC + '/' + preT.length + ' prelabs' : lecC + '/' + lecT + ' lectures'), 'g', pct(clr, tot)) +
        stat('book', tot - clr, 'left · ' + (O ? plural(picT.length - picC, 'picture set') + ', ' + plural(preT.length - preC, 'prelab') : plural(lecT - lecC, 'lecture')), 'c') +
        stat('target', acc.n ? pct(acc.ok, acc.n) + '%' : '—', acc.n ? 'right · ' + pct(acc.solid, acc.n) + '% without guessing' : 'accuracy · no answers yet', 'l') +
        stat('repeat', lr.n ? pct(lr.ok, lr.n) + '%' : '—', lr.n ? 'remembered on a later day' : 'later recall · nothing yet', 'p') +
        stat('eye', pct(cov.n, cov.tot) + '%', 'of all the cards read here', 'y', pct(cov.n, cov.tot)) +
        stat('alert', openL.length, 'weak ' + (openL.length === 1 ? 'concept' : 'concepts') + ' open', 'r') + '</section>' +
      '<div class="bzcols"><section class="bzpanel bztoday">' +
        '<div class="bzph"><h2>' + ico('bolt') + ' Today</h2><div class="bzload" role="group" aria-label="How much today">' + ['light', 'normal', 'intensive'].map(function (k) {
          return '<button class="' + (P.load === k ? 'on' : '') + '" type="button" data-act="bz-load" data-l="' + k + '">' + LOADN[k] + '</button>'; }).join('') + '</div></div>' +
        (P.left.length || doneT ? '<div class="bztgt"><div><b>' + doneT + '<small> / ' + todayAll + '</small></b><span>lectures today</span></div><div><b>' + mins(P.todayMin + P.revMin) + '</b><span>left today' + (P.revMin ? ', ' + mins(P.revMin) + ' of it revision' : '') + '</span></div>' +
          '<div><b>' + (Math.round(P.perLec * 10) / 10) + '</b><span>a day to finish on time</span></div></div>' +
          '<div class="bzbar big"><i style="width:' + pct(doneT, todayAll) + '%"></i></div>' +
          '<ul class="bztks">' + todayRows + '</ul><p class="bzfine">Anything you don’t finish moves to the next days by itself.</p>'
          : '<p class="soft">Every lecture is cleared. Revise your weak concepts and try practice exams.</p>') + '</section>' +
        '<div class="bzside"><section class="bzpanel bzrq' + (dueL.length ? ' due' : '') + '">' + rings([{ r: 48, w: 9, p: openL.length ? dueL.length / openL.length : 0, g: ['#ff7ac8', '#ffd36b'] }], '<b>' + dueL.length + '</b><span>due</span>', 82) +
          '<div><h2>Revision queue</h2><small>' + (dueL.length ? plural(dueL.length, 'weak concept') + ' ready now, about ' + mins(P.revMin) : openL.length ? 'Nothing due. Next one ' + when(openL.map(function (w) { return w.next; }).filter(Boolean).sort(function (a, c) { return a - c; })[0]) : 'Empty. Misses and guesses land here.') + '</small>' +
          (dueL.length ? '<button class="btn sm" type="button" data-act="bz-rev">' + ico('repeat') + ' Revise now <kbd>R</kbd></button>' : '') + '</div></section>' +
        '<section class="bzpanel"><div class="bzph"><h2>' + ico('alert') + ' Weak concepts</h2><span class="mono soft">' + openL.length + ' open</span></div>' +
          (weakRows ? '<ul class="bzweak">' + weakRows + '</ul>' : '<p class="soft">None yet. A wrong answer or a guess puts its concept here; it comes back later today, tomorrow, in 3 and in 7 days until it sticks.</p>') + '</section>' +
        '<section class="bzpanel bzexcard"><div class="bzph"><h2>' + ico('exam') + (O ? ' OSPE practice exam' : ' Practice exam') + '</h2></div><p class="soft">' + (O ? 'The OSPE bank: mixed, one subject, pictures only, or your own custom mix. ' : 'Mixed, one subject, your weak concepts, or your own custom mix. ') + 'Answers stay hidden until you submit.</p>' +
          (O ? oTypeRow('dash') : '') +
          (lastEx ? '<ul class="bzexl">' + lastEx + '</ul>' : '') + '<button class="btn ghost" type="button" data-act="bz-exam">' + (b.ex && !b.ex.done ? 'Resume the practice exam' : 'Set one up') + ' <kbd>E</kbd></button></section></div></div>' +
      (O ? '' : '<section class="bzpanel"><div class="bzph"><h2>' + ico('grid') + ' Lectures</h2><span class="mono soft">' + lecC + ' / ' + lecT + ' cleared · tap one to open it</span></div><div class="bzsubs">' + subs + '</div>' +
        '<p class="bzlegend">' + ['ns', 'ip', 'fp', 'nr', 'rc'].map(function (k) { return '<span><i class="bzhex mini ' + k + '"></i>' + STN[k] + '</span>'; }).join('') + '</p><p class="bzfine">The prelabs and the OSPE pictures are on the OSPE side: switch at the top (T).</p></section>') +
      (O && pics ? '<section class="bzpanel bzpres"><div class="bzph"><h2>' + ico('eye') + ' OSPE pictures</h2><span class="mono soft">' + picC + ' / ' + picT.length + ' cleared · the OSPE tab’s picture lectures, with their bank questions</span></div><div class="bzpsubs">' + pics + '</div></section>' : '') +
      (O && pres ? '<section class="bzpanel bzpres"><div class="bzph"><h2>' + ico('flask') + ' Prelabs</h2><span class="mono soft">' + preC + ' / ' + preT.length + ' cleared · by subject, the practical sessions</span></div><div class="bzpsubs">' + pres + '</div></section>' : '') +
      '<section class="bzpanel"><div class="bzph"><h2>' + ico('flag') + ' The road to the exam</h2><span class="mono soft">worked out again every time you open this</span></div><ol class="bztl">' + tlHtml + '</ol>' +
        '<details class="bzdays"><summary>Every lecture, day by day</summary><ul>' + daysList + '</ul>' + (P.over.length ? '<p class="soft">Not placed yet: ' + P.over.map(title).map(esc).join(', ') + '</p>' : '') + '</details></section>' +
      '<footer class="foot mono">Enter ' + (last ? 'resume' : 'start') + ' · T switch EBE / OSPE · E practice exam · R revise · in a session: Enter or → next · 1–5 answer · K / U / G how sure · Esc save and exit</footer>');
    setPage({ key: function (e) {
      if (e.key === 'Enter') { if (last) resume(); else act(q.act, fakeEl({ 'data-lid': q.lid, 'data-r': q.r })); return true; }
      if (e.key === 'e' || e.key === 'E') { showExamSetup(); return true; }
      if ((e.key === 'r' || e.key === 'R') && dueL.length) { startRev(); return true; }
      if (e.key === 't' || e.key === 'T') { setTrack(O ? 'ebe' : 'ospe'); return true; }
      return false;
    } });
  }
  function setTrack(v, back) { var b = B(); b.cfg.track = v === 'ospe' ? 'ospe' : 'ebe'; save(); if (back === 'ex') showExamSetup(); else showDash(); }
  function oTypeRow(back) {   // how OSPE questions are answered: all by typing, or 50/50
    var m = tyMode(), bt = function (v, lab, tip) { return '<button class="tg' + (m === v ? ' on' : '') + '" type="button" data-act="bz-otype" data-v="' + v + '" data-b="' + back + '" title="' + tip + '">' + lab + '</button>'; };
    return '<div class="row bzotype"><span class="mono soft">OSPE answers</span>' + bt('type', ico('pen') + ' All typing', 'Every OSPE question typed') + bt('half', '50/50', 'Half typed, half with choices') + '</div>';
  }
  function fakeEl(at) { return { getAttribute: function (k) { return at[k] == null ? null : at[k]; } }; }
  function resume() { var id = B().last; if (!id || !running(id)) return showDash(); if (id === '*exam') return rExam(); if (id === '*rev') return step('*rev'); step(id); }

  /* ---------- a lecture's own page: pick the route ---------- */
  function showLec(lid) {
    stopAll(); window.scrollTo(0, 0);
    if (!LBY[lid]) return showDash();
    if (!A.parsed(lid)) { app.innerHTML = '<p class="loading">Opening…</p>'; return A.getLec(lid, function (l) { if (l) showLec(lid); else app.innerHTML = frame('<p class="loading">This lecture could not be loaded.</p><button class="btn" type="button" data-act="bz-dash">Back</button>'); }); }
    var x = rec(lid), b = B(), r0 = recRoute(lid), c = A.col(subOf(lid).id), run = x.run;
    var last = (x.att || []).filter(function (a) { return a.k === 'chal' || a.k === 'diag'; }).slice(-1)[0];
    var all = { n: 0, ok: 0, solid: 0, s: 0, u: 0, g: 0 };
    (x.att || []).forEach(function (a) { all.n += a.n; all.ok += a.ok; all.solid += a.solid == null ? a.ok : a.solid; all.s += a.s || 0; all.u += a.u || 0; all.g += a.g || 0; });
    var ow = openW(lid), bq = (BANK[lid] || []).length, lq = raw(lid).quiz.length, today = dkey(Date.now()), cs = all.s + all.u + all.g;
    var routeCard = function (k) {
      var R = ROUTES[k], on = k === r0;
      return '<button class="bzroute ' + k + (on ? ' rec' : '') + '" type="button" data-act="bz-route" data-lid="' + esc(lid) + '" data-r="' + k + '">' + (on ? '<span class="bzrec mono">' + ico('bolt') + ' Recommended</span>' : '') +
        '<span class="bzrl">' + rbadge(k) + '<b>' + R.name + '</b></span><small>' + R.blurb + '</small><ol>' + R.steps.map(function (s) { return '<li>' + ico(SICON[s]) + STEPN[s] + '</li>'; }).join('') + '</ol>' +
        '<span class="bzrt">' + ico('clock') + 'about ' + mins(est(lid, k)) + (on ? ' <kbd>Enter</kbd>' : '') + '</span></button>';
    };
    app.innerHTML = frame(
      '<header class="top"><button class="btn ghost" type="button" data-act="bz-dash">' + ico('back') + ' Dashboard</button>' + modeSw() + '</header>' +
      '<section class="bzlec" style="--c:' + c + '"><div class="bzlech"><span class="bzbign" aria-hidden="true">' + (preOf(lid) ? 'P' + LBY[lid].n : isO(lid) ? 'O' + LBY[lid].n : pad(LBY[lid].n)) + '</span><div>' +
        '<span class="mono bzsubn"><i></i>' + esc(subOf(lid).name) + ' · ' + tagOf(lid) + '</span><h1>' + esc(title(lid)) + '</h1>' +
        '<div class="bzmeta">' + chip(lid) + '<span class="bzmc">' + ico('book') + plural(nCards(lid), 'card') + '</span><span class="bzmc">' + ico('target') + (bq ? plural(bq, 'Q bank question') : trOf(lid) === 'ospe' ? 'no EBE questions (by rule)' : 'no Q bank questions') + '</span>' +
          (obN(lid) ? '<span class="bzmc">' + ico('pen') + plural(obN(lid), 'OSPE question') + (picN(lid) ? ', ' + picN(lid) + ' with pictures' : '') + '</span>' : '') +
          (lq ? '<span class="bzmc">' + ico('help') + lq + ' from its own quiz</span>' : '') + '</div><p class="soft">' + whyRoute(lid) + '</p></div></div>' +
        (!BANKOK ? NOBANK.replace('{I}', ico('alert')) : bq ? '' : obN(lid) ? '<p class="bznote">' + ico('pen') + ' Its challenge asks its OSPE bank questions, ' + (tyMode() === 'type' ? 'all typed' : 'half typed, half with choices') + ' (change it under Practice exam or in Exam and settings).</p>' : '<p class="bznote">' + ico('alert') + ' ' + (preOf(lid) ? 'Prelabs have no Q bank questions, so this one’s challenge' : 'This lecture has no Q bank questions, so its challenge') + ' is made from its cards’ key words: pick the words that fill the gap.</p>') +
        (run ? '<div class="bzcont"><div class="bztrack big">' + ROUTES[run.r].steps.map(function (k, i) { return '<span class="' + (i < run.k ? 'past' : i === run.k ? 'on' : '') + '">' + ico(i < run.k ? 'check' : SICON[k]) + '<em>' + STEPN[k] + '</em></span>'; }).join('') + '</div>' +
          '<button class="btn big bzgo1" type="button" data-act="bz-cont" data-lid="' + esc(lid) + '">' + ico('play') + ' Continue: ' + STEPN[ROUTES[run.r].steps[run.k]] + ' <kbd>Enter</kbd></button>' +
          '<button class="tg" type="button" data-act="bz-abandon" data-lid="' + esc(lid) + '">Start over with another route</button></div>'
          : '<h2 class="bzh2">Pick a route</h2><div class="bzroutes">' + ['A', 'B', 'C'].map(routeCard).join('') + '</div>') + '</section>' +
      '<section class="bzstats">' +
        stat('target', last ? last.ok + '<small>/' + last.n + '</small>' : '—', last ? 'last ' + (last.k === 'diag' ? 'diagnostic' : 'challenge') + ', ' + dname(last.t) : 'no challenge yet', 'l') +
        stat('checkc', all.n ? pct(all.solid, all.n) + '%' : '—', all.n ? 'known, over ' + plural(all.n, 'answer') : 'known · nothing yet', 'g', all.n ? pct(all.solid, all.n) : null) +
        stat('eye', pct(Object.keys(x.cr || {}).length, nCards(lid)) + '%', 'of its cards read here', 'y', pct(Object.keys(x.cr || {}).length, nCards(lid))) +
        stat('alert', ow.length, 'open weak ' + (ow.length === 1 ? 'concept' : 'concepts'), 'r') +
        stat('help', cs ? pct(all.s, cs) + '%' : '—', cs ? 'answers you were sure of (' + all.u + ' unsure, ' + all.g + ' guessed)' : 'confidence · not marked yet', 'c') +
        stat('repeat', x.dr && x.dr.n ? pct(x.dr.ok, x.dr.n) + '%' : '—', x.dr && x.dr.n ? 'remembered on a later day' : 'later recall · nothing yet', 'p') + '</section>' +
      (ow.length ? '<section class="bzpanel"><div class="bzph"><h2>' + ico('alert') + ' Its weak concepts</h2></div><ul class="bzweak">' + ow.slice(0, 8).map(function (w) {
          return '<li><span class="bzthreat" style="--p:' + Math.min(100, Math.round(prio(w, Date.now()) * 14)) + '%"><i></i></span><span class="bzlrow"><b>' + esc(w.title || cardTitle(w.cid)) + '</b><small>back ' + when(w.next) + '</small></span><span class="bzbs">' + badges(w) + '</span></li>'; }).join('') + '</ul></section>' : '') +
      '<div class="row">' + (b.pin[lid] === today ? '<button class="tg" type="button" data-act="bz-pin" data-lid="' + esc(lid) + '" data-p="">Take it off today</button>' : '<button class="tg" type="button" data-act="bz-pin" data-lid="' + esc(lid) + '" data-p="today">' + ico('bolt') + ' Put it on today’s list</button>') +
        (isO(lid) ? '' : '<button class="tg" type="button" data-act="boss" data-lid="' + esc(lid) + '">Open it in Play</button>') + '</div>');
    setPage({ key: function (e) {
      if (e.key === 'Escape' || e.key === 'Backspace') { showDash(); return true; }
      if (e.key === 'Enter') { if (run) step(lid); else startRoute(lid, r0); return true; }
      return false;
    } });
  }

  /* ---------- runs: a lecture's route, step by step (saved after every move) ---------- */
  function getRun(id) { var b = B(); return id === '*rev' ? b.rev : b.lec[id] && b.lec[id].run; }
  function startRoute(lid, r) {
    if (!LBY[lid] || !ROUTES[r]) return;
    var x = rec(lid);
    x.run = { r: r, k: 0, t0: Date.now(), sec: 0, ms: 0 };
    if (x.st === 'ns') x.st = 'ip';
    B().last = lid; save(); step(lid);
  }
  function step(id) {
    var run = getRun(id); if (!run) return id === '*rev' ? showDash() : showLec(id);
    B().last = id; save(); stopAll();
    app.innerHTML = '<p class="loading">Opening…</p>';
    var lids = id === '*rev' ? [] : [id], wk = B().weak;
    (id === '*rev' ? run.list : openW(id).map(function (w) { return w.cid; })).forEach(function (cid) { lids.push(lidOf(cid)); if (wk[cid] && wk[cid].lid) lids.push(wk[cid].lid); });
    if (run.q && run.q.items) run.q.items.forEach(function (it) { if (it.cid) lids.push(lidOf(it.cid)); });
    loadAll(lids, function () {
      lids.forEach(fixCids);
      if (id !== '*rev' && !A.parsed(id)) { app.innerHTML = frame('<p class="loading">This lecture could not be loaded.</p><button class="btn" type="button" data-act="bz-dash">Back</button>'); return; }
      var k = ROUTES[run.r].steps[run.k];
      if (k === 'scan' || k === 'read') rRead(id, k);
      else if (k === 'chal' || k === 'diag' || k === 'prac') rQuiz(id, k);
      else if (k === 'repair') rRepair(id);
      else if (k === 'weak') rWeak(id);
      else if (k === 'fb') rFb(id);
    });
  }
  function nextStep(id) {
    var run = getRun(id); if (!run) return;
    keepTime(run); run.k++; run.sec = 0; run.ms = 0;
    if (run.k >= ROUTES[run.r].steps.length) return finish(id);
    save(); step(id);
  }
  function pauseExam() { var ex = B().ex; if (ex && !ex.done && ex.end) { ex.paused = Math.max(0, ex.end - Date.now()); ex.end = 0; save(); } }   // the exam clock stops while you're away
  function exitNow() {
    var id = B().last;
    if (id === '*exam') pauseExam();
    if (PAGE && PAGE.leave) PAGE.leave();
    if (id && id !== '*exam') keepTime(getRun(id));
    save(); showDash();
  }
  function head(id, run, extra) {
    var steps = ROUTES[run.r].steps, t = id === '*rev' ? 'Revision' : title(id), c = id.charAt(0) === '*' ? '#ffd36b' : A.col(subOf(id).id);
    return '<header class="bztop" style="--c:' + c + '"><button class="bzexit" type="button" data-act="bz-exit" title="Save and exit (Esc)">' + ico('x') + '<span>Save &amp; exit</span></button>' +
      '<div class="bzwhere"><span class="mono">' + rbadge(run.r) + esc(t) + '</span><div class="bztrack">' + steps.map(function (k, i) {
        return '<span class="' + (i < run.k ? 'past' : i === run.k ? 'on' : '') + '">' + ico(i < run.k ? 'check' : SICON[k]) + '<em>' + STEPN[k] + '</em></span>'; }).join('') + '</div></div>' + (extra || '') + '</header>';
  }
  function bar(i, n, label) { return '<div class="bzprog"><span class="mono">' + label + '</span><div class="bzbar"><i style="width:' + pct(i, n) + '%"></i></div></div>'; }
  function qbar(items, i, label) {   // one segment a question: green known, gold lucky guess, red missed
    return '<div class="bzprog"><span class="mono">' + label + '</span><div class="bzseg">' + items.map(function (it, j) {
      return '<i class="' + (!it.done ? (j === i ? 'on' : '') : !it.ok ? 'no' : it.conf === 'guess' ? 'gs' : 'ok') + '"></i>'; }).join('') + '</div></div>';
  }
  function cardHtml(cid, o) {
    var p = A.parsed(lidOf(cid)), c = p && p.byId[cid]; if (!c) return '';
    return '<article class="bzcard' + (o && o.cls ? ' ' + o.cls : '') + '"' + (o && o.id ? ' id="' + o.id + '"' : '') + '><div class="bzch"><h3>' + (o && o.n ? '<span class="bzcn">' + esc(o.n) + '</span>' : '') + esc(c.title) + '</h3><span class="mono soft">' + esc((o && o.sec ? secOf(cid) + ' · ' : '') + (c.pg || '')) + '</span></div><div class="cbody">' + c.html + '</div></article>';
  }

  /* ---------- Rapid scan and Targeted reading: the lecture, a section at a time ---------- */
  function readPages(id, kind) {
    var p = A.parsed(id), r = raw(id), out = [];
    if (kind === 'scan') {
      if (r.big) out.push({ t: 'The whole lecture in a few lines', big: r.big, cards: [] });
      p.secs.forEach(function (s) { out.push({ t: s.t, cards: s.cards.slice() }); });
      if (r.checks && out.length) out[out.length - 1].checks = r.checks;
      return out;
    }
    var run = getRun(id), want = {}; (run.readList || []).forEach(function (c) { want[c] = 1; });
    p.secs.forEach(function (s) { var cs = s.cards.filter(function (c) { return want[c]; }); if (cs.length) out.push({ t: s.t, cards: cs }); });
    return out;
  }
  function rRead(id, kind, keep) {
    var run = getRun(id), x = rec(id);
    if (kind === 'read' && !run.readList) {   // Targeted reading: the cards behind what the diagnostic showed
      var want = [], seen = {};
      ((run.q && run.q.items) || []).forEach(function (it) { if (it.cid && !seen[it.cid] && (!it.ok || it.conf === 'guess' || it.conf === 'unsure')) { seen[it.cid] = 1; want.push(it.cid); } });
      openW(id).forEach(function (w) { if (!seen[w.cid] && (w.err >= 2 || w.cw)) { seen[w.cid] = 1; want.push(w.cid); } });
      run.readList = want; save();
    }
    var pages = readPages(id, kind);
    if (!pages.length) {
      app.innerHTML = frame(head(id, run) + '<section class="bzread"><div class="bzdone"><h2>Nothing to read</h2><p>Every diagnostic answer was right and you didn’t mark any as a guess. Straight on.</p>' +
        '<button class="btn big" type="button" data-act="bz-next">Next: ' + STEPN[ROUTES[run.r].steps[run.k + 1]] + ' <kbd>Enter</kbd></button></div></section>');
      setPage({ key: function (e) { return stdKeys(e, { next: function () { nextStep(id); } }); } });
      return;
    }
    var i = Math.max(0, Math.min(run.sec || 0, pages.length - 1)), pg = pages[i], lastP = i === pages.length - 1;
    var cnt = function (n, q) { return n + q.cards.length; }, allN = pages.reduce(cnt, 0), before = pages.slice(0, i).reduce(cnt, 0);
    var sugg = kind === 'scan' ? scanMin(id) : Math.max(3, Math.round(allN * 1.2));
    var which = pg.cards.length ? ' · ' + (pg.cards.length === 1 ? 'card ' + (before + 1) : 'cards ' + (before + 1) + '–' + (before + pg.cards.length)) + ' of ' + allN : ' · then all ' + allN + ' cards in full';
    var foc = B().cfg.focus !== false, pageEnd = lastP ? 'Done reading · next: ' + STEPN[ROUTES[run.r].steps[run.k + 1]] : 'Next section';
    app.innerHTML = frame(head(id, run, tools({ timer: 1, size: 1, focus: 1 })) +
      '<section class="bzread' + (foc ? ' focus' : '') + '">' + bar(i + 1, pages.length, 'Page ' + (i + 1) + ' of ' + pages.length + which + (kind === 'read' ? ' · only the cards you missed or weren’t sure of' : '')) +
        (foc ? '<p class="bzfhint mono">' + ico('eye') + ' Focus <span><kbd>→</kbd> <kbd>↓</kbd> or <kbd>Enter</kbd> next card</span><span><kbd>←</kbd> <kbd>↑</kbd> back</span><span><kbd>PgDn</kbd> next section</span><span><kbd>F</kbd> off</span></p>' : '') +
        '<h2 class="bzsec">' + esc(pg.t) + '</h2>' +
        (pg.big ? '<p class="soft bzovn">A quick overview first. All ' + allN + ' cards follow on the next pages, each one in full.</p><div class="bzbig cbody bzfoc">' + pg.big + '</div>' : '') +
        pg.cards.map(function (c, j) { return cardHtml(c, { n: (before + j + 1) + ' / ' + allN, cls: 'bzfoc' }); }).join('') +
        (pg.checks ? '<details class="bzchecks bzfoc"><summary>Quick checks <small class="soft">optional · tap a question to see its answer</small></summary><div class="checks">' + pg.checks + '</div></details>' : '') +
        '<div class="bznav">' + (i ? '<button class="btn ghost" type="button" data-act="bz-prev">← Back</button>' : '<span></span>') +
          '<button class="btn big" type="button" data-act="bz-next" id="bznext">' + pageEnd + ' <kbd>' + (foc ? '→' : 'Enter') + '</kbd></button></div>' +
        (foc ? '<p class="soft bzskip" id="bzskipsec" hidden><button class="tg" type="button" data-act="bz-skipsec">' + (lastP ? 'Skip the rest of the reading' : 'Skip to the next section') + ' <kbd>PgDn</kbd></button></p>' : '') +
        (kind === 'scan' && !i ? '<p class="soft bzskip">Know this lecture already? <button class="tg" type="button" data-act="bz-skipread">Skip the reading, go to the challenge</button></p>' : '') + '</section>', 'reading');
    var markRead = function () { x.cr = x.cr || {}; pg.cards.forEach(function (c) { x.cr[c] = Date.now(); }); };
    var move = function (d, toEnd, skip) {
      if (d > 0 && !skip) markRead();
      keepTime(run);
      if (d > 0 && lastP) { run.fc = 0; save(); return nextStep(id); }
      run.sec = i + d; run.fc = toEnd ? 1e6 : 0; save(); window.scrollTo(0, 0); rRead(id, kind);
    };
    // Focus: the card you're on is lit, the rest dim; ↓ / Enter goes card by card, scrolling moves the light along
    var sec = app.querySelector('.bzread'), F = sec ? [].slice.call(sec.querySelectorAll('.bzfoc')) : [], fi = 0;
    var setF = function (n, how) {
      if (!foc || !F.length) return;
      fi = Math.max(0, Math.min(n, F.length - 1)); run.fc = fi;
      F.forEach(function (el, j) { el.classList.toggle('cur', j === fi); });
      nextBtn();
      if (how) glide(F[fi], how === 'smooth');
    };
    var nextBtn = function () {   // in Focus the big button goes card by card, like → and ↓, and says where it goes
      var bt = $('bznext'), sk = $('bzskipsec'); if (!bt) return;
      var more = foc && F.length && fi < F.length - 1, nx = more ? F[fi + 1] : null, cn = nx && nx.querySelector('.bzcn');
      bt.innerHTML = (more ? (cn ? 'Next card · ' + esc(cn.textContent) : 'Next ↓') : pageEnd) + ' <kbd>→</kbd>';
      if (sk) sk.hidden = !more;
    };
    var stepF = function (d) {
      if (d > 0) { if (fi < F.length - 1) { setF(fi + 1, 'smooth'); save(); } else move(1); }
      else if (fi > 0) { setF(fi - 1, 'smooth'); save(); } else if (i) move(-1, true);
    };
    var follow = function () {   // after a scroll by hand: light the card on the reading line
      if (!foc || Date.now() < GLIDE || !F.length) return;
      var line = window.innerHeight * 0.42, best = fi, bd = 1e9;
      F.forEach(function (el, j) { var r = el.getBoundingClientRect(), dd = r.top <= line && r.bottom >= line ? 0 : Math.min(Math.abs(r.top - line), Math.abs(r.bottom - line)); if (dd < bd) { bd = dd; best = j; } });
      if (best !== fi) setF(best, '');
    };
    var toggle = function () { keepTime(run); B().cfg.focus = !foc; save(); var y = window.pageYOffset; rRead(id, kind, true); window.scrollTo(0, y); GLIDE = 0; if (PAGE && PAGE.scroll) PAGE.scroll(); };
    if (foc && F.length) {
      if (keep) setF(fi, ''); else { var f0 = Math.min(run.fc || 0, F.length - 1); setF(f0, f0 > 0 ? 'jump' : ''); }
      sec.addEventListener('click', function (e) {
        var t = e.target.closest ? e.target.closest('.bzfoc') : null;
        if (t && !t.classList.contains('cur')) { var n = F.indexOf(t); if (n >= 0) { setF(n, 'smooth'); save(); } }
      });
    }
    setPage({ clock: function () { return A.mmss(spent(run)) + ' / about ' + sugg + ' min'; },
      next: function () { if (foc && F.length) stepF(1); else move(1); }, prev: function () { if (i) move(-1); }, skipsec: function () { move(1, false, true); }, size: 1, focus: toggle, scroll: foc ? follow : null,
      key: function (e) {
        var k = e.key;
        if (!e.ctrlKey && !e.altKey && !e.metaKey) {
          if (k === 'f' || k === 'F') { toggle(); return true; }
          if (foc && F.length) {
            if (e.repeat && (k === 'Enter' || k === ' ' || k === 'ArrowRight')) return true;
            if (k === 'ArrowDown' || k === 'ArrowRight' || k === 'Enter' || k === ' ' || k === 'j' || k === 'J') { stepF(1); return true; }
            if (k === 'ArrowUp' || k === 'ArrowLeft' || k === 'k' || k === 'K') { stepF(-1); return true; }
            if (k === 'PageDown') { move(1, false, true); return true; }
            if (k === 'PageUp') { if (i) move(-1); return true; }
          }
        }
        return stdKeys(e, { next: function () { move(1); }, prev: function () { if (i) move(-1); }, size: 1 });
      } });
  }

  /* ---------- questions: building them ---------- */
  function orderFor(q) { var o = q.o.map(function (x, j) { return j; }); return q.f ? o : shuffle(o); }
  function getQ(it) { return it.qq || QBY[it.key]; }
  function cardPos(p) { var m = {}; p.cards.forEach(function (c, i) { m[c.id] = i; }); return m; }
  function spread(cands, p) {   // least seen first, one section after another, the cards inside a section taking turns
    var qs = A.store().qseen || {}, bySec = [];
    cands.forEach(function (c) { var cc = p.byId[c.cid], s = cc ? cc.sec : 0; (bySec[s] || (bySec[s] = [])).push(c); });
    var lists = bySec.filter(Boolean).map(function (l) {
      shuffle(l); l.sort(function (a, b) { return (qs[a.key] || 0) - (qs[b.key] || 0); });
      var byCard = {}, order = [], out = [];
      l.forEach(function (c) { if (!byCard[c.cid]) { byCard[c.cid] = []; order.push(c.cid); } byCard[c.cid].push(c); });
      for (var r = 0; out.length < l.length; r++) order.forEach(function (cid) { if (byCard[cid][r]) out.push(byCard[cid][r]); });
      return out;
    });
    var res = [];
    for (var r = 0; r < 99; r++) { var any = 0; lists.forEach(function (l) { if (l[r]) { res.push(l[r]); any = 1; } }); if (!any) break; }
    return res;
  }
  function gapItem(lid, cid, avoid) {   // short-answer recall from a card: one of its key words goes missing
    var p = A.parsed(lid), c = p && p.byId[cid]; if (!c) return null;
    var div = document.createElement('div'); div.innerHTML = c.html;
    var gs = A.chooseBlanks(div, lid).filter(function (g) { return !avoid || !avoid[g.k]; });
    if (!gs.length) return null;
    gs.sort(function (a, b) { return (b.ex || 0) - (a.ex || 0); });
    var g = gs[Math.floor(Math.random() * Math.min(2, gs.length))], el = g.els[0];
    var leaf = el.closest('li, p, td, dd') || el.parentNode, line;
    g.els.forEach(function (e) { if (leaf.contains(e)) e.outerHTML = '<span class="bzgap">?</span>'; });
    if (leaf.tagName === 'TD') {
      var tr = leaf.parentNode, cells = []; each(tr.children, function (td) { cells.push(td === leaf ? leaf.innerHTML : esc(clean(td.textContent))); });
      line = cells.join(' <span class="soft">·</span> ');
    } else line = leaf.innerHTML;
    line = line.replace(/<img[^>]*>/g, '');
    var opts = [g.t].concat(A.distract(p, g, cid, 3));
    if (opts.length < 2) return null;
    var ord = shuffle(opts.map(function (x, j) { return j; }));
    return { t: 'gap', key: 'gap:' + cid + ':' + g.k, gk: g.k, cid: cid, lid: lid, line: line, o: opts, a: 0, ord: ord };
  }
  function qItem(c, lid) {
    var q = c.qq || QBY[c.key], it = { t: 'q', key: c.key, cid: c.cid, lid: lid, src: c.qq ? 'lecture' : q.ob ? 'ob' : 'bank', qq: c.qq || null, ord: orderFor(q) };
    if (q.ob) it.ty = tyMode() === 'type' || Math.random() < 0.5 ? 1 : 0;   // one on its own: a coin toss in 50/50
    return it;
  }
  function buildQuiz(lid, kind) {
    fixCids(lid);
    var p = A.parsed(lid), r = raw(lid), pos = cardPos(p), n = kind === 'diag' ? diagN(lid) : chalN(lid);
    var cands = (BANK[lid] || []).map(function (x) { return { key: x.key, cid: x.cid }; }).concat(r.quiz.map(function (x) { return { key: x.key, cid: x.cid, qq: x.q }; }));
    var extras = [];
    if (kind === 'chal') {   // the pilot's chains and one-word-wrong statements, where this lecture has them
      var xs = B().xs, pl = pools();
      var ms = pl.mech.filter(function (m) { return lidOf(m.cid) === lid; }).sort(function (a, b) { return (xs[a.id] || 0) - (xs[b.id] || 0); });
      var es = shuffle(pl.errs.filter(function (e) { return e.lid === lid; })).sort(function (a, b) { return (xs[a.id] || 0) - (xs[b.id] || 0); });
      if (ms[0]) extras.push({ t: 'mech', id: ms[0].id, cid: ms[0].cid, lid: lid, ord: shuffle(ms[0].steps.map(function (s, j) { return j; })), at: 0, slip: 0 });
      es.slice(0, 2).forEach(function (e) { extras.push({ t: 'tf', id: e.id, cid: e.cid, lid: lid, f: Math.random() < 0.6, ph: 0, fo: shuffle(e.fx.map(function (s, j) { return j; })) }); });
    }
    // OSPE side: its OSPE bank questions, about three quarters, more when it has few others (the EBE side has none)
    var room = Math.max(0, n - extras.length), tP = spread(cands, p), pP = spread((OB[lid] || []).map(function (x) { return { key: x.key, cid: x.cid }; }), p);
    var pn = Math.min(pP.length, Math.max(Math.ceil(room * 0.75), room - tP.length));
    var picked = tP.slice(0, room - pn).concat(pP.slice(0, pn)), items = picked.map(function (c) { return qItem(c, lid); });
    var gaps = 0, covered = {};
    items.concat(extras).forEach(function (it) { covered[it.cid] = 1; });
    if (items.length + extras.length < n) {   // too few questions: the cards' own key words fill the rest
      var free = [];
      for (var r2 = 0; r2 < 20; r2++) { var any = 0; p.secs.forEach(function (s) { var c = s.cards.filter(function (x) { return !covered[x]; })[r2]; if (c) { free.push(c); any = 1; } }); if (!any) break; }
      var usedG = {};
      for (var i = 0; i < free.length && items.length + extras.length < n; i++) { var g = gapItem(lid, free[i]); if (g) { items.push(g); usedG[g.gk] = 1; gaps++; } }
      var all = p.secs.reduce(function (l, s) { return l.concat(s.cards); }, []);   // a short lecture: a second key word from a card
      for (var i2 = 0; i2 < all.length && items.length + extras.length < n; i2++) { var g2 = gapItem(lid, all[i2], usedG); if (g2) { items.push(g2); usedG[g2.gk] = 1; gaps++; } }
    }
    items = halfTy(items.concat(extras));
    items.sort(function (a, b) { return ((pos[a.cid] == null ? 999 : pos[a.cid]) - (pos[b.cid] == null ? 999 : pos[b.cid])); });   // in the lecture’s order
    var secs = {}; items.forEach(function (it) { var c = p.byId[it.cid]; if (c) secs[c.sec] = 1; });
    return { items: items, i: 0, n: items.length, note: { bank: items.filter(function (x) { return x.t === 'q' && x.src === 'bank'; }).length, lq: items.filter(function (x) { return x.src === 'lecture'; }).length,
      pic: items.filter(function (x) { return x.src === 'ob'; }).length, ty: items.filter(function (x) { return x.ty; }).length,
      gap: gaps, mech: items.filter(function (x) { return x.t === 'mech'; }).length, tf: items.filter(function (x) { return x.t === 'tf'; }).length, secs: Object.keys(secs).length, secN: p.secs.length } };
  }
  function altItem(cid, lid, used) {   // another question on the same concept: a different bank or lecture question, else a key word from its card
    fixCids(lid);
    var r = raw(lid), all = (BANK[lid] || []).concat(OB[lid] || []).filter(function (x) { return x.cid === cid; }).map(function (x) { return { key: x.key, cid: x.cid }; })
      .concat(r.quiz.filter(function (x) { return x.cid === cid; }).map(function (x) { return { key: x.key, cid: x.cid, qq: x.q }; }));
    var qs = A.store().qseen || {}, fresh = all.filter(function (c) { return !used[c.key]; }).sort(function (a, b) { return (qs[a.key] || 0) - (qs[b.key] || 0); });
    if (fresh.length) return qItem(fresh[0], lid);
    var g = gapItem(lid, cid, used); if (g) return g;
    if (all.length) { var it = qItem(all[0], lid); it.same = 1; return it; }
    return null;
  }
  function rightText(it) {
    if (it.t === 'q') { var q = getQ(it); return q.o[q.a]; }
    if (it.t === 'gap') return it.o[it.a];
    if (it.t === 'tf') { var e = errBy(it.id); return it.f ? 'False: “' + e.bad + '” should be “' + e.good + '”' : 'True'; }
    if (it.t === 'mech') { var m = mechBy(it.id); return m ? m.steps.map(function (s) { return s.t; }).join(' → ') : ''; }
    return '';
  }
  function stemText(it) {
    if (it.t === 'q') return getQ(it).q;
    if (it.t === 'gap') return 'Fill the gap: ' + clean(it.line.replace(/<[^>]+>/g, ' ')).replace('?', '___');
    if (it.t === 'tf') { var e = errBy(it.id); return e ? e.pre + (it.f ? e.bad : e.good) + e.post : ''; }
    if (it.t === 'mech') { var m = mechBy(it.id); return m ? 'Order the steps: ' + m.title : ''; }
    return '';
  }

  /* ---------- questions: answering one ---------- */
  function fmtOf(it) { return it.t === 'q' ? (it.ty ? 'recall' : 'mcq') : it.t === 'gap' ? 'recall' : it.t === 'mech' ? 'mech' : 'error'; }
  function answered(it, ok, pk) {
    it.done = 1; it.ok = !!ok; it.pk = pk; it.at = Date.now();
    var s = A.store(); s.qseen = s.qseen || {};
    if (it.t === 'q') s.qseen[it.key] = (s.qseen[it.key] || 0) + 1;
    if (it.t === 'mech' || it.t === 'tf') { var b = B(); b.xs[it.id] = (b.xs[it.id] || 0) + 1; }
    if (!ok && !it.rep && !it.wk && it.ty) it.wsn = JSON.stringify(B().weak[it.cid] || null);   // to undo, if you count your typed answer right
    if (!ok && !it.rep && !it.wk) weakAdd(it.cid, it.lid, it.key || it.id, 'wrong', null);   // a practice question on a weak concept is scored at the end (Feedback)
    save();
  }
  function conf(it, c) {   // optional: I knew it / I was unsure / I guessed
    if (!it.done || it.rep) return;
    var was = it.conf; if (was === c) return;
    if (it.wk) { it.conf = c; save(); return; }   // already weak: Feedback reads it
    if (it.ok) { if (was === 'guess') weakUndo(it.cid, 'guess'); if (c === 'guess') weakAdd(it.cid, it.lid, it.key || it.id, 'guess', 'guess'); }
    else { var w = B().weak[it.cid]; if (w) { if (was === 'sure') w.cw = Math.max(0, w.cw - 1); if (c === 'sure') w.cw++; w.conf = c; } }
    it.conf = c; save();
  }
  function commit(it) {   // the evidence for Play's knowledge trees, once the answer and its confidence are final
    if (!it.done || it.ev) return;
    it.ev = 1;
    var m = MO(), l = lidOf(it.cid); if (m && m.ev && it.cid && !isO(l)) m.ev(l, it.cid, fmtOf(it), it.ok, it.ok && it.conf === 'guess' ? { first: true } : { noNem: true });   // a lucky guess is practice, not proof
    save();
  }
  function optBtns(it, opts, ord, right) {
    return '<div class="bzopts">' + ord.map(function (k, j) {
      var cls = '';
      if (it.done) cls = (k === right ? ' ok' : k === it.pk ? ' no' : ' dim') + (it.fxd ? '' : ' fx');
      return '<button class="bzopt' + cls + '" type="button" data-act="bz-ans" data-i="' + j + '"' + (it.done ? ' disabled' : '') + '><kbd>' + (j + 1) + '</kbd><span>' + esc(opts[k]) + '</span></button>';
    }).join('') + '</div>';
  }
  function qBody(it) {   // the question and, once answered, what was right and why
    var h = '';
    if (it.t === 'q') { var q = getQ(it); h = (it.same ? '<p class="bznote">No other question on this card: the same one, options in a new order.</p>' : '') + picHtml(q, it.key) + '<h2 class="bzq">' + esc(q.q) + '</h2>' + (it.ty ? tyBox(it) : optBtns(it, q.o, it.ord, q.a)); }
    else if (it.t === 'gap') h = '<p class="mono soft">Which words fill the gap?</p><div class="bzgapline cbody">' + it.line + '</div>' + optBtns(it, it.o, it.ord, it.a);
    else if (it.t === 'tf') {
      var e = errBy(it.id), st = e.pre + (it.f ? e.bad : e.good) + e.post;
      h = '<p class="mono soft">True or false? If false, fix it.</p><h2 class="bzq">' + esc(st) + '</h2>';
      if (!it.done && !it.ph) h += '<div class="bzopts two"><button class="bzopt" type="button" data-act="bz-tf" data-v="1"><kbd>1</kbd><span>True</span></button><button class="bzopt" type="button" data-act="bz-tf" data-v="0"><kbd>2</kbd><span>False</span></button></div>';
      else if (!it.done) h += '<p>Then what should “<b>' + esc(e.bad) + '</b>” be?</p>' + optBtns(it, e.fx, it.fo, 0);
      else if (it.tfv != null) h += '<p class="soft">You said: <b>' + (it.tfv ? 'True' : 'False') + '</b>' + (it.pk >= 0 && it.ph ? ', and “' + esc(e.fx[it.pk]) + '”' : '') + '</p>';
    } else if (it.t === 'mech') {
      var m = mechBy(it.id);
      h = '<h2 class="bzq">' + esc(m.title) + '</h2><p class="soft">' + esc(m.ask) + '</p><ol class="bzchain">' + m.steps.map(function (s, j) { return '<li class="' + (j < it.at ? 'ok' : j === it.at && !it.done ? 'next' : '') + '">' + (j < it.at ? esc(s.t) : '') + '</li>'; }).join('') + '</ol>' +
        (it.done ? '' : '<div class="bzopts">' + it.ord.map(function (k, j) { return k < it.at ? '' : '<button class="bzopt" type="button" data-act="bz-step" data-k="' + k + '"><kbd>' + (j + 1) + '</kbd><span>' + esc(m.steps[k].t) + '</span></button>'; }).join('') + '</div>') +
        (it.msg && !it.done ? '<p class="bzmsg">' + it.msg + '</p>' : '');
    }
    if (it.done) { h += fbHtml(it); it.fxd = 1; }
    return h;
  }
  function tyBox(it) {   // a typed answer: Enter checks it
    if (it.done) return '<div class="bzty"><input class="' + (it.ok ? 'ok' : 'no') + '" type="text" value="' + esc(it.tx || '') + '" placeholder="(no answer)" disabled></div>';
    return '<div class="bzty"><input id="bzty" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type your answer, then Enter" value="' + esc(it.tx || '') + '">' +
      '<button class="btn" type="button" data-act="bz-tycheck">Check <kbd>Enter</kbd></button></div><p class="bzfine">' + ico('pen') + ' Type it · small spelling slips are fine · <button class="linkish" type="button" data-act="bz-tyskip">I don’t know</button></p>';
  }
  function tyWire(it, redraw) {
    var inp = $('bzty'); if (!inp || it.done) return;
    inp.addEventListener('input', function () { it.tx = inp.value; });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.repeat) { e.preventDefault(); e.stopPropagation(); tyCheck(it, redraw); } });
    try { inp.focus({ preventScroll: true }); } catch (e) { inp.focus(); }
  }
  function tyCheck(it, redraw) {
    if (it.done || !it.ty) return;
    var inp = $('bzty'); if (inp) it.tx = inp.value;
    if (!String(it.tx || '').trim()) { if (inp) inp.focus(); return; }
    var q = getQ(it); answered(it, typedOk(it.tx, q.acc, q.wr), -1); redraw();
  }
  function tySkip(it, redraw) { if (it.done || !it.ty) return; it.tx = ''; answered(it, false, -1); redraw(); }
  function tyOv(it, redraw) {   // "my answer means the same": count it right, and take back the miss it made
    if (!it.done || !it.ty || it.ok) return;
    it.ok = true; it.ov = 1;
    if (it.wsn != null) { var b = B(), w = JSON.parse(it.wsn); if (w) b.weak[it.cid] = w; else delete b.weak[it.cid]; it.wsn = null; }
    save(); redraw();
  }
  function fbHtml(it) {
    var why = '';
    if (it.t === 'q') why = getQ(it).w;
    else if (it.t === 'gap') why = 'From the card “' + cardTitle(it.cid) + '”: <span class="bzfill">' + esc(it.o[it.a]) + '</span>.';
    else if (it.t === 'tf') { var e = errBy(it.id); why = (it.f ? 'It was false. ' : 'It was true. ') + esc(e.pre + e.good + e.post) + ' ' + esc(e.w || ''); }
    else if (it.t === 'mech') { var m = mechBy(it.id); why = (it.slip ? plural(it.slip, 'slip') + '. ' : 'No slips. ') + esc(m.end || ''); }
    var src = it.cid ? '<span class="mono soft">Card: ' + esc(cardTitle(it.cid)) + (secOf(it.cid) ? ' · ' + esc(secOf(it.cid)) : '') + '</span>' : '';
    var tyx = !it.ty ? '' : it.ok ? (it.ov ? '<p class="mono">Counted right by you. The full answer: ' + esc(rightText(it)) + '</p>' : onorm(it.tx) !== onorm(rightText(it)) ? '<p class="mono">Full answer: ' + esc(rightText(it)) + '</p>' : '')
      : String(it.tx || '').trim() ? '<p><button class="linkish" type="button" data-act="bz-tyov">My answer means the same: count it right</button></p>' : '';
    return '<div class="bzfb ' + (it.ok ? 'ok' : 'no') + (it.fxd ? '' : ' fx') + '"><b>' + ico(it.ok ? 'checkc' : 'x') + (it.ok ? 'Right.' : 'Not quite.') + '</b>' + (it.ok || it.t === 'mech' ? '' : ' Right answer: <b>' + esc(rightText(it)) + '</b>.') +
      tyx + (why ? '<p>' + (it.t === 'q' ? esc(why) : why) + '</p>' : '') + src + '</div>' +
      (it.rep ? '' : '<div class="bzconf"><span class="soft">How sure were you? <small>(optional)</small></span>' + [['sure', 'I knew it', 'K', 'checkc'], ['unsure', 'I was unsure', 'U', 'help'], ['guess', 'I guessed', 'G', 'dice']].map(function (c) {
        return '<button class="bzcf ' + c[0] + (it.conf === c[0] ? ' on' : '') + '" type="button" data-act="bz-conf" data-c="' + c[0] + '">' + ico(c[3]) + c[1] + ' <kbd>' + c[2] + '</kbd></button>'; }).join('') +
        (it.conf === 'guess' && it.ok ? '<small class="gold">A lucky guess isn’t counted as known: it goes to your revision queue.</small>' : '') + (it.conf === 'sure' && !it.ok ? '<small class="red">Sure but wrong: this one gets top priority.</small>' : '') + '</div>');
  }
  function pickAns(it, j, redraw) {   // a number key or a tap on an option
    if (it.done) return;
    if (it.t === 'q') { if (it.ty) return; var q = getQ(it), k = it.ord[j]; if (k == null) return; answered(it, k === q.a, k); }
    else if (it.t === 'gap') { var k2 = it.ord[j]; if (k2 == null) return; answered(it, k2 === it.a, k2); }
    else if (it.t === 'tf') {
      if (!it.ph) { if (j > 1) return; tfPick(it, j === 0 ? 1 : 0); }
      else { var k3 = it.fo[j]; if (k3 == null) return; answered(it, k3 === 0, k3); }
    } else if (it.t === 'mech') { var k4 = it.ord[j]; if (k4 == null || k4 < it.at) return; mechStep(it, k4); }
    redraw();
  }
  function tfPick(it, v) {
    it.tfv = v;
    if (v === 1) answered(it, !it.f, -1);
    else if (!it.f) answered(it, false, -1);
    else { it.ph = 1; save(); }
  }
  function mechStep(it, k) {
    var m = mechBy(it.id); if (!m || it.done) return;
    if (k === it.at) { it.at++; it.msg = '<b>Step ' + it.at + '.</b> ' + esc(m.steps[k].why); if (it.at >= m.steps.length) answered(it, it.slip <= 1, -1); else save(); }
    else { it.slip++; it.msg = '<span class="red">Not yet: “' + esc(m.steps[k].t) + '” comes later.</span> ' + (it.at ? 'What comes straight after step ' + it.at + '?' : 'What starts it all?'); save(); }
  }

  /* ---------- Blitz challenge, Diagnostic, Retrieval practice ---------- */
  function rQuiz(id, kind) {
    var run = getRun(id);
    if (!run.q) {
      if (kind === 'prac') run.q = buildPrac(id);
      else run.q = buildQuiz(id, kind);
      save();
    }
    var Q = run.q;
    if (!Q.items.length) {
      app.innerHTML = frame(head(id, run) + '<section class="bzquiz"><div class="bzdone"><h2>No questions here</h2><p>This lecture has no questions in the Q bank or in its cards’ key words that could be used. Nothing is made up, so this step is skipped.</p>' +
        '<button class="btn big" type="button" data-act="bz-next">Next <kbd>Enter</kbd></button></div></section>');
      setPage({ key: function (e) { return stdKeys(e, { next: function () { nextStep(id); } }); } });
      return;
    }
    if (Q.i >= Q.items.length) return quizEnd(id, kind);
    var it = Q.items[Q.i];
    var redraw = function () { keepTime(run); rQuiz(id, kind); };
    var note = '';
    if (!Q.i && !it.done) {
      var nt = Q.note || {};
      if (kind === 'prac') note = '<p class="bznote">' + (Q.weakN ? 'Fresh questions on your weak concepts' + (Q.sameN ? ' (' + Q.sameN + ' had no other question, so they come back reshuffled)' : '') + '. A miss comes back once more at the end.' : 'No weak concepts here: these are the questions you’ve seen least.') + '</p>';
      else note = '<p class="bznote">' + plural(Q.n, 'question') + ' from ' + nt.secs + ' of the lecture’s ' + plural(nt.secN, 'section') + ': ' +
        [nt.bank ? nt.bank + ' from the Q bank' : '', nt.pic ? plural(nt.pic, 'OSPE bank question') + (nt.ty ? ' (' + (nt.ty === nt.pic ? 'all' : nt.ty) + ' to type)' : '') : '', nt.lq ? nt.lq + ' from the lecture’s own quiz' : '', nt.gap ? nt.gap + ' fill-the-gap from its cards' + (nt.bank ? ' (the Q bank has only ' + (BANK[id] || []).length + ' on it)' : ' (it has no Q bank questions)') : '', nt.mech ? nt.mech + ' chain to order' : '', nt.tf ? nt.tf + ' true-or-false' : ''].filter(Boolean).join(', ') +
        (nt.secs < nt.secN ? '. The rest of the sections have no questions linked to them.' : '.') + '</p>';
    }
    app.innerHTML = frame(head(id, run, tools({ timer: 1, size: 1 })) + '<section class="bzquiz">' + qbar(Q.items, Q.i, ico(SICON[kind]) + ' ' + STEPN[kind] + ' · question ' + (Q.i + 1) + ' of ' + Q.items.length) + note +
      '<div class="bzqbox">' + qBody(it) + '</div>' +
      (it.done ? '<div class="bznav"><span></span><button class="btn big" type="button" data-act="bz-next">' + (Q.i + 1 < Q.items.length ? 'Next question →' : 'See how it went →') + ' <kbd>Enter</kbd></button></div>' : '') + '</section>');
    var next = function () {
      if (!it.done) return; commit(it); keepTime(run); Q.i++;
      if (kind === 'prac' && Q.i >= Q.items.length && !Q.again) {   // a miss comes back once more, later in this session, in another form
        Q.again = 1; var used = {};
        Q.items.forEach(function (x) { if (x.key) used[x.key] = 1; if (x.gk) used[x.gk] = 1; });
        Q.items.filter(function (x) { return x.wk && x.done && !x.ok; }).forEach(function (x) { var a = altItem(x.cid, x.lid, used); if (a) { a.rep = 1; a.again = 1; used[a.key] = 1; Q.items.push(a); } });
      }
      save(); window.scrollTo(0, 0); rQuiz(id, kind);
    };
    tyWire(it, redraw);
    setPage({ clock: function () { return A.mmss(spent(run)); }, size: 1,
      ty: function () { tyCheck(it, redraw); }, tyskip: function () { tySkip(it, redraw); }, tyov: function () { tyOv(it, redraw); },
      ans: function (j) { pickAns(it, j, redraw); }, conf: function (c) { conf(it, c); redraw(); }, next: next,
      tf: function (v) { if (!it.done && !it.ph) { tfPick(it, v); redraw(); } }, step: function (k) { mechStep(it, k); redraw(); },
      leave: function () { if (it.done) commit(it); },
      key: function (e) { return stdKeys(e, { next: it.done ? next : null, digit: it.done ? null : function (j) { pickAns(it, j, redraw); }, conf: it.done ? function (c) { conf(it, c); redraw(); } : null, size: 1 }); } });
  }
  function tally(items) {
    var t = { n: items.length, ok: 0, solid: 0, s: 0, u: 0, g: 0, gr: 0 };
    items.forEach(function (it) {
      if (it.ok) { t.ok++; if (it.conf !== 'guess') t.solid++; else t.gr++; }
      if (it.conf === 'sure') t.s++; else if (it.conf === 'unsure') t.u++; else if (it.conf === 'guess') t.g++;
    });
    return t;
  }
  function band(p) {
    var th = B().cfg.th;
    if (p >= th[0]) return { k: 'strong', t: 'Strong performance', s: 'This lecture is in good shape.' };
    if (p >= th[1]) return { k: 'mid', t: 'Targeted repair recommended', s: 'A good base. The repair goes straight at the gaps.' };
    return { k: 'low', t: 'More learning recommended', s: 'It’ll be marked “Needs revision”, and a Rapid revision on it is planned. No retest loop: you move on either way.' };
  }
  function quizEnd(id, kind) {
    var run = getRun(id), Q = run.q;
    Q.items.forEach(commit);
    var t = tally(Q.items), bd = band(pct(t.solid, t.n));
    if (!Q.logged) {
      Q.logged = 1;
      var a = { t: Date.now(), k: kind, n: t.n, ok: t.ok, solid: t.solid, s: t.s, u: t.u, g: t.g };
      if (id === '*rev') { var per = {}; Q.items.forEach(function (it) { var p = per[it.lid] || (per[it.lid] = []); p.push(it); }); for (var l in per) { var tt = tally(per[l]); rec(l).att.push({ t: a.t, k: 'prac', n: tt.n, ok: tt.ok, solid: tt.solid, s: tt.s, u: tt.u, g: tt.g }); } }
      else rec(id).att.push(a);
      save();
    }
    if (kind === 'prac') return nextStep(id);
    var nxt = STEPN[ROUTES[run.r].steps[run.k + 1]];
    app.innerHTML = frame(head(id, run) + '<section class="bzquiz"><div class="bzsum ring ' + bd.k + '">' +
      rings([{ r: 50, w: 9, p: t.solid / t.n, g: ['#5fdc9b', '#5fe1ff'] }, { r: 38, w: 5, p: t.ok / t.n, g: ['#ffd36b', '#ffb35c'] }], '<b>' + pct(t.solid, t.n) + '%</b><span>known</span>', 136) +
      '<div><span class="mono">' + STEPN[kind] + ' · done</span>' +
      '<h2>' + t.ok + ' of ' + t.n + ' right' + (t.gr ? ' <small>(' + t.gr + ' of them guessed)</small>' : '') + '</h2>' +
      '<p><b>' + bd.t + '.</b> ' + bd.s + '</p>' + stack(t.solid, t.gr, t.n - t.ok) +
      '<p class="soft">' + (t.s + t.u + t.g ? 'You marked ' + [t.s ? t.s + ' as known' : '', t.u ? t.u + ' as unsure' : '', t.g ? t.g + ' as guessed' : ''].filter(Boolean).join(', ') + '.' : 'You didn’t mark how sure you were; that’s fine.') + '</p></div></div>' +
      '<ul class="bzres">' + Q.items.map(function (it) { return '<li class="' + (it.ok ? 'ok' : 'no') + '"><b>' + (it.ok ? '✓' : '✗') + '</b><span>' + esc(stemText(it).slice(0, 140)) + (it.conf === 'guess' ? ' <span class="bzb gold">guessed</span>' : it.conf === 'unsure' ? ' <span class="bzb">unsure</span>' : '') + '</span></li>'; }).join('') + '</ul>' +
      '<div class="bznav"><span></span><button class="btn big" type="button" data-act="bz-next">Next: ' + nxt + ' ' + ico('arrow') + ' <kbd>Enter</kbd></button></div></section>');
    setPage({ next: function () { nextStep(id); }, key: function (e) { return stdKeys(e, { next: function () { nextStep(id); } }); } });
  }

  /* ---------- Knowledge repair ---------- */
  var WHYN = { confident: 'Sure but wrong', wrong: 'Missed', repeat: 'Missed before too', guess: 'Right, but a guess', unsure: 'Right, but unsure' };
  var WHYO = ['confident', 'wrong', 'repeat', 'guess', 'unsure'];
  function buildRepair(id) {
    var run = getRun(id), items = (run.q && run.q.items) || [], by = {}, out = [];
    items.forEach(function (it, i) {
      if (!it.done || !it.cid) return;
      var why = !it.ok ? (it.conf === 'sure' ? 'confident' : 'wrong') : it.conf === 'guess' ? 'guess' : it.conf === 'unsure' ? 'unsure' : null;
      if (!why) return;
      var e = by[it.cid] || (by[it.cid] = { cid: it.cid, lid: it.lid, why: [], its: [] });
      if (e.why.indexOf(why) < 0) e.why.push(why); e.its.push(i);
    });
    openW(id).forEach(function (w) { if (!by[w.cid] && (w.err >= 2 || w.cw)) by[w.cid] = { cid: w.cid, lid: w.lid, why: ['repeat'], its: [] }; });
    for (var k in by) { var e = by[k]; e.why.sort(function (a, b) { return WHYO.indexOf(a) - WHYO.indexOf(b); }); out.push(e); }
    out.sort(function (a, b) { return WHYO.indexOf(a.why[0]) - WHYO.indexOf(b.why[0]); });
    return { list: out.slice(0, 8), left: out.slice(8).map(function (e) { return e.cid; }), i: 0, fixed: 0 };
  }
  function rRepair(id) {
    var run = getRun(id);
    if (!run.rep) { run.rep = buildRepair(id); save(); }
    var R = run.rep;
    if (!R.list.length) {
      app.innerHTML = frame(head(id, run) + '<section class="bzrep"><div class="bzdone"><h2>Nothing to repair</h2><p>Every answer was right and none was a guess or unsure. That’s the first pass done.</p>' +
        '<button class="btn big" type="button" data-act="bz-next">Clear the first pass <kbd>Enter</kbd></button></div></section>');
      setPage({ key: function (e) { return stdKeys(e, { next: function () { nextStep(id); } }); } });
      return;
    }
    if (R.i >= R.list.length) return repairEnd(id);
    var e = R.list[R.i], used = {};
    ((run.q && run.q.items) || []).forEach(function (it) { if (it.key) used[it.key] = 1; if (it.gk) used[it.gk] = 1; });
    var redraw = function () { keepTime(run); rRepair(id); };
    if (!e.ph || e.ph === 'learn') {
      var mine = e.its.map(function (i) { return run.q.items[i]; });
      app.innerHTML = frame(head(id, run, tools({ size: 1 })) + '<section class="bzrep">' + bar(R.i, R.list.length, 'Concept ' + (R.i + 1) + ' of ' + R.list.length + ' · about ' + mins(Math.max(1, (R.list.length - R.i) * 1.2)) + ' left') +
        '<div class="bzwhy">' + e.why.map(function (w) { return '<span class="bzb' + (w === 'confident' || w === 'repeat' ? ' red' : w === 'guess' ? ' gold' : '') + '">' + WHYN[w] + '</span>'; }).join('') + '</div>' +
        mine.map(function (it) {
          return '<div class="bzwas"><p class="soft">' + esc(stemText(it)) + '</p>' + (it.ok ? '' : '<p>' + (it.ty ? 'You typed' : 'You picked') + ': <s>' + esc(it.t === 'q' ? (it.ty ? it.tx || '(nothing)' : getQ(it).o[it.pk]) : it.t === 'gap' ? it.o[it.pk] : it.t === 'tf' ? (it.tfv ? 'True' : 'False') : '') + '</s></p>') +
            '<p>Right: <b>' + esc(rightText(it)) + '</b></p>' + (it.t === 'q' && getQ(it).w ? '<p>' + esc(getQ(it).w) + '</p>' : '') + '</div>';
        }).join('') +
        '<p class="mono soft">From the lecture</p>' + cardHtml(e.cid, { sec: 1 }) +
        '<div class="bznav"><button class="tg" type="button" data-act="bz-defer">Save the rest for revision</button><button class="btn big" type="button" data-act="bz-next">Check yourself → <kbd>Enter</kbd></button></div></section>');
      var toAsk = function () { e.ph = 'ask'; e.ask = altItem(e.cid, e.lid || lidOf(e.cid), used); if (e.ask) e.ask.rep = 1; save(); window.scrollTo(0, 0); redraw(); };
      setPage({ next: toAsk, size: 1, key: function (e2) { return stdKeys(e2, { next: toAsk, size: 1 }); } });
      return;
    }
    var it = e.ask;
    if (!it) { e.ph = 'done'; R.i++; save(); return redraw(); }
    var nextC = function () {
      if (!it.done) return;
      if (!e.scored) {
        e.scored = 1; commit(it);
        if (it.ok) { R.fixed++; if (B().weak[e.cid]) weakHit(e.cid, true); }
        else { if (B().weak[e.cid]) weakHit(e.cid, false); else weakAdd(e.cid, e.lid, it.key || it.id, 'wrong', null); }
      }
      e.ph = 'done'; R.i++; save(); window.scrollTo(0, 0); redraw();
    };
    app.innerHTML = frame(head(id, run, tools({ size: 1 })) + '<section class="bzquiz">' + bar(R.i + (it.done ? 1 : 0), R.list.length, 'Concept ' + (R.i + 1) + ' of ' + R.list.length + ' · check yourself') +
      '<div class="bzqbox">' + qBody(it) + '</div>' +
      (it.done ? '<div class="bznav"><button class="tg" type="button" data-act="bz-defer">Save the rest for revision</button><button class="btn big" type="button" data-act="bz-next">' + (R.i + 1 < R.list.length ? 'Next concept →' : 'Finish the repair →') + ' <kbd>Enter</kbd></button></div>' : '') + '</section>');
    tyWire(it, redraw);
    setPage({ size: 1, next: nextC, ty: function () { tyCheck(it, redraw); }, tyskip: function () { tySkip(it, redraw); }, tyov: function () { tyOv(it, redraw); }, ans: function (j) { pickAns(it, j, redraw); }, tf: function (v) { if (!it.done && !it.ph) { tfPick(it, v); redraw(); } }, step: function (k) { mechStep(it, k); redraw(); },
      key: function (e2) { return stdKeys(e2, { next: it.done ? nextC : null, digit: it.done ? null : function (j) { pickAns(it, j, redraw); }, size: 1 }); } });
  }
  function deferRest(id) {
    var run = getRun(id), R = run && run.rep; if (!R) return;
    for (var i = R.i; i < R.list.length; i++) { var e = R.list[i]; if (!e.scored) { e.deferred = 1; if (!B().weak[e.cid] && e.why.indexOf('unsure') < 0) weakAdd(e.cid, e.lid, null, 'wrong', null); } }
    R.i = R.list.length; save(); repairEnd(id);
  }
  function repairEnd(id) {
    var run = getRun(id), R = run.rep, lid = id;
    var def = R.list.filter(function (e) { return e.deferred || (e.ask && !e.ask.ok); }), ow = openW(lid);
    app.innerHTML = frame(head(id, run) + '<section class="bzrep"><div class="bzsum"><span class="mono">Knowledge repair · done</span><h2>' + R.fixed + ' of ' + plural(R.list.length, 'concept') + ' fixed for now</h2>' +
      '<p>' + (ow.length ? plural(ow.length, 'weak concept') + ' from this lecture ' + (ow.length === 1 ? 'is' : 'are') + ' in your revision queue. The first comes back ' + when(ow.map(function (w) { return w.next; }).filter(Boolean).sort(function (a, c) { return a - c; })[0]) + ', then spaced out until it sticks.' : 'No weak concepts left in this lecture.') + '</p>' +
      (def.length ? '<ul class="bzres">' + def.map(function (e) { return '<li class="no"><b>↻</b><span>' + esc(cardTitle(e.cid)) + '</span></li>'; }).join('') + '</ul>' : '') + '</div>' +
      '<div class="bznav"><span></span><button class="btn big" type="button" data-act="bz-next">Clear the first pass <kbd>Enter</kbd></button></div></section>');
    setPage({ next: function () { nextStep(id); }, key: function (e) { return stdKeys(e, { next: function () { nextStep(id); } }); } });
  }

  /* ---------- Rapid revision: weak concepts, retrieval practice, feedback ---------- */
  function startRev() {
    var due = dueW(null).slice(0, 12);
    if (!due.length) due = openW(null).slice(0, 8);
    if (!due.length) return showDash();
    B().rev = { r: 'C', k: 0, t0: Date.now(), list: due.map(function (w) { return w.cid; }), ms: 0 };
    B().last = '*rev'; save(); step('*rev');
  }
  function weakList(id) {
    var run = getRun(id);
    if (!run.list) { var ws = openW(id); run.list = (ws.filter(function (w) { return w.next <= Date.now(); }).length ? ws.filter(function (w) { return w.next <= Date.now(); }) : ws).slice(0, 10).map(function (w) { return w.cid; }); save(); }
    return run.list;
  }
  function rWeak(id) {
    var run = getRun(id), list = weakList(id), b = B();
    app.innerHTML = frame(head(id, run, tools({ size: 1 })) + '<section class="bzrep">' +
      (list.length ? '<p class="bznote">' + plural(list.length, 'weak concept') + ', the most important first. Skim them, open a card if you need it, then answer fresh questions on them.</p>' +
        '<ul class="bzwl">' + list.map(function (cid, i) {
          var w = b.weak[cid] || { qs: [] }, q = null;
          for (var j = w.qs.length - 1; j >= 0 && !q; j--) if (QBY[w.qs[j]]) q = QBY[w.qs[j]];
          return '<li><div class="bzwlh"><b>' + esc(cardTitle(cid)) + '</b><span class="mono soft">' + esc(title(w.lid || lidOf(cid))) + '</span><span class="bzbs">' + badges(w) + '</span></div>' +
            (q && q.w ? '<p>' + esc(q.w) + '</p>' : '') + '<details><summary>Open the card</summary>' + cardHtml(cid, { sec: 1 }) + '</details></li>';
        }).join('') + '</ul>'
        : '<p class="bznote">No weak concepts in this lecture right now. The practice uses the questions you’ve seen least.</p>') +
      '<div class="bznav"><span></span><button class="btn big" type="button" data-act="bz-next">Start the practice → <kbd>Enter</kbd></button></div></section>');
    setPage({ size: 1, next: function () { nextStep(id); }, key: function (e) { return stdKeys(e, { next: function () { nextStep(id); }, size: 1 }); } });
  }
  function buildPrac(id) {
    var run = getRun(id), list = id === '*rev' ? run.list : weakList(id), items = [], used = {}, same = 0;
    list.forEach(function (cid) {
      var w = B().weak[cid] || { qs: [] }, u = {}; w.qs.forEach(function (k) { u[k] = 1; });
      for (var k in used) u[k] = 1;
      var it = altItem(cid, w.lid || lidOf(cid), u); if (!it) return;
      if (it.same) same++;
      it.wk = 1; used[it.key] = 1; items.push(it);
    });
    if (!list.length && id !== '*rev') {   // nothing weak: the questions seen least
      var p = A.parsed(id), cands = (BANK[id] || []).concat(OB[id] || []).map(function (x) { return { key: x.key, cid: x.cid }; });
      spread(cands, p).slice(0, 6).forEach(function (c) { items.push(qItem(c, id)); });
      if (!items.length) p.cards.slice(0, 6).forEach(function (c) { var g = gapItem(id, c.id); if (g) items.push(g); });
    }
    return { items: halfTy(items), i: 0, n: items.length, weakN: list.length, sameN: same, again: 0 };
  }
  function rFb(id) {   // what the practice changed, then the lecture's state
    var run = getRun(id), Q = run.q || { items: [] };
    if (!run.scored) {
      run.scored = 1;
      Q.items.forEach(function (it) { if (it.wk && it.done && !(it.ok && it.conf === 'guess')) weakHit(it.cid, it.ok); });   // a lucky guess doesn't move it on
      save();
    }
    var b = B(), rows = Q.items.map(function (it) {
      var w = b.weak[it.cid];
      return '<li class="' + (it.ok ? 'ok' : 'no') + '"><b>' + (it.ok ? '✓' : '✗') + '</b><span>' + esc(cardTitle(it.cid)) + ' <small class="soft">' + esc(title(it.lid)) + '</small></span><small>' +
        (it.again ? 'asked again' : !w ? (it.ok ? 'fine' : '') : w.res ? 'fixed for good' : 'back ' + when(w.next)) + '</small></li>';
    }).join('');
    var t = tally(Q.items);
    app.innerHTML = frame(head(id, run) + '<section class="bzrep"><div class="bzsum ' + band(pct(t.ok, t.n)).k + '"><span class="mono">Feedback</span><h2>' + t.ok + ' of ' + t.n + ' right</h2>' +
      '<p class="soft">Right ones move further out (tomorrow, then 3 days, then 7 days if the exam leaves room); missed ones come back tomorrow.</p></div>' +
      (rows ? '<ul class="bzres">' + rows + '</ul>' : '') +
      '<div class="bznav"><span></span><button class="btn big" type="button" data-act="bz-next">Done <kbd>Enter</kbd></button></div></section>');
    setPage({ next: function () { nextStep(id); }, key: function (e) { return stdKeys(e, { next: function () { nextStep(id); } }); } });
  }

  /* ---------- the end of a route ---------- */
  function finish(id) {
    var b = B(), now = Date.now();
    if (id === '*rev') {
      var touched = {}; (b.rev.list || []).forEach(function (cid) { touched[(b.weak[cid] && b.weak[cid].lid) || lidOf(cid)] = 1; });
      Object.keys(touched).forEach(function (l) { if (stOf(l) === 'nr' && !openW(l).length) rec(l).st = 'rc'; });
      b.log.push({ t: now, k: 'rev', n: (b.rev.list || []).length });
      b.rev = null; b.last = null; save();
      return doneScreen(null, 'Revision done', Object.keys(touched).length ? 'Lectures touched: ' + Object.keys(touched).map(title).join(', ') + '.' : '');
    }
    var x = rec(id), run = x.run, att = x.att.filter(function (a) { return a.t >= run.t0; }), t = { n: 0, ok: 0, solid: 0 };
    att.forEach(function (a) { t.n += a.n; t.ok += a.ok; t.solid += a.solid == null ? a.ok : a.solid; });
    var p = t.n ? pct(t.solid, t.n) : 100, th = b.cfg.th, ow = openW(id).length, msg;
    if (run.r === 'C') {
      if (isClr(id)) x.st = p >= th[1] && !ow ? 'rc' : x.st === 'fp' && p >= th[1] ? 'fp' : 'nr';
      msg = isClr(id) ? (x.st === 'rc' ? 'Revision completed.' : 'Still marked “Needs revision”: ' + plural(ow, 'weak concept') + ' left. They come back by themselves.') : 'Revision done. The first pass is still open: do it with “First time studying” or “Studied it before”.';
    } else {
      x.st = p < th[1] || ow >= 3 ? 'nr' : 'fp';
      if (!x.t1) x.t1 = now;
      msg = x.st === 'fp' ? 'First pass cleared. ' + (ow ? plural(ow, 'weak concept') + ' will come back in your revision queue.' : 'Nothing left to fix.') :
        'First pass cleared, marked “Needs revision” (' + (p < th[1] ? p + '% known' : plural(ow, 'weak concept') + ' open') + '). A Rapid revision on it is planned. No need to redo it now.';
    }
    b.log.push({ t: now, k: run.r, lid: id, n: t.n, ok: t.ok });
    x.run = null; b.last = null;
    if (b.pin[id]) delete b.pin[id];
    save();
    doneScreen(id, STN[x.st] === 'In progress' ? 'Done' : STN[x.st], msg);
  }
  function doneScreen(lid, head1, msg) {
    stopAll(); window.scrollTo(0, 0);
    var P = plan(), nx = P.today.filter(function (l) { return !isClr(l) && l !== lid; })[0] || P.left.filter(function (l) { return l !== lid; })[0];
    var due = P.dueN;
    var primary = nx ? '<button class="btn big bzgo1" type="button" data-act="' + (rec(nx).run ? 'bz-cont' : 'bz-route') + '" data-lid="' + esc(nx) + '" data-r="' + recRoute(nx) + '">' + ico('bolt') + ' Next lecture: ' + esc(title(nx)) + ' <kbd>Enter</kbd></button><small>' + rbadge(recRoute(nx)) + ' ' + ROUTES[recRoute(nx)].name + ' · about ' + mins(est(nx)) + '</small>'
      : due ? '<button class="btn big bzgo1" type="button" data-act="bz-rev">' + ico('repeat') + ' Revise ' + plural(due, 'weak concept') + ' <kbd>Enter</kbd></button>' : '<button class="btn big bzgo1" type="button" data-act="bz-exam">' + ico('exam') + ' Practice exam <kbd>Enter</kbd></button>';
    var TLs = TL(), clr = TLs.filter(function (x) { return isClr(x.lid); }).length, st = lid ? stOf(lid) : 'rev', dT = P.doneToday.length;
    app.innerHTML = frame('<section class="bzfin ' + st + '" style="--c:' + (lid ? A.col(subOf(lid).id) : '#ffd36b') + '">' + seal(st) + (lid ? '<span class="mono">' + esc(subOf(lid).name) + ' · ' + esc(title(lid)) + '</span>' : '') + '<h1>' + esc(head1) + '</h1><p>' + esc(msg) + '</p>' +
      '<div class="bzfinp"><div><span class="mono">Syllabus</span><div class="bzbar big"><i style="width:' + pct(clr, TLs.length) + '%"></i></div><small>' + clr + ' of ' + TLs.length + (trk() === 'ospe' ? ' OSPE prelabs and picture sets' : ' lectures') + ' cleared (' + pct(clr, TLs.length) + '%)</small></div>' +
        '<div><span class="mono">Today</span><div class="bzbar big"><i style="width:' + pct(dT, dT + P.today.length) + '%"></i></div><small>' + dT + ' of ' + (dT + P.today.length) + ' lectures done</small></div></div>' +
      '<div class="bzgo">' + primary + '</div><div class="row"><button class="tg" type="button" data-act="bz-break">' + ico('coffee') + ' Take a 5-minute break</button><button class="tg" type="button" data-act="bz-dash">' + ico('grid') + ' Dashboard</button></div></section>');
    setPage({ key: function (e) {
      if (e.key === 'Enter') { var bt = document.querySelector('.bzfin .btn.big'); if (bt) act(bt.getAttribute('data-act'), bt); return true; }
      if (e.key === 'Escape') { showDash(); return true; }
      return false;
    } });
  }
  function breakNow() {
    var end = Date.now() + 5 * 6e4, iv = 0;
    var o = A.overlay('<div class="obox bzbreak"><h2>Break</h2><p class="bzbt mono" id="bzbt">5:00</p><p class="soft">Stand up, drink some water, look at something far away. Your place is saved.</p>' +
      '<div class="row"><button class="btn" type="button" data-act="over-close">I’m back <kbd>Enter</kbd></button></div></div>', 'ask');
    iv = setInterval(function () { var el = document.getElementById('bzbt'); if (!el || !o.parentNode) return clearInterval(iv); var l = end - Date.now(); el.textContent = l > 0 ? A.mmss(l) : 'Time’s up, whenever you’re ready'; }, 500);
  }

  /* ---------- the practice exam: answers hidden until you submit. Each side has its own: EBE asks the Q bank, OSPE the OSPE bank ---------- */
  function exS() {   // each side keeps its own exam choices
    var b = B(), k = trk() === 'ospe' ? 'exSetO' : 'exSet', st = b[k] || (b[k] = { type: 'mix', sid: '', n: 30, timer: true });
    if (!st.subs) st.subs = []; if (!st.src) st.src = 'all'; if (!st.from) st.from = 'all';
    return st;
  }
  function exPool() {   // every question this side's exam can ask
    var all = [];
    if (trk() === 'ospe') OALL.forEach(function (x) { all.push({ key: x.key, sid: x.sid, lid: x.lid, cid: x.cid, pic: x.pic }); });
    else EXAM.forEach(function (sub) { (sub.qs || []).forEach(function (q, i) { all.push({ key: sub.id + ':' + i, sid: sub.id, lid: q.lk && q.lk[0], cid: q.lk && q.lk[1] }); }); });
    return all;
  }
  function subName(sid) { return (A.CAT.filter(function (s) { return s.id === sid; })[0] || {}).name || sid; }
  function exSubs(all) { var has = {}; all.forEach(function (x) { has[x.sid] = 1; }); return A.CAT.filter(function (s) { return has[s.id]; }); }
  function exFilter(all, st) {
    var set = {}; openW(null).forEach(function (w) { set[w.cid] = 1; });
    if (st.type === 'sub') return all.filter(function (x) { return x.sid === st.sid; });
    if (st.type === 'weak') return all.filter(function (x) { return set[x.cid]; });
    if (st.type === 'clr') return all.filter(function (x) { return isClr(x.lid); });
    if (st.type === 'pic') return all.filter(function (x) { return x.pic; });
    if (st.type === 'custom') return all.filter(function (x) {
      return (!st.subs.length || st.subs.indexOf(x.sid) >= 0) && (st.src !== 'pic' || x.pic) && (st.src !== 'txt' || !x.pic) &&
        (st.from !== 'clr' || isClr(x.lid)) && (st.from !== 'weak' || set[x.cid]);
    });
    return all;
  }
  function showExamSetup() {
    stopAll(); window.scrollTo(0, 0);
    var b = B(), ex = b.ex, O = trk() === 'ospe', ow = openW(null), clrN = TL().filter(function (x) { return isClr(x.lid); }).length;
    var st = exS(), all = exPool(), subs = exSubs(all), picA = all.filter(function (x) { return x.pic; }).length;
    if (!st.sid || !subs.some(function (s) { return s.id === st.sid; })) st.sid = subs[0] ? subs[0].id : '';
    var types = [['mix', 'Mixed subjects', 'Every subject, in proportion to its questions'], ['sub', 'One subject', 'Pick it below'],
      ['weak', 'Weak concepts', ow.length ? 'Questions on your ' + plural(ow.length, 'open weak concept') : 'You have no weak concepts here yet'],
      ['clr', O ? 'What you’ve cleared' : 'Cleared lectures', clrN ? 'Only the ' + clrN + (O ? ' prelabs and picture sets' : clrN === 1 ? ' lecture' : ' lectures') + ' you’ve cleared' : 'Clear one first']]
      .concat(O ? [['pic', 'Pictures only', picA ? picA + ' picture questions, every subject' : 'The OSPE pictures didn’t load']] : [])
      .concat([['custom', 'Custom', 'You pick the subjects, the kind of question and where they come from']]);
    if (!types.some(function (x) { return x[0] === st.type; })) st.type = 'mix';
    var pool = exFilter(all, st), tg = function (k, v, lab, on) { return '<button class="tg' + (on ? ' on' : '') + '" type="button" data-act="bz-exset" data-k="' + k + '" data-v="' + v + '">' + lab + '</button>'; };
    var custom = st.type !== 'custom' ? '' : '<div class="bzcust">' +
      '<p class="mono soft">Subjects <small>(none picked = all of them)</small></p><div class="row">' + subs.map(function (s) { return '<button class="tg bzsubtg' + (st.subs.indexOf(s.id) >= 0 ? ' on' : '') + '" type="button" data-act="bz-exset" data-k="subs" data-v="' + s.id + '" style="--c:' + A.col(s.id) + '"><i></i>' + esc(s.name) + '</button>'; }).join('') + '</div>' +
      (O ? '<p class="mono soft">Kind of question</p><div class="row">' + tg('src', 'all', 'Pictures and text', st.src === 'all') + tg('src', 'pic', ico('eye') + ' Pictures only', st.src === 'pic') + tg('src', 'txt', 'Text only', st.src === 'txt') + '</div>' : '') +
      '<p class="mono soft">From</p><div class="row">' + tg('from', 'all', 'Everything', st.from === 'all') + tg('from', 'clr', 'Only what I’ve cleared', st.from === 'clr') + tg('from', 'weak', 'Only my weak concepts', st.from === 'weak') + '</div>' +
      '<p class="bzfine">' + plural(pool.length, 'question') + ' fit these choices.</p></div>';
    app.innerHTML = frame('<header class="top"><button class="btn ghost" type="button" data-act="bz-dash">' + ico('back') + ' Dashboard</button>' + modeSw() + trackSw('ex') + '</header>' +
      '<section class="bzpanel bzexset"><h1>' + (O ? 'OSPE practice exam' : 'Practice exam') + '</h1><p class="soft">' +
        (O ? 'Questions from the OSPE bank: the prelabs and the pictures, typed or with choices. ' : 'Questions from the Q bank (no prelab questions). ') +
        'Your answers stay hidden until you submit; then every question is corrected with its explanation, and the misses go to your revision queue.</p>' +
      (ex && !ex.done ? '<div class="bzcont"><button class="btn big" type="button" data-act="bz-exres">Resume the exam in progress <kbd>Enter</kbd></button><small>' + esc(ex.label) + ' · ' + ex.qs.filter(exA).length + ' of ' + ex.qs.length + ' answered</small></div>' : '') +
      '<div class="bzopts types">' + types.map(function (x) { return '<button class="bzopt' + (st.type === x[0] ? ' on' : '') + '" type="button" data-act="bz-exset" data-k="type" data-v="' + x[0] + '"><span><b>' + x[1] + '</b><small>' + x[2] + '</small></span></button>'; }).join('') + '</div>' +
      (st.type === 'sub' ? '<div class="row">' + subs.map(function (s) { return tg('sid', s.id, esc(s.name), st.sid === s.id); }).join('') + '</div>' : '') + custom +
      (O ? oTypeRow('ex') : '') +
      '<p class="mono soft">How many</p><div class="row">' + [10, 20, 30, 40, 50].map(function (n) { return tg('n', n, n, st.n === n); }).join('') + '</div>' +
      '<p class="mono soft">Timer</p><div class="row">' + tg('timer', 1, O ? '1 minute a question, 1½ if typed' : '1 minute a question', st.timer) + tg('timer', 0, 'No timer', !st.timer) + '</div>' +
      '<div class="bzgo"><button class="btn big bzgo1" type="button" data-act="bz-exgo"' + (pool.length ? '' : ' disabled') + '>' + ico('exam') + ' Start the exam · ' + Math.min(st.n, pool.length) + ' questions <kbd>Enter</kbd></button></div></section>');
    setPage({ key: function (e) {
      if (e.key === 'Escape') { showDash(); return true; }
      if (e.key === 'Enter') { if (ex && !ex.done) rExam(); else startExam(); return true; }
      if (e.key === 't' || e.key === 'T') { setTrack(O ? 'ebe' : 'ospe', 'ex'); return true; }
      return false;
    } });
  }
  function startExam() {
    var b = B(), st = exS(), O = trk() === 'ospe', qs = A.store().qseen || {}, pool = exFilter(exPool(), st), label;
    label = st.type === 'sub' ? 'One subject · ' + subName(st.sid) : st.type === 'weak' ? 'Weak concepts' : st.type === 'clr' ? (O ? 'What you’ve cleared' : 'Cleared lectures') : st.type === 'pic' ? 'Pictures only' :
      st.type === 'custom' ? 'Custom · ' + (st.subs.length ? st.subs.map(subName).join(', ') : 'every subject') + (O && st.src === 'pic' ? ', pictures' : O && st.src === 'txt' ? ', text' : '') + (st.from === 'clr' ? ', cleared' : st.from === 'weak' ? ', weak concepts' : '') : 'Mixed subjects';
    if (O) label = 'OSPE · ' + label;
    if (!pool.length) { A.overlay('<div class="obox"><h2>No questions for that</h2><p>' + (st.type === 'weak' || st.from === 'weak' ? 'You have no weak concepts with questions here yet.' : st.type === 'clr' || st.from === 'clr' ? 'Clear one first.' : 'Nothing fits those choices.') + '</p><div class="row"><button class="btn" type="button" data-act="over-close">OK <kbd>Enter</kbd></button></div></div>', 'ask'); return; }
    var n = Math.min(st.n, pool.length), pick = [];
    var fresh = function (l) { return shuffle(l.slice()).sort(function (a, c) { return (qs[a.key] || 0) - (qs[c.key] || 0); }); };
    if (st.type === 'mix' || st.type === 'custom') {   // in proportion to each subject's questions
      var bySub = {}; pool.forEach(function (x) { (bySub[x.sid] || (bySub[x.sid] = [])).push(x); });
      var subs = Object.keys(bySub), share = {}, got = 0;
      subs.forEach(function (s) { share[s] = Math.floor(n * bySub[s].length / pool.length); got += share[s]; });
      shuffle(subs).forEach(function (s) { if (got < n) { share[s]++; got++; } });
      subs.forEach(function (s) { pick = pick.concat(fresh(bySub[s]).slice(0, share[s])); });
      shuffle(pick);
    } else pick = fresh(pool).slice(0, n);
    var now = Date.now(), items = pick.map(function (x) { return { key: x.key, lid: x.lid, cid: x.cid, sid: x.sid, ord: orderFor(QBY[x.key]), pk: -1 }; });
    if (O) halfTy(items);
    var ms = items.reduce(function (m, x) { return m + (x.ty ? 9e4 : 6e4); }, 0);
    b.ex = { tr: trk(), label: label + ' · ' + plural(items.length, 'question'), short: items.length < st.n ? 'Only ' + items.length + ' questions fit this choice.' : '', type: st.type, ty: O ? tyMode() : '', t0: now, end: st.timer ? now + ms : 0, i: 0, done: 0, qs: items };
    b.last = '*exam'; save(); rExam();
  }
  function exA(x) { return x.ty ? !!String(x.tx || '').trim() : x.pk >= 0; }   // answered?
  function rExam() {
    var b = B(), ex = b.ex; if (!ex) return showExamSetup();
    if (ex.done) return examRes();
    stopAll(); B().last = '*exam';
    if (ex.paused != null) { ex.end = Date.now() + ex.paused; delete ex.paused; }
    save();
    if (ex.end && Date.now() >= ex.end) return submitExam(true);
    var x = ex.qs[ex.i], q = QBY[x.key], left = ex.qs.filter(function (y) { return !exA(y); }).length;
    var body = x.ty ? '<div class="bzty"><input id="bzexty" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type your answer, then Enter" value="' + esc(x.tx || '') + '"></div><p class="bzfine">' + ico('pen') + ' Type it · Enter saves it and goes on · small spelling slips are fine</p>'
      : '<div class="bzopts">' + x.ord.map(function (k, j) { return '<button class="bzopt' + (x.pk === k ? ' on' : '') + '" type="button" data-act="bz-ans" data-i="' + j + '"><kbd>' + (j + 1) + '</kbd><span>' + esc(q.o[k]) + '</span></button>'; }).join('') + '</div>';
    app.innerHTML = frame('<header class="bztop"><button class="btn ghost sm" type="button" data-act="bz-exit">← Save and exit <kbd>Esc</kbd></button><div class="bzwhere"><span class="mono">Practice exam · ' + esc(ex.label) + '</span>' +
      (ex.short && !ex.i ? '<small class="soft">' + esc(ex.short) + '</small>' : '') + '</div>' + (ex.end ? '<span class="bztime mono" id="bztime"></span>' : '') + tools({ size: 1 }) + '</header>' +
      '<section class="bzquiz">' + bar(ex.qs.length - left, ex.qs.length, 'Question ' + (ex.i + 1) + ' of ' + ex.qs.length + ' · ' + (ex.qs.length - left) + ' answered') +
      '<div class="bzqbox"><span class="mono soft">' + esc(subName(x.sid)) + (q.pic ? ' · OSPE picture' : '') + (x.ty ? ' · type the answer' : '') + '</span>' + picHtml(q, x.key) + '<h2 class="bzq">' + esc(q.q) + '</h2>' + body + '</div>' +
      '<div class="bznav"><button class="btn ghost" type="button" data-act="bz-prev"' + (ex.i ? '' : ' disabled') + '>← Back</button>' +
        (ex.i + 1 < ex.qs.length ? '<button class="btn" type="button" data-act="bz-next">Next → <kbd>Enter</kbd></button>' : '<button class="btn big bzgo1" type="button" data-act="bz-exsub">' + ico('check') + ' Submit the exam</button>') + '</div>' +
      '<div class="bzgrid">' + ex.qs.map(function (y, j) { return '<button class="' + (exA(y) ? 'a' : '') + (y.ty ? ' t' : '') + (j === ex.i ? ' on' : '') + '" type="button" data-act="bz-exq" data-i="' + j + '">' + (j + 1) + '</button>'; }).join('') + '</div>' +
      '<div class="row"><button class="tg" type="button" data-act="bz-exsub">Submit now' + (left ? ' (' + left + ' unanswered)' : '') + '</button></div></section>');
    var go = function (j) { if (j < 0 || j >= ex.qs.length) return; ex.i = j; save(); rExam(); };
    var inp = $('bzexty');
    if (inp) {
      inp.addEventListener('input', function () { x.tx = inp.value; });
      inp.addEventListener('change', function () { x.tx = inp.value; save(); });
      inp.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' || e.repeat) return;
        e.preventDefault(); e.stopPropagation(); x.tx = inp.value; save();
        if (ex.i + 1 < ex.qs.length) go(ex.i + 1); else { inp.blur(); rExam(); }
      });
      try { inp.focus({ preventScroll: true }); } catch (e2) { inp.focus(); }
    }
    setPage({ exam: 1, clock: ex.end ? function () { if (!ex.end) return A.mmss(ex.paused || 0) + ' left · paused'; var l = ex.end - Date.now(); if (l <= 0) { setTimeout(function () { if (B().ex === ex && !ex.done) submitExam(true); }, 0); return '0:00'; } return A.mmss(l) + ' left'; } : null, size: 1,
      ans: function (j) { if (x.ty) return; var k = x.ord[j]; if (k == null) return; x.pk = k; save(); if (ex.i + 1 < ex.qs.length) setTimeout(function () { go(ex.i + 1); }, 160); else rExam(); },
      next: function () { if (inp) x.tx = inp.value; go(ex.i + 1); }, prev: function () { if (inp) x.tx = inp.value; go(ex.i - 1); }, jump: function (j) { if (inp) x.tx = inp.value; go(j); },
      leave: function () { if (inp) { x.tx = inp.value; save(); } },
      key: function (e) { return stdKeys(e, { next: function () { if (ex.i + 1 < ex.qs.length) go(ex.i + 1); }, prev: function () { go(ex.i - 1); }, digit: function (j) { PAGE.ans(j); }, size: 1 }); } });
  }
  function askSubmit() {
    var ex = B().ex, inp = $('bzexty'); if (inp && ex.qs[ex.i]) ex.qs[ex.i].tx = inp.value;
    var left = ex.qs.filter(function (y) { return !exA(y); }).length;
    if (!left) return submitExam(false);
    A.overlay('<div class="obox"><h2>Submit now?</h2><p>' + plural(left, 'question is', 'questions are') + ' still unanswered. They count as wrong.</p><div class="row"><button class="btn" type="button" data-act="bz-exsub2">Submit <kbd>Enter</kbd></button><button class="btn ghost" type="button" data-act="over-close">Keep going <kbd>Esc</kbd></button></div></div>', 'ask',
      function (e, close) { if (e.key === 'Escape') { close(); return true; } if (e.key === 'Enter') { close(); submitExam(false); return true; } return false; });
  }
  function submitExam(timeUp) {
    var b = B(), ex = b.ex; if (!ex || ex.done) return examRes();
    var inp = $('bzexty'); if (inp && ex.qs[ex.i]) ex.qs[ex.i].tx = inp.value;
    var s = A.store(); s.qseen = s.qseen || {};
    var ok = 0, by = {}, m = MO();
    ex.qs.forEach(function (x) {
      var q = QBY[x.key]; x.ok = x.ty ? typedOk(x.tx || '', q.acc, q.wr) : x.pk === q.a; if (x.ok) ok++;
      var t = by[x.sid] || (by[x.sid] = { n: 0, ok: 0 }); t.n++; if (x.ok) t.ok++;
      if (exA(x)) {
        s.qseen[x.key] = (s.qseen[x.key] || 0) + 1;
        var l = lidOf(x.cid || ''); if (m && m.ev && x.cid && !isO(l)) m.ev(l, x.cid, x.ty ? 'recall' : 'mcq', x.ok, { noNem: true });
        if (!x.ok) weakAdd(x.cid, x.lid, x.key, 'wrong', null);
      }
    });
    ex.done = Date.now(); ex.res = { ok: ok, n: ex.qs.length, by: by, timeUp: !!timeUp };
    b.exLog.push({ t: ex.done, n: ex.qs.length, ok: ok, label: ex.label, tr: ex.tr || 'ebe' });
    b.last = null; save(); examRes();
  }
  function exOv(j) {   // a typed answer that meant the same: count it right
    var b = B(), ex = b.ex, x = ex && ex.qs[j]; if (!x || !ex.done || x.ok || !x.ty || !exA(x)) return;
    x.ok = true; x.ov = 1; ex.res.ok++; var t = ex.res.by[x.sid]; if (t) t.ok++;
    for (var i = b.exLog.length - 1; i >= 0; i--) if (b.exLog[i].t === ex.done) { b.exLog[i].ok++; break; }
    weakOff(x.cid, x.key); save(); examRes(ex.rf || 'wrong');
  }
  function examRes(filter) {
    stopAll();
    var b = B(), ex = b.ex; if (!ex || !ex.done) return showExamSetup();
    var y0 = filter ? window.pageYOffset : 0; window.scrollTo(0, 0);
    var r = ex.res, bd = band(pct(r.ok, r.n)), f = filter || ex.rf || 'wrong';
    var list = ex.qs.map(function (x, j) { return { x: x, j: j }; }).filter(function (y) { return f === 'all' || !y.x.ok || y.x.ov; });
    app.innerHTML = frame('<header class="top"><button class="btn ghost" type="button" data-act="bz-dash">' + ico('back') + ' Dashboard</button>' + modeSw() + '</header>' +
      '<section class="bzsum ring ' + bd.k + '">' + rings([{ r: 50, w: 10, p: r.ok / r.n, g: ['#5fdc9b', '#5fe1ff'], ticks: 1 }], '<b>' + pct(r.ok, r.n) + '%</b><span>' + r.ok + ' / ' + r.n + '</span>', 140) +
      '<div><span class="mono">Practice exam · ' + esc(ex.label) + (r.timeUp ? ' · time ran out' : '') + '</span><h2>' + r.ok + ' of ' + r.n + ' right</h2><p><b>' + bd.t + '.</b> ' +
        (r.n - r.ok ? plural(ex.qs.filter(function (x) { return !x.ok && exA(x); }).length, 'miss', 'misses') + ' went to your revision queue.' : 'Nothing to add to your revision queue.') +
        (ex.qs.some(function (x) { return x.ty && !x.ok && exA(x); }) ? ' A typed answer that means the same? Count it right below.' : '') + '</p>' +
        '<div class="bzby">' + Object.keys(r.by).map(function (sid) { var t = r.by[sid]; return '<span style="--c:' + A.col(sid) + '"><b>' + esc(subName(sid)) + '</b><i class="bzexb"><i style="width:' + pct(t.ok, t.n) + '%"></i></i>' + t.ok + '/' + t.n + '</span>'; }).join('') + '</div></div></section>' +
      '<div class="row"><button class="tg' + (f === 'wrong' ? ' on' : '') + '" type="button" data-act="bz-exf" data-v="wrong">Only the misses</button><button class="tg' + (f === 'all' ? ' on' : '') + '" type="button" data-act="bz-exf" data-v="all">Every question</button></div>' +
      '<ol class="bzcorr">' + list.map(function (y) {
        var x = y.x, q = QBY[x.key], right = q.o[q.a];
        var yours = !exA(x) ? '<p class="red">Not answered.</p>'
          : x.ty ? (x.ok ? (x.ov ? '<p>You typed: <b>' + esc(x.tx) + '</b> <span class="bzb">counted right by you</span></p>' : onorm(x.tx) !== onorm(right) ? '<p>You typed: <b>' + esc(x.tx) + '</b></p>' : '') :
            '<p>You typed: <s>' + esc(x.tx) + '</s> <button class="linkish" type="button" data-act="bz-exov" data-i="' + y.j + '">It means the same: count it right</button></p>')
          : x.ok ? '' : '<p>Your answer: <s>' + esc(q.o[x.pk]) + '</s></p>';
        return '<li value="' + (y.j + 1) + '" class="' + (x.ok ? 'ok' : 'no') + '"><p class="bzq">' + (x.ty ? '<span class="bzb">typed</span> ' : '') + esc(q.q) + '</p>' + picHtml(q, x.key, 'sm') +
          yours + '<p>Right: <b>' + esc(right) + '</b></p>' + (q.w ? '<p class="soft">' + esc(q.w) + '</p>' : '') +
          '<span class="mono soft">' + esc(title(x.lid)) + (x.cid ? ' · ' + esc(cardTitle(x.cid)) : '') + '</span></li>';
      }).join('') + '</ol>' + (list.length ? '' : '<p class="soft">No misses. ✓</p>') +
      '<div class="bzgo">' + (dueW(null).length ? '<button class="btn big" type="button" data-act="bz-rev">Revise the misses now <kbd>Enter</kbd></button>' : '<button class="btn big" type="button" data-act="bz-dash">Back to the dashboard <kbd>Enter</kbd></button>') +
        '<button class="tg" type="button" data-act="bz-exam">Another practice exam</button></div>');
    if (y0) window.scrollTo(0, y0);
    setPage({ key: function (e) {
      if (e.key === 'Enter') { if (dueW(null).length) startRev(); else showDash(); return true; }
      if (e.key === 'Escape') { showDash(); return true; }
      return false;
    } });
  }

  /* ---------- settings ---------- */
  function showSettings() {
    stopAll(); window.scrollTo(0, 0);
    var c = B().cfg;
    app.innerHTML = frame('<header class="top"><button class="btn ghost" type="button" data-act="bz-dash">' + ico('back') + ' Dashboard</button>' + modeSw() + '</header>' +
      '<section class="bzpanel bzset"><h1>Exam and settings</h1>' +
      '<p class="mono soft">EBE · the lectures</p>' +
      '<label><span>Exam name</span><input id="bz-name" type="text" value="' + esc(c.name) + '" maxlength="40"></label>' +
      '<label><span>Exam date</span><input id="bz-date" type="date" value="' + esc(c.exam) + '"></label>' +
      '<p class="mono soft">OSPE · the prelabs and the pictures</p>' +
      '<label><span>Exam name</span><input id="bz-nameo" type="text" value="' + esc(c.nameO || DEF.nameO) + '" maxlength="40"></label>' +
      '<label><span>Exam date</span><input id="bz-dateo" type="date" value="' + esc(c.examO || '') + '"> <small class="soft">(empty: the same day as the EBE)</small></label>' +
      '<label><span>OSPE questions are answered</span><select id="bz-otype"><option value="type"' + (c.oType === 'type' ? ' selected' : '') + '>All by typing</option><option value="half"' + (c.oType !== 'type' ? ' selected' : '') + '>50/50: half typed, half with choices</option></select></label>' +
      '<p class="mono soft">Both</p>' +
      '<label><span>Days kept for revision before it</span><select id="bz-res">' + [0, 1, 2, 3].map(function (n) { return '<option value="' + n + '"' + (c.reserve === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label>' +
      '<label><span>A normal day is</span><select id="bz-load">' + ['light', 'normal', 'intensive'].map(function (k) { return '<option value="' + k + '"' + (c.load === k ? ' selected' : '') + '>' + LOADN[k] + '</option>'; }).join('') + '</select></label>' +
      '<label><span>Lectures a day</span><select id="bz-per"><option value="0"' + (!c.per ? ' selected' : '') + '>Worked out for me</option>' + [2, 3, 4, 5, 6, 7, 8].map(function (n) { return '<option value="' + n + '"' + (c.per === n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label>' +
      '<label><span>“Strong” from</span><input id="bz-th0" type="number" min="50" max="100" value="' + c.th[0] + '"> %</label>' +
      '<label><span>“Targeted repair” from</span><input id="bz-th1" type="number" min="30" max="99" value="' + c.th[1] + '"> % <small class="soft">(below it: more learning)</small></label>' +
      '<label class="ck"><input id="bz-timer" type="checkbox"' + (c.timer ? ' checked' : '') + '> <span>Show a timer while reading and answering (it never stops you)</span></label>' +
      '<label><span>Text size</span><select id="bz-size">' + [0.9, 1, 1.1, 1.2, 1.3, 1.4].map(function (n) { return '<option value="' + n + '"' + (Math.abs(c.size - n) < 0.01 ? ' selected' : '') + '>' + Math.round(n * 100) + '%</option>'; }).join('') + '</select></label>' +
      '<label class="ck"><input id="bz-foc" type="checkbox"' + (c.focus !== false ? ' checked' : '') + '> <span>Focus while reading: light the card you’re on and dim the rest; → and Enter go card by card (F switches it)</span></label>' +
      '<label class="ck"><input id="bz-intro" type="checkbox"' + (c.intro !== false ? ' checked' : '') + '> <span>Play the lightning opening when BLITZ opens (its thunder follows Play’s Sound switch; any key or click skips it)</span></label>' +
      '<p class="soft">Motion: Play’s “Motion: Calm” switch turns animations off here too, the opening included.</p>' +
      '<div class="bzgo"><button class="btn big" type="button" data-act="bz-setsave">Save</button></div></section>');
    setPage({ key: function (e) { if (e.key === 'Escape') { showDash(); return true; } return false; } });
  }
  function saveSettings() {
    var c = B().cfg, v = function (id) { var el = $(id); return el ? el.value : ''; };
    c.name = clean(v('bz-name')) || DEF.name;
    if (/^\d{4}-\d\d-\d\d$/.test(v('bz-date'))) c.exam = v('bz-date');
    c.nameO = clean(v('bz-nameo')) || DEF.nameO; c.examO = /^\d{4}-\d\d-\d\d$/.test(v('bz-dateo')) ? v('bz-dateo') : '';
    c.oType = v('bz-otype') === 'type' ? 'type' : 'half';
    c.reserve = +v('bz-res') || 0; c.load = v('bz-load') || 'normal'; c.per = +v('bz-per') || 0;
    var t0 = Math.max(50, Math.min(100, +v('bz-th0') || 85)), t1 = Math.max(30, Math.min(t0 - 1, +v('bz-th1') || 65)); c.th = [t0, t1];
    c.timer = !!($('bz-timer') && $('bz-timer').checked); c.size = +v('bz-size') || 1;
    c.focus = !!($('bz-foc') && $('bz-foc').checked); c.intro = !!($('bz-intro') && $('bz-intro').checked);
    save(); showDash();
  }

  /* ---------- clicks (play.js hands every data-act starting "bz-" to here) ---------- */
  function act(a, el) {
    var lid = el.getAttribute('data-lid'), b = B();
    if (a === 'bz-open') { showDash(); intro(); }
    else if (a === 'bz-dash') showDash();
    else if (a === 'bz-play') { exitQuiet(); A.store().set.view = 'play'; save(); A.showHome(); }
    else if (a === 'bz-resume') resume();
    else if (a === 'bz-lec') showLec(lid);
    else if (a === 'bz-route') startRoute(lid, el.getAttribute('data-r') || recRoute(lid));
    else if (a === 'bz-cont') step(lid);
    else if (a === 'bz-abandon') { var x = rec(lid); x.run = null; if (x.st === 'ip' && !x.att.length) x.st = 'ns'; if (b.last === lid) b.last = null; save(); showLec(lid); }
    else if (a === 'bz-exit') exitNow();
    else if (a === 'bz-next') { if (PAGE && PAGE.next) PAGE.next(); }
    else if (a === 'bz-prev') { if (PAGE && PAGE.prev) PAGE.prev(); }
    else if (a === 'bz-ans') { if (PAGE && PAGE.ans) PAGE.ans(+el.getAttribute('data-i')); }
    else if (a === 'bz-conf') { if (PAGE && PAGE.conf) PAGE.conf(el.getAttribute('data-c')); }
    else if (a === 'bz-tf') { if (PAGE && PAGE.tf) PAGE.tf(+el.getAttribute('data-v')); }
    else if (a === 'bz-step') { if (PAGE && PAGE.step) PAGE.step(+el.getAttribute('data-k')); }
    else if (a === 'bz-skipread') { var run = getRun(b.last); if (run) { run.skipped = 1; nextStep(b.last); } }
    else if (a === 'bz-size') size(+el.getAttribute('data-d'));
    else if (a === 'bz-focus') { if (PAGE && PAGE.focus) PAGE.focus(); }
    else if (a === 'bz-load') { b.day[dkey(Date.now())] = el.getAttribute('data-l'); save(); showDash(); }
    else if (a === 'bz-pin') { var p = el.getAttribute('data-p'), td = dkey(Date.now()); if (p === 'today') b.pin[lid] = td; else if (p === 'later') b.pin[lid] = 'later:' + td; else delete b.pin[lid]; save(); if (p === 'later') showDash(); else showLec(lid); }
    else if (a === 'bz-rev') startRev();
    else if (a === 'bz-defer') deferRest(b.last);
    else if (a === 'bz-break') breakNow();
    else if (a === 'bz-set') showSettings();
    else if (a === 'bz-setsave') saveSettings();
    else if (a === 'bz-exam') showExamSetup();
    else if (a === 'bz-exset') { var k = el.getAttribute('data-k'), v = el.getAttribute('data-v'), st = exS();
      if (k === 'subs') { var si = st.subs.indexOf(v); if (si < 0) st.subs.push(v); else st.subs.splice(si, 1); } else st[k] = k === 'n' ? +v : k === 'timer' ? v === '1' : v;
      save(); showExamSetup(); }
    else if (a === 'bz-track') setTrack(el.getAttribute('data-v'), el.getAttribute('data-b'));
    else if (a === 'bz-otype') { b.cfg.oType = el.getAttribute('data-v') === 'type' ? 'type' : 'half'; save(); if (el.getAttribute('data-b') === 'ex') showExamSetup(); else showDash(); }
    else if (a === 'bz-tycheck') { if (PAGE && PAGE.ty) PAGE.ty(); }
    else if (a === 'bz-tyskip') { if (PAGE && PAGE.tyskip) PAGE.tyskip(); }
    else if (a === 'bz-tyov') { if (PAGE && PAGE.tyov) PAGE.tyov(); }
    else if (a === 'bz-skipsec') { if (PAGE && PAGE.skipsec) PAGE.skipsec(); }
    else if (a === 'bz-exov') exOv(+el.getAttribute('data-i'));
    else if (a === 'bz-exgo') startExam();
    else if (a === 'bz-exres') rExam();
    else if (a === 'bz-exq') { if (PAGE && PAGE.jump) PAGE.jump(+el.getAttribute('data-i')); }
    else if (a === 'bz-exsub') askSubmit();
    else if (a === 'bz-exsub2') { var ov = document.querySelector('.over'); if (ov && ov._close) ov._close(); submitExam(false); }
    else if (a === 'bz-exf') { if (b.ex) b.ex.rf = el.getAttribute('data-v'); examRes(el.getAttribute('data-v')); }
    else if (a === 'bz-zoom') zoomPic(el.getAttribute('data-k'));
  }
  function exitQuiet() { var id = B().last; if (id === '*exam' && PAGE && PAGE.jump) pauseExam(); if (PAGE && PAGE.leave) PAGE.leave(); if (id && id !== '*exam') keepTime(getRun(id)); save(); stopAll(); }

  window.LXBLITZ = { show: showDash, act: act,
    // for testing from the console
    _: { B: B, plan: plan, openW: openW, dueW: dueW, weakHit: weakHit, buildQuiz: buildQuiz, page: function () { return PAGE; }, est: est, recRoute: recRoute, raw: raw, intro: intro, idleFor: function (ms) { ACT = Date.now() - ms; } } };
  if (window.LXGATE || A.store().set.view === 'blitz') { showDash(); intro(); }
  else {   // Play drew its home before this file loaded: add the Play | BLITZ switch to it
    var top = document.querySelector('#app .top'), tg = top && top.querySelector('.toggles, .tg');
    if (top && !top.querySelector('.modesw')) {
      var sw = document.createElement('div'); sw.className = 'modesw';
      sw.innerHTML = '<button type="button" class="on" aria-current="page">Play</button><button type="button" data-act="bz-open" title="Exam preparation: the fastest way through the syllabus">BLITZ</button>';
      var brand = top.querySelector('.brand'); if (brand && brand.nextSibling) top.insertBefore(sw, brand.nextSibling); else top.appendChild(sw);
    }
  }
})();
