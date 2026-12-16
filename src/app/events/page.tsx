import type { Metadata } from "next";
import { PublicPage } from "@/components/site/PublicPage";
import { Kicker, PageHero, SHELL } from "@/components/site/Sections";
import { EventCard, NoUpcomingEvents } from "@/components/site/EventCard";
import { getPublicEvents, getPublicSettings } from "@/lib/public-data";
import eventsDubai from "../../../public/images/photo/events-dubai.jpg";

export const metadata: Metadata = {
  title: "Events",
  description: "Drives, meets and private experiences from 777 Car Club in Dubai.",
  alternates: { canonical: "/events" },
};
export const revalidate = 60;

export default async function EventsPage() {
  const [settings, { upcoming, past }] = await Promise.all([getPublicSettings(), getPublicEvents()]);
  return (
    <PublicPage settings={settings}>
      <PageHero
        title="Events."
        intro="Drives, meets and private experiences. Members-only details, such as meeting points, are shared directly with members."
        image={eventsDubai}
        position="60% 60%"
      />

      <section aria-labelledby="upcoming-title" className="bg-ink">
        <div className={`${SHELL} py-20 md:py-28`}>
          <Kicker>Upcoming</Kicker>
          <h2 id="upcoming-title" className="sr-only">Upcoming events</h2>
          <div className="mt-10">
            {upcoming.length ? (
              <ul className="grid gap-6 lg:grid-cols-2">
                {upcoming.map((e) => <li key={e.id}><EventCard event={e} /></li>)}
              </ul>
            ) : (
              <NoUpcomingEvents instagramUrl={settings.instagram_url} />
            )}
          </div>
        </div>
      </section>

      {past.length > 0 && (
        <section aria-labelledby="past-title" className="border-t border-line bg-ink">
          <div className={`${SHELL} py-20 md:py-28`}>
            <Kicker>Past events</Kicker>
            <h2 id="past-title" className="sr-only">Past events</h2>
            <ul className="mt-10 grid gap-6 lg:grid-cols-2">
              {past.map((e) => <li key={e.id}><EventCard event={e} past /></li>)}
            </ul>
          </div>
        </section>
      )}
    </PublicPage>
  );
}
