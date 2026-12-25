# Packs the earth into earth.json. Coastlines, lakes, rivers, towns and time zones: Natural Earth (public domain).
# Night lights and vegetation: NASA (public domain). Country totals: UN World Population Prospects 2024, for 2026.
# python3 pack.py <folder with the downloads> earth.json
import sys, json, csv, base64, struct, numpy as np, cv2
from PIL import Image
SRC, OUT = sys.argv[1], sys.argv[2]
load = lambda f: json.load(open(f'{SRC}/ne/{f}.geojson'))['features']
W, H = 2048, 1024
def rings(g):
    if not g: return
    P = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates'] if g['type'] == 'MultiPolygon' else []
    for p in P: yield p
def raster(polys, w=W, h=H, sub=4):
    m = np.zeros((h * sub, w * sub), np.uint8)
    for p in polys:
        R = [np.round((np.array(r)[:, :2] + [180, 0]) * [1, -1] * [w * sub / 360, h * sub / 180] + [0, h * sub / 2] - .5).astype(np.int32) for r in p if len(r) > 2]
        t = np.zeros_like(m[:1, :1]); cv2.fillPoly(m, R, 255)
    return cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA).astype(float) / 255
# ---- where people are
lat = 90 - (np.arange(H) + .5) * 180 / H; lon = -180 + (np.arange(W) + .5) * 360 / W; area = (np.cos(np.radians(lat)) * (111.32 * 360 / W) * (110.57 * 180 / H))[:, None]
L = np.asarray(Image.open(f'{SRC}/pl/earth_lights_2048.png').convert('L')).astype(float); light = np.clip((L - 42) / 190, 0, 1)
A = np.asarray(Image.open(f'{SRC}/pl/earth_atmos_2048.jpg').convert('RGB').resize((W, H))).astype(float) / 255
A = cv2.GaussianBlur(A, (0, 0), 1.2); r, g, b = A[..., 0], A[..., 1], A[..., 2]; bright = A.mean(-1)
green = np.clip((g - r) * 9 + .35, 0, 1); desert = np.clip((r - g) * 6 - .25, 0, 1) * np.clip((bright - .28) * 5, 0, 1); snow = np.clip((bright - .72) * 6, 0, 1); jungle = np.clip((.21 - bright) * 14, 0, 1) * (np.abs(lat)[:, None] < 14)
urban = raster([p for f in load('ne_10m_urban_areas') for p in rings(f['geometry'])])
near = cv2.GaussianBlur(light + urban, (0, 0), 3)
hab = np.clip(.45 + .55 * green - .95 * desert - snow, .004, 1) * (1 - .85 * jungle) * (1 / (1 + np.exp((np.abs(lat) - 59) / 2.2)))[:, None] 
pop = {}
for q in csv.DictReader(open(f'{SRC}/ne/pop.csv')):
    if q['Year'] == '2026' and q['Code']: pop[q['Code']] = float(q['Population (Projected)'] or q['Population'])
cities = [(f['geometry']['coordinates'], f['properties']) for f in load('ne_10m_populated_places')]
def cell(lo, la): return min(W - 1, max(0, int((lo + 180) / 360 * W))), min(H - 1, max(0, int((90 - la) / 180 * H)))
D = np.zeros((H, W)); claim = np.zeros((H, W), bool); used = 0
done = set()
for f in sorted(load('ne_10m_admin_0_countries'), key=lambda f: -f['properties']['POP_EST']):
    p = f['properties']; code = p['ISO_A3_EH'] if p['ISO_A3_EH'] != '-99' else p['ADM0_A3']; n = p['POP_EST'] if code in done else pop.get(code, p['POP_EST']); done.add(code)
    if code == 'ATA' or n < 1: continue
    m = raster([q for q in rings(f['geometry'])]); m[claim & (m < .5)] = 0
    if m.sum() < 1e-6: continue
    cs = [c for c in cities if c[1].get('ADM0_A3') == p['ADM0_A3']]; tot = sum(max(c[1]['POP_MAX'], 800) for c in cs); C = np.zeros((H, W))
    for (lo, la), q in cs:
        x, y = cell(lo, la); v = max(q['POP_MAX'], 800); s = .55 + .52 * (v / 1e6) ** .36; k = int(s * 4) + 2; k2 = int(k / max(.2, np.cos(np.radians(la)))) + 1
        yy, xx = np.mgrid[max(0, y - k):min(H, y + k + 1), max(0, x - k2):min(W, x + k2 + 1)]; fx, fy = (lo + 180) / 360 * W - .5, (90 - la) / 180 * H - .5
        G = np.exp(-(((xx - fx) * np.cos(np.radians(la))) ** 2 + (yy - fy) ** 2) / (2 * s * s)) * (m[yy, xx] + 1e-9); C[yy, xx] += G / (G.sum() + 1e-12) * v
    share = min(.62, tot / n * .92); rich = light * m; rl = (rich * area).sum() / (m * area).sum()
    R = m * area * (hab ** 1.7 * (.02 + .3 * np.exp(-rl * 60) + np.clip(near * 7, 0, 1)) * (.35 + 2.2 * urban) + (light ** 1.1 * 3.0 + urban * 1.6) * np.clip(.35 + rl * 14, 0, 1.4))
    if R.sum() <= 0: R = m * area
    if C.sum() <= 0: share = 0
    D += n * (1 - share) * R / R.sum() + (n * share * C / C.sum() if share else 0); used += n
