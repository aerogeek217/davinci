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
X_0, Y_0 = X, Y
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
    lens = None
    def closer(s, k=0, a=(0, 0), b=(0, 0)):  # everything from here on is k times bigger, and what was at a is at b. Nothing in the brackets puts it back
        global X, Y; X, Y = X_0, Y_0; s.lens = None
        if k: s.lens = (k, np.array(a, np.float32), np.array(b, np.float32)); X = (X_0 - b[0]) / k + a[0]; Y = (Y_0 - b[1]) / k + a[1]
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
        q = np.array(pts, np.float32); q = (q - s.lens[1]) * s.lens[0] + s.lens[2] if s.lens else q; q = np.stack([(q[:, 0] + AX) / (2 * AX) * W, (1 - q[:, 1]) / 2 * H], 1); m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.round(q * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); m = m.astype(np.float32) / 255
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

def at(pts, ox=0, oy=0, s=1, sx=None, rot=0):
    q = np.array(pts, np.float32) * [sx or s, s]; c, n = np.cos(np.radians(rot)), np.sin(np.radians(rot)); return np.stack([q[:, 0] * c - q[:, 1] * n + ox, q[:, 0] * n + q[:, 1] * c + oy], 1)
ONE = np.ones((H, W), np.float32)
def river():
    p = Pic('river'); hz = .16; sx, sy = .50, .47
    # the sky's all one light with the sun in it, going from lemon through rose to lilac
    d = np.hypot((X - sx) * .62, (Y - sy) * 1.0); n = noise(1.1, 5, 1); t = d + .10 * (n - .5) + .10 * np.maximum(0, Y - .5)
    sky = ramp(t, (0, 0xfff0b0), (.10, 0xffdc98), (.24, 0xfcc08e), (.42, 0xeeaaa0), (.62, 0xc9a2c4), (.85, 0x9aa0d2), (1.15, 0x7f9ccb), (1.5, 0x7fb0c4))
    ang = np.degrees(np.arctan2(Y - sy, X - sx)) + 90; p.put(ONE, sky, np.where(d < .3, ang, 4 + 10 * (noise(1, 1, 3) - .5)), .85, 1)
    for i, (cy, cx, ln, th, k) in enumerate([(.80, -.5, .8, .05, .5), (.70, .7, .7, .045, .55), (.60, -.2, .55, .035, .6), (.90, .35, .6, .04, .4), (.36, .95, .5, .025, .6), (.40, -.9, .5, .03, .45)]):
        m = np.exp(-((X - cx) / ln) ** 4) * np.exp(-((Y - cy - .05 * np.sin(X * 3 + i) - .06 * (noise(3, 3, 20 + i) - .5)) / th) ** 2) * ss(.25, .6, noise(3, 9, 30 + i)); p.put(np.clip(m * k * 1.5, 0, 1), mix(C(0x9a86c0), C(0xffb58c), np.exp(-d * 2.2)), 5, .6, 1)
    p.glow(np.exp(-(np.hypot(X - sx, Y - sy) / .30) ** 2), 0xffc060, .55); p.put(p.oval(sx, sy, .088, soft=.004), 0xfff6c0, ang, .25, 2)
    # far bank, melting
    far = lambda s, base, amp, f: ss(.012, -.012, Y - (base + amp * noise(f, 1, s, 3)))
    p.put(far(41, hz + .03, .16, 2.2) * ss(hz - .02, hz, Y), mix(C(0xc79ab8), C(0xf6b48e), np.exp(-((X - sx) / .5) ** 2) * .8), 80, .4, 4)
    for i in range(16):  # poplars
        cx = -1.42 + i * .125 + .04 * np.sin(i * 5.1); h = .30 + .16 * np.sin(i * 2.3 + 1) ** 2; h *= 1 - .45 * ss(-.7, .5, cx); k = np.exp(-((cx - sx) / .55) ** 2)
        if cx > .22: continue
        p.put(p.blob(at([(-.5, 0), (-.62, .35), (-.34, .8), (0, 1.05), (.32, .78), (.6, .3), (.45, 0)], cx, hz - .01, h, .075), .006) * .92, mix(C(0x7f7cb4), C(0xe3a39c), k * .9), 90, .35, 4)
    # the bridge
    tp = lambda x: .335 + .030 * np.cos((x + .25) * 1.1); br = ss(-.004, .004, Y - (hz - .03)) * ss(.004, -.004, Y - tp(X)); br *= ss(1.52, 1.48, X)
    for cx, r in ((-1.32, .19), (-.86, .205), (-.38, .215), (.12, .215), (.62, .205), (1.08, .19), (1.5, .17)): br = np.minimum(br, 1 - p.poly(np.concatenate([[(cx - r, hz - .06)], [(cx - np.cos(a) * r, hz + .005 + np.sin(a) * r * .60) for a in np.linspace(0, np.pi, 24)], [(cx + r, hz - .06)]])))
    k = np.exp(-((X - sx) / .42) ** 2); bc = mix(mix(C(0x55529a), C(0x6f62a8), ss(hz, .33, Y)), C(0xc8809a), k * .62); p.put(br, bc, 0, .35, 5); p.put(br * ss(-.026, -.012, Y - tp(X)), mix(C(0x9a8cc6), C(0xffc79a), k * .9), 0, .2, 5)
    for cx in (-1.09, -.62, -.13, .37, .85, 1.29): p.put(p.poly([(cx - .035, hz - .02), (cx + .035, hz - .02), (cx + .022, hz + .12), (cx - .022, hz + .12)]) * .55, 0x443f86, 90, .25, 5)
    # water: the sky again, upside down, chopped up into flat dashes, and darker the nearer it gets
    w = ss(hz + .004, hz - .004, Y); dep = np.clip((hz - Y) / (1 + hz), 0, 1); rip = noise(2.2, 16, 7) - .5; Ym = 2 * hz - Y; dm = np.hypot((X - sx) * .62, (Ym - sy) * (1.0 - .35 * dep)) + rip * (.22 + .5 * dep)
    wat = ramp(dm + .04, (0, 0xffe2a0), (.12, 0xfdc48c), (.30, 0xeca898), (.5, 0xc094b8), (.72, 0x8286c0), (1.0, 0x5c78b6), (1.4, 0x4a6aa6)); wat = mix(wat, ramp(noise(1.6, 13, 9), (.3, 0x35407f), (.55, 0x4a62a4), (.75, 0x4f88a8)), ss(.12, 1.0, dep) * .78); p.put(w, wat, 1.5 * np.sin(X * 4), .45 + .55 * dep, 3)
    for cx, r in ((-1.32, .19), (-.86, .205), (-.38, .215), (.12, .215), (.62, .205), (1.08, .19)):  # the bridge again, broken up
        pass
    e = ss(.0, .15, Ym - hz) * 0; bm = ss(-.01, .01, tp(X) + .05 + rip * .10 - Ym) * w; arch = np.zeros((H, W), np.float32)
    for cx, r in ((-1.32, .19), (-.86, .205), (-.38, .215), (.12, .215), (.62, .205), (1.08, .19), (1.5, .17)): arch = np.maximum(arch, ss(1.06, .94, np.hypot((X + rip * .05 - cx) / r, (Ym - hz) / (r * .66))))
    p.put(bm * (1 - arch) * .72, mix(C(0x5c5aa2), C(0xb87ba0), k * .6), 0, .4, 3)
    for i in range(9):
        cx = -1.42 + i * .19; p.put(np.exp(-((X - cx + rip * .06) / .05) ** 2) * w * ss(.52, .2, Ym - hz) * .35, 0x6a68a8, 0, .4, 3)
    # the road of light
    wd = .055 + .20 * dep; g = np.exp(-((X - sx - .03 * np.sin(Y * 23)) / wd) ** 2); f = noise(3.2, 24, 11, 2); on = ss(.42 + .10 * dep, .50 + .10 * dep, f * (.55 + .6 * g)) * ss(.05, .35, g); p.put(on * w, mix(C(0xffe9a4), C(0xffb468), ss(0, .8, dep)), 0, .42, 7)
    # a willow leaning in from the left
    for i in [(k * 13) % 33 for k in range(33)]:
        x0 = -1.66 + i * .031; y0 = 1.10; ln = (1.16 - .026 * i) * (.70 + .42 * abs(np.sin(i * 3.1))); sw = .045 + .05 * np.sin(i * 1.7); P = [(x0, y0), (x0 + sw * .3, y0 - ln * .4), (x0 + sw * .8, y0 - ln * .75), (x0 + sw * 1.3, y0 - ln)]
        m = p.line(P, .085, .026) * ss(.16, .40, noise(9, 3, 50 + i)); c = mix(C([0x35467c, 0x48608f, 0x2c3a70, 0x54788a][i % 4]), C(0xb48ea6), .45 * ss(14, 33, i)); p.put(m, c, 93 + 6 * np.sin(i), .30, 8); p.put(p.line([(x + .022, y) for x, y in P], .016, .010) * ss(.45, .6, noise(9, 5, 90 + i)), mix(c, C(0xffc8a0), .55), 93, .10, 8)
    # the boat, side on, and her in it
    ox, oy, s = -.20, -.40, 1.0
    hull = [(-.62, .115), (-.50, .045), (-.25, .012), (.05, .005), (.34, .025), (.56, .085), (.68, .150), (.60, -.01), (.44, -.095), (.10, -.125), (-.28, -.118), (-.50, -.06)]
    m = p.blob(at(hull, ox, oy, s)); rf = p.blob(at([(x * .96, -y * .85 - .20) for x, y in hull], ox, oy, s)); br_ = ss(.34, .56, noise(2.5, 26, 61) + .25 * (1 - ss(-.75, -.52, Y))); p.put(np.clip(rf * 1.0, 0, 1) * br_ * .9, 0x28285e, 0, .4, 3)
    p.put(p.blob(at([(-.5, -.12), (0, -.15), (.45, -.11), (.3, -.16), (0, -.18), (-.35, -.17)], ox, oy, s)) * .8, 0x20204f, 0, .3, 3)
    p.put(m, ramp((Y - oy) / .15, (-1, 0x262458), (0, 0x39367c), (1, 0x5a4f9c)), 3, .28, 5 + 4)
    p.put(p.line(at([(-.62, .118), (-.48, .055), (-.22, .022), (.08, .015), (.36, .037), (.57, .097), (.685, .155)], ox, oy, s), .020, .016), mix(C(0xc08cc0), C(0xffc890), ss(-.3, .6, X)), 4, .12, 9)
    p.put(p.line(at([(.10, -.075), (.40, -.045), (.60, .04)], ox, oy, s), .014, .008) * .8, 0xd98a92, 12, .12, 9)
    # her: a pale dress with the light behind it, dark blue jacket, and the red hat
    fx, fy = ox - .06, oy + .02
    p.put(p.blob(at([(-.20, .02), (-.17, .10), (-.08, .17), (.05, .17), (.17, .11), (.26, .03), (.20, -.02), (-.12, -.02)], fx, fy)), ramp((X - fx) / .2, (-1, 0x8f8cc8), (0, 0xc3b3dc), (1, 0xffe0c4)), 25, .2, 13)
    p.put(p.blob(at([(-.085, .12), (-.095, .24), (-.062, .345), (.0, .37), (.06, .345), (.09, .24), (.075, .12)], fx, fy)), ramp((X - fx) / .08, (-1, 0x3a3f8a), (.2, 0x4d55a4), (1, 0xb98cc0)), 82, .14, 13)
    for sg in (-1, 1): p.put(p.line(at([(sg * .070, .325), (sg * .125, .22), (sg * .16, .125), (sg * .10, .10)], fx, fy), .042, .028), 0x434796 if sg < 0 else 0xa07fbe, 70 if sg > 0 else 110, .1, 13)
    p.put(p.oval(fx, fy + .375, .020, .03), 0xd99a90, 90, .05, 13); p.put(p.oval(fx + .002, fy + .432, .046, .058), ramp((X - fx) / .045, (-1, 0xc98a96), (0, 0xeab39c), (1, 0xffdcae)), 90, .06, 13)
    for sg in (-1, 1): p.put(p.oval(fx + sg * .018, fy + .436, .0085, .0065), 0x3b2f66, 0, 0, 13)
    p.put(p.oval(fx + .001, fy + .404, .011, .0045), 0xb8485c, 0, 0, 13); p.put(p.blob(at([(-.052, .43), (-.056, .47), (-.03, .49), (.03, .49), (.056, .47), (.05, .43), (.040, .465), (-.040, .465)], fx, fy)), 0x5a3258, 90, .05, 13)
    p.put(p.blob(at([(-.125, .462), (-.07, .492), (.0, .498), (.07, .496), (.13, .470), (.07, .458), (0, .470), (-.07, .456)], fx, fy)), 0xe23a22, 4, .08, 14); p.put(p.blob(at([(-.062, .482), (-.056, .535), (0, .556), (.055, .538), (.064, .485)], fx, fy)), ramp((X - fx) / .06, (-1, 0xc42a30), (0, 0xee4426), (1, 0xff8a48)), 30, .08, 14)
    # oars, resting
    p.put(p.line(at([(.10, .14), (.45, .02), (.86, -.115)], fx, fy), .016, .012), 0x6a5496, 161, .06, 9); p.put(p.line(at([(.80, -.095), (.97, -.150)], fx, fy), .045, .03), 0x7a5c9a, 161, .1, 9)
    p.put(p.line(at([(-.12, .13), (-.40, .03), (-.74, -.10)], fx, fy), .016, .012), 0x3a3a80, 21, .06, 9); p.put(p.line(at([(-.70, -.085), (-.86, -.145)], fx, fy), .045, .03), 0x3a3a80, 21, .1, 9)
    for cx in (fx + .97, fx - .86):
        for r in (.10, .17): m = np.abs(np.hypot((X - cx) / 1.0, (Y - (fy - .155)) / .22) - r); p.put(ss(.016, .006, m) * .8, 0xffc890 if cx > 0 else 0xa8a4da, 0, .12, 3)
    p.save(); return p

