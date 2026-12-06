// Completion poses for the additional objects, using the existing animation rig and effects.
import { THREE, G } from './kit.js?v=release-check';
import { DRUM, PRINTER, drumStand, HANDHELD, WAFFLE, KETTLE, SPRINKLER, BUTTERFLY, GREENHOUSE, PINBALL, pinballBumper, pinballFlipper } from './levels-expansion.js?v=hint7';
import { drumSolo, printTiming, handheldTiming, waffleTiming, kettleTiming, sprinklerTiming, butterflyTiming, greenhouseTiming, pinballTiming } from './completion-sfx.js?v=hint7';

const { sin, PI } = Math;
const pulse = (t, period = 3) => Math.sin(Math.PI * Math.min(1, (t % period) * 1.1)) ** 2;
const lift = (A, amount = .07) => t => A.pose(A.whole, { offset: [0, amount * pulse(t), 0] });
const spin = (part, axis, rate = 2) => A => t => A.poseAll(A.parts(part), { axis, angle: t * rate });
const hinge = (part, pivot, axis, angle) => A => t =>
  A.poseAll(A.parts(part), { pivot, axis, angle: angle * pulse(t, 3.8) });
const puff = (position, kind = 'puff', interval = .45) => A => {
  const emit = A.every(interval);
  return t => {
    if (emit(t)) A.emit(kind, position, { size: .09, life: .55, v: [.15,.64,0] });
  };
};
const glow = (position, color) => A => {
  const light = A.glow(position, color, .76);
  return t => light.set(.25 + .55 * pulse(t, 3.6));
};

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V3(0, 1, 0);
const ease01 = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const since = (c, at, rate) => c >= at ? Math.exp(-(c - at) * rate) : 0;
// geometry for pieces that only exist while animating: built once, shared by the level and the world
const shapes = {};
const shape = (key, draw) => shapes[key] ??= (g => (draw(g), g.done()))(new G(0x7a6aa8));

// ---------- Drum Kit: a short solo, then a twirl of the sticks ----------
// Follows `drumSolo` (completion-sfx.js), the same list drums.mp3 was rendered from.
function drumSoloAnimation(A) {
  const PERIOD = 4.6, last = drumSolo[drumSolo.length - 1][0];
  // the sticks and cymbal plates move on their own, so they are shown as separate meshes while playing
  A.part('Drumsticks').visible = false;
  A.part('Cymbals').visible = false;
  A.mesh(shape('cymbalStands', g => { for (const [x, y, z] of [DRUM.crash, DRUM.ride]) drumStand(g, x, z, y); }));
  const plates = [DRUM.crash, DRUM.ride].map(at => {
    const m = A.mesh(shape('cymbalPlate', g => {
      g.rcyl(.48, .06, 0, 0, 0, 0xffd552, { top: .13, b: .02 });
      g.sph(.1, 0, .07, -.01, 0xffd552, { s: [1, .7, 1] });
    }));
    m.position.set(...at);
    m.rotation.x = -.16;
    return m;
  });
  const sticks = DRUM.sticks.map(([a, b], i) => {
    const butt = V3(...a), tip = V3(...b), length = butt.distanceTo(tip);
    const mesh = A.mesh(shape('stick' + i, g => { g.beam([0, 0, 0], [0, length, 0], .09, 0xffbd60); g.sph(.065, 0, length, 0, 0xffedca); }));
    const side = i === 0 ? 1 : -1;   // stick 0 is the player's left (+x)
    const hand = V3(.32 * side, 1.5, -1.0);
    const hits = drumSolo.filter(h => h[2] === (side > 0 ? 'L' : 'R'));
    return { mesh, length, rest: { butt, tip }, hand, hits, raised: hand.clone().add(V3(.28 * side, .95, .35)) };
  });
  const target = {
    snare: V3(DRUM.snare[0], 1.06, DRUM.snare[1]),
    tomA: V3(DRUM.toms[0][0], 1.65, DRUM.toms[0][1]), tomB: V3(DRUM.toms[1][0], 1.65, DRUM.toms[1][1]),
    floor: V3(DRUM.floor[0], .87, DRUM.floor[1]),
    crash: V3(DRUM.crash[0] - .1, DRUM.crash[1] + .05, DRUM.crash[2] - .27),
    ride: V3(DRUM.ride[0] + .1, DRUM.ride[1] + .05, DRUM.ride[2] - .25),
  };
  const react = {
    snare: A.part('Snare drum'), tomA: A.part('Toms'), tomB: A.part('Toms'), floor: A.part('Floor tom'), kick: A.part('Bass drum'),
  };
  const tip = V3(), hand = V3(), dir = V3(), axisX = V3(1, 0, 0);
  const placeStick = s => {
    dir.copy(tip).sub(hand).normalize();
    s.mesh.position.copy(tip).addScaledVector(dir, -s.length);
    s.mesh.quaternion.setFromUnitVectors(UP, dir);
  };
  // the tip arcs up from one drum and comes down on the next
  const swing = (from, to, s, lift) => tip.lerpVectors(from, to, ease01(s)).add(V3(0, lift * Math.sin(PI * s), 0));
  let prev = 0;
  return t => {
    const c = t % PERIOD;
    for (const s of sticks) {
      const first = s.hits[0], end = s.hits[s.hits.length - 1];
      hand.copy(s.hand);
      if (c < first[0]) {                                   // pick the sticks up off the snare
        const k = c / first[0];
        swing(s.rest.tip, target[first[1]], k, .35);
        hand.lerpVectors(s.rest.butt, s.hand, ease01(k));
      } else if (c <= end[0]) {                             // the solo
        let i = 0;
        while (i < s.hits.length - 2 && s.hits[i + 1][0] <= c) i++;
        const [t0, d0] = s.hits[i], [t1, d1] = s.hits[Math.min(i + 1, s.hits.length - 1)];
        swing(target[d0], target[d1], t1 > t0 ? (c - t0) / (t1 - t0) : 1, Math.min(.42, .16 + (t1 - t0) * .9));
      } else if (c < end[0] + .6) {                         // a celebratory twirl up into the air
        const k = ease01((c - end[0]) / .6);
        tip.lerpVectors(target[end[1]], s.raised, k).sub(hand).applyAxisAngle(axisX, -2 * PI * k).add(hand);
      } else if (c < 3.3) {
        tip.copy(s.raised).add(V3(0, .05 * Math.sin(c * 7), 0));
      } else if (c < 3.9) {                                 // and back down to rest on the snare
        const k = ease01((c - 3.3) / .6);
        tip.lerpVectors(s.raised, s.rest.tip, k);
        hand.lerpVectors(s.hand, s.rest.butt, k);
      } else {
        tip.copy(s.rest.tip); hand.copy(s.rest.butt);
      }
      placeStick(s);
    }
    // each drum gives a little squash when hit; the cymbals shimmer and settle
    const latest = {};
    for (const [at, drum] of drumSolo) if (c >= at) latest[drum] = at;
    for (const m of new Set(Object.values(react))) m.scale.set(1, 1, 1);
    for (const drum of ['snare', 'tomA', 'tomB', 'floor']) {
      const k = since(c, latest[drum] ?? Infinity, 16);
      if (k > .001) react[drum].scale.set(1 + .05 * k, 1 - .1 * k, 1 + .05 * k);
    }
    const kick = since(c, latest.kick ?? Infinity, 14);
    react.kick.scale.set(1 + .035 * kick, 1 + .035 * kick, 1 - .07 * kick);
    A.pose(A.whole, { offset: [0, .03 * kick, 0] });
    ['crash', 'ride'].forEach((drum, i) => {
      const at = latest[drum], w = at === undefined ? 0 : since(c, at, 2.6) * Math.sin((c - at) * 38);
      plates[i].rotation.set(-.16 + .2 * w, 0, .12 * w);
    });
    if (prev < last && c >= last) for (const at of [DRUM.crash, DRUM.ride]) {
      A.emit('note', [at[0], at[1] + .35, at[2]], { color: 0x8d65c8, size: .14, life: .9, v: [at[0] * .15, .7, .1] });
    }
    prev = c;
  };
}

