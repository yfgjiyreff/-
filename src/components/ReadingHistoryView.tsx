import { useMemo, useState } from 'react';
import { History, Play, Search, Trash2, X } from 'lucide-react';
import type { ReadingHistoryEntry } from '../types';

interface ReadingHistoryViewProps {
  entries: ReadingHistoryEntry[];
  onResume: (bookId: string, chapterIndex: number) => void;
  onOpenBookDetail: (bookId: string) => void;
  onRemoveEntry: (id: string) => void;
  onClearAll: () => void;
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

function formatTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', { hour: '2-digit', minute: '2-digit' }).format(
      new Date(iso)
    );
  } catch {
    return '';
  }
}

export function ReadingHistoryView({
  entries,
  onResume,
  onOpenBookDetail,
  onRemoveEntry,
  onClearAll,
}: ReadingHistoryViewProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [failedCovers, setFailedCovers] = useState<Record<string, boolean>>({});

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? entries.filter(
          (e) =>
            e.bookTitle.toLowerCase().includes(q) ||
            e.chapterTitle.toLowerCase().includes(q)
        )
      : entries;

    const map = new Map<string, ReadingHistoryEntry[]>();
    for (const item of filtered) {
      const label = getDayGroupLabel(item.readAt);
      const list = map.get(label) || [];
      list.push(item);
      map.set(label, list);
    }
    return Array.from(map.entries());
  }, [entries, query]);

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
              placeholder="بحث في السجل..."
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
            <h1 className="text-xl font-medium text-slate-900 dark:text-[#eceef4]">السجل</h1>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-700 hover:bg-black/5 dark:text-[#dce1ec] dark:hover:bg-white/[0.08]"
                aria-label="بحث في السجل"
              >
                <Search className="h-5 w-5" />
              </button>
              {entries.length > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-700 hover:bg-black/5 dark:text-[#dce1ec] dark:hover:bg-white/[0.08]"
                  aria-label="مسح السجل بالكامل"
                  title="مسح السجل"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              )}
            </div>
          </>
        )}
      </header>

      <div className="mx-auto w-full max-w-[1000px] flex-1 px-0 pb-6 sm:px-6">
        {grouped.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-24 text-center">
            <History className="mb-4 h-12 w-12 text-slate-300 dark:text-[#2f3646]" />
            <p className="text-sm font-medium text-slate-700 dark:text-[#dce1ec]">
              {entries.length === 0 ? 'سجل القراءة فارغ حالياً' : 'لا توجد نتائج مطابقة'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-[#8b92a6]">
              كل فصل تفتحه سيظهر هنا لتكمل قراءتك بلمسة واحدة.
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
                        key={item.id}
                        className="flex min-h-[76px] items-center gap-3.5 px-4 py-2.5 transition-colors hover:bg-black/[0.03] sm:rounded-xl sm:px-2 dark:hover:bg-white/[0.04]"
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
                              className="h-16 w-11 rounded-md object-cover bg-slate-200 dark:bg-[#191d28]"
                            />
                          ) : (
                            <div className="flex h-16 w-11 items-center justify-center rounded-md bg-gradient-to-b from-[#17253a] to-[#0b101b] font-literary text-xs font-bold text-[#a8c7fa]">
                              {item.bookTitle.slice(0, 2)}
                            </div>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onResume(item.bookId, item.chapterIndex)}
                          className="min-w-0 flex-1 text-right"
                        >
                          <p className="line-clamp-1 text-sm font-medium text-slate-900 dark:text-[#eceef4]">
                            {item.bookTitle}
                          </p>
                          <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 tabular-nums dark:text-[#9aa0b0]">
                            {item.chapterTitle} — {formatTime(item.readAt)}
                          </p>
                        </button>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onRemoveEntry(item.id)}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-400 hover:bg-black/5 hover:text-red-500 dark:text-[#7c8396] dark:hover:bg-white/[0.08]"
                            aria-label="حذف من السجل"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onResume(item.bookId, item.chapterIndex)}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#2563eb] hover:bg-[#2563eb]/10 dark:text-[#8ab4f8] dark:hover:bg-[#8ab4f8]/15"
                            aria-label="متابعة القراءة"
                          >
                            <Play className="h-4 w-4 fill-current" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      {/* Clear All Confirmation Modal (never window.confirm/alert) */}
      {confirmClear && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setConfirmClear(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-white p-6 text-slate-900 shadow-2xl dark:bg-[#1a1e28] dark:text-[#eceef4]"
          >
            <h3 className="text-lg font-medium">مسح السجل بالكامل؟</h3>
            <p className="mt-2 text-xs leading-6 text-slate-500 dark:text-[#9aa0b0]">
              سيتم حذف قائمة الفصول التي قرأتها مؤخراً من السجل، بينما تبقى رواياتك ومكتبتك كما هي.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[40px] rounded-full px-4 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-[#a8c7fa] dark:hover:bg-white/[0.06]"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmClear(false);
                }}
                className="min-h-[40px] rounded-full bg-red-600 px-5 text-xs font-semibold text-white hover:bg-red-500"
              >
                مسح السجل
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
