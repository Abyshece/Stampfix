import { useState } from 'react';
import { DPBI_URL, IndiaLangSwitch, IndiaNotice, type IndiaLang } from '../IndiaNotice';
import { LegalPage, LegalH2 } from './LegalPage';

/**
 * How Stampfix handles data of people in India under the Digital Personal Data
 * Protection Act, 2023 and the 2025 Rules. The sign-up notice links here.
 *
 * Not legal advice; have an Indian lawyer review it before 13 May 2027.
 */
export function IndiaPrivacy() {
  const [lang, setLang] = useState<IndiaLang>('en');
  const mail = <a href="mailto:hello@stampfix.app" className="underline">hello@stampfix.app</a>;
  return (
    <LegalPage title="Your data in India" lastUpdated="1 January 2027">
      <p>
        This page is for people in India. It explains how 17999658 Canada Inc. (d/b/a Stampfix) handles
        personal data under India’s Digital Personal Data Protection Act, 2023 and the Digital Personal
        Data Protection Rules, 2025. It adds to our <a href="/privacy" className="underline">Privacy Policy</a>;
        for people in India, this page applies where the two differ.
      </p>

      <LegalH2>1. If you have a stamp card</LegalH2>
      <p>
        The shop whose card you hold decides why and how your data is used (the “Data Fiduciary”).
        Stampfix handles it for the shop (the “Data Processor”). This is the notice you see before you join:
      </p>
      <div className="rounded-lg border notion-border p-4 space-y-3">
        <IndiaLangSwitch lang={lang} onChange={setLang} />
        <IndiaNotice shop={lang === 'hi' ? 'दुकान' : 'The shop'} lang={lang} />
      </div>
      <p>
        If you order from your table, the shop also gets your order and the name and note you type. If you
        use the suggestion box, it gets your message, and your photo and rating if you add them.
      </p>

      <LegalH2>2. If you own a shop</LegalH2>
      <p>For your own account, Stampfix is the Data Fiduciary. We use:</p>
      <ul className="list-disc pl-6 space-y-1">
        <li><strong>Email address and password</strong>: to create your account, sign you in and help you if you get stuck signing up</li>
        <li><strong>Shop name, country and, if you add it, phone number</strong>: to set up your shop and help you</li>
        <li><strong>Business and tax details, if you add them</strong>: for invoices and your legal notice</li>
        <li><strong>Plan and payment status</strong>: to run your subscription. Our payment partner takes the payment; we never see your full card number</li>
        <li><strong>Technical data such as your IP address</strong>: to keep the service safe and prove your consent</li>
        <li><strong>Product news by email</strong>: only if you ticked that box</li>
      </ul>
      <p>
        You agree to this when you sign up. You can withdraw at any time by deleting your account under
        Settings in your dashboard.
      </p>

      <LegalH2>3. Adults only</LegalH2>
      <p>
        In India, you must be 18 or older to have a stamp card or an account. The law asks for a parent’s
        verified consent for anyone younger, and we do not offer that. If you think someone under 18 has
        joined, write to {mail} and we will delete their data.
      </p>

      <LegalH2>4. Your rights</LegalH2>
      <ul className="list-disc pl-6 space-y-1">
        <li><strong>Withdraw your consent.</strong> Open <a href="/my-card" className="underline">My Card</a> and tap “Request data deletion”. Your card and stamps are deleted within about a day. To stop offers only, tap “Stop offers from this shop” on the same page</li>
        <li><strong>See your data.</strong> Tap “Download my data” on My Card, or ask us for a summary and a list of who received it</li>
        <li><strong>Correct it.</strong> Tap “Edit profile” on My Card, or write to us</li>
        <li><strong>Name someone</strong> who can use these rights for you if you die or can no longer act yourself. Write to us with their name and contact details</li>
        <li><strong>Complain.</strong> Write to the shop or to us</li>
      </ul>
      <p>
        To write to us, use {mail} from the email address on your card or account, so that we can find it.
        We answer within 90 days at the latest. If you are not satisfied with the answer, you can complain to the{' '}
        <a href={DPBI_URL} className="underline" target="_blank" rel="noreferrer">Data Protection Board of India</a>,
        which takes these complaints from 13 May 2027.
      </p>

      <LegalH2>5. Where your data goes</LegalH2>
      <p>
        Your data is stored in Germany. Stampfix works from Canada, and some of our providers work from the
        United States; they are listed on our <a href="/subprocessors" className="underline">sub-processors page</a>.
        We do not sell your data. We follow any limits the Government of India sets on sending data abroad.
      </p>

      <LegalH2>6. How long it is kept</LegalH2>
      <p>
        We keep it while your card or account is active, and for the periods in our{' '}
        <a href="/privacy" className="underline">Privacy Policy</a>. Indian law can require some records to be
        kept for a year, even after you delete your card. Where it does, they are used only for that purpose.
      </p>

      <LegalH2>7. If data leaks</LegalH2>
      <p>
        If your data is affected, you are told without delay what happened, what it can mean for you, what is
        being done and what you can do yourself. The Data Protection Board of India is told as well.
      </p>

      <LegalH2>8. Contact</LegalH2>
      <p>
        Questions about your data: {mail}, or 17999658 Canada Inc., 28-16223 23A Ave, Surrey BC V3Z 6P4, Canada.
      </p>
    </LegalPage>
  );
}