// ---------- 3D Printer: a little yellow duck, printed layer by layer ----------
// Follows `printTiming` (completion-sfx.js), the same beats printer.mp3 was rendered from.
// the duck is modelled at full size, then printed at DUCK_SCALE so it finishes just under the resting nozzle
const DUCK_LAYERS = printTiming.layers, DUCK_H = .065, DUCK_SCALE = .72;
function duckLayer(i) {
  return shape('duck' + i, g => {
    const y0 = i * DUCK_H, ym = y0 + DUCK_H / 2, col = i % 2 ? 0xffc21f : 0xffd23a;
    const slab = (rx, rz, z, color = col) => g.rcyl(1, DUCK_H, 0, y0, z, color, { s: [rx, 1, rz], b: .016, seg: 22 });
    const body = (ym - .24) / .26;
    if (Math.abs(body) < 1) { const s = Math.max(Math.sqrt(1 - body * body), ym < .24 ? .72 : 0); slab(.3 * s, .38 * s, -.05); }
    if (ym > .3 && ym < .5) slab(.13, .13, -.36 - (ym - .3) * .5);                    // tail
    const head = (ym - .6) / .19;
    if (Math.abs(head) < 1) { const s = Math.sqrt(1 - head * head); slab(.19 * s, .19 * s, .18); }
    if (ym > .5 && ym < .62) slab(.11, .1, .37, 0xff8a3a);                               // beak
    if (y0 < .68 && y0 + DUCK_H > .68) for (const x of [-.09, .09]) g.sph(.036, x, .68, .325, 0x414a68);   // eyes
  });
}
// where the nozzle is, over the duck, while it prints layer i (a lap round the layer's outline)
function duckPath(i, u, out) {
  const ym = (i + .5) * DUCK_H, a = 2 * PI * u;
  const head = (ym - .6) / .19, body = (ym - .24) / .26;
  if (Math.abs(head) < 1 && ym > .45) { const r = .19 * Math.sqrt(1 - head * head); return out.set(r * Math.cos(a), 0, .18 + r * Math.sin(a)); }
  const s = Math.max(Math.sqrt(Math.max(0, 1 - body * body)), .72);
  return out.set(.3 * s * Math.cos(a), 0, -.05 + .38 * s * Math.sin(a));
}

function duckPrintAnimation(A) {
  const { start, layers, layer, done } = printTiming, PERIOD = 6.4, TURN = .55;
  const head = A.part('Print head'), bed = A.part('Print bed'), spool = A.part('Filament spool');
  const bedTop = V3(...PRINTER.bed);
  const duck = new THREE.Group();
  duck.position.copy(bedTop);
  duck.rotation.y = TURN;
  const pieces = Array.from({ length: layers }, (_, i) => { const m = A.mesh(duckLayer(i)); duck.add(m); return m; });
  head.parent.add(duck);
  const hot = A.glow([0, PRINTER.nozzle, PRINTER.bed[2]], 0xff9a3c, .34);
  const p = V3(), move = V3();
  const nozzleOver = i => bedTop.y + (i + 1) * DUCK_H * DUCK_SCALE + .012;   // just above layer i
  const bedFor = (i, u) => move.copy(duckPath(i, u, p).multiplyScalar(DUCK_SCALE).applyAxisAngle(UP, TURN)).negate();
  let prev = 0;
  return t => {
    const c = t % PERIOD;
    let nozzle = PRINTER.nozzle, shown = 0, printing = false;
    move.set(0, 0, 0);
    if (c < start) {                                       // the head comes down to the bed
      const k = ease01(c / start);
      nozzle += (nozzleOver(-1) - PRINTER.nozzle) * k;
      bedFor(0, 0).multiplyScalar(k);
    } else if (c < done) {                                 // print, one lap per layer, stepping up each time
      const f = (c - start) / layer, i = Math.min(layers - 1, Math.floor(f)), u = f - i;
      nozzle = nozzleOver(i - 1) + DUCK_H * DUCK_SCALE * ease01(u / .12);
      bedFor(i, u);
      shown = u < .12 ? i : i + 1;   // each layer appears once the nozzle has stepped up over it
      printing = true;
    } else if (c < done + .4) {                            // ...then back up out of the way
      const k = ease01((c - done) / .4);
      nozzle = nozzleOver(layers - 1) + (PRINTER.nozzle - nozzleOver(layers - 1)) * k;
      bedFor(layers - 1, 0).multiplyScalar(1 - k);
      shown = layers;
    } else shown = c < PERIOD - .3 ? layers : 0;
    A.pose(head, { offset: [0, nozzle - PRINTER.nozzle, 0] });
    A.pose(bed, { offset: [move.x, 0, move.z] });
    A.pose(spool, { axis: [1, 0, 0], angle: -Math.min(c, done) * 1.6 });
    pieces.forEach((m, i) => { m.visible = i < shown; });
    hot.sprite.position.set(0, nozzle, PRINTER.bed[2]);
    hot.set(printing ? .55 + .25 * Math.sin(c * 30) : 0);
    // finished: a happy hop and a wiggle, then it pops away so the next one can be printed
    const hop = ease01((c - done - .15) / .5);
    const bounce = hop > 0 && hop < 1 ? Math.sin(PI * hop) : 0;
    const gone = ease01((c - (PERIOD - .6)) / .3);
    duck.position.set(bedTop.x + move.x, bedTop.y + .045 * bounce, bedTop.z + move.z);   // a small hop: it stays under the nozzle
    const k = DUCK_SCALE * (1 - gone) + .001;
    duck.scale.set(k * (1 + .06 * bounce), k * (1 - .08 * bounce), k * (1 + .06 * bounce));
    duck.rotation.y = TURN + (c > done + .65 && c < PERIOD - .6 ? .22 * Math.sin((c - done - .65) * 4.2) : 0);
    if (prev < done + .3 && c >= done + .3) A.emit('heart', [bedTop.x, bedTop.y + .75, bedTop.z], { size: .13, life: .9 });
    if (prev < PERIOD - .6 && c >= PERIOD - .6) A.emit('puff', [bedTop.x, bedTop.y + .3, bedTop.z], { size: .16, life: .45 });
    prev = c;
  };
}

