from pathlib import Path
import json,struct
import numpy as np
from PIL import Image,ImageDraw

root=Path(__file__).resolve().parent
view=np.array([.46,.86,1.])
view/=np.linalg.norm(view)
right=np.cross([0,1,0],view)
right/=np.linalg.norm(right)
rotation=np.stack([right,np.cross(right,view),view]).T
preview=Image.new('RGB',(1200,400))
for col,key in enumerate(['board.san_dinh','prop.dice','prop.item_box']):
    data=(root/'candidate'/(key+'.glb')).read_bytes()
    assert data[:4]==b'glTF'
    size=struct.unpack_from('<I',data,12)[0]
    doc=json.loads(data[20:20+size])
    vertices=[]
    materials=[]
    for mesh in doc['meshes']:
        for p in mesh['primitives']:
            a=doc['accessors'][p['attributes']['POSITION']]
            buf=doc['bufferViews'][a['bufferView']]
            offset=28+size+buf.get('byteOffset',0)+a.get('byteOffset',0)
            assert 'indices' not in p and a['componentType']==5126
            triangles=np.frombuffer(data,'<f4',a['count']*3,offset).reshape(-1,3,3)
            vertices.extend(triangles)
            color=doc['materials'][p['material']]['pbrMetallicRoughness']['baseColorFactor'][:3]
            materials.extend([color]*len(triangles))
    v=np.array(vertices)
    print(key,len(v))
    assert len(v)<=[12000,800,600][col]
    if col==0:
        assert np.max(v[(abs(v[:,:,0])<7.15)&(abs(v[:,:,2])<7.15)][:,1])<1e-6
    if col==1:
        for axis,(pos,neg) in enumerate([(3,4),(1,6),(2,5)]):
            for s,n in [(1,pos),(-1,neg)]:
                assert np.sum((v[:,:,axis]*s>.4502).all(axis=1))==16*n
    if col==2:
        assert v[:,:,1].max()<=.6 and np.abs(v[:,:,[0,2]]).max()<.47
    points=v@rotation
    points[:,:,:2]-=(points[:,:,:2].min((0,1))+points[:,:,:2].max((0,1)))/2
    points[:,:,:2]=points[:,:,:2]*350/abs(points[:,:,:2]).max()+400
    rgb=np.full((800,800,3),[21,32,43],dtype='uint8')
    depth=np.full((800,800),-np.inf)
    for tri,world,color in zip(points,v,materials):
        normal=np.cross(world[1]-world[0],world[2]-world[0])
        if normal@view<=0: continue
        normal/=np.linalg.norm(normal)
        shade=.5+.55*max(0,normal@[-.5,.78,.36])
        x,y=np.floor(tri[:,:2].min(0)).astype(int)
        X,Y=np.ceil(tri[:,:2].max(0)).astype(int)
        a,b,c=tri
        yy,xx=np.mgrid[y:Y,x:X]
        m=np.array([b-a,c-a])[:,:2].T
        if abs(np.linalg.det(m))<1e-8: continue
        u,w=np.einsum('ij,jkl->ikl',np.linalg.inv(m),[xx-a[0],yy-a[1]])
        z=a[2]+u*(b[2]-a[2])+w*(c[2]-a[2])
        mask=(u>=0)&(w>=0)&(u+w<=1)&(z>depth[y:Y,x:X])
        depth[y:Y,x:X][mask]=z[mask]
        rgb[y:Y,x:X][mask]=np.clip(np.power(color,1/2.2)*255*shade,0,255)
    preview.paste(Image.fromarray(rgb).resize((400,400)),(col*400,0))
preview.save(root/'models.png')
