import sys; sys.path.insert(0,'tools')
from props import *
from level2 import vat, ramp
YZ=np.array([[0,0,1],[1,0,0],[0,1,0.]])  # local (a,b,c)->(c,a,b): polygon in (y,z), thickness along x
BR='f4e8d2'; ST='e8dcc0'
def vaults(lv,x0,x1,nx,y0,y1,ny,zs,rise,holes=(),col_r=.42,floor=0,skipcol=(),mat='plaster',tint=BR,colmat='ashlar'):
    """columns on a grid, arches both ways, barrel bays; holes: open bays (i,j) with a shaft to the sky"""
    bw=(x1-x0)/nx; bl=(y1-y0)/ny; zt=zs+rise+.35
    for i in range(nx+1):
        ops=[lv.arch(y0+(j+.5)*bl,bl-.8,min(rise,(bl-.8)/2)+.02+.0,zs) for j in range(ny)]
        P=Polygon([(y0,zs),(y1,zs),(y1,zt),(y0,zt)]).difference(unary_union(ops)); w=.8 if 0<i<nx else .5; x=x0+i*bw+(0 if 0<i<nx else (.25 if i==0 else -.25))
        lv.poly(P,x-w/2,x+w/2,mat,tint,frame=YZ,bev=.02,col=False)
    for j in range(ny+1):
        ops=[lv.arch(x0+(i+.5)*bw,bw-.8,min(rise,(bw-.8)/2)+.02,zs) for i in range(nx)]
        P=Polygon([(x0,zs),(x1,zs),(x1,zt),(x0,zt)]).difference(unary_union(ops)); w=.7 if 0<j<ny else .5; y=y0+j*bl+(0 if 0<j<ny else (.25 if j==0 else -.25))
        lv.poly(P,-y-w/2,-y+w/2,mat,tint,frame=UP,bev=.02,col=False)
    for i in range(nx):
        for j in range(ny):
            a=x0+i*bw+.38; b=a+bw-.76; c=y0+j*bl+.33; d=c+bl-.66; h=min(rise,(bw-.8)/2)*.98
            if (i,j) in holes:
                cx,cy=(a+b)/2,(c+d)/2; q=min(b-a,d-c)*.33
                lv.poly(sbox(a-.1,c-.1,b+.1,d+.1).difference(sbox(cx-q,cy-q,cx+q,cy+q)),zt-.25,zt,mat,tint,bev=.02,col=False,back=('plasterold','d9c9a8'))
                for u,v,s,t in ((cx-q-.3,cy-q-.3,cx+q+.3,cy-q),(cx-q-.3,cy+q,cx+q+.3,cy+q+.3),(cx-q-.3,cy-q,cx-q,cy+q),(cx+q,cy-q,cx+q+.3,cy+q)): lv.box(u,v,zt,s,t,zt+2.2,'ashlar',ST,bev=.03,col=False,cls='lm')
                for k in range(4):
                    e=-q+(k+.5)*q/2; lv.box(cx+e-.03,cy-q,zt+1.2,cx+e+.03,cy+q,zt+1.26,'metal',IRON,col=False,cls='vl',bev=0)
                lv.ent('beam',cx,cy,zt+2,r=q*.95); lv.light(cx,cy,zt-.3,'cfe6ff',220,r=1.0)
            else:
                lv.grid(lambda u,v:((a+b)/2-np.cos(u*pi)*(b-a)/2,c+(d-c)*v,zs+.05+h*np.sin(u*pi)),10,max(1,int((d-c)/2)),mat,tint,flip=False)
    cap=sbox(x0-.6,y0-.6,x1+.6,y1+.6)
    for (i,j) in holes:
        cx=x0+(i+.5)*bw; cy=y0+(j+.5)*bl; q=(min(bw-.76,bl-.66))*.33+.02; cap=cap.difference(sbox(cx-q,cy-q,cx+q,cy+q))
    lv.poly(cap,zt+.02,zt+.5,'plain','c8bca6',bev=0,col=False); lv.cbox(x0-.6,y0-.6,zt,x1+.6,y1+.6,zt+.6)
    for i in range(1,nx):
        for j in range(1,ny):
            if (i,j) in skipcol: continue
            x=x0+i*bw; y=y0+j*bl
            with lv.at(x,y,floor): 
                g=zs-floor; lv.box(-.62,-.62,0,.62,.62,.35,'ashlar',ST,bev=.05,col=False); lv.lathe([(.56,.35),(.58,.45),(col_r+.02,.6),(col_r,.7),(col_r*.93,g-.75),(col_r*1.05,g-.7),(.6,g-.28),(.62,g-.26)],'ashlar',ST,seg=18,cls='lm'); lv.box(-.68,-.68,g-.27,.68,.68,g+.02,'ashlar',ST,bev=.03,col=False); lv.ccyl(col_r+.12,0,g,10)
    # half columns on the walls
    for i in range(nx+1):
        for j in range(ny+1):
            if 0<i<nx and 0<j<ny or (i,j) in skipcol: continue
            x=min(max(x0+i*bw,x0+.25),x1-.25); y=min(max(y0+j*bl,y0+.25),y1-.25); lv.box(x-.3,y-.3,floor,x+.3,y+.3,zs+.02,'ashlar',ST,bev=.03)