def poppies():
    p = Pic('poppies'); crest = lambda x: -.40 - .15 * (x - .30) ** 2 + .015 * np.sin(x * 5)
    # noon. Blue as it goes, and the clouds all going one way
    sky = ramp(Y + .10 * (noise(.9, 1.4, 71) - .5), (-.35, 0xbfe0e6), (.05, 0x8cc6ea), (.45, 0x4f9ae2), (1.0, 0x2f6ed0)); p.put(ONE, sky, 24 + 14 * (noise(1, 1, 72) - .5), .95, 1)
    u, v = X * .92 + Y * .39, -X * .39 + Y * .92; cl = noise(.95, 2.3, 73, 5, u + .16 * noise(2, 2, 74), v) + .10 * np.exp(-((v - .25) / .28) ** 2) + .07 * ss(.2, -1.2, X) - .30 * np.exp(-(((X - .16) / .55) ** 4 + ((Y - .20) / .62) ** 4)); lit = noise(.95, 2.3, 73, 5, u + .16 * noise(2, 2, 74) - .05, v + .07)
    c = ss(.52, .66, cl); p.put(c, mix(C(0xfffaf0), C(0xa9b7e6), ss(-.02, .10, lit - cl + .02)), 24, .8, 2); p.put(c * ss(.60, .74, cl) * ss(.5, .7, noise(3, 5, 75)), 0xffe6cf, 30, .6, 2)
    # a long way off
    fh = ss(.010, -.010, Y - (-.42 + .05 * noise(2, 1, 76, 3) + .10 * np.exp(-((X + 1.2) / .5) ** 2))); p.put(fh, mix(C(0x7ea6d8), C(0x9cc0c8), ss(-.2, -.45, Y)), 4, .4, 3)
    for i in range(9): cx = -1.45 + i * .075; p.put(p.blob(at([(-.5, 0), (-.5, .7), (0, 1.05), (.5, .7), (.5, 0)], cx, -.46, .09 + .05 * abs(np.sin(i * 2.4)), .06), .004), [0x4a78a8, 0x5b8fa0, 0x5278b4][i % 3], 80, .2, 3)
    # the hill
    g = ss(.008, -.008, Y - crest(X) - .02 * (noise(30, 3, 77, 2) - .5)); dp = np.clip((crest(X) - Y) / .9, 0, 1); pat = noise(1.6, 4.5, 78, 4) + .12 * (noise(9, 12, 79, 2) - .5)
    gr = ramp(pat, (.28, 0x2f7f7c), (.42, 0x4c9d5a), (.55, 0x8fbf4a), (.70, 0xd8d766)); gr = mix(gr, C(0x3a7aa0), ss(.5, 1, dp) * .35); lean = 62 + 16 * (noise(2, 2, 80) - .5); p.put(g, gr, lean, .22 + .30 * dp, 4)
    # her shadow comes down the hill towards you
    p.put(p.blob([(.02, -.40), (.34, -.40), (.44, -.60), (.80, -.94), (.60, -1.1), (.14, -1.0), (.02, -.66)], .05) * g * .62, 0x3a62a0, lean, .35, 4)
    # poppies: a haze of them up there, and down here you could pick one
    for k, (lo, hi, sc, th, seed) in enumerate([(0, .16, 26, .52, 81), (.08, .38, 15, .50, 82), (.28, .75, 9, .50, 83), (.60, 1.2, 6.2, .50, 84)]):
        band = ss(lo - .06, lo + .04, dp) * ss(hi + .10, hi - .04, dp); f = noise(sc, sc * 1.5, seed, 2) + .16 * (noise(1.5, 3.4, 85 + k, 2) - .5) + .05; m = ss(th, th + .05, f) * band * g; hue = noise(sc * .8, sc, seed + 9, 1)
        p.put(m, ramp(hue, (.2, 0xb4183c), (.45, 0xe2261e), (.65, 0xf83c20), (.85, 0xff7a4a)), 20 + 60 * (hue - .5), .16 + .10 * k, 5)
    for i in range(60):  # the nearest ones, one at a time
        t = rng.random(); cx = rng.uniform(-1.5, 1.5); cy = -1 + .38 * t * t; r = .058 * (1 - .45 * t) * rng.uniform(.75, 1.2); 
        p.put(p.line([(cx, cy), (cx - .02, cy - .10), (cx - .05, cy - .25)], .012, .008), 0x2f7a5c, 72, .1, 4)
        p.put(p.blob(at([(-1, .05), (-.7, .65), (0, .75), (.75, .6), (1, 0), (.5, -.5), (-.5, -.5)], cx, cy, r, r * 1.15, 14)), [0xe6281e, 0xfb4a26, 0xcc1c34][i % 3], 15, .22, 5); p.put(p.blob(at([(-.7, .2), (0, .6), (.75, .4), (.1, .15)], cx, cy, r, None, 14)), 0xff8a5c, 25, .1, 5); p.put(p.oval(cx + .1 * r, cy - .05 * r, .26 * r), 0x3c1f58, 0, .02, 5)
    # her. The wind has the dress, and she has the parasol, just
    fx, fy = .20, -.17; p.closer(1.17, (fx, fy), (.14, -.455))
    SK = [(-.075, .40), (-.115, .24), (-.175, .06), (-.215, -.035), (-.05, -.02), (.08, -.045), (.22, -.01), (.37, .03), (.52, .075), (.42, .15), (.27, .235), (.13, .34), (.085, .415)]
    sk = p.blob(at(SK, fx, fy)); fold = .5 + .5 * np.sin(((X - fx) * 1.0 + (Y - fy) * .62) * 38 + 3 * noise(4, 4, 88)); sh = ss(-.18, .34, (X - fx) - .25 * (Y - fy)); p.put(sk, mix(ramp(sh, (0, 0xfff4e2), (.35, 0xe6def2), (.7, 0x9fa6de), (1, 0x7f92d6)), C(0xfffaf0), fold * .35), 58 - 55 * sh, .34, 13)
    for i, (x0, x1, y1) in enumerate([(-.02, -.10, .02), (.02, .06, .0), (.05, .20, .05), (.07, .36, .10)]): p.put(p.line(at([(x0, .38), ((x0 + x1) / 2 - .01, .2), (x1, y1)], fx, fy), .012, .034) * .75, 0x8e97d8, 60 if i > 1 else 100, .2, 13)
    p.put(p.blob(at([(-.08, .40), (-.105, .53), (-.085, .63), (-.03, .665), (.045, .66), (.092, .61), (.095, .50), (.08, .40)], fx, fy)), ramp((X - fx) / .1, (-1, 0xfff2dc), (0, 0xd4d0ee), (1, 0x8f98da)), 85, .2, 13); p.put(p.line(at([(-.082, .405), (0, .392), (.086, .41)], fx, fy), .030, .030), 0xe8402a, 5, .08, 13); p.put(p.line(at([(.07, .40), (.20, .38), (.33, .42), (.47, .37)], fx, fy), .030, .012), 0xf2552e, 0, .1, 13)
    # parasol
    px, py, pr, rot = fx - .15, fy + .955, .46, 15
    can = [(np.cos(a), np.sin(a) * .62) for a in np.linspace(0, np.pi, 26)] + [(1 - 2 * (i / 24) , -.085 * abs(np.sin(i / 24 * np.pi * 6)) + .02) for i in range(25)][:0]; low = [(-1 + 2 * i / 36, -.075 * abs(np.sin(i / 36 * np.pi * 6))) for i in range(37)]
    p.put(p.line(at([(.02, .02), (.03, -.6), (.035, -1.08)], px, py, pr, None, rot * .8), .016), 0x8a5a6a, 100, .06, 7)
    p.put(p.poly(at(can + low, px, py, pr, None, rot)), ramp(((X - px) * -.5 + (Y - py)) / pr + .1 * (noise(5, 5, 90) - .5), (-.5, 0xb6c48c), (-.05, 0xe4dfa2), (.3, 0xfff2c4), (.6, 0xfffbe8)), rot + 90 - np.degrees(np.arctan2(X - px, Y - py + .05)) * .9 - 17, .30, 7)
    for i in range(1, 6): t = -1 + 2 * i / 6; p.put(p.line(at([(t, 0), (t * .82, .36), (t * .30, .60)], px, py, pr, None, rot), .012, .008), [0xc0b878, 0xd8c890][i % 2], rot + 90 - t * 45, .06, 7)
    p.put(p.line(at([(-1 + 2 * i / 36, -.075 * abs(np.sin(i / 36 * np.pi * 6)) + .02) for i in range(37)], px, py, pr, None, rot), .018), 0x7fa08c, rot, .08, 7)
    # arm up, head, hat
    p.put(p.line(at([(-.07, .615), (-.135, .70), (-.075, .79)], fx, fy), .050, .034), ramp((X - fx) / .1, (-1, 0xfff0da), (.2, 0xc8c4ea)), 120, .1, 13); p.put(p.oval(fx - .068, fy + .80, .024), 0xe8a890, 90, .04, 13)
    p.put(p.line(at([(.075, .61), (.125, .50), (.085, .43)], fx, fy), .046, .034), 0x8c96da, 110, .1, 13)
    p.put(p.line(at([(.012, .66), (.018, .72)], fx, fy), .040), 0xd49a98, 90, .05, 13); hx, hy = fx + .022, fy + .775; H_ = lambda pts: at(pts, hx, hy, 1.32)
    p.put(p.blob(H_([(-.040, .02), (-.046, .045), (.0, .062), (.052, .045), (.062, -.01), (.050, -.050), (.040, -.02), (.0, .03)])), 0x6a3a44, 100, .05, 13); p.put(p.oval(hx, hy, .056, .074), ramp((X - hx) / .056, (-1, 0xffd8b0), (.1, 0xf2b8a0), (1, 0xc48aa4)), 90, .06, 13)
    for sx_ in (-.026, .020): p.put(p.oval(hx + sx_, hy + .006, .0110, .0088), 0x33275e, 0, 0, 13)
    p.put(p.oval(hx - .002, hy - .037, .0135, .0044), 0xc24a5c, 0, 0, 13)
    p.put(p.blob(H_([(-.098, .036), (-.045, .058), (.02, .064), (.075, .056), (.125, .030), (.07, .030), (.012, .040), (-.045, .032)])), 0xe23420, 4, .08, 14); p.put(p.blob(H_([(-.050, .052), (-.045, .102), (.008, .120), (.055, .100), (.062, .052)])), ramp((X - fx) / .08, (-1, 0xff8848), (0, 0xf04424), (1, 0xc02a34)), 30, .1, 14)
    p.put(p.line(at([(.10, .845), (.21, .82), (.31, .86), (.43, .82)], fx, fy), .026, .010), 0xf0482a, 2, .08, 14)
    p.closer(); fx, fy = .14, -.455
    # and the grass comes up in front of her feet
    m = ss(.50, .62, noise(34, 5, 95, 2)) * ss(crest(X) - .17, crest(X) - .11, Y) * ss(crest(X) + .06, crest(X) - .02, Y) * np.exp(-((X - fx - .1) / .5) ** 2); p.put(m, 0x5aa050, 72, .1, 4)
    p.save(); return p

