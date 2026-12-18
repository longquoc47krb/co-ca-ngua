from pathlib import Path
from PIL import Image,ImageFilter
import numpy as np
root=Path(__file__).parent
out=root/'candidate/bamboo'
L=Image.Resampling.LANCZOS
def show(*args):pass
def pack():
 src=Image.open(root/'pawn_emotes.png').convert('RGBA')
 sheet=Image.new('RGBA',(1024,512))
 mask=Image.new('L',sheet.size)
 for i in range(8):
  x,y=i%4,i//4
  a=np.array(src.crop((round(src.width*x/4),round(src.height*y/2),round(src.width*(x+1)/4),round(src.height*(y+1)/2))).resize((251,251),L))
  a[a[:,:,3]<65]=0
  a[:3]=0
  a[246:]=0
  r,g,b,t=a.astype(int).transpose(2,0,1)
  yy,xx=np.indices(r.shape)
  m=(b-r>36)&(b-g>48)&(yy>109)&(xx>52)&(xx<203)&(t>120)
  if i==4:m&=(g<99)&(yy>125)
  if i==7:m&=(xx>83)|(yy>174)
  pos=(256*x+2,256*y+2)
  sheet.paste(Image.fromarray(a),pos)
  mask.paste(Image.fromarray(np.uint8(m)*255),pos)
 mask=mask.filter(ImageFilter.GaussianBlur(.65)).point(lambda x:round(x/17)*17)
 Image.merge('RGBA',[mask]*4).save(out/'ui.emote_atlas.mask.png',optimize=True)
 for n in [256,192,128]:
  im=sheet.quantize(n).convert('RGBA')
  im.save(out/'ui.emote_atlas.png',optimize=True)
  if sum(p.stat().st_size for p in out.glob('ui.emote_atlas.*'))<512000:break
 im.resize((512,256),L).save(root/'bamboo_emotes.png')
pack()

def background():
    im=Image.open(root/'rice.png').convert('RGB').resize((4096,2048),L)
    arr=np.asarray(im.filter(ImageFilter.GaussianBlur(13))).astype(np.float32)
    arr[1024:] += (np.array([156,146,76])-arr[1024:])*np.linspace(0,.54,1024)[:,None,None]
    w=np.linspace(0,.5,96)[None,:,None]

    left,right=arr[:,:96],arr[:,:-97:-1]
    diff=(right-left)*(.5-w)
    left+=diff
    right-=diff
    for block in [arr[:110],arr[:-111:-1]]:
        blend=np.linspace(0,1,110)[:,None,None]
        block[:]=block*blend+block.mean(axis=1,keepdims=True)*(1-blend)
    im=Image.fromarray(np.uint8((arr/3).round()*3))
    im.save(out/'background.san_dinh.webp',lossless=True,method=6)
    im=Image.open(out/'background.san_dinh.webp')
    assert np.array_equal(np.asarray(im)[:,0],np.asarray(im)[:,-1])
    
background()
