import { MarketingLayout, Eyebrow, StartButton, GradientBanner } from './MarketingLayout';
import {
  Check, Smartphone, Zap, Globe, BarChart3, Palette, Building2, Users, Wallet,
  FileDown, Gauge, Link2, MapPin, BellRing, ShieldCheck, Printer, LifeBuoy, Sparkles, TrendingUp,
  QrCode, RefreshCw, UtensilsCrossed, Ticket, Star, MessageSquare, Play, Coins, BadgePercent,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { proMonthly, proYearly, YEARLY_ENABLED, type BillingInterval, type MerchantCountry } from '../../lib/pricing';
import { BillingToggle } from '../BillingToggle';
import { PlanCompare } from './PlanCompare';
import { PopNumber, SwapText, useTilt } from '../../lib/motion';

const FREE = [
  'Up to 50 customer cards',
  '1 location',
  'Apple Wallet & Google Wallet passes',
  'Your phone or tablet as the scanner',
  'Stamps, rewards & a QR signup poster',
  'Your business page with one QR code',
  'QR ordering with your menu or price list',
  'Your deals on the Stampfix deals page',
];

const PRO = [
  'Unlimited customer cards',
  'Unlimited locations',
  'Custom card branding + live preview',
  'Analytics per location and per offer',
  'Staff PINs, activity & permissions',
  'Custom links on your cards',
  'CSV export',
  'Per-customer stamp limits',
  'Custom-branded posters (3 sizes)',
  'Customer segments & animated stamps',
  'Your own page colours, stories and Google review button',
];

/**
 * Each Pro capability with a plain-language reason it matters to a small
 * business — framed around getting customers back and marketing, not features.
 * Icons use the wallet-card palette and animate continuously.
 */
export const BENEFITS = [
  { icon: Smartphone,  c: '#75FBFD', fg: '#1A1A1A', anim: 'pf-fl', title: 'Your phone is the scanner', body: 'Start today with the device already in your pocket. No hardware to buy, install or maintain, so the money stays in your business.' },
  { icon: Zap,         c: '#EA3323', fg: '#FFFFFF', anim: 'pf-pu', title: 'Live in a minute or two', body: 'No setup fees, no onboarding calls. Design your card and start stamping before your next customer walks in.' },
  { icon: Globe,       c: '#510AF5', fg: '#FCFF54', anim: 'pf-sp', title: 'No app to download', body: 'Kill the biggest reason loyalty programs fail. Customers add the pass to the wallet they already use. No install, no signup, no friction at the counter.' },
  { icon: BarChart3,   c: '#F7CE46', fg: '#1A1A1A', anim: 'pf-fl', title: 'Analytics that guide you', body: 'See which location and which offer actually brings people back, so you double down on what works and stop guessing.' },
  { icon: Palette,     c: '#EA33B6', fg: '#FFFFFF', anim: 'pf-wg', title: 'Your brand, your card', body: 'Match your colours and logo. Every time a customer opens their wallet, your brand is right there. It’s free advertising in their pocket.' },
  { icon: Building2,   c: '#1132F5', fg: '#FFFFFF', anim: 'pf-fl', title: 'One offer, every branch', body: 'Launch a promotion across all your shops at once. Campaigns go out in seconds, not shop by shop.' },
  { icon: Users,       c: '#F0A479', fg: '#1A1A1A', anim: 'pf-pu', title: 'Staff you can trust', body: 'Every stamp is tied to a team member, so you catch mistakes and abuse early and decide who sees your numbers.' },
  { icon: Wallet,      c: '#75FBE2', fg: '#1A1A1A', anim: 'pf-fl', title: 'Apple & Google Wallet', body: 'The pass lives beside their payment cards and boarding passes. Always carried, never lost, always one swipe away.' },
  { icon: FileDown,    c: '#ABC2C2', fg: '#1A1A1A', anim: 'pf-bo', title: 'Export your data anytime', body: 'Your customer list is yours. Export to CSV for email marketing, bookkeeping, or deeper analysis in your own tools.' },
  { icon: Gauge,       c: '#EA3323', fg: '#FFFFFF', anim: 'pf-wg', title: 'Stamp limits per customer', body: 'Protect your margins. Cap daily stamps so a visit earns a stamp, not a fully padded card.' },
  { icon: Link2,       c: '#75FBFD', fg: '#1A1A1A', anim: 'pf-sp', title: 'Links on the card', body: 'Turn the pass into a marketing channel: add Instagram, delivery, and your website, one tap from the customer’s wallet.' },
  { icon: MapPin,      c: '#510AF5', fg: '#FFFFFF', anim: 'pf-fl', title: 'Multi-location ready', body: 'Add branches as you grow, each tracked on its own, so you always know which shop is performing.' },
  { icon: BellRing,    c: '#F7CE46', fg: '#1A1A1A', anim: 'pf-wg', title: 'Geo reminders', body: 'Customers get a lock-screen nudge when they’re nearby, which brings in foot traffic from people who already carry your card.' },
  { icon: ShieldCheck, c: '#111318', fg: '#FFFFFF', anim: 'pf-pu', title: 'GDPR handled for you', body: 'Consent and deletion flows are built in, so you stay compliant and keep customer trust without the legal headache.' },
  { icon: Printer,     c: '#EA33B6', fg: '#FFFFFF', anim: 'pf-fl', title: 'Print-ready posters', body: 'Counter cards, A5, and A4, ready to print. Everything you need to turn walk-ins into signups, no designer required.' },
  { icon: LifeBuoy,    c: '#1132F5', fg: '#FFFFFF', anim: 'pf-sp', title: 'Help in your dashboard', body: 'Reach us straight from the app, so a question never slows down your service.' },
  { icon: Sparkles,    c: '#F0A479', fg: '#1A1A1A', anim: 'pf-pu', title: 'Delightful stamps', body: 'Sound and animation make earning a stamp feel like a win. It’s the little moment that brings people back for the next one.' },
  { icon: TrendingUp,  c: '#75FBE2', fg: '#1A1A1A', anim: 'pf-fl', title: 'Find who to reach', body: 'Instantly surface lapsed customers to win back and your top spenders to reward. Targeted marketing, one tap away.' },
  { icon: QrCode,      c: '#510AF5', fg: '#FFFFFF', anim: 'pf-pu', title: 'One QR code for everything', body: 'Your business page puts your loyalty card, services, prices, Wi-Fi, socials and links behind one QR code. Change it any time without reprinting.' },
  { icon: RefreshCw,   c: '#EA3323', fg: '#FFFFFF', anim: 'pf-sp', title: 'Ready-made win-back offers', body: 'Stampfix spots regulars who have gone quiet and prepares a “we miss you” offer. Check it, send it in one tap, and see who came back.' },
  { icon: UtensilsCrossed, c: '#75FBFD', fg: '#1A1A1A', anim: 'pf-wg', title: 'QR ordering, free', body: 'Customers scan, order from their phone and follow their order live. You accept it, mark it ready and hand it over. Free on every plan.' },
  { icon: Ticket,      c: '#F7CE46', fg: '#1A1A1A', anim: 'pf-fl', title: 'Coupons for orders', body: 'Create discount codes for slow days or first orders. Customers enter them when they order.' },
  { icon: Star,        c: '#F0A479', fg: '#1A1A1A', anim: 'pf-pu', title: 'More Google reviews', body: 'A review button on your page takes happy customers straight to your Google profile.' },
  { icon: MessageSquare, c: '#1132F5', fg: '#FFFFFF', anim: 'pf-bo', title: 'Private feedback', body: 'Customers can tell you privately what to improve, and you read it in your dashboard before it ends up in a public review.' },
  { icon: Play,        c: '#EA33B6', fg: '#FFFFFF', anim: 'pf-fl', title: 'Stories on your page', body: 'Show new products, services, events and offers with photos and short videos at the top of your page.' },
  { icon: Coins,       c: '#111318', fg: '#FCFF54', anim: 'pf-bo', title: 'See what it earns', body: 'Average spend and the visits each offer brought back, so you can see Stampfix paying for itself.' },
  { icon: BadgePercent, c: '#0EA5E9', fg: '#FFFFFF', anim: 'pf-pu', title: 'Deals that bring in new customers', body: 'List your deals on the Stampfix deals page, where people nearby find offers by city and business type. Free on every plan.' },
];

export function PricingPage() {
  const [country, setCountry] = useState<MerchantCountry>('CA');
  const [interval, setBillingInterval] = useState<BillingInterval>(YEARLY_ENABLED ? 'year' : 'month');
  const { amount, symbol } = proMonthly(country);
  const yearly = proYearly(country);
  const isYear = interval === 'year';
  const { t } = useTranslation();
  const freeTilt = useTilt<HTMLDivElement>(4);
  const proTilt = useTilt<HTMLDivElement>(4);
  return (
    <MarketingLayout active="/pricing">
      <section className="max-w-3xl mx-auto px-6 pt-20 pb-8 text-center">
        <Eyebrow>{t('pricing.eyebrow', { defaultValue: 'Pricing' })}</Eyebrow>
        <h1 className="text-4xl md:text-6xl font-serif-display font-medium mt-6 mb-5 leading-[1.1] tracking-tight">
          {t('pricing.h1', { defaultValue: 'Start free. Upgrade when it pays for itself.' })}
        </h1>
        <p className="text-lg text-gray-500 leading-relaxed">
          {t('pricing.sub', { defaultValue: 'Loyalty, marketing and QR ordering in one platform. No per-customer fees, no contracts, cancel anytime.' })}
        </p>
      </section>

      {/* Plans */}
      <section className="max-w-4xl mx-auto px-6 pb-6">
        <div className="flex flex-wrap justify-center gap-3 mb-8">
          {YEARLY_ENABLED && <BillingToggle value={interval} onChange={setBillingInterval} savePct={yearly.savePct} />}
          <div className="inline-flex rounded-lg border notion-border bg-white p-0.5 text-sm">
            {(['CA', 'DE'] as const).map((c) => (
              <button
                key={c}
                onClick={() => setCountry(c)}
                className={`px-4 py-1.5 rounded-md transition ${country === c ? 'bg-[#37352F] text-white font-medium' : 'text-gray-600 hover:text-[#37352F]'}`}
              >
                {c === 'CA' ? t('pricing.planCA', { defaultValue: 'CA$ · Canada' }) : t('pricing.planDE', { defaultValue: '€ · Germany' })}
              </button>
            ))}
          </div>
        </div>
        <div className="grid md:grid-cols-2 gap-6 items-stretch">
          {/* Free */}
          <div ref={freeTilt} className="mo-tilt border notion-border rounded-2xl p-8 flex flex-col bg-white">
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{t('pricing.freeName', { defaultValue: 'Free' })}</div>
            <div className="mt-3 flex items-baseline gap-1">
              <span className="text-5xl font-serif-display font-semibold"><PopNumber value={`${symbol}0`} /></span>
              <span className="text-gray-500 text-sm">{t('pricing.month', { defaultValue: '/month' })}</span>
            </div>
            <p className="text-gray-500 mt-2 text-sm">{t('pricing.freeDesc', { defaultValue: 'Everything you need to launch your loyalty card, your business page and QR ordering.' })}</p>
            <ul className="mt-6 space-y-3 flex-1">
              {FREE.map((f, i) => (
                <li key={f} className="flex items-start gap-2.5 text-sm text-[#37352F]">
                  <Check className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" strokeWidth={3} />
                  <span>{t(`pricing.free.${i}`, { defaultValue: f })}</span>
                </li>
              ))}
            </ul>
            <StartButton label={t('pricing.startFree', { defaultValue: 'Launch your store for free' })} className="mt-8 w-full py-3" />
          </div>

          {/* Pro */}
          <div ref={proTilt} className="mo-tilt relative isolate border-2 border-[#37352F] rounded-2xl p-8 flex flex-col bg-white shadow-lg">
            <div className="mo-organic absolute inset-0 rounded-2xl pointer-events-none" style={{ zIndex: -1, ['--mo-blob1' as string]: 'rgba(255,212,71,.45)', ['--mo-blob2' as string]: 'rgba(255,179,199,.45)' }} aria-hidden="true" />
            <span className="absolute -top-3 left-8 bg-[#37352F] text-white text-[11px] font-semibold px-3 py-1 rounded-full uppercase tracking-wide">{t('pricing.popular', { defaultValue: 'Most popular' })}</span>
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{t('pricing.proName', { defaultValue: 'Pro' })}</div>
            <div className="mt-3 flex items-baseline gap-1">
              <span className="text-5xl font-serif-display font-semibold"><PopNumber value={isYear ? yearly.amount : `${symbol}${amount}`} /></span>
              <span className="text-gray-500 text-sm"><SwapText>{isYear ? t('pricing.year', { defaultValue: '/year' }) : t('pricing.month', { defaultValue: '/month' })}</SwapText></span>
            </div>
            {isYear && (
              <p className="text-sm text-green-700 font-medium mt-1">
                {t('pricing.yearlyEquiv', { price: yearly.perMonth, defaultValue: 'Just {{price}}/month' })} · {t('pricing.savePct', { pct: yearly.savePct, defaultValue: 'Save {{pct}}%' })}
              </p>
            )}
            <p className="text-gray-500 mt-2 text-sm">{t('pricing.proDesc', { defaultValue: 'Everything in Free, plus the full toolkit.' })}{country === 'DE' ? t('pricing.proVat', { defaultValue: ' Prices include VAT.' }) : ''}</p>
            <ul className="mt-6 space-y-3 flex-1">
              {PRO.map((f, i) => (
                <li key={f} className="flex items-start gap-2.5 text-sm text-[#37352F]">
                  <Check className="w-4 h-4 text-[#37352F] flex-shrink-0 mt-0.5" strokeWidth={3} />
                  <span>{t(`pricing.pro.${i}`, { defaultValue: f })}</span>
                </li>
              ))}
            </ul>
            <StartButton label={t('pricing.proCta', { defaultValue: 'Start free, upgrade anytime' })} className="mt-8 w-full py-3" />
          </div>
        </div>
        <p className="text-center text-xs text-gray-400 mt-5">
          {t('pricing.noCard', { defaultValue: 'No card details needed to start. You only upgrade once Stampfix is already working for you.' })}
        </p>
      </section>

      {/* Free and Pro side by side, by area */}
      <PlanCompare symbol={symbol} amount={amount} />

      {/* Enterprise */}
      <section className="max-w-4xl mx-auto px-6 pb-4">
        <div className="rounded-xl border notion-border bg-[#F7F7F5] p-8 text-center">
          <span className="text-xs uppercase tracking-widest font-bold text-gray-400">{t('pricing.entEyebrow', { defaultValue: 'Enterprise' })}</span>
          <h2 className="text-2xl md:text-3xl font-serif-display font-semibold mt-2 mb-3">{t('pricing.entH2', { defaultValue: 'Running a larger chain or franchise?' })}</h2>
          <p className="text-gray-500 max-w-xl mx-auto mb-6">
            {t('pricing.entBody', { defaultValue: 'For bigger businesses with many locations and custom needs, we’ll tailor Stampfix to your rollout and pricing. Book a quick demo and we’ll walk you through it.' })}
          </p>
          <a
            href="https://calendar.app.google/WCPgkaPjeoUbkQJq7"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-[#37352F] text-white px-6 py-3 rounded-lg font-medium hover:bg-[#2F2D28] transition"
          >
            {t('pricing.entCta', { defaultValue: 'Contact for demo' })}
          </a>
          <p className="text-xs text-gray-400 mt-3">{t('pricing.entNote', { defaultValue: 'Just 10 to 12 minutes over Google Meet.' })}</p>
        </div>
      </section>

      {/* Every benefit explained */}
      <section className="max-w-6xl mx-auto px-6 py-14">
        <div className="text-center mb-10 md:mb-14">
          <span className="text-xs uppercase tracking-widest font-bold text-gray-400">{t('pricing.benEyebrow', { defaultValue: 'What you get' })}</span>
          <h2 className="text-3xl md:text-4xl font-serif-display font-semibold mt-2 mb-4">
            {t('pricing.benH2', { defaultValue: 'Every feature, and what it does for your business' })}
          </h2>
          <p className="text-gray-500 max-w-xl mx-auto">
            {t('pricing.benSub', { defaultValue: 'Each of these is built to bring customers back and take work off your plate.' })}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {BENEFITS.map((b, i) => (
            <div key={b.title} className="rounded-2xl border notion-border bg-white p-6 flex flex-col gap-3.5 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm" style={{ background: b.c, color: b.fg }}>
                <b.icon className={`w-6 h-6 ${b.anim}`} strokeWidth={2.2} style={{ animationDelay: `${(i % 6) * 0.15}s` }} />
              </div>
              <h3 className="font-semibold text-[#37352F] leading-snug">{t(`ben.b${i}.title`, { defaultValue: b.title })}</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{t(`ben.b${i}.body`, { defaultValue: b.body })}</p>
            </div>
          ))}
        </div>
      </section>

      <GradientBanner
        title={t('pricing.bannerTitle', { defaultValue: 'Try it free. See the repeat visits.' })}
        subtitle={t('pricing.bannerSub', { defaultValue: 'Set up your loyalty card and business page in minutes. No card details, no commitment.' })}
        buttonLabel={t('pricing.bannerCta', { defaultValue: 'Launch your store for free' })}
      />

      <style>{`
        @keyframes pf-fl { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-4px)} }
        @keyframes pf-pu { 0%,100%{transform:scale(1)} 50%{transform:scale(1.18)} }
        @keyframes pf-wg { 0%,100%{transform:rotate(0)} 25%{transform:rotate(-12deg)} 75%{transform:rotate(12deg)} }
        @keyframes pf-sp { to{transform:rotate(360deg)} }
        @keyframes pf-bo { 0%,100%{transform:translateY(0)} 30%{transform:translateY(-5px)} }
        .pf-fl{animation:pf-fl 3s ease-in-out infinite}
        .pf-pu{animation:pf-pu 2.4s ease-in-out infinite}
        .pf-wg{animation:pf-wg 2.6s ease-in-out infinite}
        .pf-sp{animation:pf-sp 8s linear infinite}
        .pf-bo{animation:pf-bo 2.6s ease-in-out infinite}
      `}</style>
    </MarketingLayout>
  );
}
