import { useState } from "react";
import { ChevronDown, ChevronUp, Compass, Filter, Hash, Search, SlidersHorizontal, TrendingUp, X } from "lucide-react";
import type { RegionId, StartupStageId } from "../types/startup";
import {
  STAGE_OPTIONS,
  getClusterById,
  getSpecialtyById,
  getSpecialtyOptions,
  getStageMeta,
  taxonomy,
} from "../utils/taxonomyHelpers";

interface FilterPanelProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedRegion: RegionId | "all";
  onRegionChange: (region: RegionId | "all") => void;
  selectedStage: StartupStageId | "all";
  onStageChange: (stage: StartupStageId | "all") => void;
  selectedCluster: string | "all";
  onClusterChange: (cluster: string | "all") => void;
  selectedSpecialty: string | "all";
  onSpecialtyChange: (specialtyId: string | "all") => void;
  selectedTag: string | "all";
  onTagChange: (tag: string | "all") => void;
  regionCounts: Record<string, number>;
  stageCounts: Record<string, number>;
  popularTags: { tag: string; count: number }[];
}

export function FilterPanel({
  searchQuery,
  onSearchChange,
  selectedRegion,
  onRegionChange,
  selectedStage,
  onStageChange,
  selectedCluster,
  onClusterChange,
  selectedSpecialty,
  onSpecialtyChange,
  selectedTag,
  onTagChange,
  regionCounts,
  stageCounts,
  popularTags,
}: FilterPanelProps) {
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const specialtyOptions = getSpecialtyOptions(selectedCluster);

  const activeAdvancedCount =
    (selectedStage !== "all" ? 1 : 0) +
    (selectedCluster !== "all" ? 1 : 0) +
    (selectedSpecialty !== "all" ? 1 : 0) +
    (selectedTag !== "all" ? 1 : 0);

  const selectedStageObj =
    selectedStage !== "all" ? getStageMeta(selectedStage) : undefined;
  const selectedClusterObj =
    selectedCluster !== "all" ? getClusterById(selectedCluster) : undefined;
  const selectedSpecialtyObj =
    selectedSpecialty !== "all" ? getSpecialtyById(selectedSpecialty) : undefined;

  return (
    <section className="no-print space-y-2.5">
      {/* Ixcham asosiy qator: Qidiruv + Filtr tugmasi + 4 ta miqyos */}
      <div className="rounded-2xl border border-slate-200 bg-white p-2.5 sm:p-3 space-y-2.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col sm:flex-row gap-2">
          {/* Qidiruv (44px+ mobil touch target) */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              id="startup-search"
              type="search"
              enterKeyHint="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Qidirish: IoT, paxta, avto, quyosh..."
              className="min-h-[44px] sm:min-h-[40px] w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Qidiruvni tozalash"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 active:bg-slate-200 dark:hover:bg-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Kengaytirilgan filtrlarni ochish/yopish tugmasi */}
          <button
            type="button"
            onClick={() => setFiltersExpanded((prev) => !prev)}
            aria-expanded={filtersExpanded}
            className={`inline-flex min-h-[44px] sm:min-h-[40px] items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors duration-100 active:scale-[0.99] shrink-0 ${
              filtersExpanded || activeAdvancedCount > 0
                ? "border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-900/60"
                : "border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Bosqich, yo‘nalish va teglar</span>
            {activeAdvancedCount > 0 && (
              <span className="rounded-full bg-indigo-600 px-1.5 py-0.5 text-xs font-bold text-white leading-none">
                {activeAdvancedCount}
              </span>
            )}
            {filtersExpanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* 4 ta miqyos: mobilda qulay suriladigan, 44px touch target */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => onRegionChange("all")}
            className={`inline-flex min-h-[40px] sm:min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[13px] font-semibold transition-colors duration-100 active:scale-[0.98] ${
              selectedRegion === "all"
                ? "border-indigo-600 bg-indigo-600 text-white"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            }`}
          >
            <span>🌐 Barchasi</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                selectedRegion === "all" ? "bg-white/20 text-white" : "bg-white text-slate-600 dark:bg-slate-700 dark:text-slate-300"
              }`}
            >
              {regionCounts.all ?? 0}
            </span>
          </button>

          {taxonomy.regions.map((region) => {
            const active = selectedRegion === region.id;
            return (
              <button
                key={region.id}
                type="button"
                onClick={() => onRegionChange(region.id)}
                title={region.description}
                className={`inline-flex min-h-[40px] sm:min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[13px] font-semibold transition-colors duration-100 active:scale-[0.98] ${
                  active
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                <span>
                  {region.flag} {region.shortLabel}
                </span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                    active ? "bg-white/20 text-white" : "bg-white text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                  }`}
                >
                  {regionCounts[region.id] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        {/* 8 ta Soha (my.gov.uz uslubida 1-bosishda ko'z oldida tanlash) */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pt-1 border-t border-slate-100 dark:border-slate-800">
          <span className="shrink-0 text-xs font-semibold text-slate-400 dark:text-slate-500 mr-0.5">
            Sohalar:
          </span>
          {taxonomy.clusters.map((cluster) => {
            const active = selectedCluster === cluster.id;
            return (
              <button
                key={cluster.id}
                type="button"
                onClick={() => {
                  onClusterChange(active ? "all" : cluster.id);
                  onSpecialtyChange("all");
                }}
                className={`inline-flex min-h-[34px] sm:min-h-[30px] shrink-0 items-center rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors duration-100 active:scale-[0.98] ${
                  active
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700 font-semibold dark:border-indigo-500 dark:bg-indigo-950/70 dark:text-indigo-300"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                {cluster.shortName}
              </button>
            );
          })}
        </div>

        {/* Filtr yopiq paytida tanlangan faol filtrlarni ixcham chip qilib ko'rsatish */}
        {!filtersExpanded && activeAdvancedCount > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-slate-100 text-xs dark:border-slate-800">
            <span className="text-slate-400 dark:text-slate-500">Faol filtrlar:</span>
            {selectedStageObj && (
              <button
                type="button"
                onClick={() => onStageChange("all")}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-purple-50 border border-purple-200 px-2.5 py-0.5 font-semibold text-purple-800 hover:bg-purple-100 active:bg-purple-200 dark:bg-purple-950/60 dark:border-purple-800 dark:text-purple-300"
              >
                <span>{selectedStageObj.shortLabel}</span>
                <X className="h-3 w-3" />
              </button>
            )}
            {selectedClusterObj && (
              <button
                type="button"
                onClick={() => {
                  onClusterChange("all");
                  onSpecialtyChange("all");
                }}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 font-semibold text-indigo-700 hover:bg-indigo-100 active:bg-indigo-200 dark:bg-indigo-950/60 dark:border-indigo-800 dark:text-indigo-300"
              >
                <span>{selectedClusterObj.shortName}</span>
                <X className="h-3 w-3" />
              </button>
            )}
            {selectedSpecialtyObj && (
              <button
                type="button"
                onClick={() => onSpecialtyChange("all")}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 font-semibold text-emerald-700 hover:bg-emerald-100 active:bg-emerald-200 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300"
              >
                <span>{selectedSpecialtyObj.name}</span>
                <X className="h-3 w-3" />
              </button>
            )}
            {selectedTag !== "all" && (
              <button
                type="button"
                onClick={() => onTagChange("all")}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-slate-100 border border-slate-300 px-2.5 py-0.5 font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300"
              >
                <span>#{selectedTag}</span>
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Yashiriladigan kengaytirilgan filtr paneli */}
      {filtersExpanded && (
        <div className="rounded-2xl border border-indigo-200 bg-white p-3.5 sm:p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label htmlFor="stage-select" className="mb-1 flex items-center gap-1 text-[13px] font-semibold text-slate-600 dark:text-slate-300">
                <TrendingUp className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                Startap bosqichi va holati
              </label>
              <select
                id="stage-select"
                value={selectedStage}
                onChange={(e) => onStageChange(e.target.value as StartupStageId | "all")}
                className="min-h-[44px] sm:min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="all">
                  Barcha bosqichlar ({stageCounts.all ?? 0} ta)
                </option>
                {STAGE_OPTIONS.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.label} ({stageCounts[st.id] ?? 0} ta)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cluster-select" className="mb-1 flex items-center gap-1 text-[13px] font-semibold text-slate-600 dark:text-slate-300">
                <Filter className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                ADTI Yo‘nalish klasteri (8 ta)
              </label>
              <select
                id="cluster-select"
                value={selectedCluster}
                onChange={(e) => {
                  onClusterChange(e.target.value);
                  onSpecialtyChange("all");
                }}
                className="min-h-[44px] sm:min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="all">Barcha 8 ta yo‘nalish klasteri</option>
                {taxonomy.clusters.map((cluster) => (
                  <option key={cluster.id} value={cluster.id}>
                    {cluster.number}. {cluster.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="specialty-select" className="mb-1 flex items-center gap-1 text-[13px] font-semibold text-slate-600 dark:text-slate-300">
                <Compass className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                Umumiy yo‘nalish bo‘yicha filtr
              </label>
              <select
                id="specialty-select"
                value={selectedSpecialty}
                onChange={(e) => onSpecialtyChange(e.target.value)}
                className="min-h-[44px] sm:min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="all">
                  Barcha yo‘nalishlar ({specialtyOptions.length} ta)
                </option>
                {specialtyOptions.map((spec) => (
                  <option key={spec.id} value={spec.id}>
                    {selectedCluster === "all"
                      ? `${spec.clusterNumber}. ${spec.name}`
                      : spec.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="mb-1.5 flex items-center gap-1 text-[13px] font-semibold text-slate-600 dark:text-slate-300">
              <Hash className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              Ommabop teglar
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onTagChange("all")}
                className={`min-h-[36px] sm:min-h-[30px] rounded-full px-3 py-1 text-[13px] font-medium transition-colors duration-100 border active:scale-[0.98] ${
                  selectedTag === "all"
                    ? "border-slate-800 bg-slate-800 text-white dark:border-slate-200 dark:bg-slate-200 dark:text-slate-900"
                    : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                Barcha teglar
              </button>
              {popularTags.map(({ tag, count }) => {
                const active = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onTagChange(active ? "all" : tag)}
                    className={`min-h-[36px] sm:min-h-[30px] rounded-full px-3 py-1 text-[13px] font-medium transition-colors duration-100 border active:scale-[0.98] ${
                      active
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300 dark:hover:border-indigo-700"
                    }`}
                  >
                    #{tag} <span className="opacity-70">({count})</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
