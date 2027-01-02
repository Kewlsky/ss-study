/* ZENO and short forms (loaded after jx-intent.js, before jx-arabic.js): how medical students write and text.
   1. JX.shortForms("ttt of PUD, s/s & cx?") → "treatment of peptic ulcer, symptoms and complications?", before anything else reads the message.
      A short form that is itself a word in the lectures (SS agar, HUS, GERD) is left alone.
   2. "what does HUS stand for?" gets the full name. */
(function () {
  'use strict';
  var C = window.JXCORE, JX = window.JX;
  if (!C || !JX || !JX.think) return;

  /* ---------- 1. short → long ---------- */
  var SIGN = [   // with signs in them: before the signs are thrown away
    [/\bs ?[\/&] ?s\b/gi, 'symptoms'], [/\bs\/e'?s?\b/gi, 'side effects'], [/\bc\/p\b/gi, 'clinical picture'], [/\bc\/i'?s?\b/gi, 'contraindications'], [/\bd\/d'?s?\b/gi, 'differential diagnosis'],
    [/\bn ?[\/&] ?v\b/gi, 'vomiting'], [/\bw\/o\b/gi, 'without'], [/\bb\/w\b/gi, 'between'], [/\bb\/c\b/gi, 'because'], [/\bw\/ ?(?=[a-z])/gi, 'with '], [/\bh ?\. ?p\.?(?= |$)/gi, 'h pylori'],
    [/\bz\/?-?e s(yndrome)\b/gi, 'zollinger ellison s$1'], [/\s&\s/g, ' and '], [/([a-z])\s\+\s([a-z])/gi, '$1 and $2']
  ];
  var CASE = { BA: 'bile acids', BAs: 'bile acids', SE: 'side effects', SEs: 'side effects', CI: 'contraindications', IMA: 'inferior mesenteric artery', PV: 'portal vein', DU: 'duodenal ulcer', CD: 'c difficile', EH: 'e histolytica', CA: 'carcinoma', Ca: 'carcinoma', DM: 'diabetes' };   // only in capitals
  var WORD = {
    // the clinical words
    ttt: 'treatment', tttt: 'treatment', ttmt: 'treatment', trt: 'treatment', tx: 'treatment', rx: 'treatment', mgmt: 'treatment', mngmt: 'treatment', dx: 'diagnosis', diag: 'diagnosis', dgx: 'diagnosis', ddx: 'differential diagnosis',
    sx: 'symptoms', ssx: 'symptoms', symp: 'symptoms', sympt: 'symptoms', symps: 'symptoms', cp: 'clinical picture', cx: 'complications', comp: 'complications', comps: 'complications', compl: 'complications', complic: 'complications',
    inv: 'diagnosis', invs: 'diagnosis', invest: 'diagnosis', ppx: 'prevention', prev: 'prevention', prevent: 'prevention', hx: 'history', moa: 'mechanism', mech: 'mechanism', pathoph: 'pathogenesis', pathophys: 'pathogenesis', pathogen: 'pathogenesis',
    etio: 'causes', aetio: 'causes', etiol: 'causes', etiology: 'causes', aetiology: 'causes', abx: 'antibiotics', abtx: 'antibiotics', pt: 'patient', pts: 'patients', defn: 'definition', fxn: 'function', fxns: 'functions', func: 'function', funcs: 'functions',
    epi: 'epidemiology', micx: 'microscope', c0mp: 'complications',
    // diseases, structures, substances
    pud: 'peptic ulcer', gu: 'gastric ulcer', zes: 'zollinger ellison', hp: 'h pylori', hpylori: 'h pylori', shig: 'shigella', salm: 'salmonella', campylo: 'campylobacter', blasto: 'blastocystis', tsaginata: 't saginata', tsolium: 't solium',
    h2b: 'h2 blockers', h2bs: 'h2 blockers', h2ra: 'h2 blockers', h2ras: 'h2 blockers', h2rb: 'h2 blockers', h2rbs: 'h2 blockers', ues: 'upper oesophageal sphincter', sma: 'superior mesenteric artery', cbd: 'bile duct', gda: 'gastroduodenal artery', gb: 'gall bladder',
    ens: 'enteric nervous system', icc: 'interstitial cells of cajal', iccs: 'interstitial cells of cajal', bili: 'bilirubin', hb: 'haemoglobin', hgb: 'haemoglobin', rbc: 'red blood cells', rbcs: 'red blood cells', chol: 'cholesterol', cho: 'carbohydrates', carbs: 'carbohydrates', carb: 'carbohydrate',
    ptn: 'protein', ptns: 'proteins', aas: 'amino acids', scc: 'squamous cell carcinoma', eso: 'oesophagus', oeso: 'oesophagus', duod: 'duodenum', panc: 'pancreas', intest: 'intestine', stom: 'stomach',
    // texting
    b4: 'before', btwn: 'between', btw2: 'between', bw: 'between', bc: 'because', plz: 'please', pls: 'please', tmrw: 'tomorrow', tmr: 'tomorrow', tmw: 'tomorrow', '2mrw': 'tomorrow', tomo: 'tomorrow', '2day': 'today', tdy: 'today', '2nite': 'tonight', tn: 'tonight',
    idk: 'i dont know', wdym: 'what do you mean', smth: 'something', sth: 'something', explane: 'explain', explan: 'explain', explian: 'explain', expalin: 'explain', exlain: 'explain', explin: 'explain', eplain: 'explain', da: 'the', dis: 'this', dat: 'that', expl: 'explain', expln: 'explain', xplain: 'explain', lec: 'lecture', lecs: 'lectures', chap: 'chapter', mins: 'minutes', hrs: 'hours', ques: 'questions', qs: 'questions', qz: 'quiz', imp: 'important',
    diffs: 'differences', whr: 'where', ppl: 'people', cn: 'can', wanna: 'want to', gonna: 'going to', lemme: 'let me', dunno: 'i dont know', hw: 'how', wat: 'what', wats: 'what is', whts: 'what is', wuts: 'what is', rly: 'really', smt: 'something', sumn: 'something', cmpr: 'compare', summ: 'summary', recap: 'recap'
  };
  var NEXT = [   // clear only with what comes after or before
    [/\bdef(?= of\b| [a-z]+$)/gi, 'definition'], [/\bepi(?= curves?\b)/gi, 'epidemic'], [/\brr(?= (?:vs|versus|and|or|&)\b)/gi, 'relative risk'], [/( (?:vs|versus|and|or|&) )or\b/gi, '$1odds ratio'], [/\bbs(?= of\b| to\b)/gi, 'blood supply'], [/\bns(?= of\b| to\b)/gi, 'nerve supply'], [/\bld(?= of\b)/gi, 'lymph drainage'], [/\bca(?= (?:of|stomach|(?:o?e)sophagus|pancreas)\b)/gi, 'carcinoma'],
    [/(^ *|what(?:s| is|'s)? (?:the )?|the |key |main )diff(?= |$)/gi, '$1difference'], [/ diff(?= between | btwn )/gi, ' difference'], [/(^| )(\d+) ?qs?\b/gi, '$1$2 questions'], [/(^| )(\d+) ?hrs?\b/gi, '$1$2 hours'], [/(^| )n(?= [a-z]{3})/gi, '$1and'],
    [/(what|where|who|how|why|when) r\b/gi, '$1 are'], [/\b(tell|teach|quiz|test|show|give) m\b/gi, '$1 me']
  ];
  function known(w) { return JX.wordKind && JX.wordKind(w) === 1 && !/^(?:sma|pud|pathogen|prevent|carb|cho)$/.test(w); }   // a lecture word by itself: it stays
  function shortForms(text) {
    var s = ' ' + String(text || '') + ' ';
    SIGN.concat(NEXT).forEach(function (r) { s = s.replace(r[0], r[1]); });
    s = s.replace(/[A-Za-z0-9]+/g, function (w, i, all) {
      if (/['’.\-]/.test(all.charAt(i - 1)) && all.charAt(i - 2) !== ' ' && /[A-Za-z]/.test(all.charAt(i - 2))) return w;   // the end of "c.diff", "it's"
      if (Object.prototype.hasOwnProperty.call(CASE, w)) return CASE[w];
      var l = w.toLowerCase();
      return Object.prototype.hasOwnProperty.call(WORD, l) && !known(l) ? WORD[l] : w;
    });
    s = s.trim();
    var m = s.match(/^(?:please )?(?:(?:give|ask|get|show|send) me |i want |do |make me |let me do )?(\d{1,2}) (?:random |more |quick )?(?:questions?|mcqs?)(?: (?:on|about|from|in|of) (.+))?$/i);   // "10 qs on giardia"
    if (m) s = 'quiz me' + (m[2] ? ' on ' + m[2] : '');
    m = String(text || '').match(/\b(\d{1,2}) ?(?:random |more |quick )?(?:questions?|mcqs?|qs?)\b/i);
    if (C.quizSize) C.quizSize(m ? +m[1] : 0);
    return s;
  }
  JX.shortForms = shortForms;

  /* ---------- a part of an organ, by any of its names: "blood supply of the stomach" is the card "The arteries" ---------- */
  var PART = [[/\b(?:blood|arterial) supply\b|\barter(?:y|ies)\b/, /blood supply|arter/i, 'Blood supply'], [/\bvenous drainage\b|\bveins?\b/, /vein|venous/i, 'Venous drainage'], [/\bnerve supply\b|\binnervation\b/, /nerve|innervation/i, 'Nerve supply'], [/\blymph(?:atic)?s?(?: drainage)?\b/, /lymph/i, 'Lymph drainage']];
  JX.partOf = function (t) {   // → {e, key, name}, or null
    var s = ' ' + JX.nrm(t) + ' ', p = PART.filter(function (x) { return x[0].test(s); }); if (p.length !== 1) return null;
    var left = s.replace(p[0][0], ' ').replace(/\b(?:what|whats|is|are|the|of|to|for|explain|tell|me|about|describe|list|show|give|and|its)\b/g, ' ').replace(/\s+/g, ' ').trim(); if (!left) return null;
    var e = (JX.findEnts('the ' + left) || [])[0]; if (!e || e.kind !== 'topic' || JX.nrm(e.sh).replace(/^the /, '') !== left) return null;
    var ks = (e.keys || []).filter(function (k) { var c = JX.card(k); return c && p[0][1].test(c.c.t); }); if (!ks.length) return null;
    return { e: e, key: ks[0], name: p[0][2] + ' of ' + e.sh.replace(/^The /, 'the ') };
  };

  /* ---------- several things about one topic: "causes, symptoms and treatment of giardia" → three answers, in order ---------- */
  var ASP = [['causes', /\b(?:causes?|aetiology)\b/], ['spread', /\b(?:transmission|spread|mode of (?:infection|transmission))\b/], ['morphology', /\bmorphology\b/], ['life cycle', /\blife ?cycle\b/], ['pathogenesis', /\b(?:pathogenesis|mechanism)\b/], ['symptoms', /\b(?:clinical picture|symptoms?(?: and signs?)?|signs?(?: and symptoms?)?)\b/], ['diagnosis', /\b(?:diagnosis|differential diagnosis)\b/], ['treatment', /\btreatment\b/], ['complications', /\bcomplications?\b/], ['prevention', /\bprevention\b/]];
  var split0 = JX.split;
  JX.split = function (t) {
    var p = split0(t); if (p.length > 1 || !JX.findEnts || t.length > 140 || /\b(?:compare|versus|vs|differ\w*|between|quiz|open|case)\b/.test(t)) return p;
    var es = JX.findEnts(t); if (es.length !== 1) return p;
    var hits = ASP.map(function (a) { var m = t.match(a[1]); return m ? { a: a[0], i: m.index, w: m[0] } : null; }).filter(Boolean).sort(function (x, y) { return x.i - y.i; });
    if (hits.length < 2) return p;
    var left = ' ' + t + ' '; hits.forEach(function (h) { left = left.replace(h.w, ' '); });
    var names = [es[0].n, es[0].sh].concat(es[0].al || []).join(' ').toLowerCase();
    left = left.split(/\s+/).filter(function (w) { return w && names.indexOf(w.replace(/s$/, '')) < 0 && !/^(?:what|whats|is|are|the|its|of|for|and|a|an|in|on|to|tell|me|about|explain|give|list|describe|with|also|please|arabic|english)$/.test(w); });
    if (left.length) return p;
    var seen = {};   // two parts on the same card ("symptoms, diagnosis" of peptic ulcer): shown once
    hits = hits.filter(function (h) { var c = JX.aspectCards && JX.aspectOf(h.a) ? JX.aspectCards(es[0], JX.aspectOf(h.a))[0] : null, k = c && c.c.k; if (!k) return true; if (seen[k]) return false; seen[k] = 1; return true; });
    if (hits.length < 2) return p;
    var tail = /\barabic\b/.test(t) ? ' in arabic' : '';
    return hits.map(function (h) { return h.a + ' of ' + es[0].sh.toLowerCase() + tail; });
  };

  /* ---------- 2. what it stands for ---------- */
  var FULL = {
    pud: 'peptic ulcer disease', gerd: 'gastro-oesophageal reflux disease', les: 'lower esophageal sphincter', ues: 'upper esophageal sphincter', ppi: 'proton pump inhibitor', nsaid: 'non-steroidal anti-inflammatory drug', hcl: 'hydrochloric acid', git: 'gastrointestinal tract',
    hus: 'haemolytic uraemic syndrome: haemolytic anaemia, thrombocytopenia and acute renal failure', etec: 'enterotoxigenic E. coli', epec: 'enteropathogenic E. coli', eiec: 'enteroinvasive E. coli', ehec: 'enterohaemorrhagic E. coli', eaec: 'enteroaggregative E. coli', lt: 'heat-labile toxin', st: 'heat-stable toxin',
    tcbs: 'thiosulphate citrate bile sucrose agar', xld: 'xylose lysine deoxycholate agar', dca: 'deoxycholate citrate agar', ss: 'Salmonella-Shigella agar', tsi: 'triple sugar iron agar', elisa: 'enzyme-linked immunosorbent assay', pcr: 'polymerase chain reaction', ihat: 'indirect haemagglutination test', zn: 'Ziehl–Neelsen stain',
    cck: 'cholecystokinin', gip: 'glucose-dependent insulinotropic peptide', vip: 'vasoactive intestinal peptide', grp: 'gastrin-releasing peptide', ecl: 'enterochromaffin-like cell', cftr: 'cystic fibrosis transmembrane conductance regulator', fxr: 'farnesoid X receptor', ens: 'enteric nervous system', icc: 'interstitial cells of Cajal',
    ivc: 'inferior vena cava', sma: 'superior mesenteric artery', ima: 'inferior mesenteric artery', cbd: 'common bile duct', malt: 'mucosa-associated lymphoid tissue', ibs: 'irritable bowel syndrome', ctz: 'chemoreceptor trigger zone', ors: 'oral rehydration salts', eao: 'endarteritis obliterans', lblb: 'lung, bone, liver, brain (where cancer spreads by blood)',
    rr: 'relative risk', or: 'odds ratio', ppe: 'personal protective equipment', cbc: 'complete blood count', uti: 'urinary tract infection', who: 'World Health Organization', pth: 'parathyroid hormone', alp: 'alkaline phosphatase', zes: 'Zollinger–Ellison syndrome', ebe: 'end-of-block exam', ospe: 'objective structured practical examination',
    moa: 'mechanism of action', ddx: 'differential diagnosis', dx: 'diagnosis', tx: 'treatment', rx: 'treatment', ttt: 'treatment', sx: 'symptoms', hx: 'history', cp: 'clinical picture', gb: 'gall bladder', rbc: 'red blood cell', ct: 'computed tomography', mri: 'magnetic resonance imaging', hiv: 'human immunodeficiency virus', udp: 'uridine diphosphate',
    lft: 'liver function tests', ast: 'aspartate aminotransferase (SGOT)', alt: 'alanine aminotransferase (SGPT)', sgot: 'serum glutamate-oxaloacetate transaminase (AST)', sgpt: 'serum glutamate-pyruvate transaminase (ALT)', ggt: 'gamma-glutamyl transferase', pt: 'prothrombin time', hcc: 'hepatocellular carcinoma',
    hav: 'hepatitis A virus', hbv: 'hepatitis B virus', hcv: 'hepatitis C virus', hdv: 'hepatitis D virus', hev: 'hepatitis E virus', hbsag: 'hepatitis B surface antigen', hbeag: 'hepatitis B e antigen', hbig: 'hepatitis B immunoglobulin', daa: 'direct-acting antiviral',
    afp: 'acute flaccid paralysis', opv: 'oral polio vaccine', ipv: 'inactivated polio vaccine', epi: 'Expanded Programme on Immunization', sia: 'supplementary immunization activity', tcv: 'typhoid conjugate vaccine', wash: 'water, sanitation and hygiene', mdr: 'multidrug-resistant', xdr: 'extensively drug-resistant', mmc: 'migrating myoelectric complex',
    sglt: 'sodium–glucose cotransporter', glut: 'glucose transporter', scfa: 'short-chain fatty acid', smct1: 'sodium/monocarboxylate cotransporter 1', cmv: 'cytomegalovirus', ebv: 'Epstein–Barr virus', ria: 'radioimmunoassay', vicps: 'Vi capsular polysaccharide vaccine', pas: 'periodic acid–Schiff stain', rer: 'rough endoplasmic reticulum', ser: 'smooth endoplasmic reticulum'
  };
  var ASKF = [/^what (?:does|do|is|are) (?:the )?([a-z0-9]{2,6}) (?:stands? for|short for|(?:an )?abbreviation (?:of|for)|abbreviated from)$/, /^(?:whats|what is|tell me|give me)? ?(?:the )?(?:full (?:form|name|word)|long form|abbreviation|meaning) (?:of|for) (?:the )?([a-z0-9]{2,6})$/, /^([a-z0-9]{2,6}) (?:stands? for(?: what)?|full (?:form|name)|abbreviation)$/, /^what (?:does|do) (?:the )?([a-z0-9]{2,6}) mean$/];
  function fullForm(raw) {
    var t = String(raw || '').toLowerCase().replace(/[’'"?!.,]/g, '').replace(/\s+/g, ' ').trim(), m = null;
    ASKF.some(function (r) { m = t.match(r); return m; });
    if (!m) return '';
    var k = m[1], s = /s$/.test(k) && !FULL[k] ? k.slice(0, -1) : k;
    return Object.prototype.hasOwnProperty.call(FULL, s) ? s : '';
  }
  JX.fullForm = function (raw) { var k = fullForm(raw); return k ? k.toUpperCase().replace(/^HCL$/, 'HCl') + ' stands for ' + FULL[k] + '.' : ''; };
  var think0 = JX.think, und0 = JX.understand;
  JX.think = function (t, raw) {
    if (!(JX.mode && JX.mode()) && !C.quizOn()) {
      var pt = !(JX.pending && JX.pending()) && !/^(?:quiz|open|teach|test|compare|why|how|case)\b/.test(t) && JX.partOf(t);
      if (pt) { JX.remember({ ents: [pt.e], intent: 'define' }); JX.cardAnswer(pt.e, pt.key, pt.name); C.setChips(['Quiz me on ' + pt.e.sh, 'Open it']); return true; }
      var full = JX.fullForm(JX.rawNow || raw);
      if (full) {
        if (JX.pending && JX.pending() && JX.cancelPending) JX.cancelPending();
        C.reply(full);
        var es = JX.findEnts ? JX.findEnts(shortForms(fullForm(JX.rawNow || raw))) : [];
        C.setChips(es.length ? ['Explain ' + es[0].sh, 'Quiz me on ' + es[0].sh] : ['What should I study?', 'Quiz me']);
        return true;
      }
    }
    return think0(t, raw);
  };
  JX.understand = function (t, raw) { return JX.fullForm(JX.rawNow || raw) ? 'What a short form means' : und0 ? und0(t, raw) : ''; };
})();
