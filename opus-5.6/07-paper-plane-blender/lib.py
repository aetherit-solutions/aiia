import bpy, math, numpy as np, random
from mathutils import Matrix, Vector

def lin(h):
    h=h.lstrip('#'); r=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in r)
def vary(c,rng,a=.08):
    k=1+rng.uniform(-a,a); return tuple(max(0,min(1,x*k*(1+rng.uniform(-a,a)*.35))) for x in c)

class MB:
    """Mesh builder: collects faces with a material name and a colour, UVs are metric and planar."""
    def __init__(s): s.v=[]; s.f=[]; s.m=[]; s.c=[]; s.sm=[]; s.T=Matrix.Identity(4); s.mats=[]
    def mi(s,m):
        if m not in s.mats: s.mats.append(m)
        return s.mats.index(m)
    def poly(s,pts,mat,col=(1,1,1),smooth=False):
        n=len(s.v); T=s.T
        for p in pts:
            q=T@Vector(p); s.v.append((q.x,q.y,q.z))
        s.f.append(tuple(range(n,n+len(pts)))); s.m.append(s.mi(mat)); s.c.append(col); s.sm.append(smooth)
    def box(s,a,b,mat,col=(1,1,1),skip=''):
        x0,y0,z0=a; x1,y1,z1=b
        if 'f' not in skip: s.poly([(x0,y0,z0),(x1,y0,z0),(x1,y0,z1),(x0,y0,z1)],mat,col)
        if 'b' not in skip: s.poly([(x1,y1,z0),(x0,y1,z0),(x0,y1,z1),(x1,y1,z1)],mat,col)
        if 'l' not in skip: s.poly([(x0,y1,z0),(x0,y0,z0),(x0,y0,z1),(x0,y1,z1)],mat,col)
        if 'r' not in skip: s.poly([(x1,y0,z0),(x1,y1,z0),(x1,y1,z1),(x1,y0,z1)],mat,col)
        if 't' not in skip: s.poly([(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)],mat,col)
        if 'd' not in skip: s.poly([(x0,y1,z0),(x1,y1,z0),(x1,y0,z0),(x0,y0,z0)],mat,col)
    def cbox(s,c,size,mat,col=(1,1,1)):
        s.box([c[i]-size[i]/2 for i in range(3)],[c[i]+size[i]/2 for i in range(3)],mat,col)
    def grid(s,rows,mat,col=(1,1,1),smooth=True,closed=True):
        """rows: list of rings of equal length, shares vertices so smooth shading works"""
        n=len(s.v); k=len(rows[0])
        for r in rows:
            for p in r:
                q=s.T@Vector(p); s.v.append((q.x,q.y,q.z))
        for i in range(len(rows)-1):
            for j in range(k if closed else k-1):
                j2=(j+1)%k
                s.f.append((n+i*k+j,n+i*k+j2,n+(i+1)*k+j2,n+(i+1)*k+j))
                s.m.append(s.mi(mat(i,j) if callable(mat) else mat)); s.c.append(col(i,j) if callable(col) else col); s.sm.append(smooth)
    def lathe(s,c,prof,mat,col=(1,1,1),n=16,smooth=True,cap=True):
        rows=[[(c[0]+r*math.cos(2*math.pi*j/n),c[1]+r*math.sin(2*math.pi*j/n),c[2]+z) for j in range(n)] for r,z in prof]
        s.grid(rows,mat,col,smooth)
        if cap:
            if prof[-1][0]>1e-4: s.poly(rows[-1],mat,col)
            if prof[0][0]>1e-4: s.poly(rows[0][::-1],mat,col)
    def tube(s,a,b,r,mat,col=(1,1,1),n=6,r2=None):
        a=Vector(a);b=Vector(b);d=(b-a).normalized()
        u=d.cross(Vector((0,0,1)) if abs(d.z)<.9 else Vector((1,0,0))).normalized();w=d.cross(u)
        r2=r if r2 is None else r2
        rows=[[tuple(p+(u*math.cos(2*math.pi*j/n)+w*math.sin(2*math.pi*j/n))*rr) for j in range(n)] for p,rr in((a,r),(b,r2))]
        s.grid(rows,mat,col,True)
    def ball(s,c,r,mat,col=(1,1,1),n=10,m=6,sc=(1,1,1)):
        rows=[]
        for i in range(m+1):
            t=math.pi*i/m-math.pi/2
            rows.append([(c[0]+sc[0]*r*math.cos(t)*math.cos(2*math.pi*j/n),c[1]+sc[1]*r*math.cos(t)*math.sin(2*math.pi*j/n),c[2]+sc[2]*r*math.sin(t)) for j in range(n)])
        s.grid(rows,mat,col,True)
    def mesh(s,name,MATS):
        me=bpy.data.meshes.new(name)
        V=np.array(s.v,dtype=np.float32); ls=np.array([len(f) for f in s.f],dtype=np.int32)
        idx=np.concatenate([np.array(f,dtype=np.int32) for f in s.f]) if len(set(ls))>1 else np.array(s.f,dtype=np.int32).ravel()
        me.vertices.add(len(V)); me.vertices.foreach_set('co',V.ravel())
        me.loops.add(len(idx)); me.loops.foreach_set('vertex_index',idx)
        st=np.concatenate([[0],np.cumsum(ls)[:-1]]).astype(np.int32)
        me.polygons.add(len(ls)); me.polygons.foreach_set('loop_start',st)
        me.polygons.foreach_set('material_index',np.array(s.m,dtype=np.int32))
        me.update(calc_edges=True)
        me.polygons.foreach_set('use_smooth',np.array(s.sm,dtype=bool))
        nor=np.empty(len(ls)*3,dtype=np.float32); me.polygons.foreach_get('normal',nor); nor=nor.reshape(-1,3)
        N=np.repeat(nor,ls,axis=0); P=V[idx]
        horiz=np.abs(N[:,2])>.98
        t=np.stack([-N[:,1],N[:,0],np.zeros(len(N))],1); L=np.linalg.norm(t,axis=1,keepdims=True); t=t/np.maximum(L,1e-6)
        t[horiz]=(1,0,0); w=np.cross(N,t); w[horiz]=(0,1,0)
        uv=np.stack([(P*t).sum(1),(P*w).sum(1)],1).astype(np.float32)
        me.uv_layers.new(name='UVMap').data.foreach_set('uv',uv.ravel())
        a=me.attributes.new('col','FLOAT_COLOR','CORNER')
        C=np.array([tuple(c)+(1,) for c in s.c],dtype=np.float32); a.data.foreach_set('color',np.repeat(C,ls,axis=0).ravel())
        for m in s.mats: me.materials.append(MATS[m])
        me.validate(); return me
    def obj(s,name,MATS,coll=None,loc=(0,0,0)):
        o=bpy.data.objects.new(name,s.mesh(name,MATS)); o.location=loc
        (coll or bpy.context.scene.collection).objects.link(o); return o

