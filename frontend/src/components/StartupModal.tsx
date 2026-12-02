import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  Compass,
  ExternalLink,
  GraduationCap,
  Lightbulb,
  Printer,
  Share2,
  Wrench,
  X,
} from "lucide-react";
import type { Startup } from "../types/startup";
import {
  CLUSTER_BADGE_CLASSES,
  REGION_BADGE_CLASSES,
  getClusterById,
  getRegionById,
  getStageMeta,
  getStartupSpecialties,
} from "../utils/taxonomyHelpers";

interface StartupModalProps {
  startup: Startup | null;
  onClose: () => void;
  onPrint: (startup: Startup) => void;
  onTagClick: (tag: string) => void;
}

export function StartupModal({
  startup,
  onClose,
  onPrint,
  onTagClick,
}: StartupModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!startup) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [startup, onClose]);

  if (!startup) return null;

  const region = getRegionById(startup.region);
  const stage = getStageMeta(startup.stage);
  const specialties = getStartupSpecialties(startup);
  const hasFinancialInfo = Boolean(
    startup.funding_type ||
      startup.funding_amount ||
      startup.raising_target ||
      startup.personal_investment ||
      startup.traction
  );

  const handleCopyShareLink = async () => {
    try {
      const shareUrl = `${window.location.origin}${window.location.pathname}?startup=${encodeURIComponent(
        startup.id
      )}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be restricted in non-HTTPS contexts
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 dark:bg-black/75 p-2 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-startup-title"
    >
      <div
        className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-lg border border-slate-200 dark:bg-slate-900 dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Solid sticky modal header for fast scrolling */}
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 sm:px-5 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                REGION_BADGE_CLASSES[startup.region]
              }`}
            >
              <span>{startup.country_flag}</span>
              <span>{region?.label ?? startup.country}</span>
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {startup.country} • {startup.founded_year}-yil
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex min-h-[40px] sm:min-h-[34px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 active:bg-slate-100 transition-colors duration-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Nusxalandi</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Ulashish</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onPrint(startup)}
              className="inline-flex min-h-[40px] sm:min-h-[34px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 active:bg-indigo-800 transition-colors duration-100"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>A4 Handout (PDF)</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Yopish"
              className="inline-flex min-h-[40px] min-w-[40px] sm:min-h-[34px] sm:min-w-[34px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-700 active:bg-slate-200 transition-colors duration-100 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-7 space-y-5">
          {/* Title & official website */}
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 id="modal-startup-title" className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                {startup.name}
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                {startup.website && (
                  <a
                    href={startup.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 transition-colors duration-100 dark:bg-slate-800 dark:text-indigo-300 dark:hover:bg-slate-700"
                  >
                    <span>Rasmiy sayt</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                {startup.source?.url && startup.source.url !== startup.website && (
                  <a
                    href={startup.source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={startup.source.name ? `Manba: ${startup.source.name}` : "Manba havolasi"}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors duration-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
                  >
                    <span>{startup.source.name ? `Manba: ${startup.source.name}` : "Manba"}</span>
                    <ExternalLink className="h-3 w-3 opacity-75" />
                  </a>
                )}
              </div>
            </div>
            <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">{startup.tagline}</p>

            <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-semibold ${stage.badgeClass}`}
              >
                Bosqich: {stage.label}
              </span>
              {startup.clusters.map((clusterId) => {
                const cluster = getClusterById(clusterId);
                if (!cluster) return null;
                const cls = CLUSTER_BADGE_CLASSES[cluster.color] ?? CLUSTER_BADGE_CLASSES.slate;
                return (
                  <span
                    key={clusterId}
                    className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-semibold ${cls}`}
                  >
                    {cluster.number}. {cluster.name}
                  </span>
                );
              })}
            </div>

            {hasFinancialInfo && (
              <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 rounded-2xl border border-slate-200 bg-slate-50/80 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/50">
                {startup.funding_type && (
                  <div className="rounded-xl bg-white px-3 py-2 border border-slate-200/80 dark:bg-slate-900 dark:border-slate-700/80">
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Mablag‘ manbasi</div>
                    <div className="mt-0.5 font-bold text-slate-900 dark:text-slate-100">{startup.funding_type}</div>
                  </div>
                )}
                {startup.funding_amount && (
                  <div className="rounded-xl bg-white px-3 py-2 border border-slate-200/80 dark:bg-slate-900 dark:border-slate-700/80">
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Jalb qilingan mablag‘</div>
                    <div className="mt-0.5 font-bold text-emerald-700 dark:text-emerald-400">{startup.funding_amount}</div>
                  </div>
                )}
                {startup.raising_target && (
                  <div className="rounded-xl bg-white px-3 py-2 border border-slate-200/80 dark:bg-slate-900 dark:border-slate-700/80">
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Izlanayotgan maqsad</div>
                    <div className="mt-0.5 font-bold text-indigo-700 dark:text-indigo-400">{startup.raising_target}</div>
                  </div>
                )}
                {startup.personal_investment && (
                  <div className="rounded-xl bg-white px-3 py-2 border border-slate-200/80 dark:bg-slate-900 dark:border-slate-700/80">
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Shaxsiy mablag‘ / Aktivlar</div>
                    <div className="mt-0.5 font-bold text-slate-900 dark:text-slate-100">{startup.personal_investment}</div>
                  </div>
                )}
                {startup.traction && (
                  <div className="rounded-xl bg-white px-3 py-2 border border-slate-200/80 dark:bg-slate-900 dark:border-slate-700/80">
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Asosiy natija / Ko‘lam</div>
                    <div className="mt-0.5 font-bold text-slate-900 dark:text-slate-100">{startup.traction}</div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 4 core sections */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4 dark:border-rose-900/70 dark:bg-rose-950/30">
              <div className="mb-1.5 flex items-center gap-2 text-sm font-bold text-rose-900 dark:text-rose-300">
                <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
                <span>1. Muammo (Problem)</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{startup.problem}</p>
            </div>

            <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 dark:border-sky-900/70 dark:bg-sky-950/30">
              <div className="mb-1.5 flex items-center gap-2 text-sm font-bold text-sky-900 dark:text-sky-300">
                <Compass className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" />
                <span>2. Muammoni qanday topishgan? (Customer Discovery)</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{startup.customer_discovery}</p>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-900/70 dark:bg-emerald-950/30">
              <div className="mb-1.5 flex items-center gap-2 text-sm font-bold text-emerald-900 dark:text-emerald-300">
                <Wrench className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>3. Yechim va Qanday ishlaydi</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{startup.solution}</p>
            </div>

            <div className="rounded-2xl border border-amber-300 bg-amber-50/70 p-4 dark:border-amber-800/70 dark:bg-amber-950/35">
              <div className="mb-1.5 flex items-center gap-2 text-sm font-bold text-amber-950 dark:text-amber-300">
                <Lightbulb className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>4. G‘oya</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200 font-medium">
                {startup.andijan_adaptation}
              </p>
            </div>
          </div>

          {/* ADTI unified directions */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <GraduationCap className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <span>Mos keladigan ADTI yo‘nalishlari</span>
            </div>

            {specialties.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {specialties.map((item) => (
                  <span
                    key={item.id}
                    className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    {item.name}
                  </span>
                ))}
              </div>
            )}

            {/* Tags */}
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Teglar:</span>
              {startup.tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    onTagClick(tag);
                    onClose();
                  }}
                  className="min-h-[32px] sm:min-h-[26px] rounded-full border border-indigo-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 active:bg-indigo-100 transition-colors duration-100 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300 dark:hover:bg-indigo-950/60"
                >
                  #{tag}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
