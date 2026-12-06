"""Shared parts of the design mockups (tools/*_variants.py): tokens, icons, logo mark, products, phone page shell."""

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LUCIDE = Path("C:/Users/User/.claude/skills/design-studio/assets/icons/lucide")

mark = (ROOT / "src/components/mark.ts").read_text(encoding="utf-8")
MW = re.search(r"MARK_W = ([\d.]+)", mark).group(1)
MH = re.search(r"MARK_H = ([\d.]+)", mark).group(1)
MPATH = re.search(r'"(M[^"]+)"', mark).group(1)


def ic(name, size=20, sw=2, cls=""):
    svg = (LUCIDE / f"{name}.svg").read_text(encoding="utf-8")
    inner = svg[svg.index(">", svg.index("<svg")) + 1: svg.rindex("</svg>")]
    return (f'<svg class="ic {cls}" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
            f'stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{inner.strip()}</svg>')


def logo_mark(w):
    h = round(w * float(MH) / float(MW), 1)
    return f'<svg class="mk" width="{w}" height="{h}" viewBox="0 0 {MW} {MH}" fill="currentColor" fill-rule="evenodd"><path d="{MPATH}"/></svg>'


def money(n):
    return f"{n:,}".replace(",", " ") + " soʻm"


P = {  # id: (name, price, category)
    "patir": ("Patir non", 9000, "non"), "tandir": ("Tandir non", 5000, "non"), "baget": ("Baget", 9000, "non"), "donli": ("Donli non", 16000, "non"),
    "kruassan": ("Sariyogʻli kruassan", 12000, "shirin"), "shok-kruassan": ("Shokoladli kruassan", 15000, "shirin"),
    "sinnabon": ("Dolchinli bulochka", 16000, "shirin"), "vatrushka": ("Tvorogli vatrushka", 9000, "shirin"), "ponchik": ("Ponchik", 8000, "shirin"),
    "somsa": ("Goʻshtli somsa", 10000, "pishiriq"), "pirog": ("Tovuqli pirog", 14000, "pishiriq"), "xachapuri": ("Pishloqli xachapuri", 24000, "pishiriq"),
    "medovik": ("Medovik", 22000, "tort"), "napoleon": ("Napoleon", 24000, "tort"), "red-velvet": ("Qizil baxmal", 28000, "tort"), "chizkeyk": ("Chizkeyk", 30000, "tort"),
    "ekler": ("Ekler", 12000, "desert"), "tiramisu": ("Tiramisu", 32000, "desert"), "makaron": ("Makaron toʻplami", 54000, "desert"),
    "kukis": ("Shokoladli kukis", 9000, "pechenye"), "kapuchino": ("Kapuchino", 18000, "ichimlik"), "choy": ("Limonli choy", 10000, "ichimlik"),
}
CATS = [("non", "Nonlar", "wheat", "patir"), ("shirin", "Shirin nonlar", "croissant", "kruassan"), ("pishiriq", "Pishiriqlar", "sandwich", "somsa"),
        ("tort", "Tortlar", "cake", "medovik"), ("desert", "Desertlar", "cake-slice", "ekler"), ("pechenye", "Pechenye", "cookie", "kukis"),
        ("ichimlik", "Ichimliklar", "cup-soda", "kapuchino")]
img = lambda pid: f"/img/p/{pid}.webp"

