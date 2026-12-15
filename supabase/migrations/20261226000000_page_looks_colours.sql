-- =====================================================================
-- Business page looks, round two (Pro):
--   * 50 new looks, five for each kind of shop (cafés, bakeries, ...).
--   * The Y2K look is retired: pages that used it move to 'jelly'.
--   * The shop can change every colour of its look. The colours are
--     saved in business_pages.theme_colors, e.g. {"bg":"#FFF3E4","btn":"#FFD447"}
--     (keys: bg, text, name, hl, card, cardtext, btn, btntext, s1, s2, s3).
--     No key = the look's own colour.
--
-- page_theme_ids(): the list of looks, used by the check and the save.
-- save_page_theme(uuid, text, jsonb): look + colours (owner, Pro only).
-- save_page_theme(uuid, text): still works for the old app; it clears
--                              the colours when the look changes.
-- my_business_page(), business_page(): also return 'theme_colors'.
--
-- Safe to run more than once.
-- =====================================================================

create or replace function public.page_theme_ids()
 returns text[]
 language sql
 immutable
as $$
  select array[
    'bold', 'typewriter', 'photo', 'night', 'candy', 'deep', 'sticker', 'gingham', 'editorial', 'playful',
    'grid', 'duotone', 'neon', 'aura', 'scrapbook', 'colourblock', 'luxe', 'retro', 'receipt', 'postcard',
    'arcade', 'chalkboard', 'comic', 'crema', 'matcha', 'riso', 'morningpost', 'azulejo', 'floursack',
    'patisserie', 'sourdough', 'cakebox', 'heritage', 'napoli', 'pizzabox', 'amalfi', 'slice', 'dolcevita',
    'bistro', 'tasting', 'izakaya', 'tavern', 'greenhouse', 'diner', 'streetfood', 'menuboard', 'drivein',
    'hotsauce', 'gelato', 'sprinkles', 'drip', 'softserve', 'digicute', 'herbarium', 'hyperbloom', 'wildflower',
    'stems', 'gardenparty', 'chrome', 'barberpole', 'salon', 'concrete', 'groovy', 'jelly', 'frenchtip',
    'cateye', 'swatches', 'coquette', 'bathtime', 'pawprint', 'varsity', 'fetch', 'doodle'
  ]::text[]
$$;

alter table public.business_pages add column if not exists theme_colors jsonb;

update public.business_pages set theme = 'jelly' where theme = 'y2k';

alter table public.business_pages drop constraint if exists business_pages_theme_check;
alter table public.business_pages add constraint business_pages_theme_check
  check (theme is null or theme = any(public.page_theme_ids()));

alter table public.business_pages drop constraint if exists business_pages_theme_colors_check;
alter table public.business_pages add constraint business_pages_theme_colors_check
  check (theme_colors is null or jsonb_typeof(theme_colors) = 'object');

