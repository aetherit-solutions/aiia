import sys; sys.path.insert(0,'tools')
from props import *
E_=np.eye(3)
def basin(lv,x0,y0,x1,y1,tint='1c6a80',h=.8):
    t=.28
    for a,b,c,d in ((x0,y0,x1,y0+t),(x0,y1-t,x1,y1),(x0,y0+t,x0+t,y1-t),(x1-t,y0+t,x1,y1-t)): lv.box(a,b,0,c,d,h,'ashlar','f3e8d2',bev=.04,col=False,cls='lm')
    lv.quad((x0+t,y0+t,h-.16),(x1-t,y0+t,h-.16),(x1-t,y1-t,h-.16),(x0+t,y1-t,h-.16),'glaze',tint,cls='lm',gloss=1); lv.cbox(x0,y0,0,x1,y1,h)
def vat(lv,r,h,tint):
    lv.lathe([(r,0),(r*1.05,h*.5),(r,h),(r-.1,h),(r-.12,h-.18)],'wood','a98a66',seg=18,cls='vl'); lv.lathe([(r-.1,h-.2),(0,h-.2)],'glaze',tint,seg=18,cls='vl',gloss=1)
    for z in (h*.2,h*.75): lv.lathe([(r*1.04,z-.04),(r*1.07,z-.04),(r*1.07,z+.04),(r*1.04,z+.04)],'metal',IRON,seg=18)
    if not lv.nocol: lv.ccyl(r*1.03,0,h,10)
def ramp(lv,x0,y0,z0,x1,y1,z1,w,mat='wood',tint='cdbda0'):
    """plank bridge between two points (centre line)"""
    a=np.array([x0,y0,z0],float); b=np.array([x1,y1,z1],float); d=b-a; L=np.linalg.norm(d); d/=L; s=np.array([-d[1],d[0],0]); s/=np.linalg.norm(s); n=np.cross(d,s); n=n if n[2]>0 else -n; k=int(L/.28)
    R=np.stack([d,s,n],1); R=R if np.linalg.det(R)>0 else np.stack([d,-s,n],1)
    with lv.at(*a,R=R):
        for i in range(k): lv.box(i*L/k+.01,-w/2+(lv.r.random()-.5)*.08,-.07,(i+1)*L/k-.01,w/2+(lv.r.random()-.5)*.08,0,mat,jit(lv,tint,.16),bev=.01,col=False,cls='vl',uvrot=True)
        for y in (-w/2+.15,w/2-.15): lv.box(-.2,y-.06,-.22,L+.2,y+.06,-.07,'wood','9a8468',col=False,cls='vl')
    with lv.opt(kind=2):
        p=[a-s*w/2-d*.1,a+s*w/2-d*.1,b+s*w/2+d*.1,b-s*w/2+d*.1]; p=p if np.cross(p[1]-p[0],p[2]-p[0])[2]>0 else p[::-1]; lv.cquad(*p); lv.cquad(*[q-np.array([0,0,.2]) for q in p[::-1]])
def roofblock(lv,x0,y0,x1,y1,z,tint='fbf4e6',floor='terracotta',par='',ph=.45,win='',z0=0,gaps=()):
    """flat roof on a building; par: sides that get a parapet; win: sides that get windows"""
    lv.box(x0,y0,z0,x1,y1,z,'plaster',tint,bev=.02,skip='bt',cls='lm'); lv.floor((x0,y0,x1,y1),z,floor,th=.02); t=.28
    for s in par:
        q={'s':(x0,y0,x1,y0+t),'n':(x0,y1-t,x1,y1),'w':(x0,y0,x0+t,y1),'e':(x1-t,y0,x1,y1)}[s]; pcs=[q]
        for (gs,g0,g1) in gaps:
            if gs==s: pcs=[(q[0],q[1],g0,q[3]),(g1,q[1],q[2],q[3])] if s in 'sn' else [(q[0],q[1],q[2],g0),(q[0],g1,q[2],q[3])]
        for q in pcs: lv.box(q[0],q[1],z,q[2],q[3],z+ph,'plaster',tint,bev=.03,skip='b',cls='lm'); lv.box(q[0]-.04,q[1]-.04,z+ph,q[2]+.04,q[3]+.04,z+ph+.09,'ashlar','f3e8d2',bev=.02,cls='lm')
    for s in win:
        L=(x1-x0) if s in 'sn' else (y1-y0); fr={'s':((x0+x1)/2,y0,0),'n':((x0+x1)/2,y1,180),'w':(x0,(y0+y1)/2,-90),'e':(x1,(y0+y1)/2,90)}[s]; n=int(L/2.8)
        with lv.at(fr[0],fr[1],0,yaw=fr[2]):
            for f in range(int((z-z0)/3)):
                for i in range(n): window(lv,-L/2+(i+.5)*L/n,z0+1+f*3.0,.9,1.35,[COB,TEAL,RED,OCH][(int(x0*3)+f*0)%4],depth=-.02,box_=(MAG if lv.r.random()<.25 else None))
