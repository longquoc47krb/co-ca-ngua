"""T618. Original synthetic horse vocals, no recordings. Python + NumPy + FFmpeg."""
import numpy as np, subprocess as sp, shutil, wave, re
from pathlib import Path
src=Path(__file__).resolve().parent
ff=next((src.parent/'A24/tooling').rglob('ffmpeg*.exe'),shutil.which('ffmpeg'))
dest=src.parents[1]/'runtime/audio/sfx_board/v4'
dest.mkdir(parents=True,exist_ok=True)
for f in dest.with_name('v3').iterdir():
 if f.suffix in ['.ogg','.mp3']:shutil.copyfile(f,dest/f.name)
sr=44100
rng=np.random.default_rng(618)
tau=2*np.pi
def rms(x):return np.sqrt(np.mean(x*x))
def decode(f):
 p=sp.run([ff,'-i',f,'-f','f32le','-'],capture_output=True,check=True)
 assert b'44100 Hz, mono' in p.stderr
 return np.frombuffer(p.stdout,'<f4')
target=np.median([rms(decode(dest/(n+'.ogg'))) for n in ['spawn','home','capture','bonus_turn','turn_start']])
print('reference RMS',20*np.log10(target))
def band(t,hz,bw):
 f=np.fft.rfftfreq(len(t),1/sr)
 x=np.fft.irfft(np.fft.rfft(rng.normal(size=len(t)))*np.exp(-.5*((f-hz)/bw)**2),n=len(t))
 return x/rms(x)
def phase(f):return np.cumsum(f)*tau/sr
def call(name,L,duration,pitches,rate,body,accent):
 t=np.arange(round(L*sr))/sr
 u=t/duration
 def ramp(x):return np.clip(x,0,1)
 def bell(x,w):return np.exp(-.5*((t-x)/w)**2)
 def curve(points):return np.interp(u,*zip(*points))
 # Nasal voiced call with a separately pitched high whistle and irregular throat pulses.
 trem=phase(rate*(1.17-.38*u+.064*band(t,5,2)))
 pulse=np.sin(trem+.3*np.sin(2*trem))
 depth=ramp((u-.21)*4)
 fluct=band(t,38,22)
 pitch=curve(pitches)*(1+(.014+.084*depth)*pulse+.007*fluct+.011*band(t,8,4))
 fund=(body+pitch*.105)*(1+.055*pulse+.016*fluct-.24*u)
 low=phase(fund)
 hi=phase(pitch)+.17*np.sin(low)+.024*band(t,650,300)
 mouth=curve([(0,.12),(.1,.9),(.4,1),(.82,.45),(1,0)])
 voice=0
 for j in range(1,17):
  freq=j*fund
  gain=(.18+.84*np.exp(-((freq-520-250*mouth)/260)**2)+.53*np.exp(-((freq-1330-240*mouth)/360)**2)+.26*np.exp(-((freq-2450)/490)**2))/j**.66
  voice+=gain*np.sin(j*low+.19*j)
 whistle=np.sin(hi)+.33*np.sin(2*hi+.38)+.12*np.sin(3*hi+.71)+.044*np.sin(4*hi)
 tail=ramp((u-.55)*2.1)
 env=ramp(t/.016)*ramp((duration-t)/(.16*duration))**1.3*(1-.31*u)
 env*=1-depth*.64*(.5-.5*np.sin(trem+.65))**1.3
 if name=='skill':env*=1-.83*bell(.235,.031)
 if name=='home':env*=1-.55*bell(.465,.045)
 breath=.65*band(t,790,330)+.35*band(t,2020,580)
 x=env*(voice*(.43+.77*tail)+whistle*accent*(.75-.62*tail)+breath*(.09+.08*tail))
 x+=.14*bell(.035,.023)*breath
 # Short fluttering nasal release, strongest at deployment.
 snort=phase(32-11*t/L+1.4*band(t,6,3))
 x+=(.46 if name=='spawn' else .115)*bell(duration+.017,.064 if name=='spawn' else .04)*(.6+.4*np.sin(snort))*(breath+.48*band(t,310,180))
 x=np.tanh(x*1.32)*ramp(t/.005)*ramp((L-t)/.029)
 x*=min(.615/max(abs(x)),np.clip(target,.11,.158)/rms(x))
 return x
calls=[
 ('spawn',.83,.65,[(0,380),(.12,742),(.27,921),(.44,790),(.7,533),(1,318)],9.1,159,.86),
 ('home',.98,.92,[(0,436),(.13,795),(.28,904),(.51,607),(.65,868),(.78,756),(1,402)],7.3,174,.76),
 ('capture',.64,.59,[(0,485),(.075,857),(.19,792),(.42,560),(.78,378),(1,250)],10.6,134,.73),
 ('level_up',1.26,1.19,[(0,314),(.18,589),(.38,868),(.49,983),(.58,937),(.8,655),(1,329)],6.65,145,.82),
 ('skill',.58,.54,[(0,332),(.12,698),(.34,539),(.44,440),(.57,839),(.78,583),(1,289)],12.8,163,.69)]
samples=[]
for spec in calls:
 name='neigh_'+spec[0];x=call(*spec)
 with wave.open(str(src/(name+'.wav')),'wb') as f:
  f.setparams((1,2,sr,0,'NONE','NONE'));f.writeframes((x*32767).astype('<i2').tobytes())
 for ext,codec in [('ogg','libvorbis'),('mp3','libmp3lame')]:
  f=dest/(name+'.'+ext)
  sp.run([ff,'-v','error','-y','-i',src/(name+'.wav'),'-c:a',codec,'-q:a','4',f],check=True)
  y=decode(f);pk=20*np.log10(max(abs(y)))
  print(f.name,round(len(y)/sr,3),round(pk,2),round(20*np.log10(rms(y)),2))
  assert pk<=-3 and abs(len(y)/sr-spec[1])<.015 and rms(y[:441])>.002
 samples.extend([x,np.zeros(11025)])
with wave.open(str(src/'preview.wav'),'wb') as f:
 f.setparams((1,2,sr,0,'NONE','NONE'));f.writeframes((np.concatenate(samples)*32767).astype('<i2').tobytes())