// ---------- Retro Handheld: it boots up and plays a tiny pixel game ----------
// The screen is a 80×64 canvas in four greens, redrawn as the game runs. A round little hero runs along,
// hops two blocks, snatches a coin in mid-air, then celebrates. Follows `handheldTiming`.
const PIX = ['#0f380f', '#306230', '#8bac0f', '#c4dc6a'];
const HERO = ['..####..', '.#3333#.', '#3#33#3#', '#333333#', '#3#33#3#', '#33##33#', '.#3333#.', '..#..#..'];
const HEART = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
const STAR = ['...#...', '..###..', '#######', '.#####.', '.##.##.', '#.....#'];
function handheldGame(A) {
  const { boot, jumps, coin, win, period } = handheldTiming;
  const W = 80, H = 64, GROUND = 52, HX = 16, SPEED = 34, START = 1.0, JUMP = .44;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const x = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  const screen = A.panel(HANDHELD.screen, HANDHELD.w, HANDHELD.h, 0xffffff);
  screen.material.map = tex;
  const dispose = screen.material.dispose.bind(screen.material);
  screen.material.dispose = () => { tex.dispose(); dispose(); };
  const led = A.glow([-.6, 2.15, .33], 0xff5a5a, .26);
  const pad = A.part('D-pad'), buttons = A.part('Buttons');
  const sprite = (rows, px, py, ink = 0) => rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return;
    x.fillStyle = PIX[ch === '#' ? ink : +ch]; x.fillRect(Math.round(px) + i, Math.round(py) + j, 1, 1);
  }));
  // where things stand in the level: each reaches the hero halfway through its jump
  const atHero = time => HX + (time - START) * SPEED;
  const blocks = [jumps[0], jumps[2]].map(j => atHero(j + JUMP / 2));
  const coinX = atHero(coin);
  let drawn = -1;
  const draw = c => {
    x.fillStyle = PIX[3]; x.fillRect(0, 0, W, H);
    if (c < boot) { x.fillStyle = PIX[c < boot - .12 ? 2 : 3]; x.fillRect(0, 0, W, H); return; }
    if (c < START) {                                       // boot: a heart drops in over a dotted line
      const k = ease01((c - boot) / .35);
      sprite(HEART, 37, -6 + 30 * k, 1);
      for (let i = 0; i < 9; i++) if ((i + Math.floor(c * 12)) % 3) { x.fillStyle = PIX[1]; x.fillRect(22 + i * 4, 36, 2, 1); }
      return;
    }
    const scroll = (Math.min(c, win) - START) * SPEED;
    // hills and clouds drift slower than the ground
    x.fillStyle = PIX[2];
    for (let i = -1; i < 4; i++) { const hx = i * 34 - (scroll * .35) % 34; x.fillRect(hx, 44, 18, 8); x.fillRect(hx + 4, 40, 10, 4); }
    for (let i = -1; i < 3; i++) { const cx = i * 44 + 10 - (scroll * .15) % 44; x.fillRect(cx, 10, 12, 3); x.fillRect(cx + 3, 8, 6, 2); }
    x.fillStyle = PIX[1]; x.fillRect(0, GROUND, W, 2);
    x.fillStyle = PIX[2]; x.fillRect(0, GROUND + 2, W, H - GROUND - 2);
    x.fillStyle = PIX[1];
    for (let i = -1; i < 12; i++) x.fillRect(i * 8 - scroll % 8, GROUND + 5, 4, 1);
    for (const b of blocks) {
      const bx = b - scroll - 3;
      x.fillStyle = PIX[0]; x.fillRect(bx, GROUND - 7, 7, 7);
      x.fillStyle = PIX[1]; x.fillRect(bx + 1, GROUND - 6, 5, 5);
    }
    if (c < coin) {
      const cx = coinX - scroll, spin = Math.abs(Math.sin(c * 9));
      x.fillStyle = PIX[0]; x.fillRect(cx - 1 - 2 * spin, 31, 2 + 4 * spin, 6);
    } else if (c < coin + .35) {                         // sparkle where the coin was
      const r = 3 + (c - coin) * 20;
      x.fillStyle = PIX[1];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) x.fillRect(HX + dx * r, 30 + dy * r, 2, 2);
    }
    // the coin counter
    x.fillStyle = PIX[c >= coin ? 0 : 2]; x.fillRect(72, 3, 4, 5);
    // the hero: runs, jumps, then hops for joy
    let hy = 0;
    for (const j of jumps) if (c >= j && c < j + JUMP) hy = -17 * Math.sin(PI * (c - j) / JUMP);
    if (c >= win) hy = -6 * Math.abs(Math.sin((c - win) * 7));
    const bob = c < win && !hy && Math.floor(c * 10) % 2 ? 1 : 0;
    sprite(HERO, HX - 4, GROUND - 8 + hy - bob);
    if (c >= win) {
      const show = Math.floor((c - win) * 6) % 2 === 0;
      if (show) sprite(STAR, HX - 3, GROUND - 22 + hy);
      sprite(HEART, 50, 20 - 2 * Math.abs(Math.sin((c - win) * 5)), 0);
    }
  };
  return t => {
    const c = t % period;
    screen.material.opacity = c < boot - .25 ? 0 : Math.min(1, (c - boot + .25) * 6);
    led.set(c > .15 ? .8 : 0);
    const frame = Math.floor(c * 30);
    if (frame !== drawn) { drawn = frame; draw(c); tex.needsUpdate = true; }
    const pressed = jumps.some(j => c >= j - .04 && c < j + .14);
    A.pose(buttons, { offset: [0, 0, pressed ? -.05 : 0] });
    A.pose(pad, { pivot: [-.43, .78, .27], axis: [0, 1, 0], angle: c > START && c < win ? -.16 : 0 });
    const hop = c >= win ? Math.abs(Math.sin((c - win) * 7)) * ease01((period - .3 - c) / .3) : 0;
    A.pose(A.whole, { offset: [0, .09 * hop, 0] });
  };
}

