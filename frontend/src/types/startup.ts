export type RegionId = "uzbekistan" | "central_asia" | "emerging_local" | "global";
export type DegreeLevel = "bakalavr" | "magistratura";

export interface MajorEntry {
  name: string;
  codes: string[];
}

export interface ClusterTaxonomy {
  id: string;
  number: number;
  name: string;
  shortName: string;
  icon: string;
  color: string;
  majors: {
    bakalavr: MajorEntry[];
    magistratura: MajorEntry[];
  };
}

export interface RegionTaxonomy {
  id: RegionId;
  label: string;
  shortLabel: string;
  flag: string;
  description: string;
}

export interface TaxonomyData {
  regions: RegionTaxonomy[];
  degrees: { id: DegreeLevel; label: string }[];
  clusters: ClusterTaxonomy[];
}

export interface StartupSource {
  type: string;
  name: string;
  url: string;
}

export interface Startup {
  id: string;
  name: string;
  tagline: string;
  country: string;
  country_flag: string;
  region: RegionId;
  website: string;
  founded_year: number;
  clusters: string[];
  specialty_codes: string[];
  degrees: DegreeLevel[];
  tags: string[];
  problem: string;
  customer_discovery: string;
  solution: string;
  andijan_adaptation: string;
  source?: StartupSource;
  added_at?: string;
}

export interface StartupDatabaseMeta {
  title: string;
  institution: string;
  version: string;
  updated_at: string;
  total_count: number;
}

export interface StartupDatabase {
  meta: StartupDatabaseMeta;
  startups: Startup[];
}
