import type { Metadata } from "next";
import { notFound } from "next/navigation";
import iconsData from "../../../icons-data.json";
import type { Icon } from "../../../lib/icon-type";
import { categoryLabel } from "../../../lib/category-label";
import { iconAbsoluteUrl, iconHref, iconOgPath, SITE_URL } from "../../../lib/icon-slug";
import { IconDetailActions } from "../../../components/IconDetail";

const icons = iconsData.icons as Icon[];

export const dynamicParams = false;

export function generateStaticParams() {
  return icons.map((i) => ({ category: i.category, name: i.name }));
}

type Params = Promise<{ category: string; name: string }>;

function find(category: string, name: string): Icon | undefined {
  return icons.find((i) => i.category === category && i.name === name);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { category, name } = await params;
  const icon = find(decodeURIComponent(category), decodeURIComponent(name));
  if (!icon) return {};
  const label = categoryLabel(icon.category);
  const title = `${icon.name} icon (${label}) — Solana Icons`;
  const description = `Free ${icon.name} logo for Solana in SVG and PNG. Part of the ${label} category of the open-source Solana Icons library. Download or copy the SVG.`;
  const url = iconAbsoluteUrl(icon);
  const og = `${iconOgPath(icon)}?v=1`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      type: "website",
      url,
      siteName: "Solana Icons",
      images: [{ url: og, width: 1200, height: 630, alt: `${icon.name} icon`, type: "image/jpeg" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: og, width: 1200, height: 630, alt: `${icon.name} icon` }],
    },
  };
}

export default async function IconPage({ params }: { params: Params }) {
  const { category, name } = await params;
  const icon = find(decodeURIComponent(category), decodeURIComponent(name));
  if (!icon) notFound();

  const label = categoryLabel(icon.category);
  const siblings = icons.filter((i) => i.category === icon.category && i.name !== icon.name);
  const idx = icons.findIndex((i) => i.category === icon.category && i.name === icon.name);
  const prev = icons[(idx - 1 + icons.length) % icons.length];
  const next = icons[(idx + 1) % icons.length];
  const sameName = icons.filter((i) => i.name === icon.name && i.category !== icon.category);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ImageObject",
        name: `${icon.name} icon`,
        contentUrl: `${SITE_URL}${icon.path}`,
        url: iconAbsoluteUrl(icon),
        thumbnailUrl: `${SITE_URL}${iconOgPath(icon)}`,
        encodingFormat: "image/svg+xml",
        license: "https://github.com/metasal1/solana-icons/blob/main/LICENSE",
        isPartOf: { "@id": `${SITE_URL}/#website` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Solana Icons", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: label, item: `${SITE_URL}/?category=${icon.category}` },
          { "@type": "ListItem", position: 3, name: icon.name, item: iconAbsoluteUrl(icon) },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#0a0a0a]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className="border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-3xl mx-auto px-6 py-5 flex items-center justify-between">
          <a href="/" className="flex items-center gap-3 text-gray-900 dark:text-white font-bold">
            <img src="/svg/platforms/solana.svg" alt="" className="w-7 h-7" />
            Solana Icons
          </a>
          <a href="/" className="text-sm text-purple-600 dark:text-purple-400 hover:underline">
            ← All {iconsData.count} icons
          </a>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-10">
        <nav aria-label="Breadcrumb" className="text-xs text-gray-500 dark:text-gray-400 mb-6">
          <a href="/" className="hover:underline">Icons</a> / <span>{label}</span> / <span>{icon.name}</span>
        </nav>

        <div className="flex flex-col items-center mb-8">
          <div className="w-56 h-56 bg-gray-100 dark:bg-gray-900/40 border border-gray-200 dark:border-gray-800 rounded-3xl flex items-center justify-center mb-6">
            <img src={icon.path} alt={`${icon.name} icon`} className="w-40 h-40 object-contain" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{icon.name}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{label} · SVG and PNG</p>
          {(icon.url || icon.brandKit) && (
            <div className="flex flex-wrap items-center justify-center gap-4 mt-3">
              {icon.url && (
                <a href={icon.url} target="_blank" rel="noopener noreferrer" className="text-sm text-purple-600 dark:text-purple-400 hover:underline">
                  Official site ↗
                </a>
              )}
              {icon.brandKit && (
                <a href={icon.brandKit} target="_blank" rel="noopener noreferrer" className="text-sm text-purple-600 dark:text-purple-400 hover:underline">
                  Brand kit ↗
                </a>
              )}
            </div>
          )}
        </div>

        <div className="max-w-md mx-auto">
          <IconDetailActions icon={icon} />
        </div>

        <div className="mt-6 max-w-md mx-auto text-xs text-gray-500 dark:text-gray-400 space-y-1">
          <p>
            Link: <code className="break-all">{iconAbsoluteUrl(icon)}</code>
          </p>
          <p>
            Raw SVG: <a href={icon.path} className="text-purple-600 dark:text-purple-400 hover:underline">{SITE_URL}{icon.path}</a>
          </p>
          <p>
            npm: <code>npm i solana-icons</code>
          </p>
          {sameName.length > 0 && (
            <p>
              Also in:{" "}
              {sameName.map((s, i) => (
                <span key={s.category}>
                  {i > 0 && ", "}
                  <a href={iconHref(s)} className="text-purple-600 dark:text-purple-400 hover:underline">{categoryLabel(s.category)}</a>
                </span>
              ))}
            </p>
          )}
        </div>

        <div className="flex justify-between mt-10 text-sm">
          <a href={iconHref(prev)} className="text-purple-600 dark:text-purple-400 hover:underline">← {prev.name}</a>
          <a href={iconHref(next)} className="text-purple-600 dark:text-purple-400 hover:underline">{next.name} →</a>
        </div>

        {siblings.length > 0 && (
          <section className="mt-12">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">More in {label}</h2>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
              {siblings.slice(0, 18).map((s) => (
                <a key={s.path} href={iconHref(s)} className="flex flex-col items-center gap-1 group">
                  <div className="w-full aspect-square bg-gray-100 dark:bg-gray-900/30 border border-gray-200 dark:border-gray-800/50 rounded-lg flex items-center justify-center p-2 group-hover:border-purple-500">
                    <img src={s.path} alt={`${s.name} icon`} loading="lazy" className="w-8 h-8 object-contain" />
                  </div>
                  <span className="text-[10px] text-gray-600 dark:text-gray-400 truncate max-w-full">{s.name}</span>
                </a>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
