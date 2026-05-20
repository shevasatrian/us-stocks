import { describe, it, expect } from "vitest";
import {
  getMarketState,
  getNextMarketEvent,
  getSessionBounds,
  getHoliday,
} from "./state";

// Helper: build a Date at a specific UTC instant.
const utc = (iso: string) => new Date(iso);

describe("getMarketState", () => {
  it("Saturday/Sunday → closed regardless of hour", () => {
    expect(getMarketState(utc("2026-05-23T14:30:00Z"))).toBe("closed"); // Saturday
    expect(getMarketState(utc("2026-05-24T14:30:00Z"))).toBe("closed"); // Sunday
  });

  it("weekday 14:30 UTC → 09:30 EDT → open", () => {
    expect(getMarketState(utc("2026-05-20T14:30:00Z"))).toBe("open");
  });

  it("weekday 19:59 UTC → 15:59 EDT → still open", () => {
    expect(getMarketState(utc("2026-05-20T19:59:00Z"))).toBe("open");
  });

  it("weekday 20:00 UTC → 16:00 EDT → post-market", () => {
    expect(getMarketState(utc("2026-05-20T20:00:00Z"))).toBe("post");
  });

  it("Christmas Day → closed even on a Thursday", () => {
    // 2025-12-25 is a Thursday — would normally be a trading day.
    expect(getMarketState(utc("2025-12-25T14:30:00Z"))).toBe("closed");
    expect(getHoliday(utc("2025-12-25T14:30:00Z"))?.name).toBe("Christmas Day");
  });

  it("early-close day: Black Friday 2025-11-28 closes at 13:00 ET, not 16:00", () => {
    // 17:59 UTC = 12:59 EST → still open (early close at 13:00 EST)
    expect(getMarketState(utc("2025-11-28T17:59:00Z"))).toBe("open");
    // 18:00 UTC = 13:00 EST → post-market on this early-close day
    expect(getMarketState(utc("2025-11-28T18:00:00Z"))).toBe("post");
  });
});

describe("getNextMarketEvent", () => {
  it("on Saturday → next event is Monday's pre-open (when Monday isn't a holiday)", () => {
    // 2026-05-30 is Saturday; Monday 2026-06-01 is not a U.S. market holiday.
    const sat = utc("2026-05-30T14:30:00Z");
    const evt = getNextMarketEvent(sat);
    expect(evt.kind).toBe("preOpen");
    const monday = new Date(evt.at);
    expect(monday.getUTCDay()).toBe(1);
    expect(monday.getUTCHours()).toBe(8); // 04:00 EDT = 08:00 UTC
  });

  it("walks past full-close holidays", () => {
    // Day before Christmas (12/24/2025 early close): after post-close on 12/24,
    // the next event should NOT be 12/25 (Christmas, full close) — it skips to 12/26.
    const dec24Late = utc("2025-12-25T01:30:00Z"); // 20:30 EST on 12/24
    const evt = getNextMarketEvent(dec24Late);
    expect(evt.kind).toBe("preOpen");
    const nextDate = new Date(evt.at);
    // Christmas (12/25) is skipped; next pre-open is 12/26 09:00 UTC (04:00 EST)
    const etDate = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/New_York",
      year: "numeric", month: "2-digit", day: "2-digit",
    }).format(nextDate);
    expect(etDate).toBe("2025-12-26");
  });

  it("during open session → next event is today's close", () => {
    const open = utc("2026-05-20T15:00:00Z"); // ~11:00 EDT, mid-session
    const evt = getNextMarketEvent(open);
    expect(evt.kind).toBe("close");
  });
});

describe("getSessionBounds", () => {
  it("normal weekday: close at 16:00 ET", () => {
    const b = getSessionBounds(utc("2026-05-20T14:30:00Z"));
    expect(b.isWeekday).toBe(true);
    expect(b.holiday).toBeNull();
    // 16:00 EDT = 20:00 UTC
    expect(b.close.getUTCHours()).toBe(20);
  });

  it("early-close day: close at 13:00 ET", () => {
    const b = getSessionBounds(utc("2025-11-28T14:30:00Z")); // Day after Thanksgiving
    expect(b.holiday?.kind).toBe("early");
    // 13:00 EST = 18:00 UTC
    expect(b.close.getUTCHours()).toBe(18);
  });
});

describe("DST handling", () => {
  it("09:30 ET maps to different UTC moments on EST vs EDT side of DST", () => {
    // March 8, 2026 → DST starts in U.S. So:
    // 2026-03-06 (Fri, EST) 09:30 ET = 14:30 UTC
    // 2026-03-09 (Mon, EDT) 09:30 ET = 13:30 UTC
    const friBounds = getSessionBounds(utc("2026-03-06T15:00:00Z"));
    const monBounds = getSessionBounds(utc("2026-03-09T14:00:00Z"));
    expect(friBounds.open.getUTCHours()).toBe(14);
    expect(monBounds.open.getUTCHours()).toBe(13);
  });
});
