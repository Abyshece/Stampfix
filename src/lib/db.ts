import { getStaffSession } from '../services/staff';
import { supabase } from './supabase';
import type { Campaign, UserCard, ActivityItem, Location, MerchantBilling, Plan } from '../types';

// ---------------------------------------------------------------------
// Row <-> Domain mappers
// Keep all snake_case <-> camelCase translation in one place so the
// rest of the app doesn't need to think about it.
// ---------------------------------------------------------------------

interface CampaignRow {
  id: string;
  merchant_id: string;
  business_name: string;
  offer_title: string;
  description: string;
  max_stamps: number;
  primary_color: string;
  background_color: string;
  logo_text: string;
  card_pattern: 'solid' | 'dots' | 'grid';
  stamping_mode?: string | null;
  self_serve_radius?: number | null;
  stamp_code?: string | null;
  logo_mode?: 'stampfix' | 'custom' | 'none' | null;
  custom_icon: string;
  logo_image: string | null;
  poster_color: string | null;
  social_links: Record<string, string> | null;
  customer_privacy_notice: string | null;
  card_text_color: string | null;
  logo_color: string | null;
  approval_status: string;
  approval_banner_seen: boolean;
}

interface LocationRow {
  id: string;
  campaign_id: string;
  name: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  archived: boolean;
}

interface CardRow {
  id: string;
  campaign_id: string;
  customer_id: string | null;
  customer_name: string;
  email: string;
  current_stamps: number;
  rewards_redeemed: number;
  status: 'ACTIVE' | 'BLOCKED';
  joined_at: string;
  joined_at_location_id: string | null;
  offer_title_snapshot: string | null;
  max_stamps_snapshot: number | null;
  custom_icon_snapshot: string | null;
  customer_code: string | null;
  customer_consent_at: string | null;
  marketing_opt_in: boolean | null;
  marketing_opt_out_at?: string | null;
  unsubscribe_token?: string | null;
  deletion_requested_at: string | null;
}

interface ActivityRow {
  id: string;
  campaign_id: string;
  card_id: string | null;
  customer_name: string;
  type: ActivityItem['type'];
  created_at: string;
  location_id: string | null;
  source: string | null;
  actor_user_id: string | null;
  // When the query joins to locations, supabase returns it as a nested
  // object. Optional because some queries don't join.
  locations?: { name: string } | null;
}

const toCampaign = (r: CampaignRow): Campaign => ({
  id: r.id,
  merchantId: r.merchant_id,
  businessName: r.business_name,
  offerTitle: r.offer_title,
  description: r.description,
  maxStamps: r.max_stamps,
  maxStampsPerDay: (r as { max_stamps_per_day?: number }).max_stamps_per_day ?? 1,
  primaryColor: r.primary_color,
  backgroundColor: r.background_color,
  logoText: r.logo_text,
  cardPattern: r.card_pattern,
  stampingMode: (((r as { stamping_mode?: string }).stamping_mode) as 'scanner' | 'self_serve') ?? 'scanner',
  selfServeRadius: (r as { self_serve_radius?: number }).self_serve_radius ?? 100,
  // Left undefined when not loaded (public reads), so a settings save can't wipe it.
  stampCode: (r as { stamp_code?: string | null }).stamp_code,
  logoMode: r.logo_mode ?? 'stampfix',
  customIcon: r.custom_icon,
  logoImage: r.logo_image,
  posterColor: r.poster_color,
  socialLinks: r.social_links ?? {},
  customerPrivacyNotice: r.customer_privacy_notice,
  cardTextColor: r.card_text_color ?? null,
  logoColor: r.logo_color ?? null,
  approvalStatus: (r.approval_status as Campaign['approvalStatus']) ?? 'approved',
  approvalBannerSeen: r.approval_banner_seen ?? false,
});

const toLocation = (r: LocationRow): Location => ({
  id: r.id,
  campaignId: r.campaign_id,
  name: r.name,
  address: r.address,
  latitude: r.latitude,
  longitude: r.longitude,
  archived: r.archived,
});

const toCard = (r: CardRow): UserCard => ({
  id: r.id,
  campaignId: r.campaign_id,
  customerId: r.customer_id,
  customerName: r.customer_name,
  email: r.email,
  currentStamps: r.current_stamps,
  rewardsRedeemed: r.rewards_redeemed,
  status: r.status,
  joinedAt: new Date(r.joined_at),
  joinedAtLocationId: r.joined_at_location_id,
  offerTitleSnapshot: r.offer_title_snapshot,
  maxStampsSnapshot: r.max_stamps_snapshot,
  customIconSnapshot: r.custom_icon_snapshot,
  customerCode: r.customer_code,
  customerConsentAt: r.customer_consent_at,
  marketingOptIn: (r.marketing_opt_in ?? false) && !r.marketing_opt_out_at,
  unsubscribeToken: r.unsubscribe_token,
  deletionRequestedAt: r.deletion_requested_at,
});

const toActivity = (r: ActivityRow): ActivityItem => ({
  id: r.id,
  campaignId: r.campaign_id,
  cardId: r.card_id,
  customerName: r.customer_name,
  type: r.type,
  timestamp: new Date(r.created_at),
  locationId: r.location_id,
  locationName: r.locations?.name ?? null,
  source: (r.source as ActivityItem['source']) ?? null,
  actorUserId: r.actor_user_id,
});

// ---------------------------------------------------------------------
// Campaigns
// ---------------------------------------------------------------------

