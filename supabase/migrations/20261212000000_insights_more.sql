-- =====================================================================
-- Insights: more numbers for the shop (Insights tab).
--
-- 1. Business page visits and button taps, as plain counts per hour.
--    Nothing about the guest is stored: no cookie, no device id, no IP
--    address, no card. Only "this page was opened" and "this button was
--    tapped", added up per hour. Counted only while the page is on.
-- 2. my_insights(): one owner-only summary for a date range: orders and
--    sales, items, busy hours, coupons used, guest feedback ratings and the
--    page counts, with the totals of the period before for the trends.
--
-- Adds one table and three functions. Nothing else changes: orders,
-- feedback, the page and the guest functions stay exactly as they are.
-- Safe to run more than once.
-- =====================================================================

create table if not exists public.business_page_stats (
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  -- The hour (UTC) the visits or taps happened in.
  hour        timestamptz not null,
  -- 'view', or the button: join, stamp, menu, review, wifi, feedback, game,
  -- story, website, order_online, delivery, instagram, facebook, tiktok, linkedin
  kind        text not null,
  n           integer not null default 0 check (n >= 0),
  primary key (campaign_id, hour, kind)
);

-- Only the functions below read or write it.
alter table public.business_page_stats enable row level security;
revoke all on public.business_page_stats from public, anon, authenticated;

-- A guest opened the page, or tapped a button on it. Answers nothing.
-- One hour of one button stops counting at 5000, so nobody can blow the
-- numbers (or the table) up by calling this in a loop.
create or replace function public.track_page_event(p_campaign uuid, p_kind text)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  if p_campaign is null or p_kind is null or p_kind not in (
       'view', 'join', 'stamp', 'menu', 'review', 'wifi', 'feedback', 'game', 'story',
       'website', 'order_online', 'delivery', 'instagram', 'facebook', 'tiktok', 'linkedin') then
    return;
  end if;
  if not exists (select 1 from public.business_pages bp where bp.campaign_id = p_campaign and bp.enabled) then
    return;
  end if;
  insert into public.business_page_stats as s (campaign_id, hour, kind, n)
  values (p_campaign, date_trunc('hour', now()), p_kind, 1)
  on conflict (campaign_id, hour, kind) do update set n = least(s.n + 1, 5000);
end $$;

