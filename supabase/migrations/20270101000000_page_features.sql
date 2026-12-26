-- On/off switches for everything on the Business page, for the shop and, per
-- shop, for Stampfix (Admin > B2B Clients > a shop).
--   business_pages.features_off  what the shop switched off. Nothing is deleted:
--                                Wi-Fi details, links and stories stay saved.
--   shop_hidden_features         what Stampfix hid from this shop: gone from its
--                                page and its dashboard.
-- Everything starts on, so every page looks exactly as before.
-- Keys on the page: card, menu, orders, wifi, feedback, game, stories, review,
-- website, instagram. In the dashboard only: numbers, offers, deals, staff, locations.

alter table public.business_pages add column if not exists features_off text[] not null default '{}';

create table if not exists public.shop_hidden_features (
  merchant_id uuid primary key references public.merchants(id) on delete cascade,
  hidden      text[] not null default '{}',
  updated_at  timestamptz not null default now()
);
-- Only through the functions below.
alter table public.shop_hidden_features enable row level security;
revoke all on public.shop_hidden_features from anon, authenticated;

-- What guests of this shop don't get: switched off by the shop or hidden by Stampfix.
create or replace function public.shop_features_off(p_campaign uuid)
returns text[] language sql stable security definer set search_path = public as $$
  select coalesce((select bp.features_off from public.business_pages bp where bp.campaign_id = p_campaign), '{}'::text[])
      || coalesce((select h.hidden from public.campaigns c join public.shop_hidden_features h on h.merchant_id = c.merchant_id
                    where c.id = p_campaign), '{}'::text[]);
$$;
revoke execute on function public.shop_features_off(uuid) from public, anon, authenticated;

-- One feature, for the sign-up page and the check on new cards.
create or replace function public.shop_feature_on(p_campaign uuid, p_key text)
returns boolean language sql stable security definer set search_path = public as $$
  select not (p_key = any(public.shop_features_off(p_campaign)));
$$;
revoke execute on function public.shop_feature_on(uuid, text) from public;
grant execute on function public.shop_feature_on(uuid, text) to anon, authenticated;

-- ---- The shop's own switches -------------------------------------------------
-- menu, feedback and game keep the switch they already had.
create or replace function public.set_page_feature(p_campaign uuid, p_key text, p_on boolean)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare v public.business_pages%rowtype;
begin
  if not exists (select 1 from public.campaigns c where c.id = p_campaign and c.merchant_id = auth.uid()) then
    raise exception 'not_owner' using errcode = '42501';
  end if;
  if p_on is null or p_key is null or not (p_key = any(array['card', 'menu', 'orders', 'wifi', 'feedback', 'game', 'stories', 'review', 'website', 'instagram'])) then
    return jsonb_build_object('ok', false, 'error', 'bad_key');
  end if;
  if p_key = 'menu' then
    insert into public.ordering_settings (campaign_id, enabled) values (p_campaign, p_on)
    on conflict (campaign_id) do update set enabled = excluded.enabled, updated_at = now();
  end if;
  update public.business_pages
     set feedback_enabled = case when p_key = 'feedback' then p_on else feedback_enabled end,
         game_enabled = case when p_key = 'game' then p_on else game_enabled end,
         features_off = case when p_key in ('menu', 'feedback', 'game') then features_off
                             when p_on then array_remove(features_off, p_key)
                             else array_append(array_remove(features_off, p_key), p_key) end,
         updated_at = now()
   where campaign_id = p_campaign returning * into v;
  if not found then return jsonb_build_object('ok', false, 'error', 'no_page'); end if;
  return jsonb_build_object('ok', true, 'features_off', to_jsonb(v.features_off));
end $$;
revoke execute on function public.set_page_feature(uuid, text, boolean) from public, anon;
grant execute on function public.set_page_feature(uuid, text, boolean) to authenticated;

