# The dynamic cut: ~120 cuts timed to the narration's words, assembled from the rendered shot frames (frames/sNN).
# Every cut: a source shot, a source time, a speed, an INTEGER zoom (pixels stay square), a camera path in internal px
# (smooth at output resolution), optional punch-in, shake, flash, and big pixel numerals on the beat.
# Writes out/video_dynamic.mp4 (1080x1920, 24 fps). Times are narration times (the mix delays the voice by 0.3 s).
import numpy as np, os, subprocess, json, math
from PIL import Image

WIDE = os.environ.get('ASPECT') == 'wide'          # YouTube 16:9: the shots re-rendered at 480x270 (frames_w), 1920x1080 out
FPS = 24
OW, OH, IW, IH = (1920, 1080, 480, 270) if WIDE else (1080, 1920, 270, 480)
FDIR = 'frames_w' if WIDE else 'frames'
OUT = 'out/video_wide.mp4' if WIDE else 'out/video_dynamic.mp4'
DELAY = 0.3; TOTAL = 266.0
SHOTS = {s['i']: s for s in json.load(open('shots.json'))}

# ---- the edit list: (narration start, shot, src t, zoom, centre from, centre to, extras)
C = []
def cut(t, shot, src, z=4, c0=(135, 240), c1=None, **k):
    c1 = c1 or c0
    if WIDE:                                           # centres were framed on the 270x480 shots: carry them over as fractions
        if 'w' in k: c0, c1 = k['w']
        else: c0, c1 = [(x / 270 * 480, y / 480 * 270) for x, y in (c0, c1)]
        z = k.pop('wz', {4: 4, 5: 5, 6: 5, 8: 6}[z])     # the wide frame is short: tight vertical crops would lose the subject
        if 'punch' in k: k['punch'] = (k['punch'][0], {5: 5, 6: 6, 8: 6}[k['punch'][1]])
    C.append(dict(t=t, shot=shot, src=src, z=z, c0=c0, c1=c1, **k))

