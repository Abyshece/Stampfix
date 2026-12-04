import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import QRCode from 'react-qr-code';
import {
  ArrowRight, Bike, CalendarClock, Cake, Camera, Check, Gift, Globe, Heart, Link2, MessageCircle, Music2, RotateCcw,
  ScanLine, Shuffle, ShoppingBag, Smartphone, Sparkles, Star, UserCheck, type LucideIcon,
} from 'lucide-react';
import { WalletPass } from './HeroCardLoop';

// Homepage: how Stampfix keeps guests coming back (timeline, automations,
// campaigns, the wallet card, feedback, links, a demo page, a call to
// action). Everything here is in the product; what isn't yet carries a
// "Coming soon" tag.

const ACCENT = '#1132F5';
/** The sample page the "scan to see a demo" code opens. */
export const HOMEPAGE_DEMO_URL = 'https://stampfix.app/v/admin-germany';
const BOOK_DEMO_URL = 'https://calendar.app.google/WCPgkaPjeoUbkQJq7';

function Soon() {
  const { t } = useTranslation();
  return (
    <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-700 whitespace-nowrap" data-soon>
      {t('landing.ret.soon', { defaultValue: 'Coming soon' })}
    </span>
  );
}

function Kicker({ icon: Icon, children }: { icon?: LucideIcon; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.12em]" style={{ color: ACCENT }}>
      {Icon && <span className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: `${ACCENT}14` }}><Icon className="w-4 h-4" /></span>}
      {children}
    </div>
  );
}

