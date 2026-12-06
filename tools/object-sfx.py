#!/usr/bin/env python3
"""Renders the completion sounds for the Retro Handheld, Waffle Maker, Electric Kettle, Garden Sprinkler,
Butterfly House and Miniature Greenhouse (assets/completion-sfx/handheld.mp3, waffle.mp3, kettle.mp3,
sprinkler.mp3, butterflies.mp3, greenhouse.mp3) and the Pinball Machine (pinball.mp3).

Everything is synthesised here (no samples), on the same beats as the animations: the timings below
must match `handheldTiming`, `waffleTiming`, `kettleTiming`, `sprinklerTiming`, `butterflyTiming` and
`greenhouseTiming` and `pinballTiming` in src/completion-sfx.js. Each clip must
stay shorter than its object's time in `functionByObject` (src/progression.js), or it is skipped.
Needs ffmpeg for the mp3 step. Run from the project folder:  python3 tools/object-sfx.py
"""
import math, random, struct, subprocess, tempfile, wave, os

RATE = 24000
random.seed(11)

HANDHELD = dict(boot=.45, jumps=(1.3, 2.1, 2.8), coin=2.3, win=3.6)
WAFFLE = dict(close=(.2, .62), ding=2.45, open=(2.65, 3.2))
KETTLE = dict(on=.3, off=3.1)
SPRINKLER = dict(start=.25, spray=(.6, 3.3), stop=3.7)
BUTTERFLY = dict(emerge=(.35, .65, .95), home=(3.2, 3.4, 3.6))
PINBALL = dict(pull=(.2, .58), launch=.6, hits=(1.35, 1.6, 1.85, 3.0, 3.25, 4.2), flips=(2.5, 3.8), jackpot=4.2)
GREENHOUSE = dict(open=(.25, .8), grow=(.75, 1.9), bloom=(1.75, 2.05, 2.35), close=(3.7, 4.2))


def track(seconds):
    return [0.0] * int(seconds * RATE)


def add(buf, at, samples, gain=1.0):
    i0 = int(at * RATE)
    for i, s in enumerate(samples):
        if 0 <= i0 + i < len(buf):
            buf[i0 + i] += s * gain


def env(t, decay, attack=.002):
    return min(1.0, t / attack) * math.exp(-t / decay)


def square(f0, f1, length, gain=.2, duty=.5, decay=None):
    """A chiptune blip: a square wave gliding from f0 to f1, held then clipped short."""
    out, phase = [], 0.0
    n = int(length * RATE)
    for i in range(n):
        t = i / RATE
        f = f0 + (f1 - f0) * t / length
        phase = (phase + f / RATE) % 1.0
        s = 1 if phase < duty else -1
        a = min(1, t / .004) * min(1, (length - t) / .012)
        if decay:
            a *= math.exp(-t / decay)
        out.append(s * gain * a)
    return out


def bell(f, length=.9, decay=.32, gain=.5):
    return [math.sin(2 * math.pi * f * i / RATE) * env(i / RATE, decay) * gain
            + math.sin(2 * math.pi * f * 2.76 * i / RATE) * env(i / RATE, decay / 4) * gain * .22 for i in range(int(length * RATE))]


def thud(f0=150, f1=60, length=.3, gain=.8):
    out, phase = [], 0.0
    for i in range(int(length * RATE)):
        t = i / RATE
        f = f1 + (f0 - f1) * math.exp(-t / .03)
        phase += 2 * math.pi * f / RATE
        out.append((math.sin(phase) + (random.random() * 2 - 1) * .3 * math.exp(-t / .01)) * env(t, .07) * gain)
    return out


def click(gain=.5, f=2400):
    return [((random.random() * 2 - 1) * .6 + math.sin(2 * math.pi * f * i / RATE)) * env(i / RATE, .006, .0005) * gain
            for i in range(int(.05 * RATE))]


def noise(length, shape, smooth=.8, gain=.3):
    """Filtered noise: `smooth` near 1 is a low rumble, near 0 a bright hiss. shape(t) sets the level."""
    out, lp = [], 0.0
    for i in range(int(length * RATE)):
        lp = lp * smooth + (random.random() * 2 - 1) * (1 - smooth)
        out.append(lp * shape(i / RATE) * gain)
    return out