cut(0.00, 27, 0.2, 6, (135, 360), (135, 300), flash=1, shake=[(0.0, 10)], text=None)
cut(1.76, 1, 0.3, 5, (135, 380), (135, 320))
cut(4.20, 1, 2.0, 6, (135, 330), (135, 190))
cut(6.56, 1, 4.0, 4, flash=1, shake=[(0.0, 14)], text=('ALCATRAZ', 0.0, 1.1, 210))
cut(7.68, 2, 0.5, 5, (60, 300), (120, 300))
cut(9.88, 21, 3.0, 5, (135, 230), (135, 250))
cut(11.68, 2, 3.5, 6, (60, 390), (110, 390))
cut(14.64, 2, 6.28, 6, (150, 380), (140, 380), shake=[(1.52, 16)], flash_at=[1.52])
cut(17.72, 3, 0.3, 6, (88, 200), (88, 185), text=('1962', 1.56, 1.6, 160))
cut(19.76, 1, 5.0, 5, (190, 120), (160, 150))
cut(21.68, 4, 0.2, 4)
cut(24.84, 4, 4.0, 6, (90, 340), (70, 330))
cut(27.52, 4, 6.0, 6, (50, 330), (40, 325), punch=(0.56, 8), flash_at=[0.56], shake=[(0.56, 10)])
cut(30.96, 5, 0.4, 5, (90, 310), (80, 300))
cut(32.88, 5, 2.9, 8, (66, 330), (60, 330), flash=1)
cut(33.92, 5, 3.3, 6, (190, 350), (170, 350))
cut(35.12, 10, 1.0, 6, (130, 300), (125, 300))
cut(36.04, 18, 0.5, 5, (135, 350), (135, 220))
cut(37.92, 19, 2.6, 5, (135, 370), (135, 360))
cut(39.64, 6, 0.2, 4)
cut(41.24, 29, 0.2, 6, (110, 330), (115, 330), shake=[(0.0, 6), (1.0, 6)])
cut(43.16, 25, 0.5, 6, (138, 260), (138, 250), flash=1)
cut(44.64, 25, 3.0, 4)
cut(46.20, 7, 0.12, 5, (135, 250), (135, 240), shake=[(0.0, 8)])
cut(47.72, 7, 1.9, 6, (180, 125), (175, 130), w=((290, 110), (288, 112)), flash_at=[0.3], shake=[(0.3, 10)])
cut(49.36, 7, 3.0, 8, (135, 230), (135, 215))
cut(52.48, 8, 0.12, 4, shake=[(0.0, 8)])
cut(55.68, 6, 3.0, 6, (130, 330), (140, 330))
cut(57.44, 8, 2.0, 5, (135, 270))
cut(58.80, 8, 3.5, 8, (73, 250), (73, 245), flash=1)
cut(59.36, 8, 4.5, 8, (197, 250), (197, 245), flash=1)
cut(60.80, 2, 1.0, 5, (200, 300), (150, 260))
cut(64.44, 1, 6.0, 6, (140, 175), (130, 175))
cut(67.28, 27, 1.0, 5, (135, 330), (135, 320), shake=[(0.0, 5)])
cut(68.72, 9, 2.0, 4, punch=(1.5, 5))
cut(71.36, 9, 6.0, 6, (135, 225), (160, 210))
cut(74.60, 9, 11.0, 8, (185, 190), (175, 200))
cut(76.56, 10, 0.2, 5, (130, 300), (140, 300))
cut(78.48, 5, 5.6, 8, (60, 300), (64, 305), flash=1)
cut(80.08, 5, 5.5, 6, (137, 255), (130, 255))
cut(82.11, 10, 0.5, 6, (110, 300), (160, 300), speed=2.3)
cut(85.64, 15, 0.2, 5, (135, 260), (135, 250))
cut(88.96, 11, 0.5, 4)
cut(90.48, 11, 2.5, 8, (100, 300), (100, 280))
cut(92.64, 10, 5.0, 6, (150, 300), (140, 300))
cut(95.52, 17, 0.5, 6, (40, 370), (80, 370))
cut(98.32, 2, 4.0, 6, (80, 390), (120, 390))
cut(100.80, 12, 19.5, 5, (135, 360), (135, 355), punch=(1.92, 6), flash_at=[1.92])
cut(104.96, 12, 0.5, 8, (60, 270), (64, 270))
cut(106.32, 12, 1.5, 8, (222, 250), (222, 245))
cut(107.32, 12, 2.5, 8, (225, 355), (222, 355))
cut(108.24, 12, 3.5, 6, (127, 330), (130, 325))
cut(110.64, 12, 7.0, 6, (135, 330), (135, 320), speed=1.5)
cut(113.00, 12, 12.3, 6, (135, 340), (135, 320), speed=1.2)
cut(117.04, 12, 19.6, 4)
cut(118.52, 13, 0.3, 4)
cut(120.20, 13, 2.0, 6, (60, 245), (210, 245))
cut(122.16, 27, 0.3, 5, (135, 330), (135, 320), text=('2 KM', 0.0, 2.2, 190), shake=[(0.0, 10)], flash=1)
cut(124.44, 29, 1.0, 6, (110, 330), (120, 335), shake=[(0.0, 6), (1.4, 6)])
cut(127.00, 5, 4.0, 6, (190, 350), (180, 350))
cut(129.56, 14 if not WIDE else 5, 0.3 if not WIDE else 5.0, 5, (140, 300), w=((240, 135), (240, 135)), wz=4, text=('50+', 0.0, 2.2, 200), shake=[(0.0, 10)], flash=1)
cut(131.92, 14 if not WIDE else 5, 2.5 if not WIDE else 6.0, 8, (150, 300), (150, 330), w=((330, 170), (345, 175)), wz=5)
cut(133.68, 14, 6.3, 5, (135, 175), (135, 165))
cut(137.12, 14, 9.5, 8, (135, 150), (150, 140))
cut(140.04, 19, 0.3, 6, (120, 380), (130, 380))
cut(141.60, 14, 12.4, 5, (135, 270), punch=(1.44, 6), flash_at=[1.44])
cut(145.12, 3, 1.6, 5, (88, 200), (100, 220), text=('1962', 0.0, 2.4, 170), flash=1)
cut(147.68, 15, 0.8, 4, text=('21:30', 0.3, 1.3, 190), shake=[(0.3, 10)])
cut(148.96, 15, 2.1, 6, (135, 215), (135, 215), shake=[(0.1, 5), (0.55, 5), (1.0, 5)])
cut(150.08, 15, 4.0, 4)
cut(151.88, 16, 0.2, 5, (120, 330), (100, 330))
cut(154.96, 16, 2.6, 6, (90, 330), (110, 335))
cut(157.52, 17, 0.5, 5, (60, 380), (90, 380))
cut(159.92, 17, 2.4, 4, speed=0.95)
cut(163.00, 18, 0.2, 5, (135, 380), (135, 240))
cut(165.00, 18, 2.5, 6, (135, 90), (135, 70))
cut(166.20, 1, 3.0, 6, (130, 175), (90, 170))
cut(167.84, 19, 0.15, 4)
cut(170.72, 19, 2.5, 6, (135, 380), (135, 370))
cut(172.16, 20, 0.2, 4, text=('07:15', 0.4, 1.3, 190), shake=[(0.4, 10)])
cut(173.76, 20, 1.6, 6, (80, 350), (60, 340))
cut(175.12, 20, 3.0, 8, (30, 325), (100, 405), shake=[(1.05, 18)], flash_at=[1.05])
cut(177.12, 20, 5.0, 5, (130, 395), (140, 400))
cut(178.96, 6, 4.0, 4)
cut(180.56, 21, 0.15, 5, (135, 210), (135, 220), shake=[(0.0, 10), (0.8, 6), (1.6, 6)], flash=1)
cut(183.08, 21, 2.5, 4, shake=[(0.0, 5), (1.0, 5)])
cut(185.12, 22, 5.0, 6, (200, 250), (180, 250))
cut(186.92, 22, 2.0, 4)
cut(189.64, 22, 4.0, 8, (81, 326))
cut(190.24, 22, 4.6, 8, (167, 374))
cut(191.56, 22, 6.0, 8, (210, 290), (205, 290))
cut(194.08, 8, 5.0, 5, (135, 270))
cut(196.32, 23, 0.3, 5, (135, 280), (135, 290), w=((240, 135), (240, 135)), wz=4)
cut(197.96, 27, 0.2, 6, (135, 330), (135, 340))
cut(201.68, 23, 2.2, 6, (135, 330), (135, 340), w=((240, 135), (240, 135)), wz=4, shake=[(2.4, 18)], flash_at=[2.4], text=('1979', 2.4, 1.0, 170))
cut(205.00, 23, 6.0, 8, (135, 350), (135, 345))
cut(206.92, 24, 0.15, 4)
cut(209.84, 24, 2.0, 8, (120, 415), (130, 410))
cut(212.56, 25, 0.2, 4, text=('1975', 0.0, 1.9, 180), shake=[(0.0, 10)], flash=1)
cut(214.48, 25, 2.0, 5, (100, 200), (170, 220))
cut(219.24, 25, 6.0, 6, (138, 250), (138, 245))
cut(221.36, 25, 8.0, 8, (104, 250), (104, 245))
cut(222.32, 26, 0.3, 5, (135, 260))
cut(225.36, 26, 3.0, 8, (104, 250), flash=1)
cut(226.80, 26, 4.4, 8, (173, 250), flash=1)
cut(228.80, 26, 6.6, 5, (135, 330), flash_at=[0.64], shake=[(0.64, 8)])
cut(231.00, 23, 7.0, 5, (135, 300), (135, 320))
cut(233.84, 29, 2.0, 5, (110, 330), (120, 330))
cut(236.16, 28, 0.3, 4)
cut(239.04, 28, 3.0, 6, (200, 300), (80, 300))
cut(241.76, 22, 8.0, 5, (60, 195), (70, 195))
cut(243.60, 7, 4.0, 6, (135, 230))
cut(244.48, 8, 6.0, 5, (135, 260))
cut(245.68, 29, 3.0, 6, (110, 330), (120, 335), shake=[(0.0, 6), (1.2, 6)])
cut(247.80, 5, 6.0, 8, (60, 330), (64, 330), flash=1)
cut(249.36, 2, 8.0, 4, shake=[(0.0, 8)])
cut(251.20, 30, 0.3, 5, (100, 220), (170, 230))
cut(253.76, 25, 4.0, 8, (138, 250), (138, 240))
cut(254.93, 31, 0.2, 6, (200, 330), (190, 320))
cut(256.44, 31, 2.0, 5, (180, 310), (150, 280))
cut(258.84, 31, 4.2, 4, text=('ALCATRAZ', 4.4, 2.8, 210))
END = TOTAL

