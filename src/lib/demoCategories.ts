import type { PageLook } from './businessPage';
import { parseMenuText, type DemoData, type DemoStory } from './demoPages';
import type { LookId } from '../pageLooks/looks';
import { CAFE_KINDS, RESTAURANT_KINDS, SERVICE_KINDS } from './demoKinds';

// Admin > Demo pages: picking a kind of shop fills the general parts of a
// demo (text, reward, look, colours, buttons, Wi-Fi, menu and the links that
// work for any shop) and adds stock videos, with two of their pictures as
// header and profile photo. The shop's own photos and videos are never
// touched. The ten categories below match the ones on Outreach leads; more
// kinds of shop are in lib/demoKinds.

type Lang = 'de' | 'en';

export interface DemoCategory {
  id: string;
  label: string;
  icon: string;
  cardColor: string;
  look: Pick<PageLook, 'background' | 'headingStyle'>;
  /** The look that suits it, and which of its stock videos (from 1) give the header and profile photo. */
  page: { theme: LookId; cover: number; avatar: number };
  /** The shop's name on the sample page. */
  sample: Record<Lang, string>;
  maxStamps: number;
  /** The menu is a price list guests can't order from (service shops); food places get order and delivery links. */
  services: boolean;
  /** Menu or price list in the editor's text format. */
  text: Record<Lang, { about: string; offer: string; menu: string }>;
}

/** What a category fills that the person can also type: kept when they changed it. */
export interface DemoFill {
  about: string;
  offer: string;
  menu: string;
  wifi: DemoData['wifi'];
  googleReview: string;
  facebook: string;
  tiktok: string;
  order: string;
  delivery: string;
}

export const EMPTY_FILL: DemoFill = { about: '', offer: '', menu: '', wifi: null, googleReview: '', facebook: '', tiktok: '', order: '', delivery: '' };

