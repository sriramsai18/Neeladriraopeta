#!/usr/bin/env python3
"""Turn the reference aerial into src/data/village.json.

Roads, water and groves are hand-traced polylines in image pixels. Houses and
trees are found in the picture: rectangles are packed over roof-like pixels,
trees are scattered over dark canopy pixels.

  pip install opencv-python-headless numpy
  python tools/trace_blueprint.py tools/reference/neeladriraopeta.jpg --debug trace.png
"""
import argparse, json, math, random
from pathlib import Path
import cv2, numpy as np

ROOT = Path(__file__).resolve().parents[1]
site = json.loads((ROOT / "src/config/site.json").read_text())
ap = argparse.ArgumentParser(); ap.add_argument("image"); ap.add_argument("--debug"); A = ap.parse_args()
img = cv2.imread(A.image); H, W = img.shape[:2]
S = W / 1389                                   # traces were drawn on a 1389 px wide image
if S != 1: img = cv2.resize(img, (1389, 960), interpolation=cv2.INTER_AREA); H, W = 960, 1389
MPP = site["blueprint"]["heightMeters"] / H
o, c = site["origin"], site["blueprint"]["center"]
cx = (c["lon"] - o["lon"]) * 111320 * math.cos(math.radians(o["lat"])); cz = -(c["lat"] - o["lat"]) * 110574
def w(p): return [round((p[0] - W / 2) * MPP + cx, 1), round((p[1] - H / 2) * MPP + cz, 1)]

ROADS = [  # name, width in metres, surface, points
 ["New Colony Road", 6, "earth", [(890,100),(910,150),(920,190),(917,280),(945,325),(947,400),(945,480),(955,570),(935,615),(920,660)]],
 ["Colony lane", 4, "lane", [(919,282),(905,345),(902,480),(903,585)]],
 ["Temple Lane", 5, "lane", [(793.3,327.2),(793.3,349.7),(793.8,358.0),(794.9,393.6),(794.9,412.8),(797.1,434.8),(800.4,456.7),(802.6,478.6),(803.7,522.5),(804.3,582.9),(807.0,643.2),(805.9,676.1),(805.3,720.0),(806.8,746.3)]],
 ["Canal path", 3.4, "earth", [(793.3,327.2),(772.4,322.9),(773.5,297.6),(775.2,275.7),(778.5,257.0),(779.0,227.4)]],
 ["House lane", 3, "earth", [(793.3,349.6),(815.2,350.3)]],
 ["Canal track", 5, "earth", [(1389,112),(1175,127),(1070,142),(920,172),(810,215),(690,262),(645,295),(555,370),(485,425),(430,465),(390,505),(250,615),(185,670),(0,790)]],
 ["Quarry road", 7, "red", [(100,0),(165,95),(207,120),(270,205),(295,280),(345,370),(355,435),(390,480),(440,520),(465,555),(480,620),(550,680),(600,745),(684,843)]],
 ["Rangampeta Road", 6, "lane", [(684,843),(698,880),(740,960)]],
 ["West street", 4, "earth", [(583,8),(597,60),(605,200),(622,245),(645,295),(650,370),(672,430),(690,500),(690,585)]],
 ["Sivalayam Road", 5, "earth", [(1182,0),(1175,90),(1177,135),(1190,240),(1197,350),(1200,480),(1205,630)]],
 ["Street 1", 4, "lane", [(922,215),(1040,200),(1186,182)]],
 ["Street 2", 4, "lane", [(919,257),(1060,240),(1190,222)]],
 ["Street 3", 4, "lane", [(937,312),(1060,292),(1192,275)]],
 ["Street 4", 4, "lane", [(945,335),(1090,322),(1196,312)]],
 ["Street 5", 4, "lane", [(946,387),(1197,382)]],
 ["Street 6", 4, "lane", [(475,575),(560,580),(690,585),(807,585),(955,584),(1204,586)]],
 ["Street 7", 4, "lane", [(1090,322),(1090,584)]],
 ["Street 8", 3, "lane", [(992,336),(992,484),(996,584)]],
 ["Street 9", 3, "lane", [(757,585),(757,790)]],
 ["Street 10", 3, "lane", [(675.9,390.9),(735.1,388.1),(794.9,393.6),(819.6,393.4),(849.9,393.4),(900.8,394.2)]],
 ["Street 11", 3, "lane", [(826,296),(911,314)]],
 ["Clearing road", 4, "earth", [(485,425),(560,418),(668,415)]],
 ["Colony cross road", 4, "lane", [(1080,0),(1260,18),(1335,27),(1389,0)]],
 ["Field road", 4, "earth", [(955,0),(935,50),(890,100),(868,100),(780,155),(690,207),(630,235)]],
 ["North bank track", 5, "earth", [(0,277),(207,120),(250,95),(360,10)]],
 ["South bank track", 7, "earth", [(0,415),(130,325),(270,218),(340,180),(440,95),(560,10)]],
 ["South lane A", 3, "lane", [(955,682),(975,762)]],
 ["South lane B", 3, "lane", [(1080,658),(1082,812)]],
 ["South lane C", 3, "lane", [(870,712),(925,800),(930,910)]],
 ["South channel path", 3, "earth", [(870,960),(1040,850),(1150,785),(1315,735),(1389,740)]],
 ["East lane", 4, "earth", [(1186,228),(1260,232),(1315,230),(1389,192)]],
 ["East plots lane", 4, "earth", [(1307,231),(1308,400)]],
]
# Added after the houses were traced. Houses and trees in the way are dropped; every other one stays exactly where it was.
LATER_ROADS = [["Canal bridge road", 6, "paved", [(793.3,333.8),(793.3,326.1),(774.1,322.3),(773.0,297.6),(775.2,275.7),(778.5,257.0),(779.0,237.3),(786.7,224.7),(809.7,215.9),(851.4,199.4),(889.8,184.1),(906.3,179.1),(914.5,169.3),(910.2,150.6)]],
 ["Celebration road", 6, "paved", [(778.6,252.6),(776.8,238.4),(765.9,232.9),(741.7,241.1),(690.2,260.3),(662.7,277.9),(648.5,289.4),(640.3,285.0),(633.5,270.0),(624.3,250.0),(627.1,242.2),(638.6,240.8)]],
 ["Sivalayam straight road", 6, "paved", [(1204.6,622),(1200,480),(1197,350),(1190,240),(1177.5,138),(1177.2,130)]],
 ["Sivalayam approach", 6, "paved", [(1179.6,153.9),(1172.5,153.9)]]]
