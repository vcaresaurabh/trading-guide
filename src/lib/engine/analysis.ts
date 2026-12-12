import type { Candle } from "@/lib/market/types";
import { atr, ema, lastValue, median, sessionVwap } from "./indicators";
import { findBreaks, findGaps, findSwings, structureTrend, type Gap, type StructureBreak, type Swing, type Trend } from "./structure";

export interface Analysis {
  candles: Candle[];
  ema20: (number | null)[];
  vwap: number[];
  atr14: (number | null)[];
  swings: Swing[];
  breaks: StructureBreak[];
  gaps: Gap[];
  trend: Trend;
  /** -4 (strong down) to +4 (strong up). See trendScore(). */
  score: number;
  price: number;
}

const SWING_LEFT = 3;
const SWING_RIGHT = 3;

/**
 * Trend score from three plain checks:
 *  structure (higher highs and lows, or lower ones): +2 / -2
 *  price above or below the EMA 20: +1 / -1
 *  EMA 20 rising or falling over the last 5 candles: +1 / -1
 * Up at +2 or more, down at -2 or less, otherwise flat.
 */
export function trendScore(candles: Candle[], swings: Swing[], ema20: (number | null)[], atr14: (number | null)[]): number {
  if (candles.length === 0) return 0;
  let score = 0;
  const st = structureTrend(swings);
  if (st === "up") score += 2;
  if (st === "down") score -= 2;
  const last = candles.length - 1;
  const e = ema20[last];
  const ePrev = last >= 5 ? ema20[last - 5] : null;
  const a = atr14[last];
  if (e !== null) {
    if (candles[last].c > e) score += 1;
    else if (candles[last].c < e) score -= 1;
    if (ePrev !== null && a !== null && a > 0) {
      const slope = (e - ePrev) / a;
      if (slope > 0.1) score += 1;
      else if (slope < -0.1) score -= 1;
    }
  }
  return score;
}

export function scoreToTrend(score: number): Trend {
  return score >= 2 ? "up" : score <= -2 ? "down" : "flat";
}

/** Full read of one chart. Needs at least ~30 candles to say anything useful. */
export function analyse(candles: Candle[]): Analysis {
  const closes = candles.map((c) => c.c);
  const ema20 = ema(closes, 20);
  const atr14 = atr(candles, 14);
  const vwap = sessionVwap(candles);
  const swings = findSwings(candles, SWING_LEFT, SWING_RIGHT);
  const breaks = findBreaks(candles, swings, SWING_RIGHT);
  const lastAtr = lastValue(atr14) ?? 0;
  const gaps = findGaps(candles, lastAtr * 0.25);
  const score = trendScore(candles, swings, ema20, atr14);
  return {
    candles,
    ema20,
    vwap,
    atr14,
    swings,
    breaks,
    gaps,
    trend: scoreToTrend(score),
    score,
    price: closes.length ? closes[closes.length - 1] : NaN,
  };
}

/** Lightweight trend read used for the timeframe chips. */
export function trendOf(candles: Candle[]): Trend | null {
  if (candles.length < 30) return null;
  return analyse(candles).trend;
}

/**
 * How big candles are right now compared with normal for this chart:
 * the latest ATR 14 divided by the median ATR of the lookback window.
 * 1.0 is normal, 2.0 means candles are twice their usual size.
 */
export function volatilityRatio(atr14: (number | null)[], lookback = 200): number | null {
  const vals = atr14.filter((v): v is number => v !== null).slice(-lookback);
  if (vals.length < 30) return null;
  const m = median(vals);
  return m > 0 ? vals[vals.length - 1] / m : null;
}

export interface Level {
  id: string;
  name: string;
  price: number;
  kind: "ceiling" | "floor" | "fair";
  why: string;
}

export interface LevelInput {
  price: number;
  /** Daily candles, oldest first. The last one is today, still forming. */
  daily: Candle[];
  /** Analysis of the intraday chart used for recent tops and bottoms. */
  intraday: Analysis | null;
  roundStep: number;
}

/**
 * The handful of prices worth watching today, highest first.
 * A level above the current price is a ceiling, one below is a floor.
 */
