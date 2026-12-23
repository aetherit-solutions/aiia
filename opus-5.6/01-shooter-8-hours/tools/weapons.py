"""First-person weapons, hands and pickups"""
from models import *
def grip(m,arm=(.05,-.30,-.20),trig=True,mir=False,glove='leather',sleeve='cloth',r=.019,Lf=.36):
    """hand around a vertical bar (axis z) at origin; forearm leaves toward arm vector"""
    k=r/.019
    def f(p):
        d=ell(p,(.020*k,-.026*k,-.002),(.021,.023,.045)); 
        for i in range(4):
            z=.033-.0215*i
            if i==0 and trig: P=[(.030,-.014,z),(.033,.022,z+.002),(.022,.050,z+.002),(.006,.058,z)]
            else: P=[(.030*k,-.016*k,z),(.0355*k,.014*k,z),(.014*k,.0365*k,z-.001),(-.018*k,.027*k,z-.003)]
            rr=(.0112,.0110,.0104,.0092)[i]
            for a,b in zip(P[:-1],P[1:]): d=smin(d,cap(p,a,b,rr,rr*.95),.0055)
            d=smin(d,sph(p,P[1],rr*1.12),.004)
        T=[(.004,-.040*k,.012),(-.020*k,-.022*k,.036),(-.0275*k,.010*k,.040)]
        for a,b,rr in ((T[0],T[1],.0145),(T[1],T[2],.0118)): d=smin(d,cap(p,a,b,rr,rr*.9),.008)
        w=np.array(arm,float); w/=np.linalg.norm(w); W0=np.array([.018,-.040*k,-.012]); d=smin(d,cap(p,W0,W0+w*.07,.026,.029),.022); return d
    tint='ffffff'
    def paint(V,T,PA): 
        j=np.abs(np.sin(V[:,2]*146+.6))*(V[:,1]>.0); T*= (1-.10*(j<.25))[:,None]
    m.sdf(f,(-.055,-.13,-.12),(.075,.080,.075),.0040,glove,3600,paint)
    w=np.array(arm,float); w/=np.linalg.norm(w); W0=np.array([.018,-.040*k,-.012])
    z=w; x=np.cross([0,0,1.],z); x/=np.linalg.norm(x); y=np.cross(z,x); R=np.stack([x,y,z],1)
    with m.at(*(W0+w*.052),R=R):
        m.lathe([(.027,0),(.0335,.002),(.036,.03),(.041,.06),(.0425,.062),(.0425,.070),(.038,.071)],'leatherd',seg=18,smooth=50); m.lathe([(.034,.016),(.0372,.018),(.0372,.030),(.036,.032)],'brass',seg=18)
        t=np.linspace(0,1,9); m.lathe([(.036+.0,.060)]+[(.043+.014*x+.0022*math.sin(i*2.3),.068+(Lf-.068)*x) for i,x in enumerate(t)],sleeve,seg=18,smooth=75)
def lefthand(m,at,arm=(-.10,-.28,-.16),r=.024,yaw=0,roll=0,**k):
    """left hand holding a horizontal bar along y from below"""
    B=np.array([[-1,0,0],[0,1,0],[0,0,1.]]) # mirror
    G=np.array([[1,0,0],[0,0,1],[0,-1,0.]])  # local z(axis)->-y... bar axis z -> y ; local y(front)->z(up)
    G=np.array([[1,0,0.],[0,0,1.],[0,1.,0]])@np.diag([1,1,1]) # x->x, y->z, z->y
    M=G@B; M=rotz(math.radians(yaw))@roty(math.radians(roll))@M
    a=np.linalg.solve(M,np.array(arm,float)); 
    with m.at(*at,R=M): grip(m,arm=tuple(a),trig=False,r=r,**k)
def bolts(m,pts,r=.006,mat='brass',ax='x'):
    for p in pts:
        with m.at(*p,R=roty(pi/2) if ax=='x' else (roty(-pi/2) if ax=='-x' else rotx(-pi/2) if ax=='y' else np.eye(3))): m.lathe([(r,-.002),(r,.002),(r*.6,.004),(0,.0045)],mat,seg=7)
