import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { CreditCard, KeyRound, MapPin, Palette, ScanLine, Shield, Tag, Trash2, Upload, Users } from 'lucide-react';
import type { Campaign, Location, MerchantBilling, UserCard } from '../types';
import { supabase } from '../lib/supabase';
import { isDarkColor } from '../lib/colors';
import { useToast } from './ToastProvider';
import { AppleCard, GoogleCard, type PreviewSettings } from './WalletLivePreview';
import { AccountBilling } from './AccountBilling';
import { AccountSecurity } from './AccountSecurity';
import { LocationsPanel } from './LocationsPanel';
import { StaffPanel } from './StaffPanel';
import { ComplianceSettings } from './ComplianceSettings';
import { CustomerPrivacyNoticePanel } from './CustomerPrivacyNoticePanel';
import { DangerZonePanel } from './DangerZonePanel';
import { DownloadMyDataButton } from './DownloadMyDataButton';
import { BackLink, EasyChoice, EasyField, EasyLink, EasyList, EasyMore, EasyTitle, ProPill, bigDark, bigInput, bigLine } from './easyUi';

export type SettingsSection = 'home' | 'stamping' | 'general' | 'wallet' | 'locations' | 'staff' | 'billing' | 'account' | 'privacy' | 'danger';

const CARD_BG = '#f0ece1', CARD_TEXT = '#1d3458';
const THEME = [
  ['Default', '#37352F'], ['Gray', '#9B9A97'], ['Brown', '#64473A'], ['Orange', '#D9730D'], ['Yellow', '#DFAB01'],
  ['Green', '#0F7B6C'], ['Blue', '#0B6E99'], ['Purple', '#6940A5'], ['Pink', '#AD1A72'], ['Red', '#E03E3E'],
];

interface Props {
  section: SettingsSection;
  onSection: (s: SettingsSection) => void;
  /** Back to More. */
  onBack?: () => void;
  /** Parts this person may not see. */
  hidden: string[];
  campaign: Campaign; onUpdateCampaign: (patch: Partial<Campaign>) => Promise<boolean>;
  locations: Location[]; activeLocationId: string | null;
  onAddLocation: (name: string, address?: string, latitude?: number | null, longitude?: number | null) => Promise<void>;
  onUpdateLocation: (id: string, patch: { name?: string; address?: string; latitude?: number | null; longitude?: number | null; archived?: boolean }) => Promise<void>;
  billing: MerchantBilling; country: 'DE' | 'CA' | null; cards: UserCard[]; email: string;
  onUpgrade: () => void; onSwitchStaff: () => void;
}

