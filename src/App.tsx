import { useEffect, useState } from 'react';
import { ArrowRight, Bookmark, Trash2, WifiOff } from 'lucide-react';
import { AppearanceSettingsView } from './components/AppearanceSettingsView';
import { BrowseView } from './components/BrowseView';
import { CategoriesManagerView } from './components/CategoriesManagerView';
import { GlossaryView } from './components/GlossaryView';
import { LibraryView } from './components/LibraryView';
import { MoreView } from './components/MoreView';
import { NovelDetailView } from './components/NovelDetailView';
import { ReadingHistoryView } from './components/ReadingHistoryView';
import { Sidebar } from './components/Sidebar';
import { SmartReaderView } from './components/SmartReaderView';
import { UpdatesView } from './components/UpdatesView';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { STARTER_GLOSSARY } from './lib/sampleChapters';
import { STARTER_LIBRARY, STARTER_REPOSITORIES } from './lib/starterLibrary';
import type {
  ActiveTab,
  AppAccent,
  AppThemeMode,
  CustomCategory,
  CustomRepository,
  GlossaryEntry,
  LibraryPrefs,
  MoreSubView,
  NovelBook,
  ReaderPrefs,
  ReadingHistoryEntry,
} from './types';

const STORAGE_BOOKS = 'aghilas_books_v1';
const STORAGE_REPOS = 'aghilas_repos_v1';
const STORAGE_CATEGORIES = 'aghilas_categories_v1';
const STORAGE_GLOSSARY = 'midad_glossary_v1';
const STORAGE_READING_HISTORY = 'aghilas_reading_history_v1';
const STORAGE_READER_PREFS = 'aghilas_reader_prefs_v1';
const STORAGE_LIBRARY_PREFS = 'aghilas_library_prefs_v1';
const STORAGE_THEME = 'midad_theme_v1';
const STORAGE_THEME_MODE = 'aghilas_theme_mode_v1';
const STORAGE_ACCENT = 'aghilas_accent_v1';
const STORAGE_INCOGNITO = 'aghilas_incognito_v1';

const DEFAULT_CATEGORIES: CustomCategory[] = [
  { id: 'reading', name: 'أقرأ حالياً', color: '#8ab4f8' },
  { id: 'plan', name: 'لاحقاً', color: '#fbbf24' },
  { id: 'completed', name: 'مكتملة', color: '#34d399' },
];

const DEFAULT_READER_PREFS: ReaderPrefs = {
  theme: 'oled',
  font: 'amiri',
  fontSize: 22,
  fontWeight: 400,
  lineHeight: 2.05,
  paragraphSpacing: 18,
  letterSpacing: 0,
  readingMode: 'continuous',
  showTranslated: true,
  bilingualMode: false,
  textAlign: 'right',
  paddingX: 20,
  paddingY: 24,
  tapZones: true,
  showFloatingTranslate: false,
  keepScreenOn: false,
  volumeKeyNav: true,
  autoScrollSpeed: 3,
  autoPrefetch: false,
  ttsRate: 1,
  ttsPitch: 1,
  ttsAutoNext: true,
};

const DEFAULT_LIBRARY_PREFS: LibraryPrefs = {
  displayMode: 'compact',
  columns: 3,
  sortBy: 'recent',
  sortDesc: false,
  filterUnreadOnly: false,
  filterTranslatedOnly: false,
  showUnreadBadge: true,
  showTranslatedBadge: true,
};

