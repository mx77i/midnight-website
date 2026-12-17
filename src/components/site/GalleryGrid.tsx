"use client";
import Image, { type StaticImageData } from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CloseIcon } from "@/components/ui/Icons";

export type GalleryItem = { id: string; src: string | StaticImageData; alt: string; position?: string };

// Editorial rhythm on a 12-column grid: one wide frame, then tall and square frames.
const SPANS = [
  "col-span-2 md:col-span-8 md:row-span-2",
  "col-span-1 md:col-span-4 md:row-span-2",
  "col-span-1 md:col-span-4",
  "col-span-1 md:col-span-4",
  "col-span-1 md:col-span-4",
  "col-span-2 md:col-span-6 md:row-span-2",
  "col-span-1 md:col-span-6",
  "col-span-1 md:col-span-6",
  "col-span-2 md:col-span-8 md:row-span-2",
  "col-span-1 md:col-span-4",
  "col-span-1 md:col-span-4",
  "col-span-2 md:col-span-12",
];

export function GalleryGrid({ items }: { items: GalleryItem[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);

  const open = (i: number, el: HTMLButtonElement) => {
    opener.current = el;
    setIndex(i);
    dialog.current?.showModal();
  };
  const close = useCallback(() => dialog.current?.close(), []);
  const step = useCallback((d: number) => setIndex((i) => (i === null ? i : (i + d + items.length) % items.length)), [items.length]);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const onClose = () => {
      setIndex(null);
      opener.current?.focus();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    el.addEventListener("close", onClose);
    el.addEventListener("keydown", onKey);
    return () => {
      el.removeEventListener("close", onClose);
      el.removeEventListener("keydown", onKey);
    };
  }, [step]);

  const current = index === null ? null : items[index];

  return (
    <>
      <ul className="grid grid-flow-dense auto-rows-[46vw] grid-cols-2 gap-1.5 sm:gap-2 md:auto-rows-[clamp(12rem,19vw,20rem)] md:grid-cols-12 md:gap-3">
        {items.map((img, i) => (
          <li key={img.id} className={`relative overflow-hidden bg-ink-3 ${SPANS[i % SPANS.length]}`}>
            <button type="button" onClick={(e) => open(i, e.currentTarget)} className="group absolute inset-0 block size-full cursor-zoom-in" aria-label={`View larger: ${img.alt}`}>
              <Image src={img.src} alt={img.alt} fill sizes={i % SPANS.length === 0 ? "(min-width: 768px) 66vw, 100vw" : "(min-width: 768px) 34vw, 50vw"}
                style={img.position ? { objectPosition: img.position } : undefined}
                placeholder={typeof img.src === "string" ? "empty" : "blur"}
                className="object-cover transition-transform duration-[1200ms] ease-[var(--ease-out-soft)] group-hover:scale-[1.035]" />
              <span aria-hidden="true" className="absolute inset-0 bg-ink/0 transition-colors duration-500 group-hover:bg-ink/10" />
            </button>
          </li>
        ))}
      </ul>

      <dialog ref={dialog} data-kind="modal" aria-label="Photo viewer"
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-transparent p-0 text-ivory backdrop:bg-ink/95"
        onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
        {current && (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between px-4 py-3 sm:px-6">
              <p className="text-sm tabular-nums text-mute" aria-live="polite">{(index ?? 0) + 1} / {items.length}</p>
              <button type="button" onClick={close} className="inline-flex size-11 items-center justify-center rounded-full hover:bg-ink-3" aria-label="Close photo viewer">
                <CloseIcon className="size-5" />
              </button>
            </div>
            <figure className="relative mx-4 flex-1 sm:mx-20" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
              <Image src={current.src} alt={current.alt} fill sizes="100vw" className="object-contain" />
            </figure>
            <div className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6">
              <button type="button" onClick={() => step(-1)} className="inline-flex size-11 items-center justify-center rounded-full border border-line-strong hover:border-ivory/60" aria-label="Previous photo"><ArrowLeft /></button>
              <p className="line-clamp-2 max-w-xl text-center text-sm text-ivory-dim">{current.alt}</p>
              <button type="button" onClick={() => step(1)} className="inline-flex size-11 items-center justify-center rounded-full border border-line-strong hover:border-ivory/60" aria-label="Next photo"><ArrowRight /></button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
