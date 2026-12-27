# Makes art/band/*.mp3 and js/players.js from two free libraries of real instruments, both given away under CC0:
#   Versilian Community Sample Library   https://github.com/sgossner/VCSL
#   VSCO 2 Community Edition             https://github.com/sgossner/VSCO-2-CE
# Each instrument ends up as one short file with its notes in a row, a click at the front to line it up by, and a table saying what's where.
#   python3 -I tools/instruments.py WORKDIR [name name...]     WORKDIR needs VCSL.txt and VSCO-2-CE.txt, one wav path to a line
import sys, os, re, json, subprocess, urllib.parse, concurrent.futures as cf
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
W, ONLY = os.path.abspath(sys.argv[1]), sys.argv[2:]; SR = 44100; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V, C = 'VCSL', 'VSCO-2-CE'; LIST = {k: open(f'{W}/{k}.txt').read().split('\n') for k in (V, C)}
PC = dict(zip(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], range(12)))
# name: [(library, pattern with the note in the first bracket, lowest and highest to use as real MIDI numbers)], seconds, hold? , step between notes
B, S = 'Chordophones/', 'Strings/'
KIT = {
 'piano':     ([(V, B + r'Zithers/Grand Piano, Steinway B/Sus/.*_([A-G]#?\d)_vl3_rr1', 24, 103)], 4.6, 0, 5),
 'felt':      ([(V, B + r'Zithers/Upright Piano, Knight/Sustains/Player_vl1_rr1_([A-G]#?-?\d)', 28, 98)], 3.6, 0, 6),
 'upright':   ([(V, B + r'Zithers/Upright Piano, Knight/Sustains/Player_vl[23]_rr1_([A-G]#?-?\d)', 28, 98)], 3.0, 0, 6),
 'epiano':    ([(V, r'Electrophones/TX81Z/FM Piano/FMPiano_([A-G]#?\d)_vl2', 28, 96)], 3.6, 0, 7),
 'organ':     ([(V, r"Aerophones/Edge-blown Aerophones/Renaissance Organ/8'/.*_([A-G]#?\d)_rr1", 36, 88)], 2.9, 1, 6),
 'church':    ([(V, r'Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/.*?([A-G]#?\d)', 36, 96)], 3.2, 1, 7),
 'harp':      ([(V, B + r'Composite Chordophones/Concert Harp/KSHarp_([A-G]#?\d)_mf', 28, 100)], 3.6, 0, 5),
 'folkharp':  ([(V, B + r'Composite Chordophones/Folk Harp/EWHarp_Normal_([A-G]#?\d)_v2_RR1', 36, 96)], 2.8, 0, 5),
 'strum':     ([(V, B + r'Composite Chordophones/Strumstick/Finger/.*_Main_([A-G]#?\d)_vl2', 36, 90)], 3.0, 0, 4),
 'tranh':     ([(V, B + r'Zithers/Dan Tranh/Normal/([A-Ga-g]#?\d)_mf_1', 40, 96)], 3.2, 0, 5),
 'kalimba':   ([(V, r'Idiophones/Plucked Idiophones/Kalimba, Kenya/.*_([A-G]#?\d)_k', 40, 96)], 2.0, 0, 4),
 'bass':      ([(C, S + r'Solo Contrabass/Pizz/.*_([A-G]#?\d)_v1_rr1', 26, 62)], 2.4, 0, 4),
 'pizz':      ([(C, S + r'Cello Section/pizzT/pizzT_([A-G]#?\d)_v1_RR1', 36, 57), (C, S + r'Violin Section/Pizz/.*_([A-G]#?\d)_v1_rr1', 58, 90)], 1.1, 0, 5),
 'violin':    ([(C, S + r'Solo Violin/Arco Vib/.*_([A-G]#?\d)_p', 55, 98)], 3.6, 1, 5),
 'cello':     ([(C, S + r'Cello Section/susvib/susvib_([A-G]#?\d)_v1_1', 36, 78)], 3.6, 1, 5),
 'strings':   ([(C, S + r'Cello Section/susvib/susvib_([A-G]#?\d)_v1_1', 36, 53), (C, S + r'Viola Section/susvib/.*_([A-G]#?\d)_v1_1', 54, 66), (C, S + r'Violin Section/susVib/.*_([A-G]#?\d)_v1', 67, 92)], 3.8, 1, 5),
 'trem':      ([(C, S + r'Cello Section/trem/.*_([A-G]#?\d)_v1', 36, 56), (C, S + r'Violin Section/Trem/.*_([A-G]#?\d)_v1', 57, 90)], 3.0, 1, 7),
 'contra':    ([(C, S + r'Solo Contrabass/SusVib/.*_([A-G]#?\d)_v1_rr1', 26, 55)], 3.6, 1, 6),
 'psaltery':  ([(V, B + r'Zithers/Psaltery, Bowed and Plucked/LongBow/.*_([A-G]#?\d)_Main', 50, 92)], 3.2, 1, 4),
 'flute':     ([(C, r'Woodwinds/Flute/susvib/.*_([A-G]#?\d)_v1_1', 59, 97)], 3.2, 1, 4),
 'clarinet':  ([(C, r'Woodwinds/Clarinet/susLong/.*_([A-G]#?\d)_v1', 49, 92)], 3.2, 1, 4),
 'oboe':      ([(C, r'Woodwinds/Oboe/Vib/.*_([A-G]#?\d)_v1', 57, 92)], 3.0, 1, 4),
 'bassoon':   ([(C, r'Woodwinds/Bassoon/vib/.*_([A-G]#?\d)_v1', 34, 74)], 3.0, 1, 4),
 'recorder':  ([(V, r'Aerophones/Edge-blown Aerophones/Baroque Tenor Recorder/SusVib/.*_([A-G]#?\d)_rr1', 59, 84), (V, r'Aerophones/Edge-blown Aerophones/Baroque Soprano Recorder/Sustain/.*_([A-G]#?\d)_rr1', 85, 98)], 2.6, 1, 4),
 'ocarina':   ([(V, r'Aerophones/Edge-blown Aerophones/Ocarina, Typical/Sustains/SusVib/.*_([A-G]#?\d)', 60, 90)], 2.6, 1, 3),
 'sax':       ([(V, r'Aerophones/Reed Aerophones/Tenor Saxophone/Vibrato/.*_([A-G]#?\d)_var', 44, 78)], 3.0, 1, 4),
 'mute':      ([(C, r'Brass/Trumpet/harmonM-sus/.*_([A-G]#?\d)_v1', 52, 84)], 2.8, 1, 4),
 'trumpet':   ([(C, r'Brass/Trumpet/susvib/.*_([A-G]#?\d)_v1', 52, 86)], 2.8, 1, 4),
 'horn':      ([(C, r'Brass/F Horn/sus/.*_([A-G]#?\d)_v1_1', 33, 80)], 3.0, 1, 5),
 'trombone':  ([(C, r'Brass/Tenor Trombone/vib/.*_([A-G]#?\d)_v1_1', 40, 72)], 2.6, 1, 5),
 'tuba':      ([(C, r'Brass/Tuba/sus/.*_([A-G]#?\d)_v1_rr1', 28, 62)], 2.2, 1, 5),
 'harmonica': ([(V, r'Aerophones/Free Aerophones/Harmonica-Hohner-Special20-C/Sustains/Vib/.*_([A-G]#?\d)', 58, 98)], 2.8, 1, 3),
 'marimba':   ([(V, r'Idiophones/Struck Idiophones/Marimba/.*_([A-G]#?\d)_med', 36, 97)], 1.5, 0, 5),
 'xylo':      ([(V, r'Idiophones/Struck Idiophones/Xylophone/Medium Mallets/.*?_([A-G]#?\d)', 60, 110)], .9, 0, 5),
 'vibes':     ([(V, r'Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/.*_([A-G]#?\d)_v1', 50, 92)], 3.6, 0, 4),
 'bowvibes':  ([(V, r'Idiophones/Struck Idiophones/Vibraphone/Bowed/.*_([A-G]#?\d)_rr1', 50, 92)], 4.2, 0, 4),
 'glock':     ([(V, r'Idiophones/Struck Idiophones/Glockenspiel/glock_medium_([A-G]#?\d)', 70, 112)], 2.4, 0, 4),
 'tubular':   ([(V, r'Idiophones/Struck Idiophones/Tubular Bells 1/chimes_([A-G]#?\d)_(?:p|pp)_', 55, 92)], 4.6, 0, 3),
 'chimes':    ([(V, r'Idiophones/Struck Idiophones/Hand Chimes/sus_([A-G]#?\d)', 44, 100)], 3.4, 0, 5),
 'glasses':   ([(V, r'Idiophones/Friction Idiophones/Wine Glasses/Sustains/Slow/glass\d_([A-G]#?\d)', 50, 90)], 4.4, 1, 2),
}
I, M = 'Idiophones/Struck Idiophones/', 'Membranophones/Struck Membranophones/'
HITS = { # one-shots, all in one file. seconds after each
 'kick': (M + 'Bass Drum 1/BDrumNew_hit_v3_rr1_Sum', .8), 'boom': (M + 'Bass Drum 1/BDrumNew_hit_v5_rr1_Sum', 2.2), 'snare': (M + 'Snare Drum, Modern 1/Snare2_HitSN_v5_rr1_Mid', .5), 'ghost': (M + 'Snare Drum, Modern 1/Snare2_HitSN_v3_rr1_Mid', .35), 'rim': (M + 'Snare Drum, Modern 1/Snare2_HitNS_v2_rr1_Mid', .4),
 'hat': (I + 'Hi-Hat Cymbal/HiHat_HitC_v2_rr1_Mid', .25), 'hat2': (I + 'Hi-Hat Cymbal/HiHat_HitC_v1_rr2_Mid', .22), 'hatfoot': (I + 'Hi-Hat Cymbal/HiHat_Close_rr1_Mid', .3), 'hatopen': (I + 'Hi-Hat Cymbal/HiHat_HitO_rr1_Mid', 1.4),
 'ride': (I + 'Suspended Cymbal 1/susCymb1_hit_stick_mp1', 2.2), 'ride2': (I + 'Suspended Cymbal 1/susCymb1_hit_stick_pp1', 1.8), 'ridebell': (I + 'Suspended Cymbal 1/susCymb1_hit_bell_mf1', 1.8), 'crash': (I + 'Suspended Cymbal 1/susCymb1_hit_f1', 3.2), 'swell': (I + 'Suspended Cymbal 1/susCymb1_cresc_2s', 4.0), 'cymbow': (I + 'Suspended Cymbal 1/susCymb1_bow_7', 4.0),
 'conga': (M + 'Conga/Conga_HitN_v2_rr1_Sum', .7), 'conga2': (M + 'Conga/Conga_HitN_v1_rr2_Sum', .6), 'congalow': (M + 'Conga/Quinto_HitN_v2_rr1_Sum', .7), 'slap': (M + 'Conga/Conga_HitFM_v2_rr1_Sum', .4), 'bongo': (M + 'Bongos/BongoH_Hit1_v2_rr1_Mid', .4), 'bongolow': (M + 'Bongos/BongoL_Hit1_v2_rr1_Mid', .5),
 'dum': (M + 'Darbuka/Darbuka_1_hit_vl1_rr1', .7), 'tek': (M + 'Darbuka/Darbuka_3_hit_vl1_rr1', .4), 'tak': (M + 'Darbuka/Darbuka_4_hit_vl1_rr1', .4), 'frame': (M + 'Frame Drum/HDrumL_Hit_v2_rr1_Sum', 1.2), 'framesoft': (M + 'Frame Drum/HDrumL_HitMuted_v2_rr1_Sum', .5), 'framehand': (M + 'Frame Drum/HDrumS_Hand_v1_rr1_Sum', .8),
 'shake': (I + 'Shaker, Small/Mid_ShakerLowFaster_Down_rr1', .3), 'shakeup': (I + 'Shaker, Small/Mid_ShakerLowFaster_Up_rr1', .3), 'tamb': (I + 'Tambourine 1/Tamb1_Hit_v1_rr1_Mid', .5), 'tri': (I + 'Triangles/triangle1_hit_mp', 2.6), 'triclosed': (I + 'Triangles/triangle1_hit_mp_muted1', .3), 'wood': (I + 'Woodblock/wood_click_mp', .3), 'wood2': (I + 'Woodblock/wood_click2_mp', .3), 'clap': (I + 'Claps/Clap_rr1', .5), 'clapsolo': (I + 'Claps/SoloClap_vl2', .4),
 'gong': (I + 'Gong 1/gong_p', 5.0), 'gongbig': (I + 'Gong 1/gong_mf', 5.5), 'windchime': (I + 'Mark Trees/Legacy/windchimes_slowDesc1', 4.0), 'cajon': (I + 'Cajon/Cajon_hit1_mp_rr1', .5), 'cajonslap': (I + 'Cajon/Cajon_hit3_mp_rr1', .4), 'cabasa': (I + 'Cabasa/Cabasa1_Hit_rr1_Mid', .4),
 'didge': ('Aerophones/Lip Aerophones/Didgeridoo/Didgeridoo1_Sus2_Main', 5.0) }

