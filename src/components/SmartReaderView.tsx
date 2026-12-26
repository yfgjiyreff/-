import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDownUp,
  ArrowRight,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  List,
  Loader2,
  Pause,
  Play,
  ScrollText,
  Search,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Timer,
  Volume2,
  X,
} from 'lucide-react';
import { exportBookToEpub, exportBookToTxt } from '../lib/epubTools';
import type {
  NovelBook,
  ReaderFont,
  ReaderMode,
  ReaderPrefs,
  ReaderTextAlign,
  ReaderTheme,
} from '../types';

interface SmartReaderViewProps {
  book: NovelBook;
  chapterIndex: number;
  prefs: ReaderPrefs;
  onUpdatePrefs: (patch: Partial<ReaderPrefs>) => void;
  onClose: () => void;
  onSelectChapter: (index: number) => void;
  onUpdateBookChapter: (
    bookId: string,
    chapterIndex: number,
    patch: Partial<NovelBook['chapters'][number]>
  ) => void;
  onToggleBookmark: (bookId: string, chapterIndex: number) => void;
  onMarkChapterRead: (bookId: string, chapterIndex: number) => void;
  onAppendNextWebChapter: (bookId: string, nextUrl: string) => Promise<void>;
}

const THEME_PALETTES: Record<
  Exclude<ReaderTheme, 'custom'>,
  { label: string; bg: string; text: string; bar: string; border: string; muted: string; highlight: string }
> = {
  light: {
    label: 'نهاري',
    bg: '#fcfcfd',
    text: '#111827',
    bar: 'rgba(255,255,255,0.96)',
    border: 'rgba(15,23,42,0.1)',
    muted: '#64748b',
    highlight: 'rgba(37,99,235,0.12)',
  },
  sepia: {
    label: 'سيبيا',
    bg: '#f4ecd8',
    text: '#3b2f1f',
    bar: 'rgba(239,228,202,0.96)',
    border: 'rgba(59,47,31,0.14)',
    muted: '#6e5b42',
    highlight: 'rgba(180,83,9,0.14)',
  },
  mint: {
    label: 'نعناعي',
    bg: '#e7f3ec',
    text: '#173026',
    bar: 'rgba(220,238,227,0.96)',
    border: 'rgba(23,48,38,0.12)',
    muted: '#416655',
    highlight: 'rgba(5,150,105,0.14)',
  },
  slate: {
    label: 'ليلي',
    bg: '#141b24',
    text: '#e2e8f0',
    bar: 'rgba(15,22,32,0.96)',
    border: 'rgba(255,255,255,0.08)',
    muted: '#94a3b8',
    highlight: 'rgba(138,180,248,0.18)',
  },
  oled: {
    label: 'OLED',
    bg: '#000000',
    text: '#e4e4e7',
    bar: 'rgba(8,8,10,0.96)',
    border: 'rgba(255,255,255,0.1)',
    muted: '#a1a1aa',
    highlight: 'rgba(138,180,248,0.2)',
  },
};

