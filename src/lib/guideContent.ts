// The merchant guide (Guide in the dashboard sidebar): every dashboard page,
// how to use it, with examples. English and German. Loaded only when the
// Guide is opened.
//
// Text may use **bold**. Keep it in step with the dashboard: when a page or a
// button changes, update its section here (and the German one below it).

export type GuideTarget =
  | { tab: 'DASHBOARD' | 'ORDERS' | 'CUSTOMERS' | 'OFFERS' | 'DEALS' | 'ANALYTICS' | 'VALUE' | 'ACTIVITY' | 'HELP' }
  | { page: 'profile' | 'look' | 'stories' | 'buttons' | 'menu' | 'links' | 'qr' | 'feedback' }
  | { settings: 'general' | 'wallet' | 'stamping' | 'locations' | 'staff' | 'billing' | 'account' | 'privacy' | 'danger' };

export type GuideBlock =
  | { kind: 'p'; text: string }
  | { kind: 'h'; text: string }
  | { kind: 'steps'; items: string[] }
  | { kind: 'list'; items: string[] }
  | { kind: 'example'; text: string }
  | { kind: 'tip'; text: string }
  | { kind: 'note'; text: string }
  | { kind: 'open'; label: string; to: GuideTarget };

export interface GuideSection {
  id: string;
  title: string;
  intro: string;
  open?: { label: string; to: GuideTarget };
  blocks: GuideBlock[];
}

export interface Guide {
  title: string;
  sub: string;
  toc: string;
  tourTitle: string;
  tourBody: string;
  tourButton: string;
  example: string;
  tip: string;
  note: string;
  sections: GuideSection[];
}

const p = (text: string): GuideBlock => ({ kind: 'p', text });
const h = (text: string): GuideBlock => ({ kind: 'h', text });
const steps = (...items: string[]): GuideBlock => ({ kind: 'steps', items });
const list = (...items: string[]): GuideBlock => ({ kind: 'list', items });
const example = (text: string): GuideBlock => ({ kind: 'example', text });
const tip = (text: string): GuideBlock => ({ kind: 'tip', text });
const note = (text: string): GuideBlock => ({ kind: 'note', text });
const open = (label: string, to: GuideTarget): GuideBlock => ({ kind: 'open', label, to });