/** Settings: a list, and one short form behind each row. */
export function SettingsPanel(p: Props) {
  const { t } = useTranslation();
  const isPro = p.billing.plan === 'pro';
  const rows = ([
    ['general', Tag, '#475569', t('dash.st.general', { defaultValue: 'Name and reward' })],
    ['wallet', Palette, '#B45309', t('dash.easy.cardLook', { defaultValue: 'Logo and card colours' })],
    ['stamping', ScanLine, '#0EA5E9', t('dash.st.stamping', { defaultValue: 'How stamps are given' })],
    ['locations', MapPin, '#16A34A', t('dash.st.locations', { defaultValue: 'My branches' })],
    ['staff', Users, '#7C3AED', t('dash.st.staff', { defaultValue: 'My team' })],
    ['billing', CreditCard, '#EA580C', t('dash.st.billing', { defaultValue: 'Plan and payment' })],
    ['account', KeyRound, '#CA8A04', t('dash.st.account', { defaultValue: 'Email and password' })],
    ['privacy', Shield, '#0F766E', t('dash.st.privacy', { defaultValue: 'Company and privacy' })],
    ['danger', Trash2, '#DC2626', t('dash.st.danger', { defaultValue: 'Delete my account' })],
  ] as const).filter(([id]) => !(id === 'staff' && p.hidden.includes('STAFF')) && !(id === 'locations' && p.hidden.includes('LOCATIONS')));
  const settings = t('dash.st.title', { defaultValue: 'Settings' });
  const row = rows.find(([id]) => id === p.section);

  if (!row) return (
    <div className="max-w-xl" data-settings>
      {p.onBack && <BackLink label={t('dash.easy.more', { defaultValue: 'More' })} onClick={p.onBack} />}
      <EasyTitle>{settings}</EasyTitle>
      <EasyList>
        {rows.map(([id, icon, tint, label]) => (
          <EasyLink key={id} icon={icon} tint={tint} label={label} testId={`set-${id}`} onClick={() => p.onSection(id)}
            badge={!isPro && (id === 'staff' || id === 'wallet') ? <ProPill /> : undefined} />
        ))}
      </EasyList>
    </div>
  );

  const back = () => p.onSection('home');
  // These open further screens of their own, with their own way back.
  if (row[0] === 'locations') return <LocationsPanel title={row[3]} backLabel={settings} onBack={back} locations={p.locations} activeLocationId={p.activeLocationId} onAdd={p.onAddLocation} onUpdate={p.onUpdateLocation} isPro={isPro} onUpgrade={p.onUpgrade} />;
  if (row[0] === 'staff' && isPro) return <StaffPanel title={row[3]} backLabel={settings} onBack={back} campaignId={p.campaign.id} onSwitchStaff={p.onSwitchStaff} />;
  return (
    <div className={row[0] === 'wallet' ? 'max-w-4xl' : 'max-w-xl'} data-settings={row[0]}>
      <BackLink label={settings} onClick={back} />
      <EasyTitle>{row[3]}</EasyTitle>
      {row[0] === 'general' && <NameReward campaign={p.campaign} onSave={p.onUpdateCampaign} onDone={back} />}
      {row[0] === 'wallet' && <CardLook campaign={p.campaign} onSave={p.onUpdateCampaign} onDone={back} isPro={isPro} onUpgrade={p.onUpgrade} />}
      {row[0] === 'stamping' && <Stamping campaign={p.campaign} locations={p.locations} onSave={p.onUpdateCampaign} onDone={back} />}
      {row[0] === 'staff' && <GetPro text={t('dash.st.staffPro', { defaultValue: 'Give everyone their own PIN and see who gave which stamp.' })} onUpgrade={p.onUpgrade} />}
      {row[0] === 'billing' && <AccountBilling billing={p.billing} country={p.country} cards={p.cards} />}
      {row[0] === 'account' && <AccountSecurity currentEmail={p.email} />}
      {row[0] === 'privacy' && (
        <div className="space-y-3">
          <EasyMore label={t('dash.st.company', { defaultValue: 'My company details' })} testId="company"><ComplianceSettings merchantId={p.campaign.merchantId} /></EasyMore>
          <EasyMore label={t('dash.st.notice', { defaultValue: 'Privacy text for my customers' })} testId="notice">
            <CustomerPrivacyNoticePanel campaign={p.campaign} onUpdated={(c) => p.onUpdateCampaign({ customerPrivacyNotice: c.customerPrivacyNotice })} />
          </EasyMore>
          <EasyMore label={t('dash.st.data', { defaultValue: 'Download my data' })} testId="data">
            <p className="text-sm leading-snug text-gray-600">{t('dash.st.dataText', { defaultValue: 'One file with your account, customers and stamps.' })}</p>
            <DownloadMyDataButton variant="merchant" />
          </EasyMore>
        </div>
      )}
      {row[0] === 'danger' && <DangerZonePanel businessName={p.campaign.businessName} billing={p.billing} onGoToBilling={() => p.onSection('billing')} />}
    </div>
  );
}

/** What Pro adds here, in one sentence and one button. */
export function GetPro({ text, onUpgrade }: { text: string; onUpgrade: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="rounded-3xl border notion-border bg-white p-5" data-get-pro>
      <ProPill />
      <p className="mt-3 mb-4 text-[15px] leading-snug">{text}</p>
      <button type="button" onClick={onUpgrade} className={bigDark}>{t('dash.st.getPro', { defaultValue: 'Get Pro' })}</button>
    </div>
  );
}

