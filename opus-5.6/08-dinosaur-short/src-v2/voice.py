import json,sys,numpy as np,soundfile as sf
from kokoro_onnx import Kokoro
voice=sys.argv[1]; speed=float(sys.argv[2]); out=sys.argv[3]
S=json.load(open('src/script.json'))
k=Kokoro('models/kokoro.onnx','models/voices.bin')
def trim(a,th=.006,pad=600):
    i=np.where(np.abs(a)>th)[0]; return a[max(0,i[0]-pad):i[-1]+pad*3]
parts=[];t=0;meta=[];sr=24000
for s in S:
    a,sr=k.create(s.get('say',s['text']),voice=voice,speed=speed*s.get('speed',1),lang='en-us'); a=trim(a)
    f=int(.004*sr); a[:f]*=np.linspace(0,1,f); a[-f*4:]*=np.linspace(1,0,f*4)
    meta.append(dict(id=s['id'],text=s['text'],start=t,end=t+len(a)/sr))
    gap=np.zeros(int(s['gap']*sr)); parts+=[a,gap]; t+=(len(a)+len(gap))/sr
    print(f"{meta[-1]['start']:6.2f}-{meta[-1]['end']:6.2f} {s['id']}: {s['text']}")
x=np.concatenate(parts); sf.write(out+'.wav',x,sr); json.dump(meta,open(out+'.json','w'),indent=1); print('total',t)
