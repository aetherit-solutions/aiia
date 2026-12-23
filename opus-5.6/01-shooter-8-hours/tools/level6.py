"""Mission V: the opera house. Foyer, horseshoe auditorium with a chandelier, orchestra pit, stage, scene dock."""
import sys; sys.path.insert(0,'tools')
from props import *
from level3 import lampost, grate, YZ
from shapely.geometry import Point
CR='f6ead2'; WINE='b43c44'; GILT='f0b648'; ST='eadfc6'
def bust(lv,s=1.0,tint='f4f1ea',dress='2350a6'):
    """porcelain spectator"""
    lv.lathe([(0,0),(.24,0),(.27,.12),(.17,.42),(.22,.60),(.19,.72),(.07,.78),(.06,.86)],'glaze',dress,seg=9); 
    lv.lathe([(.06,.84),(.115,.92),(.125,1.02),(.10,1.13),(.05,1.19),(0,1.20)],'glaze',tint,seg=9)
from shapely.affinity import scale as shs, translate as sht
ELL=lambda x,z,a,b: sht(shs(Point(0,0).buffer(1,7),a,b),x,z)
def medal(lv,a=.46,b=.32,z=.46,tint=COB):
    """gilt oval with a porcelain face, on a wall facing -y"""
    lv.poly(ELL(0,z,a,b).difference(ELL(0,z,a*.74,b*.74)),-.02,.09,'plain',GILT,frame=UP,bev=.02,col=False,cls='vl'); lv.poly(ELL(0,z,a*.8,b*.8),-.02,.04,'glaze','eef0f0',frame=UP,bev=0,col=False,cls='vl'); lv.poly(Polygon([(c*a*.52*math.cos(q*pi/8),z+c*b*.6*math.sin(q*pi/8)) for q in range(16) for c in ((1,.42)[q%2],)]),.03,.06,'glaze',tint,frame=UP,bev=.01,col=False,cls='vl')
def swag(lv,x0,x1,z,drop=.2,r=.035,y=-.06,R=0):
    t=np.linspace(0,1,8); X=x0+(x1-x0)*t; lv.tube([(x,y-(x*x/(2*R) if R else 0),z-drop*4*q*(1-q)) for x,q in zip(X,t)],r,'plain',GILT,seg=4)
def panel(lv,x0,z0,x1,z1,w=.10,tint=GILT,d=.05):
    P=sbox(x0,z0,x1,z1); lv.poly(P.difference(P.buffer(-w,join_style=2)),-.01,d,'plain',tint,frame=UP,bev=.012,col=False,cls='vl')
def loge(lv,z,seed,r):
    """a box beside the stage: curtained niche, gilt balcony, one guest"""
    A=lv.arch(0,2.7,2.5,z,rise=.9) if True else None
    lv.poly(A,-.0,.02,'fabric','5a1c22',frame=UP,bev=0,col=False); lv.poly(A.buffer(.24,join_style=1).difference(A),-.01,.13,'plain',GILT,frame=UP,bev=.03,col=False,cls='vl')
    for sg in (-1,1): curtain(lv,sg*.75,sg*1.35,-.16,z+.9,z+3.0,amp=.06,cls='vl')
    B=Polygon([(-1.7,0),(1.7,0)]+[(1.7*math.cos(a),-.75*math.sin(a)) for a in np.linspace(0,pi,13)[1:-1]]); lv.poly(B,z-.35,z+.02,'plaster',CR,bev=.03,smooth=40,col=False); lv.poly(B.difference(B.buffer(-.14)).difference(sbox(-1.5,-.08,1.5,.1)),z,z+.85,'plaster',CR,bev=.03,smooth=40,col=False)
    for zz in (z-.38,z+.10,z+.82): lv.poly(B.buffer(.03).difference(B.buffer(-.17)).difference(sbox(-1.5,-.08,1.5,.1)),zz,zz+.07,'plain',GILT,bev=0,col=False,cls='vl')
    with lv.at(0,-.76,z): medal(lv,.36,.25,.48,TEAL)
    with lv.at(-.35+.7*float(r.random()),-.34,z+.25,yaw=180): bust(lv,dress=[COB,RED,TEAL,'d9b25c'][seed%4])
def seats(lv,x0,x1,y,r):
    """a row of stalls facing north"""
    n=max(1,int((x1-x0)/.62)); w=(x1-x0)/n
    lv.box(x0,y-.30,.12,x1,y+.26,.46,'fabric',WINE,bev=.05,cls='lm',col=False); lv.box(x0,y-.42,.10,x1,y-.28,1.02,'fabric',WINE,bev=.05,cls='lm',col=False); lv.box(x0-.02,y-.45,.98,x1+.02,y-.25,1.06,'wood','b98a58',bev=.02,cls='vl',col=False)
    for i in range(n+1): lv.box(x0+i*w-.03,y-.40,0,x0+i*w+.03,y+.24,.66,'wood','8a5a38',bev=.01,cls='vl',col=False)
    lv.cbox(x0-.05,y-.45,0,x1+.05,y+.26,.98)
def curtain(lv,x0,x1,y,z0,z1,tint=WINE,k=1.0,amp=.16,cls='lm'):
    n=int(abs(x1-x0)*7*k); lv.grid(lambda u,v:(x0+(x1-x0)*u,y+amp*np.sin(u*abs(x1-x0)*5.2)*(1-.35*v),z1+(z0-z1)*v),n,3,'fabric',tint,cls=cls,two=True)
def door2(lv,id,x,y,z,w,h,tint=RED):
    with lv.dynamic(id,x,y,z):
        for sg in (-1,1):
            lv.box(min(x,x+sg*w/2)+.02,y-.06,z,max(x,x+sg*w/2)-.02,y+.06,z+h,'paintwood',tint,bev=.02,col=False)
            for a,b in ((.25,1.5),(1.75,h-.3)): lv.box(x+sg*w/4-w/4+.22,y-.09,z+a,x+sg*w/4+w/4-.22,y+.09,z+b,'paintwood',tint,bev=.03,col=False)
            lv.box(x+sg*.10-.03,y-.13,z+1,x+sg*.10+.03,y+.13,z+1.3,'metal',BRASS,bev=.01,col=False)
        lv.dyn['boxes'].append([x-w/2,y-.12,z,x+w/2,y+.12,z+h])
