"""Flight path and camera path, pure numpy (no Blender) so they can be tested on their own."""
import numpy as np
from scipy.ndimage import gaussian_filter1d as gf
FPS=30; N=300
CP=np.array([(1.0,-112,8.6),(-.6,-100,7.4),(-1.6,-86,5.9),(.6,-71,4.8),(1.5,-56,4.7),(-.8,-41,5.4),(-7.5,-27,6.8),(-15,-13,8.8),(-18.6,2,11.5),(-16.4,17,15),(-9,31,18.8),(-1.5,45,22),(3.5,60,24.4),(6.5,77,26.6),(8,94,28.5)],float)
def dense():
    P=[]
    for i in range(1,len(CP)-2):
        p0,p1,p2,p3=CP[i-1:i+3]
        for t in np.linspace(0,1,80,endpoint=False): P.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3))
    P=np.array(P); P=gf(P,45,axis=0,mode='nearest'); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; return P,s
def keys(t,ks,sig=.55):
    """smooth curve through (time,value) keys"""
    T=np.linspace(-3,13,1601); v=np.interp(T,[k[0] for k in ks],[k[1] for k in ks]); return np.interp(t,T,gf(v,sig/.01,mode='nearest'))
def compute():
    P,s=dense(); t=np.arange(-30,N+30)/FPS
    v=keys(t,[(0,14.6),(3,15.6),(5.5,15.4),(8,14.4),(10,13.6)],.9); d=np.cumsum(v)/FPS; d=d-d[30]+17.0
    pos=np.stack([np.interp(d,s,P[:,k]) for k in range(3)],1); pos=gf(pos,2,axis=0,mode='nearest')
    vel=np.gradient(pos,axis=0)*FPS; sp=np.linalg.norm(vel,axis=1); hd=np.unwrap(np.arctan2(-vel[:,0],vel[:,1]))   # 0 = +y
    om=gf(np.gradient(hd)*FPS,5); bank=np.clip(-np.arctan(om*sp/9.8)*.95,-1.0,1.0); bank=gf(bank,4)*keys(t,[(0,1),(.9,.6),(1.5,.35),(2.4,.4),(3.2,.9),(4,1)],.3)
    pitch=np.arcsin(vel[:,2]/np.maximum(sp,1e-6))
    pos[:,2]+=.07*np.sin(t*2.3+.5)+.03*np.sin(t*5.1); pos[:,0]+=.05*np.sin(t*1.9)
    bank=bank+.05*np.sin(t*3.1)+.025*np.sin(t*6.3+1); pitch=pitch+.035*np.sin(t*2.3+1.6); pitch=pitch+keys(t,[(0,0),(8.3,0),(10,.12)],.4); yaw=hd+.02*np.sin(t*2.7)
    # camera: polar offset around the plane in the (smoothed) heading frame. 180 = behind, 0 = ahead, positive = right side
    hs=gf(hd,14); ps=gf(pos,5,axis=0); 
    az=np.radians(keys(t,[(0,30),(.4,33),(2.75,168),(5.2,184),(7,176),(10,184)],.6)); ds=keys(t,[(0,2.55),(1.6,2.9),(3.4,3.5),(6,3.7),(8,3.9),(10,4.7)],.6); up=keys(t,[(0,.8),(1.2,1.35),(2.4,1.5),(3.6,1.15),(6,1.0),(8,.9),(10,.5)],.6)
    a=hs-az; off=np.stack([-np.sin(a)*ds,np.cos(a)*ds,up],1); cam=ps+off
    ahead=keys(t,[(0,.1),(1.2,.5),(2.9,2.4),(7,3.2),(10,5)],.6); lz=keys(t,[(0,.1),(1.4,.1),(2.6,-.15),(3.6,-.1),(5,.05),(7,.15),(8.5,.3),(10,.4)],.6)
    f=np.stack([-np.sin(hs),np.cos(hs),0*hs],1); tgt=ps+f*ahead[:,None]; tgt[:,2]+=lz
    roll=gf(bank,10)*keys(t,[(0,0),(2.5,.0),(4.5,.28),(8,.28),(10,.1)],.5)
    k=slice(30,30+N+1)
    return dict(pos=pos[k],yaw=yaw[k],pitch=pitch[k],bank=bank[k],cam=cam[k],tgt=tgt[k],roll=roll[k],speed=sp[k],t=t[k])
if __name__=='__main__':
    q=compute()
    for i in range(0,N+1,25): print(i,q['pos'][i].round(1),'cam',q['cam'][i].round(1),'bank',round(np.degrees(q['bank'][i])),'pitch',round(np.degrees(q['pitch'][i])),'v',q['speed'][i].round(1))
