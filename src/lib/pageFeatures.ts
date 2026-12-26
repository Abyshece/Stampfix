import {
  BadgePercent, BarChart3, ClipboardList, Gamepad2, Globe, Images, Instagram, MapPin, Megaphone, MessageSquareHeart, Stamp, Star, UserRound,
  UtensilsCrossed, Wifi, type LucideIcon,
} from 'lucide-react';
import { supabase } from './supabase';
import type { MyBusinessPage } from './businessPage';

// Everything on the Business page has an on/off switch: the shop's own (My
// page) and Stampfix's, per shop (Admin > B2B Clients). Off keeps the details
// saved; hidden by Stampfix means the shop doesn't see the feature at all.

export type PageFeature = 'card' | 'menu' | 'orders' | 'wifi' | 'feedback' | 'game' | 'stories' | 'review' | 'website' | 'instagram';
/** Parts of the dashboard Stampfix can hide from one shop. */
export type DashFeature = 'numbers' | 'offers' | 'deals' | 'staff' | 'locations';
export type ShopFeature = PageFeature | DashFeature;

export interface FeatureInfo<K extends string = PageFeature> { key: K; icon: LucideIcon; tint: string; label: string; pro?: boolean }
export const PAGE_FEATURES: FeatureInfo[] = [
  { key: 'card', icon: Stamp, tint: '#0EA5E9', label: 'Stamp card' },
  { key: 'menu', icon: UtensilsCrossed, tint: '#EA580C', label: 'Menu' },
  { key: 'orders', icon: ClipboardList, tint: '#D97706', label: 'Table orders' },
  { key: 'wifi', icon: Wifi, tint: '#16A34A', label: 'Wi-Fi' },
  { key: 'feedback', icon: MessageSquareHeart, tint: '#2563EB', label: 'Private feedback' },
  { key: 'review', icon: Star, tint: '#F59E0B', label: 'Google review', pro: true },
  { key: 'instagram', icon: Instagram, tint: '#DD2A7B', label: 'Instagram', pro: true },
  { key: 'stories', icon: Images, tint: '#DB2777', label: 'Photos and videos', pro: true },
  { key: 'website', icon: Globe, tint: '#4F46E5', label: 'Website', pro: true },
  { key: 'game', icon: Gamepad2, tint: '#7C3AED', label: 'Game' },
];
export const DASH_FEATURES: FeatureInfo<DashFeature>[] = [
  { key: 'numbers', icon: BarChart3, tint: '#2563EB', label: 'My numbers (Insights)' },
  { key: 'offers', icon: Megaphone, tint: '#DB2777', label: 'Send an offer (Campaigns)' },
  { key: 'deals', icon: BadgePercent, tint: '#EA580C', label: 'Deals' },
  { key: 'staff', icon: UserRound, tint: '#7C3AED', label: 'My team (Staff)' },
  { key: 'locations', icon: MapPin, tint: '#0F766E', label: 'My shops (Locations)' },
];

/** The links behind the review, website and Instagram switches (keys of campaign.socialLinks). */
export const FEATURE_LINKS: Record<'review' | 'website' | 'instagram', string[]> = {
  review: ['googleReview'],
  website: ['website', 'order', 'delivery'],
  instagram: ['instagram', 'facebook', 'tiktok', 'linkedin'],
};

/** What guests don't get: switched off by the shop or hidden by Stampfix. */
export function featuresOff(page: MyBusinessPage | null): string[] {
  return [...(page?.featuresOff ?? []), ...(page?.featuresHidden ?? [])];
}

/** The shop's links without the ones that are off. */
export function shownLinks(links: Record<string, string> | null | undefined, off: string[]): Record<string, string> {
  const gone = (Object.keys(FEATURE_LINKS) as (keyof typeof FEATURE_LINKS)[]).filter((k) => off.includes(k)).flatMap((k) => FEATURE_LINKS[k]);
  return Object.fromEntries(Object.entries(links ?? {}).filter(([k]) => !gone.includes(k)));
}

/** The page's Wi-Fi, feedback and game as guests get them (for printed stickers). */
export function shownPage(page: MyBusinessPage | null): MyBusinessPage | null {
  if (!page?.extras) return page;
  const off = featuresOff(page);
  const x = page.extras;
  return { ...page, extras: {
    ...x, wifiSsid: off.includes('wifi') ? null : x.wifiSsid, feedbackOn: x.feedbackOn && !off.includes('feedback'), gameOn: x.gameOn && !off.includes('game'),
  } };
}

/** The shop switches one thing on or off. The new list of what is off, or null when it failed. */
export async function setPageFeature(campaignId: string, key: PageFeature, on: boolean): Promise<string[] | null> {
  const { data, error } = await supabase.rpc('set_page_feature', { p_campaign: campaignId, p_key: key, p_on: on });
  const d = data as { ok?: boolean; features_off?: string[] } | null;
  return error || !d?.ok ? null : d.features_off ?? [];
}

/** The page after setPageFeature() (feedback and the game have their own flag on the page). */
export function withFeature(page: MyBusinessPage, key: PageFeature, on: boolean, off: string[]): MyBusinessPage {
  const x = page.extras;
  return { ...page, featuresOff: off, extras: x && { ...x, feedbackOn: key === 'feedback' ? on : x.feedbackOn, gameOn: key === 'game' ? on : x.gameOn } };
}

/** "Only the stamp card": the card on, everything else off (its details stay saved).
 *  Table orders are left alone: they stop with the menu, and come back with it. */
export async function onlyStampCard(campaignId: string, start: MyBusinessPage, menuOn: boolean): Promise<{ page: MyBusinessPage; ok: boolean }> {
  let page = start;
  const off = (k: PageFeature) => (k === 'menu' ? !menuOn : k === 'feedback' ? !page.extras?.feedbackOn : k === 'game' ? !page.extras?.gameOn : !!page.featuresOff?.includes(k));
  for (const { key } of PAGE_FEATURES) {
    const on = key === 'card';
    if (key === 'orders' || page.featuresHidden?.includes(key) || off(key) === !on) continue;
    const list = await setPageFeature(campaignId, key, on);
    if (!list) return { page, ok: false };
    page = withFeature(page, key, on, list);
  }
  return { page, ok: true };
}

/** Whether new customers can get this shop's stamp card (yes when we can't tell: the database checks again). */
export async function stampCardOn(campaignId: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('shop_feature_on', { p_campaign: campaignId, p_key: 'card' });
  return !!error || data !== false;
}

// ---- Admin: the switches for one shop -----------------------------------------

export interface AdminShopFeatures {
  /** Hidden from this shop by Stampfix. */
  hidden: string[];
  /** Page features the shop itself has off (or not set up). */
  shopOff: string[];
}

export async function getAdminShopFeatures(merchantId: string): Promise<AdminShopFeatures> {
  const { data, error } = await supabase.rpc('admin_shop_features', { p_merchant: merchantId });
  if (error) throw error;
  const d = (data ?? {}) as { hidden?: string[]; shop_off?: string[] };
  return { hidden: d.hidden ?? [], shopOff: d.shop_off ?? [] };
}
