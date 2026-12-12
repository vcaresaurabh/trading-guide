import { describe, expect, it } from "vitest";
import { analyse, chartNotes, keyLevels, marketWeather, volatilityRatio } from "@/lib/engine/analysis";
import { atr, ema, sessionVwap } from "@/lib/engine/indicators";
import { findBreaks, findGaps, findSwings, structureTrend } from "@/lib/engine/structure";
import { DemoSource } from "@/lib/market/demo";
import type { Candle } from "@/lib/market/types";

const MIN15 = 900_000;

/** Candles that walk through the given closes, with small wicks. */
function fromCloses(closes: number[], start = Date.UTC(2026, 0, 5, 0, 0)): Candle[] {
  return closes.map((c, i) => {
    const o = i === 0 ? c : closes[i - 1];
    return { t: start + i * MIN15, o, h: Math.max(o, c) + 0.2, l: Math.min(o, c) - 0.2, c, v: 10, closed: true };
  });
}

/** A zigzag through the given turning points, `step` candles per leg. */
function zigzag(points: number[], step = 6): number[] {
  const out: number[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    for (let s = 1; s <= step; s++) out.push(points[i - 1] + ((points[i] - points[i - 1]) * s) / step);
  }
  return out;
}

describe("indicators", () => {
  it("EMA is seeded with a simple average and then smoothed", () => {
    const out = ema([1, 2, 3, 4, 5, 6], 3);
    expect(out.slice(0, 2)).toEqual([null, null]);
    expect(out[2]).toBeCloseTo(2); // (1+2+3)/3
    expect(out[3]).toBeCloseTo(3); // 4*0.5 + 2*0.5
    expect(out[5]).toBeCloseTo(5);
  });

  it("ATR of constant-range candles equals that range", () => {
    const candles: Candle[] = Array.from({ length: 30 }, (_, i) => ({ t: i * MIN15, o: 100, h: 102, l: 98, c: 100, v: 1, closed: true }));
    const out = atr(candles, 14);
    expect(out[12]).toBeNull();
    expect(out[29]).toBeCloseTo(4);
  });

  it("VWAP restarts at UTC midnight", () => {
    const day1 = Date.UTC(2026, 0, 5, 23, 30);
    const candles: Candle[] = [
      { t: day1, o: 100, h: 100, l: 100, c: 100, v: 10, closed: true },
      { t: day1 + MIN15, o: 100, h: 100, l: 100, c: 100, v: 10, closed: true },
      { t: day1 + 2 * MIN15, o: 200, h: 200, l: 200, c: 200, v: 5, closed: true }, // 00:00 next day
      { t: day1 + 3 * MIN15, o: 300, h: 300, l: 300, c: 300, v: 5, closed: true },
    ];
    const v = sessionVwap(candles);
    expect(v[1]).toBeCloseTo(100);
    expect(v[2]).toBeCloseTo(200);
    expect(v[3]).toBeCloseTo(250);
  });
});

describe("structure", () => {
  const up = fromCloses(zigzag([100, 110, 105, 118, 112, 126, 120, 134]));
  const down = fromCloses(zigzag([134, 124, 129, 116, 122, 108, 114, 100]));

  it("labels an uptrend as higher highs and higher lows", () => {
    const swings = findSwings(up);
    const labels = swings.map((s) => s.label);
    expect(labels).toContain("HH");
    expect(labels).toContain("HL");
    expect(labels).not.toContain("LL");
    expect(labels).not.toContain("LH");
    expect(structureTrend(swings)).toBe("up");
  });

  it("labels a downtrend as lower highs and lower lows", () => {
    const swings = findSwings(down);
    expect(structureTrend(swings)).toBe("down");
    expect(swings.map((s) => s.label)).not.toContain("HH");
  });

  it("alternates highs and lows", () => {
    const swings = findSwings(up);
    for (let i = 1; i < swings.length; i++) expect(swings[i].kind).not.toBe(swings[i - 1].kind);
  });

  it("finds a break against the trend when an uptrend loses its last higher low", () => {
    const candles = fromCloses(zigzag([100, 110, 105, 118, 112, 126, 120, 124, 104]));
    const swings = findSwings(candles);
    const breaks = findBreaks(candles, swings);
    const downBreaks = breaks.filter((b) => b.direction === "down");
    expect(downBreaks.length).toBeGreaterThan(0);
    expect(downBreaks[0].againstTrend).toBe(true);
    // The break candle must close below the level it broke.
    expect(candles[downBreaks[0].index].c).toBeLessThan(downBreaks[0].level);
  });

  it("only counts a break on a close, not on a wick", () => {
    const candles = fromCloses(zigzag([100, 110, 105, 118, 112, 126, 120, 124]));
    const swings = findSwings(candles);
    const lastLow = [...swings].reverse().find((s) => s.kind === "low")!;
    const wick: Candle = { t: candles[candles.length - 1].t + MIN15, o: 124, h: 124.5, l: lastLow.price - 5, c: 123, v: 10, closed: true };
    const breaks = findBreaks([...candles, wick], swings);
    expect(breaks.filter((b) => b.direction === "down")).toHaveLength(0);
  });

  it("finds a gap and marks it filled when price trades back through it", () => {
    const mk = (o: number, h: number, l: number, c: number, i: number): Candle => ({ t: i * MIN15, o, h, l, c, v: 1, closed: true });
    const open = [mk(100, 101, 99, 100, 0), mk(100, 110, 100, 110, 1), mk(110, 112, 106, 111, 2), mk(111, 113, 108, 112, 3)];
    const g = findGaps(open);
    expect(g).toHaveLength(1);
    expect(g[0]).toMatchObject({ direction: "up", bottom: 101, top: 106, filledIndex: null });
    const filled = findGaps([...open, mk(112, 112, 100, 101, 4)]);
    expect(filled[0].filledIndex).toBe(4);
  });
});