def barrel_y(m,prof,mat,seg=18,at=(0,0,0),**k):
    with m.at(*at,R=rotx(-pi/2)): m.lathe(prof,mat,seg=seg,**k)
def gripwood(m,at=(0,0,0),tilt=14,L=.105,w=.030,d=.040,mat='walnut'):
    with m.at(*at,R=rotx(math.radians(-tilt))): 
        m.poly(Polygon([(-d*.55,-L),(d*.45,-L-.004),(d*.42,-L*.35),(d*.5,.004),(-d*.62,.004),(-d*.44,-L*.3)]),-w/2,w/2,mat,frame=np.array([[0,0,1],[1,0,0],[0,1,0.]]),bev=.008,smooth=60); m.box(-w*.42,-d*.56,-L-.010,w*.42,d*.46,-L-.002,'brass',bev=.003); bolts(m,[(w/2+.0005,0,-L*.55),(w/2+.0005,-.004,-L*.12)])
def guard(m,y0,z0,L=.055,h=.038):
    m.tube([(0,y0,z0),(0,y0+.004,z0-h*.8),(0,y0+L*.35,z0-h),(0,y0+L*.8,z0-h*.8),(0,y0+L,z0)],.0036,'brass',seg=6); m.tube([(0,y0+L*.52,z0),(0,y0+L*.42,z0-.012),(0,y0+L*.50,z0-.024)],.0036,'steel',seg=5)
