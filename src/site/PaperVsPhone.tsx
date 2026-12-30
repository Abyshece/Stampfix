import { Check, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { WalletPhone } from './WalletPhone';

/** Top of the stamp cards page: the old paper card on the left, the same card in the customer's iPhone on the right. */
export function PaperVsPhone() {
  const { t } = useTranslation();
  const k = (key: string, en: string) => t(`products.stamps.vs.${key}`, { defaultValue: en });
  return (
    <div className="pp-vs">
      <div className="old">
        <div className="pp-paper" role="img" aria-label={k('altPaper', 'A creased paper coffee card with three holes punched')}>
          <b>{k('card', 'COFFEE CARD')}</b>
          <span className="holes">{Array.from({ length: 10 }, (_, i) => <i key={i} className={i < 3 ? 'punched' : undefined}>{i === 9 && k('free', 'FREE')}</i>)}</span>
          <small>{k('deal', 'Buy 9 coffees, get the 10th free')}</small>
        </div>
        <ul>
          <li><X size={20} aria-hidden="true" />{k('old0', 'Forgotten at home')}</li>
          <li><X size={20} aria-hidden="true" />{k('old1', 'You never know who came')}</li>
          <li><X size={20} aria-hidden="true" />{k('old2', 'No way to reach anyone')}</li>
        </ul>
      </div>
      <div className="new">
        <div role="img" aria-label={k('altPhone', 'The same card in Apple Wallet on an iPhone')}><WalletPhone /></div>
        <ul>
          <li><Check size={20} aria-hidden="true" />{k('new0', 'Always with them')}</li>
          <li><Check size={20} aria-hidden="true" />{k('new1', 'You see every visit')}</li>
          <li><Check size={20} aria-hidden="true" />{k('new2', 'You can send offers')}</li>
        </ul>
      </div>
    </div>
  );
}
