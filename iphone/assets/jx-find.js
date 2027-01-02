/* ZENO · finding the right card for a study question (loaded after jx-graph.js).
   The first search only knew exact words: "after a fatty meal" missed "fatty food", "what stimulates acid" landed on the card
   about what stops it, and "why do NSAIDs cause ulcers" said it didn't know NSAIDs. This one:
   - reads word families (secretes, secretion, secreted), one spelling, and what students call things (meal = food, side effect =
     adverse effect, HCl = acid, pinworm = Enterobius);
   - weighs rare words more than common ones, a card's title more than its text, and also reads the Q bank questions linked to a
     card (another way of asking for the same card);
   - knows opposites (what stimulates / what stops), and "how long" wants a time;
   - says it when your lectures don't have it, or when the card found leaves out part of the question. It never guesses.
   Nothing here is generated: every answer is a card. Tests: prototypes/sentience/tests.js (find), study_lines.js. */
(function () {
  'use strict';
  var C = window.JXCORE, JX = window.JX;
  if (!C || !JX) return;

  /* ---------- words ---------- */
  var IRR = { bloody: 'blood', safest: 'safe', safer: 'safe', curve: 'curvatur', curvature: 'curvatur', curvatures: 'curvatur', bones: 'bone', dots: 'dot', drainage: 'drain', drains: 'drain', drained: 'drain', identif: 'identify', identifies: 'identify', identified: 'identify', excretory: 'excret', morpholog: 'morphology', intoleranc: 'intoleran', intolerant: 'intoleran', intolerance: 'intoleran', absorpt: 'absorb', absorption: 'absorb', transmission: 'transmit', transmitted: 'transmit', transmissible: 'transmit', pancreatic: 'pancreas', pancrea: 'pancreas', stomachs: 'stomach', diagnosis: 'diagnos', diagnostic: 'diagnos', diagnose: 'diagnos', diagnosed: 'diagnos', diagnoses: 'diagnos',
    hypotheses: 'hypothes', hypothesis: 'hypothes', nuclei: 'nucleus', nucleate: 'nucleus', quadrinucleate: 'nucleus', bacterium: 'bacteria', biliary: 'bile', mucous: 'mucus', mucosal: 'mucosa', intestinal: 'intestin', intestine: 'intestin', intestines: 'intestin', duodenal: 'duodenum', jejunal: 'jejunum', ileal: 'ileum', caecal: 'caecum', cecal: 'caecum',
    colonic: 'colon', arterial: 'artery', arteries: 'artery', venous: 'vein', veins: 'vein', neural: 'nerve', nerves: 'nerve', innervation: 'nerve', innervated: 'nerve', lymphatic: 'lymph', lymphatics: 'lymph', ulcerative: 'ulcer', ulceration: 'ulcer', ulcers: 'ulcer', toxic: 'toxin', toxins: 'toxin',
    children: 'child', childhood: 'child', worms: 'worm', feces: 'stool', faeces: 'stool', faecal: 'stool', causation: 'cause', causes: 'cause', caused: 'cause', acidic: 'acid', acidity: 'acid', acids: 'acid', synthesis: 'synthes', synthesised: 'synthes', synthesized: 'synthes', metabolism: 'metabol', metabolic: 'metabol',
    malignant: 'malignan', malignancy: 'malignan', emesis: 'vomit', vomiting: 'vomit', use: 'use', uses: 'use', used: 'use', using: 'use', safe: 'safe', sites: 'site', phases: 'phase', does: '', die: 'die', survive: 'survive', survival: 'survive', survives: 'survive', itch: 'itch', itching: 'itch', itchy: 'itch',
    colour: 'colour', colours: 'colour', coloured: 'colour', pregnant: 'pregnan', pregnancy: 'pregnan', spreads: 'spread', spreading: 'spread', recurrence: 'recur', recurrent: 'recur', gallstones: 'gallstone', stones: 'stone', activation: 'activat', active: 'activat', activated: 'activat', activates: 'activat', inactive: 'inactiv',
    treatment: 'treat', treated: 'treat', therapy: 'treat', eradication: 'eradicat', eradicate: 'eradicat', newborns: 'newborn', neonate: 'newborn', neonatal: 'newborn', neonates: 'newborn', oxidation: 'oxidis', oxidises: 'oxidis' };
  Object.keys(IRR).forEach(function (k) { var v = IRR[k]; if (v && !Object.prototype.hasOwnProperty.call(IRR, v)) IRR[v] = v; });   // "ulcer" is the family of "ulcers", not "ulc"
  function fam(w) {   // the family of a word: secretes, secretion, secreted → secret
    if (Object.prototype.hasOwnProperty.call(IRR, w)) return IRR[w];
    w = w.replace(/oe/g, 'e').replace(/ae/g, 'e');
    if (w.length < 5) return /[^su]s$/.test(w) && w.length > 3 ? w.slice(0, -1) : w;
    var s = w.replace(/ies$/, 'y').replace(/([^su])s$/, '$1');
    if (s.length > 6) s = s.replace(/(?:ations?|ators?|ating|ated|ates?|ative)$/, '').replace(/(?:ions?|ors?|ive|ing|ed|ers?|ment|ic|al|ous)$/, '');
    else s = s.replace(/(?:ing|ed|er)$/, '');
    s = s.replace(/absorpt$/, 'absorb').replace(/e$/, '');
    if (Object.prototype.hasOwnProperty.call(IRR, s)) return IRR[s];
    return s.length >= 3 ? s : w;
  }
  var STOP = {};
  ('a an the of on in at to for from by with as is are was were be been being am and or but if so then than that this these those it its i me my mine you your we our us they them their he she his her im ive id s t re do did done dont doesnt didnt isnt arent cant ' +
   'what whats which who whos whom whose why how hows when where can could would should shall will may might must have has had get gets got gives give given giving please zeno jarvis tell explain describe define list name show say know need want think mean means meaning called call ' +
   'about any some all also just only very really much more most less least other another same each every both there here up down out into onto over again still yet not no yes ok okay like things thing stuff something anything someone people person patient patients ' +
   'itself themselves many true false shouldnt wouldnt couldnt cannot wont hasnt havent hadnt turn turns become becomes develop develops into following statement select tick indicate choose select which except associated likely happen happens happening come comes coming go goes going make makes take takes see find found look looks way ways kind sort lot etc vs im question lecture lectures card cards slide slides exam important simply easy simple simpler simplest easier easiest words briefly short detail details help understand understanding tell quick quickly fast body human one two ' +
   'exactly actually basically normally usually mainly main major between during after before because due through while until without within under').split(' ').forEach(function (w) { STOP[w] = 1; });
  // what students say → what the lectures say: [the student's words, the lecture's words, how close]
  var SAY = [
    ['meal eat eating ate dinner lunch food', 'food meal'], ['fatty fat fats greasy oily lipid lipids', 'fat fatty lipid triglyceride triglycerides'], ['hcl acid acidity hydrochloric', 'acid hcl'], ['gut bowel git gi', 'git gut intestine bowel gastrointestinal'],
    ['stomach gastric belly tummy', 'stomach gastric'], ['liver hepatic', 'liver hepatic'], ['kidney renal', 'kidney renal'], ['gullet oesophagus esophagus oesophageal foodpipe', 'oesophagus esophagus oesophageal'], ['poop poo stool stools feces faeces', 'stool faeces'], ['pee urine', 'urine'],
    ['pale clay white', 'pale clay'], ['cancer cancers cancerous carcinoma tumor tumour tumors tumours malignancy neoplasm', 'carcinoma tumour cancer adenocarcinoma malignant'], ['drug drugs medicine medicines medication medications pill pills', 'drug drugs'],
    ['adverse', 'adverse bad'], ['kid kids child children infant infants baby babies toddler infantile', 'children child infants infantile'], ['newborn newborns neonate neonates neonatal baby babies', 'newborn neonatal'], ['stop stops stopping inhibit inhibits inhibition brake brakes decrease decreases reduce reduces lower lowers block blocks suppress suppresses prevent', 'inhibits inhibit brakes less lower block blocks stops reduces', .8],
    ['stimulate stimulates stimulator increase increases raise raises trigger triggers promote promotes enhance', 'stimulates stimulators more increases raise raises', .8], ['release releases released secrete secretes secretion produce produces made formed form synthesize synthesise', 'secretes secretion release releases makes made formed forms synthesis', .8],
    ['start starts begin begins', 'starts begins 1st', .7], ['big bigger biggest large largest', 'largest large bigger biggest'], ['small smaller smallest', 'smallest small'], ['excreted excretion excrete eliminated lost', 'excreted excretion excrete excretes lost'], ['perforate perforates perforated perforation burst', 'perforation perforates'], ['ammonia nh3', 'ammonia urea'], ['cure treat treats treated treatment therapy manage management', 'treatment treat therapy'], ['diagnose diagnosed diagnosis detect detected test tests testing investigate investigation confirm', 'diagnosis test tests detect lab'], ['symptom symptoms sign signs presentation picture', 'symptoms clinical picture signs'],
    ['framework', 'step steps stages', .5], ['steps step stages', 'step steps stages'], ['role roles function functions job jobs purpose', 'functions function role jobs job does', .8], ['protect protects protection barrier defend defence', 'barrier protects defence protective', .85], ['pinworm pinworms oxyuris threadworm', 'enterobius pinworm'], ['tapeworm tapeworms', 'taenia tapeworm tapeworms'],
    ['amoebic amoeba amoebiasis amebic ameba amebiasis entamoeba histolytica', 'amoebic amoebiasis entamoeba histolytica'], ['giardia giardiasis', 'giardia giardiasis'], ['aids hiv immunocompromised immunosuppressed', 'aids hiv immunocompromised'], ['ppi ppis omeprazole', 'ppis proton pump omeprazole'],
    ['laxative laxatives purgative purgatives cathartic', 'laxative purgative purgatives cathartic'], ['constipation constipated', 'constipation'], ['constipation constipated', 'purgatives purgative laxative', .6], ['aspirin ibuprofen painkiller painkillers nsaid nsaids', 'nsaids nsaid'], ['antacid antacids', 'antacid antacids'], ['reflux gerd heartburn', 'reflux gerd heartburn'],
    ['microscope microscopic microscopy histology histological', 'microscope microscopic microscopy stain'], ['chemo chemotherapy', 'chemotherapy'], ['antiemetic antiemetics antinausea', 'antiemetic antiemetics'], ['glucose galactose monosaccharide monosaccharides sugar sugars', 'glucose monosaccharides sugar carbohydrates', .8], ['starch carb carbs carbohydrate carbohydrates', 'carbohydrate carbohydrates starch'],
    ['protein proteins', 'protein proteins'], ['danger dangerous risky serious severe', 'danger severe threatening complications precancerous', .7], ['avoid contraindicated contraindication contraindications safe', 'never not danger contraindicated avoid contraindications', .6], ['behind posterior', 'posterior behind'], ['front anterior', 'front anterior'],
    ['supply supplies supplied supplying', 'supply supplies artery arteries', .5], ['vessel vessels blood', 'blood arteries artery veins vessels', .8], ['relations relation related borders', 'relations front behind borders surfaces', .7], ['location located lie lies site position', 'site lies region', .8], ['size capacity volume big hold holds', 'size capacity holds litres volume', .8],
    ['epithelium lining lined', 'epithelium mucosa lined'], ['muscle muscles muscular', 'muscle muscularis'], ['layer layers', 'layers layer zones'], ['shape shaped look', 'shape shaped', .7], ['catch caught transmitted transmission spread spreads contagious infect infected infection', 'spread caught infection infective transmission', .8], ['contagious', 'spread caught person'],
    ['returns returning recur recurs reinfection autoinfection', 'autoinfection reinfection recurrence repeat'], ['forms form', 'forms form'], ['bug bugs germ germs organism organisms bacteria', 'organism bacteria'], ['chicken poultry', 'poultry chicken'], ['beef cow cattle', 'beef cattle saginata'], ['pork pig pigs', 'pork pigs solium'],
    ['throw puke vomit vomiting', 'vomiting emetic emetics'], ['poisoning poison', 'poisoning'], ['colour coloured color', 'colour coloured'], ['ors rehydration rehydrate', 'ors rehydration rehydrate'], ['tell differentiate distinguish different difference', 'versus difference', .6],
    ['risk factors factor', 'risk factors why', .7], ['plexus plexuses', 'plexus plexuses'], ['myenteric auerbach auerbachs', 'myenteric auerbach'], ['submucosal meissner meissners', 'meissner submucosa'], ['open opens opening', 'opens opening ends papilla ampulla'], ['cryptosporidium cryptosporidiosis crypto', 'cryptosporidium cryptosporidiosis'], ['enterobius enterobiasis', 'enterobius enterobiasis'], ['shigella shigellosis', 'shigella shigellosis'],
    ['salmonella salmonellosis', 'salmonella salmonellosis'], ['taenia taeniasis', 'taenia taeniasis'], ['papilla papillae', 'papillae filiform fungiform circumvallate foliate', .8], ['norwalk norovirus', 'norovirus norwalk'], ['swallow swallowed swallowing', 'swallow swallowed ingested ingestion'], ['swelling enlarged enlargement', 'enlarged enlargement'], ['itch', 'pruritus itching'], ['fast fastest quickest rapid', 'fast hours rapid acts', .6], ['ringer dehydrated dehydration', 'dehydration rehydration'], ['recycle recycled recirculate recirculated reabsorbed', 'enterohepatic circulation recirculate reabsorbed'], ['autoimmune', 'autoimmune antibodies'], ['nucleus nuclei', 'nuclei quadrinucleate binucleate nucleus'], ['media medium culture cultured agar grow grows', 'agar culture medium media'],
    ['missing lack lacks lacking deficiency deficient absent absence', 'deficiency lack absent without'], ['bicarbonate hco3 hco', 'hco bicarbonate'], ['vagus vagal', 'vagus vagal parasympathetic', .8], ['enter enters invade invades invasion penetrate penetrates', 'invades invade invasion enters penetrates'], ['curling', 'stress burns'], ['soften softens softening softener soft', 'soft softens softening'], ['mouth oral saliva salivary', 'salivary saliva oral mouth'], ['break breaks broken breakdown digest digests digested digestion', 'digest digests digestion breaks breakdown'], ['zymogen zymogens proenzyme inactive', 'zymogens inactive zymogen'],
    ['surgery operation operative', 'surgery operation'], ['hard', 'hard'], ['over ended end ends finish', 'over end ends', .7], ['curve', 'curve'], ['interactions interaction interact', 'interactions inhibits enzymes cytochrome warfarin'],
    ['feed feeds feeding nourish', 'supply supplies artery arteries', .8], ['carry carries carried transport transports transported', 'carries carried transport rides', .8], ['keep keeps kept', 'store stores stored storage', .8], ['hang hangs hung suspend suspends suspended attach attached attaches', 'hung attached suspended mesentery mesocolon', .8],
    ['reuse reused recycled', 'enterohepatic circulation recirculate reabsorbed'], ['endoscopy endoscope scope', 'endoscopy endoscope noninvasive', .7], ['scratch scratches scratching', 'itch itching pruritus'], ['yellow', 'yellow jaundice', .7], ['top upper superior', 'superior upper', .8], ['sick ill unwell', 'illness disease', .5], ['kill kills killed', 'kills treatment', .6],
    ['split splits cut cuts cleave cleaves', 'cuts digest digests breaks splits', .8], ['squeeze squeezes push pushes', 'peristalsis motility', .7], ['detergent soap', 'surfactant'], ['results result findings', 'findings report results', .8], ['ended end over', 'ended over working', .8],
    ['hurt hurts harm harms damage damages ruin ruins irritate irritates', 'damage damages harm irritates breaks erosion', .8], ['mess messes mix mixes react reacts clash', 'interactions interaction inhibits enzymes', .7], ['breast breasts boobs', 'gynecomastia'], ['spit drool', 'saliva salivary'], ['stick sticks stuck adhere adheres', 'attached attach adheres adhere sticks attaches', .9], ['basic', 'alkaline', .9], ['old elderly aged', 'elderly old', .9],
    ['length', 'length metres cm mm long', .8], ['live lives lifespan survive', 'survive replaced renewed life', .7], ['suspect suspected', 'suspected implicated vehicle', .7], ['danger dangerous harmful', 'danger symptoms harm does', .5], ['reservoir source sources', 'reservoir source spread caught', .6], ['peristalsis', 'peristalsis motility contraction contractions', .8], ['lump lumps mass growth growths', 'tumour tumours polyp polyps carcinoma benign', .8], ['destroy destroys destroyed', 'broken breakdown breaks destroyed kills', .8], ['alcohol alcoholic booze', 'alcohol'], ['low few little', 'low deficiency less few', .6], ['blocked blockage obstructed obstruction obstructive', 'obstructive obstruction blocked'], ['drain drains drainage', 'drain drains vein veins'], ['precancerous', 'precancerous malignant'], ['burn burns burning', 'burns heartburn', .8], ['bleed bleeds bleeding', 'bleeding haemorrhage hematemesis melena', .8], ['swallow', 'swallow dysphagia'], ['contraindicated', 'contraindicated never']
  ];
  var ALT = {};
  SAY.forEach(function (r) {
    var to = {}; r[1].split(' ').forEach(function (w) { to[fam(brit(w))] = 1; });
    r[0].split(' ').forEach(function (w) { var f = fam(brit(w)), o = ALT[f] = ALT[f] || {}; Object.keys(to).forEach(function (x) { if (x && x !== f) o[x] = Math.max(o[x] || 0, r[2] || .9); }); });
  });
  function brit(w) { return JX.nrm ? JX.nrm(w) : w; }
  if (JX.protect) { var PW = 'catch catches catching caught camping piles haemorrhoids hemorrhoids migraine migraines'.split(' '); SAY.forEach(function (r) { PW = PW.concat(r[0].split(' ')); }); JX.protect(PW.filter(function (w) { return w.length > 3; })); }   // words students use: never "corrected" into a lecture word ("enter" is not "enteric")
  // phrases first: they mean one thing
  var PHR = [[/\bfirst\b/g, '1st'], [/\bsecond\b(?= (?:part|stage|step|portion|phase))/g, '2nd'], [/\bthird\b(?= (?:part|stage|step|portion|phase))/g, '3rd'], [/\bfourth\b/g, '4th'], [/\bnon (?=(?:invasive|typhoidal|motile|keratini[sz]ed|lactose|steroidal|tender)\b)/g, 'non'],
    [/\b(?:leaves?|leaving|out of|rid of|removed? from|goes? out of) (?:the )?body\b/g, 'excreted'], [/\bgets? rid of\b/g, 'excreted'], [/\b(?:turn|turns|switch|switches|shut|shuts)(?: it)? off\b/g, 'inhibits'], [/\b(?:turn|turns|switch|switches)(?: it)? on\b/g, 'activates'], [/\b(?:gastric|stomach) ulcers?\b/g, 'gastric peptic ulcer'], [/\bduodenal ulcers?\b/g, 'duodenal peptic ulcer'],
    [/\bside effects?\b/g, 'adverse'], [/\bblood supply\b/g, 'artery'], [/\b(?:venous|vein) drainage\b/g, 'vein'], [/\bnerve supply\b/g, 'nerve'], [/\blymph(?:atic)? drainage\b/g, 'lymph'], [/\b(?:stomach|gastric) (?:cancer|carcinoma)\b/g, 'gastric carcinoma'], [/\brate limiting\b/g, 'controlled ratelimiting'],
    [/\b(?:keeps?|kept) coming back\b/g, 'reinfection'], [/\bhow (?:do|does|can|could) (?:you|people|someone|we|i|a person|it) (?:get|catch|contract)\b/g, 'caught'], [/\bfood poisoning\b/g, 'outbreak food'], [/\bthrow(?:ing)? up\b/g, 'vomit'], [/\brecycl(?:ed|es?|ing)\b/g, 'recycled enterohepatic'], [/\bbile salts?\b/g, 'bile acid'], [/\blarge (?:intestines?|bowels?)\b/g, 'largegut intestine'], [/\bsmall (?:intestines?|bowels?)\b/g, 'smallgut intestine'], [/\bsteps (?:of|in|for|to)\b/g, 'framework'], [/\bbehind the stomach\b/g, 'stomach bed'], [/\bstomach bed\b/g, 'stomachbed stomach bed'], [/\bblood sugar\b/g, 'glucose'],
    [/\b(?:how|where) (?:do|does|is|are) (.+?) different from\b/g, 'difference $1'], [/\bproton pump inhibitors?\b/g, 'ppi'], [/\bh ?2 (?:blockers?|antagonists?)\b/g, 'h2 blocker'], [/\bh([abcde])v\b/g, 'hepatitis hep$1'], [/\b(?:hepatitis|hep) ([abcdeg])\b/g, 'hepatitis hep$1'], [/\bentamoeba coli\b/g, 'entamoeba amoebacoli'], [/\be coli\b/g, 'ecoli'], [/\bh pylori\b|\bhelicobacter pylori\b|\bhelicobacter\b/g, 'hpylori'], [/\bv cholerae\b|\bvibrio cholerae\b/g, 'cholera vibrio'], [/\bc difficile\b|\bc diff\b|\bclostridium difficile\b/g, 'clostridium difficile']];
  PHR = [[/\bweight loss\b|\b(?:lose|loses|losing|lost) (?:some )?weight\b/g, 'weightloss'], [/\b(?:makes?|making|gives?|giving|leaves?|leaving) (?:you|people|someone|him|her|patients?|them)(?= (?!the |a |an |some |more |less )\w)/g, 'cause'], [/\b(?:eats?|eating|digests?|digesting) (?:itself|himself|its own \w+)\b/g, 'digest itself'], [/\brest(?:s|ing)? on\b/g, 'lie on'], [/\b(?:should(?:nt| not)?|must(?:nt| not)?|cant|cannot|can not|dont|do not|never) (?:you |i |we |someone |people |a |pregnant |women |not |never )*(?:give|use|take|make|have|get)\b/g, function (x) { return /not|nt\b|never/.test(x) ? 'contraindicated' : x; }], [/\blong ?term\b/g, 'chronic'], [/\bupper (?:middle )?(?:belly|abdomen|tummy)\b/g, 'epigastric'], [/\b(?:taken|goes|go|sent|brought) back\b/g, 'reabsorbed'], [/\bhow (?:big|long|large|tall) (?:is|are) (?:the|an?)\b/g, 'length'], [/\bbicarbs?\b/g, 'bicarbonate'], [/\blymph\w*\b(.*?)\b(?:drains?|go|goes)\b/g, 'lymph$1'], [/\bblood (?:that )?(?:leaves?|leaving|coming out|going out|goes out|away)\b(?: of| from)?/g, 'vein'], [/\b(?:goes?|gone|go) wrong\b/g, 'complication'], [/\b(?:check|checks|look|looking|test|search|screen)(?: \w+)? for\b(?! (?:the )?(?:exam|test))/g, 'diagnose'],
    [/\b(?:stops?|stopping|quit|less|not) (?:the )?(?:(?:stomach|pancreas|liver|cells?|it) )?(?:from )?(?:making|make|producing|secreting|releasing)\b/g, 'inhibit'], [/\b(?:make|makes|making|produce|secrete|release|releases) (?:more|extra|too much|a lot of)\b/g, 'increase'], [/\b(?:move|moves|moving|push|pushes|pushing)\b(?= (?:the )?(?:food|meal|contents?|stool|poop|things?)\b)/g, 'peristalsis'],
    [/\bthe runs\b/g, 'diarrhoea'], [/\bover ?night\b/g, 'night hours'], [/\b(?:moves?|moving) freely\b|\bfreely mov\w+/g, 'mobile'], [/\bhormones? (?:or|and|vs|versus) enzymes?\b|\benzymes? (?:or|and|vs|versus) hormones?\b/g, 'endocrine exocrine'], [/\b(?:look|looks|looking|turn|turns|go|goes|went|become|becomes) yellow\b/g, 'jaundice'], [/\bsliding\b/g, 'hiatus'], [/\bcamp(?:ers?|ing)\b|\bhik(?:ers?|ing)\b/g, 'stream water'],
    [/\b(?:bile|gall) ?(?:bladder )?stones?\b/g, 'gallstone'], [/\b(?:go|goes|going|come|comes|bring|brings|get|gets) down\b/g, 'decrease'], [/\b(?:go|goes|going|come|comes|bring|brings|get|gets) up\b/g, 'increase'],
    [/\bepi\b/g, 'epidemic'], [/\b([gdsim]) cells?\b/g, '$1cell cell'], [/\b5 ?ht ?(\d)\b/g, '5ht$1'], [/\b(?:is|its|are|was) over\b/g, 'is ended'], [/\b(?:turns?|switch|switches) ([a-z]+) on\b/g, 'activates $1'], [/\b(?:turns?|switch|switches) ([a-z]+) off\b/g, 'inhibits $1'],
    [/\bfood ?pipe\b|\bgullet\b/g, 'esophagus'], [/\bheart attacks?\b/g, 'heartattack'], [/\bcancer (?:treatment|drugs?|therapy|medicines?)\b/g, 'chemotherapy'], [/\b(?:car|sea|travel|bus|boat|plane) ?sick(?:ness)?\b/g, 'motion sickness'], [/\b(?:gets?|getting|goes?|go|move|moves|pass|passes) in(?:to|side)\b/g, 'enter'],
    [/\b(?:turns?|changes?|develops?|leads?|progress(?:es)?|goes|go) (?:in)?to (?:a |an )?cancer\b|\bbecomes? (?:a |an )?(?:cancer(?:ous)?|malignant)\b/g, 'precancerous cancer'], [/\bwithout (?:a |an |any |doing )*(?:scope|endoscopy|endoscope|biopsy)\b/g, 'noninvasive endoscopy'],
    [/\b((?:which|what)(?: [a-z]+)?) (?:gives?|brings?|leads? to)(?: (?:you|me|people|patients?|kids|a patient))?(?= [a-z])/g, '$1 cause']].concat(PHR);
  // everyday words the lectures never use: they say little about what is asked ("how can a doctor check ... "), unlike a medical word they don't know
  var DAY = {}, DAYW = ('doctor doctors nurse teacher professor friend mom dad mother father brother sister wife husband boy girl guy adult everyone everybody nobody milk water tea coffee juice bread car bus house home room bed door hand shop store money phone school college class homework wedding party trip holiday weekend morning evening night tonight today tomorrow yesterday everyday daily year month minute second moment ' +
    'take taking taken took bring bringing brought buy put putting hold holding pull pushed throw turn walk run running sit stand sleep sleeping wake talk talking speak hear feel feeling felt try trying tried start began finish finished happen notice worry worried care matter forget remember learn study read write written draw said saying told asked answer call named hate love wish hope plan ' +
    'forcefully suddenly badly slowly quietly loudly strongly usually always never often sometimes mostly nearly almost maybe probably possible impossible really honestly true wrong right correct sure certain different similar special normal weird strange crazy funny nice cool awesome pretty beautiful ugly huge tiny cheap expensive free busy ready alone together quickly early late soon later ' +
    'handle check checking straight human humans mankind visible invisible breasts probable suspected better best worse lot lots bunch couple few several number amount piece bit part whole rest side front back middle inside outside name word sentence example reason idea fact story problem trouble job boss thing lose stone stones').split(' '); DAYW.forEach(function (w) { DAY[fam(brit(w))] = 1; });
  if (JX.protect) JX.protect(DAYW.filter(function (w) { return w.length > 3; }));   // and the spelling fixer leaves them alone: "stone" is not "store"
  function squash(s) { s = ' ' + brit(s) + ' '; PHR.forEach(function (p) { s = s.replace(p[0], p[1]); }); return s.replace(/\s+/g, ' ').trim(); }
  function terms(s) { var out = []; squash(s).split(' ').forEach(function (w) { if (w.length < 2 && !/\d/.test(w)) return; if (STOP[w] || w.length > 4 && /[^su]s$/.test(w) && STOP[w.slice(0, -1)]) return; var f = fam(w); if (f) out.push(f); }); return out; }

  /* ---------- the index: every card, its title, words, lecture, and the Q bank questions that point to it ---------- */
  var KIND = { para: 'parasite', micro: 'bacteria', pharma: 'drug' };
  var I = null;
  function bump(o, w, n) { o[w] = (o[w] || 0) + (n || 1); }
  function build() {
    if (I && (I.bank || !window.EXAM)) return I;
    if (!JX.allLecs || !JX.allLecs().length) return null;
    var docs = [], by = {}, df = {};
    JX.allLecs().forEach(function (l) {
      var lt = {}; terms((KIND[l.s] || '') + ' ' + l.t + ' ' + l.id.replace(/^[a-z]+-\d+[a-z]?-/, '').replace(/-/g, ' ')).forEach(function (w) { bump(lt, w); });
      var two = null; if (/^[^:(]*\band\b/i.test(l.t)) { two = {}; terms(l.t).forEach(function (w) { if (!GEN[w]) two[w] = 1; }); if (Object.keys(two).length !== 2) two = null; }
      l.cards.forEach(function (c) {
        if (c.q) return;
        var tt = terms(c.t), d = { k: c.k, l: l, c: c, two: two, raw: JX.nrm(c.t).split(' '), t: {}, w: {}, x: {}, b: {}, a: {}, aq: [], lt: lt, tn: 0, len: 0, seq: ' ' + terms(c.x).join(' ') + ' ' };
        tt.forEach(function (w) { if (!d.t[w]) d.tn++; bump(d.t, w); });
        (c.kw || []).concat(c.sec ? [c.sec] : []).forEach(function (s) { terms(s).forEach(function (w) { bump(d.w, w); }); });
        terms(c.x.replace(/\b(?:Memory hook|Exam trap)s?\b:?/g, ' ')).forEach(function (w) { bump(d.x, w); d.len++; });   // the labels aren't words of the lecture ("how many hooks")
        (c.aq || []).forEach(function (s) { var o = {}, ws = terms(s).filter(function (w) { if (o[w]) return false; o[w] = 1; return true; }); if (ws.length) d.aq.push({ s: s, w: ws, o: o, i: kindOf(squash(s)), r: plainWords(s) }); ws.forEach(function (w) { bump(d.a, w); }); });   // the ways a student asks for this card (modules/<id>/ask)
        docs.push(d); by[c.k] = d;
      });
    });
    if (window.EXAM) window.EXAM.forEach(function (s) { (s.qs || []).forEach(function (q) { var d = q.lk && by[q.lk[1]]; if (!d) return; (d.bq = d.bq || []).push({ q: q, w: terms(q.q + ' ' + q.o[q.a] + ' ' + (q.w || '')) }); }); });
    docs.forEach(function (d) { (d.bq || []).forEach(function (b) { b.w.forEach(function (w) { bump(d.b, w); }); }); var all = {}; [d.t, d.w, d.x, d.a].forEach(function (o) { Object.keys(o).forEach(function (w) { all[w] = 1; }); }); Object.keys(all).forEach(function (w) { bump(df, w); }); });
    var tot = 0; docs.forEach(function (d) { tot += d.len; });
    I = { docs: docs, by: by, df: df, n: docs.length, avg: tot / docs.length, bank: !!window.EXAM };
    return I;
  }
  function idf(w) {
    var n = I.df[w] || 0, a = ALT[w];
    if (!n && a) Object.keys(a).forEach(function (x) { if (a[x] >= .6) n = Math.max(n, I.df[x] || 0); });   // "pee" is as common as "urine"
    return n ? Math.min(EVERY[w] || DAY[w] ? W.ev : 9, Math.log(1 + (I.n - n + .5) / (n + .5))) : DAY[w] || EVERY[w] || /est$|ly$/.test(w) ? 1 : 4;
  }

  /* ---------- the question ---------- */
  var UP = /\b(?:prokinetic|speed|stimulat|increas|rais|trigger|promot|enhanc|activat)/, DOWN = /\b(?:inhibit|stop|brak|decreas|reduc|lower|suppress|block|slow)/;
  function read(q) {
    var s = squash(q), ws = [], seen = {};
    terms(q).forEach(function (w) { if (!seen[w]) { seen[w] = 1; ws.push(w); } });
    var time = /\bhow long\b/.test(s) && /\b(?:stays?|takes?|lasts?|live|lives|remain|remains|until|incubat|for|treat|treatment|survive|survives)\b/.test(s) || /\bhow (?:many|much) (?:hours?|days?|weeks?|time)\b/.test(s);
    var es = JX.findEnts ? JX.findEnts(q).filter(function (e) { return [e.n, e.sh].concat(e.al || []).some(function (n) { return terms(n).every(function (w) { return seen[w]; }); }); }) : [], nm = {};   // spelled right only: "lactose" is not lactulose
    es.forEach(function (e) { [e.n, e.sh].concat(e.al || []).forEach(function (n) { var tw = terms(n); if (tw.every(function (w) { return seen[w]; })) tw.forEach(function (w) { nm[w] = 1; }); }); });
    var def = ws.length === 1 && !GEN[ws[0]] && /^(?:whats?|define|meaning|definition)\b/.test(s) ? ws[0] : '';
    return { s: s, kind: kindOf(s), pw: plainWords(q), set: seen, def: def, nm: nm, ents: es, raw: ' ' + JX.nrm(q) + ' ', ws: ws.filter(function (w) { return !(time && /^(?:long|stay|last|liv|remain)$/.test(w)); }), time: time, up: UP.test(s) && !DOWN.test(s), down: DOWN.test(s) && !UP.test(s), many: /\bhow many\b/.test(s), blk: /\b(?:blocks?|blockers?|antagonists?|drugs?|h2|m1|treat\w*|inhibit\w*|\w+(?:idine|azepine|glumide))\b/.test(s), me: /\b(?:do|can|should|am|will|could) i\b/.test(JX.nrm(q)), cmp: /\b(?:tell|know|distinguish|differentiate) .+ from\b|\bdifferen|\bversus\b|\bvs\b|\bcompar/.test(s), does: /\bwhat (?:do|does|did) .+ do\b|\b(?:role|functions?|jobs?|purpose)\b/.test(s), why: /^why\b|\bcauses?\b|\brisk factors?\b/.test(s),
      no: (s.match(/\b(?:no|without|lacks?) (\w+ \w+)$/) || [])[1] ? 'no ' + s.match(/\b(?:no|without|lacks?) (\w+ \w+)$/)[1] : '', asp: JX.aspectOf ? JX.aspectOf(s) : null };
  }
  function kindOf(s) {   // where, why, how long...: "where is the pancreas" and "what is the pancreas" have the same words
    var m = s.match(/\b(?:how (?:long|many|much|often|big|fast)|where|why|when|who|how|which|what)\b/), k = m ? m[0] : '';
    return k === 'which' ? 'what' : k;
  }
  function plainWords(s) {   // every word, small ones too, with "i", "someone", "u" as "you"
    var o = {}; brit(s).split(' ').forEach(function (w) { w = /^(?:i|we|u|someone|people|person|one|they|a|an|the|please|exactly|really)$/.test(w) ? '' : w === 'does' || w === 'did' ? 'do' : w === 'are' || w === 'was' ? 'is' : w === 'my' ? '' : STOP[w] ? w : fam(w); if (w && w !== 'you') o[w] = 1; }); return o;
  }
  function asked(d, Q, iq) {   // how close the question is to one of the ways a student asks for this card: 0 to 1, both ways round (nothing important left out on either side)
    var best = 0;
    d.aq.forEach(function (a) {
      var got = 0, all = 0, rev = 0;
      Q.ws.forEach(function (w) { got += Math.min(1, hit(a.o, w)) * (GEN[w] ? .7 : 1) * iq[w]; });
      if (!got) return;
      if (!a.g) { a.g = a.w.map(function (w) { return idf(w) * (GEN[w] ? .7 : 1); }); a.all = a.g.reduce(function (x, y) { return x + y; }, 0); }
      all = a.all; for (var z = 0; z < a.w.length; z++) { var h = hit(Q.set, a.w[z]); if (h) rev += Math.min(1, h) * a.g[z]; }
      var p = got / iq._, r = rev / all, f = 2 * p * r / (p + r || 1); if (Q.kind && a.i && Q.kind !== a.i) f *= W.akd;
      if (f > .5) { var n = 0, m = 0; for (var x in a.r) { m++; if (Q.pw[x]) n++; } for (x in Q.pw) if (!a.r[x]) m++; f = f * (1 - W.ar) + W.ar * n / (m || 1); }   // the small words decide between two that say the same: "how do you know the outbreak is over"
      if (f > best) best = f;
    });
    return best;
  }
  var ALTL = {};   // the same synonyms as lists: this runs thousands of times per question
  function hit(o, w) {   // how strongly a field has a word or what the lectures call it: [amount, closeness]
    var best = o[w] || 0, a = ALT[w], L, i, m;
    if (!a) return best;
    L = ALTL[w] || (ALTL[w] = Object.keys(a).map(function (x) { return [x, a[x]]; }));
    for (i = 0; i < L.length; i++) { m = o[L[i][0]]; if (m && m * L[i][1] > best) best = m * L[i][1]; }
    return best;
  }
  var TIME = /\b\d+(?:[–-]\d+)? ?(?:hours?|hrs?|days?|weeks?|months?|minutes?|mins?)\b|\b(?:hours|days|weeks|a day|a week)\b/i;
  var W = { t: 3, k: 1, x: 1, xm: 3, b: .7, bm: 4, l: 1.1, sat: 1.6, tp: .16, bi: .05, op: .25, as: .05, near: .15, ent: .15, subj: .25, len: .55, ask: .14, tw: .05, tf: .1, cv: .2, bl: .15, no: .35, a: 1.8, am: 2, aq: 1, akd: .9, ar: .15, ev: 1.3, key: .08 };
  // words that say what is asked, not about what
  var GEN = {}; ('treat cause diagnos symptom sign spread disease function normal type drug blood risk factor differenc prevent complication caught effect mechanism stimulat inhibit increas decreas reduc stop start number level part area role job work do organ cell form structur feature definition ' +
    'best good bad high low big small strong common commonest first last new old main clinical lab test infect patient adult child old age sex men women year day week hour time use safe avoid danger protect produc secret releas relat site size shape supply advers composition transmit condition syndrome problem missing lack deficiency absent enter calculate compute measure count choose pick decide avoid keep keeps leave push touch cross pass open close move add mix eat drink swallow survive grow long short time times normal quick slow better worse single whole full empty near inside outside acute chronic result system write draw rest formula equation help helps enzyme hormone').split(' ').forEach(function (w) { GEN[fam(brit(w))] = 1; });
  // plain English: when no lecture has such a word, leaving it out means nothing ("what covers the front of the stomach"); a word that isn't here and isn't in the lectures is likely what the question is about ("insulin")
  var EVERY = {}, EV = ('about above actually after again against allow allows alone along already among another answer anyone apart appear appears around ate avoid avoids away babies baby basically because become becomes before begin beginning begins belong belongs below between big bigger biggest bit both bottom boy bring brings bunch call called card carries carry case center centre certain change changed changes classic clean cold come comes coming common compare compared comparison completely consist consisting consists contain containing contains continue continues cover covering covers daily dangerous day days deal deals deep describe die dies different difficult directly dirty doctor drink drinking drinks dry during each early easily easy eat eating eats either elderly end ends entire especially ever every everybody exactly exam example explain fact famous fast faster fastest feel feeling feels few final find finds finish finishes first found front fully general get gets getting girl give given gives go goes going gone guy handle handles happen happening happens hard help helpful helping helps high higher highest home hospital hot hour house hurt hurts identify important include includes including involve involved keep keeps kept kid kids kind kinds know known large larger largest last late least leave leaves lecture less let lets life lifespan likely list lists live lives living long longer longest look looking looks low lower lowest made main mainly major make makes making man manage manages many maybe mean meaning means mention middle minor minute moment month more most mostly much name named names narrow need needed needs neither new next night notice number nurse occur occurs often old order original other over own owns particular particularly people percent percentage person piece pieces place places play plays point points possible possibly prevent previous probably put puts question quickly rare really reason recognise recognize require required requires rest resting rests rough run running same second see seen send sends serious several severe shallow short shorter shortest show shown shows side sides similar simply since sit sits sleep sleeping slow slower slowest slowly small smaller smallest smooth soft someone sometimes sort sorts span special spot stage stages stand stands start starting starts stay stays step steps still stop stopping stops strong stronger strongest student stuff summarise summarize swallow swallowed take taken takes tell thick thicker thin thing things thinner through today together tomorrow top toward towards tries try turn turns typical under understand until unusual use used useful using usual usually various versus walk walking want wants warm water way ways weak weaker weakest week weekly wet while whole wide within without woman word work working works year years yet young').split(' '); EV.forEach(function (w) { EVERY[fam(brit(w))] = 1; });
  if (JX.protect) JX.protect(EV.filter(function (w) { return w.length > 3; }));
  function hasAny(o, w) { return hit(o, w) > 0; }
  function nearest(d, Q, g) {   // the most of the question said close together (about one sentence)
    if (!d.arr) d.arr = d.seq.trim().split(' ');
    var best = 0, n = d.arr.length, win = 16, pos = [];
    Q.ws.forEach(function (w, i) { var a = ALT[w] || {}; d.arr.forEach(function (x, j) { if (x === w || a[x]) pos.push([j, i, x === w ? 1 : a[x]]); }); });
    pos.sort(function (a, b) { return a[0] - b[0]; });
    for (var i = 0; i < pos.length; i++) { var seen = {}, s = 0; for (var j = i; j < pos.length && pos[j][0] - pos[i][0] < win; j++) { var q = pos[j][1], v = g[q] * pos[j][2]; if (!(seen[q] >= v)) { s += v - (seen[q] || 0); seen[q] = v; } } if (s > best) best = s; }
    return best;
  }
  function timed(d, Q) {   // "how long does X take": a time in the same sentence as X (or on the card that is about X)
    var ws = Q.ws.filter(function (w) { return !GEN[w]; }), left = ws.filter(function (w) { return !hasAny(d.t, w) && !hasAny(d.lt, w); });
    return d.c.x.split(/\. /).some(function (p) { if (!TIME.test(p)) return false; var o = {}; terms(p).forEach(function (w) { bump(o, w); }); return left.every(function (w) { return hasAny(o, w); }) && (left.length || ws.some(function (w) { return hasAny(d.t, w); })); });
  }
  function defines(d, w) {   // "what is a trophozoite": the card that describes it ("the trophozoite looks like ..."), not one that only uses the word
    if (!d.x[w]) return false;
    var a = JX.nrm(d.c.x).split(' ');
    return a.some(function (x, i) { return /^(?:is|are|looks?|means?)$/.test(a[i + 1] || '') && fam(brit(x)) === w; });
  }
  function organ(e, d) {   // "the stomach" is a lecture in anatomy, but gastric secretion is about the stomach too: named, both are meant
    var o = e.og || (e.og = {}), id = d.l.id; if (o[id] === undefined) { var ws = terms(e.sh); o[id] = ws.length === 1 && hasAny(d.lt, ws[0]); }
    return o[id];
  }
  function score(d, Q, skip) {
    var sum = 0, got = 0, cov = 0, miss = [], tHit = {}, bf = d.b, subj = 0, subjMiss = 0, g = [];
    if (skip) { bf = {}; (d.bq || []).forEach(function (b) { if (b.q !== skip) b.w.forEach(function (w) { bump(bf, w); }); }); }
    var mine = Q.ents.length && Q.ents.some(function (e) { return (e.keys || []).indexOf(d.k) >= 0 || (e.lid || []).indexOf(d.l.id) >= 0 || e.kind === 'topic' && organ(e, d); }), nn = 0;
    Q.ws.forEach(function (w) {
      if (mine && Q.nm[w] && hasAny(d.lt, w)) { var g0 = idf(w); g.push(g0); sum += g0; got += .7 * g0; cov += g0; subj += g0; if (hit(d.t, w)) nn++; return; }   // the lecture's own name: every card in it is about that, so the other words choose
      var gi = idf(w), t = hit(d.t, w), k = hit(d.w, w), x = hit(d.x, w) / (1 - W.len + W.len * d.len / I.avg), b = hit(bf, w), l = hit(d.lt, w);
      if (GEN[w]) gi *= .7;
      g.push(gi);
      var own = W.t * Math.min(t, 1) + W.k * Math.min(k, 2) + W.x * Math.min(x, W.xm) + W.a * Math.min(hit(d.a, w), W.am), tf = own + W.b * Math.min(b, W.bm) + W.l * Math.min(l, 1);
      sum += gi; got += gi * tf / (tf + W.sat);
      if (own > 0 || l > 0 || b > 0) cov += gi; else miss.push(w);
      if (!GEN[w]) { subj += gi; if (!(own > 0 || l > 0)) subjMiss += gi; }
      if (t) tHit[w] = 1;
    });
    if (!sum) return null;
    var s = got / sum, nt = Object.keys(tHit).length;
    var c0 = cov / sum; s += W.cv * c0;
    var tn = d.tn - nn; if (tn > 0 && nt) s += (W.tp * Math.min(1, nt / tn) + (nt >= tn ? W.tf : 0)) * c0 * c0;   // a title is only as good as the part of the question it leaves out
    if (d.raw.length > 3) { var rw = 0; d.raw.forEach(function (w) { if (Q.raw.indexOf(' ' + w + ' ') >= 0) rw++; }); s += W.tw * rw / d.raw.length; }   // "why doesn't the pancreas digest itself"
    for (var i = 0; i + 1 < Q.ws.length; i++) if (d.seq.indexOf(' ' + Q.ws[i] + ' ' + Q.ws[i + 1] + ' ') >= 0) s += W.bi;
    s += W.near * nearest(d, Q, g) / sum;
    var iq = { _: 0 }; Q.ws.forEach(function (w) { iq[w] = idf(w); iq._ += iq[w] * (GEN[w] ? .7 : 1); });
    var aq = d.aq.length && !(Q.time && !timed(d, Q)) ? asked(d, Q, iq) : 0; s += W.aq * aq * aq;
    if (Q.ents.length && !mine) s -= W.ent * (1 - aq);
    if (Q.ents.some(function (e) { return e.kind !== 'topic' && (e.keys || []).indexOf(d.k) >= 0; })) s += W.key;   // the named thing's own card, before another card of the same lecture that has more of the words
    if (miss.some(function (w) { return !GEN[w] && !DAY[w] && inTitle(w); })) s -= .2 * (1 - aq);   // "which ulcer hurts at night": not a card without a word on ulcers
    if (subj) s -= W.subj * subjMiss / subj;
    if (miss.indexOf('caught') >= 0 || miss.some(function (w) { return ASKS.test(w); })) s -= .1;   // it leaves out the very thing asked for (how you catch it, the treatment)
    var tt = d.c.t.toLowerCase();
    if (Q.up && DOWN.test(tt) || Q.down && UP.test(tt)) s -= W.op;
    if (Q.up && UP.test(tt) || Q.down && DOWN.test(tt)) s += W.ask;
    var on = Object.keys(tHit).some(function (w) { return !GEN[w]; });   // the title is about what was asked
    if (on && Q.does && /\bfunctions?\b|\bwhat .*\bdo(?:es)?\b|\bjobs?\b/.test(tt)) s += /\bfunctions?\b/.test(tt) ? W.ask + .16 : W.ask;
    if (/\bframework\b/.test(tt) && /\bframework\b/.test(Q.s)) s += .25;   // "the steps of …": the card with all of them, not step 3
    if (d.tn && Object.keys(d.t).every(function (w) { return Q.nm[w]; })) s += .15;   // the topic's own card ("Metoclopramide")
    if (Q.cmp && /\bversus\b|\bvs\b/.test(tt)) s += W.ask;
    if (Q.def && defines(d, Q.def)) s += .1;
    if (d.two && Q.ws.some(function (w) { return d.two[w]; })) {   // a lecture on two things ("constipation and diarrhoea"): asked about one, not a card of the other
      var oth = Object.keys(d.two).filter(function (w) { return !hasAny(Q.set, w); });
      if (oth.length && oth.some(function (w) { return d.t[w]; }) && !Q.ws.some(function (w) { return d.two[w] && d.t[w]; })) s -= .2;
    }
    if ((on || mine) && Q.why && /\bcauses?\b|\bwhy\b|\brisk\b|pathogenesis/.test(tt)) s += W.ask;
    if (Q.no && (' ' + JX.nrm(d.c.x) + ' ').indexOf(' ' + Q.no + ' ') >= 0) s += W.no;
    if (!Q.blk && /\b(?:blockers?|antagonists?)\b/.test(tt)) s -= W.bl;   // what gastrin does is not the card of the drugs against it
    if (Q.time) { if (timed(d, Q)) s += .06; else { s -= .3; miss.push('#time'); } }
    if (/-prelab-/.test(d.l.id) && !/\b(?:prelabs?|pre lab|labs?|slides?|specimens?|jars?|practical|ospe|microscope)\b/.test(Q.raw)) s -= .08;   // the full lecture before its prelab, when both have it
    if (Q.asp && Q.asp !== 'definition' && (d.c.cat || []).indexOf(Q.asp) >= 0) s += W.as;
    return { k: d.k, d: d, s: s, aq: aq, mine: !!mine, full: (on || nn) && nt + nn >= d.tn, on: on || Q.ws.some(function (w) { return !GEN[w] && hasAny(d.lt, w); }), cov: cov / sum, subj: subj ? 1 - subjMiss / subj : 0, miss: miss };
  }
  function inTitle(w) { if (!I.names) { I.names = {}; I.docs.forEach(function (d) { Object.keys(d.t).forEach(function (x) { I.names[x] = 1; }); }); } return !!I.names[w]; }
  function here() {   // the lecture you're in: the lesson, the page on screen, or the topic of the last few minutes
    try {
      var c = JX.ctx, m = JX.mode && JX.mode(), g = m && m.on, on = C.lectureHere && C.lectureHere();
      if (g && (g.ent || g.lid)) return { l: g.ent ? g.ent.lid : [g.lid], by: .35 }; if (on) return { l: [on], by: .35 };
      return c && c.ents && c.ents.length === 1 && Date.now() - c.t < 15 * 60e3 ? { l: c.ents[0].lid, by: .2 } : null;
    } catch (x) { return null; }
  }
  function find(q, o) {   // → the best cards first: [{k, s, cov, miss}]
    if (!build()) return [];
    o = o || {};
    var Q = read(q); if (!Q.ws.length) return [];
    var r = [];
    I.docs.forEach(function (d) { if (o.keys && o.keys.indexOf(d.k) < 0) return; if (o.lid && d.l.id !== o.lid) return; var x = score(d, Q, o.skip); if (x && x.s > .1) r.push(x); });
    r.sort(function (a, b) { return b.s - a.s; });
    if (r[0] && !Q.ents.length && !o.lid && !o.keys) { var at = here(), top = r[0].s; if (at) { r.forEach(function (x) { if (at.l.indexOf(x.d.l.id) >= 0 && x.cov >= .99 && top - x.s < at.by) x.s += at.by; }); r.sort(function (a, b) { return b.s - a.s; }); } }   // "what is a trophozoite" in the middle of Giardia: Giardia's, not the amoeba's
    var one = Q.ws.filter(function (w) { return !minor(w) && !(Q.asp && ASKS.test(w)); });
    if (r[0] && one.length === 1 && r[0].aq < .6) { var d0 = r[0].d; r[0].weak = !r[0].mine && ![d0.t, d0.lt].concat(Q.does || Q.asp || r[0].miss.length && !Q.def ? [] : [d0.w, d0.b], Q.does || Q.def || r[0].aq < .55 && Q.ws.length > 1 ? [] : [d0.a]).some(function (o) { return hasAny(o, one[0]); }) && !defines(d0, one[0]); }
    if (r[0] && Q.many && one.length === 1 && !r[0].mine && !hasAny(r[0].d.t, one[0]) && !hasAny(r[0].d.lt, one[0])) r[0].weak = true;   // "how many bones are in the hand"   // "what does the spleen do": a card that only passes by the word isn't about it
    return withQ(r, Q, o.n || 5);
  }
  function withQ(r, Q, n) { var x = r.slice(0, n); x.Q = Q; return x; }
  JX.find = find;
  JX.titleWord = function (w) {   // is it in the name of a card? (jx-chat.js: then it isn't small talk)
    if (w.length < 5 || STOP[w] || GEN[fam(brit(w))] || !build()) return false;
    return inTitle(fam(brit(w)));
  };

  /* ---------- saying it ---------- */
  function esc(x) { return C.esc(x); }
  function clean(t) { return t.replace(/[:?\s]+$/, ''); }
  function minor(w) { return !!(GEN[w] || DAY[w] || EVERY[w]); }   // a word that says nothing about the subject
  function real(Q) { return Q.ws.some(function (w) { return !minor(w); }); }   // a word that is about something, not only "how much should I study"
  function sure(r) { var b = r[0]; return !!b && !b.weak && !(r.Q.me && !r.Q.ents.length && b.aq < .75 && !r.Q.ws.some(inTitle)) && !(r.Q.ents.length && b.aq < .6 && (!b.mine && !b.on || b.miss.some(function (w) { return r.Q.nm[w] && !GEN[w]; }))) && b.miss.indexOf('#time') < 0 && (real(r.Q) ? b.subj >= .5 || b.aq >= .62 : b.full && !r.Q.me || b.aq >= .75 || b.aq >= .65 && b.cov >= .99 && !r.Q.me) && !(b.aq < .6 && b.miss.some(function (w) { return !GEN[w] && !DAY[w] && inTitle(w); })) && (b.cov >= .5 || b.full || b.aq >= .62) && b.s >= .5 && !(b.miss.some(function (w) { return ASKS.test(w); }) && !b.on); }   // full: the card's whole title was in the question; on: its title or lecture is about what was asked
  function said(q, w) {   // a word family back to the word you typed ("advers" → "side effects")
    if (w === 'advers') return 'side effects';
    if (w === 'reinfect') return 'coming back';
    var f = ''; JX.nrm(q).split(' ').forEach(function (x) { if (!f && !STOP[x] && fam(x) === w) f = x; });
    return f;
  }
  var ASKS = /^(?:treat|advers|pregnan|prevent|complication|symptom|diagnos|transmit|spread|dose|dosage)/;   // asked for by name: say so when the card doesn't have it
  function named(w) {   // a name the lectures use: in a card's title or among its bold words
    if (!I.nm) { I.nm = {}; I.docs.forEach(function (d) { [d.t, d.w].forEach(function (o) { Object.keys(o).forEach(function (x) { I.nm[x] = 1; }); }); }); }
    return !!I.nm[w];
  }
  function gaps(q, b) { return b.miss.filter(function (w) { return w.charAt(0) !== '#' && (b.aq < .7 && !minor(w) && w.length > 4 && named(w) || !I.df[w] && !minor(w) || ASKS.test(w)); }).map(function (w) { return said(q, w); }).filter(function (w, i, a) { return w && !/ly$|est$/.test(w) && a.indexOf(w) === i; }).slice(0, 3); }
  function orList(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' or ' + a[a.length - 1]; }
  function toAnswer() {   // a long answer: stop at its top, or at the line that answers when that is further down, not at its end
    var a = C.log.querySelectorAll('.jx-ans'), p = a[a.length - 1], h = C.log.clientHeight; if (!p || !h || p.offsetHeight <= h) return;
    var top = C.log.getBoundingClientRect().top, y = p.getBoundingClientRect().top - top, m = p.querySelector('.jx-asked'), my = m ? m.getBoundingClientRect().top - top : y;
    C.log.scrollTop += my - y + m_h(m) > h ? my - 34 : y - 8;
  }
  function m_h(m) { return m ? m.offsetHeight : 0; }
  var TB = null;
  JX.tablePts = function (text) {   // a card with a table (know.js tb): one point per row, "Urine · Obstructive: dark", not all the cells run together
    if (!TB) { if (!JX.allLecs || !JX.allLecs().length) return null; TB = {}; JX.allLecs().forEach(function (l) { l.cards.forEach(function (c) { if (c.tb) TB[c.x] = c; }); }); }
    var c = TB[text], out = [], at = 0; if (!c || !Object.prototype.hasOwnProperty.call(TB, text)) return null;
    function plain(s) { s = s.trim(); if (s) out = out.concat(C.points(s)); }
    c.tb.forEach(function (t, n) { plain(text.slice(at, t[0])); t[3].forEach(function (r) { var p = rowPt(t[2], r); if (p) out.push(p.concat(n + 1)); }); at = t[1]; });
    plain(text.slice(at));
    return out;
  };
  function rowPt(h, r) {
    if (/^\d{1,2}$/.test(r[0]) && r.length > 2) return [r[0], r.length === 3 ? r[1] + ': ' + r[2] : r[1] + ' · ' + r.slice(2).map(function (x, i) { return !x || /^[—–-]+$/.test(x) ? '' : (h[i + 2] ? h[i + 2] + ': ' : '') + x; }).filter(Boolean).join(' · ')];   // a numbered step
    var cells = r.slice(1).map(function (x, i) { return !x || /^[—–-]+$/.test(x) ? '' : (r.length > 2 && h[i + 1] ? h[i + 1] + ': ' : '') + x; }).filter(Boolean).join(' · ');
    if (!cells) return r[0] ? ['', r[0]] : null;
    return r[0].length > 44 ? ['', r[0] + ': ' + cells] : [r[0], cells];
  }
  function others(r) {   // the cards that were nearly chosen, at most two; none when the first one is clearly it
    var b = r[0], n = r[1]; if (!n || b.aq >= .93 && n.s < b.s * .85) return [];
    return r.slice(1).filter(function (x) { return x.s >= b.s * .6 && x.s >= .5 && clean(x.d.c.t) !== clean(b.d.c.t); }).slice(0, 2);
  }
  C.log.addEventListener('click', function (e) {   // "Not it?": that card as the answer to the same question
    var a = e.target.closest && e.target.closest('[data-jxalt]'); if (!a) return;
    e.preventDefault(); JX.know(function () { var q = a.getAttribute('data-jxq'), r = find(q, { keys: [a.getAttribute('data-jxalt')], n: 1 }); if (r[0]) show(q, r, 0); });
  });
  function show(q, r, i) {   // one card as the answer: the line that has your words is marked, and never hidden under "+2 more"
    var b = r[i], cd = JX.card(b.k), Q = r.Q; if (!cd) return false;
    var pts = C.points(cd.c.x), low = cd.c.x.toLowerCase(), max = C.ptsCut(pts), add = null;
    [['trap', 'Exam trap'], ['hook', 'Memory hook']].forEach(function (k) { var v = cd.c[k[0]] && cd.c[k[0]][0]; if (v && !add && low.indexOf(v.toLowerCase().slice(0, 30)) < 0) add = [k[1], v]; });
    var ask = Q.ws.filter(function (w) { return !hasAny(b.d.t, w) && !hasAny(b.d.lt, w); }), best = -1, bs = 0;
    if (!ask.length) ask = Q.ws.filter(function (w) { return !hasAny(b.d.t, w); });
    if (/\b(?:mnemonic|memory hook|remember)\b/.test(Q.s)) pts.forEach(function (p, j) { if (p[0] === 'Memory hook') { best = j; bs = 99; } });
    else pts.forEach(function (p, j) { var o = {}, v = 0; terms(p[0] + ' ' + p[1]).forEach(function (w) { bump(o, w); }); ask.forEach(function (w) { v += Math.min(1, hit(o, w)) * idf(w) * (GEN[w] ? .5 : 1); }); if (Q.time && TIME.test(p[1])) v += 3; if (v > bs + .01) { bs = v; best = j; } });
    var whole = 0; ask.forEach(function (w) { whole += idf(w) * (GEN[w] ? .5 : 1); });
    var mark = best >= 0 && (bs === 99 || bs > 1 && bs >= whole * .5 && !/\bframework\b/.test(Q.s)) ? pts[best] : null;   // a line with less than half of what was asked isn't the answer ("dark stool" for dark urine); a list of steps is the answer as a whole
    if (mark && best >= max - (add && pts.length >= max ? 1 : 0) || mark && bs === 99) { pts.splice(best, 1); pts.unshift(mark); }
    if (add) { var at = pts.length > max || max >= (C.ptsMax ? C.ptsMax() : 5) ? max - 1 : pts.length; while (at > 0 && pts[at] && pts[at][2] && pts[at - 1][2] === pts[at][2]) at--; pts.splice(Math.max(0, at), 0, add); }   // never in the middle of a table
    var miss = gaps(q, b), note = miss.length ? 'This card doesn\'t mention ' + orList(miss) + ', so I won\'t guess that part.' : '';
    var box = document.createElement('div'), ttl = clean(cd.c.t);
    box.innerHTML = C.ansCard(ttl, cd.l.t, pts, JX.link(cd.l.id, b.k, 'Open the card'));
    if (mark && pts.length > 2) { var ln = box.querySelectorAll('.jx-facts > span')[pts.indexOf(mark)]; if (ln) ln.className = 'jx-asked'; }
    if (note) { var nt = document.createElement('small'); nt.className = 'jx-note'; nt.textContent = note; var fa = box.querySelector('.jx-facts'); fa.parentNode.insertBefore(nt, fa.nextSibling); }
    var alt = i ? [] : others(r);   // it was close: the next best cards, one tap away
    if (alt.length) { var al = document.createElement('div'); al.className = 'jx-alt'; al.innerHTML = '<small>Not it?</small>' + alt.map(function (x) { return '<button type="button" data-jxalt="' + esc(x.k) + '" data-jxq="' + esc(q) + '">' + esc(clean(x.d.c.t)) + '</button>'; }).join(''); box.querySelector('.jx-ans').appendChild(al); }
    C.setLastHit({ lid: cd.l.id, key: b.k });
    C.replyHtml(box.innerHTML, C.ansSay(ttl, pts) + (note ? ' ' + note : ''));
    toAnswer();
    return true;
  }
  function study(q, o) {   // answer a study question with the card that fits it best; false: not sure (the caller goes on)
    o = o || {};
    var r = find(q, { n: 6 }); if (!sure(r)) return o.last ? none(q, r) : false;
    var b = r[0], es = (r.Q.ents || []).slice(0, 2), next = r.slice(1).filter(function (x) { return x.s >= b.s * .62 && x.subj >= .5; }), i = 0;
    if (!show(q, r, 0)) return false;
    if (!es.length) es = JX.allEnts().filter(function (e) { return e.kind === 'topic' && e.lid.indexOf(b.d.l.id) >= 0; }).slice(0, 1);
    var more = next.length ? function () { var x = next[i++]; if (!x) return false; show(q, r, r.indexOf(x)); return true; } : null;
    JX.remember({ ents: es.length ? es : JX.ctx.ents, intent: 'aspect', cat: null, list: null, more: more });
    C.setChips((next.length ? ['Tell me more'] : []).concat(next.slice(0, 1).map(function (x) { return clean(x.d.c.t); }), es[0] ? ['Quiz me on ' + es[0].sh] : []).slice(0, 4));
    return true;
  }
  JX.nothingToFind = function (q) { try { var r = find(q, { n: 1 }); return !!build() && !JX.findEnts(q).length && !(r.Q && real(r.Q)) && !sure(r) && !C.findLecture(q); } catch (e) { return false; } };   // no word in it that a card could be about
  function none(q, r) {   // (nothing it could be about: false, and jarvis.js says so)
    if (!r.Q || !real(r.Q) && !(r[0] && r[0].full)) return false;   // the lectures don't have it: say that, and what is close, never a card that only looks near
    var b = r[0], sub = r.Q ? r.Q.ws.filter(function (w) { return !GEN[w] && !DAY[w] && !I.df[w] && !ALT[w]; }).map(function (w) { return said(q, w); }).filter(Boolean) : [], near = [];
    if (b && b.subj > .3) near = r.filter(function (x) { return x.s >= .4 && x.subj > .3; }).slice(0, 3).map(function (x) { return clean(x.d.c.t); }).filter(function (x, i, a) { return a.indexOf(x) === i; });
    if (b && b.miss.indexOf('#time') >= 0 && b.subj >= .5) C.reply('Your lectures don\'t say how long, so I won\'t guess.' + (near.length ? ' The closest cards are ' + near.join(', ') + '.' : ''));
    else if (sub.length) C.reply('Your lectures don\'t have anything on ' + orList(sub.slice(0, 2)) + ', so I won\'t guess.' + (near.length ? ' The closest cards are ' + near.join(', ') + '.' : ''));
    else if (near.length) C.reply('I\'m not sure your lectures answer that. The closest cards are ' + near.join(', ') + '. Tap one, or ask in other words.');
    else return false;
    C.setChips(near.concat(['Help']).slice(0, 4));
    return true;
  }
  /* "the most important things in the stomach lecture", "key points of giardia", "exam traps in pharma 1": the lecture's own traps and hooks */
  var KEYS = /\b(?:most important|key|main|high ?yield|important|must know|exam) (?:things?|points?|facts?|parts?|stuff|topics?|traps?)\b|\bwhat (?:is|are) (?:the )?(?:most )?important\b|\bwhat (?:should|do) i (?:need to )?(?:focus on|memori[sz]e|know)\b.*\b(?:in|from|for|about)\b|\bwhat comes in the exam\b|\bexam traps?\b/;
  function keyPoints(t) {
    if (!KEYS.test(t)) return false;
    var rest = t.replace(KEYS, ' ').replace(/\b(?:what|whats|are|is|the|in|of|from|for|about|on|tell|me|give|show|list|lecture|lec|topic|to|know|exam|i|should|a|an|some|this|please)\b/g, ' ').replace(/\s+/g, ' ').trim(), l = null, es = rest && JX.findEnts ? JX.findEnts(rest) : [];
    if (rest) { var f = C.findLecture(rest); l = f ? JX.lec(f.id) : es[0] ? JX.lec(es[0].lid[0]) : null; }
    else { var h = C.lectureHere && C.lectureHere(); l = h ? JX.lec(h) : JX.ctx.ents[0] && Date.now() - JX.ctx.t < 15 * 60e3 ? JX.lec(JX.ctx.ents[0].lid[0]) : null; }
    if (!l) return false;
    var tr = [], hk = [];
    l.cards.forEach(function (c) { if (c.q) return; (c.trap || []).forEach(function (x) { tr.push([clean(c.t), x, c.k]); }); (c.hook || []).forEach(function (x) { hk.push([clean(c.t), x, c.k]); }); });
    var all = (/\btraps?\b/.test(t) && tr.length ? tr : tr.concat(hk)).slice(0, 8); if (!all.length) return false;
    var html = '<span class="jx-ans"><span class="jx-ans-h"><b>' + esc(l.t) + ': what to remember</b><small>The exam traps and memory hooks on its cards</small></span><span class="jx-facts">' +
      all.map(function (x) { return '<span><i>' + esc(x[0]) + '</i>' + esc(C.firstWords(C.cleanCard(x[1]), 34)) + '</span>'; }).join('') + '</span><span class="jx-ans-act">' + JX.link(l.id, '', 'Open the lecture') + '</span></span>';
    var e = JX.allEnts().filter(function (x) { return x.kind === 'topic' && x.lid.indexOf(l.id) >= 0; })[0];
    C.setLastHit({ lid: l.id, key: '' }); if (e) JX.remember({ ents: [e], intent: 'define', cat: null, list: null, more: null });
    C.replyHtml(html, l.t + ', what to remember. ' + all.slice(0, 4).map(function (x) { return x[0] + ': ' + C.firstWords(C.cleanCard(x[1]), 24); }).join('. ') + '.');
    C.setChips(['Quiz me on ' + l.t.toLowerCase(), 'Teach me ' + l.t.toLowerCase()]);
    return true;
  }
  JX.keyPoints = keyPoints;
  JX.study = function (q, o) { try { return study(q, o); } catch (e) { if (window.console) console.error(e); return false; } };
  /* when a topic is named: is the question about more than the topic and one part of it ("treatment of giardia")? then the best card, not the topic's first one */
  var ASPW = /^(?:treatment|treated|treat|therapy|cure|drugs?|manage\w*|diagnos\w*|tests?|lab|investigat\w*|symptoms?|signs?|clinical|picture|complications?|spread|transmi\w*|prevent\w*|control|pathogenesis|morphology|cycle|life|stages?|definition|cause|causes|caused|summary|overview|types?|kinds?|classification)$/;
  function half(t, ents) {   // "treatment of constipation", when the lecture is on constipation and diarrhoea: its own cards, not the whole lecture's treatment
    if (!build() || ents.length !== 1 || !(ents[0].lid || []).length) return false;
    var d = I.docs.filter(function (x) { return x.l.id === ents[0].lid[0]; })[0]; if (!d || !d.two) return false;
    var q = {}; terms(t).forEach(function (w) { q[w] = 1; });
    return Object.keys(d.two).filter(function (w) { return q[w]; }).length === 1;
  }
  function more(t, ents) {   // words in the question besides the topic's names and one part of it
    var names = {}; ents.forEach(function (e) { [e.n, e.sh].concat(e.al || []).forEach(function (n) { terms(n).forEach(function (w) { names[w] = 1; }); }); });
    return squash(t).split(' ').some(function (w) { return w.length > 1 && !STOP[w] && !names[fam(w)] && !ASPW.test(w); });
  }
  JX.studyKnown = function (t) {   // is it, nearly word for word, one of the ways students ask for a card? then that card, before anything guesses from single words
    try { var r = find(t, { n: 2 }), b = r[0]; return !!b && (b.aq >= .7 || r.Q.ws.length === 1 && b.s >= .9 && real(r.Q)) && sure(r) && JX.study(t); } catch (e) { return false; }
  };
  JX.studyish = function (t) {   // a study question in everyday words ("what makes pee yellow"), for jx-chat.js: not small talk
    try { var r = find(t, { n: 2 }), b = r[0]; return !!b && sure(r) && (b.aq >= .75 || real(r.Q) && (b.aq >= .55 || b.subj >= .8 && r.Q.ws.length > 1)); } catch (e) { return false; }
  };
  JX.studyTopic = function (t, ents) {   // only the topic, or the topic and one part: the brain has made answers for that
    if (C.aiOn && C.aiOn() || !more(t, ents) && !half(t, ents)) return false;
    if (JX.study(t)) return true;
    var r = find(t, { n: 40 }), m = r.filter(function (x) { return x.mine; }), n = JX.saidNow, typed = n && n.t === t && !/[\u0600-\u06FF]/.test(n.said) ? n.said : '', lost;   // "constipation in pregnancy": the lecture never mentions pregnancy, so its treatment card alone would be a wrong answer
    if (!m.length || !r.Q) return false;
    lost = r.Q.ws.filter(function (w) { return !GEN[w] && !r.Q.nm[w] && I.df[w] && !I.docs.some(function (d) { return d.l.id === m[0].d.l.id && (hasAny(d.x, w) || hasAny(d.t, w) || hasAny(d.w, w) || hasAny(d.b, w)); }); }).map(function (w) { return said(t, w); }).filter(function (w) { return w && JX.wordKind(w) === 1 && (!typed || JX.nrm(typed).split(' ').indexOf(w) >= 0); });   // a real lecture word ("camping" isn't cAMP), and one you typed
    if (!lost.length) return false;
    var near = m.slice(0, 3).map(function (x) { return clean(x.d.c.t); });
    C.reply('Your lecture "' + clean(m[0].d.l.t) + '" doesn\'t mention ' + orList(lost.slice(0, 2)) + ', so I won\'t guess. The closest cards are ' + near.join(', ') + '.');
    C.setChips(near.slice(0, 4));
    return true;
  };
  JX.studyBoth = function (t) {   // "how is jaundice related to gastritis": is there a card with both names on it?
    var b = find(t, { n: 1 })[0]; return !!b && !b.miss.some(function (w) { return !/^(?:caus|lead|result|give|produc|bring|trigger|relat|link|connect|relationship|connection)$/.test(w); });
  };
  JX.studyKey = function (q) {   // the same choice, for the Arabic answers (jx-arabic.js)
    try { var es = JX.findEnts ? JX.findEnts(q) : [], r; if (es.length && !more(q, es) && !half(q, es)) return ''; r = find(q, { n: 3 }); return sure(r) ? r[0].k : ''; } catch (e) { return ''; }
  };
  JX.studyHits = function (q) {   // the cards sent with a question to the AI: the best ones, in the shape jarvis.js uses
    try { var r = find(q, { n: 4 }), ok = sure(r); return r.filter(function (x) { return x.s > .3; }).map(function (x) { var c = (window.SEARCH || []).filter(function (y) { return y[1] === x.k; })[0]; return c ? { c: c, s: ok ? Math.max(.8, x.s) : .6 } : null; }).filter(Boolean); } catch (e) { return []; }
  };
  /* ---------- "explain the stomach in a simpler way": how it should be said, not what it is about ---------- */
  var HOWWORD = '(?:simpler|simplest|simple|simplified|easier|easiest|easy|basic|plain|clearer|understandable|laymans?)',
    HOWSAY = [new RegExp(' (?:(?:in|with|using|into|by|to|as) )?(?:(?:a|an|the|some|more|much|very|really|even|super|most|any|your|other) )*' + HOWWORD + '(?: (?:and|or|n) [a-z]+)?(?: (?:ways?|words?|terms?|language|english|manner|version|explanation|method|style)(?! to ))+(?= )', 'g'),
      / like (?:im|i am|i was|to|for|ur talking to|youre talking to|you would to)? ?(?:a |an )?(?:5|five|6|10|ten|kid|child|baby|dummy|beginner|dumb|stupid|idiot)(?: years? olds?| year old)?(?= )/g, / for (?:dummies|beginners|a (?:beginner|dummy|5 year old|five year old)|idiots)(?= )/g, new RegExp(' (?:(?:more|much|a bit|a little|very|really|so its|and) )*(?:simply|simple|simpler|easier|easy|basically)(?: (?:please|pls|plz|bro|for me|to (?:understand|get)))* $')];
  JX.plainAsk = function (t) {   // → { q: the question without that, easy: true }, or null when it isn't in there
    var s = ' ' + String(t || '').replace(/\s+/g, ' ').trim() + ' ', s0 = s, m;
    s = s.replace(/^ (?:please )?(?:(?:can|could|would|will) (?:you|u) )?(?:please )?(?:simplify|dumb down|eli5|break down) /, ' explain ');
    if ((m = s.match(/^ (?:please )?(?:(?:can|could|would|will) (?:you|u) )?(?:please )?make (.+?) (?:simple|simpler|easy|easier)(?: (?:for me|to (?:understand|get)|please))* $/))) s = ' explain ' + m[1] + ' ';
    HOWSAY.forEach(function (r) { s = s.replace(r, ' '); });
    if (s === s0) return null;
    return { q: s.replace(/\s+/g, ' ').trim().replace(/^(?:give|show|tell|get) me(?: (?:of|about|for))?$/, 'explain').replace(/^(?:give|show) me (?:of|about|for) /, 'explain '), easy: true };
  };
  function easyShow(e) {   // a topic in a few plain sentences (modules/<id>/easy.txt), all of them, one per line
    var l = JX.lec(e.lid[0]); if (!e.ez || !l) return false;
    var whole = e.keys.length >= l.cards.filter(function (c) { return !c.q; }).length * .8, key = whole || e.kind === 'topic' ? '' : e.keys[0], nm = e.n.charAt(0).toUpperCase() + e.n.slice(1);
    var pts = e.ez.replace(/([.!?]) (?=[A-Z0-9])/g, '$1\n').split('\n');
    C.setLastHit({ lid: l.id, key: key });
    JX.remember({ ents: [e], intent: 'easy', cat: null, list: null, more: function () { JX.define(e); return true; } });
    C.replyHtml('<span class="jx-ans jx-easy"><span class="jx-ans-h"><b>' + esc(nm) + '</b><small>In simple words</small></span><span class="jx-facts">' + pts.map(function (p) { return '<span>' + esc(p) + '</span>'; }).join('') + '</span><span class="jx-ans-act">' + JX.link(l.id, key, key ? 'Open the card' : 'Open the lecture') + (C.arBtn ? C.arBtn('e:' + e.id) : '') + '</span></span>', nm + '. ' + e.ez);
    toAnswer();
    C.setChips(['Tell me more', 'Teach me ' + e.sh, 'Quiz me on ' + e.sh]);
    return true;
  }
  JX.easyFor = function (q) {   // the simple answer to a question (the "simpler" words already taken off): a topic, or the card that answers it
    if (!build()) return false;
    var es = JX.findEnts ? JX.findEnts(q) : [], L, e;
    if (es.length === 1 && !more(q, es) && !(JX.aspectOf && JX.aspectOf(q) && JX.aspectOf(q) !== 'definition')) return easyShow(es[0]);
    if (!es.length && (L = C.findLecture(q.replace(/^(?:please |can you |could you )*(?:explain|describe|what is|what are|tell me about|teach me|give me|show me)(?: about)? (?:the )?(?:lecture (?:of|on|about) )?/, '')))) { e = JX.allEnts().filter(function (x) { return x.kind === 'topic' && x.lid[0] === L.id; })[0]; if (e && !more(q, [e])) return easyShow(e); }
    var r = find(q, { n: 2 }); if (!sure(r) || !JX.explainCard) return false;
    JX.explainCard(r[0].k); return true;
  };
  JX.easyNow = function () {   // "simpler" right after a topic: that topic in simple words (once; after that, step by step)
    var c = JX.ctx, e = c && c.ents && c.ents[0]; if (!e || !e.ez || c.intent !== 'define' || Date.now() - c.t > 15 * 60e3) return false;
    var on = C.lectureHere && C.lectureHere(); if (on && e.lid.indexOf(on) < 0) return false;   // you opened another lecture since: it's about that one
    var lo = JX.sense && JX.sense.state.lastOpen; if (lo && lo.ok && lo.t >= c.t && e.lid.indexOf(lo.lid) < 0) return false;   // and closed it again
    return easyShow(e);
  };
  JX.findParts = { W: W, terms: terms, fam: fam, read: read, build: build, idf: idf, alt: ALT, sure: sure, gaps: gaps };
})();
