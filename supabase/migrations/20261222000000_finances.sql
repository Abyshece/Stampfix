-- =====================================================================
-- Admin > Finances: what the founders have spent building Stampfix, and the
-- numbers for the plan (break-even, unit economics, 12-month forecast).
--
-- finance_costs     one row per thing we pay for (or use for free).
--                   A price change = end the old row (end_month) and add a new one.
-- finance_settings  one row of plan inputs (exchange rates, price, Stripe fee ...).
--
-- Only the two founders (is_platform_admin / is_stampfix_admin) can read or
-- change these; view-only admins cannot see them.
-- The seed rows are a starting point: amounts marked 'estimate' need checking.
-- Safe to run more than once (seed rows are only added to an empty table).
-- =====================================================================

create table if not exists public.finance_costs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  vendor text,
  category text not null default 'Software',
  plan text,
  paid_by text not null default 'Unassigned'
    check (paid_by in ('Abhishek', 'Mohit', 'Split', 'Company', 'Unassigned')),
  billing text not null default 'monthly'
    check (billing in ('monthly', 'yearly', 'one_time', 'usage')),
  amount numeric(12, 2) not null default 0 check (amount >= 0),
  currency text not null default 'CAD' check (currency in ('CAD', 'USD', 'EUR')),
  start_month date not null,
  end_month date,
  status text not null default 'estimate' check (status in ('verified', 'estimate')),
  notes text,
  url text,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.finance_settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.finance_costs enable row level security;     -- no policies: RPCs only
alter table public.finance_settings enable row level security;
revoke all on public.finance_costs, public.finance_settings from public, anon, authenticated;

create or replace function public.is_founder_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_platform_admin() or public.is_stampfix_admin();
$$;

create or replace function public.admin_finance_get()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_founder_admin() then raise exception 'Not authorised'; end if;
  return jsonb_build_object(
    'costs', coalesce((select jsonb_agg(to_jsonb(c) order by c.sort, c.start_month, c.name) from public.finance_costs c), '[]'::jsonb),
    'settings', coalesce((select data from public.finance_settings where id = 1), '{}'::jsonb),
    'paying_customers', (select count(*) from public.merchants
                          where status is distinct from 'deleted'
                            and stripe_subscription_status in ('active', 'trialing', 'past_due')),
    'pro_merchants', (select count(*) from public.merchants where status is distinct from 'deleted' and plan = 'pro'),
    'all_merchants', (select count(*) from public.merchants where status is distinct from 'deleted')
  );
end $$;

create or replace function public.admin_finance_save_cost(p jsonb)
returns uuid language plpgsql volatile security definer set search_path = public as $$
declare v_id uuid := nullif(p->>'id', '')::uuid;
begin
  if not public.is_founder_admin() then raise exception 'Not authorised'; end if;
  if coalesce(trim(p->>'name'), '') = '' then raise exception 'Name is required'; end if;
  if v_id is null then
    insert into public.finance_costs (name, vendor, category, plan, paid_by, billing, amount, currency,
                                      start_month, end_month, status, notes, url, sort)
    values (trim(p->>'name'), nullif(p->>'vendor', ''), coalesce(nullif(p->>'category', ''), 'Software'),
            nullif(p->>'plan', ''), coalesce(nullif(p->>'paid_by', ''), 'Unassigned'),
            coalesce(nullif(p->>'billing', ''), 'monthly'), coalesce((p->>'amount')::numeric, 0),
            coalesce(nullif(p->>'currency', ''), 'CAD'),
            date_trunc('month', (p->>'start_month')::date)::date,
            date_trunc('month', nullif(p->>'end_month', '')::date)::date,
            coalesce(nullif(p->>'status', ''), 'estimate'), nullif(p->>'notes', ''), nullif(p->>'url', ''),
            coalesce((p->>'sort')::int, 100))
    returning id into v_id;
  else
    update public.finance_costs set
      name = trim(p->>'name'), vendor = nullif(p->>'vendor', ''),
      category = coalesce(nullif(p->>'category', ''), 'Software'), plan = nullif(p->>'plan', ''),
      paid_by = coalesce(nullif(p->>'paid_by', ''), 'Unassigned'),
      billing = coalesce(nullif(p->>'billing', ''), 'monthly'), amount = coalesce((p->>'amount')::numeric, 0),
      currency = coalesce(nullif(p->>'currency', ''), 'CAD'),
      start_month = date_trunc('month', (p->>'start_month')::date)::date,
      end_month = date_trunc('month', nullif(p->>'end_month', '')::date)::date,
      status = coalesce(nullif(p->>'status', ''), 'estimate'), notes = nullif(p->>'notes', ''),
      url = nullif(p->>'url', ''), updated_at = now()
    where id = v_id;
  end if;
  return v_id;
