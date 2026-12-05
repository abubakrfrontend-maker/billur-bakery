"""All bot texts in Uzbek and Russian, and the order message builders."""
from html import escape

from config import SHOP_NAME, SHOP_PHONE, WORK_HOURS

T = {
    "uz": {
        "choose_lang": "Tilni tanlang · Выберите язык",
        "welcome": "Assalomu alaykum, <b>{name}</b>!\n\n<b>{shop}</b> botiga xush kelibsiz. Bu yerda issiq non, shirin pishiriqlar va tortlarga buyurtma berasiz.\n\nPastdagi «🥐 Menyu» tugmasini bosing.",
        "btn_menu": "🥐 Menyu",
        "btn_orders": "📦 Buyurtmalarim",
        "btn_contact": "📞 Aloqa",
        "btn_lang": "🌐 Til",
        "btn_phone": "📱 Telefon raqamni yuborish",
        "menu_soon": "Menyu tez orada shu tugma orqali ochiladi.",
        "open_menu": "Menyuni ochish",
        "open_menu_text": "Menyuni ochish uchun tugmani bosing 👇",
        "ask_phone": "Buyurtma holati haqida xabar berishimiz uchun telefon raqamingizni yuboring.",
        "phone_saved": "Rahmat, raqamingiz saqlandi: <b>{phone}</b>",
        "lang_set": "Til oʻzgartirildi: oʻzbekcha",
        "contact": "<b>{shop}</b>\n\n📞 {phone}\n🕒 Ish vaqti: {hours}",
        "no_orders": "Sizda hali buyurtma yoʻq. «🥐 Menyu» orqali birinchi buyurtmangizni bering.",
        "my_orders": "<b>Soʻnggi buyurtmalaringiz</b>",
        "order_no": "Buyurtma №{no}",
        "sum": "soʻm",
        "total": "Jami",
        "delivery": "Yetkazib berish",
        "pickup": "Olib ketish",
        "st_new": "🆕 Qabul qilindi",
        "st_cooking": "👩‍🍳 Tayyorlanmoqda",
        "st_way": "🚚 Yoʻlda",
        "st_ready": "🛍 Olib ketishga tayyor",
        "st_done": "✅ Yetkazildi",
        "st_given": "✅ Topshirildi",
        "st_cancelled": "❌ Bekor qilindi",
        "status_changed": "<b>Buyurtma №{no}</b>\nHolati: {status}",
        "order_received": "<b>Buyurtmangiz qabul qilindi!</b>\n\n{body}\n\nHolati oʻzgarsa, shu yerga xabar beramiz.",
        "your_id": "Sizning Telegram ID raqamingiz: <code>{id}</code>",
        "not_admin": "Bu buyruq faqat xodimlar uchun.",
    },
    "ru": {
        "choose_lang": "Tilni tanlang · Выберите язык",
        "welcome": "Здравствуйте, <b>{name}</b>!\n\nДобро пожаловать в бот <b>{shop}</b>. Здесь можно заказать свежий хлеб, выпечку и торты.\n\nНажмите кнопку «🥐 Меню» ниже.",
        "btn_menu": "🥐 Меню",
        "btn_orders": "📦 Мои заказы",
        "btn_contact": "📞 Контакты",
        "btn_lang": "🌐 Язык",
        "btn_phone": "📱 Отправить номер телефона",
        "menu_soon": "Скоро меню будет открываться по этой кнопке.",
        "open_menu": "Открыть меню",
        "open_menu_text": "Нажмите кнопку, чтобы открыть меню 👇",
        "ask_phone": "Отправьте номер телефона, чтобы мы могли сообщать о статусе заказа.",
        "phone_saved": "Спасибо, номер сохранён: <b>{phone}</b>",
        "lang_set": "Язык изменён: русский",
        "contact": "<b>{shop}</b>\n\n📞 {phone}\n🕒 Время работы: {hours}",
        "no_orders": "У вас пока нет заказов. Сделайте первый заказ через «🥐 Меню».",
        "my_orders": "<b>Ваши последние заказы</b>",
        "order_no": "Заказ №{no}",
        "sum": "сум",
        "total": "Итого",
        "delivery": "Доставка",
        "pickup": "Самовывоз",
        "st_new": "🆕 Принят",
        "st_cooking": "👩‍🍳 Готовится",
        "st_way": "🚚 В пути",
        "st_ready": "🛍 Готов к выдаче",
        "st_done": "✅ Доставлен",
        "st_given": "✅ Выдан",
        "st_cancelled": "❌ Отменён",
        "status_changed": "<b>Заказ №{no}</b>\nСтатус: {status}",
        "order_received": "<b>Ваш заказ принят!</b>\n\n{body}\n\nСообщим сюда, когда статус изменится.",
        "your_id": "Ваш Telegram ID: <code>{id}</code>",
        "not_admin": "Эта команда только для сотрудников.",
    },
}


