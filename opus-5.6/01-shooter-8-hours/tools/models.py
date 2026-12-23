"""Foes, weapons, pickups -> assets/models.bin. Kit coords: z up, facing +y. Bone-local origins at joints."""
import sys; sys.path.insert(0,'tools')
from kit import *; import numpy as np, struct, gzip, json, math, time
from skimage.measure import marching_cubes
import fast_simplification
import bpy
from mathutils.bvhtree import BVHTree; from mathutils import Vector
MT={ # color, metal, rough, em, pat (0 none .33 floral .66 band 1 coat)
 'porc':('dcd9d0',0,.09,0,0),'porcF':('dcd9d0',0,.09,0,.33),'porcB':('dcd9d0',0,.09,0,.66),'coat':('dcd9d0',0,.09,0,1),'bisque':('c98d6a',0,.8,0,0),'gold':('f0b440',1,.24,0,0),'ink':('17306e',0,.1,0,0),
 'ember':('ff8a30',0,.5,1,0),'emberw':('ffd9a0',0,.5,1,0),'steel':('b8bcc2',1,.28,0,0),'dark':('5d626e',1,.40,0,0),'black':('17171a',0,.5,0,0),'brass':('d69a3e',1,.3,0,0),'copper':('c8714a',1,.34,0,0),'iron':('55565a',1,.55,0,0),
 'walnut':('6b3f24',0,.42,0,0),'oak':('9c7146',0,.55,0,0),'leather':('7a4a2a',0,.62,0,0),'leatherd':('3f2a1d',0,.6,0,0),'cloth':('2a3c66',0,.92,0,0),'canvas':('cdbb98',0,.92,0,0),'wax':('f3e6c6',0,.5,0,0),'glass':('8fd8e8',0,.05,.35,0),'ice':('a8e6ff',0,.06,.5,0),'celadon':('9cc4a4',0,.08,0,0),'celF':('b4d3b8',0,.08,0,.33),'celC':('b4d3b8',0,.08,0,1),'tenm':('1c1210',0,.07,0,0),'tenF':('33201a',0,.07,0,.33),'red':('a3262a',0,.12,0,0),'rubber':('2a2320',0,.8,0,0),'white':('c4bfb8',0,.3,0,0),'amber':('ffb347',0,.1,.6,0)}
class MB(LV):
    def __init__(s,name): super().__init__(name); s.out=[]; s.b=0; s.nocol=True; s.joints={}
    def bone(s,i,at=None,parent=-1):
        s.b=i
        if at is not None or i not in s.joints: s.joints[i]=(at or (0,0,0),parent)
        return s
    def emit(s,V,N,F,mat,tint=WHITE,uv=None,em=0,gloss=0,wind=0,cls='',col=False,uvrot=False,uvs=1.0,dirt=0):
        V=np.asarray(V,float);N=np.asarray(N,float);F=np.asarray(F,int).reshape(-1,3); 
        if not len(F): return
        c,me,ro,e,pa=MT[mat]; M=s.M[-1][:3,:3]; sc=np.linalg.norm(M[:,0]); P=s.W(V); Nw=N@(M/sc).T; Nw/=np.linalg.norm(Nw,axis=1,keepdims=True)+1e-9
        if np.linalg.det(M)<0: F=F[:,::-1]
        t=(np.asarray(tint,float) if not isinstance(tint,str) else hexc(tint)); T=np.broadcast_to(t,(len(V),3))*hexc(c)
        if uv is None: a=np.abs(Nw).argmax(1); u=np.where(a==0,P[:,1],P[:,0]); v=np.where(a==2,P[:,1],P[:,2]); uv=np.c_[u,v]
        s.out.append((P,Nw,F,np.asarray(uv,float)/(.55 if pa<.5 or pa>.9 else 1.0)*uvs,T,np.tile([me,ro,max(e,em),pa],(len(V),1)),np.full(len(V),s.b)))
    def sdf(s,f,lo,hi,res,mat,target=None,paint=None,**k):
        n=[max(4,int((b-a)/res)) for a,b in zip(lo,hi)]; g=np.stack(np.meshgrid(*[np.linspace(a,b,m) for a,b,m in zip(lo,hi,n)],indexing='ij'),-1); D=f(g.reshape(-1,3)).reshape(n); V,F,_,_=marching_cubes(D,0,spacing=[(b-a)/(m-1) for a,b,m in zip(lo,hi,n)]); V+=np.array(lo); F=F[:,::-1]
        if target and len(F)>target: V,F=fast_simplification.simplify(V.astype(np.float32),F.astype(np.int32),target_count=target)
        V=V.astype(float); e=res*.5; N=np.stack([f(V+np.eye(3)[i]*e)-f(V-np.eye(3)[i]*e) for i in range(3)],1); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
        a=V[F]; fn=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]); 
        if (fn*N[F[:,0]]).sum()<0: F=F[:,::-1]
        i=len(s.out); s.emit(V,N,F,mat,**k)
        if paint is not None: P_,N_,F_,U_,T_,PA,B_=s.out[i]; T_=T_.copy(); paint(V,T_,PA); s.out[i]=(P_,N_,F_,U_,T_,PA,B_)