GROUNDS = {"festival": [(622.1,235.1),(632.0,246.6),(662.7,241.7),(686.9,230.7),(719.8,215.3),(743.9,195.6),(739.5,158.3),(713.2,128.7),(671.5,122.1),(636.4,127.6),(617.7,169.3),(613.4,208.8)], "sivalayam": [(1133.4,136.9),(1173.5,134.1),(1177.7,172.5),(1133.4,172.5)]}   # swept open ground
PLOTS = [[(814.1,330.5),(832.8,330.5),(832.8,347.9),(814.1,347.9)]]   # open ground beside the family house, on its left
HIGHWAY = [(520,970),(590,920),(690,850),(750,805),(815,752),(875,702),(930,674),(990,660),(1070,648),(1190,634),(1389,614)]
PUSHKAR = [(1389,94),(1290,98),(1175,108),(1085,118),(1000,133),(915,160),(810,200),(690,250),(615,283),(560,322),(500,368),(430,430),(350,508),(225,628),(120,695),(0,772)]
POLAVARAM = [(-10,358),(235,165),(490,-5)]
POND = [(405,565),(415,585),(440,605),(448,640),(452,695),(438,740),(405,750),(392,722),(388,760),(402,800),(425,825),(445,860),(455,925),(400,925),(355,900),(330,893),(350,870),(300,855),(285,880),(258,858),(258,780),(275,720),(268,660),(290,640),(300,605),(345,580)]
TANK_NE = [(1205,195),(1220,170),(1260,165),(1285,140),(1330,145),(1389,150),(1389,185),(1330,205),(1270,215),(1215,210)]
GROVES = [  # oil-palm / coconut blocks
 [(0,0),(92,0),(150,90),(135,120),(75,190),(60,140),(0,125)], [(115,0),(320,0),(315,30),(230,95),(180,95)],
 [(350,300),(485,285),(485,350),(440,400),(395,425),(358,425)], [(1200,240),(1245,232),(1275,265),(1272,480),(1200,480)],
 [(1315,350),(1389,320),(1389,560),(1340,600),(1335,480),(1318,460)], [(1215,960),(1230,925),(1300,922),(1389,935),(1389,960)]]
