import sys, os, time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy, math, random, numpy as np
from lib import *; import mats, city, flight
from city import H
t0=time.time(); bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; g=mats.sky_group(); mats.world(g); M=mats.make(g); rng=random.Random(11)
col=lambda n:(lambda c:(sc.collection.children.link(c),c)[1])(bpy.data.collections.new(n))
Ccity,Cprop,Cact=col('City'),col('Props'),col('Actors')
def inst(me,loc,rz=0,s=1,c=Cprop,name=None):
    o=bpy.data.objects.new(name or me.name,me); o.location=loc; o.rotation_euler=(0,0,rz); o.scale=(s,)*3 if not hasattr(s,'__len__') else s; c.objects.link(o); return o
def key(o,path,f,interp='LINEAR'): o.keyframe_insert(path,frame=f)
def linear(o):
    a=o.animation_data.action
    for l in a.layers:
        for st in l.strips:
            for cb in st.channelbags:
                for fc in cb.fcurves:
                    fc.extrapolation='LINEAR'
                    for k in fc.keyframe_points: k.interpolation='LINEAR'

# ---------------- city blocks ----------------
def add(name,fn):
    b=MB(); fn(b); return b.obj(name,M,Ccity)
YB=[(-262,-216),(-206,-158),(-148,-108),(-99,-65),(-56,-27),(34,70),(79,116)]
pave=MB()
for bi,(y0,y1) in enumerate(YB):
    for side in(1,-1):
        for k,(xa,xb) in enumerate(((9,35),(45,71),(81,107),(117,143))):
            near=k==0 and y0>-160; det=2 if near else (1 if (k==1 and y0>-160) or (k==2 and y0>0) else 0)
            if k==3 and y0<-150: continue
            flo=((3,4) if side>0 else (3,5)) if k==0 else (2,5)
            if y0>70: flo=((2,2) if side>0 else (2,3)) if k<2 else (2,3)
            r=random.Random(100*bi+10*k+side)
            def f(b):
                X0,X1=(xa,xb) if side>0 else (-xb,-xa); dp=11.2
                city.row(b,-1,X0,y0,y1,r,dp,flo,det if side>0 or det<2 else 1,k==0,True,True); city.row(b,1,X1,y0,y1,r,dp,flo,det if side<0 or det<2 else 1,k==0,True,True)
            add(f'block_{bi}_{side}_{k}',f)
            a=4 if k==0 else 2; pave.box((xa-a if side>0 else -xb-2,y0-2,0),(xb+2 if side>0 else -xa+a,y1+2,.15),'paving',skip='d')
# plaza side rows
for side in(1,-1):
    for k,(xa,xb) in enumerate(((25.5,37),(45,71),(81,107),(117,143))):
        r=random.Random(900+k*7+side)
        def f(b):
            y0,y1=-18,25; X0,X1=(xa,xb) if side>0 else (-xb,-xa)
            if k==0: city.row(b,-side,xa*side,y0,y1,r,11,(3,4),2,True)
            else: city.row(b,-1,X0,y0,y1,r,11.2,(2,5),1 if k==1 else 0,False); city.row(b,1,X1,y0,y1,r,11.2,(2,5),1 if k==1 else 0,False)
        add(f'plaza_{side}_{k}',f)
        if k: pave.box((xa-2 if side>0 else -xb-2,-20,0),(xb+2 if side>0 else -xa+2,27,.15),'paving',skip='d')
pave.box((-39,-22,0),(39,30,.16),'plaza',skip='d')
pave.poly([(-400,-420,0),(400,-420,0),(400,126,0),(-400,126,0)],'asphalt')
W=(.62,.60,.55)
for y0,y1 in((-262,-28),(36,116)):
    y=y0
    while y<y1:
        if not any(abs(y-c)<6 for c in(-211,-153,-103.5,-60.5,74.5)): pave.box((-.08,y,.0),(.08,y+2,.012),'paint',W,'d')
        y+=5
    for s in(-1,1): pave.box((s*4.95-.06,y0,0),(s*4.95+.06,y1,.011),'paint',(.45,.42,.36),'d')
