"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { Trend } from "@/lib/engine/structure";
import { useFeedStatus } from "@/lib/market/hooks";
import { COIN, SYMBOLS, type MarketSymbol } from "@/lib/market/types";

export function FeedChip() {
  const status = useFeedStatus();
  const map = {
    live: { cls: "chip-up", dot: "bg-up", text: "Live · Bybit" },
    connecting: { cls: "chip-flat", dot: "bg-flat", text: "Connecting" },
    reconnecting: { cls: "chip-warn", dot: "bg-warn", text: "Reconnecting" },
    offline: { cls: "chip-down", dot: "bg-down", text: "Offline" },
    demo: { cls: "chip-warn", dot: "bg-warn", text: "Demo data" },
  } as const;
  const s = map[status];
  return (
    <span className={`chip ${s.cls}`}>
      <span className={`h-[7px] w-[7px] rounded-full ${s.dot}`} />
      {s.text}
    </span>
  );
}

export function SymbolSwitch({ value, onChange }: { value: MarketSymbol; onChange: (s: MarketSymbol) => void }) {
  return (
    <div role="group" aria-label="Coin" className="flex gap-0.5 rounded-xl border border-line bg-card p-[3px]">
      {SYMBOLS.map((s) => (
        <button
          key={s}
          type="button"
          aria-pressed={s === value}
          onClick={() => onChange(s)}
          className={`min-h-[38px] cursor-pointer rounded-[9px] px-4 text-[13px] font-semibold ${s === value ? "bg-accent text-white" : "text-body hover:bg-panel"}`}
        >
          {COIN[s].short}
        </button>
      ))}
    </div>
  );
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle: ReactNode; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-[28px] font-bold leading-tight">{title}</h1>
        <p className="mt-1 text-body">{subtitle}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">{children}</div>
    </header>
  );
}

const TREND_CLASS: Record<Trend, string> = { up: "chip-up", down: "chip-down", flat: "chip-flat" };
const TREND_ARROW: Record<Trend, string> = { up: "↑", down: "↓", flat: "→" };
const TREND_WORD: Record<Trend, string> = { up: "up", down: "down", flat: "sideways" };

/** "15m ↓" style chip. Shows a dash while the chart is still loading. */
export function TrendChip({ label, trend }: { label: string; trend: Trend | null }) {
  if (!trend) return <span className="chip chip-flat">{label} —</span>;
  return (
    <span className={`chip ${TREND_CLASS[trend]}`} title={`${label} trend: ${TREND_WORD[trend]}`}>
      {label} {TREND_ARROW[trend]}
      <span className="sr-only">{TREND_WORD[trend]}</span>
    </span>
  );
}

export const TONE_CHIP = {
  good: "chip-up",
  careful: "chip-warn",
  risky: "chip-down",
  unknown: "chip-flat",
} as const;

export function CoachIcon({ className = "h-[22px] w-[22px]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 5h16v11H9l-5 4z" />
      <path d="M8 9h8M8 12h5" />
    </svg>
  );
}

export function Skeleton({ className }: { className: string }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

/** Honest placeholder for sections that are designed but not built yet. */
export function ComingSoon({ title, stage, summary, items }: { title: string; stage: number; summary: string; items: string[] }) {
  return (
    <>
      <PageHeader title={title} subtitle={summary}>
        <span className="chip chip-accent">Planned for stage {stage} of 6</span>
      </PageHeader>
      <section className="card flex max-w-3xl flex-col gap-3 border-2 border-dashed border-[#D5D1E6] bg-transparent">
        <strong className="text-[15px]">This section is designed, not built yet</strong>
        <p className="text-body">The layout is final on the design canvas. What this page will do once it is built:</p>
        <ul className="list-disc space-y-1 pl-5 text-body">
          {items.map((it) => (
            <li key={it}>{it}</li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2.5 pt-1">
          <Link href="/" className="btn btn-primary">
            Back to Today
          </Link>
          <Link href="/chart" className="btn btn-secondary">
            Open the live chart
          </Link>
        </div>
      </section>
    </>
  );
}