# the cut list for the sound pass (video time = narration time + DELAY)
_cuts = []
for i, c in enumerate(C):
    a = (c['t'] if i else -DELAY) + DELAY; b = (C[i + 1]['t'] if i + 1 < len(C) else END) + DELAY
    hits = [c['t'] + DELAY + s for s, _ in c.get('shake', [])] + [c['t'] + DELAY + s for s in c.get('flash_at', [])]
    if c.get('flash'): hits.append(c['t'] + DELAY)
    if c.get('text'): hits.append(c['t'] + DELAY + c['text'][1])
    _cuts.append(dict(start=round(a, 3), end=round(min(b, TOTAL), 3), shot=c['shot'], hits=sorted(set(round(h, 3) for h in hits))))
os.makedirs('out', exist_ok=True)
json.dump(_cuts, open('out/cuts.json', 'w'))
if os.environ.get('CUTS_ONLY'): raise SystemExit
if os.environ.get('NEED_ONLY'):                        # which source frames the edit reads, per shot (to render only those)
    need = {}
    for f in range(int(round(TOTAL * FPS))):
        T = f / FPS - DELAY; ci = max(i for i, c in enumerate(C) if c['t'] <= T or i == 0); c = C[ci]
        lt = T - (c['t'] if ci else -DELAY); n = SHOTS[c['shot']]['frames']
        i = max(3, min(n - 4, int(round((c['src'] + max(0, lt) * c.get('speed', 1.0)) * FPS))))
        need.setdefault(c['shot'], set()).add(i)
    for k, v in need.items(): open(f'out/need_s{k:02d}.txt', 'w').write(' '.join(map(str, sorted(v))))
    print(sum(len(v) for v in need.values()), 'frames needed'); raise SystemExit

