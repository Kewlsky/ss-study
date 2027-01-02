/* Level X · Play · BLITZ: the opening, as the owner described it:
   "a lightning strikes down… it leaves a small lightning symbol, then the letters come one by one, revolve around the lightning
   and stop smoothly… Z comes first, then T, I, L, B… after B they all gather in front of the lightning symbol and they have a lightning effect".
   And: "the thunder sound is for the thunder strike, not the Z revolving" (one thunder, with the strike; the letters are silent).
   About 6.5 s. Canvas behind (the bolt, dust, sparks, the symbol's arcs) and in front (the lightning on the letters); the symbol is SVG,
   the letters are text moved every frame, so they stay sharp. Any key or click skips it.
   blitz.js doesn't call it with Play's "Motion: Calm", the system's reduced motion, or the setting turned off. The thunder follows Play's Sound switch. */
(function () {
  'use strict';
  var RUN = null, AC = null, NOISE = {};

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function inout(u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
  function sprite(rgb, mid) {   // a soft round puff, drawn once, stamped many times
    var c = document.createElement('canvas'), s = 64, x; c.width = c.height = s; x = c.getContext('2d');
    var g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(' + rgb + ',1)'); g.addColorStop(mid, 'rgba(' + rgb + ',.42)'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
    x.fillStyle = g; x.fillRect(0, 0, s, s); return c;
  }

  /* ---------- the thunder: made in the page (a crack, a low boom, then a rolling rumble) ---------- */
  function noise(ac, sec, brown) {
    var k = (brown ? 'b' : 'w') + sec; if (NOISE[k]) return NOISE[k];
    var n = Math.floor(ac.sampleRate * sec), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0), last = 0;
    for (var i = 0; i < n; i++) { var w = Math.random() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
    return (NOISE[k] = buf);
  }
  function src(ac, buf) { var s = ac.createBufferSource(); s.buffer = buf; return s; }
  function thunder(at) {   // returns the output gain, so a skip can fade it
    try {
      if (!AC && navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;   // no click yet: the browser wouldn't let it play
      if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); }
      if (AC.state === 'suspended' && AC.resume) AC.resume();
      var ac = AC, t = ac.currentTime + at, comp = ac.createDynamicsCompressor(), out = ac.createGain();
      comp.threshold.value = -16; comp.ratio.value = 5; out.gain.value = 0.85; out.connect(comp); comp.connect(ac.destination);
      // the crack: bright noise, a few milliseconds up, gone in half a second
      var c1 = src(ac, noise(ac, 0.7)), hp = ac.createBiquadFilter(), g1 = ac.createGain();
      hp.type = 'highpass'; hp.frequency.value = 850;
      g1.gain.setValueAtTime(0.0001, t); g1.gain.linearRampToValueAtTime(0.9, t + 0.004); g1.gain.exponentialRampToValueAtTime(0.22, t + 0.07);
      g1.gain.linearRampToValueAtTime(0.5, t + 0.1); g1.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      c1.connect(hp); hp.connect(g1); g1.connect(out); c1.start(t); c1.stop(t + 0.7);
      // the boom: a low tone dropping in pitch
      var o = ac.createOscillator(), g2 = ac.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.8);
      g2.gain.setValueAtTime(0.0001, t); g2.gain.linearRampToValueAtTime(0.95, t + 0.02); g2.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      o.connect(g2); g2.connect(out); o.start(t); o.stop(t + 1.3);
      // the rumble: deep noise rolling away for about 3 s, in uneven swells
      var b = src(ac, noise(ac, 3.8, true)), lp = ac.createBiquadFilter(), g3 = ac.createGain();
      lp.type = 'lowpass'; lp.Q.value = 0.6; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(130, t + 2.8);
      g3.gain.setValueAtTime(0.0001, t); g3.gain.linearRampToValueAtTime(1, t + 0.06);
      var tt = t + 0.06, v = 1;
      for (var i = 0; i < 10; i++) { tt += rnd(0.14, 0.36); v *= rnd(0.62, 0.92); g3.gain.linearRampToValueAtTime(v * rnd(0.55, 1.35), tt); }
      g3.gain.linearRampToValueAtTime(0.0001, t + 3.6);
      b.connect(lp); lp.connect(g3); g3.connect(out); b.start(t); b.stop(t + 3.8);
      return out;
    } catch (e) { return null; }
  }

  /* ---------- lightning: a jagged path by midpoint displacement, then forks off it ---------- */
  function path(x1, y1, x2, y2, rough, depth) {
    var pts = [[x1, y1], [x2, y2]], d = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)) * rough;
    for (var it = 0; it < depth; it++) {
      var np = [pts[0]];
      for (var i = 0; i < pts.length - 1; i++) {
        var a = pts[i], b = pts[i + 1], nx = a[1] - b[1], ny = b[0] - a[0], l = Math.sqrt(nx * nx + ny * ny) || 1, o = (Math.random() * 2 - 1) * d;
        np.push([(a[0] + b[0]) / 2 + nx / l * o, (a[1] + b[1]) / 2 + ny / l * o], b);
      }
      pts = np; d *= 0.52;
    }
    return pts;
  }
  function bolt(x1, y1, x2, y2, o) {
    var main = path(x1, y1, x2, y2, o.rough || 0.15, o.depth || 7), L = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)), br = [];
    for (var k = 0; k < (o.forks == null ? 5 : o.forks); k++) {
      var si = Math.floor(rnd(0.1, 0.78) * main.length), p = main[si], q = main[Math.min(main.length - 1, si + 4)];
      var ang = Math.atan2(q[1] - p[1], q[0] - p[0]) + rnd(0.35, 0.95) * (Math.random() < 0.5 ? -1 : 1), len = L * rnd(0.12, 0.32);
      var bp = path(p[0], p[1], p[0] + Math.cos(ang) * len, p[1] + Math.sin(ang) * len, 0.22, 5);
      br.push({ pts: bp, w: 0.42, si: si });
      if (Math.random() < 0.5) {
        var sp = bp[Math.floor(bp.length * rnd(0.3, 0.7))], a2 = ang + rnd(-0.8, 0.8);
        br.push({ pts: path(sp[0], sp[1], sp[0] + Math.cos(a2) * len * 0.5, sp[1] + Math.sin(a2) * len * 0.5, 0.24, 4), w: 0.26, si: si });
      }
    }
    return { main: main, br: br, w: o.w || 3, t0: o.t0, lead: o.lead || 0, life: o.life || 0.5, re: o.re || [], glow: o.glow == null ? 1 : o.glow, end: [x2, y2] };
  }
  var PASSES = [[11, '95,225,255', 0.09], [5, '157,140,255', 0.22], [2, '255,222,140', 0.85], [0.8, '255,255,255', 1]];
  function line(x, pts, n) { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < n; i++) x.lineTo(pts[i][0], pts[i][1]); x.stroke(); }
  function drawBolt(x, b, a, n) {
    for (var p = 0; p < PASSES.length; p++) {
      var P = PASSES[p]; x.strokeStyle = 'rgba(' + P[1] + ',' + (P[2] * a) + ')';
      x.lineWidth = b.w * P[0]; line(x, b.main, n);
      for (var k = 0; k < b.br.length; k++) { var B = b.br[k]; if (B.si >= n) continue; x.lineWidth = Math.max(0.6, b.w * P[0] * B.w); line(x, B.pts, B.pts.length); }
    }
  }
  function drawBolts(x, list, t, bloom) {   // a dim leader creeping down, then the bright stroke, restrikes and flicker
    for (var b = list.length - 1; b >= 0; b--) {
      var B = list[b], bt = t - B.t0;
      if (bt < 0) continue;
      if (B.lead && bt < B.lead) { drawBolt(x, B, 0.5, Math.max(2, Math.round(B.main.length * bt / B.lead))); continue; }
      var tt = bt - B.lead, I = Math.exp(-tt / (B.life * 0.3));
      for (var z = 0; z < B.re.length; z++) if (tt > B.re[z]) I += 0.9 * Math.exp(-(tt - B.re[z]) / 0.045);
      I = Math.min(1, I) * (0.78 + 0.22 * Math.random());
      if (tt > B.life && I < 0.03) { list.splice(b, 1); continue; }
      drawBolt(x, B, I, B.main.length);
      if (B.glow > 0) { x.globalAlpha = Math.min(1, I * 0.55 * B.glow); x.drawImage(bloom, B.end[0] - 260, B.end[1] - 160, 520, 320); x.globalAlpha = 1; }
    }
  }

  // the lightning symbol it leaves behind (vector, so it stays sharp at any size)
  var SYM = '<svg viewBox="0 0 100 140" aria-hidden="true"><defs>' +
    '<linearGradient id="bzi-sg" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="#fff7da"/><stop offset=".32" stop-color="#ffd36b"/><stop offset=".6" stop-color="#ffab57"/><stop offset="1" stop-color="#5fe1ff"/></linearGradient>' +
    '<linearGradient id="bzi-sl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
    '<path d="M63 3 L15 79 H45 L33 137 L87 53 H56 L71 3 Z" fill="url(#bzi-sg)" stroke="#fffaf0" stroke-width="2.6" stroke-linejoin="round"/>' +
    '<path d="M62 11 L25 72 H41" fill="none" stroke="url(#bzi-sl)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M57 60 H76 L44 112" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function intro(opt) {
    if (RUN) return;
    opt = opt || {};
    var W = window.innerWidth, H = window.innerHeight, DPR = Math.min(2, window.devicePixelRatio || 1), T0 = 0, last = 0, raf = 0, ending = 0, snd = null;
    var F = Math.round(clamp(Math.min(W * 0.15, H * 0.22), 60, 188)), SZ = Math.round(clamp(F * 0.62, 46, 112));
    var WORD = 'BLITZ'.split(''), ORDER = [4, 3, 2, 1, 0];   // Z first, then T, I, L, B
    var root = document.createElement('div');
    root.className = 'bzi'; root.setAttribute('aria-hidden', 'true'); root.style.setProperty('--F', F + 'px'); root.style.setProperty('--SZ', SZ + 'px');
    var lettersHtml = WORD.map(function (ch) { return '<span class="bzi-l bzi-gh g2"><b>' + ch + '</b></span><span class="bzi-l bzi-gh g1"><b>' + ch + '</b></span><span class="bzi-l bzi-m"><b>' + ch + '</b></span>'; }).join('');
    root.innerHTML = '<div class="bzi-shk"><canvas class="bzi-cb"></canvas><div class="bzi-stage">' +
      '<div class="bzi-sym"><div class="bzi-halo"></div><div class="bzi-symi">' + SYM + '</div></div>' + lettersHtml + '</div><canvas class="bzi-cf"></canvas>' +
      '<div class="bzi-kick">Level X · exam mode</div><div class="bzi-line"></div><div class="bzi-tag">Maximum retention · minimum wasted time</div></div>' +
      '<div class="bzi-flash"></div><div class="bzi-skip">Click or press any key to skip</div>';
    document.body.appendChild(root);
    var cb = root.querySelector('.bzi-cb'), cf = root.querySelector('.bzi-cf'), x = cb.getContext('2d'), y = cf.getContext('2d');
    var flash = root.querySelector('.bzi-flash'), shk = root.querySelector('.bzi-shk'), sym = root.querySelector('.bzi-sym');
    function size() {
      W = window.innerWidth; H = window.innerHeight;
      [cb, cf].forEach(function (c) { c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); });
      x.setTransform(DPR, 0, 0, DPR, 0, 0); y.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    size();

    // the layout: the symbol in the middle, each letter's final place in the word, the orbit around the symbol
    var C = { x: W / 2, y: H * 0.47 }, gy = C.y + SZ * 0.72;
    sym.style.left = C.x + 'px'; sym.style.top = C.y + 'px';
    var mains = [].slice.call(root.querySelectorAll('.bzi-m')), ghosts = [].slice.call(root.querySelectorAll('.bzi-gh'));
    var L = mains.map(function (el, w) { return { el: el, g1: ghosts[w * 2 + 1], g2: ghosts[w * 2], w: el.offsetWidth, h: el.offsetHeight, hist: [] }; });
    var total = 0; L.forEach(function (l) { total += l.w; });
    var x0 = C.x - total / 2, cum = 0; L.forEach(function (l) { l.fx = x0 + cum + l.w / 2; cum += l.w; });
    var R = clamp(Math.max(total * 0.6, F * 1.4), 90, W * 0.42), RY = R * 0.3;
    var PARK = [200, 238, 270, 302, 340].map(function (d) { return d * Math.PI / 180; });   // B L I T Z wait in an arc behind the symbol, in word order
    var TURN = Math.PI * 2 * 1.25, ARR = 1.0, GAP = 0.42, DUR = 1.2;
    var G0 = ARR + 4 * GAP + DUR + 0.1, GD = 0.85, LOCK = G0 + 4 * 0.035 + GD;
    root.querySelector('.bzi-kick').style.top = (C.y - F * 0.98 - 6) + 'px';
    root.querySelector('.bzi-line').style.top = (C.y + F * 0.66) + 'px';
    root.querySelector('.bzi-tag').style.top = (C.y + F * 0.66 + 18) + 'px';

    var dust = sprite('214,190,150', 0.35), haze = sprite('150,140,215', 0.3), ember = sprite('255,206,110', 0.18), bloom = sprite('130,200,255', 0.25);
    var bolts = [], arcs = [], zaps = [], parts = [], rings = [], glowG = 0, nextArc = 0, nextZap = 0, nextFar = 0;

    function addDust(px, py, n, sp, up, big) {
      for (var i = 0; i < n; i++) {
        var dir = Math.random() < 0.5 ? -1 : 1;
        parts.push({ k: 'd', x: px + rnd(-14, 14), y: py + rnd(-6, 4), vx: rnd(sp * 0.25, sp) * dir, vy: -rnd(up * 0.1, up), s: rnd(10, 26) * big, gs: rnd(50, 140) * big,
          age: 0, life: rnd(0.9, 1.9), a: rnd(0.22, 0.42), spr: Math.random() < 0.7 ? dust : haze, fr: rnd(0.86, 0.93) });
      }
    }
    function addSparks(px, py, n, sp, up) {
      for (var i = 0; i < n; i++) {
        var ang = up ? rnd(-Math.PI + 0.15, -0.15) : rnd(0, Math.PI * 2), v = rnd(sp * 0.3, sp);
        parts.push({ k: 's', x: px, y: py, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, age: 0, life: rnd(0.45, 1.1), c: Math.random() < 0.3 ? '255,255,255' : Math.random() < 0.6 ? '255,211,107' : '95,225,255' });
      }
    }
    function addStreaks(px, py, n) {   // speed lines thrown out along the ground
      for (var i = 0; i < n; i++) {
        var ang = Math.random() < 0.5 ? rnd(-0.22, 0.04) : Math.PI + rnd(-0.04, 0.22), v = rnd(1000, 2300);
        parts.push({ k: 'l', x: px + rnd(-10, 10), y: py + rnd(-10, 6), vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, age: 0, life: rnd(0.2, 0.42) });
      }
    }
    function ring(px, py, max, life, c, t, a) { rings.push({ x: px, y: py, max: max, life: life, c: c, t0: t, a: a || 0.75 }); }
    function flashAt(fx, fy, soft) {
      root.style.setProperty('--fx', (fx / W * 100) + '%'); root.style.setProperty('--fy', (fy / H * 100) + '%');
      flash.className = 'bzi-flash'; void flash.offsetWidth; flash.className = 'bzi-flash ' + (soft ? 'soft' : 'go');
      shk.classList.remove('go', 'go2'); void shk.offsetWidth; shk.classList.add(soft ? 'go2' : 'go');
    }

    // where letter w is at time t: arriving (spiralling in, slowing to a smooth stop on its spot), waiting, then gliding into the word
    function pose(w, t) {
      var j = ORDER.indexOf(w), u = (t - (ARR + j * GAP)) / DUR;
      if (u <= 0) return null;
      var e = 1 - Math.pow(1 - Math.min(1, u), 3), ph = PARK[w] + TURN * (1 - e), rr = R * (1 + 1.25 * Math.pow(1 - e, 2)), d = Math.sin(ph);
      var p = { x: C.x + Math.cos(ph) * rr, y: C.y + Math.sin(ph) * RY * (rr / R), s: (0.8 + 0.17 * d) * (0.45 + 0.55 * Math.min(1, u * 2.4)), yaw: Math.cos(ph) * 52,
        o: Math.min(1, u * 7) * (0.8 + 0.2 * (d + 1) / 2), front: d > 0 };
      var g = (t - (G0 + w * 0.035)) / GD;
      if (g > 0) {
        var q = inout(Math.min(1, g));
        p.x += (L[w].fx - p.x) * q; p.y += (C.y - p.y) * q - Math.sin(q * Math.PI) * F * 0.16;
        p.s += (1 - p.s) * q; p.yaw *= 1 - q; p.o += (1 - p.o) * q; p.front = p.front || q > 0.42;
      }
      return p;
    }
    function place(el, l, p, op) {
      el.style.transform = 'translate3d(' + (p.x - l.w / 2).toFixed(1) + 'px,' + (p.y - l.h / 2).toFixed(1) + 'px,0) scale(' + p.s.toFixed(3) + ') perspective(600px) rotateY(' + p.yaw.toFixed(1) + 'deg)';
      el.style.opacity = op.toFixed(3); el.style.zIndex = p.front ? 3 : 1;
    }

    // the timeline, in seconds
    var EV = [
      { t: 0.30, f: function (t) { bolts.push(bolt(C.x + rnd(-0.14, 0.14) * W, -H * 0.06, C.x, C.y, { t0: t, lead: 0.09, life: 0.6, re: [0.12, 0.22], w: Math.max(2.4, W / 560), forks: 6 })); } },
      { t: 0.39, f: function (t) {
        flashAt(C.x, C.y); glowG = 1;
        ring(C.x, gy, Math.min(W * 0.5, 720), 0.55, '255,226,150', t, 0.8); ring(C.x, gy, Math.min(W * 0.36, 520), 0.7, '95,225,255', t + 0.07, 0.7);
        addDust(C.x, gy, 90, Math.min(1300, W * 1.1), 140, 1.2); addSparks(C.x, C.y, 80, 1150, true); addStreaks(C.x, gy, 34);
      } },
      { t: 0.44, f: function () { root.classList.add('sym'); nextArc = 0.9; } },
      { t: LOCK, f: function (t) {   // all five in place in front of the symbol: it grows behind them and the lightning runs over the word
        root.classList.add('lock'); flashAt(C.x, C.y, true); glowG = 0.7; nextZap = t; nextFar = t + 0.25;
        sym.style.setProperty('--grow', (F * 2.05 / (SZ * 1.4)).toFixed(3));
        ring(C.x, C.y + F * 0.42, Math.min(W * 0.46, 640), 0.6, '255,226,150', t, 0.55);
        L.forEach(function (l) { addSparks(l.fx, C.y, 10, 520); });
      } },
      { t: LOCK + 1.75, f: function () { end(); } }
    ];
    ORDER.forEach(function (w, j) {   // a spark from the symbol to each letter as it appears
      EV.push({ t: ARR + j * GAP + 0.02, f: function (t) { var p = pose(w, t + 0.03); if (p) arcs.push(bolt(C.x, C.y, p.x, p.y, { t0: t, life: 0.22, w: 1.3, forks: 2, rough: 0.22, depth: 5, glow: 0.3 })); } });
    });
    EV.sort(function (a, b) { return a.t - b.t; });

    function frame(now) {
      if (!T0) { T0 = now; last = now; }
      var t = (now - T0) / 1000, dt = Math.min(0.05, (now - last) / 1000), f60 = dt * 60; last = now;
      while (EV.length && EV[0].t <= t) EV.shift().f(t);

      // the letters (and their after-images while they move fast); fast letters trail dust and sparks
      for (var w = 0; w < 5; w++) {
        var l = L[w], p = pose(w, t);
        if (!p) { l.el.style.opacity = 0; l.g1.style.opacity = 0; l.g2.style.opacity = 0; continue; }
        place(l.el, l, p, p.o);
        l.hist.push(p); if (l.hist.length > 9) l.hist.shift();
        var h3 = l.hist[Math.max(0, l.hist.length - 4)], sp = Math.sqrt((p.x - h3.x) * (p.x - h3.x) + (p.y - h3.y) * (p.y - h3.y)) / Math.max(dt * 3, 0.01);
        var ga = Math.min(0.55, sp / 2600) * p.o;
        place(l.g1, l, h3, ga); place(l.g2, l, l.hist[0], ga * 0.5);
        if (sp > 260 && t < LOCK) {
          parts.push({ k: 'd', x: p.x + rnd(-8, 8), y: p.y + l.h * rnd(0, 0.3), vx: -(p.x - h3.x) * 2, vy: -rnd(5, 40), s: rnd(10, 22) * p.s, gs: rnd(40, 100), age: 0, life: rnd(0.5, 1),
            a: Math.min(0.3, sp / 5000), spr: Math.random() < 0.5 ? dust : haze, fr: 0.9 });
          if (Math.random() < 0.35) parts.push({ k: 's', x: p.x + rnd(-l.w / 3, l.w / 3), y: p.y + rnd(-l.h / 3, l.h / 3), vx: -(p.x - h3.x) * 4 + rnd(-60, 60), vy: rnd(-80, 40), age: 0, life: rnd(0.25, 0.5), c: Math.random() < 0.5 ? '255,211,107' : '95,225,255' });
        }
      }

      // small arcs leaping off the symbol while it waits (behind it)
      if (nextArc && t >= nextArc && t < LOCK) {
        var an = rnd(0, Math.PI * 2), ln = SZ * rnd(0.7, 1.4);
        arcs.push(bolt(C.x + Math.cos(an) * SZ * 0.2, C.y + Math.sin(an) * SZ * 0.3, C.x + Math.cos(an) * ln, C.y + Math.sin(an) * ln * 0.8, { t0: t, life: rnd(0.12, 0.2), w: 1, forks: 1, rough: 0.3, depth: 4, glow: 0 }));
        nextArc = t + rnd(0.12, 0.3);
      }
      // the lightning effect on the word: arcs crawling over the letters and jumping between them (in front)
      if (nextZap && t >= nextZap && t < LOCK + 1.6) {
        var a1 = L[Math.floor(Math.random() * 5)], ax = a1.fx + rnd(-0.42, 0.42) * a1.w, ay = C.y + rnd(-0.42, 0.42) * a1.h, a2 = Math.random() < 0.3 ? L[clamp(L.indexOf(a1) + (Math.random() < 0.5 ? -1 : 1), 0, 4)] : a1;
        var bx = a2.fx + rnd(-0.42, 0.42) * a2.w, by = C.y + rnd(-0.42, 0.42) * a2.h;
        zaps.push(bolt(ax, ay, bx, by, { t0: t, life: rnd(0.09, 0.17), w: 1.05, forks: 1, rough: 0.3, depth: 4, glow: 0 }));
        nextZap = t + rnd(0.035, 0.085);
      }
      if (nextFar && t >= nextFar && t < LOCK + 1.5) {   // thin bolts far behind, coming down onto the word
        bolts.push(bolt(C.x + rnd(-0.5, 0.5) * W, -10, x0 + rnd(0, 1) * total, C.y - F * rnd(0.2, 0.45), { t0: t, lead: 0.04, life: 0.35, w: 1.4, forks: 3, glow: 0.4 }));
        nextFar = t + rnd(0.35, 0.6);
      }
      if (t > LOCK && t < LOCK + 1.7 && Math.random() < 0.5) parts.push({ k: 'e', x: x0 + rnd(0, 1) * total, y: C.y + F * 0.4, vx: rnd(-24, 24), vy: -rnd(40, 120), s: rnd(3, 7), age: 0, life: rnd(1, 1.8) });

      // ---- behind: ground light, dust, sparks, rings, bolts
      x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H);
      var gl = Math.max(t < 0.39 ? t / 0.39 * 0.35 : 0, glowG);
      if (gl > 0.01) {
        x.globalCompositeOperation = 'lighter'; x.globalAlpha = Math.min(1, gl);
        x.drawImage(bloom, C.x - W * 0.45, gy - H * 0.16, W * 0.9, H * 0.32);
        x.globalAlpha = Math.min(1, gl * 0.7); x.drawImage(ember, C.x - W * 0.16, gy - H * 0.05, W * 0.32, H * 0.1); x.globalAlpha = 1;
      }
      glowG *= Math.pow(0.955, f60);
      x.globalCompositeOperation = 'source-over';
      for (var i = parts.length - 1; i >= 0; i--) {
        var q = parts[i]; q.age += dt;
        if (q.age >= q.life) { parts.splice(i, 1); continue; }
        if (q.k === 'd') {
          var u = q.age / q.life;
          q.vx *= Math.pow(q.fr, f60); q.vy *= Math.pow(0.95, f60); q.x += q.vx * dt; q.y += q.vy * dt; q.s += q.gs * dt;
          x.globalAlpha = q.a * Math.pow(1 - u, 1.4) * Math.min(1, q.age * 12);
          x.drawImage(q.spr, q.x - q.s / 2, q.y - q.s * 0.36, q.s, q.s * 0.72);
        }
      }
      x.globalAlpha = 1; x.globalCompositeOperation = 'lighter'; x.lineCap = 'round'; x.lineJoin = 'round';
      for (var j = 0; j < parts.length; j++) {
        var s = parts[j], v = s.age / s.life;
        if (s.k === 's') {
          s.vy += 1400 * dt; s.vx *= Math.pow(0.985, f60); s.x += s.vx * dt; s.y += s.vy * dt;
          if (s.y > gy + 6 && s.vy > 0) { s.y = gy + 6; s.vy *= -0.32; s.vx *= 0.7; }
          x.strokeStyle = 'rgba(' + s.c + ',' + (1 - v) + ')'; x.lineWidth = 1.7;
          x.beginPath(); x.moveTo(s.x, s.y); x.lineTo(s.x - s.vx * 0.022, s.y - s.vy * 0.022); x.stroke();
        } else if (s.k === 'l') {
          s.vx *= Math.pow(0.9, f60); s.vy *= Math.pow(0.9, f60); s.x += s.vx * dt; s.y += s.vy * dt;
          x.strokeStyle = 'rgba(220,240,255,' + (0.75 * (1 - v)) + ')'; x.lineWidth = 1.3;
          x.beginPath(); x.moveTo(s.x, s.y); x.lineTo(s.x - s.vx * 0.06, s.y - s.vy * 0.06); x.stroke();
        } else if (s.k === 'e') {
          s.x += (s.vx + Math.sin((s.age + j) * 6) * 18) * dt; s.y += s.vy * dt;
          x.globalAlpha = (1 - v) * (0.6 + 0.4 * Math.sin(s.age * 22 + j)); x.drawImage(ember, s.x - s.s, s.y - s.s, s.s * 2, s.s * 2); x.globalAlpha = 1;
        }
      }
      for (var r = rings.length - 1; r >= 0; r--) {   // shock rings, flattened onto the ground
        var Rg = rings[r], ra = (t - Rg.t0) / Rg.life;
        if (ra < 0) continue; if (ra >= 1) { rings.splice(r, 1); continue; }
        var rad = Rg.max * (1 - Math.pow(1 - ra, 3));
        x.strokeStyle = 'rgba(' + Rg.c + ',' + (Rg.a * Math.pow(1 - ra, 1.5)) + ')'; x.lineWidth = 1 + 7 * (1 - ra);
        x.beginPath(); x.ellipse(Rg.x, Rg.y, Math.max(1, rad), Math.max(1, rad * 0.22), 0, 0, Math.PI * 2); x.stroke();
      }
      drawBolts(x, bolts, t, bloom); drawBolts(x, arcs, t, bloom);
      // ---- in front: the lightning on the letters
      y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, W, H);
      if (zaps.length) { y.globalCompositeOperation = 'lighter'; y.lineCap = 'round'; y.lineJoin = 'round'; drawBolts(y, zaps, t, bloom); }

      raf = window.requestAnimationFrame(frame);   // keeps going through the fade; clean() stops it
    }

    function end(fast) {
      if (ending) return; ending = 1;
      root.classList.add('out'); if (fast) root.classList.add('fast');
      if (fast && snd && AC) { try { snd.gain.cancelScheduledValues(AC.currentTime); snd.gain.setTargetAtTime(0, AC.currentTime, 0.08); } catch (e) { /* the sound just plays out */ } }
      setTimeout(clean, fast ? 280 : 520);
    }
    function clean() {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey, true); window.removeEventListener('resize', size);
      if (root.parentNode) root.parentNode.removeChild(root);
      RUN = null; if (opt.done) opt.done();
    }
    var born = Date.now();
    function onKey(e) { e.preventDefault(); e.stopPropagation(); if (Date.now() - born > 150) end(true); }
    window.addEventListener('keydown', onKey, true); window.addEventListener('resize', size);
    root.addEventListener('pointerdown', function () { end(true); });
    if (opt.sound) snd = thunder(0.39);   // the thunder lands with the strike
    RUN = { end: end }; FX.last = Date.now();
    raf = window.requestAnimationFrame(frame);
  }

  var FX = window.LXBLITZFX = { last: 0, intro: intro, audio: function () { return AC ? AC.state : 'none'; }, running: function () { return !!RUN; }, skip: function () { if (RUN) RUN.end(true); } };
})();
