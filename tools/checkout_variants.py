"""Checkout page layout variants as static phone mockups (design proposals, not app code).
   python -I tools/checkout_variants.py  ->  directions/checkout/v1..v6.html + index.html
   Open through the dev server: http://127.0.0.1:5173/directions/checkout/index.html"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from mock_kit import *  # noqa: F401,F403

OUT = ROOT / "directions" / "checkout"
OUT.mkdir(parents=True, exist_ok=True)

LINES = [("somsa", 2), ("medovik", 1), ("kruassan", 3)]
SUB = sum(P[i][1] * q for i, q in LINES)   # 78 000
DELIVERY = 15000
TOTAL = SUB + DELIVERY

COMMON = """
.hd { display: flex; align-items: center; gap: 12px; padding: 14px 16px 0; }
.hd .bk { width: 42px; height: 42px; border-radius: 50%; background: #fff; box-shadow: var(--sh1); display: grid; place-items: center; flex: none; }
.hd h1 { font: 700 24px/1.1 var(--serif); }
.body { padding: 0 16px; }
.lbl { font-size: 15px; font-weight: 800; margin: 22px 0 10px; }
.card { background: #fff; border-radius: 20px; box-shadow: var(--sh1); }
.seg { display: grid; grid-template-columns: 1fr 1fr; padding: 4px; border-radius: 16px; background: var(--cream); }
.seg span { height: 42px; border-radius: 12px; display: flex; align-items: center; justify-content: center; gap: 7px; font-size: 13px; font-weight: 800; color: var(--ink2); }
.seg span.on { background: var(--pr); color: #fff; }
.seg.light span.on { background: #fff; color: var(--pr); box-shadow: var(--sh1); }
.chipsx { display: flex; gap: 8px; overflow: hidden; }
.chipsx span { flex: none; height: 52px; padding: 0 14px; border-radius: 16px; background: #fff; border: 1.5px solid var(--line); display: flex; flex-direction: column; justify-content: center; font-size: 13px; font-weight: 800; }
.chipsx span small { font-size: 10.5px; font-weight: 600; color: var(--muted); }
.chipsx span.on { border-color: var(--pr); background: #FFF8F1; color: var(--pr); }
.field { background: #fff; border-radius: 16px; border: 1.5px solid var(--line); padding: 9px 14px; }
.field small { display: block; font-size: 11px; color: var(--muted); font-weight: 600; }
.field b { font-size: 14.5px; font-weight: 700; } .field b.ph { color: #B9A898; font-weight: 500; }
.go { position: sticky; bottom: 0; z-index: 9; margin-top: 24px; padding: 12px 16px 18px; background: linear-gradient(180deg, rgb(250 246 241 / 0), var(--bg) 30%); }
.go div { height: 56px; border-radius: 99px; background: var(--pr); color: #fff; display: flex; align-items: center; justify-content: space-between; padding: 0 24px; font-weight: 800; font-size: 15.5px; box-shadow: 0 10px 24px rgb(88 40 15 / .3); }
.sum div { display: flex; justify-content: space-between; padding: 5px 0; font-size: 13.5px; color: var(--ink2); } .sum div b { color: var(--ink); }
.sum .tot { border-top: 1px dashed var(--line); margin-top: 6px; padding-top: 12px; font-size: 16px; font-weight: 800; color: var(--ink); } .sum .tot b { font-size: 19px; }
.radio { width: 22px; height: 22px; border-radius: 50%; border: 2px solid #D3C2B1; flex: none; margin-left: auto; }
.radio.on { border: 7px solid var(--pr); }
"""
head = lambda title: f'<div class="hd"><span class="bk">{ic("chevron-left", 21, 2.2)}</span><h1>{title}</h1></div>'
go = lambda label="Buyurtmani tasdiqlash", total=TOTAL: f'<div class="go"><div><span>{label}</span><span>{money(total)}</span></div></div>'
summary = lambda: f'<div class="card sum" style="padding:14px 18px"><div><span>Mahsulotlar · 6 ta</span><b>{money(SUB)}</b></div><div><span>Yetkazish</span><b>{money(DELIVERY)}</b></div><div class="tot"><span>Jami</span><b>{money(TOTAL)}</b></div></div>'
MAP_BG = ("linear-gradient(115deg, transparent 0 44%, #fff 44% 47%, transparent 47%), linear-gradient(28deg, transparent 0 58%, #fff 58% 61%, transparent 61%), "
          "linear-gradient(170deg, transparent 0 30%, #F7F1E8 30% 32%, transparent 32%), radial-gradient(60% 50% at 80% 20%, #D9E5CF 0 40%, transparent 41%), linear-gradient(160deg, #EDE6DA, #E3D8C7)")
PIN = f'<span class="pin">{ic("map-pin", 22, 2.4)}</span>'

# ---------------------------------------------------------------- V1 Qadamlar
v1_css = COMMON + """
.steps { display: flex; align-items: center; margin: 18px 16px 0; }
.steps div { display: flex; align-items: center; gap: 7px; font-size: 12px; font-weight: 800; color: var(--muted); }
.steps i { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; font-style: normal; font-size: 12px; background: #EFE6DC; color: var(--muted); }
.steps .on { color: var(--pr); } .steps .on i { background: var(--pr); color: #fff; box-shadow: 0 0 0 4px rgb(88 40 15 / .12); }
.steps hr { flex: 1; border: 0; height: 2px; background: #E6DACC; margin: 0 8px; }
.bigmap { position: relative; height: 230px; border-radius: 24px; overflow: hidden; margin-top: 16px; background: """ + MAP_BG + """; }
.bigmap .pin { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -90%); color: #B93A2B; filter: drop-shadow(0 4px 6px rgb(0 0 0 / .25)); }
.bigmap .pin .ic { width: 40px; height: 40px; }
.bigmap .me { position: absolute; right: 12px; bottom: 12px; width: 44px; height: 44px; border-radius: 14px; background: #fff; display: grid; place-items: center; box-shadow: var(--sh1); color: var(--pr); }
.bigmap .chip { position: absolute; left: 12px; right: 68px; bottom: 12px; height: 44px; border-radius: 14px; background: #fff; box-shadow: var(--sh1); display: flex; align-items: center; gap: 8px; padding: 0 12px; font-size: 13px; font-weight: 700; }
.saved { display: grid; gap: 8px; }
.saved div { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 18px; background: #fff; border: 1.5px solid var(--line); }
.saved div.on { border-color: var(--pr); background: #FFF8F1; }
.saved .ic.l { color: var(--acc); } .saved b { display: block; font-size: 13.5px; } .saved small { font-size: 11.5px; color: var(--muted); }
.two { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; margin-top: 10px; }
"""
v1 = f"""
{head('Rasmiylashtirish')}
<div class="steps"><div class="on"><i>1</i>Manzil</div><hr><div><i>2</i>Vaqt</div><hr><div><i>3</i>Toʻlov</div></div>
<div class="body">
  <div class="bigmap"><span class="pin">{ic('map-pin', 40, 2.2)}</span><span class="chip">{ic('search', 16, 2)}Navoiy koʻchasi, 15</span><span class="me">{ic('locate-fixed', 20, 2)}</span></div>
  <div class="two"><div class="field"><small>Xonadon</small><b>12</b></div><div class="field"><small>Podyezd</small><b>3</b></div><div class="field"><small>Qavat</small><b>4</b></div></div>
  <div class="lbl">Saqlangan manzillar</div>
  <div class="saved"><div class="on">{ic('house', 20, 2, 'l')}<span><b>Uy</b><small>Navoiy koʻchasi, 15 · 12-xonadon</small></span><span class="radio on"></span></div>
    <div>{ic('briefcase', 20, 2, 'l')}<span><b>Ish</b><small>Amir Temur shoh koʻchasi, 108</small></span><span class="radio"></span></div></div>
</div>{go('Davom etish', TOTAL).replace(money(TOTAL), '1 / 3')}
"""

# ---------------------------------------------------------------- V2 Yigʻiladigan boʻlimlar
v2_css = COMMON + """
.acc { display: grid; gap: 10px; margin-top: 16px; }
.sec2 { background: #fff; border-radius: 20px; box-shadow: var(--sh1); }
.sec2 .h { display: flex; align-items: center; gap: 12px; padding: 14px 16px; }
.sec2 .ok { width: 28px; height: 28px; border-radius: 50%; background: #E3F1E7; color: var(--ok); display: grid; place-items: center; flex: none; }
.sec2 .n { width: 28px; height: 28px; border-radius: 50%; background: var(--pr); color: #fff; display: grid; place-items: center; flex: none; font-size: 12.5px; font-weight: 800; }
.sec2 .h small { display: block; font-size: 11px; color: var(--muted); font-weight: 700; letter-spacing: .04em; text-transform: uppercase; }
.sec2 .h b { font-size: 14px; }
.sec2 .h .chg { margin-left: auto; font-size: 12.5px; font-weight: 800; color: var(--acc); }
.sec2 .in { padding: 0 16px 16px; display: grid; gap: 8px; }
.opt { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 16px; border: 1.5px solid var(--line); }
.opt.on { border-color: var(--pr); background: #FFF8F1; }
.opt .ic.l { color: var(--acc); } .opt b { display: block; font-size: 13.5px; } .opt small { font-size: 11.5px; color: var(--muted); }
"""
done = lambda ttl, val, ico: f'<div class="sec2"><div class="h"><span class="ok">{ic("check", 15, 3)}</span><div><small>{ttl}</small><b>{val}</b></div><span class="chg">Oʻzgartirish</span></div></div>'
v2 = f"""
{head('Rasmiylashtirish')}
<div class="body"><div class="acc">
  {done('Yetkazish', 'Navoiy koʻchasi, 15 · 12-xonadon', 'map-pin')}
  {done('Vaqt', 'Imkon qadar tez · ~45 daqiqa', 'clock-3')}
  {done('Qabul qiladi', 'Oʻzim · Aziza, +998 90 123 45 67', 'user-round')}
  <div class="sec2"><div class="h"><span class="n">4</span><div><small>Toʻlov</small><b>Qanday toʻlaysiz?</b></div><span class="chg" style="color:var(--muted)">{ic('chevron-up', 18, 2.2)}</span></div>
    <div class="in"><div class="opt on">{ic('banknote', 20, 2, 'l')}<span><b>Naqd pul</b><small>Kuryerga</small></span><span class="radio on"></span></div>
      <div class="opt">{ic('credit-card', 20, 2, 'l')}<span><b>Karta orqali</b><small>Qabul qilganda terminal orqali</small></span><span class="radio"></span></div></div></div>
  <div class="sec2"><div class="h"><span class="n" style="background:#EFE6DC;color:var(--muted)">5</span><div><small>Izoh · ixtiyoriy</small><b style="color:var(--muted);font-weight:600">Kuryerga izoh qoldirish</b></div><span class="chg" style="color:var(--muted)">{ic('chevron-down', 18, 2.2)}</span></div></div>
</div>
<div class="lbl">Buyurtma</div>{summary()}</div>{go()}
"""

# ---------------------------------------------------------------- V3 Xarita tepada
v3_css = COMMON + """
.map { position: relative; height: 330px; background: """ + MAP_BG + """; }
.map .route { position: absolute; left: 70px; top: 90px; width: 210px; height: 110px; border: 3.5px dashed var(--acc); border-left: 0; border-bottom: 0; border-radius: 0 60px 0 0; }
.map .s { position: absolute; left: 52px; top: 182px; width: 38px; height: 38px; border-radius: 50%; background: var(--pr); color: #fff; display: grid; place-items: center; box-shadow: 0 0 0 5px rgb(255 255 255 / .85); }
.map .d { position: absolute; left: 262px; top: 66px; color: #B93A2B; filter: drop-shadow(0 4px 6px rgb(0 0 0 / .25)); }
.map .bar { position: absolute; left: 16px; right: 16px; top: 14px; display: flex; justify-content: space-between; }
.map .bar span { width: 42px; height: 42px; border-radius: 50%; background: #fff; display: grid; place-items: center; box-shadow: var(--sh1); }
.map .eta { position: absolute; left: 110px; top: 196px; padding: 7px 12px; border-radius: 99px; background: #fff; box-shadow: var(--sh2); font-size: 12px; font-weight: 800; display: flex; gap: 6px; align-items: center; color: var(--pr); }
.sheet { position: relative; margin-top: -30px; background: var(--bg); border-radius: 30px 30px 0 0; padding: 12px 16px 0; }
.grab { width: 44px; height: 5px; border-radius: 9px; background: #D8C8B8; margin: 0 auto 14px; }
.addr { display: flex; align-items: center; gap: 12px; }
.addr .ic.l { width: 44px; height: 44px; padding: 11px; border-radius: 14px; background: var(--cream); color: var(--pr); }
.addr b { display: block; font: 700 19px/1.15 var(--serif); } .addr small { font-size: 12px; color: var(--muted); }
.addr .chg { margin-left: auto; font-size: 12.5px; font-weight: 800; color: var(--acc); }
.row3 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.pchip { height: 48px; border-radius: 16px; background: #fff; border: 1.5px solid var(--line); display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 13px; font-weight: 800; }
.pchip.on { border-color: var(--pr); background: #FFF8F1; color: var(--pr); } .pchip .ic { color: var(--acc); }
"""
v3 = f"""
<div class="map"><div class="bar"><span>{ic('chevron-left', 21, 2.2)}</span><span>{ic('locate-fixed', 19, 2)}</span></div>
  <span class="route"></span><span class="s">{ic('store', 17, 2.2)}</span><span class="d">{ic('map-pin', 42, 2.2)}</span><span class="eta">{ic('timer', 14, 2.4)}~35 daqiqa · 3,2 km</span></div>
<div class="sheet"><div class="grab"></div>
  <div class="addr">{ic('house', 22, 2, 'l')}<div><b>Navoiy koʻchasi, 15</b><small>Uy · 12-xonadon, 3-podyezd</small></div><span class="chg">Oʻzgartirish</span></div>
  <div class="lbl">Qachon?</div>
  <div class="chipsx"><span class="on">Tezroq<small>30–45 daq</small></span><span>15:00<small>bugun</small></span><span>16:30<small>bugun</small></span><span>18:00<small>bugun</small></span><span>{ic('calendar-days', 16, 2)}<small>sana</small></span></div>
  <div class="lbl">Kim qabul qiladi?</div><div class="seg light"><span class="on">{ic('user-round', 16, 2)}Oʻzim</span><span>{ic('users', 16, 2)}Boshqa odam</span></div>
  <div class="lbl">Toʻlov</div><div class="row3"><span class="pchip on">{ic('banknote', 18, 2)}Naqd</span><span class="pchip">{ic('credit-card', 18, 2)}Karta</span></div>
  <div class="lbl">Hisob</div>{summary()}
</div>{go()}
"""

# ---------------------------------------------------------------- V4 Telegram uslubi (guruhlangan roʻyxat)
v4_css = COMMON + """
html, body { background: #F1ECE6; }
.tg { padding: 0 16px; }
.cap { font-size: 12px; font-weight: 700; color: var(--muted); text-transform: uppercase; letter-spacing: .06em; margin: 20px 14px 7px; }
.grp { background: #fff; border-radius: 16px; overflow: hidden; }
.cell { display: flex; align-items: center; gap: 12px; padding: 12px 14px; min-height: 52px; }
.cell + .cell { box-shadow: inset 58px 1px 0 -57px #fff, inset 0 1px 0 #EFE7DE; }
.cell .sq { width: 32px; height: 32px; border-radius: 9px; display: grid; place-items: center; color: #fff; flex: none; }
.cell .t { flex: 1; min-width: 0; } .cell b { display: block; font-size: 14.5px; font-weight: 600; } .cell small { display: block; font-size: 12px; color: var(--muted); }
.cell .v { font-size: 14px; color: var(--muted); white-space: nowrap; } .cell .chev { color: #C9B9A9; }
.cell .v.acc { color: var(--acc); font-weight: 700; }
.stack { display: flex; } .stack span { width: 36px; height: 36px; border-radius: 50%; background: center/cover; box-shadow: 0 0 0 2px #fff; } .stack span + span { margin-left: -10px; }
.foot { font-size: 12px; color: var(--muted); margin: 7px 14px 0; line-height: 1.4; }
.mainbtn { position: sticky; bottom: 0; margin-top: 24px; height: 58px; background: var(--pr); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 15.5px; font-weight: 800; letter-spacing: .01em; }
"""
def cell(color, ico, ttl, sub="", val="", acc=False):
    sub_html = f"<small>{sub}</small>" if sub else ""
    val_html = f'<span class="v{" acc" if acc else ""}">{val}</span>' if val else ""
    return (f'<div class="cell"><span class="sq" style="background:{color}">{ic(ico, 17, 2.2)}</span><div class="t"><b>{ttl}</b>{sub_html}</div>'
            f'{val_html}<span class="chev">{ic("chevron-right", 18, 2.2)}</span></div>')
v4 = f"""
<div class="hd"><span class="bk">{ic('chevron-left', 21, 2.2)}</span><h1>Buyurtma</h1></div>
<div class="tg">
  <div class="cap">Savat</div>
  <div class="grp"><div class="cell"><span class="stack">{''.join(f'<span style="background-image:url({img(i)})"></span>' for i, _ in LINES)}</span><div class="t"><b>6 ta mahsulot</b><small>Somsa, medovik, kruassan</small></div><span class="v">{money(SUB)}</span><span class="chev">{ic('chevron-right', 18, 2.2)}</span></div></div>
  <div class="cap">Yetkazish</div>
  <div class="grp">{cell('#C37B28', 'truck', 'Usul', '', 'Yetkazib berish')}{cell('#B93A2B', 'map-pin', 'Navoiy koʻchasi, 15', '12-xonadon · 3-podyezd · 4-qavat')}{cell('#2F7D4F', 'clock-3', 'Vaqt', '', 'Tezroq · ~45 daq')}{cell('#6E3418', 'user-round', 'Qabul qiladi', '', 'Oʻzim')}</div>
  <div class="cap">Aloqa</div>
  <div class="grp">{cell('#4B7BB5', 'phone', 'Aziza', '+998 90 123 45 67')}{cell('#8A7568', 'message-square-text', 'Kuryerga izoh', '', 'Qoʻshish', True)}</div>
  <div class="cap">Toʻlov</div>
  <div class="grp">{cell('#2F7D4F', 'banknote', 'Naqd pul', '', 'Tanlangan', True)}</div>
  <div class="foot">Yetkazish: {money(DELIVERY)}. 150 000 soʻmdan boshlab bepul.</div>
</div>
<div class="mainbtn">TASDIQLASH · {money(TOTAL).upper()}</div>
"""

# ---------------------------------------------------------------- V5 Sovgʻa yuborish (boshqa odamga)
v5_css = COMMON + """
.rcp { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.rcp div { border-radius: 20px; padding: 14px; background: #fff; border: 1.5px solid var(--line); }
.rcp div.on { border-color: var(--pr); background: #FFF8F1; }
.rcp .ic { color: var(--acc); } .rcp b { display: block; font-size: 14px; margin-top: 8px; } .rcp small { font-size: 11.5px; color: var(--muted); }
.gift { margin-top: 10px; display: grid; gap: 8px; }
.tog { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 18px; background: #fff; box-shadow: var(--sh1); }
.tog .ic.l { color: var(--acc); } .tog b { display: block; font-size: 13.5px; } .tog small { font-size: 11.5px; color: var(--muted); }
.sw { margin-left: auto; width: 44px; height: 26px; border-radius: 99px; background: #E3D7CA; position: relative; flex: none; }
.sw::after { content: ""; position: absolute; left: 3px; top: 3px; width: 20px; height: 20px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgb(0 0 0 / .2); }
.sw.on { background: var(--ok); } .sw.on::after { left: 21px; }
.card2 { position: relative; border-radius: 22px; padding: 18px; color: #FFF7EE; background: linear-gradient(135deg, #6E3418, #3A1A0C); overflow: hidden; }
.card2::after { content: ""; position: absolute; right: -30px; top: -30px; width: 140px; height: 140px; border-radius: 50%; background: radial-gradient(circle, rgb(217 165 102 / .35), transparent 70%); }
.card2 small { font-size: 10.5px; font-weight: 800; letter-spacing: .14em; color: var(--gold); }
.card2 p { font: italic 19px/1.3 var(--serif); margin-top: 8px; }
.card2 span { display: block; margin-top: 10px; font-size: 11.5px; color: rgb(255 247 238 / .7); }
.days { display: flex; gap: 8px; }
.days span { flex: 1; height: 58px; border-radius: 16px; background: #fff; border: 1.5px solid var(--line); display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 12.5px; font-weight: 800; }
.days span small { font-size: 10.5px; color: var(--muted); font-weight: 600; } .days span.on { border-color: var(--pr); background: #FFF8F1; color: var(--pr); }
.slots { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 8px; }
.slots span { height: 38px; border-radius: 12px; background: #fff; border: 1.5px solid var(--line); display: grid; place-items: center; font-size: 12.5px; font-weight: 700; }
.slots span.on { background: var(--pr); border-color: var(--pr); color: #fff; } .slots span.off { color: #C9B9A9; text-decoration: line-through; }
"""
v5 = f"""
{head('Rasmiylashtirish')}
<div class="body">
  <div class="lbl">Kim qabul qiladi?</div>
  <div class="rcp"><div>{ic('user-round', 22, 2)}<b>Oʻzim</b><small>Aziza</small></div><div class="on">{ic('gift', 22, 2)}<b>Boshqa odam</b><small>Sovgʻa yuborish</small></div></div>
  <div class="gift" style="margin-top:12px"><div class="field"><small>Qabul qiluvchi ismi</small><b>Dilnoza</b></div><div class="field"><small>Uning telefoni</small><b>+998 93 555 12 34</b></div></div>
  <div class="lbl">Tabriknoma</div>
  <div class="card2"><small>BILLUR BAKERY · SOVGʻA</small><p>Tugʻilgan kuning bilan, opajon! Shirin kunlar tilayman.</p><span>— Aziza</span></div>
  <div class="gift"><div class="tog">{ic('eye-off', 20, 2, 'l')}<div><b>Narxni koʻrsatmaslik</b><small>Chekda narx yozilmaydi</small></div><span class="sw on"></span></div>
    <div class="tog">{ic('phone', 20, 2, 'l')}<div><b>Kuryer avval menga qoʻngʻiroq qilsin</b><small>Syurpriz buzilmasin</small></div><span class="sw"></span></div></div>
  <div class="lbl">Qachon yetkazamiz?</div>
  <div class="days"><span>Bugun<small>6-dek</small></span><span class="on">Ertaga<small>7-dek</small></span><span>Shanba<small>8-dek</small></span><span>{ic('calendar-days', 17, 2)}<small>sana</small></span></div>
  <div class="slots"><span>09–10</span><span class="on">10–11</span><span>11–12</span><span class="off">12–13</span><span>14–15</span><span>15–16</span><span>17–18</span><span>18–19</span></div>
  <div class="lbl">Hisob</div>{summary()}
</div>{go('Sovgʻani yuborish')}
"""

# ---------------------------------------------------------------- V6 Olib ketish (filial tanlash)
v6_css = COMMON + """
.br { display: grid; gap: 10px; }
.bc { display: flex; gap: 12px; padding: 10px; border-radius: 22px; background: #fff; border: 1.5px solid var(--line); }
.bc.on { border-color: var(--pr); background: #FFF8F1; }
.bc .ph { width: 92px; height: 92px; border-radius: 16px; background: center/cover; flex: none; position: relative; }
.bc .t { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.bc b { font-size: 14.5px; } .bc small { font-size: 11.5px; color: var(--muted); margin-top: 2px; }
.bc .tags { display: flex; gap: 6px; margin-top: auto; flex-wrap: wrap; }
.bc .tags span { height: 24px; padding: 0 8px; border-radius: 99px; background: var(--cream); color: var(--pr); font-size: 10.5px; font-weight: 800; display: flex; align-items: center; gap: 4px; }
.bc .tags span.ok { background: #E3F1E7; color: var(--ok); }
.bc .radio { margin-left: 0; align-self: center; }
.ready { display: flex; align-items: center; gap: 14px; padding: 16px; border-radius: 22px; background: var(--pr); color: #FFF7EE; }
.ready .big { font: 700 34px/1 var(--serif); color: var(--gold); }
.ready b { display: block; font-size: 14px; } .ready small { font-size: 11.5px; color: rgb(255 247 238 / .7); }
.ready .ic.l { margin-left: auto; color: var(--gold); }
.qr { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 18px; background: #fff; box-shadow: var(--sh1); }
.qr .ic.l { color: var(--acc); } .qr b { display: block; font-size: 13.5px; } .qr small { font-size: 11.5px; color: var(--muted); }
"""
v6 = f"""
{head('Rasmiylashtirish')}
<div class="body">
  <div class="seg" style="margin-top:16px"><span>{ic('truck', 16, 2)}Yetkazib berish</span><span class="on">{ic('store', 16, 2)}Olib ketish</span></div>
  <div class="lbl">Qaysi filialdan?</div>
  <div class="br"><div class="bc on"><span class="ph" style="background-image:url(/img/hero-1.webp)"></span><div class="t"><b>Markaziy filial</b><small>Namuna koʻchasi, 12-uy</small><div class="tags"><span class="ok">● Ochiq · 22:00 gacha</span><span>{ic('footprints', 11, 2.4)}1,2 km</span></div></div><span class="radio on"></span></div>
    <div class="bc"><span class="ph" style="background-image:url(/img/hero-3.webp)"></span><div class="t"><b>Yangi shahar filiali</b><small>Bogʻishamol koʻchasi, 45-uy</small><div class="tags"><span class="ok">● Ochiq · 21:00 gacha</span><span>{ic('footprints', 11, 2.4)}4,8 km</span></div></div><span class="radio"></span></div></div>
  <div class="lbl">Qachon olasiz?</div>
  <div class="ready"><span class="big">15</span><div><b>daqiqada tayyor boʻladi</b><small>Tayyor boʻlganda Telegram'da xabar keladi</small></div>{ic('package', 26, 1.8, 'l')}</div>
  <div class="chipsx" style="margin-top:10px"><span class="on">Tayyor boʻlishi bilan<small>~15 daq</small></span><span>15:00<small>bugun</small></span><span>16:30<small>bugun</small></span><span>18:00<small>bugun</small></span></div>
  <div class="lbl">Toʻlov</div>
  <div class="seg light"><span class="on">{ic('banknote', 16, 2)}Kassada naqd</span><span>{ic('credit-card', 16, 2)}Kassada karta</span></div>
  <div class="qr" style="margin-top:12px">{ic('qr-code', 24, 2, 'l')}<div><b>Kassada kod koʻrsatasiz</b><small>Buyurtmadan keyin shu yerda QR-kod chiqadi</small></div></div>
  <div class="lbl">Hisob</div><div class="card sum" style="padding:14px 18px"><div><span>Mahsulotlar · 6 ta</span><b>{money(SUB)}</b></div><div><span>Olib ketish</span><b style="color:var(--ok)">Bepul</b></div><div class="tot"><span>Jami</span><b>{money(SUB)}</b></div></div>
</div>{go('Buyurtma berish', SUB)}
"""

VARIANTS = [
    ("v1", "1 · Qadamlar", "3 qadam: Manzil → Vaqt → Toʻlov. Birinchi qadamda katta xarita, xonadon/podyezd/qavat, saqlangan manzillar.", v1_css, v1),
    ("v2", "2 · Yigʻiladigan boʻlimlar", "Toʻldirilgan boʻlimlar ✓ belgisi bilan yigʻilib turadi, faqat ochiq boʻlim koʻrinadi. Eng qisqa sahifa.", v2_css, v2),
    ("v3", "3 · Xarita tepada", "Tepada yoʻl xaritasi: filialdan uyingizgacha, necha daqiqa. Pastdan varaq: manzil, vaqt, qabul qiluvchi, toʻlov.", v3_css, v3),
    ("v4", "4 · Telegram uslubi", "Telegram sozlamalaridek guruhlangan roʻyxat, rangli belgilar, pastda Telegram «Main Button»i.", v4_css, v4),
    ("v5", "5 · Sovgʻa yuborish", "«Boshqa odam» tanlanganda: qabul qiluvchi, tabriknoma, narxni yashirish, kun va soat oraligʻi.", v5_css, v5),
    ("v6", "6 · Olib ketish", "Filial kartalari (ochiq/yopiq, masofa), «15 daqiqada tayyor», kassada toʻlov va QR-kod.", v6_css, v6),
]
for vid, name, _, css, body in VARIANTS:
    (OUT / f"{vid}.html").write_text(page(f"Billur · {name}", css, body, nav=False), encoding="utf-8")
cards = "".join(f'<figure><figcaption><b>{n}</b><span>{d}</span></figcaption><iframe src="{v}.html" scrolling="no"></iframe></figure>' for v, n, d, _, _ in VARIANTS)
(OUT / "index.html").write_text(f"""<!doctype html><html lang="uz"><head><meta charset="utf-8"><title>Checkout variantlari</title><style>
@font-face {{ font-family: Manrope; src: url(/fonts/Manrope.ttf); font-weight: 200 800; }}
body {{ margin: 0; background: #E9E1D7; font: 14px Manrope, sans-serif; color: #2B1810; padding: 28px; }} h1 {{ margin: 0 0 20px; font-size: 22px; }}
.wrap {{ display: flex; gap: 26px; align-items: flex-start; overflow-x: auto; }} figure {{ margin: 0; flex: none; width: 390px; }}
figcaption {{ display: block; min-height: 64px; margin-bottom: 10px; }} figcaption b {{ display: block; font-size: 16px; }} figcaption span {{ font-size: 12.5px; color: #6c5a4f; }}
iframe {{ width: 390px; height: 1500px; border: 0; border-radius: 34px; background: #FAF6F1; box-shadow: 0 20px 50px rgb(60 30 10 / .18); }}
</style></head><body><h1>Billur Bakery · checkout (rasmiylashtirish) variantlari</h1><div class="wrap">{cards}</div>
<script>document.querySelectorAll('iframe').forEach(f => f.onload = () => {{ f.style.height = f.contentDocument.documentElement.scrollHeight + 'px'; }});</script>
</body></html>""", encoding="utf-8")
print("written", [v[0] for v in VARIANTS])