print('people placed', used / 1e9)
# rows of cells a quarter of a degree tall and about as wide as they're tall
ROWS = 720; out = []; tot = D.sum(); I = np.zeros((H + 1, W + 1)); I[1:, 1:] = D.cumsum(0).cumsum(1)
def cum(y, x):
    y0 = np.floor(y).astype(int); x0 = np.floor(x).astype(int); y1 = np.minimum(H, y0 + 1); x1 = np.minimum(W, x0 + 1); fy = y - y0; fx = x - x0
    return (I[y0, x0] * (1 - fx) + I[y0, x1] * fx) * (1 - fy) + (I[y1, x0] * (1 - fx) + I[y1, x1] * fx) * fy
big = 0
for j in range(ROWS):
    c = np.cos(np.radians(90 - (j + .5) * 180 / ROWS)); n = max(1, round(1440 * c)); y0, y1 = j * H / ROWS, (j + 1) * H / ROWS; x = np.arange(n + 1) * W / n
    v = cum(np.full(n + 1, y1), x) - cum(np.full(n + 1, y0), x); out.append(np.maximum(0, v[1:] - v[:-1]))
allv = np.concatenate(out); print('cells', len(allv), 'lived in', (allv > 3).sum(), 'most', allv.max())
q = np.where(allv < 3, 0, np.clip(np.round(np.log2(np.maximum(allv, 1)) * 2.6), 1, 126)).astype(int); print('levels', q.max(), 'kept', (2 ** (q[q > 0] / 2.6)).sum() / 1e9)
b_ = bytearray(); i = 0
while i < len(q):
    if q[i]: b_.append(q[i]); i += 1; continue
    k = i
    while k < len(q) and q[k] == 0 and k - i < 127 * 128 - 1: k += 1
    n = k - i; i = k
    if n < 64: b_.append(128 + n)
    else: b_ += bytes([192 + (n >> 8), n & 255])
# ---- the shape of the land, thinned out, as small steps
def thin(P, tol):
    P = np.asarray(P, float)[:, :2]
    if len(P) < 4: return P
    keep = np.zeros(len(P), bool); keep[0] = keep[-1] = True
    closed = np.allclose(P[0], P[-1]); st = [(0, len(P) - 1)]
    if closed: k = int(np.argmax(((P - P[0]) ** 2).sum(1))); keep[k] = True; st = [(0, k), (k, len(P) - 1)]
    while st:
        a, z = st.pop()
        if z - a < 2: continue
        A_, d = P[a], P[z] - P[a]; q_ = P[a + 1:z] - A_; l = np.hypot(*d); e = np.abs(q_[:, 0] * d[1] - q_[:, 1] * d[0]) / l if l > 1e-9 else np.hypot(q_[:, 0], q_[:, 1]); k = int(np.argmax(e))
        if e[k] > tol: k += a + 1; keep[k] = True; st += [(a, k), (k, z)]
    return P[keep]
def pack(lines):
    o = bytearray()
    def vi(n):
        n = n * 2 if n >= 0 else -n * 2 - 1
        while n > 127: o.append(128 | n & 127); n >>= 7
        o.append(n)
    vi(len(lines))
    for w, P in lines:
        Q = np.round(P * 250).astype(int); Q = Q[np.r_[True, (np.diff(Q, axis=0) != 0).any(1)]]; vi(w); vi(len(Q)); p = [0, 0]
        for x, y in Q.tolist(): vi(x - p[0]); vi(y - p[1]); p = [x, y]
    return bytes(o)
size = lambda P: np.ptp(np.array(P)[:, 0]) * np.ptp(np.array(P)[:, 1])
land = [(0, thin(r, .012)) for f in load('ne_50m_land') for p in rings(f['geometry']) for r in p if size(r) > .0004]
lakes = [(0, thin(r, .012)) for f in load('ne_50m_lakes') for p in rings(f['geometry']) for r in p if size(r) > .02]
riv = []
for f in load('ne_50m_rivers_lake_centerlines'):
    g = f['geometry']
    if not g: continue
    for l in [g['coordinates']] if g['type'] == 'LineString' else g['coordinates']:
        if len(l) > 1: riv.append((int(f['properties'].get('scalerank') or 6), thin(l, .012)))
print('points', sum(len(p) for _, p in land), sum(len(p) for _, p in lakes), sum(len(p) for _, p in riv))
tz = {}
for (lo, la), q_ in cities:
    t = q_.get('TIMEZONE')
    if t and q_['POP_MAX'] > tz.get(t, [0, 0, -1])[2]: tz[t] = [round(lo, 2), round(la, 2), q_['POP_MAX']]
e = lambda b: base64.b64encode(b).decode()
json.dump({'people': e(bytes(b_)), 'land': e(pack(land)), 'lakes': e(pack(lakes)), 'rivers': e(pack(riv)), 'zones': {k: v[:2] for k, v in sorted(tz.items())}}, open(OUT, 'w'), separators=(',', ':'))
import os, gzip; print(os.path.getsize(OUT), 'bytes,', len(gzip.compress(open(OUT, 'rb').read())), 'zipped', {k: len(v) for k, v in json.load(open(OUT)).items()})
