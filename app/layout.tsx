import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import iconsData from "./icons-data.json";

const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"] });

const siteUrl = "https://icons.sol.new";
const GA_ID = "G-L014ZQRPKS";
const iconCount: number = iconsData.count;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: `Solana Icons — ${iconCount} free SVG and PNG logos (Phantom, Jupiter, BONK, pump.fun)`,
  description:
    `Open-source Solana icon library. ${iconCount} free SVG and PNG downloads: Phantom, Solflare, Backpack, Jupiter, BONK, pump.fun, FOMO, Raydium, Orca, and more wallets, DEXes, and ecosystem brands.`,
  keywords: [
    "Solana icons",
    "Solana SVG",
    "Solana PNG",
    "Phantom icon",
    "Solflare icon",
    "Backpack wallet icon",
    "Jupiter jup.ag icon",
    "BONK logo",
    "pump.fun icon",
    "FOMO family icon",
    "Raydium icon",
    "crypto icon pack",
    "open source icons",
  ],
  authors: [{ name: "Metasal", url: "https://metasal.xyz" }],
  openGraph: {
    title: `Solana Icons — ${iconCount} free SVG & PNG logos`,
    description:
      `Phantom, Jupiter, BONK, pump.fun, Backpack, Solflare, FOMO and ${iconCount} ecosystem logos. Download as image.`,
    type: "website",
    url: siteUrl,
    siteName: "Solana Icons",
    locale: "en_US",
    images: [
      {
        url: "/images/opengraph.png?v=5",
        width: 1200,
        height: 630,
        alt: `Solana Icons — ${iconCount} free SVG & PNG logos (Phantom, Jupiter, BONK, pump.fun, Solflare, Backpack)`,
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `Solana Icons — ${iconCount} free SVG & PNG logos`,
    description:
      `Phantom, Jupiter, BONK, pump.fun, Backpack, Solflare, FOMO and ${iconCount} ecosystem logos.`,
    images: [
      {
        url: "/images/opengraph.png?v=5",
        width: 1200,
        height: 630,
        alt: `Solana Icons — ${iconCount} free SVG & PNG logos (Phantom, Jupiter, BONK, pump.fun, Solflare, Backpack)`,
      },
    ],
  },
  alternates: {
    canonical: siteUrl,
    types: {
      "text/plain": [
        { url: "/llms.txt", title: "llms.txt" },
        { url: "/llms-full.txt", title: "llms-full.txt" },
      ],
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={jetbrainsMono.className}>
        {children}
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
          strategy="afterInteractive"
        />
        <Script id="ga4" strategy="afterInteractive">
          {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');`}
        </Script>
      </body>
    </html>
  );
}