-- ---- Stampfix's switches for one shop ----------------------------------------
create or replace function public.admin_shop_features(p_merchant uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.can_view_admin() then raise exception 'Not authorised' using errcode = '42501'; end if;
  return (
    select jsonb_build_object(
      'hidden', to_jsonb(coalesce(h.hidden, '{}'::text[])),
      'shop_off', to_jsonb(coalesce(bp.features_off, '{}'::text[])
        || case when not coalesce(s.enabled, false) then array['menu', 'orders'] else '{}'::text[] end
        || case when bp.wifi_ssid is null then array['wifi'] else '{}'::text[] end
        || case when not coalesce(bp.feedback_enabled, true) then array['feedback'] else '{}'::text[] end
        || case when not coalesce(bp.game_enabled, true) then array['game'] else '{}'::text[] end))
      from public.merchants m
      left join public.shop_hidden_features h on h.merchant_id = m.id
      left join lateral (select c.id from public.campaigns c where c.merchant_id = m.id order by c.created_at limit 1) c on true
      left join public.business_pages bp on bp.campaign_id = c.id
      left join public.ordering_settings s on s.campaign_id = c.id
     where m.id = p_merchant);
end $$;
revoke execute on function public.admin_shop_features(uuid) from public, anon;
grant execute on function public.admin_shop_features(uuid) to authenticated;

create or replace function public.admin_set_shop_feature(p_merchant uuid, p_key text, p_on boolean)
returns text[] language plpgsql volatile security definer set search_path = public as $$
declare v text[]; v_name text;
begin
  if not (public.is_platform_admin() or public.is_stampfix_admin()) then raise exception 'Not authorised' using errcode = '42501'; end if;
  if p_on is null or p_key is null or not (p_key = any(array['card', 'menu', 'orders', 'wifi', 'feedback', 'game', 'stories', 'review', 'website', 'instagram',
                              'numbers', 'offers', 'deals', 'staff', 'locations'])) then
    raise exception 'Unknown feature';
  end if;
  select coalesce(c.business_name, m.email) into v_name
    from public.merchants m left join public.campaigns c on c.merchant_id = m.id where m.id = p_merchant limit 1;
  if not found then raise exception 'Shop not found'; end if;
  insert into public.shop_hidden_features (merchant_id, hidden)
  values (p_merchant, case when p_on then '{}'::text[] else array[p_key] end)
  on conflict (merchant_id) do update
     set hidden = case when p_on then array_remove(shop_hidden_features.hidden, p_key)
                       else array_append(array_remove(shop_hidden_features.hidden, p_key), p_key) end,
         updated_at = now()
  returning hidden into v;
  perform public.admin_audit(case when p_on then 'feature_shown' else 'feature_hidden' end, 'merchant', p_merchant::text, v_name,
                             jsonb_build_object('feature', p_key));
  return v;
end $$;
revoke execute on function public.admin_set_shop_feature(uuid, text, boolean) from public, anon;
grant execute on function public.admin_set_shop_feature(uuid, text, boolean) to authenticated;

-- ---- The menu and ordering are two switches now ------------------------------
-- Guests can read the menu.
create or replace function public.menu_open(p_campaign uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.campaigns c
      join public.merchants m on m.id = c.merchant_id
      join public.ordering_settings s on s.campaign_id = c.id
     where c.id = p_campaign
       and s.enabled
       and c.approval_status = 'approved'
       and coalesce(m.status, 'active') = 'active'
  ) and public.shop_feature_on(p_campaign, 'menu');
$$;
revoke execute on function public.menu_open(uuid) from public, anon, authenticated;

-- Guests can also order from it (checked again when an order is sent).
create or replace function public.ordering_open(p_campaign uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.menu_open(p_campaign) and public.shop_feature_on(p_campaign, 'orders');
$$;
revoke execute on function public.ordering_open(uuid) from public, anon, authenticated;

-- The menu: same as before, plus 'menu_only' (read it, order at the counter).
create or replace function public.public_menu(p_campaign uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v    jsonb;
  v_tz text;
  v_day date;
begin
  select case m.country when 'CA' then 'America/Toronto' else 'Europe/Berlin' end into v_tz
    from public.campaigns c join public.merchants m on m.id = c.merchant_id where c.id = p_campaign;
  v_day := (now() at time zone coalesce(v_tz, 'Europe/Berlin'))::date;

  select jsonb_build_object(
           'business_name', c.business_name,
           'logo_image', c.logo_image,
           'custom_icon', c.custom_icon,
           'primary_color', c.primary_color,
           'card_color', c.card_color,
           'country', m.country,
           'open', public.ordering_open(c.id),
           'menu_only', public.menu_open(c.id) and not public.ordering_open(c.id),
           'note', s.note,
           'categories', coalesce((
             select jsonb_agg(jsonb_build_object('id', mc.id, 'name', mc.name) order by mc.position, mc.created_at)
               from public.menu_categories mc where mc.campaign_id = c.id), '[]'::jsonb),
           'items', coalesce((
             select jsonb_agg(jsonb_build_object('id', i.id, 'category_id', i.category_id, 'name', i.name,
                                                 'description', i.description, 'price', i.price,
                                                 'diet', i.diet, 'spice', i.spice,
                                                 'labels', to_jsonb(i.labels), 'allergens', to_jsonb(i.allergens))
                              order by i.position, i.created_at)
               from public.menu_items i where i.campaign_id = c.id and i.available), '[]'::jsonb),
           'coupons_on', exists (select 1 from public.coupons k where k.campaign_id = c.id and k.active),
           'coupons', coalesce((
             select jsonb_agg(jsonb_build_object('code', k.code, 'title', k.title, 'kind', k.kind, 'value', k.value,
                                                 'min_order', k.min_order, 'ends_on', k.ends_on)
                              order by k.created_at)
               from public.coupons k
              where k.campaign_id = c.id and k.active and k.show_on_menu
                and (k.starts_on is null or v_day >= k.starts_on)
                and (k.ends_on is null or v_day <= k.ends_on)
                and (k.max_uses is null or (select count(*) from public.orders o
                                             where o.coupon_id = k.id and o.status <> 'rejected') < k.max_uses)), '[]'::jsonb),
           -- The shop's Business page: its look (Pro, as on the page), its photos
           -- (every plan) and its address only while the page is on (when it's
           -- off, the page itself sends guests back to this menu).
           'page', (
             select jsonb_build_object(
                      'slug', case when bp.enabled then bp.slug end,
                      'look', case when m.plan = 'pro' then jsonb_build_object(
                                'accent_color', bp.accent_color, 'background', bp.background, 'heading_style', bp.heading_style) end,
                      'cover_path', bp.cover_path,
                      'avatar_path', bp.avatar_path)
               from public.business_pages bp where bp.campaign_id = c.id))
    into v
    from public.campaigns c
    join public.merchants m on m.id = c.merchant_id
    left join public.ordering_settings s on s.campaign_id = c.id
   where c.id = p_campaign;
  return v;  -- null when the shop doesn't exist
end $$;

-- ---- The page ------------------------------------------------------------------
-- The shop's own view: same as before, plus its switches.
CREATE OR REPLACE FUNCTION public.my_business_page(p_campaign uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v       public.business_pages%rowtype;
  v_name  text;
  v_stamp text;
begin
  select c.business_name, c.stamp_code into v_name, v_stamp
    from public.campaigns c where c.id = p_campaign and c.merchant_id = auth.uid();
  if not found then raise exception 'not_owner' using errcode = '42501'; end if;

  select * into v from public.business_pages where campaign_id = p_campaign;
  if not found then
    insert into public.business_pages (campaign_id, slug, counter_code)
    values (p_campaign,
            public.business_page_free_slug(public.business_page_slugify(v_name), p_campaign),
            public.business_page_new_code(v_stamp))
    on conflict (campaign_id) do nothing;
    select * into v from public.business_pages where campaign_id = p_campaign;
  end if;
  return jsonb_build_object('slug', v.slug, 'about', v.about, 'counter_code', v.counter_code,
    'accent_color', v.accent_color, 'background', v.background, 'heading_style', v.heading_style,
    'theme', v.theme, 'theme_colors', v.theme_colors,
    'wifi_ssid', v.wifi_ssid, 'wifi_password', v.wifi_password,
    'feedback_enabled', v.feedback_enabled, 'game_enabled', v.game_enabled, 'enabled', v.enabled,
    'cover_path', v.cover_path, 'avatar_path', v.avatar_path,
    'features_off', to_jsonb(v.features_off),
    'features_hidden', to_jsonb(coalesce((select h.hidden from public.shop_hidden_features h where h.merchant_id = auth.uid()), '{}'::text[])));
end $function$;

-- Guests: same as before, without anything that is switched off or hidden.
CREATE OR REPLACE FUNCTION public.business_page(p_slug text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_slug     text := lower(btrim(coalesce(p_slug, '')));
  v_campaign uuid;
  v_off      text[];
begin
  if length(v_slug) = 0 or length(v_slug) > 60 then return null; end if;
  select bp.campaign_id into v_campaign from public.business_pages bp where bp.slug = v_slug;
  if v_campaign is null then
    select a.campaign_id into v_campaign from public.business_page_aliases a where a.slug = v_slug;
  end if;
  if v_campaign is null then return null; end if;

  v_off := public.shop_features_off(v_campaign);

  return (
    select jsonb_build_object(
      'campaign_id',     c.id,
      'merchant_id',     c.merchant_id,
      'slug',            bp.slug,
      'business_name',   c.business_name,
      'offer_title',     c.offer_title,
      'max_stamps',      c.max_stamps,
      'logo_image',      c.logo_image,
      'logo_mode',       c.logo_mode,
      'custom_icon',     c.custom_icon,
      'primary_color',   c.primary_color,
      'card_color',      c.card_color,
      'card_text_color', c.card_text_color,
      'about',           bp.about,
      'links',           coalesce(c.social_links, '{}'::jsonb)
                           - (case when 'review' = any(v_off) then array['googleReview'] else '{}'::text[] end)
                           - (case when 'website' = any(v_off) then array['website', 'order', 'delivery'] else '{}'::text[] end)
                           - (case when 'instagram' = any(v_off) then array['instagram', 'facebook', 'tiktok', 'linkedin'] else '{}'::text[] end),
      'approved',        c.approval_status = 'approved',
      'available',       coalesce(m.status, 'active') = 'active',
      'self_serve',      coalesce(c.stamping_mode, 'scanner') = 'self_serve',
      'ordering_open',   public.ordering_open(c.id),
      'menu_open',       public.menu_open(c.id),
      'card_on',         not ('card' = any(v_off)),
      'locations',       coalesce((
        select jsonb_agg(jsonb_build_object('id', l.id, 'name', l.name) order by l.created_at, l.id)
          from public.locations l
         where l.campaign_id = c.id and not coalesce(l.archived, false)), '[]'::jsonb),
      -- Pro: the shop's look and its stories. Default look, no stories otherwise.
      'look',            case when m.plan = 'pro' then jsonb_build_object(
                           'accent_color', bp.accent_color, 'background', bp.background, 'heading_style', bp.heading_style,
                           'theme', bp.theme, 'theme_colors', bp.theme_colors) end,
      'stories',         case when m.plan = 'pro' and not ('stories' = any(v_off)) then coalesce((
        select jsonb_agg(jsonb_build_object('id', s.id, 'kind', s.kind, 'media_path', s.media_path,
                                            'poster_path', s.poster_path, 'label', s.label, 'duration_ms', s.duration_ms,
                                            'has_sound', s.has_sound)
                         order by s.position, s.created_at)
          from public.business_page_stories s
         where s.campaign_id = c.id and not s.hidden), '[]'::jsonb) else '[]'::jsonb end,
      'wifi',            case when bp.wifi_ssid is not null and not ('wifi' = any(v_off)) then jsonb_build_object(
                           'ssid', bp.wifi_ssid, 'password', bp.wifi_password) end,
      -- Off: the app sends guests straight to sign-up (or ordering at a table).
      'enabled',         bp.enabled,
      'feedback_on',     bp.feedback_enabled and not ('feedback' = any(v_off)),
      'game_on',         bp.game_enabled and not ('game' = any(v_off)),
      -- Every plan: the header and profile photos.
      'cover_path',      bp.cover_path,
      'avatar_path',     bp.avatar_path)
      from public.campaigns c
      join public.merchants m on m.id = c.merchant_id
      join public.business_pages bp on bp.campaign_id = c.id
     where c.id = v_campaign);
end $function$;

-- ---- New cards -------------------------------------------------------------------
-- Same as before, plus the stamp card switch.
create or replace function public.cards_customer_insert_guard()
returns trigger
language plpgsql
set search_path to 'public'
as $function$
declare
  v_camp record;
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;
  select c.merchant_id, c.approval_status, c.offer_title, c.max_stamps, c.custom_icon
    into v_camp
    from public.campaigns c where c.id = new.campaign_id;
  if not found then
    raise exception 'This loyalty program is no longer available.' using errcode = 'P0001';
  end if;
  -- The shop's owner (adding a customer by hand) and platform admins keep
  -- full control over the new card.
  if v_camp.merchant_id = auth.uid() or public.is_platform_admin() then
    return new;
  end if;

  if coalesce(v_camp.approval_status, 'approved') <> 'approved' then
    raise exception 'This loyalty program isn''t open for sign-ups yet.' using errcode = 'P0001';
  end if;
  -- A blocked or deleted shop takes no new customers.
  if not public.merchant_takes_signups(v_camp.merchant_id) then
    raise exception 'This loyalty program is no longer available.' using errcode = 'P0001';
  end if;

  -- The shop turned its stamp card off: no new cards. Everyone who has one keeps it.
  if not public.shop_feature_on(new.campaign_id, 'card') then
    raise exception 'This shop isn''t giving out new stamp cards right now.' using errcode = 'P0001';
  end if;

  -- A customer's own new card always starts clean.
  new.customer_id := auth.uid();
  new.email := lower(coalesce(auth.email(), new.email));
  new.current_stamps := 0;
  new.rewards_redeemed := 0;
  new.status := 'ACTIVE';
  new.joined_at := now();
  new.deletion_requested_at := null;
  new.offer_title_snapshot := v_camp.offer_title;
  new.max_stamps_snapshot := v_camp.max_stamps;
  new.custom_icon_snapshot := v_camp.custom_icon;
  new.customer_code := null;        -- assigned by assign_customer_code_trigger
  new.recovery_code_hash := null;   -- set by trg_set_card_recovery
  new.apple_auth_token := null;
  new.passkit_last_updated := now();
  new.wallet_message := null;
  new.wallet_message_at := null;
  new.wallet_message_until := null;
  new.unsubscribe_token := gen_random_uuid();
  new.marketing_opt_out_at := null;
  if new.joined_at_location_id is not null and not exists (
    select 1 from public.locations l where l.id = new.joined_at_location_id and l.campaign_id = new.campaign_id
  ) then
    new.joined_at_location_id := null;
  end if;
  return new;
end $function$;

notify pgrst, 'reload schema';
