/* Find the Error · the stomach pilot. Each statement has one mistake, written {wrong|right}.
   fx: the fixes to pick from, the right one first. Every fact is from the six stomach lectures (the card named in c). */
(function () {
  if (!window.LXMODES) return;
  var A = 'anat-01-stomach', H = 'histo-02-stomach', P = 'physio-02-gastric-secretion', M = 'micro-01-h-pylori', F = 'pharma-01-peptic-ulcer', T = 'patho-01-esophagus-gastric-diseases';
  window.LXMODES.addErrors([
    // anatomy
    { lid: A, c: 'the-two-orifices', t: 'The {cardiac|pyloric} sphincter is a true sphincter: a thickening of the circular muscle.', fx: ['pyloric', 'oesophageal', 'ileocaecal'], w: 'The pyloric sphincter is a true one. The cardiac sphincter is only physiological.' },
    { lid: A, c: 'the-arteries', t: 'The short gastric arteries come from the {hepatic|splenic} artery and supply the fundus.', fx: ['splenic', 'left gastric', 'gastroduodenal'], w: 'Short gastrics: from the splenic artery at the hilum of the spleen, in the gastrosplenic ligament, to the fundus.' },
    { lid: A, c: 'nerve-supply', t: 'The anterior vagal trunk is formed mainly from the {right|left} vagus.', fx: ['left', 'phrenic nerve', 'coeliac plexus'], w: 'LARP: Left vagus → Anterior trunk, Right vagus → Posterior trunk.' },
    { lid: A, c: 'the-veins', t: 'The right gastroepiploic vein drains into the {splenic|superior mesenteric} vein.', fx: ['superior mesenteric', 'inferior vena cava', 'left renal'], w: 'Right gastroepiploic → superior mesenteric vein. Short gastrics and the left gastroepiploic → splenic vein.' },
    { lid: A, c: 'the-stomach-bed-postero-inferior-surface', t: 'The bare area of the stomach is where it touches the {right|left} crus of the diaphragm.', fx: ['left', 'central tendon', 'right dome'], w: 'The stomach is covered by peritoneum except where it lies on the left crus: the bare area.' },
    // histology
    { lid: H, c: 'chief-zymogenic-cells', t: 'Chief cells are {acidophilic|basophilic} at the base, because of their ribosomes.', fx: ['basophilic', 'eosinophilic', 'argentaffin'], w: 'Chief cell = blue base (ribosomes), with acidophilic zymogen granules at the top.' },
    { lid: H, c: 'mucous-neck-cells', t: 'Surface mucous cells make a {thin, acidic|thick, neutral} mucus.', fx: ['thick, neutral', 'thin, neutral', 'thick, acidic'], w: 'Surface mucous cell = thick, neutral mucus. Mucous neck cell = thin, acidic mucus.' },
    { lid: H, c: 'fundic-versus-pyloric-glands', t: 'Pyloric glands hold {parietal and chief cells|mucous and enteroendocrine cells only}, with wide, deep pits.', fx: ['mucous and enteroendocrine cells only', 'chief cells only', 'parietal cells only'], w: 'Pyloric = pits are deep (1:1), and there are no parietal or chief cells.' },
    { lid: H, c: 'enteroendocrine-cells', t: 'Enteroendocrine cells keep their granules at the {top|base} of the cell, because they empty into the capillaries.', fx: ['base', 'nucleus', 'canaliculus'], w: 'The blood is at the bottom, so the granules are at the bottom.' },
    { lid: H, c: 'submucosa-muscle-and-serosa', t: 'In the fundus and body, the muscularis externa has {two|three} layers.', fx: ['three', 'one', 'four'], w: 'Inner oblique, middle circular, outer longitudinal: three. The pylorus has two.' },
    // physiology
    { lid: P, c: 'the-three-stimulators-of-acid', t: 'Histamine acts on H₂ receptors and works through {IP₃/Ca²⁺|cAMP}.', fx: ['cAMP', 'cGMP', 'tyrosine kinase'], w: 'Only histamine works through cAMP. ACh and gastrin use IP₃/Ca²⁺.' },
    { lid: P, c: 'the-three-stimulators-of-acid', t: 'Gastrin is a {paracrine|endocrine} signal: G cells send it into the circulation.', fx: ['endocrine', 'neurocrine', 'autocrine'], w: 'Histamine is paracrine, ACh neurocrine, gastrin endocrine.' },
    { lid: P, c: 'the-three-phases', t: 'The gastric phase gives about {20%|70%} of acid secretion.', fx: ['70%', '10%', '50%'], w: '20–70–10: cephalic 20%, gastric 70%, intestinal 10%.' },
    { lid: P, c: 'what-gastric-juice-is-made-of', t: 'Of everything the stomach secretes, only {HCl|intrinsic factor} is essential.', fx: ['intrinsic factor', 'pepsinogen', 'mucus'], w: 'Intrinsic factor is the only essential component: it’s needed to absorb vitamin B₁₂ in the ileum.' },
    { lid: P, c: 'pepsinogen-and-pepsin', t: 'Pepsin is an {exopeptidase|endopeptidase} that does about 20% of protein digestion.', fx: ['endopeptidase', 'lipase', 'amylase'], w: 'An endopeptidase: it cuts bonds inside the protein. Its special skill is collagen.' },
    // microbiology
    { lid: M, c: 'morphology', t: 'H. pylori is a small, spiral, {Gram-positive|Gram-negative} rod.', fx: ['Gram-negative', 'acid-fast', 'spore-forming'], w: 'Small, spiral (comma or S-shaped) Gram-negative rods with sheathed flagella at one pole.' },
    { lid: M, c: 'what-h-pylori-causes', t: 'H. pylori is behind over 90% of {gastric|duodenal} ulcers.', fx: ['duodenal', 'oesophageal', 'stress'], w: 'Duodenal over 90%, gastric 70–80%.' },
    { lid: M, c: 'biopsy-stains-and-culture', t: 'H. pylori is microaerophilic: it grows in {ordinary air|5% O₂ with 10% CO₂}.', fx: ['5% O₂ with 10% CO₂', 'no oxygen at all', 'pure oxygen'], w: 'It needs oxygen, but less than air.' },
    { lid: M, c: 'biopsy-stains-and-culture', t: 'Skirrow’s medium is a selective blood agar with {penicillin|vancomycin}, polymyxin and trimethoprim.', fx: ['vancomycin', 'amoxicillin', 'clarithromycin'], w: 'Skirrow’s: vancomycin, polymyxin, trimethoprim.' },
    { lid: M, c: 'virulence-factors', t: 'Its survival in the acid stomach depends on its {catalase|urease}.', fx: ['urease', 'oxidase', 'VacA'], w: 'Urease: urea → CO₂ + ammonia, an alkaline cloud around it.' },
    // pharmacology
    { lid: F, c: 'proton-pump-inhibitors-ppis', t: 'Omeprazole’s half-life is 1 hour, but its effect lasts 2–3 days because its block is {reversible|irreversible}.', fx: ['irreversible', 'competitive', 'partial'], w: 'It blocks the H⁺/K⁺ ATPase irreversibly, until new pump is made.' },
    { lid: F, c: 'aluminium-hydroxide-gel-local', t: '{Magnesium|Aluminium} hydroxide causes constipation and hypophosphatemia.', fx: ['Aluminium', 'Sodium', 'Potassium'], w: 'Magnesium moves the bowel; aluminium arrests it (and blocks phosphate absorption).' },
    { lid: F, c: 'misoprostol-prostaglandin-e1', t: 'Misoprostol is best for preventing NSAID ulcers, and it is {safe|never given} in pregnancy.', fx: ['never given', 'preferred', 'safe after the first trimester'], w: 'It contracts the uterus → abortion. Never in pregnancy.' },
    { lid: F, c: 'cimetidine-adverse-effects', t: 'Cimetidine is an enzyme {inducer|inhibitor}, so warfarin builds up and can cause bleeding.', fx: ['inhibitor', 'agonist', 'antagonist'], w: 'An enzyme inhibitor: warfarin, theophylline, phenytoin and quinidine can all become toxic.' },
    { lid: F, c: 'sucralfate', t: 'Sucralfate should be given {with antacids|without antacids, in acid} so it can form its protective gel.', fx: ['without antacids, in acid', 'with H₂ blockers', 'with meals'], w: 'No acid = no activation. Never with H₂ blockers, antacids or meals.' },
    { lid: F, c: 'treatment-of-h-pylori-eradication', t: 'H. pylori eradication: two weeks of metronidazole, amoxicillin or {vancomycin|clarithromycin}, plus a PPI and colloidal bismuth.', fx: ['clarithromycin', 'cimetidine', 'misoprostol'], w: 'Vancomycin is not suitable for H. pylori.' },
    // pathology
    { lid: T, c: 'chronic-peptic-ulcer-naked-eye', t: 'A {punched-out|everted} edge suggests a malignant ulcer.', fx: ['everted', 'clean', 'sloping'], w: 'Punched-out edge = peptic. Everted edge = malignant.' },
    { lid: T, c: 'chronic-gastritis-type-a-and-type-b', t: 'Chronic gastritis type A is autoimmune and sits in the {antrum|fundus}.', fx: ['fundus', 'duodenum', 'oesophagus'], w: 'Type A is in the fundus. The antral one is type B (H. pylori, bile).' },
    { lid: T, c: 'complications-of-chronic-peptic-ulcer', t: '{Duodenal|Gastric} ulcers turn malignant in about 1% of cases.', fx: ['Gastric', 'Stress', 'Oesophageal'], w: 'Duodenal ulcers are not precancerous. Only gastric ulcers can turn malignant.' },
    { lid: T, c: 'barrett-s-esophagus', t: 'Barrett’s esophagus can lead to {squamous cell carcinoma|adenocarcinoma}.', fx: ['adenocarcinoma', 'lymphoma', 'leiomyoma'], w: 'Squamous → intestinal glandular metaplasia: adenocarcinoma grows on top of it.' },
    { lid: T, c: 'acute-peptic-ulcer-stress-ulcer', t: 'An acute stress ulcer heals by {fibrosis|regeneration}.', fx: ['regeneration', 'scarring', 'granulomas'], w: 'Multiple, small, superficial: it heals by regeneration.' },
    { lid: T, c: 'causes-of-chronic-peptic-ulcer', t: 'Aspirin favours the {duodenal|gastric} ulcer.', fx: ['gastric', 'oesophageal', 'stomal'], w: 'Almost everything favours the duodenal ulcer. Aspirin is the one that favours the gastric ulcer.' }
  ]);
})();