def pool(lv,P,z,depth=3.2,mat='ashlar',tint='b8c0ae'):
    """kerb and wet sides round a hole in the floor"""
    x0,y0,x1,y1=P.bounds; e=np.array(P.exterior.coords)
    for a,b in zip(e[:-1],e[1:]): 
        lv.quad((a[0],a[1],z-depth),(a[0],a[1],z),(b[0],b[1],z),(b[0],b[1],z-depth),mat,tint)
        lv.quad((b[0],b[1],z-depth),(b[0],b[1],z),(a[0],a[1],z),(a[0],a[1],z-depth),mat,tint)
    lv.quad((x0,y0,z-depth),(x1,y0,z-depth),(x1,y1,z-depth),(x0,y1,z-depth),mat,'8aa09a')
    r=lv.r
def poolglow(lv,P,z):
    """light coming back up off the water"""
    x0,y0,x1,y1=P.bounds
    for y in np.arange(y0+1.5,y1,4.5): lv.light((x0+x1)/2,y,z-.35,'5cd0d8',70,r=.6)
def kerb(lv,P,z,w=.32,h=.16):
    lv.poly(P.buffer(w,join_style=2).difference(P),z-.02,z+h,'ashlar',ST,bev=.03,col=False)
def oculus(lv): pass
def grate(lv,id,x,y,z,w,h):
    with lv.dynamic(id,x,y,z):
        n=int(w/.42)
        for i in range(n+1): a=x-w/2+i*w/n; lv.box(a-.04,y-.05,z,a+.04,y+.05,z+h,'metal',IRON,bev=.01,col=False)
        for k in (.2,1.2,2.2,3.0): lv.box(x-w/2-.05,y-.07,z+k,x+w/2+.05,y+.07,z+k+.1,'metal',IRON,bev=.01,col=False)
        lv.dyn['boxes'].append([x-w/2-.1,y-.12,z,x+w/2+.1,y+.12,z+h])
def lampost(lv,x,y,z,pw=60):
    with lv.at(x,y,z): 
        lv.lathe([(.22,0),(.22,.08),(.06,.16),(.05,1.5),(.1,1.55)],'metal',IRON,seg=8)
        with lv.at(0,0,0),lv.opt(nocol=True): lantern(lv,1.55)
        lv.ccyl(.12,0,2)
    lv.light(x,y,z+1.95,'ffc27a',pw*2.2)
