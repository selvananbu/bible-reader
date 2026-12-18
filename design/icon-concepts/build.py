"""Generate app-icon concepts for The Bible reader.

Each concept supplies three SVG fragments drawn in a 1024x1024 space:
  bg   - full-bleed background
  art  - the artwork, kept inside a circle of r~300 around (512,512)
         (Android adaptive safe zone: 66dp of 108dp -> ~626px diameter)
  mono - single-colour silhouette of the artwork (white, transparent bg)
Outputs per concept: icon.png (1024 full), android-foreground.png,
android-background.png, android-monochrome.png, plus the SVG sources.
Run: python3 design/icon-concepts/build.py
"""
import os, io
import cairosvg
from PIL import Image, ImageDraw, ImageFont, ImageChops

ROOT = os.path.dirname(os.path.abspath(__file__))
S = 1024


def svg(body, defs=""):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{S}" height="{S}" viewBox="0 0 {S} {S}">'
            f'<defs>{defs}</defs>{body}</svg>')


def scaled(body, k):
    # scale artwork about the centre
    return f'<g transform="translate(512 512) scale({k}) translate(-512 -512)">{body}</g>'


# --------------------------------------------------------------------------
# 1. LAMP  - Psalm 119:105, a Holy-Land clay oil lamp with a small cross
# --------------------------------------------------------------------------
def ell(cx, cy, rx, ry):
    return (f"M {cx-rx} {cy} A {rx} {ry} 0 1 0 {cx+rx} {cy} A {rx} {ry} 0 1 0 {cx-rx} {cy} Z")

# clay lamp seen from three-quarters above: round body, recessed discus
# with a cross (as on early Christian lamps), a short nozzle and its flame
nozzle = "M 600 {a} C 650 {b}, 680 {c}, 708 {c} A 48 48 0 0 1 708 {d} C 680 {d}, 650 {e}, 600 {f} Z"
lamp_side_parts = [ell(470, 636, 204, 108), nozzle.format(a=570, b=580, c=588, d=684, e=690, f=704)]
lamp_top_parts = [ell(470, 596, 204, 108), nozzle.format(a=530, b=540, c=548, d=644, e=650, f=664)]
lamp_side = "".join(f'<path d="{p}" fill="#97492A"/>' for p in lamp_side_parts)
lamp_top = "".join(f'<path d="{p}" fill="#C8723F"/>' for p in lamp_top_parts)
lamp_white = "".join(f'<path d="{p}" fill="#fff"/>' for p in lamp_side_parts + lamp_top_parts)
discus = ell(452, 594, 118, 62)
cross = "M 443 548 h 18 v 30 h 52 v 16 h -52 v 44 h -18 v -44 h -52 v -16 h 52 Z"
wick = ell(714, 596, 20, 12)
flame_outer = "M 712 590 C 646 572, 644 470, 716 300 C 786 462, 784 570, 712 590 Z"
flame_inner = "M 713 578 C 682 566, 680 506, 715 430 C 748 500, 746 566, 713 578 Z"

LAMP = dict(
    name="Lamp",
    title="Lamp unto my feet",
    defs=('<radialGradient id="glow" cx="0.70" cy="0.40" r="0.6">'
          '<stop offset="0" stop-color="#3A4C74"/><stop offset="0.5" stop-color="#20304F"/>'
          '<stop offset="1" stop-color="#18233F"/></radialGradient>'),
    bg='<rect width="1024" height="1024" fill="url(#glow)"/>',
    art=(lamp_side + lamp_top +
         f'<path d="{discus}" fill="#A9582F"/>'
         f'<path d="{cross}" fill="#F6E3C0"/>'
         f'<path d="{wick}" fill="#5E2A14"/>'
         f'<path d="{flame_outer}" fill="#F2B544"/>'
         f'<path d="{flame_inner}" fill="#FFEBB8"/>'),
    # mono = "luma" artwork: white keeps, black cuts (drawn in order)
    mono=(lamp_white +
          f'<path d="{discus}" fill="#000"/><path d="{cross}" fill="#fff"/>'
          f'<path d="{flame_outer}" fill="#000" stroke="#000" stroke-width="36" stroke-linejoin="round"/>'
          f'<path d="{flame_outer}" fill="#fff"/>'),
    full_scale=1.26,
    fg_scale=1.06,
)

# --------------------------------------------------------------------------
# 2. DAWN  - Psalm 119:130 "The entrance of thy words giveth light"
#    an open book seen low, the sun rising out of its gutter; no rays.
# --------------------------------------------------------------------------
left_leaf = ("M 512 612 C 450 566, 340 548, 236 566 L 236 676 "
             "C 340 660, 450 676, 512 716 Z")
