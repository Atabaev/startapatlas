const COUNTER_API_BASE = "https://abacus.jasoncameron.dev";
const COUNTER_NAMESPACE = "atabaev-startapatlas";
const TOTAL_KEY = "visits";
const SESSION_DATE_KEY = "adti-atlas-visit-date";

export interface VisitStats {
  daily: number | null;
  monthly: number | null;
  total: number | null;
}

let pendingVisitPromise: Promise<VisitStats | null> | null = null;

function isLocalEnvironment(): boolean {
  if (typeof window === "undefined") return true;
  const { hostname, protocol } = window.location;
  return (
    protocol === "file:" ||
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === ""
  );
}

function getTashkentDateParts(): {
  dayKey: string;
  monthKey: string;
  dayStamp: string;
} {
  // Asia/Tashkent is fixed UTC+5 year-round; shift once so midnight rollovers align locally
  const shifted = new Date(Date.now() + 5 * 60 * 60 * 1000);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const day = String(shifted.getUTCDate()).padStart(2, "0");
  const monthStamp = `${year}-${month}`;
  const dayStamp = `${monthStamp}-${day}`;
  return {
    dayKey: `visits-${dayStamp}`,
    monthKey: `visits-${monthStamp}`,
    dayStamp,
  };
}

function getStoredVisitDate(): string | null {
  try {
    return window.sessionStorage.getItem(SESSION_DATE_KEY);
  } catch {
    return null;
  }
}

function setStoredVisitDate(dayStamp: string): void {
  try {
    window.sessionStorage.setItem(SESSION_DATE_KEY, dayStamp);
  } catch {
    // Ignore storage restrictions in strict privacy modes
  }
}

async function requestCounter(action: "hit" | "get", key: string): Promise<number | null> {
  try {
    const endpoint = `${COUNTER_API_BASE}/${action}/${COUNTER_NAMESPACE}/${key}`;
    const response = await fetch(endpoint, {
      method: "GET",
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    if (action === "get" && response.status === 404) return 0;
    if (!response.ok) return null;

    const payload = (await response.json()) as { value?: unknown };
    if (typeof payload.value === "number" && Number.isFinite(payload.value) && payload.value >= 0) {
      return payload.value;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Privacy-friendly, cookieless visitor stats (daily, monthly, all-time) powered by Abacus.
 * Memoized per page load so React StrictMode never double-counts,
 * and deduplicated per day/session using /hit once then /get.
 */
export function trackAndFetchVisits(): Promise<VisitStats | null> {
  if (pendingVisitPromise) return pendingVisitPromise;

  const { dayKey, monthKey, dayStamp } = getTashkentDateParts();
  const shouldIncrement = !isLocalEnvironment() && getStoredVisitDate() !== dayStamp;
  const action: "hit" | "get" = shouldIncrement ? "hit" : "get";

  pendingVisitPromise = Promise.all([
    requestCounter(action, dayKey),
    requestCounter(action, monthKey),
    requestCounter(action, TOTAL_KEY),
  ]).then(([daily, monthly, total]) => {
    if (daily === null && monthly === null && total === null) {
      return null;
    }
    if (shouldIncrement) {
      setStoredVisitDate(dayStamp);
    }
    return { daily, monthly, total };
  });

  return pendingVisitPromise;
}
