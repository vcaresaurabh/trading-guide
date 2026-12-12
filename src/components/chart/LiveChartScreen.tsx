"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { CandleChart, type ChartLayers } from "@/components/chart/CandleChart";
import { CoachIcon, FeedChip, PageHeader, SymbolSwitch, TrendChip } from "@/components/ui/bits";
import { analyse, chartNotes, keyLevels, plainSummary, type Level } from "@/lib/engine/analysis";
import type { Trend } from "@/lib/engine/structure";
import { arrow, fmtPct, fmtPrice } from "@/lib/format";
import { useKlines, useTicker } from "@/lib/market/hooks";
import { COIN, INTERVAL_LABEL, type Interval, type MarketSymbol } from "@/lib/market/types";

const OPEN_INTERVALS: Interval[] = ["15", "60", "240"];
const LOCKED_INTERVALS: Interval[] = ["1", "5"];

const LAYER_LABELS: { id: keyof ChartLayers; label: string }[] = [
  { id: "structure", label: "Structure" },
  { id: "levels", label: "Floors and ceilings" },
  { id: "gaps", label: "Gaps" },
  { id: "ema", label: "EMA 20" },
  { id: "vwap", label: "VWAP" },
  { id: "volume", label: "Volume" },
];

const TREND_WORD: Record<Trend, string> = { up: "Up", down: "Down", flat: "Sideways" };
const TREND_CHIP: Record<Trend, string> = { up: "chip-up", down: "chip-down", flat: "chip-flat" };

