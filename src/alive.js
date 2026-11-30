import { expansionAnimations } from './alive-expansion.js?v=resume-next';
// Post-assembly animations: once the last part clicks in, each object shows what it does —
// the lamp switches on, the toaster pops, the fan spins, vehicles drive. One small function per
// object (keyed by level id) gets a toolkit `A` and returns `t => { ... }`, called every frame with the
// seconds since completion. Positions are in the object's own modelling coordinates (as in levels*.js).
import { THREE, Plan, softDot } from './kit.js?v=release-check';
import { completionSfxTrack, lampSwitchTimes } from './completion-sfx.js?v=resume-next';

const PI = Math.PI, TAU = PI * 2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max;
const clamp01 = x => max(0, min(1, x));
// glows and light beams are drawn after the empty silhouettes and skip their pixels (see ghostMaterial),
// so a neighbour's light never tints an unbuilt object
function overSilhouettes(o) {
  o.renderOrder = 3;
  Object.assign(o.material, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.KeepStencilOp });
}
const smooth = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
const ease = (a, b, t) => smooth((t - a) / (b - a));          // 0 → 1 between times a and b

// ---------- shared textures ----------
const tex = {};
function canvasTex(key, draw) {
  if (tex[key]) return tex[key];
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  draw(c.getContext('2d'));
  return (tex[key] = new THREE.CanvasTexture(c));
}
const glowTex = () => (tex.glow ||= softDot([255, 255, 255], d => d < 0.25 ? 1 - 0.8 * d : 0.8 * Math.pow((1 - d) / 0.75, 1.8)));
const glyphTex = ch => canvasTex('g' + ch, x => {
  x.font = 'bold 100px "Fredoka", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 14; x.strokeStyle = '#fff'; x.strokeText(ch, 64, 70);
  x.fillStyle = '#fff'; x.fillText(ch, 64, 70);
});

const puffGeo = new THREE.IcosahedronGeometry(1, 2);

export function startAlive(engine, def, { sound = false, duration, complete } = {}) {
  if (!ANIM[def.id]) return false;
  if (engine.fxGroup) engine.root.remove(engine.fxGroup);
  const size = engine.size ? Math.max(engine.size.x, engine.size.y, engine.size.z) : 3;
  const live = createAlive({ obj: engine.obj, slots: engine.slots, root: engine.root, size, mat: engine.mat }, def);
  engine.fxGroup = live.layer;
  engine.disposeAliveMaterials = live.dispose;
  const playCues = sound ? completionSfxTrack(def.id, duration) : null;
  let t = 0;
  engine.alive = dt => {
    t += dt;
    live.update(t); playCues?.(t); live.step(dt);
    if (complete && t >= duration) {
      engine.alive = null;
      queueMicrotask(complete);
    }
  };
  return true;
}

// does this object have a completion animation?
export const hasAlive = id => !!ANIM[id];

