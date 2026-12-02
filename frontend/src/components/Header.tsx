import { BookOpen, HelpCircle, Moon, RotateCcw, Send, Sun } from "lucide-react";

interface HeaderProps {
  totalCount: number;
  filteredCount: number;
  updatedAt?: string;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onOpenGuide: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

const APPLICATION_FORM_URL = "https://forms.gle/HtF9YuU2Gc1jtBzt7";

export function Header({
  totalCount,
  filteredCount,
  updatedAt,
  hasActiveFilters,
  onResetFilters,
  onOpenGuide,
  isDark,
  onToggleTheme,
}: HeaderProps) {
  return (
    <header className="no-print border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={`${import.meta.env.BASE_URL}logo-mark.png`}
              alt="ADTI Startap Atlas logotipi"
              width={40}
              height={40}
              className="h-9 w-9 sm:h-10 sm:w-10 shrink-0 object-contain"
            />
            <div className="min-w-0">
              <h1 className="truncate text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                ADTI Startap Atlas
              </h1>
              <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 leading-snug">
                Talabalar va tadqiqotchilar uchun real startap tahlillari va loyiha g‘oyalari katalogi
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[13px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <BookOpen className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>
                <strong className="text-slate-900 dark:text-white">{filteredCount}</strong> / {totalCount}
              </span>
              {updatedAt && (
                <span className="hidden md:inline text-slate-400 dark:text-slate-500">• {updatedAt}</span>
              )}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex min-h-[38px] sm:min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[13px] font-semibold text-slate-700 hover:bg-slate-50 active:bg-slate-100 transition-colors duration-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Tozalash</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? "Kunduzgi rejimga o‘tish" : "Tungi rejimga o‘tish"}
              title={isDark ? "Kunduzgi rejim" : "Tungi rejim"}
              className="inline-flex min-h-[38px] min-w-[38px] sm:min-h-[34px] sm:min-w-[34px] items-center justify-center rounded-xl border border-slate-300 bg-white px-2 py-1.5 text-[13px] font-semibold text-slate-700 hover:bg-slate-50 active:bg-slate-100 transition-colors duration-100 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4 text-slate-600" />}
            </button>

            <button
              type="button"
              onClick={onOpenGuide}
              title="Foydalanish yo‘riqnomasi"
              className="inline-flex min-h-[38px] sm:min-h-[34px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-2.5 sm:px-3 py-1.5 text-[13px] font-semibold text-slate-700 hover:bg-slate-50 active:bg-slate-100 transition-colors duration-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <HelpCircle className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>Yo‘riqnoma</span>
            </button>

            <a
              href={APPLICATION_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[38px] sm:min-h-[34px] shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-[13px] font-semibold text-white hover:bg-emerald-700 active:bg-emerald-800 active:scale-[0.99] transition-colors duration-100"
            >
              <Send className="h-3.5 w-3.5 shrink-0" />
              <span>Ariza topshirish</span>
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