describe("analysis", () => {
  it("reads a clean downtrend as down and explains it", () => {
    const candles = fromCloses(zigzag([200, 188, 194, 178, 185, 168, 175, 158, 165, 150], 8));
    const a = analyse(candles);
    expect(a.trend).toBe("down");
    const notes = chartNotes(a, (p) => p.toFixed(1));
    expect(notes.length).toBeGreaterThan(0);
    expect(notes.map((n) => n.n)).toEqual(notes.map((_, i) => i + 1));
    expect(notes.some((n) => /Lower (high|low)/.test(n.title))).toBe(true);
  });

  it("reads a sideways market as flat", () => {
    const candles = fromCloses(zigzag([100, 106, 100, 106, 100, 106, 100, 106, 100, 103], 8));
    expect(analyse(candles).trend).toBe("flat");
  });

  it("volatility ratio is near 1 for steady candles and rises when candles grow", () => {
    const steady: Candle[] = Array.from({ length: 120 }, (_, i) => ({ t: i * MIN15, o: 100, h: 101, l: 99, c: 100, v: 1, closed: true }));
    expect(volatilityRatio(atr(steady, 14))).toBeCloseTo(1, 1);
    const wild = [...steady, ...Array.from({ length: 30 }, (_, i) => ({ t: (120 + i) * MIN15, o: 100, h: 104, l: 96, c: 100, v: 1, closed: true }))];
    expect(volatilityRatio(atr(wild, 14))!).toBeGreaterThan(1.8);
  });

  it("sorts key levels high to low and labels them by side", () => {
    const daily: Candle[] = [
      { t: 0, o: 100, h: 120, l: 90, c: 110, v: 1, closed: true },
      { t: 86_400_000, o: 110, h: 112, l: 104, c: 105, v: 1, closed: false },
    ];
    const levels = keyLevels({ price: 105, daily, intraday: null, roundStep: 50 });
    expect(levels.map((l) => l.price)).toEqual([...levels.map((l) => l.price)].sort((a, b) => b - a));
    expect(levels.find((l) => l.id === "ydh")).toMatchObject({ price: 120, kind: "ceiling" });
    expect(levels.find((l) => l.id === "ydl")).toMatchObject({ price: 90, kind: "floor" });
    expect(levels.find((l) => l.id === "round")).toMatchObject({ price: 100, kind: "floor" });
  });
});

describe("market weather", () => {
  const base = { trend15m: "down" as const, trend1h: "down" as const, volRatio: 1, fundingRate: 0.0001, oiChange24h: 0 };

  it("is green when the trend is clear and nothing else is off", () => {
    expect(marketWeather(base).verdict).toBe("go");
  });
  it("is amber with one risky check", () => {
    expect(marketWeather({ ...base, volRatio: 2.1 }).verdict).toBe("caution");
  });
  it("is red with two risky checks", () => {
    expect(marketWeather({ ...base, trend1h: "up", volRatio: 2.1 }).verdict).toBe("sitout");
  });
  it("is amber when the crowd is being forced out", () => {
    const w = marketWeather({ ...base, oiChange24h: -0.084 });
    expect(w.verdict).toBe("caution");
    expect(w.checks.find((c) => c.id === "crowd")?.tone).toBe("careful");
  });
  it("waits for data instead of guessing", () => {
    expect(marketWeather({ ...base, trend1h: null }).verdict).toBe("unknown");
  });
});

describe("demo data", () => {
  it("aggregates the 1-minute walk consistently into bigger candles", () => {
    const now = Date.UTC(2026, 0, 5, 12, 7);
    const demo = new DemoSource(now);
    const m1 = demo.candles("BTCUSDT", "1", 6000);
    const m15 = demo.candles("BTCUSDT", "15", 400);
    const last15 = m15[m15.length - 1];
    const inside = m1.filter((c) => c.t >= last15.t);
    expect(last15.o).toBeCloseTo(inside[0].o);
    expect(last15.c).toBeCloseTo(inside[inside.length - 1].c);
    expect(last15.h).toBeCloseTo(Math.max(...inside.map((c) => c.h)));
    expect(last15.l).toBeCloseTo(Math.min(...inside.map((c) => c.l)));
    expect(last15.closed).toBe(false);
    for (const c of m15) {
      expect(c.h).toBeGreaterThanOrEqual(Math.max(c.o, c.c));
      expect(c.l).toBeLessThanOrEqual(Math.min(c.o, c.c));
    }
  });

  it("keeps candles valid after ticking forward", () => {
    const now = Date.UTC(2026, 0, 5, 12, 7);
    const demo = new DemoSource(now);
    demo.tick(now + 150_000);
    const m1 = demo.candles("ETHUSDT", "1", 10);
    expect(m1[m1.length - 1].t).toBe(Math.floor((now + 150_000) / 60_000) * 60_000);
    for (let i = 1; i < m1.length; i++) expect(m1[i].t - m1[i - 1].t).toBe(60_000);
  });
});
