"use client";
import { useEffect } from "react";
import Lenis from "lenis";

/**
 * Gentle wheel smoothing on the public site (Lenis). Touch scrolling stays native, keyboard and
 * anchor scrolling keep working, and it is off entirely for people who prefer reduced motion.
 */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.12, anchors: { offset: -80 }, autoRaf: true });
    return () => lenis.destroy();
  }, []);
  return null;
}
