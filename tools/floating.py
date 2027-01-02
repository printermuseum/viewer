#!/usr/bin/env python3
"""floating.py MODEL_DIR... [--fix] [--gap 2] [--list]: which parts hang in the air when a switch of `show` is off.
Every part is sampled on its surface (home pose). Parts closer than --gap mm hold each other; what isn't held by the largest group floats.
--fix gives small loose pieces (screws, nuts, ties: up to 12 parts, under 90 mm) that same switch (`show` of the part in motion.json), so they go away with what held them. Larger ones are for you to judge: a board on its posts is no fault.
Parts that float with everything on are a fault of the model: listed, never changed. Needs numpy and scipy."""
import argparse, gzip, json, re, struct
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

def glb(f):
    b = f.read_bytes(); b = gzip.decompress(b) if b[:2] == b"\x1f\x8b" else b
    n = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20 + n]); return j, memoryview(b)[28 + n:]
def read(j, d, i):
    a = j["accessors"][i]; v = j["bufferViews"][a["bufferView"]]; t = {5126: "<f4", 5125: "<u4", 5123: "<u2", 5121: "u1", 5122: "<i2", 5120: "i1"}[a["componentType"]]; w = {"VEC3": 3, "SCALAR": 1}[a["type"]]
    o = v.get("byteOffset", 0) + a.get("byteOffset", 0); s = v.get("byteStride") or np.dtype(t).itemsize * w
    if s == np.dtype(t).itemsize * w: return np.frombuffer(d, t, a["count"] * w, o).reshape(-1, w).astype(float)
    return np.array([np.frombuffer(d, t, w, o + k * s) for k in range(a["count"])], float)
def local(n):
    if "matrix" in n: return np.array(n["matrix"], float).reshape(4, 4).T
    m = np.eye(4); x, y, z, w = n.get("rotation", (0, 0, 0, 1)); s = n.get("scale", (1, 1, 1))
    m[:3, :3] = np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]]) * s
    m[:3, 3] = n.get("translation", (0, 0, 0)); return m
def sample(v, t, step):
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; area = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2; n = np.minimum(np.ceil(area / step ** 2).astype(int), 60000); i = np.repeat(np.arange(len(t)), n)
    k = np.arange(len(i)); r, s = (k * .7548776662) % 1, (k * .5698402909) % 1; q = r + s > 1; r[q], s[q] = 1 - r[q], 1 - s[q]
    p = np.vstack([v, a[i] + r[:, None] * (b - a)[i] + s[:, None] * (c - a)[i]]); return p[np.unique(np.round(p / (step * .6)).astype(int), axis=0, return_index=True)[1]]

