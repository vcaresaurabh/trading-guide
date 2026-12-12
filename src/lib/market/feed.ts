import { DemoSource } from "./demo";
import {
  SYMBOLS,
  isInterval,
  isSymbol,
  klineKey,
  type Candle,
  type FeedStatus,
  type Interval,
  type KlineState,
  type MarketSymbol,
  type Ticker,
} from "./types";

/**
 * One shared connection to Bybit's public market data for the whole app.
 *
 * - History comes from our own /api/bybit/kline route (which calls Bybit REST).
 * - Live updates come straight from Bybit's public WebSocket in the browser.
 * - It is read-only: no API key, no private channel, no way to place an order.
 *
 * Components read it through the hooks in ./hooks.ts.
 */

const WS_URL = "wss://stream.bybit.com/v5/public/linear";
const PING_MS = 20_000;
const STALE_MS = 15_000;
const FLUSH_MS = 250;
const MAX_CANDLES = 600;
const HISTORY_LIMIT = 300;
const DEMO_KEY = "tg-demo";

export interface LiquidationTotals {
  /** When counting started (page load or last reconnect). */
  since: number;
  long: Record<MarketSymbol, number>;
  short: Record<MarketSymbol, number>;
}

export interface FeedSnapshot {
  status: FeedStatus;
  lastMessageAt: number;
  tickers: Partial<Record<MarketSymbol, Ticker>>;
  klines: Record<string, Candle[]>;
  klineState: Record<string, KlineState>;
  liquidations: LiquidationTotals;
}

function zeroTotals(since: number): LiquidationTotals {
  return { since, long: { BTCUSDT: 0, ETHUSDT: 0, SOLUSDT: 0 }, short: { BTCUSDT: 0, ETHUSDT: 0, SOLUSDT: 0 } };
}

const INITIAL: FeedSnapshot = {
  status: "connecting",
  lastMessageAt: 0,
  tickers: {},
  klines: {},
  klineState: {},
  liquidations: zeroTotals(0),
};

type RawTicker = Record<string, string | undefined>;

class MarketFeed {
  private snap: FeedSnapshot = INITIAL;
  private listeners = new Set<() => void>();
  private started = false;

  // Working copies, published to `snap` in batches so the UI is not re-rendered 30 times a second.
  private status: FeedStatus = "connecting";
  private lastMessageAt = 0;
  private rawTickers = new Map<MarketSymbol, RawTicker>();
  private tickers: Partial<Record<MarketSymbol, Ticker>> = {};
  private klines = new Map<string, Candle[]>();
  private klineState: Record<string, KlineState> = {};
  private liq: LiquidationTotals = zeroTotals(0);
  private dirtyKlines = new Set<string>();
  private dirty = false;
  private flushTimer: ReturnType<typeof setTimeout> | null = null;

