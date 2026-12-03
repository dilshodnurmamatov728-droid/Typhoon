-- =====================================================================
-- Typhoon — 014: profildagi telefonni foydalanuvchi o'zgartira olmasin
-- Yagona (SMS bilan kiriladigan) ilova telefonlarga o'rnatilgandan KEYIN qo'llang.
-- Shundan so'ng telefon faqat Supabase Auth'dagi SMS bilan tasdiqlangan raqamdan olinadi.
-- =====================================================================
revoke update (phone) on public.profiles from authenticated;
