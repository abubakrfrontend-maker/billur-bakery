"""Billur Bakery Telegram bot (aiogram 3), for running on a computer or a server.

The live bot runs on Vercel instead (api/bot.js, webhook). Before starting this file, switch the
webhook off:  node tools/bot_webhook.mjs delete   (and back on with: node tools/bot_webhook.mjs set <site>).

Customers: /start, language, the mini app button, phone number, their orders, contacts.
Staff: a message for every new order, /id and /panel.
Run:  python bot/bot.py   (needs bot/.env with BOT_TOKEN, see bot/.env.example)

Design phase: the mini app and the admin panel run in a browser on this computer and tell the bot
about orders through a small local API (api.py). At the backend stage that API moves to the server
and checks who is calling; the handlers below stay the same.
"""
import asyncio
import logging
import sys

from aiogram import Bot, Dispatcher, F
from aiogram.client.default import DefaultBotProperties
from aiogram.enums import ParseMode
from aiogram.exceptions import TelegramAPIError
from aiogram.filters import Command, CommandStart
from aiogram.types import (BotCommand, CallbackQuery, InlineKeyboardButton, InlineKeyboardMarkup, KeyboardButton, Message,
                           ReplyKeyboardMarkup, WebAppInfo)

import cloud
import storage
from api import start_api
from config import ADMIN_CHAT_ID, ADMIN_IDS, ADMIN_PANEL_URL, BOT_TOKEN, MINI_APP_URL
from texts import labels, order_body, order_for_staff, status_text, t

log = logging.getLogger("billur")
dp = Dispatcher()
HTTPS_APP = MINI_APP_URL.startswith("https://")  # Telegram opens mini apps only over https


# ---- keyboards ---------------------------------------------------------------
def main_kb(lang: str) -> ReplyKeyboardMarkup:
    # A plain button: the bot answers with an inline Mini App button, which (unlike a keyboard-button
    # Mini App) gives the app Telegram's signed user data that ordering needs.
    menu = KeyboardButton(text=t(lang, "btn_menu"))
    return ReplyKeyboardMarkup(resize_keyboard=True, keyboard=[
        [menu],
        [KeyboardButton(text=t(lang, "btn_orders")), KeyboardButton(text=t(lang, "btn_contact"))],
        [KeyboardButton(text=t(lang, "btn_phone"), request_contact=True), KeyboardButton(text=t(lang, "btn_lang"))],
    ])


def lang_kb() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(inline_keyboard=[[
        InlineKeyboardButton(text="🇺🇿 Oʻzbekcha", callback_data="lang:uz"),
        InlineKeyboardButton(text="🇷🇺 Русский", callback_data="lang:ru"),
    ]])


def open_app_kb(lang: str) -> InlineKeyboardMarkup | None:
    if not HTTPS_APP:
        return None
    return InlineKeyboardMarkup(inline_keyboard=[[InlineKeyboardButton(text=t(lang, "open_menu"), web_app=WebAppInfo(url=MINI_APP_URL))]])


def panel_kb() -> InlineKeyboardMarkup | None:
    if not ADMIN_PANEL_URL.startswith("https://"):
        return None
    return InlineKeyboardMarkup(inline_keyboard=[[InlineKeyboardButton(text="Admin panelni ochish", url=ADMIN_PANEL_URL)]])


def is_admin(uid: int) -> bool:
    return uid in ADMIN_IDS


# ---- customers ---------------------------------------------------------------
async def send_welcome(message: Message, lang: str) -> None:
    await message.answer(t(lang, "welcome", name=message.from_user.first_name or ""), reply_markup=main_kb(lang))


@dp.message(CommandStart())
async def cmd_start(message: Message) -> None:
    uid = message.from_user.id
    known = storage.user(uid)
    storage.set_user(uid, name=message.from_user.full_name)
    if "lang" not in known:
        await message.answer(t("uz", "choose_lang"), reply_markup=lang_kb())
        return
    await send_welcome(message, known["lang"])


@dp.callback_query(F.data.startswith("lang:"))
async def cb_lang(callback: CallbackQuery) -> None:
    lang = "ru" if callback.data.endswith("ru") else "uz"
    first_time = "lang" not in storage.user(callback.from_user.id)
    storage.set_user(callback.from_user.id, lang=lang)
    if cloud.enabled():
        await cloud.update_customer(callback.from_user.id, lang=lang)
    await callback.answer(t(lang, "lang_set"))
    if callback.message:
        await callback.message.delete()
        if first_time:
            await callback.message.answer(t(lang, "welcome", name=callback.from_user.first_name or ""), reply_markup=main_kb(lang))
        else:
            await callback.message.answer(t(lang, "lang_set"), reply_markup=main_kb(lang))


@dp.message(F.text.in_(labels("btn_lang")))
@dp.message(Command("til", "lang"))
async def choose_lang(message: Message) -> None:
    await message.answer(t("uz", "choose_lang"), reply_markup=lang_kb())


@dp.message(F.text.in_(labels("btn_menu")))
async def open_menu(message: Message) -> None:
    lang = storage.lang(message.from_user.id)
    kb = open_app_kb(lang)
    await message.answer(t(lang, "open_menu_text") if kb else t(lang, "menu_soon"), reply_markup=kb)


