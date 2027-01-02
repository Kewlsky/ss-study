/* Labs · The parietal cell, twice:
   - Physiology · Switch on the parietal cell (physio-02-gastric-secretion): the three stimulators, the brakes, how HCl is made, the phases.
   - Pharmacology · Shut down the acid (pharma-01-peptic-ulcer): where each ulcer drug acts, what blocking does, which drug for which patient.
   One drawing and one rule-based simulation serve both. The numbers it shows (acid %, pH) are illustrative only, not clinical values. */
(function () {
  if (!window.LXLAB) return;
  var lab = window.LXLAB.label;
  var TEAL = '#3fb7a6', PURP = '#9a7bff', YEL = '#ffd36b', AMB = '#f2a65a', RED = '#ff5b6e';

  function part(id, inner, extra) { return '<g data-part="' + id + '"' + (extra || '') + '>' + inner + '</g>'; }
  // a receptor: a Y-shaped protein across the membrane at (x, y); `side` 'l' = left membrane, 'b' = bottom
  function rec(x, y, c, side) {
    var t = side === 'b' ? 'rotate(-90 ' + x + ' ' + y + ')' : '';
    return '<g transform="' + t + '"><rect x="' + (x - 7) + '" y="' + (y - 13) + '" width="14" height="26" rx="6" fill="' + c + '" stroke="#0b0920" stroke-width="1.5"/>' +
      '<path d="M' + (x - 7) + ' ' + (y - 8) + ' L' + (x - 19) + ' ' + (y - 15) + ' M' + (x - 7) + ' ' + (y + 8) + ' L' + (x - 19) + ' ' + (y + 15) + '" stroke="' + c + '" stroke-width="4" stroke-linecap="round"/></g>';
  }
  function xmark(id, x, y) { return '<g class="pc-x gone" data-x="' + id + '"><circle cx="' + x + '" cy="' + y + '" r="15" fill="#ff5b6e22" stroke="' + RED + '" stroke-width="3"/><path d="M' + (x - 10) + ' ' + (y + 10) + ' L' + (x + 10) + ' ' + (y - 10) + '" stroke="' + RED + '" stroke-width="3"/></g>'; }
  function pump(i, y) {
    return '<g class="pc-p" data-i="' + i + '" style="transform:translate(0px,0px)"><circle class="pc-ves" cx="440" cy="' + y + '" r="17" fill="#ffffff14" stroke="#ffffff55" stroke-width="1.2"/>' +
      '<rect x="432" y="' + (y - 12) + '" width="16" height="24" rx="5" fill="#ff9f43" stroke="#5a2a00" stroke-width="1.5"/><circle cx="440" cy="' + y + '" r="3" fill="#fff"/></g>';
  }

  function cellSvg(mName) {
    return '<svg viewBox="0 0 640 480" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A parietal cell between the blood and the gland lumen">' +
      '<defs>' +
        '<linearGradient id="pcBl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5d1730"/><stop offset="1" stop-color="#8b2742"/></linearGradient>' +
        '<radialGradient id="pcCe" cx="45%" cy="40%" r="75%"><stop offset="0" stop-color="#f6a6c4"/><stop offset=".6" stop-color="#e07aa3"/><stop offset="1" stop-color="#b24a7c"/></radialGradient>' +
        '<linearGradient id="pcLu" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#173246"/><stop offset="1" stop-color="#0d1d2c"/></linearGradient>' +
        '<radialGradient id="pcNu" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#8f6fd6"/><stop offset="1" stop-color="#4a2f8a"/></radialGradient>' +
      '</defs>' +
      '<text class="tag" x="126" y="13" text-anchor="middle">blood</text><text class="tag" x="570" y="13" text-anchor="middle">lumen</text>' +
      // the lumen, with its acid
      part('lumen', '<rect x="496" y="18" width="140" height="450" rx="18" fill="url(#pcLu)"/><rect class="pc-acid" x="496" y="18" width="140" height="450" rx="18" fill="#ff7a3c" opacity="0"/>' +
        '<text class="pc-ph" x="568" y="78" text-anchor="middle" font-size="22" font-weight="700" fill="#fff">pH –</text>' + lab(568, 40, 'Gland lumen', 'middle')) +
      '<g class="pc-hp"></g>' +
      // the blood
      '<rect x="110" y="18" width="32" height="450" rx="16" fill="url(#pcBl)"/>' +
      '<g fill="#ff8da1" opacity=".55"><ellipse cx="126" cy="60" rx="9" ry="5"/><ellipse cx="124" cy="190" rx="9" ry="5"/><ellipse cx="128" cy="300" rx="9" ry="5"/><ellipse cx="125" cy="420" rx="9" ry="5"/></g>' +
      // the cell
      '<path d="M210 40 H440 Q500 40 500 100 V350 Q500 410 440 410 H210 Q150 410 150 350 V100 Q150 40 210 40 Z" fill="url(#pcCe)" stroke="#ffd0e2" stroke-width="2.5"/>' +
      '<path d="M500 96 q8 6 0 12 q8 6 0 12 q8 6 0 12 q8 6 0 12 q8 6 0 12 q8 6 0 12 q8 6 0 12 q8 6 0 12 q8 6 0 12 q8 6 0 12 q8 6 0 12 q8 6 0 12 q8 6 0 12 q8 6 0 12 q8 6 0 12 q8 6 0 12 q8 6 0 12 q8 6 0 12 q8 6 0 12 q8 6 0 12" fill="none" stroke="#ffd0e2" stroke-width="2"/>' +
      '<circle cx="300" cy="292" r="44" fill="url(#pcNu)" stroke="#d9c8ff" stroke-width="1.5"/><g fill="#2c1a5c" opacity=".6"><circle cx="288" cy="282" r="4"/><circle cx="310" cy="300" r="5"/><circle cx="296" cy="310" r="3"/><circle cx="316" cy="276" r="3"/></g>' +
      '<g fill="#c95a8a" stroke="#7a2350" stroke-width="1.4"><ellipse cx="222" cy="214" rx="22" ry="10" transform="rotate(-20 222 214)"/><ellipse cx="236" cy="372" rx="22" ry="10" transform="rotate(12 236 372)"/><ellipse cx="404" cy="372" rx="22" ry="10" transform="rotate(-8 404 372)"/><ellipse cx="262" cy="62" rx="20" ry="9"/></g>' +
      '<g stroke="#7a2350" stroke-width="1.2" fill="none"><path d="M208 214 l6 -6 l6 12 l6 -12 l6 12 l6 -10"/><path d="M222 372 l6 -6 l6 12 l6 -12 l6 10"/><path d="M390 372 l6 -6 l6 12 l6 -12 l6 10"/></g>' +
      '<text class="tag" x="236" y="398" text-anchor="middle" font-size="9">ATP</text>' +
      // second messengers (shown when on)
      '<path class="pc-m gone flow" data-m="camp" d="M168 250 C260 250 340 214 424 186" stroke="' + PURP + '" stroke-width="3" fill="none"/>' +
      '<text class="pc-m gone lt" data-m="camp" x="262" y="240" font-size="12">cAMP</text>' +
      '<path class="pc-m gone flow" data-m="ca1" d="M168 340 C280 340 370 262 424 236" stroke="' + YEL + '" stroke-width="3" fill="none"/>' +
      '<path class="pc-m gone flow" data-m="ca2" d="M168 110 C260 98 360 110 424 124" stroke="' + TEAL + '" stroke-width="3" fill="none"/>' +
      '<text class="pc-m gone lt" data-m="ca1" x="300" y="330" font-size="12">IP₃/Ca²⁺</text>' +
      '<text class="pc-m gone lt" data-m="ca2" x="236" y="92" font-size="12">IP₃/Ca²⁺</text>' +
      // carbonic anhydrase and the reaction
      '<path d="M142 152 H316" stroke="#ffffffaa" stroke-width="1.6" stroke-dasharray="4 4" fill="none"/><text class="lt" x="250" y="147" text-anchor="middle" font-size="11">CO₂</text>' +
      part('ca', '<path d="M330 132 c14 -12 36 -8 42 6 c10 2 14 18 4 26 c2 14 -18 20 -28 12 c-12 8 -30 0 -28 -14 c-12 -6 -6 -24 10 -30 z" fill="#7ad7c8" stroke="#1d5a52" stroke-width="2"/>' +
        '<text x="350" y="158" text-anchor="middle" font-size="12" font-weight="700" fill="#0b2b27">CA</text>' + lab(350, 124, 'Carbonic anhydrase', 'middle')) +
      '<text class="lt" x="352" y="200" text-anchor="middle" font-size="11.5">CO₂ + H₂O → H₂CO₃ → H⁺ + HCO₃⁻</text>' +
      // the transporters
      part('exch', '<rect x="140" y="166" width="22" height="30" rx="8" fill="#6fb3ff" stroke="#0b2a55" stroke-width="1.6"/><path d="M138 174 H112 M118 170 L112 174 L118 178" stroke="#bcd9ff" stroke-width="2" fill="none"/><path d="M114 190 H164 M158 186 L164 190 L158 194" stroke="#bcd9ff" stroke-width="2" fill="none"/>' +
        '<text class="lt" x="70" y="178" text-anchor="middle" font-size="11">HCO₃⁻ out</text><text class="lt" x="70" y="200" text-anchor="middle" font-size="11">Cl⁻ in</text>' + lab(172, 222, 'HCO₃⁻/Cl⁻ exchanger')) +
      part('clch', '<rect x="491" y="286" width="18" height="30" rx="6" fill="#6fb3ff" stroke="#0b2a55" stroke-width="1.6"/><path d="M478 301 H528 M522 297 L528 301 L522 305" stroke="#bcd9ff" stroke-width="2" fill="none"/>' +
        '<text class="lt" x="540" y="305" font-size="11">Cl⁻</text>' + lab(484, 334, 'Cl⁻ channel', 'end')) +
      part('pump', pump(0, 110) + pump(1, 170) + pump(2, 230) +
        '<text class="lt" x="540" y="104" font-size="11">H⁺ out</text><text class="lt" x="540" y="122" font-size="11">K⁺ in</text>' + lab(436, 70, 'H⁺–K⁺ ATPase (proton pump)', 'middle')) +
      // the receptors
      part('cckb', rec(150, 110, TEAL) + lab(172, 114, 'CCK-B (gastrin)')) +
      part('h2', rec(150, 250, PURP) + lab(172, 268, 'H₂ (histamine)')) +
      part('m3', rec(150, 340, YEL) + lab(172, 358, mName + ' (ACh)')) +
      part('sstr', rec(230, 410, AMB, 'b') + lab(254, 398, 'Somatostatin receptor')) +
      part('pgr', rec(440, 410, '#ff8fb8', 'b') + lab(464, 398, 'PG receptor')) +
      // the neighbours
      part('gcell', '<rect x="12" y="40" width="88" height="72" rx="20" fill="' + TEAL + '" stroke="#0e4a42" stroke-width="2"/><circle cx="46" cy="76" r="13" fill="#1d6a60"/><g fill="#d4fff8"><circle cx="78" cy="58" r="3"/><circle cx="84" cy="70" r="3"/><circle cx="80" cy="92" r="3"/></g>' + lab(56, 130, 'G cell (antrum)', 'middle')) +
      part('ecl', '<rect x="12" y="214" width="88" height="72" rx="20" fill="' + PURP + '" stroke="#3a2479" stroke-width="2"/><circle cx="44" cy="250" r="13" fill="#4f35a8"/><g fill="#efe8ff"><circle cx="78" cy="234" r="3"/><circle cx="84" cy="250" r="3"/><circle cx="78" cy="266" r="3"/></g>' + lab(56, 304, 'ECL cell', 'middle')) +
      part('vagus', '<path d="M0 352 C40 350 60 356 86 352" stroke="#6e5210" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M0 352 C40 350 60 356 86 352" stroke="' + YEL + '" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="94" cy="352" r="12" fill="' + YEL + '" stroke="#6e5210" stroke-width="2"/>' + lab(48, 384, 'Vagus (ACh)', 'middle')) +
      part('dcell', '<rect x="186" y="428" width="88" height="44" rx="16" fill="' + AMB + '" stroke="#6a3c08" stroke-width="2"/><circle cx="212" cy="450" r="10" fill="#a8621c"/>' + lab(284, 456, 'D cell (somatostatin)')) +
      part('pgsrc', '<path d="M426 440 l14 -9 l14 9 v14 l-14 9 l-14 -9 z" fill="#ff8fb8" stroke="#6a1f3c" stroke-width="2"/>' + lab(462, 456, 'Prostaglandins')) +
      // the signals (shown when on)
      '<g class="pc-f gone" data-f="gas"><path class="flow" d="M100 76 C118 76 126 86 126 96 C126 106 134 110 140 110" stroke="' + TEAL + '" stroke-width="3" fill="none"/></g>' +
      '<g class="pc-f gone" data-f="his"><path class="flow" d="M100 250 H140" stroke="' + PURP + '" stroke-width="3" fill="none"/></g>' +
      '<g class="pc-f gone" data-f="ach"><path class="flow" d="M106 350 H140" stroke="' + YEL + '" stroke-width="3" fill="none"/></g>' +
      '<g class="pc-f gone" data-f="som"><path class="flow" d="M230 428 V422" stroke="' + AMB + '" stroke-width="3" fill="none"/><path class="flow" d="M188 444 C150 440 110 330 100 290" stroke="' + AMB + '" stroke-width="2.4" fill="none"/></g>' +
      '<g class="pc-f gone" data-f="pg"><path class="flow" d="M440 431 V422" stroke="#ff8fb8" stroke-width="3" fill="none"/></g>' +
      // the blocks (shown when a drug blocks it)
      xmark('cckb', 150, 110) + xmark('h2', 150, 250) + xmark('m3', 150, 340) + xmark('pump', 500, 110) + xmark('pump', 500, 170) + xmark('pump', 500, 230) +
      '</svg>';
  }

  /* ---------- the simulation (rule-based; illustrative numbers) ---------- */
  function model(s) {
    var gastrin = s.gas ? (s.som || s.oct ? 0.3 : 1) : 0;
    var ecl = (s.his ? 1 : (s.ach || s.gas ? 0.6 : 0)) * (s.som ? 0.4 : 1) * (s.pg || s.miso ? 0.5 : 1);   // ACh and gastrin also release histamine
    var hE = ecl * (s.bH2 ? 0 : 1), camp = hE * (s.som || s.pg || s.miso ? 0.5 : 1);
    var achE = s.ach && !s.bM ? 1 : 0, gasE = s.bCCK ? 0 : gastrin;
    var drive = Math.min(1, 0.06 + 0.46 * camp + 0.27 * achE + 0.21 * gasE);
    var out = s.ppi ? drive * 0.05 : drive;
    return { gastrin: gastrin, ecl: ecl, camp: camp, achE: achE, gasE: gasE, drive: drive, out: out };
  }
  function pH(s, out) { var p = 6.2 - 4.8 * out; if (s.anta) p = Math.min(6.8, p + 2.6); return Math.round(Math.max(1, p) * 10) / 10; }

  // sets up the cell and returns {set, render, free}
  function cellSim(ctx, switches) {
    var s = { ach: 0, gas: 0, his: 0, som: 0, pg: 0, bH2: 0, bM: 0, bCCK: 0, ppi: 0, anta: 0, oct: 0, miso: 0 };
    var hp = ctx.sel('.pc-hp'), m = model(s), live = true, lockSw = true;
    ctx.ctl.innerHTML = '<div class="lmeter" style="width:100%"><span class="mono"><span>Acid secretion</span><span id="pcpct">0%</span></span><div class="bar"><i id="pcbar"></i></div>' +
      '<p class="lnote">Illustrative numbers from a simple rule model, not clinical values.</p></div>' +
      switches.map(function (w) { return '<button class="lsw' + (w.block ? ' block' : '') + '" type="button" data-lab="toggle" data-k="' + w.k + '" disabled><i></i>' + w.label + '</button>'; }).join('');
    function render() {
      m = model(s);
      var q = function (sel) { return ctx.all(sel); };
      Array.prototype.forEach.call(q('.pc-f'), function (g) {
        var f = g.getAttribute('data-f'), on = f === 'gas' ? m.gastrin > 0 : f === 'his' ? m.ecl > 0 : f === 'ach' ? !!s.ach : f === 'som' ? !!s.som : f === 'pg' ? !!(s.pg || s.miso) : false;
        g.classList.toggle('gone', !on);
      });
      Array.prototype.forEach.call(q('.pc-m'), function (g) {
        var k = g.getAttribute('data-m'), on = k === 'camp' ? m.camp > 0 : k === 'ca1' ? m.achE > 0 : m.gasE > 0;
        g.classList.toggle('gone', !on);
      });
      Array.prototype.forEach.call(q('.pc-x'), function (g) {
        var k = g.getAttribute('data-x'), on = k === 'h2' ? s.bH2 : k === 'm3' ? s.bM : k === 'cckb' ? s.bCCK : k === 'pump' ? s.ppi : 0;
        g.classList.toggle('gone', !on);
      });
      ctx.sel('[data-part="ecl"]').classList.toggle('pc-on', m.ecl > 0);
      ctx.sel('[data-part="gcell"]').classList.toggle('pc-on', m.gastrin > 0);
      ctx.sel('[data-part="gcell"]').classList.toggle('pc-dim', !!(s.gas && (s.som || s.oct)));
      ctx.sel('[data-part="vagus"]').classList.toggle('pc-on', !!s.ach);
      ctx.sel('[data-part="dcell"]').classList.toggle('pc-on', !!s.som);
      ctx.sel('[data-part="pgsrc"]').classList.toggle('pc-on', !!(s.pg || s.miso));
      ctx.sel('[data-part="h2"]').classList.toggle('pc-act', m.ecl > 0 && !s.bH2);
      ctx.sel('[data-part="m3"]').classList.toggle('pc-act', m.achE > 0);
      ctx.sel('[data-part="cckb"]').classList.toggle('pc-act', m.gasE > 0);
      var n = m.drive > 0.66 ? 3 : m.drive > 0.33 ? 2 : m.drive > 0.1 ? 1 : 0;   // pumps moved from the tubulovesicles into the membrane
      Array.prototype.forEach.call(q('.pc-p'), function (p) {
        var i = +p.getAttribute('data-i'), inM = i < n;
        p.style.transform = inM ? 'translate(60px,0px)' : 'translate(0px,0px)';
        p.querySelector('.pc-ves').style.opacity = inM ? 0 : 1;
      });
      var pct = Math.round(m.out * 100), ph = pH(s, m.out);
      var b = document.getElementById('pcbar'); if (b) b.style.width = pct + '%';
      var t = document.getElementById('pcpct'); if (t) t.textContent = pct + '%';
      ctx.sel('.pc-ph').textContent = 'pH ≈ ' + ph;
      ctx.sel('.pc-acid').setAttribute('opacity', Math.max(0, (6.8 - ph) / 6) * 0.42);
      Array.prototype.forEach.call(ctx.ctl.querySelectorAll('.lsw'), function (bt) { var k = bt.getAttribute('data-k'); bt.classList.toggle('on', !!s[k]); bt.disabled = lockSw; });
    }
    // H+ leaving the active pumps
    var iv = setInterval(function () {
      if (!live || !hp.isConnected) return;
      var n = m.drive > 0.66 ? 3 : m.drive > 0.33 ? 2 : m.drive > 0.1 ? 1 : 0;
      for (var i = 0; i < n; i++) {
        if (Math.random() > m.out * 0.9 + 0.02) continue;
        var t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        t.setAttribute('x', 508); t.setAttribute('y', [110, 170, 230][i] + 4); t.setAttribute('class', 'pc-h');
        t.style.setProperty('--dy', (Math.random() * 120 - 40) + 'px');
        t.textContent = 'H⁺'; hp.appendChild(t);
        setTimeout(function (e) { return function () { if (e.parentNode) e.parentNode.removeChild(e); }; }(t), 2300);
      }
    }, 160);
    ctx.cleanup(function () { live = false; clearInterval(iv); });
    ctx.toggles(function (k) { if (lockSw) return; s[k] = s[k] ? 0 : 1; if (k === 'ppi' && s[k]) s.bH2 = s.bH2; render(); ctx.api.sfx.tick(); });
    render();
    return {
      set: function (o) { for (var k in o) s[k] = o[k]; render(); },
      free: function (on) { lockSw = !on; render(); },
      state: s
    };
  }
  // run a chain of predictions on the cell, then free play
  function chain(ctx, sim, seq, freeText) {
    var k = 0;
    function go() {
      if (k >= seq.length) {
        ctx.clearQ(); sim.free(true);
        ctx.fb(freeText || 'Now it’s yours: flip the switches and watch the cell. Go on when you’re ready.');
        ctx.next('Next stage'); return;
      }
      var p = seq[k++];
      ctx.predict({ q: p.q, opts: p.opts, a: p.a, why: p.why, wait: 1700,
        before: function () { if (p.start) sim.set(p.start); },
        after: function () { sim.set(p.set); },
        then: function () { ctx.button(k < seq.length ? 'Next' : 'Free play', go); } });
    }
    go();
  }
  var ALLOFF = { ach: 0, gas: 0, his: 0, som: 0, pg: 0, bH2: 0, bM: 0, bCCK: 0, ppi: 0, anta: 0, oct: 0, miso: 0 };
  function merge(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) o[k] = b[k]; return o; }

  var PHYS_PARTS = {
    lumen: { name: 'Gland lumen', info: 'HCl brings the stomach to pH 1–2. Its job: turn inactive pepsinogen into active pepsin, which starts protein digestion.' },
    ca: { name: 'Carbonic anhydrase', info: 'Inside the cell: CO₂ + H₂O → H₂CO₃ → H⁺ + HCO₃⁻.' },
    pump: { name: 'H⁺–K⁺ ATPase', info: 'The proton pump on the apical membrane: H⁺ out into the lumen, K⁺ in, using ATP. All three stimulators end here (omeprazole blocks it). Their second messengers move the pumps from vesicles into the membrane.' },
    clch: { name: 'Cl⁻ channel', info: 'On the apical membrane: Cl⁻ follows H⁺ into the lumen.' },
    exch: { name: 'HCO₃⁻/Cl⁻ exchanger', info: 'On the basolateral membrane: HCO₃⁻ goes into the blood in exchange for Cl⁻. The acid goes one way, its partner base the other.' },
    h2: { name: 'H₂ receptor', info: 'Histamine’s receptor. Gs → cAMP. Blocked by cimetidine.' },
    m3: { name: 'M₃ receptor', info: 'Acetylcholine’s receptor. Gq → IP₃/Ca²⁺. Blocked by atropine.' },
    cckb: { name: 'CCK-B receptor', info: 'Gastrin’s receptor. Gq → IP₃/Ca²⁺.' },
    sstr: { name: 'Somatostatin receptor', info: 'Somatostatin inhibits the parietal cell itself through Gi: less cAMP.' },
    pgr: { name: 'Prostaglandin receptor', info: 'Prostaglandins inhibit the parietal cell through Gi: less cAMP. They inhibit the ECL cells too.' },
    gcell: { name: 'G cell', info: 'In the antrum. Sends gastrin into the circulation, not the ducts: gastrin is a hormone (endocrine).' },
    ecl: { name: 'ECL cell', info: 'Enterochromaffin-like cell. Releases histamine onto its neighbour (paracrine). ACh and gastrin also release histamine from it: potentiation.' },
    vagus: { name: 'Vagus nerve', info: 'Releases acetylcholine onto the cell (neurocrine).' },
    dcell: { name: 'D cell', info: 'Releases somatostatin, which inhibits the G cells (less gastrin), the ECL cells (less histamine) and the parietal cell (less cAMP).' },
    pgsrc: { name: 'Prostaglandins', info: 'They inhibit the ECL cells and the parietal cell (Gi, less cAMP).' }
  };
  var PHYS_SW = [{ k: 'ach', label: 'Vagus (ACh)' }, { k: 'gas', label: 'Gastrin' }, { k: 'his', label: 'Histamine' }, { k: 'som', label: 'Somatostatin', block: true }, { k: 'pg', label: 'Prostaglandins', block: true }];

  var iconCell = '<svg viewBox="0 0 36 36" fill="none" stroke-width="2" stroke-linecap="round" style="color:#aa9df2" stroke="currentColor"><rect x="5" y="7" width="22" height="22" rx="7"/><circle cx="14" cy="20" r="4" fill="currentColor" stroke="none"/><path d="M27 12 h5 M27 18 h5 M27 24 h5"/><path d="M19 9 l-3 6 h4 l-3 6" stroke-width="1.8"/></svg>';
  var iconPill = '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" style="color:#f08ab8"><rect x="4" y="12" width="28" height="12" rx="6" transform="rotate(-35 18 18)"/><path d="M14 11 L22 25" /><circle cx="29" cy="7" r="2.4" fill="currentColor" stroke="none"/></svg>';

  window.LXLAB.add({
    id: 'stomach-physio', lid: 'physio-02-gastric-secretion', subject: 'physio', kind: 'Simulation', icon: iconCell,
    title: 'Switch on the parietal cell',
    blurb: 'Flip the vagus, gastrin and histamine on, predict what the cell does, then hit the brakes.',
    minutes: '8–10 min', sources: 'Physiology · Gastric secretion (the parietal cell, stimulators, brakes, barrier, phases)',
    cards: ['physio-02-gastric-secretion:how-the-parietal-cell-makes-hcl', 'physio-02-gastric-secretion:the-three-stimulators-of-acid', 'physio-02-gastric-secretion:the-brakes-on-acid', 'physio-02-gastric-secretion:the-three-phases'],
    svg: function () { return cellSvg('M₃'); },
    parts: PHYS_PARTS,
    stages: [
      { type: 'explore', title: 'Inside the parietal cell', min: 4,
        text: 'The cell that makes HCl, with the three signals that switch it on and the two brakes. Tap at least four things.',
        parts: ['ca', 'pump', 'clch', 'exch', 'h2', 'm3', 'cckb', 'ecl', 'gcell', 'vagus', 'dcell', 'pgsrc', 'lumen'] },
      { type: 'sim', title: 'Switch it on', labels: true,
        text: 'Predict first, then watch. The pumps sit in vesicles until a signal moves them into the membrane.',
        run: function (ctx) {
          var sim = cellSim(ctx, PHYS_SW);
          chain(ctx, sim, [
            { q: 'Histamine from the ECL cell reaches the H₂ receptor. Which second messenger rises inside the cell?', opts: ['cAMP, through Gs', 'IP₃/Ca²⁺, through Gq', 'cGMP', 'None: histamine acts outside the cell'], a: 0,
              start: ALLOFF, set: { his: 1 }, why: 'Histamine → H₂ → Gs → cAMP. The messenger moves pumps from the vesicles into the membrane, and acid goes up.' },
            { q: 'Switch histamine off and fire the vagus: ACh on M₃. Apart from its own signal, what else does ACh do?', opts: ['It also releases histamine from the ECL cells', 'It blocks the gastrin receptor', 'It closes the proton pump', 'Nothing else'], a: 0,
              start: { his: 0 }, set: { ach: 1 }, why: 'Potentiation: ACh (and gastrin) also release histamine from the ECL cells. ACh’s own route is Gq → IP₃/Ca²⁺. Look: the ECL cell lit up although histamine is “off”.' },
            { q: 'Now gastrin, from the G cells in the antrum. How does it reach the parietal cell?', opts: ['Through the blood (endocrine)', 'From a nerve ending (neurocrine)', 'By diffusing from the cell next door (paracrine)'], a: 0,
              set: { gas: 1 }, why: 'Gastrin is a hormone: G cells send it into the circulation. Histamine is paracrine, ACh neurocrine. Gastrin’s receptor is CCK-B (Gq → IP₃/Ca²⁺).' },
            { q: 'Everything is on. Somatostatin arrives from the D cells. What happens to acid?', opts: ['It falls: less gastrin, less histamine and less cAMP', 'It rises: somatostatin is a fourth stimulator', 'Nothing: somatostatin only works in the intestine'], a: 0,
              set: { his: 1, som: 1 }, why: 'Somatostatin inhibits the G cells, the ECL cells and the parietal cell itself (Gi, less cAMP). Prostaglandins brake the ECL and parietal cells the same way.' }
          ]);
        } },
      { type: 'order', title: 'Make the acid', labels: true,
        text: 'The four steps in order. Each one lights up on the cell.',
        items: ['Inside: CO₂ + H₂O → H₂CO₃ (carbonic anhydrase) → H⁺ + HCO₃⁻', 'Apical: the H⁺–K⁺ ATPase pumps H⁺ into the lumen for K⁺ (uses ATP)', 'Basolateral: HCO₃⁻ goes into the blood in exchange for Cl⁻', 'Apical: Cl⁻ follows H⁺ into the lumen through Cl⁻ channels'],
        parts: ['ca', 'pump', 'exch', 'clch'],
        why: 'H⁺ out to the lumen, HCO₃⁻ out to the blood: the acid goes one way, its partner base the other.' },
      { type: 'tap', title: 'Find it', n: 6,
        text: 'The labels are gone. Tap it on the cell.',
        only: ['ca', 'pump', 'clch', 'exch', 'h2', 'm3', 'cckb', 'sstr', 'pgr', 'ecl', 'gcell', 'vagus', 'dcell', 'pgsrc'],
        prompts: [
          { q: 'The receptor that works through <b>cAMP</b>.', part: 'h2' },
          { q: 'The receptor that <b>atropine</b> blocks.', part: 'm3' },
          { q: 'Gastrin’s receptor.', part: 'cckb' },
          { q: 'The last step that all three stimulators end on.', part: 'pump' },
          { q: 'Where HCO₃⁻ leaves the cell.', part: 'exch' },
          { q: 'The enzyme that makes H₂CO₃.', part: 'ca' },
          { q: 'The cell that releases histamine.', part: 'ecl' },
          { q: 'The cell that releases somatostatin.', part: 'dcell' },
          { q: 'The cell whose product travels in the blood.', part: 'gcell' }
        ] },
      { type: 'sort', title: 'Which phase?', labels: true,
        text: 'Each stimulus belongs to one of the three phases of secretion.',
        bins: ['Cephalic 20%', 'Gastric 70%', 'Intestinal 10%'],
        items: [['Sight, smell and taste of food', 0], ['Chewing', 0], ['Distension of the stomach', 1], ['More peptides in the stomach', 1], ['Acid and nutrients in the upper intestine', 2], ['Secretin, CCK and other duodenal hormones', 2]],
        why: '20–70–10: thinking of food (cephalic, through the vagus) 20%, food in the stomach 70%, food in the intestine 10%, and that last phase lowers HCl.' },
      { type: 'choice', title: 'Think it through', labels: true,
        qs: [
          { q: 'Which stimulator works through <b>cAMP</b>?', opts: ['Histamine', 'Acetylcholine', 'Gastrin', 'All three'], a: 0, glow: ['h2'], why: 'Only histamine (H₂ → Gs → cAMP). ACh and gastrin use IP₃/Ca²⁺.' },
          { q: 'Of everything the stomach secretes, which is the <b>only essential</b> one?', opts: ['Intrinsic factor', 'HCl', 'Pepsinogen', 'Mucus'], a: 0, why: 'Intrinsic factor, needed to absorb vitamin B₁₂ in the ileum. Without it: pernicious anaemia.' },
          { q: 'After a gastrectomy, vitamin B₁₂ must be…', opts: ['Injected: there’s no intrinsic factor left to absorb it', 'Swallowed in bigger doses', 'Stopped: it’s no longer needed'], a: 0, why: 'No stomach, no intrinsic factor, so B₁₂ taken by mouth isn’t absorbed.' },
          { q: 'The lumen is pH 2, yet the cell surface stays near pH 7. Why?', opts: ['HCO₃⁻ buffers the acid inside a thick mucus layer', 'The surface cells make no acid', 'Pepsin neutralises the acid'], a: 0, why: 'The mucosal barrier: HCO₃⁻-rich secretion trapped in viscous mucus.' },
          { q: 'Pepsin does about how much of protein digestion?', opts: ['About 20%', 'About 70%', 'All of it'], a: 0, why: 'About 20%. Its special skill: the collagen in meat.' }
        ] }
    ]
  });

  var PH_PARTS = merge(PHYS_PARTS, {
    lumen: { name: 'Gland lumen', info: 'Antacids work here: they neutralise the HCl that’s already been made.' },
    pump: { name: 'H⁺/K⁺ ATPase', info: 'The proton pump, the last step. PPIs (omeprazole, esomeprazole, lansoprazole, pantoprazole, rabeprazole) block it irreversibly.' },
    h2: { name: 'H₂ receptor', info: 'Cimetidine, ranitidine, famotidine and nizatidine block it competitively.' },
    m3: { name: 'Muscarinic receptor', info: 'Acetylcholine’s receptor. Pirenzepine and telenzepine are the M1 blockers in your pharmacology notes (the physiology lecture names the parietal cell’s receptor M₃).' },
    cckb: { name: 'Gastrin receptor', info: 'Proglumide blocks it.' },
    pgr: { name: 'Prostaglandin receptor', info: 'Prostaglandins lower adenylate cyclase → less cAMP → less acid. Misoprostol is a synthetic PGE1 analogue.' },
    gcell: { name: 'G cell', info: 'Somatostatin and octreotide mean less gastrin is secreted.' }
  });
  var PH_SW = [{ k: 'ach', label: 'Vagus' }, { k: 'gas', label: 'Gastrin' }, { k: 'his', label: 'Histamine' },
    { k: 'bH2', label: 'H₂ blocker', block: true }, { k: 'bM', label: 'Pirenzepine', block: true }, { k: 'bCCK', label: 'Proglumide', block: true },
    { k: 'ppi', label: 'Omeprazole', block: true }, { k: 'miso', label: 'Misoprostol', block: true }, { k: 'anta', label: 'Antacid', block: true }];

  window.LXLAB.add({
    id: 'stomach-pharma', lid: 'pharma-01-peptic-ulcer', subject: 'pharma', kind: 'Simulation', icon: iconPill,
    title: 'Shut down the acid',
    blurb: 'Put each ulcer drug on its target, predict what blocking does, then pick the drug for the patient.',
    minutes: '8–10 min', sources: 'Pharmacology · Treatment of peptic ulcer (acid control, antacids, PPIs, H₂ blockers, quick choice)',
    cards: ['pharma-01-peptic-ulcer:how-the-parietal-cell-makes-acid', 'pharma-01-peptic-ulcer:h2-blockers-what-they-do', 'pharma-01-peptic-ulcer:proton-pump-inhibitors-ppis', 'pharma-01-peptic-ulcer:m1-blockers-and-gastrin-antagonists', 'pharma-01-peptic-ulcer:misoprostol-prostaglandin-e1', 'pharma-01-peptic-ulcer:antacids-how-they-work-and-the-two-class', 'pharma-01-peptic-ulcer:which-ulcer-drug-quick-choice'],
    svg: function () { return cellSvg('Muscarinic'); },
    parts: PH_PARTS,
    stages: [
      { type: 'explore', title: 'The targets', min: 3,
        text: 'Every acid drug hits one of these. Tap at least three to see which drugs act there.',
        parts: ['h2', 'm3', 'cckb', 'pump', 'pgr', 'gcell', 'lumen'] },
      { type: 'tap', title: 'Where does it act?', n: 6,
        text: 'The labels are gone. Put the drug on its target.',
        only: ['h2', 'm3', 'cckb', 'pump', 'pgr', 'gcell', 'lumen', 'ca', 'exch', 'clch', 'ecl', 'vagus', 'dcell', 'sstr'],
        prompts: [
          { q: '<b>Cimetidine</b> (or ranitidine, famotidine): where does it act?', part: 'h2', why: 'A competitive H₂ blocker. H₂, not H₁.' },
          { q: '<b>Omeprazole</b>: where does it act?', part: 'pump', why: 'An irreversible block of the H⁺/K⁺ ATPase, the last step.' },
          { q: '<b>Pirenzepine</b>: which receptor family does it block?', part: 'm3', why: 'Pirenzepine and telenzepine (the “-zepine” pair) block muscarinic M1 receptors.' },
          { q: '<b>Proglumide</b>: where does it act?', part: 'cckb', why: 'It blocks the gastrin receptor.' },
          { q: '<b>Misoprostol</b>: where does it act?', part: 'pgr', why: 'A synthetic PGE1: less cAMP → less HCl and pepsin, plus more mucus, bicarbonate and blood supply.' },
          { q: '<b>Octreotide</b>: which cell does it quiet?', part: 'gcell', why: 'Somatostatin and octreotide mean less gastrin is secreted.' },
          { q: '<b>Antacids</b>: where do they work?', part: 'lumen', why: 'They neutralise the HCl already there; they don’t stop the cell making it.' }
        ] },
      { type: 'sim', title: 'Block it', labels: true,
        text: 'All three stimulators are on. Predict, then give the drug.',
        run: function (ctx) {
          var sim = cellSim(ctx, PH_SW), ON = merge(ALLOFF, { ach: 1, gas: 1, his: 1 });
          chain(ctx, sim, [
            { q: 'Give an <b>H₂ blocker</b>. ACh and gastrin are still on. What happens to acid?', opts: ['It falls a lot: less of all acid secretion, basal and stimulated', 'It stops completely', 'It doesn’t change: ACh and gastrin take over'], a: 0,
              start: ON, set: { bH2: 1 }, why: 'H₂ blockers lower all acid secretion (basal, stimulated and drug-induced), since ACh and gastrin work partly by releasing histamine. But ACh and gastrin still act, so it doesn’t reach zero.' },
            { q: 'Swap it for <b>omeprazole</b>, all three still on. What happens?', opts: ['Acid falls to almost nothing: the last step is blocked', 'Only histamine’s share stops', 'Acid rises'], a: 0,
              start: { bH2: 0 }, set: { ppi: 1 }, why: 'All three signals end on the H⁺/K⁺ ATPase, so blocking it stops them all. Gastrin goes up (that’s one of its effects).' },
            { q: 'Omeprazole’s half-life is about 1 hour. How long does its effect last?', opts: ['2–3 days, until the cell makes new pumps', 'About 1 hour', 'About 2–3 weeks'], a: 0,
              set: {}, why: 'The block is irreversible, so it outlasts the drug in the blood. PPIs are prodrugs, switched on by acid in the parietal cell’s canaliculi.' },
            { q: 'Stop the omeprazole and give an <b>antacid</b>. What changes?', opts: ['The pH in the lumen rises, but the cell keeps making acid', 'The cell stops making acid', 'Nothing at all'], a: 0,
              start: { ppi: 0 }, set: { anta: 1 }, why: 'Antacids neutralise the HCl already there. Watch the meter: secretion is still high, only the pH changed.' }
          ], 'Now it’s yours: switch stimulators and drugs on and off. Go on when you’re ready.');
        } },
      { type: 'sort', title: 'Systemic or local?', labels: true,
        text: 'Is the antacid absorbed (systemic) or not (local)?',
        bins: ['Systemic (absorbed)', 'Local (not absorbed)'],
        items: [['Sodium bicarbonate', 0], ['Calcium carbonate', 0], ['Magnesium hydroxide', 1], ['Magnesium trisilicate', 1], ['Aluminium hydroxide', 1]],
        why: 'Systemic (NaHCO₃, CaCO₃) can cause systemic alkalosis. Magnesium and aluminium salts stay local.' },
      { type: 'sort', title: 'Moves the bowel, or arrests it?', labels: true,
        text: 'Which side effect does each one have?',
        bins: ['Diarrhoea', 'Constipation'],
        items: [['Magnesium hydroxide', 0], ['Magnesium trisilicate', 0], ['Misoprostol', 0], ['Aluminium hydroxide', 1], ['Sucralfate (it has aluminium)', 1]],
        why: 'Magnesium = Moves the bowel. Aluminium = Arrests it. Magaldrate (both) balances them out.' },
      { type: 'choice', title: 'Which drug for this patient?', labels: true,
        qs: [
          { q: 'Takes NSAIDs and needs an ulcer prevented.', opts: ['Misoprostol', 'Sodium bicarbonate', 'Carbenoxolone', 'Sucralfate with an antacid'], a: 0, why: 'Misoprostol is best for preventing NSAID ulcers (NSAIDs lower prostaglandins).' },
          { q: 'Zollinger–Ellison syndrome.', opts: ['A PPI (omeprazole)', 'Magnesium trisilicate', 'Misoprostol', 'Colloidal bismuth'], a: 0, why: 'A PPI is the drug of choice in Zollinger–Ellison.' },
          { q: 'Renal failure with high phosphate, needs an antacid.', opts: ['Aluminium hydroxide', 'Magnesium hydroxide', 'Calcium carbonate', 'Sodium bicarbonate'], a: 0, why: 'Aluminium hydroxide blocks phosphate absorption, which helps in hyperphosphataemia.' },
          { q: 'Pregnant. Which of these do your notes say <b>never</b> to give?', opts: ['Misoprostol', 'Aluminium hydroxide', 'Magaldrate', 'Colloidal bismuth'], a: 0, why: 'Misoprostol contracts the uterus → abortion.' },
          { q: 'On warfarin. Which H₂ blocker should be avoided?', opts: ['Cimetidine', 'Ranitidine', 'Famotidine', 'Nizatidine'], a: 0, why: 'Cimetidine is an enzyme inhibitor: warfarin builds up → bleeding.' },
          { q: 'H. pylori eradication is…', opts: ['2–3 antibiotics + a PPI (+ bismuth) for 2 weeks, then a PPI for 6 months', 'Vancomycin for 2 weeks', 'A PPI alone for 2 weeks'], a: 0, fixed: false, why: 'Metronidazole, amoxicillin, clarithromycin + a PPI + colloidal bismuth for two weeks, then a PPI for 6 months. Vancomycin is not suitable.' }
        ] }
    ]
  });
})();
