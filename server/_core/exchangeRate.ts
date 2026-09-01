export interface ExchangeRateResponse {
  rate: number | null;
  source: string;
  updatedAt: string;
  currency: string;
}

const CACHE_TTL_MS = 1000 * 60 * 60;

let memoryCache: { data: ExchangeRateResponse; expiresAt: number } | null = null;

function setMemoryCache(data: ExchangeRateResponse) {
  memoryCache = { data, expiresAt: Date.now() + CACHE_TTL_MS };
}

function getMemoryCache(): ExchangeRateResponse | null {
  if (!memoryCache) return null;
  if (Date.now() > memoryCache.expiresAt) {
    memoryCache = null;
    return null;
  }
  return memoryCache.data;
}

export async function getBdtExchangeRate(): Promise<ExchangeRateResponse> {
  const cached = getMemoryCache();
  if (cached) return cached;

  try {
    const response = await fetch("https://open.er-api.com/v6/latest/USD", { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error("Exchange rate API unavailable");
    const data = await response.json();
    const rate = typeof data?.rates?.BDT === "number" ? data.rates.BDT : null;
    const result: ExchangeRateResponse = { rate, source: "open.er-api.com", updatedAt: new Date().toISOString(), currency: "BDT" };
    setMemoryCache(result);
    return result;
  } catch {
    const result: ExchangeRateResponse = { rate: null, source: "unavailable", updatedAt: new Date().toISOString(), currency: "BDT" };
    return result;
  }
}

export function formatBdt(usdAmount: number, rate: number | null): string {
  if (!rate) return "৳--";
  const bdt = usdAmount * rate;
  return `৳${bdt.toLocaleString("en-BD", { maximumFractionDigits: 0 })}`;
}
