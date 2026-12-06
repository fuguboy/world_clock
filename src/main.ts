import { device } from "@shared/device";
import manifest from "./appmeta/manifest.json";
import { CITIES, localParts, offsetAt, offsetLabel, weekdayLabel, type City } from "@shared/tz";
import { loadValues, type SettingsValues } from "@shared/settings";
import { toXpm } from "@shared/sprites";

/** The name the app draws under; the device clears elements by this id. */
const APP = manifest.id;

const WHITE = "#FFFFFFFF";
const DIM = "#FFFFFF80";
const FAINT = "#FFFFFF3D";
const OFF_WHITE = "#FFFFFF1A";

/** Front screen is 72x16; the back screen is 160x80. */
const FRONT_W = 72;
const BACK_W = 160;
const BACK_H = 80;
const ROW_H = BACK_H / 4;

/**
 * The 24-hour strip on each row of the back screen. It stops short of the right edge so
 * it never fights the firmware's own status column when both are on screen.
 */
const BAND_X = 62;
const BAND_W = 76;

/**
 * Draw priority. 50 is the polite default: it wins over the built-in apps (10) but
 * leaves an active BUSY/CUSTOM work session (90) alone. Bump to 95 while developing to
 * take the screen from a running session.
 */
const PRIORITY = 50;

type Element = Record<string, unknown>;

interface AppState {
  cities: City[];
  home: City;
  index: number;
  use24: boolean;
  backBig: boolean;
}

const DEFAULT_CODES = ["SYD", "LON", "NYC", "TYO"];

function cityByCode(code: string, fallback: City): City {
  return CITIES.find((c) => c.code === code) ?? fallback;
}

function applySettings(state: AppState, values: SettingsValues | null): void {
  if (!values) return;
  const pick = (key: string, fallback: City): City =>
    cityByCode(String(values[key] ?? fallback.code), fallback);

  const byCode = (code: string): City => cityByCode(code, CITIES[0]);
  state.cities = [
    pick("city_1", byCode(DEFAULT_CODES[0])),
    pick("city_2", byCode(DEFAULT_CODES[1])),
    pick("city_3", byCode(DEFAULT_CODES[2])),
    pick("city_4", byCode("TYO")),
  ];
  state.home = pick("home", byCode("SYD"));
  if (typeof values.use_24h === "boolean") state.use24 = values.use_24h;
}

/** Offset of a city from the home city, in minutes. */
function offsetFromHome(city: City, home: City, now: number): number {
  return offsetAt(city, now) - offsetAt(home, now);
}

/** `+1` / `-1` when the city is on a different calendar day than home. */
function dateShift(city: City, home: City, now: number): string {
  const a = localParts(now, offsetAt(city, now));
  const b = localParts(now, offsetAt(home, now));
  const diff = a.day - b.day;
  if (diff === 0) return "";
  if (Math.abs(diff) === 1) return diff > 0 ? "+1" : "-1";
  return weekdayLabel(a.weekday);
}

function formatTime(hour: number, minute: number, use24: boolean): { text: string; ampm: string } {
  const mm = minute < 10 ? `0${minute}` : String(minute);
  if (use24) return { text: `${hour < 10 ? "0" : ""}${hour}:${mm}`, ampm: "" };
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return { text: `${h12}:${mm}`, ampm: hour < 12 ? "AM" : "PM" };
}

/**
 * Front screen: the selected city, big. The code and the date-shift marker sit in the
 * left gutter, the AM/PM marker and the offset from home in the right gutter, so the
 * time itself keeps the middle of the strip.
 */
