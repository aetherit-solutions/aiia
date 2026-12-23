import numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,resample_poly,fftconvolve
SR=48000;DUR=67.5;D=7.5;ZT=lambda t:t+(D if t>=22.9 else 0);N=int(SR*DUR);rng=np.random.default_rng(7)
mus=np.zeros((N,2));fx=np.zeros((N,2))
T=lambda d:np.arange(int(d*SR))/SR
def flt(x,kind,f,o=2):return sosfilt(butter(o,f,kind,fs=SR,output='sos'),x,axis=0)
RAW=False
def put(b,x,t,g=1,pan=0):
    i=int((t if RAW else ZT(t))*SR)  # v2: everything after the count moves by D
    if i>=N:return
    x=x[:N-i];l=np.cos((pan+1)*np.pi/4)*1.414;r=np.sin((pan+1)*np.pi/4)*1.414
    b[i:i+len(x),0]+=x*g*l;b[i:i+len(x),1]+=x*g*r
F=lambda m:440*2**((m-69)/12)
def mar(m,d=.9):t=T(d);f=F(m);return (np.sin(2*np.pi*f*t)*np.exp(-t*5.5)+.32*np.sin(2*np.pi*f*3.93*t)*np.exp(-t*19)+.1*np.sin(2*np.pi*f*9.2*t)*np.exp(-t*45))*np.minimum(1,t/.003)
def bell(m,d=2.6):t=T(d);f=F(m);return sum(a*np.sin(2*np.pi*f*k*t)*np.exp(-t*q) for k,a,q in((1,1,1.8),(2.01,.45,2.8),(3.02,.2,4.5),(5.1,.08,8)))*np.minimum(1,t/.002)
def pad(ms,d,cut=1100):
    t=T(d+1.2);x=np.zeros((len(t),2))
    for m in ms:
        for k,(dt,p) in enumerate(((-.07,0),(.0,1),(.08,.5))):
            s=sum(np.sin(2*np.pi*F(m+dt)*h*t+k*1.7+h)/h**1.5 for h in range(1,7));x[:,0]+=s*(1-p*.6);x[:,1]+=s*(.4+p*.6)
    e=np.minimum(1,t/.7)*np.minimum(1,(d+1.2-t)/1.2);return flt(x*e[:,None],'low',cut)/len(ms)/2.4
def bass(m,d):t=T(d);return (np.sin(2*np.pi*F(m)*t)+.25*np.sin(4*np.pi*F(m)*t))*np.minimum(1,t/.015)*np.minimum(1,(d-t)/.08)*np.exp(-t*1.1)
def kick():t=T(.3);return np.sin(2*np.pi*(46*t+52*(1-np.exp(-t*32))/32))*np.exp(-t*13)
def noise(d):return rng.standard_normal(int(d*SR))
def shk(d=.07):t=T(d);return flt(noise(d),'high',6500)*np.exp(-t*55)
# ---- music, 96 bpm, bars of 2.5 s ----
B=2.5;S=B/16
PR=[(50,[62,66,69,74]),(47,[59,62,66,71]),(43,[59,62,67,71]),(45,[57,61,64,69])]
SP=[(47,[59,62,66,69]),(43,[59,62,66,67]),(50,[57,62,64,66]),(45,[57,61,62,64])]
RAW=True
for b,x0,lng in [(b,b*B,0) for b in range(9)]+[(9,22.5,1),(10,25.0,1),(11,27.5,1)]+[(b,b*B+D,0) for b in range(9,24)]:  # three extra lab bars
    t0=22.5 if lng else b*B;sec='land' if t0<7.5 else 'sea' if t0<17.5 else 'lab' if t0<25 else 'space' if t0<50 else 'end'
    root,ch=(SP if sec in('space','lab') else PR)[b%4]
    if b==23:root,ch=PR[0]
    if b==22:root,ch=PR[0]
    ts=t0;t0=x0
    p=pad([m-12 if sec=='space' else m for m in ch],B,dict(land=1300,sea=700,lab=900,space=1000,end=1000)[sec])
    i=int(t0*SR);p=p[:N-i];mus[i:i+len(p)]+=p*dict(land=.20,sea=.30,lab=.2,space=.34,end=.28)[sec]
    pat=dict(land=[0,3,6,8,10,12,14],sea=[0,4,7,10,14],lab=[0,2,4,6,8,10,12,14],space=[0,6,12],end=[0,4,8,12])[sec]
    for k,s in enumerate(pat):
        m=ch[[0,2,1,3,2,1,3,2][k%8]]+(12 if sec in('sea','end') else 0)
        if ts+s*S>58.4:continue
        put(mus,mar(m) if sec!='end' else bell(m,1.6)*.5,t0+s*S,dict(land=.26,sea=.17,lab=.15,space=.16,end=.2)[sec]*(1 if s%8==0 else .75),pan=.45*(-1)**k)
    if sec!='end':
        for s,l in ((0,1.1),(10,.55)):put(mus,bass(root-12 if root>45 else root,l),t0+s*S,.34)
    if sec in('land','lab') or (sec=='space' and 32.5<=ts<47.5):
        for s in (0,8) if sec!='land' else (0,6,8):put(mus,kick(),t0+s*S,.42)
        for s in range(2,16,4):put(mus,shk(),t0+s*S,.10,.3)
