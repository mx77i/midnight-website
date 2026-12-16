type P = { className?: string };
const base = { fill: "none", stroke: "currentColor", strokeWidth: 1.25, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

export const ArrowRight = ({ className = "size-4" }: P) => (
  <svg viewBox="0 0 16 16" className={className} {...base}><path d="M2 8h11M9 4l4 4-4 4" /></svg>
);
export const ArrowLeft = ({ className = "size-4" }: P) => (
  <svg viewBox="0 0 16 16" className={className} {...base}><path d="M14 8H3M7 4 3 8l4 4" /></svg>
);
export const ArrowUpRight = ({ className = "size-3.5" }: P) => (
  <svg viewBox="0 0 16 16" className={className} {...base}><path d="M5 11 11 5M6 5h5v5" /></svg>
);
export const MenuIcon = ({ className = "size-6" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M3 8h18M3 16h18" /></svg>
);
export const CloseIcon = ({ className = "size-6" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M5 5l14 14M19 5 5 19" /></svg>
);
export const UploadIcon = ({ className = "size-6" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M4 14v5h16v-5" /></svg>
);
export const SearchIcon = ({ className = "size-4" }: P) => (
  <svg viewBox="0 0 16 16" className={className} {...base}><circle cx="7" cy="7" r="4.75" /><path d="m10.5 10.5 3.5 3.5" /></svg>
);
export const CarIcon = ({ className = "size-5" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><path d="M3 15.5v-2.2c0-.8.5-1.5 1.3-1.8L7 10.5l2.3-3c.4-.5 1-.8 1.6-.8h3.4c.7 0 1.3.3 1.7.9l2 2.9 2.4.9c.8.3 1.3 1 1.3 1.8v2.3a1 1 0 0 1-1 1h-1.2M6.2 16.5H15.8M3.9 16.5H3" /><circle cx="5.2" cy="16.5" r="1.7" /><circle cx="17" cy="16.5" r="1.7" /></svg>
);
export const BikeIcon = ({ className = "size-5" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><circle cx="5" cy="16" r="3.25" /><circle cx="19" cy="16" r="3.25" /><path d="M5 16l4.5-6h5l-2.5 6M14.5 10 19 16M13 7h3l1.5 3" /></svg>
);
export const CheckIcon = ({ className = "size-4" }: P) => (
  <svg viewBox="0 0 16 16" className={className} {...base}><path d="m3 8.5 3 3 7-7" /></svg>
);
export const InstagramIcon = ({ className = "size-4" }: P) => (
  <svg viewBox="0 0 24 24" className={className} {...base}><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r=".6" fill="currentColor" /></svg>
);