# her, standing. Feet at fx, fy, and s tall. lit: which side the light's on (-1 left, 1 right). coat: dark, middle, light
def lady(p, fx, fy, s, coat, lit=-1, tag=13, hat=(0xb8263a, 0xe83a22, 0xff8a4a), skin=(0xb07a9c, 0xe0a090, 0xffd2a6), look=.010, bag=None, skirt=None):
    A = lambda pts: at(pts, fx, fy, s); u = (X - fx) / s * lit; sk = skirt or coat
    p.put(p.blob(A([(-.058, .53), (-.12, .36), (-.165, .16), (-.185, .0), (0, -.018), (.20, -.004), (.255, .12), (.235, .32), (.155, .45), (.07, .54)])), ramp(u + .07 * np.sin((X - fx) / s * 60 + 9 * (Y - fy) / s), (-.22, sk[0]), (.02, sk[1]), (.12, mix(C(sk[1]), C(sk[2]), .30)), (.20, sk[2])), 90 - (X - fx) / s * 90, .24, tag)
    for x0, x1 in ((-.03, -.09), (.0, .0), (.03, .10), (.05, .19)): p.put(p.line(A([(x0, .5), (x0 * .6 + x1 * .4, .27), (x1, .02)]), .010 * s, .022 * s) * .6, coat[0], 88 - x1 * 100, .14, tag)
    p.put(p.blob(A([(-.062, .50), (-.092, .62), (-.108, .72), (-.075, .785), (0, .81), (.075, .785), (.108, .72), (.092, .61), (.066, .50)])), ramp(u, (-.09, coat[0]), (.01, coat[1]), (.07, mix(C(coat[1]), C(coat[2]), .40)), (.10, coat[2])), 86, .16, tag)
    for sg in (-1, 1): p.put(p.line(A([(sg * .085, .765), (sg * .128, .65), (sg * .098, .545), (sg * .02, .515)]), .056 * s, .040 * s), mix(C(coat[1]), C(coat[2]), .7) if sg == lit else coat[0], 90 - sg * 14, .12, tag)
    p.put(p.oval(fx, fy + .515 * s, .052 * s, .034 * s), hexc(0x5a4a86), 10, .1, tag)
    if bag: p.put(p.blob(A([(.10, .36), (.10, .46), (.24, .46), (.25, .36)])), bag, 5, .1, tag); p.put(p.line(A([(.13, .46), (.17, .52), (.21, .46)]), .012 * s), bag, 40, .05, tag)
    p.put(p.line(A([(-.045, .792), (0, .815), (.05, .79)]), .036 * s), coat[2], 0, .08, tag)
    p.put(p.oval(fx + .004 * s, fy + .868 * s, .046 * s, .058 * s), ramp(u, (-.045, skin[0]), (0, skin[1]), (.040, skin[2])), 90, .08, tag)
    p.put(p.blob(A([(-.052, .86), (-.055, .905), (0, .93), (.058, .905), (.056, .85), (.042, .885), (0, .905), (-.040, .89)])), 0x55305c, 90, .06, tag)
    for sg in (-1, 1): p.put(p.oval(fx + (look + sg * .018) * s, fy + .872 * s, .0085 * s, .0065 * s), 0x35275e, 0, 0, tag)
    p.put(p.oval(fx + look * s, fy + .838 * s, .011 * s, .0048 * s), 0xb83c50, 0, 0, tag)
    p.put(p.blob(A([(-.105, .895), (-.05, .922), (.01, .930), (.07, .925), (.115, .902), (.06, .900), (0, .905), (-.05, .893)])), hat[1], 3, .08, tag + 1); p.put(p.line(A([(-.095, .894), (0, .902), (.105, .899)]), .010 * s), hat[0], 2, .05, tag + 1)
    p.put(p.blob(A([(-.050, .915), (-.046, .972), (.005, .992), (.055, .975), (.060, .918)])), ramp(u, (-.05, hat[0]), (0, hat[1]), (.05, hat[2])), 30, .1, tag + 1)
def gent(p, fx, fy, s, c, tag=10, hat=1):  # and other people, who've got their backs to you
    A = lambda pts: at(pts, fx, fy, s); p.put(p.blob(A([(-.10, 0), (-.13, .35), (-.12, .70), (-.05, .81), (.05, .81), (.12, .70), (.13, .35), (.10, 0)])), ramp((X - fx) / s, (-.12, c[1]), (.02, c[0])), 88, .2, tag); p.put(p.oval(fx, fy + .86 * s, .042 * s, .052 * s), c[2] if len(c) > 2 else c[1], 90, .06, tag)
    if hat: p.put(p.poly(A([(-.046, .89), (-.050, 1.0), (.050, 1.0), (.046, .89)])), c[0], 88, .08, tag); p.put(p.line(A([(-.078, .895), (.078, .895)]), .016 * s), c[0], 0, .05, tag)
# a lot of steam. blobs: x, y, how big. The light comes from lx, ly
def steam(p, blobs, lx, ly, lo, md, hi, tag, k=1., seed=0):
    for i, (cx, cy, r) in enumerate(blobs):
        wx = X + .16 * r * (noise(3 / r * .3, None, seed + 7, 2) - .5) * 4, Y + .16 * r * (noise(3 / r * .3, None, seed + 8, 2) - .5) * 4; dx, dy = (wx[0] - cx) / r, (wx[1] - cy) / r; q = np.hypot(dx, dy); m = ss(1.02, .80, q) * k; l = (dx * lx + dy * ly) * .75 + .10
        p.put(m, ramp(l, (-.65, lo), (.0, md), (.55, hi)), np.degrees(np.arctan2(dy, dx)) + 90, .35 + .4 * min(1, r * 2), tag)
