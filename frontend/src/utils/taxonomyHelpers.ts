import taxonomyRaw from "../data/taxonomy.json";
import type {
  ClusterTaxonomy,
  DegreeLevel,
  RegionId,
  RegionTaxonomy,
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

export interface CodeOption {
  code: string;
  majorName: string;
  degree: DegreeLevel;
  clusterId: string;
  clusterShortName: string;
}

/**
 * Build flattened specialty shifr options filtered by selected cluster and degree.
 */
export function getCodeOptions(
  selectedCluster: string | "all",
  selectedDegree: DegreeLevel | "all"
): CodeOption[] {
  const options: CodeOption[] = [];
  const seen = new Set<string>();

  for (const cluster of taxonomy.clusters) {
    if (selectedCluster !== "all" && cluster.id !== selectedCluster) {
      continue;
    }
    const levels: DegreeLevel[] =
      selectedDegree === "all" ? ["bakalavr", "magistratura"] : [selectedDegree];

    for (const degree of levels) {
      for (const major of cluster.majors[degree]) {
        for (const code of major.codes) {
          const uniqueKey = `${code}-${degree}-${major.name}`;
          if (seen.has(uniqueKey)) continue;
          seen.add(uniqueKey);
          options.push({
            code,
            majorName: major.name,
            degree,
            clusterId: cluster.id,
            clusterShortName: cluster.shortName,
          });
        }
      }
    }
  }
  return options;
}

/**
 * Resolve specialty codes on a startup into human-readable major labels.
 */
export function describeSpecialtyCodes(
  codes: string[],
  clusterIds: string[]
): { code: string; majorName: string; degree: DegreeLevel }[] {
  const results: { code: string; majorName: string; degree: DegreeLevel }[] = [];
  const seen = new Set<string>();

  for (const code of codes) {
    for (const cluster of taxonomy.clusters) {
      if (clusterIds.length > 0 && !clusterIds.includes(cluster.id)) continue;
      for (const degree of ["bakalavr", "magistratura"] as const) {
        for (const major of cluster.majors[degree]) {
          if (major.codes.includes(code)) {
            const key = `${code}-${degree}`;
            if (!seen.has(key)) {
              seen.add(key);
              results.push({ code, majorName: major.name, degree });
            }
          }
        }
      }
    }
  }
  return results;
}
