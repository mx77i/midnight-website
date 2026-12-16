import type { Metadata } from "next";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { ApplicationForm } from "./ApplicationForm";
import { getPublicSettings } from "@/lib/public-data";

export const metadata: Metadata = {
  title: "Membership application",
  description: "Apply to join MIDNIGHT, a curated automotive community in Dubai. Membership is free.",
};
export const dynamic = "force-dynamic";

export default async function ApplyPage() {
  const settings = await getPublicSettings();
  return (
    <>
      <Header solid />
      <main id="main" className="mx-auto max-w-2xl px-5 pb-24 pt-32 sm:px-8 sm:pt-40">
        <h1 className="display text-[1.75rem] sm:text-4xl">Membership application</h1>
        <p className="mt-5 leading-relaxed text-ivory/85">
          Apply to join MIDNIGHT. Our community is built for enthusiasts of European performance cars and sport
          motorcycles.
        </p>
        <p className="mt-4 inline-block border-l border-line-strong pl-3 text-sm text-mute">
          Membership is free. Every application is reviewed individually.
        </p>
        <div className="mt-14">
          {settings.applications_open ? (
            <ApplicationForm />
          ) : (
            <div role="status" className="border-t border-line pt-10">
              <h2 className="text-xl">Applications are currently closed.</h2>
              <p className="mt-4 text-mute">Please check back soon, or follow MIDNIGHT on Instagram for news on when they reopen.</p>
            </div>
          )}
        </div>
      </main>
      <Footer settings={settings} />
    </>
  );
}
