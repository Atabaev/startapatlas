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
  describeSpecialtyCodes,
  getClusterById,
  getRegionById,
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
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [startup, onClose]);

  if (!startup) return null;

  const region = getRegionById(startup.region);
  const majors = describeSpecialtyCodes(startup.specialty_codes, startup.clusters);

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
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-2 sm:p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-startup-title"
    >
      <div
        className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky modal header */}
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/95 backdrop-blur px-5 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${
                REGION_BADGE_CLASSES[startup.region]
              }`}
            >
              <span>{startup.country_flag}</span>
              <span>{region?.label ?? startup.country}</span>
            </span>
            <span className="text-xs font-medium text-slate-500">
              {startup.country} • {startup.founded_year}-yil
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Nusxalandi</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Havolani ulashish</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onPrint(startup)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 shadow-sm transition"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Dars uchun Handout (PDF / Print)</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Yopish"
              className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-7 space-y-6">
          {/* Title & official website */}
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 id="modal-startup-title" className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                {startup.name}
              </h2>
              {startup.website && (
                <a
                  href={startup.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 transition"
                >
                  <span>Rasmiy sayt</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
            <p className="mt-2 text-base text-slate-600 leading-relaxed">{startup.tagline}</p>

            <div className="mt-4 flex flex-wrap gap-2">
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
          </div>

          {/* 4 core sections */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4 sm:p-5">
              <div className="mb-2 flex items-center gap-2 text-sm font-bold text-rose-900">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                <span>1. Muammo (Problem)</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-700">{startup.problem}</p>
            </div>

            <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 sm:p-5">
              <div className="mb-2 flex items-center gap-2 text-sm font-bold text-sky-900">
                <Compass className="h-4 w-4 text-sky-600 shrink-0" />
                <span>2. Muammoni qanday topishgan? (Customer Discovery)</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-700">{startup.customer_discovery}</p>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 sm:p-5">
              <div className="mb-2 flex items-center gap-2 text-sm font-bold text-emerald-900">
                <Wrench className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>3. Yechim va Qanday ishlaydi</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-700">{startup.solution}</p>
            </div>

            <div className="rounded-2xl border border-amber-300 bg-amber-50/70 p-4 sm:p-5">
              <div className="mb-2 flex items-center gap-2 text-sm font-bold text-amber-950">
                <Lightbulb className="h-4 w-4 text-amber-600 shrink-0" />
                <span>4. ASTIEDU talabasi uchun «Andijoncha moslashtirish» g‘oyasi</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-800 font-medium">
                {startup.andijan_adaptation}
              </p>
            </div>
          </div>

          {/* ASTIEDU Specialty codes mapping */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <GraduationCap className="h-4 w-4 text-indigo-600" />
              <span>Mos keladigan ASTIEDU yo‘nalishlari va mutaxassislik shifrlari</span>
            </div>

            {majors.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {majors.map((item) => (
                  <div
                    key={`${item.code}-${item.degree}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-indigo-700">{item.code}</span>
                      <span className="mx-1.5 text-slate-300">•</span>
                      <span className="font-medium text-slate-800">{item.majorName}</span>
                    </div>
                    <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      {item.degree === "bakalavr" ? "Bakalavr" : "Magistratura"}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {startup.specialty_codes.map((code) => (
                  <span
                    key={code}
                    className="rounded-md bg-white border border-slate-200 px-2 py-1 font-mono text-xs font-semibold text-slate-700"
                  >
                    {code}
                  </span>
                ))}
              </div>
            )}

            {/* Tags */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70">
              <span className="text-xs font-semibold text-slate-500">Teglar:</span>
              {startup.tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    onTagClick(tag);
                    onClose();
                  }}
                  className="rounded-full border border-indigo-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 transition"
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
