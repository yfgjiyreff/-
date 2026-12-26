import { useMemo, useRef, useState } from 'react';
import { Download, Plus, Search, Trash2, Upload } from 'lucide-react';
import { GLOSSARY_CATEGORIES } from '../types';
import type { GlossaryCategory, GlossaryEntry, GlossaryGender } from '../types';

interface GlossaryViewProps {
  glossary: GlossaryEntry[];
  onAddEntry: (entry: Omit<GlossaryEntry, 'id'>) => void;
  onAddManyEntries: (entries: Array<Omit<GlossaryEntry, 'id'>>) => void;
  onDeleteEntry: (id: string) => void;
  onClearGlossary: () => void;
}

export function GlossaryView({
  glossary,
  onAddEntry,
  onAddManyEntries,
  onDeleteEntry,
  onClearGlossary,
}: GlossaryViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [source, setSource] = useState('');
  const [target, setTarget] = useState('');
  const [category, setCategory] = useState<GlossaryCategory>('شخصية');
  const [gender, setGender] = useState<GlossaryGender>('مذكر');
  const [note, setNote] = useState('');
  const [importError, setImportError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return glossary.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.source.toLowerCase().includes(q) ||
        item.target.toLowerCase().includes(q) ||
        (item.note || '').toLowerCase().includes(q)
      );
    });
  }, [glossary, search, categoryFilter]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!source.trim() || !target.trim()) return;
    onAddEntry({
      source: source.trim(),
      target: target.trim(),
      category,
      gender,
      note: note.trim() || undefined,
    });
    setSource('');
    setTarget('');
    setNote('');
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(glossary, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'aghilas-glossary.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        const valid: Array<Omit<GlossaryEntry, 'id'>> = parsed
          .filter((item) => item && typeof item.source === 'string' && typeof item.target === 'string')
          .map((item) => ({
            source: item.source.trim(),
            target: item.target.trim(),
            category: GLOSSARY_CATEGORIES.includes(item.category) ? item.category : 'مصطلح',
            gender: item.gender === 'مذكر' || item.gender === 'مؤنث' ? item.gender : 'غير محدد',
            note: typeof item.note === 'string' ? item.note.trim() : undefined,
          }));
        if (valid.length > 0) onAddManyEntries(valid);
      }
    } catch {
      setImportError('تعذّر قراءة ملف JSON. تأكد من سلامة تنسيق الملف.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-5 px-4 py-5 pb-12 sm:px-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/[0.06] dark:bg-[#13161e]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-[#eceef4]">
              إضافة مصطلح جديد إلى المعجم
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9aa0b0]">
              احفظ أسماء الشخصيات والرتب والأماكن محلياً للرجوع إليها أثناء القراءة.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-white/15 dark:text-[#dce1ec] dark:hover:bg-white/[0.06]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>استيراد JSON</span>
            </button>
            <button
              type="button"
              onClick={handleExport}
              disabled={glossary.length === 0}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0 dark:border-white/15 dark:text-[#dce1ec] dark:hover:bg-white/[0.06]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>تصدير JSON</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleAddSubmit} className="grid gap-3 md:grid-cols-12">
          <input
            dir="auto"
            type="text"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="الاسم الأصلي (مثال: Heavenly Dao)"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[var(--ireader-accent)] focus:outline-none md:col-span-3 dark:border-white/10 dark:bg-[#0b0d12] dark:text-[#eceef4]"
            required
          />
          <input
            type="text"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="المقابل العربي (مثال: الداو السماوي)"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[var(--ireader-accent)] focus:outline-none md:col-span-3 dark:border-white/10 dark:bg-[#0b0d12] dark:text-[#eceef4]"
            required
          />
          <select
            aria-label="تصنيف المصطلح"
            value={category}
            onChange={(e) => setCategory(e.target.value as GlossaryCategory)}
            className="rounded-xl border border-slate-200 bg-white px-2.5 py-2.5 text-xs text-slate-900 md:col-span-2 dark:border-white/10 dark:bg-[#0b0d12] dark:text-[#eceef4]"
          >
            {GLOSSARY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            aria-label="جنس المصطلح"
            value={gender}
            onChange={(e) => setGender(e.target.value as GlossaryGender)}
            className="rounded-xl border border-slate-200 bg-white px-2.5 py-2.5 text-xs text-slate-900 md:col-span-2 dark:border-white/10 dark:bg-[#0b0d12] dark:text-[#eceef4]"
          >
            <option value="مذكر">مذكر</option>
            <option value="مؤنث">مؤنث</option>
            <option value="غير محدد">غير محدد</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--ireader-accent)] px-4 py-2.5 text-xs font-semibold text-[var(--ireader-on-accent)] whitespace-nowrap shrink-0 md:col-span-2"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>إضافة</span>
          </button>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="ملاحظة اختيارية..."
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[var(--ireader-accent)] focus:outline-none md:col-span-12 dark:border-white/10 dark:bg-[#0b0d12] dark:text-[#eceef4]"
          />
        </form>

        {importError && (
          <p className="mt-3 text-xs text-red-600 dark:text-red-400">{importError}</p>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white dark:border-white/[0.06] dark:bg-[#13161e]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-white/[0.06]">
          <div className="relative min-w-[200px] flex-1 max-w-sm">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث في المصطلحات..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-9 pl-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[var(--ireader-accent)] focus:outline-none dark:border-white/10 dark:bg-[#0b0d12] dark:text-[#eceef4]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/[0.05]">
              {['all', ...GLOSSARY_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    categoryFilter === cat
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1d2331] dark:text-[#eceef4]'
                      : 'text-slate-600 hover:text-slate-900 dark:text-[#9aa0b0] dark:hover:text-[#eceef4]'
                  }`}
                >
                  {cat === 'all' ? 'الكل' : cat}
                </button>
              ))}
            </div>

            {glossary.length > 0 && (
              <button
                type="button"
                onClick={onClearGlossary}
                className="text-xs font-medium text-red-600 hover:underline whitespace-nowrap shrink-0 dark:text-red-400"
              >
                مسح الكل
              </button>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500 dark:text-[#9aa0b0]">
            {glossary.length === 0
              ? 'المعجم فارغ حالياً. أضف أول مصطلح من النموذج أعلاه.'
              : 'لا توجد مصطلحات مطابقة لبحثك.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-white/[0.06] dark:text-[#9aa0b0]">
                  <th className="px-5 py-3">الأصل</th>
                  <th className="px-5 py-3">المقابل العربي</th>
                  <th className="px-5 py-3">التصنيف · الجنس</th>
                  <th className="px-5 py-3">ملاحظة</th>
                  <th className="px-5 py-3 text-left">حذف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/[0.06]">
                {filtered.map((item) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-white/[0.03]"
                  >
                    <td
                      className="px-5 py-3 font-mono text-xs font-medium text-slate-800 dark:text-[#eceef4]"
                      dir="auto"
                    >
                      {item.source}
                    </td>
                    <td className="px-5 py-3 text-xs font-semibold text-[var(--ireader-accent)]">
                      {item.target}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500 whitespace-nowrap dark:text-[#9aa0b0]">
                      {item.category} · {item.gender}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500 dark:text-[#9aa0b0]">
                      {item.note || '—'}
                    </td>
                    <td className="px-5 py-3 text-left">
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(item.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                        aria-label={`حذف ${item.source}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
