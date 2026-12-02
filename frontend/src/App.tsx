import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, Loader2, Sparkles } from "lucide-react";
import { FilterPanel } from "./components/FilterPanel";
import { GuideModal } from "./components/GuideModal";
import { Header } from "./components/Header";
import { InstallAppButton } from "./components/InstallAppButton";
import { Pagination } from "./components/Pagination";
import { PrintHandout } from "./components/PrintHandout";
import { StartupCard } from "./components/StartupCard";
import { StartupModal } from "./components/StartupModal";
import type { RegionId, Startup, StartupDatabase, StartupStageId } from "./types/startup";
import {
  getRegionById,
  getStageMeta,
  getStartupSpecialties,
  startupMatchesSpecialty,
  taxonomy,
} from "./utils/taxonomyHelpers";

const PAGE_SIZE = 12;

interface IndexedStartup {
  startup: Startup;
  searchText: string;
  clusterSet: Set<string>;
  tagSet: Set<string>;
}

export function App() {
  const [database, setDatabase] = useState<StartupDatabase | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selectedRegion, setSelectedRegion] = useState<RegionId | "all">("all");
  const [selectedStage, setSelectedStage] = useState<StartupStageId | "all">("all");
  const [selectedCluster, setSelectedCluster] = useState<string | "all">("all");
  const [selectedSpecialty, setSelectedSpecialty] = useState<string | "all">("all");
  const [selectedTag, setSelectedTag] = useState<string | "all">("all");
  const [currentPage, setCurrentPage] = useState(1);

  const [activeStartup, setActiveStartup] = useState<Startup | null>(null);
  const [printTarget, setPrintTarget] = useState<Startup | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== "undefined" && document.documentElement.classList.contains("dark")
  );

  const handleToggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      try {
        localStorage.setItem("adti-theme", next ? "dark" : "light");
      } catch {
        // Ignore storage restrictions
      }
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute("content", next ? "#0f172a" : "#4f46e5");
      }
      return next;
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadStartups() {
      try {
        setLoading(true);
        const dataUrl = `${import.meta.env.BASE_URL}data/startups.json?v=${__BUILD_TIME__}`;
        const response = await fetch(dataUrl, { cache: "no-cache" });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: startups.json yuklanmadi`);
        }
        const json = (await response.json()) as StartupDatabase;
        if (cancelled) return;
        setDatabase(json);

        const params = new URLSearchParams(window.location.search);
        const startupId = params.get("startup");
        if (startupId) {
          const found = json.startups.find((s) => s.id === startupId);
          if (found) setActiveStartup(found);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Ma’lumotlarni yuklashda xatolik");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadStartups();
    return () => {
      cancelled = true;
    };
  }, []);

  // 250ms debounce for zero-jank typing across 300+ startups
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setDebouncedQuery("");
      return;
    }
    const timer = window.setTimeout(() => {
      setDebouncedQuery(trimmed.toLowerCase().replace(/^#/, ""));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const startups = database?.startups ?? [];

  // Dynamic random order for default landing view (stable across pagination until reload)
  const shuffledStartups = useMemo<Startup[]>(() => {
    const copy = [...startups];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [startups]);

  // Pre-build lowercase search strings & Sets once per dataset load
  const indexedStartups = useMemo<IndexedStartup[]>(() => {
    return startups.map((s) => {
      const specNames = getStartupSpecialties(s).map((sp) => sp.name);
      const stageMeta = getStageMeta(s.stage);
      const searchText = [
        s.name,
        s.tagline,
        s.country,
        s.problem,
        s.customer_discovery,
        s.solution,
        s.andijan_adaptation,
        stageMeta.label,
        s.funding_type ?? "",
        s.funding_amount ?? "",
        s.raising_target ?? "",
        s.traction ?? "",
        ...specNames,
        ...s.tags,
        ...s.specialty_codes,
      ]
        .join(" ")
        .toLowerCase();

      return {
        startup: s,
        searchText,
        clusterSet: new Set(s.clusters),
        tagSet: new Set(s.tags),
      };
    });
  }, [startups]);

  const regionCounts = useMemo(() => {
    const counts: Record<string, number> = { all: startups.length };
    for (const r of taxonomy.regions) counts[r.id] = 0;
    for (const s of startups) {
      counts[s.region] = (counts[s.region] ?? 0) + 1;
    }
    return counts;
  }, [startups]);

  const stageCounts = useMemo(() => {
    const counts: Record<string, number> = { all: startups.length };
    for (const s of startups) {
      const st = s.stage ?? "launched";
      counts[st] = (counts[st] ?? 0) + 1;
    }
    return counts;
  }, [startups]);

  const popularTags = useMemo(() => {
    const tagMap = new Map<string, number>();
    for (const s of startups) {
      for (const tag of s.tags) {
        tagMap.set(tag, (tagMap.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(tagMap.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
      .slice(0, 14);
  }, [startups]);

  const filteredStartups = useMemo(() => {
    const isDefaultView =
      !debouncedQuery &&
      selectedRegion === "all" &&
      selectedStage === "all" &&
      selectedCluster === "all" &&
      selectedSpecialty === "all" &&
      selectedTag === "all";

    if (isDefaultView) {
      return shuffledStartups;
    }

    const result: Startup[] = [];
    for (const item of indexedStartups) {
      const { startup: s, searchText, clusterSet, tagSet } = item;
      if (selectedRegion !== "all" && s.region !== selectedRegion) continue;
      if (selectedStage !== "all" && (s.stage ?? "launched") !== selectedStage) continue;
      if (selectedCluster !== "all" && !clusterSet.has(selectedCluster)) continue;
      if (selectedSpecialty !== "all" && !startupMatchesSpecialty(s, selectedSpecialty)) {
        continue;
      }
      if (selectedTag !== "all" && !tagSet.has(selectedTag)) continue;
      if (debouncedQuery && !searchText.includes(debouncedQuery)) continue;
      result.push(s);
    }
    return result;
  }, [
    shuffledStartups,
    indexedStartups,
    debouncedQuery,
    selectedRegion,
    selectedStage,
    selectedCluster,
    selectedSpecialty,
    selectedTag,
  ]);

  // Reset to page 1 whenever active filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedQuery, selectedRegion, selectedStage, selectedCluster, selectedSpecialty, selectedTag]);

  const totalPages = Math.max(1, Math.ceil(filteredStartups.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedStartups = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredStartups.slice(start, start + PAGE_SIZE);
  }, [filteredStartups, safePage]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedRegion !== "all" ||
    selectedStage !== "all" ||
    selectedCluster !== "all" ||
    selectedSpecialty !== "all" ||
    selectedTag !== "all";

  const handleResetFilters = useCallback(() => {
    setSearchQuery("");
    setDebouncedQuery("");
    setSelectedRegion("all");
    setSelectedStage("all");
    setSelectedCluster("all");
    setSelectedSpecialty("all");
    setSelectedTag("all");
    setCurrentPage(1);
  }, []);

  const handlePageChange = useCallback(
    (page: number) => {
      const next = Math.max(1, Math.min(page, totalPages));
      setCurrentPage(next);
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: 0 });
      });
    },
    [totalPages]
  );

  const handleOpenStartup = useCallback((startup: Startup) => {
    setActiveStartup(startup);
    setPrintTarget(startup);
    const url = new URL(window.location.href);
    url.searchParams.set("startup", startup.id);
    window.history.replaceState({}, "", url.toString());
  }, []);

  const handleCloseModal = useCallback(() => {
    setActiveStartup(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("startup");
    window.history.replaceState({}, "", url.toString());
  }, []);

  const handlePrintStartup = useCallback((startup: Startup) => {
    setPrintTarget(startup);
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        window.print();
      }, 40);
    });
  }, []);

  const handleTagClick = useCallback((tag: string) => {
    setSelectedTag(tag);
  }, []);

  const activeRegionMeta =
    selectedRegion !== "all" ? getRegionById(selectedRegion) : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 transition-colors duration-150">
      <Header
        totalCount={startups.length}
        filteredCount={filteredStartups.length}
        updatedAt={database?.meta?.updated_at}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={handleResetFilters}
        onOpenGuide={() => setGuideOpen(true)}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
      />

      <main className="no-print mx-auto w-full max-w-7xl flex-1 px-3 sm:px-6 lg:px-8 py-4 space-y-4">
        <FilterPanel
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedRegion={selectedRegion}
          onRegionChange={setSelectedRegion}
          selectedStage={selectedStage}
          onStageChange={setSelectedStage}
          selectedCluster={selectedCluster}
          onClusterChange={setSelectedCluster}
          selectedSpecialty={selectedSpecialty}
          onSpecialtyChange={setSelectedSpecialty}
          selectedTag={selectedTag}
          onTagChange={setSelectedTag}
          regionCounts={regionCounts}
          stageCounts={stageCounts}
          popularTags={popularTags}
        />

        {activeRegionMeta && (
          <div className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2 text-xs text-indigo-950 dark:border-indigo-800/70 dark:bg-indigo-950/50 dark:text-indigo-200">
            <Sparkles className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>
              <strong>
                {activeRegionMeta.flag} {activeRegionMeta.label}:
              </strong>{" "}
              {activeRegionMeta.description}
            </span>
          </div>
        )}

        {loading && (
          <div className="flex flex-col items-center justify-center py-20 text-slate-500 dark:text-slate-400">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-600 dark:text-indigo-400 mb-3" />
            <p className="text-sm font-medium">Startaplar bazasi yuklanmoqda...</p>
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-200">
            <AlertTriangle className="mx-auto h-7 w-7 text-rose-600 dark:text-rose-400 mb-2" />
            <p className="font-semibold">Ma’lumotlarni yuklashda xatolik yuz berdi</p>
            <p className="text-sm mt-1 text-rose-700 dark:text-rose-300">{error}</p>
          </div>
        )}

        {!loading && !error && filteredStartups.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
            <p className="text-base font-semibold text-slate-800 dark:text-slate-100">
              Tanlangan filtrlar bo‘yicha startap topilmadi
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Qidiruv so‘zini o‘zgartiring yoki filtrlarni tozalab qayta urinib ko‘ring.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-4 min-h-[40px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 active:bg-indigo-800 transition-colors duration-100"
            >
              Barcha startaplarni ko‘rsatish
            </button>
          </div>
        )}

        {!loading && !error && paginatedStartups.length > 0 && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
              {paginatedStartups.map((startup) => (
                <StartupCard
                  key={startup.id}
                  startup={startup}
                  onOpen={handleOpenStartup}
                  onQuickPrint={handlePrintStartup}
                  onTagClick={handleTagClick}
                />
              ))}
            </div>

            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={filteredStartups.length}
              pageSize={PAGE_SIZE}
              onPageChange={handlePageChange}
            />
          </>
        )}
      </main>

      <footer className="no-print border-t border-slate-200 bg-white py-4 mt-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2 text-center sm:text-left">
            <img
              src={`${import.meta.env.BASE_URL}logo-mark.png`}
              alt=""
              width={20}
              height={20}
              className="h-5 w-5 shrink-0 object-contain"
            />
            <span>
              ADTI Startap Atlas • Andijon davlat texnika instituti Startaplar klubi
            </span>
          </div>
          <InstallAppButton />
        </div>
      </footer>

      <StartupModal
        startup={activeStartup}
        onClose={handleCloseModal}
        onPrint={handlePrintStartup}
        onTagClick={handleTagClick}
      />

      <PrintHandout startup={printTarget ?? activeStartup} />

      <GuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}

export default App;
