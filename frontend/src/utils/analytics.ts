const COUNTER_API_BASE = "https://abacus.jasoncameron.dev";
const COUNTER_NAMESPACE = "atabaev-startapatlas";
const COUNTER_KEY = "visits";
const SESSION_FLAG = "adti-atlas-visit-counted";

let pendingVisitPromise: Promise<number | null> | null = null;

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

function wasCountedInSession(): boolean {
  try {
    return window.sessionStorage.getItem(SESSION_FLAG) === "1";
  } catch {
    return false;
  }
}

function markCountedInSession(): void {
  try {
    window.sessionStorage.setItem(SESSION_FLAG, "1");
  } catch {
    // Ignore storage restrictions in strict privacy modes
  }
}

async function requestCounter(action: "hit" | "get"): Promise<number | null> {
  try {
    const endpoint = `${COUNTER_API_BASE}/${action}/${COUNTER_NAMESPACE}/${COUNTER_KEY}`;
    const response = await fetch(endpoint, {
      method: "GET",
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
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
 * Privacy-friendly, cookieless visitor counter powered by Abacus.
 * Memoized per page load so React StrictMode never double-counts,
 * and deduplicated per browser session using /hit once then /get.
 */
export function trackAndFetchVisits(): Promise<number | null> {
  if (pendingVisitPromise) return pendingVisitPromise;

  const shouldIncrement = !isLocalEnvironment() && !wasCountedInSession();
  const action: "hit" | "get" = shouldIncrement ? "hit" : "get";

  pendingVisitPromise = requestCounter(action).then((count) => {
    if (shouldIncrement && count !== null) {
      markCountedInSession();
    }
    return count;
  });

  return pendingVisitPromise;
}
