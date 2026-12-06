import { audio } from './audio.js?v=object-celebration';

export const lampSwitchTimes = [0.25, 0.85, 1.4];

// The Drum Kit's solo: [seconds, drum, stick (L = player's left, R = right; none for the pedal kick)].
// The drum stick animation follows this list and drums.mp3 was rendered from it (tools/drum-sfx.py),
// so every hit you see lands on a hit you hear.
export const drumSolo = [
  [.30, 'snare', 'L'], [.40, 'snare', 'R'], [.50, 'snare', 'L'],
  [.62, 'tomA', 'L'], [.74, 'tomB', 'R'], [.86, 'floor', 'R'], [.86, 'kick'],
  [1.00, 'snare', 'L'], [1.12, 'kick'], [1.24, 'tomA', 'L'], [1.32, 'tomB', 'R'],
  [1.40, 'tomA', 'L'], [1.48, 'floor', 'R'], [1.56, 'snare', 'L'], [1.64, 'floor', 'R'],
  [1.80, 'crash', 'L'], [1.80, 'ride', 'R'], [1.80, 'kick'],
];
// The 3D Printer: the head lowers, prints `layers` layers one after another, then the duck is done.
// printer.mp3 follows the same beats (tools/drum-sfx.py).
export const printTiming = { start: .4, layers: 12, layer: .2333, done: 3.2 };
// The Retro Handheld boots, then its little hero jumps two blocks and grabs a coin between them.
// The Waffle Maker shuts, cooks, dings and opens. The Electric Kettle clicks on, boils and clicks off.
// handheld.mp3, waffle.mp3 and kettle.mp3 follow these beats (tools/object-sfx.py).
export const handheldTiming = { boot: .45, jumps: [1.3, 2.1, 2.8], coin: 2.3, win: 3.6, period: 4.8 };
export const waffleTiming = { close: [.2, .62], ding: 2.45, open: [2.65, 3.2], period: 4.8 };
export const kettleTiming = { on: .3, off: 3.1, period: 4.2 };
// Little Garden: the Sprinkler spins up and sprays (a rainbow shows in the mist), the Butterfly House lets
// out three butterflies that circle it and fly home, and the Greenhouse opens, grows and blooms.
// sprinkler.mp3, butterflies.mp3 and greenhouse.mp3 follow these beats (tools/object-sfx.py).
// The Pinball Machine: the plunger is pulled and let go, the ball bounces round the bumpers (`hits`, by bumper),
// each flipper hits it once, and the last bumper hit sets off the jackpot. pinball.mp3 follows these beats.
export const pinballTiming = { pull: [.2, .58], launch: .6, hits: [[1.35, 0], [1.6, 1], [1.85, 2], [3.0, 1], [3.25, 0], [4.2, 2]],
  flips: [[2.5, 0], [3.8, 1]], jackpot: 4.2, gone: 4.75, period: 5.4 };
export const sprinklerTiming = { start: .25, spray: [.6, 3.3], stop: 3.7, period: 4.4 };
export const butterflyTiming = { emerge: [.35, .65, .95], home: [3.2, 3.4, 3.6], period: 4.6 };
export const greenhouseTiming = { open: [.25, .8], grow: [.75, 1.9], bloom: [1.75, 2.05, 2.35], close: [3.7, 4.2], period: 4.8 };

