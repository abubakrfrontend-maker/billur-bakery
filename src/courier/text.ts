// Courier screens' texts, Uzbek and Russian (the courier's language is the app language).
import { useStore } from "../lib/store";

const uz = {
  title: "Kuryer", shiftOn: "Ishdaman", shiftOff: "Dam olyapman", shiftStarted: "Smena boshlandi. Yangi buyurtmalar sizga keladi.", shiftEnded: "Smena tugadi.",
  shiftHint: "Yangi buyurtma xabarlari faqat smenadagi kuryerlarga boradi.",
  tabNew: "Yangi", tabWay: "Yoʻlda", tabDone: "Bugun", navOrders: "Buyurtmalar", navProfile: "Profil",
  emptyNew: "Hozircha yangi buyurtma yoʻq", emptyNewOff: "Smenani yoqing: yangi buyurtmalar shu yerda chiqadi",
  emptyWay: "Yoʻldagi buyurtma yoʻq", emptyDone: "Bugun hali yetkazilmagan",
  take: "Olaman", taking: "Olinmoqda…", taken: "Buyurtma sizda. Yoʻlga chiqing!", takenOther: "Bu buyurtmani boshqa kuryer oldi", closed: "Buyurtma endi mavjud emas",
  assigned: "Sizga biriktirilgan", arrived: "Yetib keldim", arrivedDone: "Mijozga xabar berildi", arrivedConfirm: "Mijozga «Kuryer eshik oldida» xabari yuborilsinmi?",
  deliver: "Yetkazdim", deliverTitle: "Buyurtma №{no} yetkazildimi?", holdHint: "Tasdiqlash uchun tugmani 2 soniya bosib turing",
  holding: "Bosib turing… {n}", cashTake: "Mijozdan naqd oling", cardTake: "Toʻlov karta orqali (terminal)", delivered: "Yetkazildi. Rahmat!",
  cancel: "Bekor qilish", call: "Qoʻngʻiroq", navigate: "Yoʻl", items: "Tarkibi", customer: "Mijoz", recipient: "Qabul qiluvchi",
  address: "Manzil", comment: "Izoh", time: "Vaqt", asap: "Imkon qadar tez", todayAt: "Bugun, {t}", pay: "Toʻlov", cash: "Naqd", card: "Karta",
  problems: "Muammo", no_answer: "Javob bermayapti", no_address: "Manzil topilmadi", refused: "Rad etdi",
  problemConfirm: "«{p}» haqida adminga xabar berilsinmi?", problemSent: "Adminga xabar berildi", problemSentCustomer: "Adminga va mijozga xabar berildi",
  km: "{km} km", noLocation: "Joylashuv yoqilmagan: masofa koʻrinmaydi", locationOk: "Joylashuv yuborilmoqda",
  stats: "Statistika", today: "Bugun", week: "7 kun", month: "30 kun", deliveredN: "yetkazildi", total: "Jami: {n} ta",
  cashTitle: "Qoʻlimdagi naqd", cashNone: "Qoʻlingizda topshirilmagan pul yoʻq", cashHand: "Kassaga topshirdim", cashConfirm: "{sum} ({n} ta buyurtma) kassaga topshirildimi?",
  cashSent: "Admin tasdiqlashini kuting", cashPending: "Tasdiq kutilmoqda: {sum}", recent: "Oxirgi yetkazilganlar", toShop: "Doʻkonga oʻtish", toCourier: "Kuryer rejimiga qaytish",
  error: "Xatolik. Qayta urinib koʻring.", notCourier: "Siz kuryerlar roʻyxatida yoʻqsiz", newOrder: "Yangi buyurtma №{no}", open: "Ochish", refresh: "Yangilash",
} as const;

const ru: Record<keyof typeof uz, string> = {
  title: "Курьер", shiftOn: "На смене", shiftOff: "Отдыхаю", shiftStarted: "Смена началась. Новые заказы будут приходить вам.", shiftEnded: "Смена закончилась.",
  shiftHint: "Сообщения о новых заказах получают только курьеры на смене.",
  tabNew: "Новые", tabWay: "В пути", tabDone: "Сегодня", navOrders: "Заказы", navProfile: "Профиль",
  emptyNew: "Пока нет новых заказов", emptyNewOff: "Включите смену: новые заказы появятся здесь",
  emptyWay: "Нет заказов в пути", emptyDone: "Сегодня ещё ничего не доставлено",
  take: "Беру", taking: "Берём…", taken: "Заказ ваш. В путь!", takenOther: "Этот заказ взял другой курьер", closed: "Заказ больше недоступен",
  assigned: "Назначен вам", arrived: "Я на месте", arrivedDone: "Клиенту сообщили", arrivedConfirm: "Отправить клиенту «Курьер у двери»?",
  deliver: "Доставил", deliverTitle: "Заказ №{no} доставлен?", holdHint: "Удерживайте кнопку 2 секунды, чтобы подтвердить",
  holding: "Удерживайте… {n}", cashTake: "Получите наличные", cardTake: "Оплата картой (терминал)", delivered: "Доставлено. Спасибо!",
  cancel: "Отмена", call: "Позвонить", navigate: "Маршрут", items: "Состав", customer: "Клиент", recipient: "Получатель",
  address: "Адрес", comment: "Комментарий", time: "Время", asap: "Как можно скорее", todayAt: "Сегодня, {t}", pay: "Оплата", cash: "Наличные", card: "Карта",
  problems: "Проблема", no_answer: "Не отвечает", no_address: "Нет адреса", refused: "Отказ",
  problemConfirm: "Сообщить администратору: «{p}»?", problemSent: "Администратор уведомлён", problemSentCustomer: "Администратор и клиент уведомлены",
  km: "{km} км", noLocation: "Геолокация выключена: расстояние не видно", locationOk: "Местоположение отправляется",
  stats: "Статистика", today: "Сегодня", week: "7 дней", month: "30 дней", deliveredN: "доставлено", total: "Всего: {n}",
  cashTitle: "Наличные у меня", cashNone: "У вас нет несданных денег", cashHand: "Сдал в кассу", cashConfirm: "Сдать в кассу {sum} ({n} заказов)?",
  cashSent: "Ждите подтверждения администратора", cashPending: "Ждёт подтверждения: {sum}", recent: "Последние доставки", toShop: "Перейти в магазин", toCourier: "Вернуться в режим курьера",
  error: "Ошибка. Попробуйте ещё раз.", notCourier: "Вас нет в списке курьеров", newOrder: "Новый заказ №{no}", open: "Открыть", refresh: "Обновить",
};

export type CKey = keyof typeof uz;
export function useCT() {
  const { lang } = useStore();
  const dict: Record<CKey, string> = lang === "ru" ? ru : uz;
  return { lang, ct: (k: CKey, vars: Record<string, string | number> = {}) => Object.entries(vars).reduce((s, [a, b]) => s.replace(`{${a}}`, String(b)), dict[k]) };
}
