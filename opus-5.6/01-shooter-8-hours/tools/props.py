"""Vessaly prop library. All functions take lv and draw at the current transform."""
import numpy as np, math
from kit import *
COB='2350a6'; TEAL='2f8088'; OCH='d59a3c'; RED='a3412c'; MAG='c22f78'; LEMON='f2c81e'; GOLDC='e8b04a'; WD='c9b79c'
LEAF1='5f8f3a'; LEAF2='3f7336'; OLIVE='8c9b66'; CYP='2f5535'; IRON='39383a'; COPPER='c9794a'; PATINA='6fae9c'; BRASS='d9a441'
def jit(lv,c,a=.12):
    c=hexc(c); return np.clip(c*(1+(lv.r.random()-.5)*2*a),0,1)
def leaves(lv,c,rad,n,size,tint,wind=.5,shell=.55,flower=None,ff=0,tint2=None,low=-1.0):
    r=lv.r; d=r.standard_normal((n,3)); d/=np.linalg.norm(d,axis=1,keepdims=True); d=d[d[:,2]>low]; n=len(d)
    q=(shell+(1-shell)*r.random(n)**.6)[:,None]; P=np.array(c)+d*np.array(rad)*q
    a=r.standard_normal((n,3))+d*.4; a/=np.linalg.norm(a,axis=1,keepdims=True); b=np.cross(a,d+r.standard_normal((n,3))*.5); b/=np.linalg.norm(b,axis=1,keepdims=True)+1e-9; nn=np.cross(a,b)
    s=size*(.65+.7*r.random(n))[:,None]
    V=np.stack([P-a*s*.5,P+b*s*.24+nn*s*.10,P+a*s*.5,P-b*s*.24+nn*s*.10],1).reshape(-1,3)
    N=np.repeat(d*.85+np.array([0,0,.25]),4,0); N/=np.linalg.norm(N,axis=1,keepdims=True)
    F=(np.arange(n)*4)[:,None,None]+np.array([[0,1,2],[0,2,3]])
    t1=hexc(tint);t2=hexc(tint2 or tint)*(1 if tint2 else .6); k=r.random(n)[:,None]*.6+(1-q)*.9; T=t1*(1-k)+t2*k
    if flower is not None: f=r.random(n)<ff; T[f]=hexc(flower)*(.7+.5*r.random(f.sum())[:,None])
    T=np.repeat(np.clip(T,0,1),4,0); lv.emit(V,N,F.reshape(-1,3),'leaf',T,cls='vl',col=False,wind=wind)
def pot(lv,r=.32,h=.5,tint='c8744c',plant=None,mat='terracotta'):
    lv.lathe([(0,0),(r*.62,0),(r*.95,h*.75),(r*.98,h*.86),(r*1.12,h*.87),(r*1.12,h),(r*.95,h),(r*.9,h*.86),(0,h*.84)],mat,tint,seg=12)
    if not lv.nocol: lv.ccyl(r,0,h)
    if plant=='bush': leaves(lv,(0,0,h+.28),(.42,.42,.4),110,.2,LEAF1,tint2=LEAF2)
    if plant=='flower': leaves(lv,(0,0,h+.2),(.42,.42,.32),120,.16,LEAF1,flower=MAG,ff=.4)
    if plant=='red': leaves(lv,(0,0,h+.2),(.4,.4,.3),110,.15,LEAF1,flower='d8432e',ff=.35)
    if plant=='agave':
        for i in range(13):
            a=i*2.4; t=np.linspace(0,1,5); e=.55+.5*(i%3)/2; L=.75
            pts=[(math.cos(a)*L*x*math.cos(e)*1.0,math.sin(a)*L*x*math.cos(e),h-.05+L*x*math.sin(e)-.12*x*x) for x in t]; lv.tube(pts,[.05,.06,.045,.025,.004],'leaf',PATINA,seg=4)
def tree(lv,h=3.6,kind='lemon'):
    r=lv.r; a=r.random()*6; lean=.25
    t=np.linspace(0,1,6); tr=[(math.cos(a)*lean*x*x,math.sin(a)*lean*x*x,h*.55*x) for x in t]
    lv.tube(tr,np.linspace(.15,.09,6) if kind!='olive' else np.linspace(.26,.12,6),'wood','a08a70',seg=7); top=np.array(tr[-1])
    if not lv.nocol: lv.ccyl(.18,0,h*.55,6)
    for i in range(6):
        b=i*1.05+a; e=top+np.array([math.cos(b)*.8,math.sin(b)*.8,.75+.25*(i%2)]); lv.tube([top-[0,0,.1],(top+e)/2+[0,0,.05],e],[.06,.045,.025],'wood','a08a70',seg=5)
    L1,L2=(LEAF1,LEAF2) if kind!='olive' else ('a9b58a','6e7f58')
    for i in range(7):
        b=i*.9+a; c=top+np.array([math.cos(b)*(.75 if i<6 else 0),math.sin(b)*(.75 if i<6 else 0),.8+.35*(i%3)*.8]); leaves(lv,c,(.8,.8,.62),190,.24 if kind!='olive' else .17,L1,tint2=L2,wind=.45)
        if kind=='lemon':
            for j in range(3):
                d=r.standard_normal(3); d/=np.linalg.norm(d); q=c+d*[.72,.72,.55]
                with lv.at(*q): lv.lathe([(0,-.075),(.03,-.06),(.052,0),(.03,.06),(0,.078)],'plain',LEMON,seg=6)
