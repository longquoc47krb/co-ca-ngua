"""Build V1 artwork and validate runtime files. Run from any directory."""
import json
from math import sin, cos, pi
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageColor

here = Path(__file__).resolve().parent
docs = here
out = here/'output'
colors = ['#e0453a','#3b7de0','#f2b632','#3fae5a']
manifest = dict(root='/art/', seats=colors, assets={})
assets = manifest['assets']
preview = Image.new('RGB',(1024,768),'#132e40')


def show(im,x,y,n=128):
    im = im.resize((n,n),Image.Resampling.LANCZOS)
    preview.paste(im,(x,y),im if im.mode=='RGBA' else None)


def blank(n=128):
    return Image.new('RGBA',(n,n))


def save(key,name,im,n=128,anchor=(.5,.5),cols=1,rows=1):
    path = out/key/name
    path.parent.mkdir(parents=True,exist_ok=True)
    assert im.size==(cols*n,rows*n)
    im.save(path,optimize=True,quality=91)
    with Image.open(path) as img:
        assert img.size==im.size and all(0<a<1 for a in anchor)
        if path.suffix=='.png':
            assert img.mode=='RGBA'
            for y in range(rows):
                for x in range(cols):
                    a=img.crop((x*n,y*n,x*n+n,y*n+n)).getchannel('A')
                    box=a.getbbox()
                    assert box and min(box[:2])>0 and max(box[2:])<n,(name,box)
    assets.setdefault(key,dict(files={} ))['files'][name]=dict(
        frame=[n,n],grid=[cols,rows],anchor=anchor,bytes=path.stat().st_size)


