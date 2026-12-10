import Link from 'next/link';
import { Mark } from '@/components/Icon';

export const metadata = { title: 'Privacy policy' };

// Before launch: replace every [bracketed] item, and keep this page in step with the
// full GROW privacy policy document.
const CONTACT_EMAIL = '[privacy email]';
const MAILING_ADDRESS = '[mailing address], Massachusetts';
const EFFECTIVE_DATE = '[effective date]';

export default function Privacy() {
  return (
    <main className="prose">
      <Link href="/" className="brand" style={{ marginBottom: 28 }}><Mark />GROW</Link>
      <h1>Privacy policy</h1>
      <p className="muted">Effective {EFFECTIVE_DATE}</p>
      <p>GROW collects only the data it needs to run its marketing app, never sells your personal information, and lets you delete your data at any time. GROW is based in Massachusetts and offers its service to users in the United States.</p>

      <h2>Information we collect</h2>
      <ul>
        <li><b>Account information:</b> name, email address, business name and password (stored encrypted).</li>
        <li><b>CRM records:</b> the contacts, jobs, notes and follow-ups you add. You are responsible for having the right to share your customers’ information with us, and we process it only on your behalf.</li>
        <li><b>Billing information:</b> handled by Stripe. GROW never receives your full card number.</li>
        <li><b>Connected ad account data:</b> ad account IDs, campaigns, budgets and performance metrics from Meta, Google and TikTok, only when you connect them.</li>
        <li><b>Usage and device data:</b> IP address, device type, pages viewed and error logs, plus login cookies.</li>
      </ul>

      <h2>Data from connected ad platforms</h2>
      <p>GROW accesses your Meta, Google and TikTok ad accounts only when you connect them, and only to show, manage and report on your own ads. We never see your passwords for those platforms. GROW’s use of information received from Google APIs adheres to the Google API Services User Data Policy, including the Limited Use requirements. We do not sell ad platform data, use it to advertise to others, or combine it across customers.</p>

      <h2>How we use information</h2>
      <p>To run your account, show your reports, carry out actions you request on your ad accounts, store your CRM, process payments, send service and marketing emails (you can unsubscribe), keep the service secure and improve it. We do not sell or share personal information for cross-context behavioral advertising.</p>

      <h2>Who we share it with</h2>
      <p>Service providers that help run GROW (hosting and database, Stripe for payments, Anthropic for AI writing, Twilio for text messages, an email provider), the ad platforms you connect, and authorities when the law requires it. Providers may use your information only to serve GROW.</p>

      <h2>Retention and deletion</h2>
      <p>We keep your data while your account is open and delete it within 30 days after you close your account or ask us to. Billing records may be kept up to 7 years where tax law requires. Encrypted backups are overwritten within 90 days.</p>
      <p>To delete your data, including data received from Facebook, Instagram, Google or TikTok: go to <b>Settings &gt; Account &gt; Delete my account and data</b>, or email {CONTACT_EMAIL} with the subject “Delete my data”. See also <Link className="link" href="/data-deletion">data deletion instructions</Link>.</p>

      <h2>Your rights</h2>
      <p>You can access, correct, download or delete your personal information. Email {CONTACT_EMAIL}; we respond within 45 days. California residents have rights under the CCPA, including the rights to know, delete, correct and opt out of sale or sharing. GROW does not sell or share personal information as the CCPA defines those terms.</p>

      <h2>Security</h2>
      <p>We use encryption in transit and at rest, access controls and a written information security program. Ad platform tokens are stored encrypted and are never sent to your browser.</p>

      <h2>Children</h2>
      <p>GROW is for businesses and is not directed to anyone under 18. We do not knowingly collect information from children under 13.</p>

      <h2>Changes and contact</h2>
      <p>We will post changes here with a new effective date and notify you before material changes take effect. Questions: {CONTACT_EMAIL}, {MAILING_ADDRESS}.</p>
    </main>
  );
}
