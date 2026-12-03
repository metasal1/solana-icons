#!/usr/bin/env python3
"""
Collect official website (and known brand-kit) URLs for icons.

Sources: Jupiter platform-list (links.website), DefiLlama protocol URLs,
and a curated set of well-known official sites / brand kits.

Only URLs that HTTP-resolve are written. This script is not part of the
site build; run it when refreshing package/meta.json.
"""

from __future__ import annotations

import json
import re
import ssl
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SVG = ROOT / "package" / "svg"
OUT = ROOT / "package" / "meta.json"
JUP_CACHE = Path("/tmp/icon-url-src/jup/src/platforms")
JUP_JSON = Path("/tmp/icon-url-src/jup-websites.json")
LLAMA = Path("/tmp/icon-url-src/llama-protocols.json")
CACHE_DIR = Path("/tmp/icon-url-src")

UA = "Mozilla/5.0 (compatible; solana-icons-link-check/1.0; +https://icons.sol.new)"

# Official sites / brand kits we already know. Used to fill gaps and
# to attach brand-kit pages. Still HTTP-verified before writing.
KNOWN: dict[str, dict[str, str]] = {
    # Solana brand marks
    "brand/kingmade-by-solana": {"url": "https://solana.com", "brandKit": "https://solana.com/branding"},
    "brand/opos-color": {"url": "https://solana.com", "brandKit": "https://solana.com/branding"},
    "brand/opos-white": {"url": "https://solana.com", "brandKit": "https://solana.com/branding"},
    "brand/powered-by-color": {"url": "https://solana.com", "brandKit": "https://solana.com/branding"},
    "brand/powered-by-white": {"url": "https://solana.com", "brandKit": "https://solana.com/branding"},
    "brand/stacked-white": {"url": "https://solana.com", "brandKit": "https://solana.com/branding"},
    "core/solana": {"url": "https://solana.com", "brandKit": "https://solana.com/branding"},
    "platforms/solana": {"url": "https://solana.com", "brandKit": "https://solana.com/branding"},
    # Wallets
    "wallets/atomic-wallet": {"url": "https://atomicwallet.io"},
    "wallets/brave": {"url": "https://brave.com"},
    "wallets/enkrypt": {"url": "https://www.enkrypt.com"},
    "wallets/exodus": {"url": "https://www.exodus.com", "brandKit": "https://www.exodus.com/brand"},
    "wallets/imtoken": {"url": "https://token.im"},
    "wallets/ledger": {"url": "https://www.ledger.com"},
    "wallets/metamask": {"url": "https://metamask.io"},
    "wallets/nightly": {"url": "https://nightly.app"},
    "wallets/safepal-wallet": {"url": "https://www.safepal.com"},
    "wallets/trezor": {"url": "https://trezor.io"},
    "wallets/trust-wallet": {"url": "https://trustwallet.com"},
    "wallets/walletconnect": {"url": "https://walletconnect.com"},
    "wallets/xdefi": {"url": "https://www.ctrl.xyz"},
    "wallets/zengo": {"url": "https://zengo.com"},
    "wallets/zerion": {"url": "https://zerion.io"},
    "wallets/solflare": {"url": "https://app.solflare.com"},
    "platforms/solflare": {"url": "https://app.solflare.com"},
    "dexes/pump-fun": {"url": "https://pump.fun"},
    # Infra / payments / social / protocols
    "infrastructure/chainlink": {"url": "https://chain.link"},
    "infrastructure/helium-mobile": {"url": "https://hellohelium.com"},
    "infrastructure/triton": {"url": "https://triton.one"},
    "payments/ethena": {"url": "https://ethena.fi"},
    "payments/usdc": {"url": "https://www.circle.com/usdc"},
    "payments/pyusd": {"url": "https://www.paxos.com/pyusd"},
    "protocols/bonfida": {"url": "https://www.sns.id"},
    "social/colosseum": {"url": "https://colosseum.org"},
    "social/dialect": {"url": "https://www.dialect.to"},
    "social/superteam": {"url": "https://superteam.fun"},
    # Well-known platforms missing from Jupiter/Llama name match
    "platforms/ackee-blockchain": {"url": "https://ackee.xyz"},
    "platforms/alchemy": {"url": "https://www.alchemy.com"},
    "platforms/allnodes": {"url": "https://www.allnodes.com"},
    "platforms/anoma": {"url": "https://anoma.net"},
    "platforms/banxa": {"url": "https://banxa.com"},
    "platforms/blockworks": {"url": "https://blockworks.co"},
    "platforms/brevan-howard": {"url": "https://www.brevanhoward.com"},
    "platforms/cherry-servers": {"url": "https://www.cherryservers.com"},
    "platforms/citi": {"url": "https://www.citi.com"},
    "platforms/clickhouse": {"url": "https://clickhouse.com"},
    "platforms/deel": {"url": "https://www.deel.com"},
    "platforms/doublezero": {"url": "https://doublezero.xyz"},
    "platforms/fogo": {"url": "https://www.fogo.io"},
    "platforms/frodobots": {"url": "https://www.frodobots.com"},
    "platforms/gate-io": {"url": "https://www.gate.io"},
    "platforms/gibwork": {"url": "https://gib.work"},
    "platforms/lifi": {"url": "https://li.fi"},
    "platforms/moneygram": {"url": "https://www.moneygram.com"},
    "platforms/morgan-stanley": {"url": "https://www.morganstanley.com"},
    "platforms/nodit": {"url": "https://nodit.io"},
    "platforms/openmined": {"url": "https://www.openmined.org"},
    "platforms/opensea": {"url": "https://opensea.io"},
    "platforms/quicknode": {"url": "https://www.quicknode.com"},
    "platforms/render-network": {"url": "https://rendernetwork.com"},
    "platforms/reown": {"url": "https://reown.com"},
    "platforms/safepal": {"url": "https://www.safepal.com"},
    "platforms/samoyedcoin": {"url": "https://samoyedcoin.com"},
    "platforms/sec3": {"url": "https://www.sec3.dev"},
    "platforms/sidley": {"url": "https://www.sidley.com"},
    "platforms/societe-generale": {"url": "https://www.societegenerale.com"},
    "platforms/solana-playground": {"url": "https://beta.solpg.io"},
    "platforms/solanafloor": {"url": "https://solanafloor.com"},
    "platforms/spx6900": {"url": "https://www.spx6900.com"},
    "platforms/state-street": {"url": "https://www.statestreet.com"},
    "platforms/superteam-usa": {"url": "https://us.superteam.fun"},
    "platforms/teraswitch": {"url": "https://teraswitch.com"},
    "platforms/vybe-network": {"url": "https://www.vybenetwork.com"},
    "platforms/dfdv": {"url": "https://www.dfdv.com"},
    "platforms/pipe-network": {"url": "https://www.pipe.network"},
}

