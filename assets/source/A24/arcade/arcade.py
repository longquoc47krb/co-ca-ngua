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

# Arcade arrangements. D major menu, G major match. One pattern per bar.
for name,bars,L in [('menu',32,64),('match',40,96),('victory',4,8)]:
 new(L+3,True)
 beat=L/(4*bars)
 game=name=='match'
 win=name=='victory'
 key=55 if game else 62
 def chip(at,n,d,v,part,pan=0):
  t=np.arange(round(sr*d*beat))/sr
  f=hz(n)
  p=2*pi*f*t
  if part=='lead':
   p+=.09*np.sin(34*t)-.62*(1-np.exp(-85*t))
   wave=sum(np.sin(i*p)*a for i,a in [(1,1),(2,.17),(3,.24),(5,.105),(7,.048)])
   wave+=.28*np.sin(p*1.004)
   wave*=.65+.35*np.exp(-12*t)
  elif part=='bass':
   wave=np.tanh(1.32*np.sin(p)+.41*np.sin(2*p)+.22*np.sin(3*p))*(.67+.33*np.exp(-17*t))
  elif part=='pluck':
   wave=np.sin(p+1.7*np.exp(-16*t)*np.sin(2*p))+.22*np.sin(3*p)
   wave*=np.exp(-8*t)
  else:
   wave=(np.sin(p)+.5*np.sin(p*.996)+.24*np.sin(2*p))*np.exp(-2*t)
  wave*=np.minimum(1,t/(.025 if part=='pad' else .006))*np.minimum(1,(t[-1]-t)/.035)
  put(at*beat,wave,v,pan)
 chords=[(0,4,7,11),(-3,0,4,7),(-7,-3,0,4),(-5,-1,2,5),(-8,-5,-1,2),(-10,-7,-3,0)]
 phrases=['024-7-4-','2-0-42--','4-79-742','-20---7-','79-4-2-0','-24-7---','942-420-','2-----4-','-74-920-','42-4-7--','02-7-9-7','4---2---','94-7-420','-2-4-97-','74-24-2-','0-------']
 for bar in range(bars):
  a=bar*4
  section=bar//8
  index=([2,3,4,0] if win else ([0,4,1,2,5,1,2,3] if game else [0,1,2,3,4,1,5,3]))[bar%8]
  if section in (1,3) and bar%8<4:index=[2,0,5,1][bar%4]
  root,*upper=chords[index]
  final=win and bar==3
  light=(game and section==2) or (not game and section==1)
  for j,b in enumerate(upper):
   chip(a+.015*j,key+b,3.8,.12,'pad',[-.6,.15,.6][j])
  for pos,delta,dur in [(0,0,.83),(.94,12,.29),(1.52,7,.37),(2,0,.72),(2.77,12,.39),(3.48,7,.38)]:
   if (light and pos not in (0,2)) or (final and pos):continue
   chip(a+pos,key+root-24+delta+(12 if key+root<54 else 0),dur,.42,'bass')
  for k in range(8):
   if final and k:break
   pos=a+k*.5+.034*(k%2)
   if k in (0,4) or (not game and k==7 and bar%2):
    hit(pos*beat,68,.25,.61,'drum',.65)
    air(pos*beat,.024,2600,.095,.1)
   if k in (2,6) and not light:
    hit(pos*beat,189,.137,.24,'drum',.73)
    air(pos*beat,.143,2300,.2,.055,.25)
   if k%2 and not light:air(pos*beat,.065 if k!=7 else .106,6500,.071,.045,-.3)
   if k%2 or (bar%4==3 and k>3):
    chip(pos,key+upper[(k+bar)%3]+12,.44,.15,'pluck',.55 if k%4==1 else -.55)
  phrase=(['0247-9-7','4-79-742','2479-7-9','0-------'][bar] if win else phrases[(bar%8+[8,0,4,8,0][section]+(4 if game else 0))%16])
  if game and bar%4==3:phrase='--------'
  for k,ch in enumerate(phrase):
   if ch=='-':continue
   span=1+len(phrase[k+1:])-len(phrase[k+1:].lstrip('-'))
   m=key+int(ch)+(12 if win or (not game and section==2) else 0)
   if game and k==0 and section==4:m+=12
   chip(a+k*.5+.03*(k%2),m,min(span*.46,1.43 if not final else 3.3),.22 if game else .31,'pluck' if light else 'lead',-.08)
   if win or (bar%4==0 and k==0):hit((a+k*.5)*beat,hz(m+12),.54,.125,'bell',1,.44)
  if not final and bar%8==7:
   for j in range(4):hit((a+3+j*.25)*beat,245-j*26,.13,.19,'wood',1,.37)
 for delay,v in [(.75*beat,.115),(.143,.083),(.041,.09)]:
  m=round(sr*delay);mix[m:]+=mix[:-m,::-1]*v
 s=L*sr
 if not win:mix[:3*sr]+=mix[s:]
 mix=mix[:s]
 if win:mix[-sr:]*=np.linspace(1,0,sr)[:,None]
 mix=np.tanh(mix*.88)
 save('music',name)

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

