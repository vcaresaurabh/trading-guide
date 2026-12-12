export const SYMBOLS = ["BTCUSDT", "ETHUSDT", "SOLUSDT"] as const;
export type MarketSymbol = (typeof SYMBOLS)[number];

/** Bybit kline intervals the portal uses. Minutes, or "D" for one day. */
export const INTERVALS = ["1", "5", "15", "60", "240", "D"] as const;
export type Interval = (typeof INTERVALS)[number];

export const INTERVAL_MS: Record<Interval, number> = {
  "1": 60_000,
  "5": 300_000,
  "15": 900_000,
  "60": 3_600_000,
  "240": 14_400_000,
  D: 86_400_000,
};

export const INTERVAL_LABEL: Record<Interval, string> = {
  "1": "1m",
  "5": "5m",
  "15": "15m",
  "60": "1H",
  "240": "4H",
  D: "1D",
};

export interface Candle {
  /** Open time, in milliseconds since epoch (UTC). */
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
  /** False while the candle is still forming. */
  closed: boolean;
}

export interface Ticker {
  symbol: MarketSymbol;
  last: number;
  /** 24h change as a fraction: -0.0646 means -6.46%. */
  change24h: number;
  high24h: number;
  low24h: number;
  fundingRate: number;
  nextFundingTime: number;
  openInterest: number;
  openInterestValue: number;
  markPrice: number;
  updatedAt: number;
}

export interface Liquidation {
  t: number;
  symbol: MarketSymbol;
  /** Which side was forced out. Bybit's "Buy" means a long was liquidated. */
  side: "long" | "short";
  usd: number;
}

/**
 * live: fresh data is arriving.
 * reconnecting: the socket dropped or went quiet; prices shown may be stale.
 * offline: several reconnects failed.
 * demo: generated practice data, never real prices.
 */
export type FeedStatus = "connecting" | "live" | "reconnecting" | "offline" | "demo";

export type KlineState = "loading" | "ready" | "error";

export const COIN: Record<MarketSymbol, { name: string; short: string; letter: string; decimals: number; roundStep: number }> = {
  BTCUSDT: { name: "Bitcoin", short: "BTC", letter: "B", decimals: 1, roundStep: 1000 },
  ETHUSDT: { name: "Ethereum", short: "ETH", letter: "E", decimals: 2, roundStep: 50 },
  SOLUSDT: { name: "Solana", short: "SOL", letter: "S", decimals: 2, roundStep: 5 },
};

export function klineKey(symbol: MarketSymbol, interval: Interval): string {
  return `${symbol}|${interval}`;
}

export function isSymbol(value: string | null): value is MarketSymbol {
  return !!value && (SYMBOLS as readonly string[]).includes(value);
}

export function isInterval(value: string | null): value is Interval {
  return !!value && (INTERVALS as readonly string[]).includes(value);
}
