"""Calcule l'ouverture de la bouche image par image (30 i/s) à partir de la voix off.
Sortie JSON : liste de niveaux 0 (fermée), 1 (dents), 2 (grande ouverte).
Usage : python3 -I template/levres.py audio/A-voix.mp3 template/videos/A-levres.json
"""
import sys, json, subprocess
import numpy as np

src, out = sys.argv[1], sys.argv[2]
FPS, SR = 30, 16000
raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', src, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'],
                     capture_output=True, check=True).stdout
x = np.frombuffer(raw, dtype=np.int16).astype(float) / 32768
hop = SR // FPS
rms = np.array([np.sqrt(np.mean(x[i:i+hop]**2)) if i+hop <= len(x) else 0 for i in range(0, len(x), hop)])
rms = np.convolve(rms, [0.25, 0.5, 0.25], mode='same')
ref = np.percentile(rms[rms > 0.005], 90) if (rms > 0.005).any() else 1
lv = []
for i, r in enumerate(rms):
    v = r / ref
    if v < 0.18: lv.append(0)
    elif v < 0.55: lv.append(1)
    else: lv.append(2 if i % 4 else 1)   # alterner un peu pour un rendu naturel
json.dump(lv, open(out, 'w'))
print('✓', out, len(lv), 'images')
