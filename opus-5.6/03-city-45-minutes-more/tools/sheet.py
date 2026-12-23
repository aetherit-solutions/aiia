import sys
from PIL import Image
out,cols,*f=sys.argv[1:];cols=int(cols);im=[Image.open(x).convert('RGB') for x in f];w,h=im[0].size
import math
s=Image.new('RGB',(w*cols,h*math.ceil(len(im)/cols)))
for i,a in enumerate(im): s.paste(a.resize((w,h)),(i%cols*w,i//cols*h))
s.save(out,quality=88)
