-- =====================================================================
-- Demo pages: email a shop its demo from Admin > Demo pages.
--
-- The demo-send-email function sends it through Resend from
-- hello@stampfix.app, with the team's text (bold, italic, links, lists),
-- a button to the demo, our postal address and an unsubscribe link.
--
--  * Every email is logged: to whom, the full text, the shop's country,
--    whether the admin confirmed the shop agreed to get it, and who sent it.
--  * Refused: a switched-off or deleted demo, an address that unsubscribed,
--    bounced or reported spam (outreach_suppressions), a linked Outreach
--    lead that stopped emails, the same demo again within 10 minutes, and
--    more than 50 demo emails in 24 hours.
--  * In countries where email to a business needs its consent first (the
--    same list as Outreach: outreach_country_block) and when the country
--    isn't known, the admin must confirm the shop agreed.
--  * The unsubscribe link and Resend's bounce and spam reports work for
--    these emails too; Outreach's own emails behave exactly as before.
--
-- Only platform admins send; view-only admins can read.
-- Safe to run more than once.
-- =====================================================================

-- ---- 1. The log ------------------------------------------------------------
create table if not exists public.demo_emails (
  id            uuid primary key default gen_random_uuid(),
  demo_id       uuid references public.demo_pages(id) on delete set null,
  demo_code     text not null,
  business_name text not null,
  lead_id       uuid references public.outreach_leads(id) on delete set null,
  to_email      text not null check (to_email = lower(to_email) and to_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  subject       text not null check (length(btrim(subject)) between 1 and 200),
  body_html     text not null check (length(body_html) between 1 and 60000),
  body_text     text not null check (length(body_text) between 1 and 30000),
  lang          text not null check (lang in ('de', 'en')),
  -- The shop's country as the admin confirmed it ('XX': another country); null: not known.
  country       text check (country is null or country ~ '^[A-Z]{2}$'),
  -- The admin confirmed the shop agreed to get this email.
  consent       boolean not null default false,
  status        text not null default 'sending' check (status in ('sending', 'sent', 'failed', 'bounced', 'complained')),
  resend_id     text,
  error         text,
  unsub_token   uuid not null,
  sent_by       uuid,
  sent_by_email text,
  created_at    timestamptz not null default now()
);
create index if not exists demo_emails_demo_idx on public.demo_emails (demo_id, created_at desc);
create index if not exists demo_emails_created_idx on public.demo_emails (created_at desc);
create unique index if not exists demo_emails_token_key on public.demo_emails (unsub_token);
create unique index if not exists demo_emails_resend_key on public.demo_emails (resend_id) where resend_id is not null;
alter table public.demo_emails enable row level security;
-- No policies: only the functions below read or write it.
revoke all on public.demo_emails from anon, authenticated;

-- ---- 2. The team's own default text per language -----------------------------
-- No row: the built-in text (supabase/functions/demo-send-email/render.ts).
create table if not exists public.demo_email_templates (
  lang       text primary key check (lang in ('de', 'en')),
  subject    text not null check (length(btrim(subject)) between 1 and 200),
  body_html  text not null check (length(body_html) between 1 and 30000),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
alter table public.demo_email_templates enable row level security;
revoke all on public.demo_email_templates from anon, authenticated;

-- ---- 3. Admin ----------------------------------------------------------------

-- What the email window needs: the demo, its Outreach lead, the emails sent
-- for it and the saved default texts.
create or replace function public.admin_demo_email_info(p_demo uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  d public.demo_pages;
begin
  if not public.can_view_admin() then raise exception 'Not authorised'; end if;
  select * into d from public.demo_pages where id = p_demo and deleted_at is null;
  if not found then raise exception 'not_found'; end if;
  return jsonb_build_object(
    'demo', jsonb_build_object('id', d.id, 'code', d.code, 'business_name', d.business_name, 'lang', d.lang,
                               'expired', d.expires_at <= now(), 'views', d.views, 'last_viewed_at', d.last_viewed_at),
    'lead', (select jsonb_build_object(
                      'email', nullif(lower(btrim(l.email)), ''), 'country', l.country, 'email_status', l.email_status,
                      'outreach_queued', exists (select 1 from public.outreach_messages m
                                                  where m.lead_id = l.id and m.status in ('queued', 'sending')),
                      'suppressed', exists (select 1 from public.outreach_suppressions s
                                             where s.email = lower(btrim(l.email))))
               from public.outreach_leads l where l.id = d.lead_id),
    'history', coalesce((select jsonb_agg(jsonb_build_object(
                           'id', e.id, 'to', e.to_email, 'subject', e.subject, 'status', e.status, 'error', e.error,
                           'consent', e.consent, 'country', e.country, 'sent_by_email', e.sent_by_email, 'created_at', e.created_at)
                           order by e.created_at desc)
                           from public.demo_emails e where e.demo_id = d.id), '[]'::jsonb),
    'templates', coalesce((select jsonb_object_agg(t.lang, jsonb_build_object('subject', t.subject, 'body_html', t.body_html))
                             from public.demo_email_templates t), '{}'::jsonb));
end $$;

-- Called by demo-send-email with the admin's own login, before Resend is asked.
-- Checks everything and logs the email as 'sending'.
create or replace function public.admin_demo_email_start(
  p_demo uuid, p_to text, p_subject text, p_html text, p_text text, p_lang text,
  p_country text, p_consent boolean, p_token uuid)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  d       public.demo_pages;
  l       public.outreach_leads;
  v_to    text := lower(btrim(coalesce(p_to, '')));
  v_cc    text := nullif(upper(btrim(coalesce(p_country, ''))), '');
  v_id    uuid;
begin
  if not public.is_platform_admin() then raise exception 'Not authorised'; end if;
  select * into d from public.demo_pages where id = p_demo and deleted_at is null;
  if not found then raise exception 'not_found'; end if;
  if d.expires_at <= now() then raise exception 'demo_off'; end if;
  if v_to !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_to) > 254 then raise exception 'bad_email'; end if;
  if v_cc is not null and v_cc !~ '^[A-Z]{2}$' then raise exception 'bad_country'; end if;
  if p_lang not in ('de', 'en') then raise exception 'bad_lang'; end if;
  if p_token is null then raise exception 'bad_request'; end if;
  if exists (select 1 from public.outreach_suppressions s where s.email = v_to) then raise exception 'suppressed'; end if;
  if d.lead_id is not null then
    select * into l from public.outreach_leads where id = d.lead_id;
    if found and l.email_status in ('unsubscribed', 'bounced', 'complained', 'not_interested') then raise exception 'lead_stopped'; end if;
  end if;
  -- Consent first where the law asks for it, and whenever the country isn't known.
  if (v_cc is null or public.outreach_country_block(v_cc, null) = 'consent_country') and p_consent is not true then
    raise exception 'consent_needed';
  end if;

  -- One send per demo at a time, so two quick clicks can't both pass the check below.
  perform pg_advisory_xact_lock(hashtext('demo_email:' || p_demo::text));
  if exists (select 1 from public.demo_emails e
              where e.demo_id = p_demo and e.status <> 'failed' and e.created_at > now() - interval '10 minutes') then
    raise exception 'duplicate_recent';
  end if;
  if (select count(*) from public.demo_emails where created_at > now() - interval '24 hours' and status <> 'failed') >= 50 then
    raise exception 'daily_limit';
  end if;

  insert into public.demo_emails (demo_id, demo_code, business_name, lead_id, to_email, subject, body_html, body_text,
                                  lang, country, consent, unsub_token, sent_by, sent_by_email)
  values (d.id, d.code, d.business_name, d.lead_id, v_to, btrim(p_subject), p_html, p_text,
          p_lang, v_cc, coalesce(p_consent, false), p_token, auth.uid(),
          (select u.email from auth.users u where u.id = auth.uid()))
  returning id into v_id;
  perform public.admin_audit('demo_email.send', 'demo_page', d.id::text, d.business_name,
                             jsonb_build_object('to', v_to, 'country', v_cc, 'consent', coalesce(p_consent, false)));
  return jsonb_build_object('id', v_id);
end $$;

create or replace function public.admin_demo_email_finish(p_id uuid, p_resend_id text, p_error text)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.is_platform_admin() then raise exception 'Not authorised'; end if;
  update public.demo_emails
     set status = case when p_error is null then 'sent' else 'failed' end,
         resend_id = nullif(p_resend_id, ''), error = left(p_error, 500)
   where id = p_id and status = 'sending';
end $$;

-- The list: when each demo was last emailed.
create or replace function public.admin_demo_email_log()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.can_view_admin() then raise exception 'Not authorised'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('demo_id', x.demo_id, 'last_at', x.last_at, 'last_status', x.last_status, 'count', x.n))
      from (select distinct on (e.demo_id) e.demo_id, e.created_at as last_at, e.status as last_status,
                   count(*) over (partition by e.demo_id) as n
              from public.demo_emails e
             where e.demo_id is not null and e.status <> 'failed'
             order by e.demo_id, e.created_at desc) x), '[]'::jsonb);
