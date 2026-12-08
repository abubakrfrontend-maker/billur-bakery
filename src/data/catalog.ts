// Types of the shop data, and the sample data a fresh database starts with (see lib/db.ts).
// The app never reads these arrays directly: it reads the database, which the admin panel edits.
import type { IconName } from "../components/icons";

export type L = { uz: string; ru: string };
export interface ProductOption { id: string; name: L; price: number }
export interface Product {
  id: string; cat: string; name: L; desc: L; price: number; old?: number;
  rating: number; reviews: number; unit: L; badge?: "hit" | "new" | "sale"; popular?: boolean;
  opts?: ProductOption[];
  active?: boolean; // false hides the product from customers
  img?: string;     // uploaded photo (data URL now, a storage URL once the backend is connected)
  // optional facts for the product page (filled in the admin panel)
  long?: L;         // longer description; the short `desc` is the subtitle
  weight?: string;  // "150 g"
  kcal?: number;
  shelf?: number;   // keeps for this many days
}
export interface Category { id: string; icon: IconName; name: L; active?: boolean }
export interface Slide { id: string; img: string; accent: L; title: L; text: L; cta: L; to: string; active?: boolean }
export interface Promo {
  id: string; img: string; code: string; kind: "percent" | "delivery"; value: number; minTotal: number;
  weekendOnly?: boolean; firstOrderOnly?: boolean; tag: L; title: L; text: L; long: L; active?: boolean;
}
export interface Branch { id: string; name: L; addr: L; hours: string; lat?: number; lng?: number } // the point draws the route on the checkout map

export interface Settings {
  name: string; phone: string; deliveryFee: number; freeDeliveryFrom: number; minOrder: number;
  workHours: string; deliveryMinutes: number; open: boolean;
  loyaltyEvery?: number; // loyalty card: every N-th delivered order comes with a gift (0 = off)
  loyaltyGift?: L;       // what the gift is
}

const settings: Settings = {
  name: "Billur Bakery",
  phone: "+998 90 000 00 00", // placeholder until the real number arrives
  deliveryFee: 15000,
  freeDeliveryFrom: 150000,
  minOrder: 20000,
  workHours: "07:00 – 22:00",
  deliveryMinutes: 45,
  open: true,
  loyaltyEvery: 10,
  loyaltyGift: { uz: "tort boʻlagi", ru: "кусок торта" },
};

const categories: Category[] = [
  { id: "non", icon: "wheat", name: { uz: "Nonlar", ru: "Хлеб" } },
  { id: "shirin", icon: "croissant", name: { uz: "Shirin nonlar", ru: "Сдоба" } },
  { id: "pishiriq", icon: "sandwich", name: { uz: "Pishiriqlar", ru: "Выпечка" } },
  { id: "tort", icon: "cake", name: { uz: "Tortlar", ru: "Торты" } },
  { id: "desert", icon: "cake-slice", name: { uz: "Desertlar", ru: "Десерты" } },
  { id: "pechenye", icon: "cookie", name: { uz: "Pechenye", ru: "Печенье" } },
  { id: "ichimlik", icon: "cup-soda", name: { uz: "Ichimliklar", ru: "Напитки" } },
];

const DONA: L = { uz: "1 dona", ru: "1 шт" };
const BOLAK: L = { uz: "1 boʻlak", ru: "1 кусок" };
const P = (id: string, cat: string, uz: string, ru: string, dUz: string, dRu: string, price: number,
  extra: Partial<Product> = {}): Product => ({
  id, cat, name: { uz, ru }, desc: { uz: dUz, ru: dRu }, price, rating: 4.7, reviews: 120, unit: DONA, ...extra,
});
const cakeOpts = (slice: number, whole: number): ProductOption[] => [
  { id: "slice", name: { uz: "Boʻlak", ru: "Кусок" }, price: slice },
  { id: "whole", name: { uz: "Butun tort · 1,2 kg", ru: "Целый торт · 1,2 кг" }, price: whole },
];

