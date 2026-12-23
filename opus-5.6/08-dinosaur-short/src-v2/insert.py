# v2: 7.5 s added inside the lab scene (3 music bars). Builds audio/voice.wav, audio/words.json for the re-rendered part.
import json,numpy as np,soundfile as sf
D=7.5;SR=24000;R=''
b,_=sf.read(R+'audio/base.wav');M=json.load(open(R+'audio/base.json'))
OFFS=dict(hook=.3022,week=.2775,hook2=.2727,oman=.2465,layers=.2461,laser=.2454,year=.2241,clock=.2212,spin=.2231,moon=.2137,tides=.1998,away=.1998,still=.2004,end1=.1865,end2=.1759)
v=np.zeros(int(67.5*SR))
def put(x,t):i=int(t*SR);v[i:i+len(x)]+=x[:len(v)-i]
for m in M:
    if m['id']=='count':continue
    put(b[int(m['start']*SR):int(m['end']*SR)],m['start']+OFFS[m['id']]+(D if m['start']>22 else 0))
s,_=sf.read(R+'audio/seasonsA.wav');c,_=sf.read(R+'audio/countB.wav')
S0,C0,cut,LAND=22.4,27.1,2.85,30.5
put(s,S0);put(c[:int(cut*SR)],C0)
t372=3.05;put(c[int(cut*SR):],LAND-(t372-cut))
sf.write(R+'audio/voice.wav',v,SR)   # already in video time
O=.3;w=lambda L,o:[dict(w=a,s=round(x+o-O,3),e=round(y+o-O,3)) for a,x,y in L]
W=[dict(id='laser',words=w([('So',17.16,17.28),('scientists',17.28,17.78),('cut',17.78,18.1),('the',18.1,18.26),('fossil',18.26,18.56),('open,',18.56,19.0),('scanned',19.38,19.68),('it',19.68,19.8),('with',19.8,19.9),('a',19.9,20.04),('laser,',20.04,20.34),('and',20.66,20.78),('counted.',20.78,21.2)],0)),
 dict(id='seasons',words=w([('The',.05,.14),('seasons',.14,.46),('are',.46,.68),('written',.68,.86),('in',.86,1.0),('the',1.0,1.14),('shell,',1.14,1.46),('as',1.76,1.9),('the',1.9,2.04),('sea',2.04,2.26),('warmed',2.26,2.66),('and',2.66,2.94),('cooled.',2.94,3.32)],S0)),
 dict(id='count',words=w([('From',.03,.16),('one',.16,.42),('summer',.42,.62),('to',.62,.8),('the',.8,.92),('next,',.92,1.36),('one',1.56,1.78),('year',1.78,2.0),('of',2.0,2.16),('growth:',2.16,2.52)],C0)+w([('372',0,.83),('layers.',.83,1.7)],LAND))]
json.dump(W,open(R+'audio/words.json','w'),indent=1)
