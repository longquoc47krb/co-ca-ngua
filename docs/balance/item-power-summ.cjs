const fs=require('fs');
const res={};for(const f of fs.readdirSync('.').filter(f=>/^v29-item-power-\d\.json$/.test(f)))Object.assign(res,JSON.parse(fs.readFileSync(f,'utf8')));
const items=require('../../packages/content/packs/items.json');const I=items.items||items;
const bal=require('../../packages/content/packs/balance_config.json');
const cost=bal.energy?bal.energy.itemCost:bal.itemCost;const price=require('../../packages/content/packs/item_balance_config.json').itemSystem.shop.price;
const c=res.__control;const base=c.winA/c.games;
const rows=Object.entries(res).filter(([k])=>k!=='__control').map(([id,r])=>{
 const p=r.winA/r.games;const d=(p-base)*100;const se=Math.sqrt(p*(1-p)/r.games+base*(1-base)/c.games)*100;
 const upg=r.uses/r.games;return{id,name:I[id].name,rarity:I[id].rarity,cat:I[id].category,d,se,uses:upg,per:upg>0?d/upg:null,cost:cost[I[id].rarity]};});
rows.sort((a,b)=>b.d-a.d);
console.log('control seat-A win %',(base*100).toFixed(1));
for(const r of rows)console.log(r.id.padEnd(24),r.rarity.padEnd(9),'Δwin',(r.d>=0?'+':'')+r.d.toFixed(1).padStart(5),'±'+(1.96*r.se).toFixed(1),'uses',r.uses.toFixed(2),'Δ/use',r.per==null?'  n/a':r.per.toFixed(1).padStart(5),'cost',r.cost);
module.exports=rows;
