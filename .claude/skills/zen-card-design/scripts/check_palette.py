"""Check the theme's palettes against the measurable rules in SKILL.md.

Reads the colors and mix percentages from chrome.css and content.css, so
there are no copies to keep up to date here.

    python check_palette.py
    python check_palette.py --frame #101418 --text #e4e8ee --accent #7fb2ff
    python check_palette.py --light --frame ... --text ... --accent ...
    python check_palette.py --muted 65

The second and third forms try a new palette, the last a new share of
text in --zc-muted. Exits with 1 if anything falls short.

It works from declared colors: it can't see the soft background, opacity,
or a rule that puts text on some other fill.
"""

import argparse
import math
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
NAMES = [
    ("default", False), ("ink", False), ("slate", False),
    ("default", True), ("ink", True), ("slate", True),
]
HEX = r"(#[0-9a-fA-F]{6})"
TRIPLE = re.compile(
    rf"--zc-frame:\s*{HEX};\s*--zc-text:\s*{HEX};\s*--zc-accent:\s*{HEX};"
)
TEXT_MIN = 4.5
CUE_MIN = 3.0
HUE_MIN = 15


def rgb(value):
    return [int(value[i:i + 2], 16) for i in (1, 3, 5)]


def mix(a, b, percent):
    """color-mix(in srgb, a percent%, b)"""
    return [x * percent / 100 + y * (1 - percent / 100) for x, y in zip(a, b)]


def linear(color):
    return [
        v / 255 / 12.92 if v / 255 <= 0.04045 else ((v / 255 + 0.055) / 1.055) ** 2.4
        for v in color
    ]


def contrast(a, b):
    """WCAG 2 contrast ratio"""
    low, high = sorted(
        sum(w * v for w, v in zip((0.2126, 0.7152, 0.0722), linear(c))) for c in (a, b)
    )
    return (high + 0.05) / (low + 0.05)


def hue(color):
    """OKLCH hue in degrees"""
    r, g, b = linear(color)
    l = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) ** (1 / 3)
    m = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) ** (1 / 3)
    s = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) ** (1 / 3)
    a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s
    bb = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
    return math.degrees(math.atan2(bb, a)) % 360


def hue_gap(a, b):
    gap = abs(hue(a) - hue(b))
    return min(gap, 360 - gap)


def percent(css, name, base):
    """The share of `base` in the first color-mix that sets --zc-<name>"""
    found = re.search(
        rf"--zc-{name}:\s*color-mix\(in srgb, {re.escape(base)} (\d+)%", css
    )
    if not found:
        sys.exit(f"--zc-{name} is no longer mixed from {base}: update this script")
    return int(found[1])


def read_palettes(css, file):
    found = [m.groups() for m in TRIPLE.finditer(css)][:6]
    if len(found) != 6:
        sys.exit(f"{file}: expected 6 palettes, found {len(found)}: update this script")
    return found


def main():
    parser = argparse.ArgumentParser(description="Check the theme's palettes")
    parser.add_argument("--frame")
    parser.add_argument("--text")
    parser.add_argument("--accent")
    parser.add_argument("--light", action="store_true", help="the tried palette is light")
    parser.add_argument("--muted", type=int, help="try this share of text in --zc-muted")
    args = parser.parse_args()
    tried = (args.frame, args.text, args.accent)
    if any(tried) and not all(tried):
        parser.error("--frame, --text and --accent go together")
    if any(v and not re.fullmatch(HEX, v) for v in tried):
        parser.error("colors must be written as #rrggbb")

    chrome = (ROOT / "chrome.css").read_text(encoding="utf-8")
    content = (ROOT / "content.css").read_text(encoding="utf-8")
    palettes = read_palettes(chrome, "chrome.css")
    failed = 0

    def report(ok, label, value):
        nonlocal failed
        failed += not ok
        print(f"  {'ok  ' if ok else 'FAIL'} {label:<46} {value}")

    muted = {
        "chrome.css": percent(chrome, "muted", "var(--zc-text)"),
        "content.css": percent(content, "muted", "var(--zc-text)"),
    }
    print("Both files")
    report(palettes == read_palettes(content, "content.css"), "same palettes", "")
    report(len(set(muted.values())) == 1, "same --zc-muted mix",
           ", ".join(f"{k} {v}%" for k, v in muted.items()))
    if args.muted:
        muted = {"tried": args.muted}

    names = ("page", "surface", "raised")
    dark_mix = [percent(chrome, n, "var(--zc-text)") for n in names]
    light_mix = [percent(chrome, n, "white") for n in names]
    tint = percent(chrome, "tint", "var(--zc-accent)")
    tint_text = percent(chrome, "tint-text", "var(--zc-accent)")
    status = {
        name: re.search(rf"--zc-{name}:\s*light-dark\({HEX}, {HEX}\)", chrome).groups()
        for name in ("warning", "critical", "success")
    }

    rows = [(f"{n} {'light' if l else 'dark'}", l, p) for (n, l), p in zip(NAMES, palettes)]
    if all(tried):
        rows = [("Tried palette", args.light, tried)]

    for title, light, colors in rows:
        frame, text, accent = map(rgb, colors)
        base, shares = ([255] * 3, light_mix) if light else (text, dark_mix)
        surfaces = {"frame": frame}
        surfaces.update((n, mix(base, frame, s)) for n, s in zip(names, shares))

        def worst(color_on, minimum, label):
            value, where = min((contrast(*color_on(s)), n) for n, s in surfaces.items())
            report(value >= minimum, label, f"{value:.2f} on {where} (needs {minimum})")

        print(f"\n{title}")
        worst(lambda s: (text, s), TEXT_MIN, "text")
        for file, share in muted.items():
            worst(lambda s: (mix(text, frame, share), s), TEXT_MIN,
                  f"--zc-muted at {share}% ({file})")
        worst(lambda s: (mix(accent, text, tint_text), mix(accent, s, tint)), TEXT_MIN,
              "--zc-tint-text on --zc-tint")
        worst(lambda s: (accent, s), TEXT_MIN, "accent as text (links)")
        worst(lambda s: (accent, s), CUE_MIN, "accent as a cue (focus ring, checkmark)")
        for name, pair in status.items():
            gap = hue_gap(accent, rgb(pair[0 if light else 1]))
            report(gap >= HUE_MIN, f"accent hue away from {name}",
                   f"{gap:.0f} deg (needs {HUE_MIN})")

    print(f"\n{failed} below the mark" if failed else "\nAll good")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
