#!/usr/bin/env python3
"""Print a BUSY Bar screen as ASCII art.

Usage: view.py <base-url> [front|back]
Works against any BUSY Bar HTTP API: the real bar, the tunnel, or the emulator.
"""
import base64
import sys
import urllib.request

ADDR = sys.argv[1].rstrip("/")
WHICH = sys.argv[2] if len(sys.argv) > 2 else "front"
IDX = 0 if WHICH == "front" else 1
W, H = (72, 16) if WHICH == "front" else (160, 80)

raw = base64.b64decode(urllib.request.urlopen(f"{ADDR}/api/screen?display={IDX}", timeout=15).read())
if len(raw) == W * H:  # 8-bit greyscale
    px = list(raw)
elif len(raw) == W * H // 2:  # 4 bits per pixel
    px = [v for b in raw for v in ((b >> 4) * 17, (b & 15) * 17)]
else:
    px = [raw[(y * W + x) * 3] for y in range(H) for x in range(W)]

print(f"{WHICH} {W}x{H}  lit={sum(1 for v in px if v > 40)}")
for y in range(H):
    row = px[y * W : (y + 1) * W]
    print("".join("█" if v > 170 else ("▓" if v > 60 else ("·" if v > 12 else " ")) for v in row))