const OUTREACH_CATEGORIES: DemoCategory[] = [
  {
    id: 'bakeries', label: 'Bakery', icon: '🥐', cardColor: '#B5651D', look: { background: 'cream', headingStyle: 'serif' },
    page: { theme: 'typewriter', cover: 1, avatar: 6 }, sample: { en: 'Golden Crust Bakery', de: 'Bäckerei Korn' },
    maxStamps: 8, services: false,
    text: {
      en: {
        about: 'Fresh bread, rolls and pastries baked every morning. Drop in for breakfast or grab a coffee to go.',
        offer: 'a free pastry',
        menu: `# Bread and rolls
Sourdough loaf; 4.50; Baked overnight with a crispy crust; veg, popular
Butter pretzel; 1.80; veg
Seeded roll; 0.90; vegan

# Pastries and coffee
Croissant; 1.60; Flaky and buttery; veg
Apple strudel; 3.20; With vanilla sauce; veg, new
Cappuccino; 2.90; veg`,
      },
      de: {
        about: 'Frisches Brot, Brötchen und Gebäck, jeden Morgen frisch gebacken. Komm zum Frühstück vorbei oder nimm dir einen Kaffee mit.',
        offer: 'ein Gebäck gratis',
        menu: `# Brot und Brötchen
Sauerteigbrot; 4,50; Über Nacht gereift, mit knuspriger Kruste; veg, popular
Butterbrezel; 1,80; veg
Körnerbrötchen; 0,90; vegan

# Gebäck und Kaffee
Croissant; 1,60; Blättrig und buttrig; veg
Apfelstrudel; 3,20; Mit Vanillesoße; veg, new
Cappuccino; 2,90; veg`,
      },
    },
  },
  {
    id: 'cafes', label: 'Café', icon: '☕', cardColor: '#6F4E37', look: { background: 'cream', headingStyle: 'serif' },
    page: { theme: 'chalkboard', cover: 3, avatar: 1 }, sample: { en: 'Koko Cafe', de: 'Koko Cafe' },
    maxStamps: 8, services: false,
    text: {
      en: {
        about: 'Specialty coffee, homemade cakes and a cosy spot to sit. Breakfast is served all morning.',
        offer: 'a free coffee',
        menu: `# Coffee
Cappuccino; 3.20; Double shot, oat milk on request; veg, popular
Flat white; 3.60; veg
Chai latte; 3.80; Spiced and lightly sweet; veg

# Breakfast and cake
Avocado toast; 8.90; Sourdough, chilli, lime; vegan, mild, new
Banana bread; 3.50; Homemade, served warm; veg
Cheesecake; 4.20; veg`,
      },
      de: {
        about: 'Spezialitätenkaffee, hausgemachter Kuchen und ein gemütlicher Platz zum Verweilen. Frühstück gibt es den ganzen Vormittag.',
        offer: 'einen Kaffee gratis',
        menu: `# Kaffee
Cappuccino; 3,20; Doppelter Espresso, Hafermilch auf Wunsch; veg, popular
Flat White; 3,60; veg
Chai Latte; 3,80; Würzig und leicht süß; veg

# Frühstück und Kuchen
Avocado-Brot; 8,90; Sauerteig, Chili, Limette; vegan, mild, new
Bananenbrot; 3,50; Hausgemacht, warm serviert; veg
Käsekuchen; 4,20; veg`,
      },
    },
  },
  {
    id: 'dog-groomers', label: 'Dog groomer', icon: '🐶', cardColor: '#1565C0', look: { background: 'white', headingStyle: 'sans' },
    page: { theme: 'playful', cover: 6, avatar: 1 }, sample: { en: 'Happy Paws', de: 'Pfotenglück' },
    maxStamps: 6, services: true,
    text: {
      en: { about: 'Baths, haircuts and nail trims for dogs of every size. Gentle hands, calm rooms and treats included.', offer: 'a free bath', menu: `# Grooming
Bath and brush; 35.00; Shampoo, blow-dry and a full brush out; popular
Full groom; 60.00; Bath, haircut and nail trim
Puppy intro; 25.00; A gentle first visit; new

# Extras
Nail trim; 12.00
Teeth cleaning; 15.00; With dog-safe toothpaste
De-shedding treatment; 20.00; Less hair on your sofa` },
      de: { about: 'Baden, Scheren und Krallenpflege für Hunde jeder Größe. Mit viel Ruhe, sanften Händen und Leckerlis inklusive.', offer: 'ein Hundebad gratis', menu: `# Pflege
Baden und Bürsten; 35,00; Shampoo, Föhnen und gründliches Ausbürsten; popular
Komplettpflege; 60,00; Baden, Scheren und Krallen schneiden
Welpen-Termin; 25,00; Ein sanfter erster Besuch; new

# Extras
Krallen schneiden; 12,00
Zahnpflege; 15,00; Mit hundefreundlicher Zahnpasta
Fellwechsel-Behandlung; 20,00; Weniger Haare auf dem Sofa` },
    },
  },
  {
    id: 'florists', label: 'Florist', icon: '💐', cardColor: '#2E7D32', look: { background: 'cream', headingStyle: 'serif' },
    page: { theme: 'aura', cover: 5, avatar: 1 }, sample: { en: 'Flora Flowers', de: 'Blumen Flora' },
    maxStamps: 6, services: true,
    text: {
      en: { about: 'Fresh seasonal flowers, bouquets tied by hand and arrangements for every occasion.', offer: 'a free bouquet', menu: `# Bouquets
Seasonal bouquet; 29.00; Hand-tied from this week's flowers; popular
Twelve red roses; 45.00; Classic and timeless
Small posy; 15.00; A little thank you

# Plants and occasions
Orchid in a pot; 32.00; White or pink
Table arrangement; 39.00; For dinners and parties; new
Gift wrapping; 3.00; Paper and ribbon` },
      de: { about: 'Frische Blumen der Saison, handgebundene Sträuße und Gestecke für jeden Anlass.', offer: 'einen Blumenstrauß gratis', menu: `# Sträuße
Saisonstrauß; 29,00; Handgebunden aus den Blumen der Woche; popular
Zwölf rote Rosen; 45,00; Klassisch und zeitlos
Kleiner Strauß; 15,00; Ein kleines Dankeschön

# Pflanzen und Anlässe
Orchidee im Topf; 32,00; Weiß oder rosa
Tischgesteck; 39,00; Für Feiern und Abendessen; new
Geschenkverpackung; 3,00; Papier und Schleife` },
    },
  },
  {
    id: 'hair-salons', label: 'Hair salon', icon: '💇', cardColor: '#111827', look: { background: 'white', headingStyle: 'sans' },
    page: { theme: 'night', cover: 1, avatar: 5 }, sample: { en: 'Cut & Co', de: 'Schnittwerk' },
    maxStamps: 6, services: true,
    text: {
      en: { about: 'Cuts, colour and styling by a friendly team. Walk in or book your next appointment with us.', offer: 'a free hair treatment', menu: `# Women
Cut and blow-dry; 48.00; Wash, cut and styling; popular
Colour; 65.00; Roots or full colour
Balayage; 120.00; Hand-painted highlights; new

# Men and kids
Men's cut; 28.00; Wash, cut and styling; popular
Beard trim; 15.00
Kids' cut; 18.00; Up to 12 years` },
      de: { about: 'Schnitt, Farbe und Styling von einem herzlichen Team. Komm spontan vorbei oder buch deinen nächsten Termin bei uns.', offer: 'eine Haarkur gratis', menu: `# Damen
Waschen, Schneiden, Föhnen; 48,00; Mit Styling; popular
Färben; 65,00; Ansatz oder komplett
Balayage; 120,00; Handgemalte Strähnen; new

# Herren und Kinder
Herrenhaarschnitt; 28,00; Waschen, Schneiden, Styling; popular
Bart trimmen; 15,00
Kinderhaarschnitt; 18,00; Bis 12 Jahre` },
    },
  },
  {
    id: 'ice-cream-shops', label: 'Ice cream shop', icon: '🍦', cardColor: '#E85D8C', look: { background: 'white', headingStyle: 'sans' },
    page: { theme: 'candy', cover: 1, avatar: 3 }, sample: { en: 'Sweet Scoops', de: 'Eisdiele Sonnenschein' },
    maxStamps: 8, services: false,
    text: {
      en: {
        about: 'Homemade ice cream in classic and seasonal flavours, made fresh every day. Cones, cups and sundaes.',
        offer: 'a free scoop',
        menu: `# Ice cream
One scoop; 1.80; In a cone or a cup; veg
Two scoops; 3.40; veg, popular
Pistachio; 2.20; Per scoop, made with Sicilian pistachios; veg, new

# Sundaes
Strawberry sundae; 6.90; Vanilla, fresh strawberries, cream; veg
Brownie sundae; 7.20; Chocolate ice cream, warm brownie, cream; veg`,
      },
      de: {
        about: 'Hausgemachtes Eis in klassischen und saisonalen Sorten, jeden Tag frisch. In der Waffel, im Becher oder als Eisbecher.',
        offer: 'eine Kugel Eis gratis',
        menu: `# Eis
Eine Kugel; 1,80; In der Waffel oder im Becher; veg
Zwei Kugeln; 3,40; veg, popular
Pistazie; 2,20; Pro Kugel, mit sizilianischen Pistazien; veg, new

# Eisbecher
Erdbeerbecher; 6,90; Vanilleeis, frische Erdbeeren, Sahne; veg
Spaghetti-Eis; 6,50; Der Klassiker; veg`,
      },
    },
  },
  {
    id: 'nail-studios', label: 'Nail studio', icon: '💅', cardColor: '#C2185B', look: { background: 'white', headingStyle: 'serif' },
    page: { theme: 'jelly', cover: 2, avatar: 1 }, sample: { en: 'Rosé Nail Studio', de: 'Nagelstudio Rosé' },
    maxStamps: 6, services: true,
    text: {
      en: { about: 'Manicures, pedicures, gel and nail art in a calm, spotless studio. Walk-ins welcome when a seat is free.', offer: 'free nail art', menu: `# Hands
Classic manicure; 25.00; Shaping, cuticle care and polish; popular
Gel manicure; 38.00; Lasts up to three weeks
Nail art; 5.00; Per nail, simple or detailed; new

# Feet
Classic pedicure; 35.00; Foot bath, shaping and polish
Gel pedicure; 45.00; popular` },
      de: { about: 'Maniküre, Pediküre, Gel und Nageldesign in einem ruhigen, gepflegten Studio. Ohne Termin willkommen, wenn ein Platz frei ist.', offer: 'ein Nageldesign gratis', menu: `# Hände
Klassische Maniküre; 25,00; Formen, Nagelhautpflege und Lack; popular
Gel-Maniküre; 38,00; Hält bis zu drei Wochen
Nageldesign; 5,00; Pro Nagel, schlicht oder aufwendig; new

# Füße
Klassische Pediküre; 35,00; Fußbad, Formen und Lack
Gel-Pediküre; 45,00; popular` },
    },
  },
  {
    id: 'pizzerias', label: 'Pizzeria', icon: '🍕', cardColor: '#C62828', look: { background: 'white', headingStyle: 'sans' },
    page: { theme: 'gingham', cover: 4, avatar: 6 }, sample: { en: 'Stone Oven Pizza', de: 'Pizzahaus am Markt' },
    maxStamps: 8, services: false,
    text: {
      en: {
        about: 'Stone-baked pizza with slow-proofed dough and Italian ingredients. Eat in, take away or order for delivery.',
        offer: 'a free pizza',
        menu: `# Pizza
Margherita; 9.50; Tomato, mozzarella, basil; veg, popular
Diavola; 11.90; Spicy salami, chilli; nonveg, hot
Funghi; 10.90; Mushrooms, garlic, parsley; veg

# Sides and drinks
Garlic bread; 4.50; veg
Tiramisu; 5.50; Homemade; veg, new
Lemonade; 3.20; vegan`,
      },
      de: {
        about: 'Pizza aus dem Steinofen mit lang gereiftem Teig und italienischen Zutaten. Zum Hieressen, zum Mitnehmen oder geliefert.',
        offer: 'eine Pizza gratis',
        menu: `# Pizza
Margherita; 9,50; Tomate, Mozzarella, Basilikum; veg, popular
Diavola; 11,90; Scharfe Salami, Chili; nonveg, hot
Funghi; 10,90; Champignons, Knoblauch, Petersilie; veg

# Beilagen und Getränke
Knoblauchbrot; 4,50; veg
Tiramisu; 5,50; Hausgemacht; veg, new
Limonade; 3,20; vegan`,
      },
    },
  },
  {
    id: 'restaurants', label: 'Restaurant', icon: '🍽️', cardColor: '#1F3A2E', look: { background: 'stone', headingStyle: 'serif' },
    page: { theme: 'editorial', cover: 6, avatar: 1 }, sample: { en: 'The Garden Table', de: 'Gasthaus zur Linde' },
    maxStamps: 6, services: false,
    text: {
      en: {
        about: 'Seasonal dishes cooked fresh from regional ingredients. Book a table or drop in for lunch.',
        offer: 'a free dessert',
        menu: `# Starters
Tomato soup; 6.50; With basil and croutons; vegan, popular
Burrata; 9.90; Cherry tomatoes, olive oil; veg

# Mains
Chicken schnitzel; 16.90; With potato salad; nonveg
Vegetable curry; 14.50; Coconut, rice, coriander; vegan, medium, new
Steak frites; 24.90; Rump steak, fries, herb butter; nonveg`,
      },
      de: {
        about: 'Saisonale Gerichte, frisch gekocht aus regionalen Zutaten. Reserviere einen Tisch oder komm zum Mittagessen vorbei.',
        offer: 'ein Dessert gratis',
        menu: `# Vorspeisen
Tomatensuppe; 6,50; Mit Basilikum und Croutons; vegan, popular
Burrata; 9,90; Kirschtomaten, Olivenöl; veg

# Hauptgerichte
Hähnchenschnitzel; 16,90; Mit Kartoffelsalat; nonveg
Gemüsecurry; 14,50; Kokos, Reis, Koriander; vegan, medium, new
Steak Frites; 24,90; Rumpsteak, Pommes, Kräuterbutter; nonveg`,
      },
    },
  },
  {
    id: 'snack-bars', label: 'Snack bar', icon: '🌯', cardColor: '#E65100', look: { background: 'white', headingStyle: 'sans' },
    page: { theme: 'sticker', cover: 2, avatar: 1 }, sample: { en: 'Corner Burger', de: 'Burger Eck' },
    maxStamps: 8, services: false,
    text: {
      en: {
        about: 'Fresh wraps, kebabs and fries, made to order and ready in minutes. Eat in or take away.',
        offer: 'a free meal',
        menu: `# Mains
Chicken wrap; 7.50; With salad and garlic sauce; nonveg, mild, popular
Falafel wrap; 6.90; Hummus, pickles, tahini; vegan
Kebab plate; 11.50; With rice, salad and bread; nonveg, halal

# Sides
Fries; 3.50; vegan
Halloumi fries; 5.90; With sweet chilli dip; veg, new
Ayran; 2.00; veg`,
      },
      de: {
        about: 'Frische Wraps, Döner und Pommes, frisch zubereitet und in wenigen Minuten fertig. Zum Hieressen oder zum Mitnehmen.',
        offer: 'ein Gericht gratis',
        menu: `# Hauptgerichte
Hähnchen-Wrap; 7,50; Mit Salat und Knoblauchsoße; nonveg, mild, popular
Falafel-Wrap; 6,90; Hummus, Gurke, Tahini; vegan
Dönerteller; 11,50; Mit Reis, Salat und Brot; nonveg, halal

# Beilagen
Pommes; 3,50; vegan
Halloumi-Pommes; 5,90; Mit Sweet-Chili-Dip; veg, new
Ayran; 2,00; veg`,
      },
    },
  },
];

