-- =====================================================================
-- Suggestion box: "Give feedback" on the Business page becomes a suggestion
-- box. Stars are optional now, and a guest can add one photo.
--
-- The photo (a small JPEG made in the guest's browser, no location data) is
-- kept with the message, so only the shop's owner can get it and it goes when
-- the message or the shop is deleted. A shop keeps up to 100 photos; after
-- that the message still arrives, without its photo.
--
-- Older versions of the site keep working with the new functions.
-- Safe to run more than once. Run it BEFORE the new site goes live.
-- =====================================================================

alter table public.business_page_feedback alter column rating drop not null;
alter table public.business_page_feedback add column if not exists photo bytea
  check (photo is null or octet_length(photo) <= 307200);

drop function if exists public.submit_page_feedback(uuid, integer, text, uuid, text, text);
create or replace function public.submit_page_feedback(p_campaign uuid, p_rating integer, p_message text,
                                                       p_location uuid default null, p_table text default null,
                                                       p_device text default null, p_photo text default null)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_msg   text := nullif(btrim(coalesce(p_message, '')), '');
  v_table text := nullif(left(btrim(coalesce(p_table, '')), 40), '');
  v_dev   text := nullif(left(btrim(coalesce(p_device, '')), 64), '');
  v_loc   uuid;
  v_photo bytea;
begin
  if p_rating is not null and p_rating not between 1 and 5 then return jsonb_build_object('ok', false, 'error', 'bad_rating'); end if;
  if v_msg is not null and length(v_msg) > 500 then return jsonb_build_object('ok', false, 'error', 'too_long'); end if;
  if p_photo is not null then
    if length(p_photo) > 420000 then return jsonb_build_object('ok', false, 'error', 'bad_photo'); end if;
    begin
      v_photo := decode(p_photo, 'base64');
    exception when others then
      return jsonb_build_object('ok', false, 'error', 'bad_photo');
    end;
    -- Only real JPEGs, up to 300 KB.
    if octet_length(v_photo) > 307200 or substring(v_photo from 1 for 3) is distinct from '\xffd8ff'::bytea then
      return jsonb_build_object('ok', false, 'error', 'bad_photo');
    end if;
  end if;
  if p_rating is null and v_msg is null and v_photo is null then return jsonb_build_object('ok', false, 'error', 'empty'); end if;
  if not exists (
    select 1 from public.business_pages bp
      join public.campaigns c on c.id = bp.campaign_id
      join public.merchants m on m.id = c.merchant_id
     where bp.campaign_id = p_campaign and bp.enabled and bp.feedback_enabled
       and c.approval_status = 'approved' and coalesce(m.status, 'active') = 'active') then
    return jsonb_build_object('ok', false, 'error', 'off');
  end if;

  perform pg_advisory_xact_lock(hashtext('page_feedback:' || p_campaign::text));
  if (select count(*) from public.business_page_feedback f
       where f.campaign_id = p_campaign and f.created_at > now() - interval '1 hour') >= 30 then
    return jsonb_build_object('ok', false, 'error', 'too_many');
  end if;
  if v_photo is not null and (select count(*) from public.business_page_feedback f
                               where f.campaign_id = p_campaign and f.photo is not null) >= 100 then
    if p_rating is null and v_msg is null then return jsonb_build_object('ok', false, 'error', 'photos_full'); end if;
    v_photo := null;
  end if;
  if not public.rate_limit_hit('page_feedback', p_campaign::text || ':' || coalesce(auth.uid()::text, v_dev, 'anon'), 3, 86400, 86400) then
    return jsonb_build_object('ok', false, 'error', 'too_many');
  end if;

  select l.id into v_loc from public.locations l where l.id = p_location and l.campaign_id = p_campaign;
  insert into public.business_page_feedback (campaign_id, location_id, table_label, rating, message, photo)
  values (p_campaign, v_loc, v_table, p_rating, v_msg, v_photo);
  return jsonb_build_object('ok', true, 'photo_saved', v_photo is not null);
end $$;

-- The shop's messages, newest first (the owner only). Photos are fetched one by one.
create or replace function public.my_page_feedback(p_campaign uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.campaigns c where c.id = p_campaign and c.merchant_id = auth.uid()) then
    raise exception 'not_owner' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(r order by r.created_at desc) from (
      select f.id, f.rating, f.message, f.table_label, f.created_at, f.read_at, l.name as location_name,
             f.photo is not null as has_photo
        from public.business_page_feedback f
        left join public.locations l on l.id = f.location_id
       where f.campaign_id = p_campaign
       order by f.created_at desc
       limit 300) r), '[]'::jsonb);
end $$;

-- One message's photo as base64 (the owner only); null when there is none.
create or replace function public.my_page_feedback_photo(p_id uuid)
returns text language sql stable security definer set search_path = public as $$
  select translate(encode(f.photo, 'base64'), E'\n', '')
    from public.business_page_feedback f
    join public.campaigns c on c.id = f.campaign_id
   where f.id = p_id and c.merchant_id = auth.uid();
$$;

revoke execute on function public.submit_page_feedback(uuid, integer, text, uuid, text, text, text) from public;
revoke execute on function public.my_page_feedback(uuid) from public, anon;
revoke execute on function public.my_page_feedback_photo(uuid) from public, anon;
grant execute on function public.submit_page_feedback(uuid, integer, text, uuid, text, text, text) to anon, authenticated;
grant execute on function public.my_page_feedback(uuid) to authenticated;
grant execute on function public.my_page_feedback_photo(uuid) to authenticated;

notify pgrst, 'reload schema';