RAW=False
# ---- effects ----
def whoosh(d,f0,f1,pk=.5):
    n=noise(d);t=np.linspace(0,1,len(n));out=np.zeros_like(n);K=12
    for k in range(K):
        c=f0*(f1/f0)**((k+.5)/K);w=np.exp(-((t-(k+.5)/K)*K/1.3)**2);out+=flt(n,'band',[c*.6,min(c*1.6,20000)])*w
    e=np.where(t<pk,(t/pk)**2,((1-t)/(1-pk))**1.5);return out*e
def pop(f=500):t=T(.12);return np.sin(2*np.pi*(f*t+f*1.6*t*t*4))*np.exp(-t*34)*np.minimum(1,t/.002)
def tick(f=2400):t=T(.03);return (np.sin(2*np.pi*f*t)*.6+noise(.03)*.3)*np.exp(-t*170)
def clack():t=T(.09);return flt(noise(.09),'band',[700,4200])*np.exp(-t*70)+.6*np.sin(2*np.pi*190*t)*np.exp(-t*55)
P=lambda *a,**k:put(fx,*a,**k)
for i in range(7):P(pop(380+45*i),.45+i*.155,.35)
P(bell(74,1.2),1.5,.16)
for i in range(7):P(pop(520+i*55),3.92+i*.09,.3,pan=-.6+i*.12)
P(whoosh(1.7,2600,260,.45),5.55,.55)
t=T(.9);P(flt(noise(.9),'band',[500,3500])*np.exp(-t*5)*np.minimum(1,t/.05),6.25,.42)
for i in range(16):
    u=T(.09);f=500+rng.random()*900;P(np.sin(2*np.pi*(f*u+f*3*u*u))*np.exp(-u*30),6.7+rng.random()*2.2,.09,pan=rng.random()*1.4-.7)
P(pop(300),11.12,.4);P(bell(81,1.3),11.88,.14)
for i in range(4):P(mar([74,78,81,86][i]),13.15+.82*i+.33,.42,.3);P(bell([74,78,81,86][i],1),13.15+.82*i+.33,.07)
P(whoosh(.8,400,3800,.55),16.75,.5)
t=T(.95);P((flt(noise(.95),'band',[1800,6500])*.6+.25*np.sign(np.sin(2*np.pi*170*t))*(.6+.4*np.sin(2*np.pi*31*t)))*np.minimum(1,t/.06)*np.minimum(1,(.95-t)/.12),17.52,.13)
P(whoosh(.6,900,300,.25),18.4,.3);P(clack(),18.42,.5);P(whoosh(.9,300,3000,.6),18.95,.42)
RAW=True
d=3.25+D;t=T(d);k=np.interp(t,[0,1.2,9.0,d],[0,.25,.6,1]);lev=np.interp(t,[0,1.2,2.4,9.2,d],[1,1,.3,.35,1]);ph=2*np.pi*np.cumsum(190+260*k**2)/SR;P((np.sin(ph)+.4*np.sin(2.01*ph)+.2*np.sin(3*ph))*(.75+.25*np.sin(2*np.pi*11*t))*np.minimum(1,t/.1)*np.minimum(1,(d-t)/.08)*lev,19.72,.075)
# one tick per layer while slow, then a fast ratchet
def herm(r,a,b,ya,yb,ma,mb):
    h=b-a;k=(r-a)/h;q=k*k;p=q*k;return (2*p-3*q+1)*ya+(p-2*q+k)*h*ma+(3*q-2*p)*yb+(p-q)*h*mb
WIN,LAND=25.9,30.45  # same count curve as scenesA.js
cnt=lambda t:430/64*np.clip((t-19.75)/.95,0,1) if t<20.7 else herm(t,20.7,WIN,430/64,186,6,52) if t<WIN else herm(t,WIN,LAND,186,372,52,10)
last=0;lt=0
for tt in np.arange(19.75,LAND,.004):
    n=int(cnt(tt))
    if n>last and tt-lt>(.028 if tt<21.5 else .085):P(tick(1700+n*3),tt,.32 if tt<21.5 else .13,pan=.2);last=n;lt=tt