const pick = (...ids: string[]) => OUTREACH_CATEGORIES.filter((c) => ids.includes(c.id));
/** The category picker's sections. */
export const DEMO_GROUPS: { name: string; categories: DemoCategory[] }[] = [
  { name: 'Restaurants and takeaways', categories: [...pick('restaurants', 'pizzerias', 'snack-bars'), ...RESTAURANT_KINDS] },
  { name: 'Cafés, sweets, drinks and delis', categories: [...pick('cafes', 'bakeries', 'ice-cream-shops'), ...CAFE_KINDS] },
  { name: 'Services and shops', categories: [...pick('hair-salons', 'nail-studios', 'florists', 'dog-groomers'), ...SERVICE_KINDS] },
];
export const DEMO_CATEGORIES: DemoCategory[] = DEMO_GROUPS.flatMap((g) => g.categories);

/**
 * The typed parts a category fills for this shop: the Google review link is a
 * the shop's own Google Maps link when there is one, else a Google Maps search
 * for it (needs its name); Facebook, TikTok and, for
 * food places, ordering and delivery are those sites' home pages.
 */
export function categoryFill(c: DemoCategory, lang: Lang, name: string, city: string | null, country: string, maps: string | null = null): DemoFill {
  const t = c.text[lang];
  const food = !c.services;
  const ca = country === 'CA';
  const where = [name.trim(), (city ?? '').trim()].filter(Boolean).join(' ');
  return {
    about: t.about,
    offer: t.offer,
    menu: t.menu,
    wifi: lang === 'de' ? { ssid: 'Gäste-WLAN', password: 'willkommen' } : { ssid: 'Guest-WiFi', password: 'welcome' },
    googleReview: maps || (name.trim() ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where)}` : ''),
    facebook: 'https://www.facebook.com',
    tiktok: 'https://www.tiktok.com',
    order: food ? (ca ? 'https://www.doordash.com/en-CA' : `https://wolt.com/${lang}/deu`) : '',
    delivery: food ? (ca ? 'https://www.ubereats.com/ca' : 'https://www.lieferando.de') : '',
  };
}

