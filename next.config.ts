import type { NextConfig } from "next";
import iconsData from "./app/icons-data.json";

type Entry = { name: string; category: string };

const nextConfig: NextConfig = {
  // Short alias /icon/<name> -> canonical /icon/<category>/<name>.
  // Names can repeat across categories; the first match in icons-data.json wins.
  async redirects() {
    const seen = new Set<string>();
    const out: { source: string; destination: string; permanent: boolean }[] = [];
    for (const i of iconsData.icons as Entry[]) {
      if (seen.has(i.name)) continue;
      seen.add(i.name);
      out.push({
        source: `/icon/${i.name}`,
        destination: `/icon/${i.category}/${i.name}`,
        permanent: true,
      });
    }
    return out;
  },
};

export default nextConfig;
