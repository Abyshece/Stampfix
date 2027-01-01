-- =====================================================================
-- Outreach: shops in India.
--
-- India's data law (DPDP Act 2023) has no special rule for business email,
-- but an email address can be personal data. It is outside the law only when
-- its owner published it (section 3(c)(ii)). So for shops in India:
--   * Email goes only to an address we saw on a web page (email_source is
--     its address), not to one from a map listing, a pasted list or typed in
--     without its page. "Check websites" finds and saves that page.
--   * They get their own texts (Outreach > Settings > India): prices in
--     euros, and a footer that says who we are, where we found the address,
--     how to stop and where to read about their data. The footer can't be
--     saved without {email_source}, {stop_link} and the India page's link.
-- New fields for every text: {email_source} and {stop_link}.
-- Other countries get exactly the emails they got before.
-- Deploy outreach-send after this (it styles the footer).
-- Safe to run more than once.
-- =====================================================================

alter table public.outreach_settings
  add column if not exists in_subject_tpl text not null default 'Everything you need to bring customers back' check (length(in_subject_tpl) between 1 and 150),
  add column if not exists in_body_tpl text not null default $tpl$Hello,

Stampfix helps {business} turn one-time visitors into regulars, **without ads, extra hardware or a web designer.**

In minutes you have **your own page with your menu or services, offers and table ordering, and a digital stamp card in your customers' Apple Wallet or Google Wallet.** They have nothing to download.

**Tap below to see a demo:**

{demo_pills}

It is free for up to 50 customers. Pro is **€4.99 a month** for the first 3 months with code **MYSTAMPFIX**, then €19.99 a month. Cancel any time.

