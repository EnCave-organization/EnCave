import json,html,sys
CSS_FONTS='<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400..700&family=Hanken+Grotesk:wght@400..700&display=swap">'
STYLE="""
*{margin:0;box-sizing:border-box}
body{width:1080px;height:1350px;font-family:'Hanken Grotesk',sans-serif;color:#1f1a17;background:#fbf7f1;overflow:hidden}
.s{width:1080px;height:1350px;padding:110px 96px;display:flex;flex-direction:column;position:relative}
.s.deep{background:#4a0d19;color:#fff6f2}
.s.vine{background:#173826;color:#f4f8f2}
.k{font-size:30px;letter-spacing:.14em;text-transform:uppercase;font-weight:600;opacity:.75}
h1{font-family:Fraunces,serif;font-weight:560;font-size:104px;line-height:1.02;letter-spacing:-.02em;margin-top:40px}
h2{font-family:Fraunces,serif;font-weight:540;font-size:76px;line-height:1.06;letter-spacing:-.015em;margin-top:36px}
p{font-size:42px;line-height:1.34;margin-top:40px;max-width:860px}
.big{font-family:Fraunces,serif;font-size:300px;line-height:.9;font-weight:600;color:#8a1c2c;letter-spacing:-.04em;margin-top:60px}
.deep .big{color:#f3a6b1}
.vin{color:#8a1c2c}.deep .vin{color:#f3a6b1}
ol{margin-top:44px;padding:0;list-style:none;counter-reset:n}
ol li{counter-increment:n;font-size:42px;line-height:1.3;padding:26px 0 26px 96px;position:relative;border-top:2px solid #d9cfc2}
ol li:before{content:counter(n);position:absolute;left:0;top:22px;font-family:Fraunces,serif;font-size:56px;color:#8a1c2c;font-weight:600}
.foot{position:absolute;left:96px;right:96px;bottom:84px;display:flex;justify-content:space-between;align-items:center;font-size:28px;font-weight:600;opacity:.7}
.logo{font-family:Fraunces,serif;font-size:40px;font-weight:600;opacity:1;letter-spacing:-.01em}
.swipe{font-size:28px}
.src{font-size:24px;opacity:.6;margin-top:auto;margin-bottom:90px;max-width:880px;line-height:1.35}
.card{margin-top:44px;background:#fffdf9;border:2px solid #d9cfc2;border-radius:36px;padding:40px 44px;font-size:36px;line-height:1.4;box-shadow:0 20px 50px rgba(60,35,20,.08)}
.card b{color:#8a1c2c}
.tag{display:inline-block;margin-top:auto;margin-bottom:110px;background:#fff6f2;color:#4a0d19;border-radius:999px;padding:24px 44px;font-size:36px;font-weight:700;align-self:flex-start}
"""
def page(inner,cls,n,total):
    sw='Glissez →' if n<total else ''
    return f"<!doctype html><html><head><meta charset=utf-8>{CSS_FONTS}<style>{STYLE}</style></head><body><div class='s {cls}'>{inner}<div class='foot'><span class='logo'>EnCave</span><span class='swipe'>{sw}</span><span>{n}/{total}</span></div></div></body></html>"
data=json.load(open(sys.argv[1]))
import os
for c in data:
    d=f"/tmp/ig/out/{c['id']}";os.makedirs(d,exist_ok=True)
    for i,s in enumerate(c['slides'],1):
        open(f"{d}/{i:02d}.html","w").write(page(s['html'],s.get('cls',''),i,len(c['slides'])))
