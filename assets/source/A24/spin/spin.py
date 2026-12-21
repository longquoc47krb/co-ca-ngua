from concurrent.futures import ThreadPoolExecutor
# Run from repository root, passing the authorized instrumental MP3 as argument.
from pathlib import Path
import numpy as np, subprocess as sp,sys,shutil,re,json
base=Path(__file__).resolve().parent
ff=next((base.parent/'tooling').rglob('ffmpeg*.exe'),shutil.which('ffmpeg'))
sr=44100
rng=np.random.default_rng(146)
pi=np.pi
N=sr*96
step=N//896
raw=np.frombuffer(sp.check_output([str(ff),'-v','error','-i',sys.argv[1],'-ar','22050','-ac','2','-f','f32le','-']),'f').reshape(-1,2)
# Uniform tape-speed change so every groove subdivision stays locked.
pos=22050*(.054+32*60/146+np.arange(N)*140/146/sr)
x=np.stack([np.interp(pos,np.arange(len(raw)),ch) for ch in raw.T],1)
m=sr//12
u=np.linspace(0,1,m)[:,None]
tail=np.stack([np.interp(pos[:m]+N*140/146/2,np.arange(len(raw)),ch) for ch in raw.T],1)
x[:m]=tail*(1-u)+x[:m]*u
mono=x.mean(1)
# Discrete chip channels follow local spectral peaks of the input.
freq=440*140/146*2**((np.arange(28,97)-69)/12)
tones=np.zeros((N,2))
def add(start,v,pan=0):
 idx=np.arange(start,start+len(v))%N
 tones[idx]+=v[:,None]*np.sqrt([1-pan,1+pan])
def gate(t,a,r):return np.minimum(1,t/a)*np.minimum(1,(t[-1]-t)/r)
for j in range(896):
 k=j*step
 frame=mono[(k+step//2+np.arange(-4096,4096))%N]
 mag=np.abs(np.fft.rfft(frame*np.hanning(8192),32768))
 def val(f):return np.interp(f*32768/sr,np.arange(len(mag)),mag)
 w=val(freq)+.30*val(freq*2)+.13*val(freq*3)
 if j%2==0:
  ix=np.argmax(w[:22])
  f=freq[ix]
  t=np.arange(step*2)/sr
  ph=2*pi*f*t
  add(k,.148*gate(t,.007,.026)*np.tanh(1.45*np.sin(ph)+.48*np.sin(ph*2)+.22*np.sin(ph*3)))
 # Two-voice pulse lead; use dominant upper partials, reject adjacent bins.
 z=w.copy();z[:26]=0;z[55:]=0
 for voice in range(2):
  i=z.argmax()
  f=freq[i]
  t=np.arange(step+650)/sr
  ph=2*pi*f*t
  wt=min(1,z[i]/(np.median(w[26:55])*3+.001))
  pulse=np.sin(ph)+.32*np.sin(ph*3)+.16*np.sin(ph*5)+.09*np.sin(ph*7)
  add(k,pulse*gate(t,.011,.021)*wt*(.144 if not voice else .079),-.21 if not voice else .29)
  if voice and j%4 in (1,3):
   add(k,np.sin(ph*2+.93*np.sin(ph*4)*np.exp(-36*t))*gate(t,.002,.016)*np.exp(-26*t)*.091*wt,.5)
  z[max(0,i-2):i+3]=0
 if j%8==0 or j%16==11:
  t=np.arange(9700)/sr
  add(k,.32*np.sin(2*pi*58*t+9*(1-np.exp(-65*t)))*np.exp(-19*t)*gate(t,.002,.01))
 if j%8==4:
  t=np.arange(6500)/sr
  add(k,(.12*np.sin(2*pi*181*t)+.096*rng.standard_normal(len(t)))*np.exp(-27*t)*gate(t,.002,.01),.14)
 if j%2:
  t=np.arange(2400)/sr
  add(k,.035*np.diff(rng.standard_normal(len(t)+1))*gate(t,.002,.01)*np.exp(-76*t),-.38)
# Short stereo return. Retain the source rhythm and guitar under the pulse lead.
tones+=.123*np.roll(tones[:,::-1],step*3,0)
bed=np.round(x*120)/120
mix=np.tanh(tones+bed*.48)
for y in (mix,mix[::-1]):y[:96]*=np.linspace(0,1,96)[:,None]
jobs=[('music','match',mix)]
def call(args,raw=None):
 p=sp.run([str(ff),'-hide_banner','-nostats','-y',*args],input=raw,capture_output=True)
 if p.returncode:raise RuntimeError(p.stderr.decode(errors='replace'))
 return p
def lu(args,raw=None):
 log=call(args+['-af','ebur128','-f','null','-'],raw).stderr
 return float(re.findall(rb'I:\s+(-?[\d.]+) LUFS',log)[-1])
def encode(job):
 g,n,x=job
 music=g=='music'
 folder=base/'encoded'/g
 folder.mkdir(exist_ok=True,parents=True)
 opts=['-f','f32le','-ar','44100','-ac',str(2 if music else 1),'-i','pipe:0']
 if music:x=x*10**((-16-lu(opts,x.astype('f').tobytes()))/20)
 else:x=x*.69/np.max(abs(x))
 record={}
 for ext,codec in [('ogg',['-c:a','libvorbis','-q:a','4']),('mp3',['-c:a','libmp3lame','-b:a','128k' if music else '96k'])]:
  path=folder/(n+'.'+ext)
  raw=np.pad(x,(0,128)) if not music and ext=="ogg" else x
  for trial in range(4):
   call(opts+codec+['-ar','44100',str(path)],raw.astype('f').tobytes())
   proc=call(['-i',str(path),'-f','f32le','-'])
   assert (b'44100 Hz, stereo' if music else b'44100 Hz, mono') in proc.stderr
   y=np.frombuffer(proc.stdout,'f')
   peak=20*np.log10(np.max(abs(y)))
   if (music and peak<-.3) or (not music and abs(peak+3)<.62):break
   raw=raw*10**(((-.9 if music else -3)-peak)/20)
  record[path.name]=dict(seconds=round(len(y)/sr/(2 if music else 1),6),peak=round(float(peak),2),edge=round(float(max(abs(y[:2]).max(),abs(y[-2:]).max())),5),lufs=lu(['-i',str(path)]) if music else None)
 return g,record
if __name__=='__main__':
 report={}
 with ThreadPoolExecutor(4) as pool:
  for g,data in pool.map(encode,jobs):report.setdefault(g,{}).update(data)
 (base/'levels.json').write_text(json.dumps(report,indent=2))
 for g,files in report.items():print(g,len(files),sum((base/'encoded'/g/f).stat().st_size for f in files),max(t['edge'] for t in files.values()),min(t['peak'] for t in files.values()),max(t['peak'] for t in files.values()))
 print(report['music'])

