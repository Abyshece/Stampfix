-- =====================================================================
-- The menu becomes part of the Business page.
--
--  1. Menu items get small details guests see on the menu: diet
--     (vegetarian, vegan or non-veg), spice level (0 to 3), labels
--     (popular, new, gluten-free, halal) and the 14 EU allergens.
--  2. public_menu() also sends the shop's Business page look (Pro only,
--     the same rule as business_page()), its header and profile photos
--     (every plan) and, when the page is on, its address. The menu then
--     looks like the page and can link back to it.
--
-- Additive only: the new columns have defaults, and public_menu() keeps
-- every key it had. Safe to run more than once.
-- =====================================================================

-- ---- Item details ------------------------------------------------------------
alter table public.menu_items add column if not exists diet text;
alter table public.menu_items add column if not exists spice smallint not null default 0;
alter table public.menu_items add column if not exists labels text[] not null default '{}';
alter table public.menu_items add column if not exists allergens text[] not null default '{}';

alter table public.menu_items drop constraint if exists menu_items_diet_check;
alter table public.menu_items add constraint menu_items_diet_check
  check (diet is null or diet in ('veg', 'vegan', 'nonveg'));
alter table public.menu_items drop constraint if exists menu_items_spice_check;
alter table public.menu_items add constraint menu_items_spice_check
  check (spice between 0 and 3);
alter table public.menu_items drop constraint if exists menu_items_labels_check;
alter table public.menu_items add constraint menu_items_labels_check
  check (labels <@ array['popular', 'new', 'gluten_free', 'halal']::text[]);
alter table public.menu_items drop constraint if exists menu_items_allergens_check;
alter table public.menu_items add constraint menu_items_allergens_check
  check (allergens <@ array['gluten', 'crustaceans', 'eggs', 'fish', 'peanuts', 'soy', 'milk', 'nuts',
                            'celery', 'mustard', 'sesame', 'sulphites', 'lupin', 'molluscs']::text[]);

-- ---- Guest: the menu, now in the page's look and with item details ----------------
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
