import { useRef, useState } from 'react';
import { AlertCircle, FileUp, Loader2 } from 'lucide-react';
import { RepositoriesView } from './RepositoriesView';
import { importEpubFile, importTextFile } from '../lib/epubTools';
import type { CustomRepository, NovelBook } from '../types';

interface BrowseViewProps {
  repositories: CustomRepository[];
  onAddRepository: (repo: CustomRepository) => void;
  onToggleRepository: (id: string) => void;
  onDeleteRepository: (id: string) => void;
  onImportBook: (book: NovelBook, openImmediately?: boolean) => void;
}

export function BrowseView({
  repositories,
  onAddRepository,
  onToggleRepository,
  onDeleteRepository,
  onImportBook,
}: BrowseViewProps) {
  const [tab, setTab] = useState<'sources' | 'import'>('sources');
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsImporting(true);
    setError(null);
    try {
      const lower = file.name.toLowerCase();
      const imported = lower.endsWith('.epub')
        ? await importEpubFile(file)
        : lower.endsWith('.txt') || lower.endsWith('.md')
          ? await importTextFile(file)
          : null;
      if (!imported) {
        throw new Error('صيغة الملف غير مدعومة. اختر EPUB أو TXT أو MD.');
      }
      onImportBook(imported, true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر استيراد الملف.');
    } finally {
      setIsImporting(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-72px)] flex-col">
      {/* IReader Top App Bar */}
      <header className="sticky top-0 z-20 bg-[#f8f9fc]/95 backdrop-blur-md dark:bg-[#0b0d12]/95">
        <div className="flex h-14 items-center px-4 sm:h-16 sm:px-6">
          <h1 className="text-xl font-medium text-slate-900 dark:text-[#eceef4]">التصفح</h1>
        </div>

        {/* IReader Underlined Browse Tabs */}
        <div className="grid grid-cols-2 border-b border-slate-200/80 dark:border-white/[0.06]">
          {(
            [
              ['sources', 'المصادر والمستودعات'],
              ['import', 'استيراد من الجهاز'],
            ] as Array<['sources' | 'import', string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`relative h-11 text-sm font-medium transition-colors ${
                tab === id
                  ? 'text-[#2563eb] dark:text-[#a8c7fa]'
                  : 'text-slate-500 dark:text-[#9aa0b0]'
              }`}
            >
              {label}
              {tab === id && (
                <span className="absolute inset-x-10 bottom-0 h-[3px] rounded-t-full bg-[#2563eb] dark:bg-[#a8c7fa]" />
              )}
            </button>
          ))}
        </div>
      </header>

      {tab === 'sources' ? (
        <RepositoriesView
          repositories={repositories}
          onAddRepository={onAddRepository}
          onToggleRepository={onToggleRepository}
          onDeleteRepository={onDeleteRepository}
          onImportBook={onImportBook}
        />
      ) : (
        <div className="mx-auto w-full max-w-xl px-4 py-12">
          <input
            ref={fileRef}
            type="file"
            accept=".epub,.txt,.md,application/epub+zip,text/plain"
            onChange={handleFile}
            className="hidden"
          />
          <button
            type="button"
            disabled={isImporting}
            onClick={() => fileRef.current?.click()}
            className="flex w-full flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center transition-colors hover:border-[#2563eb] dark:border-white/15 dark:bg-[#13161e] dark:hover:border-[#8ab4f8]"
          >
            {isImporting ? (
              <Loader2 className="mb-4 h-10 w-10 animate-spin text-[#8ab4f8]" />
            ) : (
              <FileUp className="mb-4 h-10 w-10 text-[#2563eb] dark:text-[#8ab4f8]" />
            )}
            <span className="text-base font-medium text-slate-900 dark:text-[#eceef4]">
              {isImporting ? 'جارٍ قراءة الكتاب...' : 'اختر ملف EPUB أو TXT أو MD'}
            </span>
            <span className="mt-1.5 text-xs text-slate-500 dark:text-[#9aa0b0]">
              تُحفظ الفصول محلياً على جهازك وتفتح مباشرةً داخل قارئ أغيلاس.
            </span>
          </button>

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
