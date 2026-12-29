-- Email the founder the moment a new business signs up or a new customer
-- joins a shop. The signup-alert edge function writes and sends the email;
-- deploy it first. Uses the digest's Vault secrets (project_url, admin_digest_secret).

insert into public.admin_settings (key, value)
values ('signup_alerts', jsonb_build_object('recipients', jsonb_build_array('abyshece@gmail.com')))
on conflict (key) do nothing;

-- Trigger argument: 'merchant' or 'card'. Never blocks a sign-up: any problem is only logged.
create or replace function public.signup_alert_send()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_url    text;
  v_secret text;
begin
  begin
    select decrypted_secret into v_url from vault.decrypted_secrets where name = 'project_url';
    select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'admin_digest_secret';
    if v_url is not null and v_secret is not null then
      perform net.http_post(
        url     := v_url || '/functions/v1/signup-alert',
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-digest-secret', v_secret),
        body    := jsonb_build_object('kind', tg_argv[0], 'id', new.id),
        timeout_milliseconds := 15000);
    end if;
  exception when others then
    raise warning 'signup_alert_send: % - %', sqlstate, sqlerrm;
  end;
  return new;
end $$;
revoke execute on function public.signup_alert_send() from public, anon, authenticated;

drop trigger if exists zz_signup_alert on public.merchants;
create trigger zz_signup_alert after insert on public.merchants
  for each row execute function public.signup_alert_send('merchant');

drop trigger if exists zz_signup_alert on public.cards;
create trigger zz_signup_alert after insert on public.cards
  for each row execute function public.signup_alert_send('card');