// The animation itself, for any object made of named part meshes: `obj` holds the parts (in the
// object's own modelling coordinates), `root` holds the particle layer. Used by the level (above) and
// by finished objects in their world, which keep performing it on a loop.
export function createAlive({ obj, slots, root, size, mat }, def) {
  const setup = ANIM[def.id];
  const fx = [];
  // particles live in their own layer beside the object, not inside it: once released, a water drop
  // or a puff of steam keeps falling or rising on its own instead of swinging along as the object moves
  const layer = new THREE.Group();
  root.add(layer);
  const toLayer = p => { obj.updateWorldMatrix(true, false); return layer.worldToLocal(obj.localToWorld(p)); };
  const base = m => (m.userData.base ||= { p: m.position.clone(), q: m.quaternion.clone() });
  const q = new THREE.Quaternion();

  const A = {
    part: n => slots.find(s => s.name === n)?.mesh,
    parts: (...names) => slots.filter(s => names.includes(s.name)).map(s => s.mesh),
    whole: obj,
    // set a mesh (or the whole object) to: rotated `angle` about `axis` through `pivot`, then moved by `offset`
    pose(m, { pivot, axis = [0, 1, 0], angle = 0, offset = [0, 0, 0] } = {}) {
      if (!m) return;
      const b = base(m);
      q.setFromAxisAngle(V(...axis).normalize(), angle);
      m.quaternion.copy(q).multiply(b.q);
      const piv = pivot ? V(...pivot) : null;
      if (m === obj) {        // pivot is in the object's own coordinates
        m.position.copy(b.p);
        if (piv) m.position.add(piv.clone().sub(piv.clone().applyQuaternion(q)));
      } else {
        const p = piv || b.p;
        m.position.copy(b.p).sub(p).applyQuaternion(q).add(p);
      }
      m.position.add(V(...offset));
    },
    poseAll(ms, o) { for (const m of ms) A.pose(m, o); },
    spin(m, axis, angle) { A.pose(m, { axis, angle }); },
    // a soft additive glow (lamp bulbs, flames, siren lights); .set(0..1) dims it
    glow(pos, color, s = 0.8) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, depthWrite: false, blending: THREE.NormalBlending }));
      sp.position.set(...pos); sp.scale.setScalar(s); sp.material.opacity = 0;
      overSilhouettes(sp);
      obj.add(sp);
      return { sprite: sp, set(v, k = 1) { sp.material.opacity = clamp01(v); sp.scale.setScalar(s * k); }, color(c) { sp.material.color.set(c); } };
    },
    // a flat panel that can change colour (TV and arcade screens)
    panel(pos, w, h, color, o = {}) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0 }));
      m.position.set(...pos); if (o.rx) m.rotation.x = o.rx;
      obj.add(m);
      return m;
    },
    // particles: puff (steam / smoke), note, heart, drop, bubble, flame, ball
    emit(kind, pos, o = {}) {
      let m, life = o.life ?? 1.6;
      const v = V(...(o.v || [0, 0, 0])), s0 = (o.size ?? 0.18) * size / 3;
      if (kind === 'note' || kind === 'heart') {
        m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glyphTex(kind === 'note' ? (Math.random() < 0.5 ? '♪' : '♫') : '♥'), color: o.color ?? (kind === 'note' ? 0x4a5bd6 : 0xff5a8a), transparent: true, depthWrite: false }));
        if (!o.v) v.set((Math.random() - 0.5) * 0.4, 0.9, 0);
      } else if (kind === 'flame') {
        m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: o.color ?? 0xff9a3c, transparent: true, depthWrite: false, blending: THREE.NormalBlending }));
        life = o.life ?? 0.5;
      } else {
        const col = o.color ?? { puff: 0xffffff, drop: 0x5ab8f0, bubble: 0xbfe9ff, ball: 0xff5a5f }[kind];
        m = new THREE.Mesh(puffGeo, new THREE.MeshLambertMaterial({ color: col, transparent: true, opacity: kind === 'bubble' ? 0.6 : 0.95, emissive: kind === 'puff' ? 0x444a55 : 0x000000 }));
        if (kind === 'puff' && !o.v) v.set((Math.random() - 0.5) * 0.15, 0.7, (Math.random() - 0.5) * 0.15);
        if (kind === 'bubble' && !o.v) v.set(0, 0.8, 0);
      }
      // `pos` and `v` are given in the object's own coordinates (as it is posed right now)
      m.position.copy(toLayer(V(...pos)));
      v.applyQuaternion(obj.quaternion);
      m.scale.setScalar(s0);
      layer.add(m);
      fx.push({ m, kind, v, t: 0, life, s0, ph: Math.random() * TAU, floor: o.floor ?? null   /* height above the ground the object stands on */ });
    },
    // fires once every `every` seconds (returns true on those frames)
    every(every, offset = 0) { let n = -1; return t => { const k = Math.floor((t - offset) / every); if (t >= offset && k > n) { n = k; return true; } return false; }; },
    // a solid mesh in the object's own material, for pieces that only exist while animating
    mesh(geometry) {
      const m = new THREE.Mesh(geometry, mat);
      m.castShadow = m.receiveShadow = true;
      obj.add(m);
      return m;
    },
    size,
  };

  function stepFx(dt) {
    for (let i = fx.length - 1; i >= 0; i--) {
      const p = fx[i];
      p.t += dt;
      const k = p.t / p.life;
      if (p.kind === 'drop' || p.kind === 'ball') p.v.y -= 9 * dt * size / 3;
      if (p.kind === 'drop' && p.floor != null && p.m.position.y < p.floor && p.v.y < 0) { p.v.set(p.v.x * 0.2, 0, p.v.z * 0.2); p.t = Math.max(p.t, p.life - 0.2); p.s0 *= 1.6; }   // splash
      if (p.kind === 'ball' && p.floor != null && p.m.position.y < p.floor && p.v.y < 0) { p.v.y *= -0.45; p.v.x *= 0.7; p.v.z *= 0.7; }
      p.m.position.addScaledVector(p.v, dt);
      if (p.kind === 'note' || p.kind === 'heart' || p.kind === 'bubble') p.m.position.x += sin(p.t * 6 + p.ph) * 0.004 * size;
      const grow = p.kind === 'puff' ? 1 + k * 1.8 : p.kind === 'flame' ? 1 - k * 0.7 : p.kind === 'bubble' ? 1 + k * 0.5 : 1;
      p.m.scale.setScalar(p.s0 * grow);
      p.m.material.opacity = (p.kind === 'bubble' ? 0.6 : 1) * min(1, p.t * 8) * (1 - smooth((k - 0.6) / 0.4));
      if (p.t >= p.life) { layer.remove(p.m); p.m.material.dispose(); fx.splice(i, 1); }
    }
  }

  // Keep each axle a single draggable piece. Display separate tyres only while animating.
  const solidAxles = def.buildAnimatedAxles ? A.parts('Wheels') : [];
  const animatedAxles = [];
  if (solidAxles.length) {
    const plan = new Plan(def.tint);
    def.buildAnimatedAxles(plan);
    for (const { geo, name } of plan.steps.flat()) {
      geo.computeBoundingBox();
      const center = geo.boundingBox.getCenter(V());
      geo.translate(-center.x, -center.y, -center.z);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(center);
      mesh.castShadow = mesh.receiveShadow = true;
      obj.add(mesh);
      animatedAxles.push({ name, mesh });
    }
    slots = [...slots, ...animatedAxles];
    for (const mesh of solidAxles) mesh.visible = false;
  }

  const existingChildren = new Set(obj.children);
  const update = setup(A);
  const addedChildren = obj.children.filter(child => !existingChildren.has(child));
  const dispose = () => {
    for (const { mesh } of animatedAxles) {
      obj.remove(mesh);
      mesh.geometry.dispose();
    }
    for (const mesh of solidAxles) mesh.visible = true;
    for (const particle of layer.children) particle.material.dispose();
    for (const child of addedChildren) {
      if (child.material && child.material !== mat) child.material.dispose();
    }
  };
  return { layer, update, step: stepFx, dispose };
}