// ---- Stock story videos ------------------------------------------------------------------
// Short vertical videos per category, in Storage at demo-pages/library/<category>/<n>.mp4
// with a cover picture <n>.jpg. The ten first categories are from Mixkit (Stock Video Free
// License; sources in LICENSES.txt in the upload zip), the rest from Pexels (Pexels licence;
// sources in SOURCES-pexels.txt there). Both allow commercial use without credit.

/** Stories from the library have ids starting with this; they are never the demo's own files. */
export const LIBRARY_PREFIX = 'lib-';
/** Whether a header or profile photo is a stock video's picture. */
export const isLibraryUrl = (url: string) => url.includes('/demo-pages/library/');

/** Per category: [German label, English label, length in ms] for videos 1, 2, 3 and so on. */
const LIBRARY: Record<string, Array<[string, string, number]>> = {
  cafes: [['Latte Art', 'Latte art', 10000], ['Croissant', 'Croissant', 10000], ['Unser Café', 'Coffee shop', 10000], ['Kaffeebohnen', 'Coffee beans', 10000], ['Cappuccino', 'Cappuccino', 10000], ['Schokokuchen', 'Chocolate cake', 10000]],
  bakeries: [['Frisches Brot', 'Fresh loaf', 8867], ['Teig kneten', 'Kneading dough', 10000], ['Kekse', 'Cookies', 10000], ['Teig und Mehl', 'Dough and flour', 10000], ['Macarons', 'Macarons', 7600], ['Ab in den Ofen', 'Into the oven', 9467]],
  restaurants: [['Spaghetti', 'Spaghetti', 10000], ['Parmesan', 'Parmesan', 10000], ['Wein', 'Wine', 10000], ['Vom Grill', 'On the grill', 10000], ['Frischer Knoblauch', 'Fresh garlic', 10000], ['Unser Gastraum', 'Our dining room', 10000]],
  pizzerias: [['Frischer Teig', 'Fresh dough', 9000], ['Tomatensoße', 'Tomato sauce', 6167], ['Käse', 'Cheese', 10000], ['Ab in den Ofen', 'Into the oven', 9100], ['Anschneiden', 'Cutting', 10000], ['Ein Stück', 'A slice', 6133]],
  'snack-bars': [['Pommes', 'Fries', 10000], ['Burger', 'Burgers', 10000], ['Chicken Burger', 'Chicken burger', 10000], ['Pommes mit Ketchup', 'Fries and ketchup', 10000], ['Tacos', 'Tacos', 10000], ['Heiß serviert', 'Served hot', 10000]],
  'ice-cream-shops': [['Erdbeere', 'Strawberry', 10000], ['Karamell', 'Caramel', 10000], ['Süße Waffel', 'Sweet cone', 10000], ['Schokosoße', 'Chocolate sauce', 10000], ['Fürst Pückler', 'Neapolitan', 10000], ['Frische Waffeln', 'Fresh cones', 10000]],
  'hair-salons': [['Der Schnitt', 'The cut', 10000], ['Feinarbeit', 'Detail work', 10000], ['Finish', 'Finishing', 10000], ['Unser Werkzeug', 'Our tools', 7767], ['Scheren', 'Scissors', 10000], ['Styling', 'Styling', 10000]],
  'nail-studios': [['Rote Nägel', 'Red nails', 10000], ['Nageldesigns', 'Nail looks', 10000], ['Beauty', 'Beauty', 10000], ['Hautpflege', 'Skin care', 10000], ['Gesichtsmaske', 'Face mask', 10000], ['Entspannung', 'Relax', 10000]],
  florists: [['Rosen', 'Roses', 10000], ['Tulpen', 'Tulips', 10000], ['Unser Laden', 'Our shop', 9967], ['Gestecke', 'Arrangements', 10000], ['Sträuße', 'Bouquets', 10000], ['Hochzeiten', 'Weddings', 10000]],
  'dog-groomers': [['Pflege', 'Grooming', 10000], ['Verwöhnt', 'Pampered', 10000], ['Schnitt', 'Trim', 10000], ['Bürsten', 'Brushing', 10000], ['Gleich dran', 'Next up', 10000], ['Glücklicher Hund', 'Happy dog', 10000]],
  'indian-restaurants': [['Biryani', 'Biryani', 5700], ['Cremiges Curry', 'Creamy curry', 7933], ['Curry und Reis', 'Curry and rice', 6833], ['Gemüsecurry', 'Vegetable curry', 6933], ['Aus dem Tandoor', 'From the tandoor', 9367], ['Frische Gewürze', 'Fresh spices', 8700]],
  'italian-restaurants': [['Reife Tomaten', 'Ripe tomatoes', 5267]],
  'sushi-restaurants': [['Sushi-Platte', 'Sushi platter', 10000], ['Unsere Rolls', 'Our rolls', 10000], ['Lachs-Nigiri', 'Salmon nigiri', 10000], ['Von Hand gerollt', 'Rolled by hand', 10000], ['Edamame', 'Edamame', 10000]],
  'ramen-bars': [['Scharfe Ramen', 'Spicy ramen', 8333], ['Cremige Brühe', 'Creamy broth', 10000], ['Frisch geflämmt', 'Torched at the table', 10000]],
  'chinese-restaurants': [['Dim Sum', 'Dim sum', 10000], ['Gebratene Teigtaschen', 'Fried dumplings', 10000], ['Nudeln aus dem Wok', 'Wok noodles', 9533], ['Von Hand gefaltet', 'Folded by hand', 9833], ['Nudeln mit Chiliöl', 'Chilli oil noodles', 10000], ['Feuer im Wok', 'Wok on fire', 5167]],
  'thai-restaurants': [['Gegrilltes mit Reis', 'Grilled, with rice', 9533], ['Vom Straßengrill', 'Street grill', 5633]],
  'vietnamese-restaurants': [['Nudelsuppe', 'Noodle soup', 10000], ['Reisnudeln und Tofu', 'Rice noodles and tofu', 5900], ['Frühlingsrollen', 'Spring rolls', 7933], ['Vietnamesischer Kaffee', 'Vietnamese coffee', 10000]],
  'korean-restaurants': [['Alles auf den Tisch', 'The full table', 10000], ['Korean BBQ', 'Korean BBQ', 10000], ['Scharf angebraten', 'Spicy stir-fry', 9833]],
  'turkish-restaurants': [['Döner', 'Döner', 10000], ['Spieße vom Holzkohlegrill', 'Charcoal skewers', 10000], ['Süßes Kadayif', 'Sweet kadayif', 7733], ['Türkischer Tee', 'Turkish tea', 10000], ['Vom Drehspieß', 'From the spit', 10000]],
  'lebanese-restaurants': [['Hummus', 'Hummus', 10000], ['Falafel', 'Falafel', 7767], ['Shawarma', 'Shawarma', 7967], ['Frisches Fladenbrot', 'Fresh flatbread', 8000]],
  'french-bistros': [['Frische Kräuter', 'Fresh herbs', 7500]],
  'burger-restaurants': [['Unser Burger', 'Our burger', 6933]],
  'seafood-restaurants': [['Miesmuscheln', 'Mussels', 10000], ['Austern', 'Oysters', 10000], ['Fisch vom Grill', 'Grilled fish', 7667], ['Garnelen in Soße', 'Prawns in sauce', 7500], ['Lachs', 'Salmon', 6233]],
  'chicken-shops': [['Knuspriges Hähnchen', 'Crispy chicken', 5733]],
  'vegan-restaurants': [['Reife Avocado', 'Ripe avocado', 10000], ['Knusprig gebraten', 'Fried crisp', 10000]],
  'poke-bars': [['Unsere Bowls', 'Our bowls', 8467], ['Frisch gemischt', 'Freshly mixed', 8633]],
  'salad-bars': [['Bunter Salat', 'Garden salad', 8033], ['Caesar Salad', 'Caesar salad', 10000], ['Unser Dressing', 'Our dressing', 10000]],
  'modern-pastry-cafes': [['Törtchen', 'Petit gâteau', 5433], ['Dessertteller', 'Plated dessert', 8133], ['Erdbeertarte', 'Strawberry tart', 8733]],
  'croissant-cafes': [['Schoko-Croissant', 'Chocolate croissant', 8833]],
  'tea-shops': [['Frisch aufgegossen', 'Freshly poured', 10000], ['Kräuter und Blüten', 'Herbs and flowers', 8467], ['Teezeremonie', 'Tea ceremony', 10000], ['Afternoon Tea', 'Afternoon tea', 6500], ['Eistee mit Zitrone', 'Iced lemon tea', 9767]],
  'bubble-tea-shops': [['Bubble Tea', 'Bubble tea', 10000], ['Zum Mitnehmen', 'To go', 7800]],
  'matcha-bars': [['Matcha aufschlagen', 'Whisking matcha', 10000], ['Iced Matcha', 'Iced matcha', 8433], ['Feines Pulver', 'Fine powder', 8433], ['Matcha-Pancakes', 'Matcha pancakes', 10000]],
  'juice-bars': [['Frische Orangen', 'Fresh oranges', 9067], ['Saft auf Eis', 'Juice on ice', 8633], ['Frisch gepresst', 'Freshly pressed', 10000], ['Beeren-Smoothie', 'Berry smoothie', 10000], ['Smoothie Bowls', 'Smoothie bowls', 10000]],
  'cocktail-bars': [['Mit Blüte', 'With a flower', 7033], ['Gut geschüttelt', 'Well shaken', 8300], ['Martini', 'Martini', 5900], ['Frisch eingeschenkt', 'Fresh pour', 9000]],
  'fitness-studios': [['Yoga', 'Yoga', 10000], ['Krafttraining', 'Strength training', 10000], ['Pilates-Raum', 'Pilates room', 8433], ['Dehnen', 'Stretching', 10000]],
  'car-washes': [['Schaumwäsche', 'Foam wash', 10000], ['Handwäsche', 'Hand wash', 5833], ['Innenreinigung', 'Interior clean', 8333], ['Letzter Schliff', 'Finishing touches', 6567]],
};

