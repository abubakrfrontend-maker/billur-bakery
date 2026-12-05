"""Settings of the bot, read from bot/.env (see .env.example)."""
import os
from pathlib import Path

from dotenv import load_dotenv

HERE = Path(__file__).parent
load_dotenv(HERE / ".env")


def _ids(name: str) -> list[int]:
    return [int(x) for x in os.getenv(name, "").replace(" ", "").split(",") if x.lstrip("-").isdigit()]


BOT_TOKEN = os.getenv("BOT_TOKEN", "").strip()
MINI_APP_URL = os.getenv("MINI_APP_URL", "").strip()
ADMIN_PANEL_URL = os.getenv("ADMIN_PANEL_URL", "").strip()
ADMIN_IDS = _ids("ADMIN_IDS")
ADMIN_CHAT_ID = (_ids("ADMIN_CHAT_ID") or [None])[0]
API_HOST = os.getenv("API_HOST", "127.0.0.1")
API_PORT = int(os.getenv("API_PORT", "8081"))
# Browser pages allowed to call the local API (the Vite dev server).
ALLOWED_ORIGINS = {"http://localhost:5173", "http://127.0.0.1:5173"}

SHOP_NAME = "Billur Bakery"
SHOP_PHONE = "+998 90 000 00 00"  # placeholder until the real number arrives (same as the mini app)
WORK_HOURS = "07:00 – 22:00"
DATA_FILE = HERE / "data.json"