// Cues use seconds from the start of the matching animation in alive.js.
// Entries are [time, clip, gain, playback rate?, repeat interval or "loop"?].
const cuesByObject = {
  extinguisher: [[.48, 'air', .13]],
  rccar: [[.29, 'motor', .095, 1.22], [1.14, 'motor', .075, 1.08]],
  musicbox: [[.52, 'musicbox', .18]],
  toolbox: [[0.18, 'latch', 0.15]],
  kettle: [[0, 'kettle', 0.2]],
  waffle: [[0, 'waffle', 0.2]],
  handheld: [[0, 'handheld', 0.17]],
  sprinkler: [[0, 'sprinkler', 0.2]],
  pinball: [[0, 'pinball', 0.18]],
  butterflyhouse: [[0, 'butterflies', 0.18]],
  greenhouse: [[0, 'greenhouse', 0.18]],
  blender: [[0, 'motor', 0.12]],
  recordplayer: [[0, 'tune', 0.12]],
  trafficlight: [[0, 'click', 0.14]],
  fountain: [[0, 'bubble', 0.12]],
  minitrain: [[0, 'chime', 0.15]],
  drone: [[0, 'rotor', 0.12]],
  projector: [[0, 'click', 0.12]],
  retrocomputer: [[0.16, 'chime', 0.13]],
  speaker: [[0, 'tune', 0.12]],
  drumkit: [[0, 'drums', 0.24]],
  printer3d: [[0, 'printer', 0.18]],

  lamp: lampSwitchTimes.map((time, i) => [time, 'click', i === 1 ? 0.17 : 0.23, i === 1 ? 0.88 : 1]),
  clock: [[0, 'bell', 0.20]],
  phone: [[0, 'bell', 0.18, 0.84]],
  fishtank: [[0, 'bubble', 0.16, 1, 1.10]],
  duck: [[0, 'bubble', 0.12, 1.15, 1.20]],
  submarine: [[0, 'bubble', 0.14, 0.83, 0.80]],
  toaster: [[1.60, 'pop', 0.25]],
  gumball: [[1.20, 'pop', 0.17, 1.24]],
  racer: [[0, 'motor', 0.21, 1, 'loop']],
  motorcycle: [[1.00, 'motor', 0.19, 1.16]],
  tractor: [[0, 'motor', 0.15, 0.78, 'loop']],
  camper: [[0, 'motor', 0.13, 0.85, 'loop']],
  bus: [[0, 'motor', 0.13, 0.72, 'loop']],
  camera: [[1.00, 'shutter', 0.21]],
  tv: [[0.10, 'click', 0.14, 1.15]],
  fridge: [[2.90, 'latch', 0.19]],
  coffee: [[0.50, 'pour', 0.15, 0.85]],
  guitar: [[0, 'pluck', 0.21]],
  headphones: [[0, 'tune', 0.15]],
  radio: [[0, 'tune', 0.14, 0.89]],
  jukebox: [[0, 'tune', 0.18, 1.08]],
  carousel: [[0, 'chime', 0.17]],
  icecream: [[0, 'chime', 0.16, 1.13]],
  fan: [[0, 'air', 0.12, 1, 'loop']],
  vacuum: [[0.18, 'air', 0.14, 0.82, 'loop']],
  helicopter: [[0, 'rotor', 0.16, 1, 'loop']],
  biplane: [[0, 'rotor', 0.15, 1.28, 'loop']],
  rocket: [[0.30, 'launch', 0.20]],
  firetruck: [[0, 'siren', 0.17]],
  sewing: [[0, 'stitch', 0.16]],
  typewriter: [[0, 'keys', 0.17]],
  arcade: [[0.06, 'arcade', 0.17]],
  birdhouse: [[0.40, 'chirp', 0.15]],
  robot: [[0.20, 'servo', 0.16]],
  rover: [[0, 'servo', 0.13, 0.87]],
  mountainboard: [[1.90, 'landing', 0.14]],
  popcornmachine: [[.22, 'pop', .16, 1.12], [.56, 'pop', .12, 1.27], [.90, 'pop', .10, .96]],
};

const clips = new Map();
let active = null;

function loadClip(name) {
  if (clips.has(name)) return;
  const entry = { buffer: null };
  clips.set(name, entry);
  const url = new URL(`../assets/completion-sfx/${name}.mp3`, import.meta.url);
  fetch(url).then(response => {
    if (!response.ok) throw new Error(`Sound request failed: ${response.status}`);
    return response.arrayBuffer();
  }).then(data => audio.ctx.decodeAudioData(data)).then(buffer => {
    entry.buffer = buffer;
  }).catch(() => { clips.delete(name); });
}

export function prepareCompletionSfx(id) {
  if (!audio.ctx || !audio.sfxOn) return;
  for (const [, name] of cuesByObject[id] ?? []) loadClip(name);
}

export function completionSfxReady(id) {
  return cuesByObject[id]?.some(([, name]) => clips.get(name)?.buffer) ?? false;
}

export function stopCompletionSfx() {
  if (!active) return;
  const source = active;
  active = null;
  source.stop();
}

function playClip(name, gain, rate = 1, loop = false, remaining = Infinity) {
  const ctx = audio.ctx;
  const buffer = clips.get(name)?.buffer;
  if (!buffer || active || ctx?.state !== 'running' || !audio.sfxOn || audio.paused || audio.ad) return;
  if (!loop && buffer.duration / rate > remaining) return;
  const source = ctx.createBufferSource();
  const level = ctx.createGain();
  source.buffer = buffer;
  source.loop = loop;
  source.playbackRate.value = rate;
  level.gain.value = gain;
  source.connect(level);
  level.connect(audio.sfx);
  source.onended = () => {
    if (active === source) active = null;
    source.disconnect();
    level.disconnect();
  };
  active = source;
  source.start();
  if (loop && Number.isFinite(remaining)) {
    const end = ctx.currentTime + remaining;
    level.gain.setValueAtTime(gain, Math.max(ctx.currentTime, end - 0.16));
    level.gain.linearRampToValueAtTime(0, end);
    source.stop(end);
  }
}

export function completionSfxTrack(id, duration = Infinity) {
  const cues = cuesByObject[id];
  if (!cues) return null;
  const next = cues.map(([at]) => at);
  return time => {
    for (const [i, [at, name, gain, rate, repeat]] of cues.entries()) {
      if (time < next[i] || time >= duration) continue;
      if (repeat === 'loop') {
        if (duration - time > 0.16) playClip(name, gain, rate, true, duration - time);
        continue;
      }
      const cycle = repeat ? Math.floor((time - at) / repeat) : 0;
      const due = at + cycle * (repeat || 0);
      next[i] = repeat ? at + (cycle + 1) * repeat : Infinity;
      // Skip a missed cue instead of playing it out of sync after a pause.
      if (time - due <= 0.12) playClip(name, gain, rate, false, duration - time);
    }
  };
}
