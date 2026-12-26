import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const CHECK_EVERY_MS = 3000;
const MAX_CHECKS = 40;

/**
 * Neither wallet tells the web page that the card was added, so after the
 * customer taps "Add" we ask our server until it has seen the card arrive.
 * Checks pause while the page is in the background (the wallet is in front).
 */
export function useWalletAdded(check: () => Promise<boolean>) {
  const [watching, setWatching] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!watching) return;
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;
    let checks = 0;
    const next = () => { timer = setTimeout(run, CHECK_EVERY_MS); };
    const run = async () => {
      if (document.hidden) return next();
      checks += 1;
      const ok = await check().catch(() => false);
      if (cancelled) return;
      if (ok) setAdded(true);
      if (ok || checks >= MAX_CHECKS) setWatching(false);
      else next();
    };
    next();
    return () => { cancelled = true; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watching]);

  return { added, watch: () => setWatching(true), dismiss: () => setAdded(false) };
}

/** Shown once the card is in the wallet: where to find it and what it is for. */
export function WalletAddedModal({ walletName, openUrl, onDismiss }: {
  walletName: string;
  /** Opens the wallet app. Leave out on devices that have no wallet app. */
  openUrl?: string;
  onDismiss: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-6" onClick={onDismiss}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="wallet-added-title"
        className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 text-center text-[#37352F]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-green-100 text-green-700 flex items-center justify-center">
          <Check className="w-6 h-6" />
        </div>
        <h2 id="wallet-added-title" className="text-xl font-serif-display font-semibold mb-2">
          {t('cust.wallet.addedTitle', { defaultValue: 'Your card is in your wallet' })}
        </h2>
        <p className="text-gray-600 text-sm mb-5">
          {t('cust.wallet.addedBody', { wallet: walletName, defaultValue: "Open the {{wallet}} app on your phone and you'll see your card. Show it at the counter on every visit to collect your stamps." })}
        </p>
        {openUrl && (
          <a href={openUrl} className="block w-full bg-[#37352F] text-white py-3 rounded-lg font-medium hover:bg-opacity-90 transition mb-2">
            {t('cust.wallet.open', { defaultValue: 'Open Wallet app' })}
          </a>
        )}
        <button onClick={onDismiss} className="w-full py-2.5 text-sm font-medium text-gray-600 hover:text-[#37352F] transition">
          {t('cust.wallet.done', { defaultValue: 'Done' })}
        </button>
      </div>
    </div>
  );
}
