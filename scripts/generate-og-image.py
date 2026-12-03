#!/usr/bin/env python3
"""Build a static 1200x630 Open Graph card for icons.sol.new."""

from __future__ import annotations

import io
import json
import math
import subprocess
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "images" / "opengraph.png"
DATA = ROOT / "app" / "icons-data.json"
SVG = ROOT / "package" / "svg"
INTER = Path(
    "/usr/share/fonts/truetype/sand-box/google/Inter/Inter-VariableFont_opsz,wght.ttf"
)

# Featured logos requested for the card.
FEATURED = [
    SVG / "wallets" / "phantom.svg",
    SVG / "dexes" / "jupiter.svg",
    SVG / "platforms" / "bonk.svg",
    SVG / "dexes" / "pump-fun.svg",
    SVG / "wallets" / "solflare.svg",
    SVG / "wallets" / "backpack.svg",
]
SOLANA_MARK = SVG / "platforms" / "solana.svg"
if not SOLANA_MARK.exists():
    SOLANA_MARK = SVG / "core" / "solana.svg"

W, H = 1200, 630
SCALE = 2
SW, SH = W * SCALE, H * SCALE


def load_font(size: int, weight: int) -> ImageFont.FreeTypeFont:
    font = ImageFont.truetype(str(INTER), size)
    try:
        font.set_variation_by_axes([14, weight])
    except Exception:
        pass
    return font


def render_svg(path: Path, size: int) -> Image.Image:
    """Rasterize an SVG. cairosvg first, ImageMagick if the result is empty."""

    def _is_useful(im: Image.Image) -> bool:
        if im.mode != "RGBA":
            im = im.convert("RGBA")
        extrema = im.getextrema()
        alpha_max = extrema[3][1] if len(extrema) > 3 else 255
        if alpha_max < 8:
            return False
        # Almost no unique opaque pixels
        bbox = im.split()[-1].point(lambda a: 255 if a > 8 else 0).getbbox()
        return bbox is not None and (bbox[2] - bbox[0]) > 4 and (bbox[3] - bbox[1]) > 4

    def _from_cairosvg() -> Image.Image | None:
        try:
            import cairosvg

            png = cairosvg.svg2png(
                url=str(path),
                output_width=size,
                output_height=size,
                background_color="rgba(0,0,0,0)",
            )
            im = Image.open(io.BytesIO(png)).convert("RGBA")
            return im if _is_useful(im) else None
        except Exception:
            return None

    def _from_magick() -> Image.Image | None:
        try:
            with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tmp:
                dest = Path(tmp.name)
            subprocess.run(
                [
                    "magick",
                    "-background",
                    "none",
                    str(path),
                    "-resize",
                    f"{size}x{size}",
                    str(dest),
                ],
                check=True,
                capture_output=True,
                timeout=20,
            )
            im = Image.open(dest).convert("RGBA")
            dest.unlink(missing_ok=True)
            return im if _is_useful(im) else None
        except Exception:
            return None

    im = _from_cairosvg() or _from_magick()
    if im is None:
        im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    if im.size != (size, size):
        canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        im.thumbnail((size, size), Image.Resampling.LANCZOS)
        canvas.paste(im, ((size - im.width) // 2, (size - im.height) // 2), im)
        return canvas
    return im


def corners_opaque(im: Image.Image, inset: int = 2, threshold: int = 200) -> bool:
    w, h = im.size
    pts = [
        (inset, inset),
        (w - 1 - inset, inset),
        (inset, h - 1 - inset),
        (w - 1 - inset, h - 1 - inset),
    ]
    return all(im.getpixel(p)[3] >= threshold for p in pts)


def rounded_mask(size: tuple[int, int], radius: int) -> Image.Image:
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size[0] - 1, size[1] - 1), radius=radius, fill=255)
    return mask


