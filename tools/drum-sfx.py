#!/usr/bin/env python3
"""Renders the Drum Kit and 3D Printer completion sounds (assets/completion-sfx/drums.mp3, printer.mp3).

Everything is synthesised here (no samples), on the same beats as the animations: the hit list below
must match `drumSolo` and `printTiming` in src/completion-sfx.js. Needs ffmpeg for the mp3 step.
Run from the project folder:  python3 tools/drum-sfx.py
"""
import math, random, struct, subprocess, tempfile, wave, os

RATE = 24000
random.seed(7)

DRUM_SOLO = [
    (.30, 'snare'), (.40, 'snare'), (.50, 'snare'),
    (.62, 'tomA'), (.74, 'tomB'), (.86, 'floor'), (.86, 'kick'),
    (1.00, 'snare'), (1.12, 'kick'), (1.24, 'tomA'), (1.32, 'tomB'),
    (1.40, 'tomA'), (1.48, 'floor'), (1.56, 'snare'), (1.64, 'floor'),
    (1.80, 'crash'), (1.80, 'ride'), (1.80, 'kick'),
]
PRINT = dict(start=.4, layers=12, layer=.2333, done=3.2)


def track(seconds):
    return [0.0] * int(seconds * RATE)


def add(buf, at, samples, gain=1.0):
    i0 = int(at * RATE)
    for i, s in enumerate(samples):
        if i0 + i < len(buf):
            buf[i0 + i] += s * gain


def env(t, decay, attack=.002):
    return min(1.0, t / attack) * math.exp(-t / decay)


def sweep_tone(f0, f1, decay, length, noise=0.0, noise_decay=.02):
    out, phase = [], 0.0
    for i in range(int(length * RATE)):
        t = i / RATE
        f = f1 + (f0 - f1) * math.exp(-t / .06)
        phase += 2 * math.pi * f / RATE
        s = math.sin(phase) * env(t, decay)
        if noise:
            s += (random.random() * 2 - 1) * noise * env(t, noise_decay)
        out.append(s)
    return out


def noise_hit(decay, length, bright=0.8, tones=()):
    out, prev = [], 0.0
    for i in range(int(length * RATE)):
        t = i / RATE
        n = random.random() * 2 - 1
        hp = n - prev * bright          # simple high-pass: cymbals sizzle, snares rattle
        prev = n
        s = hp * .5
        for f, a in tones:
            s += math.sin(2 * math.pi * f * t) * a
        out.append(s * env(t, decay, .001))
    return out


DRUMS = {
    'kick': lambda: sweep_tone(130, 46, .2, .5, noise=.35, noise_decay=.006),
    'snare': lambda: [a + b for a, b in zip(noise_hit(.09, .3, .55), sweep_tone(230, 185, .05, .3))],
    'tomA': lambda: sweep_tone(260, 205, .17, .45, noise=.2),
    'tomB': lambda: sweep_tone(200, 158, .2, .5, noise=.2),
    'floor': lambda: sweep_tone(140, 104, .28, .7, noise=.22),
    'crash': lambda: noise_hit(.75, 1.4, .95, tones=((3170, .05), (4410, .04), (5630, .03))),
    'ride': lambda: noise_hit(.5, 1.0, .9, tones=((2650, .07), (3910, .05))),
}
GAIN = {'kick': 1.0, 'snare': .75, 'tomA': .7, 'tomB': .7, 'floor': .75, 'crash': .5, 'ride': .35}


def drums():
    buf = track(3.2)
    cache = {}
    for at, drum in DRUM_SOLO:
        cache.setdefault(drum, DRUMS[drum]())
        add(buf, at, cache[drum], GAIN[drum])
    return buf


def printer():
    buf = track(4.2)
    # the head whirs down to the bed
    whirr = []
    for i in range(int(.34 * RATE)):
        t = i / RATE
        f = 520 - 240 * t / .34
        whirr.append((1 if math.sin(2 * math.pi * f * t) > 0 else -1) * .18 * min(1, t / .03) * min(1, (.34 - t) / .05))
    add(buf, .02, whirr)
    # one little stepper chirp per layer, walking up a scale as the duck grows
    scale = [392, 440, 494, 523, 587, 659]
    for k in range(PRINT['layers']):
        at = PRINT['start'] + k * PRINT['layer']
        f = scale[k % len(scale)] * (1 if k < 6 else 1.5)
        chirp = []
        for i in range(int(.17 * RATE)):
            t = i / RATE
            wobble = 1 + .04 * math.sin(2 * math.pi * 38 * t)
            sq = 1 if math.sin(2 * math.pi * f * wobble * t) > 0 else -1
            chirp.append(sq * .16 * min(1, t / .01) * math.exp(-t / .09))
        add(buf, at, chirp)
    # ding-ding: the duck is ready
    for at, f in ((PRINT['done'] + .15, 1318.5), (PRINT['done'] + .3, 1975.5)):
        bell = [math.sin(2 * math.pi * f * i / RATE) * env(i / RATE, .32) * .5
                + math.sin(2 * math.pi * f * 2.76 * i / RATE) * env(i / RATE, .08) * .12 for i in range(int(.8 * RATE))]
        add(buf, at, bell)
    return buf


def write_mp3(buf, name):
    peak = max(abs(s) for s in buf) or 1
    out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'completion-sfx', name + '.mp3')
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tmp:
        path = tmp.name
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        w.writeframes(b''.join(struct.pack('<h', int(s / peak * .9 * 32767)) for s in buf))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', path, '-ac', '1', '-ar', str(RATE), '-b:a', '48k', out], check=True)
    os.unlink(path)
    print('wrote', os.path.normpath(out))


write_mp3(drums(), 'drums')
write_mp3(printer(), 'printer')
