import { memo } from "react";
import { ArrowRight, Printer } from "lucide-react";
import type { Startup } from "../types/startup";
import {
  CLUSTER_BADGE_CLASSES,
  REGION_BADGE_CLASSES,
  getClusterById,
  getRegionById,
  getStageMeta,
  getStartupSpecialties,
} from "../utils/taxonomyHelpers";

interface SimpleStartupCardProps {
  startup: Startup;
  onOpen: (startup: Startup) => void;
  onQuickPrint: (startup: Startup) => void;
}

/**
 * Airy, my.gov.uz-inspired whole-clickable startup card with minimal visual clutter.
 */
export const SimpleStartupCard = memo(function SimpleStartupCard({
  startup,
  onOpen,
  onQuickPrint,
}: SimpleStartupCardProps) {
  const region = getRegionById(startup.region);
  const stage = getStageMeta(startup.stage);
  const specialties = getStartupSpecialties(startup);
  const primaryCluster = getClusterById(startup.clusters[0]);
  const primaryFunding = startup.funding_amount || startup.funding_type;

  return (
    <article
      onClick={() => onOpen(startup)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(startup);
        }
      }}
      tabIndex={0}
      role="button"
      className="card-perf group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 cursor-pointer shadow-[0_3px_18px_rgba(0,0,0,0.04)] hover:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 transition-colors duration-150 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none dark:hover:border-indigo-400"
    >
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                REGION_BADGE_CLASSES[startup.region]
              }`}
            >
              <span>{startup.country_flag}</span>
              <span>{region?.shortLabel ?? startup.country}</span>
            </span>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${stage.badgeClass}`}
            >
              {stage.shortLabel}
            </span>
          </div>

          {primaryFunding && (
            <span
              className="max-w-[130px] truncate rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
              title={primaryFunding}
            >
              {primaryFunding}
            </span>
          )}
        </div>

        <h2 className="text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition-colors duration-100 dark:text-white dark:group-hover:text-indigo-300">
          {startup.name}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600 line-clamp-2 dark:text-slate-300">
          {startup.tagline}
        </p>

        <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
          {primaryCluster && (
            <span
              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${
                CLUSTER_BADGE_CLASSES[primaryCluster.color] ?? CLUSTER_BADGE_CLASSES.slate
              }`}
            >
              {primaryCluster.shortName}
            </span>
          )}
          {specialties[0] && (
            <span className="truncate max-w-[200px] rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {specialties[0].name}
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 dark:border-slate-800">
        <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-indigo-600 group-hover:text-indigo-700 dark:text-indigo-400 dark:group-hover:text-indigo-300">
          <span>Batafsil ma’lumot</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onQuickPrint(startup);
          }}
          title="1-bosishda A4 PDF"
          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
        >
          <Printer className="h-3.5 w-3.5" />
          <span>PDF</span>
        </button>
      </div>
    </article>
  );
});