# sdf helpers
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def sph(p,c,r): return np.linalg.norm(p-np.array(c),axis=1)-r
def ell(p,c,r): r=np.array(r,float); q=(p-np.array(c))/r; k=np.linalg.norm(q,axis=1); return (k-1)*r.min()*np.clip(k,.6,1.2)
def cap(p,a,b,ra,rb=None):
    a=np.array(a,float);b=np.array(b,float); rb=ra if rb is None else rb; ab=b-a; t=np.clip((p-a)@ab/(ab@ab),0,1); return np.linalg.norm(p-a-t[:,None]*ab,axis=1)-(ra+(rb-ra)*t)
def limb(m,L,r0,r1,r2,mat='porcF',tail='gold',seg=12,rings=True):
    """limb hanging down -z: swelling profile, gold ball at the top joint"""
    m.lathe([(0,.0),(r0*.7,-.01),(r0,-L*.1),(r1,-L*.38),(r2*1.05,-L*.86),(r2*.8,-L*.95),(0,-L*.96)],mat,seg=seg,smooth=70,flip=True)
    m.lathe([(0,-r0*.62),(r0*.62,0),(0,r0*.62)],'gold',seg=8) if False else m.lathe([(r0*.78*math.sin(a),r0*.55-r0*.78*math.cos(a)-r0*.55) for a in np.linspace(0,pi,6)],tail,seg=10,smooth=80)
    if rings:
        for z,r in ((-L*.15,r0*1.0),(-L*.84,r2*1.10)): m.lathe([(r,z-.012),(r*1.06,z-.006),(r*1.06,z+.006),(r,z+.012)],'gold',seg=seg)
def dollhand(m,sg=1,s=1.0,mat='porc',pose='grip'):
    """hand hanging down -z, palm facing -x*sg"""
    def f(p):
        p=p/s; d=ell(p,(0,0,-.055),(.022,.040,.055))
        for i in range(4):
            y=.032-.021*i; c=.045 if pose=='grip' else .012; a=(0,y,-.095);b=(-c*.55*sg,y,-.130);e=(-c*1.1*sg,y,-.118 if pose=='grip' else -.165); d=smin(d,cap(p,a,b,.0105),.008); d=smin(d,cap(p,b,e,.010,.0075),.006)
        d=smin(d,cap(p,(0,.034,-.04),(-.03*sg,.052,-.085),.0125,.009),.010); return smin(d,cap(p,(0,0,.0),(0,0,-.03),.022,.024),.012)*s
    m.sdf(f,(-.075*s,-.06*s,-.19*s),(.075*s,.08*s,.03*s),.0066*s,mat,900)
def face(m,s=1.0,mat='porc',kind='calm',lip='a3262a',brow='17306e',eye=True,mouth=False,nose=1.0,target=5200):
    """head SDF centred at origin (centre of skull), facing +y, height ~.30"""
    def f(p):
        p=p/s; x=np.abs(p[:,0]); q=np.c_[x,p[:,1],p[:,2]]
        d=ell(p,(0,-.012,.03),(.098,.118,.118)); d=smin(d,ell(p,(0,.012,-.055),(.076,.085,.095)),.05)
        d=smin(d,cap(p,(0,.098,.030),(0,.128*nose+.0,-.022),.010,.016),.018); d=smin(d,sph(p,(0,.092,-.118),.022),.035)  # nose, chin
        d=smin(d,ell(q,(.052,.080,-.030),(.026,.02,.024)),.03) # cheeks
        d=-smin(-d,sph(q,(.040,.132,.022),.033),.012)            # sockets
        d=smin(d,ell(q,(.040,.092,.020),(.026,.017,.013)),.006)  # lids
        d=smin(d,cap(q,(.016,.108,.047),(.064,.092,.050),.007,.004),.010) # brow
        if kind=='grin': 
            d=-smin(-d,cap(q,(0,.112,-.082),(.045,.090,-.062),.006),.004)
        elif mouth: d=-smin(-d,ell(p,(0,.105,-.075),(.022,.03,.018)),.006)
        else: d=smin(d,ell(p,(0,.106,-.068),(.021,.009,.0055)),.006); d=smin(d,ell(p,(0,.104,-.080),(.018,.010,.006)),.006)
        return d*s
    def paint(V,T,PA):
        p=V/s; x=np.abs(p[:,0]); fr=p[:,1]>.05
        def on(mk,c,k=1.0): T[mk]=T[mk]*(1-k)+hexc(c)*k
        on(fr&(np.hypot(x-.052,p[:,2]+.036)<.020),'e58f86',.55)
        if kind!='grin' and not mouth: on(fr&(p[:,1]>.096)&(np.hypot(p[:,0]/1.9,(p[:,2]+.074))<.0125),lip,.95)
        zb=.052+.010*np.cos((x-.04)*50); on(fr&(x>.014)&(x<.068)&(np.abs(p[:,2]-zb)<.0052),brow,.95)
        on(fr&(x>.016)&(x<.066)&(np.abs(p[:,2]-.010-.10*np.abs(x-.041))<.0040),brow,.9)
        if kind=='grin':
            mk=fr&(np.abs(p[:,2]+.082-.42*np.clip(x-.0,0,.046))<.0085)&(x<.048); on(mk,'ff7a20',1); PA[mk,2]=.9; mk=fr&(np.abs(p[:,2]+.082-.42*np.clip(x,0,.056))<.016)&(x<.056)&~mk; on(mk,lip,.95)
        if mouth: mk=fr&(np.hypot(p[:,0],p[:,2]+.075)<.017); on(mk,'ff7a20',1); PA[mk,2]=1.0
    m.sdf(f,(-.13*s,-.16*s,-.18*s),(.13*s,.16*s,.18*s),.0062*s,mat,target,paint)
    if eye:
        for sg in (-1,1): 
            with m.at(sg*.041*s,.1085*s,.0145*s): m.box(-.019*s,-.004*s,-.0026*s,.019*s,.004*s,.0026*s,'ember',bev=.001)