  private refs = new Map<string, number>();
  private ws: WebSocket | null = null;
  private attempt = 0;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private watchTimer: ReturnType<typeof setInterval> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private demo: DemoSource | null = null;
  private demoTimer: ReturnType<typeof setInterval> | null = null;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    this.start();
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): FeedSnapshot => this.snap;
  getServerSnapshot = (): FeedSnapshot => INITIAL;

  /** True when the app is showing generated practice data. */
  isDemo(): boolean {
    return this.demo !== null;
  }

  /** Switch between live Bybit data and generated demo data. Reloads the page state. */
  setDemo(on: boolean): void {
    if (typeof window === "undefined") return;
    if (on) window.sessionStorage.setItem(DEMO_KEY, "1");
    else window.sessionStorage.removeItem(DEMO_KEY);
    const url = new URL(window.location.href);
    url.searchParams.delete("demo");
    window.location.assign(url.toString());
  }

  private start(): void {
    if (this.started || typeof window === "undefined") return;
    this.started = true;
    const param = new URLSearchParams(window.location.search).get("demo");
    if (param === "1") window.sessionStorage.setItem(DEMO_KEY, "1");
    if (param === "0") window.sessionStorage.removeItem(DEMO_KEY);
    this.liq = zeroTotals(Date.now());

    if (window.sessionStorage.getItem(DEMO_KEY) === "1") {
      this.startDemo();
      return;
    }
    window.addEventListener("online", () => this.connect());
    window.addEventListener("offline", () => this.setStatus("offline"));
    this.watchTimer = setInterval(() => this.checkStale(), 5_000);
    this.connect();
  }

  /** Ask for candles of one chart. Returns a function that releases the request. */
  watch(symbol: MarketSymbol, interval: Interval): () => void {
    const key = klineKey(symbol, interval);
    const count = (this.refs.get(key) ?? 0) + 1;
    this.refs.set(key, count);
    if (count === 1) {
      if (this.demo) {
        this.publishDemoKey(symbol, interval);
      } else {
        void this.loadHistory(symbol, interval);
        this.send({ op: "subscribe", args: [`kline.${interval}.${symbol}`] });
      }
    }
    let released = false;
    return () => {
      if (released) return;
      released = true;
      const left = (this.refs.get(key) ?? 1) - 1;
      if (left <= 0) {
        this.refs.delete(key);
        this.send({ op: "unsubscribe", args: [`kline.${interval}.${symbol}`] });
      } else {
        this.refs.set(key, left);
      }
    };
  }

  // ---- publishing -------------------------------------------------------

  private markDirty(): void {
    this.dirty = true;
    if (this.flushTimer === null) {
      this.flushTimer = setTimeout(() => this.flush(), FLUSH_MS);
    }
  }

  private flush(): void {
    this.flushTimer = null;
    if (!this.dirty) return;
    this.dirty = false;
    let klines = this.snap.klines;
    if (this.dirtyKlines.size > 0) {
      klines = { ...klines };
      for (const key of this.dirtyKlines) klines[key] = (this.klines.get(key) ?? []).slice();
      this.dirtyKlines.clear();
    }
    this.snap = {
      status: this.status,
      lastMessageAt: this.lastMessageAt,
      tickers: this.tickers,
      klines,
      klineState: this.klineState,
      liquidations: this.liq,
    };
    for (const l of this.listeners) l();
  }

  private setStatus(status: FeedStatus): void {
    if (this.status === status) return;
    this.status = status;
    this.markDirty();
  }

  private setKlineState(key: string, state: KlineState): void {
    if (this.klineState[key] === state) return;
    this.klineState = { ...this.klineState, [key]: state };
    this.markDirty();
  }

  // ---- REST history -----------------------------------------------------

  private async loadHistory(symbol: MarketSymbol, interval: Interval): Promise<void> {
    const key = klineKey(symbol, interval);
    if (!this.klines.has(key)) this.setKlineState(key, "loading");
    try {
      const res = await fetch(`/api/bybit/kline?symbol=${symbol}&interval=${interval}&limit=${HISTORY_LIMIT}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`history ${res.status}`);
      const body = (await res.json()) as { candles: Candle[] };
      const history = body.candles;
      if (!Array.isArray(history) || history.length === 0) throw new Error("empty history");
      // Keep any newer candles the socket delivered while the request was in flight.
      const live = this.klines.get(key) ?? [];
      const merged = history.slice();
      for (const c of live) upsert(merged, c);
      this.klines.set(key, merged.slice(-MAX_CANDLES));
      this.dirtyKlines.add(key);
      this.setKlineState(key, "ready");
      this.markDirty();
    } catch {
      if (!this.klines.has(key)) this.setKlineState(key, "error");
      // Retry while something still needs this chart.
      setTimeout(() => {
        if (this.refs.has(key) && !this.demo && this.klineState[key] !== "ready") void this.loadHistory(symbol, interval);
      }, 10_000);
    }
  }

  // ---- WebSocket --------------------------------------------------------

  private connect(): void {
    if (this.demo || typeof window === "undefined") return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) return;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    let ws: WebSocket;
    try {
      ws = new WebSocket(WS_URL);
    } catch {
      this.scheduleReconnect();
      return;
    }
    this.ws = ws;
    ws.onopen = () => {
      const args: string[] = [];
      for (const s of SYMBOLS) args.push(`tickers.${s}`, `allLiquidation.${s}`);
      for (const key of this.refs.keys()) {
        const [symbol, interval] = key.split("|");
        args.push(`kline.${interval}.${symbol}`);
      }
      ws.send(JSON.stringify({ op: "subscribe", args }));
      if (this.pingTimer) clearInterval(this.pingTimer);
      this.pingTimer = setInterval(() => this.send({ op: "ping" }), PING_MS);
      // Fill any gap left while we were disconnected.
      if (this.attempt > 0) {
        this.liq = zeroTotals(Date.now());
        for (const key of this.refs.keys()) {
          const [symbol, interval] = key.split("|");
          if (isSymbol(symbol) && isInterval(interval)) void this.loadHistory(symbol, interval);
        }
      }
    };
    ws.onmessage = (ev) => this.onMessage(ev.data);
    ws.onclose = () => {
      if (this.ws === ws) {
        this.ws = null;
        this.scheduleReconnect();
      }
    };
    ws.onerror = () => {
      try {
        ws.close();
      } catch {
        /* already closed */
      }
    };
  }

  private scheduleReconnect(): void {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    if (this.demo || this.reconnectTimer) return;
    this.attempt++;
    const online = typeof navigator === "undefined" || navigator.onLine;
    this.setStatus(!online || this.attempt >= 4 ? "offline" : "reconnecting");
    const delay = Math.min(15_000, 1_000 * 2 ** (this.attempt - 1));
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  private checkStale(): void {
    const ws = this.ws;
    if (!ws || ws.readyState !== WebSocket.OPEN || this.lastMessageAt === 0) return;
    if (Date.now() - this.lastMessageAt > STALE_MS) {
      this.setStatus("reconnecting");
      try {
        ws.close();
      } catch {
        /* already closed */
      }
    }
  }

  private send(msg: unknown): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg));
  }

  private onMessage(data: unknown): void {
    if (typeof data !== "string") return;
    let msg: { topic?: string; data?: unknown };
    try {
      msg = JSON.parse(data);
    } catch {
      return;
    }
    this.lastMessageAt = Date.now();
    if (!msg.topic) return; // subscribe acknowledgements and pongs
    this.attempt = 0;
    this.status = "live";
    const [kind, a, b] = msg.topic.split(".");
    if (kind === "tickers" && isSymbol(a) && msg.data && typeof msg.data === "object") {
      this.mergeTicker(a, msg.data as RawTicker);
    } else if (kind === "kline" && isInterval(a) && isSymbol(b ?? null) && Array.isArray(msg.data)) {
      this.mergeKlines(b as MarketSymbol, a, msg.data as RawKline[]);
    } else if (kind === "allLiquidation" && isSymbol(a) && Array.isArray(msg.data)) {
      this.addLiquidations(a, msg.data as RawLiquidation[]);
    }
    this.markDirty();
  }

  private mergeTicker(symbol: MarketSymbol, patch: RawTicker): void {
    // Bybit sends a full snapshot first, then deltas containing only the fields that changed.
    const raw = { ...(this.rawTickers.get(symbol) ?? {}), ...patch };
    this.rawTickers.set(symbol, raw);
    const n = (v: string | undefined) => (v === undefined || v === "" ? NaN : Number(v));
    this.tickers = {
      ...this.tickers,
      [symbol]: {
        symbol,
        last: n(raw.lastPrice),
        change24h: n(raw.price24hPcnt),
        high24h: n(raw.highPrice24h),
        low24h: n(raw.lowPrice24h),
        fundingRate: n(raw.fundingRate),
        nextFundingTime: n(raw.nextFundingTime),
        openInterest: n(raw.openInterest),
        openInterestValue: n(raw.openInterestValue),
        markPrice: n(raw.markPrice),
        updatedAt: this.lastMessageAt,
      },
    };
  }

  private mergeKlines(symbol: MarketSymbol, interval: Interval, entries: RawKline[]): void {
    const key = klineKey(symbol, interval);
    let arr = this.klines.get(key);
    if (!arr) {
      arr = [];
      this.klines.set(key, arr);
    }
    for (const e of entries) {
      upsert(arr, { t: e.start, o: Number(e.open), h: Number(e.high), l: Number(e.low), c: Number(e.close), v: Number(e.volume), closed: !!e.confirm });
    }
    if (arr.length > MAX_CANDLES) arr.splice(0, arr.length - MAX_CANDLES);
    this.dirtyKlines.add(key);
  }

  private addLiquidations(symbol: MarketSymbol, entries: RawLiquidation[]): void {
    const long = { ...this.liq.long };
    const short = { ...this.liq.short };
    for (const e of entries) {
      const usd = Number(e.v) * Number(e.p);
      if (!Number.isFinite(usd)) continue;
      // Bybit: side "Buy" means a long position was liquidated.
      if (e.S === "Buy") long[symbol] += usd;
      else short[symbol] += usd;
    }
    this.liq = { since: this.liq.since, long, short };
  }

  // ---- demo data --------------------------------------------------------

  private startDemo(): void {
    this.demo = new DemoSource(Date.now());
    this.status = "demo";
    this.publishDemo();
    this.demoTimer = setInterval(() => this.publishDemo(), 1_000);
  }

  private publishDemo(): void {
    if (!this.demo) return;
    const now = Date.now();
    this.demo.tick(now);
    this.lastMessageAt = now;
    const tickers: Partial<Record<MarketSymbol, Ticker>> = {};
    for (const s of SYMBOLS) tickers[s] = this.demo.ticker(s, now);
    this.tickers = tickers;
    for (const key of this.refs.keys()) {
      const [symbol, interval] = key.split("|");
      if (isSymbol(symbol) && isInterval(interval)) this.publishDemoKey(symbol, interval);
    }
    this.markDirty();
  }

  private publishDemoKey(symbol: MarketSymbol, interval: Interval): void {
    if (!this.demo) return;
    const key = klineKey(symbol, interval);
    this.klines.set(key, this.demo.candles(symbol, interval));
    this.dirtyKlines.add(key);
    this.setKlineState(key, "ready");
    this.markDirty();
  }
}

interface RawKline {
  start: number;
  open: string;
  high: string;
  low: string;
  close: string;
  volume: string;
  confirm: boolean;
}

interface RawLiquidation {
  S: string;
  v: string;
  p: string;
}

/** Insert a candle in time order, replacing one with the same open time. */
function upsert(arr: Candle[], c: Candle): void {
  const last = arr[arr.length - 1];
  if (!last || c.t > last.t) {
    arr.push(c);
    return;
  }
  for (let i = arr.length - 1; i >= 0; i--) {
    if (arr[i].t === c.t) {
      arr[i] = c;
      return;
    }
    if (arr[i].t < c.t) {
      arr.splice(i + 1, 0, c);
      return;
    }
  }
  arr.unshift(c);
}

export const feed = new MarketFeed();
