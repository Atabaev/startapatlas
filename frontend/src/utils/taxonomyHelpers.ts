import taxonomyRaw from "../data/taxonomy.json";
import type {
  ClusterTaxonomy,
  RegionId,
  RegionTaxonomy,
  SpecialtyEntry,
  Startup,
  StartupStageId,
  TaxonomyData,
} from "../types/startup";

export const taxonomy = taxonomyRaw as TaxonomyData;

export interface SpecialtyOption extends SpecialtyEntry {
  clusterId: string;
  clusterNumber: number;
  clusterShortName: string;
}

export const CLUSTER_BADGE_CLASSES: Record<string, string> = {
  blue: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/70",
  indigo: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/70",
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70",
  amber: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70",
  slate: "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  purple: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800/70",
  rose: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70",
  teal: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/70",
};

export const REGION_BADGE_CLASSES: Record<RegionId, string> = {
  uzbekistan: "bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/70",
  central_asia: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70",
  emerging_local: "bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70",
  global: "bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/70",
};

export interface StageMeta {
  id: StartupStageId;
  label: string;
  shortLabel: string;
  badgeClass: string;
}

export const STAGE_OPTIONS: StageMeta[] = [
  {
    id: "idea_mvp",
    label: "G‘oya / MVP (Ilk versiya)",
    shortLabel: "MVP / Ilk bosqich",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70",
  },
  {
    id: "launched",
    label: "Ishga tushgan (Faol)",
    shortLabel: "Faol",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70",
  },
  {
    id: "growth",
    label: "O‘sish / Investitsiya olgan",
    shortLabel: "O‘sish",
    badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/70",
  },
  {
    id: "unicorn",
    label: "Unicorn / Gigant ($1B+)",
    shortLabel: "Unicorn $1B+",
    badgeClass: "bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800/70",
  },
];

const STAGE_MAP = new Map<StartupStageId, StageMeta>(
  STAGE_OPTIONS.map((item) => [item.id, item])
);

export function getStageMeta(stage?: StartupStageId): StageMeta {
  return STAGE_MAP.get(stage ?? "launched") ?? STAGE_OPTIONS[1];
}

// Pre-indexed O(1) lookup maps to eliminate linear scans during renders & filtering
const CLUSTER_MAP = new Map<string, ClusterTaxonomy>(
  taxonomy.clusters.map((c) => [c.id, c])
);

const REGION_MAP = new Map<RegionId, RegionTaxonomy>(
  taxonomy.regions.map((r) => [r.id, r])
);

const ALL_SPECIALTIES: SpecialtyOption[] = [];
const SPECIALTY_MAP = new Map<string, SpecialtyOption>();
const CODE_TO_SPECIALTIES = new Map<string, SpecialtyOption[]>();

for (const cluster of taxonomy.clusters) {
  for (const spec of cluster.specialties) {
    const option: SpecialtyOption = {
      ...spec,
      clusterId: cluster.id,
      clusterNumber: cluster.number,
      clusterShortName: cluster.shortName,
    };
    ALL_SPECIALTIES.push(option);
    SPECIALTY_MAP.set(spec.id, option);
    for (const code of spec.codes) {
      const list = CODE_TO_SPECIALTIES.get(code) ?? [];
      list.push(option);
      CODE_TO_SPECIALTIES.set(code, list);
    }
  }
}

export function getClusterById(clusterId: string): ClusterTaxonomy | undefined {
  return CLUSTER_MAP.get(clusterId);
}

export function getRegionById(regionId: RegionId): RegionTaxonomy | undefined {
  return REGION_MAP.get(regionId);
}

export function getSpecialtyById(specialtyId: string): SpecialtyOption | undefined {
  return SPECIALTY_MAP.get(specialtyId);
}

/**
 * Return clean, deduplicated unified directions for the selected cluster (or all clusters).
 */
export function getSpecialtyOptions(selectedCluster: string | "all"): SpecialtyOption[] {
  if (selectedCluster === "all") return ALL_SPECIALTIES;
  const cluster = CLUSTER_MAP.get(selectedCluster);
  if (!cluster) return [];
  return ALL_SPECIALTIES.filter((opt) => opt.clusterId === cluster.id);
}

/**
 * Check whether a startup matches a unified specialty id via its specialty codes in O(1)/O(k).
 */
export function startupMatchesSpecialty(startup: Startup, specialtyId: string): boolean {
  const spec = SPECIALTY_MAP.get(specialtyId);
  if (!spec) return false;
  return spec.codes.some((code) => startup.specialty_codes.includes(code));
}

/**
 * Resolve a startup's specialty codes into unique, human-readable direction names without shifr numbers.
 */
export function getStartupSpecialties(startup: Startup): SpecialtyOption[] {
  const results: SpecialtyOption[] = [];
  const seen = new Set<string>();
  const allowedClusters =
    startup.clusters.length > 0 ? new Set(startup.clusters) : null;

  for (const code of startup.specialty_codes) {
    const options = CODE_TO_SPECIALTIES.get(code);
    if (!options) continue;
    for (const opt of options) {
      if (seen.has(opt.id)) continue;
      if (allowedClusters && !allowedClusters.has(opt.clusterId)) continue;
      seen.add(opt.id);
      results.push(opt);
    }
  }
  return results;
}