FIELDS = [  # polygon, crop
 [[(0,130),(70,145),(75,190),(0,250)],"paddy"], [[(345,400),(350,430),(350,480),(180,580),(60,680),(0,730),(0,590),(120,520),(190,475)],"paddy"],
 [[(0,800),(185,690),(230,765),(235,800),(205,865),(170,855),(0,850)],"paddy"], [[(130,865),(210,870),(330,935),(400,945),(400,960),(100,960)],"paddy"],
 [[(560,960),(600,925),(690,870),(735,960)],"paddy"], [[(1055,880),(1150,790),(1210,815),(1320,820),(1315,920),(1215,930),(1150,960),(1105,960)],"paddy"],
 [[(1300,655),(1355,650),(1355,700),(1300,712)],"paddy"], [[(1255,650),(1298,645),(1298,720),(1252,712)],"stubble"],
 [[(920,960),(980,925),(1050,900),(1085,930),(1100,960)],"wet"], [[(1270,400),(1310,400),(1318,460),(1272,460)],"paddy"]]
BARE = [  # open ground
 [(790,10),(905,8),(930,40),(900,85),(868,98),(790,150),(783,100)], [(530,368),(585,370),(590,412),(530,422),(520,395)],
 [(300,225),(340,190),(400,175),(435,205),(420,230),(330,260),(305,265)], [(480,680),(560,690),(640,800),(590,880),(520,800),(495,745)]]
SETTLED = [
 [(545,428),(660,422),(650,310),(700,268),(780,238),(800,300),(905,335),(922,185),(1060,152),(1172,138),(1190,240),(1200,480),(1206,618),(1070,630),(930,652),(870,685),(750,785),(688,828),(610,735),(500,620),(478,560),(482,470)],
 [(935,85),(955,10),(1080,0),(1389,0),(1335,27),(1265,60),(1170,82),(1060,80)],
 [(712,872),(760,828),(830,772),(890,720),(945,690),(965,760),(950,840),(930,910),(870,945),(752,955)],
 [(1055,668),(1245,648),(1240,715),(1160,768),(1090,805),(1050,745)], [(1258,235),(1304,235),(1300,395),(1280,395)]]
def poly(ps, m=None, v=255):
    m = np.zeros((H, W), np.uint8) if m is None else m
    cv2.fillPoly(m, [np.array(ps, np.int32)], v); return m
def line(m, ps, width_m): cv2.polylines(m, [np.array(ps, np.int32)], False, 255, max(1, round(width_m / MPP)))
rng = random.Random(14); hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV); lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.float32)
blocked = np.zeros((H, W), np.uint8)
for r in ROADS: line(blocked, r[3], r[1] + 1.2)
line(blocked, HIGHWAY, 34); line(blocked, PUSHKAR, 24); line(blocked, POLAVARAM, 90); poly(POND, blocked); poly(TANK_NE, blocked)
hblock = blocked.copy()
settled = np.zeros((H, W), np.uint8)
for p in SETTLED: poly(p, settled)

# Roof-likeness: bright or red/blue, and not canopy green
L, a, b = lab[..., 0], lab[..., 1] - 128, lab[..., 2] - 128
roof = np.clip((L - 78) / 60, 0, 1) + np.clip((a - 3) / 12, 0, .6); roof[(a < -3) & (L < 110)] = 0
roof = cv2.GaussianBlur(roof.astype(np.float32), (0, 0), 1.0)

segs = [(p, q, r[1]) for r in ROADS for p, q in zip(r[3], r[3][1:])] + [(p, q, 24) for p, q in zip(HIGHWAY, HIGHWAY[1:])]
def nearest(x, y):
    best = (1e9, 0, 0, 0)
    for (x1, y1), (x2, y2), _ in segs:
        dx, dy = x2 - x1, y2 - y1; t = max(0, min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)))
        px, py = x1 + t * dx, y1 + t * dy; d = math.hypot(x - px, y - py)
        if d < best[0]: best = (d, px - x, py - y, math.atan2(dy, dx))
    return best
