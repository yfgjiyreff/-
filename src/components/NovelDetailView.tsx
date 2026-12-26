import { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  Download,
  Heart,
  Loader2,
  MoreVertical,
  Play,
  ScrollText,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { exportBookToEpub } from '../lib/epubTools';
import { getStyleLabel } from '../types';
import type { BookCategory, CustomCategory, NovelBook } from '../types';

interface NovelDetailViewProps {
  book: NovelBook;
  categories: CustomCategory[];
  onClose: () => void;
  onOpenChapter: (chapterIndex: number) => void;
  onUpdateBook: (patch: Partial<NovelBook>) => void;
  onToggleChapterRead: (chapterIndex: number) => void;
  onDeleteBook: () => void;
}

export function NovelDetailView({
  book,
  categories,
  onClose,
  onOpenChapter,
  onUpdateBook,
  onToggleChapterRead,
  onDeleteBook,
}: NovelDetailViewProps) {
  const [sortDesc, setSortDesc] = useState(false);
  const [chapterQuery, setChapterQuery] = useState('');
  const [expandSummary, setExpandSummary] = useState(false);
  const [showCategoryMenu, setShowCategoryMenu] = useState(false);
  const [showOverflow, setShowOverflow] = useState(false);
  const [showRecapModal, setShowRecapModal] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);

  const readSet = useMemo(() => new Set(book.readChapters || []), [book.readChapters]);
  const bookmarkChapters = useMemo(
    () => new Set((book.bookmarks || []).map((b) => b.chapterIndex)),
    [book.bookmarks]
  );

  const translatedCount = book.chapters.filter((ch) => Boolean(ch.translatedContent?.trim())).length;
  const currentCategory: BookCategory = book.category || categories[0]?.id || 'reading';
  const currentCategoryLabel =
    categories.find((c) => c.id === currentCategory)?.name || 'تصنيف';
  const resumeIndex = Math.min(
    Math.max(0, book.lastChapterIndex || 0),
    Math.max(0, book.chapters.length - 1)
  );

  const displayedChapters = useMemo(() => {
    const q = chapterQuery.trim().toLowerCase();
    const mapped = book.chapters.map((ch, idx) => ({ ch, idx }));
    const filtered = q ? mapped.filter(({ ch }) => ch.title.toLowerCase().includes(q)) : mapped;
    return sortDesc ? [...filtered].reverse() : filtered;
  }, [book.chapters, chapterQuery, sortDesc]);

  const handleExportEpub = async () => {
    setExporting(true);
    try {
      const blob = await exportBookToEpub(book, true);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${book.title.replace(/[^\p{L}\p{N}\-_]+/gu, '-').slice(0, 40) || 'aghilas-book'}.epub`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  const hasCover = Boolean(book.coverUrl && !coverFailed);

  return (
    <div className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-[#f8f9fc] text-slate-900 dark:bg-[#0b0d12] dark:text-[#eceef4]">
      {/* Top Overlay Header */}
      <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-slate-200/80 bg-[#f8f9fc]/90 px-3 backdrop-blur-md sm:px-6 dark:border-white/[0.06] dark:bg-[#0b0d12]/90">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
            aria-label="العودة للمكتبة"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
          <span className="truncate text-sm font-medium">{book.title}</span>
        </div>

        <div className="relative flex items-center gap-0.5">
          <button
            type="button"
            onClick={handleExportEpub}
            disabled={exporting}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-600 hover:bg-black/5 dark:text-[#dce1ec] dark:hover:bg-white/10"
            aria-label="تصدير EPUB"
            title="تصدير EPUB"
          >
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={() => setShowOverflow((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-600 hover:bg-black/5 dark:text-[#dce1ec] dark:hover:bg-white/10"
            aria-label="خيارات"
          >
            <MoreVertical className="h-5 w-5" />
          </button>

          {showOverflow && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setShowOverflow(false)} />
              <div className="absolute left-0 top-11 z-30 w-52 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl dark:border-white/[0.08] dark:bg-[#1a1e28]">
                <button
                  type="button"
                  onClick={() => {
                    onUpdateBook({ readChapters: book.chapters.map((_, i) => i) });
                    setShowOverflow(false);
                  }}
                  className="flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3 text-xs font-medium hover:bg-slate-100 dark:hover:bg-white/[0.07]"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>تحديد الكل كمقروء</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateBook({ readChapters: [] });
                    setShowOverflow(false);
                  }}
                  className="flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3 text-xs font-medium hover:bg-slate-100 dark:hover:bg-white/[0.07]"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>تحديد الكل كغير مقروء</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowOverflow(false);
                    onDeleteBook();
                  }}
                  className="flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>حذف من المكتبة</span>
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      {/* Scrollable Body */}
      <div className="midad-scroll flex-1 overflow-y-auto pb-24">
        {/* Blurred Backdrop Hero */}
        <section className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800">
          {hasCover ? (
            <img
              src={book.coverUrl}
              alt=""
              referrerPolicy="no-referrer"
              aria-hidden="true"
              className="absolute inset-0 h-full w-full scale-110 object-cover opacity-20 blur-2xl dark:opacity-25"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-bl from-[#162036] via-[#0d121d] to-[#0b0d12] opacity-10 dark:opacity-90" />
          )}

          <div className="relative mx-auto flex w-full max-w-[1000px] flex-col gap-5 px-4 py-6 sm:px-8">
            <div className="flex items-start gap-4 sm:gap-6">
              {/* Portrait Cover */}
              {hasCover ? (
                <img
                  src={book.coverUrl}
                  alt={book.title}
                  referrerPolicy="no-referrer"
                  onError={() => setCoverFailed(true)}
                  className="aspect-[2/3] w-28 shrink-0 rounded-xl object-cover shadow-lg sm:w-36"
                />
              ) : (
                <div className="flex aspect-[2/3] w-28 shrink-0 flex-col items-center justify-between rounded-xl bg-gradient-to-b from-[#1a2740] to-[#0a0e18] p-3 text-center text-[#c2d4fb] shadow-lg ring-1 ring-[#8ab4f8]/20 sm:w-36">
                  <span className="text-[10px] tracking-wide text-[#a8c7fa]/75">أغيلاس</span>
                  <span className="font-literary line-clamp-3 text-base font-bold leading-snug sm:text-lg">
                    {book.title}
                  </span>
                  <span className="truncate text-[10px] text-slate-400">{book.author}</span>
                </div>
              )}

              {/* Title & Meta */}
              <div className="min-w-0 flex-1 pt-1">
                <h1 className="font-literary text-2xl font-bold leading-snug text-slate-900 sm:text-3xl dark:text-white">
                  {book.title}
                </h1>
                <p className="mt-1.5 text-sm font-medium text-slate-600 dark:text-slate-300">
                  {book.author}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <span>{book.status === 'completed' ? 'مكتملة' : 'مستمرة'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{book.sourceName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{getStyleLabel(book.style)}</span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums text-slate-600 dark:text-slate-300">
                  <span>{book.chapters.length} فصل</span>
                  <span aria-hidden="true">·</span>
                  <span>مترجم: {translatedCount}</span>
                  <span aria-hidden="true">·</span>
                  <span>مقروء: {readSet.size}</span>
                </div>
              </div>
            </div>

            {/* Action Icon Row (IReader Signature) */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                type="button"
                onClick={() => onUpdateBook({ favorite: !book.favorite })}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-1.5 rounded-xl text-[11px] font-medium transition-colors ${
                  book.favorite
                    ? 'bg-[var(--ireader-accent-soft)] text-[var(--ireader-accent)]'
                    : 'hover:bg-black/5 text-slate-600 dark:text-slate-300 dark:hover:bg-white/5'
                }`}
              >
                <Heart className={`h-5 w-5 ${book.favorite ? 'fill-current' : ''}`} />
                <span>{book.favorite ? 'في المفضلة' : 'مفضلة'}</span>
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowCategoryMenu((v) => !v)}
                  className="flex min-h-[56px] w-full flex-col items-center justify-center gap-1.5 rounded-xl text-[11px] font-medium text-slate-600 transition-colors hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/5"
                >
                  <Bookmark className="h-5 w-5" />
                  <span className="max-w-full truncate px-1">{currentCategoryLabel}</span>
                </button>
                {showCategoryMenu && (
                  <>
                    <div
                      className="fixed inset-0 z-20"
                      onClick={() => setShowCategoryMenu(false)}
                    />
                    <div className="absolute right-0 top-full z-30 mt-1 w-44 rounded-xl border border-slate-200 bg-white p-1 shadow-xl dark:border-slate-700 dark:bg-[#141d28]">
                      {categories.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            onUpdateBook({ category: cat.id });
                            setShowCategoryMenu(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs ${
                            currentCategory === cat.id
                              ? 'bg-[var(--ireader-accent-soft)] font-semibold text-[var(--ireader-accent)]'
                              : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: cat.color }}
                            />
                            <span className="truncate">{cat.name}</span>
                          </span>
                          {currentCategory === cat.id && <Check className="h-3.5 w-3.5 shrink-0" />}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={handleExportEpub}
                disabled={exporting}
                className="flex min-h-[56px] flex-col items-center justify-center gap-1.5 rounded-xl text-[11px] font-medium text-slate-600 transition-colors hover:bg-black/5 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-white/5"
              >
                {exporting ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Download className="h-5 w-5" />
                )}
                <span>تصدير EPUB</span>
              </button>
            </div>

            {/* Synopsis */}
            {book.summary && (
              <div className="pt-1">
                <p
                  className={`text-xs leading-6 text-slate-600 sm:text-sm dark:text-slate-300 ${
                    expandSummary ? '' : 'line-clamp-2'
                  }`}
                >
                  {book.summary}
                </p>
                <div className="mt-1.5 flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setExpandSummary((v) => !v)}
                    className="text-xs font-medium text-[#2563eb] dark:text-[#8ab4f8]"
                  >
                    {expandSummary ? 'عرض أقل' : 'عرض المزيد'}
                  </button>
                  {book.recap && (
                    <button
                      type="button"
                      onClick={() => setShowRecapModal(true)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                    >
                      <ScrollText className="h-3.5 w-3.5" />
                      <span>أين توقفت؟</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Chapter List Section */}
        <section className="mx-auto w-full max-w-[1000px] px-4 pt-5 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
            <h2 className="text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              الفصول ({book.chapters.length})
            </h2>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={chapterQuery}
                  onChange={(e) => setChapterQuery(e.target.value)}
                  placeholder="بحث في الفصول"
                  className="h-9 w-40 rounded-lg border border-slate-200 bg-white pr-8 pl-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#8ab4f8] focus:outline-none sm:w-52 dark:border-white/[0.08] dark:bg-[#141822] dark:text-[#eceef4]"
                />
              </div>
              <button
                type="button"
                onClick={() => setSortDesc((v) => !v)}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#111822] dark:text-slate-300"
                title="تغيير الترتيب"
              >
                <ArrowDownUp className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{sortDesc ? 'الأحدث' : 'الأقدم'}</span>
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-200/80 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800/80 dark:border-slate-800 dark:bg-[#111822]">
            {displayedChapters.map(({ ch, idx }) => {
              const isRead = readSet.has(idx);
              const isCurrent = idx === resumeIndex;
              const isTranslated = Boolean(ch.translatedContent?.trim());
              const hasBookmark = bookmarkChapters.has(idx);

              return (
                <div
                  key={ch.id}
                  onClick={() => onOpenChapter(idx)}
                  className={`flex min-h-[58px] cursor-pointer items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                    isCurrent ? 'bg-[#2563eb]/[0.06] dark:bg-[#8ab4f8]/[0.08]' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`truncate text-sm ${
                          isRead
                            ? 'text-slate-400 dark:text-[#687084]'
                            : isCurrent
                              ? 'font-semibold text-[#1d4ed8] dark:text-[#a8c7fa]'
                              : 'font-medium text-slate-900 dark:text-[#eceef4]'
                        }`}
                      >
                        {ch.title}
                      </span>
                      {hasBookmark && (
                        <Bookmark className="h-3.5 w-3.5 shrink-0 fill-[#8ab4f8] text-[#8ab4f8]" />
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500 tabular-nums dark:text-[#9aa0b0]">
                      <span>#{idx + 1}</span>
                      {isTranslated && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-600 dark:text-emerald-400">مترجم ومحفوظ</span>
                        </>
                      )}
                      {isCurrent && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#2563eb] dark:text-[#8ab4f8]">موضع القراءة</span>
                        </>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleChapterRead(idx);
                    }}
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${
                      isRead
                        ? 'text-teal-600 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-950/40'
                        : 'text-slate-300 hover:bg-slate-100 hover:text-slate-600 dark:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300'
                    }`}
                    aria-label={isRead ? 'تعيين كغير مقروء' : 'تعيين كمقروء'}
                    title={isRead ? 'تعيين كغير مقروء' : 'تعيين كمقروء'}
                  >
                    <CheckCircle2 className="h-5 w-5" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Exact IReader Material 3 Extended FAB (Resume / Start) */}
      <button
        type="button"
        onClick={() => onOpenChapter(resumeIndex)}
        className="fixed bottom-5 left-5 z-30 inline-flex h-14 items-center gap-2.5 rounded-2xl bg-[var(--ireader-accent)] px-5 text-sm font-semibold text-[var(--ireader-on-accent)] shadow-xl transition-transform hover:brightness-105 active:scale-[0.97]"
      >
        <Play className="h-5 w-5 fill-current" />
        <span>{readSet.size > 0 || book.lastChapterIndex > 0 ? 'متابعة' : 'ابدأ'}</span>
      </button>

      {showRecapModal && book.recap && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#111822]">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-semibold">أين توقفت في {book.title}؟</h3>
              <button
                type="button"
                onClick={() => setShowRecapModal(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="font-literary whitespace-pre-wrap text-lg leading-[1.9] text-slate-800 dark:text-slate-200">
              {book.recap}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
