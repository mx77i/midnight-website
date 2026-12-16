import Link from "next/link";
import { Logo } from "@/components/Logo";
import { InstagramIcon } from "@/components/ui/Icons";
import type { PublicSettings } from "@/lib/public-data";

export function Footer({ settings }: { settings: PublicSettings }) {
  const year = new Date().getFullYear();
  const link = "text-ivory/80 transition-colors hover:text-ivory";
  return (
    <footer className="border-t border-line bg-ink">
      <div className="mx-auto max-w-[96rem] px-5 pb-10 pt-16 sm:px-8 lg:px-12">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link href="/" aria-label="MIDNIGHT Automotive Club — home" className="inline-block">
              <Logo variant="full" className="w-40" />
            </Link>
            <p className="mt-6 max-w-xs text-sm leading-relaxed text-mute">
              A curated community for European performance cars and sport motorcycles. Dubai, United Arab Emirates.
            </p>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-8 text-sm sm:grid-cols-3 md:col-span-7">
            <div>
              <p className="meta">Club</p>
              <ul className="mt-4 space-y-3">
                <li><Link href="/#about" className={link}>About</Link></li>
                <li><Link href="/#events" className={link}>Events</Link></li>
                <li><Link href="/apply" className={link}>Membership application</Link></li>
              </ul>
            </div>
            <div>
              <p className="meta">Contact</p>
              <ul className="mt-4 space-y-3">
                {settings.instagram_url && (
                  <li>
                    <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-2 ${link}`}>
                      <InstagramIcon /> Instagram
                    </a>
                  </li>
                )}
                {settings.contact_email && (
                  <li><a href={`mailto:${settings.contact_email}`} className={`break-all ${link}`}>{settings.contact_email}</a></li>
                )}
                {!settings.instagram_url && !settings.contact_email && <li className="text-mute">Dubai, UAE</li>}
              </ul>
            </div>
            <div>
              <p className="meta">Legal</p>
              <ul className="mt-4 space-y-3">
                <li><Link href="/privacy" className={link}>Privacy Policy</Link></li>
                <li><Link href="/rules" className={link}>Club Rules</Link></li>
              </ul>
            </div>
          </nav>
        </div>

        <div className="mt-16 flex flex-col gap-3 border-t border-line pt-6 text-xs text-faint sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} MIDNIGHT Automotive Club. All rights reserved.</p>
          <p>Photography via Unsplash, used as mood imagery.</p>
        </div>
      </div>
    </footer>
  );
}
