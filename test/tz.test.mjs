/**
 * Cross-checks the offline rule engine in shared/tz.ts against the host's IANA database.
 * Run with: node test/tz.test.mjs   (Node 24 strips the types from tz.ts)
 */
import { CITIES, offsetAt } from "../shared/tz.ts";

const fmtCache = new Map();
function ianaOffset(iana, date) {
  let f = fmtCache.get(iana);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: iana, hour12: false,
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    });
    fmtCache.set(iana, f);
  }
  const p = Object.fromEntries(f.formatToParts(date).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
  return Math.round((asUtc - date.getTime()) / 60000);
}

let checks = 0;
const failures = [];
const hours = [0, 1, 2, 3, 12, 13, 14, 23];

const FLOOR = Date.UTC(2025, 0, 1);
for (const city of CITIES) {
  const floor = city.validFrom ? Date.parse(city.validFrom) : FLOOR;
  for (let year = 2025; year <= 2028; year++) {
    for (let month = 0; month < 12; month++) {
      for (const day of [1, 5, 12, 20, 27, 28]) {
        for (const hour of hours) {
          const ms = Date.UTC(year, month, day, hour, 17);
          if (ms < floor) continue;
          const mine = offsetAt(city, ms);
          const real = ianaOffset(city.iana, new Date(ms));
          checks++;
          if (mine !== real) {
            failures.push(
              `${city.code} ${new Date(ms).toISOString()} mine=${mine} real=${real}`,
            );
          }
        }
      }
    }
  }
}

console.log(`cities: ${CITIES.length}   checks: ${checks}`);
if (failures.length) {
  console.log(`FAILURES: ${failures.length}`);
  for (const f of failures.slice(0, 25)) console.log("  " + f);
  const byCity = {};
  for (const f of failures) { const c = f.split(" ")[0]; byCity[c] = (byCity[c] || 0) + 1; }
  console.log("  per city:", JSON.stringify(byCity));
  process.exit(1);
}
console.log("ALL PASS");
