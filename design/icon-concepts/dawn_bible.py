"""Dawn + Ribbon: the Dawn sky and rising sun, with the Ribbon's open Bible
(text lines, gold ribbon and crossbar) standing taller in front of it.
Run: python3 design/icon-concepts/dawn_bible.py"""
from build import build, sheet, text_lines, DAWN, RIBBON

import math
# book tipped back: top edge narrower than the bottom, so it is seen a little from above
TOP, BOT = 478, 772
def outer(y):  # left outer edge x at height y
    return 290 + (248 - 290) * (y - TOP) / (BOT - TOP)
L = "M 512 490 C 455 470, 345 468, 290 478 L 248 772 C 320 760, 450 762, 512 790 Z"
R = "M 512 490 C 569 470, 679 468, 734 478 L 776 772 C 704 760, 574 762, 512 790 Z"
EDGE = ("M 248 772 C 320 760, 450 762, 512 790 C 574 762, 704 760, 776 772 L 776 790 "
        "C 704 778, 574 780, 512 808 C 450 780, 320 778, 248 790 Z")
BOOK = ("M 512 490 C 455 470, 345 468, 290 478 L 248 790 C 320 778, 450 780, 512 808 "
        "C 574 780, 704 778, 776 790 L 734 478 C 679 468, 569 470, 512 490 Z")
def line(y, h, colL, colR, gold=False):
    x0 = outer(y) + 36
    if gold:
        return f'<rect x="{x0:.0f}" y="{y}" width="{1024-2*x0:.0f}" height="{h}" rx="{h/2}" fill="#D4A136"/>'
    w = 474 - x0
    return (f'<rect x="{x0:.0f}" y="{y}" width="{w:.0f}" height="{h}" rx="{h/2}" fill="{colL}"/>'
            f'<rect x="550" y="{y}" width="{w:.0f}" height="{h}" rx="{h/2}" fill="{colR}"/>')
lines = "".join(line(y, 18, "#D6C6A6", "#D0BF9E") for y in (524, 616, 662, 708))
CROSSBAR = line(566, 22, None, None, gold=True)
RIBBON_PATH = "M 500 486 L 524 486 L 524 862 L 512 844 L 500 862 Z"

# the sun: a disc with short tapered rays, rising behind the pages
SX, SY, SR = 512, 450, 138
def rays():
    out = []
    for i in range(11):
        a = math.radians(-180 + 18 * i)       # upper half only
        r1, r2 = SR + 22, SR + (84 if i % 2 == 0 else 60)
        hw = math.radians(5.5)
        p = [(SX + r1 * math.cos(a - hw), SY + r1 * math.sin(a - hw)),
             (SX + r2 * math.cos(a), SY + r2 * math.sin(a)),
             (SX + r1 * math.cos(a + hw), SY + r1 * math.sin(a + hw))]
        out.append("M " + " L ".join(f"{x:.1f} {y:.1f}" for x, y in p) + " Z")
    return " ".join(out)
RAYS_MONO = rays()   # the bolder 11-ray crown reads better in the one-colour icon

def fine_rays():
    # many thin needle rays of light, alternating long/short, fading outward
    out = []
    n = 25
    for i in range(n):
        a = math.radians(-180 + 180 * i / (n - 1))
        r1 = SR - 4
        r2 = SR + (100 if i % 2 == 0 else 62)
        hw = math.radians(1.7 if i % 2 == 0 else 1.3)
        p = [(SX + r1 * math.cos(a - hw), SY + r1 * math.sin(a - hw)),
             (SX + r2 * math.cos(a), SY + r2 * math.sin(a)),
             (SX + r1 * math.cos(a + hw), SY + r1 * math.sin(a + hw))]
        out.append("M " + " L ".join(f"{x:.1f} {y:.1f}" for x, y in p) + " Z")
    return " ".join(out)
RAYS = fine_rays()

SUN_DEFS = (f'<radialGradient id="disc" cx="{SX}" cy="{SY-30}" r="{SR}" fx="{SX-20}" fy="{SY-50}" gradientUnits="userSpaceOnUse">'
            '<stop offset="0" stop-color="#FBEBC2"/><stop offset="0.45" stop-color="#F3CF7E"/>'
            '<stop offset="0.85" stop-color="#E5A645"/><stop offset="1" stop-color="#D98F33"/></radialGradient>'
            f'<radialGradient id="corona" cx="{SX}" cy="{SY}" r="{SR+150}" gradientUnits="userSpaceOnUse">'
            '<stop offset="0.47" stop-color="#F6DCA0" stop-opacity="0.75"/>'
            '<stop offset="0.53" stop-color="#F2CF88" stop-opacity="0.45"/>'
            '<stop offset="0.66" stop-color="#EDC277" stop-opacity="0.15"/>'
            '<stop offset="0.85" stop-color="#EDC277" stop-opacity="0.04"/>'
            '<stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient>'
            f'<radialGradient id="rayfade" cx="{SX}" cy="{SY}" r="{SR+120}" gradientUnits="userSpaceOnUse">'
            '<stop offset="0.6" stop-color="#F7E2B0" stop-opacity="0.8"/>'
            '<stop offset="1" stop-color="#FFE7AE" stop-opacity="0"/></radialGradient>')

art = (f'<circle cx="{SX}" cy="{SY}" r="{SR+150}" fill="url(#corona)"/>'
       f'<path d="{RAYS}" fill="url(#rayfade)"/>'
       f'<circle cx="{SX}" cy="{SY}" r="{SR}" fill="url(#disc)"/>'
       f'<path d="{EDGE}" fill="#D9C6A0"/>'
       f'<path d="{L}" fill="#FBF5E8"/><path d="{R}" fill="#F3EAD6"/>'
       + lines + CROSSBAR + f'<path d="{RIBBON_PATH}" fill="#D4A136"/>')
mono = (f'<path d="{RAYS_MONO}" fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>'
        f'<circle cx="{SX}" cy="{SY}" r="{SR}" fill="#fff"/>'
        f'<path d="{BOOK}" fill="#000" stroke="#000" stroke-width="40" stroke-linejoin="round"/>'
        f'<path d="{BOOK}" fill="#fff"/>'
        f'{CROSSBAR.replace("#D4A136", "#000")}<path d="M 500 490 h 24 v 314 h -24 Z" fill="#000"/>'
        '<path d="M 500 814 L 524 814 L 524 862 L 512 844 L 500 862 Z" fill="#fff"/>')
shift = lambda b: f'<g transform="translate(0 -26)">{b}</g>'

SKY = ('<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">'
       '<stop offset="0" stop-color="#0F2856"/><stop offset="0.62" stop-color="#1C4483"/>'
       '<stop offset="1" stop-color="#2D5996"/></linearGradient>')

DAWN_BIBLE = dict(name="Dawn-Bible", title="Dawn over the Word", defs=SKY + SUN_DEFS, bg='<rect width="1024" height="1024" fill="url(#sky)"/>',
                  art=shift(art), mono=shift(mono), full_scale=1.08, fg_scale=0.85)

if __name__ == "__main__":
    sheet([(c, build(c)) for c in (DAWN_BIBLE, DAWN, RIBBON)], out="compare-dawn-bible.png")
    print("done")
