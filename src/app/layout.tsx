import type { Metadata, Viewport } from "next";
import { Host_Grotesk } from "next/font/google";
import { SITE_URL } from "@/lib/env";
import "./globals.css";

const host = Host_Grotesk({
  variable: "--font-host",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "MIDNIGHT Automotive Club — Dubai",
    template: "%s — MIDNIGHT Automotive Club",
  },
  description:
    "A curated automotive community for European performance cars and sport motorcycles. Based in Dubai.",
  openGraph: {
    title: "MIDNIGHT Automotive Club",
    description: "Driven by the same passion. A curated automotive community based in Dubai.",
    images: [{ url: "/images/og.jpg", width: 1200, height: 630, alt: "MIDNIGHT Automotive Club" }],
    type: "website",
    locale: "en_AE",
  },
};

export const viewport: Viewport = {
  themeColor: "#08090B",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${host.variable} antialiased`}>
      <body className="min-h-dvh bg-ink text-ivory">{children}</body>
    </html>
  );
}