# Extra name aliases used only for Jupiter / Llama lookup.
ALIASES = {
    "trust-wallet": ["trustwallet", "trust"],
    "safepal-wallet": ["safepal"],
    "atomic-wallet": ["atomicwallet", "atomic"],
    "gate-io": ["gateio", "gate"],
    "helium-mobile": ["heliummobile", "helium"],
    "render-network": ["rendernetwork", "render"],
    "vybe-network": ["vybenetwork", "vybe"],
    "pipe-network": ["pipenetwork", "pipe"],
    "media-network": ["medianetwork"],
    "ackee-blockchain": ["ackee", "ackeeblockchain"],
    "solana-playground": ["solanaplayground", "solpg"],
    "pump-fun": ["pumpfun", "pump.fun"],
    "bonk-fun": ["bonkfun"],
    "imtoken": ["imtoken"],
    "walletconnect": ["walletconnect"],
}

CTX = ssl.create_default_context()


def norm(name: str) -> str:
    return re.sub(r"[^a-z0-9]", "", name.lower())


def clean_url(url: str | None) -> str | None:
    if not url:
        return None
    url = url.strip()
    if not url or url in ("-", "n/a", "null"):
        return None
    if url.startswith("//"):
        url = "https:" + url
    if not re.match(r"^https?://", url, re.I):
        return None
    return url


