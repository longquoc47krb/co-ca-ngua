const fs=require('fs'),crypto=require('crypto'),assert=require('assert/strict')
const contract=require('../../../docs/assets/TEAM_ASSET_CONTRACT.json'),req=require('../../../docs/assets/ASSET_REQUESTS.json').requests,checks=require('./checks.json'),levels=require('../A24/team_sfx/levels.json')
let path='docs/assets/ASSET_MANIFEST.json',manifest=JSON.parse(fs.readFileSync(path)),list=[],details=[],ready=process.argv.includes('--ready')
const teams=Object.keys(contract.teams),ev=contract.ids.announcerEvents
const expected={team_badge_atlas:['team_a','team_b'],team_emblems:teams.flatMap(t=>[t,t+'_s']),team_rings:teams.flatMap(t=>['ring_'+t,'ring_'+t+'_s']),team_banner:['pole',...teams.map(t=>'banner_'+t)],player_symbols:contract.ids.playerSymbols,team_home_marker:['plate_mask','plate_trim','start_mask','start_trim'],team_scoreboard:['vs','bar_track','pip_empty','pip_full','turn_marker',...teams.flatMap(t=>['side_'+t,'bar_fill_'+t])],team_avatar_frame:['badge_done','badge_you','badge_ally','badge_enemy','badge_offline',...teams.map(t=>'frame_'+t)],target_indicators:['ally','enemy','selected','invalid'],ping_icons:[...contract.ids.pings,'ring'],team_lobby_card:['slot_empty','slot_ai','mode_card_2v2','mode_card_1v1','mode_card_ffa',...teams.map(t=>'card_'+t)],team_announcer_banners:ev.flatMap(e=>teams.map(t=>e+'_'+t)),team_particles:['glow_azure','glow_crimson','plus_one_azure','plus_one_crimson',...[1,2,3,4].flatMap(i=>['crystal_'+i,'ember_'+i])]}
for(let id of ['ui.team_badge_atlas',...contract.assets]){
let r=req.find(t=>t.id===id);assert.equal(r.status,'REQUESTED')
let [cat,n]=id.split('.'),version=n==='team_badge_atlas'?2:1,dir=cat+'/'+n+'/v'+version+'/',base='assets/runtime/'+dir,type=cat==='audio'?'audio':n==='team_victory_bg'?'image':'atlas'
let files=fs.readdirSync(base).sort((a,b)=>Number(/json|mp3/.test(a))-Number(/json|mp3/.test(b))).map(f=>{
let data=fs.readFileSync(base+f);return {role:f.endsWith('.json')?'atlas_data':f.endsWith('.mp3')?'fallback':'main',path:dir+f,bytes:data.length,sha256:crypto.createHash('sha256').update(data).digest('hex')}})
let total=files.reduce((s,f)=>s+f.bytes,0);assert(total<=r.budget.maxBytes,n)
let anchor=n==='team_banner'?[.5,1]:[.5,.5],meta
if(type==='audio'){meta={sampleRate:44100,channels:2};assert.equal(files.length,14);for(let e of ev)for(let ext of ['ogg','mp3']){let name=e+'.'+ext,v=levels[name];assert(fs.existsSync(base+name)&&v.peak<0&&Math.abs(v.lufs+16)<1&&v.seconds<=2.5)}}
else if(type==='image'){meta={width:1920,height:1080,anchor,names:teams.map(t=>'bg_'+t)};assert.equal(files.length,2);for(let t of teams)assert(checks[t]>=4.5&&fs.existsSync(base+'bg_'+t+'.webp'))}
else{
let {width,height}=checks[n];meta={width,height,anchor};assert.equal(files.length,2)
let frames=JSON.parse(fs.readFileSync(base+n+'.json')).frames
for(let key of expected[n])assert(frames[key],key)
let seen=[]
for(let [k,f] of Object.entries(frames)){let {x,y,w,h}=f;assert(x+w<=width&&y+h<=height);assert(seen.every(v=>v.x+v.w<=x||x+w<=v.x||v.y+v.h<=y||y+h<=v.y));seen.push(f)
details.push({id:id+'#'+k,path:files[0].path,category:n,teamId:teams.find(t=>k.includes(t))||({team_a:teams[0],team_b:teams[1]})[k]||null,state:k,width:w,height:h,pivot:anchor,scale:1,layer:contract.pieceLayers.find(l=>l.asset===id)?.order||'ui',tintable:k.endsWith('_mask')||n==='player_symbols',tintMaskId:k.endsWith('_mask')?id+'#'+k:null,nineSliceInsets:f.slice||null,atlasFrame:f})}}
let entry={id,version,status:ready?'READY':'WIP',type,files,meta,updatedAt:'2026-12-29',notes:type==='audio'?'Original OpenAI Sound effects. See assets/source/A24/team_sfx/SOURCES.md.':'Original vector artwork and OpenAI ImageGen. See assets/source/team-mode/TEAM_ASSET_GUIDE.md.'}
list.push(entry)
let i=manifest.assets.findIndex(a=>a.id===id)
if(i<0)manifest.assets.push(entry)
else{assert(manifest.assets[i].status==='WIP'||(version===2&&manifest.assets[i].version===1));if(ready||version!==2)manifest.assets[i]=entry}
console.log(n,total)}
manifest.updatedAt='2026-12-29'
let extras=fs.readdirSync(__dirname+'/extras').map(n=>{let buf=fs.readFileSync(__dirname+'/extras/'+n);return {path:'extras/'+n,width:buf.readUInt32BE(16),height:buf.readUInt32BE(20)}})
fs.writeFileSync(__dirname+'/manifest.json',JSON.stringify({contractVersion:manifest.contractVersion,assets:list,frames:details,sourceOnly:extras},null,2)+'\n')
fs.writeFileSync(path,JSON.stringify(manifest,null,2)+'\n')
console.log(details.length,'frames')