-- ---------------------------------------------------------------------
-- Save the look and its colours (null look: back to the classic page,
-- which has no colours of this kind).
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.save_page_theme(p_campaign uuid, p_theme text, p_colors jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v public.business_pages%rowtype;
  k text;
  x jsonb;
begin
  if not exists (select 1 from public.campaigns c where c.id = p_campaign and c.merchant_id = auth.uid()) then
    raise exception 'not_owner' using errcode = '42501';
  end if;
  if not public.page_story_owner_pro(p_campaign) then return jsonb_build_object('ok', false, 'error', 'pro_only'); end if;
  if p_theme is not null and not (p_theme = any(public.page_theme_ids())) then
    return jsonb_build_object('ok', false, 'error', 'bad_theme');
  end if;
  if p_colors is not null and jsonb_typeof(p_colors) = 'null' then p_colors := null; end if;
  if p_colors is not null then
    if jsonb_typeof(p_colors) <> 'object' then return jsonb_build_object('ok', false, 'error', 'bad_colour'); end if;
    for k, x in select * from jsonb_each(p_colors) loop
      if k not in ('bg', 'text', 'name', 'hl', 'card', 'cardtext', 'btn', 'btntext', 's1', 's2', 's3')
         or jsonb_typeof(x) <> 'string' or (x #>> '{}') !~ '^#[0-9A-Fa-f]{6}$' then
        return jsonb_build_object('ok', false, 'error', 'bad_colour');
      end if;
    end loop;
    if p_colors = '{}'::jsonb then p_colors := null; end if;
  end if;
  update public.business_pages
     set theme = p_theme, theme_colors = case when p_theme is null then null else p_colors end, updated_at = now()
   where campaign_id = p_campaign returning * into v;
  if not found then return jsonb_build_object('ok', false, 'error', 'no_page'); end if;
  return jsonb_build_object('ok', true, 'theme', v.theme, 'theme_colors', v.theme_colors);
end $function$;

revoke execute on function public.save_page_theme(uuid, text, jsonb) from public, anon;
grant execute on function public.save_page_theme(uuid, text, jsonb) to authenticated;

-- The old two-argument save (the app before this change): same as before,
-- with the new list; a new look starts with its own colours.
CREATE OR REPLACE FUNCTION public.save_page_theme(p_campaign uuid, p_theme text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v public.business_pages%rowtype;
begin
  if not exists (select 1 from public.campaigns c where c.id = p_campaign and c.merchant_id = auth.uid()) then
    raise exception 'not_owner' using errcode = '42501';
  end if;
  if not public.page_story_owner_pro(p_campaign) then return jsonb_build_object('ok', false, 'error', 'pro_only'); end if;
  if p_theme is not null and not (p_theme = any(public.page_theme_ids())) then
    return jsonb_build_object('ok', false, 'error', 'bad_theme');
  end if;
  update public.business_pages
     set theme_colors = case when theme is distinct from p_theme then null else theme_colors end,
         theme = p_theme, updated_at = now()
   where campaign_id = p_campaign returning * into v;
  if not found then return jsonb_build_object('ok', false, 'error', 'no_page'); end if;
  return jsonb_build_object('ok', true, 'theme', v.theme);
end $function$;

-- ---------------------------------------------------------------------
-- The shop's own view: same as before, plus 'theme_colors'.
-- ---------------------------------------------------------------------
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
    'cover_path', v.cover_path, 'avatar_path', v.avatar_path);
end $function$;

-- ---------------------------------------------------------------------
-- The public page: same as before, plus 'theme_colors' in the Pro look.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.business_page(p_slug text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_slug     text := lower(btrim(coalesce(p_slug, '')));
  v_campaign uuid;
begin
  if length(v_slug) = 0 or length(v_slug) > 60 then return null; end if;
  select bp.campaign_id into v_campaign from public.business_pages bp where bp.slug = v_slug;
  if v_campaign is null then
    select a.campaign_id into v_campaign from public.business_page_aliases a where a.slug = v_slug;
  end if;
  if v_campaign is null then return null; end if;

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
      'links',           coalesce(c.social_links, '{}'::jsonb),
      'approved',        c.approval_status = 'approved',
      'available',       coalesce(m.status, 'active') = 'active',
      'self_serve',      coalesce(c.stamping_mode, 'scanner') = 'self_serve',
      'ordering_open',   public.ordering_open(c.id),
      'locations',       coalesce((
        select jsonb_agg(jsonb_build_object('id', l.id, 'name', l.name) order by l.created_at, l.id)
          from public.locations l
         where l.campaign_id = c.id and not coalesce(l.archived, false)), '[]'::jsonb),
      -- Pro: the shop's look and its stories. Default look, no stories otherwise.
      'look',            case when m.plan = 'pro' then jsonb_build_object(
                           'accent_color', bp.accent_color, 'background', bp.background, 'heading_style', bp.heading_style,
                           'theme', bp.theme, 'theme_colors', bp.theme_colors) end,
      'stories',         case when m.plan = 'pro' then coalesce((
        select jsonb_agg(jsonb_build_object('id', s.id, 'kind', s.kind, 'media_path', s.media_path,
                                            'poster_path', s.poster_path, 'label', s.label, 'duration_ms', s.duration_ms,
                                            'has_sound', s.has_sound)
                         order by s.position, s.created_at)
          from public.business_page_stories s
         where s.campaign_id = c.id and not s.hidden), '[]'::jsonb) else '[]'::jsonb end,
      'wifi',            case when bp.wifi_ssid is not null then jsonb_build_object(
                           'ssid', bp.wifi_ssid, 'password', bp.wifi_password) end,
      -- Off: the app sends guests straight to sign-up (or ordering at a table).
      'enabled',         bp.enabled,
      'feedback_on',     bp.feedback_enabled,
      'game_on',         bp.game_enabled,
      -- Every plan: the header and profile photos.
      'cover_path',      bp.cover_path,
      'avatar_path',     bp.avatar_path)
      from public.campaigns c
      join public.merchants m on m.id = c.merchant_id
      join public.business_pages bp on bp.campaign_id = c.id
     where c.id = v_campaign);
end $function$;
