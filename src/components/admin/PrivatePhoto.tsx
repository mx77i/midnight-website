"use client";
import { useState } from "react";

/** Displays a short-lived signed URL. HEIC is shown natively by Safari; other browsers get a link. */
export function PrivatePhoto({ src, alt, className = "", compact = false }: { src: string | null; alt: string; className?: string; compact?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (!src) return <span className={`flex items-center justify-center bg-ink-3 text-[0.625rem] uppercase tracking-[0.14em] text-faint ${className}`}>No photo</span>;
  if (failed) {
    return (
      <span className={`flex items-center justify-center bg-ink-3 px-2 text-center text-[0.625rem] uppercase tracking-[0.14em] text-faint ${className}`}>
        {compact ? "HEIC" : <a href={src} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Preview not supported here · open original</a>}
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element -- private signed URL, must not pass through the public image optimiser
  return <img src={src} alt={alt} onError={() => setFailed(true)} className={`object-cover ${className}`} loading="lazy" referrerPolicy="no-referrer" />;
}
