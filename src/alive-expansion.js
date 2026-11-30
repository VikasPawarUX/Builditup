// Completion poses for the additional objects, using the existing animation rig and effects.
import { THREE, G } from './kit.js?v=release-check';
import { DRUM, PRINTER, drumStand } from './levels-expansion.js?v=resume-next';
import { drumSolo, printTiming } from './completion-sfx.js?v=resume-next';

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

export const expansionAnimations = {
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
  retrostool: A => t => A.pose(A.part('Seat'),{axis:[0,1,0],angle:t*.65}),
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
  pinball: glow([0,1.53,-.73],0xffe66d),
  kitchentable: lift,
  kettle: puff([1.16,1.28,.03]),
  blender: spin('Blades',[0,1,0],8),
  mixer: spin('Whisk',[0,1,0],6),
  oven: glow([0,.85,.92],0xff9236),
  gardenbench: lift,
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
  postbox: hinge('Door',[-.24,.53,.43],[0,1,0],.42),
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
