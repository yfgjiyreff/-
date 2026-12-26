import type { CustomRepository, NovelBook } from '../types';

export const STARTER_LIBRARY: NovelBook[] = [
  {
    id: 'aghilas-starter-cloud-blade',
    title: 'صدى سيف الغمام',
    author: 'نموذج قراءة أغيلاس',
    sourceName: 'مكتبة أغيلاس الافتتاحية',
    sourceType: 'starter',
    summary: 'رواية شيانشيا تجريبية من 3 فصول لاختبار القراءة المريحة، البث المباشر، الترجمة الاستباقية، ومعاينة الأصل بلمسة واحدة.',
    style: 'xianxia',
    sourceLang: 'en',
    category: 'reading',
    status: 'ongoing',
    favorite: true,
    readChapters: [],
    bookmarks: [],
    lastChapterIndex: 0,
    updatedAt: new Date().toISOString(),
    chapters: [
      {
        id: 'cb-ch-1',
        title: 'Chapter 1: Rain Over Jade Steps',
        content: `Rain hammered against the crumbling jade steps of the Azure Cloud Sect. Standing alone at the peak, Lin Feng did not blink as seven elders drew their flying swords, their killing intent freezing the very mist between them.

"Hand over the broken scroll, boy, and we may spare your Nascent Soul to reincarnate as a beggar," the First Elder sneered, thunder crackling around his silver sleeves.

Lin Feng exhaled slowly. A faint, razor-thin ripple of Sword Intent unfolded beneath his worn straw sandals, parting the storm overhead in a clean line of silence.

"You speak of mercy," he said quietly, lifting his rusted blade, "while standing on the bones of those who believed you."

For three breaths, nobody dared move. Then the sky tore open.`,
      },
      {
        id: 'cb-ch-2',
        title: 'Chapter 2: The Quiet Bell',
        content: `When the lightning faded, only the First Elder's shattered jade pendant still spun upon the wet stone. Every disciple below the courtyard fell to one knee, unable to tell whether the trembling in their chests belonged to fear or awe.

Lin Feng sheathed his rusted sword before a single drop of blood could touch its edge. Far beneath the northern clouds, an ancient bronze bell nobody had heard for four centuries struck once.

[Warning: Seal of the Eastern Ridge Weakened.]
[Current Realm Detected: Nascent Soul — Early Stage.]

"Three hundred years you guarded a door that was never meant to stay locked," Lin Feng murmured, turning toward the descending mist. "Tonight, let them see what sleeps behind it."`,
      },
      {
        id: 'cb-ch-3',
        title: 'Chapter 3: Beneath the First Eclipse',
        content: `The road out of the mountain smelled of burnt cedar and iron rain. At the bottom bridge, a blind lantern-keeper waited beside an unlit boat, tapping his bamboo staff softly against the planks.

"You left the summit louder than your master used to," the old man chuckled, raising a cloudy gaze toward the young swordsman.

"Master liked quiet endings," Lin Feng replied, stepping onto the boat. "I prefer honest ones."

Without another word, the lantern-keeper struck a spark against the wood. Blue fire spilled across the dark river, lighting the path straight toward the Shadow Sovereign's drowned citadel.`,
      },
    ],
  },
];

export const REPO_SCHEMA_EXAMPLE = `{
  "name": "مستودع رواياتي",
  "description": "فهرس روايات الويب الخاص بي لقراءته داخل تطبيق أغيلاس",
  "version": "1.0",
  "books": [
    {
      "id": "my-novel-1",
      "title": "Chronicles of the Atlas Peak",
      "author": "Author Name",
      "summary": "ملخص قصير للرواية...",
      "language": "en",
      "style": "xianxia",
      "chapters": [
        {
          "title": "Chapter 1: Awakening",
          "url": "https://example.com/novel/chapter-1"
        }
      ]
    }
  ]
}`;

export const STARTER_REPOSITORIES: CustomRepository[] = [
  {
    id: 'repo-open-anthology',
    name: 'مختارات أغيلاس المفتوحة (تجريبي)',
    url: 'builtin://aghilas-anthology',
    description: 'مجموعة فصول قصيرة من أنماط الفانتازيا المظلمة والنظام LitRPG لاختبار الاستيراد السريع.',
    enabled: true,
    bookCount: 2,
    addedAt: new Date().toISOString(),
    books: [
      {
        id: 'anthology-litrpg',
        title: 'Sanctum of the Ashen Bell',
        author: 'Aghilas Open Pack',
        summary: 'قصة أكشن ونظام (LitRPG) لاختبار حفظ إشعارات النظام والأرقام أثناء القراءة والترجمة.',
        language: 'en',
        style: 'litrpg',
        chapters: [
          {
            title: 'Chapter 1: Floor 44',
            content: `The obsidian gate shivered, and a cold chime echoed inside Kael's skull—the kind of sound that only played right before a floor boss woke up.

[Warning: Unauthorized Challenger Detected.]
[Zone: Sanctum of the Ashen Bell — Floor 44]
[Hidden Quest Triggered: Silence the Keeper before midnight.]

"Of course it's a timed quest," Kael muttered, tightening the strap of his cracked buckler while three ghostly spears materialized out of the darkness behind him.

[Skill Activated: Iron Horizon (Rank B) — Damage Taken Reduced by 35% for 6 seconds.]

If he missed a single parry now, there wouldn't be enough ashes left to fill a teacup.`,
          },
        ],
      },
      {
        id: 'anthology-dark',
        title: 'The Drowned Cathedral',
        author: 'Aghilas Open Pack',
        summary: 'مقطع فانتازيا مظلمة قوطية مشحون بالرهبة لاختبار النبرة العميقة والتشكيل الأدبي.',
        language: 'en',
        style: 'dark_fantasy',
        chapters: [
          {
            title: 'Chapter 1: Names Are Doors',
            content: `Beneath the drowned cathedral, candles refused to burn upright. Every flame leaned northward, bowing toward the iron sarcophagus where the Shadow Sovereign had slept since the first eclipse.

Mira pressed her palm to the wet stone, counting the heartbeats that did not belong to her own chest.

"Do not read the epitaph aloud," whispered the blind priest behind her, his knuckles white around a silver censer. "Some names are doors. Once spoken, they remember how to open."`,
          },
        ],
      },
    ],
  },
];