right_leaf = ("M 512 612 C 574 566, 684 548, 788 566 L 788 676 "
              "C 684 660, 574 676, 512 716 Z")
# under-leaves (page block edges) slightly darker
left_under = ("M 512 716 C 450 676, 340 660, 236 676 L 236 700 "
              "C 340 686, 450 700, 512 740 Z")
right_under = ("M 512 716 C 574 676, 684 660, 788 676 L 788 700 "
               "C 684 686, 574 700, 512 740 Z")
DAWN = dict(
    name="Dawn",
    title="Light from the Word",
    defs=('<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">'
          '<stop offset="0" stop-color="#173B7A"/><stop offset="0.62" stop-color="#2A5DA8"/>'
          '<stop offset="1" stop-color="#4C78B8"/></linearGradient>'),
    bg='<rect width="1024" height="1024" fill="url(#sky)"/>',
    art=('<circle cx="512" cy="560" r="214" fill="#F2B451" opacity="0.18"/>'
         '<circle cx="512" cy="560" r="150" fill="#F4BC5C"/>'
         f'<path d="{left_under}" fill="#D9C6A0"/><path d="{right_under}" fill="#D9C6A0"/>'
         f'<path d="{left_leaf}" fill="#FBF4E6"/><path d="{right_leaf}" fill="#F1E6D0"/>'),
    mono=('<circle cx="512" cy="560" r="206" fill="none" stroke="#fff" stroke-width="16"/>'
          '<circle cx="512" cy="560" r="150" fill="#fff"/>'
          f'<path d="{left_leaf} {right_leaf}" fill="#000" stroke="#000" stroke-width="44" stroke-linejoin="round"/>'
          f'<path d="{left_leaf} {right_leaf} {left_under} {right_under}" fill="#fff"/>'),
    full_scale=1.2,
    fg_scale=0.93,
)

# --------------------------------------------------------------------------
# 3. RIBBON - open book from above; the ribbon in the gutter and a blank
#    line across both pages make a quiet cross.
# --------------------------------------------------------------------------
def text_lines(x0, x1, ys, colour):
    return "".join(f'<rect x="{x0}" y="{y}" width="{x1-x0}" height="20" rx="10" fill="{colour}"/>' for y in ys)

top_ys = [344]
bot_ys = [474, 524, 574, 624]
RIBBON = dict(
    name="Ribbon",
    title="The bookmark cross",
    defs="",
    bg='<rect width="1024" height="1024" fill="#7A1E2B"/>',
    art=(
        # page block (book seen from above), slight sag at the gutter
        '<path d="M 512 300 C 450 282, 330 280, 262 292 L 262 702 C 330 690, 450 692, 512 712 Z" fill="#FBF5E8"/>'
        '<path d="M 512 300 C 574 282, 694 280, 762 292 L 762 702 C 694 690, 574 692, 512 712 Z" fill="#F3EAD6"/>'
        '<path d="M 262 702 C 330 690, 450 692, 512 712 C 574 692, 694 690, 762 702 L 762 716 '
        'C 694 704, 574 706, 512 726 C 450 706, 330 704, 262 716 Z" fill="#D8C49C"/>'
        + text_lines(300, 474, top_ys, "#D6C6A6") + text_lines(550, 724, top_ys, "#D0BF9E")
        + text_lines(300, 474, bot_ys, "#D6C6A6") + text_lines(550, 724, bot_ys, "#D0BF9E")
        # crossbar: a gold rule through the blank line (the "selah")
        + '<rect x="300" y="404" width="424" height="22" rx="11" fill="#C9962E"/>'
        # ribbon down the gutter, out past the pages, swallow-tail end
        + '<path d="M 500 296 L 524 296 L 524 790 L 512 772 L 500 790 Z" fill="#C9962E"/>'
    ),
    mono=('<path d="M 512 300 C 450 282, 330 280, 262 292 L 262 716 C 330 704, 450 706, 512 726 '
          'C 574 706, 694 704, 762 716 L 762 292 C 694 280, 574 282, 512 300 Z '
          'M 300 404 h 424 v 22 h -424 Z M 500 300 h 24 v 420 h -24 Z" fill="#fff" fill-rule="evenodd"/>'
          '<path d="M 500 726 L 524 726 L 524 790 L 512 772 L 500 790 Z" fill="#fff"/>'),
    full_scale=1.15,
    fg_scale=0.93,
)

