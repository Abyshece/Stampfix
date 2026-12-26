-- "Your card is in your wallet" popup: lets a signed-in customer's page ask
-- whether an iPhone has registered their own card (Apple Wallet does this the
-- moment the card is added). Anyone else's card always answers false.
--
-- Safe to run more than once.

create or replace function public.my_card_in_apple_wallet(p_card uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
      from public.cards c
      join public.apple_wallet_registrations r on r.serial_number = c.id::text
     where c.id = p_card and c.customer_id = auth.uid()
  );
$$;

revoke all on function public.my_card_in_apple_wallet(uuid) from public, anon;
grant execute on function public.my_card_in_apple_wallet(uuid) to authenticated;
