import { useState } from "react";
import {
  Action,
  ActionPanel,
  Detail,
  Form,
  Icon,
  showToast,
  Toast,
  useNavigation,
} from "@raycast/api";
import { getPreferenceValues } from "@raycast/api";
import { fetchTaxRate, calculateTax, TaxRateResult } from "./lib/api";

interface Preferences {
  apiKey: string;
  defaultZipCode: string;
  defaultTaxRate: string;
}

interface TaxBreakdown {
  amount: number;
  rate: number;
  rateSource: string;
  taxAmount: number;
  total: number;
  city: string;
  state: string;
  county: string;
  zipCode: string;
  fromCache: boolean;
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);
}

function formatRate(rate: number): string {
  return `${(rate * 100).toFixed(4)}%`;
}

function TaxResult({
  breakdown,
  onReset,
}: {
  breakdown: TaxBreakdown;
  onReset: () => void;
}) {
  const cacheIcon = breakdown.fromCache ? "📦 Cached" : "🌐 Live";
  const markdown = `
# Sales Tax Result

## ${formatCurrency(breakdown.total)} Total

| | |
|---|---|
| **Subtotal** | ${formatCurrency(breakdown.amount)} |
| **Tax Rate** | ${formatRate(breakdown.rate)} ${breakdown.fromCache ? "(cached)" : ""} |
| **Tax Amount** | ${formatCurrency(breakdown.taxAmount)} |
| **Total** | ${formatCurrency(breakdown.total)} |

---

### Location Details

| | |
|---|---|
| **Zip Code** | ${breakdown.zipCode} |
| **City** | ${breakdown.city} |
| **State** | ${breakdown.state} |
| **County** | ${breakdown.county} |
| **Source** | ${cacheIcon} |
| **Rate Source** | ${breakdown.rateSource} |
`;

  const copyDetails = `Subtotal: ${formatCurrency(breakdown.amount)}
Tax Rate: ${formatRate(breakdown.rate)}
Tax Amount: ${formatCurrency(breakdown.taxAmount)}
Total: ${formatCurrency(breakdown.total)}
Location: ${breakdown.city}, ${breakdown.state} ${breakdown.zipCode}`;

  return (
    <Detail
      markdown={markdown}
      navigationTitle="Sales Tax Result"
      actions={
        <ActionPanel>
          <Action.CopyToClipboard
            title="Copy Total"
            content={formatCurrency(breakdown.total)}
          />
          <Action.CopyToClipboard
            title="Copy Tax Amount"
            content={formatCurrency(breakdown.taxAmount)}
          />
          <Action.CopyToClipboard
            title="Copy All Details"
            content={copyDetails}
          />
          <Action
            title="Calculate Another"
            onAction={onReset}
            icon={Icon.ArrowClockwise}
          />
        </ActionPanel>
      }
    />
  );
}

export default function Command() {
  const preferences = getPreferenceValues<Preferences>();
  const { push } = useNavigation();
  const [amount, setAmount] = useState("");
  const [zipCode, setZipCode] = useState(preferences.defaultZipCode || "");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit() {
    const parsedAmount = parseFloat(amount.replace(/[$,]/g, ""));
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      showToast({
        style: Toast.Style.Failure,
        title: "Invalid amount",
        message: "Enter a positive number",
      });
      return;
    }

    const customRate = preferences.defaultTaxRate
      ? parseFloat(preferences.defaultTaxRate)
      : NaN;

    if (!isNaN(customRate) && customRate > 0) {
      const rate = customRate / 100;
      const { taxAmount, total } = calculateTax(parsedAmount, rate);
      push(
        <TaxResult
          breakdown={{
            amount: parsedAmount,
            rate,
            rateSource: "Custom (preference)",
            taxAmount,
            total,
            city: "N/A",
            state: "N/A",
            county: "N/A",
            zipCode: zipCode || "N/A",
            fromCache: false,
          }}
          onReset={() => {
            setAmount("");
          }}
        />,
      );
      return;
    }

    const zip = zipCode.trim();
    if (!zip) {
      showToast({
        style: Toast.Style.Failure,
        title: "Zip code required",
        message: "Enter a zip code or set a default",
      });
      return;
    }

    if (!preferences.apiKey) {
      showToast({
        style: Toast.Style.Failure,
        title: "API key required",
        message: "Set your zip.tax API key in preferences",
      });
      return;
    }

    setIsLoading(true);
    try {
      const result: TaxRateResult = await fetchTaxRate(zip, preferences.apiKey);
      const { taxAmount, total } = calculateTax(parsedAmount, result.rate);
      push(
        <TaxResult
          breakdown={{
            amount: parsedAmount,
            rate: result.rate,
            rateSource: result.fromCache
              ? "zip.tax (cached)"
              : "zip.tax (live)",
            taxAmount,
            total,
            city: result.city,
            state: result.state,
            county: result.county,
            zipCode: result.zipCode,
            fromCache: result.fromCache,
          }}
          onReset={() => {
            setAmount("");
          }}
        />,
      );
    } catch (error) {
      showToast({
        style: Toast.Style.Failure,
        title: "Error",
        message:
          error instanceof Error ? error.message : "Failed to fetch tax rate",
      });
    } finally {
      setIsLoading(false);
    }
  }

  const customRate = preferences.defaultTaxRate
    ? parseFloat(preferences.defaultTaxRate)
    : NaN;
  const usingCustomRate = !isNaN(customRate) && customRate > 0;

  return (
    <Form
      isLoading={isLoading}
      navigationTitle="Calculate Sales Tax"
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title="Calculate"
            onSubmit={handleSubmit}
            icon={Icon.Calculator}
          />
        </ActionPanel>
      }
    >
      <Form.TextField
        id="amount"
        title="Amount ($)"
        placeholder="e.g. 100.00"
        value={amount}
        onChange={setAmount}
        autoFocus
      />
      {usingCustomRate ? (
        <Form.Description
          title="Tax Rate"
          text={`Using custom rate: ${customRate}% (set in preferences)`}
        />
      ) : (
        <Form.TextField
          id="zipCode"
          title="Zip Code"
          placeholder="e.g. 92618"
          value={zipCode}
          onChange={setZipCode}
        />
      )}
    </Form>
  );
}