cand = []
ys, xs = np.where((settled > 0) & (hblock == 0))
pts = [(x, y) for x, y in zip(xs, ys) if (x + y) % 3 == 0]; rng.shuffle(pts)
for x, y in pts[:26000]:
    d, dx, dy, ang = nearest(x, y)
    wm, dm = rng.uniform(6.5, 11), rng.uniform(7, 12.5)
    # face the street: local -z... rotation such that the front (+z) points to the nearest road
    front = math.atan2(dx, dy); snap = -ang; k = round((front - snap) / (math.pi / 2)); rot = snap + k * math.pi / 2
    ca, sa = math.cos(rot), math.sin(rot); hw, hd = wm / 2 / MPP, dm / 2 / MPP
    box = np.array([(x + u * hw * ca + v * hd * sa, y - u * hw * sa + v * hd * ca) for u, v in ((-1,-1),(1,-1),(1,1),(-1,1))])
    x0, y0 = np.floor(box.min(0)).astype(int); x1, y1 = np.ceil(box.max(0)).astype(int)
    if x0 < 2 or y0 < 2 or x1 > W - 3 or y1 > H - 3: continue
    m = np.zeros((y1 - y0 + 1, x1 - x0 + 1), np.uint8); cv2.fillPoly(m, [np.round(box - (x0, y0)).astype(np.int32)], 1); m = m > 0
    if (hblock[y0:y1+1, x0:x1+1][m] > 0).any() or (settled[y0:y1+1, x0:x1+1][m] == 0).mean() > .15: continue
    s = roof[y0:y1+1, x0:x1+1][m]
    cand.append((float(s.mean() - .5 * s.std()) + .004 * wm * dm / 10, x, y, wm, dm, rot, box))
cand.sort(key=lambda t: -t[0]); taken = np.zeros((H, W), np.uint8); houses = []
for s, x, y, wm, dm, rot, box in cand:
    if s < .34: break
    m = np.zeros((H, W), np.uint8); r = cv2.boundingRect(box.astype(np.float32)); sl = np.s_[max(0,r[1]-1):r[1]+r[3]+1, max(0,r[0]-1):r[0]+r[2]+1]
    cv2.fillPoly(m, [np.round(box).astype(np.int32)], 1); sub = m[sl] > 0
    if taken[sl][sub].mean() > .03: continue
    taken[sl][sub] = 1
    A_, B_, L_ = float(np.median(a[sl][sub])), float(np.median(b[sl][sub])), float(np.median(L[sl][sub]))
    t = 1 if A_ > 2.4 or (A_ > 1.2 and L_ < 108) else 2 if (B_ < -5 and L_ > 95) else 0   # 1 tile, 2 metal sheet, 0 concrete
    col = np.median(img[sl][sub], 0)[::-1].astype(int).tolist()
    if min(col[0], col[2]) > col[1] + 22: t, col = 0, [185, 178, 166]      # the map's own purple marker, not a roof
    X = w((x, y)); storeys = 2 if t == 0 and rng.random() < .3 else 1
    houses.append([X[0], X[1], round(wm - .8, 1), round(dm - .8, 1), round(rot, 2), t, storeys, "%02x%02x%02x" % tuple(col)])

trees = []; occ = cv2.dilate(taken, np.ones((3, 3), np.uint8)) | (blocked > 0)
grove = np.zeros((H, W), np.uint8)
for g in GROVES: poly(g, grove)
fieldm = np.zeros((H, W), np.uint8)
for f, _ in FIELDS: poly(f, fieldm)
barem = np.zeros((H, W), np.uint8)
for f in BARE: poly(f, barem)
free = lambda x, y: 0 <= x < W and 0 <= y < H and not occ[int(y), int(x)]
step = 8.6 / MPP
for i in range(int(W / step) + 1):                       # groves are planted on a triangular grid
    for j in range(int(H / step / .866) + 1):
        x, y = (i + (j % 2) / 2) * step + rng.uniform(-1, 1), j * step * .866 + rng.uniform(-1, 1)
        if free(x, y) and grove[int(y), int(x)]: trees.append([*w((x, y)), 0, round(rng.uniform(.8, 1.15), 2)])