# --------------------------------------------------------------------------
# 4. WINDOW - a lancet window of warm light; the mullions are the cross.
# --------------------------------------------------------------------------
arch = ("M 372 772 L 372 452 C 372 352, 430 284, 512 232 "
        "C 594 284, 652 352, 652 452 L 652 772 Z")
# diamond quarries (leaded glass), very faint
quarries = "".join(f'<line x1="{x}" y1="200" x2="{x+600}" y2="800"/><line x1="{x+600}" y1="200" x2="{x}" y2="800"/>'
                   for x in range(-200, 760, 84))
mullion = "M 500 232 h 24 v 540 h -24 Z M 372 418 h 280 v 24 h -280 Z"
WINDOW = dict(
    name="Window",
    title="Sanctuary light",
    defs=('<linearGradient id="lite" x1="0" y1="0" x2="0" y2="1">'
          '<stop offset="0" stop-color="#FFE3A3"/><stop offset="1" stop-color="#E9A24A"/></linearGradient>'
          f'<clipPath id="ac"><path d="{arch}"/></clipPath>'
          '<radialGradient id="halo" cx="0.5" cy="0.45" r="0.5"><stop offset="0" stop-color="#2B4170"/>'
          '<stop offset="1" stop-color="#1B2B4F" stop-opacity="0"/></radialGradient>'
          '<linearGradient id="spill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2C27A" stop-opacity="0.32"/>'
          '<stop offset="1" stop-color="#F2C27A" stop-opacity="0"/></linearGradient>'),
    bg=('<rect width="1024" height="1024" fill="#1B2B4F"/>'
        '<rect width="1024" height="1024" fill="url(#halo)"/>'),
    art=(f'<path d="{arch}" fill="none" stroke="#E8DCC4" stroke-width="28" stroke-linejoin="round"/>'
         f'<path d="{arch}" fill="url(#lite)"/>'
         f'<g clip-path="url(#ac)" stroke="#FFF6E2" stroke-width="5" opacity="0.3">{quarries}</g>'
         f'<path d="{mullion}" fill="#E8DCC4" clip-path="url(#ac)"/>'
         '<rect x="344" y="772" width="336" height="26" rx="6" fill="#E8DCC4"/>'),
    mono=(f'<path d="{arch} {mullion}" fill="#fff" fill-rule="evenodd"/>'
          '<rect x="344" y="786" width="336" height="22" rx="6" fill="#fff"/>'),
    full_scale=1.26,
    fg_scale=0.92,
)

CONCEPTS = [LAMP, DAWN, RIBBON, WINDOW]


def render(svgtext):
    return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svgtext.encode()))).convert("RGBA")


def build(c):
    d = os.path.join(ROOT, c["name"].lower())
    os.makedirs(d, exist_ok=True)
    files = {
        "icon.svg": svg(c["bg"] + scaled(c["art"], c["full_scale"]), c["defs"]),
        "android-background.svg": svg(c["bg"], c["defs"]),
        "android-foreground.svg": svg(scaled(c["art"], c.get("fg_scale", 1)), c["defs"]),
        "android-monochrome.svg": svg('<rect width="1024" height="1024" fill="#fff" mask="url(#mono)"/>',
                                      c["defs"] + '<mask id="mono" maskUnits="userSpaceOnUse" x="0" y="0" '
                                      'width="1024" height="1024"><rect width="1024" height="1024" fill="#000"/>'
                                      + scaled(c["mono"], c.get("fg_scale", 1)) + '</mask>'),
    }
    out = {}
    for fn, text in files.items():
        open(os.path.join(d, fn), "w").write(text)
        img = render(text)
        if fn == "android-monochrome.svg":  # cairosvg ignores masks: apply luminance ourselves
            luma = render(svg('<rect width="1024" height="1024" fill="#000"/>' + scaled(c["mono"], c.get("fg_scale", 1)), c["defs"])).convert("L")
            img = Image.new("RGBA", (S, S), (255, 255, 255, 0)); img.putalpha(luma)
        img.save(os.path.join(d, fn.replace(".svg", ".png")))
        out[fn] = img
    out["adaptive"] = Image.alpha_composite(out["android-background.svg"], out["android-foreground.svg"])
    return out


# ---------------------------- comparison sheet ----------------------------
def squircle_mask(n):
    m = Image.new("L", (n, n), 0)
    px = m.load()
    r = n / 2
    for y in range(n):
        for x in range(n):
            u, v = abs((x + .5 - r) / r), abs((y + .5 - r) / r)
            if u ** 4 + v ** 4 <= 1:
                px[x, y] = 255
    return m


