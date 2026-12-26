// "How it works" (More › How it works): one job per topic, in at most four
// steps. English and German. Loaded only when the guide is opened.
//
// Text may use **bold** for a button's name. When a button changes its name,
// change it here too (and in the German one below).

export type GuideTarget =
  | { tab: 'DASHBOARD' | 'ORDERS' | 'CUSTOMERS' | 'OFFERS' | 'DEALS' | 'NUMBERS' | 'VALUE' | 'HELP' }
  | { page: 'home' | 'look' | 'stories' | 'menu' | 'card' | 'qr' | 'feedback' }
  | { settings: 'general' | 'wallet' | 'stamping' | 'locations' | 'staff' | 'billing' | 'account' | 'privacy' | 'danger' };

export interface GuideTopic {
  id: string;
  title: string;
  steps: string[];
  /** One thing worth knowing. */
  note?: string;
  open: { label: string; to: GuideTarget };
}

export interface Guide {
  topics: GuideTopic[];
  questions: Array<[question: string, answer: string]>;
}

const EN: Guide = {
  topics: [
    { id: 'stamp', title: 'Give a stamp',
      steps: ['Tap **Give a stamp** on Home.', 'The customer opens the card on their phone.', 'Hold the camera over it. Done.'],
      note: 'Card full? Scan it the same way and hand over the reward. The card starts again by itself.',
      open: { label: 'Go to Home', to: { tab: 'DASHBOARD' } } },
    { id: 'reward', title: 'Change my reward',
      steps: ['Tap **My page**, then **Stamp card**.', 'Write what customers get and pick how many stamps.', 'Tap **Save**.'],
      note: 'Customers who already have a card finish it first.',
      open: { label: 'Open my stamp card', to: { page: 'card' } } },
    { id: 'page', title: 'Show or hide things on my page',
      steps: ['Tap **My page**.', 'Use the switch next to each thing. Green means customers see it.', 'Tap a name to change it.'],
      note: 'Nothing gets lost when you switch it off.',
      open: { label: 'Open My page', to: { page: 'home' } } },
    { id: 'menu', title: 'Add my menu',
      steps: ['Tap **My page**, then **Menu**.', 'Take a photo of your menu and send it to us. We type it in for you.', 'Or type in each dish yourself, with its price.'],
      note: 'Sold out? Switch that dish off.',
      open: { label: 'Open my menu', to: { page: 'menu' } } },
    { id: 'orders', title: 'Take orders from the table',
      steps: ['Switch on **Table orders** on My page.', 'New orders show under **Orders** on Home, with a sound.', 'Tap **Accept**, then **It’s ready**, then **Done**.'],
      note: 'Guests pay you at the counter, as always.',
      open: { label: 'Open Orders', to: { tab: 'ORDERS' } } },
    { id: 'qr', title: 'Print my QR code',
      steps: ['Tap **More**, then **Print my QR code**.', 'Download the sticker or the poster.', 'Put it on the tables, at the door and at the counter.'],
      open: { label: 'Get my QR code', to: { page: 'qr' } } },
    { id: 'offer', title: 'Send an offer',
      steps: ['Tap **More**, then **Send an offer**.', 'Tap a message, or write your own.', 'Tap who gets it, then **Send now**.'],
      note: 'It reaches customers with your card in Apple Wallet who said yes to offers.',
      open: { label: 'Send an offer', to: { tab: 'OFFERS' } } },
    { id: 'customer', title: 'Find a customer',
      steps: ['Tap **More**, then **Customers**.', 'Type the name.', 'Tap the customer to see their stamps, or to give one by hand.'],
      open: { label: 'Open Customers', to: { tab: 'CUSTOMERS' } } },
    { id: 'self', title: 'Let customers collect stamps themselves',
      steps: ['Tap **More**, **Settings**, then **How stamps are given**.', 'Pick **The customer scans us** and tap **Save**.', 'Print the stamp sticker and keep it at the counter.'],
      note: 'It only works inside your shop, once a day.',
      open: { label: 'Change how stamps are given', to: { settings: 'stamping' } } },
    { id: 'team', title: 'Give my team a PIN',
      steps: ['Tap **More**, **Settings**, then **My team**.', 'Tap **Add a person**, write the name and a PIN.', 'They type their PIN when they start work.'],
      note: 'This is part of Pro.',
      open: { label: 'Open My team', to: { settings: 'staff' } } },
    { id: 'deal', title: 'Get new customers with a deal',
      steps: ['Tap **More**, **Deals**, then **Add a deal**.', 'Pick what it is and how long it runs.', 'Tap **Show my deal**. People near you can find it.'],
      open: { label: 'Open Deals', to: { tab: 'DEALS' } } },
  ],
  questions: [
    ['Do customers need an app?', 'No. The card goes into Apple Wallet or Google Wallet on their phone.'],
    ['A customer has a new phone or lost the card', 'They go to stampfix.app/find-card and type their email. We send them the card again.'],
    ['Why didn’t the stamp work?', 'Each customer gets one stamp a day. If you want to give more, the scanner asks you for a reason.'],
    ['Who can read the private feedback?', 'Only you. You don’t see who wrote it.'],
  ],
};

