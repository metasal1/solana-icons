# Solana Icons

Open-source icon library for the Solana ecosystem.

> **Canonical repository:** https://github.com/metasal1/solana-icons. This is the source for https://icons.sol.new. The `metasolbot/solana-icons` repository tracks this one.

**Live (canonical):** https://icons.sol.new  
**Worker:** `solana-icons` · Cloudflare OpenNext  
**Repo:** https://github.com/metasal1/solana-icons  
**Icons:** 610 unique

> **Deploy is Cloudflare only.** Do not create or link a Vercel project.

## Deep links

Every icon has a shareable page at `https://icons.sol.new/icon/<category>/<name>`, for example
`/icon/wallets/phantom` or `/icon/dexes/jupiter`. `/icon/<name>` redirects to the canonical URL.
Each page has its own title, canonical URL and Open Graph card (generated at build time by
`scripts/generate-icon-og.py` into the git-ignored `public/og/`). All icon pages are in `sitemap.xml`.

## Dev

```bash
npm run dev
```

## Deploy (production)

```bash
export CLOUDFLARE_API_TOKEN=$(tr -d '\n' < ~/.credentials/cloudflare-workers-token.txt)
npm run deploy   # opennextjs-cloudflare build && wrangler deploy
```

Ship flow: branch → PR → merge → `npm run deploy` from `main` tree. Never push main directly.

## Package

```bash
npm i solana-icons
npm run build:package
```

## Scripts

| Script | Purpose |
|--------|---------|
| `npm run deploy` | Build + wrangler Workers deploy |
| `npm run build:cf` | OpenNext build only |
| `node package/scripts/scrape-and-categorize.js` | Jupiter platform-list + categories |
| `node scripts/generate-icons-data.js` | Static icon metadata for Workers |
| `python3 scripts/generate-icon-og.py` | Per-icon OG cards into `public/og/` (run by build) |

## License

MIT — see `LICENSE` and `CONTRIBUTING.md`.
