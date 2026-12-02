import type { Startup } from "../types/startup";
import {
  getClusterById,
  getRegionById,
  getStageMeta,
  getStartupSpecialties,
} from "../utils/taxonomyHelpers";

interface PrintHandoutProps {
  startup: Startup | null;
}

/**
 * Dedicated 1-page A4 print layout rendered only during browser print / PDF export.
 */
export function PrintHandout({ startup }: PrintHandoutProps) {
  if (!startup) return null;

  const region = getRegionById(startup.region);
  const stage = getStageMeta(startup.stage);
  const specialties = getStartupSpecialties(startup);

  return (
    <div className="print-only text-slate-900">
      <div className="border-b-2 border-slate-900 pb-3 mb-4 flex items-start justify-between gap-4">
        <div className="flex items-start gap-2.5">
          <img
            src={`${import.meta.env.BASE_URL}logo-mark.png`}
            alt=""
            width={36}
            height={36}
            className="h-9 w-9 shrink-0 object-contain mt-0.5"
          />
          <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-700">
            Andijon davlat texnika instituti (ADTI) • Startaplar klubi tarqatma materiali
          </p>
          <h1 className="text-2xl font-extrabold mt-1">
            {startup.country_flag} {startup.name}
          </h1>
          <p className="text-xs text-slate-700 mt-0.5">{startup.tagline}</p>
          </div>
        </div>

        <div className="text-right text-[10px] text-slate-600 shrink-0">
          <div className="font-semibold text-slate-900">
            Miqyos: {region?.shortLabel ?? startup.region} • {stage.shortLabel}
          </div>
          <div>
            Davlat: {startup.country} ({startup.founded_year})
          </div>
          {(startup.funding_amount || startup.funding_type) && (
            <div className="font-medium text-slate-800 mt-0.5">
              {[startup.funding_type, startup.funding_amount].filter(Boolean).join(": ")}
            </div>
          )}
          {startup.website && <div className="font-mono mt-0.5">{startup.website}</div>}
        </div>
      </div>

      {/* Clusters & directions */}
      <div className="mb-4 rounded-lg border border-slate-300 bg-slate-50 p-2.5 text-[10px]">
        <div className="font-bold text-slate-800 mb-1">
          ADTI Yo‘nalish klasterlari:{" "}
          <span className="font-normal">
            {startup.clusters
              .map((id) => {
                const c = getClusterById(id);
                return c ? `${c.number}. ${c.name}` : id;
              })
              .join(" | ")}
          </span>
        </div>
        {specialties.length > 0 && (
          <div className="text-slate-700">
            <span className="font-bold">Mos yo‘nalishlar: </span>
            {specialties.map((s) => s.name).join(", ")}
          </div>
        )}
      </div>

      {/* 4 structured analysis blocks */}
      <div className="space-y-3">
        <div className="rounded-lg border border-slate-300 p-3">
          <h2 className="text-xs font-bold uppercase tracking-wide text-rose-800 mb-1">
            1. Muammo (Problem)
          </h2>
          <p className="text-xs leading-relaxed text-slate-800">{startup.problem}</p>
        </div>

        <div className="rounded-lg border border-slate-300 p-3">
          <h2 className="text-xs font-bold uppercase tracking-wide text-sky-800 mb-1">
            2. Muammoni qanday topishgan? (Customer Discovery)
          </h2>
          <p className="text-xs leading-relaxed text-slate-800">{startup.customer_discovery}</p>
        </div>

        <div className="rounded-lg border border-slate-300 p-3">
          <h2 className="text-xs font-bold uppercase tracking-wide text-emerald-800 mb-1">
            3. Yechim va Qanday ishlaydi
          </h2>
          <p className="text-xs leading-relaxed text-slate-800">{startup.solution}</p>
        </div>

        <div className="rounded-lg border-2 border-amber-500 bg-amber-50/40 p-3">
          <h2 className="text-xs font-bold uppercase tracking-wide text-amber-900 mb-1">
            4. G‘oya
          </h2>
          <p className="text-xs leading-relaxed font-medium text-slate-900">
            {startup.andijan_adaptation}
          </p>
        </div>
      </div>

      {/* Classroom group discussion box */}
      <div className="mt-4 rounded-lg border border-dashed border-slate-400 p-3">
        <div className="text-[11px] font-bold text-slate-800 mb-1.5">
          Darsda jamoaviy muhokama uchun topshiriq (10 daqiqa):
        </div>
        <ol className="list-decimal list-inside text-[10px] text-slate-700 space-y-1">
          <li>
            Mahalliy sharoitdagi qaysi korxona, bozor yoki fermer xo‘jaligida xuddi shu muammo bor?
          </li>
          <li>
            Ushbu yechimning eng arzon birinchi prototipini (MVP) 2 hafta ichida qanday yasash mumkin?
          </li>
          <li>
            Sizning yo‘nalishingiz ({specialties[0]?.name ?? "ADTI"}) bu jamoada qaysi texnik qismni bajaradi?
          </li>
        </ol>
      </div>

      <div className="mt-3 pt-2 border-t border-slate-200 flex items-center justify-between text-[9px] text-slate-500">
        <span>Teglar: {startup.tags.map((t) => `#${t}`).join(" ")}</span>
        <span>ADTI Startap Atlas • Andijon davlat texnika instituti Startaplar klubi</span>
      </div>
    </div>
  );
}
