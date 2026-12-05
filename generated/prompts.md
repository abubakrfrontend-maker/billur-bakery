# Billur Bakery: rasm promptlari

Yoʻnalish: A · Issiq Novvoyxona. Promptlar inglizcha (rasm modeli shunda aniqroq ishlaydi), ichida hech qanday yozuv soʻralmaydi: matnni ilova oʻzi qoʻyadi.

## Qanday ishlatiladi

1. ChatGPT'da har bir promptni alohida yuboring. Bitta toʻplam (masalan, 3 ta hero) bitta chatda yasalsa, uslub bir xil chiqadi.
2. Rasmni yuklab oling va `generated\raw\` papkasiga jadvaldagi nom bilan saqlang (`hero-1.png`, `patir.png`, ...).
3. Loyiha papkasida `python -I tools/process_images.py` ni ishga tushiring: skript rasmni kerakli nisbatga kesadi, oʻlchamini moslaydi va `public\img\` ga WebP qilib yozadi. Oxirida nima yetishmayotganini aytadi.

## Oʻlchamlar

Ilova 390 px kenglikdagi ekranga chizilgan, rasmlar 3 barobar zichlikda saqlanadi (telefon ekranlarida tiniq turishi uchun).

| Joy | Ekrandagi oʻlcham | Nisbat | Tayyor fayl | ChatGPT'dan soʻraladigan |
|---|---|---|---|---|
| Hero banner | 368 × 212 | 1,74 : 1 | 1104 × 636 | landscape 3:2, 1536 × 1024 |
| Aksiya banneri (rasm oʻng tomonda) | 213 × 95 | 2,25 : 1 | 640 × 285 | landscape 3:2, 1536 × 1024 |
| Mahsulot (sahifa 390 × 300, karta 173 × 130) | 4 : 3 | 1,33 : 1 | 1200 × 900 va 480 × 360 | landscape 3:2, 1536 × 1024 |

Kesilganda nima yoʻqoladi:

- **Hero:** 1536 × 1024 dan oʻrtadagi 1536 × 885 qoladi, yaʼni tepadan va pastdan 70 px dan kesiladi. Chap tomonning 45% ustiga matn va toʻq gradient tushadi, shuning uchun mahsulot oʻng yarmida turishi shart.
- **Aksiya banneri:** oʻrtadagi 1536 × 683 qoladi (tepadan va pastdan 170 px dan kesiladi). Rasmning chap cheti bej fonga erib ketadi.
- **Mahsulot:** oʻrtadagi 1365 × 1024 qoladi (chap va oʻngdan 85 px dan). Savatda kvadrat koʻrinadi, shuning uchun mahsulot markazda va atrofi boʻsh boʻlishi kerak.

---

## 1. Hero (3 ta rasm) · `hero-1`, `hero-2`, `hero-3`

Umumiy uslub (har bir promptga qoʻshilgan):

```
STYLE: professional food photography, dark moody bakery scene, dark walnut wood table, very dark brown background fading to near black (#0C0602), warm golden side light from the right, soft shadows, shallow depth of field, rich warm tones (brown, caramel, gold), photorealistic, no text, no letters, no logo, no watermark, no people, no hands.
FORMAT: landscape 3:2, 1536x1024.
COMPOSITION: the subject sits in the RIGHT half of the frame, vertically centred. The LEFT 45% of the frame is almost empty: only dark wood fading into near black, because a headline will be placed there. Keep the subject at least 10% away from the top and bottom edges, the image will be cropped to a wide 1.74:1 banner.
```

**hero-1** (Har kuni · Issiq non)

```
A round Uzbek patir flatbread with a stamped pattern in its centre, two golden butter croissants and a small rustic loaf on a round wooden board, a few wheat ears and a light dusting of flour around them.
STYLE: professional food photography, dark moody bakery scene, dark walnut wood table, very dark brown background fading to near black (#0C0602), warm golden side light from the right, soft shadows, shallow depth of field, rich warm tones (brown, caramel, gold), photorealistic, no text, no letters, no logo, no watermark, no people, no hands.
FORMAT: landscape 3:2, 1536x1024.
COMPOSITION: the subject sits in the RIGHT half of the frame, vertically centred. The LEFT 45% of the frame is almost empty: only dark wood fading into near black, because a headline will be placed there. Keep the subject at least 10% away from the top and bottom edges, the image will be cropped to a wide 1.74:1 banner.
```

**hero-2** (Bayramga · Tortlar)

```
A whole honey layer cake (medovik) on a dark ceramic cake stand, one slice cut and pulled slightly out to show the thin layers and cream, fine crumbs on top, a few walnuts and a small wooden honey dipper beside it.
STYLE: professional food photography, dark moody bakery scene, dark walnut wood table, very dark brown background fading to near black (#0C0602), warm golden side light from the right, soft shadows, shallow depth of field, rich warm tones (brown, caramel, gold), photorealistic, no text, no letters, no logo, no watermark, no people, no hands.
FORMAT: landscape 3:2, 1536x1024.
COMPOSITION: the subject sits in the RIGHT half of the frame, vertically centred. The LEFT 45% of the frame is almost empty: only dark wood fading into near black, because a headline will be placed there. Keep the subject at least 10% away from the top and bottom edges, the image will be cropped to a wide 1.74:1 banner.
```

**hero-3** (Bepul · Yetkazish)

```
A plain kraft paper bakery bag with a baguette sticking out and an open kraft box filled with fresh pastries (croissants, cinnamon rolls, triangular samsa), a little steam rising from the pastries. The bag and box are plain, with no print.
STYLE: professional food photography, dark moody bakery scene, dark walnut wood table, very dark brown background fading to near black (#0C0602), warm golden side light from the right, soft shadows, shallow depth of field, rich warm tones (brown, caramel, gold), photorealistic, no text, no letters, no logo, no watermark, no people, no hands.
FORMAT: landscape 3:2, 1536x1024.
COMPOSITION: the subject sits in the RIGHT half of the frame, vertically centred. The LEFT 45% of the frame is almost empty: only dark wood fading into near black, because a headline will be placed there. Keep the subject at least 10% away from the top and bottom edges, the image will be cropped to a wide 1.74:1 banner.
```

---

## 2. Aksiya bannerlari (3 ta rasm) · `promo-1`, `promo-2`, `promo-3`

Bu yerda fon och bej boʻlishi shart: banner rangi `#EAD6C3`, rasm unga qoʻshilib ketadi.

**promo-1** (20% chegirma)

```
A slice of chocolate cake and three pastel macarons on a small beige ceramic plate.
STYLE: professional food photography on a seamless warm beige background, exact colour #EAD6C3, soft daylight from the left, soft natural shadow under the object, photorealistic, no text, no logo, no watermark, no people, no hands.
FORMAT: landscape 3:2, 1536x1024.
COMPOSITION: one compact subject in the centre, about 45% of the frame height, vertically centred. Plain beige everywhere else, especially the left third. The image will be cropped to a 2.25:1 strip, so nothing important in the top and bottom 17%.
```

**promo-2** (birinchi buyurtma · 10%)

```
A small open kraft gift box with a satin ribbon, two butter croissants and a cinnamon roll inside.
STYLE: professional food photography on a seamless warm beige background, exact colour #EAD6C3, soft daylight from the left, soft natural shadow under the object, photorealistic, no text, no logo, no watermark, no people, no hands.
FORMAT: landscape 3:2, 1536x1024.
COMPOSITION: one compact subject in the centre, about 45% of the frame height, vertically centred. Plain beige everywhere else, especially the left third. The image will be cropped to a 2.25:1 strip, so nothing important in the top and bottom 17%.
```

**promo-3** (bepul yetkazish)

```
A plain kraft paper bag lying on its side with a baguette and a croissant coming out of it.
STYLE: professional food photography on a seamless warm beige background, exact colour #EAD6C3, soft daylight from the left, soft natural shadow under the object, photorealistic, no text, no logo, no watermark, no people, no hands.
FORMAT: landscape 3:2, 1536x1024.
COMPOSITION: one compact subject in the centre, about 45% of the frame height, vertically centred. Plain beige everywhere else, especially the left third. The image will be cropped to a 2.25:1 strip, so nothing important in the top and bottom 17%.
```

---

## 3. Mahsulotlar (28 ta)

Ikki yoʻl bor:

- **A. Har bir mahsulot alohida (28 ta rasm).** Eng tiniq natija. Fayl nomi = mahsulot kodi (`patir.png`).
- **B. 2 × 2 toʻplam (7 ta rasm).** Tez, lekin har bir mahsulotga 768 × 512 toʻgʻri keladi: kartalarda tiniq, mahsulot sahifasida biroz yumshoq koʻrinadi. Fayl nomi `g1.png` … `g7.png`.

### A. Alohida rasm shabloni

`[SUBJECT]` oʻrniga quyidagi jadvaldan tavsifni qoʻying.

```
ONE product only: [SUBJECT].
STYLE: professional food photography, dark moody bakery scene, dark walnut wood table, very dark brown background fading to near black (#0C0602), warm golden side light from the right, soft shadows, shallow depth of field, rich warm tones (brown, caramel, gold), photorealistic, no text, no letters, no logo, no watermark, no people, no hands.
FORMAT: landscape 3:2, 1536x1024.
COMPOSITION: the product is centred, three-quarter view from slightly above, and fills about 55% of the frame width. The whole product is visible with empty space around it on all sides, because the image will be cropped to 4:3 and to a square.
```

| Fayl nomi | Mahsulot | [SUBJECT] |
|---|---|---|
| `patir` | Patir non | a round Uzbek patir flatbread, thick soft rim, flat centre with a stamped dotted pattern, glossy golden crust, sesame seeds |
| `tandir` | Tandir non | a round Uzbek tandoor flatbread (non), puffy rim, stamped centre, nigella seeds |
| `baget` | Baget | two French baguettes with a crisp scored crust, lying diagonally on a linen cloth |
| `donli` | Donli non | a multigrain loaf covered with sunflower, flax and sesame seeds, two slices cut |
| `kruassan` | Sariyogʻli kruassan | a golden flaky butter croissant on a small dark plate |
| `shok-kruassan` | Shokoladli kruassan | a croissant cut in half showing melted dark chocolate inside, drizzled with chocolate |
| `sinnabon` | Dolchinli bulochka | a cinnamon roll with white cream cheese icing dripping down the sides |
| `mayizli` | Mayizli bulochka | a soft round milk bun with raisins, shiny glazed top |
| `vatrushka` | Tvorogli vatrushka | a round vatrushka pastry with sweet cottage cheese filling in the centre, golden edges |
| `ponchik` | Ponchik | a fluffy round doughnut without a hole, dusted with powdered sugar |
| `somsa` | Goʻshtli somsa | two triangular Uzbek samsa pastries with flaky layered crust and sesame seeds, one broken open showing a meat and onion filling |
| `pirog` | Tovuqli pirog | a slice of chicken and mushroom pie with golden crust on a small plate |
| `xachapuri` | Pishloqli xachapuri | a boat-shaped Adjarian khachapuri with melted cheese and an egg yolk in the centre |
| `pirojki` | Kartoshkali pirojki | three oven-baked oval hand pies (pirozhki), golden and glossy, one broken open showing mashed potato filling |
| `medovik` | Medovik | a slice of honey layer cake (medovik) with many thin layers and cream, crumb topping, on a small plate |
| `napoleon` | Napoleon | a slice of Napoleon cake (mille-feuille) with puff pastry layers and custard, crumb topping |
| `shok-tort` | Shokoladli tort | a whole three-layer chocolate cake with glossy chocolate ganache drip, on a cake stand |
| `red-velvet` | Qizil baxmal | a slice of red velvet cake with white cream cheese frosting, on a small plate |
| `chizkeyk` | Chizkeyk | a slice of classic New York cheesecake with a biscuit base, on a small plate, one raspberry beside it |
| `ekler` | Ekler | two eclairs with glossy chocolate glaze on a small rectangular plate |
| `makaron` | Makaron toʻplami | an open gift box with six macarons in different pastel colours |
| `tiramisu` | Tiramisu | a square portion of tiramisu dusted with cocoa, on a small plate |
| `maffin` | Shokoladli maffin | a chocolate muffin with chocolate chunks in a white paper cup |
| `kukis` | Shokoladli kukis | a stack of three chocolate chip cookies, one leaning against the stack |
| `pechenye` | Yongʻoqli pechenye | a small pile of homemade walnut cookies in a kraft paper tray, a few walnuts beside it |
| `kapuchino` | Kapuchino | a cappuccino in a speckled ceramic cup with latte art, on a saucer, a few coffee beans beside it |
| `choy` | Limonli choy | a glass cup of black tea with a slice of lemon, a small honey jar beside it |
| `limonad` | Uy limonadi | a tall glass of homemade lemonade with lemon slices, mint leaves and ice |

### B. 2 × 2 toʻplam shabloni

```
A 2x2 grid of four separate food photos in one image. FORMAT: landscape 3:2, 1536x1024, four equal rectangles of exactly 768x512, no borders, no gaps, no captions, no text.
The same style in all four: professional food photography, dark moody bakery scene, dark walnut wood table, very dark brown background fading to near black (#0C0602), warm golden side light from the right, soft shadows, shallow depth of field, photorealistic, no logo, no watermark, no people, no hands.
In each rectangle ONE product, centred, three-quarter view from slightly above, with empty space around it; nothing crosses into a neighbouring rectangle.
Top left: [1]. Top right: [2]. Bottom left: [3]. Bottom right: [4].
```

| Fayl | 1 (chap tepa) | 2 (oʻng tepa) | 3 (chap past) | 4 (oʻng past) |
|---|---|---|---|---|
| `g1` | patir | tandir | baget | donli |
| `g2` | kruassan | shok-kruassan | sinnabon | mayizli |
| `g3` | vatrushka | ponchik | somsa | pirog |
| `g4` | xachapuri | pirojki | medovik | napoleon |
| `g5` | shok-tort | red-velvet | chizkeyk | ekler |
| `g6` | makaron | tiramisu | maffin | kukis |
| `g7` | pechenye | kapuchino | choy | limonad |

Har bir katakka A jadvalidagi `[SUBJECT]` tavsifini qoʻying.

---

## Jurnal

Yasalgan rasmlar shu yerga yoziladi: sana, fayl nomi, qaysi prompt, qayta yasalgan boʻlsa sababi.
