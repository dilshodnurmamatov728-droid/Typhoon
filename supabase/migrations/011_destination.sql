-- =====================================================================
-- Typhoon — 011: borish manzili (ixtiyoriy)
--
-- Mijoz buyurtmada "Qayerga?" nuqtasini tanlashi mumkin (majburiy emas).
-- rides.destination va destination_address 001 dan beri bor; bu yerda
-- ilovalar oson o'qishi uchun oddiy lat/lng ustunlari qo'shiladi
-- (pickup_lat/lng kabi). Haydovchi safar davomida shu nuqtaga
-- navigator orqali yo'l oladi.
-- =====================================================================

alter table public.rides
  add column if not exists destination_lat double precision
    generated always as (st_y(destination::geometry)) stored,
  add column if not exists destination_lng double precision
    generated always as (st_x(destination::geometry)) stored;