end $$;

-- Save the team's default text for a language; no subject: back to the built-in one.
create or replace function public.admin_demo_email_save_template(p_lang text, p_subject text, p_html text)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.is_platform_admin() then raise exception 'Not authorised'; end if;
  if p_lang not in ('de', 'en') then raise exception 'bad_lang'; end if;
  if p_subject is null then
    delete from public.demo_email_templates where lang = p_lang;
    return;
  end if;
  insert into public.demo_email_templates (lang, subject, body_html, updated_at, updated_by)
  values (p_lang, btrim(p_subject), p_html, now(), auth.uid())
  on conflict (lang) do update set subject = excluded.subject, body_html = excluded.body_html,
                                   updated_at = now(), updated_by = auth.uid();
end $$;

revoke execute on function public.admin_demo_email_info(uuid) from public, anon;
revoke execute on function public.admin_demo_email_start(uuid, text, text, text, text, text, text, boolean, uuid) from public, anon;
revoke execute on function public.admin_demo_email_finish(uuid, text, text) from public, anon;
revoke execute on function public.admin_demo_email_log() from public, anon;
revoke execute on function public.admin_demo_email_save_template(text, text, text) from public, anon;
grant execute on function public.admin_demo_email_info(uuid) to authenticated;
grant execute on function public.admin_demo_email_start(uuid, text, text, text, text, text, text, boolean, uuid) to authenticated;
grant execute on function public.admin_demo_email_finish(uuid, text, text) to authenticated;
grant execute on function public.admin_demo_email_log() to authenticated;
grant execute on function public.admin_demo_email_save_template(text, text, text) to authenticated;