export function keyLevels({ price, daily, intraday, roundStep }: LevelInput): Level[] {
  const found: { id: string; name: string; price: number; fair?: boolean; above: string; below: string }[] = [];
  if (daily.length >= 2) {
    const y = daily[daily.length - 2];
    found.push({
      id: "ydh",
      name: "Yesterday's high",
      price: y.h,
      above: "Sellers stepped in here yesterday.",
      below: "Price is above yesterday's top. It can now act as a floor.",
    });
    found.push({
      id: "ydl",
      name: "Yesterday's low",
      price: y.l,
      above: "Price is under yesterday's bottom. It can now act as a ceiling.",
      below: "Buyers stepped in here yesterday. A clean break opens more downside.",
    });
  }
  if (intraday) {
    const v = intraday.vwap[intraday.vwap.length - 1];
    if (Number.isFinite(v)) {
      found.push({
        id: "vwap",
        name: "Average price today (VWAP)",
        price: v,
        fair: true,
        above: "Price is below today's average, so sellers are winning the day.",
        below: "Price is above today's average, so buyers are winning the day.",
      });
    }
    const highs = intraday.swings.filter((s) => s.kind === "high" && s.price > price);
    const lows = intraday.swings.filter((s) => s.kind === "low" && s.price < price);
    const top = highs.length ? highs.reduce((a, b) => (b.price < a.price ? b : a)) : null;
    const bottom = lows.length ? lows.reduce((a, b) => (b.price > a.price ? b : a)) : null;
    if (top) found.push({ id: "top", name: "Nearest recent top", price: top.price, above: "The last place price turned down.", below: "" });
    if (bottom) found.push({ id: "bottom", name: "Nearest recent bottom", price: bottom.price, above: "", below: "The last place price turned up." });
  }
  if (roundStep > 0 && Number.isFinite(price)) {
    const below = Math.floor(price / roundStep) * roundStep;
    const above = below + roundStep;
    const nearest = price - below <= above - price ? below : above;
    found.push({
      id: "round",
      name: "Round number",
      price: nearest,
      above: "Big round numbers attract a lot of orders.",
      below: "Big round numbers attract a lot of orders.",
    });
  }

  // Drop near-duplicates (within 0.05%), keeping the first one listed.
  const unique: typeof found = [];
  for (const f of found) {
    if (!unique.some((u) => Math.abs(u.price - f.price) / f.price < 0.0005)) unique.push(f);
  }
  return unique
    .map((f) => {
      const isAbove = f.price > price;
      return {
        id: f.id,
        name: f.name,
        price: f.price,
        kind: f.fair ? ("fair" as const) : isAbove ? ("ceiling" as const) : ("floor" as const),
        why: isAbove ? f.above : f.below,
      };
    })
    .sort((a, b) => b.price - a.price);
}

export type CheckTone = "good" | "careful" | "risky" | "unknown";

export interface WeatherCheck {
  id: "trend" | "volatility" | "crowd";
  label: string;
  tone: CheckTone;
  chip: string;
  title: string;
  text: string;
}

export type Verdict = "go" | "caution" | "sitout" | "unknown";

export interface Weather {
  verdict: Verdict;
  headline: string;
  summary: string;
  checks: WeatherCheck[];
}

export interface WeatherInput {
  trend15m: Trend | null;
  trend1h: Trend | null;
  /** volatilityRatio() of the 15m chart. */
  volRatio: number | null;
  /** Funding rate as a fraction per period, e.g. 0.0001 = 0.01%. */
  fundingRate: number | null;
  /** Open interest change over 24h as a fraction, e.g. -0.084. */
  oiChange24h: number | null;
}

const WORD: Record<Trend, string> = { up: "up", down: "down", flat: "sideways" };

/**
 * Today's verdict for a beginner, from three checks. Two risky checks means
 * sit out; one risky or any careful check means caution; all good means go.
 */
