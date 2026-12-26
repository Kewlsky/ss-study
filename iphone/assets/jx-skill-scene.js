/* GIT Study (v3.1 Nexus) — Jarvis Skill lab: the live patient (vector art and animation).
   Face (cranial nerves, mental state): a face that moves to poses, with the patient's lesion applied (Bell's palsy, III and VI palsies, XI, XII…).
   Body (motor, sensory, gait): front view with tappable body parts, clothes until you expose, wasting, fasciculation, tremor and a sensory map.
   Close-ups: short animations of what you'd see: reflexes, tone, power, clonus, plantar, Rinne, Weber, pupils, fundus, palate, gait, Romberg, coordination.
   The patient's right is on your left, as when you face them. ES5. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var SKIN = '#e8b28d', SKIN2 = '#d59872', SKIN3 = '#c27f5b', LINE = '#a5644a', HAIR = '#2a201c', CLOTH = '#2f4f7a';
  var COL = { ok: '#5df2c4', less: '#ffcc4d', lost: '#ff6b6b' };
  function still() { return document.documentElement.classList.contains('jx-still') || !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function anim(n, frames, o) {
    if (!n || !n.animate) return null;
    if (still()) o = { duration: 1, fill: 'forwards' };
    try { return n.animate(frames, o); } catch (e) { return null; }
  }
  function vb(n, x, y) { if (n) { n.style.transformBox = 'view-box'; n.style.transformOrigin = x + 'px ' + y + 'px'; } return n; }
  function fb(n) { if (n) { n.style.transformBox = 'fill-box'; n.style.transformOrigin = 'center'; } return n; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function nas(s) { return s === 'R' ? 1 : -1; }   // toward the nose, on screen, for that eye
  function vx(s) { return s === 'R' ? -1 : s === 'L' ? 1 : 0; }   // the patient's side, on screen
  function mir(inner) { return '<g transform="matrix(-1 0 0 1 200 0)">' + inner + '</g>'; }
  function mk(tag, a) { var n = document.createElementNS(NS, tag); for (var k in a) n.setAttribute(k, a[k]); return n; }
  function f2(v) { return (+v).toFixed(2); }
  function assign(o, p) { for (var k in p) o[k] = p[k]; return o; }
  function sideW(s) { return s === 'R' ? 'right' : 'left'; }
  function rot(d) { return 'rotate(' + d + 'deg)'; }

  function ripple(g, x, y, col) {
    var c = mk('circle', { cx: x, cy: y, r: 6, fill: 'none', stroke: col || '#ffd76a', 'stroke-width': 2.2 });
    g.appendChild(c); fb(c);
    anim(c, [{ transform: 'scale(.35)', opacity: 1 }, { transform: 'scale(2.3)', opacity: 0 }], { duration: 950, easing: 'ease-out', fill: 'forwards' });
    setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 1000);
  }
  var MOFF = { touch: [-4, -3], pain: [4, -3], temp: [-4, 4], vib: [4, 4], jps: [0, 0], press: [0, -6] };
  function addMark(g, p, k, v, m) {
    var old = g.querySelector('[data-k="' + k + '"]');
    if (old) old.parentNode.removeChild(old);
    var o = MOFF[m] || [0, 0], c = mk('circle', { cx: p[0] + o[0], cy: p[1] + o[1], r: 2.9, fill: COL[v] || COL.ok, stroke: '#061019', 'stroke-width': .9, 'data-k': k });
    g.appendChild(c); fb(c);
    anim(c, [{ transform: 'scale(0)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' });
  }
  function hotHtml(list, pt) {
    return list.map(function (h) { var p = pt(h[0], h[1]); return p ? '<circle class="sk-hot" data-reg="' + h[0] + '" data-side="' + (h[1] || '') + '" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (h[2] || 10) + '"/>' : ''; }).join('');
  }

  /* ================= the face ================= */
  var FPT = { forehead: [78, 66], cheek: [67, 128], jaw: [68, 168], eye: [76, 98], ear: [41, 112], nose: [95, 128], mouth: [100, 155], neck: [90, 186], shoulder: [40, 222] };
  function fpt(reg, s) { var p = FPT[reg]; if (!p) return null; if (reg === 'mouth') return p; return s === 'L' ? [200 - p[0], p[1]] : p; }
  function faceSvg(f) {   // f: a woman (long hair, finer brows)
    function eye(s, cx) {
      return '<g class="sk-eye' + s + '"><path d="M' + (cx - 14) + ' 91 Q' + cx + ' 82 ' + (cx + 14) + ' 91" fill="none" stroke="' + LINE + '" stroke-width="1.1" opacity=".5"/>' +
        '<g clip-path="url(#skE' + s + ')"><ellipse cx="' + cx + '" cy="98" rx="12.5" ry="7.2" fill="#fbfaf6"/>' +
        '<g class="sk-ir"><circle cx="' + cx + '" cy="98" r="5.4" fill="#5d4128"/><circle cx="' + cx + '" cy="98" r="5.4" fill="none" stroke="#2e1f12" stroke-width=".8"/><circle class="sk-pu" cx="' + cx + '" cy="98" r="2.2" fill="#0b0b0b"/><circle cx="' + (cx + 1.8) + '" cy="96.2" r="1.1" fill="#fff" opacity=".9"/></g>' +
        '<rect class="sk-lid" x="' + (cx - 14) + '" y="90" width="28" height="0" fill="' + SKIN + '"/></g>' +
        '<path class="sk-lash" d="" fill="none" stroke="#3a2418" stroke-width="1.7" stroke-linecap="round"/>' +
        '<ellipse cx="' + cx + '" cy="98" rx="12.5" ry="7.2" fill="none" stroke="' + LINE + '" stroke-width=".9" opacity=".8"/></g>';
    }
    var wr = '<g fill="none" stroke="' + LINE + '" stroke-width="1.1" stroke-linecap="round"><path d="M64 70 Q76 66 89 70"/><path d="M65 63 Q76 59 88 63"/><path d="M68 56 Q77 53 86 56"/></g>';
    var brow = '<path d="M62 82 Q75 75 89 80" fill="none" stroke="' + HAIR + '" stroke-width="' + (f ? 2.6 : 3.6) + '" stroke-linecap="round"/>';
    var back = f ? '<path d="M36 108 C30 46 66 18 100 18 C134 18 170 46 164 108 C167 142 170 172 160 198 Q142 208 128 194 C136 166 140 132 136 108 L64 108 C60 132 64 166 72 194 Q58 208 40 198 C30 172 33 142 36 108Z" fill="' + HAIR + '"/>' : '';
    var top = f ? '<path d="M40 108 C33 50 66 24 100 24 C134 24 167 50 160 108 C156 84 146 64 124 56 C116 66 100 70 84 68 C66 70 50 84 40 108Z" fill="' + HAIR + '"/><path d="M84 68 C100 70 116 66 124 56" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="1.2"/>'
      : '<path d="M40 106 C33 52 66 24 100 24 C134 24 167 52 160 106 C156 80 140 60 108 60 C96 52 72 56 58 70 C48 80 43 92 40 106Z" fill="' + HAIR + '"/>';
    var hand = '<path d="M56 86 Q57 74 71 75 L94 79 Q101 82 99 91 L96 114 Q92 124 78 122 L61 118 Q52 113 54 100 Z" fill="#d9a07b" stroke="#a86a4d" stroke-width="1"/><path d="M60 91 L93 94 M60 99 L94 102 M61 107 L92 110" stroke="#a86a4d" stroke-width=".9" fill="none" opacity=".6"/>';
    var finger = '<g transform="translate(89 125) rotate(38)"><rect x="-4.4" y="-2" width="8.8" height="40" rx="4.4" fill="#d9a07b" stroke="#a86a4d" stroke-width="1"/><rect x="-2.9" y="-.6" width="5.8" height="6.6" rx="2.5" fill="#efc7aa"/><path d="M-3.4 14 Q0 15.6 3.4 14 M-3.6 25 Q0 26.8 3.6 25" stroke="#a86a4d" stroke-width=".8" fill="none" opacity=".6"/><path d="M-9 31 Q-15 45 -9 58 Q3 65 15 57 Q20 44 14 31 Q3 26 -9 31Z" fill="#d9a07b" stroke="#a86a4d" stroke-width="1"/><path d="M-8 41 Q3 44.5 15 40 M-8.5 49 Q3 52.5 15.5 48" stroke="#a86a4d" stroke-width=".9" fill="none" opacity=".6"/><path d="M-9 34 Q-15 30 -12 24 Q-8 22 -5 28" fill="#d9a07b" stroke="#a86a4d" stroke-width="1"/></g>';   // the patient's own finger pressing one nostril closed
    var exam = '<path class="sk-hpath" d="M28 48 L28 152 M172 48 L172 152 M28 100 L172 100" fill="none" stroke="#ffd76a" stroke-width="1.3" stroke-dasharray="3 4" stroke-linecap="round" opacity="0"/>' +
      '<g class="sk-ex" opacity="0" style="pointer-events:none"><g class="sk-exm"><rect x="-4.2" y="-1" width="8.4" height="29" rx="4.2" fill="#e2ab86" stroke="#8f5a3e" stroke-width="1"/><rect x="-2.8" y=".2" width="5.6" height="6" rx="2.4" fill="#f3cdb2"/><path d="M-11 24 Q-14 36 -10 46 Q2 52 14 46 Q18 35 13 24 Q2 19 -11 24Z" fill="#e2ab86" stroke="#8f5a3e" stroke-width="1"/><path d="M-10 33 Q2 36 14 32 M-10.5 40 Q2 43 14.5 39" stroke="#8f5a3e" stroke-width=".9" fill="none" opacity=".55"/><path d="M-10.5 29 Q-2 25 5 28.5 Q3 32.5 -6 33.5Z" fill="#e8b591" stroke="#8f5a3e" stroke-width=".9"/><path d="M-12.5 45 L15.5 45 L19 92 L-16 92Z" fill="#f4f7fa" stroke="#c5ced8" stroke-width="1"/><path d="M-12.8 50.5 L15.8 50.5" stroke="#c5ced8" stroke-width="1.1"/></g></g>';   // your hand: the finger the patient follows (tip at 0,0), in a white-coat sleeve
    var shirt = '<path d="M100 250 L100 197 L89 191 Q62 198 38 212 Q15 226 11 250 Z" fill="url(#skShirt)"/><path d="M89 191 Q62 198 38 212" fill="none" stroke="#6aa3dc" stroke-width="1.3" opacity=".55"/>';
    var ear = '<ellipse cx="41" cy="112" rx="8" ry="15" fill="' + SKIN2 + '"/><path d="M43 101 Q35 112 43 124" fill="none" stroke="' + LINE + '" stroke-width="1.2"/>';
    return '<svg class="sk-svg sk-face" viewBox="0 0 200 250" aria-hidden="true"><defs>' +
      '<radialGradient id="skSk" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="#f5caa7"/><stop offset=".72" stop-color="' + SKIN + '"/><stop offset="1" stop-color="' + SKIN2 + '"/></radialGradient>' +
      '<linearGradient id="skShirt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b84c0"/><stop offset="1" stop-color="#2a5789"/></linearGradient>' +
      '<clipPath id="skER"><ellipse cx="76" cy="98" rx="12.5" ry="7.2"/></clipPath><clipPath id="skEL"><ellipse cx="124" cy="98" rx="12.5" ry="7.2"/></clipPath>' +
      '<clipPath id="skMC"><path class="sk-mclip" d="M84 154 Q100 152 116 154 Q100 156 84 154Z"/></clipPath></defs>' +
      '<g class="sk-shR">' + shirt + '</g><g class="sk-shL">' + mir(shirt) + '</g>' +
      '<path d="M84 162 L84 193 Q100 205 116 193 L116 162 Z" fill="' + SKIN2 + '"/>' +
      '<path class="sk-scmR" d="M86 168 Q90 185 97 198" stroke="' + LINE + '" stroke-width="3.4" fill="none" stroke-linecap="round" opacity=".18"/>' +
      '<path class="sk-scmL" d="M114 168 Q110 185 103 198" stroke="' + LINE + '" stroke-width="3.4" fill="none" stroke-linecap="round" opacity=".18"/>' +
      '<path d="M85 193 Q100 213 115 193" fill="none" stroke="#1f4670" stroke-width="2.4"/>' +
      '<g class="sk-head">' + back +
        '<g>' + ear + '</g><g>' + mir(ear) + '</g>' +
        '<path d="M100 36 C143 36 160 70 160 110 C160 153 136 185 100 189 C64 185 40 153 40 110 C40 70 57 36 100 36Z" fill="url(#skSk)"/>' +
        top +
        '<g class="sk-wrR" opacity="0">' + wr + '</g><g class="sk-wrL" opacity="0">' + mir(wr) + '</g>' +
        '<g class="sk-brR">' + brow + '</g><g class="sk-brL">' + mir(brow) + '</g>' +
        eye('R', 76) + eye('L', 124) +
        '<ellipse class="sk-chR" cx="69" cy="146" rx="13" ry="11" fill="#f3bf9b" stroke="#c98a66" stroke-width=".7" opacity="0"/>' +
        '<ellipse class="sk-chL" cx="131" cy="146" rx="13" ry="11" fill="#f3bf9b" stroke="#c98a66" stroke-width=".7" opacity="0"/>' +
        '<ellipse class="sk-maR" cx="53" cy="152" rx="6" ry="13" fill="' + SKIN3 + '" opacity="0"/><ellipse class="sk-maL" cx="147" cy="152" rx="6" ry="13" fill="' + SKIN3 + '" opacity="0"/>' +
        '<path d="M98 100 Q95 117 90 127 Q95 133 100 131 Q105 133 110 127" fill="none" stroke="' + LINE + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<ellipse class="sk-nR" cx="95" cy="128" rx="3" ry="1.6" fill="#7a4632"/><ellipse class="sk-nL" cx="105" cy="128" rx="3" ry="1.6" fill="#7a4632"/>' +
        '<path class="sk-foR" d="M90 132 Q80 141 81 157" fill="none" stroke="' + LINE + '" stroke-width="1.5" stroke-linecap="round"/>' +
        '<path class="sk-foL" d="M110 132 Q120 141 119 157" fill="none" stroke="' + LINE + '" stroke-width="1.5" stroke-linecap="round"/>' +
        '<g class="sk-mouth"><path class="sk-lips" d="" fill="#c06a66" stroke="#9c4748" stroke-width="1.1" stroke-linejoin="round"/>' +
          '<path class="sk-min" d="" fill="#4d151b"/><g clip-path="url(#skMC)"><rect class="sk-teeth" x="80" y="148" width="40" height="7" fill="#fbf7ef" opacity="0"/></g>' +
          '<g class="sk-tg" opacity="0"><ellipse class="sk-tge" cx="100" cy="160" rx="9" ry="6" fill="#e07c87" stroke="#b9505e" stroke-width=".8"/><path class="sk-tgw" d="" fill="none" stroke="#a9404f" stroke-width="1" opacity="0"/></g>' +
          '<path class="sk-seam" d="" fill="none" stroke="#7a2f33" stroke-width="1.4" stroke-linecap="round"/></g>' +
        '<g class="sk-hdR" opacity="0">' + hand + '</g><g class="sk-hdL" opacity="0">' + mir(hand) + '</g>' +
        '<g class="sk-fnR" opacity="0">' + finger + '</g><g class="sk-fnL" opacity="0">' + mir(finger) + '</g>' +
        '<g class="sk-marks"></g>' +
      '</g>' + exam + '<g class="sk-fx"></g><g class="sk-hots"></g></svg>';
  }
  var FKEYS = ['brR', 'brL', 'frR', 'frL', 'wrR', 'wrL', 'lidR', 'lidL', 'gxR', 'gyR', 'gxL', 'gyL', 'pupR', 'pupL', 'coR', 'coL', 'foR', 'foL', 'prsR', 'prsL', 'pfR', 'pfL', 'msR', 'msL', 'nos', 'open', 'teeth', 'tg', 'tgx', 'jaw', 'shR', 'shL', 'turn', 'nod', 'cvR', 'cvL', 'fnR', 'fnL', 'hx', 'hy', 'ho', 'hz', 'hp', 'hr', 'fas'];
  function Face(host, P, sex) {
    P = P || {};
    host.innerHTML = faceSvg(sex === 'f');
    var svg = host.querySelector('svg');
    function q(c) { return svg.querySelector(c); }
    var E = {}, N = {};
    ['R', 'L'].forEach(function (s) {
      var g = q('.sk-eye' + s);
      E[s] = { cx: s === 'R' ? 76 : 124, ir: g.querySelector('.sk-ir'), pu: g.querySelector('.sk-pu'), lid: g.querySelector('.sk-lid'), lash: g.querySelector('.sk-lash') };
      ['br', 'wr', 'fo', 'ch', 'ma', 'n', 'hd', 'fn', 'sh', 'scm'].forEach(function (k) { N[k + s] = q('.sk-' + k + s); });
    });
    ['head', 'min', 'lips', 'seam', 'mclip', 'teeth', 'tg', 'tge', 'tgw', 'fx', 'marks', 'hots', 'ex', 'exm', 'hpath'].forEach(function (k) { N[k] = q('.sk-' + k); });
    function raw() {
      var b = {};
      FKEYS.forEach(function (k) { b[k] = 0; });
      b.lidR = b.lidL = P.drowsy ? .5 : .04; b.pupR = b.pupL = 2.2; b.foR = b.foL = .5;
      return b;
    }
    function lim(t) {   // the lesion: what this patient's face can't do
      var v = P.vii, e = P.eye, s;
      if (v) {
        s = v.s;
        if (v.t === 'lmn') {
          t['br' + s] = 0; t['wr' + s] = 0; t['fr' + s] = 0; t['co' + s] = Math.min(t['co' + s] * .08, 0) - .35; t['prs' + s] *= .25; t['pf' + s] *= .3; t['fo' + s] = .1;
          if (t['lid' + s] > .6) { t['lid' + s] = .55; t['gy' + s] = -1.15; } else t['lid' + s] = Math.max(0, t['lid' + s] - .04);
        } else { t['co' + s] = t['co' + s] > 0 ? t['co' + s] * .15 - .1 : t['co' + s] - .22; t['prs' + s] *= .55; t['pf' + s] *= .55; t['fo' + s] = .2; }
      }
      if (e) {
        s = e.s; var n = nas(s), a = t['gx' + s] * n;
        if (e.n === 3) { t['lid' + s] = Math.max(t['lid' + s], .74); t['pup' + s] = 3.8; t['gy' + s] = .45; t['gx' + s] = clamp(Math.min(a, -.75), -1, -.75) * n; }
        if (e.n === 6) t['gx' + s] = Math.max(a, .2) * n;
      }
      if (P.xi) t['sh' + P.xi] *= .3;
      if (P.vm) t['ms' + P.vm] *= .3;
      if (P.xii && t.tg > .5) t.tgx = clamp(t.tgx + vx(P.xii) * .85, -1, 1);
      t.fas = P.xii && t.tg > 0 ? 1 : 0;
      return t;
    }
    function rawPose(name) {
      var t = raw();
      function both(k, v) { t[k + 'R'] = v; t[k + 'L'] = v; }
      switch (name) {
        case 'close': both('lid', 1); break;
        case 'tight': both('lid', 1); both('fr', .35); both('ms', .25); t.foR = t.foL = .75; break;
        case 'raise': both('br', 1); both('wr', 1); both('lid', 0); break;
        case 'frown': both('fr', 1); break;
        case 'teeth': both('co', 1); t.teeth = 1; t.open = .1; t.foR = t.foL = .95; break;
        case 'purse': both('prs', 1); break;
        case 'puff': both('pf', 1); break;
        case 'clench': both('ms', 1); break;
        case 'openr': t.open = .85; t.jaw = P.vm ? vx(P.vm) * .6 : 0; break;
        case 'aah': t.open = 1; break;
        case 'tongue': t.open = .35; t.tg = 1; break;
        case 'tonguerest': t.open = .8; t.tg = .15; break;
        case 'converge': t.gxR = 1; t.gxL = -1; both('pup', 1.4); break;
        case 'coverR': t.cvR = 1; break;
        case 'coverL': t.cvL = 1; break;
        case 'fieldsR': t.cvL = 1; break;
        case 'fieldsL': t.cvR = 1; break;
        case 'shrug': both('sh', 1); break;
        case 'turnR': t.turn = -1; break;
        case 'turnL': t.turn = 1; break;
        case 'gazeL': t.gxR = t.gxL = 1; break;
        case 'gazeR': t.gxR = t.gxL = -1; break;
        case 'light': both('pup', 1.3); break;
        case 'drowsy': both('lid', .62); break;
      }
      return t;
    }
    var HOLD = {};   // what the patient is holding: eyes shut, a hand over one eye, a finger on one nostril
    function pose(name, extra) { return lim(assign(assign(rawPose(name), HOLD), extra || {})); }
    function draw(S) {
      ['R', 'L'].forEach(function (s) {
        var e = E[s], cx = e.cx, lid = clamp(S['lid' + s], 0, 1), ly = 90.8 + 15 * lid;
        e.ir.setAttribute('transform', 'translate(' + f2(S['gx' + s] * 6.2) + ' ' + f2(S['gy' + s] * 3.6) + ')');
        e.pu.setAttribute('r', f2(S['pup' + s]));
        e.lid.setAttribute('height', f2(16 * lid));
        e.lash.setAttribute('d', 'M' + (cx - 13) + ' ' + f2(ly) + ' Q' + cx + ' ' + f2(ly + (lid > .85 ? 1.8 : -.7)) + ' ' + (cx + 13) + ' ' + f2(ly));
        var bx = s === 'R' ? 62 : 138, fr = S['fr' + s] * (s === 'R' ? 9 : -9);
        N['br' + s].setAttribute('transform', 'translate(0 ' + f2(-6.5 * S['br' + s] + 2 * S['fr' + s]) + ') rotate(' + f2(fr) + ' ' + bx + ' 82)');
        N['wr' + s].setAttribute('opacity', f2(clamp(S['wr' + s], 0, 1)));
        N['fo' + s].setAttribute('opacity', f2(clamp(S['fo' + s], 0, 1)));
        var chx = s === 'R' ? 69 : 131, k = .6 + .45 * S['pf' + s];
        N['ch' + s].setAttribute('opacity', f2(clamp(S['pf' + s], 0, 1)));
        N['ch' + s].setAttribute('transform', 'translate(' + chx + ' 146) scale(' + f2(k) + ') translate(' + (-chx) + ' -146)');
        N['ma' + s].setAttribute('opacity', f2(clamp(S['ms' + s], 0, 1) * .5));
        N['hd' + s].setAttribute('opacity', f2(clamp(S['cv' + s], 0, 1)));
        N['sh' + s].setAttribute('transform', 'translate(0 ' + f2(-9 * S['sh' + s]) + ')');
        N['n' + s].setAttribute('rx', f2(Math.max(1, 3 + 1.3 * S.nos - 1.8 * S['fn' + s])));
        N['fn' + s].setAttribute('opacity', f2(clamp(S['fn' + s], 0, 1)));
      });
      N.exm.setAttribute('transform', 'translate(' + f2(100 + 72 * S.hx) + ' ' + f2(100 + 52 * S.hy) + ') rotate(' + f2(S.hr) + ') scale(' + f2(1 + S.hz) + ')');   // your hand (hr: the arm comes from the side or from above)
      N.ex.setAttribute('opacity', f2(clamp(S.ho, 0, 1) * .96)); N.hpath.setAttribute('opacity', f2(clamp(S.hp, 0, 1) * .5));
      N.scmL.setAttribute('opacity', f2(.18 + .72 * Math.max(0, -S.turn)));   // turning to the right uses the LEFT sternocleidomastoid
      N.scmR.setAttribute('opacity', f2(.18 + .72 * Math.max(0, S.turn)));
      N.head.setAttribute('transform', 'translate(' + f2(7 * S.turn) + ' ' + f2(4 * S.nod) + ')');
      var pr = S.prsR, pl = S.prsL, cR = S.coR, cL = S.coL, op = S.open, te = S.teeth, jaw = 6 * S.jaw, pm = Math.max(pr, pl);
      var xR = 84 - 2.5 * Math.max(0, cR) + 8.5 * pr + jaw * .5, yR = 154 - 5.5 * cR, xL = 116 + 2.5 * Math.max(0, cL) - 8.5 * pl + jaw * .5, yL = 154 - 5.5 * cL;
      var up = 151.5 - 1.5 * te - 1.4 * pm, lo = 156.5 + 17 * op + 3.5 * te + 1.6 * pm, mx = 100 + jaw;
      var P0 = 'M' + f2(xR) + ' ' + f2(yR), P2 = f2(xL) + ' ' + f2(yL);
      N.lips.setAttribute('d', P0 + ' Q100 ' + f2(up - 2) + ' ' + P2 + ' Q' + f2(mx) + ' ' + f2(lo + 1) + ' ' + f2(xR) + ' ' + f2(yR) + 'Z');
      var inner = P0 + ' Q100 ' + f2(up + 2.2) + ' ' + P2 + ' Q' + f2(mx) + ' ' + f2(lo - 2.6) + ' ' + f2(xR) + ' ' + f2(yR) + 'Z', io = clamp(op * 4 + te * 3, 0, 1);
      N.min.setAttribute('d', inner); N.mclip.setAttribute('d', inner); N.min.setAttribute('opacity', f2(io));
      N.seam.setAttribute('d', P0 + ' Q' + f2(100 + jaw * .5) + ' ' + f2(154.6 + 2 * Math.max(0, (cR + cL) / 2)) + ' ' + P2);
      N.seam.setAttribute('opacity', f2(1 - io));
      N.teeth.setAttribute('opacity', f2(te)); N.teeth.setAttribute('y', f2(up - .5));
      var tg = S.tg, tx = mx + 11 * S.tgx, ty = lo - 3 + 10 * tg;
      N.tg.setAttribute('opacity', tg > .03 ? '1' : '0');
      N.tge.setAttribute('cx', f2(tx)); N.tge.setAttribute('cy', f2(ty)); N.tge.setAttribute('rx', '8.6'); N.tge.setAttribute('ry', f2(3 + 8 * tg));
      N.tg.setAttribute('transform', 'rotate(' + f2(-16 * S.tgx) + ' ' + f2(tx) + ' ' + f2(lo - 3) + ')');
      if (P.xii) { var wx = tx + vx(P.xii) * 4.5; N.tgw.setAttribute('d', 'M' + f2(wx) + ' ' + f2(ty - 2) + ' q1.6 1.4 0 2.8 q-1.6 1.4 0 2.8 q1.6 1.4 0 2.8'); }
      N.tgw.setAttribute('opacity', S.fas ? '1' : '0');
      N.tgw.classList.toggle('sk-flick', !!S.fas);
    }
    var cur = pose('rest'), tok = 0, raf = 0, tmr = 0;
    function lerp(a, b, k) { var o = {}; FKEYS.forEach(function (x) { o[x] = a[x] + (b[x] - a[x]) * k; }); return o; }
    function go(to, ms, done, my) {
      var from = cur, t0 = 0;
      if (still() || !ms) { cur = to; draw(cur); if (done) done(); return; }
      function step(ts) {
        if (my !== tok) return;
        if (!t0) t0 = ts;
        var k = Math.min(1, (ts - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        cur = lerp(from, to, e); draw(cur);
        if (k < 1) raf = requestAnimationFrame(step); else if (done) done();
      }
      raf = requestAnimationFrame(step);
    }
    function seq(fr) {   // [[state, ms, hold], ...]
      var my = ++tok, i = 0;
      cancelAnimationFrame(raf); clearTimeout(tmr);
      (function next() {
        if (my !== tok || i >= fr.length) return;
        var f = fr[i++];
        go(f[0], f[1], function () { tmr = setTimeout(next, still() ? 0 : (f[2] || 0)); }, my);
      })();
    }
    function gz(x, y) { return pose('rest', { gxR: x, gxL: x, gyR: y, gyL: y }); }
    function gh(x, y, o, hp) { return pose('rest', { gxR: x, gxL: x, gyR: y, gyL: y, hx: x, hy: y, ho: o, hp: hp || 0 }); }   // the eyes follow your finger
    function blink(fl) {
      var r = pose('rest'), t = assign({}, r);
      if (!fl || fl.R !== false) t.lidR = 1;
      if (!fl || fl.L !== false) t.lidL = 1;
      seq([[t, 90, 70], [r, 170]]);
    }
    function talk(ms) {
      var n = Math.max(2, Math.round((ms || 1300) / 240)), fr = [], i;
      for (i = 0; i < n; i++) { fr.push([pose('rest', { open: .14 + (i % 3) * .05 }), 110, 15]); fr.push([pose('rest'), 105, 10]); }
      seq(fr);
    }
    function set(name) {
      var r = pose('rest');
      switch (name) {
        case 'rest': seq([[r, 320]]); return;
        case 'nod': seq([[pose('rest', { nod: 1 }), 200, 60], [r, 260]]); return;
        case 'sniff': seq([[pose('rest', { nos: 1 }), 220, 320], [r, 300]]); return;
        case 'swallow': seq([[pose('rest', { nod: .5 }), 220, 120], [r, 300]]); return;
        case 'hpattern': (function () {   // your finger traces an H; the eyes follow it (a palsied eye can't)
          var H = [[0, 0], [-1, 0], [-1, -1], [-1, 1], [-1, 0], [1, 0], [1, -1], [1, 1], [1, 0], [0, 0]], fr = [[gh(0, 0, 0, 0), 1, 0], [gh(0, 0, 1, 1), 300, 350]];
          H.forEach(function (p, i) { if (i) fr.push([gh(p[0], p[1], 1, 1), Math.abs(p[0] - H[i - 1][0]) > 1 ? 820 : 520, p[0] && p[1] ? 520 : 180]); });
          fr.push([r, 420]); seq(fr);
        })(); return;
        case 'nyst': seq([[gh(0, 0, 0), 1, 0], [gh(0, 0, 1), 260, 250], [gh(1, 0, 1), 560, 1400], [gh(-1, 0, 1), 950, 1400], [gh(0, 0, 1), 480, 120], [r, 400]]); return;
        case 'fieldsR': case 'fieldsL': (function () {   // your finger comes in from four directions; the patient keeps looking at your nose
          var k = name.slice(-1) === 'R' ? -1 : 1, fr = [];
          [[1.85 * k, 0, 1.25 * k, 0, k < 0 ? 90 : -90], [-1.7 * k, 0, -.95 * k, 0, k < 0 ? -90 : 90], [0, -2.1, 0, -1.25, 180], [0, 2.1, 0, 1.4, 0]].forEach(function (d) {
            fr.push([pose('rest', { hx: d[0], hy: d[1], ho: 0, hr: d[4] }), 1, 0], [pose('rest', { hx: d[0], hy: d[1], ho: 1, hr: d[4] }), 160, 0], [pose('rest', { hx: d[2], hy: d[3], ho: 1, hr: d[4] }), 780, 450]);
          });
          fr.push([pose('rest', { hx: 0, hy: 1.4, ho: 0 }), 260, 0], [r, 1]); seq(fr);   // your hand drops away where it is
        })(); return;
        case 'gazeL': seq([[pose('gazeL'), 420, 1400], [r, 400]]); return;
        case 'jawside': seq([[pose('rest', { jaw: -1, open: .1 }), 320, 260], [pose('rest', { jaw: 1, open: .1 }), 420, 260], [r, 320]]); return;
        case 'jawjerk': seq([[pose('rest', { open: .24 }), 260, 260], [pose('rest', { open: .15 }), 70, 0], [pose('rest', { open: .22 }), 130, 500], [r, 300]]); return;
        case 'tongueside': seq([[pose('tongue'), 300, 150], [pose('tongue', { tgx: -1 }), 320, 220], [pose('tongue', { tgx: 1 }), 420, 220], [pose('tongue'), 300, 200], [r, 380]]); return;
        case 'blink': blink(); return;
        case 'talk': talk(1300); return;
        case 'tight': case 'raise': case 'frown': case 'teeth': case 'purse': case 'puff': case 'clench': case 'shrug': case 'openr': case 'aah':
          seq([[pose(name), 380, 1700], [r, 420]]); return;
        case 'turnR': case 'turnL': seq([[pose(name), 420, 1500], [r, 420]]); return;
        case 'converge': seq([[gh(0, -.1, 0), 1, 0], [gh(0, -.1, 1), 280, 700], [pose('converge', { hx: 0, hy: .35, ho: 1, hz: .55 }), 750, 1500], [r, 450]]); return;
        case 'tongue': seq([[pose('tongue'), 380, 2400], [r, 400]]); return;
      }
      seq([[pose(name), 380, 0]]);
    }
    function hots(list) { N.hots.innerHTML = hotHtml(list, function (reg, s) { return fpt(reg, s); }); }
    draw(cur);
    return {
      kind: 'face', svg: svg, set: set, blink: blink, talk: talk, hots: hots, pt: fpt,
      hold: function (h) { HOLD = {}; if (h.closed) HOLD.lidR = HOLD.lidL = 1; if (h.cover) HOLD[(h.shut ? 'lid' : 'cv') + h.cover] = 1; if (h.nos) HOLD['fn' + h.nos] = 1; },
      touch: function (reg, s, col) { var p = fpt(reg, s); if (p) ripple(N.fx, p[0], p[1], col); },
      mark: function (reg, s, v, m) { var p = fpt(reg, s); if (p) addMark(N.marks, p, reg + s + (m || ''), v, m); },
      destroy: function () { tok++; cancelAnimationFrame(raf); clearTimeout(tmr); }
    };
  }

  /* ================= the body ================= */
  var BPT = { head: [100, 40], shoulder: [66, 87], arm: [59, 118], elbow: [53, 150], forearm: [49, 180], wrist: [46, 206], hand: [44, 222], finger: [44, 241], chest: [84, 104], abdomen: [88, 166], hip: [72, 198], ithigh: [95, 232], thigh: [79, 254], knee: [82, 300], shin: [81, 342], ankle: [80, 381], foot: [80, 396], toe: [87, 408] };
  function bpt(reg, s) { var p = BPT[reg]; if (!p) return null; if (reg === 'head') return p; return s === 'L' ? [200 - p[0], p[1]] : p; }
  function limbs(w, side, P) {   // one side, drawn as the patient's right (the left is mirrored)
    function st(d, wd, c, extra) { return '<path d="' + d + '" stroke="' + c + '" stroke-width="' + wd + '" stroke-linecap="round" fill="none"' + (extra || '') + '/>'; }
    var trem = P.tremor === side ? ' sk-trem' : '';
    var fas = P.fasc && P.fasc['leg' + side] ? '<g class="sk-fasc" stroke="#9c5a3f" stroke-width="1.1" fill="none" stroke-linecap="round"><path d="M77 236 q3 -2 6 0"/><path d="M83 262 q3 -2 6 0"/><path d="M76 284 q3 -2 6 0"/><path d="M78 328 q3 -2 6 0"/><path d="M83 352 q3 -2 6 0"/></g>' : '';
    return '<g class="sk-leg">' + st('M86 204 Q83 252 82 300', w.th, SKIN2) + st('M84 212 Q81 252 80 294', w.th * .42, SKIN, ' opacity=".55"') +
        st('M82 300 Q81 342 80 383', w.sh, SKIN2) + st('M80 306 Q79 342 79 378', w.sh * .38, SKIN, ' opacity=".5"') +
        '<ellipse cx="82" cy="300" rx="' + f2(w.th * .34) + '" ry="5.5" fill="' + SKIN3 + '" opacity=".3"/>' +
        '<path d="M73 383 Q70 397 75 405 Q84 412 94 407 Q96 398 88 383 Z" fill="' + SKIN2 + '"/>' + fas + '</g>' +
      '<g class="sk-arm">' + st('M66 86 Q58 118 53 150', w.ua, SKIN2) + st('M64 92 Q57 118 54 144', w.ua * .4, SKIN, ' opacity=".5"') +
        st('M53 150 Q49 182 46 207', w.fa, SKIN2) +
        '<path class="sk-hand' + trem + '" d="M40 208 Q35 221 37 236 Q39 249 45 249 Q51 247 51 234 Q53 220 51 208 Z" fill="' + SKIN2 + '"/></g>';
  }
  function bodySvg(P, sex, wR, wL) {
    var f = sex === 'f';
    var torso = f ? 'M67 80 Q100 72 133 80 Q137 104 130 132 Q124 162 134 205 L66 205 Q76 162 70 132 Q63 104 67 80Z' : 'M64 80 Q100 71 136 80 Q140 104 134 132 Q130 166 131 205 L69 205 Q70 166 66 132 Q60 104 64 80Z';
    var sleeve = function (w) { return '<path d="M66 86 Q58 118 53 150" stroke="#3b6fa8" stroke-width="' + (w.ua + 5) + '" stroke-linecap="round" fill="none"/><path d="M53 150 Q49 182 46 205" stroke="#3b6fa8" stroke-width="' + (w.fa + 5) + '" stroke-linecap="round" fill="none"/>'; };
    var trous = function (w) { return '<path d="M86 202 Q83 252 82 300" stroke="#2f3748" stroke-width="' + (w.th + 6) + '" stroke-linecap="round" fill="none"/><path d="M82 300 Q81 342 80 380" stroke="#2f3748" stroke-width="' + (w.sh + 6) + '" stroke-linecap="round" fill="none"/>'; };
    var hair = f ? '<path d="M78 44 Q76 16 100 16 Q124 16 122 44 Q126 64 118 72 L114 50 Q112 30 100 30 Q88 30 86 50 L82 72 Q74 64 78 44Z" fill="' + HAIR + '"/>' : '<path d="M80 38 Q80 17 100 17 Q120 17 120 38 Q114 27 100 27 Q86 27 80 38Z" fill="' + HAIR + '"/>';
    return '<svg class="sk-svg sk-body" viewBox="0 0 200 420" aria-hidden="true"><defs>' +
      '<linearGradient id="skTor" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + SKIN2 + '"/><stop offset=".5" stop-color="' + SKIN + '"/><stop offset="1" stop-color="' + SKIN2 + '"/></linearGradient>' +
      '<radialGradient id="skHd" cx="50%" cy="40%" r="65%"><stop offset="0" stop-color="#f5caa7"/><stop offset="1" stop-color="' + SKIN2 + '"/></radialGradient></defs>' +
      '<g class="sk-R">' + limbs(wR, 'R', P).split('<g class="sk-arm">')[0] + '</g><g class="sk-L">' + mir(limbs(wL, 'L', P).split('<g class="sk-arm">')[0]) + '</g>' +
      '<path d="M68 196 L132 196 L136 252 L105 254 L100 226 L95 254 L64 252 Z" fill="' + CLOTH + '"/>' +
      '<path d="' + torso + '" fill="url(#skTor)"/><ellipse cx="100" cy="170" rx="1.8" ry="2.4" fill="' + SKIN3 + '"/>' +
      '<path d="M78 82 L88 80 Q100 98 112 80 L122 82 Q126 104 126 140 Q126 176 127 199 L73 199 Q74 176 74 140 Q74 104 78 82Z" fill="#e4eaf1" stroke="#c3ccd8" stroke-width=".8" class="sk-vest"/>' +
      '<g class="sk-R">' + '<g class="sk-arm">' + limbs(wR, 'R', P).split('<g class="sk-arm">')[1] + '</g><g class="sk-L">' + mir('<g class="sk-arm">' + limbs(wL, 'L', P).split('<g class="sk-arm">')[1]) + '</g>' +
      '<g class="sk-cloth"><path d="' + torso + '" fill="#3b6fa8"/><path d="M88 80 Q100 92 112 80" fill="none" stroke="#28507e" stroke-width="2"/>' + sleeve(wR) + mir(sleeve(wL)) +
        '<rect x="68" y="196" width="64" height="9" rx="2" fill="#262d3b"/>' + trous(wR) + mir(trous(wL)) + '</g>' +
      '<rect x="92" y="54" width="16" height="22" fill="' + SKIN2 + '"/><circle cx="100" cy="40" r="20" fill="url(#skHd)"/>' + hair +
      '<g class="sk-bo"><circle cx="93" cy="41" r="1.7" fill="' + HAIR + '"/><circle cx="107" cy="41" r="1.7" fill="' + HAIR + '"/></g><path class="sk-bc" d="M90.4 40.6 Q93 42.8 95.6 40.6 M104.4 40.6 Q107 42.8 109.6 40.6" stroke="' + HAIR + '" stroke-width="1.3" stroke-linecap="round" fill="none" opacity="0"/><path d="M90 36 Q93 34 96 36 M104 36 Q107 34 110 36" stroke="' + HAIR + '" stroke-width="1.2" fill="none"/>' +
      '<path d="M99 43 Q98 47 100 48" stroke="' + LINE + '" stroke-width="1" fill="none"/><path d="M95 51 Q100 54 105 51" stroke="#a5484c" stroke-width="1.4" fill="none" stroke-linecap="round"/>' +
      '<g class="sk-glow"></g><g class="sk-marks"></g><g class="sk-fx"></g><g class="sk-hots"></g></svg>';
  }
  function Body(host, P, sex) {
    P = P || {};
    function w(s) {
      var th = 26, sh = 18, ua = 17, fa = 13, wa = P.waste || {};
      if (wa['leg' + s]) { th = 18; sh = 12; }
      if (wa['arm' + s]) { ua = 12; fa = 10; }
      if (wa.prox) { th = 22; ua = 14; }
      return { th: th, sh: sh, ua: ua, fa: fa };
    }
    host.innerHTML = bodySvg(P, sex, w('R'), w('L'));
    var svg = host.querySelector('svg');
    function q(c) { return svg.querySelector(c); }
    var N = { cloth: q('.sk-cloth'), glow: q('.sk-glow'), marks: q('.sk-marks'), fx: q('.sk-fx'), hots: q('.sk-hots') };
    function glow(regs) {
      regs.forEach(function (r) { ['R', 'L'].forEach(function (s) { var p = bpt(r, s); if (p) ripple(N.glow, p[0], p[1], '#7fe3ff'); }); });
    }
    return {
      kind: 'body', svg: svg, pt: bpt,
      set: function (name) {
        if (name === 'expose') { N.cloth.classList.add('off'); return; }
        if (name === 'inspect-arm') glow(['shoulder', 'arm', 'forearm', 'hand']);
        if (name === 'inspect-leg') glow(['thigh', 'shin', 'foot']);
        if (name === 'watch') glow(['hand']);
      },
      exposed: function () { return N.cloth.classList.contains('off'); },
      hold: function (h) { var c = !!(h && h.closed), o = q('.sk-bo'), k = q('.sk-bc'); if (o) o.setAttribute('opacity', c ? '0' : '1'); if (k) k.setAttribute('opacity', c ? '1' : '0'); },   // eyes closed stay closed
      hots: function (list) { N.hots.innerHTML = hotHtml(list, bpt); },
      touch: function (reg, s, col) { var p = bpt(reg, s); if (p) ripple(N.fx, p[0], p[1], col); },
      mark: function (reg, s, v, m) { var p = bpt(reg, s); if (p) addMark(N.marks, p, reg + s + (m || ''), v, m); },
      destroy: function () {}
    };
  }

  /* ================= close-ups ================= */
  var INS = {};
  var FORK = '<rect x="-1.6" y="-14" width="3.2" height="15" rx="1.6" fill="#cfd8e3"/><path d="M-5.5 -13 Q0 -8 5.5 -13 M-5.5 -13 L-5.5 -40 M5.5 -13 L5.5 -40" stroke="#cfd8e3" stroke-width="3" fill="none" stroke-linecap="round"/>';
  var HAMMER = '<path d="M0 0 L22 -30" stroke="#cfd8e3" stroke-width="2.4" stroke-linecap="round"/><rect x="-7" y="-4" width="14" height="8" rx="4" fill="#e2574c" transform="rotate(-36)"/>';
  function label(t, y) {   // one line, or two when long, always inside the 160-wide picture
    var lines = [t], fs = 8.4;
    if (t.length > 34) {
      var mid = Math.floor(t.length / 2), i = t.lastIndexOf(' ', mid), j = t.indexOf(' ', mid), k = i < 0 || (j >= 0 && j - mid < mid - i) ? j : i;
      if (k > 0) { lines = [t.slice(0, k), t.slice(k + 1)]; fs = 7.4; }
    }
    return '<text class="sk-lb" x="80" y="' + (y || 106) + '" text-anchor="middle" font-size="' + fs + '" font-weight="700" fill="#ffd76a">' + lines.map(function (l, n) {
      return '<tspan x="80" dy="' + (n ? 8.2 : lines.length > 1 && (y || 106) > 40 ? -7 : 0) + '"' + (l.length > (lines.length > 1 ? 42 : 36) ? ' textLength="152" lengthAdjust="spacingAndGlyphs"' : '') + '>' + l + '</tspan>';
    }).join('') + '</text>';
  }
  function trace(path, ms, delay) {
    if (!path || !path.getTotalLength) return;
    var L = path.getTotalLength();
    path.style.strokeDasharray = L; path.style.strokeDashoffset = L;
    anim(path, [{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: ms, delay: delay || 0, fill: 'forwards', easing: 'linear' });
  }
  INS.snellen = function (sp) {
    var L = ['E', 'F P', 'T O Z', 'L P E D', 'P E C F D', 'E D F C Z P', 'F E L O P Z D', 'D E F P O T E C'], Z = [18, 14, 11.5, 9.5, 8, 6.8, 5.8, 5], y = 5, n = sp.line == null ? 7 : sp.line;
    var h = '<rect x="38" y="2" width="84" height="106" rx="3" fill="#f7f6f0" stroke="#c9c6bb"/>';
    L.forEach(function (t, i) { y += Z[i] + 2.3; h += '<text class="sk-sn" x="80" y="' + y.toFixed(1) + '" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="' + Z[i] + '" letter-spacing=".8" fill="' + (i < n ? '#151a22' : '#c3c6cc') + '">' + t + '</text>'; });
    h += '<text x="128" y="60" font-size="10" font-weight="800" fill="#ffd76a">' + (n >= 7 ? '6/6' : '6/24') + '</text>';
    return { t: 'Snellen chart at 6 m', svg: h, run: function (svg) { var tx = svg.querySelectorAll('.sk-sn'); for (var i = 0; i < tx.length && i < n; i++) anim(tx[i], [{ opacity: .1 }, { opacity: 1 }], { duration: 280, delay: 220 * i, fill: 'backwards' }); } };
  };
  INS.fundus = function () {
    var h = '<defs><radialGradient id="skFg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#f28d4e"/><stop offset=".72" stop-color="#c9432a"/><stop offset="1" stop-color="#4d100a"/></radialGradient>' +
      '<radialGradient id="skDisc"><stop offset="0" stop-color="#fff4d6"/><stop offset=".5" stop-color="#ffe0a3"/><stop offset="1" stop-color="#f0b073"/></radialGradient></defs>' +
      '<circle cx="80" cy="55" r="51" fill="url(#skFg)"/>' +
      '<g fill="none" stroke-linecap="round"><path d="M57 49 Q68 26 102 16" stroke="#7d1313" stroke-width="2.7"/><path d="M58 61 Q70 84 106 94" stroke="#7d1313" stroke-width="2.7"/><path d="M55 49 Q48 30 34 20" stroke="#7d1313" stroke-width="2.3"/><path d="M55 61 Q46 80 34 90" stroke="#7d1313" stroke-width="2.3"/>' +
      '<path d="M60 50 Q74 32 112 26" stroke="#d9442e" stroke-width="1.6"/><path d="M60 60 Q76 78 114 84" stroke="#d9442e" stroke-width="1.6"/><path d="M53 51 Q44 36 30 30" stroke="#d9442e" stroke-width="1.4"/><path d="M53 59 Q42 74 30 80" stroke="#d9442e" stroke-width="1.4"/></g>' +
      '<circle cx="57" cy="55" r="10" fill="url(#skDisc)"/><circle cx="57.5" cy="55" r="3.4" fill="#fffaf0"/>' +
      '<circle cx="101" cy="57" r="8" fill="#7d1d12" opacity=".5"/><circle cx="101" cy="57" r="1.7" fill="#f6c48d" opacity=".8"/>' +
      '<g font-size="6.5" fill="#fff" font-weight="700"><text x="44" y="74">disc</text><text x="93" y="74">macula</text></g>';
    return { t: 'Fundus', svg: h, run: function (svg) { anim(svg.querySelector('circle'), [{ opacity: .2 }, { opacity: 1 }], { duration: 600 }); } };
  };
  INS.pupil = function (sp) {
    function eye(s, cx) {
      var big = sp.big === s;
      return '<ellipse cx="' + cx + '" cy="52" rx="27" ry="15" fill="#fbfaf6" stroke="#a5644a" stroke-width="1.2"/><circle cx="' + cx + '" cy="52" r="10.5" fill="#5d4128"/>' +
        '<circle class="sk-pp" data-s="' + s + '" cx="' + cx + '" cy="52" r="' + (big ? 7.2 : 4.8) + '" fill="#0b0b0b"/><circle cx="' + (cx + 3) + '" cy="48.5" r="1.6" fill="#fff" opacity=".85"/>' +
        '<text x="' + cx + '" y="80" text-anchor="middle" font-size="8" fill="#a9d6e6">' + (s === 'R' ? 'Right' : 'Left') + '</text>';
    }
    var lit = sp.lit || 'R', x0 = lit === 'R' ? 2 : 158, x1 = lit === 'R' ? 24 : 136;
    var torch = '<rect x="' + (lit === 'R' ? -14 : 160) + '" y="49" width="16" height="6" rx="2" fill="#cfd8e3"/>';
    var beam = '<path class="sk-beam" d="M' + x0 + ' 52 L' + x1 + ' 42 L' + x1 + ' 62 Z" fill="#fff3b0" opacity="0"/>';
    var res = function (s) { return sp.big === s || sp[s] === false ? 'stays large' : 'constricts'; };
    return { t: 'Pupils · light in the ' + sideW(lit) + ' eye', svg: eye('R', 50) + eye('L', 110) + beam + torch + label('Right ' + res('R') + ' · left ' + res('L'), 100),
      run: function (svg) {
        anim(svg.querySelector('.sk-beam'), [{ opacity: 0 }, { opacity: .85, offset: .12 }, { opacity: .85, offset: .88 }, { opacity: 0 }], { duration: 2600, fill: 'forwards' });
        ['R', 'L'].forEach(function (s) { if (sp.big === s || sp[s] === false) return; anim(fb(svg.querySelector('.sk-pp[data-s="' + s + '"]')), [{ transform: 'scale(1)' }, { transform: 'scale(.42)' }], { duration: 520, delay: 420, fill: 'forwards', easing: 'ease-out' }); });
      } };
  };
  INS.rinne = function (sp) {
    var bc = !!sp.bc, h = '<path d="M16 110 Q6 70 24 40 Q44 8 86 10 Q124 12 138 42 Q146 60 141 74 Q152 84 145 92 Q138 96 137 110 Z" fill="' + SKIN + '"/>' +
      '<path d="M16 110 Q6 70 24 40 Q44 8 86 10 Q104 11 116 18 Q80 20 60 40 Q40 64 44 110Z" fill="' + HAIR + '" opacity=".9"/>' +
      '<path d="M66 40 Q55 42 55 56 Q55 72 66 77 Q75 79 77 70 Q72 66 74 58 Q78 44 66 40Z" fill="' + SKIN2 + '" stroke="' + LINE + '" stroke-width="1"/><circle cx="70" cy="58" r="2.4" fill="#6f3a28"/>' +
      '<circle cx="54" cy="82" r="4" fill="' + SKIN3 + '" opacity=".6"/>' +
      '<g class="sk-wb" fill="none" stroke="#7fe3ff" stroke-width="1.6" stroke-linecap="round" opacity="0"><path d="M40 74 Q35 82 40 90"/><path d="M34 70 Q27 82 34 94"/></g>' +
      '<g class="sk-wa" fill="none" stroke="#7fe3ff" stroke-width="1.6" stroke-linecap="round" opacity="0"><path d="M100 50 Q106 58 100 66"/><path d="M106 46 Q114 58 106 70"/></g>' +
      '<g class="sk-fk">' + FORK + '</g>' + '<g opacity="0" class="sk-lbg">' + label(bc ? 'BC > AC: Rinne negative (conductive)' : 'AC > BC: Rinne positive') + '</g>';
    return { t: 'Rinne · ' + sideW(sp.s || 'R') + ' ear', svg: h, run: function (svg) {
      var fk = vb(svg.querySelector('.sk-fk'), 0, 0);
      anim(fk, [{ transform: 'translate(54px,86px)', offset: 0 }, { transform: 'translate(54px,86px)', offset: .42 }, { transform: 'translate(92px,78px)', offset: .55 }, { transform: 'translate(92px,78px)', offset: 1 }], { duration: 3800, fill: 'forwards' });
      anim(svg.querySelector('.sk-wb'), [{ opacity: 0 }, { opacity: bc ? 1 : .45, offset: .1 }, { opacity: bc ? .6 : .2, offset: .3 }, { opacity: 0, offset: .42 }, { opacity: 0 }], { duration: 3800, fill: 'forwards' });
      anim(svg.querySelector('.sk-wa'), [{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: bc ? .3 : 1, offset: .65 }, { opacity: bc ? .1 : .7, offset: .9 }, { opacity: bc ? .05 : .5 }], { duration: 3800, fill: 'forwards' });
      anim(svg.querySelector('.sk-lbg'), [{ opacity: 0 }, { opacity: 0, offset: .7 }, { opacity: 1 }], { duration: 3800, fill: 'forwards' });
    } };
  };
  INS.weber = function (sp) {
    var to = sp.to || '', h = '<ellipse cx="80" cy="60" rx="33" ry="38" fill="' + SKIN + '"/><ellipse cx="46" cy="62" rx="6" ry="11" fill="' + SKIN2 + '"/><ellipse cx="114" cy="62" rx="6" ry="11" fill="' + SKIN2 + '"/>' +
      '<path d="M47 50 Q50 20 80 20 Q110 20 113 50 Q106 32 80 32 Q54 32 47 50Z" fill="' + HAIR + '"/><circle cx="68" cy="60" r="2" fill="' + HAIR + '"/><circle cx="92" cy="60" r="2" fill="' + HAIR + '"/><path d="M72 82 Q80 86 88 82" stroke="#a5484c" stroke-width="1.6" fill="none"/>' +
      '<g transform="translate(80 40)">' + FORK + '</g>';
    ['R', 'L'].forEach(function (s) {
      var dir = s === 'R' ? -1 : 1, strong = !to || to === s;
      for (var i = 0; i < 3; i++) h += '<circle class="sk-wd" data-s="' + s + '" data-i="' + i + '" cx="80" cy="44" r="' + (strong ? 2.4 : 1.4) + '" fill="#7fe3ff" opacity="' + (strong ? 1 : .35) + '" data-dx="' + (dir * 30) + '"/>';
    });
    h += label(to ? 'Louder in the ' + sideW(to) + ' ear' : 'Heard in the middle (equal)');
    return { t: 'Weber · fork on the forehead', svg: h, run: function (svg) {
      Array.prototype.forEach.call(svg.querySelectorAll('.sk-wd'), function (c) {
        var dx = +c.getAttribute('data-dx'), i = +c.getAttribute('data-i');
        anim(c, [{ transform: 'translate(0,0)', opacity: 0 }, { opacity: c.getAttribute('opacity'), offset: .2 }, { transform: 'translate(' + dx + 'px,16px)', opacity: 0 }], { duration: 1400, delay: i * 450, iterations: 3, easing: 'ease-out' });
      });
    } };
  };
  var AMP = [0, 5, 13, 22, 26, 26];
  var TONEN = { normal: 'Normal tone: smooth', spastic: 'Catch, then it gives: spastic', lead: 'Stiff the whole way: lead-pipe', cog: 'Jerky, ratchet-like: cogwheel', low: 'Floppy: low tone' };
  function bars(g) { var h = '<g transform="translate(112 86)">'; for (var i = 0; i < 5; i++) h += '<rect x="' + i * 8 + '" y="0" width="6" height="8" rx="1.5" fill="' + (i < g ? '#ffd76a' : 'rgba(127,227,255,.18)') + '"/>'; return h + '<text x="20" y="18" text-anchor="middle" font-size="7.5" fill="#ffd76a" font-weight="800">MRC ' + g + '/5</text></g>'; }
  INS.arm = function (sp) {
    var mode = sp.mode || 'reflex', g = sp.g == null ? 2 : sp.g, w = sp.w || 'bic', q = sp.q || 'normal';
    var TP = { bic: [76, 60], tri: [64, 74], br: [112, 70] }[w] || [76, 60];
    var h = '<rect x="0" y="6" width="14" height="96" rx="5" fill="#3b6fa8" opacity=".55"/>' +
      '<path d="M18 24 L70 64" stroke="' + SKIN2 + '" stroke-width="17" stroke-linecap="round"/><circle cx="70" cy="66" r="8.5" fill="' + SKIN2 + '"/>' +
      '<g class="sk-fa"><path d="M70 66 L124 66" stroke="' + SKIN2 + '" stroke-width="12" stroke-linecap="round"/><ellipse cx="135" cy="66" rx="11" ry="7" fill="' + SKIN2 + '"/>' +
      (mode !== 'reflex' ? '<ellipse cx="' + (mode === 'power' ? 116 : 134) + '" cy="' + (mode === 'power' ? 56 : 75) + '" rx="9" ry="5" fill="#f0c9a8" stroke="#a86a4d" stroke-width=".8"/>' : '') + '</g>' +
      (mode === 'reflex' ? (w === 'bic' ? '<ellipse cx="' + TP[0] + '" cy="' + TP[1] + '" rx="5" ry="3.4" fill="#f0c9a8" stroke="#a86a4d" stroke-width=".8"/>' : '') + '<g class="sk-hm">' + HAMMER + '</g>' : '');
    var t = mode === 'reflex' ? { bic: 'Biceps (C5,6)', tri: 'Triceps (C6,7)', br: 'Brachioradialis (C5,6)' }[w] + ' reflex' : mode === 'tone' ? 'Tone · arm' : 'Power · elbow flexion';
    var lb = mode === 'reflex' ? ['Absent (0)', 'Reduced (1+)', 'Normal (2+)', 'Brisk (3+)', 'Brisk + clonus (4+)', 'Sustained clonus (5+)'][g] : mode === 'tone' ? TONEN[q] : '';
    h += (mode === 'power' ? bars(g) : label(lb));
    return { t: t, svg: h, run: function (svg) {
      var fa = vb(svg.querySelector('.sk-fa'), 70, 66), sg = w === 'tri' ? 1 : -1, d = 1700, fr;
      if (mode === 'reflex') {
        var hm = vb(svg.querySelector('.sk-hm'), 0, 0), a = AMP[g] * sg;
        anim(hm, [{ transform: 'translate(' + (TP[0] + 10) + 'px,' + (TP[1] - 18) + 'px)' }, { transform: 'translate(' + TP[0] + 'px,' + TP[1] + 'px)', offset: .3 }, { transform: 'translate(' + (TP[0] + 10) + 'px,' + (TP[1] - 18) + 'px)', offset: .5 }, { transform: 'translate(' + (TP[0] + 10) + 'px,' + (TP[1] - 18) + 'px)' }], { duration: d, iterations: 2, fill: 'forwards' });
        fr = [{ transform: rot(0) }, { transform: rot(0), offset: .3 }, { transform: rot(a), offset: .42 }, { transform: rot(0), offset: .62 }];
        if (g >= 4) fr.push({ transform: rot(a * .5), offset: .72 }, { transform: rot(0), offset: .82 });
        fr.push({ transform: rot(0) });
        anim(fa, fr, { duration: d, iterations: 2 });
      } else if (mode === 'tone') {
        var F = {
          normal: [[0, 0], [-50, .25], [0, .5], [-50, .75], [0, 1]],
          spastic: [[0, 0], [-16, .14], [-19, .4], [-56, .47], [0, .8], [0, 1]],
          lead: [[0, 0], [-38, .5], [0, 1]],
          cog: [[0, 0], [-7, .08], [-7, .14], [-15, .22], [-15, .28], [-23, .36], [-23, .42], [-31, .5], [-31, .56], [-39, .64], [0, 1]],
          low: [[0, 0], [-62, .35], [8, .55], [-9, .7], [0, .85], [0, 1]]
        }[q] || [[0, 0], [-50, .5], [0, 1]];
        anim(fa, F.map(function (k) { return { transform: rot(k[0]), offset: k[1] }; }), { duration: q === 'lead' || q === 'cog' ? 3200 : 2600, iterations: 2, easing: q === 'cog' || q === 'lead' ? 'linear' : 'ease-in-out' });
      } else {
        var up = -32 * Math.min(1, g / 4);
        anim(fa, [{ transform: rot(0) }, { transform: rot(up), offset: .35 }, { transform: rot(g < 5 ? up * .7 : up), offset: .6 }, { transform: rot(g < 5 ? up * .4 : up), offset: .8 }, { transform: rot(0) }], { duration: 2400, iterations: 2 });
      }
    } };
  };
  INS.leg = function (sp) {
    var mode = sp.mode || 'reflex', g = sp.g == null ? 2 : sp.g, q = sp.q || 'normal', h;
    if (mode === 'tone') {   // lying flat: lift the knee quickly; the heel should stay on the bed
      h = '<rect x="0" y="80" width="160" height="6" rx="3" fill="rgba(127,227,255,.25)"/><rect x="0" y="60" width="16" height="20" rx="5" fill="' + CLOTH + '"/>' +
        '<g class="sk-th"><path d="M14 70 L74 70" stroke="' + SKIN2 + '" stroke-width="17" stroke-linecap="round"/><circle cx="76" cy="70" r="8.5" fill="' + SKIN2 + '"/>' +
        '<g class="sk-sh"><path d="M76 70 L132 72" stroke="' + SKIN2 + '" stroke-width="12" stroke-linecap="round"/><path d="M132 64 Q144 66 146 74 Q140 80 130 78 Z" fill="' + SKIN2 + '"/></g></g>' +
        '<ellipse cx="74" cy="58" rx="8" ry="4.5" fill="#f0c9a8" stroke="#a86a4d" stroke-width=".8" class="sk-exh"/>' + label(q === 'normal' || q === 'low' ? 'Heel stays on the bed: ' + (q === 'low' ? 'floppy' : 'normal') : 'Heel lifts with the knee: increased tone', 104);
      return { t: 'Tone · lift the knee quickly', svg: h, run: function (svg) {
        var th = vb(svg.querySelector('.sk-th'), 14, 70), sh = vb(svg.querySelector('.sk-sh'), 76, 70), ex = vb(svg.querySelector('.sk-exh'), 0, 0);
        var rel = q === 'normal' || q === 'low' ? 52 : q === 'spastic' ? 10 : 16;
        anim(th, [{ transform: rot(0) }, { transform: rot(-25), offset: .3 }, { transform: rot(-25), offset: .6 }, { transform: rot(0), offset: .85 }, { transform: rot(0) }], { duration: 2600, iterations: 2 });
        anim(sh, [{ transform: rot(0) }, { transform: rot(rel), offset: .3 }, { transform: rot(rel), offset: .6 }, { transform: rot(0), offset: .85 }, { transform: rot(0) }], { duration: 2600, iterations: 2 });
        anim(ex, [{ transform: 'translate(0,0)' }, { transform: 'translate(-6px,-26px)', offset: .3 }, { transform: 'translate(-6px,-26px)', offset: .6 }, { transform: 'translate(0,0)', offset: .85 }, { transform: 'translate(0,0)' }], { duration: 2600, iterations: 2 });
      } };
    }
    h = '<rect x="0" y="54" width="92" height="7" rx="3" fill="rgba(127,227,255,.25)"/><rect x="0" y="22" width="14" height="32" rx="5" fill="' + CLOTH + '"/>' +
      '<path d="M12 42 L78 46" stroke="' + SKIN2 + '" stroke-width="18" stroke-linecap="round"/><circle cx="80" cy="47" r="9" fill="' + SKIN2 + '"/><ellipse cx="84" cy="44" rx="5" ry="6" fill="' + SKIN3 + '" opacity=".35"/>' +
      '<g class="sk-sh"><path d="M80 47 L84 96" stroke="' + SKIN2 + '" stroke-width="13" stroke-linecap="round"/><path d="M78 96 Q96 94 102 100 Q98 106 80 104 Z" fill="' + SKIN2 + '"/>' +
      (mode === 'power' ? '<ellipse cx="92" cy="88" rx="5" ry="8" fill="#f0c9a8" stroke="#a86a4d" stroke-width=".8"/>' : '') + '</g>' +
      (mode === 'reflex' ? '<g class="sk-hm">' + HAMMER + '</g>' + label(['Absent (0)', 'Reduced (1+)', 'Normal (2+)', 'Brisk (3+)', 'Brisk + clonus (4+)', 'Sustained clonus (5+)'][g]) : bars(g));
    return { t: mode === 'reflex' ? 'Knee (patellar) reflex · L3,4' : 'Power · knee extension', svg: h, run: function (svg) {
      var sh = vb(svg.querySelector('.sk-sh'), 80, 47);
      if (mode === 'reflex') {
        var hm = vb(svg.querySelector('.sk-hm'), 0, 0), a = -(AMP[g] + (g ? 4 : 0));
        anim(hm, [{ transform: 'translate(98px,44px)' }, { transform: 'translate(87px,58px)', offset: .3 }, { transform: 'translate(98px,44px)', offset: .5 }, { transform: 'translate(98px,44px)' }], { duration: 1700, iterations: 2 });
        var fr = [{ transform: rot(0) }, { transform: rot(0), offset: .3 }, { transform: rot(a), offset: .42 }, { transform: rot(0), offset: .62 }];
        if (g >= 4) fr.push({ transform: rot(a * .5), offset: .72 }, { transform: rot(0), offset: .82 });
        fr.push({ transform: rot(0) });
        anim(sh, fr, { duration: 1700, iterations: 2 });
      } else {
        var up = -55 * Math.min(1, g / 4);
        anim(sh, [{ transform: rot(0) }, { transform: rot(up), offset: .35 }, { transform: rot(g < 5 ? up * .6 : up), offset: .65 }, { transform: rot(0) }], { duration: 2400, iterations: 2 });
      }
    } };
  };
  function footSide(fing) {
    if (fing) return '<rect x="20" y="44" width="80" height="34" rx="12" fill="' + SKIN2 + '"/><path d="M26 44 Q20 30 34 26 L52 40Z" fill="' + SKIN2 + '"/>' +
      '<g class="sk-toe"><rect x="94" y="49" width="48" height="12" rx="6" fill="' + SKIN2 + '"/><path d="M116 52 L116 58 M130 52 L130 58" stroke="' + LINE + '" stroke-width=".8" opacity=".6"/></g>' +
      '<ellipse class="sk-pinch" cx="120" cy="47" rx="6" ry="3" fill="#f0c9a8" stroke="#a86a4d" stroke-width=".8"/><ellipse cx="120" cy="63" rx="6" ry="3" fill="#f0c9a8" stroke="#a86a4d" stroke-width=".8"/>';
    return '<path d="M52 0 L52 66" stroke="' + SKIN2 + '" stroke-width="15" stroke-linecap="round"/><path d="M44 54 Q38 60 40 70" stroke="' + SKIN3 + '" stroke-width="3" fill="none" opacity=".5"/>' +
      '<g class="sk-ft"><path d="M44 62 Q38 80 50 86 L104 90 Q110 90 110 84 Q108 76 100 74 L62 66 Z" fill="' + SKIN2 + '"/>' +
      '<g class="sk-toe"><path d="M100 74 Q120 74 126 81 Q124 89 106 90 Z" fill="' + SKIN2 + '"/><path d="M118 76 Q124 78 125 81" stroke="#f3d6c2" stroke-width="2" fill="none"/></g></g>';
  }
  INS.foot = function (sp) {
    var mode = sp.mode || 'reflex', g = sp.g == null ? 2 : sp.g, h = footSide(sp.finger), t, lb;
    if (mode === 'reflex') { h += '<g class="sk-hm">' + HAMMER + '</g>'; t = 'Ankle (Achilles) reflex · S1'; lb = ['Absent (0)', 'Reduced (1+)', 'Normal (2+)', 'Brisk (3+)', 'Brisk + clonus (4+)', 'Sustained clonus (5+)'][g]; }
    else if (mode === 'clonus') { h += '<ellipse class="sk-exh" cx="96" cy="96" rx="10" ry="5" fill="#f0c9a8" stroke="#a86a4d" stroke-width=".8"/>'; t = 'Ankle clonus'; lb = sp.beats ? sp.beats + ' beats' + (sp.beats > 3 ? ': abnormal' : '') : 'No clonus'; }
    else { t = 'Joint position · ' + (sp.finger ? 'index finger (MCP)' : 'big toe (MTP)'); lb = 'Moved ' + (sp.dir || 'up') + (sp.said ? ' · patient says "' + sp.said + '"' : ''); }
    h += label(lb);
    return { t: t, svg: h, run: function (svg) {
      var ft = vb(svg.querySelector('.sk-ft'), 52, 70), toe = vb(svg.querySelector('.sk-toe'), sp.finger ? 96 : 102, sp.finger ? 55 : 82);
      if (mode === 'reflex') {
        var hm = vb(svg.querySelector('.sk-hm'), 0, 0), a = [0, 4, 10, 16, 18, 18][g];
        anim(hm, [{ transform: 'translate(22px,44px)' }, { transform: 'translate(40px,58px)', offset: .3 }, { transform: 'translate(22px,44px)', offset: .5 }, { transform: 'translate(22px,44px)' }], { duration: 1700, iterations: 2 });
        anim(ft, [{ transform: rot(0) }, { transform: rot(0), offset: .3 }, { transform: rot(a), offset: .42 }, { transform: rot(0), offset: .62 }, { transform: rot(0) }], { duration: 1700, iterations: 2 });
      } else if (mode === 'clonus') {
        var fr = [{ transform: rot(0), offset: 0 }, { transform: rot(-15), offset: .18 }], b = Math.min(sp.beats || 0, 8), i, step = b ? .6 / (b * 2) : 0;
        for (i = 0; i < b; i++) { fr.push({ transform: rot(-6), offset: .2 + step * (2 * i + 1) }); fr.push({ transform: rot(-14), offset: .2 + step * (2 * i + 2) }); }
        fr.push({ transform: rot(-15), offset: .85 }, { transform: rot(0), offset: 1 });
        anim(ft, fr, { duration: 3000, iterations: 2 });
        anim(vb(svg.querySelector('.sk-exh'), 96, 96), [{ transform: 'translate(0,0)' }, { transform: 'translate(-2px,-12px)', offset: .18 }, { transform: 'translate(-2px,-12px)', offset: .85 }, { transform: 'translate(0,0)' }], { duration: 3000, iterations: 2 });
      } else {
        var dd = (sp.dir || 'up') === 'up' ? -20 : 20;
        anim(toe, [{ transform: rot(0) }, { transform: rot(0), offset: .25 }, { transform: rot(dd), offset: .5 }, { transform: rot(dd), offset: .8 }, { transform: rot(0) }], { duration: 2400, iterations: 2 });
      }
    } };
  };
  INS.sole = function (sp) {
    var up = !!sp.up, h = footSide(false) + '<path class="sk-stick" d="M0 0 L26 -6" stroke="#f2a65a" stroke-width="2.4" stroke-linecap="round"/>' +
      '<g class="sk-fan" opacity="0" fill="none" stroke="#ffd76a" stroke-width="1.2"><path d="M110 66 q6 -6 12 -2"/><path d="M112 60 q6 -6 12 -2"/></g>' + label(up ? 'Big toe goes UP, toes fan: extensor (Babinski)' : 'Toes curl down: flexor (normal)');
    return { t: 'Plantar response', svg: h, run: function (svg) {
      var stick = vb(svg.querySelector('.sk-stick'), 0, 0), toe = vb(svg.querySelector('.sk-toe'), 102, 82);
      anim(stick, [{ transform: 'translate(40px,94px)' }, { transform: 'translate(98px,96px)', offset: .45 }, { transform: 'translate(106px,92px)', offset: .55 }, { transform: 'translate(106px,92px)' }], { duration: 2800, iterations: 2 });
      anim(toe, [{ transform: rot(0) }, { transform: rot(0), offset: .5 }, { transform: rot(up ? -30 : 14), offset: .66 }, { transform: rot(up ? -30 : 14), offset: .92 }, { transform: rot(0) }], { duration: 2800, iterations: 2 });
      if (up) anim(svg.querySelector('.sk-fan'), [{ opacity: 0 }, { opacity: 0, offset: .6 }, { opacity: 1, offset: .7 }, { opacity: 1, offset: .9 }, { opacity: 0 }], { duration: 2800, iterations: 2 });
    } };
  };
  INS.walk = function (sp) {
    var g = sp.g || 'normal', side = sp.side || 'L', pts = [], i, x, y, big = g === 'sensory';
    if (sp.tandem) {
      for (i = 0; i < 10; i++) { var off = g !== 'normal' && g !== 'park' && i % 3 === 2 ? (g === 'cereb' ? vx(side) * -12 : (i % 2 ? 12 : -12)) : 0; pts.push([12 + i * 13.5, 55 + off, i % 2, off !== 0]); }
    } else if (g === 'park') {
      for (i = 0; i < 18; i++) pts.push([14 + i * 7.3, i % 2 ? 52 : 59, i % 2]);
    } else if (g === 'cereb') {
      x = 10;
      for (i = 0; i < 9; i++) { x += 11 + ((i * 7) % 5) * 2; pts.push([x, (i % 2 ? 37 : 73) + vx(side) * -1.8 * i + ((i * 13) % 7) - 3, i % 2]); }
    } else for (i = 0; i < 9; i++) pts.push([14 + i * 16, big ? (i % 2 ? 37 : 73) : (i % 2 ? 49 : 61), i % 2]);
    var h = '<rect x="0" y="18" width="160" height="74" rx="8" fill="rgba(127,227,255,.06)"/>' + (sp.tandem ? '<path d="M4 55 L156 55" stroke="rgba(255,215,106,.5)" stroke-width="1.2" stroke-dasharray="3 3"/>' : '') +
      pts.map(function (p, j) { var a = (p[2] ? -1 : 1) * (g === 'cereb' ? 14 + (j * 5) % 12 : 7); return '<g class="sk-fp" transform="translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ') rotate(' + a + ')"><ellipse rx="' + (big ? 6.8 : g === 'park' ? 4.4 : 5.6) + '" ry="' + (big ? 3.2 : 2.7) + '" fill="' + (p[3] ? '#ff6b6b' : p[2] ? '#ffd76a' : '#7fe3ff') + '"' + (big ? ' stroke="#fff" stroke-width=".8"' : '') + '/></g>'; }).join('') +
      '<text x="6" y="14" font-size="7" fill="#a9d6e6">your patient walks →</text>' +
      label({ normal: sp.tandem ? 'Stays on the line, heel to toe' : 'Normal: even steps, normal base', cereb: sp.tandem ? 'Steps off the line' : 'Broad-based, lurching, veers to the ' + sideW(side), sensory: sp.tandem ? 'Steps off the line' : 'Broad-based, stamping', park: 'Small shuffling steps' }[g], 104);
    return { t: sp.tandem ? 'Heel-to-toe (tandem) walk' : 'Gait · from above', svg: h, run: function (svg) {
      var fp = svg.querySelectorAll('.sk-fp'), stepMs = g === 'park' ? 150 : 260;
      Array.prototype.forEach.call(fp, function (n, j) { anim(n.firstChild, [{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay: (g === 'park' && j < 2 ? 400 : 0) + j * stepMs, fill: 'backwards' }); });
    } };
  };
  INS.romberg = function (sp) {
    var sw = sp.sway == null ? .05 : sp.sway, fall = !!sp.fall, amp = 1.2 + 7 * sw;
    var h = '<path d="M30 101 L130 101" stroke="rgba(127,227,255,.3)" stroke-width="2"/>' +
      '<g class="sk-fig" fill="none" stroke="#cfe9f5" stroke-width="4" stroke-linecap="round"><circle cx="80" cy="16" r="7" fill="#cfe9f5" stroke="none"/><path d="M80 24 L80 62 M80 32 L71 58 M80 32 L89 58 M80 62 L78 100 M80 62 L82 100"/></g>' +
      '<g class="sk-catch" opacity="0" fill="#f0c9a8" stroke="#a86a4d" stroke-width=".8"><rect x="96" y="28" width="16" height="7" rx="3"/><rect x="96" y="42" width="16" height="7" rx="3"/></g>' +
      '<text x="6" y="12" font-size="7.5" fill="#a9d6e6">Feet together · eyes ' + (sp.closed ? 'closed' : 'open') + '</text>' +
      label(fall ? 'Falls with eyes closed: Romberg positive' : sw > .3 ? 'Unsteady even with eyes open' : 'Steady', 108);
    return { t: 'Romberg', svg: h, run: function (svg) {
      var fg = vb(svg.querySelector('.sk-fig'), 80, 100);
      if (fall) {
        anim(fg, [{ transform: rot(0) }, { transform: rot(3), offset: .2 }, { transform: rot(-4), offset: .35 }, { transform: rot(8), offset: .5 }, { transform: rot(15), offset: .62 }, { transform: rot(15) }], { duration: 3000, fill: 'forwards' });
        anim(svg.querySelector('.sk-catch'), [{ opacity: 0 }, { opacity: 0, offset: .58 }, { opacity: 1, offset: .64 }, { opacity: 1 }], { duration: 3000, fill: 'forwards' });
      } else anim(fg, [{ transform: rot(0) }, { transform: rot(amp), offset: .2 }, { transform: rot(-amp), offset: .45 }, { transform: rot(amp * .8), offset: .7 }, { transform: rot(0) }], { duration: 3000, iterations: 2 });
    } };
  };
  INS.f2n = function (sp) {
    var bad = !!sp.bad, d = 'M24 66 C60 62 100 44 136 32', i, x, y, t;
    if (bad) {
      d = 'M24 66';
      for (i = 1; i <= 40; i++) { t = i / 40; x = 24 + 118 * t; y = 66 - 37 * t; var a = Math.sin(t * Math.PI * 9) * (1 + 7 * t * t); d += ' L' + (x - a * .3).toFixed(1) + ' ' + (y + a).toFixed(1); }
      d += ' L136 32';
    }
    if (sp.closed && bad && !sp.f2f) d = 'M24 66 C60 62 100 50 132 46';
    var h = (sp.f2f ? '<path d="M14 66 L26 66" stroke="#f0c9a8" stroke-width="5" stroke-linecap="round"/>' : '<circle cx="16" cy="66" r="9" fill="' + SKIN + '"/><path d="M24 63 L28 67 L24 69" fill="' + SKIN2 + '"/>') +
      '<path d="M136 32 L148 26" stroke="#f0c9a8" stroke-width="5" stroke-linecap="round"/><circle cx="136" cy="32" r="3" fill="none" stroke="#ffd76a" stroke-width="1.2"/>' +
      '<path class="sk-tr" d="' + d + '" fill="none" stroke="#7fe3ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      label(bad ? (sp.closed && !sp.f2f ? 'Eyes closed: misses the target' : 'Tremor near the target, overshoots (past-pointing)') : 'Smooth and accurate', 100);
    return { t: sp.f2f ? 'Finger to finger' : 'Finger to nose' + (sp.closed ? ' · eyes closed' : ''), svg: h, run: function (svg) { trace(svg.querySelector('.sk-tr'), 1700); } };
  };
  INS.dysd = function (sp) {
    var bad = !!sp.bad, slow = !!sp.slow, h = '<path d="M6 80 L154 80" stroke="rgba(127,227,255,.3)" stroke-width="1"/>', x = 12, i, gap, ht;
    for (i = 0; i < 11; i++) {
      gap = bad ? 9 + ((i * 7) % 6) * 2.2 : slow ? 10 + i * 1.1 : 12.5; ht = bad ? 10 + ((i * 11) % 16) : slow ? Math.max(6, 24 - i * 1.6) : 22;
      h += '<rect class="sk-tk" x="' + x.toFixed(1) + '" y="' + (80 - ht).toFixed(1) + '" width="3.4" height="' + ht.toFixed(1) + '" rx="1.4" fill="' + (bad ? '#ffcc4d' : '#7fe3ff') + '"/>';
      x += gap; if (x > 150) break;
    }
    h += '<g class="sk-hand" transform="translate(30 30)"><rect x="-12" y="-6" width="24" height="12" rx="6" fill="' + SKIN2 + '"/><rect x="-12" y="-6" width="12" height="12" rx="6" fill="' + SKIN3 + '"/></g>' +
      '<text x="56" y="34" font-size="7.5" fill="#a9d6e6">palm, back, palm, back…</text>' + label(bad ? 'Slow, irregular, clumsy: dysdiadochokinesia' : slow ? 'Slowing and shrinking (bradykinesia)' : 'Fast and regular', 100);
    return { t: 'Rapid alternating movements', svg: h, run: function (svg) {
      Array.prototype.forEach.call(svg.querySelectorAll('.sk-tk'), function (n, j) { anim(n, [{ opacity: 0 }, { opacity: 1 }], { duration: 120, delay: j * (bad ? 260 + (j % 3) * 90 : slow ? 220 + j * 25 : 220), fill: 'backwards' }); });
      anim(fb(svg.querySelector('.sk-hand')), [{ transform: 'scaleX(1)' }, { transform: 'scaleX(-1)' }], { duration: bad ? 330 : 220, iterations: 12, direction: 'alternate' });
    } };
  };
  INS.hks = function (sp) {
    var bad = !!sp.bad, d = 'M34 30 L128 76', i, t;
    if (bad) { d = 'M34 30'; for (i = 1; i <= 30; i++) { t = i / 30; var a = Math.sin(t * Math.PI * 7) * 9 * (.4 + t); d += ' L' + (34 + 94 * t - a * .4).toFixed(1) + ' ' + (30 + 46 * t + a).toFixed(1); } }
    var h = '<path d="M26 26 L136 80" stroke="' + SKIN2 + '" stroke-width="12" stroke-linecap="round"/><circle cx="28" cy="27" r="8" fill="' + SKIN2 + '"/>' +
      '<text x="14" y="16" font-size="7.5" fill="#a9d6e6">knee</text><text x="122" y="96" font-size="7.5" fill="#a9d6e6">ankle</text>' +
      '<path class="sk-tr" d="' + d + '" fill="none" stroke="#ffd76a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' + label(bad ? 'Heel wobbles off the shin' : 'Heel slides smoothly down the shin', 106);
    return { t: 'Heel-knee-shin', svg: h, run: function (svg) { trace(svg.querySelector('.sk-tr'), 1800); } };
  };
  INS.mouth = function (sp) {
    var dev = sp.dev || '';
    var pal = '<path d="M30 52 Q40 24 75 28 L76 44 Q58 40 41 60 Z" fill="#d47a84"/>';
    var h = '<ellipse cx="80" cy="56" rx="56" ry="42" fill="#b3545a"/><ellipse cx="80" cy="58" rx="49" ry="35" fill="#3f0f15"/>' +
      '<g class="sk-palR">' + pal + '</g><g class="sk-palL">' + '<g transform="matrix(-1 0 0 1 160 0)">' + pal + '</g></g>' +
      '<g class="sk-uv"><path d="M76 28 Q80 26 84 28 L83 44 Q80 51 77 44 Z" fill="#e48b95"/></g>' +
      '<path d="M36 82 Q80 60 124 82 Q110 96 80 96 Q50 96 36 82 Z" fill="#d86f7d"/>' + label(dev ? 'Uvula pulled to the ' + sideW(dev === 'L' ? 'R' : 'L') + ' (away from the weak side)' : 'Palate rises evenly; uvula central', 108);
    return { t: 'Say "Aah": palate and uvula', svg: h, run: function (svg) {
      var o = { duration: 2400, iterations: 2 };
      ['R', 'L'].forEach(function (s) { if (dev === s) return; anim(svg.querySelector('.sk-pal' + s), [{ transform: 'translate(0,0)' }, { transform: 'translate(0,-6px)', offset: .35 }, { transform: 'translate(0,-6px)', offset: .8 }, { transform: 'translate(0,0)' }], o); });
      var dx = dev ? -vx(dev) * 8 : 0;
      anim(svg.querySelector('.sk-uv'), [{ transform: 'translate(0,0)' }, { transform: 'translate(' + dx + 'px,-5px)', offset: .35 }, { transform: 'translate(' + dx + 'px,-5px)', offset: .8 }, { transform: 'translate(0,0)' }], o);
    } };
  };

  INS.vfield = function (sp) {   // one eye's visual field, as the patient sees it: how far out they see your finger
    var s = sp.s || 'R', cx = 80, cy = 45, k = .47, dir = s === 'R' ? 1 : -1;
    var A = [[0, 95], [45, 72], [90, 60], [135, 55], [180, 60], [225, 58], [270, 72], [315, 88]];   // degrees seen in each direction (0 = temporal, 90 = up): normal, approximate
    function rad(t) { t = (t + 360) % 360; var i = Math.floor(t / 45) % 8, j = (i + 1) % 8, f = (t - i * 45) / 45, e = (1 - Math.cos(f * Math.PI)) / 2; return A[i][1] + (A[j][1] - A[i][1]) * e; }
    function xy(t, d) { var a = t * Math.PI / 180; return [cx + dir * Math.cos(a) * d * k, cy - Math.sin(a) * d * k]; }
    var pts = [], t, h = '<defs><radialGradient id="skVf"><stop offset="0" stop-color="#5df2c8" stop-opacity=".55"/><stop offset="1" stop-color="#2bb3a0" stop-opacity=".2"/></radialGradient></defs>';
    for (t = 0; t < 360; t += 6) { var p = xy(t, rad(t)); pts.push(f2(p[0]) + ' ' + f2(p[1])); }
    [30, 60, 90].forEach(function (d) { h += '<circle cx="' + cx + '" cy="' + cy + '" r="' + d * k + '" fill="none" stroke="#3d5a73" stroke-width=".6"/><text x="' + (cx + 1.2) + '" y="' + f2(cy - d * k - .9) + '" font-size="4.6" fill="#7fa3bf">' + d + '°</text>'; });
    h += '<path d="M' + (cx - 50) + ' ' + cy + ' H' + (cx + 50) + ' M' + cx + ' ' + (cy - 47) + ' V' + (cy + 47) + '" stroke="#3d5a73" stroke-width=".6"/>';
    h += '<path class="sk-vf" d="M' + pts.join(' L') + 'Z" fill="url(#skVf)" stroke="#5df2c8" stroke-width="1.1"/>';
    var bs = xy(-6, 15.5);
    h += '<ellipse cx="' + f2(bs[0]) + '" cy="' + f2(bs[1]) + '" rx="2.6" ry="3.4" fill="#0e1a26"/><circle cx="' + cx + '" cy="' + cy + '" r="1.4" fill="#ffd76a"/>';
    h += '<g font-size="5.4" font-weight="700" fill="#a9d6e6"><text x="' + (dir > 0 ? 157 : 3) + '" y="' + (cy + 9) + '" text-anchor="' + (dir > 0 ? 'end' : 'start') + '">Temporal</text><text x="' + (dir > 0 ? 3 : 157) + '" y="' + (cy + 9) + '" text-anchor="' + (dir > 0 ? 'start' : 'end') + '">Nasal</text></g>';
    [0, 180, 90, 270].forEach(function (d) {
      var a = xy(d, 100), b = xy(d, rad(d)), v = d === 90 || d === 270;
      h += '<path class="sk-vfa" d="M' + f2(a[0]) + ' ' + f2(a[1]) + ' L' + f2(b[0]) + ' ' + f2(b[1]) + '" stroke="#ffd76a" stroke-width="1.2" fill="none"/><circle class="sk-vfd" cx="' + f2(b[0]) + '" cy="' + f2(b[1]) + '" r="2.2" fill="#ffd76a"/>' +
        '<text class="sk-vft" x="' + f2(v ? b[0] + 3.6 : b[0]) + '" y="' + f2(v ? b[1] + (d === 90 ? -1.5 : 4.5) : b[1] - 4) + '" font-size="5.6" font-weight="800" fill="#ffd76a" text-anchor="' + (v ? 'start' : 'middle') + '">' + Math.round(rad(d)) + '°</text>';
    });
    h += label('Normal limits (approx.) · dark dot: blind spot', 106);
    return { t: 'Visual field · ' + sideW(s) + ' eye (as the patient sees it)', svg: h, run: function (svg) {
      anim(svg.querySelector('.sk-vf'), [{ opacity: 0 }, { opacity: 1 }], { duration: 700, fill: 'backwards' });
      var ar = svg.querySelectorAll('.sk-vfa'), dt = svg.querySelectorAll('.sk-vfd'), tx = svg.querySelectorAll('.sk-vft');
      for (var i = 0; i < ar.length; i++) { trace(ar[i], 560, 250 + i * 700); [dt[i], tx[i]].forEach(function (e) { if (e) anim(e, [{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: 800 + i * 700, fill: 'backwards' }); }); }
    } };
  };

  function inset(host, spec, cap) {
    var fn = INS[spec && spec.k];
    if (!fn) return null;
    var o = fn(spec);
    host.innerHTML = '<div class="sk-ins-h"><b>' + o.t + '</b><button type="button" class="sk-ins-x" aria-label="Close">×</button></div>' +
      '<svg class="sk-isvg" viewBox="0 0 160 112" aria-hidden="true">' + o.svg + '</svg>' + (cap ? '<p class="sk-ins-c"></p>' : '');
    if (cap) host.querySelector('.sk-ins-c').textContent = cap;
    host.hidden = false;
    var svg = host.querySelector('svg');
    try { o.run && o.run(svg); } catch (e) {}
    return o;
  }

  window.SKSCENE = { Face: Face, Body: Body, inset: inset, INS: INS, still: still,
    h: { anim: anim, vb: vb, fb: fb, mk: mk, f2: f2, assign: assign, sideW: sideW, ripple: ripple, hotHtml: hotHtml, label: label, trace: trace, mir: mir,
      C: { SKIN: SKIN, SKIN2: SKIN2, SKIN3: SKIN3, LINE: LINE, HAIR: HAIR, CLOTH: CLOTH }, FORK: FORK } };   // h: drawing helpers for other station files
})();