def get(lib, path):
    f = f'{W}/wav/' + re.sub(r'[^\w#.-]', '_', lib + '_' + path); os.makedirs(os.path.dirname(f), exist_ok=True)
    if not os.path.exists(f): subprocess.run(['curl', '-sSfL', '--retry', '3', '--max-time', '90', '-o', f + '.part', f'https://raw.githubusercontent.com/sgossner/{lib}/HEAD/' + urllib.parse.quote(path)], check=True); os.rename(f + '.part', f)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-t', '14', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], stdout=subprocess.PIPE, check=True).stdout; return np.frombuffer(raw, np.float32).astype(np.float64)
def pitch(x, near): # how it's really tuned, looking within a semitone or so of each octave of the written note
    a = int(.25 * SR); y = x[a:a + int(.7 * SR)] if len(x) > a + .5 * SR else x[int(.05 * SR):]; y = y - y.mean(); n = len(y); Y = np.abs(np.fft.rfft(y * np.hanning(n), 1 << 18)); fr = SR / (1 << 18); best = None
    for o in (-24, -12, 0, 12, 24):
        for c in np.arange(-70, 71, 2):
            m = near + o + c / 100; f = 440 * 2 ** ((m - 69) / 12)
            if f < 25 or f > 5000: continue
            v = sum(np.log1p(400 * Y[int(round(f * h / fr))] / Y.max()) / h ** .6 for h in range(1, 7) if f * h < SR / 2.2) - .55 * sum(np.log1p(400 * Y[int(round(f * (h + .5) / fr))] / Y.max()) for h in range(0, 3) if f * (h + .5) < SR / 2.2)
            if best is None or v > best[0]: best = (v, m)
    return best[1]
