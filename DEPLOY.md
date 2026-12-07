# Billur Bakery: ishga tushirish

Loyiha uch qismdan iborat:

| Qism | Qayerda | Vazifasi |
|---|---|---|
| Mini app va admin panel | Vercel (statik sahifalar) | `/` mijozlar uchun, `/admin` xodimlar uchun |
| `/api/*` | Vercel (serverless) | Telegram orqali kirishni tekshirish, buyurtmani hisoblash va saqlash, xabar yuborish |
| Bot | Vercel (webhook, `api/bot.js`) | `/start`, til, «Buyurtmalarim», «Menyu» tugmasi |

Firebase sozlanmaguncha (`src/config/firebase.ts` da `null`) ilova sinov rejimida ishlaydi:
hamma maʼlumot bitta brauzerda, server kerak emas.

---

## Holat (2026-12-05)

- Firebase loyihasi: **`uj-vision-kiyimdokon`** (eski kiyim doʻkoni loyihasi qayta ishlatildi; eski maʼlumotlar
  egasining roziligi bilan zaxirasiz oʻchirildi). Firestore joylashuvi `nam5` (AQSh).
- Qoidalar va namuna katalog yozildi (`node tools/fb_admin.mjs <kalit.json> rules|seed`). Storage yopiq.
- Web sozlama: `src/config/firebase.ts`. Kalit: loyiha papkasidagi `*firebase-adminsdk*.json` (git'ga tushmaydi).
- Server (`api/`) haqiqiy bazada sinaldi. Lokal `vite` serverida `/api` yoʻq: buyurtma berish va
  holat tugmalari faqat Vercel'da ishlaydi.
- Hosting'da eski sayt (`uj-vision-kiyimdokon.web.app`) qolgan, u endi maʼlumotsiz.

## 1. Firebase loyihasi (yangi loyiha kerak boʻlsa)

1. https://console.firebase.google.com → **Add project** → nomi, masalan `billur-bakery`.
   Google Analytics shart emas.
2. **Build → Firestore Database → Create database**. Joylashuv: `eur3` yoki `europe-west`
   (Oʻzbekistonga eng yaqin). Rejim: **production**.
3. **Build → Authentication → Get started → Sign-in method → Email/Password → Enable**.
   (Xodimlar admin panelga shu bilan kiradi. Mijozlar Telegram orqali kiradi, ular uchun alohida narsa yoqilmaydi.)
4. **Project settings (⚙️) → General → Your apps → Web (`</>`)** → nomi `billur-web` → Register.
   Chiqqan `firebaseConfig` obyektini menga yuboring yoki `src/config/firebase.ts` ga oʻzingiz qoʻying.
   Bu qiymatlar maxfiy emas.
5. **Project settings → Service accounts → Generate new private key**. JSON fayl yuklanadi.
   **Bu maxfiy kalit.** Uni chatga yubormang. Loyiha papkasiga qoʻying
   (`*firebase-adminsdk*.json` nomi git'ga tushmaydi) va menga "qoʻydim" deb yozing.

## 2. Qoidalar va namuna maʼlumotlar

Firebase Console → Firestore → **Rules** → [`firestore.rules`](./firestore.rules) mazmunini joylab **Publish**.
(Bu kompyuterda `firebase` buyrugʻi ishlamaydi: npm oʻrnatilmagan, shuning uchun qoʻlda.)

Birinchi xodim hisobi:

```powershell
node scripts/create-staff.mjs sizning@email.com "Kuchli-Parol-123" "Ismingiz"
```

Keyin `/admin` ga shu email bilan kirib, **Sozlamalar → Namuna katalogni yozish** ni bosing.
Shundan keyin katalogni admin paneldan oʻzgartirasiz.

## 3. GitHub

Yangi **private** repozitoriy oching (masalan `billur-bakery`) va manzilini menga yuboring.
Kod yuklanadi; `.env`, `bot/.env`, kalit fayllari va `node_modules` yuklanmaydi (`.gitignore`).

## 4. Vercel

1. https://vercel.com → **Add New → Project** → GitHub repozitoriyni tanlang.
   Framework: **Vite** (avtomatik aniqlanadi). Build va output sozlamalari `vercel.json` da.
2. **Settings → Environment Variables** (Production, Preview, Development uchun):

| Nomi | Qiymati |
|---|---|
| `BOT_TOKEN` | @BotFather bergan token (`bot/.env` dagi bilan bir xil) |
| `FIREBASE_SERVICE_ACCOUNT` | service account JSON faylining **butun matni** |
| `ADMIN_IDS` | xodimlarning Telegram ID'lari, vergul bilan (hozir `7203124812`) |
| `ADMIN_CHAT_ID` | ixtiyoriy: buyurtmalar boradigan guruh ID'si |
| `ADMIN_PANEL_URL` | `https://<domen>/admin` (xabardagi tugma uchun) |

3. **Deploy**. Env oʻzgartirilsa, qayta deploy qilish kerak.

## 5. Telegram

1. @BotFather → `/mybots` → bot → **Bot Settings → Menu Button** → URL: `https://<domen>/`
2. `bot/.env` da `MINI_APP_URL=https://<domen>/` va `ADMIN_PANEL_URL=https://<domen>/admin`,
   keyin botni qayta ishga tushiring: `python bot/bot.py`.
3. ⚠️ Joriy token chatda ochiq yozilgan. Ishga chiqishdan oldin @BotFather → **API Token → Revoke**,
   yangisini `bot/.env` va Vercel'dagi `BOT_TOKEN` ga yozing.

## 5a. Bot Vercel'da (webhook)

Bot alohida server talab qilmaydi: Telegram har bir xabarni `https://<domen>/api/bot` ga yuboradi
(`api/bot.js`). Ulash va «Menyu» tugmasini mini app'ga bogʻlash:

```powershell
node tools/bot_webhook.mjs set https://billur-bakery.vercel.app
```

Holatini koʻrish: `node tools/bot_webhook.mjs info`. Botni kompyuterda (`python bot/bot.py`) ishlatmoqchi
boʻlsangiz, avval `node tools/bot_webhook.mjs delete`. Bot tokeni almashtirilsa: Vercel'dagi `BOT_TOKEN`,
`bot/.env` ni yangilang, qayta deploy qiling va `set` ni yana ishga tushiring.

## 5b. Kuryerlar

1. Kuryer botga `/start` va `/id` yozadi, raqamini sizga beradi.
2. Admin panel → **Kuryerlar** → **Yangi kuryer**: Telegram ID, ism, telefon.
3. Kuryer botdagi «Menyu» ni bosadi: mini app unga kuryer ekranini ochadi. **Smena**ni yoqadi.
4. Admin yetkazib berish buyurtmasini **Qabul qilish** bilan tasdiqlaganda, smenadagi kuryerlarga Telegram xabari
   boradi. Buyurtma oynasida aniq bir kuryerni ham tanlash mumkin: shunda xabar faqat unga boradi.
5. Kuryer «Olaman» → «Yetib keldim» → «Yetkazdim» (2 soniya bosib turiladi). Mijoz har qadamda xabar oladi
   va buyurtma sahifasida kuryerni xaritada koʻradi. Naqd pul kuryerda qoladi, u «Kassaga topshirdim» bosadi,
   admin **Kuryerlar** sahifasida «Pulni oldim» bilan tasdiqlaydi.

Lokal sinov (server va Telegram'siz): `http://localhost:5173/?local&courier`.

## 5c. Kunlik hisobot, baholar, yetkazish hududi

- **Kunlik hisobot**: Vercel Cron har kuni 17:00 UTC (Toshkent 22:00) da `/api/report` ni chaqiradi, bot
  xodimlar chatiga kun yakunini yuboradi. Bepul (Hobby) tarifda Vercel uni shu soat ichida istalgan daqiqada
  ishga tushirishi mumkin. Hisobot kuniga bir marta ketadi (`reports/<sana>` hujjati eslab qoladi).
  Ixtiyoriy: Vercel'ga `CRON_SECRET` qoʻshilsa, faqat Vercel'ning oʻz chaqiruvi qabul qilinadi.
- **Baho**: buyurtma yetkazilgach (yoki olib ketilgach) bot mijozdan 1–5 ⭐ soʻraydi. 1–3 yulduz boʻlsa,
  nima yoqmaganini soʻraydi; baho va izoh xodimlar chatiga, admin panelga (buyurtma, Analitika) va Excel'ga tushadi.
- **Yetkazish hududi**: faqat Toshkent shahri (`src/lib/zone.ts` va `api/_lib/zone.js`, OpenStreetMap chegarasi).
  Hududni yangilash: `python -I tools/tashkent_zone.py <geojson>` (buyruq fayl boshida yozilgan).
- **Chek (58 mm)**: admin panel → buyurtma → «Chek». Avtomatik chop etish qoʻngʻiroqcha menyusida yoqiladi;
  chop etish oynasisiz chiqarish uchun Chrome'ni `--kiosk-printing` bilan oching va termoprinterni asosiy qiling.

## 6. Tekshirish

- [ ] Telegram'da bot → «Menyu» → mini app ochiladi, katalog koʻrinadi
- [ ] Buyurtma berilganda xodimga xabar keladi, mijozga "qabul qilindi" xabari keladi
- [ ] Admin panelda buyurtma darhol paydo boʻladi (boshqa kompyuterda ham)
- [ ] Holat oʻzgartirilsa, mijozga Telegram'da xabar keladi va mini app'da yangilanadi
- [ ] Brauzerda (Telegram'siz) ochilsa, katalog koʻrinadi, buyurtma tugmasi "Telegram ichida oching" deydi

## Xatolarni qayerdan koʻrish

- API: Vercel → loyiha → **Logs** (`[orders]`, `[status]`, `[auth]` teglari)
- Bot: u ishlayotgan terminal oynasi
- Mini app: Telegram Desktop → mini app ustida oʻng tugma → Inspect

## Hozircha cheklovlar

- Bot Vercel'da: birinchi xabarga javob bir-ikki soniya kechikishi mumkin (sovuq ishga tushish).
- Rasmlar Firestore'da saqlanadi (bepul tarif uchun). Rasm 900 KB dan kichik boʻlishi kerak;
  admin panel yuklashda oʻzi kichraytiradi.
