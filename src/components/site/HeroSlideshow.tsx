"use client";

import Image, { type StaticImageData } from "next/image";
import { useCallback, useEffect, useState, useSyncExternalStore, type CSSProperties } from "react";

export type HeroSlide = {
  src: StaticImageData;
  label: string;
  alt: string;
  /** object-position on phones (portrait crop) and from md up (landscape crop). */
  mobile: string;
  desktop: string;
};

const INTERVAL = 5000;
const REDUCE = "(prefers-reduced-motion: reduce)";

function subscribeReduced(cb: () => void) {
  const mq = window.matchMedia(REDUCE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export function HeroSlideshow({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  // People who ask for reduced motion start paused; they can still press play.
  const reduced = useSyncExternalStore(subscribeReduced, () => window.matchMedia(REDUCE).matches, () => false);
  const [userPaused, setUserPaused] = useState<boolean | null>(null);
  const paused = userPaused ?? reduced;
  const [cycle, setCycle] = useState(0);

  const go = useCallback((i: number) => {
    setIndex(i);
    setCycle((c) => c + 1);
  }, []);

  useEffect(() => {
    if (paused || slides.length < 2) return;
    const id = window.setTimeout(() => {
      if (document.visibilityState === "visible") setIndex((i) => (i + 1) % slides.length);
      setCycle((c) => c + 1);
    }, INTERVAL);
    return () => window.clearTimeout(id);
  }, [paused, cycle, slides.length]);

  return (
    <>
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-ink">
        {slides.map((s, i) => (
          <div
            key={s.label}
            className="hero-slide absolute inset-0"
            data-active={i === index ? "" : undefined}
            style={{ "--pos-m": s.mobile, "--pos-d": s.desktop } as CSSProperties}
          >
            <Image
              src={s.src}
              alt=""
              priority={i === 0}
              loading={i === 0 ? undefined : "eager"}
              sizes="100vw"
              placeholder="blur"
              className="size-full object-cover object-[var(--pos-m)] md:object-[var(--pos-d)]"
            />
          </div>
        ))}
        {/* Quiet the sky under the headline and the road under the copy. */}
        <div className="absolute inset-x-0 top-0 h-[55%] bg-gradient-to-b from-ink/85 via-ink/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-[50%] bg-gradient-to-t from-ink via-ink/65 to-transparent" />
      </div>

      <p className="sr-only" aria-live={paused ? "polite" : "off"}>
        {slides[index]?.alt}
      </p>

      <div className="hero-copy flex items-center gap-4 sm:gap-6">
        <button
          type="button"
          onClick={() => setUserPaused(!paused)}
          aria-label={paused ? "Play slideshow" : "Pause slideshow"}
          className="grid size-8 shrink-0 place-items-center rounded-full border border-ivory/25 text-ivory/80 transition-colors hover:border-ivory/60 hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ivory"
        >
          {paused ? (
            <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M3 1.5v9l7.5-4.5z" fill="currentColor" /></svg>
          ) : (
            <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M3 1.5h2v9H3zM7 1.5h2v9H7z" fill="currentColor" /></svg>
          )}
        </button>
        <ol className="grid flex-1 grid-cols-4 gap-3 sm:gap-5">
          {slides.map((s, i) => (
            <li key={s.label}>
              <button
                type="button"
                onClick={() => go(i)}
                aria-label={`Show ${s.label}`}
                aria-current={i === index ? "true" : undefined}
                className="group block w-full py-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ivory"
              >
                <span className="relative block h-px w-full overflow-hidden bg-ivory/20">
                  <span
                    key={i === index ? cycle : undefined}
                    className="hero-progress absolute inset-y-0 left-0 bg-ivory"
                    data-state={i === index ? (paused ? "paused" : "running") : i < index ? "done" : "idle"}
                    style={{ "--hero-interval": `${INTERVAL}ms` } as CSSProperties}
                  />
                </span>
                <span
                  className={`meta mt-3 hidden truncate transition-colors sm:block ${i === index ? "text-ivory" : "text-ivory/45 group-hover:text-ivory/75"}`}
                >
                  {s.label}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}