type FormProps = { campaign: Campaign; onSave: (patch: Partial<Campaign>) => Promise<boolean>; onDone: () => void };

/** One form: its fields, and a Save button that goes back to the list. */
function Form({ patch, valid = true, onSave, onDone, children }: { patch: Partial<Campaign>; valid?: boolean; onSave: FormProps['onSave']; onDone: () => void; children: ReactNode }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  return (
    <form onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true);
      const ok = await onSave(patch); // a failure is reported by the save itself
      setBusy(false);
      if (ok) { toast.success(t('dash.easy.saved', { defaultValue: 'Saved' })); onDone(); }
    }}>
      <div className="space-y-5">
        {children}
        <button type="submit" disabled={busy || !valid} data-save className={bigDark}>{t('dash.easy.save', { defaultValue: 'Save' })}</button>
      </div>
    </form>
  );
}

function NameReward({ campaign, onSave, onDone }: FormProps) {
  const { t } = useTranslation();
  const [name, setName] = useState(campaign.businessName);
  const [reward, setReward] = useState(campaign.offerTitle);
  const [stamps, setStamps] = useState(campaign.maxStamps);
  const [colour, setColour] = useState(campaign.primaryColor);
  return (
    <Form patch={{ businessName: name.trim(), offerTitle: reward.trim(), maxStamps: stamps, primaryColor: colour }} valid={!!name.trim() && !!reward.trim()} onSave={onSave} onDone={onDone}>
      <EasyField label={t('dash.st.shopName', { defaultValue: 'Name of my shop' })}>
        <input value={name} onChange={(e) => setName(e.target.value)} className={bigInput} data-f="name" />
      </EasyField>
      <EasyField label={t('dash.st.reward', { defaultValue: 'What customers get' })}>
        <input value={reward} onChange={(e) => setReward(e.target.value)} placeholder={t('dash.st.rewardPh', { defaultValue: 'Free coffee' })} className={bigInput} data-f="reward" />
      </EasyField>
      <div>
        <p className="text-sm font-semibold">{t('dash.st.stamps', { defaultValue: 'After how many stamps?' })}</p>
        <div className="mt-1.5 flex flex-wrap gap-2" role="radiogroup">
          {[...new Set([4, 5, 6, 7, 8, campaign.maxStamps])].sort((a, b) => a - b).map((n) => (
            <button key={n} type="button" role="radio" aria-checked={stamps === n} onClick={() => setStamps(n)} data-stamps={n}
              className={`w-11 h-11 rounded-full border text-[15px] font-medium transition ${stamps === n ? 'bg-[#637BEC] border-[#637BEC] text-white' : 'bg-white border-[#E1E3EA] hover:border-gray-400'}`}>{n}</button>
          ))}
        </div>
        <p className="mt-2 text-sm leading-snug text-gray-600">{t('dash.st.newOnly', { defaultValue: 'Customers who already have a card finish it first. After that, the new reward counts.' })}</p>
      </div>
      <EasyMore label={t('dash.easy.moreOptions', { defaultValue: 'More options' })}>
        <EasyField label={t('dash.st.theme', { defaultValue: 'Colour of my shop' })}>
          <select value={colour} onChange={(e) => setColour(e.target.value)} className={bigInput}>
            {THEME.map(([n, hex]) => <option key={hex} value={hex}>{t(`dash.color.${n.toLowerCase()}`, { defaultValue: n })}</option>)}
          </select>
        </EasyField>
      </EasyMore>
    </Form>
  );
}

function Colour({ label, value, onChange }: { label: string; value: string; onChange: (hex: string) => void }) {
  return (
    <label className="flex items-center justify-between gap-4 text-[15px] font-medium">{label}
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="w-16 h-11 shrink-0 cursor-pointer rounded-xl border border-[#E1E3EA] bg-white p-1" />
    </label>
  );
}