const products: Product[] = [
  // Nonlar
  P("patir", "non", "Patir non", "Лепёшка патир", "Sariyogʻli, tandirda yopilgan yumshoq patir", "Мягкая сдобная лепёшка из тандыра", 9000,
    { rating: 4.9, reviews: 1240, badge: "hit", popular: true }),
  P("tandir", "non", "Tandir non", "Тандырная лепёшка", "Har kuni ertalab yopiladigan anʼanaviy non", "Традиционная лепёшка, печём каждое утро", 5000,
    { rating: 4.8, reviews: 2130 }),
  P("baget", "non", "Baget", "Багет", "Qarsildoq qobiqli fransuzcha baget", "Французский багет с хрустящей корочкой", 9000,
    { rating: 4.7, reviews: 386 }),
  P("donli", "non", "Donli non", "Зерновой хлеб", "Kungaboqar, zigʻir va kunjut urugʻlari bilan", "С семенами подсолнечника, льна и кунжута", 16000,
    { rating: 4.8, reviews: 412, badge: "new", unit: { uz: "450 g", ru: "450 г" } }),

  // Shirin nonlar
  P("kruassan", "shirin", "Sariyogʻli kruassan", "Сливочный круассан", "Qat-qat, tilla rang, ichi yumshoq", "Слоёный, золотистый, нежный внутри", 12000,
    { rating: 4.9, reviews: 968, badge: "hit", popular: true }),
  P("shok-kruassan", "shirin", "Shokoladli kruassan", "Круассан с шоколадом", "Ichida belgiyalik shokolad", "С бельгийским шоколадом внутри", 15000,
    { rating: 4.8, reviews: 743, popular: true }),
  P("sinnabon", "shirin", "Dolchinli bulochka", "Булочка с корицей", "Dolchin va qaymoqli krem bilan", "С корицей и сливочным кремом", 16000,
    { rating: 4.9, reviews: 1105, badge: "hit", popular: true }),
  P("mayizli", "shirin", "Mayizli bulochka", "Булочка с изюмом", "Sutli xamirdan, mayiz bilan", "Из молочного теста, с изюмом", 7000,
    { rating: 4.6, reviews: 298 }),
  P("vatrushka", "shirin", "Tvorogli vatrushka", "Ватрушка с творогом", "Yumshoq xamir, shirin tvorog", "Мягкое тесто и сладкий творог", 9000,
    { rating: 4.7, reviews: 344 }),
  P("ponchik", "shirin", "Ponchik", "Пончик", "Shakar upasi sepilgan havodor ponchik", "Воздушный пончик в сахарной пудре", 8000,
    { old: 10000, rating: 4.7, reviews: 520, badge: "sale" }),

  // Pishiriqlar
  P("somsa", "pishiriq", "Goʻshtli somsa", "Самса с мясом", "Qat-qat xamir, mol goʻshti va piyoz", "Слоёное тесто, говядина и лук", 10000,
    { rating: 4.9, reviews: 1876, badge: "hit", popular: true }),
  P("pirog", "pishiriq", "Tovuqli pirog", "Пирог с курицей", "Tovuq va qoʻziqorinli, bir boʻlak", "С курицей и грибами, один кусок", 14000,
    { rating: 4.7, reviews: 265, unit: BOLAK }),
  P("xachapuri", "pishiriq", "Pishloqli xachapuri", "Хачапури с сыром", "Issiq, choʻziluvchan pishloq bilan", "Горячий, с тягучим сыром", 24000,
    { rating: 4.8, reviews: 431, badge: "new" }),
  P("pirojki", "pishiriq", "Kartoshkali pirojki", "Пирожок с картошкой", "Duxovkada pishgan, yogʻsiz", "Печёный в духовке, без масла", 6000,
    { rating: 4.6, reviews: 612 }),

  // Tortlar
  P("medovik", "tort", "Medovik", "Медовик", "Asalli qatlamlar va smetanali krem", "Медовые коржи и сметанный крем", 22000,
    { rating: 4.9, reviews: 1320, badge: "hit", popular: true, unit: BOLAK, opts: cakeOpts(22000, 180000), weight: "150 g", kcal: 380, shelf: 3,
      long: { uz: "Yupqa asalli korjlar smetanali krem bilan qatlanadi va bir kecha dam oladi: shuning uchun ogʻizda erib ketadi.",
        ru: "Тонкие медовые коржи прослаиваются сметанным кремом и отдыхают ночь, поэтому торт тает во рту." } }),
  P("napoleon", "tort", "Napoleon", "Наполеон", "Qat-qat xamir va zavarnoy krem", "Слоёные коржи и заварной крем", 24000,
    { rating: 4.8, reviews: 874, unit: BOLAK, opts: cakeOpts(24000, 195000) }),
  P("shok-tort", "tort", "Shokoladli tort", "Шоколадный торт", "Uch qavat biskvit, shokoladli ganash", "Три бисквита и шоколадный ганаш", 240000,
    { old: 280000, rating: 4.9, reviews: 356, badge: "sale", unit: { uz: "1,5 kg", ru: "1,5 кг" } }),
  P("red-velvet", "tort", "Qizil baxmal", "Красный бархат", "Qizil biskvit va pishloqli krem", "Красный бисквит и сырный крем", 28000,
    { rating: 4.8, reviews: 590, unit: BOLAK }),
  P("chizkeyk", "tort", "Chizkeyk", "Чизкейк", "Klassik Nyu-York chizkeyki", "Классический нью-йоркский чизкейк", 30000,
    { rating: 4.9, reviews: 702, badge: "new", popular: true, unit: BOLAK }),

  // Desertlar
  P("ekler", "desert", "Ekler", "Эклер", "Vanilli krem va shokoladli glazur", "Ванильный крем и шоколадная глазурь", 12000,
    { rating: 4.8, reviews: 815, popular: true }),
  P("makaron", "desert", "Makaron toʻplami", "Набор макарон", "6 xil taʼm, sovgʻa qutisida", "6 вкусов в подарочной коробке", 54000,
    { rating: 4.9, reviews: 233, badge: "new", unit: { uz: "6 dona", ru: "6 шт" } }),
  P("tiramisu", "desert", "Tiramisu", "Тирамису", "Maskarpone, kofe va kakao", "Маскарпоне, кофе и какао", 32000,
    { rating: 4.9, reviews: 648, unit: { uz: "1 porsiya", ru: "1 порция" } }),
  P("maffin", "desert", "Shokoladli maffin", "Шоколадный маффин", "Shokolad boʻlakchalari bilan, yumshoq", "Мягкий, с кусочками шоколада", 13000,
    { rating: 4.7, reviews: 968, badge: "hit", popular: true }),

  // Pechenye
  P("kukis", "pechenye", "Shokoladli kukis", "Печенье с шоколадом", "Chetlari qarsildoq, oʻrtasi yumshoq", "Хрустящие края и мягкая серединка", 9000,
    { rating: 4.8, reviews: 540 }),
  P("pechenye", "pechenye", "Yongʻoqli pechenye", "Ореховое печенье", "Uy usulida, yongʻoq bilan", "Домашнее, с грецким орехом", 28000,
    { old: 32000, rating: 4.7, reviews: 187, badge: "sale", unit: { uz: "250 g", ru: "250 г" } }),

  // Ichimliklar
  P("kapuchino", "ichimlik", "Kapuchino", "Капучино", "Arabika donidan, sutli koʻpik bilan", "Из арабики, с молочной пенкой", 18000,
    { rating: 4.8, reviews: 1210, popular: true, unit: { uz: "300 ml", ru: "300 мл" } }),
  P("choy", "ichimlik", "Limonli choy", "Чай с лимоном", "Qora choy, limon va asal", "Чёрный чай, лимон и мёд", 10000,
    { rating: 4.6, reviews: 322, unit: { uz: "400 ml", ru: "400 мл" } }),
  P("limonad", "ichimlik", "Uy limonadi", "Домашний лимонад", "Limon, yalpiz va muz", "Лимон, мята и лёд", 15000,
    { rating: 4.7, reviews: 276, unit: { uz: "400 ml", ru: "400 мл" } }),
];

