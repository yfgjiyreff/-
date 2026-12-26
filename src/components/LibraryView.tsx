import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  FileUp,
  Filter,
  FolderCog,
  Globe,
  Loader2,
  MoreVertical,
  Search,
  X,
} from 'lucide-react';
import { importEpubFile, importTextFile } from '../lib/epubTools';
import { getStyleLabel } from '../types';
import type {
  BookCategory,
  CustomCategory,
  LibraryDisplayMode,
  LibraryPrefs,
  LibrarySortMode,
  NovelBook,
} from '../types';

interface LibraryViewProps {
  books: NovelBook[];
  categories: CustomCategory[];
  prefs: LibraryPrefs;
  onUpdatePrefs: (patch: Partial<LibraryPrefs>) => void;
  translatedOnlyMode: boolean;
  onOpenBookDetail: (bookId: string) => void;
  onContinueBook: (bookId: string, chapterIndex: number) => void;
  onAddBook: (book: NovelBook) => void;
  onGoToBrowse: () => void;
  onOpenCategories?: () => void;
}

type CategoryFilter = 'all' | BookCategory | 'favorites';

const SORT_LABELS: Record<LibrarySortMode, string> = {
  recent: 'آخر قراءة',
  title: 'الأبجدية',
  unread: 'غير المقروءة',
  chapters: 'عدد الفصول',
};