def cypress(lv,h=8,lod=False):
    if lod:
        for i in range(3): lv.lathe([(0,h*(.06+.26*i)),((.13-.03*i)*h,h*(.14+.26*i)),((.1-.028*i)*h,h*(.3+.25*i)),(0,h*(.52+.24*i))],'leaf',jit(lv,CYP,.2),seg=7)
        return
    lv.cyl(0,0,0,h*.2,.14,'wood','8a7560',seg=6)
    for i in range(7): z=h*(.12+.125*i); w=(.95 if i<4 else .95-(i-3)*.24)*h/9; leaves(lv,(0,0,z+h*.06),(w,w,h*.11),130,.42,CYP,tint2='1c3a25',wind=.25,shell=.7)
def palm(lv,h=6):
    a=lv.r.random()*6; t=np.linspace(0,1,8); P=[(math.cos(a)*.6*x*x,math.sin(a)*.6*x*x,h*x) for x in t]; lv.tube(P,[.2,.17,.15,.15,.14,.14,.15,.16],'wood','a5907a',seg=8); T=np.array(P[-1]); lv.nocol or lv.ccyl(.2,0,h,6)
    for i in range(16):
        b=i*2.399; el=.9-1.1*(i/16); L=2.4; s=np.linspace(0,1,8); x=L*s*math.cos(el*.6); z=L*(s*math.sin(el)-.75*s*s)
        C=np.stack([T[0]+x*math.cos(b),T[1]+x*math.sin(b),T[2]+z],1); sd=np.array([-math.sin(b),math.cos(b),0]); V=[];N=[];F=[]
        for k in range(1,8):
            for sg in (1,-1):
                for m in range(2):
                    p=C[k-1]+(C[k]-C[k-1])*(m*.5); q=C[k]-C[k-1]; q=q/np.linalg.norm(q); w=.62*math.sin(min(1,.15+s[k])*pi*.92)+.1; j=len(V); V+= [p,p+q*.12,p+sd*sg*w+q*w*.55-[0,0,.12*w+.1]]; N+= [[0,0,1]]*3; F.append([j,j+1,j+2])
        lv.emit(V,N,F,'leaf',jit(lv,'6d9a45',.25),cls='vl',col=False,wind=.4)
