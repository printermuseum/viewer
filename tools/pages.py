#!/usr/bin/env python3
"""pages.py SITE OUT [--viewer ADDRESS]: builds the web site of one brand's repo. SITE is that repo (simulations.json, models/, sims/, guides/), OUT the finished site, a new folder.
Every simulation, model and guide gets a page of its own, sims/NAME/, models/NAME/ and guides/NAME/, so that a link to it shows its own picture and title in Discord,
Slack and the like. The pages hold no viewer: they load the one shared viewer from ADDRESS (https://printermuseum.github.io/viewer/view/). With --viewer local the viewer
is copied into OUT/viewer, to look at a site on your own computer before publishing. The pictures, card.jpg, come from tools/cards.mjs.
pages.py --stamp: gives the files in view/live/ their fingerprints again. Run it after changing one of them."""
import hashlib,html,json,re,shutil,sys
from pathlib import Path
from functools import lru_cache
V=Path(__file__).resolve().parent.parent/"view"; A,Z="<!--card-->","<!--/card-->"; e=lambda s:html.escape(s,quote=True)
STAMP="--stamp" in sys.argv
@lru_cache(None)
def h(name):      # module workers have no import map of the page, so the files in live/ carry the fingerprints themselves
    p=V/name; data=p.read_bytes()
    if name.startswith("live/") and name.endswith(".mjs"):
        new=re.sub(r"""(["']\./)([\w.-]+\.(?:mjs|css|gco))(?:\?v=\w+)?(?=["'])""",lambda m:m[1]+m[2]+"?v="+h("live/"+m[2]),data.decode()).encode()
        if new!=data:
            if not STAMP: sys.exit(f"{name}: run tools/pages.py --stamp first")
            p.write_bytes(new); data=new
    return hashlib.sha1(data).hexdigest()[:8]
for f in sorted((V/"live").glob("*.mjs")): h("live/"+f.name)
if STAMP: sys.exit()
args=[a for a in sys.argv[1:] if not a.startswith("--")]; AT="https://printermuseum.github.io/viewer/view/"
if "--viewer" in sys.argv: AT=sys.argv[sys.argv.index("--viewer")+1]; args.remove(AT)
S,O=map(Path,args); J=json.loads((S/"simulations.json").read_text()); I=J["site"]; LOCAL=AT=="local"
if O.exists(): sys.exit(f"{O} is there already: name a new folder")
shutil.copytree(S,O,ignore=shutil.ignore_patterns(".*","_site","node_modules"))
if LOCAL: shutil.copytree(V,O/"viewer/view"); shutil.copy(V.parent/"LICENSE",O/"viewer/LICENSE")
def viewer(depth):      # the template, view/index.html, with every file of the viewer at its full address and its fingerprint
    at="../"*depth+"viewer/view/" if LOCAL else AT; u=lambda n:f"{at}{n}?v={h(n)}"; s=(V/"index.html").read_text()
    s=re.sub(r'(src|href)="(start\.js|theme\.js|style\.css)(?:\?v=\w+)?"',lambda m:f'{m[1]}="{u(m[2])}"',s)
    s=re.sub(r'import\("\./(viewer|build)\.js(?:\?v=\w+)?"\)',lambda m:f'import("{u(m[1]+".js")}")',s)
    lib=lambda n:at+"lib/"+n; m=re.search(r'(<script type="importmap">)(.*?)(</script>)',s)
    own=sorted(p.relative_to(V).as_posix() for p in V.rglob("*") if p.suffix in(".js",".mjs") and p.relative_to(V).parts[0]!="lib" and (p.parent==V or p.name in("viewer.mjs","events.mjs")))
    j={"imports":{"three":lib("three.module.js"),"orbit":lib("OrbitControls.js"),"room":lib("RoomEnvironment.js")}|{at+n:u(n) for n in own if n not in("start.js","theme.js")}}
    s=s[:m.start(2)]+json.dumps(j,separators=(",",":"))+s[m.end(2):]
    return s.replace(">All simulations</a>",f">{e(I['back'])}</a>",1).replace('<link rel="stylesheet"',f'<script>window.SIM_SOURCE={json.dumps(I["source"])}</script><link rel="stylesheet"',1)
def card(title,about,url,pic):
    f=S/pic; v=hashlib.sha1(f.read_bytes()).hexdigest()[:8] if f.exists() else sys.exit(f"{pic} is missing: run tools/cards.mjs"); p=f"{I['address']}{pic}?v={v}"      # a new picture gets a new address, else the old one stays cached
    m=[("name","description",about),("property","og:type","website"),("property","og:site_name","Printer Museum Archives"),("property","og:title",title),("property","og:description",about),("property","og:url",I["address"]+url),("property","og:image",p),("property","og:image:type","image/jpeg"),("property","og:image:width","1200"),("property","og:image:height","630"),("property","og:image:alt",title),("name","twitter:card","summary_large_image"),("name","twitter:title",title),("name","twitter:description",about),("name","twitter:image",p),("name","theme-color","#0b5fa8")]
    return A+"".join(f'<meta {k}="{n}" content="{e(c)}">' for k,n,c in m)+f'<link rel="canonical" href="{e(I["address"]+url)}">'+Z
