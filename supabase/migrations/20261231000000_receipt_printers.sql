-- =====================================================================
-- Receipt printers: table orders print by themselves.
--
-- Star (CloudPRNT) and Epson (Server Direct Print) printers ask a web address
-- for work every few seconds. Each printer gets its own secret link,
-- https://stampfix.app/print/<token>, answered by api/print.ts through
-- printer_next() and printer_done() below. A new order queues one job for
-- every printer of the shop (or of the order's branch).
--
-- Safe to run more than once.
-- =====================================================================

create table if not exists public.receipt_printers (
  id           uuid primary key default gen_random_uuid(),
  campaign_id  uuid not null references public.campaigns(id) on delete cascade,
  -- Only this branch's orders; null prints every order.
  location_id  uuid references public.locations(id) on delete set null,
  brand        text not null check (brand in ('star', 'epson')),
  -- Whoever has the token can read the shop's new orders, so only the owner sees it.
  token        text not null unique default left(replace(gen_random_uuid()::text, '-', ''), 24),
  paper        smallint not null default 80 check (paper in (58, 80)),
  lang         text not null default 'en' check (lang in ('en', 'de')),
  tz           text not null default 'Europe/Berlin' check (length(tz) <= 60),
  show_prices  boolean not null default true,
  copies       smallint not null default 1 check (copies between 1 and 3),
  created_at   timestamptz not null default now(),
  -- Written by the printer's own requests.
  last_seen_at timestamptz,
  state        text not null default 'ok' check (state in ('ok', 'paper', 'cover', 'error'))
);
create index if not exists receipt_printers_campaign_idx on public.receipt_printers (campaign_id);

create table if not exists public.print_jobs (
  -- A short number: Epson allows only short job ids.
  id         bigint generated always as identity primary key,
  printer_id uuid not null references public.receipt_printers(id) on delete cascade,
  -- null: a test slip.
  order_id   uuid references public.orders(id) on delete cascade,
  created_at timestamptz not null default now(),
  sent_at    timestamptz,
  attempts   smallint not null default 0,
  printed_at timestamptz,
  failed_at  timestamptz
);
create index if not exists print_jobs_open_idx on public.print_jobs (printer_id, id) where printed_at is null and failed_at is null;
create index if not exists print_jobs_age_idx on public.print_jobs (printer_id, created_at);

-- ---- The shop owner manages printers; jobs are internal ------------------
alter table public.receipt_printers enable row level security;
alter table public.print_jobs enable row level security;

drop policy if exists "receipt_printers owner" on public.receipt_printers;
create policy "receipt_printers owner" on public.receipt_printers for all
  using (exists (select 1 from public.campaigns c where c.id = campaign_id and c.merchant_id = auth.uid()))
  with check (exists (select 1 from public.campaigns c where c.id = campaign_id and c.merchant_id = auth.uid())
              and (location_id is null or exists (select 1 from public.locations l
                                                   where l.id = location_id and l.campaign_id = receipt_printers.campaign_id)));

revoke all on public.receipt_printers, public.print_jobs from anon, authenticated;
grant select, delete on public.receipt_printers to authenticated;
grant insert (campaign_id, location_id, brand, paper, lang, tz, show_prices, copies) on public.receipt_printers to authenticated;
grant update (location_id, paper, lang, show_prices, copies) on public.receipt_printers to authenticated;

-- ---- A new order queues its slips ------------------------------------------
create or replace function public.queue_order_slips()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.print_jobs (printer_id, order_id)
  select p.id, new.id from public.receipt_printers p
   where p.campaign_id = new.campaign_id
     and p.last_seen_at is not null
     -- An order without a branch prints everywhere rather than nowhere.
     and (p.location_id is null or new.location_id is null or p.location_id = new.location_id);
  return new;
exception when others then
  -- A printing problem must never stop a guest's order.
  raise warning 'queue_order_slips: %', sqlerrm;
  return new;
end $$;
revoke execute on function public.queue_order_slips() from public, anon, authenticated;
drop trigger if exists orders_queue_slips on public.orders;
create trigger orders_queue_slips after insert on public.orders
  for each row execute function public.queue_order_slips();

-- ---- Printer: anything to print? -------------------------------------------
-- p_take: the slip is being handed over now (Star asks first, then fetches).
-- p_job:  the job a Star printer names when it fetches.
-- p_state: what the printer says about itself, null when it doesn't.
-- Returns null for an unknown link, else {"brand": ..., "job": {...} | null}.
create or replace function public.printer_next(p_token text, p_take boolean default false,
                                               p_job bigint default null, p_state text default null)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  v_p   public.receipt_printers;
  v_job public.print_jobs;
  v     jsonb;
begin
  select * into v_p from public.receipt_printers where token = p_token;
  if not found then return null; end if;

  -- First contact: the link works, so print a test slip.
  if v_p.last_seen_at is null then
    update public.receipt_printers set last_seen_at = now() where id = v_p.id and last_seen_at is null;
    if found then insert into public.print_jobs (printer_id) values (v_p.id); end if;
  end if;
  -- Printers ask every few seconds; one write every 20 s is enough.
  if v_p.last_seen_at < now() - interval '20 seconds' or (p_state is not null and p_state <> v_p.state) then
    update public.receipt_printers set last_seen_at = now(), state = coalesce(p_state, state) where id = v_p.id;
  end if;

  -- The oldest slip still to print. One that was handed over but never
  -- confirmed is offered again after a minute, three times at most. Slips older
  -- than 2 hours stay unprinted: a printer switched on in the morning must not
  -- print last night's orders.
  select j.* into v_job
    from public.print_jobs j left join public.orders o on o.id = j.order_id
   where j.printer_id = v_p.id and j.printed_at is null and j.failed_at is null
     and j.created_at > now() - interval '2 hours'
     and (o.id is null or o.status <> 'rejected')
     and (case when p_job is not null then j.id = p_job
               else j.attempts < 3 and (j.sent_at is null or j.sent_at < now() - interval '1 minute') end)
   order by j.id limit 1
     for update of j;
  if not found then return jsonb_build_object('brand', v_p.brand, 'job', null); end if;

  if p_take then
    update public.print_jobs
       set attempts = attempts + case when sent_at is null or sent_at < now() - interval '1 minute' then 1 else 0 end,
           sent_at = now()
     where id = v_job.id;
  end if;

  select jsonb_build_object(
           'id', v_job.id, 'paper', v_p.paper, 'lang', v_p.lang, 'tz', v_p.tz,
           'show_prices', v_p.show_prices, 'copies', v_p.copies,
           'business_name', c.business_name, 'country', m.country, 'created_at', coalesce(o.created_at, v_job.created_at),
           'order', case when o.id is null then null else jsonb_build_object(
             'number', o.order_number, 'table', o.table_label, 'name', o.customer_name, 'note', o.note,
             'total', o.total, 'discount', o.discount, 'coupon', o.coupon_code,
             'items', coalesce((select jsonb_agg(jsonb_build_object('name', i.name, 'quantity', i.quantity, 'price', i.price) order by i.name)
                                  from public.order_items i where i.order_id = o.id), '[]'::jsonb)) end)
    into v
    from public.campaigns c join public.merchants m on m.id = c.merchant_id
    left join public.orders o on o.id = v_job.order_id
   where c.id = v_p.campaign_id;
  return jsonb_build_object('brand', v_p.brand, 'job', v);
end $$;

-- ---- Printer: how it went ----------------------------------------------------
-- p_result: 'printed', 'retry' (out of paper, cover open, ...) or 'failed' (it can't
-- print this at all). Without p_job (old firmware) the slip sent last is meant.
create or replace function public.printer_done(p_token text, p_job bigint, p_result text, p_state text default null)
returns void language plpgsql volatile security definer set search_path = public as $$
declare
  v_printer uuid;
  v_job     bigint;
begin
  select id into v_printer from public.receipt_printers where token = p_token;
  if not found then return; end if;
  select j.id into v_job from public.print_jobs j
   where j.printer_id = v_printer and j.printed_at is null and j.failed_at is null and j.sent_at is not null
     and (p_job is null or j.id = p_job)
   order by j.sent_at desc limit 1;
  update public.print_jobs
     set printed_at = case when p_result = 'printed' then now() end,
         failed_at  = case when p_result = 'failed' then now() end,
         -- The printer told us why, so keep trying, in about 20 seconds.
         attempts   = case when p_result = 'retry' then 0 else attempts end,
         sent_at    = case when p_result = 'retry' then now() - interval '40 seconds' else sent_at end
   where id = v_job;
  if p_state is not null then
    update public.receipt_printers set state = p_state, last_seen_at = now() where id = v_printer;
  end if;
  delete from public.print_jobs where printer_id = v_printer and created_at < now() - interval '7 days';
end $$;

-- ---- Shop: print a test slip ---------------------------------------------------
create or replace function public.printer_test(p_printer uuid)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  if not exists (select 1 from public.receipt_printers p join public.campaigns c on c.id = p.campaign_id
                  where p.id = p_printer and c.merchant_id = auth.uid()) then
    raise exception 'Not authorised';
  end if;
  -- One waiting test slip is enough, however often the button is tapped.
  if not exists (select 1 from public.print_jobs j where j.printer_id = p_printer and j.order_id is null
                    and j.sent_at is null and j.created_at > now() - interval '2 hours') then
    insert into public.print_jobs (printer_id) values (p_printer);
  end if;
end $$;

revoke execute on function public.printer_next(text, boolean, bigint, text) from public;
revoke execute on function public.printer_done(text, bigint, text, text) from public;
revoke execute on function public.printer_test(uuid) from public, anon;
grant execute on function public.printer_next(text, boolean, bigint, text) to anon, authenticated;
grant execute on function public.printer_done(text, bigint, text, text) to anon, authenticated;
grant execute on function public.printer_test(uuid) to authenticated;
