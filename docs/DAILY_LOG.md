# Typhoon — Kunlik hisobot

Har kuni: nima qilindi, nima test qilindi, Dilshod nima qilishi kerak. Eng yangisi tepada.

## 2026-12-02 (8-kun) — ikkala yangi APK yig'ildi

- `scripts/build_apks.bat`: bir bosishda ikkala APK'ni (mijoz + haydovchi) EAS'da yig'adi, savol so'ramaydi (`--non-interactive`).
- Build oldidan tekshirildi: paketlar, Firebase fayllari, R8 qoidalari, xarita kaliti — ikkala ilovada joyida ✅.
- ✅ Mijoz APK: https://expo.dev/accounts/dilshodnurmamatov/projects/customer-app/builds/58a3ad4f-c600-420f-a0de-7b817a2baf38
- ✅ Haydovchi APK: https://expo.dev/accounts/dilshodnurmamatov/projects/driver-app/builds/d8f2bce6-398b-4311-81b1-291d442bccf2
- Yangi APK'larda: "Qayerga?" + taxminiy narx, haydovchi ETA, mashina rasmi (mijoz); borish manzili va "Manzilga yo'l" (haydovchi).
- Telefonda sinaldi ✅: Claude "Aziz (test)" nomidan buyurtma berdi (borish manzili bilan) → taklif 133 m dan, push keldi → qabul → keldim → boshlash → yakun: 3 000 so'm.
- `012_dispatch_keep_searching.sql` (Dilshod g'oyasi): qidiruv 1 km dan boshlanib 1 km qadam bilan 6 km gacha kengayadi; hech kim bo'lmasa darhol "topilmadi" demaydi — 3 daqiqa davomida har 5 s qayta qidiradi (shu orada Online bo'lgan yoki bo'shagan haydovchi taklif oladi). Haydovchi bekor qilsa, 3 daqiqa qaytadan sanaladi. Lokal 6 ta test ✅, Supabase'ga o'rnatildi ✅ (pg_cron xatosiz ishlayapti).
- Qoldi: mijoz telefonidan to'liq sinov ("Qayerga?", narx, ETA, mashina rasmi); mijoz ilovasi uchun FCM V1 kaliti (`eas credentials`, qayta build shart emas).

## 2026-11-29 (7-kun) — fonda joylashuv (push to'liq ishlashi uchun)

**Muammo topildi:** push xabari faqat dispatch haydovchini tanlasa ketadi. Dispatch esa faqat oxirgi 2 daqiqada joylashuvi yangilangan haydovchini oladi. Eski kodda ilova yig'ilsa joylashuv yuborish to'xtardi → 2 daqiqadan keyin haydovchi "ko'rinmas" bo'lib qolardi → push hech qachon kelmasdi. Taksometr ham haydovchi Yandex Navigator'ga o'tganda sanashni to'xtatardi.

**Qilindi (Claude)**
- Yangi fayl `apps/driver-app/src/lib/backgroundLocation.ts`:
  - Android **foreground service**: Online bo'lganda bildirishnomalar panelida "Typhoon Driver: Online" turadi; ilova yig'ilgan, ekran o'chiq yoki ro'yxatdan surib yopilgan bo'lsa ham har ~5 s GPS keladi.
  - Bazaga yozish: 15 m yursa yoki har 20 s ("men shu yerdaman").
  - **Taksometr** fonda ham sanaydi va masofani telefonga saqlaydi — ilova qayta ochilsa yo'qolmaydi.
- `App.tsx`: Online bosilganda avval tushuntirish oynasi, keyin **"Har doim ruxsat" (Allow all the time)** so'raladi. Ruxsat berilmasa — eski rejim (faqat ilova ochiqda) + ogohlantirish.
- `App.tsx`: ilova yopilib qayta ochilsa va haydovchi Online qolgan bo'lsa — avtomatik "Kutilmoqda" holatiga qaytadi.
- `app.json`: fon joylashuvi ruxsatlari (`ACCESS_BACKGROUND_LOCATION`, `FOREGROUND_SERVICE_LOCATION`), `expo-location` fon sozlamalari, `expo-notifications` plagini. R8 (ProGuard) qoidalari joyida ✅.

**Tekshirildi**
- Supabase: haydovchida `push_token` hali yo'q → yangi push'li APK hali o'rnatilmagan.
- TypeScript sintaksisi ✅ (to'liq tekshiruv paketlar o'rnatilgandan keyin). Telefonda hali sinalmagan.

**Qilindi — 2-qism (09:45): mashinaning haqiqiy rasmi**
- Dilshod tanlovi: chizma o'rniga **oddiy rasm**. Tanlangan yo'l: har bir haydovchining **o'z mashinasi** rasmga olinadi (mualliflik huquqi muammosi yo'q, mijoz aynan o'z mashinasini taniydi).
- `supabase/migrations/010_car_photo.sql`: `drivers.car_photo_path`, yopiq (private) `car-photos` Storage papkasi, 5 MB gacha jpg/png/webp. Rasmni faqat haydovchining o'zi va **faol safardagi** mijoz ko'radi; safar tugashi bilan mijoz ham ko'ra olmaydi.
- `supabase/admin/set_car_photos.sql`: Storage'ga yuklangan rasmlarni haydovchilarga bitta tugma bilan biriktiradi (eng oxirgisi).
- Customer app: haydovchi topilganda 1 soatlik xavfsiz havola orqali rasm chiqadi; rasm yo'q yoki yuklanmasa — oldingi chizma.

**Supabase'da o'rnatildi (Claude)**
- `009_ride_push.sql` (avval o'rnatilmagan ekan) va `010_car_photo.sql` — ✅. Tekshiruv: `send_push` va trigger bor, ilovalar `send_push` ni chaqira olmaydi, `car-photos` yopiq, qoida (policy) bor.

**Tekshirildi**
- 010 lokal PostgreSQL'da: haydovchi o'z rasmini ko'radi ✅; faol safardagi mijoz ko'radi (accepted, arrived) ✅; safar tugagach ko'rmaydi ✅; begona haydovchi va eski safar mijozi ko'rmaydi ✅; `set_car_photos.sql` eng yangi rasmni tanlaydi, bo'sh papka belgisini o'tkazib yuboradi ✅; migratsiyani 2 marta ishga tushirsa ham xato bermaydi ✅.
- Driver app o'z-o'zini tekshirish: (1) birinchi GPS nuqta bazaga 2 marta yozilardi — tuzatildi; (2) ilova yopiq bo'lib push bosib ochilsa, taklif ko'rinmay qolishi mumkin edi — endi ochilishi bilan tekshiriladi.
- TypeScript sintaksisi ✅ (ikkala ilova). Telefonda hali sinalmagan.

**Mashina rasmini qo'shish (Dilshod, dalada):** mashinani kunduzi old-yon tomondan (45°) rasmga olish → Supabase → Storage → `car-photos` → papka = haydovchi UID → rasmni yuklash → SQL Editor'da `supabase/admin/set_car_photos.sql` → Run.

**Telefonda sinaldi (11:00) ✅**
- Yangi driver APK (FCM V1 kaliti bilan) o'rnatildi; push token bazaga yozildi.
- Ilova yig'ilganda ham joylashuv yangilanib turdi (40 s dan keyin ham 7 s eski) — fon xizmati ishlayapti.
- Claude SQL orqali buyurtma berdi → taklif 7 m dan keldi → **"Yangi buyurtma 🚕" push telefonga keldi** → qabul → keldim → yakun: 0 m, 3000 so'm (minimal narx to'g'ri), haydovchi yana bo'sh.
- Qolgan: driver app 1–4-qadamlar bajarildi. Mijoz ilovasi (8-qadam) va git (9-qadam) qoldi.

**Qilindi — kechqurun (21:20)**
- Mijoz ilovasi Firebase'da ro'yxatdan o'tkazildi (`uz.typhoon.customer`), yangi `google-services.json` → `apps/customer-app/`; `app.json` ga bildirishnoma plagini. Paketlar o'rnatilgani va R8 qoidalari tekshirildi ✅.
- **"Qayerga?" (ixtiyoriy):** mijoz olib ketish nuqtasidan keyin borish nuqtasini tanlashi mumkin → taxminiy masofa va narx oralig'i (to'g'ri chiziq × 1.3; −10%…+15%). Tanlamasa — eskicha buyurtma.
- **ETA:** "Haydovchi yo'lda" ekranida "≈ N daqiqada keladi · X km" (taxminiy: shaharda ~25 km/soat).
- **Driver app:** taklif va safarda borish manzili ko'rinadi; safar davomida **"Manzilga yo'l"** (Yandex/Google).
- `011_destination.sql` — `destination_lat/lng` ustunlari; Supabase'ga o'rnatildi va tekshirildi ✅.
- TypeScript sintaksisi ✅ (ikkala ilova). Telefonda hali sinalmagan. Driver app'dagi yangiliklar uchun uni ham qayta build qilish kerak (shoshilinch emas).

**Dilshod uchun (kechqurun, ~15 daqiqa + build vaqti)** — VS Code terminal:
1. `cd C:\Users\user\Desktop\Typhoon\apps\driver-app`
2. `npx expo install expo-task-manager expo-constants`
3. Claude'ga "o'rnatdim" deb yozish — `app.json` dagi R8 qoidalari o'chmaganini Claude tekshiradi.
4. Firebase kaliti (FCM V1) yuklanmagan bo'lsa: `npx eas-cli credentials -p android` (kecha yozilgan tartibda).
5. `npx eas-cli build -p android --profile preview` → emulyator savoliga `n`.
6. APK'ni o'rnatish → Online → ikki ruxsat: **Bildirishnoma — Ruxsat**, **Joylashuv — Har doim ruxsat**.
7. Ilovani yig'ib qo'yish → Claude buyurtma yuboradi → "Yangi buyurtma 🚕" kelishi kerak.
8. Mijoz ilovasi: `cd ..\customer-app` → `npx expo install expo-notifications expo-device expo-constants react-native-svg` (24-noyabrdan qolgan; `react-native-svg` siz mijoz APK'si yig'ilmaydi) → Claude'ga ayt, `app.json` tekshiriladi → `npx eas-cli build -p android --profile preview`.
9. `git add .` → `git commit -m "Kun 7: fonda joylashuv, mashina rasmi"` → `git push`

## 2026-11-24 (6-kun) — Dilshod uyda emas, ruxsatsiz ishlar

**Qilindi (Claude, masofadan)**
- 23-noyabr ishi ko'rib chiqildi va shu yerga yozildi (log'ga tushmay qolgan edi):
  - `008_push.sql` — haydovchiga taklif yozilishi bilan Expo Push orqali telefonga "Yangi buyurtma 🚕" xabari (ilova yopiq bo'lsa ham).
  - Driver app: `expo-notifications`, "offers" kanali (MAX importance), push token bazaga yoziladi; xabarni bosganda taklif tekshiriladi.
  - `app.json`: Google Maps API kaliti qo'shildi; APK yopilish xatosi uchun WorkManager/Room ProGuard qoidalari.
- 008 tekshirildi: ishlatilgan ustunlar (`ride_offers.distance_m`, `rides.pickup_address`, `dispatch_offer_seconds()`) 001/002 da bor ✅.
- **Xavfsizlik tuzatish:** `.gitignore` ga Firebase admin kaliti (`*firebase-adminsdk*.json`) va ildizdagi `google-services.json` qo'shildi. Ular hali git'ga kirmagan (index tekshirildi ✅), lekin keyingi `git add .` ularni qo'shib yuborardi.

**Test qilinmagan**
- 23-noyabr o'zgarishlari git'ga commit qilinmagan (oxirgi commit 22-noyabr).
- Push telefonda sinalganmi — noma'lum. APK yopilish muammosi hal bo'lganmi — noma'lum.

**Dilshod uchun (uyga kelganda)**
- [ ] Push va APK holatini aytish: telefonda ishladimi?
- [ ] 008 Supabase'da o'rnatilganmi? `pg_net` yoqilganmi?
- [ ] `git status` → admin kaliti ro'yxatda yo'qligini ko'rish → `git add .` → `git commit -m "Kun 5: push bildirishnoma"` → `git push`
- [ ] Google Cloud'da Maps API kalitini cheklash: Android apps → `uz.typhoon.driver` + SHA-1 (kalit `app.json` ichida, APK'dan ko'rinadi).

**Qilindi — 2-qism (18:30, kod)**
- `supabase/migrations/009_ride_push.sql` — safar holati o'zgarganda push:
  - Mijozga: "Haydovchi topildi 🚕 (oq Cobalt · 80 A 123 AA)", "Haydovchi yetib keldi", "Safar yakunlandi — to'lov X so'm", "Haydovchi topilmadi", "Haydovchi bekor qildi — boshqasi qidirilmoqda".
  - Haydovchiga: "Mijoz buyurtmani bekor qildi".
  - `send_push()` umumiy funksiya; ilovalar uni to'g'ridan-to'g'ri chaqira olmaydi (spam himoyasi).
- **Customer app:** push ro'yxatdan o'tish (birinchi buyurtmada ruxsat so'raydi), "Safar holati" kanali; fondan qaytganda / push bosilganda buyurtma holati serverdan qayta o'qiladi; **"Tarix"** tugmasi — oxirgi 20 safar (sana, manzil, holat, narx, km).
- **Customer app:** yangi `app.config.js` — `google-services.json` bo'lsagina Firebase'ni ulaydi (fayl yo'q bo'lsa ham build buzilmaydi).
- **Driver app — xato tuzatildi:** `app.json` da `googleServicesFile` yo'q edi → APK'da push token olinmasdi ("Firebase not initialized"). Qo'shildi.
- **Driver app:** fondan qaytganda / push bosilganda safar holati qayta tekshiriladi (mijoz bekor qilgan bo'lsa darhol ko'rinadi); **"Safarlar tarixi"** — oxirgi 20 ta (narx, km, mijoz bahosi).

**Test qilindi**
- 009 lokal PostgreSQL'da: 7 ta push to'g'ri odamga, to'g'ri matn bilan ketdi; narx o'zgarishi va "Safarni boshlash" push yubormaydi; "Mijoz chiqmadi" da haydovchiga xabar ketmaydi; tokeni yo'q mijozga yuborilmaydi; oddiy foydalanuvchi `send_push` ni chaqira olmaydi ✅.
- Ikkala `App.tsx` TypeScript tekshiruvidan o'tdi ✅. Telefonda hali sinalmagan.

**Uyda shu tartibda (Dilshod):**
1. Customer app paketlari — VS Code terminal:
   `cd C:\Users\user\Desktop\Typhoon\apps\customer-app` → `npx expo install expo-notifications expo-device expo-constants react-native-svg`
2. Driver app: `cd ..\driver-app` → `npx expo install expo-constants` (kodda ishlatilgan, package.json'da yo'q edi).
3. Supabase → SQL Editor → `009_ride_push.sql` ni ishga tushirish (008 o'rnatilgan bo'lishi kerak).
4. Firebase Console → loyiha `valiant-sanctum-515514-s8` → Android app qo'shish: `uz.typhoon.customer` → `google-services.json` ni `apps/customer-app/` ga qo'yish.
5. expo.dev → customer-app → Credentials → Android → FCM V1 service account kalitini yuklash (driver-app'ga qilgandek).
6. Ikkala APK'ni qayta yig'ish: `eas build -p android --profile preview`.
7. Test: buyurtma berib, mijoz ilovasini yopish → haydovchi "Keldim" bossa mijozga push keladimi?

**Qilindi — 3-qism (18:40): mashina rasmi**
- Mijoz ilovasida haydovchi mashinasining modeli va rangi endi **so'z bilan aytilmaydi**: 3D ko'rinishdagi rasm chiqadi (soya, yaltiroq, disklar). Kuzov shakli modelga qarab (sedan / hatchback / Damas), rangi haydovchi mashinasining rangiga bo'yaladi. Ostida davlat raqami (xavfsizlik uchun qoldi).
- Fayllar: `apps/customer-app/src/components/CarView.tsx`, `carShapes.ts`.
- Push matnidan ham model/rang olib tashlandi: "80 A 123 AA raqamli mashina sizga kelmoqda".
- `supabase/admin/add_driver.sql` — qaysi rang/model nomlari tanilishi yozildi.
- Test: 8 ta rang/model kompyuterda chizib ko'rildi ✅; 009 qayta test ✅; TypeScript ✅. Telefonda hali sinalmagan.
- **Uyda qo'shimcha:** `apps/customer-app` da `npx expo install react-native-svg`.
- Bu haqiqiy aylantiriladigan 3D emas (har bir model uchun 3D fayl, litsenziya va katta APK kerak bo'lardi) — 3D ko'rinishdagi chizma.

**Qilindi — 4-qism (18:50): foto-realistik mashina rasmi (tayyorgarlik)**
- Dilshod chizmani rad etdi → foto-realistik rasm tanlandi (Yandex Go kabi).
- `CarView.tsx`: avval `assets/cars/<model>_<rang>.webp` rasmini qidiradi; yo'q bo'lsa chizma ko'rsatadi (hozircha rasmlar yo'q).
- `tools/render_cars.py` — Blender skripti: 3D modeldan 13 rangda rasm chiqaradi (shaffof fon, yerda soya, 3/4 burchak, RTX GPU bilan) va `assets/cars/index.ts` ni avtomatik yozadi. **Blender bu muhitda yo'q — skript hali ishga tushirib ko'rilmagan.**
- `.gitignore`: `tools/car_models/` (litsenziyali 3D fayllar git'ga kirmaydi).

**3D model topish (Dilshod):**
- Tekin va sifatli Cobalt 2012+/Nexia 3/Gentra modellari deyarli yo'q (CGTrader'dagi tekin "Cobalt"lar — boshqa, o'ylab topilgan mashinalar).
- Pullik variantlar: hum3d.com, 3dcadbrowser.com, cgtrader.com. **Litsenziya "Royalty Free" bo'lishi shart** ("Editorial" — ilovada ishlatib bo'lmaydi).
- Boshlash uchun 2–3 model yetarli: Cobalt, Nexia 3, Gentra (Qorako'l taksilarida eng ko'p uchraydiganlari — Dilshod tasdiqlasin).
- Format: .glb (eng qulay) yoki .fbx/.obj → `tools/car_models/cobalt.glb` kabi nom bilan.

**Rasm chiqarish (Dilshod, model olingach):**
1. Blender o'rnatish (bepul): blender.org
2. Sinov: `& "C:\Program Files\Blender Foundation\Blender 4.2\blender.exe" -b -P tools\render_cars.py -- --only cobalt --colors oq`
3. `apps/customer-app/assets/cars/cobalt_oq.webp` ni ochib ko'rish → Claude'ga yuborish (burchak/rang noto'g'ri bo'lsa `cobalt.json` bilan sozlaymiz).
4. To'g'ri bo'lsa — barcha ranglar: `... -b -P tools\render_cars.py`

## 2026-11-22 (4-kun)

**Qilindi (Dilshod kelguncha, ruxsatsiz ishlar)**
- `006_ratings_earnings.sql` — mijoz haydovchini 1–5 yulduz bilan baholaydi (`rate_ride`), haydovchi reytingi oxirgi 100 baho o'rtachasi; haydovchi daromadi bugun/hafta (`driver_earnings`, Toshkent vaqti).
- **Customer app:** safar tugagach "To'lov: X so'm" + 5 yulduzli baholash ekrani va izoh.
- **Driver app:** "Bugun / Bu hafta / Reyting" kartasi (offline va kutish ekranida).
- Ikkala ilova: sozlama xato bo'lsa yopilib qolmaydi — ekranda sababini ko'rsatadi (APK muammosini topishga ham yordam beradi).

**Test qilindi**
- 006 lokal PostgreSQL'da: daromad yig'indisi to'g'ri (9 900), o'rtacha reyting 4.5, ikki marta baho va begona baho rad etildi ✅.
- Ilovalar: TypeScript sintaksis tekshiruvi o'tdi; telefonda hali sinalmagan.
- 006 Supabase'ga hali o'rnatilmagan (brauzer ruxsati kerak).

**Navbatda**
- APK yopilish sababi: `adb logcat` (Dilshod telefonni ulaydi).
- 006 ni Supabase'ga o'rnatish.
- Google Maps API kaliti.

## 2026-11-21 (3-kun)

**Qilindi**
- `supabase/migrations/003_app_support.sql` — ilovalar uchun lat/lng ustunlari, mijoz izohi (`pickup_note`), haydovchi taklif kelgan buyurtmani ko'rishi, mijoz va haydovchi bir-birining ism/telefonini faqat o'z safarida ko'rishi.
- Ikkala ilova Supabase'ga ulandi (`src/lib/supabase.ts`, `.env.example`):
  - **Customer app:** avtomatik kirish (SMS'siz), birinchi buyurtmada ism + telefon, izoh maydoni, buyurtma yuborish, "Haydovchi qidirilmoqda", haydovchi mashinasi/raqami, xaritada haydovchi 🚕 jonli, qo'ng'iroq, bekor qilish.
  - **Driver app:** login/parol, online/offline, joylashuvni bazaga yuborish, jonli takliflar + 15 s taymer, qabul/rad, "Yo'l ko'rsat" (Yandex/Google), mijozga qo'ng'iroq, Keldim → Boshlash → Yakunlash, mijoz bekor qilsa xabar.
- `supabase/admin/add_driver.sql` — yangi haydovchi qo'shish shabloni.

**Kunduzgi qism: birinchi haqiqiy buyurtma 🎉**
- Supabase loyihasi `typhoon` yaratildi (Free, eu-west-1); 001, 002, 003 o'rnatildi va tekshirildi; anonymous sign-in yoqildi.
- Haydovchi `driver1@typhoon.uz` qo'shildi va tasdiqlandi (test mashina: oq Cobalt, 80 A 123 AA).
- Xato topildi va tuzatildi: bir joyda turgan haydovchining joylashuvi yangilanmay, dispatch uni "eskirgan" deb o'tkazib yuborardi → driver app endi har 20 s signal yuboradi.
- **Birinchi buyurtma serverda:** mijoz Dilshod → dispatch 12 m dagi haydovchiga taklif yubordi → haydovchi 8 soniyada qabul qildi (11:26:08). Ikkala ilova telefonda ishladi ✅.

**Narx va taksometr ✅**
- Tarif: 3000 so'm boshlang'ich + 1 km uchun 1100 so'm (kechasi 22:00–06:00: 1250), 100 so'mgacha yaxlitlanadi (`004_pricing.sql`, `005_base_fare.sql`). 1100/1250 = kunduzi/kechasi — taxmin, Dilshod tasdiqlashi kerak.
- Haydovchi ilovasida jonli taksometr; yakuniy narxni server hisoblaydi; mijoz ilovasida tarif va yakuniy to'lov ko'rinadi.
- **To'liq safar testi:** qabul 11:44:40 → yakun 11:48:18, 155 m, **3 200 so'm** (3000 + 155 m × 1100 = 3170 → 3200) ✅.
- O'rganilgan saboq: test safari "Yakunlash"gacha bormasa haydovchi "band" qoladi.

**Tushdan keyin: APK (to'xtagan joy) ⏸**
- `eas.json` ikkala ilovaga qo'shildi (preview = APK, Supabase kalitlari ichida).
- Driver app APK EAS'da yig'ildi ✅. Oxiridagi `adb` xatosi — faqat emulyatorga o'rnatish qadami (keyingi safar "Install on emulator?" → `n`).
- **Muammo:** APK telefonda ochilishi bilan yopilyapti. Sababi hali aniqlanmagan.
- `adb` o'rnatildi (`C:\platform-tools`). Telefon: Redmi Note 12 Pro, USB debugging yoqildi.

**Kechqurun shu yerdan davom:**
1. Telefonni ulash → USB oynasida "Take no action" → telefonda "USB orqali tuzatishga ruxsat" → OK.
2. Terminal: `C:\platform-tools\adb.exe devices; C:\platform-tools\adb.exe logcat -c; C:\platform-tools\adb.exe logcat -v brief AndroidRuntime:E ReactNativeJS:V ReactNative:V *:S`
3. Typhoon Driver'ni ochish → terminaldagi xatoni Claude'ga yuborish.
4. Taxmin (tasdiqlanmagan): Google Maps API kaliti yo'qligi. Google Cloud'da kalit olish kerak (billing/karta — Dilshod).
5. Keyin: customer-app APK, ikkala APK'ni Google kaliti bilan qayta yig'ish.

**Test qilindi**
- 003 migratsiya va xavfsizlik qoidalari lokal PostgreSQL'da ✅ (haydovchi taklifdagi buyurtmani ko'radi; begona ko'rmaydi; mijoz haydovchi profilini faqat qabuldan keyin ko'radi; mijoz rolini o'zgartira olmaydi).
- Ilova kodi telefonda hali test qilinmagan — Supabase loyihasi kerak.

**Dilshod uchun**
- [ ] Supabase loyihasi + 001, 002, 003 ni ishga tushirish
- [ ] Anonymous sign-in'ni yoqish
- [ ] Ikkala ilovaga paketlar va `.env`
- [ ] 2 telefonda birinchi haqiqiy buyurtma testi
- [ ] `git push`

## 2026-11-20 (2-kun)

**Qilindi**
- `supabase/migrations/001_init.sql` — ma'lumotlar bazasi: `profiles`, `drivers`, `rides`, `ride_offers`; eng yaqin haydovchini topish funksiyasi; RLS xavfsizlik; Realtime.
- `docs/MASTER_PLAN.md` — to'liq vizyon (taxi, AI dispatcher, intercity, courier, cargo, dron, biznes model, brend, intro, bosh ofis) — hech narsa unutilmasligi uchun.
- `docs/MODULES.md` — har bir modul nima qiladi, oddiy tilda.
- `LICENSE` (proprietary) va README'ga himoya ogohlantirishi.

**Test qilindi**
- Baza sxemasi lokal PostgreSQL'da ishga tushirildi (PostGIS o'rniga sodda geometriya bilan): eng yaqin haydovchi to'g'ri tanlanadi; offline, tasdiqlanmagan va avval taklif olgan haydovchilar chiqarib tashlanadi; haydovchi o'zini "approved" qila olmaydi; mijoz boshqalarning ma'lumotini ko'rmaydi. ✅
- Haqiqiy Supabase'da hali ishga tushirilmagan.

**Kechki qism: Dispatch v1**
- `supabase/migrations/002_dispatch.sql` — eng yaqin haydovchiga 15 s taklif, rad/javobsiz → keyingisi, 3 → 6 km, `no_driver`; haydovchi javobi, bekor qilish, safar bosqichlari (keldi → yo'lda → tugadi); har 5 s muddati o'tgan takliflarni tekshirish (pg_cron).
- 8 ta stsenariy lokal PostgreSQL'da test qilindi — hammasi ✅ (batafsil: `docs/TRAINING.md`, 2-dars).
- `docs/TRAINING.md` — 1-dars (ma'lumotlar bazasi) va 2-dars (dispatch), mashqlar bilan.

**Dilshod uchun**
- [ ] `git add .` → `git commit -m "Kun 2: database va dispatch"` → `git push`
- [ ] GitHub repo'ni Private qilish
- [ ] supabase.com da akkaunt ochish
- [ ] Ilovada "Sputnik" bosilganda xarita ko'rinadimi — javob berish

## 2026-11-19 (1-kun)

**Qilindi:** stack tanlandi; papka tartiblandi (eski kod `_old/`); README, .gitignore, CLAUDE.md, ROADMAP; customer-app (Expo SDK 58) — xarita, GPS, markaziy pin, sputnik, manzilni aniqlash.
**Test qilindi:** telefonda ishladi — GPS ±20 m, manzil "Toshkent ko'cha, 117, Stantsiya-Karakul" aniqlandi ✅. Muammo: xarita foni qora (tiles yuklanmayapti) — tekshirilmoqda.
**Hal qilingan muammolar:** PowerShell skript ruxsati; Wi-Fi/firewall (8081 port ochildi).