// Every campaigns column the browser may read. The cashier code, owner-PIN
// hash and review note are private: the owner gets the code via
// campaign_private() (withPrivate below). Keep in sync with the column grant in
// supabase/migrations/20261004000100_private_campaign_fields_part2.sql.
const CAMPAIGN_PUBLIC_COLS =
  'id, merchant_id, business_name, offer_title, description, max_stamps, primary_color, background_color, ' +
  'logo_text, card_pattern, custom_icon, logo_image, created_at, updated_at, poster_color, customer_privacy_notice, ' +
  'card_color, card_text_color, approval_status, approval_banner_seen, logo_color, max_stamps_per_day, logo_mode, ' +
  'social_links, stamping_mode, self_serve_radius';

/** Adds the owner's private fields (the cashier code). On failure the code
 *  stays undefined, which the settings form leaves untouched on save. */
async function withPrivate(c: Campaign): Promise<Campaign> {
  const { data, error } = await supabase.rpc('campaign_private', { p_campaign: c.id });
  if (error) {
    console.warn('[campaign_private]', error.message);
    return c;
  }
  const row = (data as { stamp_code: string | null }[] | null)?.[0];
  return row ? { ...c, stampCode: row.stamp_code } : c;
}

export async function getCampaignByMerchant(merchantId: string): Promise<Campaign | null> {
  const { data, error } = await supabase
    .from('campaigns')
    .select(CAMPAIGN_PUBLIC_COLS)
    .eq('merchant_id', merchantId)
    .maybeSingle();
  if (error) throw error;
  return data ? withPrivate(toCampaign(data as unknown as CampaignRow)) : null;
}

export async function getCampaignById(id: string): Promise<Campaign | null> {
  const { data, error } = await supabase
    .from('campaigns')
    .select(CAMPAIGN_PUBLIC_COLS)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data ? toCampaign(data as unknown as CampaignRow) : null;
}

/** Persist the merchant's dismissal of the "approved" banner so it never
 *  reappears on future logins (localStorage was per-device and transient). */
export async function markApprovalBannerSeen(campaignId: string): Promise<void> {
  const { error } = await supabase
    .from('campaigns')
    .update({ approval_banner_seen: true })
    .eq('id', campaignId);
  if (error) console.warn('[markApprovalBannerSeen]', error.message);
}

export async function createCampaign(input: Omit<Campaign, 'id'>): Promise<Campaign> {
  const { data, error } = await supabase
    .from('campaigns')
    .insert({
      merchant_id: input.merchantId,
      business_name: input.businessName,
      offer_title: input.offerTitle,
      description: input.description,
      max_stamps: input.maxStamps,
      primary_color: input.primaryColor,
      background_color: input.backgroundColor,
      logo_text: input.logoText,
      card_pattern: input.cardPattern,
      custom_icon: input.customIcon,
      logo_image: input.logoImage ?? null,
    })
    .select(CAMPAIGN_PUBLIC_COLS)
    .single();
  if (error) throw error;
  return toCampaign(data as unknown as CampaignRow);
}

/**
 * Sets a merchant's account approval status. The dashboard reads this off the
 * merchant's campaign to show the review / approved banner. Keyed by the
 * merchant's user id (campaigns.merchant_id).
 */
export async function setMerchantApproval(
  merchantId: string,
  status: 'pending' | 'approved' | 'rejected',
): Promise<void> {
  const { error } = await supabase.rpc('admin_set_merchant_approval', {
    merchant_id_in: merchantId,
    new_status: status,
  });
  if (error) throw error;
}

/** Reads a merchant's current approval status (for the admin panel). */
export async function setRejectionReason(merchantId: string, reason: string): Promise<void> {
  const { error } = await supabase.rpc('admin_set_rejection_reason', { merchant_id_in: merchantId, reason_in: reason });
  if (error) throw error;
}

export async function getMerchantRejectionReason(merchantId: string): Promise<string | null> {
  const { data, error } = await supabase.rpc('admin_get_rejection_reason', { merchant_id_in: merchantId });
  if (error) return null;
  return (data as string) ?? null;
}

export async function getMerchantApproval(
  merchantId: string,
): Promise<'pending' | 'approved' | 'rejected' | null> {
  const { data, error } = await supabase.rpc('admin_get_merchant_approval', {
    merchant_id_in: merchantId,
  });
  if (error) throw error;
  return (data as 'pending' | 'approved' | 'rejected') ?? null;
}

/** The counter poster's colours (Business page > QR code). */
export interface CounterPosterColors { bg: string; circle: string; square: string; text: string }
export const DEFAULT_COUNTER_POSTER: CounterPosterColors = { bg: '#FFF3E4', circle: '#FFD447', square: '#A8EFCB', text: '#1A1423' };
/** The counter poster's layouts; 'page' is the first one ("Scan to see our page"). */
export const COUNTER_POSTER_DESIGNS = ['page', 'reward', 'ticket', 'badge', 'hello', 'snapshot'] as const;
export type CounterPosterDesign = typeof COUNTER_POSTER_DESIGNS[number];
/** The design picked, and each design's own colours. */
export interface CounterPosterSettings { design: CounterPosterDesign; colors: Record<CounterPosterDesign, CounterPosterColors> }
const HEX6 = /^#[0-9a-fA-F]{6}$/;

/** Hex colours from a saved object, the defaults for anything missing or not #RRGGBB. */
function readColors(raw: unknown): CounterPosterColors {
  const out = { ...DEFAULT_COUNTER_POSTER };
  if (raw && typeof raw === 'object') {
    for (const k of Object.keys(out) as (keyof CounterPosterColors)[]) {
      const v = (raw as Record<string, unknown>)[k];
      if (typeof v === 'string' && HEX6.test(v)) out[k] = v;
    }
  }
  return out;
}

