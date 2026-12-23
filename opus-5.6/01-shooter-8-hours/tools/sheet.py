import sys; from PIL import Image
o,c,*f=sys.argv[1:]; c=int(c); I=[Image.open(f'shots/{x}.jpg') for x in f]; w,h=I[0].size
W=Image.new('RGB',(w*c,h*((len(I)+c-1)//c)))
for i,m in enumerate(I): W.paste(m,((i%c)*w,(i//c)*h))
W.save(f'shots/{o}.jpg',quality=82)
