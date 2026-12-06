-- =====================================================================
-- Business page looks (Pro): 24 ready-made looks a shop can pick for
-- its page. Each look has its own colours and fonts; the logo, name,
-- photos, buttons and links stay the same. No look (null) is the
-- classic page, exactly as today.
--
-- business_pages.theme: the look's name, or null.
-- save_page_theme(): owner and Pro only, like save_page_look().
-- my_business_page(): also returns the look's name.
-- business_page(): the Pro 'look' object also has the look's name.
--                  Everything else is unchanged.
--
-- Safe to run more than once.
-- =====================================================================

alter table public.business_pages add column if not exists theme text;

alter table public.business_pages drop constraint if exists business_pages_theme_check;
alter table public.business_pages add constraint business_pages_theme_check check (theme is null or theme in (
    'bold', 'typewriter', 'photo', 'night', 'candy', 'deep', 'sticker', 'gingham', 'editorial',
    'playful', 'grid', 'duotone', 'neon', 'aura', 'scrapbook', 'colourblock', 'luxe', 'retro',
    'receipt', 'postcard', 'arcade', 'chalkboard', 'comic', 'y2k'));

-- ---------------------------------------------------------------------
-- Save the look (null: back to the classic page).
-- ---------------------------------------------------------------------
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
  if p_theme is not null and p_theme not in (
    'bold', 'typewriter', 'photo', 'night', 'candy', 'deep', 'sticker', 'gingham', 'editorial',
    'playful', 'grid', 'duotone', 'neon', 'aura', 'scrapbook', 'colourblock', 'luxe', 'retro',
    'receipt', 'postcard', 'arcade', 'chalkboard', 'comic', 'y2k') then
    return jsonb_build_object('ok', false, 'error', 'bad_theme');
  end if;
  update public.business_pages set theme = p_theme, updated_at = now()
   where campaign_id = p_campaign returning * into v;
  if not found then return jsonb_build_object('ok', false, 'error', 'no_page'); end if;
  return jsonb_build_object('ok', true, 'theme', v.theme);
end $function$;

revoke execute on function public.save_page_theme(uuid, text) from public, anon;
grant execute on function public.save_page_theme(uuid, text) to authenticated;

-- ---------------------------------------------------------------------
-- The shop's own view: same as before, plus 'theme'.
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
    'theme', v.theme,
    'wifi_ssid', v.wifi_ssid, 'wifi_password', v.wifi_password,
    'feedback_enabled', v.feedback_enabled, 'game_enabled', v.game_enabled, 'enabled', v.enabled,
    'cover_path', v.cover_path, 'avatar_path', v.avatar_path);
end $function$;

-- ---------------------------------------------------------------------
-- The public page: same as before, plus 'theme' in the Pro look.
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
                           'theme', bp.theme) end,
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
