export type NovelStyle =
  | 'xianxia'
  | 'dark_fantasy'
  | 'litrpg'
  | 'royal_romance'
  | 'mystery_horror'
  | 'modern_web';

export type ArabicRegister = 'epic_classical' | 'literary_balanced' | 'accessible_modern';
export type TashkeelLevel = 'none' | 'light' | 'literary';
export type QuoteStyle = 'guillemets' | 'double';
export type TranslationMode = 'translate' | 'polish';
export type ThinkingLevel = 'minimal' | 'low' | 'medium' | 'high';
export type SourceLanguage = 'auto' | 'en' | 'zh' | 'ko' | 'ja' | 'other';

export type GlossaryCategory = 'شخصية' | 'طائفة' | 'رتبة' | 'مهارة' | 'أداة' | 'مكان' | 'مصطلح';
export type GlossaryGender = 'مذكر' | 'مؤنث' | 'غير محدد';

export interface GlossaryEntry {
  id: string;
  source: string;
  target: string;
  category: GlossaryCategory;
  gender: GlossaryGender;
  note?: string;
}

export interface TranslationSettings {
  mode: TranslationMode;
  sourceLang: SourceLanguage;
  style: NovelStyle;
  register: ArabicRegister;
  tashkeel: TashkeelLevel;
  quoteStyle: QuoteStyle;
  thinkingLevel: ThinkingLevel;
  includeNotes: boolean;
  preserveSystemTags: boolean;
  customRules: string;
}

export interface HistoryRecord {
  id: string;
  title: string;
  createdAt: string;
  mode: TranslationMode;
  style: NovelStyle;
  register: ArabicRegister;
  sourceText: string;
  translatedText: string;
  notes: string[];
  sourceWords: number;
  targetWords: number;
  durationMs: number;
}

export interface HealthInfo {
  ok: boolean;
  externalAuthConfigured: boolean;
  geminiConfigured: boolean;
  limits: {
    maxTextChars: number;
    maxContextChars: number;
    maxGlossaryItems: number;
  };
}

export type ActiveTab = 'library' | 'updates' | 'history' | 'browse' | 'more';
export type StudioSubTab = 'workbench' | 'glossary' | 'history';
export type MoreSubView =
  | 'none'
  | 'glossary'
  | 'bookmarks'
  | 'appearance'
  | 'categories';

export type AppAccent = 'midnight' | 'emerald' | 'gold' | 'lavender' | 'crimson';
export type AppThemeMode = 'dark' | 'light' | 'system';

export type BookCategory = string;
export type BookStatus = 'ongoing' | 'completed';

export interface CustomCategory {
  id: string;
  name: string;
  color: string;
}

export type LibraryDisplayMode = 'grid' | 'compact' | 'list';
export type LibrarySortMode = 'recent' | 'title' | 'unread' | 'chapters';

export interface LibraryPrefs {
  displayMode: LibraryDisplayMode;
  columns: number;
  sortBy: LibrarySortMode;
  sortDesc: boolean;
  filterUnreadOnly: boolean;
  filterTranslatedOnly: boolean;
  showUnreadBadge: boolean;
  showTranslatedBadge: boolean;
}

export interface ReadingHistoryEntry {
  id: string;
  bookId: string;
  bookTitle: string;
  coverUrl?: string;
  chapterIndex: number;
  chapterTitle: string;
  readAt: string;
}

export interface BookBookmark {
  id: string;
  chapterIndex: number;
  chapterTitle: string;
  note: string;
  createdAt: string;
}

export type ReaderTheme = 'light' | 'sepia' | 'slate' | 'oled' | 'mint' | 'custom';
export type ReaderFont = 'amiri' | 'readex' | 'custom';
export type ReaderTextAlign = 'right' | 'justify' | 'center' | 'left';
export type ReaderMode = 'continuous' | 'paged';

export interface ReaderPrefs {
  theme: ReaderTheme;
  customBg?: string;
  customText?: string;
  customHighlight?: string;
  font: ReaderFont;
  customFontName?: string;
  customFontDataUrl?: string;
  fontSize: number;
  fontWeight?: number;
  lineHeight: number;
  paragraphSpacing?: number;
  letterSpacing?: number;
  readingMode?: ReaderMode;
  showTranslated: boolean;
  bilingualMode?: boolean;
  textAlign?: ReaderTextAlign;
  paddingX?: number;
  paddingY?: number;
  tapZones?: boolean;
  keepScreenOn?: boolean;
  volumeKeyNav?: boolean;
  showFloatingTranslate?: boolean;
  autoScrollSpeed?: number;
  autoPrefetch: boolean;
  ttsRate: number;
  ttsPitch?: number;
  ttsAutoNext?: boolean;
}

