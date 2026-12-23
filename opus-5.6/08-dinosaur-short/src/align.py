# word timings: whisper gives times, the script gives the text
import json,re,difflib
import soundfile as sf,numpy as np
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
m=WhisperModel('small.en',device='cpu',compute_type='int8',cpu_threads=4)
seg,_=m.transcribe(resample_poly(sf.read('audio/voice.wav')[0],2,3).astype(np.float32),word_timestamps=True,beam_size=5,vad_filter=False)
W=[(w.word.strip(),w.start,w.end) for s in seg for w in s.words]
print(' '.join(w[0] for w in W))
meta=json.load(open('audio/voice.json'));out=[]
n=lambda s:re.sub(r'[^a-z0-9]','',s.lower())
for s in meta:
    ws=[w for w in W if s['start']-.15<=(w[1]+w[2])/2<=s['end']+.15]
    tx=s['text'].split(); a=[n(x) for x in tx]; b=[n(w[0]) for w in ws]
    T=[None]*len(tx)
    for i,j,k in difflib.SequenceMatcher(None,a,b,autojunk=False).get_matching_blocks():
        for q in range(k): T[i+q]=[ws[j+q][1],ws[j+q][2]]
    miss=[tx[i] for i in range(len(tx)) if T[i] is None]
    # fill gaps by interpolation
    i=0
    while i<len(tx):
        if T[i] is None:
            j=i
            while j<len(tx) and T[j] is None: j+=1
            t0=T[i-1][1] if i else s['start']; t1=T[j][0] if j<len(tx) else s['end']
            for q in range(i,j): T[q]=[t0+(t1-t0)*(q-i)/(j-i),t0+(t1-t0)*(q-i+1)/(j-i)]
            i=j
        else: i+=1
    if miss: print(s['id'],'interpolated',miss,'heard',[w[0] for w in ws])
    T[0][0]=max(T[0][0],s['start'])
    if s['id']=='count': T[3][1]=22.45; T[4][0]=22.74  # whisper starts '372' late: the pause ends at 22.6
    out.append(dict(s,words=[dict(w=w,s=round(t[0],3),e=round(t[1],3)) for w,t in zip(tx,T)]))
json.dump(out,open('audio/words.json','w'),indent=1)