/**
 * Kinds of shop that mix in (or only have) other kinds' videos, in story order: "restaurants-1"
 * is that category's first video. The rest show their own videos from above, in order.
 */
const SHARED: Record<string, string[]> = {
  'italian-restaurants': ['restaurants-1', 'restaurants-2', 'italian-restaurants-1', 'pizzerias-1', 'pizzerias-2', 'restaurants-3', 'restaurants-6'],
  'thai-restaurants': ['thai-restaurants-1', 'thai-restaurants-2', 'chinese-restaurants-6', 'seafood-restaurants-4', 'indian-restaurants-6', 'chinese-restaurants-3'],
  'korean-restaurants': ['korean-restaurants-1', 'korean-restaurants-2', 'korean-restaurants-3', 'chicken-shops-1', 'chinese-restaurants-2'],
  'mexican-restaurants': ['snack-bars-5', 'italian-restaurants-1', 'vegan-restaurants-1', 'chinese-restaurants-6', 'restaurants-6'],
  'greek-restaurants': ['seafood-restaurants-3', 'turkish-restaurants-5', 'salad-bars-1', 'lebanese-restaurants-4', 'restaurants-3', 'restaurants-6'],
  'turkish-restaurants': ['turkish-restaurants-2', 'turkish-restaurants-1', 'turkish-restaurants-5', 'lebanese-restaurants-4', 'turkish-restaurants-3', 'turkish-restaurants-4'],
  'lebanese-restaurants': ['lebanese-restaurants-1', 'lebanese-restaurants-2', 'lebanese-restaurants-3', 'lebanese-restaurants-4', 'turkish-restaurants-2', 'salad-bars-1'],
  'tapas-bars': ['seafood-restaurants-4', 'restaurants-3', 'seafood-restaurants-1', 'italian-restaurants-1', 'restaurants-6', 'restaurants-5'],
  'french-bistros': ['restaurants-6', 'seafood-restaurants-1', 'french-bistros-1', 'restaurants-3', 'bakeries-1', 'modern-pastry-cafes-2'],
  'german-restaurants': ['restaurants-6', 'restaurants-4', 'french-bistros-1', 'bakeries-1'],
  'burger-restaurants': ['snack-bars-2', 'snack-bars-3', 'burger-restaurants-1', 'snack-bars-1', 'snack-bars-4', 'restaurants-4'],
  steakhouses: ['restaurants-4', 'restaurants-6', 'korean-restaurants-2', 'restaurants-3', 'french-bistros-1'],
  'bbq-restaurants': ['restaurants-4', 'turkish-restaurants-2', 'korean-restaurants-2', 'snack-bars-2', 'snack-bars-1'],
  'chicken-shops': ['chicken-shops-1', 'snack-bars-3', 'snack-bars-1', 'snack-bars-4'],
  'sandwich-shops': ['bakeries-1', 'vegan-restaurants-1', 'lebanese-restaurants-2', 'cafes-5', 'cafes-4'],
  'brunch-cafes': ['juice-bars-5', 'modern-pastry-cafes-3', 'matcha-bars-4', 'vegan-restaurants-1', 'croissant-cafes-1', 'cafes-5', 'cafes-3'],
  'modern-pastry-cafes': ['modern-pastry-cafes-1', 'modern-pastry-cafes-2', 'modern-pastry-cafes-3', 'bakeries-5', 'cafes-6', 'cafes-1'],
  'croissant-cafes': ['cafes-2', 'croissant-cafes-1', 'cafes-1', 'cafes-3', 'cafes-5', 'bakeries-6'],
  'coffee-roasters': ['cafes-4', 'cafes-1', 'cafes-5', 'vietnamese-restaurants-4', 'cafes-3'],
  'donut-shops': ['bakeries-4', 'bakeries-3', 'cafes-5'],
  'cake-shops': ['cafes-6', 'modern-pastry-cafes-1', 'bakeries-5', 'modern-pastry-cafes-3', 'tea-shops-4', 'bakeries-3'],
  'crepe-waffle-shops': ['ice-cream-shops-4', 'ice-cream-shops-1', 'ice-cream-shops-2'],
  'frozen-yogurt-shops': ['ice-cream-shops-1', 'ice-cream-shops-2', 'juice-bars-5', 'ice-cream-shops-4'],
  'chocolate-shops': ['ice-cream-shops-4', 'cafes-6', 'croissant-cafes-1', 'bakeries-5'],
  delis: ['restaurants-2', 'restaurants-3', 'bakeries-1'],
  'wine-bars': ['restaurants-3', 'restaurants-6', 'restaurants-2'],
  pubs: ['snack-bars-2', 'snack-bars-1', 'restaurants-6'],
  barbershops: ['hair-salons-1', 'hair-salons-5', 'hair-salons-2', 'hair-salons-4', 'hair-salons-3'],
  spas: ['nail-studios-6', 'nail-studios-4', 'nail-studios-5'],
  'beauty-studios': ['nail-studios-3', 'nail-studios-5', 'nail-studios-4'],
  'pet-shops': ['dog-groomers-6', 'dog-groomers-5', 'dog-groomers-2'],
  'sushi-restaurants': ['sushi-restaurants-1', 'sushi-restaurants-2', 'sushi-restaurants-3', 'sushi-restaurants-4', 'sushi-restaurants-5', 'seafood-restaurants-2'],
  'ramen-bars': ['ramen-bars-1', 'ramen-bars-2', 'ramen-bars-3', 'chinese-restaurants-2', 'sushi-restaurants-5'],
  'vegan-restaurants': ['poke-bars-1', 'vegan-restaurants-1', 'lebanese-restaurants-1', 'vegan-restaurants-2', 'salad-bars-1', 'juice-bars-5'],
  'poke-bars': ['poke-bars-1', 'poke-bars-2', 'vegan-restaurants-1', 'seafood-restaurants-5', 'sushi-restaurants-5'],
  'salad-bars': ['salad-bars-1', 'salad-bars-2', 'salad-bars-3', 'seafood-restaurants-5', 'poke-bars-1', 'juice-bars-4'],
  'tea-shops': ['tea-shops-2', 'tea-shops-1', 'tea-shops-3', 'tea-shops-4', 'tea-shops-5', 'turkish-restaurants-4'],
  'bubble-tea-shops': ['tea-shops-5', 'bubble-tea-shops-2', 'bubble-tea-shops-1', 'matcha-bars-2', 'juice-bars-2'],
  'juice-bars': ['juice-bars-5', 'juice-bars-2', 'juice-bars-1', 'juice-bars-3', 'juice-bars-4'],
  'fitness-studios': ['fitness-studios-3', 'fitness-studios-1', 'fitness-studios-2', 'fitness-studios-4'],
};