# ---- a 5x7 pixel font for the beat numerals and the title
G = {
 'A': ["01110", "10001", "10001", "11111", "10001", "10001", "10001"], 'C': ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
 'L': ["10000", "10000", "10000", "10000", "10000", "10000", "11111"], 'T': ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
 'R': ["11110", "10001", "10001", "11110", "10100", "10010", "10001"], 'Z': ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
 'K': ["10001", "10010", "10100", "11000", "10100", "10010", "10001"], 'M': ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
 '0': ["01110", "10001", "10011", "10101", "11001", "10001", "01110"], '1': ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
 '2': ["01110", "10001", "00001", "00110", "01000", "10000", "11111"], '3': ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
 '5': ["11111", "10000", "11110", "00001", "00001", "10001", "01110"], '6': ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
 '7': ["11111", "00001", "00010", "00100", "01000", "01000", "01000"], '9': ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
 ':': ["00000", "00100", "00100", "00000", "00100", "00100", "00000"], '+': ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
 ' ': ["000", "000", "000", "000", "000", "000", "000"],
}
def text_mask(s):
    cols = []
    for ch in s:
        g = G[ch]; w = len(g[0])
        for x in range(w): cols.append([g[y][x] == '1' for y in range(7)])
        cols.append([False] * 7)
    m = np.array(cols[:-1], dtype=bool).T                    # 7 x W
    return m

def draw_text(img, s, cy, scale, shake=(0, 0), alpha=1.0):
    m = text_mask(s); h, w = m.shape
    # outline (1 font px) + drop shadow, in font px, then scale whole
    pad = 2; M = np.zeros((h + pad * 2, w + pad * 2), dtype=np.uint8)
    core = np.zeros_like(M, dtype=bool); core[pad:pad + h, pad:pad + w] = m
    out = np.zeros_like(core)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1): out |= np.roll(np.roll(core, dy, 0), dx, 1)
    shadow = np.roll(np.roll(out, 1, 0), 1, 1)
    M[shadow] = 1; M[out] = 2; M[core] = 3
    big = np.repeat(np.repeat(M, scale, 0), scale, 1)
    H2, W2 = big.shape
    x0 = (OW - W2) // 2 + shake[0]; y0 = int(cy - H2 / 2) + shake[1]
    xs0, ys0 = max(0, x0), max(0, y0); xs1, ys1 = min(OW, x0 + W2), min(OH, y0 + H2)
    if xs1 <= xs0 or ys1 <= ys0: return
    sub = big[ys0 - y0: ys1 - y0, xs0 - x0: xs1 - x0]
    reg = img[ys0:ys1, xs0:xs1].astype(np.float32)
    cols = {1: (0, 0, 0), 2: (20, 14, 10), 3: (250, 236, 200)}
    for k, c in cols.items():
        sel = sub == k
        a = alpha * (0.55 if k == 1 else 1.0)
        reg[sel] = reg[sel] * (1 - a) + np.array(c, np.float32) * a
    img[ys0:ys1, xs0:xs1] = reg.astype(np.uint8)

# ---- frames
cache = {}
def src_frame(shot, t):
    s = SHOTS[shot]; n = s['frames']
    i = int(round(t * FPS)); i = max(3, min(n - 4, i))           # keep clear of the baked fades
    key = (shot, i)
    if key not in cache:
        if len(cache) > 64: cache.clear()
        cache[key] = np.asarray(Image.open(f'{FDIR}/s{shot:02d}/f{i:05d}.png').convert('RGB'))
    return cache[key]

def ease(k): k = min(1, max(0, k)); return k * k * (3 - 2 * k)

