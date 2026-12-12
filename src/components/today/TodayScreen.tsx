"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CoachIcon, FeedChip, PageHeader, Skeleton, SymbolSwitch, TONE_CHIP, TrendChip } from "@/components/ui/bits";
import { SESSIONS, activeSessions, analyse, keyLevels, marketWeather, plainSummary, trendOf, volatilityRatio, type Analysis, type Level, type Weather } from "@/lib/engine/analysis";
import { arrow, fmtDay, fmtPct, fmtPrice, fmtTime, fmtUsdShort, zoneName } from "@/lib/format";
import { feed } from "@/lib/market/feed";
import { useFeedStatus, useKlines, useLiquidations, useNow, usePolled, useTicker } from "@/lib/market/hooks";
import { COIN, SYMBOLS, type Candle, type MarketSymbol, type Ticker } from "@/lib/market/types";

interface OiResponse {
  change24h: number | null;
}
interface SentimentResponse {
  value: number;
  label: string;
}

export function TodayScreen() {
  const [symbol, setSymbol] = useState<MarketSymbol>("BTCUSDT");
  const now = useNow(30_000);
  const status = useFeedStatus();
  const demo = status === "demo";
  const live = status === "live";

  const ticker = useTicker(symbol);
  const k15 = useKlines(symbol, "15");
  const k60 = useKlines(symbol, "60");
  const kD = useKlines(symbol, "D");
  const a15 = useMemo(() => (k15.candles.length >= 30 ? analyse(k15.candles) : null), [k15.candles]);
  const trend1h = useMemo(() => trendOf(k60.candles), [k60.candles]);
  const oi = usePolled<OiResponse>(live ? `/api/bybit/open-interest?symbol=${symbol}` : null, 300_000);

  const weather = useMemo(
    () =>
      marketWeather({
        trend15m: a15?.trend ?? null,
        trend1h,
        volRatio: a15 ? volatilityRatio(a15.atr14) : null,
        // While open interest is still loading, hold the crowd check back instead of calling it balanced too early.
        fundingRate: oi !== undefined && ticker && Number.isFinite(ticker.fundingRate) ? ticker.fundingRate : null,
        oiChange24h: oi?.change24h ?? null,
      }),
    [a15, trend1h, ticker, oi],
  );

  const price = ticker?.last ?? a15?.price ?? NaN;
  const levels = useMemo(
    () => (Number.isFinite(price) ? keyLevels({ price, daily: kD.candles, intraday: a15, roundStep: COIN[symbol].roundStep }) : []),
    [price, kD.candles, a15, symbol],
  );

  const sessionText = now ? describeSessions(now) : "";

  return (
    <>
      <PageHeader title="Today's market weather" subtitle={now ? `${fmtDay(now)} · ${fmtTime(now)} ${zoneName(now)} · ${sessionText}` : "Loading the market"}>
        <FeedChip />
        <SymbolSwitch value={symbol} onChange={setSymbol} />
      </PageHeader>

      <div className="flex flex-wrap gap-6">
        <VerdictCard weather={weather} symbol={symbol} />
        <AcademyCard />
      </div>

      <div className="grid gap-6 [grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))]">
        {SYMBOLS.map((s) => (
          <CoinCard key={s} symbol={s} />
        ))}
      </div>

      <div className="flex flex-wrap gap-6">
        <BehindThePrice symbol={symbol} ticker={ticker} oi={oi ?? null} demo={demo} live={live} />
        <SessionsCard now={now} />
      </div>

      <div className="flex flex-wrap gap-6">
        <LevelsCard symbol={symbol} levels={levels} price={price} loading={k15.state === "loading" || kD.state === "loading"} />
        <SummaryCard symbol={symbol} analysis={a15} levels={levels} price={price} weather={weather} demo={demo} />
      </div>
    </>
  );
}

function describeSessions(now: Date): string {
  const active = activeSessions(now);
  if (active.length === 0) return "Between sessions";
  return `${active.map((s) => s.name).join(" and ")} session${active.length > 1 ? "s" : ""} open`;
}

// ---- verdict -------------------------------------------------------------

