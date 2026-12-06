"""Home page layout variants as static phone mockups (design proposals, not app code).
   python -I tools/home_variants.py  ->  directions/home/v1..v4.html + index.html
   Open through the dev server: http://127.0.0.1:5173/directions/home/index.html"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "directions" / "home"
OUT.mkdir(parents=True, exist_ok=True)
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


def bnav():
    return f"""<nav class="bnav"><span class="on">{ic('house', 21, 1.9)}Asosiy</span><span>{ic('layout-grid', 21, 1.9)}Menyu</span>
<span class="main"><i>{ic('shopping-bag', 20, 2)}Savat<b class="badge" style="top:-2px;right:-3px">3</b></i></span>
<span>{ic('ticket-percent', 21, 1.9)}Aksiyalar</span><span>{ic('user-round', 21, 1.9)}Profil</span></nav>"""


def page(title, css, body):
    return f"""<!doctype html><html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=390">
<title>{title}</title><style>{BASE_CSS}{css}</style></head><body>{body}{bnav()}</body></html>"""


# ---------------------------------------------------------------- V1 Vitrina
v1_css = """
.hero { position: relative; height: 470px; background: #120804 url(/img/hero-1.webp) 58% 30%/cover; color: #FFF7EE; }
.hero::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgb(18 8 4 / .55) 0%, rgb(18 8 4 / 0) 30%, rgb(18 8 4 / .15) 55%, rgb(18 8 4 / .88) 100%); }
.hero > * { position: relative; z-index: 1; }
.top { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; padding: 14px 14px 0; height: 70px; }
.top .logo { color: #F3DFC6; } .top .logo b { color: #FFF7EE; }
.glass { width: 40px; height: 40px; border-radius: 14px; background: rgb(255 247 238 / .14); backdrop-filter: blur(8px); display: grid; place-items: center; position: relative; }
.hero-txt { position: absolute; left: 20px; right: 20px; bottom: 64px; }
.hero-txt em { font: italic 400 22px/1 var(--serif); color: var(--gold); }
.hero-txt h1 { font: 700 34px/1.08 var(--serif); margin-top: 6px; }
.hero-txt p { margin-top: 10px; font-size: 13px; color: rgb(255 247 238 / .78); max-width: 280px; }
.chips { display: flex; gap: 8px; margin-top: 16px; }
.chips span { display: flex; align-items: center; gap: 6px; height: 30px; padding: 0 12px; border-radius: 99px; background: rgb(255 247 238 / .14); backdrop-filter: blur(6px); font-size: 11.5px; font-weight: 700; }
.sheet { position: relative; z-index: 2; margin-top: -34px; background: var(--bg); border-radius: 28px 28px 0 0; padding-top: 18px; }
.sheet .search { box-shadow: var(--sh2); }
.pills { display: flex; gap: 8px; overflow: hidden; padding: 16px 16px 0; }
.pills span { display: flex; align-items: center; gap: 7px; height: 40px; padding: 0 15px 0 12px; border-radius: 99px; background: #fff; box-shadow: var(--sh1); font-size: 12.5px; font-weight: 700; white-space: nowrap; }
.pills span .ic { color: var(--acc); }
.pills span.on { background: var(--pr); color: #fff; } .pills span.on .ic { color: var(--gold); }
.big { width: 232px; flex: none; background: #fff; border-radius: 22px; box-shadow: var(--sh1); overflow: hidden; }
.big .ph { height: 168px; background-size: cover; background-position: center; position: relative; }
.big .ph i { position: absolute; left: 10px; top: 10px; display: flex; align-items: center; gap: 4px; height: 24px; padding: 0 9px; border-radius: 99px; background: #fff; font-style: normal; font-size: 10.5px; font-weight: 800; color: var(--acc); }
.big .in { padding: 12px 14px 14px; }
.big h3 { font-size: 15px; font-weight: 800; }
.big .meta { font-size: 11.5px; color: var(--muted); margin-top: 2px; }
.big .row { justify-content: space-between; margin-top: 10px; }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding: 0 16px; }
.card { background: #fff; border-radius: 20px; box-shadow: var(--sh1); overflow: hidden; }
.card .ph { aspect-ratio: 1/.82; background-size: cover; background-position: center; }
.card .in { padding: 10px 12px 12px; }
.card h3 { font-size: 13.5px; font-weight: 800; }
.card .row { justify-content: space-between; margin-top: 8px; }
"""
big = lambda pid, tag: f"""<div class="big"><div class="ph" style="background-image:url({img(pid)})"><i>{ic('flame', 12, 2.4)}{tag}</i></div>
<div class="in"><h3>{P[pid][0]}</h3><div class="meta">1 dona · 4.9 ★</div><div class="row"><span class="price">{money(P[pid][1])}</span><span class="add">{ic('plus', 17, 2.6)}</span></div></div></div>"""
card = lambda pid: f"""<div class="card"><div class="ph" style="background-image:url({img(pid)})"></div><div class="in"><h3>{P[pid][0]}</h3>
<div class="row"><span class="price">{money(P[pid][1])}</span><span class="add" style="width:28px;height:28px">{ic('plus', 15, 2.6)}</span></div></div></div>"""
v1 = f"""
<section class="hero">
  <div class="top"><span class="glass">{ic('menu', 21, 2.2)}</span><div class="logo">{logo_mark(48)}<b>BILLUR BAKERY</b></div>
    <div class="row" style="justify-content:flex-end;gap:8px"><span class="glass">{ic('heart', 19, 2)}</span><span class="glass">{ic('shopping-cart', 19, 2)}<b class="badge">3</b></span></div></div>
  <div class="hero-txt"><em>Har kuni ertalab</em><h1>Issiq non va<br>shirin pishiriqlar</h1><p>Pechdan chiqqani zahoti eshigingizgacha yetkazamiz.</p>
    <div class="chips"><span>{ic('clock-3', 14, 2.2)}30–45 daqiqa</span><span>{ic('bike', 14, 2.2)}Yetkazish 15 000</span></div></div>
</section>
<div class="sheet">
  <div class="pad row" style="gap:10px"><div class="search">{ic('search', 18, 2)}Non, tort, shirinlik qidirish…</div></div>
  <div class="pills"><span class="on">{ic('layout-grid', 17, 1.8)}Hammasi</span>{''.join(f'<span>{ic(c[2], 17, 1.8)}{c[1]}</span>' for c in CATS[:4])}</div>
  <div class="sec"><h2>Hozir pechdan</h2><a>Hammasi {ic('arrow-right', 13, 2.2)}</a></div>
  <div class="scroll">{big('kruassan', 'Issiq')}{big('somsa', '10 daq oldin')}</div>
  <div class="sec"><h2>Tortlar</h2><a>Hammasi {ic('arrow-right', 13, 2.2)}</a></div>
  <div class="grid2">{card('medovik')}{card('red-velvet')}{card('napoleon')}{card('chizkeyk')}</div>
</div>
"""

# ---------------------------------------------------------------- V2 Bento
v2_css = """
.top { display: flex; align-items: center; justify-content: space-between; padding: 14px 14px 0 18px; height: 66px; }
.brand { display: flex; align-items: center; gap: 10px; color: var(--brand); }
.brand b { font-size: 12px; font-weight: 800; letter-spacing: .07em; line-height: 1.15; }
.brand small { display: block; font-size: 10.5px; font-weight: 600; letter-spacing: 0; color: var(--muted); margin-top: 2px; }
.hi { padding: 14px 18px 0; }
.hi p { font-size: 13px; color: var(--muted); font-weight: 600; }
.hi h1 { font: 700 29px/1.12 var(--serif); margin-top: 4px; }
.hi h1 em { font-style: italic; font-weight: 500; color: var(--acc); }
.bento { display: grid; grid-template-columns: 1.08fr 1fr; grid-auto-rows: 112px; gap: 10px; padding: 0 16px; }
.tile { position: relative; border-radius: 22px; overflow: hidden; background: #2B1810 center/cover; color: #FFF7EE; padding: 13px 14px; display: flex; flex-direction: column; justify-content: flex-end; }
.tile::before { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgb(30 12 4 / 0) 35%, rgb(30 12 4 / .78)); }
.tile > * { position: relative; }
.tile b { font-size: 15px; font-weight: 800; line-height: 1.1; }
.tile span { font-size: 11px; font-weight: 600; color: rgb(255 247 238 / .75); margin-top: 2px; }
.tile.tall { grid-row: span 2; } .tile.tall b { font: 700 24px/1.05 var(--serif); }
.tile.wide { grid-column: span 2; height: 92px; }
.tile.plain { background: var(--cream); color: var(--pr); justify-content: center; align-items: flex-start; }
.tile.plain::before { display: none; }
.tile.plain span { color: var(--muted); }
.tile .go { position: absolute; top: 12px; right: 12px; width: 30px; height: 30px; border-radius: 50%; background: rgb(255 247 238 / .2); backdrop-filter: blur(6px); display: grid; place-items: center; }
.promos { display: flex; gap: 10px; overflow: hidden; padding: 0 16px; }
.promo { flex: none; width: 300px; height: 112px; border-radius: 22px; padding: 16px 18px; background: var(--pr); color: #FFF7EE; position: relative; overflow: hidden; }
.promo h3 { font: 700 20px/1.1 var(--serif); max-width: 170px; }
.promo p { font-size: 11.5px; color: rgb(255 247 238 / .72); margin-top: 6px; max-width: 170px; }
.promo code { display: inline-block; margin-top: 10px; padding: 4px 10px; border: 1.5px dashed var(--gold); border-radius: 8px; font: 800 11px Manrope; letter-spacing: .08em; color: var(--gold); }
.promo .ph { position: absolute; right: -24px; top: 0; bottom: 0; width: 140px; background: center/cover; border-radius: 70px 0 0 70px; }
.promo.alt { background: var(--cream2); color: var(--pr); } .promo.alt p { color: var(--ink2); } .promo.alt code { color: var(--acc); border-color: var(--acc); }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding: 0 16px; }
.card { background: #fff; border-radius: 20px; box-shadow: var(--sh1); padding: 8px; }
.card .ph { aspect-ratio: 1/.86; border-radius: 15px; background: center/cover; position: relative; }
.card .ph i { position: absolute; top: 7px; right: 7px; width: 28px; height: 28px; border-radius: 50%; background: #fff; display: grid; place-items: center; color: var(--pr); }
.card h3 { font-size: 13.5px; font-weight: 800; margin: 9px 4px 0; }
.card .row { justify-content: space-between; margin: 6px 4px 2px; }
"""
tile = lambda cls, pid, name, sub: f"""<div class="tile {cls}" style="background-image:url({img(pid)})"><span class="go">{ic('arrow-up-right', 15, 2.2)}</span><b>{name}</b><span>{sub}</span></div>"""
card2 = lambda pid: f"""<div class="card"><div class="ph" style="background-image:url({img(pid)})"><i>{ic('heart', 15, 2)}</i></div><h3>{P[pid][0]}</h3>
<div class="row"><span class="price">{money(P[pid][1])}</span><span class="add" style="width:28px;height:28px">{ic('plus', 15, 2.6)}</span></div></div>"""
v2 = f"""
<header class="top"><div class="brand">{logo_mark(40)}<div><b>BILLUR BAKERY</b><small>{ic('map-pin', 11, 2.4, 'inl')}</small></div></div>
  <div class="row" style="gap:2px"><span class="tb">{ic('bell', 22, 1.8)}<b class="badge" style="background:#E5352B;min-width:9px;height:9px;padding:0;top:6px;right:8px"></b></span><span class="tb">{ic('heart', 22, 1.8)}</span></div></header>
<div class="hi"><p>Xayrli tong, Aziza</p><h1>Bugun nimadan<br><em>lazzatlanamiz?</em></h1></div>
<div class="pad row" style="gap:10px;margin-top:16px"><div class="search">{ic('search', 18, 2)}Non, tort, shirinlik qidirish…</div></div>
<div class="sec"><h2>Boʻlimlar</h2><a>Menyu {ic('arrow-right', 13, 2.2)}</a></div>
<div class="bento">
  {tile('tall', 'medovik', 'Tortlar', '12 xil · butun va boʻlak')}{tile('', 'patir', 'Nonlar', 'Tandirdan issiq')}{tile('', 'kruassan', 'Shirin nonlar', 'Kruassan, bulochka')}
  {tile('', 'somsa', 'Pishiriqlar', 'Somsa, pirog')}{tile('', 'ekler', 'Desertlar', 'Ekler, tiramisu')}
  {tile('', 'kukis', 'Pechenye', 'Uy pechenyesi')}{tile('', 'kapuchino', 'Ichimliklar', 'Qahva, choy')}
</div>
<div class="sec"><h2>Aksiyalar</h2><a>Hammasi {ic('arrow-right', 13, 2.2)}</a></div>
<div class="promos">
  <div class="promo"><h3>Birinchi buyurtmaga −20%</h3><p>Ilovadagi birinchi xaridingiz uchun</p><code>SHIRIN20</code><div class="ph" style="background-image:url({img('red-velvet')})"></div></div>
  <div class="promo alt"><h3>Bepul yetkazish</h3><p>150 000 soʻmdan</p><code>YETKAZ</code></div>
</div>
<div class="sec"><h2>Ommabop</h2><a>Hammasi {ic('arrow-right', 13, 2.2)}</a></div>
<div class="grid2">{card2('kruassan')}{card2('patir')}{card2('medovik')}{card2('somsa')}</div>
"""
v2 = v2.replace(f"<small>{ic('map-pin', 11, 2.4, 'inl')}</small>", "<small>Navoiy koʻchasi, 15 ▾</small>")

# ---------------------------------------------------------------- V3 Menyu daftari
v3_css = """
.top { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; padding: 12px 14px 0; height: 62px; }
.addr { display: flex; align-items: center; gap: 8px; margin: 6px 16px 0; padding: 10px 12px; border-radius: 16px; background: #fff; box-shadow: var(--sh1); }
.addr .pin { width: 34px; height: 34px; border-radius: 11px; background: var(--cream); color: var(--pr); display: grid; place-items: center; }
.addr small { display: block; font-size: 10.5px; color: var(--muted); font-weight: 600; }
.addr b { font-size: 13px; font-weight: 800; }
.seg { display: grid; grid-template-columns: 1fr 1fr; margin-left: auto; background: var(--bg); border-radius: 11px; padding: 3px; font-size: 11px; font-weight: 800; }
.seg span { padding: 6px 9px; border-radius: 9px; color: var(--muted); text-align: center; }
.seg span.on { background: var(--pr); color: #fff; }
.strip { margin: 14px 16px 0; height: 118px; border-radius: 22px; background: #160904 url(/img/hero-3.webp) 70% 55%/cover; position: relative; overflow: hidden; color: #FFF7EE; padding: 16px 18px; }
.strip::before { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, rgb(22 9 4 / .92) 30%, rgb(22 9 4 / 0) 80%); }
.strip > * { position: relative; }
.strip em { font: italic 16px var(--serif); color: var(--gold); }
.strip h3 { font: 700 21px/1.1 var(--serif); margin-top: 3px; }
.strip p { font-size: 11.5px; color: rgb(255 247 238 / .75); margin-top: 6px; }
.tabs { position: sticky; top: 0; z-index: 5; background: rgb(250 246 241 / .96); backdrop-filter: blur(8px); display: flex; gap: 6px; overflow: hidden; padding: 14px 16px 10px; margin-top: 6px; border-bottom: 1px solid var(--line); }
.tabs span { height: 34px; padding: 0 14px; border-radius: 99px; display: flex; align-items: center; font-size: 12.5px; font-weight: 700; white-space: nowrap; color: var(--ink2); background: #fff; }
.tabs span.on { background: var(--pr); color: #fff; }
.cat { padding: 0 16px; }
.cat h2 { font: 700 21px/1.1 var(--serif); margin: 22px 0 4px; display: flex; align-items: baseline; gap: 8px; }
.cat h2 small { font: 600 12px Manrope; color: var(--muted); }
.item { display: flex; gap: 13px; padding: 13px 0; border-bottom: 1px solid var(--line); }
.item:last-child { border-bottom: 0; }
.item .ph { width: 92px; height: 92px; border-radius: 18px; background: center/cover; flex: none; position: relative; }
.item .ph i { position: absolute; left: 6px; top: 6px; padding: 2px 7px; border-radius: 99px; background: var(--acc); color: #fff; font-style: normal; font-size: 9px; font-weight: 800; }
.item .tx { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.item h3 { font-size: 14.5px; font-weight: 800; }
.item p { font-size: 11.5px; color: var(--muted); margin-top: 3px; line-height: 1.35; }
.item .row { justify-content: space-between; margin-top: auto; }
.step { display: flex; align-items: center; gap: 2px; background: var(--pr); color: #fff; border-radius: 99px; padding: 3px; }
.step span { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; }
.step b { min-width: 18px; text-align: center; font-size: 13px; }
.cartbar { position: sticky; bottom: 70px; z-index: 8; margin: 18px 14px -10px; height: 56px; border-radius: 18px; background: var(--pr); color: #fff; display: flex; align-items: center; padding: 0 8px 0 16px; gap: 10px; box-shadow: 0 10px 24px rgb(88 40 15 / .35); }
.cartbar small { display: block; font-size: 10.5px; color: rgb(255 255 255 / .7); font-weight: 600; }
.cartbar b { font-size: 15px; }
.cartbar span.go { margin-left: auto; height: 40px; padding: 0 14px; border-radius: 13px; background: var(--gold); color: var(--pr); display: flex; align-items: center; gap: 6px; font-weight: 800; font-size: 13px; }
"""
DESC = {"patir": "Sariyogʻli, tandirda yopilgan yumshoq patir", "tandir": "Har kuni ertalab yopiladigan anʼanaviy non", "baget": "Qarsildoq poʻstli fransuz noni",
        "kruassan": "72 qatlamli, haqiqiy sariyogʻda", "shok-kruassan": "Ichida qora shokolad", "sinnabon": "Dolchin va krem-pishloq bilan",
        "medovik": "Asalli korjlar, smetanali krem", "napoleon": "Qatlamli xamir, vanilli krem"}
def item(pid, tag="", qty=0):
    btn = (f'<span class="step"><span>{ic("minus", 14, 2.6)}</span><b>{qty}</b><span>{ic("plus", 14, 2.6)}</span></span>' if qty
           else f'<span class="add">{ic("plus", 17, 2.6)}</span>')
    t = f"<i>{tag}</i>" if tag else ""
    return f"""<div class="item"><div class="ph" style="background-image:url({img(pid)})">{t}</div><div class="tx"><h3>{P[pid][0]}</h3><p>{DESC.get(pid, '')}</p>
<div class="row"><span class="price">{money(P[pid][1])}</span>{btn}</div></div></div>"""
v3 = f"""
<header class="top"><span class="tb">{ic('menu', 23, 2.2)}</span><div class="logo">{logo_mark(44)}<b>BILLUR BAKERY</b></div>
  <div class="row" style="justify-content:flex-end"><span class="tb">{ic('search', 21, 2)}</span></div></header>
<div class="addr"><span class="pin">{ic('map-pin', 17, 2.2)}</span><div><small>Yetkazish manzili</small><b>Navoiy koʻchasi, 15</b></div>
  <div class="seg"><span class="on">Yetkazish</span><span>Olib ketish</span></div></div>
<div class="strip"><em>Bugun</em><h3>Ertalabki toʻplam −15%</h3><p>Patir + kruassan + choy · 9:00 gacha</p></div>
<div class="tabs"><span class="on">Nonlar</span><span>Shirin nonlar</span><span>Pishiriqlar</span><span>Tortlar</span><span>Desertlar</span></div>
<div class="cat"><h2>Nonlar <small>4 ta</small></h2>{item('patir', 'HIT', 2)}{item('tandir')}{item('baget')}</div>
<div class="cat"><h2>Shirin nonlar <small>6 ta</small></h2>{item('kruassan', 'ISSIQ', 1)}{item('shok-kruassan')}{item('sinnabon')}</div>
<div class="cat"><h2>Tortlar <small>5 ta</small></h2>{item('medovik')}{item('napoleon')}</div>
<div class="cartbar"><div><small>3 ta mahsulot</small><b>30 000 soʻm</b></div><span class="go">Savat {ic('arrow-right', 15, 2.4)}</span></div>
"""

# ---------------------------------------------------------------- V4 Pech jadvali
v4_css = """
.top { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; padding: 12px 14px 0; height: 66px; }
.ed { padding: 16px 20px 0; }
.live { display: inline-flex; align-items: center; gap: 7px; height: 28px; padding: 0 12px; border-radius: 99px; background: #E3F1E7; color: var(--ok); font-size: 11.5px; font-weight: 800; }
.live i { width: 8px; height: 8px; border-radius: 50%; background: var(--ok); box-shadow: 0 0 0 4px rgb(47 125 79 / .18); }
.ed h1 { font: 700 33px/1.07 var(--serif); margin-top: 12px; }
.ed h1 em { font-style: italic; font-weight: 500; color: var(--acc); }
.ed p { font-size: 13px; color: var(--ink2); margin-top: 8px; }
.tl { display: flex; gap: 0; overflow: hidden; padding: 18px 16px 0; }
.slot { width: 104px; flex: none; display: flex; flex-direction: column; align-items: center; text-align: center; position: relative; }
.slot::before { content: ""; position: absolute; top: 33px; left: 0; right: 0; height: 2px; background: var(--cream2); z-index: 0; }
.slot.done::before { background: var(--acc); }
.slot .ph { position: relative; z-index: 1; width: 68px; height: 68px; border-radius: 50%; background: center/cover; box-shadow: 0 0 0 4px var(--bg); }
.slot.done .ph { box-shadow: 0 0 0 4px var(--bg), 0 0 0 6px var(--acc); }
.slot.now .ph { box-shadow: 0 0 0 4px var(--bg), 0 0 0 6px var(--ok); }
.slot.later .ph { filter: grayscale(.6) opacity(.6); }
.slot b { margin-top: 9px; font-size: 14px; font-weight: 800; }
.slot span { font-size: 11px; color: var(--muted); font-weight: 600; margin-top: 1px; }
.slot em { margin-top: 5px; font-style: normal; font-size: 9.5px; font-weight: 800; letter-spacing: .04em; padding: 2px 8px; border-radius: 99px; }
.slot.done em { background: var(--cream); color: var(--acc); } .slot.now em { background: #E3F1E7; color: var(--ok); } .slot.later em { background: #F1ECE7; color: var(--muted); }
.feat { margin: 22px 16px 0; border-radius: 26px; overflow: hidden; background: #fff; box-shadow: var(--sh2); }
.feat .ph { height: 200px; background: #130804 url(/img/hero-2.webp) 50% 45%/cover; position: relative; }
.feat .ph i { position: absolute; left: 14px; top: 14px; display: flex; align-items: center; gap: 6px; height: 28px; padding: 0 11px; border-radius: 99px; background: rgb(255 247 238 / .92); font-style: normal; font-size: 11px; font-weight: 800; color: var(--acc); }
.feat .in { padding: 14px 16px 16px; display: flex; align-items: center; gap: 12px; }
.feat h3 { font: 700 20px/1.1 var(--serif); }
.feat p { font-size: 12px; color: var(--muted); margin-top: 3px; }
.feat .btn { margin-left: auto; height: 44px; padding: 0 16px; border-radius: 14px; background: var(--pr); color: #fff; display: flex; align-items: center; gap: 6px; font-weight: 800; font-size: 13px; white-space: nowrap; }
.circles { display: flex; gap: 14px; overflow: hidden; padding: 0 16px; }
.circles div { width: 70px; flex: none; text-align: center; font-size: 11.5px; font-weight: 700; color: var(--ink2); }
.circles .ph { width: 70px; height: 70px; border-radius: 24px; background: center/cover; margin-bottom: 7px; box-shadow: var(--sh1); }
.combo { margin: 0 16px; border-radius: 24px; background: var(--cream); padding: 16px; display: flex; gap: 14px; align-items: center; }
.combo .stack { display: flex; }
.combo .stack span { width: 54px; height: 54px; border-radius: 50%; background: center/cover; box-shadow: 0 0 0 3px var(--cream); margin-left: -16px; }
.combo .stack span:first-child { margin-left: 0; }
.combo h3 { font-size: 14.5px; font-weight: 800; }
.combo p { font-size: 11.5px; color: var(--ink2); margin-top: 2px; }
.combo s { color: var(--muted); font-size: 11.5px; margin-right: 6px; }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding: 0 16px; }
.card { background: #fff; border-radius: 20px; box-shadow: var(--sh1); overflow: hidden; }
.card .ph { aspect-ratio: 1/.82; background: center/cover; }
.card .in { padding: 10px 12px 12px; } .card h3 { font-size: 13.5px; font-weight: 800; } .card .row { justify-content: space-between; margin-top: 8px; }
"""
SHORT = {"patir": "Patir", "kruassan": "Kruassan", "somsa": "Somsa", "sinnabon": "Bulochka"}
slot = lambda st, pid, t, label: f"""<div class="slot {st}"><div class="ph" style="background-image:url({img(pid)})"></div><b>{t}</b><span>{SHORT[pid]}</span><em>{label}</em></div>"""
v4 = f"""
<header class="top"><span class="tb">{ic('menu', 23, 2.2)}</span><div class="logo">{logo_mark(48)}<b>BILLUR BAKERY</b></div>
  <div class="row" style="justify-content:flex-end;gap:2px"><span class="tb">{ic('search', 21, 2)}</span><span class="tb">{ic('shopping-cart', 21, 1.9)}<b class="badge">3</b></span></div></header>
<div class="ed"><span class="live"><i></i>Pech ishlayapti · 07:00–22:00</span><h1>Bugun ham <em>issiq,</em><br>bugun ham yangi</h1><p>Har bir non kun davomida soatma-soat pishadi. Qachon chiqishini koʻring.</p></div>
<div class="tl">{slot('done', 'patir', '07:00', 'TAYYOR')}{slot('done', 'kruassan', '09:00', 'TAYYOR')}{slot('now', 'somsa', '11:30', 'PISHMOQDA')}{slot('later', 'sinnabon', '14:00', 'KEYIN')}</div>
<div class="feat"><div class="ph"><i>{ic('flame', 13, 2.4)}12 daqiqa oldin pechdan chiqdi</i></div>
  <div class="in"><div><h3>Medovik</h3><p>Boʻlak · {money(22000)}</p></div><span class="btn">{ic('plus', 16, 2.6)}Savatga</span></div></div>
<div class="sec"><h2>Boʻlimlar</h2><a>Menyu {ic('arrow-right', 13, 2.2)}</a></div>
<div class="circles">{''.join(f'<div><div class="ph" style="background-image:url({img(c[3])})"></div>{c[1]}</div>' for c in CATS[:5])}</div>
<div class="sec"><h2>Nonushta toʻplami</h2></div>
<div class="combo"><div class="stack"><span style="background-image:url({img('patir')})"></span><span style="background-image:url({img('kruassan')})"></span><span style="background-image:url({img('choy')})"></span></div>
  <div><h3>Patir + kruassan + choy</h3><p><s>31 000</s><b style="color:var(--pr)">26 000 soʻm</b></p></div><span class="add" style="margin-left:auto">{ic('plus', 17, 2.6)}</span></div>
<div class="sec"><h2>Ommabop</h2><a>Hammasi {ic('arrow-right', 13, 2.2)}</a></div>
<div class="grid2">{card('kruassan')}{card('red-velvet')}</div>
"""

VARIANTS = [
    ("v1", "1 · Vitrina", "Katta toʻliq ekranli rasm, logo rasm ustida; kontent pastdan varaq boʻlib chiqadi.", v1_css, v1),
    ("v2", "2 · Bento boʻlimlar", "Salomlashish + rasmli boʻlim plitkalari (bento), aksiyalar karuseli, 2 ustunli mahsulotlar.", v2_css, v2),
    ("v3", "3 · Menyu daftari", "Butun menyu bosh sahifada: manzil, yopishqoq boʻlim tablari, roʻyxat, pastda savat paneli.", v3_css, v3),
    ("v4", "4 · Pech jadvali", "Novvoyxona hikoyasi: bugun nima qachon pishadi, «hozir pechdan» kartasi, nonushta toʻplami.", v4_css, v4),
]
for vid, name, _, css, body in VARIANTS:
    (OUT / f"{vid}.html").write_text(page(f"Billur · {name}", css, body), encoding="utf-8")

cards = "".join(f"""<figure><figcaption><b>{name}</b><span>{desc}</span></figcaption><iframe src="{vid}.html" scrolling="no"></iframe></figure>"""
                for vid, name, desc, _, _ in VARIANTS)
(OUT / "index.html").write_text(f"""<!doctype html><html lang="uz"><head><meta charset="utf-8"><title>Bosh sahifa variantlari</title><style>
@font-face {{ font-family: Manrope; src: url(/fonts/Manrope.ttf); font-weight: 200 800; }}
body {{ margin: 0; background: #E9E1D7; font: 14px Manrope, sans-serif; color: #2B1810; padding: 28px; }}
h1 {{ margin: 0 0 20px; font-size: 22px; }}
.wrap {{ display: flex; gap: 26px; align-items: flex-start; overflow-x: auto; }}
figure {{ margin: 0; flex: none; width: 390px; }}
figcaption {{ display: block; min-height: 64px; margin-bottom: 10px; }} figcaption b {{ display: block; font-size: 16px; }} figcaption span {{ font-size: 12.5px; color: #6c5a4f; }}
iframe {{ width: 390px; height: 1500px; border: 0; border-radius: 34px; background: #FAF6F1; box-shadow: 0 20px 50px rgb(60 30 10 / .18); }}
</style></head><body><h1>Billur Bakery · bosh sahifa variantlari</h1><div class="wrap">{cards}</div>
<script>document.querySelectorAll('iframe').forEach(f => f.onload = () => {{ f.style.height = f.contentDocument.documentElement.scrollHeight + 'px'; }});</script>
</body></html>""", encoding="utf-8")
print("written", [v[0] for v in VARIANTS])
