"""Bake GI with Cycles and write assets/levels/<name>.bin + .webp"""
import numpy as np, bpy, json, gzip, math, os, time, ctypes, xatlas, glob, struct
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from PIL import Image
RNG=8.0; EMK=10.0
T0=time.time()
def say(*a): print(f'[{time.time()-T0:6.1f}s]',*a,flush=True)
def enc(x): return (np.clip(np.clip(x,0,RNG)/RNG,0,1)**(1/3.2)*255+.5).astype(np.uint8)
def oidn(img,filt='RT'):
    p=glob.glob('venv/lib/python3*/site-packages/bpy/lib/libOpenImageDenoise.so.2')[0]; L=ctypes.CDLL(p)
    for f in ('oidnNewDevice','oidnNewFilter'): getattr(L,f).restype=ctypes.c_void_p
    V=ctypes.c_void_p; S=ctypes.c_size_t; dev=V(L.oidnNewDevice(0)); L.oidnCommitDevice(dev); f=V(L.oidnNewFilter(dev,filt.encode()))
    a=np.ascontiguousarray(img,np.float32).copy(); o=np.zeros_like(a); h,w,_=a.shape
    L.oidnSetSharedFilterImage.argtypes=[V,ctypes.c_char_p,V,ctypes.c_int,S,S,S,S,S]
    L.oidnSetSharedFilterImage(f,b'color',a.ctypes.data_as(V),3,w,h,0,0,0); L.oidnSetSharedFilterImage(f,b'output',o.ctypes.data_as(V),3,w,h,0,0,0)
    L.oidnSetFilterBool.argtypes=[V,ctypes.c_char_p,ctypes.c_bool]; L.oidnSetFilterBool(f,b'hdr',True) if filt=='RT' else None
    L.oidnCommitFilter(f); L.oidnExecuteFilter(f); e=ctypes.c_char_p(); c=L.oidnGetDeviceError(dev,ctypes.byref(e)); 
    if c: say('oidn error',e.value)
    return o
def weld(p,n,uv,extra):
    k=np.concatenate([np.round(p*2000),np.round(n*100),np.round(uv*1000),np.round(extra*255)],1).astype(np.int32)
    v=np.ascontiguousarray(k).view(np.dtype((np.void,k.dtype.itemsize*k.shape[1]))).ravel()
    _,i,inv=np.unique(v,return_index=True,return_inverse=True); return i,inv.reshape(-1,3)
def gather(parts):
    p=np.concatenate([q['p'].reshape(-1,3) for q in parts]); n=np.concatenate([q['n'].reshape(-1,3) for q in parts]); uv=np.concatenate([q['uv'].reshape(-1,2) for q in parts])
    cnt=[len(q['p'])*3 for q in parts]; lay=np.repeat([q['lay'] for q in parts],cnt); lms=np.repeat([q['lms'] for q in parts],cnt); shad=np.repeat([q['shad'] for q in parts],cnt)
    dyn=np.repeat([q['dyn']['idx'] if q['dyn'] else -1 for q in parts],cnt)
    ex=np.concatenate([np.concatenate([q['tint'].reshape(-1,3),q['par'].reshape(-1,4)],1) for q in parts]); ex=np.concatenate([ex,lay[:,None]/255.,(dyn[:,None]+1)/255.],1)
    i,F=weld(p,n,uv,ex); bad=(F[:,0]==F[:,1])|(F[:,1]==F[:,2])|(F[:,0]==F[:,2]); F=F[~bad]
    return dict(p=p[i],n=n[i],uv=uv[i],tint=ex[i,:3],par=ex[i,3:7],lay=lay[i],lms=lms[i],dyn=dyn[i],shad=shad[i]),F
