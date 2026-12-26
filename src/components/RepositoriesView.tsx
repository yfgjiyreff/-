import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookPlus,
  Check,
  Copy,
  Globe,
  Link2,
  Loader2,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { REPO_SCHEMA_EXAMPLE } from '../lib/starterLibrary';
import type {
  CatalogBookItem,
  CustomRepository,
  NovelBook,
  NovelStyle,
} from '../types';

interface RepositoriesViewProps {
  repositories: CustomRepository[];
  onAddRepository: (repo: CustomRepository) => void;
  onToggleRepository: (id: string) => void;
  onDeleteRepository: (id: string) => void;
  onImportBook: (book: NovelBook, openImmediately?: boolean) => void;
}

type RepoTab = 'gutenberg' | 'url' | 'custom';

const TOPICS = [
  { value: '', label: 'الأكثر قراءة' },
  { value: 'fantasy', label: 'فانتازيا' },
  { value: 'science fiction', label: 'خيال علمي' },
  { value: 'adventure', label: 'مغامرة' },
  { value: 'mystery', label: 'غموض' },
  { value: 'horror', label: 'رعب' },
  { value: 'romance', label: 'رومانسية' },
];

export function RepositoriesView({
  repositories,
  onAddRepository,
  onToggleRepository,
  onDeleteRepository,
  onImportBook,
}: RepositoriesViewProps) {
  const [subTab, setSubTab] = useState<RepoTab>('gutenberg');

  // Gutendex live catalog state
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('');
  const [catalogItems, setCatalogItems] = useState<CatalogBookItem[]>([]);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [importingCatalogId, setImportingCatalogId] = useState<string | null>(null);

  // Web URL chapter reader state
  const [chapterUrl, setChapterUrl] = useState('');
  const [urlBookTitle, setUrlBookTitle] = useState('');
  const [urlStyle, setUrlStyle] = useState<NovelStyle>('xianxia');
  const [isFetchingUrl, setIsFetchingUrl] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [fetchedChapter, setFetchedChapter] = useState<{
    url: string;
    title: string;
    content: string;
    paragraphs: string[];
    nextUrl?: string;
    prevUrl?: string;
  } | null>(null);

  // Custom JSON repository manager state
  const [repoUrl, setRepoUrl] = useState('');
  const [isAddingRepo, setIsAddingRepo] = useState(false);
  const [repoError, setRepoError] = useState<string | null>(null);
  const [copiedSchema, setCopiedSchema] = useState(false);

  const loadCatalog = async (searchQuery: string, selectedTopic: string) => {
    setIsLoadingCatalog(true);
    setCatalogError(null);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      if (selectedTopic) params.set('topic', selectedTopic);
      const res = await fetch(`/api/sources/catalog?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setCatalogError(data?.error || 'تعذّر تحميل الكتالوج.');
        return;
      }
      setCatalogItems(Array.isArray(data?.items) ? data.items : []);
    } catch {
      setCatalogError('تعذّر الاتصال بمستودع الكتب المفتوح.');
    } finally {
      setIsLoadingCatalog(false);
    }
  };

  useEffect(() => {
    if (subTab === 'gutenberg' && catalogItems.length === 0 && !isLoadingCatalog) {
      loadCatalog('', '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subTab]);

  const handleImportCatalogBook = async (item: CatalogBookItem) => {
    if (!item.textUrl) {
      setCatalogError('هذا الكتاب لا يحتوي على نسخة نصية مباشرة للاستيراد.');
      return;
    }
    setImportingCatalogId(item.id);
    setCatalogError(null);
    try {
      const res = await fetch('/api/sources/fetch-url', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Midad-Client': 'studio',
        },
        body: JSON.stringify({ url: item.textUrl }),
      });
      const data = await res.json();
      if (!res.ok || !data?.content) {
        setCatalogError(data?.error || 'تعذّر جلب محتوى الكتاب.');
        return;
      }

      const book: NovelBook = {
        id: `gutenberg-${item.id}`,
        title: item.title,
        author: item.author,
        sourceName: 'Project Gutenberg',
        sourceType: 'gutendex',
        coverUrl: item.coverUrl || undefined,
        style:
          topic === 'science fiction' || topic === 'fantasy'
            ? 'dark_fantasy'
            : topic === 'horror'
              ? 'mystery_horror'
              : topic === 'romance'
                ? 'royal_romance'
                : 'modern_web',
        sourceLang: (item.languages[0] as NovelBook['sourceLang']) || 'en',
        chapters: [
          {
            id: `g-${item.id}-ch1`,
            title: 'بداية الكتاب (مستورد)',
            content: data.content,
            sourceUrl: item.textUrl,
          },
        ],
        lastChapterIndex: 0,
        updatedAt: new Date().toISOString(),
      };
      onImportBook(book, true);
    } catch {
      setCatalogError('حدث خطأ أثناء تحميل الكتاب من المستودع.');
    } finally {
      setImportingCatalogId(null);
    }
  };

  const handleFetchChapterUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chapterUrl.trim() || isFetchingUrl) return;
    setIsFetchingUrl(true);
    setUrlError(null);
    setFetchedChapter(null);
    try {
      const res = await fetch('/api/sources/fetch-url', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Midad-Client': 'studio',
        },
        body: JSON.stringify({ url: chapterUrl.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setUrlError(data?.error || 'تعذّر استخراج الفصل من الرابط.');
        return;
      }
      setFetchedChapter(data);
    } catch {
      setUrlError('تعذّر الاتصال بالخادم لجلب الرابط.');
    } finally {
      setIsFetchingUrl(false);
    }
  };

  const handleSaveFetchedChapter = () => {
    if (!fetchedChapter) return;
    let hostname = 'الويب';
    try {
      hostname = new URL(fetchedChapter.url).hostname.replace(/^www\./, '');
    } catch {
      // Keep default
    }
    const book: NovelBook = {
      id: `web-${Date.now()}`,
      title: urlBookTitle.trim() || fetchedChapter.title || 'رواية من رابط ويب',
      author: hostname,
      sourceName: hostname,
      sourceType: 'web',
      style: urlStyle,
      sourceLang: 'auto',
      chapters: [
        {
          id: `web-ch-${Date.now()}`,
          title: fetchedChapter.title || 'الفصل الأول',
          content: fetchedChapter.content,
          sourceUrl: fetchedChapter.url,
          nextUrl: fetchedChapter.nextUrl,
          prevUrl: fetchedChapter.prevUrl,
        },
      ],
      lastChapterIndex: 0,
      updatedAt: new Date().toISOString(),
    };
    onImportBook(book, true);
  };

  const handleAddCustomRepo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoUrl.trim() || isAddingRepo) return;
    setIsAddingRepo(true);
    setRepoError(null);
    try {
      const res = await fetch('/api/sources/fetch-repo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Midad-Client': 'studio',
        },
        body: JSON.stringify({ url: repoUrl.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRepoError(data?.error || 'تعذّر إضافة المستودع.');
        return;
      }
      const newRepo: CustomRepository = {
        id: `repo-${Date.now()}`,
        name: data.name,
        url: repoUrl.trim(),
        description: data.description || 'مستودع JSON خارجي مضاف يدوياً',
        enabled: true,
        bookCount: Array.isArray(data.books) ? data.books.length : 0,
        addedAt: new Date().toISOString(),
        books: data.books,
      };
      onAddRepository(newRepo);
      setRepoUrl('');
    } catch {
      setRepoError('تعذّر جلب ملف المستودع.');
    } finally {
      setIsAddingRepo(false);
    }
  };

  const handleImportRepoBook = (
    repo: CustomRepository,
    bookData: NonNullable<CustomRepository['books']>[number]
  ) => {
    const validChapters = bookData.chapters
      .filter((ch) => Boolean(ch.content || ch.url))
      .map((ch, idx) => ({
        id: `rb-${bookData.id}-ch-${idx + 1}`,
        title: ch.title || `الفصل ${idx + 1}`,
        content: ch.content || '',
        sourceUrl: ch.url,
      }));
    if (validChapters.length === 0) return;

    const book: NovelBook = {
      id: `repo-${repo.id}-${bookData.id}`,
      title: bookData.title,
      author: bookData.author,
      sourceName: repo.name,
      sourceType: 'repo',
      summary: bookData.summary,
      style: bookData.style || 'xianxia',
      sourceLang: (bookData.language as NovelBook['sourceLang']) || 'auto',
      chapters: validChapters,
      lastChapterIndex: 0,
      updatedAt: new Date().toISOString(),
    };
    onImportBook(book, true);
  };

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-4 py-5 sm:px-8 sm:py-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            مستودعات الروايات والمصادر
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            تصفّح الكتب المفتوحة عالمياً، اجلب فصول الويب بأمان، أو أضف مستودعات JSON خاصة بك.
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800/80">
          {(
            [
              ['gutenberg', 'كلاسيكيات العالم'],
              ['url', 'قارئ الروابط'],
              ['custom', 'المستودعات المخصصة'],
            ] as Array<[RepoTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                subTab === id
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab 1: Live Gutenberg / Gutendex Public Domain Repository */}
      {subTab === 'gutenberg' && (
        <section className="flex flex-col gap-5">
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111822]">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadCatalog(query, topic);
              }}
              className="flex flex-wrap gap-2.5"
            >
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="ابحث باسم رواية أو مؤلف (مثال: Dracula, Verne, Alice)..."
                  className="min-h-[44px] w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-9 pl-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <button
                type="submit"
                disabled={isLoadingCatalog}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-slate-900 px-5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0 dark:bg-amber-600 dark:text-slate-950 dark:hover:bg-amber-500"
              >
                {isLoadingCatalog ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                <span>بحث</span>
              </button>
            </form>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {TOPICS.map((t) => (
                <button
                  key={t.value || 'all'}
                  type="button"
                  onClick={() => {
                    setTopic(t.value);
                    loadCatalog(query, t.value);
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    topic === t.value
                      ? 'bg-slate-900 text-white dark:bg-amber-600 dark:text-slate-950'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {catalogError && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{catalogError}</span>
            </div>
          )}

          {isLoadingCatalog ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-36 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111822]"
                />
              ))}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {catalogItems.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111822]"
                >
                  <div className="flex items-start gap-3.5">
                    {item.coverUrl ? (
                      <img
                        src={item.coverUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="h-24 w-16 shrink-0 rounded-md object-cover bg-slate-100 dark:bg-slate-800"
                      />
                    ) : (
                      <div className="flex h-24 w-16 shrink-0 items-center justify-center rounded-md bg-slate-900 text-amber-300">
                        <Globe className="h-5 w-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900 dark:text-slate-100" dir="auto">
                        {item.title}
                      </h3>
                      <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400" dir="auto">
                        {item.author}
                      </p>
                      <p className="mt-1.5 text-[11px] text-slate-400 tabular-nums">
                        {item.languages.join(' / ').toUpperCase()} · {item.downloadCount.toLocaleString('en-US')} تحميل
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleImportCatalogBook(item)}
                    disabled={importingCatalogId === item.id || !item.textUrl}
                    className="mt-4 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    {importingCatalogId === item.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <BookPlus className="h-3.5 w-3.5" />
                    )}
                    <span>إضافة للمكتبة وقراءتها</span>
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Tab 2: Safe Web URL Chapter Extractor */}
      {subTab === 'url' && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#111822]">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              جلب فصل مباشر من رابط ويب
            </h3>
            <p className="mt-1 text-xs leading-6 text-slate-500 dark:text-slate-400">
              الصق رابط أي فصل رواية مفتوح على الويب؛ يستخلص أغيلاس النص النظيف فقط ويكتشف تلقائياً رابط الفصل التالي والسابق إن وُجد.
            </p>
          </div>

          <form onSubmit={handleFetchChapterUrl} className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-6">
              <Link2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                dir="ltr"
                type="url"
                required
                value={chapterUrl}
                onChange={(e) => setChapterUrl(e.target.value)}
                placeholder="https://example.com/novel/chapter-1"
                className="min-h-[44px] w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-9 pl-3 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
            <input
              type="text"
              value={urlBookTitle}
              onChange={(e) => setUrlBookTitle(e.target.value)}
              placeholder="اسم الرواية في مكتبتك (اختياري)"
              className="min-h-[44px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none md:col-span-3 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <select
              aria-label="أسلوب الترجمة"
              value={urlStyle}
              onChange={(e) => setUrlStyle(e.target.value as NovelStyle)}
              className="min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 md:col-span-1 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="xianxia">شيانشيا</option>
              <option value="dark_fantasy">فانتازيا</option>
              <option value="litrpg">نظام</option>
              <option value="modern_web">عصري</option>
            </select>
            <button
              type="submit"
              disabled={isFetchingUrl || !chapterUrl.trim()}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-45 md:col-span-2 dark:bg-amber-600 dark:text-slate-950 dark:hover:bg-amber-500"
            >
              {isFetchingUrl && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>جلب الفصل</span>
            </button>
          </form>

          {urlError && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{urlError}</span>
            </div>
          )}

          {fetchedChapter && (
            <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100" dir="auto">
                    {fetchedChapter.title}
                  </h4>
                  <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    {fetchedChapter.paragraphs.length} فقرة مستخلصة
                    {fetchedChapter.nextUrl ? ' · تم اكتشاف رابط الفصل التالي تلقائياً' : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSaveFetchedChapter}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-500"
                >
                  <BookPlus className="h-4 w-4" />
                  <span>حفظ وفتح في القارئ</span>
                </button>
              </div>
              <p
                dir="auto"
                className="mt-4 line-clamp-6 whitespace-pre-wrap text-xs leading-7 text-slate-600 dark:text-slate-300"
              >
                {fetchedChapter.content}
              </p>
            </div>
          )}
        </section>
      )}

      {/* Tab 3: Custom JSON Repositories Manager */}
      {subTab === 'custom' && (
        <div className="flex flex-col gap-6">
          <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111822]">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              إضافة مستودع روايات JSON مخصص
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              أضف رابط ملف JSON لفهرس رواياتك أو مستودع مجتمع مفتوح ليظهر داخل أغيلاس مع دعم التحديث والاستيراد السريع.
            </p>
            <form onSubmit={handleAddCustomRepo} className="mt-3 flex flex-wrap gap-2.5">
              <input
                dir="ltr"
                type="url"
                required
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://raw.githubusercontent.com/user/repo/main/index.json"
                className="min-h-[44px] min-w-[240px] flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                disabled={isAddingRepo || !repoUrl.trim()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-slate-900 px-5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-45 dark:bg-amber-600 dark:text-slate-950 dark:hover:bg-amber-500"
              >
                {isAddingRepo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                <span>إضافة مستودع</span>
              </button>
            </form>
            {repoError && (
              <p className="mt-3 text-xs text-red-600 dark:text-red-400">{repoError}</p>
            )}
          </section>

          {/* Installed Repositories */}
          <div className="space-y-4">
            {repositories.map((repo) => (
              <section
                key={repo.id}
                className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111822]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {repo.name}
                    </h4>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {repo.description} · {repo.books?.length || repo.bookCount || 0} رواية
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleRepository(repo.id)}
                      className={`rounded-md border px-3 py-1.5 text-xs font-medium ${
                        repo.enabled
                          ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300'
                          : 'border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400'
                      }`}
                    >
                      {repo.enabled ? 'مفعّل' : 'متوقف'}
                    </button>
                    {!repo.url.startsWith('builtin://') && (
                      <button
                        type="button"
                        onClick={() => onDeleteRepository(repo.id)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        aria-label={`حذف ${repo.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {repo.enabled && repo.books && repo.books.length > 0 && (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {repo.books.map((book) => (
                      <div
                        key={book.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                      >
                        <div>
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100" dir="auto">
                            {book.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {book.author} · {book.chapters.length} فصل
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleImportRepoBook(repo, book)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <BookPlus className="h-3.5 w-3.5" />
                          <span>إضافة للمكتبة</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            ))}
          </div>

          {/* Schema Helper */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111822]">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                صيغة ملف المستودع (JSON Schema لإنشاء مستودعك الخاص)
              </h4>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(REPO_SCHEMA_EXAMPLE);
                    setCopiedSchema(true);
                    setTimeout(() => setCopiedSchema(false), 1800);
                  } catch {
                    // ignore
                  }
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 hover:underline dark:text-amber-400"
              >
                {copiedSchema ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedSchema ? 'نُسخ' : 'نسخ القالب'}</span>
              </button>
            </div>
            <pre
              dir="ltr"
              className="midad-scroll overflow-x-auto rounded-lg bg-slate-950 p-4 font-mono text-xs leading-6 text-slate-200"
            >
              {REPO_SCHEMA_EXAMPLE}
            </pre>
          </section>
        </div>
      )}
    </div>
  );
}
