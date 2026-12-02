import taxonomyRaw from "../data/taxonomy.json";
import type {
  ClusterTaxonomy,
  RegionId,
  RegionTaxonomy,
  SpecialtyEntry,
  Startup,
  TaxonomyData,
} from "../types/startup";

export const taxonomy = taxonomyRaw as TaxonomyData;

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

export function getClusterById(clusterId: string): ClusterTaxonomy | undefined {
  return taxonomy.clusters.find((c) => c.id === clusterId);
}

export function getRegionById(regionId: RegionId): RegionTaxonomy | undefined {
  return taxonomy.regions.find((r) => r.id === regionId);
}

export interface SpecialtyOption extends SpecialtyEntry {
  clusterId: string;
  clusterNumber: number;
  clusterShortName: string;
}

/**
 * Return clean, deduplicated unified directions for the selected cluster (or all clusters).
 */
export function getSpecialtyOptions(selectedCluster: string | "all"): SpecialtyOption[] {
  const options: SpecialtyOption[] = [];
  for (const cluster of taxonomy.clusters) {
    if (selectedCluster !== "all" && cluster.id !== selectedCluster) {
      continue;
    }
    for (const spec of cluster.specialties) {
      options.push({
        ...spec,
        clusterId: cluster.id,
        clusterNumber: cluster.number,
        clusterShortName: cluster.shortName,
      });
    }
  }
  return options;
}

/**
 * Check whether a startup matches a unified specialty id via its specialty codes.
 */
export function startupMatchesSpecialty(startup: Startup, specialtyId: string): boolean {
  for (const cluster of taxonomy.clusters) {
    const spec = cluster.specialties.find((s) => s.id === specialtyId);
    if (spec) {
      return spec.codes.some((code) => startup.specialty_codes.includes(code));
    }
  }
  return false;
}

/**
 * Resolve a startup's specialty codes into unique, human-readable direction names without shifr numbers.
 */
export function getStartupSpecialties(startup: Startup): SpecialtyOption[] {
  const results: SpecialtyOption[] = [];
  const seen = new Set<string>();

  for (const cluster of taxonomy.clusters) {
    if (startup.clusters.length > 0 && !startup.clusters.includes(cluster.id)) {
      continue;
    }
    for (const spec of cluster.specialties) {
      if (seen.has(spec.id)) continue;
      if (spec.codes.some((code) => startup.specialty_codes.includes(code))) {
        seen.add(spec.id);
        results.push({
          ...spec,
          clusterId: cluster.id,
          clusterNumber: cluster.number,
          clusterShortName: cluster.shortName,
        });
      }
    }
  }
  return results;
}