for yc in(-150.5+1,-155.8,-106.4,-100.8,-63.4,-57.8,-24.6-1,32,71.8,77.2):
    for i in range(9): pave.box((-4.4+i,yc-1.2,0),(-3.9+i,yc+1.2,.013),'paint',W,'d')
pave.box((-160,119,0),(160,125.6,.3),'paving',skip='d'); [pave.box((a,125,-3),(b,126,1.0),'trim',H('#CDBB9C')) for a,b in((-400,-7),(7,400))]
pave.obj('streets',M,Ccity)
b=MB(); city.tower(b,-9,4); b.obj('clock_tower',M,Ccity)

# ---------------- river, bridge, far bank, hills ----------------
b=MB(); b.poly([(-900,126,-2),(900,126,-2),(900,205,-2),(-900,205,-2)],'water'); b.box((-900,205,-3),(900,206,.9),'trim',H('#BFAE93'),'d'); b.poly([(-900,206,.2),(900,206,.2),(900,1400,.2),(-900,1400,.2)],'grass')
b.box((-7,122,.2),(7,209,.9),'paving',H('#C9B797')); b.poly([(-5,122,.91),(5,122,.91),(5,209,.91),(-5,209,.91)],'asphalt')
for ya,yb,za,zb in((110,122,.0,.91),(209,221,.91,.2)):   # ramps up to and down from the deck
    b.poly([(-5,ya,za),(5,ya,za),(5,yb,zb),(-5,yb,zb)],'asphalt')
    for s in(-1,1):
        q=[(s*5,ya,za+.12),(s*7,ya,za+.12),(s*7,yb,zb+.0),(s*5,yb,zb+.0)]; b.poly(q if s>0 else q[::-1],'paving'); b.poly([(s*7,ya,-.1),(s*7,yb,-.1),(s*7,yb,zb),(s*7,ya,za+.12)],'trim',H('#C9B797')); b.poly([(s*5,ya,za),(s*5,yb,zb),(s*5,ya,za+.12)],'trim',H('#C9B797'))
for s in(-1,1):
    b.box((s*7-.25,122,.9),(s*7+.25,209,1.9),'trim',H('#D8C7A6'))
    for i in range(4):   # arches
        y0=127+i*19.6; n=12
        for j in range(n):
            a0,a1=math.pi*j/n,math.pi*(j+1)/n; q=lambda a:(y0+9.0-8.6*math.cos(a),-2+2.2*math.sin(a)); (ya,za),(yb,zb)=q(a0),q(a1); b.poly([(s*7,ya,za),(s*7,yb,zb),(s*7,yb,.5),(s*7,ya,.5)],'trim',H('#B9A688'))
        b.box((s*7-.6,y0-1.6,-3),(s*7+.6,y0+.6,2.6),'trim',H('#C9B797'))
b.obj('river',M,Ccity)
def farbank(b):
    r=random.Random(5)
    for i in range(6):
        for s in(-1,1):
            x=s*14
            while abs(x)<270:
                y=214+i*24+r.uniform(-2,2); L=r.uniform(16,34); 
                if r.random()<.86:
                    b.T=Matrix.Translation((x if s<0 else x+L,y,0)); w=L; p=0
                    while p<w-5:
                        q=min(r.uniform(7,12),w-p); b.T=Matrix.Translation(((x-L if s<0 else x)+p,y,.2)); city.building(b,q,10,r.randint(2,4),r,0,False,p==0,p+q>=w-5); p+=q
                x+=s*(L+r.uniform(4,9))
    b.T=Matrix.Identity(4)
