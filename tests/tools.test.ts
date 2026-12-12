import { describe, expect, it } from "vitest";
import { GLOSSARY } from "@/lib/glossary";
import { edge, liquidationPrice, positionSize } from "@/lib/tools/calc";

describe("position size", () => {
  it("sizes a trade so the stop costs exactly the planned risk", () => {
    const r = positionSize(10_000, 1, 46_650, 46_950)!;
    expect(r.riskUsd).toBe(100);
    expect(r.distance).toBe(300);
    expect(r.size).toBeCloseTo(0.3333, 4);
    expect(r.size * r.distance).toBeCloseTo(100);
    expect(r.notional).toBeCloseTo(15_550, 0);
    expect(r.leverage).toBeCloseTo(1.555, 2);
  });
  it("works the same for a stop below the entry", () => {
    expect(positionSize(10_000, 1, 46_650, 46_350)!.size).toBeCloseTo(0.3333, 4);
  });
  it("refuses a stop equal to the entry and other nonsense", () => {
    expect(positionSize(10_000, 1, 100, 100)).toBeNull();
    expect(positionSize(0, 1, 100, 99)).toBeNull();
    expect(positionSize(10_000, NaN, 100, 99)).toBeNull();
  });
});

describe("liquidation price", () => {
  it("puts a 10× short about 9.5% above the entry", () => {
    const r = liquidationPrice(46_650, 10, "short")!;
    expect(r.move).toBeCloseTo(0.095);
    expect(r.price).toBeCloseTo(51_081.75, 2);
  });
  it("puts a 10× long the same distance below", () => {
    expect(liquidationPrice(46_650, 10, "long")!.price).toBeCloseTo(42_218.25, 2);
  });
  it("gets closer as leverage rises", () => {
    expect(liquidationPrice(100, 25, "long")!.move).toBeLessThan(liquidationPrice(100, 5, "long")!.move);
  });
});

describe("edge", () => {
  it("matches the playbook example: 46% wins at 2.1R is +0.43R", () => {
    expect(edge(46, 2.1)!.perTrade).toBeCloseTo(0.426, 3);
  });
  it("is zero at the break-even win rate", () => {
    const be = edge(50, 2)!.breakEven;
    expect(be).toBeCloseTo(1 / 3);
    expect(edge(be * 100, 2)!.perTrade).toBeCloseTo(0);
  });
  it("is negative when wins are too rare", () => {
    expect(edge(30, 1.5)!.perTrade).toBeLessThan(0);
  });
});

describe("glossary", () => {
  it("is alphabetical with no duplicate terms", () => {
    const terms = GLOSSARY.map((t) => t.term);
    expect(new Set(terms).size).toBe(terms.length);
    expect(terms).toEqual([...terms].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" })));
  });
});
