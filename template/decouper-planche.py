"""Découpe la planche de personnage en sprites PNG transparents (template/avatar/sprites/)."""
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
SRC='assets/planche/planche-personnage.png'; OUT='template/avatar/sprites/'
im=Image.open(SRC).convert('RGB'); a=np.asarray(im).astype(int)
mn=a.min(axis=2); sp=a.max(axis=2)-mn
white=(mn>246)&(sp<12)
m=Image.new('L',im.size,0); m.putdata((white.flatten()*255).tolist())
W,H=m.size
seeds=[(x,y) for x in range(0,W,6) for y in (0,H-1,326,876,1066,1240)]+[(x,y) for y in range(0,H,6) for x in (0,W-1)]
for s in seeds:
    if m.getpixel(s)==255: ImageDraw.floodfill(m,s,128)
bg=np.array(m)==128
# trous blancs fermés (entre bras/jambes) : gros blobs blancs non connectés
loose=(mn>238)&(sp<14)
m2=Image.new('L',im.size,0); m2.putdata(((loose&~bg).flatten()*255).tolist())
ys,xs=np.nonzero(np.array(m2)==255)
for y,x in zip(ys[::30],xs[::30]):
    if m2.getpixel((int(x),int(y)))==255:
        ImageDraw.floodfill(m2,(int(x),int(y)),100); blob=np.array(m2)==100
        n=blob.sum(); yy,xx=np.nonzero(blob)
        # garder les blancs du personnage (baskets, casque, yeux, dents) : on ne retire que les grands trous hors baskets
        if n>1500 and not (yy.mean()>790 and yy.mean()<871) : bg|=blob
        m2.putdata(np.where(blob,50,np.array(m2)).flatten().tolist())
A=Image.fromarray(np.where(bg,0,255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
rgba=im.convert('RGBA'); rgba.putalpha(A)
boxes={
 'tete-neutre':(11,13,225,319),'tete-clin-oeil':(230,13,430,319),'tete-rire':(432,13,634,319),
 'tete-lunettes':(636,13,840,319),'tete-surpris':(842,13,1042,319),'tete-serieux':(1045,13,1249,319),
 'pose-poches':(17,333,220,871),'pose-bras-croises':(230,333,390,871),'pose-accroupi-pointe':(391,333,640,871),
 'pose-shaka':(645,333,840,871),'pose-assis':(818,333,1080,871),'pose-dos':(1075,333,1245,871),
 'main-pouce':(13,887,140,1060),'main-paix':(175,887,280,1060),'main-pointe':(318,887,455,1060),
 'main-salut':(476,887,612,1060),'main-rock':(634,887,750,1060),'main-poing':(783,887,898,1060),
 'main-pointe-cote':(903,887,1045,1060),'main-coeur':(1045,887,1254,1060),
 'yeux-ouverts':(12,1074,150,1228),'yeux-fermes':(162,1074,308,1228),'yeux-ouverts-2':(321,1074,467,1228),
 'yeux-colere':(478,1074,623,1228),'bouche-sourire':(642,1074,770,1228),'bouche-neutre':(797,1074,925,1228),
 'bouche-ouverte':(967,1074,1069,1228),'bouche-langue':(1108,1074,1234,1228)}
for k,b in boxes.items():
    c=rgba.crop(b); bb=c.getbbox(); c=c.crop(bb) if bb else c
    c.save(OUT+k+'.png')
print(len(boxes),'sprites')

# Ne garder que le plus grand morceau de chaque sprite (retire les bouts des voisins)
import os
for f in os.listdir(OUT):
    if not f.endswith('.png'): continue
    s=Image.open(OUT+f); al=np.array(s.split()[3])
    mask=Image.new('L',s.size,0); mask.putdata(((al>40).flatten()*255).tolist())
    ys,xs=np.nonzero(np.array(mask)==255); best=None;bestn=0;lab=1
    for y,x in zip(ys[::20],xs[::20]):
        if mask.getpixel((int(x),int(y)))==255:
            ImageDraw.floodfill(mask,(int(x),int(y)),lab); comp=np.array(mask)==lab
            if comp.sum()>bestn: bestn=comp.sum(); best=comp
            lab+=1
            if lab>=255: break
    if best is None: continue
    keep=Image.fromarray((best*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))
    na=np.minimum(al,np.array(keep)); s.putalpha(Image.fromarray(na.astype(np.uint8)))
    s=s.crop(s.getbbox()); s.save(OUT+f)
print('nettoyé')
