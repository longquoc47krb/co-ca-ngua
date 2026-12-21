from pathlib import Path
import numpy as np,subprocess as sp,shutil,json
a=Path('assets/source/A24')
ff=next((a/'tooling').rglob('ffmpeg*.exe'),shutil.which('ffmpeg'))
def decode(p,flt='anull'):
 return np.frombuffer(sp.check_output([str(ff),'-v','error','-i',str(p),'-af',flt,'-ac','1','-ar','44100','-f','f32le','-']),'f')
x=decode(a/'527430-hq.mp3','highpass=f=85,lowpass=f=8500')
p=a/'hooves'
p.mkdir(exist_ok=True)
stats={}
seq=[]
for i,(start,L) in enumerate([(7.192,.128),(7.58,.136),(7.987,.114)],1):
 t=np.arange(round(44100*L))/44100
 y=x[round(start*44100):round(start*44100)+len(t)]*np.interp(t,[0,.003,.009,.042,L-.015,L-.005],[0,0,1,.92,.07,0])
 y*=.69/max(abs(y))
 for ext,enc in [('ogg',['libvorbis','-q:a','6']),('mp3',['libmp3lame','-b:a','128k'])]:
  dest=p/f'hop_{i}.{ext}'
  for trial in range(3):
   sp.run([str(ff),'-v','error','-y','-f','f32le','-ar','44100','-ac','1','-i','pipe:0','-c:a',*enc,str(dest)],input=y.astype('f').tobytes(),check=True)
   z=decode(dest)
   peak=float(20*np.log10(max(abs(z))))
   if abs(peak+3)<.45:break
   y*=10**((-3-peak)/20)
  stats[dest.name]=dict(start=start,duration=len(z)/44100,peak=peak,edge=float(max(abs(z[0]),abs(z[-1]))))
  if ext=='ogg':seq.append(np.pad(z,(0,11025-len(z))))
print(stats)
(p/'levels.json').write_text(json.dumps(stats,indent=2))
sp.run([str(ff),'-v','error','-y','-f','f32le','-ar','44100','-ac','1','-i','pipe:0','-c:a','libmp3lame','-b:a','128k',str(p/'preview.mp3')],input=np.concatenate(seq*3).astype('f').tobytes(),check=True)

