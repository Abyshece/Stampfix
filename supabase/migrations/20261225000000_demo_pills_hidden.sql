-- Admin > Demo pages: the sample page pills can be taken out of {demo_pills}
-- and put back. hidden_demo_pills holds the kinds left out (e.g. 'florist');
-- empty means every pill is in the email. The sample pages themselves stay
-- online, so links in emails already sent keep working.
--
-- outreach-send reads the column with the service key; Admin > Email shops
-- and the admin previews read it with admin_demo_pills_hidden(). Before this
-- runs, every pill is used, as before. Safe to run more than once.

alter table public.outreach_settings add column if not exists hidden_demo_pills text[] not null default '{}';

create or replace function public.admin_demo_pills_hidden()
returns text[] language plpgsql stable security definer set search_path = public as $$
begin
  if not public.can_view_admin() then raise exception 'Not authorised'; end if;
  return coalesce((select hidden_demo_pills from public.outreach_settings where id = 1), '{}');
end;
$$;

create or replace function public.admin_set_demo_pills_hidden(p_hidden text[])
returns text[] language plpgsql security definer set search_path = public as $$
declare
  v text[];
begin
  if not public.is_platform_admin() then raise exception 'Not authorised'; end if;
  select coalesce(array_agg(distinct x), '{}') into v
    from unnest(coalesce(p_hidden, '{}')) x where x ~ '^[a-z-]{1,40}$';
  update public.outreach_settings set hidden_demo_pills = v, updated_at = now() where id = 1;
  return v;
end;
$$;

revoke all on function public.admin_demo_pills_hidden() from public, anon;
revoke all on function public.admin_set_demo_pills_hidden(text[]) from public, anon;
grant execute on function public.admin_demo_pills_hidden() to authenticated;
grant execute on function public.admin_set_demo_pills_hidden(text[]) to authenticated;