def horse():
    key='horse/default'
    src=Image.open(here.parent/'horse.png')
    src.putalpha(src.getchannel('A').point(lambda v:v if v>12 else 0))
    src=src.crop(src.getbbox())
    src.thumbnail((216,208),Image.Resampling.LANCZOS)
    im=blank(256)
    im.alpha_composite(src,((256-src.width)//2,224-src.height))
    data=np.asarray(im).astype(float)
    r,g,b,a=data.transpose(2,0,1)
    mask=np.clip((b-np.maximum(r,g)-6)/28,0,1)*(a>0)
    mask[:110]=0
    assert mask.sum()>2000
    def layer(rgb,alpha):
        f=blank(256)
        f.paste(rgb,(0,0,256,256))
        f.putalpha(Image.fromarray(np.uint8(alpha)))
        return f
    primary=layer('white',255*mask)
    glow=layer('white',mask*r*a/255)
    shadow=blank(256)
    ImageDraw.Draw(shadow).ellipse((63,197,195,231),'#20132899')
    shadow=shadow.filter(ImageFilter.GaussianBlur(6))
    for name,f in zip(['base','primary','highlight','shadow'],[im,primary,glow,shadow]):
        save(key,name+'.png',f,256,(.5,.875))
    for i,color in enumerate(colors+['#ae52df']):
        rgb=np.array(ImageColor.getrgb(color))
        tint=rgb[None,None,:]*b[:,:,None]/184
        tint+=np.maximum(0,r-30)[:,:,None]*.86
        result=data.copy()
        result[:,:,:3]+=mask[:,:,None]*(tint-data[:,:,:3])
        assert (result[mask==0]==data[mask==0]).all()
        if i<4:
            show(Image.alpha_composite(shadow,Image.fromarray(np.uint8(result.clip(0,255)))),i*256,0,256)
    clips={}
    # Local displacement in pixels. Engine supplies world movement.
    for name,frames,loop in [
        ('idle',24,True),('spawn',12,False),('move',8,True),('jump',16,False),
        ('attack',10,False),('captured',12,False),('stunned',16,True),
        ('shielded',24,True),('finish',16,False),('victory',20,True)]:
        seq=[]
        for i in range(frames):
            t=i/(frames if loop else frames-1)
            wave=sin(2*pi*t)
            hop=sin(pi*t)**2
            x,y,angle,opacity,shine={
                'idle':(0,0,0,1,.3*hop),'spawn':(0,-28*(1-t)**2,0,t,1-t),
                'move':(0,-9*hop,4*wave,1,0),'jump':(0,-48*hop,9*wave,1,0),
                'attack':(30*hop**3,-5*hop,12*hop,1,hop),
                'captured':(-16*t,-25*hop,-28*t,1-t,0),
                'stunned':(0,0,9*wave,1,0),'shielded':(0,-3*hop,0,1,.5+.5*hop),
                'finish':(0,-20*hop,-10*hop,1,hop),
                'victory':(0,-26*wave**2,8*wave,1,abs(wave))
            }[name]
            seq.append([round(v,3) for v in (x,y,angle,opacity,shine)])
        clips[name]=dict(fps=20,durationMs=frames*50,loop=loop,keys=seq)
    assets[key].update(clips=clips,channels=['dx','dy','degreesCW','alpha','highlight'])


def enamel(size,radius,layers):
    im=blank(size)
    draw=ImageDraw.Draw(im)
    for inset,c in layers:
        draw.rounded_rectangle((inset,inset,size-inset-1,size-inset-1),max(2,radius-inset),c)
    return im


def polish(im,round_face=False):
    pixels=np.asarray(im).astype(float)
    y,x=np.mgrid[-1:1:complex(im.height),-1:1:complex(im.width)]
    radius=np.hypot(x,y) if round_face else np.maximum(abs(x),abs(y))
    shade=1-.12*y-.05*x-.14*np.exp(-((radius-.78)/.08)**2)
    shine=54*np.exp(-((x+.34)**2+(y+.46)**2)/.08)
    pixels[:,:,:3]=pixels[:,:,:3]*shade[:,:,None]+shine[:,:,None]
    return Image.fromarray(np.uint8(pixels.clip(0,255)))


def dice():
    key='dice/standard'
    sheet=Image.new('RGBA',(768,128))
    faces=['4','08','048','0268','02468','023568']
    for k,face in enumerate(faces):
        im=enamel(512,116,[(28,'#966541'),(34,'#dba862'),(41,'#fff3cb'),
                           (49,'#e3c9a7'),(61,'#fffef4'),(72,'#fff1d6')])
        d=ImageDraw.Draw(im)
        for p in map(int,face):
            x,y=140+p%3*116,140+p//3*116
            for dy,r,c in [(5,40,'white'),(-2,39,'#b99676'),(0,35,'#751b22' if k in (0,3) else '#10182e'),
                           (6,29,'#e0453a' if k in (0,3) else '#253954'),(15,9,'#ffffff66')]:
                d.ellipse((x-r,y+dy-r,x+r,y+dy+r),c if r!=9 else '#ff9783' if k in (0,3) else '#596e84')
        im=polish(im).resize((128,128),Image.Resampling.LANCZOS)
        assert sum(im.getpixel((35+x*29,35+y*29))[1]<180 for x in range(3) for y in range(3))==k+1
        sheet.paste(im,(128*k,0))
        show(im,128*k,256)
    save(key,'faces.png',sheet,cols=6)
    assets[key].update(faceOrder=list(range(1,7)),rolls={
        str(v):dict(fps=20,durationMs=500,loop=False,frames=[0,3,1,5,2,4,0,3,1 if v!=2 else 5,v-1])
        for v in range(1,7)})


def star(d,x,y,r,c,points=5):
    d.polygon([(x+sin(i*pi/points)*r*(.46 if i%2 else 1),
                y-cos(i*pi/points)*r*(.46 if i%2 else 1)) for i in range(points*2)],c)


def board():
    key='board/classic'
    y,x=np.mgrid[-1:1:1024j,-1:1:1024j]
    light=np.clip(1-.56*((x+.23)**2+(y+.32)**2),0,1)
    bg=Image.fromarray(np.uint8(np.array([12,38,55])+light[:,:,None]*[26,75,76]))
    save(key,'background.webp',bg,1024)
    base=enamel(1024,108,[(48,'#462739'),(53,'#945132'),(60,'#e99a46'),(66,'#fff0a0'),
        (73,'#a36032'),(82,'#573028'),(89,'#f4ca83'),(94,'#fff2cb'),(102,'#f2ddb1')])
    base=polish(base)
    shadow=blank(1024)
    ImageDraw.Draw(shadow).rounded_rectangle((55,70,969,978),62,'#07152bc0')
    shadow=shadow.filter(ImageFilter.GaussianBlur(14))
    overlay=blank(1024)
    d=ImageDraw.Draw(overlay)
    for i in [79,945]:
        for j in [79,945]:
            star(d,i,j,22,'#fffcce',4)
    for name,im in [('shadow',shadow),('base',base),('foreground',overlay)]:
        save(key,name+'.png',im,1024)
        bg.paste(im,(0,0),im)
    show(bg,640,384,384)
    for i,(name,c) in enumerate(zip('path spawn home finish safe item trap portal decor'.split(),
            ['#ffe9c0','#37ada1','#4c91d3','#ffa938','#59ae68','#ad62cc','#e05443','#5544ac','#ffc342'])):
        im=enamel(512,256,[(36,'#743e32'),(44,'#cf863d'),(55,'#fff1aa'),
                         (74,'#aa6235'),(84,'#663d36'),(98,c)])
        d=ImageDraw.Draw(im)
        d.arc((108,108,404,404),205,295,'#fff5cd',11)
        ink='#fff6d4'
        if i in [3,5,8]: star(d,256,256,112,ink,[5,4,8][[3,5,8].index(i)])
        if i==1: d.polygon([(160,285),(256,182),(352,285),(256,250)],ink)
        if i==2: d.polygon([(160,250),(256,170),(352,250),(320,250),(320,332),(192,332),(192,250)],ink)
        if i==4: d.polygon([(178,180),(256,207),(334,180),(320,300),(256,346),(192,300)],ink)
        if i==6:
            for j in [191,256,321]: d.polygon([(j-32,306),(j,193),(j+32,306)],ink)
        if i==7:
            for r in (96,54): d.ellipse((256-r,256-r,256+r,256+r),outline=ink,width=17)
        im=polish(im,True).resize((128,128),Image.Resampling.LANCZOS)
        save(key,name+'.png',im)
        show(im,(i%5)*128,384+(i//5)*128)


def effects():
    for k,name in enumerate(['spawn','capture','victory-confetti']):
        key='fx/'+name
        sheet=Image.new('RGBA',(512,384))
        for i in range(12):
            t=(i+.5)/12
            im=blank(256)
            d=ImageDraw.Draw(im)
            r=24+78*(1-t if k==1 else t)
            if k<2:
                d.ellipse((128-r,128-r*.5,128+r,128+r*.5),outline=['#62fff0','#ffa468'][k],width=6)
            for j in range(12 if k<2 else 32):
                a=j*pi/6+t
                x,y=128+cos(a)*r,128+sin(a)*r*.8
                if k==2:
                    x,y=40+j*71%176+10*sin(a),44+166*t+10*cos(j)
                    d.line((x,y,x+10*cos(a*3),y+10*sin(a*3)),colors[j%4],7)
                else: star(d,x,y,10,'#ffed94',4)
            glow=im.filter(ImageFilter.GaussianBlur(7))
            glow.alpha_composite(im)
            glow.putalpha(glow.getchannel('A').point(lambda v:v*sin(pi*t)**.6))
            f=glow.resize((128,128),Image.Resampling.LANCZOS)
            sheet.paste(f,(128*(i%4),128*(i//4)))
            if i==6: show(f,k*128,640)
        save(key,'sheet.png',sheet,cols=4,rows=3)
        assets[key].update(frames=list(range(12)),fps=20,durationMs=600,loop=False)


horse()
dice()
board()
effects()
preview.save(docs/'preview.png')
(out/'ASSET_MANIFEST.json').write_text(json.dumps(manifest,indent=2))
