import sys
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
T2=int(sys.argv[1]); out_path=sys.argv[2]
im=Image.open('assets/avatar-base.png').convert('RGB')
a=np.asarray(im).astype(int)
mn=a.min(axis=2); sp=a.max(axis=2)-mn
loose=(mn>228)&(sp<18); mid=(mn>T2)&(sp<10)
Y=np.arange(a.shape[0])[:,None]
white=np.where(Y<1345,loose,mid)
m=Image.new('L',im.size,0); m.putdata((white.flatten()*255).tolist())
W,H=m.size
for s in [(x,y) for x in range(0,W,8) for y in (0,H-1)]+[(x,y) for y in range(0,H,8) for x in (0,W-1)]:
    if m.getpixel(s)==255: ImageDraw.floodfill(m,s,128)
bg=np.array(m)==128
cand=loose&~bg&(Y>800)
m2=Image.new('L',im.size,0); m2.putdata((cand.flatten()*255).tolist())
ys,xs=np.nonzero(cand)
for y,x in zip(ys[::40],xs[::40]):
    if m2.getpixel((int(x),int(y)))==255:
        ImageDraw.floodfill(m2,(int(x),int(y)),100)
        blob=np.array(m2)==100
        # drop big blobs above shoes, or blobs in the gap between the feet
        cx=xs[0]
        if blob.sum()>800 and (y<1280 or (abs(int(x)-512)<45 and y>1400)): bg|=blob
        m2.putdata(np.where(blob,50,np.array(m2)).flatten().tolist())
A=Image.fromarray(np.where(bg,0,255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1))
out=im.convert('RGBA');out.putalpha(A);out=out.crop(out.getbbox())
out.save(out_path)
c=Image.new('RGBA',out.size,(11,15,30,255));c.alpha_composite(out)
c.crop((0,out.size[1]-300,out.size[0],out.size[1])).convert('RGB').save(sys.argv[3])
