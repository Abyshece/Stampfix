-- =====================================================================
-- India: deleted data is kept for one year, then erased.
--
-- India's data law (DPDP Rules 2025, rule 8(3)) has personal data and its
-- logs kept for at least one year, also after the person deletes them.
-- Everywhere else a deleted card or shop is simply gone, and that stays so.
--
-- When a card, shop or campaign in India is deleted for good (by the
-- customer, the admin or the nightly jobs), a copy goes into
-- india_retained_data first. Nobody can read it through the site, the
-- dashboard or the admin panel; only in the Supabase dashboard, for a
-- request the law covers. A nightly job erases copies after one year.
--
-- "In India" = the shop's country is India, or the customer agreed to the
-- notice for India when they joined.
--
-- Left out of the copies: wallet and recovery secrets, staff PINs.
-- The consent log (legal_consents) is never deleted, so it isn't copied.
-- Safe to run more than once.
-- =====================================================================

create table if not exists public.india_retained_data (
  id          bigint generated always as identity primary key,
  kind        text not null check (kind in ('card','shop','campaign')),
  source_id   uuid not null,
  data        jsonb not null,
  deleted_at  timestamptz not null default now(),
  erase_after timestamptz not null default now() + interval '1 year',
  unique (kind, source_id)
);
create index if not exists india_retained_data_erase_idx on public.india_retained_data (erase_after);
alter table public.india_retained_data enable row level security;
-- No policies: nobody reaches it through the API, the service role included.
revoke all on public.india_retained_data from public, anon, authenticated, service_role;

create index if not exists legal_consents_card_idx on public.legal_consents (card_id);

-- A card with its stamps and the messages it was sent.
create or replace function public.india_keep_card(c public.cards)
returns void language sql security definer set search_path = public as $$
  insert into public.india_retained_data (kind, source_id, data)
  values ('card', c.id, jsonb_build_object(
    'card', to_jsonb(c) - 'apple_auth_token' - 'recovery_code_hash' - 'unsubscribe_token',
    'activities', (select coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb) from public.activities a where a.card_id = c.id),
    'messages', (select coalesce(jsonb_agg(to_jsonb(d)), '[]'::jsonb) from public.marketing_campaign_deliveries d where d.card_id = c.id)))
  on conflict (kind, source_id) do nothing;
$$;

-- A campaign with its cards and orders.
create or replace function public.india_keep_campaign(p public.campaigns)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.india_keep_card(c) from public.cards c where c.campaign_id = p.id;
  insert into public.india_retained_data (kind, source_id, data)
  values ('campaign', p.id, jsonb_build_object(
    'campaign', to_jsonb(p) - 'owner_pin_hash' - 'stamp_code' - 'logo_image' - 'custom_icon',
    'locations', (select coalesce(jsonb_agg(to_jsonb(l)), '[]'::jsonb) from public.locations l where l.campaign_id = p.id),
    'staff', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', to_jsonb(s)->'name', 'created_at', to_jsonb(s)->'created_at')), '[]'::jsonb)
                from public.staff s where s.campaign_id = p.id),
    'feedback', (select coalesce(jsonb_agg(to_jsonb(f) - 'photo'), '[]'::jsonb) from public.business_page_feedback f where f.campaign_id = p.id),
    'orders', (select coalesce(jsonb_agg(to_jsonb(o) || jsonb_build_object('items',
                 (select coalesce(jsonb_agg(to_jsonb(i)), '[]'::jsonb) from public.order_items i where i.order_id = o.id))), '[]'::jsonb)
                 from public.orders o where o.campaign_id = p.id)))
  on conflict (kind, source_id) do nothing;
end $$;

create or replace function public.india_keep_on_delete()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'merchants' then
    -- The shop goes first and takes the rest with it, so everything below it is copied here.
    if old.country = 'IN' then
      insert into public.india_retained_data (kind, source_id, data)
      values ('shop', old.id, jsonb_build_object('shop', to_jsonb(old)))
      on conflict (kind, source_id) do nothing;
      perform public.india_keep_campaign(p) from public.campaigns p where p.merchant_id = old.id;
    end if;
  elsif tg_table_name = 'campaigns' then
    if exists (select 1 from public.merchants m where m.id = old.merchant_id and m.country = 'IN') then
      perform public.india_keep_campaign(old);
    end if;
  elsif exists (select 1 from public.campaigns p join public.merchants m on m.id = p.merchant_id
                 where p.id = old.campaign_id and m.country = 'IN')
     or exists (select 1 from public.legal_consents l where l.card_id = old.id::text and l.version like 'IndiaNotice%') then
    perform public.india_keep_card(old);
  end if;
  return old;
end $$;

drop trigger if exists a1_india_keep on public.cards;
create trigger a1_india_keep before delete on public.cards for each row execute function public.india_keep_on_delete();
drop trigger if exists a1_india_keep on public.campaigns;
create trigger a1_india_keep before delete on public.campaigns for each row execute function public.india_keep_on_delete();
drop trigger if exists a1_india_keep on public.merchants;
create trigger a1_india_keep before delete on public.merchants for each row execute function public.india_keep_on_delete();

create or replace function public.india_erase_old()
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  delete from public.india_retained_data where erase_after < now();
  get diagnostics n = row_count;
  return n;
end $$;

revoke execute on function public.india_keep_card(public.cards) from public, anon, authenticated;
revoke execute on function public.india_keep_campaign(public.campaigns) from public, anon, authenticated;
revoke execute on function public.india_keep_on_delete() from public, anon, authenticated;
revoke execute on function public.india_erase_old() from public, anon, authenticated;

select cron.schedule('stampfix-india-erase', '15 4 * * *', 'select public.india_erase_old()');
