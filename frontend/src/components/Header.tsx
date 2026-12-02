import { BookOpen, HelpCircle, RotateCcw, Send } from "lucide-react";

interface HeaderProps {
  totalCount: number;
  filteredCount: number;
  updatedAt?: string;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onOpenGuide: () => void;
}

const APPLICATION_FORM_URL = "https://forms.gle/HtF9YuU2Gc1jtBzt7";

export function Header({
  totalCount,
  filteredCount,
  updatedAt,
  hasActiveFilters,
  onResetFilters,
  onOpenGuide,
}: HeaderProps) {
  return (
    <header className="no-print border-b border-slate-200 bg-white">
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
              <h1 className="truncate text-base sm:text-lg font-bold tracking-tight text-slate-900 leading-tight">
                ADTI Startap Atlas
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-500 leading-snug">
                Talabalar va tadqiqotchilar uchun real startap tahlillari va loyiha g‘oyalari katalogi
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700">
              <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
              <span>
                <strong className="text-slate-900">{filteredCount}</strong> / {totalCount}
              </span>
              {updatedAt && (
                <span className="hidden md:inline text-slate-400">• {updatedAt}</span>
              )}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex min-h-[38px] sm:min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 active:bg-slate-100 transition-colors duration-100"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Tozalash</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenGuide}
              title="Foydalanish yo‘riqnomasi"
              className="inline-flex min-h-[38px] sm:min-h-[34px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 active:bg-slate-100 transition-colors duration-100"
            >
              <HelpCircle className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
              <span>Yo‘riqnoma</span>
            </button>

            <a
              href={APPLICATION_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[38px] sm:min-h-[34px] shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 active:bg-emerald-800 active:scale-[0.99] transition-colors duration-100"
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