-- The owner's numbers for one period (and the totals of the period before).
--   p_location: one branch for the orders and feedback (null: all). The page
--               counts are always for the whole shop.
--   p_tz:       the browser's time zone, for days and hours (bad or empty: UTC).
create or replace function public.my_insights(
  p_campaign  uuid,
  p_from      timestamptz,
  p_to        timestamptz,
  p_prev_from timestamptz default null,
  p_prev_to   timestamptz default null,
  p_location  uuid default null,
  p_tz        text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_tz     text := coalesce(nullif(btrim(p_tz), ''), 'UTC');
  v_from   timestamptz := p_from;
  v_to     timestamptz := p_to;
  v_orders jsonb;
  v_fb     jsonb;
  v_page   jsonb;
begin
  if not exists (select 1 from public.campaigns c where c.id = p_campaign and c.merchant_id = auth.uid()) then
    raise exception 'not_owner' using errcode = '42501';
  end if;
  if v_from is null or v_to is null or v_to < v_from then
    raise exception 'bad_range' using errcode = '22023';
  end if;
  -- At most about two years at a time.
  if v_to - v_from > interval '732 days' then v_from := v_to - interval '732 days'; end if;
  begin
    perform now() at time zone v_tz;
  exception when others then
    v_tz := 'UTC';
  end;

  -- ---- Orders ----
  with o as (
    select o.id, o.status, o.total, o.discount, o.coupon_code, o.table_label, o.created_at
      from public.orders o
     where o.campaign_id = p_campaign
       and o.created_at >= v_from and o.created_at <= v_to
       and (p_location is null or o.location_id = p_location)
  ), ok as (
    select * from o where o.status <> 'rejected'
  )
  select jsonb_build_object(
    'count',     (select count(*) from ok),
    'sales',     (select coalesce(sum(total), 0) from ok),
    'discount',  (select coalesce(sum(discount), 0) from ok),
    'items',     (select coalesce(sum(i.quantity), 0) from ok join public.order_items i on i.order_id = ok.id),
    'at_table',  (select count(*) from ok where table_label is not null),
    'completed', (select count(*) from o where status = 'completed'),
    'rejected',  (select count(*) from o where status = 'rejected'),
    'open',      (select count(*) from o where status in ('new', 'accepted', 'ready')),
    'by_day',    coalesce((select jsonb_agg(jsonb_build_object('d', d, 'n', n, 'sales', sales) order by d)
                             from (select to_char(created_at at time zone v_tz, 'YYYY-MM-DD') as d,
                                          count(*) as n, sum(total) as sales
                                     from ok group by 1) x), '[]'::jsonb),
    'by_hour',   coalesce((select jsonb_agg(jsonb_build_object('h', h, 'n', n) order by h)
                             from (select extract(hour from created_at at time zone v_tz)::int as h, count(*) as n
                                     from ok group by 1) x), '[]'::jsonb),
    'by_dow',    coalesce((select jsonb_agg(jsonb_build_object('dow', dow, 'n', n) order by dow)
                             from (select extract(dow from created_at at time zone v_tz)::int as dow, count(*) as n
                                     from ok group by 1) x), '[]'::jsonb),
    'top_items', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'qty', qty, 'sales', sales) order by qty desc, sales desc, name)
                             from (select i.name, sum(i.quantity) as qty, sum(i.quantity * i.price) as sales
                                     from ok join public.order_items i on i.order_id = ok.id
                                    group by i.name
                                    order by 2 desc, 3 desc, 1
                                    limit 8) x), '[]'::jsonb),
    'coupons',   coalesce((select jsonb_agg(jsonb_build_object('code', code, 'uses', uses, 'discount', disc) order by uses desc, disc desc, code)
                             from (select coupon_code as code, count(*) as uses, sum(discount) as disc
                                     from ok where coupon_code is not null
                                    group by coupon_code
                                    order by 2 desc, 3 desc, 1
                                    limit 8) x), '[]'::jsonb),
    'prev_count', case when p_prev_from is null or p_prev_to is null then null else
                    (select count(*) from public.orders o
                      where o.campaign_id = p_campaign and o.status <> 'rejected'
                        and o.created_at >= p_prev_from and o.created_at <= p_prev_to
                        and (p_location is null or o.location_id = p_location)) end,
    'prev_sales', case when p_prev_from is null or p_prev_to is null then null else
                    (select coalesce(sum(o.total), 0) from public.orders o
                      where o.campaign_id = p_campaign and o.status <> 'rejected'
                        and o.created_at >= p_prev_from and o.created_at <= p_prev_to
                        and (p_location is null or o.location_id = p_location)) end,
    'ever',      exists (select 1 from public.orders o where o.campaign_id = p_campaign)
  ) into v_orders;

  -- ---- Guest feedback (from the Business page) ----
  with f as (
    select f.rating, f.message, f.table_label, f.created_at
      from public.business_page_feedback f
     where f.campaign_id = p_campaign
       and f.created_at >= v_from and f.created_at <= v_to
       and (p_location is null or f.location_id = p_location)
  )
  select jsonb_build_object(
    'count',   (select count(*) from f),
    'avg',     (select round(avg(rating)::numeric, 2) from f),
    'stars',   jsonb_build_object(
                 '1', (select count(*) from f where rating = 1), '2', (select count(*) from f where rating = 2),
                 '3', (select count(*) from f where rating = 3), '4', (select count(*) from f where rating = 4),
                 '5', (select count(*) from f where rating = 5)),
    'with_message', (select count(*) from f where message is not null),
    'recent',  coalesce((select jsonb_agg(jsonb_build_object('rating', rating, 'message', message, 'created_at', created_at) order by created_at desc)
                           from (select * from f where message is not null order by created_at desc limit 3) x), '[]'::jsonb),
    'prev_count', case when p_prev_from is null or p_prev_to is null then null else
                    (select count(*) from public.business_page_feedback f
                      where f.campaign_id = p_campaign and f.created_at >= p_prev_from and f.created_at <= p_prev_to
                        and (p_location is null or f.location_id = p_location)) end,
    'prev_avg',   case when p_prev_from is null or p_prev_to is null then null else
                    (select round(avg(f.rating)::numeric, 2) from public.business_page_feedback f
                      where f.campaign_id = p_campaign and f.created_at >= p_prev_from and f.created_at <= p_prev_to
                        and (p_location is null or f.location_id = p_location)) end,
    'ever',    exists (select 1 from public.business_page_feedback f where f.campaign_id = p_campaign)
  ) into v_fb;

  -- ---- Business page visits and taps (whole shop) ----
  with s as (
    select s.hour, s.kind, s.n
      from public.business_page_stats s
     where s.campaign_id = p_campaign
       and s.hour >= date_trunc('hour', v_from) and s.hour <= v_to
  )
  select jsonb_build_object(
    'views',  (select coalesce(sum(n), 0) from s where kind = 'view'),
    'taps',   coalesce((select jsonb_object_agg(kind, n) from (select kind, sum(n) as n from s where kind <> 'view' group by kind) x), '{}'::jsonb),
    'by_day', coalesce((select jsonb_agg(jsonb_build_object('d', d, 'n', n) order by d)
                          from (select to_char(hour at time zone v_tz, 'YYYY-MM-DD') as d, sum(n) as n
                                  from s where kind = 'view' group by 1) x), '[]'::jsonb),
    'prev_views', case when p_prev_from is null or p_prev_to is null then null else
                    (select coalesce(sum(s.n), 0) from public.business_page_stats s
                      where s.campaign_id = p_campaign and s.kind = 'view'
                        and s.hour >= date_trunc('hour', p_prev_from) and s.hour <= p_prev_to) end,
    -- When counting started for this shop (null: nothing counted yet).
    'since',  (select min(s.hour) from public.business_page_stats s where s.campaign_id = p_campaign)
  ) into v_page;

  return jsonb_build_object('orders', v_orders, 'feedback', v_fb, 'page', v_page);
end $$;

-- ---- Deleting old counts (older than 25 months) ----
create or replace function public.business_page_stats_cleanup()
returns integer language plpgsql volatile security definer set search_path = public as $$
declare v_n integer;
begin
  delete from public.business_page_stats where hour < now() - interval '25 months';
  get diagnostics v_n = row_count;
  return v_n;
end $$;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'stampfix-page-stats-cleanup';
    perform cron.schedule('stampfix-page-stats-cleanup', '37 4 * * *', 'select public.business_page_stats_cleanup()');
  end if;
end $$;

-- ---- Grants ----
revoke execute on function public.track_page_event(uuid, text) from public;
grant execute on function public.track_page_event(uuid, text) to anon, authenticated;
revoke execute on function public.my_insights(uuid, timestamptz, timestamptz, timestamptz, timestamptz, uuid, text) from public, anon;
grant execute on function public.my_insights(uuid, timestamptz, timestamptz, timestamptz, timestamptz, uuid, text) to authenticated;
revoke execute on function public.business_page_stats_cleanup() from public, anon, authenticated;
