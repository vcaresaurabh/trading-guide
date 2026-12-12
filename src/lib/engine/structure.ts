import type { Candle } from "@/lib/market/types";

export type SwingLabel = "HH" | "LH" | "HL" | "LL" | "H" | "L";

export interface Swing {
  /** Index of the candle that made the turning point. */
  index: number;
  t: number;
  price: number;
  kind: "high" | "low";
  label: SwingLabel;
}

export type Trend = "up" | "down" | "flat";

export interface StructureBreak {
  /** Index of the candle that closed beyond the swing. */
  index: number;
  t: number;
  direction: "up" | "down";
  level: number;
  /** True when the break goes against the trend that was in place, an early sign of a turn. */
  againstTrend: boolean;
}

/**
 * Turning points. A swing high is a candle whose high is above the `left`
 * candles before it and not below the `right` candles after it (and the mirror
 * for lows). Highs and lows are forced to alternate: between two highs with no
 * low in between, only the more extreme one is kept.
 */
export function findSwings(candles: Candle[], left = 3, right = 3): Swing[] {
  const raw: Omit<Swing, "label">[] = [];
  for (let i = left; i < candles.length - right; i++) {
    const c = candles[i];
    let isHigh = true;
    let isLow = true;
    for (let j = i - left; j < i; j++) {
      if (candles[j].h >= c.h) isHigh = false;
      if (candles[j].l <= c.l) isLow = false;
    }
    for (let j = i + 1; j <= i + right; j++) {
      if (candles[j].h > c.h) isHigh = false;
      if (candles[j].l < c.l) isLow = false;
    }
    if (isHigh) raw.push({ index: i, t: c.t, price: c.h, kind: "high" });
    if (isLow) raw.push({ index: i, t: c.t, price: c.l, kind: "low" });
  }

  const alternating: Omit<Swing, "label">[] = [];
  for (const s of raw) {
    const prev = alternating[alternating.length - 1];
    if (prev && prev.kind === s.kind) {
      const moreExtreme = s.kind === "high" ? s.price > prev.price : s.price < prev.price;
      if (moreExtreme) alternating[alternating.length - 1] = s;
    } else {
      alternating.push(s);
    }
  }

  let lastHigh: number | null = null;
  let lastLow: number | null = null;
  return alternating.map((s) => {
    let label: SwingLabel;
    if (s.kind === "high") {
      label = lastHigh === null ? "H" : s.price > lastHigh ? "HH" : "LH";
      lastHigh = s.price;
    } else {
      label = lastLow === null ? "L" : s.price > lastLow ? "HL" : "LL";
      lastLow = s.price;
    }
    return { ...s, label };
  });
}

/** Trend read only from the latest labelled high and low: both rising is up, both falling is down. */
export function structureTrend(swings: Swing[]): Trend {
  let high: SwingLabel | null = null;
  let low: SwingLabel | null = null;
  for (let i = swings.length - 1; i >= 0 && (high === null || low === null); i--) {
    const s = swings[i];
    if (s.kind === "high" && high === null) high = s.label;
    if (s.kind === "low" && low === null) low = s.label;
  }
  if (high === "HH" && low === "HL") return "up";
  if (high === "LH" && low === "LL") return "down";
  return "flat";
}

/**
 * Breaks of structure: the first candle that CLOSES beyond the most recent
 * confirmed swing high (up) or swing low (down). A swing only counts once it
 * is confirmed, `right` candles after it formed.
 */
export function findBreaks(candles: Candle[], swings: Swing[], right = 3): StructureBreak[] {
  const breaks: StructureBreak[] = [];
  let activeHigh: Swing | null = null;
  let activeLow: Swing | null = null;
  const confirmed: Swing[] = [];
  let next = 0;
  for (let j = 0; j < candles.length; j++) {
    while (next < swings.length && swings[next].index + right <= j) {
      const s = swings[next++];
      confirmed.push(s);
      if (s.kind === "high") activeHigh = s;
      else activeLow = s;
    }
    const close = candles[j].c;
    if (activeHigh && close > activeHigh.price) {
      breaks.push({ index: j, t: candles[j].t, direction: "up", level: activeHigh.price, againstTrend: structureTrend(confirmed) === "down" });
      activeHigh = null;
    }
    if (activeLow && close < activeLow.price) {
      breaks.push({ index: j, t: candles[j].t, direction: "down", level: activeLow.price, againstTrend: structureTrend(confirmed) === "up" });
      activeLow = null;
    }
  }
  return breaks;
}

export interface Gap {
  /** Index of the middle (fast) candle. */
  index: number;
  t: number;
  top: number;
  bottom: number;
  direction: "up" | "down";
  /** Index of the candle that traded all the way through the gap, or null while it is open. */
  filledIndex: number | null;
}

/**
 * Fair value gaps: three candles where the first and third do not overlap,
 * leaving a price band that only the fast middle candle traded through.
 * Gaps smaller than `minSize` are ignored.
 */
export function findGaps(candles: Candle[], minSize = 0): Gap[] {
  const gaps: Gap[] = [];
  for (let i = 1; i < candles.length - 1; i++) {
    const a = candles[i - 1];
    const b = candles[i + 1];
    let gap: Gap | null = null;
    if (b.l > a.h && b.l - a.h >= minSize) {
      gap = { index: i, t: candles[i].t, top: b.l, bottom: a.h, direction: "up", filledIndex: null };
    } else if (b.h < a.l && a.l - b.h >= minSize) {
      gap = { index: i, t: candles[i].t, top: a.l, bottom: b.h, direction: "down", filledIndex: null };
    }
    if (!gap) continue;
    for (let k = i + 2; k < candles.length; k++) {
      const filled = gap.direction === "up" ? candles[k].l <= gap.bottom : candles[k].h >= gap.top;
      if (filled) {
        gap.filledIndex = k;
        break;
      }
    }
    gaps.push(gap);
  }
  return gaps;
}
