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
# Morning Orchard, 36 bars, 90 bpm, G major.
new(99,True)
beat=2/3
chords={'G':(43,[55,59,62,67]),'C':(36,[55,60,64,67]),'D':(38,[54,57,62,66]),'e':(40,[55,59,64,67]),'a':(45,[57,60,64,67]),'b':(47,[54,59,62,66])}
sections=['GCGD','GeCDGbCD','CeGaCbCD','eCaDGCGD','GeCDeCDG']
melodies=[
['--024---','5--420--','--240-2-','1-------'],
['2-4-542-','0--2-4--','5-4-20--','1---0-1-','2-4-75-4','2---1---','0-245-2-','1-------'],
['5--4-20-','4-2-0---','2--47-42','3---2-0-','0-2-5-4-','2---4-6-','7-5-4-2-','1-------'],
['4-------','----20--','3--2-0--','1-------','--024---','5-42-0--','--2-0---','----1---'],
['2-4-542-','0--2-4--','5-4-20--','1---4-6-','7-4-2---','5-42-0--','1--0-1--','0-------']]
def pick(at,midi,L,v,pan):
 t=np.arange(round(sr*L))/sr
 f=hz(midi+rng.uniform(-.026,.026))
 p=2*pi*f*t
 y=sum(np.sin(k*p*(1+.000055*k*k))*np.sin(.67*k)/k*np.exp(-t*(2.7+.8*k)) for k in range(1,10))
 put(at,y*env(t,.004,.45)*np.minimum(1,(L-t)/.047),v,pan)
 air(at,.036,1850,v*.045,.15,pan)
bar=0
for sec,seq in enumerate(sections):
 for j,s in enumerate(seq):
  t=bar*4*beat
  root,ch=chords[s]
  light=sec in (0,3)
  for off,m in [(0,root),(2,root+7 if root<43 else root-5)]:
   hit(t+off*beat,hz(m),1.24,.39,'string',1,-.06)
   if not light:hit(t+off*beat,97,.27,.20,'drum',.81)
  for pos in ([1,3] if not light else [1.55,3]):
   for k,m in enumerate(ch):
    pick(t+pos*beat+k*.011,m,.42,.26 if k<3 else .18,-.51)
   if not light:
    air(t+pos*beat,.128,1540,.043,.15,.25)
    hit(t+pos*beat,355,.096,.06,'wood',1,.3)
  for k in ([0,1,2,4,5,7] if light else [1,3,4,7]):
   pos=k*.5+.056*(k%2)
   pick(t+pos*beat,ch[[0,2,1,3,0,1,3,2][k]],.81,.25,.52)
   if not light:air(t+pos*beat,.076,4250,.026,.28,.46)
  line=melodies[sec][j]
  for k,c in enumerate(line):
   if c=='-':continue
   n=1+len(line[k+1:])-len(line[k+1:].lstrip('-'))
   m=[67,69,71,72,74,76,78,79][int(c)]
   start=t+beat*(k*.5+.056*(k%2))
   if sec in (1,4) or (sec==2 and j>=4):
    hit(start,hz(m),beat*min(n*.49,2.1),.257,'flute',1,.09)
   else:pick(start,m,.97,.51,.04)
   if sec==4 and k==0:pick(start,m-12,.81,.33,-.23)
  if j in (3,7) and sec!=4:
   for k in range(3):pick(t+beat*(2.55+k*.5),ch[k]+12,.55,.16,.43)
  bar+=1
# A pair of distant chirps in the two open passages.
for at in [1.14,55.05]:
 for k,f in enumerate([1570,1880]):
  t=np.arange(5954)/sr
  put(at+.19*k,.024*np.sin(2*pi*(f*t+2600*t*t-14800*t**3))*np.sin(pi*t/t[-1])**2,-.7)
assert bar==36
for delay,vol in [(.047,.078),(.111,.072),(.245,.058),(.335,.041)]:
 i=round(delay*sr);mix[i:]+=vol*mix[:-i,::-1]
mix[:3*sr]+=mix[96*sr:]
mix=np.tanh(mix[:96*sr]*.91)
save('music','match')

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

