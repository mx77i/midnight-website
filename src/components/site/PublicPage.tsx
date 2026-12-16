import type { ReactNode } from "react";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { SmoothScroll } from "./SmoothScroll";
import type { PublicSettings } from "@/lib/public-data";

export function PublicPage({ settings, children, overHero = true }: { settings: PublicSettings; children: ReactNode; overHero?: boolean }) {
  return (
    <>
      <SmoothScroll />
      <Header overHero={overHero} />
      <main id="main">{children}</main>
      <Footer settings={settings} />
    </>
  );
}
