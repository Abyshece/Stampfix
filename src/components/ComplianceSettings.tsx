import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useTranslation } from 'react-i18next';
import { useToast } from './ToastProvider';
import { EasyField, bigDark, bigInput } from './easyUi';

interface ComplianceData {
  country: 'DE' | 'CA' | null;
  legal_entity_name: string;
  business_address: string;
  de_register_number: string;
  de_vat_id: string;
  ca_business_number: string;
}

/** The company's legal details, for invoices. Optional until the shop gets Pro. */
export function ComplianceSettings({ merchantId }: { merchantId: string }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [data, setData] = useState<ComplianceData>({
    country: null,
    legal_entity_name: '',
    business_address: '',
    de_register_number: '',
    de_vat_id: '',
    ca_business_number: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Load existing values once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: row, error } = await supabase
        .from('merchants')
        .select('country, legal_entity_name, business_address, de_register_number, de_vat_id, ca_business_number')
        .eq('id', merchantId)
        .maybeSingle();
      if (cancelled) return;
      if (error) console.warn('[compliance] load failed:', error);
      if (row) {
        setData({
          country: (row.country as 'DE' | 'CA' | null) ?? null,
          legal_entity_name: row.legal_entity_name ?? '',
          business_address: row.business_address ?? '',
          de_register_number: row.de_register_number ?? '',
          de_vat_id: row.de_vat_id ?? '',
          ca_business_number: row.ca_business_number ?? '',
        });
      }
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [merchantId]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('merchants')
        .update({
          legal_entity_name: data.legal_entity_name.trim() || null,
          business_address: data.business_address.trim() || null,
          de_register_number: data.de_register_number.trim() || null,
          de_vat_id: data.de_vat_id.trim() || null,
          ca_business_number: data.ca_business_number.trim() || null,
        })
        .eq('id', merchantId);
      if (error) throw error;
      toast.success(t('dash.easy.saved', { defaultValue: 'Saved' }));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('dash.easy.saveError', { defaultValue: 'That didn’t save. Please try again.' }));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader2 className="w-5 h-5 animate-spin text-gray-400" />;

  const field = (key: 'legal_entity_name' | 'business_address' | 'de_register_number' | 'de_vat_id' | 'ca_business_number', label: string, placeholder: string) => (
    <EasyField label={label}><input value={data[key]} onChange={(e) => setData({ ...data, [key]: e.target.value })} placeholder={placeholder} className={bigInput} /></EasyField>
  );
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); handleSave(); }}>
      <p className="text-sm leading-snug text-gray-600">{t('dash.comp.text', { defaultValue: 'For your bills. Needed before you get Pro.' })}</p>
      {field('legal_entity_name', t('dash.comp.name', { defaultValue: 'Company name' }), 'Acme GmbH')}
      {field('business_address', t('dash.comp.address', { defaultValue: 'Company address' }), 'Friedrichstraße 123, 10117 Berlin')}
      {/* The country is set at sign-up; changing it goes through support. */}
      {data.country === 'DE' && field('de_register_number', t('dash.comp.hrb', { defaultValue: 'Company register number' }), 'HRB 123456')}
      {data.country === 'DE' && field('de_vat_id', t('dash.comp.vat', { defaultValue: 'VAT number' }), 'DE123456789')}
      {data.country === 'CA' && field('ca_business_number', t('dash.comp.bn', { defaultValue: 'Business number' }), '123456789 RT0001')}
      <button type="submit" disabled={saving} data-save className={bigDark}>{t('dash.easy.save', { defaultValue: 'Save' })}</button>
    </form>
  );
}