def wave(lv,x0,x1,y,h,tint,crest='f3efe2',n=None,seed=0,cls='lm',col=True):
    """painted cut-out sea"""
    L=x1-x0; n=n or int(L/1.5); u=np.linspace(0,1,n*8+1); a=u*n*2*pi; X=x0+L*u+.26*np.sin(a+seed)*1.0; Z=h+.24*np.cos(a+seed)+.05*np.cos(2*a+seed)
    P=Polygon([(x0,0)]+[(x1,0)]+[(X[i],Z[i]) for i in range(len(X)-1,-1,-1)]).buffer(0)
    lv.poly(P,-y-.03,-y+.03,'paintwood',tint,frame=UP,bev=.0,cls=cls,col=False); C=P.difference(P.buffer(-.12)).intersection(sbox(x0,h-.42,x1,h+1)); lv.poly(C,-y-.045,-y+.045,'paintwood',crest,frame=UP,bev=0,cls=cls,col=False)
    if col: lv.cbox(x0,y-.06,0,x1,y+.06,h-.05)
def build():
    lv=LV('l6',66); r=lv.r
    lv.meta=dict(sun=(-.42,-.80,.27),sunK=15,sunC='ffa85c',skyK=1.0,sky=[(-1,'6a5660'),(-.03,'b8806a'),(.015,'ffc27a'),(.10,'ffae7c'),(.24,'d8a09a'),(.48,'7f86b8'),(1,'35508c')],bounds=(-32,-52,-3,46,50,20),title='The Opera House',cloud=[.5,.36],cloudC='ffc89a',cloudS='8f6a80',verb='hall',fog=dict(c='c89a80',k=.35,s=.18,d=.0035,h=.02,y=0,m=.6),amb=(.075,.058,.050),lumRef=.46,adapt=2.4,beamK=.040)
    G=4.2; SZ=1.2
    # ------------------------------------------------ foyer x -15..15, y -44..-16
    FX=15; F0=-44; F1=-16; FH=10.4
    lv.floor((-FX,F0,FX,F1+.65),0,'glaze','e6dcc8',th=.5)
    for i in range(20):
        for j in range(19):
            if (i+j)%2==0: lv.box(-15+i*1.5,-44+j*1.5,0,-13.5+i*1.5,min(-42.5+j*1.5,F1),.008,'glaze','6d7c92',bev=0,skip='bnsew',col=False)
    lv.box(-1.5,-43.6,0,1.5,-30.2,.03,'fabric',WINE,bev=0,skip='b',col=False,cls='lm')
    wins=[lv.arch(x,2.6,6.4,1.0) for x in (3,8.4,21.6,27)]+[lv.arch(15,3.2,4.4,0)]
    with lv.at(-FX,F0,0): lv.wall(30,FH,.6,'plaster',CR,opens=wins)
    with lv.at(0,F0-.05,0,yaw=180): door(lv,0,0,2.4,3.9,RED,depth=-.30)
    lv.cbox(-2,F0-.6,0,2,F0-.3,5)
    for x in (-12,-6.6,6.6,12):
        for k in range(1,3): lv.box(x-1.3+k*.867-.03,F0-.36,1.0,x-1.3+k*.867+.03,F0-.30,7.2,'wood','d8c8a8',bev=0,col=False,cls='vl')
        for z in (2.6,4.2,5.8): lv.box(x-1.3,F0-.36,z,x+1.3,F0-.30,z+.06,'wood','d8c8a8',bev=0,col=False,cls='vl')
        lv.cbox(x-1.4,F0-.5,.9,x+1.4,F0-.2,7.4)
        for sg in (-1,1): curtain(lv,x+sg*1.25,x+sg*2.05,F0+.18,.1,7.6,amp=.10)
    for a,b in ((-FX-.5,-FX),(FX,FX+.5)): lv.box(a,F0-.5,-.5,b,F1+.5,FH,'plaster',CR)
    lv.box(-FX-.5,F0-.6,FH,FX+.5,F1+.6,FH+.4,'plaster','f3e6cc',bev=0)
    for x in (-FX,FX-.05): lv.box(x,F0,0,x+.05,F1,1.25,'wood','a8764a',bev=0,col=False,skip='b')
    # mirrors and gilt frames along the sides
    for x,sg in ((-FX+.06,1),(FX-.06,-1)):
        for y in (-40,-34.4,-28.8):
            with lv.at(x,y,0,yaw=90*sg):
                lv.box(-1.35,-.04,1.6,1.35,.05,5.6,'plain',GILT,bev=.03,col=False); lv.box(-1.15,-.07,1.8,1.15,.0,5.4,'azulejo','e8f0f2',bev=.0,col=False,cls='lm')
            with lv.at(x,y+2.8,0,yaw=90*sg): walllamp(lv,3.0,power=150)
    # columns
    for x in (-9.6,9.6):
        for y in (-38,-31,-23.4):
            with lv.at(x,y,0): lv.box(-.55,-.55,0,.55,.55,.3,'ashlar',ST,bev=.04,col=False); lv.lathe([(.5,.3),(.52,.4),(.40,.55),(.38,9.4),(.52,9.7),(.56,9.9),(.56,FH)],'glaze','f1e7d6',seg=18,cls='lm'); lv.lathe([(.40,.55),(.42,.6),(.42,.7),(.39,.75)],'plain',GILT,seg=18); lv.lathe([(.385,9.3),(.46,9.4),(.46,9.55),(.40,9.6)],'plain',GILT,seg=18); lv.ccyl(.5,0,FH,10)
    # grand stair and upper landing
    n=21; run=.40; y0=-22.6-n*run
    with lv.at(0,-22.6,0): 
        pass
    with lv.at(0,y0,0): stairs(lv,5.2,n,G/n,run,cheek=.35)
    for i in range(n): lv.box(-1.5,y0+i*run-.015,i*G/n,1.5,y0+(i+1)*run,(i+1)*G/n+.015,'fabric',WINE,bev=0,skip='b',col=False,cls='lm'); lv.box(-1.62,y0+i*run-.045,i*G/n+.012,1.62,y0+i*run-.015,i*G/n+.04,'plain',GILT,bev=0,col=False,cls='vl') if i else None
    lv.box(-1.5,-22.62,G+.012,1.5,F1-.3,G+.034,'fabric',WINE,bev=0,skip='b',col=False,cls='lm')
    # coffered ceiling, cornice, pilasters, door cases
    for y in (-38,-31,-23.4): lv.box(-FX,y-.35,FH-.5,FX,y+.35,FH,'plaster','f3e6cc',bev=.03,col=False); lv.box(-FX,y-.12,FH-.54,FX,y+.12,FH-.5,'plain',GILT,bev=0,col=False,cls='vl')
    for x in (-9.6,9.6): lv.box(x-.35,F0,FH-.48,x+.35,F1,FH,'plaster','f3e6cc',bev=.03,col=False); lv.box(x-.12,F0,FH-.52,x+.12,F1,FH-.48,'plain',GILT,bev=0,col=False,cls='vl')
    for a,b,c,d in ((-FX,F0,FX,F0+.3),(-FX,F1-.3,FX,F1),(-FX,F0,-FX+.3,F1),(FX-.3,F0,FX,F1)): lv.box(a,b,FH-.55,c,d,FH-.1,'plaster','f3e6cc',bev=.04,col=False); lv.box(a-(.04 if c-a<1 else 0),b-(.04 if d-b<1 else 0),FH-.62,c+(.04 if c-a<1 else 0),d+(.04 if d-b<1 else 0),FH-.55,'plain',GILT,bev=0,col=False,cls='vl')
    with lv.at(0,F1,0):
        for x,w,h,z in ((-8,2.8,3.4,0),(8,2.8,3.4,0),(0,3.4,4.0,G)): A=lv.arch(x,w,h,z); O=A.buffer(.34,join_style=1).intersection(sbox(-20,z,20,20)); lv.poly(O.difference(A),-.02,.14,'plain',GILT,frame=UP,bev=.03,col=False,cls='vl')
        for x in (-12.6,-4.3,4.3,12.6): lv.box(x-.45,-.14,G,x+.45,.02,FH-.55,'plaster','f3e6cc',bev=.03,col=False); lv.box(x-.55,-.2,FH-1.1,x+.55,.02,FH-.7,'plain',GILT,bev=.03,col=False)
        for x in (-8.4,8.4): panel(lv,x-2.6,G+1.2,x+2.6,FH-1.5,.09)
    lv.box(-FX,-22.6,G-.5,FX,F1,G,'ashlar',ST,bev=.03); lv.box(-2,F1-.05,G-.3,2,F1+.65,G,'ashlar',ST,bev=0); lv.floor((-FX,-22.6,FX,F1),G+.012,'paving','ece4d4',th=.01,col=False)
    for a,b in ((-FX,-3.0),(3.0,FX)):
        with lv.at(a,-22.45,G): baluster_rail(lv,b-a,step=.42)
        lv.cbox(a,-22.65,G,b,-22.25,G+1.0)
    for sg in (-1,1): lv.box(sg*2.62-.0 if sg>0 else -3.4,-22.6,0,3.4 if sg>0 else -2.62,-22.0,G-.5,'ashlar',ST,bev=.03)
    # foyer / auditorium wall with two doors below and one arch above
    with lv.at(-FX-.5,F1,0): lv.wall(31,FH,.6,'plaster',CR,opens=[lv.arch(7.5,2.8,3.4,0),lv.arch(23.5,2.8,3.4,0),lv.arch(15.5,3.4,4.0,G)])
    for i,x in ((1,-8),(2,8)): door2(lv,f'o{i}',x,F1-.18,0,2.8,3.4)
    door2(lv,'o3',0,F1-.18,G,3.4,4.0)
    for x,z in (): lv.box(x-1.1,F1-.75,z,x+1.1,F1-.60,z+.42,'plain',GILT,bev=.03,col=False)
    lv.light(0,-34,FH-1.6,'ffd9a0',900,r=.8); lv.light(0,-20,FH-1.4,'ffd9a0',420,r=.6); lv.light(-8,-19.4,G-.8,'ffc27a',90); lv.light(8,-19.4,G-.8,'ffc27a',90)
    with lv.at(0,-34,FH):
        lv.lathe([(.05,0),(.05,-1.2)],'plain',GILT,seg=8,flip=True); 
        for R,z in ((1.7,-1.9),(1.0,-1.3)):
            t=np.linspace(0,2*pi,25); lv.tube([(R*np.cos(a),R*np.sin(a),z) for a in t],.05,'plain',GILT)
            for k in range(int(R*9)): a=2*pi*k/int(R*9); lv.cyl(R*np.cos(a),R*np.sin(a),z+.05,z+.27,.045,'plain','ffe0a8',em=.8,seg=6,col=False)
        for k in range(6): a=pi/3*k; lv.tube([(0,0,-.9),(1.7*np.cos(a),1.7*np.sin(a),-1.9)],.02,'plain',GILT,seg=4)
    for x,y,w,a in ((-6,-36,2.4,0),(6,-36,2.4,0),(-12.4,-27,2.4,90),(12.4,-27,2.4,90),(-6.2,-29.6,2.4,90),(6.2,-29.6,2.4,90)):
        with lv.at(x,y,0,yaw=a),lv.opt(kind=2): lv.box(-w/2,-.45,0,w/2,.45,.5,'fabric',WINE,bev=.06); lv.box(-w/2,-.14,.5,w/2,.14,1.1,'fabric',WINE,bev=.06); lv.box(-w/2-.05,-.18,1.08,w/2+.05,.18,1.16,'wood','b98a58',bev=.02)
    with lv.at(-12.6,-20,0): lv.box(-1.8,-.4,0,1.8,.4,1.05,'wood','a06c40',bev=.03); lv.box(-1.95,-.5,1.05,1.95,.5,1.13,'ashlar','d8cdb8',bev=.02)   # cloakroom counter
    for x,y in ((-13.6,-42.4),(13.6,-42.4),(-3.9,-42.8),(3.9,-42.8)):
        with lv.at(x,y,0): pot(lv,.36,.55,plant='bush') if False else amphora(lv,1.2,'5b83c4','glaze')
    # ------------------------------------------------ auditorium: walls x +-19, y -15.4..20
    AX=19; A0=-15.4; A1=20; H=15.0
    pit=sbox(-7.4,15.6,7.4,18.9)
    lv.floor(sbox(-AX,A0,AX,A1+.4).difference(pit),0,'wood','a8764a',th=.4)
    lv.box(-AX,A0,0,AX,-13.2,.03,'fabric',WINE,bev=0,skip='b',col=False,cls='lm') if 0 else None
    for x0,x1 in ((-1.3,1.3),): lv.box(x0,-13,0,x1,14.4,.03,'fabric',WINE,bev=0,skip='b',col=False,cls='lm')
    outer=sbox(-AX,A0,AX,15.2)
    t=np.linspace(pi,2*pi,25); hs=Polygon([(14.4,16)]+[(14.4,16),(-14.4,16)]+[(14.4*math.cos(a),1+12.2*math.sin(a)) for a in t]).buffer(0)
    hole=lambda sg: sbox(min(sg*16.5,sg*18.9),4.5,max(sg*16.5,sg*18.9),13.0)
    ring=outer.difference(hs)
    # outer wall: wine red above a panelled dado
    for sg in (-1,1): lv.box(min(sg*AX,sg*(AX+.5)),A0-.6,-.4,max(sg*AX,sg*(AX+.5)),A1+1,H+1,'plaster','b0554c'); lv.box(min(sg*AX,sg*(AX-.05)),A0,0,max(sg*AX,sg*(AX-.05)),A1,1.3,'wood','9a6a42',bev=0,col=False,skip='b')
    back=Polygon([(-AX-.5,0),(AX+.5,0),(AX+.5,H+1),(-AX-.5,H+1)]).difference(unary_union([lv.arch(-8,2.8,3.4,0),lv.arch(8,2.8,3.4,0),lv.arch(0,3.4,4.0,G)])); lv.poly(back,-(A0),-(A0)+.05,'plaster','b0554c',frame=UP,bev=0,col=False); lv.box(-AX-.5,A0-.6,FH,AX+.5,A0,H+1,'plaster','b0554c')
    for sg in (-1,1): lv.box(min(sg*FX,sg*(AX+.5)),F1,-.4,max(sg*FX,sg*(AX+.5)),A0,FH,'plaster','b0554c')
    # three tiers
    for k,z in enumerate((G,7.9,11.4)):
        P=ring.difference(unary_union([hole(1),hole(-1)])) if k==0 else ring
        lv.poly(P,z-.34,z,'wood','8f6240',bev=.0,back=('plaster',CR),side='plaster',sidetint=CR,smooth=40)
        front=hs.difference(hs.buffer(-.22)).intersection(sbox(-20,-20,20,15.2)); top=z+1.0
        lv.poly(front,z-.55,top,'plaster',CR,bev=.05,smooth=40); lv.poly(hs.buffer(.05).difference(hs.buffer(-.30)).intersection(sbox(-20,-20,20,15.2)),top,top+.09,'fabric',WINE,bev=.03,col=False); 
        for zz in (z-.42,z+.12,z+.80): lv.poly(hs.difference(hs.buffer(-.26)).intersection(sbox(-20,-20,20,15.2)),zz,zz+.06,'plain',GILT,bev=.0,col=False,cls='vl')
        # medallions and candle sconces on the front
        arc=[(-14.4,y) for y in np.arange(13.6,1.4,-2.4)]+[(14.4*math.cos(a),1+12.2*math.sin(a)) for a in np.linspace(pi,2*pi,17)[1:-1]]+[(14.4,y) for y in np.arange(1.8,14,2.4)]
        for i,(x,y) in enumerate(arc):
            nx,ny=(-math.copysign(1,x),0) if y>1.2 else (-(x)/14.4**2,-(y-1)/12.2**2); q=math.hypot(nx,ny); nx/=q; ny/=q; yaw=math.degrees(math.atan2(ny,nx))+90
            with lv.at(x+nx*.24,y+ny*.24,z,yaw=yaw):
                if i%2==0: lv.lathe([(0,.05),(.22,.03),(.25,0)],'plain',GILT,seg=12) if False else medal(lv,tint=COB if k%2==0 else TEAL)
                if i%2==0:
                    for sg in (-1,1): swag(lv,sg*.42,sg*1.12,.62,.24,R=0 if y>1.2 else 11)
                else:
                    lv.tube([(0,0,.45),(0,-.18,.40),(0,-.22,.52)],.018,'plain',GILT,seg=4)
                    with lv.at(0,-.22,0): lv.lathe([(.035,.52),(.05,.60),(.045,.74),(0,.86)],'plain','ffd790',seg=6,em=.9)
            if i%2==1 and i%4==1: lv.light(x+nx*.8,y+ny*.8,z+.7,'ffb868',46,r=.12)
            # spectators, posts and box walls on the ring
            if k>0:
                bx,by=x-nx*.9,y-ny*.9
                if r.random()<.72:
                    with lv.at(bx,by,z+.42,yaw=yaw+180+float(r.random()*16-8)): bust(lv,dress=[COB,RED,TEAL,'d9b25c','3a3440'][r.integers(5)])
            if i%2==0:
                with lv.at(x-nx*.35,y-ny*.35,0): lv.cyl(0,0,z,(7.9,11.4,H)[k]-.34,.075,'plain',GILT,seg=8,col=False); 
                if k==0:
                    with lv.at(x-nx*.35,y-ny*.35,0): lv.cyl(0,0,0,G-.34,.13,'glaze','f1e7d6',seg=10); lv.ccyl(.16,G,7.6,6)
    # valances hanging in the boxes of the upper tiers
    ax=np.array([-14.5]*2+[14.5*math.cos(a) for a in np.linspace(pi,2*pi,49)]+[14.5]*2); ay=np.array([15.2,8]+[1+12.3*math.sin(a) for a in np.linspace(pi,2*pi,49)]+[8,15.2]); al=np.r_[0,np.cumsum(np.hypot(np.diff(ax),np.diff(ay)))]; Lr=al[-1]
    for z in (7.9,11.4,H):
        lv.grid(lambda u,v,z=z:(np.interp(u*Lr,al,ax),np.interp(u*Lr,al,ay),(z-(.5 if z<H else 0))-v*(.34+.22*np.abs(np.sin(u*Lr*pi/1.3)))),int(Lr*4),2,'fabric',WINE,cls='vl',two=True)
    # gilt mouldings on the red walls
    for lvl,(z0,z1) in enumerate(((1.55,3.55),(G+.5,7.3),(8.4,10.8),(11.9,14.5))):
        for sg in (-1,1):
            for y in np.arange(-13.3,11.5 if lvl else 3.2,3.3):
                with lv.at(sg*AX-sg*.01,float(y)+.35,0,yaw=90*-sg): panel(lv,-1.35,z0,1.35,z1)
        for x in ((-16.4,-12.6,-3.4,0,3.4,12.6,16.4) if lvl==0 else (-16,-12,-8,-4.4,4.4,8,12,16) if lvl==1 else (-16,-12,-8,-4,0,4,8,12,16)):
            with lv.at(x,A0+.06,0,yaw=180): panel(lv,-1.35,z0,1.35,z1)
    # stairs from the stalls up to the gallery, against the side walls
    for sg in (-1,1):
        with lv.at(sg*17.7,13.0,0,yaw=180): stairs(lv,2.3,21,G/21,.40,mat='wood',tint='a8764a',cheek=0)
        lv.box(min(sg*16.35,sg*16.5),4.7,0,max(sg*16.35,sg*16.5),13.0,.05,'wood','8f6240',bev=0,col=False)
        lv.box(min(sg*16.3,sg*16.44),4.4,G,max(sg*16.3,sg*16.44),13.1,G+1.0,'plaster',CR,bev=.03); lv.box(min(sg*16.3,sg*18.95),13.0,G,max(sg*16.3,sg*18.95),13.14,G+1.0,'plaster',CR,bev=.03)
    # ceiling and painted dome
    dome=Point(0,2).buffer(11.4,12); lv.poly(sbox(-AX-.5,A0-.6,AX+.5,A1+1).difference(dome),H,H+.4,'plaster',CR,bev=0)
    with lv.at(0,2,0):
        lv.lathe([(11.4,H),(10.4,H+1.5),(7.8,H+2.7),(4.2,H+3.4),(1.5,H+3.6)],'plain','6f9ccc',seg=36,cls='lm',flip=True); lv.lathe([(1.5,H+3.6),(0,H+3.6)],'plain',GILT,seg=24,flip=True); lv.cbox(-11,-11,H+3.7,11,11,H+4.0)
        for a in np.linspace(0,2*pi,13)[:-1]: lv.tube([(R*math.cos(a),R*math.sin(a),z) for R,z in ((11.4,H),(10.4,H+1.46),(7.8,H+2.66),(4.2,H+3.36),(1.5,H+3.56))],.07,'plain',GILT,seg=5)
        tt=np.linspace(0,2*pi,37); lv.tube([(11.4*math.cos(a),11.4*math.sin(a),H-.03) for a in tt],.14,'plain',GILT,seg=6)
        for q in range(70):
            a=float(r.random()*2*pi); R=2+8.2*float(r.random())**.7; z=H+float(np.interp(R,(1.5,4.2,7.8,10.4,11.4),(3.6,3.4,2.7,1.5,0)))-.05; sz=.06+.08*float(r.random())
            with lv.at(R*math.cos(a),R*math.sin(a),z,yaw=q*31): lv.poly(Polygon([(sz*(1 if j%2==0 else .38)*math.cos(j*pi/5),sz*(1 if j%2==0 else .38)*math.sin(j*pi/5)) for j in range(10)]),-.02,.0,'plain',GILT,bev=0,col=False,cls='vl',em=.25)
        for a in np.linspace(0,2*pi,9)[:-1]: lv.light(9.4*math.cos(a),9.4*math.sin(a),H+.3,'ffe0b0',420,r=.5)
    # the chandelier
    CZ=9.6
    with lv.dynamic('chand',0,1,CZ):
        lv.box(-.03,.97,CZ+2.4,.03,1.03,CZ+8.6,'metal','6a5a3a',bev=0,col=False)
        with lv.at(0,1,CZ):
            lv.lathe([(0,-.5),(.18,-.4),(.42,-.05),(.24,.35),(.16,1.0),(.34,1.4),(.12,1.9),(.06,2.5)],'plain',GILT,seg=14)
            for R,z in ((2.7,.15),(1.9,1.0),(1.0,1.75)):
                tt=np.linspace(0,2*pi,29); lv.tube([(R*np.cos(a),R*np.sin(a),z) for a in tt],.07,'plain',GILT,seg=6); m=int(R*8)
                for q in range(m):
                    a=2*pi*q/m; cx,cy=R*np.cos(a),R*np.sin(a)
                    with lv.at(cx,cy,z): lv.lathe([(.10,.05),(.11,.10),(.05,.11),(.045,.36),(0,.46)],'plain','ffe2a8',seg=6,em=.9); lv.lathe([(0,-.42),(.05,-.32),(0,-.12)],'glaze','cfe6f2',seg=5)
                for q in range(8): a=pi/4*q; lv.tube([(.15*np.cos(a),.15*np.sin(a),z+.35),(R*.6*np.cos(a),R*.6*np.sin(a),z-.25),(R*np.cos(a),R*np.sin(a),z)],.035,'plain',GILT,seg=5)
        lv.dyn['boxes'].append([-1.7,-.7,CZ-.4,1.7,2.7,CZ+1.6])
    lv.light(0,1,CZ-1.6,'ffdca4',1700,r=1.4)
    # stalls: rows with aisles
    for i,y in enumerate((-8.2,-5.4,-2.6,.2,3.0,5.8,8.6)):
        w=11.2 if y>-3 else 9.0 if y>-7 else 7.0
        for a,b in ((-w,-1.9),(1.9,w)):
            if (i,a>0) in ((2,True),(5,False)): m=(a+b)/2; seats(lv,a,m-1,y,r); seats(lv,m+1,b,y,r) ; continue
            seats(lv,a,b,y,r)
    for x,y in ((-6,-8.2),(5,3.0),(-8,.2),(7,8.6),(-4,8.6),(9,-2.6)):
        with lv.at(x,y,.44,yaw=180): bust(lv,dress=[COB,RED,TEAL][r.integers(3)])
    for sg in (-1,1):
        for y in (-6,4): 
            with lv.at(sg*(AX-.06),y,0,yaw=90*-sg): walllamp(lv,2.5,power=120)
            with lv.at(sg*(AX-.06),y,G,yaw=90*-sg): walllamp(lv,2.2,power=80)
    for x,y in ((-15.6,-3),(15.6,-3),(-8,-11),(8,-11),(-15.6,10),(15.6,10)): lv.light(x,y,3.4,'ffc98a',170,r=.3)
    for x in (-5.5,5.5): lv.light(x,17.2,7.5,'ffdca8',420,r=.4)
    # orchestra pit
    PZ=-1.5; lv.floor((-7.4,15.6,7.4,18.9),PZ,'wood','7a5236',th=.3)
    for a,b,c,d in ((-7.4,15.55,7.4,15.6),(-7.4,18.9,7.4,18.95),(-7.45,15.55,-7.4,18.95),(7.4,15.55,7.45,18.95)): lv.box(a,b,PZ,c,d,.0,'wood','8f6240',bev=0)
    lv.box(-7.6,15.3,0,-1.1,15.55,.85,'wood','8f6240',bev=.03); lv.box(1.1,15.3,0,7.6,15.55,.85,'wood','8f6240',bev=.03)
    with lv.at(0,18.2,PZ,yaw=180): stairs(lv,2.0,8,1.5/8,.325,mat='wood',tint='a8764a')
    for x,y in ((-5.6,16.6),(-3.6,17.6),(3.6,17.6),(5.6,16.6)):
        with lv.at(x,y,PZ),lv.opt(kind=2): lv.lathe([(0,0),(.3,0),(.42,.25),(.44,.7),(.40,.74),(0,.76)],'metal',COPPER,seg=14); lv.ccyl(.44,0,.76,8)
    lv.light(0,17,PZ+1.1,'ffb060',60)
    # ------------------------------------------------ stage x -13..13, y 18.9..42, z SZ
    lv.floor(unary_union([sbox(-13,20,13,42),sbox(-11,18.9,11,20.2)]),SZ,'wood','b88a58',th=.35); lv.box(-7.4,18.86,0,7.4,18.9,SZ-.35,'wood','8f6240',bev=0,col=False)
    lv.box(-11,18.9,0,-7.4,20.4,SZ-.35,'wood','8f6240',bev=0); lv.box(7.4,18.9,0,11,20.4,SZ-.35,'wood','8f6240',bev=0); lv.cbox(-7.4,18.9,PZ,7.4,19.4,SZ-.1)
    for sg in (-1,1):
        with lv.at(sg*9.3,16.86,0): stairs(lv,2.2,6,.2,.34,mat='wood',tint='a8764a')
    for x in np.arange(-6.6,6.7,1.2):  # footlights
        with lv.at(float(x),19.15,SZ): lv.lathe([(.15,0),(.17,.10),(.10,.16)],'plain',GILT,seg=8,arc=(pi,2*pi)); lv.box(-.09,.0,.03,.09,.05,.13,'plain','ffe0a0',em=.9,bev=0,col=False,cls='vl')
    for x in (-5,0,5): lv.light(x,19.7,SZ+.4,'ffcf90',90,r=.2)
    # proscenium
    op=Polygon([(-10.5,0),(10.5,0),(10.5,9.0)]+[(10.5*math.cos(a),9.0+2.4*math.sin(a)) for a in np.linspace(0,pi,17)]+[(-10.5,9.0)]).buffer(0); pw=Polygon([(-AX-.5,0),(AX+.5,0),(AX+.5,H+1),(-AX-.5,H+1)])
    lv.poly(pw.difference(op),-21.0,-20.2,'plaster',CR,frame=UP,bev=.04)
    fr_=op.buffer(.55,join_style=1).difference(op.buffer(.05)).intersection(sbox(-20,0,20,20)); lv.poly(fr_,-20.2,-20.02,'plain',GILT,frame=UP,bev=.05,col=False); lv.poly(op.buffer(.95).difference(op.buffer(.75)).intersection(sbox(-20,0,20,20)),-20.2,-20.1,'plain',GILT,frame=UP,bev=.03,col=False)
    with lv.at(0,20.05,12.0): lv.lathe([(0,.2),(.6,.15),(.9,0)],'plain',GILT,seg=20) if 0 else lv.box(-1.3,-.12,-.5,1.3,.12,.9,'glaze',COB,bev=.08,col=False)
    for sg in (-1,1):
        with lv.at(sg*15.2,20.2,0): 
            loge(lv,5.0,sg+1,r); loge(lv,9.7,sg+2,r); panel(lv,-1.7,1.5,1.7,3.7); medal(lv,.8,.6,2.6)
        for x in (12.35,18.25):
            with lv.at(sg*x,20.2,0): lv.box(-.42,-.14,0,.42,.02,H-.7,'plaster',CR,bev=.03,col=False); lv.box(-.52,-.22,0,.52,.02,1.1,'plaster',CR,bev=.03,col=False); lv.box(-.54,-.24,1.1,.54,.02,1.2,'plain',GILT,bev=.02,col=False); lv.box(-.52,-.22,H-1.15,.52,.02,H-.7,'plain',GILT,bev=.04,col=False); panel(lv,-.26,1.7,.26,H-1.6,.035,d=.17)
        lv.light(sg*15.2,18.6,7.6,'ffcf98',260,r=.3)
    lv.box(-AX,19.9,H-.7,AX,20.25,H,'plaster',CR,bev=.05,col=False); lv.box(-AX,19.84,H-.36,AX,20.0,H-.24,'plain',GILT,bev=.02,col=False)
    for sg in (-1,1): swag(lv.__class__ and lv,sg*1.5,sg*4.6,11.0,.5,.05) if 0 else None
    for sg in (-1,1): curtain(lv,sg*7.6,sg*10.7,21.5,SZ,11.6,amp=.22)
    curtain(lv,-10.6,10.6,21.35,8.6,11.8,amp=.2)
    with lv.dynamic('curt',0,21.8,SZ):
        curtain(lv,-10.6,10.6,21.8,SZ+.03,11.5,amp=.2,cls='vl'); lv.box(-10.6,21.7,SZ+.02,10.6,21.9,SZ+.16,'plain',GILT,bev=.02,col=False); lv.dyn['boxes'].append([-10.7,21.6,SZ,10.7,22.0,11])
    # stage house
    for a,b in ((-13.5,-13),): lv.box(a,20.8,-.4,b,42.5,H,'brick','b89a88')
    fw=Polygon([(20.8,-.4),(42.5,-.4),(42.5,H),(20.8,H)]).difference(lv.arch(37.6,3.4,5.0,SZ,flat=True)); lv.poly(fw,13,13.5,'brick','b89a88',frame=YZ)
    lv.box(-13.5,42,-.4,13.5,42.5,H,'brick','b89a88'); lv.box(-13.6,20.8,H,13.6,42.6,H+.4,'plain','6a5a4c',bev=0)
    for y in (24.5,28.5,32.5): 
        for sg in (-1,1): curtain(lv,sg*10.4,sg*13,y,SZ,10.5,tint='2b2a38',amp=.1,k=.8)
        lv.box(-12.8,y-.05,10.5,12.8,y+.05,10.6,'metal',IRON,bev=0,col=False); curtain(lv,-12.8,12.8,y+.1,9.0,10.5,tint='2b2a38',amp=.1,k=.5)
    for y,c in ((26.4,'fff0d8'),(34.4,'ffd8a8')):
        for x in (-7,0,7): lv.light(x,y,9.0,c,1150,r=.3); lv.cyl(x,y,9.1,9.5,.18,'metal',IRON,seg=8,col=False); lv.cyl(x,y,9.02,9.1,.15,'plain','fff0d0',seg=8,col=False,em=.9)
    for x in (-7,0,7): lv.light(x,38.6,SZ+7.6,'ffe6c4',520,r=.4)
    # scenery: painted sea in rows, ship, sun, paper sky
    with lv.at(0,0,SZ):
        for (a,b,y,h,c,s) in ((-9.4,-4.6,25.6,1.15,'3f73b8',0),(4.2,9.4,25.6,1.15,'3f73b8',1),(-3.2,3.4,28.6,1.2,'2f5ea8',2),(-10.4,-6.4,31.4,1.25,'2a5298',3),(6.0,10.4,31.4,1.25,'2a5298',4)): wave(lv,a,b,y,h,c,seed=s)
        for a,b,y in ((-9.4,-4.6,25.6),(4.2,9.4,25.6),(-3.2,3.4,28.6),(-10.4,-6.4,31.4),(6,10.4,31.4)):
            for x in (a+.6,b-.6): lv.tube([(x,y+.05,.9),(x,y+.6,.02)],.03,'wood',WD,seg=4)
        for s,(y,h,c) in enumerate(((36.2,1.5,'3566ac'),(37.6,2.1,'2a5298'))):
            with lv.dynamic(f'sea{s}',0,y,0): wave(lv,-11.8,8.6 if s==0 else 11.8,y,h,c,seed=s*2,cls='vl',col=False)
        with lv.dynamic('ship',-3,36.9,1.6):
            with lv.at(-3,36.9,1.4):
                lv.poly(Polygon([(-2.6,0),(2.2,0),(3.0,1.1),(1.4,.9),(-2.0,.9),(-3.0,1.5)]),-.04,.04,'paintwood','b5622f',frame=UP,bev=0,col=False); lv.box(-.05,-.05,.9,.05,.05,5.6,'wood',WD,bev=0,col=False)
                lv.poly(Polygon([(.15,1.4),(2.3,1.7),(.15,5.3)]),-.02,.02,'paintwood','f4eee0',frame=UP,bev=0,col=False); lv.poly(Polygon([(-.15,1.4),(-1.9,1.6),(-.15,4.8)]),-.02,.02,'paintwood','d8e2ee',frame=UP,bev=0,col=False)
        lv.box(-12.4,41.2,0,12.4,41.3,9.6,'plain','bcd3e6',bev=0,cls='lm')
        sun=Point(4.6,5.2).buffer(1.9,10); lv.poly(sun,-41.18,-41.10,'paintwood','f2b23a',frame=UP,bev=0,col=False)
        for k in range(16): a=2*pi*k/16; q=lambda R,d:(4.6+R*math.cos(a+d),5.2+R*math.sin(a+d)); lv.poly(Polygon([q(2.1,-.1),q(3.0+.4*(k%2),0),q(2.1,.1)]),-41.18,-41.12,'paintwood','f2b23a',frame=UP,bev=0,col=False)
        for x,z,s in ((-7,6.6,1.3),(-1.6,7.6,1.0),(9.6,7.7,.8),(-9.8,3.8,.9)):
            cl=unary_union([Point(x+dx*s,z+dz*s).buffer(q*s,6) for dx,dz,q in ((-1.1,0,.55),(-.3,.35,.75),(.7,.15,.62),(1.4,-.05,.42))]).difference(sbox(x-3,z-2,x+3,z-.35*s)); lv.poly(cl,-41.12,-41.05,'paintwood','f6f2e6',frame=UP,bev=0,col=False)
        for x,s in ((-5,1.0),(-6.8,.7),(8.8,.8)):
            kiln=Polygon([(x-1.4*s,0),(x+1.4*s,0),(x+1.3*s,1.6*s),(x+.45*s,3.4*s),(x+.42*s,4.6*s),(x-.42*s,4.6*s),(x-.45*s,3.4*s),(x-1.3*s,1.6*s)]); lv.poly(kiln,-41.12,-41.04,'paintwood','6f93c4',frame=UP,bev=0,col=False)
        lv.cbox(-12.6,41.0,0,12.6,42,10); lv.cbox(-12.0,35.6,0,8.9,41,4)
        for x,y,s,a in ((-11.4,23.4,1.1,10),(11.6,23.2,1,30),(-11.6,34.2,.9,0),(11.6,29.6,1.1,5),(11.2,33.4,.8,40)):
            with lv.at(x,y,0,yaw=a),lv.opt(kind=2): crate(lv,s)
    # ------------------------------------------------ scene dock and yard to the east
    DX=13.5; lv.floor((DX-.6,33.4,34,44),SZ,'cobbles','d8ccb8',th=.6)
    door2(lv,'dock',13.25,37.6,SZ,.2,.2) if 0 else None
    with lv.dynamic('dock',13.25,37.6,SZ):
        for i in range(8): lv.box(13.16,35.9+i*.425,SZ,13.34,35.9+i*.425+.40,SZ+5.0,'paintwood',TEAL,bev=.015,col=False)
        for z in (.8,2.6,4.3): lv.box(13.08,35.9,SZ+z,13.16,39.3,SZ+z+.16,'metal',IRON,bev=.01,col=False)
        lv.dyn['boxes'].append([13.1,35.9,SZ,13.4,39.3,SZ+5])
    for x0,y0_,x1,y1_ in ((13.5,33.0,34,33.4),(13.5,44,24,44.4)): lv.box(x0,y0_,-.4,x1,y1_,SZ+3.4,'plaster','f3dfc4'); lv.box(x0,y0_-.08,SZ+3.4,x1,y1_+.08,SZ+3.55,'ashlar',ST,bev=.03)
    with lv.at(33.8,33.5,SZ,yaw=90): baluster_rail(lv,10.4,step=.42)
    lv.cbox(33.5,33.4,SZ,34.1,44,SZ+2.2); lv.cbox(24,43.9,SZ,34,44.5,SZ+2.2); 
    with lv.at(24.1,43.9,SZ): baluster_rail(lv,9.8,step=.42)
    for x,y in ((17,34.6),(30,34.4),(22,42.8)): lampost(lv,x,y,SZ,80)
    with lv.at(20,41.8,SZ,yaw=12),lv.opt(kind=2): crate(lv,1.2)
    with lv.at(18.4,42.4,SZ,yaw=40),lv.opt(kind=2): crate(lv,.9)
    with lv.at(26,42.4,SZ): tree(lv,3.4)
    with lv.at(62,58,-14): bottlekiln(lv,34,11,cls='vl')
    skyline(lv,9,5,4,-10,120,.55,cx=70) if 0 else None
    for i in range(26):
        x=46+float(r.random()*60); y=10+float(r.random()*90); 
        if math.hypot(x-62,y-58)<16: continue
        with lv.at(x,y,-16,yaw=float(r.integers(4)*90)): h=6+float(r.random()*10); w=6+float(r.random()*5); lv.box(-w/2,-w/2,0,w/2,w/2,h,'plaster',['fbf4e6','f7ecd8','f3dfc4','e9c9a8'][r.integers(4)],bev=0,skip='b',col=False,cls='vl')
    lv.quad((34,-60,-16),(170,-60,-16),(170,170,-16),(34,170,-16),'plaster','cdb79a',cls='vl')
    # outside of the south windows: a square with house fronts, seen through glass
    lv.floor((-40,-90,40,F0-.6),-.6,'cobbles','d0c4ae',th=.2,col=False)
    for i,x in enumerate((-27,-9,9,27)):
        with lv.at(x,-74,-.6): lv.box(-8,-5,0,8,5,11+2*(i%2),'plaster',['f3dfc4','fbf4e6','e9c9a8','f7ecd8'][i],bev=0,skip='b',col=False,cls='vl')
    # ------------------------------------------------ foes, pickups
    F=lambda t,x,y,z,g,yaw=180,**k: lv.ent('foe',x,y,z,yaw,t=t,g=g,**k)
    for t,x,y,z in (('footman',-5,-25.5,0),('footman',5,-25.5,0),('footman',-12,-32,0),('footman',12,-32,0),('carver',0,-24.4,G),('tureen',-8,-24,0),('tureen',8,-24,0)): F(t,x,y,z,'foy1')
    for t,x,y,z in (('lamplighter',9,-19.6,G),('footman',-8,-20.6,G),('carver',-12.6,-24,0),('carver',12.6,-24,0),('seraph',0,-30,5.6),('warden',-10.4,-21.4,0)): F(t,x,y,z,'foy2')
    for t,x,y,z in (('seraph',-6,4,8),('seraph',6,4,8),('seraph',0,8,9),('footman',-5,11.4,0),('footman',5,11.4,0),('lamplighter',-16.4,2,G),('carver',-12.6,8,0)): F(t,x,y,z,'aud1')
    for t,x,y,z in (('warden',-3.2,1.6,0),('warden',3.2,1.6,0),('warden',0,4.4,0),('matron',0,-1.2,0),('footman',-1,6.8,0),('footman',1,7.2,0),('carver',-3,-3.9,0)): F(t,x,y,z,'cast')
    for t,x,y,z in (('footman',0,-14.2,G),('carver',10,-10.4,G),('footman',-10,-10.4,G)): F(t,x,y,z,'gal')
    for t,x,y,z in (('footman',-6,27.2,SZ),('footman',6,27.2,SZ),('footman',0,30.4,SZ),('carver',-8,33.6,SZ),('carver',8,33.6,SZ),('tureen',-2,33.4,SZ),('tureen',2,33.4,SZ),('tureen',0,34.2,SZ)): F(t,x,y,z,'act1')
    for t,x,y,z in (('lamplighter',-16.4,-2,G),('lamplighter',16.4,-2,G),('seraph',-5,26,7),('seraph',5,26,7),('carver',-9,11.6,0),('carver',9,11.6,0),('footman',0,33.6,SZ)): F(t,x,y,z,'act2')
    for t,x,y,z in (('matron',0,33.6,SZ),('warden',4,33,SZ),('footman',-8.4,29.8,SZ),('footman',8.4,29.8,SZ),('seraph',0,28,8),('tureen',-3,30,SZ),('tureen',3,30,SZ),('carver',0,31,SZ)): F(t,x,y,z,'act3')
    P=lambda t,x,y,z,**k: lv.ent('pick',x,y,z,t=t,**k)
    P('ammo',-13.4,-38,0); P('health',13.4,-38,0); P('coat',13.6,-20.4,0); P('ammo',-7,-18,0); P('health',-13.6,-18,G); P('ammo',13.4,-18.2,G)
    P('health',-17.6,-10,0); P('ammo',17.6,-10,0); P('ammo',-17,15.8,0); P('health',17,15.8,0); P('ammo',-5,17,PZ); P('coat',4.4,16.4,PZ); P('ammo',-16.6,-8,G); P('health',16.6,-8,G); P('ammo',16.4,3,G); P('health',-16.4,14,G)
    P('ammo',-12,27,SZ); P('health',12,27,SZ); P('ammo',12,31.6,SZ); P('health',-12,31.4,SZ); P('ammo',0,24,SZ); P('ammo',16,40,SZ); P('health',16,41.4,SZ)
    P('leaf',-14.2,-23.4,0); P('leaf',17.8,14.2,G); P('leaf',-12.2,40.2,SZ) if 0 else P('leaf',-6.9,18.3,PZ)
    for x,y,z in ((-14,-30,0),(14,-30.6,0),(-12.8,-20,1.13),(-2.6,-17,G),(2.6,-17,G),(-18.2,-13,0),(18.2,-13,0),(-15.4,-13.6,G),(15.4,-13.6,G),(-12.2,22.4,SZ),(12.4,25,SZ),(18.4,42.4,SZ+.94)): lv.ent('vase',x,y,z,yaw=float(r.random()*360))
    for x,y,z in ((0,-36,3),(0,-26,6),(-10,-19,2),(10,-19,2),(0,-10,2.4),(0,4,5),(-16.6,4,G+1.8),(16.6,4,G+1.8),(0,-14,G+2),(0,17,1),(0,26,SZ+2.4),(0,33,SZ+2.4),(20,38,SZ+3)): lv.ent('env',x,y,z)
    for x,y in ((0,-37),(-6,2),(6,2),(0,28)): lv.ent('dust',x,y,4,r=4)
    lv.ent('lever',0,-13.4,G,yaw=180,id='winch')
    lv.ent('town',-6,19.6,SZ-.6,id='t6a',r=9); lv.ent('town',-14.5,-19,1.5,id='t6b',r=11)
    lv.zone('zfoy',-6,-36,-1,6,-22,6); lv.zone('zaud',-14,-13.6,-1,14,-6,G+4); lv.zone('zstage',-10,22.4,SZ-.5,10,27,SZ+5); lv.zone('zexit',17,33.6,SZ-.5,33,43.8,SZ+5)
    lv.ent('start',0,-41,0,yaw=0); lv.ent('cp',8,-13.4,0,id='stalls',yaw=0); lv.ent('cp',0,12.6,0,id='stage',yaw=0); lv.ent('cp',-8,-13.4,0,id='winch',yaw=0); lv.ent('cp',0,23.6,SZ,id='finale',yaw=0)
    return lv
if __name__=='__main__':
    lv=build(); print(len(lv.parts),'parts',sum(len(p['p']) for p in lv.parts),'tris col',sum(len(c) for c in lv.col))
    import bake; q='-q' in sys.argv; bake.run(lv,res=1024 if q else 2048,spp=16 if q else 48)