def station():
    p = Pic('station'); vx, vy = -.06, -.10; P = lambda x, y, t: (vx + (x - vx) * t, vy + (y - vy) * t)
    p.put(ONE, 0x4a4688, 90, .5, 1); EV, RD, WX = .30, 1.16, 1.75  # eaves, ridge, how wide
    # out of the far end, the town in the sun
    E = .30; out = p.poly([P(-WX, -1.2, E), P(-WX, EV, E), P(0, RD, E), P(WX, EV, E), P(WX, -1.2, E)]); p.put(out, ramp(Y, (-.32, 0xd9b8c0), (-.12, 0xffdba8), (.05, 0xfff0c4), (.26, 0xbfdcec)), 8, .3, 2)
    for i in range(7): cx = -.52 + i * .155; h = .07 + .07 * abs(np.sin(i * 2.7)); p.put(p.poly([(cx, -.32), (cx, -.18 + h), (cx + .06, -.14 + h), (cx + .13, -.18 + h), (cx + .13, -.32)]) * out * .8, [0x9fb0dc, 0xc8b0d0, 0x8fa4d8][i % 3], 90, .12, 2)
    # the roof: dark, with the glass let into it
    for sg in (-1, 1):
        rf = p.poly([P(sg * WX, EV, 1.6), P(0, RD, 1.6), P(0, RD, E), P(sg * WX, EV, E)]); an = (28 if sg > 0 else 152); p.put(rf, ramp(np.hypot(X - vx, Y - vy), (.2, 0x7a78b4), (.6, 0x4a4a8e), (1.2, 0x2f2f6c)), an + 0., .45, 3)
        S = lambda a, t: P(sg * WX * a, RD + (EV - RD) * a, t); T = [1.45, 1.12, .87, .68, .53, .415, .33]
        for i in range(6): a0, a1 = .12, .66; t0, t1 = T[i] * .985, T[i + 1] * 1.03; g = p.poly([S(a0, t0), S(a1, t0), S(a1, t1), S(a0, t1)]); p.put(g, ramp(noise(5, 5, 100 + i) + (.1 if sg < 0 else -.12) , (.25, 0xa8cdea), (.5, 0xe6efe0), (.75, 0xffefb8)), an, .32, 4)
        for i in range(6):
            for j in range(1, 4): a = .12 + .54 * j / 4; p.put(p.line([S(a, T[i]), S(a, T[i + 1])], .012 * T[i], .012 * T[i + 1]) * .8, 0x4c4c92, np.degrees(np.arctan2(S(a, 1)[1] - vy, S(a, 1)[0] - vx)), .1, 3)
        # walls, with a bit of light in the arches
        wl = p.poly([P(sg * WX, EV, 1.6), P(sg * WX, EV, E), P(sg * WX, -1.4, E), P(sg * WX, -1.4, 1.6)]); p.put(wl, ramp(Y + .3 * (noise(3, 3, 112) - .5), (-.7, 0x3a3478), (.0, 0x5a4f98), (.5, 0x3c3a7e)), 90, .45, 5)
        for i in range(5): t0, t1 = T[i] * .93, T[i + 1] * 1.09; q = [P(sg * WX, .10 - .55, t0), P(sg * WX, .10, t0), P(sg * WX, .20, (t0 + t1) / 2), P(sg * WX, .10, t1), P(sg * WX, .10 - .55, t1)]; p.put(p.poly(q) * .9, [0xf0bd86, 0xc79ac0][i % 2] if sg > 0 else 0x8aa8dc, 90, .22, 5)
        for t in T[:6]: p.put(p.line([P(sg * WX * .985, -1.4, t), P(sg * WX * .985, EV, t)], .055 * t), 0x2c2a68, 90, .2, 6)
    for t in T[:6]:  # iron
        w = .034 * t; p.put(p.line([P(-WX, EV, t), P(0, RD, t), P(WX, EV, t)], w, w, 1), 0x2a2a66, np.where(X < vx, 28, 152).astype(np.float32), .18, 6); p.put(p.line([P(-WX, EV + .01, t), P(0, EV + .10, t), P(WX, EV + .01, t)], w * .55), 0x3a3a7e, 0, .1, 6)
        for a in (-.62, -.32, 0, .32, .62): p.put(p.line([P(a * WX, EV + .10 * (1 - abs(a)), t), P(a * WX * .93, RD + (EV - RD) * abs(a) * .93, t)], w * .45), 0x3a3a7e, 88, .08, 6)
    # the ground, and the light on it
    gy = -.36; gd = ss(gy + .01, gy - .01, Y) * ss(0, .02, -(Y - (vy - abs(X - vx) * .0))) ; dp = np.clip((gy - Y) / .64, 0, 1); p.put(gd, mix(C(0xa793b8), C(0x4c4686), dp ** .7), 4, .5, 7)
    for sg, k in ((-1, .9), (1, 1)): p.put(p.poly([P(sg * .62, -1.15, .30), P(sg * .62, -1.15, 1.2), P(sg * 2.6, -1.15, 1.2), P(sg * 2.6, -1.15, .30)]), ramp(noise(2, 7, 118) + .15 * sg, (.3, 0x7a6aa6), (.55, 0xc29a9c), (.72, 0xffcf96)), 5, .42, 8)
    for x in (-.50, -.10, .10 + .08, .50 + .06): p.put(p.line([P(x - .06, -1.15, .32), P(x - .06, -1.15, 1.25)], .006, .030), 0xd6d2f0, np.degrees(np.arctan2(-1.05, x - .06 - vx)), .12, 7)
    # steam, behind her
    steam(p, [(-.52, .02, .20), (-.36, .20, .24), (-.62, .26, .22), (.22, .10, .20), (.42, .24, .24), (-.12, .34, .30), (.18, .42, .28), (-.42, .48, .27), (.48, .50, .24), (.0, .62, .26), (.30, .70, .22), (-.22, .74, .20)], -.55, .84, 0x8f97d4, 0xd8d3ec, 0xfffaea, 12, .97, 120)
    # the engine, coming straight at you
    ex, ey, D, M_, L_ = -.10, -.34, 0x22245c, 0x36467e, 0x7fa4cc
    p.put(p.blob([(ex - .27, ey - .30), (ex - .29, ey + .12), (ex - .22, ey + .25), (ex + .22, ey + .25), (ex + .29, ey + .12), (ex + .27, ey - .30)]), 0x2a2a68, 90, .25, 9); r = np.hypot(X - ex, Y - ey); th = np.degrees(np.arctan2(Y - ey, X - ex))
    p.put(ss(.272, .264, r), ramp(((X - ex) * -.6 + (Y - ey) * .8) / .27, (-1, 0x1f2058), (0, 0x303a78), (.7, 0x5a7fb4), (1, 0xb9d4e6)), th + 90, .26, 9); p.put(ss(.205, .198, r), ramp(((X - ex) * -.6 + (Y - ey) * .8) / .2, (-1, 0x26275f), (.2, 0x35407e), (1, 0x6a86bc)), th + 90, .2, 9); p.put(ss(.012, .006, np.abs(r - .208)), 0x9fc0dc, th + 90, .1, 9)
    p.put(p.oval(ex, ey, .035), 0xe8c070, 0, .06, 9); p.put(p.line([(ex - .12, ey - .02), (ex + .12, ey + .02)], .016), 0xd8b87a, 8, .06, 9)
    p.put(p.poly([(ex - .070, ey + .24), (ex - .060, ey + .46), (ex - .095, ey + .52), (ex + .095, ey + .52), (ex + .060, ey + .46), (ex + .070, ey + .24)]), ramp((X - ex) / .09, (-1, 0x7a9cc8), (-.4, 0x34407c), (1, 0x20215a)), 90, .16, 9); p.put(p.line([(ex - .10, ey + .52), (ex + .10, ey + .52)], .03), 0xc9a468, 0, .08, 9)
    p.put(p.poly([(ex - .42, ey - .30), (ex - .42, ey - .17), (ex + .42, ey - .17), (ex + .42, ey - .30)]), ramp((X - ex) / .42, (-1, 0xff7a3c), (0, 0xe0341e), (1, 0xa82038)), 2, .22, 9); p.put(p.line([(ex - .42, ey - .172), (ex + .42, ey - .172)], .016), 0xffb27a, 0, .06, 9)
    for sg in (-1, 1): p.put(p.oval(ex + sg * .275, ey - .235, .068), 0x2a2c66, 0, .1, 9); p.put(p.oval(ex + sg * .275 - .01, ey - .225, .046), 0x8fb0d4, 60, .08, 9); p.put(p.oval(ex + sg * .20, ey - .105, .050), 0x4a3a5e, 0, .06, 9); p.glow(np.exp(-(np.hypot(X - ex - sg * .20, Y - ey + .105) / .12) ** 2), 0xffb040, .8); p.put(p.oval(ex + sg * .20, ey - .105, .036), 0xfff2b0, 0, .06, 11); p.put(p.blob([(ex + sg * .20 - .10, ey - .48), (ex + sg * .20 - .10, ey - .32), (ex + sg * .20 + .10, ey - .32), (ex + sg * .20 + .10, ey - .48)]), 0x23245a, 90, .16, 9)
    p.put(p.blob([(ex - .33, ey - .46), (ex - .3, ey - .33), (ex + .3, ey - .33), (ex + .33, ey - .46), (0 + ex, ey - .50)]) * .9, 0x2b2a62, 2, .25, 9)
    steam(p, [(ex - .50, -.70, .12), (ex - .62, -.60, .15), (ex - .78, -.68, .13), (ex - .42, -.56, .10), (ex + .46, -.64, .10), (ex + .56, -.56, .11)], -.55, .84, 0x9a96d0, 0xd6cfe8, 0xfff2dc, 12, .92, 140)
    # people waiting for it
    for fx, fy, h, c in ((-1.02, -.70, .50, (0x2c2c6a, 0x5a5a9e, 0xb98aa0)), (-1.24, -.80, .62, (0x34305f, 0x6d5f9c, 0xc89aa0)), (-.86, -.60, .36, (0x3a3a7c, 0x6e6eb0, 0xb98aa8)), (1.22, -.62, .40, (0x3a3678, 0x7468a8, 0xc090a0)), (1.36, -.70, .50, (0x2e2c68, 0x6458a0, 0xc090a0))): p.put(p.oval(fx + .14, fy - .01, .22 * h, .03) * .7, 0x4a407c, 0, .2, 8); gent(p, fx, fy, h, c)
    p.put(p.poly([(.62, -.93), (.86, -.93), (1.35, -1.0), (1.0, -1.0)], .01) * .7, 0x453a7c, 0, .3, 8); lady(p, .74, -.93, .92, (0x2a2d6e, 0x3c4c98, 0x8fa0d8), -1, 13, bag=0xb8763c, look=-.004)
    p.save(); return p
