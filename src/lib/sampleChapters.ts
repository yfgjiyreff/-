import type { GlossaryEntry, NovelStyle, SourceLanguage } from '../types';

export interface SampleChapter {
  id: string;
  title: string;
  style: NovelStyle;
  sourceLang: SourceLanguage;
  text: string;
  glossary: Omit<GlossaryEntry, 'id'>[];
}

export const STARTER_GLOSSARY: GlossaryEntry[] = [
  {
    id: 'g-1',
    source: 'Lin Feng',
    target: 'لين فينغ',
    category: 'شخصية',
    gender: 'مذكر',
    note: 'بطل الرواية، سليل سيف الشفق',
  },
  {
    id: 'g-2',
    source: 'Azure Cloud Sect',
    target: 'طائفة الغمام اللازوردي',
    category: 'طائفة',
    gender: 'مؤنث',
    note: 'إحدى الطوائف الخمس العظمى في الإقليم الشرقي',
  },
  {
    id: 'g-3',
    source: 'Nascent Soul',
    target: 'الروح الوليدة',
    category: 'رتبة',
    gender: 'مؤنث',
    note: 'المرحلة الرابعة في درب الصقل السماوي',
  },
  {
    id: 'g-4',
    source: 'Sword Intent',
    target: 'عزم السيف',
    category: 'مهارة',
    gender: 'مذكر',
    note: 'تجسيد روحي لإرادة السياف في القتال',
  },
  {
    id: 'g-5',
    source: 'Shadow Sovereign',
    target: 'سيّد الظلال',
    category: 'رتبة',
    gender: 'مذكر',
    note: 'لقب قديم يُرعب فيالق الهاوية',
  },
];

export const SAMPLE_CHAPTERS: SampleChapter[] = [
  {
    id: 'sample-xianxia',
    title: 'نموذج شيانشيا',
    style: 'xianxia',
    sourceLang: 'en',
    text: `Rain hammered against the crumbling jade steps of the Azure Cloud Sect. Standing alone at the peak, Lin Feng did not blink as seven elders drew their flying swords, their killing intent freezing the very mist between them.

"Hand over the broken scroll, boy, and we may spare your Nascent Soul to reincarnate as a beggar," the First Elder sneered, thunder crackling around his silver sleeves.

Lin Feng exhaled slowly. A faint, razor-thin ripple of Sword Intent unfolded beneath his worn straw sandals, parting the storm overhead in a clean line of silence.

"You speak of mercy," he said quietly, lifting his rusted blade, "while standing on the bones of those who believed you."

For three breaths, nobody dared move. Then the sky tore open.`,
    glossary: [
      { source: 'Lin Feng', target: 'لين فينغ', category: 'شخصية', gender: 'مذكر' },
      { source: 'Azure Cloud Sect', target: 'طائفة الغمام اللازوردي', category: 'طائفة', gender: 'مؤنث' },
      { source: 'Nascent Soul', target: 'الروح الوليدة', category: 'رتبة', gender: 'مؤنث' },
      { source: 'Sword Intent', target: 'عزم السيف', category: 'مهارة', gender: 'مذكر' },
    ],
  },
  {
    id: 'sample-litrpg',
    title: 'نموذج نظام (LitRPG)',
    style: 'litrpg',
    sourceLang: 'en',
    text: `The obsidian gate shivered, and a cold chime echoed inside Kael's skull—the kind of sound that only played right before a floor boss woke up.

[Warning: Unauthorized Challenger Detected.]
[Zone: Sanctum of the Ashen Bell — Floor 44]
[Hidden Quest Triggered: Silence the Keeper before midnight.]

"Of course it's a timed quest," Kael muttered, tightening the strap of his cracked buckler while three ghostly spears materialized out of the darkness behind him.

[Skill Activated: Iron Horizon (Rank B) — Damage Taken Reduced by 35% for 6 seconds.]

If he missed a single parry now, there wouldn't be enough ashes left to fill a teacup.`,
    glossary: [
      { source: 'Kael', target: 'كايل', category: 'شخصية', gender: 'مذكر' },
      { source: 'Sanctum of the Ashen Bell', target: 'محراب الجرس الرمادي', category: 'مكان', gender: 'مذكر' },
      { source: 'Iron Horizon', target: 'الأفق الحديدي', category: 'مهارة', gender: 'مذكر' },
    ],
  },
  {
    id: 'sample-dark',
    title: 'نموذج فانتازيا مظلمة',
    style: 'dark_fantasy',
    sourceLang: 'en',
    text: `Beneath the drowned cathedral, candles refused to burn upright. Every flame leaned northward, bowing toward the iron sarcophagus where the Shadow Sovereign had slept since the first eclipse.

Mira pressed her palm to the wet stone, counting the heartbeats that did not belong to her own chest.

"Do not read the epitaph aloud," whispered the blind priest behind her, his knuckles white around a silver censer. "Some names are doors. Once spoken, they remember how to open."`,
    glossary: [
      { source: 'Shadow Sovereign', target: 'سيّد الظلال', category: 'رتبة', gender: 'مذكر' },
      { source: 'Mira', target: 'ميرا', category: 'شخصية', gender: 'مؤنث' },
    ],
  },
];
