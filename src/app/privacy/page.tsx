import type { Metadata } from "next";
import { LegalPage } from "@/components/site/LegalPage";

export const metadata: Metadata = { title: "Privacy Policy" };
export const revalidate = 3600;

// NOTE FOR THE FOUNDER: this policy is a plain-language starting point prepared for a small
// UAE-based community. It must be reviewed by a qualified UAE legal professional (e.g. against
// Federal Decree-Law No. 45 of 2021 on the Protection of Personal Data) before launch.

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="17 December 2026">
      <section>
        <p>
          This policy explains what personal information 777 Car Club (&ldquo;the Club&rdquo;, &ldquo;we&rdquo;), operated by 777 Group, collects, why,
          and how it is protected. The Club is a complimentary, application-reviewed automotive community based in Dubai, United Arab Emirates.
        </p>
      </section>
      <section>
        <h2>What we collect</h2>
        <p>When you apply for membership we collect only what we need to review your application:</p>
        <ul>
          <li>Your full name, Instagram username, email address and WhatsApp number.</li>
          <li>Your nationality.</li>
          <li>Your vehicle type, manufacturer, model, model year and photographs of your vehicle (including front and rear).</li>
          <li>Photographs of your Mulkiya (vehicle registration card) and driving licence, front and back. We use these only to confirm that the vehicle is yours and that you can drive it.</li>
          <li>Optional details you choose to share: vehicle modifications and how you heard about us.</li>
          <li>Your agreement to the Club Rules and this policy, your optional marketing preference, and the date of submission.</li>
        </ul>
        <p>
          We do not ask for identity documents, home address or vehicle registration documents. To protect the form from
          abuse we keep a one-way, non-reversible hash of your connection&apos;s IP address for a short period.
        </p>
      </section>
      <section>
        <h2>Why we use it</h2>
        <ul>
          <li>To review your application and decide on membership.</li>
          <li>To contact you about your application and, if accepted, about club drives and events.</li>
          <li>To keep a members list so we can organise events safely.</li>
          <li>To send occasional news only if you have opted in. You can opt out at any time.</li>
        </ul>
        <p>We never sell your information and we never publish a member directory.</p>
      </section>
      <section>
        <h2>Who can see it</h2>
        <p>
          Your application, photos and documents are visible only to 777 Car Club administrators. They are stored privately with our
          infrastructure providers (Supabase for the database and file storage, Vercel for hosting, and an email delivery
          provider for transactional emails), who process data on our behalf. Some of these providers may store data outside the UAE.
        </p>
      </section>
      <section>
        <h2>How long we keep it</h2>
        <ul>
          <li>Applications that are not approved are deleted, including the vehicle photos and document images, within 12 months of the decision.</li>
          <li>Member records are kept while you are a member and deleted within 12 months after membership ends.</li>
          <li>You can ask us to delete your information at any time.</li>
        </ul>
      </section>
      <section>
        <h2>Your rights</h2>
        <p>
          You can ask to access, correct or delete your personal information, withdraw consent, or object to its use. Contact us
          using the details below and we will respond within a reasonable time.
        </p>
      </section>
      <section>
        <h2>Security</h2>
        <p>
          Data is encrypted in transit, vehicle photos and document images are kept in private storage, and access is limited to an administrator
          account protected by strong authentication.
        </p>
      </section>
    </LegalPage>
  );
}