def ivy(lv,w,h,n=500,flower=MAG,ff=.45,off=.14):
    """climbing plant on a wall in the xz plane, facing -y, hanging from z=h"""
    r=lv.r; k=max(3,int(w*h/.8)); 
    for i in range(k):
        u=(r.random()-.5)*w; z=h*(1-abs(r.standard_normal())*.35); leaves(lv,(u,-off,max(.3,z)),(.5,.2,.45),n//k,.17,LEAF1,tint2=LEAF2,flower=flower,ff=ff,wind=.35)
def crate(lv,s=.9,tint=WD,h=None):
    h=h or s; q=s/2; t=jit(lv,tint); e=.1; i=q-.03
    for k in range(4):
        with lv.at(0,0,0,yaw=90*k): lv.quad((-q+e,-i,e),(q-e,-i,e),(q-e,-i,h-e),(-q+e,-i,h-e),'wood',t,cls='vl')
    lv.quad((-q+e,-q+e,h-.03),(q-e,-q+e,h-.03),(q-e,q-e,h-.03),(-q+e,q-e,h-.03),'wood',t,cls='vl')
    with lv.opt(nocol=True):
        for x in (-1,1):
            for y in (-1,1): lv.box(x*q-.05*x-.05,y*q-.05*y-.05,0,x*q-.05*x+.05,y*q-.05*y+.05,h,'wood',tint,uvrot=True,bev=.012)
        for z in (0,h-.1):
            for x in (-1,1): lv.box(x*q-.02*x-.03,-q,z,x*q-.02*x+.03,q,z+.1,'wood',tint); lv.box(-q,x*q-.02*x-.03,z,q,x*q-.02*x+.03,z+.1,'wood',tint)
    lv.nocol or lv.cbox(-q,-q,0,q,q,h)
def barrel(lv,r=.36,h=.95,tint='c2a27a'):
    lv.lathe([(0,.04),(r*.84,.04),(r*.84,0),(r*.88,0),(r*.98,h*.3),(r,h*.5),(r*.98,h*.7),(r*.88,h),(r*.82,h),(r*.82,h-.05),(0,h-.05)],'wood',tint,seg=14,uvrot=True)
    for z in (.1,.32,.62,.84): lv.lathe([(r*(.90+.115*math.sin(z*pi))+.004,h*z),(r*(.90+.115*math.sin((z+.06)*pi))+.004,h*(z+.06))],'metal',IRON,seg=14)
    lv.nocol or lv.ccyl(r,0,h)
def amphora(lv,h=1.0,tint='d08a5c',mat='terracotta',seg=12):
    s=h; lv.lathe([(0,0),(.07*s,0),(.1*s,.05*s),(.25*s,.4*s),(.27*s,.55*s),(.2*s,.72*s),(.08*s,.8*s),(.075*s,.92*s),(.12*s,.95*s),(.12*s,1*s),(.09*s,1*s),(.06*s,.9*s)],mat,tint,seg=seg); lv.nocol or lv.ccyl(.25*s,0,h,6)
    for a in (0,pi):
        c=math.cos(a); lv.tube([(c*.07*s,0,.9*s),(c*.22*s,0,.93*s),(c*.27*s,0,.82*s),(c*.2*s,0,.7*s)],.022*s,mat,tint,seg=5)
def lamp(lv,h=3.2,on=True,power=0):
    with lv.opt(nocol=True):
        lv.lathe([(0,0),(.17,0),(.17,.1),(.1,.16),(.075,.5),(.05,.55),(.045,h),(.0,h)],'metal',IRON,seg=8); lantern(lv,h,on)
    lv.ccyl(.12,0,h,6)
    if power: lv.light(0,0,h+.25,'ffb45e',power)
def lantern(lv,z,on=True,s=1):
    lv.lathe([(0,z),(.1*s,z),(.17*s,z+.36*s),(.16*s,z+.36*s)],'glaze','ffc06a',seg=6,smooth=10,em=.42 if on else 0); lv.lathe([(.21*s,z+.35*s),(.21*s,z+.38*s),(.06*s,z+.5*s),(.03*s,z+.6*s),(0,z+.62*s)],'metal',IRON,seg=6,smooth=10)
def walllamp(lv,z=2.6,on=True,power=0):
    """on wall facing -y"""
    with lv.opt(nocol=True):
        lv.tube([(0,0,z+.1),(0,-.25,z+.35),(0,-.42,z+.3)],.02,'metal',IRON,seg=5)
        with lv.at(0,-.42,0): lantern(lv,z-.32,on,.8)
    if power: lv.light(0,-.5,z-.1,'ffb45e',power)
def bench(lv,L=1.8,mat='wood',tint=WD):
    for i in range(3): lv.box(-L/2,-.24+i*.165,.42,L/2,-.1+i*.165,.47,mat,tint,col=False)
    for x in (-L/2+.2,L/2-.2): lv.box(x-.05,-.22,0,x+.05,.22,.42,'ashlar',col=False)
    lv.nocol or lv.cbox(-L/2,-.24,0,L/2,.24,.47)
def baluster_rail(lv,L,h=.95,mat='ashlar',tint='f3e8d2',step=.36):
    """along +x from 0..L, centred on y=0"""
    lv.box(0,-.15,0,L,.15,.14,mat,tint,bev=.02,col=False,cls='vl'); lv.box(0,-.17,h-.13,L,.17,h,mat,tint,bev=.03,col=False,cls='vl')
    n=max(1,round(L/step)); H=h-.27
    for i in range(n):
        with lv.at((i+.5)*L/n,0,.14): lv.lathe([(.07,0),(.07,.05),(.04,.09),(.09,H*.33),(.085,H*.42),(.035,H*.8),(.05,H*.9),(.07,H)],'plain',tint,seg=7)
    for x in np.linspace(0,L,max(2,round(L/4)+1)): lv.box(x-.17,-.19,0,x+.17,.19,h+.08,mat,tint,bev=.025,col=False,cls='vl')
    lv.nocol or lv.cbox(0,-.17,0,L,.17,h)
def ironrail(lv,L,h=1.0,step=.16,tint=IRON):
    lv.box(0,-.025,h-.05,L,.025,h,'metal',tint,col=False,cls='vl',bev=.008); lv.box(0,-.02,.08,L,.02,.12,'metal',tint,col=False,cls='vl',bev=0)
    for i in range(int(L/step)+1): lv.box(i*step-.01,-.01,.08,i*step+.01,.01,h-.04,'metal',tint,bev=0,skip='tb',col=False)
    lv.nocol or lv.cbox(0,-.04,0,L,.04,h)
def stairs(lv,w,n,rise=.17,run=.3,mat='ashlar',tint='efe2c8',side=None,ramp=True,cheek=0,base=None):
    """goes up along +y from y=0,z=0; centred on x"""
    lo=-(base or 0); pts=[(0,lo)]
    for i in range(n): pts+= [(i*run,i*rise if i or lo else 0),(i*run,(i+1)*rise)] if not(i==0 and lo==0) else [(0,rise)]
    pts+= [(n*run,n*rise),(n*run,lo)]; q=[]; 
    for p in pts:
        if not q or q[-1]!=p: q.append(p)
    fr=np.array([[0,0,1],[1,0,0],[0,1,0.]])
    lv.poly(Polygon(q),-w/2,w/2,side or mat,tint,side=mat,bev=0,frame=fr,col=False)
    if not lv.nocol:
        H=n*rise; R=n*run; z=.02
        lv.cquad((-w/2,-run*.6,0),(w/2,-run*.6,0),(w/2,R-run*.6,H),(-w/2,R-run*.6,H)); lv.cquad((-w/2,R-run*.6,H),(w/2,R-run*.6,H),(w/2,R,H),(-w/2,R,H))
        for x,f in ((-w/2,1),(w/2,-1)): 
            a,b,c,d=(x,0,lo),(x,R,lo),(x,R,H),(x,0,0); lv.cquad(*((a,b,c,d) if f<0 else (d,c,b,a)))
        lv.cquad((-w/2,R,lo),(-w/2,R,H),(w/2,R,H),(w/2,R,lo))
    if cheek:
        for x in (-w/2-cheek/2,w/2+cheek/2): lv.poly(Polygon([(-.15,lo),(n*run+.05,lo),(n*run+.05,n*rise+.35),(-.15,.35)]),x-cheek/2,x+cheek/2,'plaster',frame=fr,bev=.03,cls='lm')
def awning(lv,w,d=1.4,z=2.7,c1='f1ead8',c2=COB,drop=.55):
    """from wall (y=0) toward -y"""
    k=int(w/.35); 
    for i in range(k):
        x0=-w/2+w*i/k; x1=-w/2+w*(i+1)/k; t=c1 if i%2 else c2
        lv.grid(lambda u,v:(x0+(x1-x0)*u,-d*v,z-drop*v-.10*np.sin(v*pi)),1,4,'fabric',t,cls='vl',two=True); lv.grid(lambda u,v:(x0+(x1-x0)*u,-d-.01,z-drop-.22*v*(1-.35*np.abs(u-.5)*2)),2,1,'fabric',t,cls='vl',two=True,wind=.25)
    for x in (-w/2+.05,w/2-.05): lv.tube([(x,0,z-drop),(x,-d,z-drop)],.018,'metal',IRON,seg=4)
def laundry(lv,x0,y0,z0,x1,y1,z1,seed=0):
    r=lv.r; t=np.linspace(0,1,14); P=np.stack([x0+(x1-x0)*t,y0+(y1-y0)*t,z0+(z1-z0)*t-.45*4*t*(1-t)],1); lv.tube(P,.011,'plain','e8e2d2',seg=3)
    L=np.linalg.norm(P[-1]-P[0]); d=(P[-1]-P[0])/L; u=.10
    while u*L<L-1.3:
        w=.55+r.random()*.75; h=.7+r.random()*.75; c=['f7f3ea','f7f3ea','e9e4da','b7cbe0','2f5aa8','e2b46a','d98a6a'][r.integers(7)]
        def f(a,b):
            s=u+a*w/L; zc=z0+(z1-z0)*s-.45*4*s*(1-s); sway=.10*np.sin(a*7+u*30)*b; return (x0+(x1-x0)*s-d[1]*sway,y0+(y1-y0)*s+d[0]*sway,zc-h*b*(1-.04*np.sin(a*pi)))
        lv.grid(f,5,4,'fabric',jit(lv,c,.06),cls='vl',two=True,wind=.8); u+=(w+.12+r.random()*.3)/L
def shutter(lv,w,h,tint):
    lv.box(0,-.045,0,w,0,h,'paintwood',tint,bev=0,cls='vl',col=False,uvrot=False)
    for z in (.0,h-.1): lv.box(0,-.06,z,w,-.045,z+.1,'paintwood',tint,bev=0,skip='n',col=False)
def window(lv,x,z,w=.9,h=1.35,shut=COB,sill=True,arch=False,open_=None,glass='1d2a38',depth=.22,box_=None):
    """dressing for an opening centred on x, wall front face y=0"""
    lv.quad((x-w/2,depth,z),(x+w/2,depth,z),(x+w/2,depth,z+h),(x-w/2,depth,z+h),'glaze',glass,cls='vl')
    for q in (x-w/2,x-.03,x+w/2-.06): lv.box(q,depth-.05,z,q+.06,depth-.01,z+h,'plain','eee6d6',bev=0,skip='n',col=False,cls='vl')
    lv.box(x-w/2,depth-.045,z+h*.55,x+w/2,depth-.012,z+h*.55+.05,'plain','eee6d6',bev=0,skip='n',col=False,cls='vl')
    if sill: lv.box(x-w/2-.1,-.1,z-.09,x+w/2+.1,.1,z,'ashlar','f3e8d2',bev=.02,col=False,cls='vl')
    if shut:
        for sd in (-1,1):
            a=(lv.r.random()*28 if open_ is None else open_)
            with lv.at(x+sd*w/2,-.015,z,yaw=(-a if sd>0 else 180+a)): 
                if sd>0: shutter(lv,w/2,h,shut)
                else:
                    with lv.at(0,.05,0): shutter(lv,w/2,h,shut)
    if box_: 
        lv.box(x-w/2,-.3,z-.32,x+w/2,-.1,z-.09,'terracotta','d08a5c',bev=.015,col=False,cls='vl'); leaves(lv,(x,-.2,z+.02),(w*.55,.2,.22),70,.14,LEAF1,flower=box_,ff=.45)
def door(lv,x,z=0,w=1.1,h=2.3,tint=COB,arch=True,depth=.18,trim='ashlar'):
    A=lv.arch(x,w,h,z) if arch else lv.arch(x,w,h,z,flat=True); lv.poly(A,-depth-.06,-depth,'paintwood',tint,frame=UP,bev=0,uvrot=True)
    lv.box(x-.02,depth-.03,z,x+.02,depth,z+h-.05,'wood','5a4a3a',bev=0,col=False,cls='vl')
    for q in (.35,1.15): 
        for sd in (-1,1): lv.box(x+sd*w*.25-w*.17,depth-.025,z+q,x+sd*w*.25+w*.17,depth,z+q+.6,'paintwood',tint,bev=.012,col=False,cls='vl')
    with lv.at(x+.12,depth-.04,z+1.05): lv.lathe([(0,-.04),(.035,-.02),(.035,.02),(0,.04)],'metal',BRASS,seg=6)
    if trim:
        O=lv.arch(x,w+.36,h+.18,z) if arch else lv.arch(x,w+.36,h+.18,z,flat=True); lv.poly(O.difference(A.buffer(.001)),0,.07,trim,'f3e8d2',frame=UP,bev=.015,cls='vl',col=False)
def cornice(lv,x0,x1,z,d=.22,h=.3,mat='ashlar',tint='f3e8d2'):
    lv.box(x0,-d*.5,z,x1,.05,z+h*.5,mat,tint,bev=.02,col=False,cls='lm'); lv.box(x0,-d,z+h*.5,x1,.05,z+h,mat,tint,bev=.03,col=False,cls='lm')
def tileroof(lv,x0,y0,x1,y1,z,h=1.6,over=.35,hip=True,tint=WHITE):
    x0-=over;y0-=over;x1+=over;y1+=over; w=x1-x0;d=y1-y0; in_=min(w,d)/2 if hip else 0
    if w>=d: r0=(x0+in_,(y0+y1)/2,z+h); r1=(x1-in_,(y0+y1)/2,z+h)
    else: r0=((x0+x1)/2,y0+in_,z+h); r1=((x0+x1)/2,y1-in_,z+h)
    A,B,C,D=(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)
    def slope(*p):
        p=np.array(p,float); e=p[1]-p[0]; e/=np.linalg.norm(e); n=np.cross(p[1]-p[0],p[2]-p[0]); n/=np.linalg.norm(n); v=np.cross(n,e); uv=np.c_[(p-p[0])@e,-((p-p[0])@v)]; F=[[0,1,2]]+([[0,2,3]] if len(p)==4 else [])
        lv.emit(p,np.tile(n,(len(p),1)),F,'roof',tint,uv=uv)
    if w>=d: slope(A,B,r1,r0); slope(C,D,r0,r1); slope(B,C,r1); slope(D,A,r0)
    else: slope(B,C,r1,r0); slope(D,A,r0,r1); slope(A,B,r0); slope(C,D,r1)
    lv.box(x0,y0,z-.12,x1,y1,z-.001,'ashlar','e9dcc2',bev=.02,skip='t',col=False,cls='lm')
def chimney(lv,h=1.5):
    lv.box(-.3,-.3,0,.3,.3,h,'plaster',cls='vl',col=False); lv.box(-.36,-.36,h,.36,.36,h+.1,'ashlar',col=False)
    for x in (-.14,.14):
        with lv.at(x,0,h+.1): lv.lathe([(.1,0),(.12,.1),(.085,.4),(.11,.45),(.07,.45),(.05,.3)],'terracotta',seg=8)
def balcony(lv,x,z,w=2.2,d=.95,plant=True):
    lv.box(x-w/2,-d,z-.14,x+w/2,.02,z,'ashlar','f3e8d2',bev=.03,cls='lm')
    for q in (x-w/2+.25,x+w/2-.25): lv.poly(Polygon([(0,z-.14),(0,z-.7),(-.12,z-.62),(-d*.75,z-.2),(-d*.75,z-.14)]),q-.09,q+.09,'ashlar',frame=np.array([[0,0,1],[1,0,0],[0,1,0.]]),cls='vl',bev=.015,col=False)
    with lv.at(x-w/2+.05,-d+.05,z): ironrail(lv,w-.1)
    for q in (x-w/2+.05,x+w/2-.05):
        with lv.at(q,-d+.05,z,yaw=90): ironrail(lv,d-.05)
    if plant:
        for q in (x-w/2+.35,x+w/2-.35):
            with lv.at(q,-d+.32,z): pot(lv,.18,.3,plant=['flower','red','bush'][lv.r.integers(3)])
def house(lv,w,d,h,floors=2,tint='fbf4e6',shut=COB,roof='flat',mat='plaster',doorx=None,cols=None,balc=None,skip='n',base='ashlar',winbox=.3,doort=None,rh=1.6,upper=True,ground=True,col=True,dome=False,backwin=False,arcs=()):
    """box house, front facing -y at y=0, x centred, detailed front; simple sides"""
    r=lv.r; cols=cols or max(1,int(w/2.4)); fh=h/floors; op=[]; W=[]
    if doorx is not None: op.append(lv.arch(doorx+w/2,1.1,2.3))
    for f in range(floors):
        for c in range(cols):
            x=-w/2+(c+.5)*w/cols; z=f*fh+(1.0 if f==0 else .85)
            if f==0 and (not ground or (doorx is not None and abs(x-doorx)<1.5)): continue
            if f and not upper: continue
            hh=min(1.45,fh-1.45); isb=balc and (f,c) in balc
            if isb: z=f*fh+.02; hh=min(2.2,fh-.5)
            op.append(lv.arch(x+w/2,.9,hh,z,flat=True)); W.append((x,z,hh,isb,f))
    with lv.at(-w/2,0,0): lv.wall(w,h,.25,mat,tint,opens=op,caps='t',col=False)
    lv.box(-w/2,.0,0,w/2,d,h,mat,tint,bev=.03,skip='sb'+skip,col=False,cls='lm')
    if col and not lv.nocol: lv.cbox(-w/2,0,0,w/2,d,h)
    if skip!='n' or True: pass
    for x,z,hh,isb,f in W:
        window(lv,x,z,.9,hh,shut,sill=not isb,open_=None,box_=(MAG if r.random()<.5 else 'd8432e') if (r.random()<winbox and not isb and f) else None)
        if isb: balcony(lv,x,z)
    if doorx is not None: door(lv,doorx,tint=doort or shut)
    if base: lv.box(-w/2-.05,-.05,0,(doorx-.75 if doorx is not None else w/2+.05),.02,.55,base,'e4d6ba',bev=.02,col=False,cls='lm',skip='nb')
    if base and doorx is not None: lv.box(doorx+.75,-.05,0,w/2+.05,.02,.55,base,'e4d6ba',bev=.02,col=False,cls='lm',skip='nb')
    if floors>1 and r.random()<.7: lv.box(-w/2-.02,-.05,fh-.08,w/2+.02,.02,fh+.04,'ashlar','f3e8d2',bev=.015,col=False,cls='lm',skip='nb')
    if roof=='tile': 
        cornice(lv,-w/2-.05,w/2+.05,h-.3); tileroof(lv,-w/2,0,w/2,d,h,rh)
    elif roof=='flat':
        cornice(lv,-w/2-.05,w/2+.05,h-.32)
        with lv.opt(nocol=True):
            lv.box(-w/2,0,h,w/2,.25,h+.6,mat,tint,bev=.03,skip='b'); 
            for x in (-w/2,w/2-.25): lv.box(x,.25,h,x+.25,d,h+.6,mat,tint,bev=.03,skip='bs')
            lv.box(-w/2-.04,-.06,h+.6,w/2+.04,.31,h+.7,'ashlar','f3e8d2',bev=.02,cls='lm')
    if dome:
        with lv.at(0,d/2,h): domecap(lv,min(w,d)*.36)
def domecap(lv,r,tint=COB,mat='azulejo',drum=.7,em=0,fin=True,seg=24):
    lv.lathe([(r*1.02,0),(r*1.02,drum),(r*1.1,drum),(r*1.1,drum+.14),(r,drum+.14)],'plaster',seg=seg,cls='lm'); t=np.linspace(0,pi/2,9); lv.lathe([(r*math.cos(a),drum+.14+r*1.02*math.sin(a)) for a in t],mat,tint,seg=seg,cls='lm',smooth=80)
    if fin:
        with lv.at(0,0,drum+.1+r): lv.lathe([(.1,0),(.13,.08),(.05,.2),(.12,.36),(.04,.5),(.02,.9),(0,1.0)],'metal',GOLDC,seg=8)
def bottlekiln(lv,h=14,r=4,smoke=True,lit=False,tint='d99a7c',door_=True,seg=26,cls='lm'):
    """Staffordshire-style bottle kiln"""
    P=[(r*1.06,0),(r*1.06,h*.05),(r,h*.05),(r,h*.32),(r*.97,h*.4),(r*.84,h*.52),(r*.62,h*.64),(r*.44,h*.75),(r*.36,h*.86),(r*.34,h*.95),(r*.42,h*.955),(r*.42,h),(r*.3,h),(r*.27,h*.9)]
    lv.lathe(P,'brick',tint,seg=seg,cls=cls,smooth=35)
    for z in (.2,.32,.75,.86):
        q=np.interp(z*h,[p[1] for p in P[2:10]],[p[0] for p in P[2:10]]); lv.lathe([(q+.03,h*z-.12),(q+.05,h*z-.12),(q+.05,h*z+.02),(q,h*z+.03)],'metal',IRON,seg=seg)
    if not lv.nocol: 
        lv.ccyl(r*1.03,0,h*.4,14)
    if door_:
        for k in range(4 if not lit else 6):
            with lv.at(0,0,0,yaw=k*(90 if not lit else 60)):
                with lv.at(0,-r*1.0,0):
                    A=lv.arch(0,.9,1.1); lv.poly(lv.arch(0,1.4,1.4).difference(A),-.35,.12,'brick','b0705a',frame=UP,cls='vl',col=False); lv.poly(A,-.3,-.05,'plain','ff7a22' if lit else '1c1512',frame=UP,cls='vl',bev=0,col=False,em=.7 if lit else 0)
                    if lit: lv.light(0,-.8,.6,'ff7a2a',60)
    if smoke: lv.ent('smoke',0,0,h,r=r*.3)
def boat(lv,L=5,tint=COB,mast=False):
    n=14; t=np.linspace(0,1,n+1); w=.95*np.sin(np.clip(t*.93+.07,0,1)*pi)**.55*(1-.1*t); sheer=.75+.5*(t-.45)**2*2
    def side(sg,off=0):
        return lambda u,v:((u-.5)*L*(1+.04*v),sg*(np.interp(u,t,w)*np.sin(v*pi/2)**.65*(1-off)+0),.02+off*1.2+np.interp(u,t,sheer)*(1-np.cos(v*pi/2))**.8)
    lv.grid(side(1),n,6,'paintwood',tint,cls='vl',flip=True); lv.grid(side(-1),n,6,'paintwood',tint,cls='vl'); lv.grid(side(1,.07),n,6,'wood',WD,cls='vl'); lv.grid(side(-1,.07),n,6,'wood',WD,cls='vl',flip=True)
    for sg in (1,-1): lv.tube([((u-.5)*L*1.04,sg*a,.03+b) for u,a,b in zip(t,w,sheer)],.045,'paintwood','f1ead8',seg=5)
    for x in (-L*.22,L*.05,L*.27): lv.box(x-.13,-.8,.45,x+.13,.8,.5,'wood',WD,col=False,cls='vl')
    if mast:
        lv.cyl(L*.12,0,.1,4.6,.05,'wood',WD,seg=6,col=False); lv.tube([(L*.12,0,1.2),(-L*.4,0,1.35)],.035,'wood',WD); lv.tube([(L*.12+.05,.07,1.35),(-L*.1,.07,1.42),(-L*.38,.07,1.5)],[.08,.12,.07],'fabric','efe6d2',seg=6)
        for y in (-.8,.8): lv.tube([(L*.12,0,4.5),(L*.08,y,.9)],.008,'plain','ded3bd',seg=3)
    lv.nocol or lv.cbox(-L*.48,-.8,0,L*.48,.8,.8)
def column(lv,h,r=.28,mat='ashlar',tint='f3e8d2',seg=16,cls='lm'):
    lv.box(-r*1.45,-r*1.45,0,r*1.45,r*1.45,.18,mat,tint,col=False,cls='vl'); lv.lathe([(r*1.3,.18),(r*1.3,.26),(r*1.02,.34),(r,.4),(r*.9,h-.5),(r*1.05,h-.46),(r*.95,h-.4),(r*1.35,h-.2)],mat,tint,seg=seg,cls=cls,smooth=40)
    lv.box(-r*1.5,-r*1.5,h-.2,r*1.5,r*1.5,h,mat,tint,col=False,cls='vl'); lv.nocol or lv.ccyl(r*1.1,0,h,8)
def arcade(lv,n,bay=3.0,h=4.2,th=.5,mat='plaster',tint='fbf4e6',pier=.6,rail=False,arch_h=None,back=None):
    """row of arches along +x from 0; front face y=0"""
    ah=arch_h or h-.7; op=[lv.arch((i+.5)*bay,bay-pier,ah) for i in range(n)]; lv.wall(n*bay,h,th,mat,tint,opens=op,back=back)
    for i in range(n+1): 
        x=min(max(i*bay,pier/2),n*bay-pier/2) if i in (0,n) else i*bay
        lv.box(x-pier/2-.05,-.05,ah-(bay-pier)/2-.14,x+pier/2+.05,th+.05,ah-(bay-pier)/2,'ashlar','f3e8d2',bev=.02,col=False,cls='vl')
def stall(lv,w=2.6,goods='fruit',c=COB):
    lv.box(-w/2,-.5,.75,w/2,.5,.82,'wood',WD); lv.box(-w/2+.05,-.42,0,w/2-.05,.42,.75,'paintwood',c,skip='t',col=False,cls='vl')
    for x in (-w/2+.06,w/2-.06):
        for y,z in ((-.55,2.15),(.55,2.5)): lv.box(x-.035,y-.035,0,x+.035,y+.035,z,'wood',WD,col=False,cls='vl')
    with lv.at(0,.62,0): awning(lv,w+.3,1.45,2.55,c2=c,drop=.4)
    cs={'fruit':[LEMON,'e07a2a','c9402c'],'fish':['b9c6cf','9fb1bd','d8a08a'],'pots':['e9e4d8','d08a5c',COB]}[goods]
    for i in range(int(w/.62)):
        x=-w/2+.4+i*.62; lv.box(x-.26,-.36,.82,x+.26,.36,.96,'wood',WD,bev=.008,col=False)
        for k in range(12):
            with lv.at(x-.18+.12*(k%4),-.24+.22*(k//4),.98): lv.lathe([(0,-.06),(.055,-.02),(.06,.02),(.03,.06),(0,.065)] if goods!='fish' else [(0,-.03),(.07,0),(0,.03)],'glaze' if goods!='fruit' else 'plain',jit(lv,cs[i%3]),seg=6)
def fountain(lv,r=2.2):
    lv.lathe([(r+.25,0),(r+.25,.12),(r,.14),(r,.62),(r+.12,.64),(r+.12,.78),(r-.3,.78),(r-.3,.2),(0,.2)],'ashlar','f3e8d2',seg=8,cls='lm',smooth=10); lv.lathe([(r+.005,.2),(r+.005,.58)],'azulejo',seg=8,cls='lm',smooth=10)
    lv.lathe([(.35,.2),(.3,.9),(.2,1.2),(.28,1.5),(1.0,1.75),(1.05,1.85),(.95,1.85),(.3,1.65),(.16,1.7),(.13,2.2),(.4,2.4),(.42,2.46),(0,2.4)],'ashlar','f3e8d2',seg=16,cls='vl'); lv.ccyl(r+.12,0,.78,8); lv.ccyl(.4,0,2.2,8); lv.ent('pool',0,0,.62,r=r-.3); lv.ent('fount',0,0,2.45)
def pergola(lv,w,d,h=2.8,wall=False):
    for x in (-w/2+.15,w/2-.15):
        for y in (0.15,)+(()if wall else (d-.15,)): 
            with lv.at(x,y,0): column(lv,h-.2,.16,cls='vl',seg=10)
    for y in (.15,d-.15): lv.box(-w/2-.2,y-.08,h-.2,w/2+.2,y+.08,h,'wood',WD,col=False,cls='vl')
    for i in range(int(w/.7)+1): x=-w/2+i*.7; lv.box(x-.05,-.3,h,x+.05,d+.3,h+.12,'wood',WD,col=False,cls='vl')
    for i in range(int(w*d*.55)): leaves(lv,((lv.r.random()-.5)*w,lv.r.random()*d,h+.15),(.65,.65,.25),60,.22,LEAF1,tint2=LEAF2,flower='8a63c4',ff=.18)
def pipe(lv,pts,r=.09,tint=COPPER,flange=True):
    P=[np.array(p,float) for p in pts]; Q=[P[0]]
    for i in range(1,len(P)-1):
        a=P[i-1]-P[i];b=P[i+1]-P[i];a/=np.linalg.norm(a);b/=np.linalg.norm(b); k=r*2.2
        for t in (0,.33,.67,1): Q.append(P[i]+a*k*(1-t)**2+b*k*t*t)
    Q.append(P[-1]); R=[]
    for i in range(len(Q)-1):
        R.append(Q[i]); L=np.linalg.norm(Q[i+1]-Q[i])
        for k in range(1,int(L/1.2)): R.append(Q[i]+(Q[i+1]-Q[i])*k/int(L/1.2))
    R.append(Q[-1]); lv.tube(R,r,'metal',tint,seg=8)
    if flange:
        for p,q in zip(P[:-1],P[1:]):
            d=(q-p); L=np.linalg.norm(d); d/=L
            for s in (.3,L-.3):
                if L>.8: c=p+d*s; lv.tube([c-d*.03,c+d*.03],r*1.35,'metal',tint,seg=8)
def rocks(lv,x,y,z,r,n=1,tint='e8dcc4',seed=None):
    from scipy.spatial import ConvexHull
    for i in range(n):
        p=lv.r.standard_normal((16,3)); p/=np.linalg.norm(p,axis=1,keepdims=True); p*=r*(.8+.4*lv.r.random((16,1)))*np.array([1,1,.7]); h=ConvexHull(p); V=[];N=[];F=[]
        for s,e in zip(h.simplices,h.equations): a=p[s]; f=[0,1,2] if np.cross(a[1]-a[0],a[2]-a[0])@e[:3]>0 else [0,2,1]; b=len(V); V+=list(a); N+=[e[:3]]*3; F.append([b+j for j in f])
        o=lv.r.standard_normal(3)*[1,1,.15]*r*1.1*(i>0)
        with lv.at(x+o[0],y+o[1],z+o[2]): lv.emit(V,N,F,'rock',tint,cls='vl' if r<1.6 else 'lm')
def cliff(lv,P,z0,z1,bulge=1.2,seed=3,mat='rock',tint=WHITE,col=True,res=1.6):
    """noisy rock face following polyline P (outward = right-hand side of direction)"""
    P=np.array(P,float); d=np.linalg.norm(np.diff(P,axis=0),axis=1); L=np.r_[0,np.cumsum(d)]; nu=max(2,int(L[-1]/res)); nv=max(2,int((z1-z0)/res)); r=np.random.default_rng(seed); ph=r.random((6,3))*6
    def f(u,v):
        s=u*L[-1]; x=np.interp(s,L,P[:,0]);y=np.interp(s,L,P[:,1]); i=np.clip(np.searchsorted(L,s,'right')-1,0,len(d)-1); t=(P[1:]-P[:-1])/d[:,None]; nx=t[i][...,1];ny=-t[i][...,0]; z=z0+(z1-z0)*v
        k=0
        for j,(a,b,c) in enumerate(ph): k=k+np.sin(s*(.18+.23*j)+a+np.sin(z*(.3+.2*j)+b))*np.sin(z*(.25+.33*j)+c)/(1+j*.6)
        o=(k*.5+.5)*bulge*np.sin(np.clip(v,0,1)*pi)**.35+(1-v)*bulge*.8; return x+nx*o,y+ny*o,z
    lv.grid(f,nu,nv,mat,tint,col=col)
def skyline(lv,seed,rows,kilns,x0,x1,slope,cx=0,both=False,tints=('fbf4e6','f7ecd8','f3dfc4','efe9df','e9c9a8')):
    """background city: rows=[(y,z)], simple boxes with windows"""
    r=np.random.default_rng(seed)
    with lv.opt(nocol=True,lms=.16):
        for y,z in rows:
            x=x0
            while x<x1:
                w=5+r.random()*6; h=5+r.random()*7; d=6+r.random()*4; t=tints[r.integers(len(tints))]; yy=y+r.random()*4; zz=z+r.random()*2.0
                lv.box(x,yy,min(zz-9,-5) if both else zz-9,x+w,yy+d,zz+h,'plaster',t,skip='b' if both else 'bn',bev=0)
                k=r.random()
                if k<.45: tileroof(lv,x,yy,x+w,yy+d,zz+h,1.2+r.random())
                elif k<.55:
                    with lv.at(x+w/2,yy+d/2,zz+h): domecap(lv,min(w,d)*.36,seg=14)
                else: lv.box(x-.1,yy-.1,zz+h-.4,x+w+.1,yy+.2,zz+h+.3,'ashlar',bev=0)
                sh=[COB,TEAL,OCH,RED][r.integers(4)]
                for f in range(int(h/2.7)):
                    for c in range(int(w/2)):
                        if r.random()<.85:
                            a=x+(c+.5)*w/int(w/2); b=zz+.8+f*2.7; lv.quad((a-.4,yy-.02,b),(a+.4,yy-.02,b),(a+.4,yy-.02,b+1.3),(a-.4,yy-.02,b+1.3),'glaze','25303c',cls='vl')
                            for q in (-.8,.42): lv.quad((a+q,yy-.05,b),(a+q+.38,yy-.05,b),(a+q+.38,yy-.05,b+1.3),(a+q,yy-.05,b+1.3),'paintwood',sh,cls='vl')
                if both: # the player sees these from every side
                    rr=np.random.default_rng(int(x*31+yy*17)&65535)
                    for cx_,cy_,ww,ya in ((x+w/2,yy+d,w,180),(x,yy+d/2,d,-90),(x+w,yy+d/2,d,90)):
                        if (ya==-90 and x<0 and x+w<-20) or (ya==90 and x>20): continue
                        with lv.at(cx_,cy_,0,yaw=ya):
                            n=max(1,int(ww/2))
                            for f in range(-1,int(h/2.7)):
                                for c in range(n):
                                    if rr.random()<.8:
                                        a=-ww/2+(c+.5)*ww/n; b=zz+.8+f*2.7; lv.quad((a-.4,-.02,b),(a+.4,-.02,b),(a+.4,-.02,b+1.3),(a-.4,-.02,b+1.3),'glaze','25303c',cls='vl')
                                        for q in (-.8,.42): lv.quad((a+q,-.05,b),(a+q+.38,-.05,b),(a+q+.38,-.05,b+1.3),(a+q,-.05,b+1.3),'paintwood',sh,cls='vl')
                if r.random()<.3: 
                    with lv.at(x+r.random()*w,yy-1.5,zz-.5): cypress(lv,6+r.random()*4,True)
                x+=w+r.random()*1.4
        for (x,y,z,h,rr) in kilns:
            with lv.at(x,y,z): bottlekiln(lv,h,rr,door_=False,seg=18)