end $$;

create or replace function public.admin_finance_delete_cost(p_id uuid)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.is_founder_admin() then raise exception 'Not authorised'; end if;
  delete from public.finance_costs where id = p_id;
end $$;

create or replace function public.admin_finance_save_settings(p jsonb)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.is_founder_admin() then raise exception 'Not authorised'; end if;
  insert into public.finance_settings (id, data, updated_at) values (1, coalesce(p, '{}'::jsonb), now())
  on conflict (id) do update set data = excluded.data, updated_at = now();
end $$;

revoke execute on function public.is_founder_admin() from public, anon;
revoke execute on function public.admin_finance_get() from public, anon;
revoke execute on function public.admin_finance_save_cost(jsonb) from public, anon;
revoke execute on function public.admin_finance_delete_cost(uuid) from public, anon;
revoke execute on function public.admin_finance_save_settings(jsonb) from public, anon;
grant execute on function public.is_founder_admin() to authenticated;
grant execute on function public.admin_finance_get() to authenticated;
grant execute on function public.admin_finance_save_cost(jsonb) to authenticated;
grant execute on function public.admin_finance_delete_cost(uuid) to authenticated;
grant execute on function public.admin_finance_save_settings(jsonb) to authenticated;

-- ---------------------------------------------------------------------
-- Starting list (Dec 10, 2026). 'verified' = checked against the account
-- or the vendor's price page; 'estimate' = please confirm in the app.
-- ---------------------------------------------------------------------
insert into public.finance_costs (sort, name, vendor, category, plan, paid_by, billing, amount, currency, start_month, end_month, status, notes, url)
select * from (values
  (10, 'Supabase', 'Supabase', 'Hosting & database', 'Pro', 'Unassigned', 'monthly', 25.00, 'USD', date '2026-05-01', null::date, 'estimate',
   'Database, sign-in, storage and ~23 edge functions. The organisation is on the Pro plan (checked Dec 10). Project created 26 May 2026; if it started on the Free plan, move the start month to when you upgraded. Usage above the included compute credit is billed extra.', 'https://supabase.com/dashboard/org/_/billing'),
  (20, 'Vercel', 'Vercel', 'Hosting & database', 'Pro', 'Unassigned', 'monthly', 20.00, 'USD', date '2026-05-01', null, 'estimate',
   'Website hosting. Pro is US$20/month incl. 1 deploying seat and US$20 usage credit; each extra deploying seat is US$20. Set to 0 if you are on the free Hobby plan.', 'https://vercel.com/dashboard'),
  (30, 'Claude Code (Claude subscription)', 'Anthropic', 'AI tools', 'Max 5x', 'Abhishek', 'monthly', 100.00, 'USD', date '2026-05-01', null, 'estimate',
   'Abhishek''s Claude subscription, used with Claude Code to build Stampfix. Plan, price and start month are a guess until checked on the billing page: Pro is US$20, Max 5x US$100, Max 20x US$200 per month. If the plan changed, end this row and add one for the new plan. Add a separate row if Mohit pays for one too.', 'https://claude.ai/settings/billing'),
  (40, 'BC incorporation', 'BC Registries', 'Company & legal', null, 'Unassigned', 'one_time', 380.00, 'CAD', date '2026-05-01', null, 'estimate',
   'BC company incorporation: CA$350 + CA$30 name approval (BC Registries fee schedule). Set the month you incorporated, and add lawyer or service fees if you used one.', 'https://www.corporateonline.gov.bc.ca/WebHelp/fee_schedule.htm'),
  (50, 'BC annual report', 'BC Registries', 'Company & legal', null, 'Unassigned', 'yearly', 43.39, 'CAD', date '2027-05-01', null, 'verified',
   'Due each year on the incorporation anniversary (CA$43.39). Starts one year after incorporation.', 'https://www.corporateonline.gov.bc.ca/WebHelp/fee_schedule.htm'),
  (60, 'Apple Developer Program', 'Apple', 'App stores & wallets', null, 'Unassigned', 'yearly', 99.00, 'USD', date '2026-06-01', null, 'estimate',
   'Needed to sign Apple Wallet passes (the app uses an Apple Team ID and pass certificate). US$99 per year; set the month you enrolled.', 'https://developer.apple.com/account'),
  (70, 'Domain stampfix.app', null, 'Domain & email', null, 'Unassigned', 'yearly', 15.00, 'USD', date '2026-05-01', null, 'estimate',
   'Yearly domain renewal. Put in the real price and registrar.', null),
  (80, 'Resend (email sending)', 'Resend', 'Domain & email', 'Free', 'Unassigned', 'monthly', 0, 'USD', date '2026-05-01', null, 'estimate',
   'Sends sign-up, notification and outreach emails. Free plan covers 3,000 emails/month; ~215 outreach emails were sent since November. Pro is US$20/month if you upgraded.', 'https://resend.com/settings/billing'),
  (90, 'Google Gemini API', 'Google', 'AI tools', 'Pay as you go', 'Unassigned', 'usage', 0, 'USD', date '2026-11-01', null, 'estimate',
   'Used by the outreach AI and blog generator. Put the monthly average from Google Cloud billing if it is not on the free tier.', 'https://console.cloud.google.com/billing'),
  (100, 'Google Maps / Places API', 'Google', 'Hosting & database', 'Pay as you go', 'Unassigned', 'usage', 0, 'USD', date '2026-11-01', null, 'estimate',
   'Used by demo import and outreach lead search. Usually inside the free monthly credit.', 'https://console.cloud.google.com/billing'),
  (110, 'Google Wallet API', 'Google', 'App stores & wallets', 'Free', 'Unassigned', 'monthly', 0, 'USD', date '2026-06-01', null, 'verified', 'Free to issue Google Wallet passes.', null),
  (120, 'Sentry (error tracking)', 'Sentry', 'Monitoring', 'Developer', 'Unassigned', 'monthly', 0, 'USD', date '2026-05-01', null, 'estimate', 'Free Developer plan unless you upgraded.', 'https://sentry.io/settings/billing/'),
  (130, 'Cloudflare Turnstile', 'Cloudflare', 'Monitoring', 'Free', 'Unassigned', 'monthly', 0, 'USD', date '2026-05-01', null, 'verified', 'Bot check on forms. Free.', null),
  (140, 'GitHub', 'GitHub', 'Software', 'Free', 'Unassigned', 'monthly', 0, 'USD', date '2026-05-01', null, 'estimate', 'Code hosting. Free unless you pay for a plan or Copilot.', null),
  (150, 'Stripe', 'Stripe', 'Payments', 'Standard', 'Company', 'monthly', 0, 'CAD', date '2026-06-01', null, 'verified',
   'No monthly fee. 2.9% + CA$0.30 per Canadian card payment (+0.8% international, +2% if converted). Taken from each payment, so it is counted in unit economics, not here.', 'https://stripe.com/en-ca/pricing')
) as v
where not exists (select 1 from public.finance_costs);

insert into public.finance_settings (id, data) values (1, jsonb_build_object(
  'usd_cad', 1.4288, 'eur_cad', 1.5536, 'fx_date', '2026-12-09',
  'price', 29.99, 'promo_price', 4.99, 'promo_months', 3,
  'stripe_pct', 2.9, 'stripe_fixed', 0.30,
  'var_cost', 0.50, 'churn_pct', 4, 'new_per_month', 3, 'promo_share_pct', 100
)) on conflict (id) do nothing;
