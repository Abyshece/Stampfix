import { useTranslation } from 'react-i18next';

/** The signal, Wi-Fi and battery signs in a phone's status bar. */
export const StatusIcons = () => (
  <svg width="78" height="14" viewBox="0 0 78 14" fill="currentColor">
    <rect x="0" y="8" width="3.4" height="5" rx="1" /><rect x="5" y="5.5" width="3.4" height="7.5" rx="1" /><rect x="10" y="3" width="3.4" height="10" rx="1" /><rect x="15" y="0" width="3.4" height="13" rx="1" />
    <path d="M34 2.6c2.5 0 4.8 1 6.5 2.6l1.3-1.4A11.3 11.3 0 0 0 34 .7c-3 0-5.8 1.2-7.8 3.100l1.3 1.400A9.4 9.4 0 0 1 34 2.600Zm0 4.200c1.4 0 2.6.5 3.6 1.400l1.3-1.400A7.2 7.2 0 0 0 34 4.900c-1.9 0-3.6.7-4.9 1.900l1.3 1.400c1-.9 2.2-1.4 3.6-1.400Zm2 3.100a3 3 0 0 0-4 0l2 2.2 2-2.200Z" />
    <rect x="50.5" y=".5" width="23" height="12" rx="3.8" fill="none" stroke="currentColor" opacity=".45" /><rect x="52" y="2" width="20" height="9" rx="2.5" /><path d="M75 4.500v4c.8-.3 1.4-1.1 1.4-2s-.6-1.7-1.4-2Z" opacity=".5" />
  </svg>
);

/** An iPhone lock screen with one message from a sample café, at real iPhone sizes (393 px wide, scaled down in site.css). */
export function LockScreen() {
  const { t, i18n } = useTranslation();
  const today = new Intl.DateTimeFormat(i18n.language === 'de' ? 'de-DE' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  return (
    <span className="ls-phone">
      <span className="ls-screen">
        <img src="/brand/photos/croissant.webp" alt="" loading="lazy" />
        <span className="ls-status">
          <b>9:41</b>
          <StatusIcons />
        </span>
        <span className="ls-island" />
        <span className="ls-date">{today}</span>
        <span className="ls-time">9:41</span>
        <span className="ls-note">
          <svg width="40" height="40" viewBox="0 0 40 40">
            <rect width="40" height="40" rx="10" fill="#B4532A" />
            <g fill="none" stroke="#FFF3E2" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 17h15v6a6 6 0 0 1-6 6h-3a6 6 0 0 1-6-6v-6Z" /><path d="M26 19h1.500a3 3 0 0 1 0 6H26M15.5 13.500c-1.2-1.5 1.2-2.3 0-4M21 13.500c-1.2-1.5 1.2-2.3 0-4" /></g>
          </svg>
          <span><b>Koko Cafe <small>{t('site.what.now', { defaultValue: 'now' })}</small></b>{t('site.what.note', { defaultValue: 'Your free coffee is waiting. Show your card at the counter!' })}</span>
        </span>
      </span>
    </span>
  );
}