/**
 * Read on its own (not with the campaign), so the app works before the column exists: then the defaults.
 * Saved as {"design", "designs": {<design>: colours}}; the colours at the top are the first design's
 * (how they were saved before there were several designs).
 */
export async function getCounterPosterColors(campaignId: string): Promise<CounterPosterSettings> {
  const { data, error } = await supabase.from('campaigns').select('counter_poster').eq('id', campaignId).maybeSingle();
  const raw = (!error && data ? (data as { counter_poster: unknown }).counter_poster : null) as Record<string, unknown> | null;
  const r = raw && typeof raw === 'object' ? raw : {};
  const designs = (r.designs && typeof r.designs === 'object' ? r.designs : {}) as Record<string, unknown>;
  const colors = Object.fromEntries(COUNTER_POSTER_DESIGNS.map((d) => [d, readColors(designs[d] ?? (d === 'page' ? r : null))])) as Record<CounterPosterDesign, CounterPosterColors>;
  const design = (COUNTER_POSTER_DESIGNS as readonly unknown[]).includes(r.design) ? r.design as CounterPosterDesign : 'page';
  return { design, colors };
}

export async function saveCounterPosterColors(campaignId: string, { design, colors }: CounterPosterSettings): Promise<boolean> {
  const { error } = await supabase.from('campaigns').update({ counter_poster: { ...colors.page, design, designs: colors } }).eq('id', campaignId);
  return !error;
}

export async function updateCampaign(id: string, patch: Partial<Campaign>): Promise<Campaign> {
  // Convert camelCase patch to snake_case for the DB
  const dbPatch: Record<string, unknown> = {};
  if (patch.businessName !== undefined) dbPatch.business_name = patch.businessName;
  if (patch.offerTitle !== undefined) dbPatch.offer_title = patch.offerTitle;
  if (patch.socialLinks !== undefined) dbPatch.social_links = patch.socialLinks;
  if (patch.description !== undefined) dbPatch.description = patch.description;
  if (patch.maxStamps !== undefined) dbPatch.max_stamps = patch.maxStamps;
  if (patch.primaryColor !== undefined) dbPatch.primary_color = patch.primaryColor;
  if (patch.backgroundColor !== undefined) dbPatch.background_color = patch.backgroundColor;
  if (patch.logoText !== undefined) dbPatch.logo_text = patch.logoText;
  if (patch.cardPattern !== undefined) dbPatch.card_pattern = patch.cardPattern;
  if (patch.stampingMode !== undefined) dbPatch.stamping_mode = patch.stampingMode;
  if (patch.selfServeRadius !== undefined) dbPatch.self_serve_radius = patch.selfServeRadius;
  if (patch.stampCode !== undefined) dbPatch.stamp_code = patch.stampCode;
  if (patch.logoMode !== undefined) dbPatch.logo_mode = patch.logoMode;
  if (patch.customIcon !== undefined) dbPatch.custom_icon = patch.customIcon;
  if (patch.logoImage !== undefined) dbPatch.logo_image = patch.logoImage;
  if (patch.posterColor !== undefined) dbPatch.poster_color = patch.posterColor;
  if (patch.customerPrivacyNotice !== undefined) dbPatch.customer_privacy_notice = patch.customerPrivacyNotice;
  if (patch.cardTextColor !== undefined) dbPatch.card_text_color = patch.cardTextColor;
  if (patch.logoColor !== undefined) dbPatch.logo_color = patch.logoColor;

  const { data, error } = await supabase
    .from('campaigns')
    .update(dbPatch)
    .eq('id', id)
    .select(CAMPAIGN_PUBLIC_COLS)
    .single();
  if (error) throw error;
  return withPrivate(toCampaign(data as unknown as CampaignRow));
}

// ---------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------

export async function listCardsForCampaign(campaignId: string): Promise<UserCard[]> {
  const { data, error } = await supabase
    .from('cards')
    .select('*')
    .eq('campaign_id', campaignId)
    .order('joined_at', { ascending: false });
  if (error) throw error;
  return (data as CardRow[]).map(toCard);
}

/** Fetch one card by id, fresh from the DB — used so scan-time stamp/redeem
 *  decisions never run on a stale local count. */
export async function getCardById(cardId: string): Promise<UserCard | null> {
  const { data, error } = await supabase.from('cards').select('*').eq('id', cardId).maybeSingle();
  if (error) throw error;
  return data ? toCard(data as CardRow) : null;
}

export async function getCardForCustomer(
  campaignId: string,
  customerId: string,
): Promise<UserCard | null> {
  const { data, error } = await supabase
    .from('cards')
    .select('*')
    .eq('campaign_id', campaignId)
    .eq('customer_id', customerId)
    .maybeSingle();
  if (error) throw error;
  return data ? toCard(data as CardRow) : null;
}

/**
 * Lists every card belonging to a customer across all merchants they've
 * joined. Used by the `/my-card` self-service page so customers can find
 * all their loyalty cards from a single login.
 */
export async function listCardsForCustomer(customerId: string): Promise<UserCard[]> {
  const { data, error } = await supabase
    .from('cards')
    .select('*')
    .eq('customer_id', customerId)
    .eq('status', 'ACTIVE')
    .order('joined_at', { ascending: false });
  if (error) throw error;
  return (data as CardRow[]).map(toCard);
}