export function marketWeather(input: WeatherInput): Weather {
  const { trend15m, trend1h, volRatio, fundingRate, oiChange24h } = input;
  const checks: WeatherCheck[] = [];

  if (trend15m === null || trend1h === null) {
    checks.push({ id: "trend", label: "Trend", tone: "unknown", chip: "Loading", title: "Reading the charts", text: "Waiting for enough candles." });
  } else if (trend15m === trend1h && trend15m !== "flat") {
    checks.push({
      id: "trend",
      label: "Trend",
      tone: "good",
      chip: "Clear",
      title: `${cap(WORD[trend15m])} on 15m and 1H`,
      text: trend15m === "down" ? "Sellers are in control. Do not look for buys today." : "Buyers are in control. Do not look for sells today.",
    });
  } else if (trend15m !== "flat" && trend1h !== "flat") {
    checks.push({
      id: "trend",
      label: "Trend",
      tone: "risky",
      chip: "Conflict",
      title: `15m is ${WORD[trend15m]}, 1H is ${WORD[trend1h]}`,
      text: "The two charts disagree. The bigger chart usually wins, so trades here fail often.",
    });
  } else {
    checks.push({
      id: "trend",
      label: "Trend",
      tone: "careful",
      chip: "Mixed",
      title: `15m is ${WORD[trend15m]}, 1H is ${WORD[trend1h]}`,
      text: "There is no clear direction yet. Trend strategies work poorly in a sideways market.",
    });
  }

  if (volRatio === null) {
    checks.push({ id: "volatility", label: "Volatility", tone: "unknown", chip: "Loading", title: "Measuring candle size", text: "Waiting for enough candles." });
  } else if (volRatio >= 1.8) {
    checks.push({
      id: "volatility",
      label: "Volatility",
      tone: "risky",
      chip: "Risky",
      title: `Candles ${volRatio.toFixed(1)}× their normal size`,
      text: "Stop-losses get hit more easily. Use half your usual size, or wait.",
    });
  } else if (volRatio >= 1.3) {
    checks.push({
      id: "volatility",
      label: "Volatility",
      tone: "careful",
      chip: "Raised",
      title: `Candles ${volRatio.toFixed(1)}× their normal size`,
      text: "Moves are larger than usual. Give stops a little more room and trade smaller.",
    });
  } else if (volRatio <= 0.6) {
    checks.push({
      id: "volatility",
      label: "Volatility",
      tone: "careful",
      chip: "Very quiet",
      title: "Candles are unusually small",
      text: "Little is happening. Breakouts from quiet markets often fail the first time.",
    });
  } else {
    checks.push({ id: "volatility", label: "Volatility", tone: "good", chip: "Normal", title: "Candles are their usual size", text: "Your normal stop distance and position size apply." });
  }

  if (fundingRate === null) {
    checks.push({ id: "crowd", label: "Crowd", tone: "unknown", chip: "Loading", title: "Reading positions", text: "Waiting for funding and open interest." });
  } else if (Math.abs(fundingRate) >= 0.0005) {
    const longs = fundingRate > 0;
    checks.push({
      id: "crowd",
      label: "Crowd",
      tone: "careful",
      chip: "Crowded",
      title: longs ? "Too many buyers using leverage" : "Too many sellers using leverage",
      text: longs ? "Buyers are paying a high fee to stay in. A sharp drop can force them out." : "Sellers are paying a high fee to stay in. A sharp rise can force them out.",
    });
  } else if (oiChange24h !== null && oiChange24h <= -0.05) {
    checks.push({
      id: "crowd",
      label: "Crowd",
      tone: "careful",
      chip: "Careful",
      title: "Traders are being forced out",
      text: "Positions are closing fast. Forced selling or buying can push price further than looks reasonable.",
    });
  } else {
    checks.push({ id: "crowd", label: "Crowd", tone: "good", chip: "Balanced", title: "No one-sided crowd", text: "Funding is near normal and positions are steady." });
  }

  const risky = checks.filter((c) => c.tone === "risky").length;
  const careful = checks.filter((c) => c.tone === "careful").length;
  const unknown = checks.filter((c) => c.tone === "unknown").length;
  if (unknown > 0) {
    return { verdict: "unknown", headline: "Reading the market", summary: "The verdict appears once the charts have loaded.", checks };
  }
  if (risky >= 2) {
    return { verdict: "sitout", headline: "Sit out today", summary: "Conditions are poor. It is a day for lessons and replay, not for trades.", checks };
  }
  if (risky === 1 || careful >= 1) {
    return { verdict: "caution", headline: "Caution: trade small, or just watch", summary: "Something is off today. Read the checks below before you plan any trade.", checks };
  }
  return { verdict: "go", headline: "Good conditions", summary: "Clear trend and normal volatility. Follow your playbook and your checklist.", checks };
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export interface SessionInfo {
  id: "asia" | "london" | "newyork";
  name: string;
  /** Open and close as hours of the UTC day. Close may be on the next day. */
  openUtc: number;
  closeUtc: number;
  note: string;
}

/** Common session hours in UTC. Daylight saving shifts London and New York by an hour for part of the year. */
export const SESSIONS: SessionInfo[] = [
  { id: "asia", name: "Asia", openUtc: 0, closeUtc: 9, note: "Usually the quietest session." },
  { id: "london", name: "London", openUtc: 8, closeUtc: 17, note: "Volume picks up. Breakouts of the Asia range often start here." },
  { id: "newyork", name: "New York", openUtc: 13, closeUtc: 22, note: "The busiest hours. The biggest moves of the day tend to happen here." },
];

export function activeSessions(now: Date): SessionInfo[] {
  const h = now.getUTCHours() + now.getUTCMinutes() / 60;
  return SESSIONS.filter((s) => h >= s.openUtc && h < s.closeUtc);
}

export interface ChartNote {
  n: number;
  title: string;
  text: string;
  /** Candle time and side for the numbered marker, when the note points at a candle. */
  t?: number;
  position?: "aboveBar" | "belowBar";
}

const SWING_TEXT: Record<string, { title: string; text: string }> = {
  HH: { title: "Higher high", text: "The newest top is above the one before it. Buyers pushed further than last time." },
  LH: { title: "Lower high", text: "Price bounced, but stopped below the last top. Sellers are still stronger." },
  HL: { title: "Higher low", text: "The newest bottom is above the one before it. Buyers stepped in earlier than last time." },
  LL: { title: "Lower low", text: "The newest bottom is below the one before it. Sellers pushed further than last time." },
};

/** Numbered, plain-language notes for the live chart, most important first. At most five. */
export function chartNotes(a: Analysis, fmt: (p: number) => string): ChartNote[] {
  const notes: Omit<ChartNote, "n">[] = [];
  const len = a.candles.length;
  if (len === 0) return [];

  const lastHigh = [...a.swings].reverse().find((s) => s.kind === "high" && SWING_TEXT[s.label]);
  const lastLow = [...a.swings].reverse().find((s) => s.kind === "low" && SWING_TEXT[s.label]);
  const ordered = [lastHigh, lastLow].filter((s): s is Swing => !!s).sort((x, y) => x.index - y.index);
  for (const s of ordered) {
    const w = SWING_TEXT[s.label];
    notes.push({ title: `${w.title} at ${fmt(s.price)}`, text: w.text, t: s.t, position: s.kind === "high" ? "aboveBar" : "belowBar" });
  }

  const brk = a.breaks[a.breaks.length - 1];
  if (brk && len - brk.index <= 80) {
    notes.push({
      title: brk.againstTrend ? "Break against the trend" : "Break of structure",
      text:
        brk.direction === "down"
          ? `A candle closed below the last bottom at ${fmt(brk.level)}. ${brk.againstTrend ? "That is the first warning the uptrend may be ending." : "That confirms the downtrend is continuing."}`
          : `A candle closed above the last top at ${fmt(brk.level)}. ${brk.againstTrend ? "That is the first warning the downtrend may be ending." : "That confirms the uptrend is continuing."}`,
      t: brk.t,
      position: brk.direction === "down" ? "belowBar" : "aboveBar",
    });
  }

  const openGaps = a.gaps.filter((g) => g.filledIndex === null && len - g.index <= 120);
  if (openGaps.length) {
    const g = openGaps.reduce((best, x) => (Math.abs(mid(x) - a.price) < Math.abs(mid(best) - a.price) ? x : best));
    notes.push({
      title: `Open gap ${fmt(g.bottom)} to ${fmt(g.top)}`,
      text: `A fast ${g.direction === "up" ? "rise" : "drop"} left a band that almost nobody traded in. Price often comes back to fill a gap, and often reacts there.`,
      t: g.t,
      position: g.direction === "up" ? "belowBar" : "aboveBar",
    });
  }

  const e = a.ema20[len - 1];
  const v = a.vwap[len - 1];
  if (e !== null && Number.isFinite(v)) {
    const aboveE = a.price > e;
    const aboveV = a.price > v;
    notes.push({
      title: aboveE && aboveV ? "Above both average lines" : !aboveE && !aboveV ? "Below both average lines" : "Between the average lines",
      text:
        aboveE && aboveV
          ? "Price is above the EMA 20 and above today's average price. Buyers lead in the short term and on the day."
          : !aboveE && !aboveV
            ? "Price is under the EMA 20 and under today's average price. Sellers lead in the short term and on the day."
            : "Price is on different sides of the EMA 20 and today's average price. Short term and the day disagree, so direction is unclear.",
    });
  }

  return notes.slice(0, 5).map((n, i) => ({ ...n, n: i + 1 }));
}

function mid(g: Gap): number {
  return (g.top + g.bottom) / 2;
}

/** One paragraph for the "what is happening right now" panel. */
export function plainSummary(a: Analysis): string {
  if (a.candles.length < 30) return "Waiting for enough candles to read this chart.";
  const st = structureTrend(a.swings);
  const parts: string[] = [];
  if (a.trend === "down") parts.push(st === "down" ? "Price has been making lower highs and lower lows. That is a downtrend." : "Price is leaning down, but the tops and bottoms are not cleanly falling yet.");
  else if (a.trend === "up") parts.push(st === "up" ? "Price has been making higher highs and higher lows. That is an uptrend." : "Price is leaning up, but the tops and bottoms are not cleanly rising yet.");
  else parts.push("Price is moving sideways. Tops and bottoms are not clearly rising or falling.");
  const e = a.ema20[a.candles.length - 1];
  if (e !== null) parts.push(a.price > e ? "It is trading above the EMA 20 line." : "It is trading under the EMA 20 line.");
  const brk = a.breaks[a.breaks.length - 1];
  if (brk && a.candles.length - brk.index <= 12) {
    parts.push(brk.direction === "down" ? "A recent candle closed below the last bottom." : "A recent candle closed above the last top.");
  }
  return parts.join(" ");
}
