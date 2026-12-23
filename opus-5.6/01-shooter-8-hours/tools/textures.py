# Procedural tileable material layers -> assets/tex/a_NN.webp (albedo) and n_NN.webp (stacked nx, ny, rough)
import numpy as np, os, sys, json
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from PIL import Image
N=1024
R=np.random.default_rng(7)
yy,xx=np.mgrid[0:N,0:N].astype(np.float32)/N
def fbm(beta=2.0,lo=1,hi=400,seed=0,ax=1,ay=1):
    r=np.random.default_rng(seed)
    f=np.fft.fftfreq(N)*N
    fx,fy=np.meshgrid(f*ax,f*ay)
    k=np.sqrt(fx*fx+fy*fy); k[0,0]=1
    amp=np.where((k>=lo)&(k<=hi),k**(-beta/2-0.5),0); amp[0,0]=0
    ph=np.fft.fft2(r.standard_normal((N,N)))
    n=np.real(np.fft.ifft2(ph*amp)); n-=n.mean(); n/=n.std()+1e-9
    return n.astype(np.float32)
def n01(n,k=2.2): return np.clip(n/(2*k)+.5,0,1)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def blur(a,s): return ndi.gaussian_filter(a,s,mode='wrap')
def warp(a,dx,dy):
    return ndi.map_coordinates(a,[(yy*N+dy)%N,(xx*N+dx)%N],order=1,mode='wrap')
def worley(pts,k=2):
    t=cKDTree(pts%1.0,boxsize=1.0)
    d,i=t.query(np.stack([xx.ravel(),yy.ravel()],1),k=k,workers=4)
    return d.reshape(N,N,k).astype(np.float32),i.reshape(N,N,k)
def jgrid(nx,ny,j=.8,seed=0,off=0):
    r=np.random.default_rng(seed); g=[]
    for y in range(ny):
        for x in range(nx):
            g.append(((x+.5+(r.random()-.5)*j+(off if y%2 else 0))/nx,(y+.5+(r.random()-.5)*j)/ny))
    return np.array(g)%1.0
def rnd(ids,seed=0,n=99999): return np.random.default_rng(seed).random(n).astype(np.float32)[ids%n]
def mix(a,b,t):
    a=np.asarray(a,np.float32); b=np.asarray(b,np.float32)
    if a.ndim==1: a=a[None,None]
    if b.ndim==1: b=b[None,None]
    return a+(b-a)*t[...,None]
def col(h): return np.array([int(h[i:i+2],16)/255 for i in (0,2,4)],np.float32)
def bricks(nx,ny,mort,offs=.5,jit=0.0,seed=0,wob=0.0):
    u=xx*nx; v=yy*ny
    if wob: 
        u=u+fbm(2.5,2,40,seed+5)*wob; v=v+fbm(2.5,2,40,seed+6)*wob
    row=np.floor(v).astype(int)%ny
    r=np.random.default_rng(seed); ro=(np.arange(ny)%2)*offs+r.random(ny)*jit
    u=u+ro[row]; c=np.floor(u).astype(int)%nx
    fu=u-np.floor(u); fv=v-np.floor(v)
    dx=np.minimum(fu,1-fu)/nx; dy=np.minimum(fv,1-fv)/ny
    d=np.minimum(dx,dy) # distance to edge in uv units
    return d,(row*nx+c).astype(int),fu,fv
OUT={}
def save(i,name,alb,h,rough,strength,size,metal=0.0):
    """strength: height range in metres; size: tile size metres"""
    px=size/N
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*strength/(2*px)
    gy=(np.roll(h,-1,0)-np.roll(h,1,0))*strength/(2*px)
    nx,ny=-gx,gy; l=np.sqrt(nx*nx+ny*ny+1); nx/=l; ny/=l
    os.makedirs('assets/tex',exist_ok=True)
    alb=np.clip(alb,0,1)
    Image.fromarray((alb*255+.5).astype(np.uint8)).save(f'assets/tex/a_{i:02d}.webp',quality=76,method=6)
    st=np.concatenate([nx*.5+.5,ny*.5+.5,np.clip(np.broadcast_to(rough,(N,N)),0,1)],0)
    Image.fromarray((np.clip(st,0,1)*255+.5).astype(np.uint8)).save(f'assets/tex/n_{i:02d}.webp',quality=62,method=6)
    lin=np.where(alb<=.04045,alb/12.92,((alb+.055)/1.055)**2.4)
    OUT[i]=dict(name=name,size=size,mean=[float(x) for x in lin.reshape(-1,3).mean(0)],metal=metal)
