import json,numpy as np,soundfile as sf
from kokoro_onnx import Kokoro
from faster_whisper import WhisperModel
from scipy.signal import resample_poly
R=''
k=Kokoro(R+'models/kokoro.onnx',R+'models/voices.bin');m=WhisperModel(R+'models/w',device='cpu',compute_type='int8',cpu_threads=4)
def trim(a,th=.006,pad=600):
    i=np.where(np.abs(a)>th)[0]; return a[max(0,i[0]-pad):i[-1]+pad*3]
for n,s in {'seasonsA':"The seasons are written in the shell, as the sea warmed and cooled.",'seasonsB':"The seasons are written in the shell as the sea warmed and cooled.",
 'countA':"From one summer to the next, one year of growth: three hundred and seventy-two layers.",'countB':"From one summer to the next, one year of growth. Three hundred and seventy-two layers."}.items():
    a,sr=k.create(s,voice='af_heart',speed=.95,lang='en-us');a=trim(a);sf.write(R+f'audio/{n}.wav',a,sr)
    q,_=m.transcribe(resample_poly(a,2,3).astype(np.float32),word_timestamps=True)
    print(n,round(len(a)/sr,2),' '.join(f"{w.word.strip()}@{w.start:.2f}-{w.end:.2f}" for x in q for w in x.words))
    e=np.array([np.abs(a[i:i+480]).max() for i in range(0,len(a),480)]);print('  quiet',[round(i*.02,2) for i in range(len(e)) if e[i]<.012])
