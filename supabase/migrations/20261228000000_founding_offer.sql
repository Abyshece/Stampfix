-- =====================================================================
-- Founding offer: Pro for €9.99 / CA$9.99 a month for the first 50
-- businesses (regular €19.99 / CA$29.99).
--
--   founding_offer         one row: is the offer on, how many spots, and how
--                          many businesses had already joined before it began
--   founding_claims        one row per business that took it at checkout,
--                          written by stripe-webhook. A cancelled or deleted
--                          business does not free its spot.
--   founding_offer_status  what the site shows and checkout enforces
--
-- The offer starts OFF. Turn it on once the two Stripe prices are set as
-- secrets and the functions are deployed:
--   update public.founding_offer set active = true;
--
-- Safe to run more than once.
-- =====================================================================

create table if not exists public.founding_offer (
  id           boolean primary key default true check (id),
  active       boolean not null default false,
  spots        integer not null default 50 check (spots >= 0),
  taken_before integer not null default 2 check (taken_before >= 0)
);
insert into public.founding_offer (id) values (true) on conflict (id) do nothing;

create table if not exists public.founding_claims (
  id          uuid primary key default gen_random_uuid(),
  merchant_id uuid unique references public.merchants(id) on delete set null,
  claimed_at  timestamptz not null default now()
);

alter table public.founding_offer enable row level security;
alter table public.founding_claims enable row level security;
revoke all on public.founding_offer, public.founding_claims from anon, authenticated;

create or replace function public.founding_offer_status()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object('open', o.active and s.n > 0, 'spots', o.spots, 'left', s.n)
  from public.founding_offer o,
       lateral (select greatest(0, o.spots - o.taken_before - (select count(*) from public.founding_claims))::int as n) s;
$$;
revoke all on function public.founding_offer_status() from public;
grant execute on function public.founding_offer_status() to anon, authenticated, service_role;
