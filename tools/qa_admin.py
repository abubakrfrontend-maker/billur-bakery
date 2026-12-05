"""QA screenshots of the admin panel with sample orders (dev server must be running).
   python -I tools/qa_admin.py"""
import json, random, subprocess, time
from pathlib import Path
from PIL import Image

random.seed(7)
now = int(time.time() * 1000)
DAY = 86400000
names = [("Aziza Karimova", "+998 90 123 45 67"), ("Bobur Aliyev", "+998 93 555 12 34"), ("Dilnoza Rashidova", "+998 97 700 44 55"),
         ("Jasur Toʻxtayev", "+998 91 234 56 78"), ("Madina Yusupova", "+998 99 876 54 32")]
items = [("somsa", "", 10000), ("kruassan", "", 12000), ("medovik", "slice", 22000), ("patir", "", 9000), ("sinnabon", "", 16000),
         ("shok-tort", "", 240000), ("kapuchino", "", 18000), ("ekler", "", 12000), ("chizkeyk", "", 30000)]
orders = []
def add(no, age, status, who, mode="delivery"):
    lines = [{"id": i, "opt": o, "qty": random.randint(1, 3), "price": p} for i, o, p in random.sample(items, random.randint(1, 3))]
    sub = sum(l["qty"] * l["price"] for l in lines)
    dlv = 0 if mode == "pickup" or sub >= 150000 else 15000
    at = now - age
    hist = [{"st": "new", "at": at}] + ([{"st": status, "at": at + 240000}] if status != "new" else [])
    orders.append({"id": f"o{no}", "no": no, "at": at, "uid": f"g-{who}", "lines": lines, "mode": mode,
                   "place": "Navoiy ko\u02bbchasi, 15-uy, 12-xonadon" if mode == "delivery" else "b1", "time": "asap", "name": names[who][0], "phone": names[who][1],
                   "comment": "Domofon ishlamaydi" if no % 4 == 0 else "", "pay": "cash" if no % 3 else "card", "subtotal": sub, "discount": 0, "delivery": dlv,
                   "total": sub + dlv, "promo": "", "status": status, "history": hist})
no = 1001
for d in range(6, 0, -1):
    for k in range(random.randint(2, 5)):
        add(no, d * DAY + k * 3600000, "done" if random.random() > .12 else "cancelled", random.randrange(5), "pickup" if random.random() < .3 else "delivery"); no += 1
for age, st, mode in [(5 * 3600000, "done", "delivery"), (3 * 3600000, "done", "pickup"), (50 * 60000, "way", "delivery"), (25 * 60000, "cooking", "pickup"),
                      (12 * 60000, "cooking", "delivery"), (4 * 60000, "new", "delivery"), (1 * 60000, "new", "pickup")]:
    add(no, age, st, random.randrange(5), mode); no += 1
orders.sort(key=lambda o: -o["at"])
customers = [{"uid": f"g-{i}", "name": n, "phone": p, "lang": "ru" if i == 1 else "uz", "firstSeen": now - 9 * DAY, "lastSeen": now - i * 3600000} for i, (n, p) in enumerate(names)]
Path("qa").mkdir(exist_ok=True)
Path("qa/admin-seed.json").write_text(json.dumps({"orders": orders, "customers": customers}), encoding="utf-8")

import sys
from urllib.parse import quote

out = Path("qa")
shot = "D:/claude-skills/design-studio/scripts/shot.ps1"
pages = ["dashboard", "orders", f"orders/{orders[0]['id']}", "products", "categories", "banners", "promos", "customers", "settings"]
# Usage: qa_admin.py [width]   width 1280 (default) or 768 = real window; under 520 = phone layout inside tools/frame.html
W = int(sys.argv[1]) if len(sys.argv) > 1 else 1280
phone = W < 520
H = 1500 if phone else 860
files = []
for i, pg in enumerate(pages):
    name = pg.split("/")[0] + ("-open" if "/" in pg else "")
    f = out / f"admin{W}-{i:02d}-{name}.png"
    src = f"/admin.html?seed=admin-seed#/{pg}"
    url = f"http://127.0.0.1:5173/tools/frame.html?w={W}&h={H}&src={quote(src, safe='')}" if phone else "http://127.0.0.1:5173" + src
    subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", shot, "-Html", url, "-Out", str(f),
                    "-Width", str(520 if phone else W), "-Height", str(H), "-Scale", "1.5" if phone else "1"], check=True, capture_output=True)
    if phone:
        im = Image.open(f); im.crop((0, 0, round(W * 1.5), im.height)).save(f)
    files.append(f)
per = 5 if phone else 3
for n in range(0, len(files), per):
    ims = [Image.open(f) for f in files[n:n + per]]
    w = 390 if phone else 760
    h = round(w * ims[0].height / ims[0].width)
    sheet = Image.new("RGB", (len(ims) * (w + 10) + 10, h + 20), "#D9D2C8")
    for k, im in enumerate(ims): sheet.paste(im.resize((w, h), Image.LANCZOS), (10 + k * (w + 10), 10))
    sheet.save(out / f"admin{W}-sheet-{n // per + 1}.jpg", quality=88)
print(len(files), "pages at", W, "px,", len(orders), "orders")
