#!/usr/bin/env python3
"""sitecard.py SITE: draws SITE/card.jpg, 1200 x 630, the picture that a link to the brand's own front page shows: its name and up to six of its printers.
Needs playwright with Chromium. Run it again after adding a printer. "card_models" in simulations.json's "site" picks the printers, else the first ones are taken.
sitecard.py --viewer OUT.jpg TITLE TEXT SITE...: the same for a page that stands for several sites, with one printer of each."""
import base64,html,json,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
a=sys.argv[1:]
def pick(s):
    J=json.loads((s/"simulations.json").read_text()); have=[m["model"] for m in J["models"] if (s/"models"/m["model"]/"picture.jpg").exists()]
    return J["site"],[s/"models"/k/"picture.jpg" for k in J["site"].get("card_models",have)]
if a[0]=="--viewer": out,title,text=Path(a[1]),a[2],a[3]; pics=[pick(Path(s))[1][0] for s in a[4:]]
else: I,pics=pick(Path(a[0])); out=Path(a[0])/"card.jpg"; title=f"{I['title']} in 3D"; text="Move the printers by hand and build them step by step, in your browser"
n=len(pics); pics=pics[:6 if n>=6 else 4 if n>=4 else n]; n=len(pics); cols={1:1,2:2,3:2,4:2,5:3,6:3}[n]; size={1:500,2:275,3:275,4:275,6:216}[n]
img="".join(f'<img src="data:image/jpeg;base64,{base64.b64encode(p.read_bytes()).decode()}">' for p in pics)
page=f"""<!doctype html><meta charset=utf-8><style>*{{box-sizing:border-box;margin:0}}body{{width:1200px;height:630px;background:#eef2f7;color:#17202a;font-family:"Noto Sans",system-ui,sans-serif;display:flex;align-items:center;justify-content:space-between;padding:0 48px 0 64px;gap:40px}}
h1{{font-size:{58 if len(title)>18 else 66}px;line-height:1.06;letter-spacing:-.025em;text-wrap:balance}}p{{margin-top:22px;font-size:27px;line-height:1.35;color:#566373;text-wrap:balance}}i{{display:block;width:76px;height:6px;border-radius:3px;background:#e8792b;margin-top:30px}}
div{{flex:none;display:grid;grid-template-columns:repeat({cols},{size}px);gap:16px}}img{{width:{size}px;height:{size}px;object-fit:cover;border-radius:14px;display:block}}img:nth-child(3):last-child{{grid-column:1/-1;justify-self:center}}</style>
<section><h1>{html.escape(title)}</h1><p>{html.escape(text)}</p><i></i></section><div>{img}</div>"""
with sync_playwright() as p:
    b=p.chromium.launch(channel="chromium"); g=b.new_page(viewport={"width":1200,"height":630}); g.set_content(page); g.wait_for_timeout(300)
    assert g.evaluate("document.documentElement.scrollWidth<=1200&&document.documentElement.scrollHeight<=630"),"the card does not fit"
    g.screenshot(path=str(out),type="jpeg",quality=88); b.close(); print(out,n,"printers")