const slides: Slide[] = [
  { id: "s1", img: "hero-1", accent: { uz: "Har kuni", ru: "Каждый день" }, title: { uz: "Issiq non", ru: "Свежий хлеб" },
    text: { uz: "Tong sahardan yopilgan non va pishiriqlar dasturxoningizga.", ru: "Хлеб и выпечка с раннего утра к вашему столу." },
    cta: { uz: "Buyurtma berish", ru: "Заказать" }, to: "/catalog" },
  { id: "s2", img: "hero-2", accent: { uz: "Bayramga", ru: "К празднику" }, title: { uz: "Tortlar", ru: "Торты" },
    text: { uz: "Tugʻilgan kun va toʻylar uchun tortlarni bir kun oldin buyurtma qiling.", ru: "Торты на дни рождения и свадьбы: заказывайте за день." },
    cta: { uz: "Tortlarni koʻrish", ru: "Смотреть торты" }, to: "/catalog/tort" },
  { id: "s3", img: "hero-3", accent: { uz: "Bepul", ru: "Бесплатная" }, title: { uz: "Yetkazish", ru: "Доставка" },
    text: { uz: "150 000 soʻmdan boshlab buyurtmangizni 45 daqiqada yetkazamiz.", ru: "Заказы от 150 000 сум привезём за 45 минут." },
    cta: { uz: "Menyuni ochish", ru: "Открыть меню" }, to: "/catalog" },
];

