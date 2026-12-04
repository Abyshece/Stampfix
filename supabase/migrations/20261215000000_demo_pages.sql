-- =====================================================================
-- Demo engine (Admin > Demo pages).
--
-- The team builds a demo Business page for a shop it is reaching out to:
-- photos, videos, stamp card, links, Wi-Fi, menu. Each demo gets a short
-- number, so its address is easy to say on the phone: stampfix.app/4821.
--
--  1. demo_pages: one row per demo. Numbers are never reused (a deleted
--     demo keeps its row, emptied), so an old email never opens another
--     shop's page. Demos switch off after 60 days unless extended.
--  2. Storage bucket demo-pages: public to read, only admins can add or
--     remove files.
--  3. Admin functions to list, save, extend and delete demos.
--  4. demo_page(code) for the public page (rate-limited per IP, so nobody
--     can walk through the numbers) and track_demo_view(code) for the
--     "opened" count (admins' own visits don't count).
--  5. Outreach: {demo_link} in email and Instagram templates becomes the
--     shop's demo address. A lead without a live demo is skipped when its
--     email template uses {demo_link} (reason "no_demo"), so no email goes
--     out with a missing link. Same for emails the AI finder queues by
--     itself. Instagram messages are sent by hand: there the link is just
--     left empty for a shop without a demo.
--
-- Safe to run more than once.
-- =====================================================================

-- ---- 1. Demo pages -----------------------------------------------------------
create table if not exists public.demo_pages (
  id              uuid primary key default gen_random_uuid(),
  code            text not null unique check (code ~ '^[1-9][0-9]{3,5}$'),
  lead_id         uuid references public.outreach_leads(id) on delete set null,
  business_name   text not null check (length(btrim(business_name)) between 1 and 80),
  lang            text not null default 'de' check (lang in ('de', 'en')),
  data            jsonb not null default '{}'::jsonb
                    check (jsonb_typeof(data) = 'object' and pg_column_size(data) <= 65536),
  created_by      uuid default auth.uid(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  expires_at      timestamptz not null default now() + interval '60 days',
  deleted_at      timestamptz,
  views           integer not null default 0,
  first_viewed_at timestamptz,
  last_viewed_at  timestamptz
);
create index if not exists demo_pages_lead_idx on public.demo_pages (lead_id);
alter table public.demo_pages enable row level security;
-- No policies: only the functions below read or write demo pages.
revoke all on public.demo_pages from anon, authenticated;

-- A new number: 4 digits, more only once they run out. Never one used before.
create or replace function public.demo_new_code()
returns text language plpgsql volatile set search_path = public as $$
declare
  v_code   text;
  v_digits integer := 4;
  v_tries  integer := 0;
begin
  loop
    v_tries := v_tries + 1;
    if v_tries > 300 then
      v_digits := v_digits + 1;
      v_tries := 1;
      if v_digits > 6 then raise exception 'no_code_left'; end if;
    end if;
    v_code := (floor(random() * 9 * power(10, v_digits - 1)) + power(10, v_digits - 1))::bigint::text;
    exit when not exists (select 1 from public.demo_pages where code = v_code);
  end loop;
  return v_code;
end $$;
revoke execute on function public.demo_new_code() from public, anon, authenticated;

-- The address of a lead's live demo, or null.
create or replace function public.demo_link_for(p_lead uuid)
returns text language sql stable security definer set search_path = public as $$
  select 'https://stampfix.app/' || d.code
    from public.demo_pages d
   where d.lead_id = p_lead and d.deleted_at is null and d.expires_at > now()
   order by d.created_at desc
   limit 1;
$$;
revoke execute on function public.demo_link_for(uuid) from public, anon, authenticated;

create or replace function public.demo_page_json(d public.demo_pages)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', d.id, 'code', d.code, 'lead_id', d.lead_id, 'business_name', d.business_name, 'lang', d.lang, 'data', d.data,
    'created_at', d.created_at, 'updated_at', d.updated_at, 'expires_at', d.expires_at, 'expired', d.expires_at <= now(),
    'views', d.views, 'first_viewed_at', d.first_viewed_at, 'last_viewed_at', d.last_viewed_at,
    'lead', (select jsonb_build_object('business_name', l.business_name, 'city', l.city, 'email', l.email, 'email_status', l.email_status)
               from public.outreach_leads l where l.id = d.lead_id));
