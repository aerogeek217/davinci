# The six pictures for js/rooms/dabs.js, painted in code from nothing. No photograph and nobody else's painting went in.
#   python3 tools/art/dabs.py [name ...]
# Each one comes out twice: art/dabs/NAME.jpg is what colour everything is, and NAME.png is how it's to be brushed:
# red is which way the stroke goes (0 to 180 degrees), green is how big, blue is which thing it belongs to.
import cv2, numpy as np, sys, os
W, H = 1200, 800                      # painted this big, and saved smaller
AX, AY = 1.5, 1.0
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
X = (xx + .5) / W * 2 * AX - AX       # -1.5 to 1.5, right is right
Y = 1 - (yy + .5) / H * 2             # -1 to 1, up is up
rng = np.random.default_rng(5)
def hexc(h): return np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255], np.float32) / 255
def C(c): return hexc(c) if isinstance(c, int) else np.asarray(c, np.float32)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, k): k = np.asarray(k, np.float32); k = k[..., None] if k.ndim == 2 else k; return a + (b - a) * k
_nz = {}
def noise(sx, sy=None, seed=0, oct=3, x=None, y=None):  # smooth noise, 0 to 1. sx, sy: how many lumps to a unit
    sy = sy or sx; x = X if x is None else x; y = Y if y is None else y; o = np.zeros_like(x); a = 1.; s = 0
    for i in range(oct):
        g = _nz.setdefault((seed, i), np.random.default_rng(seed * 97 + i).random((256, 256)).astype(np.float32))
        u, v = (x * sx * 2 ** i + 40.3 * i + 100), (y * sy * 2 ** i + 17.7 * i + 100); iu, iv = np.floor(u).astype(int), np.floor(v).astype(int); fu, fv = u - iu, v - iv; fu, fv = fu * fu * (3 - 2 * fu), fv * fv * (3 - 2 * fv)
        G = lambda a_, b_: g[b_ & 255, a_ & 255]
        o += a * ((G(iu, iv) * (1 - fu) + G(iu + 1, iv) * fu) * (1 - fv) + (G(iu, iv + 1) * (1 - fu) + G(iu + 1, iv + 1) * fu) * fv); s += a; a *= .5
    return o / s
def ramp(t, *stops):  # stops: (at, colour), ...
    t = np.asarray(t, np.float32); o = np.zeros(t.shape + (3,), np.float32) + C(stops[0][1])
    for (a, ca), (b, cb) in zip(stops, stops[1:]): o = mix(o, C(cb), np.clip((t - a) / (b - a), 0, 1)) if a != b else o
    return o
