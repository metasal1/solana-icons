import { MetadataRoute } from "next";
import iconsData from "./icons-data.json";
import type { Icon } from "./lib/icon-type";
import { iconAbsoluteUrl, SITE_URL } from "./lib/icon-slug";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(iconsData.generatedAt);
  const icons = iconsData.icons as Icon[];
  return [
    {
      url: SITE_URL,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    ...icons.map((icon) => ({
      url: iconAbsoluteUrl(icon),
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
