"""Génère une musique de fond synthwave originale (libre de droits, créée par ce script).
Usage : python3 template/musique-synthwave.py <durée_en_secondes> <sortie.wav>
"""
import sys, wave
import numpy as np

SR = 44100
BPM = 100
BEAT = 60 / BPM
dur = float(sys.argv[1]) if len(sys.argv) > 1 else 40
out = sys.argv[2] if len(sys.argv) > 2 else 'musique.wav'
n = int(SR * dur)
t = np.arange(n) / SR
mix = np.zeros(n)

def note(f): return 440 * 2 ** ((f - 69) / 12)

def lowpass(x, a):
    y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x):
        acc += a * (v - acc); y[i] = acc
    return y

def env(length, a=0.01, r=0.3):
    e = np.ones(length)
    na, nr = int(a * SR), int(r * SR)
    e[:na] = np.linspace(0, 1, na)
    if nr < length: e[-nr:] *= np.linspace(1, 0, nr)
    return e

# Accords : Lam - Fa - Do - Sol (2 mesures chacun)
chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
bar = 4 * BEAT
seg = int(2 * bar * SR)
for i in range(0, n, seg):
    c = chords[(i // seg) % 4]
    L = min(seg, n - i); tt = np.arange(L) / SR
    pad = sum(((tt * note(m) * d) % 1 * 2 - 1) for m in c for d in (1.0, 1.004))
    pad = lowpass(pad, 0.04) * env(L, 0.4, 0.6)
    mix[i:i+L] += pad * 0.05
    # basse en croches
    step = int(BEAT / 2 * SR)
    for k in range(0, L, step):
        l = min(step, L - k); tk = np.arange(l) / SR
        b = ((tk * note(c[0] - 12)) % 1 * 2 - 1)
        mix[i+k:i+k+l] += lowpass(b, 0.08) * env(l, 0.005, 0.12) * 0.18

# Batterie
beat = int(BEAT * SR)
for k in range(0, n, beat):
    idx = k // beat
    l = min(int(0.35 * SR), n - k); tk = np.arange(l) / SR
    kick = np.sin(2 * np.pi * (50 + 90 * np.exp(-tk * 30)) * tk) * np.exp(-tk * 9)
    mix[k:k+l] += kick * 0.5
    if idx % 2 == 1:
        sn = np.random.default_rng(idx).uniform(-1, 1, l) * np.exp(-tk * 14)
        mix[k:k+l] += lowpass(sn, 0.35) * 0.18
    h = k + beat // 2
    if h < n:
        lh = min(int(0.05 * SR), n - h)
        hat = np.random.default_rng(idx + 999).uniform(-1, 1, lh) * np.exp(-np.arange(lh) / SR * 80)
        mix[h:h+lh] += (hat - lowpass(hat, 0.5)) * 0.12

# Fondu entrée / sortie et normalisation
fade = int(1.0 * SR)
mix[:fade] *= np.linspace(0, 1, fade); mix[-fade*2:] *= np.linspace(1, 0, fade*2)
mix = mix / np.max(np.abs(mix)) * 0.9
data = (np.stack([mix, mix], axis=1) * 32767).astype(np.int16)
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(data.tobytes())
print('✓', out, dur, 's')