def cracks(seed,nc,width,brk=0.0):
    d,_=worley(jgrid(nc,nc,.95,seed)); e=d[...,1]-d[...,0]
    e=warp(e,fbm(2.4,3,60,seed+1)*6,fbm(2.4,3,60,seed+2)*6)
    c=1-ss(0,width,e)
    return c*ss(brk-.4,brk+.4,fbm(2.2,1,8,seed+3))
L={}
def layer(i):
    def d(f): L[i]=f; return f
    return d
@layer(0)
def plaster():
    big=fbm(2.6,1,12,1); mid=fbm(2.0,6,90,2); fine=fbm(1.2,60,400,3)
    trow=warp(fbm(2.0,6,140,4,ax=.35),mid*14,big*18)
    h=n01(trow)*.55+n01(mid)*.3+n01(fine)*.12
    cr=cracks(11,5,.006,.7)
    c=mix(col('efe6d6'),col('f7f1e6'),n01(big)); c=mix(c,col('d9c9ae'),ss(.7,2.4,fbm(2.2,2,30,9))*.45)
    c=c*(1-.06*n01(-trow))[...,None]; c=mix(c,col('8f7d66'),cr*.55)
    save(0,'plaster',c,h-cr*.5,.82+.08*n01(fine),.010,3.0)
@layer(1)
def plasterold():
    big=fbm(2.4,1,10,21); mid=fbm(2.0,5,120,22); fine=fbm(1.1,60,400,23)
    peel=ss(-.05,.03,big+mid*.35-1.15)
    d,ids,fu,fv=bricks(9,24,.004,.5,.0,3,.05)
    m=ss(.002,.007,d); br=mix(col('b89d80'),mix(col('a5583c'),col('c47a55'),rnd(ids,4)),m)
    br=br*(.82+.3*n01(mid))[...,None]
    c=mix(col('e6d7bf'),col('f2e8d8'),n01(big)); c=mix(c,col('bfa888'),ss(.4,2,mid)*.4)
    edge=ss(0,.5,peel)*(1-ss(.5,1,peel))
    c=mix(c,br,peel); c=mix(c,col('8c7760'),edge*.5)
    h=(1-peel)*(.75+.12*n01(mid)+.05*n01(fine))+peel*(m*.35+.08*n01(mid))
    save(1,'plasterold',c,h,.85+.06*n01(fine),.022,3.0)
@layer(2)
def paving():
    # irregular limestone slabs
    r=np.random.default_rng(5); 
    d,ids,fu,fv=bricks(4,6,.004,.5,.6,8,.035)
    m=ss(.0025,.009,d); mid=fbm(2,5,140,32); fine=fbm(1.0,80,450,33); big=fbm(2.4,1,8,34)
    t=rnd(ids,3); 
    c=mix(col('cbb994'),col('e2d5b6'),t); c=mix(c,col('b9a888'),(rnd(ids,9)>.82)*.7)
    c=c*(.86+.2*n01(mid)+.06*n01(fine))[...,None]
    c=mix(col('75664e'),c,m); c=mix(c,col('8a7a5e'),ss(.6,2.2,big)*.35)
    pits=ss(1.6,2.4,fbm(1.4,40,260,35))
    h=m*(.7+.15*t+.12*n01(mid))-pits*.12*m+.03*n01(fine)
    save(2,'paving',c,h,.72-.18*m*n01(big)+.1*n01(fine),.020,2.4)
@layer(3)
def cobbles():
    d,i=worley(jgrid(14,14,.55,41)); e=d[...,1]-d[...,0]
    m=ss(.002,.020,e); dome=np.sqrt(np.clip(1-(d[...,0]/.055)**2,0,1))
    t=rnd(i[...,0],7); mid=fbm(1.8,8,200,42)
    c=mix(col('a59a86'),col('d0c5ad'),t); c=mix(c,col('7f8790'),(rnd(i[...,0],8)>.8)*.6)
    c=c*(.85+.25*n01(mid))[...,None]; c=mix(col('5d5241'),c,m)
    save(3,'cobbles',c,m*(.35+.6*dome)+.06*n01(mid),.62+.25*(1-m),.032,2.0)
