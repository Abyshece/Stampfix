import { useState } from 'react';
import type { Campaign } from '../types';
import { updateCampaign } from '../lib/db';
import { useToast } from './ToastProvider';
import { useTranslation } from 'react-i18next';
import { bigDark, bigInput } from './easyUi';

interface CustomerPrivacyNoticeProps {
  campaign: Campaign;
  onUpdated: (campaign: Campaign) => void;
}

/**
 * Lets the merchant write their own customer-facing privacy notice.
 * This is what customers see at signup when they click "privacy notice".
 *
 * GDPR positions the merchant as the data controller for their customer
 * relationship — they're the ones collecting names/emails for their own
 * loyalty program. Stampfix is the processor. So the merchant needs
 * their own privacy notice, separate from Stampfix's platform policy.
 *
 * If the merchant leaves this blank, customers see a generic fallback
 * that points back to Stampfix's general privacy policy plus a brief
 * description of how their data is used.
 */
export function CustomerPrivacyNoticePanel({ campaign, onUpdated }: CustomerPrivacyNoticeProps) {
  const { t } = useTranslation();
  const [text, setText] = useState(campaign.customerPrivacyNotice ?? '');
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await updateCampaign(campaign.id, {
        customerPrivacyNotice: text.trim() || null,
      });
      onUpdated(updated);
      toast.success(t('dash.easy.saved', { defaultValue: 'Saved' }));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('dash.easy.saveError', { defaultValue: 'That didn’t save. Please try again.' }));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); handleSave(); }}>
      <p className="text-sm leading-snug text-gray-600">{t('dash.notice.text', { defaultValue: 'Customers can read this when they join. Leave it empty and we show our own text.' })}</p>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} aria-label={t('dash.st.notice', { defaultValue: 'Privacy text for my customers' })}
        placeholder={t('dash.notice.ph', { defaultValue: 'We use your name and email for our stamp card. We don’t give them to anyone else. Write to us to have them deleted.' })} className={`${bigInput} resize-none leading-relaxed`} />
      <button type="submit" disabled={saving} data-save className={bigDark}>{t('dash.easy.save', { defaultValue: 'Save' })}</button>
    </form>
  );
}