def models():
    out={}
    # ---- TACKER: pneumatic rivet pistol. grip at origin
    m=MB('tacker'); m.bone(0)
    gripwood(m,(0,0,.0)); m.poly(Polygon([(-.045,.0),(.20,.0),(.20,.034),(.15,.044),(-.035,.044),(-.052,.03)]),-.017,.017,'dark',frame=np.array([[0,0,1],[1,0,0],[0,1,0.]]),bev=.004)
    barrel_y(m,[(0,.14),(.0,.15),(.0155,.15),(.0165,.155),(.0165,.21),(.019,.214),(.019,.232),(.0095,.233),(.0085,.215)],'steel',at=(0,0,.027)); barrel_y(m,[(0,.015),(.014,.018),(.017,.03),(.017,.165),(.014,.178),(0,.182)],'copper',at=(0,0,-.012)) if 0 else None
    barrel_y(m,[(0,.052),(.0145,.056),(.0165,.066),(.0165,.180),(.0135,.194),(0,.198)],'copper',at=(0,0,-.013)); 
    for y in (.075,.165): barrel_y(m,[(.0168,y),(.0188,y+.001),(.0188,y+.009),(.0168,y+.010)],'brass',at=(0,0,-.013))
    with m.at(-.0175,.05,.024,R=roty(-pi/2)): m.lathe([(.016,0),(.016,.006),(.0135,.008),(.0135,.005),(0,.0055)],'brass',seg=16); m.lathe([(0,.0056),(.013,.0057)],'wax',seg=16); m.box(-.001,.0,.0058,.001,.010,.0066,'red',bev=0)
    m.box(-.003,.185,.044,.003,.205,.056,'dark',bev=.001); m.box(-.0025,.190,.0555,.0025,.202,.0575,'ember',bev=0); guard(m,.016,.0); bolts(m,[(.0172,.09,.022),(.0172,.125,.022),(.0172,-.02,.024)])
    m.bone(1,(0,0,0),0); m.box(-.0145,-.050,.030,.0145,.085,.0535,'steel',bev=.004); 
    for i in range(6): m.box(-.0152,-.040+i*.009,.032,.0152,-.0355+i*.009,.0515,'dark',bev=.001)
    m.box(-.011,-.044,.0535,-.004,-.036,.0605,'dark',bev=.001); m.box(.004,-.044,.0535,.011,-.036,.0605,'dark',bev=.001)
    m.bone(2,(0,0,0),0); 
    with m.at(0,0,0,R=rotx(math.radians(-14))): m.box(-.010,-.016,-.118,.010,.014,-.02,'steel',bev=.003); m.box(-.013,-.020,-.126,.013,.018,-.114,'brass',bev=.003)
    m.bone(4,(0,0,0),0); 
    with m.at(0,-.004,-.045,R=rotx(math.radians(-14))): grip(m)
    m.extra=dict(muzzle=[0,.235,.027],grip=1); out['w_tacker']=m
    # ---- GROG: pump scattergun, twin ceramic barrels
    m=MB('grog'); m.bone(0); gripwood(m,(0,0,-.004),tilt=26,L=.10,w=.034,d=.046); fr=np.array([[0,0,1],[1,0,0],[0,1,0.]])
    m.poly(Polygon([(-.04,-.005),(-.10,-.045),(-.32,-.075),(-.335,.004),(-.12,.032),(-.05,.05)]),-.019,.019,'walnut',frame=fr,bev=.010,smooth=60); m.box(-.020,-.345,-.078,.020,-.330,.008,'brass',bev=.004)
    m.poly(Polygon([(-.06,-.008),(.17,-.008),(.17,.050),(.14,.062),(-.045,.062),(-.07,.045)]),-.026,.026,'dark',frame=fr,bev=.007); m.poly(Polygon([(-.03,.004),(.12,.004),(.10,.042),(-.02,.042)]),-.0275,.0275,'brass',frame=fr,bev=.003)
    for sx in (-.0185,.0185): barrel_y(m,[(0,.16),(.0175,.16),(.0175,.50),(.0205,.505),(.0215,.545),(.0205,.55),(.0145,.55),(.0135,.52)],'porcB',at=(sx,0,.036),uvs=2.0); barrel_y(m,[(0,.535),(.0142,.5355)],'black',at=(sx,0,.036))
    for y in (.19,.34,.485): m.box(-.040,y,.014,.040,y+.014,.058,'brass',bev=.004)
    barrel_y(m,[(0,.16),(.014,.16),(.014,.44),(0,.45)],'steel',at=(0,0,.004)); m.box(-.004,.50,.056,.004,.53,.068,'brass',bev=.0015); guard(m,.012,-.008,.06); bolts(m,[(.0277,.0,.02),(.0277,.05,.02),(.0277,.10,.02)],.0045,'dark')
    m.bone(1,(0,0,0),0); barrel_y(m,[(0,.24),(.024,.242),(.027,.25),(.0265,.40),(.024,.41),(0,.411)],'walnut',at=(0,0,-.004),seg=14); 
    for i in range(7): barrel_y(m,[(.0268,.262+i*.02),(.0285,.265+i*.02),(.0285,.271+i*.02),(.0268,.274+i*.02)],'leatherd',at=(0,0,-.004),seg=14)
    m.bone(3,(0,0,0),1); lefthand(m,(0,.32,-.010),r=.030); m.bone(4,(0,0,0),0)
    with m.at(0,-.012,-.046,R=rotx(math.radians(-26))): grip(m,r=.021)
    m.bone(2,(0,0,0),0); barrel_y(m,[(0,.03),(.011,.03),(.011,.075),(0,.076)],'red',at=(.03,0,.028)); barrel_y(m,[(.0112,.028),(.0125,.029),(.0125,.040),(.0112,.041)],'brass',at=(.03,0,.028)); m.extra=dict(muzzle=[0,.56,.036]); out['w_grog']=m
    # ---- BELLOWS repeater
    m=MB('bellows'); m.bone(0); gripwood(m,(0,0,-.004),tilt=16); m.poly(Polygon([(-.05,-.006),(.24,-.006),(.24,.055),(.20,.070),(-.02,.070),(-.06,.05)]),-.022,.022,'dark',frame=fr,bev=.006)
    m.poly(Polygon([(-.055,.012),(-.22,-.035),(-.255,-.035),(-.255,.035),(-.22,.045),(-.055,.052)]),-.014,.014,'walnut',frame=fr,bev=.007); m.box(-.017,-.268,-.045,.017,-.252,.045,'leatherd',bev=.005)
    barrel_y(m,[(0,.24),(.026,.24),(.027,.25),(.027,.46),(.022,.475),(.016,.478),(.016,.52),(.021,.525),(.021,.555),(.010,.556),(.009,.52)],'brass',at=(0,0,.032),seg=16)
    for i in range(6):
        for k in range(5): 
            a=k*2*pi/5+i*.6; 
            with m.at(.0268*math.cos(a),.275+i*.032,.032+.0268*math.sin(a),R=roty(pi/2-a)): m.lathe([(0,.0006),(.0068,.0008)],'ember',seg=8)
    for y in (.245,.452): barrel_y(m,[(.0275,y),(.031,y+.002),(.031,y+.012),(.0275,y+.014)],'dark',at=(0,0,.032))
    m.box(-.0035,.50,.050,.0035,.516,.075,'dark',bev=.001); m.box(-.012,-.02,.069,.012,.012,.082,'dark',bev=.002); m.box(-.014,.18,.069,.014,.20,.0845,'brass',bev=.002); guard(m,.014,-.006); m.box(.022,.03,.015,.026,.15,.055,'brass',bev=.002); bolts(m,[(.0262,.04,.022),(.0262,.14,.022),(.0262,.04,.048),(.0262,.14,.048)],.004,'dark')
    m.tube([(-.022,.10,.05),(-.05,.12,.065),(-.045,.20,.06),(-.028,.26,.05)],.0065,'copper',seg=7)
    m.bone(1,(-.022,.06,.03),0); V=6 # bellows: local -x extends
    for i in range(V):
        x=-.007*i; m.poly(sbox(-.038,-.030,.038,.030).buffer(.004 if i%2 else -.004,join_style=2),x-.0065,x,'leather' if i%2 else 'leatherd',frame=np.array([[0,0,1],[1,0,0],[0,1,0.]]),bev=.0025)
    m.poly(sbox(-.040,-.032,.040,.032),-.049,-.043,'walnut',frame=np.array([[0,0,1],[1,0,0],[0,1,0.]]),bev=.002); bolts(m,[(-.0495,.0,.0),(-.0495,.028,.02),(-.0495,-.028,-.02),(-.0495,-.028,.02),(-.0495,.028,-.02)],.004,ax='-x')
    m.bone(2,(0,.135,-.045),0)
    with m.at(R=roty(pi/2)): m.lathe([(0,-.022),(.048,-.022),(.052,-.016),(.052,.016),(.048,.022),(0,.022)],'copper',seg=22,smooth=40); m.lathe([(.0525,-.004),(.055,0),(.0525,.004)],'ember',seg=22)
    for i in range(8):
        a=i*pi/4
        for sx in (-1,1):
            with m.at(sx*.0222,.033*math.cos(a),.033*math.sin(a),R=roty(sx*pi/2)): m.lathe([(.007,-.001),(.007,.0012),(0,.0013)],'dark',seg=8)
    m.bone(3,(0,0,0),0); lefthand(m,(0,.345,.030),r=.030); m.bone(4,(0,0,0),0)
    with m.at(0,-.006,-.048,R=rotx(math.radians(-16))): grip(m)
    m.extra=dict(muzzle=[0,.56,.032]); out['w_bellows']=m
    # ---- LONG PIN precision rifle
    m=MB('longpin'); m.bone(0); gripwood(m,(0,0,-.006),tilt=28,L=.095); m.poly(Polygon([(-.05,-.010),(-.12,-.04),(-.31,-.065),(-.325,.028),(-.13,.036),(-.05,.044)]),-.016,.016,'walnut',frame=fr,bev=.009,smooth=60); m.box(-.017,-.335,-.068,.017,-.320,.032,'leatherd',bev=.005)
    m.poly(Polygon([(-.06,-.010),(.20,-.010),(.20,.040),(-.04,.046)]),-.018,.018,'steel',frame=fr,bev=.005); barrel_y(m,[(0,.20),(.013,.20),(.012,.78),(.018,.785),(.018,.83),(.007,.831),(.006,.80)],'dark',at=(0,0,.022),seg=14)
    for i in range(5): barrel_y(m,[(.0125,.36+i*.055),(.026,.362+i*.055),(.029,.370+i*.055),(.022,.378+i*.055),(.022,.383+i*.055),(.026,.386+i*.055),(.0125,.398+i*.055)],'porcB' if i%2 else 'ink',at=(0,0,.022),seg=16,uvs=2)
    for i in range(4): barrel_y(m,[(.0128,.402+i*.055),(.0145,.404+i*.055),(.0145,.411+i*.055),(.0128,.413+i*.055)],'ice',at=(0,0,.022),seg=12)
    m.poly(Polygon([(.20,-.012),(.40,-.012),(.41,.008),(.20,.012)]),-.017,.017,'walnut',frame=fr,bev=.007)
    barrel_y(m,[(.0,-.035),(.017,-.035),(.019,-.03),(.019,.0),(.013,.012),(.013,.13),(.020,.15),(.022,.19),(.022,.205),(.018,.206),(0,.200)],'brass',at=(0,0,.078),seg=18); barrel_y(m,[(0,.2005),(.018,.2015)],'glass',at=(0,0,.078),seg=18); 
    with m.at(0,-.0352,.078,R=rotx(pi/2)): m.lathe([(0,.0),(.015,.0003)],'glass',seg=18)
    for y in (.02,.11): m.box(-.006,y,.040,.006,y+.014,.066,'dark',bev=.001)
    guard(m,.012,-.010); m.bone(1,(0,0,.022),0); m.tube([(.014,-.02,.0),(.040,-.022,-.006),(.052,-.024,-.012)],.0045,'steel',seg=7)
    with m.at(.055,-.024,-.013): m.lathe([(0,-.010),(.010,0),(0,.010)],'ink',seg=10,smooth=80)
    barrel_y(m,[(0,-.055),(.010,-.053),(.010,.02),(0,.02)],'steel',at=(0,0,.008)); m.bone(2,(0,0,0),0); m.box(-.012,.06,-.055,.012,.125,-.008,'brass',bev=.004); 
    for i in range(3): m.box(-.0125,.068+i*.018,-.045,.0125,.076+i*.018,-.02,'ice',bev=0)
    m.bone(3,(0,0,0),0); lefthand(m,(0,.30,-.004),r=.022); m.bone(4,(0,0,0),0)
    with m.at(0,-.012,-.046,R=rotx(math.radians(-28))): grip(m)
    m.extra=dict(muzzle=[0,.84,.022]); out['w_longpin']=m
    # ---- CRUCIBLE launcher
    m=MB('crucible'); m.bone(0); gripwood(m,(0,0,-.010),tilt=14,w=.034); m.poly(Polygon([(-.08,-.012),(.18,-.012),(.20,.03),(.16,.055),(-.06,.055),(-.10,.03)]),-.030,.030,'iron',frame=fr,bev=.008)
    barrel_y(m,[(0,.16),(.030,.16),(.034,.18),(.034,.30),(.040,.31),(.046,.36),(.054,.42),(.054,.435),(.044,.435),(.036,.36),(.030,.31)],'copper',at=(0,0,.024),seg=20); barrel_y(m,[(0,.32),(.034,.33)],'ember',at=(0,0,.024),seg=16)
    for y in (.185,.235,.285): barrel_y(m,[(.0345,y),(.040,y+.002),(.040,y+.012),(.0345,y+.014)],'brass',at=(0,0,.024),seg=20)
    with m.at(0,.055,.055): m.lathe([(.022,-.01),(.030,.0),(.048,.03),(.055,.07),(.058,.095),(.062,.097),(.062,.108),(.050,.108),(.048,.09)],'bisque',seg=20,smooth=60); m.lathe([(0,.080),(.050,.080)],'emberw',seg=20); m.lathe([(.0585,.060),(.0605,.064),(.0600,.074),(.0590,.076)],'iron',seg=20)
    m.tube([(.03,-.05,.03),(.060,-.03,.05),(.066,.06,.055),(.060,.14,.05),(.034,.19,.035)],.0085,'copper',seg=8); m.tube([(-.03,-.05,.03),(-.060,-.03,.05),(-.066,.06,.055),(-.060,.14,.05),(-.034,.19,.035)],.0085,'copper',seg=8); guard(m,.014,-.012)
    m.poly(Polygon([(-.09,.0),(-.20,-.05),(-.28,-.06),(-.28,.02),(-.20,.035),(-.09,.045)]),-.018,.018,'walnut',frame=fr,bev=.009); m.box(-.02,-.29,-.065,.02,-.275,.025,'leatherd',bev=.005)
    m.bone(1,(0,.0,.165),0); 
    with m.at(0,.055,0): m.lathe([(.058,-.002),(.060,.006),(.045,.018),(.012,.024),(.010,.034),(.014,.040),(0,.044)],'bisque',seg=20,smooth=50)
    m.bone(2,(-.034,.12,.02),0)
    with m.at(R=roty(-pi/2)):
        m.lathe([(.024,.018),(.028,.021),(.024,.024),(.020,.021),(.024,.018)],'red',seg=16); m.lathe([(0,.0),(.005,.0),(.005,.024),(0,.025)],'brass',seg=8)
        for a in range(3): m.tube([(-.024*math.cos(a*pi/3),-.024*math.sin(a*pi/3),.021),(.024*math.cos(a*pi/3),.024*math.sin(a*pi/3),.021)],.0025,'red',seg=5)
    m.bone(3,(0,0,0),0); lefthand(m,(0,.255,.018),r=.040); m.bone(4,(0,0,0),0)
    with m.at(0,-.006,-.050,R=rotx(math.radians(-14))): grip(m,r=.021)
    m.extra=dict(muzzle=[0,.44,.024]); out['w_crucible']=m
    # ---- QUENCHER left gauntlet (hand origin at palm), pointing +y
    m=MB('quench'); m.bone(0)
    B=np.array([[-1,0,0],[0,1,0],[0,0,1.]])
    def op(p): # open left palm facing forward
        d=ell(p,(0,0,0),(.043,.018,.046))
        for i in range(4):
            x=-.033+.022*i; s=.5+.05*i; a=(x,.002,.036); b=(x*1.25,.006+.004,.072-.004*abs(i-1.5)); c=(x*1.35,.020,.100-.006*abs(i-1.5)); d=smin(d,cap(p,a,b,.0108),.006); d=smin(d,cap(p,b,c,.0102,.0088),.004)
        d=smin(d,cap(p,(.030,.004,-.016),(.062,.018,.016),.0135,.0115),.012); d=smin(d,cap(p,(.062,.018,.016),(.070,.026,.040),.0112,.0095),.004); return smin(d,cap(p,(0,-.004,-.03),(.0,-.075,-.075),.026,.030),.022)
    m.sdf(op,(-.075,-.11,-.12),(.095,.05,.12),.0042,'leather',3600)
    w=np.array([0,-.86,-.52]); w/=np.linalg.norm(w); x=np.array([1.,0,0]); y=np.cross(w,x); R=np.stack([x,y,w],1)
    with m.at(0,-.050,-.058,R=R):
        m.lathe([(.028,0),(.036,.002),(.038,.03),(.044,.06),(.0455,.062),(.0455,.07),(.040,.071)],'leatherd',seg=18); t=np.linspace(0,1,8); m.lathe([(.038,.06)]+[(.045+.014*q+.002*math.sin(i*2.1),.07+.30*q) for i,q in enumerate(t)],'cloth',seg=18,smooth=75)
        for z in (.02,.05): m.lathe([(.040,z),(.0445,z+.002),(.0445,z+.009),(.041,z+.011)],'brass',seg=18)
        with m.at(0,-.058,.04): m.lathe([(0,-.055),(.010,-.05),(.012,-.04),(.021,-.028),(.023,0),(.023,.05),(.017,.066),(0,.07)],'ice',seg=14,smooth=60); m.lathe([(.0235,-.02),(.026,-.018),(.026,-.010),(.0235,-.008)],'brass',seg=14); m.lathe([(.0235,.030),(.026,.032),(.026,.040),(.0235,.042)],'brass',seg=14)
        m.tube([(0,-.058,-.012),(0,-.056,-.035),(0,-.036,-.055)],.0055,'copper',seg=7)
    with m.at(0,.020,.0,R=rotx(-pi/2)): m.lathe([(.024,0),(.030,.002),(.031,.012),(.026,.016),(.020,.012),(.018,.002)],'brass',seg=20); m.lathe([(0,.004),(.018,.005)],'ice',seg=16)
    m.extra=dict(muzzle=[0,.05,0]); out['w_quench']=m
    # ---- HAMMER in right hand (vertical handle at origin)
    m=MB('hammer'); m.bone(0); m.lathe([(0,-.09),(.016,-.088),(.014,-.05),(.0125,.10),(.012,.30),(0,.31)],'walnut',seg=12); m.lathe([(.0165,-.07),(.018,-.06),(.018,.02),(.0155,.03)],'leatherd',seg=12)
    with m.at(0,0,.315): m.box(-.026,-.055,-.028,.026,.070,.028,'iron',bev=.007); m.box(-.031,.066,-.033,.031,.096,.033,'steel',bev=.006); m.poly(Polygon([(-.055,-.024),(-.055,.024),(-.125,.006),(-.125,-.006)]),-.018,.018,'steel',frame=fr,bev=.004); m.box(-.029,-.012,-.031,.029,.012,.031,'brass',bev=.004); m.lathe([(0,.028),(.013,.028),(.010,.040),(0,.042)],'brass',seg=10)
    m.bone(4,(0,0,0),0)
    with m.at(0,0,-.02): grip(m,arm=(.12,.03,-.34),trig=False,Lf=.52)
    m.extra=dict(muzzle=[0,.1,.315]); out['w_hammer']=m
    # ---- FIREPOT held in left hand
    m=MB('firepot'); m.bone(0); m.lathe([(0,-.055),(.022,-.055),(.045,-.03),(.052,.0),(.044,.03),(.022,.045),(.020,.058),(.028,.062),(.028,.070),(.014,.070)],'bisque',seg=18,smooth=60); m.lathe([(.0525,-.004),(.0545,0),(.0525,.004)],'ember',seg=18); m.lathe([(0,.066),(.014,.067)],'emberw',seg=10); m.tube([(0,0,.066),(.006,0,.085),(.0,.004,.10)],.003,'canvas',seg=5); m.extra=dict(muzzle=[0,0,0]); out['firepot']=m
    # ---- pickups
    m=MB('p_health'); m.bone(0); m.lathe([(0,0),(.08,0),(.13,.04),(.15,.12),(.13,.20),(.08,.235),(.075,.25),(.095,.26)],'porcF',seg=20,smooth=60); m.lathe([(.098,.255),(.10,.27),(.06,.30),(.02,.31),(.02,.33),(0,.34)],'gold',seg=16,smooth=50); m.lathe([(.151,.115),(.156,.12),(.151,.125)],'gold',seg=20)
    for a in range(5): 
        t=a*1.256; m.tube([(.14*math.cos(t),.14*math.sin(t),.06),(.153*math.cos(t+.15),.153*math.sin(t+.15),.11),(.142*math.cos(t+.05),.142*math.sin(t+.05),.17),(.12*math.cos(t+.3),.12*math.sin(t+.3),.21)],.004,'gold',seg=5)
    out['p_health']=m
    m=MB('p_ammo'); m.bone(0); m.box(-.20,-.13,.0,.20,.13,.20,'oak',bev=.008); 
    for x in (-.15,.13): m.box(x,-.137,-.004,x+.025,.137,.205,'brass',bev=.003)
    m.box(-.205,-.135,.13,.205,.135,.15,'dark',bev=.002)
    for i in range(5):
        for j in range(3):
            with m.at(-.10+i*.05,-.07+j*.07,.20): m.lathe([(0,0),(.016,0),(.016,.045),(.010,.062),(0,.066)],'copper' if (i+j)%2 else 'brass',seg=8)
    out['p_ammo']=m
    m=MB('p_coat'); m.bone(0); m.lathe([(0,.03),(.13,.02),(.17,.10),(.20,.24),(.17,.36),(.10,.40),(.09,.44),(.105,.45),(.09,.45),(.07,.40)],'celC',seg=20,ell=.62,smooth=70); m.lathe([(.174,.10),(.182,.11),(.176,.12)],'gold',seg=20,ell=.62); out['p_coat']=m
    m=MB('p_leaf'); m.bone(0)
    for i in range(5): 
        with m.at(.012*math.sin(i*2),.01*math.cos(i*3),.03*i+.10,yaw=i*13): m.grid(lambda u,v:((u-.5)*.22,(v-.5)*.22,.012*np.sin(u*6+i)*np.cos(v*5+i)),4,4,'gold',two=True)
    m.box(-.13,-.13,.05,.13,.13,.075,'red',bev=.004); out['p_leaf']=m
    m=MB('vase'); m.bone(0); m.lathe([(0,0),(.12,0),(.13,.03),(.10,.06),(.16,.18),(.24,.38),(.25,.52),(.19,.66),(.09,.74),(.085,.86),(.14,.92),(.15,.95),(.12,.95),(.07,.86)],'porcF',seg=22,smooth=65); m.lathe([(.12,.735),(.105,.745),(.092,.76)],'gold',seg=22) ; m.lathe([(.252,.505),(.258,.515),(.252,.525)],'gold',seg=22); out['vase']=m
    m=MB('lever'); m.bone(0); m.box(-.22,-.16,0,.22,.16,.5,'iron',bev=.02); m.lathe([(0,.5),(.14,.5),(.12,.60),(0,.62)],'brass',seg=16); bolts(m,[(.12,-.165,.12),(-.12,-.165,.12),(.12,-.165,.4),(-.12,-.165,.4)],.02,ax='z')
    m.bone(1,(0,0,.58),0); m.lathe([(0,-.05),(.05,-.04),(.05,.04),(.02,.06),(.018,.55),(0,.55)],'steel',seg=10); 
    with m.at(0,0,.56): m.lathe([(0,-.05),(.04,-.03),(.05,0),(.04,.03),(0,.05)],'red',seg=12,smooth=80)
    out['lever']=m
    m=MB('shard'); m.bone(0) # generic curved porcelain shard
    P=[(-.5,-.35),(.15,-.5),(.5,-.05),(.2,.45),(-.35,.35)]; fz=lambda x,y:.22*(x*x+y*y)
    V=[(x,y,fz(x,y)) for x,y in P]+[(0,0,0)]+[(x*.97,y*.97,fz(x,y)+.09) for x,y in P]+[(0,0,.09)]; F=[];n=5
    for i in range(n): j=(i+1)%n; F+= [(5,j,i),(11,6+i,6+j),(i,j,6+j),(i,6+j,6+i)]
    V=np.array(V);F=np.array(F); a=V[F]; N=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]); N/=np.linalg.norm(N,axis=1,keepdims=True); m.emit(a.reshape(-1,3),np.repeat(N,3,0),np.arange(len(F)*3).reshape(-1,3),'porc'); out['shard']=m
    return out
