import { useState, useEffect, useMemo } from "react";
import { getPreferenceValues, Detail, ActionPanel, Action } from "@raycast/api";
import { fetchTaxRate, calculateTax, TaxRateResult } from "./lib/api";

interface Preferences {
  apiKey: string;
  defaultZipCode: string;
  defaultTaxRate: string;
}

interface Arguments {
  amount: string;
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);
}

export default function Command({ arguments: args }: { arguments: Arguments }) {
  const preferences = useMemo(() => getPreferenceValues<Preferences>(), []);
  const [result, setResult] = useState<{
    total: number;
    taxAmount: number;
    rate: number;
    ratePercent: string;
    location?: string;
    error?: string;
  } | null>(null);

  const amount = args?.amount;

  useEffect(() => {
    let cancelled = false;

    async function calculate() {
      if (!amount) {
        if (!cancelled) setResult(null);
        return;
      }

      const parsedAmount = parseFloat(amount.replace(/[$,]/g, ""));
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        if (!cancelled)
          setResult({
            error: "Invalid amount - please enter a positive number",
            total: 0,
            taxAmount: 0,
            rate: 0,
            ratePercent: "0",
          });
        return;
      }

      const customRate = preferences.defaultTaxRate
        ? parseFloat(preferences.defaultTaxRate)
        : NaN;

      if (!isNaN(customRate) && customRate > 0) {
        const rate = customRate / 100;
        const { taxAmount, total } = calculateTax(parsedAmount, rate);
        if (!cancelled)
          setResult({
            total,
            taxAmount,
            rate,
            ratePercent: customRate.toString(),
          });
        return;
      }

      const zipCode = preferences.defaultZipCode?.trim();
      if (!zipCode) {
        setResult({
          error: "No default tax rate or zip code set in preferences",
          total: 0,
          taxAmount: 0,
          rate: 0,
          ratePercent: "0",
        });
        return;
      }

      if (!preferences.apiKey) {
        setResult({
          error: "API key required - set in preferences",
          total: 0,
          taxAmount: 0,
          rate: 0,
          ratePercent: "0",
        });
        return;
      }

      try {
        const taxResult: TaxRateResult = await fetchTaxRate(
          zipCode,
          preferences.apiKey,
        );
        const { taxAmount, total } = calculateTax(parsedAmount, taxResult.rate);
        const ratePercent = (taxResult.rate * 100).toFixed(4);
        setResult({
          total,
          taxAmount,
          rate: taxResult.rate,
          ratePercent,
          location: `${taxResult.city}, ${taxResult.state} ${taxResult.zipCode}`,
        });
      } catch (error) {
        setResult({
          error:
            error instanceof Error ? error.message : "Failed to fetch tax rate",
          total: 0,
          taxAmount: 0,
          rate: 0,
          ratePercent: "0",
        });
      }
    }

    calculate();

    return () => {
      cancelled = true;
    };
  }, [amount, preferences]);

  if (!amount) {
    return (
      <Detail markdown="# Enter Amount\n\nType a number after tax to calculate." />
    );
  }

  if (!result) {
    return <Detail markdown="# Calculating..." />;
  }

  if (!result) {
    return <Detail markdown="# Calculating..." />;
  }

  if (result.error) {
    return <Detail markdown={`# Error\n\n${result.error}`} />;
  }

  const locationText = result.location
    ? `\n\n**Location:** ${result.location}`
    : "";

  return (
    <Detail
      markdown={`# Sales Tax\n\n**Total:** ${formatCurrency(result.total)}\n\n**Tax:** ${formatCurrency(result.taxAmount)}\n\n**Rate:** ${result.ratePercent}%${locationText}`}
      actions={
        <ActionPanel>
          <Action.CopyToClipboard
            title="Copy Total"
            content={formatCurrency(result.total)}
          />
          <Action.CopyToClipboard
            title="Copy Tax"
            content={formatCurrency(result.taxAmount)}
          />
        </ActionPanel>
      }
    />
  );
}
