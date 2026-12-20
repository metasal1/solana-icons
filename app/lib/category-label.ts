/** Display labels for category folder names. Do not rename the folders or URL paths. */
const CATEGORY_LABELS: Record<string, string> = {
  nft: "NFT",
  dexes: "DEXes",
  decommissioned: "Decommissioned",
};

export function categoryLabel(category: string): string {
  const key = category.toLowerCase();
  if (CATEGORY_LABELS[key]) return CATEGORY_LABELS[key];
  if (!category) return category;
  return category.charAt(0).toUpperCase() + category.slice(1);
}
