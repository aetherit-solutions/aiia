"""post.py EXRDIR PNGDIR : bloom, vignette and grade on the linear frames, then AgX to PNG"""
import bpy,sys,os,glob,numpy as np
from scipy.ndimage import gaussian_filter,zoom
src,dst=sys.argv[1:3]; force='--force' in sys.argv; os.makedirs(dst,exist_ok=True); s=bpy.context.scene
EXPO=float(os.environ.get('EXPO','0.3')); s.display_settings.display_device='sRGB'; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'; s.view_settings.exposure=EXPO
s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGB'; s.render.image_settings.color_depth='8'; s.render.dither_intensity=1
for p in sorted(glob.glob(src+'/f????.exr')):
    out=os.path.join(dst,os.path.basename(p)[:-4]+'.png')
    if os.path.exists(out) and not force: continue
    im=bpy.data.images.load(os.path.abspath(p)); w,h=im.size; a=np.empty(w*h*4,dtype=np.float32); im.pixels.foreach_get(a); a=a.reshape(h,w,4); c=a[...,:3]; k=w/1280
    L=c.max(-1,keepdims=True); br=np.minimum(c,30)*np.clip((L-1.1)/1.2,0,1); g=0
    for sg,wt in((3,.16),(11,.09),(34,.06),(95,.055)):
        q=4 if sg>10 else 1; b=br[::1]
        if q>1: hh,ww=h//4*4,w//4*4; b=br[:hh,:ww].reshape(hh//4,4,ww//4,4,3).mean((1,3))
        b=gaussian_filter(b,(sg*k/q,sg*k/q,0),mode='constant')
        if q>1: b=zoom(b,(h/b.shape[0],w/b.shape[1],1),order=1)
        g=g+wt*b*np.array([1.0,.86,.70],np.float32)
    c=c+g; yy,xx=np.mgrid[0:h,0:w]; r2=((xx/w-.5)**2+((yy/h-.5)*.7)**2)/.37; c=c*(1-.30*r2[...,None]**1.3)
    l=c@np.array([.2126,.7152,.0722],np.float32); c=np.maximum(0,l[...,None]+(c-l[...,None])*1.2)
    a[...,:3]=c; o=bpy.data.images.new('o',w,h,float_buffer=True,alpha=False); o.colorspace_settings.name=im.colorspace_settings.name; o.pixels.foreach_set(a.ravel()); o.save_render(os.path.abspath(out),scene=s); bpy.data.images.remove(o); bpy.data.images.remove(im)
print('post done')
