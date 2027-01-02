/* Level X · Play · the stomach pilot: Mechanism Builder, Reverse Reasoning, Discovery and an Investigation.
   Every fact is from the cards it names (physio-02, histo-02, micro-01, pharma-01, patho-01, anat-01); the Widal test
   is from micro-02b (enteric fever). Steps are only put in an order where the cards make the order causal. */
(function () {
  var M = window.LXMODES; if (!M || !M.addMech) return;
  var PH = 'physio-02-gastric-secretion:', MI = 'micro-01-h-pylori:', PA = 'patho-01-esophagus-gastric-diseases:', PR = 'pharma-01-peptic-ulcer:', AN = 'anat-01-stomach:';

  M.addMech([
    { id: 'hcl', cid: PH + 'how-the-parietal-cell-makes-hcl', title: 'How the parietal cell makes HCl', ask: 'From raw materials to acid in the lumen. Tap the steps in the order they happen.',
      steps: [
        { t: 'CO₂ and H₂O meet carbonic anhydrase inside the cell', why: 'It starts inside the parietal cell: carbonic anhydrase joins CO₂ and H₂O into H₂CO₃.' },
        { t: 'H₂CO₃ splits into H⁺ and HCO₃⁻', why: 'Now the cell has the acid (H⁺) and its partner base (HCO₃⁻).' },
        { t: 'H⁺ goes out to the lumen through the H⁺–K⁺ ATPase; HCO₃⁻ goes to the blood in exchange for Cl⁻', why: 'Acid one way, base the other: the apical pump takes K⁺ in and uses ATP; the basolateral exchanger swaps HCO₃⁻ for Cl⁻.' },
        { t: 'Cl⁻ follows H⁺ into the lumen through Cl⁻ channels', why: 'Apical membrane again: with Cl⁻ beside H⁺, the lumen now holds HCl.' },
        { t: 'The lumen reaches pH 1–2 and pepsinogen turns into pepsin', why: 'That is the job of HCl: inactive pepsinogen becomes active pepsin, which starts protein digestion.' }],
      end: 'Hook: H⁺ out to the lumen, HCO₃⁻ out to the blood.' },
    { id: 'histamine', cid: PH + 'the-three-stimulators-of-acid', title: 'Histamine switches on the pump', ask: 'One of the three keys, from where it comes from to the acid. Tap the steps in order.',
      steps: [
        { t: 'ECL cells release histamine', why: 'Histamine is paracrine: it comes from the enterochromaffin-like (ECL) cells close by.' },
        { t: 'Histamine binds H₂ receptors on the parietal cell', why: 'Its receptor is H₂, the one cimetidine blocks.' },
        { t: 'Gs raises cAMP inside the cell', why: 'Exam trap: only histamine works through cAMP. ACh and gastrin use IP₃/Ca²⁺.' },
        { t: 'The second messenger moves pumps from vesicles into the plasma membrane', why: 'Second messengers bring the H⁺–K⁺ ATPase out of its vesicles and into the membrane.' },
        { t: 'The H⁺–K⁺ ATPase pumps H⁺ into the lumen', why: 'All three keys end on this one lock, the pump that omeprazole blocks.' }],
      end: 'ACh and gastrin also release histamine from the ECL cells (potentiation).' },
    { id: 'phases', cid: PH + 'the-three-phases', title: 'The three phases of gastric secretion', ask: 'A meal, from the first smell to the duodenum. Tap the phases in order.',
      steps: [
        { t: 'Sight, smell, taste and chewing: the vagus drives acid up', why: 'Cephalic phase, about 20%: thinking of food, through the parasympathetic (vagus) nerves.' },
        { t: 'Food stretches the stomach and peptides push gastrin up', why: 'Gastric phase, about 70%, the biggest share: distension and peptides, through long and short reflexes and gastrin.' },
        { t: 'Chyme in the duodenum: secretin and CCK turn acid down', why: 'Intestinal phase, about 10%: distension, acid, osmolarity and nutrients in the duodenum lower HCl through reflexes and duodenal hormones.' }],
      end: 'Hook: 20–70–10. Thinking of food, food in the stomach, food in the intestine.' },
    { id: 'pepsin', cid: PH + 'pepsinogen-and-pepsin', title: 'From pepsinogen to protein digestion', ask: 'Tap the steps in the order they happen.',
      steps: [
        { t: 'The vagus (ACh) stimulates the chief cells', why: 'In the cephalic and gastric phases, vagal stimulation is the most important stimulus for the chief cells.' },
        { t: 'Chief cells release pepsinogen', why: 'Pepsinogen comes from the chief cells of the oxyntic glands, and from the mucous cells of the pyloric glands.' },
        { t: 'Low pH turns pepsinogen into pepsin', why: 'Pepsinogen is inactive until acid converts it.' },
        { t: 'Pepsin cuts bonds inside proteins, making smaller polypeptides', why: 'It is an endopeptidase. It does about 20% of protein digestion, and its special skill is collagen.' }] },
    { id: 'hpylori', cid: MI + 'virulence-factors', title: 'How H. pylori settles in', ask: 'From a swallowed bacterium to an inflamed lining. Tap the steps in order.',
      steps: [
        { t: 'It passes from person to person, probably oral–oral within families or faecal–oral', why: 'Man is the main reservoir and source.' },
        { t: 'Its urease cloud neutralises acid around it while its flagella carry it into the mucus', why: 'It would die at the pH of the lumen. Urease (urea → CO₂ + ammonia) is its umbrella, and the mucus is a strong buffer where it grows at pH 6–7.' },
        { t: 'Adhesins stick it to the epithelial cells', why: 'They bind lipids and carbohydrates on the cells, deep in the mucosa.' },
        { t: 'Ammonia, VacA and CagA damage the cells', why: 'Ammonia is toxic to the epithelium; VacA and CagA are cytotoxins, helped by proteases and phospholipases.' },
        { t: 'Inflammation follows', why: 'The damage sets off inflammation: chronic gastritis, and most peptic ulcers.' }],
      end: 'H. pylori is behind over 90% of duodenal ulcers and 70–80% of gastric ulcers.' },
    { id: 'ppi', cid: PR + 'proton-pump-inhibitors-ppis', title: 'How a PPI shuts down acid', ask: 'From the swallowed tablet to acid coming back. Tap the steps in order.',
      steps: [
        { t: 'Omeprazole is swallowed as an inactive prodrug', why: 'All the -prazoles are prodrugs. Gastric acidity and food affect them.' },
        { t: 'Acid in the parietal cell’s canaliculi activates it', why: 'It needs acid to switch on, in the canaliculi of the parietal cell.' },
        { t: 'It blocks the H⁺/K⁺ ATPase irreversibly', why: 'The pump is where all three stimulators end, so acid falls.' },
        { t: 'Acid stays low for 2–3 days, though the half-life is 1 hour', why: 'Exam trap: the effect outlasts the drug in the plasma, because the block is irreversible. Gastrin goes up meanwhile.' },
        { t: 'Acid comes back once the cell has made new pumps', why: 'Only new pump restores acid secretion.' }] },
    { id: 'artery-gc', cid: AN + 'the-arteries', title: 'Blood to the lower greater curvature', ask: 'Trace the blood from the aorta. Tap each stop in order.',
      steps: [
        { t: 'Abdominal aorta', why: 'Every artery of the stomach starts here.' },
        { t: 'Coeliac trunk', why: 'All the arteries of the stomach come from the coeliac trunk and its branches.' },
        { t: 'Hepatic artery', why: 'The branch that also gives the right gastric artery.' },
        { t: 'Gastroduodenal branch', why: 'The gastroduodenal branch of the hepatic artery.' },
        { t: 'Right gastroepiploic artery', why: 'It runs along the lower part of the greater curvature.' }],
      end: 'Hook: lesser curvature = the gastrics, greater curvature = the gastroepiploics, fundus = the short gastrics.' },
    { id: 'artery-fundus', cid: AN + 'the-arteries', title: 'Blood to the fundus', ask: 'Trace the blood from the aorta to the fundus. Tap each stop in order.',
      steps: [
        { t: 'Abdominal aorta', why: 'Every artery of the stomach starts here.' },
        { t: 'Coeliac trunk', why: 'The stomach’s arteries all come from it and its branches.' },
        { t: 'Splenic artery', why: 'It gives the short gastrics and the left gastroepiploic.' },
        { t: 'Short gastric arteries, at the hilum of the spleen', why: 'They run in the gastrosplenic ligament.' },
        { t: 'Fundus', why: 'Fundus = the short gastrics.' }] },
    { id: 'metaplasia', cid: PA + 'intestinal-metaplasia-of-the-stomach', title: 'How intestinal metaplasia spreads', ask: 'Tap the steps in the order they happen.',
      steps: [
        { t: 'Atrophic gastritis', why: 'Intestinal metaplasia is common in atrophic gastritis.' },
        { t: 'Metaplasia starts in the mid-crypt or neck region', why: 'That is where the glandular stem cells are.' },
        { t: 'It spreads up to the surface', why: 'From the neck it climbs to the surface first…' },
        { t: 'Then down to the gland base: a metaplastic crypt', why: '…then down to the base. Once it involves 25% of the epithelium, it is extensive.' }],
      end: 'It is precancerous for gastric carcinoma. Type I (complete) is not; type III has the highest risk.' }
  ]);

  M.addRev([
    { id: 'ulcer-comp', cid: PA + 'complications-of-chronic-peptic-ulcer', dx: 'Chronic peptic ulcer', ask: 'Which of these can it lead to?',
      o: [{ t: 'Hematemesis and melena', ok: 1, why: 'Haemorrhage: vomiting blood, and black, tarry stool.' },
        { t: 'Iron deficiency anaemia', ok: 1, why: 'From the blood loss. A severe bleed causes shock.' },
        { t: 'Peritonitis after a perforation', ok: 1, why: 'A perforated gastric ulcer gives chemical, then septic peritonitis; a duodenal one can also give pancreatitis.' },
        { t: 'Hourglass stomach or pyloric stenosis', ok: 1, why: 'Fibrosis as it heals.' },
        { t: 'Malignant change in a duodenal ulcer', ok: 0, why: 'Duodenal ulcers are not precancerous. Only about 1% of gastric ulcers turn malignant.' },
        { t: 'Krukenberg tumour', ok: 0, why: 'That is gastric carcinoma spreading to the ovaries.' },
        { t: 'Pernicious anaemia', ok: 0, why: 'That goes with type A (autoimmune) gastritis.' }] },
    { id: 'hp-tests', cid: MI + 'non-invasive-tests', dx: 'Suspected H. pylori infection', ask: 'Which tests can find it?',
      o: [{ t: 'Urea breath test', ok: 1, why: 'The patient swallows ¹⁴C-labelled urea; its urease releases labelled CO₂ in the breath.' },
        { t: 'Stool antigen by ELISA', ok: 1, why: 'Also the one used to follow up treatment.' },
        { t: 'Rapid urease test on a biopsy', ok: 1, why: 'A urea medium with a colour indicator: urease shifts the pH and it turns pink.' },
        { t: 'Antibodies in the blood (serology)', ok: 1, why: 'By ELISA, with high titres in chronic infection.' },
        { t: 'PCR on gastric juice, faeces or a biopsy', ok: 1, why: 'Breath, stool, PCR, blood: four ways without an endoscope.' },
        { t: 'Widal test', ok: 0, why: 'That is a test for typhoid (enteric fever).' },
        { t: 'Occult blood in the stool', ok: 0, why: 'Part of the work-up of a peptic ulcer (with a CBC), for bleeding. It doesn’t identify the bacterium.' }] },
    { id: 'type-a', cid: PA + 'chronic-gastritis-type-a-and-type-b', dx: 'Chronic gastritis, type A', ask: 'What goes with it?',
      o: [{ t: 'It is in the fundus', ok: 1, why: 'Exam trap: type A is in the fundus. The antral one is type B.' },
        { t: 'Anti-parietal cell antibodies', ok: 1, why: 'It is autoimmune (ageing plays a part too).' },
        { t: 'Pernicious anaemia', ok: 1, why: 'A for Anaemia.' },
        { t: 'Achlorhydria', ok: 1, why: 'A for Achlorhydria.' },
        { t: 'It is in the antrum', ok: 0, why: 'That is type B.' },
        { t: 'H. pylori and bile reflux', ok: 0, why: 'Type B: B for Bacteria and Bile.' },
        { t: 'Peptic ulcer, carcinoma and polyps', ok: 0, why: 'These go with type B.' }] },
    { id: 'gastric-ca', cid: PA + 'gastric-carcinoma-spread', dx: 'Gastric carcinoma', ask: 'Where can it spread?',
      o: [{ t: 'The left supraclavicular node (Virchow)', ok: 1, why: 'Lymphatic spread, along with the gastric, coeliac and para-aortic nodes.' },
        { t: 'The ovaries (Krukenberg tumour)', ok: 1, why: 'Transcoelomic spread.' },
        { t: 'Lung, bone, liver and brain', ok: 1, why: 'Blood spread: LBLB.' },
        { t: 'Peritoneal nodules with haemorrhagic ascites', ok: 1, why: 'Transcoelomic spread.' },
        { t: 'Hourglass stomach', ok: 0, why: 'That is fibrosis of a healing peptic ulcer.' },
        { t: 'Barrett’s esophagus', ok: 0, why: 'That is metaplasia of the esophagus, and leads to esophageal adenocarcinoma. It isn’t a route of spread.' }] },
    { id: 'pyloric', cid: PA + 'pyloric-stenosis', dx: 'Congenital (infantile) pyloric stenosis', ask: 'What fits it?',
      o: [{ t: 'Male infants', ok: 1, why: 'The congenital form is seen in male infants.' },
        { t: 'Hypertrophy of the circular muscle', ok: 1, why: 'The thick muscle narrows the pylorus.' },
        { t: 'Projectile vomiting', ok: 1, why: 'Its key sign.' },
        { t: 'A healed peptic ulcer is the cause', ok: 0, why: 'That is the adult, acquired form (also gastritis or cancer).' },
        { t: 'It starts in adults', ok: 0, why: 'Adults get the acquired form.' }] },
    { id: 'ppi-pt', cid: PR + 'proton-pump-inhibitors-ppis', dx: 'A patient taking omeprazole', ask: 'What would you expect?',
      o: [{ t: 'Gastrin goes up', ok: 1, why: 'Gastrin rises on a PPI.' },
        { t: 'Acid stays low for 2–3 days after a dose', ok: 1, why: 'The block is irreversible: only new pump brings acid back.' },
        { t: 'Vitamin B12 deficiency with long use', ok: 1, why: 'It is one of its adverse effects.' },
        { t: 'It is the drug of choice for Zollinger–Ellison', ok: 1, why: 'PPIs are the drug of choice there.' },
        { t: 'The effect wears off within an hour, like its half-life', ok: 0, why: 'The half-life is 1 hour, but the effect lasts 2–3 days.' },
        { t: 'It works by blocking H₂ receptors', ok: 0, why: 'That is cimetidine and the other H2 blockers. PPIs block the pump itself.' }] },
    { id: 'barrett', cid: PA + 'barrett-s-esophagus', dx: 'Barrett’s esophagus', ask: 'What is true of it?',
      o: [{ t: 'Squamous epithelium turns into intestinal glandular epithelium', ok: 1, why: 'It is a metaplasia.' },
        { t: 'True goblet cells prove it', ok: 1, why: 'The proof is true goblet cells.' },
        { t: 'Adenocarcinoma can grow on it', ok: 1, why: 'It is precancerous.' },
        { t: 'It leads to squamous cell carcinoma', ok: 0, why: 'Exam trap: Barrett’s leads to adenocarcinoma, not squamous cell carcinoma.' },
        { t: 'It is a type of chronic gastritis', ok: 0, why: 'Gastritis is in the stomach. Barrett’s is metaplasia of the esophagus.' }] }
  ]);

  M.addDisc([
    { id: 'self-digest', cid: PH + 'the-gastric-mucosal-barrier', title: 'Why doesn’t the stomach digest itself?',
      problem: 'The stomach lumen sits at pH 2, full of acid and pepsin, and pepsin digests protein. The stomach wall is made of protein too. So why isn’t the wall digested?',
      guess: ['Something covers and protects the cells', 'The acid is too weak to harm cells', 'Pepsin can’t touch living tissue'],
      g: ['Your hunch was right: it’s a barrier.', 'The experiments found a barrier at the surface instead.', 'The experiments found a barrier at the surface instead.'],
      tests: [
        { t: 'Measure the pH right at the surface of the cells', r: 'Close to pH 7, while the lumen is pH 2.' },
        { t: 'Look at what lies on top of the cells', r: 'A thick, viscous mucus layer, with HCO₃⁻-rich secretion buffering acid inside it.' },
        { t: 'List what protects the mucosa and what damages it', r: 'Protects: HCO₃⁻ and mucus, prostaglandins, mucosal blood flow, growth factors. Damages: H⁺ and pepsin, H. pylori, NSAIDs, stress, smoking, alcohol.' }],
      q: { q: 'So what keeps the wall safe, and when does that fail?', a: 0,
        o: ['A mucus–bicarbonate barrier keeps the surface near pH 7; when the damaging side wins, an ulcer forms', 'The acid is neutralised in the lumen, so it never reaches the wall', 'The wall is replaced so fast that damage never matters'] },
      why: 'The mucosa is a tug of war. HCO₃⁻ in a thick mucus layer keeps the cell surface near pH 7, helped by prostaglandins, blood flow and growth factors. When acid, pepsin, H. pylori or NSAIDs win, you get an ulcer.' },
    { id: 'one-lock', cid: PH + 'the-three-stimulators-of-acid', title: 'Three keys, one lock',
      problem: 'Three signals switch on acid: histamine, acetylcholine and gastrin. You can block histamine’s H₂ receptor (cimetidine) or block the proton pump itself (omeprazole). Which shuts acid down more completely?',
      guess: ['Blocking the H₂ receptor', 'Blocking the pump', 'They work the same'],
      g: ['The experiments point to the pump instead.', 'Your hunch was right.', 'The experiments point to the pump instead.'],
      tests: [
        { t: 'Block H₂ with cimetidine, then check the other two signals', r: 'ACh still acts on M₃ receptors and gastrin on CCK-B receptors, both through IP₃/Ca²⁺.' },
        { t: 'Follow each signal to where it ends', r: 'All three end on the same H⁺–K⁺ ATPase: three keys, one lock.' },
        { t: 'Give omeprazole and time how long acid stays down', r: 'An irreversible block of the H⁺/K⁺ ATPase: acid stays low for 2–3 days, until new pump is made.' }],
      q: { q: 'So which shuts acid down more completely, and why?', a: 0,
        o: ['Blocking the pump: all three signals end there', 'Blocking H₂: histamine is the only real stimulator', 'Neither: acid comes from the chief cells'] },
      why: 'An H₂ blocker takes away one key, and ACh and gastrin can still open the lock. The H⁺–K⁺ ATPase is the last step all three share, so blocking it (omeprazole) stops acid whichever signal arrives.' },
    { id: 'umbrella', cid: MI + 'virulence-factors', title: 'How does H. pylori survive the acid?',
      problem: 'H. pylori grows at pH 6–7 and would die at the pH of the stomach lumen. Yet it lives in the stomach. How?',
      guess: ['It makes something that neutralises acid', 'It hides where acid can’t reach', 'Acid doesn’t harm bacteria'],
      g: ['Your hunch was right: urease.', 'Partly right: it does shelter in the mucus, but urease is the key.', 'The experiments say acid would kill it: it needs protection.'],
      tests: [
        { t: 'Give it urea', r: 'Its large amounts of urease split urea into CO₂ and ammonia.' },
        { t: 'See what the ammonia does', r: 'An ammonia cloud neutralises the acid around it. Ammonia is also toxic to the epithelial cells.' },
        { t: 'Watch where it swims', r: 'Its fast flagella carry it into the mucus layer, which is fairly acid-proof and a strong buffer.' }],
      q: { q: 'So how does it survive, and what do lab tests look for?', a: 0,
        o: ['Urease makes an ammonia cloud while it shelters in the buffered mucus; the tests look for its urease', 'It has its own proton pump; the tests look for that pump', 'It lives only in the duodenum, away from the acid'] },
      why: 'Urease is its umbrella: the ammonia cloud neutralises acid around it while its flagella take it into the mucus. The same urease is what the urea breath test and the rapid urease test detect.' },
    { id: 'gastrectomy', cid: PH + 'intrinsic-factor', title: 'The tablets that didn’t work',
      problem: 'After a total gastrectomy, a patient swallows vitamin B₁₂ tablets every day but still becomes anaemic from lack of B₁₂. Why don’t the tablets work?',
      guess: ['The dose is too low', 'Absorbing B₁₂ needs something the stomach made', 'B₁₂ is normally absorbed in the stomach'],
      g: ['The experiments show the dose isn’t the problem.', 'Your hunch was right.', 'The experiments show it’s absorbed in the ileum.'],
      tests: [
        { t: 'Ask what parietal cells make besides acid', r: 'Intrinsic factor, a mucoprotein: the “other” product of the parietal cells.' },
        { t: 'Find where B₁₂ is absorbed, and what it needs', r: 'In the ileum, and it needs intrinsic factor.' },
        { t: 'Check what happens without intrinsic factor', r: 'Pernicious anaemia. Intrinsic factor is the only essential secretion of the stomach.' }],
      q: { q: 'So what does this patient need?', a: 0,
        o: ['B₁₂ injections: swallowed B₁₂ can’t be absorbed without intrinsic factor', 'A higher dose of B₁₂ tablets', 'Iron tablets'] },
      why: 'With the stomach gone there is no intrinsic factor, so swallowed B₁₂ can’t be absorbed in the ileum. After a gastrectomy, B₁₂ must be injected.' }
  ]);

  M.addInv({
    id: 'burning', title: 'The burning stomach',
    blurb: 'One patient, five chapters, every subject: from his first pain to what went wrong. Stop between chapters whenever you like; the case waits.',
    story: 'Mr. K is 45. He has burning pain in the epigastrium that comes with meals, and he has lost his appetite and some weight. Follow him through five chapters.',
    end: 'Case closed: an H. pylori duodenal ulcer, treated, that bled once the treatment stopped. Replay it any time; the questions change.',
    ch: [
      { t: 'Why does it burn?', story: 'His pain flares when he eats. Start with the acid itself: when the stomach makes it, and why it doesn’t digest its own wall.',
        items: [{ mech: 'phases' }, { disc: 'self-digest' }], after: 'Acid peaks with food, and only the mucus–bicarbonate barrier keeps the wall safe.' },
      { t: 'Inside the parietal cell', story: 'His doctor thinks the acid is winning. Before treating it, rebuild how the parietal cell makes acid and what switches it on.',
        items: [{ mech: 'hcl' }, { mech: 'histamine' }, { cid: PH + 'the-brakes-on-acid', fmt: 'mcq' }], after: 'The parietal cell pumps H⁺ out through one lock that three keys open.' },
      { t: 'The culprit', story: 'Endoscopy finds an ulcer in the duodenum. A biopsy goes onto a medium with urea and a colour indicator, and it turns pink.',
        items: [{ disc: 'umbrella' }, { rev: 'hp-tests' }], after: 'Pink means urease: H. pylori, which is behind over 90% of duodenal ulcers.' },
      { t: 'The treatment', story: 'He has an H. pylori duodenal ulcer. Treat both the acid and the bacterium.',
        items: [{ mech: 'ppi' }, { rev: 'ppi-pt' }, { cid: PR + 'treatment-of-h-pylori-eradication', fmt: 'mcq' }], after: 'A PPI shuts the pump; two weeks of 2–3 antibiotics, a PPI and bismuth clear the bacterium.' },
      { t: 'What could go wrong', story: 'Months later he stops his tablets. One night he vomits blood and passes black, tarry stool.',
        items: [{ rev: 'ulcer-comp' }, { cid: PA + 'pathogenesis-duodenal-versus-gastric-ulc', fmt: 'error' }], after: 'His ulcer bled: hematemesis and melena, a complication of a chronic peptic ulcer.' }
    ]
  });
})();
