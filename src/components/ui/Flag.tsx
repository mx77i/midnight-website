import { flagSrc } from "@/lib/countries";

/** Small country flag (3:2). Decorative: the country name is always shown next to it. */
export function Flag({ code, className = "h-4 w-6" }: { code: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- tiny static SVGs; next/image adds nothing here
    <img src={flagSrc(code)} alt="" width={24} height={16} loading="lazy" decoding="async"
      className={`${className} shrink-0 rounded-[2px] object-cover ring-1 ring-white/15`} />
  );
}
