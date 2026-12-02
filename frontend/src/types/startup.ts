export type RegionId = "uzbekistan" | "central_asia" | "emerging_local" | "global";
export type StartupStageId = "idea_mvp" | "launched" | "growth" | "unicorn";

export interface SpecialtyEntry {
  id: string;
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
  specialties: SpecialtyEntry[];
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
  degrees?: string[];
  tags: string[];
  problem: string;
  customer_discovery: string;
  solution: string;
  andijan_adaptation: string;
  stage?: StartupStageId;
  funding_type?: string;
  funding_amount?: string;
  raising_target?: string;
  personal_investment?: string;
  traction?: string;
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
