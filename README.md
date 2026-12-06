# World Clock for BUSY Bar

Four cities on a dial. The selected city fills the 72×16 front screen; the back screen
shows all four at once, each with a bar for how far through *their* day it is.

No account, no companion, no network: the app carries its own time-zone rules and
computes everything on the device.

## Using it

| Control | What it does |
| --- | --- |
| Wheel | Move to the next city |
| Wheel press | Switch between 24-hour and 12-hour display |
| Start | Switch the back screen between the four-city overview and one large clock |
| Back | Quit |

Set the four cities and your home city in the app's settings, on the bar or in its web
interface. Times and dates are compared against the home city, so a `-1` on the front
means that city is one calendar day behind you.

## What is on screen

**Front (72×16)** — the selected city's time, large. Its three-letter code at the left,
the offset from your home city at the right (`+11`, `-5`, `HOME`), and a `+1` / `-1`
marker when it is a different calendar day there.

**Back (160×80)** — one row per city: code, time, and a 24-hour bar filled to the hour it
is there right now. Useful the moment someone else's working day matters: a colleague, a
family member, a release window.

## How the time zones work

The bar's JavaScript runtime has no `Intl` and no IANA database, so `shared/tz.ts` keeps a
table of 30 cities: a fixed standard offset plus, where it applies, a daylight-saving rule
written as "the nth weekday of month at hour, local standard time".

Expressing both transitions in standard time makes one formula cover both hemispheres:
spring forward happens at the standard reading (02:00 becomes 03:00) and falling back
happens at the standard reading too (03:00 daylight is 02:00 standard).

The rules are checked against the host's IANA database in `test/tz.test.mjs` — every city,
every few hours across 2025–2028, 68,064 assertions. That is how this table caught that
British Columbia moved to permanent UTC-7 after 2026-03-08 (tzdata 2026b), and that Fiji
stopped changing its clocks.

## Building

Needs Node 24; Node 26 breaks the tooling.

```bash
npm install
npm run build && npm run app:install && npm run app:run
```

Or with the [BUSY Bar Emulator](https://github.com/busy-app/busybar-emulator), which needs
no device:

```bash
busy-emulator dev --once
busy-emulator screenshot --scale 8
busy-emulator logs
```

After editing the city table, regenerate the settings schema:

```bash
node tools/gen-settings.mjs
node test/tz.test.mjs
```

`tools/view.py` prints either screen as ASCII art from any BUSY Bar HTTP API — the real
bar, or the emulator at `http://127.0.0.1:8640`.

## Limits worth knowing

* The firmware allows at most 32 options in an enum setting, which caps the city list.
* Text is ASCII only, so cities show as the three-letter codes you know from flight boards.
* The app draws at priority 50: above the built-in apps, below an active work session.
* Each city's offset is computed from the rules above, not fetched, so the app works offline
  and never shows a spinner.

## Repository layout

```
src/main.ts              the app: two screens, four controls
src/appmeta/             manifest, settings schema, icons
shared/tz.ts             the city table and the offset engine
shared/settings.ts       reads stored settings
test/tz.test.mjs         the engine vs. the host's IANA database
tools/gen-settings.mjs   writes settings.json from the city table
tools/view.py            screen capture as ASCII art
```

The app was built from the [official BUSY JS app template](https://www.npmjs.com/package/@busy-app/create-app);
see its docs for the build flags, manifest fields and packaging rules.

MIT licensed. See [LICENSE](LICENSE).