export function LiveChartScreen() {
  const [symbol, setSymbol] = useState<MarketSymbol>("BTCUSDT");
  const [interval, setIntervalValue] = useState<Interval>("15");
  const [layers, setLayers] = useState<ChartLayers>({ structure: true, levels: true, gaps: true, ema: true, vwap: true, volume: true });

  const ticker = useTicker(symbol);
  const { candles, state } = useKlines(symbol, interval);
  const daily = useKlines(symbol, "D");
  const analysis = useMemo(() => (candles.length >= 30 ? analyse(candles) : null), [candles]);
  const price = ticker?.last ?? analysis?.price ?? NaN;
  const fmt = useMemo(() => (p: number) => fmtPrice(p, symbol), [symbol]);
  const notes = useMemo(() => (analysis ? chartNotes(analysis, fmt) : []), [analysis, fmt]);
  const levels = useMemo(
    () => (Number.isFinite(price) ? keyLevels({ price, daily: daily.candles, intraday: analysis, roundStep: COIN[symbol].roundStep }) : []),
    [price, daily.candles, analysis, symbol],
  );
  const last = candles[candles.length - 1];
  const change = ticker?.change24h ?? NaN;
  const floor = levels.find((l) => l.kind === "floor" && l.price < price);
  const ceiling = [...levels].reverse().find((l) => l.kind === "ceiling" && l.price > price);
  const nearest = nearestLevel(floor, ceiling, price);

  return (
    <>
      <PageHeader title="Live chart explainer" subtitle="The chart marks itself up. Each number on it is explained on the right.">
        <FeedChip />
        <SymbolSwitch value={symbol} onChange={setSymbol} />
      </PageHeader>

      <div className="flex flex-wrap items-stretch gap-6">
        <section className="card flex min-w-0 flex-[5_1_600px] flex-col gap-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-semibold">{symbol}</span>
              <span className="num font-display text-[26px] font-bold leading-none">{fmtPrice(price, symbol)}</span>
              {Number.isFinite(change) && (
                <span className={`chip num ${change < 0 ? "chip-down" : change > 0 ? "chip-up" : "chip-flat"}`}>
                  {arrow(change)} {fmtPct(Math.abs(change)).slice(1)} today
                </span>
              )}
              {analysis && <span className={`chip ${TREND_CHIP[analysis.trend]}`}>Trend: {TREND_WORD[analysis.trend].toLowerCase()}</span>}
            </div>
            <div role="group" aria-label="Timeframe" className="flex gap-0.5 rounded-[11px] bg-page p-[3px]">
              {LOCKED_INTERVALS.map((i) => (
                <button
                  key={i}
                  type="button"
                  aria-disabled="true"
                  aria-label={`${INTERVAL_LABEL[i]}, locked`}
                  title="Opens after 50 paper trades with a positive edge"
                  className="flex min-h-9 cursor-not-allowed items-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold text-caption"
                >
                  <LockIcon />
                  {INTERVAL_LABEL[i]}
                </button>
              ))}
              {OPEN_INTERVALS.map((i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={i === interval}
                  onClick={() => setIntervalValue(i)}
                  className={`min-h-9 cursor-pointer rounded-lg px-3 text-[13px] font-semibold ${i === interval ? "bg-card text-accent-strong shadow-[0_1px_2px_rgba(27,24,48,.12)]" : "text-body"}`}
                >
                  {INTERVAL_LABEL[i]}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="label mr-1">Show on chart</span>
            {LAYER_LABELS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={layers[id]}
                onClick={() => setLayers((l) => ({ ...l, [id]: !l[id] }))}
                className={`min-h-9 cursor-pointer rounded-[9px] border px-3 text-xs font-semibold ${layers[id] ? "border-accent-line bg-accent-tint text-accent-strong" : "border-line bg-card text-body"}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative">
            <CandleChart chartKey={`${symbol}|${interval}`} candles={candles} analysis={analysis} levels={levels} notes={notes} layers={layers} priceDecimals={COIN[symbol].decimals} />
            {candles.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-[#FDFCFF] text-[13.5px] text-body">
                {state === "error" ? "Bybit did not answer. Trying again in a few seconds." : "Loading candles from Bybit."}
              </div>
            )}
          </div>

          {last && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl bg-panel px-3.5 py-3">
              <span className="label">Latest candle</span>
              {(
                [
                  ["Open", last.o],
                  ["High", last.h],
                  ["Low", last.l],
                  ["Close", last.c],
                ] as const
              ).map(([name, v]) => (
                <span key={name} className="num text-[13px] text-body">
                  {name} <strong className="text-ink">{fmtPrice(v, symbol)}</strong>
                </span>
              ))}
              <span className="flex-[1_1_280px] text-[13px] text-body">
                {last.closed ? "This candle has closed." : "This candle is still forming."}{" "}
                {last.c > last.o ? "So far it is above where it opened: buyers are ahead." : last.c < last.o ? "So far it is below where it opened: sellers are ahead." : "It is exactly where it opened."} One candle does not change a trend.
              </span>
            </div>
          )}

          <div className="flex flex-wrap gap-x-[18px] gap-y-1 text-xs text-body">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-[3px] w-[18px] rounded-sm bg-accent" />
              EMA 20, the average of the last 20 candles
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-[18px] border-t-[3px] border-dashed border-[#C77700]" />
              VWAP, today&apos;s average price
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-[18px] border-t-2 border-dashed border-down" />
              Ceiling
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-[18px] border-t-2 border-dashed border-up" />
              Floor
            </span>
            <span>HH, HL: higher high, higher low</span>
            <span>LH, LL: lower high, lower low</span>
            <span>Times are in your local time</span>
          </div>
        </section>

        <aside className="flex min-w-0 flex-[2_1_320px] flex-col gap-4">
          <section className="flex flex-col gap-2.5 rounded-2xl border border-accent-line bg-accent-tint p-[18px]">
            <div className="flex items-center gap-2.5 text-accent-strong">
              <CoachIcon />
              <h2 className="font-display text-[17px] font-bold text-accent-deep">What is happening right now</h2>
            </div>
            <p className="text-[13.5px] text-[#2B2748]">{analysis ? plainSummary(analysis) : "Reading the chart."}</p>
            <p className="text-xs text-body">Written by fixed rules from the candles. The AI coach, which you can ask questions, is added in stage 6.</p>
          </section>

          <section className="card flex flex-1 flex-col gap-3.5 p-[18px]">
            <h2 className="font-display text-[17px] font-bold">The numbers on the chart</h2>
            {notes.length === 0 && <p className="text-[13px] text-body">Notes appear once enough candles have loaded.</p>}
            {notes.map((n) => (
              <div key={n.n} className="flex gap-3">
                <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-ink text-xs font-bold text-white">{n.n}</span>
                <div>
                  <div className="font-semibold">{n.title}</div>
                  <p className="mt-0.5 text-[13px] text-body">{n.text}</p>
                </div>
              </div>
            ))}
            <Link href="/academy" className="mt-auto text-[13px] font-semibold">
              Learn the basics behind these in the Academy
            </Link>
          </section>
        </aside>
      </div>

      <div>
        <h2 className="mb-3 font-display text-xl font-bold">What could happen next</h2>
        <div className="grid gap-6 [grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr))]">
          <Paths trend={analysis?.trend ?? null} floor={floor} ceiling={ceiling} symbol={symbol} />
          <section className="card flex flex-col gap-2.5">
            <span className="label">Four questions before any trade</span>
            <Question text="1. Which way is the trend?">{analysis ? <span className={`chip ${TREND_CHIP[analysis.trend]}`}>{TREND_WORD[analysis.trend]}</span> : <span className="chip chip-flat">Loading</span>}</Question>
            <Question text="2. Where is the nearest level?">
              <span className="chip chip-flat num">{nearest ?? "Loading"}</span>
            </Question>
            <Question text="3. Is there a playbook setup?">
              <span className="chip chip-accent">Playbooks: stage 4</span>
            </Question>
            <Question text="4. Where would I be wrong?" last>
              <span className="chip chip-flat">Set after a setup</span>
            </Question>
            <div className="mt-auto rounded-xl bg-warn-tint p-3 text-[13.5px] text-warn-deep">
              <strong>This page explains. It does not give signals.</strong> Waiting for one of the two paths to show itself is a decision too.
            </div>
          </section>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <span className="label mr-1 self-center">Other charts</span>
        <TimeframeTrends symbol={symbol} />
      </div>
    </>
  );
}

function nearestLevel(floor: Level | undefined, ceiling: Level | undefined, price: number): string | null {
  const df = floor ? price / floor.price - 1 : Infinity;
  const dc = ceiling ? ceiling.price / price - 1 : Infinity;
  if (!Number.isFinite(df) && !Number.isFinite(dc)) return null;
  return df <= dc ? `Floor, ${(df * 100).toFixed(2)}% below` : `Ceiling, ${(dc * 100).toFixed(2)}% above`;
}

function TimeframeTrends({ symbol }: { symbol: MarketSymbol }) {
  const k15 = useKlines(symbol, "15");
  const k60 = useKlines(symbol, "60");
  const k240 = useKlines(symbol, "240");
  const t15 = useMemo(() => (k15.candles.length >= 30 ? analyse(k15.candles).trend : null), [k15.candles]);
  const t60 = useMemo(() => (k60.candles.length >= 30 ? analyse(k60.candles).trend : null), [k60.candles]);
  const t240 = useMemo(() => (k240.candles.length >= 30 ? analyse(k240.candles).trend : null), [k240.candles]);
  return (
    <>
      <TrendChip label="15m" trend={t15} />
      <TrendChip label="1H" trend={t60} />
      <TrendChip label="4H" trend={t240} />
      <span className="self-center text-xs text-body">When the charts disagree, the bigger one usually wins.</span>
    </>
  );
}

function Question({ text, children, last }: { text: string; children: ReactNode; last?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-2.5 ${last ? "" : "border-b border-line-soft pb-2"}`}>
      <span>{text}</span>
      {children}
    </div>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[13px] w-[13px]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

function Paths({ trend, floor, ceiling, symbol }: { trend: Trend | null; floor: Level | undefined; ceiling: Level | undefined; symbol: MarketSymbol }) {
  const f = floor ? fmtPrice(floor.price, symbol) : "the nearest floor";
  const c = ceiling ? fmtPrice(ceiling.price, symbol) : "the nearest ceiling";
  const down = {
    cond: `a candle closes below ${f}`,
    text: "The floor has failed. Wait for price to come back up and touch that line from below. If it is rejected there, the fall often continues.",
    label: "Price breaks below a level, comes back to touch it, then falls further",
  };
  const up = {
    cond: `a candle closes above ${c}`,
    text: "The ceiling has broken. Wait for price to come back down and touch that line from above. If it holds there, the rise often continues.",
    label: "Price breaks above a level, comes back to touch it, then rises further",
  };
  const withTrend = trend === "up" ? up : down;
  const against = trend === "up" ? down : up;
  const flat = trend === "flat" || trend === null;
  return (
    <>
      <section className="card flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="label">Path A · {withTrend.cond}</span>
          <span className={`chip ${flat ? "chip-flat" : "chip-up"}`}>{flat ? "No trend yet" : "Fits the trend"}</span>
        </div>
        <PathDiagram up={withTrend === up} label={withTrend.label} />
        <p className="text-[13.5px] text-body">{withTrend.text}</p>
        <Link href="/playbooks" className="mt-auto text-[13px] font-semibold">
          Playbook: breakout and retest
        </Link>
      </section>
      <section className="card flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="label">Path B · {against.cond}</span>
          <span className={`chip ${flat ? "chip-flat" : "chip-warn"}`}>{flat ? "No trend yet" : "Against the trend"}</span>
        </div>
        <PathDiagram up={against === up} label={against.label} />
        <p className="text-[13.5px] text-body">
          {against.text}
          {flat ? "" : " This goes against the current trend, so it is the riskier of the two."}
        </p>
        <Link href="/playbooks" className="mt-auto text-[13px] font-semibold">
          Playbook: breakout and retest
        </Link>
      </section>
    </>
  );
}

function PathDiagram({ up, label }: { up: boolean; label: string }) {
  // Drawn for a break downward; flipped vertically for a break upward.
  return (
    <svg viewBox="0 0 260 92" role="img" aria-label={label} className="h-auto w-full rounded-xl bg-panel">
      <g transform={up ? "translate(0,92) scale(1,-1)" : undefined}>
        <path d="M10 42H250" stroke="#55516E" strokeWidth="1.5" strokeDasharray="5 4" />
        <path d="M12 18L50 34L72 26L112 56L142 43L184 68L240 80" fill="none" stroke={up ? "#0B7A53" : "#B3263E"} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="142" cy="43" r="5" fill="#fff" stroke="#1B1830" strokeWidth="2" />
      </g>
      <text x="142" y={up ? 74 : 30} textAnchor="middle" fontSize="11" fontWeight="600" fill="#1B1830">
        Retest
      </text>
    </svg>
  );
}