WIRE = re.compile(r"\b(tie|crimp|inline|splice|plug|ferrule|grommet|boot|sleeve|jacket|lug|connector|band|clip)\b", re.I)
def check(d, gap):
    f = d / "motion.json"; J = json.loads(f.read_text()) if f.exists() else None
    if not J or not J.get("parts"): print(d.name, "no plain motion.json, left out"); return None
    j, data = glb(next(d.glob("model.glb*"))); N = j["nodes"]; W = {}; st = [(i, np.eye(4)) for s in j["scenes"] for i in s.get("nodes", ())]
    while st:
        i, m = st.pop(); m = m @ local(N[i]); W[i] = m; st += [(c, m) for c in N[i].get("children", ())]
    lost = [p["name"] for p in J["parts"] if p["n"] not in W]
    if lost: print(f"{d.name}: {len(lost)} parts are in motion.json but in no scene of the model, nobody sees them: {', '.join(lost[:8])}")
    P = J["parts"]; cache = {}; pts = []; own = []; step = gap * .8
    def mesh(k):
        if k not in cache:
            vs, ts, o = [], [], 0
            for p in j["meshes"][k]["primitives"]:
                if p.get("mode", 4) != 4: continue
                v = read(j, data, p["attributes"]["POSITION"]); t = read(j, data, p["indices"]).astype(int).reshape(-1, 3) if "indices" in p else np.arange(len(v)).reshape(-1, 3); vs.append(v); ts.append(t + o); o += len(v)
            cache[k] = (np.vstack(vs), np.vstack(ts)) if vs else None
        return cache[k]
    for p in P:      # the page puts a part where motion.json says (`m`), whatever the node in the model says
        if p.get("m") and p["n"] in W: W[p["n"]] = np.array(p["m"], float).reshape(4, 4).T
    unit = np.linalg.norm(next(W[p["n"]] for p in P if p["n"] in W)[:3, 0]); unit = 1000 if unit < .01 else 1
    for q, p in enumerate(P):
        todo = [p["n"]] if p["n"] in W else []
        while todo:
            i = todo.pop(); todo += () if p.get("m") else N[i].get("children", ())
            if "mesh" in N[i] and (g := mesh(N[i]["mesh"])):
                x = sample((g[0] @ W[i][:3, :3].T + W[i][:3, 3]) * unit, g[1], step); pts.append(x); own.append(np.full(len(x), q))
    S = J.get("machine", {}).get("show", {}); R = {k: re.compile(v["names"]) for k, v in S.items() if v.get("names")}
    sets = [set(p["show"]) if p.get("show") else {k for k, r in R.items() if r.search(p["name"])} for p in P]
    X = np.vstack(pts); O = np.concatenate(own)
    lo, hi = np.full((len(P), 3), np.inf), np.full((len(P), 3), -np.inf); np.minimum.at(lo, O, X); np.maximum.at(hi, O, X)
    at = np.concatenate([[0], np.cumsum(np.bincount(O, minlength=len(P)))]); size = np.diff(at); T = {}; e = []      # O is in order: the points of part i are X[at[i]:at[i+1]]
    for i in np.flatnonzero(size):      # pair by pair, the one with fewer points asks the other: counting every near pair of points at once took many GB on a large model
        for q in np.flatnonzero((lo[i + 1:] <= hi[i] + gap).all(1) & (hi[i + 1:] >= lo[i] - gap).all(1)) + i + 1:
            a, b = (i, q) if size[i] <= size[q] else (q, i); x = X[at[a]:at[a + 1]]; x = x[((x >= lo[b] - gap) & (x <= hi[b] + gap)).all(1)]
            if b not in T: T[b] = cKDTree(X[at[b]:at[b + 1]])
            if len(x) and np.isfinite(T[b].query(x, distance_upper_bound=gap)[0]).any(): e.append((i, q))
    e = np.array(e, int).reshape(-1, 2)
    def loose(off):
        on = np.array([not (s & off) for s in sets]) & (size > 0); g = e[on[e[:, 0]] & on[e[:, 1]]]; _, c = connected_components(coo_matrix((np.ones(len(g)), (g[:, 0], g[:, 1])), (len(P), len(P))), False)
        w = np.bincount(c[on], size[on]) if on.any() else []; return {i: c[i] for i in np.flatnonzero(on) if c[i] != np.argmax(w)}
    def small(L, k):      # the floating pieces that go with the switch: a few small parts that hold on to each other; of cables only what belongs to a cable
        G = {}; [G.setdefault(c, []).append(i) for i, c in L.items()]; wire = re.search("cabl|wir|lead|harness", k + S[k].get("label", ""), re.I)
        return [i for g in G.values() if len(g) <= 12 and np.linalg.norm(hi[g].max(0) - lo[g].min(0)) < 90 and (not wire or all(WIRE.search(P[i]["name"]) for i in g)) for i in g]
    return f, J, P, sets, loose, S, small

A = argparse.ArgumentParser(); A.add_argument("dirs", nargs="+", type=Path); A.add_argument("--fix", action="store_true"); A.add_argument("--skip", nargs="*", default=[], help="switches to leave alone"); A.add_argument("--list", action="store_true"); A.add_argument("--gap", type=float, default=2); a = A.parse_args()
short = lambda P, L: ", ".join(f"{n} x{c}" if c > 1 else n for n, c in sorted(((n, c) for n, c in __import__("collections").Counter(re.sub(r"[\d. :()_-]+$", "", P[i]["name"]) for i in L).items()), key=lambda x: -x[1])[:None if a.list else 8])
for d in a.dirs:
    r = check(d, a.gap)
    if not r: continue
    f, J, P, sets, loose, S, small = r; base = loose(set()); out = [f"{d.name}: {len(P)} parts, {len(base)} float with everything on" + (": " + short(P, base) if base else "")]; n = 0
    for k in S:
        if not any(k in s for s in sets): continue
        L = {i: c for i, c in loose({k}).items() if i not in base}
        if L: out.append(f"   {k} off: {len(L)} float: {short(P, L)}")
        if a.fix and k not in a.skip:
            for i in small(L, k): sets[i].add(k); P[i]["show"] = sorted(sets[i], key=list(S).index); n += 1
    if n: f.write_text(json.dumps(J, ensure_ascii=False, separators=(",", ":"))); out.append(f"   fixed: {n}")
    print("\n".join(out), flush=True)
