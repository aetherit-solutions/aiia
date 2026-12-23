"""Geometry checks on every frame: clearance around camera and plane, plane in frame and not hidden."""
import bpy,math
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view as w2c
bpy.ops.wm.open_mainfile(filepath='city.blend'); s=bpy.context.scene; pl=bpy.data.objects['PaperPlane']; cam=s.camera
dirs=[Vector((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e))) for a in[i*math.pi/6 for i in range(12)] for e in(-1.2,-.6,0,.6,1.2)]
mc=mp=(9,0); hid=[]; out=[]; ang=[]; pr=None; box=[]
for f in range(300):
    s.frame_set(f); dg=bpy.context.evaluated_depsgraph_get(); c=cam.matrix_world.translation.copy(); p=pl.matrix_world.translation.copy()
    for d in dirs:
        h=s.ray_cast(dg,c+d*.02,d,distance=6)
        if h[0] and h[4].name!='PaperPlane': mc=min(mc,((h[1]-c).length,f,h[4].name))if len(mc)==3 else ((h[1]-c).length,f,h[4].name)
        o=p+d*.9
        h=s.ray_cast(dg,o,d,distance=6)
        if h[0] and h[4].name!='PaperPlane': mp=min(mp,((h[1]-p).length,f,h[4].name)) if len(mp)==3 else ((h[1]-p).length,f,h[4].name)
    h=s.ray_cast(dg,c,(p-c).normalized(),distance=(p-c).length-.3)
    if h[0] and h[4].name!='PaperPlane': hid.append((f,h[4].name))
    pts=[w2c(s,cam,pl.matrix_world@Vector(b)) for b in pl.bound_box]; x0,x1=min(q.x for q in pts),max(q.x for q in pts); y0,y1=min(q.y for q in pts),max(q.y for q in pts)
    if min(x0,y0)<0.02 or max(x1,y1)>.98: out.append(f)
    if f%30==0: box.append((f,round(x0,2),round(x1,2),round(y0,2),round(y1,2)))
    q=cam.matrix_world.to_quaternion(); 
    if pr: ang.append(math.degrees(pr.rotation_difference(q).angle))
    pr=q.copy()
print('CHECK min clearance camera',mc,'plane',mp); print('CHECK hidden',hid); print('CHECK out of frame',out); print('CHECK box',box)
print('CHECK camera turn deg/frame max %.2f, biggest change between frames %.3f'%(max(ang),max(abs(a-b) for a,b in zip(ang,ang[1:]))))
