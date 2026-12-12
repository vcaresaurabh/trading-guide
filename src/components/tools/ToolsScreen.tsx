"use client";

import { useMemo, useState, type ReactNode } from "react";
import { PageHeader } from "@/components/ui/bits";
import { GLOSSARY } from "@/lib/glossary";
import { edge, liquidationPrice, positionSize } from "@/lib/tools/calc";

const num = (v: string) => Number(v.replace(/,/g, "").trim() || NaN);
const money = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;
const DASH = "—";

export function ToolsScreen() {
  return (
    <>
      <PageHeader title="Tools and glossary" subtitle="Three calculators for the maths you should never do by feel, and every trading word explained in one line." />
      <div className="grid gap-6 [grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr))]">
        <PositionSizeCard />
        <LiquidationCard />
        <EdgeCard />
      </div>
      <Glossary />
    </>
  );
}

function Field({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label htmlFor={id} className="flex flex-col gap-1 text-[12.5px] font-semibold text-body">
      {label}
      <input
        id={id}
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="num min-h-11 w-full rounded-[10px] border border-[#D5D1E6] bg-card px-3 text-[15px] font-semibold text-ink"
      />
    </label>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="num flex justify-between gap-2 text-[13.5px] text-[#2B2748]">
      <span>{label}</span>
      <strong>{children}</strong>
    </div>
  );
}

function CardShell({ title, subtitle, note, children }: { title: string; subtitle: string; note: string; children: ReactNode }) {
  return (
    <section className="card flex flex-col gap-3">
      <div>
        <h2 className="font-display text-lg font-bold">{title}</h2>
        <div className="text-[13px] text-body">{subtitle}</div>
      </div>
      {children}
      <div className="mt-auto text-[13px] text-body">{note}</div>
    </section>
  );
}

function PositionSizeCard() {
  const [account, setAccount] = useState("10000");
  const [risk, setRisk] = useState("1");
  const [entry, setEntry] = useState("46650");
  const [stop, setStop] = useState("46950");
  const r = positionSize(num(account), num(risk), num(entry), num(stop));
  return (
    <CardShell title="Position size" subtitle="How much to buy or sell so that a loss costs exactly what you planned." note="The rule: position size = money at risk ÷ distance to the stop.">
      <div className="grid grid-cols-2 gap-2.5">
        <Field id="ps-account" label="Account, in $" value={account} onChange={setAccount} />
        <Field id="ps-risk" label="Risk, in %" value={risk} onChange={setRisk} />
        <Field id="ps-entry" label="Entry price" value={entry} onChange={setEntry} />
        <Field id="ps-stop" label="Stop-loss price" value={stop} onChange={setStop} />
      </div>
      <div className="flex flex-col gap-1.5 rounded-xl bg-accent-tint p-3.5" aria-live="polite">
        <span className="label !text-accent-deep">Position size</span>
        <strong className="num font-display text-[26px] text-accent-deep">{r ? `${r.size.toFixed(4)} coins` : DASH}</strong>
        <Row label="You risk">{r ? money(r.riskUsd) : DASH}</Row>
        <Row label="Distance to the stop">{r ? `${money(r.distance)} · ${(r.distancePct * 100).toFixed(2)}%` : DASH}</Row>
        <Row label="Position is worth">{r ? `${money(r.notional)} · ${r.leverage.toFixed(1)}× leverage` : DASH}</Row>
      </div>
      {!r && <p className="text-[13px] text-down-deep">Enter four positive numbers, with the stop-loss different from the entry.</p>}
    </CardShell>
  );
}

const LEVERAGES = [2, 5, 10, 25];