def spline(pts, n=24, close=False):
    P = np.array(pts, np.float32); m = len(P); o = []
    for i in range(m if close else m - 1):
        p0, p1, p2, p3 = (P[(i + k) % m] if close else P[min(max(i + k, 0), m - 1)] for k in (-1, 0, 1, 2))
        for t in np.linspace(0, 1, n, endpoint=False): o.append(.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    if not close: o.append(P[-1])
    return np.array(o)
class Pic:
    def __init__(s, name, flip=False): s.name = name; s.c = np.zeros((H, W, 3), np.float32); s.a = np.zeros((H, W), np.float32); s.z = np.full((H, W), .5, np.float32); s.t = np.zeros((H, W), np.uint8)
    # lay something down. m: where (0 to 1). ang: which way the brush goes, in degrees, or a field. size: 0 tiny to 1 broad. tag: what it is
    def put(s, m, col=None, ang=None, size=None, tag=None):
        if col is not None: col = C(col); s.c = mix(s.c, col, m)
        h = m > .5
        for f, v in ((s.a, ang), (s.z, size)):
            if v is not None: f[h] = v[h] if isinstance(v, np.ndarray) else v
        if tag is not None: s.t[h] = tag
        return s
    def shade(s, m, col, k=1.): s.c = mix(s.c, s.c * C(col), m * k); return s
    def glow(s, m, col, k=1.): s.c = 1 - (1 - np.clip(s.c, 0, 1)) * (1 - C(col) * (np.asarray(m) * k)[..., None]); return s
    def poly(s, pts, soft=0, close=True):
        q = np.array(pts, np.float32); q = np.stack([(q[:, 0] + AX) / (2 * AX) * W, (1 - q[:, 1]) / 2 * H], 1); m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.round(q * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); m = m.astype(np.float32) / 255
        return cv2.GaussianBlur(m, (0, 0), soft * H / 2) if soft else m
    def blob(s, pts, soft=0, n=14): return s.poly(spline(pts, n, True), soft)
    def line(s, pts, w, w2=None, n=16, soft=0):  # a stroke with a changing width
        P = spline(pts, n); w2 = w if w2 is None else w2; d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-6; nn = np.stack([-d[:, 1], d[:, 0]], 1); k = np.linspace(0, 1, len(P))[:, None]; r = (w + (w2 - w) * k) / 2
        return s.poly(np.concatenate([P + nn * r, (P - nn * r)[::-1]]), soft)
    def oval(s, cx, cy, rx, ry=None, rot=0, soft=0): t = np.linspace(0, 2 * np.pi, 64, endpoint=False); ry = ry or rx; c, n = np.cos(np.radians(rot)), np.sin(np.radians(rot)); x, y = np.cos(t) * rx, np.sin(t) * ry; return s.poly(np.stack([cx + x * c - y * n, cy + x * n + y * c], 1), soft)
    def save(s):
        os.makedirs('art/dabs', exist_ok=True); c = np.clip(s.c, 0, 1); im = cv2.resize((c * 255).astype(np.uint8), (600, 400), interpolation=cv2.INTER_AREA)
        cv2.imwrite(f'art/dabs/{s.name}.jpg', im[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 88])
        m = np.stack([s.t, np.clip(s.z * 255, 0, 255).astype(np.uint8), np.round((s.a % 180) / 180 * 256).astype(np.int32).astype(np.uint8)], 2)[::4, ::4]; cv2.imwrite(f'art/dabs/{s.name}.png', m, [cv2.IMWRITE_PNG_COMPRESSION, 9]); print(s.name, os.path.getsize(f'art/dabs/{s.name}.jpg') // 1024, os.path.getsize(f'art/dabs/{s.name}.png') // 1024, 'KB')

def river():
    p = Pic('river'); hz = .18
    sky = ramp(Y, (hz, 0xf6b98a), (.35, 0xf3c9a6), (.6, 0xb9b5cf), (1, 0x7f8fc0)); p.put(np.ones((H, W)), sky, 8, .8, 1)
    d = np.hypot(X - .45, Y - .5); p.glow(np.exp(-(d / .5) ** 2), 0xffb070, .7); p.put(p.oval(.45, .5, .1), 0xfff0a8, 0, .3, 2)
    w = ss(hz + .005, hz - .005, Y); wat = ramp(Y, (-1, 0x3a4a86), (-.4, 0x6f7fb4), (hz, 0xe0b3a4)); p.put(w, wat, 0, .7, 3)
    path = np.exp(-((X - .45) / (.08 + .25 * (hz - Y))) ** 2) * (noise(5, 26, 2) > .5); p.put(w * path, 0xffc070, 0, .5, 3)
    b = p.poly([(-1.5, .30), (1.5, .30), (1.5, .16), (-1.5, .16)])
    for i in range(6): b = np.minimum(b, 1 - p.oval(-1.3 + i * .55, .1, .2, .14))
    p.put(b, 0x6a6aa6, 0, .3, 4)
    p.put(p.blob([(-.5, -.42), (0, -.5), (.5, -.4), (.35, -.62), (-.35, -.62)]), 0x2c2a62, 5, .3, 5)
    p.put(p.blob([(-.1, -.2), (.02, -.2), (.08, -.5), (-.16, -.5)]), 0x3a2f6e, 90, .2, 5); p.put(p.oval(-.04, -.13, .06), 0xe0402a, 0, .1, 6)
    p.save()
def station():
    p = Pic('station'); p.put(np.ones((H, W)), ramp(Y, (-1, 0x5c5478), (0, 0x9a8fae), (1, 0x4c4a7a)), 90, .6, 1)
    roof = p.poly([(-1.5, .1), (0, .95), (1.5, .1), (1.5, 1), (-1.5, 1)]); ang = np.where(X < 0, 30, 150).astype(np.float32); p.put(roof, 0x3c3a6c, ang, .5, 2)
    for i in range(7):
        t = i / 7; p.put(p.line([(-1.4 + t * 1.3, .22 + t * .72), (-1.1 + t * 1.05, .15 + t * .5)], .07), 0xf4e6b0, 60, .3, 3); p.put(p.line([(1.4 - t * 1.3, .22 + t * .72), (1.1 - t * 1.05, .15 + t * .5)], .07), 0xf4e6b0, 120, .3, 3)
    p.put(p.poly([(-.7, -.1), (0, .4), (.7, -.1), (.7, -.4), (-.7, -.4)]), 0xdfe6ee, 0, .5, 4)
    p.put(p.blob([(-.9, .1), (-.5, .5), (.1, .45), (.3, .7), (.7, .4), (.9, .0), (.3, -.1), (-.4, -.15)], .05), 0xf2f0f4, 40, .7, 5)
    p.put(p.oval(0, -.28, .34, .36), 0x2a2752, 90, .4, 6); p.put(p.oval(0, -.28, .22), 0x4b4a86, 0, .3, 6); p.put(p.poly([(-.45, -.55), (.45, -.55), (.45, -.68), (-.45, -.68)]), 0xc8432c, 0, .3, 6); p.put(p.oval(-.3, -.5, .06), 0xfff0a0, 0, .1, 7); p.put(p.oval(.3, -.5, .06), 0xfff0a0, 0, .1, 7)
    p.save()
ALL = {k: v for k, v in list(globals().items()) if k in ('river', 'poppies', 'station', 'snow', 'street', 'face')}
if __name__ == '__main__':
    for k in sys.argv[1:] or ALL: ALL[k]()
