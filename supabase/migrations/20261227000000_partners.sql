-- =====================================================================
-- Partner program: people who already visit shops (POS installers, web
-- designers, accountants, coffee roasters, suppliers) bring shops to
-- Stampfix and earn a share of what those shops pay, in cash.
--
-- This is separate from shop referrals ("give a month, get a month",
-- 20261127000000_referrals.sql): those pay Pro shops in free months, these
-- pay outside partners money. A shop counts for one of them only; when a
-- sign-up carries both kinds of code, the partner's wins.
--
--   partner_applications  sent from stampfix.app/partners (anyone)
--   partners              approved partners, each with a code:
--                         stampfix.app/p/CODE or ?partner=CODE
--   partner_referrals     which partner brought which shop
--   partner_commissions   one row per paid Stripe invoice of a partner's
--                         shop ('sale'), and negative rows when money is
--                         given back ('clawback'). Held for 30 days, then
--                         ready to pay out.
--   partner_payouts       money sent to a partner (by hand, recorded here)
--
-- Terms (owner's choice, Dec 17 2026): 30% of what the shop pays,
-- excluding tax, for as long as the shop pays and the partner is active.
-- commission_pct and commission_months (null = no end) can be changed per
-- partner. Only invoices paid after the partner joins count.
--
-- Safe to run more than once.
-- =====================================================================

create table if not exists public.partner_applications (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(name) between 1 and 120),
  email       text not null check (length(email) between 3 and 200),
  company     text check (length(company) <= 160),
  kind        text not null default 'other' check (kind in ('pos', 'web', 'accounting', 'roaster', 'supplier', 'agency', 'other')),
  country     text check (length(country) <= 60),
  city        text check (length(city) <= 120),
  website     text check (length(website) <= 300),
  shops       text check (length(shops) <= 40),
  message     text check (length(message) <= 2000),
  lang        text check (length(lang) <= 8),
  status      text not null default 'new' check (status in ('new', 'approved', 'rejected')),
  partner_id  uuid,
  decided_at  timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists partner_applications_created_idx on public.partner_applications (created_at desc);

create table if not exists public.partners (
  id                uuid primary key default gen_random_uuid(),
  code              text not null unique check (code ~ '^[A-Z0-9]{4,16}$'),
  name              text not null,
  email             text not null,
  company           text,
  kind              text not null default 'other',
  country           text,
  commission_pct    numeric(5,2) not null default 30 check (commission_pct >= 0 and commission_pct <= 100),
  commission_months integer check (commission_months is null or commission_months > 0),
  payout_details    text,
  notes             text,
  status            text not null default 'active' check (status in ('active', 'ended')),
  application_id    uuid references public.partner_applications(id) on delete set null,
  created_at        timestamptz not null default now()
);

create table if not exists public.partner_referrals (
  id            uuid primary key default gen_random_uuid(),
  partner_id    uuid not null references public.partners(id) on delete cascade,
  merchant_id   uuid not null unique references public.merchants(id) on delete cascade,
  code          text not null,
  source        text not null default 'link' check (source in ('link', 'admin')),
  status        text not null default 'active' check (status in ('active', 'flagged', 'rejected')),
  reason        text,
  first_paid_at timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists partner_referrals_partner_idx on public.partner_referrals (partner_id, created_at desc);

create table if not exists public.partner_payouts (
  id           uuid primary key default gen_random_uuid(),
  partner_id   uuid not null references public.partners(id) on delete cascade,
  currency     text not null,
  amount_cents integer not null,
  method       text,
  reference    text,
  paid_at      timestamptz not null default now(),
  created_by   uuid
);

create table if not exists public.partner_commissions (
  id             uuid primary key default gen_random_uuid(),
  partner_id     uuid not null references public.partners(id) on delete cascade,
  referral_id    uuid not null references public.partner_referrals(id) on delete cascade,
  merchant_id    uuid references public.merchants(id) on delete set null,
  invoice_id     text not null,
  kind           text not null default 'sale' check (kind in ('sale', 'clawback')),
  invoice_cents  integer not null,
  currency       text not null,
  rate_pct       numeric(5,2) not null,
  amount_cents   integer not null,
  -- sale rows: how much of this commission refunds have taken back so far
  refunded_cents integer not null default 0,
  status         text not null default 'pending' check (status in ('pending', 'paid', 'cancelled')),
  available_at   timestamptz not null,
  payout_id      uuid references public.partner_payouts(id) on delete set null,
  created_at     timestamptz not null default now()
);
create unique index if not exists partner_commissions_sale_uq on public.partner_commissions (invoice_id) where kind = 'sale';
create index if not exists partner_commissions_partner_idx on public.partner_commissions (partner_id, status);

alter table public.partner_applications enable row level security;
alter table public.partners enable row level security;
alter table public.partner_referrals enable row level security;
alter table public.partner_payouts enable row level security;
alter table public.partner_commissions enable row level security;
revoke all on public.partner_applications, public.partners, public.partner_referrals,
              public.partner_payouts, public.partner_commissions from anon, authenticated;

-- ---- Applying (anyone, from /partners) ----------------------------------------------

create or replace function public.partner_apply(
  p_name text, p_email text, p_company text, p_kind text, p_country text, p_city text,
  p_website text, p_shops text, p_message text, p_lang text)
returns void language plpgsql volatile security definer set search_path = public as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
begin
  if length(btrim(coalesce(p_name, ''))) < 1 then raise exception 'name_required'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 200 then raise exception 'email_invalid'; end if;
  -- A flood of forms (a bot) stops here; real partners can write to hello@.
  if (select count(*) from public.partner_applications where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'busy';
  end if;
  -- Sent twice: keep one, with the newest details.
  delete from public.partner_applications where lower(email) = v_email and status = 'new';
  insert into public.partner_applications (name, email, company, kind, country, city, website, shops, message, lang)
  values (left(btrim(p_name), 120), v_email, left(nullif(btrim(p_company), ''), 160),
          case when p_kind in ('pos', 'web', 'accounting', 'roaster', 'supplier', 'agency', 'other') then p_kind else 'other' end,
          left(nullif(btrim(p_country), ''), 60), left(nullif(btrim(p_city), ''), 120), left(nullif(btrim(p_website), ''), 300),
          left(nullif(btrim(p_shops), ''), 40), left(nullif(btrim(p_message), ''), 2000), left(nullif(btrim(p_lang), ''), 8));
end $$;

-- ---- Sign-up: record which partner brought the new shop -----------------------------

create or replace function public.partner_code_valid(p_code text)
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.partners where code = upper(btrim(coalesce(p_code, ''))) and status = 'active';
$$;

-- The code travels in the sign-up's user data (partner_code). Never blocks
-- a sign-up: any problem is only logged.
create or replace function public.partner_on_merchant_created()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_code    text;
  v_partner public.partners;
begin
  begin
    select upper(btrim(u.raw_user_meta_data->>'partner_code')) into v_code from auth.users u where u.id = new.id;
    if v_code ~ '^[A-Z0-9]{4,16}$' then
      select * into v_partner from public.partners where code = v_code and status = 'active';
      if v_partner.id is not null then
        insert into public.partner_referrals (partner_id, merchant_id, code, status, reason)
        values (v_partner.id, new.id, v_code,
                case when lower(btrim(v_partner.email)) = lower(btrim(new.email)) then 'flagged' else 'active' end,
                case when lower(btrim(v_partner.email)) = lower(btrim(new.email)) then 'same_email' else null end)
        on conflict (merchant_id) do nothing;
      end if;
    end if;
  exception when others then
    raise warning 'partner_on_merchant_created: % - %', sqlstate, sqlerrm;
  end;
  return new;
end $$;
drop trigger if exists zz_partner_on_insert on public.merchants;
create trigger zz_partner_on_insert after insert on public.merchants
  for each row execute function public.partner_on_merchant_created();

-- Shop referrals, as in 20261127000000_referrals.sql, except that a sign-up
-- that also carries a valid partner code goes to the partner only.
create or replace function public.referral_on_merchant_created()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_code    text;
  v_partner text;
  v_ref     uuid;
begin
  begin
    select upper(btrim(u.raw_user_meta_data->>'referral_code')), u.raw_user_meta_data->>'partner_code'
      into v_code, v_partner from auth.users u where u.id = new.id;
    if public.partner_code_valid(v_partner) is not null then return new; end if;
    if v_code ~ '^[A-Z2-9]{6}$' then
      select rc.merchant_id into v_ref
        from public.referral_codes rc join public.merchants m on m.id = rc.merchant_id
       where rc.code = v_code and m.status = 'active' and m.plan = 'pro';
      if v_ref is not null and v_ref <> new.id then
        insert into public.referrals (referrer_id, referred_id, code) values (v_ref, new.id, v_code)
        on conflict (referred_id) do nothing;
      end if;
    end if;
  exception when others then
    raise warning 'referral_on_merchant_created: % - %', sqlstate, sqlerrm;
  end;
  return new;
end $$;

-- ---- Stripe (stripe-webhook, service role only) -------------------------------------

-- A paid invoice of a shop. p_cents is what the shop paid, without tax.
create or replace function public.partner_invoice_paid(p_merchant uuid, p_invoice text, p_cents integer, p_currency text)
returns void language plpgsql volatile security definer set search_path = public as $$
declare
  r public.partner_referrals;
  p public.partners;
begin
  if coalesce(p_cents, 0) <= 0 or p_invoice is null then return; end if;
  select * into r from public.partner_referrals where merchant_id = p_merchant and status <> 'rejected' for update;
  if r.id is null then return; end if;
  select * into p from public.partners where id = r.partner_id;
  if p.id is null or p.status <> 'active' then return; end if;
  if r.first_paid_at is null then
    update public.partner_referrals set first_paid_at = now(), updated_at = now() where id = r.id;
    r.first_paid_at := now();
  end if;
  if p.commission_months is not null and now() > r.first_paid_at + make_interval(months => p.commission_months) then return; end if;
  insert into public.partner_commissions (partner_id, referral_id, merchant_id, invoice_id, kind, invoice_cents, currency,
                                          rate_pct, amount_cents, available_at)
  values (p.id, r.id, p_merchant, left(p_invoice, 100), 'sale', p_cents, lower(p_currency), p.commission_pct,
          round(p_cents * p.commission_pct / 100.0)::integer, now() + interval '30 days')
  on conflict (invoice_id) where kind = 'sale' do nothing;
end $$;

-- Money given back on an invoice. p_refunded and p_charged are the charge's
-- totals so far, so a second partial refund only takes back the difference.
create or replace function public.partner_invoice_refunded(p_invoice text, p_refunded integer, p_charged integer)
returns void language plpgsql volatile security definer set search_path = public as $$
declare
  c public.partner_commissions;
  v_total integer;
  v_delta integer;
begin
  if coalesce(p_charged, 0) <= 0 then return; end if;
  select * into c from public.partner_commissions where invoice_id = p_invoice and kind = 'sale' for update;
  if c.id is null or c.status = 'cancelled' then return; end if;
  v_total := least(c.amount_cents, round(c.amount_cents * least(p_refunded, p_charged)::numeric / p_charged)::integer);
  v_delta := v_total - c.refunded_cents;
  if v_delta <= 0 then return; end if;
  update public.partner_commissions set refunded_cents = v_total where id = c.id;
  if c.status = 'pending' and v_total >= c.amount_cents then
    -- Not paid out yet and all given back: it simply doesn't count.
    update public.partner_commissions set status = 'cancelled' where id = c.id;
    update public.partner_commissions set status = 'cancelled'
     where invoice_id = p_invoice and kind = 'clawback' and status = 'pending';
  else
    insert into public.partner_commissions (partner_id, referral_id, merchant_id, invoice_id, kind, invoice_cents, currency,
                                            rate_pct, amount_cents, available_at)
    values (c.partner_id, c.referral_id, c.merchant_id, c.invoice_id, 'clawback', 0, c.currency, c.rate_pct, -v_delta,
            case when c.status = 'pending' then c.available_at else now() end);
  end if;
end $$;

-- ---- Admin --------------------------------------------------------------------------

create or replace function public.admin_partners_overview()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.can_view_admin() then raise exception 'Not authorised'; end if;
  return jsonb_build_object(
    'applications', coalesce((
      select jsonb_agg(to_jsonb(a) order by a.created_at desc)
        from (select * from public.partner_applications order by created_at desc limit 300) a), '[]'::jsonb),
    'partners', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'code', p.code, 'name', p.name, 'email', p.email, 'company', p.company, 'kind', p.kind,
        'country', p.country, 'commission_pct', p.commission_pct, 'commission_months', p.commission_months,
        'payout_details', p.payout_details, 'notes', p.notes, 'status', p.status, 'created_at', p.created_at,
        'shops', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', r.id, 'status', r.status, 'reason', r.reason, 'source', r.source, 'created_at', r.created_at,
            'first_paid_at', r.first_paid_at, 'merchant_id', m.id, 'name', m.business_name, 'email', m.email,
            'merchant_code', m.merchant_code, 'plan', m.plan,
            'earned', coalesce((select jsonb_object_agg(x.currency, x.cents) from (
                select c.currency, sum(c.amount_cents)::integer as cents from public.partner_commissions c
                 where c.referral_id = r.id and c.status <> 'cancelled' group by c.currency) x), '{}'::jsonb))
            order by r.created_at desc)
            from public.partner_referrals r left join public.merchants m on m.id = r.merchant_id
           where r.partner_id = p.id), '[]'::jsonb),
        -- per currency: ready = past the 30-day hold and not paid yet; held = still in the hold
        'balances', coalesce((select jsonb_object_agg(x.currency, jsonb_build_object('ready', x.ready, 'held', x.held, 'paid', x.paid)) from (
            select c.currency,
                   coalesce(sum(c.amount_cents) filter (where c.status = 'pending' and c.available_at <= now() and r.status = 'active'), 0)::integer as ready,
                   coalesce(sum(c.amount_cents) filter (where c.status = 'pending' and (c.available_at > now() or r.status = 'flagged')), 0)::integer as held,
                   coalesce(sum(c.amount_cents) filter (where c.status = 'paid'), 0)::integer as paid
              from public.partner_commissions c join public.partner_referrals r on r.id = c.referral_id
             where c.partner_id = p.id and c.status <> 'cancelled' and r.status <> 'rejected'
             group by c.currency) x), '{}'::jsonb),
        'payouts', coalesce((
          select jsonb_agg(to_jsonb(o) order by o.paid_at desc) from public.partner_payouts o where o.partner_id = p.id), '[]'::jsonb))
        order by p.created_at desc)
        from public.partners p), '[]'::jsonb));