def wheel(lv,R=4.2,w=1.5):
    """water wheel, axis along x, centred"""
    for sx in (-w/2,w/2):
        for i in range(24):
            a=i/24*2*pi;b=(i+1)/24*2*pi; m=(a+b)/2
            with lv.at(sx,0,0,R=rotx(m)): lv.box(-.06,-R*math.sin(pi/24)-.02,R-.5,.06,R*math.sin(pi/24)+.02,R,'wood','a98a66',col=False,cls='vl',bev=0)
        for i in range(8):
            with lv.at(sx,0,0,R=rotx(i*pi/4)): lv.box(-.07,-.1,.2,.07,.1,R-.3,'wood','8f7454',col=False,cls='vl',bev=0)
    for i in range(24):
        with lv.at(0,0,0,R=rotx(i*pi/12)): lv.box(-w/2,-.03,R-.62,w/2,.03,R+.05,'wood','b89a72',col=False,cls='vl',bev=0)
    with lv.at(0,0,0,R=roty(pi/2)): lv.cyl(0,0,-w/2-.7,w/2+.7,.24,'wood','8f7454',seg=10,col=False); 
    for x in (-w/2-.12,w/2+.02):
        with lv.at(x,0,0,R=roty(pi/2)): lv.lathe([(.0,0),(.42,0),(.42,.1),(0,.1)],'metal',IRON,seg=12)
