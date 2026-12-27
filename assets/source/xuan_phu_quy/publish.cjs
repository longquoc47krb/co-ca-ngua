const fs=require('fs'),assert=require('node:assert/strict'),crypto=require('crypto')
const f='docs/assets/ASSET_MANIFEST.json',manifest=JSON.parse(fs.readFileSync(f)),models=require('./models.json'),checks=require('./checks.json')
const req=require('../../../docs/assets/ASSET_REQUESTS.json').requests.filter(t=>t.id.includes('xuan_phu_quy'))
assert.equal(req.length,15);assert.equal(checks.views.length,5);assert(checks.views.every(v=>v.ground>v.shore+10))
const date='2026-12-27'
let entries=req.map(t=>{
const id=t.id,model=t.format==='glb',key=model?Object.keys(models).find(k=>models[k].id===id):id.split('_').pop()
assert.equal(t.status,'REQUESTED')
let path=id.replace('.','/')+'/v1/'+key+(model?'.glb':'.webp'),b=fs.readFileSync('assets/runtime/'+path)
assert(b.length<=t.budget.maxBytes)
let meta={width:2560,height:1440,anchor:[.5,.5]}
if(model){
assert.equal(b.readUInt32LE(8),b.length)
let j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
assert(!j.buffers.some(x=>x.uri)&&!(j.images||[]).some(x=>x.uri))
let triangles=j.meshes.flatMap(m=>m.primitives).reduce((s,p)=>s+j.accessors[p.indices??p.attributes.POSITION].count/3,0)
assert.equal(triangles,checks[key].tri);assert(triangles<=t.budget.maxTriangles)
meta={triangles,materials:j.materials.map(m=>m.name)}
if(t.colorCustomization==='tint_primary')assert(meta.materials.includes('tint_primary'))
if(key==='board')assert(meta.materials.includes('fire'))
if(key==='wall_foliage')assert(j.materials.some(m=>m.alphaMode==='MASK')&&checks[key].max[1]<=.7)
if(key==='home_gate'){meta.animations=j.animations.map(x=>x.name);assert.deepEqual(meta.animations,t.animation.split(', '))}
if(key==='dice')meta.origin='tâm khối'
}else assert.equal(b.toString('ascii',8,12),'WEBP')
let notes='Xuân Phú Quý · assets/source/xuan_phu_quy/. '+(['home_gate','dice'].includes(key)?'Biến thể từ GLTF Phố Việt nội bộ, giữ hình học và quy ước gốc.':!model?'OpenAI ImageGen theo reference.png, đóng gói bằng layers.cjs.': 'Three.js nguyên bản, texture thủ tục, gạch và hoa từ OpenAI ImageGen.')
if(key==='far')notes+=' Bờ sân y=537. Đặt lift=41, liftPortrait=27 theo mẫu arena.xuan-phu-quy.json.'
if(key==='corner_decor')notes+=' Dự phòng, ẩn khi bàn có đèn góc.'
return {id,version:1,status:'WIP',type:model?'model':'image',files:[{role:'main',path,bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex')}],meta,updatedAt:date,notes}
})
for(let entry of entries){
let old=manifest.assets.find(a=>a.id===entry.id)
if(process.argv.includes('--ready')){assert.deepEqual(old,entry);old.status='READY'}
else {assert(!old);manifest.assets.push(entry)}
}
manifest.updatedAt=date
fs.writeFileSync(f,JSON.stringify(manifest,null,2)+'\n')
console.log(entries.reduce((n,e)=>n+e.files[0].bytes,0),'bytes')