dark = (L < 84) & (fieldm == 0) & (grove == 0) & (barem == 0) & (occ == 0)
ys, xs = np.where(dark); idx = list(range(len(xs))); rng.shuffle(idx); grid = {}
for i in idx:
    x, y = float(xs[i]), float(ys[i]); inside = settled[int(y), int(x)] > 0; gap = 8.5 if inside else 13.5
    k = (int(x // gap), int(y // gap), inside)
    if any((k[0] + p, k[1] + q, inside) in grid and math.dist(grid[(k[0] + p, k[1] + q, inside)], (x, y)) < gap for p in (-1,0,1) for q in (-1,0,1)): continue
    grid[k] = (x, y); kind = 0 if inside and rng.random() < .35 else 2 if (not inside and rng.random() < .35) else 1
    trees.append([*w((x, y)), kind, round(rng.uniform(.7, 1.25), 2)])

later = np.zeros((H, W), np.uint8)
for r in LATER_ROADS: line(later, r[3], r[1] + 1.5)
for p in PLOTS + list(GROUNDS.values()): poly(p, later)
def pixel(h): return (h[0] - cx) / MPP + W / 2, (h[1] - cz) / MPP + H / 2
def in_the_way(h):
    x, y = pixel(h); ca, sa = math.cos(h[4]), math.sin(h[4]); hw, hd = h[2] / 2 / MPP, h[3] / 2 / MPP; m = np.zeros((H, W), np.uint8)
    cv2.fillPoly(m, [np.round([(x + u * hw * ca + v * hd * sa, y - u * hw * sa + v * hd * ca) for u, v in ((-1,-1),(1,-1),(1,1),(-1,1))]).astype(np.int32)], 1)
    return (later[m > 0] > 0).any()
houses = [h for h in houses if not in_the_way(h)]
canopy = cv2.dilate(later, np.ones((5, 5), np.uint8))
trees = [t for t in trees if not canopy[min(H - 1, max(0, int(pixel(t)[1]))), min(W - 1, max(0, int(pixel(t)[0])))]]

P = lambda ps: [w(p) for p in ps]
out = {"generatedBy": "tools/trace_blueprint.py", "units": "metres; x east, z south, from site.json origin",
  "highway": {"width": 23, "points": P(HIGHWAY)},
  "canals": [{"id": "pushkar", "name": "Pushkar Lift Canal", "width": 13, "points": P(PUSHKAR)}, {"id": "polavaram", "name": "Polavaram Left Main Canal", "width": 70, "points": P(POLAVARAM)}],
  "ponds": [P(POND), P(TANK_NE)], "roads": [{"name": r[0], "width": r[1], "surface": r[2], "points": P(r[3])} for r in ROADS + LATER_ROADS], "plots": [P(p) for p in PLOTS], "grounds": {k: P(p) for k, p in GROUNDS.items()},
  "fields": [{"crop": c_, "points": P(f)} for f, c_ in FIELDS], "bare": [P(f) for f in BARE], "groves": [P(g) for g in GROVES], "settled": [P(g) for g in SETTLED],
  "houseColumns": ["x", "z", "width", "depth", "rotation", "roof(0 concrete,1 tile,2 sheet)", "storeys", "roofColour"], "houses": houses,
  "treeColumns": ["x", "z", "kind(0 palm,1 broadleaf,2 scrub)", "scale"], "trees": trees}
(ROOT / "src/data/village.json").write_text(json.dumps(out, separators=(",", ":")))
print("houses", len(houses), {t: sum(h[5] == t for h in houses) for t in (0, 1, 2)}, "trees", {k: sum(t[2] == k for t in trees) for k in (0, 1, 2)})
if A.debug:
    d = cv2.resize(img, None, fx=2, fy=2); inv = lambda p: ((p[0] - cx) / MPP + W / 2, (p[1] - cz) / MPP + H / 2); T = lambda ps: [np.array([(x * 2, y * 2) for x, y in ps], np.int32)]
    for r in ROADS: cv2.polylines(d, T(r[3]), False, (0, 220, 255), 2)
    cv2.polylines(d, T(HIGHWAY), False, (0, 0, 255), 3); cv2.polylines(d, T(PUSHKAR), False, (255, 200, 0), 3); cv2.polylines(d, T(POLAVARAM), False, (255, 200, 0), 3)
    for p in [POND, TANK_NE]: cv2.polylines(d, T(p), True, (255, 255, 0), 2)
    for g in GROVES: cv2.polylines(d, T(g), True, (0, 255, 0), 2)
    for g, _ in FIELDS: cv2.polylines(d, T(g), True, (120, 255, 120), 1)
    for g in BARE: cv2.polylines(d, T(g), True, (255, 0, 255), 2)
    for h in houses:
        x, y = inv(h); ca, sa = math.cos(h[4]), math.sin(h[4]); hw, hd = h[2] / 2 / MPP, h[3] / 2 / MPP
        cv2.polylines(d, T([(x + u * hw * ca + v * hd * sa, y - u * hw * sa + v * hd * ca) for u, v in ((-1,-1),(1,-1),(1,1),(-1,1))]), True, [(255,255,255),(80,80,255),(255,160,60)][h[5]], 1)
    cv2.imwrite(A.debug, d)