def build():
    lv=LV('l2',22); r=lv.r
    lv.meta=dict(sun=(-.42,-.38,.82),sunK=12,sunC='fff0d8',skyK=1.05,sky=[(-1,'7f9fb4'),(-.02,'a9c6d6'),(.02,'dfe8ea'),(.18,'a8cde6'),(.45,'66a2dc'),(1,'2f6fc0')],bounds=(-30,-47,-1,30,109,17),title='Washing Day',cloud=[.44,.3],verb='open')
    # ------------------------------------------------ alley (z 0)
    lv.floor((-4,-46,4,-19.9),0,'cobbles',th=.4)
    with lv.at(-4,-40,0,yaw=90): house(lv,12,8,8.5,3,tint='f3dfc4',shut=TEAL,roof='flat',doorx=2,balc=[(1,2)],skip='n')
    with lv.at(-4,-27,0,yaw=90): house(lv,14,8,6.8,2,tint='fbf4e6',shut=RED,roof='tile',doorx=-3,balc=[(1,1)])
    with lv.at(4,-39,0,yaw=-90): house(lv,14,8,7.2,2,tint='f0cfae',shut=COB,roof='tile',doorx=3,balc=[(1,3)])
    with lv.at(4,-26,0,yaw=-90): house(lv,12,8,9.0,3,tint='f7ecd8',shut=OCH,roof='flat',doorx=-2,balc=[(1,2),(2,1)])
    lv.box(-4.2,-47,0,4.2,-46,7,'plasterold'); 
    with lv.at(0,-46,0,yaw=180): door(lv,0,0,1.6,2.7,TEAL,depth=-.06)
    laundry(lv,-4,-36,6.0,4,-37,6.4); laundry(lv,-4,-31,5.6,4,-30,6.2); laundry(lv,-4,-25,6.2,4,-26,5.6)
    with lv.at(-4,-20,0): lv.wall(8,6,.9,'ashlar',opens=[lv.arch(4,3.4,4.2)],tint='f3e8d2',bev=.04); cornice(lv,-.1,8.1,6,.3,.4)
    for x,y,p in ((-3.4,-44.5,'agave'),(3.4,-43.5,'red'),(-3.4,-33.5,'flower'),(3.4,-29.5,'bush'),(-3.4,-22,'red'),(3.4,-34.5,'flower')):
        with lv.at(x,y,0): pot(lv,.32,.5,plant=p)
    with lv.at(2.9,-24.5,0,yaw=12),lv.opt(kind=2): crate(lv,1.0)
    with lv.at(-3.2,-38.6,0),lv.opt(kind=2): barrel(lv)
    with lv.at(-3.95,-35.8,0,yaw=90): walllamp(lv,2.8,power=25)
    lv.ent('start',0,-44,0,yaw=0)
    # ------------------------------------------------ washing yard x -18..18 y -20..8
    lv.floor((-18,-20,18,8),0,'paving',th=.4)
    with lv.at(-11,-20,0,yaw=180): house(lv,14,7.5,7.6,2,tint='f7ecd8',shut=COB,roof='tile',doorx=1,balc=[(1,2)])
    with lv.at(11,-20,0,yaw=180): house(lv,14,7.5,6.4,2,tint='fbf4e6',shut=RED,roof='flat',doorx=-1,dome=True)
    # west colonnade
    with lv.at(-14,-20,0,yaw=90): arcade(lv,7,4.0,4.3,.5,tint='fbf0dc')
    lv.box(-18.4,-20,0,-18,8,4.3,'plasterold',skip='w'); lv.box(-18,-20,0,-17.96,8,1.4,'azulejo',bev=0,col=False,skip='wb'); lv.box(-18.4,-20,4.3,-13.5,8,4.6,'wood','c9b79c',bev=0)
    with lv.at(-14,-6,4.6,yaw=90): house(lv,28,8,5.4,1,tint='fbf0dc',shut=TEAL,roof='tile',cols=9,base=None,winbox=.4)
    for y in (-15,-7,1):
        with lv.at(-16.8,y,0,yaw=90): bench(lv,2)
        lv.light(-16,y+3,3.2,'ffc070',30)
    # east terrace z 2.4
    lv.box(10,-15,0,18,8,2.4,'ashlar','f0e2c6',bev=.03,skip='b'); lv.floor((10,-15,18,8),2.42,'terracotta',th=.02)
    with lv.at(14,-19.48,0): stairs(lv,4,14,2.4/14,.32)
    with lv.at(10-14*.32,3.5,0,yaw=-90): stairs(lv,3.4,14,2.4/14,.32,cheek=.3)
    with lv.at(10.2,-14.9,2.42,yaw=90): baluster_rail(lv,16.4)
    with lv.at(10.2,5.4,2.42,yaw=90): baluster_rail(lv,2.4)
    with lv.at(18,-9.5,2.42,yaw=-90): house(lv,11,8,7.4,2,tint='f0cfae',shut=OCH,roof='tile',doorx=2,balc=[(1,1),(1,3)])
    with lv.at(18,2.2,2.42,yaw=-90): house(lv,11.6,8,5.8,2,tint='fbf4e6',shut=COB,roof='flat',doorx=-2)
    with lv.at(15.6,-5,2.42): pergola(lv,4,7)
    for x,y in ((12,-12),(12.2,6.6),(16.8,-13.6)):
        with lv.at(x,y,2.42): pot(lv,.4,.6,plant=['bush','flower','agave'][r.integers(3)])
    # basins
    basin(lv,-9.5,-13,-1.5,-10,'1c6a80'); basin(lv,-9.5,-3,-1.5,0,'b5402e'); basin(lv,2,-13,6.5,-9.4,'e0a63a'); basin(lv,1.2,-2.6,5.0,1.0,'2b4fb0')
    with lv.at(0,-6.3,0): fountain(lv,1.7)
    # laundry lines on poles
    for x0,x1,y in ((-12.6,-6,-15.8),(-6,.6,-15.8),(-12.6,-6,-6.6),(-12.6,-5,3.2),(-5,2.4,3.2),(3.6,9,-7.5),(3.6,9,-16.6)):
        for x in (x0,x1): lv.cyl(x,y,0,2.9,.06,'wood','a98a66',seg=6)
        laundry(lv,x0,y,2.75,x1,y,2.75)
    laundry(lv,-13.5,-9,7.5,18,-11,8.4); laundry(lv,-13.5,5,8.0,18,3,7.9)
    for x,y,s,a in ((-11.6,-17.8,1.1,8),(-10.5,-18,.8,30),(7.4,-4.6,1.1,15),(8.3,-5.4,.9,0),(-12.2,6,1.1,0),(-11.2,6.4,.8,20),(4.5,6.5,1.0,5),(13.4,-9,1.0,10)):
        with lv.at(x,y,2.42 if x>10 else 0,yaw=a),lv.opt(kind=2): crate(lv,s)
    for x,y in ((8.6,-13),(9.0,-12.2),(-12.8,-12),(-.4,6.8)):
        with lv.at(x,y,0),lv.opt(kind=2): barrel(lv)
    for x,y in ((-3.5,-18.2),(7.6,-18),(-12.8,.4)):
        with lv.at(x,y,0): lamp(lv,3.2)
    with lv.at(-13,-3,0): tree(lv,3.6,'lemon')
    # ------------------------------------------------ dye loft x -14..14, y 8..26, h 7.2
    H=7.2
    with lv.at(-14,8,0): lv.wall(28,H,.6,'plaster',tint='f7e3c6',opens=[lv.arch(6,3.6,4.4),lv.arch(14,4.2,5.0),lv.arch(22,3.6,4.4)]+[lv.arch(x,1.1,1.5,5.0) for x in (3,9.8,18.2,25)],back=('plaster','f3e6cc'))
    with lv.at(0,8,0): cornice(lv,-14.2,14.2,H,.4,.5)
    for x,w in ((-8,3.6),(0,4.2),(8,3.6)):
        with lv.at(x,8,0): lv.poly(lv.arch(0,w+.8,(4.4 if w<4 else 5.0)+.4).difference(lv.arch(0,w+.02,(4.4 if w<4 else 5.0)+.02)),0,.1,'azulejo',frame=UP,bev=.02,col=False,cls='vl')
    lv.floor((-14,8,14,26),0,'terracotta'); lv.box(-14.5,8,0,-14,26.4,H,'plaster','f7e3c6'); lv.box(14,8,0,14.5,26.4,H,'plaster','f7e3c6')
    # north wall with door on the gallery at x 9..12
    with lv.at(-14,26,0): lv.wall(28,H,.4,'plaster',tint='f7e3c6',opens=[lv.arch(24.5,2.6,3.1,3.4)]+[lv.arch(x,1.2,2.0,4.0) for x in (4,9,14,19)],back=('plaster','f3e6cc'))
    for x in (-10,-5,0,5): lv.cbox(x-.7,26,3.9,x+.7,26.4,6.2)
    rf=sbox(-14.2,8,14.2,26.4).difference(sbox(-9,11,-2,19)).difference(sbox(2,11,9,19)); lv.poly(rf,H,H+.3,'terracotta',bev=.02,back=('wood','ecd9b8'),side='plaster')
    for x0 in (-9,2):
        for i in range(8): lv.box(x0+i-.05,11,H+.06,x0+i+.05,19,H+.24,'metal',IRON,col=False,cls='vl')
        for j in range(1,3): lv.box(x0,11+j*2.67-.05,H+.06,x0+7,11+j*2.67+.05,H+.24,'metal',IRON,col=False,cls='vl')
    for y in (12.5,17,21.5): lv.box(-14,y-.15,H-.45,14,y+.15,H,'wood','d8c09a',col=False,cls='lm',skip='t')
    # gallery z 3.4
    G=3.4
    lv.poly(sbox(-14,20.5,14,26),G-.3,G,'wood','cdbda0',bev=.02,back=('wood','b79a74'),side='wood')
    for x in (-10.8,-4,4,10.8):
        with lv.at(x,20.9,0): column(lv,G-.3,.2,cls='vl',seg=12)
    with lv.at(-10.6,20.62,G): ironrail(lv,24.5)
    with lv.at(-12.3,20.5-20*.36,0): stairs(lv,2.6,20,G/20,.36,mat='wood',tint='cdbda0',side='plaster')
    # vats and cloth
    for x,y,rr,c in ((-8,12.6,1.3,'2b4fb0'),(-4.6,15.5,1.3,'b5402e'),(-8.4,17.4,1.1,'2f86a8'),(4,12.4,1.3,'e0a63a'),(7.8,15,1.4,'2b4fb0'),(4.4,17.6,1.2,'7a3f8f'),(11.6,11.5,1.0,'b5402e')):
        with lv.at(x,y,0): vat(lv,rr,1.15,c)
    for x,y0,y1,c in ((-6,10,20,COB),(0,10,20,'d9a23a'),(6,10,20,'c23a2a')):
        lv.tube([(x,y0,H-.8),(x,y1,H-.8)],.03,'wood',WD,seg=5)
        for k in range(4):
            yy=y0+.8+k*2.3; lv.grid(lambda u,v:(x+.10*np.sin(u*9+k)*v,yy+1.5*u,H-.8-2.3*v+.12*np.sin(u*5+k*2)),6,5,'fabric',jit(lv,c,.12),cls='vl',two=True,wind=.5)
    for x,y in ((-13.4,14),(13.4,18),(-2,20.0),(13.4,13.6)):
        with lv.at(x,y,0,yaw=90 if x<0 else -90): walllamp(lv,2.8,power=110)
    for x in (-7,7): lv.light(x,23.4,2.7,'ffb45e',90); lv.light(x,23.4,6.4,'ffb45e',90)
    for x,y,s,a in ((11.5,22.5,1.1,10),(12.6,22.8,.9,30),(-2,23.5,1.0,5),(1.4,13.6,1.0,20)):
        with lv.at(x,y,0,yaw=a),lv.opt(kind=2): crate(lv,s)
    for x,y in ((-12.9,24.6),(-12.2,25.2),(2,25.2)):
        with lv.at(x,y,G),lv.opt(kind=2): barrel(lv)
    with lv.dynamic('g1',10.5,26.2,G):
        for i in range(6): lv.box(9.25+i*.5,26.16,G,9.33+i*.5,26.24,G+3.1,'metal',IRON,bev=.01,col=False)
        for z in (.2,1.1,2.0,2.8): lv.box(9.2,26.14,G+z,11.8,26.26,G+z+.09,'metal',IRON,bev=.01,col=False)
        lv.dyn['boxes'].append([9.1,26.1,G,11.9,26.3,G+3.1])
    # ------------------------------------------------ stair up to the roofs
    lv.box(8,26.4,0,13,26.9,G,'plaster','f3dfc4',skip='b'); 
    with lv.at(10.5,26.8,G): stairs(lv,3.4,20,.17,.32,cheek=.3,side='plaster',base=3.4)
    Z=6.8
    # ------------------------------------------------ roofs
    roofblock(lv,1.5,33,18,46,Z,'f7ecd8','terracotta',par='we',win='w',gaps=(('w',38.6,41.4),))
    lv.box(1.5,33,Z,8.6,33.28,Z+.45,'plaster','f7ecd8'); lv.box(12.4,33,Z,18,33.28,Z+.45,'plaster','f7ecd8')
    ZB=7.8; roofblock(lv,-16,33.5,-2,50,ZB,'fbf4e6','paving',par='sw',win='se')
    roofblock(lv,-16,53.5,2,64,Z,'f3dfc4','terracotta',par='w',win='ne')
    ZD=8.4; roofblock(lv,5.5,49.5,18,62,ZD,'f0cfae','terracotta',par='e',win='wn',z0=0)
    ramp(lv,1.6,40,Z,-2.1,40,ZB,2.2); ramp(lv,-9,49.9,ZB,-9,53.6,Z,2.4); ramp(lv,12,45.9,Z,12,49.6,ZD,2.4); ramp(lv,5.6,58,ZD,1.9,58,Z,2.2)
    # parapet pieces with gaps at the bridges
    for a,b,c,d,z in ((1.5,38.4,1.9,38.8,Z),): pass
    # roof dressing: penthouse huts, chimneys, domes, tanks, cover
    def hut(x,y,z,w,d,h,t,dm=None,yaw=0,shut=COB):
        with lv.at(x,y,z,yaw=yaw): house(lv,w,d,h,1,tint=t,shut=shut,roof='flat' if dm is None else 'flat',doorx=0,cols=1,base=None,dome=dm or False)
    hut(15,41,Z,4.5,4.5,3.2,'fbf4e6',True,yaw=-90); hut(-13.2,44,ZB,4.6,5,3.0,'f7e3c6',None,yaw=90,shut=RED); hut(-12.8,59.4,Z,4.4,4.6,3.2,'fbf4e6',True,yaw=90,shut=TEAL); hut(14.4,57.5,ZD,5,5,3.0,'fbf4e6',None,yaw=-90,shut=OCH)
    for x,y,z in ((5.2,35.4,Z),(4.4,43.6,Z),(-5,36,ZB),(-4.6,46.8,ZB),(-3.4,55.4,Z),(7.4,51.8,ZD),(16.6,51.2,ZD),(-14.6,36,ZB)):
        with lv.at(x,y,z): chimney(lv,1.7); lv.cbox(-.36,-.36,0,.36,.36,2.2)
    for x,y,z,L,a in ((8.2,38.2,Z,4,0),(8.6,42.5,Z,3,90),(-9.5,38.5,ZB,4.5,0),(-7,44.5,ZB,3.4,90),(-6.5,57.5,Z,4,0),(-2.5,60.8,Z,3,90),(9.8,54.6,ZD,3.6,0),(9,59.6,ZD,3,0)):
        with lv.at(x,y,z,yaw=a): lv.box(-L/2,-.2,0,L/2,.2,1.0,'plaster','fbf4e6',bev=.04,skip='b',cls='lm'); lv.box(-L/2-.05,-.26,1.0,L/2+.05,.26,1.1,'ashlar','f3e8d2',bev=.02,cls='lm')
    for x,y,z in ((3.2,37,Z),(16.6,35,Z),(-14.6,40,ZB),(-3.2,42.6,ZB),(-8.5,62.6,Z),(.8,55.2,Z),(16.8,61,ZD),(6.6,61.0,ZD),(-11,36,ZB)):
        with lv.at(x,y,z): pot(lv,.36,.55,plant=['bush','flower','red','agave'][r.integers(4)])
    for x,y,z,s in ((13.4,36,Z,1.0),(12.4,36.4,Z,.8),(-6,48.5,ZB,1),(-14.4,48.8,ZB,1.0),(11.6,60.6,ZD,.9)):
        with lv.at(x,y,z,yaw=r.random()*40),lv.opt(kind=2): crate(lv,s)
    for x0,y0,x1,y1,z in ((3,34.2,3,42.5,Z),(6.6,44.6,16,44.6,Z),(-14.8,41.6,-4,41.0,ZB),(-14,56.4,-1,55.4,Z),(7,50.6,16,53,ZD)):
        for x,y in ((x0,y0),(x1,y1)): lv.cyl(x,y,z,z+2.7,.05,'wood','a98a66',seg=6)
        laundry(lv,x0,y0,z+2.6,x1,y1,z+2.6)
    laundry(lv,-2,37,ZB+2.6,1.5,36,Z+3.4) 
    with lv.at(-9,46,ZB): pergola(lv,5,3.2)
    # street far below the gaps
    with lv.opt(nocol=True): lv.floor((-18,26.4,18.4,66),0,'cobbles',th=.02)
    for y in (38,50): laundry(lv,-2,y+2,4.4,1.5 if y<40 else 5.5,y+3,4.6)
    # neighbours: taller houses east and west of the roofs
    for y,w,h,t,s,rf_ in ((32,12,12.5,'fbf4e6',COB,'tile'),(44,12,14.5,'f3dfc4',RED,'flat'),(57,14,13,'f7ecd8',TEAL,'tile')):
        with lv.at(18,y,0,yaw=-90): house(lv,w,9,h,4,tint=t,shut=s,roof=rf_,balc=[(3,1),(2,3)],base=None)
    for y,w,h,t,s,rf_ in ((38,12.6,13.6,'f0cfae',OCH,'tile'),(50.5,12.4,12.2,'fbf4e6',COB,'flat'),(62,11,14.2,'f3dfc4',RED,'tile')):
        with lv.at(-16,y,0,yaw=90): house(lv,w,9,h,4,tint=t,shut=s,roof=rf_,balc=[(3,2),(2,1)],base=None)
    with lv.at(-16,29,0,yaw=90): house(lv,5.4,9,11,3,tint='fbf4e6',shut=TEAL,roof='flat',base=None)
    # ------------------------------------------------ wheel square z 2
    S=2.0
    lv.floor((-24,64,24,100),S,'paving',th=.5); 
    with lv.at(-10.5,64+28*.33,S,yaw=180): stairs(lv,2.8,28,(Z-S)/28,.33,cheek=.3,base=0)
    # south side of the square: buildings under the roofs; fill the corners
    with lv.at(20.9,64,S,yaw=180): house(lv,6.2,6,9,3,tint='fbf4e6',shut=COB,roof='flat',cols=2)
    with lv.at(-20,64,S,yaw=180): house(lv,8,6,8.4,3,tint='f0cfae',shut=TEAL,roof='tile',cols=3)
    lv.box(2,63.4,0,5.5,64,S+5.2,'plaster','f3dfc4'); lv.box(5.5,62,0,18,64,S+3.0,'plaster','f0cfae',skip='b'); lv.box(5.4,61.9,S+3,18.1,64.1,S+3.12,'ashlar',cls='lm')
    ivy_=[(8,64,S,5,2.6),(14,64,S,5,2.6)]
    for x,y,z,w,h in ivy_:
        with lv.at(x,y+.02,z,yaw=180): ivy(lv,w,h,700)
    # west terrace z 5
    W=5.0; lv.box(-24,76,S,-15,95,W,'ashlar','f0e2c6',bev=.03,skip='bw'); lv.floor((-24,76,-15,95),W+.02,'terracotta',th=.02)
    with lv.at(-19.5,76-18*.32,S): stairs(lv,4,18,3/18,.32,cheek=.35)
    with lv.at(-15.2,76.2,W+.02,yaw=90): baluster_rail(lv,14.6)
    with lv.at(-23.8,76.2,W+.02): baluster_rail(lv,2.0)
    with lv.at(-17.2,76.2,W+.02): baluster_rail(lv,2.0)
    with lv.at(-15,92.9-0,S,yaw=0): pass
    with lv.at(-15+14*.0,0,0): pass
    with lv.at(-10.5+.0,93,S,yaw=90): stairs(lv,3.2,14,3/14,.32,cheek=.3)
    for y,w,h,t,s in ((71,12,9.5,'fbf4e6',RED),(83,12,11.5,'f3dfc4',COB),(94,10,10,'fbf4e6',OCH)):
        with lv.at(-24,y,S,yaw=90): house(lv,w,8,h,3,tint=t,shut=s,roof='tile' if h>11 else 'flat',balc=[(2,1)],doorx=None)
    with lv.at(-19.5,90.5,W+.02): pergola(lv,5,3)
    lv.ent('lever',-20,85,W+.02,yaw=90,id='sl2')
    # east wheel house: platform z 5, stair at the north end
    lv.box(16,74,S,24,91,W,'ashlar','f0e2c6',bev=.03,skip='be'); lv.floor((16,74,24,91),W+.02,'wood','cdbda0',th=.02)
    with lv.at(20,91+18*.32,S,yaw=180): stairs(lv,4,18,3/18,.32,cheek=.35)
    with lv.at(16.2,74.2,W+.02,yaw=90): baluster_rail(lv,16.6)
    with lv.at(16.2,74.2,W+.02): baluster_rail(lv,7.6)
    for y,w,h,t,s in ((70,10,10.5,'f7ecd8',TEAL),(83,15,12.5,'fbf4e6',COB),(96,9,9.5,'f0cfae',RED)):
        with lv.at(24,y,S,yaw=-90): house(lv,w,8,h,3,tint=t,shut=s,roof='tile' if h<11 else 'flat',balc=[(2,1)])
    with lv.dynamic('wheel',14.6,82.5,S+3.4,spin=.35):
        with lv.at(14.6,82.5,S+3.4): wheel(lv,3.9,1.5)
    lv.cbox(13.7,78.5,S,15.5,86.5,S+7.4)
    for y in (82.5,): lv.box(12.9,y-.35,S,13.35,y+.35,S+3.9,'wood','8f7454',bev=.03,cls='vl')
    for a,b,c,d in ((12.4,77.4,16,77.8),(12.4,87.2,16,87.6),(12.4,77.8,12.8,87.2)): lv.box(a,b,S,c,d,S+.7,'ashlar','f3e8d2',bev=.04,cls='lm')
    lv.quad((12.8,77.8,S+.5),(16,77.8,S+.5),(16,87.2,S+.5),(12.8,87.2,S+.5),'glaze','1c6a80',cls='lm',gloss=1); lv.cbox(12.8,77.8,S,16,87.2,S+.5)
    lv.box(13.9,82,S+7.6,15.3,100,S+7.9,'ashlar'); lv.box(13.9,82,S+7.9,14.1,100,S+8.4,'ashlar'); lv.box(15.1,82,S+7.9,15.3,100,S+8.4,'ashlar')
    for y in (88.6,94): lv.box(14.2,y-.3,S,15.0,y+.3,S+7.6,'ashlar',bev=.04,cls='lm')
    lv.ent('lever',20,82.5,W+.02,yaw=-90,id='sl1'); lv.ent('drip',14.6,81.5,S+7.2,r=1.0); lv.ent('drip',14.6,80,S+6,r=1.2)
    # central pool and north stage
    with lv.at(0,80,S): 
        lv.lathe([(5.4,0),(5.4,.18),(5.0,.2),(5.0,.62),(5.15,.64),(5.15,.8),(4.7,.8),(4.7,.3),(0,.3)],'ashlar','f3e8d2',seg=12,cls='lm',smooth=10); lv.lathe([(5.006,.22),(5.006,.6)],'azulejo',seg=12,cls='lm',smooth=10); lv.lathe([(4.7,.55),(0,.55)],'glaze','1c6a80',seg=12,cls='lm',gloss=1); lv.ccyl(5.15,0,.8,12)
        column(lv,3.6,.5); lv.ccyl(.6,0,4,8)
        with lv.at(0,0,3.6): lv.lathe([(.5,0),(1.5,.35),(1.6,.5),(1.45,.5),(.4,.2)],'ashlar',seg=16); lv.lathe([(.18,.2),(.2,.8),(.55,1.1),(.6,1.25),(0,1.25)],'glaze',COB,seg=14); lv.ent('fount',0,0,1.2)
    lv.poly(sbox(-5,90,5,96),S,S+.9,'ashlar','f3e8d2',bev=.04); 
    with lv.at(0,90-5*.36,S): stairs(lv,6,5,.18,.36)
    lv.ent('lever',0,93.6,S+.9,yaw=180,id='sl3'); basin_=[]
    with lv.at(0,0,S): basin(lv,-12,86.5,-7.5,88.6,'1c6a80'); basin(lv,7,71,11.5,73.4,'1c6a80')
    for x,y,rr in ((-7,70.5,1.7),(7.8,91.6,1.7),(-10.2,79.4,1.5)):
        with lv.at(x,y,S): 
            lv.lathe([(rr,0),(rr,.55),(rr+.08,.55),(rr+.08,.7),(rr-.3,.7),(rr-.3,.5),(0,.5)],'ashlar','f3e8d2',seg=8,smooth=10,cls='lm'); lv.ccyl(rr+.05,0,.65,8)
            with lv.at(0,0,.5): tree(lv,4.0,'olive' if rr<1.6 else 'lemon')
    for x,y,s,a in ((3.4,69,1.2,10),(4.5,69.4,.9,35),(3.8,68,.8,0),(-13,74,1.1,0),(8.8,79,1.2,20),(8.6,86.4,1,0),(-6,95,1,10),(-3.2,74.2,1.1,45),(12.6,69,1.1,5),(-13,90.2,1.0,12),(-21,78,1.0,5),(22,76.5,1.1,0),(22.4,88,1,20)):
        with lv.at(x,y,(W+.02 if abs(x)>16.5 else S),yaw=a),lv.opt(kind=2): crate(lv,s)
    for x,y in ((9.8,78.4),(-12.2,73.2),(11.4,94),(-5,86)):
        with lv.at(x,y,S),lv.opt(kind=2): barrel(lv)
    for x,y in ((-6,75),(6,75),(-6,86),(6.4,85.4),(11,66),(-14,67)):
        with lv.at(x,y,S): lamp(lv,3.3)
    with lv.at(9.6,75.8,S,yaw=170),lv.opt(kind=2): stall(lv,2.8,'fruit',RED)
    # ------------------------------------------------ aqueduct y 98..102
    A=98.0; op=[]; bays=7; bw=9.0; x0=-bays*bw/2
    with lv.at(x0,A,0):
        for i in range(bays): op.append(lv.arch((i+.5)*bw,5.6 if i!=3 else 3.2,(7.6 if i!=3 else 4.8)+S-0,0))
        op2=[lv.arch((i+.5)*bw/2,2.6,3.2,12.4) for i in range(bays*2)]
        lv.wall(bays*bw,17.5,4,'ashlar',tint='f3e2c0',opens=op+op2,bev=.05)
        for z in (10.6,16.4): lv.box(-.1,-.25,z,bays*bw+.1,4.25,z+.5,'ashlar','f3e8d2',bev=.04,col=False)
        for i in range(bays):
            if i!=3: lv.box((i+.5)*bw-2.85,1.2,0,(i+.5)*bw+2.85,2.0,8+S,'plasterold','e9d6b8',bev=0)
    with lv.at(0,A,S): lv.poly(lv.arch(0,4.2,5.4).difference(lv.arch(0,3.22,4.82)),0,.12,'azulejo',frame=UP,bev=.02,col=False,cls='vl')
    lv.floor((-1.6,96,1.6,109),S,'cobbles',th=.4); lv.box(-2.2,102,S,-1.6,109,S+4.4,'ashlar'); lv.box(1.6,102,S,2.2,109,S+4.4,'ashlar'); lv.box(-2.2,102,S+4.4,2.2,109,S+4.8,'ashlar'); lv.box(-2.2,108.6,S,2.2,109,S+4.4,'ashlar')
    lv.light(0,106,S+3.4,'ffa850',60)
    with lv.dynamic('aqdoor',0,99.4,S):
        for sd in (-1,1): lv.box(sd*.02,99.3,S,sd*1.58,99.5,S+4.7,'paintwood',TEAL,bev=.02,col=False,uvrot=True)
        for z in (.5,2.2,3.6): lv.box(-1.58,99.22,S+z,1.58,99.3,S+z+.18,'metal',IRON,bev=.01,col=False)
        lv.dyn['boxes'].append([-1.7,99.2,S,1.7,99.6,S+4.8])
    # ------------------------------------------------ backdrop
    skyline(lv,25,[(108,10),(120,18),(134,27),(150,38),(168,50)],[(-26,118,16,20,5),(24,130,24,24,6),(-6,146,32,22,5.5),(46,122,20,18,4.6),(0,196,50,52,15)],-85,85,0)
    skyline(lv,29,[(-50,0),(-34,2),(-16,4),(4,6),(24,7),(44,8),(66,10),(88,12)],[(50,0,6,18,4.5)],34,86,0,both=True); skyline(lv,30,[(-46,0),(-30,2),(-10,4),(10,6),(30,7),(52,8),(74,10)],[(-52,20,8,20,5),(-50,70,10,18,4.5)],-86,-33,0,both=True)
    skyline(lv,31,[(-62,-5),(-76,-11),(-92,-17),(-108,-22)],[(-20,-80,-12,16,4.2),(30,-70,-9,18,4.5)],-70,70,0,both=True)
    with lv.opt(nocol=True,lms=.12):
        lv.grid(lambda u,v:(-150+300*u,100+150*v,4+66*v**1.1+3*np.sin(u*20)*v),24,14,'earth','cfc09a')
        for sg in (-1,1): lv.grid(lambda u,v:(sg*(30+110*u),-120+240*v,np.minimum(-3+(v-.35)*18,8)-30*u**2-24*np.clip(.3-v,0,1)*2.6+2*np.sin(v*30+u*9)),16,30,'earth','cfc09a',flip=sg<0)
        lv.grid(lambda u,v:(-90+180*u,-48-75*v,-1-31*v+1.5*np.sin(u*30)*v),26,12,'earth','cfc09a',flip=True)
    # ------------------------------------------------ clip
    with lv.opt(kind=1):
        lv.cbox(-14.6,7.9,H,14.6,8.5,H+6); lv.cbox(-14.8,8,H,-14,27,H+6); lv.cbox(14,8,H,14.8,27,H+6)
        lv.cbox(17.9,26,Z,18.6,64,Z+9); lv.cbox(-16.6,26,Z,-15.9,64,Z+9); lv.cbox(-24.4,62,S+7,-14.5,64,S+16); lv.cbox(18,62,S+7,24.4,64,S+16)
        lv.cbox(-31,97.6,S+7,31,98,S+16); lv.cbox(-24.4,64,W+3,-23.9,100,W+12); lv.cbox(23.9,64,W+3,24.4,100,W+12)
        lv.cbox(9.9,-20.4,6,18.4,-19.8,14); lv.cbox(17.9,-20,6,18.4,8.4,14); lv.cbox(-14,-20.2,4.5,-13.6,8,12); lv.cbox(-14,-20.4,6,10,-19.8,14); lv.cbox(-14,7.4,6,14,8,14); lv.cbox(-4.4,-47,6,-3.9,-19,14); lv.cbox(3.9,-47,6,4.4,-19,14)
        lv.cbox(13.6,26.4,G,14.2,33,G+10); lv.cbox(7.4,26.4,G+4,8.4,33,G+10) if 0 else None
    # ------------------------------------------------ gameplay
    F=lambda t,x,y,z,g,yaw=180,**k: lv.ent('foe',x,y,z,yaw,t=t,g=g,**k)
    for t,x,y,z in (('footman',-5,-8,0),('footman',7.4,-10.5,0),('footman',-10.6,2,0),('footman',13,-3,2.42),('carver',1,4.5,0),('carver',-15.6,3,0),('tureen',-2,6,0),('tureen',5,3.6,0)): F(t,x,y,z,'yard')
    for t,x,y,z in (('footman',0,11,0),('footman',-1,18,0),('footman',9.6,18.6,0),('tureen',-6,20,0),('tureen',2,20,0),('tureen',7,20,0),('carver',-11.5,10.6,0),('footman',-3,24,G)): F(t,x,y,z,'loft')
    for t,x,y,z in (('seraph',-6,40,ZB),('seraph',4,48,Z),('footman',10,41,Z),('footman',-8,43.4,ZB),('carver',-6,47.6,ZB)): F(t,x,y,z,'roof1')
    for t,x,y,z in (('footman',-6,60,Z),('footman',-4,56.2,Z),('seraph',10,56,ZD),('seraph',-8,58,Z),('carver',10,52.6,ZD),('tureen',-1,58.6,Z),('tureen',8,57,ZD)): F(t,x,y,z,'roof2')
    for t,x,y,z in (('footman',-3,85.5,S),('footman',8,82,S),('footman',-9,83,S),('carver',4,88,S),('carver',-4,68.6,S),('tureen',2,87,S),('tureen',-2,88,S)): F(t,x,y,z,'sq0')
    for t,x,y,z in (('warden',9,76.8,S),('footman',2,72.5,S),('tureen',10,90,S),('tureen',11.4,91,S),('tureen',10.4,89,S)): F(t,x,y,z,'sl1')
    for t,x,y,z in (('seraph',-10,84,S+3),('seraph',-6,80,S+3),('carver',-8,75,S),('carver',-12.8,85,S),('footman',-12.8,70,S)): F(t,x,y,z,'sl2')
    for t,x,y,z in (('warden',0,86.4,S),('footman',-20,80,W+.02),('footman',20,79,W+.02),('carver',10.6,84,S),('tureen',-6,72.5,S),('tureen',6,72.5,S)): F(t,x,y,z,'sl3')
    P=lambda t,x,y,z,**k: lv.ent('pick',x,y,z,t=t,**k)
    P('bellows',2.0,23.4,G); P('health',-3.2,-41,0); P('ammo',3.1,-31,0); P('ammo',-16.8,-10.5,0); P('health',-16.8,5,0); P('ammo',16.6,-9,2.42); P('health',16.8,4.6,2.42); P('coat',13,-12.4,2.42)
    P('ammo',12.4,9.8,0); P('health',-12.8,11,0); P('ammo',-7,24.8,G); P('health',5,35.2+1.4,Z); P('ammo',16.8,37,Z); P('ammo',-14,37.8,ZB); P('health',-3.4,49,ZB); P('ammo',-13.6,55.2,Z); P('ammo',16.8,53.2,ZD); P('health',15.4,50.8,ZD); P('coat',.8,62.6,Z)
    P('health',-16,69,S); P('ammo',16,68,S); P('ammo',-22.4,93.4,W+.02); P('health',22.4,90,W+.02); P('ammo',6,95.4,S); P('health',-11.4,95.4,S); P('coat',-22.6,81.5,W+.02); P('ammo',-1,71.6,S); P('ammo',22.6,78.5,W+.02)
    P('leaf',-17.2,-18.6,0); P('leaf',-15,62.8,Z); P('leaf',22.6,75.2,W+.02)
    for x,y,z in ((-3.3,-29.6,0),(3.3,-41.6,0),(-17.2,-5,0),(16.9,-1.4,2.42),(13.2,24.6,0),(13.2,20,0),(-13.2,22.8,G),(6,25.3,G),(16.8,33.8,Z),(2.2,45.2,Z),(-3,34.6,ZB),(-15.2,52-2.6,ZB),(-15,54.4,Z),(17,61.4,ZD),(6.3,50.4,ZD),(-14.6,72,S),(14,72.4,S),(4,96.6,S),(-23,88,W+.02),(23,80.6,W+.02),(-23,77,W+.02)): lv.ent('vase',x,y,z,yaw=float(r.random()*360))
    for x,y,z in ((0,-32,2),(0,-6,2.2),(0,14,3),(3,23,G+1.6),(8,39,Z+2),(-7,44,ZB+2),(8,56,ZD+2),(0,74,S+2.5),(0,92,S+3)): lv.ent('env',x,y,z)
    lv.ent('town',12,24,3.4,id='t2a',r=10); lv.ent('town',-20,72,S+2,id='t2b',r=15); lv.ent('town',18,88,S+2,id='t2c',r=14)
    lv.zone('zyard',-18,-19,-1,18,-8,8); lv.zone('zroof',1.5,33,Z-1,18,40,Z+6); lv.zone('zsq',-24,64.5,S-1,24,76,S+3.6); lv.zone('zexit',-1.6,100.6,S-1,1.6,108,S+4)
    lv.ent('cp',10.5,34.4,Z,id='roof'); lv.ent('cp',0,66.4,S,id='square')
    return lv
if __name__=='__main__':
    lv=build(); print(len(lv.parts),'parts',sum(len(p['p']) for p in lv.parts),'tris col',sum(len(c) for c in lv.col))
    import bake; q='-q' in sys.argv; bake.run(lv,res=1024 if q else 2048,spp=16 if q else 48)
