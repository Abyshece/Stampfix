import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { BadgePercent, CircleHelp, Gift, Megaphone, Printer, QrCode, Rocket, ScanLine, ShoppingBag, Store, User, Users, UtensilsCrossed, type LucideIcon } from 'lucide-react';
import { GUIDE, type GuideTarget } from '../lib/guideContent';
import { BackLink, EasyLink, EasyList, EasyMore, EasyTitle, bigDark } from './easyUi';

// How it works: pick what you want to do, see the steps, go there.
// The text lives in lib/guideContent.ts (English and German).

const LOOK: Record<string, [LucideIcon, string]> = {
  stamp: [ScanLine, '#0EA5E9'], reward: [Gift, '#16A34A'], page: [Store, '#7C3AED'], menu: [UtensilsCrossed, '#EA580C'], orders: [ShoppingBag, '#D97706'], qr: [Printer, '#475569'],
  offer: [Megaphone, '#DB2777'], customer: [User, '#0F766E'], self: [QrCode, '#2563EB'], team: [Users, '#7C3AED'], deal: [BadgePercent, '#EA580C'],
};

/** "**bold**" in the guide text. */
function rich(text: string): ReactNode {
  return text.split('**').map((part, i) => (i % 2 ? <strong key={i} className="font-semibold">{part}</strong> : part));
}

export function GuidePanel({ onOpen, canOpen, onShowTour, back, onBack }: {
  onOpen: (to: GuideTarget) => void;
  /** False for a page this person may not open (staff). */
  canOpen: (to: GuideTarget) => boolean;
  /** Opens the setup steps; left out when they can't be shown (staff). */
  onShowTour?: () => void;
  back?: string; onBack: () => void;
}) {
  const { t, i18n } = useTranslation();
  const g = GUIDE[i18n.language?.startsWith('de') ? 'de' : 'en'];
  // /guide#menu opens at that topic.
  const [id, setId] = useState(() => window.location.hash.slice(1));
  const go = (next: string) => {
    setId(next);
    window.history.replaceState(window.history.state, '', next ? `#${next}` : window.location.pathname);
    window.scrollTo(0, 0);
  };
  const title = t('dash.easy.guide', { defaultValue: 'How it works' });
  const topic = g.topics.find((x) => x.id === id);

  if (topic) return (
    <div className="max-w-xl" data-guide={topic.id}>
      <BackLink label={title} onClick={() => go('')} />
      <EasyTitle>{topic.title}</EasyTitle>
      <ol className="space-y-4">
        {topic.steps.map((s, i) => (
          <li key={s} className="flex gap-3.5 text-[15px] leading-snug">
            <span className="w-7 h-7 shrink-0 rounded-full bg-green-600 text-white text-sm font-semibold flex items-center justify-center">{i + 1}</span>
            <span className="pt-1">{rich(s)}</span>
          </li>
        ))}
      </ol>
      {topic.note && <p className="mt-5 rounded-2xl bg-[#F7F7F5] px-4 py-3 text-sm leading-snug">{topic.note}</p>}
      <button type="button" onClick={() => onOpen(topic.open.to)} data-guide-open className={`${bigDark} mt-5`}>{topic.open.label}</button>
    </div>
  );

  return (
    <div className="max-w-xl" data-guide>
      {back && <BackLink label={back} onClick={onBack} />}
      <EasyTitle>{title}</EasyTitle>
      <div className="space-y-6">
        <EasyList>
          {onShowTour && <EasyLink icon={Rocket} tint="#DC2626" testId="guide-tour" label={t('dash.guide.setup', { defaultValue: 'Set up my shop in 3 steps' })} onClick={onShowTour} />}
          {g.topics.filter((x) => canOpen(x.open.to)).map((x) => <EasyLink key={x.id} icon={LOOK[x.id]?.[0] ?? CircleHelp} tint={LOOK[x.id]?.[1] ?? '#475569'} label={x.title} testId={`guide-${x.id}`} onClick={() => go(x.id)} />)}
        </EasyList>
        <div>
          <h2 className="mb-2.5 text-[15px] font-semibold">{t('dash.guide.questions', { defaultValue: 'Questions' })}</h2>
          <div className="space-y-2.5">{g.questions.map(([q, a]) => <EasyMore key={q} label={q}><p className="text-[15px] leading-snug text-gray-600">{a}</p></EasyMore>)}</div>
        </div>
      </div>
    </div>
  );
}
