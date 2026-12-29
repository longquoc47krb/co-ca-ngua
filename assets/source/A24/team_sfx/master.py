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

out=Path('../../../runtime/audio/team_announcer_sfx/v1');out.mkdir(exist_ok=True,parents=True)
stats={}
for k in json.loads(Path('../../../../docs/assets/TEAM_ASSET_CONTRACT.json').read_text(encoding='utf8'))['ids']['announcerEvents']:
 x,_=decode(k+'.wav');x=x.copy();x[:120]*=np.linspace(0,1,120)[:,None];x[-2205:]*=np.linspace(1,0,2205)[:,None]
 y=Path(k+'_master.wav');wav(y,x);v=measure(y)[0]
 for j in range(6):
  a=x*10**((-15.9-v)/20)
  wav(y,np.sign(a)*np.where(abs(a)<.37,abs(a),.37+.15*np.tanh((abs(a)-.37)/.15)))
  m=measure(y)[0]
  if abs(m+15.9)<.2:break
  v+=m+15.9
 for ext,codec in [('ogg',['-c:a','libvorbis','-q:a','3']),('mp3',['-c:a','libmp3lame','-b:a','128k'])]:
  file=out/(k+'.'+ext);run('-i',str(y),*codec,str(file))
  vol,pk=measure(file);a,t=decode(file);sec=len(a)/rate
  for tries in range(3):
   gain=min(-16-vol,-.45-pk)
   if abs(gain)<.2:break
   run('-i',str(y),'-af','volume='+str(gain)+'dB',*codec,str(file));vol,pk=measure(file);break
  print(file.name,vol,pk,sec)
  assert '44100 Hz, stereo' in t and pk<0 and abs(vol+16)<3 and .8<=sec<=2.5
  stats[file.name]=dict(lufs=vol,peak=pk,seconds=sec)
Path('levels.json').write_text(json.dumps(stats,indent=2))