def humanoid(m,H=1.0,W=1.0,head=None,torso=None,legs=True,arm=(.30,.27),leg=(.44,.45),limbm='porcF',hand='porc',pelvis=True,sh=.23,hip=.105,chestz=.12,neck=.44,pose='grip',thick=1.0):
    """joints: positions in parent space"""
    a,b=arm;t,q=leg
    m.bone(0,(0,0,(t+q+.08)*H)); 
    if pelvis: m.lathe([(0,-.10*H),(.10*W,-.09*H),(.155*W,-.02*H),(.15*W,.06*H),(.11*W,.11*H),(0,.12*H)],'porcB',seg=16,ell=.78,smooth=70)
    m.bone(1,(0,0,chestz*H),0); torso and torso()
    m.bone(2,(0,.01,(neck+.17)*H),1); head and head()
    for i,sg in ((3,-1),(6,1)):
        m.bone(i,(sg*sh*W,0,(neck-.09)*H),1); limb(m,a*H,.060*W*thick,.058*W*thick,.040*W*thick,limbm)
        m.bone(i+1,(0,0,-a*H),i); limb(m,b*H,.046*W*thick,.050*W*thick,.030*W*thick,limbm)
        m.bone(i+2,(0,0,-b*H),i+1); dollhand(m,sg,1.15*H,hand,pose)
    if legs:
        for i,sg in ((9,-1),(12,1)):
            m.bone(i,(sg*hip*W,0,-.04*H),0); limb(m,t*H,.088*W*thick,.084*W*thick,.052*W*thick,limbm)
            m.bone(i+1,(0,0,-t*H),i); limb(m,q*H,.058*W*thick,.066*W*thick,.036*W*thick,limbm)
            m.bone(i+2,(0,0,-q*H),i+1)
            m.sdf(lambda p:np.maximum(smin(ell(p,(0,.045*H,-.035*H),(.042*W,.105*H,.034*H)),cap(p,(0,0,0),(0,0,-.03*H),.034*W),.03),-(p[:,2]+.062*H)),(-.06*W,-.09*H,-.075*H),(.06*W,.17*H,.05*H),.0095*H,'ink' if hand=='porc' else hand,420)
def ruff(m,r,z,n=18,mat='porc'):
    t=np.linspace(0,2*pi,n*6+1); 
    for k in range(2):
        g=lambda u,v:((.45*r+.55*r*u)*np.cos(v*2*pi),(.45*r+.55*r*u)*np.sin(v*2*pi)*.9,z+.028*np.sin(v*2*pi*n+k*pi)*u-.02*u*u+k*.018); m.grid(g,3,n*6,mat,two=True)
