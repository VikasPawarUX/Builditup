// Everyday objects, one per level. Each build(P) lays down the pre-assembled core, then the missing
// parts (see Plan in kit.js). Front of every object faces +z; y is up; units are arbitrary because
// the camera frames each object from its bounding sphere.
//   id     stable identifier (saves, part uids)      bg      background gradient [top, bottom]
//   az/pol starting camera angles                    assist  matching placeholders glow on pick-up
import { objects2 } from './levels2.js';
import { objects3 } from './levels3.js';

const PI = Math.PI;

// ---------- 1. Wooden Chair ----------
const chair = {
  id: 'chair', name: 'Chair', bg: ['#cfe6ff', '#8cc2f7'], tint: 0x6f86c9, az: 0.62,
  build(P) {
    const SEAT = 0xff7a3d, WOOD = 0xffb12e, RAIL = 0xffc23f;
    const legX = 0.8, legZ = 0.74;
    for (const z of [legZ, -legZ]) for (const x of [-legX, legX]) P.part('leg', g => g.rbox(0.3, 1.62, 0.3, x, 0, z, WOOD, { r: 0.08 }), { name: 'Leg' });
    P.part(g => g.rbox(2.05, 0.34, 1.95, 0, 1.6, 0, SEAT, { r: 0.14 }), { name: 'Seat' });
    P.part(g => {
      for (const x of [-legX, legX]) g.rbox(0.28, 1.72, 0.28, x, 1.92, -legZ, WOOD, { r: 0.08 });
      g.rbox(2.12, 0.5, 0.32, 0, 3.3, -legZ, RAIL, { r: 0.15 });
      for (const x of [-0.38, 0, 0.38]) g.rbox(0.2, 1.42, 0.14, x, 1.92, -legZ, WOOD, { r: 0.06 });
    }, { name: 'Backrest' });
  },
};

// ---------- 2. Table ----------
const table = {
  id: 'table', name: 'Table', bg: ['#ffe6d3', '#ffb895'], tint: 0xc4786a, az: 0.55, pol: 1.08,
  build(P) {
    const TOP = 0x4fcfa6, APRON = 0x3bb48c, LEG = 0xffcf5c;
    const lx = 1.42, lz = 0.82;
    for (const x of [-lx, lx]) for (const z of [-lz, lz]) P.part('leg', g => g.rcyl(0.14, 1.92, x, 0, z, LEG, { top: 0.19, b: 0.06 }), { name: 'Leg' });
    P.part(g => {
      for (const z of [-lz, lz]) g.rbox(2.6, 0.3, 0.12, 0, 1.62, z, APRON, { r: 0.05 });
      for (const x of [-lx, lx]) g.rbox(0.12, 0.3, 1.36, x, 1.62, 0, APRON, { r: 0.05 });
    }, { name: 'Apron' });
    P.part(g => g.rbox(3.6, 0.26, 2.3, 0, 1.92, 0, TOP, { r: 0.12 }), { name: 'Tabletop' });
  },
};

// ---------- 3. Table Lamp ----------
const lamp = {
  id: 'lamp', name: 'Table Lamp', bg: ['#ebe2ff', '#b8a6f2'], tint: 0x7d6ac0, az: 0.45, pol: 1.15,
  build(P) {
    const Y = 0xffc83a, DARK = 0x3d4a6b, BULB = 0xfff4c2, RED = 0xff6b5b;
    const knee = [0.75, 2.05, 0], head = [-0.35, 3.15, 0];
    P.part(g => {
      g.rcyl(1.1, 0.32, 0, 0, 0, Y, { top: 1.0, b: 0.12 });
      g.sph(0.2, 0, 0.42, 0, DARK);
    }, { name: 'Base' });
    P.part(g => {
      g.beam([0, 0.42, 0], knee, 0.2, Y);
      g.sph(0.2, ...knee, DARK);
    }, { name: 'Lower arm' });
    P.part(g => {
      g.beam(knee, head, 0.18, Y);
      g.sph(0.19, ...head, DARK);
    }, { name: 'Upper arm' });
    P.part(g => {
      const prof = [[0.001, 0.08], [0.2, 0.08], [0.26, -0.05], [0.62, -0.68], [0.8, -0.98], [0.82, -1.04], [0.76, -1.04]];
      g.lathe(prof, head[0] - 0.04, head[1] - 0.04, 0, Y, { rz: -0.72, g: 0.1 });
      const dx = -Math.sin(0.72), dy = -Math.cos(0.72);
      g.sph(0.3, head[0] + dx * 0.82, head[1] + dy * 0.82, 0, BULB, { g: 0 });
    }, { name: 'Shade' });
    P.part(g => {
      g.rbox(0.38, 0.18, 0.28, 0.55, 0.28, 0.5, RED, { r: 0.07 });
    }, { name: 'Switch', tol: 1.35 });
  },
};

// Play order. The first few are the simplest builds with the most obvious payoff (a light
// switching on, a clock ringing, toast popping), so a new player gets an "it works!" moment straight away.
const all = [chair, table, lamp, ...objects2, ...objects3];
const OPENERS = ['lamp', 'clock', 'toaster', 'fan', 'skateboard', 'pot', 'headphones', 'chair', 'table', 'mug', 'camera', 'can'];
export const levels = [...OPENERS.map(id => all.find(l => l.id === id)), ...all.filter(l => !OPENERS.includes(l.id))];
