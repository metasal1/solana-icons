# Contributing

The canonical repository is https://github.com/metasal1/solana-icons. The live site is https://icons.sol.new.

## Adding an icon

1. Add a clean, optimized SVG at `package/svg/{category}/{name}.svg`.
   - Categories: `brand`, `core`, `dexes`, `gaming`, `infrastructure`, `nft`, `payments`, `platforms`, `protocols`, `social`, `wallets`
   - Lowercase, hyphenated names, for example `wallets/phantom.svg` or `dexes/jupiter.svg`
   - Prefer a 24×24 viewBox, a minimal flat style, and a 2px stroke where it applies
   - Remove unnecessary attributes
2. Optionally add official links in `package/meta.json`, keyed by `{category}/{name}`:
   ```json
   { "wallets/phantom": { "url": "https://phantom.com", "brandKit": "https://example.com/brand" } }
   ```
   `url` is the project's official website; `brandKit` is a brand or press-kit page when one exists. Only include URLs you have verified. Leave a field out rather than guessing.
3. Regenerate site metadata:
   ```bash
   node scripts/generate-icons-data.js
   ```
   This writes `app/icons-data.json` (the unique icon list and count used at build time, including any official links) and stamps that count into `public/llms.txt`, `public/llms-full.txt`, and the README. Category folder names stay lowercase (`nft`, `dexes`); the site and docs display them as NFT and DEXes. A project that already exists in a more specific category is not listed again under `platforms/`. The Open Graph image is regenerated at build time from the live icon count.
4. Open a pull request against `main` on `metasal1/solana-icons` with a clear description, plus source or attribution if required.
5. After the PR is merged to `main`, production is shipped from the `main` tree with:
   ```bash
   npm run deploy
   ```
   That runs `opennextjs-cloudflare build` and `wrangler deploy`. Do not push `main` directly, and do not create or link a Vercel project.

## License

All icons must be MIT compatible or original work. Include attribution in the PR if required.
