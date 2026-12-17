"""Package only reviewed WIP entries. Never replace published files."""
import hashlib,json
from pathlib import Path
from PIL import Image

root=Path(__file__).resolve().parent
runtime=root.parent/'runtime'
manifest=root.parents[1]/'docs/assets/ASSET_MANIFEST.json'
doc=json.loads(manifest.read_text(encoding='utf8'))
requests={r['id']:r for r in json.loads(manifest.with_name('ASSET_REQUESTS.json').read_text(encoding='utf8'))['requests']}
for a in doc['assets']:
    key=a['id']
    if a['status']!='WIP' or requests[key]['status']!='REQUESTED': continue
    sources=sorted((root/'candidate').glob(key+'.*'),reverse=True)
    if not sources: continue
    folder=runtime.joinpath(*key.split('.'),f"v{a['version']}")
    folder.mkdir(parents=True,exist_ok=True)
    files=[]
    meta={}
    for source in sources:
        path=folder/source.name.split('.',1)[1]
        data=source.read_bytes()
        if path.exists():
            assert path.read_bytes()==data
        else:
            with path.open('xb') as dest: dest.write(data)
        role='atlas_data' if path.suffix=='.json' else 'main'
        files.append(dict(path=path.relative_to(runtime).as_posix(),role=role,
                          bytes=len(data),sha256=hashlib.sha256(data).hexdigest()))
        if path.suffix in ('.png','.webp'):
            im=Image.open(path)
            im.load()
            if path.suffix=='.png': assert im.mode=='RGBA' and im.getchannel('A').getextrema()==(0,255)
            if not meta: meta.update(width=im.width,height=im.height,anchor=[.5,.5])
            if key=='ui.app_icon': meta.setdefault('sizes',[]).append(im.width)
    assert sum(f['bytes'] for f in files)<=requests[key]['budget']['maxBytes']
    if key.startswith('vfx.'):
        loop=key=='vfx.shield'
        meta.update(frameWidth=256,frameHeight=256,frames=8 if loop else 16,fps=12 if loop else 24,
                    loop=loop,durationMs=666.667,order='row-major',tint='alpha')
    if a['type']=='model':
        meta.update(triangles={'board.san_dinh':906,'prop.dice':444,'prop.item_box':352}[key],
                    origin=requests[key]['anchor'])
    notes={'ui.app_icon':'OpenAI ImageGen original horse, custom medallion. Two main sizes.',
           'background.san_dinh':'OpenAI ImageGen original panorama, blurred and seam matched.',
           'ui.logo':'Original lettering composition rendered with Arial Bold (Windows).',
           'ui.seat_emblem_atlas':'Original monochrome art. Alpha is the tint mask.',
           'prop.item_box':'Original geometry. Idle rotation supplied by engine.'}
    a.update(files=files,meta=meta,notes=notes.get(key,'Original procedural artwork.'))
manifest.write_text(json.dumps(doc,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
