import { supabase } from './supabase';

// Receipt printers that print table orders by themselves. The printer asks
// stampfix.app/print/<token> for work (api/print.ts); this is the shop's side:
// adding a printer, its settings and whether it is connected.

/** Until printing has been tried on a real printer, only these shops see the
 *  Printer button (Momo Cafe, the founder's own). Remove to open it to everyone. */
export const PRINTER_TRIAL_SHOPS = ['d33c4ad4-153d-49bd-9512-af6a79367c27'];

export type PrinterBrand = 'star' | 'epson';

/** The models that can fetch orders on their own, as printed on their sticker. */
export const PRINTER_MODELS: Record<PrinterBrand, { name: string; models: string[] }> = {
  star: { name: 'Star', models: ['TSP143IV (TSP100IV)', 'mC-Print3', 'mC-Print2'] },
  epson: { name: 'Epson', models: ['TM-m30III', 'TM-m30II-S / -SL / -NT / -H', 'TM-m50 / TM-m50II', 'TM-T88VII', 'TM-T88VI'] },
};

export interface PrinterSettings {
  /** Only this branch's orders; null prints all. */
  locationId: string | null;
  /** Paper width in mm. */
  paper: 58 | 80;
  lang: 'en' | 'de';
  showPrices: boolean;
  copies: number;
}

export interface ReceiptPrinter extends PrinterSettings {
  id: string;
  brand: PrinterBrand;
  token: string;
  /** Last time the printer asked for orders; null: never connected. */
  lastSeenAt: string | null;
  state: 'ok' | 'paper' | 'cover' | 'error';
}

interface Row {
  id: string; brand: PrinterBrand; token: string; location_id: string | null; paper: 58 | 80; lang: 'en' | 'de';
  show_prices: boolean; copies: number; last_seen_at: string | null; state: ReceiptPrinter['state'];
}
const toPrinter = (r: Row): ReceiptPrinter => ({
  id: r.id, brand: r.brand, token: r.token, locationId: r.location_id, paper: r.paper, lang: r.lang,
  showPrices: r.show_prices, copies: r.copies, lastSeenAt: r.last_seen_at, state: r.state,
});

export async function listPrinters(campaignId: string): Promise<ReceiptPrinter[]> {
  const { data, error } = await supabase.from('receipt_printers').select('*').eq('campaign_id', campaignId).order('created_at');
  if (error) throw error;
  return (data as Row[]).map(toPrinter);
}

export async function addPrinter(campaignId: string, brand: PrinterBrand, lang: 'en' | 'de'): Promise<ReceiptPrinter> {
  const { data, error } = await supabase.from('receipt_printers')
    .insert({ campaign_id: campaignId, brand, lang, tz: Intl.DateTimeFormat().resolvedOptions().timeZone })
    .select('*').single();
  if (error) throw error;
  return toPrinter(data as Row);
}

export async function updatePrinter(id: string, s: PrinterSettings): Promise<void> {
  const { error } = await supabase.from('receipt_printers')
    .update({ location_id: s.locationId, paper: s.paper, lang: s.lang, show_prices: s.showPrices, copies: s.copies }).eq('id', id);
  if (error) throw error;
}

export async function removePrinter(id: string): Promise<void> {
  const { error } = await supabase.from('receipt_printers').delete().eq('id', id);
  if (error) throw error;
}

export async function printTestSlip(id: string): Promise<void> {
  const { error } = await supabase.rpc('printer_test', { p_printer: id });
  if (error) throw error;
}

/** The link the merchant pastes into the printer. */
export const printerUrl = (p: ReceiptPrinter) => `https://stampfix.app/print/${p.token}`;

/** A connected printer asks every few seconds, so a silent minute means it is off. */
export const isOnline = (p: ReceiptPrinter, now = Date.now()) => !!p.lastSeenAt && now - new Date(p.lastSeenAt).getTime() < 60_000;
