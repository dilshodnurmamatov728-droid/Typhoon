-- =====================================================================
-- Typhoon — 009: safar holati o'zgarganda push bildirishnoma
--  Mijozga:   haydovchi topildi / yetib keldi / safar tugadi /
--             haydovchi topilmadi / haydovchi bekor qildi (qayta qidiruv)
--  Haydovchiga: mijoz buyurtmani bekor qildi
--  Ilova yopiq yoki telefon cho'ntakda bo'lsa ham xabar keladi.
--  008 dan keyin ishga tushiriladi (pg_net 008 da yoqilgan).
-- =====================================================================

-- 1) Mijoz telefonining push manzili (Expo push token)
alter table public.profiles add column if not exists push_token text;
grant update (push_token) on public.profiles to authenticated;

-- 2) Bitta joydan push yuborish (008 dagi bilan bir xil Expo Push API)
create or replace function public.send_push(
  p_token   text,
  p_title   text,
  p_body    text,
  p_channel text,
  p_data    jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_token is null or p_token = '' then
    return;
  end if;
  perform net.http_post(
    url     := 'https://exp.host/--/api/v2/push/send',
    body    := jsonb_build_object(
                 'to',        p_token,
                 'title',     p_title,
                 'body',      p_body,
                 'sound',     'default',
                 'priority',  'high',
                 'channelId', p_channel,
                 'data',      p_data
               ),
    headers := '{"Content-Type": "application/json"}'::jsonb
  );
end;
$$;

-- Bu funksiyani ilovalar to'g'ridan-to'g'ri chaqira olmasin (spam bo'lmasin)
revoke execute on function public.send_push(text, text, text, text, jsonb) from public, anon, authenticated;

-- 3) rides.status o'zgarganda kimga nima yozishni hal qiladi
create or replace function public.notify_ride_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer_token text;
  v_driver_token   text;
  v_car            text;
  v_data           jsonb := jsonb_build_object('ride_id', new.id, 'status', new.status);
begin
  select push_token into v_customer_token from public.profiles where id = new.customer_id;

  -- Mijozga
  if new.status = 'accepted' then
    -- Model va rang matnda aytilmaydi (ilovada rasmda ko'rinadi) — faqat davlat raqami
    select nullif(d.plate_number, '') into v_car
      from public.drivers d where d.id = new.driver_id;
    perform public.send_push(v_customer_token, 'Haydovchi topildi 🚕',
      coalesce(v_car || ' raqamli mashina', 'Haydovchi') || ' sizga kelmoqda', 'ride', v_data);

  elsif new.status = 'arrived' then
    perform public.send_push(v_customer_token, 'Haydovchi yetib keldi',
      'Sizni kutmoqda. Chiqishingiz mumkin.', 'ride', v_data);

  elsif new.status = 'completed' then
    perform public.send_push(v_customer_token, 'Safar yakunlandi',
      'To''lov: ' || coalesce(new.price_uzs::text, '—') || ' so''m (naqd). Haydovchini baholang.', 'ride', v_data);

  elsif new.status = 'no_driver' then
    perform public.send_push(v_customer_token, 'Haydovchi topilmadi',
      'Hozir yaqin atrofda bo''sh haydovchi yo''q. Birozdan keyin qayta urinib ko''ring.', 'ride', v_data);

  elsif new.status = 'searching' and old.status = 'accepted' then
    -- 007: haydovchi yo'lda bekor qildi, buyurtma keyingi haydovchiga ketdi
    perform public.send_push(v_customer_token, 'Haydovchi bekor qildi',
      'Sizga boshqa eng yaqin haydovchi qidirilmoqda.', 'ride', v_data);

  elsif new.status = 'cancelled' and old.driver_id is not null
        and coalesce(new.cancel_reason, '') <> 'Mijoz chiqmadi' then
    -- Mijoz bekor qildi — haydovchiga xabar (haydovchi o'zi "Mijoz chiqmadi" bossa, xabar shart emas)
    select push_token into v_driver_token from public.drivers where id = old.driver_id;
    perform public.send_push(v_driver_token, 'Buyurtma bekor qilindi',
      'Mijoz buyurtmani bekor qildi.', 'offers', v_data);
  end if;

  return new;
end;
$$;

drop trigger if exists ride_status_push on public.rides;
create trigger ride_status_push
  after update of status on public.rides
  for each row
  when (old.status is distinct from new.status)
  execute function public.notify_ride_status();