const LAMP = {
  go: { red: "#5A3340", amber: "#5C4A1F", green: "#35D39A", glow: "green", label: "green" },
  caution: { red: "#5A3340", amber: "#FFB81F", green: "#2C4A44", glow: "amber", label: "amber" },
  sitout: { red: "#FF5C77", amber: "#5C4A1F", green: "#2C4A44", glow: "red", label: "red" },
  unknown: { red: "#5A3340", amber: "#5C4A1F", green: "#2C4A44", glow: "none", label: "no light yet" },
} as const;

function TrafficLight({ verdict }: { verdict: Weather["verdict"] }) {
  const l = LAMP[verdict];
  const ring = (on: boolean, rgb: string) => (on ? { boxShadow: `0 0 0 4px rgba(${rgb},.3)` } : undefined);
  return (
    <div role="img" aria-label={`Traffic light showing ${l.label}`} className="flex gap-2 rounded-full bg-ink px-3 py-2.5">
      <span className="h-[22px] w-[22px] rounded-full" style={{ background: l.red, ...ring(l.glow === "red", "255,92,119") }} />
      <span className="h-[22px] w-[22px] rounded-full" style={{ background: l.amber, ...ring(l.glow === "amber", "255,184,31") }} />
      <span className="h-[22px] w-[22px] rounded-full" style={{ background: l.green, ...ring(l.glow === "green", "53,211,154") }} />
    </div>
  );
}