const EN: Guide = {
  title: 'How to use Stampfix',
  sub: 'Every page of your dashboard explained, step by step, with examples.',
  toc: 'On this page',
  tourTitle: 'New here?',
  tourBody: 'The setup steps take you through the five things to do before your first guest arrives.',
  tourButton: 'Show the setup steps',
  example: 'Example',
  tip: 'Tip',
  note: 'Good to know',
  sections: [
    {
      id: 'start',
      title: 'Start here',
      intro: 'Stampfix gives your shop one QR code. Guests scan it and land on your **Business page**. There they get your stamp card in Apple Wallet or Google Wallet (no app to install), see your menu and order from their table, and find your links, Wi-Fi and Google reviews.',
      blocks: [
        h('How it works for a guest'),
        steps(
          'The guest scans your QR code at the door, on the table or at the counter.',
          'Your Business page opens. They tap the stamp card, enter their name and email and save the card to Apple Wallet or Google Wallet.',
          'Each visit earns a stamp. Your staff scan the card in the **Scanner**, or the guest collects the stamp on your page by scanning your stamp QR (self-serve).',
          'When the card is full, they show it at the counter and get the reward. The card starts again.',
        ),
        example('Café Luna offers "a free coffee" after 8 stamps. Anna scans the QR code on her table, saves the card to her iPhone and orders a cappuccino from the menu. At the till the barista scans her card: 1 of 8. Two weeks later her card is full and her next coffee is free.'),
        h('Your first five steps'),
        steps(
          '**Set your reward** in Settings › General, for example "a free coffee" after 8 stamps.',
          '**Set up your Business page** and switch it on.',
          '**Print your QR code** from Business page › QR code and put it at the door, on the tables and at the counter.',
          '**Choose how guests get stamps** in Settings › Stamping mode.',
          '**Try it yourself**: scan your QR code with your own phone, save the card and give yourself a stamp.',
        ),
        note('New accounts are checked by our team, usually within 6 to 12 hours. You can set up and test everything in the meantime. Your card goes live for real guests, and your deals go public, once you are approved.'),
      ],
    },
    {
      id: 'scanner',
      title: 'Scanner',
      intro: 'The Scanner is where you give stamps and hand out rewards. Keep it open on the phone or tablet at your counter.',
      open: { label: 'Open the Scanner', to: { tab: 'DASHBOARD' } },
      blocks: [
        h('Give a stamp'),
        steps(
          'Tap **Tap to Activate Scanner** and allow the camera.',
          'Ask the guest to open the card in their wallet and show you the QR code.',
          'Point the camera at it. You hear a sound and see the new number of stamps.',
          'No camera? Type the customer ID (like SF00012) or the guest\'s email in the box under the scanner and tap **Stamp**.',
        ),
        h('Hand out a reward'),
        p('Scan a full card and Stampfix redeems the reward and starts the card again from zero. Give the guest their reward. You can also tap **Redeem** next to the guest in Customers.'),
        h('One stamp a day'),
        p('By default a guest can collect 1 stamp per day, so a visit earns a stamp, not each item. If you need to go over it, for example for a group order, the scanner asks for a short reason. It is saved in Activity with the name of whoever gave the stamp.'),
        h('More than one shop'),
        p('If you have several locations, choose the one you are working at on top of the Scanner, so stamps count for the right shop.'),
        tip('**Recent Activity** under the scanner lists the last stamps, rewards and new members. Use it to check that a scan went through.'),
      ],
    },
    {
      id: 'orders',
      title: 'Orders',
      intro: 'Orders shows the orders guests send from their table through your online menu. It appears in the sidebar once you switch on table ordering, and it updates by itself.',
      open: { label: 'Open Orders', to: { tab: 'ORDERS' } },
      blocks: [
        h('Handle an order'),
        steps(
          'A new order appears under **New** with the table number, the items, any coupon and the amount **To charge**.',
          'Tap **Accept** when you start preparing it. Or tap **Reject** and pick a reason, like "Sorry, something is sold out". The guest sees it on their phone.',
          'Tap **Mark ready** when it is done. The guest sees that it is ready.',
          'Tap **Collected / served** when it has been handed over. Finished orders stay visible for 12 hours.',
        ),
        note('Guests pay at the counter. Stampfix does not take payments. Charge the amount shown under To charge: coupon discounts are already taken off.'),
        example('Table 4 orders 2 cappuccinos at €3.90 and a croissant at €2.80, so €10.60. The guest used the code WELCOME10, so the order shows 10% off and €9.54 to charge.'),
      ],
    },
    {
      id: 'customers',
      title: 'Customers',
      intro: 'Everyone who has your stamp card. Find a guest, see their stamps and fix things by hand.',
      open: { label: 'Open Customers', to: { tab: 'CUSTOMERS' } },
      blocks: [
        list(
          '**Search** by name or customer ID (like SF00012).',
          '**Quick filters**: Reward ready, One away, New this week, Inactive 30d+ and Top spenders. More filters let you pick when guests joined, how active they are and their reward status.',
          '**+Stamp** gives a stamp by hand. **Redeem** hands out the reward of a full card.',
          '**Block** stops a card from collecting stamps, **Unblock** undoes it. **Delete** removes the guest and their card.',
          '**Export CSV** downloads the list.',
          '**Pending deletion** shows guests who asked for their data to be deleted. They are removed within 24 hours.',
        ),
        example('On a quiet afternoon, filter for **One away** to see who is one stamp from a reward. Then send them a nudge from Campaigns.'),
        note('The free plan covers your first 50 customers. After that, new guests can\'t join until you upgrade to Pro. Guests who already have your card keep collecting stamps.'),
      ],
    },
    {
      id: 'business-page',
      title: 'Business page',
      intro: 'Your Business page is what guests see when they scan your QR code: your stamp card, menu, links, Wi-Fi, reviews and stories in one place. Set it up step by step, then switch it on.',
      open: { label: 'Open the Business page', to: { page: 'profile' } },
      blocks: [
        h('Switch it on'),
        p('Use the **On / Off** switch at the top. While your page is off, your QR code takes guests straight to the stamp card sign-up, and table codes still open your menu.'),
        h('The steps'),
        list(
          '**Basics**: your page address (the link inside your QR code), a short hello about your shop, a header photo and a profile photo.',
          '**Look** (Pro): one of 24 ready-made looks, each with its own colours and fonts. Or keep Classic and choose your button colour, background (white, cream, stone or dark) and heading style.',
          '**Stories** (Pro): short videos or photos in round bubbles at the top of your page, like Instagram. Record one with your camera or upload it. They stay until you delete them.',
          '**Buttons**: switch on Wi-Fi (guests copy the password with one tap), anonymous feedback, Stamp Snake (a small game while guests wait) and a Google review button (Pro).',
          '**Menu**: your menu online and table ordering. See the next section.',
          '**Links**: website, Instagram, TikTok, delivery and more. They also show on the back of the wallet card.',
          '**QR code**: download your poster, table sticker and stamp sticker.',
        ),
        p('While you edit, the phone preview on the right shows your page as guests will see it. On a phone, tap **Preview**.'),
        h('QR code, posters and the stamp QR'),
        list(
          'One QR code works for the door, the tables and the counter.',
          'Download the loyalty poster in A4 or US Letter and in your colours, or the table sticker with your menu and Wi-Fi.',
          'With self-serve stamps, guests tap **Collect a stamp** on your page and scan your **stamp QR** with their camera. Download the **stamp sticker**, keep it at the till and show it to paying guests.',
        ),
        open('Print your QR code', { page: 'qr' }),
        h('Feedback'),
        p('Guests can leave stars and a private message from your page. They stay anonymous and only you see it, under Business page › Feedback. A number in the sidebar tells you about new feedback.'),
        example('Glow Studio adds a header photo of the salon, switches on Wi-Fi and the Google review button, links Instagram and TikTok, and prints the QR code as a sticker for each mirror station.'),
      ],
    },
    {
      id: 'menu',
      title: 'Menu & table ordering',
      intro: 'Put your menu online. Guests scan your QR code, order from their table and pay at the counter. It works on every plan, even while your Business page is off.',
      open: { label: 'Open Menu & table ordering', to: { page: 'menu' } },
      blocks: [
        h('Set up your menu'),
        steps(
          'Go to Business page › **Menu**.',
          'Tap **Add category** (for example Coffee, Cakes, Breakfast), then **Add item** with a name, price and an optional description.',
          'Open an item to add the details guests see: vegetarian, vegan or non-veg, spice level, labels (popular, new, gluten-free, halal) and allergens.',
          'Switch **Take orders** on. Tap **Preview menu** to check it like a guest.',
        ),
        tip('No time to type? Tap **Upload menu** and send us photos or a PDF of your menu. We add every item and price for you.'),
        p('Sold out? Switch the item off and it disappears from the menu until you switch it on again. Use **Message for guests** for things like "Kitchen closes at 9 pm".'),
        h('Table codes (optional)'),
        p('Your one QR code is enough: guests add their table number at checkout. If you prefer, print a code for each table so the number is filled in for them.'),
        h('Coupons'),
        p('In the **Coupons** tab, create discount codes: a percentage or an amount off, with an optional minimum order, start and end dates and a limit on how often they can be used. Show them on your menu or share the code yourself. Orders show the code and the lower total.'),
        example('WELCOME10: 10% off orders over €10, shown on the menu for the first month.'),
      ],
    },
    {
      id: 'campaigns',
      title: 'Campaigns',
      intro: 'Send a short message to your guests\' phones. It appears on their wallet card and as a lock-screen notification, for guests who added your card to Apple Wallet.',
      open: { label: 'Open Campaigns', to: { tab: 'OFFERS' } },
      blocks: [
        steps(
          'Tap **Start new campaign**, or pick one from **Suggested for you**, for example to win back guests who haven\'t visited in 30 days.',
          'Write your message: an offer or a friendly reminder.',
          'Choose who gets it: everyone, guests who stopped coming, guests close to a reward and more. Send it now or schedule it.',
          'Open the delivery report to see how many phones received it.',
        ),
        example('To guests who haven\'t visited in 30 days: "We miss you! Pop in this week and collect your next stamp."'),
        note('Campaigns reach guests who agreed to receive marketing at sign-up and have your card in Apple Wallet. The page shows how many of your customers that is.'),
      ],
    },
    {
      id: 'deals',
      title: 'Deals',
      intro: 'List offers on the public Stampfix deals page, where people look for deals by city and business type. Free on every plan.',
      open: { label: 'Open Deals', to: { tab: 'DEALS' } },
      blocks: [
        steps(
          'Tap **Create your first deal**.',
          'Add a short title (the big line on the card) and the value: a percentage or an amount. Optionally add a description, fine print and a code guests show at your counter.',
          'Pick the dates, and if you like, only certain days or hours, like a happy hour.',
          'Keep **Show on the deals page** ticked to publish it, or untick it to save it paused.',
        ),
        example('"2 for 1 on all smoothies", Fridays from 3 to 5 pm, code SMOOTHIE2.'),
        note('Deals appear on the deals page once your shop is approved. You can have up to 25 deals that haven\'t ended.'),
      ],
    },
    {
      id: 'insights',
      title: 'Insights',
      intro: 'See how your loyalty program is doing. Insights has three views, chosen at the top: Overview, Results and Activity.',
      open: { label: 'Open Insights', to: { tab: 'ANALYTICS' } },
      blocks: [
        list(
          '**Overview** (Pro): members, stamps and rewards, busy hours (useful for staffing), active and inactive guests, each location, and your orders, page visits and feedback once you use them.',
          '**Results**: how many guests came back, total visits and an estimate of the sales from repeat visits. Enter your average spend per visit to see the estimate.',
          '**Activity**: every new member, stamp and reward, with who gave it and how (QR scan, manual or self-serve).',
        ),
        example('You enter €8.50 as your average spend. Your guests made 120 repeat visits, so Results estimates €1,020 in sales from repeat visits.'),
        open('Open Results', { tab: 'VALUE' }),
      ],
    },
    {
      id: 'settings',
      title: 'Settings',
      intro: 'Everything about your card, your shops and your account.',
      open: { label: 'Open Settings', to: { settings: 'general' } },
      blocks: [
        list(
          '**General**: business name, your reward (offer title) and the number of stamps. Changes apply to new cards. Guests who already have a card switch to the new offer after their next reward.',
          '**Wallet & card**: how your card looks in Apple Wallet and Google Wallet, with live previews. Card colours and your own logo are Pro.',
          '**Locations**: add each shop with its street address. The address is needed for self-serve stamps, because we check guests are at your shop. More than one location is Pro.',
          '**Stamping mode**: Scanner (your staff scan the guest\'s card) or Self-serve (guests collect stamps on their own phone). Also the location radius and your private stamp code.',
          '**Staff** (Pro): a PIN for each team member, an owner PIN, what each person can see, the daily stamp limit and alerts about unusual activity.',
          '**Account & billing**: your plan, invoices and payment method.',
          '**Login & security**: change your email or password.',
          '**Privacy & data**: your business details for GDPR and your Impressum, the privacy notice guests see at sign-up, and a full export of your data.',
          '**Danger zone**: delete your account. This cannot be undone.',
        ),
        open('Choose your stamping mode', { settings: 'stamping' }),
        h('Stamp QR and stamp code'),
        list(
          '**Stamp QR** (Business page › QR code, the stamp sticker): guests scan it to collect their stamp. Keep it at the till and show it to paying guests.',
          '**Stamp code** (Settings › Stamping mode): your private code. Tell it to a guest who bought several items, so they can add the extra stamps.',
        ),
        example('Ben buys 3 coffees for his team. He scans the stamp QR for today\'s stamp, taps **Bought multiple orders? Add more stamps**, chooses 2 and asks the cashier for the code.'),
      ],
    },
    {
      id: 'help',
      title: 'Help, plans and questions',
      intro: 'Where to get help, what Pro adds, and answers to questions guests often ask.',
      open: { label: 'Open Get help', to: { tab: 'HELP' } },
      blocks: [
        list(
          '**Get help** (Pro): send a question to our team and see your earlier questions and answers.',
          '**Pro** adds unlimited customers, the Insights overview, your own colours and logo, stories, the Google review button, staff PINs, several locations and priority support. See Settings › Account & billing.',
        ),
        h('Questions guests ask'),
        list(
          '**Do I need an app?** No. The card lives in Apple Wallet or Google Wallet.',
          '**I have a new phone or lost my card.** Go to stampfix.app/find-card (**Find my card** at the bottom of stampfix.app) and enter the email you joined with. We send a link that opens the card again.',
          '**Why didn\'t my self-serve stamp work?** Guests must be at the shop (we check the location), scan your stamp QR (not the page QR), and can collect 1 stamp per day.',
          '**Who sees my feedback?** Only the shop. Feedback is anonymous.',
        ),
      ],
    },
  ],
};

