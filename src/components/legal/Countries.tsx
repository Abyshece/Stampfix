import { useTranslation } from 'react-i18next';
import { CLOSED_COUNTRIES } from '../../lib/countries';
import { LegalPage, LegalH2 } from './LegalPage';

/** Where Stampfix can be used. The Terms (section 1) point to this page. */
export function Countries() {
  const { t, i18n } = useTranslation();
  const names = new Intl.DisplayNames([i18n.language], { type: 'region' });
  return (
    <LegalPage title={t('countries.title', { defaultValue: 'Where Stampfix is available' })} lastUpdated={t('countries.date', { defaultValue: '1 January 2027' })}>
      <p>{t('countries.intro', { defaultValue: 'Stampfix is run from Canada and offered online to businesses almost everywhere in the world. You can sign up from any country that is not listed below.' })}</p>

      <LegalH2>{t('countries.closedTitle', { defaultValue: 'Not available' })}</LegalH2>
      <p>{t('countries.closedText', { defaultValue: 'Because of sanctions, or because our payment partner does not work there, businesses in these places cannot sign up:' })}</p>
      <ul className="list-disc pl-6 space-y-1">
        {CLOSED_COUNTRIES.map(([iso, name]) => <li key={iso}>{names.of(iso) ?? name}</li>)}
        <li>{t('countries.regions', { defaultValue: 'The Crimea, Donetsk and Luhansk regions' })}</li>
      </ul>

      <LegalH2>{t('countries.plansTitle', { defaultValue: 'Plans and wallets' })}</LegalH2>
      <p>{t('countries.plansText', { defaultValue: 'The Free plan is open in every other country. In some countries we may not offer the Pro plan yet, for example because of local tax rules. Apple Wallet and Google Wallet are not available everywhere; where they are missing, your customers can open their card through its web link.' })}</p>

      <p>{t('countries.ask', { defaultValue: 'Not sure about your country? Write to us at' })}{' '}
        <a href="mailto:hello@stampfix.app" className="underline">hello@stampfix.app</a>.</p>
    </LegalPage>
  );
}
