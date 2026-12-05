"""What the bot remembers: users (language, phone) and the orders it was told about.
A JSON file for the design phase; Firestore replaces it at the backend stage."""
import json
from typing import Any

from config import DATA_FILE

_data: dict[str, Any] = {"users": {}, "orders": {}}


def load() -> None:
    if DATA_FILE.exists():
        try:
            _data.update(json.loads(DATA_FILE.read_text(encoding="utf-8")))
        except ValueError:
            pass  # a broken file must not stop the bot: start empty


def _save() -> None:
    DATA_FILE.write_text(json.dumps(_data, ensure_ascii=False, indent=1), encoding="utf-8")


def user(uid: int) -> dict:
    return _data["users"].get(str(uid), {})


def set_user(uid: int, **fields) -> dict:
    u = {**user(uid), **fields}
    _data["users"][str(uid)] = u
    _save()
    return u


def lang(uid: int) -> str:
    return user(uid).get("lang", "uz")


def save_order(order: dict) -> None:
    _data["orders"][order["id"]] = order
    # keep the file small: only the 300 newest orders
    if len(_data["orders"]) > 300:
        for key in sorted(_data["orders"], key=lambda k: _data["orders"][k].get("at", 0))[:-300]:
            del _data["orders"][key]
    _save()


def orders_of(uid: int) -> list[dict]:
    mine = [o for o in _data["orders"].values() if str(o.get("uid")) == str(uid)]
    return sorted(mine, key=lambda o: o.get("at", 0), reverse=True)