sos = butter(2, 90, 'high', fs=SR, output='sos')
def onset(x): e = np.abs(x); k = max(e.max() * .025, 1e-5); i = int(np.argmax(e > k)); return max(0, i - int(.004 * SR))
def level(x, t=.13): # loudest eighth of a second, bass counted a bit less, the way ears do
    y = sosfilt(sos, x[:SR * 2]); n = max(64, int(.1 * SR)); p = np.sqrt(fftconvolve(y * y, np.ones(n) / n, 'full').clip(0)); k = t / max(p.max(), 1e-6); return k * min(1, .92 / max(1e-6, np.abs(x[:SR * 4]).max() * k))
def hold(x, secs): # a stretch in the middle that can go round for ever without a join
    e = min(int(secs * SR), len(x) - int(.3 * SR)); xf = int(.22 * SR); tail = x[e - xf:e]; lo, hi = int(.42 * e), int(.72 * e); c = fftconvolve(x[e - xf - hi:e - lo], tail[::-1], 'valid'); en = np.sqrt(np.convolve(x[e - xf - hi:e - lo] ** 2, np.ones(xf), 'valid')) + 1e-9; i = int(np.argmax(c / en)); P = hi - i
    r = (c / en)[i] / (np.sqrt((tail ** 2).sum()) + 1e-9); w = np.linspace(0, 1, xf); a, b = (1 - w, w) if r > .5 else (np.sqrt(1 - w), np.sqrt(w)); y = x[:e + int(.1 * SR)].copy(); y[e - xf:e] = x[e - xf:e] * a + x[e - xf - P:e - P] * b; y[e:] = x[e - P:e - P + len(y) - e]; return y, (e + int(.05 * SR) - P) / SR, P / SR, r