const MORE_SUBVIEW_TITLES: Record<MoreSubView, string> = {
  none: '',
  appearance: 'المظهر والسمات والخطوط',
  categories: 'إدارة التصنيفات',
  glossary: 'معجم الأسماء والمصطلحات',
  bookmarks: 'الإشارات المرجعية',
};

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const isOnline = useOnlineStatus();
  const [activeTab, setActiveTab] = useState<ActiveTab>('library');
  const [moreSubView, setMoreSubView] = useState<MoreSubView>('none');
  const [themeMode, setThemeMode] = useState<AppThemeMode>(() => {
    const saved = readJsonStorage<AppThemeMode | null>(STORAGE_THEME_MODE, null);
    if (saved === 'dark' || saved === 'light' || saved === 'system') return saved;
    const legacyDark = readJsonStorage<boolean>(STORAGE_THEME, true);
    return legacyDark ? 'dark' : 'light';
  });
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : true
  );
  const darkMode = themeMode === 'system' ? systemDark : themeMode === 'dark';
  const [accent, setAccent] = useState<AppAccent>(() =>
    readJsonStorage<AppAccent>(STORAGE_ACCENT, 'midnight')
  );
  const [incognito, setIncognito] = useState<boolean>(() =>
    readJsonStorage(STORAGE_INCOGNITO, false)
  );
  const [downloadedOnly, setDownloadedOnly] = useState<boolean>(false);

  const [books, setBooks] = useState<NovelBook[]>(() =>
    readJsonStorage(STORAGE_BOOKS, STARTER_LIBRARY)
  );
  const [categories, setCategories] = useState<CustomCategory[]>(() => {
    const saved = readJsonStorage<CustomCategory[]>(STORAGE_CATEGORIES, DEFAULT_CATEGORIES);
    return Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_CATEGORIES;
  });
  const [repositories, setRepositories] = useState<CustomRepository[]>(() =>
    readJsonStorage(STORAGE_REPOS, STARTER_REPOSITORIES)
  );
  const [glossary, setGlossary] = useState<GlossaryEntry[]>(() =>
    readJsonStorage(STORAGE_GLOSSARY, STARTER_GLOSSARY)
  );
  const [readingHistory, setReadingHistory] = useState<ReadingHistoryEntry[]>(() =>
    readJsonStorage(STORAGE_READING_HISTORY, [])
  );
  const [readerPrefs, setReaderPrefs] = useState<ReaderPrefs>(() => ({
    ...DEFAULT_READER_PREFS,
    ...readJsonStorage<Partial<ReaderPrefs>>(STORAGE_READER_PREFS, {}),
  }));
  const [libraryPrefs, setLibraryPrefs] = useState<LibraryPrefs>(() => ({
    ...DEFAULT_LIBRARY_PREFS,
    ...readJsonStorage<Partial<LibraryPrefs>>(STORAGE_LIBRARY_PREFS, {}),
  }));

  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [readingState, setReadingState] = useState<{ bookId: string; chapterIndex: number } | null>(
    null
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(STORAGE_THEME, JSON.stringify(darkMode));
      localStorage.setItem(STORAGE_THEME_MODE, JSON.stringify(themeMode));
    } catch {
      // ignore
    }
  }, [darkMode, themeMode]);

  useEffect(() => {
    document.documentElement.setAttribute('data-accent', accent);
    try {
      localStorage.setItem(STORAGE_ACCENT, JSON.stringify(accent));
    } catch {
      // ignore
    }
  }, [accent]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CATEGORIES, JSON.stringify(categories));
    } catch {
      // ignore
    }
  }, [categories]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_INCOGNITO, JSON.stringify(incognito));
    } catch {
      // ignore
    }
  }, [incognito]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BOOKS, JSON.stringify(books));
    } catch {
      // ignore
    }
  }, [books]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_REPOS, JSON.stringify(repositories));
    } catch {
      // ignore
    }
  }, [repositories]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_GLOSSARY, JSON.stringify(glossary));
    } catch {
      // ignore
    }
  }, [glossary]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_READING_HISTORY, JSON.stringify(readingHistory));
    } catch {
      // ignore
    }
  }, [readingHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_READER_PREFS, JSON.stringify(readerPrefs));
    } catch {
      // ignore
    }
  }, [readerPrefs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LIBRARY_PREFS, JSON.stringify(libraryPrefs));
    } catch {
      // ignore
    }
  }, [libraryPrefs]);

  const handleOpenBook = (bookId: string, chapterIndex?: number) => {
    const book = books.find((b) => b.id === bookId);
    if (!book) return;
    const idx = Math.min(
      Math.max(0, chapterIndex ?? book.lastChapterIndex ?? 0),
      Math.max(0, book.chapters.length - 1)
    );
    const ch = book.chapters[idx];
    setBooks((prev) =>
      prev.map((b) =>
        b.id === bookId ? { ...b, lastChapterIndex: idx, updatedAt: new Date().toISOString() } : b
      )
    );
    if (!incognito && ch) {
      setReadingHistory((prev) => {
        const filtered = prev.filter((item) => item.bookId !== bookId || item.chapterIndex !== idx);
        return [
          {
            id: `rh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            bookId,
            bookTitle: book.title,
            coverUrl: book.coverUrl,
            chapterIndex: idx,
            chapterTitle: ch.title,
            readAt: new Date().toISOString(),
          },
          ...filtered.slice(0, 99),
        ];
      });
    }
    setReadingState({ bookId, chapterIndex: idx });
  };

  const handleAddBook = (newBook: NovelBook, openImmediately = false) => {
    setBooks((prev) => {
      const exists = prev.some((b) => b.id === newBook.id);
      if (exists) {
        return prev.map((b) =>
          b.id === newBook.id ? { ...b, updatedAt: new Date().toISOString() } : b
        );
      }
      return [newBook, ...prev];
    });
    if (openImmediately) {
      setSelectedBookId(newBook.id);
    }
  };

  const handleUpdateBook = (bookId: string, patch: Partial<NovelBook>) => {
    setBooks((prev) =>
      prev.map((book) =>
        book.id === bookId ? { ...book, ...patch, updatedAt: new Date().toISOString() } : book
      )
    );
  };

  const handleToggleChapterRead = (bookId: string, chapterIndex: number) => {
    setBooks((prev) =>
      prev.map((book) => {
        if (book.id !== bookId) return book;
        const current = new Set(book.readChapters || []);
        if (current.has(chapterIndex)) current.delete(chapterIndex);
        else current.add(chapterIndex);
        return { ...book, readChapters: Array.from(current).sort((a, b) => a - b) };
      })
    );
  };

  const handleMarkChapterRead = (bookId: string, chapterIndex: number) => {
    setBooks((prev) =>
      prev.map((book) => {
        if (book.id !== bookId) return book;
        const current = new Set(book.readChapters || []);
        if (current.has(chapterIndex)) return book;
        current.add(chapterIndex);
        return { ...book, readChapters: Array.from(current).sort((a, b) => a - b) };
      })
    );
  };

  const handleToggleBookmark = (bookId: string, chapterIndex: number) => {
    setBooks((prev) =>
      prev.map((book) => {
        if (book.id !== bookId) return book;
        const existing = book.bookmarks || [];
        const found = existing.some((b) => b.chapterIndex === chapterIndex);
        if (found) {
          return { ...book, bookmarks: existing.filter((b) => b.chapterIndex !== chapterIndex) };
        }
        const ch = book.chapters[chapterIndex];
        return {
          ...book,
          bookmarks: [
            {
              id: `bm-${Date.now()}`,
              chapterIndex,
              chapterTitle: ch?.title || `الفصل ${chapterIndex + 1}`,
              note: '',
              createdAt: new Date().toISOString(),
            },
            ...existing,
          ],
        };
      })
    );
  };

  const handleDeleteBookmark = (bookId: string, bookmarkId: string) => {
    setBooks((prev) =>
      prev.map((book) =>
        book.id === bookId
          ? { ...book, bookmarks: (book.bookmarks || []).filter((b) => b.id !== bookmarkId) }
          : book
      )
    );
  };

  const handleUpdateBookChapter = (
    bookId: string,
    chapterIndex: number,
    patch: Partial<NovelBook['chapters'][number]>
  ) => {
    setBooks((prev) =>
      prev.map((book) => {
        if (book.id !== bookId) return book;
        const nextChapters = book.chapters.map((ch, i) =>
          i === chapterIndex ? { ...ch, ...patch } : ch
        );
        return { ...book, chapters: nextChapters, updatedAt: new Date().toISOString() };
      })
    );
  };

  const handleAppendNextWebChapter = async (bookId: string, nextUrl: string) => {
    const res = await fetch('/api/sources/fetch-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Midad-Client': 'studio' },
      body: JSON.stringify({ url: nextUrl }),
    });
    const data = await res.json();
    if (!res.ok || !data?.content) throw new Error(data?.error || 'تعذّر جلب الفصل التالي.');

    let newIndex = 0;
    setBooks((prev) =>
      prev.map((book) => {
        if (book.id !== bookId) return book;
        const nextChapters = [
          ...book.chapters,
          {
            id: `web-ch-${Date.now()}`,
            title: data.title || `الفصل ${book.chapters.length + 1}`,
            content: data.content,
            sourceUrl: data.url,
            nextUrl: data.nextUrl,
            prevUrl: data.prevUrl,
          },
        ];
        newIndex = nextChapters.length - 1;
        return {
          ...book,
          chapters: nextChapters,
          lastChapterIndex: newIndex,
          updatedAt: new Date().toISOString(),
        };
      })
    );
    setReadingState({ bookId, chapterIndex: newIndex });
  };

  const handleAddGlossaryEntry = (entry: Omit<GlossaryEntry, 'id'>) => {
    setGlossary((prev) => {
      const exists = prev.some((item) => item.source.toLowerCase() === entry.source.toLowerCase());
      if (exists) {
        return prev.map((item) =>
          item.source.toLowerCase() === entry.source.toLowerCase() ? { ...item, ...entry } : item
        );
      }
      return [{ ...entry, id: `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` }, ...prev];
    });
  };

  const handleAddManyGlossary = (entries: Array<Omit<GlossaryEntry, 'id'>>) => {
    setGlossary((prev) => {
      const next = [...prev];
      for (const entry of entries) {
        const idx = next.findIndex((i) => i.source.toLowerCase() === entry.source.toLowerCase());
        if (idx >= 0) next[idx] = { ...next[idx], ...entry };
        else next.unshift({ ...entry, id: `g-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` });
      }
      return next;
    });
  };

  const handleExportBackup = () => {
    const payload = {
      app: 'aghilas',
      version: 3,
      exportedAt: new Date().toISOString(),
      books,
      categories,
      repositories,
      glossary,
      readingHistory,
      readerPrefs,
      libraryPrefs,
      themeMode,
      accent,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aghilas-backup-${todayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = async (file: File) => {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.books)) {
      throw new Error('صيغة ملف النسخة الاحتياطية غير صحيحة.');
    }
    setBooks(parsed.books as NovelBook[]);
    if (Array.isArray(parsed.categories) && parsed.categories.length > 0) {
      setCategories(parsed.categories as CustomCategory[]);
    }
    if (Array.isArray(parsed.repositories)) setRepositories(parsed.repositories as CustomRepository[]);
    if (Array.isArray(parsed.glossary)) setGlossary(parsed.glossary as GlossaryEntry[]);
    if (Array.isArray(parsed.readingHistory)) {
      setReadingHistory(parsed.readingHistory as ReadingHistoryEntry[]);
    }
    if (parsed.readerPrefs && typeof parsed.readerPrefs === 'object') {
      setReaderPrefs((prev) => ({ ...prev, ...parsed.readerPrefs }));
    }
    if (parsed.libraryPrefs && typeof parsed.libraryPrefs === 'object') {
      setLibraryPrefs((prev) => ({ ...prev, ...parsed.libraryPrefs }));
    }
    if (parsed.themeMode === 'dark' || parsed.themeMode === 'light' || parsed.themeMode === 'system') {
      setThemeMode(parsed.themeMode);
    }
    if (
      parsed.accent === 'midnight' ||
      parsed.accent === 'emerald' ||
      parsed.accent === 'gold' ||
      parsed.accent === 'lavender' ||
      parsed.accent === 'crimson'
    ) {
      setAccent(parsed.accent);
    }
  };

  const allBookmarks = books.flatMap((book) =>
    (book.bookmarks || []).map((bm) => ({ ...bm, bookId: book.id, bookTitle: book.title }))
  );

  const activeBook = readingState ? books.find((b) => b.id === readingState.bookId) || null : null;
  const detailBook = selectedBookId ? books.find((b) => b.id === selectedBookId) || null : null;

  return (
    <div className="flex min-h-screen bg-[#f8f9fc] text-slate-900 dark:bg-[#0b0d12] dark:text-[#eceef4]">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setSelectedBookId(null);
          setMoreSubView('none');
          setActiveTab(tab);
        }}
        booksCount={books.length}
        historyCount={readingHistory.length}
        darkMode={darkMode}
        onToggleDarkMode={() => setThemeMode(darkMode ? 'light' : 'dark')}
      />

      <div className="flex min-w-0 flex-1 flex-col pb-[72px] lg:pb-0">
        {!isOnline && (
          <div className="flex items-center justify-center gap-2 bg-[var(--ireader-accent)] px-4 py-1.5 text-xs font-medium text-[var(--ireader-on-accent)]">
            <WifiOff className="h-3.5 w-3.5" />
            <span>وضع عدم الاتصال — الفصول المحفوظة متاحة للقراءة.</span>
          </div>
        )}

        <main className="flex-1">
          {activeTab === 'library' && (
            <LibraryView
              books={books}
              categories={categories}
              prefs={libraryPrefs}
              onUpdatePrefs={(patch) => setLibraryPrefs((prev) => ({ ...prev, ...patch }))}
              translatedOnlyMode={downloadedOnly}
              onOpenBookDetail={(id) => setSelectedBookId(id)}
              onContinueBook={handleOpenBook}
              onAddBook={(book) => handleAddBook(book, false)}
              onGoToBrowse={() => setActiveTab('browse')}
              onOpenCategories={() => {
                setActiveTab('more');
                setMoreSubView('categories');
              }}
            />
          )}

          {activeTab === 'updates' && (
            <UpdatesView
              books={books}
              onOpenChapter={handleOpenBook}
              onOpenBookDetail={(id) => setSelectedBookId(id)}
              onRefresh={() => {}}
            />
          )}

          {activeTab === 'history' && (
            <ReadingHistoryView
              entries={readingHistory}
              onResume={handleOpenBook}
              onOpenBookDetail={(id) => setSelectedBookId(id)}
              onRemoveEntry={(id) =>
                setReadingHistory((prev) => prev.filter((item) => item.id !== id))
              }
              onClearAll={() => setReadingHistory([])}
            />
          )}

          {activeTab === 'browse' && (
            <BrowseView
              repositories={repositories}
              onAddRepository={(repo) => setRepositories((prev) => [repo, ...prev])}
              onToggleRepository={(id) =>
                setRepositories((prev) =>
                  prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
                )
              }
              onDeleteRepository={(id) =>
                setRepositories((prev) => prev.filter((r) => r.id !== id))
              }
              onImportBook={handleAddBook}
            />
          )}

          {activeTab === 'more' && moreSubView === 'none' && (
            <MoreView
              darkMode={darkMode}
              onToggleDarkMode={() => setThemeMode(darkMode ? 'light' : 'dark')}
              incognito={incognito}
              onToggleIncognito={() => setIncognito((v) => !v)}
              downloadedOnly={downloadedOnly}
              onToggleDownloadedOnly={() => setDownloadedOnly((v) => !v)}
              booksCount={books.length}
              glossaryCount={glossary.length}
              bookmarksCount={allBookmarks.length}
              onOpenSubView={setMoreSubView}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
            />
          )}

          {activeTab === 'more' && moreSubView !== 'none' && (
            <div className="flex min-h-[calc(100vh-72px)] flex-col">
              <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-slate-200 bg-[#f8f9fc]/95 px-3 backdrop-blur-md dark:border-white/[0.06] dark:bg-[#0b0d12]/95">
                <button
                  type="button"
                  onClick={() => setMoreSubView('none')}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
                  aria-label="رجوع"
                >
                  <ArrowRight className="h-5 w-5" />
                </button>
                <h1 className="text-base font-medium">{MORE_SUBVIEW_TITLES[moreSubView]}</h1>
              </header>

              {moreSubView === 'appearance' && (
                <AppearanceSettingsView
                  themeMode={themeMode}
                  onChangeThemeMode={setThemeMode}
                  accent={accent}
                  onChangeAccent={setAccent}
                  readerPrefs={readerPrefs}
                  onUpdateReaderPrefs={(patch) =>
                    setReaderPrefs((prev) => ({ ...prev, ...patch }))
                  }
                />
              )}

              {moreSubView === 'categories' && (
                <CategoriesManagerView
                  categories={categories}
                  onChangeCategories={setCategories}
                />
              )}

              {moreSubView === 'glossary' && (
                <GlossaryView
                  glossary={glossary}
                  onAddEntry={handleAddGlossaryEntry}
                  onAddManyEntries={handleAddManyGlossary}
                  onDeleteEntry={(id) =>
                    setGlossary((prev) => prev.filter((item) => item.id !== id))
                  }
                  onClearGlossary={() => setGlossary([])}
                />
              )}

              {moreSubView === 'bookmarks' && (
                <div className="mx-auto w-full max-w-2xl px-4 py-4">
                  {allBookmarks.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                      <Bookmark className="mb-3 h-10 w-10 text-slate-300 dark:text-[#2f3646]" />
                      <p className="text-sm font-medium">لا توجد إشارات مرجعية محفوظة</p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-[#9aa0b0]">
                        اضغط على أيقونة الإشارة داخل القارئ لحفظ موضعك.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
                      {allBookmarks
                        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                        .map((bm) => (
                          <div
                            key={bm.id}
                            className="flex min-h-[64px] items-center justify-between gap-3 py-2.5"
                          >
                            <button
                              type="button"
                              onClick={() => handleOpenBook(bm.bookId, bm.chapterIndex)}
                              className="min-w-0 flex-1 text-right"
                            >
                              <p className="truncate text-sm font-medium">{bm.bookTitle}</p>
                              <p className="truncate text-xs text-slate-500 dark:text-[#9aa0b0]">
                                {bm.chapterTitle}
                              </p>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteBookmark(bm.bookId, bm.id)}
                              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-400 hover:text-red-500"
                              aria-label="حذف الإشارة"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Exact IReader Novel Detail Screen */}
      {detailBook && !activeBook && (
        <NovelDetailView
          book={detailBook}
          categories={categories}
          onClose={() => setSelectedBookId(null)}
          onOpenChapter={(idx) => handleOpenBook(detailBook.id, idx)}
          onUpdateBook={(patch) => handleUpdateBook(detailBook.id, patch)}
          onToggleChapterRead={(idx) => handleToggleChapterRead(detailBook.id, idx)}
          onDeleteBook={() => {
            setBooks((prev) => prev.filter((b) => b.id !== detailBook.id));
            setSelectedBookId(null);
            if (readingState?.bookId === detailBook.id) setReadingState(null);
          }}
        />
      )}

      {/* Exact IReader Full-Screen Reader Overlay */}
      {activeBook && readingState && (
        <SmartReaderView
          book={activeBook}
          chapterIndex={readingState.chapterIndex}
          prefs={readerPrefs}
          onUpdatePrefs={(patch) => setReaderPrefs((prev) => ({ ...prev, ...patch }))}
          onClose={() => setReadingState(null)}
          onSelectChapter={(idx) => handleOpenBook(activeBook.id, idx)}
          onUpdateBookChapter={handleUpdateBookChapter}
          onToggleBookmark={handleToggleBookmark}
          onMarkChapterRead={handleMarkChapterRead}
          onAppendNextWebChapter={handleAppendNextWebChapter}
        />
      )}
    </div>
  );
}
