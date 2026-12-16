import Image from "next/image";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { ButtonLink } from "@/components/ui/Button";
import { ArrowRight, ArrowUpRight } from "@/components/ui/Icons";
import { Reveal } from "@/components/ui/Reveal";
import { getGallery, getHomepageEvent, getPublicSettings, publicMediaUrl, type PublicEvent, type PublicSettings } from "@/lib/public-data";
import { formatEventDate } from "@/lib/format";
import heroDesktop from "../../public/images/hero/hero-desktop.jpg";
import heroMobile from "../../public/images/hero/hero-mobile.jpg";

// Content is edited from the dashboard; refresh at least every minute (admin edits revalidate instantly).
export const revalidate = 60;

const DEFAULT_ABOUT =
  "MIDNIGHT brings together like-minded drivers and riders through curated drives, automotive meets, and shared experiences. Built around a genuine passion for the machines and the people behind them.";

const PILLARS = [
  { title: "Drives", body: "Curated road drives and destination experiences across the UAE." },
  { title: "Community", body: "A network of enthusiasts connected by a shared passion." },
  { title: "Culture", body: "Automotive photography, collaborations, and experiences beyond the road." },
];

// Temporary imagery: detail crops of the approved reference render. Replaced automatically
// as soon as real MIDNIGHT photography is uploaded in Settings → Gallery.
const PREVIEW_GALLERY = [
  { id: "p1", src: "/images/preview/g-porsche.jpg", alt: "Rear of a dark sports car at night", w: 510, h: 260 },
  { id: "p2", src: "/images/preview/g-skyline.jpg", alt: "Dubai skyline at night", w: 402, h: 360 },
  { id: "p3", src: "/images/preview/g-bmw.jpg", alt: "Front of a grey performance saloon at night", w: 360, h: 200 },
  { id: "p4", src: "/images/preview/g-moto.jpg", alt: "Sport motorcycle parked at night", w: 240, h: 190 },
  { id: "p5", src: "/images/preview/g-light.jpg", alt: "Architectural light line on a dark wall", w: 640, h: 500 },
];

export default async function HomePage() {
  const [settings, event, gallery] = await Promise.all([getPublicSettings(), getHomepageEvent(), getGallery()]);

  return (
    <>
      <Header />
      <main id="main">
        <Hero applicationsOpen={settings.applications_open} />
        <About text={settings.about_text || DEFAULT_ABOUT} />
        <NextDrive event={event} settings={settings} />
        <Gallery images={gallery} />
        <JoinCta open={settings.applications_open} />
      </main>
      <Footer settings={settings} />
    </>
  );
}