def build():
    lv=LV('l3',33); r=lv.r; Z=1.2
    lv.meta=dict(sun=(.30,-.22,.93),sunK=16,sunC='fff0d0',skyK=1.2,sky=[(-1,'8fb0c0'),(0,'c6dce6'),(.3,'a6cce8'),(1,'5a9ad8')],bounds=(-22,-45,-1.4,22,146,13),title='The Cool Dark',water=0.0,pool=True,deep=[.004,.040,.046],shal=[.02,.15,.15],verb='cistern',shafts=0,amb=(.085,.118,.130),lumRef=.44,adapt=3.0,expo=.80,beamK=.016,fog=dict(c='3f7278',k=.16,s=.05,d=.011,h=.05,y=0,m=.55),envK=1.3,cell=None)
    del lv.meta['cell']
    # ------------------------------------------------ entrance passage and stairs
    top=8.0; ys=-21.0; n=40; run=.36; y1=ys-n*run
    lv.floor((-2.4,-44.5,2.4,y1),top,'cobbles',th=.4)
    for x0,x1 in ((-3,-2.4),(2.4,3)): lv.poly(Polygon([(-44.5,top-.5),(y1,top-.5),(ys,Z-.5),(ys,top+4.2-6.0),(ys,top+4.4),(-44.5,top+4.4)]),x0,x1,'plaster',BR,frame=YZ,bev=.02)
    lv.box(-3,-45,top,3,-44.5,top+4.4,'ashlar',ST)
    with lv.at(0,-44.5,top,yaw=180): door(lv,0,0,1.8,2.9,TEAL,depth=-.05)
    with lv.at(0,ys,Z,yaw=180): stairs(lv,4.8,n,(top-Z)/n,run,base=0)
    lv.grid(lambda u,v:(-np.cos(u*pi)*2.4,-44.5+(ys+44.5)*v,top+2.6+1.7*np.sin(u*pi)),10,12,'plaster',BR); lv.cbox(-3,-45,top+4.3,3,ys,top+4.8); lv.box(-3,-45,top+4.4,3,ys,top+4.7,'plain','c8bca6',col=False,skip='b')
    lv.box(-3,ys-.6,Z+6.9,3,ys,top+4.4,'plaster',BR) if 0 else None
    for y,z in ((-40,top),(-33,6.6+.6),(-26,3.6+.7)):
        for x,a in ((-2.38,90),(2.38,-90)):
            with lv.at(x,y,z,yaw=a): walllamp(lv,2.2,power=65)
    for x,y in ((-1.9,-43.6),(1.9,-42.4)):
        with lv.at(x,y,top): amphora(lv,1.1)
    lv.ent('start',0,-42.5,top,yaw=0)
    # ------------------------------------------------ great hall  x -18..18, y -21..19
    X0,X1,Y0,Y1=-18,18,-21,19; zs=5.4; rise=3.0
    pools=[sbox(-16.6,-15,-3.4,-8),sbox(4,-13.5,16.6,-9),sbox(-16.6,-3,-9.5,8),sbox(8.8,-4,16.6,3),sbox(-4.4,1.5,4.4,8.5),sbox(5.5,9.5,16.6,14.5)]
    fl=sbox(X0,Y0,X1,Y1).difference(unary_union(pools)); lv.floor(fl,Z,'paving','dcd6c2',th=.5)
    for p in pools: pool(lv,p,Z); kerb(lv,p,Z); poolglow(lv,p,Z)
    for (a,b,c,d) in ((X0-.5,Y0-.5,X0,Y1+.5),(X1,Y0-.5,X1+.5,Y1+.5)): lv.box(a,b,-2,c,d,zs+rise+.6,'plaster',BR)
    for a,b,y in ((X0,-2.4,Y0-.5),(2.4,X1,Y0-.5)): lv.box(a,y,-2,b,y+.5,zs+rise+.6,'plaster',BR)
    with lv.at(-18,Y1,0): lv.wall(36,zs+rise+.6,.6,'plaster',BR,opens=[lv.arch(18,3.4,4.2,Z)],z=0)
    lv.box(-2.5,Y0-.5,Z+6.2,2.5,Y0,zs+rise+.6,'plaster',BR)
    for a in (X0,X1-.03): lv.box(a,Y0,Z,a+.03,Y1,Z+1.3,'azulejo','cfe0e0',bev=0,col=False,skip='b')
    vaults(lv,X0,X1,6,Y0,Y1,6,zs,rise,holes=((1,1),(4,4),(1,4),(4,1)),floor=Z,skipcol=((3,0),(3,6),(3,4),(3,3)))
    # islands and cover
    for x,y,L,a in ((0,-13,3,0),(-6,-5,3,90),(6.6,-6.2,2.6,0),(0,11.6,3.4,0),(-7.4,11,3,90),(6.4,5,3,90),(-12,-17.8,3,0),(12,-17,2.6,90)):
        with lv.at(x,y,Z,yaw=a): lv.box(-L/2,-.35,0,L/2,.35,1.05,'ashlar',ST,bev=.05,skip='b',cls='lm'); lv.box(-L/2-.06,-.41,1.05,L/2+.06,.41,1.17,'ashlar',ST,bev=.03,cls='lm')
    for x,y,s,a in ((-15,-18.8,1.1,10),(-14,-19.3,.8,30),(15.6,-19,1.1,0),(2.6,-7,1,20),(-2.2,-1.4,.9,40),(16.6,6,1,8),(-16.8,11,1.1,0),(-15.6,11.6,.9,33),(9,17,1,0),(-3.2,16.6,1,15)):
        with lv.at(x,y,Z,yaw=a),lv.opt(kind=2): crate(lv,s)
    for x,y in ((-7.2,-18.5),(15.2,16.8),(-12,16.6),(7.5,-2)):
        with lv.at(x,y,Z),lv.opt(kind=2): barrel(lv)
    for x,y,p in ((-3,-19,70),(3,-19,70),(-6.4,0,60),(6.4,-.6,60),(-2.6,17,70),(2.6,17,70),(-13,14,50),(13.4,6.4,50),(-1,-6.6,45)): lampost(lv,x,y,Z,p)
    # sunken boat and broken statue heads for character
    with lv.at(-12.6,-11.6,-.25,yaw=20): boat(lv,4.4,TEAL)
    with lv.at(12.6,-.4,-.3,yaw=100): boat(lv,4.2,OCH)
    # ------------------------------------------------ passage to the gallery
    lv.box(-2.4,19.6,Z-.5,2.4,26,Z,'ashlar',ST) ; 
    for a,b in ((-3,-2.4),(2.4,3)): lv.box(a,19.6,Z-.5,b,37,9.6,'plaster',BR)
    with lv.at(0,25.6,Z): stairs(lv,4.8,24,4/24,.34,base=0)
    G=Z+4; lv.box(-2.4,33.7,Z,2.4,37,G,'ashlar',ST); lv.grid(lambda u,v:(-np.cos(u*pi)*2.4,19.6+17.4*v,7.2+1.6*np.sin(u*pi)),10,8,'plaster',BR); lv.cbox(-3,19.6,8.9,3,37,9.4); lv.box(-3,19.6,8.9,3,37,9.3,'plain','c8bca6',col=False,skip='b')
    for y,z in ((22,Z),(29,2.9),(35,G)):
        with lv.at(-2.38,y,z,yaw=90): walllamp(lv,2.3,power=90)
    grate(lv,'c1',0,19.35,Z,3.5,4.3)
    # ------------------------------------------------ nave x -13..13, y 37..93 ; gallery z G at the south end
    NX0,NX1,NY0,NY1=-13,13,37,93; nz=8.2; nr=3.4
    np_=[sbox(-7.6,44,-2.6,53),sbox(2.6,44,7.6,53),sbox(-7.6,56,-2.6,66),sbox(2.6,56,7.6,66),sbox(-7.6,69,-2.6,79),sbox(2.6,69,7.6,79)]
    lv.floor(sbox(NX0,NY0,NX1,NY1).difference(unary_union(np_)),Z,'paving','dcd6c2',th=.5)
    for p in np_: pool(lv,p,Z); kerb(lv,p,Z); poolglow(lv,p,Z)
    for a,b in ((NX0-.5,NX0),(NX1,NX1+.5)): lv.box(a,NY0-.5,-2,b,NY1+.5,nz+nr+.6,'plaster',BR)
    for a in (NX0,NX1-.03): lv.box(a,NY0,Z,a+.03,NY1,Z+1.6,'azulejo','cfe0e0',bev=0,col=False,skip='b')
    with lv.at(NX0,NY0-.02,0): lv.wall(NX1-NX0,nz+nr+.6,.5,'plaster',BR,opens=[lv.arch(13,4.4,3.4,G)],z=0)
    lv.box(-2.4,36.9,0,2.4,37.02,G,'ashlar',ST,col=False)
    with lv.at(NX0,NY1,0): lv.wall(NX1-NX0,nz+nr+.6,.6,'plaster',BR,opens=[lv.arch(13,4.0,4.4,Z)],z=0)
    vaults(lv,NX0,NX1,4,NY0,NY1,8,nz,nr,holes=((1,1),(2,3),(1,5),(2,6),(1,3),(2,1)),floor=Z,skipcol=tuple((2,j) for j in range(9))+((1,0),(3,0)))
    # gallery platform with two stairs
    lv.poly(sbox(-8.6,37,8.6,41.4),G-.4,G,'ashlar',ST,bev=.04); lv.floor((-8.6,37,8.6,41.4),G+.015,'terracotta',th=.02)
    for x in (-7.8,-2.6,2.6,7.8): lv.box(x-.35,40.5,Z,x+.35,41.2,G-.4,'ashlar',ST,bev=.04)
    with lv.at(-8.5,41.2,G): baluster_rail(lv,17)
    for sx in (-1,1):
        with lv.at(sx*(8.6+24*.34) if 0 else sx*10.8,41.4 if 0 else 39.2+24*.34,Z,yaw=180): stairs(lv,3.6,24,4/24,.34,base=0)
        lv.box(sx*8.6,37,Z,sx*12.9,39.2,G,'ashlar',ST); lv.floor((min(sx*8.6,sx*12.9),37,max(sx*8.6,sx*12.9),39.2),G+.015,'terracotta',th=.02)
        with lv.at(sx*8.75,41.35,G,yaw=0): pass
    # nave dressing: statues of servants on plinths, benches, cover
    for x,y,L,a in ((0,48.5,3,0),(-10.2,55,2.4,0),(10.2,55,2.4,0),(0,60,3,0),(-10.2,67.4,2.4,0),(10.2,67.4,2.4,0),(0,73,3,0),(-5,82.6,3.2,0),(5,82.6,3.2,0),(0,87,3,0),(-10.2,47,2.4,0),(10.2,47,2.4,0),(-10.2,77,2.4,0),(10.2,77,2.4,0)):
        with lv.at(x,y,Z,yaw=a): lv.box(-L/2,-.35,0,L/2,.35,1.05,'ashlar',ST,bev=.05,skip='b',cls='lm'); lv.box(-L/2-.06,-.41,1.05,L/2+.06,.41,1.17,'ashlar',ST,bev=.03,cls='lm')
    for x,y,s,a in ((-11.8,60,1.1,0),(11.6,62,1.1,12),(-9,84,1,20),(9.4,86,1.1,0),(10.3,86.6,.8,30),(-11.8,91,1,0),(1.6,54.4,.9,10),(-1.4,67.6,.9,35)):
        with lv.at(x,y,Z,yaw=a),lv.opt(kind=2): crate(lv,s)
    for y in (43,54.5,67.5,80.5,90): 
        for sx in (-1,1): lampost(lv,sx*(8.6 if y<90 else 3.4),y,Z,55)
    # ------------------------------------------------ passage to the pump hall
    lv.box(-2.4,93.6,Z-.5,2.4,99,Z,'ashlar',ST)
    for a,b in ((-3,-2.4),(2.4,3)): lv.box(a,93.6,Z-.5,b,99,6.4,'plaster',BR)
    lv.grid(lambda u,v:(-np.cos(u*pi)*2.4,93.6+5.4*v,4.6+1.4*np.sin(u*pi)),10,3,'plaster',BR); lv.cbox(-3,93.6,6.05,3,99,6.5); lv.box(-3,93.6,6.05,3,99,6.4,'plain','c8bca6',col=False,skip='b')
    grate(lv,'c2',0,93.35,Z,4.1,4.5)
    with lv.at(-2.38,96.5,Z,yaw=90): walllamp(lv,2.3,power=90)
    # ------------------------------------------------ pump hall x -20..20, y 99..135 ; lower z 1.0, gantry z 4.6, landing z 2.9
    PX0,PX1,PY0,PY1=-20,20,99,135; P=1.0; D=4.6; LZ=2.9; pz=9.0
    pp=[sbox(-17,103,-9,111),sbox(9,103,17,111),sbox(-17,117,-9,127),sbox(9,117,17,127)]
    lv.floor(sbox(PX0,PY0,PX1,PY1).difference(unary_union(pp)),P,'paving','d2cfc0',th=.5)
    for p in pp: pool(lv,p,P); kerb(lv,p,P); poolglow(lv,p,P)
    for a,b in ((PX0-.5,PX0),(PX1,PX1+.5)): lv.box(a,PY0-.5,-2,b,PY1+.5,pz+4,'plaster',BR)
    with lv.at(PX0,PY0-.02,0): lv.wall(40,pz+4,.5,'plaster',BR,opens=[lv.arch(20,4.4,4.0,Z)],z=0)
    lv.box(-2.2,98.9,0,2.2,99.4,Z,'ashlar',ST)
    with lv.at(PX0,PY1,0): lv.wall(40,pz+4,.6,'plaster',BR,opens=[lv.arch(20,4.6,4.6,LZ)]+[lv.arch(x,3,5,D+.6) for x in (6,34)],z=0)
    for x in (-14,14): lv.box(x-2,PY1+.6,D,x+2,PY1+3,D+6,'plaster',BR) if 0 else None
    # roof: iron trusses with long skylights
    for x0 in (-13,3):
        pass
    sk=[sbox(-12,104,-5,130),sbox(5,104,12,130)]
    lv.poly(sbox(PX0-.5,PY0-.5,PX1+.5,PY1+.6).difference(unary_union(sk)),pz+3.6,pz+4,'plasterold','cbbd9f',bev=.02,col=False,back=('plaster',BR)); lv.cbox(PX0,PY0,pz+3.7,PX1,PY1,pz+4.3)
    for s in sk:
        a,b,c,d=s.bounds
        for y in np.arange(b,d+.1,2.6): lv.box(a,y-.05,pz+3.7,c,y+.05,pz+3.9,'metal',IRON,col=False,cls='vl',bev=0)
        for x in np.arange(a,c+.1,1.75): lv.box(x-.04,b,pz+3.72,x+.04,d,pz+3.86,'metal',IRON,col=False,cls='vl',bev=0)
        for y in (110,124): lv.ent('beam',(a+c)/2,y,pz+3.7,r=2.4)
    for y in range(103,134,6):
        lv.box(PX0,y-.12,pz+2.6,PX1,y+.12,pz+2.9,'metal',IRON,col=False,cls='vl',bev=0); lv.box(PX0,y-.1,pz+3.35,PX1,y+.1,pz+3.55,'metal',IRON,col=False,cls='vl',bev=0)
        for k in range(20): x=PX0+k*2; lv.tube([(x,y,pz+2.8),(x+1,y,pz+3.4),(x+2,y,pz+2.8)],.05,'metal',IRON,seg=4)
    # gantry ring z D: along west, east and north walls, with stairs from the lower floor near the south
    for a,b in ((PX0,-17.2),(17.2,PX1)): lv.poly(sbox(a,103,b,PY1),D-.16,D,'metal','5a6068',bev=.02,cls='lm',back=('metal',IRON))
    lv.poly(sbox(-17.2,131,-4,PY1),D-.16,D,'metal','5a6068',bev=.02,cls='lm',back=('metal',IRON)); lv.poly(sbox(4,131,17.2,PY1),D-.16,D,'metal','5a6068',bev=.02,cls='lm',back=('metal',IRON))
    # cross gantry over the middle
    lv.poly(sbox(-17.2,112.4,-3.6,115.6),D-.16,D,'metal','5a6068',bev=.02,cls='lm',back=('metal',IRON)); lv.poly(sbox(3.6,112.4,17.2,115.6),D-.16,D,'metal','5a6068',bev=.02,cls='lm',back=('metal',IRON))
    for sx in (-1,1):
        with lv.at(sx*18.55,103-20*.33 if 0 else 99.4+.0,P): pass
        x=sx*18.6
        with lv.at(sx*12.6,100.9,P,yaw=-90 if sx>0 else 90): stairs(lv,2.4,20,(D-P)/20,.23,mat='metal',tint='7a828a',side='metal')
        lv.poly(sbox(min(sx*17.1,sx*20),99,max(sx*17.1,sx*20),103.1),D-.16,D,'metal','5a6068',bev=.02,cls='lm',back=('metal',IRON))
        # rails
        lv_y0=104.4
        with lv.at(sx*17.25,103.2,D,yaw=90): ironrail(lv,9.1)
        with lv.at(sx*17.25,115.7,D,yaw=90): ironrail(lv,15.3)
        for y in (112.45,115.55):
            with lv.at(min(sx*3.7,sx*17.2),y,D): ironrail(lv,13.4)
        with lv.at(min(sx*7.4,sx*17.2),131.05,D): ironrail(lv,9.8)
        for y in (106,112.6,115.4,121,127,131.3):
            with lv.at(sx*17.3,y,P): lv.cyl(0,0,0,D-P-.16,.1,'metal',IRON,seg=8)
        # stair from gantry down to the landing
        with lv.at(sx*3.4,131.0+2.0,LZ,yaw=-90 if sx>0 else 90): stairs(lv,3.0,10,(D-LZ)/10,.12 if 0 else .3,mat='metal',tint='7a828a',side='metal')
    # landing z LZ at the north, with stairs from the lower floor
    lv.box(-3.6,129,P-.4,3.6,PY1,LZ,'ashlar',ST,bev=.04); 
    with lv.at(0,129-12*.32,P): stairs(lv,5,12,(LZ-P)/12,.32,cheek=.3)
    lv.box(-2.3,PY1,LZ-.6,2.3,PY1+1,LZ,'ashlar',ST)
    # pump engine in the middle
    with lv.at(0,114,P):
        lv.box(-3.2,-2.6,0,3.2,2.6,.5,'ashlar',ST,bev=.06)
        for sx in (-1,1):
            with lv.at(sx*1.9,0,.5):
                lv.lathe([(1.0,0),(1.0,.2),(.85,.25),(.85,2.9),(1.0,2.95),(1.0,3.15),(.5,3.4),(.18,3.45),(.18,4.6),(0,4.6)],'metal',COPPER,seg=20,cls='vl')
                for z in (.7,1.5,2.3): lv.lathe([(.86,z),(.92,z),(.92,z+.12),(.86,z+.12)],'metal',BRASS,seg=20)
                lv.ccyl(1.0,0,3.4,10)
        lv.box(-2.4,-.14,5.0,2.4,.14,5.35,'metal','56606a',bev=.03,cls='vl'); lv.box(-.35,-.35,.5,.35,.35,5.0,'metal','56606a',bev=.04,cls='vl')
        pipe(lv,[(1.9,.9,1.2),(1.9,5,1.2),(1.9,5,-1.4)],.24); pipe(lv,[(-1.9,.9,1.2),(-1.9,5,1.2),(-1.9,5,-1.4)],.24); pipe(lv,[(-2.7,0,2.8),(-7,0,2.8),(-7,0,8),(-7,20.9,8)],.2); pipe(lv,[(2.7,0,2.8),(7,0,2.8),(7,0,8),(7,20.9,8)],.2)
    lv.ent('lever',0,110.9,P,yaw=0,id='pump')
    with lv.dynamic('fly',3.9,114,P+2.6,spin=1.6):
        with lv.at(3.9,114,P+2.6):
            for i in range(24):
                with lv.at(0,0,0,R=rotx(i*pi/12)): lv.box(-.11,-.29,1.75,.11,.29,2.05,'metal','6a3a30',col=False,cls='vl',bev=0)
            for i in range(6):
                with lv.at(0,0,0,R=rotx(i*pi/3)): lv.box(-.06,-.08,.1,.06,.08,1.8,'metal','6a3a30',col=False,cls='vl',bev=0)
    lv.cbox(3.6,111.8,P,4.2,116.2,P+4.8)
    # cover on the lower floor and lamps
    for x,y,L,a in ((-5,105.5,3,0),(5,105.5,3,0),(-6.4,120,3,90),(6.4,120,3,90),(0,121.6,3,0)):
        with lv.at(x,y,P,yaw=a): lv.box(-L/2,-.35,0,L/2,.35,1.05,'ashlar',ST,bev=.05,skip='b',cls='lm'); lv.box(-L/2-.06,-.41,1.05,L/2+.06,.41,1.17,'ashlar',ST,bev=.03,cls='lm')
    for x,y,s,a,z in ((-18.8,109,1.0,0,D),(18.8,119,1.0,10,D),(-10,114,.9,0,D),(10.4,114.2,.9,20,D),(-12,133.4,1,5,D),(12.6,133.8,1,0,D),(-7.6,100.6,1.1,0,P),(7.8,129.6,1.1,10,P),(-7.2,130,1.0,30,P)):
        with lv.at(x,y,z,yaw=a),lv.opt(kind=2): crate(lv,s)
    for x,y in ((-7.4,108),(7.4,108),(-7.4,125.5),(7.4,125.5),(-3.6,100.4),(3.6,100.4)): lampost(lv,x,y,P,70)
    for x,a in ((PX0+.03,90),(PX1-.03,-90)):
        for y in (108,122):
            with lv.at(x,y,D,yaw=a): walllamp(lv,2.4,power=150)
    grate(lv,'c3',0,PY1+.3,LZ,4.6,4.7)
    # lift shaft
    for a,b in ((-3.2,-2.7),(2.7,3.2)): lv.box(a,PY1+.6,-1,b,144.5,12,'plaster',BR)
    lv.box(-3.2,144,-1,3.2,144.5,12,'plaster',BR)
    with lv.dynamic('lift',0,140,-2.4+LZ):
        lv.box(-2.6,PY1+1.0,LZ-2.6,2.6,143.9,LZ-2.4,'wood','cdbda0',bev=.02,col=False,uvrot=True)
        for x in (-2.4,2.4): lv.box(x-.08,PY1+1.2,LZ-2.9,x+.08,143.7,LZ-2.6,'wood','9a8468',col=False)
        for x in (-2.45,2.45):
            for y in (PY1+1.3,143.6): lv.box(x-.05,y-.05,LZ-2.4,x+.05,y+.05,LZ+.2,'metal',IRON,col=False)
        for x in (-1.6,1.6): lv.box(x-.5,PY1+1.1,LZ-3.2,x+.5,143.8,LZ-2.62,'wood','8f7454',col=False)
    lv.cbox(-2.7,PY1+.9,LZ-.3,2.7,144,LZ)
    lv.light(0,140,6.5,'ffd9a0',90)
    # ------------------------------------------------ gameplay
    F=lambda t,x,y,z,g,yaw=180,**k: lv.ent('foe',x,y,z,yaw,t=t,g=g,**k)
    for t,x,y in (('footman',-1,-4,),('footman',6.6,0),('carver',-7,-6),('lamplighter',0,16.2)): F(t,x,y,Z,'hall1')
    for t,x,y in (('footman',-6,6),('footman',7,7.4),('carver',14.6,-15.4),('carver',-14,-19.2),('tureen',-1,13),('tureen',1,13),('seraph',0,5)): F(t,x,y,Z,'hall2')
    for t,x,y in (('footman',0,68),('footman',-9,63),('footman',9,63),('lamplighter',0,81),('lamplighter',9.4,74)): F(t,x,y,Z,'gal')
    for t,x,y in (('matron',0,84),('footman',-5,81),('footman',5,81),('footman',0,76),('carver',-9.6,80)): F(t,x,y,Z,'nave1')
    for t,x,y in (('warden',0,89),('lamplighter',-9.4,89),('seraph',0,78),('seraph',4,82),('tureen',-3,86),('tureen',3,86)): F(t,x,y,Z,'nave2')
    for t,x,y,z in (('footman',-5,128,P),('footman',5,128,P),('carver',-14,115,P),('carver',14,115,P),('tureen',0,119,P),('tureen',-2,119,P),('footman',-18.6,124,D)): F(t,x,y,z,'pump1')
    for t,x,y,z in (('seraph',0,122,P+2),('seraph',-8,120,P+3),('footman',18.6,126,D),('footman',-10,133,D),('carver',10,133,D),('lamplighter',-18.6,132,D)): F(t,x,y,z,'pump2')
    for t,x,y,z in (('warden',-18.6,128,D),('footman',18.6,110,D),('matron',14,133,D),('tureen',-12,133,D),('tureen',-13,133,D),('carver',18.6,130,D)): F(t,x,y,z,'pump3')
    K=lambda t,x,y,z,**k: lv.ent('pick',x,y,z,t=t,**k)
    K('longpin',0,39.6,G); K('ammo',-1.4,-38,top); K('health',16.8,-20,Z); K('ammo',-16.8,-6,Z); K('health',-17,14.6,Z); K('ammo',17,8,Z); K('ammo',0,3.6-3,Z); K('coat',17,17.6,Z)
    K('ammo',-6.6,39,G); K('health',6.6,39,G); K('ammo',-12,52,Z); K('health',12,58.5,Z); K('ammo',12,71.6,Z); K('health',-12,73,Z); K('ammo',-3,91.6,Z); K('coat',-12,43.4,Z); K('health',3,91.6,Z)
    K('ammo',-19,105,D); K('health',19,105,D); K('ammo',19.2,133,D); K('health',-19.2,120,D); K('coat',-6,133.8,D); K('ammo',6,133.8,D); K('health',18.6,101,P); K('ammo',-18.6,101,P); K('health',11,114,D)
    K('leaf',-17,-20,Z); K('leaf',12.2,38,G); K('leaf',19.4,129,P)
    for x,y,z in ((-17,-16.6,Z),(17,-7.4,Z),(17.2,4.8,Z),(-8,17.8,Z),(12,18.2,Z),(-4,37.8,G),(4,37.8,G),(-12.2,64,Z),(12.2,79,Z),(-12.2,86,Z),(7,91.8,Z),(-19,113.8,D),(19,124,D),(-16,134.2,D),(15.8,134.2,D),(-19,130,P),(-3,133.6,LZ)): lv.ent('vase',x,y,z,yaw=float(r.random()*360))
    for x,y,z in ((0,-40,top+2),(0,-8,3.4),(0,14,3.4),(0,39,G+2),(0,52,4),(0,74,4),(0,96,3.2),(0,108,4.5),(0,126,4.5),(-18.6,118,D+2)): lv.ent('env',x,y,z)
    for x,y in ((-6,-3),(6,-3),(0,-15),(-10,4),(12,12)): lv.ent('drip',x,y,8,r=2.5)
    for x,y in ((-5,50),(5,62),(-5,74)): lv.ent('drip',x,y,11,r=2)
    lv.ent('town',8,28,Z+1.5,id='t3a',r=13)
    lv.zone('zhall',-3,-23,Z-1,3,-15,Z+5); lv.zone('znave',-13,41.5,Z-.5,13,50,Z+3); lv.zone('zpump',-2.2,96,Z-1,2.2,102.5,Z+4); lv.zone('zexit',-2.6,136.6,LZ-1,2.6,144,LZ+4)
    lv.ent('cp',0,43,Z,id='nave'); lv.ent('cp',0,96.6,Z,id='pump')
    return lv
if __name__=='__main__':
    lv=build(); print(len(lv.parts),'parts',sum(len(p['p']) for p in lv.parts),'tris col',sum(len(c) for c in lv.col))
    import bake; q='-q' in sys.argv; bake.run(lv,res=1024 if q else 2048,spp=16 if q else 48)