export interface NovelChapter {
  id: string;
  title: string;
  content: string;
  translatedContent?: string;
  translatedAt?: string;
  sourceUrl?: string;
  nextUrl?: string;
  prevUrl?: string;
}

export interface NovelBook {
  id: string;
  title: string;
  author: string;
  sourceName: string;
  sourceType: 'starter' | 'epub' | 'txt' | 'gutendex' | 'web' | 'repo';
  coverUrl?: string;
  summary?: string;
  style: NovelStyle;
  sourceLang: SourceLanguage;
  category?: BookCategory;
  status?: BookStatus;
  favorite?: boolean;
  readChapters?: number[];
  bookmarks?: BookBookmark[];
  chapters: NovelChapter[];
  lastChapterIndex: number;
  updatedAt: string;
  recap?: string;
}

export interface CustomRepository {
  id: string;
  name: string;
  url: string;
  description: string;
  enabled: boolean;
  bookCount?: number;
  addedAt: string;
  books?: Array<{
    id: string;
    title: string;
    author: string;
    summary?: string;
    language?: string;
    style: NovelStyle;
    chapters: Array<{ title: string; url?: string; content?: string }>;
  }>;
}

export interface CatalogBookItem {
  id: string;
  title: string;
  author: string;
  subjects: string[];
  languages: string[];
  downloadCount: number;
  coverUrl: string;
  textUrl: string;
  epubUrl: string;
}

export interface UsageStats {
  date: string;
  chaptersTranslated: number;
  wordsTranslated: number;
}

export const STYLE_OPTIONS: Array<{ value: NovelStyle; label: string; description: string }> = [
  {
    value: 'xianxia',
    label: 'زراعة وفنون قتالية (شيانشيا)',
    description: 'نثر فصيح مهيب لطوائف الصقل ومعارك التشي والداو',
  },
  {
    value: 'dark_fantasy',
    label: 'فانتازيا مظلمة وملحمية',
    description: 'إيقاع رصين وظلال قوطية لعوالم الفرسان والآلهة الساقطة',
  },
  {
    value: 'litrpg',
    label: 'أكشن ونظام (LitRPG)',
    description: 'قتال سريع وإشعارات نظام ومهارات منظّمة وحاسمة',
  },
  {
    value: 'royal_romance',
    label: 'دراما وقصور نبلاء',
    description: 'لغة أرستقراطية أنيقة تحفظ التلميحات والمشاعر الخفية',
  },
  {
    value: 'mystery_horror',
    label: 'غموض ورعب كوني',
    description: 'توتر مكتوم وتصوير حسي دقيق يثير الريبة',
  },
  {
    value: 'modern_web',
    label: 'رواية ويب عصرية',
    description: 'فصحى حديثة رشيقة وحوارات نابضة بالحياة',
  },
];

export const REGISTER_OPTIONS: Array<{ value: ArabicRegister; label: string }> = [
  { value: 'epic_classical', label: 'فصحى ملحمية جزلة' },
  { value: 'literary_balanced', label: 'فصحى أدبية متوازنة' },
  { value: 'accessible_modern', label: 'فصحى عصرية سلسلة' },
];

export const TASHKEEL_OPTIONS: Array<{ value: TashkeelLevel; label: string }> = [
  { value: 'none', label: 'بدون تشكيل' },
  { value: 'light', label: 'تشكيل وظيفي خفيف' },
  { value: 'literary', label: 'تشكيل أدبي منتقى' },
];

export const SOURCE_LANG_OPTIONS: Array<{ value: SourceLanguage; label: string }> = [
  { value: 'auto', label: 'تلقائي' },
  { value: 'en', label: 'الإنجليزية' },
  { value: 'zh', label: 'الصينية' },
  { value: 'ko', label: 'الكورية' },
  { value: 'ja', label: 'اليابانية' },
  { value: 'other', label: 'أخرى' },
];

export const THINKING_OPTIONS: Array<{ value: ThinkingLevel; label: string; hint: string }> = [
  { value: 'minimal', label: 'خاطف', hint: 'أسرع زمن استجابة للمسودات' },
  { value: 'low', label: 'سريع', hint: 'ممتاز للفصول اليومية' },
  { value: 'medium', label: 'متوازن', hint: 'أفضل جودة وأداء أدبي' },
  { value: 'high', label: 'عميق', hint: 'للمعارك والذروات الملحمية' },
];

export const GLOSSARY_CATEGORIES: GlossaryCategory[] = [
  'شخصية',
  'طائفة',
  'رتبة',
  'مهارة',
  'أداة',
  'مكان',
  'مصطلح',
];

export function getStyleLabel(value: NovelStyle): string {
  return STYLE_OPTIONS.find((item) => item.value === value)?.label ?? value;
}

export function getRegisterLabel(value: ArabicRegister): string {
  return REGISTER_OPTIONS.find((item) => item.value === value)?.label ?? value;
}
