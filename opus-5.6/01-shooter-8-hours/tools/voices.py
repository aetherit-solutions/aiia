import json,numpy as np,os,subprocess,sys
from scipy import signal
from kokoro_onnx import Kokoro
import soundfile as sf
D=json.load(open('src/lines.json')); k=Kokoro('.cache/kok/kokoro-v1.0.onnx','.cache/kok/voices-v1.0.bin'); SR=24000; os.makedirs('assets/voice',exist_ok=True); os.makedirs('tmp/v',exist_ok=True)
def trim(a,th=.012):
    i=np.where(np.abs(a)>th)[0]; return a[max(0,i[0]-600):i[-1]+1800] if len(i) else a
def pitch(a,f): # f>1 higher (resample)
    n=int(len(a)/f); return signal.resample(a,n)
def bp(a,lo,hi): s=signal.butter(2,[lo,hi],'bp',fs=SR,output='sos'); return signal.sosfilt(s,a)
def comb(a,ms,g):
    d=int(SR*ms/1000); o=np.concatenate([a,np.zeros(SR//5)]); 
    for i in range(d,len(o)): o[i]+=g*o[i-d]
    return o
def comb_f(a,ms,g): d=int(SR*ms/1000); b=[1]; A=np.zeros(d+1); A[0]=1; A[d]=-g; return signal.lfilter(b,A,np.concatenate([a,np.zeros(SR//5)]))
def verb(a,t,w,seed=1):
    r=np.random.default_rng(seed); n=int(SR*t); ir=r.standard_normal(n)*np.exp(-6.9*np.arange(n)/n); ir=bp(ir,250,4200); ir/=np.sqrt((ir**2).sum()); o=np.concatenate([a,np.zeros(n)]); return o+w*signal.fftconvolve(a,ir)[:len(o)] if len(a)+n-1>=len(o) else o
def norm(a,r=.12): a=a/np.sqrt((a**2).mean()+1e-9)*r; return np.tanh(a*1.2)/1.2
def hollow(a,p=1.0,res=(4.1,6.7),g=.42):
    a=pitch(a,p); o=.62*a; o=np.concatenate([o,np.zeros(SR//5)]); 
    for i,r in enumerate(res): o+=.30*comb_f(a,r,g)
    t=np.arange(len(o))/SR; o=o*(.88+.12*np.sin(2*np.pi*46*t)); return bp(o,170,7000)+.2*bp(o,2200,5200)
def say(txt,v,sp=1.0):
    a,_=k.create(txt,voice=v,speed=sp,lang='en-gb' if v[0]=='b' else 'en-us'); return trim(np.asarray(a,float).ravel())
def blend(a,b,w): return k.get_voice_style(a)*(1-w)+k.get_voice_style(b)*w
def mk(txt,v,sp):
    if isinstance(v,str): return say(txt,v,sp)
    a,_=k.create(txt,voice=v,speed=sp,lang='en-gb'); return trim(np.asarray(a,float).ravel())
ilse=blend('bf_isabella','bf_emma',.45); ninth=blend('bf_lily','af_nicole',.45)
def out(id,a,r=.12):
    a=norm(a,r); f=min(1200,len(a)//4); a[-f:]*=np.linspace(1,0,f); sf.write(f'tmp/v/{id}.wav',a,SR); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'tmp/v/{id}.wav','-ac','1','-b:a','48k',f'assets/voice/{id}.mp3'],check=True)
only=sys.argv[1:]
for id,(who,txt) in D['voice'].items():
    if only and not any(id.startswith(o) for o in only): continue
    if who=='Ilse': a=pitch(mk(txt,ilse,1.0),.945); a=bp(a,190,6800)*.9+.35*bp(a,700,3000); a=np.tanh(a*1.6)*.7; out(id,verb(a,.22,.10))
    elif who=='The Foreman':
        a=hollow(mk(txt,'bm_lewis',.88),.76,(7.9,11.3),.5); out(id,verb(a,1.1,.35),.14)
    elif who=='The Prima Donna':
        a=hollow(mk(txt,blend('bf_alice','af_bella',.5),.9),1.13,(3.7,6.1),.5); out(id,verb(a,1.9,.6),.13)
    else:
        a=mk(txt,ninth,.86); L=[hollow(a,p,(5.3,8.9),.5) for p in (.90,.80,1.19)]; n=max(map(len,L)); L=[np.concatenate([x,np.zeros(n-len(x))]) for x in (signal.resample(l,int(len(a))) if 0 else l for l in L)]; 
        base=hollow(a,.90,(5.3,8.9),.5); lo=signal.resample_poly(base,1,1); t=np.arange(len(base))/SR; o=base+.35*np.roll(base,int(.017*SR))*np.sin(2*np.pi*.7*t+1)+.3*np.roll(base,int(.031*SR)); out(id,verb(o,1.6,.55),.11)
P={'footman':('bm_george',1.0,.98),'carver':('bf_lily',1.08,1.05),'warden':('bm_lewis',.9,.80),'lamplighter':('bm_daniel',.85,.88),'matron':('bf_emma',.92,1.02),'seraph':('bf_isabella',.8,1.22)}
if not only or 'barks' in only:
    for t,B in D['barks'].items():
        v,sp,p=P[t]
        for kd,L in B.items():
            for i,x in enumerate(L): a=hollow(say(x,v,sp),p,(3.1+len(t)*.2,5.7) if t!='warden' else (7.9,11.3),.5); out(f'{t}_{kd}_{i}',verb(a,.5 if t!='seraph' else 2.0,.22 if t!='seraph' else .7),.13)

T={'t1a':('bm_fable',1.05,1.),'t1b':('bf_alice',.95,1.),'t1c':('bf_lily',1.1,1.34),'t2a':('bf_emma',1.12,1.04),'t2b':('bm_george',.98,.86),'t2c':('af_heart',1.0,1.),'t3a':('bm_daniel',1.05,1.05),'t4a':('bm_lewis',1.02,1.),'t4b':('bm_fable',1.12,.94),'t5a':('am_fenrir',1.1,1.),'t5b':('bf_isabella',1.1,.9),'t6a':('bm_fable',1.08,1.06),'t6b':('bm_lewis',.94,.94)}
for i,(id,(who,txt)) in enumerate(D['town'].items()):
    if only and 'town' not in only and id not in only: continue
    v,sp,pi=T[id]; a=pitch(say(txt,v,sp),pi); a=.75*bp(a,160,2100)+.22*bp(a,2000,5200); r=np.random.default_rng(i); kn=np.zeros(int(SR*.95)) # heard through a door: knocks, then the voice
    for j in range(3):
        t=np.arange(int(SR*.16))/SR; h=np.sin(2*np.pi*(118+9*j)*t)*np.exp(-t*38)+.35*r.standard_normal(len(t))*np.exp(-t*160); o=int(SR*(.05+.19*j)); kn[o:o+len(t)]+=h*.5
    out(id,verb(np.concatenate([kn*.32,a]),.6 if id!='t3a' else 1.8,.25 if id!='t3a' else .6),.13)
