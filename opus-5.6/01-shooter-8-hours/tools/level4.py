import sys; sys.path.insert(0,'tools')
from props import *
from level2 import vat, ramp, basin
from level3 import YZ, grate, lampost
RB='c98a70'; PL='efe3cc'; ST='e4d6ba'; STEEL='5a6068'
def bigwin(lv,x,w,h,z,y=.25):
    """steel glazing bars in an arched opening, wall front y=0"""
    for k in range(1,int(w/.8)): a=x-w/2+k*w/int(w/.8); lv.box(a-.03,y-.03,z,a+.03,y+.03,z+h-.25,'metal',IRON,bev=0,col=False,cls='vl')
    for k in range(1,int(h/.9)): lv.box(x-w/2,y-.03,z+k*.9-.03,x+w/2,y+.03,z+k*.9+.03,'metal',IRON,bev=0,col=False,cls='vl')
def saggars(lv,n=3,h=4,r=.34):
    for i in range(n):
        a=i*2.1; x=(0 if i==0 else .62*math.cos(a)); y=(0 if i==0 else .62*math.sin(a)); k=h-(i%3)
        with lv.at(x,y,0):
            for j in range(k): lv.lathe([(0,j*.3),(r,j*.3),(r,j*.3+.27),(r*.93,j*.3+.29),(0,j*.3+.29)],'plain',jit(lv,'cc9670'),seg=12)
            if not lv.nocol: lv.ccyl(r,0,k*.3)
def mould(lv,open_=True):
    """two-part plaster mould of a standing person"""
    for sd in ((0,1) if open_ else (0,)):
        with lv.at(sd*1.05,0,0,yaw=-24*sd):
            P=sbox(-.48,0,.48,2.0); body=[(0,1.70,.13,.15),(0,1.30,.24,.28),(0,.98,.20,.22),(-.10,.48,.095,.44),(.10,.48,.095,.44),(-.29,1.15,.06,.34),(.29,1.15,.06,.34)]
            from shapely.affinity import scale as sc_; from shapely.geometry import Point
            fig=unary_union([sc_(Point(x,z).buffer(1,8),a,b) for x,z,a,b in body]).buffer(.015).simplify(.01)
            lv.poly(P.difference(fig),0,.16,'plain','ece5d6',frame=UP,bev=.02,cls='vl',col=False); lv.box(-.48,0,0,.48,.14,2.0,'plain','d8cfbd',col=False,cls='vl',bev=.02)
            for z in (.25,1.75): lv.box(-.52,-.17,z-.05,.52,.15,z+.05,'metal',IRON,bev=0,col=False,cls='vl')
    if not lv.nocol: lv.cbox(-.5,-.3,0,1.5 if open_ else .5,.45,2.0)
def rack(lv,L=6,h=2.7,w=1.1,goods=True):
    """drying rack along +x, centred"""
    for x in np.arange(-L/2,L/2+.01,L/4):
        for y in (-w/2,w/2): lv.box(x-.05,y-.05,0,x+.05,y+.05,h,'wood','a98a66',col=False,cls='vl',bev=0)
    zs=[.25,1.0,1.75,2.5]
    for z in zs: lv.box(-L/2-.05,-w/2,z-.04,L/2+.05,w/2,z,'wood','c2a27a',col=False,cls='vl',bev=0,uvrot=True)
    if goods:
        for z in zs[:-1] if h<2.6 else zs:
            x=-L/2+.3
            while x<L/2-.2:
                t=lv.r.integers(5); y=(lv.r.random()-.5)*.3
                with lv.at(x,y,z):
                    if t==0: lv.lathe([(0,0),(.1,0),(.17,.2),(.13,.36),(.07,.42),(.1,.5),(.085,.5)],'glaze','ece6d8',seg=9)
                    elif t==1: lv.lathe([(0,0),(.09,0),(.2,.1),(.24,.2),(.22,.2),(.08,.04)],'glaze','ece6d8',seg=10)
                    elif t==2:
                        for q in range(4): lv.lathe([(0,q*.05),(.12,q*.05),(.23,q*.05+.04),(.22,q*.05+.05)],'glaze','ece6d8',seg=10)
                    elif t==3: lv.lathe([(0,0),(.1,0),(.09,.08),(.12,.2),(.1,.32),(.05,.38),(0,.4)],'plain','e8e0d0',seg=8) # head blank
                    else: lv.box(-.14,-.2,0,.14,.2,.34,'plain','ece5d6',col=False,cls='vl',bev=.02)
                x+=.42+lv.r.random()*.2
    if not lv.nocol:
        with lv.opt(kind=2): lv.cbox(-L/2-.05,-w/2,0,L/2+.05,w/2,h-.18)
def drum(lv,r=2.3,L=3.2):
    """casting drum, axis x, centred at origin"""
    with lv.at(0,0,0,R=roty(pi/2)):
        lv.lathe([(0,-L/2),(r*.5,-L/2),(r*.55,-L/2+.12),(r*.94,-L/2+.12),(r,-L/2+.3),(r,L/2-.3),(r*.94,L/2-.12),(r*.55,L/2-.12),(r*.5,L/2),(0,L/2)],'driedslip','e9dcc4',seg=24,cls='vl')
        for z in (-L*.33,0,L*.33): lv.lathe([(r+.0,z-.14),(r+.07,z-.14),(r+.07,z+.14),(r,z+.14)],'metal',COPPER,seg=24)
        for k in range(8):
            with lv.at(0,0,0,yaw=k*45): lv.box(r-.02,-.1,-L/2+.3,r+.12,.1,L/2-.3,'metal',IRON,col=False,cls='vl',bev=0)
        for z in (-L/2,L/2):
            for k in range(3):
                with lv.at(0,0,z,yaw=k*60): lv.box(-r*.9,-.07,-.05,r*.9,.07,.05,'metal','8a3a2a',col=False,cls='vl',bev=0)
