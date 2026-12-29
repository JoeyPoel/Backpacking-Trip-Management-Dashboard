export type SupportedCurrency =
  | "EUR"
  | "USD"
  | "GBP"
  | "THB"
  | "MYR"
  | "SGD"
  | "IDR"
  | "VND"
  | "LAK";

/**
 * Official European Central Bank (ECB) reference rates as of December 4, 2026:
 * €1 = $1.0801 USD = £0.83413 GBP = 36.783 THB = 4.5235 MYR = 1.4002 SGD = 19,880.54 IDR
 * Plus planning approximations for VND and LAK matching the SEA 2027 trip bible.
 */
export const ECB_RATES_2026_12_04: Record<SupportedCurrency, number> = {
  EUR: 1,
  USD: 1.0801,
  GBP: 0.83413,
  THB: 36.783,
  MYR: 4.5235,
  SGD: 1.4002,
  IDR: 19880.54,
  VND: 28500,
  LAK: 23500,
};

export const CURRENCY_LABELS: Record<SupportedCurrency, string> = {
  EUR: "€ EUR",
  USD: "$ USD",
  GBP: "£ GBP",
  THB: "฿ THB",
  MYR: "RM MYR",
  SGD: "S$ SGD",
  IDR: "Rp IDR",
  VND: "₫ VND",
  LAK: "₭ LAK",
};

/**
 * Returns the default local currency used for quick expense logging and pocket FX conversion in a country.
 */
export function countryDefaultCurrency(countryCode: string): SupportedCurrency {
  const upper = countryCode.toUpperCase();
  if (upper === "TH") return "THB";
  if (upper === "SG") return "SGD";
  if (upper === "ID") return "IDR";
  if (upper === "KH") return "USD";
  if (upper === "VN") return "VND";
  if (upper === "LA") return "LAK";
  if (upper === "MY") return "MYR";
  return "EUR";
}

/**
 * Converts a local currency amount into EUR using ECB Dec 4, 2026 spot rates (plus VND/LAK planning rates).
 */
export function convertToEur(amount: number, currency: SupportedCurrency): number {
  const rate = ECB_RATES_2026_12_04[currency];
  if (!Number.isFinite(amount) || !rate || rate <= 0) {
    return 0;
  }
  return Math.round((amount / rate) * 100) / 100;
}

/**
 * Converts an EUR amount into a local currency using ECB Dec 4, 2026 spot rates (plus VND/LAK planning rates).
 */
export function convertFromEur(amountEur: number, currency: SupportedCurrency): number {
  const rate = ECB_RATES_2026_12_04[currency];
  if (!Number.isFinite(amountEur) || !rate || rate <= 0) {
    return 0;
  }
  return Math.round(amountEur * rate * 100) / 100;
}

/**
 * Formats an EUR number consistently (e.g. `€4,933.05`).
 */
export function formatEur(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const sign = safe < 0 ? "-" : "";
  return `${sign}€${Math.abs(safe).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Formats a local currency amount for display.
 */
export function formatLocalCurrency(amount: number, currency: string): string {
  const upper = currency.toUpperCase();
  if (upper === "IDR") {
    return `IDR ${Math.round(amount).toLocaleString("en-US")}`;
  }
  if (upper === "VND") {
    return `${Math.round(amount).toLocaleString("en-US")} VND`;
  }
  if (upper === "LAK") {
    return `${Math.round(amount).toLocaleString("en-US")} LAK`;
  }
  if (upper === "THB") {
    return `${Math.round(amount).toLocaleString("en-US")} THB`;
  }
  if (upper === "MYR") {
    return `RM ${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  if (upper === "SGD") {
    return `S$${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  if (upper === "USD") {
    return `$${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  if (upper === "EUR") {
    return formatEur(amount);
  }
  return `${amount.toLocaleString("en-US")} ${upper}`;
}

export interface ScenarioToggleSummary {
  deltaEur: number;
  isEnabled: boolean;
}

/**
 * Computes scenario-adjusted EUR total by summing enabled modular delta toggles onto the base EUR total.
 */
export function calculateScenarioTotal(
  baseEur: number,
  toggles: ScenarioToggleSummary[],
): number {
  const delta = toggles.reduce((acc, t) => acc + (t.isEnabled ? t.deltaEur : 0), 0);
  return Math.round((baseEur + delta) * 100) / 100;
}