P(bell(74,1.6),22.55,.09);P(bell(69,1.6),WIN,.09)  # summer, winter labels
RAW=False
for j,m in enumerate((74,78,81,86)):P(bell(m,2.2),22.97+j*.02,.15)
P(whoosh(1.5,350,2200,.6),25.55,.36)
for i in range(12):P(bell(74+[0,4,7,12][i%4]+12*(i//4)-12,.7),26.95+2.5*i/12,.045,pan=np.sin(i))
P(whoosh(1.3,260,2600,.65),29.35,.5)
for i in range(24):P(tick(2100),30.95+1.02*(.5-.5*np.cos(np.pi*i/23)),.3)
P(mar(57),31.97,.4);P(mar(56),32.09,.4)
tt=33.1
while tt<36.8:
    v=1-np.clip((tt-34.9)/2,0,1);P(whoosh(.42,500,1500+900*v,.5),tt,.17+.13*v,pan=.6*np.sin(tt*7));tt+=.25+.35*(1-v)
t=T(2.4);P(np.sin(2*np.pi*(38*t+34*(1-np.exp(-t*9))/9))*np.exp(-t*2)*np.minimum(1,t/.008),37.32,.62);P(whoosh(.9,200,1100,.6),36.85,.55)
P(whoosh(1.1,900,250,.4),38.4,.3)
t=T(2.4);P(flt(noise(2.4),'band',[250,900])*np.sin(np.pi*t/2.4)**2,38.9,.34)
d=2.4;t=T(d);v=1-.45*t/d;ph=2*np.pi*np.cumsum(880*v+14*np.sin(2*np.pi*27*t))/SR
P((flt(np.sign(np.sin(ph)),'band',[700,3200])*.35+flt(noise(d),'band',[900,3500])*.9)*np.minimum(1,t/.15)*np.minimum(1,(d-t)/.7),41.2,.085)
d=2.0;t=T(d);ph=2*np.pi*np.cumsum(147*2**(t/d))/SR;P(np.sin(ph)*np.sin(np.pi*t/d)**2,44.0,.12)
P(whoosh(.8,1200,300,.5),45.8,.34);t=T(.3);P(np.sin(2*np.pi*95*t)*np.exp(-t*16),46.72,.5)
for i in range(12):P(mar(62+[0,2,4,7,9,12,14,16,19,21,24,26][i],.4),46.85+1.55*(i/11)**.9,.2+.01*i)
P(whoosh(.7,2200,300,.35),48.72,.4)
for i in range(14):P(tick(1500+60*i),49.1+1.15*i/14,.18)
t=T(1.4);P(flt(noise(1.4),'low',180)*np.sin(np.pi*t/1.4)**2,49.0,.75);P(bell(81,1.4),50.27,.12)
P(whoosh(.95,2200,350,.45),50.6,.45)
for x in (51.35,52.35,58.75):P(clack(),x+.02,.55);P(clack(),x+.27,.4)
d=2.9;t=T(d);k=t/d;w=flt(noise(d),'band',[400,1800])*(.6+.4*np.sin(2*np.pi*np.cumsum(3+13*np.sin(np.pi*k))/SR));P(w*np.sin(np.pi*k)**1.3,53.0,.24)
for i in range(16):P(mar(74+[0,2,4,7,9][i%5]+12*((i//5)%2),.4),53.1+2.7*i/16,.09,pan=np.sin(i*1.3))
P(clack(),56.62,.8);P(clack(),56.87,.6)
for j,m in enumerate((62,69,74,78,81,86,90)):P(bell(m,3.2),56.66+j*.045,.17,pan=-.5+j*.16)
# reverb
ir=rng.standard_normal((int(1.7*SR),2))*np.exp(-T(1.7)*4.2)[:,None];ir=flt(flt(ir,'low',5200),'high',250);ir/=np.sqrt((ir**2).sum(0))
rv=lambda x:np.stack([fftconvolve(x[:,c],ir[:,c])[:N] for c in(0,1)],1)
mus=mus+.28*rv(mus);fx=fx+.2*rv(fx)
# voice
v,sr=sf.read('audio/voice.wav');v=resample_poly(v,2,1);assert sr*2==SR
v=flt(v,'high',85);v+=.22*flt(v,'high',3800)
env=np.sqrt(flt(v**2,'low',12,1).clip(1e-9));thr=.10;g=np.where(env>thr,(env/thr)**(-.5),1);v=v*g;v/=np.abs(v).max();
vo=np.zeros(N);o=0;vo[:min(N,len(v))]=v[:N]  # voice.wav is already in video time
ve=np.sqrt(flt(vo**2,'low',4,1).clip(0));du=1-.66*np.clip(ve/.10,0,1);du=flt(du,'low',5,1)
fd=1-.5*np.clip(ve/.10,0,1)
mus/=np.sqrt((mus**2).mean());fx/=np.abs(fx).max()
mix=vo[:,None]*.72+mus*.042*du[:,None]+fx*.225*fd[:,None]
f=np.ones(N);f[-int(.6*SR):]=np.linspace(1,0,int(.6*SR))**1.5;mix*=f[:,None]
mix=np.tanh(mix*1.05)
sf.write('audio/mix.wav',mix,SR,subtype='PCM_24')
r=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-9)
q=ve>.05
print('voice rms while speaking',round(r(vo[q]*.72),1),'music+fx under voice',round(r((mus*.042*du[:,None]+fx*.225*fd[:,None])[q]),1),'music alone',round(r((mus*.042*du[:,None])[~q]),1))
