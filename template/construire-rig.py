"""Prépare le « rig » de l'avatar parlant à partir des sprites de la planche :
- tête neutre agrandie + calques bouche (dents, ouverte) et yeux fermés, à la même taille ;
- têtes d'expression (clin d'œil, rire, surpris, sérieux) à la même largeur.
Sortie : template/avatar/rig/
Usage : python3 -I template/construire-rig.py
"""
from PIL import Image, ImageDraw, ImageFilter, ImageOps, ImageChops
import os

D = 'template/avatar/sprites/'
OUT = 'template/avatar/rig/'
os.makedirs(OUT, exist_ok=True)
S = 3  # agrandissement

def load(n): return Image.open(D + n + '.png').convert('RGBA')

def feather(p):
    m = Image.new('L', p.size, 0)
    ImageDraw.Draw(m).ellipse([p.width*0.1, p.height*0.1, p.width*0.9, p.height*0.9], fill=255)
    m = m.filter(ImageFilter.GaussianBlur(min(p.size)*0.08))
    p.putalpha(ImageChops.multiply(p.split()[3], m)); return p

head = load('tete-neutre'); head = head.resize((head.width*S, head.height*S), Image.LANCZOS)
head.save(OUT + 'tete.png')

def overlay(parts, name):
    layer = Image.new('RGBA', head.size, (0, 0, 0, 0))
    for sprite, cx, cy, w, mirror in parts:
        p = load(sprite)
        if mirror: p = ImageOps.mirror(p)
        h = int(p.height * w / p.width)
        p = feather(p.resize((int(w), h), Image.LANCZOS))
        layer.alpha_composite(p, (int(cx - w/2), int(cy - h/2)))
    layer.save(OUT + name + '.png')

# Coordonnées mesurées sur la tête neutre (avant agrandissement)
overlay([('bouche-sourire', 110*S, 184*S, 66*S, False)], 'bouche-dents')
overlay([('bouche-ouverte', 110*S, 184*S, 44*S, False)], 'bouche-ouverte')
overlay([('yeux-fermes', 66*S, 135*S, 60*S, True), ('yeux-fermes', 145*S, 125*S, 60*S, False)], 'yeux-fermes')

for n in ['tete-clin-oeil', 'tete-rire', 'tete-surpris', 'tete-serieux', 'tete-lunettes']:
    e = load(n); w = head.width; e = e.resize((w, int(e.height * w / e.width)), Image.LANCZOS)
    e.save(OUT + n + '.png')
print('✓ rig', head.size)
