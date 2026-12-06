/**
 * Generates src/appmeta/settings.json from the city table so the picker can never drift
 * out of sync with the rules. Run with: node tools/gen-settings.mjs
 */
import { writeFileSync } from "node:fs";
import { CITIES } from "../shared/tz.ts";

const options = CITIES.map((c) => ({ value: c.code, label: c.name }));
// The firmware rejects an enum with more than 32 options, and the app would not start.
if (options.length > 32) throw new Error(`too many cities for an enum: ${options.length}`);

const cityField = (n, code, label) => ({
  type: "enum",
  label,
  description: "Shown on the front when you dial to this slot",
  default: code,
  options,
});

const doc = {
  format_version: 1,
  version: 1,
  fields: {
    city_1: cityField(1, "SYD", "City 1"),
    city_2: cityField(2, "LON", "City 2"),
    city_3: cityField(3, "NYC", "City 3"),
    city_4: cityField(4, "TYO", "City 4"),
    home: {
      type: "enum",
      label: "Home city",
      description: "Times and dates on the bar are compared against this city",
      default: "SYD",
      options,
    },
    use_24h: {
      type: "boolean",
      label: "24-hour clock",
      description: "Off shows 12-hour with AM/PM; OK toggles it too",
      default: true,
    },
  },
};

writeFileSync(new URL("../src/appmeta/settings.json", import.meta.url), JSON.stringify(doc, null, 2) + "\n");
console.log(`wrote settings.json with ${options.length} city options`);
