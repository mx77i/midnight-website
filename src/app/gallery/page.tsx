import type { Metadata } from "next";
import { PublicPage } from "@/components/site/PublicPage";
import { SHELL } from "@/components/site/Sections";
import { GalleryGrid, type GalleryItem } from "@/components/site/GalleryGrid";
import { getGallery, getPublicSettings } from "@/lib/public-data";
import { PREVIEW_GALLERY } from "@/lib/preview-photos";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Photography from 777 Car Club in Dubai.",
  alternates: { canonical: "/gallery" },
};
export const revalidate = 60;

export default async function GalleryPage() {
  const [settings, uploaded] = await Promise.all([getPublicSettings(), getGallery()]);
  const isPreview = uploaded.length === 0;
  const items: GalleryItem[] = isPreview ? PREVIEW_GALLERY : uploaded;
  return (
    <PublicPage settings={settings} overHero={false}>
      <section aria-labelledby="page-title" className="bg-ink">
        <div className={`${SHELL} flex flex-col gap-6 pb-10 pt-32 sm:pt-40 md:flex-row md:items-end md:justify-between`}>
          <div>
            <h1 id="page-title" className="display text-[clamp(2.75rem,7vw,5.75rem)]">Gallery.</h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-mute">Cars, roads and the light in between.</p>
          </div>
          {isPreview && (
            <p className="flex max-w-xs items-center gap-3 text-sm text-faint md:text-right">
              <span aria-hidden="true" className="h-px w-6 shrink-0 bg-gold md:hidden" />
              Preview imagery. Photography from club drives and members&apos; cars will replace it.
            </p>
          )}
        </div>
        <div className="px-1.5 pb-24 sm:px-2 md:px-3">
          <GalleryGrid items={items} />
        </div>
      </section>
    </PublicPage>
  );
}
