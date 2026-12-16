import type { Metadata } from "next";
import Image from "next/image";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { ApplicationForm } from "./ApplicationForm";
import { getPublicSettings } from "@/lib/public-data";
import bmw from "../../../public/images/photo/apply-bmw.jpg";

export const metadata: Metadata = {
  title: "Membership application",
  description: "Apply to join MIDNIGHT, a curated automotive community in Dubai. Membership is free.",
};
export const dynamic = "force-dynamic";

const FACTS = [
  { k: "Membership", v: "Free to join" },
  { k: "Review", v: "Every application is read individually" },
  { k: "For", v: "European performance cars and sport motorcycles" },
];

export default async function ApplyPage() {
  const settings = await getPublicSettings();
  return (
    <>
      <Header />
      <main id="main" className="lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] 3xl:grid-cols-[minmax(0,3fr)_minmax(0,5fr)]">
        {/* Photographic introduction: compact band on mobile, sticky panel on desktop. */}
        <aside aria-label="About membership" className="relative isolate overflow-hidden lg:sticky lg:top-0 lg:h-dvh">
          <Image src={bmw} alt="" priority placeholder="blur" fill sizes="(min-width: 1024px) 42vw, 100vw" className="hero-image -z-10 object-cover object-[50%_62%] lg:object-contain lg:object-top" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/10 to-ink/30 lg:via-transparent lg:to-ink/20" />
          <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-36 bg-gradient-to-b from-ink via-ink/70 to-transparent" />
          <div aria-hidden="true" className="apply-scan absolute inset-x-0 bottom-0 -z-10 h-px lg:inset-y-0 lg:left-auto lg:right-0 lg:h-auto lg:w-px" />
          <div className="flex min-h-[27rem] flex-col justify-end px-5 pb-8 pt-28 sm:min-h-[34rem] sm:px-8 lg:h-full lg:px-12 lg:pb-12">
            <p className="display hidden max-w-md text-[clamp(1.75rem,3.4vw,3.25rem)] lg:block">Membership by application.</p>
            <p className="text-sm text-ivory/80 lg:hidden">Free to join. Every application is read individually.</p>
            <dl className="mt-10 hidden max-w-md gap-4 border-t border-ivory/15 pt-6 text-sm lg:grid">
              {FACTS.map((f) => (
                <div key={f.k} className="grid grid-cols-[7rem_1fr] gap-4">
                  <dt className="text-mute">{f.k}</dt>
                  <dd className="text-ivory/90">{f.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>

        <div className="apply-surface px-5 pb-24 pt-12 sm:px-8 lg:px-16 lg:pb-32 lg:pt-36 xl:px-24 3xl:px-16">
          <div className="mx-auto max-w-[38rem] lg:mx-0 3xl:max-w-[84rem]">
            {settings.applications_open ? (
              <ApplicationForm
                intro={
                  <header className="mb-14">
                    <h1 className="display text-[clamp(2rem,4.6vw,3.25rem)]">Membership application</h1>
                    <p className="mt-6 max-w-lg text-[1.0625rem] leading-relaxed text-ivory/80">
                      Tell us about yourself and what you drive. Everything is on this one page and takes about three minutes.
                      Membership is free and every application is reviewed individually.
                    </p>
                  </header>
                }
              />
            ) : (
              <>
                <h1 className="display text-[clamp(2rem,4.6vw,3.25rem)]">Membership application</h1>
                <div role="status" className="mt-10 rounded-[var(--radius-panel)] border border-line bg-ink-2 p-6 sm:p-8">
                  <h2 className="title text-xl">Applications are currently closed.</h2>
                  <p className="mt-3 leading-relaxed text-mute">Please check back soon, or follow MIDNIGHT on Instagram for news on when they reopen.</p>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
      <Footer settings={settings} />
    </>
  );
}
