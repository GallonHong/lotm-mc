"""Short original mono sound layers for the Bedrock Overwatch charge."""
from pathlib import Path
import numpy as np
import soundfile as sf
import json

root = Path(__file__).resolve().parents[1] / 'test_guns_rp/sounds'
folder = root / 'cyber/charge'
folder.mkdir(parents=True, exist_ok=True)
manifest = root / 'sound_definitions.json'
data = json.loads(manifest.read_bytes())
sr = 44100
rng = np.random.default_rng(3516)
tau = 2*np.pi

def clock(seconds):
    return np.arange(round(seconds*sr))/sr

def osc(hz):
    return np.sin(tau*np.cumsum(hz)/sr)

def write(name, wave, peak):
    ramp = np.minimum(1, np.arange(len(wave))/(sr*.006))
    wave = wave * ramp * ramp[::-1]
    wave = wave / np.max(np.abs(wave)) * peak
    sf.write(folder/(name+'.ogg'),wave,sr,format='OGG',subtype='VORBIS')
    data['sound_definitions']['test_gun.cyber_charge_'+name] = {
        'category':'player', 'sounds':['sounds/cyber/charge/'+name]}

t = clock(1.5)
x = t/1.5
freq = 95 + 110*x + 124*x**2
rise = (.22+.78*x**.85)*(.8+.2*osc(4+10*x))
tone = (.5*osc(freq)+.28*osc(freq*2.006)+.12*osc(freq*3)+.1*osc(freq*4.99))
whirr = np.convolve(rng.normal(size=len(t)),np.ones(12)/12,mode='same')
write('rise',(tone+.14*whirr)*rise*np.minimum(1,(1.5-t)*18),.52)

t = clock(.38)
ping = sum(np.sin(tau*f*t)*np.exp(-t*k) for f,k in [(659,10),(988,14),(1977,26)])
write('ready',ping,.43)

t = clock(1.06)
body = osc(49+130*np.exp(-t*32))*np.exp(-t*6)
tail = np.convolve(rng.normal(size=len(t)),np.ones(26)/26,mode='same')
crackle = rng.normal(size=len(t))*np.exp(-t*75)*.23
sweep = osc(101+930*np.exp(-t*24))*np.exp(-t*10)*.34
release = body*.86 + crackle + sweep + tail*np.exp(-t*4)
for delay,gain in [(.117,.26),(.19,.14),(.321,.09)]:
    offset=round(delay*sr)
    release[offset:] += gain*release[:-offset].copy()
write('release',np.tanh(1.45*release)*np.minimum(1,(1.06-t)*9),.86)
manifest.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
