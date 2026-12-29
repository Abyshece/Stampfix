import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { BadgePercent, BookOpen, Settings, LifeBuoy, LogOut, Megaphone, Printer, Shield, UserPlus, Users } from 'lucide-react';
import { EasyLink, EasyList, EasyPills, EasyTitle } from './easyUi';

export type MoreItem = 'CUSTOMERS' | 'OFFERS' | 'DEALS' | 'QR' | 'SETTINGS' | 'GUIDE' | 'ADMIN' | 'SIGNUP';

/** More: ask us to do it, and everything that isn't needed every day. */
export function MorePanel({ items, onOpen, onAsk, onLogout, email, children }: {
  /** What this person may see. */
  items: MoreItem[]; onOpen: (id: MoreItem) => void; onAsk: () => void; onLogout: () => void; email?: string;
  /** Under the list: light or dark, and the invitation. */
  children?: ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const rows = ([
    ['CUSTOMERS', Users, '#0F766E', t('dash.nav.customers', { defaultValue: 'Customers' })],
    ['OFFERS', Megaphone, '#DB2777', t('dash.easy.sendOffer', { defaultValue: 'Send an offer' })],
    ['DEALS', BadgePercent, '#EA580C', t('dash.nav.deals', { defaultValue: 'Deals' })],
    ['QR', Printer, '#7C3AED', t('dash.easy.qr', { defaultValue: 'Print my QR code' })],
    ['SETTINGS', Settings, '#B45309', t('dash.easy.plan', { defaultValue: 'Settings' })],
    ['GUIDE', BookOpen, '#2563EB', t('dash.easy.guide', { defaultValue: 'How it works' })],
    ['ADMIN', Shield, '#475569', t('dash.nav.admin', { defaultValue: 'Admin' })],
    ['SIGNUP', UserPlus, '#475569', t('dash.signupPreview.open', { defaultValue: 'See the onboarding as a new shop' })],
  ] as const).filter(([id]) => items.includes(id));
  return (
    <div data-more>
      <EasyTitle>{t('dash.easy.more', { defaultValue: 'More' })}</EasyTitle>
      <div className="grid lg:grid-cols-2 gap-4 items-start">
        <div className="lg:order-2 rounded-2xl bg-[#37352F] text-white p-5" data-do-it>
          <div className="flex items-center gap-2.5 text-base font-semibold"><LifeBuoy className="w-6 h-6 shrink-0" />{t('dash.easy.doIt', { defaultValue: 'Do it for me' })}</div>
          <p className="mt-2 text-sm leading-snug text-white/85">{t('dash.easy.doItText', { defaultValue: 'Tell us what you want. We do it for you.' })}</p>
          <button type="button" onClick={onAsk} data-write-us
            className="mt-4 w-full rounded-2xl min-h-[48px] px-4 text-[15px] font-medium bg-white text-[#37352F] hover:bg-[#F1F1EF] transition">{t('dash.easy.writeUs', { defaultValue: 'Write to us' })}</button>
        </div>
        <div className="space-y-4 min-w-0">
          <EasyList>
            {rows.map(([id, icon, tint, label]) => <EasyLink key={id} icon={icon} tint={tint} label={label} onClick={() => onOpen(id)} testId={id} />)}
            <EasyLink icon={LogOut} tint="#DC2626" label={t('dash.nav.logout', { defaultValue: 'Log out' })} text={email} onClick={onLogout} testId="LOGOUT" />
          </EasyList>
          <EasyPills value={i18n.language?.startsWith('de') ? 'de' : 'en'} label={t('dash.sticker.language', { defaultValue: 'Language' })} options={[['en', 'English'], ['de', 'Deutsch']]} testId="language"
            onChange={(l) => { void i18n.changeLanguage(l); try { localStorage.setItem('lang', l); } catch { /* ignore */ } }} />
          {children}
        </div>
      </div>
    </div>
  );
}
