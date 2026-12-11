-- Shoppable stories: a shop links dishes from its menu to a story. Guests
-- watching the story see the dishes and add one to their order with a tap.
--
-- * business_page_story_items: which dishes go with which story (up to 5 each).
--   Deleting a story or a dish removes its links.
-- * my_page_story_items(campaign): the owner's links, for the dashboard.
-- * set_page_story_items(story, items[]): the owner saves a story's dishes.
-- * page_story_dishes(campaign): what guests see. Empty while ordering is off,
--   and only dishes that are available, on stories that are not hidden.
--
-- Safe to run more than once.

create table if not exists public.business_page_story_items (
  story_id   uuid not null references public.business_page_stories(id) on delete cascade,
  item_id    uuid not null references public.menu_items(id) on delete cascade,
  position   integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (story_id, item_id)
);
create index if not exists business_page_story_items_item_idx on public.business_page_story_items (item_id);
alter table public.business_page_story_items enable row level security;
revoke all on public.business_page_story_items from anon, authenticated;

-- The owner's links: { "<story id>": ["<item id>", ...], ... }
create or replace function public.my_page_story_items(p_campaign uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.campaigns c where c.id = p_campaign and c.merchant_id = auth.uid()) then
    raise exception 'not_owner' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_object_agg(x.story_id, x.items)
      from (select si.story_id, jsonb_agg(si.item_id order by si.position, si.created_at) as items
              from public.business_page_story_items si
              join public.business_page_stories s on s.id = si.story_id
             where s.campaign_id = p_campaign
             group by si.story_id) x), '{}'::jsonb);
end $$;

-- Save a story's dishes, in this order. Dishes from other shops are ignored.
create or replace function public.set_page_story_items(p_story uuid, p_items uuid[])
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_campaign uuid;
  v_items    jsonb;
begin
  select s.campaign_id into v_campaign
    from public.business_page_stories s
    join public.campaigns c on c.id = s.campaign_id
   where s.id = p_story and c.merchant_id = auth.uid();
  if v_campaign is null then raise exception 'not_owner' using errcode = '42501'; end if;
  if coalesce(cardinality(p_items), 0) > 5 then return jsonb_build_object('ok', false, 'error', 'too_many'); end if;

  delete from public.business_page_story_items where story_id = p_story;
  insert into public.business_page_story_items (story_id, item_id, position)
  select p_story, x.id, min(x.ord)::int - 1
    from unnest(coalesce(p_items, '{}'::uuid[])) with ordinality as x(id, ord)
    join public.menu_items i on i.id = x.id and i.campaign_id = v_campaign
   group by x.id;

  select coalesce(jsonb_agg(si.item_id order by si.position), '[]'::jsonb) into v_items
    from public.business_page_story_items si where si.story_id = p_story;
  return jsonb_build_object('ok', true, 'items', v_items);
end $$;

-- Guests: { "country": "DE", "stories": { "<story id>": [{ id, name, price }, ...] } }
create or replace function public.page_story_dishes(p_campaign uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if p_campaign is null or not public.ordering_open(p_campaign) then
    return jsonb_build_object('country', null, 'stories', '{}'::jsonb);
  end if;
  return jsonb_build_object(
    'country', (select m.country from public.campaigns c join public.merchants m on m.id = c.merchant_id where c.id = p_campaign),
    'stories', coalesce((
      select jsonb_object_agg(x.story_id, x.dishes)
        from (select si.story_id,
                     jsonb_agg(jsonb_build_object('id', i.id, 'name', i.name, 'price', i.price)
                               order by si.position, si.created_at) as dishes
                from public.business_page_story_items si
                join public.business_page_stories s on s.id = si.story_id
                join public.menu_items i on i.id = si.item_id
               where s.campaign_id = p_campaign and not s.hidden
                 and i.campaign_id = p_campaign and i.available
               group by si.story_id) x), '{}'::jsonb));
end $$;

revoke execute on function public.my_page_story_items(uuid) from public, anon;
revoke execute on function public.set_page_story_items(uuid, uuid[]) from public, anon;
revoke execute on function public.page_story_dishes(uuid) from public;
grant execute on function public.my_page_story_items(uuid) to authenticated;
grant execute on function public.set_page_story_items(uuid, uuid[]) to authenticated;
grant execute on function public.page_story_dishes(uuid) to anon, authenticated;