end $$;

-- Create a partner (p_id null) or change one. Approving an application is
-- this with p_application set.
create or replace function public.admin_partner_save(
  p_id uuid, p_code text, p_name text, p_email text, p_company text, p_kind text, p_country text,
  p_commission_pct numeric, p_commission_months integer, p_payout_details text, p_notes text, p_status text,
  p_application uuid default null)
returns uuid language plpgsql volatile security definer set search_path = public as $$
declare
  v_id   uuid := p_id;
  v_code text := upper(btrim(coalesce(p_code, '')));
begin
  if not public.is_platform_admin() then raise exception 'Not authorised'; end if;
  if v_code !~ '^[A-Z0-9]{4,16}$' then raise exception 'code_invalid'; end if;
  if exists (select 1 from public.partners where code = v_code and id is distinct from v_id) then raise exception 'code_taken'; end if;
  if length(btrim(coalesce(p_name, ''))) < 1 or position('@' in coalesce(p_email, '')) = 0 then raise exception 'name_email_required'; end if;
  if v_id is null then
    insert into public.partners (code, name, email, company, kind, country, commission_pct, commission_months,
                                 payout_details, notes, status, application_id)
    values (v_code, btrim(p_name), lower(btrim(p_email)), nullif(btrim(p_company), ''), coalesce(nullif(p_kind, ''), 'other'),
            nullif(btrim(p_country), ''), coalesce(p_commission_pct, 30), p_commission_months, nullif(btrim(p_payout_details), ''),
            nullif(btrim(p_notes), ''), coalesce(nullif(p_status, ''), 'active'), p_application)
    returning id into v_id;
    if p_application is not null then
      update public.partner_applications set status = 'approved', partner_id = v_id, decided_at = now() where id = p_application;
    end if;
    perform public.admin_audit('partner.create', 'partner', v_id::text, v_code, null);
  else
    update public.partners set code = v_code, name = btrim(p_name), email = lower(btrim(p_email)),
           company = nullif(btrim(p_company), ''), kind = coalesce(nullif(p_kind, ''), 'other'), country = nullif(btrim(p_country), ''),
           commission_pct = coalesce(p_commission_pct, commission_pct), commission_months = p_commission_months,
           payout_details = nullif(btrim(p_payout_details), ''), notes = nullif(btrim(p_notes), ''),
           status = coalesce(nullif(p_status, ''), status)
     where id = v_id;
    if not found then raise exception 'not_found'; end if;
    perform public.admin_audit('partner.update', 'partner', v_id::text, v_code, null);
  end if;
  return v_id;
