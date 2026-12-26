import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { signOut } from '../lib/auth';
import { deleteMyAccount } from '../lib/db';
import type { MerchantBilling } from '../types';
import { useTranslation } from 'react-i18next';
import { EasyField, bigBtn, bigDark, bigInput } from './easyUi';

/**
 * Delete my account (GDPR Article 17). Typing the shop's name is the check, and
 * delete_my_account() refuses while the Stripe subscription is still running.
 */
export function DangerZonePanel({
  businessName,
  billing,
  onGoToBilling,
}: {
  businessName: string;
  billing: MerchantBilling;
  onGoToBilling: () => void;
}) {
  const { t } = useTranslation();
  const [typedName, setTypedName] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Best-effort client-side check. The backend re-checks authoritatively.
  // We treat 'pro' plan with any active sub status as blocking.
  const hasActiveSubscription = billing.plan === 'pro' && !!billing.stripeSubscriptionId;

  const handleDelete = async () => {
    setDeleting(true);
    setError(null);
    try {
      const result = await deleteMyAccount();
      if (!result.success) {
        // Backend blocked (e.g. subscription still active despite client check)
        setError(result.message ?? t('dash.danger.couldNotDelete', { defaultValue: 'Could not delete account.' }));
        setDeleting(false);
        return;
      }
      // Sign out and redirect to home. The merchant's row is now status='deleted'.
      await signOut();
      window.location.href = '/';
    } catch (e) {
      setError(e instanceof Error ? e.message : t('dash.danger.couldNotDelete', { defaultValue: 'Could not delete account.' }));
      setDeleting(false);
    }
  };

  if (hasActiveSubscription) return (
    <div className="space-y-5">
      <p className="text-[15px] leading-snug">{t('dash.del.first', { defaultValue: 'You are paying for Pro. Cancel it first, or you keep paying.' })}</p>
      <button type="button" onClick={onGoToBilling} data-go-billing className={bigDark}>{t('dash.st.billing', { defaultValue: 'Plan and payment' })}</button>
    </div>
  );
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); handleDelete(); }}>
      <p className="text-[15px] leading-snug">{t('dash.del.text', { defaultValue: 'Your shop, all customers and all their stamps are gone for good. You can’t undo this.' })}</p>
      <EasyField label={t('dash.del.type', { name: businessName, defaultValue: 'To be sure, type: {{name}}' })}>
        <input value={typedName} onChange={(e) => setTypedName(e.target.value)} disabled={deleting} autoComplete="off" className={bigInput} />
      </EasyField>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
      <button type="submit" disabled={deleting || typedName !== businessName} data-delete-forever className={`${bigBtn} bg-red-600 text-white hover:bg-red-700`}>
        {deleting && <Loader2 className="w-5 h-5 animate-spin" />}{t('dash.del.yes', { defaultValue: 'Delete for good' })}
      </button>
    </form>
  );
}