function frontFrame(state: AppState, now: number): Element[] {
  const city = state.cities[state.index];
  const parts = localParts(now, offsetAt(city, now));
  const time = formatTime(parts.hour, parts.minute, state.use24);
  const shift = dateShift(city, state.home, now);
  const diff = offsetFromHome(city, state.home, now);
  const diffLabel = diff === 0 ? "HOME" : offsetLabel(diff);

  const out: Element[] = [
    {
      id: "f_time", type: "text", display: "front", font: "extra_large",
      x: FRONT_W / 2, y: 6, align: "center", text: time.text, color: WHITE,
    },
    {
      id: "f_code", type: "text", display: "front", font: "tiny",
      x: 0, y: 2, align: "mid_left", text: city.code, color: DIM,
    },
    {
      id: "f_art", type: "xpmbitmap", display: "front",
      x: 0, y: 7, align: "top_left", data: toXpm(city.art),
    },
    {
      id: "f_diff", type: "text", display: "front", font: "tiny",
      x: FRONT_W - 1, y: 3, align: "mid_right", text: diffLabel, color: DIM,
    },
  ];

  if (time.ampm) {
    out.push({
      id: "f_ampm", type: "text", display: "front", font: "tiny",
      x: FRONT_W - 1, y: 11, align: "mid_right", text: time.ampm, color: FAINT,
    });
  }
  if (shift) {
    out.push({
      id: "f_shift", type: "text", display: "front", font: "tiny",
      x: 11, y: 11, align: "mid_left", text: shift, color: FAINT,
    });
  }
  return out;
}

/** One row of the back-screen overview: code, weekday, time and a bar for the day so far. */
function backRow(city: City, now: number, row: number, selected: boolean, state: AppState): Element[] {
  const offset = offsetAt(city, now);
  const parts = localParts(now, offset);
  const time = formatTime(parts.hour, parts.minute, true);
  const top = row * ROW_H;
  const mid = top + 8;
  const color = selected ? WHITE : DIM;
  const progress = (parts.hour + parts.minute / 60) / 24;
  const fill = Math.max(1, Math.round(BAND_W * progress));

  const homeParts = localParts(now, offsetAt(state.home, now));
  const shift = parts.day === homeParts.day ? "" : parts.day > homeParts.day ? "+1" : "-1";
  return [
    {
      id: `b_code_${row}`, type: "text", display: "back", font: "small",
      x: 1, y: mid, align: "mid_left", text: city.code, color,
    },
    ...(shift
      ? [{ id: `b_shift_${row}`, type: "text", display: "back", font: "tiny",
           x: 17, y: mid, align: "mid_left", text: shift, color: FAINT } as Element]
      : []),
    {
      id: `b_time_${row}`, type: "text", display: "back", font: "bold",
      x: 56, y: mid, align: "mid_right", text: time.text, color,
    },
    {
      id: `b_track_${row}`, type: "rectangle", display: "back",
      x: BAND_X, y: top + 13, width: BAND_W, height: 5, radius: 1,
      fill: "solid", fill_colors: [OFF_WHITE], border_width: 0,
    },
    {
      id: `b_fill_${row}`, type: "rectangle", display: "back",
      x: BAND_X, y: top + 13, width: fill, height: 5, radius: 1,
      fill: "solid", fill_colors: [selected ? WHITE : FAINT], border_width: 0,
    },
  ];
}

/** Back screen, overview: all four cities, each with how far through its day it is. */
function backOverviewFrame(state: AppState, now: number): Element[] {
  const out: Element[] = [];
  state.cities.forEach((city, i) => out.push(...backRow(city, now, i, i === state.index, state)));
  return out;
}

/** Back screen, single city: one huge clock for the room. */
function backBigFrame(state: AppState, now: number): Element[] {
  const city = state.cities[state.index];
  const parts = localParts(now, offsetAt(city, now));
  const time = formatTime(parts.hour, parts.minute, state.use24);
  const out: Element[] = [
    {
      id: "b_big_time", type: "text", display: "back", font: "extra_large",
      x: BACK_W / 2, y: 40, align: "center", text: time.text, color: WHITE,
    },
    {
      id: "b_big_code", type: "text", display: "back", font: "small",
      x: 6, y: 12, align: "top_left", text: city.code, color: DIM,
    },
    {
      id: "b_big_day", type: "text", display: "back", font: "tiny",
      x: BACK_W - 6, y: 12, align: "top_right",
      text: `${weekdayLabel(parts.weekday)} ${parts.day}`, color: FAINT,
    },
  ];
  if (time.ampm) {
    out.push({
      id: "b_big_ampm", type: "text", display: "back", font: "small",
      x: BACK_W / 2, y: 62, align: "center", text: time.ampm, color: DIM,
    });
  }
  return out;
}