/**
 * The menu items linked to each story, in the stories' order, by their English name. Guests tap
 * one in the story and it's in their order. Price-list kinds (service shops) have none.
 */
const STORY_ITEMS: Record<string, string[][]> = {
  pizzerias: [['Margherita'], ['Margherita', 'Diavola'], ['Margherita', 'Funghi'], ['Diavola', 'Garlic bread'], ['Funghi', 'Margherita'], ['Margherita', 'Lemonade']],
  restaurants: [['Tomato soup', 'Burrata'], ['Burrata'], ['Burrata', 'Steak frites'], ['Steak frites', 'Chicken schnitzel'], ['Tomato soup', 'Vegetable curry'], ['Chicken schnitzel', 'Steak frites']],
  'snack-bars': [['Fries', 'Halloumi fries'], ['Kebab plate', 'Fries'], ['Chicken wrap'], ['Fries', 'Ayran'], ['Chicken wrap', 'Falafel wrap'], ['Kebab plate', 'Ayran']],
  'indian-restaurants': [['Chicken biryani'], ['Butter chicken', 'Garlic naan'], ['Lamb rogan josh', 'Garlic naan'], ['Palak paneer', 'Chana masala'], ['Garlic naan'], ['Chana masala', 'Onion bhaji']],
  'italian-restaurants': [['Spaghetti carbonara', 'Cacio e pepe'], ['Cacio e pepe', 'Tagliatelle al ragù'], ['Bruschetta', 'Burrata'], ['Truffle ravioli', 'Tagliatelle al ragù'], ['Tagliatelle al ragù', 'Spaghetti carbonara'], ['House wine, 0.2 l'], ['Tiramisu', 'Panna cotta']],
  'sushi-restaurants': [['Sashimi mix', 'Salmon nigiri, 2 pieces', 'Tuna nigiri, 2 pieces'], ['Dragon roll', 'California roll'], ['Salmon nigiri, 2 pieces'], ['Avocado maki', 'California roll'], ['Edamame'], ['Sashimi mix', 'Miso soup']],
  'ramen-bars': [['Spicy miso ramen', 'Extra soft egg'], ['Tonkotsu ramen', 'Extra soft egg'], ['Shoyu chicken ramen', 'Tonkotsu ramen'], ['Pork gyoza, 5 pieces'], ['Karaage', 'Yuzu lemonade']],
  'chinese-restaurants': [['Steamed prawn dumplings', 'Pork buns'], ['Steamed prawn dumplings', 'Spring rolls'], ['Beef chow mein'], ['Pork buns', 'Steamed prawn dumplings'], ['Mapo tofu', 'Jasmine tea'], ['Kung pao chicken', 'Egg fried rice']],
  'thai-restaurants': [['Massaman beef'], ['Chicken satay'], ['Tofu with cashews', 'Green curry with chicken'], ['Pad thai with prawns'], ['Green curry with chicken', 'Tom kha soup'], ['Pad thai with prawns', 'Thai iced tea']],
  'vietnamese-restaurants': [['Beef pho', 'Tofu pho'], ['Bun bo nam bo', 'Tofu pho'], ['Crispy spring rolls', 'Summer rolls with prawns'], ['Vietnamese iced coffee']],
  'korean-restaurants': [['Beef bibimbap', 'Kimchi', 'Japchae'], ['Bulgogi'], ['Kimchi stew', 'Tteokbokki'], ['Korean fried chicken'], ['Mandu, 5 pieces']],
  'mexican-restaurants': [['Tacos al pastor', 'Fish tacos', 'Mushroom tacos'], ['Nachos with guacamole'], ['Nachos with guacamole', 'Beef burrito'], ['Beef burrito', 'Cheese quesadilla'], ['Margarita', 'Churros']],
  'greek-restaurants': [['Lamb chops', 'Greek salad'], ['Gyros plate'], ['Greek salad'], ['Tzatziki with pita'], ['Grilled halloumi', 'Stuffed vine leaves'], ['Moussaka', 'Baklava']],
  'turkish-restaurants': [['Adana kebab', 'Chicken shish'], ['Iskender'], ['Iskender'], ['Pide with sucuk', 'Spinach and feta pide'], ['Künefe'], ['Turkish tea']],
  'lebanese-restaurants': [['Hummus', 'Baba ghanoush'], ['Falafel, 6 pieces'], ['Chicken shawarma plate'], ["Manakish with za'atar"], ['Mixed grill'], ['Tabbouleh', 'Mint lemonade']],
  'tapas-bars': [['Garlic prawns'], ['Sangria, 0.3 l', 'Red vermouth'], ['Seafood paella for two'], ['Patatas bravas', 'Tortilla española'], ['Ibérico ham', 'Ham croquettes'], ['Garlic prawns', 'Padrón peppers']],
  'french-bistros': [['Boeuf bourguignon', 'Crème brûlée'], ['Moules marinières'], ['Snails with garlic butter', 'Ratatouille'], ['Steak frites', 'Boeuf bourguignon'], ['French onion soup'], ['Tarte tatin', 'Crème brûlée']],
  'german-restaurants': [['Pork schnitzel', 'Draught lager, 0.5 l'], ['Bratwurst with sauerkraut', 'Roast pork'], ['Cheese spaetzle', 'Pancake soup'], ['Pretzel with Obatzda']],
  'burger-restaurants': [['Classic cheeseburger', 'Double smash'], ['Crispy chicken burger'], ['Crispy chicken burger', 'Plant burger'], ['Fries', 'Loaded cheese fries'], ['Fries', 'Vanilla milkshake'], ['Double smash', 'Classic cheeseburger']],
  steakhouses: [['Ribeye, 300 g', 'Rump steak, 250 g'], ['Tomahawk for two', 'Beef tartare'], ['Fillet, 200 g', 'Peppercorn sauce'], ['Ribeye, 300 g', 'Creamed spinach'], ['Peppercorn sauce', 'Truffle fries']],
  'bbq-restaurants': [['Beef brisket', 'Baby back ribs'], ['Smoked chicken'], ['Baby back ribs', 'Beef brisket'], ['Pulled pork bun', 'Smoked jackfruit bun'], ['Mac and cheese', 'Coleslaw']],
  'seafood-restaurants': [['Mussels in white wine'], ['Oysters, 6 pieces'], ['Grilled sea bass'], ['Prawn cocktail'], ['Fish soup', 'Green salad']],
  'chicken-shops': [['Bucket for two', 'Tenders, 4 pieces'], ['Buttermilk burger', 'Nashville hot burger'], ['Seasoned fries'], ['Seasoned fries', 'Garlic dip']],
  'vegan-restaurants': [['Buddha bowl'], ['Buddha bowl', 'Black bean burger'], ['Buddha bowl'], ['Peanut tofu bowl'], ['Roasted beet salad'], ['Raw cheesecake', 'Ginger shot']],
  'poke-bars': [['Salmon classic', 'Crispy tofu'], ['Teriyaki chicken', 'Crispy tofu'], ['Extra avocado'], ['Salmon classic'], ['Wakame salad', 'Homemade iced tea']],
  'salad-bars': [['Greek feta'], ['Chicken Caesar'], ['Roasted pumpkin', 'Greek feta'], ['Chicken and quinoa'], ['Falafel and hummus', 'Chicken and quinoa'], ['Green juice', 'Energy ball']],
  'sandwich-shops': [['Club sandwich', 'Pastrami on rye'], ['Avocado and egg bagel'], ['Hummus bagel'], ['Filter coffee'], ['Filter coffee']],
  'brunch-cafes': [['Granola bowl'], ['French toast', 'Blueberry pancakes'], ['Blueberry pancakes'], ['Avocado toast with egg'], ['French toast', 'Flat white'], ['Flat white'], ['Eggs Benedict', 'Fresh orange juice']],
  bakeries: [['Sourdough loaf'], ['Sourdough loaf', 'Seeded roll'], ['Cappuccino'], ['Butter pretzel', 'Seeded roll'], ['Cappuccino', 'Apple strudel'], ['Croissant', 'Sourdough loaf']],
  cafes: [['Cappuccino', 'Flat white'], ['Avocado toast', 'Cappuccino'], ['Chai latte', 'Banana bread'], ['Flat white'], ['Cappuccino'], ['Cheesecake', 'Banana bread']],
  'ice-cream-shops': [['Strawberry sundae', 'One scoop'], ['Two scoops', 'Pistachio'], ['One scoop'], ['Brownie sundae'], ['Two scoops'], ['One scoop', 'Two scoops']],
  'modern-pastry-cafes': [['Raspberry mirror mousse'], ['Salted caramel éclair'], ['Yuzu tart', 'Iced strawberry latte'], ['Matcha roll cake', 'Pistachio cube croissant'], ['Salted caramel éclair', 'Einspänner'], ['Flat white']],
  'croissant-cafes': [['Butter croissant'], ['Pain au chocolat', 'Almond croissant'], ['Café au lait', 'Cappuccino'], ['French breakfast'], ['Cappuccino'], ['Butter croissant', 'Ham and cheese croissant']],
  'coffee-roasters': [['House espresso, 250 g', 'Ethiopia filter, 250 g'], ['Flat white'], ['Cortado', 'Flat white'], ['V60 pour-over', 'Cold brew'], ['Tasting flight', 'Espresso']],
  'tea-shops': [['Fresh mint tea', 'House blend, 100 g'], ['Earl Grey', 'Darjeeling first flush'], ['Sencha'], ['Afternoon tea for two', 'Scone with clotted cream'], ['Lemon cake', 'Darjeeling first flush'], ['Masala chai']],
  'bubble-tea-shops': [['Peach oolong', 'Passion fruit tea'], ['Taro milk tea', 'Cheese foam'], ['Classic milk tea', 'Brown sugar boba', 'Tapioca pearls'], ['Matcha latte with pearls'], ['Mango green tea']],
  'matcha-bars': [['Usucha', 'Matcha latte'], ['Matcha latte', 'Iced strawberry matcha'], ['Usucha'], ['Matcha tiramisu', 'Matcha cookie']],
  'juice-bars': [['Açaí bowl'], ['Carrot, apple, ginger'], ['Orange'], ['Orange', 'Mango sunrise'], ['Berry blast']],
  'donut-shops': [['Classic glazed', 'Cinnamon sugar'], ['Lotus biscuit', 'Chocolate sprinkles'], ['Filter coffee', 'Hot chocolate']],
  'cake-shops': [['Chocolate fudge', 'Slice of the day'], ['Red velvet'], ['Slice of the day', 'Cappuccino'], ['Birthday cake', 'Slice of the day'], ['Pot of tea', 'Slice of the day'], ['Vanilla bean', 'Lemon and blueberry']],
  'crepe-waffle-shops': [['Chocolate hazelnut and banana'], ['Strawberries and cream'], ['Waffle with ice cream', 'Belgian waffle']],
  'frozen-yogurt-shops': [['Berry dream', 'Small, 1 topping'], ['Medium, 3 toppings', 'Cookie crunch'], ['Tropical', 'Yogurt smoothie'], ['Large, 5 toppings']],
  'chocolate-shops': [['Hot chocolate', 'Dark 72%, Peru'], ['Dark 72%, Peru', 'Milk with hazelnuts'], ['Hot chocolate'], ['Box of 9', 'Praline, single']],
  delis: [['Alpine cheese, 100 g', 'Cheese board for two'], ['Mixed board', 'Marinated olives, 100 g'], ['Ham and brie baguette']],
  'wine-bars': [['Wine flight', 'Pinot noir, Baden', 'Riesling, Mosel'], ['Burrata with peach', 'Beef carpaccio'], ['Cheese board']],
  'cocktail-bars': [['Velvet Hour', 'Garden spritz'], ['Whisky sour', 'Negroni'], ['Espresso martini'], ['Espresso martini', 'Smoked old fashioned']],
  pubs: [['Pub burger', 'House lager'], ['Chilli cheese fries', 'Fish and chips'], ['Pale ale', 'Mushroom pie']],
};