def snow():
    p = Pic('snow'); hz = .02
    sky = ramp(Y + .07 * (noise(1.1, 5, 151) - .5) + .10 * np.abs(X - .3) ** 1.5 * .5, (hz, 0xffb27e), (.12, 0xf9a294), (.26, 0xdb8fae), (.45, 0xa184c4), (.70, 0x5f6cc0), (1.0, 0x32489c)); p.put(ONE, sky, 4, .8, 1)
    for cy, cx, ln, th in ((.33, -.3, 1.1, .028), (.44, .8, .7, .03), (.22, .5, .9, .02), (.55, -.9, .6, .03)): m = np.exp(-((X - cx) / ln) ** 4) * np.exp(-((Y - cy - .04 * np.sin(X * 2.5)) / th) ** 2) * ss(.3, .6, noise(3, 9, int(cy * 100))); p.put(m * .8, ramp(Y, (.2, 0xff9c84), (.55, 0xb08ad0)), 3, .5, 1)
    fr = ss(.01, -.01, Y - (hz + .10 + .07 * noise(9, 2, 153, 3) + .05 * np.sin(X * 2.1))); p.put(fr, ramp(Y + .05 * noise(20, 2, 154), (hz, 0x7a6cb4), (.18, 0x9a78b4)), 88, .26, 3)
    # snow, holding on to the last of the light
    sf = lambda x: hz + .04 - .05 * np.sin(x * 1.3 + .6) ; g = ss(.008, -.008, Y - sf(X)); dp = np.clip((sf(X) - Y) / 1.05, 0, 1); d = noise(.8, 3.0, 155, 4) + .10 * np.sin(X * 2 + Y * 9 + 2 * noise(1, 1, 156)); sn = ramp(d - .25 * dp + .12, (.18, 0x4c5cb4), (.36, 0x7c8bd6), (.5, 0xaab4ea), (.62, 0xd9cdec), (.74, 0xffd4cc)); an = 4 + 24 * (noise(1.2, 2.2, 157) - .5); p.put(g, sn, an, .45 + .45 * dp, 2)
    # the big tree
    def branch(x, y, a, l, w, k):
        if k == 0 or w < .004: return
        b = a + rng.uniform(-.16, .16); x1, y1 = x + np.cos(b) * l, y + np.sin(b) * l; mx, my = (x + x1) / 2 + rng.uniform(-.03, .03) * l, (y + y1) / 2; dg = np.degrees(np.arctan2(y1 - y, x1 - x)); p.put(p.line([(x, y), (mx, my), (x1, y1)], w, w * .66, 8), 0x37327a if w > .012 else 0x4a4292, dg, .12 if w > .03 else .04, 4)
        if w > .008 and abs(np.cos(b)) > .30: nx, ny = -np.sin(b), np.cos(b); sgn = 1 if ny > 0 else -1; o = w * .30 * sgn; p.put(p.line([(x + nx * o, y + ny * o), (mx + nx * o, my + ny * o), (x1 + nx * o, y1 + ny * o)], w * .42, w * .30, 8), 0xe2d4f0, dg, .06, 15)
        n = 3 if k > 4 else 2
        for i in range(n): branch(x1, y1, b + (i - (n - 1) / 2) * rng.uniform(.45, .75) + rng.uniform(-.1, .1), l * rng.uniform(.66, .84), w * rng.uniform(.56, .70), k - 1)
    branch(-1.02, -.20, 1.52, .36, .085, 7); p.put(p.blob([(-1.12, -.24), (-1.06, -.10), (-.97, -.10), (-.90, -.24)]), 0x37327a, 90, .15, 4)
    # the house
    hx, hy = .66, -.16; p.put(p.poly([(hx - .46, hy - .03), (hx - .46, hy + .30), (hx + .52, hy + .30), (hx + .52, hy)]), ramp(X, (hx - .5, 0x5c4a92), (hx + .5, 0x3c3a80)), 88, .28, 5)
    p.put(p.poly([(hx + .10, hy + .6), (hx + .10, hy + .84), (hx + .24, hy + .84), (hx + .24, hy + .6)]), 0x5a4590, 90, .15, 5); p.put(p.line([(hx + .08, hy + .85), (hx + .26, hy + .85)], .035), 0xffd8d4, 0, .08, 6)
    rf = p.blob([(hx - .60, hy + .27), (hx - .50, hy + .40), (hx - .30, hy + .62), (hx - .12, hy + .70), (hx + .30, hy + .70), (hx + .50, hy + .55), (hx + .66, hy + .33), (hx + .60, hy + .26), (hx + .3, hy + .285), (hx, hy + .265), (hx - .3, hy + .285)]); p.put(rf, ramp((Y - hy - .27) / .45 - (X - hx) * .30 + .15 * (noise(3, 5, 160) - .5), (-.1, 0x7f8ada), (.3, 0xb3b4ea), (.7, 0xf2c8d8), (1.0, 0xffdcc8)), 24 - 40 * (X - hx), .40, 6); p.put(p.line([(hx - .58, hy + .275), (hx - .3, hy + .285), (hx, hy + .265), (hx + .3, hy + .285), (hx + .62, hy + .27)], .030), 0x6470c8, 0, .12, 6)
    wx, wy, ww, wh = hx - .16, hy + .125, .125, .105; gl = np.exp(-(np.hypot((X - wx) * .8, Y - wy) / .26) ** 2); p.glow(gl * (1 - rf), 0xff8830, .75)
    # what comes out of the window lies down on the snow
    sp = p.poly([(wx - .13, hy - .05), (wx + .13, hy - .05), (wx + .10, -.62), (wx - .62, -.62)], .02); fade = ss(-.70, -.18, Y); p.put(sp * g * (.35 + .6 * fade) * (.75 + .5 * (noise(4, 14, 162) - .4)), ramp(Y, (-.6, 0xe89a9c), (-.2, 0xffc66a)), an, .4, 7)
    p.put(p.poly([(wx - ww, wy - wh), (wx - ww, wy + wh), (wx + ww, wy + wh), (wx + ww, wy - wh)]), ramp(np.hypot(X - wx + .03, Y - wy), (0, 0xfff6b8), (.08, 0xffd65a), (.16, 0xff9c30)), 90, .16, 8)
    for q in ([(wx, wy - wh), (wx, wy + wh)], [(wx - ww, wy + .025), (wx + ww, wy + .025)]): p.put(p.line(q, .016), 0x8c3f3c, 90 if q[0][0] == q[1][0] else 0, .02, 8)
    p.put(p.line([(wx - ww - .03, wy - wh - .012), (wx + ww + .03, wy - wh - .012)], .035), 0xffe6d0, 0, .08, 6)
    p.put(p.poly([(hx + .24, hy - .02), (hx + .24, hy + .20), (hx + .40, hy + .20), (hx + .40, hy - .01)]), 0x2d2a68, 90, .15, 5)
    steam(p, [(hx + .20, hy + .96, .055), (hx + .25, hy + 1.05, .07), (hx + .34, hy + 1.13, .085)], -.3, -.6, 0x8a80c8, 0xb090c8, 0xf4a8a8, 9, .8, 164)
    p.put(p.blob([(hx - .75, hy - .10), (hx - .5, hy + .03), (hx - .2, hy - .02), (hx + .3, hy + .02), (hx + .9, hy + .06), (hx + .9, hy - .16), (hx, hy - .14)], .01) * (1 - sp * .8), sn, 6, .4, 2)
    # a fence going that way
    for i in range(10): t = i / 9; k = (1 - t) ** 1.4; fx, fy = -1.45 + 1.55 * t, -.62 + .47 * (1 - (1 - t) ** 1.6); h = .05 + .20 * k; p.put(p.line([(fx, fy), (fx + .01, fy + h)], .012 + .028 * k), 0x3a3580, 90, .1, 10); p.put(p.line([(fx - .02 * k - .008, fy + h + .005), (fx + .02 * k + .014, fy + h + .005)], .012 + .026 * k), 0xf6dcea, 0, .06, 2)
    F_ = lambda f: [(-1.45 + 1.55 * t, -.62 + .47 * (1 - (1 - t) ** 1.6) + f * (.05 + .20 * (1 - t) ** 1.4)) for t in np.linspace(0, 1, 9)]
    for f in (.42, .80): p.put(p.line(F_(f), .026, .006), 0x443e88, 14, .1, 10); p.put(p.line([(x, y + .012) for x, y in F_(f)], .012, .004), 0xd9d0f2, 14, .04, 2)
    # she's been walking. You can see how far
    fx, fy = -.22, -.60
    for i in range(9): t = i / 8; q = (1 - t) ** 1.5; cx = fx + .02 + .30 * q + (.045 + .02 * q) * (1 if i % 2 else -1); cy = fy - .02 - .38 * q; p.put(p.oval(cx, cy, .034 + .020 * q, .013 + .012 * q, 14), 0x4454b0, 10, .1, 2); p.put(p.oval(cx - .01, cy + .018 + .01 * q, .034 + .02 * q, .007), 0xf4dcee, 8, .05, 2)
    p.put(p.poly([(fx - .12, fy + .01), (fx + .14, fy + .01), (fx - .20, fy - .22), (fx - .52, fy - .20)], .02) * .6, 0x4c5cb8, 12, .3, 2)
    lady(p, fx, fy, .74, (0x2b2c74, 0x434299, 0x9a78a4), 1, 13, look=.004)
    p.save(); return p
