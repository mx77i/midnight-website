import type { Metadata, Viewport } from "next";
import { Host_Grotesk, Newsreader } from "next/font/google";
import { SITE_URL } from "@/lib/env";
import { BRAND } from "@/lib/brand";
import "./globals.css";

const hostGrotesk = Host_Grotesk({
  variable: "--font-host-grotesk",
  subsets: ["latin"],
  display: "swap",
});

// Editorial serif, used selectively (introductions and statements), so only roman + italic at 400.
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${BRAND.name} — Dubai`,
    template: `%s — ${BRAND.name}`,
  },
  description: BRAND.description,
  applicationName: BRAND.name,
  openGraph: {
    title: BRAND.name,
    description: BRAND.shareDescription,
    siteName: BRAND.name,
    images: [{ url: "/images/og-777.jpg", width: 1200, height: 630, alt: `${BRAND.name}, Dubai` }],
    type: "website",
    locale: "en_AE",
  },
  twitter: { card: "summary_large_image", title: BRAND.name, description: BRAND.shareDescription, images: ["/images/og-777.jpg"] },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: "#08090B",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${hostGrotesk.variable} ${newsreader.variable} antialiased`}>
      <body className="min-h-dvh bg-ink text-ivory">{children}</body>
    </html>
  );
}
