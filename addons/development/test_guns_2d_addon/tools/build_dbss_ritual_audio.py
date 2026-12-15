"""Author the two DBSS ritual cues, timed to the normalized offer animation."""
from pathlib import Path
import json
import numpy as np
import soundfile as sf
root=Path(__file__).resolve().parents[1]/'test_guns_rp/sounds'
defs=root/'sound_definitions.json'
catalog=json.loads(defs.read_bytes())
rng=np.random.default_rng(1104)
for prey in (True,False):
    tag='dbss_prey' if prey else 'dbss_vow'
    duration=1.15 if prey else 1.85
    src,rate=sf.read(root/'guns/dbss_reload_empty.ogg',always_2d=True)
    dry=src.mean(axis=1)
    t=np.arange(round(rate*duration))/rate
    y=np.zeros_like(t)
    def strike(at,hz,vol,decay,slide=0):
        d=np.maximum(0,t-at*duration)
        y[:]+=vol*np.sin(2*np.pi*(hz*d+.5*slide*d*d))*np.exp(-d/decay)*(1-np.exp(-d*750))
    def clack(at,start,length,vol):
        part=dry[round(rate*start):round(rate*(start+length))]
        i=round(at*duration*rate)
        y[i:i+len(part)]+=part*np.sin(np.linspace(0,np.pi,len(part)))**.5*vol/(np.max(np.abs(part))+.001)
    clack(.08,.23,.16,.32)
    clack(.716,1.76,.23,.54)
    # Air intake accelerates towards the moment of closure.
    wind=np.convolve(rng.normal(size=len(t)),np.ones(26)/26,mode='same')
    y+=wind*.51*np.exp(-((t/duration-.48)/.2)**2)
    if prey:
        for t0,hz in [(.22,523),(.42,783),(.6,1046)]:
            for ratio,vol in [(1,.088),(2.013,.049),(2.71,.015)]:
                strike(t0,hz*ratio,vol,.18)
        strike(.77,128,.26,.087,-218)
    else:
        for q in [.14,.25,.48,.59]:
            strike(q,85,.38,.072,-192)
            strike(q,169,.107,.045,-202)
        for hz in (103,109,156):
            strike(.32,hz,.058,.42,53)
    y*=np.clip((duration-t)/.053,0,1)
    sf.write(root/f'guns/{tag}.ogg',y*.78/max(.5,max(abs(y))),rate,subtype='VORBIS')
    catalog['sound_definitions']['test_gun.'+tag]=dict(category='player',sounds=['sounds/guns/'+tag])
defs.write_bytes((json.dumps(catalog,ensure_ascii=False,indent=2)+'\n').encode())