@dp.message(F.contact)
async def got_contact(message: Message) -> None:
    lang = storage.lang(message.from_user.id)
    if message.contact.user_id != message.from_user.id:
        return  # somebody else's contact card: ignore
    phone = message.contact.phone_number
    phone = phone if phone.startswith("+") else "+" + phone
    storage.set_user(message.from_user.id, phone=phone)
    if cloud.enabled():
        await cloud.update_customer(message.from_user.id, phone=phone)
    await message.answer(t(lang, "phone_saved", phone=phone), reply_markup=main_kb(lang))


@dp.message(F.text.in_(labels("btn_contact")))
@dp.message(Command("aloqa", "contact"))
async def contacts(message: Message) -> None:
    await message.answer(t(storage.lang(message.from_user.id), "contact"))


@dp.message(F.text.in_(labels("btn_orders")))
@dp.message(Command("buyurtmalar", "orders"))
async def my_orders(message: Message) -> None:
    lang = storage.lang(message.from_user.id)
    if cloud.enabled():
        try:
            orders = await cloud.orders_of(message.from_user.id)
        except Exception as e:
            log.warning("orders from Firestore failed: %s", e)
            orders = storage.orders_of(message.from_user.id)[:5]
    else:
        orders = storage.orders_of(message.from_user.id)[:5]
    if not orders:
        await message.answer(t(lang, "no_orders"), reply_markup=open_app_kb(lang))
        return
    blocks = [f"{order_body(lang, o)}\n{status_text(lang, o)}" for o in orders]
    await message.answer(t(lang, "my_orders") + "\n\n" + "\n\n".join(blocks), reply_markup=open_app_kb(lang))


# ---- staff -------------------------------------------------------------------
@dp.message(Command("id"))
async def cmd_id(message: Message) -> None:
    await message.answer(t(storage.lang(message.from_user.id), "your_id", id=message.chat.id))


@dp.message(Command("panel"))
async def cmd_panel(message: Message) -> None:
    if not is_admin(message.from_user.id):
        await message.answer(t(storage.lang(message.from_user.id), "not_admin"))
        return
    kb = panel_kb()
    await message.answer("Admin panel" if kb else "Admin panel manzili hali https emas. Hozircha kompyuterda /admin.html orqali oching.", reply_markup=kb)


async def _send(bot: Bot, chat_id: int, text: str, **kw) -> bool:
    try:
        await bot.send_message(chat_id, text, **kw)
        return True
    except TelegramAPIError as e:  # the user blocked the bot, never started it, or the id is wrong
        log.warning("could not message %s: %s", chat_id, e)
        return False


async def on_new_order(bot: Bot, order: dict) -> dict:
    """Called by the local API when the mini app places an order."""
    storage.save_order(order)
    targets = [ADMIN_CHAT_ID] if ADMIN_CHAT_ID else ADMIN_IDS
    staff = [await _send(bot, chat, order_for_staff(order), reply_markup=panel_kb()) for chat in targets]
    customer = False
    uid = str(order.get("uid", ""))
    if uid.isdigit():  # a real Telegram user (guests in a plain browser have ids like "g-ab12")
        lang = storage.lang(int(uid))
        customer = await _send(bot, int(uid), t(lang, "order_received", body=order_body(lang, order)))
    return {"staff": sum(staff), "customer": customer}


async def on_status(bot: Bot, order: dict) -> dict:
    """Called by the local API when the admin panel (or the customer) changes an order's status."""
    storage.save_order(order)
    uid = str(order.get("uid", ""))
    if not uid.isdigit():
        return {"customer": False}
    lang = storage.lang(int(uid))
    return {"customer": await _send(bot, int(uid), t(lang, "status_changed", no=order.get("no"), status=status_text(lang, order)))}


async def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    if not BOT_TOKEN:
        sys.exit("BOT_TOKEN topilmadi. bot/.env.example faylidan bot/.env nusxa oling va tokenni yozing.")
    storage.load()
    if cloud.connect():
        log.info("Buyurtmalar Firestore'dan oʻqiladi; yangi buyurtma xabarlarini server yuboradi.")
    bot = Bot(BOT_TOKEN, default=DefaultBotProperties(parse_mode=ParseMode.HTML))
    runner = await start_api(bot, on_new_order, on_status)
    me = await bot.get_me()
    # The command list Telegram shows next to the message field, in both languages.
    for code, names in (("uz", ("Boshlash", "Buyurtmalarim", "Aloqa", "Tilni almashtirish")), ("ru", ("Начать", "Мои заказы", "Контакты", "Сменить язык"))):
        cmds = [BotCommand(command=c, description=d) for c, d in zip(("start", "buyurtmalar", "aloqa", "til"), names)]
        await bot.set_my_commands(cmds, language_code=None if code == "uz" else code)
    log.info("@%s ishga tushdi. Mini app: %s. Xodimlar: %s", me.username, MINI_APP_URL or "(hali yoʻq)", ADMIN_IDS or "(ADMIN_IDS boʻsh)")
    try:
        await dp.start_polling(bot)
    finally:
        await runner.cleanup()


if __name__ == "__main__":
    asyncio.run(main())
