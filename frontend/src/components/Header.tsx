import { BookOpen, Compass, RotateCcw, Sparkles } from "lucide-react";

interface HeaderProps {
  totalCount: number;
  filteredCount: number;
  updatedAt?: string;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}

export function Header({
  totalCount,
  filteredCount,
  updatedAt,
  hasActiveFilters,
  onResetFilters,
}: HeaderProps) {
  return (
    <header className="no-print border-b border-slate-200 bg-white/95 backdrop-blur sticky top-0 z-30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start sm:items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white shadow-sm">
              <Compass className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                  ASTIEDU Startap Ensiklopediyasi
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 border border-indigo-200">
                  <Sparkles className="h-3 w-3" />
                  Startap klubi
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600">
                Andijon davlat texnika instituti talabalari va magistrantlari uchun amaliy g‘oyalar bazasi
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700">
              <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
              <span>
                Ko‘rsatilmoqda: <strong className="text-slate-900">{filteredCount}</strong> / {totalCount}
              </span>
              {updatedAt && (
                <span className="hidden md:inline text-slate-400">• Yangilangan: {updatedAt}</span>
              )}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 active:scale-[0.99] transition"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Filtrlarni tozalash
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