MEAN=None
def mkmat(name,img=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear()
    o=nt.nodes.new('ShaderNodeOutputMaterial'); d=nt.nodes.new('ShaderNodeBsdfDiffuse'); a=nt.nodes.new('ShaderNodeAttribute'); a.attribute_name='alb'
    e=nt.nodes.new('ShaderNodeEmission'); b=nt.nodes.new('ShaderNodeAttribute'); b.attribute_name='emi'; ad=nt.nodes.new('ShaderNodeAddShader')
    nt.links.new(a.outputs['Color'],d.inputs['Color']); nt.links.new(b.outputs['Color'],e.inputs['Color']); nt.links.new(d.outputs[0],ad.inputs[0]); nt.links.new(e.outputs[0],ad.inputs[1]); nt.links.new(ad.outputs[0],o.inputs[0])
    if img: t=nt.nodes.new('ShaderNodeTexImage'); t.image=img; nt.nodes.active=t; t.select=True
    return m
def mkobj(name,G,F,lm=None,img=None,vis=True):
    me=bpy.data.meshes.new(name); me.vertices.add(len(G['p'])); me.vertices.foreach_set('co',G['p'].astype(np.float32).ravel())
    me.loops.add(len(F)*3); me.loops.foreach_set('vertex_index',F.astype(np.int32).ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(len(F),dtype=np.int32)*3)
    me.polygons.foreach_set('use_smooth',np.ones(len(F),bool)); me.update(calc_edges=True)
    if 'lay' in G:
        mean=MEAN[G['lay']]; alb=np.clip(mean*G['tint'],0,.9); emi=G['tint']*G['par'][:,:1]*EMK
        for nm,c in (('alb',alb),('emi',emi)): at=me.attributes.new(nm,'FLOAT_COLOR','POINT'); at.data.foreach_set('color',np.c_[c,np.ones(len(c))].astype(np.float32).ravel())
    if lm is not None: u=me.uv_layers.new(name='lm'); u.data.foreach_set('uv',lm[F].astype(np.float32).ravel())
    me.normals_split_custom_set_from_vertices(G['n'].astype(np.float32).tolist()) if len(G['p'])<900000 else None
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); me.materials.append(mkmat(name,img)); return o
def bake(o,typ,filt,target,spp):
    sc=bpy.context.scene; sc.cycles.samples=spp
    for x in bpy.data.objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active=o
    bpy.ops.object.bake(type=typ,pass_filter=filt,target=target,margin=6,use_clear=True,save_mode='INTERNAL')