def street():
    p = Pic('street'); vx, vy = -.22, .02; P = lambda x, y, t: (vx + (x - vx) * t, vy + (y - vy) * t)
    d = np.hypot((X - vx) * .8, Y - vy - .10); p.put(ONE, ramp(d + .12 * (noise(1.5, 2, 171) - .5), (0, 0xfff2c4), (.10, 0xffd29a), (.24, 0xf2a896), (.42, 0xb58cbc), (.68, 0x6474bc), (1.1, 0x3a4a94)), 15 * (noise(1, 1, 172) - .5) + 8, .75, 1)
    # houses, both sides, all the way down
    for sg in (-1, 1):
        wx = 1.55 * sg - (.2 if sg > 0 else -.05); T = [1.5, 1.1, .82, .62, .47, .36, .27, .20, .14]; tops = [1.30, 1.18, 1.30, 1.14, 1.26, 1.2, 1.3, 1.2]
        for i in range(8)[::-1]:
            t0, t1, top = T[i], T[i + 1], tops[i] * .98; far_ = 1 - t0 / 1.5; c = mix(C(0x35336f), C(0x9a86b8), far_ ** 1.6); q = p.poly([P(wx, -.62, t0), P(wx, top, t0), P(wx, top, t1), P(wx, -.62, t1)]); p.put(q, mix(c, c * [1.22, 1.1, 1.0][i % 3], noise(6, 2, 173 + i)), 90, .42, 3)
            sl = np.degrees(np.arctan2(top - vy, wx - vx)); p.put(p.line([P(wx * .99, top, t0), P(wx * .99, top, t1)], .03 * t0, .03 * t1), mix(c, C(0xc0a8d0), .5), sl, .12, 3)
            for r in range(5):  # windows. Some of them are at home
                for j in range(3): a = (j + .22) / 3, (j + .72) / 3; ta, tb = [1 / (1 / t0 + (1 / t1 - 1 / t0) * a_) for a_ in a]; y0 = -.02 + r * .245; on = (i * 7 + r * 5 + j * 3 + (2 if sg > 0 else 0)) % 4 == 0; p.put(p.poly([P(wx, y0, ta), P(wx, y0 + .14, ta), P(wx, y0 + .14, tb), P(wx, y0, tb)]) * .85, 0xffc460 if on else mix(c * .72, C(0x5a70b8), .35), 90, .10, 4 if on else 3)
            q = p.poly([P(wx, -.60, t0 * .985), P(wx, -.20, t0 * .985), P(wx, -.20, t1 * 1.03), P(wx, -.60, t1 * 1.03)]); p.put(q * .95, [0xffb648, 0xff9a4c, 0xffd070][i % 3], 90, .24, 4); p.put(p.poly([P(wx * .985, -.20, t0), P(wx * .985, -.13, t0), P(wx * .985, -.13, t1), P(wx * .985, -.20, t1)]), [0xa83a4a, 0x3a5a92, 0x4a7a78][i % 3], sl * .4, .14, 3)
    # the road's so wet it's got the whole street in it, upside down
    gy = vy - .055; w = ss(gy + .004, gy - .004, Y); dp = np.clip((gy - Y) / (1 + gy), 0, 1); base = p.c.copy(); rip = (noise(6, 22, 175, 3) - .5)
    ysrc = np.clip(2 * gy - Y * 1.0 + .0, -1, 1); sx_ = np.clip(((X + rip * (.03 + .10 * dp) + AX) / (2 * AX) * W), 0, W - 1).astype(np.float32); sy_ = np.clip((1 - np.clip(gy + (gy - Y) * .92 + rip * .05, -1, 1)) / 2 * H, 0, H - 1).astype(np.float32)
    ref = cv2.GaussianBlur(cv2.remap(base, sx_, sy_, cv2.INTER_LINEAR), (0, 0), sigmaX=5, sigmaY=26); p.put(w, mix(ref * C(0xf0e8fa), ramp(noise(2, 10, 176), (.3, 0x2f3f88), (.6, 0x6a80c4), (.8, 0xb9c4ea)), .20 + .16 * dp), 90, .55, 2); p.glow(np.exp(-((X - vx + rip * .2) / (.10 + .34 * dp)) ** 2) * w * ss(.40, .62, noise(4, 20, 190)) * (1 - .45 * dp), 0xffa868, .85)
    kb = p.poly([P(.62, -.62, .10), P(.62, -.62, 1.7), P(3.5, -.62, 1.7), P(3.5, -.62, .10)]); p.put(kb * w * .5, ramp(noise(3, 8, 177), (.3, 0x565aa0), (.7, 0xb49cc0)), 4, .4, 2)
    # lamps
    L = [(sg, t) for t in (.17, .25, .38, .58, .95) for sg in (-1, 1)]
    for sg, t in L:
        x, y = P(.86 * sg + (.10 if sg > 0 else 0), .62, t); x0, y0 = P(.86 * sg + (.10 if sg > 0 else 0), -.62, t); p.put(p.line([(x0, y0), (x, y)], .030 * t, .020 * t), 0x2a2a62, 90, .08, 5); r = .075 * t + .010
        p.glow(np.exp(-(np.hypot(X - x, Y - y) / (r * 4.6)) ** 2), 0xffa444, .95); p.put(p.oval(x, y, r), 0xfff2b0, 0, .14, 6); sh = np.exp(-((X - x + rip * .10) / (.030 * t + .026 + .04 * dp)) ** 2) * ss(y0 + .02, y0 - .05, Y) * ss(-1.25 * t - .10, y0 - .1, Y) * ss(.30, .52, noise(5, 30, 180)); p.put(sh * w * .95, 0xffd27a, 0, .32, 7)
    # a cab, some way off
    cx, cy = -.30, -.30; p.put(p.poly([(cx - .10, cy + .02), (cx - .11, cy + .22), (cx - .07, cy + .27), (cx + .07, cy + .27), (cx + .11, cy + .22), (cx + .10, cy + .02)]), 0x2a2a64, 90, .16, 8); p.put(p.blob([(cx - .05, cy - .05), (cx - .055, cy + .10), (cx, cy + .19), (cx + .055, cy + .10), (cx + .05, cy - .05)]), 0x4a3468, 90, .12, 8)
    for sg in (-1, 1): p.put(p.oval(cx + sg * .105, cy + .01, .020, .075), 0x26265c, 90, .08, 8); p.glow(np.exp(-(np.hypot(X - cx - sg * .125, Y - cy - .14) / .05) ** 2), 0xff9a40, .9); p.put(p.oval(cx + sg * .125, cy + .14, .018), 0xffe690, 0, .04, 6)
    p.put(p.line([(cx + .01, cy + .26), (cx + .015, cy + .38)], .055, .03), 0x26265c, 90, .08, 8); p.put(p.line([(cx - .02, cy + .39), (cx + .045, cy + .39)], .022), 0x26265c, 0, .04, 8); p.put(p.blob([(cx - .12, cy - .06), (cx + .12, cy - .06), (cx + .07, cy - .34), (cx - .07, cy - .34)], .01) * ss(.35, .55, noise(4, 24, 181)) * .85, 0x33336f, 90, .3, 2)
    # umbrellas, going home
    def brolly(x, y, r, c, rim, rot=0, tag=9, n=6):
        t_ = np.linspace(0, np.pi, 30); top = [(np.cos(a), np.sin(a) ** .85 * .52) for a in t_]; low = [(-1 + 2 * i / 36, -.055 * abs(np.sin(i / 36 * np.pi * n)) + .0) for i in range(37)]; m = p.poly(at(top + low, x, y, r, None, rot)); a = np.degrees(np.arctan2(Y - y, X - x)); p.put(m, ramp(((X - x) * -.45 + (Y - y) * 1.1) / r, (-.35, c[0]), (.15, c[1]), (.55, c[2])), a, .26, tag)
        for i in range(1, n): t = -1 + 2 * i / n; p.put(p.line(at([(t, 0), (t * .80, .30), (t * .25, .50)], x, y, r, None, rot), .010 * r / .3, .006 * r / .3) * .7, c[0], 90 - t * 40, .05, tag)
        p.put(p.line(at([(np.cos(a) * .985, np.sin(a) ** .85 * .50) for a in np.linspace(.5, 2.4, 14)], x, y, r, None, rot), .022 * r / .3, .012), rim, rot, .08, tag); p.put(p.line(at([(0, .5), (0, .62)], x, y, r, None, rot), .018 * r / .3), c[0], 90, .04, tag)
    DK, BL, GN, PL = (0x24265c, 0x34408a, 0x6a84c8), (0x2a2a6a, 0x46489c, 0x9090d8), (0x24405e, 0x346a86, 0x82b4c0), (0x3c2a62, 0x6a4a90, 0xc090c0)
    for x, t, c, g in ((-.02, .30, PL, (0x3a3a76, 0x5e5a9c)), (.18, .36, DK, (0x2e2e6a, 0x5a5698)), (-.62, .40, GN, (0x33336e, 0x5c5a9c)), (.36, .30, BL, (0x3a3a76, 0x605c9e)), (-.80, .62, DK, (0x2a2a62, 0x565090)), (1.12, .58, PL, (0x2e2c66, 0x5a5094))):
        X0, Y0 = P(x / t * .62 + vx * 0 if False else vx + (x - vx) / t, -.70, t); s_ = .66 * t / .62; gent(p, X0, Y0, s_, g, 10, 0); p.put(p.blob(at([(-.10, 0), (.10, 0), (.06, -.45), (-.06, -.45)], X0, Y0, s_), .01) * ss(.35, .55, noise(4, 26, 182)) * .8, g[0], 90, .25, 2); brolly(X0 + .02 * s_, Y0 + .90 * s_, .34 * s_, c, 0xffd49a, 4 * np.sin(x * 9))
    # and her, under the big one, who isn't going anywhere
    fx, fy, s_ = .46, -.88, 1.06; p.put(p.blob(at([(-.18, 0), (.22, 0), (.14, -.3), (-.12, -.3)], fx, fy, s_), .01) * ss(.35, .55, noise(4, 24, 183)) * .85, 0x2e2e6c, 90, .3, 2); lady(p, fx, fy, s_, (0x27296a, 0x3d4090, 0xc88a8c), -1, 13, look=-.004)
    p.put(p.line([(fx + .115, fy + .56), (fx + .10, fy + 1.12)], .016), 0xc08a60, 91, .04, 9); p.put(p.oval(fx + .112, fy + .60, .028), 0xe0a48c, 0, .04, 13); brolly(fx + .075, fy + 1.03 * s_, .50, (0x1f2860, 0x33529a, 0x86aee0), 0xffe0a8, -5, 9, 8)
    # rain
    for i in range(170): x, y = rng.uniform(-1.6, 1.5), rng.uniform(-1, 1.1); l = rng.uniform(.06, .14); p.put(p.line([(x, y), (x + l * .22, y + l)], .006) * .55, 0xd8d6f4, 78, .0, 12)
    p.save(); return p
