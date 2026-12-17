from pathlib import Path
import json, hashlib
from math import pi, sin, cos
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

root=Path(__file__).resolve().parent
out=root/'candidate'
out.mkdir(exist_ok=True)
L=Image.Resampling.LANCZOS
white=255
preview=Image.new('RGB',(1024,800),'#15202b')


def show(im,x,y,w):
    im=im.resize((w,round(im.height*w/im.width)),L)
    preview.paste(im,(x,y),im if im.mode=='RGBA' else None)


def tint(alpha):
    im=Image.new('RGBA',alpha.size,'white')
    im.putalpha(alpha)
    return im


def icons():
    src=Image.open(root/'horse.png')
    src.putalpha(src.getchannel('A').point(lambda a:a if a>12 else 0))
    src=src.crop(src.getbbox())
    src.thumbnail((350,356),L)
    y,x=np.mgrid[:512,:512]
    assert np.hypot(x-256,y-256)[np.pad(np.asarray(src.getchannel('A'))>80,
        ((78,78),((512-src.width)//2,(513-src.width)//2)))].max()<205
    bg=Image.fromarray(np.uint8([111,28,27]+np.exp(-((x-210)**2+(y-180)**2)/94000)[:,:,None]*[142,89,39]))
    d=ImageDraw.Draw(bg)
    for r in [209,217]:
        d.ellipse((256-r,256-r,256+r,256+r),outline='#ffc365',width=3)
    bg.paste(src,((512-src.width)//2,78),src)
    for n in [512,192]:
        bg.resize((n,n),L).save(out/f'ui.app_icon.{n}.webp',quality=91)
    show(bg,0,0,224)
    show(bg,230,0,48)
    for emblem in [False,True]:
        key='ui.seat_emblem_atlas' if emblem else 'ui.icon_atlas'
        names=('stripes dots star leaf' if emblem else
            'dice camera fast_forward sound_on sound_off chat menu trophy bot offline copy close').split()
        n,cols=(256,2) if emblem else (128,8)
        atlas=Image.new('L',(n*cols,n*cols))
        frames={}
        for i,name in enumerate(names):
            a=Image.new('L',(128,128))
            d=ImageDraw.Draw(a)
            line=lambda p:d.line(p,255,12,joint='curve')
            poly=lambda p:d.polygon(p,255)
            if name=='dice':
                d.rounded_rectangle((14,14,114,114),18,255)
                for x,y in [(38,38),(90,38),(64,64),(38,90),(90,90)]:
                    d.ellipse((x-9,y-9,x+9,y+9),0)
            if name=='camera':
                d.rounded_rectangle((9,32,119,103),12,255)
                d.rectangle((40,20,88,36),255)
                d.ellipse((36,38,92,94),0)
                d.ellipse((48,50,80,82),255)
            if name=='fast_forward':
                for x in [13,63]: poly([(x,20),(x+53,64),(x,108)])
            if name.startswith('sound'):
                poly([(10,44),(33,44),(60,20),(60,108),(33,84),(10,84)])
                if name.endswith('on'):
                    for r in [34,56]: d.arc((58-r,64-r,58+r,64+r),310,50,255,11)
                else:
                    line([(78,46),(113,82)])
                    line([(78,82),(113,46)])
            if name=='chat':
                d.rounded_rectangle((10,17,118,96),21,255)
                poly([(31,92),(31,116),(61,92)])
                for x in [37,64,91]: d.ellipse((x-7,50,x+7,64),0)
            if name=='menu':
                for y in [34,64,94]: line([(15,y),(113,y)])
            if name=='trophy':
                d.rounded_rectangle((10,22,118,74),24,outline=255,width=10)
                d.rounded_rectangle((31,12,97,86),30,255)
                d.rectangle((31,12,97,44),255)
                line([(64,76),(64,108)])
                line([(31,108),(97,108)])
            if name=='bot':
                d.rounded_rectangle((13,34,115,104),19,255)
                line([(64,16),(64,38)])
                for x in [43,85]: d.rounded_rectangle((x-7,56,x+7,80),6,0)
            if name=='offline':
                for r in [80,53,26]: d.arc((64-r,101-r,64+r,101+r),228,312,255,13)
                d.line((18,14,110,110),0,26)
                line([(18,14),(110,110)])
            if name=='copy':
                for x in [14,39]: d.rounded_rectangle((x,x-3,x+69,x+77),10,0,255,11)
            if name=='close':
                line([(23,23),(105,105)])
                line([(23,105),(105,23)])
            if name=='stripes':
                for x in [0,29,58]: poly([(x+9,102),(x+40,25),(x+59,25),(x+28,102)])
            if name=='dots':
                for x in [39,89]:
                    for y in [39,89]: d.ellipse((x-19,y-19,x+19,y+19),255)
            if name=='star':
                poly([(64+sin(j*pi/5)*[58,26][j%2],69-cos(j*pi/5)*[58,26][j%2]) for j in range(10)])
            if name=='leaf':
                d.ellipse((22,26,106,105),255)
                poly([(51,30),(111,12),(104,73)])
                d.line((18,111,84,46),0,10)
            a=a.resize((n,n),L)
            x,y=i%cols*n,i//cols*n
            box=a.getbbox()
            assert min(box[:2])>=2 and max(box[2:])<=n-2
            atlas.paste(a,(x,y))
            frames[name]=dict(x=x,y=y,w=n,h=n)
            show(tint(a),10+i*73,315 if emblem else 235,64)
            show(tint(a),360+i*40 if emblem else 12+i*73,342 if emblem else 290,16 if emblem else 24)
        tint(atlas).save(out/(key+'.png'),optimize=True)
        (out/(key+'.json')).write_text(json.dumps(dict(frames=frames),indent=2))


def logo():
    im=Image.new('RGBA',(2048,1024))
    d=ImageDraw.Draw(im)
    font=ImageFont.truetype('arialbd.ttf',319)
    title='Cờ Cá Ngựa'
    for offset,stroke,c in [(40,46,'#52222b'),(24,36,'#b74123'),(0,33,'#ffbd53'),(0,24,'#822d21'),(0,0,'#fff4c7')]:
        d.text((1024,475+offset),title,font=font,anchor='mm',fill=c,stroke_width=stroke,stroke_fill=c)
    assert im.getbbox()[0]>10
    im=im.resize((1024,512),L)
    im.save(out/'ui.logo.png',optimize=True)
    show(im,295,-40,675)


def background():
    im=Image.open(root/'courtyard.png').convert('RGB').resize((2048,1024),L)
    arr=np.asarray(im.filter(ImageFilter.GaussianBlur(6))).astype(float)
    w=np.linspace(0,.5,96)[None,:,None]

    left,right=arr[:,:96],arr[:,:-97:-1]
    diff=(right-left)*(.5-w)
    left+=diff
    right-=diff
    for block in [arr[:110],arr[:-111:-1]]:
        blend=np.linspace(0,1,110)[:,None,None]
        block[:]=block*blend+block.mean(axis=1,keepdims=True)*(1-blend)
    im=Image.fromarray(np.uint8(arr.round())).quantize(256,dither=Image.Dither.NONE).convert("RGB")
    im.save(out/'background.san_dinh.webp',lossless=True,method=6)
    im=Image.open(out/'background.san_dinh.webp')
    assert np.array_equal(np.asarray(im)[:,0],np.asarray(im)[:,-1])
    show(im,0,412,768)


def effects():
    for row,key in enumerate(['capture','skill_cast','shield']):
        count=8 if row==2 else 16
        sheet=Image.new('L',(1024,256*(count//4)))
        for i in range(count):
            a=Image.new('L',(256,256))
            d=ImageDraw.Draw(a)
            t=i/(8 if row==2 else 15)
            if row==2:
                d.ellipse((33,33,223,223),20,200,4)
                for j in range(3):
                    angle=360*t+j*120
                    d.arc((24,24,232,232),angle,angle+75,255,6)
            else:
                r=18+77*t**.55
                d.ellipse((128-r,128-r,128+r,128+r),outline=216,width=max(1,int(10*(1-t))))
                for j in range(12):
                    angle=j*pi/6+row*t*2
                    x,y=128+r*cos(angle),128+r*sin(angle)
                    if row:
                        d.polygon([(x-6,y),(x,y-14),(x+6,y),(x,y+14)],255)
                    else:
                        d.line((x,y,128+(r-23)*cos(angle),128+(r-23)*sin(angle)),255,7)
            blur=a.filter(ImageFilter.GaussianBlur(5))
            strength=[max(0,1-i/12),1-t,1][row]
            a=Image.fromarray(np.uint8(np.minimum(255,np.asarray(a,dtype=float)+np.asarray(blur)*.75)*strength))
            if row!=2 and i==15: assert not a.getbbox()
            if a.getbbox(): assert min(a.getbbox()[:2])>=2 and max(a.getbbox()[2:])<=254
            sheet.paste(a,(256*(i%4),256*(i//4)))
            if i==4: show(tint(a),810,400+128*row,128)
        tint(sheet).save(out/f'vfx.{key}.png',optimize=True)


icons()
logo()
background()
effects()
preview.save(root/'preview.png')


