import sys; sys.path.insert(0,'tools')
from props import *
from level2 import ramp
from level3 import YZ, grate, lampost
from level4 import saggars, mould
ST='e6d3b4'; BR='c4846a'; IV='dfd9cc'; EMB='ff7a24'
def figure(lv,h=4.2,fire=True,ped=1.3,tint=IV,sway=0):
    """porcelain attendant holding a fire bowl, front -y"""
    lv.box(-.85,-.85,0,.85,.85,ped*.18,'ashlar',ST,bev=.03,col=False,cls='vl'); lv.box(-.7,-.7,ped*.18,.7,.7,ped*.88,'azulejo',bev=.02,col=False,cls='vl'); lv.box(-.82,-.82,ped*.88,.82,.82,ped,'ashlar',ST,bev=.03,col=False,cls='vl')
    if not lv.nocol: lv.cbox(-.82,-.82,0,.82,.82,ped+h*.8)
    k=h/4.2
    with lv.at(0,0,ped,sc=k):
        lv.lathe([(0,0),(.66,0),(.70,.06),(.60,.5),(.50,1.2),(.40,1.9),(.33,2.3),(.36,2.6),(.46,2.95),(.44,3.12),(.28,3.26),(.14,3.34),(.12,3.46),(.0,3.46)],'glaze',tint,seg=18,ell=.86,smooth=60)
        for z,q in ((.10,.69),(.30,.645),(2.28,.335)): lv.lathe([(q-.01,z-.05),(q+.022,z-.05),(q+.022,z+.05),(q-.01,z+.05)],'glaze',COB,seg=18,ell=.86)
        lv.lathe([(0,3.42),(.10,3.44),(.185,3.56),(.21,3.72),(.18,3.90),(.09,4.0),(0,4.02)],'glaze',tint,seg=14); lv.lathe([(.15,3.88),(.24,3.84),(.26,3.90),(.12,4.06),(.05,4.24),(0,4.26)],'glaze',COB,seg=14)
        for sd in (-1,1): lv.tube([(sd*.42,0,3.0),(sd*.56,-.10,2.66),(sd*.50,-.36,2.40),(sd*.24,-.62,2.52)],.105,'glaze',tint,seg=8)
        with lv.at(0,-.74,2.44):
            lv.lathe([(0,0),(.12,0),(.10,.06),(.30,.16),(.42,.32),(.38,.32),(.0,.22)],'metal',GOLDC,seg=14)
            if fire: lv.lathe([(0,.40),(.2,.36),(.36,.30)][::-1],'plain',EMB,em=1.0,seg=10)
    if fire: 
        with lv.at(0,-.74*k,ped+2.84*k): lv.ent('fire',0,0,0,r=.34); lv.light(0,-.1,.5,'ff8a3c',95)
def parapet(lv,x,y0,y1,z=0,sg=1,h=1.05,gaps=()):
    """massive parapet running along +y at x (inner face), sg = outward"""
    ys=[y0]+[q for g in gaps for q in g]+[y1]
    for a,b in zip(ys[::2],ys[1::2]):
        if b-a<.3: continue
        x0,x1=sorted((x,x+sg*.55)); lv.box(x0,a,z-.3,x1,b,z+h,'ashlar',ST,bev=.03); x0,x1=sorted((x-sg*.06,x+sg*.63)); lv.box(x0,a-.03,z+h,x1,b+.03,z+h+.16,'ashlar','f3e4c8',bev=.03,cls='lm',col=False)
        n=int((b-a)/2.6)
        for i in range(n):
            c=a+(i+.5)*(b-a)/n; q=sorted((x-sg*.025,x+.0*sg)); lv.box(q[0],c-.85,z+.22,q[1],c+.85,z+.86,'azulejo',bev=0,col=False,cls='vl')
def pier(lv,w,zt=-1.2,zb=-34,d=5):
    """bridge pier with cutwaters, across x"""
    P=Polygon([(-w/2-2.2,0),(-w/2,-d/2),(w/2,-d/2),(w/2+2.2,0),(w/2,d/2),(-w/2,d/2)]); lv.poly(P,zb,zt-6,'ashlar','d9c3a2',bev=.05,col=False); lv.poly(P.buffer(.25,join_style=2),zt-6,zt-5.5,'ashlar',ST,bev=.05,col=False)
def span(lv,y0,y1,w,rise=5.2,zt=-.4,mat='brick',tint=BR):
    """arch barrel under the deck between piers"""
    L=y1-y0; n=14; t=np.linspace(0,pi,n+1); A=[(y0+L/2-(L/2-2.5)*math.cos(a),zt-1.0-rise-1.0+(rise+1.0)*math.sin(a)) for a in t]
    P=Polygon([(y0,zt),(y0,zt-rise-2.2)]+[(y0+2.4,zt-rise-2.2)]+A+[(y1-2.4,zt-rise-2.2),(y1,zt-rise-2.2),(y1,zt)]).buffer(0)
    lv.poly(P,-w/2,w/2,'ashlar','dcc6a4',frame=YZ,bev=.05,col=False,side=mat,sidetint=tint)
