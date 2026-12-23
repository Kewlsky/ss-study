/* GIT Study (v3.1 Nexus) — Jarvis Skill lab: the neurological examination stations.
   The checklists keep the wording of the Clinical Skill Lab handout (Third Year, CNS course): mental state, cranial nerves, motor, sensory, gait.
   The live patient's findings, the abnormal patients, the "how to do it" tips and the viva answers are standard medicine written for practice:
   drafts, check them with your skill lab tutor before sharing.
   Each station: conduct (10) + items (60) are marked; the engine (jx-skill.js) adds findings (15) and a viva (15).
   Actions: what you do to the patient (a tool on a body part, or something you say). r(P, s, X, reg) is the live response:
   P = the patient (flags), s = side ('R' / 'L' / ''), X = what has happened so far, reg = the body part touched. */
(function () {
  'use strict';
  function sd(s) { return s === 'R' ? 'right' : s === 'L' ? 'left' : ''; }
  function op(s) { return s === 'R' ? 'L' : 'R'; }
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  var DIVS = { forehead: 'V1 (ophthalmic)', cheek: 'V2 (maxillary)', jaw: 'V3 (mandibular)' };
  var REGN = { hand: 'hand', finger: 'index finger', forearm: 'forearm', wrist: 'radial styloid', elbow: 'elbow', arm: 'upper arm', shoulder: 'clavicle', chest: 'chest (T4)',
    abdomen: 'abdomen (T10)', hip: 'iliac crest', ithigh: 'inner thigh', thigh: 'thigh', knee: 'knee', shin: 'shin', ankle: 'medial malleolus', foot: 'foot', toe: 'big toe' };
  var UPPER = { hand: 1, finger: 1, forearm: 1, wrist: 1, elbow: 1, arm: 1, shoulder: 1 }, LOWER = { thigh: 1, knee: 1, shin: 1, ankle: 1, foot: 1, toe: 1, ithigh: 1, hip: 1 };
  var DISTAL = { hand: 1, finger: 1, foot: 1, toe: 1, ankle: 1, wrist: 1 };

  var TOOLS = {   // [name, what it is for]
    look: ['Look', 'Inspect'], say: ['Say', 'Talk to the patient'], hands: ['Your hands', 'Tone, power, pressure, joint position'], finger: ['Your finger', 'Fields, eye movements, coordination'],
    cotton: ['Cotton wool', 'Light touch, corneal reflex'], pin: ['Neurotip', 'Pain (pinprick)'], hot: ['Warm tube 45 °C', 'Temperature'], cold: ['Cold tube 10 °C', 'Temperature'],
    f128: ['Fork 128 Hz', 'Vibration'], f512: ['Fork 512 Hz', 'Rinne and Weber'], hammer: ['Reflex hammer', 'Tendon reflexes, jaw jerk'], stick: ['Orange stick', 'Plantar, abdominal, cremasteric'],
    torch: ['Pen torch', 'Pupils, palate'], snellen: ['Snellen chart', 'Visual acuity'], scope: ['Ophthalmoscope', 'Fundus'], coffee: ['Coffee', 'Smell'], salt: ['Salt / vinegar', 'Taste'],
    depr: ['Tongue depressor', 'Gag reflex'], coin: ['Coin / key', 'Stereognosis'], pen: ['Pen', 'Graphaesthesia, writing']
  };

  function A(id, sec, n, tool, reg, kw, it, r, o) {   // an action
    var a = { id: id, sec: sec, n: n, tool: tool, reg: reg || [], kw: kw, it: it || [], r: r };
    if (o) for (var k in o) a[k] = o[k];
    return a;
  }
  function I(id, sec, t, m, how, need) { return { id: id, sec: sec, t: t, m: m, how: how || '', need: need || 1 }; }   // a checklist item
  var SAY_OK = ['Okay, doctor.', 'Sure, go ahead.', 'Alright.', 'Okay.'];
  function ok() { return SAY_OK[Math.floor(Math.random() * SAY_OK.length)]; }

  /* common: explaining, exposing, thanking, eyes shut / open (every station) */
  function common(o) {
    var acts = [
      A('explain', 'Start', 'Introduce yourself and explain the procedure', 'say', [], /(explain|consent|introduc|my name is|i am (a |the )?(doctor|student)|im (a |the )?(doctor|student)|(i am going to|i will|ill|i would like to|id like to|i want to|im going to|going to|let me|can i|we will|were going to) (examine|test|check|assess|do an? |ask)|permission|is that (ok|okay|alright)|may i)/,
        ['explain'], function () { return { say: 'Okay, doctor. Go ahead.', see: 'The patient understands and agrees.', face: 'nod' }; }),
      A('thank', 'End', 'Thank the patient and help them cover up', 'say', [], /(thank|thats all|we are done|were done|finished|you can (get dressed|cover)|cover (you|yourself) up|get dressed)/, ['thank'],
        function () { return { say: 'Thank you, doctor.', see: 'Station done. Press Finish when you are ready.' }; }),
      A('close', '', 'Ask the patient to close their eyes', 'say', [], /(close|shut) (your|both|the)? ?eyes(?! (tight|tightly|hard|strongly|and dont let))|eyes (closed|shut)(?! tight)|keep (your|them|both) eyes (closed|shut)/, [],
        function (P, s, X) { X.closed = true; return { say: ok(), see: 'Eyes closed.', face: 'close', closed: true }; }, { noside: 1 }),
      A('open', '', 'Ask the patient to open their eyes', 'say', [], /open (your|both|the)? ?eyes|eyes open(?! ing)/, [],
        function (P, s, X) { X.closed = false; if (X.shut) { X.cover = null; X.shut = false; } return { see: 'Eyes open.', face: 'rest', closed: false }; }, { noside: 1 })
    ];
    if (o.expose) acts.push(A('expose', 'Start', 'Expose the limbs and trunk', 'say', [], /(expose|undress|remove (your|the) (clothes|shirt|top|trousers)|take off (your )?(shirt|top|clothes|trousers)|roll up (your )?(sleeves|trousers)|uncover|shorts|gown)/, ['expose'],
      function (P, s, X) { X.exposed = true; return { say: 'Okay.', see: 'Upper and lower limbs and most of the trunk are exposed (shorts and vest, a sheet for privacy).', body: 'expose' }; }));
    return acts;
  }

  /* ============ 1. Cranial nerves ============ */
  function CN() {
    var items = [
      I('cn1-air', 'I', 'Insured the patient\'s air passage (each nostril clear)', 1, 'Press one nostril closed and ask them to sniff through the other; repeat on the other side.'),
      I('cn1-eyes', 'I', 'Closed both eyes', 1, 'Eyes closed, so they smell rather than see the coffee.'),
      I('cn1-mat', 'I', 'Used non-pungent material (coffee)', 1, 'Coffee, soap or peppermint. Not ammonia: it stings the trigeminal nerve, not smell.'),
      I('cn1-sniff', 'I', 'Ordered the patient to sniff (each nostril)', 1, 'Block the other nostril, hold it under the open one, ask: sniff, what is it?', 2),
      I('cn2-acuity', 'II', 'Visual acuity: Snellen\'s chart (counting fingers, perception of light)', 3, 'Each eye on its own, other eye covered, with their glasses. Snellen at 6 m, record 6/x. Can\'t read the top letter? Count fingers, then hand movements, then perception of light.', 2),
      I('cn2-dist', 'II', 'Visual fields: distance 1 metre (sit opposite, eyes level)', 1, 'Sit about 1 m opposite, eyes at the same level, so your field is the reference.'),
      I('cn2-cover', 'II', 'Covered the non-tested eye', 2, 'Patient covers one eye; you close your opposite eye (their right eye looks into your left).'),
      I('cn2-dir', 'II', 'Used index finger in nasal, temporal, upwards and downwards directions', 2, 'Bring a wiggling finger in from outside, midway between you, in each direction: "Say now when you see it."', 2),
      I('cn2-fundus', 'II', 'Fundus: disc (margin, colour, shape, cup:disc), vessels, background, macula', 3, 'Dim room. Right eye: your right hand, your right eye. Red reflex first, then follow a vessel to the disc. Disc: pink, sharp margin, cup:disc about 0.3. Macula: two disc widths temporal to the disc.', 2),
      I('cn2-plr', 'II', 'Pupillary light reflex (direct and consensual)', 2, 'Patient looks far away. Bring the torch in from the side to one eye: that pupil constricts (direct), so does the other (consensual). Then the other eye.', 2),
      I('cn2-conv', 'II', 'Convergence (accommodation) reflex', 1, 'Look far away, then at your finger brought to 10–15 cm from the nose: eyes turn in, pupils constrict.'),
      I('eom-lid', 'III, IV, VI', 'Opening of the eyelid (look for ptosis), eye position', 1, 'Look at the lids and the resting position of the eyes before you move them.'),
      I('eom-6', 'III, IV, VI', 'Cardinal directions of gaze: eye movement in 6 directions (H pattern)', 4, 'Finger about 50 cm away. "Keep your head still and follow my finger." Draw a big H, pause at each end.'),
      I('eom-diplo', 'III, IV, VI', 'Asked about double vision', 2, '"Tell me if you see two of my finger." Double vision is worst looking toward the weak muscle.'),
      I('eom-nyst', 'III, IV, VI', 'Nystagmus at the ends of gaze; oculocephalic reflex (doll\'s eye, in coma)', 1, 'Hold the finger at the ends for a few seconds (a beat or two at the extreme is normal). Doll\'s eye: in a comatose patient, turn the head; the eyes move the other way if the brainstem is intact.'),
      I('v-clench', 'V', 'Close the jaw against resistance (temporalis and masseter)', 2, '"Clench your teeth." Feel masseter and temporalis on both sides together: compare bulk.'),
      I('v-open', 'V', 'Open the mouth against resistance', 1, 'Hand under the chin: "Open, don\'t let me close it." The jaw deviates toward a weak side.'),
      I('v-side', 'V', 'Moved the jaw to the contralateral side (pterygoid)', 1, '"Move your jaw to the side against my hand." Both directions.'),
      I('v-lt', 'V', 'Facial sensation: V1, V2 and V3 (touch), both sides', 3, 'Eyes closed. Dab cotton on forehead, cheek and jaw on one side, then the same spot on the other: "Does it feel the same?"', 6),
      I('v-pp', 'V', 'Facial sensation: pain (pinprick) and temperature', 1, 'Neurotip on the same three areas, both sides: "Sharp or blunt?" Then the warm and cold tubes: "Warm or cold?"', 2),
      I('v-corn', 'V', 'Corneal blink reflex (afferent V1, efferent VII)', 1, 'Patient looks up and away. A wisp of cotton touches the edge of the cornea from the side (not the white sclera). Both eyes blink.', 2),
      I('v-jj', 'V', 'Jaw jerk reflex', 1, 'Mouth slightly open, your finger on the chin, tap your finger. Normal: absent or a slight jerk. Brisk in bilateral UMN lesions.'),
      I('vii-up1', 'VII', 'Upper face: look upwards and wrinkle the forehead', 1, '"Raise your eyebrows / look up at the ceiling." Watch the forehead wrinkles on both sides.'),
      I('vii-up2', 'VII', 'Upper face: close the eyelids tightly', 1.5, '"Screw your eyes shut, don\'t let me open them." Try to open them gently.'),
      I('vii-lo1', 'VII', 'Lower face: frown', 1, '"Frown at me."'),
      I('vii-lo2', 'VII', 'Lower face: show the teeth', 1, '"Show me your teeth / big smile." Compare the mouth corners and nasolabial folds.'),
      I('vii-lo3', 'VII', 'Lower face: purse the lips', 1, '"Whistle / purse your lips."'),
      I('vii-lo4', 'VII', 'Lower face: blow the cheeks out', 1, '"Blow your cheeks out." Press gently on each: air escapes on a weak side.'),
      I('vii-sens', 'VII', 'General sensation to the concha of the ear (and a small part of the scalp)', 0.5, 'Light touch on the concha of the ear, both sides.'),
      I('vii-taste', 'VII', 'Taste, anterior 2/3 of the tongue (salt, vinegar), eyes closed', 1, 'Tongue out, eyes closed, a little salt on one side of the front of the tongue: "What taste?" Rinse between sides.'),
      I('viii-voice', 'VIII', 'Voice test: masked the untested ear, whispered at 50 cm, patient repeats', 1.5, 'Rub the tragus of the other ear to mask it, whisper a number at about 50 cm, ask them to repeat it. Then the other ear.', 2),
      I('viii-rinne', 'VIII', 'Rinne test with a 512 Hz fork (air vs bone conduction)', 2, 'Strike the 512 Hz fork, base on the mastoid. When they stop hearing it, hold the prongs by the ear canal: still heard = AC > BC (normal, "Rinne positive"). BC > AC = conductive loss on that side.', 2),
      I('viii-weber', 'VIII', 'Weber test (conductive vs sensorineural)', 1.5, 'Base of the 512 Hz fork on the middle of the forehead: "Where do you hear it?" Normal: in the middle. Conductive loss: louder in the bad ear. Sensorineural: louder in the good ear.'),
      I('viii-vor', 'VIII', 'Vestibulo-ocular reflex ("COWS" for nystagmus): mentioned', 1, 'Caloric test, done by ENT: cold water gives nystagmus beating to the Opposite side, warm to the Same side (COWS).'),
      I('x-aah', 'IX, X', 'Say "Aah": palate elevates symmetrically (uvula central)', 2, 'Torch in the mouth, "Say aah." The uvula is pulled toward the healthy side, away from a weak side.'),
      I('x-swal', 'IX, X', 'Swallowing and voice (pharyngeal muscles)', 1, 'A sip of water; listen to the voice and ask them to cough.'),
      I('x-gag', 'IX, X', 'Gag reflex (afferent IX, efferent X)', 1, 'Explain first; touch the back of the tongue or tonsil area with a tongue depressor. Often just mentioned in the exam.'),
      I('ix-taste', 'IX, X', 'Mentioned: taste posterior 1/3 (IX), taste from the epiglottis and pharynx and sensation of the ear canal and back of the ear (X)', 1, 'Rarely tested at the bedside: say you would test them.'),
      I('xi-trap', 'XI', 'Shrug the shoulders against resistance (trapezius)', 1, 'Hands on both shoulders: "Shrug, push up against me."'),
      I('xi-scm', 'XI', 'Turn the head both ways against resistance (sternocleidomastoid)', 1, 'Hand on the side of the chin: "Turn your head against my hand." The LEFT sternocleidomastoid turns the head to the RIGHT.', 2),
      I('xii-rest', 'XII', 'Tongue at rest in the mouth: wasting and fasciculations', 1, 'Look at the tongue lying in the floor of the mouth first: fasciculations show at rest.'),
      I('xii-out', 'XII', 'Protrude the tongue (deviation)', 1, '"Stick out your tongue." It points toward a weak side.'),
      I('xii-move', 'XII', 'Tongue movements side to side', 1, '"Move it side to side / push into your cheek."')
    ];
    var conduct = [I('explain', 'Conduct', 'Explained the procedure to the patient', 5, 'Name, role, what you will do, consent. Explain each step as you go.'),
      I('compare', 'Conduct', 'Compared right and left', 3, 'Every paired test on both sides, one straight after the other.'),
      I('thank', 'Conduct', 'Thanked the patient', 2, 'Thank them and summarise what you found.')];
    var acts = common({}).concat([
      A('cn1-air', 'I', 'Check each nostril is clear', 'look', ['nose'], /(air ?passage|nostrils?|nasal passages?|nose).*(clear|patent|block|check|open|sniff)|(check|test|assess|look at).{0,20}(air ?passage|nostrils?|nasal|nose)|patency|^(now )?sniff( in| hard| through (your nose|it|this one|the other( one)?|the open one))?$|sniff (in )?through (the )?(other|open)/, ['cn1-air'],
        function (P, s, X) { return { see: X.nos ? 'Sniffs through the ' + sd(op(X.nos)) + ' nostril with the ' + sd(X.nos) + ' one blocked: air moves freely.' : 'Both nostrils are clear when tested one at a time.', face: 'sniff' }; }, { noside: 1 }),
      A('cn1-smell', 'I', 'Coffee under one nostril (other blocked): what is it?', 'coffee', ['nose'], /(coffee|smell|odou?r|olfact|peppermint|soap|scent)/, ['cn1-mat', 'cn1-sniff'],
        function (P, s, X) {
          if (X.nos && X.nos === s) return { say: 'I can\'t smell anything, doctor. That side is blocked.', see: 'You held it under the ' + sd(s) + ' nostril, the one their finger is closing.', face: 'sniff', warn: 'Hold it under the open nostril: the patient is blocking the ' + sd(s) + ' one.', nocredit: 1 };
          var r = { say: 'Mm… that\'s coffee.', see: 'Names coffee' + (s ? ' with the ' + sd(s) + ' nostril' + (X.nos ? ' (the ' + sd(X.nos) + ' one blocked).' : '.') : '.'), face: 'sniff', it: X.closed ? ['cn1-eyes'] : [] };
          if (!X.closed) r.warn = 'Their eyes were open: they could see the coffee. Ask them to close their eyes first.';
          if (!X.nos) r.warn = (r.warn ? r.warn + ' ' : '') + 'Ask them to block the other nostril first, so each side is tested on its own.';
          return r;
        }, { sided: 1, sideWord: 'nostril' }),
      A('cn2-acuity', 'II', 'Visual acuity: Snellen chart, one eye at a time', 'snellen', ['eye'], /(snellen|acuity|read (the|this|that) (chart|letters|line)|count(ing)? (my )?fingers|perception of light|how (well|far) can you see)/, ['cn2-acuity'],
        function (P, s, X) { var a = (P.acu && P.acu[s]) || '6/6', it = [], w = '';
          if (X.cover && X.cover !== s) it.push('cn2-cover'); else w = X.cover === s ? 'The patient is ' + (X.shut ? 'closing' : 'covering') + ' the eye you are testing. Cover the other one.' : 'Cover the other eye first, so each eye is tested on its own.';
          return { it: it, warn: w, say: a === '6/6' ? 'E… F P… T O Z… L P E D… P E C F D… E D F C Z P…' : 'I can only read the big letters.', see: (s ? cap(sd(s)) + ' eye' + (X.cover && X.cover !== s ? ' (' + sd(X.cover) + ' ' + (X.shut ? 'closed' : 'covered') + ')' : '') + ': ' : '') + a + '.', inset: { k: 'snellen', line: a === '6/6' ? 7 : 3 } }; }, { sided: 1, sideWord: 'eye' }),
      A('cn2-sit', 'II', 'Sit 1 m opposite the patient, eyes level', 'say', [], /(sit|seat|position).{0,30}(1|one|a) ?(m|metre|meter)|arms length|(opposite|facing) (me|each other|the patient|you)|eye level|same level/, ['cn2-dist'],
        function (P, s, X) { X.sit = true; return { say: 'Here?', see: 'You sit 1 m opposite, eyes level.' }; }),
      A('cn2-cover', 'II', 'Ask the patient to cover one eye', 'say', [], /cover (your|one|the|their)? ?(right|left|other|one|non ?tested|untested)? ?eye/, [],
        function (P, s, X) { X.cover = s || 'R'; return { say: ok(), see: 'The patient covers their ' + sd(X.cover) + ' eye with their hand.', face: 'cover' + X.cover }; }, { sided: 1, sideWord: 'eye', oneSide: 1 }),
      A('cn2-shut', 'II', 'Ask the patient to close one eye', 'say', [], /(close|shut) (your |one |the |their )?(right |left |other |one |non ?tested |untested )?eye\b(?! ?(tight|lid))|(keep|hold) (your |one |the )?(right |left |other |one )?eye (closed|shut)|one eye (closed|shut)/, [],
        function (P, s, X) { X.cover = s || 'R'; X.shut = true; return { say: ok(), see: 'The patient closes their ' + sd(X.cover) + ' eye and keeps it shut.' }; }, { sided: 1, sideWord: 'eye', oneSide: 1 }),
      A('cn2-uncover', '', 'Let go: uncover the eye, take the finger off the nostril', 'say', [], /uncover|put (your |the )?hands? (down|away)|(take|move) (your |the )?(hand|finger)s? (away|off|down)|hands? down|stop (covering|blocking)|let go|release (your |the )?(nose|nostril|eye)|open (your |the )?(right |left |other )?eye\b|unblock|you can relax/, [],
        function (P, s, X) { var had = X.cover || X.nos; X.cover = null; X.shut = false; X.nos = null; return had ? { say: ok(), see: 'The patient lets go.' } : { say: 'I\'m not holding anything, doctor.' }; }, { noside: 1 }),
      A('cn1-block', 'I', 'Ask the patient to block one nostril', 'say', [], /(block|close|press( on)?|pinch|occlude|cover|hold) (off )?(your |one |the |their )?(right |left |other |one )?nostril\b(?!s)|nostril (blocked|closed)|finger on (your |one |the )?(right |left |other )?nostril/, [],
        function (P, s, X) { X.nos = s || 'R'; return { say: ok(), see: 'The patient presses a finger on their ' + sd(X.nos) + ' nostril, closing it.' }; }, { sided: 1, sideWord: 'nostril', oneSide: 1 }),
      A('cn2-fields', 'II', 'Visual fields: finger from nasal, temporal, up and down', 'finger', ['eye'], /(visual )?fields?|confrontation|peripheral vision|(nasal|temporal).{0,20}(finger|direction)|say now when you see/, ['cn2-dir'],
        function (P, s, X) {
          var r = { say: 'Now… now… now… now.', see: 'Full field in all four directions in the ' + sd(s) + ' eye.', it: [], face: 'fields' + s, inset: { k: 'vfield', s: s, after: 5900 } };
          if (X.cover && X.cover !== s) r.it.push('cn2-cover');
          else r.warn = X.cover === s ? 'They covered the eye you are testing. Cover the other one.' : 'Cover the other eye first: with both eyes open, one eye fills in the other\'s gap.';
          if (!X.sit) r.warn = (r.warn ? r.warn + ' ' : '') + 'Sit 1 m opposite at eye level so your own field is the reference.';
          return r;
        }, { sided: 1, sideWord: 'eye' }),
      A('cn2-fundus', 'II', 'Fundus with the ophthalmoscope', 'scope', ['eye'], /fund(us|oscop)|ophthalmoscop|optic dis[ck]|red reflex|retina/, ['cn2-fundus'],
        function (P, s) { return { see: (s ? cap(sd(s)) + ' fundus: ' : '') + 'red reflex present; disc pink with a sharp margin, cup:disc about 0.3; normal vessels; clear background; macula two disc widths temporal to the disc.', inset: { k: 'fundus' } }; }, { sided: 1, sideWord: 'eye' }),
      A('cn2-plr', 'II', 'Pupillary light reflex: torch from the side', 'torch', ['eye'], /(light|torch).{0,25}(reflex|react|pupil|eye)|pupil(lary)?.{0,15}(reflex|react|light)|direct and consensual|shine (a |the|my )?(light|torch)/, ['cn2-plr'],
        function (P, s) {
          var bad = P.eye && P.eye.n === 3 ? P.eye.s : '', o = op(s), cR = bad !== 'R', cL = bad !== 'L';
          var txt = 'Light in the ' + sd(s) + ' eye: ' + (s === 'R' ? (cR ? 'right pupil constricts (direct)' : 'right pupil stays large (no direct)') + ', ' + (cL ? 'left constricts (consensual)' : 'left stays large (no consensual)')
            : (cL ? 'left pupil constricts (direct)' : 'left pupil stays large (no direct)') + ', ' + (cR ? 'right constricts (consensual)' : 'right stays large (no consensual)')) + '.';
          return { see: txt, inset: { k: 'pupil', lit: s, R: cR, L: cL, big: bad } };
        }, { sided: 1, sideWord: 'eye' }),
      A('cn2-accom', 'II', 'Accommodation: look far, then at your finger near the nose', 'finger', ['nose'], /(accommodat|converg|near (reflex|point)|look at my finger.{0,20}(near|close|nose)|bring.{0,20}finger.{0,20}nose|look far.{0,30}finger)/, ['cn2-conv'],
        function (P) { var b = P.eye && P.eye.n === 3 ? P.eye.s : ''; return { see: b ? 'The left eye turns in and its pupil constricts; the ' + sd(b) + ' eye doesn\'t turn in and its pupil stays large.'.replace('The left', b === 'L' ? 'The right' : 'The left') : 'Both eyes turn in and both pupils constrict.', face: 'converge' }; }),
      A('eom-look', 'III, IV, VI', 'Look at the eyelids and the eye position', 'look', ['eye'], /(look at|inspect|observe|check).{0,20}(eyes?|eyelids?|lids?|eye position)|ptosis|squint|droop/, ['eom-lid'],
        function (P) {
          var e = P.eye;
          return { see: e && e.n === 3 ? 'Right ptosis: the right lid covers most of the eye. Lifted, the right eye rests down and out with a large pupil.'.replace(/right/g, sd(e.s)).replace('Right', cap(sd(e.s)))
            : e && e.n === 6 ? 'No ptosis. The ' + sd(e.s) + ' eye sits slightly turned in (a small convergent squint).' : P.vii && P.vii.t === 'lmn' ? 'No ptosis. The ' + sd(P.vii.s) + ' eye looks wider: the lower lid sags and the blink is weak.' : 'No ptosis; both eyes central, no squint.', face: 'rest' };
        }),
      A('eom-h', 'III, IV, VI', 'Eye movements: follow my finger in an H', 'finger', ['eye', 'face'], /(follow (my|the) finger|eye movements?|\bh (pattern|shape|test)|cardinal|six directions|6 directions|move your eyes|extra ?ocular|ocular movements?)/, ['eom-6'],
        function (P) {
          var e = P.eye, t = 'Full eye movements in all 6 directions; the eyes move together.';
          if (e && e.n === 6) t = 'The ' + sd(e.s) + ' eye won\'t move out past the middle when looking ' + sd(e.s) + '; everything else is full.';
          if (e && e.n === 3) t = 'The ' + sd(e.s) + ' eye only moves out; it can\'t move in, up or fully down. The other eye is full.';
          return { see: t, face: 'hpattern', say: e ? (e.n === 6 && 'Oh, I see two of your finger now.') || 'It\'s double, doctor.' : '' };
        }, { noside: 1 }),
      A('eom-dip', 'III, IV, VI', 'Ask about double vision', 'say', [], /(double|diplopia|two of (me|my finger|them)|see two|seeing two)/, ['eom-diplo'],
        function (P) {
          var e = P.eye;
          return { say: !e ? 'No, just one finger.' : e.n === 6 ? 'Yes: when I look to my ' + sd(e.s) + ', I see two, side by side.' : 'Yes, doctor, it\'s double everywhere, worse when I look to the ' + sd(op(e.s)) + '.' };
        }),
      A('eom-nyst', 'III, IV, VI', 'Hold at the ends of gaze: nystagmus?', 'look', ['eye'], /nystagmus|hold (it|the finger|at the end)|end(s)? of gaze|jerk(ing|y)? (eye|movement)/, ['eom-nyst'],
        function () { return { see: 'No nystagmus at the ends of gaze.', face: 'nyst' }; }),
      A('v-clench', 'V', 'Clench your teeth (feel masseter and temporalis)', 'say', ['jaw'], /(clench|bite|grit).{0,15}(teeth|jaw|down)|feel.{0,10}(masseter|temporalis)|masseter|temporalis|close (your )?jaw/, ['v-clench'],
        function (P) { return { say: ok(), see: P.vm ? 'Masseter and temporalis are thin and weak on the ' + sd(P.vm) + '.' : 'Masseter and temporalis bulk up equally on both sides.', face: 'clench' }; }),
      A('v-open', 'V', 'Open your mouth against my hand', 'say', ['jaw'], /open.{0,15}(mouth|jaw).{0,25}(resist|against|dont let|stop me|push)|open (your )?(mouth|jaw) against|(resist|against).{0,10}open/, ['v-open'],
        function (P) { return { say: ok(), see: P.vm ? 'The jaw deviates to the ' + sd(P.vm) + ' as it opens.' : 'Opens strongly; the jaw stays in the midline.', face: 'openr' }; }),
      A('v-side', 'V', 'Move your jaw to the side against my hand', 'say', ['jaw'], /(move|push|slide).{0,10}(your )?jaw.{0,15}(side|left|right)|side to side.{0,10}jaw|jaw.{0,10}side to side|pterygoid/, ['v-side'],
        function () { return { say: ok(), see: 'Strong both ways.', face: 'jawside' }; }),
      A('v-touch', 'V', 'Cotton: forehead (V1), cheek (V2), jaw (V3)', 'cotton', ['forehead', 'cheek', 'jaw'], /(cotton|light touch|touch|dab|feel (this|that)|facial sensation|sensation).{0,30}(forehead|cheek|jaw|chin|face|v1|v2|v3|ophthalmic|maxillary|mandibular|division)|facial sensation/, ['v-lt'],
        function (P, s, X, reg) {
          var lost = P.vs === s, r = { say: lost ? 'No… I can\'t feel that.' : 'Yes, I feel it.', see: cap(sd(s)) + ' ' + reg + ' (' + DIVS[reg] + '): ' + (lost ? 'not felt.' : 'felt.'), touch: reg + s, map: { reg: reg, s: s, v: lost ? 'lost' : 'ok' } };
          if (!X.closed) r.warn = 'Eyes open: they can see you coming. Ask them to close their eyes.';
          return r;
        }, { sided: 1, regs: 1 }),
      A('v-pin', 'V', 'Neurotip on the face: sharp or blunt?', 'pin', ['forehead', 'cheek', 'jaw'], /(pin|neurotip|sharp|prick|pain).{0,30}(face|forehead|cheek|jaw|chin|v1|v2|v3)|(face|forehead|cheek|jaw).{0,20}(sharp|pin|prick)/, ['v-pp'],
        function (P, s, X, reg) { var lost = P.vs === s; return { say: lost ? 'Blunt? I hardly feel it.' : 'Sharp.', see: cap(sd(s)) + ' ' + reg + ': ' + (lost ? 'pinprick not felt.' : 'sharp.'), touch: reg + s, map: { reg: reg, s: s, v: lost ? 'lost' : 'ok' } }; }, { sided: 1, regs: 1 }),
      A('v-temp', 'V', 'Warm or cold tube on the face', 'hot', ['forehead', 'cheek', 'jaw'], /(warm|hot|cold|temperature|tubes?).{0,30}(face|forehead|cheek|jaw|chin)|(face|forehead|cheek|jaw).{0,20}(warm|hot|cold|temperature)/, ['v-pp'],
        function (P, s, X, reg) { var cold = X.tool === 'cold' || /cold/.test(X.text || ''), lost = P.vs === s; return { say: lost ? 'I can\'t tell.' : cold ? 'Cold.' : 'Warm.', see: cap(sd(s)) + ' ' + reg + ': ' + (lost ? 'temperature not felt.' : (cold ? 'cold' : 'warm') + ' felt.'), touch: reg + s, map: { reg: reg, s: s, v: lost ? 'lost' : 'ok' } }; }, { sided: 1, regs: 1, tools2: ['cold'] }),
      A('v-corneal', 'V', 'Corneal reflex: cotton to the edge of the cornea', 'cotton', ['eye'], /cornea|corneal|blink reflex/, ['v-corn'],
        function (P, s) {
          var aff = P.vs === s, effL = P.vii && P.vii.t === 'lmn' ? P.vii.s : '';
          var bR = !aff && effL !== 'R', bL = !aff && effL !== 'L';
          var t = aff ? 'Touching the ' + sd(s) + ' cornea: no blink in either eye (afferent V1 lost).' : 'Touching the ' + sd(s) + ' cornea: ' + (bR && bL ? 'both eyes blink.' : (bR ? 'the right eye blinks, the left doesn\'t close' : 'the left eye blinks, the right doesn\'t close') + ' (efferent VII).');
          return { see: t, face: 'blink', blink: { R: bR, L: bL }, touch: 'eye' + s };
        }, { sided: 1, sideWord: 'cornea' }),
      A('v-jaw', 'V', 'Jaw jerk: tap your finger on the chin', 'hammer', ['jaw'], /jaw (jerk|reflex)|tap.{0,15}chin|chin.{0,10}(tap|reflex)/, ['v-jj'],
        function () { return { see: 'A slight jaw closure: normal (absent or minimal).', face: 'jawjerk' }; }, { noside: 1 }),
      A('vii-brow', 'VII', 'Raise your eyebrows / wrinkle your forehead', 'say', ['forehead'], /(raise|lift|move).{0,10}(your )?(eye ?brows?|brows)|wrinkle.{0,10}forehead|look up(wards)?.{0,25}(ceiling|forehead|wrinkle)|look surprised/, ['vii-up1'],
        function (P) { var v = P.vii; return { say: ok(), see: v && v.t === 'lmn' ? 'The ' + sd(v.s) + ' forehead doesn\'t wrinkle; the ' + sd(op(v.s)) + ' side does.' : 'Both sides of the forehead wrinkle equally' + (v ? ' (the forehead is spared).' : '.'), face: 'raise' }; }),
      A('vii-tight', 'VII', 'Close your eyes tightly, don\'t let me open them', 'say', ['eye'], /(close|shut|squeeze|screw).{0,15}eyes?.{0,30}(tight|hard|strong|dont let|stop me|resist|cant open)|eyes (tight|tightly) (shut|closed)|screw (your )?eyes/, ['vii-up2'],
        function (P) { var v = P.vii; return { say: ok(), see: v && v.t === 'lmn' ? 'The ' + sd(v.s) + ' eye doesn\'t close fully: the eyeball rolls up (Bell\'s phenomenon) and you open it easily.' : v ? 'Both eyes close tightly; the lashes are buried equally (upper face spared).' : 'Both eyes close tightly; the lashes are buried; you can\'t open them.', face: 'tight' }; }),
      A('vii-frown', 'VII', 'Frown', 'say', ['forehead'], /frown/, ['vii-lo1'],
        function (P) { return { say: ok(), see: P.vii && P.vii.t === 'lmn' ? 'Frowns only on the ' + sd(op(P.vii.s)) + '.' : 'Frowns symmetrically.', face: 'frown' }; }),
      A('vii-teeth', 'VII', 'Show me your teeth / smile', 'say', ['mouth'], /(show|bare|see).{0,10}(your |me your )?teeth|smile|grin/, ['vii-lo2'],
        function (P) { var v = P.vii; return { say: '', see: v ? 'The ' + sd(v.s) + ' mouth corner doesn\'t move and the ' + sd(v.s) + ' nasolabial fold is flat; the mouth pulls to the ' + sd(op(v.s)) + '.' : 'A symmetrical smile; both nasolabial folds deepen.', face: 'teeth' }; }),
      A('vii-purse', 'VII', 'Purse your lips / whistle', 'say', ['mouth'], /purse|whistle|pucker|kiss/, ['vii-lo3'],
        function (P) { var v = P.vii; return { see: v ? 'The lips pucker unevenly; the ' + sd(v.s) + ' side is weak.' : 'Purses the lips well.', face: 'purse' }; }),
      A('vii-puff', 'VII', 'Blow your cheeks out (press on them)', 'say', ['cheek'], /(blow|puff|fill).{0,15}(cheeks?|out|air)|cheeks? (out|full)/, ['vii-lo4'],
        function (P) { var v = P.vii; return { see: v ? 'Air escapes from the ' + sd(v.s) + ' corner of the mouth when you press the ' + sd(v.s) + ' cheek.' : 'Both cheeks hold the air when you press.', face: 'puff' }; }),
      A('vii-concha', 'VII', 'Light touch on the concha of the ear', 'cotton', ['ear'], /concha|(touch|cotton|feel).{0,20}(ear|earlobe)/, ['vii-sens'],
        function (P, s) { return { say: 'Yes.', see: cap(sd(s)) + ' concha: felt.', touch: 'ear' + s }; }, { sided: 1, sideWord: 'ear' }),
      A('vii-taste', 'VII', 'Salt on the front of the tongue (eyes closed)', 'salt', ['mouth'], /(taste|salt|vinegar|sugar|sweet|sour).{0,30}(tongue|front|anterior)?|anterior (two thirds|2\/3)/, ['vii-taste'],
        function (P, s, X) {
          var lost = P.vii && P.vii.t === 'lmn' && P.vii.s === s, r = { say: lost ? 'I can\'t taste anything on that side.' : 'Salty.', see: (s ? cap(sd(s)) + ' front of the tongue: ' : 'Front of the tongue: ') + (lost ? 'no taste.' : 'tastes salt.'), face: 'tongue' };
          if (!X.closed) r.warn = 'Eyes closed for taste, so they can\'t see which bottle you used.';
          return r;
        }, { sided: 1, sideWord: 'side' }),
      A('viii-whisper', 'VIII', 'Whisper a number at 50 cm, other ear masked', 'say', ['ear'], /whisper|voice test|rub(bing)? (the )?tragus|mask(ing)? (the )?(other|opposite|untested) ear/, ['viii-voice'],
        function (P, s) { var h = P.hear, bad = h && h.s === s; return { say: bad ? 'Sorry? I didn\'t catch that.' : 'Seventy-two.', see: cap(sd(s)) + ' ear (other masked): ' + (bad ? 'can\'t repeat the whispered number.' : 'repeats the whispered number.'), touch: 'ear' + op(s) }; }, { sided: 1, sideWord: 'ear' }),
      A('viii-rinne', 'VIII', 'Rinne: 512 Hz fork on the mastoid, then by the ear', 'f512', ['ear'], /rinn?e|renn?ee?|mastoid|air conduction|bone conduction|fork.{0,25}(behind|on|beside|next to) (the |your )?(ear|mastoid)/, ['viii-rinne'],
        function (P, s) {
          var h = P.hear, cond = h && h.s === s && h.t === 'cond', sn = h && h.s === s && h.t === 'sn';
          return { say: cond ? 'It\'s louder on the bone behind my ear.' : sn ? 'Louder by my ear… but it\'s faint, and it went quickly.' : 'Louder in front of my ear.',
            see: cap(sd(s)) + ' ear: ' + (cond ? 'BC > AC (Rinne negative): conductive loss on this side.' : sn ? 'AC > BC (Rinne positive) but both are reduced.' : 'AC > BC (Rinne positive): normal.'),
            inset: { k: 'rinne', s: s, bc: cond } };
        }, { sided: 1, sideWord: 'ear' }),
      A('viii-weber', 'VIII', 'Weber: 512 Hz fork on the middle of the forehead', 'f512', ['forehead'], /weber|fork.{0,25}(forehead|vertex|middle of (the |your )?head|top of (the |your )?head)/, ['viii-weber'],
        function (P) {
          var h = P.hear, to = !h ? '' : h.t === 'cond' ? h.s : op(h.s);
          return { say: to ? 'More in my ' + sd(to) + ' ear.' : 'In the middle.', see: to ? 'Weber lateralises to the ' + sd(to) + '.' : 'Weber central: heard equally.', inset: { k: 'weber', to: to } };
        }, { noside: 1 }),
      A('viii-vor', 'VIII', 'Mention the caloric test (COWS)', 'say', [], /\bcows\b|caloric|vestibulo ?ocular|cold water.{0,20}ear|warm water.{0,20}ear/, ['viii-vor'],
        function () { return { see: 'Noted: caloric testing (by ENT). Cold water: nystagmus to the Opposite side; Warm: to the Same side (COWS).' }; }),
      A('eom-occ', 'III, IV, VI', 'Mention the oculocephalic (doll\'s eye) reflex', 'say', [], /oculocephalic|dolls? (eyes?|head)( (movements?|test|reflex|manoeuvre|maneuver|phenomenon|sign))?/, ['eom-nyst'],
        function () { return { see: 'Noted: in a comatose patient, turning the head makes the eyes move the other way when the brainstem is intact (doll\'s eye).' }; }),
      A('x-aah', 'IX, X', 'Torch in the mouth: say "Aah"', 'torch', ['mouth'], /(say|go) a+h+|\baa+h*\b|look at.{0,10}(palate|uvula)|uvula|soft palate|palate/, ['x-aah'],
        function (P) { return { say: 'Aaaah.', see: P.x ? 'The ' + sd(P.x) + ' side of the palate doesn\'t rise and the uvula is pulled to the ' + sd(op(P.x)) + '.' : 'The palate rises symmetrically; the uvula stays central.', face: 'aah' }; }, { noside: 1 }),
      A('x-swallow', 'IX, X', 'Sip of water, swallow, cough, speak', 'say', ['mouth'], /swallow|sip (of )?water|cough|hoarse|voice/, ['x-swal'],
        function (P) { return { say: P.x ? 'Hm-hm. (a hoarse voice)' : 'All fine, doctor.', see: P.x ? 'Swallows with a little cough; hoarse voice, weak (bovine) cough.' : 'Swallows a sip of water normally; clear voice and a normal cough.', face: 'swallow' }; }),
      A('x-gag', 'IX, X', 'Gag reflex with a tongue depressor', 'depr', ['mouth'], /gag|tongue (depressor|blade|plate)|touch.{0,15}back of (the |your )?(throat|tongue)|tonsil/, ['x-gag'],
        function (P) { return { say: '(gags)', see: P.x ? 'Gags; the palate moves only on the ' + sd(op(P.x)) + '.' : 'Gags; the palate and pharynx contract symmetrically.', face: 'aah' }; }),
      A('ix-taste', 'IX, X', 'Mention taste on the posterior 1/3', 'say', [], /posterior (third|1\/3|one third)|back of (the )?tongue.{0,15}taste|taste.{0,20}back of (the )?tongue|epiglottis|(external )?(acoustic|auditory) meatus|ear canal|tympanic/, ['ix-taste'],
        function () { return { see: 'Noted: taste on the posterior third (IX) and from the epiglottis (X), and sensation of the ear canal (X), are rarely tested at the bedside; you mention them.' }; }),
      A('xi-shrug', 'XI', 'Shrug your shoulders against my hands', 'say', ['shoulder'], /shrug|(lift|raise|push up).{0,10}(your )?shoulders|trapezius/, ['xi-trap'],
        function (P) { return { say: ok(), see: P.xi ? 'The ' + sd(P.xi) + ' shoulder shrugs weakly; you push it down easily.' : 'Strong, equal shrug.', face: 'shrug' }; }),
      A('xi-turn', 'XI', 'Turn your head against my hand', 'say', ['neck'], /turn (your )?head|sternocleido|\bscm\b|push.{0,10}(chin|head|cheek).{0,10}(against|into)|chin against my hand/, ['xi-scm'],
        function (P, s) { var weak = P.xi && op(P.xi) === s; return { say: ok(), see: 'Turning to the ' + sd(s) + ' (the ' + sd(op(s)) + ' sternocleidomastoid): ' + (weak ? 'weak.' : 'strong.'), face: 'turn' + s }; }, { sided: 1, sideWord: 'way' }),
      A('xii-look', 'XII', 'Look at the tongue at rest in the mouth', 'look', ['mouth'], /(look at|inspect|observe).{0,15}tongue|tongue.{0,10}(at rest|in (the|your) mouth)|(fasciculat|wasting).{0,15}tongue/, ['xii-rest'],
        function (P) { return { see: P.xii ? 'The ' + sd(P.xii) + ' half of the tongue is wasted and wrinkled, with fasciculations.' : 'Tongue normal at rest: no wasting, no fasciculations.', face: 'tonguerest' }; }),
      A('xii-out', 'XII', 'Stick your tongue out', 'say', ['mouth'], /(stick|put|poke) (out )?(your )?tongue( out)?|protrude|tongue out/, ['xii-out'],
        function (P) { return { say: '', see: P.xii ? 'The tongue deviates to the ' + sd(P.xii) + '.' : 'Protrudes in the midline.', face: 'tongue' }; }),
      A('xii-side', 'XII', 'Move your tongue side to side', 'say', ['mouth'], /tongue.{0,20}(side to side|left and right|into (your|the) cheek|cheek|wiggle)|move (your )?tongue/, ['xii-move'],
        function (P) { return { see: P.xii ? 'Pushes weakly into the ' + sd(op(P.xii)) + ' cheek.' : 'Moves well side to side.', face: 'tongueside' }; })
    ]);
    var scn = [
      { id: 'normal', n: 'Classmate volunteer (normal)', P: {}, dx: { name: 'Normal cranial nerve examination', accept: [['normal', 'no abnormal', 'intact', 'no deficit', 'nad', 'unremarkable', 'no lesion', 'nothing abnormal']] }, teach: 'Everything is normal: in the exam the marks are for doing every step in order, on both sides, and explaining as you go.' },
      { id: 'bell', n: 'Facial droop (left)', P: { vii: { s: 'L', t: 'lmn' } }, dx: { name: 'Left lower motor neuron facial (VII) palsy, e.g. Bell\'s palsy', accept: [['left', 'lt'], ['lmn', 'lower motor', 'bell', 'peripheral', 'infranuclear', 'nerve palsy']], partial: [['facial', 'vii', 'seventh', '7th', 'face']] },
        teach: 'The whole left half of the face is weak, the forehead too: that is a lower motor neuron (nerve) lesion. Bell\'s phenomenon shows when the eye can\'t close. Taste on the front of the tongue went too (chorda tympani).' },
      { id: 'umn7', n: 'Facial weakness after a stroke (right)', P: { vii: { s: 'R', t: 'umn' } }, dx: { name: 'Right upper motor neuron facial weakness (forehead spared), from a lesion in the left hemisphere', accept: [['right'], ['umn', 'upper motor', 'central', 'supranuclear', 'stroke', 'cortical']], partial: [['facial', 'vii', 'face']] },
        teach: 'Only the lower face is weak; the forehead wrinkles and the eye closes. The upper face gets both hemispheres, so a UMN lesion spares it. The weak side is opposite the lesion.' },
      { id: 'cn3', n: 'Droopy eyelid and double vision (right)', P: { eye: { s: 'R', n: 3 } }, dx: { name: 'Right oculomotor (III) nerve palsy', accept: [['right'], ['iii', 'third', 'oculomotor', '3rd']] },
        teach: 'Ptosis, the eye down and out, a large pupil that doesn\'t react to light directly or consensually (efferent problem). A painful III palsy with a big pupil needs urgent imaging (aneurysm).' },
      { id: 'cn6', n: 'Double vision looking left', P: { eye: { s: 'L', n: 6 } }, dx: { name: 'Left abducens (VI) nerve palsy', accept: [['left'], ['vi', 'sixth', 'abducens', '6th', 'lateral rectus']] },
        teach: 'The left eye can\'t abduct; horizontal double vision is worst looking left, toward the weak lateral rectus. Pupils and lids are normal.' },
      { id: 'cn12', n: 'Tongue problem (right)', P: { xii: 'R' }, dx: { name: 'Right hypoglossal (XII) nerve lesion (LMN)', accept: [['right'], ['xii', 'hypoglossal', 'twelfth', '12th']] },
        teach: 'Wasting and fasciculation of the right half of the tongue, which deviates to the right (toward the lesion) when protruded.' },
      { id: 'vagus', n: 'Hoarse voice and swallowing trouble', P: { x: 'L' }, dx: { name: 'Left vagus (X) nerve lesion', accept: [['left'], ['vagus', 'tenth', '10th', 'x nerve', 'cn x', 'bulbar', 'ix and x', 'glossopharyngeal']] },
        teach: 'On "Aah" the left palate doesn\'t rise and the uvula is pulled to the right, away from the lesion. Hoarse voice and a weak cough: the recurrent laryngeal branch.' },
      { id: 'cond', n: 'Hearing loss (right)', P: { hear: { s: 'R', t: 'cond' } }, dx: { name: 'Right conductive hearing loss', accept: [['right'], ['conductive']] },
        teach: 'Right: Rinne negative (BC > AC) and Weber goes to the right (the bad ear). Think wax, otitis media, otosclerosis.' },
      { id: 'sn', n: 'Hearing loss (left)', P: { hear: { s: 'L', t: 'sn' } }, dx: { name: 'Left sensorineural hearing loss', accept: [['left'], ['sensorineural', 'sensori neural', 'nerve deafness', 'cochlear', 'neural']] },
        teach: 'Left whisper not heard, Rinne still positive (AC > BC, both reduced), Weber goes to the right (the good ear).' },
      { id: 'trig', n: 'Numb face (left)', P: { vs: 'L' }, dx: { name: 'Left trigeminal (V) sensory loss (V1–V3)', accept: [['left'], ['trigeminal', 'fifth', '5th', 'cn v', 'v1', 'facial sensation', 'sensory loss']] },
        teach: 'Touch and pin are lost over all three divisions on the left, and touching the left cornea gives no blink in either eye (afferent V1). Touching the right cornea makes both eyes blink, so VII is fine.' },
      { id: 'acc', n: 'Weak shoulder (left)', P: { xi: 'L' }, dx: { name: 'Left accessory (XI) nerve lesion', accept: [['left'], ['accessory', 'xi', 'eleventh', '11th']] },
        teach: 'Weak left shrug (trapezius) and weak head turning to the RIGHT (the left sternocleidomastoid).' }
    ];
    var viva = [
      ['Where does the uvula go in a left vagus nerve lesion?', 'To the right, away from the lesion: the healthy side pulls it over.', [['right', 'away', 'opposite', 'healthy', 'normal side', 'intact']]],
      ['How do you tell an UMN from an LMN facial palsy?', 'UMN spares the forehead (the upper face has supply from both hemispheres): only the lower face is weak, opposite the lesion. LMN weakens the whole half of the face, forehead included.', [['forehead', 'upper face', 'upper part'], ['spare', 'spared', 'bilateral', 'both hemisphere', 'whole', 'both']]],
      ['Rinne is negative on the right and Weber goes to the right. What is it?', 'Right conductive hearing loss.', [['conductive']]],
      ['Which way does the tongue point in a right hypoglossal lesion?', 'To the right, toward the lesion.', [['right', 'toward', 'same', 'lesion', 'ipsilateral', 'affected', 'weak side']]],
      ['Afferent and efferent of the corneal reflex?', 'Afferent: trigeminal (V1). Efferent: facial (VII), the blink.', [['v1', 'trigeminal', 'ophthalmic', 'fifth'], ['vii', 'facial', 'seventh']]],
      ['What does a right third nerve palsy look like?', 'Ptosis; the eye rests down and out; a large pupil that doesn\'t react; double vision.', [['ptosis', 'droop', 'lid'], ['down and out', 'down', 'out', 'abducted'], ['dilat', 'large pupil', 'big pupil', 'pupil']]],
      ['What does damage to the trochlear nerve cause?', 'Double vision and inability to move the eye down and in (superior oblique).', [['down'], ['in', 'medial', 'double', 'diplopia']]],
      ['What fork do you use for Rinne and Weber, and why not 128 Hz?', '512 Hz: it decays slowly and isn\'t felt as vibration; 128 Hz is for vibration sense.', [['512']]]
    ];
    return { id: 'cn', n: 'Cranial nerves', icon: 'face', scene: 'face', task: 'Examine the cranial nerves. Explain each step to the patient as you go.', sex: 'm',
      secs: ['Start', 'I', 'II', 'III, IV, VI', 'V', 'VII', 'VIII', 'IX, X', 'XI', 'XII', 'End'], conduct: conduct, items: items, acts: acts, scn: scn, viva: viva,
      tools: ['say', 'look', 'finger', 'coffee', 'snellen', 'scope', 'torch', 'cotton', 'pin', 'hot', 'cold', 'hammer', 'salt', 'f512', 'depr'] };
  }

  /* ============ 2. Motor ============ */
  var REFL = { bic: ['Biceps', 'C5,6', 'arm'], tri: ['Triceps', 'C6,7', 'elbow'], br: ['Brachioradialis', 'C5,6', 'wrist'], knee: ['Knee (patellar)', 'L3,4', 'knee'], ank: ['Ankle (Achilles)', 'S1', 'ankle'] };
  function reflexOf(P, w, s, reinf) {   // 0..5
    var g = P.refl && P.refl[w + s] != null ? P.refl[w + s] : P.refl && P.refl[s] != null ? P.refl[s] : 2;
    if (w === 'ank' && g === 4 && P.clonus && P.clonus[s]) g = 4;
    if (g === 0 && reinf) g = 0;
    return g;
  }
  var GR = ['absent (0)', 'reduced (1+)', 'normal (2+)', 'brisk (3+)', 'brisk with clonus (4+)', 'sustained clonus (5+)'];
  function powOf(P, limb, s) {   // MRC, and words
    var p = P.pow || {}, g = p[limb + s] != null ? p[limb + s] : 5, prox = p.prox;
    return { g: g, prox: prox };
  }
  function MRCword(g) { return ['no movement', 'a flicker of contraction', 'moves with gravity eliminated', 'moves against gravity only', 'against some resistance, but you overcome it', 'full power: you can\'t overcome it'][g]; }
  function toneOf(P, limb, s) { var t = P.tone || {}; return t[limb + s] || t[s] || 'normal'; }
  var TONEW = { normal: 'Normal tone: smooth, slight resistance through the whole range.', spastic: 'Increased tone: a catch that suddenly gives way when you move fast (clasp-knife spasticity).', lead: 'Increased tone: stiff evenly through the whole range (lead-pipe rigidity).', cog: 'Increased tone: stiff, with a ratchet-like jerkiness (cogwheel rigidity).', low: 'Reduced tone: floppy (hypotonia).' };
  function MOTOR() {
    var items = [
      I('ms-arms', 'Muscle state', 'Muscle state, arms: atrophy, fasciculations', 3, 'Look at the shoulders, arms and hands from the front, sides compared: bulk, wasting (e.g. first dorsal interosseous), fasciculation (watch for a while).'),
      I('ms-legs', 'Muscle state', 'Muscle state, legs: atrophy, fasciculations', 3, 'Thighs, calves, feet: compare sides; fasciculations are flickers under the skin.'),
      I('abn', 'Abnormal movement', 'Abnormal movements: hyperkinetic (chorea, tics, myoclonus), bradykinetic (parkinsonism)', 4, 'Watch at rest (tremor), then ask them to tap finger and thumb fast: slowing and shrinking taps = bradykinesia.'),
      I('tone-relax', 'Muscle tone', 'Asked the patient to relax (let you take the weight)', 2, '"Go floppy, let me take the weight of your arm."'),
      I('tone-arm', 'Muscle tone', 'Tone around the joints, upper limbs (compare)', 4, 'Hold the hand like a handshake, support the elbow. Roll the forearm, flex and extend the wrist and elbow at varying speeds. Spasticity shows with speed (clasp-knife); rigidity is the same at any speed (lead-pipe, cogwheel with tremor).', 2),
      I('tone-leg', 'Muscle tone', 'Tone, lower limbs (compare)', 4, 'Roll the leg side to side: the foot should flop. Then lift the knee quickly: the heel should stay on the bed. Heel lifting = increased tone.', 2),
      I('pow-arm', 'Muscle power', 'Power, upper limbs: MRC grade, proximal and distal (compare)', 6, 'One movement at a time, other side straight after: shoulder abduction (C5), elbow flexion (C5,6) and extension (C7), wrist extension (C6), finger extension (C7), grip (C8), finger abduction (T1). Fix the joint above. Grade 0–5.', 2),
      I('pow-leg', 'Muscle power', 'Power, lower limbs: MRC grade, proximal and distal (compare)', 6, 'Hip flexion (L1,2) and extension (L5,S1), knee extension (L3,4) and flexion (S1), ankle dorsiflexion (L4,5) and plantarflexion (S1), big toe extension (L5). Grade 0–5.', 2),
      I('sup-abd', 'Superficial reflexes', 'Abdominal: stroked the abdominal skin rapidly; umbilicus shifts toward the stimulus', 2, 'Lying flat, relaxed. Quick light stroke toward the umbilicus in each quadrant with an orange stick.'),
      I('sup-crem', 'Superficial reflexes', 'Cremasteric: (male) stroked the medial upper thigh; testis on the same side rises', 1, 'Male patient, consent and a chaperone. Usually mentioned in the exam rather than done.'),
      I('sup-plant', 'Superficial reflexes', 'Plantar: stroke the lateral edge of the sole, heel to the base of the big toe', 5, 'Orange stick (not a needle). Firm stroke up the outer sole, then across the ball of the foot toward the big toe. Watch the FIRST movement of the big toe: down = flexor (normal), up + toes fan = extensor (Babinski).', 2),
      I('dtr-pos', 'Deep reflexes', 'Placed the patient in the proper position for each reflex', 1, 'Biceps: forearm across the abdomen, elbow at about 120°. Triceps: elbow at 90°. Knee: legs hanging off the bed or knees supported. Ankle: leg turned out, foot slightly dorsiflexed.'),
      I('dtr-bic', 'Deep reflexes', 'Biceps (C5,6): thumb on the tendon, strike your thumb', 3, 'Thumb on the biceps tendon, swing the hammer from the wrist onto your thumb. Watch the elbow flex.', 2),
      I('dtr-tri', 'Deep reflexes', 'Triceps (C6,7): strike the tendon above the elbow', 3, 'Hold the arm across the chest, elbow at 90°, strike the triceps tendon just above the olecranon.', 2),
      I('dtr-br', 'Deep reflexes', 'Brachioradialis (C5,6): strike above the radial styloid', 3, 'Forearm resting semi-prone on the abdomen; strike the radius a few cm above the wrist.', 2),
      I('dtr-knee', 'Deep reflexes', 'Patella (L3,4): leg hanging or knee supported, strike the quadriceps tendon', 3, 'Strike the patellar tendon below the kneecap; watch the quadriceps and the leg extend.', 2),
      I('dtr-ank', 'Deep reflexes', 'Ankle (S1): ankle over the other leg, slight dorsiflexion, strike the Achilles', 3, 'Externally rotate the leg, slightly dorsiflex the foot with your hand, strike the Achilles tendon: plantarflexion.', 2),
      I('clonus', 'Deep reflexes', 'Ankle clonus (grades 4+ and 5+)', 4, 'Knee slightly bent, sharply dorsiflex the foot and hold. More than 3 beats is abnormal; sustained = 5+.', 2)
    ];
    var conduct = [I('explain', 'Conduct', 'Explained the procedure to the patient', 4, ''), I('expose', 'Conduct', 'Asked the patient to expose both upper and lower limbs and most of the trunk', 3, 'Shorts and vest; a sheet for privacy.'),
      I('compare', 'Conduct', 'Compared right and left', 3, 'Each test on both sides, straight after each other.')];
    function limbOf(reg) { return UPPER[reg] ? 'arm' : 'leg'; }
    function need(X) { return X.exposed ? '' : 'Expose the limbs first: you can\'t see wasting or fasciculation through clothes.'; }
    var acts = common({ expose: 1 }).concat([
      A('m-relax', 'Muscle tone', 'Ask the patient to relax and go floppy', 'say', [], /relax|go floppy|let me (move|take the weight)|loose|let it go/, ['tone-relax'], function () { return { say: 'Okay, I\'m relaxed.' }; }),
      A('m-inspect', 'Muscle state', 'Inspect the muscles: bulk, wasting, fasciculations', 'look', ['arm', 'forearm', 'hand', 'shoulder', 'thigh', 'shin', 'knee', 'foot'], /(look|inspect|observe|check).{0,20}(muscle|bulk|wasting|atroph|fascic|limbs?|arms?|legs?)|wasting|fasciculat|muscle (bulk|state)|atrophy/, [],
        function (P, s, X, reg) {
          var limb = reg ? limbOf(reg) : (X.word === 'leg' ? 'leg' : 'arm'), w = P.waste || {}, f = P.fasc || {};
          var bits = [];
          if (w[limb + 'L'] || w[limb + 'R']) bits.push('wasting of the ' + (w[limb + 'L'] ? 'left' : 'right') + ' ' + (limb === 'leg' ? 'thigh and calf' : 'arm'));
          if (w.prox) bits.push('mild wasting of the shoulder and hip girdles on both sides');
          if (f[limb + 'L'] || f[limb + 'R']) bits.push('fasciculations in the ' + (f[limb + 'L'] ? 'left' : 'right') + ' ' + (limb === 'leg' ? 'calf and thigh' : 'arm'));
          var r = { see: cap(limb === 'leg' ? 'legs' : 'arms') + ': ' + (bits.length ? bits.join('; ') + '.' : 'normal bulk, no wasting, no fasciculations; symmetrical.'), it: [limb === 'leg' ? 'ms-legs' : 'ms-arms'], body: 'inspect-' + limb };
          var n = need(X); if (n) { r.warn = n; r.nocredit = 1; }
          return r;
        }, { limbs: 1 }),
      A('m-move', 'Abnormal movement', 'Watch at rest for abnormal movements; finger taps', 'look', ['body', 'hand'], /(abnormal|involuntary) movements?|tremor|chorea|tics?|myoclon|at rest|finger taps?|tap (your )?(finger|thumb)|open and close (your )?(hand|fist)|bradykines/, ['abn'],
        function (P) { return { see: P.tremor ? 'A coarse, slow tremor of the right hand at rest, like rolling a pill, which settles when they move. Finger taps get slower and smaller (bradykinesia), right more than left.' : 'No tremor or other abnormal movement at rest; finger taps are fast and even.', body: 'watch' }; }, { noside: 1 }),
      A('m-tone', 'Muscle tone', 'Tone: move the joint at varying speeds', 'hands', ['arm', 'forearm', 'hand', 'wrist', 'elbow', 'thigh', 'knee', 'shin', 'foot', 'ankle'], /\btone\b|(flex|bend).{0,10}(and|then) (extend|straighten)|roll (the|your) (leg|arm)|lift (the|your) knee|passive(ly)? move|rigid|spastic/, [],
        function (P, s, X, reg) {
          var limb = reg ? limbOf(reg) : X.word || 'arm', t = toneOf(P, limb, s);
          var r = { see: cap(sd(s)) + ' ' + limb + ': ' + TONEW[t], it: [limb === 'leg' ? 'tone-leg' : 'tone-arm'], inset: { k: limb, mode: 'tone', q: t, s: s } };
          var n = need(X); if (n) r.warn = n;
          return r;
        }, { sided: 1, limbs: 1 }),
      A('m-power', 'Muscle power', 'Power: push and pull against my hand', 'hands', ['arm', 'forearm', 'hand', 'shoulder', 'wrist', 'elbow', 'thigh', 'knee', 'shin', 'foot', 'ankle'], /power|strength|push|pull|resist|grip|squeeze my fingers|\bmrc\b|abduct|dorsiflex(?!.{0,15}(sharp|quick|brisk))/, [],
        function (P, s, X, reg) {
          var limb = reg ? limbOf(reg) : X.word || 'arm', p = powOf(P, limb, s), g = p.g, txt;
          if (p.prox) txt = 'Proximal (' + (limb === 'arm' ? 'shoulder abduction, elbow flexion' : 'hip flexion and extension') + '): ' + MRCword(p.prox) + '. Distal: ' + MRCword(5) + '.';
          else if (g < 5 && P.umn === s) txt = limb === 'arm' ? 'Extensors weaker than flexors (shoulder abduction, elbow and wrist extension): ' + MRCword(g) + '. Grip a little better.' : 'Flexors weaker than extensors (hip flexion, knee flexion, dorsiflexion): ' + MRCword(g) + '.';
          else if (g < 5) txt = 'Weak, worse distally. Ankle and toes: ' + MRCword(Math.max(0, g - 1)) + ' (MRC ' + Math.max(0, g - 1) + '). Hip and knee: ' + MRCword(g) + ' (MRC ' + g + ').';
          else txt = MRCword(5) + ' in every movement.';
          return { see: cap(sd(s)) + ' ' + limb + ': ' + txt, it: [limb === 'leg' ? 'pow-leg' : 'pow-arm'], inset: { k: limb, mode: 'power', g: p.prox ? p.prox : g, s: s }, mrc: p.prox ? p.prox : g };
        }, { sided: 1, limbs: 1 }),
      A('m-drift', 'Muscle power', 'Arms out, palms up, eyes closed (pronator drift)', 'say', [], /pronator drift|(arms|hands) out.{0,30}(palms|eyes)|hold (your )?arms out|palms up/, [],
        function (P) { return { see: P.umn ? 'The ' + sd(P.umn) + ' arm turns over and drifts down: pronator drift (UMN).' : 'No drift.', body: 'drift' }; }),
      A('m-abd', 'Superficial reflexes', 'Abdominal reflex: stroke each quadrant', 'stick', ['abdomen'], /abdominal reflex|stroke.{0,10}abdom|superficial abdominal/, ['sup-abd'],
        function (P) { return { see: P.abd === false || (P.umn && P.abdOff) ? 'Present on the left; absent on the right.'.replace(/left|right/g, function (w) { return P.umn === 'R' ? w : w === 'left' ? 'right' : 'left'; }) : 'The umbilicus moves toward each stroke in all four quadrants.', touch: 'abdomen' }; }, { noside: 1 }),
      A('m-crem', 'Superficial reflexes', 'Cremasteric reflex (male, with consent)', 'stick', ['ithigh'], /cremaster/, ['sup-crem'],
        function () { return { see: '(Male patient, consent and a chaperone) The testis on the stroked side rises. In the exam you can say you would do it.' }; }, { noside: 1 }),
      A('m-plantar', 'Superficial reflexes', 'Plantar: lateral edge of the sole with an orange stick', 'stick', ['foot', 'toe', 'ankle'], /plantar|babinski|stroke.{0,15}(sole|foot)|(lateral|outer) (edge|border|side) of (the )?(sole|foot)/, ['sup-plant'],
        function (P, s) { var up = P.plantar && P.plantar[s] === 'up'; return { see: cap(sd(s)) + ' plantar: ' + (up ? 'the big toe goes UP slowly and the other toes fan out: extensor (Babinski positive).' : 'the toes curl down: flexor (normal).'), inset: { k: 'sole', up: up, s: s } }; }, { sided: 1 }),
      A('m-pos', 'Deep reflexes', 'Position the limb properly for the reflex', 'say', [], /(position|place|put|rest|hold).{0,25}(forearm|arm|leg|knee|ankle|foot|elbow|across|abdomen|hang|bench|bed|120|90|degree|patient|limbs?)|position(ing)? (the )?(patient|limbs?)|let (your )?legs? hang|over the edge|legs hanging|sit (up )?(on|at) the edge/, ['dtr-pos'],
        function (P, s, X) { X.posd = true; return { see: 'Limbs positioned: forearm across the abdomen, elbow about 120°; legs hanging over the bed edge.' }; }),
      A('m-reinf', 'Deep reflexes', 'Reinforcement (Jendrassik)', 'say', [], /reinforce|jendrassik|clench (your )?teeth.{0,20}(pull|hook)|interlock|pull (your )?(hands|fingers) apart|hook your fingers/, [],
        function (P, s, X) { X.reinf = 3; return { say: 'Like this?', see: 'Fingers hooked and pulling: the next reflexes are reinforced.' }; }),
      A('m-ref', 'Deep reflexes', 'Tendon reflex with the hammer', 'hammer', ['arm', 'elbow', 'wrist', 'knee', 'ankle'], /biceps|triceps|brachioradialis|supinator (jerk|reflex)|knee (jerk|reflex)|patellar|quadriceps (jerk|reflex)|ankle (jerk|reflex)|achilles|tendon reflex|deep reflex|reflexes|jerks/, [],
        function (P, s, X, reg) {
          var w = X.which || ({ arm: 'bic', elbow: 'tri', wrist: 'br', knee: 'knee', ankle: 'ank' })[reg] || 'knee', R = REFL[w], g = reflexOf(P, w, s), was = g;
          if (g === 0 && X.reinf > 0) { g = P.reinfTo != null ? P.reinfTo : 0; }
          if (X.reinf > 0) X.reinf--;
          var txt = cap(sd(s)) + ' ' + R[0].toLowerCase() + ' (' + R[1] + '): ' + GR[g] + (was === 0 && X.reinf >= 0 && g === 0 ? (X.reinfUsed ? ' even with reinforcement.' : '. Try reinforcement before calling it absent.') : '.');
          var r = { see: txt, it: ['dtr-' + w], inset: { k: (w === 'knee' ? 'leg' : w === 'ank' ? 'foot' : 'arm'), mode: 'reflex', w: w, g: g, s: s } };
          if (!X.posd) r.warn = 'Position the limb first (forearm across the abdomen, elbow 120°; legs hanging), then strike.';
          return r;
        }, { sided: 1, reflex: 1 }),
      A('m-clonus', 'Deep reflexes', 'Ankle clonus: sharp dorsiflexion, hold', 'hands', ['ankle', 'foot'], /clonus|dorsiflex.{0,15}(sharp|quick|brisk|hold)|(sharp|quick|brisk)(ly)? dorsiflex/, ['clonus'],
        function (P, s) { var b = (P.clonus && P.clonus[s]) || 0; return { see: cap(sd(s)) + ' ankle: ' + (b ? b + ' beats of clonus' + (b > 3 ? ' (abnormal).' : '.') : 'no clonus.'), inset: { k: 'foot', mode: 'clonus', beats: b, s: s } }; }, { sided: 1 })
    ]);
    var scn = [
      { id: 'normal', n: 'Classmate volunteer (normal)', P: {}, dx: { name: 'Normal motor examination', accept: [['normal', 'no abnormal', 'intact', 'no deficit', 'nad', 'unremarkable', 'nothing abnormal']] }, teach: 'Normal bulk, tone, power 5/5, reflexes 2+ and equal, flexor plantars. Marks are for the full order: inspection, tone, power, reflexes, on both sides.' },
      { id: 'umn', n: 'Weak right side after a stroke', P: { umn: 'R', tone: { R: 'spastic' }, pow: { armR: 3, legR: 3 }, refl: { R: 3, kneeR: 4, ankR: 4 }, clonus: { R: 4 }, plantar: { R: 'up' }, abd: false, abdOff: 1 },
        dx: { name: 'Right upper motor neuron lesion (right hemiparesis), e.g. a stroke in the left hemisphere', accept: [['right'], ['umn', 'upper motor', 'pyramidal', 'corticospinal', 'hemipar', 'hemipleg', 'stroke', 'central']] },
        teach: 'Right side: spastic (clasp-knife) tone, pyramidal weakness (arm extensors, leg flexors), brisk reflexes with clonus, extensor plantar, absent abdominal reflexes, no wasting. The lesion is in the left hemisphere.' },
      { id: 'lmn', n: 'Weak, thin left leg', P: { waste: { legL: 1 }, fasc: { legL: 1 }, tone: { legL: 'low' }, pow: { legL: 3 }, refl: { kneeL: 1, ankL: 0 }, reinfTo: 0, plantar: { L: 'down' } },
        dx: { name: 'Lower motor neuron lesion of the left leg', accept: [['left'], ['lmn', 'lower motor', 'peripheral', 'root', 'radicul', 'neuropath', 'anterior horn', 'nerve']] },
        teach: 'Left leg: wasting, fasciculations, low tone, weakness worse distally, reduced knee and absent ankle jerks, flexor plantar: an LMN (root, plexus, nerve or anterior horn) pattern.' },
      { id: 'park', n: 'Slow and shaky', P: { tone: { R: 'cog', L: 'lead' }, tremor: 'R' },
        dx: { name: 'Parkinsonism (extrapyramidal): rigidity, rest tremor, bradykinesia', accept: [['parkinson', 'extrapyramidal', 'basal ganglia']] },
        teach: 'Cogwheel rigidity on the right (tremor on top of rigidity), lead-pipe on the left, rest tremor and bradykinesia, with normal power, reflexes and plantars.' },
      { id: 'myo', n: 'Trouble climbing stairs and combing hair', P: { pow: { prox: 4 }, waste: { prox: 1 } },
        dx: { name: 'Proximal myopathy (bilateral, symmetrical proximal weakness)', accept: [['myopath', 'muscle disease', 'myositis', 'dystroph']], partial: [['proximal']] },
        teach: 'Both sides: shoulder and hip girdle weakness (MRC 4) with normal distal power, normal tone, reflexes and plantars, no fasciculations: a myopathic pattern.' }
    ];
    var viva = [
      ['Give the MRC grades of power.', '0 none; 1 a flicker of contraction; 2 moves with gravity eliminated; 3 against gravity; 4 against some resistance; 5 full power.', [['gravity'], ['resistance'], ['flicker', 'contraction', 'no movement']]],
      ['Root values of the biceps, triceps, knee and ankle reflexes?', 'Biceps C5,6; triceps C6,7; knee L3,4; ankle S1.', [['c5', 'c 5'], ['c7', 'c6 7', 'c 7'], ['l3', 'l 3', 'l4'], ['s1', 's 1']]],
      ['List the features of an upper motor neuron lesion.', 'Spastic (clasp-knife) tone, pyramidal weakness, brisk reflexes with clonus, extensor plantar (Babinski), no wasting or fasciculation.', [['spastic', 'clasp', 'hypertonia', 'increased tone'], ['brisk', 'hyperreflex', 'exaggerated', 'clonus'], ['babinski', 'extensor', 'upgoing']]],
      ['Spasticity or rigidity: what\'s the difference?', 'Spasticity depends on speed: a catch then give (clasp-knife), in UMN lesions. Rigidity is the same through the whole range at any speed (lead-pipe; cogwheel with tremor), in extrapyramidal disease.', [['clasp', 'speed', 'velocity', 'catch'], ['lead', 'cogwheel', 'whole range', 'throughout', 'uniform']]],
      ['How do you grade tendon reflexes?', '0 absent, 1+ reduced, 2+ normal, 3+ brisk without clonus, 4+ brisk with clonus, 5+ sustained clonus.', [['absent', '0'], ['clonus'], ['brisk', 'normal']]],
      ['What is a positive Babinski sign and what does it mean?', 'Stroking the outer sole makes the big toe go up (dorsiflex) and the other toes fan out. It means an upper motor neuron lesion.', [['up', 'dorsiflex', 'extensor', 'extends'], ['umn', 'upper motor', 'central', 'pyramidal', 'corticospinal', 'cns']]],
      ['What are the features of a lower motor neuron lesion?', 'Wasting, fasciculations, low tone, weakness, reduced or absent reflexes, flexor or absent plantar.', [['wasting', 'atrophy'], ['fascic'], ['low tone', 'hypotonia', 'flaccid', 'reduced reflex', 'absent reflex', 'hyporeflex', 'areflex']]],
      ['What is the myopathic pattern of weakness?', 'Symmetrical proximal weakness (shoulders and hips) with normal sensation; reflexes usually kept until late; no fasciculations.', [['proximal'], ['symmetr', 'both sides', 'bilateral', 'girdle']]]
    ];
    return { id: 'motor', n: 'Motor', icon: 'arm', scene: 'body', task: 'Examine the motor system of the upper and lower limbs. Explain to the patient as you go. (Coordination, part 7 of the motor sheet, is its own station: Gait and coordination.)', sex: 'm',
      secs: ['Start', 'Muscle state', 'Muscle tone', 'Muscle power', 'Abnormal movement', 'Superficial reflexes', 'Deep reflexes', 'End'], conduct: conduct, items: items, acts: acts, scn: scn, viva: viva,
      tools: ['say', 'look', 'hands', 'hammer', 'stick'] };
  }

  /* ============ 3. Sensory ============ */
  function SENS() {
    var items = [
      I('lt-ul', 'Superficial', 'Light touch (cotton), upper limbs, both sides', 4, 'Dab, don\'t stroke. Eyes closed. "Say yes when you feel it. Does it feel the same as the other side?"', 2),
      I('lt-ll', 'Superficial', 'Light touch (cotton), lower limbs, both sides', 4, '', 2),
      I('pp-ul', 'Superficial', 'Pain: light pinprick, upper limbs, both sides', 4, 'A disposable neurotip. "Sharp or blunt?" Show them both ends with eyes open first.', 2),
      I('pp-ll', 'Superficial', 'Pain: light pinprick, lower limbs, both sides', 4, '', 2),
      I('tp-ul', 'Superficial', 'Temperature: cold (10 °C) and hot (45 °C) tubes, upper limbs', 3, '"Warm or cold?" Use both tubes.', 2),
      I('tp-ll', 'Superficial', 'Temperature: cold and hot tubes, lower limbs', 3, '', 2),
      I('distal', 'Superficial', 'Started distally, moving proximally', 3, 'Hands before arms, feet before legs: a neuropathy starts at the tips.'),
      I('level', 'Superficial', 'Checked a level (several levels up a limb or the trunk)', 3, 'Move up step by step to find where it becomes normal; on the trunk: nipple T4, umbilicus T10.'),
      I('press', 'Deep', 'Pressure sense: squeezed the muscles (arm, forearm, thigh, calf)', 4, 'Squeeze the muscle belly firmly: "Do you feel me squeezing?"'),
      I('vib-ll', 'Deep', 'Vibration (128 Hz) on bony prominences, lower limbs', 5, 'Strike the 128 Hz fork, base on the big toe or medial malleolus. "Do you feel buzzing? Tell me when it stops." If absent, go up: patella, iliac crest.', 2),
      I('vib-ul', 'Deep', 'Vibration (128 Hz), upper limbs (radial styloid, olecranon, clavicle)', 5, 'Finger tip or radial styloid first, then olecranon, then clavicle.', 2),
      I('jps-ll', 'Deep', 'Joint position and movement sense: great toe MTP joint (demonstrated with eyes open, moved up or down)', 5, 'Hold the big toe by its SIDES (not top and bottom), fix the joint above. Show "up" and "down" with eyes open, then eyes closed, small movements. If wrong, go up to the ankle.', 2),
      I('jps-ul', 'Deep', 'Joint position and movement sense: index finger MCP joint', 5, 'Same as the toe: sides of the finger, demonstrate first.', 2),
      I('cx-loc', 'Cortical', 'Tactile localisation', 1, '"Point to where I touched you."'),
      I('cx-2pt', 'Cortical', 'Two-point discrimination', 1.5, '"One point or two?" Normal at the finger tip: about 2–4 mm.'),
      I('cx-stereo', 'Cortical', 'Stereognosis (coin, key), eyes closed', 1.5, 'Object in the hand, eyes closed: "What is it?"'),
      I('cx-graph', 'Cortical', 'Graphaesthesia (letters or numbers written on the skin)', 1, 'Draw a number on the palm with a blunt end: "What number?"'),
      I('cx-prax', 'Cortical', 'Praxia (pretend to comb your hair)', 1, '"Show me how you would comb your hair."'),
      I('cx-fing', 'Cortical', 'Finger agnosia (name and identify each digit)', 1, '"Which finger am I touching?"'),
      I('cx-writ', 'Cortical', 'Agraphia (write your name and a sentence)', 1, '"Write your name and a sentence."')
    ];
    var conduct = [I('explain', 'Conduct', 'Explained the procedure to the patient', 3, ''), I('expose', 'Conduct', 'Asked the patient to expose both upper and lower limbs and most of the trunk', 2, ''),
      I('demo', 'Conduct', 'Demonstrated with the eyes open, then tested with the eyes closed', 3, 'Show the feeling on the sternum with eyes open ("this is sharp, this is blunt"), then test with eyes closed.'),
      I('compare', 'Conduct', 'Compared both sides', 2, '')];
    function stat(P, reg, s, mod) { return P.sens ? P.sens(reg, s, mod) : 'ok'; }
    function sensAct(id, tool, n, kw, mod, itU, itL, okSay, lostSay, lessSay) {
      return A(id, 'Superficial', n, tool, ['hand', 'finger', 'forearm', 'arm', 'shoulder', 'chest', 'abdomen', 'thigh', 'shin', 'foot', 'toe', 'knee', 'ankle'], kw, [],
        function (P, s, X, reg) {
          var v = stat(P, reg, s, mod), r = { say: v === 'ok' ? okSay(X) : v === 'less' ? lessSay(X) : lostSay(X), see: cap(sd(s)) + ' ' + REGN[reg] + ': ' + (v === 'ok' ? 'normal.' : v === 'less' ? 'reduced.' : 'not felt.'),
            it: UPPER[reg] ? [itU] : LOWER[reg] ? [itL] : [], map: { reg: reg, s: s, v: v, m: mod }, touch: reg + s, sens: { reg: reg, s: s, mod: mod } };
          if (reg === 'chest' || reg === 'abdomen') r.it = [];
          if (!X.closed) r.warn = 'Eyes open: ask them to close their eyes so they can\'t see what you do.';
          if (!X.exposed) r.warn = (r.warn ? r.warn + ' ' : '') + 'Expose the limbs first.';
          return r;
        }, { sided: 1, regs: 1, sens: mod });
    }
    var acts = common({ expose: 1 }).concat([
      A('s-demo', 'Start', 'Demonstrate on the sternum with eyes open', 'say', ['chest'], /(demonstrat|show you).{0,30}(first|eyes open|sternum|chest|feels like)|on (your )?(sternum|chest) first|this is (what )?(sharp|blunt|it feels)|with (your )?eyes open first/, [],
        function (P, s, X) { X.demo = true; return { say: 'Okay, that\'s sharp… and that\'s blunt.', see: 'You show each sensation on the sternum with the eyes open.' }; }),
      sensAct('s-touch', 'cotton', 'Light touch with cotton', /light touch|cotton|\btouch\b|dab|feel (this|that)/, 'touch', 'lt-ul', 'lt-ll',
        function () { return 'Yes.'; }, function () { return '…'; }, function () { return 'Yes… it\'s faint.'; }),
      sensAct('s-pin', 'pin', 'Pinprick: sharp or blunt?', /pin|neurotip|sharp or blunt|\bsharp\b|prick|\bpain\b/, 'pain', 'pp-ul', 'pp-ll',
        function () { return 'Sharp.'; }, function () { return 'Blunt?'; }, function () { return 'Sharp… but less than the other side.'; }),
      sensAct('s-hot', 'hot', 'Warm tube (45 °C): warm or cold?', /\b(hot|warm)\b|temperature|test tubes?/, 'temp', 'tp-ul', 'tp-ll',
        function () { return 'Warm.'; }, function () { return 'I don\'t know… nothing?'; }, function () { return 'Warm… I think.'; }),
      sensAct('s-cold', 'cold', 'Cold tube (10 °C): warm or cold?', /\bcold\b/, 'temp', 'tp-ul', 'tp-ll',
        function () { return 'Cold.'; }, function () { return 'I don\'t feel anything.'; }, function () { return 'Cool… not very cold.'; }),
      A('s-press', 'Deep', 'Squeeze the muscle (pressure)', 'hands', ['arm', 'forearm', 'thigh', 'shin'], /pressure|squeez.{0,15}(muscle|calf|arm|thigh|forearm)|deep pressure/, ['press'],
        function (P, s, X, reg) { var v = stat(P, reg, s, 'press'); return { say: v === 'lost' ? 'Hardly.' : 'Yes, I feel you squeezing.', see: cap(sd(s)) + ' ' + REGN[reg] + ' squeezed: ' + (v === 'lost' ? 'barely felt.' : 'felt.'), touch: reg + s }; }, { sided: 1, regs: 1 }),
      A('s-vib', 'Deep', 'Vibration: 128 Hz fork on a bony point', 'f128', ['toe', 'ankle', 'knee', 'hip', 'finger', 'wrist', 'elbow', 'shoulder'], /vibrat|128|tuning fork|buzz/, [],
        function (P, s, X, reg) {
          var v = stat(P, reg, s, 'vib');
          var r = { say: v === 'ok' ? 'Buzzing… now it stopped.' : v === 'less' ? 'A little buzzing… gone already.' : 'I feel something cold, but no buzzing.', see: cap(sd(s)) + ' ' + REGN[reg] + ': vibration ' + (v === 'ok' ? 'normal.' : v === 'less' ? 'reduced (stops early).' : 'absent.'),
            it: UPPER[reg] ? ['vib-ul'] : ['vib-ll'], map: { reg: reg, s: s, v: v, m: 'vib' }, touch: reg + s, sens: { reg: reg, s: s, mod: 'vib' } };
          if (!X.closed) r.warn = 'Eyes closed, so they report the buzz, not the sight of the fork.';
          return r;
        }, { sided: 1, regs: 1, sens: 'vib' }),
      A('s-jps', 'Deep', 'Joint position: move the toe or finger up or down', 'hands', ['toe', 'finger'], /joint position|propriocept|position sense|(move|moving) (your |the )?(big )?(toe|finger)|up or down|which way|movement sense|is it moving/, [],
        function (P, s, X, reg) {
          var v = stat(P, reg, s, 'jps'), dir = Math.random() < 0.5 ? 'up' : 'down', ans = v === 'ok' ? dir : v === 'less' ? (Math.random() < 0.5 ? dir : (dir === 'up' ? 'down' : 'up')) : (dir === 'up' ? 'down' : 'up');
          if (/moving|movement/.test(X.text || '')) return { say: v === 'lost' ? 'Is it? I can\'t tell.' : 'Yes, it\'s moving.', see: cap(sd(s)) + ' ' + REGN[reg] + ', movement sense: ' + (v === 'lost' ? 'can\'t tell it moved.' : 'feels the movement.'), it: reg === 'toe' ? ['jps-ll'] : ['jps-ul'], inset: { k: 'foot', mode: 'jps', dir: dir, s: s, finger: reg === 'finger' }, nocredit: !X.closed, warn: X.closed ? '' : 'Eyes closed for movement sense.' };
          var r = { say: cap(ans) + '.', see: cap(sd(s)) + ' ' + REGN[reg] + ' moved ' + dir + ': patient says "' + ans + '" (' + (ans === dir ? (v === 'less' ? 'right this time, but unsure' : 'correct') : 'wrong') + ').',
            it: reg === 'toe' ? ['jps-ll'] : ['jps-ul'], inset: { k: 'foot', mode: 'jps', dir: dir, s: s, finger: reg === 'finger' }, map: { reg: reg, s: s, v: v, m: 'jps' }, sens: { reg: reg, s: s, mod: 'jps' } };
          if (!X.closed) { r.warn = 'Their eyes are open: they can see the toe. Demonstrate with eyes open, then test with eyes closed.'; r.nocredit = 1; }
          return r;
        }, { sided: 1, regs: 1, sens: 'jps' }),
      A('s-loc', 'Cortical', 'Tactile localisation: point to where I touched', 'say', ['hand', 'arm', 'forearm'], /localis|localiz|where (did|i) (i )?touch|point to where/, ['cx-loc'], function (P, s, X) { return cort(P, s, 'Here.', 'Points to the exact spot.'); }, { noside: 1 }),
      A('s-2pt', 'Cortical', 'Two-point discrimination', 'say', ['finger', 'hand'], /two ?point|2 ?point/, ['cx-2pt'], function (P, s) { return cort(P, s, 'Two.', 'Tells one point from two at 3 mm on the finger tip.'); }, { noside: 1 }),
      A('s-stereo', 'Cortical', 'Coin in the hand, eyes closed: what is it?', 'coin', ['hand'], /stereogno|\bcoin\b|\bkey\b|identify (the|this) object|what is (this|it) in your hand/, ['cx-stereo'], function (P, s) { return cort(P, s, 'A coin.', 'Names the coin by feel.'); }, { noside: 1 }),
      A('s-graph', 'Cortical', 'Write a number on the palm', 'pen', ['hand'], /graph(a)?esthes|writ\w*.{0,15}(number|letter).{0,15}(palm|hand|skin)|draw.{0,10}number|number on (your )?(palm|hand)|(what|which) (number|letter).{0,25}(palm|hand|draw|writ)|writing on (your )?(palm|hand)/, ['cx-graph'], function (P, s) { return cort(P, s, 'A three.', 'Reads the number 3 drawn on the palm.'); }, { noside: 1 }),
      A('s-prax', 'Cortical', 'Pretend to comb your hair', 'say', [], /praxi|apraxi|comb your hair|brush your teeth|pretend to/, ['cx-prax'], function (P, s) { return cort(P, s, 'Like this.', 'Mimes combing the hair correctly.'); }, { noside: 1 }),
      A('s-fing', 'Cortical', 'Which finger am I touching?', 'say', ['finger'], /finger agnosia|name (your|each|the) fingers?|which finger|identify (each|the) (finger|digit)/, ['cx-fing'], function (P, s) { return cort(P, s, 'The index finger.', 'Names each finger correctly.'); }, { noside: 1 }),
      A('s-writ', 'Cortical', 'Write your name and a sentence', 'pen', [], /agraphi|write your name|write a sentence|write (something|down)/, ['cx-writ'], function (P, s) { return cort(P, s, '', 'Writes their name and a sentence normally.'); }, { noside: 1 })
    ]);
    function cort(P, s, say, see) {
      var bad = P.hemi;
      if (bad) return { say: 'I\'m not sure, doctor.', see: 'Can\'t do it with the ' + sd(bad) + ' hand: but primary sensation is reduced there, so this can\'t be judged.', warn: 'Test cortical sensation only when primary sensation is normal or only mildly affected.' };
      return { say: say, see: see };
    }
    var scn = [
      { id: 'normal', n: 'Classmate volunteer (normal)', P: {}, dx: { name: 'Normal sensory examination', accept: [['normal', 'no abnormal', 'intact', 'no deficit', 'nad', 'unremarkable', 'nothing abnormal']] }, teach: 'Every modality normal on both sides. Marks are for the method: demonstrate, eyes closed, distal to proximal, compare sides, find a level.' },
      { id: 'neuro', n: 'Burning, numb feet (diabetic)', P: { sens: function (reg, s, mod) {
          if (mod === 'vib') return reg === 'toe' || reg === 'ankle' ? 'lost' : reg === 'finger' || reg === 'knee' ? 'less' : 'ok';
          if (mod === 'jps') return reg === 'toe' ? 'less' : 'ok';
          if (reg === 'foot' || reg === 'toe') return 'lost';
          if (reg === 'shin' || reg === 'hand' || reg === 'finger') return 'less';
          return 'ok'; } },
        dx: { name: 'Length-dependent peripheral (sensory) polyneuropathy: glove and stocking loss', accept: [['neuropath', 'polyneuropath', 'glove', 'stocking', 'peripheral nerve']] },
        teach: 'All modalities are lost in the feet and reduced up to mid-shin and in the hands, symmetrically: glove and stocking. Vibration is lost at the toes and ankles, reduced at the knee. Starting distally is what finds it.' },
      { id: 't10', n: 'Numb legs after a fall', P: { sens: function (reg) { return LOWER[reg] ? 'lost' : reg === 'abdomen' ? 'less' : 'ok'; } },
        dx: { name: 'Sensory level at T10 (spinal cord lesion)', accept: [['t10', 't 10', 'umbilicus', 'spinal cord', 'cord lesion', 'sensory level', 'thoracic cord']] },
        teach: 'Every modality is lost in both legs, with a level at the umbilicus (T10) on both sides: a spinal cord lesion. Checking a level up the trunk is what shows it.' },
      { id: 'hemi', n: 'Numb left side after a stroke', P: { hemi: 'L', sens: function (reg, s) { return s === 'L' ? 'less' : 'ok'; } },
        dx: { name: 'Left hemisensory loss: lesion in the right hemisphere (thalamus, internal capsule or parietal cortex)', accept: [['left'], ['hemi', 'hemisensory', 'half', 'thalam', 'parietal', 'cortex', 'cortical', 'capsule', 'cerebral', 'brain', 'stroke']] },
        teach: 'Every modality is reduced over the whole left arm, trunk and leg: a lesion in the right hemisphere. Cortical tests can\'t be judged when primary sensation is reduced.' },
      { id: 'dc', n: 'Unsteady in the dark (vitamin B12 low)', P: { sens: function (reg, s, mod) { if (mod === 'vib') return LOWER[reg] ? 'lost' : reg === 'finger' ? 'less' : 'ok'; if (mod === 'jps') return reg === 'toe' ? 'lost' : 'ok'; return 'ok'; } },
        dx: { name: 'Dorsal (posterior) column loss: vibration and joint position, e.g. subacute combined degeneration (B12)', accept: [['dorsal', 'posterior column', 'column', 'b12', 'subacute', 'sacd', 'tabes', 'proprioceptive']] },
        teach: 'Vibration and joint position are lost in the legs while touch, pin and temperature are normal: the dorsal columns are hit and the spinothalamic tracts are spared.' }
    ];
    var viva = [
      ['Which pathway carries vibration and joint position, and where does it cross?', 'The dorsal columns (medial lemniscus); they cross in the medulla.', [['dorsal', 'posterior column', 'lemnisc'], ['medulla']]],
      ['Which pathway carries pain and temperature, and where does it cross?', 'The spinothalamic tract; it crosses in the cord within a segment or two of entering.', [['spinothalamic', 'lateral spinothalamic', 'anterolateral'], ['cord', 'segment', 'spinal']]],
      ['Why do you test from distal to proximal?', 'Length-dependent neuropathy affects the longest nerves first (glove and stocking), so loss starts at the tips; you then move up to find the level.', [['neuropath', 'glove', 'stocking', 'longest', 'length']]],
      ['Which fork for vibration, and where do you put it?', '128 Hz, on bony prominences: the big toe or medial malleolus first, then up (patella, iliac crest); in the arm the radial styloid, olecranon, clavicle.', [['128'], ['bony', 'bone', 'malleol', 'toe', 'prominence']]],
      ['When do you test cortical sensation?', 'Only when primary sensation is normal or only mildly affected.', [['primary', 'normal', 'intact', 'mild']]],
      ['Name three cortical sensations.', 'Tactile localisation, two-point discrimination, stereognosis, graphaesthesia (also finger agnosia).', [['two point', '2 point', 'discrimin'], ['stereogn'], ['graph', 'localis', 'localiz', 'agnosia']]],
      ['Which dermatome is at the nipple, and which at the umbilicus?', 'Nipple T4, umbilicus T10.', [['t4', 't 4'], ['t10', 't 10']]]
    ];
    return { id: 'sens', n: 'Sensory', icon: 'hand', scene: 'body', task: 'Examine the sensory system of the limbs. Explain and demonstrate as you go.', sex: 'f',
      secs: ['Start', 'Superficial', 'Deep', 'Cortical', 'End'], conduct: conduct, items: items, acts: acts, scn: scn, viva: viva,
      tools: ['say', 'cotton', 'pin', 'hot', 'cold', 'hands', 'f128', 'coin', 'pen'] };
  }

  /* ============ 4. Gait and coordination ============ */
  function GAIT() {
    var items = [
      I('walk', 'Gait', 'Walking: observed the gait (walk, turn, come back)', 8, 'Walk a few metres, turn, come back. Look at posture, base (width), stride, arm swing, turning.'),
      I('tandem', 'Gait', 'Walking on a straight line (heel to toe) for ataxia', 8, '"Walk along this line, heel touching toe." Stay close to catch.'),
      I('rom-open', 'Romberg', 'Romberg: feet together, eyes open, assured the patient is stable', 6, 'Feet together, arms by the sides, eyes open. They must be steady before you go on: if not, it is not a Romberg test.'),
      I('rom-closed', 'Romberg', 'Romberg: then closed the eyes (positive if worse with eyes closed)', 6, '"Now close your eyes." Arms ready around them. Positive = falls or sways a lot only with eyes closed: proprioceptive (sensory) ataxia.'),
      I('dysd', 'Coordination', 'Diadochokinesia: rapid alternating movements (hands on the thighs)', 8, '"Pat your thigh with your palm, then the back of your hand, as fast as you can." Each hand; irregular and slow on a cerebellar side.', 2),
      I('f2f', 'Coordination', 'Finger to finger (eyes open)', 6, 'Hold your finger at arm\'s length: "Touch my finger with yours." Move your finger between touches.', 2),
      I('f2n-open', 'Coordination', 'Finger to nose, eyes open', 6, '"Touch my finger, then your nose, back and forth." Your finger at the full stretch of their arm. Watch for intention tremor and past-pointing.', 2),
      I('f2n-closed', 'Coordination', 'Finger to nose repeated with the eyes closed', 4, 'Arm out to the side, eyes closed: "Touch your nose."', 2),
      I('hks', 'Coordination', 'Heel-knee-shin, lying supine (compare)', 8, 'Lying flat: "Put your right heel on your left knee and slide it down your shin to the foot, then back." Each side.', 2)
    ];
    var conduct = [I('explain', 'Conduct', 'Explained the procedure to the patient', 4, ''), I('safe', 'Conduct', 'Stood close to keep the patient safe', 3, 'Stand close with your arms ready during walking and Romberg.'),
      I('compare', 'Conduct', 'Compared right and left', 3, '')];
    function G(P) { return P.gait || 'normal'; }
    var acts = common({}).concat([
      A('g-safe', 'Start', 'Tell them you will stand close to catch them', 'say', [], /(stand|be|stay|im) (close|near|next to|beside|right here)|catch you|wont let you fall|safety|arms (ready|around)/, ['safe'],
        function (P, s, X) { X.safe = true; return { say: 'Thanks, doctor.', see: 'You stand close, arms ready.' }; }),
      A('g-walk', 'Gait', 'Walk to the end of the room, turn, come back', 'say', ['foot', 'body'], /walk (normally|to|across|up|down|for me|a few)|walk.{0,20}(turn|come back)|\bgait\b|let me see you walk|walk around/, ['walk'],
        function (P, s, X) {
          var g = G(P), t = { normal: 'Normal gait: upright, normal base and stride, symmetrical arm swing, turns smoothly.', cereb: 'Broad-based and unsteady, lurching and veering to the ' + sd(P.side) + '.', sensory: 'Broad-based, high-stepping and stamping, eyes on the floor.', park: 'Stooped, small shuffling steps, little arm swing on the right, turns in several small steps (en bloc); hurries forward (festination).' }[g];
          var r = { see: t, inset: { k: 'walk', g: g, side: P.side } };
          if (!X.safe) r.warn = 'Stand close enough to catch them.';
          return r;
        }),
      A('g-tandem', 'Gait', 'Heel-to-toe walk along a straight line', 'say', ['foot'], /heel.{0,6}(to|and).{0,6}toe|tandem|straight line|along (a|the|this) line/, ['tandem'],
        function (P) { var g = G(P); return { see: { normal: 'Walks the line heel-to-toe without stepping off.', cereb: 'Can\'t: steps off the line, falling to the ' + sd(P.side) + '.', sensory: 'Unsteady, needs to watch the feet; steps off.', park: 'Slow and short-stepped, but stays on the line.' }[g], inset: { k: 'walk', g: g, tandem: 1, side: P.side } }; }),
      A('g-rom', 'Romberg', 'Romberg: feet together, eyes open', 'say', ['foot'], /romberg|feet together|stand with (your )?feet/, ['rom-open'],
        function (P, s, X) {
          var g = G(P); X.rom = 1;
          var r = { see: g === 'cereb' ? 'Sways even with the eyes open; widens the feet to stay up. (Unsteady with eyes open: this is not a Romberg test.)' : 'Feet together, eyes open: steady.', inset: { k: 'romberg', sway: g === 'cereb' ? 0.6 : 0.05 } };
          if (!X.safe) r.warn = 'Stand close with your arms ready before you go on.';
          return r;
        }, { noside: 1 }),
      A('g-romc', 'Romberg', 'Romberg: now close your eyes', 'say', [], /romberg.{0,20}(eyes closed|close)|(close|shut) (your )?eyes.{0,30}(feet together|stand|romberg)/, ['rom-closed'],
        function (P, s, X) { X.rom = 2; var r = romClosed(P, X); r.see += ' Then they open their eyes again.'; X.closed = false; return r; }, { noside: 1 }),
      A('g-dysd', 'Coordination', 'Rapid alternating movements on the thigh', 'say', ['hand'], /rapid(ly)? alternat|dysdiadoch|diadoch|(hands?|palms?) on (your )?thighs?|flip (your )?hands?|pat (your )?thighs?|front and back of (your )?hand/, ['dysd'],
        function (P, s) { var bad = G(P) === 'cereb' && P.side === s, sl = G(P) === 'park'; return { see: cap(sd(s)) + ' hand: ' + (bad ? 'slow, irregular and clumsy (dysdiadochokinesia).' : sl ? 'slow, and the movements get smaller, but regular.' : 'fast and regular.'), inset: { k: 'dysd', bad: bad, slow: sl } }; }, { sided: 1, sideWord: 'hand' }),
      A('g-f2f', 'Coordination', 'Touch my finger with yours', 'finger', ['hand', 'finger'], /finger to finger|touch my finger(?!.{0,20}nose)|follow my finger with (your|yours)|my finger with your (finger|index)/, ['f2f'],
        function (P, s) { var bad = G(P) === 'cereb' && P.side === s; return { see: cap(sd(s)) + ' arm: ' + (bad ? 'a tremor that grows near your finger, and overshoots it.' : 'accurate and smooth.'), inset: { k: 'f2n', bad: bad, f2f: 1 } }; }, { sided: 1, sideWord: 'arm' }),
      A('g-f2n', 'Coordination', 'Finger to nose (eyes open; then again eyes closed)', 'finger', ['head', 'hand', 'finger'], /finger.{0,6}(to|and).{0,6}nose|touch (your|my) nose|nose.{0,15}my finger/, [],
        function (P, s, X) {
          var g = G(P), bad = g === 'cereb' && P.side === s, sens = g === 'sensory' && X.closed;
          return { see: cap(sd(s)) + ' arm, eyes ' + (X.closed ? 'closed' : 'open') + ': ' + (bad ? 'intention tremor near the target and past-pointing.' : sens ? 'misses the nose by a few centimetres.' : g === 'park' ? 'slow but accurate.' : 'accurate and smooth.'),
            it: [X.closed ? 'f2n-closed' : 'f2n-open'], inset: { k: 'f2n', bad: bad || sens, closed: X.closed } };
        }, { sided: 1, sideWord: 'arm' }),
      A('g-lie', 'Coordination', 'Ask the patient to lie flat on the bed', 'say', [], /lie (down|flat|on (your|the) back)|supine|on the (bed|couch)/, [],
        function (P, s, X) { X.lying = true; return { say: ok(), see: 'Lying flat (supine).' }; }),
      A('g-hks', 'Coordination', 'Heel down the shin', 'say', ['knee', 'shin', 'foot'], /heel.{0,10}(knee|shin)|knee.{0,6}(to|and).{0,6}(heel|shin)|slide (your )?heel/, ['hks'],
        function (P, s, X) {
          var bad = G(P) === 'cereb' && P.side === s;
          var r = { see: cap(sd(s)) + ' heel: ' + (bad ? 'wobbles and falls off the shin.' : 'slides smoothly down the shin.'), inset: { k: 'hks', bad: bad } };
          if (!X.lying) r.warn = 'Heel-knee-shin is done lying supine: ask them to lie down first.';
          return r;
        }, { sided: 1, sideWord: 'heel' })
    ]);
    function romClosed(P, X) {
      var g = G(P);
      var r = { see: g === 'sensory' ? 'Eyes closed: sways and starts to fall; you catch them. Romberg POSITIVE (steady with eyes open, falls with eyes closed): proprioceptive ataxia.' : g === 'cereb' ? 'About as unsteady as with the eyes open: not worse, so Romberg is negative (the problem is cerebellar).' : 'Eyes closed: still steady. Romberg negative.', inset: { k: 'romberg', closed: 1, sway: g === 'sensory' ? 1 : g === 'cereb' ? 0.6 : 0.08, fall: g === 'sensory' } };
      if (!X.rom) { r.warn = 'Do the Romberg with the eyes open first, and make sure they are steady.'; }
      if (!X.safe) r.warn = (r.warn ? r.warn + ' ' : '') + 'Stand close: they could fall.';
      return r;
    }
    acts[2].r = (function (orig) { return function (P, s, X) { if (X.rom === 1) { X.rom = 2; var r = romClosed(P, X); r.it = ['rom-closed']; r.see += ' Then they open their eyes again.'; X.closed = false; return r; } return orig(P, s, X); }; })(acts[2].r);   // "close your eyes" during the Romberg
    var scn = [
      { id: 'normal', n: 'Classmate volunteer (normal)', P: {}, dx: { name: 'Normal gait and coordination', accept: [['normal', 'no abnormal', 'intact', 'no deficit', 'nad', 'unremarkable', 'nothing abnormal']] }, teach: 'Normal gait, tandem walk, Romberg negative and smooth coordination on both sides.' },
      { id: 'cereb', n: 'Unsteady, falls to the left', P: { gait: 'cereb', side: 'L' }, dx: { name: 'Left cerebellar lesion (ipsilateral cerebellar signs)', accept: [['left'], ['cerebell']] },
        teach: 'Left-sided intention tremor, past-pointing, dysdiadochokinesia and heel-shin ataxia, a broad-based gait veering left, and unsteady even with eyes open (Romberg not positive). Cerebellar signs are on the same side as the lesion.' },
      { id: 'sensory', n: 'Falls in the dark', P: { gait: 'sensory' }, dx: { name: 'Sensory (proprioceptive) ataxia: Romberg positive, e.g. dorsal column disease or neuropathy', accept: [['sensory ataxia', 'propriocep', 'dorsal column', 'posterior column', 'romberg positive', 'positive romberg', 'neuropath', 'sensory']] },
        teach: 'Steady with the eyes open, falls with them closed (Romberg positive); finger-nose fine until the eyes close; stamping broad gait. The eyes are standing in for lost joint position sense.' },
      { id: 'park', n: 'Slow, shuffling walk', P: { gait: 'park' }, dx: { name: 'Parkinsonian gait', accept: [['parkinson', 'extrapyramidal', 'basal ganglia']] },
        teach: 'Stooped posture, shuffling small steps, reduced arm swing, turning en bloc and festination. Coordination is slow but accurate; Romberg is negative.' }
    ];
    var viva = [
      ['What is a positive Romberg test and what does it show?', 'Steady with the eyes open, loses balance only with the eyes closed: sensory (proprioceptive) ataxia, e.g. dorsal column disease or neuropathy. It is not a cerebellar test.', [['closed'], ['propriocep', 'sensory', 'dorsal', 'posterior column', 'neuropath']]],
      ['List the cerebellar signs.', 'Dysdiadochokinesia, ataxia (broad-based gait), nystagmus, intention tremor, slurred (scanning) speech, hypotonia; past-pointing.', [['dysdiadocho', 'diadocho', 'rapid alternating'], ['intention', 'past point'], ['nystagmus', 'ataxi', 'scanning', 'slurred', 'broad']]],
      ['A cerebellar hemisphere lesion: which side are the signs?', 'The same side as the lesion (ipsilateral).', [['same', 'ipsilateral']]],
      ['Describe a Parkinsonian gait.', 'Stooped, shuffling small steps, reduced arm swing, festination, turning en bloc, trouble starting.', [['shuffl', 'small step'], ['arm swing', 'festina', 'stoop', 'en bloc']]],
      ['Why do you stand close during Romberg?', 'Safety: the patient may fall when they close their eyes.', [['fall', 'safe', 'catch']]],
      ['What is dysdiadochokinesia?', 'Being unable to do rapid alternating movements well: a cerebellar sign.', [['rapid', 'alternat'], ['cerebell']]]
    ];
    return { id: 'gait', n: 'Gait and coordination', icon: 'walk', scene: 'body', task: 'Examine the gait and coordination (cerebellar function). Keep the patient safe.', sex: 'm',
      secs: ['Start', 'Gait', 'Romberg', 'Coordination', 'End'], conduct: conduct, items: items, acts: acts, scn: scn, viva: viva, tools: ['say', 'finger'] };
  }

  /* ============ 5. Mental state ============ */
  function MSE() {
    var items = [
      I('loc', 'Consciousness', 'Level of consciousness: awake and alert, agitated, lethargic, comatose', 4, 'Watch first: eyes open by themselves? Alert, drowsy, agitated?'),
      I('gcs', 'Consciousness', 'Glasgow coma scale (eyes, verbal, motor)', 4, 'Eyes 1–4 (4 open by themselves), verbal 1–5 (5 oriented, 4 confused), motor 1–6 (6 obeys commands). Total 3–15.', 3),
      I('or-time', 'Orientation', 'Orientation to time', 3, '"What day is it today? What month, what year? Morning or afternoon?"'),
      I('or-place', 'Orientation', 'Orientation to place', 3, '"Where are we now? Which city?"'),
      I('or-person', 'Orientation', 'Orientation to person', 3, '"What\'s your name? Who am I?"'),
      I('con-7', 'Concentration', 'Serial 7s (or 3s)', 3, '"Take 7 from 100, and keep taking 7 away." 93, 86, 79, 72, 65.'),
      I('con-world', 'Concentration', '"WORLD" backwards', 3, '"Spell WORLD. Now backwards." D-L-R-O-W.'),
      I('con-months', 'Concentration', 'Months of the year backwards', 3, '"Say the months backwards, from December."'),
      I('lang-comp', 'Language', 'Comprehension (follows a command)', 3, 'A two- or three-step command: "Touch your nose, then your left ear."'),
      I('lang-fluent', 'Language', 'Spontaneous, fluent speech with appropriate content', 3, 'An open question: "Tell me how you got here today." Listen: fluent? makes sense?'),
      I('lang-rep', 'Language', 'Repetition', 2, '"Repeat after me: no ifs, ands or buts."'),
      I('lang-name', 'Language', 'Naming objects', 2, 'Point to a pen and a watch: "What is this?"'),
      I('lang-read', 'Language', 'Reading', 1, 'Show "CLOSE YOUR EYES": "Read this and do what it says."'),
      I('lang-write', 'Language', 'Writing', 1, '"Write a sentence for me."'),
      I('speech', 'Speech', 'Speech: volume, rate, dysarthria', 6, 'Listen to the voice through the talk; ask them to say "British constitution" or "baby hippopotamus" for articulation.'),
      I('mem-reg', 'Memory', 'Short-term memory: gave 3 objects (registration)', 4, '"Remember these three words: apple, table, penny. Say them back now."'),
      I('mem-recall', 'Memory', 'Recalled the 3 objects at 3 and 5 minutes', 6, 'Do other tests in between, then: "What were the three words?"'),
      I('mem-hist', 'Memory', 'Long-term memory: historical events', 3, '"Tell me an important event in history you remember."'),
      I('mem-pers', 'Memory', 'Long-term memory: personal events', 3, '"Where were you born? Where did you go to school?" (Something you can check.)')
    ];
    var conduct = [I('explain', 'Conduct', 'Introduced yourself and explained the assessment', 6, '"I\'d like to ask some questions to check your memory and concentration; some may seem simple."'), I('thank', 'Conduct', 'Thanked the patient', 4, '')];
    function ans(P, k, d) { return (P.a && P.a[k]) || d; }
    var D = new Date(), DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var today = DAYS[D.getDay()] + ', ' + D.getDate() + ' ' + MON[D.getMonth()] + ' ' + D.getFullYear();
    function line(P, k, d, see, it, extra) { var a = ans(P, k, d); return function () { var r = { say: a.say || a, see: a.see || see, it: it || [], face: (P.drowsy ? 'drowsy' : 'talk') }; if (extra) extra(r); return r; }; }
    var acts = common({}).concat([
      A('m-loc', 'Consciousness', 'Watch: awake and alert? eyes open by themselves?', 'look', ['face'], /(level of )?conscious|alert|awake|(look at|observe|watch) (the )?patient|agitat|letharg|drows/, ['loc'],
        function (P) { return { see: ans(P, 'loc', 'Awake and alert; eyes open by themselves; calm and cooperative.'), face: P.drowsy ? 'drowsy' : 'rest', gcs: 'E' }; }),
      A('m-gcs', 'Consciousness', 'Score the GCS: eyes, verbal, motor', 'say', [], /\bgcs\b|glasgow|coma scale/, [],
        function () { return { see: 'Score it from what you see: eye opening (watch), verbal (orientation questions) and motor (give a command, e.g. "squeeze my fingers"). Write the total in your findings.' }; }),
      A('m-obey', 'Consciousness', 'Give a command: squeeze my fingers / show me two fingers', 'say', [], /squeeze my (fingers|hand)|show me two fingers|raise your (arm|hand)|obey|follow (a|this|my) command|wiggle your (toes|fingers)/, [],
        function (P) { return { say: '', see: ans(P, 'obey', 'Squeezes your fingers and lets go when asked: obeys commands.'), gcs: 'M' }; }),
      A('m-time', 'Orientation', 'What day is it? Month? Year?', 'say', [], /(what|which) (day|date|month|year|time)|what time is it|day of the week|todays date|what is the date/, ['or-time'], line(P0(), 'time', 'It\'s ' + today + '.', 'Oriented to time.', ['or-time'], function (r) { r.gcs = 'V'; })),
      A('m-place', 'Orientation', 'Where are we now?', 'say', [], /where are (we|you)( now)?|what (place|city|hospital|building|town) is this|name of (this|the) (place|hospital|city)|what is this place/, ['or-place'], null),
      A('m-person', 'Orientation', 'What\'s your name? Who am I?', 'say', [], /whats your name|your name|who am i|who is (that|this)|who are you|how old are you|your age/, ['or-person'], null),
      A('m-s7', 'Concentration', 'Serial 7s from 100', 'say', [], /serial (7|seven|3|three)|(take|subtract|count back|minus).{0,20}(7|seven|3|three)|100 (minus|take)|from (a )?(100|hundred)/, ['con-7'], null),
      A('m-world', 'Concentration', 'Spell WORLD backwards', 'say', [], /world backwards?|spell world|d l r o w|dlrow/, ['con-world'], null),
      A('m-months', 'Concentration', 'Months of the year backwards', 'say', [], /months.{0,20}backwards?|backwards.{0,20}months|from december/, ['con-months'], null),
      A('m-comp', 'Language', 'Touch your nose, then your left ear', 'say', [], /touch your (nose|ear|chin)|point to (the|your)|close your eyes and open your mouth|pick up|follow (this|my) (command|instruction)|(two|three|2|3) ?(stage|step)/, ['lang-comp'], null),
      A('m-fluent', 'Language', 'Tell me how you got here today', 'say', [], /tell me (about|what|how)|how did you (get|come) here|describe|what happened|what brings you|talk to me|how are you( feeling)?/, ['lang-fluent'], null),
      A('m-rep', 'Language', 'Repeat after me: no ifs, ands or buts', 'say', [], /repeat (after me|this|the phrase|that)|no ifs|ifs ands/, ['lang-rep'], null),
      A('m-name', 'Language', 'What is this? (pen, watch)', 'say', [], /what is this|what do you call|name (this|these|the) (object|thing)|name objects|(this|a) (pen|watch)/, ['lang-name'], null),
      A('m-read', 'Language', 'Read this and do what it says', 'say', [], /read (this|the|aloud|out)|read and (do|obey)/, ['lang-read'], null),
      A('m-write', 'Language', 'Write a sentence', 'say', [], /write (a sentence|your name|something|down)/, ['lang-write'], null),
      A('m-speech', 'Speech', 'Say "British constitution"', 'say', [], /speech|dysarthri|volume|british constitution|baby hippopotamus|biblical|articulat/, ['speech'], null),
      A('m-reg', 'Memory', 'Remember three words: apple, table, penny', 'say', [], /remember (these|this|three|3|the following)|(three|3) (words|objects|things)|apple.{0,10}table|ill give you (three|3)/, ['mem-reg'],
        null),
      A('m-recall', 'Memory', 'What were the three words?', 'say', [], /(what were|recall|repeat|remember) (the|those)? ?(three|3)? ?(words|objects|things)|do you remember the (words|objects)|the (three|3) (words|objects) (from|i gave)/, [], null),
      A('m-hist', 'Memory', 'An important historical event you remember', 'say', [], /histor|world war|moon landing|(important|big|famous) event|what happened in (19|20)|who (was|is) the (president|king)/, ['mem-hist'], null),
      A('m-pers', 'Memory', 'Where were you born? Which school?', 'say', [], /where were you born|your (wedding|birthday|school|children|address|job)|what did you (eat|have) for (breakfast|lunch|dinner)|where (do|did) you (live|go to school|grow up|work)/, ['mem-pers'], null)
    ]);
    function P0() { return {}; }
    var DEF = {   // the normal answers; a patient's own answers (P.a) replace them
      time: { say: 'It\'s ' + today + '.', see: 'Oriented to time.' }, place: { say: 'We\'re in the clinical skills lab, at the hospital.', see: 'Oriented to place.' }, person: { say: 'I\'m {name}. And you\'re the doctor.', see: 'Oriented to person.' },
      s7: { say: '93… 86… 79… 72… 65.', see: 'Serial 7s correct.' }, world: { say: 'W-O-R-L-D. Backwards: D… L… R… O… W.', see: 'Correct.' }, months: { say: 'December, November, October, September, August, July, June…', see: 'Correct.' },
      comp: { say: '', see: 'Touches the nose, then the left ear: follows a two-step command.' }, fluent: { say: 'I came by bus this morning. I\'m a bit nervous about my exams, but otherwise fine.', see: 'Fluent, sensible speech with appropriate content.' },
      rep: { say: 'No ifs, ands or buts.', see: 'Repeats it exactly.' }, name: { say: 'A pen. And that\'s a watch.', see: 'Names both.' }, read: { say: '', see: 'Reads "CLOSE YOUR EYES" and closes them.' },
      write: { say: '', see: 'Writes: "Today is a sunny day." A full, sensible sentence.' }, speech: { say: 'British constitution.', see: 'Normal volume and rate; clear articulation: no dysarthria.' },
      reg: { say: 'Apple, table, penny.', see: 'Registers all three.' }, recall: { say: 'Apple… table… penny.', see: 'Recalls 3 of 3.' }, hist: { say: 'The Second World War ended in 1945. And I remember the first moon landing, in 1969.', see: 'Gives a correct historical event.' },
      pers: { say: 'I was born in Ismailia, and went to school there.', see: 'Gives clear personal history.' }
    };
    var KEY = { 'm-time': 'time', 'm-place': 'place', 'm-person': 'person', 'm-s7': 's7', 'm-world': 'world', 'm-months': 'months', 'm-comp': 'comp', 'm-fluent': 'fluent', 'm-rep': 'rep', 'm-name': 'name', 'm-read': 'read', 'm-write': 'write', 'm-speech': 'speech', 'm-reg': 'reg', 'm-recall': 'recall', 'm-hist': 'hist', 'm-pers': 'pers' };
    acts.forEach(function (a) {
      var k = KEY[a.id]; if (!k) return;
      a.r = function (P, s, X) {
        var o = (P.a && P.a[k]) || DEF[k], r = { say: o.say, see: o.see, face: P.drowsy ? 'drowsy' : 'talk', it: [] };
        if (k === 'time' || k === 'place' || k === 'person') r.gcs = 'V';
        if (k === 'comp') r.gcs = 'M';
        if (k === 'reg') X.regAt = X.n;
        if (k === 'recall') {
          if (X.regAt == null) return { say: 'What words? You didn\'t give me any.', see: 'Give the three words first.' };
          if (X.n - X.regAt < 4) { r.warn = 'Too soon: do a few other tests first (they stand in for the 3–5 minutes).'; r.nocredit = 1; r.see = 'Recall checked too early.'; }
          else r.it = ['mem-recall'];
        }
        return r;
      };
    });
    var scn = [
      { id: 'normal', n: 'Classmate volunteer (normal)', P: {}, dx: { name: 'Normal mental state: alert, GCS 15, oriented, normal attention, language, speech and memory', accept: [['normal', 'no abnormal', 'intact', 'gcs 15', '15 15', 'unremarkable', 'nothing abnormal']] }, teach: 'Alert, GCS 15 (E4 V5 M6), oriented in time, place and person, serial 7s and WORLD backwards correct, fluent language, no dysarthria, recall 3/3.' },
      { id: 'delir', n: 'Confused overnight on the ward', P: { drowsy: 1, a: {
          loc: 'Drowsy (lethargic): the eyes drift shut mid-sentence and open when you speak; picks at the sheets.',
          obey: 'Squeezes your fingers after a delay: obeys commands.',
          time: { say: 'It\'s… Monday? It\'s night, I think.', see: 'Disoriented to time.' }, place: { say: 'Am I at home? …a hotel?', see: 'Disoriented to place.' }, person: { say: '{name}… yes, {name}.', see: 'Knows their own name.' },
          s7: { say: '93… 85… um… 70…', see: 'Can\'t keep serial 7s going: poor attention.' }, world: { say: 'W… O… I\'m tired.', see: 'Can\'t do it.' }, months: { say: 'December, November… June?', see: 'Loses the sequence.' },
          comp: { say: '', see: 'Touches the nose, then forgets the second step.' }, fluent: { say: 'The man… the bus was… where\'s my wife?', see: 'Rambling, drifting speech; loses the thread.' },
          speech: { say: 'British… constitution.', see: 'Slow and soft, slightly slurred.' }, reg: { say: 'Apple… table… penny.', see: 'Registers them slowly.' }, recall: { say: 'What words?', see: 'Recalls 0 of 3.' },
          hist: { say: 'I don\'t know.', see: 'Can\'t answer.' }, pers: { say: 'I was born in… Ismailia.', see: 'Partly answers.' } } },
        dx: { name: 'Delirium (acute confusional state): drowsy, inattentive, disoriented; GCS 13 (E3 V4 M6)', accept: [['delirium', 'acute confusion', 'confusional', 'encephalopathy']] },
        teach: 'Reduced consciousness and poor attention are the key: drowsy, can\'t do serial 7s or WORLD backwards, disoriented, rambling. GCS E3 V4 M6 = 13. Look for the cause (infection, drugs, low sodium, hypoxia).' },
      { id: 'dementia', n: 'Forgetful for two years', P: { a: {
          time: { say: 'It\'s… 1998? Or is it?', see: 'Disoriented to the year.' }, place: { say: 'This is… a school? A hospital, maybe.', see: 'Unsure of the place.' },
          s7: { say: '93… 84… 78…', see: 'Errors in serial 7s.' }, world: { say: 'D… R… O… L… W.', see: 'Errors.' }, months: { say: 'December, November, October… I forget.', see: 'Stops early.' },
          fluent: { say: 'I went to the… the thing… where you buy bread.', see: 'Fluent but empty, with word-finding pauses.' }, name: { say: 'That\'s a… thing for writing. And the… time thing.', see: 'Can\'t name them (anomia).' },
          write: { say: '', see: 'A short sentence with spelling errors.' }, recall: { say: 'Apple… I don\'t remember the others.', see: 'Recalls 1 of 3.' },
          hist: { say: 'Hmm… I don\'t know.', see: 'Can\'t give one.' }, pers: { say: 'I was born in Ismailia. I had a big wedding in 1975.', see: 'Old personal memories kept.' } } },
        dx: { name: 'Dementia (e.g. Alzheimer\'s type): alert, disoriented, poor recent memory, old memories kept', accept: [['dementia', 'alzheimer', 'cognitive impairment', 'neurocognitive', 'cognitive decline']] },
        teach: 'Awake and alert, but confused: GCS 14 (E4 V4 M6; the verbal score drops when someone is disoriented). Disoriented in time, recall 1/3 and anomia, while old personal memories are kept: a gradual decline. Consciousness is clear and attention is better than in delirium.' },
      { id: 'broca', n: 'Can\'t get the words out after a stroke', P: { a: {
          time: { say: 'Thurs… day. Dec… ember.', see: 'Oriented, with effort.' }, place: { say: 'Hos… pital.', see: 'Oriented.' }, person: { say: 'Mm… {name}.', see: 'Oriented.' },
          s7: { say: '9… 3… 8… 6…', see: 'Slow but correct.' }, months: { say: 'Dec… Nov… Oc…', see: 'Effortful.' },
          fluent: { say: 'Bus… come… exam… worry.', see: 'Non-fluent, effortful, telegraphic; understands you; frustrated.' }, rep: { say: 'No… if… but.', see: 'Poor repetition.' },
          name: { say: 'P… p… pen.', see: 'Effortful naming.' }, write: { say: '', see: 'Writes "bus… exam", poorly formed.' },
          speech: { say: 'Bri… tish…', see: 'Effortful; the problem is language (aphasia), not only articulation.' }, recall: { say: 'Ap… ple. Ta… ble. Pen… ny.', see: 'Recalls 3 of 3 (with effort).' } } },
        dx: { name: 'Expressive (Broca\'s) aphasia: non-fluent, poor repetition, comprehension kept', accept: [['broca', 'expressive', 'non fluent', 'nonfluent', 'motor aphasia']] },
        teach: 'Comprehension is kept (follows commands), but speech is non-fluent and telegraphic with poor repetition, naming and writing: Broca\'s area (left inferior frontal gyrus). Often with a right hemiparesis.' }
    ];
    var viva = [
      ['Give the GCS parts and their scores.', 'Eyes 1–4, verbal 1–5, motor 1–6; total 3 to 15.', [['eye'], ['verbal'], ['motor']]],
      ['How do you test short-term memory?', 'Give 3 objects, ask them to repeat them now (registration), then recall them after 3 and 5 minutes.', [['3', 'three'], ['words', 'objects', 'items'], ['minute', 'later', 'recall']]],
      ['What does serial sevens test?', 'Attention and concentration.', [['attention', 'concentration']]],
      ['What are the parts of orientation?', 'Time, place and person.', [['time'], ['place'], ['person']]],
      ['What is dysarthria?', 'Difficulty articulating speech (a motor problem); the language itself is normal.', [['articul', 'motor', 'slurr', 'pronounc']]],
      ['Expressive or receptive aphasia: how do they differ?', 'Expressive (Broca\'s): non-fluent, effortful speech with comprehension kept. Receptive (Wernicke\'s): fluent but meaningless speech with poor comprehension.', [['broca', 'non fluent', 'nonfluent', 'expressive'], ['wernicke', 'comprehension', 'fluent']]],
      ['Delirium or dementia: what tells them apart?', 'Delirium: acute, fluctuating, with poor attention and altered consciousness. Dementia: gradual, with clear consciousness and attention kept until late.', [['acute', 'sudden', 'fluctuat'], ['attention', 'conscious', 'gradual', 'chronic']]]
    ];
    return { id: 'mse', n: 'Mental state', icon: 'brain', scene: 'face', task: 'Assess this patient\'s mental state: consciousness, orientation, concentration, language, speech and memory.', sex: 'm',
      secs: ['Start', 'Consciousness', 'Orientation', 'Concentration', 'Language', 'Speech', 'Memory', 'End'], conduct: conduct, items: items, acts: acts, scn: scn, viva: viva, tools: ['say', 'look'] };
  }

  /* ---------- the report you write at the end: what you found, marked field by field ---------- */
  var TONES = ['Normal', 'Spastic (clasp-knife)', 'Rigid: lead-pipe', 'Rigid: cogwheel', 'Reduced (floppy)'];
  var MODS = ['Light touch', 'Pain', 'Temperature', 'Vibration', 'Joint position'];
  var REP = {
    cn: [
      { id: 'nerves', t: 'Abnormal cranial nerves (none if all normal)', multi: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'], w: 5 },
      { id: 'side', t: 'Side', o: ['None (normal)', 'Right', 'Left', 'Both'], w: 3 },
      { id: 'type', t: 'Type of lesion', o: ['Not applicable', 'Lower motor neuron', 'Upper motor neuron', 'Conductive', 'Sensorineural'], w: 2 }
    ],
    motor: [
      { id: 'bulk', t: 'Muscle bulk', sided: 1, o: ['Normal', 'Wasted'], w: .5 },
      { id: 'fasc', t: 'Fasciculations', sided: 1, o: ['None', 'Present'], w: .5 },
      { id: 'tone-arm', t: 'Tone, arm', sided: 1, o: TONES, w: 1 },
      { id: 'tone-leg', t: 'Tone, leg', sided: 1, o: TONES, w: 1 },
      { id: 'pow-arm', t: 'Power, arm (MRC)', sided: 1, o: ['5', '4', '3', '2', '1', '0'], w: .75 },
      { id: 'pow-leg', t: 'Power, leg (MRC)', sided: 1, o: ['5', '4', '3', '2', '1', '0'], w: .75 },
      { id: 'refl', t: 'Tendon reflexes', sided: 1, o: ['Normal', 'Brisk', 'Brisk with clonus', 'Reduced', 'Absent'], w: 1 },
      { id: 'plantar', t: 'Plantar response', sided: 1, o: ['Flexor', 'Extensor'], w: 1 },
      { id: 'moves', t: 'Abnormal movements', o: ['None', 'Rest tremor', 'Chorea or other'], w: 1 },
      { id: 'concl', t: 'Conclusion', o: ['Normal', 'Upper motor neuron lesion', 'Lower motor neuron lesion', 'Extrapyramidal (parkinsonism)', 'Myopathy'], w: 3 },
      { id: 'cside', t: 'Side', o: ['None (normal)', 'Right', 'Left', 'Both'], w: 2 }
    ],
    sens: [
      { id: 'pattern', t: 'Pattern of sensory loss', o: ['Normal', 'Glove and stocking', 'Sensory level', 'Hemisensory (one half of the body)', 'Dorsal columns only (vibration, joint position)'], w: 4 },
      { id: 'side', t: 'Side', o: ['None (normal)', 'Both', 'Right', 'Left'], w: 2 },
      { id: 'level', t: 'Level', o: ['Not applicable', 'T4 (nipple)', 'T6', 'T10 (umbilicus)', 'L1 (groin)'], w: 2 },
      { id: 'mods', t: 'Modalities affected (none if normal)', multi: MODS, w: 4 }
    ],
    gait: [
      { id: 'gait', t: 'Gait', o: ['Normal', 'Broad-based and ataxic (lurching)', 'Broad-based and stamping', 'Shuffling, small steps'], w: 3 },
      { id: 'tandem', t: 'Heel-to-toe walk', o: ['Normal', 'Can\'t: steps off the line'], w: 1 },
      { id: 'romberg', t: 'Romberg', o: ['Negative', 'Positive (falls with eyes closed)', 'Not done: unsteady with eyes open'], w: 3 },
      { id: 'coord', t: 'Coordination (finger-nose, rapid movements, heel-shin)', sided: 1, o: ['Normal', 'Impaired (tremor, past-pointing, clumsy)', 'Slow but accurate'], w: 1 },
      { id: 'concl', t: 'Conclusion', o: ['Normal', 'Cerebellar', 'Sensory ataxia', 'Parkinsonian'], w: 3 },
      { id: 'cside', t: 'Side', o: ['None (normal)', 'Right', 'Left', 'Both'], w: 2 }
    ],
    mse: [
      { id: 'cons', t: 'Level of consciousness', o: ['Alert', 'Drowsy (lethargic)', 'Agitated', 'Comatose'], w: 2 },
      { id: 'gcsE', t: 'GCS eyes (E)', o: ['4', '3', '2', '1'], w: 1 },
      { id: 'gcsV', t: 'GCS verbal (V)', o: ['5', '4', '3', '2', '1'], w: 1 },
      { id: 'gcsM', t: 'GCS motor (M)', o: ['6', '5', '4', '3', '2', '1'], w: 1 },
      { id: 'orient', t: 'Orientation', o: ['Oriented to time, place and person', 'Disoriented'], w: 2 },
      { id: 'attn', t: 'Attention and concentration', o: ['Normal', 'Impaired'], w: 2 },
      { id: 'lang', t: 'Language', o: ['Normal', 'Expressive (non-fluent) aphasia', 'Receptive (fluent) aphasia', 'Word-finding difficulty (anomia)'], w: 2 },
      { id: 'speech', t: 'Speech', o: ['Normal', 'Dysarthria', 'Slow, soft'], w: 1 },
      { id: 'recall', t: 'Recall of 3 objects', o: ['3 of 3', '2 of 3', '1 of 3', '0 of 3'], w: 1 },
      { id: 'concl', t: 'Conclusion', o: ['Normal', 'Delirium', 'Dementia', 'Aphasia'], w: 3 }
    ]
  };
  var NERVE = ['Not applicable', 'Lower motor neuron'];
  var TRUTH = {   // what each patient really has (fields not listed are normal: the first option)
    'cn:bell': { nerves: ['VII'], side: 'Left', type: 'Lower motor neuron' }, 'cn:umn7': { nerves: ['VII'], side: 'Right', type: 'Upper motor neuron' },
    'cn:cn3': { nerves: ['III'], side: 'Right', type: NERVE }, 'cn:cn6': { nerves: ['VI'], side: 'Left', type: NERVE }, 'cn:cn12': { nerves: ['XII'], side: 'Right', type: NERVE },
    'cn:vagus': { nerves: [['X'], ['IX', 'X']], side: 'Left', type: NERVE }, 'cn:cond': { nerves: ['VIII'], side: 'Right', type: 'Conductive' }, 'cn:sn': { nerves: ['VIII'], side: 'Left', type: 'Sensorineural' },
    'cn:trig': { nerves: ['V'], side: 'Left', type: NERVE }, 'cn:acc': { nerves: ['XI'], side: 'Left', type: NERVE },
    'motor:umn': { 'tone-arm:R': 'Spastic (clasp-knife)', 'tone-leg:R': 'Spastic (clasp-knife)', 'pow-arm:R': '3', 'pow-leg:R': '3', 'refl:R': ['Brisk with clonus', 'Brisk'], 'plantar:R': 'Extensor', concl: 'Upper motor neuron lesion', cside: 'Right' },
    'motor:lmn': { 'bulk:L': 'Wasted', 'fasc:L': 'Present', 'tone-leg:L': 'Reduced (floppy)', 'pow-leg:L': ['3', '2'], 'refl:L': ['Reduced', 'Absent'], concl: 'Lower motor neuron lesion', cside: 'Left' },
    'motor:park': { 'tone-arm:R': 'Rigid: cogwheel', 'tone-arm:L': 'Rigid: lead-pipe', 'tone-leg:R': ['Rigid: cogwheel', 'Rigid: lead-pipe'], 'tone-leg:L': ['Rigid: lead-pipe', 'Rigid: cogwheel'], moves: 'Rest tremor', concl: 'Extrapyramidal (parkinsonism)', cside: ['Both', 'Right'] },
    'motor:myo': { 'bulk:R': ['Wasted', 'Normal'], 'bulk:L': ['Wasted', 'Normal'], 'pow-arm:R': '4', 'pow-arm:L': '4', 'pow-leg:R': '4', 'pow-leg:L': '4', concl: 'Myopathy', cside: 'Both' },
    'sens:neuro': { pattern: 'Glove and stocking', side: 'Both', mods: MODS }, 'sens:t10': { pattern: 'Sensory level', side: 'Both', level: 'T10 (umbilicus)', mods: MODS },
    'sens:hemi': { pattern: 'Hemisensory (one half of the body)', side: 'Left', mods: MODS }, 'sens:dc': { pattern: 'Dorsal columns only (vibration, joint position)', side: 'Both', mods: ['Vibration', 'Joint position'] },
    'gait:cereb': { gait: 'Broad-based and ataxic (lurching)', tandem: 'Can\'t: steps off the line', romberg: ['Not done: unsteady with eyes open', 'Negative'], 'coord:L': 'Impaired (tremor, past-pointing, clumsy)', concl: 'Cerebellar', cside: 'Left' },
    'gait:sensory': { gait: 'Broad-based and stamping', tandem: 'Can\'t: steps off the line', romberg: 'Positive (falls with eyes closed)', concl: 'Sensory ataxia', cside: ['Both', 'None (normal)'] },
    'gait:park': { gait: 'Shuffling, small steps', tandem: ['Normal', 'Can\'t: steps off the line'], 'coord:R': ['Slow but accurate', 'Normal'], 'coord:L': ['Slow but accurate', 'Normal'], concl: 'Parkinsonian', cside: ['Both', 'None (normal)'] },
    'mse:delir': { cons: 'Drowsy (lethargic)', gcsE: '3', gcsV: '4', orient: 'Disoriented', attn: 'Impaired', speech: ['Slow, soft', 'Dysarthria'], recall: '0 of 3', concl: 'Delirium' },
    'mse:dementia': { gcsV: ['4', '5'], orient: 'Disoriented', attn: ['Impaired', 'Normal'], lang: 'Word-finding difficulty (anomia)', recall: '1 of 3', concl: 'Dementia' },
    'mse:broca': { gcsV: ['5', '4', '3'], attn: ['Normal', 'Impaired'], lang: 'Expressive (non-fluent) aphasia', speech: ['Normal', 'Dysarthria', 'Slow, soft'], concl: 'Aphasia' }
  };

  /* ---------- named patients: a complaint, a task, and one or more stations in a row ---------- */
  var CASES = [
    { id: 'omar', n: 'Omar', age: 56, sex: 'm', c: 'Woke up this morning with his face drooping on the left. His left eye won\'t close and keeps watering.', task: 'Check his mental state, then examine his cranial nerves. Report what you find.', parts: [['mse', 'normal'], ['cn', 'bell']] },
    { id: 'ali', n: 'Ali', age: 45, sex: 'm', c: 'Weakness of his right arm and leg since yesterday.', task: 'Do a motor examination of his limbs and report your findings: bulk, tone, power, reflexes and plantars.', parts: [['motor', 'umn']] },
    { id: 'gamal', n: 'Gamal', age: 64, sex: 'm', c: 'Since a stroke last week he can\'t get his words out, and his right side is weak.', task: 'Assess his mental state and speech, then examine his cranial nerves and his motor system. Report what you find.', parts: [['mse', 'broca'], ['cn', 'umn7'], ['motor', 'umn']] },
    { id: 'hassan', n: 'Hassan', age: 62, sex: 'm', c: 'Slow for a year, with a shaking right hand.', task: 'Do a motor examination, then examine his gait and coordination. Report what you find.', parts: [['motor', 'park'], ['gait', 'park']] },
    { id: 'mona', n: 'Mona', age: 38, sex: 'f', c: 'Climbing stairs and combing her hair have become hard over three months.', task: 'Do a motor examination and report your findings.', parts: [['motor', 'myo']] },
    { id: 'karim', n: 'Karim', age: 50, sex: 'm', c: 'His left leg has become thin and weak over months, after back pain.', task: 'Do a motor examination and report your findings.', parts: [['motor', 'lmn']] },
    { id: 'samir', n: 'Samir', age: 58, sex: 'm', c: 'Diabetic for 15 years. His feet burn and feel numb.', task: 'Examine the sensory system and report what you find.', parts: [['sens', 'neuro']] },
    { id: 'youssef', n: 'Youssef', age: 30, sex: 'm', c: 'Fell from a scaffold two days ago and can\'t feel his legs.', task: 'Examine the sensory system and report what you find, including any level.', parts: [['sens', 't10']] },
    { id: 'fatma', n: 'Fatma', age: 67, sex: 'f', c: 'Her left side has felt numb since this morning.', task: 'Examine the sensory system and report what you find.', parts: [['sens', 'hemi']] },
    { id: 'adel', n: 'Adel', age: 55, sex: 'm', c: 'Unsteady, worse in the dark. His vitamin B12 was low.', task: 'Examine the sensory system, then his gait and coordination. Report what you find.', parts: [['sens', 'dc'], ['gait', 'sensory']] },
    { id: 'nour', n: 'Nour', age: 42, sex: 'f', c: 'Unsteady for weeks, veering and falling to the left.', task: 'Examine her gait and coordination and report what you find.', parts: [['gait', 'cereb']] },
    { id: 'ahmed', n: 'Ahmed', age: 33, sex: 'm', c: 'Double vision when he looks to the left.', task: 'Examine the cranial nerves and report what you find.', parts: [['cn', 'cn6']] },
    { id: 'mahmoud', n: 'Mahmoud', age: 60, sex: 'm', c: 'His right eyelid has drooped since yesterday, with double vision and a headache.', task: 'Examine the cranial nerves and report what you find.', parts: [['cn', 'cn3']] },
    { id: 'sara', n: 'Sara', age: 28, sex: 'f', c: 'Her right ear has felt blocked for two weeks.', task: 'Examine the cranial nerves, hearing in detail, and report what you find.', parts: [['cn', 'cond']] },
    { id: 'khaled', n: 'Khaled', age: 52, sex: 'm', c: 'Hearing poorly on the left, with ringing.', task: 'Examine the cranial nerves and report what you find.', parts: [['cn', 'sn']] },
    { id: 'hoda', n: 'Hoda', age: 48, sex: 'f', c: 'The left side of her face feels numb.', task: 'Examine the cranial nerves and report what you find.', parts: [['cn', 'trig']] },
    { id: 'tamer', n: 'Tamer', age: 40, sex: 'm', c: 'Since an operation on his neck he can\'t lift his left shoulder well.', task: 'Examine the cranial nerves and report what you find.', parts: [['cn', 'acc']] },
    { id: 'rania', n: 'Rania', age: 35, sex: 'f', c: 'A hoarse voice, and drinks go down the wrong way.', task: 'Examine the cranial nerves and report what you find.', parts: [['cn', 'vagus']] },
    { id: 'mostafa', n: 'Mostafa', age: 70, sex: 'm', c: 'His speech has become unclear and his tongue feels odd.', task: 'Examine the cranial nerves and report what you find.', parts: [['cn', 'cn12']] },
    { id: 'ibrahim', n: 'Ibrahim', age: 78, sex: 'm', c: 'Confused overnight on the surgical ward, two days after an operation.', task: 'Assess his mental state and report what you find, with his GCS.', parts: [['mse', 'delir']] },
    { id: 'zeinab', n: 'Zeinab', age: 74, sex: 'f', c: 'Her family say she has become forgetful over two years.', task: 'Assess her mental state and report what you find.', parts: [['mse', 'dementia']] }
  ];

  window.SKILLS = { tools: TOOLS, stations: [CN(), MOTOR(), SENS(), GAIT(), MSE()], rep: REP, truth: TRUTH, cases: CASES, REGN: REGN, UPPER: UPPER, LOWER: LOWER, DISTAL: DISTAL, sd: sd, op: op,
    h: { A: A, I: I, ok: ok, common: common, cap: cap } };   // h: helpers for other station files (jx-skill-abd.js)
})();
