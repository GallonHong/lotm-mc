"""Offline sound design for the DBSS. Bake the layers to one mono event."""
from pathlib import Path
import io
import numpy as np
import soundfile as sf
from scipy import signal

SOUNDS = Path(__file__).resolve().parents[1] / 'test_guns_rp' / 'sounds'
RATE = 48000
T = np.arange(round(RATE * 1.18)) / RATE


def layer(source, delay_ms, speed, band, envelope):
    raw, rate = sf.read(SOUNDS / (source + '.ogg'), always_2d=True)
    raw = raw.mean(axis=1)
    # Align to the first transient, including on tracks with a quiet lead-in.
    start = max(0, np.argmax(abs(raw) > .07 * abs(raw).max()) - round(.0004 * rate))
    time = T - delay_ms / 1000
    x = np.interp(time * rate * speed, np.arange(len(raw) - start), raw[start:], left=0, right=0)
    x = signal.sosfilt(signal.butter(2, band, 'bandpass', fs=RATE, output='sos'), x)
    x /= np.sqrt(np.mean(x[(time>=0) & (time<.105)]**2))
    return x * np.interp(time * 1000, *zip(*envelope), left=0, right=0)


def mix():
    # Stagger the leading edges, not the whole report. Leave space between
    # shots for the second transient and the start of the offering sound.
    snap = layer('guns/dbss_shoot', 0, 1.04, [1500, 13200],
                 [(0,.53),(14,.43),(49,.12),(112,0)])
    body = layer('tg3d_native/vep/m1014_shoot', 1.8, .92, [140, 4200],
                 [(0,.53),(21,.66),(61,.47),(113,.28),(191,.09),(315,0)])
    weight = layer('tg3d_native/vep/gm6lynx_shoot', 5.3, .84, [43, 350],
                   [(0,.37),(22,.68),(66,.54),(122,.22),(212,.05),(300,0)])
    ring = layer('cyber/3516/3516_shoot', 10.7, 1.07, [660, 8100],
                 [(0,.09),(45,.28),(87,.24),(150,.12),(240,.034),(345,0)])
    room = layer('guns/m870_shoot', 26, .88, [130, 2400],
                 [(0,0),(88,.12),(180,.088),(307,.053),(510,.031),(850,.008),(1140,0)])
    # A short descending attack remains audible on small speakers via its
    # second harmonic. Roll off the subsonic end before the soft limiter.
    phase = 2*np.pi*(61*T + 2.3*(1-np.exp(-T/.024)))
    kick = (.46*np.sin(phase)+.17*np.sin(phase*2))*np.exp(-T/.083)*(1-np.exp(-T/.003))
    x = signal.sosfilt(signal.butter(2, 38, 'highpass', fs=RATE, output='sos'),
                       snap + body + weight + ring + room + kick)
    return np.tanh(1.75*x) * np.interp(T,[0,.055,.132,.255,.32,1.18],[1,1,.88,.61,.52,.52])


def encode(x):
    stream = io.BytesIO()
    sf.write(stream, x, RATE, format='OGG', subtype='VORBIS', compression_level=.15)
    return stream.getvalue()


def peak(x):
    # Current DBSS interval is seven ticks. Check both randomized pitches
    # after decode, including inter-sample peaks and the game's 1.3 gain.
    delay = round(.35 * RATE * 4)
    samples = [signal.resample_poly(x,400,p) for p in range(95,106)]
    return max(np.max(abs(a[delay:]+b[:len(a)-delay])) for a in samples for b in samples)*1.3


if __name__ == '__main__':
    x = mix()
    gain = .63
    for _ in range(6):
        data = encode(gain*x)
        decoded, rate = sf.read(io.BytesIO(data))
        assert rate == RATE and decoded.ndim == 1
        p = max(peak(decoded), 1.3*np.max(abs(signal.resample_poly(decoded,4,1))))
        if .92 < p < .988:
            break
        gain *= .958/p
    assert p < .99, p
    print('decoded peak, two shots at game gain:',round(p,4))
    (SOUNDS / 'guns/dbss_long_shoot.ogg').write_bytes(data)
