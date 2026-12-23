# Reconstruct PALEOMAP coastlines every 2 Myr from 70 Ma to today -> assets/paleo.json
import pygplates,json,sys
rot,coast,out=sys.argv[1:4]
R=pygplates.RotationModel(rot); feats=pygplates.FeatureCollection(coast); res={}
def simp(pts,d=0.45):
    o=[pts[0]]
    for p in pts[1:]:
        if abs(p[0]-o[-1][0])+abs(p[1]-o[-1][1])>=d: o.append(p)
    return o
for t in range(0,71,2):
    rec=[];pygplates.reconstruct(feats,R,rec,float(t)); polys=[]
    for r in rec:
        g=r.get_reconstructed_geometry()
        if not isinstance(g,pygplates.PolygonOnSphere) or g.get_area()*6371**2<60000: continue
        pts=[(round(lo,1),round(la,1)) for la,lo in g.to_lat_lon_list()]
        if g.get_orientation()==pygplates.PolygonOnSphere.Orientation.counter_clockwise: pts=pts[::-1]
        pts=simp(pts)
        if len(pts)<4: continue
        pts.append(pts[0]); polys.append(pts)
    res[t]=polys
la,lo=(R.get_rotation(70.,503)*pygplates.PointOnSphere(20.6,57.5)).to_lat_lon()
res['oman70']=[lo,la]; json.dump(res,open(out,'w'),separators=(',',':'))
print(len(res[70]),sum(map(len,res[70])))
