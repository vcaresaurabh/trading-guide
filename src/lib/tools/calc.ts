/** Pure maths behind the Tools page. Every function returns null when the inputs make no sense. */

export interface PositionSize {
  riskUsd: number;
  /** Distance from entry to stop, in price. */
  distance: number;
  distancePct: number;
  /** Size in coins. */
  size: number;
  notional: number;
  leverage: number;
}

/** Position size = money at risk ÷ distance to the stop. */
export function positionSize(account: number, riskPct: number, entry: number, stop: number): PositionSize | null {
  if (![account, riskPct, entry, stop].every(Number.isFinite)) return null;
  if (account <= 0 || riskPct <= 0 || entry <= 0 || stop <= 0) return null;
  const distance = Math.abs(entry - stop);
  if (distance === 0) return null;
  const riskUsd = (account * riskPct) / 100;
  const size = riskUsd / distance;
  const notional = size * entry;
  return { riskUsd, distance, distancePct: distance / entry, size, notional, leverage: notional / account };
}

export interface Liquidation {
  price: number;
  /** Adverse move that reaches liquidation, as a fraction of entry. */
  move: number;
}

/**
 * Estimated liquidation price for isolated margin on a USDT perpetual:
 * the trade is closed when price moves against you by (1 / leverage) minus the
 * maintenance margin rate. Exchanges add fees, so treat it as an estimate.
 */
export function liquidationPrice(entry: number, leverage: number, side: "long" | "short", maintenance = 0.005): Liquidation | null {
  if (!Number.isFinite(entry) || !Number.isFinite(leverage) || entry <= 0 || leverage < 1) return null;
  const move = 1 / leverage - maintenance;
  if (move <= 0) return null;
  return { price: side === "long" ? entry * (1 - move) : entry * (1 + move), move };
}

export interface Edge {
  /** Average result of one trade, in R. */
  perTrade: number;
  per100: number;
  /** Win rate at which the strategy neither makes nor loses money. */
  breakEven: number;
}

/** Edge = win rate × average win − loss rate × 1R. */
export function edge(winRatePct: number, avgWinR: number): Edge | null {
  if (!Number.isFinite(winRatePct) || !Number.isFinite(avgWinR)) return null;
  if (winRatePct < 0 || winRatePct > 100 || avgWinR <= 0) return null;
  const w = winRatePct / 100;
  const perTrade = w * avgWinR - (1 - w);
  return { perTrade, per100: perTrade * 100, breakEven: 1 / (1 + avgWinR) };
}
