"""Build the eight-second judgement soundscape from original synthesis and a local TTS whisper."""
from pathlib import Path
import json,sys
import numpy as np
import soundfile as sf
from scipy import signal
R=48000
rng=np.random.default_rng(13901)
track=np.zeros(8*R)
def add(at,sound):
    i=round(at*R)
    track[i:i+len(sound)]+=sound[:len(track)-i]
def tone(at,f,gain,tail,slide=0):
    t=np.arange(round(R*tail*6))/R
    add(at,gain*np.sin(2*np.pi*(f*t+slide*(1-np.exp(-t/.06))))*np.exp(-t/tail)*(1-np.exp(-t*970)))
def breath(at,dur,low,high,gain):
    n=round(R*dur)
    x=signal.sosfilt(signal.butter(2,[low,high],fs=R,btype='bandpass',output='sos'),rng.standard_normal(n))
    add(at,x/np.std(x)*gain*np.sin(np.linspace(0,np.pi,n))**1.8)
def pulse(at):
    for delta,g in [(0,.44),(.105,.24)]:
        tone(at+delta,56,g,.115,2.65)
        tone(at+delta,118,g*.42,.052,2.13)
def bell(at,f,g):
    for ratio,vol,tail in [(1,1,1.13),(2.016,.61,.86),(2.39,.45,.66),(3.08,.34,.46),(4.83,.15,.41),(5.6,.10,.28)]:
        tone(at,f*ratio,g*vol,tail)
        tone(at+.008,f*ratio+2.3,g*vol*.47,tail*.92)
def lock(at,level):
    tone(at,139,.35*level,.083,5)
    tone(at,808,.11*level,.059)
    breath(at,.042,680,8600,.22*level)
for t in [.18,.76,1.26,1.69,2.61]:pulse(t)
breath(.1,1.25,120,530,.041)
for j in range(12):tone(.505+.088*j,270*2**(j/12),.051,.078)
breath(1.45,2.4,105,1200,.052)
for _ in range(62):tone(rng.uniform(1.6,3.81),rng.uniform(640,4800),.043,.013,-4)
lock(1.92,.61)
lock(2.95,.82)
bell(3.09,184,.185)
for j in range(7):lock(3.21+.11*j-.005*j*j,.36+j*.046)
breath(3.58,.51,320,5500,.126)
bell(3.945,374,.185)
tone(3.962,68,.42,.2,3.4)
# Break the bell tail before the eye opens.
track[round(4.15*R):round(4.31*R)]*=np.linspace(1,0,round(4.31*R)-round(4.15*R))
track[round(4.31*R):]=0
pulse(4.51)
lock(4.773,1)
breath(4.61,.61,110,1800,.086)
for k in range(46):
    at=5.22+rng.exponential(.086)
    tone(at,rng.uniform(1550,8900),rng.uniform(.024,.076),rng.uniform(.037,.23),.14)
breath(5.21,.13,2200,11600,.134)
tone(5.244,44,.61,.48,5.55)
breath(5.32,1.38,55,620,.09)
for i in [5.42,5.74,6.52,6.74]:breath(i,.38,330,2200,.051)
speech,sr=sf.read(sys.argv[1],always_2d=True)
speech=speech.mean(axis=1)
edges=np.nonzero(abs(speech)>.008)[0]
speech=speech[max(0,edges[0]-450):edges[-1]+900]
speech=signal.resample_poly(speech,R,sr)
speech/=np.max(abs(speech))
for pitch,delay,gain in [(.75,.018,.41),(.61,.059,.21),(.83,.14,.16),(.75,.268,.093)]:
    s=np.interp(np.arange(0,len(speech)-1,pitch),np.arange(len(speech)),speech)
    air=signal.sosfilt(signal.butter(2,[1000,6000],fs=R,btype='bandpass',output='sos'),rng.standard_normal(len(s)))
    envelope=signal.sosfilt(signal.butter(2,53,fs=R,output='sos'),abs(s))
    add(5.54+delay,gain*(s+.82*air*envelope))
breath(6.56,.5,180,1600,.071)
for at,g in [(6.954,.46),(7.038,.67),(7.099,1.25),(7.53,.53)]:lock(at,g)
tone(7.086,59,.56,.18,3.6)
tone(7.17,1233,.074,.23)
pulse(7.61)
track*=np.minimum(1,np.arange(len(track))[::-1]/(.078*R))
out=Path(__file__).resolve().parents[1]/'test_guns_rp/sounds'
sf.write(out/'guns/dbss_judgement.ogg',.85*np.tanh(1.68*track),R,subtype='VORBIS')
defs=out/'sound_definitions.json'
data=json.loads(defs.read_bytes())
data['sound_definitions']['test_gun.dbss_judgement']=dict(category='player',sounds=['sounds/guns/dbss_judgement'])
defs.write_bytes((json.dumps(data,ensure_ascii=False,indent=2)+'\n').encode())
