import { useLayoutEffect, useState } from 'react';

/**
 * The notice and consent that India's data law (DPDP Act 2023, sections 5 and 6, and
 * rule 3 of the 2025 Rules) asks for before a customer gives their data: an itemised
 * list with the reason for each item, and links to withdraw, use one's rights and
 * complain. The law wants it in English or an Indian language, so the texts live here
 * and not in the site's English/German files. Changed a text? Raise
 * CONSENT_VERSIONS.india_notice.
 */
export type IndiaLang = 'en' | 'hi';

const TEXT = {
  en: {
    title: 'Your data and your choice',
    items: [
      ['Name, email and, if you add it, phone number', 'to make your stamp card, find it again and reach you about your rewards'],
      ['Stamps, rewards and visits', 'to count your stamps and give you your rewards'],
      ['Wallet card number', 'to keep the card on your phone up to date'],
      ['Location, only if you collect a stamp yourself and allow it', 'to check that you are at the shop'],
      ['Technical data such as your IP address', 'to keep the service safe and prove your consent'],
    ],
    who: (shop: string) => `${shop} decides how your data is used. Stampfix, a company in Canada, runs the card for the shop and stores the data in Germany.`,
    withdraw: 'You can change your mind at any time:',
    withdrawLink: 'delete my card and data',
    kept: 'After that, a locked copy is kept for one year, as Indian law asks, and then erased.',
    rights: 'See or correct your data, or complain:',
    rightsLink: 'your rights in India',
    board: 'You can also complain to the',
    boardLink: 'Data Protection Board of India',
    agree: (shop: string) => `I am 18 or older, and I agree that ${shop} uses my data as listed above for my stamp card.`,
    terms: 'I accept the',
    termsLink: 'Stampfix terms',
    termsEnd: '.',
    offers: (shop: string) => `Send me offers and news from ${shop} by email and as notifications on my wallet card (optional).`,
  },
  hi: {
    title: 'आपका डेटा और आपकी पसंद',
    items: [
      ['नाम, ईमेल और, अगर आप दें तो, फ़ोन नंबर', 'आपका स्टैम्प कार्ड बनाने, उसे दोबारा ढूँढने और रिवॉर्ड के बारे में आपसे संपर्क करने के लिए'],
      ['स्टैम्प, रिवॉर्ड और दुकान पर आने की जानकारी', 'आपके स्टैम्प गिनने और आपको रिवॉर्ड देने के लिए'],
      ['वॉलेट कार्ड नंबर', 'आपके फ़ोन पर कार्ड को अपडेट रखने के लिए'],
      ['लोकेशन, सिर्फ़ तब जब आप ख़ुद स्टैम्प लें और अनुमति दें', 'यह जाँचने के लिए कि आप दुकान पर हैं'],
      ['तकनीकी डेटा, जैसे आपका IP पता', 'सेवा को सुरक्षित रखने और आपकी सहमति का सबूत रखने के लिए'],
    ],
    who: (shop: string) => `आपके डेटा का इस्तेमाल कैसे होगा, यह ${shop} तय करता है। कनाडा की कंपनी Stampfix दुकान के लिए कार्ड चलाती है और डेटा जर्मनी में रखती है।`,
    withdraw: 'आप कभी भी अपना फ़ैसला बदल सकते हैं:',
    withdrawLink: 'मेरा कार्ड और डेटा हटाएँ',
    kept: 'इसके बाद, भारतीय क़ानून के अनुसार एक लॉक की गई कॉपी एक साल तक रखी जाती है और फिर मिटा दी जाती है।',
    rights: 'अपना डेटा देखने, सुधारने या शिकायत करने के लिए:',
    rightsLink: 'भारत में आपके अधिकार',
    board: 'आप यहाँ भी शिकायत कर सकते हैं:',
    boardLink: 'भारतीय डेटा संरक्षण बोर्ड',
    agree: (shop: string) => `मेरी उम्र 18 साल या उससे ज़्यादा है, और मैं सहमति देता/देती हूँ कि ${shop} ऊपर बताए गए मेरे डेटा का इस्तेमाल मेरे स्टैम्प कार्ड के लिए करे।`,
    terms: 'मुझे',
    termsLink: 'Stampfix की शर्तें',
    termsEnd: ' मंज़ूर हैं।',
    offers: (shop: string) => `मुझे ${shop} के ऑफ़र और ख़बरें ईमेल से और मेरे वॉलेट कार्ड पर सूचना के रूप में भेजें (वैकल्पिक)।`,
  },
} as const;