def face():
    p = Pic('face'); G = lambda x, y, cx, cy, rx, ry: np.exp(-((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2)
    n1, n2 = noise(1.2, 1.6, 201, 3), noise(1.4, 1.1, 202, 3); p.put(ONE, mix(ramp(X * .55 + .5 + .5 * (n1 - .5), (0, 0xffe2a4), (.25, 0xf6b9a4), (.5, 0xc7a3cc), (.75, 0x8ea6dc), (1.05, 0x7fc0cc)), ramp(n2, (.3, 0x8fb98c), (.7, 0xf4d9a8)), ss(.45, .75, n2) * .35), 60 + 60 * (n1 - .5), 1.0, 1)
    # a head, near enough: an egg, turned a little, with the features pushed out of it and in
    cx, cy, a, b = .03, -.07, .72, .87; tilt, yaw = np.radians(-5), np.radians(13); dx, dy = X - cx, Y - cy; U_ = (dx * np.cos(tilt) + dy * np.sin(tilt)) / a; V_ = (-dx * np.sin(tilt) + dy * np.cos(tilt)) / b
    def egg(U, V):
        w = 1 - .16 * ss(.0, -.75, V) - .15 * ss(-.55, -1.05, V); u = U / w; r2 = np.clip(1 - u * u * .98 - np.abs(V) ** 2.7, 0, 1); z = np.sqrt(r2); hx = u * np.cos(yaw) + z * np.sin(yaw) * .82; return u, z, hx, V
    def height(U, V):
        u, z, x, y = egg(U, V); z = z * .80
        z = z + .10 * G(x, y, 0, .55, .55, .30) + .030 * (G(x, y, .34, .235, .22, .07) + G(x, y, -.34, .235, .22, .07)) - .10 * (G(x, y, .34, .09, .19, .11) + G(x, y, -.34, .09, .19, .11)) + .045 * (G(x, y, .34, .075, .13, .065) + G(x, y, -.34, .075, .13, .065))
        nw = .070 + .045 * ss(.15, -.25, y); z += .22 * np.exp(-(x / nw) ** 2) * ss(.26, -.22, y) * ss(-.36, -.255, y) + .11 * G(x, y, 0, -.24, .085, .07) + .055 * (G(x, y, .10, -.275, .050, .045) + G(x, y, -.10, -.275, .050, .045)) - .03 * (G(x, y, .16, -.26, .035, .06) + G(x, y, -.16, -.26, .035, .06))
        z += .075 * (G(x, y, .43, -.17, .24, .20) + G(x, y, -.43, -.17, .24, .20)) - .025 * G(x, y, 0, -.38, .03, .05) + .055 * G(x, y, 0, -.475, .20, .045) + .070 * G(x, y, 0, -.575, .16, .045) - .034 * G(x, y, 0, -.523, .17, .016) - .045 * G(x, y, 0, -.66, .16, .04) + .085 * G(x, y, 0, -.82, .19, .13) - .012 * (G(x, y, .27, -.51, .06, .07) + G(x, y, -.27, -.51, .06, .07))
        return z
    u, z, x, y = egg(U_, V_); inside = ss(1.0, .975, np.sqrt(u * u * .98 + np.abs(V_) ** 2.7)); h = height(U_, V_); e = .006; nx = -(height(U_ + e, V_) - height(U_ - e, V_)) / (2 * e) / a * .66; ny = -(height(U_, V_ + e) - height(U_, V_ - e)) / (2 * e) / b * .66; nz = np.ones_like(nx); l = np.sqrt(nx * nx + ny * ny + 1); nx, ny, nz = nx / l, ny / l, nz / l
    L_ = np.array([-.62, .34, .70]); L_ = L_ / np.linalg.norm(L_); d = nx * L_[0] + ny * L_[1] + nz * L_[2]
    # hair behind
    hair = lambda pts, soft=.006: p.blob(pts, soft); st_ = noise(26, 3, 205, 3); hc = lambda k: ramp(st_ + k, (.25, 0x3c2358), (.42, 0x6b3350), (.58, 0xa4503c), (.74, 0xe08a48), (.9, 0xffc878))
    hb = hair([(-.74, .60), (-.88, .20), (-.80, -.22), (-.66, -.50), (-.50, -.66), (-.10, -.75), (.40, -.72), (.62, -.55), (.80, -.15), (.90, .25), (.80, .62), (0, .80)]); an = np.where(X < 0, 80 + 20 * np.sin(Y * 4), 100 - 20 * np.sin(Y * 4 + 1)).astype(np.float32); p.put(hb, hc(.10 - .28 * ss(-.5, .7, X)), an, .5, 2)
    # neck, and a white collar
    p.put(p.blob([(-.30, -.55), (-.31, -.85), (-.42, -1.1), (.45, -1.1), (.34, -.85), (.33, -.55)]), ramp((X + .05) / .32 + .25 * ss(-.75, -.95, Y) * -1, (-1, 0xf6bf9c), (-.35, 0xd99a98), (.2, 0xa37fb4), (1, 0x7a6cb4)), 80, .4, 3)
    p.put(p.blob([(-1.1, -1.12), (-.78, -.94), (-.46, -.86), (-.26, -.96), (0, -1.06), (.28, -.98), (.50, -.88), (.80, -.95), (1.1, -1.12)]), ramp(noise(9, 5, 207) - X * .30, (.1, 0x7f8cd4), (.45, 0xc3c6ee), (.8, 0xfffaea)), 30 * np.sign(X) * -1, .5, 4)
    # skin: warm where the light is, violet where it isn't, a bit of green coming back up off the grass
    blush = .55 * (G(x, y, -.45, -.18, .24, .18) + G(x, y, .45, -.18, .22, .18)) + .35 * G(x, y, 0, -.25, .10, .08); t = d + .05 * (noise(6, 6, 208) - .5); sk = ramp(t, (.05, 0x5f55a4), (.28, 0x8c74b6), (.46, 0xc08aa6), (.62, 0xeaa890), (.78, 0xfcc9a0), (.93, 0xffe6bc), (1.0, 0xfff6dc)); sk = mix(sk, C(0xf07f78), np.clip(blush, 0, 1) * .42); sk = mix(sk, C(0x7fb0a8), ss(.45, .95, u) * ss(.05, -.6, V_) * .45)
    # the hat keeps the sun off her forehead
    br = .37 + .06 * x - .10 * x * x + .03 * np.sin(x * 9); sh = ss(br - .07, br + .05, y); sk = mix(sk, mix(sk * C(0x9a8cc8) * 1.05, C(0x9a7fc0), .35), sh * .85)
    dp = np.zeros((H, W), np.float32); rg = np.random.RandomState(4)  # sun coming through the straw, and it always comes through round
    for i in range(90):
        qx, qy, qr = rg.uniform(-.92, .62), rg.uniform(-.22, .56), rg.uniform(.014, .042); dp = np.maximum(dp, ss(qr * 1.25, qr * .55, np.hypot(x - qx, y - qy)) * (.45 + .55 * rg.rand()) * ss(-.12, .12, y + .25 * max(0, qx)))
    sk = mix(sk, C(0xffd2a0), np.clip(dp * inside, 0, 1) * .55)
    sa = np.degrees(np.arctan2(-nx, ny + 1e-3)) ; sa = np.where(np.hypot(nx, ny) < .12, 78, sa).astype(np.float32); p.put(inside, sk, sa, .34, 5)
    ear = None
    def X_(hx, hy): # from the head back on to the page
        z0 = .86; uu = (hx - z0 * np.sin(yaw) * .82) / np.cos(yaw); w = 1 - .16 * ss(.0, -.75, hy) - .15 * ss(-.55, -1.05, hy); q = uu * w * a, hy * b; return cx + q[0] * np.cos(tilt) - q[1] * np.sin(tilt), cy + q[0] * np.sin(tilt) + q[1] * np.cos(tilt)
    PT = lambda pts: [X_(*q) for q in pts]
    print('eyes', [tuple(round(float(v), 3) for v in X_(.350 * sg + .006, .088)) for sg in (-1, 1)], 'mouth', tuple(round(float(v), 3) for v in X_(0, -.53)))
    # nose and mouth, said quickly
    p.put(p.blob(PT([(.02, -.300), (.075, -.325), (.115, -.30), (.09, -.335), (.03, -.34)]), .004) * .9, 0x8a4070, 10, .06, 6); p.put(p.blob(PT([(-.115, -.30), (-.07, -.325), (-.03, -.315), (-.05, -.335), (-.10, -.325)]), .004) * .8, 0xa85070, 170, .06, 6)
    p.put(p.line(PT([(.055, .16), (.085, .0), (.10, -.13), (.135, -.25)]), .030, .05, soft=.016) * .55, 0xa27ab4, 95, .12, 6); p.put(p.line(PT([(-.02, .14), (-.03, -.05), (-.035, -.22)]), .03, .05, soft=.010) * .65, 0xfff2d2, 88, .1, 6)
    up_ = PT([(-.235, -.515), (-.12, -.478), (-.045, -.455), (0, -.468), (.045, -.455), (.12, -.478), (.235, -.512), (.10, -.520), (0, -.528), (-.10, -.522)]); lo_ = PT([(-.215, -.520), (-.10, -.528), (0, -.535), (.10, -.527), (.215, -.518), (.13, -.600), (0, -.632), (-.13, -.603)])
    p.put(p.blob(up_), ramp((X - cx) / .2, (-1, 0xd8525c), (0, 0xb83a56), (1, 0x8c3468)), 12, .12, 7); p.put(p.blob(lo_), ramp((X - cx) / .2 - (Y - X_(0, -.57)[1]) * 6, (-1, 0xff9a88), (0, 0xe4606a), (1, 0xa84478)), 170, .14, 7); p.put(p.line(PT([(-.235, -.508), (-.10, -.522), (0, -.530), (.10, -.521), (.240, -.503)]), .013, .013), 0x5c2358, 0, .04, 7); p.put(p.blob(PT([(-.10, -.555), (-.02, -.552), (.03, -.565), (-.03, -.58), (-.09, -.575)]), .004) * .85, 0xffd8c4, 175, .05, 7); p.put(p.blob(PT([(-.11, -.665), (0, -.655), (.12, -.665), (0, -.69)]), .012) * .55, 0x9a6aa4, 0, .1, 6)
    # her eyes. These matter more than all the rest
    for sg in (-1, 1):
        ex = .350 * sg; E = lambda pts: PT([(ex + q[0] * 1.10 * sg, .085 + q[1] * 1.22) for q in pts]); al = [(-.155, -.030), (-.10, .028), (-.02, .062), (.07, .056), (.140, .018), (.175, -.008), (.10, -.045), (.0, -.062), (-.09, -.052)]
        p.put(p.blob(PT([(ex + q[0] * 1.35 * sg, .095 + q[1] * 1.9) for q in al]), .02) * .50, 0x7a62ac, 10 * sg, .1, 6); m = p.blob(E(al)); p.put(m, ramp((Y - X_(ex, .085)[1]) / .06, (-1, 0xe6e2f4), (.1, 0xc4c0e4), (1, 0x7f78b8)), 0, .04, 8)
        ix, iy = X_(ex - .004 + .010, .088); r = np.hypot(X - ix, (Y - iy)); ir = .078; ic = ramp((iy - Y) / ir + .3 * (noise(30, 30, 209, 1) - .5), (-1, 0x2a3f86), (0, 0x3d7fb0), (.7, 0x86d0c4)); p.put(ss(ir + .003, ir - .003, r) * m, ic, 45, .02, 9); p.put(ss(.012, .004, np.abs(r - ir + .004)) * m, 0x2a2768, 90, 0, 9); p.put(ss(.037, .030, r) * m, 0x1d1546, 0, 0, 9); 
        p.put(p.line(E([(-.165, -.034), (-.10, .034), (-.02, .070), (.07, .064), (.150, .022), (.215, .006)]), .020, .024), 0x34205a, 0, .03, 8); p.put(p.line(E([(.12, .036), (.19, .030), (.245, .050)]), .018, .005), 0x34205a, 30 * sg, 0, 8); p.put(p.line(E([(-.12, -.052), (.0, -.072), (.10, -.054), (.17, -.012)]), .008, .012) * .8, 0x8a5088, 0, .02, 8)
        p.put(p.line(E([(-.13, .062), (-.03, .108), (.08, .102), (.17, .050)]), .012, .008) * .75, 0x7a4a80, 5 * sg, .04, 6); p.put(p.line(E([(-.10, .085), (0, .125), (.09, .118)]), .016, .012, soft=.004) * .55, 0xf4c0b0 if sg < 0 else 0xb898c8, 5 * sg, .05, 6)
        p.put(p.oval(ix - .024, iy + .028, .0145, .0145), 0xfffdf0, 0, 0, 9); p.put(p.oval(ix + .028, iy - .030, .009) * .8, 0xc8f0ea, 0, 0, 9); p.put(p.oval(*X_(ex - .140 * sg, .062), .012, .009), 0xe08a88, 0, 0, 8)
        p.put(p.line(PT([(ex - .185 * sg, .222), (ex - .06 * sg, .282), (ex + .10 * sg, .298), (ex + .275 * sg, .215)]), .050, .012, soft=.003), 0x6b3450 if sg < 0 else 0x4a2a5c, np.where((x - ex) * sg < .07, 15 * sg, -26 * sg).astype(np.float32), .03, 10)
    # hair in front, some of it loose
    wv = lambda x, y, s, k: [(x + s * (.05 * np.sin(j * 1.15 + k) + .012 * j), y - .19 * j) for j in range(9)]
    for pts, w, k in ((wv(-.72, .55, -.6, 0), .17, .14), (wv(-.80, .50, -1.2, 1.2), .15, .04), (wv(-.64, .50, -.5, .5), .085, .26), (wv(.80, .55, .5, .6), .19, -.16), (wv(.72, .52, .5, 1.6), .10, -.04), (wv(.88, .5, 1.0, 0), .15, -.22)): p.put(p.line(pts, w, w * .75), hc(k), 95 if pts[0][0] < 0 else 82, .32, 2)
    for pts, w, k in (([(-.60, -.10), (-.55, -.30), (-.62, -.48), (-.54, -.66), (-.60, -.84), (-.52, -1.0)], .032, .30), ([(.68, -.15), (.62, -.36), (.70, -.55), (.63, -.75), (.69, -.95)], .032, .02)): p.put(p.line(pts, w, w * .6), hc(k), 95 if pts[0][0] < 0 else 82, .22, 2)
    # the red hat
    q = noise(3, 9, 211, 3, X * .97 + Y * .2, Y * .97 - X * .2); hr = lambda t: ramp(t, (.10, 0x7a1f5a), (.32, 0xb4223c), (.52, 0xe4361e), (.72, 0xff6a30), (.92, 0xffb45c))
    brim = [(-1.36, .36), (-1.18, .56), (-.80, .70), (-.3, .80), (.3, .84), (.85, .78), (1.28, .62), (1.50, .36), (1.10, .43), (.60, .485), (.10, .50), (-.40, .47), (-.92, .39)]; crown = [(-.66, .62), (-.70, .90), (-.58, 1.12), (.0, 1.25), (.62, 1.14), (.80, .90), (.78, .64), (.1, .72)]
    p.put(p.blob(brim), hr(q * .9 + .55 * (Y - .62) - .22 * X + .10), 8 + 16 * X, .55, 14); cu = (X - .06) / .74; p.put(p.blob(crown), hr(q * .7 + .30 - .42 * cu - .25 * cu * cu), 80 - 20 * cu, .55, 14)
    p.put(p.line([(-.68, .69), (-.3, .765), (.1, .785), (.5, .765), (.80, .69)], .115, .115, soft=.004), ramp(X + .1 * noise(6, 3, 213), (-.7, 0x8c4a94), (-.1, 0x4a2f7c), (.8, 0x2e2260)), 4, .3, 14); p.put(p.line([(-.62, .725), (-.3, .795), (-.05, .812)], .022, .010), 0xd99ac8, 8, .1, 14)
    un = p.line([(-1.30, .355), (-.88, .370), (-.35, .445), (.10, .475), (.60, .46), (1.08, .405), (1.44, .335)], .080, .080, soft=.004); p.put(un, ramp(X, (-1.1, 0xd0403c), (-.2, 0x8a2460), (.8, 0x5a2468)), 6, .3, 14); p.put(p.line([(-1.32, .395), (-1.02, .425), (-.6, .475), (-.2, .525)], .028, .010), 0xffc070, 12, .16, 14)
    p.save(); return p
# the man who's painting it. There's only a couple of hundred dabs of him, so he's got to be simple
def painter():
    p = Pic('painter'); p.put(ONE, 0xdccfb8, 0, .5, 0); ox, oy = .12, .02; P_ = lambda pts: at(pts, ox, oy); lx = lambda x0, w, *st: ramp((X - ox - x0) / w, *st)
    # easel, and what he's got so far: a bit of blue, a bit of pink, and a red dot
    for a, b_ in (((.30, .42), (.18, -.62)), ((.42, .42), (.60, -.62)), ((.36, .40), (.44, -.56))): p.put(p.line(P_([a, b_]), .030, .034), 0xa8694c, 80, .2, 8)
    p.put(p.poly(P_([(.13, -.10), (.60, -.06), (.62, .36), (.15, .34)])), 0xfff4de, 4, .35, 15); p.put(p.poly(P_([(.16, .13), (.60, .16), (.60, .33), (.17, .31)])), 0x9fb4ea, 4, .3, 15); p.put(p.poly(P_([(.16, -.07), (.58, -.035), (.59, .10), (.17, .07)])), 0xf0a8b0, 4, .3, 15); p.put(p.oval(ox + .40, oy + .12, .042, .042), 0xf03a1c, 0, .1, 9); p.put(p.line(P_([(.10, -.12), (.62, -.08)]), .034), 0xa8694c, 4, .15, 8)
    # trousers and boots
    p.put(p.blob(P_([(-.36, -.10), (-.40, -.60), (-.27, -.60), (-.24, -.25), (-.17, -.60), (-.04, -.60), (-.08, -.08)])), lx(-.22, .16, (-1, 0x4d4486), (0, 0x7a6ab0), (1, 0xc8a0b8)), 88, .3, 2); p.put(p.line(P_([(-.38, -.61), (-.23, -.61)]), .05), 0x3a2f5c, 0, .1, 2); p.put(p.line(P_([(-.15, -.61), (.02, -.61)]), .05), 0x3a2f5c, 0, .1, 2)
    # smock
    p.put(p.blob(P_([(-.30, .34), (-.41, .16), (-.46, -.12), (-.45, -.26), (-.20, -.30), (.01, -.25), (-.01, -.05), (-.05, .18), (-.12, .34)])), lx(-.22, .22, (-1, 0x2e3f9c), (-.2, 0x4d6ad0), (.6, 0x86a8f2), (1, 0xd4dcff)), 84, .4, 3)
    # palette in the near hand
    p.put(p.line(P_([(-.30, .24), (-.36, .04), (-.16, -.04)]), .10, .07), 0x3a52b4, 100, .2, 3); p.put(p.oval(ox - .06, oy - .06, .13, .055), 0xd89a68, 8, .15, 4)
    for x, y, c in ((-.13, -.045, 0xfff2d0), (-.08, -.030, 0xf4402a), (-.02, -.035, 0xf8c840), (.03, -.05, 0x3f64d8), (-.05, -.075, 0x58a878)): p.put(p.oval(ox + x, oy + y, .021, .016), c, 0, .05, 4)
    # head, beard and hat
    p.put(p.oval(ox - .17, oy + .435, .082, .095), lx(-.17, .08, (-1, 0xb0788c), (.2, 0xe8a888), (1, 0xffd4a8)), 90, .15, 5); p.put(p.blob(P_([(-.20, .40), (-.13, .425), (-.075, .40), (-.09, .31), (-.16, .28), (-.22, .34)])), 0xa4583c, 80, .15, 5)
    p.put(p.blob(P_([(-.40, .475), (-.18, .515), (.06, .490), (-.03, .455), (-.18, .450), (-.33, .452)])), lx(-.17, .2, (-1, 0xc88f58), (0, 0xf0c468), (1, 0xffeeb0)), 4, .2, 14); p.put(p.blob(P_([(-.285, .50), (-.265, .60), (-.17, .625), (-.085, .60), (-.07, .50)])), lx(-.17, .1, (-1, 0xc88f58), (0, 0xf4cc78), (1, 0xfff4c0)), 80, .2, 14); p.put(p.line(P_([(-.285, .515), (-.07, .515)]), .030), 0x4a4a9c, 0, .1, 14)
    # painting arm, brush
    p.put(p.line(P_([(-.13, .25), (.02, .13), (.17, .16)]), .105, .065), lx(.0, .2, (-1, 0x5a7ae0), (1, 0xb8ccff)), 170, .2, 1); p.put(p.oval(ox + .195, oy + .165, .034, .03), 0xf0b48c, 0, .1, 1); p.put(p.line(P_([(.15, .20), (.355, .125)]), .016), 0x6a3a4c, 160, .05, 1)
    p.save(); return p
ALL = {k: v for k, v in list(globals().items()) if k in ('river', 'poppies', 'station', 'snow', 'street', 'face', 'painter')}
if __name__ == '__main__':
    for k in sys.argv[1:] or ALL: ALL[k]()