$$;
revoke execute on function public.demo_page_json(public.demo_pages) from public, anon, authenticated;

-- ---- 2. Storage for photos and videos --------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('demo-pages', 'demo-pages', true, 20971520, array['image/jpeg', 'image/webp', 'image/png', 'video/mp4'])
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "demo_pages_admin_insert" on storage.objects;
create policy "demo_pages_admin_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'demo-pages' and public.is_platform_admin());
drop policy if exists "demo_pages_admin_read" on storage.objects;
create policy "demo_pages_admin_read" on storage.objects for select to authenticated
  using (bucket_id = 'demo-pages' and public.is_platform_admin());
drop policy if exists "demo_pages_admin_delete" on storage.objects;
create policy "demo_pages_admin_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'demo-pages' and public.is_platform_admin());

-- ---- 3. Admin ----------------------------------------------------------------
create or replace function public.admin_demo_pages()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.can_view_admin() then raise exception 'Not authorised'; end if;
  return coalesce((select jsonb_agg(public.demo_page_json(d) order by d.created_at desc)
                     from public.demo_pages d where d.deleted_at is null), '[]'::jsonb);
end $$;

create or replace function public.admin_save_demo_page(
  p_id uuid, p_business_name text, p_lang text, p_lead uuid, p_data jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v public.demo_pages;
begin
  if not public.is_platform_admin() then raise exception 'Not authorised'; end if;
  if p_business_name is null or length(btrim(p_business_name)) not between 1 and 80 then raise exception 'invalid_name'; end if;
  if p_lang not in ('de', 'en') then raise exception 'invalid_lang'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' then raise exception 'invalid_data'; end if;
  if p_lead is not null and not exists (select 1 from public.outreach_leads where id = p_lead) then raise exception 'invalid_lead'; end if;

  if p_id is null then
    insert into public.demo_pages (code, lead_id, business_name, lang, data)
    values (public.demo_new_code(), p_lead, btrim(p_business_name), p_lang, p_data)
    returning * into v;
  else
    update public.demo_pages
       set lead_id = p_lead, business_name = btrim(p_business_name), lang = p_lang, data = p_data, updated_at = now()
     where id = p_id and deleted_at is null
     returning * into v;
    if not found then raise exception 'not_found'; end if;
  end if;
  return public.demo_page_json(v);
end $$;

create or replace function public.admin_extend_demo_page(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v public.demo_pages;
begin
  if not public.is_platform_admin() then raise exception 'Not authorised'; end if;
  update public.demo_pages set expires_at = now() + interval '60 days', updated_at = now()
   where id = p_id and deleted_at is null
   returning * into v;
  if not found then raise exception 'not_found'; end if;
  return public.demo_page_json(v);
end $$;

-- The number stays taken, so an old link never opens another shop.
create or replace function public.admin_delete_demo_page(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_platform_admin() then raise exception 'Not authorised'; end if;
  update public.demo_pages
     set deleted_at = now(), data = '{}'::jsonb, lead_id = null, business_name = 'deleted', updated_at = now()
   where id = p_id and deleted_at is null;
end $$;

revoke execute on function public.admin_demo_pages() from public, anon;
revoke execute on function public.admin_save_demo_page(uuid, text, text, uuid, jsonb) from public, anon;
revoke execute on function public.admin_extend_demo_page(uuid) from public, anon;
revoke execute on function public.admin_delete_demo_page(uuid) from public, anon;
grant execute on function public.admin_demo_pages() to authenticated;
grant execute on function public.admin_save_demo_page(uuid, text, text, uuid, jsonb) to authenticated;
grant execute on function public.admin_extend_demo_page(uuid) to authenticated;
grant execute on function public.admin_delete_demo_page(uuid) to authenticated;

-- ---- 4. The public page ------------------------------------------------------
create or replace function public.demo_client_ip()
returns text language plpgsql stable set search_path = public as $$
declare
  v_headers json;
begin
  begin
    v_headers := current_setting('request.headers', true)::json;
  exception when others then
    v_headers := null;
  end;
  return nullif(btrim(split_part(coalesce(v_headers ->> 'x-forwarded-for', ''), ',', 1)), '');
end $$;
revoke execute on function public.demo_client_ip() from public, anon, authenticated;

create or replace function public.demo_page(p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_ip text := public.demo_client_ip();
  v    public.demo_pages;
begin
  if not public.rate_limit_hit('demo_page', v_ip, 120, 600, 900) then
    return jsonb_build_object('error', 'rate_limited');
  end if;
  -- Someone blocked for guessing numbers waits, even for a real one.
  if exists (select 1 from public.rate_limits r
              where r.bucket = 'demo_miss' and r.key = v_ip and r.blocked_until > now()) then
    return jsonb_build_object('error', 'rate_limited');
  end if;
  select * into v from public.demo_pages
   where code = p_code and deleted_at is null and expires_at > now();
  if not found then
    -- Numbers that lead nowhere count extra: trying many in a row gets blocked.
    if not public.rate_limit_hit('demo_miss', v_ip, 20, 600, 1800) then
      return jsonb_build_object('error', 'rate_limited');
    end if;
    return null;
  end if;
  return jsonb_build_object('code', v.code, 'business_name', v.business_name, 'lang', v.lang, 'data', v.data);
end $$;

create or replace function public.track_demo_view(p_code text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if public.can_view_admin() then return; end if; -- our own visits don't count
  if not public.rate_limit_hit('demo_view', coalesce(public.demo_client_ip(), '') || ':' || coalesce(p_code, ''), 5, 3600, 3600) then
    return;
  end if;
  update public.demo_pages
     set views = views + 1,
         first_viewed_at = coalesce(first_viewed_at, now()),
         last_viewed_at = now()
   where code = p_code and deleted_at is null and expires_at > now();
end $$;

revoke execute on function public.demo_page(text) from public;
revoke execute on function public.track_demo_view(text) from public;
grant execute on function public.demo_page(text) to anon, authenticated;
grant execute on function public.track_demo_view(text) to anon, authenticated;

-- ---- 5. Outreach: {demo_link} ----------------------------------------------------
create or replace function public.outreach_render(p_tpl text, p_lead outreach_leads, p_default_first text)
 returns text
 language sql
 stable
 set search_path to 'public'
as $function$
  select replace(replace(replace(replace(replace(coalesce(p_tpl, ''),
           '{first_line}', coalesce(nullif(btrim(p_lead.first_line), ''), coalesce(p_default_first, ''))),
           '{business}', btrim(p_lead.business_name)),
           '{city}', coalesce(nullif(btrim(p_lead.city), ''), 'your area')),
           '{category}', coalesce(nullif(btrim(p_lead.category), ''), 'local shops')),
           '{demo_link}', coalesce(public.demo_link_for(p_lead.id), ''));
$function$;

create or replace function public.admin_outreach_queue(p_ids uuid[], p_kind text default 'first'::text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  s        public.outreach_settings;
  l        public.outreach_leads;
  v_reason text;
  v_queued integer := 0;
  v_skip   jsonb := '[]'::jsonb;
begin
  if not public.is_platform_admin() then raise exception 'Not authorised'; end if;
  if p_kind not in ('first','followup') then raise exception 'invalid_kind'; end if;
  if coalesce(cardinality(p_ids), 0) = 0 or cardinality(p_ids) > 500 then raise exception 'invalid_ids'; end if;
  select * into s from public.outreach_settings where id = 1;

  for l in select * from public.outreach_leads where id = any (p_ids) order by created_at for update loop
    v_reason := case
      when l.email is null then 'no_email'
      when p_kind = 'first' and l.email_status <> 'new' then 'not_new'
      when p_kind = 'followup' and l.email_status <> 'sent' then 'not_sent'
      when p_kind = 'followup' and l.email_sent_at > now() - make_interval(days => s.followup_days) then 'too_soon'
      when public.outreach_country_block(l.country, l.region) is not null then public.outreach_country_block(l.country, l.region)
      when exists (select 1 from public.outreach_messages m
                    where m.lead_id = l.id and m.kind = p_kind and m.status not in ('cancelled','failed')) then 'already_queued'
      when position('{demo_link}' in (case when p_kind = 'followup' then s.followup_subject_tpl || s.followup_tpl else s.subject_tpl || s.body_tpl end)) > 0
           and public.demo_link_for(l.id) is null then 'no_demo'
      else public.outreach_blocked_reason(l.email) end;
    if v_reason is not null then
      v_skip := v_skip || jsonb_build_object('id', l.id, 'business', l.business_name, 'reason', v_reason);
      continue;
    end if;
    insert into public.outreach_messages (lead_id, kind, to_email, subject, body)
    values (l.id, p_kind, lower(l.email),
            public.outreach_render(case when p_kind = 'followup' then s.followup_subject_tpl else s.subject_tpl end, l, s.default_first_line),
            public.outreach_render(case when p_kind = 'followup' then s.followup_tpl else s.body_tpl end, l, s.default_first_line)
              || E'\n\n' || s.footer);
    update public.outreach_leads set email_status = case when p_kind = 'followup' then 'followup_queued' else 'queued' end,
                                     updated_at = now()
     where id = l.id;
    v_queued := v_queued + 1;
  end loop;
  perform public.admin_audit('outreach.queue', 'outreach', null, v_queued || ' ' || p_kind || ' emails queued',
                             jsonb_build_object('queued', v_queued, 'skipped', jsonb_array_length(v_skip)));
  return jsonb_build_object('queued', v_queued, 'skipped', v_skip);
end $function$;

-- The AI email finder queues emails by itself (when "queue what it finds" is
-- on): the same no_demo check. Everything else is unchanged.
CREATE OR REPLACE FUNCTION public.outreach_ai_save(p_id uuid, p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  s         public.outreach_settings;
  l         public.outreach_leads;
  v_outcome text := coalesce(p->>'outcome', '');
  v_email   text := nullif(lower(btrim(coalesce(p->>'email', ''))), '');
  v_source  text := nullif(left(btrim(coalesce(p->>'source', '')), 500), '');
  v_note    text := nullif(left(btrim(coalesce(p->>'note', '')), 500), '');
  v_search  text := nullif(left(btrim(coalesce(p->>'search', '')), 200), '');
  v_site    text := nullif(left(btrim(coalesce(p->>'website', '')), 500), '');
  v_checked boolean := coalesce((p->>'website_checked')::boolean, false);
  v_ig      text := public.outreach_clean_instagram(p->>'instagram');
  v_dup     text;
  v_reason  text;
  v_queued  boolean := false;
begin
  if v_outcome not in ('found','suggested','not_found','failed','retry','requeue') then raise exception 'invalid_outcome'; end if;
  select * into s from public.outreach_settings where id = 1;
  select * into l from public.outreach_leads where id = p_id for update;
  if not found then return jsonb_build_object('status', 'gone'); end if;
  if l.ai_status is distinct from 'working' then return jsonb_build_object('status', 'not_working'); end if;
  -- Got an address by hand (or was marked not to email) during the search: keep that.
  if not public.outreach_ai_wanted(l) then
    update public.outreach_leads set ai_status = null, ai_queued_at = null, ai_started_at = null, updated_at = now() where id = p_id;
    return jsonb_build_object('status', 'skipped');
  end if;

  if v_outcome = 'requeue' then
    update public.outreach_leads set ai_status = 'queued', ai_started_at = null, ai_attempts = greatest(ai_attempts - 1, 0), updated_at = now()
     where id = p_id;
    return jsonb_build_object('status', 'queued');
  end if;
  if v_outcome = 'retry' then
    update public.outreach_leads
       set ai_status = case when ai_attempts >= 3 then 'failed' else 'queued' end,
           ai_note = coalesce(v_note, ai_note), ai_started_at = null,
           ai_checked_at = case when ai_attempts >= 3 then now() else ai_checked_at end,
           updated_at = now()
     where id = p_id
     returning ai_status into v_outcome;
    return jsonb_build_object('status', v_outcome);
  end if;

  if v_email is not null and (length(v_email) > 254 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') then v_email := null; end if;
  if v_outcome in ('found','suggested') and v_email is null then v_outcome := 'not_found'; end if;
  -- One address can't belong to two shops in the list.
  if v_email is not null then
    select o.business_name into v_dup from public.outreach_leads o where lower(o.email) = v_email and o.id <> p_id limit 1;
    if v_dup is not null then
      v_note := left('Found ' || v_email || ', but ' || v_dup || ' in your list already has that address.', 500);
      v_outcome := 'not_found';
      v_email := null;
    end if;
  end if;
  -- Instagram and website only fill what's empty, and never take another shop's.
  if v_ig is not null and (l.instagram is not null
      or exists (select 1 from public.outreach_leads o where lower(o.instagram) = lower(v_ig) and o.id <> p_id)) then
    v_ig := null;
  end if;
  if l.website is not null then v_site := null; end if;

  begin
    update public.outreach_leads o
       set email = case when v_outcome = 'found' then v_email else o.email end,
           email_source = case when v_outcome = 'found' then coalesce(v_source, 'found by AI') else o.email_source end,
           ai_status = v_outcome,
           ai_email = case when v_outcome in ('found','suggested') then v_email end,
           ai_source = case when v_outcome in ('found','suggested') then v_source end,
           ai_note = v_note,
           ai_search = coalesce(v_search, o.ai_search),
           ai_checked_at = now(),
           ai_started_at = null,
           website = coalesce(o.website, v_site),
           website_checked_at = case when v_checked then now() else o.website_checked_at end,
           instagram = coalesce(o.instagram, v_ig),
           updated_at = now()
     where o.id = p_id
     returning * into l;
  exception when unique_violation then
    -- Another shop took the same address or account a moment ago.
    update public.outreach_leads
       set ai_status = 'not_found', ai_email = null, ai_source = null, ai_checked_at = now(), ai_started_at = null,
           ai_note = left('Found ' || coalesce(v_email, 'an address') || ', but another shop in your list already has it.', 500),
           updated_at = now()
     where id = p_id
     returning * into l;
    v_outcome := 'not_found';
  end;

  -- Into the email queue, with the same checks as queuing by hand.
  if v_outcome = 'found' and s.ai_auto_queue then
    v_reason := case
      when l.email_status <> 'new' then 'not_new'
      when public.outreach_country_block(l.country, l.region) is not null then public.outreach_country_block(l.country, l.region)
      when exists (select 1 from public.outreach_messages m
                    where m.lead_id = l.id and m.kind = 'first' and m.status not in ('cancelled','failed')) then 'already_queued'
      when position('{demo_link}' in s.subject_tpl || s.body_tpl) > 0
           and public.demo_link_for(l.id) is null then 'no_demo'
      else public.outreach_blocked_reason(l.email) end;
    if v_reason is null then
      insert into public.outreach_messages (lead_id, kind, to_email, subject, body)
      values (l.id, 'first', lower(l.email),
              public.outreach_render(s.subject_tpl, l, s.default_first_line),
              public.outreach_render(s.body_tpl, l, s.default_first_line) || E'\n\n' || s.footer);
      update public.outreach_leads set email_status = 'queued', updated_at = now() where id = l.id;
      v_queued := true;
    end if;
  end if;

  -- A search went through, so an earlier error is over.
  update public.outreach_settings set ai_last_error = null where id = 1 and ai_last_error is not null;
  return jsonb_build_object('status', v_outcome, 'queued', v_queued, 'not_queued', v_reason);
end $function$;