function CardLook({ campaign, onSave, onDone, isPro, onUpgrade }: FormProps & { isPro: boolean; onUpgrade: () => void }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [d, setD] = useState({ backgroundColor: campaign.backgroundColor, cardTextColor: campaign.cardTextColor, logoColor: campaign.logoColor, logoImage: campaign.logoImage, logoMode: campaign.logoMode ?? 'stampfix' });
  const [phone, setPhone] = useState<'iphone' | 'android'>('iphone');
  const [uploading, setUploading] = useState(false);
  const set = (patch: Partial<typeof d>) => setD((prev) => ({ ...prev, ...patch }));
  const bg = d.backgroundColor || CARD_BG;
  const preview: PreviewSettings = { businessName: campaign.businessName, offerTitle: campaign.offerTitle, maxStamps: campaign.maxStamps, logoText: campaign.logoText, ...d };

  const upload = async (file?: File) => {
    if (!file) return;
    const bad = t('dash.st.logoBad', { defaultValue: 'Please choose a square PNG picture, at least 200 × 200 and under 1 MB.' });
    if (file.type !== 'image/png' || file.size > 1024 * 1024) { toast.error(bad); return; }
    // Too small a logo is blurry on the card.
    const url = URL.createObjectURL(file);
    const big = await new Promise<boolean>((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img.naturalWidth >= 200 && img.naturalHeight >= 200);
      img.onerror = () => resolve(false);
      img.src = url;
    });
    URL.revokeObjectURL(url);
    if (!big) { toast.error(bad); return; }
    setUploading(true);
    try {
      const path = `${campaign.id}/logo.png`;
      const { error } = await supabase.storage.from('merchant-logos').upload(path, file, { upsert: true, contentType: 'image/png', cacheControl: '3600' });
      if (error) throw error;
      // The date makes Apple, Google and browsers fetch it again.
      set({ logoImage: `${supabase.storage.from('merchant-logos').getPublicUrl(path).data.publicUrl}?v=${Date.now()}` });
    } catch (e) {
      console.error('[logo upload] failed:', e);
      toast.error(t('dash.st.logoFail', { defaultValue: 'That didn’t work. Please try again.' }));
    } finally { setUploading(false); }
  };

  return (
    <div className="grid lg:grid-cols-2 gap-6 lg:gap-10 items-start">
      <div className="md:order-2 md:sticky md:top-6" data-card-preview>
        <div className="flex justify-center gap-2 mb-4" role="radiogroup">
          {([['iphone', 'iPhone'], ['android', 'Android']] as const).map(([id, label]) => (
            <button key={id} type="button" role="radio" aria-checked={phone === id} onClick={() => setPhone(id)}
              className={`rounded-full border px-4 py-2 text-sm font-medium ${phone === id ? 'bg-[#373942] border-[#373942] text-white' : 'bg-white border-[#E1E3EA]'}`}>{label}</button>
          ))}
        </div>
        {phone === 'iphone' ? <AppleCard s={preview} /> : <GoogleCard s={preview} />}
      </div>
      {!isPro ? <GetPro text={t('dash.st.lookPro', { defaultValue: 'With Pro, your card gets your own logo and colours.' })} onUpgrade={onUpgrade} /> : (
        <Form patch={d} valid={!uploading} onSave={onSave} onDone={onDone}>
          <div className="space-y-3 rounded-3xl border notion-border bg-white p-4">
            <Colour label={t('dash.st.cBg', { defaultValue: 'Card' })} value={bg} onChange={(v) => set({ backgroundColor: v })} />
            <Colour label={t('dash.st.cText', { defaultValue: 'Text (iPhone only)' })} value={d.cardTextColor || CARD_TEXT} onChange={(v) => set({ cardTextColor: v })} />
            {d.logoMode === 'stampfix' && <Colour label={t('dash.st.cLogo', { defaultValue: 'Symbol' })} value={d.logoColor || (isDarkColor(bg) ? '#FFFFFF' : '#111827')} onChange={(v) => set({ logoColor: v })} />}
            <button type="button" onClick={() => set({ backgroundColor: CARD_BG, cardTextColor: CARD_TEXT, logoColor: null })} className="text-sm font-medium text-gray-600 underline underline-offset-2">{t('dash.st.reset', { defaultValue: 'Use the normal colours' })}</button>
          </div>
          <div>
            <p className="mb-1.5 text-sm font-semibold">{t('dash.st.logo', { defaultValue: 'Next to my name' })}</p>
            <EasyChoice testId="logo" value={d.logoMode} onChange={(logoMode) => set({ logoMode })} options={[
              { id: 'stampfix', label: t('dash.st.logoMark', { defaultValue: 'The Stampfix symbol' }) },
              { id: 'custom', label: t('dash.st.logoOwn', { defaultValue: 'My own logo' }) },
              { id: 'none', label: t('dash.st.logoNone', { defaultValue: 'Nothing' }) },
            ]} />
          </div>
          {d.logoMode === 'custom' && (
            <div>
              <label className={`${bigLine} cursor-pointer`}>
                <Upload className="w-5 h-5" />{uploading ? t('dash.st.uploading', { defaultValue: 'One moment…' }) : d.logoImage ? t('dash.st.otherLogo', { defaultValue: 'Choose another picture' }) : t('dash.st.pickLogo', { defaultValue: 'Choose a picture' })}
                <input type="file" className="hidden" accept="image/png" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; upload(f); }} />
              </label>
              <p className="mt-1.5 text-sm text-gray-600">{t('dash.st.logoHint', { defaultValue: 'Square PNG, at least 200 × 200.' })}</p>
            </div>
          )}
        </Form>
      )}
    </div>
  );
}

