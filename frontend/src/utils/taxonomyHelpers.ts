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
  blue: "bg-blue-50 text-blue-700 border-blue-200",
  indigo: "bg-indigo-50 text-indigo-700 border-indigo-200",
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  amber: "bg-amber-50 text-amber-800 border-amber-200",
  slate: "bg-slate-100 text-slate-700 border-slate-300",
  purple: "bg-purple-50 text-purple-700 border-purple-200",
  rose: "bg-rose-50 text-rose-700 border-rose-200",
  teal: "bg-teal-50 text-teal-700 border-teal-200",
};

export const REGION_BADGE_CLASSES: Record<RegionId, string> = {
  uzbekistan: "bg-sky-50 text-sky-800 border-sky-200",
  central_asia: "bg-emerald-50 text-emerald-800 border-emerald-200",
  emerging_local: "bg-amber-50 text-amber-900 border-amber-200",
  global: "bg-violet-50 text-violet-800 border-violet-200",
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
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  {
    id: "launched",
    label: "Ishga tushgan (Faol)",
    shortLabel: "Faol",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  {
    id: "growth",
    label: "O‘sish / Investitsiya olgan",
    shortLabel: "O‘sish",
    badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
  },
  {
    id: "unicorn",
    label: "Unicorn / Gigant ($1B+)",
    shortLabel: "Unicorn $1B+",
    badgeClass: "bg-purple-50 text-purple-800 border-purple-200",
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
