import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, ChevronDown, X } from 'lucide-react';

/** A cell: included (true), not included (false), or a value such as "Up to 50". */
type Cell = boolean | { key: string; en: string };
interface Row { key: string; en: string; desc: string; free: Cell; pro: Cell }
interface Group { key: string; en: string; rows: Row[] }

const UP_TO_50 = { key: 'upTo50', en: 'Up to 50' };
const UNLIMITED = { key: 'unlimited', en: 'Unlimited' };
const ONE = { key: 'one', en: '1' };

/** Free vs Pro, by area. Matches what the app unlocks on each plan. */
const GROUPS: Group[] = [
  { key: 'loyalty', en: 'Loyalty card', rows: [
    { key: 'cards', en: 'Customer cards', desc: 'Every guest who joins your loyalty card counts as one.', free: UP_TO_50, pro: UNLIMITED },
    { key: 'wallet', en: 'Apple Wallet and Google Wallet', desc: 'The card lives in the wallet guests already use. No app to download.', free: true, pro: true },
    { key: 'scanner', en: 'Your phone or tablet as the scanner', desc: 'Stamp with the device you already have. No hardware to buy.', free: true, pro: true },
    { key: 'rewards', en: 'Stamps and rewards', desc: 'Choose how many stamps earn which reward.', free: true, pro: true },
    { key: 'branding', en: 'Your colours and logo on the card', desc: 'Match the card to your brand, with a live preview.', free: false, pro: true },
    { key: 'cardLinks', en: 'Links on the card', desc: 'Instagram, delivery and your website, one tap from the wallet.', free: false, pro: true },
    { key: 'limits', en: 'Daily stamp limits per customer', desc: 'A visit earns a stamp, not a padded card.', free: false, pro: true },
    { key: 'animated', en: 'Animated stamps', desc: 'Sound and animation make every stamp feel like a win.', free: false, pro: true },
  ] },
  { key: 'page', en: 'Business page', rows: [
    { key: 'oneQr', en: 'One QR code for everything', desc: 'Your card, menu, Wi-Fi and more behind one code. Change it any time without reprinting.', free: true, pro: true },
    { key: 'ordering', en: 'Menu or price list with QR ordering', desc: 'Guests order from the table and pay at the counter.', free: true, pro: true },
    { key: 'buttons', en: 'Wi-Fi, feedback and game buttons', desc: 'Guests copy your Wi-Fi password, send you private feedback or play while they wait.', free: true, pro: true },
    { key: 'photos', en: 'Header and profile photos', desc: 'Your shop at the top of the page.', free: true, pro: true },
    { key: 'review', en: 'Google review button', desc: 'Send happy guests straight to your Google reviews.', free: false, pro: true },
    { key: 'links', en: 'Links and socials', desc: 'Your website, online ordering, delivery apps, Instagram, Facebook, TikTok and LinkedIn.', free: false, pro: true },
    { key: 'stories', en: 'Stories', desc: 'Short videos and photos in round bubbles, like Instagram.', free: false, pro: true },
    { key: 'looks', en: '24 ready-made looks and your own colours', desc: 'Make your page stand out, without a designer.', free: false, pro: true },
  ] },
  { key: 'marketing', en: 'Marketing', rows: [
    { key: 'campaigns', en: 'Wallet campaigns and win-back messages', desc: 'Send an offer to the right guests, or bring back the ones who stopped coming.', free: true, pro: true },
    { key: 'deals', en: 'Your deals on the Stampfix deals page', desc: 'New guests find your offers near them.', free: true, pro: true },
    { key: 'segments', en: 'Customer segments and filters', desc: 'Find your regulars, your top spenders and who to win back.', free: false, pro: true },
    { key: 'geo', en: 'Reminders when guests are nearby', desc: 'A lock-screen nudge when a guest with your card walks past.', free: false, pro: true },
  ] },
  { key: 'print', en: 'Print', rows: [
    { key: 'poster', en: 'Loyalty poster in A4 or US Letter', desc: 'Ready to print for your counter or window.', free: true, pro: true },
    { key: 'stickers', en: 'Table sticker and stamp sticker', desc: 'Your QR code and the stamp code, in your sticker design.', free: true, pro: true },
    { key: 'posterColours', en: 'Your own poster colours', desc: 'Presets, gradients and your wallet card colour.', free: false, pro: true },
  ] },
  { key: 'insights', en: 'Insights', rows: [
    { key: 'results', en: 'Results and activity', desc: 'Stamps, rewards and what your loyalty card brings in.', free: true, pro: true },
    { key: 'perLocation', en: 'Insights per location and per offer', desc: 'See which branch and which reward bring people back.', free: false, pro: true },
    { key: 'export', en: 'Export your customers to CSV', desc: 'Your customer list is yours, for email marketing or bookkeeping.', free: false, pro: true },
  ] },
  { key: 'team', en: 'Team and locations', rows: [
    { key: 'locations', en: 'Locations', desc: 'Add branches as you grow, each tracked on its own.', free: ONE, pro: UNLIMITED },
    { key: 'staff', en: 'Staff PINs, activity and permissions', desc: 'Every stamp tied to a team member, and you decide who sees what.', free: false, pro: true },
  ] },
  { key: 'support', en: 'Support and billing', rows: [
    { key: 'setup', en: 'No setup fees', desc: 'Start today, at no cost.', free: true, pro: true },
    { key: 'cancel', en: 'No contract, cancel anytime', desc: 'Stay because it works, not because you signed.', free: true, pro: true },
    { key: 'gdpr', en: 'GDPR consent and deletion built in', desc: 'Stay compliant without the legal headache.', free: true, pro: true },
    { key: 'priority', en: 'Priority email support', desc: 'Your questions go to the front of the queue.', free: false, pro: true },
  ] },
];

