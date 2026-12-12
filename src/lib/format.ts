import { COIN, type MarketSymbol } from "@/lib/market/types";

const DASH = "—";

export function fmtPrice(value: number | null | undefined, symbol: MarketSymbol): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return DASH;
  const d = COIN[symbol].decimals;
  return value.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
}

/** Fraction to signed percent: -0.0646 → "−6.46%". */
export function fmtPct(fraction: number | null | undefined, digits = 2): string {
  if (fraction === null || fraction === undefined || !Number.isFinite(fraction)) return DASH;
  const pct = Math.abs(fraction * 100).toFixed(digits);
  return `${fraction < 0 ? "−" : "+"}${pct}%`;
}

export function fmtUsdShort(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return DASH;
  const abs = Math.abs(value);
  if (abs >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `$${(value / 1e3).toFixed(0)}K`;
  return `$${value.toFixed(0)}`;
}

export function arrow(fraction: number): string {
  return fraction > 0 ? "↑" : fraction < 0 ? "↓" : "→";
}

export function fmtTime(date: Date): string {
  return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export function fmtDay(date: Date): string {
  return date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
}

/** Short name of the viewer's time zone, e.g. "IST" or "GMT+5:30". */
export function zoneName(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-IN", { timeZoneName: "short" }).formatToParts(date);
  return parts.find((p) => p.type === "timeZoneName")?.value ?? "local time";
}
