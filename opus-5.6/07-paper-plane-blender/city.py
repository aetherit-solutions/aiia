import math, random
from lib import *
H=lin
WALLS=[H(c) for c in('#E8D3AE','#DDB184','#C98A62','#E3BFA6','#D9A09A','#B9C2B4','#9FB3BE','#EBDFC8','#CFA95F','#C4796A','#E6C98F','#A9A08F')]
BRICKS=[H(c) for c in('#9C5239','#A9654A','#874633','#B27A5A')]
TRIMS=[H(c) for c in('#EFE6D6','#D8CBB6','#F3EEE4')]
TILES=[H(c) for c in('#B65C3A','#A64E33','#C06F48','#964833')]
ACC=[H(c) for c in('#2F5D57','#7A2F2B','#2E4562','#3F5A3A','#B8862F','#5B3A2A','#8C3B45','#446A78')]
DK=H('#26272B')

def facade(b,W,fl,gh,fh,rng,S,det,shop=False,door=False):
    """Facade in plane y=0 (outward -y), x 0..W"""
    wm,wc,tc,sc=S['wm'],S['wc'],S['tc'],S['sc']
    nb=max(1,round((W-.6)/2.55)); bay=W/nb; z0=0
    if shop:
        b.box((0,0,0),(.45,.3,gh),'trim',tc,'bd'); b.box((W-.45,0,0),(W,.3,gh),'trim',tc,'bd')
        ac=S['ac']; b.poly([(.45,.05,0),(W-.45,.05,0),(W-.45,.05,.5),(.45,.05,.5)],'paint',ac)
        b.box((.3,-.12,gh-.85),(W-.3,.1,gh-.1),'paint',ac)
        lit=rng.uniform(.75,1.3) if rng.random()<.85 else .1
        dx=rng.choice([1,W-2.3]) if W>5 else 1
        b.poly([(.45,.2,.5),(W-.45,.2,.5),(W-.45,.2,gh-.85),(.45,.2,gh-.85)],'shop',(lit,rng.random(),0))
        b.poly([(.45,.05,.5),(W-.45,.05,.5),(W-.45,.2,.5),(.45,.2,.5)],'paint',ac)
        n=max(2,int((W-.9)/1.5)); 
        for i in range(n+1):
            x=.45+(W-.9)*i/n; b.box((x-.05,.04,.4),(x+.05,.2,gh-.85),'paint',ac)
        b.box((.45,.06,gh-1.45),(W-.45,.2,gh-1.37),'paint',ac)
        b.box((dx,-.02,0),(dx+1.1,.1,2.5),'paint',vary(ac,rng,.3)); b.poly([(dx+.15,-.03,.8),(dx+.95,-.03,.8),(dx+.95,-.03,2.3),(dx+.15,-.03,2.3)],'shop',(lit,.4,0))
        # sign: raised letters-like bars and lamps
        x=W*.5-1.2
        while x<W*.5+1.2: w=rng.uniform(.12,.3); b.box((x,-.17,gh-.62),(x+w,-.12,gh-.34),'paint',H('#F2E3BE')); x+=w+.09
        if det>1 and rng.random()<.8:
            c2=H('#F1E8D8'); c1=ac if rng.random()<.6 else H('#B4473A'); m=int((W-.5)/.42); d=1.5; za,zb=gh-.8,gh-1.55
            for i in range(m):
                xa=.25+(W-.5)*i/m; xb=.25+(W-.5)*(i+1)/m; c=c1 if i%2 else c2
                b.poly([(xa,-d,zb),(xb,-d,zb),(xb,-.1,za),(xa,-.1,za)],'fabric',c); b.poly([(xa,-d,zb-.28),((xa+xb)/2,-d,zb-.36),(xb,-d,zb-.28),(xb,-d,zb),(xa,-d,zb)],'fabric',c)
        z0=gh; start=1
        b.box((0,-.14,gh-.1),(W,0,gh+.08),'trim',tc,'b')
    else: start=0
    ww,wh=S['ww'],S['wh']; bal=S['bal']; shut=S['shut']
    for f in range(start,fl):
        zb=0 if f==0 else gh+(f-1)*fh; h=gh if f==0 else fh
        for i in range(nb):
            x0=i*bay; x1=x0+bay; cx=(x0+x1)/2; isd=(door and f==0 and i==nb//2)
            a,c=cx-ww/2,cx+ww/2; s=zb+(.85 if f else 1.15); t=min(s+wh,zb+h-.3)
            hasbal=bal and f>0 and det>1 and ((i+f*S['bs'])%S['bp']==0)
            if hasbal: s=zb+.12
            if isd: a,c=cx-.6,cx+.6; s=zb+.02; t=zb+2.5
            rd=.18
            b.poly([(x0,0,zb),(a,0,zb),(a,0,zb+h),(x0,0,zb+h)],wm,wc); b.poly([(c,0,zb),(x1,0,zb),(x1,0,zb+h),(c,0,zb+h)],wm,wc)
            b.poly([(a,0,zb),(c,0,zb),(c,0,s),(a,0,s)],wm,wc); b.poly([(a,0,t),(c,0,t),(c,0,zb+h),(a,0,zb+h)],wm,wc)
            if det>0:
                b.poly([(a,0,s),(a,rd,s),(a,rd,t),(a,0,t)],wm,wc); b.poly([(c,rd,s),(c,0,s),(c,0,t),(c,rd,t)],wm,wc)
                b.poly([(a,0,s),(c,0,s),(c,rd,s),(a,rd,s)],'trim',tc); b.poly([(a,rd,t),(c,rd,t),(c,0,t),(a,0,t)],wm,wc)
            else: rd=-.0
            if isd:
                b.poly([(a,rd,s),(c,rd,s),(c,rd,t),(a,rd,t)],'paint',S['ac']); b.box((a-.18,-.08,0),(a,.02,t+.2),'trim',tc); b.box((c,-.08,0),(c+.18,.02,t+.2),'trim',tc); b.box((a-.25,-.16,t),(c+.25,.02,t+.22),'trim',tc)
                if det>1:
                    for k in(0,1): b.box((a+.1+k*.55,rd-.04,.3),(a+.55+k*.55,rd,1.1),'paint',vary(S['ac'],rng,.3)); b.box((a+.1+k*.55,rd-.04,1.3),(a+.55+k*.55,rd,2.3),'paint',vary(S['ac'],rng,.3))
                continue
            lit=rng.uniform(.5,1.2) if rng.random()<.26 else 0; r=rng.random()
            if det>1:
                q=ww*rng.uniform(.14,.3) if rng.random()<.65 else 0
                cu=rng.uniform(.5,1)
                if q: b.poly([(a,rd,s),(a+q,rd,s),(a+q,rd,t),(a,rd,t)],'glass',(lit,r,cu)); b.poly([(c-q,rd,s),(c,rd,s),(c,rd,t),(c-q,rd,t)],'glass',(lit,r,cu))
                b.poly([(a+q,rd,s),(c-q,rd,s),(c-q,rd,t),(a+q,rd,t)],'glass',(lit,r,0))
                fc=S['fc']; e=.07; y0=rd-.06
                for bx in(((a,y0,s),(a+e,rd,t)),((c-e,y0,s),(c,rd,t)),((a,y0,s),(c,rd,s+e)),((a,y0,t-e),(c,rd,t)),((cx-.035,y0,s),(cx+.035,rd,t)),((a,y0+.02,s+(t-s)*.66),(c,rd,s+(t-s)*.66+.05))): b.box(bx[0],bx[1],'paint',fc,'b')
                if not hasbal: b.box((a-.1,-.1,s-.09),(c+.1,.02,s),'trim',tc,'b')
                if S['lin']: b.box((a-.12,-.07,t),(c+.12,.02,t+.2),'trim',tc,'b')
                if shut:
                    w=ww*.48
                    for xa in(a-w-.02,c+.02):
                        if xa>x0-.02 and xa+w<x1+.04:
                            b.box((xa,-.06,s),(xa+w,0,t),'paint',sc,'b')
                            for k in range(5): zz=s+.12+(t-s-.24)*k/5; b.box((xa+.06,-.085,zz),(xa+w-.06,-.06,zz+(t-s-.24)/5-.07),'paint',tuple(v*.8 for v in sc),'bd')
                if not hasbal and S['fb'] and rng.random()<.35:
                    b.box((a,-.34,s-.05),(c,-.1,s+.16),'paint',H('#7A4430'))
                    for k in range(9): x=rng.uniform(a+.08,c-.08); b.ball((x,-.22+rng.uniform(-.07,.07),s+.24+rng.uniform(0,.1)),rng.uniform(.08,.13),'cloth',rng.choice([H('#C8394A'),H('#4E7A34'),H('#4E7A34'),H('#E7A33A'),H('#D86A8C')]),6,4)
                if hasbal:
                    xa,xb=a-.4,c+.4; b.box((xa,-.95,zb-.08),(xb,0,zb+.06),'trim',tc)
                    for zz in(zb+.18,zb+1.05): b.box((xa,-.93,zz),(xb,-.89,zz+.04),'metal',DK); b.box((xa,-.93,zz),(xa+.04,0,zz+.04),'metal',DK); b.box((xb-.04,-.93,zz),(xb,0,zz+.04),'metal',DK)
                    n=int((xb-xa)/.14)
                    for k in range(n+1): x=xa+.02+(xb-xa-.04)*k/n; b.box((x-.012,-.922,zb+.06),(x+.012,-.898,zb+1.05),'metal',DK,'td')
                    for k in range(6): 
                        for x in(xa+.01,xb-.03): b.box((x,-.9+.15*k,zb+.06),(x+.024,-.876+.15*k,zb+1.05),'metal',DK,'td')
            else: b.poly([(a,rd-.01,s),(c,rd-.01,s),(c,rd-.01,t),(a,rd-.01,t)],'glass',(lit,r,rng.choice([0,0,.5])))
        if det>0 and f>0 and (S['course'] or f==1): b.box((0,-.08,zb-.09),(W,0,zb+.07),'trim',tc,'b')
    return gh+(fl-1)*fh

def building(b,W,D,fl,rng,det,shop,openL,openR):
    gh=3.9 if shop else 3.5; fh=rng.choice([3.0,3.1,3.25]); br=rng.random()<.24; tc=rng.choice(TRIMS)
    S=dict(wm='brick' if br else 'wall',wc=vary(rng.choice(BRICKS if br else WALLS),rng),tc=tc,sc=vary(rng.choice(ACC),rng),ac=vary(rng.choice(ACC),rng),ww=rng.choice([1.0,1.1,1.2]),wh=rng.choice([1.55,1.7,1.8]),bal=rng.random()<.5,bs=rng.choice([0,1]),bp=rng.choice([1,2,2]),shut=(not br) and rng.random()<.55,lin=rng.random()<.6,fc=rng.choice([H('#EFE9DD'),H('#EFE9DD'),H('#3B342E')]),fb=rng.random()<.6,course=rng.random()<.4)
    T0=b.T.copy()
    Hh=facade(b,W,fl,gh,fh,rng,S,det,shop,not shop)
    S2=dict(S,bal=False,fb=False); d2=min(det,2)
    b.T=T0@Matrix.Translation((W,D,0))@Matrix.Rotation(math.pi,4,'Z'); facade(b,W,fl,gh,fh,rng,S2,min(det,1))
    b.T=T0@Matrix.Translation((W,0,0))@Matrix.Rotation(math.pi/2,4,'Z')
    if openR: facade(b,D,fl,gh,fh,rng,S,d2,shop and det>1)
    else: b.poly([(0,0,0),(D,0,0),(D,0,Hh),(0,0,Hh)],S['wm'],S['wc'])
    b.T=T0@Matrix.Translation((0,D,0))@Matrix.Rotation(-math.pi/2,4,'Z')
    if openL: facade(b,D,fl,gh,fh,rng,S,d2,shop and det>1)
    else: b.poly([(0,0,0),(D,0,0),(D,0,Hh),(0,0,Hh)],S['wm'],S['wc'])
    b.T=T0; k=rng.random(); o=.45
    b.box((-.02,-.3,Hh-.25),(W+.02,D+.3,Hh),'trim',tc); 
    if det>1:
        b.box((-.01,-.18,Hh-.42),(W+.01,0,Hh-.25),'trim',tc)
        n=int(W/.45)
        for i in range(n): x=(i+.5)*W/n; b.box((x-.07,-.28,Hh-.40),(x+.07,-.18,Hh-.25),'trim',tc)
    top=Hh
    if k<.62:   # tiled gable
        rh=D*rng.uniform(.2,.27); rc=vary(rng.choice(TILES),rng,.12); m=D/2; e=o*rh/m; th=.14; ex=.12
        hip=W>8 and (openL or openR) and rng.random()<.5; il=min(W*.35,D*.4) if hip and openL else 0; ir=min(W*.35,D*.4) if hip and openR else 0
        A0,B0=(-ex-(.3 if il else 0),-o,Hh-e+th),(W+ex+(.3 if ir else 0),-o,Hh-e+th); C0,D0=(B0[0],D+o,B0[2]),(A0[0],D+o,A0[2]); R0,R1=(-ex+il,m,Hh+rh+th),(W+ex-ir,m,Hh+rh+th)
        if il==0: R0=(A0[0],m,R0[2])
        if ir==0: R1=(B0[0],m,R1[2])
        b.poly([A0,B0,R1,R0],'tile',rc); b.poly([C0,D0,R0,R1],'tile',rc)
        for P0,P1,R,f in((D0,A0,R0,il),(B0,C0,R1,ir)):
            if f: b.poly([P0,P1,R],'tile',rc)
            else: b.poly([P0,P1,R],S['wm'],S['wc'])
        b.poly([(A0[0],-o,A0[2]-th),(B0[0],-o,A0[2]-th),B0,A0],'trim',tc); b.poly([(C0[0],D+o,A0[2]-th),(D0[0],D+o,A0[2]-th),D0,C0],'trim',tc)
        b.poly([(A0[0],-o,A0[2]-th),(A0[0],D+o,A0[2]-th),(C0[0],D+o,A0[2]-th),(C0[0],-o,A0[2]-th)],'trim',tc)
        b.tube(R0,R1,.13,'tile',tuple(c*.85 for c in rc),6); top=Hh+rh
        if det>0:
            for _ in range(rng.choice([1,2,2])):   # chimneys
                x=rng.uniform(.8+il,W-.8-ir); y=m+rng.choice([-1,1])*rng.uniform(.6,m*.5); zz=Hh+rh*(1-abs(y-m)/m); bc=rng.choice(BRICKS); b.box((x-.4,y-.3,zz-.5),(x+.4,y+.3,Hh+rh+.7),'brick',bc); b.box((x-.47,y-.37,Hh+rh+.7),(x+.47,y+.37,Hh+rh+.82),'trim',tc)
                for q in(-.18,.18): b.lathe((x+q,y,Hh+rh+.82),[(.11,0),(.09,.4)],'tile',rng.choice(TILES),8)
            if rng.random()<.6:   # roof windows
                sl=math.atan2(rh,m)
                for x in(W*.3,W*.7):
                    y=m*.45; zz=Hh+rh*(y/m)+th; T=b.T.copy(); b.T=T@Matrix.Translation((x,y,zz))@Matrix.Rotation(sl,4,'X'); b.box((-.45,-.6,-.02),(.45,.6,.08),'metal',DK); b.poly([(-.36,-.5,.085),(.36,-.5,.085),(.36,.5,.085),(-.36,.5,.085)],'glass',(rng.choice([0,0,.9]),.5,0)); b.T=T
    elif k<.80:  # mansard
        rh=2.7; i=1.0; sc=vary(H('#565C6A'),rng,.12); p=[(0,-.1),(W,-.1),(W,D+.1),(0,D+.1)]; ix=(i if openL else 0,i if openR else 0); q=[(ix[0],i),(W-ix[1],i),(W-ix[1],D-i),(ix[0],D-i)]
        for j in range(4): a1,b1=p[j],p[(j+1)%4]; c1,d1=q[(j+1)%4],q[j]; b.poly([(*a1,Hh),(*b1,Hh),(*c1,Hh+rh),(*d1,Hh+rh)],'slate',sc)
        b.poly([(*u,Hh+rh) for u in q],'roof',H('#6A6864')); nb=max(1,round((W-.6)/2.55)); top=Hh+rh
        for j in range(nb):
            cx=(j+.5)*W/nb; b.box((cx-.65,.05,Hh+.35),(cx+.65,1.2,Hh+2.1),'trim',tc,'db'); b.poly([(cx-.45,.04,Hh+.5),(cx+.45,.04,Hh+.5),(cx+.45,.04,Hh+1.9),(cx-.45,.04,Hh+1.9)],'glass',(rng.choice([0,0,.9]),rng.random(),rng.choice([0,.6])))
            b.box((cx-.03,0,Hh+.5),(cx+.03,.05,Hh+1.9),'paint',S['fc']); b.box((cx-.8,-.12,Hh+2.1),(cx+.8,1.3,Hh+2.25),'slate',sc)
        x=rng.choice([.5,W-1.3]); b.box((x,D*.4,Hh),(x+.8,D*.4+1.6,Hh+rh+1.1),'brick',rng.choice(BRICKS)); 
        for q in range(3): b.lathe((x+.4,D*.4+.3+q*.5,Hh+rh+1.1),[(.11,0),(.09,.4)],'tile',rng.choice(TILES),8)
    else:       # flat roof with parapet and clutter
        b.poly([(0,0,Hh+.02),(W,0,Hh+.02),(W,D,Hh+.02),(0,D,Hh+.02)],'roof',H('#A79A8C')); p=.9
        for a,c in(((0,0),(W,.25)),((0,D-.25),(W,D)),((0,.25),(.25,D-.25)),((W-.25,.25),(W,D-.25))): b.box((*a,Hh),(*c,Hh+p),S['wm'],S['wc']); b.box((a[0]-.05,a[1]-.05,Hh+p),(c[0]+.05,c[1]+.05,Hh+p+.1),'trim',tc)
        top=Hh+p
        if det>0:
            b.box((W*.55,D*.5,Hh),(W*.55+2.4,D*.5+2.6,Hh+2.4),S['wm'],S['wc']); b.box((W*.55-.1,D*.5-.1,Hh+2.4),(W*.55+2.5,D*.5+2.7,Hh+2.52),'trim',tc); b.box((W*.55+.7,D*.5-.04,Hh),(W*.55+1.6,D*.5,Hh+2),'paint',S['ac'])
            if rng.random()<.6:
                x,y=W*.25+.3,D*.3; b.lathe((x,y,Hh+1.4),[(1.0,0),(1.0,1.7),(1.08,1.7),(0,2.4)],'paint',H('#7A5238'),14,False,False); 
                for dx in(-.6,.6):
                    for dy in(-.6,.6): b.tube((x+dx,y+dy,Hh),(x+dx,y+dy,Hh+1.4),.06,'metal',DK)
            for _ in range(rng.randint(1,3)): x,y=rng.uniform(1,W-2),rng.uniform(1,D*.45); b.box((x,y,Hh+.1),(x+1.0,y+.7,Hh+.95),'metal',H('#B9B6AE'))
    if det>0 and rng.random()<.5:
        x,y=rng.uniform(1,W-1),D*.5; b.tube((x,y,top-.3),(x,y,top+2.2),.03,'metal',DK,5)
        for q in range(4): b.tube((x-.5+.07*q,y,top+1.4+.22*q),(x+.5-.07*q,y,top+1.4+.22*q),.015,'metal',DK,4)
    b.T=T0; return top

def row(b,face,X,y0,y1,rng,depth,flo,det,shop,oL=True,oR=True):
    """Pack buildings along y; face +1 looks to +x, -1 to -x, front plane at X"""
    L=y1-y0; ws=[]
    while sum(ws)<L: ws.append(rng.uniform(6.5,11.5))
    k=L/sum(ws); ws=[w*k for w in ws]; p=0; last=0
    for i,w in enumerate(ws):
        fl=rng.randint(*flo)
        if last: fl=max(last-1,min(last+1,fl))
        if fl==last and rng.random()<.6: fl=max(flo[0],min(flo[1],fl+rng.choice([-1,1])))
        last=fl; first=i==0; end=i==len(ws)-1
        b.T=(Matrix.Translation((X,y0+p,0))@Matrix.Rotation(math.pi/2,4,'Z')) if face>0 else (Matrix.Translation((X,y1-p,0))@Matrix.Rotation(-math.pi/2,4,'Z'))
        building(b,w,depth+rng.uniform(-.4,.4),fl,rng,det,shop and rng.random()<.75,first and oL,end and oR); p+=w
    b.T=Matrix.Identity(4)

def tower(b,x,y):
    st=H('#D9C09A'); tr=H('#EADCC2'); w=3.2; b.T=Matrix.Translation((x,y,0))
    for i in range(3): e=w+1.5-.4*i; b.box((-e,-e,.15*i),(e,e,.15*(i+1)+.1),'trim',tr)
    b.box((-w-.25,-w-.25,.4),(w+.25,w+.25,4),'trim',st); b.box((-w-.4,-w-.4,4),(w+.4,w+.4,4.35),'trim',tr)
    b.box((-w,-w,4.35),(w,w,22),'brick',H('#B98259'))
    for sx in(-1,1):
        for sy in(-1,1):
            b.cbox((sx*(w-.15),sy*(w-.15),13.2),(.95,.95,17.7),'trim',st)
            for k in range(20): b.cbox((sx*(w-.15),sy*(w-.15),4.7+k*.88),(1.1,1.1,.42),'trim',tr)
    for z in(11,17.0,22): b.box((-w-.4,-w-.4,z),(w+.4,w+.4,z+.35),'trim',tr); b.box((-w-.25,-w-.25,z-.25),(w+.25,w+.25,z),'trim',st)
    B=b.T.copy()
    for k in range(4):
        b.T=B@Matrix.Rotation(k*math.pi/2,4,'Z')
        for z,h in((5.8,3.2),(12.6,2.6)):   # arched slot windows
            for cx in(-.9,.9):
                arc=[(cx+.42*math.cos(a),-w-.02,z+h+.42*math.sin(a)) for a in[math.pi*j/8 for j in range(9)]]
                b.poly([(cx-.42,-w-.02,z),(cx+.42,-w-.02,z)]+arc,'glass',(.8 if (k+cx>1) else 0,.4,0))
                o=[(cx+.62*math.cos(a),-w-.1,z+h+.62*math.sin(a)) for a in[math.pi*j/8 for j in range(9)]]; inn=[(cx+.42*math.cos(a),-w-.1,z+h+.42*math.sin(a)) for a in[math.pi*j/8 for j in range(9)]]
                for j in range(8): b.poly([inn[j],o[j],o[j+1],inn[j+1]],'trim',tr)
                for s in(-1,1): b.box((cx+s*.52-.1,-w-.1,z),(cx+s*.52+.1,-w,z+h),'trim',tr)
                b.box((cx-.7,-w-.22,z-.18),(cx+.7,-w,z),'trim',tr)
        if k==0: b.box((-1,-w-.32,.5),(1,-w-.2,3.3),'paint',H('#4A2E20'))
        # clock face
        c=19.6; R=1.75; y0=-w-.14; circ=lambda r,y,n=40:[(r*math.cos(2*math.pi*j/n),y,c+r*math.sin(2*math.pi*j/n)) for j in range(n)]
        b.grid([circ(R+.22,-w+.02),circ(R+.22,y0-.1),circ(R,y0-.1),circ(R,y0)],'metal',H('#B98B3E'),False); b.poly(circ(R,y0),'glow',(.105,.088,.060))
        for j in range(12):
            a=math.pi*j/6; T=b.T.copy(); b.T=T@Matrix.Translation((0,y0,c))@Matrix.Rotation(a,4,'Y'); l=.42 if j%3==0 else .24; b.box((-.05,-.03,R-.14-l),(.05,0,R-.14),'paint',DK); b.T=T
        for ang,l,wd in((7*30+20,.95,.09),(240,1.4,.06)):   # 19:40
            T=b.T.copy(); b.T=T@Matrix.Translation((0,y0,c))@Matrix.Rotation(math.radians(ang),4,'Y'); b.box((-wd,-.07,-.25),(wd,-.04,l),'paint',DK); b.T=T
    b.T=B; z=22.35; b.box((-w,-w,z),(w,w,z+.7),'trim',st)     # belfry
    for sx in(-1,1):
        for sy in(-1,1): b.cbox((sx*(w-.45),sy*(w-.45),z+2.6),(.9,.9,3.8),'trim',st)
    for k in range(4):
        b.T=B@Matrix.Rotation(k*math.pi/2,4,'Z'); b.cbox((0,-w+.45,z+2.3),(.4,.5,3.2),'trim',tr)
        for cx in(-1.17,1.17):
            r=.98; pts=[(cx+r*math.cos(a),z+3.3+r*math.sin(a)) for a in[math.pi*j/10 for j in range(11)]]
            for yy in(-w,-w+.9):
                for j in range(10): b.poly([(pts[j][0],yy,pts[j][1]),(pts[j][0],yy,z+4.6),(pts[j+1][0],yy,z+4.6),(pts[j+1][0],yy,pts[j+1][1])],'trim',st)
            for j in range(10): b.poly([(pts[j][0],-w,pts[j][1]),(pts[j+1][0],-w,pts[j+1][1]),(pts[j+1][0],-w+.9,pts[j+1][1]),(pts[j][0],-w+.9,pts[j][1])],'trim',tr)
    b.T=B; b.lathe((0,0,z+1.5),[(.95,0),(.85,.15),(.62,.7),(.5,1.3),(.25,1.6),(0,1.65)],'metal',H('#B07A34'),18)
    z+=4.6; b.box((-w-.5,-w-.5,z),(w+.5,w+.5,z+.4),'trim',tr); g=H('#5E9486'); e=w+.35
    rings=[(e,0),(e*.62,1.6),(e*.36,4.2),(.12,8.6)]
    for (r0,h0),(r1,h1) in zip(rings,rings[1:]):
        for k in range(4):
            b.T=B@Matrix.Rotation(k*math.pi/2,4,'Z'); b.poly([(-r0,-r0,z+.4+h0),(r0,-r0,z+.4+h0),(r1,-r1,z+.4+h1),(-r1,-r1,z+.4+h1)],'slate',g)
    b.T=B; b.tube((0,0,z+8.8),(0,0,z+11.4),.06,'metal',H('#C79A45')); b.ball((0,0,z+9.6),.28,'metal',H('#D9A94C')); b.box((-.02,-.9,z+10.8),(.02,.7,z+11.1),'metal',H('#D9A94C'))
    b.T=Matrix.Identity(4)

def tree_mesh(MATS,seed,h=6.2,cr=1.9,leaves=5200):
    r=random.Random(seed); b=MB(); th=h*.42; b.tube((0,0,0),(.05,.03,th),.17,'bark',n=8,r2=.12)
    blobs=[(r.uniform(-.5,.5)*cr,r.uniform(-.5,.5)*cr,h*.55+r.uniform(0,.32)*h,cr*r.uniform(.5,.72)) for _ in range(9)]
    for x,y,z,q in blobs: b.tube((.05,.03,th*.9),(x*.8,y*.8,z),.07,'bark',n=5,r2=.02)
    for i in range(leaves):
        x,y,z,q=r.choice(blobs); d=Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,1))).normalized(); p=Vector((x,y,z))+d*q*(r.random()**.33)*Vector((1,1,.85)).length/1.65
        n=(d+Vector((r.gauss(0,.6),r.gauss(0,.6),r.gauss(0,.6)))).normalized(); u=n.orthogonal().normalized(); u=Matrix.Rotation(r.uniform(0,6.28),3,n)@u; w=n.cross(u); s=r.uniform(.09,.17)
        g=r.random(); c=(.085+.09*g,.16+.09*g,.03+.012*g); b.poly([tuple(p-u*s),tuple(p-w*s*.55),tuple(p+u*s),tuple(p+w*s*.55)],'leaf',c)
    return b.mesh('tree%d'%seed,MATS)

