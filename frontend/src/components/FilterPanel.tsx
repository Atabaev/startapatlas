import { Filter, GraduationCap, Hash, Search, X } from "lucide-react";
import type { DegreeLevel, RegionId } from "../types/startup";
import { getCodeOptions, taxonomy } from "../utils/taxonomyHelpers";

interface FilterPanelProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedRegion: RegionId | "all";
  onRegionChange: (region: RegionId | "all") => void;
  selectedCluster: string | "all";
  onClusterChange: (cluster: string | "all") => void;
  selectedCode: string | "all";
  onCodeChange: (code: string | "all") => void;
  selectedDegree: DegreeLevel | "all";
  onDegreeChange: (degree: DegreeLevel | "all") => void;
  selectedTag: string | "all";
  onTagChange: (tag: string | "all") => void;
  regionCounts: Record<string, number>;
  popularTags: { tag: string; count: number }[];
}

export function FilterPanel({
  searchQuery,
  onSearchChange,
  selectedRegion,
  onRegionChange,
  selectedCluster,
  onClusterChange,
  selectedCode,
  onCodeChange,
  selectedDegree,
  onDegreeChange,
  selectedTag,
  onTagChange,
  regionCounts,
  popularTags,
}: FilterPanelProps) {
  const codeOptions = getCodeOptions(selectedCluster, selectedDegree);

  return (
    <section className="no-print space-y-4">
      {/* 4 ta amaliy miqyos (Hududiy bo'linma) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-sm">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            1. Amaliy miqyos / Hudud bo‘yicha
          </span>
          <span className="text-xs text-slate-500 hidden sm:inline">
            Andijon sharoitiga moslashtirish uchun «Lokal-G‘oyalar» va «Markaziy Osiyo»ni ko‘ring
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          <button
            type="button"
            onClick={() => onRegionChange("all")}
            className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs sm:text-sm font-semibold transition ${
              selectedRegion === "all"
                ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                : "border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100"
            }`}
          >
            <span>🌐 Barchasi</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs ${
                selectedRegion === "all" ? "bg-white/20 text-white" : "bg-white text-slate-600"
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
                className={`flex items-center justify-between gap-1.5 rounded-xl border px-3 py-2.5 text-left text-xs sm:text-sm font-semibold transition ${
                  active
                    ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                    : "border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <span className="truncate">
                  {region.flag} {region.shortLabel}
                </span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${
                    active ? "bg-white/20 text-white" : "bg-white text-slate-600"
                  }`}
                >
                  {regionCounts[region.id] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Qidiruv + Yo'nalish + Shifr + Bosqich */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Jonli qidiruv */}
          <div className="md:col-span-5">
            <label htmlFor="startup-search" className="mb-1.5 block text-xs font-semibold text-slate-600">
              Kalit so‘z, muammo, texnologiya yoki shifr bo‘yicha qidirish
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="startup-search"
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Masalan: IoT, paxta, avto, quyosh, 60610100..."
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="Qidiruvni tozalash"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* 8 ta klaster */}
          <div className="md:col-span-4">
            <label htmlFor="cluster-select" className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-600">
              <Filter className="h-3.5 w-3.5 text-indigo-600" />
              ASTIEDU Yo‘nalish klasteri (8 ta)
            </label>
            <select
              id="cluster-select"
              value={selectedCluster}
              onChange={(e) => {
                onClusterChange(e.target.value);
                onCodeChange("all");
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="all">Barcha 8 ta yo‘nalish klasteri</option>
              {taxonomy.clusters.map((cluster) => (
                <option key={cluster.id} value={cluster.id}>
                  {cluster.number}. {cluster.name}
                </option>
              ))}
            </select>
          </div>

          {/* Bosqich (Bakalavr / Magistratura) */}
          <div className="md:col-span-3">
            <span className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-600">
              <GraduationCap className="h-3.5 w-3.5 text-indigo-600" />
              Ta’lim bosqichi
            </span>
            <div className="grid grid-cols-3 rounded-xl border border-slate-300 bg-slate-50 p-1">
              {(
                [
                  { id: "all", label: "Barchasi" },
                  { id: "bakalavr", label: "Bakalavr" },
                  { id: "magistratura", label: "Magistr" },
                ] as const
              ).map((deg) => {
                const active = selectedDegree === deg.id;
                return (
                  <button
                    key={deg.id}
                    type="button"
                    onClick={() => {
                      onDegreeChange(deg.id);
                      onCodeChange("all");
                    }}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-white text-indigo-700 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {deg.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Mutaxassislik shifri + Teglar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-1 border-t border-slate-100">
          <div className="lg:col-span-5">
            <label htmlFor="code-select" className="mb-1.5 block text-xs font-semibold text-slate-600">
              Aniq mutaxassislik shifri bo‘yicha filtr
            </label>
            <select
              id="code-select"
              value={selectedCode}
              onChange={(e) => onCodeChange(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="all">
                Barcha shifrlar ({codeOptions.length} ta mutaxassislik mavjud)
              </option>
              {codeOptions.map((opt) => (
                <option key={`${opt.code}-${opt.degree}-${opt.majorName}`} value={opt.code}>
                  {opt.code} — {opt.majorName} ({opt.degree === "bakalavr" ? "Bakalavr" : "Magistratura"})
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-7">
            <div className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-600">
              <Hash className="h-3.5 w-3.5 text-indigo-600" />
              Ommabop teglar
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onTagChange("all")}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition border ${
                  selectedTag === "all"
                    ? "border-slate-800 bg-slate-800 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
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
                    className={`rounded-full px-2.5 py-1 text-xs font-medium transition border ${
                      active
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200"
                    }`}
                  >
                    #{tag} <span className="opacity-70">({count})</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
