const fs=require('fs'),{chromium}=require('@playwright/test'),crypto=require('crypto'),assert=require('assert/strict')
const contract=require('../../../../docs/assets/TEAM_ASSET_CONTRACT.json'),requests=require('../../../../docs/assets/ASSET_REQUESTS.json').requests
const file='docs/assets/ASSET_MANIFEST.json',reg=JSON.parse(fs.readFileSync(file)),names=['four_symbols_badges','team_rings','team_banner','team_scoreboard','team_avatar_frame','team_particles','team_announcer_banners','team_victory_bg','team_identity_variants']
let info={}
for(let n of names){
let id=(n==='team_particles'?'vfx':'ui')+'.'+n,req=requests.find(t=>t.id===id),old=reg.assets.find(t=>t.id===id),version=n==='team_identity_variants'?1:2
assert.equal(req.status,'REQUESTED');assert.equal(old?.version||0,version-1)
let base='assets/runtime/'+id.replace('.','/')+'/v'
info[n]={base,dir:base+version+'/',id,version,max:req.budget.maxBytes,meta:old?.meta||{width:1536,height:1344,anchor:[.5,.5]}}
}
let checks=require('./checks.json'),entries=[]
for(let [n,d] of Object.entries(info)){
let {id,version,dir,meta,max}=d
let image=n==='team_victory_bg'
if(image)meta.names=['bg_azure_dragon','bg_crimson_phoenix','bg_bach_ho','bg_huyen_vu']
else{
meta.width=checks[n].width;meta.height=checks[n].height
let json=JSON.parse(fs.readFileSync(dir+n+'.json'))
if(version===2){
let old=JSON.parse(fs.readFileSync(d.base+'1/'+n+'.json')).frames
for(let [key,r] of Object.entries(old)){
let v=json.frames[key];assert.deepEqual(v,r)
if(key.includes('azure_dragon'))for(let art of ['bach_ho','huyen_vu']){
let k=key.replace('azure_dragon',art)
assert.equal(json.frames[k].w,r.w);assert.equal(json.frames[k].h,r.h)}
}}
if(n==='team_identity_variants')for(let e of contract.ids.announcerEvents)for(let k of ['bach_ho','huyen_vu'])assert.equal(json.frames[e+'_'+k].w,768)
}
let files=(image?meta.names.map(t=>t+'.webp'):[n+'.webp',n+'.json']).map(f=>{
let data=fs.readFileSync(dir+f)
return {role:f.endsWith('json')?'atlas_data':'main',path:dir.slice(15)+f,bytes:data.length,sha256:crypto.createHash('sha256').update(data).digest('hex')}
})
let total=files.reduce((s,f)=>s+f.bytes,0)
console.log(n,total,max);assert(total<=max);for(let f of files)assert(fs.existsSync('assets/runtime/'+f.path))
entries.push({id,version,status:'READY',type:image?'image':'atlas',files,meta,updatedAt:'2026-12-29',notes:'Tứ Linh v0.2. Original project artwork, OpenAI ImageGen and procedural graphics. See assets/source/team-mode/v2/README.md.'})
}
let proof=__dirname+'/release.json'
if(!process.argv.includes('--ready'))fs.writeFileSync(proof,JSON.stringify(entries,null,2))
else{
assert.deepEqual(entries,JSON.parse(fs.readFileSync(proof)))
for(let e of entries){let idx=reg.assets.findIndex(x=>x.id===e.id);if(idx<0)reg.assets.push(e);else reg.assets[idx]=e}
fs.writeFileSync(file,JSON.stringify(reg,null,2)+'\n')
}