export const DPBI_URL = 'https://dpbi.gov.in';
const link = 'underline text-[#37352F] font-medium';

/** Switches a notice between English and Hindi. */
export function IndiaLangSwitch({ lang, onChange }: { lang: IndiaLang; onChange: (l: IndiaLang) => void }) {
  return (
    <div className="flex gap-3 text-xs shrink-0">
      {([['en', 'English'], ['hi', 'हिन्दी']] as const).map(([l, name]) => (
        <button key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => onChange(l)}
          className={lang === l ? 'font-semibold text-[#37352F]' : 'underline text-gray-500'}>{name}</button>
      ))}
    </div>
  );
}

/** What is collected and why, and how to withdraw or complain. */
export function IndiaNotice({ shop, lang }: { shop: string; lang: IndiaLang }) {
  const x = TEXT[lang];
  return (
    <div lang={lang} className="space-y-2.5" data-india-notice>
      <ul className="list-disc pl-4 space-y-1">
        {x.items.map(([what, why]) => <li key={what}><strong>{what}</strong>: {why}</li>)}
      </ul>
      <p>{x.who(shop)}</p>
      <p>
        {x.withdraw} <a href="/my-card" target="_blank" rel="noreferrer" className={link}>{x.withdrawLink}</a>. {x.kept}{' '}
        {x.rights} <a href="/india-privacy" target="_blank" rel="noreferrer" className={link}>{x.rightsLink}</a>.{' '}
        {x.board} <a href={DPBI_URL} target="_blank" rel="noreferrer" className={link}>{x.boardLink}</a>.
      </p>
    </div>
  );
}

/**
 * Takes the place of the usual tick boxes in the customer sign-up for people in India.
 * onAccepted is true once both required boxes are ticked; offers stay a separate choice.
 */
export function IndiaConsent({ shop, onAccepted, offers, onOffers }: {
  shop: string; onAccepted: (ok: boolean) => void; offers: boolean; onOffers: (on: boolean) => void;
}) {
  const [lang, setLang] = useState<IndiaLang>('en');
  const [agree, setAgree] = useState(false);
  const [terms, setTerms] = useState(false);
  // Coming back to this step shows empty boxes, so nothing counts as agreed yet.
  useLayoutEffect(() => onAccepted(false), []);
  const x = TEXT[lang];
  const row = 'flex items-start gap-2.5 cursor-pointer';
  const box = 'mo-cb mt-0.5 flex-shrink-0';
  return (
    <div className="space-y-2.5 pt-3 border-t notion-border text-xs text-gray-600 leading-relaxed">
      <div className="flex items-baseline justify-between gap-3">
        <h2 lang={lang} className="text-sm font-semibold text-[#37352F]">{x.title}</h2>
        <IndiaLangSwitch lang={lang} onChange={setLang} />
      </div>
      <IndiaNotice shop={shop} lang={lang} />
      <div lang={lang} className="space-y-2.5 pt-1">
        <label className={row}>
          <input type="checkbox" checked={agree} className={box} data-india-agree
            onChange={(e) => { setAgree(e.target.checked); onAccepted(e.target.checked && terms); }} />
          <span>{x.agree(shop)}</span>
        </label>
        <label className={row}>
          <input type="checkbox" checked={terms} className={box} data-india-terms
            onChange={(e) => { setTerms(e.target.checked); onAccepted(agree && e.target.checked); }} />
          <span>{x.terms} <a href="/cardholder-terms" target="_blank" rel="noreferrer" className={link}>{x.termsLink}</a>{x.termsEnd}</span>
        </label>
        <label className={row}>
          <input type="checkbox" checked={offers} className={box} onChange={(e) => onOffers(e.target.checked)} />
          <span>{x.offers(shop)}</span>
        </label>
      </div>
    </div>
  );
}
