import Link from "next/link";
import { GroupMark, Logo } from "@/components/Logo";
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
            <Link href="/" aria-label="777 Car Club, home" className="inline-block">
              <Logo variant="full" className="w-52" />
            </Link>
            <p className="mt-6 max-w-xs text-sm leading-relaxed text-mute">
              A private automotive community for owners of exceptional cars. Dubai, United Arab Emirates.
            </p>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-8 text-sm sm:grid-cols-3 md:col-span-7">
            <div>
              <h2 className="meta">Club</h2>
              <ul className="mt-4 space-y-3">
                <li><Link href="/about" className={link}>About</Link></li>
                <li><Link href="/club" className={link}>The Club</Link></li>
                <li><Link href="/events" className={link}>Events</Link></li>
                <li><Link href="/gallery" className={link}>Gallery</Link></li>
                <li><Link href="/apply" className={link}>Apply for membership</Link></li>
              </ul>
            </div>
            <div>
              <h2 className="meta">Contact</h2>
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
              <h2 className="meta">Legal</h2>
              <ul className="mt-4 space-y-3">
                <li><Link href="/privacy" className={link}>Privacy Policy</Link></li>
                <li><Link href="/rules" className={link}>Club Rules</Link></li>
              </ul>
            </div>
          </nav>
        </div>

        <div className="mt-16 flex flex-col gap-4 border-t border-line pt-6 text-xs text-faint sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-6">
            <GroupMark />
            <p>© {year} 777 Group. All rights reserved.</p>
          </div>
          <p>Preview photography via Unsplash.</p>
        </div>
      </div>
    </footer>
  );
}
