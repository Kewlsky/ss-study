/* Lab · Histology · Inside the fundic gland.
   Facts from "Histology of the stomach" (histo-02-stomach): the mucosa, the fundic gland, its six cells, the parietal cell
   (LM, EM, how it makes HCl), fundic versus pyloric glands. Drawn in H&E colours: nuclei purple, acidophilic = pink, basophilic = blue. */
(function () {
  if (!window.LXLAB) return;
  var lab = window.LXLAB.label;
  var NUC = '#4b3592';

  // one cell of the gland wall. side 'l': basement membrane at x=248, lumen at 296; side 'r': membrane 352, lumen 304
  function cell(side, y0, y1, t) {
    var L = side === 'l', o = L ? 248 : 352, i = L ? 296 : 304, d = L ? 1 : -1, m = (y0 + y1) / 2, h = y1 - y0;
    var box = 'M' + o + ' ' + y0 + ' L' + i + ' ' + (y0 + 1) + ' L' + i + ' ' + (y1 - 1) + ' L' + o + ' ' + y1 + ' Z';
    var nx = function (f) { return o + d * f; };   // f px in from the basement membrane
    if (t === 'smc') return '<path d="' + box + '" fill="#f1d7e3" stroke="#c98aa6" stroke-width="1"/><path d="M' + nx(22) + ' ' + (y0 + 2) + ' L' + i + ' ' + (y0 + 2) + ' L' + i + ' ' + (y1 - 2) + ' L' + nx(22) + ' ' + (y1 - 2) + ' Z" fill="#fbf4f8"/>' +
      '<ellipse cx="' + nx(11) + '" cy="' + m + '" rx="6" ry="' + (h / 2 - 4) + '" fill="' + NUC + '"/>';
    if (t === 'stem' || t === 'stemM') return '<path d="' + box + '" fill="#b29fe0" stroke="#7d68bf" stroke-width="1"/>' + (t === 'stem' ? '<ellipse cx="' + nx(16) + '" cy="' + m + '" rx="9" ry="7" fill="#33226e"/>' :
      '<g stroke="#2a1a60" stroke-width="2.4" stroke-linecap="round"><path d="M' + nx(14) + ' ' + (m - 7) + ' l3 5 M' + nx(19) + ' ' + (m - 8) + ' l-2 6 M' + nx(13) + ' ' + (m + 3) + ' l4 4 M' + nx(20) + ' ' + (m + 2) + ' l-3 5 M' + nx(16) + ' ' + (m - 2) + ' l1 4"/></g>');
    if (t === 'mnc') return '<path d="' + box + '" fill="#e6dcf0" stroke="#a796c4" stroke-width="1"/><g fill="#ffffff"><circle cx="' + nx(30) + '" cy="' + (m - 5) + '" r="2.4"/><circle cx="' + nx(36) + '" cy="' + (m + 3) + '" r="2.4"/><circle cx="' + nx(29) + '" cy="' + (m + 6) + '" r="2"/></g>' +
      '<circle cx="' + nx(12) + '" cy="' + m + '" r="7" fill="' + NUC + '"/>';
    if (t === 'chief') return '<path d="' + box + '" fill="#f2b3cc" stroke="#9c6ab0" stroke-width="1"/><path d="M' + o + ' ' + y0 + ' L' + nx(24) + ' ' + y0 + ' L' + nx(24) + ' ' + y1 + ' L' + o + ' ' + y1 + ' Z" fill="#8b78d4"/>' +
      '<g fill="#e0558c"><circle cx="' + nx(31) + '" cy="' + (m - 6) + '" r="2.6"/><circle cx="' + nx(38) + '" cy="' + (m - 1) + '" r="2.6"/><circle cx="' + nx(32) + '" cy="' + (m + 5) + '" r="2.6"/><circle cx="' + nx(42) + '" cy="' + (m + 7) + '" r="2.2"/></g>' +
      '<circle cx="' + nx(11) + '" cy="' + m + '" r="7" fill="#2f1f6a"/>';
    if (t === 'ee') return '<path d="M' + o + ' ' + (y0 - 2) + ' L' + nx(34) + ' ' + (m - 3) + ' L' + nx(34) + ' ' + (m + 3) + ' L' + o + ' ' + (y1 + 2) + ' Z" fill="#fbf7f9" stroke="#b9a2b3" stroke-width="1"/>' +
      '<path d="M' + nx(34) + ' ' + (m - 3) + ' L' + i + ' ' + (y0 + 1) + ' L' + i + ' ' + (y1 - 1) + ' L' + nx(34) + ' ' + (m + 3) + ' Z" fill="#f2b3cc" stroke="#9c6ab0" stroke-width="1"/>' +
      '<g fill="#1d1420"><circle cx="' + nx(4) + '" cy="' + (m - 6) + '" r="1.8"/><circle cx="' + nx(5) + '" cy="' + m + '" r="1.8"/><circle cx="' + nx(4) + '" cy="' + (m + 6) + '" r="1.8"/><circle cx="' + nx(9) + '" cy="' + (m + 3) + '" r="1.6"/><circle cx="' + nx(9) + '" cy="' + (m - 3) + '" r="1.6"/></g>' +
      '<circle cx="' + nx(19) + '" cy="' + m + '" r="5.5" fill="' + NUC + '"/>';
    if (t === 'par') {   // big, pink, bulging out on the basement membrane; its tip doesn't reach the lumen
      var ox = o - d * 18, tip = i - d * 6;
      return '<path d="M' + tip + ' ' + (y0 + 4) + ' L' + o + ' ' + y0 + ' C' + ox + ' ' + (y0 + 4) + ' ' + ox + ' ' + (y1 - 4) + ' ' + o + ' ' + y1 + ' L' + tip + ' ' + (y1 - 4) + ' Z" fill="#ef6f9f" stroke="#a83a68" stroke-width="1.2"/>' +
        '<circle cx="' + (o + d * 6) + '" cy="' + m + '" r="8" fill="' + NUC + '"/><path d="M' + (o + d * 18) + ' ' + (m - 8) + ' q' + (d * 8) + ' 8 0 16" fill="none" stroke="#ffd0e2" stroke-width="1.4"/>';
    }
    return '';
  }
  var LW = [[70, 96, 'smc'], [96, 122, 'smc'], [122, 146, 'smc'], [146, 168, 'stem'], [168, 192, 'mnc'], [192, 236, 'par'], [236, 258, 'mnc'], [258, 300, 'par'], [300, 326, 'chief'], [326, 350, 'chief'], [350, 374, 'ee'], [374, 398, 'chief'], [398, 420, 'chief']];
  var RW = [[70, 96, 'smc'], [96, 122, 'smc'], [122, 146, 'smc'], [146, 168, 'stemM'], [168, 190, 'mnc'], [190, 212, 'mnc'], [212, 256, 'par'], [256, 280, 'chief'], [280, 322, 'par'], [322, 346, 'chief'], [346, 370, 'ee'], [370, 396, 'chief'], [396, 420, 'chief']];
  var PARTOF = { smc: 'smc', stem: 'stem', stemM: 'stem', mnc: 'mnc', par: 'parietal', chief: 'chief', ee: 'ee' };

  function cellsOf(type) {
    var out = '';
    LW.forEach(function (c) { if (PARTOF[c[2]] === type) out += cell('l', c[0], c[1], c[2]); });
    RW.forEach(function (c) { if (PARTOF[c[2]] === type) out += cell('r', c[0], c[1], c[2]); });
    return out;
  }
  function surface() {
    var out = '', x;
    for (x = 30; x < 246; x += 24) out += '<rect x="' + x + '" y="30" width="24" height="40" fill="#f1d7e3" stroke="#c98aa6" stroke-width="1"/><rect x="' + (x + 1) + '" y="31" width="22" height="15" fill="#fbf4f8"/><ellipse cx="' + (x + 12) + '" cy="58" rx="5" ry="8" fill="' + NUC + '"/>';
    for (x = 352; x < 606; x += 24) out += '<rect x="' + x + '" y="30" width="24" height="40" fill="#f1d7e3" stroke="#c98aa6" stroke-width="1"/><rect x="' + (x + 1) + '" y="31" width="22" height="15" fill="#fbf4f8"/><ellipse cx="' + (x + 12) + '" cy="58" rx="5" ry="8" fill="' + NUC + '"/>';
    return out;
  }
  function part(id, inner) { return '<g data-part="' + id + '">' + inner + '</g>'; }

  function svg() {
    var fib = '', k, pts = [[90, 120], [150, 160], [70, 210], [190, 250], [110, 300], [60, 360], [170, 380], [420, 130], [500, 180], [460, 260], [540, 320], [430, 380], [520, 400], [200, 110], [580, 240]];
    for (k = 0; k < pts.length; k++) fib += '<ellipse cx="' + pts[k][0] + '" cy="' + pts[k][1] + '" rx="7" ry="2.4" fill="#7a5fb5" opacity=".7" transform="rotate(' + (k * 37 % 180) + ' ' + pts[k][0] + ' ' + pts[k][1] + ')"/>';
    var circ = '', lon = '';
    for (k = 40; k < 600; k += 16) circ += '<ellipse cx="' + k + '" cy="451" rx="6" ry="3.4" fill="#d77a9c" stroke="#a24d72" stroke-width=".8"/>';
    for (k = 40; k < 600; k += 46) lon += '<ellipse cx="' + (k + 20) + '" cy="463" rx="12" ry="1.8" fill="' + NUC + '" opacity=".8"/>';
    return '<svg viewBox="0 0 640 480" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A fundic gland with its six cell types">' +
      '<rect x="0" y="0" width="640" height="30" fill="#1a1636"/><text class="tag" x="16" y="20">stomach lumen</text>' +
      part('lp', '<rect x="0" y="30" width="640" height="414" fill="#f6dfe8"/>' + fib + '<path d="M60 140 C120 150 160 120 220 140 M420 220 C470 240 520 210 590 230 M80 330 C130 320 180 350 230 335" stroke="#e7b3c7" stroke-width="2" fill="none"/>' + lab(120, 280, 'Lamina propria', 'middle')) +
      part('mm', '<rect x="0" y="444" width="640" height="36" fill="#eab0c4"/>' + circ + '<rect x="0" y="458" width="640" height="12" fill="#e9a3bb"/>' + lon + lab(372, 438, 'Muscularis mucosae')) +
      // a capillary beside the base
      '<path d="M232 292 C226 330 226 400 234 436" stroke="#c8344f" stroke-width="12" fill="none" stroke-linecap="round"/><g fill="#ff8d8d"><ellipse cx="230" cy="320" rx="3.6" ry="2.4"/><ellipse cx="229" cy="360" rx="3.6" ry="2.4"/><ellipse cx="231" cy="400" rx="3.6" ry="2.4"/></g>' +
      // the gland: basement membrane, base, lumen
      '<path d="M248 70 V420 C250 456 350 456 352 420 V70" fill="none" stroke="#b0577e" stroke-width="2"/>' +
      part('chief', cellsOf('chief') + '<path d="M248 420 C250 452 350 452 352 420 L304 420 C304 430 296 430 296 420 Z" fill="#8b78d4" stroke="#9c6ab0"/><g fill="#e0558c"><circle cx="300" cy="432" r="2.6"/><circle cx="290" cy="428" r="2.2"/><circle cx="310" cy="428" r="2.2"/></g><circle cx="300" cy="444" r="6" fill="#2f1f6a"/>' + lab(200, 318, 'Chief cells', 'end', 250, 314)) +
      part('smc', surface() + cellsOf('smc') + lab(200, 100, 'Surface mucous cells', 'end', 250, 96)) +
      part('stem', cellsOf('stem') + lab(200, 160, 'Stem cells', 'end', 250, 157)) +
      part('mnc', cellsOf('mnc') + lab(200, 184, 'Mucous neck cells', 'end', 250, 181)) +
      part('ee', cellsOf('ee') + lab(200, 368, 'Enteroendocrine cell', 'end', 248, 362)) +
      part('parietal', cellsOf('parietal') + lab(200, 218, 'Parietal cells', 'end', 234, 214)) +
      '<path d="M300 30 V424" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>' +
      // the regions of the gland
      '<g stroke="#8c5a78" stroke-width="1.5" fill="none"><path d="M556 34 h6 V144 h-6 M556 148 h6 V166 h-6 M556 170 h6 V256 h-6 M556 260 h6 V440 h-6"/></g>' +
      '<g class="lt" font-size="12"><text class="lt" x="570" y="92">Pit</text><text class="lt" x="570" y="161">Isthmus</text><text class="lt" x="570" y="216">Neck</text><text class="lt" x="570" y="352">Base</text></g>' +
      '</svg>';
  }

  // the zoomed parietal cell: at rest (tubulovesicles, narrow canaliculus) and active (they join it, microvilli grow)
  function zoomSvg() {
    var tv = '', mv1 = '', mv2 = '', mito = '', k;
    var spots = [[330, 120], [360, 150], [300, 160], [380, 110], [410, 140], [350, 200], [390, 230], [420, 260], [330, 260], [360, 300], [400, 320], [440, 300], [300, 320], [450, 200], [430, 170], [470, 240], [340, 340], [380, 360], [420, 360], [310, 220]];
    spots.forEach(function (p, i) { tv += '<ellipse class="pz-tv" style="transition-delay:' + (i * 0.04).toFixed(2) + 's" cx="' + p[0] + '" cy="' + p[1] + '" rx="9" ry="5" fill="#fff4f8" stroke="#c46a90" stroke-width="1.2" transform="rotate(' + (i * 47 % 180) + ' ' + p[0] + ' ' + p[1] + ')"/>'; });
    // microvilli along the canaliculus branches
    var br = [[[540, 230], [470, 220], [420, 200], [370, 180]], [[470, 222], [440, 260], [410, 300]], [[420, 202], [400, 150]]];
    br.forEach(function (b) {
      for (var j = 0; j < b.length - 1; j++) {
        for (var t = 0.15; t < 1; t += 0.28) {
          var x = b[j][0] + (b[j + 1][0] - b[j][0]) * t, y = b[j][1] + (b[j + 1][1] - b[j][1]) * t;
          var dx = b[j + 1][0] - b[j][0], dy = b[j + 1][1] - b[j][1], L = Math.sqrt(dx * dx + dy * dy), nx = -dy / L, ny = dx / L;
          mv1 += '<path d="M' + (x + nx * 3) + ' ' + (y + ny * 3) + ' l' + (nx * 4) + ' ' + (ny * 4) + ' M' + (x - nx * 3) + ' ' + (y - ny * 3) + ' l' + (-nx * 4) + ' ' + (-ny * 4) + '"/>';
          mv2 += '<path d="M' + (x + nx * 9) + ' ' + (y + ny * 9) + ' l' + (nx * -8) + ' ' + (ny * -8) + ' M' + (x - nx * 9) + ' ' + (y - ny * 9) + ' l' + (nx * 8) + ' ' + (ny * 8) + '"/>';
        }
      }
    });
    var path = 'M540 230 L470 220 L420 200 L370 180 M470 222 L440 260 L410 300 M420 202 L400 150';
    [[200, 150], [180, 330], [260, 390], [470, 120], [500, 330], [250, 110]].forEach(function (p, i) {
      mito += '<g transform="rotate(' + (i * 33) + ' ' + p[0] + ' ' + p[1] + ')"><ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="24" ry="11" fill="#d1608e" stroke="#7a2350" stroke-width="1.4"/><path d="M' + (p[0] - 16) + ' ' + p[1] + ' l6 -6 l6 12 l6 -12 l6 12 l6 -6" stroke="#7a2350" stroke-width="1.2" fill="none"/></g>';
    });
    return '<svg viewBox="0 0 640 480" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A parietal cell, close up">' +
      '<rect width="640" height="480" fill="#f6dfe8"/>' +
      '<rect x="540" y="0" width="100" height="480" fill="#1a1636"/><text class="tag" x="590" y="24" text-anchor="middle">gland lumen</text>' +
      '<path d="M140 90 C200 40 470 40 540 110 L540 360 C470 440 200 450 140 380 C90 320 90 150 140 90 Z" fill="#ef7aa6" stroke="#a83a68" stroke-width="2.5"/>' +
      '<text class="tag" x="120" y="470">basement membrane side</text>' +
      '<g data-part="mito">' + mito + lab(150, 70, 'Many mitochondria', 'middle') + '</g>' +
      '<g data-part="nuc"><circle cx="250" cy="260" r="48" fill="#5b3f9c" stroke="#3a2470" stroke-width="2"/><g fill="#2c1a5c" opacity=".6"><circle cx="236" cy="246" r="5"/><circle cx="262" cy="272" r="6"/><circle cx="246" cy="284" r="4"/></g>' + lab(250, 330, 'Central round nucleus', 'middle') + '</g>' +
      '<g data-part="tv" class="pz-r">' + tv + lab(330, 92, 'Tubulovesicles', 'middle') + '</g>' +
      '<g data-part="can">' +
        '<path class="pz-c1" d="' + path + '" stroke="#fff4f8" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path class="pz-c2 gone" d="' + path + '" stroke="#fff4f8" stroke-width="20" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
        lab(480, 286, 'Intracellular canaliculus', 'middle') + '</g>' +
      '<g data-part="mv"><g class="pz-m1" stroke="#c4467a" stroke-width="1.6">' + mv1 + '</g><g class="pz-m2 gone" stroke="#c4467a" stroke-width="2">' + mv2 + '</g>' + lab(520, 186, 'Microvilli', 'end') + '</g>' +
      '<g class="pz-ions gone"><text class="lt" x="372" y="166" font-size="13">H⁺</text><text class="lt" x="420" y="246" font-size="13">Cl⁻</text><text class="lt" x="492" y="210" font-size="14">HCl</text></g>' +
      '</svg>';
  }

  var icon = '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" style="color:#d39cf2"><path d="M12 4 V24 C12 33 24 33 24 24 V4"/><circle cx="12" cy="16" r="3.4" fill="currentColor"/><circle cx="24" cy="21" r="2.6" fill="currentColor"/><path d="M18 4 V27" stroke-width="1.4" stroke-dasharray="2 2"/></svg>';

  window.LXLAB.add({
    id: 'stomach-histo', lid: 'histo-02-stomach', subject: 'histo', kind: 'Microscope lab', icon: icon,
    title: 'Inside the fundic gland',
    blurb: 'Find all six cells of the gland by how they look, then switch on a parietal cell under the electron microscope.',
    minutes: '7–9 min', sources: 'Histology · Histology of the stomach (the mucosa, the fundic gland, its cells, fundic vs pyloric)',
    cards: ['histo-02-stomach:the-six-cells-of-the-fundic-gland', 'histo-02-stomach:parietal-oxyntic-cells', 'histo-02-stomach:chief-zymogenic-cells', 'histo-02-stomach:enteroendocrine-cells', 'histo-02-stomach:stem-cells-and-surface-mucous-cells', 'histo-02-stomach:mucous-neck-cells', 'histo-02-stomach:fundic-versus-pyloric-glands'],
    svg: svg,
    parts: {
      lp: { name: 'Lamina propria', info: 'Loose connective tissue, packed with fundic glands.' },
      mm: { name: 'Muscularis mucosae', info: 'Smooth muscle: inner circular, outer longitudinal.' },
      smc: { name: 'Surface mucous cells', info: 'On the surface and in the pits. Columnar, basal oval nucleus, mucin at the top. Pale in H&E because the mucus washes out (it stains with PAS). They make a <b>thick coat of neutral mucus</b> against acid and enzymes.' },
      stem: { name: 'Stem cells', info: 'In the isthmus and neck. Columnar, basophilic, and you may see mitotic figures (one on the right). They divide and move up to become surface mucous cells, or down to become the other cells.' },
      mnc: { name: 'Mucous neck cells', info: 'In the neck. Shorter than surface mucous cells, with less mucin and rounded nuclei. They make <b>thin, acidic mucus</b>.' },
      parietal: { name: 'Parietal cells', info: 'Mostly in the neck, and deeper. Large, round or triangular, central round nucleus, <b>acidophilic (pink)</b>. They rest on the basement membrane and their tip doesn’t reach the lumen (so “parietal”). They make <b>HCl and intrinsic factor</b>.' },
      chief: { name: 'Chief cells', info: 'Most of the cells at the base. Basal round nucleus, <b>basophilic (blue) base</b> full of ribosomes, acidophilic zymogen granules at the top. They make <b>pepsinogen and lipase</b>.' },
      ee: { name: 'Enteroendocrine cells', info: 'Mostly at the base. Small, pyramidal, clear in H&E, black with silver (argentaffin). Their granules sit at the <b>base</b>, because they empty into the capillaries, not the lumen. G cells make gastrin.' },
      mito: { name: 'Mitochondria', info: 'The parietal cell has many.' },
      nuc: { name: 'Nucleus', info: 'Central and round.' },
      tv: { name: 'Tubulovesicles', info: 'Tubulovesicular membranes: stored inside the resting cell.' },
      can: { name: 'Intracellular canaliculus', info: 'Where HCl forms. It opens into the gland’s lumen.' },
      mv: { name: 'Microvilli', info: 'Many long microvilli line the canaliculus.' }
    },
    stages: [
      { type: 'explore', title: 'Meet the six cells', min: 4,
        text: 'A fundic gland from the pit down to the base. Tap at least four cells and read how each one looks.',
        parts: ['smc', 'stem', 'mnc', 'parietal', 'chief', 'ee', 'lp', 'mm'] },
      { type: 'tap', title: 'Find the cell', n: 6,
        text: 'The labels are gone. Find it by its look and its place.',
        only: ['smc', 'stem', 'mnc', 'parietal', 'chief', 'ee', 'lp', 'mm'],
        prompts: [
          { q: 'The cell that makes <b>HCl and intrinsic factor</b>.', part: 'parietal' },
          { q: 'The cell that makes <b>pepsinogen and lipase</b>.', part: 'chief' },
          { q: 'The cell that makes a <b>thick coat of neutral mucus</b>.', part: 'smc' },
          { q: 'The cell that makes <b>thin, acidic mucus</b>.', part: 'mnc' },
          { q: 'The cell that renews all the others.', part: 'stem' },
          { q: 'The cell that makes <b>hormones</b> like gastrin.', part: 'ee' },
          { q: 'The big <b>pink</b> cell whose tip doesn’t reach the lumen.', part: 'parietal' },
          { q: 'The cell with a <b>blue base</b> and granules at the top.', part: 'chief' },
          { q: 'The small, clear cell with its granules at the <b>bottom</b>, next to the blood.', part: 'ee' },
          { q: 'The cell caught dividing (a mitotic figure).', part: 'stem' }
        ] },
      { type: 'sort', title: 'Where does it live?', labels: false,
        text: 'Use the brackets on the right: pit, isthmus, neck, base.',
        bins: ['Surface and pits', 'Isthmus and neck', 'Base'],
        items: [['Surface mucous cell', 0], ['Stem cell', 1], ['Mucous neck cell', 1], ['Parietal cell (mostly)', 1], ['Chief cell', 2], ['Enteroendocrine cell (mostly)', 2]],
        why: 'From top to bottom: mucus, acid, enzymes, hormones.' },
      { type: 'sim', title: 'Switch on a parietal cell', fig: zoomSvg, labels: true,
        text: 'The electron microscope view. Predict first, then watch the cell change.',
        run: function (ctx) {
          function activate() {
            Array.prototype.forEach.call(ctx.all('.pz-tv'), function (e) { e.style.opacity = 0; });
            ctx.sel('.pz-c1').classList.add('gone'); ctx.sel('.pz-c2').classList.remove('gone');
            ctx.sel('.pz-m1').classList.add('gone'); ctx.sel('.pz-m2').classList.remove('gone');
          }
          var seq = [
            { q: 'The cell is stimulated. What happens to its tubulovesicles and its canaliculus?', opts: ['The tubulovesicles join the canaliculus, and its microvilli grow', 'The tubulovesicles empty into the blood', 'They turn into zymogen granules'], a: 0,
              after: activate, why: 'At rest the membrane waits inside as tubulovesicles. Stimulated, they join the canaliculus and its microvilli grow.' },
            { q: 'Where does HCl actually form?', opts: ['In the canaliculus: H⁺ is pumped in, Cl⁻ follows', 'In the nucleus', 'In the blood beside the cell'], a: 0,
              after: function () { ctx.sel('.pz-ions').classList.remove('gone'); }, why: 'H⁺ is pumped actively into the canaliculus, Cl⁻ moves passively from the blood into it, and there H⁺ + Cl⁻ = HCl. The canaliculi open into the gland’s lumen.' },
            { q: 'What else does the parietal cell make, besides HCl?', opts: ['Intrinsic factor', 'Pepsinogen', 'Gastrin'], a: 0,
              why: 'Intrinsic factor. Less of it → less vitamin B₁₂ absorbed → fewer red cells → pernicious anaemia. (Parietal = Pink, and makes the Pernicious-anaemia factor.)' }
          ], k = 0;
          function go() {
            if (k >= seq.length) { ctx.clearQ(); ctx.fb('Tap around the cell if you like, then go on.'); ctx.next('Next stage'); return; }
            var p = seq[k++];
            ctx.predict({ q: p.q, opts: p.opts, a: p.a, why: p.why, wait: 1500, after: p.after, then: function () { ctx.button(k < seq.length ? 'Next' : 'Done', go); } });
          }
          go();
        } },
      { type: 'choice', title: 'Spot the difference', labels: true,
        qs: [
          { q: 'Blue (basophilic) base, granules at the top. Which cell?', opts: ['Chief cell', 'Parietal cell'], a: 0, glow: ['chief'], why: 'Chief cell = blue base. Parietal cell = pink all over.' },
          { q: 'Surface mucous cells look pale in H&E because…', opts: ['The mucus washes out during processing', 'They have no nucleus', 'They are dying cells'], a: 0, glow: ['smc'], why: 'The mucus washes out; it stains with PAS instead.' },
          { q: 'Which cell makes thin, <b>acidic</b> mucus?', opts: ['Mucous neck cell', 'Surface mucous cell'], a: 0, glow: ['mnc'], why: 'Surface mucous = thick, neutral. Mucous neck = thin, acidic.' },
          { q: 'Enteroendocrine granules sit at the base of the cell because…', opts: ['They empty into the capillaries, not the lumen', 'They are too heavy to rise', 'The nucleus pushes them down'], a: 0, glow: ['ee'], why: 'Their granules are at the bottom because the blood is at the bottom.' },
          { q: 'Wide, deep pits (1:1), coiled glands, no parietal or chief cells. Which region?', opts: ['Pyloric region', 'Fundic region (fundus and body)'], a: 0, why: 'Pyloric = Pits are deep (1:1), and there are no parietal or chief cells.' },
          { q: 'How many layers in the muscularis externa of the fundus and body?', opts: ['Three: inner oblique, middle circular, outer longitudinal', 'Two: inner circular, outer longitudinal', 'One circular layer'], a: 0, why: 'Three, so it can churn in every direction. The pylorus has two, with a thick circular one: the sphincter.' }
        ] }
    ]
  });
})();
