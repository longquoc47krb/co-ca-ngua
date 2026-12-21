"""A24. Run with Python, numpy and FFmpeg (libvorbis, libmp3lame)."""
import numpy as np, subprocess as sp, re, json, shutil
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
base=Path(__file__).resolve().parent
ff=next((base.parent/'tooling').rglob('ffmpeg*.exe'),shutil.which('ffmpeg'))
sr=44100
rng=np.random.default_rng(24019)
pi=np.pi
def hz(m):return 440*2**((m-69)/12)
def env(t,a=.002,d=6):
 return np.minimum(t/a,1)*np.exp(-d*t/t[-1])*np.minimum(1,(t[-1]-t)/.015)
def voice(f,L,kind='wood',end=1):
 t=np.arange(round(sr*L))/sr
 ph=2*pi*f*t*(1+(end-1)*t/(2*L))
 if kind=='flute':
  ph+=.21*np.sin(t*32)*np.minimum(1,t*4)-1.25*(1-np.exp(-t*72))
  return (np.sin(ph)+.24*np.sin(2*ph)+.086*np.sin(3*ph)+.028*noise(L,1600))*env(t,.055,.68)*np.minimum(1,(L-t)/.105)
 if kind=='drum':ph+=7*(1-np.exp(-t*45))
 ratios={'wood':[1,1.49,2.77,4.21],'bell':[1,2.01,2.76,4.07],'string':[1,2.002,3.008,4.02,5.05,6.09],'drum':[1,1.51,1.89],'water':[1,2,3]}[kind]
 return sum(np.sin(ph*k)*env(t,.003 if kind!='string' else .007,(3.6 if kind in ('bell','string') else 6)+j*1.5)*[1,.42,.25,.16,.08,.04][j] for j,k in enumerate(ratios))
def noise(L,f):
 x=rng.standard_normal(round(sr*L))
 def smooth(n):
  z=np.cumsum(np.pad(x,(n,0)))
  return (z[n:]-z[:-n])/n
 n=max(2,int(15000/f))
 return (smooth(n)-smooth(n*4))*np.sqrt(n)
def new(L,stereo=False):
 global mix
 mix=np.zeros((round(L*sr),2) if stereo else round(L*sr))
def put(at,x,v=1,pan=0):
 a=round(sr*at)
 if a>=len(mix):return
 y=x[:len(mix)-a]*v
 if mix.ndim==2:y=y[:,None]*np.sqrt([1-pan,1+pan])
 mix[a:a+len(y)]+=y
def hit(at,f,L,v=1,k='wood',e=1,p=0):put(at,voice(f,L,k,e),v,p)
def air(at,L,f,v,peak=.25,p=0):
 u=np.linspace(0,1,round(sr*L))
 put(at,noise(L,f)*np.interp(u,[0,peak,1],[0,1,0])**2*v,p)
def run(n,pattern,L,k='bell',offset=.01):
 for j,m in enumerate(pattern):hit(offset+j*(L-offset)*.69/max(len(pattern)-1,1),hz(m),min(L,.31+L*.2),.84+.09*j,k)
def finish():
 x=mix.copy()
 for y in (x,x[::-1]):
  y[:220]*=np.linspace(0,1,220).reshape((-1,)+(1,)*(x.ndim-1))
 if x.ndim==1:
  x[-600:]*=np.linspace(1,0,600)**2
  x[:320]*=np.linspace(0,1,320)**2
  x=np.pad(x[100:-290],(100,290))
 return x
jobs=[]
def save(g,n):jobs.append((g,n,finish()))

# Band-limited pulse lead with a short pitch scoop and gated envelope.
def chip(at,m,d,v,bend=0,duty=.32):
 t=np.arange(round(sr*d))/sr
 phase=2*pi*hz(m)*(t+bend*.018*(1-np.exp(-t/.018)))
 wave=sum(np.sin(phase*k)*np.sin(pi*k*duty)/k for k in range(1,9))
 gate=np.minimum(1,t/.002)*np.minimum(1,(t[-1]-t)/.014)
 put(at,wave*gate*np.exp(-1.4*t/d),v)

# Short ceramic clack, springy arcade fall and staggered hoof landing.
for alt in range(2):
 new(.70 if alt else .78)
 hit(.003,148+alt*21,.24,.87,'drum',.46)
 hit(.009,698-alt*124,.115,.55,'wood')
 hit(.022,1110-alt*165,.145,.25,'bell')
 air(.002,.106,1890,.27,.075)
 chip(.041,74+alt*2,.079,.53,-.57,.36)
 t=np.arange(round(sr*.395))/sr
 u=t/.395
 step=np.floor(u*(9+alt*3))/(9+alt*3)
 f=(820 if alt else 717)*2**(-2.16*step+.115*np.sin(2*pi*(4-alt)*u))
 phase=np.cumsum(2*pi*f/sr)
 wave=np.sin(phase)+.28*np.sin(3*phase)+.12*np.sin(5*phase)
 put(.092,wave*env(t,.011,1.6)*(.83+.17*np.cos(2*pi*12*t)),.58)
 land=.464 if alt else .515
 hit(land,194+alt*37,.205,.62,'drum',.65)
 hit(land+.009,402,.087,.31)
 chip(land+.05,50+alt*5,.157,.45,.38,.48)
 hit(land+.102,347+alt*44,.096,.24)
 save('sfx_board','capture_2' if alt else 'capture')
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
 print(report)

