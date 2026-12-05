import { useEffect, useState } from "react";
import { Eye } from "lucide-react";
import { trackAndFetchVisits } from "../utils/analytics";

/**
 * Unobtrusive footer visitor counter badge backed by Abacus (cookieless).
 * Renders nothing if offline or the counter service is unreachable.
 */
export function VisitorCounter() {
  const [visits, setVisits] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    trackAndFetchVisits().then((count) => {
      if (!cancelled && count !== null) {
        setVisits(count);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  if (visits === null) return null;

  return (
    <span
      title="Saytga umumiy tashriflar soni"
      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-[#454545] dark:border-slate-700 dark:bg-slate-800 dark:text-[#d7d7d7]"
    >
      <Eye className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-300 shrink-0" />
      <span>
        Tashriflar:{" "}
        <strong className="font-semibold text-slate-900 dark:text-white">
          {visits.toLocaleString("uz-UZ")}
        </strong>
      </span>
    </span>
  );
}
