/* Lab · Microbiology · How H. pylori survives the stomach.
   Facts from "Helicobacter pylori" (micro-01-h-pylori): morphology, survival in the mucus, virulence factors, biopsy, culture,
   the rapid urease test and the non-invasive tests. The pH gradient across the mucus (about 2 to about 7) is from the
   physiology lecture's mucosal barrier card. */
(function () {
  if (!window.LXLAB) return;
  var lab = window.LXLAB.label;
  function part(id, inner, cls) { return '<g data-part="' + id + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + inner + '</g>'; }

  function bug() {   // the moving organism, drawn around (0, 0)
    return '<g class="mi-ure gone"><circle r="50" fill="#7fd6ff" fill-opacity=".14" stroke="#7fd6ff" stroke-opacity=".6" stroke-dasharray="4 5"/>' +
        '<text class="lt" x="-40" y="-26" font-size="11">NH₃</text><text class="lt" x="18" y="-34" font-size="11">NH₃</text><text class="lt" x="26" y="34" font-size="11">NH₃</text><text class="lt" x="-38" y="38" font-size="11">NH₃</text></g>' +
      '<g class="mi-fl"><path d="M-28 4 c-8 -8 -14 6 -22 0 s-12 -7 -18 2 M-28 2 c-8 -12 -16 -2 -24 -8 s-10 -6 -16 0 M-27 7 c-6 2 -12 12 -20 8 s-10 4 -16 8" stroke="#ffd6e0" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>' +
      '<path d="M-26 4 C-18 -10 -8 -10 0 0 S18 10 26 -4" stroke="#6a1f34" stroke-width="12" fill="none" stroke-linecap="round"/>' +
      '<path d="M-26 4 C-18 -10 -8 -10 0 0 S18 10 26 -4" stroke="#ff8fa8" stroke-width="8" fill="none" stroke-linecap="round"/>' +
      '<g class="mi-adh gone" stroke="#ffe08a" stroke-width="2" stroke-linecap="round"><path d="M-12 2 l-2 9 M2 8 l0 9 M16 6 l2 9"/><g fill="#ffe08a" stroke="none"><circle cx="-14" cy="12" r="2.4"/><circle cx="2" cy="18" r="2.4"/><circle cx="18" cy="16" r="2.4"/></g></g>';
  }

  function svg() {
    var hs = '', k, H = [[40, 44], [96, 112], [152, 36], [206, 88], [262, 128], [318, 52], [356, 108], [28, 134], [232, 22], [122, 74], [300, 140], [70, 90], [180, 128], [340, 18]];
    for (k = 0; k < H.length; k++) hs += '<text class="lt" x="' + H[k][0] + '" y="' + H[k][1] + '" font-size="12" style="fill:#ff9d6b">H⁺</text>';
    var epi = '';
    for (k = 0; k < 10; k++) {
      var x = k * 64;
      epi += '<rect x="' + (x + 1) + '" y="300" width="62" height="110" rx="6" fill="#f0b6c9" stroke="#b56a8a" stroke-width="1.2"/><rect x="' + (x + 4) + '" y="303" width="56" height="30" rx="5" fill="#fbeff4"/><ellipse cx="' + (x + 32) + '" cy="384" rx="10" ry="14" fill="#5b3f9c"/>';
    }
    var dmg = '<g class="mi-dmg gone"><g fill="#fff" stroke="#b56a8a" stroke-width="1"><circle cx="276" cy="352" r="9"/><circle cx="296" cy="364" r="6"/><circle cx="350" cy="350" r="10"/><circle cx="366" cy="370" r="6"/><circle cx="336" cy="372" r="5"/></g>' +
      '<path d="M256 300 l6 -6 l6 6 l6 -6 l6 6 M320 300 l6 -6 l6 6 l6 -6 l6 6" stroke="#ff5b6e" stroke-width="2" fill="none"/></g>';
    var inf = '<g class="mi-inf gone">' + [[200, 446], [330, 440], [456, 452], [300, 392]].map(function (p) {
      return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="13" fill="#f7d9f0" stroke="#a56aa0" stroke-width="1.2"/><g fill="#5b3f9c"><circle cx="' + (p[0] - 5) + '" cy="' + (p[1] - 3) + '" r="3.6"/><circle cx="' + (p[0] + 4) + '" cy="' + (p[1] - 4) + '" r="3.6"/><circle cx="' + p[0] + '" cy="' + (p[1] + 4) + '" r="3.6"/></g>';
    }).join('') + '<text class="lt" x="628" y="474" text-anchor="end" font-size="11">neutrophils: inflammation</text></g>';
    return '<svg viewBox="0 0 640 480" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="H. pylori in the stomach lining">' +
      '<defs><linearGradient id="miMu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b5874"/><stop offset="1" stop-color="#5ab4a5"/></linearGradient></defs>' +
      part('lumen', '<rect width="640" height="152" fill="#2b1431"/>' + hs + lab(24, 24, 'Lumen · pH 1–2')) +
      part('mucus', '<path d="M0 150 C80 140 160 160 240 150 S400 140 480 152 S600 146 640 150 V300 H0 Z" fill="url(#miMu)" opacity=".92"/>' +
        '<g fill="#ffffff" opacity=".18"><circle cx="80" cy="200" r="3"/><circle cx="170" cy="250" r="2"/><circle cx="420" cy="210" r="3"/><circle cx="560" cy="260" r="2"/><circle cx="500" cy="180" r="2"/></g>' +
        '<text class="lt" x="628" y="172" text-anchor="end" font-size="11">pH ≈ 2</text><text class="lt" x="628" y="292" text-anchor="end" font-size="11">pH ≈ 7</text>' + lab(24, 178, 'Mucus layer')) +
      part('epi', epi + lab(24, 326, 'Epithelium (mucus-secreting cells)')) +
      '<rect y="410" width="640" height="70" fill="#3a1f33"/><path d="M0 460 C120 450 240 470 360 458 S560 452 640 462" stroke="#c8344f" stroke-width="10" fill="none"/>' +
      dmg + inf +
      '<g class="mi-hp" style="transform:translate(110px,78px) rotate(12deg)">' + bug() + '</g>' +
      // close up of the organism
      '<g class="mi-inset"><rect x="376" y="6" width="258" height="146" rx="14" fill="#120f28" stroke="#5fcf9b" stroke-opacity=".5"/><text class="tag" x="390" y="24">close up</text>' +
        part('flag', '<path class="hit" d="M436 94 c-10 -10 -18 8 -28 0 s-14 -10 -22 2"/><path d="M436 94 c-10 -10 -18 8 -28 0 s-14 -10 -22 2 M436 90 c-10 -14 -20 -2 -30 -10 s-12 -8 -18 -2 M438 98 c-8 0 -16 14 -26 8 s-12 4 -18 10" stroke="#ffd6e0" stroke-width="2.2" fill="none" stroke-linecap="round"/>' + lab(404, 134, 'Flagella', 'middle')) +
        part('body', '<path d="M440 92 C458 62 482 62 500 82 S542 102 560 72" stroke="#6a1f34" stroke-width="24" fill="none" stroke-linecap="round"/><path d="M440 92 C458 62 482 62 500 82 S542 102 560 72" stroke="#ff8fa8" stroke-width="19" fill="none" stroke-linecap="round"/>' + lab(506, 30, 'Spiral body', 'middle')) +
        part('ure', '<g fill="#7fd6ff" stroke="#0b3a55" stroke-width="1"><path d="M466 70 l5 -3 l5 3 v5 l-5 3 l-5 -3 z"/><path d="M486 74 l5 -3 l5 3 v5 l-5 3 l-5 -3 z"/><path d="M514 88 l5 -3 l5 3 v5 l-5 3 l-5 -3 z"/><path d="M536 88 l5 -3 l5 3 v5 l-5 3 l-5 -3 z"/></g>' + lab(440, 52, 'Urease', 'middle')) +
        part('adh', '<g stroke="#ffe08a" stroke-width="2"><path d="M452 100 l-2 7 M500 94 l0 8 M526 104 l1 7 M552 88 l2 7"/></g><g fill="#ffe08a"><circle cx="450" cy="109" r="3.5"/><circle cx="500" cy="104" r="3.5"/><circle cx="527" cy="113" r="3.5"/><circle cx="554" cy="97" r="3.5"/></g>' + lab(486, 136, 'Adhesins', 'middle')) +
        part('vaca', '<g fill="#c38cff" stroke="#4a2a80" stroke-width="1"><circle cx="580" cy="58" r="5"/><circle cx="594" cy="46" r="4"/><circle cx="602" cy="64" r="4.5"/></g>' + lab(616, 38, 'VacA', 'end')) +
        part('caga', '<path class="hit" d="M552 94 L584 118"/><path d="M552 94 L584 118" stroke="#ff7a5c" stroke-width="3" stroke-linecap="round"/><path d="M578 118 L588 122 L584 112 Z" fill="#ff7a5c"/>' + lab(604, 136, 'CagA', 'middle')) +
      '</g>' +
      '</svg>';
  }

  function benchSvg() {
    var col = '';
    [[92, 330], [118, 350], [104, 372], [132, 318], [140, 364], [84, 352], [124, 386], [150, 340]].forEach(function (p) { col += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="#fff" fill-opacity=".72"/>'; });
    var rods = '';
    [[514, 330, 20], [540, 346, -30], [528, 366, 60], [552, 322, 10], [506, 352, -50], [548, 372, 30]].forEach(function (p) { rods += '<path d="M' + (p[0] - 7) + ' ' + (p[1] + 2) + ' c3 -5 6 -5 7 -1 s4 4 7 -1" stroke="#2a1606" stroke-width="2.6" fill="none" transform="rotate(' + p[2] + ' ' + p[0] + ' ' + p[1] + ')"/>'; });
    return '<svg viewBox="0 0 640 480" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A bench with the tests for H. pylori">' +
      '<rect x="20" y="236" width="600" height="6" rx="3" fill="#ffffff14"/>' +
      part('rut', '<rect x="54" y="70" width="112" height="112" rx="16" fill="#e9e4f7" stroke="#9a92c4" stroke-width="2"/><circle class="mi-well" cx="110" cy="126" r="34" fill="#ffd84d" stroke="#8a7a2a" stroke-width="2"/>' + lab(110, 210, 'Rapid urease test', 'middle')) +
      part('ubt', '<circle cx="292" cy="118" r="34" fill="#c9b6a6" stroke="#6b574a" stroke-width="2"/><path d="M262 150 C262 186 322 186 322 150" fill="#c9b6a6" stroke="#6b574a" stroke-width="2"/><circle cx="304" cy="112" r="3" fill="#3a2a20"/>' +
        '<path d="M326 124 C340 122 346 116 352 112" stroke="#9a92c4" stroke-width="4" fill="none"/><rect x="352" y="84" width="46" height="60" rx="14" fill="#e9e4f7" fill-opacity=".85" stroke="#9a92c4" stroke-width="2"/>' +
        '<g class="mi-co2 gone"><text class="lt" x="356" y="108" font-size="10">¹⁴CO₂</text><text class="lt" x="362" y="130" font-size="10">¹⁴CO₂</text></g>' + lab(320, 210, 'Urea breath test', 'middle')) +
      part('stool', '<rect x="500" y="74" width="40" height="100" rx="10" fill="#e9e4f7" stroke="#9a92c4" stroke-width="2"/><rect x="496" y="64" width="48" height="16" rx="5" fill="#8a6a4a"/><rect x="504" y="132" width="32" height="38" rx="6" fill="#7a5638"/>' +
        '<g fill="#ffffff22" stroke="#9a92c4"><rect x="556" y="110" width="52" height="40" rx="6"/></g><g fill="#5fcf9b"><circle cx="568" cy="122" r="5"/><circle cx="584" cy="122" r="5" fill-opacity=".3"/><circle cx="568" cy="138" r="5" fill-opacity=".3"/><circle cx="584" cy="138" r="5"/></g>' + lab(548, 210, 'Stool antigen (ELISA)', 'middle')) +
      part('plate', '<circle cx="116" cy="350" r="62" fill="#e9e4f7" stroke="#9a92c4" stroke-width="2"/><circle cx="116" cy="350" r="54" fill="#8a1d2e"/>' + col + lab(116, 440, 'Skirrow’s blood agar', 'middle')) +
      part('jar', '<rect x="270" y="286" width="100" height="120" rx="16" fill="#cfe8ff" fill-opacity=".18" stroke="#9ac4ea" stroke-width="2"/><rect x="262" y="276" width="116" height="16" rx="6" fill="#5a6f88"/>' +
        '<g fill="#8a1d2e" stroke="#e9e4f7" stroke-width="1.5"><ellipse cx="320" cy="390" rx="36" ry="7"/><ellipse cx="320" cy="376" rx="36" ry="7"/></g>' +
        '<text class="mi-gas gone lt" x="320" y="330" text-anchor="middle" font-size="12">5% O₂</text><text class="mi-gas gone lt" x="320" y="348" text-anchor="middle" font-size="12">10% CO₂</text>' + lab(320, 440, 'Microaerophilic jar', 'middle')) +
      part('slide', '<rect x="470" y="318" width="160" height="60" rx="4" fill="#e9e4f7" fill-opacity=".9" stroke="#9a92c4"/><circle cx="530" cy="348" r="34" fill="#d9a04a"/>' + rods + lab(550, 440, 'Silver stain of a biopsy', 'middle')) +
      '</svg>';
  }

  var POS = ['translate(110px,78px) rotate(12deg)', 'translate(240px,226px) rotate(38deg)', 'translate(318px,288px) rotate(0deg)'];
  var icon = '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" style="color:#5fcf9b"><path d="M12 22 C14 14 18 14 20 18 S26 22 28 14"/><path d="M12 22 c-3 -2 -5 2 -8 0 M12 21 c-3 -4 -6 -1 -8 -4 M12 23 c-2 2 -4 5 -7 4" stroke-width="1.4"/></svg>';

  window.LXLAB.add({
    id: 'stomach-micro', lid: 'micro-01-h-pylori', subject: 'micro', kind: 'Journey lab', icon: icon,
    title: 'How H. pylori survives the stomach',
    blurb: 'Ride along as it swims into the mucus, hides under its urease cloud and damages the lining. Then catch it on the lab bench.',
    minutes: '7–9 min', sources: 'Microbiology · Helicobacter pylori (morphology, survival, virulence, diagnosis)',
    cards: ['micro-01-h-pylori:what-h-pylori-causes', 'micro-01-h-pylori:morphology', 'micro-01-h-pylori:reservoir-spread-and-survival', 'micro-01-h-pylori:virulence-factors', 'micro-01-h-pylori:biopsy-stains-and-culture', 'micro-01-h-pylori:the-rapid-urease-test', 'micro-01-h-pylori:non-invasive-tests'],
    svg: svg,
    parts: {
      lumen: { name: 'Lumen', info: 'pH 1–2. H. pylori grows at pH 6–7, so it would die here.' },
      mucus: { name: 'Mucus layer', info: 'Fairly acid-proof and a strong buffer, so H. pylori shelters here.' },
      epi: { name: 'Epithelium', info: 'The mucus-secreting cells. H. pylori attaches to them, deep in the mucosa.' },
      body: { name: 'Spiral body', info: 'Small, spiral, <b>Gram-negative</b> rods: comma or S-shaped.' },
      flag: { name: 'Flagella', info: 'Multiple <b>sheathed</b> flagella at <b>one pole</b> (monopolar). Fast motility: it swims into the mucus layer.' },
      ure: { name: 'Urease', info: 'Made in large amounts: urea → CO₂ + ammonia. Its survival in the acid stomach depends on urease, and the lab tests look for it.' },
      adh: { name: 'Adhesins', info: 'Stick to lipids and carbohydrates on the epithelial cells.' },
      vaca: { name: 'VacA', info: 'Vacuolating cytotoxin A: damages the cells.' },
      caga: { name: 'CagA', info: 'Cytotoxin-associated protein, from the Cag pathogenicity island: damages the cells.' },
      rut: { name: 'Rapid urease test', info: 'Biopsy on a medium with urea and a colour indicator: urease splits the urea → the pH shifts → it turns pink.' },
      ubt: { name: 'Urea breath test', info: 'The patient swallows ¹⁴C-labelled urea; urease releases labelled CO₂ in the breath.' },
      stool: { name: 'Stool antigen', info: 'By ELISA: for diagnosis and to follow up treatment.' },
      plate: { name: 'Skirrow’s medium', info: 'Selective blood agar (vancomycin, polymyxin, trimethoprim). Small, round, translucent colonies in 3–6 days at 37 °C.' },
      jar: { name: 'Microaerophilic jar', info: 'It needs oxygen, but less than air: 5% O₂ with 10% CO₂.' },
      slide: { name: 'Silver stain', info: 'Histology sections with Giemsa or silver stain show curved or spiral organisms.' }
    },
    stages: [
      { type: 'explore', title: 'Meet H. pylori', min: 4,
        text: 'The close up shows what it carries. Tap at least four things, in the close up or in the stomach lining.',
        parts: ['body', 'flag', 'ure', 'adh', 'vaca', 'caga', 'lumen', 'mucus', 'epi'] },
      { type: 'sim', title: 'Survive the stomach', labels: true,
        text: 'Predict each move, then watch it happen.',
        run: function (ctx) {
          var hp = ctx.sel('.mi-hp');
          function at(i) { hp.style.transform = POS[i]; }
          function show(sel) { Array.prototype.forEach.call(ctx.all(sel), function (e) { e.classList.remove('gone'); }); }
          var seq = [
            { q: 'It lands in the lumen at pH 1–2. It grows best at pH 6–7. What does it do?', opts: ['Swims down into the mucus with its flagella', 'Stays in the lumen', 'Goes straight into the blood'], a: 0,
              after: function () { at(1); }, why: 'Its fast flagellar motility takes it into the mucus, which is fairly acid-proof and a strong buffer.' },
            { q: 'Some acid still reaches it. What does it make, in large amounts, to survive?', opts: ['Urease: urea → CO₂ + ammonia', 'Catalase', 'Pepsin', 'Oxidase'], a: 0,
              after: function () { show('.mi-ure'); }, why: 'Its survival in the acid stomach depends on urease. The ammonia cloud neutralises the acid around it, like an umbrella.' },
            { q: 'It reaches the epithelium. What holds it there?', opts: ['Adhesins, binding lipids and carbohydrates on the cells', 'Its flagella, wrapped around the cells', 'Its urease'], a: 0,
              after: function () { at(2); show('.mi-adh'); }, why: 'Adhesins stick to the lipids and carbohydrates on the mucus-secreting cells, deep in the mucosa.' },
            { q: 'Now the damage. Which of these injure the epithelial cells?', opts: ['Ammonia, VacA, CagA, proteases and phospholipases', 'Only its flagella', 'Nothing: it’s harmless'], a: 0,
              after: function () { show('.mi-dmg'); show('.mi-inf'); }, why: 'Together they damage the epithelium and set off inflammation: chronic gastritis, and peptic ulcers.' }
          ], k = 0;
          function go() {
            if (k >= seq.length) { ctx.clearQ(); ctx.fb('That’s the whole infection. Go on to catch it in the lab.'); ctx.next('Next stage'); return; }
            var p = seq[k++];
            ctx.predict({ q: p.q, opts: p.opts, a: p.a, why: p.why, wait: 1800, after: p.after, then: function () { ctx.button(k < seq.length ? 'Next' : 'Done', go); } });
          }
          go();
        } },
      { type: 'sort', title: 'What is it for?', labels: true,
        text: 'Each virulence factor has one main job.',
        bins: ['Get in and stay', 'Survive the acid', 'Damage the cells'],
        items: [['Flagella', 0, 'flag'], ['Adhesins', 0, 'adh'], ['Urease', 1, 'ure'], ['VacA', 2, 'vaca'], ['CagA', 2, 'caga'], ['Proteases and phospholipases', 2]],
        why: 'Flagella and adhesins get it there and keep it there, urease keeps it alive, the toxins and enzymes do the damage.' },
      { type: 'sim', title: 'Catch it in the lab', fig: benchSvg, labels: true,
        text: 'Predict what each test shows.',
        run: function (ctx) {
          var seq = [
            { q: 'A biopsy goes on a medium with urea and a colour indicator. H. pylori is there. What do you see?', opts: ['It turns pink: urease splits urea and the pH shifts', 'It stays yellow', 'It turns black'], a: 0,
              after: function () { ctx.sel('.mi-well').style.fill = '#ff6fa8'; ctx.mark('rut', 'lp-hi'); }, why: 'The rapid urease test (CLOtest): yellow is negative, pink is positive.' },
            { q: 'The patient swallows ¹⁴C-labelled urea. What do you look for?', opts: ['Labelled CO₂ in the breath', 'Labelled urea in the urine', 'Ammonia in the blood'], a: 0,
              after: function () { ctx.clear(); ctx.sel('.mi-co2').classList.remove('gone'); ctx.mark('ubt', 'lp-hi'); }, why: 'Urease releases the labelled CO₂, which is breathed out. No endoscope needed.' },
            { q: 'On Skirrow’s medium at 37 °C, which atmosphere does it need?', opts: ['5% O₂ with 10% CO₂ (microaerophilic)', 'Ordinary air', 'No oxygen at all'], a: 0,
              after: function () { ctx.clear(); Array.prototype.forEach.call(ctx.all('.mi-gas'), function (e) { e.classList.remove('gone'); }); ctx.mark('jar', 'lp-hi'); }, why: 'Microaerophilic: it needs oxygen, but less than air. Colonies come up in 3–6 days.' }
          ], k = 0;
          function go() {
            if (k >= seq.length) { ctx.clearQ(); ctx.clear(); ctx.fb('Tap the other tests to read about them, then go on.'); ctx.next('Next stage'); return; }
            var p = seq[k++];
            ctx.predict({ q: p.q, opts: p.opts, a: p.a, why: p.why, wait: 1400, after: p.after, then: function () { ctx.button(k < seq.length ? 'Next' : 'Done', go); } });
          }
          go();
        } },
      { type: 'tap', title: 'Which test?', fig: benchSvg, n: 5,
        text: 'The labels are gone. Tap the right one on the bench.',
        only: ['rut', 'ubt', 'stool', 'plate', 'jar', 'slide'],
        prompts: [
          { q: 'The non-invasive test used to <b>follow up</b> treatment.', part: 'stool' },
          { q: 'Biopsy + urea + a colour indicator.', part: 'rut' },
          { q: 'The patient swallows labelled urea.', part: 'ubt' },
          { q: 'Small, round, translucent colonies after 3–6 days.', part: 'plate' },
          { q: 'Dark curved bacilli in a gastric biopsy section.', part: 'slide' },
          { q: 'Needs oxygen, but only 5% (with 10% CO₂).', part: 'jar' }
        ] },
      { type: 'choice', title: 'Think it through', labels: true,
        qs: [
          { q: 'H. pylori is behind over 90% of which ulcers?', opts: ['Duodenal ulcers', 'Gastric ulcers', 'Oesophageal ulcers'], a: 0, why: 'Duodenal > 90%, gastric 70–80%.' },
          { q: 'How does it look on a Gram stain?', opts: ['Small curved or S-shaped Gram-negative rods', 'Gram-positive cocci in chains', 'Straight Gram-negative rods with flagella all around'], a: 0, glow: ['body'], why: 'Spiral and Gram-negative, with a tuft of sheathed flagella at one pole.' },
          { q: 'Oxidase and catalase?', opts: ['Both positive', 'Oxidase positive, catalase negative', 'Both negative'], a: 0, why: 'Oxidase +, catalase +, typical shape, motile, and a strong urease producer.' },
          { q: 'Its main reservoir, and how it spreads?', opts: ['Man; probably oral–oral in families, or faecal–oral', 'Cattle; through milk', 'Soil; through cuts'], a: 0, why: 'Man is the main reservoir and source.' },
          { q: 'The WHO classes H. pylori as…', opts: ['A group 1 carcinogen', 'Harmless normal flora', 'A parasite'], a: 0, why: 'A risk factor for gastric carcinoma, and linked to MALT lymphoma.' }
        ] }
    ]
  });
})();
