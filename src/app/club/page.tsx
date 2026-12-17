import type { Metadata } from "next";
import Image from "next/image";
import { PublicPage } from "@/components/site/PublicPage";
import { Kicker, PageHero, SHELL } from "@/components/site/Sections";
import { ButtonLink } from "@/components/ui/Button";
import { ArrowRight } from "@/components/ui/Icons";
import { Reveal } from "@/components/ui/Reveal";
import { getPublicSettings } from "@/lib/public-data";
import gt3White from "../../../public/images/photo/gt3-white.jpg";
import drivesJebelJais from "../../../public/images/photo/drives-jebel-jais.jpg";
import community911 from "../../../public/images/photo/community-911-lineup.jpg";
import sf90 from "../../../public/images/photo/hero-sf90.jpg";

export const metadata: Metadata = {
  title: "The Club",
  description: "Drives, community and private experiences for approved members. Membership is complimentary and every application is reviewed individually.",
  alternates: { canonical: "/club" },
};
export const revalidate = 60;

const PILLARS = [
  {
    id: "drives",
    title: "Drives",
    lead: "Roads worth the early alarm.",
    body: "Organised drives, scenic routes and destination days, from Jebel Jais at sunrise to the coast road to Abu Dhabi. Routes are planned, the pace is sensible, and there is always a good stop at the end.",
    image: drivesJebelJais,
    alt: "Two cars on the Jebel Jais mountain road",
    position: "50% 60%",
  },
  {
    id: "community",
    title: "Community",
    lead: "Good cars, better company.",
    body: "Meetups, automotive gatherings, photography sessions and collaborations. A place to talk specs, swap detailers, plan a trip and meet people who get it.",
    image: community911,
    alt: "Classic Porsche 911s lined up at a Dubai meet",
    position: "50% 55%",
  },
  {
    id: "private-experiences",
    title: "Private experiences",
    lead: "Some evenings are for members only.",
    body: "Selected private events, premium venues, automotive partnerships and lifestyle gatherings. Some are relaxed, some are a little more dressed up; all of them are about the cars and the people.",
    image: sf90,
    alt: "A Ferrari SF90 Spider in a softly lit showroom",
    position: "50% 60%",
  },
];

const MEMBERSHIP = [
  { title: "Complimentary", body: "There is no fee to join and nothing to buy." },
  { title: "Reviewed individually", body: "A person reads every application, including the vehicle photo." },
  { title: "Curated eligibility", body: "We look at the car and the owner. Selected models are listed in the form; anything else is reviewed on its merits, including classics." },
  { title: "Not automatic", body: "Approval is at the club's discretion, and we may ask for more information before deciding." },
  { title: "Guidelines apply", body: "Members agree to the Club Rules and are expected to respect the community, the roads and every event venue." },
];

export default async function ClubPage() {
  const settings = await getPublicSettings();
  return (
    <PublicPage settings={settings}>
      <PageHero
        title="What membership means."
        intro="Three things sit at the heart of 777 Car Club. Everything we organise comes back to one of them."
        image={gt3White}
        position="50% 45%"
      />

      <section aria-label="Club pillars" className="bg-ink">
        <ul className={`${SHELL} divide-y divide-line py-12 md:py-16`}>
          {PILLARS.map((p, i) => (
            <li key={p.id} id={p.id} className="scroll-mt-24 py-12 md:py-16">
              <div className="grid gap-10 md:grid-cols-12 md:items-center md:gap-12">
                <Reveal className={`relative aspect-[4/3] overflow-hidden bg-ink-3 md:col-span-7 ${i % 2 ? "md:order-2" : ""}`}>
                  <Image src={p.image} alt={p.alt} fill sizes="(min-width: 768px) 55vw, 100vw" placeholder="blur" style={{ objectPosition: p.position }} className="object-cover" />
                </Reveal>
                <div className={`md:col-span-5 ${i % 2 ? "md:order-1" : ""}`}>
                  <h2 className="display text-[clamp(2.25rem,4vw,3.5rem)]">{p.title}</h2>
                  <p className="editorial mt-5 text-2xl text-gold">{p.lead}</p>
                  <p className="mt-5 max-w-md leading-relaxed text-mute">{p.body}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="membership-title" className="border-t border-line bg-ink-2">
        <div className={`${SHELL} grid gap-14 py-24 md:py-32 lg:grid-cols-12`}>
          <div className="lg:col-span-4">
            <Kicker>Membership</Kicker>
            <h2 id="membership-title" className="display mt-6 text-[clamp(2.25rem,4vw,3.5rem)]">The fine print, in plain words.</h2>
            {settings.applications_open && (
              <ButtonLink href="/apply" size="lg" brand className="mt-10">
                Apply for membership <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
              </ButtonLink>
            )}
          </div>
          <dl className="divide-y divide-line border-y border-line lg:col-span-8">
            {MEMBERSHIP.map((m) => (
              <div key={m.title} className="grid gap-2 py-6 sm:grid-cols-[14rem_1fr] sm:gap-8">
                <dt className="font-semibold">{m.title}</dt>
                <dd className="leading-relaxed text-mute">{m.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </PublicPage>
  );
}