def put(path,text): (O/path).parent.mkdir(parents=True,exist_ok=True); (O/path).write_text(text)
def withcard(s,c): s=re.sub(re.escape(A)+".*?"+re.escape(Z),"",s,flags=re.S); return s.replace("</title>","</title>"+c,1)
# view/?sim=NAME can only ever show the site's card, so it goes on to that printer's own page, unless it stands inside another page (&embed=1)
GO="<script>(function(){var P="+json.dumps({"sim":[x["sim"] for x in J["simulations"]],"model":[x["model"] for x in J["models"]],"build":[x["build"] for x in J["guides"]]},separators=(",",":"))+",q=new URLSearchParams(location.search),k=q.get('sim')?'sim':q.get('build')?'build':'model',n=q.get(k);if(!q.has('embed')&&!q.has('site')&&P[k].indexOf(n)>=0){q.delete(k);var s=q.toString();location.replace('../'+(k=='build'?'guide':k)+'s/'+n+'/'+(s?'?'+s:'')+location.hash)}})()</script>"
base=re.sub("<!--own page-->.*?<!--/own page-->","",viewer(1),flags=re.S); home=card(f"{I['title']} in 3D",I["about"],"",I["card"])
put("view/index.html",withcard(base,home).replace('<meta charset="utf-8">','<meta charset="utf-8">'+GO,1))
def page(kind,name,title,about):
    d=f"{kind}s/{name}/"; s=withcard(base,card(title,about,d,d+"card.jpg")); s=re.sub("<title>.*?</title>",lambda _:f"<title>{html.escape(title)}</title>",s,count=1)
    put(d+"index.html",s.replace('<meta charset="utf-8">','<meta charset="utf-8"><base href="../../view/">',1).replace('<link rel="stylesheet"',f"<script>window.SIM_PAGE={json.dumps({'build' if kind=='guide' else kind:name})}</script><link rel=\"stylesheet\"",1))
def origin(name):      # no page for a model nobody checked against the maker's own files (ADDING.md, "Recreation or mod")
    f=S/"models"/name/"origin.json"
    if not f.exists(): sys.exit(f"{name}: no origin.json. Run the maker check first")
    o=json.loads(f.read_text())
    if hashlib.sha256((S/"models"/name/"model.glb.gz").read_bytes()).hexdigest()!=o["check"]["model_sha256"]: sys.exit(f"{name}: model.glb.gz changed after the maker check. Run it again")
    return o["title"]
for s in J["simulations"]: page("sim",s["sim"],s.get("card",s["title"]),f"{s['firmware']} on {s['board']}, simulated down to the motor pulses. {s['length']}. Play it, turn the printer around, take the covers off.")
for m in J["models"]: page("model",m["model"],m["title"],f"{origin(m['model'])}. {m['about'].rstrip('.')}. The whole printer in CAD, in your browser.")
for g in J["guides"]: page("guide",g["build"],g["title"],g["card"])      # the build data is in models/NAME/
def tiles(h2,items,small=""):
    return f'<h2>{h2}</h2><div class="grid {small}">'+"".join(f'<a class="item" href="{d}/{n}/"><img src="{d}/{n}/picture.jpg" alt="" loading="lazy"><div><b>{e(t)}</b>{"".join(f"<span>{e(l)}</span>" for l in ls)}</div></a>' for d,n,t,ls in items)+"</div>" if items else ""
at="viewer/view/" if LOCAL else AT
put("index.html",(V.parent/"tools/site.html").read_text().replace("{{card}}",home).replace("{{theme}}",f"{at}theme.js?v={h('theme.js')}").replace("{{title}}",e(I["title"])).replace("{{about}}",e(I["about"])).replace("{{museum}}",e(I["museum"])).replace("{{source}}",e(I["source"])).replace("{{tiles}}",
  tiles("Move a printer by hand",[("models",m["model"],m["title"],[m["about"]]) for m in J["models"]],"small")+tiles("Build one step by step",[("guides",g["build"],g["title"],[g["about"]]) for g in J["guides"]],"small")+tiles("Watch a print",[("sims",s["sim"],s["title"],[f"{s['firmware']} on {s['board']}",f"{s['length']}, by {s['by']}"]) for s in J["simulations"]])))
(O/".nojekyll").touch(); print(f"{I['title']}: {len(J['models'])} models, {len(J['guides'])} guides, {len(J['simulations'])} simulations, {sum(f.stat().st_size for f in O.rglob('*') if f.is_file())/1e6:.0f} MB")
