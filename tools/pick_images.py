"""Helper for choosing free stock photos (Unsplash licence) for the sample products.
   python -I tools/pick_images.py thumbs     -> downloads small previews, builds generated/pick-N.jpg
   python -I tools/pick_images.py get        -> downloads the chosen photos (generated/chosen.json) into generated/raw/"""
import json, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image, ImageDraw

G = Path("generated")
cand = json.loads((G / "candidates.json").read_text(encoding="utf-8"))

def fetch(url, out):
    if out.exists() and out.stat().st_size > 500: return True
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        out.write_bytes(urllib.request.urlopen(req, timeout=40).read())
        return True
    except Exception as e:
        print("FAIL", url, e); return False

if sys.argv[1] == "thumbs":
    T = G / "thumbs"; T.mkdir(exist_ok=True)
    jobs = [(f"https://images.unsplash.com/{c.split('|')[0]}?w=260&h=195&fit=crop&q=70&fm=jpg", T / (c.split("|")[0] + ".jpg")) for v in cand.values() for c in v]
    with ThreadPoolExecutor(8) as ex: list(ex.map(lambda j: fetch(*j), jobs))
    keys = list(cand)
    for n in range(0, len(keys), 5):
        rows = keys[n:n + 5]
        sheet = Image.new("RGB", (8 * 262 + 2, len(rows) * 217 + 2), "#222")
        d = ImageDraw.Draw(sheet)
        for r, k in enumerate(rows):
            for i, c in enumerate(cand[k][:8]):
                f = T / (c.split("|")[0] + ".jpg")
                try: sheet.paste(Image.open(f).convert("RGB").resize((260, 195)), (2 + i * 262, 2 + r * 217 + 20))
                except Exception: pass
                d.text((6 + i * 262, 5 + r * 217), f"{k} #{i}", fill="#FFD27A")
        sheet.save(G / f"pick-{n // 5 + 1}.jpg", quality=85)
    print(len(jobs), "thumbs,", (len(keys) + 4) // 5, "sheets")
else:
    chosen = json.loads((G / "chosen.json").read_text(encoding="utf-8"))   # {"patir": ["patir", 0], ...}  -> candidates[key][index]
    R = G / "raw"; R.mkdir(exist_ok=True)
    lines = ["# Mahsulot rasmlari manbalari", "", "Hammasi Unsplash'dan, Unsplash litsenziyasi boʻyicha (tijoratda bepul, muallifni koʻrsatish shart emas).", "",
             "| Mahsulot | Sahifa |", "|---|---|"]
    for pid, (k, i) in chosen.items():
        pid_, slug = cand[k][i].split("|")
        ok = fetch(f"https://images.unsplash.com/{pid_}?w=1400&q=82&fm=jpg", R / f"{pid}.jpg")
        lines.append(f"| `{pid}` | https://unsplash.com/photos/{slug} |")
        print(pid, "ok" if ok else "FAILED")
    (G / "sources.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
