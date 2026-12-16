import Link from "next/link";
import { Logo } from "@/components/Logo";
import { InstagramIcon } from "@/components/ui/Icons";
import type { PublicSettings } from "@/lib/public-data";

export function Footer({ settings }: { settings: PublicSettings }) {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-line bg-ink">
      <div className="mx-auto grid max-w-[90rem] gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1fr_auto] md:items-end lg:px-12">
        <div className="space-y-6">
          <Link href="/" aria-label="MIDNIGHT Automotive Club — home" className="inline-block">
            <Logo variant="monogram" className="w-12" />
          </Link>
          <p className="text-sm text-mute">Dubai, United Arab Emirates</p>
        </div>
        <div className="flex flex-col gap-6 md:items-end">
          <ul className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm">
            {settings.instagram_url && (
              <li>
                <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-ivory/85 hover:text-ivory">
                  <InstagramIcon /> Instagram
                </a>
              </li>
            )}
            {settings.contact_email && (
              <li>
                <a href={`mailto:${settings.contact_email}`} className="text-ivory/85 hover:text-ivory">
                  {settings.contact_email}
                </a>
              </li>
            )}
            <li><Link href="/privacy" className="text-ivory/85 hover:text-ivory">Privacy Policy</Link></li>
            <li><Link href="/rules" className="text-ivory/85 hover:text-ivory">Club Rules</Link></li>
          </ul>
          <p className="text-xs text-faint">© {year} MIDNIGHT Automotive Club. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
