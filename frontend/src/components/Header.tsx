import { BookOpen, Compass, RotateCcw } from "lucide-react";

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
    <header className="no-print border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white shadow-sm">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 leading-tight">
                ASTIEDU Startap Ensiklopediyasi
              </h1>
              <p className="hidden sm:block text-xs text-slate-500">
                Andijon davlat texnika instituti Startap klubi • Amaliy g‘oyalar bazasi
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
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
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Tozalash</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
