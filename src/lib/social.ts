import { supabase } from './supabase';

// Admin > Social posting: one video to YouTube, TikTok and Instagram through
// their official APIs. The work is done by the social-post edge function.

export type SocialProvider = 'youtube' | 'tiktok' | 'instagram';
export const SOCIAL_PROVIDERS: SocialProvider[] = ['youtube', 'tiktok', 'instagram'];
export const SOCIAL_NAMES: Record<SocialProvider, string> = { youtube: 'YouTube', tiktok: 'TikTok', instagram: 'Instagram' };

export type TargetState = 'queued' | 'uploading' | 'processing' | 'published' | 'failed';
export interface SocialConnection { provider: SocialProvider; account_name: string | null; connected_at: string; expires_at: string | null }
export interface SocialTarget { id: string; provider: SocialProvider; state: TargetState; url: string | null; error: string | null; updated_at: string }
export interface SocialPost { id: string; title: string; run_at: string; created_at: string; targets: SocialTarget[] }
export interface SocialState { connections: SocialConnection[]; posts: SocialPost[] }

/** What TikTok says about the connected account; its post form must use these. */
export interface TikTokCreator {
  creator_nickname: string;
  creator_username?: string;
  privacy_level_options: string[];
  comment_disabled: boolean;
  duet_disabled: boolean;
  stitch_disabled: boolean;
  max_video_post_duration_sec: number;
}

export interface NewSocialPost {
  video_path: string;
  video_size: number;
  thumb_path: string | null;
  title: string;
  description: string;
  tiktok_caption: string;
  instagram_caption: string;
  tags: string[];
  made_for_kids: boolean;
  ai_label: boolean;
  run_at: string | null;
  targets: Partial<Record<SocialProvider, Record<string, unknown>>>;
}

async function call<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('social-post', { body });
  if (error) {
    let msg = error.message;
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === 'function') {
      try { msg = ((await ctx.json()) as { error?: string }).error ?? msg; } catch { /* keep the generic one */ }
    }
    throw new Error(msg);
  }
  return data as T;
}

export async function getSocialState(): Promise<SocialState> {
  const { data, error } = await supabase.rpc('admin_social_state');
  if (error) throw new Error(error.message);
  return data as SocialState;
}

export const socialConnectUrl = (provider: SocialProvider) => call<{ url: string }>({ action: 'connect', provider }).then((r) => r.url);
export const socialDisconnect = (provider: SocialProvider) => call({ action: 'disconnect', provider });
export const tiktokCreatorInfo = () => call<TikTokCreator>({ action: 'tiktok_creator' });
export const createSocialPost = (p: NewSocialPost) => call<{ id: string }>({ action: 'create', ...p });
export const advanceSocialPosts = () => call<{ steps: number }>({ action: 'advance' });
export const retrySocialTarget = (target_id: string) => call({ action: 'retry', target_id });
export const deleteSocialPost = (post_id: string) => call({ action: 'delete', post_id });

/** Puts a file in the private social-posts bucket and returns its path. */
export async function uploadSocialFile(file: File, kind: 'video' | 'thumb'): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not signed in');
  const ext = (file.name.split('.').pop() ?? '').toLowerCase().replace(/[^a-z0-9]/g, '') || (kind === 'video' ? 'mp4' : 'jpg');
  const path = `${user.id}/${Date.now()}-${kind}.${ext}`;
  const { error } = await supabase.storage.from('social-posts').upload(path, file, { contentType: file.type });
  if (error) throw new Error(error.message);
  return path;
}