const promos: Promo[] = [
  { id: "weekend", img: "promo-1", code: "SHIRIN20", kind: "percent", value: 20, minTotal: 60000, weekendOnly: true,
    tag: { uz: "Dam olish kunlari", ru: "По выходным" }, title: { uz: "20% chegirma", ru: "Скидка 20%" },
    text: { uz: "60 000 soʻmdan boshlab", ru: "На заказы от 60 000 сум" },
    long: { uz: "Shanba va yakshanba kunlari 60 000 soʻmdan boshlangan buyurtmalarga 20% chegirma.", ru: "По субботам и воскресеньям скидка 20% на заказы от 60 000 сум." } },
  { id: "first", img: "promo-2", code: "BILLUR10", kind: "percent", value: 10, minTotal: 0, firstOrderOnly: true,
    tag: { uz: "Birinchi buyurtma", ru: "Первый заказ" }, title: { uz: "10% chegirma", ru: "Скидка 10%" },
    text: { uz: "Tanishuv sovgʻasi", ru: "Подарок за знакомство" },
    long: { uz: "Birinchi buyurtmangizga 10% chegirma. Promokodni savatda kiriting.", ru: "Скидка 10% на первый заказ. Введите промокод в корзине." } },
  { id: "delivery", img: "promo-3", code: "YETKAZ", kind: "delivery", value: 0, minTotal: 50000,
    tag: { uz: "Hafta davomida", ru: "Всю неделю" }, title: { uz: "Bepul yetkazish", ru: "Доставка 0 сум" },
    text: { uz: "50 000 soʻmdan boshlab", ru: "На заказы от 50 000 сум" },
    long: { uz: "50 000 soʻmdan boshlangan buyurtmalarni bepul yetkazamiz.", ru: "Бесплатно доставим заказы от 50 000 сум." } },
];

const branches: Branch[] = [
  { id: "b1", name: { uz: "Markaziy filial", ru: "Центральный филиал" }, addr: { uz: "Namuna koʻchasi, 12-uy", ru: "ул. Намуна, дом 12" }, hours: "07:00 – 22:00" },
  { id: "b2", name: { uz: "Yangi shahar filiali", ru: "Филиал «Новый город»" }, addr: { uz: "Bogʻishamol koʻchasi, 45-uy", ru: "ул. Богишамол, дом 45" }, hours: "08:00 – 21:00" },
];

export const SEED = { settings, categories, products, slides, promos, branches };