function splitParagraphs(text: string): string[] {
  return text
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function getClockTime(): string {
  try {
    return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(
      new Date()
    );
  } catch {
    return '';
  }
}

export function SmartReaderView({
  book,
  chapterIndex,
  prefs,
  onUpdatePrefs,
  onClose,
  onSelectChapter,
  onUpdateBookChapter,
  onToggleBookmark,
  onMarkChapterRead,
  onAppendNextWebChapter,
}: SmartReaderViewProps) {
  const chapter = book.chapters[chapterIndex];

  const palette = useMemo(() => {
    if (prefs.theme === 'custom') {
      const bg = prefs.customBg || '#0b0d12';
      const text = prefs.customText || '#eceef4';
      return {
        label: 'مخصص',
        bg,
        text,
        bar: bg,
        border: 'rgba(148,163,184,0.22)',
        muted: text,
        highlight: prefs.customHighlight || 'rgba(138,180,248,0.22)',
      };
    }
    return THEME_PALETTES[prefs.theme];
  }, [prefs.theme, prefs.customBg, prefs.customText, prefs.customHighlight]);

  const [chromeVisible, setChromeVisible] = useState(true);
  const [activeSheet, setActiveSheet] = useState<'none' | 'settings' | 'chapters'>('none');
  const [settingsTab, setSettingsTab] = useState<'text' | 'color' | 'general'>('text');
  const [chapterSearch, setChapterSearch] = useState('');
  const [chaptersDesc, setChaptersDesc] = useState(false);

  const [scrollPct, setScrollPct] = useState(0);
  const [clock, setClock] = useState(getClockTime);
  const [peekIndex, setPeekIndex] = useState<number | null>(null);

  // Auto-scroll state
  const [isAutoScrolling, setIsAutoScrolling] = useState(false);
  const autoScrollRef = useRef<number | null>(null);

  // Web next-chapter fetch state
  const [isFetchingNextWeb, setIsFetchingNextWeb] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Enhanced TTS Player state
  const [ttsOpen, setTtsOpen] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingIndex, setSpeakingIndex] = useState<number>(0);
  const [sleepMinutes, setSleepMinutes] = useState<number>(0);
  const [sleepEndsAt, setSleepEndsAt] = useState<number | null>(null);
  const ttsCancelRef = useRef(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  const readingMode: ReaderMode = prefs.readingMode ?? 'continuous';
  const fontWeight = prefs.fontWeight ?? 400;
  const paragraphSpacing = prefs.paragraphSpacing ?? 18;
  const letterSpacing = prefs.letterSpacing ?? 0;
  const paddingX = prefs.paddingX ?? 20;
  const paddingY = prefs.paddingY ?? 24;
  const textAlign: ReaderTextAlign = prefs.textAlign ?? 'right';
  const tapZonesEnabled = prefs.tapZones !== false;
  const autoScrollSpeed = prefs.autoScrollSpeed ?? 3;
  const ttsPitch = prefs.ttsPitch ?? 1;
  const ttsAutoNext = prefs.ttsAutoNext !== false;

  const activeContent = useMemo(() => {
    if (!chapter) return '';
    if (prefs.showTranslated && chapter.translatedContent?.trim()) return chapter.translatedContent;
    return chapter.content;
  }, [chapter, prefs.showTranslated]);

  const isArabicDisplay = /[\u0600-\u06FF]/.test(activeContent);
  const displayParagraphs = useMemo(() => splitParagraphs(activeContent), [activeContent]);
  const originalParagraphs = useMemo(
    () => splitParagraphs(chapter?.content || ''),
    [chapter?.content]
  );

  const isBookmarked = useMemo(
    () => (book.bookmarks || []).some((b) => b.chapterIndex === chapterIndex),
    [book.bookmarks, chapterIndex]
  );
  const readSet = useMemo(() => new Set(book.readChapters || []), [book.readChapters]);

  useEffect(() => {
    const id = window.setInterval(() => setClock(getClockTime()), 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!prefs.customFontDataUrl || prefs.font !== 'custom') return;
    const face = new FontFace('AghilasCustomFont', `url(${prefs.customFontDataUrl})`);
    face
      .load()
      .then((loaded) => document.fonts.add(loaded))
      .catch(() => {});
  }, [prefs.customFontDataUrl, prefs.font]);

  useEffect(() => {
    let mounted = true;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };
    const manageWakeLock = async () => {
      try {
        if (prefs.keepScreenOn && nav.wakeLock) {
          const lock = await nav.wakeLock.request('screen');
          if (mounted) wakeLockRef.current = lock;
          else await lock.release();
        } else if (wakeLockRef.current) {
          await wakeLockRef.current.release();
          wakeLockRef.current = null;
        }
      } catch {
        // fail gracefully
      }
    };
    void manageWakeLock();
    return () => {
      mounted = false;
      if (wakeLockRef.current) {
        void wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, [prefs.keepScreenOn]);

  useEffect(() => {
    if (!isAutoScrolling || readingMode !== 'continuous') {
      if (autoScrollRef.current !== null) {
        cancelAnimationFrame(autoScrollRef.current);
        autoScrollRef.current = null;
      }
      return;
    }
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      const el = scrollContainerRef.current;
      if (el) {
        el.scrollTop += autoScrollSpeed * 0.022 * dt;
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) {
          setIsAutoScrolling(false);
          return;
        }
      }
      autoScrollRef.current = requestAnimationFrame(step);
    };
    autoScrollRef.current = requestAnimationFrame(step);
    return () => {
      if (autoScrollRef.current !== null) {
        cancelAnimationFrame(autoScrollRef.current);
        autoScrollRef.current = null;
      }
    };
  }, [isAutoScrolling, autoScrollSpeed, readingMode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (prefs.volumeKeyNav === false) return;
      if (
        (e.target as HTMLElement)?.tagName === 'INPUT' ||
        (e.target as HTMLElement)?.tagName === 'SELECT'
      ) {
        return;
      }
      const el = scrollContainerRef.current;
      if (!el) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        el.scrollBy({ top: el.clientHeight * 0.8, behavior: 'smooth' });
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        el.scrollBy({ top: -el.clientHeight * 0.8, behavior: 'smooth' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [prefs.volumeKeyNav]);

  useEffect(() => {
    if (!sleepEndsAt || !isSpeaking) return;
    const id = window.setInterval(() => {
      if (Date.now() >= sleepEndsAt) {
        stopTTS();
        setSleepEndsAt(null);
        setSleepMinutes(0);
      }
    }, 5000);
    return () => window.clearInterval(id);
  }, [sleepEndsAt, isSpeaking]);

  const stopTTS = (closeDock = false) => {
    ttsCancelRef.current = true;
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // ignore
    }
    setIsSpeaking(false);
    if (closeDock) setTtsOpen(false);
  };

  useEffect(() => {
    return () => {
      stopTTS(true);
    };
  }, []);

  useEffect(() => {
    setPeekIndex(null);
    setError(null);
    setScrollPct(0);
    setIsAutoScrolling(false);
    stopTTS(false);
    setSpeakingIndex(0);
    if (scrollContainerRef.current) scrollContainerRef.current.scrollTop = 0;
  }, [chapterIndex, book.id]);

  // Fetch web chapter lazily if URL-only
  useEffect(() => {
    if (!chapter || chapter.content.trim() || !chapter.sourceUrl) return;
    let active = true;
    fetch('/api/sources/fetch-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Midad-Client': 'studio' },
      body: JSON.stringify({ url: chapter.sourceUrl }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.content) {
          onUpdateBookChapter(book.id, chapterIndex, {
            content: data.content,
            nextUrl: data.nextUrl || chapter.nextUrl,
            prevUrl: data.prevUrl || chapter.prevUrl,
          });
        }
      })
      .catch(() => {
        if (active) setError('تعذّر تحميل نص هذا الفصل من الرابط.');
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapter?.id, chapter?.sourceUrl]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    if (max <= 20) {
      setScrollPct(100);
      return;
    }
    const pct = Math.min(100, Math.max(0, Math.round((el.scrollTop / max) * 100)));
    setScrollPct(pct);
    if (pct >= 92 && !readSet.has(chapterIndex)) {
      onMarkChapterRead(book.id, chapterIndex);
    }
  };

  const handleCanvasTap = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a, p[data-peekable="true"], p[data-tts-tap="true"]')) {
      return;
    }
    if (!tapZonesEnabled && readingMode !== 'paged') {
      setChromeVisible((v) => !v);
      return;
    }
    const width = window.innerWidth;
    const x = e.clientX;
    if (x >= width * 0.22 && x <= width * 0.78) {
      setChromeVisible((v) => !v);
      return;
    }
    const el = scrollContainerRef.current;
    if (el) {
      const step = readingMode === 'paged' ? el.clientHeight * 0.92 : el.clientHeight * 0.75;
      el.scrollBy({
        top: x < width * 0.22 ? step : -step,
        behavior: readingMode === 'paged' ? 'auto' : 'smooth',
      });
    }
  };

  const speakParagraphFrom = (startIdx: number) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setError('ميزة القراءة الصوتية غير مدعومة في هذا المتصفح.');
      return;
    }
    const cleanParagraphs = displayParagraphs
      .map((p) => p.replace(/\[[^\]]{1,80}\]/g, '').trim())
      .filter(Boolean);
    if (cleanParagraphs.length === 0) return;

    const clamped = Math.min(Math.max(0, startIdx), cleanParagraphs.length - 1);
    window.speechSynthesis.cancel();
    ttsCancelRef.current = false;
    setTtsOpen(true);
    setIsSpeaking(true);

    const next = (idx: number) => {
      if (ttsCancelRef.current) {
        setIsSpeaking(false);
        return;
      }
      if (idx >= cleanParagraphs.length) {
        setIsSpeaking(false);
        if (ttsAutoNext && chapterIndex + 1 < book.chapters.length) {
          onMarkChapterRead(book.id, chapterIndex);
          onSelectChapter(chapterIndex + 1);
        }
        return;
      }
      setSpeakingIndex(idx);
      const utterance = new SpeechSynthesisUtterance(cleanParagraphs[idx]);
      utterance.lang = isArabicDisplay ? 'ar-SA' : 'en-US';
      utterance.rate = prefs.ttsRate;
      utterance.pitch = ttsPitch;
      utterance.onend = () => next(idx + 1);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    };

    next(clamped);
  };

  const handleToggleTTS = () => {
    if (isSpeaking) stopTTS(false);
    else speakParagraphFrom(speakingIndex);
  };

  const handleCycleSleepTimer = () => {
    const options = [0, 5, 15, 30];
    const nextIdx = (options.indexOf(sleepMinutes) + 1) % options.length;
    const mins = options[nextIdx];
    setSleepMinutes(mins);
    setSleepEndsAt(mins > 0 ? Date.now() + mins * 60 * 1000 : null);
  };

  const handleExport = async (format: 'epub' | 'txt') => {
    const blob =
      format === 'epub' ? await exportBookToEpub(book, true) : exportBookToTxt(book, true);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${book.title.replace(/[^\p{L}\p{N}\-_]+/gu, '-').slice(0, 40) || 'aghilas'}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleNextChapter = async () => {
    if (chapterIndex + 1 < book.chapters.length) {
      onMarkChapterRead(book.id, chapterIndex);
      onSelectChapter(chapterIndex + 1);
      return;
    }
    if (chapter?.nextUrl) {
      setIsFetchingNextWeb(true);
      setError(null);
      try {
        await onAppendNextWebChapter(book.id, chapter.nextUrl);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذّر جلب الفصل التالي.');
      } finally {
        setIsFetchingNextWeb(false);
      }
    }
  };

  const filteredChapters = useMemo(() => {
    const q = chapterSearch.trim().toLowerCase();
    const mapped = book.chapters.map((ch, idx) => ({ ch, idx }));
    const filtered = q ? mapped.filter(({ ch }) => ch.title.toLowerCase().includes(q)) : mapped;
    return chaptersDesc ? [...filtered].reverse() : filtered;
  }, [book.chapters, chapterSearch, chaptersDesc]);

  if (!chapter) return null;

  const fontFamilyCss =
    prefs.font === 'custom' && prefs.customFontName
      ? '"AghilasCustomFont", var(--font-literary)'
      : prefs.font === 'amiri'
        ? 'var(--font-literary)'
        : 'var(--font-sans)';

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col select-text"
      style={{ backgroundColor: palette.bg, color: palette.text }}
    >
      {/* Top Bar */}
      <header
        className={`fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between gap-2 border-b px-2 backdrop-blur-md transition-transform duration-200 sm:px-4 ${
          chromeVisible ? 'translate-y-0' : '-translate-y-full'
        }`}
        style={{ backgroundColor: palette.bar, borderColor: palette.border }}
      >
        <div className="flex min-w-0 items-center gap-1">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-black/10 dark:hover:bg-white/10"
            aria-label="رجوع"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
          <button
            type="button"
            disabled={chapterIndex <= 0}
            onClick={() => onSelectChapter(chapterIndex - 1)}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-black/10 disabled:opacity-30 dark:hover:bg-white/10"
            aria-label="الفصل السابق"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setActiveSheet('chapters')}
          className="min-w-0 flex-1 truncate px-1 text-center text-sm font-medium sm:text-base"
        >
          {chapter.title}
        </button>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            disabled={chapterIndex + 1 >= book.chapters.length && !chapter.nextUrl}
            onClick={handleNextChapter}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/10 disabled:opacity-30 dark:hover:bg-white/10"
            aria-label="الفصل التالي"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => onToggleBookmark(book.id, chapterIndex)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/10 dark:hover:bg-white/10"
            aria-label="إشارة مرجعية"
          >
            <Bookmark
              className="h-[18px] w-[18px]"
              style={
                isBookmarked ? { fill: 'var(--ireader-accent)', color: 'var(--ireader-accent)' } : undefined
              }
            />
          </button>
        </div>
      </header>

      {/* Floating Auto-Scroll Mini Pill */}
      {isAutoScrolling && (
        <button
          type="button"
          onClick={() => setIsAutoScrolling(false)}
          className="fixed right-3 top-[68px] z-20 inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--ireader-accent)] px-3 text-xs font-semibold text-[var(--ireader-on-accent)] shadow-lg"
        >
          <Pause className="h-3.5 w-3.5" />
          <span>إيقاف التمرير ({autoScrollSpeed})</span>
        </button>
      )}

      {/* Reading Canvas */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        onClick={handleCanvasTap}
        className="midad-scroll flex-1 overflow-y-auto"
        style={{
          paddingLeft: `${paddingX}px`,
          paddingRight: `${paddingX}px`,
          paddingTop: `${56 + paddingY}px`,
          paddingBottom: `${96 + paddingY}px`,
        }}
      >
        <article className="mx-auto w-full max-w-[740px]">
          <div className="mb-6 border-b pb-4" style={{ borderColor: palette.border }}>
            <h1 className="font-literary text-2xl font-bold leading-snug sm:text-3xl">
              {chapter.title}
            </h1>
            {chapter.translatedContent && (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onUpdatePrefs({ showTranslated: !prefs.showTranslated })}
                  className="inline-flex min-h-[34px] items-center rounded-full border px-3.5 text-xs font-medium"
                  style={{ borderColor: palette.border }}
                >
                  {prefs.showTranslated ? 'عرض النص الأصلي' : 'عرض النص المحفوظ بالعربية'}
                </button>
              </div>
            )}
          </div>

          {error && (
            <div className="mb-5 flex items-start gap-2 rounded-lg border border-red-400/50 bg-red-500/10 px-4 py-3 text-xs text-red-500">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div
            dir={isArabicDisplay ? 'rtl' : 'ltr'}
            style={{
              fontFamily: fontFamilyCss,
              fontSize: `${prefs.fontSize}px`,
              fontWeight,
              lineHeight: prefs.lineHeight,
              letterSpacing: `${letterSpacing}px`,
              textAlign,
            }}
          >
            {displayParagraphs.map((para, idx) => {
              const isHighlighted = ttsOpen && speakingIndex === idx;
              const orig = originalParagraphs[idx];
              const canPeek = Boolean(
                chapter.translatedContent && prefs.showTranslated && orig && !prefs.bilingualMode
              );
              const showBilingual = Boolean(
                prefs.bilingualMode && chapter.translatedContent && prefs.showTranslated && orig
              );
              const isPeeking = peekIndex === idx;

              return (
                <div key={`${chapter.id}-${idx}`} style={{ marginBottom: `${paragraphSpacing}px` }}>
                  <p
                    data-peekable={canPeek ? 'true' : undefined}
                    data-tts-tap={ttsOpen ? 'true' : undefined}
                    onClick={(e) => {
                      if (ttsOpen) {
                        e.stopPropagation();
                        speakParagraphFrom(idx);
                        return;
                      }
                      if (canPeek) {
                        e.stopPropagation();
                        setPeekIndex(isPeeking ? null : idx);
                      }
                    }}
                    className={`rounded px-1 transition-colors ${canPeek || ttsOpen ? 'cursor-pointer' : ''}`}
                    style={isHighlighted ? { backgroundColor: palette.highlight } : undefined}
                  >
                    {para}
                  </p>
                  {(isPeeking || showBilingual) && orig && (
                    <p
                      dir="auto"
                      className="mt-2 rounded-lg border px-3.5 py-2 font-sans text-xs leading-6"
                      style={{ borderColor: palette.border, opacity: 0.72 }}
                    >
                      {orig}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* End of chapter */}
          <div className="mt-10 border-t pt-6 text-center" style={{ borderColor: palette.border }}>
            <p className="mb-3 text-xs opacity-65">نهاية {chapter.title}</p>
            <button
              type="button"
              disabled={
                isFetchingNextWeb ||
                (chapterIndex + 1 >= book.chapters.length && !chapter.nextUrl)
              }
              onClick={handleNextChapter}
              className="inline-flex min-h-[46px] w-full max-w-sm items-center justify-center gap-2 rounded-full bg-[var(--ireader-accent)] px-5 text-sm font-semibold text-[var(--ireader-on-accent)] disabled:opacity-40"
            >
              {isFetchingNextWeb ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <span>
                  {chapterIndex + 1 < book.chapters.length
                    ? `الفصل التالي: ${book.chapters[chapterIndex + 1].title}`
                    : chapter.nextUrl
                      ? 'جلب الفصل التالي من الويب'
                      : 'وصلت إلى آخر فصل محفوظ'}
                </span>
              )}
              {chapterIndex + 1 < book.chapters.length && <ChevronLeft className="h-4 w-4" />}
            </button>
          </div>
        </article>
      </div>

      {/* Dedicated IReader TTS Audio Dock */}
      {ttsOpen && (
        <div
          className="fixed inset-x-0 bottom-0 z-40 border-t px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-md"
          style={{ backgroundColor: palette.bar, borderColor: palette.border }}
        >
          <div className="mx-auto max-w-lg space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="tabular-nums opacity-80">
                الاستماع الصوتي · فقرة {speakingIndex + 1} / {Math.max(1, displayParagraphs.length)}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCycleSleepTimer}
                  className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] tabular-nums"
                  style={{ borderColor: palette.border }}
                  title="مؤقت النوم"
                >
                  <Timer className="h-3 w-3" />
                  <span>{sleepMinutes > 0 ? `${sleepMinutes} د` : 'مؤقت'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => stopTTS(true)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-white/10"
                  aria-label="إغلاق مشغل الصوت"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => speakParagraphFrom(Math.max(0, speakingIndex - 1))}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10"
                aria-label="الفقرة السابقة"
              >
                <SkipForward className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={handleToggleTTS}
                className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--ireader-accent)] text-[var(--ireader-on-accent)]"
                aria-label={isSpeaking ? 'إيقاف مؤقت' : 'تشغيل'}
              >
                {isSpeaking ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 fill-current" />}
              </button>
              <button
                type="button"
                onClick={() =>
                  speakParagraphFrom(Math.min(displayParagraphs.length - 1, speakingIndex + 1))
                }
                className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10"
                aria-label="الفقرة التالية"
              >
                <SkipBack className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-[11px]">
              <label className="flex items-center gap-2">
                <span className="shrink-0 tabular-nums opacity-75">السرعة {prefs.ttsRate}x</span>
                <input
                  type="range"
                  min={0.75}
                  max={2}
                  step={0.25}
                  value={prefs.ttsRate}
                  onChange={(e) => onUpdatePrefs({ ttsRate: Number(e.target.value) })}
                  className="flex-1"
                  style={{ accentColor: 'var(--ireader-accent)' }}
                />
              </label>
              <label className="flex items-center gap-2">
                <span className="shrink-0 tabular-nums opacity-75">النبرة {ttsPitch}</span>
                <input
                  type="range"
                  min={0.8}
                  max={1.2}
                  step={0.1}
                  value={ttsPitch}
                  onChange={(e) => onUpdatePrefs({ ttsPitch: Number(e.target.value) })}
                  className="flex-1"
                  style={{ accentColor: 'var(--ireader-accent)' }}
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Persistent Thin Status Footer */}
      {!ttsOpen && (
        <footer
          className="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex h-7 items-center justify-between px-4 text-[10px] tabular-nums opacity-65"
          style={{ backgroundColor: palette.bg }}
        >
          <span className="max-w-[45%] truncate">{chapter.title}</span>
          <span>
            {chapterIndex + 1}/{book.chapters.length} · {scrollPct}%
          </span>
          <span>{clock}</span>
        </footer>
      )}

      {/* Bottom Control Bar */}
      {!ttsOpen && (
        <div
          className={`fixed inset-x-0 bottom-0 z-30 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur-md transition-transform duration-200 ${
            chromeVisible ? 'translate-y-0' : 'translate-y-full'
          }`}
          style={{ backgroundColor: palette.bar, borderColor: palette.border }}
        >
          <div className="mx-auto flex max-w-[760px] items-center gap-3 px-4 pt-2.5 pb-1">
            <button
              type="button"
              disabled={chapterIndex <= 0}
              onClick={() => onSelectChapter(chapterIndex - 1)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full disabled:opacity-30"
              aria-label="الفصل السابق"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <input
              type="range"
              min={0}
              max={Math.max(0, book.chapters.length - 1)}
              value={chapterIndex}
              onChange={(e) => onSelectChapter(Number(e.target.value))}
              aria-label="شريط الفصول"
              className="h-1.5 flex-1 cursor-pointer"
              style={{ accentColor: 'var(--ireader-accent)' }}
            />
            <button
              type="button"
              disabled={chapterIndex + 1 >= book.chapters.length && !chapter.nextUrl}
              onClick={handleNextChapter}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full disabled:opacity-30"
              aria-label="الفصل التالي"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          </div>

          <div className="mx-auto grid max-w-[760px] grid-cols-4 px-2 pb-1.5">
            <button
              type="button"
              onClick={() => setActiveSheet('chapters')}
              className="flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-medium hover:bg-white/5"
            >
              <List className="h-[19px] w-[19px]" />
              <span>الفصول</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setChromeVisible(false);
                speakParagraphFrom(speakingIndex);
              }}
              className="flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-medium hover:bg-white/5"
            >
              <Volume2 className="h-[19px] w-[19px]" />
              <span>استماع</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAutoScrolling((v) => !v);
                setChromeVisible(false);
              }}
              className="flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-medium hover:bg-white/5"
              style={isAutoScrolling ? { color: 'var(--ireader-accent)' } : undefined}
            >
              <ScrollText className="h-[19px] w-[19px]" />
              <span>{isAutoScrolling ? 'إيقاف التمرير' : 'تمرير تلقائي'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSheet('settings')}
              className="flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-medium hover:bg-white/5"
            >
              <SlidersHorizontal className="h-[19px] w-[19px]" />
              <span>التخصيص</span>
            </button>
          </div>
        </div>
      )}

      {/* Full IReader GitHub Customization Sheet (Text / Color / General) */}
      {activeSheet === 'settings' && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/55"
          onClick={() => setActiveSheet('none')}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-t-3xl bg-white pb-[calc(1rem+env(safe-area-inset-bottom))] text-slate-900 shadow-2xl dark:bg-[#13161e] dark:text-[#eceef4]"
          >
            <div className="mx-auto my-2.5 h-1 w-10 rounded-full bg-slate-300 dark:bg-white/20" />
            <div className="grid grid-cols-3 border-b border-slate-200 dark:border-white/[0.08]">
              {(
                [
                  ['text', 'الخط والنص'],
                  ['color', 'الألوان'],
                  ['general', 'السلوك'],
                ] as Array<['text' | 'color' | 'general', string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSettingsTab(id)}
                  className={`relative h-11 text-xs font-medium ${
                    settingsTab === id ? 'text-[var(--ireader-accent)]' : 'opacity-65'
                  }`}
                >
                  {label}
                  {settingsTab === id && (
                    <span
                      className="absolute inset-x-6 bottom-0 h-[3px] rounded-t-full"
                      style={{ backgroundColor: 'var(--ireader-accent)' }}
                    />
                  )}
                </button>
              ))}
            </div>

            <div className="midad-scroll max-h-[55vh] space-y-4 overflow-y-auto p-5 text-xs">
              {settingsTab === 'text' && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        ['continuous', 'تمرير متصل'],
                        ['paged', 'صفحات (نقرة يمين/يسار)'],
                      ] as Array<[ReaderMode, string]>
                    ).map(([m, label]) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => onUpdatePrefs({ readingMode: m })}
                        className={`h-10 rounded-xl border font-medium ${
                          readingMode === m
                            ? 'border-[var(--ireader-accent)] bg-[var(--ireader-accent-soft)] text-[var(--ireader-accent)]'
                            : 'border-slate-200 dark:border-white/10'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        ['amiri', 'Amiri الروائي'],
                        ['readex', 'Readex العصري'],
                        ...(prefs.customFontName
                          ? ([['custom', prefs.customFontName]] as Array<[ReaderFont, string]>)
                          : []),
                      ] as Array<[ReaderFont, string]>
                    ).map(([f, label]) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => onUpdatePrefs({ font: f })}
                        className={`flex-1 rounded-xl border px-3 py-2.5 font-medium whitespace-nowrap ${
                          prefs.font === f
                            ? 'border-[var(--ireader-accent)] bg-[var(--ireader-accent-soft)] text-[var(--ireader-accent)]'
                            : 'border-slate-200 dark:border-white/10'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <SliderRow
                    label="حجم الخط"
                    value={prefs.fontSize}
                    unit="px"
                    min={14}
                    max={38}
                    step={1}
                    onChange={(v) => onUpdatePrefs({ fontSize: v })}
                  />
                  <SliderRow
                    label="سُمك الخط"
                    value={fontWeight}
                    min={400}
                    max={700}
                    step={100}
                    onChange={(v) => onUpdatePrefs({ fontWeight: v })}
                  />
                  <SliderRow
                    label="تباعد الأسطر"
                    value={prefs.lineHeight}
                    min={1.4}
                    max={2.8}
                    step={0.1}
                    onChange={(v) => onUpdatePrefs({ lineHeight: Number(v.toFixed(1)) })}
                  />
                  <SliderRow
                    label="المسافة بين الفقرات"
                    value={paragraphSpacing}
                    unit="px"
                    min={6}
                    max={40}
                    step={2}
                    onChange={(v) => onUpdatePrefs({ paragraphSpacing: v })}
                  />
                  <SliderRow
                    label="تباعد الأحرف"
                    value={letterSpacing}
                    unit="px"
                    min={-0.5}
                    max={3}
                    step={0.25}
                    onChange={(v) => onUpdatePrefs({ letterSpacing: v })}
                  />
                  <SliderRow
                    label="الهوامش الجانبية"
                    value={paddingX}
                    unit="px"
                    min={8}
                    max={56}
                    step={4}
                    onChange={(v) => onUpdatePrefs({ paddingX: v })}
                  />
                  <SliderRow
                    label="الهوامش العلوية والسفلية"
                    value={paddingY}
                    unit="px"
                    min={12}
                    max={64}
                    step={4}
                    onChange={(v) => onUpdatePrefs({ paddingY: v })}
                  />

                  <div className="flex items-center justify-between pt-1">
                    <span className="opacity-75">المحاذاة</span>
                    <div className="flex gap-1.5">
                      {(
                        [
                          ['right', 'يمين'],
                          ['justify', 'ضبط'],
                          ['center', 'وسط'],
                          ['left', 'يسار'],
                        ] as Array<[ReaderTextAlign, string]>
                      ).map(([al, label]) => (
                        <button
                          key={al}
                          type="button"
                          onClick={() => onUpdatePrefs({ textAlign: al })}
                          className={`rounded-lg px-2.5 py-1.5 ${
                            textAlign === al
                              ? 'bg-[var(--ireader-accent)] font-semibold text-[var(--ireader-on-accent)]'
                              : 'bg-slate-100 dark:bg-white/10'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {settingsTab === 'color' && (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      ['light', 'sepia', 'mint', 'slate', 'oled'] as Array<
                        Exclude<ReaderTheme, 'custom'>
                      >
                    ).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => onUpdatePrefs({ theme: t })}
                        className={`rounded-xl border py-3 font-medium ${
                          prefs.theme === t
                            ? 'ring-2 ring-[var(--ireader-accent)]'
                            : 'border-slate-300 dark:border-white/10'
                        }`}
                        style={{
                          backgroundColor: THEME_PALETTES[t].bg,
                          color: THEME_PALETTES[t].text,
                        }}
                      >
                        {THEME_PALETTES[t].label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePrefs({
                          theme: 'custom',
                          customBg: prefs.customBg || '#11161f',
                          customText: prefs.customText || '#dde3ee',
                        })
                      }
                      className={`rounded-xl border py-3 font-medium ${
                        prefs.theme === 'custom'
                          ? 'border-[var(--ireader-accent)] ring-2 ring-[var(--ireader-accent)]'
                          : 'border-dashed border-slate-400 dark:border-white/25'
                      }`}
                    >
                      مخصص
                    </button>
                  </div>

                  <div className="space-y-3 rounded-xl border border-slate-200 p-3.5 dark:border-white/10">
                    <p className="font-medium opacity-80">تخصيص الألوان يدوياً</p>
                    <label className="flex items-center justify-between">
                      <span>لون الخلفية</span>
                      <input
                        type="color"
                        value={prefs.customBg || '#0b0d12'}
                        onChange={(e) => onUpdatePrefs({ theme: 'custom', customBg: e.target.value })}
                        className="h-8 w-14 cursor-pointer rounded border-0 bg-transparent"
                      />
                    </label>
                    <label className="flex items-center justify-between">
                      <span>لون النص</span>
                      <input
                        type="color"
                        value={prefs.customText || '#eceef4'}
                        onChange={(e) => onUpdatePrefs({ theme: 'custom', customText: e.target.value })}
                        className="h-8 w-14 cursor-pointer rounded border-0 bg-transparent"
                      />
                    </label>
                  </div>
                </>
              )}

              {settingsTab === 'general' && (
                <>
                  <div className="space-y-2 rounded-xl border border-slate-200 p-3.5 dark:border-white/10">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">التمرير التلقائي</span>
                      <button
                        type="button"
                        onClick={() => {
                          setIsAutoScrolling((v) => !v);
                          setActiveSheet('none');
                        }}
                        className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--ireader-accent)] px-3 text-[11px] font-semibold text-[var(--ireader-on-accent)]"
                      >
                        {isAutoScrolling ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                        <span>{isAutoScrolling ? 'إيقاف' : 'تشغيل'}</span>
                      </button>
                    </div>
                    <SliderRow
                      label="سرعة التمرير"
                      value={autoScrollSpeed}
                      min={1}
                      max={10}
                      step={1}
                      onChange={(v) => onUpdatePrefs({ autoScrollSpeed: v })}
                    />
                  </div>

                  <ToggleRow
                    checked={Boolean(prefs.keepScreenOn)}
                    onToggle={() => onUpdatePrefs({ keepScreenOn: !prefs.keepScreenOn })}
                    title="إبقاء الشاشة مضاءة"
                    subtitle="منع انطفاء الشاشة أثناء القراءة"
                  />
                  <ToggleRow
                    checked={prefs.volumeKeyNav !== false}
                    onToggle={() => onUpdatePrefs({ volumeKeyNav: !(prefs.volumeKeyNav !== false) })}
                    title="التنقل بالأسهم / المسافة"
                    subtitle="التمرير باستخدام مفاتيح الاتجاهات"
                  />
                  <ToggleRow
                    checked={tapZonesEnabled}
                    onToggle={() => onUpdatePrefs({ tapZones: !tapZonesEnabled })}
                    title="مناطق اللمس (Tap Zones)"
                    subtitle="الوسط لإظهار القوائم والأطراف للتقليب"
                  />
                  <ToggleRow
                    checked={ttsAutoNext}
                    onToggle={() => onUpdatePrefs({ ttsAutoNext: !ttsAutoNext })}
                    title="الانتقال التلقائي في القراءة الصوتية"
                    subtitle="الانتقال للفصل التالي عند انتهاء القراءة"
                  />
                  {chapter.translatedContent && (
                    <ToggleRow
                      checked={Boolean(prefs.bilingualMode)}
                      onToggle={() => onUpdatePrefs({ bilingualMode: !prefs.bilingualMode })}
                      title="عرض ثنائي اللغة"
                      subtitle="إظهار النص الأصلي أسفل كل فقرة محفوظة"
                    />
                  )}

                  <div className="flex gap-2 border-t border-slate-200 pt-3 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => handleExport('epub')}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-slate-300 py-2.5 font-medium dark:border-white/15"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>تصدير EPUB</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExport('txt')}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-slate-300 py-2.5 font-medium dark:border-white/15"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>تصدير TXT</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Chapters Drawer */}
      {activeSheet === 'chapters' && (
        <div
          className="fixed inset-0 z-40 flex justify-start bg-black/55"
          onClick={() => setActiveSheet('none')}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-80 max-w-[88vw] flex-col bg-white text-slate-900 dark:bg-[#11141c] dark:text-[#eceef4]"
          >
            <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4 dark:border-white/[0.08]">
              <span className="text-sm font-semibold tabular-nums">
                الفصول ({book.chapters.length})
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setChaptersDesc((v) => !v)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <ArrowDownUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSheet('none')}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="border-b border-slate-100 p-3 dark:border-white/[0.06]">
              <div className="relative">
                <Search className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 opacity-50" />
                <input
                  type="text"
                  value={chapterSearch}
                  onChange={(e) => setChapterSearch(e.target.value)}
                  placeholder="بحث عن فصل..."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pr-8 pl-2.5 text-xs focus:outline-none dark:border-white/10 dark:bg-[#0b0d12]"
                />
              </div>
            </div>

            <div className="midad-scroll flex-1 divide-y divide-slate-100 overflow-y-auto dark:divide-white/[0.05]">
              {filteredChapters.map(({ ch, idx }) => {
                const isCurrent = idx === chapterIndex;
                const isRead = readSet.has(idx);
                const hasBm = (book.bookmarks || []).some((b) => b.chapterIndex === idx);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      onSelectChapter(idx);
                      setActiveSheet('none');
                    }}
                    className={`flex w-full items-center justify-between gap-2 px-4 py-3 text-right text-xs transition-colors ${
                      isCurrent
                        ? 'bg-[var(--ireader-accent-soft)] font-semibold text-[var(--ireader-accent)]'
                        : isRead
                          ? 'opacity-50 hover:opacity-80'
                          : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.05]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      {hasBm && (
                        <Bookmark
                          className="h-3 w-3 shrink-0"
                          style={{ fill: 'var(--ireader-accent)', color: 'var(--ireader-accent)' }}
                        />
                      )}
                      <span className="truncate">{ch.title}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1">
                      {isCurrent && <Check className="h-3.5 w-3.5 text-[var(--ireader-accent)]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SliderRow({
  label,
  value,
  unit = '',
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  unit?: string;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="opacity-75">{label}</span>
        <span className="tabular-nums font-medium">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full cursor-pointer"
        style={{ accentColor: 'var(--ireader-accent)' }}
      />
    </div>
  );
}

function ToggleRow({
  checked,
  onToggle,
  title,
  subtitle,
}: {
  checked: boolean;
  onToggle: () => void;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className="relative h-7 w-12 shrink-0 rounded-full border-2 transition-colors"
        style={
          checked
            ? { borderColor: 'var(--ireader-accent)', backgroundColor: 'var(--ireader-accent)' }
            : { borderColor: 'rgb(120,126,140)', backgroundColor: 'transparent' }
        }
      >
        <span
          className={`absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full transition-all ${
            checked ? 'left-1' : 'left-6 bg-slate-400'
          }`}
          style={checked ? { backgroundColor: 'var(--ireader-on-accent)' } : undefined}
        />
      </button>
      <div className="min-w-0 flex-1 text-right">
        <p className="text-sm font-medium">{title}</p>
        <p className="truncate text-[11px] opacity-65">{subtitle}</p>
      </div>
    </div>
  );
}