def car_mesh(MATS,col,kind):
    b=MB(); L=4.2; hw=.88; van=kind=='van'
    def ring(y,w,z0,z1,p=4.5,n=20):
        o=[]
        for j in range(n):
            a=2*math.pi*j/n+math.pi/n; c,s=math.cos(a),math.sin(a); o.append((w*math.copysign(abs(c)**(2/p),c),y,(z0+z1)/2+(z1-z0)/2*math.copysign(abs(s)**(2/p),s)))
        return o
    st=[(-2.1,.60,.42,.70),(-2.06,.76,.32,.80),(-1.85,.85,.24,.88),(-1.2,hw,.2,.94),(0,.9,.2,.96),(1.0,hw,.2,.93),(1.6,.85,.22,.82),(2.0,.76,.28,.72),(2.1,.6,.38,.62)]
    if van: st=[(-2.1,.7,.4,.9),(-2.0,.86,.28,1.0),(-1,.9,.2,1.05),(0,.9,.2,1.05),(1.3,.88,.2,1.0),(1.9,.8,.28,.85),(2.05,.65,.38,.7)]
    rows=[ring(*s) for s in st]; b.grid(rows,'carpaint',col); b.poly(rows[0],'carpaint',col); b.poly(rows[-1][::-1],'carpaint',col)
    cab=[(-1.75,.70,.8,.95),(-1.25,.70,.8,1.38),(-.6,.70,.8,1.47),(.1,.70,.8,1.46),(.45,.70,.8,1.36),(1.15,.72,.8,.93)]
    if van: cab=[(-2.02,.78,.9,1.1),(-1.95,.80,.9,1.85),(-1,.82,.9,1.95),(.5,.80,.9,1.9),(.8,.78,.9,1.75),(1.5,.76,.9,1.0)]
    cr=[ring(*s,p=5,n=20) for s in cab]
    def cm(i,j): return 'carpaint' if (j in(4,5) or (j in(3,6)) or j in range(10,20)) and i in range(1,len(cab)-2) else 'glass'
    b.grid(cr,cm,lambda i,j:col if cm(i,j)=='carpaint' else (0,0,0))
    for y in(-1.3,1.32):
        for s in(-1,1):
            T=b.T.copy(); b.T=Matrix.Translation((s*.80,y,.33))@Matrix.Rotation(math.pi/2,4,'Y'); b.lathe((0,0,-.11),[(.28,0),(.33,.02),(.33,.2),(.28,.22)],'cloth',(.02,.02,.022),18); b.lathe((0,0,-.13),[(.05,0),(.2,.01),(.21,.05),(.21,.21),(.2,.25),(.05,.26)],'metal',(.5,.5,.52),12); b.T=T
    for s in(-1,1):
        b.cbox((s*.60,2.02,.60),(.26,.14,.12),'glow',(.35,.27,.16)); b.cbox((s*.62,-2.07,.68),(.22,.08,.12),'glow',(.22,.012,.006)); b.cbox((s*.95,.75,1.0),(.16,.1,.1),'carpaint',col)
    b.cbox((0,2.09,.4),(.9,.05,.12),'cloth',(.02,.02,.02)); b.cbox((0,-2.12,.52),(.42,.03,.1),'paint',(.8,.8,.76)); return b.mesh('car',MATS)

