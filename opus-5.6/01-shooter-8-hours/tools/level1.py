import sys; sys.path.insert(0,'tools')
from props import *
def build():
    lv=LV('l1',11); Z=1.6; T=10.6; r=lv.r
    lv.meta=dict(sun=(.62,-.62,.52),sunK=11,sunC='ffe6c0',skyK=1.0,sky=[(-1,'6f8fa8'),(-.02,'9db8c6'),(.02,'f3dcc0'),(.18,'b9cfdc'),(.45,'7fb0dc'),(1,'3f7fc4')],bounds=(-29,-52,-.5,29,92,16),title='Low Tide',water=0.0)
    # ---------------- pier
    def deck(x0,y0,x1,y1,z,n=None):
        w=.5; n=int((y1-y0)/w)
        for i in range(n): lv.box(x0+(r.random()-.5)*.12,y0+i*w+.01,z-.09,x1+(r.random()-.5)*.12,y0+(i+1)*w-.012,z,'wood',jit(lv,'cdbda0',.18),bev=.012,cls='lm',col=False,skip='b',uvrot=False)
        with lv.opt(kind=2): lv.cbox(x0,y0,z-.3,x1,y1,z)
        for x in (x0+.35,x1-.35): lv.box(x-.12,y0,z-.36,x+.12,y1,z-.09,'wood','a08a70',col=False,cls='lm',skip='t',uvrot=True)
        y=y0+.4
        while y<y1: 
            for x in (x0+.1,x1-.1):
                k=.55 if int(y*3)%2 else .15; lv.cyl(x,y,-2.5,z+k,.15,'wood','9a8468',seg=8); lv.cyl(x,y,-.3,.35,.158,'rock','5d6b4a',seg=8,cap=False,col=False)
            y+=3.2
    deck(-5,-50,5,-43,Z); deck(-2.4,-43,2.4,-26.5,Z); deck(-2.4,-24,2.4,0,Z)
    deck(2.4,-37,7,-31,Z)
    with lv.at(-7.2,-47,-.05,yaw=78): boat(lv,5.6,COB,mast=True)
    with lv.at(5.2,-20,-.1,yaw=95): boat(lv,4.6,RED)
    with lv.at(-5,-12,-.1,yaw=84): boat(lv,5,TEAL,mast=True)
    with lv.at(16,-5,-.1,yaw=20): boat(lv,6,'f1ead8',mast=True)
    with lv.at(-18,-7,-.1,yaw=160): boat(lv,5,OCH)
    with lv.at(23,-14,-.1,yaw=120): boat(lv,5.5,COB,mast=True)
    for x,y,s,a in ((-3.6,-45,.95,12),(-3.7,-44,.7,50),(3.8,-49,1,5),(3.7,-47.9,.8,30),(1.6,-37.5,.95,10),(-1.7,-31,.9,5),(1.7,-18,1,8),(-1.6,-9,.95,20),(1.7,-8.4,.9,0),(5.9,-31.8,.9,8),(6,-36,1,3),(5,-36,.8,15)):
        with lv.at(x,y,Z,yaw=a),lv.opt(kind=2): crate(lv,s)
    with lv.at(-3.65,-44.95,Z+.95,yaw=30): crate(lv,.6)
    for x,y in ((4.2,-44.2),(-1.8,-20),(-1.9,-19.2),(1.9,-28),(6.2,-33)):
        with lv.at(x,y,Z),lv.opt(kind=2): barrel(lv)
    for y in (-42,-30,-15,-3): 
        with lv.at(-2.1,y,Z): lamp(lv,2.9)
    for (x,y) in ((2.1,-40),(-2.1,-34),(2.1,-12)):
        with lv.at(x,y,Z): 
            for k in range(3): lv.tube([(.2*math.cos(a)*(1+.1*k),.2*math.sin(a)*(1+.1*k),.03+k*.05) for a in np.linspace(0,6.28,13)],.028,'fabric','d8c49a',seg=5)
    lv.ent('start',0,-48,Z,yaw=0)
    # ---------------- quay
    q=sbox(-26,0,26,22); lv.floor(q,Z,'paving',th=.4); lv.box(-26,-.5,Z-.35,26,.35,Z+.02,'ashlar','f3e8d2',bev=.04,skip='b'); lv.box(-26,-.35,-3,26,0,Z-.3,'ashlar','d9ccb0',skip='tnb'); lv.box(-26,-.4,-.4,26,-.3,.4,'rock','6b7a55',skip='tnb',col=False)
    lv.cbox(-26,0,-3,26,22,Z-.05)
    for x in (-22,-14,-7,8,15,22): 
        with lv.at(x,.7,Z): lv.lathe([(.2,0),(.16,.1),(.13,.35),(.24,.42),(.22,.55),(0,.58)],'metal',IRON,seg=10); lv.ccyl(.2,0,.55,6)
    # west cliff & east warehouses closing the quay
    with lv.at(-26,14.2,Z,yaw=90): house(lv,11.6,9,9.2,3,tint='f0cfae',shut=RED,roof='tile',doorx=2,balc=[(1,1)],cols=5)
    with lv.at(-26,3.7,Z,yaw=90): house(lv,9.2,9,6.4,2,tint='fbf4e6',shut=TEAL,roof='flat',doorx=-1,dome=True)
    lv.box(-35,-1,Z-5,-26,0,Z+2.5,'ashlar',skip='b')
    with lv.opt(nocol=True): rocks(lv,-29,-4,-.3,2.4,6); rocks(lv,-36,-7,0,2.0,5); rocks(lv,-44,-10,0,2.6,6); rocks(lv,34,-9,0,2.2,6)
    with lv.at(26,15,Z,yaw=-90): house(lv,13,9,8.5,2,tint='f3dfc4',shut=TEAL,roof='tile',doorx=-2,balc=[(1,3)],skip='n')
    with lv.at(26,4,Z,yaw=-90): house(lv,8.5,9,6.2,2,tint='fbf4e6',shut=RED,roof='flat',doorx=1)
    lv.box(26,-.5,Z-4,34,0,Z+3,'ashlar',skip='b')
    # fish market arcade (x -26..-8, y 20..28)
    with lv.at(-26,20,Z): arcade(lv,6,3.0,4.4,.5,tint='fbf0dc')
    lv.floor((-26,22,-8,29),Z,'terracotta'); lv.box(-26,29,Z,-8,29.4,Z+4.4,'plasterold',skip='n'); lv.box(-26,28.96,Z,-8,29.02,Z+1.3,'azulejo',bev=0,col=False,skip='nb'); 
    lv.box(-26.0,20.5,Z,-25.7,29,Z+4.4,'plaster',skip='w'); lv.box(-8.4,20.5,Z,-8,29,Z+4.4,'plaster')
    lv.box(-26,20.45,Z+4.4,-8,29.4,Z+4.7,'wood','c9b79c',cls='lm',bev=0)
    for i in range(7): lv.box(-25.8+i*2.93,20.5,Z+4.12,-25.6+i*2.93,29,Z+4.4,'wood','a08a70',col=False,cls='vl',skip='t')
    with lv.at(-17,20.02,Z+4.7): house(lv,18,9,5.2,1,tint='fbf0dc',shut=COB,roof='tile',cols=6,base=None,winbox=.4,ground=True)
    for x,g,c in ((-23,'fish',COB),(-18.5,'fruit',RED),(-13.5,'pots',TEAL)):
        with lv.at(x,26,Z),lv.opt(kind=2): stall(lv,2.8,g,c)
    for x in (-20.5,-14.5):
        with lv.at(x,23.4,Z+3.2): 
            with lv.opt(nocol=True): lantern(lv,0); lv.tube([(0,0,.6),(0,0,1.2)],.012,'metal',IRON,seg=3)
        lv.light(x,23.4,Z+3,'ffb45e',45)
    # stalls and cover on the plaza
    for x,y,g,c,a in ((-17,11,'fruit',COB,8),(-9,14,'pots',OCH,-12),(14.5,9,'fish',TEAL,170)):
        with lv.at(x,y,Z,yaw=a),lv.opt(kind=2): stall(lv,2.8,g,c)
    for x,y,s,a in ((6,7,1.1,10),(7.2,7.3,.9,40),(6.4,8.4,1,0),(-5,5,1.1,20),(-4,5.6,.8,3),(19,14,1.2,15),(20.3,14.2,1,0),(19.4,15.4,.9,33),(-21,5,1.1,0),(-20,4.4,.9,12),(0,14.5,1.1,45)):
        with lv.at(x,y,Z,yaw=a),lv.opt(kind=2): crate(lv,s)
    with lv.at(6.4,7.4,Z+1.05,yaw=25),lv.opt(kind=2): crate(lv,.8)
    for x,y in ((22,3),(22.8,3.4),(22.2,4.2),(-10,3),(-9.2,3.3),(4.6,8)):
        with lv.at(x,y,Z),lv.opt(kind=2): barrel(lv)
    for x,y in ((-2.5,8),(12,4),(-14,3.5)):
        with lv.at(x,y,Z): lamp(lv,3.3)
    for x,y in ((23.5,8.3),(23.6,12)):
        with lv.at(x,y,Z): pot(lv,.38,.6,plant='agave')
    with lv.at(-23.8,9,Z): palm(lv,6.5)
    with lv.at(-23.2,15,Z): palm(lv,5.4)
    # ---------------- gate & stair street (x -8..-2)
    with lv.at(-8,20.4,Z): lv.wall(8,7.5,1.2,'ashlar',opens=[lv.arch(5,3.6,4.6)],tint='f3e8d2',bev=.04)
    with lv.at(0,20.4,0): cornice(lv,-8.1,.1,Z+7.5,.4,.5)
    lv.poly(lv.arch(-3,5.0,5.5,Z).difference(lv.arch(-3,3.7,4.65,Z)),0,.14,'azulejo',frame=UP@np.eye(3),bev=.02,col=False,cls='lm') if 0 else None
    with lv.at(-3,20.3,Z+5.4): lv.lathe([(0,.12),(.55,.1),(.62,0),(.7,.0)],'glaze',COB,seg=20) if 0 else None
    with lv.dynamic('gate1',-3,21,Z):
        for i in range(8): lv.box(-4.75+i*.5,20.95,Z,-4.67+i*.5,21.05,Z+4.7,'metal',IRON,bev=.01,col=False)
        for z in (.3,1.3,2.3,3.3,4.2): lv.box(-4.8,20.93,Z+z,-1.2,21.07,Z+z+.1,'metal',IRON,bev=.01,col=False)
        lv.dyn['boxes'].append([-4.8,20.9,Z,-1.2,21.1,Z+4.6])
    lv.floor((-8,21.4,0,24),Z,'cobbles')
    # flight 1
    with lv.at(-4,24,Z): stairs(lv,7.4,24,.1667,.36,mat='ashlar')
    y1=24+24*.36; z1=Z+4.0  # 32.64
    lv.floor((-22,y1,0,y1+7),z1,'cobbles',th=.5); lv.box(-8,y1-.01,Z-1,0,y1+.2,z1-.1,'ashlar',skip='tnb',col=False)
    # flight 2
    y2=y1+7; 
    with lv.at(-4,y2,z1): stairs(lv,7.4,30,.1667,.34,mat='ashlar')
    y3=y2+30*.34; # 49.8  z=10.6
    # side walls / houses of the street
    with lv.at(-8.1,24.2,Z,yaw=90): pass
    # west: arcade building end wall already to y29.4; then courtyard y1..y2 (x -22..-8)
    lv.box(-8.4,29,Z,-7.7,y1,Z+9.7,'plaster',tint='fbf0dc'); 
    lv.box(-8.3,24,Z+4.4,-7.7,29,Z+9.7,'plaster',tint='fbf0dc',col=False,skip='w')
    lv.box(-22.4,y1-.1,Z,-22,y2,z1+4,'plasterold'); lv.box(-22.4,y1-.4,Z,-7.7,y1,z1+3.4,'plasterold'); lv.box(-22.5,y1-.5,z1+3.4,-7.6,y1+.08,z1+3.55,'ashlar',cls='lm')
    with lv.at(-15,y2,z1): house(lv,14,9,6.3,2,tint='f7e3c6',shut=TEAL,roof='flat',doorx=2.2,balc=[(1,1)],rh=1.4)
    with lv.at(-15,y1+3.3,z1): tree(lv,3.8,'lemon')
    lv.lathe([(0,0)],'ashlar') if 0 else None
    with lv.at(-19.2,y1+2.2,z1): 
        lv.lathe([(.85,0),(.85,.75),(.95,.75),(.95,.9),(.62,.9),(.62,.1),(0,.1)],'ashlar',seg=14); lv.ccyl(.95,0,.9); lv.cyl(-.8,0,0,2.3,.06,'wood',seg=6); lv.cyl(.8,0,0,2.3,.06,'wood',seg=6); lv.box(-.9,-.07,2.25,.9,.07,2.4,'wood')
    for x,y,p in ((-9.2,y1+.8,'flower'),(-11,y1+.7,'bush'),(-21,y2-.7,'agave'),(-18,y2-.7,'red'),(-9,y2-.8,'flower')):
        with lv.at(x,y,z1): pot(lv,.34,.5,plant=p)
    with lv.at(-12,y1+6.0,z1,yaw=180): bench(lv)
    with lv.at(-21.99,y1+3.5,z1+3.0,yaw=90): ivy(lv,4,2.6,900,off=.2) 
    laundry(lv,-9,y1+1,z1+4.4,-20,y2-.5,z1+4.6); laundry(lv,-8.0,27,Z+7.5,-.2,26,Z+7.2); laundry(lv,-8,y2+3,z1+6.2,-.1,y2+2.5,z1+6)
    # east wall of street = customs house side + houses
    with lv.at(0,y2,z1,yaw=-90): pass
    lv.box(.05,37.4,z1,7,y2+.1,z1+7.0,'plaster','f0cfae',bev=.03); lv.box(-.1,37.3,z1+7.0,7,y2+.1,z1+7.18,'ashlar',cls='lm',col=False)
    with lv.at(0,35.3,z1,yaw=-90): window(lv,-1.2,1.3,1.0,1.5,COB,depth=-.02,box_=MAG); window(lv,1.3,1.3,1.0,1.5,COB,depth=-.02,box_=RED)
    with lv.at(.05,38.5,z1,yaw=-90): window(lv,0,3.6,.9,1.3,TEAL,depth=-.02)
    with lv.at(.05,y2+5.1,z1,yaw=-90): house(lv,10.2,7,10.4,3,tint='fbf4e6',shut=RED,roof='flat',cols=4,ground=False,base=None)
    lv.box(-8.5,y2,z1-1,-7.7,y3,T+3.4,'plaster',tint='fbf4e6'); lv.box(-8.6,y2-.1,T+3.4,-7.6,y3+.1,T+3.6,'ashlar',cls='lm')
    with lv.at(-7.69,y2+6,T,yaw=90): walllamp(lv,1.6,power=30); 
    with lv.at(-7.69,y1-3,z1,yaw=90): walllamp(lv,1.6,power=30)
    # bridge house over the stairs
    with lv.at(-7.7,y2+3.4,z1): lv.wall(7.75,9.2,2.6,'plaster',opens=[lv.arch(3.9,5.4,7.0)],tint='f7ecd8'); 
    tileroof(lv,-7.7,y2+3.4,0,y2+6.0,z1+9.2,1.1,hip=False,over=.25); 
    with lv.at(-3.85,y2+3.38,z1): window(lv,0,7.5,.9,1.1,TEAL,depth=.05,box_=MAG)
    # ---------------- customs house (x 0..22, y 20..37) interior
    CH=5.0
    with lv.at(0,20,Z): lv.wall(22,9.6,.5,'plaster',tint='fdf7ea',opens=[lv.arch(11,3.0,3.8)]+[lv.arch(x,1.2,2.2,1.1) for x in (3.2,6.4,15.6,18.8)]+[lv.arch(11,2.2,2.9,CH+.12)]+[lv.arch(x,1.1,1.9,CH+1.0) for x in (3.2,6.4,15.6,18.8)],back=('plaster','f3e6cc'))
    with lv.at(0,20,0): cornice(lv,-.2,22.2,Z+9.4,.45,.6)
    lv.box(-.12,19.9,Z,9.3,20.02,Z+.8,'ashlar',cls='lm',col=False,skip='nb'); lv.box(12.7,19.9,Z,22.1,20.02,Z+.8,'ashlar',cls='lm',col=False,skip='nb')
    for x in (3.2,6.4,15.6,18.8):
        with lv.at(x,20,Z): lv.box(-.75,-.1,1.0,.75,.12,1.1,'ashlar','f3e8d2',cls='vl',col=False); lv.poly(lv.arch(0,1.5,2.35,1.1).difference(lv.arch(0,1.2,2.2,1.1)),0,.06,'ashlar',frame=UP,cls='vl',col=False); lv.poly(lv.arch(0,1.4,2.05,CH+1).difference(lv.arch(0,1.1,1.9,CH+1)),0,.06,'ashlar',frame=UP,cls='vl',col=False)
        with lv.at(x-.5,20.2,Z+1.1): 
            for i in range(5): lv.box(.1+i*.2-.01,0,0,.1+i*.2+.01,.02,2.1,'metal',IRON,bev=0,col=False,cls='vl')
        lv.cbox(x-.6,20.1,Z+1.1,x+.6,20.3,Z+3.3)
    lv.poly(lv.arch(11,3.7,4.2,Z).difference(lv.arch(11,3.0,3.8,Z)),-19.9+.0,-19.9+.14,'azulejo',frame=np.array([[1,0,0],[0,0,-1],[0,1,0.]]),bev=.02,col=False,cls='vl') if 0 else None
    with lv.at(11,20,Z): lv.poly(lv.arch(0,3.9,4.3).difference(lv.arch(0,3.02,3.82)),0,.12,'azulejo',frame=UP,bev=.02,col=False,cls='vl')
    lv.box(0,37,Z,22,37.5,Z+9.6,'plaster','fdf7ea'); lv.box(-.02,20.5,Z,.45,37,Z+9.6,'plaster','fdf7ea'); lv.box(21.6,20.5,Z,22,37,Z+9.6,'plaster','fdf7ea')
    lv.floor((0.4,20.4,21.6,37),Z,'terracotta'); lv.floor((9.4,19.5,12.6,20.6),Z+.02,'ashlar')
    # tile wainscot
    lv.box(.45,36.95,Z,21.6,37.02,Z+1.5,'azulejo',bev=0,col=False,skip='nb'); lv.box(.44,20.5,Z,.5,36.95,Z+1.5,'azulejo',bev=0,col=False,skip='wb'); lv.box(21.55,20.5,Z,21.62,36.95,Z+1.5,'azulejo',bev=0,col=False,skip='eb')
    # mezzanine: ring north/east/south leaving open centre
    mz=Polygon([(.45,20.5),(21.6,20.5),(21.6,37),(.45,37)]).difference(sbox(5,24.6,17,32.6)).difference(sbox(1.2,24.6,3.4,33.4))
    lv.poly(mz,Z+CH-.35,Z+CH,'wood',bev=.02,back=('plaster','f3e6cc'),side='ashlar')
    for x in (5.2,8.9,13.1,16.8):
        for y in (24.3,32.9):
            with lv.at(x,y,Z): column(lv,CH-.35,.26)
            with lv.at(x,y,Z+CH): column(lv,4.3,.2,seg=12)
    for a,b,yaw,L in ((5,24.55,0,12),(5,32.65,0,12),(4.95,24.6,90,8),(17.05,24.6,90,8)):
        with lv.at(a,b,Z+CH,yaw=yaw): ironrail(lv,L)
    with lv.at(3.42,24.6,Z+CH,yaw=90): ironrail(lv,8.8)
    # stair up the west wall: from y=24 to y=33.4
    with lv.at(2.3,24.4,Z): stairs(lv,2.0,28,CH/28,.32,mat='wood',tint='cdbda0',side='plaster')
    # roof with skylight
    rf=sbox(.0,20,22,37.5).difference(sbox(6,25.4,16,31.8)); lv.poly(rf,Z+9.3,Z+9.6,'terracotta',bev=.02,back=('plaster','f3e6cc'),side='plaster')
    for i in range(6): lv.box(6+i*2-.06,25.4,Z+9.35,6+i*2+.06,31.8,Z+9.55,'metal',IRON,col=False,cls='vl')
    for i in range(3): lv.box(6,25.4+i*3.2-.06,Z+9.35,16,25.4+i*3.2+.06,Z+9.55,'metal',IRON,col=False,cls='vl')
    lv.box(0,20,Z+9.6,22,20.3,Z+10.2,'plaster',skip='b'); 
    # interior dressing
    lv.box(8.8,34.6,Z,13.2,35.4,Z+1.1,'wood','a07a58',bev=.03); lv.box(8.6,34.5,Z+1.1,13.4,35.5,Z+1.18,'wood','c9a57a',col=False)
    for x,y,s,a in ((7,27.5,1.1,0),(8.2,27.8,.9,20),(14,30,1.1,15),(15.2,30.3,.9,0),(14.4,28.8,.8,45),(19.6,23,1.2,0),(19.8,34.8,1.2,8),(18.4,35.2,1,0),(6,35.6,1,0),(10.8,25.6,1.0,30)):
        with lv.at(x,y,Z,yaw=a),lv.opt(kind=2): crate(lv,s)
    for x,y in ((20.6,27),(20.7,28),(20.5,29.1),(6.4,22)):
        with lv.at(x,y,Z): amphora(lv,1.15)
    for x,y in ((13.6,23.3),(8.5,33.8)):
        with lv.at(x,y,Z),lv.opt(kind=2): barrel(lv)
    for x in (8,14):
        with lv.at(x,36.95,Z): walllamp(lv,2.9,power=160)
    with lv.at(.5,29,Z,yaw=90): walllamp(lv,7.4,power=120)
    with lv.at(21.55,29,Z,yaw=-90): walllamp(lv,2.9,power=160); walllamp(lv,7.4,power=120)
    for x,y in ((19.5,22.2),(19.4,35.5)):
        with lv.at(x,y,Z+CH),lv.opt(kind=2): crate(lv,1.0)
    # balcony over the plaza with the winch
    lv.box(8.2,18.2,Z+CH-.18,13.8,20.05,Z+CH,'ashlar','f3e8d2',bev=.04)
    with lv.at(8.2,18.35,Z+CH): baluster_rail(lv,5.6)
    for x in (8.35,13.65):
        with lv.at(x,18.35,Z+CH,yaw=90): baluster_rail(lv,1.6)
    for x in (8.8,13.2): lv.poly(Polygon([(0,Z+CH-.18),(0,Z+CH-1.2),(-.2,Z+CH-1.1),(-1.4,Z+CH-.35),(-1.4,Z+CH-.18)]),x-.15,x+.15,'ashlar',frame=np.array([[0,0,1],[1,0,0],[0,1,0.]])@np.eye(3),cls='vl',col=False) if 0 else None
    lv.ent('lever',9.3,19.2,Z+CH,yaw=90,id='winch')
    # ---------------- terrace Belvedere  z=T
    tp=sbox(-24,y3,24,84); hole=sbox(-7.8,y3-2,0,y3+.0)
    lv.floor(tp,T,'paving',th=.5); lv.box(-24,y3,Z,-8,y3+.6,T-.02,'ashlar',skip='tnb'); lv.box(0,y3,Z,24,y3+.6,T-.02,'ashlar',skip='tnb'); lv.box(-7.8,y3,z1,0,y3+.4,T-.05,'ashlar',skip='tnb',col=False)
    with lv.at(0.2,y3+.25,T): baluster_rail(lv,23.6)
    with lv.at(-23.8,y3+.25,T): baluster_rail(lv,15.6)
    lv.floor(sbox(-24,y1+15,-8,y3+.3),z1+6,'terracotta') if 0 else None
    # houses below terrace, east of the street (fills gap behind customs)
    with lv.at(12,43,Z): house(lv,15,6.5,6.6,2,tint='f3dfc4',shut=OCH,roof='tile')
    lv.floor((22,20,34,y3+1),Z-.02,'earth',th=.5)
    with lv.at(29,30,Z): house(lv,9,8,9,3,tint='fbf4e6',shut=COB,roof='flat',dome=True)
    with lv.at(29,42,Z): house(lv,9,8,11,3,tint='f0cfae',shut=TEAL,roof='tile')
    with lv.at(23,24,Z): cypress(lv,8)
    with lv.at(23.5,38.6,Z): cypress(lv,9)
    # central fountain + beds
    with lv.at(0,66,T): fountain(lv,2.5)
    for x,y in ((-9,60),(9,60),(-9,73),(9,73)):
        lv.box(x-1.5,y-1.5,T,x+1.5,y+1.5,T+.5,'azulejo',skip='tb',bev=0); lv.poly(sbox(x-1.6,y-1.6,x+1.6,y+1.6).difference(sbox(x-1.25,y-1.25,x+1.25,y+1.25)),T+.45,T+.6,'ashlar',bev=.03); lv.floor((x-1.3,y-1.3,x+1.3,y+1.3),T+.5,'earth',col=False)
        with lv.at(x,y,T+.4): tree(lv,3.9,'lemon')
        leaves(lv,(x,y,T+.6),(1.1,1.1,.2),160,.16,LEAF1,tint2=LEAF2,flower='f7f0ff',ff=.15)
    # loggia north with gate
    with lv.at(-12,79,T): arcade(lv,8,3.0,4.6,.5,tint='fdf7ea')
    lv.floor((-12,79.5,12,84),T+.01,'terracotta',col=False); lv.box(-12,79.45,T+4.6,12,84,T+4.9,'plaster',cls='lm'); 
    with lv.at(-12,84,T): lv.wall(24,9,.8,'ashlar',opens=[lv.arch(12,4.2,4.4)],tint='f3e8d2',bev=.04)
    lv.box(-11.9,83.95,T,-2.3,84.02,T+1.5,'azulejo',bev=0,col=False,skip='nb'); lv.box(2.3,83.95,T,11.9,84.02,T+1.5,'azulejo',bev=0,col=False,skip='nb')
    tileroof(lv,-12,79,12,84,T+4.95,1.3,hip=False,over=.3)
    with lv.dynamic('gate2',0,84.3,T):
        for sd in (-1,1):
            lv.poly(lv.arch(0,4.2,4.4,T).intersection(sbox(-2.2 if sd<0 else .02,0,-.02 if sd<0 else 2.2,30)),-84.45,-84.25,'paintwood',COB,frame=UP,bev=.02,col=False)
            for z in (.6,1.9,3.0): lv.box(sd*.15,84.2,T+z,sd*1.95,84.27,T+z+.14,'metal',GOLDC,bev=.01,col=False)
        lv.dyn['boxes'].append([-2.1,84.2,T,2.1,84.5,T+4.4])
    lv.floor((-6,84,6,92),T,'cobbles'); lv.box(-6.4,84.8,T,-6,92,T+6,'plaster'); lv.box(6,84.8,T,6.4,92,T+6,'plaster'); lv.box(-6.4,92,T,6.4,92.4,T+6,'plasterold')
    for x in (-10.5,-4.5,4.5,10.5):
        with lv.at(x,83.95,T): walllamp(lv,2.9,power=45)
    # terrace sides
    with lv.at(24,58,T,yaw=-90): house(lv,14,8,7.8,2,tint='f7e3c6',shut=COB,roof='flat',doorx=0,balc=[(1,1),(1,4)])
    with lv.at(24,72,T,yaw=-90): house(lv,12,8,6.5,2,tint='fbf4e6',shut=TEAL,roof='tile',doorx=-2)
    with lv.at(-24,62,T,yaw=90): house(lv,20,8,8.4,2,tint='fdf7ea',shut=RED,roof='tile',doorx=3,balc=[(1,2),(1,5)])
    with lv.at(-24,78,T,yaw=90): house(lv,11,8,6.2,2,tint='f0cfae',shut=COB,roof='flat',doorx=1)
    lv.box(-24,83,T,-12,83.5,T+6,'plaster','f7ecd8'); lv.box(12,83,T,24,83.5,T+6,'plaster','f7ecd8')
    lv.box(-24.5,y3,T,-23.9,y3+2.5,T+4,'plaster'); lv.box(23.9,y3,T,24.5,y3+2,T+4,'plaster')
    with lv.at(-19,82.95,T): ivy(lv,7,5,1600,off=.2)
    with lv.at(18,82.95,T): ivy(lv,6,4.6,1300,off=.2,flower='f2b03c')
    with lv.at(16,55,T): pergola(lv,7,4.2)
    with lv.at(-17,54.5,T): pergola(lv,6,4)
    for x,y,a in ((14.5,57.5,0),(17.5,57.5,0),(-17,57,0),(-4,70.5,30),(4,70.5,-30),(-4,61,-30),(4,61,30)):
        with lv.at(x,y,T,yaw=a): bench(lv)
    for x,y,s,a in ((-16,69,1.2,10),(-14.9,69.5,.9,40),(16,68,1.2,0),(17,68.9,1,25),(15.6,75.5,1.1,12),(-15.5,76,1.2,-8),(-6,54.5,1,20)):
        with lv.at(x,y,T,yaw=a),lv.opt(kind=2): crate(lv,s)
    for x,y in ((-6,77.8),(6,77.8),(-3,77.8),(3,77.8),(21,64),(-21,70),(22.5,81.5),(-13,82)):
        with lv.at(x,y,T): pot(lv,.42,.62,plant=['bush','flower','agave','red'][r.integers(4)])
    for x,y in ((-5,57),(5,57),(-13,66),(13,66)):
        with lv.at(x,y,T): lamp(lv,3.3)
    laundry(lv,24,60,T+6.5,24,72,T+6.2) if 0 else None
    # rock and masonry under the houses that stand on the terrace edge
    with lv.opt(nocol=True):
        lv.box(-33,50,-4,-24.05,84.5,T-.02,'ashlar','e9dcc2',bev=0,skip='tb'); lv.box(24.05,50.2,-4,33,80,T-.02,'ashlar','e9dcc2',bev=0,skip='tb')
    # ---------------- backdrop
    skyline(lv,5,[(94,15),(106,21),(119,28),(133,36),(148,45),(165,54)],[(-30,112,26,20,5),(22,124,33,24,6),(-8,140,42,22,5.5),(48,116,28,18,4.6),(-55,136,38,22,5.5),(0,186,62,52,15)],-85,85,0)
    skyline(lv,9,[(4,6),(18,10),(34,15),(52,20),(70,24)],[(62,40,18,18,4.5)],38,95,0,both=True); skyline(lv,10,[(10,14),(26,16),(44,19),(62,22),(78,24)],[(-60,40,18,20,5)],-95,-32,0,both=True)
    with lv.opt(nocol=True,lms=.12):
        lv.grid(lambda u,v:(-140+280*u,88+150*v,9+62*v**1.1+3*np.sin(u*20)*v),24,14,'earth','cfc09a'); hl=lambda u,v:-3+np.clip(v*9,0,1)**.7*(9+3*np.sin(u*9)+2*np.sin(u*23+v*9)+7*v); lv.grid(lambda u,v:(30+120*u,-12+110*v+6*np.sin(u*8)*(1-v),hl(u,v)),30,30,'rock'); lv.grid(lambda u,v:(-150+121*u,-12+110*v+6*np.sin(u*7+1)*(1-v),hl(u+1.3,v)),30,30,'rock')
    # ---------------- clip walls (kind 1: blocks bodies, not bullets)
    with lv.opt(kind=1):
        lv.cbox(-27,-1.2,Z,-3,-.6,Z+6) if 0 else None
        lv.cbox(-24,y3-.2,T,-7.9,y3+.1,T+5); lv.cbox(-.1,y3-.2,T,24,y3+.1,T+5); lv.cbox(8,17.9,Z+CH,14,18.2,Z+CH+4)
        lv.cbox(-8.6,y1-.4,z1+3,-7.7,y1,z1+12)
    # ---------------- gameplay
    F=lambda t,x,y,z,g,yaw=180,**k: lv.ent('foe',x,y,z,yaw,t=t,g=g,**k)
    F('footman',0,-29,Z,'pier'); F('tureen',5.5,-33.5,Z,'pier2'); F('tureen',1,-20,Z,'pier2'); F('footman',.5,-12,Z,'pier3'); F('footman',-1,-6,Z,'pier3')
    for t,x,y in (('footman',-10,16),('footman',5,14),('footman',13,12),('footman',-16,16)): F(t,x,y,Z,'quay1')
    for t,x,y in (('tureen',-20,24),('tureen',-14,24),('tureen',-11,23),('footman',-17,24),('footman',20,8)): F(t,x,y,Z,'quay2')
    for t,x,y,z in (('footman',7,30,Z),('footman',15,26,Z),('footman',11,34,Z+CH),('tureen',18,31,Z),('tureen',12,31,Z)): F(t,x,y,z,'cust')
    for t,x,y in (('footman',-10,12),('footman',-3,10),('footman',4,12),('carver',-18,9),('tureen',2,6),('tureen',-6,6)): F(t,x,y,Z,'quay3')
    for t,x,y,z in (('tureen',-4,y2-2,z1),('tureen',-3,y2-1,z1),('tureen',-5,y2-1,z1),('footman',-13,y1+4,z1),('carver',-17,y1+4.5,z1)): F(t,x,y,z,'street')
    for t,x,y in (('footman',-4,58),('footman',12,62),('footman',-12,64)): F(t,x,y,T,'bel1')
    for t,x,y in (('carver',-18,60),('carver',18,62),('tureen',0,72),('tureen',5,74),('tureen',-5,74),('footman',14,74)): F(t,x,y,T,'bel2')
    for t,x,y in (('warden',0,77),('footman',-10,76),('footman',10,76),('carver',-18,74)): F(t,x,y,T,'bel3')
    P=lambda t,x,y,z,**k: lv.ent('pick',x,y,z,t=t,**k)
    P('health',3.5,-45,Z); P('ammo',5,-32,Z); P('grog',11,29,Z); P('ammo',19,21.5,Z); P('ammo',20.5,32,Z); P('health',4.2,22,Z); P('ammo',-20,14,Z); P('health',-21.5,27.2,Z); P('ammo',20,36,Z+CH); P('health',19,29,Z+CH)
    P('ammo',-10.5,y1+5,z1); P('health',-20.5,y1+5,z1); P('coat',-19,27.6,Z); P('ammo',16,56.5,T); P('health',-17,56,T); P('ammo',-22,66,T); P('ammo',21,78,T); P('health',-21,80,T); P('coat',22,55,T)
    P('leaf',6.3,-35.0,Z); P('leaf',21,21.4,Z+CH); P('leaf',-21.2,y1+.9,z1)
    for x,y,z in ((-24.8,22,Z),(-9.5,28,Z),(-9.3,27,Z),(18,22,Z),(20.8,24.5,Z),(4.6,36,Z),(-20.8,y2-2,z1),(-8.9,y1+5.8,z1),(13,82,T),(-11.4,82.5,T),(-22,57,T),(22,60,T),(1.8,-42.5,Z),(-2,-1,Z),(24.5,1.5,Z),(-24,3,Z)): lv.ent('vase',x,y,z,yaw=float(r.random()*360))
    lv.ent('town',-18,16,Z+1.6,id='t1a',r=15); lv.ent('town',-8,28,Z+6,id='t1b',r=10); lv.ent('town',9,72,T+3,id='t1c',r=18)
    lv.zone('zpier',-9,-40,Z-2,9,-3,Z+5); lv.zone('zpier2',-9,-23,Z-2,9,-2,Z+5); lv.zone('zquay',-26,-4,Z,26,6,Z+4); lv.zone('zcust',6,19.5,Z,16,24,Z+4); lv.zone('zstreet',-8,24,Z,0,30,Z+8); lv.zone('zbel',-8,y3-1,T-1,0,y3+4,T+4); lv.zone('zexit',-3,86,T,3,92,T+4); lv.zone('zsea',-200,-200,-30,200,200,.35)
    lv.ent('cp',0,2,Z,id='quay'); lv.ent('cp',-4,31.5,Z+4,id='street'); lv.ent('cp',0,57,T,id='arena')
    return lv
if __name__=='__main__':
    lv=build(); import collections; print(len(lv.parts),'parts',sum(len(p['p']) for p in lv.parts),'tris col',sum(len(c) for c in lv.col))
    import bake; q='-q' in sys.argv; bake.run(lv,res=1024 if q else 2048,spp=16 if q else 48)