def handheld():
    buf = track(4.1)
    # power on: a little two-note boot chime
    add(buf, HANDHELD['boot'], square(988, 988, .07, .16, .25))
    add(buf, HANDHELD['boot'] + .08, square(1976, 1976, .34, .16, .25, decay=.16))
    # a jumpy bass line under the run
    bass = [131, 131, 196, 131, 175, 175, 196, 220]
    for k in range(int((HANDHELD['win'] - 1.0) / .2)):
        add(buf, 1.0 + k * .2, square(bass[k % len(bass)], bass[k % len(bass)], .11, .07, .5, decay=.08))
    for j in HANDHELD['jumps']:
        add(buf, j, square(330, 880, .15, .15, .25))
    # the coin: ba-ding
    add(buf, HANDHELD['coin'], square(988, 988, .06, .14, .25))
    add(buf, HANDHELD['coin'] + .06, square(1319, 1319, .3, .14, .25, decay=.12))
    # level clear!
    for k, f in enumerate((523, 659, 784, 1047)):
        add(buf, HANDHELD['win'] + k * .09, square(f, f, .1 if k < 3 else .35, .15, .5, decay=None if k < 3 else .18))
    return buf


def waffle():
    buf = track(3.8)
    close, opened = WAFFLE['close'], WAFFLE['open']
    add(buf, close[1], thud(), .8)
    # the sizzle: bright hiss swelling in, then easing off before the ding
    start, end = close[1] + .02, opened[0]
    add(buf, start, noise(end - start, lambda t: min(1, t / .35) * min(1, (end - start - t) / .4) * (.75 + .25 * math.sin(t * 23)), .15, .2))
    add(buf, WAFFLE['ding'], bell(1568, .9, .35, .55))
    add(buf, opened[0] + .05, click(.25, 900))
    # ta-da: the waffle
    for k, f in enumerate((1047, 1319)):
        add(buf, opened[1] + .02 + k * .1, bell(f, .45, .14, .28))
    return buf


def kettle():
    buf = track(3.4)
    on, off = KETTLE['on'], KETTLE['off']
    add(buf, on, click(.6))
    # the rumble rises as it heats, with bubbles popping faster near the boil
    span = off - on
    add(buf, on + .05, noise(span - .05, lambda t: min(1, (t / (span - .3))) ** 1.6 * min(1, (span - .05 - t) / .08), .97, 1.4))
    t = on + .5
    while t < off - .05:
        heat = (t - on) / span
        f = 380 + random.random() * 420
        pop = [math.sin(2 * math.pi * (f + 900 * i / RATE / .05) * i / RATE) * env(i / RATE, .02) * .12 for i in range(int(.06 * RATE))]
        add(buf, t, pop, .4 + .8 * heat)
        t += .26 - .2 * heat + random.random() * .05
    add(buf, off, click(.7, 1800))
    add(buf, off + .12, bell(2093, .5, .18, .18))
    return buf


def sprinkler():
    buf = track(4.0)
    a, b = SPRINKLER['spray']
    add(buf, SPRINKLER['start'], click(.35, 1200))
    # the spray: a bright hiss that swirls as the arms come round (about once every 0.9 s)
    add(buf, a, noise(b - a + .3, lambda t: min(1, t / .25) * min(1, (b - a + .3 - t) / .4) * (.7 + .3 * math.sin(t * 7)), .35, .5))
    # pattering drops on the grass
    t = a + .3
    while t < b + .2:
        f = 1400 + random.random() * 1600
        add(buf, t, [math.sin(2 * math.pi * f * i / RATE) * env(i / RATE, .008) * .08 for i in range(int(.03 * RATE))])
        t += .05 + random.random() * .07
    # a soft shimmer as the rainbow shows
    for k, f in enumerate((1319, 1568, 1976)):
        add(buf, a + .7 + k * .12, bell(f, .6, .3, .1))
    return buf


def flutter(length, gain=.2):
    """Wingbeats: short soft noise flicks at about 24 a second."""
    out = [0.0] * int(length * RATE)
    t = 0.0
    while t < length - .03:
        add(out, t, noise(.025, lambda u: math.sin(math.pi * u / .025), .55, gain))
        t += 1 / 24 * (.9 + .2 * random.random())
    return out


