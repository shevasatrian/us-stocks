export type MarketState = "pre" | "open" | "post" | "closed";
export type MarketEventKind = "preOpen" | "open" | "close" | "postClose";
export type HolidayKind = "closed" | "early";

const ET = "America/New_York";

// U.S. equity market holidays. Refresh annually.
// "closed": full-day close. "early": close at 13:00 ET instead of 16:00.
const US_MARKET_HOLIDAYS: Record<string, { kind: HolidayKind; name: string }> = {
  "2025-01-01": { kind: "closed", name: "New Year's Day" },
  "2025-01-20": { kind: "closed", name: "Martin Luther King Jr. Day" },
  "2025-02-17": { kind: "closed", name: "Presidents' Day" },
  "2025-04-18": { kind: "closed", name: "Good Friday" },
  "2025-05-26": { kind: "closed", name: "Memorial Day" },
  "2025-06-19": { kind: "closed", name: "Juneteenth" },
  "2025-07-03": { kind: "early", name: "Day before Independence Day" },
  "2025-07-04": { kind: "closed", name: "Independence Day" },
  "2025-09-01": { kind: "closed", name: "Labor Day" },
  "2025-11-27": { kind: "closed", name: "Thanksgiving" },
  "2025-11-28": { kind: "early", name: "Day after Thanksgiving" },
  "2025-12-24": { kind: "early", name: "Christmas Eve" },
  "2025-12-25": { kind: "closed", name: "Christmas Day" },

  "2026-01-01": { kind: "closed", name: "New Year's Day" },
  "2026-01-19": { kind: "closed", name: "Martin Luther King Jr. Day" },
  "2026-02-16": { kind: "closed", name: "Presidents' Day" },
  "2026-04-03": { kind: "closed", name: "Good Friday" },
  "2026-05-25": { kind: "closed", name: "Memorial Day" },
  "2026-06-19": { kind: "closed", name: "Juneteenth" },
  "2026-07-03": { kind: "closed", name: "Independence Day (observed)" },
  "2026-09-07": { kind: "closed", name: "Labor Day" },
  "2026-11-26": { kind: "closed", name: "Thanksgiving" },
  "2026-11-27": { kind: "early", name: "Day after Thanksgiving" },
  "2026-12-24": { kind: "early", name: "Christmas Eve" },
  "2026-12-25": { kind: "closed", name: "Christmas Day" },
};