const PLUM = 'var(--plum, #3B1259)';
const PLUM_TINT = '#F4EEF8';
const COLS = 'grid grid-cols-[minmax(0,1fr)_72px_72px] sm:grid-cols-[minmax(0,1fr)_150px_150px] lg:grid-cols-[minmax(0,1fr)_200px_230px]';

/**
 * The plans side by side, by area (pricing page): sticky plan header with the
 * prices, areas on the left (desktop), and a tick or cross per feature. Each
 * feature opens to a one-line explanation.
 */
export function PlanCompare({ symbol, amount }: { symbol: string; amount: string | number }) {
  const { t } = useTranslation();
  const [active, setActive] = useState(GROUPS[0].key);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const groupEls = useRef<Record<string, HTMLDivElement | null>>({});
  const head = useRef<HTMLDivElement>(null);

  // The area in view is the one highlighted on the left.
  useEffect(() => {
    const onScroll = () => {
      // The area whose heading has reached the plans header (plus a little).
      const line = (head.current?.getBoundingClientRect().bottom ?? 0) + 140;
      let current = GROUPS[0].key;
      for (const g of GROUPS) {
        const el = groupEls.current[g.key];
        if (el && el.getBoundingClientRect().top < line) current = g.key;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const jump = (key: string) => {
    const el = groupEls.current[key];
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - (head.current?.offsetHeight ?? 0) + 4, behavior: 'smooth' });
  };
  const toggle = (key: string) => setOpen((prev) => {
    const next = new Set(prev);
    if (next.has(key)) next.delete(key); else next.add(key);
    return next;
  });
  const cell = (c: Cell, pro: boolean) => {
    if (c === true) return <Check className="w-5 h-5" strokeWidth={2.5} style={{ color: pro ? PLUM : '#1A1423' }} aria-label={t('pricing.cmp.yes', { defaultValue: 'Included' })} />;
    if (c === false) return <X className="w-5 h-5 text-gray-300" strokeWidth={2} aria-label={t('pricing.cmp.no', { defaultValue: 'Not included' })} />;
    return <span className="text-sm font-semibold text-center" style={{ color: pro ? PLUM : '#1A1423' }}>{t(`pricing.cmp.${c.key}`, { defaultValue: c.en })}</span>;
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14" id="compare" data-plan-compare>
      <div className="text-center mb-10">
        <h2 className="text-3xl md:text-4xl font-serif-display font-semibold">{t('pricing.cmp.title', { defaultValue: 'Compare plans' })}</h2>
        <p className="text-gray-500 mt-3">{t('pricing.cmp.sub', { defaultValue: 'Everything in Free, and what Pro adds. Tap a feature to see what it does.' })}</p>
      </div>

      <div className="lg:grid lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-8">
        {/* Areas */}
        <nav className="hidden lg:block" aria-label={t('pricing.cmp.areas', { defaultValue: 'Areas' })}>
          <ul className="sticky top-[200px] space-y-1.5" data-cmp-nav>
            {GROUPS.map((g) => (
              <li key={g.key}>
                <button type="button" onClick={() => jump(g.key)} aria-current={active === g.key ? 'true' : undefined} data-cmp-nav-item={g.key}
                  className={`w-full text-left rounded-full px-5 py-3 text-[15px] font-semibold transition ${active === g.key ? 'text-white shadow-sm' : 'text-[#37352F] hover:bg-black/5'}`}
                  style={active === g.key ? { background: PLUM } : undefined}>
                  {t(`pricing.cmp.g.${g.key}`, { defaultValue: g.en })}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0">
          {/* Plans */}
          <div ref={head} className={`${COLS} sticky top-0 z-10 pt-3`} style={{ background: 'var(--cream, #FFFFFF)' }} data-cmp-head>
            <div className="hidden sm:flex items-end pb-4 pr-4 text-sm font-semibold text-gray-500">{t('pricing.cmp.features', { defaultValue: 'Features' })}</div>
            <div className="sm:hidden" />
            <div className="flex flex-col items-center gap-2 px-1 sm:px-3 pb-4 pt-5 text-center">
              <div className="font-semibold text-sm sm:text-xl">{t('pricing.freeName', { defaultValue: 'Free' })}</div>
              <div className="text-sm sm:text-2xl font-bold">{symbol}0<span className="hidden sm:inline text-sm font-medium text-gray-500">{t('pricing.month', { defaultValue: '/month' })}</span></div>
              <a href="/?signup=1" className="hidden sm:inline-flex items-center justify-center rounded-full px-5 py-2 text-sm font-bold border-2 border-[#1A1423] text-[#1A1423] hover:bg-black/5 transition" data-cmp-cta="free">
                {t('pricing.cmp.startFree', { defaultValue: 'Start free' })}
              </a>
            </div>
            <div className="relative flex flex-col items-center gap-2 px-1 sm:px-3 pb-4 pt-5 text-center rounded-t-2xl text-white" style={{ background: PLUM }}>
              <span className="hidden sm:inline-block absolute -top-3 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide" style={{ background: 'var(--butter, #FFD447)', color: '#1A1423' }}>
                {t('pricing.popular', { defaultValue: 'Most popular' })}
              </span>
              <div className="font-semibold text-sm sm:text-xl">{t('pricing.proName', { defaultValue: 'Pro' })}</div>
              <div className="text-sm sm:text-2xl font-bold">{symbol}{amount}<span className="hidden sm:inline text-sm font-medium opacity-80">{t('pricing.month', { defaultValue: '/month' })}</span></div>
              <a href="/?signup=1" className="hidden sm:inline-flex items-center justify-center rounded-full px-4 py-2 text-[13px] lg:whitespace-nowrap font-bold text-white hover:opacity-90 transition" style={{ background: 'var(--tomato, #FF5533)' }} data-cmp-cta="pro">
                {t('pricing.cmp.tryPro', { defaultValue: 'Start free, upgrade anytime' })}
              </a>
            </div>
          </div>

          {/* Areas and features */}
          {GROUPS.map((g) => (
            <div key={g.key} ref={(el) => { groupEls.current[g.key] = el; }} data-cmp-group={g.key}>
              <div className={COLS}>
                <h3 className="pt-7 pb-2 text-lg font-bold">{t(`pricing.cmp.g.${g.key}`, { defaultValue: g.en })}</h3>
                <div />
                <div style={{ background: PLUM_TINT }} />
              </div>
              {g.rows.map((r) => {
                const isOpen = open.has(r.key);
                return (
                  <div key={r.key} className={`${COLS} border-t border-black/5`} data-cmp-row={r.key}>
                    <button type="button" onClick={() => toggle(r.key)} aria-expanded={isOpen} className="flex items-start gap-2 py-4 pr-3 text-left">
                      <ChevronDown className={`w-4 h-4 mt-1 shrink-0 text-gray-400 transition ${isOpen ? 'rotate-180' : ''}`} />
                      <span className="min-w-0">
                        <span className="block text-[15px] font-semibold text-[#37352F]">{t(`pricing.cmp.r.${r.key}`, { defaultValue: r.en })}</span>
                        {isOpen && <span className="block text-sm text-gray-500 mt-1" data-cmp-desc>{t(`pricing.cmp.d.${r.key}`, { defaultValue: r.desc })}</span>}
                      </span>
                    </button>
                    <div className="flex items-start justify-center py-4">{cell(r.free, false)}</div>
                    <div className="flex items-start justify-center py-4" style={{ background: PLUM_TINT }}>{cell(r.pro, true)}</div>
                  </div>
                );
              })}
            </div>
          ))}
          <div className={COLS}><div /><div /><div className="h-4 rounded-b-2xl" style={{ background: PLUM_TINT }} /></div>
        </div>
      </div>
    </section>
  );
}
