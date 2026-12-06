/**
 * Offline world-time engine.
 *
 * The bar's JerryScript runtime has no `Intl` and no IANA time-zone database, so offsets are
 * computed from a small table of rules: a fixed standard offset plus, where it applies, a
 * daylight-saving rule expressed as "the nth <weekday> of <month> at <hour> local standard time".
 *
 * Expressing transitions in *local standard* time keeps the rule uniform for both hemispheres:
 *   - spring forward happens at the standard reading (02:00 standard becomes 03:00 daylight)
 *   - fall back happens at the standard reading too (03:00 daylight is 02:00 standard)
 * so Sydney is "first Sunday of Oct / first Sunday of Apr, both at 02:00", and the US is
 * "second Sunday of Mar at 02:00 / first Sunday of Nov at 01:00".
 */

/** `week: 5` means "the last such weekday of the month". */
export interface DstRule {
  startMonth: number;
  startWeek: number;
  endMonth: number;
  endWeek: number;
  /** Hour of the spring change, read on a clock set to local standard time. */
  hourStd: number;
  /**
   * Hour of the autumn change in local standard time, when it differs from `hourStd`.
   * Falling back is quoted in daylight time ("at 02:00 daylight"), which is one hour
   * earlier on a standard clock — hence the US ends at 01:00 standard.
   */
  endHourStd?: number;
  /** Minutes added to the standard offset while daylight time is in effect. */
  save: number;
}

export interface City {
  /** 3-letter code shown on the front screen. */
  code: string;
  /** Full name shown in settings. */
  name: string;
  /** IANA zone, used only by the test suite to cross-check the rules. */
  iana: string;
  /** Standard offset from UTC, in minutes. */
  std: number;
  /** Key into SPRITES: the landmark drawn under the city's code on the front screen. */
  art: string;
  dst?: DstRule;
  /**
   * ISO date from which the rule above is valid. Only zones whose civil rule changed
   * recently need it; the test suite skips timestamps before it.
   */
  validFrom?: string;
}

/** European Union / UK: the last Sundays of March and October, all at 01:00 UTC. */
function euRule(stdHours: number): DstRule {
  return {
    startMonth: 3,
    startWeek: 5,
    endMonth: 10,
    endWeek: 5,
    hourStd: 1 + stdHours,
    save: 60,
  };
}

/** United States / Canada: second Sunday of March, first Sunday of November. */
const US_RULE: DstRule = {
  startMonth: 3,
  startWeek: 2,
  endMonth: 11,
  endWeek: 1,
  hourStd: 2,
  endHourStd: 1,
  save: 60,
};

/** Australia (Sydney, Melbourne): first Sunday of October to first Sunday of April. */
const AU_RULE: DstRule = {
  startMonth: 10,
  startWeek: 1,
  endMonth: 4,
  endWeek: 1,
  hourStd: 2,
  save: 60,
};

export const CITIES: City[] = [
  { code: "UTC", art: "globe", name: "UTC", iana: "Etc/UTC", std: 0 },
  { code: "LON", art: "bigben", name: "London", iana: "Europe/London", std: 0, dst: euRule(0) },
  { code: "PAR", art: "eiffel", name: "Paris", iana: "Europe/Paris", std: 60, dst: euRule(1) },
  { code: "BER", art: "spire", name: "Berlin", iana: "Europe/Berlin", std: 60, dst: euRule(1) },
  { code: "MAD", art: "church", name: "Madrid", iana: "Europe/Madrid", std: 60, dst: euRule(1) },
  { code: "ROM", art: "dome", name: "Rome", iana: "Europe/Rome", std: 60, dst: euRule(1) },
  { code: "ATH", art: "columns", name: "Athens", iana: "Europe/Athens", std: 120, dst: euRule(2) },
  { code: "HEL", art: "church", name: "Helsinki", iana: "Europe/Helsinki", std: 120, dst: euRule(2) },
  { code: "MSK", art: "onion", name: "Moscow", iana: "Europe/Moscow", std: 180 },
  { code: "DXB", art: "spire", name: "Dubai", iana: "Asia/Dubai", std: 240 },
  { code: "MUM", art: "gateway", name: "Mumbai", iana: "Asia/Kolkata", std: 330 },
  { code: "KTM", art: "mountain", name: "Kathmandu", iana: "Asia/Kathmandu", std: 345 },
  { code: "BKK", art: "pagoda", name: "Bangkok", iana: "Asia/Bangkok", std: 420 },
  { code: "SIN", art: "tree", name: "Singapore", iana: "Asia/Singapore", std: 480 },
  { code: "SHA", art: "spire", name: "Shanghai", iana: "Asia/Shanghai", std: 480 },
  { code: "PER", art: "sail", name: "Perth", iana: "Australia/Perth", std: 480 },
  { code: "TYO", art: "eiffel", name: "Tokyo", iana: "Asia/Tokyo", std: 540 },
  { code: "SEL", art: "mountain", name: "Seoul", iana: "Asia/Seoul", std: 540 },
  { code: "SYD", art: "opera", name: "Sydney", iana: "Australia/Sydney", std: 600, dst: AU_RULE },
  { code: "MEL", art: "skyline", name: "Melbourne", iana: "Australia/Melbourne", std: 600, dst: AU_RULE },
  { code: "AKL", art: "sail", name: "Auckland", iana: "Pacific/Auckland", std: 720, dst: { startMonth: 9, startWeek: 5, endMonth: 4, endWeek: 1, hourStd: 2, save: 60 } },
  { code: "HNL", art: "palm", name: "Honolulu", iana: "Pacific/Honolulu", std: -600 },
  { code: "ANC", art: "mountain", name: "Anchorage", iana: "America/Anchorage", std: -540, dst: { ...US_RULE } },
  { code: "LAX", art: "palm", name: "Los Angeles", iana: "America/Los_Angeles", std: -480, dst: US_RULE },
  // British Columbia moved to permanent UTC-7 after the 2026-03-08 spring forward (tzdata 2026b).
  { code: "VAN", art: "mountain", name: "Vancouver", iana: "America/Vancouver", std: -420, validFrom: "2026-11-01" },
  { code: "CHI", art: "skyline", name: "Chicago", iana: "America/Chicago", std: -360, dst: US_RULE },
  { code: "MEX", art: "pyramid", name: "Mexico City", iana: "America/Mexico_City", std: -360 },
  { code: "NYC", art: "skyline", name: "New York", iana: "America/New_York", std: -300, dst: US_RULE },
  { code: "TOR", art: "spire", name: "Toronto", iana: "America/Toronto", std: -300, dst: US_RULE },
  { code: "SAO", art: "skyline", name: "Sao Paulo", iana: "America/Sao_Paulo", std: -180 },
];

