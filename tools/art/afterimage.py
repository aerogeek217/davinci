# What somebody would see after staring at one picture and then looking at another.
# Each of the three kinds of cone in the eye tires in proportion to how much light it got, so whatever was
# blue comes back orange. That's all this does: python3 tools/art/afterimage.py prev/before.jpg prev/after.jpg out.png [seconds] [unit]
# unit is the size of the face on the page (0.29 of the height, or 0.42 of the width on a phone), for how blurred the edge of sight is.
import sys, numpy as np, cv2
M = np.array([[.31399022, .63951294, .04649755], [.15537241, .75789446, .08670142], [.01775239, .10944209, .87256922]]); Mi = np.linalg.inv(M)
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
enc = lambda c: (lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055))(np.clip(c, 0, 1))
def drift(L, s): # the eye is never quite still, and it sees less and less towards the edges
    h, w = L.shape[:2]; a, b, c = (cv2.GaussianBlur(L, (0, 0), s * k + .4) for k in (.014, .035, .08)); y, x = np.mgrid[:h, :w]; r = np.hypot(x - w / 2, y - h / 2) / s
    k1, k2 = np.clip((r - .25) / .9, 0, 1)[..., None], np.clip((r - 1.2) / 1.6, 0, 1)[..., None]; return (a * (1 - k1) + b * k1) * (1 - k2) + c * k2
def after(A, B, s, secs=16): # A and B are sRGB pictures, 0 to 1. Light in the answer can go past 1, which is the point
    a = drift(lin(A) @ M.T, s); level = a.mean(); beta = .47 * (1 - np.exp(-secs / 6.5)); return (lin(B) @ M.T * ((level + .04) / (a + .04)) ** beta) @ Mi.T
if __name__ == '__main__':
    A, B = (cv2.imread(f)[:, :, ::-1] / 255. for f in sys.argv[1:3]); h, w = A.shape[:2]; s = float(sys.argv[5]) if len(sys.argv) > 5 else min(.29 * h, .42 * w); P = after(A, B, s, float(sys.argv[4]) if len(sys.argv) > 4 else 16)
    k = 1 / np.percentile(P, 99); cv2.imwrite(sys.argv[3], (np.vstack([np.hstack([A, B]), np.hstack([enc(P * k), enc(P * k * (B.mean(2, keepdims=True) > .55))])])[:, :, ::-1] * 255).astype(np.uint8))
    print('brightest the ink picture gets: %.2f. Brightest it looks: %.2f, so %.0f%% of the page looks brighter or stronger than the screen can go' % (lin(B).max(), P.max(), 100 * (P.max(2) > 1).mean()))
