"""A24. Run with Python, numpy and FFmpeg (libvorbis, libmp3lame)."""
import numpy as np, subprocess as sp, re, json, shutil
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
base=Path(__file__).resolve().parent
ff=next((base/'tooling').rglob('ffmpeg*.exe'),shutil.which('ffmpeg'))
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
for group,table in [('sfx_board',dict(dice_roll=1.04,dice_roll_2=.96,hop_1=.128,hop_2=.132,hop_3=.139,spawn=.5,capture=.78,capture_2=.7,home=.6,home_bonus=.9,bonus_turn=.7,turn_start=.5,trap_trigger=.6,item_pickup=.6,item_pickup_2=.6,item_use=.5,item_respawn=.6,combo_2=.9,combo_3=1.1,combo_4=1.35,win=2.45,lose=2.3)),('sfx_ui',dict(click=.105,select=.2,error=.28,toast=.36,ready=.38,match_found=.88,emote=.34,cutin_item=.38))]:
 for n,L in table.items():
  new(L)
  if n.startswith('dice'):
   air(0,L*.86,520,.115,.27)
   for j in range(18):
    t=.006+L*.84*(j/17)**.8+rng.uniform(0,.01)
    hit(t,rng.uniform(395,820),.087,rng.uniform(.38,.83))
    air(t,.05,2650,.15,.045)
   hit(L-.113,328,.11,1.24);hit(L-.094,789,.089,.68)
  elif n.startswith('hop') or n=='click':
   f={'click':875,'hop_1':426,'hop_2':488,'hop_3':379}[n]
   hit(0,f,L,.92);hit(.022,f*1.57,L*.64,.42);air(0,.048,1120,.14,.08)
  elif n.startswith('capture') or n=='trap_trigger':
   hit(0,128,.33,1.3,'drum');air(0,.21,1500,.38,.045)
   hit(.025,694,.21,.61)
   hit(.105,{'capture':610,'capture_2':518,'trap_trigger':315}[n],L-.105,.85,'water',.19)
   hit(L*.58,174,.24,.48)
  elif n.startswith('combo'):
   q=int(n[-1]);hit(0,112,.49,1.6,'drum');air(0,.45,960,.22)
   run(n,[62,69,74,78,81,86][:q+2],L,'bell',.055)
   for j in range(q):hit(.09+.12*j,205+j*45,.21,.74)
  else:
   notes=dict(spawn=[55,62,67],home=[69,74],home_bonus=[62,66,69,74,81],bonus_turn=[67,71,74,79],turn_start=[69,76],item_pickup=[74,81,86],item_pickup_2=[76,81,88],item_use=[81,74,78],item_respawn=[62,71,78],win=[62,66,69,74,71,76,81,86],lose=[69,66,64,59,62],select=[72,79],error=[54,51],toast=[79,83],ready=[67,74,79],match_found=[62,69,76,81],emote=[76,72,81],cutin_item=[69,81])[n]
   if n in ('cutin_item','item_use','spawn','item_respawn'):air(0,L*.89,1420,.31,.48)
   if n in ('win','lose','match_found'):hit(0,119,.41,1.2,'drum')
   run(n,notes,L,'string' if n in ('lose','error','turn_start','ready') else 'wood' if n in ('emote','select') else 'bell')
  save(group,n)
for j,n in enumerate('phong thach van loi moc bang thuy hoa'.split()):
 for h,phase in enumerate(['charge','activate','impact']):
  L=[.83,.76,.91][h];new(L)
  peak=[.78,.29,.06][h];f=[610,134,740,260,340,1090,436,95][j]*[.8,1.25,1][h]
  air(0,L,[830,218,1150,2100,1730,2440,680,320][j],.25,peak)
  if h==2:hit(.003,102+j*6,.32,.88,'drum')
  for i in range([7,10,8][h]):
   t=.012+i*L*.076;v=np.interp(t/L,[0,peak,1],[.23,1,.16])
   if j==0:
    if i==0:hit(0,f,L,.8,'flute',[1.48,1.17,.64][h])
    air(t,.21,600+130*i,.19*v)
   if j==1:
    hit(t,f*rng.uniform(.72,1.55),.27,v,'drum',.74);air(t,.088,712,v*.46,.04)
   if j==2:hit(t,f*[1,1.5,1.125,2,1.25][i%5],.49,v*.58,'bell')
   if j==3:
    air(t,.073,2900,v*.53,.07);hit(t,f*(1+i%3),.094,v,'water',.17)
   if j==4:
    hit(t,f*(1+i*.13),.129,v*.87);air(t,.16,2050,.26*v,.31)
   if j==5:
    hit(t,f*[1,1.5,2,1.25][i%4],.32,v*.64,'bell');air(t,.039,3800,.28*v,.1)
   if j==6:hit(t,f*rng.uniform(.52,1.48),.17,v*.73,'water',2.42)
   if j==7:
    hit(t,f*rng.uniform(.7,1.4),.32,v,'drum',.52);air(t,.175,780,.48*v,.21)
  save('sfx_skills',n+'_'+phase)
