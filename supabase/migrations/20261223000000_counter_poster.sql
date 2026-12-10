-- The counter poster's four colours (Business page > QR code): background,
-- circle, square and text, as {"bg","circle","square","text"} hex strings.
-- Null: the Stampfix defaults. The owner saves it with a normal campaigns
-- update (owner-only RLS, like poster_color); the app ignores anything that
-- isn't a #RRGGBB colour.
--
-- The app reads this column on its own (not in CAMPAIGN_PUBLIC_COLS), so it
-- keeps working before this runs; saving the colours needs it.

alter table public.campaigns add column if not exists counter_poster jsonb;

alter table public.campaigns drop constraint if exists campaigns_counter_poster_object;
alter table public.campaigns add constraint campaigns_counter_poster_object
  check (counter_poster is null or jsonb_typeof(counter_poster) = 'object');

-- Column grant (see 20261004000100_private_campaign_fields_part2.sql).
grant select (counter_poster) on public.campaigns to anon, authenticated;