const ET_PARTS_FMT = new Intl.DateTimeFormat("en-US", {
  timeZone: ET,
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const WEEKDAY_NUM: Record<string, number> = {
  Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6,
};

// Returns the holiday entry for the ET calendar date that `t` falls on, or null.
export function getHoliday(t: Date = new Date()): { kind: HolidayKind; name: string } | null {
  const key = etDateKey(t);
  return US_MARKET_HOLIDAYS[key] ?? null;
}

// Returns the current U.S. equity market state in ET (DST-aware, holiday-aware).
//   pre:    04:00 ≤ ET < 09:30
//   open:   09:30 ≤ ET < 16:00 (or < 13:00 on early-close days)
//   post:   close ≤ ET < 20:00
//   closed: all other times, plus Sat/Sun and full-close holidays
export function getMarketState(now: Date = new Date()): MarketState {
  const holiday = getHoliday(now);
  if (holiday?.kind === "closed") return "closed";

  const parts = ET_PARTS_FMT.formatToParts(now);
  let weekday = "Mon";
  let hour = 0;
  let minute = 0;
  for (const p of parts) {
    if (p.type === "weekday") weekday = p.value;
    else if (p.type === "hour") hour = Number(p.value);
    else if (p.type === "minute") minute = Number(p.value);
  }
  const wd = WEEKDAY_NUM[weekday] ?? 1;
  if (wd === 0 || wd === 6) return "closed";

  const closeMin = holiday?.kind === "early" ? 13 * 60 : 16 * 60;
  const t = hour * 60 + minute;
  if (t >= 4 * 60 && t < 9 * 60 + 30) return "pre";
  if (t >= 9 * 60 + 30 && t < closeMin) return "open";
  if (t >= closeMin && t < 20 * 60) return "post";
  return "closed";
}

export function isMarketOpen(now?: Date): boolean {
  return getMarketState(now) === "open";
}

// ---------------------------------------------------------------------------
// ET-anchored session helpers

const ET_DATE_FMT = new Intl.DateTimeFormat("en-CA", {
  timeZone: ET,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const ET_HOUR_FMT = new Intl.DateTimeFormat("en-US", {
  timeZone: ET,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function etDateKey(t: Date): string {
  return ET_DATE_FMT.format(t);
}

// ET calendar date for the moment `t` (returns { y, m, d }).
function etYMD(t: Date): { y: number; m: number; d: number } {
  const parts = ET_DATE_FMT.formatToParts(t);
  let y = 1970, m = 1, d = 1;
  for (const p of parts) {
    if (p.type === "year") y = Number(p.value);
    else if (p.type === "month") m = Number(p.value);
    else if (p.type === "day") d = Number(p.value);
  }
  return { y, m, d };
}

// Returns the UTC Date for a given (y, m, d, hour, minute) interpreted as ET.
// Uses an iterative offset correction (one round is sufficient because the
// ET offset only changes by ±1 hour twice a year and DST transitions don't
// straddle 09:30/16:00 events).
function etDateTimeToUtc(y: number, m: number, d: number, hh: number, mm: number): Date {
  // First guess: treat the ET components as UTC, then adjust by reading back the
  // ET hour/minute of that guess and shifting until the readback matches.
  const guess = new Date(Date.UTC(y, m - 1, d, hh, mm, 0));
  const parts = ET_HOUR_FMT.formatToParts(guess);
  let readHour = 0, readMin = 0;
  for (const p of parts) {
    if (p.type === "hour") readHour = Number(p.value);
    else if (p.type === "minute") readMin = Number(p.value);
  }
  // Normalize 24 → 0 (en-US sometimes emits 24 for midnight)
  if (readHour === 24) readHour = 0;
  const desiredMin = hh * 60 + mm;
  const readMinTotal = readHour * 60 + readMin;
  let diff = desiredMin - readMinTotal;
  // Handle day wrap (e.g. desired 22:00 reads as 02:00 next ET day → diff = +20*60
  // but the real correction is −4*60). Clamp diff to (-12*60, +12*60].
  if (diff > 12 * 60) diff -= 24 * 60;
  if (diff <= -12 * 60) diff += 24 * 60;
  return new Date(guess.getTime() + diff * 60 * 1000);
}

export type SessionBounds = {
  preOpen: Date;     // 04:00 ET
  open: Date;        // 09:30 ET
  close: Date;       // 16:00 ET, or 13:00 ET on early-close days
  postClose: Date;   // 20:00 ET — end of after-hours
  isWeekday: boolean;
  holiday: { kind: HolidayKind; name: string } | null;
};

export function getSessionBounds(now: Date = new Date()): SessionBounds {
  const { y, m, d } = etYMD(now);
  // Weekday of that ET calendar date — derived by formatting the noon-ET UTC
  // instant (safe from DST corner cases at midnight).
  const noonProbe = etDateTimeToUtc(y, m, d, 12, 0);
  const wdFmt = new Intl.DateTimeFormat("en-US", { timeZone: ET, weekday: "short" });
  const wdName = wdFmt.format(noonProbe);
  const wd = WEEKDAY_NUM[wdName] ?? 1;
  const isWeekday = wd >= 1 && wd <= 5;
  const holiday = getHoliday(noonProbe);
  const closeHour = holiday?.kind === "early" ? 13 : 16;
  return {
    preOpen: etDateTimeToUtc(y, m, d, 4, 0),
    open: etDateTimeToUtc(y, m, d, 9, 30),
    close: etDateTimeToUtc(y, m, d, closeHour, 0),
    postClose: etDateTimeToUtc(y, m, d, 20, 0),
    isWeekday,
    holiday,
  };
}

function addDays(d: Date, n: number): Date {
  return new Date(d.getTime() + n * 24 * 60 * 60 * 1000);
}

export type MarketEvent = {
  kind: MarketEventKind;
  at: Date;
  msUntil: number;
};

// Returns the next U.S. market transition after `now`, in absolute UTC time.
// Hops weekends and full-close holidays forward to the next trading day's preOpen.
// Early-close days still emit events but use the adjusted close.
export function getNextMarketEvent(now: Date = new Date()): MarketEvent {
  // Walk up to ~14 days ahead to find the next event (holiday clusters require headroom).
  for (let offset = 0; offset < 14; offset++) {
    const probe = addDays(now, offset);
    const bounds = getSessionBounds(probe);
    if (!bounds.isWeekday) continue;
    if (bounds.holiday?.kind === "closed") continue;
    const candidates: Array<[MarketEventKind, Date]> = [
      ["preOpen", bounds.preOpen],
      ["open", bounds.open],
      ["close", bounds.close],
      ["postClose", bounds.postClose],
    ];
    for (const [kind, at] of candidates) {
      if (at.getTime() > now.getTime()) {
        return { kind, at, msUntil: at.getTime() - now.getTime() };
      }
    }
  }
  // Should be unreachable, but return a sensible default.
  const fallback = addDays(now, 1);
  return { kind: "preOpen", at: fallback, msUntil: fallback.getTime() - now.getTime() };
}

// Format helpers --------------------------------------------------------------

// Returns "HH:mm" (24h) for `d` in `timeZone`.
export function formatHM(d: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

// Returns "HH:mm:ss" (24h) for `d` in `timeZone`.
export function formatHMS(d: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(d);
}

// Returns "Mon" / "Tue" / etc. for `d` in `timeZone`.
export function formatWeekday(d: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short" }).format(d);
}

// Returns the timezone abbreviation Intl chooses for `d` in `timeZone` (e.g. "EST", "EDT", "WIB", "GMT+7").
export function formatTzAbbrev(d: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    timeZoneName: "short",
  }).formatToParts(d);
  const tzName = parts.find((p) => p.type === "timeZoneName");
  return tzName?.value ?? "";
}

// YYYY-MM-DD calendar date string for `d` in `timeZone`.
function calendarDate(d: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

// Returns "" / "(next day)" / "(prev day)" depending on whether `event`
// falls on a different calendar date than `reference` in the given `timeZone`.
export function dayOffset(
  event: Date,
  reference: Date,
  timeZone: string,
): "" | "next day" | "prev day" {
  const e = calendarDate(event, timeZone);
  const r = calendarDate(reference, timeZone);
  if (e === r) return "";
  return e > r ? "next day" : "prev day";
}

// Human-friendly countdown like "1h 37m", "12m", "8h 2m".
export function formatCountdown(ms: number): string {
  if (ms <= 0) return "now";
  const totalMin = Math.floor(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}
