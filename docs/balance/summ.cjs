const f=process.argv[2];const r=JSON.parse(require('fs').readFileSync(f,'utf8'));
console.log(f,JSON.stringify(r.config),'avgTurns',r.avgTurns.toFixed(0),'startSeatWin',(r.startSeatWinRate*100).toFixed(1)+'%','ideal',(r.ideal*100).toFixed(1));
console.log(JSON.stringify(r.events));
for(const [id,c] of Object.entries(r.characters))console.log(id,c.name.padEnd(5),'win',(c.winRate*100).toFixed(1).padStart(5),'CI',c.ci95.map(x=>(x*100).toFixed(1)).join('–'),'hạng',c.avgPlace.toFixed(2),'kỹ năng/trận',c.skillUsesPerGame.toFixed(2),'đá',c.captures.toFixed(1),'bị đá',c.captured.toFixed(1),'n',c.games);
