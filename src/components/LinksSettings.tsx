import { useState, type MutableRefObject } from 'react';
import { updateCampaign } from '../lib/db';
import type { Campaign } from '../types';
import { useTranslation } from 'react-i18next';
import { bigInput } from './easyUi';

// Keep these keys in sync with the wallet functions (generate-apple-pass /
// sync-wallet-object) which read the same keys from campaign.social_links.
const LINK_FIELDS: { key: string; label: string; placeholder: string }[] = [
  { key: 'website',   label: 'Website',      placeholder: 'yourbusiness.com' },
  { key: 'googleReview', label: 'Leave a review', placeholder: 'Your Google review link' },
  { key: 'order',     label: 'Order online', placeholder: 'order.yourbusiness.com' },
  { key: 'delivery',  label: 'Delivery',     placeholder: 'Lieferando / Uber Eats / DoorDash link' },
  { key: 'instagram', label: 'Instagram',    placeholder: 'instagram.com/yourbusiness' },
  { key: 'facebook',  label: 'Facebook',     placeholder: 'facebook.com/yourbusiness' },
  { key: 'tiktok',    label: 'TikTok',       placeholder: 'tiktok.com/@yourbusiness' },
  { key: 'linkedin',  label: 'LinkedIn',     placeholder: 'linkedin.com/company/yourbusiness' },
];

/** Adds https:// to a bare domain so the link is tappable in the wallet. */
export function normalizeLink(v: string): string { return normalize(v); }
function normalize(v: string): string {
  const t = v.trim();
  if (!t) return '';
  if (/^https?:\/\//i.test(t) || /^(mailto:|tel:)/i.test(t)) return t;
  return `https://${t}`;
}

/** Many people type only their name (kokocafe or @kokocafe) instead of a link. */
const PROFILE: Record<string, string> = { instagram: 'instagram.com/', facebook: 'facebook.com/', tiktok: 'tiktok.com/@', linkedin: 'linkedin.com/company/' };
function profileLink(key: string, v: string): string {
  const name = v.trim().replace(/^@/, '');
  return PROFILE[key] && name && !/[/:\s]/.test(name) && !/\.com$/i.test(name) ? `https://${PROFILE[key]}${name}` : normalize(v);
}

/** The link fields of one group (My page > Website, My page > Instagram). The page's own button saves. */
export function LinksSettings({ campaign, onUpdated, keys, disabled, saveRef }: {
  campaign: Campaign;
  onUpdated: (c: Campaign) => void;
  /** The fields to show; the others are kept as they are. */
  keys: string[];
  disabled?: boolean;
  saveRef: MutableRefObject<(() => Promise<boolean>) | null>;
}) {
  const { t } = useTranslation();
  const [links, setLinks] = useState<Record<string, string>>(campaign.socialLinks ?? {});
  const [err, setErr] = useState<string | null>(null);

  saveRef.current = async () => {
    setErr(null);
    try {
      const cleaned: Record<string, string> = {};
      for (const f of LINK_FIELDS) {
        const v = profileLink(f.key, (keys.includes(f.key) ? links : campaign.socialLinks ?? {})[f.key] ?? '');
        if (v) cleaned[f.key] = v;
      }
      onUpdated(await updateCampaign(campaign.id, { socialLinks: cleaned }));
      return true;
    } catch (e) {
      setErr(e instanceof Error ? e.message : t('dash.links.errSave', { defaultValue: 'Could not save your links' }));
      return false;
    }
  };

  return (
    <div className="space-y-4">
      {LINK_FIELDS.filter((f) => keys.includes(f.key)).map((f) => (
        <label key={f.key} className="block text-sm font-semibold">{t(`dash.links.${f.key}`, { defaultValue: f.label })}
          <input type="url" inputMode="url" value={links[f.key] ?? ''} disabled={disabled} onChange={(e) => setLinks((p) => ({ ...p, [f.key]: e.target.value }))}
            placeholder={t(`dash.links.${f.key}Ph`, { defaultValue: f.placeholder })} className={`${bigInput} mt-1.5 font-normal`} />
        </label>
      ))}
      {err && <p className="text-sm text-red-600" role="alert">{err}</p>}
    </div>
  );
}
