import { memo } from "react";
import { ArrowUpRight, Lightbulb, Printer } from "lucide-react";
import type { Startup } from "../types/startup";
import {
  CLUSTER_BADGE_CLASSES,
  REGION_BADGE_CLASSES,
  getClusterById,
  getRegionById,
  getStageMeta,
  getStartupSpecialties,
} from "../utils/taxonomyHelpers";

interface StartupCardProps {
  startup: Startup;
  onOpen: (startup: Startup) => void;
  onQuickPrint: (startup: Startup) => void;
  onTagClick: (tag: string) => void;
}

export const StartupCard = memo(function StartupCard({
  startup,
  onOpen,
  onQuickPrint,
  onTagClick,
}: StartupCardProps) {
  const region = getRegionById(startup.region);
  const stage = getStageMeta(startup.stage);
  const specialties = getStartupSpecialties(startup);
  const compactFunding =
    startup.funding_amount || startup.funding_type || startup.raising_target;

  return (
    <article className="card-perf flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 hover:border-indigo-300 transition-colors duration-150 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/70">
      <div>
        {/* 1. Hudud, bosqich va yil */}
        <div className="mb-2.5 flex items-center justify-between gap-2">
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
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${stage.badgeClass}`}
              title={stage.label}
            >
              {stage.shortLabel}
            </span>
            {compactFunding && (
              <span
                className="inline-flex max-w-[140px] truncate items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                title={compactFunding}
              >
                {compactFunding}
              </span>
            )}
          </div>

          <span className="shrink-0 text-xs font-medium text-slate-500 dark:text-slate-400">
            {startup.country} • {startup.founded_year}
          </span>
        </div>

        {/* 2. Nomi va qisqa tavsif */}
        <button
          type="button"
          onClick={() => onOpen(startup)}
          className="text-left focus:outline-none w-full group"
        >
          <h2 className="text-lg font-bold text-slate-900 group-hover:text-indigo-700 transition-colors duration-100 dark:text-white dark:group-hover:text-indigo-400">
            {startup.name}
          </h2>
          <p className="mt-1 text-sm leading-snug text-slate-600 line-clamp-2 dark:text-slate-300">
            {startup.tagline}
          </p>
        </button>

        {/* 3. Asosiy klasterlar (ortiqcha shovqinsiz max 2 ta) */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {startup.clusters.slice(0, 2).map((clusterId) => {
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
          {startup.clusters.length > 2 && (
            <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
              +{startup.clusters.length - 2}
            </span>
          )}
        </div>

        {/* 4. G‘oya */}
        <div className="mt-3 rounded-xl bg-amber-50/60 p-3 border border-amber-200/70 dark:bg-amber-950/35 dark:border-amber-800/50">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900 mb-1 dark:text-amber-300">
            <Lightbulb className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>G‘oya:</span>
          </div>
          <p className="text-xs leading-relaxed text-slate-700 line-clamp-2 dark:text-slate-300">
            {startup.andijan_adaptation}
          </p>
        </div>
      </div>

      {/* 5. Yo'nalish, teglar va harakat tugmalari */}
      <div className="mt-3.5 pt-3 border-t border-slate-100 space-y-2.5 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5">
          {specialties.slice(0, 1).map((spec) => (
            <span
              key={spec.id}
              className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              {spec.name}
            </span>
          ))}
          {startup.tags.slice(0, 3).map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onTagClick(tag)}
              className="rounded px-1 py-0.5 text-[11px] font-medium text-indigo-600 hover:bg-indigo-50 hover:text-indigo-800 active:bg-indigo-100 dark:text-indigo-400 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300"
            >
              #{tag}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onOpen(startup)}
            className="inline-flex min-h-[44px] sm:min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 active:bg-indigo-800 active:scale-[0.99] transition-colors duration-100"
          >
            <span>To‘liq tahlil</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onQuickPrint(startup)}
            title="1-bosishda A4 PDF / Print Handout"
            className="inline-flex min-h-[44px] sm:min-h-[38px] items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 active:bg-slate-100 active:scale-[0.99] transition-colors duration-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Printer className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
            <span>A4 PDF</span>
          </button>
        </div>
      </div>
    </article>
  );
});