[Launch my store for free](https://stampfix.app/?signup=1)

[Book a quick demo](https://calendar.google.com/calendar/appointments/schedules/AcZssZ1YanhQIQ2EHebGcggVjhEc1dhI34Krzy_5bGlamncfDXkxePLk3-DdGRVXcobV7hmHYOwPLWl_)

Best regards,
The Stampfix team$tpl$ check (length(in_body_tpl) between 1 and 3000),
  add column if not exists in_followup_subject_tpl text not null default 'A digital stamp card for {business}' check (length(in_followup_subject_tpl) between 1 and 150),
  add column if not exists in_followup_tpl text not null default $tpl$Hello again,

Just following up on my last email. Would a digital stamp card in Apple Wallet or Google Wallet be useful at {business}? If it is not a fit, no worries at all.

Best regards,
The Stampfix team$tpl$ check (length(in_followup_tpl) between 1 and 3000),
  add column if not exists in_footer text not null default $tpl$Stampfix (17999658 Canada Inc.), 28-16223 23A Ave, Surrey, BC V3Z 6P4, Canada
We found this address on {email_source} and use it only to tell {business} about Stampfix.
Don't want our emails? [Unsubscribe]({stop_link}) or reply "no thanks", and we won't write again. Your data and your rights in India: https://stampfix.app/india-privacy$tpl$,
  add column if not exists in_ig_tpl text not null default $tpl$Hello! Do you use paper stamp cards for your regulars at {business}?

Stampfix turns them into a digital card in your customers' Apple Wallet or Google Wallet. They have nothing to download, and it is free for up to 50 customers.

Happy to show you how it would look: https://stampfix.app/

(Not interested? Just reply "no" and we won't message again.)$tpl$ check (length(in_ig_tpl) between 1 and 1000);

alter table public.outreach_settings drop constraint if exists outreach_in_footer_ok;
alter table public.outreach_settings add constraint outreach_in_footer_ok check (
  length(in_footer) between 20 and 800 and position('{email_source}' in in_footer) > 0
  and position('{stop_link}' in in_footer) > 0 and position('stampfix.app/india-privacy' in in_footer) > 0);

-- The settings with the texts a shop in this country gets.
create or replace function public.outreach_settings_for(s public.outreach_settings, p_country text)
returns public.outreach_settings language plpgsql immutable set search_path = public as $$
begin
  if upper(coalesce(p_country, '')) = 'IN' then
    s.subject_tpl := s.in_subject_tpl;
    s.body_tpl := s.in_body_tpl;
    s.followup_subject_tpl := s.in_followup_subject_tpl;
    s.followup_tpl := s.in_followup_tpl;
    s.footer := s.in_footer;
    s.ig_tpl := s.in_ig_tpl;
  end if;
  return s;
end $$;

-- India: 'source_needed' until we know the web page the address is published on.
create or replace function public.outreach_source_block(p_lead public.outreach_leads)
returns text language sql immutable set search_path = public as $$
  select case when upper(p_lead.country) = 'IN' and p_lead.email is not null
                   and coalesce(p_lead.email_source, '') !~* '^https?://' then 'source_needed' end;
$$;
revoke execute on function public.outreach_settings_for(public.outreach_settings, text) from public, anon, authenticated;
revoke execute on function public.outreach_source_block(public.outreach_leads) from public, anon, authenticated;

create or replace function public.outreach_render(p_tpl text, p_lead outreach_leads, p_default_first text)
 returns text
 language sql
 stable
 set search_path to 'public'
as $function$
  select replace(replace(replace(replace(replace(replace(replace(coalesce(p_tpl, ''),
           '{first_line}', coalesce(nullif(btrim(p_lead.first_line), ''), coalesce(p_default_first, ''))),
           '{business}', btrim(p_lead.business_name)),
           '{city}', coalesce(nullif(btrim(p_lead.city), ''), 'your area')),
           '{category}', coalesce(nullif(btrim(p_lead.category), ''), 'local shops')),
           '{demo_link}', coalesce(public.demo_link_for(p_lead.id), '')),
           '{email_source}', coalesce(p_lead.email_source, '')),
           '{stop_link}', 'https://stampfix.app/stop-emails' || coalesce('?t=' || p_lead.unsub_token, ''));
$function$;

create or replace function public.outreach_lead_json(p_lead public.outreach_leads, p_settings public.outreach_settings)
returns jsonb language sql stable security definer set search_path = public as $$
  select to_jsonb(p_lead) - 'unsub_token'
         || jsonb_build_object(
              'ig_message', public.outreach_render((public.outreach_settings_for(p_settings, p_lead.country)).ig_tpl, p_lead, p_settings.default_first_line),
              'blocked', coalesce(public.outreach_country_block(p_lead.country, p_lead.region), public.outreach_source_block(p_lead),
                                  case when p_lead.email is null then null else public.outreach_blocked_reason(p_lead.email) end),
              'followup_due', p_lead.email_status = 'sent'
                              and p_lead.email_sent_at < now() - make_interval(days => p_settings.followup_days)
                              and not exists (select 1 from public.outreach_messages m
                                               where m.lead_id = p_lead.id and m.kind = 'followup' and m.status not in ('cancelled','failed')),
              'last_error', (select m.error from public.outreach_messages m
                              where m.lead_id = p_lead.id and m.status = 'failed' order by m.updated_at desc limit 1));
$$;

create or replace function public.admin_outreach_preview(p_id uuid, p_kind text default 'first')
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  s public.outreach_settings;
  l public.outreach_leads;
begin
  if not public.can_view_admin() then raise exception 'Not authorised'; end if;
  select * into s from public.outreach_settings where id = 1;
  select * into l from public.outreach_leads where id = p_id;
  if not found then raise exception 'not_found'; end if;
  s := public.outreach_settings_for(s, l.country);
  -- A preview or test never carries the shop's own stop link: a click on it would count.
  l.unsub_token := null;
  return jsonb_build_object(
    'to', l.email,
    'from_name', s.from_name,
    'subject', public.outreach_render(case when p_kind = 'followup' then s.followup_subject_tpl else s.subject_tpl end, l, s.default_first_line),
    'body', public.outreach_render(case when p_kind = 'followup' then s.followup_tpl else s.body_tpl end, l, s.default_first_line)
            || E'\n\n' || public.outreach_render(s.footer, l, null),
    'footer', public.outreach_render(s.footer, l, null),
    'blocked', coalesce(public.outreach_country_block(l.country, l.region), public.outreach_source_block(l),
                        case when l.email is null then 'no_email' else public.outreach_blocked_reason(l.email) end));
end $$;

create or replace function public.admin_outreach_queue(p_ids uuid[], p_kind text default 'first'::text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  s_all    public.outreach_settings;
  s        public.outreach_settings;
  l        public.outreach_leads;
  v_reason text;
  v_queued integer := 0;
  v_skip   jsonb := '[]'::jsonb;
begin
  if not public.is_platform_admin() then raise exception 'Not authorised'; end if;
  if p_kind not in ('first','followup') then raise exception 'invalid_kind'; end if;
  if coalesce(cardinality(p_ids), 0) = 0 or cardinality(p_ids) > 500 then raise exception 'invalid_ids'; end if;
  select * into s_all from public.outreach_settings where id = 1;

  for l in select * from public.outreach_leads where id = any (p_ids) order by created_at for update loop
    s := public.outreach_settings_for(s_all, l.country);
    v_reason := case
      when l.email is null then 'no_email'
      when p_kind = 'first' and l.email_status <> 'new' then 'not_new'
      when p_kind = 'followup' and l.email_status <> 'sent' then 'not_sent'
      when p_kind = 'followup' and l.email_sent_at > now() - make_interval(days => s.followup_days) then 'too_soon'
      when public.outreach_country_block(l.country, l.region) is not null then public.outreach_country_block(l.country, l.region)
      when public.outreach_source_block(l) is not null then public.outreach_source_block(l)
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
              || E'\n\n' || public.outreach_render(s.footer, l, null));
    update public.outreach_leads set email_status = case when p_kind = 'followup' then 'followup_queued' else 'queued' end,
                                     updated_at = now()
     where id = l.id;
    v_queued := v_queued + 1;
  end loop;
  perform public.admin_audit('outreach.queue', 'outreach', null, v_queued || ' ' || p_kind || ' emails queued',
                             jsonb_build_object('queued', v_queued, 'skipped', jsonb_array_length(v_skip)));
  return jsonb_build_object('queued', v_queued, 'skipped', v_skip);
end $function$;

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
    s := public.outreach_settings_for(s, l.country);
    v_reason := case
      when l.email_status <> 'new' then 'not_new'
      when public.outreach_country_block(l.country, l.region) is not null then public.outreach_country_block(l.country, l.region)
      when public.outreach_source_block(l) is not null then public.outreach_source_block(l)
      when exists (select 1 from public.outreach_messages m
                    where m.lead_id = l.id and m.kind = 'first' and m.status not in ('cancelled','failed')) then 'already_queued'
      when position('{demo_link}' in s.subject_tpl || s.body_tpl) > 0
           and public.demo_link_for(l.id) is null then 'no_demo'
      else public.outreach_blocked_reason(l.email) end;
    if v_reason is null then
      insert into public.outreach_messages (lead_id, kind, to_email, subject, body)
      values (l.id, 'first', lower(l.email),
              public.outreach_render(s.subject_tpl, l, s.default_first_line),
              public.outreach_render(s.body_tpl, l, s.default_first_line) || E'\n\n' || public.outreach_render(s.footer, l, null));
      update public.outreach_leads set email_status = 'queued', updated_at = now() where id = l.id;
      v_queued := true;
    end if;
  end if;

  -- A search went through, so an earlier error is over.
  update public.outreach_settings set ai_last_error = null where id = 1 and ai_last_error is not null;
  return jsonb_build_object('status', v_outcome, 'queued', v_queued, 'not_queued', v_reason);
end $function$;

create or replace function public.outreach_claim_next()
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  s        public.outreach_settings;
  m        public.outreach_messages;
  l        public.outreach_leads;
  v_local  timestamp;
  v_sent   integer;
  v_reason text;
begin
  select * into s from public.outreach_settings where id = 1;
  if s.paused then return jsonb_build_object('status', 'paused'); end if;

  -- An email stuck in 'sending' (the function stopped half way) goes back to
  -- the queue; Resend's idempotency key stops a second copy going out.
  update public.outreach_messages set status = 'queued', updated_at = now()
   where status = 'sending' and updated_at < now() - interval '15 minutes';

  select count(*) into v_sent from public.outreach_messages
   where status in ('sent','bounced','complained','sending') and coalesce(sent_at, updated_at) > now() - interval '24 hours';
  if v_sent >= s.daily_cap then return jsonb_build_object('status', 'cap'); end if;

  for m in select * from public.outreach_messages where status = 'queued' order by created_at for update skip locked loop
    select * into l from public.outreach_leads where id = m.lead_id;
    v_local := now() at time zone coalesce(public.outreach_valid_tz(l.timezone), 'UTC');
    if s.weekdays_only and extract(isodow from v_local) > 5 then continue; end if;
    if extract(hour from v_local) < s.window_start or extract(hour from v_local) >= s.window_end then continue; end if;

    v_reason := coalesce(public.outreach_country_block(l.country, l.region), public.outreach_source_block(l), public.outreach_blocked_reason(m.to_email));
    if v_reason is not null then
      update public.outreach_messages set status = 'cancelled', error = v_reason, updated_at = now() where id = m.id;
      update public.outreach_leads set email_status = case when v_reason = 'opted_out' and email_status in ('queued','followup_queued')
                                                           then 'unsubscribed' else 'skipped' end,
                                       updated_at = now()
       where id = l.id and email_status in ('queued','followup_queued');
      continue;
    end if;

    update public.outreach_messages set status = 'sending', attempts = attempts + 1, updated_at = now() where id = m.id;
    return jsonb_build_object('status', 'send', 'id', m.id, 'to', m.to_email, 'subject', m.subject, 'body', m.body,
                              'from_name', s.from_name,
                              'footer', public.outreach_render((public.outreach_settings_for(s, l.country)).footer, l, null), 'unsub_token', l.unsub_token);
  end loop;
  return jsonb_build_object('status', 'idle');
end $$;

create or replace function public.admin_outreach_save_settings(p jsonb)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  s public.outreach_settings;
begin
  if not public.is_platform_admin() then raise exception 'Not authorised'; end if;
  update public.outreach_settings o set
    paused               = coalesce((p->>'paused')::boolean, o.paused),
    -- Switching on by hand clears an automatic pause.
    pause_reason         = case when (p->>'paused')::boolean is not null then null else o.pause_reason end,
    daily_cap            = coalesce((p->>'daily_cap')::integer, o.daily_cap),
    window_start         = coalesce((p->>'window_start')::integer, o.window_start),
    window_end           = coalesce((p->>'window_end')::integer, o.window_end),
    weekdays_only        = coalesce((p->>'weekdays_only')::boolean, o.weekdays_only),
    followup_days        = coalesce((p->>'followup_days')::integer, o.followup_days),
    from_name            = coalesce(nullif(regexp_replace(btrim(p->>'from_name'), '[<>"\r\n]', '', 'g'), ''), o.from_name),
    default_first_line   = coalesce(p->>'default_first_line', o.default_first_line),
    subject_tpl          = coalesce(nullif(btrim(p->>'subject_tpl'), ''), o.subject_tpl),
    body_tpl             = coalesce(nullif(btrim(p->>'body_tpl'), ''), o.body_tpl),
    followup_subject_tpl = coalesce(nullif(btrim(p->>'followup_subject_tpl'), ''), o.followup_subject_tpl),
    followup_tpl         = coalesce(nullif(btrim(p->>'followup_tpl'), ''), o.followup_tpl),
    footer               = coalesce(nullif(btrim(p->>'footer'), ''), o.footer),
    ig_tpl               = coalesce(nullif(btrim(p->>'ig_tpl'), ''), o.ig_tpl),
    in_subject_tpl         = coalesce(nullif(btrim(p->>'in_subject_tpl'), ''), o.in_subject_tpl),
    in_body_tpl            = coalesce(nullif(btrim(p->>'in_body_tpl'), ''), o.in_body_tpl),
    in_followup_subject_tpl = coalesce(nullif(btrim(p->>'in_followup_subject_tpl'), ''), o.in_followup_subject_tpl),
    in_followup_tpl        = coalesce(nullif(btrim(p->>'in_followup_tpl'), ''), o.in_followup_tpl),
    in_footer              = coalesce(nullif(btrim(p->>'in_footer'), ''), o.in_footer),
    in_ig_tpl              = coalesce(nullif(btrim(p->>'in_ig_tpl'), ''), o.in_ig_tpl),
    ig_account           = case when p ? 'ig_account' then public.outreach_clean_instagram(p->>'ig_account') else o.ig_account end,
    ig_daily_limit       = coalesce((p->>'ig_daily_limit')::integer, o.ig_daily_limit),
    updated_at           = now()
   where o.id = 1
   returning * into s;
  perform public.admin_audit('outreach.settings', 'outreach', null, case when p ? 'paused' then
            case when (p->>'paused')::boolean then 'sending paused' else 'sending on' end else 'settings saved' end, p - 'body_tpl' - 'followup_tpl' - 'ig_tpl' - 'in_body_tpl' - 'in_followup_tpl' - 'in_ig_tpl');
  return to_jsonb(s);
end $$;

create or replace function public.admin_outreach_save_scans(p_results jsonb)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  r       jsonb;
  v_email text;
  v_ig    text;
  v_found integer := 0;
begin
  if not public.is_platform_admin() then raise exception 'Not authorised'; end if;
  if jsonb_typeof(p_results) <> 'array' then raise exception 'invalid_results'; end if;
  for r in select * from jsonb_array_elements(p_results) loop
    v_email := nullif(lower(btrim(coalesce(r->>'email', ''))), '');
    if v_email is not null and (v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
        or exists (select 1 from public.outreach_leads o where lower(o.email) = v_email and o.id <> (r->>'id')::uuid)) then
      v_email := null;
    end if;
    v_ig := public.outreach_clean_instagram(r->>'instagram');
    if v_ig is not null and exists (select 1 from public.outreach_leads o
                                     where lower(o.instagram) = lower(v_ig) and o.id <> (r->>'id')::uuid) then
      v_ig := null;
    end if;
    update public.outreach_leads l
       set email = coalesce(l.email, v_email),
           email_source = case when l.email is null and v_email is not null
                               then nullif(left(btrim(coalesce(r->>'email_source', '')), 500), '')
                               -- The shop's own site shows the address we already had: that page is the better source.
                               when lower(l.email) = v_email and coalesce(l.email_source, '') !~* '^https?://'
                               then coalesce(nullif(left(btrim(coalesce(r->>'email_source', '')), 500), ''), l.email_source)
                               else l.email_source end,
           instagram = coalesce(l.instagram, v_ig),
           website_checked_at = now(),
           updated_at = now()
     where l.id = (r->>'id')::uuid;
    if found and (v_email is not null or v_ig is not null) then v_found := v_found + 1; end if;
  end loop;
  return jsonb_build_object('found', v_found);
end $$;

create or replace function public.admin_outreach_update_lead(p_id uuid, p_patch jsonb)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  l       public.outreach_leads;
  v_email text;
  v_es    text := p_patch->>'email_status';
  v_is    text := p_patch->>'ig_status';
begin
  if not public.is_platform_admin() then raise exception 'Not authorised'; end if;
  select * into l from public.outreach_leads where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if v_es is not null and v_es not in ('new','replied','not_interested','skipped') then raise exception 'invalid_status'; end if;
  if v_is is not null and v_is not in ('new','sent','replied','not_interested','skipped') then raise exception 'invalid_status'; end if;

  if p_patch ? 'email' then
    v_email := nullif(lower(btrim(coalesce(p_patch->>'email', ''))), '');
    if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'invalid_email'; end if;
    if v_email is distinct from l.email and l.email_status not in ('new','skipped') then raise exception 'email_in_use'; end if;
  end if;

  update public.outreach_leads o set
    first_line   = case when p_patch ? 'first_line' then nullif(left(btrim(coalesce(p_patch->>'first_line', '')), 300), '') else o.first_line end,
    notes        = case when p_patch ? 'notes' then nullif(left(btrim(coalesce(p_patch->>'notes', '')), 2000), '') else o.notes end,
    email        = case when p_patch ? 'email' then v_email else o.email end,
    email_source = case when p_patch->>'email_source' ~* '^https?://[^\s]+$' and length(p_patch->>'email_source') <= 500 then p_patch->>'email_source'
                        when p_patch ? 'email' and v_email is distinct from o.email
                        then case when v_email is null then null else 'added by hand' end else o.email_source end,
    instagram    = case when p_patch ? 'instagram' then public.outreach_clean_instagram(p_patch->>'instagram') else o.instagram end,
    email_status = coalesce(v_es, o.email_status),
    ig_status    = coalesce(v_is, o.ig_status),
    ig_sent_at   = case when v_is = 'sent' and o.ig_status <> 'sent' then now()
                        when v_is = 'new' then null else o.ig_sent_at end,
    updated_at   = now()
   where o.id = p_id
   returning * into l;

  -- Not interested, or skipped before anything went out: stop queued email,
  -- and "not interested" also blocks the address for good.
  if v_es in ('not_interested','skipped','replied') then
    update public.outreach_messages set status = 'cancelled', error = v_es, updated_at = now()
     where lead_id = p_id and status = 'queued';
  end if;
  if v_es = 'not_interested' and l.email is not null then
    insert into public.outreach_suppressions (email, reason) values (lower(l.email), 'not_interested')
    on conflict (email) do nothing;
  end if;
  perform public.admin_audit('outreach.update_lead', 'outreach_lead', p_id::text, l.business_name, p_patch);
  return to_jsonb(l) - 'unsub_token';
exception when unique_violation then
  raise exception 'duplicate';
end $$;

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
  -- In India also for an address the shop doesn't publish itself.
  if (v_cc is null or public.outreach_country_block(v_cc, null) = 'consent_country'
      or (v_cc = 'IN' and not (lower(coalesce(l.email, '')) = v_to and coalesce(l.email_source, '') ~* '^https?://')))
     and p_consent is not true then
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
                      'email', nullif(lower(btrim(l.email)), ''), 'country', l.country, 'email_source', l.email_source, 'email_status', l.email_status,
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