BASE_CSS = """
@font-face { font-family: "Playfair Display"; src: url("/fonts/PlayfairDisplay.ttf"); font-weight: 400 900; }
@font-face { font-family: "Playfair Display"; src: url("/fonts/PlayfairDisplay-Italic.ttf"); font-weight: 400 900; font-style: italic; }
@font-face { font-family: "Manrope"; src: url("/fonts/Manrope.ttf"); font-weight: 200 800; }
:root { --bg:#FAF6F1; --ink:#2B1810; --ink2:#5E4E44; --muted:#8A7568; --pr:#58280F; --brand:#682905; --acc:#C37B28; --gold:#D9A566;
  --line:#EFE6DC; --cream:#EEE1D2; --cream2:#EAD6C3; --ok:#2F7D4F; --serif:"Playfair Display", Georgia, serif;
  --sh1: 0 1px 2px rgb(60 30 10 / .05), 0 6px 16px rgb(60 30 10 / .06); --sh2: 0 2px 6px rgb(60 30 10 / .06), 0 14px 32px rgb(60 30 10 / .12); }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { background: var(--bg); }
body { width: 390px; margin: 0 auto; color: var(--ink); font: 14px/1.4 Manrope, system-ui, sans-serif; -webkit-font-smoothing: antialiased; }
button { font: inherit; color: inherit; background: none; border: 0; }
.ic { display: block; flex: none; }
.mk { display: block; }
.pad { padding: 0 16px; }
.row { display: flex; align-items: center; }
.scroll { display: flex; gap: 12px; overflow: hidden; padding: 0 16px; }
.sec { display: flex; align-items: baseline; justify-content: space-between; padding: 0 16px; margin: 26px 0 12px; }
.sec h2 { font: 700 21px/1.1 var(--serif); }
.sec a { display: flex; align-items: center; gap: 4px; font-size: 12.5px; font-weight: 700; color: var(--acc); }
.add { width: 32px; height: 32px; border-radius: 50%; background: var(--pr); color: #fff; display: grid; place-items: center; flex: none; }
.price { font-weight: 800; font-size: 14px; color: var(--pr); }
.search { flex: 1; height: 48px; border-radius: 16px; background: #fff; box-shadow: var(--sh1); display: flex; align-items: center; gap: 10px; padding: 0 16px; color: var(--muted); font-size: 13.5px; }
.logo { display: flex; flex-direction: column; align-items: center; color: var(--brand); }
.logo b { margin-top: 4px; font-size: 11.5px; font-weight: 800; letter-spacing: .07em; line-height: 1; }
.badge { position: absolute; top: -3px; right: -4px; min-width: 16px; height: 16px; padding: 0 4px; border-radius: 99px; background: var(--acc); color: #fff;
  font-size: 9px; font-weight: 800; line-height: 16px; text-align: center; }
.tb { position: relative; width: 38px; height: 38px; display: grid; place-items: center; }
.bnav { position: sticky; bottom: 0; z-index: 9; margin-top: 30px; height: 62px; display: grid; grid-template-columns: repeat(5, 1fr); background: #FFFDFB;
  border-radius: 22px 22px 0 0; box-shadow: 0 -6px 24px rgb(60 30 10 / .08); }
.bnav span { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; font-size: 9px; font-weight: 600; color: #3B2A21; }
.bnav span.on { color: var(--pr); font-weight: 800; }
.bnav .main { justify-content: flex-start; }
.bnav .main i { margin-top: -13px; width: 54px; height: 54px; border-radius: 50%; background: var(--pr); color: #fff; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 2px; font-style: normal; font-size: 8px; font-weight: 700; box-shadow: 0 6px 16px rgb(88 40 15 / .35); position: relative; }
"""


def bnav(active="home"):
    on = lambda k: ' class="on"' if k == active else ""
    return f"""<nav class="bnav"><span{on("home")}>{ic('house', 21, 1.9)}Asosiy</span><span{on("menu")}>{ic('layout-grid', 21, 1.9)}Menyu</span>
<span class="main"><i>{ic('shopping-bag', 20, 2)}Savat<b class="badge" style="top:-2px;right:-3px">3</b></i></span>
<span{on("promos")}>{ic('ticket-percent', 21, 1.9)}Aksiyalar</span><span{on("profile")}>{ic('user-round', 21, 1.9)}Profil</span></nav>"""


def page(title, css, body, nav="home"):
    """nav: which bottom tab is active ("home", "menu"), or False for no bottom bar."""
    return f"""<!doctype html><html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=390">
<title>{title}</title><style>{BASE_CSS}{css}</style></head><body>{body}{bnav(nav) if nav else ""}</body></html>"""

