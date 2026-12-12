import type { NextRequest } from "next/server";
import { bybitGet } from "@/lib/market/bybit-rest";
import { isInterval, isSymbol, type Candle } from "@/lib/market/types";

/** GET /api/bybit/kline?symbol=BTCUSDT&interval=15&limit=300 → { candles } oldest first. */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const symbol = q.get("symbol");
  const interval = q.get("interval");
  const limit = Math.min(1000, Math.max(1, Number(q.get("limit")) || 300));
  if (!isSymbol(symbol) || !isInterval(interval)) {
    return Response.json({ error: "Unknown symbol or interval" }, { status: 400 });
  }
  try {
    const result = await bybitGet<{ list: string[][] }>("/v5/market/kline", {
      category: "linear",
      symbol,
      interval,
      limit: String(limit),
    });
    // Bybit returns newest first: [startTime, open, high, low, close, volume, turnover].
    const candles: Candle[] = result.list
      .map((row) => ({ t: Number(row[0]), o: Number(row[1]), h: Number(row[2]), l: Number(row[3]), c: Number(row[4]), v: Number(row[5]), closed: true }))
      .sort((a, b) => a.t - b.t);
    if (candles.length) candles[candles.length - 1].closed = false;
    return Response.json({ candles });
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : "Bybit could not be reached" }, { status: 502 });
  }
}
