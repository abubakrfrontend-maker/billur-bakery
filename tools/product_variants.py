"""Product page layout variants as static phone mockups (design proposals, not app code).
   python -I tools/product_variants.py  ->  directions/product/v1..v6.html + index.html
   Open through the dev server: http://127.0.0.1:5173/directions/product/index.html"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from mock_kit import *  # noqa: F401,F403

OUT = ROOT / "directions" / "product"
OUT.mkdir(parents=True, exist_ok=True)

COMMON = """
.buybar { position: sticky; bottom: 0; z-index: 9; margin-top: 26px; display: flex; gap: 10px; align-items: center; padding: 12px 16px 16px; background: #FFFDFB;
  border-radius: 24px 24px 0 0; box-shadow: 0 -6px 24px rgb(60 30 10 / .08); }
.stepper { display: flex; align-items: center; height: 52px; border-radius: 99px; border: 1.5px solid var(--line); background: #fff; }
.stepper span { width: 42px; height: 50px; display: grid; place-items: center; }
.stepper b { min-width: 22px; text-align: center; font-size: 16px; }
.buy { flex: 1; height: 52px; border-radius: 99px; background: var(--pr); color: #fff; display: flex; align-items: center; justify-content: space-between; padding: 0 22px; font-weight: 800; font-size: 15px; }
.rbtn { width: 42px; height: 42px; border-radius: 50%; background: rgb(255 255 255 / .9); backdrop-filter: blur(8px); display: grid; place-items: center; color: var(--ink); box-shadow: 0 4px 14px rgb(0 0 0 / .1); }
.rate { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 700; color: var(--ink2); }
.rate .ic { color: var(--acc); }
.rate i { font-style: normal; font-weight: 600; color: var(--muted); }
.lbl { font-size: 15px; font-weight: 800; margin: 22px 0 10px; }
.desc { font-size: 13.5px; line-height: 1.55; color: var(--ink2); }
.sim { display: flex; gap: 10px; overflow: hidden; }
.sim > div { width: 130px; flex: none; background: #fff; border-radius: 18px; box-shadow: var(--sh1); overflow: hidden; }
.sim .ph { height: 96px; background: center/cover; }
.sim b { display: block; font-size: 12.5px; padding: 8px 10px 0; }
.sim span { display: block; font-size: 12px; font-weight: 800; color: var(--pr); padding: 2px 10px 10px; }
"""
FILL_STAR = ic("star", 14, 0).replace('fill="none"', 'fill="currentColor"')
sim = lambda ids: '<div class="sim">' + "".join(f'<div><div class="ph" style="background-image:url({img(i)})"></div><b>{P[i][0]}</b><span>{money(P[i][1])}</span></div>' for i in ids) + "</div>"
stepper = lambda n=1: f'<div class="stepper"><span>{ic("minus", 18, 2.4)}</span><b>{n}</b><span>{ic("plus", 18, 2.4)}</span></div>'
buybar = lambda total, label="Savatga": f'<div class="buybar">{stepper()}<div class="buy"><span>{label}</span><span>{total}</span></div></div>'

# ---------------------------------------------------------------- V1 Galereya + tarkib
v1_css = """
.photo { position: relative; height: 430px; background: url(/img/p/medovik.webp) center/cover; }
.photo .bar { position: absolute; left: 16px; right: 16px; top: 16px; display: flex; justify-content: space-between; }
.photo .bar div { display: flex; gap: 8px; }
.thumbs { position: absolute; left: 16px; bottom: 44px; display: flex; gap: 8px; }
.thumbs span { width: 52px; height: 52px; border-radius: 14px; background: center/cover; box-shadow: 0 0 0 2px rgb(255 255 255 / .7); }
.thumbs span.on { box-shadow: 0 0 0 2.5px #fff; }
.sheet { position: relative; margin-top: -28px; background: var(--bg); border-radius: 28px 28px 0 0; padding: 22px 18px 0; }
.top { display: flex; justify-content: space-between; align-items: center; }
.hit { height: 24px; padding: 0 10px; border-radius: 99px; background: var(--acc); color: #fff; font-size: 10.5px; font-weight: 800; letter-spacing: .06em; display: inline-flex; align-items: center; }
h1 { font: 700 32px/1.05 var(--serif); margin-top: 10px; }
.pr { display: flex; align-items: baseline; gap: 8px; margin-top: 8px; } .pr b { font-size: 24px; font-weight: 800; color: var(--pr); } .pr span { color: var(--muted); font-size: 13px; font-weight: 600; }
.facts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 18px; }
.facts div { background: #fff; border-radius: 16px; padding: 11px 10px; box-shadow: var(--sh1); }
.facts .ic { color: var(--acc); }
.facts b { display: block; font-size: 14px; margin-top: 6px; } .facts span { font-size: 10.5px; color: var(--muted); font-weight: 600; }
.opt2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.opt2 > div { border-radius: 18px; background: #fff; border: 1.5px solid var(--line); padding: 10px; display: flex; gap: 10px; align-items: center; }
.opt2 > div.on { border-color: var(--pr); background: #FFF8F1; }
.opt2 .ph { width: 46px; height: 46px; border-radius: 12px; background: center/cover; flex: none; }
.opt2 b { display: block; font-size: 13px; } .opt2 span { font-size: 12px; font-weight: 800; color: var(--pr); }
.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.chips span { display: flex; align-items: center; gap: 6px; height: 34px; padding: 0 12px; border-radius: 99px; background: var(--cream); color: var(--pr); font-size: 12.5px; font-weight: 700; }
"""
v1 = f"""
<div class="photo"><div class="bar"><span class="rbtn">{ic('chevron-left', 21, 2.2)}</span><div><span class="rbtn">{ic('share-2', 18, 2)}</span><span class="rbtn">{ic('heart', 19, 2)}</span></div></div>
  <div class="thumbs"><span class="on" style="background-image:url({img('medovik')})"></span><span style="background-image:url(/img/hero-2.webp)"></span><span style="background-image:url({img('napoleon')})"></span></div></div>
<div class="sheet">
  <div class="top"><span class="hit">XIT</span><span class="rate">{FILL_STAR}4.9 <i>· 1 320 ta baho</i></span></div>
  <h1>Medovik</h1>
  <div class="pr"><b>22 000 soʻm</b><span>/ boʻlak</span></div>
  <div class="facts"><div>{ic('scale', 18, 2)}<b>150 g</b><span>Ogʻirligi</span></div><div>{ic('flame', 18, 2)}<b>380 kkal</b><span>Quvvati</span></div><div>{ic('refrigerator', 18, 2)}<b>3 kun</b><span>Saqlash</span></div></div>
  <div class="lbl">Turini tanlang</div>
  <div class="opt2"><div class="on"><span class="ph" style="background-image:url({img('medovik')})"></span><div><b>Boʻlak</b><span>22 000</span></div></div>
    <div><span class="ph" style="background-image:url(/img/hero-2.webp)"></span><div><b>Butun · 1,2 kg</b><span>180 000</span></div></div></div>
  <div class="lbl">Tarkibi</div>
  <div class="chips"><span>{ic('droplet', 15, 2)}Asal</span><span>{ic('milk', 15, 2)}Smetana</span><span>{ic('wheat', 15, 2)}Un</span><span>{ic('egg', 15, 2)}Tuxum</span><span>{ic('nut', 15, 2)}Yongʻoq</span></div>
  <div class="lbl">Tavsif</div>
  <p class="desc">Yupqa asalli korjlar smetanali krem bilan qatlanadi va bir kecha dam oladi: shuning uchun ogʻizda erib ketadi.</p>
  <div class="lbl">Yana yoqishi mumkin</div>{sim(['napoleon', 'red-velvet', 'chizkeyk'])}
</div>{buybar('22 000 soʻm')}
"""

# ---------------------------------------------------------------- V2 Markazdagi taom
v2_css = """
.stage { position: relative; background: radial-gradient(120% 80% at 50% 0%, #F3E3D0 0%, var(--bg) 70%); padding: 16px 16px 0; text-align: center; }
.bar { display: flex; justify-content: space-between; align-items: center; }
.bar b { font-size: 14px; font-weight: 800; }
.bar .rbtn { background: #fff; }
.plate { position: relative; width: 290px; height: 290px; margin: 18px auto 0; border-radius: 50%; background: url(/img/p/medovik.webp) center/cover;
  box-shadow: 0 0 0 10px #fff, 0 24px 50px rgb(60 30 10 / .25); }
.plate i { position: absolute; right: -4px; top: 26px; padding: 8px 12px; border-radius: 16px; background: #fff; box-shadow: var(--sh2); font-style: normal; font-size: 12px; font-weight: 800; display: flex; gap: 5px; align-items: center; }
.plate i .ic { color: var(--acc); }
h1 { font: 700 34px/1.05 var(--serif); margin-top: 30px; }
.sub { font-size: 13px; color: var(--muted); margin-top: 6px; }
.seg { display: inline-grid; grid-template-columns: 1fr 1fr; margin-top: 18px; padding: 4px; border-radius: 99px; background: #fff; box-shadow: var(--sh1); }
.seg span { padding: 10px 20px; border-radius: 99px; font-size: 13px; font-weight: 800; color: var(--muted); }
.seg span.on { background: var(--pr); color: #fff; }
.pricebig { margin-top: 18px; font-size: 30px; font-weight: 800; color: var(--pr); }
.pricebig small { font-size: 14px; color: var(--muted); font-weight: 700; }
.stats { display: grid; grid-template-columns: repeat(4, 1fr); margin: 22px 16px 0; background: #fff; border-radius: 20px; box-shadow: var(--sh1); padding: 14px 6px; }
.stats div { text-align: center; } .stats div + div { border-left: 1px solid var(--line); }
.stats b { display: block; font-size: 15px; } .stats span { font-size: 10.5px; color: var(--muted); font-weight: 600; }
.body { padding: 0 18px; }
.center-buy { display: flex; gap: 10px; padding: 0 16px; margin-top: 20px; }
"""
v2 = f"""
<div class="stage"><div class="bar"><span class="rbtn">{ic('chevron-left', 21, 2.2)}</span><b>Tortlar</b><span class="rbtn">{ic('heart', 19, 2)}</span></div>
  <div class="plate"><i>{FILL_STAR}4.9</i></div>
  <h1>Medovik</h1><p class="sub">Asalli korjlar · smetanali krem · yongʻoq</p>
  <div class="seg"><span class="on">Boʻlak</span><span>Butun tort</span></div>
  <div class="pricebig">22 000 <small>soʻm</small></div></div>
<div class="stats"><div><b>150 g</b><span>Ogʻirlik</span></div><div><b>380</b><span>kkal</span></div><div><b>3 kun</b><span>Saqlash</span></div><div><b>1 320</b><span>Baho</span></div></div>
<div class="body"><div class="lbl">Tavsif</div><p class="desc">Yupqa asalli korjlar smetanali krem bilan qatlanadi va bir kecha dam oladi: shuning uchun ogʻizda erib ketadi.</p>
<div class="lbl">Bunga mos</div>{sim(['kapuchino', 'choy', 'napoleon'])}</div>
{buybar('22 000 soʻm')}
"""

# ---------------------------------------------------------------- V3 Qorongʻi premium
v3_css = """
html, body { background: #1A0D07; color: #F6EADB; }
.photo { position: relative; height: 470px; background: url(/img/hero-2.webp) 62% 50%/cover; }
.photo::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgb(26 13 7 / .35) 0%, rgb(26 13 7 / 0) 25%, rgb(26 13 7 / 0) 60%, #1A0D07 100%); }
.photo .bar { position: absolute; z-index: 1; left: 16px; right: 16px; top: 16px; display: flex; justify-content: space-between; }
.photo .rbtn { background: rgb(26 13 7 / .45); color: #F6EADB; box-shadow: none; }
.body { position: relative; margin-top: -90px; padding: 0 20px; z-index: 2; }
.kick { font: italic 18px var(--serif); color: var(--gold); }
h1 { font: 700 40px/1 var(--serif); margin-top: 4px; letter-spacing: -.01em; }
.meta { display: flex; gap: 14px; margin-top: 12px; font-size: 12.5px; color: #CDB8A4; font-weight: 600; }
.meta span { display: flex; align-items: center; gap: 5px; } .meta .ic { color: var(--gold); }
.rule { height: 1px; background: linear-gradient(90deg, transparent, #5A3A26, transparent); margin: 22px 0; }
.opts > div { display: flex; align-items: center; gap: 12px; padding: 14px 16px; border-radius: 18px; border: 1px solid #4A2E1E; margin-bottom: 10px; }
.opts > div.on { border-color: var(--gold); background: rgb(217 165 102 / .08); }
.opts .r { width: 20px; height: 20px; border-radius: 50%; border: 2px solid #6B4A35; flex: none; }
.opts .on .r { border: 6px solid var(--gold); }
.opts b { font-size: 14px; } .opts small { display: block; font-size: 11.5px; color: #A88E7A; font-weight: 600; }
.opts em { margin-left: auto; font-style: normal; font-weight: 800; color: var(--gold); }
.desc { color: #CDB8A4; }
.lbl { color: #F6EADB; }
.sim > div { background: #2A170D; box-shadow: none; } .sim b { color: #F6EADB; } .sim span { color: var(--gold); }
.buybar { background: #24130A; box-shadow: 0 -6px 24px rgb(0 0 0 / .3); }
.stepper { background: transparent; border-color: #4A2E1E; color: #F6EADB; }
.buy { background: var(--gold); color: #2B1810; }
"""
v3 = f"""
<div class="photo"><div class="bar"><span class="rbtn">{ic('chevron-left', 21, 2.2)}</span><span class="rbtn">{ic('heart', 19, 2)}</span></div></div>
<div class="body"><div class="kick">Uy retsepti boʻyicha</div><h1>Medovik</h1>
  <div class="meta"><span>{FILL_STAR}4.9 (1 320)</span><span>{ic('scale', 14, 2)}150 g</span><span>{ic('refrigerator', 14, 2)}3 kun</span></div>
  <div class="rule"></div>
  <div class="opts"><div class="on"><span class="r"></span><div><b>Boʻlak</b><small>1 kishilik</small></div><em>22 000</em></div>
    <div><span class="r"></span><div><b>Butun tort · 1,2 kg</b><small>8–10 kishilik</small></div><em>180 000</em></div></div>
  <div class="lbl">Tavsif</div><p class="desc">Yupqa asalli korjlar smetanali krem bilan qatlanadi va bir kecha dam oladi: shuning uchun ogʻizda erib ketadi.</p>
  <div class="lbl">Yana yoqishi mumkin</div>{sim(['napoleon', 'red-velvet', 'chizkeyk'])}
</div>{buybar('22 000 soʻm')}
"""

# ---------------------------------------------------------------- V4 Tort buyurtma (konstruktor)
v4_css = """
.photo { position: relative; height: 300px; margin: 12px 16px 0; border-radius: 28px; background: url(/img/hero-2.webp) 60% 50%/cover; }
.photo .bar { position: absolute; left: 12px; right: 12px; top: 12px; display: flex; justify-content: space-between; }
.photo .tag { position: absolute; left: 14px; bottom: 14px; padding: 7px 12px; border-radius: 99px; background: rgb(255 247 238 / .92); font-size: 11.5px; font-weight: 800; color: var(--acc); display: flex; gap: 6px; align-items: center; }
.body { padding: 0 18px; }
h1 { font: 700 30px/1.05 var(--serif); margin-top: 18px; }
.step { display: flex; align-items: center; gap: 8px; margin: 22px 0 10px; font-size: 15px; font-weight: 800; }
.step i { width: 24px; height: 24px; border-radius: 50%; background: var(--pr); color: #fff; font-style: normal; font-size: 12px; display: grid; place-items: center; }
.sizes { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.sizes div { border-radius: 16px; background: #fff; border: 1.5px solid var(--line); padding: 10px 4px; text-align: center; }
.sizes div.on { border-color: var(--pr); background: #FFF8F1; }
.sizes .ic { margin: 0 auto; color: var(--acc); }
.sizes b { display: block; font-size: 13px; margin-top: 5px; } .sizes small { display: block; font-size: 10px; color: var(--muted); font-weight: 600; }
.sizes span { display: block; font-size: 11px; font-weight: 800; color: var(--pr); margin-top: 4px; }
.field { height: 50px; border-radius: 16px; background: #fff; border: 1.5px solid var(--line); display: flex; align-items: center; gap: 10px; padding: 0 14px; font-size: 13.5px; color: var(--ink); }
.field .ic { color: var(--muted); } .field small { margin-left: auto; color: var(--muted); font-size: 11px; }
.adds > div { display: flex; align-items: center; gap: 12px; padding: 12px 14px; background: #fff; border-radius: 16px; box-shadow: var(--sh1); margin-bottom: 8px; }
.adds .ic.l { color: var(--acc); } .adds b { font-size: 13.5px; } .adds small { display: block; font-size: 11px; color: var(--muted); }
.adds em { margin-left: auto; font-style: normal; font-size: 12.5px; font-weight: 800; color: var(--pr); }
.cb { width: 22px; height: 22px; border-radius: 7px; border: 2px solid #D8C8B8; flex: none; display: grid; place-items: center; }
.cb.on { background: var(--pr); border-color: var(--pr); color: #fff; }
.dates { display: flex; gap: 8px; }
.dates span { flex: 1; height: 58px; border-radius: 16px; background: #fff; border: 1.5px solid var(--line); display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 12.5px; font-weight: 800; }
.dates span small { font-size: 10.5px; color: var(--muted); font-weight: 600; }
.dates span.on { border-color: var(--pr); background: #FFF8F1; }
.note { margin-top: 10px; display: flex; gap: 8px; font-size: 11.5px; color: var(--muted); } .note .ic { color: var(--acc); }
"""
v4 = f"""
<div class="photo"><div class="bar"><span class="rbtn">{ic('chevron-left', 21, 2.2)}</span><span class="rbtn">{ic('heart', 19, 2)}</span></div><span class="tag">{FILL_STAR}4.9 · 1 320 ta baho</span></div>
<div class="body"><h1>Medovik</h1><p class="desc" style="margin-top:6px">Bayram uchun butun tort: hajmini, yozuvini va kunini tanlang.</p>
  <div class="step"><i>1</i>Hajmi</div>
  <div class="sizes"><div>{ic('cake-slice', 20, 1.8)}<b>Boʻlak</b><small>1 kishi</small><span>22 000</span></div><div class="on">{ic('cake', 20, 1.8)}<b>1,2 kg</b><small>6–8 kishi</small><span>180 000</span></div>
    <div>{ic('cake', 22, 1.8)}<b>2 kg</b><small>10–12 kishi</small><span>290 000</span></div><div>{ic('cake', 24, 1.8)}<b>3 kg</b><small>16–20 kishi</small><span>420 000</span></div></div>
  <div class="step"><i>2</i>Tort ustiga yozuv</div>
  <div class="field">{ic('pen-line', 18, 2)}Tugʻilgan kuning bilan, Aziza!<small>28/40</small></div>
  <div class="step"><i>3</i>Qoʻshimchalar</div>
  <div class="adds"><div><span class="cb on">{ic('check', 14, 3)}</span>{ic('sparkles', 20, 1.8, 'l')}<div><b>Shamchalar</b><small>10 dona</small></div><em>+5 000</em></div>
    <div><span class="cb"></span>{ic('gift', 20, 1.8, 'l')}<div><b>Sovgʻa qutisi</b><small>Lenta bilan</small></div><em>+15 000</em></div></div>
  <div class="step"><i>4</i>Qachon kerak?</div>
  <div class="dates"><span>Bugun<small>18:00 dan</small></span><span class="on">Ertaga<small>7-dekabr</small></span><span>Shanba<small>8-dekabr</small></span><span>{ic('calendar-days', 18, 2)}<small>Sana</small></span></div>
  <div class="note">{ic('info', 15, 2)}Butun tortlar 1 kun oldin buyurtma qilinadi.</div>
</div>{buybar('185 000 soʻm', 'Buyurtma')}
"""

# ---------------------------------------------------------------- V5 Tablar + birga olinadi
v5_css = """
.bar { display: flex; justify-content: space-between; align-items: center; padding: 14px 16px 0; }
.bar .rbtn { background: #fff; }
.bar b { font-size: 14px; font-weight: 800; }
.photo { height: 320px; margin: 14px 16px 0; border-radius: 28px; background: url(/img/p/medovik.webp) center/cover; position: relative; }
.photo .dots { position: absolute; left: 0; right: 0; bottom: 12px; display: flex; justify-content: center; gap: 6px; }
.photo .dots i { width: 7px; height: 7px; border-radius: 99px; background: rgb(255 255 255 / .6); } .photo .dots i.on { width: 20px; background: #fff; }
.body { padding: 0 18px; }
.head { display: flex; justify-content: space-between; align-items: flex-start; margin-top: 18px; }
h1 { font: 700 30px/1.05 var(--serif); }
.head .p { text-align: right; } .head .p b { display: block; font-size: 21px; color: var(--pr); } .head .p span { font-size: 11.5px; color: var(--muted); font-weight: 600; }
.tabs { display: flex; gap: 22px; border-bottom: 1px solid var(--line); margin-top: 18px; }
.tabs span { padding: 0 0 10px; font-size: 14px; font-weight: 700; color: var(--muted); }
.tabs span.on { color: var(--pr); font-weight: 800; box-shadow: inset 0 -2.5px 0 var(--pr); }
.rev { background: #fff; border-radius: 18px; padding: 14px; box-shadow: var(--sh1); margin-bottom: 10px; }
.rev .who { display: flex; align-items: center; gap: 10px; }
.rev .av { width: 34px; height: 34px; border-radius: 50%; background: var(--cream2); color: var(--pr); display: grid; place-items: center; font-weight: 800; font-size: 13px; }
.rev b { font-size: 13px; } .rev small { display: block; font-size: 11px; color: var(--muted); }
.rev .st { margin-left: auto; display: flex; color: var(--acc); }
.rev p { font-size: 12.5px; color: var(--ink2); margin-top: 8px; line-height: 1.5; }
.score { display: flex; align-items: center; gap: 14px; margin: 14px 0; }
.score > b { font: 700 40px/1 var(--serif); }
.bars { flex: 1; display: grid; gap: 4px; }
.bars div { display: flex; align-items: center; gap: 6px; font-size: 10px; color: var(--muted); font-weight: 700; }
.bars i { flex: 1; height: 5px; border-radius: 9px; background: var(--line); overflow: hidden; } .bars i::before { content: ""; display: block; height: 100%; width: var(--w); background: var(--acc); }
.fbt { background: var(--cream); border-radius: 22px; padding: 14px; }
.fbt .it { display: flex; align-items: center; gap: 12px; padding: 7px 0; }
.fbt .ph { width: 48px; height: 48px; border-radius: 14px; background: center/cover; }
.fbt b { font-size: 13px; } .fbt small { display: block; font-size: 12px; font-weight: 800; color: var(--pr); }
.cb { margin-left: auto; width: 24px; height: 24px; border-radius: 8px; border: 2px solid #CDB7A2; display: grid; place-items: center; }
.cb.on { background: var(--pr); border-color: var(--pr); color: #fff; }
.fbt .tot { display: flex; justify-content: space-between; align-items: center; border-top: 1px dashed #CDB7A2; margin-top: 8px; padding-top: 12px; font-size: 13px; font-weight: 700; }
.fbt .tot b { font-size: 15px; color: var(--pr); } .fbt .tot s { color: var(--muted); font-size: 12px; margin-right: 6px; }
"""
fbt = lambda pid, on: f'<div class="it"><span class="ph" style="background-image:url({img(pid)})"></span><div><b>{P[pid][0]}</b><small>{money(P[pid][1])}</small></div><span class="cb{" on" if on else ""}">{ic("check", 14, 3) if on else ""}</span></div>'
v5 = f"""
<div class="bar"><span class="rbtn">{ic('chevron-left', 21, 2.2)}</span><b>Tortlar</b><span class="rbtn">{ic('heart', 19, 2)}</span></div>
<div class="photo"><div class="dots"><i class="on"></i><i></i><i></i></div></div>
<div class="body">
  <div class="head"><div><h1>Medovik</h1><span class="rate" style="margin-top:6px">{FILL_STAR}4.9 <i>· 1 320 ta baho</i></span></div><div class="p"><b>22 000</b><span>soʻm / boʻlak</span></div></div>
  <div class="tabs"><span>Tavsif</span><span>Tarkibi</span><span class="on">Sharhlar 128</span></div>
  <div class="score"><b>4.9</b><div class="bars"><div>5<i style="--w:88%"></i></div><div>4<i style="--w:9%"></i></div><div>3<i style="--w:2%"></i></div><div>2<i style="--w:1%"></i></div></div></div>
  <div class="rev"><div class="who"><span class="av">D</span><div><b>Dilnoza</b><small>2 kun oldin</small></div><span class="st">{FILL_STAR * 5}</span></div><p>Xuddi onamning medovigidek. Kremi shirin emas, korjlari yumshoq. Butun tort ham oldim, hammaga yoqdi.</p></div>
  <div class="rev"><div class="who"><span class="av">S</span><div><b>Sardor</b><small>1 hafta oldin</small></div><span class="st">{FILL_STAR * 5}</span></div><p>Yetkazish tez boʻldi, tort buzilmasdan keldi.</p></div>
  <div class="lbl">Koʻpincha birga olinadi</div>
  <div class="fbt">{fbt('medovik', True)}{fbt('kapuchino', True)}{fbt('ekler', False)}<div class="tot"><span>2 ta mahsulot</span><span><s>40 000</s><b>36 000 soʻm</b></span></div></div>
</div>{buybar('36 000 soʻm', 'Birga olish')}
"""

# ---------------------------------------------------------------- V6 Tezkor oyna (bottom sheet)
v6_css = """
body { height: 844px; overflow: hidden; position: relative; }
.behind { filter: blur(1.5px); }
.behind .top { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; padding: 12px 14px 0; height: 62px; }
.behind h2 { font: 700 21px var(--serif); padding: 16px 16px 6px; }
.li { display: flex; gap: 12px; padding: 10px 16px; } .li .ph { width: 84px; height: 84px; border-radius: 18px; background: center/cover; }
.li .ph { flex: none; } .li b { display: block; font-size: 14px; margin-top: 8px; } .li small { display: block; font-size: 13px; font-weight: 800; color: var(--pr); margin-top: 22px; }
.dim { position: absolute; inset: 0; background: rgb(30 14 6 / .45); }
.qs { position: absolute; left: 0; right: 0; bottom: 0; background: var(--bg); border-radius: 30px 30px 0 0; padding: 10px 18px 18px; box-shadow: 0 -10px 40px rgb(0 0 0 / .2); }
.grab { width: 44px; height: 5px; border-radius: 9px; background: #D8C8B8; margin: 0 auto 14px; }
.qs .x { position: absolute; right: 16px; top: 16px; width: 34px; height: 34px; border-radius: 50%; background: #fff; display: grid; place-items: center; box-shadow: var(--sh1); }
.qs .row1 { display: flex; gap: 14px; }
.qs .ph { width: 128px; height: 128px; border-radius: 24px; background: url(/img/p/kruassan.webp) center/cover; flex: none; }
.qs h1 { font: 700 24px/1.1 var(--serif); margin-top: 4px; padding-right: 36px; }
.qs .d { font-size: 12.5px; color: var(--muted); margin-top: 6px; line-height: 1.45; }
.qs .p { font-size: 19px; font-weight: 800; color: var(--pr); margin-top: 8px; }
.pills { display: flex; gap: 8px; flex-wrap: wrap; }
.pills span { height: 38px; padding: 0 14px; border-radius: 99px; background: #fff; border: 1.5px solid var(--line); display: flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 700; }
.pills span.on { border-color: var(--pr); background: #FFF8F1; color: var(--pr); }
.pills span em { font-style: normal; color: var(--acc); font-weight: 800; }
.qs .act { display: flex; gap: 10px; margin-top: 18px; }
.qs .more { text-align: center; margin-top: 12px; font-size: 12.5px; font-weight: 700; color: var(--acc); }
"""
v6 = f"""
<div class="behind"><div class="top"><span class="tb">{ic('menu', 23, 2.2)}</span><div class="logo">{logo_mark(44)}<b>BILLUR BAKERY</b></div><span></span></div>
  <h2>Shirin nonlar</h2>
  {''.join(f'<div class="li"><div class="ph" style="background-image:url({img(i)})"></div><div><b>{P[i][0]}</b><small>{money(P[i][1])}</small></div></div>' for i in ['kruassan', 'shok-kruassan', 'sinnabon', 'vatrushka', 'ponchik'])}</div>
<div class="dim"></div>
<div class="qs"><div class="grab"></div><span class="x">{ic('x', 18, 2.4)}</span>
  <div class="row1"><span class="ph"></span><div><span class="rate">{FILL_STAR}4.9 <i>· 860</i></span><h1>Sariyogʻli kruassan</h1><p class="d">72 qatlamli, haqiqiy sariyogʻda. Ertalab 7:00 da pishadi.</p><div class="p">12 000 soʻm</div></div></div>
  <div class="lbl">Ichiga qoʻshish</div>
  <div class="pills"><span class="on">Oddiy</span><span>Shokolad <em>+3 000</em></span><span>Pishloq <em>+4 000</em></span><span>Bodom <em>+5 000</em></span></div>
  <div class="act">{stepper(2)}<div class="buy"><span>Qoʻshish</span><span>24 000 soʻm</span></div></div>
  <div class="more">Toʻliq maʼlumot →</div>
</div>
"""

VARIANTS = [
    ("v1", "1 · Galereya + tarkib", "Katta rasm va kichik rasmlar, ogʻirlik/kkal/saqlash kartalari, rasmli tur tanlash, tarkib belgilari.", v1_css, v1),
    ("v2", "2 · Markazdagi taom", "Mahsulot dumaloq likopchada markazda, tur tugmasi, katta narx, 4 ta raqamli maʼlumot.", v2_css, v2),
    ("v3", "3 · Qorongʻi premium", "Toʻq jigarrang fon, rasm fonga singib ketadi, oltin rang, radio tanlovlar. Tort va desertlar uchun.", v3_css, v3),
    ("v4", "4 · Tort buyurtma", "Butun tort uchun qadam-baqadam: hajm (necha kishilik), ustiga yozuv, shamcha/quti, qaysi kun.", v4_css, v4),
    ("v5", "5 · Sharhlar + birga olinadi", "Rasm karta ichida, Tavsif/Tarkibi/Sharhlar tablari, baholar, «koʻpincha birga olinadi» toʻplami.", v5_css, v5),
    ("v6", "6 · Tezkor oyna", "Mahsulot roʻyxatdan chiqmasdan pastki oynada ochiladi: rasm, narx, qoʻshimcha, son, qoʻshish.", v6_css, v6),
]
for vid, name, _, css, body in VARIANTS:
    (OUT / f"{vid}.html").write_text(page(f"Billur · {name}", COMMON + css, body, nav=False), encoding="utf-8")
cards = "".join(f'<figure><figcaption><b>{n}</b><span>{d}</span></figcaption><iframe src="{v}.html" scrolling="no"></iframe></figure>' for v, n, d, _, _ in VARIANTS)
(OUT / "index.html").write_text(f"""<!doctype html><html lang="uz"><head><meta charset="utf-8"><title>Mahsulot sahifasi variantlari</title><style>
@font-face {{ font-family: Manrope; src: url(/fonts/Manrope.ttf); font-weight: 200 800; }}
body {{ margin: 0; background: #E9E1D7; font: 14px Manrope, sans-serif; color: #2B1810; padding: 28px; }} h1 {{ margin: 0 0 20px; font-size: 22px; }}
.wrap {{ display: flex; gap: 26px; align-items: flex-start; overflow-x: auto; }} figure {{ margin: 0; flex: none; width: 390px; }}
figcaption {{ display: block; min-height: 64px; margin-bottom: 10px; }} figcaption b {{ display: block; font-size: 16px; }} figcaption span {{ font-size: 12.5px; color: #6c5a4f; }}
iframe {{ width: 390px; height: 1500px; border: 0; border-radius: 34px; background: #FAF6F1; box-shadow: 0 20px 50px rgb(60 30 10 / .18); }}
</style></head><body><h1>Billur Bakery · mahsulot sahifasi variantlari</h1><div class="wrap">{cards}</div>
<script>document.querySelectorAll('iframe').forEach(f => f.onload = () => {{ f.style.height = f.contentDocument.documentElement.scrollHeight + 'px'; }});</script>
</body></html>""", encoding="utf-8")
print("written", [v[0] for v in VARIANTS])