// ---------- reusable behaviours ----------
// vehicles: roll forward and back along +x, every wheel turning to match; wheels = [[part name, radius], …]
const drive = (A, wheels, { dist = 0.7, speed = 1.1, along = 'x', bounce = 0 } = {}) => {
  const ws = wheels.flatMap(([n, r]) => A.parts(n).map(m => [m, r]));
  return t => {
    const d = dist * sin(t * speed);
    const off = along === 'x' ? [d, abs(sin(t * 9)) * bounce, 0] : [0, abs(sin(t * 9)) * bounce, d];
    A.pose(A.whole, { offset: off });
    for (const [m, r] of ws) along === 'x' ? A.spin(m, [0, 0, 1], -d / r) : A.spin(m, [1, 0, 0], d / r);
  };
};
// a happy little double hop with a squash, then a rest (furniture and toys)
const hop = (A, h = 0.3, period = 2.4) => t => {
  const c = t % period;
  const y = c < 1.2 ? abs(sin(c * PI / 0.6)) * h * (1 - c / 1.6) : 0;
  A.pose(A.whole, { offset: [0, y * A.size / 3, 0] });
};
// rock to and fro about a pivot
const rock = (A, pivot, axis, amp, speed = 1.6) => t => A.pose(A.whole, { pivot, axis, angle: amp * sin(t * speed) });