@layer(4)
def terracotta():
    d,ids,fu,fv=bricks(8,8,.003,0,0,3)
    m=ss(.0018,.005,d); mid=fbm(2,4,160,52); big=fbm(2.4,1,9,53); t=rnd(ids,13)
    c=mix(col('a9573a'),col('cf8256'),t); c=mix(c,col('dca27c'),ss(.3,2,mid)*.35); c=mix(col('8e7a66'),c,m)
    c=c*(.88+.18*n01(big))[...,None]
    save(4,'terracotta',c,m*(.8+.12*t)+.08*n01(mid),.5+.3*(1-m)+.12*n01(mid),.008,2.4)
def motif(fu,fv,kind):
    x=np.abs(fu-.5)*2; y=np.abs(fv-.5)*2; r=np.sqrt(x*x+y*y); a=np.arctan2(fv-.5,fu-.5)
    aa=.02
    if kind==0:   # star flower with corner quarters
        p=ss(.0,aa*2,(.50+.20*np.cos(a*8))-r)*1.0; p=np.maximum(p*ss(.0,aa*2,r-(.20+.08*np.cos(a*8))),ss(0,aa*2,.12-r))
        cr=np.sqrt((x-1)**2+(y-1)**2); q=ss(0,aa*2,.42-cr)*ss(0,aa*2,cr-.30)+ss(0,aa*2,.18-cr); return np.clip(p+q,0,1)
    if kind==1:   # diamond lattice
        s=x+y; return np.clip(ss(0,.03,.06-np.abs(s-1))+ss(0,.03,.30-s)+ss(0,.03,.05-np.abs(s-.55)),0,1)
    if kind==2:   # interlocked circles
        c1=np.abs(np.sqrt((x-1)**2+y**2)-.86); c2=np.abs(np.sqrt(x**2+(y-1)**2)-.86); return np.clip(ss(0,.03,.07-c1)+ss(0,.03,.07-c2)+ss(0,.03,.14-r),0,1)
    leaf=np.abs(np.sin(a*2)); return np.clip(ss(0,.03,leaf*.95-r)*ss(0,.03,r-leaf*.55)+ss(0,.03,.1-r)+ss(0,.03,.05-np.abs(np.maximum(x,y)-.93)),0,1)
@layer(5)
def azulejo():
    d,ids,fu,fv=bricks(8,8,.002,0,0,3)
    m=ss(.0012,.0032,d); wash=n01(fbm(1.8,6,120,61)); t=rnd(ids,14); p=motif(fu,fv,0)
    base=mix(col('eef0ea'),col('dfe6e6'),t); ink=mix(col('16397f'),col('3565b8'),wash*.8+t*.2)
    c=mix(base,ink,p*(.82+.18*wash)); c=mix(col('9b9484'),c,m); cr=cracks(63,22,.0016,.8); c=mix(c,col('9c8f78'),cr*.35)
    save(5,'azulejo',c,m*.9+.05*t,.16+.6*(1-m)+.1*wash,.004,1.6)
@layer(6)
def brick():
    d,ids,fu,fv=bricks(8,24,.004,.5,.0,3,.03)
    m=ss(.0018,.006,d); mid=fbm(1.9,5,220,72); big=fbm(2.4,1,8,73); t=rnd(ids,15)
    c=mix(col('a9634a'),col('cf8e6c'),t); c=mix(c,col('7a5448'),(rnd(ids,16)>.86)*.7); c=mix(c,col('e2b592'),ss(1,2.4,mid)*.4)
    c=mix(col('c2b199'),c,m); c=c*(.80+.3*n01(big))[...,None]
    save(6,'brick',c,m*(.65+.25*t)+.14*n01(mid),.86,.016,2.0)
@layer(7)
def ashlar():
    d,ids,fu,fv=bricks(3,6,.005,.5,.0,5,.012)
    m=ss(.002,.011,d); mid=fbm(1.9,4,200,82); big=fbm(2.4,1,8,83); t=rnd(ids,17); fine=fbm(1,80,450,84)
    pits=ss(1.5,2.3,fbm(1.3,30,200,85))
    c=mix(col('d8c7a2'),col('ebdfc4'),t); c=c*(.86+.2*n01(mid))[...,None]; c=mix(c,col('a8926c'),pits*.6); c=mix(col('8b7a5d'),c,m); c=mix(c,col('b49c74'),ss(.5,2.2,big)*.35)
    save(7,'ashlar',c,m*(.7+.12*t)+.16*n01(mid)-pits*.15+.03*n01(fine),.84,.022,2.4)
