import { useTranslation } from 'react-i18next';
import { ArrowRight } from 'lucide-react';
import { SiteShell, BOOK_DEMO_URL } from './SiteShell';
import { GoogleOneTap } from '../components/GoogleOneTap';
import { LockScreen } from './LockScreen';
import { PRODUCTS } from './products';
import { PaperVsPhone } from './PaperVsPhone';
import { tryDemoLink } from './TryDemoPage';

/**
 * "Our products" pages at /products/<slug>. English is in the defaults here, German in locales/de.ts
 * under `products`.
 *
 * The pictures in public/products/{en,de} are the real dashboard and guest screens, filled with a
 * sample café. Take them again when those screens change a lot.
 */

/** A picture beside a row: a piece of the dashboard, one or two phones, or the Business page looks. */
type Shot = { panel: string } | { phones: string[] } | { looks: string[] };

interface Row { h: string; p: string; ticks: string[]; shot: Shot }

interface Product {
  h1: string;
  sub: string;
  /** The dashboard screen, and what the customer sees on top of it (a picture, or the drawn lock screen). Stamp cards: paper card against phone. */
  hero: { screen: string; over?: string; kind: 'phone' | 'lock' } | 'paper-vs-phone';
  rows: Row[];
  /** What is free and what is Pro. */
  plan: string;
  link?: { href: string; label: string };
}