const MIN = 60000;
const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function daysInMonth(year: number, month: number): number {
  if (month === 2 && (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0))) return 29;
  return DAYS_IN_MONTH[month - 1];
}

/**
 * UTC milliseconds of the `week`-th `dow` (0 = Sunday) of `month` at `hour`,
 * before the zone offset is applied.
 */
function nthWeekdayUtc(year: number, month: number, week: number, dow: number, hour: number): number {
  const first = Date.UTC(year, month - 1, 1);
  const firstDow = new Date(first).getUTCDay();
  let day = 1 + ((dow - firstDow + 7) % 7);
  if (week >= 5) {
    const last = daysInMonth(year, month);
    const lastDow = new Date(Date.UTC(year, month - 1, last)).getUTCDay();
    day = last - ((lastDow - dow + 7) % 7);
  } else {
    day += (week - 1) * 7;
  }
  return Date.UTC(year, month - 1, day, hour);
}

/** UTC milliseconds at which daylight time starts (or ends) in `year`. */
function transitionUtc(city: City, year: number, which: "start" | "end"): number {
  const rule = city.dst as DstRule;
  const month = which === "start" ? rule.startMonth : rule.endMonth;
  const week = which === "start" ? rule.startWeek : rule.endWeek;
  const hour = which === "start" ? rule.hourStd : (rule.endHourStd ?? rule.hourStd);
  // The rule reads a wall clock set to standard time, so subtract the standard offset.
  return nthWeekdayUtc(year, month, week, 0, hour) - city.std * MIN;
}

/** Total offset from UTC, in minutes, at the given UTC instant. */
export function offsetAt(city: City, utcMs: number): number {
  if (!city.dst) return city.std;
  // The year is taken from the local standard calendar, which keeps the pair of
  // transitions in one bucket for both hemispheres.
  const year = new Date(utcMs + city.std * MIN).getUTCFullYear();
  const start = transitionUtc(city, year, "start");
  const end = transitionUtc(city, year, "end");
  const daylight = start < end ? utcMs >= start && utcMs < end : !(utcMs >= end && utcMs < start);
  return city.std + (daylight ? city.dst.save : 0);
}

/** Wall-clock parts of `utcMs` in the city's zone. */
export interface LocalParts {
  hour: number;
  minute: number;
  day: number;
  month: number;
  weekday: number;
  /** Days ahead (-1) or behind (+1) of the reference instant's own date. */
  dateShift: number;
}

export function localParts(utcMs: number, offsetMin: number): LocalParts {
  const d = new Date(utcMs + offsetMin * MIN);
  return {
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    day: d.getUTCDate(),
    month: d.getUTCMonth() + 1,
    weekday: d.getUTCDay(),
    dateShift: 0,
  };
}

/** `+5:30` / `-8` style label for an offset. */
export function offsetLabel(offsetMin: number): string {
  if (offsetMin === 0) return "0";
  const sign = offsetMin < 0 ? "-" : "+";
  const abs = Math.abs(offsetMin);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return m === 0 ? `${sign}${h}` : `${sign}${h}:${m < 10 ? "0" : ""}${m}`;
}

const WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
export const weekdayLabel = (index: number): string => WEEKDAYS[index] ?? "";
