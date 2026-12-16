import Image, { type StaticImageData } from "next/image";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { ButtonLink } from "@/components/ui/Button";
import { ArrowRight, ArrowUpRight, LockIcon } from "@/components/ui/Icons";
import { Reveal } from "@/components/ui/Reveal";
import { getGallery, getHomepageEvent, getPublicSettings, publicMediaUrl, type PublicEvent, type PublicSettings } from "@/lib/public-data";
import { formatEventDate } from "@/lib/format";
import hero from "../../public/images/photo/hero.jpg";
import heroPortrait from "../../public/images/photo/hero-portrait.jpg";
import headlight from "../../public/images/photo/headlight.jpg";
import mountainRoad from "../../public/images/photo/mountain-road.jpg";
import threeM from "../../public/images/photo/three-m.jpg";
import taillight from "../../public/images/photo/taillight.jpg";
import duskRoad from "../../public/images/photo/dusk-road.jpg";
import gt3rs from "../../public/images/photo/gt3rs-sunset.jpg";
import m4Front from "../../public/images/photo/m4-front.jpg";
import superbike from "../../public/images/photo/superbike.jpg";
import turboSnow from "../../public/images/photo/turbo-snow.jpg";
import garageLights from "../../public/images/photo/garage-lights.jpg";

// Content is edited from the dashboard; refresh at least every minute (admin edits revalidate instantly).
export const revalidate = 60;

const DEFAULT_ABOUT =
  "MIDNIGHT brings together like-minded drivers and riders through curated drives, automotive meets, and shared experiences. Built around a genuine passion for the machines and the people behind them.";

const PILLARS: { title: string; body: string; image: StaticImageData; alt: string }[] = [
  { title: "Drives", body: "Curated road drives and destination experiences across the UAE and beyond. Early starts, good roads, a considered pace.", image: mountainRoad, alt: "A car on a winding mountain road seen from above" },
  { title: "Community", body: "A network of enthusiasts connected by a shared passion, not by what they drive. Members look out for one another.", image: threeM, alt: "Three performance saloons parked side by side at night" },
  { title: "Culture", body: "Automotive photography, collaborations and experiences beyond the road, with the design and craft that make these machines special.", image: taillight, alt: "The rear light bar of a sports car in the rain" },
];

// Licensed stock photography (Unsplash), used as mood imagery only. Replaced automatically
// as soon as real MIDNIGHT photography is uploaded in Settings → Gallery.
const PREVIEW_GALLERY: { id: string; src: StaticImageData; alt: string; position?: string }[] = [
  { id: "p1", src: gt3rs, alt: "Rear three-quarter view of a sports car at sunset" },
  { id: "p2", src: turboSnow, alt: "A grey sports car on a wet cobbled street in the snow" },
  { id: "p3", src: m4Front, alt: "Headlights of a dark performance coupe" },
  { id: "p4", src: superbike, alt: "A black sport motorcycle in an empty car park" },
  { id: "p5", src: garageLights, alt: "A car under strip lights in an underground garage", position: "50% 78%" },
];

export default async function HomePage() {
  const [settings, event, gallery] = await Promise.all([getPublicSettings(), getHomepageEvent(), getGallery()]);

  return (
    <>
      <Header />
      <main id="main">
        <Hero applicationsOpen={settings.applications_open} />
        <About text={settings.about_text || DEFAULT_ABOUT} />
        <Pillars />
        <NextDrive event={event} settings={settings} />
        <Gallery images={gallery} />
        <JoinCta open={settings.applications_open} />
      </main>
      <Footer settings={settings} />
    </>
  );
}

const SHELL = "mx-auto max-w-[96rem] px-5 sm:px-8 lg:px-12";

