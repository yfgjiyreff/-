import {
  BookMarked,
  Clock,
  Compass,
  Download,
  History,
  Moon,
  MoreHorizontal,
  Sun,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { ActiveTab } from '../types';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  booksCount: number;
  historyCount: number;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

// Exact IReader 5-tab navigation order: Library, Updates, History, Browse, More
const NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  shortLabel: string;
  icon: typeof BookMarked;
  countKey?: 'books' | 'history';
}> = [
  { id: 'library', label: 'المكتبة', shortLabel: 'المكتبة', icon: BookMarked, countKey: 'books' },
  { id: 'updates', label: 'المستجدات', shortLabel: 'المستجدات', icon: Clock },
  { id: 'history', label: 'السجل', shortLabel: 'السجل', icon: History, countKey: 'history' },
  { id: 'browse', label: 'التصفح', shortLabel: 'التصفح', icon: Compass },
  { id: 'more', label: 'المزيد', shortLabel: 'المزيد', icon: MoreHorizontal },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  booksCount,
  historyCount,
  darkMode,
  onToggleDarkMode,
}: SidebarProps) {
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const getCount = (key?: 'books' | 'history') => {
    if (key === 'books') return booksCount;
    if (key === 'history') return historyCount;
    return null;
  };

  return (
    <>
      {/* Desktop RTL Navigation Rail (Material 3 IReader style) */}
      <aside className="hidden h-screen w-64 shrink-0 border-l border-slate-200 bg-white lg:sticky lg:top-0 lg:flex lg:flex-col lg:justify-between dark:border-white/[0.06] dark:bg-[#11141c]">
        <div>
          <div className="flex h-16 items-center gap-3 border-b border-slate-200 px-5 dark:border-white/[0.06]">
            <img
              src="/pwa-192x192.png"
              alt="شعار أغيلاس — أسد أطلس"
              className="h-9 w-9 shrink-0 rounded-xl object-cover bg-[#0c1622]"
            />
            <span className="font-literary text-2xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-[#eceef4]">
              أغيلاس
            </span>
          </div>

          <nav className="space-y-1 p-3" aria-label="التنقل الرئيسي">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const count = getCount(item.countKey);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`flex min-h-[44px] w-full items-center justify-between rounded-full px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[var(--ireader-accent-soft)] text-[var(--ireader-accent)]'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-[#9aa0b0] dark:hover:bg-white/[0.06] dark:hover:text-[#eceef4]'
                  }`}
                >
                  <span className="flex items-center gap-3 truncate">
                    <Icon className="h-[19px] w-[19px] shrink-0" strokeWidth={isActive ? 2.4 : 1.9} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {count !== null && count > 0 && (
                    <span
                      className={`tabular-nums text-xs ${
                        isActive ? 'text-[var(--ireader-accent)] opacity-85' : 'text-slate-400 dark:text-[#6f7688]'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-slate-200 p-4 dark:border-white/[0.06]">
          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={() => void install()}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-[var(--ireader-accent)] px-3 py-2 text-xs font-semibold text-[var(--ireader-on-accent)] transition-colors hover:brightness-105 whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>تثبيت التطبيق</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="flex min-h-[42px] w-full items-center justify-between rounded-full px-4 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0 dark:text-[#9aa0b0] dark:hover:bg-white/[0.06] dark:hover:text-[#eceef4]"
          >
            <span className="flex items-center gap-2.5">
              {darkMode ? <Sun className="h-4 w-4 shrink-0" /> : <Moon className="h-4 w-4 shrink-0" />}
              <span>{darkMode ? 'الوضع النهاري' : 'الوضع الداكن'}</span>
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile Android IReader Material 3 Bottom Navigation Bar */}
      <nav
        aria-label="التنقل السفلي"
        className="fixed inset-x-0 bottom-0 z-40 grid h-[72px] grid-cols-5 items-center border-t border-slate-200 bg-[#f8f9fc]/98 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden dark:border-white/[0.06] dark:bg-[#12151e]/98"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className="flex min-h-[52px] flex-col items-center justify-center gap-1 transition-colors"
            >
              <span
                className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors ${
                  isActive
                    ? 'bg-[var(--ireader-accent-soft)] text-[var(--ireader-accent)]'
                    : 'text-slate-500 dark:text-[#9aa0b0]'
                }`}
              >
                <Icon className="h-[20px] w-[20px]" strokeWidth={isActive ? 2.4 : 1.9} />
              </span>
              <span
                className={`text-[11px] font-medium whitespace-nowrap ${
                  isActive
                    ? 'text-slate-900 dark:text-[#eceef4]'
                    : 'text-slate-500 dark:text-[#9aa0b0]'
                }`}
              >
                {item.shortLabel}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
