# strip.py out crop cols width picture… : one sheet of small pictures in reading order. crop: x0,y0,x1,y1 as shares of the picture
import sys
from PIL import Image
out,crop,cols,width,files=sys.argv[1],sys.argv[2],int(sys.argv[3]),sys.argv[4],sys.argv[5:]
ims=[]
for f in files:
    i=Image.open(f).convert('RGB')
    if crop: a=[float(v) for v in crop.split(',')]; i=i.crop((int(a[0]*i.width),int(a[1]*i.height),int(a[2]*i.width),int(a[3]*i.height)))
    if width: i=i.resize((int(width),round(i.height*int(width)/i.width)),Image.LANCZOS)
    ims.append(i)
w,h=ims[0].size; cols=min(cols,len(ims)); rows=max(1,1500//(h+2)); per=cols*rows   # no taller than 1500, so that a sheet can be looked at in one go
for n in range(0,len(ims),per):
    part=ims[n:n+per]; s=Image.new('RGB',(cols*(w+2),((len(part)-1)//cols+1)*(h+2)))
    for k,i in enumerate(part): s.paste(i,(k%cols*(w+2),k//cols*(h+2)))
    s.save(out if n==0 else out.replace('.jpg',f'-{n//per+1}.jpg'),quality=80); print('strip',s.size,n,'to',n+len(part))
