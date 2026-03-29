import { LocalStorage } from "@raycast/api";

export interface CachedRate {
  zipCode: string;
  rate: number;
  city: string;
  state: string;
  county: string;
  cachedAt: number;
}

const CACHE_TTL = 24 * 60 * 60 * 1000;
const CACHE_PREFIX = "tax_rate_";

function getCacheKey(zipCode: string): string {
  return `${CACHE_PREFIX}${zipCode}`;
}

export async function getCachedRate(
  zipCode: string,
): Promise<CachedRate | null> {
  const raw = await LocalStorage.getItem<string>(getCacheKey(zipCode));
  if (!raw) return null;

  try {
    const cached: CachedRate = JSON.parse(raw);
    if (Date.now() - cached.cachedAt > CACHE_TTL) {
      await LocalStorage.removeItem(getCacheKey(zipCode));
      return null;
    }
    return cached;
  } catch {
    return null;
  }
}

export async function setCachedRate(rate: CachedRate): Promise<void> {
  await LocalStorage.setItem(getCacheKey(rate.zipCode), JSON.stringify(rate));
}
