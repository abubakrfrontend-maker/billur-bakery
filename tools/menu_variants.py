"""Menu (catalogue) page layout variants as static phone mockups (design proposals, not app code).
   python -I tools/menu_variants.py  ->  directions/menu/v1..v6.html + index.html
   Open through the dev server: http://127.0.0.1:5173/directions/menu/index.html"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from mock_kit import *  # noqa: F401,F403

OUT = ROOT / "directions" / "menu"
OUT.mkdir(parents=True, exist_ok=True)

D = {"patir": "Sariyogʻli, tandirda yopilgan", "tandir": "Har kuni ertalab yopiladi", "baget": "Qarsildoq poʻstli fransuz noni", "donli": "Bugʻdoy, javdar, urugʻlar",
     "kruassan": "72 qatlam, haqiqiy sariyogʻ", "shok-kruassan": "Ichida qora shokolad", "sinnabon": "Dolchin va krem-pishloq", "vatrushka": "Yumshoq tvorog bilan",
     "ponchik": "Shakar kukuni bilan", "somsa": "Qat-qat xamir, mol goʻshti", "pirog": "Tovuq va qoʻziqorin", "xachapuri": "Sulguni pishlogʻi, tuxum",
     "medovik": "Asalli korjlar, smetanali krem", "napoleon": "Qatlamli xamir, vanilli krem", "red-velvet": "Qizil biskvit, pishloqli krem",
     "chizkeyk": "Nyu-York uslubida", "ekler": "Choux xamir, vanilli krem", "tiramisu": "Maskarpone va qahva", "makaron": "12 dona, 6 xil taʼm",
     "kukis": "Shokolad boʻlakchalari bilan", "kapuchino": "Arabika, sutli koʻpik", "choy": "Limon va yalpiz bilan"}
COUNT = {'non': 4, 'shirin': 6, 'pishiriq': 4, 'tort': 5, 'desert': 4, 'pechenye': 2, 'ichimlik': 3}  # real catalogue counts (src/data/catalog.ts)
CAT_IDS = {c[0]: [k for k, v in P.items() if v[2] == c[0]] for c in CATS}
HEAD_CSS = """
.ttl { display: flex; align-items: center; justify-content: space-between; padding: 18px 16px 0; }
.ttl h1 { font: 700 30px/1 var(--serif); }
.sbar { display: flex; gap: 10px; padding: 14px 16px 0; }
.fbtn { width: 48px; height: 48px; border-radius: 16px; background: #fff; box-shadow: var(--sh1); display: grid; place-items: center; flex: none; position: relative; }
.fbtn i { position: absolute; top: 9px; right: 9px; width: 8px; height: 8px; border-radius: 50%; background: var(--acc); }
"""
search = lambda filt=True: f'<div class="sbar"><div class="search">{ic("search", 18, 2)}Non, tort, shirinlik qidirish…</div>' + (f'<span class="fbtn">{ic("sliders-horizontal", 18, 2)}</span>' if filt else "") + "</div>"
plus = lambda s=30: f'<span class="add" style="width:{s}px;height:{s}px">{ic("plus", round(s * .53), 2.6)}</span>'
STAR = ic("star", 12, 0).replace('fill="none"', 'fill="currentColor"')

# ---------------------------------------------------------------- V1 Yon panel
v1_css = HEAD_CSS + """
.wrap { display: flex; margin-top: 14px; border-top: 1px solid var(--line); }
.rail { width: 86px; flex: none; background: #F3EBE2; padding: 6px 0 20px; }
.rail div { position: relative; display: flex; flex-direction: column; align-items: center; gap: 5px; padding: 12px 4px; font-size: 10.5px; font-weight: 700; color: var(--ink2); text-align: center; line-height: 1.15; }
.rail .ph { width: 48px; height: 48px; border-radius: 16px; background: center/cover; opacity: .9; }
.rail div.on { background: var(--bg); color: var(--pr); font-weight: 800; }
.rail div.on::before { content: ""; position: absolute; left: 0; top: 14px; bottom: 14px; width: 4px; border-radius: 0 4px 4px 0; background: var(--pr); }
.rail div.on .ph { opacity: 1; box-shadow: 0 0 0 2px var(--pr); }
.main { flex: 1; min-width: 0; padding: 14px 12px 0 14px; }
.main h2 { font: 700 20px var(--serif); }
.main .sub { font-size: 11.5px; color: var(--muted); margin-top: 2px; }
.mini { display: flex; gap: 6px; margin: 12px 0 4px; }
.mini span { height: 30px; padding: 0 11px; border-radius: 99px; background: #fff; font-size: 11.5px; font-weight: 700; display: flex; align-items: center; color: var(--ink2); box-shadow: var(--sh1); }
.mini span.on { background: var(--cream); color: var(--pr); box-shadow: none; }
.g { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 12px; }
.c { background: #fff; border-radius: 18px; box-shadow: var(--sh1); padding: 6px; }
.c .ph { aspect-ratio: 1/.9; border-radius: 13px; background: center/cover; }
.c b { display: block; font-size: 12.5px; margin: 7px 4px 0; line-height: 1.2; min-height: 30px; }
.c .row { justify-content: space-between; margin: 4px 4px 2px; } .c .price { font-size: 12.5px; }
"""
rail = "".join(f'<div class="{"on" if c[0] == "shirin" else ""}"><span class="ph" style="background-image:url({img(c[3])})"></span>{c[1]}</div>' for c in CATS)
v1 = f"""
<div class="ttl"><h1>Menyu</h1><span class="tb">{ic('heart', 22, 1.8)}</span></div>{search()}
<div class="wrap"><div class="rail">{rail}</div>
  <div class="main"><h2>Shirin nonlar</h2><div class="sub">{COUNT["shirin"]} ta mahsulot · har kuni 7:00 da</div>
    <div class="mini"><span class="on">Hammasi</span><span>Issiq</span><span>Chegirma</span></div>
    <div class="g">{''.join(f'<div class="c"><div class="ph" style="background-image:url({img(i)})"></div><b>{P[i][0]}</b><div class="row"><span class="price">{money(P[i][1])}</span>{plus(26)}</div></div>' for i in CAT_IDS['shirin'])}</div>
  </div></div>
"""

# ---------------------------------------------------------------- V2 Boʻlim banerlari
v2_css = HEAD_CSS + """
.banners { display: grid; gap: 12px; padding: 16px 16px 0; }
.bn { position: relative; height: 118px; border-radius: 24px; overflow: hidden; background: #2B1810 center/cover; color: #FFF7EE; display: flex; align-items: center; padding: 0 20px; }
.bn::before { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, rgb(30 12 4 / .88) 0%, rgb(30 12 4 / .55) 45%, rgb(30 12 4 / 0) 75%); }
.bn > * { position: relative; }
.bn h2 { font: 700 24px/1 var(--serif); }
.bn p { font-size: 11.5px; color: rgb(255 247 238 / .75); margin-top: 6px; font-weight: 600; }
.bn .n { position: absolute; right: 16px; top: 14px; height: 26px; padding: 0 10px; border-radius: 99px; background: rgb(255 247 238 / .2); backdrop-filter: blur(6px); font-size: 11px; font-weight: 800; display: flex; align-items: center; }
.bn .go { position: absolute; right: 16px; bottom: 14px; width: 34px; height: 34px; border-radius: 50%; background: #FFF7EE; color: var(--pr); display: grid; place-items: center; }
.bn.big { height: 170px; } .bn.big h2 { font-size: 30px; }
.half { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.half .bn { height: 140px; align-items: flex-end; padding: 16px; } .half .bn::before { background: linear-gradient(180deg, rgb(30 12 4 / 0) 30%, rgb(30 12 4 / .85)); } .half .bn h2 { font-size: 19px; }
"""
bn = lambda c, cls="", sub="": f'<div class="bn {cls}" style="background-image:url({img(c[3])})"><span class="n">{COUNT[c[0]]} ta</span><div><h2>{c[1]}</h2><p>{sub}</p></div><span class="go">{ic("arrow-right", 16, 2.4)}</span></div>'
v2 = f"""
<div class="ttl"><h1>Menyu</h1><span class="tb">{ic('heart', 22, 1.8)}</span></div>{search(False)}
<div class="banners">
  <div class="bn big" style="background-image:url(/img/hero-1.webp)"><span class="n">4 ta</span><div><h2>Nonlar</h2><p>Tandirdan, har kuni 6:00 dan</p></div><span class="go">{ic("arrow-right", 16, 2.4)}</span></div>
  {bn(CATS[1], '', 'Kruassan, bulochka, ponchik')}
  <div class="half">{bn(CATS[2], '', 'Somsa, pirog')}{bn(CATS[4], '', 'Ekler, tiramisu')}</div>
  {bn(CATS[3], '', 'Boʻlak yoki butun tort, buyurtma bilan')}
  <div class="half">{bn(CATS[5], '', 'Uy pechenyesi')}{bn(CATS[6], '', 'Qahva, choy')}</div>
</div>
"""

# ---------------------------------------------------------------- V3 Javonlar
v3_css = HEAD_CSS + """
.chips { display: flex; gap: 8px; overflow: hidden; padding: 14px 16px 0; }
.chips span { height: 36px; padding: 0 14px; border-radius: 99px; background: #fff; box-shadow: var(--sh1); display: flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 700; white-space: nowrap; }
.chips span.on { background: var(--pr); color: #fff; box-shadow: none; }
.shelf h2 { display: flex; align-items: baseline; gap: 8px; } .shelf h2 small { font: 600 12px Manrope; color: var(--muted); }
.sc { width: 150px; flex: none; }
.sc .ph { height: 150px; border-radius: 22px; background: center/cover; position: relative; box-shadow: var(--sh1); }
.sc .ph .add { position: absolute; right: 8px; bottom: 8px; box-shadow: 0 4px 12px rgb(0 0 0 / .25); }
.sc .ph i { position: absolute; left: 8px; top: 8px; padding: 3px 8px; border-radius: 99px; background: #fff; font-style: normal; font-size: 9.5px; font-weight: 800; color: var(--acc); }
.sc b { display: block; font-size: 13px; margin-top: 8px; } .sc span.p { display: block; font-size: 13px; font-weight: 800; color: var(--pr); margin-top: 2px; }
.sc small { display: block; font-size: 11px; color: var(--muted); margin-top: 1px; }
"""
def shelf(c, tags={}):
    items = "".join(f'<div class="sc"><div class="ph" style="background-image:url({img(i)})">{f"<i>{tags[i]}</i>" if i in tags else ""}{plus(30)}</div><b>{P[i][0]}</b><small>{D[i]}</small><span class="p">{money(P[i][1])}</span></div>' for i in CAT_IDS[c[0]][:4] if i in D)
    return f'<div class="shelf"><div class="sec"><h2>{c[1]} <small>{COUNT[c[0]]} ta</small></h2><a>Hammasi {ic("arrow-right", 13, 2.2)}</a></div><div class="scroll">{items}</div></div>'
v3 = f"""
<div class="ttl"><h1>Menyu</h1><span class="tb">{ic('heart', 22, 1.8)}</span></div>{search()}
<div class="chips"><span class="on">Hammasi</span><span>{ic('flame', 14, 2.2)}Issiq</span><span>{ic('percent', 14, 2.2)}Chegirma</span><span>{ic('star', 14, 2.2)}Eng yaxshi</span></div>
{shelf(CATS[0], {'patir': 'XIT'})}{shelf(CATS[1], {'kruassan': 'ISSIQ'})}{shelf(CATS[2])}{shelf(CATS[3], {'medovik': 'XIT'})}
"""

# ---------------------------------------------------------------- V4 Katta kartalar
v4_css = HEAD_CSS + """
.chips { display: flex; gap: 8px; overflow: hidden; padding: 14px 16px 0; }
.chips span { height: 38px; padding: 0 14px 0 6px; border-radius: 99px; background: #fff; box-shadow: var(--sh1); display: flex; align-items: center; gap: 7px; font-size: 12.5px; font-weight: 700; white-space: nowrap; }
.chips span .ph { width: 28px; height: 28px; border-radius: 50%; background: center/cover; }
.chips span.on { background: var(--pr); color: #fff; }
.feed { display: grid; gap: 16px; padding: 16px 16px 0; }
.bc { background: #fff; border-radius: 26px; box-shadow: var(--sh1); overflow: hidden; }
.bc .ph { height: 210px; background: center/cover; position: relative; }
.bc .ph .h { position: absolute; right: 12px; top: 12px; width: 36px; height: 36px; border-radius: 50%; background: rgb(255 255 255 / .9); display: grid; place-items: center; }
.bc .ph i { position: absolute; left: 12px; top: 12px; height: 26px; padding: 0 10px; border-radius: 99px; background: var(--acc); color: #fff; font-style: normal; font-size: 10.5px; font-weight: 800; display: flex; align-items: center; letter-spacing: .04em; }
.bc .in { padding: 14px 16px 16px; }
.bc .top { display: flex; justify-content: space-between; align-items: baseline; }
.bc h3 { font: 700 21px/1.1 var(--serif); }
.bc .rate { font-size: 12px; font-weight: 700; color: var(--ink2); display: flex; gap: 4px; align-items: center; } .bc .rate .ic { color: var(--acc); }
.bc p { font-size: 12.5px; color: var(--muted); margin-top: 4px; }
.bc .row { justify-content: space-between; margin-top: 12px; }
.bc .price { font-size: 18px; }
.bc .btn { height: 42px; padding: 0 18px; border-radius: 14px; background: var(--pr); color: #fff; display: flex; align-items: center; gap: 6px; font-weight: 800; font-size: 13px; }
"""
bc = lambda i, tag="": f'<div class="bc"><div class="ph" style="background-image:url({img(i)})">{f"<i>{tag}</i>" if tag else ""}<span class="h">{ic("heart", 18, 2)}</span></div><div class="in"><div class="top"><h3>{P[i][0]}</h3><span class="rate">{STAR}4.9</span></div><p>{D[i]}</p><div class="row"><span class="price">{money(P[i][1])}</span><span class="btn">{ic("plus", 16, 2.6)}Savatga</span></div></div></div>'
v4 = f"""
<div class="ttl"><h1>Menyu</h1><span class="tb">{ic('search', 22, 2)}</span></div>
<div class="chips"><span class="on" style="padding-left:14px">Hammasi</span>{''.join(f'<span><span class="ph" style="background-image:url({img(c[3])})"></span>{c[1]}</span>' for c in CATS[:4])}</div>
<div class="feed">{bc('kruassan', 'ISSIQ')}{bc('medovik', 'XIT')}{bc('somsa')}</div>
"""

# ---------------------------------------------------------------- V5 Menyu taxtasi (narxlar roʻyxati)
v5_css = HEAD_CSS + """
html, body { background: #F6EEE3; }
.paper { margin: 16px 14px 0; background: #FFFCF7; border-radius: 26px; padding: 6px 18px 10px; box-shadow: var(--sh1);
  background-image: radial-gradient(rgb(104 41 5 / .035) 1px, transparent 1px); background-size: 6px 6px; }
.blk { padding: 14px 0 6px; } .blk + .blk { border-top: 1px dashed #DCC9B5; }
.blk h2 { display: flex; align-items: center; gap: 10px; font: 700 22px var(--serif); color: var(--brand); }
.blk h2 .ic { color: var(--acc); }
.blk h2 small { margin-left: auto; font: 700 10.5px Manrope; letter-spacing: .14em; color: var(--muted); }
.ln { display: flex; align-items: center; gap: 10px; padding: 9px 0; }
.ln .ph { width: 40px; height: 40px; border-radius: 12px; background: center/cover; flex: none; }
.ln .t { flex: 1; min-width: 0; }
.ln .t div { display: flex; align-items: baseline; gap: 6px; }
.ln b { font-size: 14px; white-space: nowrap; }
.ln .dots { flex: 1; border-bottom: 2px dotted #D3BFA9; transform: translateY(-4px); }
.ln .pr { font-size: 14px; font-weight: 800; color: var(--pr); white-space: nowrap; }
.ln small { display: block; font-size: 11px; color: var(--muted); margin-top: 1px; }
.ln .q { width: 28px; height: 28px; border-radius: 50%; border: 1.5px solid var(--pr); color: var(--pr); display: grid; place-items: center; flex: none; }
.ln .q.on { background: var(--pr); color: #fff; font-size: 12px; font-weight: 800; }
"""
def blk(c, on={}):
    rows = "".join(f'<div class="ln"><span class="ph" style="background-image:url({img(i)})"></span><div class="t"><div><b>{P[i][0]}</b><span class="dots"></span><span class="pr">{P[i][1] // 1000} 000</span></div><small>{D[i]}</small></div>'
                   + (f'<span class="q on">{on[i]}</span>' if i in on else f'<span class="q">{ic("plus", 15, 2.6)}</span>') + "</div>" for i in CAT_IDS[c[0]] if i in D)
    return f'<div class="blk"><h2>{ic(c[2], 20, 1.8)}{c[1]}<small>SOʻM</small></h2>{rows}</div>'
v5 = f"""
<div class="ttl"><h1>Menyu</h1><span class="tb">{ic('heart', 22, 1.8)}</span></div>{search()}
<div class="paper">{blk(CATS[0], {'patir': 2})}{blk(CATS[1], {'kruassan': 1})}{blk(CATS[3])}</div>
"""

# ---------------------------------------------------------------- V6 Pinterest (masonry)
v6_css = HEAD_CSS + """
.chips { display: flex; gap: 8px; overflow: hidden; padding: 14px 16px 0; }
.chips span { height: 36px; padding: 0 14px; border-radius: 99px; border: 1.5px solid var(--line); display: flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 700; white-space: nowrap; color: var(--ink2); }
.chips span.on { background: var(--ink); border-color: var(--ink); color: #fff; }
.sort { display: flex; justify-content: space-between; align-items: center; padding: 14px 16px 0; font-size: 12.5px; color: var(--muted); font-weight: 600; }
.sort b { color: var(--ink); display: flex; align-items: center; gap: 4px; }
.mas { columns: 2; column-gap: 10px; padding: 12px 16px 0; }
.mc { break-inside: avoid; margin-bottom: 10px; position: relative; border-radius: 22px; overflow: hidden; background: center/cover; color: #fff; }
.mc::before { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgb(20 8 3 / 0) 45%, rgb(20 8 3 / .82)); }
.mc > * { position: relative; }
.mc .in { position: absolute; left: 12px; right: 12px; bottom: 12px; display: flex; align-items: flex-end; justify-content: space-between; gap: 6px; }
.mc b { display: block; font-size: 13.5px; line-height: 1.15; } .mc span.p { display: block; font-size: 12.5px; font-weight: 800; color: #FFE2BF; margin-top: 3px; }
.mc .add { background: #FFF7EE; color: var(--pr); }
.mc i { position: absolute; left: 10px; top: 10px; padding: 3px 8px; border-radius: 99px; background: var(--acc); font-style: normal; font-size: 9.5px; font-weight: 800; }
.mc .h { position: absolute; right: 10px; top: 10px; width: 30px; height: 30px; border-radius: 50%; background: rgb(255 255 255 / .25); backdrop-filter: blur(6px); display: grid; place-items: center; }
"""
mc = lambda i, h, tag="": f'<div class="mc" style="height:{h}px;background-image:url({img(i)})">{f"<i>{tag}</i>" if tag else ""}<span class="h">{ic("heart", 15, 2.2)}</span><div class="in"><div><b>{P[i][0]}</b><span class="p">{money(P[i][1])}</span></div>{plus(30)}</div></div>'
v6 = f"""
<div class="ttl"><h1>Menyu</h1><span class="tb">{ic('heart', 22, 1.8)}</span></div>{search()}
<div class="chips"><span class="on">Hammasi</span>{''.join(f'<span>{c[1]}</span>' for c in CATS[:4])}</div>
<div class="sort"><span>{sum(COUNT.values())} ta mahsulot</span><b>Mashhurlari {ic('chevron-down', 15, 2.4)}</b></div>
<div class="mas">{mc('kruassan', 230, 'ISSIQ')}{mc('medovik', 180)}{mc('kapuchino', 200)}{mc('somsa', 250, 'XIT')}{mc('red-velvet', 230)}{mc('sinnabon', 180)}{mc('ekler', 200)}{mc('patir', 170)}</div>
"""

VARIANTS = [
    ("v1", "1 · Yon panel", "Chapda boʻlimlar ustuni (rasmli), oʻngda tanlangan boʻlim mahsulotlari. Uzum Market / Lavka uslubi.", v1_css, v1),
    ("v2", "2 · Boʻlim bannerlari", "Avval katta rasmli boʻlim kartalari; bosilganda oʻsha boʻlim ochiladi.", v2_css, v2),
    ("v3", "3 · Javonlar", "Har boʻlim alohida gorizontal qator: Nonlar, Shirin nonlar, Tortlar… «Hammasi» bilan.", v3_css, v3),
    ("v4", "4 · Katta kartalar", "Bitta ustun, katta rasm, nom, tavsif, narx va «Savatga». Instagram lentasidek.", v4_css, v4),
    ("v5", "5 · Menyu taxtasi", "Kafe menyusidek narxlar roʻyxati: nom …… narx, kichik rasm, tez qoʻshish. Eng ixcham.", v5_css, v5),
    ("v6", "6 · Pinterest", "Turli balandlikdagi rasmli kartalar, narx va + rasm ustida, saralash tugmasi.", v6_css, v6),
]
for vid, name, _, css, body in VARIANTS:
    (OUT / f"{vid}.html").write_text(page(f"Billur · {name}", css, body, nav="menu"), encoding="utf-8")
cards = "".join(f'<figure><figcaption><b>{n}</b><span>{d}</span></figcaption><iframe src="{v}.html" scrolling="no"></iframe></figure>' for v, n, d, _, _ in VARIANTS)
(OUT / "index.html").write_text(f"""<!doctype html><html lang="uz"><head><meta charset="utf-8"><title>Menyu sahifasi variantlari</title><style>
@font-face {{ font-family: Manrope; src: url(/fonts/Manrope.ttf); font-weight: 200 800; }}
body {{ margin: 0; background: #E9E1D7; font: 14px Manrope, sans-serif; color: #2B1810; padding: 28px; }} h1 {{ margin: 0 0 20px; font-size: 22px; }}
.wrap {{ display: flex; gap: 26px; align-items: flex-start; overflow-x: auto; }} figure {{ margin: 0; flex: none; width: 390px; }}
figcaption {{ display: block; min-height: 64px; margin-bottom: 10px; }} figcaption b {{ display: block; font-size: 16px; }} figcaption span {{ font-size: 12.5px; color: #6c5a4f; }}
iframe {{ width: 390px; height: 1500px; border: 0; border-radius: 34px; background: #FAF6F1; box-shadow: 0 20px 50px rgb(60 30 10 / .18); }}
</style></head><body><h1>Billur Bakery · menyu sahifasi variantlari</h1><div class="wrap">{cards}</div>
<script>document.querySelectorAll('iframe').forEach(f => f.onload = () => {{ f.style.height = f.contentDocument.documentElement.scrollHeight + 'px'; }});</script>
</body></html>""", encoding="utf-8")
print("written", [v[0] for v in VARIANTS])
