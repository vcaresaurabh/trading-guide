/**
 * Server-side helper for Bybit's public REST API. Used only by our API routes,
 * so the browser never depends on Bybit's CORS rules.
 */

const HOSTS = ["https://api.bybit.com", "https://api.bytick.com"];

export class BybitError extends Error {}

export async function bybitGet<T>(path: string, params: Record<string, string>): Promise<T> {
  const query = new URLSearchParams(params).toString();
  let lastError: unknown = null;
  for (const host of HOSTS) {
    try {
      const res = await fetch(`${host}${path}?${query}`, { signal: AbortSignal.timeout(8_000), cache: "no-store" });
      if (!res.ok) throw new BybitError(`Bybit answered ${res.status}`);
      const body = (await res.json()) as { retCode: number; retMsg: string; result: T };
      if (body.retCode !== 0) throw new BybitError(`Bybit error ${body.retCode}: ${body.retMsg}`);
      return body.result;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new BybitError("Bybit could not be reached");
}
