#!/usr/bin/env python3
"""Draw this site's own mark and compose its assets. No game art is used.

Mark: a processor chip with amber pins and a status-green die on a deep navy
field. The game is about assembling a computer and training a model; the mark
is a chip, not the game's artwork.

Outputs:
    public/mark.png           512x512 source for the favicon builder
    public/mark.svg           vector version for the header
    public/favicon.svg        same bytes as mark.svg (icon cache identity)
    public/icon-96.png        raster icon
    public/icon-192.png       raster icon
    public/apple-touch-icon.png
    public/media/og-card.png  1200x630 social / result card

Run from the repo root:
    python3 scripts/make-mark-assets.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
MEDIA = PUBLIC / "media"

BASE = (8, 17, 28)
RIM = (30, 58, 79)
PANEL = (14, 28, 42)
AMBER = (232, 168, 72)
AMBER_SOFT = (255, 214, 140)
GREEN = (92, 214, 148)
FOAM = (230, 241, 245)
MUTED = (127, 157, 176)

FONT_CANDIDATES = [
    ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
     "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"),
    ("/System/Library/Fonts/Supplemental/Arial Bold.ttf",
     "/System/Library/Fonts/Supplemental/Arial.ttf"),
    ("/Library/Fonts/Arial Bold.ttf", "/Library/Fonts/Arial.ttf"),
]


def _fonts():
    for bold, reg in FONT_CANDIDATES:
        if Path(bold).exists() and Path(reg).exists():
            return bold, reg
    raise SystemExit("no usable TTF fonts found for OG card text")


FONT_BOLD, FONT_REG = _fonts()
CHECKED = "23 December 2026"


def draw_mark(size: int) -> Image.Image:
    """Processor chip on a deep navy rounded square."""
    s = size * 4
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    d.rounded_rectangle([0, 0, s - 1, s - 1], radius=int(s * 0.22), fill=BASE)
    d.rounded_rectangle(
        [int(s * 0.03), int(s * 0.03), s - 1 - int(s * 0.03), s - 1 - int(s * 0.03)],
        radius=int(s * 0.19),
        outline=RIM,
        width=max(2, int(s * 0.015)),
    )

    # chip body
    c0, c1 = s * 0.27, s * 0.73
    body_w = max(4, int(s * 0.035))
    d.rounded_rectangle([c0, c0, c1, c1], radius=int(s * 0.06), fill=PANEL, outline=AMBER, width=body_w)

    # pins on four sides
    pin_w = max(3, int(s * 0.03))
    for i in range(4):
        off = s * (0.345 + i * 0.10)
        d.line([(off, s * 0.16), (off, c0)], fill=AMBER, width=pin_w)
        d.line([(off, c1), (off, s * 0.84)], fill=AMBER, width=pin_w)
        d.line([(s * 0.16, off), (c0, off)], fill=AMBER, width=pin_w)
        d.line([(c1, off), (s * 0.84, off)], fill=AMBER, width=pin_w)

    # die
    d0, d1 = s * 0.39, s * 0.61
    d.rounded_rectangle([d0, d0, d1, d1], radius=int(s * 0.03), fill=(21, 40, 58), outline=GREEN, width=max(2, int(s * 0.02)))
    for i, col in enumerate((GREEN, AMBER_SOFT, GREEN)):
        y = s * (0.445 + i * 0.055)
        d.line([(s * 0.43, y), (s * 0.57, y)], fill=col, width=max(2, int(s * 0.018)))

    cx, cy, rr = s * 0.80, s * 0.18, s * 0.022
    d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=GREEN)

    return img.resize((size, size), Image.Resampling.LANCZOS)


MARK_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Build an AI Guide">
  <rect width="64" height="64" rx="14" fill="#08111c"/>
  <rect x="2" y="2" width="60" height="60" rx="12" fill="none" stroke="#1e3a4f" stroke-width="1"/>
  <rect x="17.3" y="17.3" width="29.4" height="29.4" rx="3.8" fill="#0e1c2a" stroke="#e8a848" stroke-width="2.2"/>
  <g stroke="#e8a848" stroke-width="1.9">
    <path d="M22 10.2V17.3M29 10.2V17.3M36 10.2V17.3M43 10.2V17.3"/>
    <path d="M22 46.7V53.8M29 46.7V53.8M36 46.7V53.8M43 46.7V53.8"/>
    <path d="M10.2 22H17.3M10.2 29H17.3M10.2 36H17.3M10.2 43H17.3"/>
    <path d="M46.7 22H53.8M46.7 29H53.8M46.7 36H53.8M46.7 43H53.8"/>
  </g>
  <rect x="25" y="25" width="14" height="14" rx="2" fill="#15283a" stroke="#5cd694" stroke-width="1.3"/>
  <path d="M27.5 28.6H36.5M27.5 32H36.5M27.5 35.4H36.5" stroke="#5cd694" stroke-width="1.2"/>
  <path d="M27.5 32H36.5" stroke="#ffd68c" stroke-width="1.2"/>
  <circle cx="51" cy="11.5" r="1.5" fill="#5cd694"/>
</svg>
"""


def build_og() -> None:
    W, H = 1200, 630
    canvas = Image.new("RGB", (W, H), BASE)
    d = ImageDraw.Draw(canvas)

    for y in range(H):
        t = y / H
        d.line(
            [(0, y), (W, y)],
            fill=(
                int(BASE[0] + (18 - BASE[0]) * t),
                int(BASE[1] + (34 - BASE[1]) * t),
                int(BASE[2] + (48 - BASE[2]) * t),
            ),
        )

    mark = draw_mark(232)
    canvas.paste(mark, (78, 92), mark)

    bold = ImageFont.truetype(FONT_BOLD, 58)
    bold_small = ImageFont.truetype(FONT_BOLD, 34)
    reg = ImageFont.truetype(FONT_REG, 28)

    d.text((78, 360), "Build an AI", font=bold, fill=FOAM)
    d.text((78, 432), "Codes \u2022 Passes \u2022 PC Parts \u2022 Data Center", font=reg, fill=MUTED)
    d.text((78, 500), f"checked {CHECKED}", font=reg, fill=MUTED)
    d.text((W - 78, 96), "GUIDE", font=bold_small, fill=AMBER, anchor="ra")
    d.line([(78, 560), (W - 78, 560)], fill=RIM, width=2)
    MEDIA.mkdir(parents=True, exist_ok=True)
    canvas.save(MEDIA / "og-card.png", optimize=True)


def main() -> None:
    PUBLIC.mkdir(parents=True, exist_ok=True)
    master = draw_mark(512)
    master.save(PUBLIC / "mark.png", optimize=True)
    (PUBLIC / "mark.svg").write_text(MARK_SVG, encoding="utf-8")
    (PUBLIC / "favicon.svg").write_text(MARK_SVG, encoding="utf-8")
    draw_mark(96).save(PUBLIC / "icon-96.png", optimize=True)
    draw_mark(192).save(PUBLIC / "icon-192.png", optimize=True)
    draw_mark(180).save(PUBLIC / "apple-touch-icon.png", optimize=True)
    build_og()
    print("wrote mark.png, mark.svg, favicon.svg, icons, media/og-card.png")


if __name__ == "__main__":
    main()
