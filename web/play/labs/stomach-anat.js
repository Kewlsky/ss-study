/* Lab · Anatomy · The stomach's blood and nerve supply.
   Every fact is from the anatomy lecture "The stomach" (anat-01-stomach): the arteries, veins, lymph and nerve cards.
   The drawing is an anterior view: the patient's left (fundus, spleen) is on the viewer's right. */
(function () {
  if (!window.LXLAB) return;
  var lab = window.LXLAB.label;

  var ST = 'M372 92 C370 150 364 200 340 236 C318 262 262 268 200 262 L176 260 L176 302 C236 320 300 372 392 382 C482 390 546 330 552 240 C558 150 548 40 476 28 C430 22 400 50 398 86 Z';
  var ART = '#ff5b6e', ARTD = '#7c1325', VEIN = '#5b8dff', VEIND = '#16306e', NERVE = '#ffd36b', NERVED = '#6e5210';

  // a vessel or nerve: dark edge + bright core; `behind` = dashed where it passes behind the stomach
  function ves(d, c, dk, w, behind) {
    if (!behind) return '<path class="hit" d="' + d + '"/><path d="' + d + '" fill="none" stroke="' + dk + '" stroke-width="' + (w + 3) + '" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round"/>';
    return '<path class="hit" d="' + d + '"/><g mask="url(#anOut)"><path d="' + d + '" fill="none" stroke="' + dk + '" stroke-width="' + (w + 3) + '" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round"/></g>' +
      '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + Math.max(2, w - 2) + '" stroke-dasharray="6 6" opacity=".75" clip-path="url(#anIn)"/>';
  }
  function part(id, inner) { return '<g data-part="' + id + '">' + inner + '</g>'; }

  function svg() {
    return '<svg viewBox="0 0 640 480" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="The stomach from the front, with its arteries, veins and nerves">' +
      '<defs>' +
        '<clipPath id="anIn"><path d="' + ST + '"/></clipPath>' +
        '<mask id="anOut" maskUnits="userSpaceOnUse" x="0" y="0" width="640" height="480"><rect width="640" height="480" fill="#fff"/><path d="' + ST + '" fill="#000"/></mask>' +
        '<radialGradient id="anSt" cx="62%" cy="38%" r="70%"><stop offset="0" stop-color="#f3a3b7"/><stop offset=".55" stop-color="#d77394"/><stop offset="1" stop-color="#9c3f66"/></radialGradient>' +
        '<linearGradient id="anSp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b46aa8"/><stop offset="1" stop-color="#6a2c66"/></linearGradient>' +
        '<linearGradient id="anDu" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c98767"/><stop offset="1" stop-color="#e7aa86"/></linearGradient>' +
      '</defs>' +
      '<text class="tag" x="16" y="470">Patient’s right</text><text class="tag" x="624" y="470" text-anchor="end">left</text>' +

      // ---- the stomach and its neighbours ----
      '<g data-layer="base">' +
        part('oes', '<path d="M367 0 C369 30 371 62 372 92 L398 86 C397 56 396 28 396 0 Z" fill="#e5a0ad" stroke="#f6c3cd" stroke-width="1.2"/>' + lab(404, 18, 'Oesophagus')) +
        part('duo', '<path d="M176 262 L130 262 C102 262 86 278 86 304 L86 430 L124 430 L124 312 C124 304 130 300 138 300 L176 300 Z" fill="url(#anDu)" stroke="#f3c2a5" stroke-width="1.2"/>' + lab(80, 448, 'Duodenum')) +
        part('spleen', '<path d="M598 118 C628 128 640 190 632 250 C624 292 600 314 584 302 C592 272 576 252 588 224 C580 202 592 182 580 162 C576 142 582 122 598 118 Z" fill="url(#anSp)" stroke="#d9a2d2" stroke-width="1.2"/>' + lab(632, 336, 'Spleen', 'end')) +
        '<path d="' + ST + '" fill="url(#anSt)"/>' +
        part('fundus', '<path clip-path="url(#anIn)" d="M398 0 H640 V86 H398 Z" fill="#f2a5b9" fill-opacity=".55"/>' + lab(470, 62, 'Fundus', 'middle')) +
        part('body', '<path clip-path="url(#anIn)" d="M340 86 H640 V480 H362 L340 236 Z" fill="#ffffff" fill-opacity=".03"/>' + lab(470, 230, 'Body', 'middle')) +
        part('pyl', '<path clip-path="url(#anIn)" d="M0 200 H338 L340 236 L362 480 H0 Z" fill="#8f3460" fill-opacity=".28"/>' + lab(262, 300, 'Pyloric part', 'middle')) +
        '<path d="M398 86 H540" stroke="#ffffff55" stroke-dasharray="3 5" fill="none" clip-path="url(#anIn)"/>' +
        '<path d="M340 236 L362 384" stroke="#ffffff55" stroke-dasharray="3 5" fill="none" clip-path="url(#anIn)"/>' +
        part('lesser', '<path class="hit" d="M372 94 C370 150 364 200 340 236 C318 262 262 268 200 262 L180 260"/><path d="M372 94 C370 150 364 200 340 236 C318 262 262 268 200 262 L180 260" fill="none" stroke="#ffd0dc" stroke-width="3"/>' + lab(318, 160, 'Lesser curvature', 'end', 352, 170)) +
        part('greater', '<path class="hit" d="M398 86 C400 50 430 22 476 28 C548 40 558 150 552 240 C546 330 482 390 392 382 C300 372 236 320 180 302"/><path d="M398 86 C400 50 430 22 476 28 C548 40 558 150 552 240 C546 330 482 390 392 382 C300 372 236 320 180 302" fill="none" stroke="#ffd0dc" stroke-width="3"/>' + lab(420, 430, 'Greater curvature', 'middle', 410, 388)) +
        part('pylorus', '<rect x="170" y="256" width="16" height="50" rx="6" fill="#a3466e" stroke="#ffd0dc" stroke-width="1.4"/>' + lab(150, 246, 'Pyloric sphincter', 'end', 172, 258)) +
        part('cardia', '<ellipse cx="385" cy="90" rx="15" ry="6" fill="#ffd0dc" fill-opacity=".5" stroke="#fff" stroke-width="1.2"/>' + lab(300, 70, 'Cardiac orifice', 'end', 372, 88)) +
      '</g>' +

      // ---- arteries ----
      '<g data-layer="art">' +
        part('aorta', ves('M262 96 L262 300', ART, ARTD, 13, true) + lab(254, 110, 'Aorta', 'end')) +
        part('hep', ves('M262 198 C230 200 190 200 150 200', ART, ARTD, 6) + ves('M150 200 C148 170 146 140 144 100', ART, ARTD, 5) + '<path d="M138 108 L144 96 L150 108" fill="none" stroke="' + ART + '" stroke-width="2"/>' + lab(136, 132, 'Hepatic artery', 'end')) +
        part('lga', ves('M262 196 C290 170 330 130 362 110 C360 150 354 196 334 228 C316 248 296 252 282 254', ART, ARTD, 5) + ves('M362 110 C366 90 364 66 362 44', ART, ARTD, 3) + lab(300, 128, 'Left gastric', 'end', 318, 146)) +
        part('rga', ves('M150 202 C160 224 172 240 190 250 C220 256 255 256 282 254', ART, ARTD, 4) + lab(214, 236, 'Right gastric', 'middle')) +
        part('gda', ves('M150 202 C148 240 146 280 144 318', ART, ARTD, 5) + lab(100, 222, 'Gastroduodenal', 'end', 144, 236)) +
        part('rgea', ves('M144 318 C200 326 250 352 293 367 C330 382 360 394 400 396', ART, ARTD, 4) + lab(232, 414, 'Right gastroepiploic', 'middle', 262, 360)) +
        part('spl', ves('M262 198 C300 202 322 214 350 206 C380 198 400 222 430 212 C460 202 482 224 512 216 C538 210 558 220 584 206', ART, ARTD, 6, true) + lab(452, 196, 'Splenic artery', 'middle')) +
        part('sga', ves('M582 192 C574 156 560 116 538 88', ART, ARTD, 3) + ves('M585 186 C584 140 570 92 528 66', ART, ARTD, 3) + ves('M586 182 C592 132 572 72 514 46', ART, ARTD, 3) + lab(604, 72, 'Short gastrics', 'end', 568, 100)) +
        part('lgea', ves('M578 212 C572 250 568 280 560 300 C545 335 520 352 506 360 C470 382 432 394 400 396', ART, ARTD, 4) + lab(600, 380, 'Left gastroepiploic', 'end', 538, 344)) +
        part('coeliac', '<circle cx="262" cy="197" r="15" fill="transparent"/><circle cx="262" cy="197" r="9" fill="' + ART + '" stroke="' + ARTD + '" stroke-width="2.5"/><circle cx="262" cy="197" r="3.5" fill="#fff" fill-opacity=".8"/>' + lab(196, 168, 'Coeliac trunk', 'middle', 252, 190)) +
      '</g>' +

      // ---- veins ----
      '<g data-layer="vein">' +
        part('smv', ves('M214 476 L214 238', VEIN, VEIND, 9, true) + lab(222, 458, 'Superior mesenteric vein')) +
        part('spv', ves('M584 222 C540 232 500 226 460 236 C420 246 380 236 340 242 C300 248 250 240 214 236', VEIN, VEIND, 7, true) + lab(452, 262, 'Splenic vein', 'middle')) +
        part('pv', ves('M214 238 C202 200 188 160 180 100', VEIN, VEIND, 11) + '<path d="M173 110 L180 96 L187 110" fill="none" stroke="' + VEIN + '" stroke-width="2"/>' + lab(172, 132, 'Portal vein', 'end')) +
        part('lgv', ves('M362 104 C358 150 352 192 332 222 C304 238 252 232 218 234', VEIN, VEIND, 4) + lab(300, 128, 'Left gastric vein', 'end', 340, 150)) +
        part('rgv', ves('M282 258 C250 260 212 258 194 252 C190 240 196 228 206 220', VEIN, VEIND, 4) + lab(248, 280, 'Right gastric vein', 'middle')) +
        part('sgv', ves('M588 214 C580 170 564 122 542 92', VEIN, VEIND, 3) + ves('M590 210 C590 150 574 96 532 70', VEIN, VEIND, 3) + lab(604, 72, 'Short gastric veins', 'end', 572, 112)) +
        part('lgev', ves('M400 404 C440 402 480 388 512 368 C530 354 556 330 568 300 C576 278 580 252 584 226', VEIN, VEIND, 4) + lab(610, 392, 'Left gastroepiploic vein', 'end', 540, 352)) +
        part('rgev', ves('M400 404 C360 402 320 390 290 376 C260 362 236 348 216 340', VEIN, VEIND, 4) + lab(300, 420, 'Right gastroepiploic vein', 'middle', 300, 384)) +
      '</g>' +

      // ---- nerves ----
      '<g data-layer="nerve">' +
        '<path d="M262 96 L262 300" stroke="#ff5b6e" stroke-width="8" opacity=".22" stroke-linecap="round"/>' +
        part('postvag', ves('M392 0 C393 30 393 60 392 90', NERVE, NERVED, 3, true) + '<path d="M392 0 L392 90" stroke="' + NERVE + '" stroke-width="2.4" stroke-dasharray="5 5"/>' +
          ves('M392 92 C412 150 452 214 482 286', NERVE, NERVED, 2.5, true) + ves('M392 92 C352 128 306 168 274 190', NERVE, NERVED, 2.5, true) + lab(470, 300, 'Posterior vagal trunk (behind)', 'middle', 470, 266)) +
        part('antvag', ves('M378 0 C380 30 381 60 382 90', NERVE, NERVED, 3.4) + ves('M382 90 C378 140 362 190 334 236', NERVE, NERVED, 2.4) +
          ves('M382 92 C402 142 420 200 440 262', NERVE, NERVED, 2.4) + ves('M384 90 C420 116 468 148 504 196', NERVE, NERVED, 2.4) + lab(420, 18, 'Anterior vagal trunk', 'start', 384, 30)) +
        part('coeplex', '<g fill="' + NERVE + '" stroke="' + NERVED + '" stroke-width="1.5"><ellipse cx="246" cy="186" rx="7" ry="5"/><ellipse cx="279" cy="185" rx="7" ry="5"/><ellipse cx="245" cy="210" rx="7" ry="5"/><ellipse cx="280" cy="210" rx="7" ry="5"/></g>' +
          '<path d="M246 186 L279 185 L280 210 L245 210 Z M246 186 L280 210 M279 185 L245 210" fill="none" stroke="' + NERVE + '" stroke-width="1.5"/><circle cx="262" cy="197" r="20" fill="transparent"/>' + lab(196, 236, 'Coeliac plexus', 'middle', 246, 214)) +
      '</g>' +
      '</svg>';
  }

  var icon = '<svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" style="color:#f17ba1"><path d="M18 33 V20 M18 20 C18 14 12 12 9 6 M18 20 C18 14 25 11 27 5 M12 12 L6 13 M24 11 L30 13" /><circle cx="18" cy="20" r="2.6" fill="currentColor"/></svg>';

  window.LXLAB.add({
    id: 'stomach-anat', lid: 'anat-01-stomach', subject: 'anat', kind: 'Trace lab', icon: icon,
    title: 'The stomach’s blood and nerve supply',
    blurb: 'Trace every artery from the aorta, follow the veins home, and find the two vagal trunks.',
    minutes: '8–10 min', sources: 'Anatomy · The stomach (arteries, veins, lymph, nerve supply)',
    cards: ['anat-01-stomach:external-features', 'anat-01-stomach:the-arteries', 'anat-01-stomach:the-veins', 'anat-01-stomach:nerve-supply', 'anat-01-stomach:lymph-drainage'],
    svg: svg,
    parts: {
      oes: { name: 'Oesophagus', info: 'Joins the stomach at the cardiac orifice.' }, duo: { name: 'Duodenum', info: 'Joins the stomach at the pyloric orifice.' },
      spleen: { name: 'Spleen', info: 'Tied to the upper part of the greater curvature by the gastrosplenic ligament.' },
      fundus: { name: 'Fundus', info: 'The dome above the horizontal line from the cardiac notch, left of the cardiac orifice. It’s filled with gas.' },
      body: { name: 'Body', info: 'From below the fundus down to the incisura angularis (the angular notch).' },
      pyl: { name: 'Pyloric part', info: 'Antrum, canal and sphincter, at the transpyloric plane (L1). A line from the angular notch to the greater curvature separates it from the body.' },
      lesser: { name: 'Lesser curvature', info: 'The right border. The lesser omentum ties it to the liver, and the right and left gastric vessels run along it.' },
      greater: { name: 'Greater curvature', info: 'The left border. The gastrophrenic and gastrosplenic ligaments and the greater omentum hang from it; the gastroepiploic vessels run along it.' },
      pylorus: { name: 'Pyloric sphincter', info: 'A true sphincter: a thickening of the circular muscle.' },
      cardia: { name: 'Cardiac orifice', info: 'Not a true sphincter, a physiological one. It prevents oesophageal reflux.' },
      aorta: { name: 'Abdominal aorta', info: 'Every artery of the stomach starts here, through the coeliac trunk.' },
      coeliac: { name: 'Coeliac trunk', info: 'All the stomach’s arteries come from the coeliac trunk and its branches.' },
      lga: { name: 'Left gastric artery', info: 'From the <b>coeliac trunk</b>. Runs along the lesser curvature. Supplies the <b>lower third of the oesophagus</b> and the upper right part of the stomach.' },
      hep: { name: 'Hepatic artery', info: 'A branch of the coeliac trunk. It gives the <b>right gastric</b> and the <b>gastroduodenal</b>.' },
      rga: { name: 'Right gastric artery', info: 'From the <b>hepatic artery</b>. Runs to the left along the lesser curvature and anastomoses with the left gastric. Supplies the lower right part.' },
      gda: { name: 'Gastroduodenal artery', info: 'A branch of the hepatic artery. It gives the <b>right gastroepiploic</b>.' },
      rgea: { name: 'Right gastroepiploic artery', info: 'From the <b>gastroduodenal</b> branch of the hepatic. Supplies the <b>lower part of the greater curvature</b>.' },
      spl: { name: 'Splenic artery', info: 'A branch of the coeliac trunk. It runs behind the stomach (it’s part of the stomach bed) to the spleen, and gives the <b>short gastrics</b> and the <b>left gastroepiploic</b>.' },
      sga: { name: 'Short gastric arteries', info: 'From the <b>splenic artery</b> at the hilum of the spleen. They run in the gastrosplenic ligament and supply the <b>fundus</b>.' },
      lgea: { name: 'Left gastroepiploic artery', info: 'From the <b>splenic artery</b>. Runs in the upper part of the greater omentum and supplies the <b>upper part of the greater curvature</b>.' },
      pv: { name: 'Portal vein', info: 'All the stomach’s veins end in the portal circulation. The <b>right and left gastric veins</b> drain straight into the portal vein.' },
      spv: { name: 'Splenic vein', info: 'Takes the <b>short gastric</b> and <b>left gastroepiploic</b> veins.' },
      smv: { name: 'Superior mesenteric vein', info: 'Takes the <b>right gastroepiploic</b> vein.' },
      lgv: { name: 'Left gastric vein', info: 'Follows its artery along the lesser curvature and drains into the <b>portal vein directly</b>.' },
      rgv: { name: 'Right gastric vein', info: 'Drains into the <b>portal vein directly</b>.' },
      sgv: { name: 'Short gastric veins', info: 'Drain into the <b>splenic vein</b>.' },
      lgev: { name: 'Left gastroepiploic vein', info: 'Drains into the <b>splenic vein</b>.' },
      rgev: { name: 'Right gastroepiploic vein', info: 'Drains into the <b>superior mesenteric vein</b>.' },
      antvag: { name: 'Anterior vagal trunk', info: 'Formed mainly from the <b>left vagus</b>. Parasympathetic supply to the <b>anterior surface</b>.', from: 'LARP: Left → Anterior' },
      postvag: { name: 'Posterior vagal trunk', info: 'Formed mainly from the <b>right vagus</b>. Supplies the <b>posterior surface</b>. Dashed: it runs behind.', from: 'LARP: Right → Posterior' },
      coeplex: { name: 'Coeliac plexus', info: 'The <b>sympathetic</b> supply of the stomach comes from the coeliac plexus (from the sympathetic chain).' }
    },
    stages: [
      { type: 'explore', title: 'Meet the landmarks', show: ['base'], min: 3,
        text: 'The vessels run along these landmarks. Tap at least three parts of the stomach.',
        parts: ['fundus', 'body', 'pyl', 'lesser', 'greater', 'pylorus', 'cardia', 'oes', 'duo', 'spleen'] },
      { type: 'explore', title: 'The arteries', show: ['base', 'art'], min: 5,
        text: 'Every one comes from the coeliac trunk. Tap each artery: where it comes from, where it runs, what it feeds.',
        parts: ['aorta', 'coeliac', 'lga', 'hep', 'rga', 'gda', 'rgea', 'spl', 'sga', 'lgea'] },
      { type: 'tap', title: 'Find the artery', show: ['base', 'art'], n: 6,
        text: 'The labels are gone. Tap the right vessel.',
        only: ['aorta', 'coeliac', 'lga', 'hep', 'rga', 'gda', 'rgea', 'spl', 'sga', 'lgea'],
        prompts: [
          { q: 'Which artery supplies the <b>fundus</b>?', part: 'sga' },
          { q: 'Which artery also supplies the <b>lower third of the oesophagus</b>?', part: 'lga' },
          { q: 'Which artery runs along the <b>lower part of the greater curvature</b>?', part: 'rgea' },
          { q: 'Which artery runs along the <b>upper part of the greater curvature</b>?', part: 'lgea' },
          { q: 'Which artery comes from the hepatic and joins the left gastric along the lesser curvature?', part: 'rga' },
          { q: 'Tap the trunk that <b>every</b> artery of the stomach comes from.', part: 'coeliac' },
          { q: 'Which artery gives off the <b>right gastroepiploic</b>?', part: 'gda' },
          { q: 'Which artery gives the <b>short gastrics</b> and the <b>left gastroepiploic</b>?', part: 'spl' }
        ] },
      { type: 'trace', title: 'Follow the blood', show: ['base', 'art'],
        text: 'Start at the aorta and tap each vessel the blood passes through, in order.',
        only: ['aorta', 'coeliac', 'lga', 'hep', 'rga', 'gda', 'rgea', 'spl', 'sga', 'lgea'],
        paths: [
          { q: 'From the aorta to the <b>fundus</b>.', path: ['aorta', 'coeliac', 'spl', 'sga'], why: 'Aorta → coeliac trunk → splenic → short gastrics (in the gastrosplenic ligament).' },
          { q: 'From the aorta to the <b>lower part of the greater curvature</b>.', path: ['aorta', 'coeliac', 'hep', 'gda', 'rgea'], why: 'Aorta → coeliac trunk → hepatic → gastroduodenal → right gastroepiploic.' },
          { q: 'From the aorta to the <b>lower right part</b> of the stomach, along the lesser curvature.', path: ['aorta', 'coeliac', 'hep', 'rga'], why: 'Aorta → coeliac trunk → hepatic → right gastric.' }
        ] },
      { type: 'explore', title: 'The veins', show: ['base', 'vein'], min: 3,
        text: 'The veins follow the arteries, and all of them end in the portal circulation. Tap them to see where each one drains.',
        parts: ['pv', 'spv', 'smv', 'lgv', 'rgv', 'sgv', 'lgev', 'rgev'] },
      { type: 'sort', title: 'Where does it drain?', show: ['base', 'vein'], labels: false,
        text: 'The glowing vein: where does it empty? Follow it on the picture.',
        bins: ['Portal vein directly', 'Splenic vein', 'Superior mesenteric'],
        items: [['Left gastric vein', 0, 'lgv'], ['Right gastric vein', 0, 'rgv'], ['Short gastric veins', 1, 'sgv'], ['Left gastroepiploic vein', 1, 'lgev'], ['Right gastroepiploic vein', 2, 'rgev']],
        why: 'The gastrics go straight to the portal vein; the left side (short gastrics, left gastroepiploic) to the splenic; the right gastroepiploic to the superior mesenteric.' },
      { type: 'explore', title: 'The nerves', show: ['base', 'nerve'], min: 3,
        text: 'Two vagal trunks for the parasympathetic supply, one plexus for the sympathetic. Tap all three.',
        parts: ['antvag', 'postvag', 'coeplex'] },
      { type: 'choice', title: 'Think it through', show: ['base', 'art', 'nerve'], labels: false,
        qs: [
          { q: 'The anterior vagal trunk is formed mainly from…', opts: ['The left vagus', 'The right vagus', 'The coeliac plexus', 'The sympathetic chain'], a: 0, glow: ['antvag'], why: 'LARP: Left vagus → Anterior trunk, Right vagus → Posterior trunk.' },
          { q: 'Which surface does the posterior vagal trunk supply?', opts: ['The posterior surface', 'The anterior surface', 'Only the fundus', 'Only the lesser curvature'], a: 0, glow: ['postvag'], why: 'The posterior trunk (right vagus) supplies the posterior surface.' },
          { q: 'Where does the stomach’s <b>sympathetic</b> supply come from?', opts: ['The coeliac plexus', 'The anterior vagal trunk', 'The posterior vagal trunk', 'The left vagus'], a: 0, glow: ['coeplex'], why: 'Sympathetic: the coeliac plexus (from the sympathetic chain). The vagi are parasympathetic.' },
          { q: 'The stomach’s lymph vessels follow the arteries. Where does <b>all</b> of it collect, before the thoracic duct?', opts: ['The coeliac nodes', 'The left gastric nodes', 'The short gastric nodes', 'The right gastroepiploic nodes'], a: 0, glow: ['coeliac'], why: 'First to the gastric, gastroepiploic and short gastric nodes, then all of it to the coeliac nodes, then the thoracic duct.' },
          { q: 'The splenic artery is tied off near its start. Which branches lose their main source?', opts: ['The short gastrics and the left gastroepiploic', 'The left and right gastric', 'The right gastroepiploic', 'The gastroduodenal'], a: 0, glow: ['spl'], why: 'Both come from the splenic artery. The gastrics come from the coeliac trunk and the hepatic; the right gastroepiploic from the gastroduodenal.' }
        ] }
    ]
  });
})();
