-- =====================================================================
-- Typhoon — 013: telefon + SMS bilan kirish, Mijoz/Haydovchi rejimi
--
--  - Hamma (mijoz ham, haydovchi ham) telefon raqam + SMS kod bilan kiradi.
--    Raqam SMS orqali tasdiqlanadi, shuning uchun profildagi telefon endi
--    faqat Supabase Auth'dan olinadi — foydalanuvchi uni o'zi o'zgartira olmaydi.
--  - Birinchi kirishda "Mijoz yoki Haydovchi?" tanlanadi (profiles.app_mode).
--    Keyin qayta so'ralmaydi; menyudan rejimni almashtirish mumkin.
--  - Haydovchi bo'lishni tanlagan odam ism va mashina ma'lumotlarini kiritadi
--    (register_driver) — holati 'pending', admin tasdiqlagach ishlay boshlaydi.
-- =====================================================================

-- 1) Tanlangan rejim
alter table public.profiles add column if not exists app_mode text
  check (app_mode in ('customer', 'driver'));
grant update (app_mode) on public.profiles to authenticated;

-- 2) Telefonni qulflash (revoke update phone) alohida: 014_lock_profile_phone.sql.
--    Eski mijoz APK hali telefonni profilga o'zi yozadi — yangi ilova chiqqandan keyin qo'llanadi.

-- 3) Yangi foydalanuvchi: profil SMS bilan tasdiqlangan raqam bilan yaratiladi.
--    Shu raqam eski (anonim) profilda turgan bo'lsa — u yerdan olib tashlanadi,
--    chunki raqam egasi endi SMS bilan tasdiqlandi.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_phone text := case
    when new.phone is null or new.phone = '' then null
    when left(new.phone, 1) = '+' then new.phone
    else '+' || new.phone
  end;
begin
  if v_phone is not null then
    update public.profiles set phone = null where phone = v_phone and id <> new.id;
  end if;
  insert into public.profiles (id, phone) values (new.id, v_phone)
  on conflict (id) do update set phone = excluded.phone;
  return new;
end;
$$;

-- 4) Haydovchi bo'lib ro'yxatdan o'tish (ilovadan chaqiriladi)
--    Natija: 'pending' | 'approved' | 'blocked'
create or replace function public.register_driver(
  p_full_name text,
  p_car_model text,
  p_car_color text,
  p_plate     text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_status public.driver_status;
begin
  if v_uid is null then
    raise exception 'Avval tizimga kiring';
  end if;
  if coalesce(trim(p_full_name), '') = '' or coalesce(trim(p_car_model), '') = ''
     or coalesce(trim(p_plate), '') = '' then
    raise exception 'Ism, mashina modeli va davlat raqamini kiriting';
  end if;

  update public.profiles set full_name = trim(p_full_name) where id = v_uid;

  select status into v_status from public.drivers where id = v_uid;
  if not found then
    insert into public.drivers (id, status, car_model, car_color, plate_number)
    values (v_uid, 'pending', trim(p_car_model), nullif(trim(p_car_color), ''), upper(trim(p_plate)));
    return 'pending';
  elsif v_status = 'pending' then
    update public.drivers
       set car_model = trim(p_car_model),
           car_color = nullif(trim(p_car_color), ''),
           plate_number = upper(trim(p_plate))
     where id = v_uid;
    return 'pending';
  else
    -- Tasdiqlangan yoki bloklangan haydovchi ma'lumotini faqat admin o'zgartiradi
    return v_status::text;
  end if;
end;
$$;

revoke execute on function public.register_driver(text, text, text, text) from public, anon;
grant execute on function public.register_driver(text, text, text, text) to authenticated;