const PAGES: Record<string, Product> = {
  stamps: {
    h1: 'Paper cards get lost. This one won’t.',
    sub: 'Swap the punch card for one that lives in your customer’s phone and tells you who came back.',
    hero: 'paper-vs-phone',
    rows: [
      { h: 'Customers join in seconds', p: 'They scan your QR code, sign up with Google or their email, and add the card. There is no app to download.',
        ticks: ['Works on iPhone and Android', 'One QR code for the counter, the table or the window', 'Lost phone? They can get their card back'], shot: { phones: ['join'] } },
      { h: 'Give a stamp with one scan', p: 'Scan the customer’s card with the phone or tablet you already have. The card in their wallet updates by itself.',
        ticks: ['No extra hardware', 'Or let guests stamp themselves with a code on your counter', 'A daily limit per customer stops fake stamps'], shot: { panel: 'stamp' } },
      { h: 'Know your regulars by name', p: 'Every member is in one list, with their stamps, their rewards and when they joined.',
        ticks: ['See who has a reward ready', 'Find the customers who stopped coming', 'Download your list as a file'], shot: { phones: ['customers-phone'] } },
    ],
    plan: 'Free for your first 50 customers. Your own colours and logo, daily limits, customer filters and downloads are part of Pro.',
    link: { href: '/wallet-guide', label: 'How to add a card to your wallet' },
  },
  campaigns: {
    h1: 'Bring customers back with one message',
    sub: 'Write a short message and it shows up on your customers’ lock screen, sent from their stamp card. No email list and no ad budget.',
    hero: { screen: 'campaigns', kind: 'lock' },
    rows: [
      { h: 'Written and sent in a minute', p: 'Type up to 100 characters, choose who gets it, and send it now or at the time you want.',
        ticks: ['Send to everyone or to one group', 'Plan it for a quiet afternoon', 'See how many people it will reach before you send'], shot: { panel: 'campaign-edit' } },
      { h: 'Messages that send themselves', p: 'Switch one on, and each customer gets it once, at the right moment.',
        ticks: ['When someone hasn’t visited for a while', 'When only one stamp is missing', 'When a reward is ready'], shot: { panel: 'campaign-auto' } },
      { h: 'See who came back', p: 'Every message you sent stays in your list with its result, so you know which ones are worth sending again.',
        ticks: ['How many customers it was sent to', 'How many came back within 7 days'], shot: { panel: 'campaign-report' } },
    ],
    plan: 'Campaigns are included on every plan, also on Free. They reach customers who have your card in Apple Wallet and agreed to receive marketing.',
  },
  page: {
    h1: 'Your whole shop behind one QR code',
    sub: 'Menu, stamp card, Wi-Fi, reviews and feedback on one page that opens as soon as a guest scans. It looks like your shop, not like a form.',
    hero: { screen: 'page-look', over: 'page', kind: 'phone' },
    rows: [
      { h: 'Pick a look that fits your shop', p: 'Start from one of 73 ready-made looks, then add your own photos and colours.',
        ticks: ['Looks for cafés, restaurants, salons, gyms and more', 'Change it whenever you like, the QR code stays the same'],
        shot: { looks: ['bold', 'gelato', 'riso', 'salon', 'napoli', 'greenhouse', 'arcade', 'editorial', 'pawprint'] } },
      { h: 'Switch on what guests need', p: 'Every button has a switch. Turn on the ones you want and watch the page change beside it.',
        ticks: ['Wi-Fi password with one tap', 'A button to your Google reviews', 'Stories, a small game and your social links'], shot: { panel: 'page-buttons' } },
      { h: 'Hear it before Google does', p: 'Guests can leave stars and a private message. Only you can read it.',
        ticks: ['Anonymous for the guest', 'See which table it came from'], shot: { panel: 'page-feedback' } },
    ],
    plan: 'The page, QR code, menu, Wi-Fi, feedback, game and photos are free. All 73 looks, your own colours, the Google review button, links and stories are part of Pro.',
    link: { href: '/demo/cafe', label: 'Open a sample page' },
  },
  deals: {
    h1: 'Let new customers find your offers',
    sub: 'Put a deal online in two minutes. It shows on the Stampfix deals page, where people look for offers in their city.',
    hero: { screen: 'deals-mine', over: 'deals-phone', kind: 'phone' },
    rows: [
      { h: 'You decide what, when and for how long', p: 'Answer a few short questions, then check the finished deal before it goes online.',
        ticks: ['Percent off, money off, a free item or 2 for 1', 'Only on some days or hours, like a happy hour', 'It ends by itself on the date you set'], shot: { panel: 'deals-form' } },
      { h: 'Shown to people nearby', p: 'Anyone can open the deals page, also people who have never heard of your shop.',
        ticks: ['They search by city and kind of business', 'No account needed to look'], shot: { panel: 'deals-public' } },
      { h: 'Easy to use at the counter', p: 'Guests open the deal on their phone and show it when they pay.',
        ticks: ['Add a promo code if you want one', 'All the conditions in one place'], shot: { phones: ['deal-open'] } },
    ],
    plan: 'Deals are included on every plan, also on Free.',
    link: { href: '/deals', label: 'See the live deals' },
  },
  insights: {
    h1: 'See what brings people back',
    sub: 'Visits, rewards, orders and feedback in one place, in plain numbers you can read between two customers.',
    hero: { screen: 'insights', over: 'insights-phone', kind: 'phone' },
    rows: [
      { h: 'Is it worth it? Look here first', p: 'See how many customers are new, how many came back and how many rewards you gave.',
        ticks: ['This week, this month or this year', 'Your best day and your best time'], shot: { phones: ['results-phone'] } },
      { h: 'Know your busy days', p: 'See how your loyalty card grows, and when people collect stamps.',
        ticks: ['New members, stamps and rewards', 'Compared with the period before'], shot: { panel: 'ins-loyalty' } },
      { h: 'What sells, and when', p: 'If guests order at the table, you see your orders and sales here too.',
        ticks: ['Your most ordered items', 'Visits to your Business page and what people tap'], shot: { panel: 'ins-orders' } },
    ],
    plan: 'Your results and the activity list are included on every plan. The full insights overview is part of Pro.',
  },
  ordering: {
    h1: 'Guests order, you serve',
    sub: 'Guests scan the code on the table, choose from your menu and send the order. It appears on your screen straight away.',
    hero: { screen: 'orders', over: 'order-list', kind: 'phone' },
    rows: [
      { h: 'Simple for your guests', p: 'They pick, check and send. After that they can follow the order on their phone.',
        ticks: ['No app and no account', 'Notes for the kitchen', 'Guests pay at the counter, as they do now'], shot: { phones: ['order-cart', 'order-status'] } },
      { h: 'A menu you can change in seconds', p: 'Send us the menu you already have and we type it in, or add items yourself. Sold out? Switch the item off.',
        ticks: ['Categories, prices and descriptions', 'Coupons for your guests'], shot: { panel: 'menu' } },
      { h: 'Print a code for every table', p: 'With a code per table, the table number is already on the order. One code for the whole shop works too.',
        ticks: ['Number your tables or give them names', 'Print all the codes at once'], shot: { panel: 'tables' } },
    ],
    plan: 'Table ordering is included on every plan, also on Free. Stampfix takes no payment and no commission on orders.',
    link: { href: '/use-cases', label: 'See how other shops use it' },
  },
};

