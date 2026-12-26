-- Admin > Demo pages: the sample pages (stampfix.app/demo/cafe and the other
-- nine) can be edited like any demo. A page nobody changed has no row here and
-- is built from the app's code, as before; so is every page until this runs.
--
-- demo_samples:                    one row per kind of shop and language.
-- demo_sample(slug, lang):         the public page's saved version, or null.
-- admin_save_demo_sample(slug, versions):  saves both languages together.
-- admin_reset_demo_sample(slug):   back to the original.
--
-- Safe to run more than once.

create table if not exists public.demo_samples (
  slug          text not null check (slug ~ '^[a-z-]{1,40}$'),
  lang          text not null check (lang in ('de', 'en')),
  business_name text not null check (length(btrim(business_name)) between 1 and 80),
  data          jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) <= 65536),
  updated_at    timestamptz not null default now(),
  primary key (slug, lang)
);
alter table public.demo_samples enable row level security;
-- No policies: only the functions below read or write sample pages.
revoke all on public.demo_samples from anon, authenticated;

create or replace function public.demo_sample(p_slug text, p_lang text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('business_name', business_name, 'data', data)
    from public.demo_samples where slug = p_slug and lang = p_lang;
$$;

create or replace function public.admin_save_demo_sample(p_slug text, p_versions jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_platform_admin() then raise exception 'Not authorised'; end if;
  insert into public.demo_samples (slug, lang, business_name, data)
  select p_slug, v.key, btrim(v.value ->> 'business_name'), v.value -> 'data'
    from jsonb_each(p_versions) v
  on conflict (slug, lang) do update
    set business_name = excluded.business_name, data = excluded.data, updated_at = now();
end $$;

create or replace function public.admin_reset_demo_sample(p_slug text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_platform_admin() then raise exception 'Not authorised'; end if;
  delete from public.demo_samples where slug = p_slug;
end $$;

revoke execute on function public.demo_sample(text, text) from public;
revoke execute on function public.admin_save_demo_sample(text, jsonb) from public, anon;
revoke execute on function public.admin_reset_demo_sample(text) from public, anon;
grant execute on function public.demo_sample(text, text) to anon, authenticated;
grant execute on function public.admin_save_demo_sample(text, jsonb) to authenticated;
grant execute on function public.admin_reset_demo_sample(text) to authenticated;
