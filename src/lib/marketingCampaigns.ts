import { supabase } from './supabase';

// Marketing campaigns (dashboard "Campaigns"). A manual campaign goes out once
// to a customer segment, now or at a scheduled time; an automation messages
// each customer once when they meet a trigger during its active window.
// Sending runs server-side (run_marketing_campaigns via pg_cron) and reaches
// customers through their Apple Wallet pass as a lock-screen notification.

export type CampaignKind = 'manual' | 'automation';
export type CampaignStatus = 'scheduled' | 'sent' | 'active' | 'paused' | 'ended' | 'cancelled';

export const SEGMENTS = ['all', 'new', 'active', 'inactive_7', 'inactive_14', 'inactive_30', 'inactive_60', 'close', 'reward_ready', 'loyal'] as const;
export type Segment = (typeof SEGMENTS)[number];

export type TriggerType = 'inactive' | 'stamps_reached' | 'stamps_away' | 'reward_ready' | 'rewards_redeemed' | 'joined_days';

export const MAX_MESSAGE = 100;

export interface MarketingCampaign {
  id: string;
  kind: CampaignKind;
  name: string;
  message: string;
  locationIds: string[];
  segment: Segment | null;
  triggerType: TriggerType | null;
  triggerValue: number | null;
  timezone: string;
  startsAt: string;
  endsAt: string | null;
  status: CampaignStatus;
  sentCount: number;
  createdAt: string;
}

interface Row {
  id: string; kind: CampaignKind; name: string; message: string; location_ids: string[] | null;
  segment: Segment | null; trigger_type: TriggerType | null; trigger_value: number | null; timezone: string;
  starts_at: string; ends_at: string | null; status: CampaignStatus; sent_count: number | null; created_at: string;
}

const fromRow = (r: Row): MarketingCampaign => ({
  id: r.id, kind: r.kind, name: r.name, message: r.message, locationIds: r.location_ids ?? [],
  segment: r.segment, triggerType: r.trigger_type, triggerValue: r.trigger_value, timezone: r.timezone,
  startsAt: r.starts_at, endsAt: r.ends_at, status: r.status, sentCount: r.sent_count ?? 0, createdAt: r.created_at,
});

export async function listMarketingCampaigns(campaignId: string): Promise<MarketingCampaign[]> {
  const { data, error } = await supabase
    .from('marketing_campaigns')
    .select('id, kind, name, message, location_ids, segment, trigger_type, trigger_value, timezone, starts_at, ends_at, status, sent_count, created_at')
    .eq('campaign_id', campaignId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return ((data as Row[] | null) ?? []).map(fromRow);
}

export interface NewCampaignInput {
  campaignId: string;
  kind: CampaignKind;
  name: string;
  message: string;
  locationIds: string[];
  segment?: Segment;
  triggerType?: TriggerType;
  triggerValue?: number | null;
  timezone: string;
  startsAt: Date;
  /** Left out: an automatic message that runs until it is switched off. */
  endsAt?: Date;
}

export async function createMarketingCampaign(input: NewCampaignInput): Promise<MarketingCampaign> {
  const { data, error } = await supabase
    .from('marketing_campaigns')
    .insert({
      campaign_id: input.campaignId,
      kind: input.kind,
      name: input.name.trim(),
      message: input.message.trim(),
      location_ids: input.locationIds.length ? input.locationIds : null,
      segment: input.kind === 'manual' ? input.segment ?? 'all' : null,
      trigger_type: input.kind === 'automation' ? input.triggerType : null,
      trigger_value: input.kind === 'automation' ? input.triggerValue ?? null : null,
      timezone: input.timezone,
      starts_at: input.startsAt.toISOString(),
      ends_at: input.endsAt?.toISOString() ?? null,
      status: input.kind === 'manual' ? 'scheduled' : 'active',
    })
    .select('id, kind, name, message, location_ids, segment, trigger_type, trigger_value, timezone, starts_at, ends_at, status, sent_count, created_at')
    .single();
  if (error) throw error;
  return fromRow(data as Row);
}

/** Runs the campaign right away if it is due (send now / start now). Returns how many customers were messaged. */
export async function launchMarketingCampaign(id: string): Promise<number> {
  const { data, error } = await supabase.rpc('launch_marketing_campaign', { p_id: id });
  if (error) throw error;
  return typeof data === 'number' ? data : 0;
}

export async function setMarketingCampaignStatus(id: string, status: CampaignStatus): Promise<void> {
  const { error } = await supabase.from('marketing_campaigns').update({ status }).eq('id', id);
  if (error) throw error;
}

export async function deleteMarketingCampaign(id: string): Promise<void> {
  const { error } = await supabase.from('marketing_campaigns').delete().eq('id', id);
  if (error) throw error;
}

/** Customers a manual campaign would reach, or who match an automation's trigger right now. */
export async function estimateReach(p: {
  campaignId: string; kind: CampaignKind; segment?: Segment; triggerType?: TriggerType | null;
  triggerValue?: number | null; locationIds: string[];
}): Promise<number> {
  const { data, error } = await supabase.rpc('marketing_estimate', {
    p_campaign_id: p.campaignId,
    p_kind: p.kind,
    p_segment: p.segment ?? null,
    p_trigger: p.triggerType ?? null,
    p_value: p.triggerValue ?? null,
    p_location_ids: p.locationIds.length ? p.locationIds : null,
  });
  if (error) throw error;
  return typeof data === 'number' ? data : 0;
}

/** Customers who came back (a stamp or a reward) within 7 days of receiving
 *  each campaign, by campaign id. */
export async function campaignReturns(campaignId: string): Promise<Record<string, number>> {
  const { data, error } = await supabase.rpc('marketing_campaign_returns', { p_campaign_id: campaignId });
  if (error) throw error;
  const out: Record<string, number> = {};
  for (const r of (data as Array<{ marketing_campaign_id: string; returned: number }> | null) ?? []) {
    out[r.marketing_campaign_id] = r.returned;
  }
  return out;
}

// ---- Time zones ------------------------------------------------------------

export const browserTimeZone = (): string => {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Berlin'; } catch { return 'Europe/Berlin'; }
};
