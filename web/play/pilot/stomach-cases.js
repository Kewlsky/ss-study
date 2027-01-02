/* Detective cases · the stomach pilot. Clues come one at a time; each rules some suspects out (out), with the reason (why).
   Then you name it, then the "why and what next" questions cross into the other subjects.
   Every fact is from the six stomach lectures; c names the card each part is built on (lecture id is in lid or the prefix). */
(function () {
  if (!window.LXMODES) return;
  var A = 'anat-01-stomach:', H = 'histo-02-stomach:', P = 'physio-02-gastric-secretion:', M = 'micro-01-h-pylori:', F = 'pharma-01-peptic-ulcer:', T = 'patho-01-esophagus-gastric-diseases:';
  var X = window.LXMODES;

  X.addCase({
    id: 'dx-duodenal', title: 'Black stool and a burning pain', minutes: '6–8 min', subj: ['patho', 'micro', 'pharma'],
    blurb: 'Months of pain that changes with food, then a black stool. Narrow it down, then find the bug and treat it.',
    story: 'A 45-year-old man has had <b>epigastric pain related to food</b> for months, with a poor appetite and some weight loss. Last week his stool was <b>black and tarry</b>.',
    dd: [{ id: 'cpu', t: 'Chronic peptic ulcer' }, { id: 'gca', t: 'Gastric carcinoma' }, { id: 'gerd', t: 'Reflux esophagitis (GERD)' }, { id: 'cps', t: 'Congenital pyloric stenosis' }, { id: 'asu', t: 'Acute (stress) ulcer' }],
    answer: 'cpu',
    clues: [
      { k: 'History', t: 'He is an adult, and the pain has come and gone for months. No shock, no burns, no major trauma.', out: ['cps', 'asu'], c: T + 'acute-peptic-ulcer-stress-ulcer',
        why: { cps: 'Congenital pyloric stenosis is a disease of male infants, with projectile vomiting.', asu: 'A stress ulcer appears within hours of shock, burns or other stress, not over months.' } },
      { k: 'Endoscopy', t: 'The lower esophagus looks normal. In the <b>first inch of the duodenum</b> there is a single round ulcer, 2.5 cm across, with a <b>sharp punched-out edge</b> and a <b>clean, smooth floor</b>.', out: ['gerd', 'gca'], c: T + 'chronic-peptic-ulcer-naked-eye',
        why: { gerd: 'Reflux esophagitis shows redness and erosions in the lower esophagus. His is normal.', gca: 'The ulcer is in the duodenum, and its edge is punched out (peptic), not everted (malignant). Duodenal ulcers are not precancerous.' } }
    ],
    name: { q: 'Which ulcer is it?', o: ['A chronic duodenal peptic ulcer', 'A chronic gastric peptic ulcer', 'A stomal ulcer', 'An ulcer in a Meckel’s diverticulum'], a: 0, c: T + 'chronic-peptic-ulcer-definition-and-site',
      w: 'First inch of the duodenum, 2–4 cm, punched out, clean floor. The first part of the duodenum holds 98% of chronic peptic ulcers.' },
    after: [
      { q: 'His black, tarry stool has a name. What is it, and what does it mean?', o: ['Melena: the ulcer has bled', 'Hematemesis: he has vomited blood', 'Achlorhydria: he makes no acid'], a: 0, c: F + 'peptic-ulcer-symptoms-diagnosis-and-comp',
        w: 'Melena is a complication: haemorrhage. Over time, bleeding causes iron deficiency anaemia.' },
      { q: 'Which organism is behind over 90% of duodenal ulcers?', o: ['Helicobacter pylori', 'Salmonella', 'Candida'], a: 0, c: M + 'what-h-pylori-causes', w: 'H. pylori: duodenal over 90%, gastric 70–80%.' },
      { q: 'A biopsy goes onto a medium with urea and a colour indicator. It turns pink. Why?', o: ['H. pylori’s urease splits the urea, and the pH shifts', 'The acid in the biopsy turns it pink', 'Blood in the biopsy stains it'], a: 0, c: M + 'the-rapid-urease-test',
        w: 'The rapid urease test: yellow is negative, pink is positive.' },
      { q: 'How do you treat him?', o: ['2 weeks of 2–3 antibiotics (metronidazole, amoxicillin, clarithromycin) + a PPI + colloidal bismuth, then a PPI for 6 months', 'Vancomycin alone for a week', 'Sodium bicarbonate after every meal'], a: 0, c: F + 'treatment-of-h-pylori-eradication',
        w: 'Vancomycin is not suitable for H. pylori. And sodium bicarbonate is never given in peptic ulcer: its CO₂ distends the stomach and can perforate the ulcer.' },
      { q: 'After treatment, which non-invasive test is the one for follow-up?', o: ['The stool antigen (ELISA)', 'A Gram stain of a biopsy', 'Culture on Skirrow’s medium'], a: 0, c: M + 'non-invasive-tests',
        w: 'The stool antigen is for diagnosis and to follow up treatment, without an endoscope.' },
      { q: 'If his duodenal ulcer perforated, which complication does the lecture list for the duodenal kind?', o: ['Pancreatitis, or chemical or septic peritonitis', 'An hourglass stomach', 'A Krukenberg tumour'], a: 0, c: T + 'complications-of-chronic-peptic-ulcer',
        w: 'Duodenal perforation: pancreatitis, or chemical or septic peritonitis. Hourglass stomach is fibrosis; Krukenberg is the spread of gastric cancer to the ovaries.' }
    ]
  });

  X.addCase({
    id: 'dx-aspirin', title: 'The painkiller and the vomited blood', minutes: '6–8 min', subj: ['patho', 'physio', 'pharma'],
    blurb: 'Daily aspirin, pain with food, then blood. Rule out the look-alikes, then protect her stomach.',
    story: 'A 60-year-old woman takes <b>aspirin every day</b> for her joints. She has epigastric pain related to food, and this morning she <b>vomited blood</b>.',
    dd: [{ id: 'gpu', t: 'Chronic gastric peptic ulcer' }, { id: 'zes', t: 'Zollinger–Ellison syndrome (gastrinoma)' }, { id: 'gaa', t: 'Chronic gastritis type A' }, { id: 'gca', t: 'Gastric carcinoma' }, { id: 'bar', t: 'Barrett’s esophagus' }],
    answer: 'gpu',
    clues: [
      { k: 'Bloods', t: 'Serum gastrin is <b>normal</b>. Vitamin B₁₂ is normal, and there are <b>no anti-parietal cell antibodies</b>.', out: ['zes', 'gaa'], c: T + 'chronic-gastritis-type-a-and-type-b',
        why: { zes: 'A gastrinoma pours out gastrin (→ acid–pepsin): her gastrin would be high.', gaa: 'Type A gastritis is autoimmune (anti-parietal cell antibodies) and comes with pernicious anaemia, so a low B₁₂.' } },
      { k: 'Endoscopy', t: 'The lower esophagus is normal. On the <b>lesser curvature</b> there is a single round ulcer, 2 cm across, with a <b>punched-out</b> edge and a clean floor.', out: ['bar'], c: T + 'barrett-s-esophagus',
        why: { bar: 'Barrett’s is a metaplasia of the lower esophagus. Hers is normal.' } },
      { k: 'Biopsy', t: 'Biopsies from the edge show <b>no tumour</b>. The mucosa around the ulcer shows <b>chronic atrophic gastritis</b>.', out: ['gca'], c: T + 'chronic-peptic-ulcer-microscopic-zones',
        why: { gca: 'No tumour on biopsy. Atrophic gastritis around the crater is what a chronic peptic ulcer shows.' } }
    ],
    name: { q: 'So what is it, and what caused it?', o: ['A chronic gastric ulcer, from aspirin (an NSAID)', 'A duodenal ulcer, from H. pylori', 'An acute stress ulcer'], a: 0, c: T + 'causes-of-chronic-peptic-ulcer',
      w: 'Aspirin is the cause that favours the gastric ulcer. The lesser curvature is a typical gastric site.' },
    after: [
      { q: 'Why does aspirin hit the stomach twice?', o: ['It is on the attack side, and it lowers the prostaglandins that keep up mucus, bicarbonate and blood supply', 'It raises gastrin', 'It kills the parietal cells'], a: 0, c: F + 'peptic-ulcer-attack-versus-defence',
        w: 'NSAIDs hurt twice. A gastric ulcer is a weak guard: less mucus, bicarbonate and prostaglandins.' },
      { q: 'She vomited blood. What is that called?', o: ['Hematemesis', 'Melena', 'Achlorhydria'], a: 0, c: F + 'peptic-ulcer-symptoms-diagnosis-and-comp', w: 'Hematemesis is vomiting blood; melena is black, tarry stool.' },
      { q: 'She must stay on her painkillers. Which drug is best to prevent NSAID ulcers?', o: ['Misoprostol (a PGE1 analogue)', 'Sodium bicarbonate', 'Carbenoxolone'], a: 0, c: F + 'misoprostol-prostaglandin-e1',
        w: 'Misoprostol: less HCl and pepsin, more mucus, bicarbonate and blood supply. Never in pregnancy.' },
      { q: 'She also has heart failure. Which two ulcer drugs must she avoid?', o: ['Carbenoxolone and sodium bicarbonate', 'Omeprazole and ranitidine', 'Misoprostol and sucralfate'], a: 0, c: F + 'which-ulcer-drug-quick-choice',
        w: 'Carbenoxolone keeps Na⁺ and water; sodium bicarbonate is out too.' },
      { q: 'Why biopsy a gastric ulcer at all?', o: ['About 1% of gastric ulcers turn malignant', 'Duodenal ulcers often turn malignant', 'To measure her gastrin'], a: 0, c: T + 'complications-of-chronic-peptic-ulcer',
        w: 'Only gastric ulcers can turn malignant (1%). Duodenal ulcers are not precancerous.' }
    ]
  });

  X.addCase({
    id: 'dx-zes', title: 'The ulcers that keep coming back', minutes: '6–8 min', subj: ['physio', 'pharma', 'micro'],
    blurb: 'They heal, then return. Clear the usual causes one by one, then follow the hormone.',
    story: 'A 35-year-old man has had <b>several duodenal ulcers</b>. They heal on treatment, then <b>come straight back</b>.',
    dd: [{ id: 'zes', t: 'Zollinger–Ellison syndrome (gastrinoma)' }, { id: 'hp', t: 'H. pylori infection' }, { id: 'nsaid', t: 'NSAID ulcers' }, { id: 'asu', t: 'Acute (stress) ulcers' }, { id: 'meck', t: 'An ulcer in a Meckel’s diverticulum' }],
    answer: 'zes',
    clues: [
      { k: 'History', t: 'He takes <b>no painkillers</b>. There was no shock, no burns and no major stress before the ulcers.', out: ['nsaid', 'asu'], c: T + 'acute-peptic-ulcer-stress-ulcer',
        why: { nsaid: 'No NSAIDs, so no NSAID ulcer.', asu: 'Stress ulcers appear within hours of shock, burns or similar stress.' } },
      { k: 'Lab', t: 'The <b>rapid urease test</b> on a biopsy stays <b>yellow</b>. The <b>stool antigen</b> is <b>negative</b>.', out: ['hp'], c: M + 'the-rapid-urease-test',
        why: { hp: 'Yellow is a negative rapid urease test, and the stool antigen is negative too.' } },
      { k: 'Endoscopy', t: 'Several punched-out ulcers sit in the <b>first part of the duodenum</b>.', out: ['meck'], c: T + 'meckel-s-diverticulum',
        why: { meck: 'Meckel’s diverticulum is a pouch near where the small and large intestines join, not in the duodenum.' } },
      { k: 'Bloods', t: '<b>Serum gastrin is very high</b>, and a scan finds a small gastrin-secreting tumour.', out: [], c: T + 'causes-of-chronic-peptic-ulcer' }
    ],
    name: { q: 'What is it?', o: ['Zollinger–Ellison syndrome: a gastrinoma → gastrin → acid–pepsin', 'Chronic gastritis type A', 'Barrett’s esophagus'], a: 0, c: T + 'causes-of-chronic-peptic-ulcer',
      w: 'A hormonal cause of duodenal ulcer: the gastrinoma drives acid–pepsin far too hard.' },
    after: [
      { q: 'Normally, which cell makes gastrin, and where?', o: ['G cells, in the antrum', 'Parietal cells, in the body', 'D cells, in the fundus'], a: 0, c: P + 'the-glands-and-their-cells',
        w: 'G cells in the antrum send gastrin into the blood: it’s a hormone.' },
      { q: 'On the parietal cell, which receptor does gastrin use, and which second messenger?', o: ['CCK-B, with IP₃/Ca²⁺', 'H₂, with cAMP', 'M₃, with cAMP'], a: 0, c: P + 'the-three-stimulators-of-acid',
        w: 'Only histamine works through cAMP. Gastrin and ACh use IP₃/Ca²⁺.' },
      { q: 'Gastrin also raises acid indirectly. How?', o: ['It releases histamine from the ECL cells', 'It blocks the chief cells', 'It turns pepsinogen into pepsin'], a: 0, c: P + 'the-three-stimulators-of-acid',
        w: 'Potentiation: ACh and gastrin also release histamine from the ECL cells.' },
      { q: 'What is the drug of choice?', o: ['A PPI (omeprazole)', 'Misoprostol', 'An antacid on its own'], a: 0, c: F + 'proton-pump-inhibitors-ppis', w: 'PPIs are the drug of choice in Zollinger–Ellison.' },
      { q: 'Omeprazole’s half-life is about 1 hour. Why does it work for 2–3 days?', o: ['It blocks the H⁺/K⁺ ATPase irreversibly, so new pumps must be made', 'It is stored in fat', 'It is a prodrug that never gets activated'], a: 0, c: F + 'proton-pump-inhibitors-ppis',
        w: 'A prodrug, activated by acid in the canaliculi, then an irreversible block until new pump is made.' }
    ]
  });

  X.addCase({
    id: 'dx-typea', title: 'Tired, pale, and no acid', minutes: '6–8 min', subj: ['patho', 'histo', 'physio'],
    blurb: 'Anaemia and a stomach that makes no acid. Find the cell under attack, and why her blood is failing.',
    story: 'A 55-year-old woman is <b>tired and pale</b>, and her blood count shows <b>anaemia</b>. Her stomach makes almost <b>no acid</b> (achlorhydria).',
    dd: [{ id: 'gaa', t: 'Chronic gastritis type A' }, { id: 'gab', t: 'Chronic gastritis type B' }, { id: 'bleed', t: 'Iron deficiency from a bleeding ulcer' }, { id: 'ppi', t: 'Long-term PPI use' }, { id: 'gca', t: 'Gastric carcinoma' }],
    answer: 'gaa',
    clues: [
      { k: 'History', t: 'She takes <b>no medicines</b>. No black stools, no vomiting of blood, and the stool test for <b>occult blood</b> is negative.', out: ['ppi', 'bleed'], c: F + 'peptic-ulcer-symptoms-diagnosis-and-comp',
        why: { ppi: 'She takes no PPI (long-term PPIs can cause B₁₂ deficiency).', bleed: 'No melena, no hematemesis and no occult blood: no sign of a bleeding ulcer.' } },
      { k: 'Bloods', t: '<b>Vitamin B₁₂ is low</b>, and <b>anti-parietal cell antibodies</b> are present.', out: ['gab'], c: T + 'chronic-gastritis-type-a-and-type-b',
        why: { gab: 'Type B is not immune (H. pylori, bile reflux). Antibodies against parietal cells point to type A.' } },
      { k: 'Biopsy', t: 'The <b>fundus</b> shows chronic gastritis with <b>atrophied glands</b>. No tumour, and no H. pylori.', out: ['gca'], c: T + 'superficial-gastritis-atrophic-gastritis',
        why: { gca: 'No tumour on biopsy.' } }
    ],
    name: { q: 'What is it?', o: ['Chronic gastritis type A, with pernicious anaemia', 'Chronic gastritis type B', 'Zollinger–Ellison syndrome'], a: 0, c: T + 'chronic-gastritis-type-a-and-type-b',
      w: 'Type A: Autoimmune, Anaemia (pernicious), Achlorhydria, in the fundus.' },
    after: [
      { q: 'Which cell are the antibodies destroying, and what two things does it make?', o: ['The parietal cell: HCl and intrinsic factor', 'The chief cell: pepsinogen and lipase', 'The G cell: gastrin'], a: 0, c: H + 'parietal-oxyntic-cells',
        w: 'No parietal cells: no HCl (achlorhydria) and no intrinsic factor.' },
      { q: 'Why does that make her anaemic?', o: ['Less intrinsic factor → less B₁₂ absorbed in the ileum → fewer red cells made', 'Less HCl → iron is lost in the stool', 'Less pepsin → no protein left for red cells'], a: 0, c: H + 'parietal-oxyntic-cells',
        w: 'That chain is pernicious anaemia.' },
      { q: 'Will B₁₂ tablets work well for her?', o: ['No: without intrinsic factor it isn’t absorbed, so B₁₂ is injected (as after a gastrectomy)', 'Yes: B₁₂ is absorbed in the stomach', 'Yes, if she takes them with an antacid'], a: 0, c: P + 'intrinsic-factor',
        w: 'Intrinsic factor is needed to absorb B₁₂ in the ileum. After a gastrectomy, B₁₂ must be injected for the same reason.' },
      { q: 'On an H&E slide, how do you spot the cell she is losing?', o: ['Large and pink (acidophilic), with a central round nucleus', 'Small and clear, with granules at the base', 'Blue at the base, with granules at the top'], a: 0, c: H + 'parietal-oxyntic-cells',
        w: 'Parietal = pink. Small and clear with basal granules is enteroendocrine; a blue base is the chief cell.' },
      { q: 'Which change in her stomach is precancerous?', o: ['Chronic atrophic gastritis, and intestinal metaplasia', 'Chronic superficial gastritis', 'A hyperplastic polyp'], a: 0, c: T + 'superficial-gastritis-atrophic-gastritis',
        w: 'Atrophic gastritis and gastric atrophy are precancerous; superficial gastritis and hyperplastic polyps are not.' }
    ]
  });

  // connections across the subjects (for the mastery map): found when both ends are understood
  X.addLinks([
    [H + 'how-the-parietal-cell-makes-hcl', P + 'how-the-parietal-cell-makes-hcl', 'The same pump, seen by histology and physiology'],
    [P + 'the-three-stimulators-of-acid', F + 'h2-blockers-what-they-do', 'The H₂ receptor, and the drugs that block it'],
    [P + 'the-three-stimulators-of-acid', F + 'proton-pump-inhibitors-ppis', 'All three keys open the pump; PPIs lock it'],
    [P + 'the-brakes-on-acid', F + 'misoprostol-prostaglandin-e1', 'Prostaglandins brake acid; misoprostol is one'],
    [P + 'the-gastric-mucosal-barrier', T + 'pathogenesis-duodenal-versus-gastric-ulc', 'The tug of war, and what happens when attack wins'],
    [P + 'the-gastric-mucosal-barrier', F + 'peptic-ulcer-attack-versus-defence', 'Attack against defence, in both lectures'],
    [M + 'virulence-factors', T + 'causes-of-chronic-peptic-ulcer', 'How the bug damages, and the ulcers it causes'],
    [M + 'the-rapid-urease-test', F + 'treatment-of-h-pylori-eradication', 'Find it, then wipe it out'],
    [M + 'what-h-pylori-causes', T + 'chronic-gastritis-type-a-and-type-b', 'H. pylori is the B in type B gastritis'],
    [H + 'parietal-oxyntic-cells', T + 'chronic-gastritis-type-a-and-type-b', 'Type A destroys the parietal cells'],
    [H + 'parietal-oxyntic-cells', P + 'intrinsic-factor', 'Intrinsic factor, from the cell to the ileum'],
    [H + 'enteroendocrine-cells', P + 'the-three-stimulators-of-acid', 'G cells and gastrin'],
    [H + 'renewal-and-ulcers', T + 'pathogenesis-duodenal-versus-gastric-ulc', 'Ulcers, from both sides'],
    [A + 'the-arteries', T + 'complications-of-chronic-peptic-ulcer', 'The blood supply, and an ulcer’s bleeding'],
    [A + 'the-two-orifices', T + 'pyloric-stenosis', 'The true sphincter, and when it narrows'],
    [A + 'nerve-supply', P + 'the-three-phases', 'The vagus drives the cephalic phase'],
    [F + 'which-ulcer-drug-quick-choice', T + 'chronic-peptic-ulcer-definition-and-site', 'Picking the drug for the ulcer']
  ]);
})();