def planks(i,name,n,c0,c1,gap,seed,rough,paint=None,st=.006,size=2.0):
    d,ids,fu,fv=bricks(1,n,.003,.0,1.0,seed); 
    row=ids; v=yy*n; fv=v-np.floor(v); ed=np.minimum(fv,1-fv)/n
    m=ss(.001,.004,ed); g=fbm(2.0,3,420,seed+1,ax=5.0,ay=.35)
    g2=warp(g,0,fbm(2.4,1,14,seed+2)*8); t=rnd(row,seed+3); mid=fbm(2,3,60,seed+4)
    c=mix(c0,c1,np.clip(n01(g2)*.6+t*.4,0,1)); c=c*(.8+.3*t)[...,None]
    knots=ss(2.1,2.6,fbm(2.2,8,30,seed+6)); c=mix(c,c0*.5,knots*.6)
    if paint is not None:
        k=ss(-1.1,-.6,fbm(1.8,3,160,seed+7,ax=2.2,ay=.7)+.55); c=mix(c,paint*(.88+.16*n01(mid))[...,None],k*.95); h=m*(.7+.12*n01(g2)+.12*k)
    else: h=m*(.7+.3*n01(g2))
    c=mix(col('241a12'),c,m)
    save(i,name,c,h,rough+.1*n01(g2),st,size)
@layer(8)
def painted(): planks(8,'paintwood',12,col('8d7257'),col('b79b7b'),.003,90,.62,paint=col('ece8df'))
@layer(9)
def wood(): planks(9,'wood',9,col('735840'),col('b2926e'),.003,100,.74)
@layer(10)
def roof():
    nx,ny=8,6
    u=xx*nx; v=yy*ny; fu=u-np.floor(u); fv=v-np.floor(v); ids=(np.floor(v).astype(int)%ny)*nx+np.floor(u).astype(int)%nx
    t=rnd(ids,18); mid=fbm(1.9,4,200,112); big=fbm(2.4,1,8,113)
    prof=np.sqrt(np.clip(1-((fu-.5)/.40)**2,0,1)); gut=.18*(1-prof)
    h=prof*.8+(1-fv)*.22+gut; lip=ss(0,.05,fv)*1.0
    c=mix(col('a34f33'),col('d58a5c'),t); c=mix(c,col('e0b58c'),ss(.6,2.2,mid)*.45); c=mix(c,col('6b4334'),ss(.8,2.2,big)*.4)
    c=c*(.42+.58*ss(0,.55,prof))[...,None]*(.6+.4*ss(0,.10,1-fv))[...,None]
    save(10,'roof',c,h+.05*n01(mid),.84,.07,2.0)
@layer(11)
def rock():
    a=fbm(2.3,1,60,121); b=fbm(2.0,4,200,122); rid=1-np.abs(warp(fbm(2.4,2,40,123),a*20,b*8))
    str_=np.sin((yy*9+a*.12)*2*np.pi)*.5+.5; fine=fbm(1.0,80,450,124)
    h=n01(a)*.4+np.clip(rid,-1,1)*.25+str_*.12+n01(b)*.25
    c=mix(col('b7a27e'),col('e6d9bd'),np.clip(h*1.1,0,1)); c=mix(c,col('8e7a5c'),ss(.3,-1,rid)*.6); c=c*(.88+.16*n01(fine))[...,None]
    save(11,'rock',c,h,.9,.16,4.0)
@layer(12)
def metal():
    a=fbm(2.2,2,60,131); b=fbm(1.6,10,300,132); scr=fbm(1.2,20,450,133,ax=.2,ay=3)
    pat=ss(.2,1.4,a+b*.4)
    c=mix(col('b9b4ac'),col('d6d2ca'),n01(b)); c=mix(c,col('7c7468'),ss(1,2.2,scr)*.4); c=mix(c,col('8d8a80'),pat*.5)
    save(12,'metal',c,.5+.08*n01(b)-.05*pat,.36+.3*pat+.08*n01(scr),.004,1.5,1.0)
