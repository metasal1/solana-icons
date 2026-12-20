#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const SVG_DIR = path.join(__dirname, '..', 'svg');
const DIST_DIR = path.join(__dirname, '..', 'dist');
const META_FILE = path.join(__dirname, '..', 'meta.json');

function loadMeta() {
  if (!fs.existsSync(META_FILE)) return {};
  const raw = JSON.parse(fs.readFileSync(META_FILE, 'utf-8'));
  return raw.icons || raw;
}

function attachMeta(icon, key, meta) {
  const rec = meta[key] || meta[icon.name];
  if (!rec || typeof rec !== 'object') return icon;
  if (rec.url) icon.url = rec.url;
  if (rec.brandKit) icon.brandKit = rec.brandKit;
  return icon;
}

// Clean and create dist directory
if (fs.existsSync(DIST_DIR)) {
  fs.rmSync(DIST_DIR, { recursive: true });
}
fs.mkdirSync(DIST_DIR, { recursive: true });

// Collect all icons
const meta = loadMeta();
const icons = {};
const categories = fs.readdirSync(SVG_DIR).filter(item => {
  const itemPath = path.join(SVG_DIR, item);
  return fs.statSync(itemPath).isDirectory();
}).sort((a, b) => (a === "decommissioned" ? 1 : b === "decommissioned" ? -1 : a.localeCompare(b)));

for (const category of categories) {
  const categoryPath = path.join(SVG_DIR, category);
  const files = fs.readdirSync(categoryPath).filter(file => file.endsWith('.svg'));
  
  for (const file of files) {
    const filePath = path.join(categoryPath, file);
    const svgContent = fs.readFileSync(filePath, 'utf-8');
    const iconName = file.replace('.svg', '');
    const key = `${category}/${iconName}`;
    
    icons[key] = attachMeta({
      name: iconName,
      category,
      svg: svgContent
    }, key, meta);
  }
}

// Collect webp icons
const webpIcons = {};
const WEBP_DIR = path.join(__dirname, '..', 'webp');
if (fs.existsSync(WEBP_DIR)) {
  const webpCategories = fs.readdirSync(WEBP_DIR).filter(item =>
    fs.statSync(path.join(WEBP_DIR, item)).isDirectory()
  );
  for (const category of webpCategories) {
    const categoryPath = path.join(WEBP_DIR, category);
    const files = fs.readdirSync(categoryPath).filter(f => f.endsWith('.webp'));
    for (const file of files) {
      const filePath = path.join(categoryPath, file);
      const iconName = file.replace('.webp', '');
      const key = `${category}/${iconName}`;
      webpIcons[key] = {
        name: iconName,
        category,
        webp: fs.readFileSync(filePath).toString('base64')
      };
    }
  }
}

// One data module with a single copy of each icon object.
// Named exports and the icons record share the same object references,
// and CJS/ESM wrappers both load that one file instead of inlining twice.
const named = {};
for (const [key, icon] of Object.entries(icons)) {
  named[key.replace(/[^a-zA-Z0-9]/g, '_')] = icon;
}

const dataModule = `// Generated file - do not edit
const icons = ${JSON.stringify(icons)};
const categories = ${JSON.stringify(categories)};
const webpIcons = ${JSON.stringify(webpIcons)};
const named = {};
for (const key of Object.keys(icons)) {
  named[key.replace(/[^a-zA-Z0-9]/g, '_')] = icons[key];
}
module.exports = { named, icons, categories, webpIcons };
`;
fs.writeFileSync(path.join(DIST_DIR, 'data.js'), dataModule);

const cjsIndex = `// Generated file - do not edit
const { named, icons, categories, webpIcons } = require('./data.js');
Object.assign(exports, named);
exports.icons = icons;
exports.categories = categories;
exports.webpIcons = webpIcons;
`;
fs.writeFileSync(path.join(DIST_DIR, 'index.js'), cjsIndex);

const esmNamed = Object.keys(named)
  .map((varName) => `export const ${varName} = named.${varName};`)
  .join('\n');

const esmIndex = `// Generated file - do not edit
import { createRequire } from 'module';
const { named, icons, categories, webpIcons } = createRequire(import.meta.url)('./data.js');
${esmNamed}

export { icons, categories, webpIcons };
`;
fs.writeFileSync(path.join(DIST_DIR, 'index.mjs'), esmIndex);

// Generate TypeScript definitions
const tsInterface = `// Generated file - do not edit
export interface Icon {
  name: string;
  category: string;
  svg: string;
  url?: string;
  brandKit?: string;
}

export type IconKey = ${Object.keys(icons).map(k => `'${k}'`).join(' | ')};

${Object.entries(icons).map(([key]) => {
  const varName = key.replace(/[^a-zA-Z0-9]/g, '_');
  return `export declare const ${varName}: Icon;`;
}).join('\n')}

export declare const icons: Record<IconKey, Icon>;
export declare const categories: string[];

export interface WebpIcon {
  name: string;
  category: string;
  webp: string;
}

export declare const webpIcons: Record<string, WebpIcon>;
`;

fs.writeFileSync(path.join(DIST_DIR, 'index.d.ts'), tsInterface);

console.log(`✅ Built ${Object.keys(icons).length} icons across ${categories.length} categories`);
console.log(`📦 Output: dist/data.js, dist/index.js, dist/index.mjs, dist/index.d.ts`);
