/**
 * Lifetime runtime safety helpers:
 * - Global error & unhandled-rejection guards so transient browser errors never freeze the UI
 * - Quota-safe localStorage read/write with automatic compaction fallback
 * - Defensive numeric/array sanitization helpers
 */

const HARMLESS_REJECTION_PATTERNS = [
  'play() request was interrupted',
  'NotAllowedError',
  'AbortError',
  'BroadcastChannel',
  'clipboard',
  'ResizeObserver loop',
  'Script error'
];

let guardsInstalled = false;

export function installGlobalErrorGuards(): void {
  if (guardsInstalled || typeof window === 'undefined') return;
  guardsInstalled = true;

  window.addEventListener('unhandledrejection', (event) => {
    const reasonText =
      typeof event.reason === 'string'
        ? event.reason
        : event.reason instanceof Error
        ? `${event.reason.name}: ${event.reason.message}`
        : String(event.reason ?? '');

    if (HARMLESS_REJECTION_PATTERNS.some((p) => reasonText.includes(p))) {
      event.preventDefault();
      return;
    }
    // Keep UI responsive instead of letting unhandled promise crashes disrupt sessions
    event.preventDefault();
  });

  window.addEventListener('error', (event) => {
    const msg = String(event.message || '');
    if (HARMLESS_REJECTION_PATTERNS.some((p) => msg.includes(p))) {
      event.preventDefault();
    }
  });
}

export function safeNumber(value: unknown, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

export function safeFormatMoney(value: unknown, decimals = 2): string {
  return safeNumber(value, 0).toFixed(decimals);
}

export function safeExternalUrl(rawUrl: unknown, fallback = ''): string {
  if (typeof rawUrl !== 'string') return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function safeStorageGetString(key: string, fallback = ''): string {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const val = window.localStorage.getItem(key);
    return val === null ? fallback : val;
  } catch {
    return fallback;
  }
}

export function safeStorageSetString(key: string, value: string): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function safeStorageRemove(key: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

/**
 * Saves the app state JSON safely. If localStorage hits QuotaExceededError
 * (for example after many images or long chat logs), automatically compacts
 * historical logs while preserving balances, users, plans, settings & admin state.
 */
export function safePersistAppState(key: string, payload: Record<string, unknown>): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(payload));
    return true;
  } catch {
    try {
      const compacted: Record<string, unknown> = {
        ...payload,
        supportMessages: Array.isArray(payload.supportMessages)
          ? payload.supportMessages.slice(-120)
          : payload.supportMessages,
        workRecords: Array.isArray(payload.workRecords)
          ? payload.workRecords.slice(0, 150)
          : payload.workRecords,
        transactions: Array.isArray(payload.transactions)
          ? payload.transactions.slice(0, 200)
          : payload.transactions,
        requests: Array.isArray(payload.requests)
          ? payload.requests.slice(0, 120).map((r) => {
              if (r && typeof r === 'object') {
                const reqObj = r as Record<string, unknown>;
                const receipt = reqObj.receiptImage;
                if (typeof receipt === 'string' && receipt.length > 250_000) {
                  return { ...reqObj, receiptImage: undefined };
                }
              }
              return r;
            })
          : payload.requests
      };
      window.localStorage.setItem(key, JSON.stringify(compacted));
      return true;
    } catch {
      return false;
    }
  }
}