// ---------- Waffle Maker: shut, cook, ding, and open on a golden waffle ----------
function waffleAnimation(A) {
  const { close, ding, open, period } = waffleTiming;
  const [, hy, hz] = WAFFLE.hinge;
  const lid = A.parts('Lid', 'Handle');
  const light = A.glow([-.66, .24, 1.08], 0xff6a4a, .5);
  const waffle = A.mesh(shape('waffle', g => {
    g.rcyl(.74, .1, 0, 0, 0, 0xf4b443, { b: .035 });
    for (const x of [-.42, -.14, .14, .42]) for (const z of [-.42, -.14, .14, .42]) {
      if (Math.hypot(x, z) < .62) g.rbox(.18, .03, .18, x, .085, z, 0xd98a2b, { r: .02 });
    }
    g.rbox(.22, .1, .22, .06, .1, .02, 0xfff2a8, { r: .04, ry: .5 });   // a pat of butter
  }));
  waffle.position.set(0, WAFFLE.plate, .02);
  const steam = A.every(.22);
  let prev = 0;
  return t => {
    const c = t % period;
    const shut = ease01((c - close[0]) / (close[1] - close[0])) * (1 - ease01((c - open[0]) / (open[1] - open[0])));
    const cooking = c > close[1] && c < open[0];
    const jiggle = cooking ? .012 * Math.sin(c * 31) * Math.min(1, (c - close[1]) * 3) : 0;
    A.poseAll(lid, { pivot: [0, hy, hz], axis: [1, 0, 0], angle: WAFFLE.open * shut + jiggle });
    const thud = since(c, close[1], 12);
    A.pose(A.whole, { offset: [0, -.03 * thud, 0] });
    // red while it cooks, green once it's done
    const done = c >= ding && c < period - .5;
    light.color(done ? 0x5fe08a : 0xff6a4a);
    light.set(cooking || done ? .85 : 0, done ? 1 + .25 * since(c, ding, 5) : 1);
    if (steam(t) && c > close[1] && c < open[1] + .2) {
      const side = Math.sin(t * 13);
      A.emit('puff', [side * .7, .62, .1 + .6 * Math.cos(t * 7)], { size: .075, life: .75, v: [side * .12, .6, .05] });
    }
    // the waffle is in there from the moment the lid shuts; it pops away just before the next go
    waffle.visible = c > close[1] && c < period - .4;
    const gone = ease01((c - (period - .6)) / .2);
    waffle.scale.setScalar(1 - .9 * gone + .001);
    if (prev < open[1] && c >= open[1]) A.emit('heart', [0, 1.1, .3], { size: .14, life: .9 });
    if (prev < period - .45 && c >= period - .45) A.emit('puff', [0, .8, .1], { size: .18, life: .45 });
    prev = c;
  };
}

// ---------- Electric Kettle: click on, boil, click off ----------
function kettleAnimation(A) {
  const { on, off, period } = kettleTiming;
  const sw = A.part('Power switch'), lid = A.part('Lid'), body = A.parts('Body', 'Lid', 'Handle', 'Power switch');
  const light = A.glow([KETTLE.light[0], KETTLE.light[1], KETTLE.light[2] + .04], 0x5fd0ff, .8);
  const steam = A.every(.11), bubble = A.every(.23, .1);
  let prev = 0;
  return t => {
    const c = t % period;
    const running = c >= on && c < off;
    const heat = running ? ease01((c - on) / (off - on - .3)) : 0;
    const down = ease01((c - on + .1) / .1) * (1 - ease01((c - off) / .12));
    A.pose(sw, { offset: [0, -.07 * down, 0] });
    light.set(running ? .9 : .9 * since(c, off, 7), 1 + .2 * since(c, on, 6));
    // it rumbles as it heats, and the lid rattles at the boil
    const shake = .008 * heat * heat * Math.sin(c * 57);
    A.poseAll(body.filter(m => m !== lid && m !== sw), { offset: [shake, 0, 0] });
    const rattle = heat > .75 ? .035 * Math.abs(Math.sin(c * 26)) : 0;
    A.pose(lid, { offset: [shake, rattle, 0] });
    if (steam(t) && heat > .3 && Math.random() < heat) {
      A.emit('puff', KETTLE.spout, { size: .08 + .08 * heat, life: .7, v: [.3, .7, (Math.random() - .5) * .2] });
    }
    if (bubble(t) && heat > .8) A.emit('puff', [(Math.random() - .5) * .5, 1.86, (Math.random() - .5) * .5], { size: .07, life: .55 });
    if (prev < off && c >= off) A.emit('heart', [0, 2.3, .2], { size: .13, life: .9 });
    prev = c;
  };
}

