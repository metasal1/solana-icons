#!/usr/bin/env python3
"""Lossless-leaning SVG slim: extract mislabeled vectors, recompress PNG-in-SVG, then SVGO."""
from __future__ import annotations

import base64
import hashlib
import io
import json
import re
import shutil
import struct
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SVG_DIR = ROOT / "svg"
MAX_DIM = 512
PNGQUANT_QUALITY = "80-95"
DATA_URI_RE = re.compile(
    r"(data:image/)([a-zA-Z0-9+.-]+)(;base64,)([A-Za-z0-9+/=\s]+)",
    re.I,
)


def png_dims(raw: bytes):
    if len(raw) < 24:
        return None
    if raw[:8] == b"\x89PNG\r\n\x1a\n" or raw[:8] == b"PNG\r\n\x1a\n\x00":
        # standard IHDR at 16, or missing 0x89 so offsets shift by 1
        off = 16 if raw[:8] == b"\x89PNG\r\n\x1a\n" else 15
        if len(raw) >= off + 8:
            return struct.unpack(">II", raw[off : off + 8])
    return None


def extract_inner_svg(raw: bytes) -> bytes | None:
    start = raw.find(b"<svg")
    end = raw.rfind(b"</svg>")
    if start >= 0 and end > start:
        inner = raw[start : end + 6]
        # Only treat as a real embedded vector if it is a small fraction of the file
        # (otherwise this is just an SVG wrapper around a raster).
        if len(inner) < min(len(raw) * 0.5, 200_000) and (
                b"<path" in inner or b"<g " in inner or b"<g>" in inner or b"<circle" in inner
            ):
            # Don't extract if the inner svg itself is a png-in-svg wrapper
            if b"data:image/" in inner:
                return None
            return inner
    return None


def is_xml_svg(raw: bytes) -> bool:
    s = raw.lstrip()
    return s.startswith(b"<") or s.startswith(b"<?")


def optimize_png(raw: bytes) -> tuple[bytes, str, dict]:
    im = Image.open(io.BytesIO(raw))
    im.load()
    orig_size = im.size
    if im.mode not in ("RGB", "RGBA", "P", "L", "LA"):
        im = im.convert("RGBA")
    elif im.mode == "P":
        im = im.convert("RGBA") if "transparency" in im.info else im.convert("RGB")
    maxd = max(im.size)
    resized = False
    if maxd > MAX_DIM:
        scale = MAX_DIM / maxd
        new = (max(1, round(im.width * scale)), max(1, round(im.height * scale)))
        im = im.resize(new, Image.Resampling.LANCZOS)
        resized = True

    # Always go through a clean PNG first
    buf = io.BytesIO()
    im.save(buf, format="PNG", optimize=True, compress_level=9)
    cleaned = buf.getvalue()

    with tempfile.TemporaryDirectory() as td:
        src = Path(td) / "in.png"
        dst = Path(td) / "out.png"
        src.write_bytes(cleaned)
        proc = subprocess.run(
            [
                "pngquant",
                f"--quality={PNGQUANT_QUALITY}",
                "--speed",
                "1",
                "--force",
                "--output",
                str(dst),
                str(src),
            ],
            capture_output=True,
        )
        quantized = dst.read_bytes() if proc.returncode == 0 and dst.exists() else cleaned

    # Also try WebP at high quality for photographic / hard-to-compress logos.
    webp_buf = io.BytesIO()
    im_w = im.convert("RGBA")
    im_w.save(webp_buf, format="WEBP", quality=90, method=6)
    webp = webp_buf.getvalue()

    png_best = min([cleaned, quantized] if proc.returncode == 0 else [cleaned], key=len)
    # Prefer PNG unless WebP is at least 20% smaller (broad SVG <image> compatibility).
    if len(webp) <= int(len(png_best) * 0.8):
        best, fmt = webp, "webp"
    else:
        best, fmt = png_best, "png"
    # Never grow the original payload
    if len(best) >= len(raw) and not resized:
        best, fmt = raw, "png"

    meta = {
        "orig_px": list(orig_size),
        "out_px": list(im.size),
        "resized": resized,
        "orig_png": len(raw),
        "cleaned_png": len(cleaned),
        "quantized_png": len(quantized) if proc.returncode == 0 else None,
        "webp_q90": len(webp),
        "chosen_fmt": fmt,
        "chosen_bytes": len(best),
        "pngquant_ok": proc.returncode == 0,
    }
    return best, fmt, meta


