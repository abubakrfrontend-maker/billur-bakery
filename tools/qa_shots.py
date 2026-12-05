"""QA screenshots of every screen with a filled-in sample state (dev server must be running).
   python -I tools/qa_shots.py [uz|ru]"""
import base64, json, subprocess, sys, time
from pathlib import Path
from PIL import Image

lang = sys.argv[1] if len(sys.argv) > 1 else "uz"
now = int(time.time() * 1000)
state = {
    "lang": lang, "promo": "YETKAZ", "favs": ["medovik", "kruassan", "ekler"],
    "cart": [{"id": "somsa", "opt": "", "qty": 2}, {"id": "medovik", "opt": "slice", "qty": 1}, {"id": "kruassan", "opt": "", "qty": 3}],
    "profile": {"name": "Aziza", "phone": "+998 90 123 45 67"},
    "addresses": [{"id": "a1", "title": "Uy", "street": "Navoiy koʻchasi, 15-uy", "flat": "12-xonadon", "note": "Dorixona yonida"}],
    "orders": [
        {"id": "o2", "no": 1002, "at": now - 50000, "mode": "delivery", "place": "Navoiy koʻchasi, 15-uy, 12-xonadon", "time": "asap", "name": "Aziza",
         "phone": "+998 90 123 45 67", "comment": "Domofon ishlamaydi", "pay": "cash", "subtotal": 78000, "discount": 0, "delivery": 15000, "total": 93000, "promo": "",
         "lines": [{"id": "somsa", "opt": "", "qty": 2, "price": 10000}, {"id": "medovik", "opt": "slice", "qty": 1, "price": 22000}, {"id": "kruassan", "opt": "", "qty": 3, "price": 12000}]},
        {"id": "o1", "no": 1001, "at": now - 86400000, "mode": "pickup", "place": "b1", "time": "17:30", "name": "Aziza", "phone": "+998 90 123 45 67", "comment": "",
         "pay": "card", "subtotal": 240000, "discount": 24000, "delivery": 0, "total": 216000, "promo": "BILLUR10", "lines": [{"id": "shok-tort", "opt": "", "qty": 1, "price": 240000}]},
    ],
}
seed = base64.urlsafe_b64encode(json.dumps(state).encode()).decode().rstrip("=")
pages = ["", "catalog", "product/medovik", "cart", "checkout", "order/o2", "orders", "favorites", "promos", "profile", "addresses"]
out = Path("qa"); out.mkdir(exist_ok=True)
shot = "D:/claude-skills/design-studio/scripts/shot.ps1"
files = []
for i, pg in enumerate(pages):
    f = out / f"{lang}-{i:02d}-{(pg or 'home').replace('/', '-')}.png"
    url = f"http://127.0.0.1:5173/?seed={seed}#/{pg}"
    subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", shot, "-Html", url, "-Out", str(f), "-Width", "520", "-Height", "1030", "-Scale", "1.5"],
                   check=True, capture_output=True)
    im = Image.open(f); a = round(im.width * 26 / 520); im.crop((a, 0, im.width - a, im.height)).save(f)
    files.append(f)
# overview sheets, four screens each
for n in range(0, len(files), 4):
    ims = [Image.open(f) for f in files[n:n + 4]]
    w, h = 400, round(400 * ims[0].height / ims[0].width)
    sheet = Image.new("RGB", (len(ims) * (w + 10) + 10, h + 20), "#D9D2C8")
    for k, im in enumerate(ims): sheet.paste(im.resize((w, h), Image.LANCZOS), (10 + k * (w + 10), 10))
    sheet.save(out / f"{lang}-sheet-{n // 4 + 1}.jpg", quality=88)
print(len(files), "screens")