def run(lv,res=2048,spp=64,quick=False,bounces=7):
    import sys; open(f'assets/levels/{lv.name}.ents.json','w').write(json.dumps(dict(ents=lv.ents,meta=lv.meta),default=float))
    if '-e' in sys.argv: print('entities only'); return
    global MEAN
    from kit import LAY
    MEAN=np.array([LAY[str(i)]['mean'] for i in range(len(LAY))]); m=lv.meta
    dids=[]; 
    for q in lv.parts:
        if q['dyn']:
            if q['dyn']['id'] not in dids: dids.append(q['dyn']['id'])
            q['dyn']['idx']=dids.index(q['dyn']['id'])
            q['cls']='vl'
    LMp=[q for q in lv.parts if q['cls']=='lm']; VLp=[q for q in lv.parts if q['cls']!='lm']
    G,F=gather(LMp); H,HF=gather(VLp); say('LM verts',len(G['p']),'tris',len(F),'| VL verts',len(H['p']),'tris',len(HF))
    at=xatlas.Atlas(); 
    groups=np.unique(G['lms'])
    maps=[]
    for g in groups:
        fs=F[G['lms'][F[:,0]]==g]; u,inv=np.unique(fs,return_inverse=True); at.add_mesh((G['p'][u]*g).astype(np.float32),inv.reshape(-1,3).astype(np.uint32),G['n'][u].astype(np.float32)); maps.append(u)
    co=xatlas.ChartOptions(); co.max_iterations=1; co.normal_deviation_weight=4.0; po=xatlas.PackOptions(); po.padding=2; po.bilinear=True; po.blockAlign=False; po.bruteForce=False; po.resolution=0
    area=0
    for g in groups:
        fs=F[G['lms'][F[:,0]]==g]; a=G['p'][fs]; area+=.5*np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1).sum()*g*g
    tpu=math.sqrt(res*res*.60/area); 
    for _ in range(8):
        po.texels_per_unit=tpu; po.resolution=res; at.generate(co,po,False)
        if at.atlas_count==1: break
        say('atlas pages',at.atlas_count,'at',round(tpu,2)); tpu*=.92
    say('atlas',at.width,at.height,'charts',at.chart_count,'util',round(at.utilization,2),'texels/m',round(tpu,2),'area',round(area))
    W=max(at.width,at.height)
    vm=[];nF=[];uv=[];b=0
    for i,g in enumerate(groups):
        v,f,u=at[i]; vm.append(maps[i][v]); nF.append(f.astype(np.int64)+b); uv.append(u*np.array([at.width/W,at.height/W])); b+=len(v)
    vm=np.concatenate(vm);F=np.concatenate(nF);uv=np.concatenate(uv); G={k:v[vm] for k,v in G.items()}
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.render.threads_mode='AUTO'
    sc.cycles.max_bounces=bounces; sc.cycles.diffuse_bounces=bounces; sc.cycles.use_denoising=False; sc.cycles.sample_clamp_indirect=6; sc.cycles.caustics_reflective=False
    try: sc.cycles.use_guiding=False
    except: pass
    wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; nt=wd.node_tree; nt.nodes.clear(); out=nt.nodes.new('ShaderNodeOutputWorld'); bg=nt.nodes.new('ShaderNodeBackground'); g=nt.nodes.new('ShaderNodeNewGeometry'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); r=nt.nodes.new('ShaderNodeValToRGB'); mp=nt.nodes.new('ShaderNodeMapRange')
    nt.links.new(g.outputs['Incoming'],sp.inputs[0]); nt.links.new(sp.outputs['Z'],mp.inputs[0]); mp.inputs[1].default_value=1; mp.inputs[2].default_value=-1; nt.links.new(mp.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],bg.inputs[0]); nt.links.new(bg.outputs[0],out.inputs[0])
    from kit import hexc
    e=r.color_ramp.elements; st=m.get('sky',[(-1,'8a93a0'),(-.02,'b9c4cc'),(.02,'e8e4d6'),(.35,'8fb4da'),(1,'4f86c6')])
    while len(e)<len(st): e.new(.5)
    for el,(z,c) in zip(e,st): el.position=z*.5+.5; el.color=(*hexc(c),1)
    bg.inputs[1].default_value=m.get('skyK',1.0)
    sd=np.array(m['sun'],float); sd/=np.linalg.norm(sd); L=bpy.data.lights.new('sun','SUN'); L.energy=m.get('sunK',10); L.color=hexc(m.get('sunC','fff0d8')); L.angle=.02; so=bpy.data.objects.new('sun',L); so.rotation_mode='QUATERNION'; so.rotation_quaternion=Vector(sd).to_track_quat('Z','Y'); sc.collection.objects.link(so)
    for i,l in enumerate(lv.lights):
        P=bpy.data.lights.new(f'p{i}','POINT'); P.energy=l['w']; P.color=l['c']; P.shadow_soft_size=l['r']; po_=bpy.data.objects.new(f'p{i}',P); po_.location=l['p']; sc.collection.objects.link(po_)
    img=bpy.data.images.new('lm',W,W,float_buffer=True,alpha=False)
    A=mkobj('LM',G,F,uv,img); B=mkobj('VL',H,HF) if len(HF) else None
    # probes
    gx=m.get('probe',(3.0,2.5)); allp=np.concatenate(lv.col).reshape(-1,3); pb=np.array(m['bounds'],float); n3=[max(2,int(math.ceil((pb[3+i]-pb[i])/(gx[0] if i<2 else gx[1])))+1) for i in range(3)]
    ax=[pb[i]+np.arange(n3[i])*(gx[0] if i<2 else gx[1]) for i in range(3)]
    PX=np.stack(np.meshgrid(ax[0],ax[1],ax[2],indexing='ij'),-1).reshape(-1,3); say('probes',n3,len(PX))
    ct=np.concatenate(lv.col); bv=BVHTree.FromPolygons(ct.reshape(-1,3).tolist(),(np.arange(len(ct)*3).reshape(-1,3)).tolist())
    D=[Vector(d).normalized() for d in ((1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(.5,.5,.7),(-.5,.4,-.7),(.3,-.6,.5))]; ok=np.ones(len(PX),bool)
    for i,p in enumerate(PX):
        c=0;v=Vector(p)
        for d in D:
            h=bv.ray_cast(v,d,60)
            if h[0] is not None and h[1].dot(d)>0: c+=1
        ok[i]=c<4
    dirs=[(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)]; q=.02; cv=[];cn=[]
    for d in dirs:
        d=np.array(d,float); a=np.array([d[1],d[2],d[0]]); b_=np.cross(d,a)
        for u,v in ((-1,-1),(1,-1),(1,1),(-1,1)): cv.append((d+a*u+b_*v)*q); cn.append(d)
    pi_=np.where(ok)[0]; pv=(PX[pi_][:,None]+np.array(cv)[None]).reshape(-1,3); pn=np.tile(np.array(cn),(len(pi_),1)); f0=np.arange(len(pi_)*6)[:,None,None]*4+np.array([[0,1,2],[0,2,3]]); pf=f0.reshape(-1,3)
    C=mkobj('PR',dict(p=pv,n=pn,lay=np.zeros(len(pv),int)+17,tint=np.ones((len(pv),3)),par=np.zeros((len(pv),4))),pf); 
    for a in ('visible_diffuse','visible_glossy','visible_shadow','visible_transmission','visible_camera'): setattr(C,a,False)
    if 0 and B is not None: pass
    def vbake(o,spp):
        me=o.data; at=me.color_attributes.new('out','FLOAT_COLOR','POINT'); me.color_attributes.active_color=at; res_=0
        for k in range(2):
            so.hide_render=(k==1); bake(o,'DIFFUSE',{'INDIRECT'} if k==0 else {'DIRECT'},'VERTEX_COLORS',spp); a=np.zeros(len(me.vertices)*4,np.float32); me.color_attributes['out'].data.foreach_get('color',a); res_=res_+a.reshape(-1,4)[:,:3]
        so.hide_render=False; return res_
    lm=0
    for k in range(2):
        so.hide_render=(k==1); bake(A,'DIFFUSE',{'INDIRECT'} if k==0 else {'DIRECT'},'IMAGE_TEXTURES',spp); a=np.zeros(W*W*4,np.float32); img.pixels.foreach_get(a); lm=lm+a.reshape(W,W,4)[...,:3]; say('lightmap pass',k,'mean',a.reshape(-1,4)[:,:3].mean(0).round(3))
    so.hide_render=False
    lm=np.nan_to_num(lm); 
    lm=np.clip(oidn(np.clip(lm,0,RNG*2)),0,None); say('denoised')
    os.makedirs('assets/levels',exist_ok=True); Image.fromarray(enc(lm)).save(f'assets/levels/{lv.name}.webp',quality=92,method=6)
    vlc=vbake(B,max(32,spp)) if B is not None else np.zeros((0,3)); say('vertex lit mean',vlc.mean(0).round(3))
    pc=vbake(C,max(32,spp)).reshape(-1,6,4,3).mean(2); say('probes done, mean',pc.mean((0,1)).round(3))
    g3=np.zeros((len(PX),6,3)); g3[pi_]=pc; g3=g3.reshape(*n3,6,3); w=ok.reshape(n3).astype(float)
    for _ in range(6):
        num=np.zeros_like(g3);den=np.zeros(n3)
        for a in range(3):
            for s in (1,-1):
                r_=np.roll(g3*w[...,None,None],s,a); rw=np.roll(w,s,a); sl=[slice(None)]*3; sl[a]=0 if s==1 else -1; rw[tuple(sl)]=0; r_[tuple(sl)]=0; num+=r_;den+=rw
        f=(w==0)&(den>0); g3[f]=num[f]/den[f][:,None,None]; w[f]=1
    # reorder probes: axis game x, y(up), z(-y): index order [x][up][zrev]; faces game +x,-x,+y,-y,+z,-z
    g3=g3.transpose(0,2,1,3,4)[:,:,::-1]; g3=g3[:,:,:,[0,1,4,5,3,2]]
    pr=dict(o=[float(ax[0][0]),float(ax[2][0]),float(-ax[1][-1])],d=[gx[0],gx[1],gx[0]],n=[n3[0],n3[2],n3[1]])
    # ---- pack
    blob=[];off=0;hd=dict(name=lv.name,meta={k:v for k,v in m.items()},ents=lv.ents,probe=pr,rng=RNG,cells=[],dyn=[],lights=[dict(p=[l['p'][0],l['p'][2],-l['p'][1]],c=l['c'],w=l['w']) for l in lv.lights])
    def put(a):
        nonlocal off
        d=np.ascontiguousarray(a).tobytes(); d+=b'\0'*(-len(d)%4); r_=[off,int(a.size)]; blob.append(d); off+=len(d); return r_
    def putd(a):
        a=np.asarray(a); a=a.reshape(len(a),-1); bits=a.dtype.itemsize*8; U={8:np.uint8,16:np.uint16,32:np.uint32}[bits]; out=[]
        for c in range(a.shape[1]):
            v=a[:,c].astype(np.int64); d=np.diff(v,prepend=0); m_=1<<bits; d=(d+m_//2)%m_-m_//2; z=((d<<1)^(d>>63)).astype(np.int64)&(m_-1); z=z.astype(U)
            by=z.view(np.uint8).reshape(len(z),-1); out+= [by[:,k] for k in range(by.shape[1])]
        nonlocal off
        d=np.concatenate(out).tobytes(); n_=len(d); d+=b'\0'*(-len(d)%4); r_=[off,len(a),a.shape[1],bits//8]; blob.append(d); off+=len(d); return r_
    def g2(a): return np.stack([a[:,0],a[:,2],-a[:,1]],1)
    hd['probes']=putd(enc(g3).reshape(-1,3)); col=ct.reshape(-1,3); hd['col']=putd(np.round(g2(col)*200).astype(np.int32)); hd['colk']=put(np.concatenate(lv.colk).astype(np.uint8))
    def mesh(G,F,lmuv,vl,origin=None):
        u,first,inv=np.unique(F.ravel(),return_index=True,return_inverse=True); od=np.argsort(first); rk=np.empty_like(od); rk[od]=np.arange(len(od)); u=u[od]; inv=rk[inv].reshape(-1,3); p=g2(G['p'][u]); o=p.min(0) if origin is None else np.array(origin); ext=np.abs(p-o).max()+1e-3; sc_=ext/32000
        d=dict(o=o.tolist(),s=float(sc_),n=len(u),lo=p.min(0).tolist(),hi=p.max(0).tolist())
        d['p']=putd(np.round((p-o)/sc_).astype(np.int16)); d['nr']=putd(np.round(g2(G['n'][u])*127).astype(np.int8))
        t=G['uv'][u]; c=np.round(t.mean(0)); d['uv']=putd(np.round((t-c)*512).clip(-32767,32767).astype(np.int16)); 
        d['c']=putd(np.c_[np.clip(G['tint'][u],0,1)**(1/2.2)*255+.5,G['lay'][u]].astype(np.uint8)); d['a']=putd((np.clip(G['par'][u],0,1)*255+.5).astype(np.uint8))
        d['l']=putd(np.round(lmuv[u]*65535).clip(0,65535).astype(np.uint16)) if lmuv is not None else putd(enc(vl[u])); d['vl']=lmuv is None
        d['i']=putd(inv.ravel().astype(np.uint32)); return d
    def cells(G,F,lmuv,vl):
        cen=G['p'][F].mean(1); cz=m.get('cell',22); k=np.floor(cen[:,:2]/cz).astype(int); key=k[:,0]*4096+k[:,1]*2+np.asarray(G['shad'][F[:,0]],int)*0
        for u in np.unique(key): hd['cells'].append(mesh(G,F[key==u],lmuv,vl))
    cells(G,F,uv,None)
    if len(HF):
        st_=H['dyn'][HF[:,0]]<0; 
        ds=H['par'][HF[:,0],2]>0.001
        for flag in (False,True):
            a_=len(hd['cells']); sel=st_&(ds==flag)
            if sel.any(): cells(H,HF[sel],None,vlc)
            for c_ in hd['cells'][a_:]: c_['ds']=flag
        for i,id_ in enumerate(dids):
            e_=[x for x in lv.ents if x['k']=='dyn' and x['id']==id_][0]; d=mesh(H,HF[H['dyn'][HF[:,0]]==i],None,vlc,origin=e_['p']); d['id']=id_; hd['dyn'].append(d)
    j=json.dumps(hd).encode(); j+=b' '*(-len(j)%4); raw=struct.pack('<I',len(j))+j+b''.join(blob); z=gzip.compress(raw,9); open(f'assets/levels/{lv.name}.bin','wb').write(z)
    say('wrote',lv.name,'raw',len(raw)//1024,'KB gz',len(z)//1024,'KB lightmap',os.path.getsize(f'assets/levels/{lv.name}.webp')//1024,'KB cells',len(hd['cells']))
