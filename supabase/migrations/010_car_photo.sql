-- =====================================================================
-- Typhoon — 010: haydovchi mashinasining haqiqiy rasmi
--
-- Har bir haydovchining o'z mashinasi rasmga olinadi va Supabase Storage'ga
-- yuklanadi. Mijoz haydovchi topilganda aynan shu mashinani ko'radi.
--
-- Maxfiylik: rasm (unda davlat raqami ham bor) ommaga ochiq EMAS.
--   - haydovchining o'zi ko'radi;
--   - mijoz faqat FAOL safar davomida (accepted / arrived / in_progress) ko'radi;
--   - boshqa hech kim ko'rmaydi. Rasmni faqat admin (Dashboard) yuklaydi.
--
-- Fayl joylashuvi: car-photos/<haydovchi_uid>/<istalgan_nom>.jpg
-- =====================================================================

alter table public.drivers add column if not exists car_photo_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('car-photos', 'car-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "car-photos: haydovchi va faol mijoz ko'radi" on storage.objects;
create policy "car-photos: haydovchi va faol mijoz ko'radi" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'car-photos'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1
          from public.rides r
         where r.driver_id::text = (storage.foldername(name))[1]
           and r.customer_id = auth.uid()
           and r.status in ('accepted', 'arrived', 'in_progress')
      )
    )
  );