// ---------- one animation per object ----------
const ANIM = {
  ...expansionAnimations,
  vacuum: A => {
    const dust = A.every(0.42, 0.18);
    return t => {
      A.pose(A.whole, { offset: [0.26 * sin(t * 3) * ease(0, 0.25, t), 0, 0] });
      if (dust(t)) A.emit('puff', [3.35, 0.12, 0.55], { color: 0xe8d5bc, size: 0.085, life: 0.32, v: [-0.9, 0.05, 0] });
    };
  },
  fishtank: A => {
    const fish = A.part('Goldfish');
    const bubbles = A.every(0.55);
    return t => {
      const x = 0.22 * sin(t * 1.8), y = 0.09 * sin(t * 2.6);
      A.pose(fish, { offset: [x, y, 0], axis: [0, 1, 0], angle: 0.23 * sin(t * 4) });
      if (bubbles(t)) A.emit('bubble', [0.82 + x, 1.4 + y, 0.28], { size: 0.055, life: 0.72 });
    };
  },

  lamp: A => {
    const button = A.part('Switch');
    const bulb = A.glow([-0.89, 2.53, 0.05], 0xfff0a0, 1.65);
    const pool = A.glow([-1.55, 1.75, 0], 0xfff1b8, 2.1);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.6, 32, 1, true).translate(0, -0.8, 0),
      new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    overSilhouettes(cone);
    cone.position.set(-0.62, 2.82, 0);
    cone.quaternion.setFromUnitVectors(V(0, -1, 0), V(-sin(0.72), -cos(0.72), 0));
    A.whole.add(cone);
    const [firstOn, off, finalOn] = lampSwitchTimes;
    return t => {
      const press = lampSwitchTimes.reduce((depth, at) => depth + ease(at - 0.06, at, t) - ease(at, at + 0.12, t), 0);
      A.pose(button, { offset: [0, -0.07 * press, 0] });
      const on = ease(firstOn, firstOn + 0.09, t) - ease(off, off + 0.06, t)
        + ease(finalOn, finalOn + 0.09, t);
      bulb.set(on);
      pool.set(on * 0.6);
      cone.material.opacity = on * 0.22;
    };
  },
  mug: A => { const s = A.every(0.45); return t => { if (s(t)) A.emit('puff', [(Math.random() - 0.5) * 0.6, 1.8, (Math.random() - 0.5) * 0.4], { size: 0.12, life: 1.8, v: [0, 0.6, 0] }); }; },
  clock: A => {
    const hand = A.part('Minute hand'), bells = A.parts('Bell'), note = A.every(0.35);
    return t => {
      A.pose(hand, { pivot: [0, 1.45, 0.47], axis: [0, 0, 1], angle: -t * 4 });
      const ringing = (t % 3) < 1.3;
      A.pose(A.whole, { pivot: [0, 0, 0], axis: [0, 0, 1], angle: ringing ? 0.06 * sin(t * 55) : 0 });
      bells.forEach((b, i) => A.pose(b, { axis: [0, 0, 1], angle: ringing ? 0.15 * sin(t * 70 + i * PI) : 0 }));
      if (ringing && note(t)) A.emit('note', [(Math.random() - 0.5) * 2, 3.1, 0.3]);
    };
  },
  can: A => {
    const drip = A.every(0.05);
    const tip = [2.11, 2.05, 0], axis = [Math.sin(0.55), Math.cos(0.55)];   // the sprinkler rose and the way it faces
    return t => {
      const c = t % 4.4, tilt = ease(0.2, 1.0, c) - ease(3.2, 4.0, c);
      A.pose(A.whole, { pivot: [0.5, 0, 0], axis: [0, 0, 1], angle: -0.5 * tilt });
      if (tilt > 0.85 && drip(t)) {
        const k = (Math.random() - 0.5) * 0.5;   // spread across the face of the rose
        A.emit('drop', [tip[0] + axis[1] * k, tip[1] - axis[0] * k, (Math.random() - 0.5) * 0.4], { v: [axis[0] * 0.55, axis[1] * 0.4, (Math.random() - 0.5) * 0.25], size: 0.065, life: 1.6, floor: 0.03 });
      }
    };
  },
  pot: A => {
    const top = A.parts('Stem', 'Leaves', 'Bloom'), bloom = A.part('Bloom'), heart = A.every(1.8, 0.8);
    return t => {
      A.poseAll(top, { pivot: [0, 1.38, 0], axis: [0, 0, 1], angle: 0.12 * sin(t * 2) });
      A.pose(bloom, { pivot: [0, 1.38, 0], axis: [0, 0, 1], angle: 0.12 * sin(t * 2), offset: [0, 0.05 * abs(sin(t * 2)), 0] });
      if (heart(t)) A.emit('heart', [0.1, 3.6, 0.2], { color: 0xff6fa8 });
    };
  },
  toaster: A => {
    const lever = A.part('Lever'), toast = A.parts('Toast');
    return t => {
      const c = t % 3.6, down = ease(0.2, 0.5, c) - ease(1.6, 1.7, c);
      const pop = c > 1.6 ? max(0, 1.1 * sin(min(PI, (c - 1.6) * 3.2))) : 0;   // fly up, fall back
      A.pose(lever, { offset: [0, -0.5 * down, 0] });
      toast.forEach((m, i) => A.pose(m, { offset: [0, -0.75 * down + pop * (1 - 0.15 * i), 0], axis: [1, 0, 0], angle: pop * 0.15 * (i ? -1 : 1) }));
    };
  },
  fan: A => {
    const blades = A.part('Blades'), breeze = A.every(0.25);
    return t => {
      A.pose(blades, { pivot: [0, 2.3, 0.52], axis: [0, 0, 1], angle: -t * 14 * ease(0, 1, t) });
      if (breeze(t)) A.emit('puff', [(Math.random() - 0.5) * 1.4, 2.3 + (Math.random() - 0.5) * 1.2, 0.9], { v: [0, 0, 1.6], size: 0.07, life: 0.9, color: 0xdff3ff });
    };
  },
  headphones: A => { const n = A.every(0.4); let side = 1; return t => { A.pose(A.whole, { offset: [0, 0.12 * abs(sin(t * 5)), 0] }); if (n(t)) { side = -side; A.emit('note', [side * 1.7, 1.4, 0]); } }; },
  camera: A => {
    const lens = A.part('Lens'), shutter = A.part('Shutter'), flash = A.glow([-0.85, 1.72, 0.35], 0xffffff, 3.5);
    return t => {
      const c = t % 2.6;
      A.pose(lens, { offset: [0, 0, 0.28 * (ease(0.1, 0.6, c) - ease(2.0, 2.4, c))] });
      A.pose(shutter, { offset: [0, -0.06 * (ease(0.9, 1.0, c) - ease(1.1, 1.2, c)), 0] });
      flash.set(c > 1.0 ? max(0, 1 - (c - 1.0) * 3) : 0, 1 + (c > 1 ? (c - 1) : 0));
    };
  },
  mountainboard: A => {
    const tyres = A.parts('Wheel');
    let lastDust = -1;
    return t => {
      const cycle = Math.floor(t / 3.6);
      const phase = t - cycle * 3.6;
      const flight = clamp01((phase - .58) / 1.32);
      const height = 1.08 * sin(PI * flight) ** 1.35;
      const spin = TAU * smooth(flight);
      const travel = .37 * sin(PI * flight) ** 2;
      A.pose(A.whole, { axis: [0, 1, 0], angle: spin, offset: [travel, height, 0] });
      for (const tyre of tyres) A.spin(tyre, [0, 0, 1], -2 * TAU * smooth(flight));
      if (phase >= 1.9 && lastDust !== cycle) {
        lastDust = cycle;
        for (const side of [-1, 1]) {
          A.emit('puff', [1.12 * side, .12, .65], { color: 0xd4bc9d, size: .13, life: .47, v: [.48 * side, .38, .42] });
        }
      }
    };
  },
  guitar: A => {
    const strings = A.part('Strings'), n = A.every(0.3);
    return t => {
      const c = t % 1.6, buzz = max(0, 1 - c * 1.5);
      if (strings) strings.scale.x = 1 + 2.5 * buzz * sin(t * 90);
      A.pose(A.whole, { pivot: [0, 0, 0], axis: [0, 0, 1], angle: 0.05 * sin(t * 3) });
      if (n(t)) A.emit('note', [0.4 + Math.random() * 0.6, 2.5, 0.4], { color: 0xff7a3c });
    };
  },
  radio: A => {
    const ant = A.part('Antenna'), knobs = A.parts('Knob'), n = A.every(0.45);
    return t => {
      A.pose(A.whole, { offset: [0, 0.07 * abs(sin(t * 5.5)), 0] });
      A.pose(ant, { pivot: [1.1, 2.0, -0.32], axis: [0, 0, 1], angle: 0.18 * sin(t * 4) });
      knobs.forEach((k, i) => A.spin(k, [0, 0, 1], sin(t * 1.5 + i) * 1.2));
      if (n(t)) A.emit('note', [-0.66 + (Math.random() - 0.5) * 0.8, 1.6, 0.7], { color: [0xff5a5f, 0x3d9bff, 0x4cd282][Math.floor(t * 2) % 3] });
    };
  },
  tv: A => {
    const screen = A.panel([-0.3, 2.0, 0.935], 1.5, 1.2, 0x8fe3ff), ant = A.part('Antenna');
    const cols = [0x8fe3ff, 0xffd23f, 0xff8fb1, 0x7ee08f, 0xb49cff];
    return t => {
      screen.material.opacity = ease(0.1, 0.4, t) * (t < 0.6 ? abs(sin(t * 30)) : 0.92);
      screen.material.color.set(cols[Math.floor(t * 1.5) % cols.length]);
      A.pose(ant, { pivot: [0, 3.1, -0.1], axis: [0, 0, 1], angle: 0.15 * sin(t * 2.5) });
    };
  },
  cart: A => drive(A, [['Wheel', 0.16]], { dist: 0.6 }),
  scooter: A => drive(A, [['Wheel', 0.4]], { dist: 0.8 }),
  bicycle: A => {
    const d = drive(A, [['Wheel', 0.8]], { dist: 0.8 }), pedals = A.part('Pedals');
    return t => { d(t); A.pose(pedals, { pivot: [-0.05, 0.85, 0], axis: [0, 0, 1], angle: -0.8 * sin(t * 1.1) / 0.3 }); };
  },
  phone: A => {
    const hand = A.part('Handset'), n = A.every(0.3);
    return t => {
      const ring = (t % 2.6) < 1.4;
      A.pose(A.whole, { pivot: [0, 0, 0], axis: [0, 0, 1], angle: ring ? 0.04 * sin(t * 50) : 0 });
      A.pose(hand, { offset: [0, ring ? 0.18 * abs(sin(t * 22)) : 0, 0] });
      if (ring && n(t)) A.emit('note', [(Math.random() < 0.5 ? -1.6 : 1.6), 2.2, 0], { color: 0xe8423f });
    };
  },
  robot: A => {
    const arms = A.parts('Arm'), head = A.parts('Head', 'Antenna & ears'), eye = A.glow([0, 4.6, 0], 0xff4f5e, 1.2);
    return t => {
      arms.forEach((a, i) => { const s = i ? 1 : -1; A.pose(a, { pivot: [s * 1.0, 2.75, 0], axis: [0, 0, 1], angle: s * (i ? 2.3 + 0.35 * sin(t * 8) : 0.25 * sin(t * 2)) * ease(0, 0.6, t) }); });
      A.poseAll(head, { pivot: [0, 3.0, 0], axis: [0, 1, 0], angle: 0.4 * sin(t * 1.5) });
      eye.set(0.5 + 0.5 * (sin(t * 6) > 0 ? 1 : 0));
      A.pose(A.whole, { offset: [0, 0.08 * abs(sin(t * 4)), 0] });
    };
  },
  racer: A => { const d = drive(A, [['Wheel', 0.46]], { dist: 1.0, speed: 1.8 }), p = A.every(0.15); return t => { d(t); if (p(t)) A.emit('puff', [-2.2, 0.7, 0], { v: [-0.8, 0.3, 0], size: 0.1, life: 0.9, color: 0xdde2ee }); }; },
  helicopter: A => {
    const rotor = A.part('Main rotor'), tail = A.part('Tail rotor');
    return t => {
      const spin = ease(0, 1.5, t);
      A.pose(rotor, { pivot: [0.25, 2.9, 0], axis: [0, 1, 0], angle: t * 16 * spin });
      A.pose(tail, { pivot: [-3.32, 2.12, 0.24], axis: [0, 0, 1], angle: t * 22 * spin });
      const lift = ease(1.2, 2.4, t);
      A.pose(A.whole, { pivot: [0, 1, 0], axis: [1, 0, 0], angle: 0.05 * sin(t * 1.3) * lift, offset: [0, (0.35 + 0.1 * sin(t * 1.6)) * lift, 0] });
    };
  },
  icecream: A => { const d = drive(A, [['Wheel', 0.46]], { dist: 0.7, bounce: 0.03 }), n = A.every(0.5); return t => { d(t); if (n(t)) A.emit('note', [-0.6, 4.4, 0.5], { color: 0xff6fa8 }); }; },
  camper: A => drive(A, [['Wheel', 0.46]], { dist: 0.7, bounce: 0.03 }),

  duck: A => { const b = A.every(0.6); return t => { A.pose(A.whole, { pivot: [0, 0, 0], axis: [0, 0, 1], angle: 0.08 * sin(t * 2.2), offset: [0, 0.1 * sin(t * 2.2 + 1), 0] }); if (b(t)) A.emit('bubble', [(Math.random() - 0.5) * 2, 0.3, 1.0], { size: 0.08 }); }; },
  coffee: A => {
    const drip = A.every(0.22), steam = A.every(0.3), buttons = A.part('Buttons'), cup = A.part('Cup');
    return t => {
      const c = t % 5, brewing = c > 0.5 && c < 3.4;
      A.pose(buttons, { offset: [0, 0, c > 0.3 && c < 0.55 ? -0.04 : 0] });
      A.pose(A.whole, { offset: [brewing ? 0.01 * sin(t * 50) : 0, 0, 0] });
      if (brewing && drip(t)) A.emit('drop', [0, 2.1, 0.4], { color: 0x7a4a2c, size: 0.06, life: 0.5, v: [0, -2.2, 0] });
      if (c > 3.6 && steam(t)) A.emit('puff', [0, 1.05, 0.4], { size: 0.1, life: 1.4, v: [0, 0.6, 0] });
      A.pose(cup, { offset: [0, c > 3.6 && c < 4.6 ? 0.04 * Math.max(0, sin((c - 3.6) * PI * 2)) : 0, 0] });
      if (c > 3.9 && c < 3.95) A.emit('heart', [0, 1.6, 0.6]);
    };
  },
  fridge: A => {
    const freezer = [A.part('Freezer door')], lower = [A.part('Fridge door')];
    // These tray pieces span both doors. Split their triangles at the door seam for playback.
    for (const mesh of A.parts('Magnets', 'Handles')) {
      const position = mesh.geometry.getAttribute('position');
      const upperTriangles = [], lowerTriangles = [];
      for (let i = 0; i < position.count; i += 3) {
        const y = mesh.position.y + position.getY(i);
        (y >= 2.10 ? upperTriangles : lowerTriangles).push(i, i + 1, i + 2);
      }
      mesh.visible = false;
      for (const [door, triangles] of [[freezer, upperTriangles], [lower, lowerTriangles]]) {
        const trim = mesh.clone();
        trim.geometry = mesh.geometry.clone().setIndex(triangles);
        trim.visible = true;
        A.whole.add(trim);
        door.push(trim);
      }
    }
    const pivot = [-0.77, 0, 0.78], axis = [0, 1, 0];
    const light = A.glow([0, 1.2, 0.75], 0xfff6c8, 2.2), chill = A.every(0.2), heart = A.every(5, 2.4);
    return t => {
      const c = t % 5, open = ease(0.6, 1.1, c) - ease(2.6, 3.0, c);   // the big door swings open, then shuts
      A.poseAll(lower, { pivot, axis, angle: -1.1 * open });
      A.poseAll(freezer, { pivot, axis, angle: 0.08 * Math.max(0, sin(t * 9)) * (c > 3.0 && c < 3.4 ? 1 : 0) });
      light.set(open * 0.85);
      if (open > 0.5 && chill(t)) A.emit('puff', [(Math.random() - 0.3) * 1.2, 0.4 + Math.random() * 1.4, 1.0], { size: 0.08, life: 1.0, v: [0.1, -0.15, 0.5] });
      if (heart(t)) A.emit('heart', [0, 4.1, 0]);
    };
  },
  cake: A => {
    const flame = A.glow([0, 2.8, 0], 0xffb52e, 0.9), h = hop(A, 0.22, 2.6), heart = A.every(0.6);
    return t => {
      h(t);
      flame.set(0.85 + 0.15 * sin(t * 17), 1 + 0.15 * sin(t * 13));
      if (heart(t)) A.emit(Math.random() < 0.5 ? 'heart' : 'note', [(Math.random() - 0.5) * 2.4, 3.1, (Math.random() - 0.5) * 1.4], { color: [0xff6fa8, 0xa46bff, 0x3d9bff][Math.floor(t * 3) % 3] });
    };
  },
  sewing: A => {
    const needle = A.part('Needle'), wheel = A.part('Hand wheel'), fabric = A.part('Fabric'), spool = A.part('Spool');
    return t => {
      A.pose(needle, { offset: [0, 0.12 * sin(t * 18), 0] });
      A.spin(wheel, [1, 0, 0], -t * 9);
      A.spin(spool, [0, 1, 0], t * 6);
      A.pose(fabric, { offset: [-0.25 * ((t * 0.25) % 1), 0, 0] });
    };
  },
  rockinghorse: A => rock(A, [0, 2.32, 0], [0, 0, 1], 0.22, 2.2),
  typewriter: A => {
    const carriage = A.parts('Roller', 'Paper'), keys = A.part('Keys'), ding = A.every(4, 3.4);
    return t => {
      const c = t % 4, x = c < 3.2 ? -Math.floor(c * 5) * 0.06 : -0.96 * (1 - ease(3.3, 3.8, c));
      A.poseAll(carriage, { offset: [x, 0, 0] });
      A.pose(keys, { offset: [0, c < 3.2 ? -0.04 * abs(sin(c * 5 * PI)) : 0, 0] });
      if (ding(t)) A.emit('note', [-1.9, 2.2, -0.2], { color: 0xffb52e });
    };
  },
  balloon: A => {
    const flame = A.glow([0, 2.05, 0], 0xff9a3c, 1.1), bags = A.parts('Sandbag');
    return t => {
      flame.set(0.7 + 0.3 * abs(sin(t * 9)), 1 + 0.25 * abs(sin(t * 7)));
      A.pose(A.whole, { pivot: [0, 3, 0], axis: [0, 0, 1], angle: 0.05 * sin(t * 1.1), offset: [0, 0.35 * ease(0, 2, t) + 0.12 * sin(t * 1.4), 0] });
      bags.forEach((b, i) => A.pose(b, { pivot: [i ? 0.5 : -0.5, 0.66, 0], axis: [0, 0, 1], angle: 0.25 * sin(t * 2 + i) }));
    };
  },
  gumball: A => {
    const crank = A.part('Crank'), out = A.every(3, 1.2), cols = [0xff5a5f, 0xffd23f, 0x3d9bff, 0x4cd282, 0xa46bff];
    return t => {
      const c = t % 3;
      A.pose(crank, { axis: [0, 0, 1], angle: -TAU * ease(0.2, 1.1, c) });
      if (out(t)) A.emit('ball', [0, 0.28, 0.95], { v: [0, 0.4, 1.2], color: cols[Math.floor(t / 3) % cols.length], size: 0.2, life: 1.7, floor: 0.08 });
    };
  },
  sailboat: A => {
    const flag = A.part('Flag');
    return t => {
      A.pose(A.whole, { pivot: [0, 0.3, 0], axis: [1, 0, 0.4], angle: 0.1 * sin(t * 1.6), offset: [0, 0.08 * sin(t * 1.6 + 1), 0] });
      A.pose(flag, { pivot: [0.44, 4.42, 0], axis: [0, 1, 0], angle: 0.4 * sin(t * 8) });
    };
  },
  windmill: A => { const sails = A.parts('Sail'); return t => A.poseAll(sails, { pivot: [0, 2.78, 0.92], axis: [0, 0, 1], angle: -t * 1.8 * ease(0, 1.5, t) }); },
  birdhouse: A => {
    const bird = A.part('Bird'), n = A.every(1.2, 0.4);
    return t => {
      const c = t % 1.2;
      A.pose(bird, { axis: [0, 1, 0], angle: 0.6 * sin(t * 1.7), offset: [0, c < 0.4 ? 0.25 * sin(c / 0.4 * PI) : 0, 0] });
      if (n(t)) A.emit('note', [0.2, 3.2, 1.1], { color: 0x3d9bff });
    };
  },
  tractor: A => { const d = drive(A, [['Big wheel', 0.8], ['Small wheel', 0.45]], { dist: 0.6, speed: 0.9, bounce: 0.04 }), p = A.every(0.3); return t => { d(t); if (p(t)) A.emit('puff', [0.95, 2.65, 0.25], { size: 0.12, color: 0xc9ced9 }); }; },
  firetruck: A => {
    const ladder = A.part('Ladder'), red = A.glow([1.4, 2.6, 0.28], 0xff3b3b, 1.4), blue = A.glow([1.4, 2.6, -0.28], 0x3d9bff, 1.4);
    return t => {
      const on = Math.floor(t * 4) % 2;
      red.set(on ? 1 : 0.15); blue.set(on ? 0.15 : 1);
      A.pose(ladder, { pivot: [-2.1, 2.3, 0], axis: [0, 0, 1], angle: 0.55 * (ease(0.5, 1.8, t % 6) - ease(4.5, 5.6, t % 6)) });
    };
  },
  lighthouse: A => {
    const glow = A.glow([0, 4.55, 0], 0xfff1a6, 2.2);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(0.7, 4, 24, 1, true).translate(0, -2, 0).rotateZ(PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff6c4, transparent: true, opacity: 0, depthWrite: false, blending: THREE.NormalBlending, side: THREE.DoubleSide }));
    beam.position.set(0, 4.55, 0); A.whole.add(beam);
    return t => { const on = ease(0.2, 1, t); glow.set(on * (0.85 + 0.15 * sin(t * 3))); beam.material.opacity = 0.35 * on; beam.rotation.y = t * 1.6; };
  },
  submarine: A => {
    const prop = A.part('Propeller'), b = A.every(0.2), lamp = A.glow([2.35, 1.0, 0], 0xfff1a6, 1.3);
    return t => {
      A.pose(prop, { pivot: [-2.45, 1.0, 0], axis: [1, 0, 0], angle: t * 12 });
      A.pose(A.whole, { pivot: [0, 1, 0], axis: [0, 0, 1], angle: 0.05 * sin(t * 1.2), offset: [0, 0.12 * sin(t * 1.5), 0] });
      lamp.set(0.8 + 0.2 * sin(t * 4));
      if (b(t)) A.emit('bubble', [-2.6, 1.0 + (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4], { size: 0.08, v: [-0.3, 0.7, 0] });
    };
  },
  carousel: A => {
    const top = A.parts('Canopy', 'Trim', 'Lights', 'Flag', 'Centre pole'), horses = A.parts('Horse'), n = A.every(0.6);
    return t => {
      const a = t * 0.9 * ease(0, 1, t);
      A.poseAll(top, { pivot: [0, 0, 0], axis: [0, 1, 0], angle: a });
      horses.forEach((h, i) => A.pose(h, { pivot: [0, 0, 0], axis: [0, 1, 0], angle: a, offset: [0, 0.2 * sin(t * 3 + i * PI / 2), 0] }));
      if (n(t)) A.emit('note', [(Math.random() - 0.5) * 3, 4.1, (Math.random() - 0.5) * 3], { color: 0xff6fa8 });
    };
  },
  rocket: A => {
    const ship = A.parts('Engine', 'Body', 'Stripe', 'Window', 'Fin', 'Nose cone'), flame = A.glow([0, 0.05, 0], 0xff9a3c, 2.6), smoke = A.every(0.08);
    return t => {
      const c = t % 6, burn = ease(0.3, 0.8, c) * (1 - ease(4.6, 5.2, c)), up = 1.6 * (ease(1.0, 2.6, c) - ease(3.6, 5.4, c));
      A.poseAll(ship, { offset: [0, up, 0], axis: [0, 1, 0], angle: 0 });
      flame.sprite.position.y = 0.05 + up; flame.set(burn * (0.8 + 0.2 * sin(t * 30)), 1 + 0.3 * abs(sin(t * 20)));
      if (burn > 0.5 && smoke(t)) A.emit('puff', [(Math.random() - 0.5) * 1.2, 0.25, (Math.random() - 0.5) * 1.2], { size: 0.16, color: 0xe6e8f0, v: [(Math.random() - 0.5) * 1.2, 0.2, (Math.random() - 0.5) * 1.2] });
    };
  },
  biplane: A => {
    const prop = A.part('Propeller');
    return t => {
      A.pose(prop, { pivot: [1.92, 1.05, 0], axis: [1, 0, 0], angle: t * 25 * ease(0, 1, t) });
      const fly = ease(0.8, 2, t);
      A.pose(A.whole, { pivot: [0, 1, 0], axis: [1, 0, 0], angle: 0.12 * sin(t * 1.3) * fly, offset: [0, (0.4 + 0.15 * sin(t * 1.6)) * fly, 0] });
    };
  },
  jukebox: A => {
    const tubes = [[-0.96, 1.4, 0.62], [0.96, 1.4, 0.62]].map(p => A.glow(p, 0xffd23f, 1.6)), arch = A.glow([0, 3.0, 0.6], 0xff9a3c, 2.2), n = A.every(0.4);
    const cols = [0xff5a5f, 0xffd23f, 0x4cd282, 0x3d9bff, 0xa46bff];
    return t => {
      tubes.forEach((g, i) => { g.color(cols[(Math.floor(t * 3) + i * 2) % cols.length]); g.set(0.75 + 0.25 * sin(t * 6 + i)); });
      arch.color(cols[(Math.floor(t * 3) + 1) % cols.length]); arch.set(0.6);
      A.pose(A.whole, { offset: [0, 0.06 * abs(sin(t * 5)), 0] });
      if (n(t)) A.emit('note', [(Math.random() - 0.5) * 2, 3.4, 0.6], { color: cols[Math.floor(t * 2) % cols.length] });
    };
  },
  arcade: A => {
    const screen = A.panel([0, 2.28, 0.37], 1.05, 0.8, 0x3fd6a0), stick = A.part('Joystick'), btn = A.part('Buttons');
    const cols = [0x3fd6a0, 0xff5a8a, 0xffd23f, 0x3d9bff];
    return t => {
      screen.material.opacity = ease(0.1, 0.4, t) * 0.9;
      screen.material.color.set(cols[Math.floor(t * 2.5) % cols.length]);
      A.pose(stick, { pivot: [-0.4, 1.56, 0.5], axis: [1, 0, 1], angle: 0.35 * sin(t * 7) });
      A.pose(btn, { offset: [0, -0.04 * (sin(t * 11) > 0.6 ? 1 : 0), 0] });
    };
  },
  motorcycle: A => {
    const ws = A.parts('Wheel'), p = A.every(0.12);
    return t => {
      const d = 0.8 * sin(t * 1.3), c = t % 4, wheelie = 0.32 * (ease(1.0, 1.5, c) - ease(2.6, 3.2, c));
      A.pose(A.whole, { pivot: [-1.3, 0, 0], axis: [0, 0, 1], angle: wheelie, offset: [d, 0, 0] });
      for (const w of ws) A.spin(w, [0, 0, 1], -d / 0.74);
      if (p(t)) A.emit('puff', [-1.6, 0.75, 0.42], { v: [-0.7, 0.3, 0], size: 0.08, life: 0.8, color: 0xdde2ee });
    };
  },
  bus: A => drive(A, [['Wheel', 0.46]], { dist: 0.6, speed: 0.9, bounce: 0.035 }),
  rover: A => {
    const d = drive(A, [['Wheel', 0.4]], { dist: 0.5, speed: 0.7 }), dish = A.part('Antenna dish'), mast = A.part('Camera mast');
    return t => { d(t); A.pose(dish, { pivot: [-0.8, 2.0, -0.45], axis: [0, 1, 0], angle: t * 1.2 }); A.pose(mast, { pivot: [0.95, 2.0, 0.5], axis: [0, 1, 0], angle: 0.6 * sin(t * 0.9) }); };
  },
  pirateship: A => {
    const ship = engine_ship(A), flag = A.part('Jolly Roger'), boom = A.every(2.5, 1);
    return t => {
      const a = 0.08 * sin(t * 1.4), y = 0.08 * sin(t * 1.4 + 1);
      A.poseAll(ship, { pivot: [0, 0.4, 0], axis: [1, 0, 0.3], angle: a, offset: [0, y, 0] });
      A.pose(flag, { pivot: [0.23, 4.7, 0], axis: [1, 0, 0.3], angle: a, offset: [0, y, 0] });
      if (boom(t)) for (const x of [-0.7, 0.6]) A.emit('puff', [x, 0.9 + y, 1.3], { v: [0, 0.4, 0.9], size: 0.14, life: 1.2, color: 0xe6e8f0 });
    };
  },
};
// every part of the ship except the sea and the flag (the flag gets its own flutter)
function engine_ship(A) { return A.parts('Hull', 'Deck', "Captain's cabin", 'Main mast', 'Fore mast', 'Main sail', 'Fore sail', "Crow's nest", 'Cannon', 'Bowsprit'); }
