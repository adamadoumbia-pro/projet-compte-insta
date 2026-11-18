"""Estime le moment où chaque mot est prononcé dans la voix off (sans service payant) :
on repère les passages parlés (hors silences) et on y répartit les mots selon leur longueur.
Usage : python3 -I template/aligner-mots.py voix.mp3 texte.txt sortie.json
Le texte peut contenir des repères {nom} : leur instant est enregistré dans "marks".
"""
import sys, json, re, subprocess

src, txt, out = sys.argv[1:4]
text = open(txt, encoding='utf-8').read()
text = re.sub(r'\[[^\]]*\]', ' ', text)              # retire les balises [excited] etc.
log = subprocess.run(['ffmpeg', '-hide_banner', '-i', src, '-af', 'silencedetect=noise=-38dB:d=0.18', '-f', 'null', '-'],
                     capture_output=True, text=True).stderr
dur = float(re.search(r'Duration: (\d+):(\d+):([\d.]+)', log).groups()[2]) + 60 * int(re.search(r'Duration: (\d+):(\d+)', log).group(2))
starts = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', log)]
ends = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', log)]
speech, cur = [], 0.0
for s, e in zip(starts, ends + [dur]):
    if s > cur + 0.05: speech.append([cur, s])
    cur = e
if cur < dur - 0.05: speech.append([cur, dur])
total = sum(b - a for a, b in speech)

tokens = re.findall(r'\{\w+\}|[^\s{}]+', text)
words = [t for t in tokens if not t.startswith('{')]
weights = [max(2, len(re.sub(r'\W', '', w))) + (2 if re.search(r'[.,:;!?…]$', w) else 0) for w in words]
W = sum(weights)

def at(pos):                                    # position dans le temps parlé -> temps réel
    for a, b in speech:
        if pos <= b - a: return a + pos
        pos -= b - a
    return speech[-1][1]

res, marks, acc, wi = [], {}, 0.0, 0
for t in tokens:
    if t.startswith('{'):
        marks[t[1:-1]] = round(at(acc * total / W), 3); continue
    s = at(acc * total / W); acc += weights[wi]; e = at(acc * total / W)
    res.append({'w': t, 's': round(s, 3), 'e': round(e, 3)}); wi += 1
json.dump({'words': res, 'marks': marks, 'duration': dur}, open(out, 'w'), ensure_ascii=False, indent=1)
print('✓', len(res), 'mots', marks)
