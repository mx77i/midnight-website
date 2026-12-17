import type { Metadata } from "next";
import { LegalPage } from "@/components/site/LegalPage";

export const metadata: Metadata = { title: "Club Rules & Code of Conduct" };
export const revalidate = 3600;

export default function RulesPage() {
  return (
    <LegalPage title="Club Rules & Code of Conduct" updated="16 December 2026">
      <section>
        <p>
          777 Car Club exists to share a passion for exceptional machines, responsibly. Every member, guest and partner
          agrees to these rules. They apply to every 777 Car Club drive, meet and event, and to the journey to and from it.
        </p>
      </section>
      <section>
        <h2>1. On the road</h2>
        <ul>
          <li>Obey UAE traffic law, speed limits and the instructions of police and event marshals at all times.</li>
          <li><strong>Street racing, speed contests, drifting, burnouts and stunts on public roads are strictly prohibited.</strong></li>
          <li><strong>Reckless or dangerous driving or riding is not tolerated</strong>, including tailgating, aggressive overtaking and excessive revving in residential areas.</li>
          <li><strong>No dangerous convoy behaviour:</strong> do not block lanes, hold traffic back, run red lights to keep up, or pressure other road users. Keep safe gaps and drive as individuals, not a pack.</li>
          <li>Never drive or ride under the influence of alcohol, drugs or medication that affects your ability.</li>
          <li>Vehicles must be roadworthy, registered and insured, with valid licences for driver or rider.</li>
          <li>Motorcyclists must wear appropriate protective equipment.</li>
        </ul>
      </section>
      <section>
        <h2>2. At meets and events</h2>
        <ul>
          <li>Respect venues, their staff, neighbours and other visitors. Leave every location as you found it.</li>
          <li>Arrive and depart quietly and at low speed.</li>
          <li>Follow the organiser&apos;s instructions on parking, timings and conduct.</li>
          <li>Private meeting points shared with members must not be published or passed on without permission.</li>
        </ul>
      </section>
      <section>
        <h2>3. Respect for people</h2>
        <ul>
          <li><strong>Harassment, discrimination, intimidation or abusive behaviour of any kind</strong>, in person or online, is not tolerated.</li>
          <li>Ask before photographing people or their number plates, and respect a request not to be photographed or tagged.</li>
          <li>Respect UAE laws and cultural norms, including on public conduct and social media.</li>
        </ul>
      </section>
      <section>
        <h2>4. Membership</h2>
        <ul>
          <li>Membership is free, personal and non-transferable. Every application is reviewed individually and the administrator&apos;s decision is final.</li>
          <li>777 Car Club may decline an application, or suspend or end a membership, at its discretion, in particular for any breach of these rules.</li>
          <li>Participation in any drive or event is voluntary and at your own risk. You remain solely responsible for your vehicle, your conduct and compliance with the law.</li>
        </ul>
      </section>
      <section>
        <h2>5. Content</h2>
        <p>
          777 Car Club may photograph and film its events. By attending, you agree that images in which you or your
          vehicle appear may be used on 777 Car Club channels. If you would prefer not to appear, tell the organiser at the
          event or contact us and we will do our best to accommodate you.
        </p>
      </section>
    </LegalPage>
  );
}