function Hero({ applicationsOpen }: { applicationsOpen: boolean }) {
  return (
    <section aria-labelledby="hero-title" className="relative">
      {/* Mobile: full, uncropped scene above the copy so no vehicle is cut awkwardly. */}
      <div className="relative pt-18 md:hidden">
        <Image
          src={heroMobile}
          alt="Performance cars and a sport motorcycle parked at night in front of the Dubai skyline"
          priority
          sizes="100vw"
          placeholder="blur"
          className="hero-image h-auto w-full"
        />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-b from-transparent to-ink" />
      </div>

      {/* Desktop/tablet: full-bleed cinematic frame. */}
      <div className="relative hidden h-[max(40rem,min(100svh,48vw))] overflow-hidden md:block">
        <Image
          src={heroDesktop}
          alt="Performance cars and a sport motorcycle parked at night in front of the Dubai skyline"
          priority
          fill
          sizes="100vw"
          placeholder="blur"
          className="hero-image object-cover object-[72%_center]"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-ink/80 via-ink/25 to-transparent" />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-ink" />
      </div>

      <div className="relative mx-auto max-w-[90rem] px-5 pb-16 pt-2 sm:px-8 md:absolute md:inset-0 md:flex md:items-center md:pb-0 md:pt-20 lg:px-12">
        <div className="hero-copy max-w-xl">
          <h1 id="hero-title" className="display text-[2rem] leading-[1.1] xs:text-[2.25rem] sm:text-5xl lg:text-[3.5rem]">
            Driven by <br className="hidden sm:block" />
            the same passion.
          </h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-ivory/85 sm:text-lg">
            A curated automotive community for European performance cars and sport motorcycles.
            <span className="block">Based in Dubai.</span>
          </p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            {applicationsOpen ? (
              <ButtonLink href="/apply" size="lg">
                Apply for membership
                <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
              </ButtonLink>
            ) : null}
            <ButtonLink href="#about" variant="secondary" size="lg">
              Discover MIDNIGHT
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}

function About({ text }: { text: string }) {
  return (
    <section id="about" aria-labelledby="about-title" className="scroll-mt-20 bg-ink">
      <div className="mx-auto max-w-[90rem] px-5 py-24 sm:px-8 md:py-32 lg:px-12">
        <div className="grid gap-10 md:grid-cols-12">
          <Reveal className="md:col-span-4">
            <h2 id="about-title" className="eyebrow">About MIDNIGHT</h2>
          </Reveal>
          <Reveal delay={80} className="md:col-span-8">
            <p className="text-2xl font-light leading-[1.45] tracking-[-0.005em] text-ivory sm:text-[1.875rem]">{text}</p>
          </Reveal>
        </div>

        <ul className="mt-20 grid border-t border-line md:mt-28 md:grid-cols-3">
          {PILLARS.map((p, i) => (
            <li key={p.title} className={`border-b border-line md:border-b-0 ${i > 0 ? "md:border-l" : ""}`}>
              <Reveal delay={i * 90} className={`py-10 md:py-14 ${i === 0 ? "md:pr-10" : "md:px-10"}`}>
                <p className="text-xs tabular-nums tracking-[0.2em] text-faint">0{i + 1}</p>
                <h3 className="mt-6 text-lg font-medium uppercase tracking-[0.22em]">{p.title}</h3>
                <p className="mt-4 max-w-xs text-[0.9375rem] leading-relaxed text-mute">{p.body}</p>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function NextDrive({ event, settings }: { event: PublicEvent | null; settings: PublicSettings }) {
  const when = event?.starts_at ? formatEventDate(event.starts_at) : null;
  return (
    <section id="events" aria-labelledby="events-title" className="scroll-mt-20 border-t border-line bg-ink-2">
      <div className="mx-auto max-w-[90rem] px-5 py-24 sm:px-8 md:py-32 lg:px-12">
        <Reveal className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow">Events</p>
            <h2 id="events-title" className="display mt-5 text-3xl sm:text-4xl">The next drive.</h2>
          </div>
        </Reveal>

        {event ? (
          <Reveal delay={80} className="mt-14 grid gap-10 border-t border-line pt-10 md:grid-cols-12 md:gap-12">
            {event.image_path && (
              <div className="relative aspect-[4/3] overflow-hidden bg-ink-3 md:col-span-6">
                <Image src={publicMediaUrl(event.image_path)} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
              </div>
            )}
            <div className={event.image_path ? "md:col-span-6" : "md:col-span-8"}>
              <dl className="grid grid-cols-2 gap-6 border-b border-line pb-8 text-sm">
                <div>
                  <dt className="eyebrow">Date</dt>
                  <dd className="mt-3 text-ivory">{when ? <>{when.weekday}<br />{when.date}</> : "To be announced"}</dd>
                </div>
                <div>
                  <dt className="eyebrow">Time</dt>
                  <dd className="mt-3 text-ivory">{when ? `${when.time} GST` : "To be announced"}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="eyebrow">Location</dt>
                  <dd className="mt-3 text-ivory">
                    {event.visibility === "members"
                      ? "Shared privately with members"
                      : event.location_name || "To be announced"}
                  </dd>
                </div>
              </dl>
              <h3 className="mt-8 text-2xl font-normal tracking-[0.02em]">{event.title}</h3>
              {event.visibility === "members" && (
                <p className="mt-3 inline-block border border-line px-2.5 py-1 text-[0.6875rem] uppercase tracking-[0.18em] text-mute">
                  Members only
                </p>
              )}
              {event.description && <p className="mt-5 whitespace-pre-line leading-relaxed text-mute">{event.description}</p>}
            </div>
          </Reveal>
        ) : (
          <Reveal delay={80} className="mt-14 border-t border-line pt-10">
            <p className="max-w-xl text-xl font-light leading-relaxed text-ivory/90 sm:text-2xl">
              Something is in the works. Follow MIDNIGHT for the next announcement.
            </p>
            {settings.instagram_url && (
              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-8 inline-flex items-center gap-2 border-b border-line-strong pb-1 text-xs uppercase tracking-[0.2em] text-ivory hover:border-ivory"
              >
                Follow on Instagram <ArrowUpRight />
              </a>
            )}
          </Reveal>
        )}
      </div>
    </section>
  );
}

function Gallery({ images }: { images: { id: string; src: string; alt: string }[] }) {
  const isPreview = images.length === 0;
  const items = isPreview ? PREVIEW_GALLERY : images;
  // Editorial rhythm: wide + narrow, then three across.
  const spans = [
    "col-span-2 aspect-[16/10] md:col-span-7",
    "col-span-1 aspect-square md:col-span-5 md:aspect-auto",
    "col-span-1 aspect-square md:col-span-4 md:aspect-[4/3]",
    "col-span-1 aspect-square md:col-span-4 md:aspect-[4/3]",
    "col-span-1 aspect-square md:col-span-4 md:aspect-[4/3]",
    "col-span-2 aspect-[16/10] md:col-span-12 md:aspect-[21/9]",
  ];
  return (
    <section aria-labelledby="gallery-title" className="bg-ink">
      <div className="mx-auto max-w-[90rem] px-5 py-24 sm:px-8 md:py-32 lg:px-12">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="gallery-title" className="eyebrow">From the road</h2>
          {isPreview && (
            <p className="text-xs text-faint">Preview imagery. MIDNIGHT photography coming soon.</p>
          )}
        </Reveal>
        <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-12 md:gap-4">
          {items.slice(0, 6).map((img, i) => (
            <Reveal
              key={img.id}
              delay={(i % 3) * 80}
              className={`relative overflow-hidden bg-ink-3 ${spans[i]}`}
            >
              <Image
                src={img.src}
                alt={img.alt}
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover transition-transform duration-[1200ms] ease-out hover:scale-[1.02]"
              />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function JoinCta({ open }: { open: boolean }) {
  return (
    <section aria-labelledby="join-title" className="border-t border-line bg-ink">
      <Reveal className="mx-auto flex max-w-[90rem] flex-col items-start gap-10 px-5 py-24 sm:px-8 md:flex-row md:items-end md:justify-between md:py-32 lg:px-12">
        <div>
          <h2 id="join-title" className="display text-3xl sm:text-[2.75rem]">Your next drive<br />starts here.</h2>
          <p className="mt-6 max-w-md leading-relaxed text-mute">
            {open
              ? "Membership is free. Applications are reviewed individually."
              : "Applications are currently closed. Follow MIDNIGHT for news on when they reopen."}
          </p>
        </div>
        {open && (
          <ButtonLink href="/apply" size="lg" className="w-full sm:w-auto">
            Apply to join MIDNIGHT
            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
          </ButtonLink>
        )}
      </Reveal>
    </section>
  );
}
