import { useMemo, useState } from 'react';
import { BookOpen, Clock, RefreshCw, Search, X } from 'lucide-react';
import type { NovelBook } from '../types';

interface UpdatesViewProps {
  books: NovelBook[];
  onOpenChapter: (bookId: string, chapterIndex: number) => void;
  onOpenBookDetail: (bookId: string) => void;
  onRefresh: () => void;
}

function getDayGroupLabel(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const entryDay = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((today - entryDay) / 86400000);
  if (diffDays === 0) return 'اليوم';
  if (diffDays === 1) return 'أمس';
  try {
    return new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium' }).format(d);
  } catch {
    return 'سابقاً';
  }
}

export function UpdatesView({
  books,
  onOpenChapter,
  onOpenBookDetail,
  onRefresh,
}: UpdatesViewProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [failedCovers, setFailedCovers] = useState<Record<string, boolean>>({});
  const [spinning, setSpinning] = useState(false);

  const grouped = useMemo(() => {
    const items: Array<{
      bookId: string;
      bookTitle: string;
      coverUrl?: string;
      chapterIndex: number;
      chapterTitle: string;
      isTranslated: boolean;
      updatedAt: string;
    }> = [];

    for (const book of books) {
      book.chapters.forEach((ch, idx) => {
        if (ch.translatedAt || idx === book.lastChapterIndex) {
          items.push({
            bookId: book.id,
            bookTitle: book.title,
            coverUrl: book.coverUrl,
            chapterIndex: idx,
            chapterTitle: ch.title,
            isTranslated: Boolean(ch.translatedContent?.trim()),
            updatedAt: ch.translatedAt || book.updatedAt,
          });
        }
      });
    }

    const q = query.trim().toLowerCase();
    const sorted = items
      .filter((i) =>
        q ? i.bookTitle.toLowerCase().includes(q) || i.chapterTitle.toLowerCase().includes(q) : true
      )
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));

    const map = new Map<string, typeof sorted>();
    for (const item of sorted) {
      const label = getDayGroupLabel(item.updatedAt);
      const list = map.get(label) || [];
      list.push(item);
      map.set(label, list);
    }
    return Array.from(map.entries());
  }, [books, query]);

  const handleRefresh = () => {
    setSpinning(true);
    onRefresh();
    window.setTimeout(() => setSpinning(false), 500);
  };

  return (
    <div className="flex min-h-[calc(100vh-72px)] flex-col">
      {/* IReader Top App Bar */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 bg-[#f8f9fc]/95 px-4 backdrop-blur-md sm:h-16 sm:px-6 dark:bg-[#0b0d12]/95">
        {searchOpen ? (
          <div className="flex flex-1 items-center gap-2 rounded-full bg-slate-200/70 px-3 dark:bg-[#191d28]">
            <Search className="h-4 w-4 text-slate-500 dark:text-[#9aa0b0]" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="بحث في المستجدات..."
              className="h-10 flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none dark:text-[#eceef4] dark:placeholder:text-[#7c8396]"
            />
            <button
              type="button"
              onClick={() => {
                setQuery('');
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
            <h1 className="text-xl font-medium text-slate-900 dark:text-[#eceef4]">المستجدات</h1>
            <div className="flex items-center gap-1">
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
                onClick={handleRefresh}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-700 hover:bg-black/5 dark:text-[#dce1ec] dark:hover:bg-white/[0.08]"
                aria-label="تحديث"
              >
                <RefreshCw className={`h-5 w-5 ${spinning ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </>
        )}
      </header>

      <div className="mx-auto w-full max-w-[1000px] flex-1 px-0 pb-6 sm:px-6">
        {grouped.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-24 text-center">
            <Clock className="mb-4 h-12 w-12 text-slate-300 dark:text-[#2f3646]" />
            <p className="text-sm font-medium text-slate-700 dark:text-[#dce1ec]">
              لا توجد تحديثات حالياً
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-[#8b92a6]">
              ستظهر هنا الفصول المترجمة أو المحدّثة في مكتبتك فور توفرها.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {grouped.map(([dayLabel, items]) => (
              <section key={dayLabel}>
                <h2 className="px-4 py-2 text-xs font-semibold text-slate-500 sm:px-2 dark:text-[#9aa0b0]">
                  {dayLabel}
                </h2>
                <div className="divide-y divide-slate-200/60 dark:divide-white/[0.05]">
                  {items.map((item) => {
                    const showImg = Boolean(item.coverUrl && !failedCovers[item.bookId]);
                    return (
                      <div
                        key={`${item.bookId}-${item.chapterIndex}`}
                        className="flex min-h-[72px] items-center gap-3.5 px-4 py-2.5 transition-colors hover:bg-black/[0.03] sm:rounded-xl sm:px-2 dark:hover:bg-white/[0.04]"
                      >
                        <button
                          type="button"
                          onClick={() => onOpenBookDetail(item.bookId)}
                          className="shrink-0"
                        >
                          {showImg ? (
                            <img
                              src={item.coverUrl}
                              alt={item.bookTitle}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setFailedCovers((prev) => ({ ...prev, [item.bookId]: true }))
                              }
                              className="h-14 w-10 rounded-md object-cover bg-slate-200 dark:bg-[#191d28]"
                            />
                          ) : (
                            <div className="flex h-14 w-10 items-center justify-center rounded-md bg-gradient-to-b from-[#17253a] to-[#0b101b] font-literary text-xs font-bold text-[#a8c7fa]">
                              {item.bookTitle.slice(0, 2)}
                            </div>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenChapter(item.bookId, item.chapterIndex)}
                          className="min-w-0 flex-1 text-right"
                        >
                          <p className="truncate text-sm font-medium text-slate-900 dark:text-[#eceef4]">
                            {item.bookTitle}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-[#9aa0b0]">
                            {item.chapterTitle}
                            {item.isTranslated ? ' · مترجم' : ''}
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenChapter(item.bookId, item.chapterIndex)}
                          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#2563eb] hover:bg-[#2563eb]/10 dark:text-[#8ab4f8] dark:hover:bg-[#8ab4f8]/15"
                          aria-label="قراءة الفصل"
                        >
                          <BookOpen className="h-[18px] w-[18px]" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
