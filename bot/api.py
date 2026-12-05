"""Local HTTP API: the mini app and the admin panel (running in a browser on this computer)
tell the bot about new orders and status changes.

Design phase only. It listens on 127.0.0.1 and trusts whoever calls it, which is fine on one
computer and wrong on the internet: at the backend stage the server API replaces it and verifies
Telegram's signed initData (customers) and the staff login (admin panel).
"""
import logging
from typing import Awaitable, Callable

from aiogram import Bot
from aiohttp import web

from config import ALLOWED_ORIGINS, API_HOST, API_PORT

log = logging.getLogger("billur.api")
Handler = Callable[[Bot, dict], Awaitable[dict]]
REQUIRED = ("id", "no", "status", "lines", "total")


@web.middleware
async def cors(request: web.Request, handler):
    origin = request.headers.get("Origin", "")
    if request.method == "OPTIONS":
        response: web.StreamResponse = web.Response(status=204)
    else:
        response = await handler(request)
    if origin in ALLOWED_ORIGINS:
        response.headers["Access-Control-Allow-Origin"] = origin
        response.headers["Access-Control-Allow-Methods"] = "POST, GET, OPTIONS"
        response.headers["Access-Control-Allow-Headers"] = "Content-Type"
    return response


def _route(bot: Bot, handle: Handler):
    async def view(request: web.Request) -> web.Response:
        try:
            order = await request.json()
        except ValueError:
            return web.json_response({"error": "bad json"}, status=400)
        if not isinstance(order, dict) or any(k not in order for k in REQUIRED):
            return web.json_response({"error": "not an order"}, status=400)
        result = await handle(bot, order)
        log.info("%s order #%s -> %s", request.path, order.get("no"), result)
        return web.json_response({"ok": True, **result})
    return view


async def start_api(bot: Bot, on_order: Handler, on_status: Handler) -> web.AppRunner:
    app = web.Application(middlewares=[cors], client_max_size=256 * 1024)
    app.router.add_get("/health", lambda _: web.json_response({"ok": True}))
    app.router.add_post("/order", _route(bot, on_order))
    app.router.add_post("/status", _route(bot, on_status))
    app.router.add_route("OPTIONS", "/{tail:.*}", lambda _: web.Response(status=204))
    runner = web.AppRunner(app)
    await runner.setup()
    await web.TCPSite(runner, API_HOST, API_PORT).start()
    log.info("lokal API: http://%s:%s", API_HOST, API_PORT)
    return runner