def list_svgs() -> list[tuple[str, str]]:
    icons = []
    for cat in sorted(p.name for p in SVG.iterdir() if p.is_dir()):
        for f in sorted((SVG / cat).glob("*.svg")):
            icons.append((cat, f.stem))
    return icons


def unique_icons(all_icons: list[tuple[str, str]]) -> list[tuple[str, str]]:
    claimed = set()
    out = []
    for cat, name in all_icons:
        if cat == "platforms":
            continue
        out.append((cat, name))
        claimed.add(norm(name))
    for cat, name in all_icons:
        if cat != "platforms":
            continue
        if norm(name) in claimed:
            continue
        out.append((cat, name))
        claimed.add(norm(name))
    return out


def load_jupiter() -> dict[str, dict]:
    rows = []
    if JUP_JSON.exists():
        rows = json.loads(JUP_JSON.read_text())
    elif JUP_CACHE.exists():
        id_re = re.compile(r'\bid:\s*"([^"]+)"')
        web_re = re.compile(r'website:\s*"([^"]+)"')
        name_re = re.compile(r'\bname:\s*"([^"]+)"')
        for p in JUP_CACHE.glob("*.ts"):
            t = p.read_text()
            ids = id_re.findall(t)
            webs = web_re.findall(t)
            names = name_re.findall(t)
            pid = ids[0] if ids else p.stem
            if pid == "index" or p.name == "index.ts":
                continue
            rows.append(
                {
                    "id": pid,
                    "name": names[0] if names else pid,
                    "website": webs[0] if webs else None,
                }
            )
    by: dict[str, dict] = {}
    for row in rows:
        url = clean_url(row.get("website"))
        if not url:
            continue
        rec = {"id": row["id"], "name": row.get("name") or row["id"], "url": url, "src": "jupiter"}
        for k in (row["id"], row.get("name") or ""):
            if k:
                by.setdefault(norm(k), rec)
    return by


def load_llama() -> tuple[dict[str, dict], dict[str, dict]]:
    if not LLAMA.exists():
        return {}, {}
    data = json.loads(LLAMA.read_text())
    sol, all_ = {}, {}
    for p in data:
        url = clean_url(p.get("url"))
        if not url:
            continue
        on_sol = "Solana" in (p.get("chains") or []) or p.get("chain") == "Solana"
        rec = {
            "id": p.get("slug") or p.get("name"),
            "name": p.get("name"),
            "url": url,
            "src": "defillama",
            "on_sol": on_sol,
        }
        keys = [p.get("slug"), p.get("name"), p.get("gecko_id"), p.get("symbol")]
        for k in keys:
            if not k or k in ("-", "null"):
                continue
            nk = norm(str(k))
            if len(nk) < 2:
                continue
            all_.setdefault(nk, rec)
            if on_sol:
                sol.setdefault(nk, rec)
    return sol, all_


def lookup_keys(name: str) -> list[str]:
    keys = [norm(name)]
    for alias in ALIASES.get(name, []):
        k = norm(alias)
        if k not in keys:
            keys.append(k)
    return keys


def pick_source(name: str, jup: dict, llama_sol: dict, llama_all: dict) -> dict | None:
    keys = lookup_keys(name)
    for k in keys:
        if k in jup:
            return jup[k]
    for k in keys:
        if k in llama_sol:
            return llama_sol[k]
    # Non-Solana Llama only if the key is reasonably specific (len>=4)
    # and not a generic token ticker collision.
    for k in keys:
        if len(k) >= 4 and k in llama_all:
            return llama_all[k]
    return None


