export interface ExchangeRateResponse {
  rate: number | null;
  source: string;
  updatedAt: string;
  currency: string;
}

const CACHE_KEY = "dealflow_bdt_rate_cache";
const CACHE_TTL_MS = 1000 * 60 * 60;

function getCachedRate(): ExchangeRateResponse | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const cached = JSON.parse(raw) as ExchangeRateResponse;
    if (!cached.rate || Date.now() - new Date(cached.updatedAt).getTime() > CACHE_TTL_MS) {
      return null;
    }
    return cached;
  } catch {
    return null;
  }
}

function setCachedRate(rate: number | null, source: string) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ rate, source, updatedAt: new Date().toISOString(), currency: "BDT" }));
  } catch {
    // ignore storage errors
  }
}

export async function getBdtExchangeRate(): Promise<ExchangeRateResponse> {
  const cached = getCachedRate();
  if (cached) return cached;

  try {
    const response = await fetch("https://open.er-api.com/v6/latest/USD", { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error("Exchange rate API unavailable");
    const data = await response.json();
    const rate = data?.rates?.BDT ?? null;
    const result: ExchangeRateResponse = { rate, source: "open.er-api.com", updatedAt: new Date().toISOString(), currency: "BDT" };
    setCachedRate(rate, result.source);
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
