"""Profile page layout variants as static phone mockups (design proposals, not app code).
   python -I tools/profile_variants.py  ->  directions/profile/v1..v6.html + index.html
   Open through the dev server: http://127.0.0.1:5173/directions/profile/index.html"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from mock_kit import *  # noqa: F401,F403

OUT = ROOT / "directions" / "profile"
OUT.mkdir(parents=True, exist_ok=True)

COMMON = """
.ttl { display: flex; align-items: center; justify-content: space-between; padding: 18px 16px 0; }
.ttl h1 { font: 700 30px/1 var(--serif); }
.body { padding: 0 16px; }
.lbl { font-size: 15px; font-weight: 800; margin: 22px 0 10px; }
.list { background: #fff; border-radius: 20px; box-shadow: var(--sh1); overflow: hidden; }
.it { display: flex; align-items: center; gap: 12px; padding: 13px 14px; }
.it + .it { border-top: 1px solid var(--line); }
.it .ri { width: 38px; height: 38px; border-radius: 12px; background: var(--cream); color: var(--pr); display: grid; place-items: center; flex: none; position: relative; }
.it .ri i { position: absolute; top: -2px; right: -2px; width: 10px; height: 10px; border-radius: 50%; background: #E5352B; box-shadow: 0 0 0 2px #fff; }
.it b { font-size: 14.5px; } .it small { display: block; font-size: 11.5px; color: var(--muted); font-weight: 600; }
.it .n { margin-left: auto; min-width: 24px; height: 24px; padding: 0 7px; border-radius: 99px; background: var(--cream); color: var(--pr); font-size: 12px; font-weight: 800; display: grid; place-items: center; }
.it .chev { margin-left: auto; color: #C9B9A9; } .it .n + .chev { margin-left: 4px; }
.lang { display: grid; grid-template-columns: 1fr 1fr; padding: 4px; border-radius: 16px; background: var(--cream); }
.lang span { height: 40px; border-radius: 12px; display: grid; place-items: center; font-size: 13px; font-weight: 800; color: var(--ink2); }
.lang span.on { background: var(--pr); color: #fff; }
.foot { display: flex; justify-content: center; gap: 18px; margin-top: 18px; font-size: 12px; color: var(--muted); font-weight: 600; }
.foot span { display: flex; align-items: center; gap: 5px; }
"""
def item(ico, ttl, sub="", n="", dot=False):
    return (f'<div class="it"><span class="ri">{ic(ico, 19, 2)}{"<i></i>" if dot else ""}</span><div><b>{ttl}</b>{f"<small>{sub}</small>" if sub else ""}</div>'
            f'{f"<span class=n>{n}</span>" if n else ""}<span class="chev">{ic("chevron-right", 18, 2.2)}</span></div>')
MENU = (item("receipt-text", "Buyurtmalarim", "Oxirgisi: bugun, 14:32", dot=True) + item("heart", "Sevimlilar", "", "3")
        + item("map-pin", "Manzillarim", "", "2") + item("ticket-percent", "Aksiyalar va promokodlar"))
FOOT = f'<div class="foot"><span>{ic("clock-3", 13, 2)}07:00–22:00</span><span>{ic("phone", 13, 2)}+998 90 000 00 00</span></div>'
LANG = '<div class="lbl">Til</div><div class="lang"><span class="on">Oʻzbekcha</span><span>Русский</span></div>'

# ---------------------------------------------------------------- V1 Sodiqlik kartasi (shtamplar)
v1_css = COMMON + """
.mcard { position: relative; margin: 16px 16px 0; border-radius: 26px; padding: 18px 18px 16px; color: #FFF7EE; overflow: hidden;
  background: radial-gradient(120% 90% at 100% 0%, #8A4520 0%, transparent 55%), linear-gradient(135deg, #5A2A12, #2E140A); box-shadow: 0 16px 34px rgb(60 30 10 / .3); }
.mcard .mk.bg { position: absolute; right: -40px; bottom: -30px; color: rgb(255 247 238 / .06); }
.mcard .top { display: flex; align-items: center; gap: 12px; }
.mcard .av { width: 48px; height: 48px; border-radius: 50%; background: var(--gold); color: var(--pr); display: grid; place-items: center; font: 700 22px var(--serif); }
.mcard b { display: block; font-size: 17px; } .mcard small { font-size: 12px; color: rgb(255 247 238 / .7); }
.mcard .lvl { margin-left: auto; height: 26px; padding: 0 10px; border-radius: 99px; background: rgb(217 165 102 / .2); color: var(--gold); font-size: 11px; font-weight: 800; display: flex; align-items: center; gap: 5px; }
.stamps { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; margin-top: 18px; }
.stamps span { aspect-ratio: 1; border-radius: 50%; border: 1.5px dashed rgb(255 247 238 / .3); display: grid; place-items: center; color: rgb(255 247 238 / .3); }
.stamps span.on { border: 0; background: var(--gold); color: var(--pr); }
.stamps span.gift { border: 1.5px solid var(--gold); color: var(--gold); }
.mcard p { margin-top: 14px; font-size: 12.5px; color: rgb(255 247 238 / .85); } .mcard p b { display: inline; font-size: 12.5px; color: var(--gold); }
.quick { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 16px; }
.quick div { background: #fff; border-radius: 18px; box-shadow: var(--sh1); padding: 12px 4px; text-align: center; font-size: 11px; font-weight: 700; color: var(--ink2); position: relative; }
.quick .ic { margin: 0 auto 6px; color: var(--pr); }
.quick i { position: absolute; top: 8px; right: 14px; width: 9px; height: 9px; border-radius: 50%; background: #E5352B; }
"""
stamps = "".join(f'<span class="on">{ic("croissant", 18, 2)}</span>' for _ in range(7)) + "".join(f'<span>{ic("croissant", 18, 1.6)}</span>' for _ in range(2)) + f'<span class="gift">{ic("gift", 18, 2)}</span>'
v1 = f"""
<div class="ttl"><h1>Profil</h1><span class="tb">{ic('bell', 22, 1.8)}</span></div>
<div class="mcard">{logo_mark(220).replace('class="mk"', 'class="mk bg"')}
  <div class="top"><span class="av">A</span><div><b>Aziza</b><small>+998 90 123 45 67</small></div><span class="lvl">{ic('crown', 13, 2.2)}Billur doʻsti</span></div>
  <div class="stamps">{stamps}</div>
  <p>Har buyurtma — bitta shtamp. Yana <b>3 ta</b> buyurtmadan keyin <b>tort boʻlagi sovgʻa</b>.</p></div>
<div class="body">
  <div class="quick"><div>{ic('receipt-text', 22, 1.9)}Buyurtmalar<i></i></div><div>{ic('heart', 22, 1.9)}Sevimlilar</div><div>{ic('map-pin', 22, 1.9)}Manzillar</div><div>{ic('ticket-percent', 22, 1.9)}Aksiyalar</div></div>
  <div class="lbl">Sozlamalar</div>
  <div class="list">{item('pencil', 'Ism va telefon', 'Aziza · +998 90 123 45 67')}{item('bell', 'Bildirishnomalar', 'Telegram orqali')}{item('headset', 'Yordam', 'Savol va taklif')}</div>
  {LANG}{FOOT}
</div>
"""

# ---------------------------------------------------------------- V2 Faol buyurtma tepada
v2_css = COMMON + """
.hello { display: flex; align-items: center; gap: 12px; padding: 18px 16px 0; }
.hello .av { width: 52px; height: 52px; border-radius: 50%; background: var(--pr); color: var(--gold); display: grid; place-items: center; font: 700 22px var(--serif); }
.hello b { display: block; font: 700 22px/1.1 var(--serif); } .hello small { font-size: 12.5px; color: var(--muted); }
.hello .ed { margin-left: auto; width: 40px; height: 40px; border-radius: 50%; background: #fff; box-shadow: var(--sh1); display: grid; place-items: center; }
.live { margin-top: 16px; border-radius: 24px; background: #fff; box-shadow: var(--sh2); padding: 16px; }
.live .h { display: flex; align-items: center; gap: 8px; }
.live .h b { font-size: 15px; } .live .h small { margin-left: auto; font-size: 12px; color: var(--muted); font-weight: 700; }
.live .pulse { width: 10px; height: 10px; border-radius: 50%; background: var(--ok); box-shadow: 0 0 0 5px rgb(47 125 79 / .18); }
.track { display: flex; align-items: flex-start; margin-top: 16px; }
.track div { flex: 1; text-align: center; font-size: 10.5px; font-weight: 700; color: var(--muted); position: relative; }
.track div::before { content: ""; position: absolute; top: 17px; left: -50%; right: 50%; height: 3px; background: var(--line); z-index: 0; }
.track div:first-child::before { display: none; }
.track div.done::before, .track div.now::before { background: var(--acc); }
.track span { position: relative; z-index: 1; width: 36px; height: 36px; border-radius: 50%; margin: 0 auto 6px; display: grid; place-items: center; background: #F1ECE7; color: #B8AA9E; }
.track .done span { background: var(--acc); color: #fff; } .track .now span { background: var(--pr); color: #fff; box-shadow: 0 0 0 5px rgb(88 40 15 / .15); }
.track .now { color: var(--pr); font-weight: 800; } .track .done { color: var(--ink2); }
.live .eta { margin-top: 14px; display: flex; align-items: center; justify-content: space-between; padding: 12px 14px; border-radius: 16px; background: var(--cream); }
.live .eta b { display: block; font: 700 20px var(--serif); color: var(--pr); } .live .eta small { display: block; font-size: 11.5px; color: var(--ink2); }
.live .eta span.btn { height: 36px; padding: 0 12px; border-radius: 12px; background: var(--pr); color: #fff; font-size: 12px; font-weight: 800; display: flex; align-items: center; gap: 5px; }
.again { display: flex; gap: 10px; overflow: hidden; }
.again div { flex: none; width: 262px; display: flex; align-items: center; gap: 10px; padding: 10px; border-radius: 20px; background: #fff; box-shadow: var(--sh1); }
.again .stack { display: flex; } .again .stack span { width: 40px; height: 40px; border-radius: 50%; background: center/cover; box-shadow: 0 0 0 2px #fff; } .again .stack span + span { margin-left: -12px; }
.again b { display: block; font-size: 12.5px; white-space: nowrap; } .again small { font-size: 11px; color: var(--muted); white-space: nowrap; }
.again .rb { margin-left: auto; width: 34px; height: 34px; border-radius: 50%; background: var(--cream); color: var(--pr); display: grid; place-items: center; flex: none; }
"""
stack = lambda ids: '<span class="stack">' + "".join(f'<span style="background-image:url({img(i)})"></span>' for i in ids) + "</span>"
v2 = f"""
<div class="hello"><span class="av">A</span><div><b>Salom, Aziza</b><small>+998 90 123 45 67</small></div><span class="ed">{ic('pencil', 17, 2)}</span></div>
<div class="body">
  <div class="live"><div class="h"><span class="pulse"></span><b>Buyurtma №1027</b><small>93 000 soʻm</small></div>
    <div class="track"><div class="done"><span>{ic('check', 16, 3)}</span>Qabul qilindi</div><div class="done"><span>{ic('flame', 16, 2.2)}</span>Pishdi</div><div class="now"><span>{ic('bike', 17, 2.2)}</span>Yoʻlda</div><div><span>{ic('house', 16, 2.2)}</span>Yetkazildi</div></div>
    <div class="eta"><div><small>Kuryer Sardor yetib keladi</small><b>~12 daqiqada</b></div><span class="btn">{ic('map-pin', 14, 2.4)}Xaritada</span></div></div>
  <div class="lbl">Yana buyurtma qilish</div>
  <div class="again"><div>{stack(['somsa', 'medovik', 'kruassan'])}<span><b>6 ta mahsulot</b><small>3-dekabr · 93 000</small></span><span class="rb">{ic('rotate-ccw', 16, 2.2)}</span></div>
    <div>{stack(['patir', 'choy'])}<span><b>3 ta mahsulot</b><small>28-noyabr · 38 000</small></span><span class="rb">{ic('rotate-ccw', 16, 2.2)}</span></div></div>
  <div class="lbl">Mening</div><div class="list">{MENU}</div>
  {LANG}{FOOT}
</div>
"""

# ---------------------------------------------------------------- V3 Statistika va nishonlar
v3_css = COMMON + """
.hero { text-align: center; padding: 22px 16px 0; }
.hero .av { width: 92px; height: 92px; border-radius: 50%; margin: 0 auto; background: linear-gradient(135deg, var(--gold), var(--acc)); color: #fff; display: grid; place-items: center; font: 700 40px var(--serif); box-shadow: 0 0 0 6px #fff, 0 12px 28px rgb(60 30 10 / .2); position: relative; }
.hero .av i { position: absolute; right: -2px; bottom: 2px; width: 30px; height: 30px; border-radius: 50%; background: var(--pr); display: grid; place-items: center; box-shadow: 0 0 0 3px #fff; }
.hero h2 { font: 700 26px var(--serif); margin-top: 14px; }
.hero p { font-size: 12.5px; color: var(--muted); margin-top: 3px; }
.stats { display: grid; grid-template-columns: repeat(3, 1fr); margin: 18px 16px 0; background: #fff; border-radius: 22px; box-shadow: var(--sh1); padding: 14px 4px; }
.stats div { text-align: center; } .stats div + div { border-left: 1px solid var(--line); }
.stats b { display: block; font: 700 22px var(--serif); color: var(--pr); } .stats span { font-size: 11px; color: var(--muted); font-weight: 600; }
.badges { display: flex; gap: 10px; overflow: hidden; }
.bd { flex: none; width: 110px; border-radius: 20px; background: #fff; box-shadow: var(--sh1); padding: 14px 8px 12px; text-align: center; }
.bd span { width: 52px; height: 52px; margin: 0 auto; border-radius: 50%; display: grid; place-items: center; background: radial-gradient(circle at 30% 30%, #F3D3A6, var(--gold)); color: var(--pr); box-shadow: 0 0 0 4px #FFF3E3; }
.bd b { display: block; font-size: 12px; margin-top: 9px; line-height: 1.2; } .bd small { font-size: 10px; color: var(--muted); }
.bd.lock span { background: #F1ECE7; color: #C9B9A9; box-shadow: 0 0 0 4px #F7F3EF; } .bd.lock b { color: var(--muted); }
.fav { display: flex; align-items: center; gap: 12px; padding: 12px; border-radius: 20px; background: var(--cream); }
.fav .ph { width: 56px; height: 56px; border-radius: 16px; background: center/cover; }
.fav small { display: block; font-size: 11px; color: var(--ink2); font-weight: 700; letter-spacing: .04em; text-transform: uppercase; } .fav b { font: 700 18px var(--serif); }
.fav .n { margin-left: auto; text-align: right; font-size: 11px; color: var(--ink2); } .fav .n b { display: block; font: 800 18px Manrope; color: var(--pr); }
"""
bd = lambda ico, ttl, sub, lock=False: f'<div class="bd{" lock" if lock else ""}"><span>{ic(ico, 24, 2)}</span><b>{ttl}</b><small>{sub}</small></div>'
v3 = f"""
<div class="hero"><div class="av">A<i>{ic('pencil', 14, 2.4)}</i></div><h2>Aziza</h2><p>+998 90 123 45 67 · Mart 2026 dan beri</p></div>
<div class="stats"><div><b>24</b><span>buyurtma</span></div><div><b>86 000</b><span>soʻm tejaldi</span></div><div><b>4.9</b><span>bahongiz</span></div></div>
<div class="body">
  <div class="lbl">Eng sevimli</div>
  <div class="fav"><span class="ph" style="background-image:url({img('medovik')})"></span><div><small>Siz eng koʻp olgan</small><b>Medovik</b></div><span class="n"><b>11 marta</b>buyurtma</span></div>
  <div class="lbl">Nishonlar</div>
  <div class="badges">{bd('sun', 'Ertalabki mijoz', '5 marta 9:00 gacha')}{bd('cake', 'Tort ixlosmandi', '10 ta tort')}{bd('trophy', '25 buyurtma', 'yana 1 ta', True)}{bd('users', 'Doʻst taklifi', '0 / 3', True)}</div>
  <div class="lbl">Mening</div><div class="list">{MENU}</div>
  {LANG}{FOOT}
</div>
"""

# ---------------------------------------------------------------- V4 Telegram uslubi
v4_css = COMMON + """
html, body { background: #F1ECE6; }
.tgh { text-align: center; padding: 22px 16px 4px; }
.tgh .av { width: 86px; height: 86px; border-radius: 50%; margin: 0 auto; background: linear-gradient(135deg, #C37B28, #6E3418); color: #fff; display: grid; place-items: center; font: 700 36px var(--serif); }
.tgh h2 { font-size: 22px; font-weight: 800; margin-top: 10px; } .tgh p { font-size: 13px; color: var(--muted); margin-top: 2px; }
.tg { padding: 0 16px; }
.cap { font-size: 12px; font-weight: 700; color: var(--muted); text-transform: uppercase; letter-spacing: .06em; margin: 20px 14px 7px; }
.grp { background: #fff; border-radius: 16px; overflow: hidden; }
.cell { display: flex; align-items: center; gap: 12px; padding: 11px 14px; min-height: 50px; }
.cell + .cell { box-shadow: inset 0 1px 0 #EFE7DE; }
.cell .sq { width: 30px; height: 30px; border-radius: 8px; display: grid; place-items: center; color: #fff; flex: none; position: relative; }
.cell .sq i { position: absolute; top: -3px; right: -3px; width: 10px; height: 10px; border-radius: 50%; background: #E5352B; box-shadow: 0 0 0 2px #fff; }
.cell b { flex: 1; font-size: 14.5px; font-weight: 600; } .cell .v { font-size: 14px; color: var(--muted); } .cell .chev { color: #C9B9A9; }
.cell.red b { color: #B93A2B; }
.ver { text-align: center; font-size: 11.5px; color: var(--muted); margin-top: 18px; }
"""
def cell(color, ico, ttl, val="", dot=False):
    return (f'<div class="cell"><span class="sq" style="background:{color}">{ic(ico, 16, 2.2)}{"<i></i>" if dot else ""}</span><b>{ttl}</b>'
            f'{f"<span class=v>{val}</span>" if val else ""}<span class="chev">{ic("chevron-right", 18, 2.2)}</span></div>')
v4 = f"""
<div class="tgh"><div class="av">A</div><h2>Aziza</h2><p>+998 90 123 45 67 · @aziza_t</p></div>
<div class="tg">
  <div class="cap">Buyurtmalar</div>
  <div class="grp">{cell('#C37B28', 'receipt-text', 'Buyurtmalarim', '24', True)}{cell('#E5533D', 'heart', 'Sevimlilar', '3')}{cell('#2F7D4F', 'map-pin', 'Manzillarim', '2')}{cell('#8A4FBF', 'ticket-percent', 'Aksiyalar va promokodlar')}</div>
  <div class="cap">Sozlamalar</div>
  <div class="grp">{cell('#4B7BB5', 'pencil', 'Ism va telefon')}{cell('#3A9C8F', 'languages', 'Til', 'Oʻzbekcha')}{cell('#D69A2D', 'bell', 'Bildirishnomalar', 'Yoqilgan')}</div>
  <div class="cap">Billur Bakery</div>
  <div class="grp">{cell('#6E3418', 'clock-3', 'Ish vaqti', '07:00–22:00')}{cell('#2F7D4F', 'phone', 'Qoʻngʻiroq qilish')}{cell('#4B9BE0', 'send', 'Telegram orqali yozish')}{cell('#8A7568', 'store', 'Filiallar', '2')}</div>
  <div class="ver">Billur Bakery · 1.0</div>
</div>
"""

# ---------------------------------------------------------------- V5 Tablar (hammasi bitta sahifada)
v5_css = COMMON + """
.top5 { display: flex; align-items: center; gap: 12px; padding: 18px 16px 0; }
.top5 .av { width: 56px; height: 56px; border-radius: 18px; background: var(--pr); color: var(--gold); display: grid; place-items: center; font: 700 24px var(--serif); }
.top5 b { display: block; font: 700 22px/1.1 var(--serif); } .top5 small { font-size: 12.5px; color: var(--muted); }
.top5 .gear { margin-left: auto; width: 42px; height: 42px; border-radius: 14px; background: #fff; box-shadow: var(--sh1); display: grid; place-items: center; }
.tabs { display: flex; gap: 6px; margin: 18px 16px 0; padding: 4px; border-radius: 16px; background: var(--cream); }
.tabs span { flex: 1; height: 40px; border-radius: 12px; display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 12.5px; font-weight: 800; color: var(--ink2); }
.tabs span.on { background: #fff; color: var(--pr); box-shadow: var(--sh1); }
.tabs span em { font-style: normal; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 99px; background: var(--pr); color: #fff; font-size: 10px; display: grid; place-items: center; }
.ord { background: #fff; border-radius: 20px; box-shadow: var(--sh1); padding: 14px; margin-top: 10px; }
.ord .h { display: flex; align-items: center; gap: 8px; }
.ord .h b { font-size: 14.5px; } .ord .h small { font-size: 11.5px; color: var(--muted); }
.ord .st { margin-left: auto; height: 26px; padding: 0 10px; border-radius: 99px; font-size: 11px; font-weight: 800; display: flex; align-items: center; }
.st.way { background: #FFF1DE; color: var(--acc); } .st.ok { background: #E3F1E7; color: var(--ok); }
.ord .m { display: flex; align-items: center; gap: 10px; margin-top: 12px; }
.ord .stack { display: flex; } .ord .stack span { width: 42px; height: 42px; border-radius: 13px; background: center/cover; box-shadow: 0 0 0 2px #fff; } .ord .stack span + span { margin-left: -10px; }
.ord .m small { font-size: 12px; color: var(--ink2); } .ord .m b { margin-left: auto; font-size: 15px; color: var(--pr); }
.ord .a { display: flex; gap: 8px; margin-top: 12px; }
.ord .a span { flex: 1; height: 38px; border-radius: 12px; display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 12.5px; font-weight: 800; border: 1.5px solid var(--line); }
.ord .a span.p { background: var(--pr); border-color: var(--pr); color: #fff; }
"""
def ord_(no, when, ids, n, total, st, stcls, actions):
    acts = "".join(f'<span class="{c}">{ic(i, 15, 2.2)}{t}</span>' for c, i, t in actions)
    return (f'<div class="ord"><div class="h"><div><b>№{no}</b><small> · {when}</small></div><span class="st {stcls}">{st}</span></div>'
            f'<div class="m"><span class="stack">' + "".join(f'<span style="background-image:url({img(i)})"></span>' for i in ids) + f'</span><small>{n} ta mahsulot</small><b>{total}</b></div>'
            f'<div class="a">{acts}</div></div>')
v5 = f"""
<div class="top5"><span class="av">A</span><div><b>Aziza</b><small>+998 90 123 45 67</small></div><span class="gear">{ic('settings', 19, 2) if (LUCIDE / 'settings.svg').exists() else ic('pencil', 18, 2)}</span></div>
<div class="tabs"><span class="on">Buyurtmalar<em>1</em></span><span>Sevimlilar</span><span>Manzillar</span></div>
<div class="body">
  {ord_(1027, 'bugun, 14:32', ['somsa', 'medovik', 'kruassan'], 6, '93 000', 'Yoʻlda', 'way', [('p', 'map-pin', 'Kuzatish'), ('', 'phone', 'Kuryer')])}
  {ord_(1019, '3-dekabr', ['patir', 'choy'], 3, '38 000', 'Yetkazildi', 'ok', [('p', 'rotate-ccw', 'Takrorlash'), ('', 'star', 'Baholash')])}
  {ord_(1008, '28-noyabr', ['shok-tort', 'ekler', 'kapuchino'], 4, '284 000', 'Yetkazildi', 'ok', [('p', 'rotate-ccw', 'Takrorlash'), ('', 'receipt-text', 'Chek')])}
  {FOOT}
</div>
"""

# ---------------------------------------------------------------- V6 Bonus hamyon + doʻst taklifi
v6_css = COMMON + """
.wallet { margin: 16px 16px 0; border-radius: 26px; padding: 18px; background: linear-gradient(140deg, #F6DDBA, #E9BD84); color: var(--pr); position: relative; overflow: hidden; }
.wallet::after { content: ""; position: absolute; right: -50px; top: -50px; width: 180px; height: 180px; border-radius: 50%; background: rgb(255 255 255 / .25); }
.wallet .h { display: flex; align-items: center; gap: 10px; position: relative; z-index: 1; }
.wallet .av { width: 40px; height: 40px; border-radius: 50%; background: var(--pr); color: var(--gold); display: grid; place-items: center; font: 700 18px var(--serif); }
.wallet .h b { font-size: 15px; } .wallet .h small { display: block; font-size: 11.5px; color: #7A4A2A; }
.wallet .lvl { margin-left: auto; height: 28px; padding: 0 11px; border-radius: 99px; background: #fff; font-size: 11.5px; font-weight: 800; display: flex; align-items: center; gap: 5px; }
.wallet .bal { margin-top: 18px; position: relative; z-index: 1; }
.wallet .bal small { font-size: 12px; font-weight: 700; color: #7A4A2A; } .wallet .bal b { display: block; font: 700 38px/1.05 var(--serif); }
.wallet .bal span { font-size: 12px; font-weight: 700; }
.lv { margin-top: 14px; position: relative; z-index: 1; }
.lv .bar { height: 8px; border-radius: 9px; background: rgb(88 40 15 / .15); overflow: hidden; } .lv .bar i { display: block; width: 64%; height: 100%; background: var(--pr); border-radius: 9px; }
.lv div.t { display: flex; justify-content: space-between; margin-top: 6px; font-size: 11px; font-weight: 700; color: #7A4A2A; }
.invite { margin-top: 16px; border-radius: 24px; background: var(--pr); color: #FFF7EE; padding: 16px; display: flex; gap: 14px; align-items: center; }
.invite .ic.l { width: 52px; height: 52px; padding: 13px; border-radius: 16px; background: rgb(217 165 102 / .18); color: var(--gold); flex: none; }
.invite b { display: block; font-size: 14.5px; } .invite small { font-size: 11.5px; color: rgb(255 247 238 / .72); }
.invite .code { margin-top: 12px; display: flex; gap: 8px; }
.invite .code span { height: 36px; padding: 0 12px; border-radius: 11px; display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 800; }
.invite .code span.c { border: 1.5px dashed var(--gold); color: var(--gold); letter-spacing: .08em; } .invite .code span.s { background: var(--gold); color: var(--pr); }
.codes { display: grid; gap: 8px; }
.cp { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 18px; background: #fff; box-shadow: var(--sh1); position: relative; }
.cp .pct { width: 50px; height: 50px; border-radius: 14px; background: var(--cream); color: var(--pr); display: grid; place-items: center; font: 800 15px Manrope; flex: none; }
.cp b { display: block; font-size: 13.5px; letter-spacing: .04em; } .cp small { font-size: 11.5px; color: var(--muted); }
.cp .use { margin-left: auto; font-size: 12px; font-weight: 800; color: var(--acc); }
"""
v6 = f"""
<div class="ttl"><h1>Profil</h1><span class="tb">{ic('pencil', 20, 2)}</span></div>
<div class="wallet"><div class="h"><span class="av">A</span><div><b>Aziza</b><small>+998 90 123 45 67</small></div><span class="lvl">{ic('award', 14, 2.2)}Kumush</span></div>
  <div class="bal"><small>Bonus hisobingiz</small><b>12 400</b><span>soʻm · keyingi buyurtmada ishlatiladi</span></div>
  <div class="lv"><div class="bar"><i></i></div><div class="t"><span>Kumush · 3% bonus</span><span>Oltingacha 180 000 soʻm</span></div></div></div>
<div class="body">
  <div class="invite">{ic('users', 26, 2, 'l')}<div><b>Doʻstingizni taklif qiling</b><small>Doʻstingiz birinchi buyurtma qilsa, ikkalangizga 20 000 soʻm bonus</small>
    <div class="code"><span class="c">AZIZA20</span><span class="s">{ic('send', 14, 2.2)}Yuborish</span></div></div></div>
  <div class="lbl">Mening promokodlarim</div>
  <div class="codes"><div class="cp"><span class="pct">−20%</span><div><b>SHIRIN20</b><small>Birinchi buyurtmaga · 31-dek gacha</small></div><span class="use">Ishlatish</span></div>
    <div class="cp"><span class="pct">{ic('truck', 20, 2)}</span><div><b>YETKAZ</b><small>Bepul yetkazish · 150 000 dan</small></div><span class="use">Ishlatish</span></div></div>
  <div class="lbl">Mening</div><div class="list">{MENU}</div>
  {LANG}{FOOT}
</div>
"""

VARIANTS = [
    ("v1", "1 · Sodiqlik kartasi", "Toʻq jigarrang aʼzolik kartasi: har buyurtma — bitta shtamp, 10-chisida sovgʻa. Tez tugmalar, sozlamalar.", v1_css, v1),
    ("v2", "2 · Faol buyurtma tepada", "Yoʻldagi buyurtma bosqichlari va kuryer vaqti eng tepada, «Yana buyurtma qilish» bir bosishda.", v2_css, v2),
    ("v3", "3 · Statistika va nishonlar", "Katta avatar, buyurtmalar soni, tejalgan pul, eng sevimli mahsulot, ochiladigan nishonlar.", v3_css, v3),
    ("v4", "4 · Telegram uslubi", "Telegram sozlamalaridek guruhlangan roʻyxat: Buyurtmalar, Sozlamalar, Billur Bakery.", v4_css, v4),
    ("v5", "5 · Tablar", "Profil ichida Buyurtmalar / Sevimlilar / Manzillar tablari; buyurtmalar kartasida Kuzatish, Takrorlash, Baholash.", v5_css, v5),
    ("v6", "6 · Bonus hamyon", "Bonus hisobi va daraja (Kumush → Oltin), doʻst taklif kodi Telegram'da yuborish, mening promokodlarim.", v6_css, v6),
]
for vid, name, _, css, body in VARIANTS:
    (OUT / f"{vid}.html").write_text(page(f"Billur · {name}", css, body, nav="profile"), encoding="utf-8")
cards = "".join(f'<figure><figcaption><b>{n}</b><span>{d}</span></figcaption><iframe src="{v}.html" scrolling="no"></iframe></figure>' for v, n, d, _, _ in VARIANTS)
(OUT / "index.html").write_text(f"""<!doctype html><html lang="uz"><head><meta charset="utf-8"><title>Profil sahifasi variantlari</title><style>
@font-face {{ font-family: Manrope; src: url(/fonts/Manrope.ttf); font-weight: 200 800; }}
body {{ margin: 0; background: #E9E1D7; font: 14px Manrope, sans-serif; color: #2B1810; padding: 28px; }} h1 {{ margin: 0 0 20px; font-size: 22px; }}
.wrap {{ display: flex; gap: 26px; align-items: flex-start; overflow-x: auto; }} figure {{ margin: 0; flex: none; width: 390px; }}
figcaption {{ display: block; min-height: 64px; margin-bottom: 10px; }} figcaption b {{ display: block; font-size: 16px; }} figcaption span {{ font-size: 12.5px; color: #6c5a4f; }}
iframe {{ width: 390px; height: 1500px; border: 0; border-radius: 34px; background: #FAF6F1; box-shadow: 0 20px 50px rgb(60 30 10 / .18); }}
</style></head><body><h1>Billur Bakery · profil sahifasi variantlari</h1><div class="wrap">{cards}</div>
<script>document.querySelectorAll('iframe').forEach(f => f.onload = () => {{ f.style.height = f.contentDocument.documentElement.scrollHeight + 'px'; }});</script>
</body></html>""", encoding="utf-8")
print("written", [v[0] for v in VARIANTS])