def butterflies():
    buf = track(4.2)
    for k, at in enumerate(BUTTERFLY['emerge']):
        # each one pops out with a little sparkle, then flutters
        add(buf, at, bell((1568, 1760, 2093)[k], .5, .2, .18))
        add(buf, at, flutter(.9, .12))
    # a gentle twinkling tune while they circle
    for k, f in enumerate((1047, 1319, 1568, 1319, 1175, 1568, 2093)):
        add(buf, 1.3 + k * .26, bell(f, .6, .28, .14))
    for at in BUTTERFLY['home']:
        add(buf, at, flutter(.6, .1))
    add(buf, BUTTERFLY['home'][-1] + .6, bell(2637, .5, .2, .12))
    return buf


def creak(length, f0, f1, gain=.25):
    """A soft wooden creak: a gliding, slightly rough low tone."""
    out, phase = [], 0.0
    n = int(length * RATE)
    for i in range(n):
        t = i / RATE
        f = f0 + (f1 - f0) * t / length + 6 * math.sin(t * 90)
        phase += 2 * math.pi * f / RATE
        s = math.sin(phase) + .4 * math.sin(phase * 2.01) + (random.random() * 2 - 1) * .15
        out.append(s * min(1, t / .03) * min(1, (length - t) / .08) * gain)
    return out


def greenhouse():
    buf = track(4.4)
    o0, o1 = GREENHOUSE['open']
    add(buf, o0, creak(o1 - o0, 320, 420, .18))
    # the plants shoot up: a rising whoosh with a little rising run of notes
    g0, g1 = GREENHOUSE['grow']
    add(buf, g0, noise(g1 - g0, lambda t: math.sin(math.pi * t / (g1 - g0)) ** 2, .6, .2))
    for k, f in enumerate((523, 587, 659, 784, 880)):
        add(buf, g0 + k * (g1 - g0) / 5, bell(f, .4, .15, .12))
    # pop, pop, pop: each flower opening
    for k, at in enumerate(GREENHOUSE['bloom']):
        add(buf, at + .15, [math.sin(2 * math.pi * (500 + 1500 * i / RATE / .04) * i / RATE) * env(i / RATE, .03) * .3 for i in range(int(.08 * RATE))])
        add(buf, at + .18, bell((1047, 1319, 1568)[k], .7, .3, .2))
    c0, c1 = GREENHOUSE['close']
    add(buf, c0, creak(c1 - c0 - .1, 420, 300, .12))
    add(buf, c1 - .08, thud(180, 90, .2, .3))
    return buf


def pinball():
    buf = track(5.0)
    p0, p1 = PINBALL['pull']
    # the spring winds back, then the plunger lets go with a thwack
    add(buf, p0, noise(p1 - p0, lambda t: t / (p1 - p0), .5, .15))
    add(buf, PINBALL['launch'], thud(260, 120, .18, .5))
    add(buf, PINBALL['launch'], click(.4, 1500))
    # the ball rolling: a low rumble for as long as it's in play
    add(buf, PINBALL['launch'], noise(PINBALL['jackpot'] + .5 - PINBALL['launch'], lambda t: .5 + .2 * math.sin(t * 9), .96, .5))
    # bumpers: a bright electric "bong", each a little higher
    for k, at in enumerate(PINBALL['hits']):
        f = (660, 784, 880, 784, 660, 988)[k]
        add(buf, at, square(f, f * .75, .14, .12, .5, decay=.07))
        add(buf, at, bell(f * 2, .3, .08, .12))
    for at in PINBALL['flips']:
        add(buf, at - .04, click(.55, 900))
        add(buf, at - .02, thud(320, 160, .1, .25))
    # jackpot!
    for k, f in enumerate((784, 988, 1175, 1568, 1976)):
        add(buf, PINBALL['jackpot'] + .1 + k * .08, square(f, f, .09 if k < 4 else .3, .11, .25, decay=None if k < 4 else .15))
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


write_mp3(handheld(), 'handheld')
write_mp3(waffle(), 'waffle')
write_mp3(kettle(), 'kettle')
write_mp3(sprinkler(), 'sprinkler')
write_mp3(butterflies(), 'butterflies')
write_mp3(greenhouse(), 'greenhouse')
write_mp3(pinball(), 'pinball')
