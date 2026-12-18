from pathlib import Path
from PIL import Image
import json,hashlib,re,sys
p=Path('docs/assets/ASSET_MANIFEST.json')
doc=json.loads(p.read_bytes())
req={a['id']:a for a in json.loads(p.with_name('ASSET_REQUESTS.json').read_bytes())['requests']}
items={a['id']:a for a in doc['assets']}
ui='background.lobby ui.navigation_atlas ui.lobby_art ui.victory_art ui.logo'.split()
fx=['vfx.fx_'+n for n in 'fire ice wind stone cloud lightning roots wave capture trap talisman grass firecracker spikes rope horseshoe bell fortune'.split()]
ids=ui if sys.argv[1]=='ui' else fx
destinations={}
expected={'ui.lobby_art':'welcome dice create_room join_room crown leaves bag','ui.victory_art':'victory champion podium trophy','ui.navigation_atlas':'back next down plus check close menu copy shirt edit music rules history profile lock settings play pause flag chat info exit dice refresh'}
for id in ids:
 a=req[id]
 assert a['status']=='REQUESTED'
 cat,name=id.split('.')
 v=2 if id=='ui.logo' else 1
 if sys.argv[2]=='ready':
  entry=items[id]
  assert entry['status']=='WIP' and entry['version']==v
  for f in entry['files']:
   b=(Path('assets/runtime')/f['path']).read_bytes()
   assert hashlib.sha256(b).hexdigest()==f['sha256'] and len(b)==f['bytes']
  entry['status']='READY'
  continue
 assert (id not in items if v==1 else items[id]['version']==1)
 kind='atlas' if id in expected else 'spritesheet' if id in fx else 'image'
 ext='png' if id=='ui.navigation_atlas' else 'webp'
 files=[]
 for suffix in ([ext,'json'] if kind=='atlas' else [ext]):
  src=Path('assets/source/candidate/dec18')/(id+'.'+suffix)
  path=f'{cat}/{name}/v{v}/{name}.{suffix}'
  b=src.read_bytes()
  dst=Path('assets/runtime')/path
  assert not dst.exists()
  destinations[dst]=b
  files.append(dict(path=path,role='atlas_data' if suffix=='json' else 'main',bytes=len(b),sha256=hashlib.sha256(b).hexdigest()))
  if suffix==ext:
   im=Image.open(src)
   assert im.size==tuple(map(int,re.findall(r'\d+',a['resolution'])[:2]))
   if id!='background.lobby':assert im.mode=='RGBA'
  else:
   frames=json.loads(b)['frames']
   assert set(frames)==set(expected[id].split())
   rects=[]
   for key,t in frames.items():
    x,y,w,h=[t[k] for k in 'xywh']
    assert x>=0 and y>=0 and x+w<=im.width and y+h<=im.height
    assert all(x+w<=l or y+h<=u or x>=r or y>=d for l,u,r,d in rects)
    rects.append((x,y,x+w,y+h))
    tile=im.crop(rects[-1])
    l,u,r,d=tile.getbbox()
    assert min(l,u,w-r,h-d)>=2,(key,l,u,r,d)
    if ext=='png':assert (w,h)==(128,128) and all(c[:3]==(255,255,255) for c in tile.getdata() if c[3])
 meta=dict(width=im.width,height=im.height,anchor=[.5,.5])
 note='Original OpenAI ImageGen artwork from assets/source/ui_kit.' if ext!='png' else 'Original Canvas paths from ui_kit/pack.cjs.'
 if id in fx:
  duration=float(re.search(r'\d+\.\d+',a['animation'])[0])
  meta.update(anchor=[.5,.75],frameWidth=256,frameHeight=256,frames=16,fps=16/duration,loop=False,durationMs=round(duration*1000),order='row-major')
  note='Original procedural Canvas animation from assets/source/element_fx.cjs. Full color, straight alpha.'
  for k in range(16):
   x=k%4*256;y=k//4*256
   box=im.crop((x,y,x+256,y+256)).getbbox()
   if k in [0,15]:assert box is None
   else:
    l,u,r,d=box
    assert min(l,u,256-r,256-d)>=2,(id,k,box)
 size=sum(f['bytes'] for f in files)
 assert size<=a['budget']['maxBytes']
 print(id,size)
 items[id]=dict(id=id,version=v,status='WIP',type=kind,files=files,meta=meta,updatedAt='2026-12-18',notes=note)
for dst,b in destinations.items():
 dst.parent.mkdir(parents=True,exist_ok=True)
 with dst.open('xb') as f:f.write(b)
doc['assets']=list(items.values())
doc['updatedAt']='2026-12-18'
p.write_bytes((json.dumps(doc,ensure_ascii=False,indent=2)+'\n').encode())
print('Batch',sum(f['bytes'] for id in ids for f in items[id]['files']),'All',sum(f['bytes'] for e in items.values() for f in e['files']))
