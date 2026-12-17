import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";

export const SHELL = "mx-auto max-w-[96rem] px-5 sm:px-8 lg:px-12";

/** Small gold rule + label. Used once per section, only where it names the section. */
export function Kicker({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-3 text-sm font-medium text-ivory-dim">
      <span aria-hidden="true" className="h-px w-6 bg-gold" />
      {children}
    </p>
  );
}

/** Opening band for inner pages: photograph with headline and short introduction. */
export function PageHero({
  title,
  intro,
  image,
  alt = "",
  position = "50% 50%",
  children,
}: {
  title: ReactNode;
  intro?: ReactNode;
  image: StaticImageData;
  alt?: string;
  position?: string;
  children?: ReactNode;
}) {
  return (
    <section aria-labelledby="page-title" className="relative isolate overflow-hidden">
      <div aria-hidden={alt ? undefined : true} className="absolute inset-0 -z-10">
        <Image src={image} alt={alt} priority placeholder="blur" fill sizes="100vw" style={{ objectPosition: position }} className="hero-image object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/60 to-ink/30" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink/80 via-ink/30 to-transparent" />
      </div>
      <div className={`${SHELL} flex min-h-[30rem] flex-col justify-end pb-14 pt-36 sm:min-h-[36rem] sm:pb-20 lg:min-h-[40rem]`}>
        <div className="hero-copy max-w-3xl">
          <h1 id="page-title" className="display text-[clamp(2.75rem,7vw,5.75rem)]">{title}</h1>
          {intro && <p className="mt-6 max-w-xl text-lg leading-relaxed text-ivory/85">{intro}</p>}
          {children}
        </div>
      </div>
    </section>
  );
}
