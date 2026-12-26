import { useState, useEffect, useRef } from 'react';
import { MapPin, Plus } from 'lucide-react';
import type { Location } from '../types';
import { searchAddresses, type AddressHit } from '../lib/geocode';
import { useTranslation } from 'react-i18next';
import { useToast } from './ToastProvider';
import { BackLink, EasyAsk, EasyField, EasyLink, EasyList, EasyTitle, ProPill, bigDark, bigInput } from './easyUi';

interface LocationsPanelProps {
  title: string; backLabel: string; onBack: () => void;
  locations: Location[];
  activeLocationId: string | null;
  onAdd: (name: string, address?: string, latitude?: number | null, longitude?: number | null) => Promise<void>;
  onUpdate: (
    locationId: string,
    patch: { name?: string; address?: string; latitude?: number | null; longitude?: number | null; archived?: boolean },
  ) => Promise<void>;
  /** Free plan is capped at one active location; Pro is unlimited. */
  isPro: boolean;
  onUpgrade: () => void;
}

/**
 * Address search backed by OpenStreetMap (Nominatim). The merchant picks a real
 * result so coordinates are always valid — freely typed addresses frequently
 * fail to geocode. Picking a suggestion sets the address text AND its lat/lng.
 */
function AddressAutocomplete({
  initial,
  onPick,
}: {
  initial: string;
  onPick: (label: string, lat: number | null, lng: number | null) => void;
}) {
  const { t } = useTranslation();
  const [q, setQ] = useState(initial);
  const [hits, setHits] = useState<AddressHit[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const skip = useRef(false); // suppress the search that would fire right after a pick

  useEffect(() => {
    if (skip.current) { skip.current = false; return; }
    const query = q.trim();
    if (query.length < 3) { setHits([]); return; }
    const t = setTimeout(async () => {
      setLoading(true);
      const r = await searchAddresses(query);
      setLoading(false);
      setHits(r);
      setOpen(true);
    }, 450);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <div className="relative">
      <input
        value={q}
        onChange={(e) => { setQ(e.target.value); onPick(e.target.value, null, null); }}
        onFocus={() => { if (hits.length) setOpen(true); }}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder={t('dash.loc.searchPh', { defaultValue: 'Search your address (street, city)…' })}
        className={bigInput} data-f="address"
      />
      {open && (loading || hits.length > 0) && (
        <div className="absolute z-20 mt-1 w-full max-h-56 overflow-y-auto rounded-2xl border notion-border bg-white shadow-lg">
          {loading && <div className="px-4 py-3 text-sm text-gray-400">{t('dash.loc.searching', { defaultValue: 'Searching…' })}</div>}
          {hits.map((h, i) => (
            <button
              key={i}
              type="button"
              onMouseDown={() => { skip.current = true; setQ(h.label); onPick(h.label, h.latitude, h.longitude); setOpen(false); }}
              className="w-full text-left px-4 py-3 text-sm hover:bg-gray-50 border-b notion-border last:border-b-0"
            >
              {h.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** My branches: a list, and one short form behind each row. */
export function LocationsPanel({ title, backLabel, onBack, locations, activeLocationId, onAdd, onUpdate, isPro, onUpgrade }: LocationsPanelProps) {
  const { t } = useTranslation();
  const toast = useToast();
  /** 'new', a branch's id, or the list. */
  const [openId, setOpenId] = useState<string | null>(null);
  const [d, setD] = useState<{ name: string; address: string; lat: number | null; lng: number | null }>({ name: '', address: '', lat: null, lng: null });
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const active = locations.filter((l) => !l.archived);
  const closed = locations.filter((l) => l.archived);
  const loc = locations.find((l) => l.id === openId);

  const open = (l?: Location) => {
    setD({ name: l?.name ?? '', address: l?.address ?? '', lat: l?.latitude ?? null, lng: l?.longitude ?? null });
    setAsking(false);
    setOpenId(l?.id ?? 'new');
  };
  const run = async (job: () => Promise<void>) => {
    setBusy(true);
    try { await job(); toast.success(t('dash.easy.saved', { defaultValue: 'Saved' })); setOpenId(null); }
    catch (e) { toast.error(e instanceof Error ? e.message : t('dash.easy.saveError', { defaultValue: 'That didn’t save. Please try again.' })); }
    finally { setBusy(false); }
  };

  if (openId) return (
    <div className="max-w-xl" data-branches>
      <BackLink label={title} onClick={() => setOpenId(null)} />
      <EasyTitle>{loc ? loc.name : t('dash.branch.add', { defaultValue: 'Add a branch' })}</EasyTitle>
      <form className="space-y-5" onSubmit={(e) => {
        e.preventDefault();
        const name = d.name.trim(), address = d.address.trim() || undefined;
        run(() => (loc ? onUpdate(loc.id, { name, address, latitude: d.lat, longitude: d.lng }) : onAdd(name, address, d.lat, d.lng)));
      }}>
        <EasyField label={t('dash.branch.name', { defaultValue: 'Name' })}>
          <input value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} placeholder={t('dash.branch.namePh', { defaultValue: 'City centre' })} className={bigInput} data-f="name" />
        </EasyField>
        <EasyField label={t('dash.branch.address', { defaultValue: 'Address' })}
          hint={d.lat != null ? <span className="font-medium text-green-700">{t('dash.branch.found', { defaultValue: 'Found on the map.' })}</span> : t('dash.branch.pick', { defaultValue: 'Type it, then tap the right one in the list.' })}>
          <AddressAutocomplete key={openId} initial={loc?.address ?? ''} onPick={(address, lat, lng) => setD((prev) => ({ ...prev, address, lat, lng }))} />
        </EasyField>
        <button type="submit" disabled={busy || !d.name.trim()} data-save className={bigDark}>{t('dash.easy.save', { defaultValue: 'Save' })}</button>
      </form>
      {loc && active.length > 1 && (
        <div className="mt-5">
          {asking
            ? <EasyAsk testId="branch" busy={busy} title={t('dash.branch.ask', { name: loc.name, defaultValue: 'Close {{name}}?' })} text={t('dash.branch.askText', { defaultValue: 'Its old stamps stay. You can open it again later.' })}
                yes={t('dash.branch.yes', { defaultValue: 'Close' })} no={t('dash.easy.no', { defaultValue: 'No' })} onNo={() => setAsking(false)} onYes={() => run(() => onUpdate(loc.id, { archived: true }))} />
            : <button type="button" onClick={() => setAsking(true)} data-branch-close className="text-sm font-medium text-red-600">{t('dash.branch.close', { defaultValue: 'Close this branch' })}</button>}
        </div>
      )}
    </div>
  );

  return (
    <div className="max-w-xl" data-branches>
      <BackLink label={backLabel} onClick={onBack} />
      <EasyTitle>{title}</EasyTitle>
      <div className="space-y-5">
        {active.length > 0 && (
          <EasyList>
            {active.map((l) => (
              <EasyLink key={l.id} icon={MapPin} tint="#16A34A" label={l.name} testId="branch" onClick={() => open(l)}
                text={l.latitude != null ? l.address : <span className="text-amber-700">{t('dash.branch.noAddress', { defaultValue: 'Address missing' })}</span>}
                badge={active.length > 1 && l.id === activeLocationId ? <span className="text-sm font-medium text-green-700">{t('dash.branch.here', { defaultValue: 'You are here' })}</span> : undefined} />
            ))}
          </EasyList>
        )}
        <button type="button" onClick={() => (isPro || active.length === 0 ? open() : onUpgrade())} data-branch-add className={bigDark}>
          <Plus className="w-5 h-5" />{t('dash.branch.add', { defaultValue: 'Add a branch' })}{!isPro && active.length > 0 && <ProPill />}
        </button>
        {closed.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-semibold">{t('dash.branch.closed', { defaultValue: 'Closed' })}</p>
            <EasyList>
              {closed.map((l) => (
                <div key={l.id} className="flex items-center justify-between gap-4 px-4 py-3">
                  <span className="min-w-0 text-[15px] text-gray-600">{l.name}</span>
                  <button type="button" disabled={busy} onClick={() => run(() => onUpdate(l.id, { archived: false }))} className="shrink-0 text-sm font-medium underline underline-offset-2">{t('dash.branch.reopen', { defaultValue: 'Open again' })}</button>
                </div>
              ))}
            </EasyList>
          </div>
        )}
      </div>
    </div>
  );
}
