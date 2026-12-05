import type { Icon } from "./icon-type";

export const SITE_URL = "https://icons.sol.new";

/** Canonical deep link path for an icon: /icon/<category>/<name>. */
export function iconHref(icon: Pick<Icon, "category" | "name">): string {
  return `/icon/${encodeURIComponent(icon.category)}/${encodeURIComponent(icon.name)}`;
}

export function iconAbsoluteUrl(icon: Pick<Icon, "category" | "name">): string {
  return `${SITE_URL}${iconHref(icon)}`;
}

/** Per-icon Open Graph card generated at build time by scripts/generate-icon-og.py. */
export function iconOgPath(icon: Pick<Icon, "category" | "name">): string {
  return `/og/${icon.category}/${icon.name}.jpg`;
}
