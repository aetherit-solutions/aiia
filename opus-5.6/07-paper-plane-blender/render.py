"""render.py OUTDIR [--frames a,b,c | --range a b] [--scale %] [--spp n]   skips finished frames"""
import bpy,sys,os,time,argparse
p=argparse.ArgumentParser(); p.add_argument('out'); p.add_argument('--frames'); p.add_argument('--range',nargs=2,type=int); p.add_argument('--scale',type=int,default=100); p.add_argument('--spp',type=int); p.add_argument('--step',type=int,default=1); a=p.parse_args()
here=os.path.dirname(os.path.abspath(__file__)); bpy.ops.wm.open_mainfile(filepath=os.path.join(here,'city.blend')); s=bpy.context.scene
s.render.resolution_percentage=a.scale
if a.spp: s.cycles.samples=a.spp
s.render.threads_mode='FIXED'; s.render.threads=4; os.makedirs(a.out,exist_ok=True)
fr=[int(x) for x in a.frames.split(',')] if a.frames else range(a.range[0],a.range[1]+1,a.step) if a.range else range(0,300)
for f in fr:
    dst=os.path.join(os.path.abspath(a.out),'f%04d.exr'%f)
    if os.path.exists(dst): continue
    t=time.time(); s.frame_set(f); s.render.filepath=dst[:-4]+'.part.exr'; bpy.ops.render.render(write_still=True); os.replace(dst[:-4]+'.part.exr',dst); print('FRAME',f,'%.1f'%(time.time()-t),flush=True)
print('ALLDONE',flush=True)