def person_parts(MATS,r):
    top=rng_c=vary(r.choice([H('#B8433A'),H('#2F4B6E'),H('#D9C7A2'),H('#4F6B4A'),H('#E1A53A'),H('#6C5A7D'),H('#EDE7DA'),H('#33343A')]),r); leg=vary(r.choice([H('#2B3246'),H('#3D3A37'),H('#7A6A55'),H('#1F2024')]),r); skin=r.choice([H('#E2B08C'),H('#A66F4B'),H('#6E452F'),H('#EFC7A6')]); hair=r.choice([H('#2A1C14'),H('#4F3220'),H('#8A5A2C'),H('#1A1716')])
    b=MB(); rows=[]
    for z,w,d in((.86,.17,.11),(1.0,.165,.105),(1.2,.19,.12),(1.38,.21,.12),(1.46,.15,.09),(1.5,.06,.06)): rows.append([(w*math.cos(2*math.pi*j/12),d*math.sin(2*math.pi*j/12),z) for j in range(12)])
    b.grid(rows,'cloth',top); b.tube((0,0,1.46),(0,.01,1.58),.05,'cloth',skin); b.ball((0,.01,1.67),.115,'cloth',skin,12,8,(.88,1,1.15)); b.ball((0,-.02,1.71),.125,'cloth',hair,12,8,(.92,1,1.0))
    if r.random()<.4: b.cbox((.0,-.17,1.22),(.28,.14,.38),'cloth',r.choice(ACC))
    body=b.mesh('pb',MATS); l=MB(); l.tube((0,0,0),(0,.01,-.42),.085,'cloth',leg,8,.06); l.tube((0,.01,-.42),(0,-.01,-.82),.06,'cloth',leg,8,.045); l.box((-.045,-.07,-.88),(.045,.18,-.8),'cloth',(.03,.025,.02)); a=MB(); a.tube((0,0,0),(0,0,-.3),.05,'cloth',top,8,.042); a.tube((0,0,-.3),(0,.07,-.56),.042,'cloth',top,8,.03); a.ball((0,.08,-.6),.045,'cloth',skin,6,5)
    return body,l.mesh('pl',MATS),a.mesh('pa',MATS)
