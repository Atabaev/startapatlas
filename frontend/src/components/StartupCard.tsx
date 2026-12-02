import { ArrowUpRight, Lightbulb, Printer } from "lucide-react";
import type { Startup } from "../types/startup";
import {
  CLUSTER_BADGE_CLASSES,
  REGION_BADGE_CLASSES,
  getClusterById,
  getRegionById,
  getStartupSpecialties,
} from "../utils/taxonomyHelpers";

interface StartupCardProps {
  startup: Startup;
  onOpen: (startup: Startup) => void;
  onQuickPrint: (startup: Startup) => void;
  onTagClick: (tag: string) => void;
}

export function StartupCard({
  startup,
  onOpen,
  onQuickPrint,
  onTagClick,
}: StartupCardProps) {
  const region = getRegionById(startup.region);
  const specialties = getStartupSpecialties(startup);

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md">
      <div>
        {/* Top meta row */}
        <div className="mb-3 flex items-start justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
              REGION_BADGE_CLASSES[startup.region]
            }`}
          >
            <span>{startup.country_flag}</span>
            <span>{region?.shortLabel ?? startup.country}</span>
          </span>

          <span className="text-xs font-medium text-slate-500">
            {startup.country} • {startup.founded_year}
          </span>
        </div>

        {/* Title & tagline */}
        <button
          type="button"
          onClick={() => onOpen(startup)}
          className="text-left focus:outline-none w-full"
        >
          <h2 className="text-lg font-bold text-slate-900 group-hover:text-indigo-700 transition">
            {startup.name}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 line-clamp-2">
            {startup.tagline}
          </p>
        </button>

        {/* Clusters */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {startup.clusters.map((clusterId) => {
            const cluster = getClusterById(clusterId);
            if (!cluster) return null;
            const colorCls = CLUSTER_BADGE_CLASSES[cluster.color] ?? CLUSTER_BADGE_CLASSES.slate;
            return (
              <span
                key={clusterId}
                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${colorCls}`}
              >
                {cluster.number}. {cluster.shortName}
              </span>
            );
          })}
        </div>

        {/* Andijoncha moslashtirish hint */}
        <div className="mt-3.5 rounded-xl bg-slate-50 p-3 border border-slate-100">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 mb-1">
            <Lightbulb className="h-3.5 w-3.5 text-amber-600 shrink-0" />
            <span>Andijoncha moslashtirish g‘oyasi:</span>
          </div>
          <p className="text-xs leading-relaxed text-slate-700 line-clamp-2">
            {startup.andijan_adaptation}
          </p>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 space-y-3">
        {/* Unified directions & tags */}
        <div className="flex flex-wrap items-center gap-1.5">
          {specialties.slice(0, 2).map((spec) => (
            <span
              key={spec.id}
              className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
            >
              {spec.name}
            </span>
          ))}
          {specialties.length > 2 && (
            <span className="text-[11px] text-slate-400">
              +{specialties.length - 2}
            </span>
          )}
          <span className="text-slate-300">•</span>
          {startup.tags.slice(0, 3).map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onTagClick(tag)}
              className="text-[11px] font-medium text-indigo-600 hover:text-indigo-800 hover:underline"
            >
              #{tag}
            </button>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onOpen(startup)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition"
          >
            <span>To‘liq tahlilni ko‘rish</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onQuickPrint(startup)}
            title="1-bosishda A4 PDF / Print Handout"
            className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition"
          >
            <Printer className="h-3.5 w-3.5 text-slate-600" />
            <span className="hidden sm:inline">A4 PDF</span>
          </button>
        </div>
      </div>
    </article>
  );
}