def replace_data_uri(svg_text: str, payload: bytes, fmt: str) -> str:
    b64 = base64.b64encode(payload).decode("ascii")
    def _sub(m):
        return f"{m.group(1)}{fmt}{m.group(3)}{b64}"
    new, n = DATA_URI_RE.subn(_sub, svg_text, count=1)
    if n != 1:
        raise RuntimeError("expected exactly one data URI to replace")
    return new


def run_svgo(path: Path) -> None:
    cfg = ROOT / "svgo.config.cjs"
    proc = subprocess.run(
        ["svgo", "--multipass", "--config", str(cfg), str(path), "-o", str(path)],
        capture_output=True,
        text=True,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"svgo failed on {path}: {proc.stderr or proc.stdout}")


def main() -> int:
    report = []
    files = sorted(SVG_DIR.rglob("*.svg"))
    # content-hash cache so duplicate category copies stay identical
    cache: dict[str, tuple[bytes, dict]] = {}

    for path in files:
        rel = str(path.relative_to(SVG_DIR))
        raw = path.read_bytes()
        digest = hashlib.sha256(raw).hexdigest()
        before = len(raw)
        rec = {"path": rel, "before": before, "actions": []}

        if digest in cache:
            out, meta = cache[digest]
            path.write_bytes(out)
            rec["actions"] = ["dedup-copy"] + meta.get("actions", [])
            rec["after"] = len(out)
            rec["meta"] = {k: v for k, v in meta.items() if k != "actions"}
            report.append(rec)
            continue

        actions = []
        data = raw

        if not is_xml_svg(data):
            inner = extract_inner_svg(data)
            if inner:
                data = inner
                actions.append("extract-embedded-vector")
            else:
                rec["actions"] = ["skipped-non-xml"]
                rec["after"] = before
                report.append(rec)
                cache[digest] = (raw, {"actions": rec["actions"]})
                continue

        text = data.decode("utf-8", "replace")
        m = DATA_URI_RE.search(text)
        if m:
            b64 = re.sub(r"\s+", "", m.group(4))
            try:
                payload = base64.b64decode(b64)
            except Exception as e:
                rec["actions"] = [f"b64-decode-failed:{e}"]
                rec["after"] = len(data)
                report.append(rec)
                cache[digest] = (data, {"actions": rec["actions"]})
                continue
            new_payload, fmt, meta = optimize_png(payload)
            rec["raster"] = meta
            if len(new_payload) < len(payload) or (meta.get("resized") and len(new_payload) <= len(payload)):
                text = replace_data_uri(text, new_payload, fmt)
                data = text.encode("utf-8")
                actions.append(f"recompress-{fmt}")
            else:
                actions.append("raster-already-small")
                data = text.encode("utf-8")

        # Write then SVGO in place
        path.write_bytes(data)
        try:
            run_svgo(path)
            actions.append("svgo")
        except Exception as e:
            actions.append(f"svgo-failed:{e}")
        out = path.read_bytes()
        rec["actions"] = actions
        rec["after"] = len(out)
        cache[digest] = (out, {**rec, "actions": actions})
        report.append(rec)

    summary = {
        "files": len(report),
        "before_bytes": sum(r["before"] for r in report),
        "after_bytes": sum(r["after"] for r in report),
        "action_counts": {},
    }
    from collections import Counter
    c = Counter()
    for r in report:
        for a in r["actions"]:
            c[a] += 1
    summary["action_counts"] = dict(c)
    out_path = Path("/tmp/svg-optimize-report.json")
    out_path.write_text(json.dumps({"summary": summary, "files": report}, indent=2))
    print(json.dumps(summary, indent=2))
    print(f"wrote {out_path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
