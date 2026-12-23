/* Jarvis's clinical side (v3.1 Nexus): virtual patients from assets/cases.js (content/jarvis/cases/*.json).
   Clinical mode: a case talked through in the chat. Ask the patient anything, examine, order tests, say what you think;
   Jarvis hints and teaches. No marks.
   Examiner: an OSCE-style station on its own screen. History, examination, investigations, then diagnosis,
   differentials and management, then a 3-question viva. 100 marks against a checklist you only see at the end:
   history 25, examination 15, investigations 20, diagnosis 10, differentials 5, management 10, viva 15.
   Training: no clock, ticks as you score, hints. OSCE: 8 minutes. Final: 10 minutes, and each test the case doesn't
   need costs a mark (up to 5). Harmful plans ("antibiotics" in EHEC) lose marks, but "avoid antibiotics" doesn't.
   Five different Final cases at 90+ earn the Nexus prime Jarvis look (cosmetic only).
   The diseases and key facts come from the lectures; vitals, signs and lab values are standard medicine. Every case stays
   marked "Draft: check before sharing" until its review field is set to "ok". */
(function () {
  'use strict';
  var C = window.JXCORE, JX = window.JX;
  if (!C || !JX) return;
  var H = C.H, esc = C.esc, el = C.el;
  function nrm(s) { return JX.nrm(s); }

  /* ---------- what you can ask, examine and order (the same list for every case) ---------- */
  // [id, label, the question a chip asks, words that mean it, the answer when the case says nothing (a "no"), babies only]
  var HX = [
    ['onset', 'When it started', 'When did it start?', /\b(when|how long|since|start\w*|began|begin|duration|how many days|sudden\w*|gradual\w*)\b/, 'I\'m not sure exactly.'],
    ['course', 'How it has changed', 'Has it got better or worse?', /\b(worse|better|chang\w*|getting|progress\w*|constant|come and go|comes and goes|pattern|since then)\b/, 'About the same since it started.'],
    ['stool', 'The stool', 'What is the stool like, and how often?', /\b(stools?|poo|poop|motions?|bowels?|diarrhoea|loose|watery|consistency|how many times|how often|frequency|look like|describe)\b/, 'Normal, nothing unusual.'],
    ['blood', 'Blood or mucus', 'Any blood or mucus?', /\b(blood\w*|bleed\w*|red|mucus|slime|jelly|black)\b/, 'No, no blood.'],
    ['pain', 'Pain', 'Any pain? Where?', /\b(pain\w*|hurts?|hurting|cramps?|crampy|aches?|aching|tender|sore|discomfort|tummy)\b/, 'No real pain.'],
    ['vomit', 'Vomiting or nausea', 'Any vomiting or nausea?', /\b(vomit\w*|throw\w* up|threw up|being sick|nause\w*|retch\w*|sick)\b/, 'No vomiting.'],
    ['fever', 'Fever', 'Any fever or sweats?', /\b(fevers?|feverish|temperature|hot|chills?|rigou?rs?|shiver\w*|sweat\w*)\b/, 'No fever.'],
    ['urine', 'Urine', 'How is the urine?', /\b(urine|pee|peeing|wee|weeing|urinat\w*|passing water|waterworks|bladder|nappies|nappy|diapers?|wet)\b/, 'Normal.'],
    ['appetite', 'Appetite and weight', 'How are the appetite and weight?', /\b(appetite|weight|eating less|lost|thinner|hungry)\b/, 'Normal, no weight loss.'],
    ['food', 'Food and water', 'What has been eaten or drunk recently?', /\b(eat|ate|eaten|food|meals?|restaurant|takeaway|chicken|meat|burgers?|eggs?|milk|seafood|shellfish|water|drinks?|drank|barbecue|wedding|party|cook\w*)\b/, 'Nothing unusual, just home food.'],
    ['travel', 'Travel', 'Any travel recently?', /\b(travel\w*|abroad|trip|holiday|been away|been anywhere|country|camping|trek\w*|hiking)\b/, 'No travel.'],
    ['contacts', 'Anyone else ill', 'Is anyone else ill?', /\b(anyone else|anybody else|(anyone|anybody|someone)(?! in (the|your|his|her) family)( at home| in the house| around you| you know)?|else (ill|sick|unwell)|contacts?|household|at home|others?|outbreak|colleagues?|friends?|siblings?|nursery|daycare|school|people)\b/, 'No one else is ill.'],
    ['meds', 'Medicines', 'Any medicines?', /\b(medic\w*|drugs?|tablets?|pills?|antibiotics?|taking anything|treatment|nsaids?|ibuprofen|aspirin|painkillers?|over the counter)\b/, 'No medicines.'],
    ['pmh', 'Past medical history', 'Any medical conditions?', /\b(medical history|past history|history of|illness\w*|chronic|conditions?|diseases?|hiv|diabet\w*|operations?|surgery|hospital|admitted|health problems?|healthy)\b/, 'No, healthy before this.'],
    ['skin', 'Yellow skin or itching', 'Any yellow eyes, yellow skin or itching?', /\b(yellow\w*|jaundice\w*|itch\w*|skin|eyes)\b/, 'No, nothing like that.'],
    ['hydration', 'Thirst, dizziness, drowsiness', 'Any thirst, dizziness or drowsiness?', /\b(thirst\w*|dizz\w*|faint\w*|light ?headed|drowsy|sleepy|confus\w*|tired|energy|letharg\w*|floppy|weak)\b/, 'No, all right in that way.'],
    ['social', 'Work, home and habits', 'Tell me about work, home, smoking and alcohol.', /\b(alcohol|smok\w*|sexual\w*|partners?|injecting|drug use|recreational|jobs?|work\w*|occupation|live|lives|living|housing|sanitation)\b/, 'Nothing to note.'],
    ['previous', 'Happened before?', 'Has this happened before?', /\b(before|previous\w*|first time|ever had|happened again|recurr\w*|episodes?|similar)\b/, 'No, this is the first time.'],
    ['vaccine', 'Vaccinations', 'Are vaccinations up to date?', /\b(vaccin\w*|immuni[sz]\w*|jabs?|shots?)\b/, 'Yes, all up to date.'],
    ['bloat', 'Bloating, wind, greasy stool', 'Any bloating, wind, or greasy stools?', /\b(bloat\w*|wind|gas|flatulen\w*|farting|burp\w*|belch\w*|greasy|float\w*|fatty|oily|smell\w*|foul)\b/, 'No.'],
    ['family', 'Family history', 'Does anything run in the family?', /\b(family history|runs? in (the|your|his|her) family|(anyone|anybody|someone) in (the|your|his|her) family|relatives?|inherit\w*|genetic)\b/, 'Nothing runs in the family.'],
    ['breath', 'Cough or breathing', 'Any cough or breathlessness?', /\b(breath\w*|chest|cough\w*|breathless\w*)\b/, 'No, breathing is fine.'],
    ['neuro', 'Weakness or numbness', 'Any weakness or numbness?', /\b(numb\w*|tingl\w*|weakness|legs|walk\w*|paralys\w*|seizures?|fits?)\b/, 'No.'],
    ['feeding', 'Feeding', 'How is the feeding?', /\b(feed\w*|breast\w*|bottle|formula)\b/, 'Feeding well.', 1]
  ];
  // [id, label, words, normal finding, babies only]
  var EX = [
    ['general', 'General appearance', /\b(general\w*|appearance|overall|look at (him|her|the (patient|baby|child)))\b/, 'Alert and comfortable.'],
    ['vitals', 'Vital signs', /\b(vitals?|vital signs|obs|observations|pulse|heart rate|blood pressure|bp|temperature|temp|resp\w* rate|oxygen|sats?|saturation)\b/, ''],
    ['hydration', 'Hydration', /\b(hydrat\w*|dehydrat\w*|turgor|capillary refill|cap refill|mucous|dry mouth|tongue|skin pinch)\b/, 'Well hydrated: moist mouth, normal skin turgor, capillary refill under 2 seconds.'],
    ['eyes', 'Eyes: pallor, jaundice', /\b(eyes?|conjunctiv\w*|sclera\w*|pallor|pale|jaundice\w*|icter\w*)\b/, 'No pallor, no jaundice.'],
    ['mouth', 'Mouth and throat', /\b(mouth|throat|oral|thrush|tonsils?)\b/, 'Normal.'],
    ['hands', 'Hands and nails', /\b(hands?|nails?|palms?|clubbing|koilonych\w*)\b/, 'Normal.'],
    ['nodes', 'Lymph nodes', /\b(lymph\w*|nodes?|glands?)\b/, 'No enlarged lymph nodes.'],
    ['chest', 'Chest and lungs', /\b(chest|lungs?|breath sounds|respiratory)\b/, 'Clear chest, equal air entry.'],
    ['heart', 'Heart', /\b(heart sounds|heart|murmur|cardio\w*|precordium)\b/, 'Normal heart sounds, no murmur.'],
    ['abdo-look', 'Abdomen: look', /\b((look at|inspect\w*) (the |his |her )?(abdomen|belly|tummy)|(abdomen|abdominal|belly|tummy) (look|inspection)|inspection|distension|distended)\b/, 'Flat, moves with breathing, no scars.'],
    ['abdo-feel', 'Abdomen: feel', /\b(abdomen|abdominal|belly|tummy|palpat\w*|tender\w*|guarding|rebound)\b/, 'Soft, not tender, no guarding.'],
    ['liver', 'Liver and spleen', /\b(liver|spleen|hepat\w*|splen\w*|organomegaly|murphy\w*|gall ?bladder)\b/, 'Liver and spleen not felt.'],
    ['bowel', 'Bowel sounds', /\b(bowel sounds|listen to (the )?(abdomen|tummy|belly)|auscultat\w* (the )?abdomen)\b/, 'Normal bowel sounds.'],
    ['rectal', 'Rectal exam', /\b(rectal|pr exam|per rectum|dre|digital rectal)\b/, 'Normal; brown stool on the glove.'],
    ['skin', 'Skin', /\b(skin|rash\w*|scratch\w*|bruis\w*|petechi\w*|purpur\w*)\b/, 'No rash, no bruising.'],
    ['legs', 'Legs: oedema', /\b(legs?|ankles?|oedema|swelling|puffy)\b/, 'No oedema.'],
    ['neuro', 'Nervous system', /\b(neuro\w*|nervous system|nerves?|reflex(es)?|power|tone|sensation|cranial|gait|limbs?|moro|suck\w*)\b/, 'Normal power, tone, reflexes and sensation.'],
    ['fontanelle', 'Fontanelle', /\b(fontanel\w*|soft spot)\b/, 'Flat, normal.', 1]
  ];
  var EXORDER = ['vitals', 'hydration', 'bowel', 'abdo-look', 'liver', 'fontanelle', 'eyes', 'mouth', 'hands', 'nodes', 'chest', 'heart', 'abdo-feel', 'rectal', 'skin', 'legs', 'neuro', 'general'];
  // [id, group, label, words, result when the case says nothing]
  var INV = [
    ['stool-look', 'Bedside', 'Look at the stool', /\b((look at|inspect\w*|see) (the )?stool|stool (sample|chart))\b/, 'Formed brown stool.'],
    ['urine-dip', 'Bedside', 'Urine dipstick', /\b(urine|dipstick|urinalysis)\b/, 'Negative for blood, protein, bilirubin and glucose. Urobilinogen normal.'],
    ['glucose', 'Bedside', 'Blood glucose', /\b(glucose|sugar|bm)\b/, 'Normal (5.2 mmol/L).'],
    ['fbc', 'Blood', 'Full blood count', /\b(fbc|cbc|full blood|complete blood|blood count|haemoglobin|hb|white (cells?|count)|wcc|platelets?)\b/, 'Within normal limits.'],
    ['ue', 'Blood', 'Urea, creatinine, electrolytes', /\b(u ?(and |\+ ?)?es?|urea|creatinine|electrolytes?|renal function|kidney function|renal profile|sodium|potassium)\b/, 'Within normal limits.'],
    ['lft', 'Blood', 'Liver tests and bilirubin', /\b(lfts?|liver function|liver tests?|liver enzymes|bilirubin|alt|ast|alp|alkaline phosphatase|albumin|ggt)\b/, 'Within normal limits.'],
    ['crp', 'Blood', 'CRP', /\b(crp|c reactive|inflammatory markers?|esr)\b/, 'Normal.'],
    ['gas', 'Blood', 'Blood gas', /\b(blood gas|gases|abg|vbg|bicarbonate|lactate|acidosis|ph)\b/, 'Normal.'],
    ['coag', 'Blood', 'Clotting (INR)', /\b(clotting|coag\w*|inr|pt|prothrombin)\b/, 'Normal.'],
    ['film', 'Blood', 'Blood film', /\b(blood film|film|blood smear|schistocytes?|fragment\w*)\b/, 'Normal red cells, white cells and platelets.'],
    ['retic', 'Blood', 'Reticulocytes', /\b(retic\w*)\b/, 'Normal.'],
    ['haem', 'Blood', 'LDH and haptoglobin', /\b(ldh|lactate dehydrogenase|haptoglobin|haemolysis screen)\b/, 'Normal.'],
    ['dat', 'Blood', 'Direct Coombs test', /\b(coombs|dat|direct antiglobulin)\b/, 'Negative.'],
    ['group', 'Blood', 'Blood group', /\b(blood groups?|group and (save|cross\w*)|cross ?match|abo|rhesus|rh)\b/, 'Group recorded; no antibodies found.'],
    ['bcult', 'Blood', 'Blood culture', /\b(blood cultures?)\b/, 'No growth after 48 hours.'],
    ['hiv', 'Blood', 'HIV test', /\b(hiv|viral load)\b/, 'Negative.'],
    ['cd4', 'Blood', 'CD4 count', /\b(cd4|t cells?)\b/, 'Normal.'],
    ['iron', 'Blood', 'Iron studies', /\b(iron|ferritin|transferrin)\b/, 'Normal.'],
    ['hepser', 'Blood', 'Viral hepatitis serology', /\b(hepatitis (serology|screen|virus\w*|markers?)|hav|hbsag|hcv|anti hav|viral hepatitis)\b/, 'Negative for hepatitis A, B and C.'],
    ['amser', 'Blood', 'Amoebic serology', /\b(amoeb\w* (serology|antibod\w*)|entamoeba (serology|antibod\w*))\b/, 'Negative.'],
    ['hpser', 'Blood', 'H. pylori serology', /\b(h pylori (serology|antibod\w*))\b/, 'Negative.'],
    ['lipase', 'Blood', 'Amylase and lipase', /\b(amylase|lipase)\b/, 'Normal.'],
    ['g6pd', 'Blood', 'G6PD screen', /\b(g6pd)\b/, 'Normal activity.'],
    ['stool-micro', 'Stool', 'Stool microscopy', /\b(stool (micro\w*|exam\w*|smear|analysis)|microscopy|ova|cysts?|parasites?|pus cells|o and p|ocp|direct smear|wet (mount|prep))\b/, 'No pus cells or red cells. No ova, cysts or parasites seen.'],
    ['stool-mzn', 'Stool', 'Modified Ziehl–Neelsen stain', /\b(ziehl\w*|zn|acid fast|modified zn|mzn)\b/, 'No acid-fast oocysts seen.'],
    ['stool-cult', 'Stool', 'Stool culture', /\b(stool cultures?|culture (the )?stool|cultures?|macconkey|xld|tcbs|skirrow\w*|sorbitol)\b/, 'No enteric pathogens isolated.'],
    ['stool-hang', 'Stool', 'Hanging drop (motility)', /\b(hanging drop|dark ?field|motility|darting)\b/, 'No darting organisms seen.'],
    ['stool-ag', 'Stool', 'Stool antigen ELISA (parasites)', /\b(giardia antigen|cryptosporidium antigen|parasite antigens?|antigen elisa|stool antigens?|copro ?antigen)\b/, 'Negative for Giardia, Cryptosporidium and E. histolytica antigens.'],
    ['hp-stool', 'Stool', 'H. pylori stool antigen', /\b(h pylori (stool )?antigen|stool antigens? (for |test )?(for )?h pylori|stool antigens?|antigen (in|on) (the )?stool)\b/, 'Negative.'],
    ['cdiff', 'Stool', 'C. difficile toxin', /\b(c diff\w*|difficile|clostridi\w*|toxin a|gdh)\b/, 'Negative.'],
    ['rota', 'Stool', 'Rotavirus antigen', /\b(rota\w*)\b/, 'Negative.'],
    ['vero', 'Stool', 'Shiga toxin (verotoxin)', /\b(shiga|vero ?toxin|stx)\b/, 'Negative.'],
    ['ubt', 'Breath', 'Urea breath test', /\b(breath test|ubt|urea breath)\b/, 'Negative.'],
    ['us', 'Imaging', 'Abdominal ultrasound', /\b(ultrasound|us scan|sonograph\w*|usg|scan (of )?the (liver|abdomen))\b/, 'Normal liver, gallbladder, bile ducts and kidneys.'],
    ['axr', 'Imaging', 'Abdominal X-ray', /\b(abdominal x ?ray|axr|x ?ray (of )?(the )?abdomen)\b/, 'Normal bowel gas pattern.'],
    ['cxr', 'Imaging', 'Chest X-ray', /\b(chest x ?ray|cxr|x ?ray (of )?(the )?chest)\b/, 'Normal.'],
    ['ct', 'Imaging', 'CT abdomen', /\b(ct|cat scan|computed tomography)\b/, 'Normal.'],
    ['mrcp', 'Imaging', 'MRCP', /\b(mrcp|mri)\b/, 'Normal bile ducts.'],
    ['ogd', 'Procedures', 'Upper endoscopy and biopsy', /\b(ogd|endoscop\w*|gastroscop\w*|upper gi)\b/, 'Normal oesophagus, stomach and duodenum.'],
    ['rut', 'Procedures', 'Rapid urease test (biopsy)', /\b(rapid urease|clo ?test|urease test)\b/, 'Negative: stays yellow.'],
    ['colo', 'Procedures', 'Sigmoidoscopy / colonoscopy', /\b(colonoscop\w*|sigmoidoscop\w*|proctoscop\w*|lower gi)\b/, 'Normal colonic mucosa.'],
    ['aspirate', 'Procedures', 'Aspirate a liver lesion', /\b(aspirat\w*|drain\w*)\b/, 'There is no collection to aspirate.']
  ];
  var INVORDER = ['hp-stool', 'stool-ag', 'stool-mzn', 'stool-hang', 'cdiff', 'rota', 'vero', 'stool-micro', 'bcult', 'stool-cult', 'ubt', 'rut', 'ogd', 'colo', 'aspirate', 'us', 'axr', 'cxr', 'mrcp', 'ct',
    'urine-dip', 'glucose', 'fbc', 'ue', 'lft', 'crp', 'gas', 'coag', 'film', 'retic', 'haem', 'dat', 'group', 'hiv', 'cd4', 'iron', 'hepser', 'amser', 'hpser', 'lipase', 'g6pd', 'stool-look'];
  function byId(list) { var o = {}; list.forEach(function (x) { o[x[0]] = x; }); return o; }
  var HXD = byId(HX), EXD = byId(EX), IND = byId(INV);
  var OPEN = /^(hello|hi|good (morning|afternoon|evening)|what brings you|what seems|whats (wrong|the (problem|matter))|what is (wrong|the (problem|matter))|tell me (more|about it|whats|what happened)|how can i help|what happened|why are you here|how are you)/;
  var EXQ = /^(please )?(examine|exam|check|look at|inspect|palpate|feel|listen to|listen|auscultate|percuss|take|measure|assess)\b|^(i|we) (would|will|d|want to)( like to)? (examine|check|look|feel|listen|take|measure|assess)|^(can|could|may) (i|we) (examine|check|look|feel|listen|take|measure)|^(lets|let me) (examine|check|look|feel|listen|take)|^on examination|\bvital/;
  var YOU = /\b(you|your|youre|yourself|ever)\b/;   // said to the patient
  var TESTW = /\b(fbc|cbc|full blood|blood (count|gas|gases|film|smear|groups?|cultures?|sugar|glucose|tests?)|u ?(and |\+ ?)?es?|urea|creatinine|electrolytes|lfts?|liver (function|tests?|enzymes)|crp|abg|vbg|clotting|inr|retic\w*|ldh|haptoglobin|coombs|ferritin|serology|amylase|lipase|g6pd|microscopy|ova|ziehl\w*|culture\w*|hanging drop|antigen\w*|toxin|breath test|ultrasound|x ?rays?|xr|ct|mrcp|mri|endoscop\w*|gastroscop\w*|colonoscop\w*|sigmoidoscop\w*|urease|dip\w*|urinalysis|aspirat\w*|hiv|cd4|smear|stain\w*|elisa|pcr)\b/;   // words that only mean a test
  var INQ = /^(please )?(order|send( off)?|request|arrange|book|perform|run)\b|^(do|get) (a|an|the|some|me|us)\b|^(i|we) (would|will|d|want to)( like to)? (order|send|request|do|get|arrange|run)|^(can|could|may) (i|we) (have|get|order|do|send|run)\b|^(lets|let me) (order|send|do|get|run)|^investigat/;

  /* ---------- the cases ---------- */
  var CASES = null;
  function cases(cb) {
    if (CASES) { cb(CASES); return; }
    C.needJs('assets/cases.js', function () { return !!window.CASES; }, function () {
      CASES = (window.CASES || []).filter(function (c) { return c && c.id && c.hx && c.dx; });
      cb(CASES);
    });
  }
  function baby(cs) { var p = cs.patient || {}; return !!(p.months || p.days); }
  function ageText(p) { return p.days ? p.days + '-day-old' : p.months ? p.months + '-month-old' : p.age + '-year-old'; }
  function who(cs) { var p = cs.patient || {}; return (p.name ? p.name + ', ' : '') + ageText(p) + ' ' + (p.sex === 'F' ? (baby(cs) ? 'girl' : 'woman') : (baby(cs) ? 'boy' : 'man')); }
  function vitals(cs) {
    var v = cs.vitals || {}, out = [];
    if (v.T) out.push('Temperature ' + v.T); if (v.HR) out.push('pulse ' + v.HR); if (v.BP) out.push('BP ' + v.BP); if (v.RR) out.push('breathing ' + v.RR); if (v.SpO2) out.push('SpO₂ ' + v.SpO2); if (v.Wt) out.push('weight ' + v.Wt);
    return out.join(' · ') || 'Normal.';
  }
  function draft(cs) { return cs.review !== 'ok'; }
  function cap(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  function fmt(n) { return (Math.round(n * 2) / 2).toString(); }

  /* ---------- one patient: what's been asked, examined and ordered ---------- */
  function engine(cs, lvl) {
    var E = { cs: cs, lvl: lvl, asked: {}, exd: {}, ord: {}, facts: [], baby: baby(cs) };
    var HXM = byId(cs.hx || []), EXM = byId(cs.ex || []), INM = byId(cs.inv || []);
    E.hxList = HX.filter(function (h) { return !h[5] || E.baby; });
    E.exList = EX.filter(function (x) { return !x[4] || E.baby; });
    var Q = '(?:what|how|when|where|why|who|did|do|does|is|are|was|were|any|have|has|can|could|tell)\\b';
    var SPLIT = new RegExp('[?;.!]+|,\\s*(?=(?:and\\s+)?' + Q + ')|\\s+and\\s+(?=' + Q + ')', 'i');
    E.topics = function (t) {   // each part of a compound question ("when did it start and what is the stool like?") on its own
      var parts = String(t || '').split(SPLIT), all = [], seen = {};
      parts.forEach(function (p, pi) {
        var n = nrm(p), hits = [];
        if (!n) return;
        if (/^(when|since when)\b|\bhow long\b/.test(n)) hits = [{ id: 'onset', at: 0 }];
        else {
          E.hxList.forEach(function (h) { var m = h[3].exec(n); if (m) hits.push({ id: h[0], at: m.index, w: m[0] }); });
          if (hits.length > 1 && !/\b(poo|poop|stools?|look like|how many|how often|consistency|frequency|colou?r|describe|watery|loose)\b/.test(n)) hits = hits.filter(function (x) { return x.id !== 'stool'; });
          if (hits.some(function (x) { return x.id === 'contacts'; })) hits = hits.filter(function (x) { return !(x.id === 'vomit' && x.w === 'sick'); });   // "is anyone else sick?"
        }
        hits.sort(function (a, b) { return a.at - b.at; });
        hits.forEach(function (x) { if (!seen[x.id]) { seen[x.id] = 1; all.push(x.id); } });
      });
      return all.slice(0, parts.length > 1 ? 4 : 3);
    };
    E.ask = function (t, forced) {
      var n = nrm(t), ids = forced ? [forced] : E.topics(t);
      if (!ids.length) {
        if (OPEN.test(n)) return { text: cs.say, ids: [], got: [] };
        if (/anything else/.test(n)) return { text: 'No, I think that\'s everything.', ids: [], got: [] };
        return null;
      }
      var out = [], got = [];
      ids.forEach(function (id) {
        var h = HXM[id], a = h ? h[1] : HXD[id][4];
        if (out.indexOf(a) < 0) out.push(a);
        if (h && !E.asked[id]) { if (h[2] > 0) got.push(id); E.facts.push(['History', HXD[id][1], h[1]]); }
        E.asked[id] = 1;
      });
      return { text: out.join(' '), ids: ids, got: got };
    };
    E.examine = function (id) {
      var d = EXD[id], x = EXM[id], first = !E.exd[id];
      var txt = id === 'vitals' ? vitals(cs) + (x && x[1] ? '. ' + x[1] : '') : x ? x[1] : d[3];
      E.exd[id] = 1;
      if (first) E.facts.push(['Examination', d[1], txt]);
      return { id: id, label: d[1], text: txt, got: first && !!(x && x[2] > 0) };
    };
    E.order = function (id) {
      var d = IND[id], x = INM[id], first = !E.ord[id];
      E.ord[id] = 1;
      var txt = x ? x[1] : d[4];
      if (first) E.facts.push(['Investigations', d[2], txt]);
      return { id: id, label: d[2], text: txt, useful: !!(x && x[2] > 0), listed: !!x, first: first };
    };
    E.matchEx = function (n) { for (var i = 0; i < EXORDER.length; i++) { var d = EXD[EXORDER[i]]; if ((!d[4] || E.baby) && d[2].test(n)) return d[0]; } return null; };
    E.matchInv = function (n) {   // when a phrase fits several tests ("stool antigen"), the one that fits this patient
      var hits = [], best = 0;   // the most specific wording wins ("blood cultures" over "cultures"); a tie goes to this patient's test
      INVORDER.forEach(function (id) {
        var m = IND[id][3].exec(n);
        if (m && (id !== 'hp-stool' || INM[id] || /pylori/.test(n))) { hits.push({ id: id, l: m[0].length }); if (m[0].length > best) best = m[0].length; }
      });
      hits = hits.filter(function (h) { return h.l === best; }).map(function (h) { return h.id; });
      return hits.filter(function (id) { return INM[id]; })[0] || hits[0] || null;
    };
    E.smart = function (t) {   // a typed or spoken line: an examination, a test, or a question for the patient
      var n = nrm(t), id;
      if (EXQ.test(n)) { if ((id = E.matchEx(n))) return { k: 'ex', r: E.examine(id) }; if ((id = E.matchInv(n))) return { k: 'inv', r: E.order(id) }; }
      if (INQ.test(n)) { if ((id = E.matchInv(n))) return { k: 'inv', r: E.order(id) }; if ((id = E.matchEx(n))) return { k: 'ex', r: E.examine(id) }; }
      if (!YOU.test(n) && TESTW.test(n) && (id = E.matchInv(n))) return { k: 'inv', r: E.order(id) };   // "full blood count", "stool antigen"
      var a = E.ask(t);
      if (a) return { k: 'hx', r: a };
      if (n.split(' ').length <= 5) { if ((id = E.matchInv(n))) return { k: 'inv', r: E.order(id) }; if ((id = E.matchEx(n))) return { k: 'ex', r: E.examine(id) }; }
      return null;
    };
    E.hint = function () {   // the next thing worth doing (Training and Clinical mode)
      var h = (cs.hx || []).filter(function (x) { return x[2] > 0 && !E.asked[x[0]]; }).sort(function (a, b) { return b[2] - a[2]; })[0];
      if (h) return 'Ask about: ' + HXD[h[0]][1].toLowerCase() + '.';
      var x = (cs.ex || []).filter(function (y) { return y[2] > 0 && !E.exd[y[0]]; }).sort(function (a, b) { return b[2] - a[2]; })[0];
      if (x) return 'Examine: ' + EXD[x[0]][1].toLowerCase() + '.';
      var v = (cs.inv || []).filter(function (y) { return y[2] > 0 && !E.ord[y[0]]; }).sort(function (a, b) { return b[2] - a[2]; })[0];
      if (v) return 'Order: ' + IND[v[0]][2].toLowerCase() + '.';
      return 'You have what you need. Decide on the diagnosis.';
    };
    if (JX.caseEngine2) JX.caseEngine2(E, cs, lvl);   // Examiner 2.0 (jx-exam2.js): the seeded patient state and communication
    return E;
  }

  /* ---------- marking free text ---------- */
  var NEG = ' no not neither avoid avoiding dont never without withhold withholding stop stopping against contraindicated nil cease discontinue nor ';
  var BRK = ' then start starting give giving use using plus also instead but treat treating prescribe add adding begin continue ';
  var AFT = ' not unnecessary contraindicated avoided harmful dangerous arent isnt shouldnt never ';   // "antibiotics are not needed"
  function found(text, kw, wide) {   // wide: a whole sentence is one clause ("no antibiotics or antidiarrhoeals, e.g. loperamide")   // → {pos, neg}: kw said plainly, and/or with "no / avoid / stop" before it (or "not needed" after it) in the same clause
    var out = { pos: false, neg: false };
    String(text || '').replace(/\b(e\.g|i\.e|vs|approx|etc)\./gi, '$1').replace(/\b([A-Za-z])\.\s*(?=[A-Za-z])/g, '$1 ').split(wide ? /[;!?\n\u2022]+|\.(?=\s|$)/ : /[,;:!?\n()\u2022]+|\.(?=\s|$)/).forEach(function (part) {   // "H. pylori" stays one name
      var t = nrm(part).split(' ').filter(Boolean);
      String(kw).split('|').forEach(function (alt) {
        var k = nrm(alt).split(' ').filter(Boolean);
        if (!k.length) return;
        for (var i = 0; i + k.length <= t.length; i++) {
          var ok = true;
          for (var j = 0; j < k.length; j++) if (t[i + j].indexOf(k[j]) !== 0) { ok = false; break; }
          if (!ok) continue;
          var neg = false, b, w;
          for (b = i - 1; b >= Math.max(0, i - 6); b--) {
            w = ' ' + t[b] + ' ';
            if (NEG.indexOf(w) >= 0) { neg = true; break; }
            if (BRK.indexOf(w) >= 0) {   // "give" ends the look-back, unless it's "avoid using", "do not give", "not to start"
              if ((b > 0 && NEG.indexOf(' ' + t[b - 1] + ' ') >= 0) || (b > 1 && t[b - 1] === 'to' && NEG.indexOf(' ' + t[b - 2] + ' ') >= 0)) neg = true;
              break;
            }
          }
          for (b = i + k.length; !neg && b < Math.min(t.length, i + k.length + 4); b++) {
            w = ' ' + t[b] + ' ';
            if (BRK.indexOf(w) >= 0) break;
            if (AFT.indexOf(w) >= 0 || (t[b] === 'no' && b === t.length - 1)) neg = true;
          }
          if (neg) out.neg = true; else out.pos = true;
        }
      });
    });
    return out;
  }
  function anyOf(text, list, negated, wide) { return (list || []).some(function (k) { var f = found(text, k, wide); return negated ? f.neg : f.pos; }); }
  function markDx(cs, dx) {
    var d = cs.dx;
    if (anyOf(dx, d.accept)) return { m: d.marks || 10, how: 'right' };
    if (anyOf(dx, d.partial || [])) return { m: Math.round((d.marks || 10) / 2), how: 'partly' };
    return { m: 0, how: 'wrong' };
  }
  function markDdx(cs, txt) {
    var g = cs.ddx || { accept: [], need: 2, marks: 5 }, hit = [];
    g.accept.forEach(function (grp) { if (anyOf(txt, grp)) hit.push(grp[0]); });
    return { m: Math.round((g.marks || 5) * Math.min(1, hit.length / (g.need || 2)) * 2) / 2, hit: hit };
  }
  function markMx(cs, txt) {
    var items = (cs.mx || []).map(function (x) { var ok = anyOf(txt, x[1], x[3] === 'neg', x[3] === 'neg'); return { t: x[0], m: x[2], got: ok ? x[2] : 0 }; });
    var harm = (cs.harm || []).filter(function (x) { return anyOf(txt, x[0], false, true); }).map(function (x) { return { t: x[1], m: x[2] }; });
    var sum = 0; items.forEach(function (x) { sum += x.got; }); harm.forEach(function (x) { sum += x.m; });
    return { items: items, harm: harm, m: Math.max(0, sum) };
  }
  function markViva(v, ans) {
    var kw = v[2] || [], hits = kw.filter(function (k) { return found(ans || '', k).pos || found(ans || '', k).neg; }).length, need = Math.max(1, Math.ceil(kw.length * .6));
    return Math.round(5 * Math.min(1, hits / need) * 2) / 2;
  }

  /* ---------- Clinical mode: a case in the chat ---------- */
  function pickCase(list, words) {
    var pool = list;
    if (words) {
      var n = ' ' + nrm(words) + ' ';
      var f = list.filter(function (c) { return (' ' + nrm([c.topic, c.system, c.title].concat(c.lectures || []).join(' ').replace(/-/g, ' ')) + ' ').split(' ').some(function (w) { return w.length > 3 && n.indexOf(' ' + w) >= 0; }); });
      if (f.length) pool = f;
    }
    var best = JX.model && JX.model.ex || {};
    pool = pool.slice().sort(function (a, b) { return ((best[a.id] || {}).n || 0) - ((best[b.id] || {}).n || 0) + (Math.random() - .5) * 1.5; });
    return pool[0];
  }
  function clinical(words) {
    cases(function (list) {
      if (!list.length) { C.reply('I have no clinical cases yet.'); return; }
      var cs = pickCase(list, words), E = engine(cs, 'clinical'), tries = 0;
      var m = { id: 'clinical', name: 'Clinical', s: 'clinic', keep: false, nosplit: true, scope: 'exam',
        offTopic: function () { return 'This is a clinical case, so I stay with the patient here: ask them something, examine, order a test, or tell me your diagnosis. Lecture questions go in a new chat (+). Say hint if you\'re stuck.'; },
        label: function () { return 'Clinical case'; }, where: function () { return who(cs) + ' · ' + cs.title; },
        help: 'Ask the patient anything ("when did it start?"), examine ("examine the abdomen"), order tests ("order a stool culture"), then say "I think it\'s ...". Say hint, what have I found, or give up.',
        chips: function () { return ['When did it start?', 'Examine the abdomen', 'Order a full blood count', 'Hint', 'What have I found?']; },
        stop: function (silent) { leave(silent); if (!silent) C.reply('Case closed. It was ' + cs.dx.name + '.'); },
        input: function (t, raw) {
          var n = nrm(t);
          if (/^(hint|clue|help me|im stuck|i am stuck|what (should|do) i (ask|do)( next)?)/.test(n)) { C.reply(E.hint()); return true; }
          if (/^(what have i found|summar\w*|findings|my notes|recap)/.test(n)) { var f = E.facts.map(function (x) { return x[1] + ': ' + x[2]; }); C.reply(f.length ? f.join(' ') : 'Nothing yet. Start with the history.'); return true; }
          if (/^(give up|reveal|tell me (the|what it is)|what is (it|the diagnosis)|whats the diagnosis)/.test(n)) { reveal(false); return true; }
          var dm = n.match(/^(?:i think (?:its|it is|this is)?|(?:its|it is|this is) (?:probably|likely)?|my diagnosis is|diagnosis(?: is)?|could it be|is it|might be|maybe)\s+(.+)$/);
          if (dm) {
            var r = markDx(cs, dm[1]);
            if (r.how === 'right') { reveal(true); return true; }
            tries++;
            if (tries >= 3) { reveal(false); return true; }
            C.reply(r.how === 'partly' ? 'Close, but be more specific.' : 'Not quite. ' + E.hint());
            return true;
          }
          var s = E.smart(t);
          if (!s) return false;   // not for the patient: the mode's own "examining only" reply (no lecture answers in a case)
          if (s.k === 'hx') { C.addLine('j', '', '<span class="jx-pt">' + esc(cs.patient && cs.patient.who ? cap(cs.patient.who) : 'Patient') + '</span> ' + esc(s.r.text)); C.say(s.r.text, null, 'case'); }
          else C.reply((s.k === 'ex' ? 'On examination, ' : '') + s.r.label + ': ' + s.r.text);
          return true;
        }
      };
      function reveal(won) {
        leave(true);
        var links = (cs.cards || []).slice(0, 3).map(function (k) { var cd = JX.card(k); return cd ? JX.link(cd.l.id, k, cd.c.t) : ''; }).join('');
        C.reply((won ? JX.P('right') + ' It\'s ' : 'It was ') + cs.dx.name + '. ' + (cs.teach || ''), null, links);
        if (won) C.flash('party', 2400);
        C.setChips(['Examine me on a case', 'Another clinical case']);
      }
      enter(m);
      C.reply('Clinical case. ' + cs.stem + ' Ask anything, examine, order tests, then tell me what you think. Say hint if you\'re stuck.' + (draft(cs) ? ' (A draft case: check it before sharing.)' : ''));
      C.setChips(m.chips());
    });
  }
  function enter(m) { JX.enterMode(m); }
  function leave(silent) { JX.leaveMode(silent); }
  JX.addMode('clinical', function () { clinical(''); });
  JX.addStarter(function (t) {
    var m = t.match(/^(?:start |give me |do |open |lets do |another |new )*(?:a |an )?(?:clinical (?:case|mode|scenario)|case (?:study|scenario)|patient case|virtual patient|another case|clinical)(?:\s+(?:on|about|with|of)\s+(.+))?$/);
    if (!m) return false;
    clinical(m[1] || '');
    return true;
  });

  /* ---------- the Examiner ---------- */
  var LV = { training: { n: 'Training', min: 0 }, osce: { n: 'OSCE', min: 8 }, final: { n: 'Final', min: 10 } };
  /* ---------- Examiner mode: its own chat, a menu of stations and patients; examining only ---------- */
  var STW = [['cn', /\bcranial|\bcn\b|\bnerves?\b|eye movements?|\bface\b/], ['mse', /\bmental|\bmse\b|cogniti|orientation|conscious/], ['gait', /\bgait\b|\bwalk|cerebell|coordinat|romberg/],
    ['motor', /\bmotor\b|\bpower\b|\btone\b|reflex/], ['sens', /\bsensory\b|\bsensation|dermatome|pin ?prick|vibration|proprioception/], ['abd', /\babdom|\btummy|\bbelly|\babd\b|\bliver\b|\bspleen|ascites/]];
  function stationOf(n) { for (var i = 0; i < STW.length; i++) if (STW[i][1].test(n)) return STW[i][0]; return ''; }
  function lobby() {
    var m = { id: 'examiner', name: 'Examiner', s: 'exam', keep: false, nosplit: true, lobby: true, scope: 'exam',
      label: function () { return 'Examiner'; }, where: function () { return 'Pick a station or a patient'; },
      backMsg: 'Back to the Examiner menu. Pick another station or patient, or say stop.',
      help: 'Say a station (cranial nerves, mental state, motor, sensory, gait, abdomen), a patient, or random patient. Add training, OSCE or final for the level. Say "show the stations" for the list, or stop to leave.',
      chips: function () { return ['Show the stations', 'Cranial nerves', 'Abdomen', 'Random patient']; },
      stop: function (silent) { leave(silent); if (!silent) C.reply('Examiner closed.'); },
      input: function (t) { lobbyInput(t, m); return true; }
    };
    enter(m);
    C.reply('Examiner mode. Pick a skill lab station or a patient to examine. Here I only examine you: lecture questions go in a normal chat (+).');
    C.setChips(m.chips());
  }
  function lobbyInput(t, m) {
    var n = nrm(t), lv = localStorage.getItem('jx-elv') || 'osce', lm = n.match(/\b(training|osce|final)\b/), SKL = window.SKILLS;
    if (lm) { lv = lm[1]; localStorage.setItem('jx-elv', lv); }
    cases(function (list) {
      var exact = list.filter(function (c) { return n.indexOf(nrm(c.title)) >= 0; })[0];
      if (exact) { examine(exact, lv); return; }
      var st = stationOf(n);
      if (st && JX.skillOpen) { JX.skillOpen(st, lv, /\b(partner|friend|classmate|each other|live)\b/.test(n) ? 'p' : 'v'); return; }
      var sc = SKL && SKL.cases ? SKL.cases.filter(function (c) { return c.n && new RegExp('\\b' + nrm(c.n) + '\\b').test(n); })[0] : null;
      if (sc && JX.skillOpen) { JX.skillOpen(sc.id, lv, 'c'); return; }
      if (/\b(random|any|surprise)\b/.test(n) && list.length) { examine(pickCase(list), lv); return; }
      if (/^(show|open|list|pick|choose|menu|stations?|cases?|patients?|examine me|examiner|osce|viva|start|begin|go|the list|training|final)\b/.test(n)) { picker(); return; }
      var fit = list.filter(function (c) {
        var ws = nrm([c.title, c.topic, c.system].concat(c.lectures || []).join(' ').replace(/-/g, ' ')).split(' ');
        return ws.some(function (w) { return w.length > 3 && !/^(with|after|then|weeks|pain|right|left|under|upper|lower|normal|watery|bloody)$/.test(w) && (' ' + n + ' ').indexOf(' ' + w + ' ') >= 0; });
      }).slice(0, 3);
      if (fit.length) {
        C.reply('This is Examiner mode, so no lecture answers here. ' + (fit.length > 1 ? 'Patients who fit: ' : 'A patient who fits: ') + fit.map(function (c) { return c.title; }).join('; ') + '. Tap one to examine them, or start a new chat (+) for the lecture.');
        C.setChips(fit.map(function (c) { return 'Examine: ' + c.title; }).concat(['Show the stations']));
        return;
      }
      C.reply('This is Examiner mode, so I only examine you here. Say a station (cranial nerves, mental state, motor, sensory, gait, abdomen) or a patient, or tap Show the stations. For lecture questions, start a new chat (+) or say stop.');
      C.setChips(m.chips());
    });
  }
  function picker() {
    cases(function (list) {
      if (!list.length && !JX.skillPickerHtml) { C.reply('I have no cases yet.'); return; }
      var mm = JX.mode && JX.mode();
      if (!mm || !mm.lobby) lobby();
      var best = (JX.model && JX.model.ex) || {}, lv = localStorage.getItem('jx-elv') || 'osce', groups = {}, order = [];
      list.forEach(function (c) { var g = c.system || 'Cases'; if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(c); });
      var h = '<p class="jx-muted">A patient, a clock and a hidden checklist. Take the history, examine, order tests, then give your diagnosis, differentials and plan. A short viva follows. Out of 100.</p>' +
        '<div class="jx-seg jx-lv">' + Object.keys(LV).map(function (k) { return '<label class="jx-opt' + (k === lv ? ' on' : '') + '"><input type="radio" name="jx-elv" value="' + k + '"' + (k === lv ? ' checked' : '') + '>' + LV[k].n + '<small>' + (k === 'training' ? 'no clock, hints' : LV[k].min + ' min' + (k === 'final' ? ', tests cost marks' : '')) + '</small></label>'; }).join('') + '</div>' +
        (JX.skillPickerHtml ? JX.skillPickerHtml() + '<h3 class="sk-hx">History-taking cases</h3>' : '') +
        (list.length ? '<button type="button" class="jx-go jx-rand" data-jxcase="*">Random patient</button>' : '') +
        order.map(function (g) { return '<h3>' + esc(g) + '</h3><div class="jx-cases">' + groups[g].map(function (c) {
          var b = best[c.id], bb = b ? Math.max(b.best.training || 0, b.best.osce || 0, b.best.final || 0) : null;
          return '<button type="button" class="jx-case" data-jxcase="' + esc(c.id) + '"><b>' + esc(c.title) + '</b><small>' + esc(who(c)) + '</small>' + (bb != null ? '<i class="mono">best ' + bb + (b.best.final >= 90 ? ' ★' : '') + '</i>' : '') + '</button>';
        }).join('') + '</div>'; }).join('') +
        '<p class="jx-muted">Nexus prime (Legacy ZENO look): ' + Math.min(5, JX.finals90 ? JX.finals90() : 0) + ' of 5 different Final cases at 90+. Cases are drafts from your lectures plus standard medicine: check them before sharing.</p>';
      var s = JX.sheet('jx-pick', 'Examiner', h);
      s.addEventListener('change', function (e) { if (e.target.name === 'jx-elv') { lv = e.target.value; localStorage.setItem('jx-elv', lv); Array.prototype.forEach.call(s.querySelectorAll('.jx-lv .jx-opt'), function (o) { o.classList.toggle('on', o.querySelector('input').checked); }); } });
      s.addEventListener('click', function (e) {
        var sk = e.target.closest && e.target.closest('[data-jxskill]');
        if (sk && JX.skillOpen) { var pp = sk.getAttribute('data-jxskill').split('|'); JX.closeSheet(); JX.skillOpen(pp[0], lv, pp[1]); return; }
        var b = e.target.closest && e.target.closest('[data-jxcase]');
        if (!b) return;
        var id = b.getAttribute('data-jxcase'), cs = id === '*' ? pickCase(list) : list.filter(function (c) { return c.id === id; })[0];
        JX.closeSheet();
        if (cs) examine(cs, lv);
      });
    });
  }
  JX.addMode('examiner', picker);
  JX.addStarter(function (t) {
    if (!/^(?:start |open |begin |do )?(?:the )?(?:examiner|examine me|osce|viva|mock osce|exam station|station|clinical exam)\b/.test(t) && !/^(?:give me|start) (?:an? )?(?:osce|exam) (?:station|case)/.test(t)) return false;
    picker();
    return true;
  });

  var X = null;   // the open station
  function examine(cs, lv) {
    if (X) closeX();
    if (C.pane.hidden && !C.inPage()) C.open(false);
    var E = engine(cs, lv), L = LV[lv] || LV.osce, t0 = Date.now(), end = L.min ? t0 + L.min * 60e3 : 0;
    X = { cs: cs, E: E, lv: lv, phase: 'work', tab: 'hx', dx: '', ddx: '', mx: '', viva: [], vi: 0, timer: 0 };
    var p = cs.patient || {}, initials = (p.name || '?').split(' ').map(function (w) { return w.charAt(0); }).join('').slice(0, 2);
    var o = el('div', 'jxe', '');
    o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Examiner station');
    o.innerHTML =
      '<header class="jxe-top"><span class="jxe-orb" data-s="exam">' + C.orbHtml() + '</span><div class="jxe-tt"><b>Examiner · ' + esc(L.n) + '</b><small>' + esc(cs.title) + '</small></div>' +
        '<span class="jxe-clock mono" aria-live="off">' + (end ? L.min + ':00' : 'no clock') + '</span><button type="button" class="jxe-end">End</button></header>' +
      (draft(cs) ? '<div class="jxe-draft">Draft case, written from your lectures plus standard medicine. Check it before sharing.</div>' : '') +
      '<section class="jxe-pt"><span class="jxe-av" aria-hidden="true">' + esc(initials) + '</span><div><b>' + esc(who(cs)) + '</b><small>' + esc(cs.setting || '') + (p.who ? ' · you are talking to ' + esc(p.who) : '') + '</small><p>' + esc(cs.stem) + '</p></div></section>' +
      '<nav class="jxe-tabs" role="tablist">' + [['hx', 'History'], ['ex', 'Examination'], ['inv', 'Investigations'], ['dx', 'Diagnosis']].map(function (x, i) { return '<button type="button" role="tab" data-t="' + x[0] + '" aria-selected="' + (i === 0) + '"' + (i === 0 ? ' class="on"' : '') + '>' + x[1] + '<i></i></button>'; }).join('') + '</nav>' +
      '<div class="jxe-main"><div class="jxe-panes">' +
        '<div class="jxe-pane" data-p="hx"><div class="jxe-chat" aria-live="polite"><p class="jxe-sys">Introduce yourself and take a history. Type or talk; tap a topic to ask it.</p></div>' +
          '<div class="jxe-asks">' + E.hxList.map(function (h) { return '<button type="button" data-ask="' + h[0] + '">' + esc(h[1]) + '</button>'; }).join('') + '</div>' +
          '<form class="jxe-in"><input type="text" autocomplete="off" enterkeyhint="send" placeholder="Ask the patient… (or: examine the abdomen, order a stool culture)"><button type="button" class="jxe-mic" aria-label="Talk">●</button><button type="submit" aria-label="Ask">➤</button></form>' +
          (lv === 'training' ? '<button type="button" class="linkish jxe-hint">Hint</button>' : '') + '</div>' +
        '<div class="jxe-pane" data-p="ex" hidden><p class="jxe-sys">Tap what you examine. Explain and get consent first, as in the real exam.</p><div class="jxe-grid">' + E.exList.map(function (x) { return '<button type="button" data-ex="' + x[0] + '">' + esc(x[1]) + '</button>'; }).join('') + '</div><div class="jxe-res" data-r="ex"></div></div>' +
        '<div class="jxe-pane" data-p="inv" hidden><p class="jxe-sys">Order what you need' + (lv === 'final' ? '. Each test this patient doesn\'t need costs a mark.' : '.') + '</p>' + invGroups() + '<div class="jxe-res" data-r="inv"></div></div>' +
        '<div class="jxe-pane" data-p="dx" hidden></div>' +
      '</div><aside class="jxe-notes"><h4>What you\'ve found</h4><ul></ul></aside></div>';
    document.body.appendChild(o);
    document.body.classList.add('jxe-open');
    X.o = o;
    function q(s) { return o.querySelector(s); }
    var chat = q('.jxe-chat'), input = q('.jxe-in input'), clock = q('.jxe-clock');
    function line(cls, html) { var pl = el('p', cls, html); chat.appendChild(pl); chat.scrollTop = chat.scrollHeight; return pl; }
    function note() {
      var ul = q('.jxe-notes ul');
      ul.innerHTML = E.facts.map(function (f) { return '<li><i>' + esc(f[1]) + '</i> ' + esc(f[2]) + '</li>'; }).join('') || '<li class="jx-muted">Nothing yet.</li>';
    }
    note();
    function tick(id, got) { if (lv === 'training' && got) { var b = o.querySelector(id); if (b) b.classList.add('got'); } }
    function tabTo(t) {
      if (X.phase !== 'work' && t !== 'dx') return;
      X.tab = t;
      Array.prototype.forEach.call(o.querySelectorAll('.jxe-tabs button'), function (b) { var on = b.getAttribute('data-t') === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
      Array.prototype.forEach.call(o.querySelectorAll('.jxe-pane'), function (pn) { pn.hidden = pn.getAttribute('data-p') !== t; });
      if (t === 'dx' && !q('.jxe-pane[data-p="dx"]').innerHTML) dxForm();
      if (t === 'hx' && !('ontouchstart' in window)) input.focus();
    }
    function said(r, from) {   // a history answer: show and speak it
      if (!r) { line('jxe-p', '<b>' + esc(p.who ? cap(p.who) : 'Patient') + '</b> Sorry, doctor, I don\'t follow. Could you ask that another way?'); return; }
      line('jxe-p' + (lv === 'training' && r.got.length ? ' got' : ''), '<b>' + esc(p.who ? cap(p.who) : 'Patient') + '</b> ' + esc(r.text));
      r.got.forEach(function (id) { tick('[data-ask="' + id + '"]', 1); });
      r.ids.forEach(function (id) { var b = q('[data-ask="' + id + '"]'); if (b) b.classList.add('done'); });
      if (C.voiceOn()) C.say(r.text, null, 'case');
      note();
    }
    function exRes(r) {
      var box = q('.jxe-res[data-r="ex"]'), b = q('[data-ex="' + r.id + '"]');
      if (b) { b.classList.add('done'); if (lv === 'training' && r.got) b.classList.add('got'); }
      box.insertAdjacentHTML('afterbegin', '<p><b>' + esc(r.label) + '</b> ' + esc(r.text) + '</p>');
      note();
    }
    function invRes(r) {
      var box = q('.jxe-res[data-r="inv"]'), b = q('[data-inv="' + r.id + '"]');
      if (b) { b.classList.add('done'); if (lv === 'training') b.classList.add(r.useful ? 'got' : r.listed ? 'ok' : 'meh'); }
      if (r.first) box.insertAdjacentHTML('afterbegin', '<p><b>' + esc(r.label) + '</b> ' + esc(r.text) + (lv === 'training' && !r.listed ? ' <small class="jx-bad">(this patient didn\'t need it)</small>' : '') + '</p>');
      note();
    }
    function ask(t, forced) {
      if (X.phase !== 'work') return;
      line('jxe-d', '<b>You</b> ' + esc(t));
      if (forced) { said(E.ask(t, forced)); return; }
      var s = E.smart(t);
      if (!s) { said(null); return; }
      if (s.k === 'hx') said(s.r);
      else if (s.k === 'ex') { line('jxe-sys', esc(s.r.label + ': ' + s.r.text)); exRes(s.r); }
      else { line('jxe-sys', esc(s.r.label + ': ' + s.r.text)); invRes(s.r); }
    }
    X.ask = ask;
    X.hint = function () { line('jxe-sys', esc('Hint: ' + E.hint())); };
    q('.jxe-in').addEventListener('submit', function (e) { e.preventDefault(); var t = input.value.trim(); input.value = ''; if (t) ask(t); });
    o.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button');
      if (!b || !o.contains(b)) return;
      if (b.hasAttribute('data-t')) tabTo(b.getAttribute('data-t'));
      else if (b.hasAttribute('data-ask')) { var h = HXD[b.getAttribute('data-ask')]; ask(h[2], h[0]); }
      else if (b.hasAttribute('data-ex') && X.phase === 'work') exRes(E.examine(b.getAttribute('data-ex')));
      else if (b.hasAttribute('data-inv') && X.phase === 'work') invRes(E.order(b.getAttribute('data-inv')));
      else if (b.classList.contains('jxe-hint')) line('jxe-sys', esc('Hint: ' + E.hint()));
      else if (b.classList.contains('jxe-mic')) { C.shut(); C.listen(); }
      else if (b.classList.contains('jxe-end')) {   // two taps: the first one asks
        if (X.phase === 'done' || b.classList.contains('sure')) { closeX(); return; }
        b.classList.add('sure'); b.textContent = 'Tap again: end unmarked';
        setTimeout(function () { if (b.parentNode) { b.classList.remove('sure'); b.textContent = 'End'; } }, 3500);
      }
    });
    var micObs = new MutationObserver(function () { var m = q('.jxe-mic'); if (m) m.classList.toggle('on', C.pane.getAttribute('data-s') === 'listen'); });
    micObs.observe(C.pane, { attributes: true, attributeFilter: ['data-s'] });
    X.micObs = micObs;
    function timeUp() {
      X.phase = 'dx';
      o.classList.add('locked');
      line('jxe-sys', 'Time\'s up for the history, examination and tests. Now give your diagnosis.');
      C.say('Time is up. Please give your diagnosis.');
      tabTo('dx');
    }
    if (end) X.timer = setInterval(function () {
      var left = end - Date.now();
      if (left <= 0) { clearInterval(X.timer); clock.textContent = '0:00'; clock.classList.add('over'); if (X.phase === 'work') timeUp(); return; }
      var s = Math.ceil(left / 1000);
      clock.textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2);
      clock.classList.toggle('low', s <= 60);
    }, 500);
    function dxForm() {
      var pn = q('.jxe-pane[data-p="dx"]');
      pn.innerHTML = '<form class="jxe-dx"><label>Most likely diagnosis<input type="text" name="dx" autocomplete="off" required placeholder="e.g. the organism or condition, and its type"></label>' +
        '<label>Differential diagnoses (at least two)<input type="text" name="ddx" autocomplete="off" placeholder="separate with commas"></label>' +
        '<label>Management plan<textarea name="mx" rows="5" placeholder="What you would do, in order. Say what you would avoid, too."></textarea></label>' +
        '<button type="submit" class="jx-go">Submit to the examiner</button></form>';
      pn.querySelector('form').addEventListener('submit', function (e) {
        e.preventDefault();
        var f = e.target;
        X.dx = f.dx.value.trim(); X.ddx = f.ddx.value.trim(); X.mx = f.mx.value.trim();
        if (!X.dx) { f.dx.focus(); return; }
        startViva();
      });
    }
    function startViva() {
      X.phase = 'viva'; clearInterval(X.timer); o.classList.add('locked');
      X.vq = (cs.viva || []).slice(0, 3); X.vi = 0; X.viva = [];
      if (!X.vq.length) { finish(); return; }
      askViva();
    }
    function askViva() {
      var v = X.vq[X.vi], pn = q('.jxe-pane[data-p="dx"]');
      pn.innerHTML = '<div class="jxe-viva"><span class="mono">VIVA · ' + (X.vi + 1) + ' of ' + X.vq.length + '</span><p class="jxe-vq">' + esc(v[0]) + '</p>' +
        '<form><textarea rows="4" name="a" placeholder="Answer in a few lines (or tap the mic and talk)"></textarea><div class="jxe-vacts"><button type="button" class="jxe-mic" aria-label="Talk">●</button><button type="button" class="linkish" data-vskip="1">Skip</button><button type="submit" class="jx-go">Answer</button></div></form></div>';
      var f = pn.querySelector('form');
      f.addEventListener('submit', function (e) { e.preventDefault(); X.viva.push(f.a.value.trim()); nextViva(); });
      pn.querySelector('[data-vskip]').addEventListener('click', function () { X.viva.push(''); nextViva(); });
      C.say('Viva question ' + (X.vi + 1) + '. ' + v[0]);
      if (!('ontouchstart' in window)) f.a.focus();
    }
    function nextViva() { X.vi++; if (X.vi < X.vq.length) askViva(); else finish(); }
    X.input = function (t) {   // what was heard by voice
      if (X.phase === 'work') { if (X.tab !== 'hx') tabTo('hx'); ask(t); return; }
      var ta = o.querySelector('.jxe-viva textarea') || (document.activeElement && o.contains(document.activeElement) && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName) ? document.activeElement : o.querySelector('.jxe-dx input[name="dx"]'));
      if (ta) { ta.value = (ta.value ? ta.value + ' ' : '') + t; ta.focus(); }
    };
    function finish() {
      X.phase = 'done';
      var res = score();
      var rec = JX.recordCase ? JX.recordCase(cs.id, res.total, lv, res) : 0;
      var pn = q('.jxe-pane[data-p="dx"]');
      o.classList.add('done');
      Array.prototype.forEach.call(o.querySelectorAll('.jxe-tabs button'), function (b) { b.disabled = b.getAttribute('data-t') !== 'dx'; });
      tabTo('dx');
      var grade = res.total >= 80 ? 'Excellent' : res.total >= 60 ? 'Pass' : 'Not yet a pass';
      pn.innerHTML = '<div class="jxe-score"><div class="jxe-big"><b>' + res.total + '</b><small>/ 100 · ' + esc(grade) + '</small></div>' +
        '<div class="jxe-bars">' + res.secs.map(function (s) { return '<span><i>' + esc(s.n) + '</i><em style="--w:' + Math.round(100 * Math.max(0, s.m) / s.of) + '%"></em><b>' + fmt(s.m) + '/' + s.of + '</b></span>'; }).join('') + '</div></div>' +
        (rec === 'nexus' ? '<div class="jxe-nexus">Nexus prime unlocked: a Legacy ZENO look. Wear it from ZENO settings or your Loadout.</div>' : lv === 'final' ? '<p class="jx-muted">Nexus prime: ' + Math.min(5, typeof rec === 'number' ? rec : 0) + ' of 5 different Final cases at 90+.</p>' : '') +
        (JX.caseReview ? JX.caseReview(cs, res, lv, E) : '') +
        '<h3>The diagnosis</h3><p><b>' + esc(cs.dx.name) + '</b>. You said: “' + esc(X.dx) + '” <small>(' + res.dx.how + ')</small></p>' +
        '<h3>The checklist</h3>' + res.secs.filter(function (s) { return s.items; }).map(function (s) {
          return '<details class="jxe-ck"' + (s.m < s.of ? ' open' : '') + '><summary>' + esc(s.n) + ' <b>' + fmt(s.m) + '/' + s.of + '</b></summary><ul>' + s.items.map(function (it) {
            return '<li class="' + (it.got > 0 ? 'y' : it.m < 0 ? 'x' : 'n') + '"><span>' + esc(it.t) + (it.d ? ' <small>' + esc(it.d) + '</small>' : '') + '</span><b>' + (it.m < 0 ? fmt(it.m) : fmt(it.got) + '/' + fmt(it.m)) + '</b></li>';
          }).join('') + '</ul></details>';
        }).join('') +
        (cs.teach ? '<h3>Teaching points</h3><p>' + esc(cs.teach) + '</p>' : '') +
        ((cs.cards || []).length ? '<p class="jxe-links">' + cs.cards.map(function (k) { var cd = JX.card(k); return cd ? '<button type="button" class="jv-link" data-jxopenc="' + esc(cd.l.id + '|' + k) + '">' + esc(cd.c.t) + '</button>' : ''; }).join(' ') + '</p>' : '') +
        (draft(cs) ? '<p class="jxe-draft">Draft case: written from your lectures plus standard medicine. Check it before sharing.</p>' : '') +
        '<div class="jxe-acts"><button type="button" class="jx-go" data-again="1">Another patient</button>' + (lv !== 'final' ? '<button type="button" class="jx-go ghost" data-harder="1">Same patient, ' + (lv === 'training' ? 'OSCE' : 'Final') + '</button>' : '') + '<button type="button" class="linkish" data-closex="1">Close</button></div>';
      pn.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('button');
        if (!b) return;
        if (b.hasAttribute('data-again')) { closeX(); picker(); }
        else if (b.hasAttribute('data-harder')) { closeX(); examine(cs, lv === 'training' ? 'osce' : 'final'); }
        else if (b.hasAttribute('data-closex')) closeX();
        else if (b.hasAttribute('data-jxopenc')) { var hh = b.getAttribute('data-jxopenc').split('|'); closeX(); H.openHit(hh[0], hh[1]); }
        else if (b.hasAttribute('data-jxdo')) { var cmd = b.getAttribute('data-jxdo'); closeX(); if (C.pane.hidden) C.open(false); C.hear(cmd); }
      });
      var sayIt = 'You scored ' + res.total + ' out of 100. ' + (res.total >= 80 ? JX.P('endGood', { s: res.total + ' out of 100' }) : res.total >= 60 ? 'A pass.' : 'Not a pass yet. Look at the checklist to see what was missed.') + ' The diagnosis was ' + cs.dx.name + '.';
      C.say(sayIt);
      if (res.total >= 80 || rec === 'nexus') C.flash('party', 3000);
      if (rec === 'nexus') { C.refreshLook(true); }
    }
    function score() {
      var hx = (cs.hx || []).filter(function (h) { return h[2] > 0; }).map(function (h) { return { t: HXD[h[0]] ? HXD[h[0]][1] : h[0], d: h[1], m: h[2], got: E.asked[h[0]] ? h[2] : 0 }; });
      var ex = (cs.ex || []).filter(function (x) { return x[2] > 0; }).map(function (x) { return { t: EXD[x[0]] ? EXD[x[0]][1] : x[0], d: x[0] === 'vitals' ? vitals(cs) : x[1], m: x[2], got: E.exd[x[0]] ? x[2] : 0 }; });
      var inv = (cs.inv || []).filter(function (x) { return x[2] > 0; }).map(function (x) { return { t: IND[x[0]] ? IND[x[0]][2] : x[0], d: x[1], m: x[2], got: E.ord[x[0]] ? x[2] : 0 }; });
      var extra = Object.keys(E.ord).filter(function (id) { return !(cs.inv || []).some(function (x) { return x[0] === id; }); });
      if (lv === 'final' && extra.length) extra.slice(0, 5).forEach(function (id) { inv.push({ t: 'Not needed: ' + IND[id][2], m: -1, got: 0 }); });
      var dx = markDx(cs, X.dx), ddx = markDdx(cs, X.ddx), mx = markMx(cs, X.mx);
      var viva = (X.vq || []).map(function (v, i) { return { t: v[0], d: 'Model answer: ' + v[1] + (X.viva[i] ? ' · You: ' + C.firstWords(X.viva[i], 30) : ' · You skipped it.'), m: 5, got: markViva(v, X.viva[i]) }; });
      var sum = function (a) { var s = 0; a.forEach(function (x) { s += x.m < 0 ? x.m : x.got; }); return s; };
      var secs = [
        { n: 'History', of: 25, items: hx, m: sum(hx) },
        { n: 'Examination', of: 15, items: ex, m: sum(ex) },
        { n: 'Investigations', of: 20, items: inv, m: Math.max(0, sum(inv)) },
        { n: 'Diagnosis', of: cs.dx.marks || 10, m: dx.m },
        { n: 'Differentials', of: (cs.ddx && cs.ddx.marks) || 5, items: (cs.ddx ? cs.ddx.accept : []).map(function (g) { var per = ((cs.ddx.marks || 5) / (cs.ddx.need || 2)); return { t: cap(g[0]), m: per, got: ddx.hit.indexOf(g[0]) >= 0 ? per : 0, d: 'any ' + (cs.ddx.need || 2) + ' of these score' }; }), m: ddx.m },
        { n: 'Management', of: 10, items: mx.items.map(function (x) { return { t: x.t, m: x.m, got: x.got }; }).concat(mx.harm.map(function (x) { return { t: x.t, m: x.m, got: 0 }; })), m: mx.m },
        { n: 'Viva', of: 15, items: viva, m: sum(viva) }
      ];
      var total = 0; secs.forEach(function (s) { total += Math.min(s.of, Math.max(0, s.m)); });
      return { total: Math.round(Math.max(0, Math.min(100, total))), secs: secs, dx: dx, comm: JX.caseScore2 ? JX.caseScore2(E, cs, lv) : null };   // communication: shown on its own, not in the 100
    }
    var m = { id: 'examiner', name: 'Examiner', s: 'exam', keep: false, nosplit: true, waiting: false, scope: 'exam',
      label: function () { return 'Examining'; }, where: function () { return cs.title; },
      chips: function () { return ['Hint', 'End the station']; },
      stop: function (silent) { closeX(true); if (!silent) C.reply('Station closed.'); },
      input: function (t) {
        if (/^(end the station|close the station)/.test(t)) { closeX(); return true; }
        if (/^(hint|give me a hint|clue)\b/.test(t)) { if (X && X.lv === 'training') X.hint(); else C.reply('No hints in ' + L.n + '. You can do this.'); return true; }
        if (X) X.input(t); return true;
      }
    };
    X.m = m;
    JX.enterMode(m);
    line('jxe-sys', esc(lv === 'training' ? 'Training: no clock. Topics that score turn green.' : 'The clock is running: ' + L.min + ' minutes for the history, examination and tests.'));
    C.say((p.who ? 'You are talking to ' + p.who + '. ' : '') + cs.stem, null, 'case');
    setTimeout(function () { if (!('ontouchstart' in window)) input.focus(); }, 60);
  }
  function invGroups() {
    var g = {}, order = [];
    INV.forEach(function (x) { if (!g[x[1]]) { g[x[1]] = []; order.push(x[1]); } g[x[1]].push(x); });
    return order.map(function (k) { return '<div class="jxe-ig"><span class="mono">' + esc(k) + '</span><div class="jxe-grid">' + g[k].map(function (x) { return '<button type="button" data-inv="' + x[0] + '">' + esc(x[2]) + '</button>'; }).join('') + '</div></div>'; }).join('');
  }
  function closeX(fromMode) {
    if (!X) return;
    clearInterval(X.timer);
    if (X.micObs) X.micObs.disconnect();
    if (X.o && X.o.parentNode) X.o.parentNode.removeChild(X.o);
    document.body.classList.remove('jxe-open');
    var mm = X.m; X = null;
    C.shut();
    if (!fromMode && JX.mode && JX.mode() === mm) JX.leaveMode(true);
  }
  JX.caseEngine = engine;   // for tests: a patient (and the marking) without the screen
  JX.caseMark = { dx: markDx, ddx: markDdx, mx: markMx, viva: markViva };
  JX.examinerOpen = function () { return !!X; };
})();