function Hero({ applicationsOpen }: { applicationsOpen: boolean }) {
  return (
    <section aria-labelledby="hero-title" className="relative isolate flex min-h-[max(38rem,100svh)] flex-col overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <Image src={heroPortrait} alt="" priority sizes="100vw" placeholder="blur" className="hero-image size-full object-cover object-[50%_55%] md:hidden" />
        <Image src={hero} alt="" priority sizes="100vw" placeholder="blur" className="hero-image hidden size-full object-cover object-[50%_62%] md:block" />
        {/* Quiet the sky under the headline and the road under the copy. */}
        <div className="absolute inset-x-0 top-0 h-[55%] bg-gradient-to-b from-ink/80 via-ink/35 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-ink via-ink/60 to-transparent" />
      </div>
      <span className="sr-only">A black sports car parked on an open road at dusk.</span>

      <div className={`${SHELL} flex w-full flex-1 flex-col justify-between pb-8 pt-24 sm:pb-12 sm:pt-32`}>
        <h1 id="hero-title" className="display text-[clamp(2.6rem,12.4vw,4.5rem)] sm:text-[clamp(3.5rem,8vw,6rem)] md:text-[clamp(3.5rem,6.6vw,8rem)]">
          <span className="line-mask"><span>Driven by</span></span>{" "}
          <span className="line-mask"><span>the same</span></span>{" "}
          <span className="line-mask"><span>passion.</span></span>
        </h1>

        <div className="hero-copy grid gap-8 lg:grid-cols-12 lg:items-end">
          <p className="max-w-sm text-body leading-relaxed text-ivory/85 sm:text-base lg:col-span-5">
            A curated automotive community for European performance cars and sport motorcycles. Based in Dubai.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:col-span-7 lg:justify-end">
            {applicationsOpen ? (
              <ButtonLink href="/apply" size="lg" brand>
                Apply for membership
                <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
              </ButtonLink>
            ) : null}
            <ButtonLink href="#about" variant="ghost" size="lg" brand className="border-ivory/25 bg-ink/30 backdrop-blur-sm hover:border-ivory/60 hover:bg-ink/50">
              Discover MIDNIGHT
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}

function SectionIndex({ n, label }: { n: string; label: string }) {
  return (
    <p className="meta flex items-center gap-3">
      <span className="tabular-nums text-ivory">{n}</span>
      <span aria-hidden="true" className="h-px w-8 bg-line-strong" />
      <span>{label}</span>
    </p>
  );
}

function About({ text }: { text: string }) {
  return (
    <section id="about" aria-labelledby="about-title" className="scroll-mt-20 bg-ink">
      <div className={`${SHELL} grid gap-14 py-24 md:grid-cols-12 md:gap-8 md:py-36`}>
        <div className="md:col-span-7 lg:col-span-7">
          <SectionIndex n="01" label="About" />
          <h2 id="about-title" className="display mt-10 text-[clamp(2.1rem,5.4vw,5.25rem)]">
            Good roads. Great machines. The right company.
          </h2>
          <div className="mt-12 grid gap-10 lg:grid-cols-7">
            <p className="text-lg leading-relaxed text-ivory/85 lg:col-span-4">{text}</p>
            <dl className="space-y-5 border-t border-line pt-5 text-sm lg:col-span-3 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-1">
              <div><dt className="text-mute">Based in</dt><dd className="mt-1 text-ivory">Dubai, United Arab Emirates</dd></div>
              <div><dt className="text-mute">For</dt><dd className="mt-1 text-ivory">European performance cars and sport motorcycles</dd></div>
              <div><dt className="text-mute">Membership</dt><dd className="mt-1 text-ivory">Free, by application</dd></div>
            </dl>
          </div>
        </div>
        <Reveal className="relative md:col-span-5 md:mt-28">
          <div className="relative aspect-[4/5] overflow-hidden bg-ink-3">
            <Image src={headlight} alt="Close-up of a classic sports car's round headlight" fill sizes="(min-width: 768px) 40vw, 100vw" placeholder="blur" className="object-cover object-[60%_center]" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Pillars() {
  return (
    <section id="drives" aria-labelledby="pillars-title" className="scroll-mt-20 border-t border-line bg-ink">
      <div className={`${SHELL} py-24 md:py-32`}>
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <SectionIndex n="02" label="The club" />
            <h2 id="pillars-title" className="display mt-10 text-[clamp(2rem,4.6vw,4rem)]">On the road,<br className="hidden sm:block" /> and off it.</h2>
          </div>
          <p className="max-w-sm text-mute md:text-right">Three things we care about. Everything MIDNIGHT does comes back to one of them.</p>
        </div>

        <ol className="mt-16 border-t border-line md:mt-20">
          {PILLARS.map((p, i) => (
            <li key={p.title} className="group border-b border-line">
              <div className="grid gap-6 py-10 md:grid-cols-2 md:gap-x-10 lg:grid-cols-12 lg:items-center lg:gap-8 lg:py-12">
                <span aria-hidden="true" className="display text-[3.5rem] text-[#66696e] transition-colors duration-500 group-hover:text-mute md:col-span-2 lg:col-span-2 lg:text-[5.5rem]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="display text-[2rem] md:col-span-2 md:-mt-4 lg:col-span-4 lg:mt-0 lg:text-[2.75rem]">{p.title}</h3>
                <p className="max-w-md leading-relaxed text-mute transition-colors duration-500 group-hover:text-ivory/85 lg:col-span-3">{p.body}</p>
                <div className="relative aspect-[16/10] overflow-hidden bg-ink-3 lg:col-span-3">
                  <Image
                    src={p.image}
                    alt={p.alt}
                    fill
                    sizes="(min-width: 1024px) 25vw, (min-width: 768px) 50vw, 100vw"
                    placeholder="blur"
                    className="object-cover grayscale-[60%] brightness-[0.8] transition-[filter,transform] duration-700 ease-out group-hover:scale-[1.03] group-hover:grayscale-0 group-hover:brightness-100"
                  />
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function NextDrive({ event, settings }: { event: PublicEvent | null; settings: PublicSettings }) {
  const when = event?.starts_at ? formatEventDate(event.starts_at) : null;
  const image = event?.image_path ? publicMediaUrl(event.image_path) : duskRoad;
  return (
    <section id="events" aria-labelledby="events-title" className="relative isolate scroll-mt-20 overflow-hidden border-t border-line">
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <Image src={image} alt="" fill sizes="100vw" className="object-cover object-center" />
        <div className="absolute inset-0 bg-ink/45" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-ink/10 md:bg-gradient-to-r md:from-ink md:via-ink/75 md:to-ink/5" />
      </div>

      <div className={`${SHELL} flex min-h-[36rem] flex-col justify-between gap-16 py-20 sm:min-h-[44rem] md:min-h-[46rem] md:py-28`}>
        <SectionIndex n="03" label="Events" />

        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-7">
            <h2 id="events-title" className={`display ${event ? "text-[clamp(1.5rem,2.6vw,2.25rem)] text-ivory/70" : "text-[clamp(2.75rem,7.4vw,7rem)]"}`}>The next drive.</h2>

            {event ? (
              <div className="mt-6">
                <h3 className="display text-[clamp(2.5rem,6.4vw,6.25rem)]">{event.title}</h3>
                {event.description && <p className="mt-8 max-w-lg whitespace-pre-line text-[1.0625rem] leading-relaxed text-ivory/80">{event.description}</p>}
              </div>
            ) : (
              <div className="mt-10 max-w-md">
                <p className="title text-2xl text-ivory sm:text-[1.75rem]">Something is in the works.</p>
                <p className="mt-4 leading-relaxed text-ivory/75">Drives are announced when the route is set. Follow MIDNIGHT for the next announcement.</p>
                {settings.instagram_url && (
                  <a
                    href={settings.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-8 inline-flex items-center gap-2 border-b border-ivory/40 pb-1 text-small font-medium uppercase tracking-[0.1em] text-ivory transition-colors [font-stretch:112%] hover:border-ivory"
                  >
                    Follow on Instagram <ArrowUpRight />
                  </a>
                )}
              </div>
            )}
          </div>

          {event && (
            <dl className="grid grid-cols-2 gap-x-6 gap-y-8 self-end border-t border-ivory/20 pt-8 md:col-span-5 md:col-start-8">
              <div>
                <dt className="meta">Date</dt>
                <dd className="mt-3 text-ivory">
                  {when ? <><span className="block">{when.weekday}</span><span className="block text-ivory/75">{when.date}</span></> : "To be announced"}
                </dd>
              </div>
              <div>
                <dt className="meta">Time</dt>
                <dd className="mt-3 text-ivory">{when ? `${when.time} GST` : "To be announced"}</dd>
              </div>
              <div className="col-span-2">
                <dt className="meta">Location</dt>
                <dd className="mt-3 text-ivory">
                  {event.visibility === "members" ? (
                    <span className="inline-flex items-center gap-2"><LockIcon /> Shared privately with members</span>
                  ) : (
                    event.location_name || "To be announced"
                  )}
                </dd>
              </div>
            </dl>
          )}
        </div>
      </div>
    </section>
  );
}

// Editorial rhythm: one large frame, then supporting frames of different proportions.
const GALLERY_SPANS = [
  "col-span-2 md:col-span-7 md:row-span-2",
  "col-span-1 row-span-2 md:col-span-5 md:row-span-2",
  "col-span-1 md:col-span-4",
  "col-span-1 md:col-span-4",
  "col-span-2 md:col-span-4",
  "col-span-2 md:col-span-12",
];

function gallerySpan(i: number, n: number) {
  // Keep the composition whole when fewer photos have been uploaded.
  if (n === 1) return "col-span-2 row-span-2 md:col-span-12 md:row-span-2";
  if (n === 2 && i === 1) return "col-span-2 md:col-span-5 md:row-span-2";
  if (n === 3 && i === 2) return "col-span-1 row-span-2 md:col-span-12 md:row-span-1";
  if (n === 4 && i === 3) return "col-span-1 md:col-span-8";
  return GALLERY_SPANS[i];
}

function Gallery({ images }: { images: { id: string; src: string; alt: string }[] }) {
  const isPreview = images.length === 0;
  const items: { id: string; src: string | StaticImageData; alt: string; position?: string }[] = isPreview ? PREVIEW_GALLERY : images;
  const shown = items.slice(0, 6);
  return (
    <section id="gallery" aria-labelledby="gallery-title" className="scroll-mt-20 bg-ink">
      <div className={`${SHELL} py-24 md:py-32`}>
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <SectionIndex n="04" label="Gallery" />
            <h2 id="gallery-title" className="display mt-10 text-[clamp(2rem,4.6vw,4rem)]">From the road.</h2>
          </div>
          {isPreview && (
            <p className="max-w-xs text-sm text-faint md:text-right">Mood imagery from Unsplash photographers. MIDNIGHT photography is coming soon.</p>
          )}
        </div>
        <div className="mt-14 grid auto-rows-[44vw] grid-cols-2 gap-2 sm:gap-3 md:auto-rows-[clamp(13rem,21vw,21rem)] md:grid-cols-12 md:gap-4">
          {shown.map((img, i) => (
            <Reveal key={img.id} delay={(i % 3) * 70} className={`group relative overflow-hidden bg-ink-3 ${gallerySpan(i, shown.length)}`}>
              <Image
                src={img.src}
                alt={img.alt}
                fill
                sizes={i === 0 ? "(min-width: 768px) 60vw, 100vw" : "(min-width: 768px) 40vw, 50vw"}
                style={img.position ? { objectPosition: img.position } : undefined}
                className="object-cover transition-transform duration-[1200ms] ease-[var(--ease-out-soft)] group-hover:scale-[1.035]"
              />
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-2 bg-gradient-to-t from-ink/85 to-transparent px-4 pb-3 pt-10 text-small text-ivory/90 opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                {img.alt}
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function JoinCta({ open }: { open: boolean }) {
  return (
    <section aria-labelledby="join-title" className="relative overflow-hidden border-t border-line bg-ink-2">
      <div className={`${SHELL} py-24 md:py-36`}>
        <SectionIndex n="05" label="Membership" />
        <h2 id="join-title" className="display mt-10 text-[clamp(2.6rem,6.7vw,8rem)]">
          Your next drive <br className="hidden md:block" />starts here.
        </h2>
        <div className="mt-14 flex flex-col gap-10 border-t border-line pt-10 md:flex-row md:items-center md:justify-between">
          <p className="max-w-md text-lg leading-relaxed text-ivory/85">
            {open
              ? "Membership is free. Applications are reviewed individually."
              : "Applications are currently closed. Follow MIDNIGHT for news on when they reopen."}
          </p>
          {open && (
            <ButtonLink href="/apply" size="lg" brand className="w-full sm:w-auto">
              Apply to join MIDNIGHT
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
            </ButtonLink>
          )}
        </div>
      </div>
    </section>
  );
}