export function ProductPage({ slug }: { slug: string }) {
  const { t, i18n } = useTranslation();
  const product = PRODUCTS.find((p) => p.slug === slug)!;
  const page = PAGES[product.key];
  const k = (key: string, en: string) => t(`products.${product.key}.${key}`, { defaultValue: en });
  const img = (name: string) => `/products/${i18n.language.startsWith('de') ? 'de' : 'en'}/${name}.webp`;
  const name = k('name', product.name);
  const { hero } = page;
  const versus = hero === 'paper-vs-phone';

  return (
    <SiteShell active="/products">
      <GoogleOneTap />
      <header className="band cream pp-hero">
        <div className="wrap center">
          {!versus && <span className="eyebrow"><product.icon size={16} aria-hidden="true" />{name}</span>}
          <h1 className="display h1">{k('h1', page.h1)}</h1>
          <p className="lead mt">{k('sub', page.sub)}</p>
          <div className="btns mt">
            <a className="btn b-ink" href="/?signup=1">{t('hero.startFree', { defaultValue: 'Launch your store for free' })}</a>
            {versus && <a className="btn b-lime" {...tryDemoLink('cafe')}>{t('site.home.tryDemo', { defaultValue: 'Try the live demo' })}</a>}
            <a className={`btn ${versus ? 'b-blue' : 'b-line'}`} href={BOOK_DEMO_URL} target="_blank" rel="noopener noreferrer">{t('hero.bookDemo', { defaultValue: 'Book a demo' })}</a>
          </div>
          {versus ? <PaperVsPhone /> : <>
            <div className="pp-stage">
              <div className="pp-screen"><i /><i /><i /><img src={img(hero.screen)} width={1700} height={1062} alt={t('products.altScreen', { defaultValue: '{{name}} in the Stampfix dashboard', name })} /></div>
              {hero.over
                ? <div className={`pp-over ${hero.kind}`}><img src={img(hero.over)} alt={t('products.altPhone', { defaultValue: '{{name}} on a customer’s phone', name })} /></div>
                : <div className={`pp-over ${hero.kind}`} role="img" aria-label={t('products.altPhone', { defaultValue: '{{name}} on a customer’s phone', name })}><LockScreen /></div>}
            </div>
            <p className="pp-note">{t('products.note', { defaultValue: 'Real Stampfix screens, shown with a sample café.' })}</p>
          </>}
        </div>
      </header>

      <section className="band cream pad">
        <div className="wrap pp-rows">
          {page.rows.map((r, i) => {
            const h = k(`r${i}h`, r.h);
            return (
              <div key={i} className="split pp-row">
                <div>
                  <h2 className="display h2">{h}</h2>
                  <p className="lead mt-s">{k(`r${i}p`, r.p)}</p>
                  <ul className="ticks mt">{r.ticks.map((x, j) => <li key={j}>{k(`r${i}t${j}`, x)}</li>)}</ul>
                </div>
                {'panel' in r.shot && <div className="pp-panel"><img src={img(r.shot.panel)} loading="lazy" alt={h} /></div>}
                {'phones' in r.shot && <div className="pp-panel pp-phones">{r.shot.phones.map((p) => <span key={p} className="phone"><img src={img(p)} loading="lazy" alt={h} /></span>)}</div>}
                {'looks' in r.shot && <div className="pp-panel pp-looks">{r.shot.looks.map((l) => <img key={l} src={`/looks/${l}.webp`} loading="lazy" alt="" />)}</div>}
              </div>
            );
          })}
        </div>
      </section>

      <section className="band cream">
        <div className="wrap">
          <div className="pp-plan">
            <div>
              <h2 className="h4">{t('products.planTitle', { defaultValue: 'What does it cost?' })}</h2>
              <p className="mt-s">{k('plan', page.plan)}</p>
            </div>
            <div className="btns">
              <a className="btn b-ink" href="/pricing">{t('products.seePricing', { defaultValue: 'See pricing' })}</a>
              {page.link && <a className="btn b-line" href={page.link.href}>{k('link', page.link.label)}</a>}
            </div>
          </div>
        </div>
      </section>

      <section className="band cream pad">
        <div className="wrap">
          <h2 className="display h3">{t('products.more', { defaultValue: 'More from Stampfix' })}</h2>
          <div className="pp-more mt-l">
            {PRODUCTS.filter((p) => p !== product).map((p) => (
              <a key={p.slug} href={`/products/${p.slug}`}>
                <p.icon size={22} aria-hidden="true" />
                <b>{t(`products.${p.key}.name`, { defaultValue: p.name })}</b>
                <span>{t(`products.${p.key}.line`, { defaultValue: p.line })}</span>
                <ArrowRight className="go" size={18} aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
