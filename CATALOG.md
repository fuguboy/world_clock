# World Clock

Four cities on a dial. Turn the wheel to move between them: the selected city fills the
front screen, and the back screen keeps all four in view with a bar for how far through
*their* day each one is.

## Why it is worth a place on your desk

* **Works the moment you install it.** No account, no token, no companion app, no phone.
  The bar computes every time itself, so there is never a spinner or a "sign in" screen.
* **Real daylight-saving rules, on the device.** The firmware has no time-zone database,
  so the app carries its own: 30 cities, each with its standard offset and its DST rule.
* **Checked, not guessed.** The rule engine is tested against a full IANA database —
  68,064 assertions across 2025 to 2028. That is how it knows British Columbia moved to
  permanent UTC-7 in 2026 and Fiji stopped changing its clocks.
* **Built for the wheel.** One turn changes city, the wheel press flips 12/24-hour, Start
  swaps the back screen between the four-city overview and one large clock.

## What you see

**Front, 72x16** — the selected city's time, large; its code at the left; the offset from
your home city at the right (+11, -5, HOME); and a +1 / -1 when it is a
different calendar day there.

**Back, 160x80** — one row per city: code, time, and a 24-hour bar filled to the hour it
is there right now. Set it facing out and everyone in the room can see whether it is a
sensible time to call.

## Settings

Pick the four cities and your home city on the bar or in its web interface, and choose
12- or 24-hour as the default. Everything else is on the controls.

## Open source

MIT licensed, built from the official JS app template, and tested with the BUSY Bar
Emulator and on real hardware.
