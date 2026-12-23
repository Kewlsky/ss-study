/* Jarvis's orb (v3.1 Nexus): one vector orb drawn for every place Jarvis shows up (the floating orb, the chat's head, the
   Jarvis tab, the shop). Each look in the shop (rewards.js, kind 'jarvis') has its own core art here; the rings and the
   twelve state layers (listening, speaking, thinking, searching, celebrating, warning, sleeping, error, teaching,
   examining, clinical, idle) are shared, and app.css animates them from the orb's data-s. Looks are cosmetic only. */
(function () {
  'use strict';
  var N = 0;
  function arc(r, a0, a1) {   // an SVG arc on the circle of radius r round (50, 50), angles in degrees from 12 o'clock
    var p = function (a) { var t = (a - 90) * Math.PI / 180; return (50 + r * Math.cos(t)).toFixed(2) + ' ' + (50 + r * Math.sin(t)).toFixed(2); };
    return 'M' + p(a0) + ' A' + r + ' ' + r + ' 0 ' + (a1 - a0 > 180 ? 1 : 0) + ' 1 ' + p(a1);
  }
  function around(n, f) { var s = ''; for (var i = 0; i < n; i++) s += f(i, i * 360 / n); return s; }
  function star4(x, y, r, cls) {   // a four-point sparkle
    var q = r * .28;
    return '<path class="' + (cls || '') + '" d="M' + x + ' ' + (y - r) + ' L' + (x + q) + ' ' + (y - q) + ' L' + (x + r) + ' ' + y + ' L' + (x + q) + ' ' + (y + q) + ' L' + x + ' ' + (y + r) +
      ' L' + (x - q) + ' ' + (y + q) + ' L' + (x - r) + ' ' + y + ' L' + (x - q) + ' ' + (y - q) + 'Z"/>';
  }
  function hexPts(r, rot) { var s = []; for (var i = 0; i < 6; i++) { var t = (i * 60 + (rot || 0) - 90) * Math.PI / 180; s.push((50 + r * Math.cos(t)).toFixed(2) + ',' + (50 + r * Math.sin(t)).toFixed(2)); } return s; }

  /* each look: name, palette (b = the sphere's inside, middle, edge; c = main colour; c2 = second colour), its own gradients, its core */
  var LOOKS = {
    jarvis_classic: { name: 'Classic core', b: ['#17324d', '#08121f', '#02060c'], c: '#7fe3ff', c2: '#3fb6ff',
      defs: '<radialGradient id="k{u}"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#bff3ff"/><stop offset=".7" stop-color="#3fb6ff" stop-opacity=".55"/><stop offset="1" stop-color="#3fb6ff" stop-opacity="0"/></radialGradient>',
      core: '<circle class="o-spin" cx="50" cy="50" r="24" fill="none" stroke="#7fe3ff" stroke-width="1.3" stroke-dasharray="19 6.1" opacity=".9"/>' +
        '<circle class="o-spin-r" cx="50" cy="50" r="17.5" fill="none" stroke="#3fb6ff" stroke-width="1.8" stroke-dasharray="13 4.3"/>' +
        '<circle cx="50" cy="50" r="13" fill="url(#k{u})" class="o-pulse"/><circle cx="50" cy="50" r="3.6" fill="#ffffff"/>' },

    jarvis_reactor: { name: 'Reactor core', b: ['#1b3044', '#0a1522', '#03080f'], c: '#9ff3ff', c2: '#e8fcff',
      defs: '<radialGradient id="k{u}"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#c9f8ff"/><stop offset="1" stop-color="#5fd8ff" stop-opacity="0"/></radialGradient>' +
        '<linearGradient id="w{u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4fdff"/><stop offset="1" stop-color="#7fd9f0"/></linearGradient>',
      core: '<circle cx="50" cy="50" r="27" fill="none" stroke="#5c7a8c" stroke-width="2.4"/><circle cx="50" cy="50" r="27" fill="none" stroke="#9ff3ff" stroke-width=".6" opacity=".8"/>' +
        '<g class="o-spin-slow">' + around(10, function (i, a) { return '<rect x="46.6" y="24.6" width="6.8" height="9" rx="1.2" fill="url(#w{u})" stroke="#2c4757" stroke-width=".5" transform="rotate(' + a + ' 50 50)"/>' +
          '<line x1="47.6" y1="27" x2="52.4" y2="27" stroke="#5fb8d0" stroke-width=".45" transform="rotate(' + a + ' 50 50)"/><line x1="47.6" y1="29.5" x2="52.4" y2="29.5" stroke="#5fb8d0" stroke-width=".45" transform="rotate(' + a + ' 50 50)"/>' +
          '<line x1="47.6" y1="32" x2="52.4" y2="32" stroke="#5fb8d0" stroke-width=".45" transform="rotate(' + a + ' 50 50)"/>'; }) + '</g>' +
        '<polygon points="' + hexPts(13.5).join(' ') + '" fill="none" stroke="#c9f8ff" stroke-width="1.4"/><polygon points="' + hexPts(9.5, 30).join(' ') + '" fill="none" stroke="#7fe3ff" stroke-width=".8" opacity=".8"/>' +
        '<circle cx="50" cy="50" r="12" fill="url(#k{u})" class="o-pulse"/>' },

    jarvis_crystal: { name: 'Crystal lattice', b: ['#2a2150', '#130e2a', '#070512'], c: '#b6a6ff', c2: '#7ee8ff',
      defs: '<linearGradient id="f1{u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9e4ff"/><stop offset="1" stop-color="#8f7dff"/></linearGradient>' +
        '<linearGradient id="f2{u}" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bff6ff"/><stop offset="1" stop-color="#4fb8e8"/></linearGradient>' +
        '<linearGradient id="f3{u}" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#5a3fd0"/><stop offset="1" stop-color="#a493ff"/></linearGradient>',
      core: (function () {
        var o = hexPts(25), i = hexPts(12.5), s = '<g class="o-sway">', fills = ['url(#f1{u})', 'url(#f2{u})', 'url(#f3{u})', 'url(#f1{u})', 'url(#f2{u})', 'url(#f3{u})'];
        for (var k = 0; k < 6; k++) {
          var n = (k + 1) % 6;
          s += '<polygon points="' + o[k] + ' ' + o[n] + ' ' + i[n] + ' ' + i[k] + '" fill="' + fills[k] + '" stroke="#f3f0ff" stroke-width=".5" stroke-linejoin="round" opacity="' + (.78 + (k % 3) * .07) + '"/>';
          s += '<polygon points="50,50 ' + i[k] + ' ' + i[n] + '" fill="' + fills[(k + 2) % 6] + '" stroke="#ffffff" stroke-width=".35" opacity=".92"/>';
        }
        return s + '</g>' + star4(38, 37, 5, 'o-twinkle') + star4(63, 62, 3.2, 'o-twinkle o-d2');
      })() },

    jarvis_neural: { name: 'Neural net', b: ['#12352f', '#081b18', '#020a08'], c: '#5df2c4', c2: '#2bb39a',
      defs: '<radialGradient id="k{u}"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#9dfbe0"/><stop offset="1" stop-color="#5df2c4" stop-opacity="0"/></radialGradient>',
      core: (function () {
        var P = [[50, 50], [36, 33], [64, 32], [28, 52], [72, 50], [38, 68], [62, 69], [50, 26], [50, 75], [26, 38], [75, 36]], E = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [1, 7], [2, 7], [1, 3], [2, 4], [3, 5], [4, 6], [5, 8], [6, 8], [1, 9], [9, 3], [2, 10], [10, 4], [1, 2], [5, 6]];
        var s = '<g stroke="#5df2c4" stroke-width=".7" opacity=".55">' + E.map(function (e) { return '<line x1="' + P[e[0]][0] + '" y1="' + P[e[0]][1] + '" x2="' + P[e[1]][0] + '" y2="' + P[e[1]][1] + '"/>'; }).join('') + '</g>';
        s += '<g class="o-signal" stroke="#e6fff8" stroke-width="1.1" stroke-linecap="round" fill="none"><path d="M36 33 L50 50 L62 69"/><path d="M28 52 L50 50 L64 32"/></g>';
        s += P.map(function (p, i) { return '<circle class="o-node" style="animation-delay:' + (i * .23).toFixed(2) + 's" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (i ? 2.3 : 5) + '" fill="' + (i ? '#9dfbe0' : 'url(#k{u})') + '" stroke="#e6fff8" stroke-width="' + (i ? .5 : 0) + '"/>'; }).join('');
        return s;
      })() },

    jarvis_heart: { name: 'Heartbeat', b: ['#3a1220', '#1d0910', '#0b0306'], c: '#ff6b8b', c2: '#ff2d55',
      defs: '<linearGradient id="h{u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8fa6"/><stop offset=".55" stop-color="#ff2d55"/><stop offset="1" stop-color="#a50f30"/></linearGradient>' +
        '<linearGradient id="hl{u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".75"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>',
      core: '<g class="o-beat"><path d="M50 71 C31 58 25 44 33 35.5 C40 28.5 47.5 31.5 50 38 C52.5 31.5 60 28.5 67 35.5 C75 44 69 58 50 71 Z" fill="url(#h{u})" stroke="#ffd0da" stroke-width=".8"/>' +
        '<path d="M36.5 38 C39 33.5 43.5 33 46 36" fill="none" stroke="url(#hl{u})" stroke-width="2.4" stroke-linecap="round"/></g>' +
        '<polyline class="o-ecg" points="20,52 34,52 38,52 41,44 45,61 49,36 53,58 56,52 66,52 69,48 72,52 80,52" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>' },

    jarvis_helix: { name: 'Double helix', b: ['#142a44', '#0a1424', '#03070f'], c: '#7ef0ff', c2: '#c58bff',
      defs: '<linearGradient id="d1{u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7ef0ff"/><stop offset="1" stop-color="#3a8bff"/></linearGradient>' +
        '<linearGradient id="d2{u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0b5ff"/><stop offset="1" stop-color="#9a5cff"/></linearGradient>',
      core: (function () {
        var A = 'M41 26 C41 32 59 32 59 38 C59 44 41 44 41 50 C41 56 59 56 59 62 C59 68 41 68 41 74', B = 'M59 26 C59 32 41 32 41 38 C41 44 59 44 59 50 C59 56 41 56 41 62 C41 68 59 68 59 74';
        var R = [[29.5, 45.5, 54.5], [35, 43, 57], [38, 41.5, 58.5], [41, 43, 57], [46.5, 45.5, 54.5], [53.5, 45.5, 54.5], [59, 43, 57], [62, 41.5, 58.5], [65, 43, 57], [70.5, 45.5, 54.5]];
        return '<g class="o-sway">' + R.map(function (r, i) { return '<line x1="' + r[1] + '" y1="' + r[0] + '" x2="' + r[2] + '" y2="' + r[0] + '" stroke="' + (i % 2 ? '#c58bff' : '#7ef0ff') + '" stroke-width="1.4" stroke-linecap="round" opacity=".75"/>'; }).join('') +
          '<path d="' + B + '" fill="none" stroke="url(#d2{u})" stroke-width="3" stroke-linecap="round"/><path d="' + A + '" fill="none" stroke="url(#d1{u})" stroke-width="3" stroke-linecap="round"/>' +
          '<path d="' + A + '" fill="none" stroke="#ffffff" stroke-width=".7" stroke-linecap="round" opacity=".7"/></g>';
      })() },

    jarvis_solar: { name: 'Solar flare', b: ['#3a1d08', '#1d0c03', '#0b0401'], c: '#ffb547', c2: '#ff6a2b',
      defs: '<radialGradient id="k{u}"><stop offset="0" stop-color="#fffbe6"/><stop offset=".35" stop-color="#ffe27a"/><stop offset=".75" stop-color="#ff9a2b"/><stop offset="1" stop-color="#e8541a"/></radialGradient>' +
        '<linearGradient id="fl{u}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff6a2b" stop-opacity="0"/><stop offset=".5" stop-color="#ffd27a"/><stop offset="1" stop-color="#ff6a2b" stop-opacity="0"/></linearGradient>',
      core: '<g class="o-spin-slow">' + around(16, function (i, a) { var l = i % 2 ? 23 : 28; return '<polygon points="47.6,' + (50 - 14) + ' 52.4,' + (50 - 14) + ' 50,' + (50 - l) + '" fill="' + (i % 2 ? '#ff8a3b' : '#ffc24d') + '" transform="rotate(' + a + ' 50 50)"/>'; }) + '</g>' +
        '<path class="o-flare" d="M36 44 C30 30 46 22 52 33" fill="none" stroke="url(#fl{u})" stroke-width="2.2" stroke-linecap="round"/>' +
        '<circle cx="50" cy="50" r="15" fill="url(#k{u})" class="o-pulse"/><circle cx="45" cy="45" r="2.4" fill="#ffffff" opacity=".55"/><circle cx="55" cy="54" r="1.6" fill="#c2410c" opacity=".5"/><circle cx="52" cy="44" r="1" fill="#c2410c" opacity=".45"/>' },

    jarvis_nebula: { name: 'Nebula', b: ['#2a1442', '#140a24', '#06030d'], c: '#ff8bd8', c2: '#8b7bff',
      defs: '<linearGradient id="n1{u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8bd8"/><stop offset="1" stop-color="#8b7bff" stop-opacity="0"/></linearGradient>' +
        '<linearGradient id="n2{u}" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#8bd8ff"/><stop offset="1" stop-color="#b07bff" stop-opacity="0"/></linearGradient>' +
        '<radialGradient id="k{u}"><stop offset="0" stop-color="#fff4fb"/><stop offset=".5" stop-color="#ffb3e6"/><stop offset="1" stop-color="#ff8bd8" stop-opacity="0"/></radialGradient>',
      core: '<g class="o-spin-slow"><path d="M50 50 C58 44 70 48 72 58 C74 68 62 78 48 76" fill="none" stroke="url(#n1{u})" stroke-width="5" stroke-linecap="round" opacity=".85"/>' +
        '<path d="M50 50 C42 56 30 52 28 42 C26 32 38 22 52 24" fill="none" stroke="url(#n2{u})" stroke-width="5" stroke-linecap="round" opacity=".85"/>' +
        '<path d="M50 50 C56 40 66 34 74 38" fill="none" stroke="#ffc1ea" stroke-width="1.2" stroke-linecap="round" opacity=".6"/><path d="M50 50 C44 60 34 66 26 62" fill="none" stroke="#c7d9ff" stroke-width="1.2" stroke-linecap="round" opacity=".6"/>' +
        [[34, 30, 1], [70, 34, .8], [66, 70, 1.1], [30, 66, .7], [58, 28, .6], [40, 74, .6], [76, 56, .7], [24, 48, .6]].map(function (s) { return '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="' + s[2] + '" fill="#ffffff"/>'; }).join('') + '</g>' +
        '<circle cx="50" cy="50" r="9" fill="url(#k{u})" class="o-pulse"/>' + star4(50, 50, 4.5) },

    jarvis_quantum: { name: 'Quantum atom', b: ['#13234a', '#091228', '#030712'], c: '#7fd1ff', c2: '#ffe27a',
      defs: '<radialGradient id="k{u}"><stop offset="0" stop-color="#fffbe0"/><stop offset=".6" stop-color="#ffd44d"/><stop offset="1" stop-color="#e0a000"/></radialGradient>' +
        '<radialGradient id="q{u}"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#9fe0ff"/><stop offset="1" stop-color="#3fa8ff"/></radialGradient>',
      core: [0, 60, 120].map(function (a, i) {
        return '<g transform="rotate(' + a + ' 50 50)"><ellipse cx="50" cy="50" rx="27" ry="9.5" fill="none" stroke="#7fd1ff" stroke-width="1.1" opacity=".85"/>' +
          '<circle class="o-orbit" r="2.6" fill="url(#q{u})"><animateMotion dur="3.2s" begin="-' + (i * 1.07).toFixed(2) + 's" repeatCount="indefinite" path="M77,50 a27,9.5 0 1,1 -54,0 a27,9.5 0 1,1 54,0"/></circle></g>';
      }).join('') +
        '<g class="o-pulse">' + [[47.5, 48, '#ffd44d'], [52.5, 48, '#7fd1ff'], [50, 52.5, '#ffd44d'], [46.5, 53, '#7fd1ff'], [53.5, 53, '#ffd44d'], [50, 46, '#7fd1ff']].map(function (n) {
          return '<circle cx="' + n[0] + '" cy="' + n[1] + '" r="3.1" fill="' + (n[2] === '#ffd44d' ? 'url(#k{u})' : 'url(#q{u})') + '" stroke="#0a1838" stroke-width=".4"/>'; }).join('') + '</g>' },

    jarvis_horizon: { name: 'Event horizon', b: ['#1a0f1e', '#0a050d', '#000000'], c: '#ffb36b', c2: '#fff1d6',
      defs: '<linearGradient id="ad{u}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff7a2b" stop-opacity=".2"/><stop offset=".3" stop-color="#ffb36b"/><stop offset=".5" stop-color="#fff6e0"/><stop offset=".7" stop-color="#ffb36b"/><stop offset="1" stop-color="#ff7a2b" stop-opacity=".2"/></linearGradient>' +
        '<radialGradient id="pr{u}"><stop offset=".78" stop-color="#000000"/><stop offset=".86" stop-color="#fff1d6"/><stop offset=".93" stop-color="#ff9d4d" stop-opacity=".6"/><stop offset="1" stop-color="#ff9d4d" stop-opacity="0"/></radialGradient>',
      core: '<path d="M23 50 A27 8.5 0 0 1 77 50" fill="none" stroke="url(#ad{u})" stroke-width="4.5" opacity=".75" class="o-shimmer"/>' +
        '<path d="M36 47 A14 15 0 0 1 64 47" fill="none" stroke="#ffd9a6" stroke-width="1.6" opacity=".8"/>' +
        '<circle cx="50" cy="50" r="15.5" fill="url(#pr{u})"/><circle cx="50" cy="50" r="12" fill="#000000"/>' +
        '<path d="M23 50 A27 8.5 0 0 0 77 50" fill="none" stroke="url(#ad{u})" stroke-width="4.5" class="o-shimmer"/>' +
        '<path d="M27 50.6 A23 6.4 0 0 0 73 50.6" fill="none" stroke="#fff6e0" stroke-width=".8" opacity=".85"/>' +
        '<g class="o-spin-slow">' + [[24, 30], [77, 34], [70, 72], [28, 70]].map(function (s) { return '<circle cx="' + s[0] + '" cy="' + s[1] + '" r=".8" fill="#fff1d6"/>'; }).join('') + '</g>' },

    jarvis_nexus: { name: 'Nexus prime', b: ['#221a44', '#100b24', '#050310'], c: '#ffd76a', c2: '#7fe3ff',
      defs: '<radialGradient id="k{u}"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#ffe9a8"/><stop offset="1" stop-color="#ffd76a" stop-opacity="0"/></radialGradient>' +
        '<linearGradient id="g2{u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset="1" stop-color="#d4a017"/></linearGradient>',
      core: (function () {
        var h = hexPts(26), s = '<g class="o-spin-slow"><polygon points="' + h.join(' ') + '" fill="none" stroke="url(#g2{u})" stroke-width="1.3"/>';
        s += around(6, function (i, a) { var t = (a - 90) * Math.PI / 180; return '<circle cx="' + (50 + 13 * Math.cos(t)).toFixed(2) + '" cy="' + (50 + 13 * Math.sin(t)).toFixed(2) + '" r="13" fill="none" stroke="#7fe3ff" stroke-width=".6" opacity=".55"/>'; });
        s += '</g><g class="o-spin-r">';
        var t1 = [0, 2, 4].map(function (k) { return h[k]; }).join(' '), t2 = [1, 3, 5].map(function (k) { return h[k]; }).join(' ');
        s += '<polygon points="' + t1 + '" fill="none" stroke="#ffd76a" stroke-width="1.5" stroke-linejoin="round"/><polygon points="' + t2 + '" fill="none" stroke="#ffd76a" stroke-width="1.5" stroke-linejoin="round"/>';
        s += h.map(function (p) { var q = p.split(','); return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="1.8" fill="#fff0b8"/>'; }).join('') + '</g>';
        return s + '<circle cx="50" cy="50" r="10" fill="url(#k{u})" class="o-pulse"/>' + star4(50, 50, 5.5);
      })() }
  };

  /* the shared layers: the sphere, two rings, and the state layers app.css shows by data-s */
  function glyph(k, d) { return '<g class="o-badge o-b-' + k + '"><rect x="38" y="66" width="24" height="15" rx="7.5"/>' + d + '</g>'; }
  var STATES =
    '<g class="o-listen"><circle cx="50" cy="50" r="40"/><circle cx="50" cy="50" r="40"/></g>' +
    '<path class="o-think" d="' + arc(46.5, 0, 100) + '"/>' +
    '<g class="o-search"><path d="M50 50 L50 10 A40 40 0 0 1 75.7 19.4 Z"/><line x1="50" y1="50" x2="50" y2="10"/></g>' +
    '<g class="o-talk">' + [41, 45.5, 50, 54.5, 59].map(function (x, i) { return '<rect x="' + (x - 1.3) + '" y="68" width="2.6" height="10" rx="1.3" style="animation-delay:' + (i * .11).toFixed(2) + 's"/>'; }).join('') + '</g>' +
    '<g class="o-party">' + around(8, function (i, a) { var t = (a - 90) * Math.PI / 180; return star4(+(50 + 44 * Math.cos(t)).toFixed(1), +(50 + 44 * Math.sin(t)).toFixed(1), i % 2 ? 3.2 : 4.6); }) + '</g>' +
    glyph('warn', '<path class="o-warn" d="M50 68.6 L56.4 79 L43.6 79 Z M50 72 L50 75.6 M50 77.2 L50 77.4"/>') +
    '<g class="o-sleep"><text x="64" y="30">z</text><text x="71" y="22">z</text></g>' +
    glyph('err', '<path class="o-err" d="M46 70 L54 78 M54 70 L46 78"/>') +
    glyph('teach', '<path class="o-teach" d="M50 71.5 C47 70 44 70 42 71 L42 79 C44 78 47 78 50 79.5 C53 78 56 78 58 79 L58 71 C56 70 53 70 50 71.5 Z M50 71.5 L50 79.5"/>') +
    glyph('exam', '<path class="o-exam" d="M45 69.5 L55 69.5 L55 80 L45 80 Z M47.4 74.8 L49.4 76.8 L53 72.4"/>') +
    '<polyline class="o-clinic" points="12,52 30,52 34,52 37,45 41,60 45,38 49,57 52,52 62,52 65,48 68,52 88,52"/>' +
    '<circle class="o-prog" cx="50" cy="50" r="47.5" pathLength="100"/>';

  function svg(id, extraCls) {
    var L = LOOKS[id] || LOOKS.jarvis_classic, u = 'jxo' + (++N);
    var x = '<svg class="jxo' + (extraCls ? ' ' + extraCls : '') + '" viewBox="0 0 100 100" aria-hidden="true" focusable="false" data-look="' + (LOOKS[id] ? id : 'jarvis_classic') + '" style="--c:' + L.c + ';--c2:' + L.c2 + '">' +
      '<defs><radialGradient id="b{u}" cx="50%" cy="40%" r="62%"><stop offset="0" stop-color="' + L.b[0] + '"/><stop offset=".72" stop-color="' + L.b[1] + '"/><stop offset="1" stop-color="' + L.b[2] + '"/></radialGradient>' +
      '<radialGradient id="a{u}"><stop offset=".74" stop-color="' + L.c + '" stop-opacity=".38"/><stop offset="1" stop-color="' + L.c + '" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="s{u}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + L.c + '" stop-opacity="0"/><stop offset="1" stop-color="' + L.c + '" stop-opacity=".55"/></linearGradient>' + (L.defs || '') + '</defs>' +
      '<circle class="o-aura" cx="50" cy="50" r="49.5" fill="url(#a{u})"/>' +
      '<circle class="o-bg" cx="50" cy="50" r="40.5" fill="url(#b{u})"/>' +
      '<circle class="o-rim" cx="50" cy="50" r="40.5"/>' +
      '<g class="o-r1"><circle cx="50" cy="50" r="44.5"/></g>' +
      '<g class="o-r2"><path d="' + arc(43, 20, 110) + '"/><path d="' + arc(43, 200, 290) + '"/></g>' +
      '<g class="o-core">' + L.core + '</g>' + STATES.replace('M50 50 L50 10 A40 40 0 0 1 75.7 19.4 Z', 'M50 50 L50 10 A40 40 0 0 1 75.7 19.4 Z" fill="url(#s{u})') + '</svg>';
    return x.replace(/\{u\}/g, u);
  }
  window.JXLOOK = { svg: svg, ids: Object.keys(LOOKS), name: function (id) { return (LOOKS[id] || LOOKS.jarvis_classic).name; } };
})();
