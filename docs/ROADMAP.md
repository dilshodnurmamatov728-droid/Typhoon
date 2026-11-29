# Typhoon — Roadmap va progress

Oxirgi yangilanish: 2026-11-29

## Asosiy maqsad

Qorako'l ichida ishlaydigan taxi: mijoz bir tugma bosadi, GPS uning aniq joyini oladi, buyurtma eng yaqin bo'sh haydovchiga boradi. Hozirgi muammo: mijozlar 20–30 daqiqa kutadi, haydovchi 1–2 km uzoqdan biriktiriladi.

## Tanlangan yo'l: tez pilot (~3–4 hafta)

Ish taqsimoti: Claude — ilova kodi. Dilshod — sinov, akkauntlar, haydovchilar, narx, Qorako'ldagi dala ishlari. Kuniga 7–8 soat.

Pilotda qo'lda qilinadi: haydovchilarni Supabase dashboard'da qo'shish/tasdiqlash (admin panel yo'q), bitta belgilangan narx, APK to'g'ridan-to'g'ri tarqatiladi (Play Market keyin), SMS keyin.

| Bosqich | Nima ishlaydi | Taxminiy muddat |
|---|---|---|
| Prototype | 2 telefonda: buyurtma → taklif → qabul → jonli kuzatish → yakun | ~2 hafta |
| Pilot | 5–10 tanish haydovchi, birinchi real mijozlar, APK orqali | ~3–4 hafta |
| To'liq MVP | Admin panel, SMS, reyting, Play Market | pilotdan keyin +3–4 hafta |

## Dilshodning parallel vazifalari (kod bilan bir vaqtda)

- [ ] 5–10 haydovchi bilan gaplashish, pilotga rozilik olish
- [ ] Hozirgi narxlar: Qorako'l ichida taxi qancha oladi
- [ ] Raqobat: Yandex Go va dispetcherlar qanday ishlaydi
- [ ] Qonuniy talablarni aniqlash
- [ ] Google Cloud akkaunt (Maps API kaliti uchun), Supabase akkaunt

## Phase 1 — Prototype qadamlari

- [x] Step 0 — Vizyon, stack, MVP doirasi tanlandi
- [x] Step 1 — Muhit: Node.js v24, Git 2.53 ✅ · Expo Go ⏳ · Supabase akkaunt ⏳
- [x] Step 2 — Loyiha strukturasi + customer-app skeleti telefonda ochiladi
- [ ] Step 3 — Customer app: xarita, GPS, pin, satellite ✅ telefonda ishladi · ⏳ xarita foni qora (tiles)
- [x] Step 4 — Supabase: loyiha `typhoon` (Free), 001–003 o'rnatildi (2026-11-21)
- [~] Step 5 — Auth: mijoz anonim + ism/telefon, haydovchi login/parol ✅ · SMS (Eskiz) — keyin
- [x] Step 6 — Driver app: online/offline, joylashuvni yuborish
- [x] Step 7 — Buyurtma yaratish → Realtime orqali driver ko'radi
- [x] Step 8 — Dispatch v1: eng yaqin haydovchi, 15 s taklif, keyingisiga o'tish, radius 3→6 km
- [x] Step 9 — Qabul → jonli kuzatish → safar yakuni (+ taksometr, narx)
- [x] Step 10 — Ikki telefonda to'liq sinov: birinchi buyurtma 2026-11-21 ✅ · ⏳ APK yopilish muammosi

## Driver app talablari (Dilshod, 2026-11-20)

- [ ] Haydovchi mijoz qo'ygan aniq nuqtani **sputnik ko'rinishida** ko'radi (qaysi darvoza ekanini oldindan biladi)
- [ ] **Navigatsiya:** "Yo'l ko'rsat" tugmasi → Google Maps yoki Yandex Navigator mijoz nuqtasiga ovozli yo'l ko'rsatadi (bepul, deep link orqali). Ilova ichidagi to'liq navigatsiya — keyin (pullik SDK kerak)
- [ ] Mijozning ixtiyoriy izohi ("ko'k darvoza", "do'kon oldida") haydovchiga ko'rinadi

## MVP uchun qo'shiladi (prototype'dan keyin)

Haydovchi ro'yxatdan o'tishi + admin tasdiqlashi, admin panel, bekor qilish sabablari, reyting, tarix, narx hisoblash, push notifications, Android fonda joylashuv barqarorligi, Play Market internal testing.

## MVP progress (2026-11-24)

- [x] Narx hisoblash va taksometr (004, 005)
- [x] Reyting va haydovchi daromadi (006)
- [x] Haydovchi bekor qilishi / "Mijoz chiqmadi" (007)
- [~] Push: haydovchiga taklif (008), mijozga safar holati (009) — Supabase'da o'rnatilgan, telefonda test kerak
- [~] Mashinaning haqiqiy rasmi (010) — Supabase'da o'rnatilgan, rasmlar va telefonda test kerak
- [~] Safarlar tarixi (ikkala ilova) — kod yozildi, telefonda test kerak
- [ ] Haydovchi ro'yxatdan o'tishi + admin tasdiqlashi
- [ ] Admin panel
- [~] Android fonda joylashuv barqarorligi — kod yozildi (2026-11-29), telefonda test kerak
- [ ] Play Market internal testing

## Hozircha QILINMAYDI

Comfort/Business, Intercity, Courier, Cargo, ovozli kiritish, online to'lov, demand prediction / ML, bonuslar, dron.

## Qarorlar jurnali

| Sana | Qaror | Sabab |
|---|---|---|
| 2026-11-19 | Stack: Expo + TypeScript + Supabase | Bitta til, server sozlashsiz, bepul boshlash |
| 2026-11-19 | Eski FastAPI kodi `_old/` ga | Supabase backend vazifasini bajaradi; eski kod 2 ta "hello" fayldan iborat edi |
| 2026-11-19 | Dispatch v1 — algoritmik, ML yo'q | Real ma'lumot yo'q; avval ishonchli oddiy algoritm |

## Ochiq savollar

- [ ] Narx: belgilangan tarifmi yoki km bo'yicha?
- [ ] Daromad modeli: komissiyami yoki haydovchi obunasi?
- [ ] Qorako'lda raqobat: Yandex Go va mahalliy dispetcherlar bormi?
- [ ] Taxi platformasi uchun qonuniy talablar (litsenziya, self-employed)
- [ ] Eskiz SMS narxi
