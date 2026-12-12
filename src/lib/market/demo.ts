import { INTERVAL_MS, SYMBOLS, type Candle, type Interval, type MarketSymbol, type Ticker } from "./types";

/**
 * Generated practice data for when Bybit cannot be reached, and for testing
 * the screens. It is a random walk with changing drift: it looks like a market
 * but it is NOT real prices and must always be labelled as demo data.
 */

const START: Record<MarketSymbol, number> = { BTCUSDT: 47000, ETHUSDT: 1450, SOLUSDT: 58 };
const BASE_MINUTES = 6000;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Walk {
  rand: () => number;
  drift: number;
  driftLeft: number;
  base: Candle[];
}

export class DemoSource {
  private walks = new Map<MarketSymbol, Walk>();

  constructor(now: number) {
    const endMinute = Math.floor(now / 60_000) * 60_000;
    SYMBOLS.forEach((symbol, si) => {
      const rand = mulberry32(1234 + si * 977);
      const walk: Walk = { rand, drift: 0, driftLeft: 0, base: [] };
      let price = START[symbol];
      for (let i = BASE_MINUTES - 1; i >= 0; i--) {
        const candle = this.step(walk, price, endMinute - i * 60_000);
        price = candle.c;
        walk.base.push(candle);
      }
      walk.base[walk.base.length - 1].closed = false;
      this.walks.set(symbol, walk);
    });
  }

  private step(walk: Walk, open: number, t: number): Candle {
    if (walk.driftLeft <= 0) {
      walk.drift = (walk.rand() - 0.5) * 0.00012;
      walk.driftLeft = 120 + Math.floor(walk.rand() * 360);
    }
    walk.driftLeft--;
    const vol = 0.0006 * (0.6 + walk.rand() * 0.9);
    const move = walk.drift + (walk.rand() + walk.rand() + walk.rand() - 1.5) * vol;
    const close = open * (1 + move);
    const high = Math.max(open, close) * (1 + walk.rand() * vol * 0.6);
    const low = Math.min(open, close) * (1 - walk.rand() * vol * 0.6);
    return { t, o: open, h: high, l: low, c: close, v: 20 + walk.rand() * 80 + Math.abs(move) * 60000, closed: true };
  }

  /** Advance every symbol to `now`: nudge the forming minute, or start new ones. */
  tick(now: number): void {
    const minute = Math.floor(now / 60_000) * 60_000;
    for (const walk of this.walks.values()) {
      let last = walk.base[walk.base.length - 1];
      while (last.t < minute) {
        last.closed = true;
        const next = this.step(walk, last.c, last.t + 60_000);
        next.closed = false;
        next.h = Math.max(next.o, next.c);
        next.l = Math.min(next.o, next.c);
        walk.base.push(next);
        if (walk.base.length > BASE_MINUTES) walk.base.shift();
        last = next;
      }
      const nudge = (walk.rand() - 0.5) * 0.0004 + walk.drift / 30;
      last.c = last.c * (1 + nudge);
      last.h = Math.max(last.h, last.c);
      last.l = Math.min(last.l, last.c);
      last.v += walk.rand() * 3;
    }
  }

  candles(symbol: MarketSymbol, interval: Interval, limit = 400): Candle[] {
    const base = this.walks.get(symbol)!.base;
    const size = INTERVAL_MS[interval];
    if (interval === "1") return base.slice(-limit).map((c) => ({ ...c }));
    const out: Candle[] = [];
    let cur: Candle | null = null;
    for (const c of base) {
      const bucket = Math.floor(c.t / size) * size;
      if (!cur || cur.t !== bucket) {
        if (cur) out.push(cur);
        cur = { t: bucket, o: c.o, h: c.h, l: c.l, c: c.c, v: c.v, closed: true };
      } else {
        cur.h = Math.max(cur.h, c.h);
        cur.l = Math.min(cur.l, c.l);
        cur.c = c.c;
        cur.v += c.v;
      }
    }
    if (cur) {
      cur.closed = false;
      out.push(cur);
    }
    return out.slice(-limit);
  }

  ticker(symbol: MarketSymbol, now: number): Ticker {
    const base = this.walks.get(symbol)!.base;
    const day = base.slice(-1440);
    const last = day[day.length - 1].c;
    const open = day[0].o;
    let high = -Infinity;
    let low = Infinity;
    for (const c of day) {
      if (c.h > high) high = c.h;
      if (c.l < low) low = c.l;
    }
    const oi = symbol === "BTCUSDT" ? 62000 : symbol === "ETHUSDT" ? 1_900_000 : 21_000_000;
    return {
      symbol,
      last,
      change24h: last / open - 1,
      high24h: high,
      low24h: low,
      fundingRate: 0.0001,
      nextFundingTime: Math.ceil(now / 28_800_000) * 28_800_000,
      openInterest: oi,
      openInterestValue: oi * last,
      markPrice: last,
      updatedAt: now,
    };
  }
}
