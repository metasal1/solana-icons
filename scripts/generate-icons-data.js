#!/usr/bin/env node
/**
 * Generate static icon metadata for OpenNext Workers
 * (no runtime fs.readdir of public/svg).
 *
 * Prefer specific categories over flat `platforms/` so "All"
 * does not double-list the same project.
 */
const fs = require("fs");
const path = require("path");

const root = process.cwd();
const svgDir = path.join(root, "package", "svg");
const outFile = path.join(root, "app", "icons-data.json");

const CATEGORY_LABELS = { nft: "NFT", dexes: "DEXes", decommissioned: "Decommissioned" };

function categoryLabel(category) {
  const key = String(category || "").toLowerCase();
  if (CATEGORY_LABELS[key]) return CATEGORY_LABELS[key];
  if (!category) return category;
  return category.charAt(0).toUpperCase() + category.slice(1);
}

function loadMeta() {
  const metaFile = path.join(root, "package", "meta.json");
  if (!fs.existsSync(metaFile)) return {};
  const raw = JSON.parse(fs.readFileSync(metaFile, "utf8"));
  return raw.icons || raw;
}

function attachMeta(icon, meta) {
  const rec = meta[`${icon.category}/${icon.name}`] || meta[icon.name];
  if (!rec || typeof rec !== "object") return icon;
  const out = { ...icon };
  if (rec.url) out.url = rec.url;
  if (rec.brandKit) out.brandKit = rec.brandKit;
  return out;
}


function normalizeName(name) {
  return name.toLowerCase().replace(/[-_]/g, "");
}

function walk() {
  if (!fs.existsSync(svgDir)) {
    throw new Error(`Missing ${svgDir}`);
  }

  const categories = fs
    .readdirSync(svgDir)
    .filter((item) => fs.statSync(path.join(svgDir, item)).isDirectory())
    .sort((a, b) => (a === "decommissioned" ? 1 : b === "decommissioned" ? -1 : a.localeCompare(b)));

  const byCat = {};
  for (const category of categories) {
    const categoryPath = path.join(svgDir, category);
    byCat[category] = fs
      .readdirSync(categoryPath)
      .filter((file) => file.endsWith(".svg"))
      .sort()
      .map((file) => ({
        name: file.replace(/\.svg$/, ""),
        category,
        path: `/svg/${category}/${file}`,
      }));
  }

  const icons = [];
  const claimed = new Set();

  // Specific categories first (not platforms)
  for (const category of categories) {
    if (category === "platforms") continue;
    for (const icon of byCat[category] || []) {
      icons.push(icon);
      claimed.add(normalizeName(icon.name));
    }
  }

  // platforms only if not already claimed under a better category
  for (const icon of byCat.platforms || []) {
    const key = normalizeName(icon.name);
    if (claimed.has(key)) continue;
    icons.push(icon);
    claimed.add(key);
  }

  const nonEmpty = categories.filter((c) => (byCat[c] || []).length > 0);

  return {
    generatedAt: new Date().toISOString(),
    count: icons.length,
    categories: nonEmpty,
    icons,
  };
}

function stampCount(relPath, regex, replacement) {
  const file = path.join(root, relPath);
  const before = fs.readFileSync(file, "utf8");
  if (!regex.test(before)) {
    throw new Error(`Icon-count stamp pattern not found in ${relPath}`);
  }
  fs.writeFileSync(file, before.replace(regex, replacement));
}

const data = walk();
const meta = loadMeta();
data.icons = data.icons.map((icon) => attachMeta(icon, meta));
fs.writeFileSync(outFile, JSON.stringify(data));
stampCount(
  path.join("public", "llms.txt"),
  /(- Icons: )\d+\+?/,
  `$1${data.count}`
);
stampCount(
  path.join("public", "llms-full.txt"),
  /(- )~?\d+( unique icons · )\d+( categories)/,
  `$1${data.count}$2${data.categories.length}$3`
);
stampCount(
  "README.md",
  /(\*\*Icons:\*\* )\d+( unique)/,
  `$1${data.count}$2`
);
{
  const file = path.join(root, "public", "llms-full.txt");
  const before = fs.readFileSync(file, "utf8");
  const labels = data.categories.map(categoryLabel).join(", ");
  const categoryRe = /(## Categories\n\n)[^\n]+/;
  if (!categoryRe.test(before)) {
    throw new Error("Category label stamp pattern not found in public/llms-full.txt");
  }
  fs.writeFileSync(file, before.replace(categoryRe, `$1${labels}`));
}
console.log(
  `Wrote ${outFile} — ${data.count} icons, ${data.categories.length} categories`
);