-- ---- 4. Unsubscribe link: demo emails too ------------------------------------
-- Same as before for Outreach's own links; a demo email's link blocks its
-- address (and stops the linked lead's Outreach emails).
create or replace function public.outreach_unsubscribe(p_token uuid)
returns boolean language plpgsql volatile security definer set search_path = public as $$
declare
  l public.outreach_leads;
  e public.demo_emails;
begin
  select * into l from public.outreach_leads where unsub_token = p_token;
  if not found then
    select * into e from public.demo_emails where unsub_token = p_token;
    if not found then return false; end if;
    insert into public.outreach_suppressions (email, reason) values (lower(e.to_email), 'unsubscribed')
    on conflict (email) do nothing;
    if e.lead_id is not null then
      update public.outreach_messages set status = 'cancelled', error = 'unsubscribed', updated_at = now()
       where lead_id = e.lead_id and status = 'queued';
      update public.outreach_leads set email_status = 'unsubscribed', updated_at = now() where id = e.lead_id;
    end if;
    return true;
  end if;
  if l.email is not null then
    insert into public.outreach_suppressions (email, reason) values (lower(l.email), 'unsubscribed')
    on conflict (email) do nothing;
  end if;
  update public.outreach_messages set status = 'cancelled', error = 'unsubscribed', updated_at = now()
   where lead_id = l.id and status = 'queued';
  update public.outreach_leads set email_status = 'unsubscribed', updated_at = now() where id = l.id;
  return true;
end $$;
revoke execute on function public.outreach_unsubscribe(uuid) from public;
grant execute on function public.outreach_unsubscribe(uuid) to anon, authenticated, service_role;

-- ---- 5. Resend's bounce and spam reports: demo emails too --------------------
-- Outreach's part is exactly as in 20261204000000_outreach_always_on.sql. A
-- demo email that bounces or is reported blocks its address for good; a
-- spam report also pauses Outreach sending (it's the same Resend account).
create or replace function public.outreach_webhook_event(p_type text, p_resend_id text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  m  public.outreach_messages;
  de public.demo_emails;
begin
  select * into m from public.outreach_messages where resend_id = p_resend_id and p_resend_id is not null;
  if not found then
    select * into de from public.demo_emails where resend_id = p_resend_id and p_resend_id is not null;
    if not found then return jsonb_build_object('matched', false); end if;
    if p_type = 'email.bounced' then
      update public.demo_emails set status = 'bounced' where id = de.id and status = 'sent';
      insert into public.outreach_suppressions (email, reason) values (lower(de.to_email), 'bounced')
      on conflict (email) do nothing;
    elsif p_type = 'email.complained' then
      update public.demo_emails set status = 'complained' where id = de.id;
      insert into public.outreach_suppressions (email, reason) values (lower(de.to_email), 'complained')
      on conflict (email) do update set reason = 'complained';
      update public.outreach_settings set paused = true, pause_reason = 'complaint', updated_at = now() where id = 1;
    end if;
    return jsonb_build_object('matched', true, 'demo', true);
  end if;

  if p_type = 'email.bounced' then
    update public.outreach_messages set status = 'bounced', updated_at = now() where id = m.id and status = 'sent';
    update public.outreach_leads set email_status = 'bounced', updated_at = now() where id = m.lead_id;
    insert into public.outreach_suppressions (email, reason) values (lower(m.to_email), 'bounced')
    on conflict (email) do nothing;
    -- The address is blocked for good; sending carries on (an admin switches it off).
  elsif p_type = 'email.complained' then
    update public.outreach_messages set status = 'complained', updated_at = now() where id = m.id;
    update public.outreach_leads set email_status = 'complained', updated_at = now() where id = m.lead_id;
    insert into public.outreach_suppressions (email, reason) values (lower(m.to_email), 'complained')
    on conflict (email) do update set reason = 'complained';
    -- Any spam report pauses sending until an admin looks.
    update public.outreach_settings set paused = true, pause_reason = 'complaint', updated_at = now() where id = 1;
  end if;
  return jsonb_build_object('matched', true);
end $$;
revoke execute on function public.outreach_webhook_event(text, text) from public, anon, authenticated;
grant execute on function public.outreach_webhook_event(text, text) to service_role;
