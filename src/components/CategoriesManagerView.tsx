import { useState } from 'react';
import { ArrowDown, ArrowUp, Check, Edit3, Plus, Trash2, X } from 'lucide-react';
import type { CustomCategory } from '../types';

interface CategoriesManagerViewProps {
  categories: CustomCategory[];
  onChangeCategories: (next: CustomCategory[]) => void;
}

const COLOR_SWATCHES = ['#8ab4f8', '#34d399', '#fbbf24', '#c084fc', '#fb7185', '#38bdf8'];

export function CategoriesManagerView({
  categories,
  onChangeCategories,
}: CategoriesManagerViewProps) {
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(COLOR_SWATCHES[0]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const id = `cat-${Date.now()}`;
    onChangeCategories([...categories, { id, name: trimmed, color: newColor }]);
    setNewName('');
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= categories.length) return;
    const copy = [...categories];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    onChangeCategories(copy);
  };

  const handleSaveEdit = (id: string) => {
    const trimmed = editName.trim();
    if (!trimmed) return;
    onChangeCategories(categories.map((c) => (c.id === id ? { ...c, name: trimmed } : c)));
    setEditingId(null);
  };

  const handleDelete = (id: string) => {
    if (categories.length <= 1) return;
    onChangeCategories(categories.filter((c) => c.id !== id));
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-5 pb-12">
      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/[0.06] dark:bg-[#13161e]"
      >
        <p className="mb-3 text-xs font-medium text-slate-500 dark:text-[#9aa0b0]">
          إضافة تصنيف جديد للمكتبة (مثل: شيانشيا، مترجم، مفضلة 2026)
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="اسم التصنيف..."
            className="h-11 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-[var(--ireader-accent)] focus:outline-none dark:border-white/10 dark:bg-[#0b0d12] dark:text-[#eceef4]"
          />
          <button
            type="submit"
            disabled={!newName.trim()}
            className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-[var(--ireader-accent)] px-4 text-xs font-semibold text-[var(--ireader-on-accent)] disabled:opacity-45"
          >
            <Plus className="h-4 w-4" />
            <span>إضافة</span>
          </button>
        </div>
        <div className="mt-3 flex items-center gap-2">
          {COLOR_SWATCHES.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => setNewColor(color)}
              aria-label={`اختيار اللون ${color}`}
              className={`h-6 w-6 rounded-full transition-transform ${
                newColor === color ? 'scale-110 ring-2 ring-white/70 ring-offset-2 ring-offset-[#13161e]' : ''
              }`}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </form>

      <div className="divide-y divide-slate-200/70 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-white/[0.06] dark:border-white/[0.06] dark:bg-[#13161e]">
        {categories.map((cat, idx) => (
          <div key={cat.id} className="flex min-h-[60px] items-center justify-between gap-2 px-4 py-2">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span className="h-3.5 w-3.5 shrink-0 rounded-full" style={{ backgroundColor: cat.color }} />
              {editingId === cat.id ? (
                <div className="flex flex-1 items-center gap-2">
                  <input
                    type="text"
                    autoFocus
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="h-9 flex-1 rounded-lg border border-slate-300 bg-transparent px-2.5 text-sm focus:border-[var(--ireader-accent)] focus:outline-none dark:border-white/20"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveEdit(cat.id)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-emerald-500"
                    aria-label="حفظ"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-400"
                    aria-label="إلغاء"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <span className="truncate text-sm font-medium text-slate-900 dark:text-[#eceef4]">
                  {cat.name}
                </span>
              )}
            </div>

            {editingId !== cat.id && (
              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => handleMove(idx, -1)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-black/5 disabled:opacity-25 dark:hover:bg-white/10"
                  aria-label="رفع التصنيف"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={idx === categories.length - 1}
                  onClick={() => handleMove(idx, 1)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-black/5 disabled:opacity-25 dark:hover:bg-white/10"
                  aria-label="خفض التصنيف"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(cat.id);
                    setEditName(cat.name);
                  }}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-black/5 dark:hover:bg-white/10"
                  aria-label="إعادة تسمية"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={categories.length <= 1}
                  onClick={() => handleDelete(cat.id)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:text-red-500 disabled:opacity-25"
                  aria-label="حذف التصنيف"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      <p className="text-center text-xs text-slate-500 dark:text-[#8b92a6]">
        حذف أي تصنيف لا يحذف الروايات الموجودة داخله.
      </p>
    </div>
  );
}
