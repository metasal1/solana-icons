# sol-new-icons-redirect

Cloudflare Worker that 301-redirects `https://sol.new/icons` (and every subpath) to `https://icons.sol.new`, preserving the remainder of the path and the query string.

| Request | Location |
|---|---|
| `https://sol.new/icons` | `https://icons.sol.new/` |
| `https://sol.new/icons/` | `https://icons.sol.new/` |
| `https://sol.new/icons/foo/bar.svg?x=1` | `https://icons.sol.new/foo/bar.svg?x=1` |

`https://sol.new/`, `https://sol.new/iconsxyz`, and every other path are not handled by this Worker (route patterns are `sol.new/icons` and `sol.new/icons/*` only, plus the same two on `www.sol.new`). The Worker also pass-throughs with `fetch(request)` if it is ever invoked for another path.

The apex `sol.new` site is the `sol-new` Worker (custom domain). These more-specific routes take precedence for `/icons` and `/icons/*` only.

## Deploy

From this directory, with the METASAL Cloudflare credentials:

```bash
npm test
npx wrangler deploy
```
