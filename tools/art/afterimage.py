# What somebody would see after staring at some pictures and then looking at another.
# Each of the three kinds of cone in the eye tires in proportion to the light it's been getting, and gets over it slowly,
# so whatever was blue comes back orange. That's all this does.
#   python3 tools/art/afterimage.py out.png DELAY first.jpg:SECONDS second.jpg:SECONDS last.jpg
# DELAY is how long after the last picture appears. The answer can be brighter than the screen can go, which is the point.
import sys, numpy as np, cv2
M = np.array([[.31399022, .63951294, .04649755], [.15537241, .75789446, .08670142], [.01775239, .10944209, .87256922]]); Mi = np.linalg.inv(M); TAU, DEEP = 6.5, .47
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
enc = lambda c: (lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055))(np.clip(c, 0, 1))
def drift(L, s): # the eye is never quite still, and it sees less and less towards the edges
    h, w = L.shape[:2]; a, b, c = (cv2.GaussianBlur(L, (0, 0), s * k + .4) for k in (.014, .035, .08)); y, x = np.mgrid[:h, :w]; r = np.hypot(x - w / 2, y - h / 2) / s
    k1, k2 = np.clip((r - .25) / .9, 0, 1)[..., None], np.clip((r - 1.2) / 1.6, 0, 1)[..., None]; return (a * (1 - k1) + b * k1) * (1 - k2) + c * k2
def after(before, B, s, delay=.5): # before: [(picture, seconds), ...], oldest first
    lms = [(drift(lin(A) @ M.T, s), t) for A, t in before]; level = np.mean([a.mean() for a, _ in lms]); tired = np.zeros_like(lms[0][0])
    for a, t in lms: k = np.exp(-t / TAU); tired = tired * k + np.log((a + .04) / (level + .04)) * (1 - k)
    return (lin(B) @ M.T * np.exp(-DEEP * tired * np.exp(-delay / TAU))) @ Mi.T
if __name__ == '__main__':
    get = lambda f: cv2.imread(f)[:, :, ::-1] / 255.; out, delay, *fs = sys.argv[1:]; B = get(fs[-1]); before = [(get(f.split(':')[0]), float(f.split(':')[1])) for f in fs[:-1]]; h, w = B.shape[:2]; s = min(.29 * h, .37 * w)
    row = [after(before, B, s, float(d)) for d in delay.split(',')]; k = 1 / np.percentile(row[0], 99.2); cv2.imwrite(out, (np.hstack([enc(P * k) for P in row])[:, :, ::-1] * 255).astype(np.uint8))
    lab = lambda P: cv2.cvtColor(enc(P).astype(np.float32), cv2.COLOR_RGB2LAB); u = s * h / h
    for d, P in zip(delay.split(','), row):
        g = lambda x, y: P[int(h / 2 - y * s) - 2:int(h / 2 - y * s) + 3, int(w / 2 + x * s) - 2:int(w / 2 + x * s) + 3].mean((0, 1)); f, m = g(-.02, .42), g(1.3 if w > h else 0, .5 if w > h else 1.55)
        print('%ss after: fur %s (light out, screen stops at 1), mist %s, %.0f%% of the page past what the screen can show' % (d, f.round(2), m.round(2), 100 * (P.max(2) > 1).mean()))