/** "Every visit, a reason to come back": from the first scan to the win-back. */
export function VisitTimeline() {
  const { t } = useTranslation();
  const steps: { key: string; icon: LucideIcon; when: string; title: string; text: string; soon?: boolean; hot?: boolean }[] = [
    { key: 'scan', icon: ScanLine, when: 'At the table', title: 'Scan', text: 'One scan of your QR code. No app to download.' },
    { key: 'member', icon: UserCheck, when: 'In seconds', title: 'Loyalty member', text: 'Their card goes straight into Apple Wallet or Google Wallet.', hot: true },
    { key: 'welcome', icon: Gift, when: 'The next day', title: 'Welcome message', text: 'A thank-you on their phone brings them back for a second visit.' },
    { key: 'birthday', icon: Cake, when: 'Before their birthday', title: 'Birthday treat', text: 'A treat arrives in time to celebrate with you.', soon: true },
    { key: 'winback', icon: RotateCcw, when: 'When they go quiet', title: 'Win-back', text: 'Guests who stop visiting get a reason to return.' },
  ];
  return (
    <section className="bg-[#F7F7F5]/60 border-y notion-border" data-ret-timeline>
      <div className="max-w-6xl mx-auto px-6 py-20 md:py-24">
        <div className="text-center max-w-3xl mx-auto">
          <h2 className="text-3xl md:text-5xl font-serif-display font-medium tracking-tight text-balance">
            {t('landing.ret.tl.h2', { defaultValue: 'A full CRM, built into every scan.' })}
          </h2>
          <p className="mt-5 text-lg text-gray-500 leading-relaxed text-pretty">
            {t('landing.ret.tl.sub', { defaultValue: 'Guests scan your QR code and join your loyalty card in seconds. From then on, Stampfix keeps them coming back for you, automatically.' })}
          </p>
        </div>
        <ol className="relative mt-14 grid gap-8 md:grid-cols-5 md:gap-4">
          <div aria-hidden className="hidden md:block absolute top-10 left-[10%] right-[10%] h-0.5" style={{ background: `linear-gradient(90deg, ${ACCENT}33, ${ACCENT}, ${ACCENT}33)` }} />
          {steps.map((s) => (
            <li key={s.key} className="relative flex md:flex-col items-start md:items-center gap-4 md:gap-0 md:text-center" data-ret-step={s.key}>
              <span className="relative z-10 shrink-0 w-14 h-14 md:w-20 md:h-20 rounded-full flex items-center justify-center border-2 shadow-sm"
                style={s.hot ? { background: ACCENT, borderColor: ACCENT, color: '#fff' } : { background: '#fff', borderColor: ACCENT, color: ACCENT }}>
                <s.icon className="w-6 h-6 md:w-8 md:h-8" />
              </span>
              <div className="md:mt-5">
                <div className={`inline-block text-xs font-semibold uppercase tracking-wider ${s.hot ? 'rounded-full px-3 py-1 text-white' : ''}`}
                  style={s.hot ? { background: ACCENT } : { color: ACCENT }}>
                  {t(`landing.ret.tl.${s.key}When`, { defaultValue: s.when })}
                </div>
                <div className="mt-1.5 flex md:justify-center items-center gap-2 flex-wrap">
                  <span className="text-xl font-serif-display font-medium text-[#37352F]">{t(`landing.ret.tl.${s.key}Title`, { defaultValue: s.title })}</span>
                  {s.soon && <Soon />}
                </div>
                <p className="mt-1.5 text-gray-500 leading-relaxed">{t(`landing.ret.tl.${s.key}Text`, { defaultValue: s.text })}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Toggle({ on }: { on: boolean }) {
  return (
    <span aria-hidden className="relative inline-flex w-12 h-7 shrink-0 rounded-full transition" style={{ background: on ? ACCENT : '#D1D5DB' }}>
      <span className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition ${on ? 'left-6' : 'left-1'}`} />
    </span>
  );
}

/** Automations on the left, your own campaigns on the right. */
export function AutopilotCampaigns() {
  const { t } = useTranslation();
  const autos: { key: string; icon: LucideIcon; title: string; when: string; soon?: boolean }[] = [
    { key: 'welcome', icon: Gift, title: 'Welcome message', when: 'A day after joining' },
    { key: 'almost', icon: Sparkles, title: 'One stamp away', when: 'When the reward is close' },
    { key: 'winback', icon: RotateCcw, title: 'Win-back', when: 'After 30 days away' },
    { key: 'birthday', icon: Cake, title: 'Birthday treat', when: '5 days before their birthday', soon: true },
    { key: 'review', icon: Star, title: 'Google review request', when: '2 hours after good feedback', soon: true },
  ];
  const groups = [
    { key: 'all', label: 'All customers' },
    { key: 'regulars', label: 'Regulars', on: true },
    { key: 'new', label: 'New customers' },
    { key: 'lapsed', label: 'Lapsed customers' },
  ];
  const card = 'rounded-3xl bg-white border notion-border p-6 md:p-10';
  const label = 'text-xs font-semibold uppercase tracking-wider text-gray-500';
  return (
    <section className="max-w-6xl mx-auto px-6 py-20 md:py-24" data-ret-auto>
      <div className="grid lg:grid-cols-2 gap-6">
        <div className={card}>
          <Kicker>{t('landing.ret.auto.kicker', { defaultValue: 'Automations' })}</Kicker>
          <h3 className="mt-3 text-3xl md:text-4xl font-serif-display font-medium tracking-tight">{t('landing.ret.auto.h3', { defaultValue: 'Messages on autopilot.' })}</h3>
          <p className="mt-4 text-gray-500 text-lg leading-relaxed">{t('landing.ret.auto.sub', { defaultValue: 'Switch on the messages you want, once. Stampfix sends each one to the right guest at the right moment, while you get on with running your business.' })}</p>
          <ul className="mt-8 rounded-2xl border notion-border bg-white shadow-sm divide-y divide-gray-100 px-4 md:px-6">
            {autos.map((a) => (
              <li key={a.key} className="flex items-center gap-4 py-4" data-ret-auto-item={a.key}>
                <span className="w-11 h-11 shrink-0 rounded-xl flex items-center justify-center" style={{ background: `${ACCENT}10`, color: ACCENT }}><a.icon className="w-5 h-5" /></span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap font-semibold text-[#37352F]">{t(`landing.ret.auto.${a.key}`, { defaultValue: a.title })}{a.soon && <Soon />}</div>
                  <div className="text-sm text-gray-500">{t(`landing.ret.auto.${a.key}When`, { defaultValue: a.when })}</div>
                </div>
                <Toggle on={!a.soon} />
              </li>
            ))}
          </ul>
        </div>

        <div className={card}>
          <Kicker>{t('landing.ret.camp.kicker', { defaultValue: 'Campaigns' })}</Kicker>
          <h3 className="mt-3 text-3xl md:text-4xl font-serif-display font-medium tracking-tight">{t('landing.ret.camp.h3', { defaultValue: 'Your own campaigns, to the right guests.' })}</h3>
          <p className="mt-4 text-gray-500 text-lg leading-relaxed">{t('landing.ret.camp.sub', { defaultValue: 'Choose a group of guests, write your offer and decide when it goes out. Send it now, or schedule it for the moment that suits you.' })}</p>
          <div className="mt-8 rounded-2xl border notion-border bg-[#F7F7F5]/70 p-5 md:p-6">
            <div className={label}>{t('landing.ret.camp.who', { defaultValue: 'Who gets it' })}</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {groups.map((g) => (
                <span key={g.key} className="rounded-full border px-3.5 py-1.5 text-sm font-medium"
                  style={g.on ? { background: ACCENT, borderColor: ACCENT, color: '#fff' } : { borderColor: '#E5E7EB', background: '#fff', color: '#37352F' }}>
                  {t(`landing.ret.camp.g_${g.key}`, { defaultValue: g.label })}
                </span>
              ))}
            </div>
            <div className="mt-5 pt-5 border-t border-gray-200">
              <div className={label}>{t('landing.ret.camp.msgLabel', { defaultValue: 'Message' })}</div>
              <div className="mt-2 flex items-center gap-2 font-semibold text-[#37352F]"><MessageCircle className="w-5 h-5" style={{ color: ACCENT }} />{t('landing.ret.camp.msg', { defaultValue: '2-for-1 brunch this weekend' })}</div>
            </div>
            <div className="mt-5 pt-5 border-t border-gray-200">
              <div className={label}>{t('landing.ret.camp.whenLabel', { defaultValue: 'When' })}</div>
              <div className="mt-2 flex items-center gap-2 font-semibold text-[#37352F]"><CalendarClock className="w-5 h-5" style={{ color: ACCENT }} />{t('landing.ret.camp.when', { defaultValue: 'Friday at 10:00' })}</div>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
              <span className="rounded-full bg-[#37352F] text-white px-5 py-2.5 text-sm font-medium">{t('landing.ret.camp.btn', { defaultValue: 'Schedule campaign' })}</span>
              <div className="flex gap-5">
                {[['delivered', 'Delivered', 0.8], ['back', 'Came back', 0.45]].map(([k, l, w]) => (
                  <div key={k as string} className="w-24">
                    <div className="h-1.5 rounded-full bg-gray-200 overflow-hidden"><div className="h-full rounded-full" style={{ width: `${(w as number) * 100}%`, background: ACCENT }} /></div>
                    <div className="mt-1.5 text-xs text-gray-500">{t(`landing.ret.camp.${k}`, { defaultValue: l as string })}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Bullet({ children, soon }: { children: ReactNode; soon?: boolean }) {
  return (
    <li className="flex items-start gap-3 text-[17px] leading-relaxed text-gray-600">
      <Check className="w-5 h-5 mt-1 shrink-0" style={{ color: ACCENT }} />
      <span>{children}{soon && <> <Soon /></>}</span>
    </li>
  );
}

function Phone({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div aria-hidden className={`relative w-[290px] h-[590px] rounded-[46px] border-[10px] border-[#1F1F1F] bg-white shadow-2xl overflow-hidden ${className}`}>
      <div className="absolute top-2 left-1/2 -translate-x-1/2 w-24 h-6 rounded-full bg-[#1F1F1F] z-10" />
      {children}
    </div>
  );
}

/** The wallet card section. */
export function LoyaltyCardSection() {
  const { t } = useTranslation();
  return (
    <section className="max-w-6xl mx-auto px-6 py-20 md:py-24 grid md:grid-cols-2 gap-12 md:gap-16 items-center" data-ret-loyalty>
      <div>
        <Kicker icon={Heart}>{t('landing.ret.loy.kicker', { defaultValue: 'Loyalty' })}</Kicker>
        <h2 className="mt-4 text-3xl md:text-5xl font-serif-display font-medium tracking-tight text-balance">{t('landing.ret.loy.h2', { defaultValue: 'A digital loyalty card your customers actually keep.' })}</h2>
        <p className="mt-6 text-lg text-gray-500 leading-relaxed text-pretty">{t('landing.ret.loy.sub', { defaultValue: 'Once they are on your page for the menu or the Wi-Fi, joining your loyalty card is one more tap. No app to download, just a name and an email and they are in. Their stamp card goes straight to Apple Wallet or Google Wallet.' })}</p>
        <ul className="mt-8 space-y-4">
          <Bullet>{t('landing.ret.loy.b1', { defaultValue: 'The card updates itself after every stamp, so guests always see where they stand.' })}</Bullet>
          <Bullet>{t('landing.ret.loy.b2', { defaultValue: 'Your logo, your colours, your reward. Eight stamps for a coffee or ten for a lunch, you decide.' })}</Bullet>
          <Bullet soon>{t('landing.ret.loy.b3', { defaultValue: 'Tiered rewards: five stamps for a cookie, ten for a coffee, fifteen for brunch.' })}</Bullet>
          <Bullet>{t('landing.ret.loy.b4', { defaultValue: 'See who comes back, how often, and when they have earned a reward.' })}</Bullet>
        </ul>
      </div>
      <div className="relative rounded-[32px] overflow-hidden px-6 py-12 flex justify-center" style={{ background: 'linear-gradient(135deg, #B08A68 0%, #8B6A4F 45%, #6E5440 100%)' }}>
        <div aria-hidden className="absolute inset-0 opacity-25" style={{ background: 'repeating-linear-gradient(90deg, transparent 0 46px, rgba(0,0,0,.18) 46px 48px)' }} />
        <Phone className="relative">
          <div className="h-full bg-[#F2F2F7] pt-12 px-3 flex flex-col items-center">
            <div className="scale-[0.95] origin-top">
              <WalletPass spec={{ bg: '#1F5C4A', mark: '#FFFFFF', text: '#FFFFFF', name: 'Café Luna', reward: t('landing.ret.loy.reward', { defaultValue: 'A free coffee' }), stamps: 4 }} />
            </div>
          </div>
        </Phone>
      </div>
    </section>
  );
}

/** Private feedback before it becomes a bad review. */
export function FeedbackSection() {
  const { t } = useTranslation();
  const items = [
    { stars: 5, text: t('landing.ret.fb.i1', { defaultValue: 'Excellent service, we will be back soon!' }), when: t('landing.ret.fb.i1When', { defaultValue: 'Today, 12:40' }) },
    { stars: 3, text: t('landing.ret.fb.i2', { defaultValue: 'The burger was great. The wait was a little long though.' }), when: t('landing.ret.fb.i2When', { defaultValue: 'Yesterday, 19:12' }) },
    { stars: 5, text: t('landing.ret.fb.i3', { defaultValue: 'Best cappuccino in town and lovely staff.' }), when: t('landing.ret.fb.i3When', { defaultValue: 'Monday, 09:05' }) },
  ];
  return (
    <section className="bg-[#F7F7F5]/60 border-y notion-border" data-ret-feedback>
      <div className="max-w-6xl mx-auto px-6 py-20 md:py-24 grid md:grid-cols-2 gap-12 md:gap-16 items-center">
        <div className="order-2 md:order-1 relative rounded-[32px] overflow-hidden px-6 py-12 flex justify-center" style={{ background: 'radial-gradient(circle at 25% 20%, #F59E0B 0%, #B45309 35%, #3F2A1D 75%)' }}>
          <Phone className="relative">
            <div className="h-full bg-[#F2F2F7] pt-10 px-3">
              <div className="text-center font-semibold text-[#37352F] py-2">{t('landing.ret.fb.inbox', { defaultValue: 'Feedback' })}</div>
              <div className="mx-1 grid grid-cols-2 rounded-lg bg-gray-200/70 p-0.5 text-xs font-medium text-center">
                <span className="rounded-md bg-white py-1.5 shadow-sm">{t('landing.ret.fb.tabNew', { defaultValue: 'New' })}</span>
                <span className="py-1.5 text-gray-500">{t('landing.ret.fb.tabRead', { defaultValue: 'Read' })}</span>
              </div>
              <ul className="mt-3 space-y-2">
                {items.map((it, i) => (
                  <li key={i} className="rounded-xl bg-white p-3 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="flex gap-0.5">{Array.from({ length: 5 }, (_, n) => <Star key={n} className="w-3.5 h-3.5" fill={n < it.stars ? '#F59E0B' : 'none'} stroke={n < it.stars ? '#F59E0B' : '#D1D5DB'} />)}</span>
                      <span className="text-[10px] text-gray-400">{it.when}</span>
                    </div>
                    <p className="mt-1.5 text-[13px] leading-snug text-[#37352F]">{it.text}</p>
                  </li>
                ))}
              </ul>
            </div>
          </Phone>
        </div>
        <div className="order-1 md:order-2">
          <Kicker icon={MessageCircle}>{t('landing.ret.fb.kicker', { defaultValue: 'Feedback' })}</Kicker>
          <h2 className="mt-4 text-3xl md:text-5xl font-serif-display font-medium tracking-tight text-balance">{t('landing.ret.fb.h2', { defaultValue: 'Catch the bad review before it catches you.' })}</h2>
          <p className="mt-6 text-xl font-semibold leading-snug text-pretty" style={{ color: ACCENT }}>{t('landing.ret.fb.sub', { defaultValue: 'Honest feedback lands in your Stampfix inbox. Happy guests find your Google review button right on your page.' })}</p>
          <ul className="mt-8 space-y-4">
            <Bullet>{t('landing.ret.fb.b1', { defaultValue: 'A bad experience comes to you privately, before it ends up on Google. You hear about it first, while you can still fix it.' })}</Bullet>
            <Bullet>{t('landing.ret.fb.b2', { defaultValue: 'Guests stay anonymous, so they tell you what they really think.' })}</Bullet>
            <Bullet>{t('landing.ret.fb.b3', { defaultValue: 'Your Google review button sits on your page, one tap away for happy guests.' })}</Bullet>
            <Bullet soon>{t('landing.ret.fb.b4', { defaultValue: 'A free stamp for guests who leave feedback, turning a one-off visit into a returning customer.' })}</Bullet>
            <Bullet soon>{t('landing.ret.fb.b5', { defaultValue: 'AI insights that show trends across all your feedback, not just single comments.' })}</Bullet>
          </ul>
        </div>
      </div>
    </section>
  );
}

/** Links to what the shop already uses; moving an old stamp card over. */
export function WorksWithSection() {
  const { t } = useTranslation();
  const chips: { key: string; icon: LucideIcon; label: string }[] = [
    { key: 'order', icon: ShoppingBag, label: 'Order online' },
    { key: 'delivery', icon: Bike, label: 'Delivery' },
    { key: 'instagram', icon: Camera, label: 'Instagram' },
    { key: 'tiktok', icon: Music2, label: 'TikTok' },
    { key: 'review', icon: Star, label: 'Google review' },
    { key: 'website', icon: Globe, label: 'Your website' },
  ];
  const card = 'rounded-3xl bg-[#F7F7F5] p-8 md:p-12';
  const iconBox = 'w-14 h-14 rounded-2xl flex items-center justify-center';
  return (
    <section className="max-w-6xl mx-auto px-6 py-20 md:py-24" data-ret-works>
      <h2 className="text-center text-3xl md:text-5xl font-serif-display font-medium tracking-tight text-balance">{t('landing.ret.works.h2', { defaultValue: 'Works with what you already have.' })}</h2>
      <div className="mt-14 grid lg:grid-cols-2 gap-6">
        <div className={card}>
          <span className={iconBox} style={{ background: `${ACCENT}14`, color: ACCENT }}><Link2 className="w-6 h-6" /></span>
          <h3 className="mt-8 text-2xl md:text-3xl font-serif-display font-medium tracking-tight">{t('landing.ret.works.linksH', { defaultValue: 'Your ordering, delivery and social pages, one tap away.' })}</h3>
          <p className="mt-4 text-gray-500 text-lg leading-relaxed">{t('landing.ret.works.linksP', { defaultValue: 'Already use online ordering, a delivery app or Instagram? Add them to your Stampfix page and guests open them from the same scan as your menu and rewards.' })}</p>
          <div className="mt-8 flex flex-wrap gap-2.5">
            {chips.map((c) => (
              <span key={c.key} className="inline-flex items-center gap-2 rounded-full bg-white border notion-border px-4 py-2 text-[15px] font-medium text-[#37352F]">
                <c.icon className="w-4 h-4" style={{ color: ACCENT }} />{t(`landing.ret.works.c_${c.key}`, { defaultValue: c.label })}
              </span>
            ))}
          </div>
        </div>
        <div className={card}>
          <div className="flex items-start justify-between gap-3">
            <span className={iconBox} style={{ background: `${ACCENT}14`, color: ACCENT }}><Shuffle className="w-6 h-6" /></span>
            <Soon />
          </div>
          <h3 className="mt-8 text-2xl md:text-3xl font-serif-display font-medium tracking-tight">{t('landing.ret.works.moveH', { defaultValue: 'Already have a stamp card? We’ll move it over for you.' })}</h3>
          <p className="mt-4 text-gray-500 text-lg leading-relaxed">{t('landing.ret.works.moveP', { defaultValue: 'Send us what you have and we’ll bring your customers and their stamps across, so nobody loses a stamp and you don’t start from zero.' })}</p>
          <ol className="mt-8 space-y-4">
            {[['m1', 'Send us your customer list or export'], ['m2', 'We bring your customers and their stamps across'], ['m3', 'You carry on, with nothing lost']].map(([k, l], i) => (
              <li key={k} className="flex items-center gap-3 font-semibold text-[#37352F]">
                <span className="w-7 h-7 shrink-0 rounded-full text-white text-sm flex items-center justify-center" style={{ background: ACCENT }}>{i + 1}</span>
                {t(`landing.ret.works.${k}`, { defaultValue: l })}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/** Scan to open a sample Business page on your own phone. */
export function DemoQrSection() {
  const { t } = useTranslation();
  const rings = [0, 1, 2, 3];
  return (
    <section className="bg-[#F7F7F5]/60 border-y notion-border" data-ret-demo>
      <div className="max-w-6xl mx-auto px-6 py-20 md:py-24 text-center">
        <h2 className="text-3xl md:text-5xl font-serif-display font-medium tracking-tight text-balance">{t('landing.ret.demo.h2', { defaultValue: 'Everything the big chains have. Yours in minutes.' })}</h2>
        <p className="mt-5 text-lg text-gray-500 max-w-2xl mx-auto text-pretty">{t('landing.ret.demo.sub', { defaultValue: 'Scan the code with your phone to see a Business page the way your guests will see it.' })}</p>
        <div className="relative mx-auto mt-12 w-[300px] h-[300px] md:w-[380px] md:h-[380px] flex items-center justify-center">
          {rings.map((r) => (
            <span key={r} aria-hidden className="absolute rounded-full border-[6px] border-dashed"
              style={{ inset: `${r * 7}%`, borderColor: r % 2 ? `${ACCENT}55` : ACCENT, opacity: 1 - r * 0.15 }} />
          ))}
          <div className="relative rounded-3xl bg-white p-4 shadow-lg" data-ret-demo-qr>
            <QRCode value={HOMEPAGE_DEMO_URL} size={150} fgColor="#111827" />
          </div>
        </div>
        <p className="mt-8 text-sm text-gray-500">{t('landing.ret.demo.how', { defaultValue: 'Open your camera, hold it over the code and tap the link that appears.' })}</p>
        <a href={HOMEPAGE_DEMO_URL} target="_blank" rel="noopener noreferrer" className="md:hidden mt-4 inline-flex items-center gap-1.5 rounded-lg border notion-border bg-white px-4 py-2.5 font-medium text-[#37352F]" data-ret-demo-open>
          <Smartphone className="w-4 h-4" />{t('landing.ret.demo.open', { defaultValue: 'Open the demo page' })}
        </a>
        <p className="mt-6 inline-flex items-center gap-2 flex-wrap justify-center text-sm text-gray-500">
          <Soon />{t('landing.ret.demo.insta', { defaultValue: 'Type your Instagram handle and watch your page build itself.' })}
        </p>
      </div>
    </section>
  );
}

/** The bold call to action at the end of these sections. */
export function OneTapBand({ onStart }: { onStart: () => void }) {
  const { t } = useTranslation();
  return (
    <section className="text-white" style={{ background: ACCENT }} data-ret-band>
      <div className="max-w-5xl mx-auto px-6 py-20 md:py-28 text-center">
        <h2 className="text-4xl md:text-6xl font-serif-display font-medium tracking-tight text-balance">{t('landing.ret.band.h2', { defaultValue: 'One scan. Everything that matters.' })}</h2>
        <p className="mt-5 text-lg md:text-2xl text-white/85">{t('landing.ret.band.sub', { defaultValue: 'Loyalty. Campaigns. Feedback. Google reviews. Menus. Wi-Fi.' })}</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={onStart} className="bg-white px-8 py-3.5 rounded-full font-semibold text-lg inline-flex items-center gap-2 hover:bg-gray-100 transition" style={{ color: ACCENT }} data-ret-band-start>
            {t('hero.startFree')} <ArrowRight className="w-5 h-5" />
          </button>
          <a href={BOOK_DEMO_URL} target="_blank" rel="noopener noreferrer" className="border-2 border-white/60 px-8 py-3.5 rounded-full font-semibold text-lg hover:border-white transition">
            {t('hero.bookDemo')}
          </a>
        </div>
        <p className="mt-6 text-white/75">{t('landing.ret.band.note', { defaultValue: 'Set up in minutes. Free to start, no card needed.' })}</p>
      </div>
    </section>
  );
}
