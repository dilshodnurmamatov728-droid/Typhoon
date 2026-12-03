# Typhoon — Roadmap va progress

Oxirgi yangilanish: 2026-12-03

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
- [x] Step 5 — Auth: hamma telefon + SMS kod bilan kiradi (Supabase Phone, test raqamlar) ✅ 2026-12-02 · haqiqiy SMS (Eskiz) — keyin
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
- [x] Push: haydovchiga taklif (008), mijozga safar holati (009) — telefonda sinaldi (2026-11-29)
- [~] Mashinaning haqiqiy rasmi (010) — Supabase'da o'rnatilgan, rasmlar va telefonda test kerak
- [~] Borish manzili + taxminiy narx, haydovchi ETA (011) — kod yozildi, telefonda test kerak
- [~] Safarlar tarixi (ikkala ilova) — kod yozildi, telefonda test kerak
- [x] Haydovchi ro'yxatdan o'tishi (ilova ichida anketa, 013) + admin tasdiqlashi (hozircha SQL: supabase/admin/approve_driver.sql)
- [ ] Admin panel
- [x] Android fonda joylashuv barqarorligi — telefonda sinaldi (2026-11-29)
- [ ] Play Market internal testing

## Yagona ilova va dizayn (2026-12-02)

- [x] Bitta ilova "Typhoon": ichida Mijoz va Haydovchi bo'limlari, birinchi kirishda bir marta tanlanadi, menyudan almashtiriladi
- [x] Qora fon + tilla tornado; "Kirish" bosilganda tornado paydo bo'lish animatsiyasi (3,6 s, HD)
- [x] Dispatch: yaqinda haydovchi bo'lmasa 3 daqiqa davomida radius 1 km dan qadam-baqadam kengayib qidiradi (012)
- [x] APK 1.1.0 yig'ildi, mijoz va haydovchi rejimlari telefonda sinaldi
- [ ] Haqiqiy SMS: Eskiz.uz (Dilshod ro'yxatdan o'tadi) + Supabase Send SMS Hook
- [ ] 014 (profil telefonini qulflash) — yangi ilova hammaga tarqatilgach
- [ ] Eski "Typhoon Driver" ilovasini to'xtatish (yagona ilova to'liq sinalgach)

## Pilot bo'yicha holat (taxmin, 2026-12-03)

| Qism | Tayyor |
|---|---|
| Ilova kodi (pilot uchun kerakli funksiyalar) | ~85% |
| Server (Supabase: jadvallar, dispatch, push, xavfsizlik) | ~90% |
| Ishga tushirish sharti: haqiqiy SMS, haydovchilar, narx, qonuniy masalalar | ~25% |
| To'liq MVP (admin panel, Play Market) | ~65% |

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