// ---------- Garden Sprinkler: spin up, spray in a circle, a rainbow in the mist ----------
function sprinklerAnimation(A) {
  const { start, spray, stop, period } = sprinklerTiming;
  const head = A.parts('Hub', 'Arms');
  // a soft see-through rainbow standing behind the sprinkler, only there while it sprays
  const rainbow = new THREE.Mesh(shape('rainbow', g => {
    [0xff6b6b, 0xffa94d, 0xffe066, 0x69db7c, 0x4dabf7, 0xb197fc].forEach((col, i) => g.torus(1.95 - i * .1, .055, 0, 0, 0, col, { g: 0 }));
  }), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false }));
  rainbow.position.set(0, .15, -1.05);
  A.whole.add(rainbow);
  const drip = A.every(.06);
  let angle = 0, last = 0;
  // the nozzle tips and the way each one points, before the head turns
  const tips = SPRINKLER.arms.map(a => {
    const c = Math.cos(a), s = Math.sin(a), r = SPRINKLER.reach;
    return { p: [c * r - s * .22, SPRINKLER.y + .14, s * r + c * .22], out: [c, s], side: [-s, c] };
  });
  return t => {
    const c = t % period, dt = t - last;
    last = t;
    const speed = 7 * ease01((c - start) / .45) * (1 - ease01((c - spray[1]) / (stop - spray[1])));
    if (dt > 0 && dt < .2) angle += speed * dt;
    A.poseAll(head, { axis: [0, 1, 0], angle });
    const on = c > spray[0] && c < spray[1];
    rainbow.material.opacity = .32 * ease01((c - spray[0] - .5) / .6) * (1 - ease01((c - spray[1] + .2) / .5));
    if (on && drip(t)) {
      const ca = Math.cos(angle), sa = Math.sin(angle);
      const turn = ([x, z]) => [x * ca + z * sa, -x * sa + z * ca];
      for (const tip of tips) {
        const [px, pz] = turn([tip.p[0], tip.p[2]]), [sx, sz] = turn(tip.side), [ox, oz] = turn(tip.out);
        A.emit('drop', [px, tip.p[1], pz], { size: .07, life: .8, floor: .03, v: [sx * 1.1 + ox * .7, 1.0 + .3 * Math.random(), sz * 1.1 + oz * .7] });
      }
    }
    // a little hop as the water kicks in
    A.pose(A.whole, { offset: [0, -.025 * since(c, spray[0], 9), 0] });
  };
}

// ---------- Butterfly House: three butterflies flutter out, circle the house and go home ----------
function butterflyAnimation(A) {
  const { emerge, home, period } = butterflyTiming;
  const flyers = [[0xff8fc0, 0xffd552], [0xffd552, 0xff9a3c], [0x8fc8ff, 0xa487e3]].map(([outer, inner], i) => {
    const wing = side => shape('bfWing' + side + i, g => {
      g.sph(.22, side * .2, 0, .07, outer, { s: [1, .12, .85], g: 0 });
      g.sph(.14, side * .17, 0, -.17, inner, { s: [1, .12, .9], g: 0 });
    });
    const body = new THREE.Group();
    A.whole.add(body);
    body.add(A.mesh(shape('bfBody', g => { g.sph(.055, 0, 0, 0, 0x414a68, { s: [1, 1, 3] }); g.sph(.06, 0, .02, .17, 0x414a68); })));
    const left = A.mesh(wing(-1)), right = A.mesh(wing(1));
    body.add(left, right);
    body.visible = false;
    return { body, left, right, out: emerge[i], back: home[i], lift: .18 * i, phase: i * 2.1 };
  });
  const door = V3(...BUTTERFLY.door), centre = V3(...BUTTERFLY.centre);
  const orbit = (f, u) => {
    const a = f.phase + 1.7 * u;
    return V3(centre.x + 1.35 * Math.sin(a), centre.y + .25 + f.lift + .3 * Math.sin(2 * a + f.phase), centre.z + 1.35 * Math.cos(a));
  };
  const where = (f, c) => {
    const u = c - f.out, m = ease01(u / .7) * (1 - ease01((c - f.back) / .7));
    return door.clone().lerp(orbit(f, u), m);
  };
  let prev = 0;
  return t => {
    const c = t % period;
    for (const f of flyers) {
      const flying = c > f.out && c < f.back + .7;
      f.body.visible = flying;
      if (!flying) continue;
      const p = where(f, c), q = where(f, c + .03);
      f.body.position.copy(p);
      f.body.rotation.set(0, Math.atan2(q.x - p.x, q.z - p.z), 0);
      f.body.scale.setScalar(Math.min(1, (c - f.out) * 5, (f.back + .7 - c) * 5) + .001);
      const flap = .9 * Math.sin(c * 30 + f.phase);
      f.right.rotation.z = flap; f.left.rotation.z = -flap;
      if (prev < f.out && c >= f.out) A.emit('heart', [door.x, door.y + .3, door.z + .2], { size: .1, life: .7, color: 0xff8fc0 });
    }
    prev = c;
  };
}

// ---------- Postbox: three letters fly in and drop through the slot, it gulps each one, then hearts pop out ----------
function postboxAnimation(A) {
  const slot = V3(0, 1.3, .43), sends = [.2, .75, 1.3], fly = .42, post = .16, hearts = 2.0, period = 3.4;
  const letters = [0xffffff, 0xffe3ef, 0xdff0ff].map((paper, i) => {
    const m = A.mesh(shape('postLetter' + i, g => {
      g.rbox(.46, .036, .32, 0, -.018, 0, paper, { r: .014 });
      g.rbox(.22, .01, .22, 0, .014, -.04, 0xc9d6f2, { r: .012, ry: PI / 4 });
      g.sph(.046, 0, .026, .07, 0xff5a7a, { s: [1, .5, 1] });
    }));
    A.whole.add(m);
    m.visible = false;
    const side = [1, -1, .4][i];
    return { m, at: sends[i], from: V3(side * .95, 2.1 + .12 * i, 1.25), near: V3(0, slot.y, .9) };
  });
  const gulp = c => Math.max(0, ...sends.map(s => { const u = (c - s - fly - post) / .3; return u > 0 && u < 1 ? Math.sin(PI * u) : 0; }));
  let prev = 0;
  return t => {
    const c = t % period;
    for (const L of letters) {
      const u = (c - L.at) / fly, v = (c - L.at - fly) / post;
      L.m.visible = u > 0 && v < 1;
      if (!L.m.visible) continue;
      if (u < 1) {
        // a hop through the air that levels out just in front of the slot
        const e = ease01(u);
        L.m.position.copy(L.from).lerp(L.near, e).add(V3(0, .45 * Math.sin(PI * u), 0));
        L.m.rotation.set(.6 * (1 - e), 2.2 * (1 - e) * Math.sign(L.from.x), .5 * (1 - e) * Math.sign(L.from.x));
        L.m.scale.setScalar(Math.min(1, u * 4) + .001);
      } else {
        // slide in: the box swallows it
        L.m.position.copy(L.near).lerp(V3(0, slot.y, .15), ease01(v));
        L.m.rotation.set(0, 0, 0);
      }
    }
    const k = gulp(c);
    A.pose(A.whole, { pivot: [0, 0, 0], axis: [1, 0, 0], angle: -.07 * k, offset: [0, .05 * k, 0] });
    if (prev < hearts && c >= hearts) {
      for (let i = 0; i < 5; i++) A.emit('heart', [(i - 2) * .14, 1.9, .3], { size: .24, life: 1.0, color: [0xff6f91, 0xffd552, 0xff8fc0, 0x8fc8ff, 0xff6f91][i], v: [(i - 2) * .32, 1.3 + .15 * (i % 2), .25] });
    }
    prev = c;
  };
}