PREVIEW = os.environ.get('PREVIEW')                 # PREVIEW=<dir>: one still per cut (its middle) instead of the film
if PREVIEW:
    os.makedirs(PREVIEW, exist_ok=True)
    FRAMES = [int(((C[i]['t'] if i else -DELAY) + ((C[i + 1]['t'] if i + 1 < len(C) else END) - (C[i]['t'] if i else -DELAY)) * 0.6 + DELAY) * FPS) for i in range(len(C))]
    ONLY = os.environ.get('SHOTS')
    if ONLY: FRAMES = [f for i, f in enumerate(FRAMES) if str(C[i]['shot']) in ONLY.split(',')]
proc = None if PREVIEW else subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{OW}x{OH}', '-r', str(FPS), '-i', '-',
                         '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-pix_fmt', 'yuv420p', OUT], stdin=subprocess.PIPE)
NF = int(round(TOTAL * FPS))
ci = 0
for f in (FRAMES if PREVIEW else range(NF)):
    T = f / FPS - DELAY                                            # narration time
    while ci + 1 < len(C) and C[ci + 1]['t'] <= T: ci += 1
    c = C[ci]; t0 = c['t'] if ci > 0 else -DELAY
    t1 = C[ci + 1]['t'] if ci + 1 < len(C) else END
    lt = T - t0; k = ease(lt / max(0.01, t1 - t0))
    src_t = c['src'] + max(0, lt) * c.get('speed', 1.0)
    fr = src_frame(c['shot'], src_t)
    z = c['z']
    if 'punch' in c and lt >= c['punch'][0]: z = c['punch'][1]
    cx = c['c0'][0] + (c['c1'][0] - c['c0'][0]) * k; cy = c['c0'][1] + (c['c1'][1] - c['c0'][1]) * k
    # a slow handheld drift (output px), stronger the closer we are
    drift = (z - 4) * 2.2
    dx = drift * math.sin(T * 0.9 + ci) ; dy = drift * math.cos(T * 0.7 + ci * 1.3)
    # shakes: decaying random jolts in output px
    sx = sy = 0.0
    for (st, amp) in c.get('shake', []):
        u = lt - st
        if 0 <= u < 0.5:
            a = amp * (1 - u / 0.5) ** 2
            sx += a * math.sin(u * 83 + st * 7); sy += a * math.cos(u * 71 + st * 3)
    up = np.repeat(np.repeat(fr, z, 0), z, 1)                      # nearest, integer: square pixels
    UW, UH = IW * z, IH * z
    ox = int(round(cx * z - OW / 2 + dx + sx)); oy = int(round(cy * z - OH / 2 + dy + sy))
    ox = max(0, min(UW - OW, ox)); oy = max(0, min(UH - OH, oy))
    img = np.ascontiguousarray(up[oy:oy + OH, ox:ox + OW]).copy()
    # flashes: at the cut and at named beats
    fl = 0.0
    if c.get('flash') and lt < 0.2: fl = max(fl, 0.75 * (1 - lt / 0.2))
    for st in c.get('flash_at', []):
        u = lt - st
        if 0 <= u < 0.2: fl = max(fl, 0.7 * (1 - u / 0.2))
    if fl > 0: img = (img.astype(np.float32) * (1 - fl) + 255 * fl).astype(np.uint8)
    # beat numerals / title: slam in (bigger for 2 frames), shake, hold, cut out
    tx = c.get('text')
    if tx:
        s, ts, dur, ty = tx; u = lt - ts
        if 0 <= u < dur:
            base = 22 if len(s) <= 4 else 16 if len(s) <= 5 else 22 if s == 'ALCATRAZ' and False else 14
            sc = (base + (8 if u < 2 / FPS else 4 if u < 4 / FPS else 0)) * (2 if WIDE and len(s) <= 5 else 3 if WIDE else 2) // 2
            j = (int(10 * (1 - u / 0.35) * math.sin(u * 90)) if u < 0.35 else 0)
            draw_text(img, s, (ty / 480 * OH) if WIDE else ty * 4, sc, (j, -j // 2))
    # a quiet vignette-free frame edge: nothing. End: fade to black over the last second
    if T > TOTAL - DELAY - 1.0:
        a = min(1.0, (T - (TOTAL - DELAY - 1.0)))
        img = (img.astype(np.float32) * (1 - a)).astype(np.uint8)
    if PREVIEW: Image.fromarray(img).resize((OW // 4, OH // 4)).save(f'{PREVIEW}/c{ci:03d}_s{c["shot"]:02d}.png'); continue
    proc.stdin.write(img.tobytes())
    if f % 480 == 0: print('frame', f, 'cut', ci, flush=True)
if proc: proc.stdin.close(); proc.wait()
print('cuts', len(C), 'avg', round(TOTAL / len(C), 2), 's')