def gate(lv,w=13,z=0,aw=4.6,ah=5.6,h=9.5,d=4.5,tint='f6e6c8'):
    """pavilion gate straddling the bridge; front -y at y=0"""
    for y,sd in ((0,1),(d,-1)):
        with lv.at(0,y,z,yaw=0 if sd>0 else 180): 
            with lv.at(-w/2,0,0): lv.wall(w,h,.7,'plaster',tint,opens=[lv.arch(w/2,aw,ah),lv.arch(w/2-4.6,1.5,3.0),lv.arch(w/2+4.6,1.5,3.0)],bev=.04,side='ashlar',sidetint=ST)
            for x in (-w/2+.35,-3.1,3.1,w/2-.35):
                with lv.at(x,-.12,0): lv.box(-.32,-.2,0,.32,.1,h-1.1,'ashlar',ST,bev=.03,cls='lm'); lv.box(-.42,-.3,h-1.1,.42,.1,h-.8,'ashlar','f3e4c8',bev=.03,col=False,cls='vl')
            cornice(lv,-w/2-.2,w/2+.2,h-.75,d=.5,h=.5)
            for x in (-4.6,4.6): lv.poly(lv.arch(x,2.1,2.0,4.5),.0,.03,'azulejo',frame=UP,bev=0,col=False,cls='vl')
    for x in (-w/2+.35,w/2-.35): lv.box(x-.35,.6,z,x+.35,d-.6,z+h,'plaster',tint,bev=.03)
    lv.box(-w/2+.6,.6,z+h-1.9,w/2-.6,d-.6,z+h-1.7,'wood','a98a66',bev=0,col=False,cls='lm'); tileroof(lv,-w/2-.1,-.1,w/2+.1,d+.1,z+h-.2,2.6,over=.5)
    with lv.at(0,d/2,z+h+1.7): domecap(lv,1.5,drum=1.0,seg=18)
    with lv.at(0,d/2,z+4.9): lantern(lv,0)
    lv.light(0,d/2,z+4.4,'ffa050',150)
def bigsaggar(lv,n=1,r=.62,h=1.95,tint='c98f6a'):
    """person sized firing case"""
    for j in range(n):
        z=j*h; lv.lathe([(0,z),(r,z),(r*1.04,z+.1),(r*1.04,z+.2),(r,z+.25),(r,z+h-.3),(r*1.05,z+h-.25),(r*1.05,z+h-.1),(r*.96,z+h-.02),(0,z+h-.02)],'plain',jit(lv,tint),seg=16)
        lv.box(-.2,-r-.03,z+h*.56,.2,-r+.05,z+h*.7,'glaze',IV,col=False,cls='vl',bev=.01)
        for zz in (.55,1.35): lv.lathe([(r+.005,z+zz-.03),(r+.03,z+zz-.03),(r+.03,z+zz+.03),(r+.005,z+zz+.03)],'metal',IRON,seg=16)
    if not lv.nocol: lv.ccyl(r*1.04,0,n*h)