// ---------- Miniature Greenhouse: the door swings open, the plants shoot up and the flowers bloom ----------
function greenhouseAnimation(A) {
  const { open, grow, bloom, close, period } = greenhouseTiming;
  const { hinge, bed, plants: xs, bloom: top, z } = GREENHOUSE;
  const door = A.part('Door'), plants = A.part('Plants');
  A.part('Flowers').visible = false;   // each flower opens on its own
  const flowers = xs.map((x, i) => {
    const m = A.mesh(shape('ghBloom' + i, g => {
      const col = [0xff6fa8, 0xffd552, 0xa46bff][i];
      for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; g.sph(.12, Math.cos(a) * .15, Math.sin(a) * .15, 0, col, { s: [1, 1, .55] }); }
      g.sph(.09, 0, 0, .05, 0xffedca);
    }));
    return { m, x };
  });
  const base = plants.position.clone();
  let prev = 0;
  return t => {
    const c = t % period;
    const swing = ease01((c - open[0]) / (open[1] - open[0])) * (1 - ease01((c - close[0]) / (close[1] - close[0])));
    A.pose(door, { pivot: hinge, axis: [0, 1, 0], angle: -1.2 * swing });
    // the plants grow from the soil, with a little overshoot, and sink back while the door is shut
    const g = .3 + .7 * ease01((c - grow[0]) / (grow[1] - grow[0])) + .06 * since(c, grow[1], 4) * Math.sin((c - grow[1]) * 14);
    const k = c > close[1] ? .3 + (g - .3) * (1 - ease01((c - close[1]) / .4)) : g;
    plants.position.set(base.x, bed + (base.y - bed) * k, base.z);
    plants.scale.setScalar(k);
    flowers.forEach(({ m, x }, i) => {
      const b = ease01((c - bloom[i]) / .3) * (c > close[1] ? 1 - ease01((c - close[1]) / .3) : 1);
      m.visible = b > .01;
      m.position.set(x, bed + (top - bed) * k, z);
      m.scale.setScalar(b * (1 + .2 * since(c, bloom[i] + .3, 6)) + .001);
      m.rotation.z = (1 - b) * 1.2;
      if (prev < bloom[i] + .2 && c >= bloom[i] + .2) A.emit('heart', [x, top + .45, z + .2], { size: .09, life: .7, color: [0xff6fa8, 0xffb020, 0xa46bff][i] });
    });
    prev = c;
  };
}

// ---------- Pinball Machine: launch, bumpers, flippers, jackpot ----------
function pinballAnimation(A) {
  const { pull, launch, hits, flips, jackpot, gone, period } = pinballTiming;
  const at = PINBALL.at, n = PINBALL.normal;
  const plunger = A.part('Plunger');
  // the bumpers and flippers move one by one, so each is its own mesh while playing
  A.part('Bumpers').visible = false;
  A.part('Flippers').visible = false;
  const bumpers = PINBALL.bumpers.map(([u, w], i) => ({
    m: A.mesh(shape('pinBumper' + i, g => pinballBumper(g, i))),
    light: A.glow(at(u, w, .3), [0xff5a5a, 0xffd552, 0x4fd1ff][i], .75),
  }));
  const flippers = PINBALL.flippers.map(([u, w, side], i) => ({ m: A.mesh(shape('pinFlipper' + i, g => pinballFlipper(g, i))), pivot: at(u, w, .06), side }));
  const ball = A.mesh(shape('pinBall', g => g.sph(.085, 0, 0, 0, 0xe8eef8, { g: 0 })));
  const screen = A.panel(PINBALL.screen, .96, .58, 0xffffff);
  const glowScreen = A.glow([PINBALL.screen[0], PINBALL.screen[1], PINBALL.screen[2] + .05], 0xffe66d, 1.3);
  // where the ball is at each beat: [time, across, along]; it runs straight between them
  const path = [[launch, .56, .92], [1.0, .56, -.8], [1.17, .32, -.98], [1.35, -.15, -.62], [1.6, .15, -.44], [1.85, .02, -.6],
    [2.15, -.42, -.15], [2.5, -.18, .74], [3.0, .15, -.3], [3.25, -.15, -.45], [3.55, .05, .05], [3.8, .18, .76], [4.2, .03, -.6], [4.75, .08, -.1]];
  const ballAt = c => {
    if (c <= path[0][0]) return [path[0][1], path[0][2]];
    for (let i = 1; i < path.length; i++) {
      const [t1, u1, w1] = path[i];
      if (c <= t1) { const [t0, u0, w0] = path[i - 1], k = (c - t0) / (t1 - t0); return [u0 + (u1 - u0) * k, w0 + (w1 - w0) * k]; }
    }
    return [path[path.length - 1][1], path[path.length - 1][2]];
  };
  const COLOURS = [0xff5a8a, 0xffd552, 0x4fd1ff, 0x6ce96c, 0xa487e3];
  let prev = 0;
  return t => {
    const c = t % period;
    // pull the plunger back, then let it fly
    const back = ease01((c - pull[0]) / (pull[1] - pull[0])) * (c < launch ? 1 : Math.max(0, 1 - (c - launch) * 14));
    A.pose(plunger, { offset: [0, 0, .16 * back] });
    // the ball: sits in the lane, rolls the path, then drops out of sight before the next go
    const [u, w] = ballAt(c);
    ball.position.set(...at(u, w, .085));
    ball.visible = c < gone + .2;
    ball.scale.setScalar(1 - ease01((c - gone) / .2) + .001);
    // bumpers jump and light up when hit, with a spark
    bumpers.forEach(({ m, light }, i) => {
      let k = 0;
      for (const [time, b] of hits) if (b === i) k = Math.max(k, since(c, time, 9));
      A.pose(m, { offset: n.map(v => v * .06 * k) });
      light.set(.15 + .85 * k, 1 + .4 * k);
    });
    for (const [time, b] of hits) if (prev < time && c >= time) {
      const [bu, bw] = PINBALL.bumpers[b];
      for (let s = 0; s < 3; s++) A.emit('flame', at(bu + (Math.random() - .5) * .3, bw + (Math.random() - .5) * .3, .3), { size: .09, life: .3, color: 0xffe66d, v: [(Math.random() - .5) * .8, .8, (Math.random() - .5) * .8] });
    }
    // each flipper flicks up once, just as the ball reaches it
    flippers.forEach(({ m, pivot, side }, i) => {
      let k = 0;
      for (const [time, f] of flips) if (f === i) k = Math.max(k, ease01((c - time + .06) / .06) * (1 - ease01((c - time - .14) / .16)));
      A.pose(m, { pivot, axis: n, angle: side * .6 * k });
    });
    // the screen glows softly while it plays, flashes on every hit and goes wild for the jackpot
    let flash = 0;
    for (const [time] of hits) flash = Math.max(flash, since(c, time, 8));
    const party = c > jackpot && c < period - .3;
    screen.material.color.set(party ? COLOURS[Math.floor(c * 9) % COLOURS.length] : 0xffe66d);
    screen.material.opacity = party ? .75 : .45 * flash;
    glowScreen.set(party ? .9 : .25 + .5 * flash, party ? 1.3 : 1);
    if (prev < jackpot && c >= jackpot) for (let s = 0; s < 4; s++) A.emit('heart', [(s - 1.5) * .35, 3.0, -.8], { size: .1, life: .9, color: COLOURS[s] });
    prev = c;
  };
}