def build():
    lv=LV('l4',44); r=lv.r
    lv.meta=dict(sun=(-.74,-.42,.47),sunK=12.5,sunC='ffca8c',skyK=1.0,sky=[(-1,'9a8f86'),(-.02,'c9b49c'),(.02,'ffd9a0'),(.16,'e8c8a4'),(.42,'98b4cc'),(1,'4d7fb4')],bounds=(-27,-50,-1,27,141,16),title='The Works',cloud=[.5,.34],cloudC='ffe6c4',cloudS='a89a9e',verb='works',fog=dict(c='d8bfa0',k=.75,s=.22,d=.0030,h=.03,y=0,m=.75),amb=(.050,.044,.040),lumRef=.46,adapt=2.6,beamK=.035)
    # ------------------------------------------------ yard  x -22..22  y -46..-4
    lv.floor((-22,-46,22,-3.4),0,'cobbles','d8ccb8',th=.5)
    with lv.at(0,-46,0,yaw=180): house(lv,9,6,6.5,2,tint=PL,shut=TEAL,roof='tile',doorx=0,cols=3)
    for a,b in ((-22,-4.5),(4.5,22)): lv.box(a,-46.6,0,b,-46,4.6,'brick',RB); lv.box(a,-46.7,4.6,b,-45.9,4.8,'ashlar',ST,cls='lm',bev=.03)
    for x,yaw,sd in ((-22,90,-1),(22,-90,1)):
        with lv.at(x,-35,0,yaw=yaw): house(lv,22,7,7.4 if sd<0 else 8.6,2,tint=RB,mat='brick',shut=IRON,roof='tile',doorx=3,cols=7,winbox=0)
        with lv.at(x,-14,0,yaw=yaw): house(lv,20,7,9.6 if sd<0 else 6.6,3 if sd<0 else 2,tint=PL,shut=RED if sd<0 else COB,roof='flat',doorx=-4,cols=6,winbox=.1)
    for x,y,h,rr,lit in ((-12.5,-30,17,4.2,True),(12.6,-22,19,4.6,False),(-9.5,-13.5,14,3.4,False),(13,-38,13,3.2,True)):
        with lv.at(x,y,0): bottlekiln(lv,h,rr,lit=lit,smoke=True)
    # cart track and wagons
    for y0,y1,x in ((-44,-5,.0),):
        for sx in (-.55,.55): lv.box(x+sx-.04,y0,-.02,x+sx+.04,y1,.05,'metal','7a7f86',col=False,cls='lm',bev=0)
        for y in np.arange(y0,y1,1.2): lv.box(x-.9,y-.12,-.05,x+.9,y+.12,.012,'wood','8f7454',col=False,cls='vl',bev=0)
    def wagon(x,y,yaw=0,load=0):
        with lv.at(x,y,0,yaw=yaw):
            lv.box(-.8,-1.3,.45,.8,1.3,.6,'wood','a98a66',col=False,cls='vl'); 
            for sx in (-.6,.6):
                for sy in (-.8,.8):
                    with lv.at(sx,sy,.26,R=roty(pi/2)): lv.lathe([(0,-.05),(.25,-.05),(.25,.05),(0,.05)],'metal',IRON,seg=12)
            if load==0:
                for q in ((-.8,-1.3,-.74,1.3),(.74,-1.3,.8,1.3),(-.8,-1.3,.8,-1.24),(-.8,1.24,.8,1.3)): lv.box(q[0],q[1],.6,q[2],q[3],1.25,'wood','a98a66',col=False,cls='vl')
                lv.grid(lambda u,v:(-.74+1.48*u,-1.24+2.48*v,1.0+.35*np.sin(u*pi)*np.sin(v*pi)),6,8,'earth','2a2624',cls='vl')
            else:
                for i in range(6):
                    with lv.at(-.4+(i%2)*.8,-.85+(i//2)*.85,.6),lv.opt(nocol=True): saggars(lv,1,3,.33)
            with lv.opt(kind=2): lv.cbox(-.85,-1.35,0,.85,1.35,1.3)
    wagon(0,-30); wagon(0,-26.6,0,1); wagon(0,-11,0,1); wagon(5.6,-32,70,0)
    for x,y in ((-5.5,-22),(6.6,-29),(-4.6,-38),(5.2,-9),(-17.4,-22),(18.6,-14.4),(4.6,-17),(-19,-38.5),(18.6,-31.5)):
        with lv.at(x,y,0,yaw=r.random()*90): saggars(lv,3,5)
    for x,y,s,a in ((-6.4,-34,1.1,10),(-5.6,-33,.9,40),(7.4,-13,1.1,0),(8.3,-12.2,.8,20),(-19.5,-8,1.2,0),(-18.4,-8.3,.9,30),(-3.6,-7.6,1,5),(19.6,-26,1.1,10)):
        with lv.at(x,y,0,yaw=a),lv.opt(kind=2): crate(lv,s)
    # coal heap and clay heap
    for x,y,rr,c in ((-18.5,-29.5,2.3,'2b2724'),(18.8,-8,2.2,'c9b79c')):
        with lv.at(x,y,0): lv.grid(lambda u,v:(v*rr*np.cos(u*2*pi)*(1+.12*np.sin(u*19)),v*rr*np.sin(u*2*pi)*(1+.12*np.sin(u*19)),1.5*(1-v)**.8*(1+.1*np.sin(u*31))),18,6,'earth',c,cls='vl',col=False,flip=True); lv.ccyl(rr*.75,0,1.0)
    for x,y in ((-6,-42),(6,-42),(-3,-20),(9,-33),(-20.6,-20),(8,-6)):
        with lv.at(x,y,0): lamp(lv,3.4)
    pipe(lv,[(-21.8,-20,5.4),(-14,-20,5.4),(-14,-4.2,5.4)],.18); pipe(lv,[(21.8,-28,6.0),(16,-28,6.0),(16,-4.2,6.0)],.22)
    lv.ent('start',0,-44.6,0,yaw=0)
    # ------------------------------------------------ factory front, drying hall x -16..16 y -4..36 h 8
    H=8.0
    with lv.at(-22,-4,0): lv.wall(44,11,.6,'brick',RB,opens=[lv.arch(22,4.0,4.8)]+[lv.arch(x,2.6,4.6,1.4) for x in (9,14,30,35)]+[lv.arch(x,1.6,2.2,7.6) for x in (4,9,14,19,25,30,35,40)],back=('plaster',PL),bev=.03)
    for x in (-13,-8,8,13):
        with lv.at(x,-4,0): bigwin(lv,0,2.6,4.6,1.4); lv.cbox(-1.3,0,1.4,1.3,.4,6)
    for x in (-18,-13,-8,-3,3,8,13,18):
        with lv.at(x,-4,0): window(lv,0,7.6,1.6,2.2,None,sill=True,depth=.3)
    with lv.at(0,-4,0): cornice(lv,-22.2,22.2,10.8,.4,.5); lv.poly(lv.arch(0,5.0,5.4).difference(lv.arch(0,4.02,4.82)),0,.16,'ashlar',ST,frame=UP,bev=.03,col=False,cls='vl')
    lv.box(-22,-4.12,6.5,22,-3.98,6.9,'azulejo','ffffff',col=False,cls='lm')
    with lv.dynamic('w1',0,-3.7,0):
        for sd in (-1,1): lv.box(sd*.02,-3.76,0,sd*1.98,-3.62,4.75,'paintwood',TEAL,bev=.02,col=False,uvrot=True)
        for z in (.4,2.1,3.8): lv.box(-1.98,-3.82,z,1.98,-3.76,z+.18,'metal',IRON,bev=.01,col=False)
        lv.dyn['boxes'].append([-2.05,-3.85,0,2.05,-3.55,4.8])
    lv.floor((-16,-3.4,16,36.6),0,'paving','f0e4cc',th=.4)
    # side walls with tall windows (sun from the west)
    for x,yaw in ((-16,90),(16,-90)):
        with lv.at(x,-4 if yaw>0 else 36,0,yaw=yaw):
            wx=[4+i*5.33 for i in range(7)]; lv.wall(40,H,.5,'plaster','f2e8d4',opens=[lv.arch(a,2.4,4.2,1.6) for a in wx],back=('brick',RB)); 
            for a in wx: bigwin(lv,a,2.4,4.2,1.6); lv.cbox(a-1.2,0,1.6,a+1.2,.3,5.8)
    # roof: saw-tooth lights
    for i in range(5):
        y0=-3.4+i*7.88; y1=y0+7.88
        lv.grid(lambda u,v:(-16+32*u,y0+7.88*v,H+2.6*v),8,2,'plaster','efe4d0',flip=True); lv.quad((-16.4,y1,H+2.62),(-16.4,y0,H+.14),(16.4,y0,H+.14),(16.4,y1,H+2.62),'roof'); lv.quad((16.4,y1,H+2.62),(16.4,y0,H+.14),(-16.4,y0,H+.14),(-16.4,y1,H+2.62),'plain','3a332c',col=False)
        for x in np.arange(-15,15.1,2.0): lv.box(x-.04,y1-.04,H,x+.04,y1+.04,H+2.6,'metal',IRON,col=False,cls='vl',bev=0)
        for z in (.05,1.3,2.5): lv.box(-16,y1-.05,H+z,16,y1+.05,H+z+.1,'metal',IRON,col=False,cls='vl',bev=0)
        for x in (-16.2,16.2): lv.poly(Polygon([(y0,H),(y1,H),(y1,H+2.6)]),x-.2,x+.2,'brick',RB,frame=YZ,bev=0,col=False)
        lv.box(-16,y1-.16,H-.4,16,y1+.16,H,'wood','8f7454',col=False,cls='lm',bev=.02)
        for x in (-6,6):
            with lv.at(x,y1,0): lv.box(-.18,-.18,0,.18,.18,H-.4,'wood','8f7454',bev=.03)
    lv.cbox(-16,-4,H,16,36,H+.2)
    # racks
    for x,y,a in ((-9.6,3,90),(-9.6,12,90),(-9.6,22,90),(9.6,3.4,90),(9.6,14,90),(9.6,23,90),(-2.6,8,90),(2.8,13.6,90),(-2.6,19.6,90),(2.8,25.6,90)):
        with lv.at(x,y,0,yaw=a): rack(lv,5.6)
    for x,y,a in ((-13.6,8,60),(13.4,8.4,-100),(-13.4,17.6,90),(13.4,19,-90),(-5.4,30.4,20),(4.8,31,-30),(0,2.4,0),(-13.6,28,80),(13.6,29.5,-80),(5.8,1.4,-20),(-6.2,14.8,70)):
        with lv.at(x,y,0,yaw=a): mould(lv,open_=(abs(x)>5))
    for x,y,s,a in ((-6.6,26.4,1.1,10),(6.6,8.6,1.0,0),(6.4,19.4,1.1,30),(-14.8,33.6,1.1,5),(14.6,34.4,1.1,0)):
        with lv.at(x,y,0,yaw=a),lv.opt(kind=2): crate(lv,s)
    # west/east catwalks z 3.9
    C=3.9
    for sx in (-1,1):
        lv.poly(sbox(min(sx*13.4,sx*16),9,max(sx*13.4,sx*16),36),C-.14,C,'wood','b79a74',bev=.02,cls='lm',back=('wood','8f7454'))
        with lv.at(sx*13.5,9.1 if 0 else 9.05,C,yaw=90): ironrail(lv,26.8)
        with lv.at(sx*14.7,9-22*.36,0): stairs(lv,2.3,22,C/22,.36,mat='wood',tint='b79a74',side='wood')
        for y in (13,20,27,34):
            with lv.at(sx*13.6,y,0): lv.cyl(0,0,0,C-.14,.08,'metal',IRON,seg=8)
    for x in (-6,6):
        for y in (8.4,24.2): lv.light(x,y,5.5,'ffcf96',190)
        for y in (8.4,24.2):
            with lv.at(x,y+.0,5.3),lv.opt(nocol=True): lantern(lv,0); lv.tube([(0,0,.6),(0,0,3)],.012,'metal',IRON,seg=3)
    # north wall with gate w2
    with lv.at(-16.5,36,0): lv.wall(33,H+2.8,.6,'plaster','f2e8d4',opens=[lv.arch(16.5,4.0,4.6)],back=('brick',RB))
    grate(lv,'w2',0,36.3,0,4.1,4.6)
    # ------------------------------------------------ glass shop x -11..11 y 36.6..53
    G=6.2
    lv.floor((-11,36.6,11,53),0,'paving','e4cfb0',th=.4); [lv.light(x,45,G-1,'ffc890',160) for x in (-6,6)]
    for a,b in ((-11.5,-11),(11,11.5)): lv.box(a,36.6,0,b,53,G,'brick',RB)
    lv.poly(sbox(-11.5,36.6,11.5,53).difference(sbox(-3,41,3,47)),G,G+.3,'plasterold','bfae92',bev=.02,back=('plaster','e6d6bc'),col=True)
    for (a,b,c,d) in ((-3.3,40.7,3.3,41),(-3.3,47,3.3,47.3),(-3.3,41,-3,47),(3,41,3.3,47)): lv.box(a,b,G+.3,c,d,G+1.6,'brick',RB,col=False)
    lv.ent('beam',0,44,G+1.2,r=2.2)
    def furnace(x,y,yaw,w=3.2,h=3.0):
        with lv.at(x,y,0,yaw=yaw):
            A=lv.arch(0,1.3,1.35,.55); lv.poly(sbox(-w/2,0,w/2,h).difference(A),0,1.1,'brick','b0705a',frame=UP,bev=.03,col=False); lv.box(-w/2,0,h,w/2,1.0,h+.01,'brick',RB,col=False,skip='sb') if 0 else None
            lv.poly(A,.05,.35,'plain','ff8a30',frame=UP,bev=0,col=False,em=.85,cls='vl'); lv.box(-w/2-.1,-1.25,h,w/2+.1,.1,h+.25,'ashlar',ST,col=False,bev=.03); lv.box(-.45,-.9,h+.25,.45,0,G,'brick',RB,col=False)
            for z in (.35,2.2): lv.box(-w/2-.03,-1.16,z,w/2+.03,-1.1,z+.12,'metal',IRON,col=False,cls='vl')
            lv.cbox(-w/2,-1.15,0,w/2,0,h+.3); lv.light(0,-1.9,1.3,'ff7a2a',150); lv.ent('ember',0,-1.2,1.1)
    furnace(-8,52.9,0); furnace(8,52.9,0); furnace(-10.95,45,90); furnace(10.95,45,-90)
    for x,y,c in ((-4,39.6,'e07a2a'),(4,39.6,'2f8fa8')):
        with lv.at(x,y,0): vat(lv,1.0,1.0,c)
    for x,y,a in ((-6.6,48.6,0),(6.6,48.6,0),(0,44,0)):
        with lv.at(x,y,0,yaw=a): 
            lv.box(-1.3,-.5,.8,1.3,.5,.9,'metal',STEEL,col=False,cls='vl'); 
            for sx in (-1.2,1.2):
                for sy in (-.4,.4): lv.box(sx-.05,sy-.05,0,sx+.05,sy+.05,.8,'metal',IRON,col=False,cls='vl',bev=0)
            with lv.opt(kind=3): lv.cbox(-1.3,-.5,0,1.3,.5,.9)
            if x:
                for i,c in enumerate(('2f8fa8','e0a63a','7a3f8f','b5402e')):
                    with lv.at(-.9+i*.6,0,.9): lv.lathe([(0,0),(.09,0),(.16,.12),(.1,.26),(.03,.34),(.05,.42)],'glaze',c,seg=10)
    lv.ent('fire',-10.0,45,.9,r=.3); lv.ent('fire',10.0,45,.9,r=.3)
    with lv.at(-11.5,53,0): lv.wall(23,G+1,.5,'brick',RB,opens=[lv.arch(11.5,4.2,4.4)])
    # ------------------------------------------------ burner line x -9..9 y 53.5..86
    B=6.6
    lv.floor((-9,53,9,86),0,'paving','cdbfa8',th=.4)
    for a,b in ((-9.5,-9),(9,9.5)): lv.box(a,53.5,0,b,86,B,'brick',RB)
    lv.poly(sbox(-9.5,53.5,9.5,86).difference(unary_union([sbox(-2.4,y,2.4,y+4) for y in (57,66,75)])),B,B+.3,'plasterold','bfae92',bev=.02,back=('plaster','e6d6bc'))
    for y in (57,66,75):
        lv.ent('beam',0,y+2,B+.3,r=1.8)
        for q in ((-2.7,y-.3,2.7,y),(-2.7,y+4,2.7,y+4.3),(-2.7,y,-2.4,y+4),(2.4,y,2.7,y+4)): lv.box(q[0],q[1],B+.3,q[2],q[3],B+1.0,'brick',RB,col=False)
    # conveyors left and right with half-made servants
    for sx in (-1,1):
        x=sx*5.4
        lv.box(x-.8,56,.75,x+.8,83,.9,'metal',STEEL,col=False,cls='lm',bev=.02); 
        for y in np.arange(56.3,83,.55): 
            with lv.at(x,y,.9,R=roty(pi/2)): lv.lathe([(.06,-.75),(.06,.75)],'metal','8a9098',seg=6)
        for y in np.arange(57,83,3.2):
            for q in (-.7,.7): lv.box(x+q-.06,y-.06,0,x+q+.06,y+.06,.75,'metal',IRON,col=False,cls='vl',bev=0)
        for k,(a,b) in enumerate(((56,62.2),(65,71.6),(74.4,83))):
            with lv.opt(kind=3): lv.cbox(x-.8,a,0,x+.8,b,.96)
        for y in np.arange(57.2,82,2.4):
            if any(a<=y<=b for a,b in ((62,65.2),(71.4,74.6))): continue
            with lv.at(x,y,.96): 
                t=r.integers(3)
                if t==0: lv.lathe([(0,0),(.14,0),(.2,.2),(.22,.42),(.12,.56),(.06,.6),(.07,.66),(.13,.74),(.13,.86),(.05,.97),(0,.98)],'glaze','ece6d8',seg=12)
                elif t==1: lv.lathe([(0,0),(.1,.0),(.14,.1),(.13,.22),(.05,.33),(0,.34)],'glaze','ece6d8',seg=12)
                else: lv.lathe([(0,0),(.2,0),(.3,.2),(.24,.44),(.1,.5),(.12,.58),(0,.62)],'glaze','ece6d8',seg=12)
        # gaps in the line
        for (a,b) in ((62.2,65),(71.6,74.4)): pass
    lv_nc=None
    for i,(x,y,yaw) in enumerate(((-8.9,63.6,-90),(8.9,68.4,90),(-8.9,73,-90),(8.9,78.6,90),(-3.8,59,0) ,(3.8,81,180))[:4]):
        with lv.at(x,y,0,yaw=0): lv.box(-.35 if x<0 else -.45,-.5,.3,.45 if x<0 else .35,.5,1.7,'metal','7a3a2a',bev=.05,cls='vl')
        lv.ent('vent',x+(.6 if x<0 else -.6),y,1.0,yaw=yaw,per=4.6,on=1.7,off=i*1.15,L=8.4)
        with lv.at(x+(.42 if x<0 else -.42),y,1.0,R=roty(pi/2)): lv.lathe([(.12,-.1),(.2,-.06),(.2,.06),(.12,.1)],'metal',BRASS,seg=12)
        lv.box(-9 if x<0 else 8.7,y-.08,1.7,-8.7 if x<0 else 9,y+.08,B,'metal',COPPER,col=False,cls='vl',bev=0)
        for q in (-.62,.62): lv.box(-4.4,y+q-.05,.0,4.4,y+q+.05,.012,'plain','e0a63a',col=False,cls='vl',bev=0)
    for y in (56,64.5,72.6,82):
        for x in (-8.6,8.6): lv.light(x,y,4.4,'ffa860',130)
    for x,y,L in ((0,61.2,2.6),(0,71,2.6),(0,80.6,2.6)):
        with lv.at(x,y,0): lv.box(-L/2,-.35,0,L/2,.35,1.05,'metal','7a828a',bev=.05,cls='lm')
    with lv.at(-9.5,86,0): lv.wall(19,B+1,.5,'brick',RB,opens=[lv.arch(9.5,4.6,4.8)])
    # ------------------------------------------------ casting hall x -24..24 y 86.5..128 h 13
    K=13.0
    lv.floor((-24,86,24,128),0,'paving','cfc2ac',th=.5)
    for x,yaw in ((-24,90),(24,-90)):
        with lv.at(x,86 if yaw>0 else 128.6,0,yaw=yaw):
            wx=[5+i*8.2 for i in range(5)]; lv.wall(42.6,K,.6,'brick',RB,opens=[lv.arch(a,3.6,6.4,5.0) for a in wx],back=('plaster','e6d6bc'))
            for a in wx: bigwin(lv,a,3.6,6.4,5.0)
            lv.cbox(0,0,4,42.6,.3,K)
    for a,b in ((-24.6,-9.5),(9.5,24.6)): lv.box(a,86,0,b,86.6,K,'brick',RB)
    lv.box(-9.5,86,B+.9,9.5,86.6,K,'brick',RB)
    with lv.at(-24.6,128,0): lv.wall(49.2,K,.6,'brick',RB,opens=[lv.arch(24.6,4.4,5.2)]+[lv.arch(x,2.6,4.4,6.6) for x in (7,14,35.2,42.2)])
    sk=[sbox(-19,92,-11,122),sbox(-4,92,4,122),sbox(11,92,19,122)]
    lv.poly(sbox(-24.6,86,24.6,128.6).difference(unary_union(sk)),K,K+.4,'plasterold','bfae92',bev=.02,back=('plaster','d8c8ac'),col=False); lv.cbox(-24.6,86,K+.1,24.6,128.6,K+.6)
    for s in sk:
        a,b,c,d=s.bounds; lv.ent('beam',(a+c)/2,100,K,r=2.6); lv.ent('beam',(a+c)/2,114,K,r=2.6)
        for y in np.arange(b,d+.1,3): lv.box(a,y-.05,K+.1,c,y+.05,K+.25,'metal',IRON,col=False,cls='vl',bev=0)
        for x in np.arange(a,c+.1,2): lv.box(x-.04,b,K+.12,x+.04,d,K+.22,'metal',IRON,col=False,cls='vl',bev=0)
    for y in (92,101,110,119):
        lv.box(-24,y-.14,K-1.4,24,y+.14,K-1.1,'metal',IRON,col=False,cls='vl',bev=0)
        for k in range(24): x=-24+k*2; lv.tube([(x,y,K-1.2),(x+1,y,K-.1),(x+2,y,K-1.2)],.05,'metal',IRON,seg=4)
    for x in (-9.6,9.6):
        for y in (92,101,110,119):
            with lv.at(x,y,0): lv.box(-.22,-.22,0,.22,.22,K-1.4,'metal','56606a',bev=.03,cls='lm'); lv.box(-.4,-.4,0,.4,.4,.4,'ashlar',ST,bev=.04)
    # drums on cradles
    for i,(x,y,z) in enumerate(((-15.6,101,3.0),(15.6,106,3.0),(0,116.5,5.4))):
        b=z-3.0
        if b>0: 
            lv.box(-6,112,0,6,121,b,'ashlar',ST,bev=.05,skip='b'); 
            with lv.at(0,112-14*.33,0): stairs(lv,5,14,b/14,.33,cheek=.3)
            for sx in (-1,1):
                with lv.at(sx*(6+14*.33),118.5,0,yaw=90*sx): stairs(lv,3,14,b/14,.33)
        for sx in (-2.0,2.0):
            lv.poly(Polygon([(y-1.6,b),(y+1.6,b),(y+.5,z+.3),(y-.5,z+.3)]),x+sx-.2,x+sx+.2,'metal','56606a',frame=YZ,bev=.03,cls='vl',col=False)
        lv.box(x-2.5,y-2.0,b,x+2.5,y+2.0,b+.35,'ashlar',ST,bev=.05)
        with lv.dynamic(f'drum{i+1}',x,y,z,spin=.5*(1 if i%2 else -1)):
            with lv.at(x,y,z): drum(lv,2.25,3.2)
            lv.dyn['boxes'].append([x-1.7,y-2.2,z-2.2,x+1.7,y+2.2,z+2.2])
        pipe(lv,[(x,y,z+2.6),(x,y,K-2),(x,127.9,K-2)],.2); lv.lathe([(0,0)],'metal') if 0 else None
        with lv.at(x,y+3.4 if i<2 else y+4.0,b if i<2 else b): pass
    # slip vats, walkways and cover
    for x,y,rr,c in ((-19.6,112,1.7,'e9dcc4'),(-14.4,113.4,1.5,'e9dcc4'),(19.4,95.6,1.7,'e9dcc4'),(14.2,94.4,1.4,'e9dcc4'),(-3.4,96.6,1.3,'d9c9a8')):
        with lv.at(x,y,0): vat(lv,rr,1.2,c)
    W=3.4
    for sx in (-1,1):
        a,b=(-24,-20.8) if sx<0 else (20.8,24); y0,y1=(96,126) if sx>0 else (90,122)
        lv.poly(sbox(a,y0,b,y1),W-.16,W,'metal',STEEL,bev=.02,cls='lm',back=('metal',IRON))
        with lv.at(sx*20.95,y0+.1,W,yaw=90): ironrail(lv,y1-y0-.2)
        if sx>0:
            with lv.at(22.4,96-20*.32,0): stairs(lv,2.8,20,W/20,.32,mat='metal',tint='7a828a',side='metal')
        else:
            with lv.at(-22.4,122+20*.29,0,yaw=180): stairs(lv,2.8,20,W/20,.29,mat='metal',tint='7a828a',side='metal')
        for y in np.arange(y0+2,y1,7):
            with lv.at(sx*21,y,0): lv.cyl(0,0,0,W-.16,.09,'metal',IRON,seg=8)
    for x,y,a in ((-5.6,92,0),(5.6,92.6,0),(-10.6,106.5,90),(9.8,113.6,90),(-7.4,100.6,0),(6.4,102,0),(0,104,0),(-12,122,0),(12,122.6,0)):
        with lv.at(x,y,0,yaw=a): rack(lv,3.2,1.6) if abs(y-104)>.1 else lv.box(-1.6,-.4,0,1.6,.4,1.1,'ashlar',ST,bev=.05)
    for x,y,a in ((-20.6,94,60),(20,115,-90),(-18,125.6,150),(9.6,125.6,-160),(-8.6,125.4,160),(18,124.6,-150)):
        with lv.at(x,y,0,yaw=a): mould(lv)
    for x,y,s,a in ((-1.6,99,1.0,10),(11.6,99.6,1.1,0),(12.6,100.2,.8,30),(-17.4,94.4,1.1,0),(18,112.6,1.0,15)):
        with lv.at(x,y,0,yaw=a),lv.opt(kind=2): crate(lv,s)
    def furnace2(x,y,yaw):
        with lv.at(x,y,0,yaw=yaw):
            A=lv.arch(0,2.0,2.2,.4); lv.poly(sbox(-2.2,0,2.2,4.2).difference(A),0,1.0,'brick','b0705a',frame=UP,bev=.03,col=False); lv.poly(A,.05,.3,'plain','ff8a30',frame=UP,bev=0,col=False,em=.8,cls='vl'); lv.box(-2.3,-1.1,4.2,2.3,.05,4.5,'ashlar',ST,col=False,bev=.03); lv.cbox(-2.2,-1.05,0,2.2,0,4.4); lv.light(0,-2,1.6,'ff7a2a',260); lv.ent('ember',0,-1.2,1.4)
    furnace2(-13,127.9,0); furnace2(13,127.9,0); furnace2(-17,86.65,180); furnace2(16.6,86.65,180)
    for x,y in ((-6,95),(6,109),(-20,106),(19,102)): lv.light(x,y,6,'ffc888',190)
    with lv.dynamic('w3',0,128.3,0):
        for sd in (-1,1): lv.box(sd*.02,128.25,0,sd*2.18,128.4,5.1,'paintwood',RED,bev=.02,col=False,uvrot=True)
        for z in (.4,2.3,4.1): lv.box(-2.18,128.18,z,2.18,128.25,z+.2,'metal',IRON,bev=.01,col=False)
        lv.dyn['boxes'].append([-2.25,128.1,0,2.25,128.5,5.2])
    # slip road
    lv.floor((-3,128,3,140),0,'cobbles',th=.4)
    for a,b in ((-3.4,-3),(3,3.4)): lv.box(a,128.6,0,b,140,3.2,'ashlar',ST)
    lv.cbox(-3.4,139.6,0,3.4,140,8)
    # ------------------------------------------------ backdrop
    skyline(lv,45,[(150,6),(162,13),(176,21),(192,30),(210,40)],[(-20,158,10,22,5),(26,168,20,24,6)],-85,85,0)
    with lv.opt(nocol=True): 
        with lv.at(0,215,38): bottlekiln(lv,70,18,smoke=True,door_=False)
    skyline(lv,49,[(-46,0),(-28,1),(-10,2),(8,3),(28,4),(50,4),(72,5),(94,6),(114,7)],[(56,10,2,20,5),(48,70,4,22,5)],36,86,0,both=True); skyline(lv,50,[(-46,-6),(-26,-5),(-4,-5),(18,-4),(40,-4),(62,-3),(84,-2),(106,-1)],[(-56,-20,-6,18,4.5),(-60,60,-4,20,5)],-92,-44,0,both=True)
    skyline(lv,51,[(-66,-3),(-82,-6)],[(-24,-72,-4,18,4.5)],-60,60,0,both=True)
    with lv.opt(nocol=True,lms=.12):
        lv.grid(lambda u,v:(-150+300*u,140+130*v,-1+60*v**1.1+3*np.sin(u*20)*v),24,14,'earth','cfc09a')
        for sg in (-1,1): lv.grid(lambda u,v:(sg*(28+110*u),-110+260*v,-1.2-14*u**2+2*np.sin(v*30+u*9)*u),16,30,'earth','cfc09a',flip=sg<0)
        lv.grid(lambda u,v:(-90+180*u,-50-60*v,-1-14*v+1.5*np.sin(u*30)*v),26,12,'earth','cfc09a',flip=True)
    with lv.opt(kind=1):
        lv.cbox(-22,-46.8,4,22,-46,14); lv.cbox(-22.6,-46,6,-21.9,-4,14); lv.cbox(21.9,-46,6,22.6,-4,14); lv.cbox(-22,-4.6,9,22,-4,14)
        for sx in (-1,1): lv.cbox(min(sx*13.3,sx*16),36,C,max(sx*13.3,sx*16),36.2,C+3)
    # ------------------------------------------------ gameplay
    F=lambda t,x,y,z,g,yaw=180,**k: lv.ent('foe',x,y,z,yaw,t=t,g=g,**k)
    for t,x,y in (('footman',-4,-24),('footman',5.6,-25),('footman',-3,-16),('carver',16.6,-31),('lamplighter',4.6,-6.4),('tureen',-14,-22.6),('tureen',-15,-21.8)): F(t,x,y,0,'yard1')
    for t,x,y,z in (('warden',-2.4,-9,0),('carver',-17,-14,0),('footman',7,-17,0),('seraph',0,-20,3),('seraph',8,-30,3),('tureen',3,-13,0)): F(t,x,y,z,'yard2')
    for t,x,y,z in (('footman',0,17,0),('footman',-6,20,0),('footman',6,16,0),('carver',-12.4,24,0),('carver',12,24.6,0),('lamplighter',-14.6,30,C)): F(t,x,y,z,'dry1')
    for t,x,y,z in (('matron',0,32,0),('footman',-3,31.6,0),('footman',4.6,28.6,0),('footman',14.6,30,C)): F(t,x,y,z,'dry2')
    for t,x,y,z in (('warden',0,31,0),('carver',6,33,0),('tureen',-2,30,0),('tureen',2,30,0)): F(t,x,y,z,'dry3')
    for t,x,y,z in (('footman',0,65.6,0),('footman',-2,70,0),('footman',2,76,0),('carver',0,78.8,0),('carver',2,83,0),('tureen',-1.6,60.4,0),('tureen',1.6,68,0),('tureen',0,74,0),('lamplighter',0,84.4,0)): F(t,x,y,z,'burn')
    for t,x,y,z in (('footman',-6,103,0),('footman',6,99,0),('footman',0,107,0),('lamplighter',22.4,118,W),('carver',-12,110,0),('carver',12,111,0),('seraph',0,100,6)): F(t,x,y,z,'cast0')
    for t,x,y,z in (('warden',5,108,0),('footman',-22.4,112,W),('footman',22.4,104,W),('tureen',-10,96.6,0),('tureen',10,97,0),('tureen',0,94,0)): F(t,x,y,z,'cast1')
    for t,x,y,z in (('matron',4.6,104.4,0),('carver',-15,120,0),('carver',15,120,0),('footman',5,95,0),('seraph',-10,104,6),('seraph',10,104,6),('lamplighter',-22.4,118,W)): F(t,x,y,z,'cast2')
    for t,x,y,z in (('footman',-15,108,0),('footman',14,114,0),('seraph',0,112,6),('tureen',-3,125,0),('tureen',3,125,0),('tureen',0,126,0)): F(t,x,y,z,'cast3')
    P=lambda t,x,y,z,**k: lv.ent('pick',x,y,z,t=t,**k)
    P('crucible',0,42.2,0); P('ammo',-3,-43,0); P('health',3.4,-42.8,0); P('ammo',-20.6,-32,0); P('health',20.6,-20,0); P('ammo',20,-42,0); P('coat',-20.4,-14,0); P('health',-20.4,-44,0); P('ammo',2.6,-5.4,0)
    P('ammo',-14.8,-2,0); P('health',14.8,-2,0); P('ammo',14.6,20,C); P('health',-14.6,20,C); P('coat',-14.6,34.6,C); P('ammo',0,34.6,0); P('health',7.6,33.6,0)
    P('ammo',-9,38.6,0); P('health',9,38.6,0); P('ammo',7.8,60,0); P('health',-7.8,69,0); P('ammo',-7.8,82.4,0); P('coat',7.8,74.6,0)
    P('health',-4,87.6,0); P('ammo',4,87.6,0); P('ammo',-22.4,92,W); P('health',22.4,124,W); P('health',-22.4,120,W); P('ammo',22.4,99,W); P('coat',3.6,120,2.4); P('ammo',-3.6,120,2.4); P('health',19,90,0); P('ammo',-19.4,90,0); P('ammo',6.6,125,0); P('health',-23,125.8,0)
    P('leaf',-20.8,-26.4,0); P('leaf',14.8,34.8,C); P('leaf',22.8,125.2,W)
    for x,y,z in ((-20.4,-17,0),(20.8,-29,0),(9.4,-44.4,0),(-11,-5,0),(14.6,12.6,0),(-14.8,13,0),(-14.6,26,C),(9.8,41,0),(-9.8,51,0),(-7.8,55,0),(7.8,85,0),(20,120,0),(-20.6,117,0),(5.4,120.4,2.4),(-22.6,101,W),(23,114,W),(11,88,0)): lv.ent('vase',x,y,z,yaw=float(r.random()*360))
    for x,y,z in ((0,-36,2.4),(0,-14,2.4),(0,8,2.6),(0,28,2.6),(0,45,2.6),(0,60,2.6),(0,78,2.6),(0,96,4),(-15,112,4),(14,112,4),(0,124,3)): lv.ent('env',x,y,z)
    lv.ent('town',-12,34,1.5,id='t4a',r=14); lv.ent('town',0,88,1.5,id='t4b',r=10)
    lv.zone('zyard',-22,-40,-1,22,-32,8); lv.zone('zdry',-3,-2.6,-1,3,3.5,5); lv.zone('zburn',-9,80,-1,9,86,5); lv.zone('zexit',-3,130,-1,3,139,5)
    lv.ent('cp',0,-1.6,0,id='dry'); lv.ent('cp',0,88.2,0,id='cast'); lv.ent('cp',0,89.4,0,id='shift')
    return lv
if __name__=='__main__':
    lv=build(); print(len(lv.parts),'parts',sum(len(p['p']) for p in lv.parts),'tris col',sum(len(c) for c in lv.col))
    import bake; q='-q' in sys.argv; bake.run(lv,res=1024 if q else 2048,spp=16 if q else 48)