new(.61);air(0,.59,1150,.6,.41);hit(.1,278,.45,.45,'flute',2.3);save('sfx_skills','cutin_swoosh')
new(.58);run('',[74,78,81,86],.58);save('sfx_skills','skill_ready')
# Pentatonic call and response, scale degrees over changing bass.
for name,bars,L in [('menu',24,64),('match',40,96),('victory',4,8)]:
 new(L+3,True)
 beat=L/(4*bars)
 scale=[0,2,4,7,9]
 def note(i):return (62 if name!='match' else 57)+scale[i%5]+12*(i//5)
 phrases=['0245-42-','32-0--1-','2457-65-','42-30---','5-467-54','2-13--2-','4675-342','10--0---','04-235-4','-246-542','710-2-34','5--4-20-']
 for bar in range(bars):
  start=bar*beat*4
  root=[0,-1,-3,-2,0,-3,-1,-2][bar%8]
  if bar==bars-1:root=0
  if name=='victory':root=[0,-3,-2,0][bar]
  def play(pos,deg,length,vol,kind,pan):
   hit(start+beat*pos,hz(note(deg)),beat*length,vol,kind,1,pan)
  play(0,root-10,3.8,.58,'string',-.07)
  play(2,root-7,2,.32,'string',.13)
  for k in range(8):
   if name=='victory' and bar==3 and k>1:break
   pos=k*.5+.043*(k%2)
   if k%2==0:
    hit(start+beat*pos,93 if k%4==0 else 176,.32,.46 if k%4==0 else .17,'drum',.82)
   if k%2 and (bar%8 or k==5):air(start+beat*pos,.095,3100,.052,.06,.46)
   if k in (0,3,4,6,7):
    play(pos,root+[-5,-2,0,2,3][[0,3,4,6,7].index(k)],1.55,.23 if k!=7 else .12,'string',-.54)
  phrase=phrases[(bar+[0,4,1,7,2][bar//8]+(4 if name=='match' else 0))%12]
  if bar%8==7:phrase='21--0---'
  if name=='victory':phrase=['0245-7-5','4679-754','2457-9-8','5-------'][bar]
  for k,ch in enumerate(phrase):
   if ch=='-':continue
   degree=int(ch)
   if bar%8 in (3,6):degree-=2
   if name=='match' and bar%4==2 and k>2:continue
   kind='flute' if bar%8 in (0,1,4,5) and name!='victory' else 'string'
   span=1+len(phrase[k+1:])-len(phrase[k+1:].lstrip('-'))
   play(k*.5+.022*(k%2),degree,span*.5+.13 if kind=='flute' else span*.45+.94,.36 if kind=='flute' else .49,kind,.23)
   if name=='victory' or (k==0 and bar%4==0):play(k*.5,degree+5,1.8,.17,'bell',.59)
  if bar%4==3 and bar<bars-1:
   for k in range(3):play(2.5+k*.5,k+1,1.1,.21,'wood',.5)
 for delay,v in [(.087,.12),(.192,.084),(.321,.055)]:
  m=round(sr*delay);mix[m:]+=mix[:-m,::-1]*v
 s=L*sr
 if name!='victory':mix[:3*sr]+=mix[s:]
 mix=mix[:s]
 if name=='victory':mix[-sr:]*=np.linspace(1,0,sr)[:,None]
 mix=np.tanh(mix*.83)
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

