"""Cart page layout variants as static phone mockups (design proposals, not app code).
   python -I tools/cart_variants.py  ->  directions/cart/v1..v6.html + index.html
   Open through the dev server: http://127.0.0.1:5173/directions/cart/index.html"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from mock_kit import *  # noqa: F401,F403

OUT = ROOT / "directions" / "cart"
OUT.mkdir(parents=True, exist_ok=True)

LINES = [("somsa", "1 dona", 2), ("medovik", "Boʻlak", 1), ("kruassan", "1 dona", 3)]
SUB = sum(P[i][1] * q for i, _, q in LINES)          # 78 000
DELIVERY, FREE_FROM = 15000, 150000
TOTAL = SUB + DELIVERY
num = lambda n: f"{n:,}".replace(",", " ")

COMMON = """
.ttl { display: flex; align-items: center; justify-content: space-between; padding: 18px 16px 0; }
.ttl h1 { font: 700 30px/1 var(--serif); }
.ttl .clr { display: flex; align-items: center; gap: 5px; font-size: 12.5px; font-weight: 700; color: var(--muted); }
.lbl { font-size: 15px; font-weight: 800; margin: 22px 0 10px; }
.st { display: flex; align-items: center; height: 34px; border-radius: 99px; background: var(--cream); }
.st span { width: 32px; height: 34px; display: grid; place-items: center; color: var(--pr); }
.st span.p { width: 34px; border-radius: 50%; background: var(--pr); color: #fff; }
.st b { min-width: 18px; text-align: center; font-size: 13.5px; }
.cta { position: sticky; bottom: 70px; z-index: 8; margin: 22px 16px -8px; height: 56px; border-radius: 99px; background: var(--pr); color: #fff; display: flex; align-items: center; justify-content: space-between;
  padding: 0 24px; font-weight: 800; font-size: 15.5px; box-shadow: 0 10px 24px rgb(88 40 15 / .3); }
.sum { background: #fff; border-radius: 22px; box-shadow: var(--sh1); padding: 14px 18px; }
.sum div { display: flex; justify-content: space-between; padding: 5px 0; font-size: 13.5px; color: var(--ink2); }
.sum div b { color: var(--ink); }
.sum .tot { border-top: 1px dashed var(--line); margin-top: 6px; padding-top: 12px; font-size: 16px; font-weight: 800; color: var(--ink); }
.sum .tot b { font-size: 19px; }
.sum .save { color: var(--ok); } .sum .save b { color: var(--ok); }
.promo { display: flex; align-items: center; gap: 10px; height: 52px; border-radius: 18px; background: #fff; border: 1.5px dashed #D8C3AE; padding: 0 6px 0 14px; color: var(--muted); font-size: 13.5px; }
.promo .ic { color: var(--acc); }
.promo span.ap { margin-left: auto; height: 40px; padding: 0 16px; border-radius: 13px; background: var(--cream); color: var(--pr); font-weight: 800; display: flex; align-items: center; }
"""
stp = lambda q: f'<span class="st"><span>{ic("minus", 15, 2.6)}</span><b>{q}</b><span class="p">{ic("plus", 15, 2.6)}</span></span>'
summary = lambda extra="": f'<div class="sum"><div><span>Mahsulotlar · 6 ta</span><b>{money(SUB)}</b></div><div><span>Yetkazish</span><b>{money(DELIVERY)}</b></div>{extra}<div class="tot"><span>Jami</span><b>{money(TOTAL)}</b></div></div>'
cta = lambda label="Rasmiylashtirish", total=TOTAL: f'<div class="cta"><span>{label}</span><span>{money(total)}</span></div>'

# ---------------------------------------------------------------- V1 Chek
v1_css = COMMON + """
.mode { display: grid; grid-template-columns: 1fr 1fr; margin: 16px 16px 0; padding: 4px; border-radius: 16px; background: #fff; box-shadow: var(--sh1); }
.mode span { height: 42px; border-radius: 12px; display: flex; align-items: center; justify-content: center; gap: 7px; font-size: 13px; font-weight: 800; color: var(--muted); }
.mode span.on { background: var(--pr); color: #fff; }
.receipt { position: relative; margin: 18px 16px 0; background: #FFFDF9; padding: 22px 20px 26px; filter: drop-shadow(0 8px 18px rgb(60 30 10 / .1));
  --z: radial-gradient(circle at 8px 0, transparent 7px, #FFFDF9 7.5px) -8px 0/16px 100% repeat-x; }
.receipt::before, .receipt::after { content: ""; position: absolute; left: 0; right: 0; height: 10px; background: radial-gradient(circle at 8px 10px, transparent 7px, #FFFDF9 7.5px) 0 0/16px 10px repeat-x; }
.receipt::before { top: -10px; } .receipt::after { bottom: -10px; transform: scaleY(-1); }
.rh { text-align: center; color: var(--brand); }
.rh .mk { margin: 0 auto; }
.rh b { display: block; font-size: 12px; font-weight: 800; letter-spacing: .14em; margin-top: 6px; }
.rh small { display: block; font-size: 11px; color: var(--muted); margin-top: 2px; letter-spacing: .04em; }
.dash { border-top: 2px dashed #E2D2C1; margin: 16px 0; }
.it { display: flex; align-items: center; gap: 12px; padding: 8px 0; }
.it .ph { width: 52px; height: 52px; border-radius: 14px; background: center/cover; flex: none; }
.it .t { flex: 1; min-width: 0; } .it b { display: block; font-size: 14px; } .it small { font-size: 11.5px; color: var(--muted); font-family: ui-monospace, Consolas, monospace; }
.it .r { text-align: right; } .it .r b { font-size: 14px; color: var(--pr); }
.it .r .st { margin-top: 6px; height: 28px; } .it .r .st span { width: 26px; height: 28px; } .it .r .st span.p { width: 28px; }
.rl { display: flex; justify-content: space-between; font-size: 13px; padding: 4px 0; color: var(--ink2); font-family: ui-monospace, Consolas, monospace; }
.rl.big { font: 800 18px Manrope; color: var(--ink); padding-top: 8px; }
.bars { height: 34px; margin-top: 16px; background: repeating-linear-gradient(90deg, #2B1810 0 2px, transparent 2px 4px, #2B1810 4px 5px, transparent 5px 8px, #2B1810 8px 11px, transparent 11px 13px); opacity: .75; }
.thanks { text-align: center; font: italic 14px var(--serif); color: var(--acc); margin-top: 10px; }
"""
v1 = f"""
<div class="ttl"><h1>Savat</h1><span class="clr">{ic('trash-2', 14, 2)}Tozalash</span></div>
<div class="mode"><span class="on">{ic('truck', 16, 2)}Yetkazish</span><span>{ic('store', 16, 2)}Olib ketish</span></div>
<div class="receipt"><div class="rh">{logo_mark(54)}<b>BILLUR BAKERY</b><small>6-dekabr · 14:32</small></div><div class="dash"></div>
  {''.join(f'<div class="it"><span class="ph" style="background-image:url({img(i)})"></span><div class="t"><b>{P[i][0]}</b><small>{q} × {num(P[i][1])}</small></div><div class="r"><b>{num(P[i][1] * q)}</b>{stp(q)}</div></div>' for i, u, q in LINES)}
  <div class="dash"></div>
  <div class="rl"><span>Mahsulotlar</span><span>{num(SUB)}</span></div><div class="rl"><span>Yetkazish</span><span>{num(DELIVERY)}</span></div>
  <div class="rl big"><span>JAMI</span><span>{money(TOTAL)}</span></div>
  <div class="bars"></div><div class="thanks">Rahmat, yoqimli ishtaha!</div></div>
<div class="pad" style="margin-top:26px"><div class="promo">{ic('ticket-percent', 19, 2)}Promokod<span class="ap">Qoʻllash</span></div></div>
{cta()}
"""

# ---------------------------------------------------------------- V2 Bir sahifada (savat + rasmiylashtirish)
v2_css = COMMON + """
.body { padding: 0 16px; }
.lines { background: #fff; border-radius: 22px; box-shadow: var(--sh1); padding: 4px 14px; margin-top: 16px; }
.ln { display: flex; align-items: center; gap: 12px; padding: 10px 0; } .ln + .ln { border-top: 1px solid var(--line); }
.ln .ph { width: 48px; height: 48px; border-radius: 13px; background: center/cover; flex: none; }
.ln .t { flex: 1; min-width: 0; } .ln b { display: block; font-size: 13.5px; } .ln small { font-size: 12px; font-weight: 800; color: var(--pr); }
.ln .st { height: 30px; } .ln .st span { width: 28px; height: 30px; } .ln .st span.p { width: 30px; }
.seg { display: grid; grid-template-columns: 1fr 1fr; padding: 4px; border-radius: 16px; background: var(--cream); }
.seg span { height: 40px; border-radius: 12px; display: flex; align-items: center; justify-content: center; gap: 7px; font-size: 13px; font-weight: 800; color: var(--ink2); }
.seg span.on { background: #fff; color: var(--pr); box-shadow: var(--sh1); }
.addr { margin-top: 10px; display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 18px; background: #fff; box-shadow: var(--sh1); }
.addr .map { width: 54px; height: 54px; border-radius: 14px; flex: none; position: relative; overflow: hidden;
  background: linear-gradient(135deg, #EDE4D6 0 40%, #E4D8C6 40% 42%, #EDE4D6 42%), linear-gradient(45deg, transparent 48%, #fff 48% 54%, transparent 54%); background-blend-mode: multiply; }
.addr .map .ic { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -60%); color: var(--danger, #B93A2B); }
.addr b { display: block; font-size: 13.5px; } .addr small { font-size: 11.5px; color: var(--muted); }
.addr .chg { margin-left: auto; color: var(--acc); font-size: 12.5px; font-weight: 800; }
.times, .pays { display: flex; gap: 8px; }
.times span { flex: 1; height: 54px; border-radius: 16px; background: #fff; border: 1.5px solid var(--line); display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 12.5px; font-weight: 800; }
.times span small { font-size: 10.5px; color: var(--muted); font-weight: 600; }
.times span.on, .pays span.on { border-color: var(--pr); background: #FFF8F1; color: var(--pr); }
.pays span { flex: 1; height: 50px; border-radius: 16px; background: #fff; border: 1.5px solid var(--line); display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 13px; font-weight: 800; }
.pays .ic { color: var(--acc); }
"""
v2 = f"""
<div class="ttl"><h1>Savat</h1><span class="clr">{ic('trash-2', 14, 2)}Tozalash</span></div>
<div class="body">
  <div class="lines">{''.join(f'<div class="ln"><span class="ph" style="background-image:url({img(i)})"></span><div class="t"><b>{P[i][0]}</b><small>{money(P[i][1] * q)}</small></div>{stp(q)}</div>' for i, u, q in LINES)}</div>
  <div class="lbl">Qanday olasiz?</div>
  <div class="seg"><span class="on">{ic('truck', 16, 2)}Yetkazish</span><span>{ic('store', 16, 2)}Olib ketish</span></div>
  <div class="addr"><span class="map">{ic('map-pin', 22, 2.4)}</span><div><b>Navoiy koʻchasi, 15</b><small>12-xonadon · 3-podyezd</small></div><span class="chg">Oʻzgartirish</span></div>
  <div class="lbl">Qachon?</div>
  <div class="times"><span class="on">Tezroq<small>30–45 daq</small></span><span>15:00<small>bugun</small></span><span>17:30<small>bugun</small></span><span>{ic('calendar-days', 17, 2)}<small>Boshqa</small></span></div>
  <div class="lbl">Toʻlov</div>
  <div class="pays"><span class="on">{ic('banknote', 18, 2)}Naqd</span><span>{ic('credit-card', 18, 2)}Karta</span></div>
  <div class="lbl">Hisob</div>{summary()}
</div>{cta('Buyurtma berish')}
"""

# ---------------------------------------------------------------- V3 Sovgʻa yoʻli (bosqichli progress) + rasmli kartalar
v3_css = COMMON + """
.goal { margin: 16px 16px 0; padding: 16px 16px 40px; border-radius: 22px; background: var(--pr); color: #FFF7EE; }
.goal p { font-size: 13px; } .goal p b { color: var(--gold); }
.track { position: relative; margin: 22px 34px 6px 24px; height: 8px; border-radius: 9px; background: rgb(255 247 238 / .18); }
.track i { position: absolute; left: 0; top: 0; bottom: 0; width: 52%; border-radius: 9px; background: linear-gradient(90deg, var(--gold), #F3C98E); }
.ms { position: absolute; top: 50%; transform: translate(-50%, -50%); width: 34px; height: 34px; border-radius: 50%; background: #6E3418; display: grid; place-items: center; box-shadow: 0 0 0 3px var(--pr); }
.ms.done { background: var(--gold); color: var(--pr); }
.ms em { position: absolute; top: 40px; left: 50%; transform: translateX(-50%); font-style: normal; font-size: 10px; font-weight: 700; white-space: nowrap; color: rgb(255 247 238 / .75); text-align: center; line-height: 1.2; }
.g { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding: 16px 16px 0; }
.c { background: #fff; border-radius: 22px; box-shadow: var(--sh1); padding: 7px; position: relative; }
.c .ph { aspect-ratio: 1/.85; border-radius: 16px; background: center/cover; }
.c .x { position: absolute; right: 12px; top: 12px; width: 28px; height: 28px; border-radius: 50%; background: rgb(255 255 255 / .92); display: grid; place-items: center; color: var(--muted); }
.c b { display: block; font-size: 13px; margin: 8px 5px 0; } .c small { display: block; font-size: 11px; color: var(--muted); margin: 0 5px; }
.c .row { justify-content: space-between; margin: 8px 3px 2px 5px; } .c .row .price { font-size: 12.5px; white-space: nowrap; }
.c .st { height: 30px; } .c .st span { width: 26px; height: 30px; } .c .st span.p { width: 30px; } .c .st b { min-width: 14px; }
.up { display: flex; gap: 10px; overflow: hidden; padding: 0 16px; }
.up div { flex: none; width: 196px; display: flex; gap: 10px; align-items: center; padding: 8px; border-radius: 18px; background: #fff; box-shadow: var(--sh1); }
.up .ph { width: 48px; height: 48px; border-radius: 13px; background: center/cover; flex: none; }
.up b { display: block; font-size: 12.5px; } .up small { font-size: 12px; font-weight: 800; color: var(--pr); }
.up .add { margin-left: auto; width: 28px; height: 28px; }
"""
v3 = f"""
<div class="ttl"><h1>Savat</h1><span class="clr">{ic('trash-2', 14, 2)}Tozalash</span></div>
<div class="goal"><p>Yana <b>{money(100000 - SUB)}</b> qoʻshsangiz, <b>yetkazish bepul</b> boʻladi</p>
  <div class="track"><i></i>
    <span class="ms done" style="left:0%">{ic('check', 15, 3)}<em>Buyurtma</em></span>
    <span class="ms" style="left:66%">{ic('truck', 15, 2.2)}<em>100 000<br>bepul yetkazish</em></span>
    <span class="ms" style="left:100%">{ic('gift', 15, 2.2)}<em>150 000<br>kukis sovgʻa</em></span></div></div>
<div class="g">{''.join(f'<div class="c"><div class="ph" style="background-image:url({img(i)})"></div><span class="x">{ic("x", 14, 2.4)}</span><b>{P[i][0]}</b><small>{u}</small><div class="row"><span class="price">{money(P[i][1] * q)}</span>{stp(q)}</div></div>' for i, u, q in LINES)}
  <div class="c" style="display:grid;place-items:center;background:transparent;box-shadow:none;border:2px dashed #DCC9B5;color:var(--acc);font-weight:800;font-size:13px;text-align:center">{ic('plus', 26, 2.2)}<span>Yana qoʻshish</span></div></div>
<div class="sec"><h2>Unutmadingizmi?</h2></div>
<div class="up">{''.join(f'<div><span class="ph" style="background-image:url({img(i)})"></span><span><b>{P[i][0]}</b><small>{money(P[i][1])}</small></span><span class="add">{ic("plus", 15, 2.6)}</span></div>' for i in ['kapuchino', 'choy', 'ekler'])}</div>
<div class="pad" style="margin-top:22px">{summary()}</div>
{cta()}
"""

# ---------------------------------------------------------------- V4 Qorongʻi hisob paneli
v4_css = COMMON + """
.ln { display: flex; gap: 14px; padding: 14px 16px; align-items: center; }
.ln + .ln { border-top: 1px solid var(--line); margin: 0 16px; padding-left: 0; padding-right: 0; }
.ln .ph { width: 86px; height: 86px; border-radius: 22px; background: center/cover; flex: none; box-shadow: var(--sh1); }
.ln .t { flex: 1; min-width: 0; align-self: stretch; display: flex; flex-direction: column; }
.ln h3 { font: 700 18px/1.1 var(--serif); } .ln small { font-size: 12px; color: var(--muted); margin-top: 3px; }
.ln .row { justify-content: space-between; margin-top: auto; } .ln .price { font-size: 15px; }
.panel { position: sticky; bottom: 62px; z-index: 8; margin-top: 18px; background: #24130A; color: #F6EADB; border-radius: 30px 30px 0 0; padding: 20px 20px 18px; }
.panel .promo { background: rgb(255 255 255 / .06); border-color: #5A3A26; color: #A88E7A; }
.panel .promo span.ap { background: var(--gold); color: #2B1810; }
.panel .rows { margin-top: 14px; }
.panel .rows div { display: flex; justify-content: space-between; font-size: 13.5px; color: #CDB8A4; padding: 4px 0; } .panel .rows b { color: #F6EADB; }
.panel .free { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--gold); font-weight: 700; margin-top: 6px; }
.panel .free i { flex: 1; height: 5px; border-radius: 9px; background: rgb(255 255 255 / .1); position: relative; overflow: hidden; } .panel .free i::before { content: ""; position: absolute; inset: 0 48% 0 0; background: var(--gold); }
.panel .go { margin-top: 16px; height: 56px; border-radius: 18px; background: var(--gold); color: #2B1810; display: flex; align-items: center; justify-content: space-between; padding: 0 22px; font-weight: 800; font-size: 15.5px; }
.panel .go small { display: block; font-size: 11px; font-weight: 700; opacity: .7; }
.bnav { margin-top: 0; border-radius: 0; background: #1A0D07; box-shadow: none; } .bnav span { color: #A88E7A; } .bnav .main i { box-shadow: 0 0 0 4px #1A0D07; }
"""
v4 = f"""
<div class="ttl"><h1>Savat <small style="font:700 14px Manrope;color:var(--muted)">· 6 ta</small></h1><span class="clr">{ic('trash-2', 14, 2)}Tozalash</span></div>
<div style="margin-top:8px">{''.join(f'<div class="ln"><span class="ph" style="background-image:url({img(i)})"></span><div class="t"><h3>{P[i][0]}</h3><small>{u} · {money(P[i][1])}</small><div class="row"><span class="price">{money(P[i][1] * q)}</span>{stp(q)}</div></div></div>' for i, u, q in LINES)}</div>
<div class="panel"><div class="promo">{ic('ticket-percent', 19, 2)}Promokod kiriting<span class="ap">Qoʻllash</span></div>
  <div class="rows"><div><span>Mahsulotlar</span><b>{money(SUB)}</b></div><div><span>Yetkazish</span><b>{money(DELIVERY)}</b></div></div>
  <div class="free">{ic('truck', 15, 2)}<span>72 000 soʻm qoldi</span><i></i><span>bepul</span></div>
  <div class="go"><span>Rasmiylashtirish</span><span style="text-align:right"><small>Jami</small>{money(TOTAL)}</span></div></div>
"""

# ---------------------------------------------------------------- V5 Vaqt va manzil tepada + surib oʻchirish
v5_css = COMMON + """
.eta { margin: 16px 16px 0; border-radius: 24px; overflow: hidden; background: #fff; box-shadow: var(--sh1); }
.eta .map { height: 112px; position: relative;
  background: linear-gradient(115deg, transparent 0 46%, #fff 46% 49%, transparent 49%), linear-gradient(25deg, transparent 0 60%, #fff 60% 63%, transparent 63%), linear-gradient(160deg, #EDE6DA, #E3D8C7); }
.eta .route { position: absolute; left: 70px; top: 30px; width: 190px; height: 50px; border: 3px dashed var(--acc); border-left: 0; border-bottom: 0; border-radius: 0 40px 0 0; }
.eta .a, .eta .b { position: absolute; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; color: #fff; box-shadow: 0 0 0 4px rgb(255 255 255 / .8); }
.eta .a { left: 56px; top: 64px; background: var(--pr); } .eta .b { left: 248px; top: 16px; background: var(--ok); }
.eta .in { display: flex; align-items: center; gap: 12px; padding: 12px 14px; }
.eta .in b { display: block; font-size: 15px; } .eta .in small { font-size: 12px; color: var(--muted); }
.eta .time { margin-left: auto; text-align: right; } .eta .time b { font: 700 22px var(--serif); color: var(--pr); } .eta .time small { display: block; }
.mini { display: flex; gap: 6px; padding: 0 14px 14px; }
.mini span { white-space: nowrap; height: 32px; padding: 0 10px; border-radius: 99px; background: var(--cream); color: var(--pr); font-size: 12px; font-weight: 800; display: flex; align-items: center; gap: 6px; }
.mini span.off { background: transparent; border: 1.5px solid var(--line); color: var(--muted); }
.list { margin-top: 6px; }
.row2 { position: relative; overflow: hidden; }
.row2 .del { position: absolute; right: 16px; top: 8px; bottom: 8px; width: 90px; border-radius: 20px; background: #B93A2B; color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; font-size: 11px; font-weight: 800; }
.ln { position: relative; display: flex; align-items: center; gap: 12px; margin: 8px 16px; padding: 10px; border-radius: 20px; background: #fff; box-shadow: var(--sh1); }
.ln.swiped { transform: translateX(-100px); }
.ln .ph { width: 64px; height: 64px; border-radius: 15px; background: center/cover; flex: none; }
.ln .t { flex: 1; } .ln b { display: block; font-size: 14px; } .ln small { display: block; font-size: 11.5px; color: var(--muted); } .ln .price { font-size: 13.5px; }
.hint { text-align: center; font-size: 11.5px; color: var(--muted); margin-top: 4px; }
.note { display: flex; align-items: center; gap: 10px; height: 50px; border-radius: 16px; background: #fff; border: 1.5px solid var(--line); padding: 0 14px; font-size: 13px; color: var(--muted); }
"""
lnrow = lambda i, u, q, sw=False: (f'<div class="row2"><div class="del">{ic("trash-2", 18, 2)}Oʻchirish</div>' if sw else "") + f'<div class="ln{" swiped" if sw else ""}"><span class="ph" style="background-image:url({img(i)})"></span><div class="t"><b>{P[i][0]}</b><small>{u}</small><span class="price">{money(P[i][1] * q)}</span></div>{stp(q)}</div>' + ("</div>" if sw else "")
v5 = f"""
<div class="ttl"><h1>Savat</h1><span class="clr">{ic('trash-2', 14, 2)}Tozalash</span></div>
<div class="eta"><div class="map"><span class="route"></span><span class="a">{ic('store', 15, 2.2)}</span><span class="b">{ic('map-pin', 15, 2.4)}</span></div>
  <div class="in"><div><b>Navoiy koʻchasi, 15</b><small>Billur Bakery, Chilonzor filialidan · 3,2 km</small></div><div class="time"><small>yetkazamiz</small><b>35 daq</b></div></div>
  <div class="mini"><span>{ic('truck', 14, 2)}Yetkazish</span><span class="off">{ic('store', 14, 2)}Olib ketish</span><span class="off">{ic('clock-3', 14, 2)}Vaqtni tanlash</span></div></div>
<div class="list">{lnrow(*LINES[0])}{lnrow(*LINES[1], sw=True)}{lnrow(*LINES[2])}</div>
<div class="hint">← Oʻchirish uchun chapga suring</div>
<div class="pad"><div class="lbl">Kuryerga izoh</div><div class="note">{ic('message-square-text', 18, 2)}Masalan: domofon ishlamaydi, qoʻngʻiroq qiling</div>
<div class="lbl">Hisob</div>{summary()}</div>
{cta()}
"""

# ---------------------------------------------------------------- V6 Aqlli taklif + tejash
v6_css = COMMON + """
.body { padding: 0 16px; }
.ln { display: flex; align-items: center; gap: 12px; padding: 12px 0; } .ln + .ln { border-top: 1px solid var(--line); }
.ln .ph { width: 58px; height: 58px; border-radius: 50%; background: center/cover; flex: none; box-shadow: 0 0 0 3px #fff, var(--sh1); }
.ln .t { flex: 1; } .ln b { display: block; font-size: 14px; } .ln small { font-size: 11.5px; color: var(--muted); }
.ln .r { text-align: right; } .ln .r .price { display: block; font-size: 13.5px; margin-bottom: 6px; } .ln .r s { font-size: 11px; color: var(--muted); margin-right: 4px; }
.ln .st { height: 30px; } .ln .st span { width: 28px; height: 30px; } .ln .st span.p { width: 30px; }
.smart { margin-top: 14px; border-radius: 22px; background: linear-gradient(135deg, #FFF1DE, #F6DFC2); padding: 14px; display: flex; gap: 12px; align-items: center; position: relative; overflow: hidden; }
.smart .duo { display: flex; flex: none; } .smart .duo span { width: 50px; height: 50px; border-radius: 50%; background: center/cover; box-shadow: 0 0 0 3px #FBE9D3; } .smart .duo span + span { margin-left: -14px; }
.smart b { display: block; font-size: 13.5px; color: var(--pr); } .smart small { font-size: 11.5px; color: var(--ink2); }
.smart .btn { margin-left: auto; height: 36px; padding: 0 12px; border-radius: 12px; background: var(--pr); color: #fff; font-size: 12px; font-weight: 800; display: flex; align-items: center; gap: 4px; white-space: nowrap; }
.smart .tag { position: absolute; right: 12px; top: 8px; font-size: 9.5px; font-weight: 800; letter-spacing: .08em; color: var(--acc); }
.saved { display: flex; align-items: center; gap: 8px; margin-top: 14px; height: 44px; border-radius: 14px; background: #E3F1E7; color: var(--ok); padding: 0 14px; font-size: 13px; font-weight: 800; }
.applied { display: flex; align-items: center; gap: 10px; height: 52px; border-radius: 18px; background: #fff; border: 1.5px solid var(--ok); padding: 0 14px; font-size: 13px; }
.applied .ic { color: var(--ok); } .applied b { letter-spacing: .06em; } .applied span { color: var(--muted); } .applied .x { margin-left: auto; color: var(--muted); }
"""
v6 = f"""
<div class="ttl"><h1>Savat</h1><span class="clr">{ic('trash-2', 14, 2)}Tozalash</span></div>
<div class="body">
  <div style="margin-top:8px">{''.join(f'<div class="ln"><span class="ph" style="background-image:url({img(i)})"></span><div class="t"><b>{P[i][0]}</b><small>{u} · {money(P[i][1])}</small></div><div class="r"><span class="price">{money(P[i][1] * q)}</span>{stp(q)}</div></div>' for i, u, q in LINES)}</div>
  <div class="smart"><span class="tag">TAKLIF</span><span class="duo"><span style="background-image:url({img('kruassan')})"></span><span style="background-image:url({img('kapuchino')})"></span></span>
    <div><b>Kruassanga kapuchino</b><small>Birga olsangiz −20%: <s>18 000</s> 14 400</small></div><span class="btn">{ic('plus', 14, 2.6)}Qoʻshish</span></div>
  <div class="lbl">Promokod</div>
  <div class="applied">{ic('circle-check', 19, 2.2)}<b>BILLUR10</b><span>−10% qoʻllandi</span><span class="x">{ic('x', 16, 2.4)}</span></div>
  <div class="saved">{ic('sparkles', 17, 2)}Siz bu buyurtmada 7 800 soʻm tejadingiz</div>
  <div class="lbl">Hisob</div>{summary(f'<div class="save"><span>Promokod BILLUR10</span><b>−{money(7800)}</b></div>').replace(money(TOTAL), money(TOTAL - 7800))}
</div>{cta(total=TOTAL - 7800)}
"""

VARIANTS = [
    ("v1", "1 · Chek", "Savat novvoyxona chekidek: tishli qogʻoz, logo, nuqtali qatorlar, shtrix-kod. Tepasida Yetkazish / Olib ketish.", v1_css, v1),
    ("v2", "2 · Bir sahifada", "Savat va rasmiylashtirish bitta sahifada: mahsulotlar, manzil, vaqt, toʻlov, hisob. Bir qadam kam.", v2_css, v2),
    ("v3", "3 · Sovgʻa yoʻli", "Bosqichli progress: 100 000 da bepul yetkazish, 150 000 da sovgʻa. Rasmli kartalar, «Unutmadingizmi?».", v3_css, v3),
    ("v4", "4 · Qorongʻi hisob paneli", "Yorugʻ mahsulotlar roʻyxati, pastda toʻq hisob paneli: promokod, jami, oltin tugma.", v4_css, v4),
    ("v5", "5 · Vaqt va manzil tepada", "Tepada xarita: qayerga, qaysi filialdan, necha daqiqada. Mahsulotni surib oʻchirish, kuryerga izoh.", v5_css, v5),
    ("v6", "6 · Aqlli taklif", "Savatga qarab taklif (kruassanga kapuchino −20%), qoʻllangan promokod, «siz tejadingiz» satri.", v6_css, v6),
]
for vid, name, _, css, body in VARIANTS:
    (OUT / f"{vid}.html").write_text(page(f"Billur · {name}", css, body, nav="cart"), encoding="utf-8")
cards = "".join(f'<figure><figcaption><b>{n}</b><span>{d}</span></figcaption><iframe src="{v}.html" scrolling="no"></iframe></figure>' for v, n, d, _, _ in VARIANTS)
(OUT / "index.html").write_text(f"""<!doctype html><html lang="uz"><head><meta charset="utf-8"><title>Savat sahifasi variantlari</title><style>
@font-face {{ font-family: Manrope; src: url(/fonts/Manrope.ttf); font-weight: 200 800; }}
body {{ margin: 0; background: #E9E1D7; font: 14px Manrope, sans-serif; color: #2B1810; padding: 28px; }} h1 {{ margin: 0 0 20px; font-size: 22px; }}
.wrap {{ display: flex; gap: 26px; align-items: flex-start; overflow-x: auto; }} figure {{ margin: 0; flex: none; width: 390px; }}
figcaption {{ display: block; min-height: 64px; margin-bottom: 10px; }} figcaption b {{ display: block; font-size: 16px; }} figcaption span {{ font-size: 12.5px; color: #6c5a4f; }}
iframe {{ width: 390px; height: 1500px; border: 0; border-radius: 34px; background: #FAF6F1; box-shadow: 0 20px 50px rgb(60 30 10 / .18); }}
</style></head><body><h1>Billur Bakery · savat sahifasi variantlari</h1><div class="wrap">{cards}</div>
<script>document.querySelectorAll('iframe').forEach(f => f.onload = () => {{ f.style.height = f.contentDocument.documentElement.scrollHeight + 'px'; }});</script>
</body></html>""", encoding="utf-8")
print("written", [v[0] for v in VARIANTS], "subtotal", SUB, "total", TOTAL)
