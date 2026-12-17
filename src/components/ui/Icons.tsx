import type { ReactNode } from "react";

type P = { className?: string };

/**
 * Every icon carries intrinsic width/height attributes. A className that sets position or
 * colour but no size (e.g. "absolute left-4 text-mute") can therefore never make an icon
 * fill its container — the cause of the oversized magnifying glass on the old Members page.
 * Tailwind size classes (size-4, size-5 …) still override the attributes.
 */
function icon(viewBox: number, defaultSize: number, defaultClass: string, paths: ReactNode) {
  function Icon({ className = defaultClass }: P) {
    return (
      <svg
        viewBox={`0 0 ${viewBox} ${viewBox}`}
        width={defaultSize}
        height={defaultSize}
        className={`shrink-0 ${className}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={viewBox === 16 ? 1.3 : 1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        {paths}
      </svg>
    );
  }
  return Icon;
}

export const ArrowRight = icon(16, 16, "size-4", <path d="M2 8h11M9 4l4 4-4 4" />);
export const ArrowLeft = icon(16, 16, "size-4", <path d="M14 8H3M7 4 3 8l4 4" />);
export const ArrowUpRight = icon(16, 14, "size-3.5", <path d="M5 11 11 5M6 5h5v5" />);
export const ChevronRight = icon(16, 16, "size-4", <path d="m6 3.5 4.5 4.5L6 12.5" />);
export const ChevronDown = icon(16, 16, "size-4", <path d="m3.5 6 4.5 4.5L12.5 6" />);
export const MenuIcon = icon(24, 24, "size-6", <path d="M3 8h18M3 16h18" />);
export const CloseIcon = icon(24, 24, "size-6", <path d="M5 5l14 14M19 5 5 19" />);
export const UploadIcon = icon(24, 24, "size-6", <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M4 14v5h16v-5" />);
export const DownloadIcon = icon(16, 16, "size-4", <path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M2.5 13.5h11" />);
export const SearchIcon = icon(16, 16, "size-4", <><circle cx="7" cy="7" r="4.75" /><path d="m10.5 10.5 3.5 3.5" /></>);
export const PlusIcon = icon(16, 16, "size-4", <path d="M8 3v10M3 8h10" />);
export const CheckIcon = icon(16, 16, "size-4", <path d="m3 8.5 3 3 7-7" />);
export const XSmallIcon = icon(16, 16, "size-4", <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />);
export const CarIcon = icon(24, 20, "size-5",
  <><path d="M3 15.5v-2.2c0-.8.5-1.5 1.3-1.8L7 10.5l2.3-3c.4-.5 1-.8 1.6-.8h3.4c.7 0 1.3.3 1.7.9l2 2.9 2.4.9c.8.3 1.3 1 1.3 1.8v2.3a1 1 0 0 1-1 1h-1.2M6.2 16.5H15.8M3.9 16.5H3" /><circle cx="5.2" cy="16.5" r="1.7" /><circle cx="17" cy="16.5" r="1.7" /></>);
export const BikeIcon = icon(24, 20, "size-5",
  <><circle cx="5" cy="16" r="3.25" /><circle cx="19" cy="16" r="3.25" /><path d="M5 16l4.5-6h5l-2.5 6M14.5 10 19 16M13 7h3l1.5 3" /></>);
export const InstagramIcon = icon(24, 16, "size-4",
  <><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r=".6" fill="currentColor" /></>);
export const ImageIcon = icon(24, 20, "size-5",
  <><rect x="3.5" y="4.5" width="17" height="15" rx="1.5" /><circle cx="9" cy="10" r="1.6" /><path d="m4 17 5-4.5 4 3.5 2.5-2 4.5 4" /></>);

/* Admin navigation */
export const InboxIcon = icon(24, 20, "size-5", <><path d="M3.5 13.5 6 5.5h12l2.5 8V19a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1Z" /><path d="M3.5 13.5H8l1.5 2.5h5l1.5-2.5h4.5" /></>);
export const UsersIcon = icon(24, 20, "size-5", <><circle cx="9" cy="8.5" r="3.25" /><path d="M3 19.5c.6-3.2 3-5 6-5s5.4 1.8 6 5" /><path d="M15.5 5.6a3.2 3.2 0 0 1 0 5.8M17.5 14.8c1.8.6 3 2.2 3.5 4.7" /></>);
export const CalendarIcon = icon(24, 20, "size-5", <><rect x="3.5" y="5" width="17" height="15" rx="1.5" /><path d="M3.5 9.5h17M8 3v4M16 3v4" /></>);
export const HandshakeIcon = icon(24, 20, "size-5", <><rect x="3.5" y="7.5" width="17" height="12" rx="1.5" /><path d="M9 7.5V5.5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3.5 12.5h17M10.5 12.5v1.5h3v-1.5" /></>);
export const SettingsIcon = icon(24, 20, "size-5", <><circle cx="12" cy="12" r="3" /><path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2 5.5 5.5" /></>);
export const LogoutIcon = icon(24, 20, "size-5", <><path d="M14 4.5H6a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h8" /><path d="M10.5 12h10M17 8.5l3.5 3.5-3.5 3.5" /></>);
export const ExternalIcon = icon(24, 20, "size-5", <><path d="M13.5 4.5h6v6M19.5 4.5 11 13" /><path d="M17 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h5" /></>);
export const HomeIcon = icon(16, 14, "size-3.5", <path d="M2.5 7.2 8 2.5l5.5 4.7V13a.5.5 0 0 1-.5.5h-3.2V10H6.2v3.5H3a.5.5 0 0 1-.5-.5Z" />);
export const DashboardIcon = icon(24, 20, "size-5", <><rect x="4" y="4" width="7" height="7" rx="1" /><rect x="13" y="4" width="7" height="4.5" rx="1" /><rect x="13" y="10.5" width="7" height="9.5" rx="1" /><rect x="4" y="13" width="7" height="7" rx="1" /></>);
export const ChartIcon = icon(24, 20, "size-5", <><path d="M4 20h16" /><path d="M7 16V11" /><path d="M12 16V6" /><path d="M17 16v-7" /></>);
export const PinIcon = icon(16, 14, "size-3.5", <><path d="M8 14s4.5-4.2 4.5-7.6a4.5 4.5 0 0 0-9 0C3.5 9.8 8 14 8 14Z" /><circle cx="8" cy="6.4" r="1.6" /></>);
export const LockIcon = icon(16, 14, "size-3.5", <><rect x="3" y="7" width="10" height="7" rx="1" /><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" /></>);
export const MailIcon = icon(16, 16, "size-4", <><rect x="2" y="3.5" width="12" height="9" rx="1" /><path d="m2.5 4.5 5.5 4 5.5-4" /></>);
export const NoteIcon = icon(16, 16, "size-4", <><path d="M3 2.5h7l3 3v8H3Z" /><path d="M5.5 7.5h5M5.5 10h3.5" /></>);
export const ClockIcon = icon(16, 16, "size-4", <><circle cx="8" cy="8" r="5.75" /><path d="M8 5v3.2l2 1.3" /></>);