function LiquidationCard() {
  const [entry, setEntry] = useState("46650");
  const [lev, setLev] = useState(10);
  const [side, setSide] = useState<"long" | "short">("short");
  const r = liquidationPrice(num(entry), lev, side);
  return (
    <CardShell
      title="Liquidation price"
      subtitle="The price where the exchange closes your trade and keeps your margin."
      note="An estimate for isolated margin with a 0.5% maintenance rate. Your stop-loss must always sit closer than this price."
    >
      <Field id="lq-entry" label="Entry price" value={entry} onChange={setEntry} />
      <div>
        <div className="mb-1 text-[12.5px] font-semibold text-body">Leverage</div>
        <div role="group" aria-label="Leverage" className="flex gap-1.5">
          {LEVERAGES.map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={l === lev}
              onClick={() => setLev(l)}
              className={`min-h-11 flex-1 cursor-pointer rounded-[10px] border border-[#D5D1E6] text-sm font-semibold ${l === lev ? "bg-accent text-white" : "bg-card text-body"}`}
            >
              {l}×
            </button>
          ))}
        </div>
      </div>
      <div role="group" aria-label="Direction" className="flex gap-1 rounded-xl bg-page p-1">
        <button type="button" aria-pressed={side === "long"} onClick={() => setSide("long")} className={`min-h-10 flex-1 cursor-pointer rounded-[9px] text-sm font-semibold ${side === "long" ? "bg-up text-white" : "text-body"}`}>
          Buy
        </button>
        <button type="button" aria-pressed={side === "short"} onClick={() => setSide("short")} className={`min-h-10 flex-1 cursor-pointer rounded-[9px] text-sm font-semibold ${side === "short" ? "bg-down text-white" : "text-body"}`}>
          Sell
        </button>
      </div>
      <div className="flex flex-col gap-1.5 rounded-xl bg-down-tint p-3.5" aria-live="polite">
        <span className="label !text-down-deep">Liquidation at about</span>
        <strong className="num font-display text-[26px] text-down-deep">{r ? Math.round(r.price).toLocaleString("en-US") : DASH}</strong>
        <div className="num flex justify-between gap-2 text-[13.5px] text-[#4A2630]">
          <span>Price only has to move</span>
          <strong>{r ? `${(r.move * 100).toFixed(1)}% against you` : DASH}</strong>
        </div>
      </div>
    </CardShell>
  );
}

function EdgeCard() {
  const [wr, setWr] = useState("46");
  const [rr, setRr] = useState("2");
  const r = edge(num(wr), num(rr));
  const good = !r || r.perTrade >= 0;
  const signed = (v: number, digits: number) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(digits)}R`;
  return (
    <CardShell title="Does this strategy pay?" subtitle="Win rate and win size together decide it. Neither number means much alone." note="R is the amount you risk on one trade. A loss is always 1R.">
      <div className="grid grid-cols-2 gap-2.5">
        <Field id="ed-wr" label="Win rate, in %" value={wr} onChange={setWr} />
        <Field id="ed-rr" label="Average win, in R" value={rr} onChange={setRr} />
      </div>
      <div className={`flex flex-col gap-1.5 rounded-xl p-3.5 ${good ? "bg-up-tint" : "bg-down-tint"}`} aria-live="polite">
        <span className="label !text-[#2B2748]">Edge per trade</span>
        <strong className={`num font-display text-[26px] ${good ? "text-up-deep" : "text-down-deep"}`}>{r ? signed(r.perTrade, 2) : DASH}</strong>
        <Row label="Over 100 trades">{r ? signed(r.per100, 0) : DASH}</Row>
        <Row label="Win rate needed to break even">{r ? `${(r.breakEven * 100).toFixed(1)}%` : DASH}</Row>
      </div>
      {!r && <p className="text-[13px] text-down-deep">Win rate must be between 0 and 100, and the average win above 0.</p>}
    </CardShell>
  );
}

function Glossary() {
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? GLOSSARY.filter((t) => t.term.toLowerCase().includes(q) || t.meaning.toLowerCase().includes(q)) : GLOSSARY;
  }, [query]);
  return (
    <section className="card flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold">Glossary</h2>
          <div className="text-[13px] text-body">
            {shown.length} of {GLOSSARY.length} terms used in the portal.
          </div>
        </div>
        <div className="min-w-[220px] flex-[0_1_320px]">
          <label htmlFor="glossary-search" className="sr-only">
            Search the glossary
          </label>
          <input
            id="glossary-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a word, for example funding"
            className="min-h-11 w-full rounded-[10px] border border-[#D5D1E6] bg-card px-3 text-[15px] text-ink"
          />
        </div>
      </div>
      {shown.length === 0 ? (
        <p className="text-[13.5px] text-body">No term matches &quot;{query}&quot;. Try a shorter word.</p>
      ) : (
        <dl className="grid gap-x-7 gap-y-3.5 text-[13.5px] [grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))]">
          {shown.map((t) => (
            <div key={t.term}>
              <dt className="font-semibold">{t.term}</dt>
              <dd className="text-body">{t.meaning}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
