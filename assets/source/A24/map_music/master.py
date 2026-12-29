from pathlib import Path
import subprocess as sp,numpy as np,json,wave,os
os.chdir(Path(__file__).resolve().parent)
ff=str(next(Path('../tooling/imageio_ffmpeg/binaries').glob('*.exe')))
def run(*a,raw=None):
 p=sp.run([ff,'-hide_banner','-nostats','-y',*a],input=raw,capture_output=True,check=True)
 return p.stdout,p.stderr.decode(errors='ignore')
def measure(path):
 _,t=run('-i',str(path),'-af','ebur128=peak=true:framelog=verbose','-f','null','-')
 import re
 a=t.split('Summary:')[-1]
 return [float(re.search(s+r':\s+(-?[\d.]+)',a)[1]) for s in ['I','Peak']]
rate=44100
def wav(path,x):
 with wave.open(str(path),'wb') as w:
  w.setparams((2,2,rate,0,'NONE',''));w.writeframes(np.rint(x.clip(-1,.99996)*32767).astype('<i2').tobytes())
def decode(path):
 b,t=run('-i',str(path),'-f','f32le','-ar','44100','-ac','2','-')
 return np.frombuffer(b,'<f4').reshape(-1,2),t
report=json.loads(Path('levels.json').read_text()) if 'VICTORY_ONLY' in os.environ else {}
for name,bpm in [('thao_nguyen',100),('pho_viet',80),('xuan_phu_quy',120)]:
 out=Path('../../../runtime/audio/music_'+name+'/v1');out.mkdir(exist_ok=True,parents=True)
 for kind in ['match','victory']:
  if 'VICTORY_ONLY' in os.environ and kind=='match':continue
  key=name+'_'+kind;src=Path(key+'.wav');dest=Path(key+'_master.wav')
  x,_=decode(src)
  if kind=='match':
   N=96*rate;L=round(rate*240/bpm);pad=4410
   y=x[:N].copy()
   a=np.linspace(0,np.pi/2,L)[:,None]
   y[:L]=x[N:N+L]*np.cos(a)+x[:L]*np.sin(a)
   y=np.concatenate((y[-pad:],y,y[:pad]))
   fade=2205
  else:
   y=x.copy();fade=440
   if name=='pho_viet': y=y[round(1.22*rate):]
   if name=='thao_nguyen':
    y[-44100:]*=np.cos(np.linspace(0,np.pi/2,44100))[:,None]**2
    for shift in [3087,4733,6427,7759]:
     y[-88200+shift:]+=y[-88200:-shift,::-1]*.17
   y[-13230:]*=np.linspace(1,0,13230)[:,None]
  y[:fade]*=np.linspace(0,1,fade)[:,None];y[-fade:]*=np.linspace(1,0,fade)[:,None]
  wav(dest,y);l,tp=measure(dest)
  for j in range(3):
   z=y*10**((-16-l)/20)
   z=np.sign(z)*np.where(abs(z)<.61,abs(z),.61+.175*np.tanh((abs(z)-.61)/.175))
   wav(dest,z);val=measure(dest)[0]
   if abs(val+16)<.2:break
   l+=val+16
  for ext,codec in [('ogg',['-c:a','libvorbis','-q:a','2']),('mp3',['-c:a','libmp3lame','-b:a','112k'])]:
   path=out/(kind+'.'+ext)
   run('-i',str(dest),'-map_metadata','-1',*codec,str(path))
   lufs,peak=measure(path);decoded,info=decode(path)
   assert '44100 Hz, stereo' in info
   stats=dict(lufs=lufs,truePeak=peak,seconds=len(decoded)/rate,bytes=path.stat().st_size)
   if kind=='match':
    s=pad;e=s+N
    stats['seamDelta']=float(abs(decoded[e-1]-decoded[s]).max())
    stats['p9999Delta']=float(np.quantile(abs(np.diff(decoded[::1],axis=0)),.9999))
    assert stats['seamDelta']<stats['p9999Delta']
   report[key+'.'+ext]=stats;print(key,ext,stats,flush=True)
   assert peak<0 and abs(lufs+16)<1
 print('package',sum(p.stat().st_size for p in out.iterdir()),flush=True)
Path('levels.json').write_text(json.dumps(report,indent=2)+'\n')

