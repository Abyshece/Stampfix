import { LegalPage, LegalH2 } from './legal/LegalPage';
import { useTranslation } from 'react-i18next';

/**
 * Public FAQ page. Reuses the LegalPage chrome (back link + reading column)
 * for a consistent, readable layout.
 */
export function Faq() {
  const { t } = useTranslation();
  return (
    <LegalPage title={t('faq.title', { defaultValue: 'Frequently asked questions' })} lastUpdated={t('faq.updated', { defaultValue: '27 November 2026' })}>
      <p>
        {t('faq.introA', { defaultValue: "Quick answers about Stampfix, the all-in-one marketing and retention platform for local businesses. If you don't find what you need, email us at" })}{' '}
        <a href="mailto:hello@stampfix.app" className="underline">hello@stampfix.app</a>.
      </p>

      <LegalH2>{t('faq.q0', { defaultValue: 'What is Stampfix?' })}</LegalH2>
      <p>{t('faq.a0', { defaultValue: "Stampfix is an all-in-one marketing and retention platform for local businesses. It gives you a digital loyalty card in your customers' Apple or Google Wallet, a business page behind one QR code (services, prices, Wi-Fi, reviews, links and more), offers that bring people back, QR ordering and clear results. No app to download, no paper cards." })}</p>

      <LegalH2>{t('faq.q1', { defaultValue: 'Do my customers need to install an app?' })}</LegalH2>
      <p>{t('faq.a1', { defaultValue: 'No. Customers add their card to Apple Wallet or Google Wallet straight from a link or QR code. It sits alongside their boarding passes and payment cards.' })}</p>

      <LegalH2>{t('faq.q2', { defaultValue: 'How do customers collect stamps?' })}</LegalH2>
      <p>{t('faq.a2', { defaultValue: "At checkout you scan the QR code on the customer's card from your Stampfix dashboard. Their stamp count updates automatically, usually within seconds." })}</p>

      <LegalH2>{t('faq.q3', { defaultValue: 'How do I set up Stampfix for my business?' })}</LegalH2>
      <p>{t('faq.a3', { defaultValue: 'Create a free account, set your reward (for example, "Buy 6, get 1 free") and the number of stamps, then share your card link or print a poster. You can be live in a few minutes.' })}</p>

      <LegalH2>{t('faq.q4', { defaultValue: 'Do I need any special hardware?' })}</LegalH2>
      <p>{t('faq.a4', { defaultValue: "No. Stampfix runs on the phone, tablet, or computer you already have. You scan a customer's QR code from your dashboard to give a stamp. There are no NFC readers, terminals, or cards to buy; a printed QR poster on the counter is all you need to start enrolling customers." })}</p>

      <LegalH2>{t('faq.q5', { defaultValue: 'Can I customise how my card looks?' })}</LegalH2>
      <p>{t('faq.a5', { defaultValue: "Yes. Set your card's colour, logo, and reward text to match your brand, and update the design any time, which is handy for a rebrand or a seasonal campaign. Custom branding is part of the Pro plan." })}</p>

      <LegalH2>{t('faq.q6', { defaultValue: 'Does Stampfix work across multiple locations?' })}</LegalH2>
      <p>{t('faq.a6', { defaultValue: 'Yes. Manage several locations from one dashboard and track performance per location. Multi-location support is available on the Pro plan.' })}</p>

      <LegalH2>{t('faq.q7', { defaultValue: 'Can my staff give out stamps?' })}</LegalH2>
      <p>{t('faq.a7', { defaultValue: 'Yes. Add staff members with their own PIN so anyone on shift can give stamps, while you stay in control. Set a daily stamp limit and see exactly who stamped what.' })}</p>

      <LegalH2>{t('faq.q8', { defaultValue: 'How does Stampfix prevent stamp fraud?' })}</LegalH2>
      <p>{t('faq.a8', { defaultValue: 'Several safeguards work together: a cap on how many stamps a single customer can collect per day, automatic anomaly detection, and per-staff PINs so every stamp is attributable. Together they keep casual abuse in check without slowing down your counter.' })}</p>

      <LegalH2>{t('faq.q9', { defaultValue: 'What does it cost?' })}</LegalH2>
      <p>{t('faq.a9', { defaultValue: 'Stampfix is free to start. The Pro plan is CA$29.99/month in Canada, or €19.99/month in all other countries. You can upgrade or cancel any time from your dashboard.' })}</p>

      <LegalH2>{t('faq.q10', { defaultValue: 'Which wallets are supported?' })}</LegalH2>
      <p>{t('faq.a10', { defaultValue: "Both Apple Wallet (iPhone) and Google Wallet (Android). Cards update over the air, so a customer's stamp count stays current without any action on their part." })}</p>

      <LegalH2>{t('faq.q11', { defaultValue: 'Can I send my customers notifications?' })}</LegalH2>
      <p>{t('faq.a11', { defaultValue: "Yes. When you give a stamp, the customer's wallet card updates automatically and can show a notification on their phone, and you can also send announcements. You remain responsible for having consent where the law requires it for marketing messages." })}</p>

      <LegalH2>{t('faq.q12', { defaultValue: 'Can customers turn notifications off?' })}</LegalH2>
      <p>{t('faq.a12', { defaultValue: "Yes, at any time, from the Wallet settings for your card on their phone. Nothing is installed, so there's nothing to uninstall." })}</p>

      <LegalH2>{t('faq.q13', { defaultValue: 'What if a customer gets a new phone or loses their card?' })}</LegalH2>
      <p>{t('faq.a13', { defaultValue: 'Their stamps are safe. A customer can recover their card using their phone number and a short code, or simply re-add it from your card link. Their progress carries over.' })}</p>

      <LegalH2>{t('faq.q14', { defaultValue: "A customer's card isn't showing the latest stamps. What do they do?" })}</LegalH2>
      <p>
        {t('faq.a14pre', { defaultValue: 'Cards normally update on their own within a minute. If a customer wants to refresh manually, our step-by-step guide shows how:' })}{' '}
        <a href="/wallet-guide" className="underline">{t('faq.a14link', { defaultValue: 'how to update your Apple Wallet card' })}</a>.
      </p>

      <LegalH2>{t('faq.q15', { defaultValue: 'What customer data do I see, and who owns it?' })}</LegalH2>
      <p>{t('faq.a15', { defaultValue: 'Your dashboard shows customer names, email addresses, how often they visit, and their stamp and reward activity, with filtering and insights. The data belongs to you, and you can export your customer list as a CSV at any time.' })}</p>

      <LegalH2>{t('faq.q16', { defaultValue: 'Is customer data secure?' })}</LegalH2>
      <p>
        {t('faq.a16pre', { defaultValue: "Yes. We only collect what's needed to run your loyalty program and handle it in line with PIPEDA and GDPR. See our" })}{' '}
        <a href="/privacy" className="underline">{t('faq.a16link', { defaultValue: 'Privacy Policy' })}</a>{t('faq.a16post', { defaultValue: ' for details.' })}
      </p>

      <LegalH2>{t('faq.q18', { defaultValue: 'What is the business page?' })}</LegalH2>
      <p>{t('faq.a18', { defaultValue: 'Your own page that opens when customers scan your QR code. It can show your loyalty card, services and prices, Wi-Fi, a Google review button, your website and delivery links, socials, stories, private feedback and a small game. You can switch it on or off and change it any time without reprinting the QR code.' })}</p>

      <LegalH2>{t('faq.q19', { defaultValue: 'Can customers order by QR code?' })}</LegalH2>
      <p>{t('faq.a19', { defaultValue: 'Yes. Add your menu or price list (or upload it), print your QR codes for tables or the counter, and customers order from their phone. New orders appear in your dashboard with an alert, and customers follow their order live. Ordering is free on every plan.' })}</p>

      <LegalH2>{t('faq.q20', { defaultValue: 'Can Stampfix bring back customers who stopped coming?' })}</LegalH2>
      <p>{t('faq.a20', { defaultValue: 'Yes. Stampfix shows you which customers have not been back for a while and prepares a “we miss you” offer for them that you can send in one tap. Your results show how many came back and what they spent.' })}</p>

      <LegalH2>{t('faq.q21', { defaultValue: 'Can I collect Google reviews and feedback?' })}</LegalH2>
      <p>{t('faq.a21', { defaultValue: 'Yes. Your business page can show a button that takes customers to your Google review page (Pro), and customers can send you private feedback, which you read in your dashboard.' })}</p>

      <LegalH2>{t('faq.q22', { defaultValue: 'Can I create coupons?' })}</LegalH2>
      <p>{t('faq.a22', { defaultValue: 'Yes. Create discount codes, and customers enter them when they order.' })}</p>

      <LegalH2>{t('faq.q23', { defaultValue: 'What is the deals page?' })}</LegalH2>
      <p>{t('faq.a23', { defaultValue: 'stampfix.app/deals shows deals from Stampfix businesses, and people filter them by city, business type and kind of deal. Create a deal in your dashboard under Deals, with its dates, days, hours and an optional promo code. Listing deals is free on every plan.' })}</p>

      <LegalH2>{t('faq.q17', { defaultValue: 'How do I get help?' })}</LegalH2>
      <p>
        {t('faq.a17pre', { defaultValue: 'Email' })}{' '}
        <a href="mailto:hello@stampfix.app" className="underline">hello@stampfix.app</a>{' '}
        {t('faq.a17post', { defaultValue: "and we'll get back to you." })}
      </p>
    </LegalPage>
  );
}
