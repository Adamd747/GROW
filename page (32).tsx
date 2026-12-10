import Link from 'next/link';
import { Mark } from '@/components/Icon';

export const metadata = { title: 'Terms of service' };

// Starting-point terms. Have an attorney review before you take paying customers.
export default function Terms() {
  return (
    <main className="prose">
      <Link href="/" className="brand" style={{ marginBottom: 28 }}><Mark />GROW</Link>
      <h1>Terms of service</h1>
      <p className="muted">Effective [effective date]</p>
      <h2>The service</h2>
      <p>GROW helps local businesses write, launch and track ads and manage leads. GROW does not guarantee any number of leads, jobs or revenue.</p>
      <h2>Your account</h2>
      <p>You must be 18 or older and authorized to act for your business. Keep your login secure. You are responsible for activity in your account.</p>
      <h2>Ad spend and ad platforms</h2>
      <p>Ads run in your own Meta, Google or TikTok accounts. Those platforms bill you directly for ad spend and their own terms and ad policies apply. Campaigns created by GROW start paused and only spend after you turn them on.</p>
      <h2>Messages to your customers</h2>
      <p>You are responsible for having consent to text or email the people in your CRM, and for following laws such as the TCPA and CAN-SPAM. Review AI-written messages before sending.</p>
      <h2>Plans and billing</h2>
      <p>Plans renew monthly until cancelled. Free trials convert to paid plans unless cancelled before the trial ends. You can cancel any time in Billing; access continues until the end of the paid period.</p>
      <h2>Acceptable use</h2>
      <p>Do not use GROW for unlawful, misleading or harmful advertising, spam, or to process data you have no right to use.</p>
      <h2>Liability</h2>
      <p>GROW is provided as is. To the extent the law allows, GROW’s liability is limited to the fees you paid in the 3 months before a claim.</p>
      <h2>Contact</h2>
      <p>[privacy email] · [mailing address], Massachusetts. These terms are governed by Massachusetts law.</p>
    </main>
  );
}
