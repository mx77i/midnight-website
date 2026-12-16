import type { ReactNode } from "react";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { getPublicSettings } from "@/lib/public-data";

export async function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  const settings = await getPublicSettings();
  return (
    <>
      <Header solid />
      <main id="main" className="mx-auto max-w-2xl px-5 pb-24 pt-32 sm:px-8 sm:pt-40">
        <h1 className="display text-[1.75rem] sm:text-4xl">{title}</h1>
        <p className="mt-4 text-sm text-mute">Last updated {updated}</p>
        <div className="legal mt-12 space-y-10 border-t border-line pt-10 text-[0.9375rem] leading-relaxed text-ivory/85 [&_h2]:mb-4 [&_h2]:text-xs [&_h2]:font-medium [&_h2]:uppercase [&_h2]:tracking-[0.18em] [&_h2]:text-ivory [&_li]:mt-2 [&_p+p]:mt-4 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:marker:text-faint">
          {children}
        </div>
        {settings.contact_email && (
          <p className="mt-14 border-t border-line pt-8 text-sm text-mute">
            Questions? Contact <a className="text-ivory underline underline-offset-4" href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a>.
          </p>
        )}
      </main>
      <Footer settings={settings} />
    </>
  );
}
