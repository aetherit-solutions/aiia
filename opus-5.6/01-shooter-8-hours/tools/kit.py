"""Level kit: builds geometry (numpy), collision, entities, lights. Z up, metres."""
import numpy as np, json, math
from contextlib import contextmanager
import mapbox_earcut as earcut
from shapely.geometry import Polygon, box as sbox, MultiPolygon
from shapely.ops import unary_union
LAY=json.load(open('assets/layers.json')); LN={v['name']:int(k) for k,v in LAY.items()}; LS={int(k):v['size'] for k,v in LAY.items()}
pi=math.pi
def hexc(h):
    if isinstance(h,str):
        h=h.lstrip('#'); c=np.array([int(h[i:i+2],16)/255 for i in (0,2,4)]); return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
    return np.array(h,float)
WHITE='ffffff'
def rotz(a): c,s=math.cos(a),math.sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1.]])
def rotx(a): c,s=math.cos(a),math.sin(a); return np.array([[1,0,0],[0,c,-s],[0,s,c.real]])
def roty(a): c,s=math.cos(a),math.sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
UP=np.array([[1,0,0],[0,0,-1],[0,1,0.]])  # local (x,y,z)->(x,-z,y): extrude polygons standing up; thickness goes to -y..  y'=-z
class LV:
    def __init__(s,name,seed=1):
        s.name=name; s.r=np.random.default_rng(seed)
        s.M=[np.eye(4)]; s.parts=[]; s.col=[]; s.colk=[]; s.ents=[]; s.lights=[]; s.dyn=None; s.meta={}; s.lms=1.0; s.nocol=False; s.kind=0; s.shad=True
        s.probe_boxes=[]; s.force=None
    # ---- transforms
    @contextmanager
    def at(s,x=0,y=0,z=0,yaw=0,sc=1,R=None):
        T=np.eye(4); T[:3,:3]=(rotz(math.radians(yaw)) if R is None else rotz(math.radians(yaw))@R)*sc; T[:3,3]=(x,y,z)
        s.M.append(s.M[-1]@T)
        try: yield s
        finally: s.M.pop()
    @contextmanager
    def opt(s,**k):
        old={a:getattr(s,a) for a in k}
        for a,b in k.items(): setattr(s,a,b)
        try: yield s
        finally:
            for a,b in old.items(): setattr(s,a,b)
    def W(s,p): p=np.atleast_2d(np.asarray(p,float)); M=s.M[-1]; return p@M[:3,:3].T+M[:3,3]
    def yaw(s): M=s.M[-1]; return math.degrees(math.atan2(M[1,0],M[0,0]))
    # ---- emit
    def emit(s,V,N,F,mat,tint=WHITE,uv=None,em=0,gloss=0,wind=0,cls='lm',col=True,uvrot=False,uvs=1.0,dirt=0):
        V=np.asarray(V,float); N=np.asarray(N,float); F=np.asarray(F,int).reshape(-1,3)
        if len(F)==0: return
        lay=LN[mat] if isinstance(mat,str) else mat
        if s.force: cls=s.force
        P=s.W(V); M=s.M[-1][:3,:3]; sc=np.linalg.norm(M[:,0]); Nw=N@(M/sc).T
        Nw/=np.linalg.norm(Nw,axis=1,keepdims=True)+1e-9
        p=P[F]; n=Nw[F]
        if uv is None:
            R=rotz(-math.radians(s.yaw())); q=p.reshape(-1,3)@R.T; q=q.reshape(-1,3,3)
            fn=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]); a=np.abs(fn)*np.array([1,1,1.05]); ax=a.argmax(1)
            u=np.where((ax==0)[:,None],q[...,1],q[...,0]); v=np.where((ax==2)[:,None],q[...,1],q[...,2])
            sg=np.sign(np.take_along_axis(fn,ax[:,None],1)); 
            u=np.where((ax==0)[:,None],u*sg,np.where((ax==1)[:,None],-u*sg,u))
            if uvrot: u,v=v,u
            t=np.stack([u,v],-1)/LS[lay]*uvs
            for q in range(6): # keep uvs small: they are stored in 16 bits
                w=(ax==q//2)&((sg[:,0]>0)==(q%2==1))
                if w.any(): t[w]-=np.floor(t[w].reshape(-1,2).min(0))
        else: t=np.asarray(uv,float)[F]/LS[lay]*uvs
        m=len(F); 
        tc=np.asarray(tint,float) if not isinstance(tint,str) else hexc(tint)
        if lay==LN['brick']: tc=np.clip(1-(1-np.asarray(tc,float))*np.array([.55,.42,.36]),0,1) # brick texture is already red
        if lay==LN['wood']: tc=np.clip(tc*1.18,0,1)
        if tc.ndim==2: tc=tc[F]
        else: tc=np.broadcast_to(tc,(m,3,3))
        def b(a): 
            a=np.asarray(a,float); return a[F] if a.ndim==1 else np.full((m,3),float(a))
        s.parts.append(dict(p=p,n=n,uv=t,lay=lay,tint=tc,par=np.stack([b(em),b(gloss),b(wind),b(dirt)],-1),cls=cls,dyn=s.dyn,lms=s.lms,shad=s.shad))
        if col and not s.nocol and s.dyn is None: s.col.append(p); s.colk.append(np.full(m,s.kind))
    # ---- collision only
    def cbox(s,x0,y0,z0,x1,y1,z1):
        V=np.array([[x,y,z] for z in (z0,z1) for y in (y0,y1) for x in (x0,x1)],float)
        F=np.array([[0,2,1],[1,2,3],[4,5,6],[5,7,6],[0,1,4],[1,5,4],[2,6,3],[3,6,7],[0,4,2],[2,4,6],[1,3,5],[3,7,5]])
        s.col.append(s.W(V)[F]); s.colk.append(np.full(12,s.kind))
    def cquad(s,a,b,c,d):
        V=s.W([a,b,c,d]); s.col.append(V[np.array([[0,1,2],[0,2,3]])]); s.colk.append(np.full(2,s.kind))
    # ---- primitives
    def box(s,x0,y0,z0,x1,y1,z1,mat,tint=WHITE,bev=.015,skip='',cls=None,col=True,**k):
        lo=np.array([min(x0,x1),min(y0,y1),min(z0,z1)],float); hi=np.array([max(x0,x1),max(y0,y1),max(z0,z1)],float)
        d=hi-lo; b=min(bev,d.min()*.45)
        if cls is None: cls='vl' if d.max()<1.3 or np.sort(d)[1]<.22 else 'lm'
        V=[];N=[];F=[]
        names={(0,0):'w',(0,1):'e',(1,0):'s',(1,1):'n',(2,0):'b',(2,1):'t'}
        def vid(c,ax): # corner c (0/1 x3), on face ax
            q=np.where(np.array(c)==1,hi-b,lo+b); q[ax]=hi[ax] if c[ax] else lo[ax]; n=np.zeros(3); n[ax]=1 if c[ax] else -1; return q,n
        def add(vs,out):
            i=len(V); 
            for q,n in vs: V.append(q); N.append(n)
            a=np.cross(vs[1][0]-vs[0][0],vs[2][0]-vs[0][0]); fl=a@out<0
            for j in range(1,len(vs)-1): F.append([i,i+j+1,i+j] if fl else [i,i+j,i+j+1])
        for ax in range(3):
            for sd in (0,1):
                if names[(ax,sd)] in skip: continue
                o=[a for a in range(3) if a!=ax]; vs=[]
                for u,v in ((0,0),(1,0),(1,1),(0,1)):
                    c=[0,0,0]; c[ax]=sd; c[o[0]]=u; c[o[1]]=v; vs.append(vid(c,ax))
                if cls=='vl' and d.max()>1.6 or (cls=='vl' and s.dyn and d.max()>1.6): s._sub(V,N,F,vs,ax,sd)
                else: 
                    out=np.zeros(3); out[ax]=1 if sd else -1; add(vs,out)
        if b>.0003:
            for ax in range(3):
                o=[a for a in range(3) if a!=ax]
                for u in (0,1):
                    for v in (0,1):
                        if names[(o[0],u)] in skip or names[(o[1],v)] in skip: continue
                        c0=[0,0,0]; c0[ax]=0; c0[o[0]]=u; c0[o[1]]=v; c1=list(c0); c1[ax]=1
                        out=np.zeros(3); out[o[0]]=u*2-1; out[o[1]]=v*2-1
                        add([vid(c0,o[0]),vid(c1,o[0]),vid(c1,o[1]),vid(c0,o[1])],out)
            for c in np.ndindex(2,2,2):
                if any(names[(a,c[a])] in skip for a in range(3)): continue
                add([vid(c,0),vid(c,1),vid(c,2)],np.array(c)*2.-1)
        s.emit(V,N,F,mat,tint,cls=cls,col=False,**k)
        if col and not s.nocol and s.dyn is None: s.cbox(*lo,*hi)
        if s.dyn is not None and col: s.dyn['boxes'].append([*map(float,s.W(lo)[0]),*map(float,s.W(hi)[0])])
    def _sub(s,V,N,F,vs,ax,sd):
        P=[v[0] for v in vs]; n=vs[0][1]; nu=max(1,int(np.linalg.norm(P[1]-P[0])/.9)); nv=max(1,int(np.linalg.norm(P[3]-P[0])/.9)); i=len(V)
        for a in range(nv+1):
            for b in range(nu+1): V.append(P[0]+(P[1]-P[0])*b/nu+(P[3]-P[0])*a/nv); N.append(n)
        fl=np.cross(P[1]-P[0],P[3]-P[0])@n<0
        for a in range(nv):
            for b in range(nu):
                q=i+a*(nu+1)+b; t=[[q,q+1,q+nu+2],[q,q+nu+2,q+nu+1]]
                F.extend([[x[0],x[2],x[1]] if fl else x for x in t])
    def poly(s,P,z0,z1,mat,tint=WHITE,side=None,sidetint=None,bev=.02,frame=None,caps='tb',back=None,cls='lm',col=True,smooth=40,sidekw={},**k):
        """extrude shapely polygon (local xy) from z0 to z1; frame = 3x3 mapping local->current"""
        if isinstance(P,(list,tuple,np.ndarray)): P=Polygon(P)
        geoms=list(P.geoms) if isinstance(P,MultiPolygon) else [P]
        fr=np.eye(3) if frame is None else frame
        for g in geoms:
            if g.is_empty or g.area<1e-5: continue
            rings=[np.array(g.exterior.coords)[:-1]]+[np.array(i.coords)[:-1] for i in g.interiors]
            def area(r): return .5*np.sum(r[:,0]*np.roll(r[:,1],-1)-np.roll(r[:,0],-1)*r[:,1])
            rings=[r if (area(r)>0)==(i==0) else r[::-1] for i,r in enumerate(rings)]
            inner=[];sideV=[];sideN=[];sideF=[];chV=[];chN=[];chF=[]
            b=min(bev,(z1-z0)*.4); nv=0; nc=0
            for r in rings:
                e=np.roll(r,-1,0)-r; L=np.linalg.norm(e,axis=1); n=np.stack([e[:,1],-e[:,0]],1)/L[:,None]; pn=np.roll(n,1,0)
                dt=(n*pn).sum(1); of=(n+pn)/np.maximum(1+dt,.35)[:,None]; ins=r-of*b; inner.append(ins)
                sm=dt>math.cos(math.radians(smooth)); av=n+pn; av/=np.linalg.norm(av,axis=1,keepdims=True)+1e-9
                n0=np.where(sm[:,None],av,n); n1=np.where(np.roll(sm,-1)[:,None],np.roll(av,-1,0),n); q=np.roll(r,-1,0); iq=np.roll(ins,-1,0); m=len(r)
                bt=b if 't' in caps else 0; bb=b if 'b' in caps else 0
                vs=np.stack([np.c_[r,np.full(m,z0+bb)],np.c_[q,np.full(m,z0+bb)],np.c_[q,np.full(m,z1-bt)],np.c_[r,np.full(m,z1-bt)]],1).reshape(-1,3)
                ns=np.stack([np.c_[n0,np.zeros(m)],np.c_[n1,np.zeros(m)],np.c_[n1,np.zeros(m)],np.c_[n0,np.zeros(m)]],1).reshape(-1,3)
                f=(np.arange(m)*4)[:,None,None]+np.array([[0,1,2],[0,2,3]])
                sideV.append(vs); sideN.append(ns); sideF.append(f.reshape(-1,3)+nv); nv+=4*m
                if b>.002:
                    for top in (1,0):
                        if ('t' if top else 'b') not in caps: continue
                        zs,zc,zz=(z1-b,z1,1.) if top else (z0+b,z0,-1.)
                        vv=np.stack([np.c_[r,np.full(m,zs)],np.c_[q,np.full(m,zs)],np.c_[iq,np.full(m,zc)],np.c_[ins,np.full(m,zc)]],1).reshape(-1,3)
                        cn=np.tile([0,0,zz],(m,1)); nn=np.stack([np.c_[n0,np.zeros(m)],np.c_[n1,np.zeros(m)],cn,cn],1).reshape(-1,3)
                        ff=np.array([[0,1,2],[0,2,3]]) if top else np.array([[0,2,1],[0,3,2]])
                        chV.append(vv); chN.append(nn); chF.append(((np.arange(m)*4)[:,None,None]+ff).reshape(-1,3)+nc); nc+=4*m
            allr=np.concatenate(inner if b>.002 else rings); ends=np.cumsum([len(r) for r in rings]).astype(np.uint32)
            T=earcut.triangulate_float64(allr,ends).reshape(-1,3)
            a=allr[T]; ar=np.cross(np.c_[a[:,1]-a[:,0],np.zeros(len(a))],np.c_[a[:,2]-a[:,0],np.zeros(len(a))])[:,2]; T=np.where((ar<0)[:,None],T[:,::-1],T)
            def E(V,N,F,mt,tt,**kk): s.emit(V@fr.T,N@fr.T,F if np.linalg.det(fr)>0 else np.asarray(F)[:,::-1],mt,tt,cls=cls,col=False,**kk)
            if 't' in caps: E(np.c_[allr,np.full(len(allr),z1)],np.tile([0,0,1.],(len(allr),1)),T,mat,tint,**k)
            if 'b' in caps:
                bm,bt_=(back if back else (mat,tint)); E(np.c_[allr,np.full(len(allr),z0)],np.tile([0,0,-1.],(len(allr),1)),T[:,::-1],bm,bt_,**k)
            sk={**k,**sidekw}
            sm_,st=(side or mat),(sidetint if sidetint is not None else tint)
            if 's' not in caps: E(np.concatenate(sideV),np.concatenate(sideN),np.concatenate(sideF),sm_,st,**sk)
            if chV: E(np.concatenate(chV),np.concatenate(chN),np.concatenate(chF),mat,tint,**k)
            if col and not s.nocol and s.dyn is None:
                al=np.concatenate(rings); top=np.c_[al,np.full(len(al),z1)]; bot=np.c_[al,np.full(len(al),z0)]
                C=[top[T],bot[T[:,::-1]]]; 
                for r in rings:
                    q=np.roll(r,-1,0); m=len(r); C.append(np.stack([np.c_[r,np.full(m,z0)],np.c_[q,np.full(m,z0)],np.c_[q,np.full(m,z1)]],1)); C.append(np.stack([np.c_[r,np.full(m,z0)],np.c_[q,np.full(m,z1)],np.c_[r,np.full(m,z1)]],1))
                C=np.concatenate(C); s.col.append(s.W((C.reshape(-1,3)@fr.T)).reshape(-1,3,3)); s.colk.append(np.full(len(C),s.kind))
    def floor(s,P,z,mat,tint=WHITE,th=.3,**k):
        if isinstance(P,tuple) and len(P)==4 and not hasattr(P[0],'__len__'): P=sbox(*P)
        s.poly(P,z-th,z,mat,tint,**{'caps':'t','bev':.0,**k})
    @staticmethod
    def arch(x,w,h,z=0,seg=10,flat=False,rise=None):
        """opening polygon centred on x, total height h incl. semicircular (or segmental) arch"""
        r=w/2; ri=r if rise is None else rise
        if flat: return Polygon([(x-r,z),(x+r,z),(x+r,z+h),(x-r,z+h)])
        a=np.linspace(0,pi,seg+1); pts=[(x-r,z),(x+r,z)]+[(x+r*math.cos(t),z+h-ri+ri*math.sin(t)) for t in a]
        return Polygon(pts)
    def wall(s,L,H,th,mat,tint=WHITE,opens=(),back=None,top=None,bev=.025,z=0,side=None,sidetint=None,**k):
        """wall along +x from 0..L, front face at y=0 looking to -y, thickness to +y. opens: list of polygons in (x,z)"""
        P=Polygon([(0,z),(L,z),(L,z+H),(0,z+H)]) if top is None else Polygon([(0,z),(L,z)]+top)
        if opens: P=P.difference(unary_union(list(opens)))
        s.poly(P,-th,0,mat,tint,back=back,bev=bev,frame=UP,side=side,sidetint=sidetint,**k)
    def lathe(s,prof,mat,tint=WHITE,seg=16,arc=(0,2*pi),cls='vl',col=False,smooth=50,ell=1.0,flip=False,**k):
        prof=np.array(prof,float); 
        d=np.diff(prof,axis=0); L=np.linalg.norm(d,axis=1); n=np.stack([d[:,1],-d[:,0]],1)/np.maximum(L,1e-9)[:,None]
        m=len(prof)-1; t=np.linspace(arc[0],arc[1],seg+1); V=[];N=[];U=[];F=[]; acc=np.r_[0,np.cumsum(L)]; rm=max(prof[:,0].max(),.01)
        for i in range(m):
            if L[i]<1e-6: continue
            a=n[i];n0=a;n1=a
            if i>0 and L[i-1]>1e-6 and n[i-1]@a>math.cos(math.radians(smooth)): n0=(n[i-1]+a); n0=n0/np.linalg.norm(n0)
            if i<m-1 and L[i+1]>1e-6 and n[i+1]@a>math.cos(math.radians(smooth)): n1=(n[i+1]+a); n1=n1/np.linalg.norm(n1)
            b=len(V)*1
            base=sum(len(x) for x in V)
            for (r,z),nn,vv in ((prof[i],n0,acc[i]),(prof[i+1],n1,acc[i+1])):
                V.append(np.c_[r*np.cos(t),r*np.sin(t)*ell,np.full(seg+1,z)]); N.append(np.c_[nn[0]*np.cos(t),nn[0]*np.sin(t),np.full(seg+1,nn[1])]); U.append(np.c_[t*rm,np.full(seg+1,vv)])
            j=np.arange(seg); q=base+seg+1
            f=np.concatenate([np.c_[base+j,base+j+1,q+j+1],np.c_[base+j,q+j+1,q+j]])
            F.append(f[:,::-1] if flip else f)
        V=np.concatenate(V);N=np.concatenate(N)*(-1 if flip else 1);U=np.concatenate(U);F=np.concatenate(F)
        ar=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1); F=F[ar>1e-8]
        s.emit(V,N,F,mat,tint,uv=U,cls=cls,col=col,**k)
    def cyl(s,x,y,z0,z1,r,mat,tint=WHITE,seg=12,r2=None,cap=True,col=True,**k):
        r2=r if r2 is None else r2
        with s.at(x,y,0): s.lathe(([(0,z0)] if cap else [])+[(r,z0),(r2,z1)]+([(0,z1)] if cap else []),mat,tint,seg=seg,**k)
        if col and not s.nocol and s.dyn is None:
            with s.at(x,y,0): s.ccyl(max(r,r2),z0,z1)
    def ccyl(s,r,z0,z1,seg=8):
        t=np.linspace(0,2*pi,seg+1); a=np.c_[r*np.cos(t),r*np.sin(t),np.full(seg+1,z0)]; b=a.copy(); b[:,2]=z1; C=[]
        for i in range(seg): C+= [[a[i],a[i+1],b[i+1]],[a[i],b[i+1],b[i]],[b[i],b[i+1],[0,0,z1]],[a[i+1],a[i],[0,0,z0]]]
        C=np.array(C); s.col.append(s.W(C.reshape(-1,3)).reshape(-1,3,3)); s.colk.append(np.full(len(C),s.kind))
    def tube(s,pts,r,mat,tint=WHITE,seg=6,cls='vl',closed=False,**k):
        P=np.array(pts,float); m=len(P); T=np.gradient(P,axis=0) if m>2 else np.tile(P[1]-P[0],(2,1)); T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9
        up=np.array([0,0,1.]) if abs(T[0][2])<.9 else np.array([1.,0,0]); V=[];N=[];U=[]; rr=np.broadcast_to(np.asarray(r,float),(m,)); t=np.linspace(0,2*pi,seg+1); acc=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]
        for i in range(m):
            a=np.cross(up,T[i]); a/=np.linalg.norm(a)+1e-9; b=np.cross(T[i],a); up=b
            d=np.cos(t)[:,None]*a+np.sin(t)[:,None]*b; V.append(P[i]+d*rr[i]); N.append(d); U.append(np.c_[t*rr[i],np.full(seg+1,acc[i])])
        F=[]
        for i in range(m-1):
            j=np.arange(seg); b=i*(seg+1); q=b+seg+1; F+= [np.c_[b+j,b+j+1,q+j+1],np.c_[b+j,q+j+1,q+j]]
        s.emit(np.concatenate(V),np.concatenate(N),np.concatenate(F),mat,tint,uv=np.concatenate(U),cls=cls,col=False,**k)
    def quad(s,a,b,c,d,mat,tint=WHITE,cls='lm',col=False,n=1,uv=None,two=False,**k):
        a,b,c,d=[np.array(q,float) for q in (a,b,c,d)]; nn=np.cross(b-a,d-a); nn/=np.linalg.norm(nn)+1e-9
        g=np.linspace(0,1,n+1); V=[(a*(1-u)+b*u)*(1-v)+(d*(1-u)+c*u)*v for v in g for u in g]
        F=[f for y in range(n) for x in range(n) for f in ([y*(n+1)+x,y*(n+1)+x+1,(y+1)*(n+1)+x+1],[y*(n+1)+x,(y+1)*(n+1)+x+1,(y+1)*(n+1)+x])]
        U=None
        if uv: U=[(u*uv[0],v*uv[1]) for v in g for u in g]
        s.emit(V,np.tile(nn,(len(V),1)),F,mat,tint,uv=U,cls=cls,col=col,**k)
        if two: s.emit(V,np.tile(-nn,(len(V),1)),np.array(F)[:,::-1],mat,tint,uv=U,cls=cls,col=False,**k)
    def grid(s,fx,nu,nv,mat,tint=WHITE,uv=None,cls='lm',col=False,two=False,flip=False,**k):
        """fx(u,v)->xyz on [0,1]^2, smooth normals"""
        u,v=np.meshgrid(np.linspace(0,1,nu+1),np.linspace(0,1,nv+1)); P=np.stack(np.broadcast_arrays(*fx(u,v)),-1).astype(float)
        du=np.gradient(P,axis=1);dv=np.gradient(P,axis=0);n=np.cross(du,dv);n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9
        if flip:n=-n
        i=(np.arange(nv)[:,None]*(nu+1)+np.arange(nu)).ravel(); F=np.concatenate([np.c_[i,i+1,i+nu+2],np.c_[i,i+nu+2,i+nu+1]]); 
        if flip:F=F[:,::-1]
        U=None if uv is None else np.stack([u*uv[0],v*uv[1]],-1).reshape(-1,2)
        s.emit(P.reshape(-1,3),n.reshape(-1,3),F,mat,tint,uv=U,cls=cls,col=col,**k)
        if two: s.emit(P.reshape(-1,3),-n.reshape(-1,3),F[:,::-1],mat,tint,uv=U,cls=cls,col=False,**k)
    # ---- entities / lights
    def ent(s,kind,x,y,z=0,yaw=0,**k):
        p=s.W((x,y,z))[0]; s.ents.append(dict(k=kind,p=[round(float(p[0]),3),round(float(p[2]),3),round(float(-p[1]),3)],yaw=round(math.radians(yaw+s.yaw()),4),**k))
    def zone(s,name,x0,y0,z0,x1,y1,z1,**k):
        a=s.W([(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)]); lo=a.min(0);hi=a.max(0)
        s.ents.append(dict(k='zone',id=name,lo=[float(lo[0]),float(lo[2]),float(-hi[1])],hi=[float(hi[0]),float(hi[2]),float(-lo[1])],**k))
    def light(s,x,y,z,color,power,r=.15,flick=0): s.lights.append(dict(p=s.W((x,y,z))[0].tolist(),c=hexc(color).tolist(),w=power,r=r))
    @contextmanager
    def dynamic(s,id,x,y,z,**k):
        """geometry inside becomes a movable object with pivot at x,y,z (current frame)"""
        p=s.W((x,y,z))[0]; s.dyn=dict(id=id,pivot=p.tolist(),boxes=[],**k)
        try: yield s
        finally: s.ents.append(dict(k='dyn',id=id,p=[float(p[0]),float(p[2]),float(-p[1])],boxes=[[b[0],min(b[2],b[5]),-max(b[1],b[4]),b[3],max(b[2],b[5]),-min(b[1],b[4])] for b in s.dyn['boxes']],**k)); s.dyn=None