def verify_url(url: str, timeout: float = 12.0) -> tuple[str, bool, int | None, str]:
    """Return (url, ok, status, reason). Accept 2xx/3xx and 401/403/429 (host exists)."""

    def attempt(method: str, u: str) -> tuple[int | None, str]:
        req = urllib.request.Request(
            u,
            method=method,
            headers={
                "User-Agent": UA,
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout, context=CTX) as resp:
                return resp.getcode(), "ok"
        except urllib.error.HTTPError as e:
            return e.code, f"HTTP {e.code}"
        except Exception as e:
            return None, type(e).__name__ + ": " + str(e)[:120]

    code, reason = attempt("HEAD", url)
    if code in (405, 403, 400, 501, None) or (code is not None and code >= 500):
        code2, reason2 = attempt("GET", url)
        if code2 is not None:
            code, reason = code2, reason2
    ok = code is not None and (
        200 <= code < 400 or code in (401, 403, 429)
    )
    return url, ok, code, reason


def main() -> int:
    all_icons = list_svgs()
    uniq = unique_icons(all_icons)
    jup = load_jupiter()
    llama_sol, llama_all = load_llama()
    print(f"svg={len(all_icons)} unique={len(uniq)} jup={len(jup)} llama_sol={len(llama_sol)}")

    candidates: dict[str, dict] = {}  # key -> {url, brandKit?, src}
    for cat, name in all_icons:
        key = f"{cat}/{name}"
        rec: dict[str, str] = {}
        src = pick_source(name, jup, llama_sol, llama_all)
        if src and src.get("url"):
            rec["url"] = src["url"]
            rec["src"] = src["src"]
        known = KNOWN.get(key)
        if known:
            if known.get("url"):
                rec["url"] = known["url"]
                rec["src"] = rec.get("src") or "known"
                if "url" in known:
                    rec["src"] = "known" if not src else rec.get("src", "known")
                    # Prefer known official homepage when provided
                    rec["url"] = known["url"]
                    rec["src"] = "known"
            if known.get("brandKit"):
                rec["brandKit"] = known["brandKit"]
        if rec.get("url") or rec.get("brandKit"):
            candidates[key] = rec

    urls = sorted({u for rec in candidates.values() for u in (rec.get("url"), rec.get("brandKit")) if u})
    print(f"unique URLs to verify: {len(urls)}")

    results: dict[str, tuple[bool, int | None, str]] = {}
    with ThreadPoolExecutor(max_workers=24) as ex:
        futs = {ex.submit(verify_url, u): u for u in urls}
        done = 0
        for fut in as_completed(futs):
            url, ok, code, reason = fut.result()
            results[url] = (ok, code, reason)
            done += 1
            if done % 50 == 0 or done == len(urls):
                print(f"  verified {done}/{len(urls)}")

    meta: dict[str, dict[str, str]] = {}
    dropped = []
    for key, rec in sorted(candidates.items()):
        out: dict[str, str] = {}
        url = rec.get("url")
        kit = rec.get("brandKit")
        if url:
            ok, code, reason = results.get(url, (False, None, "missing"))
            if ok:
                out["url"] = url
            else:
                dropped.append((key, "url", url, code, reason))
        if kit:
            ok, code, reason = results.get(kit, (False, None, "missing"))
            if ok:
                out["brandKit"] = kit
            else:
                dropped.append((key, "brandKit", kit, code, reason))
        if out:
            meta[key] = out

    OUT.write_text(json.dumps(meta, indent=2, sort_keys=True) + "\n")

    uniq_keys = {f"{c}/{n}" for c, n in uniq}
    uniq_with = sum(1 for k in uniq_keys if k in meta and meta[k].get("url"))
    uniq_kit = sum(1 for k in uniq_keys if k in meta and meta[k].get("brandKit"))
    print(f"wrote {OUT} entries={len(meta)}")
    print(f"unique coverage: {uniq_with}/{len(uniq)} have url, {uniq_kit} have brandKit")
    print(f"dropped {len(dropped)} unverified fields")
    for row in dropped[:30]:
        print("  drop", row)

    report = {
        "unique_total": len(uniq),
        "unique_with_url": uniq_with,
        "unique_with_brandKit": uniq_kit,
        "all_svg": len(all_icons),
        "meta_entries": len(meta),
        "dropped": [
            {"key": a, "field": b, "url": c, "status": d, "reason": e} for a, b, c, d, e in dropped
        ],
        "samples": {k: meta[k] for k in list(meta)[:8]},
    }
    (CACHE_DIR / "meta-report.json").write_text(json.dumps(report, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
