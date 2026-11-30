// Everyday objects, one per level. Each build(P) lays down the pre-assembled core, then the missing
// parts (see Plan in kit.js). Front of every object faces +z; y is up; units are arbitrary because
// the camera frames each object from its bounding sphere.
//   id     stable identifier (saves, part uids)      bg      background gradient [top, bottom]
//   az/pol starting camera angles                    assist  matching placeholders glow on pick-up
import { objects2 } from './levels2.js?v=small-part-closeup';
import { expansionObjects } from './levels-expansion.js?v=resume-next';
import { objects3 } from './levels3.js?v=early-world-camera';

const PI = Math.PI;

// ---------- Vacuum Cleaner ----------
const vacuum = {
  id: 'vacuum', name: 'Vacuum Cleaner', bg: ['#dff5f4', '#9ed8dc'], tint: 0x41899f, az: 0.52, pol: 1.12,
  build(P) {
    const RED = 0xdf4747, CREAM = 0xffe9cc, DARK = 0x324257, METAL = 0xcbd9e9;
    const inlet = [0.95, 0.88, 0.26], handle = [1.9, 2.27, 0.36], neck = [2.85, 0.23, 0.61];
    P.part(g => {
      g.rbox(2.15, 0.83, 1.38, -0.12, 0.29, 0, RED, { r: 0.30 });
      g.rbox(2.01, 0.16, 1.33, -0.12, 0.28, 0, DARK, { r: 0.075 });
      g.rbox(1.35, 0.15, 0.86, -0.32, 1.07, 0, CREAM, { r: 0.07 });
      g.tube([[-0.63, 1.19, 0], [-0.60, 1.43, 0], [-0.05, 1.43, 0], [0, 1.19, 0]], 0.085, DARK);
      g.rcyl(0.15, 0.06, 0.44, 1.10, 0.31, 0xffbc63, { b: 0.025 });
      g.rcyl(0.21, 0.15, ...inlet, DARK, { rz: -PI / 2, b: 0.04 });
    }, { name: 'Body' });
    P.part(g => {
      for (const side of [-1, 1]) g.wheel(0.37, 0.19, -0.74, 0.37, side * 0.72, DARK, CREAM, { ry: PI / 2 });
      g.sph(0.17, 0.66, 0.17, 0, DARK, { s: [1.0, 0.9, 1.1] });
    }, { name: 'Wheels' });
    P.step();
    P.part(g => {
      g.tube([inlet, [1.18, 1.02, 0.29], [1.31, 1.48, 0.28], [1.11, 1.97, 0.20], [1.24, 2.39, 0.20], [1.58, 2.46, 0.26], handle], 0.114, DARK);
      g.rcyl(0.16, 0.22, 1.02, 0.82, 0.26, METAL, { rz: -PI / 2, b: 0.03 });
    }, { name: 'Hose', tol: 1.16 });
    P.part(g => {
      g.beam(handle, neck, 0.090, METAL);
      g.beam(handle, [2.08, 1.89, 0.40], 0.124, DARK);
    }, { name: 'Extension wand', tol: 1.18 });
    P.part(g => {
      g.rbox(0.66, 0.20, 1.14, 2.99, 0, 0.61, DARK, { r: 0.085 });
      g.rbox(0.48, 0.13, 0.88, 2.96, 0.15, 0.61, RED, { r: 0.055 });
      g.sph(0.13, ...neck, DARK);
    }, { name: 'Floor nozzle', tol: 1.20 });
  },
};

// ---------- Fish Tank ----------
const fishTank = {
  id: 'fishtank', name: 'Fish Tank', bg: ['#dbf9ff', '#89ccea'], tint: 0x428dbc, az: 0.55, pol: 1.1,
  build(P) {
    const FRAME = 0x226c9c, WATER = 0x62d9f5, SAND = 0xffcf83, GOLD = 0xff982d;
    P.part(g => g.rbox(3.5, 0.32, 1.95, 0, 0, 0, FRAME, { r: 0.12 }), { name: 'Base' });
    P.part(g => {
      // An open-front cutaway keeps the fish and the attachment points visible.
      g.rbox(3.3, 1.95, 0.12, 0, 0.32, -0.85, WATER, { r: 0.05 });
      g.rbox(3.3, 0.1, 0.16, 0, 1.91, -0.78, 0xb5f4fc, { r: 0.04 });
      for (const x of [-1.65, 1.65]) {
        for (const z of [-0.85, 0.85]) g.rbox(0.11, 1.95, 0.11, x, 0.32, z, FRAME, { r: 0.04 });
        g.rbox(0.12, 0.12, 1.8, x, 2.19, 0, FRAME, { r: 0.04 });
      }
      for (const z of [-0.85, 0.85]) g.rbox(3.35, 0.12, 0.12, 0, 2.19, z, FRAME, { r: 0.04 });
    }, { name: 'Tank frame' });
    P.step();
    P.part(g => {
      g.rbox(3.06, 0.15, 1.6, 0, 0.32, 0, SAND, { r: 0.07 });
      for (const [x, z, color] of [[-1.2, 0.53, 0xe9a771], [-0.64, 0.52, 0xffe0a5], [0, 0.63, 0xf0ad78], [0.65, 0.52, 0xd2a5d0], [1.1, 0.27, 0xffbf72]]) {
        g.sph(0.12, x, 0.45, z, color, { s: [1.3, 0.52, 1] });
      }
    }, { name: 'Gravel' });
    P.part(g => {
      g.sph(0.24, -0.99, 0.54, 0.05, 0xa78dcc, { s: [1, 0.55, 0.75] });
      for (const [x, y, angle, color] of [[-1.17, 0.92, 0.35, 0x32ce75], [-0.99, 1.02, 0, 0x1cb88d], [-0.81, 0.88, -0.38, 0x79d964]]) {
        g.sph(0.25, x, y, 0.02, color, { s: [0.49, 1.75, 0.42], rz: angle });
      }
    }, { name: 'Aquarium plant' });
    P.part(g => {
      const x = 0.44, y = 1.25, z = 0.26;
      g.sph(0.32, x, y, z, GOLD, { s: [1.45, 0.94, 0.63] });
      g.prism([[0, 0], [-0.48, 0.27], [-0.39, 0], [-0.48, -0.27]], 0.13, x - 0.34, y, z, 0xff7040, { bevel: 0.035 });
      g.sph(0.16, x - 0.03, y + 0.25, z, 0xff7040, { s: [1.2, 0.62, 0.48], rz: 0.35 });
      g.sph(0.095, x + 0.24, y + 0.075, z + 0.15, 0xfffae9);
      g.sph(0.05, x + 0.27, y + 0.08, z + 0.22, 0x233653);
      g.sph(0.12, x - 0.09, y - 0.07, z + 0.15, 0xffbc4e, { s: [1.25, 0.54, 0.5], rz: 0.5 });
    }, { name: 'Goldfish', tol: 1.2 });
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
      g.rbox(0.38, 0.18, 0.28, 0.55, 0.28, 0.5, RED, { r: 0.07 });
    }, { name: 'Switch', tol: 1.35 });
    P.step();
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
  },
};

// Play order follows the chapters (see chapters.js): ten worlds of five objects, built in turn.
import { chapters } from './chapters.js?v=resume-next';
const all = [vacuum, fishTank, lamp, ...objects2, ...objects3, ...expansionObjects];
export const levels = chapters.flatMap(c => c.objects.map(id => all.find(l => l.id === id)));
if (levels.length !== all.length || levels.some(l => !l)) console.warn('chapters.js does not list every object exactly once');
