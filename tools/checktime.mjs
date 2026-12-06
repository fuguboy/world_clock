import { CITIES, offsetAt, localParts } from "../shared/tz.ts";

const addr = process.env.BAR_ADDR || "http://127.0.0.1:8640";
const t = await fetch(`${addr}/api/time`).then((r) => r.json()).catch(() => null);
const now = t ? Number(t.timestamp ?? t.time) * 1000 : Date.now();
console.log("device time:", new Date(now).toISOString(), t ? "(from bar)" : "(host clock)");
for (const code of ["SYD", "LON", "NYC", "TYO"]) {
  const c = CITIES.find((x) => x.code === code);
  const p = localParts(now, offsetAt(c, now));
  console.log(code, `${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`, "offset", offsetAt(c, now) / 60);
}
