# pair.py name [crop]: the films <name>-chosen and <name>-free side by side, one video and one sheet of pictures (film.mjs PLAY=pair KEEP=1 made them)
import base64,glob,json,os,subprocess,sys
import imageio_ffmpeg
from PIL import Image,ImageDraw,ImageFont
name=sys.argv[1];crop=[float(v) for v in (sys.argv[2] if len(sys.argv)>2 and sys.argv[2] else '0,0,1,1').split(',')];d='test-results/movement/';fps=int(os.environ.get('PAIRFPS','15'))
font=lambda s:ImageFont.load_default(s)
L=os.environ.get('LABELS','Your moves,Free moves').split(',')
sets=[('chosen',L[0]),('free',L[1])] if os.path.exists(d+name+'-free-scenes.json') else [('','')]
S={k:json.load(open(d+f'{name}-{k}-scenes.json')) for k,_ in sets if k};P={k:sorted(glob.glob(d+f'{name}-{k}-0*.jpg')) for k,_ in sets if k}
def pic(k,i):
    im=Image.open(P[k][min(i,len(P[k])-1)]).convert('RGB');return im.crop((int(crop[0]*im.width),int(crop[1]*im.height),int(crop[2]*im.width),int(crop[3]*im.height)))
w,h=pic('chosen',0).size;w-=w%2;h-=h%2;top=34;W=w*2+4;H=h+top;H+=H%2
out=d+name+'.mp4';ff=subprocess.Popen([imageio_ffmpeg.get_ffmpeg_exe(),'-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(fps),'-i','-','-c:v','libx264','-preset','slow','-crf',os.environ.get('CRF','27'),'-pix_fmt','yuv420p','-movflags','+faststart',out],stdin=subprocess.PIPE)
rows=[]
for a,b in zip(S['chosen'],S['free']):
    n=min(a[2]-a[1],b[2]-b[1])
    for i in range(n):
        f=Image.new('RGB',(W,H),(28,25,23));t=ImageDraw.Draw(f)
        for x,(k,label),s in((0,sets[0],a),(w+4,sets[1],b)):
            f.paste(pic(k,s[1]+i).crop((0,0,w,h)),(x,top));t.text((x+10,7),label+'  ·  '+a[0],fill=(240,232,214),font=font(17))
        ff.stdin.write(f.tobytes())
    cols=8;c=150;r=round(h*c/w)
    line=Image.new('RGB',(cols*(c+2)+118,2*(r+2)+4),(28,25,23));t=ImageDraw.Draw(line)
    for y,(k,label),s in((0,sets[0],a),(r+2,sets[1],b)):
        t.text((6,y+8),a[0],fill=(240,232,214),font=font(13));t.text((6,y+28),label,fill=(230,212,161),font=font(13))
        for q in range(cols):line.paste(pic(k,s[1]+round(q*(n-1)/(cols-1))).resize((c,r),Image.LANCZOS),(118+q*(c+2),y))
    rows.append(line)
ff.stdin.close();ff.wait()
per=max(1,1700//rows[0].height)
for n in range(0,len(rows),per):
    part=rows[n:n+per];s=Image.new('RGB',(part[0].width,sum(p.height for p in part)));y=0
    for p in part:s.paste(p,(0,y));y+=p.height
    s.save(d+f'pair-{name}-{n//per+1}.jpg',quality=82)
b=base64.b64encode(open(out,'rb').read()).decode();print('VIDEO bytes',os.path.getsize(out))
for i in range(0,len(b),60000):print('VIDEO',name,i//60000,b[i:i+60000])
for k in P:
    for f in P[k]:os.remove(f)
