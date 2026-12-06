# Synthesised score + sound design for the Alcatraz film (numpy only). Writes audio/bed.wav (stereo 44.1 kHz).
import numpy as np, json, wave

SR = 44100
T = 266.0
N = int(SR * T)
rng = np.random.default_rng(7)
t = np.arange(N) / SR
L = np.zeros(N); R = np.zeros(N)

def shaped_noise(n, slope=2.0, lo=20, hi=8000, seed=1):
    g = np.random.default_rng(seed)
    spec = (g.standard_normal(n // 2 + 1) + 1j * g.standard_normal(n // 2 + 1))
    f = np.fft.rfftfreq(n, 1 / SR); f[0] = 1
    spec *= 1 / f ** (slope / 2)
    spec[(f < lo) | (f > hi)] = 0
    x = np.fft.irfft(spec, n)
    return x / (np.abs(x).max() + 1e-9)

def env(a, b, fade=1.0):
    """0..1 window over [a, b] seconds with fades"""
    e = np.clip((t - a) / fade, 0, 1) * np.clip((b - t) / fade, 0, 1)
    return e

def add(x, at, gain=1.0, pan=0.0):
    i = int(at * SR); x = x[: max(0, N - i)]
    L[i:i + len(x)] += x * gain * (1 - pan) ** 0.5 / 1.0
    R[i:i + len(x)] += x * gain * (1 + pan) ** 0.5 / 1.0

shots = {x['i']: x for x in json.load(open('shots.json'))}
cuts = json.load(open('out/cuts.json'))                         # the dynamic edit (tools/edit.py), video time
bay = [(c['start'], c['end']) for c in cuts if shots[c['shot']]['mod'] == 'island']

# ---- ocean: brown noise with slow swells, only on the bay shots (and faint under the final cell)
ocean = shaped_noise(N, 2.0, 30, 2500, 3)
swell = 0.6 + 0.4 * np.sin(2 * np.pi * t / 7.3) * np.sin(2 * np.pi * t / 3.1 + 1)
oe = np.zeros(N)
for a, b in bay: oe = np.maximum(oe, env(a - 0.05, b + 0.05, 0.08))
storm = env(231, 236.12, 0.3) + env(243.52, 249.5, 0.3)
o = ocean * swell * (oe * 0.16 + storm * 0.06)
L += o; R += np.roll(o, 900)

# ---- room tone in the cellhouse: dark hum
hum = shaped_noise(N, 1.0, 60, 400, 5) * 0.03 * (1 - oe)
L += hum; R += hum

# ---- drone score: low strings-like chord that darkens, tightens in the escape, opens at the end
def tone(freq, amp, detune=0.0):
    ph = 2 * np.pi * freq * t + 0.3 * np.sin(2 * np.pi * 0.11 * t)
    s = np.sin(ph) + 0.35 * np.sin(2 * ph + 0.4) + 0.15 * np.sin(3 * ph)
    return s * amp

base = np.full(N, 1.0)
tension = np.clip((t - 140) / 10, 0, 1) * np.clip((190 - t) / 6, 0, 1)
resolve = np.clip((t - 252) / 4, 0, 1)
dark = 1 - resolve
drone = (tone(55, 0.05) + tone(82.41, 0.03) + tone(65.41, 0.025) * dark + tone(69.3, 0.025) * resolve
         + tone(110, 0.012 + 0.02 * tension) * (0.6 + 0.4 * np.sin(2 * np.pi * 2.0 * t)) * (tension > 0)
         + tone(164.8, 0.02) * resolve + tone(138.6, 0.018) * resolve)
breath = 0.7 + 0.3 * np.sin(2 * np.pi * t / 11)
drone *= breath * np.clip(t / 3, 0, 1) * np.clip((T - t) / 4, 0, 1)
L += drone; R += drone * 0.95

# soft pulse (a ticking clock) under the plan and the escape
tick_e = env(95.5, 145, 2) * 0.5 + env(145, 187, 1) * 1.0
click = np.exp(-np.arange(int(0.03 * SR)) / (0.004 * SR)) * np.sin(2 * np.pi * 1800 * np.arange(int(0.03 * SR)) / SR)
bpm = 1.0
for k in range(int(T / bpm)):
    at = k * bpm
    g = tick_e[min(N - 1, int(at * SR))]
    if g > 0.01: add(click, at, 0.05 * g, 0.3 if k % 2 else -0.3)

# sparse piano-ish notes at story beats
def pluck(f, dur=2.5):
    n = int(dur * SR); x = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * x) + 0.4 * np.sin(4 * np.pi * f * x) + 0.2 * np.sin(6 * np.pi * f * x)) * np.exp(-x * 2.2)
for at, f in [(7.6, 220), (17.7, 196), (21.6, 174.6), (39.6, 164.8), (46.1, 220), (60.8, 196), (118.5, 174.6), (151.9, 164.8),
              (172.1, 146.8), (205.0, 220), (212.5, 261.6), (222.3, 329.6), (236.1, 196), (256.4, 220), (258.5, 277.2), (260.5, 329.6)]:
    add(pluck(f), at, 0.06)