end $$;

create or replace function public.admin_partner_application_reject(p_id uuid)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.is_platform_admin() then raise exception 'Not authorised'; end if;
  update public.partner_applications set status = 'rejected', decided_at = now() where id = p_id and status = 'new';
end $$;

-- Record a shop by hand (it signed up without the partner's link).
create or replace function public.admin_partner_link(p_partner uuid, p_email text)
returns void language plpgsql volatile security definer set search_path = public as $$
declare
  v_shop uuid;
  p public.partners;
begin
  if not public.is_platform_admin() then raise exception 'Not authorised'; end if;
  select * into p from public.partners where id = p_partner;
  if p.id is null then raise exception 'not_found'; end if;
  select id into v_shop from public.merchants where lower(btrim(email)) = lower(btrim(p_email)) and status <> 'deleted';
  if v_shop is null then raise exception 'shop_not_found'; end if;
  if exists (select 1 from public.partner_referrals where merchant_id = v_shop) then raise exception 'already_linked'; end if;
  if exists (select 1 from public.referrals where referred_id = v_shop and status <> 'rejected') then raise exception 'has_shop_referral'; end if;
  insert into public.partner_referrals (partner_id, merchant_id, code, source) values (p.id, v_shop, p.code, 'admin');
  perform public.admin_audit('partner.link', 'partner', p.id::text, p.code, jsonb_build_object('shop', v_shop));
end $$;

-- Approve (active) or reject a partner's shop. Rejecting cancels what
-- hasn't been paid out.
create or replace function public.admin_partner_referral_set(p_id uuid, p_status text, p_reason text default null)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.is_platform_admin() then raise exception 'Not authorised'; end if;
  if p_status not in ('active', 'rejected') then raise exception 'bad_status'; end if;
  update public.partner_referrals
     set status = p_status, updated_at = now(),
         reason = case when p_status = 'rejected' then coalesce(nullif(btrim(p_reason), ''), reason, 'rejected by admin')
                       when reason is null then null else 'approved: ' || reason end
   where id = p_id;
  if not found then raise exception 'not_found'; end if;
  if p_status = 'rejected' then
    update public.partner_commissions set status = 'cancelled' where referral_id = p_id and status = 'pending';
  end if;
  perform public.admin_audit('partner.referral', 'partner_referral', p_id::text, p_status, jsonb_build_object('reason', p_reason));
end $$;

-- "Mark paid": everything ready in one currency becomes one payout. The
-- money itself is sent by hand (PayPal, bank); this records it.
create or replace function public.admin_partner_payout(p_partner uuid, p_currency text, p_method text, p_reference text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_sum integer;
  v_id  uuid;
begin
  if not public.is_platform_admin() then raise exception 'Not authorised'; end if;
  select coalesce(sum(c.amount_cents), 0)::integer into v_sum
    from public.partner_commissions c join public.partner_referrals r on r.id = c.referral_id
   where c.partner_id = p_partner and c.currency = lower(p_currency) and c.status = 'pending'
     and c.available_at <= now() and r.status = 'active';
  if v_sum <= 0 then raise exception 'nothing_ready'; end if;
  insert into public.partner_payouts (partner_id, currency, amount_cents, method, reference, created_by)
  values (p_partner, lower(p_currency), v_sum, nullif(btrim(p_method), ''), nullif(btrim(p_reference), ''), auth.uid())
  returning id into v_id;
  update public.partner_commissions c set status = 'paid', payout_id = v_id
    from public.partner_referrals r
   where r.id = c.referral_id and c.partner_id = p_partner and c.currency = lower(p_currency) and c.status = 'pending'
     and c.available_at <= now() and r.status = 'active';
  perform public.admin_audit('partner.payout', 'partner', p_partner::text, null,
                             jsonb_build_object('currency', lower(p_currency), 'cents', v_sum, 'payout', v_id));
  return jsonb_build_object('id', v_id, 'amount_cents', v_sum);
end $$;

-- ---- Access -------------------------------------------------------------------------

revoke execute on function public.partner_apply(text, text, text, text, text, text, text, text, text, text) from public;
grant execute on function public.partner_apply(text, text, text, text, text, text, text, text, text, text) to anon, authenticated;
revoke execute on function public.partner_code_valid(text) from public, anon, authenticated;
revoke execute on function public.partner_on_merchant_created() from public, anon, authenticated;
revoke execute on function public.referral_on_merchant_created() from public, anon, authenticated;
revoke execute on function public.partner_invoice_paid(uuid, text, integer, text) from public, anon, authenticated;
revoke execute on function public.partner_invoice_refunded(text, integer, integer) from public, anon, authenticated;
grant execute on function public.partner_invoice_paid(uuid, text, integer, text) to service_role;
grant execute on function public.partner_invoice_refunded(text, integer, integer) to service_role;
revoke execute on function public.admin_partners_overview() from public, anon;
revoke execute on function public.admin_partner_save(uuid, text, text, text, text, text, text, numeric, integer, text, text, text, uuid) from public, anon;
revoke execute on function public.admin_partner_application_reject(uuid) from public, anon;
revoke execute on function public.admin_partner_link(uuid, text) from public, anon;
revoke execute on function public.admin_partner_referral_set(uuid, text, text) from public, anon;
revoke execute on function public.admin_partner_payout(uuid, text, text, text) from public, anon;
grant execute on function public.admin_partners_overview() to authenticated;
grant execute on function public.admin_partner_save(uuid, text, text, text, text, text, text, numeric, integer, text, text, text, uuid) to authenticated;
grant execute on function public.admin_partner_application_reject(uuid) to authenticated;
grant execute on function public.admin_partner_link(uuid, text) to authenticated;
grant execute on function public.admin_partner_referral_set(uuid, text, text) to authenticated;
grant execute on function public.admin_partner_payout(uuid, text, text, text) to authenticated;
