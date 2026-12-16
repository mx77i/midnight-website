import type { Metadata } from "next";
import Image from "next/image";
import { PublicPage } from "@/components/site/PublicPage";
import { Kicker, PageHero, SHELL } from "@/components/site/Sections";
import { ButtonLink } from "@/components/ui/Button";
import { ArrowRight } from "@/components/ui/Icons";
import { Reveal } from "@/components/ui/Reveal";
import { getPublicSettings } from "@/lib/public-data";
import aboutAmg from "../../../public/images/photo/about-amg-gt.jpg";
import drives911 from "../../../public/images/photo/drives-911.jpg";
import g63 from "../../../public/images/photo/g63-street.jpg";

export const metadata: Metadata = {
  title: "About",
  description: "777 Car Club is a private automotive community in Dubai built around shared passion, selected cars and respectful driving.",
  alternates: { canonical: "/about" },
};
export const revalidate = 60;

const VALUES = [
  { title: "Shared passion", body: "We are here because we love cars: how they are engineered, how they sound and where they can take us." },
  { title: "The right people", body: "The quality of the community matters more than its size. We would rather grow slowly and know everyone by name." },
  { title: "Selected cars", body: "From modern M cars to Italian exotica and well-kept classics, each car is considered on its own merit." },
  { title: "Memorable experiences", body: "Good routes, good company and good timing. We plan fewer things and make each one count." },
  { title: "Respectful driving", body: "Public roads are not a track. Members drive within the law and represent the club with care." },
  { title: "Genuine connections", body: "Friendships, collaborations and conversations that last well beyond the car park." },
];

export default async function AboutPage() {
  const settings = await getPublicSettings();
  return (
    <PublicPage settings={settings}>
      <PageHero
        title="Cars bring us together. People keep us together."
        intro="777 Car Club is a private automotive community in Dubai, part of 777 Group. It exists for people who want to enjoy exceptional cars in good company."
        image={aboutAmg}
        position="60% 55%"
      />

      <section aria-labelledby="story-title" className="bg-ink">
        <div className={`${SHELL} grid gap-14 py-24 md:grid-cols-12 md:py-32`}>
          <div className="md:col-span-5">
            <Kicker>Our approach</Kicker>
            <h2 id="story-title" className="display mt-6 text-[clamp(2rem,3.6vw,3.25rem)]">Small by design.</h2>
          </div>
          <div className="space-y-6 text-lg leading-relaxed text-ivory/85 md:col-span-7">
            <p className="editorial text-[clamp(1.5rem,2.4vw,2rem)] text-ivory">
              The best drives are rarely the biggest ones. They happen with a handful of people who care about the same things.
            </p>
            <p className="text-mute">
              So that is what we are building: a manageable, growing circle in the UAE, where members know each other, plan
              drives together and look after the reputation of everyone who carries the name.
            </p>
            <p className="text-mute">
              Membership is complimentary and every application is reviewed by a person. There are no tiers and nothing to buy.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="values-title" className="border-t border-line bg-ink">
        <div className={`${SHELL} py-24 md:py-32`}>
          <h2 id="values-title" className="display max-w-2xl text-[clamp(2rem,3.6vw,3.25rem)]">What we care about.</h2>
          <dl className="mt-14 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {VALUES.map((v) => (
              <div key={v.title} className="border-t border-line-strong pt-6">
                <dt className="text-lg font-semibold tracking-[-0.01em]">{v.title}</dt>
                <dd className="mt-3 leading-relaxed text-mute">{v.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section aria-label="Photography" className="bg-ink">
        <div className="grid grid-cols-2 gap-1 sm:gap-2">
          <Reveal className="relative aspect-[4/5] overflow-hidden bg-ink-3 md:aspect-[4/3]">
            <Image src={drives911} alt="A black Porsche 911 driving at night" fill sizes="50vw" placeholder="blur" className="object-cover" />
          </Reveal>
          <Reveal delay={80} className="relative aspect-[4/5] overflow-hidden bg-ink-3 md:aspect-[4/3]">
            <Image src={g63} alt="A Mercedes-AMG G 63 on a wet city street at night" fill sizes="50vw" placeholder="blur" className="object-cover" />
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="about-cta" className="border-t border-line bg-ink">
        <div className={`${SHELL} flex flex-col gap-8 py-20 md:flex-row md:items-center md:justify-between md:py-24`}>
          <h2 id="about-cta" className="display max-w-xl text-[clamp(2rem,3.6vw,3.25rem)]">See what members do.</h2>
          <div className="flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/club" variant="secondary" size="lg" brand>The club</ButtonLink>
            {settings.applications_open && (
              <ButtonLink href="/apply" size="lg" brand>Apply for membership <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" /></ButtonLink>
            )}
          </div>
        </div>
      </section>
    </PublicPage>
  );
}