export function LibraryView({
  books,
  categories,
  prefs,
  onUpdatePrefs,
  translatedOnlyMode,
  onOpenBookDetail,
  onContinueBook,
  onAddBook,
  onGoToBrowse,
  onOpenCategories,
}: LibraryViewProps) {
  const categoryTabs = useMemo<Array<{ id: CategoryFilter; label: string; color?: string }>>(
    () => [
      { id: 'all', label: 'الكل' },
      ...categories.map((c) => ({ id: c.id, label: c.name, color: c.color })),
      { id: 'favorites', label: 'المفضلة' },
    ],
    [categories]
  );
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [showFilterSheet, setShowFilterSheet] = useState(false);
  const [sheetTab, setSheetTab] = useState<'filter' | 'sort' | 'display'>('filter');
  const [showOverflow, setShowOverflow] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [failedCovers, setFailedCovers] = useState<Record<string, boolean>>({});

  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = books.filter((b) => {
      const cat = b.category || 'reading';
      if (category === 'favorites' && !b.favorite) return false;
      if (category !== 'all' && category !== 'favorites' && cat !== category) return false;
      const unreadCount = Math.max(0, b.chapters.length - (b.readChapters?.length || 0));
      const translatedCount = b.chapters.filter((ch) => Boolean(ch.translatedContent?.trim())).length;
      if (prefs.filterUnreadOnly && unreadCount === 0) return false;
      if ((prefs.filterTranslatedOnly || translatedOnlyMode) && translatedCount === 0) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.sourceName.toLowerCase().includes(q)
      );
    });

    const sorted = [...list].sort((a, b) => {
      if (prefs.sortBy === 'title') return a.title.localeCompare(b.title, 'ar');
      if (prefs.sortBy === 'unread') {
        const ua = a.chapters.length - (a.readChapters?.length || 0);
        const ub = b.chapters.length - (b.readChapters?.length || 0);
        return ub - ua;
      }
      if (prefs.sortBy === 'chapters') return b.chapters.length - a.chapters.length;
      return (b.updatedAt || '').localeCompare(a.updatedAt || '');
    });
    return prefs.sortDesc ? sorted.reverse() : sorted;
  }, [books, category, search, prefs, translatedOnlyMode]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsImporting(true);
    setImportError(null);
    setShowOverflow(false);

    try {
      const lower = file.name.toLowerCase();
      let imported: NovelBook;
      if (lower.endsWith('.epub')) imported = await importEpubFile(file);
      else if (lower.endsWith('.txt') || lower.endsWith('.md')) imported = await importTextFile(file);
      else throw new Error('صيغة الملف غير مدعومة. اختر ملف EPUB أو TXT أو MD.');
      onAddBook(imported);
      onOpenBookDetail(imported.id);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'تعذّر استيراد الكتاب.');
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const hasActiveFilter = prefs.filterUnreadOnly || prefs.filterTranslatedOnly || translatedOnlyMode;
  const gridColsStyle =
    prefs.displayMode !== 'list'
      ? { gridTemplateColumns: `repeat(${Math.min(5, Math.max(2, prefs.columns))}, minmax(0, 1fr))` }
      : undefined;

  return (
    <div className="flex min-h-[calc(100vh-72px)] flex-col">
      <input
        ref={fileInputRef}
        type="file"
        accept=".epub,.txt,.md,application/epub+zip,text/plain"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Exact IReader Top App Bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 bg-[#f8f9fc]/95 px-4 backdrop-blur-md sm:h-16 sm:px-6 dark:bg-[#0b0d12]/95">
        {searchOpen ? (
          <div className="flex flex-1 items-center gap-2 rounded-full bg-slate-200/70 px-3 dark:bg-[#191d28]">
            <Search className="h-4 w-4 text-slate-500 dark:text-[#9aa0b0]" />
            <input
              type="text"
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث في المكتبة..."
              className="h-10 flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none dark:text-[#eceef4] dark:placeholder:text-[#7c8396]"
            />
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSearchOpen(false);
              }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full"
              aria-label="إغلاق البحث"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-medium text-slate-900 dark:text-[#eceef4]">المكتبة</h1>
              <span className="rounded-md bg-slate-200 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-slate-700 dark:bg-[#1d2331] dark:text-[#a8c7fa]">
                {filteredBooks.length}
              </span>
            </div>

            <div className="relative flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-700 hover:bg-black/5 dark:text-[#dce1ec] dark:hover:bg-white/[0.08]"
                aria-label="بحث"
              >
                <Search className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setShowFilterSheet(true)}
                className={`inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/[0.08] ${
                  hasActiveFilter ? 'text-[var(--ireader-accent)]' : 'text-slate-700 dark:text-[#dce1ec]'
                }`}
                aria-label="تصفية وفرز وعرض"
              >
                <Filter className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setShowOverflow((v) => !v)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-700 hover:bg-black/5 dark:text-[#dce1ec] dark:hover:bg-white/[0.08]"
                aria-label="خيارات"
              >
                <MoreVertical className="h-5 w-5" />
              </button>

              {showOverflow && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setShowOverflow(false)}
                  />
                  <div className="absolute left-0 top-11 z-30 w-52 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl dark:border-white/[0.08] dark:bg-[#1a1e28]">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:text-[#eceef4] dark:hover:bg-white/[0.07]"
                    >
                      {isImporting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <FileUp className="h-4 w-4" />
                      )}
                      <span>استيراد EPUB / TXT</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowOverflow(false);
                        onGoToBrowse();
                      }}
                      className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:text-[#eceef4] dark:hover:bg-white/[0.07]"
                    >
                      <Globe className="h-4 w-4" />
                      <span>إضافة من المصادر</span>
                    </button>
                    {onOpenCategories && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowOverflow(false);
                          onOpenCategories();
                        }}
                        className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:text-[#eceef4] dark:hover:bg-white/[0.07]"
                      >
                        <FolderCog className="h-4 w-4" />
                        <span>تعديل التصنيفات</span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </header>

      {/* Underlined Material 3 Category Tabs (exact IReader!) */}
      <div className="sticky top-14 z-20 border-b border-slate-200/80 bg-[#f8f9fc]/95 backdrop-blur-md sm:top-16 dark:border-white/[0.06] dark:bg-[#0b0d12]/95">
        <div className="flex items-center overflow-x-auto px-2 sm:px-4">
          {categoryTabs.map((tab) => {
            const count = books.filter((b) => {
              if (tab.id === 'all') return true;
              if (tab.id === 'favorites') return Boolean(b.favorite);
              return (b.category || 'reading') === tab.id;
            }).length;
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`relative flex h-11 shrink-0 items-center gap-1.5 px-3.5 text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'text-[var(--ireader-accent)]'
                    : 'text-slate-500 hover:text-slate-900 dark:text-[#9aa0b0] dark:hover:text-[#eceef4]'
                }`}
              >
                {tab.color && (
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: tab.color }}
                  />
                )}
                <span>{tab.label}</span>
                {count > 0 && (
                  <span className="tabular-nums text-[11px] opacity-75">{count}</span>
                )}
                {active && (
                  <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-t-full bg-[var(--ireader-accent)]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Pure Library Grid */}
      <div className="flex-1 px-2.5 pt-3 pb-6 sm:px-5">
        {importError && (
          <div
            role="alert"
            className="mb-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{importError}</span>
          </div>
        )}

        {filteredBooks.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-24 text-center">
            <BookOpen className="mb-4 h-12 w-12 text-slate-300 dark:text-[#2f3646]" />
            <p className="text-sm font-medium text-slate-700 dark:text-[#dce1ec]">
              {books.length === 0 ? 'مكتبتك فارغة حالياً' : 'لا توجد روايات مطابقة للتصفية'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-[#8b92a6]">
              أضف رواية من قسم التصفح أو استورد ملف EPUB أو TXT من جهازك.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={onGoToBrowse}
                className="min-h-[42px] rounded-full bg-[var(--ireader-accent)] px-5 text-xs font-semibold text-[var(--ireader-on-accent)]"
              >
                فتح التصفح
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[42px] rounded-full border border-slate-300 px-5 text-xs font-medium text-slate-700 dark:border-white/15 dark:text-[#eceef4]"
              >
                استيراد ملف
              </button>
            </div>
          </div>
        ) : prefs.displayMode === 'list' ? (
          <div className="divide-y divide-slate-200/60 dark:divide-white/[0.05]">
            {filteredBooks.map((book) => {
              const total = Math.max(1, book.chapters.length);
              const unread = Math.max(0, total - (book.readChapters?.length || 0));
              const translatedCount = book.chapters.filter((ch) =>
                Boolean(ch.translatedContent?.trim())
              ).length;
              const showImg = Boolean(book.coverUrl && !failedCovers[book.id]);
              return (
                <div
                  key={book.id}
                  onClick={() => onOpenBookDetail(book.id)}
                  className="flex min-h-[72px] cursor-pointer items-center gap-3.5 px-2 py-2.5 transition-colors hover:bg-black/[0.03] sm:rounded-xl dark:hover:bg-white/[0.04]"
                >
                  {showImg ? (
                    <img
                      src={book.coverUrl}
                      alt={book.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedCovers((prev) => ({ ...prev, [book.id]: true }))
                      }
                      className="h-14 w-10 shrink-0 rounded-md object-cover bg-slate-200 dark:bg-[#191d28]"
                    />
                  ) : (
                    <div className="flex h-14 w-10 shrink-0 items-center justify-center rounded-md bg-gradient-to-b from-[#17253a] to-[#0b101b] font-literary text-xs font-bold text-[#a8c7fa]">
                      {book.title.slice(0, 2)}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-[#eceef4]">
                      {book.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-[#9aa0b0]">
                      {book.author} · {getStyleLabel(book.style)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {prefs.showUnreadBadge && unread > 0 && (
                      <span className="rounded bg-[var(--ireader-accent)] px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-[var(--ireader-on-accent)]">
                        {unread}
                      </span>
                    )}
                    {prefs.showTranslatedBadge && translatedCount > 0 && (
                      <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-white">
                        ع {translatedCount}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid gap-2.5 sm:gap-3" style={gridColsStyle}>
            {filteredBooks.map((book) => {
              const total = Math.max(1, book.chapters.length);
              const unread = Math.max(0, total - (book.readChapters?.length || 0));
              const translatedCount = book.chapters.filter((ch) =>
                Boolean(ch.translatedContent?.trim())
              ).length;
              const showImg = Boolean(book.coverUrl && !failedCovers[book.id]);

              return (
                <article
                  key={book.id}
                  onClick={() => onOpenBookDetail(book.id)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    onContinueBook(book.id, book.lastChapterIndex);
                  }}
                  className="group cursor-pointer select-none"
                >
                  <div className="relative aspect-[2/3] w-full overflow-hidden rounded-lg bg-[#161b26] shadow-sm transition-transform active:scale-[0.98]">
                    {showImg ? (
                      <img
                        src={book.coverUrl}
                        alt={book.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedCovers((prev) => ({ ...prev, [book.id]: true }))
                        }
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-between bg-gradient-to-b from-[#1a2740] via-[#101624] to-[#080a10] p-3 text-center">
                        <span className="text-[10px] text-[#a8c7fa]/70">{book.sourceName}</span>
                        <span className="font-literary line-clamp-3 text-base font-bold leading-snug text-[#dce5f8]">
                          {book.title}
                        </span>
                        <span className="w-full truncate text-[10px] text-[#8b92a6]">
                          {book.author}
                        </span>
                      </div>
                    )}

                    {/* IReader Top Corner Unread / Translated Badges */}
                    <div className="absolute right-1.5 top-1.5 flex overflow-hidden rounded-md text-[10px] font-bold tabular-nums shadow">
                      {prefs.showUnreadBadge && unread > 0 && (
                        <span className="bg-[var(--ireader-accent)] px-1.5 py-0.5 text-[var(--ireader-on-accent)]">
                          {unread}
                        </span>
                      )}
                      {prefs.showTranslatedBadge && translatedCount > 0 && (
                        <span className="bg-emerald-600 px-1.5 py-0.5 text-white">
                          {translatedCount}
                        </span>
                      )}
                    </div>

                    {prefs.displayMode === 'compact' && (
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-2 pt-8 pb-2">
                        <h3 className="line-clamp-2 text-xs font-medium leading-snug text-white">
                          {book.title}
                        </h3>
                      </div>
                    )}
                  </div>

                  {prefs.displayMode === 'grid' && (
                    <h3 className="mt-1.5 line-clamp-2 px-0.5 text-xs font-medium leading-snug text-slate-800 dark:text-[#dce1ec]">
                      {book.title}
                    </h3>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Exact IReader 3-Tab Filter / Sort / Display Bottom Sheet */}
      {showFilterSheet && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55"
          onClick={() => setShowFilterSheet(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-t-3xl bg-white pb-[calc(1rem+env(safe-area-inset-bottom))] text-slate-900 shadow-2xl dark:bg-[#161922] dark:text-[#eceef4]"
          >
            <div className="mx-auto my-2.5 h-1 w-10 rounded-full bg-slate-300 dark:bg-white/20" />

            {/* Sheet Tabs */}
            <div className="grid grid-cols-3 border-b border-slate-200 dark:border-white/[0.08]">
              {(
                [
                  ['filter', 'تصفية'],
                  ['sort', 'فرز'],
                  ['display', 'عرض'],
                ] as Array<['filter' | 'sort' | 'display', string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSheetTab(id)}
                  className={`relative h-11 text-sm font-medium transition-colors ${
                    sheetTab === id
                      ? 'text-[var(--ireader-accent)]'
                      : 'text-slate-500 dark:text-[#9aa0b0]'
                  }`}
                >
                  {label}
                  {sheetTab === id && (
                    <span className="absolute inset-x-6 bottom-0 h-[3px] rounded-t-full bg-[var(--ireader-accent)]" />
                  )}
                </button>
              ))}
            </div>

            <div className="min-h-[210px] p-5 text-sm">
              {sheetTab === 'filter' && (
                <div className="space-y-4">
                  <label className="flex min-h-[40px] cursor-pointer items-center justify-between">
                    <span>غير المقروءة فقط</span>
                    <input
                      type="checkbox"
                      checked={prefs.filterUnreadOnly}
                      onChange={(e) => onUpdatePrefs({ filterUnreadOnly: e.target.checked })}
                      className="h-5 w-5 accent-[#8ab4f8]"
                    />
                  </label>
                  <label className="flex min-h-[40px] cursor-pointer items-center justify-between">
                    <span>المترجمة / المحفوظة فقط</span>
                    <input
                      type="checkbox"
                      checked={prefs.filterTranslatedOnly}
                      onChange={(e) => onUpdatePrefs({ filterTranslatedOnly: e.target.checked })}
                      className="h-5 w-5 accent-[#8ab4f8]"
                    />
                  </label>
                </div>
              )}

              {sheetTab === 'sort' && (
                <div className="space-y-1">
                  {(['recent', 'title', 'unread', 'chapters'] as LibrarySortMode[]).map((mode) => {
                    const active = prefs.sortBy === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() =>
                          onUpdatePrefs({
                            sortBy: mode,
                            sortDesc: active ? !prefs.sortDesc : false,
                          })
                        }
                        className="flex min-h-[46px] w-full items-center justify-between rounded-xl px-3 hover:bg-black/5 dark:hover:bg-white/[0.06]"
                      >
                        <span className={active ? 'font-semibold text-[var(--ireader-accent)]' : ''}>
                          {SORT_LABELS[mode]}
                        </span>
                        {active &&
                          (prefs.sortDesc ? (
                            <ArrowUp className="h-4 w-4 text-[var(--ireader-accent)]" />
                          ) : (
                            <ArrowDown className="h-4 w-4 text-[var(--ireader-accent)]" />
                          ))}
                      </button>
                    );
                  })}
                </div>
              )}

              {sheetTab === 'display' && (
                <div className="space-y-5 text-xs">
                  <div>
                    <p className="mb-2.5 text-slate-500 dark:text-[#9aa0b0]">نمط العرض</p>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          ['grid', 'شبكة'],
                          ['compact', 'شبكة مدمجة'],
                          ['list', 'قائمة'],
                        ] as Array<[LibraryDisplayMode, string]>
                      ).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => onUpdatePrefs({ displayMode: mode })}
                          className={`flex h-10 items-center justify-center gap-1 rounded-full border text-xs font-medium ${
                            prefs.displayMode === mode
                              ? 'border-[var(--ireader-accent)] bg-[var(--ireader-accent-soft)] text-[var(--ireader-accent)]'
                              : 'border-slate-200 dark:border-white/15'
                          }`}
                        >
                          {prefs.displayMode === mode && <Check className="h-3.5 w-3.5" />}
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {prefs.displayMode !== 'list' && (
                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-slate-500 dark:text-[#9aa0b0]">عدد الأعمدة</span>
                        <span className="tabular-nums font-semibold">{prefs.columns}</span>
                      </div>
                      <input
                        type="range"
                        min={2}
                        max={5}
                        step={1}
                        value={prefs.columns}
                        onChange={(e) => onUpdatePrefs({ columns: Number(e.target.value) })}
                        className="w-full accent-[#8ab4f8]"
                      />
                    </div>
                  )}

                  <div className="space-y-3 pt-1 text-sm">
                    <label className="flex cursor-pointer items-center justify-between">
                      <span>إظهار شارة الفصول غير المقروءة</span>
                      <input
                        type="checkbox"
                        checked={prefs.showUnreadBadge}
                        onChange={(e) => onUpdatePrefs({ showUnreadBadge: e.target.checked })}
                        className="h-5 w-5 accent-[#8ab4f8]"
                      />
                    </label>
                    <label className="flex cursor-pointer items-center justify-between">
                      <span>إظهار شارة الفصول المترجمة</span>
                      <input
                        type="checkbox"
                        checked={prefs.showTranslatedBadge}
                        onChange={(e) => onUpdatePrefs({ showTranslatedBadge: e.target.checked })}
                        className="h-5 w-5 accent-[#8ab4f8]"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