add('far_bank',farbank)
rn=np.random.default_rng(3); ph=rn.uniform(0,6.28,(8,2))
def hill(name,R,hgt,seed):
    b=MB(); rows=[]; n=260
    for i in range(9):
        u=i/8; row=[]
        for j in range(n):
            a=math.radians(-100+200*j/(n-1)); q=sum(math.sin(a*(2.1+1.9*k)+ph[k][0]+seed)*1/(k+1) for k in range(8)); 
            h=hgt*(.62+.30*q)*(.55+.45*math.cos(a+.5*seed)); h=max(h,6); rr=R+u*R*.45; z=h*math.sin(min(1,u*1.35)*math.pi/2)+2.2*math.sin(j*.9+i*2.1)*u; row.append((rr*math.sin(a),rr*math.cos(a)-40,z))
        rows.append(row)
    b.grid(rows,'hill',closed=False); b.obj(name,M,Ccity)
hill('hill1',470,34,0); hill('hill2',800,74,1.7)

# ---------------- trees, lamps, street furniture ----------------
TR=[city.tree_mesh(M,s,h,c) for s,h,c in((1,6.4,1.75),(2,5.8,1.65),(3,7.0,1.8),(4,6.1,1.7))]; far=[city.tree_mesh(M,s,h,c,900) for s,h,c in((5,8,2.8),(6,9,3.0))]
lamp=MB(); lamp.lathe((0,0,0),[(.2,0),(.2,.25),(.1,.4),(.07,.9),(.055,4.2)],'metal',city.DK,10)
for s in(-1,1): lamp.tube((0,0,4.0),(s*.55,0,4.35),.03,'metal',city.DK); lamp.lathe((s*.6,0,4.0),[(.07,0),(.17,.3),(.2,.36),(.05,.5),(0,.6)],'metal',city.DK,8); lamp.ball((s*.6,0,4.12),.135,'glow',(1.0,.55,.20),10,6)
lamp=lamp.mesh('lamp',M)
bench=MB()
for i in range(4): bench.box((-.8,-.25+i*.13,.42),(.8,-.15+i*.13,.46),'paint',H('#8A5B34')); 
for i in range(3): bench.box((-.8,.27,.58+i*.13),(.8,.31,.68+i*.13),'paint',H('#8A5B34'))
for s in(-.6,.6): bench.box((s-.03,-.25,0),(s+.03,.3,.42),'metal',city.DK); bench.box((s-.03,.29,.42),(s+.03,.33,.95),'metal',city.DK)
bench=bench.mesh('bench',M)
def cafe(c1,seed):
    r=random.Random(seed); b=MB(); b.lathe((0,0,0),[(.3,0),(.3,.06),(.025,.08),(.025,2.55)],'metal',(.5,.5,.5),10)
    n=16
    for j in range(n):
        a0,a1=2*math.pi*j/n,2*math.pi*(j+1)/n; q=lambda a,R,z:(R*math.cos(a),R*math.sin(a),z); c=c1 if (j//2)%2 else H('#F0E6D2'); b.poly([q(a0,1.45,2.1),q(a1,1.45,2.1),(0,0,2.65)],'fabric',c); b.poly([q(a0,1.45,1.9),q(a1,1.45,1.9),q(a1,1.45,2.1),q(a0,1.45,2.1)],'fabric',c)
    b.lathe((0,0,.70),[(.45,0),(.45,.04)],'paint',H('#E9E0D0'),16)
    for k in range(3):
        a=k*2.1+r.random(); T=Matrix.Translation((.85*math.cos(a),.85*math.sin(a),0))@Matrix.Rotation(a-math.pi/2,4,'Z'); b.T=T; b.box((-.2,-.2,.42),(.2,.2,.46),'paint',H('#A5472F')); b.box((-.2,.17,.46),(.2,.2,.9),'paint',H('#A5472F'))
        for x in(-.18,.16):
            for y in(-.18,.16): b.box((x,y,0),(x+.025,y+.025,.42),'metal',city.DK)
        b.T=Matrix.Identity(4)
    return b.mesh('cafe',M)
CF=[cafe(H('#B4473A'),1),cafe(H('#2F5D57'),2),cafe(H('#C98A2E'),3)]
cuts=(-211,-153,-103.5,-60.5,74.5); lamps=[]
for y in np.arange(-255,-30,13): 
    for s in(-1,1):
        if min(abs(y-c) for c in cuts)>7 and not (s<0 and y>-37): inst(TR[rng.randrange(4)],(s*6.7,y+rng.uniform(-.5,.5),.15),rng.uniform(0,6),rng.uniform(.88,1.03))
        if min(abs(y+6.5-c) for c in cuts)>5: inst(lamp,(s*5.5,y+6.5,.15)); lamps.append((s*5.5,y+6.5))
for y in np.arange(39,116,12.5):
    for s in(-1,1):
        if abs(y-74.5)>6: inst(TR[rng.randrange(4)],(s*6.7,y,.15),rng.uniform(0,6),rng.uniform(.9,1.1))
        if abs(y+6-74.5)>5: inst(lamp,(s*5.5,y+6,.15))
for x,y in((19,-15),(20.5,-5),(20.5,6),(20,17),(14,24),(5,25),(-20,25.5),(-21.5,18) ,(8,-19),(15,-19)): inst(TR[rng.randrange(4)],(x,y,.16),rng.uniform(0,6),rng.uniform(.95,1.15))
for x,y in((16,-10),(17,12),(9,20),(-3,-12),(-3,20),(4,-12)): inst(lamp,(x,y,.16))
for x,y,a in((6,-3.5,2.6),(6,7.5,.6),(16,-3.5,3.7),(16,7.5,-.5),(5,2,1.57)): inst(bench,(x,y,.16),a)
for i in range(9): inst(CF[i%3],(-21.6+rng.uniform(-.5,.5)+(i%2)*2.6,-16+i*4.0,.16),rng.uniform(0,6))
for i in range(5): inst(CF[(i+1)%3],(22.6,-14+i*3.6,.16),rng.uniform(0,6))
for y in(-94,-90.5,-81,-52,-47.5,-34.5,-31): inst(CF[rng.randrange(3)],(-7.4,y,.15),rng.uniform(0,6),.85)
for y in(-84,-73,-45,-37): inst(CF[rng.randrange(3)],(7.4,y,.15),rng.uniform(0,6),.85)
for i in range(420):   # trees on the embankment, courtyards, far bank and hills
    k=i%4
    if k==0: p=(rng.uniform(-150,150),121.5+rng.uniform(-1,1),.3); s=.8
    elif k==1: p=(rng.uniform(-260,260),rng.uniform(207,211),.2); s=rng.uniform(.8,1.2)
    elif k==2: p=(rng.uniform(-260,260),rng.uniform(212,400),.2); s=rng.uniform(.9,1.6)
    else: p=(rng.choice([-1,1])*(rng.choice([40,76,112])+rng.uniform(-1,1)),rng.uniform(-150,115),.1); s=rng.uniform(.5,.75)
    o=inst(far[i%2],p,rng.uniform(0,6),s); o.hide_render=o.hide_viewport=(k<3 and abs(p[0])<9.5)   # keep the bridge road clear
# fountain
b=MB(); st=H('#DCCBAE'); b.lathe((11,2,.16),[(3.4,0),(3.4,.55),(3.2,.6),(2.95,.6),(2.95,.3)],'trim',st,40,True,False); b.lathe((11,2,.16),[(2.96,.42),(0,.42)],'water',(1,1,1),40,True,False)
b.lathe((11,2,.16),[(.6,.2),(.45,.9),(.3,1.3),(.35,1.6),(1.5,1.85),(1.55,1.98),(1.4,1.95),(.3,1.8),(.2,2.4),(.75,2.6),(.78,2.7),(.15,2.65),(.1,3.1),(0,3.2)],'trim',st,28); b.obj('fountain',M,Cprop)
# string lights and bunting across the avenue
def garland(y,z,sag,kind,x0=-9,x1=9,dy=0):
    b=MB(); n=26; pt=lambda u:Vector((x0+(x1-x0)*u,y+dy*u,z-sag*4*u*(1-u))); cs=[H('#D8483C'),H('#F2C14E'),H('#F4EBDC'),H('#3E8E86'),H('#E98A4B')]
    for i in range(n):
        p,q=pt(i/n),pt((i+1)/n); b.tube(p,q,.014,'metal',city.DK,4); m=(p+q)/2
        if kind=='bulb': b.ball((m.x,m.y,m.z-.13),.085,'glow',(1.0,.50,.16),8,5); b.tube(m,(m.x,m.y,m.z-.06),.03,'metal',city.DK,5)
        else: b.poly([tuple(p),tuple(q),(m.x+.03,m.y+.10,m.z-.62)],'fabric',cs[i%5])
    b.obj('garland',M,Cprop)
for y,z,k,dy in((-79,10.2,'flag',1.5),(-67.5,10.4,'bulb',-1),(-54.5,10.2,'flag',-1.5),(-47.5,10.3,'bulb',1.2),(-40,10.4,'flag',1),(-33,10.4,'bulb',-1),(-92,10.2,'bulb',1),(-97.5,10.3,'flag',0),(-112,10.3,'bulb',0),(-125,10.3,'flag',0)): garland(y,z,1.5,k,dy=dy)
for y in(38,46,54,62): garland(y,9.6,1.4,'bulb')

# ---------------- cars (constant speed) ----------------
CC=[H(c) for c in('#A8322B','#E7E1D4','#2E4C6E','#D99A2B','#5F7F78','#3A3C42','#BFC3C4','#7C2F3C')]
CM=[city.car_mesh(M,c,'van' if i in(1,4) else 'car') for i,c in enumerate(CC)]
for y0,y1 in((-255,-31),(38,114)):
    for s in(-1,1):
        y=y0+rng.uniform(0,4)
        while y<y1:
            if min(abs(y-c) for c in cuts)>8.5 and rng.random()<.66: inst(CM[rng.randrange(8)],(s*4.0,y,.0),(0 if s>0 else math.pi)+rng.uniform(-.02,.02))
            y+=5.6
for x,y,v,k in((1.95,-143,8.5,3),(1.95,-166,8.5,6),(-1.95,-42,-9,0),(-1.95,-58,-9,4),(-1.95,-95,-9,2),(1.95,-112,8.5,5),(1.95,44,8,0),(-1.95,112,-8,1),(-1.95,96,-8,3),(1.95,150,9,2),(-1.95,190,-9,6)):
    z=.92 if y>122 else 0; o=inst(CM[k],(x,y,z),0 if v>0 else math.pi,c=Cact,name='moving_car')
    for f in range(0,302):
        yy=y+v*f/30; o.location=(x,yy,float(np.interp(yy,[110,122,209,221],[0,.92,.92,.21]))); key(o,'location',f)
        o.rotation_euler[0]=math.copysign(math.atan(float(np.interp(yy,[109,111,121,123,208,210,220,222],[0,.076,.076,0,0,-.059,-.059,0]))),v); key(o,'rotation_euler',f)
    linear(o)

# ---------------- people ----------------
PP=[city.person_parts(M,random.Random(40+i)) for i in range(14)]
def person(x,y,z,h,v,i,s=1):
    bm,lm,am=PP[i%14]; r=random.Random(i*31); s=s*r.uniform(.93,1.06); o=inst(bm,(x,y,z),h,s,Cact,'person'); w=v*2*math.pi/1.45; ph=r.uniform(0,6)
    for f in(0,301): o.location=(x-math.sin(h)*v*f/30,y+math.cos(h)*v*f/30,z); key(o,'location',f)
    linear(o); amp=.48 if v>.1 else .03
    for me,sx,zz,sg,a in((lm,.09,.88,1,amp),(lm,-.09,.88,-1,amp),(am,.235,1.42,-1,amp*.8),(am,-.235,1.42,1,amp*.8)):
        l=inst(me,(sx,0,zz),0,1,Cact,'limb'); l.parent=o
        for f in range(0,303,3): l.rotation_euler=(sg*a*math.sin(w*f/30+ph),0,0); key(l,'rotation_euler',f)
        linear(l)
n=0
for i in range(46):
    s=rng.choice([-1,1]); d=rng.choice([0,math.pi]); person(s*rng.uniform(8.4,8.7),rng.uniform(-145,-30),.15,d+rng.uniform(-.02,.02),rng.uniform(1.1,1.5),n); n+=1
for i in range(26):
    a=rng.uniform(0,6.28); x,y=rng.choice([(rng.uniform(-3,17),rng.uniform(-17,-6)),(rng.uniform(-3,17),rng.uniform(10,20)),(rng.uniform(-17,-14),rng.uniform(-14,20))]); v=rng.choice([0,1.2,1.3]) if x>-3 else .0
    solid=[(11,2,4.0),(-9,4,6.2)]+[(o.location.x,o.location.y,.9 if not o.name.startswith('cafe') else 1.7) for o in Cprop.objects if o.name[:4] in('tree','lamp','benc','cafe') and abs(o.location.x)<25 and abs(o.location.y)<30]
    for _ in range(200):   # keep the 10 s walk clear of the tower, fountain, trees and tables
        if all(-20<y+math.cos(a)*v*k<26 and -23<x-math.sin(a)*v*k<21 and all(math.hypot(x-math.sin(a)*v*k-c[0],y+math.cos(a)*v*k-c[1])>c[2] for c in solid) for k in np.arange(0,10.1,.4)): break
        a=rng.uniform(0,6.28); x+=rng.uniform(-.7,.7); y+=rng.uniform(-.7,.7)
    person(x,y,.16,a,v,n); n+=1

# ---------------- birds ----------------
bw=MB(); bw.poly([(0,.12,0),(.28,.10,.05),(.62,-.10,0),(.28,-.10,.05),(0,-.12,0)],'cloth',(.05,.045,.05)); bw=bw.mesh('wing',M); bb=MB(); bb.lathe((0,0,0),[(0,-.3),(.06,-.12),(.07,.1),(0,.3)],'cloth',(.06,.055,.06),8); bb=bb.mesh('bird',M)
for i in range(17):
    o=bpy.data.objects.new('bird',None); Cact.objects.link(o); r=random.Random(i); k=(i+1)//2; sd=1 if i%2 else -1
    p0=Vector((-17+sd*k*1.5+r.uniform(-.5,.5),88-k*1.3+r.uniform(-.5,.5),30.5+r.uniform(-.8,.8))); v=Vector((5.2,2.6,.55)); h=-math.atan2(v.x,v.y); o.rotation_euler=(0,0,h); o.scale=(1.25,)*3
    for f in(0,301): o.location=p0+v*((f-150)/30); key(o,'location',f)
    linear(o); x=inst(bb,(0,0,0),0,1,Cact); x.rotation_euler=(math.pi/2,0,0); x.parent=o; ph=r.uniform(0,6); fr=r.uniform(3.2,3.9)
    for s in(-1,1):
        w=inst(bw,(0,0,0),0,(s,1,1),Cact); w.parent=o
        for f in range(0,302): w.rotation_euler=(0,-s*(.15+.6*math.sin(2*math.pi*fr*f/30+ph)),0); key(w,'rotation_euler',f)
        linear(w)

# ---------------- paper plane, folded from an A4 sheet ----------------
S=.045; TA=math.tan(math.radians(22.5)); KF=.115; LEN=29.7; CG=17.0
def shape(x,y,sd,lift=0,flex=0,twist=0):
    """(x,y) on the folded half sheet, nose at y=0 -> 3D position; keel hangs below the wing plane"""
    xf=KF*y; spread=math.radians(9)
    if x<=xf: d=xf-x; X=(xf-d)*math.sin(spread); Z=-d*math.cos(spread)
    else:
        e=x-xf; u=e/7.1; dih=math.radians(7); X=xf*math.sin(spread)+e*math.cos(dih); Z=e*math.sin(dih)
        Z+=.35*math.sin(math.pi*min(1,u))-.25*u*u                      # soft camber
        Z+=.55*max(0,(y-24)/5.7)**2*u                                  # trailing edge curls up
        Z+=.05*math.sin(y*.5+sd*1.3)*u  # handling waves
        Z+=flex*u*u*1.5+sd*twist*u*((y-12)/17)*1.3
    n=lift; return (sd*(X-(n if x<=xf else 0)),-(y-CG),Z+(n if x>xf else 0))
V=[];F=[];UV=[];CR=[];prm=[]
def patch(rowsf,sd,flap):
    base=len(V); rows=[]
    for y,xs in rowsf:
        r=[]
        for x in xs:
            r.append(len(V)); 
            fr=0
            if flap: fr=(y-(14.85+x)); lift=.05+.30*math.exp(min(0,fr)/2.2)*min(1,(x+.6)/4)
            else: lift=0
            V.append((x,y,sd,lift)); xf=KF*y; edge=min(TA*y,10.5)
            cr=math.exp(-((x-xf)/.13)**2)+math.exp(-(x/.13)**2)+(math.exp(-((x-edge)/.10)**2) if y<25.4 else 0); CR.append(min(1,cr))
            if flap: c,s=math.cos(math.radians(45)),math.sin(math.radians(45)); UV.append((sd*(x*-c+y*s),x*s+y*c))   # mirrored over the 22.5 degree fold
            else: UV.append((sd*x,y))
        rows.append(r)
    for a,b_ in zip(rows,rows[1:]):
        for j in range(len(a)-1):
            q=(a[j],a[j+1],b_[j+1],b_[j]); F.append(q if sd<0 else q[::-1])
def xsf(y,x0,x1):
    xf=KF*y; a=[x0+(xf-x0)*i/5 for i in range(6)] if x0<xf else [x0]*6; s=max(xf,x0); return a+[s+(x1-s)*i/16 for i in range(1,17)]
Y1=sorted(set(list(np.linspace(.02,25.355,64))+list(np.linspace(25.355,29.7,14)))); Y2=sorted(list(np.linspace(.3,14.85,38))+list(np.linspace(15.1,25.3,34)))
for sd in(1,-1):
    patch([(y,xsf(y,0,min(TA*y,10.5))) for y in Y1],sd,False); patch([(y,xsf(y,max(0,y-14.85),TA*y)) for y in Y2],sd,True)
co=lambda **k:[tuple(c*S for c in shape(x,y,sd,l,**k)) for x,y,sd,l in V]
me=bpy.data.meshes.new('paper_plane'); me.from_pydata(co(),[],F); ul=me.uv_layers.new(name='UVMap'); 
for l in me.loops: ul.data[l.index].uv=UV[l.vertex_index]
at=me.attributes.new('crease','FLOAT','POINT'); at.data.foreach_set('value',CR); me.materials.append(M['paper'])
# smooth the curved wing but keep the fold lines sharp
me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.update()
pl=bpy.data.objects.new('PaperPlane',me); Cact.objects.link(pl)
bmesh_sharp=[]
for e in me.edges:
    a,b_=[V[i] for i in e.vertices]; e.use_edge_sharp=all(abs(p[0]-KF*p[1])<1e-6 for p in(a,b_))
pl.shape_key_add(name='Basis')
for nm,k in(('flex',dict(flex=1)),('twist',dict(twist=1))):
    sk=pl.shape_key_add(name=nm); sk.slider_min=-2; sk.slider_max=2
    for i,p in enumerate(co(**k)): sk.data[i].co=p
q=flight.compute(); kb=me.shape_keys.key_blocks; pl.rotation_mode='QUATERNION'; prev=None
cam=bpy.data.objects.new('Cam',bpy.data.cameras.new('Cam')); sc.collection.objects.link(cam); sc.camera=cam; cam.rotation_mode='QUATERNION'; pc=None
for f in range(301):
    R=Matrix.Rotation(q['yaw'][f],4,'Z')@Matrix.Rotation(q['pitch'][f]+.03,4,'X')@Matrix.Rotation(q['bank'][f],4,'Y'); Q=R.to_quaternion()
    if prev and prev.dot(Q)<0: Q.negate()
    prev=Q; pl.location=q['pos'][f]; pl.rotation_quaternion=Q; key(pl,'location',f); key(pl,'rotation_quaternion',f)
    t=f/30; kb['flex'].value=.35*abs(q['bank'][f])+.22*math.sin(t*7.1)+.10*math.sin(t*17); kb['twist'].value=.6*q['bank'][f]+.15*math.sin(t*9.7+1); kb['flex'].keyframe_insert('value',frame=f); kb['twist'].keyframe_insert('value',frame=f)
    c,tg=Vector(q['cam'][f]),Vector(q['tgt'][f]); Q=(tg-c).to_track_quat('-Z','Y')@Matrix.Rotation(-q['roll'][f],4,'Z').to_quaternion()
    if pc and pc.dot(Q)<0: Q.negate()
    pc=Q; cam.location=c; cam.rotation_quaternion=Q; key(cam,'location',f); key(cam,'rotation_quaternion',f); cam.data.dof.focus_distance=float(np.linalg.norm(q['cam'][f]-q['pos'][f])); cam.data.dof.keyframe_insert('focus_distance',frame=f)
linear(pl); linear(cam)
cam.data.lens=27; cam.data.sensor_width=36; cam.data.clip_end=4000; cam.data.clip_start=.05; cam.data.dof.use_dof=True; cam.data.dof.aperture_fstop=2.2; cam.data.dof.aperture_blades=0

# ---------------- sun and render settings ----------------
sl=bpy.data.lights.new('Sun','SUN'); sl.energy=6.2; sl.color=(1.0,.56,.25); sl.angle=math.radians(1.2); so=bpy.data.objects.new('Sun',sl); so.rotation_euler=(-Vector(mats.SUN)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(so)
hl=bpy.data.lights.new('PlaneSun','SUN'); hl.energy=2.6; hl.color=(1.0,.66,.38); hl.angle=math.radians(3); ho=bpy.data.objects.new('PlaneSun',hl); sc.collection.objects.link(ho)   # soft extra sunlight that only touches the paper
ho.rotation_euler=(-Vector((.45,.75,.62))).to_track_quat('-Z','Y').to_euler(); hc=bpy.data.collections.new('PlaneOnly'); hc.objects.link(pl); ho.light_linking.receiver_collection=hc
sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=16; c.use_fast_gi=True; c.fast_gi_method='REPLACE'; c.ao_bounces_render=1; sc.world.light_settings.distance=8; c.use_adaptive_sampling=True; c.adaptive_threshold=.04; c.adaptive_min_samples=8; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.denoising_input_passes='RGB_ALBEDO_NORMAL'; c.denoising_prefilter='FAST'
c.max_bounces=2; c.diffuse_bounces=2; c.glossy_bounces=2; c.transmission_bounces=2; c.sample_clamp_indirect=3; c.sample_clamp_direct=30; c.caustics_reflective=False; c.caustics_refractive=False; c.blur_glossy=.5
sc.render.resolution_x=1280; sc.render.resolution_y=720; sc.render.fps=30; sc.frame_start=0; sc.frame_end=299; sc.render.use_motion_blur=True; sc.render.motion_blur_shutter=.36; sc.render.use_persistent_data=False
sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_mode='RGB'; sc.render.image_settings.color_depth='16'; sc.render.image_settings.exr_codec='DWAA'
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)),'city.blend'))
print('built in %.0fs'%(time.time()-t0),'objects',len(bpy.data.objects),'mesh faces',sum(len(m.polygons) for m in bpy.data.meshes))
