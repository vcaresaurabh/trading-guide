/** GET /api/sentiment → { value, label } from the alternative.me Crypto Fear & Greed Index. */
export async function GET() {
  try {
    const res = await fetch("https://api.alternative.me/fng/?limit=1", { signal: AbortSignal.timeout(8_000), cache: "no-store" });
    if (!res.ok) throw new Error(`alternative.me answered ${res.status}`);
    const body = (await res.json()) as { data?: { value?: string; value_classification?: string }[] };
    const first = body.data?.[0];
    const value = Number(first?.value);
    if (!first || !Number.isFinite(value)) throw new Error("Unexpected response");
    return Response.json({ value, label: first.value_classification ?? "" });
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : "Sentiment could not be loaded" }, { status: 502 });
  }
}
