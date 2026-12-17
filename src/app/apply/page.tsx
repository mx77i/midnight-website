import type { Metadata } from "next";
import Image from "next/image";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { ApplicationForm } from "./ApplicationForm";
import { getPublicSettings } from "@/lib/public-data";
import sf90 from "../../../public/images/photo/hero-sf90.jpg";

export const metadata: Metadata = {
  title: "Apply for membership",
  description: "Apply to join 777 Car Club, a private automotive community in Dubai. Membership is complimentary and every application is reviewed individually.",
  alternates: { canonical: "/apply" },
};
export const dynamic = "force-dynamic";

const FACTS = [
  { k: "Membership", v: "Complimentary" },
  { k: "Review", v: "Every application is read individually" },
  { k: "Takes", v: "About five minutes, in three steps" },
  { k: "Have ready", v: "Photos of your car, Mulkiya and driving licence" },
];

export default async function ApplyPage() {
  const settings = await getPublicSettings();
  return (
    <>
      <Header />
      <main id="main" className="lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* Desktop: editorial introduction beside the form. Mobile: the form comes first, with a short line of context. */}
        <aside aria-label="About membership" className="relative isolate hidden overflow-hidden lg:sticky lg:top-0 lg:block lg:h-dvh">
          <Image src={sf90} alt="" priority placeholder="blur" fill sizes="42vw" className="hero-image -z-10 object-cover object-[50%_55%]" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/40 to-ink/50" />
          <div className="flex h-full flex-col justify-end px-12 pb-14 pt-28">
            <span aria-hidden="true" className="h-px w-10 bg-gold" />
            <p className="editorial mt-8 max-w-md text-[clamp(1.75rem,2.6vw,2.5rem)] text-ivory">Bring the car you love. We will take care of the drive.</p>
            <dl className="mt-10 grid max-w-md gap-4 border-t border-ivory/15 pt-6 text-sm">
              {FACTS.map((f) => (
                <div key={f.k} className="grid grid-cols-[7rem_1fr] gap-4">
                  <dt className="text-faint">{f.k}</dt>
                  <dd className="text-ivory/90">{f.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>

        <div className="px-5 pb-24 pt-24 sm:px-8 sm:pt-32 lg:px-16 lg:pb-32 lg:pt-36 xl:px-24">
          <div className="mx-auto max-w-[40rem] lg:mx-0">
            {settings.applications_open ? (
              <ApplicationForm
                intro={
                  <header className="mb-10">
                    <h1 className="display text-[clamp(2.25rem,5vw,3.5rem)]">Apply for membership</h1>
                    <p className="mt-5 max-w-lg text-[1.0625rem] leading-relaxed text-ivory/80">
                      Three short steps. Membership is complimentary and every application is reviewed individually.
                    </p>
                  </header>
                }
              />
            ) : (
              <>
                <h1 className="display text-[clamp(2.25rem,5vw,3.5rem)]">Apply for membership</h1>
                <div role="status" className="mt-10 rounded-[var(--radius-panel)] border border-line bg-ink-2 p-6 sm:p-8">
                  <h2 className="title text-xl">Applications are currently closed.</h2>
                  <p className="mt-3 leading-relaxed text-mute">Please check back soon, or follow 777 Car Club on Instagram to hear when they reopen.</p>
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
