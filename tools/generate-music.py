"""Neon Brawl: nine original deterministic synth loops. Offline authoring only.
Requires Python/numpy and ffmpeg; the game plays local Ogg files directly.
"""
from pathlib import Path
import math, subprocess, wave, tempfile
import numpy as np
ROOT=Path(__file__).resolve().parents[1]/'public/music'
ROOT.mkdir(parents=True,exist_ok=True)
SR=32000
# different root, bpm, chord progression, melodic scale and sound personality
WORLDS={
 'menu':(48,100,[0,3,-2,5],[0,7,10,12,15,12,7,3],.48),
 'neon':(45,126,[0,5,3,-2],[0,7,12,15,12,7,10,3],.80),
 'toxic':(43,113,[0,-2,3,-5],[0,3,6,7,10,6,3,7],.68),
 'crimson':(40,132,[0,1,-2,5],[0,7,12,13,7,10,3,1],.95),
 'rift':(42,120,[0,6,3,-3],[0,6,12,15,6,10,3,9],.85)
}
def render(name,boss=False):
 root,bpm,chords,motif,drive=WORLDS[name]
 if boss:bpm+=20;drive*=1.24
 beat=60/bpm; bars=8; n=round(SR*beat*4*bars);out=np.zeros((n,2))
 rng=np.random.default_rng(187+root+boss)
 def note(midi,start,duration,mode,vol,pan=0):
  num=max(1,int(duration*SR));t=np.arange(num)/SR;f=440*2**((midi-69)/12);ph=2*np.pi*f*t
  if mode=='bass': raw=.7*np.sin(ph)+.25*np.sin(ph*2)+.09*np.sin(ph*3);at=.008;rel=.05
  elif mode=='pad': raw=.6*np.sin(ph)+.22*np.sin(ph*1.003)+.13*np.sin(2*ph)+.06*np.sin(3*ph);at=.12;rel=.22
  elif mode=='lead':raw=.65*np.sin(ph)+.23*np.sin(2*ph)*np.exp(-5*t)+.13*np.sin(3*ph)*np.exp(-9*t);at=.009;rel=.10
  elif mode=='kick':raw=np.sin(2*np.pi*(44*t+4.4*(1-np.exp(-21*t))))*np.exp(-15*t);at=.002;rel=.045
  elif mode=='snare':raw=(rng.standard_normal(num)*.56+.38*np.sin(2*np.pi*175*t))*np.exp(-20*t);at=.002;rel=.035
  else:
   noise=rng.standard_normal(num);raw=np.diff(noise,prepend=0)*np.exp(-42*t)*.46;at=.001;rel=.018
  env=np.minimum(1,t/at)*np.minimum(1,(duration-t)/rel)
  sig=raw*env*vol
  ix=(round(start*SR)+np.arange(num))%n
  np.add.at(out[:,0],ix,sig*math.sqrt((1-pan)/2))
  np.add.at(out[:,1],ix,sig*math.sqrt((1+pan)/2))
 for bar in range(bars):
  r=root+chords[bar%4]; start=bar*4*beat
  for i,interval in enumerate([0,3,7,10]):
   note(r+12+interval,start,4.2*beat,'pad',.036 if boss else .055,(i-1.5)*.24)
  for step in range(8):
   t=start+step*.5*beat
   if name=='menu' and step%2:continue
   bass=r-12+(7 if step==5 else 12 if step==7 else 0)
   note(bass,t,.4*beat,'bass',.15*drive)
   if (step+bar)%3!=1 or boss:
    m=motif[(step+bar*2)%len(motif)]
    note(r+24+m,t,.34*beat,'lead',.055*drive,(-1)**step*.35)
    note(r+24+m,t+beat*.75,.31*beat,'lead',.012*drive,(-1)**(step+1)*.52)
  for step in range(16):
   t=start+step*.25*beat
   if step%4==0 or (boss and step in [6,14]):note(0,t,.3,'kick',.20*drive)
   if step in [4,12]:note(0,t,.17,'snare',.10*drive)
   if name!='menu' and (step%2==0 or boss):note(0,t,.085,'hat',.040*drive*(1 if step%4==2 else .65),.23)
 # gentle circular smoothing + peak limit, preserving loop continuity
 out=np.tanh(out*1.4);out*=min(1,.82/(np.abs(out).max()+1e-8))
 target=ROOT/(name+('-boss' if boss else '')+'.ogg')
 with tempfile.NamedTemporaryFile(suffix='.wav') as f:
  with wave.open(f.name,'wb') as w:w.setparams((2,2,SR,0,'NONE','not compressed'));w.writeframes((out*32767).astype('<i2').tobytes())
  subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',f.name,'-c:a','libvorbis','-q:a','3',str(target)],check=True)
 print(target.name,round(n/SR,1),'sec',target.stat().st_size)
for name in WORLDS:
 render(name)
 if name!='menu':render(name,True)
