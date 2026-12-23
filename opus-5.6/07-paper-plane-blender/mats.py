import bpy, math
from lib import *
AZ,EL=math.radians(8),math.radians(11)
SUN=(math.sin(AZ)*math.cos(EL),math.cos(AZ)*math.cos(EL),math.sin(EL))

def sky_group():
    g=bpy.data.node_groups.new('SkyCol','ShaderNodeTree')
    g.interface.new_socket('Dir',in_out='INPUT',socket_type='NodeSocketVector'); g.interface.new_socket('Color',in_out='OUTPUT',socket_type='NodeSocketColor')
    t=NT(g); i=t.n('NodeGroupInput').outputs[0]; o=t.n('NodeGroupOutput')
    d=t.vm('NORMALIZE',i); sp=t.n('ShaderNodeSeparateXYZ'); t.L.new(d,sp.inputs[0]); z=t.m('MAXIMUM',sp.outputs[2],0.0)
    warm=t.ramp(z,[(0,(1.25,.46,.11)),(.07,(1.20,.42,.17)),(.17,(.98,.36,.33)),(.30,(.50,.31,.54)),(.48,(.20,.26,.54)),(1,(.06,.12,.36))])
    cool=t.ramp(z,[(0,(.50,.33,.44)),(.10,(.64,.38,.46)),(.28,(.32,.30,.54)),(1,(.06,.12,.36))])
    s=t.vm('DOT_PRODUCT',d,SUN); sp0=t.m('MAXIMUM',s,0.0)
    f=t.m('SMOOTH_MIN',t.m('MAXIMUM',t.m('MULTIPLY_ADD',s,.62,.38),0.0),1.0,.1)
    c=t.mix(f,cool,warm)
    g1=t.vm('SCALE',(1.0,.42,.12),scale=t.m('MULTIPLY',t.m('POWER',sp0,22.0),.6))
    g2=t.vm('SCALE',(1.0,.62,.28),scale=t.m('MULTIPLY',t.m('POWER',sp0,220.0),2.2))
    c=t.vm('ADD',t.vm('ADD',c,g1),g2); t.L.new(c,o.inputs[0]); return g

def world(g):
    w=bpy.data.worlds.new('W'); bpy.context.scene.world=w
    try: w.use_nodes=True
    except Exception: pass
    t=NT(w.node_tree); w.node_tree.nodes.clear()
    d=t.vm('NORMALIZE',t.n('ShaderNodeTexCoord').outputs['Generated'])
    G=t.n('ShaderNodeGroup'); G.node_tree=g; t.L.new(d,G.inputs[0]); c=G.outputs[0]
    sp=t.n('ShaderNodeSeparateXYZ'); t.L.new(d,sp.inputs[0]); z=sp.outputs[2]
    # cloud layer: flat plane projection, stretched sideways
    den=t.m('ADD',t.m('MAXIMUM',z,0.0),.10)
    cv=t.n('ShaderNodeCombineXYZ'); t.set(cv.inputs[0],t.m('DIVIDE',sp.outputs[0],den)); t.set(cv.inputs[1],t.m('MULTIPLY',t.m('DIVIDE',sp.outputs[1],den),2.1)); cv.inputs[2].default_value=3.7
    n=t.noise(cv.outputs[0],.62,8,.56); n2=t.noise(cv.outputs[0],.2,2)
    k=t.ramp(t.m('ADD',n,t.m('MULTIPLY',t.m('SUBTRACT',n2,.5),.7)),[(.47,0.0),(.58,.7),(.72,1.0)])
    k=t.m('MULTIPLY',k,t.ramp(z,[(0.015,0.0),(.09,.85),(.6,.45),(1,.2)]))
    s=t.m('MAXIMUM',t.vm('DOT_PRODUCT',d,SUN),0.0)
    lit=t.mix(t.m('POWER',s,5.0),(.92,.42,.42),(1.9,.80,.30))
    thick=t.ramp(n,[(.55,0.0),(.85,1.0)])
    lit=t.mix(t.m('MULTIPLY',thick,.55),lit,(.36,.20,.32))
    c=t.mix(k,c,lit)
    disc=t.ramp(t.m('MULTIPLY',t.m('SUBTRACT',s,math.cos(math.radians(1.25))),1/(math.cos(math.radians(.95))-math.cos(math.radians(1.25)))),[(0,0.0),(1,1.0)])
    lp=t.n('ShaderNodeLightPath').outputs['Is Camera Ray']
    c=t.vm('ADD',c,t.vm('SCALE',(26,15,6.5),scale=t.m('MULTIPLY',disc,lp)))
    b=t.n('ShaderNodeBackground'); t.L.new(c,b.inputs[0]); b.inputs[1].default_value=.95
    # light and reflections use a cheap cloudless gradient (a mix shader skips the branch it does not need)
    b2=t.n('ShaderNodeBackground'); b2.inputs[1].default_value=1.3
    simple=t.ramp(z,[(0,(.80,.42,.32)),(.12,(.80,.44,.36)),(.35,(.42,.36,.50)),(1,(.10,.16,.38))]); s1=t.vm('DOT_PRODUCT',d,SUN)
    t.L.new(t.vm('SCALE',simple,scale=t.m('MULTIPLY_ADD',t.m('MAXIMUM',s1,-.5),.75,.70)),b2.inputs[0])
    mx=t.n('ShaderNodeMixShader'); t.L.new(lp,mx.inputs[0]); t.L.new(b2.outputs[0],mx.inputs[1]); t.L.new(b.outputs[0],mx.inputs[2])
    t.L.new(mx.outputs[0],t.n('ShaderNodeOutputWorld').inputs[0]); w.cycles.sampling_method='MANUAL'; w.cycles.sample_map_resolution=512

