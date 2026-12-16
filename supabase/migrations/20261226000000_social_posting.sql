-- =====================================================================
-- Social posting (Admin > Social posting).
--
-- Post one short video to YouTube, TikTok and Instagram at once, through
-- each platform's official API. The accounts are connected with their own
-- "Connect" (OAuth) buttons; no password is ever stored here.
--
--  1. social_connections: one row per platform. Its tokens are encrypted by
--     the social-post function (key SOCIAL_TOKEN_KEY) before they get here,
--     and only that function (service role) reads or writes them.
--  2. social_posts / social_targets: a post and one target per platform it
--     goes to. A target moves queued -> uploading -> processing ->
--     published, or failed (with the platform's error).
--  3. Storage bucket social-posts: private; only platform admins can add,
--     read or remove files. The function removes a post's files once every
--     platform has it.
--  4. admin_social_state() for the admin page (no tokens in it).
--  5. Every 5 minutes, while a target is waiting or processing (or the
--     Instagram token needs its refresh), the database asks the function to
--     move things along. That is what posts the scheduled ones.
--
-- Safe to run more than once.
-- =====================================================================

-- ---- 1. Connected accounts -------------------------------------------------------
create table if not exists public.social_connections (
  provider          text primary key check (provider in ('youtube', 'tiktok', 'instagram')),
  account_id        text,
  account_name      text,
  access_token      text not null,   -- encrypted
  refresh_token     text,            -- encrypted
  expires_at        timestamptz,
  refresh_expires_at timestamptz,
  connected_by      uuid references auth.users(id) on delete set null,
  connected_at      timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
alter table public.social_connections enable row level security;
revoke all on public.social_connections from anon, authenticated;

-- ---- 2. Posts ----------------------------------------------------------------------
create table if not exists public.social_posts (
  id            uuid primary key default gen_random_uuid(),
  created_by    uuid references auth.users(id) on delete set null,
  video_path    text not null,
  video_size    bigint not null,
  thumb_path    text,
  title         text not null,
  description   text not null default '',   -- YouTube
  tiktok_caption text not null default '',
  instagram_caption text not null default '',
  tags          text[] not null default '{}',
  made_for_kids boolean not null default false,
  ai_label      boolean not null default true,
  run_at        timestamptz not null default now(),
  files_removed boolean not null default false,
  created_at    timestamptz not null default now()
);
alter table public.social_posts enable row level security;
revoke all on public.social_posts from anon, authenticated;

create table if not exists public.social_targets (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references public.social_posts(id) on delete cascade,
  provider    text not null check (provider in ('youtube', 'tiktok', 'instagram')),
  options     jsonb not null default '{}',
  state       text not null default 'queued'
              check (state in ('queued', 'uploading', 'processing', 'published', 'failed')),
  external_id text,   -- YouTube video id, TikTok publish id, Instagram container id
  url         text,
  error       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (post_id, provider)
);
create index if not exists social_targets_open_idx on public.social_targets (state)
  where state in ('queued', 'uploading', 'processing');
alter table public.social_targets enable row level security;
revoke all on public.social_targets from anon, authenticated;

-- ---- 3. Storage (private) ------------------------------------------------------------
-- 100 MB per file; on Supabase's free plan the project-wide limit of 50 MB applies first.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('social-posts', 'social-posts', false, 104857600, array['video/mp4', 'video/quicktime', 'image/jpeg'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "social_posts_admin_insert" on storage.objects;
create policy "social_posts_admin_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'social-posts' and public.is_platform_admin());
drop policy if exists "social_posts_admin_read" on storage.objects;
create policy "social_posts_admin_read" on storage.objects for select to authenticated
  using (bucket_id = 'social-posts' and public.is_platform_admin());
drop policy if exists "social_posts_admin_delete" on storage.objects;
create policy "social_posts_admin_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'social-posts' and public.is_platform_admin());

-- ---- 4. Admin page ---------------------------------------------------------------------
create or replace function public.admin_social_state()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.can_view_admin() then raise exception 'Not authorised'; end if;
  return jsonb_build_object(
    'connections', coalesce((select jsonb_agg(jsonb_build_object(
        'provider', c.provider, 'account_name', c.account_name,
        'connected_at', c.connected_at, 'expires_at', coalesce(c.refresh_expires_at, c.expires_at)))
      from public.social_connections c), '[]'::jsonb),
    'posts', coalesce((select jsonb_agg(jsonb_build_object(
        'id', p.id, 'title', p.title, 'run_at', p.run_at, 'created_at', p.created_at,
        'targets', coalesce((select jsonb_agg(jsonb_build_object(
            'id', t.id, 'provider', t.provider, 'state', t.state, 'url', t.url,
            'error', t.error, 'updated_at', t.updated_at) order by t.provider)
          from public.social_targets t where t.post_id = p.id), '[]'::jsonb))
        order by p.created_at desc)
      from (select * from public.social_posts order by created_at desc limit 30) p), '[]'::jsonb));
end $$;

revoke execute on function public.admin_social_state() from public, anon;
grant execute on function public.admin_social_state() to authenticated;

-- ---- 5. Schedule ---------------------------------------------------------------------
create or replace function public.social_secret_ok(p_secret text)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(p_secret, '') <> ''
     and exists (select 1 from vault.decrypted_secrets where name = 'social_cron_secret' and decrypted_secret = p_secret);
$$;
revoke execute on function public.social_secret_ok(text) from public, anon, authenticated;

create or replace function public.social_tick()
returns bigint language plpgsql volatile security definer set search_path = public as $$
declare
  v_url    text;
  v_secret text;
begin
  if not exists (select 1 from public.social_targets t join public.social_posts p on p.id = t.post_id
                  where t.state in ('uploading', 'processing') or (t.state = 'queued' and p.run_at <= now()))
     and not exists (select 1 from public.social_connections
                      where provider = 'instagram' and expires_at < now() + interval '10 days') then
    return null;
  end if;
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'project_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'social_cron_secret';
  if v_url is null or v_secret is null then return null; end if;
  return net.http_post(
    url     := v_url || '/functions/v1/social-post',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-social-secret', v_secret),
    body    := jsonb_build_object('action', 'tick'));
end $$;
revoke execute on function public.social_tick() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'vault')
     and not exists (select 1 from vault.secrets where name = 'social_cron_secret') then
    perform vault.create_secret(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'social_cron_secret');
  end if;
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'stampfix-social-tick';
    perform cron.schedule('stampfix-social-tick', '*/5 * * * *', 'select public.social_tick()');
  end if;
end $$;