def radial_blob(size: tuple[int, int], color: tuple[int, int, int], strength: int) -> Image.Image:
    w, h = size
    cx, cy = w / 2, h / 2
    max_r = math.hypot(cx, cy)
    data = []
    for y in range(h):
        row = []
        for x in range(w):
            d = math.hypot(x - cx, y - cy) / max_r
            a = int(max(0.0, 1.0 - d) ** 2 * strength)
            row.append((*color, a))
        data.extend(row)
    im = Image.new("RGBA", size)
    im.putdata(data)
    return im


def icon_count() -> int:
    if DATA.exists():
        return int(json.loads(DATA.read_text()).get("count") or 0)
    return 0


def compose_tile(svg: Path, tile: int) -> Image.Image:
    tile_bg = (20, 20, 30, 255)
    radius = max(16, tile // 6)
    base = Image.new("RGBA", (tile, tile), (0, 0, 0, 0))
    draw = ImageDraw.Draw(base)
    draw.rounded_rectangle((0, 0, tile - 1, tile - 1), radius=radius, fill=tile_bg)
    # 1px border
    draw.rounded_rectangle(
        (0, 0, tile - 1, tile - 1),
        radius=radius,
        outline=(50, 50, 66, 255),
        width=max(2, tile // 96),
    )

    inner = render_svg(svg, tile)
    if corners_opaque(inner):
        # Full-bleed logos (Solflare, Backpack): clip to the rounded tile.
        clipped = Image.new("RGBA", (tile, tile), (0, 0, 0, 0))
        if inner.size != (tile, tile):
            inner = inner.resize((tile, tile), Image.Resampling.LANCZOS)
        mask = rounded_mask((tile, tile), radius)
        clipped.paste(inner, (0, 0), inner)
        clipped.putalpha(ImageChops_min(clipped.split()[-1], mask) if False else mask)
        # Keep the logo's own alpha inside the rounded rect.
        logo_a = inner.split()[-1]
        clipped.putalpha(_min_l(logo_a, mask) if False else _min_l(ImageChops_or_full(logo_a), mask))
        # Simpler: use rounded mask * logo alpha, then composite over tile.
        out = base.copy()
        icon_layer = Image.new("RGBA", (tile, tile), (0, 0, 0, 0))
        icon_layer.paste(inner, (0, 0), inner)
        icon_layer.putalpha(_min_l(icon_layer.split()[-1], mask))
        out.paste(icon_layer, (0, 0), icon_layer)
        return out

    pad = int(tile * 0.16)
    fit = tile - pad * 2
    icon = render_svg(svg, fit)
    out = base.copy()
    out.paste(icon, (pad, pad), icon)
    return out


def _min_l(a: Image.Image, b: Image.Image) -> Image.Image:
    from PIL import ImageChops

    return ImageChops.darker(a, b)


def ImageChops_or_full(a: Image.Image) -> Image.Image:
    return a


def vertical_gradient(size: tuple[int, int], c1, c2) -> Image.Image:
    w, h = size
    im = Image.new("RGB", size)
    px = im.load()
    for y in range(h):
        t = y / max(h - 1, 1)
        col = tuple(int(c1[i] * (1 - t) + c2[i] * t) for i in range(3))
        for x in range(w):
            px[x, y] = col
    return im


def main() -> None:
    count = icon_count()
    subtitle = f"{count} free SVG & PNG logos" if count else "Free SVG & PNG logos"

    bg = vertical_gradient((SW, SH), (9, 9, 16), (12, 10, 22)).convert("RGBA")

    # Solana-colored glow blobs
    purple = radial_blob((int(SW * 0.85), int(SH * 0.9)), (153, 69, 255), 140)
    green = radial_blob((int(SW * 0.8), int(SH * 0.85)), (20, 241, 149), 90)
    layer = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    layer.paste(purple, (-int(SW * 0.15), -int(SH * 0.25)), purple)
    layer.paste(green, (int(SW * 0.45), int(SH * 0.35)), green)
    layer = layer.filter(ImageFilter.GaussianBlur(80 * SCALE // 2))
    bg = Image.alpha_composite(bg, layer)

    # Subtle grid
    grid = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    g = ImageDraw.Draw(grid)
    step = 48 * SCALE
    for x in range(0, SW, step):
        g.line((x, 0, x, SH), fill=(255, 255, 255, 12), width=1)
    for y in range(0, SH, step):
        g.line((0, y, SW, y), fill=(255, 255, 255, 12), width=1)
    bg = Image.alpha_composite(bg, grid)

    draw = ImageDraw.Draw(bg)

    title_font = load_font(84 * SCALE, 700)
    sub_font = load_font(30 * SCALE, 500)
    url_font = load_font(22 * SCALE, 600)

    # Measure layout to vertically center the stack
    title = "Solana Icons"
    url = "icons.sol.new"
    tw = draw.textlength(title, font=title_font)
    sw_ = draw.textlength(subtitle, font=sub_font)
    uw = draw.textlength(url, font=url_font)

    tile = 112 * SCALE
    gap = 20 * SCALE
    row_w = tile * 6 + gap * 5
    mark = 44 * SCALE
    stack_h = mark + 18 * SCALE + 84 * SCALE + 16 * SCALE + 30 * SCALE + 36 * SCALE + tile + 28 * SCALE + 22 * SCALE
    top = (SH - stack_h) // 2

    # Solana mark
    sol = render_svg(SOLANA_MARK, mark)
    mx = (SW - mark) // 2
    bg.paste(sol, (mx, top), sol)

    ty = top + mark + 18 * SCALE
    # Gradient title via mask
    title_img = Image.new("RGBA", (SW, 110 * SCALE), (0, 0, 0, 0))
    td = ImageDraw.Draw(title_img)
    tx = (SW - tw) // 2
    td.text((tx, 0), title, font=title_font, fill=(255, 255, 255, 255))
    grad = Image.new("RGBA", title_img.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(grad)
    # left-to-right pale lilac -> white -> mint
    for x in range(grad.width):
        t = x / max(grad.width - 1, 1)
        if t < 0.45:
            u = t / 0.45
            col = (
                int(199 + (255 - 199) * u),
                int(180 + (255 - 180) * u),
                int(255),
            )
        else:
            u = (t - 0.45) / 0.55
            col = (
                int(255 + (20 - 255) * u * 0.25),
                int(255 + (241 - 255) * u * 0.25),
                int(255 + (149 - 255) * u * 0.25),
            )
        gd.line((x, 0, x, grad.height), fill=(*col, 255))
    title_mask = title_img.split()[-1]
    grad.putalpha(title_mask)
    bg.paste(grad, (0, ty), grad)

    sy = ty + 92 * SCALE
    sx = (SW - sw_) // 2
    draw.text((sx, sy), subtitle, font=sub_font, fill=(186, 184, 204, 255))

    iy = sy + 30 * SCALE + 36 * SCALE
    ix = (SW - row_w) // 2
    # Soft glow behind tiles
    glow = Image.new("RGBA", (SW, SH), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.rounded_rectangle(
        (ix - 40, iy - 30, ix + row_w + 40, iy + tile + 30),
        radius=40,
        fill=(153, 69, 255, 28),
    )
    glow = glow.filter(ImageFilter.GaussianBlur(24 * SCALE))
    bg = Image.alpha_composite(bg, glow)
    draw = ImageDraw.Draw(bg)

    x = ix
    for svg in FEATURED:
        if not svg.exists():
            raise SystemExit(f"Missing featured icon: {svg}")
        tile_im = compose_tile(svg, tile)
        bg.paste(tile_im, (x, iy), tile_im)
        x += tile + gap

    uy = iy + tile + 28 * SCALE
    ux = (SW - uw) // 2
    draw.text((ux, uy), url, font=url_font, fill=(20, 241, 149, 255))

    out = bg.resize((W, H), Image.Resampling.LANCZOS).convert("RGB")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    out.save(OUT, "PNG", optimize=True)
    print(f"Wrote {OUT} ({OUT.stat().st_size} bytes, count={count})")


if __name__ == "__main__":
    main()