def make(g):
    M={}
    def mat(name,fn,haze=True):
        m=bpy.data.materials.new(name)
        try: m.use_nodes=True
        except Exception: pass
        m.node_tree.nodes.clear(); t=NT(m.node_tree); sh=fn(t); out=t.n('ShaderNodeOutputMaterial')
        if haze:  # aerial perspective: blend to the sky colour in the view direction with distance
            cd=t.n('ShaderNodeCameraData').outputs['View Distance']
            f=t.m('SUBTRACT',1.0,t.m('EXPONENT',t.m('MULTIPLY',t.m('MAXIMUM',t.m('SUBTRACT',cd,22.0),0.0),-1/500)))
            f=t.m('MULTIPLY',t.m('MULTIPLY',f,.92),t.n('ShaderNodeLightPath').outputs['Is Camera Ray'])
            inc=t.vm('MULTIPLY',t.n('ShaderNodeNewGeometry').outputs['Incoming'],(-1,-1,0)); inc=t.vm('ADD',t.vm('NORMALIZE',inc),(0,0,.035))
            G=t.n('ShaderNodeGroup'); G.node_tree=g; t.L.new(inc,G.inputs[0])
            e=t.n('ShaderNodeEmission'); t.L.new(G.outputs[0],e.inputs[0]); e.inputs[1].default_value=.9
            mx=t.n('ShaderNodeMixShader'); t.L.new(f,mx.inputs[0]); t.L.new(sh,mx.inputs[1]); t.L.new(e.outputs[0],mx.inputs[2]); sh=mx.outputs[0]
        t.L.new(sh,out.inputs[0]); m.cycles.emission_sampling='NONE'; M[name]=m
    def P(t,col,rough=.8,normal=None,metal=0,spec=.35,emit=None,es=0,coat=0):
        p=t.n('ShaderNodeBsdfPrincipled'); t.set(p.inputs['Base Color'],col if isinstance(col,bpy.types.NodeSocket) else tuple(col)+(1,)); t.set(p.inputs['Roughness'],rough)
        p.inputs['Metallic'].default_value=metal; p.inputs['Specular IOR Level'].default_value=spec
        if normal: t.L.new(normal,p.inputs['Normal'])
        if emit is not None: t.set(p.inputs['Emission Color'],emit if isinstance(emit,bpy.types.NodeSocket) else tuple(emit)+(1,)); t.set(p.inputs['Emission Strength'],es)
        if coat: p.inputs['Coat Weight'].default_value=coat; p.inputs['Coat Roughness'].default_value=.06
        return p.outputs[0]
    A=lambda t:t.n('ShaderNodeAttribute',attribute_name='col').outputs[0]
    pos=lambda t:t.n('ShaderNodeNewGeometry').outputs['Position']
    uv=lambda t:t.n('ShaderNodeTexCoord').outputs['UV']
    def wall(t):
        p=pos(t); n=t.noise(p,.55,3,.6); n2=t.noise(t.vm('MULTIPLY',p,(3,3,.35)),1.0,1)
        c=t.mix(t.ramp(n,[(.35,0.0),(.75,.45)]),A(t),(.30,.24,.20))
        c=t.mix(t.ramp(n2,[(.5,0.0),(.8,.28)]),c,(.18,.15,.14))
        return P(t,c,.88,spec=.2)
    mat('wall',wall)
    def brick(t):
        b=t.n('ShaderNodeTexBrick'); t.L.new(uv(t),b.inputs['Vector']); b.inputs['Scale'].default_value=1; b.inputs['Brick Width'].default_value=.3; b.inputs['Row Height'].default_value=.1; b.inputs['Mortar Size'].default_value=.012
        a=A(t); t.L.new(a,b.inputs['Color1']); t.L.new(t.mix(.45,a,(.12,.05,.035)),b.inputs['Color2']); b.inputs['Mortar'].default_value=(.42,.36,.31,1)
        c=t.mix(t.ramp(t.noise(pos(t),.6,4),[(.4,0.0),(.8,.4)]),b.outputs[0],(.12,.08,.07)); return P(t,c,.9,t.bump(b.outputs['Fac'],-.4,.02),spec=.15)
    mat('brick',brick)
    mat('trim',lambda t:P(t,t.mix(t.ramp(t.noise(pos(t),1.5,2),[(.4,0.0),(.8,.4)]),A(t),(.28,.23,.2)),.8,spec=.25))
    def tile(t):
        s=t.n('ShaderNodeSeparateXYZ'); t.L.new(uv(t),s.inputs[0]); u,v=s.outputs[0],s.outputs[1]
        h=t.m('ABSOLUTE',t.m('SINE',t.m('MULTIPLY',u,math.pi/.24))); r=t.m('FRACT',t.m('DIVIDE',v,.36)); H=t.m('SUBTRACT',h,t.m('MULTIPLY',r,.8))
        wn=t.n('ShaderNodeTexWhiteNoise',noise_dimensions='2D'); cv=t.n('ShaderNodeCombineXYZ'); t.set(cv.inputs[0],t.m('FLOOR',t.m('DIVIDE',u,.24))); t.set(cv.inputs[1],t.m('FLOOR',t.m('DIVIDE',v,.36))); t.L.new(cv.outputs[0],wn.inputs[0])
        c=t.mix(t.m('MULTIPLY',wn.outputs[0],.5),A(t),(.22,.085,.05)); c=t.mix(t.ramp(t.noise(pos(t),.5,5),[(.45,0.0),(.8,.55)]),c,(.16,.11,.08))
        c=t.mix(t.m('MULTIPLY',t.m('SUBTRACT',1.0,h),.55),c,(.05,.02,.015)); return P(t,c,.8,t.bump(H,.7,.06),spec=.25)
    mat('tile',tile)
    def slate(t):
        b=t.n('ShaderNodeTexBrick'); t.L.new(uv(t),b.inputs['Vector']); b.inputs['Scale'].default_value=1; b.inputs['Brick Width'].default_value=.32; b.inputs['Row Height'].default_value=.22; b.inputs['Mortar Size'].default_value=.01
        a=A(t); t.L.new(a,b.inputs['Color1']); t.L.new(t.mix(.4,a,(.03,.035,.045)),b.inputs['Color2']); b.inputs['Mortar'].default_value=(.03,.03,.03,1); return P(t,b.outputs[0],.5,t.bump(b.outputs['Fac'],-.4,.02),spec=.4)
    mat('slate',slate)
    mat('roof',lambda t:P(t,t.mix(t.ramp(t.noise(pos(t),.7,5),[(.35,0.0),(.7,.6)]),A(t),(.13,.11,.10)),.9,spec=.2))
    def glass(t):   # col = (lit, random, curtain)
        s=t.n('ShaderNodeSeparateColor'); t.L.new(A(t),s.inputs[0]); l,r,c=s.outputs
        base=t.mix(c,(.018,.022,.030),(.42,.37,.31)); em=t.mix(r,(1.0,.42,.12),(1.0,.62,.28))
        n=t.noise(uv(t),1.7,2); es=t.m('MULTIPLY',l,t.m('MULTIPLY_ADD',n,1.3,.35)); es=t.m('MULTIPLY',es,t.m('MULTIPLY_ADD',c,-.45,1.0))
        return P(t,base,.06,t.bump(t.noise(pos(t),.8,0),.06,.05),spec=.9,emit=em,es=es)
    mat('glass',glass)
    def shop(t):
        s=t.n('ShaderNodeSeparateColor'); t.L.new(A(t),s.inputs[0]); l,r,c=s.outputs
        v=t.n('ShaderNodeTexVoronoi',distance='CHEBYCHEV'); t.L.new(t.vm('MULTIPLY',uv(t),(2.4,1.7,0)),v.inputs['Vector']); v.inputs['Scale'].default_value=1.3
        em=t.mix(.28,(1.0,.58,.25),v.outputs['Color'],'MULTIPLY'); es=t.m('MULTIPLY',l,t.m('MULTIPLY_ADD',v.outputs['Distance'],-1.6,1.9))
        return P(t,(.03,.028,.026),.05,spec=.9,emit=em,es=es)
    mat('shop',shop)
    mat('paint',lambda t:P(t,A(t),.6,spec=.35)); mat('metal',lambda t:P(t,A(t),.42,metal=.7,spec=.5))
    mat('carpaint',lambda t:P(t,A(t),.3,spec=.5,coat=1)); mat('cloth',lambda t:P(t,A(t),.95,spec=.1)); 
    def fabric(t):
        a=A(t); d=t.n('ShaderNodeBsdfDiffuse'); t.L.new(a,d.inputs[0]); r=t.n('ShaderNodeBsdfTranslucent'); t.L.new(a,r.inputs[0]); m=t.n('ShaderNodeMixShader'); m.inputs[0].default_value=.45; t.L.new(d.outputs[0],m.inputs[1]); t.L.new(r.outputs[0],m.inputs[2]); return m.outputs[0]
    mat('fabric',fabric)
    def glow(t):
        e=t.n('ShaderNodeEmission'); t.L.new(A(t),e.inputs[0]); e.inputs[1].default_value=9; return e.outputs[0]
    mat('glow',glow)
    def leaf(t):
        oi=t.n('ShaderNodeObjectInfo').outputs['Random']; a=t.mix(t.m('MULTIPLY',oi,.55),A(t),(.32,.20,.035))
        d=t.n('ShaderNodeBsdfDiffuse'); t.L.new(a,d.inputs[0]); r=t.n('ShaderNodeBsdfTranslucent'); t.L.new(t.mix(1.0,a,(2.2,2.0,.9),'MULTIPLY'),r.inputs[0]); m=t.n('ShaderNodeMixShader'); m.inputs[0].default_value=.5; t.L.new(d.outputs[0],m.inputs[1]); t.L.new(r.outputs[0],m.inputs[2]); return m.outputs[0]
    mat('leaf',leaf); mat('bark',lambda t:P(t,(.10,.07,.05),.95,t.bump(t.noise(t.vm('MULTIPLY',pos(t),(8,8,1.5)),2,3),.6,.03)))
    def asphalt(t):
        p=pos(t); n=t.noise(p,.35,3,.6); c=t.mix(n,(.040,.040,.046),(.105,.098,.095)); c=t.mix(t.ramp(t.noise(p,40,0),[(.3,0.0),(.9,.3)]),c,(.2,.19,.18)); return P(t,c,t.m('MULTIPLY_ADD',n,.3,.58),spec=.12)
    mat('asphalt',asphalt)
    def paving(w,h,c1,c2):
        def f(t):
            b=t.n('ShaderNodeTexBrick'); t.L.new(uv(t),b.inputs['Vector']); b.inputs['Scale'].default_value=1; b.inputs['Brick Width'].default_value=w; b.inputs['Row Height'].default_value=h; b.inputs['Mortar Size'].default_value=.012
            b.inputs['Color1'].default_value=c1+(1,); b.inputs['Color2'].default_value=c2+(1,); b.inputs['Mortar'].default_value=(.09,.08,.075,1)
            n=t.noise(pos(t),.5,5); return P(t,t.mix(t.ramp(n,[(.4,0.0),(.8,.5)]),b.outputs[0],(.14,.12,.11)),t.m('MULTIPLY_ADD',n,.4,.4),t.bump(b.outputs['Fac'],-.3,.01),spec=.35)
        return f
    mat('paving',paving(.9,.6,(.30,.26,.23),(.38,.33,.28))); mat('plaza',paving(1.3,1.3,(.46,.37,.28),(.33,.24,.19)))
    mat('grass',lambda t:P(t,t.mix(t.noise(pos(t),.08,5),(.07,.10,.03),(.20,.17,.06)),.95,spec=.1))
    mat('hill',lambda t:P(t,t.mix(t.ramp(t.noise(pos(t),.03,6,.65),[(.35,0.0),(.65,1.0)]),(.04,.065,.025),(.16,.13,.06)),1,spec=0))
    mat('water',lambda t:P(t,(.03,.05,.06),.16,t.bump(t.noise(t.vm('MULTIPLY',pos(t),(.35,1.0,1)),.9,4,.6),.35,.25),spec=.7))
    def paper(t):   # UV = position on the unfolded A4 sheet in cm
        s=t.n('ShaderNodeSeparateXYZ'); t.L.new(uv(t),s.inputs[0]); x,y=s.outputs[0],s.outputs[1]
        ln=t.m('LESS_THAN',t.m('ABSOLUTE',t.m('SUBTRACT',t.m('FRACT',t.m('DIVIDE',y,.85)),.5)),.045); ln=t.m('MULTIPLY',ln,t.m('GREATER_THAN',y,2.6))
        mg=t.m('LESS_THAN',t.m('ABSOLUTE',t.m('ADD',x,7.6)),.05)
        fib=t.noise(uv(t),2.2,5,.65); c=t.mix(t.ramp(fib,[(.3,0.0),(.8,.35)]),(.90,.88,.83),(.78,.74,.68))
        c=t.mix(t.m('MULTIPLY',ln,.62),c,(.18,.34,.66)); c=t.mix(t.m('MULTIPLY',mg,.75),c,(.80,.12,.10))
        cr=t.n('ShaderNodeAttribute',attribute_name='crease').outputs['Fac']; c=t.mix(t.m('MULTIPLY',cr,.35),c,(.45,.40,.36))
        nb=t.bump(t.noise(uv(t),.55,4,.55),.35,.03)
        p=P(t,c,.7,nb,spec=.25); r=t.n('ShaderNodeBsdfTranslucent'); t.L.new(t.mix(1.0,c,(1.0,.88,.70),'MULTIPLY'),r.inputs[0]); t.L.new(nb,r.inputs['Normal'])
        m=t.n('ShaderNodeMixShader'); m.inputs[0].default_value=.38; t.L.new(p,m.inputs[1]); t.L.new(r.outputs[0],m.inputs[2]); return m.outputs[0]
    mat('paper',paper,haze=False)
    return M