/**
 * Bulk-fetch the campaigns that a set of cards belong to. RLS-friendly
 * (the "campaigns public read" policy makes this work for any signed-in
 * user, even when they're not the merchant). Used by /my-card to render
 * each card with its merchant's branding.
 */
export async function getCampaignsByIds(ids: string[]): Promise<Campaign[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabase
    .from('campaigns')
    .select(CAMPAIGN_PUBLIC_COLS)
    .in('id', ids);
  if (error) throw error;
  return (data as unknown as CampaignRow[]).map(toCampaign);
}

export async function createCard(input: {
  campaignId: string;
  customerId?: string | null;
  customerName: string;
  email: string;
  joinedAtLocationId?: string | null;
  customerConsentAt?: string | null;
  marketingOptIn?: boolean;
}): Promise<UserCard> {
  // Snapshot the campaign's current offer onto the new card. This is
  // what "freezes" the customer's reward at signup — even if the
  // merchant changes the campaign tomorrow, this card keeps showing
  // the offer they originally signed up for. Server-side, the
  // redeem-stamp-token edge function re-snapshots on redemption so
  // subsequent cycles get the current offer.
  const { data: campaign, error: campErr } = await supabase
    .from('campaigns')
    .select('offer_title, max_stamps, custom_icon')
    .eq('id', input.campaignId)
    .maybeSingle();
  if (campErr) throw campErr;
  if (!campaign) throw new Error('This loyalty program is no longer available.');

  const { data, error } = await supabase
    .from('cards')
    .insert({
      campaign_id: input.campaignId,
      customer_id: input.customerId ?? null,
      customer_name: input.customerName,
      // Lower-case so a card the shop adds by hand matches the customer's
      // own signup later (claimMyCard) and the one-card-per-email rule.
      email: input.email.trim().toLowerCase(),
      joined_at_location_id: input.joinedAtLocationId ?? null,
      offer_title_snapshot: campaign.offer_title,
      max_stamps_snapshot: campaign.max_stamps,
      custom_icon_snapshot: campaign.custom_icon,
      // GDPR consent timestamp — captured at signup, never modified after.
      customer_consent_at: input.customerConsentAt ?? null,
      marketing_opt_in: input.marketingOptIn ?? false,
    })
    .select('*')
    .single();
  if (error) {
    // The DB trigger raises `free_tier_limit_reached` when a free-plan
    // merchant has hit the free limit (FREE_TIER_CARD_LIMIT customers). Surface a typed error so callers
    // (customer signup flow, merchant "add customer" form) can render
    // the right message without parsing strings.
    if (error.message?.includes('free_tier_limit_reached')) {
      const e = new Error('This loyalty program is currently full. Please ask the merchant to upgrade their account to add more customers.') as Error & { code?: string };
      e.code = 'free_tier_limit_reached';
      throw e;
    }
    throw error;
  }
  const card = toCard(data as CardRow);
  // JOIN activity is logged server-side by the trg_log_card_join trigger on
  // cards insert (SECURITY DEFINER), so it works even for customer self-signups
  // where the client session can't write to activities under RLS.
  return card;
}

// Apple + Google Wallet passes are refreshed by the server-side DB trigger
// `trg_wallet_on_card_change`, which fires on every cards UPDATE — including
// admin-initiated changes. Google is left to the trigger alone.
//
// Apple also gets one direct call from here: the trigger authenticates with a
// Vault-stored key that goes stale on key rotation, and when that happens
// Apple passes silently stop auto-updating (only pull-to-refresh works). A
// scanned Wallet QR lands in merchantScan, so pushing here makes
// the update independent of the trigger. A duplicate push is harmless.
function pushAppleWalletUpdate(cardId: string): void {
  supabase.functions
    .invoke('push-apple-update', { body: { cardId } })
    .then(({ error }) => {
      // eslint-disable-next-line no-console
      if (error) console.warn('[wallet] apple push failed:', error.message);
    })
    .catch((e) => {
      // eslint-disable-next-line no-console
      console.warn('[wallet] apple push threw:', e);
    });
}

export type ScanError =
  | 'not_found' | 'blocked' | 'daily_cap' | 'card_full' | 'not_full'
  | 'merchant_frozen' | 'merchant_inactive' | 'not_signed_in';

export interface ScanCard {
  id: string;
  customerName: string;
  currentStamps: number;
  rewardsRedeemed?: number;
  status?: 'ACTIVE' | 'BLOCKED';
  maxStamps: number;
}

export type ScanResult =
  | { ok: true; action: 'STAMP' | 'REDEEM'; override: boolean; card: ScanCard & { rewardsRedeemed: number; status: 'ACTIVE' | 'BLOCKED' } }
  | { ok: false; error: ScanError | string; card?: ScanCard; stampsToday?: number; cap?: number; message?: string };

/**
 * Stamps or redeems a card for the signed-in merchant, in one atomic
 * server-side step (merchant_scan): ownership, blocked cards, the daily
 * limit, the stamp itself and its activity-log row all happen together, so
 * a stamp can never be saved without its log entry or be double-counted.
 * action 'auto' stamps, or redeems when the card is full.
 * Going past the daily limit needs override + a reason (recorded).
 */
