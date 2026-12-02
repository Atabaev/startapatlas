import { memo } from "react";
import { BookOpen, ExternalLink, Lightbulb, Printer } from "lucide-react";
import type { Startup } from "../types/startup";
import {
  getClusterById,
  getRegionById,
  getStageMeta,
  getStartupSpecialties,
} from "../utils/taxonomyHelpers";

interface TelegramPostCardProps {
  startup: Startup;
  onOpen: (startup: Startup) => void;
  onQuickPrint: (startup: Startup) => void;
  onTagClick: (tag: string) => void;
}

/**
 * Familiar Telegram-channel post card layout for effortless scrolling on mobile and desktop.
 */
export const TelegramPostCard = memo(function TelegramPostCard({
  startup,
  onOpen,
  onQuickPrint,
  onTagClick,
}: TelegramPostCardProps) {
  const region = getRegionById(startup.region);
  const stage = getStageMeta(startup.stage);
  const specialties = getStartupSpecialties(startup);
  const primaryCluster = getClusterById(startup.clusters[0]);
  const fundingLabel = [startup.funding_type, startup.funding_amount].filter(Boolean).join(" • ");

  return (
    <article className="card-perf rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
      {/* Post author / channel header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-lg border border-indigo-200 dark:bg-indigo-950/60 dark:border-indigo-800/70">
            {startup.country_flag}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpen(startup)}
                className="text-left text-base sm:text-lg font-bold text-slate-900 hover:text-indigo-700 dark:text-white dark:hover:text-indigo-400"
              >
                {startup.name}
              </button>
              <span
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${stage.badgeClass}`}
              >
                {stage.shortLabel}
              </span>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {region?.shortLabel ?? startup.country} • {startup.founded_year}-yil
              {primaryCluster ? ` • ${primaryCluster.shortName}` : ""}
            </div>
          </div>
        </div>
      </div>

      {/* Post body (like a readable channel post) */}
      <div className="space-y-2.5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
        <p className="font-medium text-slate-900 dark:text-white">{startup.tagline}</p>

        <p className="text-[13px] text-slate-600 dark:text-slate-300 line-clamp-2">
          <strong className="text-slate-800 dark:text-slate-200">Muammo:</strong> {startup.problem}
        </p>

        {/* Telegram-style quoted G'oya block */}
        <div className="rounded-r-xl border-l-4 border-amber-500 bg-amber-50/60 py-2 px-3 dark:bg-amber-950/30 dark:border-amber-500">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-300">
            <Lightbulb className="h-3.5 w-3.5 shrink-0" />
            <span>G‘oya:</span>
          </div>
          <p className="mt-0.5 text-[13px] leading-relaxed text-slate-700 dark:text-slate-300 line-clamp-2">
            {startup.andijan_adaptation}
          </p>
        </div>

        {(fundingLabel || startup.traction || specialties[0]) && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
            {fundingLabel && (
              <span>
                💰 <strong className="text-emerald-700 dark:text-emerald-400">{fundingLabel}</strong>
              </span>
            )}
            {startup.traction && (
              <span>
                📈 <strong className="text-slate-800 dark:text-slate-200">{startup.traction}</strong>
              </span>
            )}
            {specialties[0] && (
              <span>🎓 {specialties[0].name}</span>
            )}
          </div>
        )}

        {/* Inline clickable hashtags */}
        {startup.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {startup.tags.slice(0, 5).map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onTagClick(tag)}
                className="text-xs font-medium text-sky-600 hover:underline dark:text-sky-400"
              >
                #{tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Telegram-style inline keyboard buttons */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 pt-1">
        <button
          type="button"
          onClick={() => onOpen(startup)}
          className="inline-flex min-h-[40px] sm:min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-indigo-700 active:bg-indigo-800 transition-colors duration-100"
        >
          <BookOpen className="h-4 w-4" />
          <span>To‘liq tahlil</span>
        </button>

        <button
          type="button"
          onClick={() => onQuickPrint(startup)}
          className="inline-flex min-h-[40px] sm:min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-[13px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <Printer className="h-4 w-4" />
          <span>A4 PDF</span>
        </button>

        {startup.website && (
          <a
            href={startup.website}
            target="_blank"
            rel="noopener noreferrer"
            className="col-span-2 sm:col-span-1 inline-flex min-h-[40px] sm:min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-[13px] font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300 dark:hover:bg-slate-700"
          >
            <span>Rasmiy sayt</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    </article>
  );
});