const DE: Guide = {
  topics: [
    { id: 'stamp', title: 'Stempel geben',
      steps: ['Tippen Sie auf der Startseite auf **Stempel geben**.', 'Der Kunde öffnet die Karte auf dem Handy.', 'Halten Sie die Kamera darüber. Fertig.'],
      note: 'Karte voll? Scannen Sie sie genauso und geben Sie die Belohnung aus. Die Karte beginnt von selbst neu.',
      open: { label: 'Zur Startseite', to: { tab: 'DASHBOARD' } } },
    { id: 'reward', title: 'Belohnung ändern',
      steps: ['Tippen Sie auf **Meine Seite**, dann auf **Stempelkarte**.', 'Schreiben Sie, was Kunden bekommen, und wählen Sie die Anzahl der Stempel.', 'Tippen Sie auf **Speichern**.'],
      note: 'Wer schon eine Karte hat, macht diese erst voll.',
      open: { label: 'Stempelkarte öffnen', to: { page: 'card' } } },
    { id: 'page', title: 'Dinge ein- und ausblenden',
      steps: ['Tippen Sie auf **Meine Seite**.', 'Nutzen Sie den Schalter neben jedem Punkt. Grün heißt: Kunden sehen es.', 'Tippen Sie auf einen Namen, um etwas zu ändern.'],
      note: 'Beim Ausschalten geht nichts verloren.',
      open: { label: 'Meine Seite öffnen', to: { page: 'home' } } },
    { id: 'menu', title: 'Speisekarte hinzufügen',
      steps: ['Tippen Sie auf **Meine Seite**, dann auf **Speisekarte**.', 'Machen Sie ein Foto von Ihrer Speisekarte und schicken Sie es uns. Wir tippen sie für Sie ab.', 'Oder tippen Sie jedes Gericht selbst ein, mit Preis.'],
      note: 'Ausverkauft? Schalten Sie das Gericht aus.',
      open: { label: 'Speisekarte öffnen', to: { page: 'menu' } } },
    { id: 'orders', title: 'Bestellungen vom Tisch',
      steps: ['Schalten Sie auf „Meine Seite“ **Bestellen am Tisch** ein.', 'Neue Bestellungen stehen auf der Startseite unter **Bestellungen**, mit einem Ton.', 'Tippen Sie auf **Annehmen**, dann **Ist fertig**, dann **Erledigt**.'],
      note: 'Bezahlt wird wie immer bei Ihnen an der Theke.',
      open: { label: 'Bestellungen öffnen', to: { tab: 'ORDERS' } } },
    { id: 'qr', title: 'QR-Code drucken',
      steps: ['Tippen Sie auf **Mehr**, dann auf **Meinen QR-Code drucken**.', 'Laden Sie den Aufkleber oder das Poster herunter.', 'Hängen Sie ihn an die Tür, auf die Tische und an die Theke.'],
      open: { label: 'QR-Code holen', to: { page: 'qr' } } },
    { id: 'offer', title: 'Angebot senden',
      steps: ['Tippen Sie auf **Mehr**, dann auf **Angebot senden**.', 'Tippen Sie auf eine Nachricht oder schreiben Sie eine eigene.', 'Wählen Sie, wer sie bekommt, dann **Jetzt senden**.'],
      note: 'Es erreicht Kunden mit Ihrer Karte in Apple Wallet, die Angeboten zugestimmt haben.',
      open: { label: 'Angebot senden', to: { tab: 'OFFERS' } } },
    { id: 'customer', title: 'Einen Kunden finden',
      steps: ['Tippen Sie auf **Mehr**, dann auf **Kunden**.', 'Schreiben Sie den Namen.', 'Tippen Sie auf den Kunden, um die Stempel zu sehen oder einen von Hand zu geben.'],
      open: { label: 'Kunden öffnen', to: { tab: 'CUSTOMERS' } } },
    { id: 'self', title: 'Kunden sammeln Stempel selbst',
      steps: ['Tippen Sie auf **Mehr**, **Einstellungen**, dann **So gibt es Stempel**.', 'Wählen Sie **Der Kunde scannt uns** und tippen Sie auf **Speichern**.', 'Drucken Sie den Stempel-Aufkleber und legen Sie ihn an die Theke.'],
      note: 'Das geht nur in Ihrem Geschäft, einmal am Tag.',
      open: { label: 'Stempeln einstellen', to: { settings: 'stamping' } } },
    { id: 'team', title: 'Eine PIN für mein Team',
      steps: ['Tippen Sie auf **Mehr**, **Einstellungen**, dann **Mein Team**.', 'Tippen Sie auf **Person hinzufügen**, schreiben Sie Name und PIN.', 'Zum Arbeitsbeginn tippt jeder seine PIN ein.'],
      note: 'Das gehört zu Pro.',
      open: { label: 'Mein Team öffnen', to: { settings: 'staff' } } },
    { id: 'deal', title: 'Neue Kunden mit einem Deal',
      steps: ['Tippen Sie auf **Mehr**, **Deals**, dann **Deal hinzufügen**.', 'Wählen Sie, was es ist und wie lange es gilt.', 'Tippen Sie auf **Deal zeigen**. Menschen in der Nähe finden ihn.'],
      open: { label: 'Deals öffnen', to: { tab: 'DEALS' } } },
  ],
  questions: [
    ['Brauchen Kunden eine App?', 'Nein. Die Karte kommt in Apple Wallet oder Google Wallet auf dem Handy.'],
    ['Ein Kunde hat ein neues Handy oder die Karte verloren', 'Auf stampfix.app/find-card die E-Mail eingeben. Wir schicken die Karte noch einmal.'],
    ['Warum hat der Stempel nicht geklappt?', 'Jeder Kunde bekommt einen Stempel am Tag. Wenn Sie mehr geben möchten, fragt der Scanner nach einem Grund.'],
    ['Wer liest das private Feedback?', 'Nur Sie. Sie sehen nicht, wer es geschrieben hat.'],
  ],
};

export const GUIDE: Record<'en' | 'de', Guide> = { en: EN, de: DE };
