# "The Lamplighter's Waltz": an original theme for the game. Every sound is computed here, no recordings are used.
# 3/4 (sama'i darij pattern), D hijaz for the first theme, D bayati with a real quarter tone for the second.
import numpy as np, sys
from scipy.signal import lfilter, butter, sosfilt, fftconvolve
SR = 44100; R = np.random.default_rng(7); BEAT = 60 / 112
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def bp(x, a, b, n=2): return sosfilt(butter(n, [a, min(b, SR * .45)], 'band', fs=SR, output='sos'), x)
def lp(x, f, n=2): return sosfilt(butter(n, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, n=2): return sosfilt(butter(n, f, 'high', fs=SR, output='sos'), x)
# a plucked string: a burst of noise runs round a delay line and loses its highs on the way
def string(f, dur, t60, damp, bright, pos):
    n = int(dur * SR); P = SR / f; N = int(P - damp - .02); d = P - damp - N; x = np.zeros(n); L = int(P) + 1
    e = lp(R.uniform(-1, 1, L + 64), bright, 1)[64:]; x[:L] = e; k = max(1, int(P * pos)); x[k:k + L] -= e[:len(x[k:k + L])]
    g = 10 ** (-3 * P / SR / t60); fd = [1 - d, d]; lo = [1 - damp, damp]; a = np.zeros(N + 4); a[0] = 1; a[N:N + 3] -= g * np.convolve(fd, lo); y = lfilter([1], a, x)
    return y * np.minimum(1, (n - np.arange(n)) / (SR * .05))
memo = {}
def cached(kind, m, dur, fn):
    k = (kind, round(m * 4), round(dur, 1), int(R.integers(2))); 
    if k not in memo: y = fn(hz(m), max(.4, round(dur, 1))); memo[k] = y / (np.abs(y).max() + 1e-9)
    return memo[k]
def _oud(f, d):
    y = sum(string(f * c, d + .9, 1.5, .5, 2600, .2) for c in (.9991, 1.0009)); b = y * .55 + bp(y, 90, 190) * .9 + bp(y, 260, 520) * .7; t = np.arange(int(.03 * SR)) / SR; b[:len(t)] += lp(R.normal(size=len(t)), 1800) * np.exp(-t * 190) * np.abs(b).max() * .5; return hp(lp(b, 4200), 55)
def _qanun(f, d):
    y = sum(string(f * c, d + 1.4, 2.4, .28, 8500, .09) for c in (.9988, 1, 1.0013)); return hp(y, 160) + bp(y, 700, 2400) * .5
def _cel(f, d):
    t = np.arange(int((d + 1.6) * SR)) / SR; y = sum(a * np.sin(2 * np.pi * f * k * t + p) * np.exp(-t * q) for k, a, q, p in ((1, 1, 2.6, 0), (2.003, .22, 4, 1), (4.01, .34, 6.5, 2), (6.8, .08, 14, 0), (10.9, .05, 22, 1))); return y * np.minimum(1, t * 900)
oud, qan, cel = (lambda m, d: cached('o', m, d, _oud)), (lambda m, d: cached('q', m, d, _qanun)), (lambda m, d: cached('c', m, d, _cel))
def drum(kind):
    t = np.arange(int(.5 * SR)) / SR; z = R.normal(size=len(t))
    if kind == 'D': return np.sin(2 * np.pi * (78 * t + 46 * (1 - np.exp(-t * 30)) / 30 * 1.4)) * np.exp(-t * 9) + lp(z, 500) * np.exp(-t * 60) * .6
    if kind == 'T': return (bp(z, 700, 3800) * np.exp(-t * 55) + np.sin(2 * np.pi * 410 * t) * np.exp(-t * 38) * .5 + np.sin(2 * np.pi * 655 * t) * np.exp(-t * 48) * .35)
    if kind == 'k': return bp(z, 1500, 5200) * np.exp(-t * 85)
    return bp(z, 6500, 12500) * (np.exp(-t * 26) + .4 * np.exp(-t * 9)) * (1 + .6 * np.sin(2 * np.pi * 31 * t)) # riq jingles
DR = {k: [(lambda y: y / np.abs(y).max())(drum(k)) for _ in range(4)] for k in 'DTkj'}
class Mix:
    def __init__(s, sec): s.n = int(sec * SR); s.dry = np.zeros((2, s.n)); s.wet = np.zeros((2, s.n))
    def add(s, y, t, g, pan=0., wet=.3):
        i = int((t) * SR); 
        if i < 0 or i >= s.n: return
        y = y[:s.n - i]; l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        for c, q in ((0, l), (1, r)): s.dry[c, i:i + len(y)] += y * g * q; s.wet[c, i:i + len(y)] += y * g * q * wet
D, Eb, Fs, G, A, Bb, C, d, eb = 62, 63, 66, 67, 69, 70, 72, 74, 75; Q, F = 63.5, 65
TA = [(A,1.5),(Bb,.5),(A,1), (Fs,2),(G,1), (A,1),(d,1),(C,1), (Bb,2),(A,1), (G,1.5),(A,.5),(G,1), (Fs,1),(Eb,1),(Fs,1), (G,1),(Fs,.5),(Eb,.5),(D,1), (Eb,3),
      (A,1.5),(Bb,.5),(A,1), (Fs,2),(G,1), (A,1),(d,1),(C,1), (eb,2),(d,1), (C,1),(Bb,1),(A,1), (Bb,.5),(A,.5),(G,1),(Fs,1), (Eb,1.5),(Fs,.5),(Eb,1), (D,3)]
RA = [50, 50, 43, 43, 43, 50, 48, 51, 50, 50, 43, 48, 48, 43, 51, 50]
TB = [(D,1),(Q,1),(F,1), (G,2),(F,.5),(Q,.5), (F,1.5),(G,.5),(A,1), (G,3), (A,1),(Bb,1),(C,1), (Bb,1.5),(A,.5),(G,1), (F,1),(G,.5),(F,.5),(Q,1), (D,3),
      (A,1.5),(C,.5),(d,1), (C,2),(Bb,1), (A,1),(Bb,.5),(A,.5),(G,1), (A,3), (G,1),(F,1),(Q,1), (F,1.5),(Q,.5),(D,1), (Q,1),(60,1),(Q,1), (D,3)]
RB = [50, 43, 50, 43, 45, 43, 48, 50, 50, 48, 43, 45, 43, 50, 48, 50]
# the night opens: long notes over broken chords that slide by half steps
TC = [(A,3), (A,2),(Bb,1), (C,3), (Bb,2),(A,1), (G,3), (G,2),(A,1), (Bb,2),(G,1), (A,3), (d,3), (d,2),(eb,1), (d,2),(C,1), (Bb,3), (C,1),(Bb,1),(G,1), (Fs,2),(G,1), (Fs,1.5),(Eb,.5),(Fs,1), (D,3)]
CC = [(50,57,62,65),(50,58,62,67),(48,55,60,63),(46,53,58,62),(43,50,55,58),(43,51,55,60),(43,50,58,62),(45,52.0,57,61),(50,57,62,66),(51,58,63,67),(48,55,60,63),(43,50,55,58),(48,55,60,63),(50,57,60,66),(51,58,63,66),(50,57,62,66)]
fs5 = 78
# third theme: a hora (zhok), the slow limping dance of klezmer weddings
TK = [(d,1.5),(C,.5),(Bb,1), (A,2),(Bb,.5),(A,.5), (G,.5),(A,.5),(Bb,1),(A,1), (Fs,3), (G,1),(Fs,.5),(Eb,.5),(Fs,1), (A,2),(G,1), (Fs,.5),(G,.5),(Fs,.5),(Eb,.5),(D,1), (Eb,3),
      (fs5,1),(eb,.5),(d,.5),(eb,1), (d,2),(C,1), (Bb,.5),(C,.5),(d,1),(C,1), (A,3), (Bb,1),(A,.5),(G,.5),(A,1), (G,1),(Fs,.5),(Eb,.5),(Fs,1), (Eb,1),(D,.5),(Eb,.5),(Fs,1), (D,3)]
RK = [50, 50, 43, 50, 43, 50, 50, 48, 50, 43, 43, 50, 43, 48, 48, 50]
FORM = [('I', 8), ('A1', 16), ('B1', 16), ('K1', 16), ('A2', 16), ('K2', 16), ('C', 16), ('A3', 16), ('O', 8)]; BARS = sum(b for _, b in FORM); LEN = BARS * 3 * BEAT
M = Mix(LEN + 6); at = lambda b: b * 3 * BEAT + .15; hum = lambda s=.007: R.normal() * s
def play(T, bar, inst, g, pan, oct=0, wet=.35, orn=None, upto=1e9):
    t = 0
    for m, b in T:
        if t >= upto * 3: break
        T0 = at(bar) + t * BEAT + hum(); v = g * (1.08 if t % 3 == 0 else .92) * (1 + R.normal() * .06)
        if orn == 'oud' and b >= 1 and R.random() < .45: M.add(inst(m + oct + (1 if m in (D, Eb, A, Q) else -1 if m == d else 2), .3), T0 - .075, v * .4, pan, wet)
        M.add(inst(m + oct, b * BEAT), T0, v, pan, wet)
        if orn == 'oud' and b >= 2: # risha: a quick run on the long note
            for k in range(3, int(b * 4)): M.add(inst(m + oct, .3), T0 + k * BEAT / 4 + hum(.004), v * (.32 + .08 * (k % 2)), pan, wet)
        if orn == 'qanun':
            M.add(inst(m + oct - 12, b * BEAT), T0 + BEAT * .25, v * .4, pan - .15, wet)
            if b >= 2:
                for k in range(4, int(b * 6)): M.add(inst(m + oct, .4), T0 + k * BEAT / 6 + hum(.004), v * .3 * (1.2 - k / (b * 8)), pan + .1 * (-1) ** k, wet)
        t += b
# the ney is one unbroken breath: pitch glides, vibrato grows on long notes, air is always heard
def ney(T, bar, g, pan, oct=0, upto=1e9):
    tot = min(sum(b for _, b in T), upto * 3) * BEAT + .6; n = int(tot * SR); f = np.zeros(n); a = np.zeros(n); t = 0
    for m, b in T:
        if t >= upto * 3: break
        i, j = int(t * BEAT * SR), min(n, int((t + b) * BEAT * SR)); L = j - i; u = np.arange(L) / SR; f[i:j] = m + oct + .16 * np.clip((u - .25) * 2.2, 0, 1) * np.sin(2 * np.pi * 5.1 * u); a[i:j] = np.minimum(1, .5 + u / .09) * (1 if b < 2 else 1 - .3 * np.clip((u - L / SR + .5) / .5, 0, 1)); t += b
    e = min(n, int(t * BEAT * SR)); f[e:] = f[e - 1]; al = 1 - np.exp(-1 / (.028 * SR)); f0 = f[0]; f = lfilter([al], [1, al - 1], f, zi=[f0 * (1 - al)])[0]; a = lfilter([al], [1, al - 1], a); ph = 2 * np.pi * np.cumsum(hz(f)) / SR; no = R.normal(size=n)
    y = np.sin(ph) + .34 * np.sin(2 * ph + .4) + .2 * np.sin(3 * ph + 1) + .05 * np.sin(4 * ph); y *= 1 + .05 * lp(no, 14) / .02 * .3; air = bp(no, 900, 5200) * .22 + bp(no, 380, 900) * .16; y = np.tanh((y + air) * a * .8); M.add(hp(y, 180), at(bar), g, pan, .75)
# clarinet and violin of a klezmer band: they slide into notes, break them off with a small sob (krekhts) and lean on the hijaz scale, which this music calls freygish
def reed(T, bar, g, pan, oct=0, kind='cl', upto=1e9):
    tot = min(sum(b for _, b in T), upto * 3) * BEAT + .5; n = int(tot * SR); f = np.zeros(n); a = np.zeros(n); t = 0; prev = None
    for q, (m, b) in enumerate(T):
        if t >= upto * 3: break
        i, j = int(t * BEAT * SR), min(n, int((t + b) * BEAT * SR)); L = j - i; u = np.arange(L) / SR; D_ = L / SR; v = 5.6 if kind == 'cl' else 6.1
        p = np.full(L, m + oct, float) + (.1 if kind == 'cl' else .22) * np.clip((u - .18) * 3, 0, 1) * np.sin(2 * np.pi * v * u + .4)
        if b >= 1.5: p -= .9 * np.exp(-u / .05) # scoop from below
        if b >= 1 and q % 3 == 1: p += np.where((u > .02) & (u < .085), 1.4, 0) # quick mordent
        e = np.minimum(1, .45 + u / (.03 if kind == 'cl' else .07))
        if b >= 1 and q % 4 in (0, 3): z = D_ - .1; p += np.where((u > z) & (u < z + .05), 2.2, 0); e *= np.where((u > z - .03) & (u < z), .35, 1) * np.where(u > z + .05, .15, 1)
        f[i:j] = p; a[i:j] = e * (.86 + .14 * np.sin(np.pi * u / D_)); t += b
    e = min(n, int(t * BEAT * SR)); f[e:] = f[e - 1]; al = 1 - np.exp(-1 / (.011 * SR)); f = lfilter([al], [1, al - 1], f, zi=[f[0] * (1 - al)])[0]; al = 1 - np.exp(-1 / (.012 * SR)); a = lfilter([al], [1, al - 1], a); ph = 2 * np.pi * np.cumsum(hz(f)) / SR; no = R.normal(size=n)
    if kind == 'cl':
        y = sum(c * np.sin(h * ph + h) for h, c in ((1, 1), (2, .06), (3, .52), (4, .09), (5, .3), (6, .08), (7, .16), (8, .06), (9, .09), (11, .05))); y = (y + bp(no, 1500, 6000) * .035) * a; y = y + bp(y, 1100, 1900) * .5; y = lp(y, 6500)
    else:
        y = sum(np.sin(h * ph + .3 * h * h) / h * (1 + .3 * (h % 2)) for h in range(1, 15)) + bp(no, 1800, 7000) * .09; y = y * a; y = y * .5 + bp(y, 260, 330) * .8 + bp(y, 430, 620) * .9 + bp(y, 1900, 3300) * .8; y = lp(y, 8000)
    M.add(hp(y, 130) * .62, at(bar), g, pan, .42)
def pad(notes, bar, bars, g):
    n = int((bars * 3 * BEAT + 1.2) * SR); t = np.arange(n) / SR; e = np.minimum(1, t / 1.1) * np.minimum(1, (t[-1] - t) / 1.2)
    for m in notes:
        for s in (-1, 1):
            y = np.zeros(n)
            for k in range(3): fr = hz(m) * (1 + R.normal() * .0022); p = 2 * np.pi * (fr * t + .0016 * fr * np.sin(2 * np.pi * (4.6 + k * .4) * t + R.uniform(0, 6)) / 5) + R.uniform(0, 6); y += sum(np.sin(p * h) / h ** 1.35 for h in range(1, 9))
            M.add(lp(y, 1500) * e, at(bar), g, s * .6, .6)
def beat(bar, lev, full):
    P = [('D', 0, 1), ('T', 1, .62), ('T', 2, .7)] + ([('k', .5, .3), ('k', 1.5, .34), ('k', 2.5, .4)] if full else []) + ([('D', 1.5, .45), ('k', 2.75, .3)] if full and bar % 4 == 3 else [])
    for k, b, v in P: M.add(DR[k][R.integers(4)], at(bar) + b * BEAT + hum(.004), lev * v * (1 + R.normal() * .07), .12 if k != 'D' else 0, .16)
    if full:
        for b in (0, 1, 1.5, 2, 2.5): M.add(DR['j'][R.integers(4)], at(bar) + b * BEAT + hum(.004), lev * (.17 if b % 1 else .24), -.35, .2)
def oompah(bar, r, g, inst=oud): # bass on one, fifth and octave after it
    for b, m, v in ((0, r - 12 if r > 47 else r, 1), (1, r + 7, .5), (2, r + 12, .45)): M.add(inst(m, .9), at(bar) + b * BEAT + hum(), g * v, .25 if inst is oud else -.3, .2)
def glint(bar, up=True):
    for i, m in enumerate([74, 75, 78, 79, 81, 82, 84, 86, 87, 90][::1 if up else -1]): M.add(cel(m + 12 if m < 80 else m, .3), at(bar) + 1.2 * BEAT + i * .052, .05, -.5 + i * .1, .8)
b = 0
for name, n in FORM:
    if name == 'I': play(TA, b, cel, .17, -.1, 12, .7, upto=8); [pad((38, 50, 57), b + 4, 4, .010)]; [M.add(oud(38, 2), at(b + k), .22, .2, .4) for k in (0, 4, 6)]; ney([(D, 6)], b + 6, .05, .3, 0)
    if name in ('A1', 'A2', 'A3'):
        full = name != 'A1'; play(TA, b, qan, .34 if name != 'A2' else .26, -.25, 0 if name == 'A1' else 12 if name == 'A3' else 0, .35, 'qanun')
        if name != 'A1': play(TA, b, cel, .1, .1, 12, .6)
        if name == 'A2': ney([(D,3),(D,3),(F+1,3),(G,3),(Bb,3),(A,3),(G,3),(G,3),(D,3),(D,3),(F+1,3),(G,3),(A,3),(G,3),(G,3),(Fs,3)], b, .055, .35, 0)
        if name == 'A3': ney(TA, b, .075, .3, 12); play(TA, b, oud, .17, .3, -12, .25, 'oud')
        for k in range(16): oompah(b + k, RA[k], .36); beat(b + k, .26 if full else .16, full)
        for k in range(0, 16, 4): pad({'A1': (50, 57), 'A2': (50, 57, 62), 'A3': (38, 50, 57, 62)}[name], b + k, 4, .009 if name != 'A3' else .012)
        if name == 'A3': reed(TA, b, .11, -.3, 0, 'cl'); reed([(D,3),(D,3),(Eb,3),(G,3),(Bb,3),(A,3),(G,3),(G,3),(D,3),(Fs,3),(G,3),(G,3),(A,3),(G,3),(G,3),(Fs,3)], b, .06, .45, 0, 'vl')
        glint(b + 7); glint(b + 15, False)
    if name in ('K1', 'K2'):
        if name == 'K1': reed(TK, b, .15, -.1, 0, 'cl'); reed([(D,3),(D,3),(Eb,3),(D,3),(Eb,3),(D,3),(D,3),(60,3)], b + 8, .05, .4, 0, 'vl')
        else: reed(TK, b, .13, .3, 0, 'vl'); reed(TK, b, .075, -.3, -12, 'cl'); play(TK, b, qan, .13, -.45, 12, .4)
        for k in range(16): # the limp: one ... three
            q = RK[k]; M.add(oud(q - 12 if q > 47 else q, 1), at(b + k) + hum(), .4, .2, .2)
            for m in (q + 7, q + 12, q + (16 if q == 50 else 15)): M.add(qan(m, .35), at(b + k) + 2 * BEAT + hum(), .1, -.35, .25); M.add(oud(m, .3), at(b + k) + 2 * BEAT + hum(), .09, .35, .2)
            for kk, o, v in (('D', 0, 1), ('T', 2, .75), ('k', 2.5, .3), *((('k', 1, .25), ('k', 1.5, .3)) if name == 'K2' else ())): M.add(DR[kk][R.integers(4)], at(b + k) + o * BEAT + hum(.004), .24 * v, 0 if kk == 'D' else .12, .16)
            M.add(DR['j'][R.integers(4)], at(b + k) + 2 * BEAT + hum(.004), .055, -.35, .2)
        for k in range(0, 16, 4): pad((38, 50, 57), b + k, 4, .009)
        if name == 'K2': glint(b + 15)
    if name in ('B1', 'B2'):
        if name == 'B1': ney(TB, b, .085, .1, 12); [M.add(qan(RB[k] + 12 + o, .8), at(b + k) + q * BEAT + hum(), .075, -.4, .4) for k in range(16) for q, o in ((.5, 0), (1, 7), (1.5, 12), (2, 7), (2.5, 0))]
        else: play(TB, b, oud, .42, .05, 0, .28, 'oud'); play(TB, b, qan, .1, -.4, 12, .4); ney([(G,12),(A,9),(G,3),(D+12,6),(A,6),(G,9),(D,3)], b, .04, .4, 0)
        for k in range(16): oompah(b + k, RB[k], .24 if name == 'B1' else .2, oud); beat(b + k, .16 if name == 'B1' else .27, True)
        for k in range(0, 16, 4): pad((38, 50, 57), b + k, 4, .010)
    if name == 'C':
        ney(TC, b, .08, .15, 12, 8); play(TC, b, cel, .09, -.2, 12, .8)
        t = 0; H = []
        for m, q in TC:
            if t >= 24: H.append((m, q))
            t += q
        play(H, b + 8, oud, .3, .1, 0, .3, 'oud'); ney([(m, q) for m, q in H], b + 8, .06, .35, 12)
        for k in range(16):
            c = CC[k]; pad(c, b + k, 1, .008); M.add(oud(c[0] - 12 if c[0] > 47 else c[0], 1.6), at(b + k), .28, .2, .3); ar = [c[0], c[1], c[2], c[3], c[2] + 12, c[3] + 12, c[2] + 12, c[3], c[2], c[1], c[2], c[1]]
            for i, m in enumerate(ar): M.add(qan(m + 12, .5), at(b + k) + i * BEAT / 4 + hum(.004), .075 * (1.2 if i % 4 == 0 else .9), -.45 + .06 * i, .5)
            if k >= 8: beat(b + k, .1 + .012 * (k - 8), k > 11)
        glint(b + 7); glint(b + 15)
    if name == 'O': play(TA[-15:], b, cel, .16, 0, 12, .7); play(TA[-15:], b, oud, .14, .2, -12, .3); [oompah(b + k, RA[8 + k], .2) for k in range(7)]; pad((38, 50, 57), b, 8, .009); M.add(oud(38, 3), at(b + 7), .3, .1, .4)
    b += n
n = int(3.0 * SR); t = np.arange(n) / SR; out = M.dry
for c in range(2): ir = lp(R.normal(size=n), 5200, 1) * np.exp(-t * 2.5) * np.minimum(1, t / .012); ir = np.concatenate([np.zeros(int(.022 * SR)), ir]); ir /= np.sqrt((ir ** 2).sum()); out[c] = out[c] + fftconvolve(M.wet[c], ir)[:M.n] * .95
out = np.stack([hp(c, 38) for c in out]); out /= np.percentile(np.abs(out), 99.9); out = np.tanh(out * .85) * .82; k = int(LEN * SR); tail = out[:, k:].copy(); tail *= np.linspace(1, 0, tail.shape[1]) ** 1.5; out = out[:, :k]; out[:, :tail.shape[1]] += tail  # the last echo rings over the first bars, so the piece loops without a seam
from scipy.io import wavfile; wavfile.write(sys.argv[1], SR, (np.clip(out, -1, 1) * 32767).astype(np.int16).T); print('seconds', LEN, 'bars', BARS)
