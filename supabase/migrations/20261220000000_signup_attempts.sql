-- =====================================================================
-- Signup drop-offs (Admin > Signup drop-offs).
--
-- Signup now has two screens: 1) email + password, 2) "One last step" with
-- the business details. Each attempt gets one row here, keyed by a random id
-- the browser keeps for the visit:
--   step 1 = pressed Continue on screen 1 (email + password)
--   step 2 = pressed "Launch my store" on screen 2 (last_error says why it failed, if it did)
--   step 3 = the account was created
-- The admin list adds what happened next from the account itself (email
-- confirmed, first login). Passwords are never sent here.
--
-- Rows are kept 180 days, then removed by signup_track itself.
-- Safe to run more than once.
-- =====================================================================

create table if not exists public.signup_attempts (
  id uuid primary key,
  email text not null,
  step smallint not null check (step between 1 and 3),
  last_error text,
  lang text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists signup_attempts_updated_idx on public.signup_attempts (updated_at desc);
create index if not exists signup_attempts_email_idx on public.signup_attempts (lower(email));

alter table public.signup_attempts enable row level security;
revoke all on table public.signup_attempts from public, anon, authenticated;

-- Called by the signup form (anonymous). Only ever moves a row forward.
create or replace function public.signup_track(p_id uuid, p_email text, p_step integer, p_error text default null, p_lang text default null)
returns void language plpgsql volatile security definer set search_path = public as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
begin
  if p_id is null or p_step not between 1 and 3 then return; end if;
  if length(v_email) > 254 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return; end if;

  insert into public.signup_attempts as a (id, email, step, last_error, lang)
  values (p_id, v_email, p_step, case when p_step < 3 then left(p_error, 300) end, left(p_lang, 10))
  on conflict (id) do update set
    email = excluded.email,
    step = greatest(a.step, excluded.step),
    last_error = case when greatest(a.step, excluded.step) = 3 then null else coalesce(excluded.last_error, case when excluded.step >= a.step then null else a.last_error end) end,
    lang = coalesce(excluded.lang, a.lang),
    updated_at = now();

  delete from public.signup_attempts where updated_at < now() - interval '180 days';
end $$;

-- Admin list: the latest attempt per email in the last p_days days, with how
-- far the account got afterwards.
create or replace function public.admin_signup_attempts(p_days integer default 90)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_out jsonb;
begin
  if not public.can_view_admin() then raise exception 'Not authorised'; end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.updated_at desc), '[]'::jsonb) into v_out from (
    select distinct on (a.email)
      a.email, a.step, a.last_error, a.lang, a.created_at, a.updated_at,
      (select count(*) from public.signup_attempts b where b.email = a.email) as attempts,
      m.business_name, m.merchant_code,
      u.email_confirmed_at,
      -- Signing up can sign them in for a moment, so only a sign-in a minute or more later counts.
      case when u.last_sign_in_at > u.created_at + interval '1 minute' then u.last_sign_in_at end as last_login_at
    from public.signup_attempts a
    left join public.merchants m on lower(m.email) = a.email and m.status is distinct from 'deleted'
    left join auth.users u on lower(u.email) = a.email
    where a.updated_at >= now() - make_interval(days => greatest(1, least(coalesce(p_days, 90), 365)))
    order by a.email, a.step desc, a.updated_at desc
  ) x;
  return v_out;
end $$;

revoke execute on function public.signup_track(uuid, text, integer, text, text) from public;
grant execute on function public.signup_track(uuid, text, integer, text, text) to anon, authenticated;
revoke execute on function public.admin_signup_attempts(integer) from public, anon;
grant execute on function public.admin_signup_attempts(integer) to authenticated;