# ---------- node helpers ----------
class NT:
    def __init__(s,nt): s.nt=nt; s.L=nt.links
    def n(s,t,**k):
        x=s.nt.nodes.new(t)
        for a,b in k.items(): setattr(x,a,b)
        return x
    def set(s,sock,v):
        if isinstance(v,bpy.types.NodeSocket): s.L.new(v,sock)
        elif v is not None: sock.default_value=v
    def m(s,op,a,b=None,c=None,clamp=False):
        x=s.n('ShaderNodeMath',operation=op,use_clamp=clamp)
        for i,v in enumerate((a,b,c)): s.set(x.inputs[i],v) if v is not None else None
        return x.outputs[0]
    def vm(s,op,a,b=None,scale=None):
        x=s.n('ShaderNodeVectorMath',operation=op); s.set(x.inputs[0],a)
        if b is not None: s.set(x.inputs[1],b)
        if scale is not None: s.set(x.inputs['Scale'],scale)
        return x.outputs['Value'] if op in('DOT_PRODUCT','LENGTH') else x.outputs[0]
    def mix(s,f,a,b,mode='MIX'):
        x=s.n('ShaderNodeMix',data_type='RGBA',blend_type=mode)
        q=lambda v:v if isinstance(v,bpy.types.NodeSocket) or len(v)==4 else tuple(v)+(1,)
        s.set(x.inputs[0],f); s.set(x.inputs[6],q(a)); s.set(x.inputs[7],q(b)); return x.outputs[2]
    def ramp(s,f,stops,interp='LINEAR'):
        x=s.n('ShaderNodeValToRGB'); s.set(x.inputs[0],f); e=x.color_ramp.elements; x.color_ramp.interpolation=interp
        while len(e)<len(stops): e.new(.5)
        for el,(p,c) in zip(e,stops): el.position=p; el.color=tuple(c)+(1,) if hasattr(c,'__len__') else (c,c,c,1)
        return x.outputs[0]
    def noise(s,vec,scale,detail=3,rough=.5):
        x=s.n('ShaderNodeTexNoise'); s.set(x.inputs['Vector'],vec); x.inputs['Scale'].default_value=scale; x.inputs['Detail'].default_value=detail; x.inputs['Roughness'].default_value=rough
        return x.outputs[0]
    def bump(s,h,strength=.3,dist=.05):
        x=s.n('ShaderNodeBump'); x.inputs['Strength'].default_value=strength; x.inputs['Distance'].default_value=dist; s.L.new(h,x.inputs['Height']); return x.outputs[0]
