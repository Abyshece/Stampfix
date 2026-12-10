-- Which shop opened which sample demo page from an outreach email.
--
-- Each outreach email gets a short random click code. Its {demo_pills}
-- links carry it (stampfix.app/demo/cafe?r=<code>), and the demo page
-- reports the opening with track_demo_click. Admin > Outreach shows the
-- pages each shop opened. An opening within 2 minutes of sending is marked
-- unsure: company mail filters often open links to scan them.

alter table public.outreach_messages
  add column if not exists click_code text unique default substr(md5(gen_random_uuid()::text), 1, 10);
update public.outreach_messages set click_code = substr(md5(gen_random_uuid()::text), 1, 10) where click_code is null;

create table if not exists public.outreach_clicks (
  id          uuid primary key default gen_random_uuid(),
  message_id  uuid not null references public.outreach_messages(id) on delete cascade,
  lead_id     uuid not null references public.outreach_leads(id) on delete cascade,
  page        text not null check (page ~ '^[a-z-]{1,30}$'),
  unsure      boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists outreach_clicks_lead_idx on public.outreach_clicks (lead_id, created_at);
alter table public.outreach_clicks enable row level security;
revoke all on public.outreach_clicks from anon, authenticated;

-- Public: the demo page calls this once per visit. Unknown codes do nothing;
-- the same page from the same email counts once per 30 minutes.
create or replace function public.track_demo_click(p_ref text, p_page text)
returns void language plpgsql security definer set search_path = public as $$
declare
  m public.outreach_messages;
begin
  if p_ref is null or p_ref !~ '^[0-9a-f]{10}$' or p_page is null or p_page !~ '^[a-z-]{1,30}$' then return; end if;
  if public.can_view_admin() then return; end if; -- our own visits don't count
  if not public.rate_limit_hit('demo_click', coalesce(public.demo_client_ip(), ''), 30, 3600, 3600) then return; end if;
  select * into m from public.outreach_messages where click_code = p_ref;
  if not found then return; end if;
  if exists (select 1 from public.outreach_clicks c
              where c.message_id = m.id and c.page = p_page and c.created_at > now() - interval '30 minutes') then
    return;
  end if;
  insert into public.outreach_clicks (message_id, lead_id, page, unsure)
  values (m.id, m.lead_id, p_page, m.sent_at is null or now() - m.sent_at < interval '2 minutes');
end $$;
revoke execute on function public.track_demo_click(text, text) from public;
grant execute on function public.track_demo_click(text, text) to anon, authenticated;

-- Admin: per shop, the pages opened (first time each, and whether every opening was unsure).
create or replace function public.admin_outreach_clicks()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.can_view_admin() then raise exception 'Not authorised'; end if;
  return coalesce((
    select jsonb_object_agg(lead_id, pages) from (
      select lead_id, jsonb_agg(jsonb_build_object('page', page, 'at', first_at, 'unsure', unsure) order by first_at) as pages
        from (select lead_id, page, min(created_at) as first_at, bool_and(unsure) as unsure
                from public.outreach_clicks group by lead_id, page) p
       group by lead_id
    ) x), '{}'::jsonb);
end $$;
revoke execute on function public.admin_outreach_clicks() from public, anon;
grant execute on function public.admin_outreach_clicks() to authenticated;
