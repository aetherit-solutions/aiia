import sys; sys.path.insert(0,'tools')
import kit,collections,importlib,inspect
cnt=collections.Counter(); o=kit.LV.emit
def em(s,V,N,F,*a,**k):
    n=[]
    f=sys._getframe(1)
    while f and f.f_code.co_name!='build':
        if 'props' in f.f_code.co_filename: n.append(f.f_code.co_name)
        f=f.f_back
    cnt['>'.join(n[::-1][:3])]+=len(F); o(s,V,N,F,*a,**k)
kit.LV.emit=em
importlib.import_module(sys.argv[1]).build()
print(sum(cnt.values()))
for k,v in cnt.most_common(26): print(v,k)