def fade(x, t=.25): n = min(len(x), int(t * SR)); x = x.copy(); x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2; return x
def write(name, parts, q): # click, then everything in a row
    gap = np.zeros(int(.09 * SR)); head = np.zeros(int(.15 * SR)); head[int(.05 * SR)] = .95; head[int(.05 * SR) + 1] = -.95; t, out, at = len(head), [head], []
    for x in parts: at.append(t / SR); out += [x, gap]; t += len(x) + len(gap)
    os.makedirs(f'{ROOT}/art/band', exist_ok=True); f = f'{ROOT}/art/band/{name}.mp3'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-q:a', str(q), f], input=np.concatenate(out).astype(np.float32).tobytes(), check=True); return at, os.path.getsize(f)
# notes that pitch() gets wrong, measured one by one afterwards
EAR = {('glasses', 63.0): 63.3, ('glasses', 66.0): 65.9, ('glasses', 70.0): 70.56, ('glasses', 74.0): 74.06, ('clarinet', 90.0): 88.99, ('tubular', 72.0): 72.3}
def one(name):
    src, secs, held, step = KIT[name]; got = []
    for lib, pat, lo, hi in src:
        r = re.compile('^' + pat); c = []
        for p in LIST[lib]:
            m = r.match(p)
            if m: s = m[1].upper(); k = re.match(r'([A-G]#?)(-?\d)', s); c.append((PC[k[1]] + 12 * (int(k[2]) + 1), p))
        c.sort(); seen = {}; [seen.setdefault(n, p) for n, p in c]; c = sorted(seen.items())
        if not c: raise SystemExit(f'{name}: nothing matches {pat}')
        if name == 'glasses': off = 0
        else: mid = c[len(c) // 2]; d = pitch(get(lib, mid[1]), mid[0]) - mid[0]; off = int(round(d / 12)) * 12
        last = -99
        for n, p in c:
            n += off
            if n < lo or n > hi or n - last < step - (1 if step > 2 else 0): continue
            last = n; got.append((n, lib, p))
    parts, tab, rs = [], [], []
    for n, lib, p in got:
        x = get(lib, p); x = x[onset(x):]
        if len(x) < .2 * SR: continue
        t = pitch(x, n); t = t if abs(t - n) < .75 and name not in ('tubular',) else n; g = level(x); s = secs * (1.25 if n < 45 and not held else .62 if n > 86 and not held else 1); la = lp = 0
        if held and len(x) > 1.6 * SR: x, la, lp, r = hold(x, min(s, len(x) / SR - .35)); rs.append(r)
        else: x = fade(x[:int(s * SR)], .5 if s > 1.5 else .2)
        parts.append(x * g); tab.append([round(float(t), 2), 0, round(len(x) / SR, 3), round(la, 4), round(lp, 4)])
    at, size = write(name, parts, 5)
    for a, row in zip(at, tab): row[1] = round(a, 4)
    for row in tab: row[0] = EAR.get((name, row[0]), row[0])
    return name, tab, f"{name:10} {size // 1024:5} KB  {len(tab):2} notes  {tab[0][0]:.1f} to {tab[-1][0]:.1f}   tuned within {max(abs(t[0] - round(t[0])) for t in tab) * 100:.0f} cents" + (f"  joins {min(rs):.2f}..{max(rs):.2f}" if rs else '')
def hits():
    parts, names = [], []
    for k, (p, s) in HITS.items(): d, b = p.rsplit('/', 1); q = [f for f in LIST[V] if f.startswith(d + '/') and f.endswith('/' + b + '.wav')]; x = get(V, q[0]) if q else print('!! no', p) or np.zeros(SR); x = x[onset(x):]; x = fade(x[:int(s * SR)], min(.3, s * .5)); parts.append(x * level(x, .13)); names.append((k, round(len(x) / SR, 3)))
    at, size = write('kit', parts, 4); return 'kit', {k: [round(a, 4), l] for (k, l), a in zip(names, at)}, f'kit        {size // 1024:5} KB  {len(names)} hits'
if __name__ == '__main__':
    js = f'{W}/players.json'; T = json.load(open(js)) if os.path.exists(js) else {}; todo = [k for k in [*KIT, 'kit'] if not ONLY or k in ONLY]
    with cf.ProcessPoolExecutor(4) as ex:
        for f in cf.as_completed([ex.submit(hits if k == 'kit' else one, *([] if k == 'kit' else [k])) for k in todo]):
            try: n, t, say = f.result(); T[n] = t; print(say, flush=True)
            except BaseException as e: print('!!', type(e).__name__, str(e)[:200], flush=True)
    json.dump(T, open(js, 'w')); K = T.pop('kit', {}); order = [k for k in KIT if k in T]
    open(f'{ROOT}/js/notes.js', 'w').write('// Made by tools/instruments.py. For each note: which one it is, where it starts in the file, how long it is, and for the ones that can be held, where the part that goes round begins and how long that is.\n// The instruments are from the Versilian Community Sample Library and VSCO 2 Community Edition, both given away under CC0.\nexport const NOTES = {\n' + ',\n'.join(f'  {k}: {json.dumps(T[k], separators=(",", ":"))}' for k in order) + ' };\nexport const KIT = ' + json.dumps(K, separators=(',', ':')) + ';\n')