function VerdictCard({ weather, symbol }: { weather: Weather; symbol: MarketSymbol }) {
  return (
    <section className="card flex min-w-0 flex-[2_1_560px] flex-col gap-[18px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="label">Today&apos;s verdict for a beginner · {COIN[symbol].name}</span>
        <span className="text-[13px] text-caption">From three fixed checks, updated live</span>
      </div>
      <div className="flex flex-wrap items-center gap-5">
        <TrafficLight verdict={weather.verdict} />
        <div className="min-w-0 flex-[1_1_320px]">
          <h2 className="font-display text-[26px] font-bold leading-tight">{weather.headline}</h2>
          <p className="mt-1.5 text-[15px] text-body">{weather.summary}</p>
        </div>
      </div>
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr))]">
        {weather.checks.map((c) => (
          <div key={c.id} className="flex flex-col gap-1.5 rounded-xl bg-panel p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="label">{c.label}</span>
              <span className={`chip ${TONE_CHIP[c.tone]}`}>{c.chip}</span>
            </div>
            <div className="text-[15px] font-semibold">{c.title}</div>
            <p className="text-[13px] text-body">{c.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function AcademyCard() {
  return (
    <section className="card flex min-w-0 flex-[1_1_320px] flex-col gap-3">
      <span className="label">Academy</span>
      <div>
        <div className="text-xs text-body">8 levels · 64 lessons</div>
        <h2 className="mt-0.5 font-display text-[19px] font-bold leading-snug">Higher highs and higher lows</h2>
      </div>
      <svg viewBox="0 0 300 104" role="img" aria-label="Zigzag price line with each high and low above the last" className="h-auto w-full rounded-xl bg-panel">
        <path d="M14 90L62 52L98 70L152 32L188 50L246 14L284 28" fill="none" stroke="#5B3FD9" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        <g fill="#0B7A53">
          <circle cx="62" cy="52" r="4" />
          <circle cx="152" cy="32" r="4" />
          <circle cx="246" cy="14" r="4" />
        </g>
        <g fill="#fff" stroke="#5B3FD9" strokeWidth="2">
          <circle cx="98" cy="70" r="4" />
          <circle cx="188" cy="50" r="4" />
        </g>
        <text x="152" y="22" textAnchor="middle" fontSize="10" fontWeight="600" fill="#0B7A53">
          Higher high
        </text>
        <text x="188" y="68" textAnchor="middle" fontSize="10" fontWeight="600" fill="#4329B8">
          Higher low
        </text>
      </svg>
      <p className="text-[13px] text-body">Level 1 is ready: nine short lessons on candles, orders, leverage and costs. This idea is taught in Level 2, which is being written next.</p>
      <Link href="/academy" className="btn btn-secondary mt-auto">
        Open the Academy
      </Link>
    </section>
  );
}

// ---- coin cards ----------------------------------------------------------

const BADGE: Record<MarketSymbol, string> = {
  BTCUSDT: "bg-warn-tint text-warn",
  ETHUSDT: "bg-[#E8ECFF] text-[#3346B3]",
  SOLUSDT: "bg-[#DDF5F1] text-[#0B6B5E]",
};

function CoinCard({ symbol }: { symbol: MarketSymbol }) {
  const ticker = useTicker(symbol);
  const k1 = useKlines(symbol, "1");
  const k5 = useKlines(symbol, "5");
  const k15 = useKlines(symbol, "15");
  const k60 = useKlines(symbol, "60");
  const t1 = useMemo(() => trendOf(k1.candles), [k1.candles]);
  const t5 = useMemo(() => trendOf(k5.candles), [k5.candles]);
  const t15 = useMemo(() => trendOf(k15.candles), [k15.candles]);
  const t60 = useMemo(() => trendOf(k60.candles), [k60.candles]);
  const change = ticker?.change24h ?? NaN;
  const down = change < 0;
  const range = ticker && ticker.high24h > ticker.low24h ? Math.min(100, Math.max(0, ((ticker.last - ticker.low24h) / (ticker.high24h - ticker.low24h)) * 100)) : null;

  return (
    <section className="card flex flex-col gap-3">
      <div className="flex items-center gap-2.5">
        <span aria-hidden="true" className={`flex h-9 w-9 flex-none items-center justify-center rounded-full font-display font-bold ${BADGE[symbol]}`}>
          {COIN[symbol].letter}
        </span>
        <div className="flex-1">
          <div className="font-semibold">{COIN[symbol].name}</div>
          <div className="text-xs text-caption">{symbol}</div>
        </div>
        {Number.isFinite(change) ? (
          <span className={`chip num ${down ? "chip-down" : change > 0 ? "chip-up" : "chip-flat"}`}>
            {arrow(change)} {fmtPct(Math.abs(change)).slice(1)} today
          </span>
        ) : (
          <Skeleton className="h-6 w-24 rounded-full" />
        )}
      </div>
      <div className="flex items-end justify-between gap-3">
        {ticker && Number.isFinite(ticker.last) ? (
          <div className="num font-display text-[28px] font-bold leading-none">${fmtPrice(ticker.last, symbol)}</div>
        ) : (
          <Skeleton className="h-7 w-40" />
        )}
        <Sparkline candles={k15.candles} down={down} />
      </div>
      <div>
        <div className="relative h-1.5 rounded-full bg-line-soft">
          {range !== null && <span className="absolute -top-1 h-3.5 w-1 rounded-sm bg-ink" style={{ left: `${range}%` }} />}
        </div>
        <div className="num mt-1.5 flex justify-between text-xs text-body">
          <span>Low {fmtPrice(ticker?.low24h, symbol)}</span>
          <span>24h range</span>
          <span>High {fmtPrice(ticker?.high24h, symbol)}</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <TrendChip label="1m" trend={t1} />
        <TrendChip label="5m" trend={t5} />
        <TrendChip label="15m" trend={t15} />
        <TrendChip label="1H" trend={t60} />
      </div>
    </section>
  );
}

function Sparkline({ candles, down }: { candles: Candle[]; down: boolean }) {
  const points = useMemo(() => {
    const closes = candles.slice(-96).map((c) => c.c);
    if (closes.length < 2) return "";
    const min = Math.min(...closes);
    const max = Math.max(...closes);
    const span = max - min || 1;
    return closes.map((v, i) => `${((i / (closes.length - 1)) * 200).toFixed(1)},${(44 - ((v - min) / span) * 40).toFixed(1)}`).join(" ");
  }, [candles]);
  if (!points) return <Skeleton className="h-10 w-[120px]" />;
  return (
    <svg viewBox="0 0 200 48" aria-hidden="true" className="h-10 w-[120px]">
      <polyline points={points} fill="none" stroke={down ? "#B3263E" : "#0B7A53"} strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}

// ---- behind the price ----------------------------------------------------

function Tile({ label, chip, chipClass, value, text }: { label: string; chip: string; chipClass: string; value: string; text: string }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-line-soft p-3.5">
      <div className="flex justify-between gap-2">
        <span className="label">{label}</span>
        <span className={`chip ${chipClass}`}>{chip}</span>
      </div>
      <div className="num font-display text-[22px] font-bold">{value}</div>
      <p className="text-[13px] text-body">{text}</p>
    </div>
  );
}

function BehindThePrice({ symbol, ticker, oi, demo, live }: { symbol: MarketSymbol; ticker: Ticker | undefined; oi: OiResponse | null; demo: boolean; live: boolean }) {
  const liq = useLiquidations();
  const sentiment = usePolled<SentimentResponse>(live ? "/api/sentiment" : null, 1_800_000);
  const now = useNow(30_000);

  const fr = ticker && Number.isFinite(ticker.fundingRate) ? ticker.fundingRate : null;
  const funding =
    fr === null
      ? { chip: "Loading", cls: "chip-flat", value: "—", text: "Waiting for Bybit." }
      : fr > 0
        ? { chip: "Leaning long", cls: "chip-flat", value: `${fr > 0 ? "+" : ""}${(fr * 100).toFixed(4)}%`, text: "Buyers are paying sellers to keep their trades open. More people are betting on a rise." }
        : fr < 0
          ? { chip: "Leaning short", cls: "chip-flat", value: `−${Math.abs(fr * 100).toFixed(4)}%`, text: "Sellers are paying buyers to keep their trades open. More people are betting on a fall." }
          : { chip: "Balanced", cls: "chip-flat", value: "0.0000%", text: "Neither side is paying the other." };

  const oc = oi?.change24h ?? null;
  const interest =
    oc === null
      ? { chip: demo ? "Demo" : "Loading", cls: "chip-flat", value: "—", text: demo ? "Not available with demo data." : "Waiting for Bybit." }
      : oc <= -0.05
        ? { chip: "Positions closing", cls: "chip-warn", value: `${arrow(oc)} ${fmtPct(Math.abs(oc), 1).slice(1)} in 24h`, text: "Traders are leaving, not opening new bets. The move is clearing people out." }
        : oc >= 0.05
          ? { chip: "New positions", cls: "chip-accent", value: `${arrow(oc)} ${fmtPct(Math.abs(oc), 1).slice(1)} in 24h`, text: "New money is entering. The current move has fresh bets behind it." }
          : { chip: "Steady", cls: "chip-flat", value: `${arrow(oc)} ${fmtPct(Math.abs(oc), 1).slice(1)} in 24h`, text: "About the same number of open positions as yesterday." };

  const long = liq.long[symbol];
  const short = liq.short[symbol];
  const total = long + short;
  const minutes = now && liq.since ? Math.max(1, Math.round((now.getTime() - liq.since) / 60_000)) : null;
  const liquidations =
    !live
      ? { chip: demo ? "Demo" : "Loading", cls: "chip-flat", value: "—", text: demo ? "Not available with demo data." : "Waiting for Bybit." }
      : total === 0
        ? { chip: "Quiet", cls: "chip-flat", value: "$0", text: `No forced closes seen${minutes ? ` in the ${minutes} min this page has been open` : ""}.` }
        : {
            chip: long >= short ? `${Math.round((long / total) * 100)}% buyers` : `${Math.round((short / total) * 100)}% sellers`,
            cls: long >= short ? "chip-down" : "chip-up",
            value: fmtUsdShort(total),
            text: `Forced closes in the ${minutes ?? "few"} min this page has been open. Mostly ${long >= short ? "buyers" : "sellers"} using leverage were closed by the exchange.`,
          };

  const sv = sentiment?.value ?? null;
  const mood =
    sv === null
      ? { chip: demo ? "Demo" : "Loading", cls: "chip-flat", value: "—", text: demo ? "Not available with demo data." : "Waiting for the index." }
      : {
          chip: sentiment?.label || "Index",
          cls: sv < 45 ? "chip-down" : sv > 55 ? "chip-up" : "chip-flat",
          value: `${sv} out of 100`,
          text: sv < 25 ? "The crowd is scared. Reversals often start in fear, but never guess the bottom." : sv > 75 ? "The crowd is greedy. Sharp drops often start when everyone is confident." : "The crowd is neither panicking nor euphoric.",
        };

  return (
    <section className="card flex min-w-0 flex-[2_1_560px] flex-col gap-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-display text-lg font-bold">Behind the price</h2>
        <span className="text-[13px] text-body">Four numbers professional traders check before they trade {COIN[symbol].short}</span>
      </div>
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr))]">
        <Tile label="Funding rate" chip={funding.chip} chipClass={funding.cls} value={funding.value} text={funding.text} />
        <Tile label="Open interest" chip={interest.chip} chipClass={interest.cls} value={interest.value} text={interest.text} />
        <Tile label="Liquidations, live" chip={liquidations.chip} chipClass={liquidations.cls} value={liquidations.value} text={liquidations.text} />
        <Tile label="Fear and greed" chip={mood.chip} chipClass={mood.cls} value={mood.value} text={mood.text} />
      </div>
    </section>
  );
}

// ---- sessions ------------------------------------------------------------

function SessionsCard({ now }: { now: Date | null }) {
  const offsetMin = now ? -now.getTimezoneOffset() : 0;
  const localMinutes = (utcHour: number) => (((utcHour * 60 + offsetMin) % 1440) + 1440) % 1440;
  const nowPct = now ? ((now.getHours() * 60 + now.getMinutes()) / 1440) * 100 : null;
  const active = now ? activeSessions(now) : [];
  const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

  return (
    <section className="card flex min-w-0 flex-[1_1_320px] flex-col gap-3.5">
      <div>
        <h2 className="font-display text-lg font-bold">Trading sessions</h2>
        <div className="text-[13px] text-body">In your time{now ? ` (${zoneName(now)})` : ""}</div>
      </div>
      <div className="flex flex-col gap-2.5">
        {SESSIONS.map((s) => {
          const start = localMinutes(s.openUtc);
          const length = (s.closeUtc - s.openUtc) * 60;
          const isActive = active.some((a) => a.id === s.id);
          const segments = start + length <= 1440 ? [[start, length]] : [[start, 1440 - start], [0, start + length - 1440]];
          return (
            <div key={s.id} className="grid grid-cols-[72px_1fr] items-center gap-2.5">
              <span className="text-[13px] font-semibold">{s.name}</span>
              <div className="relative h-[22px] rounded-md bg-[#F3F1FB]" title={`${hhmm(start)} to ${hhmm((start + length) % 1440)}`}>
                {segments.map(([from, len]) => (
                  <span key={from} className={`absolute inset-y-0 rounded-md ${isActive ? "bg-accent" : "bg-[#B9ABF5]"}`} style={{ left: `${(from / 1440) * 100}%`, width: `${(len / 1440) * 100}%` }} />
                ))}
                {nowPct !== null && <span className="absolute -bottom-1 -top-1 w-0.5 bg-ink" style={{ left: `${nowPct}%` }} />}
              </div>
            </div>
          );
        })}
        <div className="num grid grid-cols-[72px_1fr] gap-2.5 text-[11px] text-caption">
          <span />
          <div className="flex justify-between">
            <span>00:00</span>
            <span>06:00</span>
            <span>12:00</span>
            <span>18:00</span>
            <span>24:00</span>
          </div>
        </div>
      </div>
      <div className="rounded-xl bg-panel p-3 text-[13px] text-body">
        {now ? (
          active.length ? (
            <>
              <strong className="text-ink">Now: {active.map((s) => s.name).join(" and ")}.</strong> {active[active.length - 1].note}
            </>
          ) : (
            <>
              <strong className="text-ink">Between sessions.</strong> The quietest hours of the day.
            </>
          )
        ) : (
          "Loading your local time."
        )}{" "}
        {SESSIONS.map((s) => `${s.name} opens at ${hhmm(localMinutes(s.openUtc))}`).join(", ")}. Times shift by an hour when Europe and the US change their clocks.
      </div>
    </section>
  );
}

// ---- levels and summary --------------------------------------------------

const KIND_CHIP: Record<Level["kind"], { cls: string; text: string }> = {
  ceiling: { cls: "chip-down", text: "Ceiling" },
  floor: { cls: "chip-up", text: "Floor" },
  fair: { cls: "chip-flat", text: "Fair price" },
};

function LevelsCard({ symbol, levels, price, loading }: { symbol: MarketSymbol; levels: Level[]; price: number; loading: boolean }) {
  const rows: (Level | "now")[] = [];
  let placed = false;
  for (const l of levels) {
    if (!placed && l.price < price) {
      rows.push("now");
      placed = true;
    }
    rows.push(l);
  }
  if (!placed) rows.push("now");

  return (
    <section className="card flex min-w-0 flex-[2_1_560px] flex-col gap-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-display text-lg font-bold">Key price levels on {COIN[symbol].short} today</h2>
        <Link href="/chart" className="text-[13px] font-semibold">
          See them on the live chart
        </Link>
      </div>
      {levels.length === 0 ? (
        <div className="flex flex-col gap-2.5 py-2">
          <Skeleton className="h-4 w-2/5" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
          <span className="text-[13px] text-body">{loading ? "Loading candles from Bybit." : "Levels appear once the charts have loaded."}</span>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="data-table min-w-[560px]">
            <thead>
              <tr>
                <th scope="col" style={{ width: "24%" }}>
                  Level
                </th>
                <th scope="col" style={{ width: "15%" }} className="!text-right">
                  Price
                </th>
                <th scope="col" style={{ width: "12%" }} className="!text-right">
                  Distance
                </th>
                <th scope="col" style={{ width: "13%" }}>
                  Type
                </th>
                <th scope="col" style={{ width: "36%" }}>
                  Why it matters
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) =>
                r === "now" ? (
                  <tr key="now">
                    <th scope="row" className="bg-accent-tint !font-bold text-accent-strong">
                      Price now
                    </th>
                    <td className="num bg-accent-tint !text-right !font-bold text-accent-strong">{fmtPrice(price, symbol)}</td>
                    <td className="bg-accent-tint" />
                    <td className="bg-accent-tint" />
                    <td className="bg-accent-tint text-accent-strong">You are here.</td>
                  </tr>
                ) : (
                  <tr key={r.id}>
                    <th scope="row" className="!font-semibold">
                      {r.name}
                    </th>
                    <td className="num !text-right">{fmtPrice(r.price, symbol)}</td>
                    <td className="num !text-right text-body">{fmtPct(r.price / price - 1)}</td>
                    <td>
                      <span className={`chip ${KIND_CHIP[r.kind].cls}`}>{KIND_CHIP[r.kind].text}</span>
                    </td>
                    <td className="text-body">{r.why}</td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function SummaryCard({ symbol, analysis, levels, price, weather, demo }: { symbol: MarketSymbol; analysis: Analysis | null; levels: Level[]; price: number; weather: Weather; demo: boolean }) {
  const floor = levels.find((l) => l.kind === "floor" && l.price < price);
  const ceiling = [...levels].reverse().find((l) => l.kind === "ceiling" && l.price > price);
  return (
    <section className="flex min-w-0 flex-[1_1_320px] flex-col gap-3 rounded-2xl border border-accent-line bg-accent-tint p-5">
      <div className="flex items-center gap-2.5 text-accent-strong">
        <CoachIcon />
        <h2 className="font-display text-lg font-bold text-accent-deep">In plain words</h2>
      </div>
      <p className="text-[#2B2748]">{analysis ? `${COIN[symbol].name} on the 15-minute chart: ${plainSummary(analysis)}` : "Reading the 15-minute chart."}</p>
      <div className="rounded-xl bg-card px-3.5 py-3">
        <span className="label">What to watch next</span>
        <ol className="mt-1.5 list-decimal space-y-1 pl-[18px] text-[13px] text-[#2B2748]">
          {floor && (
            <li>
              Does price hold above {fmtPrice(floor.price, symbol)} ({floor.name.toLowerCase()})? A close below it opens more downside.
            </li>
          )}
          {ceiling && (
            <li>
              Can price close above {fmtPrice(ceiling.price, symbol)} ({ceiling.name.toLowerCase()})? Until then it is a ceiling.
            </li>
          )}
          <li>{weather.verdict === "unknown" ? "Waiting for live data before saying anything about today." : weather.verdict === "go" ? "Conditions are fine. Still, only take trades that match a playbook." : "Today is for watching and practice, not for real trades."}</li>
        </ol>
      </div>
      <p className="text-xs text-[#4A4664]">These sentences come from fixed rules, not from an AI. The AI coach is added in stage 6.</p>
      <div className="mt-auto flex flex-wrap gap-2.5">
        <Link href="/chart" className="btn btn-primary flex-[1_1_130px] !text-white">
          Open the live chart
        </Link>
        {demo ? null : (
          <button type="button" className="btn btn-secondary flex-[1_1_130px]" onClick={() => feed.setDemo(true)}>
            Try demo data
          </button>
        )}
      </div>
    </section>
  );
}
