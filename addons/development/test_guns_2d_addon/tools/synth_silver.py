"""Original short distorted guitar stings for the Silver skill."""
from pathlib import Path
import numpy as np
import soundfile as sf
import json
root=Path(__file__).resolve().parents[1]/'test_guns_rp/sounds'
folder=root/'cyber/silver'
folder.mkdir(parents=True,exist_ok=True)
manifest=root/'sound_definitions.json'
data=json.loads(manifest.read_bytes())
rate=44100
rng=np.random.default_rng(3516)
for key,duration,hz in [('ignite',.91,110),('chord',.31,146.83),('encore',1.62,82.41)]:
 t=np.arange(round(duration*rate))/rate
 dry=np.zeros_like(t)
 for n,interval in enumerate([1,1.4983,2,3]):
  s=np.maximum(0,t-.009*n)
  phase=2*np.pi*hz*interval*(s+.0014*(1-np.exp(-s*32))+.00038*np.sin(2*np.pi*4*s)*s)
  dry+=np.minimum(s*500,1)*np.exp(-s*2.5/duration)*sum(np.sin(k*phase)*np.exp(-s*k*2)/k for k in range(1,9))
 dry+=rng.normal(size=len(t))*.31*np.exp(-50*t)
 wave=np.tanh(dry*2.4)
 wave=np.convolve(wave,np.ones(8)/8,mode='same')
 wave-=np.convolve(wave,np.ones(520)/520,mode='same')
 for dt,amp in [(.043,.29),(.084,.17),(.15,.13)]:
  off=int(dt*rate)
  wave[off:]+=amp*wave[:-off].copy()
 wave*=np.minimum(t*160,1)*np.minimum((duration-t)*5/duration,1)
 sf.write(folder/(key+'.ogg'),.82*wave/np.max(abs(wave)),rate,format='OGG',subtype='VORBIS')
 data['sound_definitions']['test_gun.silver_'+key]={'category':'player','sounds':['sounds/cyber/silver/'+key]}
manifest.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
