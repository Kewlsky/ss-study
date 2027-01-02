/* Level X Play · Labs: hands-on labs for every subject (the "Rebirth" pilot: the stomach in each subject).
   One engine, reusable stage types; each lab is a content file in labs/ that calls LXLAB.add({...}).
   Stage types:
     explore  tap the parts of the figure to learn them (min: how many before going on)
     tap      "tap the X": one prompt at a time; a second miss makes the answer glow
     trace    tap a chain of parts in order (blood from the aorta to the fundus...)
     choice   multiple-choice questions beside the figure (qs: [...]), parts can glow
     sort     one item at a time into two or three groups (an item can light its part)
     order    put steps in order (tap the next one)
     sim      the lab's own simulation; ctx.predict() asks before it shows
   Facts come only from the lecture files; a part's `card` names the card it comes from.
   Uses play.js's helpers through window.LXPLAYAPI (sounds, pops, saving, keys). ES5. */
(function () {
  'use strict';
  var LABS = [], BY = {};
  function api() { return window.LXPLAYAPI; }
  function $(id) { return document.getElementById(id); }
  function each(l, f) { Array.prototype.forEach.call(l, f); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var KIND = { explore: 'Explore', tap: 'Find it', trace: 'Trace it', choice: 'Think', sort: 'Sort it', order: 'Order it', sim: 'Experiment' };

  var L = null;   // the running lab

  function figSvg(def) { return typeof def.svg === 'function' ? def.svg() : def.svg; }
  function add(def) { LABS.push(def); BY[def.id] = def; }
  function list() { return LABS.slice(); }
  function get(id) { return BY[id]; }
  function forLecture(lid) { return LABS.filter(function (d) { return d.lid === lid; }); }

  function run(id, host, onExit) {
    var def = BY[id]; if (!def) return;
    var A = api();
    L = { def: def, i: 0, score: 0, right: 0, wrong: 0, combo: 0, best: 0, t0: Date.now(), miss: [], onExit: onExit, host: host, lock: false, timers: [] };
    host.innerHTML = '<header class="hud labhud" style="--c:' + A.col(def.subject) + '">' +
      '<button class="leave" type="button" data-lab="exit" title="Leave (Esc)">✕</button>' +
      '<div class="lti"><span class="mono">' + esc(A.subName(def.subject)) + ' · lab</span><b>' + esc(def.title) + '</b></div>' +
      '<div class="ldots" id="ldots">' + def.stages.map(function (s, k) { return '<i data-k="' + k + '" title="' + esc(s.title || KIND[s.type]) + '"></i>'; }).join('') + '</div>' +
      '<div class="hs"><div class="combo" id="lcombo"><b id="lcx">0</b><span>combo</span></div><div><b id="lscore">0</b><span>score</span></div><div class="clk"><b id="lclock">0:00</b><span>time</span></div></div></header>' +
      '<main class="labstage" style="--c:' + A.col(def.subject) + '"><section class="labfig" id="labfig">' + figSvg(def) + '</section>' +
      '<aside class="labside" id="labside"></aside></main>';
    L.fig = $('labfig'); L.side = $('labside');
    L.tick = setInterval(function () { var e = $('lclock'); if (e && L) e.textContent = A.mmss(Date.now() - L.t0); else clearInterval(this); }, 1000);
    L.fig.addEventListener('click', function (e) {
      var p = e.target.closest('[data-part]');
      if (!p || !L || L.lock || !L.onPart) return;
      if (p.closest('.lp-off') || p.classList.contains('lp-mute')) return;
      L.onPart(p.getAttribute('data-part'), p, e);
    });
    host.addEventListener('click', onClick);
    A.setKeys(keys);
    window.scrollTo(0, 0);
    stage();
  }
  function onClick(e) {
    if (!L) return;
    var a = e.target.closest('[data-lab]'); if (!a) return;
    var act = a.getAttribute('data-lab'), i = +a.getAttribute('data-i');
    if (act === 'exit') exit();
    else if (act === 'next') { if (L.next) L.next(); }
    else if (act === 'opt') { if (L.opt) L.opt(i); }
    else if (act === 'again') { var id = L.def.id, h = L.host, ox = L.onExit; stop(); run(id, h, ox); }
    else if (act === 'toggle') { if (L.toggle) L.toggle(a.getAttribute('data-k'), a); }
    else if (act === 'card') { var lid = L.def.lid, ox2 = L.onExit; stop(); if (ox2) ox2(lid); }
  }
  function keys(e) {
    if (!L) return false;
    if (e.key === 'Escape') { exit(); return true; }
    if ((e.key === 'Enter' || e.key === ' ') && L.next) { L.next(); return true; }
    var d = +e.key;
    if (d >= 1 && d <= 9 && L.opt && !L.lock) { L.opt(d - 1); return true; }
    return false;
  }
  function stop() {
    if (!L) return;
    clearInterval(L.tick);
    L.timers.forEach(function (t) { clearTimeout(t); clearInterval(t); });
    if (L.cleanup) L.cleanup();
    L.host.removeEventListener('click', onClick);
    L = null;
  }
  function exit() {
    if (L && !L.fin && window.LXMODES) window.LXMODES.done({ k: 'lab', id: L.def.id, ok: L.right, bad: L.wrong, ms: Date.now() - L.t0, fin: false });
    var ox = L && L.onExit; stop(); if (ox) ox();
  }
  function later(fn, ms) { var t = setTimeout(fn, ms); if (L) L.timers.push(t); return t; }

  /* ---------- figure helpers ---------- */
  function partEls(id) { return L.fig.querySelectorAll('[data-part="' + id + '"]'); }
  function mark(id, cls, on) { each(partEls(id), function (e) { e.classList.toggle(cls, on !== false); }); }
  function flashPart(id, cls) { each(partEls(id), function (e) { e.classList.remove(cls); void e.getBoundingClientRect(); e.classList.add(cls); }); later(function () { if (L) mark(id, cls, false); }, 900); }
  function clearMarks() { ['lp-hi', 'lp-ok', 'lp-no', 'lp-path', 'lp-hint', 'lp-glow', 'lp-seen', 'lp-sel'].forEach(function (c) { each(L.fig.querySelectorAll('.' + c), function (e) { e.classList.remove(c); }); }); }
  function layers(show) {
    each(L.fig.querySelectorAll('[data-layer]'), function (g) {
      var on = !show || show.indexOf(g.getAttribute('data-layer')) >= 0;
      g.classList.toggle('lp-off', !on);
    });
  }
  function part(id) { return (L.def.parts || {})[id] || { name: id }; }
  function name(id) { return part(id).name; }
  function lc(n) { return /^[A-Z][a-z]/.test(n) ? n.charAt(0).toLowerCase() + n.slice(1) : n; }   // 'the splenic artery', but 'the G cell'

  /* ---------- the side panel ---------- */
  function head(st) {
    var n = L.def.stages.length;
    each($('ldots').children, function (d, k) { d.className = k < L.i ? 'is-done' : k === L.i ? 'is-on' : ''; });
    return '<div class="lhead"><span class="mono">Stage ' + (L.i + 1) + ' of ' + n + ' · ' + (KIND[st.type] || '') + '</span><h2>' + esc(st.title || KIND[st.type]) + '</h2>' + (st.text ? '<p>' + st.text + '</p>' : '') + '</div>';
  }
  function side(st, inner) { L.side.innerHTML = head(st) + inner; L.side.scrollTop = 0; }
  function nextBtn(label, fn) {
    var box = $('lnext'); if (!box) return;
    box.innerHTML = '<button class="btn" type="button" data-lab="next">' + esc(label) + ' <kbd>Enter</kbd></button>';
    L.next = function () { L.next = null; box.innerHTML = ''; fn(); };
  }
  function fb(html, ok) { var f = $('lfb'); if (f) { f.className = 'lfb ' + (ok === true ? 'ok' : ok === false ? 'no' : ''); f.innerHTML = html; } }
  function info(id) {
    var p = part(id), box = $('linfo'); if (!box) return;
    box.innerHTML = '<h3>' + esc(p.name) + '</h3>' + (p.info ? '<p>' + p.info + '</p>' : '') + (p.from ? '<span class="mono soft">' + esc(p.from) + '</span>' : '');
  }
  // scoring, shared by every stage
  function hit(el, base) {
    var A = api(); L.combo++; L.best = Math.max(L.best, L.combo); L.right++;
    var m = L.combo >= 15 ? 4 : L.combo >= 10 ? 3 : L.combo >= 5 ? 2 : 1, pts = (base || 10) * m;
    L.score += pts; A.pop('+' + pts, el, 'plus'); A.sfx.right(L.combo);
    if (L.combo === 5 || L.combo === 10 || L.combo === 15) { A.banner('COMBO ×' + m + '!', 'combo'); A.sfx.combo(); }
    hudUp();
  }
  function miss(el, what) {
    var A = api(), lost = L.combo; L.combo = 0; L.wrong++;
    if (what) L.miss.push(what);
    A.sfx.wrong(); A.shake(el); if (lost >= 5) A.pop('combo lost', el, 'bad');
    hudUp();
  }
  function hudUp() { if ($('lcx')) { $('lcx').textContent = L.combo; $('lscore').textContent = L.score; api().flash('lcombo', 'bump'); } }

  /* ---------- the stages ---------- */
  function stage() {
    var st = L.def.stages[L.i];
    L.onPart = null; L.opt = null; L.next = null; L.toggle = null; L.lock = false;
    if (L.cleanup) { L.cleanup(); L.cleanup = null; }
    if (L.swapped) { L.fig.innerHTML = figSvg(L.def); L.swapped = false; }
    if (st.fig) { L.fig.innerHTML = typeof st.fig === 'function' ? st.fig() : st.fig; L.swapped = true; }
    L.fig.classList.toggle('nolabels', !(st.labels != null ? st.labels : !(st.type === 'tap' || st.type === 'trace')));
    clearMarks(); layers(st.show);
    var only = st.only || (st.type === 'explore' ? st.parts : null);
    each(L.fig.querySelectorAll('[data-part]'), function (e) { e.classList.toggle('lp-mute', !!only && only.indexOf(e.getAttribute('data-part')) < 0); });
    ({ explore: sExplore, tap: sTap, trace: sTrace, choice: sChoice, sort: sSort, order: sOrder, sim: sSim })[st.type](st);
  }
  function done() { L.i++; if (L.i >= L.def.stages.length) finish(); else stage(); }

  function sExplore(st) {
    var seen = {}, min = st.min == null ? 3 : st.min;
    side(st, '<div class="linfo" id="linfo"><p class="soft">' + (st.hint || 'Tap any part of the picture.') + '</p></div><div class="lfb" id="lfb"></div><div class="lnext" id="lnext"></div>');
    (st.parts || []).forEach(function (id) { mark(id, 'lp-glow'); });
    if (!min) nextBtn('Next stage', done);
    L.onPart = function (id) {
      if (st.parts && st.parts.indexOf(id) < 0) return;
      clearMarks(); (st.parts || []).forEach(function (p) { if (!seen[p] && p !== id) mark(p, 'lp-glow'); });
      seen[id] = 1; mark(id, 'lp-hi'); info(id); api().sfx.tick();
      var n = Object.keys(seen).length;
      if (n >= min && !$('lnext').innerHTML) nextBtn('Next stage', done);
      fb(n < min ? 'Tap ' + (min - n) + ' more' + (min - n === 1 ? '' : '') + '.' : 'Tap more, or go on when you’re ready.');
    };
  }

  function sTap(st) {
    var ps = st.order === false ? st.prompts.slice() : shuffle(st.prompts.slice());
    if (st.n) {   // a different part for each prompt first, repeats only if there aren't enough
      var seenP = {}, first = [], rest = [];
      ps.forEach(function (p) { if (seenP[p.part]) rest.push(p); else { seenP[p.part] = 1; first.push(p); } });
      ps = first.concat(rest).slice(0, st.n);
      if (st.order !== false) shuffle(ps);
    }
    var k = 0, tries = 0;
    side(st, '<div class="lq" id="lq"></div><div class="lfb" id="lfb"></div><div class="linfo" id="linfo"></div><div class="lnext" id="lnext"></div>');
    function ask() {
      clearMarks(); tries = 0; L.lock = false; fb(''); $('linfo').innerHTML = '';
      $('lq').innerHTML = '<span class="mono">' + (k + 1) + ' / ' + ps.length + '</span><p>' + ps[k].q + '</p>';
    }
    L.onPart = function (id, el) {
      var p = ps[k]; if (!p || L.lock) return;
      if (id === p.part || (p.alt && p.alt.indexOf(id) >= 0)) {
        L.lock = true; mark(id, 'lp-ok');
        if (!tries) hit(el, 10); else api().sfx.right(0);
        fb('<b>' + esc(name(id)) + '.</b> ' + (p.why || part(id).info || ''), true);
        nextBtn(k < ps.length - 1 ? 'Next' : 'Next stage', function () { k++; if (k < ps.length) ask(); else done(); });
      } else {
        tries++;
        if (tries === 1) miss(el, { q: p.q, a: name(p.part) }); else { api().sfx.wrong(); api().shake(el); }
        flashPart(id, 'lp-no');
        fb('That’s the <b>' + esc(lc(name(id))) + '</b>.' + (tries >= 2 ? ' The answer is glowing now.' : ' Try again.'), false);
        if (tries >= 2) mark(p.part, 'lp-hint');
      }
    };
    ask();
  }

  function sTrace(st) {
    var paths = st.paths || [{ q: st.q, path: st.path, why: st.why }], pi = 0, k = 0, tries = 0;
    side(st, '<div class="lq" id="lq"></div><div class="ltrail" id="ltrail"></div><div class="lfb" id="lfb"></div><div class="lnext" id="lnext"></div>');
    function trail() {
      var P = paths[pi].path;
      $('ltrail').innerHTML = P.map(function (id, j) { return '<span class="' + (j < k ? 'ok' : j === k ? 'now' : '') + '">' + (j < k ? esc(name(id)) : j === k ? '?' : '…') + '</span>'; }).join('<i>→</i>');
    }
    function ask() {
      clearMarks(); k = 0; tries = 0; L.lock = false; fb('');
      $('lq').innerHTML = (paths.length > 1 ? '<span class="mono">' + (pi + 1) + ' / ' + paths.length + '</span>' : '') + '<p>' + paths[pi].q + '</p>';
      trail();
    }
    L.onPart = function (id, el) {
      var P = paths[pi].path; if (L.lock) return;
      if (id === P[k]) {
        mark(id, 'lp-path'); mark(id, 'lp-hint', false); k++; tries = 0; trail(); api().sfx.right(k);
        if (k === P.length) {
          L.lock = true; hit(el, 15);
          fb(paths[pi].why || 'That’s the whole path.', true);
          nextBtn(pi < paths.length - 1 ? 'Next path' : 'Next stage', function () { pi++; if (pi < paths.length) ask(); else done(); });
        }
      } else if (P.indexOf(id) >= 0 && P.indexOf(id) < k) {
        fb('Already on the path. What comes after it?');
      } else {
        tries++;
        if (tries === 1) miss(el, { q: paths[pi].q, a: P.map(name).join(' → ') }); else { api().sfx.wrong(); api().shake(el); }
        flashPart(id, 'lp-no');
        fb('Not next: that’s the <b>' + esc(lc(name(id))) + '</b>.' + (tries >= 2 ? ' The next one is glowing.' : ''), false);
        if (tries >= 2) mark(P[k], 'lp-hint');
      }
    };
    ask();
  }

  function sChoice(st) {
    var qs = st.qs || [st], k = 0;
    side(st, '<div class="lq" id="lq"></div><div class="lopts" id="lopts"></div><div class="lfb" id="lfb"></div><div class="lnext" id="lnext"></div>');
    function ask() {
      var q = qs[k], order = q.opts.map(function (o, i) { return i; });
      if (!q.fixed) shuffle(order);
      clearMarks(); (q.glow || []).forEach(function (id) { mark(id, 'lp-hi'); }); if (q.show) layers(q.show);
      fb(''); L.lock = false;
      $('lq').innerHTML = (qs.length > 1 ? '<span class="mono">' + (k + 1) + ' / ' + qs.length + '</span>' : '') + '<p>' + q.q + '</p>';
      $('lopts').innerHTML = order.map(function (o, i) { return '<button class="opt" type="button" data-lab="opt" data-i="' + i + '"><kbd>' + (i + 1) + '</kbd><span>' + esc(q.opts[o]) + '</span></button>'; }).join('');
      L.opt = function (i) {
        if (L.lock || i >= order.length) return; L.lock = true; L.opt = null;
        var btns = $('lopts').querySelectorAll('.opt'), ok = order[i] === q.a;
        each(btns, function (b, j) { b.disabled = true; if (order[j] === q.a) b.classList.add('ok'); });
        if (ok) hit(btns[i], 15); else { btns[i].classList.add('no'); miss(btns[i], { q: q.q, a: q.opts[q.a] }); }
        fb('<b>' + (ok ? 'Right.' : 'Not quite.') + '</b> ' + (q.why || ''), ok);
        nextBtn(k < qs.length - 1 ? 'Next' : 'Next stage', function () { k++; if (k < qs.length) ask(); else done(); });
      };
    }
    ask();
  }

  function sSort(st) {
    var items = shuffle(st.items.map(function (it) { return { t: it[0], b: it[1], part: it[2] }; })), k = 0;
    side(st, '<div class="lbins" id="lbins">' + st.bins.map(function (b, j) { return '<div class="lbin" data-b="' + j + '"><b>' + esc(b) + '</b><div class="lbi"></div></div>'; }).join('') + '</div>' +
      '<div class="lq" id="lq"></div><div class="lopts row" id="lopts"></div><div class="lfb" id="lfb"></div><div class="lnext" id="lnext"></div>');
    function ask() {
      var it = items[k]; L.lock = false; fb('');
      clearMarks(); if (it.part) mark(it.part, 'lp-hi');
      $('lq').innerHTML = '<span class="mono">' + (k + 1) + ' / ' + items.length + '</span><p class="item">' + esc(it.t) + '</p>';
      $('lopts').innerHTML = st.bins.map(function (b, j) { return '<button class="opt" type="button" data-lab="opt" data-i="' + j + '"><kbd>' + (j + 1) + '</kbd><span>' + esc(b) + '</span></button>'; }).join('');
      L.opt = function (j) {
        if (L.lock || j >= st.bins.length) return; L.lock = true;
        var btn = $('lopts').querySelectorAll('.opt')[j], ok = j === it.b;
        var bin = $('lbins').querySelector('.lbin[data-b="' + it.b + '"] .lbi');
        bin.insertAdjacentHTML('beforeend', '<span class="' + (ok ? 'ok' : 'no') + '">' + esc(it.t) + '</span>');
        if (ok) hit(btn, 10); else { miss(btn, { q: it.t, a: st.bins[it.b] }); fb('It goes in <b>' + esc(st.bins[it.b]) + '</b>.' + (it.why ? ' ' + it.why : ''), false); }
        if (st.onSort) st.onSort(it, ok, L.fig);
        later(function () {
          if (!L) return;
          k++;
          if (k < items.length) ask();
          else { L.opt = null; $('lq').innerHTML = ''; $('lopts').innerHTML = ''; clearMarks(); fb(st.why || 'All sorted.', true); nextBtn('Next stage', done); }
        }, ok ? 450 : 1500);
      };
    }
    ask();
  }

  function sOrder(st) {
    var n = st.items.length, pool = shuffle(st.items.map(function (t, i) { return i; })), placed = 0, tries = 0;
    side(st, '<ol class="lseq" id="lseq">' + st.items.map(function () { return '<li></li>'; }).join('') + '</ol><div class="lopts" id="lopts"></div><div class="lfb" id="lfb"></div><div class="lnext" id="lnext"></div>');
    function draw() {
      $('lopts').innerHTML = pool.map(function (i, j) { return '<button class="opt' + (i < placed ? ' used' : '') + '" type="button" data-lab="opt" data-i="' + j + '"' + (i < placed ? ' disabled' : '') + '><kbd>' + (j + 1) + '</kbd><span>' + esc(st.items[i]) + '</span></button>'; }).join('');
    }
    L.opt = function (j) {
      var i = pool[j]; if (i == null || i < placed || L.lock) return;
      var btn = $('lopts').querySelectorAll('.opt')[j];
      if (i === placed) {
        $('lseq').children[placed].textContent = st.items[i]; $('lseq').children[placed].className = 'ok';
        if (st.parts && st.parts[i]) mark(st.parts[i], 'lp-path');
        placed++;
        if (!tries) hit(btn, 10); else api().sfx.right(0);
        tries = 0; fb('');
        draw();
        if (placed === n) { L.opt = null; fb(st.why || 'That’s the order.', true); nextBtn('Next stage', done); }
      } else {
        tries++;
        if (tries === 1) miss(btn, { q: st.title, a: st.items.join(' → ') }); else { api().sfx.wrong(); api().shake(btn); }
        fb('Not yet: something comes before that.' + (tries >= 2 ? ' The next one is glowing.' : ''), false);
        if (tries >= 2) each($('lopts').querySelectorAll('.opt'), function (b, jj) { if (pool[jj] === placed) b.classList.add('hint'); });
      }
    };
    draw();
  }

  // A lab's own simulation. ctx.predict({q, opts, a, why, before, after}) asks first, then plays `after(ok)`.
  function sSim(st) {
    side(st, '<div class="lctl" id="lctl"></div><div class="lq" id="lq"></div><div class="lopts" id="lopts"></div><div class="lfb" id="lfb"></div><div class="lnext" id="lnext"></div>');
    var ctx = {
      fig: L.fig, side: L.side, ctl: $('lctl'), mark: mark, clear: clearMarks, layers: layers, later: later, fb: fb, esc: esc,
      hit: hit, miss: miss, api: api(),
      next: function (label) { nextBtn(label || 'Next stage', done); },
      swap: function (svg) { L.fig.innerHTML = svg; L.swapped = true; },
      button: function (label, fn) { nextBtn(label, fn); },
      clearQ: function () { $('lq').innerHTML = ''; $('lopts').innerHTML = ''; },
      sel: function (sel) { return L.fig.querySelector(sel); },
      all: function (sel) { return L.fig.querySelectorAll(sel); },
      cleanup: function (fn) { L.cleanup = fn; },
      toggles: function (fn) { L.toggle = fn; },
      predict: function (o) {
        var order = o.opts.map(function (x, i) { return i; }); if (!o.fixed) shuffle(order);
        if (o.before) o.before();
        $('lq').innerHTML = '<span class="mono">Predict first</span><p>' + o.q + '</p>';
        $('lopts').innerHTML = order.map(function (k, i) { return '<button class="opt" type="button" data-lab="opt" data-i="' + i + '"><kbd>' + (i + 1) + '</kbd><span>' + esc(o.opts[k]) + '</span></button>'; }).join('');
        fb(''); L.lock = false;
        L.opt = function (i) {
          if (L.lock || i >= order.length) return; L.lock = true; L.opt = null;
          var btns = $('lopts').querySelectorAll('.opt'), ok = order[i] === o.a;
          each(btns, function (b, j) { b.disabled = true; if (order[j] === o.a) b.classList.add('ok'); });
          if (ok) hit(btns[i], 20); else { btns[i].classList.add('no'); miss(btns[i], { q: o.q, a: o.opts[o.a] }); }
          fb('<b>' + (ok ? 'You called it.' : 'Watch what happens.') + '</b>', ok);
          var go = function () { fb('<b>' + (ok ? 'You called it.' : 'Not what you said.') + '</b> ' + (o.why || ''), ok); if (o.then) o.then(); };
          if (o.after) { o.after(ok); later(go, o.wait || 1600); } else go();
        };
      }
    };
    st.run(ctx);
  }

  /* ---------- the end of a lab ---------- */
  function finish() {
    var A = api(), S = A.store(), d = L.def, ms = Date.now() - L.t0, tot = L.right + L.wrong;
    var acc = tot ? L.right / tot : 1, stars = acc >= 0.9 ? 3 : acc >= 0.7 ? 2 : 1;
    var rec = S.labs[d.id] || (S.labs[d.id] = { best: 0, stars: 0, runs: 0 });
    var newBest = L.score > rec.best;
    rec.runs++; rec.last = Date.now(); rec.best = Math.max(rec.best, L.score); rec.stars = Math.max(rec.stars, stars);
    A.save();
    L.fin = true;
    var M = window.LXMODES;
    if (M) {   // the lab counts as using what each of its cards says (no nemeses from a lab: it teaches as it goes)
      (d.cards || []).forEach(function (cid) { M.ev(d.lid, cid, 'lab', acc >= 0.7, { noNem: true }); });
      M.done({ k: 'lab', id: d.id, ok: L.right, bad: L.wrong, ms: ms, fin: true });
    }
    clearInterval(L.tick);
    each($('ldots').children, function (x) { x.className = 'is-done'; });
    clearMarks(); layers(null);
    if (stars === 3) { A.sfx.win(); A.confetti(A.col(d.subject)); } else A.sfx.combo();
    var seen = {}, misses = L.miss.filter(function (m) { var k = m.q + m.a; if (seen[k]) return false; seen[k] = 1; return true; }).slice(0, 8);
    L.side.innerHTML = '<div class="lhead"><span class="mono">Lab complete</span><h2>' + esc(d.title) + '</h2></div>' +
      '<div class="lstars">' + [1, 2, 3].map(function (s) { return '<i class="' + (s <= stars ? 'on' : '') + '">★</i>'; }).join('') + '</div>' +
      '<div class="lres"><div><b>' + L.score + '</b><span>score' + (newBest ? ' · new best' : '') + '</span></div><div><b>' + Math.round(acc * 100) + '%</b><span>first try</span></div>' +
      '<div><b>' + L.best + '</b><span>best combo</span></div><div><b>' + A.mmss(ms) + '</b><span>time</span></div></div>' +
      (misses.length ? '<div class="lmiss"><h3>Worth another look</h3>' + misses.map(function (m) { return '<p><span>' + m.q + '</span><b>' + esc(m.a) + '</b></p>'; }).join('') + '</div>' : '<p class="soft">No misses. Clean lab.</p>') +
      (d.sources ? '<p class="mono soft">From: ' + esc(d.sources) + '</p>' : '') +
      (window.LXMODES ? '<div class="xwrap">' + window.LXMODES.endExtras('lab', d.id) + '</div>' : '') +
      '<div class="lnext"><button class="btn" type="button" data-lab="again">Again</button>' + (d.lid ? '<button class="btn ghost" type="button" data-lab="card">The lecture’s boss</button>' : '') + '<button class="btn ghost" type="button" data-lab="exit">Back</button></div>';
    L.next = null; L.opt = null; L.onPart = null;
  }

  // label: text at (x, y) with an optional leader line to (x2, y2)
  function label(x, y, t, anchor, x2, y2) {
    return '<g class="lbl">' + (x2 != null ? '<line x1="' + x + '" y1="' + (y - 4) + '" x2="' + x2 + '" y2="' + y2 + '"/>' : '') +
      '<text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'start') + '">' + t + '</text></g>';
  }
  window.LXLAB = { add: add, list: list, get: get, forLecture: forLecture, run: run, stop: stop, label: label };
})();
