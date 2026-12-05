import { useEffect, useState } from "react";
import { Eye } from "lucide-react";
import { trackAndFetchVisits, type VisitStats } from "../utils/analytics";

/**
 * Unobtrusive footer visitor stats badge (daily, monthly, all-time) backed by Abacus.
 * Renders nothing if offline or the counter service is unreachable.
 */
export function VisitorCounter() {
  const [stats, setStats] = useState<VisitStats | null>(null);

  useEffect(() => {
    let cancelled = false;

    trackAndFetchVisits().then((data) => {
      if (!cancelled && data !== null) {
        setStats(data);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  if (!stats) return null;

  const items: { label: string; value: number }[] = [];
  if (stats.daily !== null) items.push({ label: "Bugun", value: stats.daily });
  if (stats.monthly !== null) items.push({ label: "Shu oy", value: stats.monthly });
  if (stats.total !== null) items.push({ label: "Jami", value: stats.total });

  if (items.length === 0) return null;

  return (
    <span
      title="Saytga tashriflar: Bugun • Shu oy • Jami"
      className="inline-flex min-h-[34px] flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-xl border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-[#454545] dark:border-slate-700 dark:bg-slate-800 dark:text-[#d7d7d7]"
    >
      <Eye className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-300 shrink-0" />
      {items.map((item, idx) => (
        <span key={item.label} className="inline-flex items-center gap-1">
          {idx > 0 && <span className="opacity-40 pr-1">·</span>}
          <span>{item.label}:</span>
          <strong className="font-semibold text-slate-900 dark:text-white">
            {item.value.toLocaleString("uz-UZ")}
          </strong>
        </span>
      ))}
    </span>
  );
}