function Stamping({ campaign, locations, onSave, onDone }: FormProps & { locations: Location[] }) {
  const { t } = useTranslation();
  const [mode, setMode] = useState(campaign.stampingMode ?? 'scanner');
  const [radius, setRadius] = useState(String(campaign.selfServeRadius ?? 100));
  const [code, setCode] = useState(campaign.stampCode ?? '');
  // Customers must be near the shop, so a branch without a place on the map can't give stamps.
  const unmapped = locations.filter((l) => !l.archived && (l.latitude == null || l.longitude == null));
  return (
    <Form patch={{ stampingMode: mode, selfServeRadius: Math.max(30, Math.min(1000, Number(radius) || 100)), stampCode: code }} onSave={onSave} onDone={onDone}>
      <EasyChoice testId="stamping" value={mode} onChange={setMode} options={[
        { id: 'scanner', label: t('dash.st.weScan', { defaultValue: 'We scan the customer' }), text: t('dash.st.weScanText', { defaultValue: 'You need a phone or tablet at the counter.' }) },
        { id: 'self_serve', label: t('dash.st.theyScan', { defaultValue: 'The customer scans us' }), text: t('dash.st.theyScanText', { defaultValue: 'They scan your printed QR code. It only works in your shop.' }) },
      ]} />
      {mode === 'self_serve' && <>
        {unmapped.length > 0 && (
          <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm leading-snug text-amber-900">
            {t('dash.st.noAddress', { names: unmapped.map((l) => l.name).join(', '), defaultValue: '{{names}} has no address yet. Add it under “My branches”, or customers can’t collect stamps there.' })}
          </p>
        )}
        <EasyMore label={t('dash.easy.moreOptions', { defaultValue: 'More options' })}>
          <EasyField label={t('dash.st.code', { defaultValue: 'Secret code for extra stamps' })} hint={t('dash.st.codeHint', { defaultValue: 'Tell it to a customer who bought more than one thing.' })}>
            <input value={code} maxLength={4} inputMode="numeric" placeholder="4821" onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} className={`${bigInput} max-w-[9rem] tracking-widest`} />
          </EasyField>
          <EasyField label={t('dash.st.radius', { defaultValue: 'How close must they be? (metres)' })} hint={t('dash.st.radiusHint', { defaultValue: '100 works for most shops.' })}>
            <input type="number" min={30} max={1000} value={radius} onChange={(e) => setRadius(e.target.value)} className={`${bigInput} max-w-[9rem]`} />
          </EasyField>
        </EasyMore>
      </>}
    </Form>
  );
}
