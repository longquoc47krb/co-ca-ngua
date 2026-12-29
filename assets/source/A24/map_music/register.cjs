const fs=require('fs'),crypto=require('crypto'),assert=require('assert/strict')
const f='docs/assets/ASSET_MANIFEST.json',a=JSON.parse(fs.readFileSync(f)),req=require('../../../../docs/assets/ASSET_REQUESTS.json').requests,stats=require('./levels.json'),date='2026-12-29'
for(let name of ['thao_nguyen','pho_viet','xuan_phu_quy']){
let id='audio.music_'+name,r=req.find(t=>t.id===id)
assert.equal(r.status,'REQUESTED')
let files=['match','victory'].flatMap(k=>['ogg','mp3'].map(ext=>{
let n=k+'.'+ext,path='audio/music_'+name+'/v1/'+n,buf=fs.readFileSync('assets/runtime/'+path),s=stats[name+'_'+n]
assert(s.bytes===buf.length&&s.truePeak<0&&Math.abs(s.lufs+16)<=1)
assert(k==='match'?s.seconds===96.2&&s.seamDelta<s.p9999Delta:s.seconds>=8&&s.seconds<=15)
return {role:ext==='ogg'?'main':'fallback',path,bytes:buf.length,sha256:crypto.createHash('sha256').update(buf).digest('hex')}
}))
assert(files.reduce((n,x)=>n+x.bytes,0)<=r.budget.maxBytes)
let o={id,version:1,status:'WIP',type:'audio',files,meta:{sampleRate:44100,channels:2,loopStart:{match:.1},loopEnd:{match:96.1}},updatedAt:date,notes:'Original instrumental music generated with OpenAI Sound for this project. OpenAI output terms. See assets/source/A24/map_music/SOURCES.md. Victory plays once.'}
let t=a.assets.find(x=>x.id===id)
if(process.argv.includes('--ready')){assert.deepEqual(t,o);t.status='READY'}else{assert(!t);a.assets.push(o)}
}
a.updatedAt=date;fs.writeFileSync(f,JSON.stringify(a,null,2)+'\n')
