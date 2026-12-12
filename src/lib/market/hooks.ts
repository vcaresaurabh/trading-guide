"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { feed, type LiquidationTotals } from "./feed";
import { klineKey, type Candle, type FeedStatus, type Interval, type KlineState, type MarketSymbol, type Ticker } from "./types";

const NO_CANDLES: Candle[] = [];

export function useFeedStatus(): FeedStatus {
  return useSyncExternalStore(feed.subscribe, () => feed.getSnapshot().status, () => feed.getServerSnapshot().status);
}

export function useLastMessageAt(): number {
  return useSyncExternalStore(feed.subscribe, () => feed.getSnapshot().lastMessageAt, () => 0);
}

export function useTicker(symbol: MarketSymbol): Ticker | undefined {
  return useSyncExternalStore(feed.subscribe, () => feed.getSnapshot().tickers[symbol], () => undefined);
}

export function useLiquidations(): LiquidationTotals {
  return useSyncExternalStore(feed.subscribe, () => feed.getSnapshot().liquidations, () => feed.getServerSnapshot().liquidations);
}

/** Candles for one chart, oldest first. Keeps the chart subscribed while the component is mounted. */
export function useKlines(symbol: MarketSymbol, interval: Interval): { candles: Candle[]; state: KlineState } {
  const key = klineKey(symbol, interval);
  useEffect(() => feed.watch(symbol, interval), [symbol, interval]);
  const candles = useSyncExternalStore(feed.subscribe, () => feed.getSnapshot().klines[key] ?? NO_CANDLES, () => NO_CANDLES);
  const state = useSyncExternalStore(feed.subscribe, () => feed.getSnapshot().klineState[key] ?? "loading", () => "loading" as KlineState);
  return { candles, state };
}

/** The current time, refreshed on an interval. Null on the server and on first paint, to keep hydration stable. */
export function useNow(everyMs = 30_000): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, everyMs);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [everyMs]);
  return now;
}

/**
 * Fetch JSON from one of our own API routes, refreshed on an interval.
 * Returns undefined while the first answer for this URL is still loading,
 * null when there is no URL or the request failed, and the data otherwise.
 */
export function usePolled<T>(url: string | null, everyMs: number): T | null | undefined {
  const [state, setState] = useState<{ url: string; data: T | null } | null>(null);
  useEffect(() => {
    if (!url) return;
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const body = (await res.json()) as T;
        if (alive) setState({ url, data: body });
      } catch {
        if (alive) setState({ url, data: null });
      }
    };
    void load();
    const id = setInterval(load, everyMs);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [url, everyMs]);
  if (!url) return null;
  return state && state.url === url ? state.data : undefined;
}
