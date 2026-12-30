import { Ellipsis, Plus, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { WalletPass } from '../components/HeroCardLoop';
import { StatusIcons } from './LockScreen';

const LIME = '#B7F535', INK = '#373942';

/** A sample café's stamp card where customers keep it: Apple Wallet on an iPhone.
 *  Drawn at real phone size (393 px wide screen) and scaled down in site.css. */
export function WalletPhone() {
  const { t } = useTranslation();
  return (
    <span className="wp">
      <span className="wp-screen">
        <span className="wp-status"><b>9:41</b><StatusIcons /></span>
        <span className="wp-island" />
        <span className="wp-title">Wallet</span>
        <span className="wp-tools"><span><Plus size={22} /></span><span><Search size={21} /><Ellipsis size={22} /></span></span>
        <span className="wp-other bank"><span>{t('site.what.bankCard', { defaultValue: 'Bank card' })}</span><span>•••• 1197</span></span>
        <span className="wp-other"><span>{t('site.what.boardingPass', { defaultValue: 'Boarding pass' })}</span><span>FRA → YVR</span></span>
        <span className="wp-pass"><WalletPass spec={{ bg: LIME, mark: INK, text: INK, name: 'Koko Cafe', reward: t('site.what.freeCoffee', { defaultValue: 'A free coffee' }), stamps: 4 }} /></span>
      </span>
    </span>
  );
}
