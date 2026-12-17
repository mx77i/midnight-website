import Image from "next/image";
import Link from "next/link";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { SmoothScroll } from "@/components/site/SmoothScroll";
import { Kicker, SHELL } from "@/components/site/Sections";
import { EventCard, NoUpcomingEvents } from "@/components/site/EventCard";
import { ButtonLink } from "@/components/ui/Button";
import { ArrowRight } from "@/components/ui/Icons";
import { Reveal } from "@/components/ui/Reveal";
import { getPublicEvents, getPublicSettings } from "@/lib/public-data";
import hero from "../../public/images/photo/hero-aventador-desert.jpg";
import detailGt3rs from "../../public/images/photo/detail-gt3rs.jpg";
import drivesJebelJais from "../../public/images/photo/drives-jebel-jais.jpg";
import community911 from "../../public/images/photo/community-911-lineup.jpg";
import eventsDubai from "../../public/images/photo/events-dubai.jpg";
import lamborghiniDubai from "../../public/images/photo/lamborghini-dubai.jpg";
import heroM5 from "../../public/images/photo/hero-m5.jpg";
import aventadorAbuDhabi from "../../public/images/photo/aventador-abu-dhabi.jpg";

// Content is edited from the dashboard; refresh at least every minute (admin edits revalidate instantly).
export const revalidate = 60;

const DEFAULT_INTRO =
  "We bring together owners of exceptional cars in Dubai for early drives, considered gatherings and the conversations that happen around them.";

const PILLARS = [
  {
    title: "Drives",
    body: "Organised routes through the mountains and along the coast, with a sensible pace and a good breakfast at the end.",
    image: drivesJebelJais,
    alt: "Two cars on the Jebel Jais mountain road, Ras Al Khaimah",
  },
  {
    title: "Community",
    body: "Meetups, photography sessions and collaborations with people who care about cars as much as you do.",
    image: community911,
    alt: "A row of classic Porsche 911s parked at a Dubai car meet",
  },
  {
    title: "Private experiences",
    body: "Selected evenings, venues and partner experiences, shared with approved members.",
    image: eventsDubai,
    alt: "The Dubai skyline at night with the Burj Khalifa",
  },
];

const STANDARDS = [
  { title: "Complimentary", body: "Membership costs nothing. It is earned by the car you bring and the way you drive it." },
  { title: "Reviewed individually", body: "Every application is read by a person. Approval is never automatic." },
  { title: "Curated vehicles", body: "Performance, sports, luxury and collector cars, from a hot hatch to a hypercar. Exceptional classics are welcome." },
  { title: "Respect first", body: "Members drive within the law, look after one another and follow the club guidelines at every event." },
];

