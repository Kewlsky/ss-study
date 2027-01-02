/* GIT Study (v3.1 Nexus) — Jarvis Skill lab: the abdominal examination station.
   The checklist keeps the wording of the Clinical Skill Lab handout (Third Year): preparation, inspection, palpation (light, deep, liver,
   spleen, kidney, rebound, ascites), percussion, auscultation, related areas.
   The live patient's findings, the patients, the tips and the viva answers are standard medicine written for practice:
   drafts, check them with your skill lab tutor before sharing.
   Loads after jx-skill-data.js and jx-skill-scene.js, before jx-skill.js. Adds: the station, its report, its patients, the lying patient (SKSCENE.Abd)
   and its close-ups (SKSCENE.INS.*). */
(function () {
  'use strict';
  var SK = window.SKILLS, SC = window.SKSCENE;
  if (!SK || !SC || !SK.h || !SC.h) return;
  var A = SK.h.A, I = SK.h.I, ok = SK.h.ok, cap = SK.h.cap;

  var ABDR = ['rhc', 'epi', 'lhc', 'rflank', 'umb', 'lflank', 'rif', 'hyp', 'lif'];
  var ORDER = ['lif', 'lflank', 'lhc', 'epi', 'rhc', 'rflank', 'rif', 'hyp', 'umb'];   // round the abdomen, the painful region last
  var RN = { rhc: 'right hypochondrium', epi: 'epigastrium', lhc: 'left hypochondrium', rflank: 'right flank', umb: 'umbilical region', lflank: 'left flank', rif: 'right iliac fossa',
    hyp: 'suprapubic region', lif: 'left iliac fossa', rloin: 'right loin', lloin: 'left loin', rgroin: 'right groin', lgroin: 'left groin', head: 'face' };
  var k0; for (k0 in RN) SK.REGN[k0] = RN[k0];
  SK.tools.perc = ['Percuss', 'Finger on finger: the note'];
  SK.tools.steth = ['Stethoscope', 'Bowel sounds, bruits'];
  SK.tools.tape = ['Tape measure', 'Liver span in cm'];

  /* ---------- the patient's findings ---------- */
  function tl(P, reg) { var t = P.tender || {}; return t[reg] || t.all || 0; }
  function order(P) { var o = ORDER.filter(function (r) { return r !== P.pain; }); if (P.pain && ABDR.indexOf(P.pain) >= 0) o.push(P.pain); return o; }
  function sideOf(t) { var m = /\b(right|left)\b(?! hand)/.exec(t || ''); return m ? (m[1] === 'right' ? 'R' : 'L') : ''; }
  function sw(s) { return s === 'L' ? 'left' : 'right'; }
  function tx(X) { return X.part || X.text || ''; }   // the whole phrase you said ('' for a tap)
  function span(P) { return P.span || 12; }
  function liverTxt(P) {
    var L = P.liver;
    if (!L || !L.cm) return 'not palpable: your fingers reach the right costal margin without meeting an edge.';
    return 'the edge comes down to meet your fingers ' + L.cm + ' cm below the right costal margin: ' + (L.tender ? 'tender' : 'not tender') + ', ' + L.cons + ', ' + L.surf + ' surface, ' + L.edge + ' edge.' +
      (L.puls ? ' With a hand on each side of it, the liver pushes your hands apart with each heartbeat (expansile pulsation).' : '');
  }
  function spleenTxt(P) {
    var S = P.spleen;
    if (!S || !S.cm) return 'not palpable, all the way from the right iliac fossa to the left costal margin.';
    if (S.cm >= 10) return 'a huge mass: its lower pole is past the umbilicus toward the right iliac fossa, about ' + S.cm + ' cm below the left costal margin. Firm, smooth, sharp edge, a notch on its medial border, you can\'t get above it, and it moves down and across with each breath.';
    return 'the tip meets your fingers ' + S.cm + ' cm below the left costal margin as they breathe in: ' + S.cons + ', smooth, sharp edge, not tender.';
  }
  function regTxt(P, reg, deep) {
    if (P.asc === 2) return deep ? 'tense with fluid: nothing can be felt deep' : 'tense and tight, not tender';
    var t = tl(P, reg), bits = [t >= 2 ? 'very tender' : t ? 'tender' : 'soft, not tender'];
    if (P.guard === reg) bits.push('guarding: the muscles tighten under your hand');
    if (deep) {
      if (P.liver && P.liver.cm && (reg === 'rhc' || reg === 'epi')) bits.push('a firm edge below the costal margin (the liver?)');
      if (P.spleen && P.spleen.cm && (reg === 'lhc' || (P.spleen.cm >= 8 && reg === 'lflank') || (P.spleen.cm >= 10 && reg === 'umb'))) bits.push('a firm mass (the spleen?)');
      if (P.kid && ((reg === 'rflank' && P.kid.R) || (reg === 'lflank' && P.kid.L))) bits.push('a deep, lumpy mass (a kidney?)');
    }
    return bits.join(', ');
  }
  function palpAll(P, deep) {
    if (P.asc === 2) return deep ? 'Deep palpation: the abdomen is tense with fluid and you can\'t feel anything under it. Try dipping.' : 'Tense and tight all over, not tender.';
    var o = order(P), tender = o.filter(function (r) { return tl(P, r); }), s;
    if (tender.length >= 7) s = 'Mildly tender all over, no guarding.';
    else if (tender.length) s = 'Soft elsewhere, but ' + (tl(P, tender[tender.length - 1]) >= 2 ? 'very tender' : 'tender') + ' in the ' + tender.map(function (r) { return RN[r]; }).join(' and ') + (P.guard ? ', with guarding in the ' + RN[P.guard] : '') + '.';
    else s = 'Soft and not tender in all nine regions; no guarding or rigidity.';
    if (P.dist && !deep) s = 'Distended. ' + s;
    if (deep) {
      var m = [];
      if (P.liver && P.liver.cm) m.push('a firm edge under the right costal margin (palpate the liver properly, from the right iliac fossa)');
      if (P.spleen && P.spleen.cm) m.push(P.spleen.cm >= 10 ? 'a large firm mass from the left upper quadrant to past the umbilicus' : 'a firm mass under the left costal margin');
      if (P.kid) m.push('a deep, lumpy mass in each flank');
      s = 'Deep: ' + (m.length ? m.join('; ') + '. ' : 'no masses. ') + s;
    }
    return s;
  }
  function contourTxt(P) {
    if (P.dist === 2) return 'Grossly distended and tense, symmetrical; the skin is shiny and stretched and the flanks bulge.';
    if (P.flanks) return 'Distended, with full, bulging flanks; symmetrical.';
    if (P.dist) return 'Distended and symmetrical; the flanks are not full.';
    if (P.asym) return P.asym;
    return 'Flat and symmetrical.';
  }
  function skinTxt(P) {
    var b = [];
    if (P.scar === 'pfan') b.push('a healed transverse scar just above the pubis (Pfannenstiel: a caesarean section)');
    if (P.striae) b.push('pink-silver striae on the lower flanks (stretched skin)');
    if (P.veins) b.push('dilated, tortuous veins radiating out from the umbilicus (caput medusae)');
    b.push(P.hairF ? 'scanty pubic hair with a female (flat-topped) pattern in a man' : 'a normal pubic hair pattern');
    if (b.length === 1) return 'No scars, striae, pigmentation, dilated veins, sinuses or fistulae; ' + b[0] + '.';
    return cap(b.join('; ')) + '. No pigmentation, sinuses or fistulae.';
  }
  function umbTxt(P) {
    return P.umb === 'ev' ? 'Midway, everted and stretched (raised pressure inside), no discharge.' : P.umb === 'flat' ? 'Midway, flattened into a transverse slit, no discharge.' : 'Midway, inverted, no discharge.';
  }
  function note(P, reg) {
    if (P.perc === 'tymp') return 'tymp';
    if (P.asc === 2 && reg !== 'umb' && reg !== 'epi') return 'dull';
    if (P.asc && (reg === 'rflank' || reg === 'lflank')) return 'dull';
    if (P.spleen && P.spleen.cm && (reg === 'lhc' || (P.spleen.cm >= 8 && reg === 'lflank') || (P.spleen.cm >= 10 && reg === 'umb'))) return 'dull';
    if (P.liver && P.liver.cm >= 3 && reg === 'rhc') return 'dull';
    return 'res';
  }
  var NOTE = { res: 'resonant', dull: 'dull', tymp: 'tympanic' };

  /* ---------- responses ---------- */
  function palpR(P, X, reg, deep) {
    var all = reg === '*', regs = all ? order(P) : [reg], r = { it: [deep ? 'deep' : 'light'] };
    if (!deep) X.didLight = 1;
    if (all) { r.regs = regs; r.seq = regs; }
    if (!X.started) {
      X.started = 1;
      if (P.pain && regs[0] === P.pain) r.warn = 'Start away from the painful area and examine it last.';
      else r.it.push('away');
    }
    if (!X.exposed) r.warn = (r.warn ? r.warn + ' ' : '') + 'Expose the abdomen first: xiphisternum to pubis.';
    if (regs.some(function (g) { return tl(P, g); }) && P.asc !== 2) { X.hurt = 1; r.body = 'grimace'; r.say = P.ouch || 'Ow, that\'s sore.'; }
    r.see = all ? palpAll(P, deep) : cap(RN[reg] || 'there') + ': ' + regTxt(P, reg, deep) + '.';
    return r;
  }
  function organStart(X, reg, re) { var t = tx(X); return t ? re.test(t) : reg === 'rif'; }   // typed: only if you said where you start; tapped: the region you tapped
  function liverR(P, X, reg) {
    var t = tx(X), L = P.liver || {}, r = { it: [] };
    X.lastOrg = 'liver'; X.orgN = X.n;
    if (organStart(X, reg, /iliac fossa|\brif\b|from below|lower (abdomen|quadrant)|right lower|start\w* low/) || X.livRif) { r.it.push('liv-rif'); X.livRif = 1; }
    else r.warn = 'Start in the right iliac fossa: a very big liver can reach down there.';
    if (!t || /parallel|costal margin|lateral to|radial|index finger|edge of (my|the|your) (hand|finger)/.test(t)) r.it.push('liv-hand');
    if (!t || /breath|breathe|inspir|inhale/.test(t) || X.breathN === X.n - 1) r.it.push('liv-insp');
    else r.warn = (r.warn ? r.warn + ' ' : '') + 'Feel at the height of a deep breath in: the liver comes down to meet your fingers.';
    if (P.asc === 2) { r.see = 'Liver: the abdomen is tense with fluid, so no edge can be felt this way. Try dipping.'; return r; }
    r.see = 'Liver: ' + liverTxt(P);
    r.inset = { k: 'organ', o: 'liver', cm: L.cm || 0 };
    if (L.cm) r.body = 'liver';
    if (L.tender) { r.body = (r.body ? r.body + ' ' : '') + 'grimace'; r.say = 'Ah, it\'s sore there.'; X.hurt = 1; }
    return r;
  }
  function spleenR(P, X, reg) {
    var t = tx(X), S = P.spleen || {}, r = { it: [] };
    X.lastOrg = 'spleen'; X.orgN = X.n;
    if (organStart(X, reg, /iliac fossa|\brif\b|from below|diagonal\w*|towards? the left costal|right lower|start\w* low/) || X.splRif) { r.it.push('spl-rif'); X.splRif = 1; }
    else r.warn = 'Start in the right iliac fossa and move diagonally up to the left costal margin: the spleen grows that way.';
    var held = /(left )?hand (behind|under|around|support\w*)|ribs (forward|up)|lift\w* (the )?(left )?ribs/.test(t || '');
    if (held) r.it.push('spl-hand');
    if (P.asc === 2) { r.see = 'Spleen: the abdomen is tense with fluid, so nothing can be felt this way. Try dipping.'; return r; }
    r.see = 'Spleen' + (held ? ' (your left hand lifting the lower ribs forward)' : '') + ': ' + spleenTxt(P) + (!S.cm && !held && !X.splHeld ? ' Not felt? Support the ribs from behind with your left hand and try again.' : '');
    if (held) X.splHeld = 1;
    r.inset = { k: 'organ', o: 'spleen', cm: S.cm || 0, notch: !!S.notch };
    if (S.cm) r.body = 'spleen';
    return r;
  }
  function kidR(P, X, reg) {
    var s = reg === 'lloin' ? 'L' : 'R', big = P.kid && P.kid[s], r = {};
    X.lastOrg = 'kid' + s; X.orgN = X.n;
    r.see = big ? cap(sw(s)) + ' kidney: a large, lumpy mass in the ' + sw(s) + ' loin, felt between your two hands. It bounces forward against your front hand (ballotable), you can get above it, and it moves down with breathing.'
      : cap(sw(s)) + ' kidney: not felt' + (s === 'R' ? ' (at most the lower pole, in a thin person).' : '.');
    r.inset = { k: 'kidney', big: !!big, s: s };
    if (big) r.body = 'kid' + s;
    if (tx(X) && !/breath|breathe|inspir|inhale/.test(tx(X)) && X.breathN !== X.n - 1) r.warn = 'Push the back hand forward as they take a deep breath in.';
    return r;
  }
  function rollR(P, X) {
    var s = sideOf(tx(X)) || 'R', r = { body: 'roll-' + s };
    X.roll = s;
    if (X.lastOrg === 'spleen' && X.n - X.orgN <= 2) {
      X.orgN = X.n;
      if (s !== 'R') { r.warn = 'Roll them slightly toward you, onto their right side.'; r.see = 'They roll onto their left side.'; return r; }
      r.it = ['spl-roll'];
      r.see = 'Rolled slightly onto the right side, you feel again under the left costal margin: spleen ' + spleenTxt(P);
      r.inset = { k: 'organ', o: 'spleen', cm: (P.spleen || {}).cm || 0 };
      return r;
    }
    if (X.sd) {
      X.sd.wait = false;
      r.see = 'They roll onto their ' + sw(s) + ' side; your finger stays on the ' + sw(X.sd.side) + ' flank.';
      if (s === X.sd.side) r.warn = 'Roll them away from your finger (onto the other side), so free fluid runs away from that flank.';
      return r;
    }
    r.see = 'They roll onto their ' + sw(s) + ' side.';
    return r;
  }
  var tenseShift = 'Dull almost everywhere; after the roll the flank stays largely dull. In tense ascites the fluid thrill is the better test.';
  function shiftInset(P) { return { k: 'shift', pos: !!P.asc, tense: P.asc === 2 }; }
  function flankR(P, X, reg) {
    var s = reg === 'lflank' ? 'L' : 'R', r = { it: ['perc-tech'] };
    if (X.sd && X.sd.side === s && X.roll && X.roll !== s) {
      r.it.push('shift'); r.regs = [reg];
      if (!X.sd.wait) r.warn = 'Wait about half a minute after the roll, so the fluid can settle.';
      r.see = P.asc === 2 ? tenseShift : P.asc ? 'Now RESONANT where it was dull: the fluid has run away from this flank. Shifting dullness POSITIVE (ascites).' : 'Still resonant: shifting dullness negative.';
      r.inset = shiftInset(P);
      X.sd = null;
      return r;
    }
    X.sd = { side: s, wait: false };
    r.see = P.asc === 2 ? 'Dull almost from the centre: the abdomen is full of fluid (here the fluid thrill is the better test). Keep your finger at the ' + sw(s) + ' flank.'
      : P.asc ? 'Resonant over the centre, then DULL in the ' + sw(s) + ' flank. Keep your finger on that spot.'
      : (P.perc === 'tymp' ? 'Tympanic' : 'Resonant') + ' all the way out to the ' + sw(s) + ' flank. (For the full test, keep your finger there, roll them away, wait, and percuss again.)';
    r.inset = { k: 'perc', note: P.asc ? 'dull' : P.perc === 'tymp' ? 'tymp' : 'res' };
    if (P.asc) r.body = 'dull' + s;
    return r;
  }
  function bruitR(P, reg) {
    var T = { umb: 'Beside the umbilicus (renal arteries): no bruit.', epi: P.hum ? 'Epigastrium: a soft, continuous venous hum (blood in portal–systemic collaterals; rare).' : 'Epigastrium: no venous hum.',
      rhc: 'Over the liver: no bruit, no friction rub.', lhc: 'Over the spleen: no friction rub.', rgroin: 'Right femoral artery: no bruit.', lgroin: 'Left femoral artery: no bruit.' };
    if (reg !== '*') return { see: T[reg] || 'No bruit there.', inset: { k: 'steth', bs: reg === 'epi' && P.hum ? 'hum' : 'quiet' } };
    return { see: 'Renal arteries (beside the umbilicus), both femoral arteries and over the liver: no bruits. ' + (P.hum ? 'In the epigastrium, a soft continuous venous hum (portal–systemic collaterals).' : 'No venous hum in the epigastrium.') + ' No friction rub over the liver or spleen.',
      regs: ['umb', 'epi', 'rhc', 'lhc', 'rgroin', 'lgroin'], seq: ['umb', 'rgroin', 'lgroin', 'rhc', 'epi', 'lhc'], inset: { k: 'steth', bs: P.hum ? 'hum' : 'quiet' } };
  }

  /* ---------- the station ---------- */
  function it(id, sec, t, m, how, o) {
    var x = I(id, sec, t, m, how, o && o.need);
    if (o) { if (o.byReg) x.byReg = 1; if (o.when) x.when = o.when; if (o.lab) x.lab = o.lab; }
    return x;
  }
  function ABD() {
    var items = [
      it('stand', 'Start', 'Stood on the patient\'s right side', 1, 'Stand on the right, at the level of the abdomen: kneel or sit so your forearm is level with it.'),
      it('supine', 'Start', 'Patient supine on a firm couch, one pillow under the head, arms by the side', 2, '"Lie flat on your back for me, one pillow, arms by your sides." This relaxes the abdominal wall.'),
      it('expose', 'Start', 'Abdomen exposed from the xiphisternum to the pubis', 2, 'Fold the gown up to the xiphisternum and the sheet down to the pubis; the groins stay in view.'),
      it('relax', 'Start', 'Asked the patient to relax and breathe deeply through the mouth', 1, '"Let your tummy go loose, and breathe slowly through your mouth."'),
      it('painq', 'Start', 'Asked the patient to report any pain felt during the examination', 1, '"Tell me if anything hurts." Say it before you touch.'),
      it('look-side', 'Inspection', 'Observed the abdomen carefully from the side and the end of the bed (tangentially)', 2, 'Crouch so your eyes are level with the abdomen and look across it, then look from the foot of the bed.'),
      it('breath', 'Inspection', 'Asked for a deep breath: type of respiratory movement', 1, 'Normally the abdomen rises with each breath (abdominal breathing in men, thoraco-abdominal in women). With peritonitis it hardly moves.'),
      it('contour', 'Inspection', 'Commented on contour (flat / protruded / scaphoid), distension and symmetry', 2, ''),
      it('skin', 'Inspection', 'Skin: scars, striae, pigmentation, pubic hair pattern, dilated veins (site, direction of filling), sinuses or fistulae', 2, 'Dilated vein: press two fingers on it, slide them apart to empty it, lift one finger and watch which way it refills. Repeat lifting the other.'),
      it('umb', 'Inspection', 'Umbilicus: position (midway / deviated), shape (everted / inverted), discharge', 1, ''),
      it('puls', 'Inspection', 'Visible pulsation and visible peristalsis (site, direction)', 1, 'Look across the abdomen at eye level for a while: waves of peristalsis come and go.'),
      it('recti', 'Inspection', 'Divarication of recti: asked the patient to raise the head and shoulders without support', 1, '"Lift your head and shoulders off the pillow, hands by your sides." A midline bulge between the recti is divarication.'),
      it('hernia', 'Inspection', 'Hernia orifices (umbilical, epigastric, inguinal…): asked the patient to stand and cough', 2, '"Stand up for me and give a cough." Watch each orifice for an expansile cough impulse. It can be done at the end of the examination.'),
      it('gentle', 'Palpation', 'Assured the patient the examination would be as gentle as possible', 1, ''),
      it('site', 'Palpation', 'Inquired about the site of pain', 1, '"Where is the pain? Can you point to it with one finger?"'),
      it('away', 'Palpation', 'Started away from the painful area', 1, 'Begin in the region furthest from the pain and examine the painful area last.'),
      it('light', 'Palpation', 'Light palpation: warm flat hand, forearm horizontal, finger pulps; each quadrant in a systematic way', 3, 'Hand flat, wrist and forearm level with the abdomen, fingers slightly bent at the knuckles to mould to the wall. Go round all nine regions.', { need: 4, byReg: 1, lab: 'all quadrants' }),
      it('face', 'Palpation', 'Noticed the patient\'s facial expression', 2, 'Look at their face, not at your hand: a wince tells you before they do.'),
      it('deep', 'Palpation', 'Deep palpation of all quadrants in a systematic way; commented on any mass', 3, 'Press deeper with the flat of the fingers, region by region, feeling for masses.', { need: 4, byReg: 1, lab: 'all quadrants' }),
      it('knees', 'Palpation', 'Tense abdomen: knees bent up, deep breathing, attention distracted', 1, 'Bending the knees relaxes the abdominal wall; talking distracts them from tensing up.', { when: function (P) { return !!P.pain; } }),
      it('twohand', 'Palpation', 'Obesity or deep structures: two hands, one pressing over the other', 1, 'Put one hand on top of the other and press with the top hand.', { when: function (P) { return !!P.obese; } }),
      it('liv-rif', 'Liver', 'Started from the right iliac fossa', 2, 'A huge liver can reach the iliac fossa: start low so you don\'t start on top of it.'),
      it('liv-hand', 'Liver', 'Right hand parallel to the right costal margin, lateral to the rectus sheath', 1, 'The radial border of your index finger faces the liver edge.'),
      it('liv-insp', 'Liver', 'Pressed in and up at the height of inspiration, moving up with each breath to the costal margin', 2, '"Breathe in deeply." The liver comes down to meet your fingers. Move up 1–2 cm with each breath.'),
      it('spl-rif', 'Spleen', 'Started from the right iliac fossa, moving up and to the left costal margin with each breath', 2, 'The spleen grows down and across toward the right iliac fossa, so follow that diagonal.'),
      it('spl-hand', 'Spleen', 'Not felt: left hand behind the left lower ribs pressing forward', 1, 'Your left hand lifts the ribs and spleen forward while the right hand feels under the costal margin during a deep breath.', { when: function (P) { return !P.spleen; } }),
      it('spl-roll', 'Spleen', 'Still not felt: rolled the patient slightly toward the right and repeated', 1, 'Rolling them toward you brings a small spleen forward.', { when: function (P) { return !P.spleen; } }),
      it('kid', 'Kidney', 'Bimanual: left hand in the loin below the 12th rib, right hand in front below the costal margin, deep breath; each side', 3, 'Push the back hand forward as they breathe in: a big kidney bounces against the front hand (ballotable).', { need: 2, byReg: 1 }),
      it('rebound', 'Rebound', 'Rebound tenderness: deep pressure in the right iliac fossa, then quick release; noted the face', 2, 'Press slowly and deeply, then lift your hand off quickly. Pain on letting go = peritoneal irritation.'),
      it('thrill', 'Ascites', 'Fluid thrill: flat hand on one flank, the patient\'s hand edge on the midline, flicked the opposite flank', 2, 'The edge of the patient\'s (or a helper\'s) hand along the midline stops a false wave through fat.'),
      it('dip', 'Ascites', 'Tense ascites: dipping method to feel the organs', 1, 'Quick short pushes with the fingertips move the fluid aside, so you bump into the liver or spleen.', { when: function (P) { return P.asc === 2; } }),
      it('perc-tech', 'Percussion', 'Technique: middle finger flat and firm, short sharp blows from the wrist', 1, 'Strike the middle phalanx with the tip of the bent middle finger of the other hand, and lift it off at once. The movement comes from the wrist.'),
      it('perc-all', 'Percussion', 'Percussed the whole abdomen lightly in all quadrants and commented on the note', 2, ''),
      it('liv-up', 'Percussion', 'Liver upper border: from the 2nd right space in the midclavicular line downwards (deep percussion)', 2, 'Resonant lung, then dull: usually at the 5th space.'),
      it('liv-low', 'Percussion', 'Liver lower border: from the right iliac fossa upwards (light percussion)', 2, 'Resonant bowel, then dull: usually at the costal margin.'),
      it('span', 'Percussion', 'Measured the liver span in cm in the midclavicular line', 1, 'From the upper border to the lower border, in the right midclavicular line.'),
      it('spl-perc', 'Percussion', 'Spleen: percussed from the 9th space at the costal margin out to the midaxillary line; where dullness starts', 1, ''),
      it('shift', 'Percussion', 'Shifting dullness: centre to flank till dull, finger kept, patient rolls away, half a minute, percussed again; each side', 3, 'A dull flank that turns resonant after the roll = free fluid (ascites).', { need: 2, byReg: 1 }),
      it('bs', 'Auscultation', 'Bowel sounds: listened (3 minutes before saying none are heard)', 2, 'Diaphragm just beside the umbilicus.'),
      it('bruit', 'Auscultation', 'Bruits: renal arteries (periumbilical), both femoral arteries, over the liver; venous hum in the epigastrium; rub over liver and spleen', 2, '', { need: 3, byReg: 1, lab: '3 or more sites' }),
      it('related', 'End', 'Mentioned that examining the groins, external genitalia and a per-rectal examination is mandatory', 2, 'Say it at the end: "To complete my examination I would examine the groins and external genitalia and do a per-rectal examination."')
    ];
    var conduct = [it('explain', 'Conduct', 'Explained the procedure to the patient', 4, ''), it('warm', 'Conduct', 'Warm hands; examined at the level of the abdomen', 2, ''),
      it('dignity', 'Conduct', 'Privacy and dignity: chest and legs kept covered', 2, ''), it('thank', 'Conduct', 'Thanked the patient and helped them cover up', 2, '')];
    var LOOKW = /side|end|foot|tangent|eye level|level|crouch|squat|kneel|bend|across/;
    var acts = SK.h.common({}).concat([
      A('a-stand', 'Start', 'Stand on the patient\'s right side', 'say', [], /(stand|standing|stay|be|examine( you)?) (on|at|by|from) (the |your )?right( hand)?( side)?|right side of the (bed|couch|patient)|(kneel|sit) (down )?(beside|by|next to) (you|the (bed|couch))|kneel\w*|level (of|with) the abdomen/, ['stand'],
        function (P, s, X) { X.side = 1; return { see: 'You stand on the patient\'s right, at the level of the abdomen.', it: /kneel|sit|level/.test(tx(X)) ? ['warm'] : [] }; }),
      A('a-lie', 'Start', 'Lie flat, one pillow, arms by the sides', 'say', [], /(lie|lay|lying) (down|flat|back|on (your|the) back)|supine|one pillow|arms (by|at|beside|along) (your|the) sides?|on (the|this) (couch|bed)|firm couch/, ['supine'],
        function (P, s, X) { X.lying = 1; X.roll = ''; return { say: P.asc === 2 ? 'I can manage flat for a little while, doctor.' : ok(), see: 'Lying flat on a firm couch, one pillow under the head, arms by the sides.', body: 'flat' }; }),
      A('a-expose', 'Start', 'Expose the abdomen, xiphisternum to pubis', 'say', [], /(expose|uncover|undress|(lift|pull|roll|fold) (up |down )?(your |the )?(shirt|top|gown|vest|trousers|clothes)|take off (your )?(shirt|top)|xiphi\w*|to the pubis|nipples? to|from the .{0,20}to the (pubis|groin|knees)|show me your (tummy|abdomen|belly))/, ['expose'],
        function (P, s, X) { X.exposed = 1; return { say: ok(), see: 'The abdomen is exposed from the xiphisternum to the pubis; the chest and legs stay covered.', body: 'expose', it: /sheet|cover|privacy|chaperon|blanket|drape/.test(tx(X)) ? ['dignity'] : [] }; }),
      A('a-dignity', 'Start', 'Draw the curtain, keep the chest and legs covered', 'say', [], /(chaperon\w*|privacy|curtains?|cover (your|the) (chest|legs)|a sheet|blanket|drape)/, ['dignity'],
        function () { return { see: 'Curtain drawn; the chest and legs stay under a sheet.' }; }),
      A('a-relax', 'Start', 'Relax, breathe slowly through the mouth', 'say', [], /(relax|let (your )?(tummy|belly|stomach|muscles) go|go loose|breathe?\w* (slowly |deeply |gently )?(in and out )?(through|from|with) (your|the) mouth|mouth breath\w*)/, ['relax'],
        function () { return { say: ok(), see: 'They relax, breathing through the mouth; the abdominal wall softens.' }; }),
      A('a-painq', 'Start', 'Tell me if anything hurts', 'say', [], /(tell|let) me (know )?(if|when) (it|anything|something|this) (hurts?|is (sore|painful|tender))|(report|say|tell me) .{0,15}(pain|hurts?|sore)|if you (feel|have) any pain|if (it|anything) (hurts|is sore)/, ['painq'],
        function (P) { return { say: P.pain ? 'I will. It\'s already sore, doctor.' : 'Okay, doctor.' }; }),
      A('a-site', 'Palpation', 'Where is the pain?', 'say', [], /where (is|does) (the |it |your )?(pain|hurt|sore|ache)|where (does it|do you) (hurt|feel (the )?pain|have (the )?pain)|site of (the )?pain|point (to|at) (the |where)|(are you in|do you have|any) pain\b|does it hurt( anywhere)?|is there (any )?pain/, ['site'],
        function (P) { return { say: P.painSay || 'No pain anywhere, doctor.', see: P.pain ? 'They point to the ' + RN[P.pain] + '.' : '' }; }),
      A('a-gentle', 'Palpation', 'I\'ll be as gentle as I can', 'say', [], /(as gentle as|i will be (careful|gentle)|ill be (careful|gentle)|i wont (hurt|press hard)|gently|careful)/, ['gentle'],
        function () { return { say: 'Thank you, doctor.' }; }),
      A('a-warm', 'Conduct', 'Warm your hands', 'say', [], /(warm|rub) (up )?(my|the|your) hands|my hands are (warm|cold)|warm hands?/, ['warm'],
        function () { return { see: 'You rub your hands warm.' }; }),
      A('a-side', 'Inspection', 'Look across the abdomen from the side and the foot of the bed', 'look', [], /(look|inspect|observ\w*|crouch|squat|kneel\w*|bend down|get down).{0,25}(from the side|side of the (bed|couch)|end of the (bed|couch)|foot of the (bed|couch)|tangential\w*|eye level|level of the abdomen|across the abdomen)|tangential\w*|(inspect|observe|look at) (the )?(abdomen|tummy|belly)|inspection|contour|distension|distention|symmetr\w*|shape of the abdomen/, [],
        function (P, s, X) {
          var full = !tx(X) || LOOKW.test(tx(X)), r = { it: full ? ['look-side', 'contour'] : ['contour'], see: contourTxt(P), inset: { k: 'profile', d: P.dist || 0, still: P.breath === 'still' } };
          if (!full) r.warn = 'Look tangentially too: crouch level with the abdomen at the side, then look from the foot of the bed.';
          if (!X.exposed) r.warn = 'Expose the abdomen first.';
          return r;
        }),
      A('a-breath', 'Inspection', 'Take a deep breath', 'say', [], /(take|give me) a (deep|big) breath|deep breath in|breathe in (deeply|for me|and hold)|big breath|breathe (deeply|in) for me|hold (your|the) breath|deep breath/, [],
        function (P, s, X) {
          X.breathN = X.n;
          if (X.lastOrg && X.n - X.orgN <= 2) {
            if (X.lastOrg === 'liver') { var lr = liverR(P, X, X.livRif ? 'rif' : 'rhc'); lr.it.push('liv-insp'); return lr; }
            if (X.lastOrg === 'spleen') return spleenR(P, X, X.splRif ? 'rif' : 'lhc');
            if (X.lastOrg.indexOf('kid') === 0) return kidR(P, X, X.lastOrg === 'kidL' ? 'lloin' : 'rloin');
          }
          return { it: ['breath'], body: 'breath', see: P.breath === 'still' ? 'They breathe shallowly; the right lower abdomen hardly moves with the breath (they are protecting it).' : P.breath === 'fast' ? 'Fast, shallow breaths; the tense abdomen hardly moves.' : 'The abdomen rises evenly with the breath (abdominal breathing); no restriction.' };
        }),
      A('a-skin', 'Inspection', 'Look at the skin: scars, striae, veins', 'look', ABDR, /(look|check|inspect|examine|comment)\w* (at |on |for )?(the )?(skin|scars?|striae|stretch marks|pigment\w*|pubic hair|hair (pattern|distribution)|veins?|sinus\w*|fistula\w*|wounds?|bruis\w*|rash\w*)|\b(scars?|striae|stretch marks|dilated veins?|caput medusae|pigmentation|sinus(es)?|fistulae?|pubic hair)\b/, ['skin'],
        function (P) { return { see: skinTxt(P), body: 'skin' }; }, { once1: 1 }),
      A('a-vein', 'Inspection', 'Direction of filling of a dilated vein', 'hands', ['epi', 'umb', 'hyp'], /(direction of (the )?(flow|filling)|empty (the|a|this) vein|which (way|direction) .{0,20}(fill|flow)|(two|2) fingers .{0,25}vein|vein .{0,25}(fill|flow)|milk (the )?vein)/, ['skin'],
        function (P) {
          if (!P.veins) return { see: 'There are no dilated veins to test.' };
          return { see: 'Emptied above the umbilicus, the vein refills from below: blood flows away from the umbilicus (upward above it, downward below it). Portal hypertension.', inset: { k: 'vein', dir: 'away' } };
        }),
      A('a-umb', 'Inspection', 'Look at the umbilicus', 'look', ['umb'], /(look|check|inspect|examine|comment)\w* (at |on )?(the )?(umbilicus|belly button|navel)|(umbilicus|navel) (is|looks)|(shape|position) of the (umbilicus|navel)|(everted|inverted) (umbilicus|navel)/, ['umb'],
        function (P) { return { see: umbTxt(P), body: 'umb' }; }, { once1: 1 }),
      A('a-puls', 'Inspection', 'Look for visible pulsation and peristalsis', 'look', ['epi', 'umb'], /visible (pulsation|peristalsis)|(look|watch)\w* for (any )?(movement|waves|pulsation|peristalsis)|waves? of (movement|peristalsis)|\bperistals\w*|\bpulsations?\b/, ['puls'],
        function (P) {
          return { see: P.peri ? 'Waves of peristalsis roll slowly across the middle of the abdomen, from the left upper side toward the right lower side: obstructed small bowel.' : 'No visible pulsation or peristalsis.', body: 'peri' };
        }, { once1: 1 }),
      A('a-recti', 'Inspection', 'Lift your head and shoulders, no hands', 'say', [], /(lift|raise) (up )?(your )?(head|shoulders)|head (up )?off the (pillow|bed|couch)|sit up (without|with no) (using )?(your )?hands|divarication|diastasis|\brecti\b|rectus (gap|separation)/, ['recti'],
        function (P) {
          return { say: 'Mmph.', body: 'lift', see: P.asc === 2 ? 'Too distended and breathless to lift far; no midline bulge seen.' : P.recti ? 'As the head lifts, a soft ridge bulges up in the midline between the two recti above the umbilicus: divarication of recti.' : 'The recti tighten side by side; no midline bulge: no divarication.' };
        }),
      A('a-hernia', 'Inspection', 'Stand up and cough: hernia orifices', 'say', ['rgroin', 'lgroin'], /(stand (up|for me)|get up|please stand|standing|cough\w*|hernia\w*|(hernial )?orifices?|impulse on cough)/, ['hernia'],
        function (P, s, X) {
          var r = { body: 'cough', inset: { k: 'hernia', lump: P.lump || '' } };
          r.see = P.lump ? 'A tense, tender, irreducible lump in the right groin, above and medial to the pubic tubercle, with NO cough impulse: an obstructed inguinal hernia. Other orifices: no impulse.' : 'Standing and coughing: no impulse at the umbilical, epigastric, inguinal or femoral orifices.';
          if (P.lump) r.say = 'That lump has been sore since yesterday, doctor.';
          if (tx(X) && !/stand|standing|get up/.test(tx(X))) r.warn = 'Look at the orifices with the patient standing: hernias show best then.';
          return r;
        }, { tools2: ['look'], once1: 1 }),
      A('a-face', 'Palpation', 'Watch the face', 'look', ['head'], /(look\w*|watch\w*|observ\w*|keep (an )?eye|eyes) (at |on )?(your |the |his |her )?(face|expression)|facial expression|watching (you|your face)|(look|watch)\w* (at )?(you|him|her) (while|as|when)/, ['face'],
        function (P, s, X) { X.faceN = X.n; return { see: X.hurt ? 'Their face tightens with pain when you press the ' + (RN[P.pain] || 'tender area') + '.' : 'Their face is relaxed: no pain so far.', body: X.hurt ? 'grimace' : '' }; }),
      A('a-light', 'Palpation', 'Light palpation, region by region', 'hands', ABDR, /(light(ly)?|superficial(ly)?|gentle|gently) palpat\w*|palpat\w* (lightly|gently|superficially)|(feel|press) (the |your )?(abdomen|tummy|belly) (lightly|gently)|light palpation|superficial palpation|\btender(ness)?\b|guarding|rigidity|\bpress(ing)? (gently |lightly |down )?(on|over|in|into) (the |your )/, [],
        function (P, s, X, reg) { return palpR(P, X, reg, false); }, { allReg: '*' }),
      A('a-deep', 'Palpation', 'Deep palpation, region by region', 'hands', ABDR, /deep(ly)? palpat\w*|palpat\w* (deep\w*|firmly)|deep palpation|press (deeper|deeply|firmly|harder)|feel (deeply |deep )?for (any )?(mass\w*|lumps?|organs?)|any mass(es)?|organomegaly|hepatosplenomegaly|(check|look|feel) for (any )?(organs?|lumps)/, [],
        function (P, s, X, reg) { return palpR(P, X, reg, true); }, { allReg: '*' }),
      A('a-palp', 'Palpation', 'Palpate', 'hands', ABDR, /\bpalpat\w*( (the|your) (abdomen|tummy|belly|quadrants?|regions?))?|\bfeel (the |your )?(abdomen|tummy|belly)|\b(examine|feel|check|press)\w* (on |over )?(the |your )?(right|left) (side|half)\b(?! of (the |your )?(bed|couch|patient))/, [],
        function (P, s, X, reg) { return palpR(P, X, reg, !!X.didLight); }, { allReg: '*', notap: 1 }),
      A('a-knees', 'Palpation', 'Bend your knees up', 'say', [], /(bend|flex|bring (up )?|draw (up )?|raise) (up )?(your |the |both )?knees|knees (up|bent|flexed)|distract\w*/, ['knees'],
        function () { return { say: ok(), body: 'knees', see: 'Knees bent up: the abdominal wall relaxes.' }; }),
      A('a-twohand', 'Palpation', 'Two hands, one pressing over the other', 'hands', ABDR, /(two hands|both hands|one hand (on top of|over) the other|hand over hand|bimanual(ly)? (deep )?palpat\w*(?! .{0,12}(kidney|loin)))/, ['twohand', 'deep'],
        function (P) { return { regs: ABDR, see: (P.obese ? 'Pressing with your top hand you reach deeper through the fat. ' : 'Two hands, one over the other. ') + palpAll(P, true) }; }),
      A('a-liver', 'Liver', 'Palpate the liver', 'hands', ['rif', 'rhc', 'rflank', 'umb'], /(palpat\w*|feel|examine|check)\w* (for )?(the )?(liver|hepatic edge)|liver pulsat\w*|pulsat\w* (of the )?liver|\bliver\b(?! (span|border|dull\w*|percuss\w*))|parallel to (the )?(right )?costal margin|lateral to (the )?rectus|hepatomegaly|liver edge/, [],
        function (P, s, X, reg) { return liverR(P, X, reg); }),
      A('a-spleen', 'Spleen', 'Palpate the spleen', 'hands', ['rif', 'umb', 'lhc', 'lflank'], /(palpat\w*|feel|examine|check)\w* (for )?(the )?(spleen|splenic (edge|tip))|\bspleen\b(?! (dull\w*|percuss\w*))|splenomegaly|(left )?hand (behind|under|around|supporting) (the |his |her )?(left )?(lower )?ribs|lift (the )?(left )?ribs forward/, [],
        function (P, s, X, reg) { return spleenR(P, X, reg); }),
      A('a-roll', 'Spleen', 'Roll onto your side', 'say', [], /(roll|turn) (over |slightly |a bit |a little )?(onto |on to |on |to |towards? )?(your |the |his |her )?(left|right)( side)?|(left|right) lateral( position)?|lie on (your|the) (left|right) side/, [],
        function (P, s, X) { return rollR(P, X); }),
      A('a-kidney', 'Kidney', 'Bimanual palpation of the kidney', 'hands', ['rloin', 'lloin'], /(palpat\w*|feel|ballot\w*|bimanual\w*( palpat\w*)?|examine|check)\w* (for |of )?(the |both |each |your )?(right |left )?(kidneys?|renal|loins?)|\bkidneys?\b|\bloins?\b|ballot\w*|renal angle/, ['kid'],
        function (P, s, X, reg) { return kidR(P, X, reg); }, { allReg: ['rloin', 'lloin'] }),
      A('a-rebound', 'Rebound', 'Rebound tenderness', 'hands', ['rif', 'lif', 'umb', 'hyp', 'rhc', 'lhc', 'epi', 'rflank', 'lflank'], /rebound( tenderness)?|blumberg|press (deep\w*|firm\w*|slowly)( and| then)+ (let go|release|lift)|(release|let go|lift (your|my) hand) (quickly|suddenly|fast)/, ['rebound'],
        function (P, s, X, reg) {
          var pos = P.rebound && reg === (P.guard || 'rif'), r = { inset: { k: 'rebound', pos: !!pos } };
          r.see = pos ? 'They wince sharply as you let go: the pain on release is worse than on pressing. Rebound tenderness POSITIVE (peritoneal irritation).' : 'No pain on release: rebound tenderness negative.';
          if (pos) { r.say = 'Aah! When you let go!'; r.body = 'grimace'; X.hurt = 1; if (!X.faceN || X.n - X.faceN > 3) r.warn = 'Watch the face as you let go.'; }
          if (reg !== 'rif') r.warn = 'The handout tests rebound in the right iliac fossa.';
          return r;
        }),
      A('a-thrill', 'Ascites', 'Fluid thrill', 'hands', ['rflank', 'lflank'], /fluid (thrill|wave)|\bthrill\b|(flick|tap)\w* .{0,25}(flank|side)|(patient|assistant|helper)s? hand .{0,20}(midline|middle)|ulnar (border|edge)/, ['thrill'],
        function (P, s, X) {
          var pos = P.asc === 2, mid = !tx(X) || /midline|middle|ulnar|edge of (your|their|his|her) hand|patient\w* hand|assistant|helper/.test(tx(X)), r = { inset: { k: 'thrill', pos: pos } };
          if (!mid) r.warn = 'Ask the patient to press the edge of their hand along the midline first: it stops a false wave through the fat.';
          r.see = pos ? 'The flick sends a wave across that taps your other hand: fluid thrill POSITIVE (a large, tense ascites).' : P.asc ? 'No clear wave reaches your hand: fluid thrill negative (it is positive only with a large, tense ascites).' : 'No wave: fluid thrill negative.';
          return r;
        }),
      A('a-dip', 'Ascites', 'Dipping for the organs', 'hands', ['rhc', 'lhc', 'epi'], /dip\w*( (method|technique))?( (for|to feel|to find|over) (the )?(liver|spleen|organs?|edge))?|ballot\w* (the )?(liver|spleen|organs?)|quick (short )?(pushes|jabs|dips)/, ['dip'],
        function (P) {
          if (P.asc !== 2) return { see: 'There is no tense ascites, so ordinary palpation is enough here.' };
          var L = P.liver || {};
          return { see: L.cm ? 'Quick dips push the fluid aside and your fingers bump a firm, smooth liver edge ' + L.cm + ' cm below the right costal margin. No spleen felt.' : 'Quick dips push the fluid aside: no liver or spleen felt.', inset: { k: 'organ', o: 'liver', cm: L.cm || 0, dip: 1 }, body: L.cm ? 'liver' : '' };
        }),
      A('a-perc', 'Percussion', 'Percuss all the regions', 'perc', ABDR, /percuss\w*( (the|all|each|whole|every|four|nine) ?(of the )?(abdomen|tummy|quadrants?|regions?|over))?|percussion( note)?|tap (on )?my finger/, ['perc-tech', 'perc-all'],
        function (P, s, X, reg) {
          if (reg !== '*') { var n = note(P, reg); return { see: cap(RN[reg]) + ': ' + NOTE[n] + '.', inset: { k: 'perc', note: n } }; }
          var t = P.perc === 'tymp' ? 'Tympanic (hyper-resonant) all over: gas-filled bowel.' : P.asc === 2 ? 'Dull nearly everywhere; only a small resonant patch around the umbilicus.' : P.asc ? 'Resonant around the umbilicus, dull in both flanks: free fluid? Test for shifting dullness.'
            : P.spleen && P.spleen.cm >= 10 ? 'Resonant, except a dull area from the left costal margin down past the umbilicus, over the mass.' : P.liver && P.liver.cm ? 'Resonant, except dull for ' + P.liver.cm + ' cm below the right costal margin (the liver).'
            : P.kid ? 'Resonant all over, even over the flank masses (bowel lies in front of the kidneys).' : 'Resonant all over.';
          return { see: t, regs: ABDR, seq: order(P), inset: { k: 'perc', note: P.perc === 'tymp' ? 'tymp' : P.asc === 2 ? 'dull' : 'res' } };
        }, { allReg: '*' }),
      A('a-livup', 'Percussion', 'Liver upper border (from the 2nd space down)', 'perc', ['rhc'], /upper (border|limit|edge)( of (the )?liver)?|liver.{0,12}upper (border|limit)|(2nd|second|two) (right )?(intercostal )?space|from (the )?(chest|lung|above) down\w*/, ['liv-up', 'perc-tech'],
        function (P, s, X) { X.livUp = 1; return { see: 'Resonant (lung) down the right midclavicular line, then dull from the ' + (P.upper || '5th') + ' space: the upper border.', body: 'up', inset: { k: 'perc', note: 'dull' } }; }),
      A('a-livlow', 'Percussion', 'Liver lower border (from the RIF up)', 'perc', ['rif', 'rhc'], /lower (border|limit|edge)( of (the )?liver)?|liver.{0,12}lower (border|limit)|percuss\w* (up\w* )?from (the )?(right )?(iliac fossa|rif|below)/, ['liv-low', 'perc-tech'],
        function (P, s, X) {
          X.livLow = 1;
          var L = P.liver || {};
          return { body: 'low', inset: { k: 'perc', note: 'dull' }, see: P.asc === 2 ? 'Dull over the fluid low down: the lower border is hard to find; dipping helps.' : L.cm ? 'Resonant bowel, then dull ' + L.cm + ' cm below the right costal margin: the lower border.' : span(P) < 10 ? 'Resonant until just above the costal margin: the lower border is high (a small liver).' : 'Resonant up from the iliac fossa, dull at the right costal margin: the lower border.' };
        }),
      A('a-livperc', 'Percussion', 'Percuss the liver borders', 'perc', [], /percuss\w* (for |the |over the |out )?(liver|hepatic)( borders?| dullness)?(?! span)|liver (borders|dullness)/, ['liv-up', 'liv-low', 'perc-tech'],
        function (P, s, X) {
          X.livUp = 1; X.livLow = 1;
          var L = P.liver || {};
          return { body: 'up low', inset: { k: 'perc', note: 'dull' }, see: 'Down the right midclavicular line: dull from the ' + (P.upper || '5th') + ' space (upper border). Up from the iliac fossa: dull ' + (L.cm ? L.cm + ' cm below' : span(P) < 10 ? 'just above' : 'at') + ' the costal margin (lower border).' };
        }, { notap: 1 }),
      A('a-span', 'Percussion', 'Measure the liver span', 'tape', ['rhc'], /(liver )?span|measure (the )?(liver|span|distance)|how (big|long) is the liver|in (cm|centimet\w*)/, ['span'],
        function (P, s, X) {
          var n = span(P), r = { body: 'span', see: 'Liver span ' + n + ' cm in the right midclavicular line: ' + (n > 15 ? 'increased.' : n < 10 ? 'reduced (a shrunken liver).' : 'normal.') };
          if (!X.livUp || !X.livLow) r.warn = 'Find both borders by percussion first: the upper from the 2nd space down, the lower from the iliac fossa up.';
          return r;
        }),
      A('a-splperc', 'Percussion', 'Percuss for the spleen (9th space)', 'perc', ['lhc'], /percuss\w* .{0,20}(spleen|splenic|traube\w*|9th|ninth|midaxillary)|splenic dullness|traube\w*/, ['spl-perc', 'perc-tech'],
        function (P) {
          var S = P.spleen || {};
          return { inset: { k: 'perc', note: S.cm ? 'dull' : 'res' }, see: S.cm >= 10 ? 'Dull from the 9th space at the costal margin and all the way down over the mass: splenic dullness.' : S.cm ? 'Dull from the 9th space, running on below the costal margin: an enlarged spleen.' : 'From the 9th space at the costal margin out toward the midaxillary line: resonant; splenic dullness only starts at the midaxillary line, as normal.' };
        }),
      A('a-flank', 'Percussion', 'Percuss from the centre out to the flank', 'perc', ['rflank', 'lflank'], /percuss\w* .{0,30}(flanks?|sides?)|(from )?(the )?(centre|center|middle|umbilicus) (out\w* )?(to|towards?) (the|each|both) (right |left )?(flanks?|sides?)|until (it is |its )?dull/, [],
        function (P, s, X, reg) { return flankR(P, X, reg); }),
      A('a-shift', 'Percussion', 'Shifting dullness (the whole test)', 'perc', [], /shifting dullness|shift\w* dull\w*|\bshifting\b/, [],
        function (P, s, X) {
          var t = tx(X), one = /\b(right|left)\b/.test(t) && !/both|each/.test(t), sides = one ? [sideOf(t) || 'R'] : ['R', 'L'];
          var r = { it: ['shift', 'perc-tech'], regs: sides.map(function (z) { return z === 'R' ? 'rflank' : 'lflank'; }), inset: shiftInset(P) };
          r.see = P.asc === 2 ? tenseShift
            : P.asc ? 'The ' + (one ? sw(sides[0]) + ' flank is' : 'flanks are') + ' dull; finger kept there, they roll away, you wait half a minute: now resonant. Shifting dullness POSITIVE' + (one ? '' : ' on both sides') + ': free fluid.'
            : 'Resonant out to the flank' + (one ? '' : 's') + '; after rolling and waiting, still resonant: shifting dullness negative.';
          if (one) r.warn = 'Repeat it on the other side.';
          X.sd = null;
          return r;
        }),
      A('a-wait', 'Percussion', 'Wait half a minute', 'say', [], /wait\w* (for )?(about |around |at least )?(half a minute|30 seconds|thirty seconds|(a|one) (moment|minute)|a few seconds|a bit|a while)|count (to )?(30|thirty)/, [],
        function (P, s, X) { if (X.sd) X.sd.wait = 1; return { see: X.sd ? 'You wait half a minute for the fluid to settle, finger still in place.' : 'You wait.' }; }),
      A('a-bs', 'Auscultation', 'Listen for bowel sounds', 'steth', ['umb', 'rif', 'lif', 'rflank', 'lflank', 'epi', 'rhc', 'lhc', 'hyp'], /bowel sounds?|(listen|auscultat)\w* (to |for |over |on )?(the )?(bowel|abdomen|tummy|gut|belly|umbilicus)|auscultat\w*|stethoscope (on|over)/, ['bs'],
        function (P, s, X) {
          var b = P.bs || 'normal', r = { inset: { k: 'steth', bs: b } };
          r.see = b === 'tinkle' ? 'Loud, frequent, high-pitched tinkling sounds: obstructed bowel.' : b === 'low' ? 'Quiet: only an occasional soft gurgle over a few minutes: reduced bowel sounds.' : 'Gurgles every few seconds: normal bowel sounds.';
          if (b === 'low' && tx(X) && !/3|three|minute/.test(tx(X))) r.warn = 'Listen for up to 3 minutes before you say no sounds are heard.';
          return r;
        }),
      A('a-bruit', 'Auscultation', 'Listen for bruits, hum and rub', 'steth', ['umb', 'epi', 'rhc', 'lhc', 'rgroin', 'lgroin'], /(bruits?|(renal|femoral|aort\w*|iliac) (arter\w*|bruits?|vessels?)|venous hum|\bhum\b|friction (rub|sound)|\brubs?\b|vascular sounds?)/, ['bruit'],
        function (P, s, X, reg) { return bruitR(P, reg); }, { allReg: '*' }),
      A('a-related', 'End', 'Mention groins, genitalia and per-rectal exam', 'say', [], /(per ?rectal|rectal (exam\w*)?|\bpr\b|digital rectal|external genital\w*|genital\w*|scrotum|testes|examine the groins?)/, ['related'],
        function () { return { see: 'Examiner: good. The groins, external genitalia and a PR complete the abdominal examination: you mention them here; you don\'t do them on a classmate.' }; })
    ]);
    var scn = [
      { id: 'normal', n: 'Classmate volunteer (normal)', P: {}, dx: { name: 'A normal abdomen' },
        teach: 'Flat and symmetrical, moves with breathing; soft and not tender; no organs or masses felt; resonant; normal liver span; no shifting dullness or thrill; normal bowel sounds; no bruits.' },
      { id: 'appx', n: 'Right lower abdominal pain', P: { pain: 'rif', painSay: 'Here, doctor, low down on the right. It started around my belly button last night.', tender: { rif: 2, hyp: 1 }, guard: 'rif', rebound: 1, bs: 'low', breath: 'still', ouch: 'Aah! That\'s the spot.' },
        dx: { name: 'Acute appendicitis (localised peritonism in the right iliac fossa)' },
        teach: 'They lie still, the right iliac fossa hardly moves with breathing, it is tender with guarding at McBurney\'s point (two thirds of the way from the umbilicus to the right anterior superior iliac spine), and rebound tenderness is positive: local peritoneal irritation. Bowel sounds can be reduced.' },
      { id: 'hepato', n: 'Breathless, an ache under the right ribs', P: { pain: 'rhc', painSay: 'A dull ache under my right ribs, doctor.', tender: { rhc: 1 }, liver: { cm: 4, tender: 1, cons: 'soft-firm', surf: 'smooth', edge: 'rounded', puls: 1 }, span: 17, recti: 1, scar: 'pfan', obese: 1, ouch: 'Mm, tender there.' },
        dx: { name: 'Congestive hepatomegaly (right heart failure)' },
        teach: 'A smooth, soft-firm, tender liver with a rounded edge 4 cm below the costal margin; the span is increased and it pulsates (tricuspid regurgitation). Incidental: a Pfannenstiel scar and divarication of recti after pregnancies.' },
      { id: 'cirrh', n: 'Swollen belly, liver disease', P: { dist: 1, flanks: 1, asc: 1, veins: 'away', hairF: 1, umb: 'flat', spleen: { cm: 5, cons: 'firm' }, span: 8, upper: '6th', hum: 1 },
        dx: { name: 'Liver cirrhosis with portal hypertension: ascites and splenomegaly' },
        teach: 'Full flanks and shifting dullness (moderate ascites), caput medusae (veins flowing away from the umbilicus), a firm spleen 5 cm down, a shrunken liver (reduced span), a venous hum, and a female pubic hair pattern from the hormone changes of liver disease.' },
      { id: 'spleen', n: 'A heavy feeling on the left', P: { spleen: { cm: 14, cons: 'firm', notch: 1 }, asym: 'Flat, but fuller on the left: a mass in the left upper quadrant that moves with breathing.' },
        dx: { name: 'Massive splenomegaly' },
        teach: 'A firm, notched mass from the left costal margin past the umbilicus: you can\'t get above it, it moves diagonally with breathing, and it is dull to percussion. Causes of a massive spleen: CML, myelofibrosis, chronic malaria, kala-azar (and schistosomal portal hypertension).' },
      { id: 'kidney', n: 'Aching loins, high blood pressure', P: { kid: { R: 1, L: 1 } },
        dx: { name: 'Bilateral enlarged kidneys (adult polycystic kidney disease)' },
        teach: 'Lumpy masses in both flanks, felt bimanually and ballotable; you can get above them; resonant bowel lies in front of them. Spleen and kidney can look alike: the kidney is ballotable, you get above it, and it has no notch.' },
      { id: 'obstr', n: 'Colicky pain, vomiting, no wind', P: { dist: 1, peri: 1, perc: 'tymp', bs: 'tinkle', tender: { all: 1 }, pain: 'umb', painSay: 'Cramps all around the middle, doctor, coming and going.', lump: 'R', ouch: 'Mm, it\'s sore all over.' },
        dx: { name: 'Small-bowel obstruction from an obstructed right inguinal hernia' },
        teach: 'Distension, visible peristalsis, a tympanic note and high-pitched tinkling bowel sounds, with a tense, tender, irreducible right groin lump without a cough impulse. Always check the hernia orifices in a patient with obstruction.' },
      { id: 'tense', n: 'A hugely swollen belly', P: { dist: 2, asc: 2, umb: 'ev', striae: 1, liver: { cm: 4, tender: 0, cons: 'firm', surf: 'smooth', edge: 'rounded' }, span: 16, breath: 'fast' },
        dx: { name: 'Tense ascites (the liver felt only by dipping)' },
        teach: 'Grossly distended and tense, an everted umbilicus, striae, dull flanks and a positive fluid thrill. Ordinary palpation finds nothing; dipping finds a firm liver 4 cm down. Look for the cause: cirrhosis, heart failure, cancer, Budd–Chiari.' }
    ];
    var viva = [
      ['How do you tell an enlarged spleen from an enlarged left kidney?', 'Spleen: a notch, you can\'t get above it, it moves down and across toward the right iliac fossa, dull to percussion, not ballotable. Kidney: ballotable, you can get above it, it moves straight down, resonant bowel in front.', [['notch', 'above it', 'get above'], ['ballot', 'resonan', 'colon', 'bowel in front']]],
      ['Why start palpating the liver and spleen in the right iliac fossa?', 'So you don\'t miss a very big organ: if you start on top of it you never meet its edge.', [['miss', 'big', 'huge', 'massive', 'on top']]],
      ['What is shifting dullness and what does it show?', 'A dull flank becomes resonant when the patient rolls away from it: free fluid in the peritoneum (ascites), usually over about 1.5 litres.', [['ascites', 'fluid'], ['roll', 'resonan', 'turn', 'shift']]],
      ['Which way does blood flow in dilated abdominal veins in portal hypertension, and in IVC obstruction?', 'Portal hypertension: away from the umbilicus (caput medusae). IVC obstruction: upward, from below the umbilicus.', [['away', 'radiat', 'from the umbilicus'], ['upward', 'up', 'from below', 'ivc', 'inferior vena']]],
      ['What is rebound tenderness and what does it mean?', 'Pain on quickly releasing deep pressure: peritoneal irritation (peritonitis, e.g. appendicitis).', [['release', 'let go', 'lift'], ['periton']]],
      ['How do you measure the liver span, and what is normal?', 'Percuss the upper border from the 2nd right space down and the lower border from the right iliac fossa up, in the midclavicular line, and measure between them. Roughly 12 cm (larger in men and tall people).', [['upper', 'lower', 'border', 'percuss'], ['10', '12', '13', '14', '15']]],
      ['Fluid thrill: why does the patient press the edge of their hand on the midline?', 'To stop a false wave carried through the fat of the abdominal wall.', [['fat', 'wall', 'false']]],
      ['Give causes of massive splenomegaly.', 'Chronic myeloid leukaemia, myelofibrosis, chronic malaria, visceral leishmaniasis (kala-azar); schistosomal portal hypertension can also give a big spleen.', [['cml', 'chronic myeloid', 'leuk', 'myelofibrosis', 'malaria', 'leishman', 'kala', 'schisto']]],
      ['What do high-pitched tinkling bowel sounds mean?', 'Mechanical intestinal obstruction.', [['obstruct']]]
    ];
    return { id: 'abd', n: 'Abdominal examination', icon: 'hands', scene: 'abd', task: 'Examine the abdomen and report what you find.', sex: 'm', min: 10,
      ph: 'Say or do… e.g. palpate the liver from the right iliac fossa · percuss the flanks', sumPh: 'e.g. Tense ascites: everted umbilicus, dull flanks, a positive fluid thrill; a firm liver felt by dipping.',
      secs: ['Start', 'Inspection', 'Palpation', 'Liver', 'Spleen', 'Kidney', 'Rebound', 'Ascites', 'Percussion', 'Auscultation', 'End'],
      conduct: conduct, items: items, acts: acts, scn: scn, viva: viva, tools: ['say', 'look', 'hands', 'perc', 'steth', 'tape'],
      tips: { say: 'Talk to the patient', look: 'Inspect: from the side, the skin, the umbilicus, movements', hands: 'Palpate: light, deep, the organs, ascites', perc: 'Finger on finger: resonant, dull or tympanic', steth: 'Bowel sounds, bruits, hum, rub', tape: 'The liver span in cm' },
      excl: { 'a-perc': /\b(lower|upper) (border|limit|edge)|liver|spleen|splenic|traube|flanks?|shifting|span|9th|ninth|2nd|second (intercostal )?space|from the centre|from the center/,
        'a-palp': /liver|spleen|kidney|loin|light|deep|superficial|two hands|both hands|rebound|thrill|dip/, 'a-skin': /direction|empty|refill|fill\w* from/, 'a-bs': /bruit|hum\b|rub\b/,
        'a-liver': /listen|auscultat|stethoscope|bruit|\brub\b|\bhum\b|percuss/, 'a-spleen': /listen|auscultat|stethoscope|bruit|\brub\b|\bhum\b|percuss/, 'a-kidney': /listen|auscultat|stethoscope|bruit|percuss/ },
      demo: { 'liv-insp': { k: 'organ', o: 'liver', cm: 0 }, 'spl-rif': { k: 'organ', o: 'spleen', cm: 0 }, 'kid': { k: 'kidney', big: false, s: 'R' }, 'perc-tech': { k: 'perc', note: 'res' }, 'perc-all': { k: 'perc', note: 'res' },
        'shift': { k: 'shift', pos: false }, 'thrill': { k: 'thrill', pos: false }, 'bs': { k: 'steth', bs: 'normal' }, 'rebound': { k: 'rebound', pos: false }, 'hernia': { k: 'hernia', lump: '' }, 'look-side': { k: 'profile', d: 0 }, 'skin': { k: 'vein', dir: 'away' }, 'dip': { k: 'organ', o: 'liver', cm: 4, dip: 1 } },
      abn: { 'liv-insp': [{ n: 'Liver 4 cm', cm: 4 }, { n: 'Liver 8 cm', cm: 8 }], 'spl-rif': [{ n: 'Spleen 5 cm', cm: 5 }, { n: 'Massive spleen', cm: 14, notch: true }], 'kid': [{ n: 'Ballotable kidney', big: true }],
        'perc-tech': [{ n: 'Dull', note: 'dull' }, { n: 'Tympanic', note: 'tymp' }], 'perc-all': [{ n: 'Dull', note: 'dull' }, { n: 'Tympanic', note: 'tymp' }], 'shift': [{ n: 'Ascites', pos: true }], 'thrill': [{ n: 'Tense ascites', pos: true }],
        'bs': [{ n: 'Obstruction', bs: 'tinkle' }, { n: 'Reduced', bs: 'low' }], 'rebound': [{ n: 'Positive', pos: true }], 'hernia': [{ n: 'Obstructed hernia', lump: 'R' }], 'look-side': [{ n: 'Distended', d: 1 }, { n: 'Tense', d: 2 }, { n: 'Scaphoid', d: -1 }] },
      extra: { 'breath': ['a-breath'], 'look-side': ['a-side'], 'contour': ['a-side'], 'light': ['a-light'], 'away': ['a-light'], 'deep': ['a-deep'], 'liv-rif': ['a-liver', 'rif'], 'liv-hand': ['a-liver', 'rif'], 'liv-insp': ['a-liver', 'rif'],
        'spl-rif': ['a-spleen', 'rif'], 'spl-hand': 'with your left hand behind the left lower ribs feel for the spleen', 'spl-roll': 'feel for the spleen, roll slightly onto your right side', 'kid': ['a-kidney'],
        'shift': 'test for shifting dullness on both sides', 'perc-tech': ['a-perc'], 'perc-all': ['a-perc'], 'bruit': ['a-bruit'], 'twohand': ['a-twohand'] } };
  }

  var REPABD = [
    { id: 'contour', t: 'Contour', o: ['Flat', 'Distended (protuberant)', 'Scaphoid'], w: 1 },
    { id: 'insp', t: 'Inspection findings (none if normal)', multi: ['Scar', 'Striae', 'Dilated veins (caput medusae)', 'Full flanks', 'Everted umbilicus', 'Visible peristalsis', 'Divarication of recti', 'Groin lump'], w: 3 },
    { id: 'tender', t: 'Tenderness', o: ['None', 'Right iliac fossa', 'Right hypochondrium', 'Generalised (mild)'], w: 2 },
    { id: 'guard', t: 'Guarding and rebound', o: ['None', 'Guarding and rebound tenderness'], w: 1 },
    { id: 'liver', t: 'Liver', o: ['Not palpable', 'Palpable: soft-firm, smooth, tender', 'Palpable: firm, smooth, not tender', 'Palpable: hard, irregular'], w: 2 },
    { id: 'lsize', t: 'Liver below the costal margin', o: ['Not palpable', '2 cm', '4 cm', '6 cm or more'], w: 1 },
    { id: 'span', t: 'Liver span (midclavicular line)', o: ['Normal', 'Increased', 'Reduced'], w: 1 },
    { id: 'spleen', t: 'Spleen', o: ['Not palpable', 'Mild (up to 4 cm)', 'Moderate (4–8 cm)', 'Massive (past the umbilicus)'], w: 2 },
    { id: 'kid', t: 'Kidneys', o: ['Not palpable', 'Right ballotable', 'Left ballotable', 'Both ballotable'], w: 1.5 },
    { id: 'perc', t: 'Percussion note', o: ['Resonant', 'Dull in the flanks', 'Tympanic (hyper-resonant) all over', 'Dull over a mass'], w: 1 },
    { id: 'asc', t: 'Ascites', o: ['None', 'Shifting dullness', 'Fluid thrill (tense ascites)'], w: 2 },
    { id: 'bs', t: 'Bowel sounds', o: ['Normal', 'Increased, high-pitched (tinkling)', 'Reduced'], w: 1 },
    { id: 'bruit', t: 'Bruits and hums', o: ['None', 'Venous hum (epigastrium)', 'Renal bruit'], w: .5 },
    { id: 'concl', t: 'Conclusion', o: ['Normal abdomen', 'Acute appendicitis (RIF peritonism)', 'Hepatomegaly', 'Splenomegaly', 'Ascites (portal hypertension)', 'Enlarged kidneys (polycystic)', 'Intestinal obstruction'], w: 3 }
  ];
  var TRUTHABD = {
    'abd:appx': { tender: 'Right iliac fossa', guard: 'Guarding and rebound tenderness', bs: ['Reduced', 'Normal'], concl: 'Acute appendicitis (RIF peritonism)' },
    'abd:hepato': { insp: [['Scar', 'Divarication of recti'], ['Scar'], ['Divarication of recti']], tender: ['Right hypochondrium', 'None'], liver: 'Palpable: soft-firm, smooth, tender', lsize: '4 cm', span: 'Increased', perc: ['Resonant', 'Dull over a mass'], concl: 'Hepatomegaly' },
    'abd:cirrh': { contour: 'Distended (protuberant)', insp: [['Dilated veins (caput medusae)', 'Full flanks'], ['Dilated veins (caput medusae)']], span: 'Reduced', spleen: ['Moderate (4–8 cm)', 'Mild (up to 4 cm)'], perc: 'Dull in the flanks', asc: 'Shifting dullness', bruit: ['Venous hum (epigastrium)', 'None'], concl: 'Ascites (portal hypertension)' },
    'abd:spleen': { contour: ['Flat', 'Distended (protuberant)'], spleen: 'Massive (past the umbilicus)', perc: 'Dull over a mass', concl: 'Splenomegaly' },
    'abd:kidney': { contour: ['Flat', 'Distended (protuberant)'], kid: 'Both ballotable', concl: 'Enlarged kidneys (polycystic)' },
    'abd:obstr': { contour: 'Distended (protuberant)', insp: ['Visible peristalsis', 'Groin lump'], tender: ['Generalised (mild)', 'None'], perc: 'Tympanic (hyper-resonant) all over', bs: 'Increased, high-pitched (tinkling)', concl: 'Intestinal obstruction' },
    'abd:tense': { contour: 'Distended (protuberant)', insp: [['Striae', 'Everted umbilicus', 'Full flanks'], ['Striae', 'Everted umbilicus']], liver: 'Palpable: firm, smooth, not tender', lsize: '4 cm', span: ['Increased', 'Normal'], perc: 'Dull in the flanks', asc: 'Fluid thrill (tense ascites)', concl: ['Ascites (portal hypertension)', 'Hepatomegaly'] }
  };
  var CASESABD = [
    { id: 'yasser', n: 'Yasser', age: 22, sex: 'm', c: 'Pain that started around his navel last night has moved to his right lower abdomen. He has vomited twice and feels hot.', task: 'Examine his abdomen and report what you find.', parts: [['abd', 'appx']] },
    { id: 'nadia', n: 'Nadia', age: 63, sex: 'f', c: 'Breathless, with swollen legs and a dull ache under her right ribs. She has had five children.', task: 'Examine her abdomen and report what you find, including the liver.', parts: [['abd', 'hepato']] },
    { id: 'sayed', n: 'Sayed', age: 58, sex: 'm', c: 'Hepatitis C for years. His belly has been swelling for weeks, and he once vomited blood.', task: 'Examine his abdomen and report what you find, including any ascites.', parts: [['abd', 'cirrh']] },
    { id: 'magdy', n: 'Magdy', age: 47, sex: 'm', c: 'Tired and losing weight, with a heavy, dragging feeling in his left side.', task: 'Examine his abdomen and report what you find.', parts: [['abd', 'spleen']] },
    { id: 'heba', n: 'Heba', age: 41, sex: 'f', c: 'High blood pressure and aching loins. Her father needed dialysis.', task: 'Examine her abdomen and report what you find, including the kidneys.', parts: [['abd', 'kidney']] },
    { id: 'hany', n: 'Hany', age: 66, sex: 'm', c: 'Two days of colicky central belly pain and vomiting, and no wind. He has had a lump in his right groin for years.', task: 'Examine his abdomen and report what you find, hernia orifices included.', parts: [['abd', 'obstr']] },
    { id: 'soad', n: 'Soad', age: 55, sex: 'f', c: 'Her belly has swollen hugely over two months, and she is breathless lying flat.', task: 'Examine her abdomen and report what you find.', parts: [['abd', 'tense']] }
  ];

  SK.stations.push(ABD());
  SK.rep.abd = REPABD;
  var tk; for (tk in TRUTHABD) SK.truth[tk] = TRUTHABD[tk];
  CASESABD.forEach(function (c) { SK.cases.push(c); });

  /* ================= the lying patient (seen from above, head at the top; the patient's right is on your left) ================= */
  var H = SC.h, anim = H.anim, fb = H.fb, vb = H.vb, mk = H.mk, label = H.label, ripple = H.ripple;
  var SKIN = H.C.SKIN, SKIN2 = H.C.SKIN2, SKIN3 = H.C.SKIN3, LINE = H.C.LINE, HAIR = H.C.HAIR;
  var GOWN = '#3b6fa8', GOWN2 = '#2c578a', MARK = '#b18cff';
  var APT = { head: [100, 34], rhc: [76, 146], epi: [100, 143], lhc: [124, 146], rflank: [69, 180], umb: [100, 194], lflank: [131, 180], rif: [77, 216], hyp: [100, 224], lif: [123, 216],
    rloin: [55, 172], lloin: [145, 172], rgroin: [79, 241], lgroin: [121, 241] };
  function apt(reg, s) { return s ? null : APT[reg] || null; }
  var CM = 3;   // px per cm on the abdomen

  function torso(d, f) {
    var w = f ? 4 : 0, h = f ? 3 : 0;
    return 'M58 64 Q100 54 142 64 Q148 96 142 126 Q' + (139 + d - w) + ' 150 ' + (137 + d - w) + ' 174 Q' + (139 + d * .7) + ' 205 ' + (141 + d * .3 + h) + ' 230 L140 258 L60 258 L' + (59 - d * .3 - h) + ' 230 Q' + (61 - d * .7) + ' 205 ' + (63 - d + w) + ' 174 Q' + (61 - d + w) + ' 150 58 126 Q52 96 58 64 Z';
  }
  function abdSvg(P, sex) {
    var f = sex === 'f', d = P.dist === 2 ? 12 : P.flanks ? 8 : P.dist ? 5 : 0, T = torso(d, f);
    var hairBack = f ? '<path d="M74 44 Q66 10 100 9 Q134 10 126 44 Q134 58 128 66 L118 54 Q117 23 100 23 Q83 23 82 54 L72 66 Q66 58 74 44Z" fill="' + HAIR + '"/>' : '';
    var hairTop = f ? '<path d="M83 30 Q84 16 100 16 Q116 16 117 30 Q109 22 100 24 Q91 22 83 30Z" fill="' + HAIR + '"/>' : '<path d="M83 29 Q83 15 100 15 Q117 15 117 29 Q111 20 100 20 Q89 20 83 29Z" fill="' + HAIR + '"/>';
    var arm = '<path d="M62 70 Q50 112 48 160 Q47 182 46 196" stroke="' + SKIN2 + '" stroke-width="14" stroke-linecap="round" fill="none"/><path d="M60 76 Q52 112 50 156" stroke="' + SKIN + '" stroke-width="5" stroke-linecap="round" fill="none" opacity=".45"/>' +
      '<path d="M40 194 Q38 206 41 214 Q46 220 51 214 Q54 206 52 194Z" fill="' + SKIN2 + '"/><path d="M62 70 Q54 90 51 104" stroke="' + GOWN + '" stroke-width="18" stroke-linecap="round" fill="none"/>';
    var umb = P.umb === 'ev' ? '<circle cx="100" cy="186" r="5.4" fill="url(#skAbU)" stroke="' + SKIN3 + '" stroke-width=".9"/><circle cx="98.4" cy="184.2" r="1.7" fill="#fff" opacity=".4"/>'
      : P.umb === 'flat' ? '<path d="M95.5 186 Q100 188 104.5 186" stroke="#7a4532" stroke-width="1.7" fill="none" stroke-linecap="round"/><path d="M95 184.4 Q100 183 105 184.4" stroke="' + SKIN3 + '" stroke-width=".8" fill="none" opacity=".7"/>'
      : '<ellipse cx="100" cy="186" rx="3.2" ry="3.8" fill="' + SKIN3 + '"/><ellipse cx="100" cy="186.8" rx="1.7" ry="2.3" fill="#6d3a28"/><path d="M96.6 183.6 Q100 180.6 103.4 183.6" stroke="' + LINE + '" stroke-width=".9" fill="none" opacity=".8"/>';
    var pub = P.hairF || f ? '<path d="M84 252 L116 252 L111 243 Q100 241 89 243 Z" fill="' + HAIR + '" opacity="' + (P.hairF ? .38 : .7) + '"/>' : '<path d="M84 254 Q100 236 116 254 Z" fill="' + HAIR + '" opacity=".7"/><path d="M100 240 L100 206" stroke="' + HAIR + '" stroke-width="1.1" stroke-dasharray="1 2.2" opacity=".45"/>';
    var veins = P.veins ? '<g class="sk-vn" fill="none" stroke-linecap="round"><g stroke="#4e76a6" stroke-width="2.1" opacity=".8">' +
      '<path d="M97 181 q-5 -6 -3 -13 q2 -7 -6 -12 q-6 -4 -4 -11"/><path d="M103 181 q5 -6 3 -13 q-2 -7 6 -12 q6 -4 4 -11"/><path d="M95 185 q-8 -2 -13 -7 q-5 -5 -12 -3"/><path d="M105 185 q8 -2 13 -7 q5 -5 12 -3"/>' +
      '<path d="M96 190 q-6 5 -8 12 q-2 7 -10 10"/><path d="M104 190 q6 5 8 12 q2 7 10 10"/><path d="M100 180 q1 -8 -2 -14 q-3 -7 1 -14"/></g>' +
      '<g stroke="#9bbbe0" stroke-width=".7" opacity=".7"><path d="M97 181 q-5 -6 -3 -13 q2 -7 -6 -12"/><path d="M103 181 q5 -6 3 -13 q-2 -7 6 -12"/><path d="M96 190 q-6 5 -8 12"/><path d="M104 190 q6 5 8 12"/></g></g>' : '';
    var striae = P.striae ? '<g class="sk-str" fill="none" stroke-linecap="round"><g stroke="#f0cfc8" stroke-width="1.7" opacity=".85"><path d="M64 198 q5 5 8 13"/><path d="M61 208 q6 4 9 12"/><path d="M66 188 q4 4 7 10"/><path d="M136 198 q-5 5 -8 13"/><path d="M139 208 q-6 4 -9 12"/><path d="M134 188 q-4 4 -7 10"/><path d="M84 226 q4 4 5 9"/><path d="M116 226 q-4 4 -5 9"/></g>' +
      '<g stroke="#d8a69d" stroke-width=".6"><path d="M64 198 q5 5 8 13"/><path d="M61 208 q6 4 9 12"/><path d="M136 198 q-5 5 -8 13"/><path d="M139 208 q-6 4 -9 12"/></g></g>' : '';
    var scar = P.scar === 'pfan' ? '<g class="sk-scar"><path d="M83 238 Q100 243.5 117 238" stroke="#b6705a" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".85"/><path d="M83 238 Q100 243.5 117 238" stroke="#e8b9a4" stroke-width=".6" fill="none" opacity=".8"/>' +
      '<path d="M87 238 l0 2.6 M92 239.4 l0 2.6 M97 240.3 l0 2.6 M103 240.3 l0 2.6 M108 239.4 l0 2.6 M113 238 l0 2.6" stroke="#b6705a" stroke-width=".7" opacity=".45"/></g>' : '';
    var peri = P.peri ? '<g class="sk-peri">' + [0, 1, 2].map(function (i) { return '<g class="sk-pw" data-i="' + i + '" opacity="0"><path d="M-12 0 Q-6 -5.5 0 -5.5 Q6 -5.5 12 0 Q6 3 0 3 Q-6 3 -12 0Z" fill="#f6cfae"/><path d="M-12 0 Q0 4.5 12 0" stroke="' + SKIN3 + '" stroke-width="1.2" fill="none" opacity=".7"/></g>'; }).join('') + '</g>' : '';
    var lump = P.lump ? '<g class="sk-lump"><ellipse cx="' + (P.lump === 'R' ? 79 : 121) + '" cy="243" rx="11" ry="7.5" fill="url(#skAbL)"/><ellipse cx="' + (P.lump === 'R' ? 79 : 121) + '" cy="243" rx="11" ry="7.5" fill="#d36f62" opacity=".22"/><path d="M' + (P.lump === 'R' ? 70 : 112) + ' 246 Q' + (P.lump === 'R' ? 79 : 121) + ' 252 ' + (P.lump === 'R' ? 89 : 131) + ' 247" stroke="' + SKIN3 + '" stroke-width="1" fill="none" opacity=".6"/></g>' : '';
    var bigSpl = P.spleen && P.spleen.cm >= 10 ? '<path d="M141 140 Q143 172 126 196 Q116 208 108 210 Q118 190 124 170 Q130 152 141 140Z" fill="#fff" opacity=".1"/><path d="M141 142 Q141 172 125 196 Q116 207 108 210" stroke="' + SKIN3 + '" stroke-width="1.2" fill="none" opacity=".35"/>' : '';
    var ridge = '<ellipse class="sk-ridge" cx="100" cy="160" rx="5.5" ry="19" fill="url(#skAbR)" opacity="0"/>';
    var dome = '<ellipse cx="100" cy="186" rx="' + (30 + d * 1.6) + '" ry="' + (46 + d) + '" fill="url(#skAbD)" opacity="' + (d ? .5 + d * .03 : .22) + '"/>';
    var anat = '<g fill="none" stroke="' + LINE + '" stroke-linecap="round"><path d="M100 126 Q88 134 67 156" stroke-width="1.2" opacity=".38"/><path d="M100 126 Q112 134 133 156" stroke-width="1.2" opacity=".38"/>' +
      '<path d="M100 132 L100 178 M100 194 L100 236" stroke-width=".8" opacity=".16"/><path d="M85 134 Q80 186 89 236 M115 134 Q120 186 111 236" stroke-width=".8" opacity=".12"/>' +
      '<path d="M68 228 Q80 238 94 250 M132 228 Q120 238 106 250" stroke-width="1" opacity=".3"/></g><path d="M98 123 L102 123 L100 131Z" fill="' + SKIN2 + '" opacity=".7"/>' +
      '<ellipse cx="69" cy="226" rx="3" ry="2" fill="#fff" opacity=".18"/><ellipse cx="131" cy="226" rx="3" ry="2" fill="#fff" opacity=".18"/>';
    var gownTop = '<path d="M58 64 Q100 54 142 64 Q148 96 142 126 L142 128 Q100 120 58 128 L58 126 Q52 96 58 64Z" fill="' + GOWN + '"/><path d="M58 122 Q100 114 142 122 L142 130 Q100 122 58 130Z" fill="#5d8fc8"/>' +
      '<path d="M62 125.5 Q100 117.5 138 125.5" stroke="' + GOWN2 + '" stroke-width=".8" fill="none" opacity=".8"/><path d="M88 62 Q100 74 112 62" stroke="' + GOWN2 + '" stroke-width="1.6" fill="none"/><path d="M76 82 Q80 100 78 116 M124 82 Q120 100 122 116" stroke="' + GOWN2 + '" stroke-width=".8" fill="none" opacity=".6"/>';
    var sheet = '<path d="M50 252 Q100 244 150 252 L156 304 L44 304Z" fill="#e8edf3"/><path d="M50 252 Q100 244 150 252 L150 258 Q100 250 50 258Z" fill="#fff" opacity=".9"/><path d="M72 268 Q76 290 70 304 M128 268 Q124 290 130 304 M100 262 L100 304" stroke="#c4ced9" stroke-width="1" fill="none"/>' +
      '<g class="sk-knees" opacity="0"><ellipse cx="80" cy="286" rx="15" ry="11" fill="#f4f7fa"/><ellipse cx="120" cy="286" rx="15" ry="11" fill="#f4f7fa"/><path d="M66 290 Q80 276 94 290 M106 290 Q120 276 134 290" stroke="#b9c4d0" stroke-width="1.1" fill="none"/></g>';
    var cloth = '<g class="sk-cloth"><path d="M57 124 Q100 116 143 124 Q' + (140 + d) + ' 170 ' + (142 + d * .3) + ' 230 L141 258 L59 258 L' + (58 - d * .3) + ' 230 Q' + (60 - d) + ' 170 57 124Z" fill="' + GOWN + '"/>' +
      '<path d="M66 150 Q70 200 64 250 M134 150 Q130 200 136 250 M100 130 L100 256" stroke="' + GOWN2 + '" stroke-width=".9" fill="none" opacity=".7"/></g>';
    var face = '<g class="sk-hd"><rect x="93" y="46" width="14" height="14" fill="' + SKIN2 + '"/><circle cx="100" cy="34" r="17" fill="url(#skAbH)"/>' + hairTop +
      '<ellipse cx="83.5" cy="35" rx="2.4" ry="4" fill="' + SKIN2 + '"/><ellipse cx="116.5" cy="35" rx="2.4" ry="4" fill="' + SKIN2 + '"/>' +
      '<path d="M99.6 33 Q98.4 38 100.6 39.4" stroke="' + LINE + '" stroke-width="1" fill="none"/>' +
      '<g class="sk-fr"><ellipse cx="93.5" cy="32.4" rx="2.6" ry="1.7" fill="#fbfaf6"/><ellipse cx="106.5" cy="32.4" rx="2.6" ry="1.7" fill="#fbfaf6"/><circle cx="93.5" cy="32.4" r="1.3" fill="#3a2a1e"/><circle cx="106.5" cy="32.4" r="1.3" fill="#3a2a1e"/>' +
        '<path d="M89.6 28.6 Q93.4 26.8 96.8 28.4 M103.2 28.4 Q106.6 26.8 110.4 28.6" stroke="' + HAIR + '" stroke-width="' + (f ? 1 : 1.4) + '" fill="none" stroke-linecap="round"/><path class="sk-mo" d="M95.4 43 Q100 45.2 104.6 43" stroke="#a5484c" stroke-width="1.3" fill="none" stroke-linecap="round"/></g>' +
      '<g class="sk-fg" opacity="0"><path d="M90.6 32.2 Q93.5 30.4 96.6 32.8 M103.4 32.8 Q106.5 30.4 109.4 32.2" stroke="#3a2a1e" stroke-width="1.2" fill="none" stroke-linecap="round"/>' +
        '<path d="M89.8 27 L96.6 29.6 M110.2 27 L103.4 29.6" stroke="' + HAIR + '" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M98.6 29.6 L99.4 31.6 M101.4 29.6 L100.6 31.6" stroke="' + LINE + '" stroke-width=".7"/>' +
        '<path d="M94.6 44.2 Q100 40.4 105.4 44.2 Q100 45.8 94.6 44.2Z" fill="#6e2f31"/><path d="M95.6 43.6 L104.4 43.6" stroke="#f4efe6" stroke-width=".9"/><path d="M92.6 40.4 Q93.6 42.6 94.6 44 M107.4 40.4 Q106.4 42.6 105.4 44" stroke="' + LINE + '" stroke-width=".7" fill="none" opacity=".7"/></g></g>';
    return '<svg class="sk-svg sk-abd" viewBox="30 4 140 258" aria-hidden="true"><defs>' +
      '<linearGradient id="skAbT" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + SKIN3 + '"/><stop offset=".16" stop-color="' + SKIN2 + '"/><stop offset=".5" stop-color="' + SKIN + '"/><stop offset=".84" stop-color="' + SKIN2 + '"/><stop offset="1" stop-color="' + SKIN3 + '"/></linearGradient>' +
      '<radialGradient id="skAbD" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="skAbH" cx="50%" cy="40%" r="65%"><stop offset="0" stop-color="#f5caa7"/><stop offset="1" stop-color="' + SKIN2 + '"/></radialGradient>' +
      '<radialGradient id="skAbU" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="' + SKIN + '"/><stop offset="1" stop-color="' + SKIN3 + '"/></radialGradient>' +
      '<radialGradient id="skAbL" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#f3c3a1"/><stop offset="1" stop-color="' + SKIN3 + '"/></radialGradient>' +
      '<radialGradient id="skAbR" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fbe0c8"/><stop offset="1" stop-color="' + SKIN2 + '" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="skAbC" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#253140"/><stop offset=".5" stop-color="#33414f"/><stop offset="1" stop-color="#253140"/></linearGradient></defs>' +
      '<rect x="22" y="2" width="156" height="310" rx="18" fill="url(#skAbC)"/><rect x="42" y="2" width="116" height="310" fill="#eef3f7" opacity=".07"/>' +
      '<ellipse cx="100" cy="30" rx="46" ry="21" fill="#e3e9f0"/><ellipse cx="100" cy="33" rx="40" ry="15" fill="#d3dbe5"/>' +
      '<g class="sk-pt">' + hairBack + '<g class="sk-armR">' + arm + '</g><g class="sk-armL">' + H.mir(arm) + '</g>' +
        '<g class="sk-abdg"><path d="' + T + '" fill="url(#skAbT)"/>' + dome + anat + bigSpl + veins + striae + scar + ridge + peri + umb + pub + lump + '</g>' +
        gownTop + sheet + '<g class="sk-mk"></g>' + cloth + face + '</g>' +
      '<g class="sk-fx"></g><g class="sk-hots"></g></svg>';
  }

  function Abd(host, P, sex) {
    P = P || {};
    host.innerHTML = abdSvg(P, sex);
    var svg = host.querySelector('svg'), tok = 0, loops = [], marks = {};
    function q(c) { return svg.querySelector(c); }
    var N = { pt: q('.sk-pt'), abd: q('.sk-abdg'), cloth: q('.sk-cloth'), fx: q('.sk-fx'), hots: q('.sk-hots'), mk: q('.sk-mk'), fr: q('.sk-fr'), fg: q('.sk-fg'), hd: q('.sk-hd'), mo: q('.sk-mo'), knees: q('.sk-knees'), ridge: q('.sk-ridge') };
    var breathe = anim(vb(N.abd, 100, 258), [{ transform: 'scale(1,1)' }, { transform: P.breath === 'still' ? 'scale(1.004,1.006)' : 'scale(1.012,1.018)' }, { transform: 'scale(1,1)' }], { duration: P.breath === 'fast' ? 1900 : 4200, iterations: Infinity, easing: 'ease-in-out' });
    if (breathe) loops.push(breathe);
    if (P.peri) Array.prototype.forEach.call(svg.querySelectorAll('.sk-pw'), function (w, i) {
      var a = anim(w, [{ transform: 'translate(118px,150px) rotate(35deg)', opacity: 0 }, { opacity: .95, offset: .25 }, { opacity: .95, offset: .7 }, { transform: 'translate(84px,206px) rotate(35deg)', opacity: 0 }], { duration: 3600, delay: i * 1200, iterations: Infinity, easing: 'ease-in-out' });
      if (a) loops.push(a);
    });
    function rip(reg, col) { var p = apt(reg, ''); if (p) ripple(N.fx, p[0], p[1], col); }
    function grimace() {
      anim(N.fg, [{ opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 1, offset: .75 }, { opacity: 0 }], { duration: 2000 });
      anim(N.fr, [{ opacity: 1 }, { opacity: 0, offset: .12 }, { opacity: 0, offset: .75 }, { opacity: 1 }], { duration: 2000 });
    }
    function line(d, k, lab, lx, ly) {
      if (marks[k]) return;
      var g = mk('g', { 'data-k': k });
      g.innerHTML = '<path d="' + d + '" stroke="#1b1230" stroke-width="3" fill="none" stroke-linecap="round" opacity=".35"/><path d="' + d + '" stroke="' + MARK + '" stroke-width="1.6" fill="none" stroke-dasharray="3.2 2.4" stroke-linecap="round"/>' +
        (lab ? '<text x="' + lx + '" y="' + ly + '" font-size="7" font-weight="800" fill="' + MARK + '" stroke="#120c22" stroke-width="2.2" paint-order="stroke">' + lab + '</text>' : '');
      N.mk.appendChild(g); marks[k] = 1;
      anim(g, [{ opacity: 0 }, { opacity: 1 }], { duration: 700, fill: 'forwards' });
    }
    function drawMark(k) {
      var L = P.liver || {}, S = P.spleen || {}, o;
      if (k === 'liver' && L.cm) { o = L.cm * CM; line('M63 ' + (154 + o) + ' Q82 ' + (138 + o) + ' 100 ' + (130 + o) + ' Q114 ' + (127 + o) + ' 126 ' + (133 + o), 'liver', L.cm + ' cm', 60, 165 + o); }
      if (k === 'spleen' && S.cm) {
        if (S.cm >= 10) line('M141 146 Q141 172 126 194 Q117 205 108 209 M128 172 l-4 3 l4 2', 'spleen', S.cm + ' cm', 130, 214);
        else { o = S.cm * CM; line('M140 ' + 150 + ' Q137 ' + (154 + o) + ' 127 ' + (156 + o), 'spleen', S.cm + ' cm', 128, 166 + o); }
      }
      if (k === 'kidR') line('M69 164 Q60 168 61 182 Q62 196 70 199 Q78 196 78 182 Q78 166 69 164Z', 'kidR', '', 0, 0);
      if (k === 'kidL') line('M131 164 Q140 168 139 182 Q138 196 130 199 Q122 196 122 182 Q122 166 131 164Z', 'kidL', '', 0, 0);
      if (k === 'up') line('M71 ' + (P.upper === '6th' ? 108 : 102) + ' L85 ' + (P.upper === '6th' ? 108 : 102), 'up', P.upper || '5th', 58, P.upper === '6th' ? 106 : 100);
      if (k === 'low') { o = (L.cm || (span(P) < 10 ? -3 : 0)) * CM; line('M71 ' + (148 + o) + ' L85 ' + (148 + o), 'low', '', 0, 0); }
      if (k === 'span') { var y1 = P.upper === '6th' ? 108 : 102, y2 = 148 + (L.cm || (span(P) < 10 ? -3 : 0)) * CM; line('M78 ' + y1 + ' L78 ' + y2 + ' M74 ' + y1 + ' L82 ' + y1 + ' M74 ' + y2 + ' L82 ' + y2, 'span', span(P) + ' cm', 82, (y1 + y2) / 2 + 2); }
      if (k === 'dullR') line(P.asc === 2 ? 'M86 150 Q82 190 88 232' : 'M73 158 Q68 192 74 228', 'dullR', 'dull', P.asc === 2 ? 70 : 52, 196);
      if (k === 'dullL') line(P.asc === 2 ? 'M114 150 Q118 190 112 232' : 'M127 158 Q132 192 126 228', 'dullL', 'dull', P.asc === 2 ? 116 : 134, 196);
    }
    var roll = '';
    function setRoll(s) {
      var to = s === 'R' ? 'translate(-7px,0) scale(.93,1)' : s === 'L' ? 'translate(7px,0) scale(.93,1)' : 'translate(0,0) scale(1,1)';
      var from = roll === 'R' ? 'translate(-7px,0) scale(.93,1)' : roll === 'L' ? 'translate(7px,0) scale(.93,1)' : 'translate(0,0) scale(1,1)';
      if (from !== to) anim(vb(N.pt, 100, 160), [{ transform: from }, { transform: to }], { duration: 700, fill: 'forwards', easing: 'ease-in-out' });
      roll = s;
    }
    var api = {
      kind: 'abd', svg: svg, pt: apt,
      set: function (names) {
        String(names || '').split(/\s+/).forEach(function (n) {
          if (!n) return;
          if (n === 'expose') { N.cloth.classList.add('off'); return; }
          if (n === 'grimace') { grimace(); return; }
          if (n === 'flat') { setRoll(''); N.knees.setAttribute('opacity', '0'); return; }
          if (n === 'knees') { anim(N.knees, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, fill: 'forwards' }); N.knees.setAttribute('opacity', '1'); return; }
          if (n === 'roll-R' || n === 'roll-L') { setRoll(n.slice(-1)); return; }
          if (n === 'lift') {
            anim(vb(N.hd, 100, 50), [{ transform: 'translate(0,0) scale(1)' }, { transform: 'translate(0,5px) scale(1.07)', offset: .25 }, { transform: 'translate(0,5px) scale(1.07)', offset: .75 }, { transform: 'translate(0,0) scale(1)' }], { duration: 2600 });
            if (P.recti) anim(N.ridge, [{ opacity: 0 }, { opacity: .95, offset: .3 }, { opacity: .95, offset: .75 }, { opacity: 0 }], { duration: 2600 });
            return;
          }
          if (n === 'breath') { anim(vb(N.abd, 100, 258), [{ transform: 'scale(1,1)' }, { transform: P.breath === 'still' ? 'scale(1.008,1.01)' : 'scale(1.03,1.045)' }, { transform: 'scale(1,1)' }], { duration: 2600, easing: 'ease-in-out' }); return; }
          if (n === 'cough') { anim(vb(N.pt, 100, 160), [{ transform: 'translate(0,0)' }, { transform: 'translate(0,-2.5px)', offset: .15 }, { transform: 'translate(0,0)', offset: .3 }, { transform: 'translate(0,-2px)', offset: .5 }, { transform: 'translate(0,0)', offset: .65 }], { duration: 900 }); return; }
          if (n === 'skin') { ['.sk-vn', '.sk-str', '.sk-scar'].forEach(function (c) { var g = q(c); if (g) anim(g, [{ opacity: 1 }, { opacity: .35 }, { opacity: 1 }], { duration: 700, iterations: 2 }); }); rip('umb', '#7fe3ff'); return; }
          if (n === 'umb') { rip('umb', '#7fe3ff'); return; }
          if (n === 'peri') { rip('epi', '#7fe3ff'); rip('umb', '#7fe3ff'); return; }
          drawMark(n);
        });
      },
      exposed: function () { return N.cloth.classList.contains('off'); },
      hots: function (list) { N.hots.innerHTML = H.hotHtml(list, apt); },
      touch: function (reg, s, col) { if (reg === '*') api.seq(ABDR, col); else rip(reg, col); },
      seq: function (regs, col) { var t = ++tok; regs.forEach(function (r, i) { setTimeout(function () { if (t === tok) rip(r, col); }, i * 230); }); },
      talk: function (ms) { if (N.mo) anim(vb(N.mo, 100, 44), [{ transform: 'scale(1,1)' }, { transform: 'scale(1,2.2)' }, { transform: 'scale(1,1)' }], { duration: 300, iterations: Math.max(1, Math.round((ms || 900) / 300)) }); },
      mark: function () {},
      destroy: function () { tok++; loops.forEach(function (a) { try { a.cancel(); } catch (e) {} }); }
    };
    return api;
  }
  SC.Abd = Abd;

  /* ================= close-ups (160 × 112) ================= */
  var INS = SC.INS;
  function lab(t, y) {   // the shared label on a dark band, readable over skin
    var two = t.length > 34, y0 = y || 106, top = two ? (y0 > 40 ? y0 - 15 : y0 - 8) : y0 - 9, h = two ? 19 : 12.5;
    return '<rect x="3" y="' + top + '" width="154" height="' + h + '" rx="5" fill="#0b1628" opacity=".82"/>' + label(t, y0);
  }
  function hand(x, y, rot, sc) {   // a flat right hand, fingers pointing up, palm toward you
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ') scale(' + (sc || 1) + ')">' +
      '<path d="M-14 26 Q-16 8 -13 -2 L-13 -24 Q-13 -28 -9.6 -28 Q-6.4 -28 -6.4 -24 L-6.4 -6 L-5.6 -30 Q-5.6 -34 -2 -34 Q1.6 -34 1.6 -30 L1.8 -6 L3 -28 Q3 -32 6.4 -32 Q9.8 -32 9.8 -28 L9.4 -4 L11.8 -22 Q12.2 -25.6 15.2 -25.2 Q18 -24.8 17.6 -21 L16 4 Q20 8 24 2 Q28 -3 31 0 Q33 2 31 6 Q24 18 16 26 Z" fill="' + SKIN2 + '" stroke="' + LINE + '" stroke-width="1" stroke-linejoin="round"/>' +
      '<path d="M-6.4 -6 L-6.4 2 M1.8 -6 L1.8 2 M9.4 -4 L9.4 3" stroke="' + LINE + '" stroke-width=".7" opacity=".5"/></g>';
  }
  INS.profile = function (sp) {
    var d = sp.d || 0, top = d === 2 ? 34 : d === 1 ? 48 : d === -1 ? 78 : 64;
    var h = '<rect x="0" y="86" width="160" height="26" fill="#2b3644"/><rect x="0" y="86" width="160" height="3" fill="#3d4b5c"/>' +
      '<circle cx="15" cy="72" r="10" fill="' + SKIN2 + '"/><path d="M8 66 Q15 58 23 65" fill="' + HAIR + '"/>' +
      '<path d="M24 86 L24 70 Q40 60 60 64 L60 86Z" fill="#3b6fa8"/>' +
      '<g class="sk-pab"><path d="M58 86 L58 66 Q86 ' + top + ' 116 ' + (d === 2 ? 60 : 68) + ' L118 86Z" fill="' + SKIN2 + '"/><path d="M60 68 Q86 ' + (top + 2) + ' 114 ' + (d === 2 ? 62 : 70) + '" stroke="' + SKIN + '" stroke-width="3" fill="none" opacity=".6" stroke-linecap="round"/></g>' +
      '<path d="M116 86 L116 70 Q140 68 160 72 L160 86Z" fill="#e8edf3"/>' +
      '<line x1="150" y1="' + (top - 6) + '" x2="40" y2="' + (top - 6) + '" stroke="#ffd76a" stroke-width=".9" stroke-dasharray="2 2.4" opacity=".7"/>' +
      '<g transform="translate(150 ' + (top - 6) + ')"><path d="M-7 0 Q0 -5 7 0 Q0 5 -7 0Z" fill="#fbfaf6"/><circle r="2.2" fill="#2f5d8a"/></g>' +
      lab(d === 2 ? 'Grossly distended and tense' : d === 1 ? 'Distended: full, bulging flanks' : d === -1 ? 'Scaphoid (sunken)' : sp.still ? 'Flat; hardly moves with breathing' : 'Flat; rises with each breath', 20);
    return { t: 'Inspection · from the side, at eye level', svg: h, run: function (svg) {
      anim(vb(svg.querySelector('.sk-pab'), 88, 86), [{ transform: 'scale(1,1)' }, { transform: sp.still ? 'scale(1,1.01)' : 'scale(1,1.08)' }, { transform: 'scale(1,1)' }], { duration: 2400, iterations: 3, easing: 'ease-in-out' });
    } };
  };
  INS.organ = function (sp) {
    var sp2 = sp.o === 'spleen', cm = sp.cm || 0, o = cm <= 6 ? cm * 5 : 30 + (cm - 6) * 2, dip = !!sp.dip;   // 5 px a cm, squeezed past 6 cm
    var bg = '<rect x="0" y="0" width="160" height="112" fill="' + SKIN + '"/>' + (dip ? '<rect x="0" y="0" width="160" height="112" fill="#7fb6d6" opacity=".18"/>' : '');
    var ribs = sp2 ? '<g stroke="' + LINE + '" fill="none" opacity=".28" stroke-width="1.1"><path d="M30 0 Q80 6 160 30"/><path d="M40 -8 Q90 0 160 18"/></g><path d="M34 6 Q90 16 160 44" stroke="' + LINE + '" stroke-width="2" fill="none" opacity=".55"/>'
      : '<g stroke="' + LINE + '" fill="none" opacity=".28" stroke-width="1.1"><path d="M130 0 Q80 6 0 30"/><path d="M120 -8 Q70 0 0 18"/></g><path d="M126 6 Q70 16 0 44" stroke="' + LINE + '" stroke-width="2" fill="none" opacity=".55"/>';
    var organ, tx, ty;   // where the fingertips meet the edge
    if (sp2) {   // the spleen grows down and toward the right iliac fossa (down-left here)
      var px = 112 - o * .9, py = 18 + o, by = 18 + o * .7, cx = 100 - o * .3, mx = (px + cx) / 2, my = (py + 6) / 2;
      organ = '<path d="M160 0 L160 ' + by + ' Q' + (150 - o * .3) + ' ' + (by + 10 + o * .3) + ' ' + px + ' ' + py + ' Q' + (px - 8) + ' ' + (py - 12) + ' ' + (mx - 2) + ' ' + (my + 4) +
        (sp.notch ? ' L' + (mx + 7) + ' ' + (my + 1) + ' L' + (mx + 1) + ' ' + (my - 4) : '') + ' Q' + (cx - 6) + ' 14 ' + cx + ' 6 Q130 -2 160 0Z" fill="#6f2d4a" opacity="' + (cm ? .6 : .3) + '"/>' +
        (cm ? '<path d="M' + px + ' ' + py + ' Q' + (px - 8) + ' ' + (py - 12) + ' ' + (mx - 2) + ' ' + (my + 4) + '" stroke="#4a1d31" stroke-width="1.2" fill="none" opacity=".6"/>' : '');
      tx = cm ? px + 2 : 104; ty = cm ? py - 1 : 30;
    } else {
      organ = '<path d="M0 0 L132 0 Q126 ' + (6 + o * .6) + ' 100 ' + (12 + o * .8) + ' Q60 ' + (24 + o) + ' 0 ' + (36 + o) + ' Z" fill="#8e3b2e" opacity="' + (cm ? .55 : .3) + '"/>' +
        (cm ? '<path d="M100 ' + (12 + o * .8) + ' Q60 ' + (24 + o) + ' 0 ' + (36 + o) + '" stroke="#5e2219" stroke-width="1.2" fill="none" opacity=".6"/>' : '');
      tx = 55; ty = cm ? 24 + o * .95 : 31;
    }
    var hr = sp2 ? 30 : 12, ar = hr * Math.PI / 180, dx = -1.8 * Math.cos(ar) + 30.6 * Math.sin(ar), dy = -1.8 * Math.sin(ar) - 30.6 * Math.cos(ar);
    var X1 = tx - dx, Y1 = ty - dy, X0 = sp2 ? X1 - 44 : X1, Y0 = 128;
    var txt = dip ? 'Dipping: the liver edge, ' + cm + ' cm down' : cm ? (sp2 ? 'Spleen tip ' : 'Liver edge ') + cm + ' cm below the costal margin' : 'Not felt: reached the costal margin';
    var h = bg + organ + ribs + '<g class="sk-hand">' + hand(0, 0, hr, .9) + '</g>' +
      '<g class="sk-meet" opacity="0"><circle cx="' + tx + '" cy="' + ty + '" r="7" fill="none" stroke="#ffd76a" stroke-width="2"/></g>' +
      '<g class="sk-in" opacity="0"><rect x="4" y="4" width="62" height="13" rx="6" fill="#0b1628" opacity=".8"/><text x="35" y="13.2" text-anchor="middle" font-size="7.5" font-weight="700" fill="#cfe8ff">breathe in…</text></g>' +
      '<g class="sk-lbg" opacity="0">' + lab(txt, 104) + '</g>';
    return { t: (sp2 ? 'Spleen' : 'Liver') + ' · ' + (dip ? 'dipping' : 'from the right iliac fossa up, with each breath'), svg: h, run: function (svg) {
      var hd = svg.querySelector('.sk-hand'), fr = [], i, t;
      for (i = 0; i <= 3; i++) {
        t = i / 3;
        fr.push({ transform: 'translate(' + (X0 + (X1 - X0) * t) + 'px,' + (Y0 + (Y1 - Y0) * t) + 'px)', offset: i === 3 ? 1 : i * .25 });
        if (i < 3) fr.push({ transform: 'translate(' + (X0 + (X1 - X0) * t) + 'px,' + (Y0 + (Y1 - Y0) * t - 5) + 'px)', offset: i * .25 + .1 });
      }
      anim(hd, fr, { duration: 3600, fill: 'forwards', easing: 'ease-in-out' });
      anim(svg.querySelector('.sk-in'), [{ opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: 0, offset: .2 }, { opacity: 1, offset: .33 }, { opacity: 0, offset: .45 }, { opacity: 1, offset: .58 }, { opacity: 0, offset: .7 }, { opacity: 0 }], { duration: 3600 });
      anim(svg.querySelector('.sk-meet'), [{ opacity: 0 }, { opacity: 0, offset: .85 }, { opacity: cm ? 1 : 0 }], { duration: 3600, fill: 'forwards' });
      anim(svg.querySelector('.sk-lbg'), [{ opacity: 0 }, { opacity: 0, offset: .85 }, { opacity: 1 }], { duration: 3600, fill: 'forwards' });
    } };
  };
  INS.kidney = function (sp) {
    var big = !!sp.big, kid = big ? '<path d="M58 54 Q60 38 78 37 Q86 31 96 37 Q110 36 112 50 Q118 58 110 66 Q106 78 92 76 Q84 82 74 76 Q60 76 58 64 Q52 60 58 54Z" fill="#8a4436"/><g fill="#b3624f" opacity=".75"><circle cx="72" cy="50" r="6"/><circle cx="90" cy="46" r="7"/><circle cx="104" cy="56" r="6"/><circle cx="84" cy="64" r="6.5"/><circle cx="68" cy="64" r="5"/></g>'
      : '<path d="M70 56 Q72 46 84 46 Q96 46 96 56 Q96 60 90 60 Q88 66 84 66 Q72 66 70 56Z" fill="#8a4436"/>';
    var h = '<rect x="0" y="0" width="160" height="112" fill="#0c1a30"/><g transform="translate(8 0) scale(.9)"><path d="M0 22 Q80 12 160 22 L160 92 Q80 100 0 92Z" fill="' + SKIN + '" opacity=".9"/>' +
      '<path d="M0 22 Q80 12 160 22" stroke="' + LINE + '" stroke-width="1.2" fill="none"/><path d="M0 92 Q80 100 160 92" stroke="' + LINE + '" stroke-width="1.2" fill="none"/>' +
      '<path d="M20 84 Q50 74 80 80" stroke="#cfd8e3" stroke-width="3" fill="none" opacity=".5"/><text x="20" y="80" font-size="6" fill="#16324a" font-weight="700">12th rib</text>' +
      '<g class="sk-kd">' + kid + '</g>' +
      '<g class="sk-fh"><path d="M48 18 Q50 8 84 8 Q118 8 120 18 Q120 24 112 24 L56 24 Q48 24 48 18Z" fill="' + SKIN2 + '" stroke="' + LINE + '" stroke-width="1"/><text x="122" y="14" font-size="6" fill="#cfe8ff">front hand</text></g>' +
      '<g class="sk-bh"><path d="M52 96 Q54 104 86 104 Q114 104 116 96 Q116 90 108 90 L60 90 Q52 90 52 96Z" fill="' + SKIN2 + '" stroke="' + LINE + '" stroke-width="1"/><text x="118" y="104" font-size="6" fill="#cfe8ff">back hand</text></g>' +
      '<g class="sk-hit" opacity="0"><circle cx="84" cy="27" r="8" fill="none" stroke="#ffd76a" stroke-width="2"/></g>' +
      '</g><g class="sk-lbg" opacity="0">' + lab(big ? 'Ballotable: bounces forward' : 'Not felt between the hands', 106) + '</g>';
    return { t: (sp.s === 'L' ? 'Left' : 'Right') + ' kidney · bimanual, side view', svg: h, run: function (svg) {
      var o = { duration: 1300, iterations: 2, easing: 'ease-out' };
      anim(svg.querySelector('.sk-bh'), [{ transform: 'translate(0,0)' }, { transform: 'translate(0,-8px)', offset: .2 }, { transform: 'translate(0,0)', offset: .45 }, { transform: 'translate(0,0)' }], o);
      anim(svg.querySelector('.sk-kd'), [{ transform: 'translate(0,0)' }, { transform: 'translate(0,0)', offset: .15 }, { transform: 'translate(0,' + (big ? -12 : -2) + 'px)', offset: .35 }, { transform: 'translate(0,0)', offset: .7 }, { transform: 'translate(0,0)' }], o);
      if (big) anim(svg.querySelector('.sk-hit'), [{ opacity: 0 }, { opacity: 0, offset: .3 }, { opacity: 1, offset: .38 }, { opacity: 0, offset: .6 }, { opacity: 0 }], o);
      anim(svg.querySelector('.sk-lbg'), [{ opacity: 0 }, { opacity: 0, offset: .6 }, { opacity: 1 }], { duration: 2600, fill: 'forwards' });
    } };
  };
  INS.perc = function (sp) {
    var n = sp.note || 'res', col = n === 'dull' ? '#d6a46b' : n === 'tymp' ? '#b9a7ff' : '#7fe3ff', R = n === 'dull' ? 10 : n === 'tymp' ? 30 : 20;
    var h = '<rect x="0" y="0" width="160" height="112" fill="#0c1a30"/><path d="M0 78 Q80 70 160 78 L160 112 L0 112Z" fill="' + SKIN + '"/>' +
      '<g class="sk-rg">' + [0, 1, 2].map(function (i) { return '<circle cx="84" cy="72" r="4" fill="none" stroke="' + col + '" stroke-width="1.6" opacity="0" data-i="' + i + '"/>'; }).join('') + '</g>' +
      '<path d="M4 81 Q6 66 24 63 L56 62 Q66 62 70 70 L70 81Z" fill="' + SKIN2 + '" stroke="' + LINE + '" stroke-width="1"/><path d="M20 66 Q16 58 24 54 Q32 52 36 60 L38 64" fill="' + SKIN2 + '" stroke="' + LINE + '" stroke-width="1"/>' +
      '<path d="M62 67 Q82 57 106 54 Q113 54 113 58.5 Q113 62 106 63 Q86 65 68 73Z" fill="#e3a27c" stroke="' + LINE + '" stroke-width=".8"/><path d="M64 64 Q80 52 98 47 Q104 46 105 50 Q105 53 99 55 Q84 60 70 69Z" fill="#dc9a74" stroke="' + LINE + '" stroke-width=".8"/>' +
      '<path d="M58 70.5 L118 70 Q127 70 127 74.6 Q127 79.2 118 79.2 L58 80Z" fill="' + SKIN2 + '" stroke="' + LINE + '" stroke-width="1"/><path d="M119 71.5 Q124 71.6 124.4 74.6 Q124 77.6 119 77.8Z" fill="#f3d2c0" opacity=".85"/>' +
      '<path d="M86 70.4 Q87.5 75 86 79.6 M104 70.2 Q105.5 74.6 104 79.4" stroke="' + LINE + '" stroke-width=".7" fill="none" opacity=".6"/>' +
      '<text x="10" y="90" font-size="6" font-weight="700" fill="#16324a">only the middle finger touches the skin</text>' +
      '<g class="sk-plx"><path d="M148 -6 L162 -6 L162 34 Q152 32 146 26Z" fill="#3b6fa8"/>' +
        '<path d="M102 12 Q108 0 130 1 Q150 4 157 15 Q160 26 150 31 Q134 36 116 31 Q103 27 102 12Z" fill="' + SKIN2 + '" stroke="' + LINE + '" stroke-width="1" stroke-linejoin="round"/>' +
        '<path d="M108 24 Q97 31 93 42 L88.5 58 Q86.5 65.5 84.6 68.6 Q82 71.6 79.4 68.8 Q78.6 62 80.6 54 L84.6 38 Q89 25 101 17Z" fill="' + SKIN2 + '" stroke="' + LINE + '" stroke-width="1" stroke-linejoin="round"/>' +
        '<path d="M80.2 66 Q82 69 84.8 67.6" stroke="#f3d2c0" stroke-width="1.6" fill="none"/>' +
        '<path d="M104 26 Q98 30 97 36 Q98 40 103 38 Q107 33 110 29Z" fill="#dc9a74" stroke="' + LINE + '" stroke-width=".8"/><path d="M113 29 Q108 34 108 39 Q110 42 114 39 Q117 34 119 31Z" fill="#dc9a74" stroke="' + LINE + '" stroke-width=".8"/>' +
        '<path d="M88 44 Q91 45 93 43 M85 58 Q88 59 89.5 57" stroke="' + LINE + '" stroke-width=".7" fill="none" opacity=".6"/></g>' +
      lab(n === 'dull' ? 'Dull: a flat, short thud' : n === 'tymp' ? 'Tympanic: a loud, drum-like note' : 'Resonant: a hollow note', 106);
    return { t: 'Percussion · finger on finger', svg: h, run: function (svg) {
      var plx = vb(svg.querySelector('.sk-plx'), 152, 18);
      anim(plx, [{ transform: 'rotate(-12deg)' }, { transform: 'rotate(0deg)', offset: .18 }, { transform: 'rotate(-12deg)', offset: .33 }, { transform: 'rotate(-12deg)', offset: .5 }, { transform: 'rotate(0deg)', offset: .68 }, { transform: 'rotate(-12deg)', offset: .83 }, { transform: 'rotate(-12deg)' }], { duration: 1700, iterations: 2 });
      Array.prototype.forEach.call(svg.querySelectorAll('.sk-rg circle'), function (c, i) {
        anim(fb(c), [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(.5)', opacity: .9, offset: .05 }, { transform: 'scale(' + (R / 4) + ')', opacity: 0 }], { duration: n === 'dull' ? 500 : 1100, delay: 300 + (i % 2) * 850 + Math.floor(i / 2) * 1700, fill: 'backwards' });
      });
    } };
  };
  INS.shift = function (sp) {
    var pos = !!sp.pos;
    var h = '<rect x="0" y="0" width="160" height="112" fill="#0c1a30"/><g class="sk-xs">' +
      '<ellipse cx="80" cy="56" rx="62" ry="36" fill="' + SKIN2 + '"/><ellipse cx="80" cy="56" rx="55" ry="30" fill="#f3dccb"/>' +
      (sp.tense ? '<ellipse cx="80" cy="56" rx="55" ry="30" fill="#5fa8d3" opacity=".75"/>' : pos ? '<path class="sk-fa" d="M27 62 Q30 84 56 86 L104 86 Q130 84 133 62 Q120 74 100 70 L60 70 Q40 74 27 62Z" fill="#5fa8d3" opacity=".75"/>' +
        '<path class="sk-fb" d="M27 46 Q22 72 44 84 Q62 92 86 86 Q60 80 50 64 Q40 52 27 46Z" fill="#5fa8d3" opacity="0"/>' : '') +
      '<g fill="#e9a99a" stroke="#c97e6f" stroke-width=".8"><circle cx="64" cy="44" r="8"/><circle cx="82" cy="40" r="8.5"/><circle cx="100" cy="45" r="8"/><circle cx="72" cy="58" r="7"/><circle cx="92" cy="58" r="7.5"/></g>' +
      '<g fill="#fff" opacity=".55"><circle cx="62" cy="41" r="2.4"/><circle cx="80" cy="37" r="2.6"/><circle cx="98" cy="42" r="2.4"/></g>' +
      '<g class="sk-fi"><circle cx="136" cy="62" r="4.2" fill="#ffd76a"/><path d="M136 62 L150 70" stroke="#ffd76a" stroke-width="2"/></g></g>' +
      '<g class="sk-l1">' + lab(pos ? 'Flank: DULL. Finger stays there' : 'Flank: resonant', 104) + '</g><g class="sk-l2" opacity="0">' + lab(sp.tense ? 'After rolling, still mostly DULL' : pos ? 'Rolled away: now RESONANT (positive)' : 'Rolled away: still resonant (negative)', 104) + '</g>';
    return { t: 'Shifting dullness · cross-section', svg: h, run: function (svg) {
      var o = { duration: 4200, fill: 'forwards', easing: 'ease-in-out' };
      anim(vb(svg.querySelector('.sk-xs'), 80, 56), [{ transform: 'rotate(0deg)' }, { transform: 'rotate(0deg)', offset: .3 }, { transform: 'rotate(-34deg)', offset: .6 }, { transform: 'rotate(-34deg)' }], o);
      if (pos && !sp.tense) { anim(svg.querySelector('.sk-fa'), [{ opacity: .75 }, { opacity: .75, offset: .32 }, { opacity: 0, offset: .6 }, { opacity: 0 }], o); anim(svg.querySelector('.sk-fb'), [{ opacity: 0 }, { opacity: 0, offset: .32 }, { opacity: .75, offset: .62 }, { opacity: .75 }], o); }
      anim(svg.querySelector('.sk-l1'), [{ opacity: 1 }, { opacity: 1, offset: .55 }, { opacity: 0, offset: .65 }, { opacity: 0 }], o);
      anim(svg.querySelector('.sk-l2'), [{ opacity: 0 }, { opacity: 0, offset: .68 }, { opacity: 1 }], o);
    } };
  };
  INS.thrill = function (sp) {
    var pos = !!sp.pos;
    var h = '<rect x="0" y="0" width="160" height="112" fill="#0c1a30"/><ellipse cx="80" cy="54" rx="70" ry="42" fill="' + SKIN + '"/><ellipse cx="80" cy="54" rx="70" ry="42" fill="url(#skThD)" opacity=".5"/>' +
      '<defs><radialGradient id="skThD"><stop offset="0" stop-color="#fff" stop-opacity=".4"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>' +
      '<g class="sk-wv">' + [0, 1].map(function (i) { return '<path data-i="' + i + '" d="M0 -22 Q-8 0 0 22" stroke="#7fe3ff" stroke-width="2" fill="none" opacity="0"/>'; }).join('') + '</g>' +
      '<path d="M74 14 Q71 54 74 94 L84 94 Q87 54 84 14Z" fill="' + SKIN2 + '" stroke="' + LINE + '" stroke-width=".9"/><text x="88" y="34" font-size="6" fill="#16324a" font-weight="700">patient\'s hand</text>' +
      hand(20, 62, 0, .72) + '<g class="sk-hit" opacity="0"><circle cx="19" cy="50" r="13" fill="none" stroke="#ffd76a" stroke-width="2"/></g>' +
      '<g class="sk-fl">' + hand(150, 60, -100, .6) + '</g>' +
      '<g class="sk-lbg" opacity="0">' + lab(pos ? 'A wave reaches your hand: POSITIVE' : 'No wave reaches your hand: negative', 106) + '</g>';
    return { t: 'Fluid thrill', svg: h, run: function (svg) {
      anim(svg.querySelector('.sk-fl'), [{ transform: 'translate(0,0)' }, { transform: 'translate(-7px,0)', offset: .08 }, { transform: 'translate(0,0)', offset: .16 }, { transform: 'translate(0,0)' }], { duration: 2400, iterations: 2 });
      Array.prototype.forEach.call(svg.querySelectorAll('.sk-wv path'), function (p, i) {
        anim(p, pos ? [{ transform: 'translate(134px,54px)', opacity: 0 }, { opacity: .95, offset: .12 }, { transform: 'translate(24px,54px)', opacity: .9, offset: .7 }, { transform: 'translate(20px,54px)', opacity: 0 }]
          : [{ transform: 'translate(134px,54px)', opacity: 0 }, { opacity: .7, offset: .12 }, { transform: 'translate(96px,54px)', opacity: 0, offset: .45 }, { transform: 'translate(96px,54px)', opacity: 0 }], { duration: 2400, delay: i * 2400, fill: 'backwards' });
      });
      if (pos) anim(svg.querySelector('.sk-hit'), [{ opacity: 0 }, { opacity: 0, offset: .3 }, { opacity: 1, offset: .35 }, { opacity: 0, offset: .45 }, { opacity: 0, offset: .8 }, { opacity: 1, offset: .85 }, { opacity: 0 }], { duration: 4800 });
      anim(svg.querySelector('.sk-lbg'), [{ opacity: 0 }, { opacity: 0, offset: .7 }, { opacity: 1 }], { duration: 3000, fill: 'forwards' });
    } };
  };
  function wave(b) {
    var d = 'M0 0', x = 0, i;
    function seg(x2, y) { d += ' L' + x2.toFixed(1) + ' ' + y.toFixed(1); }
    for (x = 0; x <= 150; x += 1.5) {
      var y = 0, t = x;
      if (b === 'normal') { var inb = (t > 18 && t < 38) || (t > 78 && t < 96) || (t > 128 && t < 142); y = inb ? Math.sin(t * 1.3) * 9 * Math.sin((t % 20) / 20 * Math.PI) : Math.sin(t * 3) * .6; }
      else if (b === 'tinkle') { y = (Math.round(t) % 9 < 2 ? (Math.round(t) % 2 ? -14 : 12) : Math.sin(t * 2.4) * 3); }
      else if (b === 'low') { y = t > 92 && t < 104 ? Math.sin(t * 1.4) * 4 : Math.sin(t * 3) * .4; }
      else if (b === 'hum') { y = Math.sin(t * .55) * 5 + Math.sin(t * 2.1) * 1.2; }
      else y = Math.sin(t * 3) * .4;
      seg(x, y);
    }
    return d;
  }
  INS.steth = function (sp) {
    var b = sp.bs || 'normal', L = { normal: 'Gurgles every few seconds: normal', tinkle: 'Frequent, high-pitched tinkling: obstruction', low: 'An occasional soft gurgle: reduced', hum: 'A soft continuous hum (venous hum)', quiet: 'Silent: no bruit' }[b];
    var h = '<rect x="0" y="0" width="160" height="112" fill="#0c1a30"/><rect x="5" y="26" width="150" height="54" rx="6" fill="#071224" stroke="#1d3655"/>' +
      '<g stroke="#12304d" stroke-width=".6"><path d="M5 40 H155 M5 53 H155 M5 66 H155 M30 26 V80 M55 26 V80 M80 26 V80 M105 26 V80 M130 26 V80"/></g>' +
      '<path class="sk-tr" d="' + wave(b) + '" transform="translate(5 53)" stroke="#5df2c4" stroke-width="1.4" fill="none" stroke-linejoin="round"/>' +
      '<g transform="translate(16 97)"><circle r="8" fill="#cfd8e3"/><circle r="5.6" fill="#9fb0c2"/><path d="M8 0 Q24 -2 30 8" stroke="#2f3a48" stroke-width="2.2" fill="none"/></g>' + lab(L, 14);
    return { t: b === 'hum' || b === 'quiet' ? 'Stethoscope · bruits and hums' : 'Stethoscope · bowel sounds', svg: h, run: function (svg) { H.trace(svg.querySelector('.sk-tr'), 3200, 100); } };
  };
  INS.rebound = function (sp) {
    var pos = !!sp.pos;
    var h = '<rect x="0" y="0" width="160" height="112" fill="#0c1a30"/><path class="sk-wall" d="M0 70 Q80 64 160 70 L160 112 L0 112Z" fill="' + SKIN + '"/>' +
      '<g class="sk-hp"><path d="M40 40 Q46 30 60 30 L96 30 Q104 30 104 38 L104 46 Q104 54 96 56 L60 58 Q44 58 40 50Z" fill="' + SKIN2 + '" stroke="' + LINE + '" stroke-width="1"/><path d="M66 31 L66 56 M78 31 L78 57 M90 31 L90 56" stroke="' + LINE + '" stroke-width=".6" opacity=".5"/></g>' +
      '<g transform="translate(136 24)"><circle r="14" fill="' + SKIN + '"/><g class="sk-f1"><circle cx="-5" cy="-3" r="1.6" fill="#3a2a1e"/><circle cx="5" cy="-3" r="1.6" fill="#3a2a1e"/><path d="M-5 6 Q0 8 5 6" stroke="#a5484c" stroke-width="1.4" fill="none"/></g>' +
        '<g class="sk-f2" opacity="0"><path d="M-8 -3 L-2 -2 M8 -3 L2 -2" stroke="#3a2a1e" stroke-width="1.5"/><path d="M-9 -8 L-3 -6 M9 -8 L3 -6" stroke="' + HAIR + '" stroke-width="1.4"/><path d="M-6 8 Q0 2 6 8 Q0 10 -6 8Z" fill="#6e2f31"/></g></g>' +
      '<g class="sk-lbg" opacity="0">' + lab(pos ? 'Pain on release: rebound POSITIVE' : 'No pain on release: negative', 104) + '</g>';
    return { t: 'Rebound tenderness · right iliac fossa', svg: h, run: function (svg) {
      var o = { duration: 3000, fill: 'forwards' };
      anim(svg.querySelector('.sk-hp'), [{ transform: 'translate(0,0)', easing: 'ease-in' }, { transform: 'translate(0,16px)', offset: .45 }, { transform: 'translate(0,16px)', offset: .6, easing: 'ease-out' }, { transform: 'translate(0,-10px)', offset: .64 }, { transform: 'translate(0,-10px)' }], o);
      anim(svg.querySelector('.sk-wall'), [{ transform: 'translate(0,0)' }, { transform: 'translate(0,8px)', offset: .45 }, { transform: 'translate(0,8px)', offset: .6 }, { transform: 'translate(0,0)', offset: .66 }, { transform: 'translate(0,0)' }], o);
      if (pos) { anim(svg.querySelector('.sk-f2'), [{ opacity: 0 }, { opacity: 0, offset: .62 }, { opacity: 1, offset: .66 }, { opacity: 1 }], o); anim(svg.querySelector('.sk-f1'), [{ opacity: 1 }, { opacity: 1, offset: .62 }, { opacity: 0, offset: .66 }, { opacity: 0 }], o); }
      anim(svg.querySelector('.sk-lbg'), [{ opacity: 0 }, { opacity: 0, offset: .7 }, { opacity: 1 }], o);
    } };
  };
  INS.hernia = function (sp) {
    var lx = sp.lump === 'L' ? 112 : 48;
    var h = '<rect x="0" y="0" width="160" height="112" fill="#0c1a30"/><path d="M14 0 L146 0 Q150 50 136 112 L24 112 Q10 50 14 0Z" fill="' + SKIN + '"/>' +
      '<g stroke="' + LINE + '" fill="none" stroke-width="1.2" opacity=".45"><path d="M26 34 Q44 58 70 80"/><path d="M134 34 Q116 58 90 80"/></g><ellipse cx="80" cy="12" rx="3" ry="3.6" fill="' + SKIN3 + '"/>' +
      '<path d="M60 92 L100 92 L96 84 Q80 82 64 84Z" fill="' + HAIR + '" opacity=".6"/><rect x="0" y="96" width="160" height="16" fill="#2f3748"/>' +
      (sp.lump ? '<g><ellipse cx="' + lx + '" cy="66" rx="14" ry="10" fill="url(#skHnL)"/><ellipse cx="' + lx + '" cy="66" rx="14" ry="10" fill="#d36f62" opacity=".3"/></g><defs><radialGradient id="skHnL" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#f3c3a1"/><stop offset="1" stop-color="' + SKIN3 + '"/></radialGradient></defs>'
        : '<g class="sk-imp" opacity="0"><ellipse cx="48" cy="62" rx="7" ry="5" fill="' + SKIN2 + '"/></g>') +
      '<text class="sk-cg" x="80" y="40" text-anchor="middle" font-size="11" font-weight="800" fill="#ffd76a" opacity="0">cough!</text>' +
      '<g class="sk-lbg" opacity="0">' + lab(sp.lump ? 'Tense lump, no cough impulse: obstructed' : 'No cough impulse at any orifice', 30) + '</g>';
    return { t: 'Hernia orifices · standing, cough', svg: h, run: function (svg) {
      var o = { duration: 1500, iterations: 2 };
      anim(svg.querySelector('.sk-cg'), [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 0, offset: .45 }, { opacity: 0 }], o);
      anim(svg.querySelector('path'), [{ transform: 'translate(0,0)' }, { transform: 'translate(0,-2px)', offset: .2 }, { transform: 'translate(0,0)', offset: .35 }], o);
      anim(svg.querySelector('.sk-lbg'), [{ opacity: 0 }, { opacity: 0, offset: .6 }, { opacity: 1 }], { duration: 3000, fill: 'forwards' });
    } };
  };
  INS.vein = function (sp) {
    var h = '<rect x="0" y="0" width="160" height="112" fill="' + SKIN + '"/><path d="M80 0 Q74 30 80 56 Q86 82 80 112" stroke="#4e76a6" stroke-width="9" fill="none" opacity=".85"/>' +
      '<path class="sk-ve" d="M80 34 Q77 45 80 56 Q83 67 80 78" stroke="' + SKIN + '" stroke-width="10" fill="none" opacity="0"/>' +
      '<path class="sk-vf" d="M80 78 Q83 67 80 56 Q77 45 80 34" stroke="#4e76a6" stroke-width="9" fill="none" opacity=".85" stroke-dasharray="48" stroke-dashoffset="48"/>' +
      '<g class="sk-f1"><ellipse cx="80" cy="56" rx="9" ry="12" fill="' + SKIN2 + '" stroke="' + LINE + '" stroke-width="1"/></g><g class="sk-f2"><ellipse cx="80" cy="56" rx="9" ry="12" fill="' + SKIN2 + '" stroke="' + LINE + '" stroke-width="1"/></g>' +
      '<g class="sk-ar" opacity="0"><path d="M100 76 L100 40 M94 46 L100 38 L106 46" stroke="#ffd76a" stroke-width="2" fill="none"/></g>' +
      '<text x="6" y="10" font-size="6.5" fill="#16324a" font-weight="700">above the umbilicus</text>' +
      '<g class="sk-lbg" opacity="0">' + lab('Refills from below: flow away from the umbilicus', 106) + '</g>';
    return { t: 'Dilated vein · direction of filling', svg: h, run: function (svg) {
      var o = { duration: 4200, fill: 'forwards', easing: 'ease-in-out' };
      anim(svg.querySelector('.sk-f1'), [{ transform: 'translate(0,0)' }, { transform: 'translate(0,0)', offset: .15 }, { transform: 'translate(0,-22px)', offset: .4 }, { transform: 'translate(0,-22px)' }], o);
      anim(svg.querySelector('.sk-f2'), [{ transform: 'translate(0,0)', opacity: 1 }, { transform: 'translate(0,0)', offset: .15 }, { transform: 'translate(0,22px)', opacity: 1, offset: .4 }, { transform: 'translate(0,22px)', opacity: 1, offset: .55 }, { transform: 'translate(14px,30px)', opacity: 0, offset: .65 }, { transform: 'translate(14px,30px)', opacity: 0 }], o);
      anim(svg.querySelector('.sk-ve'), [{ opacity: 0 }, { opacity: 0, offset: .2 }, { opacity: .95, offset: .4 }, { opacity: .95 }], o);
      anim(svg.querySelector('.sk-vf'), [{ strokeDashoffset: 48 }, { strokeDashoffset: 48, offset: .6 }, { strokeDashoffset: 0, offset: .9 }, { strokeDashoffset: 0 }], o);
      anim(svg.querySelector('.sk-ar'), [{ opacity: 0 }, { opacity: 0, offset: .65 }, { opacity: 1 }], o);
      anim(svg.querySelector('.sk-lbg'), [{ opacity: 0 }, { opacity: 0, offset: .85 }, { opacity: 1 }], o);
    } };
  };
})();
