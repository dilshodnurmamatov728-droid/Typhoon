-- =====================================================================
-- Typhoon — 012: atrofda haydovchi bo'lmasa ham darhol taslim bo'lmaslik
--
-- Avval (002): 3 km -> 6 km -> hech kim bo'lmasa DARHOL "Haydovchi topilmadi".
--   Muammo: shu soniyada bo'sh haydovchi bo'lmasa (hammasi band yoki endi
--   Online bo'layotgan bo'lsa), mijoz bir zumda rad javobi olardi.
--
-- Endi:
--   1) Qidiruv 1 km dan boshlanadi va 1 km qadam bilan 6 km gacha kengayadi.
--      Har doim ENG YAQIN haydovchi birinchi tanlanadi.
--   2) 6 km da ham hech kim bo'lmasa — 3 daqiqa davomida har 5 soniyada qayta
--      qidiradi: shu orada Online bo'lgan yoki safarini tugatgan haydovchi
--      darhol taklif oladi.
--   3) 3 daqiqada ham topilmasa — "Haydovchi topilmadi".
--   Haydovchi bekor qilib, buyurtma qayta qidiruvga tushsa, 3 daqiqa qaytadan sanaladi.
-- =====================================================================

-- Sozlamalar
create or replace function public.dispatch_radius_step_m() returns integer
language sql immutable as $$ select 1000 $$;
create or replace function public.dispatch_search_seconds() returns integer
language sql immutable as $$ select 180 $$;

alter table public.rides alter column search_radius_m set default 1000;

-- Qidiruv qachon boshlangani (yaratilganda va qayta qidiruvga tushganda yangilanadi)
alter table public.rides add column if not exists search_started_at timestamptz not null default now();

create or replace function public.rides_mark_search_start()
returns trigger language plpgsql as $$
begin
  if new.status = 'searching' and old.status is distinct from 'searching' then
    new.search_started_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists rides_search_start on public.rides;
create trigger rides_search_start
  before update of status on public.rides
  for each row execute function public.rides_mark_search_start();

-- ---------------------------------------------------------------------
-- Dispatch: 1 km qadam bilan kengayish + 3 daqiqa kutish
-- ---------------------------------------------------------------------
create or replace function public.dispatch_next_offer(p_ride_id uuid)
returns text            -- 'offered' | 'waiting' | 'waiting_driver' | 'no_driver' | 'skipped'
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ride   public.rides%rowtype;
  v_driver record;
begin
  select * into v_ride from public.rides where id = p_ride_id for update;
  if not found or v_ride.status <> 'searching' then
    return 'skipped';
  end if;

  update public.ride_offers
     set status = 'expired', responded_at = now()
   where ride_id = p_ride_id and status = 'pending' and expires_at <= now();

  if exists (select 1 from public.ride_offers
             where ride_id = p_ride_id and status = 'pending') then
    return 'waiting';
  end if;

  loop
    select * into v_driver
      from public.nearest_available_drivers(p_ride_id, v_ride.search_radius_m, 1);

    if found then
      insert into public.ride_offers (ride_id, driver_id, distance_m, expires_at)
      values (p_ride_id, v_driver.driver_id, round(v_driver.distance_m)::int,
              now() + make_interval(secs => public.dispatch_offer_seconds()));
      return 'offered';
    end if;

    if v_ride.search_radius_m < public.dispatch_max_radius_m() then
      -- 1 km kengaytiramiz va shu zahoti qayta qidiramiz
      v_ride.search_radius_m := least(v_ride.search_radius_m + public.dispatch_radius_step_m(),
                                      public.dispatch_max_radius_m());
      update public.rides set search_radius_m = v_ride.search_radius_m where id = p_ride_id;
    elsif v_ride.search_started_at > now() - make_interval(secs => public.dispatch_search_seconds()) then
      -- Eng katta radiusda ham hech kim yo'q: kutamiz, pg_cron har 5 s qayta chaqiradi
      return 'waiting_driver';
    else
      update public.rides set status = 'no_driver' where id = p_ride_id;
      return 'no_driver';
    end if;
  end loop;
end;
$$;

-- ---------------------------------------------------------------------
-- Har 5 soniyada (pg_cron): javob kutilmayotgan barcha "searching" buyurtmalarni
-- qayta qidiradi — muddati o'tgan takliflar ham, haydovchi kutayotganlar ham.
-- ---------------------------------------------------------------------
create or replace function public.process_expired_offers()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ride_id uuid;
  v_count   integer := 0;
begin
  for v_ride_id in
    select r.id
      from public.rides r
     where r.status = 'searching'
       and not exists (select 1 from public.ride_offers o
                        where o.ride_id = r.id and o.status = 'pending' and o.expires_at > now())
  loop
    perform public.dispatch_next_offer(v_ride_id);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