YC=150; RK=24; NS=20; PIT=(0,YC+11.5)
def build():
    lv=LV('l5',55); r=lv.r
    lv.meta=dict(sun=(-.955,-.10,.232),sunK=15,sunC='ff9a4e',skyK=1.0,sky=[(-1,'584a5c'),(-.03,'b0705a'),(.015,'ffb060'),(.09,'ff9468'),(.22,'d8808a'),(.45,'7a6fa8'),(1,'2c3c78')],bounds=(-28,-26,-3,28,178,16),title='The Ninth Firing',cloud=[.52,.4],cloudC='ffb488',cloudS='8a5a78',verb='kiln',water=-34.0,fog=dict(c='d88a68',k=.8,s=.3,d=.0045,h=.02,y=-20,m=.8),amb=(.042,.034,.040),lumRef=.46,adapt=2.1,beamK=.045)
    W=6.5
    # ------------------------------------------------ south terrace y -26..0
    lv.floor((-14,-24,14,.2),0,'cobbles','ecd8ba',th=.6); lv.floor((-14.4,-24,14.4,.1),-.6,'ashlar','d9c3a2',th=34,col=False)
    lv.box(-2.2,-24,-.02,2.2,0,.012,'paving','f0dcc0',bev=0,col=False,cls='lm')
    parapet(lv,-13.4,-22,-.4,sg=-1); parapet(lv,13.4,-22,-.4,sg=1)
    for sg in (-1,1): lv.box(min(sg*(W),sg*14),-.4,-.3,max(sg*W,sg*14),.1,1.05,'ashlar',ST,bev=.03); lv.box(min(sg*(W-.1),sg*14),-.5,1.05,max(sg*(W-.1),sg*14),.2,1.2,'ashlar','f3e4c8',bev=.03,col=False)
    lv.box(-14,-25,0,14,-24,8,'ashlar',ST,bev=.03)
    with lv.at(0,-24,0): lv.wall if False else None
    with lv.at(-6.8,-23.95,0): house(lv,8.4,3,9,3,tint='f7e3c6',shut=COB,roof='tile',balc=[(1,1)],col=False)
    with lv.at(6.8,-23.95,0): house(lv,8.4,3,8,2,tint='fbf0dc',shut=TEAL,roof='flat',balc=[(1,2)],col=False)
    lv.cbox(-14,-25,0,14,-23.9,12)
    with lv.at(0,-24,0):
        A=lv.arch(0,3.0,3.8); lv.poly(sbox(-2.6,0,2.6,6.5).difference(A),0,.35,'ashlar',ST,frame=UP,bev=.03,col=False); lv.poly(A,0,.1,'paintwood',RED,frame=UP,bev=0,col=False,cls='vl')
    for x,y in ((-8,-16),(8.6,-15)):
        with lv.at(x,y,0): cypress(lv,7.5); lv.box(-.7,-.7,0,.7,.7,.45,'ashlar',ST,bev=.03,cls='vl')
    for x,y,a in ((-11.6,-9,90),(11.6,-9,-90)):
        with lv.at(x,y,0,yaw=a): bench(lv)
    for x in (-W-1.6,W+1.6):
        with lv.at(x,-1.6,0,yaw=0): figure(lv,4.6)
    for x,y in ((-11,-20),(11.4,-20.6)):
        with lv.at(x,y,0): pot(lv,.5,.7,plant='bush')
    with lv.at(-9.6,-21.6,0,yaw=20): saggars(lv,3,4)
    # ------------------------------------------------ bridge y 0..104, deck z=0 -> 1.36 after gate A
    Z1=1.36
    lv.floor((-W,0,W,40),0,'paving','ecd8ba',th=.5)
    for y in (0,20,40): 
        for x in (0,): lv.box(-W,y-.25,-.01,W,y+.25,.015,'ashlar','f3e4c8',bev=0,col=False,cls='lm')
    parapet(lv,-W,.1,34,sg=-1); parapet(lv,W,.1,34,sg=1)
    for i,(a,b) in enumerate(((0,20),(20,40),(40,60),(60,80),(80,100))): span(lv,a,b,2*W+1.2,zt=-.45 if b<=40 else -.3)
    for y in (0.5,20,40,60,80,100):
        with lv.at(0,y,0): pier(lv,2*W+1.4)
    for y in (10,26):
        for x,a in ((-W+1.0,90),(W-1.0,-90)):
            with lv.at(x,y,0,yaw=a): figure(lv,3.7)
    # cover: overturned kiln carts, crates of ware, fallen figure
    def cart(x,y,a,load=True,tip=0):
        with lv.at(x,y,0,yaw=a),lv.opt(kind=2):
            lv.box(-1.4,-.7,.55,1.4,.7,.68,'wood','a98a66',bev=.015,col=False,cls='vl'); 
            for x_ in (-.85,.85):
                for y_ in (-.78,.78):
                    with lv.at(x_,y_,.38,R=rotx(pi/2)): lv.lathe([(0,-.05),(.36,-.05),(.38,0),(.36,.05),(0,.05)],'metal',IRON,seg=14)
            lv.cbox(-1.4,-.8,0,1.4,.8,.7)
            if load:
                for q in (-.75,.65):
                    with lv.at(q,0,.68): bigsaggar(lv,1,.52,1.25)
            else:
                with lv.at(.2,0,.68): crate(lv,.8)
    cart(-2.6,8,12); cart(3.0,16,-25,False); cart(-3.6,24,85); 
    for x,y,s in ((3.6,24.6,1.0),(4.4,25.4,.8),(-4.8,15.6,.9)):
        with lv.at(x,y,0,yaw=x*20),lv.opt(kind=2): crate(lv,s)
    with lv.at(1.2,29.4,0,yaw=15): saggars(lv,3,4,.42)
    lv.box(-1.6,18.6,0,1.6,19.4,1.05,'ashlar',ST,bev=.05); lv.box(-1.7,18.5,1.05,1.7,19.5,1.18,'ashlar','f3e4c8',bev=.03,col=False)
    # gate A
    with lv.at(0,34,0): gate(lv,2*W+1.6)
    with lv.at(0,38.9,0): stairs(lv,5.2,8,Z1/8,.32,cheek=.25)
    for sg in (-1,1): lv.box(min(sg*2.6,sg*W),40,-.3,max(sg*2.6,sg*W),41.5,Z1,'ashlar',ST,bev=.02)
    # stage 2 deck with a broken bay
    hole=Polygon([(-1.8,55.6),(1.2,53.2),(W+.8,54.2),(W+.8,64.6),(2.0,65.4),(-2.4,62.4)])
    lv.floor(sbox(-W,41.45,W,102).difference(hole),Z1,'paving','ecd8ba',th=1.4)
    parapet(lv,-W,38.8,102,z=Z1,sg=-1); parapet(lv,W,38.8,102,z=Z1,sg=1,gaps=((53.6,65.2),))
    # planks over the gap, scaffold tower
    for k in range(4): lv.box(3.0+k*.42,52.6-.1*k,Z1+.0,3.38+k*.42,66.0+.12*(k%2),Z1+.09,'wood',jit(lv,'c09a70'),bev=.01,cls='vl',uvrot=True,col=False)
    lv.cbox(3.0,52.6,Z1-.12,4.66,66,Z1+.09)
    for y in (56.4,62.4): lv.box(2.6,y-.08,Z1-.2,5.2,y+.08,Z1,'wood','8a6a4a',bev=0,col=False,cls='vl')
    for x in (2.8,5.0):
        for y in (56.4,62.4): lv.box(x-.09,y-.09,-7,x+.09,y+.09,Z1+(1.1 if x>4 else 0),'wood','8a6a4a',bev=0,col=False,cls='vl')
    lv.tube([(5.0,52.8,Z1+1.0),(5.0,66,Z1+1.0)],.03,'fabric','d8c49a',seg=5)
    for x,y,s in ((-.6,51.6,.6),(5.6,66.8,.8),(1.0,67.2,.5),(-3,66.2,.45),(2.8,51.2,.55)): rocks(lv,x,y,Z1,s,2,tint='e6d3b4')
    for y in (48,72,90):
        for x,a in ((-W+1.0,90),(W-1.0,-90)):
            if y==48 and x>0:  # toppled one
                continue
            with lv.at(x,y,Z1,yaw=a): figure(lv,3.7)
    with lv.at(4.9,48.2,Z1): lv.box(-.85,-.85,0,.85,.85,.9,'azulejo',bev=.03)
    with lv.at(4.6,48.2,Z1+.5,R=rotz(math.radians(-70))@rotx(pi/2)): 
        with lv.opt(nocol=True): figure(lv,3.4,fire=False,ped=.02)
    lv.cbox(1.0,47.0,Z1,4.2,48.6,Z1+1.0)
    for x,y,s,a in ((-3.8,45.4,1.1,10),(-4.9,46,.8,40),(3.4,74.8,1.1,5),(4.4,74.2,.8,30),(-3.0,80.4,1.0,-10),(-3.2,79.3,.7,20)):
        with lv.at(x,y,Z1,yaw=a),lv.opt(kind=2): crate(lv,s)
    with lv.opt(kind=0):
        for x,y,a in ((-2.4,70.4,-6),(2.4,82.4,8)):
            with lv.at(x,y,Z1,yaw=a): lv.box(-1.7,-.35,0,1.7,.35,1.05,'ashlar',ST,bev=.05); lv.box(-1.8,-.45,1.05,1.8,.45,1.18,'ashlar','f3e4c8',bev=.03,col=False)
    for x,y in ((-1.4,76),(.6,88.4),(4.4,85)):
        with lv.at(x,y,Z1): bigsaggar(lv,1)
    # arch ribs over the bridge (iron hoops carrying lamps)
    for y in (58.9,80):
        lv.tube([(( W+.3)*math.cos(a),y,Z1+1.1+6.2*math.sin(a)) for a in np.linspace(0,pi,17)],.11,'metal',IRON,seg=6)
        lv.tube([(( W+.3)*math.cos(a),y,Z1+1.7+6.2*math.sin(a)) for a in np.linspace(.1,pi-.1,17)],.05,'metal',IRON,seg=5)
        lv.tube([(0,y,Z1+7.9),(0,y,Z1+5.4)],.02,'metal',IRON,seg=4)
        with lv.at(0,y,Z1+4.6): lantern(lv,0,s=1.5)
        lv.light(0,y,Z1+4.3,'ffa050',120)
    # ------------------------------------------------ forecourt y 100..124
    FC=17.5; lv.floor((-FC,101.9,FC,125.2),Z1,'cobbles','e6cfae',th=1.0); lv.floor((-FC-.6,101.6,FC+.6,200),Z1-1.0,'ashlar','d0b898',th=32,col=False)
    lv.box(-2.4,102,Z1-.02,2.4,124,Z1+.012,'paving','f0dcc0',bev=0,col=False,cls='lm')
    for sg in (-1,1):
        parapet(lv,sg*FC,102,126,z=Z1,sg=sg)
        lv.box(min(sg*(W-.02),sg*FC),101.6,Z1-.3,max(sg*(W-.02),sg*FC),102.15,Z1+1.05,'ashlar',ST,bev=.03); lv.box(min(sg*(W-.1),sg*FC),101.5,Z1+1.05,max(sg*(W-.1),sg*FC),102.25,Z1+1.2,'ashlar','f3e4c8',bev=.03,col=False)
        with lv.at(sg*12.6,117.5,Z1): bottlekiln(lv,12.5,3.3,lit=True,seg=22)
        with lv.at(sg*5.2,121.6,Z1): figure(lv,5.4,ped=1.6)
        # raised loading platform
        lv.box(min(sg*11.6,sg*17.4),103.4,Z1,max(sg*11.6,sg*17.4),108.6,Z1+1.36,'ashlar',ST,bev=.04)
        with lv.at(sg*(11.6-8*.32),106,Z1,yaw=-90*sg): stairs(lv,2.2,8,.17,.32,cheek=.2)
        with lv.at(sg*15.6,107.4,Z1+1.36): bigsaggar(lv,2)
        with lv.at(sg*14.2,107.6,Z1+1.36): bigsaggar(lv,1)
        with lv.at(sg*16.2,104.4,Z1+1.36),lv.opt(kind=2): crate(lv,1.0)
        with lv.at(sg*7.4,111.4,Z1,yaw=sg*8): lv.box(-1.7,-.4,0,1.7,.4,1.1,'ashlar',ST,bev=.05)
        with lv.at(sg*5.6,105.4,Z1,yaw=sg*30),lv.opt(kind=2): crate(lv,1.0)
    cart_z=Z1
    with lv.at(0,0,Z1): cart(-1.8,109,70); cart(2.6,114.6,-15,False); cart(-3.4,117.4,10)
    # ------------------------------------------------ the great kiln
    ap=RK; side=2*(ap+1.8)*math.tan(pi/NS); Z=Z1
    lv.poly(Point_(0,YC,RK+1.0).difference(sbox(-99,0,99,YC-RK-1.2)),Z-.6,Z,'paving','d9d2c6',bev=0)
    lv.floor((-3.2,124.6,3.2,YC-RK+.6),Z,'paving','d8bda0',th=.5)
    for k in range(NS):
        a=k*360/NS; south=abs(a-180)<1; add=k in (4,16) ; north=k in (0,1,19)
        with lv.at(0,YC,Z,yaw=a),lv.at(0,ap,0):
            s=side/2; op=[]
            if south: op=[lv.arch(s,5.0,5.8)]
            elif add: op=[lv.arch(s,3.0,3.4)]
            elif not north: op=[lv.arch(s,2.6,2.4)]
            with lv.at(-s,0,0):
                lv.wall(side,7,1.8,'brick','c08a72',opens=op,bev=.04,side='brick',sidetint='a06850')
                with lv.at(0,0,7): lv.wall(side,10.5,1.8,'brick','c89078',opens=[lv.arch(s,3.4,7.6,.9)],bev=.04,side='ashlar',sidetint='e0b890')
            if add:   # side doors, foes come from the dark
                lv.floor((-1.7,.0,1.7,4.4),0.0,'paving','a08a78',th=.4,cls='vl'); lv.box(-1.9,1.8,0,-1.5,4.4,3.8,'brick','8a5a48',cls='vl',bev=0); lv.box(1.5,1.8,0,1.9,4.4,3.8,'brick','8a5a48',cls='vl',bev=0); lv.box(-1.9,4.2,0,1.9,4.5,3.8,'brick','5a3a30',cls='vl',bev=0); lv.box(-1.9,1.8,3.5,1.9,4.5,3.9,'brick','5a3a30',cls='vl',bev=0)
                lv.light(0,3,2.6,'ff5a20',30)
            elif not south and not north: # burner mouths
                lv.box(-1.4,.9,0,1.4,1.8,2.5,'brick','5a3428',bev=0,cls='vl'); lv.poly(lv.arch(0,2.0,1.5),-.88,-.80,'plain',EMB,frame=UP,bev=0,col=False,em=.75,cls='vl'); lv.light(0,-.5,.9,'ff9c5c',55)
                for q in (-.7,0,.7): lv.box(q-.05,.5,0,q+.05,.6,2.4,'metal',IRON,col=False,cls='vl',bev=0)
                lv.cbox(-1.4,.3,0,1.4,1.0,2.5)
            lv.poly(sbox(-s+.3,.3,s-.3,2.6).difference(unary_union([sbox(-q,0,q,9) for q in ([2.72] if south else [1.72] if add else [1.52] if not north else [0])]) if not north else Polygon()),0,.03,'azulejo',frame=UP,bev=0,col=False,cls='vl'); lv.box(-s,-.1,0,(-2.8 if south else -1.8 if add else -1.6 if not north else s),.02,.3,'ashlar','d8b490',bev=.02,col=False,cls='vl')
            if not north: lv.box((2.8 if south else 1.8 if add else 1.6),-.1,0,s,.02,.3,'ashlar','d8b490',bev=.02,col=False,cls='vl')
            # ribs and bands
            for q in (-(ap*math.tan(pi/NS)),):
                lv.box(q-.34,-.42,0,q+.34,.15,17.5,'ashlar','d8b490',bev=.04,cls='lm'); lv.box(q-.48,-.56,6.7,q+.48,.1,7.15,'ashlar','ecd0a8',bev=.03,col=False,cls='vl'); lv.box(q-.48,-.56,17.2,q+.48,.1,17.6,'ashlar','ecd0a8',bev=.03,col=False,cls='vl')
            lv.box(-s,-.16,6.8,s,.02,7.1,'ashlar','ecd0a8',bev=.02,col=False,cls='vl'); lv.box(-s,1.7,6.75,s,2.05,7.15,'metal',IRON,bev=.02,col=False,cls='vl'); lv.box(-s,1.7,16.4,s,2.05,16.9,'metal',IRON,bev=.02,col=False,cls='vl')
            if not south and k%2==0 and not add:
                pass
    # cone above
    with lv.at(0,YC,Z),lv.opt(lms=.5,nocol=True):
        prof=[(24.3,17.4),(23.8,20),(21.8,24),(18.6,28.5),(15.2,33),(12.4,38),(10.4,44),(9.4,50),(9.2,56)]
        lv.lathe(prof,'brick','b98470',seg=40,cls='lm',flip=True,smooth=60); lv.lathe([(p+1.6,z) for p,z in prof],'brick','cf9478',seg=40,cls='lm',smooth=60); lv.lathe([(9.2,56),(10.9,56),(11.6,56.4),(11.6,57.6),(9.2,57.6)],'ashlar',ST,seg=40,cls='lm')
        for p,z in ((24.3,17.6),(22.4,23),(19,28),(15.6,32.6),(11.2,42),(9.6,50)): lv.lathe([(p+1.55,z-.35),(p+1.95,z-.35),(p+1.95,z+.35),(p+1.5,z+.4)],'metal',IRON,seg=40,cls='vl')
        lv.ent('smoke',0,0,58,r=3.4); lv.ent('smoke',2,1,60,r=3.0)
    # pit
    with lv.at(PIT[0],PIT[1],Z):
        lv.lathe([(6.5,-.2),(6.5,.42),(6.6,.5),(7.4,.5),(7.5,.42),(7.5,-.1)][::-1],'ashlar','e0c09a',seg=36,cls='lm'); lv.lathe([(7.5,.16),(7.56,.16),(7.56,.34),(7.5,.34)][::-1],'glaze',COB,seg=36)
        lv.lathe([(0,.95),(1.6,.9),(2.6,.62),(3.8,.34),(5.2,.2),(6.55,.12)][::-1],'plain','ff6a1c',em=.75,seg=30)
        for i in range(70):
            q=2.0+4.3*r.random(); b=r.random()*6.28; rr=.14+.3*r.random()
            with lv.at(q*math.cos(b),q*math.sin(b),.25+max(0,3.4-q)*.25,yaw=b*57): lv.box(-rr,-rr*.7,-.1,rr,rr*.7,rr*.5,'glaze' if i%3==0 else 'plain',IV if i%3==0 else '2c1a14',bev=.03,col=False,cls='vl')
        with lv.opt(kind=0): lv.ccyl(7.4,-.2,.48,24)
        with lv.opt(kind=1): lv.ccyl(6.9,0,9,20)
        for b in (200,250,290,340): lv.light(4.4*math.cos(math.radians(b)),4.4*math.sin(math.radians(b)),1.6,'ff9a58',150)
        lv.light(0,4.6,2.4,'ff9a58',240)
        for b in range(0,360,45): lv.ent('fire',5.6*math.cos(math.radians(b)),5.6*math.sin(math.radians(b)),.2,r=.5)
    lv.ent('boss',PIT[0],PIT[1],Z+.9,yaw=180)
    for x,y in ((-8,-6),(8,-6),(0,8)): lv.light(x,YC+y,Z+15,'a9b6ff',1500,r=1.5)   # evening sky through the crown
    # arena cover
    def block(x,y,h=3.4,w=.95):
        with lv.at(x,y,Z): lv.box(-w,-w,0,w,w,h,'brick','c08a72',bev=.05); lv.box(-w-.12,-w-.12,0,w+.12,w+.12,.4,'ashlar',ST,bev=.04); lv.box(-w-.14,-w-.14,h,w+.14,w+.14,h+.3,'ashlar','ecd0a8',bev=.04,col=False,cls='lm'); lv.box(-w-.02,-w*.7,1.0,w+.02,w*.7,2.4,'azulejo',bev=0,col=False,cls='vl'); lv.box(-w*.7,-w-.02,1.0,w*.7,w+.02,2.4,'azulejo',bev=0,col=False,cls='vl')
        with lv.at(x,y,Z+h+.3): lv.lathe([(.2,0),(.16,.1),(.5,.3),(.6,.5),(.54,.5),(0,.36)],'metal',GOLDC,seg=14); lv.lathe([(.5,.44),(.2,.5),(0,.52)],'plain',EMB,em=1,seg=10); lv.ent('fire',0,0,.45,r=.4); lv.light(0,0,1.0,'ff8a3c',80)
    for x,y in ((-7.5,-7),(7.5,-7),(-13.5,1.5),(13.5,1.5),(-16,-10.5),(16,-10.5)): block(x,YC+y)
    for x,y,a in ((0,-11.5,0),(-10.6,-14.6,35),(10.6,-14.6,-35),(-18.4,7.6,70),(18.4,7.6,-70)):
        with lv.at(x,YC+y,Z,yaw=a): lv.box(-1.9,-.45,0,1.9,.45,1.1,'ashlar','e0c09a',bev=.06); lv.box(-2.0,-.55,1.1,2.0,.55,1.24,'ashlar','ecd0a8',bev=.03,col=False)
    for a in range(0,360,18):
        if a in (180,162,198,72,288) or a in (0,18,342): continue
        q=math.radians(a+9)
        with lv.at(-math.sin(q)*22.2,YC+math.cos(q)*22.2,Z,yaw=a+9): bigsaggar(lv,2 if a%36 else 3,.66)
    for sg in (-1,1):   # figures flanking the pit
        with lv.at(sg*10.6,YC+18,Z,yaw=sg*-28+0): figure(lv,7.0,ped=2.2)
    # hanging fire cages
    for x,y,z in ((-9,-2,9.5),(9,-2,9.5),(0,-14,10.5)):
        with lv.at(x,YC+y,Z+z): lv.tube([(0,0,1),(0,0,24)],.05,'metal',IRON,seg=5); lv.lathe([(.0,-.1),(.7,.0),(.9,.4),(.8,.4),(0,.2)],'metal',IRON,seg=12); lv.lathe([(.76,.34),(.3,.5),(0,.55)],'plain',EMB,em=1,seg=10); lv.ent('fire',0,0,.4,r=.6); lv.light(0,0,-.6,'ff9040',200); lv.nocol
    lv.lathe([(9.3,Z+.0),(9.3,Z+.012),(8.7,Z+.012)][::-1],'glaze',COB,seg=1) if False else None
    for q in (11.0,17.5):
        with lv.at(0,YC,Z): lv.lathe([(q+.8,.012),(q,.012)],'azulejo',seg=60,cls='lm',flip=False)
    # beams from the west windows
    for k in (4,5,6,3):
        a=math.radians(k*18); lv.ent('beam',-math.sin(a)*(RK-.5),YC+math.cos(a)*(RK-.5),Z+11.8,r=1.7)
    # k1 iron door in the entrance
    with lv.dynamic('k1',0,YC-RK-1.2,Z):
        y=YC-RK-1.2; A=lv.arch(0,4.96,5.76,Z); lv.poly(A,-y-.12,-y+.12,'metal','4a4e58',frame=UP,bev=.02,col=False)
        for z in (.5,1.7,2.9,4.1): lv.box(-2.4,y-.17,Z+z,2.4,y+.17,Z+z+.16,'metal',IRON,bev=.01,col=False)
        for x in (-1.6,0,1.6): lv.box(x-.09,y-.19,Z,x+.09,y+.19,Z+5,'metal',GOLDC,bev=.01,col=False)
        lv.dyn['boxes'].append([-2.5,y-.2,Z,2.5,y+.2,Z+5.8])
    with lv.opt(kind=1):  # keep players in
        for sg in (-1,1):
            lv.cbox(min(sg*W,sg*(W+.5)),0,1,max(sg*W,sg*(W+.5)),102,12); lv.cbox(min(sg*13.4,sg*14),-24,1,max(sg*13.4,sg*14),0,12); lv.cbox(min(sg*W,sg*14),-.4,1,max(sg*W,sg*14),.1,12); lv.cbox(min(sg*W,sg*18),101.6,2,max(sg*W,sg*18),102.1,12); lv.cbox(min(sg*FC,sg*18),102,2,max(sg*FC,sg*18),127,12)
        lv.cbox(-7,40,Z1+8,7,40.2,14)
    # ------------------------------------------------ backdrop: shores and the city behind
    with lv.opt(nocol=True):
        with lv.opt(lms=.2):
            cliff(lv,[(150,-30),(60,-22),(20,-25),(14.2,-24),(14.4,0),(-14.4,0),(-14.2,-24),(-24,-26),(-60,-34),(-150,-60)][::-1],-36,0,2.4,seed=5,res=4,col=False)
            cliff(lv,[(-90,240),(-60,196),(-32,176),(-27,160),(-26,140),(-18.4,126),(-18.2,101.8),(18.2,101.8),(18.4,126),(26,140),(27,160),(32,176),(70,190),(150,230)][::-1],-36,Z1,2.2,seed=7,res=4,col=False)
            lv.grid(lambda u,v:(-150+300*u,-24-110*v,-.4+16*v),20,8,'earth','c8a884',flip=True); lv.grid(lambda u,v:(-100+260*u,YC+6+130*v+(abs(u-.42)*30),Z1-.7+22*v+3*np.sin(u*24)*v),24,12,'earth','c0a080')
        skyline(lv,71,[(-46,1),(-60,5),(-76,10),(-94,16)],[(-34,-52,2,22,5),(30,-70,8,24,6)],-110,110,0)
        skyline(lv,72,[(204,7),(222,12)],[(-52,205,4,26,6),(58,214,6,30,7)],-90,120,0,both=True)
        skyline(lv,73,[(-34,0)],[],20,110,0,both=True); skyline(lv,74,[(-38,0)],[],-100,-22,0,both=True)
        for x,y,s in ((-60,40,7),(-90,90,10),(46,60,6),(70,20,8)): rocks(lv,x,y,-35,s,2,tint='c89a7a')
        for x,y,a in ((-40,20,30),(-64,64,-20),(34,34,80),(-34,84,10)):
            with lv.at(x,y,-34.1,yaw=a,sc=1.6): boat(lv,6,RED,mast=True)
    # ------------------------------------------------ gameplay
    F=lambda t,x,y,z,g,yaw=180,**k: lv.ent('foe',x,y,z,yaw,t=t,g=g,**k)
    for t,x,y,z in (('footman',-2,20.4,0),('footman',2.4,21,0),('footman',-4.4,27,0),('footman',4.6,28,0),('carver',0,31,0),('carver',-1.4,32,0),('lamplighter',3.2,32,0),('seraph',0,24,5)): F(t,x,y,z,'br1')
    for t,x,y,z in (('warden',0,32.6,0),('carver',-4.6,32,0),('carver',4.6,32,0),('tureen',-2,30,0),('tureen',2,30.4,0),('seraph',-3,28,5),('seraph',4,28,5)): F(t,x,y,z,'br2')
    for t,x,y,z in (('footman',-4.6,56,Z1),('footman',-4.2,64.4,Z1),('lamplighter',2.4,72.6,Z1),('carver',-3,74,Z1),('carver',2,78,Z1),('footman',4.6,80,Z1),('warden',0,86,Z1),('seraph',3,66,6),('seraph',-4,70,6),('footman',-4,87,Z1),('tureen',0,82,Z1)): F(t,x,y,z,'br2b')
    for t,x,y,z in (('footman',14.4,105.4,Z1+1.36),('footman',-14.4,105.4,Z1+1.36),('carver',8,115,Z1),('lamplighter',0,121.4,Z1),('footman',3,118,Z1),('seraph',-9,110,7),('seraph',9,110,7)): F(t,x,y,z,'br3')
    for t,x,y,z in (('matron',0,119,Z1),('warden',-5,113.6,Z1),('carver',-8.4,115,Z1),('footman',-6.4,119,Z1),('tureen',5,112,Z1)): F(t,x,y,z,'br4')
    ew=lambda sg,d,o=0:(sg*(RK*.951+d*.951-0*o),YC+(RK+d)*.309+o)
    def side(sg,o): a=math.radians(72*-sg); q=RK+2.6; return -math.sin(a)*q+o*0,YC+math.cos(a)*q+o
    for i,(t,sg) in enumerate((('footman',1),('footman',-1),('tureen',1))): x,y=side(sg,(.5 if i==2 else 0)); F(t,x,y,Z,'addA',yaw=90*sg)
    for i,(t,sg) in enumerate((('carver',1),('carver',-1),('tureen',-1))): x,y=side(sg,(.5 if i==2 else 0)); F(t,x,y,Z,'addB',yaw=90*sg)
    for t,x,y in (('footman',1,0),('footman',-1,0),('seraph',0,0),('tureen',1,.6)):
        a,b=side(x or 1,y) if t!='seraph' else (0,YC-6); F(t,a,b,Z+(6 if t=='seraph' else 0),'add2')
    for t,x,y in (('carver',1,0),('carver',-1,0),('lamplighter',1,.6),('seraph',0,0)):
        a,b=side(x or 1,y) if t!='seraph' else (0,YC-6); F(t,a,b,Z+(6 if t=='seraph' else 0),'add3')
    P=lambda t,x,y,z,**k: lv.ent('pick',x,y,z,t=t,**k)
    P('ammo',-4,-10,0); P('health',4,-10,0); P('coat',0,-14,0)
    P('ammo',-5.6,14,0); P('health',5.6,20.6,0); P('ammo',5.4,31.4,0); P('ammo',-4.6,36.2,0); P('health',4.6,36.2,0)
    P('ammo',-5.4,52,Z1); P('health',5.8,69,Z1); P('ammo',-5.6,76,Z1); P('coat',5.6,87.6,Z1); P('health',-5.6,85,Z1); P('ammo',3.6,96,Z1); P('health',-3.6,96,Z1)
    P('ammo',13,104.6,Z1+1.36); P('health',-13,104.6,Z1+1.36); P('ammo',-9,122,Z1); P('health',9,122,Z1); P('coat',16.4,111.6,Z1)
    P('ammo',-1.4,YC-21,Z); P('health',1.4,YC-21,Z); P('ammo',-20,YC+1,Z); P('ammo',20,YC+1,Z); P('health',-19,YC-7,Z); P('health',19,YC-7,Z); P('ammo',-12.4,YC-17,Z); P('ammo',12.4,YC-17,Z); P('coat',-14,YC+10,Z); P('coat',14,YC+10,Z)
    P('leaf',12.2,-21,0); P('leaf',-5.8,68,Z1); P('leaf',-16.6,124,Z1)
    for x,y,z in ((-12.4,-4,0),(12.4,-13,0),(5.6,6,0),(-5.6,20,0),(5.4,43,Z1),(-5.6,60,Z1),(5.6,78,Z1),(-5.6,94,Z1),(16.6,103.9,Z1+1.36),(-16.6,112.6,Z1),(5.6,99,Z1),(-7,YC-18,Z),(7,YC-18,Z)): lv.ent('vase',x,y,z,yaw=float(r.random()*360))
    for x,y,z in ((0,-12,2),(0,10,2.6),(0,28,2.6),(0,36.4,3),(0,50,4),(0,76,4),(0,94,4),(0,112,4),(0,YC-16,Z+3),(0,YC,Z+4),(-13,YC-4,Z+3),(13,YC-4,Z+3)): lv.ent('env',x,y,z)
    lv.ent('town',-5,60,Z1+1,id='t5a',r=12); lv.ent('town',9,98,Z1+1,id='t5b',r=14)
    lv.zone('zb1',-W,4,-1,W,11,6); lv.zone('zb2',-W,43,0,W,53,7); lv.zone('zb3',-W,88,0,W,101,7); lv.zone('zar',-12,YC-RK+2.5,0,12,YC-RK+9,8)
    lv.ent('start',0,-19,0,yaw=0); lv.ent('cp',0,43.4,Z1,id='gate'); lv.ent('cp',0,95.5,Z1,id='fore'); lv.ent('cp',0,YC-RK+4.4,Z,id='arena')
    return lv
def Point_(x,y,r):
    from shapely.geometry import Point
    return Point(x,y).buffer(r,10)
if __name__=='__main__':
    lv=build(); print(len(lv.parts),'parts',sum(len(p['p']) for p in lv.parts),'tris col',sum(len(c) for c in lv.col))
    import bake; q='-q' in sys.argv; bake.run(lv,res=1024 if q else 2048,spp=16 if q else 48)