const DE: Guide = {
  title: 'So nutzen Sie Stampfix',
  sub: 'Jede Seite Ihres Dashboards erklärt, Schritt für Schritt, mit Beispielen.',
  toc: 'Auf dieser Seite',
  tourTitle: 'Neu hier?',
  tourBody: 'Die Einrichtungsschritte führen Sie durch die fünf Dinge, die vor Ihrem ersten Gast zu tun sind.',
  tourButton: 'Einrichtungsschritte zeigen',
  example: 'Beispiel',
  tip: 'Tipp',
  note: 'Gut zu wissen',
  sections: [
    {
      id: 'start',
      title: 'Hier starten',
      intro: 'Mit Stampfix bekommt Ihr Geschäft einen QR-Code. Gäste scannen ihn und landen auf Ihrer **Geschäftsseite**. Dort holen sie sich Ihre Stempelkarte in Apple Wallet oder Google Wallet (keine App nötig), sehen Ihre Speisekarte und bestellen am Tisch, und finden Ihre Links, Ihr WLAN und Ihre Google-Bewertungen.',
      blocks: [
        h('So funktioniert es für Gäste'),
        steps(
          'Der Gast scannt Ihren QR-Code an der Tür, am Tisch oder an der Kasse.',
          'Ihre Geschäftsseite öffnet sich. Der Gast tippt auf die Stempelkarte, gibt Name und E-Mail ein und speichert die Karte in Apple Wallet oder Google Wallet.',
          'Jeder Besuch bringt einen Stempel. Ihr Team scannt die Karte im **Scanner**, oder der Gast holt sich den Stempel auf Ihrer Seite, indem er Ihren Stempel-QR scannt (Selbstbedienung).',
          'Ist die Karte voll, zeigt der Gast sie an der Kasse und bekommt die Belohnung. Die Karte beginnt von vorn.',
        ),
        example('Café Luna bietet „einen Gratis-Kaffee“ nach 8 Stempeln. Anna scannt den QR-Code an ihrem Tisch, speichert die Karte auf ihrem iPhone und bestellt einen Cappuccino über die Speisekarte. An der Kasse scannt die Barista ihre Karte: 1 von 8. Zwei Wochen später ist die Karte voll und der nächste Kaffee gratis.'),
        h('Ihre ersten fünf Schritte'),
        steps(
          '**Belohnung festlegen** unter Einstellungen › Allgemein, zum Beispiel „ein Gratis-Kaffee“ nach 8 Stempeln.',
          '**Geschäftsseite einrichten** und einschalten.',
          '**QR-Code drucken** unter Geschäftsseite › QR-Code und an Tür, Tische und Kasse bringen.',
          '**Festlegen, wie Gäste Stempel bekommen** unter Einstellungen › Stempelmodus.',
          '**Selbst ausprobieren**: Ihren QR-Code mit dem eigenen Handy scannen, die Karte speichern und sich einen Stempel geben.',
        ),
        note('Neue Konten prüft unser Team, meist innerhalb von 6 bis 12 Stunden. Bis dahin können Sie alles einrichten und testen. Sobald Sie freigegeben sind, ist Ihre Karte für echte Gäste aktiv und Ihre Deals werden öffentlich.'),
      ],
    },
    {
      id: 'scanner',
      title: 'Scanner',
      intro: 'Im Scanner vergeben Sie Stempel und lösen Belohnungen ein. Lassen Sie ihn auf dem Handy oder Tablet an der Kasse geöffnet.',
      open: { label: 'Scanner öffnen', to: { tab: 'DASHBOARD' } },
      blocks: [
        h('Einen Stempel geben'),
        steps(
          'Tippen Sie auf **Tippen, um den Scanner zu aktivieren** und erlauben Sie die Kamera.',
          'Bitten Sie den Gast, die Karte in seiner Wallet zu öffnen und Ihnen den QR-Code zu zeigen.',
          'Richten Sie die Kamera darauf. Sie hören einen Ton und sehen die neue Zahl der Stempel.',
          'Keine Kamera? Geben Sie die Kunden-ID (zum Beispiel SF00012) oder die E-Mail des Gastes in das Feld unter dem Scanner ein und tippen Sie auf **Stempeln**.',
        ),
        h('Eine Belohnung einlösen'),
        p('Scannen Sie eine volle Karte, löst Stampfix die Belohnung ein und setzt die Karte auf null zurück. Geben Sie dem Gast seine Belohnung. Sie können auch unter Kunden beim Gast auf **Einlösen** tippen.'),
        h('Ein Stempel pro Tag'),
        p('Standardmäßig bekommt ein Gast 1 Stempel pro Tag, also einen pro Besuch und nicht pro Artikel. Müssen Sie darüber hinausgehen, etwa bei einer Gruppenbestellung, fragt der Scanner nach einem kurzen Grund. Er wird mit dem Namen der Person, die gestempelt hat, unter Aktivität gespeichert.'),
        h('Mehr als ein Geschäft'),
        p('Haben Sie mehrere Standorte, wählen Sie oben im Scanner den, an dem Sie gerade arbeiten. So zählen die Stempel für das richtige Geschäft.'),
        tip('**Letzte Aktivität** unter dem Scanner zeigt die letzten Stempel, Belohnungen und neuen Mitglieder. So sehen Sie, ob ein Scan angekommen ist.'),
      ],
    },
    {
      id: 'orders',
      title: 'Bestellungen',
      intro: 'Unter Bestellungen sehen Sie, was Gäste über Ihre Online-Speisekarte vom Tisch aus bestellen. Der Punkt erscheint in der Seitenleiste, sobald Sie die Bestellung am Tisch einschalten, und aktualisiert sich von selbst.',
      open: { label: 'Bestellungen öffnen', to: { tab: 'ORDERS' } },
      blocks: [
        h('Eine Bestellung bearbeiten'),
        steps(
          'Eine neue Bestellung erscheint unter **Neu** mit Tischnummer, Artikeln, einem eventuellen Gutschein und dem Betrag **Zu kassieren**.',
          'Tippen Sie auf **Annehmen**, wenn Sie mit der Zubereitung beginnen. Oder tippen Sie auf **Ablehnen** und wählen Sie einen Grund, etwa „Leider ist etwas ausverkauft“. Der Gast sieht das auf seinem Handy.',
          'Tippen Sie auf **Als fertig markieren**, wenn alles bereit ist. Der Gast sieht, dass seine Bestellung fertig ist.',
          'Tippen Sie auf **Abgeholt / serviert**, wenn sie übergeben ist. Erledigte Bestellungen bleiben 12 Stunden sichtbar.',
        ),
        note('Gäste bezahlen an der Kasse. Stampfix nimmt keine Zahlungen an. Kassieren Sie den Betrag unter „Zu kassieren“: Gutschein-Rabatte sind schon abgezogen.'),
        example('Tisch 4 bestellt 2 Cappuccinos zu 3,90 € und ein Croissant zu 2,80 €, also 10,60 €. Der Gast hat den Code WELCOME10 benutzt, deshalb zeigt die Bestellung 10 % Rabatt und 9,54 € zu kassieren.'),
      ],
    },
    {
      id: 'customers',
      title: 'Kunden',
      intro: 'Alle, die Ihre Stempelkarte haben. Finden Sie einen Gast, sehen Sie seine Stempel und korrigieren Sie Dinge von Hand.',
      open: { label: 'Kunden öffnen', to: { tab: 'CUSTOMERS' } },
      blocks: [
        list(
          '**Suchen** nach Name oder Kunden-ID (zum Beispiel SF00012).',
          '**Schnellfilter**: Belohnung bereit, Einer fehlt, Neu diese Woche, Inaktiv 30 Tage+ und Top-Kunden. Weitere Filter zeigen, wann Gäste beigetreten sind, wie aktiv sie sind und wie es um ihre Belohnung steht.',
          '**+Stempel** gibt einen Stempel von Hand. **Einlösen** löst die Belohnung einer vollen Karte ein.',
          '**Blockieren** stoppt das Stempelsammeln auf einer Karte, **Entsperren** hebt das auf. **Löschen** entfernt den Gast und seine Karte.',
          '**CSV exportieren** lädt die Liste herunter.',
          '**Löschung ausstehend** zeigt Gäste, die die Löschung ihrer Daten verlangt haben. Sie werden innerhalb von 24 Stunden entfernt.',
        ),
        example('An einem ruhigen Nachmittag filtern Sie nach **Einer fehlt** und sehen, wem nur noch ein Stempel bis zur Belohnung fehlt. Schicken Sie diesen Gästen dann eine Erinnerung über Kampagnen.'),
        note('Der kostenlose Tarif gilt für Ihre ersten 50 Kunden. Danach können neue Gäste erst beitreten, wenn Sie auf Pro wechseln. Gäste, die Ihre Karte schon haben, sammeln weiter Stempel.'),
      ],
    },
    {
      id: 'business-page',
      title: 'Geschäftsseite',
      intro: 'Ihre Geschäftsseite sehen Gäste, wenn sie Ihren QR-Code scannen: Stempelkarte, Speisekarte, Links, WLAN, Bewertungen und Storys an einem Ort. Richten Sie sie Schritt für Schritt ein und schalten Sie sie dann ein.',
      open: { label: 'Geschäftsseite öffnen', to: { page: 'profile' } },
      blocks: [
        h('Einschalten'),
        p('Nutzen Sie den Schalter **An / Aus** oben. Solange Ihre Seite aus ist, führt Ihr QR-Code Gäste direkt zur Anmeldung für die Stempelkarte, und Tisch-Codes öffnen weiterhin Ihre Speisekarte.'),
        h('Die Schritte'),
        list(
          '**Grundlagen**: Ihre Seitenadresse (der Link in Ihrem QR-Code), ein kurzes Hallo über Ihr Geschäft, ein Titelbild und ein Profilbild.',
          '**Aussehen** (Pro): eines von 24 fertigen Designs, jedes mit eigenen Farben und Schriften. Oder bleiben Sie bei Klassisch und wählen Sie Schaltflächenfarbe, Hintergrund (Weiß, Creme, Stein oder Dunkel) und den Stil der Überschriften.',
          '**Storys** (Pro): kurze Videos oder Fotos in runden Kreisen oben auf Ihrer Seite, wie bei Instagram. Nehmen Sie eine mit der Kamera auf oder laden Sie sie hoch. Sie bleiben, bis Sie sie löschen.',
          '**Schaltflächen**: Schalten Sie WLAN ein (Gäste kopieren das Passwort mit einem Tipp), anonymes Feedback, Stamp Snake (ein kleines Spiel für die Wartezeit) und eine Google-Bewertungs-Schaltfläche (Pro).',
          '**Speisekarte**: Ihre Speisekarte online und Bestellung am Tisch. Siehe nächster Abschnitt.',
          '**Links**: Website, Instagram, TikTok, Lieferdienst und mehr. Sie erscheinen auch auf der Rückseite der Wallet-Karte.',
          '**QR-Code**: Laden Sie Ihr Poster, den Tischaufsteller und den Stempel-Sticker herunter.',
        ),
        p('Während Sie bearbeiten, zeigt die Handy-Vorschau rechts Ihre Seite so, wie Gäste sie sehen. Auf dem Handy tippen Sie auf **Vorschau**.'),
        h('QR-Code, Poster und Stempel-QR'),
        list(
          'Ein QR-Code reicht für Tür, Tische und Kasse.',
          'Laden Sie das Treuekarten-Poster in A4 oder US Letter und in Ihren Farben herunter, oder den Tischaufsteller mit Speisekarte und WLAN.',
          'Bei Selbstbedienung tippen Gäste auf Ihrer Seite auf **Stempel sammeln** und scannen Ihren **Stempel-QR** mit der Kamera. Laden Sie den **Stempel-Sticker** herunter, legen Sie ihn an die Kasse und zeigen Sie ihn zahlenden Gästen.',
        ),
        open('QR-Code drucken', { page: 'qr' }),
        h('Feedback'),
        p('Gäste können über Ihre Seite Sterne und eine private Nachricht hinterlassen. Sie bleiben anonym, und nur Sie sehen es unter Geschäftsseite › Feedback. Eine Zahl in der Seitenleiste zeigt neues Feedback an.'),
        example('Glow Studio lädt ein Titelbild des Salons hoch, schaltet WLAN und die Google-Bewertung ein, verlinkt Instagram und TikTok und druckt den QR-Code als Aufkleber für jeden Spiegelplatz.'),
      ],
    },
    {
      id: 'menu',
      title: 'Speisekarte & Bestellung am Tisch',
      intro: 'Bringen Sie Ihre Speisekarte online. Gäste scannen Ihren QR-Code, bestellen am Tisch und bezahlen an der Kasse. Das geht in jedem Tarif, auch wenn Ihre Geschäftsseite aus ist.',
      open: { label: 'Speisekarte & Bestellung öffnen', to: { page: 'menu' } },
      blocks: [
        h('Speisekarte einrichten'),
        steps(
          'Gehen Sie zu Geschäftsseite › **Speisekarte**.',
          'Tippen Sie auf **Kategorie hinzufügen** (zum Beispiel Kaffee, Kuchen, Frühstück), dann auf **Artikel hinzufügen** mit Name, Preis und optionaler Beschreibung.',
          'Öffnen Sie einen Artikel, um Angaben für Gäste hinzuzufügen: vegetarisch, vegan oder nicht vegetarisch, Schärfe, Hinweise (beliebt, neu, glutenfrei, halal) und Allergene.',
          'Schalten Sie **Bestellungen annehmen** ein. Mit **Speisekarte ansehen** prüfen Sie alles wie ein Gast.',
        ),
        tip('Keine Zeit zum Abtippen? Tippen Sie auf **Speisekarte hochladen** und schicken Sie uns Fotos oder ein PDF Ihrer Karte. Wir tragen alle Artikel und Preise für Sie ein.'),
        p('Etwas ausverkauft? Schalten Sie den Artikel aus, dann verschwindet er von der Speisekarte, bis Sie ihn wieder einschalten. Nutzen Sie den **Hinweis für Gäste** für Dinge wie „Küche schließt um 21 Uhr“.'),
        h('Tisch-Codes (optional)'),
        p('Ihr einer QR-Code reicht: Gäste geben ihre Tischnummer beim Bestellen ein. Wenn Sie möchten, drucken Sie für jeden Tisch einen eigenen Code, dann ist die Nummer schon eingetragen.'),
        h('Gutscheine'),
        p('Im Reiter **Gutscheine** legen Sie Rabatt-Codes an: Prozent oder ein Betrag, optional mit Mindestbestellwert, Start- und Enddatum und einer Grenze, wie oft sie genutzt werden dürfen. Zeigen Sie sie auf Ihrer Speisekarte oder geben Sie den Code selbst weiter. Bestellungen zeigen den Code und den niedrigeren Betrag.'),
        example('WELCOME10: 10 % Rabatt ab 10 € Bestellwert, im ersten Monat auf der Speisekarte sichtbar.'),
      ],
    },
    {
      id: 'campaigns',
      title: 'Kampagnen',
      intro: 'Schicken Sie Ihren Gästen eine kurze Nachricht aufs Handy. Sie erscheint auf der Wallet-Karte und als Mitteilung auf dem Sperrbildschirm, bei Gästen, die Ihre Karte in Apple Wallet haben.',
      open: { label: 'Kampagnen öffnen', to: { tab: 'OFFERS' } },
      blocks: [
        steps(
          'Tippen Sie auf **Neue Kampagne starten** oder wählen Sie eine unter **Vorschläge für Sie**, zum Beispiel um Gäste zurückzuholen, die seit 30 Tagen nicht da waren.',
          'Schreiben Sie Ihre Nachricht: ein Angebot oder eine freundliche Erinnerung.',
          'Wählen Sie, wer sie bekommt: alle, Gäste, die nicht mehr kommen, Gäste kurz vor der Belohnung und mehr. Senden Sie sofort oder planen Sie einen Zeitpunkt.',
          'Im Zustellbericht sehen Sie, wie viele Handys die Nachricht erhalten haben.',
        ),
        example('An Gäste, die seit 30 Tagen nicht da waren: „Wir vermissen Sie! Kommen Sie diese Woche vorbei und holen Sie sich Ihren nächsten Stempel.“'),
        note('Kampagnen erreichen Gäste, die bei der Anmeldung Werbung zugestimmt haben und Ihre Karte in Apple Wallet haben. Die Seite zeigt, wie viele Ihrer Kunden das sind.'),
      ],
    },
    {
      id: 'deals',
      title: 'Deals',
      intro: 'Stellen Sie Angebote auf die öffentliche Stampfix-Deals-Seite, wo Menschen nach Stadt und Branche suchen. In jedem Tarif kostenlos.',
      open: { label: 'Deals öffnen', to: { tab: 'DEALS' } },
      blocks: [
        steps(
          'Tippen Sie auf **Ersten Deal anlegen**.',
          'Geben Sie einen kurzen Titel ein (die große Zeile auf der Karte) und den Wert: Prozent oder einen Betrag. Optional kommen eine Beschreibung, das Kleingedruckte und ein Code dazu, den Gäste an Ihrer Kasse zeigen.',
          'Wählen Sie die Daten, und wenn Sie möchten nur bestimmte Tage oder Uhrzeiten, etwa eine Happy Hour.',
          'Lassen Sie **Auf der Deals-Seite zeigen** angehakt, um ihn zu veröffentlichen, oder entfernen Sie den Haken, um ihn pausiert zu speichern.',
        ),
        example('„2 für 1 auf alle Smoothies“, freitags von 15 bis 17 Uhr, Code SMOOTHIE2.'),
        note('Deals erscheinen auf der Deals-Seite, sobald Ihr Geschäft freigegeben ist. Sie können bis zu 25 Deals haben, die noch nicht beendet sind.'),
      ],
    },
    {
      id: 'insights',
      title: 'Einblicke',
      intro: 'Sehen Sie, wie Ihr Treueprogramm läuft. Einblicke hat oben drei Ansichten: Überblick, Ergebnisse und Aktivität.',
      open: { label: 'Einblicke öffnen', to: { tab: 'ANALYTICS' } },
      blocks: [
        list(
          '**Überblick** (Pro): Mitglieder, Stempel und Belohnungen, Stoßzeiten (hilfreich für die Personalplanung), aktive und inaktive Gäste, jeder Standort, und Ihre Bestellungen, Seitenbesuche und Ihr Feedback, sobald Sie diese nutzen.',
          '**Ergebnisse**: wie viele Gäste wiedergekommen sind, alle Besuche und eine Schätzung des Umsatzes aus wiederholten Besuchen. Tragen Sie Ihren Durchschnittsbon ein, um die Schätzung zu sehen.',
          '**Aktivität**: jedes neue Mitglied, jeder Stempel und jede Belohnung, mit wer und wie (QR-Scan, von Hand oder Selbstbedienung).',
        ),
        example('Sie tragen 8,50 € als Durchschnittsbon ein. Ihre Gäste kamen 120 Mal wieder, also schätzt Ergebnisse 1.020 € Umsatz aus wiederholten Besuchen.'),
        open('Ergebnisse öffnen', { tab: 'VALUE' }),
      ],
    },
    {
      id: 'settings',
      title: 'Einstellungen',
      intro: 'Alles rund um Ihre Karte, Ihre Geschäfte und Ihr Konto.',
      open: { label: 'Einstellungen öffnen', to: { settings: 'general' } },
      blocks: [
        list(
          '**Allgemein**: Firmenname, Ihre Belohnung (Angebotstitel) und die Zahl der Stempel. Änderungen gelten für neue Karten. Gäste mit einer Karte wechseln nach ihrer nächsten Belohnung auf das neue Angebot.',
          '**Wallet & Karte**: wie Ihre Karte in Apple Wallet und Google Wallet aussieht, mit Live-Vorschau. Kartenfarben und eigenes Logo sind Pro.',
          '**Standorte**: Fügen Sie jedes Geschäft mit Straßenadresse hinzu. Die Adresse braucht es für Selbstbedienungs-Stempel, weil wir prüfen, ob Gäste bei Ihnen sind. Mehr als ein Standort ist Pro.',
          '**Stempelmodus**: Scanner (Ihr Team scannt die Karte des Gastes) oder Selbstbedienung (Gäste sammeln Stempel auf dem eigenen Handy). Dazu der Standort-Radius und Ihr privater Stempelcode.',
          '**Mitarbeiter** (Pro): eine PIN für jede Person im Team, eine Inhaber-PIN, was jede Person sehen darf, die Tagesgrenze für Stempel und Hinweise auf ungewöhnliche Aktivität.',
          '**Konto & Abrechnung**: Ihr Tarif, Rechnungen und Zahlungsmethode.',
          '**Login & Sicherheit**: E-Mail oder Passwort ändern.',
          '**Datenschutz & Daten**: Ihre Geschäftsdaten für DSGVO und Impressum, der Datenschutzhinweis, den Gäste bei der Anmeldung sehen, und ein vollständiger Export Ihrer Daten.',
          '**Gefahrenzone**: Ihr Konto löschen. Das lässt sich nicht rückgängig machen.',
        ),
        open('Stempelmodus wählen', { settings: 'stamping' }),
        h('Stempel-QR und Stempelcode'),
        list(
          '**Stempel-QR** (Geschäftsseite › QR-Code, der Stempel-Sticker): Gäste scannen ihn, um ihren Stempel zu sammeln. Legen Sie ihn an die Kasse und zeigen Sie ihn zahlenden Gästen.',
          '**Stempelcode** (Einstellungen › Stempelmodus): Ihr privater Code. Nennen Sie ihn einem Gast, der mehrere Artikel gekauft hat, damit er die zusätzlichen Stempel hinzufügen kann.',
        ),
        example('Ben kauft 3 Kaffees für sein Team. Er scannt den Stempel-QR für den heutigen Stempel, tippt auf **Mehrere Bestellungen gekauft? Weitere Stempel hinzufügen**, wählt 2 und fragt an der Kasse nach dem Code.'),
      ],
    },
    {
      id: 'help',
      title: 'Hilfe, Tarife und Fragen',
      intro: 'Wo Sie Hilfe bekommen, was Pro bietet, und Antworten auf Fragen, die Gäste oft stellen.',
      open: { label: 'Hilfe öffnen', to: { tab: 'HELP' } },
      blocks: [
        list(
          '**Hilfe** (Pro): Schicken Sie unserem Team eine Frage und sehen Sie Ihre früheren Fragen und Antworten.',
          '**Pro** bietet unbegrenzt viele Kunden, den Überblick unter Einblicke, eigene Farben und Logo, Storys, die Google-Bewertungs-Schaltfläche, Mitarbeiter-PINs, mehrere Standorte und bevorzugten Support. Siehe Einstellungen › Konto & Abrechnung.',
        ),
        h('Fragen, die Gäste stellen'),
        list(
          '**Brauche ich eine App?** Nein. Die Karte liegt in Apple Wallet oder Google Wallet.',
          '**Ich habe ein neues Handy oder meine Karte verloren.** Gehen Sie auf stampfix.app/find-card (**Karte finden** unten auf stampfix.app) und geben Sie die E-Mail ein, mit der Sie beigetreten sind. Wir schicken einen Link, der die Karte wieder öffnet.',
          '**Warum hat mein Selbstbedienungs-Stempel nicht geklappt?** Gäste müssen im Geschäft sein (wir prüfen den Standort), Ihren Stempel-QR scannen (nicht den QR-Code der Seite) und können 1 Stempel pro Tag sammeln.',
          '**Wer sieht mein Feedback?** Nur das Geschäft. Feedback ist anonym.',
        ),
      ],
    },
  ],
};

export const GUIDE: Record<'en' | 'de', Guide> = { en: EN, de: DE };
