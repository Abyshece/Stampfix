import { LegalPage, LegalH2, Placeholder } from './LegalPage';

/**
 * Terms of Service for Stampfix. Written for a Canadian company (governing
 * law: British Columbia) serving Merchants worldwide.
 *
 * PLACEHOLDERS to fill once the company is registered:
 *  - Legal entity name
 *  - Registered address (Vancouver, BC)
 *  - Support/legal contact email
 *
 * Not legal advice — have counsel review before public launch.
 */
export function TermsOfService() {
  return (
    <LegalPage title="Terms of Service" lastUpdated="January 2027 (v2.6)">
      <p>
        These Terms of Service (“Terms”) govern your use of the Stampfix loyalty-card platform (the
        “Service”) provided by 17999658 Canada Inc. (d/b/a Stampfix) (“Stampfix”, “we”, “us”).
        By creating an account or using the Service, you agree to these Terms. If you are using the
        Service on behalf of a business, you confirm you have authority to bind that business.
      </p>
      <p>
        Stampfix is a business-to-business (B2B) service intended for businesses. It is not marketed
        to consumers acting outside a trade or profession. Consumers who save a Merchant's loyalty
        card to a mobile wallet ("Cardholders") are not parties to these Terms; their relationship
        with Stampfix is governed by our Cardholder Terms and Privacy Policy.
      </p>

      <LegalH2>1. The Service</LegalH2>
      <p>
        Stampfix lets businesses (“Merchants”) create digital loyalty cards that their customers
        (“Cardholders”) can save to a mobile wallet, and lets Merchants record stamps and rewards.
        We may add, change, or remove features over time.
      </p>
      <p>
        <strong>Where it is available.</strong> Stampfix is operated from Canada and offered online to
        businesses worldwide, except in the countries and regions listed at{' '}
        <a href="/countries" className="underline">stampfix.app/countries</a>. Some features, including
        paid plans, Apple Wallet, and Google Wallet, are not available everywhere. We may add or remove
        a country where the law, sanctions, or our payment and technology providers require it. If we
        remove yours, we will give you as much notice as we can, let you export your data, and refund
        any prepaid period you cannot use.
      </p>

      <LegalH2>2. Accounts and authority</LegalH2>
      <p>
        You must provide accurate information when creating an account and keep your login
        credentials secure. You are responsible for activity that occurs under your account. Notify
        us promptly of any unauthorised use. By registering, you confirm you are acting in the course
        of a trade, business, or profession (an <em>Unternehmer</em> within § 14 BGB where German
        law applies), not as a consumer, and that the country and business details you give are correct.
        We may ask for proof, such as a tax number or business registration.
      </p>

      <LegalH2>3. Plans, fees, billing, and taxes</LegalH2>
      <p>
        The Service is offered free of charge up to 50 Cardholders per Merchant. Beyond that limit, a
        paid subscription is required: CA$29.99 per month for Merchants in Canada or EUR 19.99 per
        month for Merchants in all other countries, including any tax, billed monthly and
        cancellable at any time from your dashboard. Where a special offer is shown at checkout, the
        price shown there applies.
      </p>
      <p>
        <strong>Who sells you the subscription.</strong> Paid plans are sold by Sold through
        Link, LLC, a Stripe company (“Link”). Link is the seller (merchant of record): it takes
        your payment, sends your invoice and receipt, and helps with payment questions and refunds. Its
        terms, shown at checkout, apply to the payment. We provide the Service and support for it, and these
        Terms apply to your use of it. Paid subscriptions started before Link became the seller
        continue to be sold by us.
      </p>
      <p>
        <strong>Taxes.</strong> Prices include any VAT, GST, or sales tax. The total, the currency, and that tax are shown at checkout before you pay. Link collects that tax and pays it to the tax authorities.
        Where no tax is shown, none has been charged, and as a business you may have to report it yourself
        under the rules of your country.
      </p>
      <p>
        <strong>Where paid plans are sold.</strong> We sell paid plans only in countries where Link handles
        the tax. In other countries you can use the free plan until paid plans become available there.
      </p>
      <p>
        Subscriptions renew automatically each month until cancelled. You may cancel at any time from
        your dashboard; cancellation takes effect at the end of the current billing period, and you
        retain access until then. Because the paid Service is provided to business customers (B2B),
        the German § 312k BGB consumer "cancellation button" requirement does not apply; we
        provide one-click in-dashboard cancellation regardless. Except where mandatory law provides
        otherwise, and except where Link grants a refund under its own terms, fees paid by a business
        Merchant are non-refundable, including for partial use or mid-period cancellation.
      </p>

      <LegalH2>4. Data protection and Merchant responsibilities</LegalH2>
      <p>
        For personal data about your customers ("Cardholders") that you collect and process through
        the Service, <strong>you (the Merchant) are the data Controller and Stampfix acts as your
        data Processor</strong>, processing that data only on your documented instructions to provide
        the Service. This processor relationship is governed by our{' '}
        <a href="/dpa" className="underline">Data Processing Agreement</a>, which forms part of these
        Terms. Stampfix is an independent Controller only for data about you, the Merchant (your
        account, billing, and our own security and operational records), as described in our{' '}
        <a href="/privacy" className="underline">Privacy Policy</a>.
      </p>
      <p>
        As the Controller, you are responsible for: obtaining any consent required to enrol
        Cardholders and to send them commercial electronic messages (you are the sender of, and
        responsible for, the messages you initiate, including consent, sender identification, and a
        working unsubscribe mechanism under Canada's CASL); honouring the rewards you advertise;
        providing required information to Cardholders and honouring their data-subject requests; and
        complying with consumer-protection, marketing, and data-protection laws of every
        country where you operate. This includes the GDPR in the EU and the UK, and PIPEDA and Quebec Law
        25 in Canada, where they apply. You are also responsible for the prices, taxes, receipts, and
        product information you give your customers. We do not promise that the Service meets every rule
        that applies to your type of business in your country.
      </p>

      <p>
        <strong>Push notifications.</strong> Stampfix provides a technical feature to send push
        notifications through Wallet card updates. Stampfix acts solely as the technical transmitter;
        you are responsible for the content and lawfulness of every notification you trigger. By using
        this feature you confirm that you have a valid legal basis (such as consent or legitimate
        interest) for contacting your customers, that notification content is lawful, accurate, and not
        misleading, and that you will not send unsolicited commercial or marketing messages without the
        prior consent required by applicable law, including the German Act Against Unfair Competition
        (<em>Gesetz gegen den unlauteren Wettbewerb</em>, UWG) for German Merchants, the GDPR,
        Canada's CASL, and the equivalent rules in your country. Where consent is required, you must obtain and record it before sending, and you
        accept full responsibility for notifications that breach these requirements.
      </p>

      <p>
        <strong>Business page content.</strong> You are responsible for everything you put on your
        Business page, including your description, links, Wi-Fi details, stories (photos and videos)
        and how you use the feedback guests send you. You confirm that you own or have the rights to
        every photo and video you upload, that it contains no music or other material you have no
        licence for, and that every person who can be recognised in it has agreed to appear. Stories
        are public to anyone with your page link. We may remove content that breaks these Terms or
        the law, or that we are asked to remove by a court or authority.
      </p>

      <LegalH2>5. Acceptable use</LegalH2>
      <p>You agree not to:</p>
      <ul className="list-disc pl-6 space-y-1">
        <li>Use the Service for unlawful, fraudulent, or deceptive purposes</li>
        <li>Upload content that infringes others’ rights or is unlawful</li>
        <li>Attempt to disrupt, reverse-engineer, or gain unauthorised access to the Service</li>
        <li>Use the Service to send unsolicited bulk messages in violation of anti-spam laws (including Canada’s CASL and EU rules)</li>
        <li>Use the Service from a country or region we exclude, or while you, your owners, or your business are on a sanctions list that applies to us or to our providers</li>
      </ul>

      <LegalH2>6. Intellectual property</LegalH2>
      <p>
        Stampfix and its underlying software, design, and branding are owned by us and protected by
        law. We grant you a limited, non-exclusive, non-transferable right to use the Service while
        these Terms are in effect. You retain ownership of the content and data you provide.
      </p>

      <LegalH2>7. Third-party services</LegalH2>
      <p>
        The Service integrates with third parties such as Apple Wallet, Google Wallet, Stripe, and email
        providers. Your use of those features may be subject to the third party’s own terms, and we
        are not responsible for third-party services.
      </p>

      <LegalH2>8. Disclaimers</LegalH2>
      <p>
        The Service is provided “as is” and “as available”. To the fullest extent permitted by law,
        we disclaim all warranties, express or implied, including merchantability and fitness for a
        particular purpose. We do not warrant that the Service will be uninterrupted or error-free.
        Note that wallet passes require a compatible device and a valid issuer configuration, which
        may affect availability of that feature.
      </p>
      <p>
        <strong>For German/EU users:</strong> the statutory rights of consumers are unaffected, and
        nothing here excludes liability that may not be excluded under German law. Strict liability
        for initial defects present at contract formation under rental law is excluded as follows:{' '}
        <em>„Die verschuldensunabhängige Haftung wegen anfänglicher Mängel gemäß § 536a
        Abs. 1 BGB ist ausgeschlossen.“</em>
      </p>

      <LegalH2>9. Limitation of liability</LegalH2>
      <p>
        To the fullest extent permitted by law, Stampfix will not be liable for indirect,
        incidental, special, or consequential damages, or for lost profits or data. Our total
        liability for any claim relating to the Service will not exceed the greater of the amount you
        paid us in the twelve months before the claim, or EUR 100. Some jurisdictions do not allow
        certain limitations, so some of the above may not apply to you.
      </p>
      <p>
        <strong>For German/EU Merchants:</strong> the foregoing exclusions and limitations do not
        apply to damages arising from injury to life, body, or health, from wilful intent or gross
        negligence, or under the Product Liability Act. For the breach of essential contractual
        duties (<em>Kardinalpflichten</em>), liability for slight negligence is limited to the
        contract-typical, foreseeable damage. Mandatory consumer rights are unaffected.
      </p>

      <LegalH2>10. Indemnity</LegalH2>
      <p>
        You agree to defend, indemnify, and hold harmless Stampfix and its officers, directors,
        employees, and service providers from and against any claims, liabilities, damages, losses,
        and expenses (including reasonable legal fees) arising out of or relating to: (a) your use of
        the Service; (b) the operation of your loyalty program, including the rewards you offer and
        your communications with Cardholders; (c) any content or data you provide; (d) your breach of
        these Terms; or (e) your violation of any applicable law, including data-protection law (such
        as PIPEDA or the GDPR) and anti-spam law (such as Canada’s Anti-Spam Legislation, “CASL”).
      </p>

      <LegalH2>11. Termination</LegalH2>
      <p>
        You may stop using the Service and delete your account at any time. We may suspend or
        terminate access if you breach these Terms or if required to protect the Service or other
        users, including where we reasonably believe that sanctions apply to you. On termination, your right to use the Service ends; provisions that by their nature
        should survive (such as limitation of liability) will survive.
      </p>
      <p>
        <strong>Your data.</strong> On request we will give you your data in a common format, such as CSV
        or JSON, free of charge and on any plan. We keep it available for at least 30 days after your
        account ends and then delete it, unless the law requires us to keep it. Merchants in the EU may
        switch to another provider with no more than two months’ notice and without a switching fee.
      </p>

      <LegalH2>12. Governing law</LegalH2>
      <p>
        These Terms are governed by the laws of the Province of British Columbia and the federal laws
        of Canada applicable there, without regard to conflict-of-laws rules, wherever you use the Service. Mandatory consumer
        protections of your country of residence are unaffected. Where you are a consumer resident in
        the EU, nothing in these Terms deprives you of protections guaranteed by the mandatory law of
        your country of residence.
      </p>

      <LegalH2>13. Dispute resolution</LegalH2>
      <p>
        If a dispute arises out of or relating to these Terms or the Service, you agree to first try
        to resolve it informally by contacting us at hello@stampfix.app; we will work in good faith
        to resolve it within 30 days. If it is not resolved, the parties agree to submit the dispute
        to confidential, binding arbitration seated in Vancouver, British Columbia, conducted in
        English before a single arbitrator under the British Columbia Arbitration Act (SBC 2020,
        c. 2), administered by the Vancouver International Arbitration Centre (VanIAC) or another
        arbitral institution the parties agree on. Each party bears its own costs unless the
        arbitrator orders otherwise. Nothing in this section prevents either party from seeking
        urgent injunctive relief from a court of competent jurisdiction, and nothing here limits any
        mandatory rights you may have under applicable consumer-protection law.
      </p>

      <LegalH2>14. General</LegalH2>
      <p>
        <strong>Severability.</strong> If any provision of these Terms is held invalid or
        unenforceable, the remaining provisions continue in full force and effect.
      </p>
      <p>
        <strong>Assignment.</strong> Stampfix may assign or transfer these Terms, in whole or in
        part, including in connection with a merger, acquisition, or sale of assets. You may not
        assign your rights or obligations without our prior written consent, and any attempted
        assignment in breach of this section is void.
      </p>
      <p>
        <strong>Language.</strong> If a translation of these Terms differs from the English version, the
        English version applies, unless your local law says otherwise.
      </p>
      <p>
        <strong>Waiver.</strong> Our failure to enforce any provision is not a waiver of our right to
        enforce it later.
      </p>
      <p>
        <strong>Entire agreement.</strong> These Terms, together with the Privacy Policy and the Data
        Processing Agreement, constitute the entire agreement between you and Stampfix regarding the
        Service and supersede all prior or contemporaneous agreements on that subject.
      </p>

      <LegalH2>15. Changes to these Terms</LegalH2>
      <p>
        We may update these Terms from time to time. We will post the updated version here and revise
        the “Last updated” date, and will notify Merchants of material changes by email. Continued
        use after changes take effect constitutes acceptance.
      </p>

      <LegalH2>16. Contact</LegalH2>
      <p>
        Questions about these Terms? Email hello@stampfix.app or write
        to 28-16223 23A Ave, Surrey BC V3Z 6P4, Canada.
      </p>

      <p className="text-xs text-gray-400 pt-8 border-t notion-border mt-8">
        Last updated: January 2027 · Version 2.6
      </p>
    </LegalPage>
  );
}