export async function merchantScan(
  cardId: string,
  opts: {
    action?: 'auto' | 'stamp' | 'redeem';
    locationId?: string | null;
    source?: 'qr' | 'manual_dashboard';
    reason?: string | null;
    override?: boolean;
    campaignId?: string;
  } = {},
): Promise<ScanResult> {
  const staff = opts.campaignId ? getStaffSession(opts.campaignId) : null;
  const { data, error } = await supabase.rpc('merchant_scan', {
    p_card_id: cardId,
    p_action: opts.action ?? 'auto',
    p_location_id: opts.locationId ?? null,
    p_source: opts.source ?? 'manual_dashboard',
    p_reason: opts.reason ?? null,
    p_override: opts.override ?? false,
    p_staff_id: staff?.id ?? null,
    p_staff_name: staff?.name ?? null,
    p_tz: deviceTimeZone(),
  });
  if (error) throw error;
  const r = data as ScanResult;
  if (r?.ok) pushAppleWalletUpdate(r.card.id);
  return r ?? { ok: false, error: 'not_found' };
}

/**
 * Saves the signup form (name, phone, 6-digit recovery code, consent) before
 * the account is created. The database hashes the recovery code onto the
 * customer's new card, so they can restore it on another phone later.
 */
export async function stashPendingSignup(input: {
  email: string; campaignId: string; firstName: string; surname?: string | null;
  phone?: string | null; code?: string | null; locationId?: string | null;
  termsAccepted: boolean; marketingOptIn: boolean;
}): Promise<void> {
  const { error } = await supabase.rpc('stash_pending_signup', {
    p_email: input.email,
    p_campaign: input.campaignId,
    p_first_name: input.firstName,
    p_surname: input.surname ?? null,
    p_phone: input.phone ?? null,
    p_code: input.code ?? null,
    p_location: input.locationId ?? null,
    p_terms: input.termsAccepted,
    p_marketing: input.marketingOptIn,
  });
  if (error) throw error;
}

/** Links a card the shop created by hand (same email, no owner yet) to the
 *  signed-in customer. Returns it, or null when there is none to claim. */
export async function claimMyCard(campaignId: string): Promise<UserCard | null> {
  const { data, error } = await supabase.rpc('claim_my_card', { p_campaign: campaignId });
  if (error) throw error;
  const row = ((data ?? []) as CardRow[])[0];
  return row ? toCard(row) : null;
}

export async function setCardStatus(
  cardId: string,
  status: 'ACTIVE' | 'BLOCKED',
): Promise<UserCard> {
  const { data, error } = await supabase
    .from('cards')
    .update({ status })
    .eq('id', cardId)
    .select('*')
    .single();
  if (error) throw error;
  const card = toCard(data as CardRow);
  await logActivity(
    card.campaignId,
    card.id,
    card.customerName,
    status === 'BLOCKED' ? 'BLOCK' : 'UNBLOCK',
  );
  return card;
}

export async function deleteCard(cardId: string): Promise<void> {
  const { error } = await supabase.from('cards').delete().eq('id', cardId);
  if (error) throw error;
}

/** Customer-initiated deletion request. Soft-deletes via timestamp;
 *  the actual scrub happens in the 24h grace period after. The card
 *  is marked BLOCKED immediately so no further stamps accrue. */
export async function requestCardDeletion(cardId: string): Promise<void> {
  const { error } = await supabase.rpc('request_card_deletion', { card_id_in: cardId });
  if (error) throw error;
}

/** Cancel a pending deletion if the customer changes their mind
 *  within the 24h grace window. */
export async function cancelCardDeletion(cardId: string): Promise<void> {
  const { error } = await supabase.rpc('cancel_card_deletion', { card_id_in: cardId });
  if (error) throw error;
}

/** Admin: schedule deletion of every card belonging to a customer (reuses the
 *  same 24h-grace deletion flow as a customer-initiated request). */
export async function adminDeleteCustomer(customerId: string): Promise<void> {
  const { error } = await supabase.rpc('admin_delete_customer', { customer_id_in: customerId });
  if (error) throw error;
}

/** Admin: block all of a customer's active cards (no deletion). Reversible. */
export async function adminFreezeCustomer(customerId: string): Promise<void> {
  const { error } = await supabase.rpc('admin_freeze_customer', { customer_id_in: customerId });
  if (error) throw error;
}
/** Admin: reactivate a frozen customer's cards (skips cards pending deletion). */
export async function adminUnfreezeCustomer(customerId: string): Promise<void> {
  const { error } = await supabase.rpc('admin_unfreeze_customer', { customer_id_in: customerId });
  if (error) throw error;
}

/** Admin: edit a customer's profile (name + email on their cards; phone best-effort). */
export async function adminEditCustomer(customerId: string, name: string, email: string, phone: string): Promise<void> {
  const { error } = await supabase.rpc('admin_edit_customer', { customer_id_in: customerId, name_in: name, email_in: email, phone_in: phone });
  if (error) throw error;
}

// ---------------------------------------------------------------------
// Activities
// ---------------------------------------------------------------------

export interface CustomerActivityRow { id: string; type: string; source: string; created_at: string }
export async function getCustomerActivity(customerId: string): Promise<CustomerActivityRow[]> {
  const { data, error } = await supabase.rpc('admin_customer_activity', { customer_id_in: customerId });
  if (error) return [];
  return (data as CustomerActivityRow[]) ?? [];
}

export async function listActivities(campaignId: string, limit = 50): Promise<ActivityItem[]> {
  const { data, error } = await supabase
    .from('activities')
    .select('*, locations(name)')
    .eq('campaign_id', campaignId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data as ActivityRow[]).map(toActivity);
}

/**
 * The shop's activity history, newest first, for Insights and the customer
 * segments (only the latest 50 used to be loaded, so busy shops saw a
 * fraction of their stamps). Paged because the API returns at most 1000
 * rows per request; capped so a very large shop still loads quickly.
 */
