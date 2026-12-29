import numpy as np,wave,glob
for f in glob.glob('*match.wav'):
 w=wave.open(f);x=np.frombuffer(w.readframes(w.getnframes()),'<i2').astype(float).reshape(-1,2).mean(1)
 spec=abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(x,1440)[::240]*np.hanning(1440)))[:,:240]
 a=np.maximum(np.diff(np.log(1+spec/3000),axis=0),0).mean(1);a-=a.mean()
 b=np.fft.irfft(abs(np.fft.rfft(a,65536))**2);b/=b[0]
 def peaks(l,h):
  p=[i for i in range(l,h) if b[i]>max(b[i-1],b[i+1])]
  return [(i,round(12000/i,2),round(b[i],3)) for i in sorted(p,key=lambda i:-b[i])[:7]]
 print(f,peaks(66,180),peaks(18000,20700))
 print(np.round(np.std(x.reshape(-1,48000),axis=1)[::4]))

