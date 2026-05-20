import { describe, it, expect } from "vitest";
import { buildSwingPlan, buildDayPlan } from "./plan";
import { computeIndicators } from "@/lib/indicators/compute";
import { syntheticCandles } from "@/lib/__fixtures__/candles";

describe("buildSwingPlan", () => {
  it("stop is the tighter of (swing low, entry − 1.5×ATR)", () => {
    const candles = syntheticCandles({ count: 80, driftPerBar: 0.5, noise: 0.5 });
    const ind = computeIndicators(candles);
    const plan = buildSwingPlan(candles, ind);
    const entry = plan.entry.price;
    const swingLow = Math.min(...candles.slice(-10).map((c) => c.low));
    const atrStop = entry - ind.atr14 * 1.5;
    expect(plan.stop.price).toBeCloseTo(Math.max(swingLow, atrStop), 2);
  });

  it("targets reflect R-multiple math (T1 ≈ 1.5R, T2 ≈ 3R)", () => {
    const candles = syntheticCandles({ count: 80, driftPerBar: 0.5 });
    const ind = computeIndicators(candles);
    const plan = buildSwingPlan(candles, ind);
    const risk = plan.entry.price - plan.stop.price;
    expect(risk).toBeGreaterThan(0);
    expect(plan.targets.t1 - plan.entry.price).toBeCloseTo(risk * 1.5, 1);
    expect(plan.targets.t2 - plan.entry.price).toBeCloseTo(risk * 3, 1);
  });

  it("duration is 15 days when ADX ≥ 40", () => {
    const candles = syntheticCandles({ count: 100, driftPerBar: 2 }); // very strong drift
    const ind = computeIndicators(candles);
    // Force ADX so the test is deterministic regardless of synthetic noise
    const plan = buildSwingPlan(candles, { ...ind, adx14: 42 });
    expect(plan.expectedDurationDays).toBe(15);
    expect(plan.expectedDurationLabel).toMatch(/2-3 weeks/);
  });

  it("duration is 10 / 5 / 3 at ADX thresholds 30 / 20 / weak", () => {
    const candles = syntheticCandles({ count: 80 });
    const ind = computeIndicators(candles);
    expect(buildSwingPlan(candles, { ...ind, adx14: 30 }).expectedDurationDays).toBe(10);
    expect(buildSwingPlan(candles, { ...ind, adx14: 20 }).expectedDurationDays).toBe(5);
    expect(buildSwingPlan(candles, { ...ind, adx14: 10 }).expectedDurationDays).toBe(3);
  });
});

describe("buildDayPlan", () => {
  it("stop is VWAP*0.997 when ORL not provided or below it", () => {
    const plan = buildDayPlan(100, 99.5, 102, null);
    // VWAP stop = 99.5 * 0.997 = 99.2015
    expect(plan.stop.price).toBeCloseTo(99.2, 1);
    expect(plan.stop.basis).toBe("vwap");
  });

  it("stop uses ORL when ORL is between VWAP and entry", () => {
    // VWAP 99.5 → vwapStop 99.2; ORL 99.4 is tighter → use ORL.
    const plan = buildDayPlan(100, 99.5, 102, 99.4);
    expect(plan.stop.price).toBeCloseTo(99.4, 2);
    expect(plan.stop.basis).toBe("swing_low");
  });

  it("targets t1/t2/t3 are 1R/2R/3R", () => {
    const plan = buildDayPlan(100, 99.5, 102, null);
    const risk = plan.entry.price - plan.stop.price;
    expect(plan.targets.t1 - plan.entry.price).toBeCloseTo(risk * 1, 2);
    expect(plan.targets.t2 - plan.entry.price).toBeCloseTo(risk * 2, 2);
    expect(plan.targets.t3 - plan.entry.price).toBeCloseTo(risk * 3, 2);
  });

  it("day plan duration = 0 (intraday)", () => {
    const plan = buildDayPlan(100, 99.5, 102, null);
    expect(plan.expectedDurationDays).toBe(0);
    expect(plan.expectedDurationLabel).toBe("intraday");
  });

  it("entry.type = breakout when current price > ORH", () => {
    const plan = buildDayPlan(102.5, 100, 102, 99);
    expect(plan.entry.type).toBe("breakout");
  });

  it("entry.type = pullback when current price ≤ ORH", () => {
    const plan = buildDayPlan(101.5, 100, 102, 99);
    expect(plan.entry.type).toBe("pullback");
  });
});
