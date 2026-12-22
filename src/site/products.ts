import { BarChart3, Megaphone, Smartphone, Stamp, Tag, UtensilsCrossed, type LucideIcon } from 'lucide-react';

/** The product pages at /products/<slug>, in the order the header, the footer and the pages list them.
 *  What each page says is in ProductPage. German is in locales/de.ts under `products`. */
export const PRODUCTS: { slug: string; key: string; icon: LucideIcon; name: string; line: string }[] = [
  { slug: 'stamp-cards', key: 'stamps', icon: Stamp, name: 'Stamp cards', line: 'A loyalty card in Apple and Google Wallet' },
  { slug: 'campaigns', key: 'campaigns', icon: Megaphone, name: 'Campaigns', line: 'Messages on your customers’ lock screen' },
  { slug: 'business-page', key: 'page', icon: Smartphone, name: 'Business page', line: 'Everything about your shop behind one QR code' },
  { slug: 'deals', key: 'deals', icon: Tag, name: 'Deals', line: 'Offers that new customers can find' },
  { slug: 'insights', key: 'insights', icon: BarChart3, name: 'Insights', line: 'See who comes back, and what it brings you' },
  { slug: 'table-ordering', key: 'ordering', icon: UtensilsCrossed, name: 'Table ordering', line: 'Guests order from their own phone' },
];