# ---- sound effects
def burst(dur, f_lo, f_hi, decay, seed):
    n = int(dur * SR); x = shaped_noise(max(n, 2048), 1.0, f_lo, f_hi, seed)[:n]
    return x * np.exp(-np.arange(n) / (decay * SR))
def thump(f, dur, decay):
    n = int(dur * SR); x = np.arange(n) / SR
    return np.sin(2 * np.pi * f * x * (1 - 0.3 * x / dur)) * np.exp(-x / decay)

slam = burst(1.6, 80, 3000, 0.25, 9) * 0.8 + thump(60, 1.6, 0.25)
add(slam, 16.46, 0.35)                                            # the gate
add(burst(0.25, 2000, 9000, 0.03, 11), 46.5, 0.15); add(burst(0.25, 2000, 9000, 0.03, 12), 52.78, 0.15)   # camera flashes
for k in range(int(9.1 / 0.7)): add(burst(0.18, 1500, 7000, 0.05, 20 + k), 76.86 + k * 0.7 + 0.25, 0.05)   # the spoon scraping
for k in range(7): add(burst(0.08, 300, 2000, 0.02, 40 + k), 105.3 + k * 0.2, 0.035)                       # kneading
add(burst(6.0, 3000, 12000, 3.5, 13) * env(0, 6, 0.6)[:int(6 * SR)], 133.7, 0.05)                          # steam hiss
for k in range(6): add(burst(0.4, 150, 1200, 0.12, 60 + k), 141.6 + k * 0.63, 0.06)                        # bellows
for i in range(4): add(thump(90, 0.6, 0.08) + burst(0.6, 200, 2000, 0.05, 70 + i), 149.36 + i * 0.45, 0.25)   # lights off
add(thump(140, 0.5, 0.1), 176.47, 0.3)                            # the head hits the floor
for k in range(6): add(thump(220 - k * 15, 0.25, 0.05), 176.72 + k * 0.28, 0.12 * (1 - k / 7))             # and rolls
sir_t = np.arange(int(6.6 * SR)) / SR
siren = np.sin(2 * np.pi * np.cumsum(700 + 350 * np.sin(2 * np.pi * sir_t / 1.5)) / SR) * env(0, 6.4, 0.2)[:len(sir_t)]
add(siren, 180.86, 0.07); add(np.roll(siren, 3000), 180.86, 0.04, 0.5)
add(slam * 0.7, 204.38, 0.3)                                      # the stamp
for k in range(14): add(np.sin(2 * np.pi * 1320 * np.arange(int(0.06 * SR)) / SR) * 0.5, 223.34 + k * 0.45, 0.03)   # scan beeps
add(np.sin(2 * np.pi * 880 * np.arange(int(0.5 * SR)) / SR) * np.exp(-np.arange(int(0.5 * SR)) / (0.2 * SR)), 229.74, 0.06)

# ---- the edit's own punctuation: a soft whoosh into every cut, a sub-boom on every hit (shake / flash / title slam)
whoosh = burst(0.35, 400, 6000, 0.2, 90)
whoosh *= np.clip(np.arange(len(whoosh)) / (0.25 * SR), 0, 1) ** 2
named = [16.46, 46.5, 52.78, 149.36, 176.47, 180.86, 204.38]
for i, c in enumerate(cuts[1:]):
    add(whoosh, max(0, c['start'] - 0.3), 0.025, 0.4 if i % 2 else -0.4)
boom = thump(48, 1.2, 0.35); boom[:int(0.5 * SR)] += burst(0.5, 60, 1500, 0.06, 91) * 0.6
for c in cuts:
    for h in c['hits']:
        if any(abs(h - n) < 0.2 for n in named): continue
        add(boom, h, 0.22)

# accordion: a slow waltz in the music-hour shot (reedy saw with tremolo)
def reed(f, dur):
    n = int(dur * SR); x = np.arange(n) / SR
    s = sum(np.sin(2 * np.pi * f * h * x) / h for h in range(1, 7)) * (1 + 0.15 * np.sin(2 * np.pi * 5.5 * x))
    a = np.clip(x / 0.05, 0, 1) * np.clip((dur - x) / 0.1, 0, 1)
    return s * a
mel = [(0, 293.7, 0.9), (1, 329.6, 0.45), (1.5, 349.2, 0.45), (2, 329.6, 0.9), (3, 293.7, 0.9), (4, 261.6, 0.45), (4.5, 293.7, 0.45), (5, 329.6, 1.4),
       (6.5, 220, 0.9), (7.5, 261.6, 0.45), (8, 293.7, 1.6)]
for at, f, d in mel: add(reed(f, d), 85.62 + 0.3 + at, 0.035)
for k in range(9): add(reed(146.8 if k % 3 == 0 else 220, 0.3), 85.62 + 0.3 + k, 0.02)

mix = np.stack([L, R], 1)
mix /= max(1.0, np.abs(mix).max() / 0.7)
pcm = (mix * 32767).astype(np.int16)
with wave.open('audio/bed.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('wrote audio/bed.wav', pcm.shape)
