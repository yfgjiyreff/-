import { useRef, useState } from 'react';
import { Check, Moon, Smartphone, Sun, Trash2, Upload } from 'lucide-react';
import type { AppAccent, AppThemeMode, ReaderPrefs } from '../types';

interface AppearanceSettingsViewProps {
  themeMode: AppThemeMode;
  onChangeThemeMode: (mode: AppThemeMode) => void;
  accent: AppAccent;
  onChangeAccent: (accent: AppAccent) => void;
  readerPrefs: ReaderPrefs;
  onUpdateReaderPrefs: (patch: Partial<ReaderPrefs>) => void;
}

const ACCENT_PRESETS: Array<{ id: AppAccent; label: string; swatch: string }> = [
  { id: 'midnight', label: 'أزرق منتصف الليل', swatch: '#8ab4f8' },
  { id: 'emerald', label: 'أخضر الغابة', swatch: '#34d399' },
  { id: 'gold', label: 'ذهب أطلس', swatch: '#fbbf24' },
  { id: 'lavender', label: 'خزامى الغسق', swatch: '#c084fc' },
  { id: 'crimson', label: 'حبر قرمزي', swatch: '#fb7185' },
];

export function AppearanceSettingsView({
  themeMode,
  onChangeThemeMode,
  accent,
  onChangeAccent,
  readerPrefs,
  onUpdateReaderPrefs,
}: AppearanceSettingsViewProps) {
  const fontInputRef = useRef<HTMLInputElement>(null);
  const [fontMsg, setFontMsg] = useState<string | null>(null);

  const handleFontUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setFontMsg('الحد الأقصى لحجم الخط المخصص هو 2 ميجابايت.');
      return;
    }
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('تعذّر قراءة ملف الخط.'));
        reader.readAsDataURL(file);
      });
      const cleanName = file.name.replace(/\.(ttf|otf|woff2?)$/i, '').slice(0, 32) || 'خط مخصص';
      const face = new FontFace('AghilasCustomFont', `url(${dataUrl})`);
      const loaded = await face.load();
      document.fonts.add(loaded);
      onUpdateReaderPrefs({
        font: 'custom',
        customFontName: cleanName,
        customFontDataUrl: dataUrl,
      });
      setFontMsg(`تم تحميل وتفعيل الخط: ${cleanName}`);
    } catch {
      setFontMsg('تعذّر تحميل هذا الخط. جرّب ملف TTF أو OTF أو WOFF2 صالح.');
    } finally {
      if (fontInputRef.current) fontInputRef.current.value = '';
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-5 pb-12">
      {/* Theme Mode (Light / Dark / System) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/[0.06] dark:bg-[#13161e]">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-[#eceef4]">وضع المظهر</h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-[#9aa0b0]">
          اختر الوضع الداكن، النهاري، أو مطابقة إعداد جهازك تلقائياً.
        </p>
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {(
            [
              ['dark', 'داكن', Moon],
              ['light', 'نهاري', Sun],
              ['system', 'النظام', Smartphone],
            ] as Array<[AppThemeMode, string, typeof Moon]>
          ).map(([id, label, Icon]) => {
            const active = themeMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeThemeMode(id)}
                className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border text-xs font-medium transition-colors ${
                  active
                    ? 'border-[var(--ireader-accent)] bg-[var(--ireader-accent-soft)] text-[var(--ireader-accent)]'
                    : 'border-slate-200 text-slate-600 dark:border-white/10 dark:text-[#9aa0b0]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Accent Color Theme (IReader Color Themes!) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/[0.06] dark:bg-[#13161e]">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-[#eceef4]">سمة اللون الرئيسية</h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-[#9aa0b0]">
          تؤثّر على الأزرار، التبويبات النشطة، ومؤشرات القارئ في جميع أنحاء التطبيق.
        </p>
        <div className="mt-4 space-y-1">
          {ACCENT_PRESETS.map((preset) => {
            const active = accent === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChangeAccent(preset.id)}
                className="flex min-h-[48px] w-full items-center justify-between rounded-xl px-3 hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
              >
                <span className="flex items-center gap-3">
                  <span
                    className="h-6 w-6 rounded-full ring-2 ring-black/10 dark:ring-white/15"
                    style={{ backgroundColor: preset.swatch }}
                  />
                  <span className="text-sm font-medium text-slate-800 dark:text-[#eceef4]">
                    {preset.label}
                  </span>
                </span>
                {active && <Check className="h-4 w-4 text-[var(--ireader-accent)]" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* Custom Reader Font (.ttf / .otf / .woff2) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/[0.06] dark:bg-[#13161e]">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-[#eceef4]">
          الخطوط المخصصة للقراءة
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-[#9aa0b0]">
          ارفع ملف خطك العربي المفضل (TTF / OTF / WOFF2) بحد أقصى 2 ميجابايت ليُستخدم داخل القارئ.
        </p>

        <input
          ref={fontInputRef}
          type="file"
          accept=".ttf,.otf,.woff,.woff2"
          onChange={handleFontUpload}
          className="hidden"
        />

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fontInputRef.current?.click()}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[var(--ireader-accent)] px-4 text-xs font-semibold text-[var(--ireader-on-accent)]"
          >
            <Upload className="h-4 w-4" />
            <span>رفع خط مخصص</span>
          </button>

          {readerPrefs.customFontName && (
            <button
              type="button"
              onClick={() =>
                onUpdateReaderPrefs({
                  font: 'amiri',
                  customFontName: undefined,
                  customFontDataUrl: undefined,
                })
              }
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-slate-200 px-3.5 text-xs text-red-600 dark:border-white/10 dark:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>حذف «{readerPrefs.customFontName}»</span>
            </button>
          )}
        </div>

        {fontMsg && (
          <p className="mt-3 text-xs text-emerald-600 dark:text-emerald-400">{fontMsg}</p>
        )}

        {/* Live Typography Preview */}
        <div
          className="mt-4 rounded-xl border border-slate-200 p-4 dark:border-white/10"
          style={{
            backgroundColor:
              readerPrefs.theme === 'custom'
                ? readerPrefs.customBg || '#0b0d12'
                : readerPrefs.theme === 'oled'
                  ? '#000000'
                  : readerPrefs.theme === 'sepia'
                    ? '#f4ecd8'
                    : readerPrefs.theme === 'mint'
                      ? '#e7f3ec'
                      : readerPrefs.theme === 'slate'
                        ? '#141b24'
                        : '#fcfcfd',
            color:
              readerPrefs.theme === 'custom'
                ? readerPrefs.customText || '#eceef4'
                : readerPrefs.theme === 'oled' || readerPrefs.theme === 'slate'
                  ? '#e5e7eb'
                  : '#272017',
            fontFamily:
              readerPrefs.font === 'custom' && readerPrefs.customFontName
                ? '"AghilasCustomFont", var(--font-literary)'
                : readerPrefs.font === 'amiri'
                  ? 'var(--font-literary)'
                  : 'var(--font-sans)',
            fontSize: `${readerPrefs.fontSize}px`,
            fontWeight: readerPrefs.fontWeight ?? 400,
            lineHeight: readerPrefs.lineHeight,
            letterSpacing: `${readerPrefs.letterSpacing ?? 0}px`,
          }}
        >
          انشقّ الغمام عن قمة أطلس، وارتدّ صدى السيف عبر الوادي الصامت كأنّ الليل كلّه يصغي.
        </div>
      </section>
    </div>
  );
}
