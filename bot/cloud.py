"""Firestore access for the bot (used once the shop runs on Firebase).

The key file is found automatically: FIREBASE_KEY_FILE in bot/.env, or the only
*firebase-adminsdk*.json in the project folder (git-ignored). Without one the bot works as before,
from its own data.json.
"""
import asyncio
import logging
import os
import warnings
from pathlib import Path

from config import HERE

log = logging.getLogger("billur.cloud")
_db = None


def _key_file() -> Path | None:
    env = os.getenv("FIREBASE_KEY_FILE", "").strip()
    if env:
        p = Path(env)
        return p if p.is_absolute() else HERE.parent / p
    found = sorted(HERE.parent.glob("*firebase-adminsdk*.json"))
    return found[0] if len(found) == 1 else None


def connect() -> bool:
    global _db
    key = _key_file()
    if not key or not key.exists():
        return False
    warnings.filterwarnings("ignore", category=FutureWarning, module="google")
    from google.cloud import firestore
    from google.oauth2 import service_account
    creds = service_account.Credentials.from_service_account_file(str(key))
    _db = firestore.Client(project=creds.project_id, credentials=creds)
    log.info("Firestore: %s", creds.project_id)
    return True


def enabled() -> bool:
    return _db is not None


async def orders_of(uid: int, limit: int = 5) -> list[dict]:
    def run():
        docs = _db.collection("orders").where("uid", "==", str(uid)).limit(100).stream()
        return sorted((d.to_dict() for d in docs), key=lambda o: o.get("at", 0), reverse=True)[:limit]
    return await asyncio.to_thread(run)


async def update_customer(uid: int, **fields) -> None:
    """Language and phone chosen in the bot; the server reads them when it sends order messages."""
    def run():
        _db.collection("customers").document(str(uid)).set({"uid": str(uid), **fields}, merge=True)
    try:
        await asyncio.to_thread(run)
    except Exception as e:  # the chat must keep working even if Firestore is unreachable
        log.warning("customer %s not updated: %s", uid, e)
