import type { NextRequest } from "next/server";
import { bybitGet } from "@/lib/market/bybit-rest";
import { isSymbol } from "@/lib/market/types";

/** GET /api/bybit/open-interest?symbol=BTCUSDT → { now, dayAgo, change24h } (change as a fraction). */
export async function GET(request: NextRequest) {
  const symbol = request.nextUrl.searchParams.get("symbol");
  if (!isSymbol(symbol)) return Response.json({ error: "Unknown symbol" }, { status: 400 });
  try {
    const result = await bybitGet<{ list: { openInterest: string; timestamp: string }[] }>("/v5/market/open-interest", {
      category: "linear",
      symbol,
      intervalTime: "1h",
      limit: "25",
    });
    const points = result.list.map((p) => ({ t: Number(p.timestamp), oi: Number(p.openInterest) })).sort((a, b) => a.t - b.t);
    if (points.length < 2) return Response.json({ error: "Not enough data" }, { status: 502 });
    const now = points[points.length - 1].oi;
    const dayAgo = points[0].oi;
    return Response.json({ now, dayAgo, change24h: dayAgo > 0 ? now / dayAgo - 1 : null, hours: points.length - 1 });
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : "Bybit could not be reached" }, { status: 502 });
  }
}