export async function listActivityHistory(campaignId: string, max = 20000): Promise<ActivityItem[]> {
  const PAGE = 1000;
  const seen = new Set<string>();
  const out: ActivityItem[] = [];
  // Advance by what actually came back (the API may cap a page below
  // PAGE); stop on an empty page or at the cap.
  for (let from = 0; from < max;) {
    const { data, error } = await supabase
      .from('activities')
      .select('*, locations(name)')
      .eq('campaign_id', campaignId)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, Math.min(from + PAGE, max) - 1);
    if (error) throw error;
    const rows = (data as ActivityRow[]) ?? [];
    if (rows.length === 0) break;
    for (const r of rows) if (!seen.has(r.id)) { seen.add(r.id); out.push(toActivity(r)); }
    from += rows.length;
  }
  return out;
}

// ---------------------------------------------------------------------
// Locations
// ---------------------------------------------------------------------

export async function listLocations(campaignId: string, includeArchived = false): Promise<Location[]> {
  let query = supabase.from('locations').select('*').eq('campaign_id', campaignId).order('created_at');
  if (!includeArchived) query = query.eq('archived', false);
  const { data, error } = await query;
  if (error) throw error;
  return (data as LocationRow[]).map(toLocation);
}

export async function getLocation(locationId: string): Promise<Location | null> {
  const { data, error } = await supabase
    .from('locations')
    .select('*')
    .eq('id', locationId)
    .maybeSingle();
  if (error) throw error;
  return data ? toLocation(data as LocationRow) : null;
}

export async function createLocation(input: {
  campaignId: string;
  name: string;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}): Promise<Location> {
  const { data, error } = await supabase
    .from('locations')
    .insert({
      campaign_id: input.campaignId,
      name: input.name,
      address: input.address ?? null,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
    })
    .select('*')
    .single();
  if (error) throw error;
  return toLocation(data as LocationRow);
}

export async function updateLocation(
  locationId: string,
  patch: Partial<Pick<Location, 'name' | 'address' | 'latitude' | 'longitude' | 'archived'>>,
): Promise<Location> {
  const update: Record<string, unknown> = {};
  if (patch.name !== undefined) update.name = patch.name;
  if (patch.address !== undefined) update.address = patch.address;
  if (patch.latitude !== undefined) update.latitude = patch.latitude;
  if (patch.longitude !== undefined) update.longitude = patch.longitude;
  if (patch.archived !== undefined) update.archived = patch.archived;
  const { data, error } = await supabase
    .from('locations')
    .update(update)
    .eq('id', locationId)
    .select('*')
    .single();
  if (error) throw error;
  return toLocation(data as LocationRow);
}

async function logActivity(
  campaignId: string,
  cardId: string | null,
  customerName: string,
  type: ActivityItem['type'],
  source: 'qr' | 'manual_dashboard' | 'admin' | 'webhook' = 'manual_dashboard',
  extra?: { reason?: string | null; isOverride?: boolean },
): Promise<void> {
  // Get the actor's auth.users.id from the current session (if any).
  // Server-side functions pass their own actor via the source='webhook'
  // path; in the browser, this is the logged-in merchant or customer.
  const { data: { user } } = await supabase.auth.getUser();
  // If a staff member is signed in on this device, record who did it.
  const staff = getStaffSession(campaignId);
  const { error } = await supabase.from('activities').insert({
    campaign_id: campaignId,
    card_id: cardId,
    customer_name: customerName,
    type,
    source,
    actor_user_id: user?.id ?? null,
    staff_id: staff?.id ?? null,
    staff_name: staff?.name ?? null,
    reason: extra?.reason ?? null,
    is_override: extra?.isOverride ?? false,
  });
  if (error) {
    // Activity logging is best-effort. Don't fail the parent action over it.
    // eslint-disable-next-line no-console
    console.warn('Failed to log activity:', error);
  }
}

// ---------------------------------------------------------------------
// Merchant onboarding state
// ---------------------------------------------------------------------

/** Tracked onboarding steps. Keep the keys explicit so typos are caught. */
export interface OnboardingState {
  poster_downloaded?: boolean;
  test_signup_done?: boolean;
  first_stamp_given?: boolean;
  wizard_dismissed?: boolean;
  checklist_dismissed?: boolean;
  /** Has opened Campaigns at least once (hides the "NEW" badge). */
  campaigns_opened?: boolean;
  /** Closed the "How campaigns work" box, or sent a first campaign. */
  campaigns_intro_done?: boolean;
  /** Opened their Business page from the dashboard. */
  page_previewed?: boolean;
  /** Downloaded a poster or image with the Business page QR code. */
  page_qr_downloaded?: boolean;
  /** Opened these newer pages once (hides their "NEW" pill). */
  page_opened?: boolean;
  deals_opened?: boolean;
  addons_opened?: boolean;
  results_opened?: boolean;
  /** Finished or closed the setup steps (they don't open by themselves again). */
  setup_tour_done?: boolean;
  /** The step left at with "Do it now" (the "Continue setup" button). */
  setup_tour_step?: number;
}

export async function getOnboardingState(merchantId: string): Promise<OnboardingState> {
  const { data, error } = await supabase
    .from('merchants')
    .select('onboarding_state')
    .eq('id', merchantId)
    .maybeSingle();
  if (error) {
    console.warn('getOnboardingState failed:', error);
    return {};
  }
  return (data?.onboarding_state as OnboardingState | null) ?? {};
}