def models():
    out={}
    # ------------------------------------------------ FOOTMAN
    m=MB('footman')
    def torso():
        m.lathe([(0,-.05),(.10,-.05),(.13,.0),(.125,.05),(.155,.16),(.188,.27),(.17,.355),(.09,.395),(.055,.405),(.05,.47),(0,.47)],'coat',seg=22,ell=.72,smooth=75)
        for z,r in ((.0,.132),(.352,.171)): m.lathe([(r,z-.010),(r*1.04,z),(r,z+.010)],'gold',seg=22,ell=.72)
        for i in range(4):
            y=np.interp(.05+i*.075,[.0,.05,.16,.27,.355],[.13,.125,.155,.188,.17])*.72
            for sx in (-.035,.035):
                with m.at(sx,y+.002,.05+i*.075): m.lathe([(0,-.013),(.013,0),(0,.013)],'gold',seg=6)
        ruff(m,.165,.425)
        for sg in (-1,1): # epaulettes
            with m.at(sg*.215,0,.345): m.lathe([(0,.062),(.045,.052),(.072,.02),(.074,-.004),(.066,-.006)],'gold',seg=12,smooth=70)
    def head():
        face(m); hexw=[]
        def wig(p):
            d=ell(p,(0,-.032,.060),(.112,.115,.105)); d=np.maximum(d,p[:,1]-.052); 
            for sg in (-1,1):
                for z in (-.035,-.075): d=smin(d,cap(p,(sg*.095,.028,z),(sg*.112,-.055,z),.026),.008)
            return smin(d,cap(p,(0,-.13,.0),(0,-.145,-.14),.030,.018),.03)+.0025*np.sin(p[:,2]*150+p[:,1]*30)
        m.sdf(wig,(-.16,-.19,-.19),(.16,.08,.19),.0095,'white',1500); 
        with m.at(0,-.142,-.075): m.box(-.055,-.012,-.018,.055,.012,.018,'ink',bev=.006)
    humanoid(m,1.0,1.0,head,torso)
    m.bone(0,m.joints[0][0]) # coat tails on pelvis
    for sg in (-1,1): m.grid(lambda u,v:(sg*(.02+.15*u),-.115-.06*v-.02*np.sin(u*pi),.06-.42*v*(1-.18*u)),4,5,'coat',two=True)
    m.bone(0); m.lathe([(.157,.055),(.163,.075),(.157,.095)],'gold',seg=16,ell=.78)
    m.bone(15,(0,0,-.09),8) # candelabrum gun: points along +y when hand level
    R=rotx(-pi/2) # z->+y
    with m.at(R=R):
        m.lathe([(0,-.16),(.028,-.15),(.022,-.05),(.018,.0),(.03,.03),(.018,.07),(.016,.20),(.035,.23),(.02,.27),(.014,.42),(.03,.44),(.045,.455),(.045,.46),(.02,.465),(.02,.53),(0,.53)],'brass',seg=10,smooth=50)
        with m.at(0,0,.53): m.lathe([(0,0),(.014,.012),(.018,.03),(.008,.065),(0,.085)],'emberw',seg=7,smooth=80)
        for sg in (-1,1):
            m.tube([(0,0,.23),(sg*.05,0,.23),(sg*.10,0,.26),(sg*.115,0,.31),(sg*.115,0,.36)],.0095,'brass',seg=6)
            with m.at(sg*.115,0,.36): m.lathe([(0,0),(.034,.012),(.034,.018),(.016,.02),(.016,.085),(0,.085)],'brass',seg=8); m.lathe([(0,.085),(.012,.097),(.015,.112),(.007,.14),(0,.16)],'emberw',seg=6,smooth=80)
    m.box(-.012,-.03,-.10,.012,.02,.0,'brass',bev=.004); out['footman']=m
    # ------------------------------------------------ CARVER
    m=MB('carver')
    def torso():
        m.lathe([(0,-.05),(.075,-.05),(.09,0),(.082,.06),(.11,.17),(.142,.27),(.13,.35),(.07,.39),(.042,.40),(.038,.47),(0,.47)],'porcF',seg=20,ell=.72,smooth=75)
        m.grid(lambda u,v:((u-.5)*.17*(1+.3*v),.074+.02*v+.012*np.cos((u-.5)*3),.30-.34*v),4,5,'white',two=True)
        m.lathe([(.092,-.012),(.098,.0),(.092,.012)],'gold',seg=18,ell=.72); 
    def head():
        face(m,.95,kind='grin',lip='a3262a',brow='7a1420')
        m.lathe([(.0,.165),(.06,.158),(.105,.12),(.118,.075),(.150,.062),(.152,.055),(.112,.045)],'white',seg=20,smooth=60); m.lathe([(.119,.068),(.123,.080),(.117,.092)],'red',seg=20)
        with m.at(0,-.13,.03): m.lathe([(0,-.05),(.045,-.03),(.055,0),(.045,.03),(0,.05)],'tenm',seg=10,smooth=80)
    humanoid(m,1.0,.82,head,torso,arm=(.33,.33),leg=(.48,.50),limbm='porcF',sh=.225,thick=.85)
    m.bone(0); m.lathe([(.12,.09),(.15,.02),(.21,-.12),(.235,-.24),(.225,-.24),(.19,-.10)],'porcB',seg=18,ell=.85,smooth=60)
    for b,sg in ((15,1),(16,-1)):
        m.bone(b,(0,0,-.10),8 if sg>0 else 5); fr=np.array([[0,0,1],[0,1,0],[-1,0,0.]])@np.array([[0,0,1],[1,0,0],[0,1,0.]])
        P=np.array([(.02,-.022),(.38,-.030),(.47,.0),(.40,.030),(.02,.022)]); fr=np.array([[0,0,1],[1,0,0],[0,1,0.]]); m.poly(Polygon(P),-.004,.004,'steel',frame=fr,bev=.003); m.poly(Polygon([(.36,-.0285),(.47,0),(.41,.026),(.38,.012)]),-.0046,.0046,'red',frame=fr,bev=.0) ; m.box(-.013,-.10,-.016,.013,.02,.016,'walnut',bev=.006); m.box(-.018,.015,-.032,.018,.03,.032,'brass',bev=.004)
    out['carver']=m
    # ------------------------------------------------ WARDEN (celadon)
    m=MB('warden')
    def torso():
        m.lathe([(0,-.08),(.17,-.08),(.22,0),(.27,.16),(.29,.28),(.25,.40),(.15,.46),(.10,.47),(.09,.53),(0,.53)],'celC',seg=24,ell=.80,smooth=75)
        for z,r in ((.0,.224),(.40,.254)): m.lathe([(r,z-.018),(r*1.05,z),(r,z+.018)],'gold',seg=24,ell=.8)
        m.lathe([(.16,.46),(.21,.47),(.22,.50),(.17,.53),(.13,.53)],'gold',seg=20,ell=.9)
        for sg in (-1,1):
            with m.at(sg*.33,0,.36): m.lathe([(0,.13),(.09,.11),(.15,.04),(.155,-.02),(.14,-.03)],'celF',seg=16,smooth=70); m.lathe([(.156,-.02),(.163,-.01),(.156,.0)],'gold',seg=16)
        # furnace grate in the back
        with m.at(0,-.215,.18): m.lathe([(0,0)]+[(.1,0),(.1,.03),(0,.03)],'iron',seg=14) if 0 else m.box(-.10,-.03,-.10,.10,.02,.10,'iron',bev=.01)
        for i in range(4):
            with m.at(-.072+i*.048,-.25,.18): m.box(-.012,-.004,-.08,.012,.004,.08,'ember',bev=0)
    def head():
        face(m,1.12,mat='celadon',kind='calm',lip='6d3a2a',brow='2f5a48')
        m.lathe([(.150,.045),(.165,.05),(.165,.075),(.135,.10),(.10,.165),(.045,.195),(.03,.20),(.035,.225),(.052,.25),(.035,.28),(0,.285)],'celF',seg=20,smooth=50); m.lathe([(.166,.05),(.174,.062),(.166,.075)],'gold',seg=20)
    humanoid(m,1.16,1.55,head,torso,arm=(.33,.31),leg=(.40,.42),limbm='celF',hand='celadon',sh=.235,hip=.105,neck=.47,thick=1.12)
    m.bone(15,(-.09,.10,-.13),4) # platter shield, face toward +y
    with m.at(R=rotx(-pi/2)): m.lathe([(0,.0),(.42,.0),(.50,.035),(.66,.075),(.68,.085),(.67,.095),(.49,.055),(.41,.02),(0,.02)],'porcF',seg=36,smooth=45); m.lathe([(.675,.078),(.695,.088),(.675,.10)],'gold',seg=36); m.lathe([(.0,.024),(.13,.024),(.14,.021)],'ink',seg=24); m.lathe([(.40,.0215),(.42,.024),(.43,.028)],'gold',seg=36)
    m.bone(16,(0,0,-.13),8) # ladle mace
    with m.at(R=rotx(-pi/2)): m.lathe([(0,-.20),(.025,-.19),(.02,.0),(.02,.62),(.03,.64)],'brass',seg=8); 
    with m.at(0,.76,.0): m.lathe([(0,-.16),(.10,-.13),(.16,-.02),(.165,.06),(.15,.06),(.0,-.04)],'brass',seg=16,smooth=60)
    out['warden']=m
    # ------------------------------------------------ LAMPLIGHTER (black tenmoku)
    m=MB('lamplighter')
    def torso():
        m.lathe([(0,-.06),(.07,-.05),(.085,.0),(.07,.10),(.085,.25),(.115,.38),(.10,.44),(.05,.47),(.035,.48),(.03,.56),(0,.56)],'tenF',seg=18,ell=.8,smooth=75)
        m.lathe([(.10,.44),(.19,.40),(.24,.33),(.235,.325),(.17,.37),(.09,.41)],'tenm',seg=20,smooth=60); m.lathe([(.236,.322),(.244,.33),(.238,.338)],'gold',seg=20)
    def head():
        with m.at(0,0,-.10):
            m.lathe([(0,0),(.05,.0),(.06,.02),(.10,.06)],'brass',seg=6,smooth=10); m.lathe([(.082,.062),(.115,.25)],'amber',seg=6,smooth=10); m.lathe([(0,.10),(.03,.11),(.035,.15),(.0,.21)],'emberw',seg=8,smooth=80)
            for i in range(6): a=i*pi/3; m.tube([(.098*math.cos(a),.098*math.sin(a),.06),(.13*math.cos(a),.13*math.sin(a),.255)],.008,'brass',seg=4)
            m.lathe([(.15,.25),(.16,.262),(.10,.34),(.04,.37),(.03,.41),(.045,.43),(0,.46)],'tenm',seg=6,smooth=10); m.lathe([(.152,.25),(.166,.256),(.158,.268)],'gold',seg=6,smooth=10)
    humanoid(m,1.0,.72,head,torso,arm=(.46,.44),leg=(.70,.74),limbm='tenF',hand='tenm',sh=.215,hip=.10,neck=.50,thick=.86)
    m.bone(15,(0,0,-.10),8)
    with m.at(R=rotx(-pi/2)):
        m.lathe([(0,-.45),(.02,-.44),(.017,.0),(.017,.75),(.03,.77),(.03,.80),(.014,.82),(.012,1.15),(.022,1.16),(.022,1.19),(0,1.19)],'brass',seg=8); m.lathe([(0,.40),(.045,.41),(.045,.56),(0,.57)],'glass',seg=10); m.tube([(0,.0,.38),(0,.06,.42),(0,.06,.56),(0,.0,.60)],.008,'brass',seg=5)
    m.box(-.014,-.42,-.10,.014,-.22,.02,'walnut',bev=.008); out['lamplighter']=m
    # ------------------------------------------------ MATRON (bell)
    m=MB('matron'); m.bone(0,(0,0,.95))
    pr=[(.0,.12),(.12,.11),(.17,.03),(.26,-.14),(.38,-.38),(.50,-.66),(.60,-.84),(.63,-.90),(.60,-.905),(.36,-.36),(.0,-.05)]; m.lathe(pr,'porcF',seg=32,smooth=60,tint='ffe9e2'); m.lathe([(.602,-.845),(.625,-.82),(.632,-.86),(.61,-.88)],'gold',seg=32); m.lathe([(.265,-.150),(.275,-.14),(.262,-.12)],'gold',seg=32)
    for i in range(12):
        a=i*pi/6
        with m.at(.565*math.cos(a),.565*math.sin(a),-.735): m.lathe([(0,-.035),(.030,0),(0,.035)],'gold',seg=6)
    with m.at(0,0,-.55): m.lathe([(0,-.10),(.10,-.02),(.11,.06),(0,.2)],'ember',seg=12,smooth=80)
    m.bone(1,(0,0,.12),0); m.lathe([(0,-.04),(.10,-.04),(.115,.02),(.10,.07),(.15,.20),(.165,.28),(.13,.35),(.06,.385),(.045,.40),(.04,.47),(0,.47)],'porcF',seg=20,ell=.8,smooth=75,tint='ffe9e2'); ruff(m,.19,.40,14)
    m.bone(2,(0,.01,.62),1); face(m,1.0,lip='a3262a',brow='8a4a2a',mouth=True)
    m.lathe([(.108,.02),(.15,.05),(.19,.13),(.17,.22),(.09,.27),(0,.28)],'porcB',seg=22,smooth=60,tint='ffe9e2'); m.lathe([(.150,.045),(.160,.055),(.152,.066)],'gold',seg=22)
    for i,sg in ((3,-1),(6,1)):
        m.bone(i,(sg*.205,0,.32),1); limb(m,.29,.070,.075,.045,'porcF'); m.bone(i+1,(0,0,-.29),i); limb(m,.27,.05,.055,.032,'porcF'); m.bone(i+2,(0,0,-.27),i+1); dollhand(m,sg,1.1,'porc','open')
    m.bone(15,(0,-.16,.62),1) # halo of gold needles
    for i in range(14):
        a=i*2*pi/14; c,s_=math.cos(a),math.sin(a); m.tube([(c*.20,0,s_*.20),(c*.36,0,s_*.36)],[.010,.002],'gold',seg=5)
    with m.at(R=rotx(pi/2)): m.lathe([(.195,-.01),(.21,0),(.195,.01),(.185,0),(.195,-.01)],'gold',seg=28)
    out['matron']=m
    # ------------------------------------------------ TUREEN
    m=MB('tureen'); m.bone(0,(0,0,.42))
    m.lathe([(0,-.16),(.12,-.16),(.13,-.13),(.22,-.10),(.30,.0),(.31,.08),(.33,.10),(.33,.125),(.29,.125),(.26,.0),(0,-.09)],'porcF',seg=26,ell=.82,smooth=55); m.lathe([(.332,.098),(.343,.112),(.332,.127)],'gold',seg=26,ell=.82); m.lathe([(0,-.02),(.26,.03),(0,.10)],'ember',seg=16,ell=.8)
    for sg in (-1,1): m.tube([(sg*.29,0,.0),(sg*.38,0,.0),(sg*.42,0,.05),(sg*.38,0,.09),(sg*.31,0,.08)],.017,'gold',seg=6)
    for sg in (-1,1):
        with m.at(sg*.085,.235,.02): m.lathe([(0,-.032),(.032,0),(0,.032)],'ember',seg=8,smooth=80)
    m.bone(1,(0,-.20,.125),0)
    with m.at(0,.20,0): m.lathe([(.325,.0),(.33,.015),(.29,.07),(.17,.13),(.06,.155),(.035,.165),(.03,.19),(.055,.21),(.05,.24),(0,.255)],'porcF',seg=26,ell=.82,smooth=60); m.lathe([(.28,.068),(.292,.075),(.27,.088)],'gold',seg=26,ell=.82)
    for i in range(6):
        sg=-1 if i<3 else 1; y=(.17,0,-.17)[i%3]; m.bone(2+i*2,(sg*.23,y,-.05),0); m.tube([(0,0,0),(sg*.11,0,.10),(sg*.22,0,.12)],[.024,.026,.018],'porc',seg=7); m.lathe([(0,-.03),(.03,0),(0,.03)],'gold',seg=7,smooth=80)
        m.bone(3+i*2,(sg*.22,0,.12),2+i*2); m.lathe([(0,-.022),(.022,0),(0,.022)],'gold',seg=7,smooth=80); m.tube([(0,0,0),(sg*.05,0,-.10),(sg*.06,0,-.36),(sg*.055,0,-.49)],[.018,.024,.014,.004],'ink',seg=7)
    out['tureen']=m
    # ------------------------------------------------ SERAPH
    m=MB('seraph'); m.bone(0,(0,0,0)); face(m,1.5,mouth=True,lip='a3262a'); 
    with m.at(0,-.06,0,R=rotx(-pi/2)): m.lathe([(.18,-.02),(.23,0),(.235,.02),(.20,.03)],'gold',seg=26,smooth=60)
    for i in range(18):
        a=i*pi/9; c,s_=math.cos(a),math.sin(a); m.tube([(c*.22,-.05,s_*.24),(c*.36,-.06,s_*.38)],[.012,.002],'gold',seg=5)
    for i in range(6):
        sg=-1 if i<3 else 1; k=i%3; m.bone(1+i,(sg*.17,-.05,.12-.13*k),0); L=(.80,.70,.52)[k]; el=(.55,.05,-.5)[k]
        for f in range(6):
            a=el+(.42-.17*f)*(.9 if k<2 else .7); l=L*(1-.10*abs(f-1.2)); d=np.array([sg*math.cos(a),0,math.sin(a)]); q=np.array([-d[2],0,d[0]]); y=-.012*f
            m.grid(lambda u,v:tuple(d[j]*l*(.08+.92*u)+q[j]*(v-.5)*.19*np.sin(np.clip(u*.88+.12,0,1)*pi)**.6*(1 if j!=1 else 0)+(y-.035*(1-(2*v-1)**2) if j==1 else 0) for j in range(3)),6,3,'porcF' if f%2 else 'porcB',two=True)
        m.lathe([(0,-.04),(.04,0),(0,.04)],'gold',seg=8,smooth=80)
    out['seraph']=m
    # ------------------------------------------------ THE NINTH (boss), kintsugi giant, waist up; real scale x5.2
    m=MB('ninth'); 
    def torso():
        m.lathe([(0,-.05),(.13,-.05),(.15,.0),(.135,.07),(.18,.19),(.235,.30),(.21,.39),(.10,.43),(.06,.44),(.055,.50),(0,.50)],'porcF',seg=36,ell=.72,smooth=75)
        for z,r in ((.0,.153),(.385,.213)): m.lathe([(r,z-.010),(r*1.04,z),(r,z+.010)],'gold',seg=36,ell=.72)
        with m.at(0,.118,.20,R=rotx(-pi/2)): m.lathe([(.115,-.03),(.115,.045),(.088,.045),(.088,.0)],'iron',seg=20,smooth=30); m.lathe([(0,.0),(.09,.002)],'ember',seg=20)
        for sg in (-1,1):
            with m.at(sg*.27,0,.36): m.lathe([(0,.085),(.06,.07),(.10,.02),(.10,-.02),(.09,-.025)],'coat',seg=18,smooth=70); m.lathe([(.101,-.02),(.107,-.01),(.101,.0)],'gold',seg=18)
        r=np.random.default_rng(3)
        for i in range(9):
            a=r.random()*2*pi; z=.05+.3*r.random(); P=[]
            for k in range(5): R=np.interp(z,[-.05,.0,.07,.19,.30,.39],[.13,.15,.135,.18,.235,.21])+.001; P.append((R*math.cos(a),R*math.sin(a)*.72,z)); a+=(r.random()-.5)*.5; z=np.clip(z+(r.random()-.5)*.12,0,.38)
            m.tube(P,.0032,'gold',seg=4)
    def head():
        face(m,1.05,mouth=True,lip='a3262a',brow='17306e',target=9000)
        for i in range(11):
            a=-.3+(pi+.6)*i/10; c,s_=math.cos(a),math.sin(a); h=.20 if i%2==0 else .13
            with m.at(c*.105,-.02+.0*s_,s_*.115+.03,R=roty(pi/2-a)): m.lathe([(.022,0),(.018,h*.5),(.024,h*.55),(.012,h*.8),(0,h)],'gold',seg=8); m.lathe([(0,h),(.010,h+.012),(0,h+.05)],'emberw',seg=6,smooth=80)
        m.tube([(.045,.112,.0),(.055,.105,-.03),(.045,.103,-.055),(.06,.085,-.09)],.0022,'gold',seg=4); m.tube([(-.02,.112,.07),(-.05,.098,.085),(-.055,.075,.12),(-.04,.045,.15)],.0022,'gold',seg=4)
    humanoid(m,1.0,1.0,head,torso,legs=False,arm=(.36,.36),sh=.30,neck=.46,pose='open',thick=1.15)
    m.bone(9,(0,.17,.20),1); 
    with m.at(R=rotx(-pi/2)): m.lathe([(0,.0),(.105,.0),(.11,.012),(.10,.022),(.05,.028),(0,.03)],'gold',seg=22,smooth=40); 
    for i in range(6):
        with m.at(0,.0,0,R=roty(i*pi/3)): m.box(-.006,.022,.02,.006,.034,.09,'iron',bev=.002)
    out['ninth']=m
    return out
