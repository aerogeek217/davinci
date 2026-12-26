# draws a sound: python3 tools/hear.py file.wav   writes file.png and prints how loud, how shrill and which notes, half a second at a time
import sys, wave, numpy as np, cv2
w = wave.open(sys.argv[1]); sr = w.getframerate(); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, w.getnchannels()).astype(np.float32) / 32768; m = a.mean(1)
N = 8192; hop = 1200; win = np.hanning(N); fr = [np.abs(np.fft.rfft(m[i:i + N] * win)) / N * 4 for i in range(0, max(1, len(m) - N), hop)]; S = np.array(fr).T; f = np.fft.rfftfreq(N, 1 / sr)
lo, hi = 28, 110; rows = 3 * (hi - lo); mid = lo + (np.arange(rows) + .5) / 3; hz = 440 * 2 ** ((mid - 69) / 12); P = np.array([S[max(1, int(h * 2 ** (-1 / 72) * N / sr)):int(h * 2 ** (1 / 72) * N / sr) + 2].max(0) for h in hz]); db = np.clip((20 * np.log10(P + 1e-7) + 78) / 62, 0, 1)
im = cv2.applyColorMap((db[::-1] * 255).astype(np.uint8), cv2.COLORMAP_INFERNO); im = cv2.resize(im, (max(600, min(1600, im.shape[1] * 2)), rows * 3), interpolation=cv2.INTER_NEAREST); W = im.shape[1]; secs = len(m) / sr
for n in range(lo, hi):
    y = int((hi - n - .5) * 9)
    if n % 12 == 0: cv2.line(im, (0, y), (W, y), (120, 120, 120), 1); cv2.putText(im, f'C{n // 12 - 1}', (2, y - 2), 0, .4, (255, 255, 255), 1)
    elif n % 12 in (2, 4, 5, 7, 9, 11): cv2.line(im, (0, y), (W, y), (60, 60, 60), 1)
for s in range(int(secs) + 1): x = int(s / secs * W); cv2.line(im, (x, 0), (x, 8), (255, 255, 255), 1); s % 2 or cv2.putText(im, str(s), (x + 2, 20), 0, .4, (255, 255, 255), 1)
cv2.imwrite(sys.argv[1][:-4] + '.png', im)
NM = 'C C# D Eb E F F# G Ab A Bb B'.split(); k = sr // 2; print('secs   dB  bright  loudest notes')
for i in range(0, len(m) - k + 1, k):
    q = m[i:i + k]; r = 20 * np.log10(np.sqrt((q ** 2).mean()) + 1e-6); X = np.abs(np.fft.rfft(q * np.hanning(k), 32768)); g = np.fft.rfftfreq(32768, 1 / sr); br = (X ** 2 * g).sum() / ((X ** 2).sum() + 1e-9); pk = []; Y = X.copy(); Y[:int(50 / sr * 32768)] = 0
    for _ in range(4):
        j = int(Y.argmax()); 
        if Y[j] < X.max() * .12 or Y[j] <= 0: break
        n = 69 + 12 * np.log2(g[j] / 440); pk.append(f'{NM[int(round(n)) % 12]}{int(round(n)) // 12 - 1}' + (f'({(n - round(n)) * 100:+.0f}c)' if abs(n - round(n)) > .2 else '')); Y[int(j * .97):int(j * 1.03) + 1] = 0
    print(f'{i / sr:5.1f} {r:5.0f} {br:6.0f}   {" ".join(pk)}' + ('   shrill' if br > 2600 and r > -40 else '') + ('   loud' if r > -12 else ''))