/**
 * Merge new keys into the merchant's onboarding state. We always merge
 * (never replace) so concurrent updates from different devices don't
 * stomp each other.
 */
export async function setOnboardingFlag(
  merchantId: string,
  patch: Partial<OnboardingState>,
): Promise<OnboardingState> {
  // Read-modify-write. Race window is small and the worst case is one
  // flag flipping back briefly — not worth a stored procedure for v1.
  const current = await getOnboardingState(merchantId);
  const merged = { ...current, ...patch };
  const { data, error } = await supabase
    .from('merchants')
    .update({ onboarding_state: merged })
    .eq('id', merchantId)
    .select('onboarding_state')
    .single();
  if (error) throw error;
  return (data.onboarding_state as OnboardingState) ?? {};
}

// ---------------------------------------------------------------------
// Merchant billing / plan
// ---------------------------------------------------------------------

interface MerchantBillingRow {
  plan: Plan;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  plan_started_at: string | null;
  country: 'DE' | 'CA' | null;
}

export interface MerchantBillingWithCountry extends MerchantBilling {
  country: 'DE' | 'CA' | null;
}

export async function getMerchantBilling(merchantId: string): Promise<MerchantBillingWithCountry> {
  const { data, error } = await supabase
    .from('merchants')
    .select('plan, stripe_customer_id, stripe_subscription_id, plan_started_at, country')
    .eq('id', merchantId)
    .maybeSingle();
  if (error) {
    console.warn('getMerchantBilling failed:', error);
    return { plan: 'free', country: null };
  }
  const row = (data as MerchantBillingRow | null) ?? { plan: 'free' as Plan,
    stripe_customer_id: null, stripe_subscription_id: null, plan_started_at: null, country: null };
  return {
    plan: row.plan ?? 'free',
    stripeCustomerId: row.stripe_customer_id,
    stripeSubscriptionId: row.stripe_subscription_id,
    planStartedAt: row.plan_started_at ? new Date(row.plan_started_at) : null,
    country: row.country,
  };
}

/**
 * Self-service merchant account deletion (GDPR Article 17).
 *
 * Returns { success: true } on success, or { success: false, error, message }
 * if blocked (e.g. subscription is still active). The merchant's row is
 * soft-deleted to status='deleted'; full cascade cleanup happens
 * asynchronously.
 */
export async function deleteMyAccount(): Promise<{ success: boolean; error?: string; message?: string }> {
  const { data, error } = await supabase.rpc('delete_my_account');
  if (error) throw error;
  return data as { success: boolean; error?: string; message?: string };
}

/**
 * Recover a customer's card(s) with their phone + the 6-digit code they set at
 * signup. The RPC verifies both server-side (code is bcrypt-hashed) and returns
 * the full card + campaign rows, which we map through the same helpers used
 * everywhere else so the shapes stay identical.
 */
export async function recoverCards(
  phone: string,
  code: string,
): Promise<{ card: UserCard; campaign: Campaign }[]> {
  // Guarded wrapper: rate-limits attempts per phone number so a 6-digit code
  // can't be brute-forced. The inner function is not callable from the client.
  const { data, error } = await supabase.rpc('recover_cards_guarded', { p_phone: phone, p_code: code });
  if (error) throw error;
  const rows = (data as Array<{ card: CardRow; campaign: CampaignRow }>) ?? [];
  return rows.map((r) => ({ card: toCard(r.card), campaign: toCampaign(r.campaign) }));
}

/** Recover a customer's card(s) by EMAIL + the 6-digit passcode they set at signup. */
export async function recoverCardsByEmail(
  email: string,
  code: string,
): Promise<{ card: UserCard; campaign: Campaign }[]> {
  const { data, error } = await supabase.rpc('recover_cards_by_email', { p_email: email, p_code: code });
  if (error) throw error;
  const rows = (data as Array<{ card: CardRow; campaign: CampaignRow }>) ?? [];
  return rows.map((r) => ({ card: toCard(r.card), campaign: toCampaign(r.campaign) }));
}

export interface MerchantActivityRow {
  id: string;
  action: string;
  detail: Record<string, unknown> | null;
  created_at: string;
}

/** Admin: read a merchant's dashboard activity log (RLS restricts to admins + the merchant). */
export async function getMerchantActivity(merchantId: string): Promise<MerchantActivityRow[]> {
  const { data, error } = await supabase
    .from('merchant_activity')
    .select('id, action, detail, created_at')
    .eq('merchant_id', merchantId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data as MerchantActivityRow[]) ?? [];
}

/** Log a merchant action to the activity feed (fire-and-forget; non-blocking). */
export async function logMerchantActivity(action: string, detail?: Record<string, unknown>): Promise<void> {
  try {
    await supabase.rpc('log_merchant_activity', { p_action: action, p_detail: detail ?? null });
  } catch { /* non-critical */ }
}

export interface ExtendedKPIs {
  new_merchants: number; active_merchants: number; inactive_merchants: number; total_merchants: number;
  new_customers: number; active_customers: number; inactive_customers: number; total_customers: number;
  active_campaigns: number; apple_passes: number; rewards_redeemed: number; redemption_rate: number;
}

/** Admin: extended KPIs for a date range, optionally scoped to one merchant. */
export async function fetchExtendedKPIs(from: Date, to: Date, merchantId?: string | null): Promise<ExtendedKPIs> {
  const { data, error } = await supabase.rpc('admin_extended_kpis', {
    p_start: from.toISOString(), p_end: to.toISOString(), p_merchant_id: merchantId || null,
  });
  if (error) throw error;
  return data as ExtendedKPIs;
}