def t(lang: str, key: str, **kw) -> str:
    text = T.get(lang, T["uz"]).get(key) or T["uz"][key]
    return text.format(shop=SHOP_NAME, phone=kw.pop("phone", SHOP_PHONE), hours=WORK_HOURS, **kw) if "{" in text else text


def labels(key: str) -> set[str]:
    """The same button in every language (to match what the user tapped)."""
    return {T[lang][key] for lang in T}


def money(n: float) -> str:
    return f"{int(round(n)):,}".replace(",", " ")


def status_text(lang: str, order: dict) -> str:
    st, pickup = order.get("status", "new"), order.get("mode") == "pickup"
    key = "st_ready" if st == "way" and pickup else "st_given" if st == "done" and pickup else f"st_{st}"
    return t(lang, key)


def _lines(lang: str, order: dict) -> str:
    rows = []
    for line in order.get("lines", []):
        name = (line.get("name") or {}).get(lang) or (line.get("name") or {}).get("uz") or "?"
        opt_name = line.get("optName") or (line.get("opt") if isinstance(line.get("opt"), dict) else None)
        opt = (opt_name or {}).get(lang) or (opt_name or {}).get("uz") if opt_name else None
        rows.append(f"• {line.get('qty', 1)} × {escape(name)}{' (' + escape(opt) + ')' if opt else ''} — {money(line.get('price', 0) * line.get('qty', 1))}")
    return "\n".join(rows)


def order_body(lang: str, order: dict) -> str:
    """Order summary for the customer."""
    parts = [f"<b>{t(lang, 'order_no', no=order.get('no'))}</b>", _lines(lang, order),
             f"<b>{t(lang, 'total')}: {money(order.get('total', 0))} {t(lang, 'sum')}</b>"]
    return "\n".join(p for p in parts if p)


def order_for_staff(order: dict) -> str:
    """New order message for the staff chat (always Uzbek)."""
    delivery = order.get("mode") == "delivery"
    place = escape(str(order.get("place", "")))
    time = "imkon qadar tez" if order.get("time") == "asap" else f"bugun, {escape(str(order.get('time')))}"
    pay = "naqd" if order.get("pay") == "cash" else "karta (terminal)"
    rows = [
        f"🆕 <b>Yangi buyurtma №{order.get('no')}</b>", "",
        _lines("uz", order), "",
        f"<b>Jami: {money(order.get('total', 0))} soʻm</b>" + (f" (chegirma {money(order['discount'])}, {escape(str(order.get('promo', '')))})" if order.get("discount") else ""),
        f"💳 Toʻlov: {pay}", "",
        f"👤 {escape(str(order.get('name', '')))}, {escape(str(order.get('phone', '')))}",
        f"{'🚚' if delivery else '🛍'} {place}",
        f"🕒 {time}",
    ]
    rcp = order.get("recipient") or {}
    if rcp.get("name"):
        rows.append(f"🎁 Qabul qiladi: <b>{escape(str(rcp['name']))}</b>, {escape(str(rcp.get('phone', '')))}")
    if order.get("comment"):
        rows.append(f"💬 {escape(str(order['comment']))}")
    if order.get("lat") is not None and order.get("lng") is not None:
        rows.append(f"📍 https://yandex.uz/maps/?pt={order['lng']},{order['lat']}&z=17&l=map")
    return "\n".join(rows)
