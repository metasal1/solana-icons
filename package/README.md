# solana-icons

Open-source icon library for the Solana ecosystem.

- Site: https://icons.sol.new
- Repo: https://github.com/metasal1/solana-icons

## Install

```bash
npm i solana-icons
```

## Usage

ES modules:

```js
import { icons, categories, webpIcons, wallets_phantom } from 'solana-icons';

wallets_phantom.name;     // 'phantom'
wallets_phantom.category; // 'wallets'
wallets_phantom.svg;      // SVG markup string
icons['wallets/phantom'].svg;
categories;               // ['brand', 'core', ...]
```

CommonJS:

```js
const { icons, categories, webpIcons, wallets_phantom } = require('solana-icons');
```

Raw SVG files are also published and can be resolved via the package export:

```js
// Node.js 20+
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const phantomPath = require.resolve('solana-icons/svg/wallets/phantom.svg');
```

`webpIcons` entries are `{ name, category, webp }` where `webp` is a base64-encoded WebP image.

## License

MIT