def mask_round(img, n, kind):
    # Android shows the centre 72/108 of the adaptive canvas
    k = int(S * 18 / 108)
    crop = img.crop((k, k, S - k, S - k)).resize((n * 4, n * 4), Image.LANCZOS)
    if kind == "circle":
        m = Image.new("L", crop.size, 0)
        ImageDraw.Draw(m).ellipse((0, 0, crop.size[0] - 1, crop.size[1] - 1), fill=255)
    else:
        m = squircle_mask(crop.size[0])
    out = Image.new("RGBA", crop.size, (0, 0, 0, 0))
    out.paste(crop, (0, 0), m)
    return out.resize((n, n), Image.LANCZOS)


def ios_round(img, n):
    big = img.resize((n * 4, n * 4), Image.LANCZOS)
    m = Image.new("L", big.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, big.size[0] - 1, big.size[1] - 1), radius=int(big.size[0] * .225), fill=255)
    out = Image.new("RGBA", big.size, (0, 0, 0, 0))
    out.paste(big, (0, 0), m)
    return out.resize((n, n), Image.LANCZOS)


def themed(mono, n, dark):
    # Android 13 themed icon: tinted mono on a tonal disc
    disc, ink = ((0x2B, 0x33, 0x40), (0xC9, 0xD8, 0xF0)) if dark else ((0xD8, 0xE2, 0xF4), (0x22, 0x36, 0x5C))
    k = int(S * 18 / 108)
    a = mono.crop((k, k, S - k, S - k)).resize((n * 4, n * 4), Image.LANCZOS).split()[3]
    base = Image.new("RGBA", a.size, (0, 0, 0, 0))
    ImageDraw.Draw(base).ellipse((0, 0, a.size[0] - 1, a.size[1] - 1), fill=disc + (255,))
    base.paste(Image.new("RGBA", a.size, ink + (255,)), (0, 0), a)
    return base.resize((n, n), Image.LANCZOS)


def font(sz, bold=False):
    p = "/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf" % ("-Bold" if bold else "")
    return ImageFont.truetype(p, sz)


def sheet(results, out="compare.png"):
    LIGHT, DARK = (236, 231, 222), (28, 31, 36)
    rowh, W = 400, 1720
    img = Image.new("RGB", (W, 90 + rowh * len(results)), (250, 248, 244))
    dr = ImageDraw.Draw(img)
    dr.text((40, 26), "The Bible - icon concepts", font=font(30, True), fill=(30, 30, 30))
    heads = [(370, "full icon"), (720, "launcher, light wallpaper"), (1030, "launcher, dark wallpaper"),
             (1340, "masks + themed (mono)")]
    for x, t in heads:
        dr.text((x, 64), t, font=font(16), fill=(110, 110, 110))
    for i, (c, r) in enumerate(results):
        y0 = 90 + i * rowh
        dr.text((40, y0 + 30), c["name"], font=font(30, True), fill=(30, 30, 30))
        dr.text((40, y0 + 72), c["title"], font=font(18), fill=(90, 90, 90))
        full = r["icon.svg"]
        img.paste(ios_round(full, 300).convert("RGB"), (370, y0 + 30), ios_round(full, 300))
        for j, bgc in enumerate([LIGHT, DARK]):
            x = 700 + j * 310
            dr.rectangle((x, y0 + 30, x + 290, y0 + 330), fill=bgc)
            a96 = mask_round(r["adaptive"], 96, "circle")
            a48 = mask_round(r["adaptive"], 48, "circle")
            img.paste(a96, (x + 30, y0 + 60), a96)
            img.paste(a48, (x + 170, y0 + 84), a48)
            i96 = ios_round(full, 96); i48 = ios_round(full, 48)
            img.paste(i96, (x + 30, y0 + 200), i96)
            img.paste(i48, (x + 170, y0 + 224), i48)
        x = 1340
        for k, kind in enumerate(["circle", "squircle"]):
            m = mask_round(r["adaptive"], 150, kind)
            img.paste(m, (x + k * 175, y0 + 30), m)
        for k, dk in enumerate([False, True]):
            bx = x + k * 175
            dr.rectangle((bx, y0 + 200, bx + 150, y0 + 330), fill=DARK if dk else LIGHT)
            t = themed(r["android-monochrome.svg"], 96, dk)
            img.paste(t, (bx + 27, y0 + 217), t)
    img.save(os.path.join(ROOT, out))


if __name__ == "__main__":
    res = [(c, build(c)) for c in CONCEPTS]
    sheet(res)
    print("done")