/** Public one-click marketing unsubscribe by token (from an email link). */
export async function unsubscribeByToken(token: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('unsubscribe_by_token', { p_token: token });
  if (error) throw error;
  return data === true;
}

// ---------------- Blog posts ----------------
export interface BlogPostRow {
  id: string; slug: string; title: string; excerpt: string; tag: string;
  read_mins: number; content: string; published: boolean; created_at: string; updated_at: string;
}
export async function listPublishedBlogPosts(): Promise<BlogPostRow[]> {
  const { data, error } = await supabase.from('blog_posts').select('*').eq('published', true).order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as BlogPostRow[];
}
export async function listAllBlogPosts(): Promise<BlogPostRow[]> {
  const { data, error } = await supabase.from('blog_posts').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as BlogPostRow[];
}
export async function upsertBlogPost(post: { id?: string; slug: string; title: string; excerpt: string; tag: string; read_mins: number; content: string; published: boolean }): Promise<BlogPostRow> {
  const row = { slug: post.slug, title: post.title, excerpt: post.excerpt, tag: post.tag, read_mins: post.read_mins, content: post.content, published: post.published, updated_at: new Date().toISOString() };
  if (post.id) {
    const { data, error } = await supabase.from('blog_posts').update(row).eq('id', post.id).select('*').single();
    if (error) throw error;
    return data as BlogPostRow;
  }
  const { data, error } = await supabase.from('blog_posts').insert(row).select('*').single();
  if (error) throw error;
  return data as BlogPostRow;
}
export async function deleteBlogPost(id: string): Promise<void> {
  const { error } = await supabase.from('blog_posts').delete().eq('id', id);
  if (error) throw error;
}
export interface BlogDraft { title: string; slug: string; excerpt: string; tag: string; readMins: number; content: string }
export async function generateBlogWithAI(topic: string): Promise<{ limitReached: boolean; post?: BlogDraft }> {
  const { data, error } = await supabase.functions.invoke('generate-blog', { body: { topic } });
  if (error) throw error;
  const d = data as { limitReached?: boolean; error?: string } & Partial<BlogDraft>;
  if (d?.limitReached) return { limitReached: true };
  if (d?.error) throw new Error(d.error);
  return { limitReached: false, post: d as BlogDraft };
}

// ---------------- Broadcast notifications ----------------
export interface NotificationRow { id: string; title: string; body: string; published: boolean; created_at: string; merchant_id?: string | null }
export async function listMerchantNotifications(): Promise<{ items: NotificationRow[]; readIds: Set<string> }> {
  const [n, r] = await Promise.all([
    supabase.from('notifications').select('*').eq('published', true).order('created_at', { ascending: false }),
    supabase.from('notification_reads').select('notification_id'),
  ]);
  if (n.error) throw n.error;
  if (r.error) throw r.error;
  const readIds = new Set(((r.data ?? []) as { notification_id: string }[]).map((x) => x.notification_id));
  return { items: (n.data ?? []) as NotificationRow[], readIds };
}
export async function markNotificationsRead(ids: string[], merchantId: string): Promise<void> {
  if (!ids.length) return;
  const rows = ids.map((id) => ({ merchant_id: merchantId, notification_id: id }));
  const { error } = await supabase.from('notification_reads').upsert(rows, { onConflict: 'merchant_id,notification_id' });
  if (error) throw error;
}
export async function adminListNotifications(): Promise<NotificationRow[]> {
  const { data, error } = await supabase.from('notifications').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as NotificationRow[];
}
export async function adminCreateNotification(title: string, body: string, merchantId?: string): Promise<void> {
  const { error } = await supabase.from('notifications').insert({ title, body, published: true, merchant_id: merchantId?.trim() || null });
  if (error) throw error;
}
export async function adminDeleteNotification(id: string): Promise<void> {
  const { error } = await supabase.from('notifications').delete().eq('id', id);
  if (error) throw error;
}

// ---------------------------------------------------------------------
// Self-serve stamping (customer scans the counter QR; geofence-gated)
// ---------------------------------------------------------------------
export interface SelfServeStampResult {
  ok: boolean;
  error?: string;
  currentStamps?: number;
  maxStamps?: number;
  customerName?: string;
  distance?: number;
  radius?: number;
  added?: number;
}

/** The phone's IANA time zone. The customer is at the shop, so this is the
 *  shop's local day for the daily stamp limit. */
function deviceTimeZone(): string | null {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || null; } catch { return null; }
}

export async function selfServeStamp(
  campaignId: string,
  locationId: string,
  lat: number,
  lng: number,
  email?: string,
  code?: string,
  count?: number,
): Promise<SelfServeStampResult> {
  const { data, error } = await supabase.rpc('self_serve_stamp', {
    p_campaign: campaignId,
    p_location: locationId,
    p_lat: lat,
    p_lng: lng,
    p_email: email ?? null,
    p_code: code ?? null,
    p_count: count ?? 1,
    p_tz: deviceTimeZone(),
  });
  if (error) throw error;
  return (data ?? { ok: false, error: 'network' }) as SelfServeStampResult;
}

export async function setRecoveryCode(newCode: string, customerId?: string): Promise<number> {
  const { data, error } = await supabase.rpc('set_recovery_code', { p_new_code: newCode, p_customer_id: customerId ?? null });
  if (error) throw error;
  return (data as number) ?? 0;
}