@layer(13)
def fabric():
    w=np.sin(xx*2*np.pi*170)*.5+.5; q=np.sin(yy*2*np.pi*170)*.5+.5; chk=((np.floor(xx*170)+np.floor(yy*170))%2)
    mid=fbm(2.2,2,60,141); h=chk*w+(1-chk)*q
    c=mix(col('d9d2c4'),col('f3eee4'),h)*(.9+.14*n01(mid))[...,None]
    save(13,'fabric',c,h*.25+n01(mid)*.7,.93,.004,1.0)
@layer(14)
def leaf():
    a=fbm(2.0,2,120,151); b=fbm(1.6,20,300,152)
    c=mix(col('c9d6b0'),col('ffffff'),n01(a))*(.86+.18*n01(b))[...,None]
    save(14,'leaf',c,n01(b),.55,.003,1.0)
@layer(15)
def glaze():
    a=fbm(2.4,1,20,161); cr=cracks(162,16,.0022,-.3); sp=ss(2.7,3.0,fbm(1.2,40,220,163))
    c=mix(col('eceae2'),col('f8f7f2'),n01(a)); c=mix(c,col('b7ab95'),cr*.4); c=mix(c,col('4a5a80'),sp*.5)
    save(15,'glaze',c,.5+.2*n01(a)-cr*.12,.10+.12*cr,.002,1.2)
@layer(16)
def earth():
    a=fbm(2.2,2,90,171); b=fbm(1.5,20,420,172); d,i=worley(jgrid(26,26,.95,173)); peb=ss(.012,.004,d[...,0])*(rnd(i[...,0],3)>.5)
    c=mix(col('a98a62'),col('d9bf92'),n01(a))*(.86+.2*n01(b))[...,None]; c=mix(c,col('d9ceb8'),peb*.7)
    save(16,'earth',c,n01(a)*.5+n01(b)*.2+peb*.4,.95,.024,2.4)
@layer(17)
def plain():
    a=fbm(2.2,2,60,181); b=fbm(1.4,30,420,182)
    c=(mix(col('e4e1da'),col('f4f2ec'),n01(a)))*(.96+.05*n01(b))[...,None]
    save(17,'plain',c,n01(a)*.6+n01(b)*.2,.6+.1*n01(a),.003,2.0)
@layer(18)
def subway():
    d,ids,fu,fv=bricks(8,16,.002,.5,0,3)
    m=ss(.0012,.0036,d); t=rnd(ids,19); a=fbm(2,3,60,191); drip=ss(.6,2.4,fbm(2.0,3,120,192,ax=2.5,ay=.35))
    c=mix(col('e3e6df'),col('f3f3ec'),t); c=mix(col('8d8878'),c,m); c=mix(c,col('b08d5f'),drip*.45)
    save(18,'subway',c,m*(.85+.1*t),.14+.65*(1-m)+.3*drip,.005,2.0)
@layer(19)
def slip():
    # dried, cracked clay
    d,i=worley(jgrid(11,11,.9,201)); e=d[...,1]-d[...,0]; e=warp(e,fbm(2.4,3,60,202)*5,fbm(2.4,3,60,203)*5); m=ss(.002,.012,e); curl=ss(.05,.0,e)*.3
    a=fbm(2.2,3,120,204); t=rnd(i[...,0],3)
    c=mix(col('d9cdb9'),col('efe7d8'),t)*(.9+.14*n01(a))[...,None]; c=mix(col('8f7f69'),c,m)
    save(19,'driedslip',c,m*(.6+curl)+.1*n01(a),.8,.014,2.0)
if __name__=='__main__':
    ids=[int(a) for a in sys.argv[1:]] or sorted(L)
    if os.path.exists('assets/layers.json') : OUT={int(k):v for k,v in json.load(open('assets/layers.json')).items()}
    from multiprocessing.pool import ThreadPool
    for i in ids: L[i]()
    json.dump({k:OUT[k] for k in sorted(OUT)},open('assets/layers.json','w'),indent=0)
    ims=[Image.open(f'assets/tex/a_{i:02d}.webp').resize((256,256)) for i in sorted(L)]
    n2=[Image.open(f'assets/tex/n_{i:02d}.webp').crop((0,0,1024,1024)).resize((256,256)).convert('RGB') for i in sorted(L)]
    W=Image.new('RGB',(256*10,256*4))
    for k,(a,b) in enumerate(zip(ims,n2)): W.paste(a,(256*(k%10),512*(k//10))); W.paste(b,(256*(k%10),512*(k//10)+256))
    W.save('shots/tex.jpg',quality=85)