/** The menu item names linked to each story, in the page's language (same place in both menus). */
function storyItems(categoryId: string, lang: Lang): string[][] {
  const text = DEMO_CATEGORIES.find((c) => c.id === categoryId)?.text;
  const linked = STORY_ITEMS[categoryId];
  if (!text || !linked) return [];
  const names = (l: Lang) => parseMenuText(text[l].menu).menu.flatMap((c) => c.items.map((i) => i.name));
  const [en, own] = [names('en'), names(lang)];
  return linked.map((items) => items.map((n) => own[en.indexOf(n)]));
}

/** The category's stock videos as stories; url turns a Storage path into its web address. */
export function libraryStories(categoryId: string, lang: Lang, url: (path: string) => string): DemoStory[] {
  const items = storyItems(categoryId, lang);
  const videos = SHARED[categoryId] ?? LIBRARY[categoryId]?.map((_, i) => `${categoryId}-${i + 1}`) ?? [];
  return videos.map((v, i) => {
    const [category, n] = [v.slice(0, -2), Number(v.slice(-1))];
    const [de, en, ms] = LIBRARY[category][n - 1];
    return {
      id: `${LIBRARY_PREFIX}${v}`,
      kind: 'video',
      mediaUrl: url(`library/${category}/${n}.mp4`),
      posterUrl: url(`library/${category}/${n}.jpg`),
      label: lang === 'de' ? de : en,
      durationMs: ms,
      hasSound: false,
      dishes: items[i] ?? [],
    };
  });
}

/** A library story's label in the other language (null for the demo's own stories). */
export function libraryLabel(storyId: string, lang: Lang): string | null {
  const m = new RegExp(`^${LIBRARY_PREFIX}(.+)-(\\d)$`).exec(storyId);
  const row = m ? LIBRARY[m[1]]?.[Number(m[2]) - 1] : undefined;
  return row ? (lang === 'de' ? row[0] : row[1]) : null;
}
