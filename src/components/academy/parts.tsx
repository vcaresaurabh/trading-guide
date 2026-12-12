"use client";

import type { ReactNode } from "react";
import { fmtPrice } from "@/lib/format";
import { useKlines } from "@/lib/market/hooks";

export function P({ children }: { children: ReactNode }) {
  return <p className="text-[15px] leading-relaxed text-[#2B2748]">{children}</p>;
}

/** A diagram with a caption underneath. */
export function Fig({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <figure className="m-0 flex flex-col gap-2">
      <div className="overflow-hidden rounded-[14px] bg-panel p-2">{children}</div>
      <figcaption className="text-[13px] text-body">{caption}</figcaption>
    </figure>
  );
}

/** Small table of facts: first column is the row name. */
export function Facts({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="data-table min-w-[420px]">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]}>
              {r.map((cell, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="!font-semibold">
                    {cell}
                  </th>
                ) : (
                  <td key={i} className="num">
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Callout({ tone = "accent", children }: { tone?: "accent" | "warn"; children: ReactNode }) {
  return <div className={`rounded-xl px-4 py-3 text-[14px] ${tone === "warn" ? "bg-warn-tint text-warn-deep" : "bg-accent-tint text-[#2B2748]"}`}>{children}</div>;
}

/** The candle that is forming right now on BTC 15m, drawn large with its four prices labelled. */
export function LiveCandle() {
  const { candles } = useKlines("BTCUSDT", "15");
  const c = candles[candles.length - 1];
  if (!c) return <div className="rounded-[14px] bg-panel p-6 text-[14px] text-body">Waiting for the live candle from Bybit.</div>;
  const span = c.h - c.l || 1;
  const y = (p: number) => 30 + ((c.h - p) / span) * 180;
  const up = c.c >= c.o;
  const color = up ? "#1FA97A" : "#B3263E";
  const top = y(Math.max(c.o, c.c));
  const bottom = y(Math.min(c.o, c.c));
  const f = (p: number) => fmtPrice(p, "BTCUSDT");
  // Lay the four labels out top to bottom, pushing them apart so they never overlap.
  const labels = [
    { at: y(c.h), text: `High ${f(c.h)}`, fill: "#1B1830" },
    { at: y(c.o), text: `Open ${f(c.o)}`, fill: "#4A4664" },
    { at: y(c.c), text: `${c.closed ? "Close" : "Now"} ${f(c.c)}`, fill: up ? "#0B7A53" : "#B3263E" },
    { at: y(c.l), text: `Low ${f(c.l)}`, fill: "#1B1830" },
  ].sort((p, q) => p.at - q.at);
  for (let i = 1; i < labels.length; i++) labels[i].at = Math.max(labels[i].at, labels[i - 1].at + 18);
  return (
    <Fig caption={`Live from Bybit: the BTC 15-minute candle forming right now. It is ${up ? "green, because price is above where the candle opened" : "red, because price is below where the candle opened"}. It can still change until it closes.`}>
      <svg viewBox="0 0 420 270" role="img" aria-label="The current BTC 15 minute candle with open, high, low and close labelled" className="h-auto w-full">
        <line x1="150" x2="150" y1={y(c.h)} y2={y(c.l)} stroke={color} strokeWidth="3" />
        <rect x="126" y={top} width="48" height={Math.max(3, bottom - top)} rx="3" fill={color} />
        <g fontSize="13" fontWeight="600">
          {labels.map((l) => (
            <text key={l.text} x="200" y={l.at + 4} fill={l.fill}>
              {l.text}
            </text>
          ))}
        </g>
      </svg>
    </Fig>
  );
}