export const expansionAnimations = {
  handheld: handheldGame,
  waffle: waffleAnimation,
  chair: lift, bookshelf: lift, tvstand: lift,
  musicbox: A => {
    const key = A.part('Winding key');
    const lid = A.part('Lid');
    const star = A.part('Star');
    const note = A.every(.56, .54);
    const ease = t => { const n = Math.max(0, Math.min(1, t)); return n * n * (3 - 2 * n); };
    return t => {
      const open = ease((t - .12) / .5);
      A.pose(key, { pivot: [.43,.31,.75], axis: [0,0,1], angle: t * 3.8 });
      A.pose(lid, { pivot: [0,.615,-.61], axis: [1,0,0], angle: -.83 * open });
      A.pose(star, {
        pivot: [0,.66,.25], axis: [0,1,0], angle: Math.max(0, t - .45) * 2.9,
      });
      if (note(t)) A.emit('note', [.22 * sin(t * 3),1.28,.31], {
        color: 0x8d65c8, size: .12, life: .76, v: [.1,.43,.04],
      });
    };
  },
  sofa: A => t => A.parts('Cushion').forEach((m,i) => A.pose(m,{offset:[0,.14*pulse(t+i*.12),0]})),
  toolbox: A => t => A.poseAll(A.parts('Lid','Handle','Latch'), {
    pivot: [0,.76,-.66], axis: [1,0,0], angle: -1.15 * pulse(t, 3.8),
  }),
  rccar: A => {
    const wheels = A.parts('Wheels');
    const body = A.parts('Chassis', 'Body', 'Spoiler');
    const lights = [-.43,.43].map(x => A.glow([x,.72,1.32], 0xffeda1, .34));
    const kickDust = A.every(.14, .48);
    return t => {
      const cycle = t % 3.8;
      const u = Math.max(0, Math.min(1, (cycle - .28) / 2.34));
      const arc = sin(PI * u) ** 2;
      const steer = sin(2 * PI * u);
      const angle = -.44 * steer * arc;
      const offset = [.44 * steer * arc, 0, .50 * arc];
      const pose = { pivot: [0,0,0], axis: [0,1,0], angle, offset };
      A.poseAll(body, pose);
      for (const wheel of wheels) {
        A.pose(wheel, pose);
        wheel.rotateX(4 * PI * u * u * (3 - 2 * u));
      }
      const moved = (x, y, z) => [
        x * Math.cos(angle) + z * sin(angle) + offset[0],
        y,
        -x * sin(angle) + z * Math.cos(angle) + offset[2],
      ];
      lights.forEach((light, i) => {
        light.sprite.position.set(...moved(i === 0 ? -.43 : .43,.72,1.32));
        light.set(Math.min(1, t * 7) * .8);
      });
      const dust = kickDust(t);
      if (dust && arc > .23) {
        A.emit('puff', moved(steer < 0 ? -.96 : .96,.16,-.88), {
          color: 0xe5d7be, size: .11, life: .45, v: [-steer * .42,.3,-.36],
        });
      }
    };
  },
  extinguisher: A => {
    const handle = A.part('Handle');
    const pin = A.part('Safety pin');
    const powder = A.every(.075, .48);
    return t => {
      const cycle = t % 3.45;
      const ease = (from, to) => {
        const u = Math.max(0, Math.min(1, (cycle - from) / (to - from)));
        return u * u * (3 - 2 * u);
      };
      const press = ease(.34,.48) * (1 - ease(.86,1.09));
      A.pose(handle, { pivot: [-.12,2.2,0], axis: [0,0,1], angle: .32 * press });
      A.pose(pin, { offset: [0,0,.24 * ease(.12,.33) * (1 - ease(1.1,1.4))] });
      if (powder(t) && cycle >= .48 && cycle <= .86) {
        const side = sin(t * 30);
        A.emit('puff', [.83,1.09,.69], {
          color: 0xfffdfa, size: .16, life: .52, v: [.28 + .22 * side,.17 + .15 * side,2.05],
        });
      }
    };
  },
  toolcabinet: A => t => A.parts('Drawer').forEach((m,i) => A.pose(m,{offset:[0,0,.25*pulse(t+i*.17)]})),
  gokart: A => t => A.pose(A.whole,{offset:[0,0,.26*sin(t*2)]}),
  drumkit: drumSoloAnimation,
  printer3d: duckPrintAnimation,
  speaker: A => {
    const notes = puff([0,2.55,.35], 'note', .8)(A);
    return t => {
      A.pose(A.part('Woofer'), { offset: [0, 0, .065 * Math.sin(t * 18) ** 2] });
      notes(t);
    };
  },
  keyboard: A => t => A.parts('Keys').forEach((m,i)=>A.pose(m,{offset:[0,-.055*pulse(t+i*.2),0]})),
  projector: A => {
    const lamp=A.glow([0,.78,.79],0xfff0b3,1.22);
    const reels=spin('Reel',[0,0,1],2.3)(A);
    return t => { reels(t); lamp.set(.5+.25*pulse(t)); };
  },
  retrocomputer: A => {
    // Keep the boot display on the screen face so it stays visible as the model turns.
    const display = A.panel([0,1.04,.249], 1.30, .67, 0x124936);
    const lines = [
      A.panel([-.11,1.20,.251], .71, .058, 0x8affad),
      A.panel([-.23,1.06,.251], .47, .048, 0x5df28f),
      A.panel([-.32,.93,.251], .29, .048, 0x5df28f),
    ];
    const cursor = A.panel([-.41,.81,.251], .12, .038, 0xb7ffd0);
    return t => {
      display.material.opacity = Math.min(1, t * 5);
      lines.forEach((line, i) => { line.material.opacity = Math.max(0, Math.min(1, (t - .18 - .12 * i) * 9)); });
      cursor.material.opacity = t > .5 && sin(t * 6) > 0 ? 1 : 0;
    };
  },
  cassette: spin('Dial',[0,0,1]),
  recordplayer: spin('Record',[0,1,0],3),
  pinball: pinballAnimation,
  kettle: kettleAnimation,
  blender: spin('Blades',[0,1,0],8),
  mixer: spin('Whisk',[0,1,0],6),
  oven: glow([0,.85,.92],0xff9236),
  sprinkler: sprinklerAnimation,
  butterflyhouse: butterflyAnimation,
  greenhouse: greenhouseAnimation,
  wheelbarrow: hinge('Wheel',[0,.32,.78],[1,0,0],1.4),
  gardenswing: hinge('Seat',[0,2.33,0],[1,0,0],.46),
  lawnmower: A => t => A.pose(A.whole,{offset:[0,.045*pulse(t),.19*sin(t*2.6)]}),
  fountain: A => {
    const emit=A.every(.12);
    return t => {
      if (!emit(t)) return;
      const angle=t*4.1;
      A.emit('drop',[0,1.63,0],{size:.075,life:.59,floor:.24,v:[Math.cos(angle)*1.55,2.04,Math.sin(angle)*1.55]});
    };
  },
  streetlamp: glow([.73,2.7,.05],0xffe08a),
  postbox: postboxAnimation,
  trafficlight: A => {
    const lamps=[0xff5656,0xffd445,0x62f0a0].map((c,i)=>A.glow([0,2.78-i*.43,.31],c,.43));
    return t=>lamps.forEach((light,i)=>light.set(Math.floor(t/.86)%3===i?.84:.05));
  },
  foodcart: lift,
  taxi: A => t => A.pose(A.whole,{offset:[0,0,.25*sin(t*1.8)]}),
  tent: hinge('Door',[-.64,.15,1.05],[0,1,0],.28),
  picnictable: lift,
  popcornmachine: A => {
    const pop = A.every(.34, .22);
    return t => {
      if (pop(t)) {
        const side = sin(t * 17);
        A.emit('ball', [.17 * side,1.2,.16], {
          color: 0xffe8a1, size: .135, life: .48, v: [.52 * side,1.58,.46], floor: .49,
        });
      }
    };
  },
  bumpercar: A => t => A.pose(A.whole,{axis:[0,1,0],angle:.15*sin(t*2),offset:[.18*sin(t*1.8),0,0]}),
  minitrain: A => {
    const steam=puff([-.67,1.84,0])(A);
    return t=>{A.pose(A.whole,{offset:[.16*sin(t*1.75),0,0]});steam(t);};
  },
  ferriswheel: A => t => {
    const angle=t*.52;
    A.pose(A.part('Wheel'),{pivot:[0,2.02,.3],axis:[0,0,1],angle});
    A.parts('Gondola').forEach((m,i)=>{
      const a=i*PI/3, x=1.37*(Math.cos(a+angle)-Math.cos(a)),y=1.37*(Math.sin(a+angle)-Math.sin(a));
      A.pose(m,{offset:[x,y,0]});
    });
  },
  beachumbrella: A => t => A.pose(A.part('Canopy'),{axis:[0,1,0],angle:t*.52,offset:[0,.06*pulse(t),0]}),
  beachchair: lift,
  surfboard: A => t => A.pose(A.whole,{axis:[0,0,1],angle:.11*sin(t*2.2),offset:[0,.1*pulse(t),0]}),
  jetski: A => t => A.pose(A.whole,{axis:[1,0,0],angle:.09*sin(t*2),offset:[0,.09*pulse(t),.12*sin(t*2)]}),
  fishingboat: A => t => A.pose(A.whole,{axis:[0,0,1],angle:.07*sin(t*2.1)}),
  telescope: hinge('Tube',[0,1.31,0],[0,0,1],.12),
  kite: A => t => A.pose(A.whole,{axis:[0,0,1],angle:.11*sin(t*2),offset:[0,.22*pulse(t),0]}),
  drone: A => t => {
    A.poseAll(A.parts('Propeller'),{axis:[0,1,0],angle:t*16});
    A.pose(A.whole,{offset:[0,.56*pulse(t),0]});
  },
  airplane: A => t => A.pose(A.whole,{axis:[1,0,0],angle:.11*sin(t*1.4),offset:[0,.28*pulse(t),.12*sin(t)]}),
  satellite: A => t => A.parts('Solar panel').forEach((m,i)=>A.pose(m,{
    pivot:[i===0?-.49:.49,.72,0],axis:[0,0,1],angle:(i===0?-1:1)*.7*(1-Math.min(1,t/.75)),
  })),
};
