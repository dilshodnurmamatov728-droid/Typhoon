-- =====================================================================
-- Typhoon — haydovchini tasdiqlash (admin, Supabase SQL Editor)
--
-- Haydovchi ilovada "Haydovchi" ni tanlab, ism va mashina ma'lumotlarini
-- kiritgach, holati 'pending' bo'ladi. Uni tekshirib (hujjat, mashina, rasm),
-- shu yerda tasdiqlaysiz. Telefon raqamini +998XXXXXXXXX ko'rinishida yozing.
-- =====================================================================

-- 1) Tasdiq kutayotganlar ro'yxati
select p.phone, p.full_name, d.car_model, d.car_color, d.plate_number, d.status, d.created_at
  from public.drivers d
  join public.profiles p on p.id = d.id
 where d.status = 'pending'
 order by d.created_at;

-- 2) Tasdiqlash (raqamni almashtiring va faqat shu qatorni belgilab Run qiling)
-- update public.drivers set status = 'approved'
--  where id = (select id from public.profiles where phone = '+998901234567');

-- 3) Bloklash (kerak bo'lsa)
-- update public.drivers set status = 'blocked', is_online = false
--  where id = (select id from public.profiles where phone = '+998901234567');
