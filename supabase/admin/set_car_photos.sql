-- =====================================================================
-- Typhoon — mashina rasmlarini haydovchilarga biriktirish (admin)
--
-- 1) Telefonda mashinani kunduzi, old-yon tomondan (45°) rasmga oling.
--    Mashina to'liq kadrga tushsin, orqada boshqa mashina bo'lmasin. 5 MB dan kichik.
-- 2) Supabase -> Storage -> car-photos -> "Create folder" -> nomi = haydovchi UID
--    (UID: Authentication -> Users yoki pastdagi ro'yxatdan)
-- 3) Shu papka ichiga rasmni yuklang (Upload file). Nomi muhim emas.
-- 4) SQL Editor'da shu faylni ishga tushiring — har bir haydovchiga
--    o'z papkasidagi ENG OXIRGI yuklangan rasm biriktiriladi.
--    Rasmni almashtirmoqchi bo'lsangiz: yangisini yuklang va qayta Run.
-- =====================================================================

update public.drivers d
   set car_photo_path = latest.name
  from (
    select distinct on ((storage.foldername(o.name))[1])
           (storage.foldername(o.name))[1] as driver_folder,
           o.name
      from storage.objects o
     where o.bucket_id = 'car-photos'
       and o.name not like '%.emptyFolderPlaceholder'
     order by (storage.foldername(o.name))[1], o.created_at desc
  ) latest
 where latest.driver_folder = d.id::text;

-- Tekshirish: kimda rasm bor, kimda yo'q
select p.full_name, d.id as uid, d.car_model, d.plate_number,
       coalesce(d.car_photo_path, '— rasm yo''q —') as rasm
  from public.drivers d
  join public.profiles p on p.id = d.id
 order by p.full_name;
