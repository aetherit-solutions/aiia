import numpy as np, math
from PIL import Image, ImageDraw, ImageFilter
S=2048; r=np.random.default_rng(4)
def canvas(): return Image.new('L',(S*3,S*3),0)
def wrapdraw(f):
    im=canvas(); d=ImageDraw.Draw(im)
    for ox in (0,S,2*S):
        for oy in (0,S,2*S): f(d,ox,oy)
    return im.crop((S,S,2*S,2*S))
def scroll(seed,n,sc):
    r=np.random.default_rng(seed); it=[]
    for i in range(n):
        x,y=r.random(2)*S; a=r.random()*6.28; it.append((x,y,a,(r.random()>.5)*2-1,sc*(.7+.6*r.random())))
    fl=[(r.random()*S,r.random()*S,r.random()*6.28,sc*(.55+.4*r.random())) for _ in range(n//2)]
    def f(d,ox,oy):
        for x,y,a,s,L in it:
            px,py,th=x+ox,y+oy,a; w=11
            for k in range(46):
                nx=px+math.cos(th)*L*.045; ny=py+math.sin(th)*L*.045; ww=max(3,int(w*(1-k/52))); d.line((px,py,nx,ny),fill=215,width=ww); d.ellipse((nx-ww/2,ny-ww/2,nx+ww/2,ny+ww/2),fill=215); th+=s*(.035+.0042*k); px,py=nx,ny
                if k%6==3:
                    for sd in (-1,1):
                        q=th+sd*.95; l=L*.20*(1-k/70); P=[(px,py),(px+math.cos(q-.42)*l*.55,py+math.sin(q-.42)*l*.55),(px+math.cos(q)*l,py+math.sin(q)*l),(px+math.cos(q+.42)*l*.55,py+math.sin(q+.42)*l*.55)]; d.polygon(P,fill=165+int(60*(k%4)/3)); d.line((px,py,px+math.cos(q)*l*.8,py+math.sin(q)*l*.8),fill=250,width=3)
        for x,y,a,R in fl:
            cx,cy=x+ox,y+oy; d.ellipse((cx-R*.55,cy-R*.55,cx+R*.55,cy+R*.55),fill=0)
            for ring,(rr,n,c) in enumerate(((.40,9,150),(.27,7,215))):
                for k in range(n):
                    q=a+k*6.2832/n; ex,ey=cx+math.cos(q)*R*rr*.62,cy+math.sin(q)*R*rr*.62; e=R*rr*.40; d.ellipse((ex-e,ey-e,ex+e,ey+e),fill=c,outline=255,width=6)
            e=R*.10; d.ellipse((cx-e,cy-e,cx+e,cy+e),fill=60,outline=255,width=6)
    return wrapdraw(f)
A=scroll(3,16,560)
def band(d,ox,oy):
    n=16; h=S//8
    for j in range(8):
        y=oy+j*h; d.rectangle((ox,y+h*.06,ox+S,y+h*.10),fill=240); d.rectangle((ox,y+h*.88,ox+S,y+h*.93),fill=240)
        for i in range(n):
            x=ox+i*S/n; w=S/n
            if j%4==0: d.polygon([(x+w/2,y+h*.18),(x+w*.94,y+h*.49),(x+w/2,y+h*.80),(x+w*.06,y+h*.49)],outline=240,width=9); d.ellipse((x+w*.36,y+h*.37,x+w*.64,y+h*.61),fill=200)
            elif j%4==1: d.pieslice((x,y+h*.2,x+w,y+h*1.3),180,360,fill=170,outline=250,width=8); d.ellipse((x+w*.4,y+h*.5,x+w*.6,y+h*.7),fill=10)
            elif j%4==2: d.arc((x-w*.1,y+h*.2,x+w*.62,y+h*.8),180,360,fill=240,width=12); d.arc((x+w*.4,y+h*.2,x+w*1.1,y+h*.8),0,180,fill=240,width=12)
            else: d.line((x,y+h*.8,x+w/2,y+h*.2,x+w,y+h*.8),fill=230,width=14); d.ellipse((x+w*.4,y+h*.55,x+w*.6,y+h*.75),fill=230)
B=wrapdraw(band)
C=scroll(9,15,520); Cn=255-np.asarray(C).astype(float)*.86
im=np.stack([np.asarray(A.filter(ImageFilter.GaussianBlur(1.2))).astype(float),np.asarray(B).astype(float),Cn],-1)
yy,xx=np.mgrid[0:S,0:S]/S*2*np.pi; wash=.86+.14*np.sin(xx*3+np.sin(yy*4))*np.sin(yy*5+np.sin(xx*3)); im*=wash[...,None]
Image.fromarray(im.clip(0,255).astype(np.uint8)).resize((1024,1024),Image.LANCZOS).save('assets/tex/delft.webp',quality=80,method=6)
