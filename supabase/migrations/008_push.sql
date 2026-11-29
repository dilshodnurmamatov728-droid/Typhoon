-- =====================================================================
-- Typhoon — 008: push bildirishnoma
-- Haydovchiga taklif yozilishi bilan server Expo Push orqali telefonga
-- xabar yuboradi — ilova yopiq yoki ekran o'chiq bo'lsa ham.
-- =====================================================================

-- Supabase'ning HTTP so'rov yuborish kengaytmasi
create extension if not exists pg_net;

-- Haydovchi telefonining push manzili (Expo push token)
alter table public.drivers add column push_token text;
grant update (push_token) on public.drivers to authenticated;

create or replace function public.notify_driver_offer()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_token   text;
  v_address text;
begin
  select push_token into v_token from public.drivers where id = new.driver_id;
  if v_token is null then
    return new;
  end if;

  select pickup_address into v_address from public.rides where id = new.ride_id;

  perform net.http_post(
    url     := 'https://exp.host/--/api/v2/push/send',
    body    := jsonb_build_object(
                 'to',        v_token,
                 'title',     'Yangi buyurtma 🚕',
                 'body',      coalesce(v_address, 'Manzil xaritada') || ' · ' || coalesce(new.distance_m::text || ' m', ''),
                 'sound',     'default',
                 'priority',  'high',
                 'channelId', 'offers',
                 'ttl',       public.dispatch_offer_seconds(),
                 'data',      jsonb_build_object('offer_id', new.id, 'ride_id', new.ride_id)
               ),
    headers := '{"Content-Type": "application/json"}'::jsonb
  );
  return new;
end;
$$;

create trigger ride_offer_push
  after insert on public.ride_offers
  for each row
  when (new.status = 'pending')
  execute function public.notify_driver_offer();
