import QRCode from 'react-qr-code';
import { ArrowLeft, Ellipsis, EllipsisVertical, Plus, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { WalletPass } from '../components/HeroCardLoop';
import { StatusIcons } from './LockScreen';

const LIME = '#B7F535', INK = '#373942';

/** A sample café's stamp card where customers keep it: Apple Wallet on an iPhone and Google Wallet on an Android phone.
 *  Drawn at real phone size (393 px wide screens) and scaled down in site.css. */
export function WalletPhones() {
  const { t } = useTranslation();
  return (
    <span className="wp-pair">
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
      <span className="wp android">
        <span className="wp-screen">
          <span className="wp-status"><b>9:41</b><StatusIcons /></span>
          <span className="wp-hole" />
          <span className="wp-appbar"><ArrowLeft size={26} /><span>Google Wallet</span><EllipsisVertical size={24} /></span>
          <span className="wp-google">
            <span className="wp-shop">
              <svg viewBox="0 0 290 90" fill="#F5F5F5"><rect x="8" y="12" width="66" height="66" rx="4" /><circle cx="140" cy="45" r="34" /><rect x="195" y="36" width="90" height="18" rx="9" transform="rotate(45 240 45)" /><rect x="195" y="36" width="90" height="18" rx="9" transform="rotate(-45 240 45)" /></svg>
              Koko Cafe
            </span>
            <span className="wp-name">Koko Cafe</span>
            <span className="wp-counts">
              <span>{t('site.what.gStamps', { defaultValue: 'Stamps' })}<b>4 / 6</b></span>
              <span>{t('site.what.gRewards', { defaultValue: 'Rewards earned' })}<b>2</b></span>
            </span>
            <span className="wp-qr"><QRCode value="https://stampfix.app" size={180} level="M" bgColor="#FFFFFF" fgColor="#000000" /></span>
            <span className="wp-code">6b2b3e75</span>
          </span>
        </span>
      </span>
    </span>
  );
}