export default async function HomePage() {
  const [settings, events] = await Promise.all([getPublicSettings(), getPublicEvents()]);
  const next = events.upcoming.slice(0, 2);

  return (
    <>
      <SmoothScroll />
      <Header overHero />
      <main id="main">
        <Hero applicationsOpen={settings.applications_open} />

        {/* Introduction */}
        <section aria-labelledby="intro-title" className="bg-ink">
          <div className={`${SHELL} grid gap-12 py-24 md:grid-cols-12 md:items-end md:gap-10 md:py-32`}>
            <div className="md:col-span-7">
              <Kicker>The club</Kicker>
              <h2 id="intro-title" className="editorial mt-8 text-[clamp(1.875rem,3.6vw,3.25rem)] text-ivory">
                {settings.about_text || DEFAULT_INTRO}
              </h2>
              <div className="mt-10 grid gap-8 sm:grid-cols-2">
                <p className="leading-relaxed text-mute">
                  777 Car Club is a private, application-reviewed community based in Dubai. It is small on purpose, so
                  every drive feels like a drive with friends.
                </p>
                <p className="leading-relaxed text-mute">
                  A BMW M3 and a Pagani are equally at home here. What matters is that you love the car and respect the road.
                </p>
              </div>
              <Link href="/about" className="mt-10 inline-flex items-center gap-2 border-b border-gold/60 pb-1 text-sm font-medium text-ivory transition-colors hover:border-gold">
                About 777 Car Club <ArrowRight className="size-3.5" />
              </Link>
            </div>
            <Reveal className="md:col-span-5">
              <div className="relative aspect-[4/5] overflow-hidden bg-ink-3">
                <Image src={detailGt3rs} alt="Rear wing and badge of a Porsche 911 GT3 RS" fill sizes="(min-width: 768px) 40vw, 100vw" placeholder="blur" className="object-cover object-[50%_40%]" />
              </div>
            </Reveal>
          </div>
        </section>

        {/* Pillars */}
        <section aria-labelledby="pillars-title" className="border-t border-line bg-ink">
          <div className={`${SHELL} py-24 md:py-32`}>
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div>
                <Kicker>What members do</Kicker>
                <h2 id="pillars-title" className="display mt-6 text-[clamp(2.25rem,4.4vw,4rem)]">On the road, and off it.</h2>
              </div>
              <ButtonLink href="/club" variant="secondary" brand>Discover the club</ButtonLink>
            </div>
            <ul className="mt-14 grid gap-10 md:grid-cols-3 md:gap-6 lg:gap-8">
              {PILLARS.map((p, i) => (
                <li key={p.title}>
                  <Reveal delay={i * 80} className="group">
                    <div className="relative aspect-[4/5] overflow-hidden bg-ink-3">
                      <Image src={p.image} alt={p.alt} fill sizes="(min-width: 768px) 32vw, 100vw" placeholder="blur"
                        className="object-cover transition-transform duration-[1400ms] ease-[var(--ease-out-soft)] group-hover:scale-[1.03]" />
                    </div>
                    <h3 className="mt-6 text-2xl font-semibold tracking-[-0.02em]">{p.title}</h3>
                    <p className="mt-3 max-w-sm leading-relaxed text-mute">{p.body}</p>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Featured imagery */}
        <section aria-labelledby="featured-title" className="bg-ink">
          <h2 id="featured-title" className="sr-only">Featured photography</h2>
          <div className="grid grid-cols-2 gap-1 sm:gap-2 md:grid-cols-12">
            <Reveal className="relative col-span-2 aspect-[16/10] overflow-hidden bg-ink-3 md:col-span-7 md:aspect-auto md:min-h-[36rem]">
              <Image src={lamborghiniDubai} alt="An orange Lamborghini Huracán in a Dubai showroom" fill sizes="(min-width: 768px) 58vw, 100vw" placeholder="blur" className="object-cover object-[30%_60%]" />
            </Reveal>
            <Reveal delay={80} className="relative aspect-[3/4] overflow-hidden bg-ink-3 md:col-span-2 md:aspect-auto">
              <Image src={heroM5} alt="A black BMW M5 Competition at night" fill sizes="(min-width: 768px) 17vw, 50vw" placeholder="blur" className="object-cover object-[60%_50%]" />
            </Reveal>
            <Reveal delay={160} className="relative aspect-[3/4] overflow-hidden bg-ink-3 md:col-span-3 md:aspect-auto">
              <Image src={aventadorAbuDhabi} alt="A red Lamborghini Aventador in front of the Etihad Towers, Abu Dhabi" fill sizes="(min-width: 768px) 25vw, 50vw" placeholder="blur" className="object-cover object-[40%_70%]" />
            </Reveal>
          </div>
          <div className={`${SHELL} flex flex-col gap-4 py-6 text-sm text-faint sm:flex-row sm:items-center sm:justify-between`}>
            <p>Preview photography. Club drives and member cars will appear here.</p>
            <Link href="/gallery" className="inline-flex items-center gap-2 text-ivory-dim transition-colors hover:text-ivory">
              View the gallery <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </section>

        {/* Events */}
        <section aria-labelledby="events-title" className="border-t border-line bg-ink">
          <div className={`${SHELL} py-24 md:py-32`}>
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div>
                <Kicker>Events</Kicker>
                <h2 id="events-title" className="display mt-6 text-[clamp(2.25rem,4.4vw,4rem)]">Upcoming experiences.</h2>
              </div>
              <Link href="/events" className="inline-flex items-center gap-2 text-sm font-medium text-ivory-dim transition-colors hover:text-ivory">
                All events <ArrowRight className="size-3.5" />
              </Link>
            </div>
            <div className="mt-12">
              {next.length ? (
                <ul className="grid gap-6 lg:grid-cols-2">
                  {next.map((e) => <li key={e.id}><EventCard event={e} /></li>)}
                </ul>
              ) : (
                <NoUpcomingEvents instagramUrl={settings.instagram_url} />
              )}
            </div>
          </div>
        </section>

        {/* Membership standards */}
        <section aria-labelledby="standards-title" className="border-t border-line bg-ink-2">
          <div className={`${SHELL} grid gap-14 py-24 md:py-32 lg:grid-cols-12`}>
            <div className="lg:col-span-4">
              <Kicker>Membership</Kicker>
              <h2 id="standards-title" className="display mt-6 text-[clamp(2.25rem,4vw,3.5rem)]">How membership works.</h2>
            </div>
            <dl className="grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:col-span-8">
              {STANDARDS.map((s) => (
                <div key={s.title} className="border-t border-line-strong pt-6">
                  <dt className="text-lg font-semibold tracking-[-0.01em]">{s.title}</dt>
                  <dd className="mt-3 leading-relaxed text-mute">{s.body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <JoinCta open={settings.applications_open} />
      </main>
      <Footer settings={settings} />
    </>
  );
}

function Hero({ applicationsOpen }: { applicationsOpen: boolean }) {
  return (
    <section aria-labelledby="hero-title" className="relative isolate flex min-h-[max(36rem,100svh)] flex-col overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-ink">
        <Image src={hero} alt="" priority placeholder="blur" fill sizes="100vw"
          className="hero-image object-cover object-[50%_62%] md:object-[50%_58%]" />
        <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-ink/80 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink/85 via-ink/35 to-transparent md:via-ink/20" />
        <div className="absolute inset-x-0 bottom-0 h-[62%] bg-gradient-to-t from-ink via-ink/75 to-transparent" />
      </div>
      <p className="sr-only">Photograph: a Lamborghini Aventador with its doors raised on a desert road outside Dubai at sunset.</p>

      <div className={`${SHELL} flex w-full flex-1 flex-col justify-end pb-12 pt-28 sm:pb-16 lg:pb-20`}>
        <div className="hero-copy max-w-4xl">
          <p className="flex items-center gap-3 text-sm font-medium text-ivory/85">
            <span aria-hidden="true" className="h-px w-8 bg-gold" />
            777 Car Club, Dubai
          </p>
          <h1 id="hero-title" className="display mt-6 text-[clamp(3.5rem,12vw,9.5rem)] leading-[0.9]">Driven by more.</h1>
          <p className="mt-7 max-w-xl text-[1.0625rem] leading-relaxed text-ivory/85 sm:text-lg">
            A private automotive circle for people who share a passion for exceptional machines and memorable drives.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            {applicationsOpen && (
              <ButtonLink href="/apply" size="lg" brand>
                Apply for membership
                <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
              </ButtonLink>
            )}
            <ButtonLink href="/club" variant="ghost" size="lg" brand className="border-ivory/30 hover:border-ivory/70 hover:bg-ink/40">
              Discover the club
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}

function JoinCta({ open }: { open: boolean }) {
  return (
    <section aria-labelledby="join-title" className="border-t border-line bg-ink">
      <div className={`${SHELL} py-24 md:py-32`}>
        <h2 id="join-title" className="display max-w-4xl text-[clamp(2.5rem,6vw,5.75rem)]">Bring the car. Join the drive.</h2>
        <div className="mt-12 flex flex-col gap-8 border-t border-line pt-10 md:flex-row md:items-center md:justify-between">
          <p className="max-w-md text-lg leading-relaxed text-ivory/85">
            {open
              ? "Membership is complimentary. Applications take about three minutes and are reviewed individually."
              : "Applications are currently closed. Follow the club on Instagram to hear when they reopen."}
          </p>
          {open && (
            <ButtonLink href="/apply" size="lg" brand className="w-full sm:w-auto">
              Apply for membership
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
            </ButtonLink>
          )}
        </div>
      </div>
    </section>
  );
}
