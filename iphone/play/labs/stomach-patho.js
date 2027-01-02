/* Lab · Pathology · Build an ulcer.
   Facts from "Esophagus and gastric diseases" (patho-01-esophagus-gastric-diseases): causes and pathogenesis of chronic
   peptic ulcer, its naked eye and microscopic picture, complications, acute (stress) ulcer. The attack-and-defence list
   is the physiology lecture's mucosal barrier card; misoprostol is from the pharmacology lecture (a cross-subject link). */
(function () {
  if (!window.LXLAB) return;
  var lab = window.LXLAB.label;
  function part(id, inner) { return '<g data-part="' + id + '">' + inner + '</g>'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- the balance: attack against defence ---------- */
  function balanceSvg() {
    function pan(cls, x, c, word) {
      return '<g class="' + cls + '" style="transform:translate(0px,0px)"><path d="M' + x + ' 120 L' + (x - 70) + ' 226 M' + x + ' 120 L' + (x + 70) + ' 226" stroke="#ffffff66" stroke-width="1.5"/>' +
        '<path d="M' + (x - 82) + ' 226 Q' + x + ' 268 ' + (x + 82) + ' 226 Z" fill="' + c + '" fill-opacity=".85" stroke="#ffffffaa" stroke-width="1.5"/>' +
        '<text class="lt" x="' + x + '" y="250" text-anchor="middle" font-size="13">' + word + '</text><g class="pa-chips"></g></g>';
    }
    return '<svg viewBox="0 0 640 480" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A balance: attack against defence">' +
      '<text class="tag" x="320" y="30" text-anchor="middle">the mucosa is a tug of war</text>' +
      '<text class="pa-state lt" x="320" y="62" text-anchor="middle" font-size="16">Balanced: the mucosa holds</text>' +
      '<path d="M290 404 L350 404 L336 380 L304 380 Z" fill="#5a5080"/><rect x="314" y="120" width="12" height="262" rx="5" fill="#8f86c0"/>' +
      '<g class="pa-beam" style="transform-box:view-box;transform-origin:320px 120px;transform:rotate(0deg)"><rect x="132" y="114" width="376" height="12" rx="6" fill="#cfc7ff"/></g>' +
      '<circle cx="320" cy="120" r="9" fill="#ffd36b" stroke="#6e5210" stroke-width="2"/>' +
      pan('pa-L', 140, '#ff5b6e', 'ATTACK') + pan('pa-R', 500, '#5fdc9b', 'DEFENCE') +
      '<rect x="40" y="420" width="560" height="44" rx="10" fill="#e98aa9"/><g stroke="#f7c0d2" stroke-width="2"><path d="M60 424 v36 M80 424 v36 M100 424 v36 M120 424 v36 M140 424 v36 M160 424 v36 M180 424 v36 M200 424 v36 M220 424 v36 M240 424 v36 M400 424 v36 M420 424 v36 M440 424 v36 M460 424 v36 M480 424 v36 M500 424 v36 M520 424 v36 M540 424 v36 M560 424 v36 M580 424 v36"/></g>' +
      '<path class="pa-ulc gone" d="M270 420 C286 446 300 470 320 470 C340 470 352 446 370 420 Z" fill="#1a1636" stroke="#ff5b6e" stroke-width="2"/>' +
      '<text class="tag" x="52" y="476">mucosa</text>' +
      '</svg>';
  }
  function balance(fig) {
    var W = { 0: [], 1: [] };
    function chips(side) {
      var g = fig.querySelector((side ? '.pa-R' : '.pa-L') + ' .pa-chips'), x = side ? 500 : 140;
      g.innerHTML = W[side].map(function (t, i) {
        var w = Math.min(150, 14 + t.length * 6.1), y = 206 - i * 22;
        return '<g class="pa-chip"><rect x="' + (x - w / 2) + '" y="' + (y - 14) + '" width="' + w + '" height="19" rx="9" fill="#120f28" stroke="' + (side ? '#5fdc9b' : '#ff5b6e') + '"/>' +
          '<text class="lt" x="' + x + '" y="' + (y) + '" text-anchor="middle" font-size="11">' + esc(t) + '</text></g>';
      }).join('');
    }
    function tilt() {
      var d = W[1].length - W[0].length, a = Math.max(-16, Math.min(16, d * 4)), r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
      fig.querySelector('.pa-beam').style.transform = 'rotate(' + a + 'deg)';
      fig.querySelector('.pa-L').style.transform = 'translate(' + (180 - 180 * c) + 'px,' + (-180 * s) + 'px)';
      fig.querySelector('.pa-R').style.transform = 'translate(' + (180 * c - 180) + 'px,' + (180 * s) + 'px)';
      var att = W[0].length - W[1].length;
      fig.querySelector('.pa-ulc').classList.toggle('gone', att < 2);
      fig.querySelector('.pa-state').textContent = att >= 2 ? 'Attack wins: an ulcer forms' : att === 1 ? 'Attack is ahead' : att < 0 ? 'Defence is ahead' : 'Balanced: the mucosa holds';
    }
    return {
      add: function (side, t) { W[side].push(t); chips(side); tilt(); },
      drop: function (side, t) { W[side] = W[side].filter(function (x) { return x !== t; }); chips(side); tilt(); },
      set: function (a, d) { W[0] = a.slice(); W[1] = d.slice(); chips(0); chips(1); tilt(); }
    };
  }
  var BAL = null;

  /* ---------- a chronic peptic ulcer, cut through the wall ---------- */
  var F = 'M200 121 C230 151 255 263 285 319 C300 333 350 333 372 319 C400 281 455 201 452 151 C450 133 440 125 430 121';
  var CRATER = 'M200 120 C230 150 255 262 285 318 C300 332 350 332 372 318 C400 280 455 200 452 150 C450 132 440 124 430 120 Z';
  function ulcerSvg() {
    var glands = '', fib = '', k;
    for (k = 6; k < 640; k += 12) if (k < 196 || k > 436) glands += '<path d="M' + k + ' ' + (k < 130 || k > 500 ? 124 : 138) + ' V172"/>';
    for (k = 0; k < 640; k += 22) fib += '<path d="M' + k + ' 262 q11 6 22 0 M' + k + ' 290 q11 6 22 0 M' + k + ' 318 q11 6 22 0 M' + k + ' 346 q11 6 22 0"/>';
    return '<svg viewBox="0 0 640 480" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A chronic peptic ulcer, cut through the stomach wall">' +
      '<defs><clipPath id="paWall"><rect x="0" y="150" width="640" height="242"/></clipPath></defs>' +
      '<rect width="640" height="120" fill="#1a1636"/><text class="tag" x="16" y="22">lumen</text>' +
      // the layers of the wall
      '<rect y="120" width="640" height="56" fill="#dd8aa3"/><rect y="176" width="640" height="4" fill="#9b3c5c"/>' +
      '<rect y="180" width="640" height="70" fill="#f4c7d4"/><g fill="none" stroke="#c8344f" stroke-width="2"><circle cx="90" cy="214" r="6"/><circle cx="560" cy="220" r="7"/><circle cx="520" cy="200" r="4"/></g>' +
      '<rect y="250" width="640" height="130" fill="#c75c76"/><g stroke="#a8435e" stroke-width="1.4" fill="none">' + fib + '</g>' +
      '<rect y="380" width="640" height="12" fill="#f3d3dc"/>' +
      part('around', '<rect x="0" y="120" width="130" height="56" fill="#e98aa9"/><rect x="500" y="120" width="140" height="56" fill="#e98aa9"/><g stroke="#f7c0d2" stroke-width="2">' + glands.replace(/M(\d+) /g, function (m, x) { return +x < 130 || +x > 500 ? m : 'M-99 '; }) + '</g>' +
        lab(64, 104, 'Mucosa around it', 'middle')) +
      part('margin', '<path d="M130 134 C160 134 186 128 200 120 L200 176 L130 176 Z M500 134 C470 134 446 128 430 120 L430 176 L500 176 Z" fill="#dd8aa3"/><g stroke="#f2b6c9" stroke-width="1.6" opacity=".6">' + glands.replace(/M(\d+) /g, function (m, x) { return +x >= 130 && +x <= 500 ? m : 'M-99 '; }) + '</g>' +
        lab(162, 104, 'Margin', 'middle')) +
      // the zones around the floor, from deep to surface
      '<g clip-path="url(#paWall)">' +
        part('z3', '<path d="' + F + '" stroke="#b9c3d6" stroke-width="130" fill="none" stroke-linejoin="round"/><g fill="#c75c76" stroke="#a8435e"><ellipse cx="306" cy="378" rx="10" ry="4"/><ellipse cx="346" cy="384" rx="8" ry="3"/><ellipse cx="240" cy="330" rx="8" ry="3.4" transform="rotate(40 240 330)"/></g>' +
          '<g stroke="#9aa6bd" stroke-width="1.4" fill="none"><path d="M268 356 q20 8 40 2 M330 362 q20 6 40 -4 M210 290 q6 18 20 30 M470 230 q-6 20 -20 34"/></g>') +
        part('z2', '<path d="' + F + '" stroke="#d9455e" stroke-width="50" fill="none" stroke-linejoin="round"/><g fill="#ffb3c0"><circle cx="300" cy="346" r="2"/><circle cx="350" cy="344" r="2"/><circle cx="262" cy="300" r="2"/><circle cx="420" cy="276" r="2"/><circle cx="440" cy="210" r="2"/><circle cx="240" cy="210" r="2"/></g>') +
        part('z1', '<path d="' + F + '" stroke="#f0e2a8" stroke-width="16" fill="none" stroke-linejoin="round"/>') +
      '</g>' +
      part('eao', '<circle cx="238" cy="241" r="8" fill="#9b2a40" stroke="#f0e2a8" stroke-width="5"/><circle cx="238" cy="241" r="1.6" fill="#1a1636"/><circle cx="352" cy="349" r="7" fill="#9b2a40" stroke="#f0e2a8" stroke-width="4.5"/><circle cx="352" cy="349" r="1.4" fill="#1a1636"/>' +
        lab(196, 272, 'Endarteritis obliterans', 'end', 232, 248)) +
      part('floor', '<path d="' + CRATER + '" fill="#1a1636"/>' + lab(330, 250, 'Floor', 'middle')) +
      part('edge', '<path class="hit" d="M200 120 C214 134 226 160 236 190 M430 120 C440 124 450 132 452 150 C452 166 446 182 440 196"/><path d="M200 120 C214 134 226 160 236 190 M430 120 C440 124 450 132 452 150 C452 166 446 182 440 196" stroke="#ffffff" stroke-width="2.4" fill="none"/>' +
        lab(474, 104, 'Edge', 'start', 448, 128)) +
      '<g class="lbl-z">' +
        '<g data-part="z1" class="zl">' + lab(500, 226, 'Zone 1: necrosis', 'start', 418, 258) + '</g>' +
        '<g data-part="z2" class="zl">' + lab(500, 254, 'Zone 2: granulation', 'start', 428, 268) + '</g>' +
        '<g data-part="z3" class="zl">' + lab(500, 316, 'Zone 3: fibrosis', 'start', 456, 292) + '</g>' +
      '</g>' +
      '<g class="lt" font-size="11"><text class="tag" x="8" y="196">submucosa</text><text class="tag" x="8" y="372">muscle coat</text><text class="tag" x="8" y="406">serosa</text></g>' +
      '</svg>';
  }

  var icon = '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" style="color:#ff8a80"><path d="M3 12 H11 C13 12 14 26 18 26 C22 26 23 12 25 12 H33"/><path d="M3 18 H9 M27 18 H33 M3 24 H8 M28 24 H33" stroke-width="1.6"/></svg>';

  window.LXLAB.add({
    id: 'stomach-patho', lid: 'patho-01-esophagus-gastric-diseases', subject: 'patho', kind: 'Build lab', icon: icon,
    title: 'Build an ulcer',
    blurb: 'Load the balance with attack and defence, tip it with real drugs and bugs, then cut through a chronic ulcer.',
    minutes: '8–10 min', sources: 'Pathology · Esophagus and gastric diseases (peptic ulcer) · with the physiology barrier card and pharmacology’s misoprostol',
    cards: ['patho-01-esophagus-gastric-diseases:pathogenesis-duodenal-versus-gastric-ulc', 'patho-01-esophagus-gastric-diseases:causes-of-chronic-peptic-ulcer', 'patho-01-esophagus-gastric-diseases:chronic-peptic-ulcer-naked-eye', 'patho-01-esophagus-gastric-diseases:chronic-peptic-ulcer-microscopic-zones', 'patho-01-esophagus-gastric-diseases:complications-of-chronic-peptic-ulcer', 'patho-01-esophagus-gastric-diseases:acute-peptic-ulcer-stress-ulcer'],
    svg: ulcerSvg,
    parts: {
      around: { name: 'Mucosa around it', info: 'The mucosa around a chronic peptic ulcer shows <b>chronic atrophic gastritis</b>.' },
      margin: { name: 'Margin', info: '<b>Flattened</b>, with blurred mucosal folds.' },
      edge: { name: 'Edge', info: 'Sharp and <b>punched out</b>, deep to the muscle coat: one side sloping, the other overhanging. (Everted edge = malignant.)' },
      floor: { name: 'Floor', info: '<b>Clean and smooth</b>: pepsin digests the exudate.' },
      z1: { name: 'Zone 1 (outer)', info: '<b>Fibrinoid necrosis</b>, debris and neutrophils.' },
      z2: { name: 'Zone 2 (intermediate)', info: 'Chronic non-specific inflammation: chronic inflammatory cells, <b>granulation tissue</b>, and EAO (endarteritis obliterans).' },
      z3: { name: 'Zone 3 (deep)', info: '<b>Fibrosis</b> (it may reach the serosa) and muscle remnants. The base is indurated (hard) from fibrosis and adhesions.' },
      eao: { name: 'Endarteritis obliterans', info: 'EAO: vessels in the intermediate zone with thickened walls and a narrowed lumen.' }
    },
    stages: [
      { type: 'sort', title: 'The tug of war', fig: balanceSvg, labels: true,
        text: 'An ulcer is an imbalance. Put each factor on its side of the scale.',
        bins: ['Attack (damaging)', 'Defence (protective)'],
        items: [['H⁺ and pepsin', 0], ['H. pylori', 0], ['NSAIDs', 0], ['Stress, smoking, alcohol', 0], ['HCO₃⁻ and mucus', 1], ['Prostaglandins', 1], ['Mucosal blood flow', 1], ['Growth factors', 1]],
        onSort: function (it, ok, fig) { if (!fig._bal) fig._bal = balance(fig); fig._bal.add(it.b, it.t); },
        why: 'When the damaging side wins, you get an ulcer.' },
      { type: 'sim', title: 'Tip the balance', fig: balanceSvg, labels: true,
        text: 'A healthy stomach, balanced. Predict which way it tips.',
        run: function (ctx) {
          var b = balance(ctx.fig);
          b.set(['H⁺', 'Pepsin'], ['HCO₃⁻ and mucus', 'Prostaglandins']);
          var seq = [
            { q: 'The patient starts taking NSAIDs every day. What happens to the scale?', opts: ['It tips to attack, twice over: NSAIDs attack and they lower prostaglandins', 'It tips to defence', 'Nothing changes'], a: 0,
              after: function () { b.add(0, 'NSAIDs'); b.drop(1, 'Prostaglandins'); }, why: 'NSAIDs hurt twice: they’re on the attack side, and they lower the prostaglandins that keep up mucus, bicarbonate and blood supply.' },
            { q: 'Add <b>misoprostol</b> (from pharmacology). What does it do to the scale?', opts: ['Adds defence: a PGE1 analogue, it replaces the lost prostaglandins', 'Adds attack', 'Nothing: it only works on the uterus'], a: 0,
              after: function () { b.add(1, 'Misoprostol (PGE1)'); }, why: 'Misoprostol lowers acid and adds mucus, bicarbonate and blood supply: it’s best for preventing NSAID ulcers.' },
            { q: 'Now H. pylori moves in, and the patient smokes. Which way?', opts: ['Back to attack: both are damaging factors', 'Further to defence', 'No change'], a: 0,
              after: function () { b.add(0, 'H. pylori'); b.add(0, 'Smoking'); }, why: 'Both sit on the damaging side. H. pylori is behind most peptic ulcers.' }
          ], k = 0;
          function go() {
            if (k >= seq.length) { ctx.clearQ(); ctx.fb('That’s pathogenesis: too much attack, or too little defence.'); ctx.next('Next stage'); return; }
            var p = seq[k++];
            ctx.predict({ q: p.q, opts: p.opts, a: p.a, why: p.why, wait: 1500, after: p.after, then: function () { ctx.button(k < seq.length ? 'Next' : 'Done', go); } });
          }
          go();
        } },
      { type: 'sort', title: 'Duodenal or gastric?', labels: false,
        text: 'Which ulcer does each factor favour?',
        bins: ['Duodenal', 'Gastric', 'Either'],
        items: [['Blood group O', 0], ['Zollinger–Ellison (gastrinoma)', 0], ['Coffee and emotional stress', 0], ['More parietal cells, more vagal drive', 0], ['Aspirin', 1], ['Chronic gastritis and local ischaemia', 1], ['Less mucus, bicarbonate and prostaglandins', 1], ['H. pylori', 2], ['Alcohol', 2]],
        why: 'Duodenal = attack too strong. Gastric = guard too weak. Aspirin is the cause that favours the gastric ulcer.' },
      { type: 'explore', title: 'Inside a chronic ulcer', min: 4,
        text: 'Cut straight through a chronic peptic ulcer. Tap at least four parts.',
        parts: ['around', 'margin', 'edge', 'floor', 'z1', 'z2', 'z3', 'eao'] },
      { type: 'order', title: 'From the surface down', labels: true,
        text: 'The zones under the floor, top to bottom.',
        items: ['Necrosis: fibrinoid necrosis, debris, neutrophils', 'Inflammation: chronic inflammatory cells', 'Granulation tissue, with endarteritis obliterans', 'Scar: fibrosis, sometimes down to the serosa'],
        parts: ['z1', 'z2', 'z2', 'z3'],
        why: 'From the top down: Necrosis → Inflammation → Granulation → Scar.' },
      { type: 'tap', title: 'Find it on the ulcer', n: 5,
        text: 'The labels are gone. Tap it on the section.',
        only: ['around', 'margin', 'edge', 'floor', 'z1', 'z2', 'z3', 'eao'],
        prompts: [
          { q: 'The punched-out edge.', part: 'edge' },
          { q: 'Where pepsin keeps everything clean and smooth.', part: 'floor' },
          { q: 'Fibrinoid necrosis, debris and neutrophils.', part: 'z1' },
          { q: 'Granulation tissue and chronic inflammatory cells.', part: 'z2' },
          { q: 'The fibrosis that makes the base hard.', part: 'z3' },
          { q: 'A vessel with endarteritis obliterans.', part: 'eao' },
          { q: 'Mucosa with chronic atrophic gastritis.', part: 'around', alt: ['margin'] }
        ] },
      { type: 'choice', title: 'Complications and traps', labels: true,
        qs: [
          { q: 'Fibrosis pinches the middle of the stomach. What is it called?', opts: ['Hourglass stomach', 'Duodenal diverticulum', 'Meckel’s diverticulum'], a: 0, why: 'Fibrosis gives duodenal or pyloric stenosis, or an hourglass stomach.' },
          { q: 'Which peptic ulcers can turn malignant?', opts: ['Gastric ulcers only (about 1%)', 'Duodenal ulcers only', 'Both, often'], a: 0, why: 'Duodenal ulcers are not precancerous. Only 1% of gastric ulcers turn malignant.' },
          { q: 'An ulcer with an <b>everted</b> edge makes you think of…', opts: ['A malignant ulcer', 'A benign peptic ulcer', 'A stress ulcer'], a: 0, glow: ['edge'], why: 'Punched out edge = peptic. Everted edge = malignant.' },
          { q: 'A gastric ulcer perforates. What follows?', opts: ['Chemical peritonitis, then septic peritonitis', 'Pancreatitis only', 'Nothing: it seals itself'], a: 0, why: 'Gastric: chemical then septic peritonitis. A duodenal one can also cause pancreatitis.' },
          { q: 'An <b>acute</b> (stress) ulcer is…', opts: ['Multiple, small (under 1 cm), superficial; heals by regeneration', 'Single, 2–4 cm, deep; heals by fibrosis'], a: 0, why: 'It appears within hours of stress (shock, burns). The chronic ulcer is the 2–4 cm, deep, fibrosed one.' },
          { q: 'Where is a chronic peptic ulcer most common?', opts: ['The first part of the duodenum (98%)', 'The fundus of the stomach', 'The upper oesophagus'], a: 0, why: 'Duodenum (first part, 98%); in the stomach, the pyloric antrum or lesser curvature.' }
        ] }
    ]
  });
})();