let inFlight = false;
/** Ids currently on screen, so a redraw can retire the ones it no longer draws. */
let drawn: string[] = [];

/** Push one frame to both screens. Only one display request is ever in flight. */
async function paint(state: AppState): Promise<void> {
  if (inFlight) return;
  inFlight = true;
  try {
    const now = Date.now();
    const elements = [...frontFrame(state, now), ...(state.backBig ? backBigFrame(state, now) : backOverviewFrame(state, now))];
    const ids = elements.map((e) => String(e.id));
    const gone = drawn.filter((id) => !ids.includes(id));
    await device.DisplayDraw({ application_name: APP, priority: PRIORITY, elements: elements as never });
    drawn = ids;
    // The device rejects an id it does not know, so only retire what we actually drew.
    if (gone.length) await device.DisplayClear({ application_name: APP, element_ids: gone } as never);
  } finally {
    inFlight = false;
  }
}

/** Milliseconds until the next whole minute, plus a moment for the clock to settle. */
function msToNextMinute(now: number): number {
  return 60000 - (now % 60000) + 40;
}

/** How often to re-check the clock when nothing is due: cheap, and it survives a clock change. */
const MAX_SLEEP_MS = 5000;

function main(): void {
  const state: AppState = {
    cities: [cityByCode("SYD", CITIES[0]), cityByCode("LON", CITIES[0]), cityByCode("NYC", CITIES[0]), cityByCode("TYO", CITIES[0])],
    home: cityByCode("SYD", CITIES[0]),
    index: 0,
    use24: true,
    backBig: false,
  };

  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const report = (err: unknown) =>
    console.error(`${APP}: ${err instanceof Error ? err.message : String(err)}`);

  /**
   * Wake at most every few seconds, but only draw when the minute actually changed.
   * A plain "sleep to the next minute" would sit on a stale screen for up to a minute
   * if the bar's clock is set or re-synced while the app runs.
   */
  let lastMinute = -1;
  const tick = (): void => {
    if (stopped) return;
    const now = Date.now();
    const minute = Math.floor(now / 60000);
    if (minute !== lastMinute) {
      lastMinute = minute;
      void paint(state).catch(report);
    }
    timer = setTimeout(tick, Math.min(msToNextMinute(now), MAX_SLEEP_MS));
  };

  const quit = (): void => {
    if (stopped) return;
    stopped = true;
    if (timer !== undefined) clearTimeout(timer);
    // No element_ids: drop everything this app owns, whatever mode it was in.
    void device
      .DisplayClear({ application_name: APP } as never)
      .catch(report)
      .finally(() => setTimeout(unbind, 0));
  };

  const unbind = listen("input", (event) => {
    if (stopped) return;

    if (event.key === "back" && event.action === "short") {
      quit();
      return;
    }
    if (event.key === "encoder" && (event.action === "clockwise" || event.action === "counterclockwise")) {
      const step = event.action === "clockwise" ? 1 : -1;
      state.index = (state.index + step + state.cities.length) % state.cities.length;
      void paint(state).catch(report);
      return;
    }
    if (event.key === "ok" && event.action === "short") {
      state.use24 = !state.use24;
      void paint(state).catch(report);
      return;
    }
    if (event.key === "start" && event.action === "short") {
      state.backBig = !state.backBig;
      void paint(state).catch(report);
    }
  });

  // The stored settings are read once: the app can read them but never write them.
  void loadValues()
    .then((values) => applySettings(state, values))
    .catch(report)
    .finally(() => {
      tick();
    });
}

main();
