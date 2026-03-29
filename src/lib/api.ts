import { getCachedRate, setCachedRate, CachedRate } from "./cache";

interface ZipTaxPostalResponse {
  version: string;
  rCode: number;
  results: Array<{
    geoPostalCode: string;
    geoCity: string;
    geoCounty: string;
    geoState: string;
    taxSales: number;
    taxUse: number;
    stateSalesTax: number;
    stateUseTax: number;
    citySalesTax: number;
    cityUseTax: number;
    cityTaxCode: string;
    countySalesTax: number;
    countyUseTax: number;
    countyTaxCode: string;
    districtSalesTax: number;
    districtUseTax: number;
    district1Code: string;
    district1SalesTax: number;
    district1UseTax: number;
    originDestination: string;
    txbService: string;
    txbFreight: string;
  }> | null;
  addressDetail?: {
    normalizedAddress: string;
    incorporated: string;
    geoLat: number;
    geoLng: number;
  };
}

export interface TaxRateResult {
  rate: number;
  city: string;
  state: string;
  county: string;
  zipCode: string;
  fromCache: boolean;
}

export async function fetchTaxRate(
  zipCode: string,
  apiKey: string,
): Promise<TaxRateResult> {
  const cached = await getCachedRate(zipCode);
  if (cached) {
    return {
      rate: cached.rate,
      city: cached.city,
      state: cached.state,
      county: cached.county,
      zipCode: cached.zipCode,
      fromCache: true,
    };
  }

  const url = `https://api.zip-tax.com/request/v60?key=${encodeURIComponent(apiKey)}&postalcode=${encodeURIComponent(zipCode)}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`API request failed with status ${response.status}`);
  }

  let data: ZipTaxPostalResponse;
  try {
    data = (await response.json()) as ZipTaxPostalResponse;
  } catch {
    throw new Error(
      `API returned invalid response (status ${response.status})`,
    );
  }

  if (!data.rCode || data.rCode !== 100) {
    const errorMessages: Record<number, string> = {
      101: "Invalid API key",
      104: "Invalid postal code",
      108: "API request limit reached",
      109: "Address is incomplete or invalid",
      110: "No result found for this zip code",
    };
    const rCode = data.rCode ?? "unknown";
    throw new Error(
      errorMessages[rCode as number] || `API error (code ${rCode})`,
    );
  }

  if (!data.results || data.results.length === 0) {
    throw new Error("No tax rate found for this zip code");
  }

  const result = data.results[0];

  const cachedRate: CachedRate = {
    zipCode,
    rate: result.taxSales,
    city: result.geoCity,
    state: result.geoState,
    county: result.geoCounty,
    cachedAt: Date.now(),
  };

  await setCachedRate(cachedRate);

  return {
    rate: result.taxSales,
    city: result.geoCity,
    state: result.geoState,
    county: result.geoCounty,
    zipCode,
    fromCache: false,
  };
}

export function calculateTax(
  amount: number,
  rate: number,
): {
  taxAmount: number;
  total: number;
} {
  const taxAmount = amount * rate;
  const total = amount + taxAmount;
  return { taxAmount, total };
}