if __name__=='__main__':
    t=time.time(); M=models()
    import weapons; M.update(weapons.models())
    blob=[];off=0;hd={}
    def put(a):
        global off
        d=np.ascontiguousarray(a).tobytes(); d+=b'\0'*(-len(d)%4); r=off; blob.append(d); off+=len(d); return r
    for name,m in M.items():
        P=np.concatenate([o[0] for o in m.out]);N=np.concatenate([o[1] for o in m.out]);U=np.concatenate([o[3] for o in m.out]);T=np.concatenate([o[4] for o in m.out]);A=np.concatenate([o[5] for o in m.out]);B=np.concatenate([o[6] for o in m.out]); F=[];b=0
        for o in m.out: F.append(o[2]+b); b+=len(o[0])
        F=np.concatenate(F)
        # rest pose for AO
        nb=max(m.joints)+1; J=np.zeros((nb,3)); par=[-1]*nb
        for i in range(nb):
            if i in m.joints: J[i]=m.joints[i][0]; par[i]=m.joints[i][1]
        W=np.zeros((nb,3))
        for i in sorted(m.joints,key=lambda i:(i in(15,16),i)): 
            p=par[i]; W[i]=J[i]+(W[p] if p>=0 else 0)
        PW=P+W[B]; size=np.ptp(PW,axis=0).max(); R=min(.22,size*.18); bv=BVHTree.FromPolygons(PW.tolist(),F.tolist()); rg=np.random.default_rng(1); D=rg.standard_normal((20,3)); D/=np.linalg.norm(D,axis=1,keepdims=True); ao=np.ones(len(P))
        for i in range(len(P)):
            n=N[i]; h=0; o=Vector(PW[i]+n*.004)
            for d in D:
                q=d+n*1.02; q/=np.linalg.norm(q)+1e-9; x=bv.ray_cast(o,Vector(q),R)
                if x[0] is not None: h+=1-x[3]/R*.6
            ao[i]=1-h/len(D)
        ao=np.clip(ao*1.15,.12,1); em=A[:,2]>.3; ao[em]=1; T=T*ao[:,None]
        s=np.abs(P).max()/32000; g=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1)
        hd[name]=dict(n=len(P),ni=F.size,s=float(s),p=put(np.c_[np.round(g(P)/s),B].astype(np.int16)),nr=put(np.c_[np.round(g(N)*127),np.zeros(len(P))].astype(np.int8)),uv=put(np.round(U*1024).clip(-32767,32767).astype(np.int16)),c=put(np.c_[np.sqrt(np.clip(T,0,1))*255+.5,np.full(len(P),255)].astype(np.uint8)),a=put((np.clip(A,0,1)*255+.5).astype(np.uint8)),i=put(F.ravel().astype(np.uint16 if len(P)<65536 else np.uint32)),i32=len(P)>=65536,
            joints=[[float(J[i][0]),float(J[i][2]),float(-J[i][1])] for i in range(nb)],par=par,meta=getattr(m,'extra',{}))
        print(name,len(P),'v',F.size//3,'t',nb,'bones',round(time.time()-t,1),flush=True)
    j=json.dumps(hd).encode(); j+=b' '*(-len(j)%4); z=gzip.compress(struct.pack('<I',len(j))+j+b''.join(blob),9); open('assets/models.bin','wb').write(z); print('models',len(z)//1024,'KB')
