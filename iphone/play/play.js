/* Level X · Play: a test page for the owner's PC only (not part of the app, not published).
   A lecture becomes a boss. Each card arrives with some of its bold key words hidden: you pick (or type) them.
   - New cards: you read the whole card first (the words that will hide glow), then they hide and you fill them in
     straight away, and the card comes back a few steps later; only that later recall clears it. (Recall during the
     first learning: the 2023 ADHD retrieval-practice study found the first learning, not the review, was the weak
     spot. The owner turned down blind guessing: "how would I know the answer if I'm studying it for the 1st time?")
   - The Q bank questions linked to a card (lk) are the boss's attacks; the lecture's own quiz is the final strike.
   - A card's picture or table comes back two cards later as its own round (recall after a short gap).
   - A missed card comes back a few steps later in the same run, its missed words first.
   - A cleared card grows back on the boss after 1, 3, 7, 14, 30 days (spaced repetition), so a beaten boss returns
     when it's time to review.
   Reads the built app in ../dist/www (catalog.js, exam.js, lectures/*.js, img/), so new lectures appear after each
   build. Progress lives in this browser's localStorage ('lxplay.v1'), apart from Level X. ES5, like the app. */
(function () {
  'use strict';

  var ROOT = '../', KEY = 'lxplay.v1', DAY = 864e5;
  var GROW = [0, 1, 3, 7, 14, 30];             // days before a card cleared n times grows back
  var CARD_HP = 10, BLANK_HP = 6, MCQ_HP = 4;  // a card is 10 HP: its blanks share 6, its boss attack 4 (all 10 without one)
  var LENS = [
    { id: 'quick', n: 4, label: 'Quick', sub: '4 cards · 5–8 min' },
    { id: 'normal', n: 8, label: 'Normal', sub: '8 cards · 10–15 min' },
    { id: 'long', n: 999, label: 'Long', sub: 'every card left' }
  ];
  var COL = { anat: '#f17ba1', physio: '#aa9df2', histo: '#d39cf2', bio: '#f2c063', micro: '#5fcf9b', para: '#6cc4e6',
    patho: '#ff8a80', pharma: '#f08ab8', commu: '#b4d77a', radio: '#a7b4f0', mix: '#e8c66a', prelab: '#7cc9cc' };
  var STOP = wordset('not no nor only all both never always and or but also none every each same more less most least very');
  var SMALL = wordset('the a an of in on at to for from by with and or is are was were be been it its this that these those as into than then also not no can may will which who what when where how why do does did has have had their there they them he she his her you your i me my we our');

  var app = document.getElementById('app'), fx = document.getElementById('fx'), stage = null;
  var CAT = window.CATALOG || [], EXAM = window.EXAM || [];
  var S = load(), R = null, X = null, KEYS = null, OVER = null, uid = 0;

  /* ---------- small helpers ---------- */
  function wordset(s) { var o = {}; s.split(' ').forEach(function (w) { o[w] = 1; }); return o; }
  function $(id) { return document.getElementById(id); }
  function each(l, f) { Array.prototype.forEach.call(l, f); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function norm(s) {
    return clean(String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[\u2010-\u2015\u2212]/g, '-').replace(/[^a-z0-9\u0370-\u03ff.%+\-]+/g, ' ')
      .replace(/\s*-\s*/g, '-').replace(/(^|\s)[.\-]+/g, ' ').replace(/[.\-]+(\s|$)/g, ' '));
  }
  function tokens(s) { return norm(s).split(/[\s\-]+/).filter(Boolean); }
  function lev(a, b) {
    if (a === b) return 0; if (!a.length) return b.length; if (!b.length) return a.length;
    var p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) {
      var prev = p[0]; p[0] = i;
      for (j = 1; j <= b.length; j++) { var t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; }
    }
    return p[b.length];
  }
  function mmss(ms) { var s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function inDays(t) { var d = Math.max(1, Math.ceil((t - Date.now()) / DAY)); return d === 1 ? 'tomorrow' : 'in ' + d + ' days'; }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

  /* ---------- saved progress (this page only) ---------- */
  function load() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
    if (!s || s.v !== 1) s = { v: 1 };
    s.set = s.set || {}; if (!s.set.mode) s.set.mode = 'pick'; if (s.set.sound == null) s.set.sound = true; if (!s.set.len) s.set.len = 'normal'; if (s.set.clock == null) s.set.clock = true;
    s.lec = s.lec || {}; s.miss = s.miss || {}; s.qseen = s.qseen || {}; s.log = s.log || []; s.labs = s.labs || {};
    return s;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* full or blocked: the run still works */ } }
  function L(lid) { return S.lec[lid] || (S.lec[lid] = { c: {}, best: 0, runs: 0 }); }
  function lenOf(id) { for (var i = 0; i < LENS.length; i++) if (LENS[i].id === id) return LENS[i]; return LENS[1]; }

  /* ---------- the built app's data ---------- */
  var LECS = {}, BYCARD = {}, PARSED = {};
  // prelabs are numbered on their own (Physiology · Prelab 1), lectures likewise, so the two lists stay apart
  function isPre(l) { return /^prelab\b/i.test((l && l.title) || '') || /-prelab-/.test((l && l.id) || ''); }
  function preName(t) { var x = String(t || '').replace(/^prelab\s*:\s*/i, ''); return x.charAt(0).toUpperCase() + x.slice(1); }
  function tagOf(f) { return (f.pre ? 'Prelab ' : 'Lecture ') + f.n; }
  CAT.forEach(function (s) { var k = [0, 0]; (s.lectures || []).forEach(function (l) { var p = isPre(l) ? 1 : 0; LECS[l.id] = { s: s, l: l, n: ++k[p], pre: !!p }; }); });
  EXAM.forEach(function (sub) {
    (sub.qs || []).forEach(function (q, i) { var cid = q.lk && q.lk[1]; if (cid) (BYCARD[cid] || (BYCARD[cid] = [])).push({ key: sub.id + ':' + i, q: q }); });
  });
  function col(sid) { return COL[sid] || '#9d8cff'; }

  // What the exam asks about, per lecture: the right answers and the stems of its bank questions.
  // A blank is worth more when the exam asks for that exact thing ("from the pyloric…"), less when it's a filler word.
  var EXQ = null;
  function exq(lid) {
    if (!EXQ) {
      EXQ = {};
      EXAM.forEach(function (sub) { (sub.qs || []).forEach(function (q) {
        var l = q.lk && q.lk[0]; if (!l) return;
        var e = EXQ[l] || (EXQ[l] = { ans: [], stem: [] });
        e.ans.push(' ' + tokens((q.o && q.o[q.a]) || '').join(' ') + ' ' + tokens(q.w || '').join(' ') + ' ');
        e.stem.push(' ' + tokens(q.q || '').join(' ') + ' ');
      }); });
    }
    return EXQ[lid] || { ans: [], stem: [] };
  }
  var WEAK = wordset('except true false normal body stomach acid ulcer gastric open closed up down longer shorter stronger weaker deeper lower higher greater lesser left right anterior posterior red intact minimal extensive distorted irritated essential gate sac layer blood stool yes high low big small first last main same other');
  var VERBISH = /\b(lies|lie|runs?|passes|pass|goes|go|drains?|drain|arises?|ends?|begins?|enters?|forms?|gives?|joins?|crosses|leaves|carries|makes?|turns?|comes?)\b/;
  function examValue(lid, g) {
    var e = exq(lid), tk = tokens(g.t), sig = tk.filter(function (w) { return w.length >= 3 && !SMALL[w] && !STOP[w]; }), v = 0;
    if (sig.length) {
      var needle = ' ' + tk.join(' ') + ' ', inAns = 0, inStem = 0, part = 0;
      e.ans.forEach(function (t) { if (t.indexOf(needle) >= 0) inAns++; else if (sig.length > 1 && sig.filter(function (w) { return t.indexOf(' ' + w + ' ') >= 0; }).length >= Math.ceil(sig.length * 0.6)) part++; });
      e.stem.forEach(function (t) { if (t.indexOf(needle) >= 0) inStem++; });
      v += Math.min(3, inAns) * 12 + Math.min(3, part) * 5 + Math.min(3, inStem) * 4;
    }
    if (/\d/.test(g.t)) v += 8;   // numbers are asked a lot
    if (sig.some(function (w) { return w.length >= 7; })) v += 4;   // a specific term, not a common word
    if (/^[A-Z]/.test(g.t) && !/^(The|A|An)\b/.test(g.t)) v += 2;
    if (tk.length === 1 && WEAK[tk[0]]) v -= 14;   // "true", "only", "normal": not what the exam asks
    if (tk.length >= 4) v -= 6 + (VERBISH.test(tk.join(' ')) ? 10 : 0);   // a whole phrase ("all drain into the portal circulation"): the fact is in it, not the phrase
    return v;
  }

  function getLec(lid, cb) {
    if (PARSED[lid]) return cb(PARSED[lid]);
    if (window.LEC && window.LEC[lid]) { PARSED[lid] = parse(lid); return cb(PARSED[lid]); }
    var sc = document.createElement('script');
    sc.src = ROOT + 'lectures/' + lid + '.js';
    sc.onload = function () { if (window.LEC && window.LEC[lid]) { PARSED[lid] = parse(lid); cb(PARSED[lid]); } else cb(null); };
    sc.onerror = function () { cb(null); };
    document.body.appendChild(sc);
  }

  function parse(lid) {
    var box = document.createElement('div');
    box.innerHTML = window.LEC[lid];
    each(box.querySelectorAll('img'), function (im) {
      var s = im.getAttribute('src') || '';
      if (!/^(https?:|data:|\.\.?\/)/.test(s)) im.setAttribute('src', ROOT + s);
      im.removeAttribute('loading');
    });
    each(box.querySelectorAll('button.dz'), function (b) { var im = b.querySelector('.opw') || b.querySelector('img'); if (im) b.parentNode.replaceChild(im, b); });   // .opw: an OSPE picture with its numbered arrows
    each(box.querySelectorAll('figcaption'), function (fc) { fc.textContent = clean(fc.textContent.replace(/·\s*tap to zoom\s*$/i, '')); });
    var lec = { lid: lid, cards: [], quiz: [], pool: [], byId: {}, secs: [] }, seen = {}, cur = -1;
    each(box.querySelectorAll('h2.sec-title, article.chunk'), function (a) {
      if (a.tagName === 'H2') { lec.secs.push({ t: clean(a.textContent), cards: [] }); cur = lec.secs.length - 1; return; }   // the lecture's own sections, for its knowledge tree
      if (a.classList.contains('quizq')) {
        var opts = []; each(a.querySelectorAll('.opt'), function (o) { opts.push(clean(o.textContent)); });
        var h = a.querySelector('h3');
        if (opts.length > 1 && h) lec.quiz.push({ q: clean(h.textContent), o: opts, a: +a.getAttribute('data-ans') || 0, w: a.getAttribute('data-why') || '' });
        return;
      }
      var body = a.querySelector('.body'); if (!body) return;
      var h3 = a.querySelector('.chunk-top h3'), pg = a.querySelector('.pg');
      var c = { id: a.id, title: h3 ? clean(h3.textContent) : 'Card', pg: pg ? clean(pg.textContent) : '', html: body.innerHTML, figs: [], tables: [] };
      each(body.querySelectorAll('figure'), function (f) {
        var im = f.querySelector('img'), fc = f.querySelector('figcaption');
        if (im) c.figs.push({ src: im.getAttribute('src'), cap: fc ? clean(fc.textContent) : '' });
      });
      each(body.querySelectorAll('table'), function (t, i) { if (tableCells(t).length >= 2) c.tables.push(i); });
      cands(body).forEach(function (x) { if (!seen[x.k]) { seen[x.k] = 1; lec.pool.push({ t: x.t, k: x.k, card: c.id }); } });
      if (cur < 0) { lec.secs.push({ t: 'Overview', cards: [] }); cur = 0; }
      lec.secs[cur].cards.push(c.id);
      lec.byId[c.id] = c; lec.cards.push(c);
    });
    lec.secs = lec.secs.filter(function (x) { return x.cards.length; });
    lec.secs.forEach(function (x, i) { x.cards.forEach(function (id) { lec.byId[id].sec = i; }); });
    var rec = L(lid); rec.n = lec.cards.length; save();
    return lec;
  }

  // The bold words a card can hide: not labels ("Site:"), not table headers or a row's own label, not tiny words.
  function cands(root) {
    var out = [], leaves = [];
    each(root.querySelectorAll('b, strong'), function (b) {
      if (b.querySelector('b, strong')) return;
      if (b.closest('th, figcaption, figure, h3, h4, .checks-wrap')) return;
      var td = b.closest('td'); if (td && !td.previousElementSibling) return;
      var t = clean(b.textContent).replace(/[.;,]+$/, '');
      if (t.length < 2 || t.length > 48 || /[:：]\s*$/.test(t) || /[=→←]/.test(t) || t.split(' ').length > 6 || !/[a-z0-9\u0370-\u03ff]/i.test(t)) return;   // no labels, no "A = B" hooks, no whole sentences
      var k = norm(t); if (!k || STOP[k]) return;
      var leaf = b.closest('li, p, td, dd') || b.parentNode, li = leaves.indexOf(leaf);
      if (li < 0) { leaves.push(leaf); li = leaves.length - 1; }
      out.push({ el: b, t: t, k: k, leaf: li });
    });
    return out;
  }
  function tableCells(t) {
    var all = [], texts = {};
    each(t.querySelectorAll('td'), function (td) {
      if (!td.previousElementSibling) return;
      var s = clean(td.textContent);
      if (!s || s.length > 70 || /^[\-–—✓✗×+]+$/.test(s) || (s.length < 2 && !/\d/.test(s))) return;
      texts[s] = (texts[s] || 0) + 1; all.push(td);
    });
    return all.filter(function (td) { return texts[clean(td.textContent)] === 1; });   // a chip must fit only one gap
  }

  // A word that shows elsewhere on the card (not bold) would give the blank away: such words are hidden last.
  function leaky(div, g) {
    var all = tokens(div.textContent), own = [];
    g.els.forEach(function (el) { own = own.concat(tokens(el.textContent)); });
    var sig = tokens(g.t).filter(function (w) { return w.length >= 4 && !SMALL[w]; });
    if (!sig.length) return false;
    var count = function (arr, w) { var n = 0; arr.forEach(function (x) { if (x === w) n++; }); return n; };
    return sig.every(function (w) { return count(all, w) > count(own, w); });
  }
  function chooseBlanks(div, lid, focus) {
    var groups = [], byK = {};
    cands(div).forEach(function (x) {
      var g = byK[x.k];
      if (!g) { g = byK[x.k] = { k: x.k, t: x.t, els: [], leaves: [] }; groups.push(g); }
      g.els.push(x.el); g.leaves.push(x.leaf);
    });
    if (!groups.length) return [];
    var miss = S.miss[lid] || {};
    groups.forEach(function (g, i) {
      g.i = i;
      g.ex = examValue(lid, g);
      g.p = (focus && focus.indexOf(g.k) >= 0 ? 1000 : 0) + Math.min(5, miss[g.k] || 0) * 10 - (leaky(div, g) ? 50 : 0) + g.ex + Math.random() * 8;
    });
    var want = Math.max(1, Math.min(5, Math.ceil(groups.length * 0.35)));
    if (focus && focus.length) want = Math.max(want, Math.min(5, focus.length));
    var used = {}, out = [];
    groups.slice().sort(function (a, b) { return b.p - a.p; }).forEach(function (g) {
      if (out.length >= want || g.leaves.some(function (l) { return used[l]; })) return;   // one blank per line, so two blanks never swap
      g.leaves.forEach(function (l) { used[l] = 1; }); out.push(g);
    });
    return out.sort(function (a, b) { return a.i - b.i; });
  }
  // Wrong options: other bold words of the same lecture that look alike (numbers with numbers, similar length).
  function distract(lec, g, cid, n) {
    var a = g.t, ad = /\d/.test(a), aw = a.split(' ').length, aU = /^[A-Z]/.test(a);
    var pool = lec.pool.filter(function (p) { return p.k !== g.k && p.k.indexOf(g.k) < 0 && g.k.indexOf(p.k) < 0; });
    pool.forEach(function (p) {
      p.s = (/\d/.test(p.t) === ad ? 0 : 8) + Math.abs(p.t.length - a.length) / 5 + Math.abs(p.t.split(' ').length - aw) * 1.2 +
        (/^[A-Z]/.test(p.t) === aU ? 0 : 1) + (p.card === cid ? 1.5 : 0) + Math.random() * 3;
    });
    pool.sort(function (x, y) { return x.s - y.s; });
    var out = [], seen = {}; seen[g.k] = 1;
    for (var i = 0; i < pool.length && out.length < n; i++) if (!seen[pool[i].k]) { seen[pool[i].k] = 1; out.push(pool[i].t); }
    return out;
  }
  function typedOk(inp, ans) {
    var a = norm(ans), b = norm(inp);
    if (!b) return false; if (a === b) return true;
    var na = (a.match(/\d+(?:\.\d+)?/g) || []).join(' '), nb = (b.match(/\d+(?:\.\d+)?/g) || []).join(' ');
    if (na !== nb) return false;   // numbers must be exact
    var A = a.replace(/[^a-z0-9\u0370-\u03ff]/g, ''), B = b.replace(/[^a-z0-9\u0370-\u03ff]/g, '');
    if (A === B) return true;
    var tol = A.length <= 4 ? 0 : A.length <= 8 ? 1 : A.length <= 14 ? 2 : 3;   // small typos are fine
    return lev(A, B) <= tol;
  }
  function pickQ(c, used) {
    var list = (BYCARD[c.id] || []).filter(function (x) { return !used[x.key]; });
    if (!list.length) return null;
    list.sort(function (a, b) { return ((S.qseen[a.key] || 0) - (S.qseen[b.key] || 0)) || (Math.random() - 0.5); });
    used[list[0].key] = 1;
    return list[0];
  }

  /* ---------- sound (made on the fly, no files) ---------- */
  var AC = null;
  function tone(f, d, type, vol, at, f2) {
    if (!S.set.sound) return;
    try {
      if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return; AC = new C(); }
      if (AC.state === 'suspended') AC.resume();
      var t = AC.currentTime + (at || 0), o = AC.createOscillator(), g = AC.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.06, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + 0.03);
    } catch (e) { /* no sound */ }
  }
  var SFX = {
    right: function (c) { var b = 520 * Math.pow(1.05, Math.min(c || 0, 14)); tone(b, 0.09, 'triangle', 0.06); tone(b * 1.5, 0.14, 'triangle', 0.05, 0.06); },
    wrong: function () { tone(190, 0.22, 'sawtooth', 0.04, 0, 95); },
    blip: function () { tone(130 + Math.random() * 50, 0.035, 'square', 0.016); },
    guess: function () { tone(330, 0.12, 'sine', 0.04); },
    hit: function () { tone(120, 0.2, 'square', 0.045, 0, 50); tone(880, 0.08, 'triangle', 0.05, 0.03); },
    heal: function () { tone(392, 0.22, 'sine', 0.05, 0, 587); },
    tick: function () { tone(880, 0.05, 'sine', 0.035); },
    combo: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.12, 'triangle', 0.05, i * 0.06); }); },
    win: function () { [392, 523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, 0.24, 'triangle', 0.06, i * 0.09); }); tone(1568, 0.7, 'sine', 0.045, 0.6); }
  };

  /* ---------- effects ---------- */
  function pop(text, el, cls) {
    var r = el && el.getBoundingClientRect ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0 };
    var s = document.createElement('div');
    s.className = 'pop ' + (cls || ''); s.textContent = text;
    s.style.left = (r.left + r.width / 2) + 'px'; s.style.top = Math.max(60, r.top) + 'px';
    fx.appendChild(s); setTimeout(function () { s.remove(); }, 1200);
  }
  var bq = [], bOn = false;
  function banner(t, cls) { if (S.set.calm) return; bq.push([t, cls]); if (!bOn) nextBanner(); }
  function nextBanner() {
    var x = bq.shift(); if (!x) { bOn = false; return; }
    bOn = true;
    var b = document.createElement('div'); b.className = 'banner ' + (x[1] || ''); b.textContent = x[0];
    fx.appendChild(b);
    setTimeout(function () { b.remove(); }, 1250);
    setTimeout(nextBanner, 650);
  }
  function shake(el) { if (!el || !el.classList || S.set.calm) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
  function flash(id, cls) { var e = $(id); if (!e) return; e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); }
  function confetti(c) {
    if (S.set.calm) return;
    var cols = ['#9d8cff', '#5fe1ff', '#ff7ac8', '#ffd36b', '#5fdc9b', c || '#ffffff'];
    for (var i = 0; i < 110; i++) {
      var s = document.createElement('i'); s.className = 'cf';
      s.style.left = Math.random() * 100 + 'vw';
      s.style.setProperty('--x', (Math.random() * 240 - 120) + 'px');
      s.style.setProperty('--r', (Math.random() * 900 - 450) + 'deg');
      s.style.background = pick(cols);
      s.style.animationDelay = (Math.random() * 0.6) + 's';
      s.style.animationDuration = (1.9 + Math.random() * 1.7) + 's';
      fx.appendChild(s);
      setTimeout(function (n) { return function () { n.remove(); }; }(s), 4600);
    }
  }

  /* ---------- the boss: a star crystal in the subject's colour, cracking as its HP drops ---------- */
  function crystal(c, frac, cls) {
    var id = 'cr' + (++uid), dead = frac <= 0;
    var cracks = '';
    if (!dead && frac < 0.8) cracks += '<path d="M60 46 L55 59 L63 70 L57 86"/>';
    if (!dead && frac < 0.55) cracks += '<path d="M90 38 L77 51 L82 62 L74 70"/>';
    if (!dead && frac < 0.3) cracks += '<path d="M31 47 L44 57 L37 71 L46 88"/><path d="M60 104 L64 92 L58 84"/>';
    return '<svg class="crystal ' + (cls || '') + (dead ? ' dead' : '') + '" viewBox="0 0 120 120" aria-hidden="true">' +
      '<defs><radialGradient id="' + id + 'a" cx="50%" cy="46%" r="52%"><stop offset="0" stop-color="' + c + '" stop-opacity=".6"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".38" stop-color="' + c + '"/><stop offset="1" stop-color="#140f2e"/></linearGradient></defs>' +
      '<circle class="aura" cx="60" cy="58" r="56" fill="url(#' + id + 'a)"/>' +
      '<ellipse cx="60" cy="64" rx="55" ry="14" fill="none" stroke="' + c + '" stroke-opacity=".35" stroke-width="1.4" transform="rotate(-16 60 64)"/>' +
      '<g class="gem">' +
        '<polygon points="60,8 93,33 93,81 60,110 27,81 27,33" fill="url(#' + id + 'b)" stroke="#ffffff" stroke-opacity=".55" stroke-width="1"/>' +
        '<polygon points="60,8 93,33 60,46 27,33" fill="#ffffff" fill-opacity=".2"/>' +
        '<polygon points="60,46 93,33 93,81 60,110" fill="#000000" fill-opacity=".2"/>' +
        '<polygon points="60,46 27,33 27,81 60,110" fill="#ffffff" fill-opacity=".05"/>' +
        '<g class="eyes"><path d="M37 56 L55 63 L39 67 Z"/><path d="M83 56 L65 63 L81 67 Z"/></g>' +
        '<g class="shut"><path d="M38 63 L54 64"/><path d="M82 63 L66 64"/></g>' +
        '<g class="cracks">' + cracks + '</g>' +
      '</g>' +
      '<path class="front" d="M5 64 A55 14 0 0 0 115 64" fill="none" stroke="' + c + '" stroke-opacity=".85" stroke-width="1.8" transform="rotate(-16 60 64)"/>' +
      '</svg>';
  }

  /* ---------- home: every lecture as a boss ---------- */
  function status(lid, now) {
    var rec = S.lec[lid];
    if (!rec || !rec.n || !Object.keys(rec.c).length) return { fresh: true, frac: 1, due: 0 };
    var cleared = 0, due = 0, soon = Infinity;
    for (var id in rec.c) {
      var r = rec.c[id];
      if (r.b > 0 && r.d > now) { cleared++; soon = Math.min(soon, r.d); } else if (r.b > 0) due++;
    }
    cleared = Math.min(cleared, rec.n);
    var live = rec.n - cleared;
    return { frac: live / rec.n, live: live, n: rec.n, due: due, beaten: live === 0, soon: soon, last: rec.last || 0, best: rec.best || 0 };
  }
  function tile(s, l, n, st) {
    var c = col(s.id), line, pre = isPre(l);
    if (st.fresh) line = 'New boss';
    else if (st.beaten) line = 'Defeated ✓ · grows back ' + inDays(st.soon);
    else if (st.due) line = 'Grew back: ' + plural(st.due, 'card') + ' to hit';
    else line = 'HP ' + Math.round(st.frac * 100) + '% · ' + plural(st.live, 'card') + ' left';
    return '<button class="tile' + (pre ? ' pre' : '') + (st.beaten ? ' beaten' : '') + (st.due ? ' due' : '') + '" type="button" data-act="boss" data-lid="' + esc(l.id) + '" style="--c:' + c + '">' +
      crystal(c, st.beaten ? 0 : st.frac, 'mini') +
      '<span class="tx"><span class="mono">' + esc(s.name) + (pre ? ' · Prelab ' : ' · Lec ') + n + '</span><b>' + esc(pre ? preName(l.title) : l.title) + '</b>' +
      '<span class="hp"><i style="width:' + Math.round(st.frac * 100) + '%"></i></span>' +
      '<small>' + esc(line) + (st.best ? ' · best ' + st.best : '') + '</small></span></button>';
  }
  function toggles() {
    return '<div class="toggles">' +
      '<button class="tg" type="button" data-act="mode" title="How you fill the blanks on cards you have seen before">Answer by: <b>' + (S.set.mode === 'type' ? 'Typing' : 'Picking') + '</b></button>' +
      '<button class="tg" type="button" data-act="sound" title="M">Sound: <b>' + (S.set.sound ? 'On' : 'Off') + '</b></button>' +
      '<button class="tg" type="button" data-act="clock" title="Show or hide the timers">Clock: <b>' + (S.set.clock ? 'On' : 'Off') + '</b></button>' +
      '<button class="tg" type="button" data-act="calm" title="Calm turns off banners, shakes, confetti and most animation">Motion: <b>' + (S.set.calm ? 'Calm' : 'Full') + '</b></button></div>';
  }
  function showHome() {
    stopRun(); window.scrollTo(0, 0);
    var now = Date.now(), tot = 0, beat = 0, up = [], pres = [], lecN = 0;
    var subs = CAT.map(function (s) {
      var tiles = (s.lectures || []).map(function (l) {
        var f = LECS[l.id], st = status(l.id, now);
        tot++;
        if (st.beaten) beat++;
        if (!st.fresh && !st.beaten) up.push({ s: s, l: l, n: f.n, st: st });
        if (f.pre) { pres.push(tile(s, l, f.n, st)); return ''; }
        lecN++;
        return tile(s, l, f.n, st);
      }).join('');
      return tiles ? '<section class="subj" style="--c:' + col(s.id) + '"><h2><i></i>' + esc(s.name) + '</h2><div class="tiles">' + tiles + '</div></section>' : '';
    }).join('');
    if (subs) subs = '<div class="kindh"><h2>Lectures</h2><span class="mono">' + lecN + ' · by subject</span></div>' + subs;
    if (pres.length) subs += '<div class="kindh pre"><h2>Prelabs</h2><span class="mono">' + pres.length + ' · the practical sessions</span></div>' +
      '<section class="subj prelabs"><div class="tiles">' + pres.join('') + '</div></section>';
    up.sort(function (a, b) { return (b.st.due - a.st.due) || (b.st.last - a.st.last); });
    var runs = S.log.length;
    var M = window.LXMODES;
    app.innerHTML = '<div class="page">' +
      '<header class="top"><div class="brand"><span class="lx">LEVEL X</span><span class="tagchip">PLAY</span></div>' +
        (window.LXBLITZ && !window.LXGATE ? '<div class="modesw"><button type="button" class="on" aria-current="page">Play</button><button type="button" data-act="bz-open" title="Exam preparation: the fastest way through the syllabus">BLITZ</button></div>' : '') + toggles() + '</header>' +
      (M ? M.homeTop({ beat: beat, tot: tot, runs: runs }) : '<section class="hero"><h1>Don’t read the lecture. <span>Beat it.</span></h1>' +
      '<p>Every lecture is a boss. Its cards come with the key words hidden: pull them out of your memory to hit it. New cards you read first, then fill in, and they come back later in the run to check the words stuck. Missed cards come back too, and cleared cards grow back on the boss when it’s time to review.</p>' +
      '<div class="stats"><div><b>' + beat + '</b><span>of ' + tot + ' bosses beaten</span></div><div><b>' + runs + '</b><span>' + (runs === 1 ? 'run' : 'runs') + ' played</span></div></div></section>') +
      labsHome() + (M ? M.homeModes() : '') +
      (up.length ? '<section class="subj up"><h2><i></i>Waiting for you</h2><div class="tiles">' + up.slice(0, 4).map(function (x) { return tile(x.s, x.l, x.n, x.st); }).join('') + '</div></section>' : '') +
      (subs || '<p class="loading">No lectures found in ../dist/www. Build the app first.</p>') +
      '<footer class="foot mono">Home: Enter Quick Start · S something else · 1–3 energy. In a run: 1–5 answer · Tab next blank · Enter continue · Esc leave · M sound</footer></div>';
    KEYS = null;
    if (M) M.afterHome();
  }

  /* ---------- labs: hands-on, one per subject (lab.js runs them; labs/*.js hold them) ---------- */
  function labList() { return window.LXLAB ? window.LXLAB.list() : []; }
  function subName(sid) { for (var i = 0; i < CAT.length; i++) if (CAT[i].id === sid) return CAT[i].name; return sid; }
  function labTile(d) {
    var r = S.labs[d.id], c = col(d.subject);
    return '<button class="ltile" type="button" data-act="lab" data-id="' + esc(d.id) + '" style="--c:' + c + '">' +
      '<span class="licon" aria-hidden="true">' + (d.icon || '') + '</span>' +
      '<span class="tx"><span class="mono">' + esc(subName(d.subject)) + ' · ' + esc(d.kind || 'Lab') + '</span><b>' + esc(d.title) + '</b>' +
      '<small>' + esc(d.blurb || '') + '</small>' +
      '<span class="lmeta"><span class="lst">' + [1, 2, 3].map(function (k) { return '<i class="' + (r && r.stars >= k ? 'on' : '') + '">★</i>'; }).join('') + '</span>' +
      '<span class="mono soft">' + esc(d.minutes || '') + (r && r.best ? ' · best ' + r.best : '') + '</span></span></span></button>';
  }
  function labsHome() {
    var ls = labList(); if (!ls.length) return '';
    return '<section class="subj labs"><h2><i></i>Labs <small class="soft">the stomach, in every subject: trace it, open it up, switch it on</small></h2>' +
      '<div class="ltiles">' + ls.map(labTile).join('') + '</div></section>';
  }
  function labsFor(lid) {
    var ls = window.LXLAB ? window.LXLAB.forLecture(lid) : [];
    return ls.length ? '<div class="blabs">' + ls.map(function (d) { var r = S.labs[d.id]; return '<button class="btn ghost" type="button" data-act="lab" data-id="' + esc(d.id) + '">' + (d.icon ? '<span class="licon sm" aria-hidden="true">' + d.icon + '</span>' : '') + 'Lab: ' + esc(d.title) + (r && r.stars ? ' <span class="lst">' + new Array(r.stars + 1).join('★') + '</span>' : '') + '</button>'; }).join('') + '</div>' : '';
  }
  function showLab(id) {
    if (!window.LXLAB || !window.LXLAB.get(id)) return showHome();
    stopRun();
    app.innerHTML = '<div class="labpage" id="labhost"></div>';
    window.LXLAB.run(id, $('labhost'), function (lid) { if (lid) showBoss(lid); else showHome(); });
  }
  window.LXPLAYAPI = {
    col: col, subName: subName, mmss: mmss, pop: pop, banner: banner, shake: shake, flash: flash, confetti: confetti, sfx: SFX,
    setKeys: function (fn) { KEYS = fn; }, store: function () { return S; }, save: save,
    CAT: CAT, LECS: LECS, isPre: isPre, preName: preName, tagOf: tagOf, BYCARD: BYCARD, getLec: getLec, parsed: function (lid) { return PARSED[lid]; }, chooseBlanks: chooseBlanks, distract: distract,
    status: status, overlay: overlay, toggles: toggles, stop: stopRun, showHome: function () { showHome(); }, showBoss: showBoss, showLab: showLab,
    begin: function (lid, o) { begin(lid, o); }
  };

  /* ---------- a boss's own page ---------- */
  function showBoss(lid) {
    stopRun(); window.scrollTo(0, 0);
    var f = LECS[lid]; if (!f) return showHome();
    app.innerHTML = '<p class="loading">Summoning the boss…</p>';
    getLec(lid, function (lec) {
      if (!lec || !lec.cards.length) { app.innerHTML = '<div class="page"><p class="loading">This lecture could not be loaded.</p><button class="btn" data-act="home">Back</button></div>'; return; }
      var c = col(f.s.id), max = lec.cards.length * CARD_HP, st = status(lid, Date.now());
      var hp = Math.round(st.frac * max);
      var qn = 0; lec.cards.forEach(function (x) { qn += (BYCARD[x.id] || []).length; });
      app.innerHTML = '<div class="page"><header class="top"><button class="btn ghost" type="button" data-act="home">← All bosses</button>' + toggles() + '</header>' +
        '<section class="boss" style="--c:' + c + '">' + crystal(c, hp / max, 'big float') +
        '<div class="mono eyebrow">Boss · ' + esc(f.s.name) + ' · ' + tagOf(f) + '</div><h1>' + esc(f.l.title) + '</h1>' +
        '<div class="hpbig" style="--n:' + lec.cards.length + '"><i style="width:' + (hp / max * 100) + '%"></i></div>' +
        '<p class="mono soft">HP ' + hp + ' / ' + max + ' · ' + plural(lec.cards.length, 'card') + ' · ' + plural(qn, 'boss attack') + (st.best ? ' · best score ' + st.best : '') + '</p>' +
        (hp ? '' : '<p class="note">Defeated. A run now is practice: miss a card and it grows back on the boss.</p>') +
        '<div class="lens">' + LENS.map(function (x, i) {
          return '<button class="len' + (S.set.len === x.id ? ' on' : '') + '" type="button" data-act="len" data-len="' + x.id + '" data-lid="' + esc(lid) + '"><kbd>' + (i + 1) + '</kbd><b>' + x.label + '</b><small>' + x.sub + '</small></button>';
        }).join('') + '</div>' +
        '<button class="btn big fight" type="button" data-act="fight" data-lid="' + esc(lid) + '">' + (hp ? 'Fight' : 'Practice') + ' <kbd>Enter</kbd></button>' +
        labsFor(lid) +
        '<ul class="how"><li><b>Hidden words:</b> each card hides some of its bold words. ' + (S.set.mode === 'type' ? 'Type the missing word (small typos are fine)' : 'Pick the right one of three') + '.</li>' +
        '<li><b>New cards:</b> read the card first (the words that will hide glow), press Enter, then fill them in. A few steps later it comes back to check the words stuck: only then is it cleared.</li>' +
        '<li><b>Boss attacks</b> are Q bank questions about the card you just did. A card is cleared when you get its words (all, or all but one when four or more are hidden) and its attack right.</li>' +
        '<li><b>Missed</b> cards come back a few steps later. Cleared cards grow back after 1, 3, 7, 14 and 30 days.</li>' +
        '<li><b>The orb:</b> once a run, at a random point, a nemesis swallows your cards. It asks about things you already studied (earlier cards, other lectures, old mistakes). Answer them to get your cards back.</li></ul></section>' +
        '<section class="ktree" id="ktree" style="--c:' + c + '"></section></div>';
      if (window.LXMODES && window.LXMODES.tree) window.LXMODES.tree(lid, $('ktree'));
      KEYS = function (e) {
        if (window.LXMODES && window.LXMODES.treeKey && window.LXMODES.treeKey(e)) return true;
        if (e.key === 'Enter') { begin(lid); return true; }
        if (e.key === 'Escape' || e.key === 'Backspace') { showHome(); return true; }
        var d = +e.key; if (d >= 1 && d <= LENS.length) { S.set.len = LENS[d - 1].id; save(); showBoss(lid); return true; }
        return false;
      };
    });
  }

  /* ---------- a run ---------- */
  function plan(lid, n, ids) {
    var lec = PARSED[lid], rec = L(lid), now = Date.now(), want = n || lenOf(S.set.len).n;
    var due = [], fresh = [], rest = [];
    lec.cards.forEach(function (c) {
      if (ids && ids.indexOf(c.id) < 0) return;   // a section picked on the knowledge tree
      var r = rec.c[c.id];
      if (!r || !r.s) fresh.push(c); else if (!r.b || r.d <= now) due.push(c); else rest.push(c);
    });
    var byDue = function (a, b) { return rec.c[a.id].d - rec.c[b.id].d; };
    due.sort(byDue); rest.sort(byDue);
    var cards = due.concat(fresh).slice(0, want), practice = !cards.length;
    if (practice) cards = rest.slice(0, Math.min(want, 6));   // the boss is down: practise the cards that grow back soonest
    var live = {}, hp = 0, isFresh = {};
    lec.cards.forEach(function (c) { var r = rec.c[c.id]; if (!r || !r.b || r.d <= now) { live[c.id] = true; hp += CARD_HP; } });
    fresh.forEach(function (c) { isFresh[c.id] = true; });
    var steps = [], later = [], used = {};
    cards.forEach(function (c, k) {
      var q = pickQ(c, used);
      steps.push({ t: 'card', c: c, visit: 1, hasQ: !!q });
      if (q) steps.push({ t: 'mcq', c: c, q: q.q, key: q.key, visit: 1 });
      later = later.filter(function (x) { if (x.at <= k) { steps.push(x); return false; } return true; });
      var kinds = [], figs = c.figs.filter(function (f) { return f.cap; });
      if (figs.length) kinds.push('pic');
      if (c.tables.length) kinds.push('table');
      if (kinds.length) later.push(pick(kinds) === 'pic' ? { t: 'pic', c: c, fig: pick(figs), at: k + 2 } : { t: 'table', c: c, ti: pick(c.tables), at: k + 2 });
    });
    later.forEach(function (x) { steps.push(x); });
    shuffle(lec.quiz.slice()).slice(0, cards.length >= 6 ? 2 : 1).forEach(function (q) { steps.push({ t: 'final', q: q }); });
    return { lid: lid, lec: lec, rec: rec, steps: steps, live: live, practice: practice, max: lec.cards.length * CARD_HP, hp: hp, hpStart: hp,
      used: used, i: 0, dmg: {}, pend: {}, res: {}, focus: {}, missBy: {}, miss: [], lastQ: {}, isFresh: isFresh, mcqBad: {},
      combo: 0, best: 0, score: 0, right: 0, wrong: 0, fN: 0, fR: 0, dN: 0, dR: 0, cleared: 0, regrew: 0, defeated: false };
  }
  function begin(lid, o) {
    getLec(lid, function (lec) {
      if (!lec) return;
      stopRun();
      var f = LECS[lid];
      R = plan(lid, o && o.n, o && o.ids); R.f = f; R.part = o && o.part; R.one = !!(o && o.n === 1); R.n = o && o.n; R.col = col(f.s.id); R.t0 = Date.now(); R.crack = -1;
      app.innerHTML = hudHtml() + '<main class="stage" id="stage" style="--c:' + R.col + '"></main>';
      stage = $('stage');
      R.tick = setInterval(function () { var e = $('clock'); if (e && R) e.textContent = mmss(Date.now() - R.t0); }, 1000);
      banner(R.practice ? 'PRACTICE' : 'FIGHT!', 'fight');
      runStep();
    });
  }
  function stopRun() { if (R && R.tick) clearInterval(R.tick); R = null; X = null; stage = null; if (window.LXLAB) window.LXLAB.stop(); if (window.LXMODES) window.LXMODES.stop(); }
  function hudHtml() {
    return '<header class="hud" id="hud" style="--c:' + R.col + '">' +
      '<button class="leave" type="button" data-act="leave" title="Leave (Esc)">✕</button>' +
      '<div class="hb"><span class="hcr" id="hcr"></span><div class="hbt"><div class="hn"><b>' + esc(R.f.l.title) + (R.part ? ' · ' + esc(R.part) : '') + '</b><small class="mono" id="hpt"></small></div>' +
      '<div class="hpbar" id="hpbar" style="--n:' + R.lec.cards.length + '"><i class="g" id="hpg"></i><i class="f" id="hpf"></i></div></div></div>' +
      '<div class="hs"><div class="combo" id="combo"><b id="cx">0</b><span>combo <em id="mult">×1</em></span></div>' +
      '<div><b id="score">0</b><span>score</span></div><div class="clk"><b id="clock">0:00</b><span>time</span></div><div><b id="stepn"></b><span>step</span></div></div>' +
      '<div class="prog"><i id="prog"></i></div></header>';
  }
  function dmgSum() { var t = 0; for (var k in R.dmg) t += R.dmg[k]; return t; }
  function hpNow() { return Math.max(0, R.hp - dmgSum()); }
  function mult() { return R.combo >= 15 ? 4 : R.combo >= 10 ? 3 : R.combo >= 5 ? 2 : 1; }
  function hud() {
    if (!R || !$('hud')) return;
    var hp = hpNow(), f = R.max ? hp / R.max : 0;
    $('hpf').style.width = (f * 100) + '%'; $('hpg').style.width = (f * 100) + '%';
    $('hpt').textContent = 'HP ' + Math.round(hp) + ' / ' + R.max;
    $('cx').textContent = R.combo; $('mult').textContent = '×' + mult(); $('score').textContent = R.score;
    $('stepn').textContent = Math.min(R.i + 1, R.steps.length) + '/' + R.steps.length;
    $('prog').style.width = (R.i / Math.max(1, R.steps.length) * 100) + '%';
    $('hud').setAttribute('data-heat', mult());
    var crack = hp <= 0 ? 4 : f < 0.3 ? 3 : f < 0.55 ? 2 : f < 0.8 ? 1 : 0;
    if (crack !== R.crack) { R.crack = crack; $('hcr').innerHTML = crystal(R.col, f, 'mini'); }
  }
  function good(el, base, crit) {
    R.combo++; if (R.combo > R.best) R.best = R.combo;
    var m = mult(), pts = base * m; R.score += pts; R.right++;
    pop('+' + pts, el, crit ? 'crit' : 'plus');
    SFX.right(R.combo); if (crit) SFX.hit();
    if (R.combo === 5 || R.combo === 10 || R.combo === 15) { banner('COMBO ×' + m + '!', 'combo'); SFX.combo(); }
    else if (R.combo > 15 && R.combo % 10 === 0) { banner(R.combo + ' IN A ROW!', 'combo'); SFX.combo(); }
    flash('combo', 'bump'); hud();
  }
  function bad(el) {
    var lost = R.combo; R.combo = 0; R.wrong++;
    SFX.wrong(); shake(el);
    if (lost >= 5) pop('combo lost', el, 'bad');
    hud();
  }
  function damage(cid, amt) {
    if (!R.live[cid] || amt <= 0) return;
    R.dmg[cid] = Math.min(CARD_HP, (R.dmg[cid] || 0) + amt);
    flash('hcr', 'hit'); pop('−' + (Math.round(amt * 10) / 10), $('hpbar'), 'dmg');
    hud();
  }
  function ev(cid, fmt, ok, meta) { if (window.LXMODES && R) window.LXMODES.ev(R.lid, cid, fmt, ok, meta); }   // evidence for the mastery map and nemeses
  function noteMiss(g, c) {
    var m = S.miss[R.lid] || (S.miss[R.lid] = {});
    m[g.k] = (m[g.k] || 0) + 1;
    R.miss.push({ t: g.t, c: c.title, cid: c.id });
    R.missBy[c.id] = (R.missBy[c.id] || 0) + 1;
    (R.focus[c.id] || (R.focus[c.id] = [])).push(g.k);
  }
  function soften(c) {   // a missed picture or table: the card grows back sooner
    var r = R.rec.c[c.id];
    if (r && r.b > 1) { r.b--; r.d = Math.min(r.d, Date.now() + GROW[r.b] * DAY); save(); }
  }
  // A card's result: clean = every blank and its boss attack right.
  // A new card is read, then recalled straight away (visit 1), then recalled again a few steps later (visit 2):
  // only the later recall can clear it, because right after reading the words are still in short-term memory.
  function settle(c, clean, visit) {
    var rec = R.rec, r = rec.c[c.id] || (rec.c[c.id] = { b: 0, d: 0, s: 0 }), res = R.res[c.id] || (R.res[c.id] = { v: 0 });
    res.v++; r.s = (r.s || 0) + 1;
    var had = R.dmg[c.id] || 0;
    if (visit === 1 && R.isFresh[c.id]) {
      if (!clean && had > 0) { R.dmg[c.id] = 0; pop('+' + (Math.round(had * 10) / 10) + ' HP', $('hpbar'), 'heal'); flash('hud', 'healing'); SFX.heal(); }
      r.b = 0; r.d = Date.now();
      comeback(c);
      save(); hud();
      return;
    }
    R.dmg[c.id] = 0;
    if (clean) {
      r.b = visit > 1 ? 1 : Math.min(GROW.length - 1, (r.b || 0) + 1);
      r.d = Date.now() + GROW[r.b] * DAY;
      if (R.live[c.id] && !res.cl) {
        res.cl = 1; R.hp -= CARD_HP; R.cleared++;
        banner('CARD CLEARED', 'clear'); SFX.hit(); flash('hcr', 'hit');
        if (CARD_HP - had > 0.01) pop('−' + (Math.round((CARD_HP - had) * 10) / 10), $('hpbar'), 'dmg');
      }
    } else {
      if (had > 0) { pop('+' + (Math.round(had * 10) / 10) + ' HP', $('hpbar'), 'heal'); flash('hud', 'healing'); SFX.heal(); }
      if (!R.live[c.id]) { R.live[c.id] = true; R.hp += CARD_HP; R.regrew++; banner('THE BOSS REGREW', 'regrow'); SFX.heal(); }
      r.b = 0; r.d = Date.now();
      if (visit === 1) comeback(c);
    }
    save(); hud();
    if (!R.practice && !R.defeated && R.hp <= 0) setTimeout(defeat, 650);
  }
  function comeback(c) {
    var fin = R.steps.length;
    for (var k = R.i + 1; k < R.steps.length; k++) if (R.steps[k].t === 'final') { fin = k; break; }
    var at = Math.max(R.i + 1, Math.min(R.i + 4, fin));
    while (at < fin && R.steps[at].t === 'mcq') at++;   // never between a card and its boss attack
    var q = null;   // a new card asks its boss attack again only if you missed it the first time
    if ((BYCARD[c.id] || []).length && (!R.isFresh[c.id] || R.mcqBad[c.id])) q = pickQ(c, R.used) || R.lastQ[c.id] || null;
    var add = [{ t: 'card', c: c, visit: 2, hasQ: !!q, focus: (R.focus[c.id] || []).slice() }];
    if (q) add.push({ t: 'mcq', c: c, q: q.q, key: q.key, visit: 2 });
    R.steps.splice.apply(R.steps, [at, 0].concat(add));
  }

  function panel(tag, title, inner, cls) {
    return '<article class="panel ' + (cls || '') + '"><div class="eyebrow mono">' + tag + '</div>' + (title ? '<h2>' + title + '</h2>' : '') + inner + '</article>';
  }
  function runStep() {
    X = null; KEYS = runKeys;
    var st = R.steps[R.i];
    hud(); window.scrollTo(0, 0);
    if (st.t === 'card') stepCard(st);
    else if (st.t === 'mcq') stepMCQ(st);
    else if (st.t === 'pic') stepPic(st);
    else if (st.t === 'table') stepTable(st);
    else stepFinal(st);
  }
  function next() {
    if (!R || OVER) return;
    R.i++;
    if (window.LXMODES && window.LXMODES.orbWant(R)) { X = null; window.LXMODES.orb(R, stage, { done: orbBack, leave: askLeave }); return; }   // the orb eats the cards
    if (R.i >= R.steps.length) finishRun(); else runStep();
  }
  function orbBack(bonus) {
    if (!R) return;
    R.score += bonus || 0; X = null; KEYS = runKeys;
    if (bonus) banner('CARDS BACK!', 'fight');
    if (R.i >= R.steps.length) finishRun(); else runStep();
  }
  function runKeys(e) {
    if (e.key === 'Escape') { askLeave(); return true; }
    if (!X) return false;
    if (X.enter && (e.key === 'Enter' || e.key === ' ')) { X.enter(); return true; }
    if (X.done && (e.key === 'Enter' || e.key === ' ')) { next(); return true; }
    var d = +e.key;
    if (!X.done && !X.lock && d >= 1 && d <= 9 && X.digit) { X.digit(d - 1); return true; }
    if (e.key === 'Tab' && X.tab) { X.tab(e.shiftKey ? -1 : 1); return true; }
    return false;
  }

  /* ----- a card with hidden words ----- */
  function stepCard(st) {
    var c = st.c, fresh = !!R.isFresh[c.id], first = st.visit === 1 && fresh;
    var div = document.createElement('div'); div.innerHTML = c.html;
    var gs = chooseBlanks(div, R.lid, st.focus);
    if (!gs.length) R.isFresh[c.id] = false;   // nothing to hide: nothing to check later either
    var tag = first ? 'New card · read it, then fill it in' : st.visit > 1 && fresh ? 'Did it stick? · a few steps later' :
      st.visit > 1 ? 'Comeback · the words you missed' : R.live[c.id] ? 'Hit the boss' : 'Practice';
    tag += c.pg ? ' · ' + esc(c.pg) : '';
    if (first && gs.length) {   // read the whole card first, with the words that will hide glowing
      gs.forEach(function (g) { g.els.forEach(function (el) { el.classList.add('kwglow'); }); });
      stage.innerHTML = panel(tag, esc(c.title), '<div class="cbody" id="cbody">' + div.innerHTML + '</div><div class="dock" id="dock">' +
        '<div class="done learn"><span><b>Read it.</b> The ' + (gs.length === 1 ? 'glowing word hides' : gs.length + ' glowing words hide') + ' next, then you fill ' + (gs.length === 1 ? 'it' : 'them') + ' in.</span>' +
        '<button class="btn" type="button" data-act="hide">Hide ' + (gs.length === 1 ? 'it' : 'them') + ' <kbd>Enter</kbd></button></div></div>', 'cardp first');
      X = { kind: 'learn', done: false };
      X.enter = function () { gs.forEach(function (g) { g.els.forEach(function (el) { el.classList.remove('kwglow'); }); }); hideWords(st, div, gs, tag, true); };
      return;
    }
    hideWords(st, div, gs, tag, false);
  }
  function hideWords(st, div, gs, tag, justRead) {
    var c = st.c, fresh = !!R.isFresh[c.id];
    gs.forEach(function (g, i) {
      g.opts = shuffle([g.t].concat(distract(R.lec, g, c.id, 2)));
      g.els.forEach(function (el) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'blank'; b.setAttribute('data-act', 'blank'); b.setAttribute('data-g', i);
        b.style.setProperty('--w', Math.max(4, Math.min(26, g.t.length + 2)) + 'ch');
        b.textContent = String(i + 1);
        el.parentNode.replaceChild(b, el);
      });
    });
    if (justRead) { $('cbody').innerHTML = div.innerHTML; $('dock').innerHTML = ''; window.scrollTo(0, 0); }
    else stage.innerHTML = panel(tag, esc(c.title), '<div class="cbody" id="cbody">' + div.innerHTML + '</div><div class="dock" id="dock"></div>', 'cardp' + (fresh ? ' first' : ''));
    var blanksHP = fresh ? (st.hasQ ? 3 : 5) : (st.hasQ ? BLANK_HP : CARD_HP);   // a new card hits in two halves: now and a few steps later
    X = { kind: 'card', st: st, c: c, gs: gs, first: justRead, later: st.visit > 1 && fresh, type: S.set.mode === 'type', act: 0, clean: true, miss: 0,
      share: blanksHP / Math.max(1, gs.length), done: false, lock: false };
    X.digit = X.type ? null : pickBlank;
    X.tab = moveAct;
    if (!gs.length) { cardDone(); return; }
    dockCard();
  }
  function blanksOf(i) { return stage.querySelectorAll('.blank[data-g="' + i + '"]'); }
  function dockCard() {
    var d = $('dock'); if (!d || !X || X.kind !== 'card') return;
    var g = X.gs[X.act];
    each(stage.querySelectorAll('.blank'), function (b) { b.classList.toggle('act', +b.getAttribute('data-g') === X.act); });
    if (X.type) {
      d.innerHTML = '<div class="dq"><b>Blank ' + (X.act + 1) + '</b> · type the missing word</div>' +
        '<div class="trow"><input id="ty" type="text" autocomplete="off" spellcheck="false" placeholder="type it, then Enter">' +
        '<button class="btn" type="button" data-act="ty-go">Check</button><button class="btn ghost" type="button" data-act="ty-give">Show me</button></div>';
      var inp = $('ty');
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); typeGo(); }
        else if (e.key === 'Tab') { e.preventDefault(); moveAct(e.shiftKey ? -1 : 1); }
      });
      inp.focus({ preventScroll: true });
    } else {
      d.innerHTML = '<div class="dq"><b>Blank ' + (X.act + 1) + '</b> · ' + (X.first ? 'which word did you just read here?' : 'which word goes here?') + '</div>' +
        '<div class="opts">' + g.opts.map(function (o, i) { return '<button class="opt" type="button" data-act="pick" data-i="' + i + '"><kbd>' + (i + 1) + '</kbd><span>' + esc(o) + '</span></button>'; }).join('') + '</div>';
    }
    var b0 = blanksOf(X.act)[0];
    if (b0) { var rc = b0.getBoundingClientRect(), dr = d.getBoundingClientRect(); if (rc.top < 90 || rc.bottom > dr.top - 10) window.scrollBy({ top: rc.top - Math.max(110, (dr.top - 90) / 2), behavior: 'smooth' }); }
  }
  function moveAct(dir) {
    if (!X || X.kind !== 'card' || X.done) return;
    var n = X.gs.length;
    for (var k = 1; k <= n; k++) { var j = ((X.act + dir * k) % n + n) % n; if (!X.gs[j].done) { X.act = j; dockCard(); return; } }
  }
  function setAct(i) { if (!X || X.kind !== 'card' || X.lock || !X.gs[i] || X.gs[i].done) return; X.act = i; dockCard(); }
  function pickBlank(i) {
    if (!X || X.kind !== 'card' || X.lock) return;
    var g = X.gs[X.act]; if (!g || g.done || i >= g.opts.length) return;
    var btns = $('dock').querySelectorAll('.opt'), ok = g.opts[i] === g.t;
    each(btns, function (b, j) { b.disabled = true; if (g.opts[j] === g.t) b.classList.add('ok'); });
    if (!ok) btns[i].classList.add('no');
    resolveBlank(ok, btns[i], g.opts[i]);
  }
  function typeGo() {
    var inp = $('ty'); if (!inp || X.lock) return;
    if (!clean(inp.value)) { inp.focus(); return; }
    var ok = typedOk(inp.value, X.gs[X.act].t);
    inp.disabled = true; inp.classList.add(ok ? 'ok' : 'no');
    if (!ok) inp.value = inp.value + '  →  ' + X.gs[X.act].t;
    resolveBlank(ok, inp, inp.value);
  }
  function typeGive() { var inp = $('ty'); if (!inp || X.lock) return; inp.disabled = true; inp.value = X.gs[X.act].t; inp.classList.add('no'); resolveBlank(false, inp, ''); }
  function resolveBlank(ok, el, said) {
    var g = X.gs[X.act], c = X.c, me = X;
    g.done = true; g.ok = ok; X.lock = true;
    each(blanksOf(X.act), function (b) {
      b.className = 'blank ' + (ok ? 'ok' : 'no'); b.innerHTML = '<b>' + esc(g.t) + '</b>'; b.disabled = true;
      if (!ok && said) b.title = 'You said: ' + said;
    });
    var anchor = blanksOf(X.act)[0] || el;
    if (X.first) { R.fN++; if (ok) R.fR++; }       // right after reading
    else if (X.later) { R.dN++; if (ok) R.dR++; }  // a few steps later: what stuck
    ev(c.id, 'blank', ok, { first: X.first });
    if (ok) {
      good(anchor, 10); damage(c.id, X.share);
      var m = S.miss[R.lid]; if (m && m[g.k] && !X.first) m[g.k]--;
    } else { X.miss++; noteMiss(g, c); bad(anchor); }
    setTimeout(function () {
      if (X !== me) return;
      X.lock = false;
      if (X.gs.every(function (x) { return x.done; })) cardDone(); else moveAct(1);
    }, ok ? 280 : 950);
  }
  function cardDone() {
    X.done = true;
    var c = X.c, st = X.st, n = X.gs.length, got = X.gs.filter(function (g) { return g.ok; }).length;
    X.clean = X.miss <= (n >= 4 ? 1 : 0);   // a hit: every word, or all but one when four or more were hidden
    R.pend[c.id] = X.clean;
    if (!st.hasQ) settle(c, X.clean, st.visit);
    var score = n > 1 ? (got === n ? 'All ' + n + ' right.' : got + ' of ' + n + ' right.') : (got ? 'Right.' : 'Missed it.');
    var msg = !n ? 'Nothing to hide on this card: read it, then go on.' :
      X.first ? score + ' It comes back in a few steps to check it stuck.' :
      X.clean ? score + (X.miss ? ' That’s a hit. The word you missed comes first next time.' : ' Clean hit!') :
      score + ' ' + (st.visit === 1 ? 'This card comes back in a few steps.' : 'It stays on the boss for next time.');
    if (st.hasQ) msg += ' Now the boss attacks.';
    each(stage.querySelectorAll('.blank'), function (b) { b.classList.remove('act'); });
    $('dock').innerHTML = '<div class="done ' + (X.clean ? 'ok' : 'no') + '"><span>' + esc(msg) + '</span><button class="btn" type="button" data-act="next">Continue <kbd>Enter</kbd></button></div>';
  }

  /* ----- questions: the boss's attacks, picture rounds, the final strike ----- */
  function choice(o) {
    var order = o.opts.map(function (x, i) { return i; });
    if (!o.fixed && !o.opts.some(function (t) { return /\b(all|none|both) of the above\b/i.test(t); })) shuffle(order);
    stage.innerHTML = panel(o.tag, esc(o.title), (o.pre || '') + '<div class="opts big">' + order.map(function (k, i) {
      return '<button class="opt" type="button" data-act="ans" data-i="' + i + '"><kbd>' + (i + 1) + '</kbd><span>' + esc(o.opts[k]) + '</span></button>';
    }).join('') + '</div><div class="fb" id="fb"></div>', o.cls);
    X = { kind: 'choice', done: false, right: order.indexOf(o.ans) };
    X.digit = X.ans = function (i) {
      if (X.done || i >= order.length) return;
      X.done = true;
      var btns = stage.querySelectorAll('.opts .opt'), ok = order[i] === o.ans;
      each(btns, function (b, j) { b.disabled = true; if (order[j] === o.ans) b.classList.add('ok'); });
      if (!ok) btns[i].classList.add('no');
      var extra = o.on(ok, btns[i]) || '';
      $('fb').innerHTML = '<div class="done ' + (ok ? 'ok' : 'no') + '"><span><b>' + (ok ? o.yes : o.no) + '</b> ' + esc(o.why || '') + (extra ? ' <em>' + esc(extra) + '</em>' : '') + '</span>' +
        '<button class="btn" type="button" data-act="next">Continue <kbd>Enter</kbd></button></div>';
    };
  }
  function stepMCQ(st) {
    var q = st.q;
    S.qseen[st.key] = (S.qseen[st.key] || 0) + 1; R.lastQ[st.c.id] = { q: q, key: st.key }; save();
    choice({ tag: 'Boss attack · about “' + esc(st.c.title) + '”', title: q.q, opts: q.o, ans: q.a, why: q.w, fixed: !!q.f, cls: 'mcqp',
      yes: 'Critical hit!', no: 'Blocked.',
      on: function (ok, btn) {
        var fresh1 = st.visit === 1 && R.isFresh[st.c.id];
        R.mcqBad[st.c.id] = !ok;
        ev(st.c.id, 'mcq', ok);
        if (ok) { good(btn, 25, true); damage(st.c.id, R.isFresh[st.c.id] ? 2 : MCQ_HP); } else bad(btn);
        var clean = R.pend[st.c.id] !== false && ok;
        settle(st.c, clean, st.visit);
        return fresh1 ? 'The card comes back in a few steps to check it stuck.' : clean ? '' : st.visit === 1 ? 'This card comes back in a few steps.' : 'It stays on the boss for next time.';
      } });
  }
  function stepPic(st) {
    var caps = [];
    R.lec.cards.forEach(function (c) { c.figs.forEach(function (f) { if (f.cap && caps.indexOf(f.cap) < 0) caps.push(f.cap); }); });
    var others = shuffle(caps.filter(function (x) { return x !== st.fig.cap; })).slice(0, 3);
    if (!others.length) { next(); return; }
    var opts = [st.fig.cap].concat(others);
    choice({ tag: 'Picture round · from “' + esc(st.c.title) + '”', title: 'What is this picture?', opts: opts, ans: 0, why: '', cls: 'picp',
      pre: '<figure class="pic"><img src="' + esc(st.fig.src) + '" alt="A diagram from the lecture"></figure>', yes: 'Spot on!', no: 'Not this time.',
      on: function (ok, btn) { ev(st.c.id, 'pic', ok); if (ok) good(btn, 15); else { bad(btn, false); soften(st.c); } return ''; } });
  }
  function stepFinal(st) {
    var q = st.q;
    choice({ tag: 'Final strike · the lecture’s own quiz', title: q.q, opts: q.o, ans: q.a, why: q.w, cls: 'finalp',
      yes: 'Finisher!', no: 'Missed.', on: function (ok, btn) { if (ok) good(btn, 30, true); else bad(btn, false); return ''; } });
  }

  /* ----- a table with gaps ----- */
  function stepTable(st) {
    var div = document.createElement('div'); div.innerHTML = st.c.html;
    var t = div.querySelectorAll('table')[st.ti];
    if (!t) { next(); return; }
    var cells = shuffle(tableCells(t)), rows = [], chosen = [];
    cells.forEach(function (td) { if (chosen.length < 4 && rows.indexOf(td.parentNode) < 0) { rows.push(td.parentNode); chosen.push(td); } });
    cells.forEach(function (td) { if (chosen.length < Math.min(4, cells.length) && chosen.indexOf(td) < 0) chosen.push(td); });
    if (chosen.length < 2) { next(); return; }
    var ans = chosen.map(function (td) { return clean(td.textContent); });
    chosen.forEach(function (td, i) { td.innerHTML = '<button class="slot" type="button" data-act="slot" data-i="' + i + '">' + (i + 1) + '</button>'; });
    var wrap = t.closest('.table-scroll') || t, order = shuffle(ans.map(function (a, i) { return i; }));
    stage.innerHTML = panel('Table round · from “' + esc(st.c.title) + '”', 'Fill the gaps', '<div class="cbody tbl">' + wrap.outerHTML + '</div>' +
      '<div class="dock" id="dock"><div class="dq" id="tq"></div><div class="chips" id="chips">' + order.map(function (k, j) {
        return '<button class="chip" type="button" data-act="chip" data-i="' + k + '"><kbd>' + (j + 1) + '</kbd>' + esc(ans[k]) + '</button>';
      }).join('') + '</div></div>', 'tablep');
    X = { kind: 'table', st: st, ans: ans, order: order, filled: {}, tried: {}, act: 0, done: false, lock: false };
    X.digit = function (j) { if (j < order.length) placeChip(order[j]); };
    X.tab = function (dir) { moveSlot(dir); };
    actSlot();
  }
  function actSlot() {
    each(stage.querySelectorAll('.slot'), function (s) { s.classList.toggle('act', +s.getAttribute('data-i') === X.act); });
    $('tq').innerHTML = '<b>Gap ' + (X.act + 1) + '</b> · pick its answer below (or click another gap)';
  }
  function moveSlot(dir) {
    var n = X.ans.length;
    for (var k = 1; k <= n; k++) { var j = ((X.act + dir * k) % n + n) % n; if (!X.filled[j]) { X.act = j; actSlot(); return; } }
  }
  function placeChip(k) {
    if (!X || X.kind !== 'table' || X.done || X.lock) return;
    var chip = stage.querySelector('.chip[data-i="' + k + '"]'); if (!chip || chip.disabled) return;
    var s = X.act, slot = stage.querySelector('.slot[data-i="' + s + '"]');
    if (k === s) {
      X.filled[s] = 1; chip.disabled = true; chip.classList.add('used');
      var span = document.createElement('span');
      span.className = 'slotok'; span.textContent = X.ans[s];
      slot.parentNode.replaceChild(span, slot);
      if (!X.tried[s]) good(span, 10);
      else SFX.right(0);
      if (Object.keys(X.filled).length === X.ans.length) {
        X.done = true;
        var miss = Object.keys(X.tried).length;
        ev(X.st.c.id, 'table', !miss);
        $('dock').innerHTML = '<div class="done ' + (miss ? 'no' : 'ok') + '"><span>' + (miss ? plural(miss, 'gap') + ' needed a second try.' : 'Every gap right first time!') + '</span><button class="btn" type="button" data-act="next">Continue <kbd>Enter</kbd></button></div>';
      } else moveSlot(1);
    } else {
      if (!X.tried[s]) { X.tried[s] = 1; bad(slot, false); if (!X.soft) { X.soft = 1; soften(X.st.c); } }
      else { SFX.wrong(); shake(slot); }
      shake(chip);
    }
  }

  /* ---------- the boss falls ---------- */
  function defeat() {
    if (!R || R.defeated) return;
    R.defeated = true; R.rec.won = R.rec.won || Date.now(); R.rec.wins = (R.rec.wins || 0) + 1; save();
    SFX.win(); confetti(R.col);
    var more = R.i < R.steps.length - 1 || !(X && X.done);
    overlay('<div class="obox win" style="--c:' + R.col + '">' + crystal(R.col, 0, 'big shatter') +
      '<div class="mono eyebrow">' + esc(R.f.s.name) + ' · ' + tagOf(R.f) + '</div><h1>BOSS DEFEATED</h1>' +
      '<p><b>' + esc(R.f.l.title) + '</b> is cleared. Its cards grow back on a schedule (1, 3, 7, 14, 30 days), so it returns when it’s time to review.</p>' +
      '<button class="btn big" type="button" data-act="over-close">' + (more ? 'Finish the bonus rounds' : 'See the results') + ' <kbd>Enter</kbd></button></div>', 'won');
  }

  /* ---------- the end of a run, and ZENO's teach-back ---------- */
  function finishRun() {
    var ms = Date.now() - R.t0; clearInterval(R.tick); R.tick = null;
    if (!R.practice && !R.defeated && R.hp <= 0) defeat();   // the last card felled it: celebrate before the results
    var rec = R.rec; rec.runs = (rec.runs || 0) + 1; rec.last = Date.now();
    R.newBest = R.score > (rec.best || 0); if (R.newBest) rec.best = R.score;
    S.log.push({ t: Date.now(), lid: R.lid, sc: R.score, r: R.right, w: R.wrong, ms: ms, cl: R.cleared });
    S.log = S.log.slice(-80); save();
    if (window.LXMODES) window.LXMODES.done({ k: R.one ? 'one' : 'boss', id: R.lid, ok: R.right, bad: R.wrong, ms: ms, fin: true });
    var cs = [];
    R.steps.forEach(function (s) { if (s.t === 'card' && cs.indexOf(s.c) < 0) cs.push(s.c); });
    cs.sort(function (a, b) { return (R.missBy[b.id] || 0) - (R.missBy[a.id] || 0); });
    R.teach = cs.length ? (R.missBy[cs[0].id] ? cs[0] : pick(cs)) : null;
    var acc = R.right + R.wrong ? Math.round(R.right / (R.right + R.wrong) * 100) + '%' : '—';
    var seen = {}, missed = R.miss.filter(function (m) { var k = norm(m.t); if (seen[k]) return false; seen[k] = 1; return true; }).slice(0, 14);
    var hpE = hpNow(), title = R.defeated ? 'Boss defeated' : R.practice ? 'Practice done' : 'Run complete';
    app.innerHTML = '<div class="page end" style="--c:' + R.col + '">' +
      '<header class="top"><button class="btn ghost" type="button" data-act="home">← All bosses</button>' + toggles() + '</header>' +
      '<section class="boss small">' + crystal(R.col, hpE / R.max, hpE ? 'big' : 'big dead') +
      '<div class="mono eyebrow">' + esc(R.f.s.name) + ' · ' + tagOf(R.f) + '</div><h1>' + title + '</h1><p class="soft">' + esc(R.f.l.title) + '</p>' +
      '<div class="hpbig" style="--n:' + R.lec.cards.length + '"><i id="endhp" style="width:' + (R.hpStart / R.max * 100) + '%"></i></div>' +
      '<p class="mono soft">HP ' + R.hpStart + ' → ' + Math.round(hpE) + ' / ' + R.max + (R.regrew ? ' · ' + plural(R.regrew, 'card') + ' grew back' : '') + '</p></section>' +
      '<section class="endstats"><div><b id="endscore">' + R.score + '</b><span>score' + (R.newBest ? ' · new best!' : '') + '</span></div>' +
      '<div><b>' + R.best + '</b><span>best combo</span></div><div><b>' + acc + '</b><span>accuracy</span></div>' +
      '<div><b>' + mmss(ms) + '</b><span>time</span></div><div><b>+' + R.cleared + '</b><span>cards cleared</span></div>' +
      (R.fN ? '<div><b>' + R.fR + '/' + R.fN + '</b><span>new words, right after reading</span></div>' : '') +
      (R.dN ? '<div><b>' + R.dR + '/' + R.dN + '</b><span>new words, a few steps later</span></div>' : '') + '</section>' +
      (missed.length ? '<section class="missed"><h3>Words to look at again</h3><div class="mchips">' + missed.map(function (m) { return '<span class="mchip"><b>' + esc(m.t) + '</b><small>' + esc(m.c) + '</small></span>'; }).join('') + '</div></section>' : '') +
      (R.teach ? teachHtml(R.teach) : '') +
      (window.LXMODES ? '<div class="xwrap">' + window.LXMODES.endExtras(R.one ? 'one' : 'boss', R.lid) + '</div>' : '') +
      '<div class="endbtns"><button class="btn big" type="button" data-act="again">Another run <kbd>Enter</kbd></button><button class="btn ghost" type="button" data-act="home">All bosses</button></div></div>';
    setTimeout(function () { var e = $('endhp'); if (e) e.style.width = (hpE / R.max * 100) + '%'; }, 120);
    X = null;
    KEYS = function (e) {
      if (e.key === 'Enter') { begin(R.lid); return true; }
      if (e.key === 'Escape') { showHome(); return true; }
      return false;
    };
    var tb = $('tb');
    if (tb) tb.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); teachGo(); } });
  }
  function teachHtml(c) {
    return '<section class="teach" id="teach"><div class="zeno"><span class="orb"></span><b>ZENO</b><small class="mono">teach-back</small></div>' +
      '<p class="bubble">Teach me <b>“' + esc(c.title) + '”</b> in your own words. A few lines is enough: I’ll check which of its key words you used.</p>' +
      '<textarea id="tb" rows="5" placeholder="Explain it like you’re teaching a friend… (Ctrl+Enter to check)"></textarea>' +
      '<div class="row"><button class="btn" type="button" data-act="teach-go">Check it</button><button class="btn ghost" type="button" data-act="teach-skip">Skip</button></div>' +
      '<div id="tbo"></div></section>';
  }
  function stem(w) { return w.length < 4 ? w : w.replace(/ies$/, 'y').replace(/(es|s)$/, ''); }   // pigs = pig, cysts = cyst
  function wm(w, p) {
    if (w === p) return true;
    if (/\d/.test(p)) return false;
    if (stem(w) === stem(p)) return true;
    if (p.length >= 6 && w.length >= 5 && (w.indexOf(p.slice(0, -2)) === 0 || (p.indexOf(w.slice(0, -1)) === 0 && w.length >= p.length - 3))) return true;
    var tol = p.length >= 9 ? 2 : p.length >= 5 ? 1 : 0;
    return tol > 0 && Math.abs(w.length - p.length) <= tol && lev(w, p) <= tol;
  }
  function covered(tw, term) {
    var parts = tokens(term).filter(function (w) { return /\d/.test(w) || (w.length >= 3 && !SMALL[w]); });
    if (!parts.length) parts = tokens(term);
    var need = parts.length <= 2 ? parts.length : Math.ceil(parts.length * 0.75), got = 0;
    parts.forEach(function (p) { if (tw.some(function (w) { return wm(w, p); })) got++; });
    return got >= need;
  }
  function teachGo() {
    var tb = $('tb'); if (!tb || !R || !R.teach) return;
    if (clean(tb.value).length < 12) { $('tbo').innerHTML = '<p class="bubble">Give me a bit more: two or three sentences.</p>'; tb.focus(); return; }
    var c = R.teach, div = document.createElement('div'); div.innerHTML = c.html;
    var keys = [], seen = {};
    cands(div).forEach(function (x) { var sk = tokens(x.t).map(stem).join(' '); if (!seen[sk]) { seen[sk] = 1; keys.push(x); } });
    keys = keys.slice(0, 10);
    var tw = tokens(tb.value), got = [], miss = [], missK = {};
    keys.forEach(function (x) { if (covered(tw, x.t)) got.push(x.t); else { miss.push(x.t); missK[x.k] = 1; } });
    var pct = keys.length ? Math.round(got.length / keys.length * 100) : 100;
    var verdict = pct >= 80 ? 'That’s a solid explanation.' : pct >= 50 ? 'Good start: a few key things are missing.' : 'Let’s go over this one again together.';
    var bonus = got.length * 5;
    if (!R.taught) {
      R.taught = 1; R.score += bonus;
      if (R.score > (R.rec.best || 0)) { R.rec.best = R.score; save(); }
      var es = $('endscore'); if (es) es.textContent = R.score;
    }
    cands(div).forEach(function (x) { if (missK[x.k]) x.el.className = 'missw'; });
    $('tbo').innerHTML = '<p class="bubble"><b>' + got.length + ' of ' + keys.length + ' key words (' + pct + '%).</b> ' + verdict + (bonus ? ' +' + bonus + ' score.' : '') + '</p>' +
      '<div class="mchips">' + got.map(function (t) { return '<span class="kw ok">✓ ' + esc(t) + '</span>'; }).join('') + miss.map(function (t) { return '<span class="kw no">✗ ' + esc(t) + '</span>'; }).join('') + '</div>' +
      (miss.length ? '<details class="tcard" open><summary>The card, with what you left out marked</summary><div class="cbody">' + div.innerHTML + '</div></details>' : '') +
      '<p class="mono soft">ZENO checks the card’s key words here, offline. It doesn’t judge whether your sentences are right.</p>';
    if (pct >= 80) SFX.combo(); else SFX.guess();
  }

  /* ---------- overlays ---------- */
  function overlay(html, cls, onKey) {
    var o = document.createElement('div');
    o.className = 'over ' + (cls || ''); o.innerHTML = html;
    document.body.appendChild(o);
    var close = function () { if (o.parentNode) o.parentNode.removeChild(o); if (OVER === handler) OVER = null; };
    var handler = function (e) {
      if (onKey) return onKey(e, close);
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { close(); return true; }
      return false;
    };
    o._close = close; OVER = handler;
    return o;
  }
  function askLeave() {
    overlay('<div class="obox"><h2>Leave this run?</h2><p>Cards you finished are saved. The rest wait on the boss. Stopping is always fine.</p>' + (window.LXMODES ? window.LXMODES.reasonRow(R && R.one ? 'one' : 'boss', R ? R.lid : '', true) : '') +
      '<div class="row"><button class="btn" type="button" data-act="leave-yes">Leave <kbd>Enter</kbd></button><button class="btn ghost" type="button" data-act="over-close">Stay <kbd>Esc</kbd></button></div></div>', 'ask',
      function (e, close) {
        if (e.key === 'Escape') { close(); return true; }
        if (e.key === 'Enter') { close(); leaveRun(); return true; }
        return false;
      });
  }
  function leaveRun() {
    var lid = R && R.lid;
    if (R && window.LXMODES) window.LXMODES.done({ k: R.one ? 'one' : 'boss', id: R.lid, ok: R.right, bad: R.wrong, ms: Date.now() - R.t0, fin: false });
    stopRun(); if (lid) showBoss(lid); else showHome(); }
  function lightbox(src) { overlay('<img class="lb" src="' + esc(src) + '" alt="">', 'lbox'); }

  /* ---------- input ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    var ov = t.closest('.over');
    if (ov && (t === ov || t.classList.contains('lb'))) { ov._close(); return; }
    var a = t.closest('[data-act]');
    if (!a) {
      var img = t.closest('.cbody img, .pic img');
      if (img) lightbox(img.src);
      return;
    }
    var act = a.getAttribute('data-act'), i = +a.getAttribute('data-i'), lid = a.getAttribute('data-lid');
    if (act === 'home') showHome();
    else if (act === 'boss') showBoss(lid);
    else if (act === 'lab') showLab(a.getAttribute('data-id'));
    else if (act === 'len') { S.set.len = a.getAttribute('data-len'); save(); showBoss(lid); }
    else if (act === 'fight') begin(lid);
    else if (act === 'mode') { S.set.mode = S.set.mode === 'type' ? 'pick' : 'type'; save(); refreshToggles(); }
    else if (act === 'sound') toggleSound();
    else if (act === 'leave') askLeave();
    else if (act === 'leave-yes') { if (ov) ov._close(); leaveRun(); }
    else if (act === 'over-close') { if (ov) ov._close(); }
    else if (act === 'next') next();
    else if (act === 'hide') { if (X && X.enter) X.enter(); }
    else if (act === 'blank') setAct(+a.getAttribute('data-g'));
    else if (act === 'pick') pickBlank(i);
    else if (act === 'ty-go') typeGo();
    else if (act === 'ty-give') typeGive();
    else if (act === 'ans') { if (X && X.ans) X.ans(i); }
    else if (act === 'slot') { if (X && X.kind === 'table' && !X.filled[i] && !X.done) { X.act = i; actSlot(); } }
    else if (act === 'chip') placeChip(i);
    else if (act === 'again') { if (R) begin(R.lid); }
    else if (act === 'teach-go') teachGo();
    else if (act === 'teach-skip') { var tch = $('teach'); if (tch) tch.remove(); }
    else if (act === 'clock') { S.set.clock = !S.set.clock; save(); applySet(); refreshToggles(); }
    else if (act === 'calm') { S.set.calm = !S.set.calm; save(); applySet(); refreshToggles(); }
    else if (act.indexOf('bz-') === 0) { if (window.LXBLITZ) window.LXBLITZ.act(act, a); }   // BLITZ mode (blitz.js)
    else if (window.LXMODES) { if (window.LXMODES.act(act, a) === 'leave') leaveRun(); }
  });
  document.addEventListener('keydown', function (e) {
    var tag = e.target && e.target.tagName;
    if (OVER) { if (OVER(e)) e.preventDefault(); return; }
    if (tag === 'INPUT' || tag === 'TEXTAREA') { if (e.key === 'Escape') e.target.blur(); return; }
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'm' || e.key === 'M') { toggleSound(); return; }
    if (KEYS && KEYS(e)) e.preventDefault();
  });
  function applySet() { document.body.classList.toggle('noclock', !S.set.clock); document.body.classList.toggle('calm', !!S.set.calm); }
  applySet();
  function toggleSound() { S.set.sound = !S.set.sound; save(); refreshToggles(); if (S.set.sound) tone(660, 0.08, 'triangle', 0.05); }
  function refreshToggles() { each(document.querySelectorAll('.toggles'), function (t) { t.outerHTML = toggles(); }); }

  // for testing from the console only: read the run, and press what a player would
  window.LXPLAY = { run: function () { return R; }, step: function () { return X; }, next: next, pick: pickBlank, act: setAct, chip: placeChip, teach: teachGo, save: function () { return S; } };

  if (!CAT.length) { app.innerHTML = '<div class="page"><p class="loading">Couldn’t find the built app at ../dist/www. Build Level X first, then reload this page.</p></div>'; return; }
  showHome();
})();
