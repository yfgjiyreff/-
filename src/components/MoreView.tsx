import { useRef, useState } from 'react';
import {
  BookOpenText,
  Bookmark,
  Check,
  ChevronLeft,
  Download,
  EyeOff,
  FolderKanban,
  HardDriveDownload,
  Info,
  Moon,
  Palette,
  Save,
  Smartphone,
  Sun,
  Upload,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { MoreSubView } from '../types';

interface MoreViewProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  incognito: boolean;
  onToggleIncognito: () => void;
  downloadedOnly: boolean;
  onToggleDownloadedOnly: () => void;
  booksCount: number;
  glossaryCount: number;
  bookmarksCount: number;
  onOpenSubView: (view: MoreSubView) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => Promise<void>;
}

export function MoreView({
  darkMode,
  onToggleDarkMode,
  incognito,
  onToggleIncognito,
  downloadedOnly,
  onToggleDownloadedOnly,
  booksCount,
  glossaryCount,
  bookmarksCount,
  onOpenSubView,
  onExportBackup,
  onImportBackup,
}: MoreViewProps) {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const [showAbout, setShowAbout] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await onImportBackup(file);
      setBackupMsg('تمت استعادة النسخة الاحتياطية بنجاح.');
    } catch (err) {
      setBackupMsg(err instanceof Error ? err.message : 'ملف النسخة الاحتياطية غير صالح.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
      window.setTimeout(() => setBackupMsg(null), 3500);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-72px)] w-full max-w-2xl flex-col pb-10">
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        onChange={handleRestoreFile}
        className="hidden"
      />

      {/* Exact IReader Centered Brand Emblem Header */}
      <div className="flex flex-col items-center justify-center border-b border-slate-200/80 py-9 dark:border-white/[0.06]">
        <img
          src="/pwa-192x192.png"
          alt="شعار أغيلاس — أسد أطلس"
          className="h-20 w-20 rounded-2xl object-cover shadow-lg ring-1 ring-black/10 dark:ring-white/10"
        />
        <p className="mt-3 font-literary text-2xl font-bold text-slate-900 dark:text-[#eceef4]">
          أغيلاس
        </p>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-[#9aa0b0]">قارئ روايات الويب</p>
      </div>

      {/* Section 1: IReader Quick Toggles */}
      <div className="border-b border-slate-200/80 py-2 dark:border-white/[0.06]">
        <button
          type="button"
          onClick={onToggleDownloadedOnly}
          className="flex min-h-[60px] w-full items-center justify-between gap-4 px-5 py-2 text-right hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
        >
          <span className="flex items-center gap-4">
            <HardDriveDownload className="h-5 w-5 text-[var(--ireader-accent)]" />
            <span>
              <span className="block text-sm font-medium text-slate-900 dark:text-[#eceef4]">
                المحفوظة فقط
              </span>
              <span className="block text-xs text-slate-500 dark:text-[#9aa0b0]">
                إظهار الروايات المتوفرة للقراءة دون إنترنت في المكتبة
              </span>
            </span>
          </span>
          <span
            className="relative h-7 w-12 shrink-0 rounded-full transition-colors"
            style={{
              backgroundColor: downloadedOnly ? 'var(--ireader-accent)' : 'rgb(100,116,139)',
            }}
          >
            <span
              className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                downloadedOnly ? 'left-1' : 'left-6'
              }`}
            />
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleIncognito}
          className="flex min-h-[60px] w-full items-center justify-between gap-4 px-5 py-2 text-right hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
        >
          <span className="flex items-center gap-4">
            <EyeOff className="h-5 w-5 text-[var(--ireader-accent)]" />
            <span>
              <span className="block text-sm font-medium text-slate-900 dark:text-[#eceef4]">
                وضع التخفي
              </span>
              <span className="block text-xs text-slate-500 dark:text-[#9aa0b0]">
                إيقاف تسجيل الفصول الجديدة في السجل مؤقتاً
              </span>
            </span>
          </span>
          <span
            className="relative h-7 w-12 shrink-0 rounded-full transition-colors"
            style={{
              backgroundColor: incognito ? 'var(--ireader-accent)' : 'rgb(100,116,139)',
            }}
          >
            <span
              className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                incognito ? 'left-1' : 'left-6'
              }`}
            />
          </span>
        </button>
      </div>

      {/* Section 2: Library Tools */}
      <div className="border-b border-slate-200/80 py-2 dark:border-white/[0.06]">
        <MoreRow
          icon={FolderKanban}
          title="إدارة التصنيفات"
          subtitle="إنشاء وتلوين وإعادة ترتيب تصنيفات المكتبة"
          onClick={() => onOpenSubView('categories')}
        />
        <MoreRow
          icon={Bookmark}
          title="الإشارات المرجعية"
          subtitle={`${bookmarksCount} إشارة محفوظة`}
          onClick={() => onOpenSubView('bookmarks')}
        />
        <MoreRow
          icon={BookOpenText}
          title="معجم الأسماء والمصطلحات"
          subtitle={`${glossaryCount} مصطلح محفوظ محلياً`}
          onClick={() => onOpenSubView('glossary')}
        />
      </div>

      {/* Section 3: Appearance, Backup, Theme, Install */}
      <div className="py-2">
        <MoreRow
          icon={Palette}
          title="المظهر والسمات والخطوط"
          subtitle="وضع النظام، 5 ألوان سمات، ورفع خط TTF/OTF مخصص"
          onClick={() => onOpenSubView('appearance')}
        />
        <MoreRow
          icon={Save}
          title="تصدير نسخة احتياطية (JSON)"
          subtitle="حفظ المكتبة والتصنيفات والمعجم والإعدادات والسجل"
          onClick={() => {
            onExportBackup();
            setBackupMsg('تم تنزيل ملف النسخة الاحتياطية.');
            window.setTimeout(() => setBackupMsg(null), 3000);
          }}
        />
        <MoreRow
          icon={Upload}
          title="استعادة نسخة احتياطية"
          subtitle="استيراد ملف JSON سابق"
          onClick={() => fileRef.current?.click()}
        />

        <button
          type="button"
          onClick={onToggleDarkMode}
          className="flex min-h-[58px] w-full items-center justify-between gap-4 px-5 py-2 text-right hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
        >
          <span className="flex items-center gap-4">
            {darkMode ? (
              <Moon className="h-5 w-5 text-[var(--ireader-accent)]" />
            ) : (
              <Sun className="h-5 w-5 text-[var(--ireader-accent)]" />
            )}
            <span>
              <span className="block text-sm font-medium text-slate-900 dark:text-[#eceef4]">
                المظهر الداكن
              </span>
              <span className="block text-xs text-slate-500 dark:text-[#9aa0b0]">
                {darkMode ? 'مفعّل (نمط IReader الداكن)' : 'الوضع الفاتح'}
              </span>
            </span>
          </span>
          <span
            className="relative h-7 w-12 shrink-0 rounded-full transition-colors"
            style={{
              backgroundColor: darkMode ? 'var(--ireader-accent)' : 'rgb(100,116,139)',
            }}
          >
            <span
              className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                darkMode ? 'left-1' : 'left-6'
              }`}
            />
          </span>
        </button>

        {isInstallable && !isInstalled ? (
          <MoreRow
            icon={Download}
            title="تثبيت التطبيق على الهاتف"
            subtitle="تثبيت أغيلاس كـ PWA على Android"
            onClick={() => void install()}
          />
        ) : (
          <MoreRow
            icon={Smartphone}
            title="تطبيق Android"
            subtitle={isInstalled ? 'مثبّت على جهازك بالفعل' : 'جاهز للتثبيت أو التغليف كـ APK'}
            onClick={() => setShowAbout(true)}
            trailing={isInstalled ? <Check className="h-4 w-4 text-emerald-500" /> : undefined}
          />
        )}

        <MoreRow
          icon={Info}
          title="حول أغيلاس"
          subtitle={`${booksCount} رواية في مكتبتك · يعمل محلياً دون API`}
          onClick={() => setShowAbout(true)}
        />
      </div>

      {backupMsg && (
        <div className="mx-5 mt-2 rounded-xl bg-emerald-500/15 px-4 py-3 text-xs font-medium text-emerald-700 dark:text-emerald-300">
          {backupMsg}
        </div>
      )}

      {showAbout && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setShowAbout(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-white p-6 text-slate-900 shadow-2xl dark:bg-[#1a1e28] dark:text-[#eceef4]"
          >
            <div className="flex items-center gap-3">
              <img src="/pwa-192x192.png" alt="أغيلاس" className="h-12 w-12 rounded-xl object-cover" />
              <div>
                <h3 className="text-base font-bold">أغيلاس</h3>
                <p className="text-xs text-slate-500 dark:text-[#9aa0b0]">قارئ روايات ويب</p>
              </div>
            </div>
            <div className="mt-4 space-y-2 text-xs leading-6 text-slate-600 dark:text-[#b4bac8]">
              <p>عدد الروايات في المكتبة: {booksCount}</p>
              <p>يعمل محلياً بالكامل بدون أي API أو مفاتيح خارجية، مع دعم استيراد وتصدير EPUB/TXT والنسخ الاحتياطي.</p>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowAbout(false)}
                className="min-h-[40px] rounded-full bg-[var(--ireader-accent)] px-5 text-xs font-semibold text-[var(--ireader-on-accent)]"
              >
                حسناً
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MoreRow({
  icon: Icon,
  title,
  subtitle,
  onClick,
  trailing,
}: {
  icon: typeof Info;
  title: string;
  subtitle: string;
  onClick: () => void;
  trailing?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[58px] w-full items-center justify-between gap-4 px-5 py-2 text-right transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
    >
      <span className="flex min-w-0 items-center gap-4">
        <Icon className="h-5 w-5 shrink-0 text-[var(--ireader-accent)]" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium text-slate-900 dark:text-[#eceef4]">
            {title}
          </span>
          <span className="block truncate text-xs text-slate-500 dark:text-[#9aa0b0]">
            {subtitle}
          </span>
        </span>
      </span>
      {trailing ?? <ChevronLeft className="h-4 w-4 shrink-0 text-slate-400 dark:text-[#6f7688]" />}
    </button>
  );
}
