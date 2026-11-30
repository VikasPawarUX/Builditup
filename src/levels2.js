// Levels 4–25. Same conventions as levels.js: front faces +z, y up, base-centred primitives.
const PI = Math.PI;
const DARK = 0x323a58, CREAM = 0xfff2dc, WHITE = 0xf7f9ff, SILVER = 0xc9d3e6, TYRE = 0x3a3f58;

// ---------- 4. Coffee Mug ----------
const mug = {
  id: 'mug', name: 'Coffee Mug', bg: ['#dcf7ea', '#99dfc2'], tint: 0x4a9c86, az: 0.75, pol: 1.1,
  build(P) {
    const RED = 0xff5b4f, CORAL = 0xff8a7a, COFFEE = 0x8a5a3c;
    P.part(g => {
      g.lathe([[0.001, 0], [0.82, 0], [0.92, 0.06], [0.95, 0.25], [0.95, 1.78], [0.9, 1.84], [0.84, 1.8], [0.82, 1.6], [0.82, 0.18], [0.001, 0.18]], 0, 0, 0, CREAM, { g: 0.08 });
      for (const y of [0.5, 0.95]) g.cyl(0.958, 0.958, 0.2, 0, y, 0, RED, { open: true, seg: 48 });
    }, { name: 'Mug' });
    P.part(g => g.torus(0.46, 0.13, 0.9, 0.98, 0, CREAM, { rz: -PI / 2 }), { name: 'Handle' });
    P.part(g => g.lathe([[0.001, 0], [1.2, 0], [1.42, 0.1], [1.52, 0.2], [1.46, 0.22], [1.2, 0.14], [0.001, 0.14]], 0, -0.22, 0, CORAL, { g: 0.06 }), { name: 'Saucer' });
    P.part(g => {
      g.cyl(0.83, 0.83, 0.08, 0, 1.46, 0, COFFEE, { seg: 40 });
      g.sph(0.42, 0, 1.54, 0, 0xf3d7b0, { s: [1, 0.08, 1], g: 0 });
    }, { name: 'Coffee', tol: 1.2 });
  },
};

// ---------- 5. Alarm Clock ----------
const clock = {
  id: 'clock', name: 'Alarm Clock', bg: ['#fff4c9', '#ffd47f'], tint: 0xc28a3a, az: 0.4, pol: 1.15,
  dragViewByPart: {
    Foot(open, held) {
      // The feet are interchangeable, so the remaining socket takes priority.
      const target = open.includes(held) ? held : open[0];
      return target ? { yaw: Math.sign(target.mesh.position.x) * 1.15, pitch: 1.42 } : null;
    },
  },
  build(P) {
    const RED = 0xff5a5f, GOLD = 0xffcf45;
    P.part(g => {
      g.rcyl(1.1, 0.8, 0, 1.45, -0.4, RED, { rx: PI / 2, b: 0.22 });
      g.cyl(0.9, 0.9, 0.04, 0, 1.45, 0.38, 0xfff7e8, { rx: PI / 2 });
      for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; g.rbox(i % 3 ? 0.05 : 0.08, i % 3 ? 0.1 : 0.16, 0.03, Math.sin(a) * 0.72, 1.45 + Math.cos(a) * 0.72 - 0.06, 0.42, DARK, { rz: -a, r: 0.015 }); }
      g.rbox(0.08, 0.5, 0.04, 0, 1.45, 0.45, DARK, { r: 0.03, rz: 0.9 });
      g.sph(0.07, 0, 1.45, 0.5, RED);
    }, { name: 'Clock body' });
    for (const s of [-1, 1]) P.part('bell', g => {
      g.beam([s * 0.45, 2.35, 0], [s * 0.6, 2.62, 0], 0.1, SILVER);
      g.dome(0.46, s * 0.66, 2.6, 0, GOLD, { rz: -s * 0.55 });
    }, { name: 'Bell' });
    P.part(g => {
      g.torus(0.42, 0.07, 0, 2.62, -0.18, GOLD);
      g.beam([0, 2.5, 0.05], [0, 3.02, 0.05], 0.08, SILVER);
      g.rbox(0.36, 0.14, 0.14, 0, 3.0, 0.05, GOLD, { r: 0.05 });
    }, { name: 'Hammer & handle' });
    for (const s of [-1, 1]) P.part('foot', g => g.rcyl(0.17, 0.5, s * 0.62, 0, 0, GOLD, { top: 0.11, rz: s * 0.4, b: 0.06 }), { name: 'Foot', tol: 1.2 });
    P.part(g => g.rbox(0.07, 0.66, 0.04, 0, 1.45, 0.47, DARK, { r: 0.03, rz: -2.6 }), { name: 'Minute hand', tol: 1.5 });
  },
};

// ---------- 6. Watering Can ----------
const can = {
  id: 'can', name: 'Watering Can', bg: ['#ffe3ec', '#ffb1c6'], tint: 0xc0607e, az: 0.35, pol: 1.12,
  build(P) {
    const GREEN = 0x3ccf8e, DG = 0x2aae74, Y = 0xffd24a;
    P.part(g => {
      g.rcyl(0.95, 1.55, 0, 0, 0, GREEN, { top: 0.82, b: 0.22 });
      g.rcyl(0.6, 0.1, 0, 1.5, 0, DG, { b: 0.04 });
    }, { name: 'Can' });
    P.part(g => {
      g.tube([[0.72, 0.4, 0], [1.3, 0.85, 0], [1.75, 1.45, 0], [1.95, 1.8, 0]], 0.13, GREEN, { caps: false });
      g.sph(0.13, 0.72, 0.4, 0, GREEN);
    }, { name: 'Spout' });
    P.part(g => {
      g.rcyl(0.17, 0.34, 1.93, 1.76, 0, Y, { top: 0.32, rz: -0.55, b: 0.06 });
    }, { name: 'Sprinkler', tol: 1.3 });
    P.part(g => g.torus(0.66, 0.1, -0.05, 1.55, 0, Y, { s: [1, 1.15, 1] }), { name: 'Top handle' });
    P.part(g => g.torus(0.44, 0.1, -0.92, 0.85, 0, Y, { rz: PI / 2 }), { name: 'Back handle' });
    P.part(g => {
      g.rcyl(0.32, 0.14, 0, 1.6, 0, Y, { b: 0.05 });
      g.sph(0.1, 0, 1.76, 0, Y);
    }, { name: 'Cap', tol: 1.3 });
  },
};

// ---------- 7. Flower Pot ----------
const pot = {
  id: 'pot', name: 'Flower Pot', bg: ['#d8efff', '#9ed0f6'], tint: 0x5a86b8, az: 0.5, pol: 1.15,
  build(P) {
    const TERRA = 0xff8a5c, SOIL = 0x8a5a3c, STEM = 0x46b864, LEAF = 0x6fd36b, PETAL = 0xff6fa8, MID = 0xffd447;
    P.part(g => {
      g.lathe([[0.001, 0], [0.66, 0], [0.72, 0.05], [0.9, 1.15], [1.05, 1.17], [1.08, 1.5], [0.96, 1.53], [0.9, 1.38], [0.001, 1.38]], 0, 0, 0, TERRA, { g: 0.1 });
    }, { name: 'Pot' });
    P.part(g => g.lathe([[0.001, 0], [0.95, 0], [1.12, 0.12], [1.08, 0.18], [0.92, 0.1], [0.001, 0.1]], 0, -0.18, 0, 0xf07048, { g: 0.05 }), { name: 'Saucer' });
    P.part(g => {
      g.cyl(0.92, 0.92, 0.1, 0, 1.3, 0, SOIL, { seg: 40 });
      for (const [x, z] of [[0.3, 0.2], [-0.35, 0.3], [0.1, -0.4], [-0.3, -0.2]]) g.sph(0.18, x, 1.4, z, SOIL, { s: [1, 0.4, 1] });
    }, { name: 'Soil' });
    P.part(g => g.tube([[0, 1.38, 0], [0.12, 1.9, 0], [0.02, 2.5, 0], [0.08, 3.0, 0]], 0.08, STEM), { name: 'Stem' });
    P.part(g => {
      g.sph(0.36, 0.4, 2.05, 0, LEAF, { s: [1.5, 0.28, 0.7], rz: 0.5 });
      g.sph(0.34, -0.33, 2.4, 0, LEAF, { s: [1.5, 0.28, 0.7], rz: -0.5 });
    }, { name: 'Leaves' });
    P.part(g => {
      for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; g.sph(0.3, 0.08 + Math.cos(a) * 0.36, 3.12 + Math.sin(a) * 0.36, 0, PETAL, { s: [1, 0.62, 0.32], rz: a }); }
      g.sph(0.22, 0.08, 3.12, 0.06, MID, { s: [1, 1, 0.7] });
    }, { name: 'Bloom' });
  },
};

// ---------- 8. Toaster ----------
const toaster = {
  id: 'toaster', name: 'Toaster', bg: ['#fff1d6', '#ffcf9e'], tint: 0xbf8a58, az: 0.55, pol: 1.05,
  build(P) {
    const BODY = 0x7fc6ff, BREAD = 0xf6c27a, RED = 0xff6b5b;
    P.part(g => {
      g.rbox(2.4, 1.6, 1.45, 0, 0.14, 0, BODY, { r: 0.4 });
      for (const z of [-0.3, 0.3]) g.rbox(1.6, 0.04, 0.26, 0, 1.73, z, DARK, { r: 0.02 });
      g.rbox(0.06, 0.9, 0.14, 1.2, 0.5, 0, 0x5f9fd8, { r: 0.03 });
    }, { name: 'Toaster body' });
    for (const z of [-0.3, 0.3]) P.part('toast', g => {
      g.rbox(1.36, 1.0, 0.16, 0, 1.22, z, BREAD, { r: 0.07 });
      g.sph(0.36, -0.32, 2.2, z, BREAD, { s: [1.05, 0.5, 0.22] });
      g.sph(0.36, 0.32, 2.2, z, BREAD, { s: [1.05, 0.5, 0.22] });
    }, { name: 'Toast' });
    P.part(g => g.rbox(0.36, 0.16, 0.3, 1.32, 0.95, 0, RED, { r: 0.07 }), { name: 'Lever', tol: 1.3 });
    P.part(g => {
      g.rcyl(0.2, 0.14, 0.72, 0.62, 0.7, CREAM, { rx: PI / 2, b: 0.05 });
      g.rbox(0.05, 0.22, 0.05, 0.72, 0.53, 0.84, RED, { r: 0.02 });
    }, { name: 'Dial', tol: 1.35 });
    P.part(g => g.rbox(2.5, 0.16, 1.55, 0, 0, 0, SILVER, { r: 0.07 }), { name: 'Base' });
  },
};

// ---------- 9. Desk Fan ----------
const fan = {
  id: 'fan', name: 'Desk Fan', bg: ['#ffe6d6', '#ffbf9d'], tint: 0xc27a5e, az: 0.5, pol: 1.12,
  build(P) {
    const BLUE = 0x4aa8ff, BLADE = 0xf3f7ff, Y = 0xffcf45;
    const hy = 2.3;
    P.part(g => {
      g.rcyl(0.95, 0.3, 0, 0, 0, BLUE, { top: 0.82, b: 0.12 });
    }, { name: 'Base' });
    P.part(g => {
      g.rcyl(0.12, 1.75, 0, 0.3, 0, WHITE, { b: 0.04 });
      g.sph(0.2, 0, 2.05, 0, BLUE);
    }, { name: 'Pole' });
    P.part(g => {
      g.sph(0.45, 0, hy, -0.25, BLUE, { s: [1, 1, 1.3] });
      g.rcyl(0.14, 0.18, 0, hy, 0.25, BLUE, { rx: PI / 2, b: 0.04 });
    }, { name: 'Motor' });
    P.part(g => {
      g.sph(0.17, 0, hy, 0.52, Y);
      for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2 + 0.3; g.sph(0.48, Math.cos(a) * 0.52, hy + Math.sin(a) * 0.52, 0.46, BLADE, { s: [1, 0.48, 0.08], rz: a }); }
    }, { name: 'Blades' });
    P.part(g => {
      g.ring(1.08, 0.055, 0, hy, 0.66, WHITE);
      g.ring(0.6, 0.035, 0, hy, 0.7, WHITE);
      for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; g.beam([Math.cos(a) * 0.22, hy + Math.sin(a) * 0.22, 0.72], [Math.cos(a) * 1.08, hy + Math.sin(a) * 1.08, 0.66], 0.04, WHITE, { caps: false }); }
      g.rcyl(0.24, 0.08, 0, hy, 0.68, Y, { rx: PI / 2, b: 0.03 });
    }, { name: 'Front guard' });
    P.part(g => {
      g.ring(1.08, 0.055, 0, hy, 0.25, WHITE);
      for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + PI / 8; g.beam([Math.cos(a) * 0.2, hy + Math.sin(a) * 0.2, 0.12], [Math.cos(a) * 1.08, hy + Math.sin(a) * 1.08, 0.25], 0.04, WHITE, { caps: false }); }
    }, { name: 'Back guard' });
    P.part(g => g.rbox(0.36, 0.12, 0.26, 0.45, 0.3, 0.42, Y, { r: 0.05 }), { name: 'Button', tol: 1.35 });
  },
};

// ---------- 10. Headphones ----------
const phones = {
  id: 'headphones', name: 'Headphones', bg: ['#d4f5f4', '#8ddcdc'], tint: 0x3f9a9a, az: 0.25, pol: 1.15,
  build(P) {
    const CORAL = 0xff6b6b, PAD = 0x3f4566, LIGHT = 0xffcfc4;
    P.part(g => {
      g.torus(1.22, 0.13, 0, 1.55, 0, CORAL);
      for (const s of [-1, 1]) g.rbox(0.18, 0.5, 0.3, s * 1.22, 1.15, 0, LIGHT, { r: 0.07 });
    }, { name: 'Headband' });
    for (const s of [-1, 1]) P.part('cup', g => {
      g.rcyl(0.55, 0.36, s * 1.1, 0.95, 0, CORAL, { rz: -s * PI / 2, b: 0.14 });
      g.rcyl(0.3, 0.06, s * 1.46, 0.95, 0, LIGHT, { rz: -s * PI / 2, b: 0.02 });
    }, { name: 'Ear cup' });
    for (const s of [-1, 1]) P.part('pad', g => g.rcyl(0.5, 0.2, s * 1.12, 0.95, 0, PAD, { rz: s * PI / 2, b: 0.09 }), { name: 'Cushion' });
    P.part(g => g.torus(1.08, 0.12, 0, 1.55, 0, PAD, { arc: PI * 0.5, from: PI * 0.25, s: [1, 1, 1.5] }), { name: 'Head pad' });
  },
};

// ---------- 11. Camera ----------
const camera = {
  id: 'camera', name: 'Camera', bg: ['#fff3c4', '#ffd36e'], tint: 0xc08a32, az: 0.5, pol: 1.08,
  build(P) {
    const BLUE = 0x3a6fd8, RED = 0xff5a5a, GLASS = 0x5b6fb0;
    P.part(g => {
      g.rbox(2.7, 1.0, 1.05, 0, 0, 0, BLUE, { r: 0.24 });
      g.rbox(2.72, 0.66, 1.07, 0, 0.92, 0, CREAM, { r: 0.24 });
    }, { name: 'Body' });
    P.part(g => {
      g.rcyl(0.66, 0.34, 0.15, 0.85, 0.5, CREAM, { rx: PI / 2, b: 0.1 });
      g.rcyl(0.52, 0.22, 0.15, 0.85, 0.82, DARK, { rx: PI / 2, b: 0.06 });
      g.sph(0.36, 0.15, 0.85, 0.98, GLASS, { s: [1, 1, 0.4] });
      g.sph(0.08, 0.27, 0.97, 1.1, WHITE, { s: [1, 1, 0.4] });
    }, { name: 'Lens' });
    P.part(g => {
      g.rbox(0.66, 0.32, 0.44, -0.85, 1.55, 0, CREAM, { r: 0.1 });
      g.rbox(0.5, 0.2, 0.04, -0.85, 1.6, 0.22, 0xfff9d8, { r: 0.04 });
    }, { name: 'Flash' });
    P.part(g => g.rcyl(0.15, 0.16, 0.92, 1.56, 0.2, RED, { b: 0.05 }), { name: 'Shutter', tol: 1.4 });
    P.part(g => g.rcyl(0.26, 0.14, 0.35, 1.56, -0.12, DARK, { b: 0.05 }), { name: 'Dial', tol: 1.3 });
    P.part(g => {
      g.rbox(0.46, 0.32, 0.06, 0.9, 1.12, 0.52, DARK, { r: 0.08 });
      g.rbox(0.3, 0.18, 0.04, 0.9, 1.19, 0.56, GLASS, { r: 0.05 });
    }, { name: 'Viewfinder', tol: 1.3 });
    P.part(g => g.rbox(0.46, 0.86, 0.12, -0.98, 0.12, 0.5, 0x2c3350, { r: 0.06 }), { name: 'Grip' });
  },
};

// ---------- 12. Mountainboard ----------
function buildMountainboardAxles(P, separateTyres = false) {
  for (const [x, colour] of [[1.12, 0xff9e42], [-1.12, 0x528dff]]) {
    const drawTyre = (g, z) => {
      g.wheel(.36, .29, x, .36, z, 0x262d40, colour, { ry: PI / 2, capCol: SILVER });
      for (let i = 0; i < 8; i++) {
        const angle = i * PI / 4;
        g.rbox(.115, .065, .235, x + Math.sin(angle) * .343, .36 + Math.cos(angle) * .343 - .032, z, 0x394359, { rz: -angle, r: .022 });
      }
    };
    P.part(g => {
      g.rbox(.39, .25, .5, x, .61, 0, SILVER, { r: .08 });
      g.beam([x,.36,-.73],[x,.36,.73],.085,SILVER);
      g.rbox(.27, .31, .32, x, .32, 0, SILVER, { r: .065 });
      if (!separateTyres) for (const z of [-.73, .73]) drawTyre(g, z);
    }, { name: 'Wheels', tol: 1.16 });
    if (separateTyres) {
      for (const z of [-.73, .73]) P.part(g => drawTyre(g, z), { name: 'Wheel' });
    }
  }
}

const mountainboard = {
  id: 'mountainboard', name: 'Mountainboard', bg: ['#eaf7ff', '#99c5ed'],
  az: 0.6, pol: 0.96, playMargin: 1.24, dragCloseUp: false,
  dragViewByPart: {
    Wheels: { pitch: 1.36, pan: .18 },
    Strap: { pitch: .73, pan: .16 },
  },
  worldUsesAssemblyGuide: true,
  guideParts: {
    Deck(g) { g.rbox(3.1, .18, 1.03, 0, .85, 0, CREAM, { r: .16 }); },
    'Grip tape'(g) { g.rbox(2.79, .06, .9, 0, 1.027, 0, CREAM, { r: .026 }); },
    Wheels(g, center) {
      const x = center.x;
      g.rbox(.25, .34, .29, x, .52, 0, CREAM, { r: .06 });
      g.rcyl(.083, 1.18, x, .36, -.59, CREAM, { rx: PI / 2, seg: 12 });
      for (const z of [-.73, .73]) {
        g.rcyl(.36, .285, x, .36, z - .1425, CREAM, { rx: PI / 2, seg: 20, b: .06 });
      }
    },
    Strap(g, center) {
      const x = center.x;
      g.tube([[x,1.11,-.35],[x,1.39,-.24],[x,1.46,0],[x,1.39,.24],[x,1.11,.35]], .092, CREAM, { seg: 12, radial: 8 });
    },
  },
  buildAnimatedAxles: P => buildMountainboardAxles(P, true),
  build(P) {
    const teal = 0x16c7ba, orange = 0xff9e42, blue = 0x528dff, tyre = 0x262d40;
    P.part(g => {
      g.rbox(3.1, .18, 1.03, 0, .85, 0, teal, { r: .16 });
      g.rbox(2.5, .07, 1.055, 0, .89, 0, 0x16a49d, { r: .028 });
    }, { name: 'Deck' });
    P.part(g => {
      g.rbox(2.79, .06, .9, 0, 1.024, 0, tyre, { r: .026 });
      g.rbox(1.94, .028, .115, 0, 1.079, 0, orange, { r: .012 });
      for (const x of [-1.17, 1.17]) {
        g.rbox(.16, .025, .67, x, 1.076, 0, teal, { r: .01 });
      }
    }, { name: 'Grip tape' });
    P.step();
    buildMountainboardAxles(P);
    P.step();
    for (const [x, colour] of [[.59, orange], [-.59, blue]]) {
      P.part(g => {
        for (const z of [-.35, .35]) g.rbox(.25, .085, .17, x, 1.077, z, tyre, { r: .04 });
        g.tube([[x,1.135,-.35],[x,1.38,-.25],[x,1.46,0],[x,1.38,.25],[x,1.135,.35]], .091, colour, { seg: 12, radial: 8 });
      }, { name: 'Strap', tol: 1.2 });
    }
  },
};

// ---------- 14. Guitar ----------
const guitar = {
  id: 'guitar', name: 'Guitar', bg: ['#dff7e6', '#a3e3b7'], tint: 0x4a9a64, az: 0.35, pol: 1.25,
  build(P) {
    const BODY = 0xff9f43, NECK = 0xa86b44, BOARD = 0x5a3a2a, PICK = CREAM;
    P.part(g => {
      g.rcyl(1.15, 0.5, 0, 1.15, -0.25, BODY, { rx: PI / 2, b: 0.14 });
      g.rcyl(0.88, 0.5, 0, 2.6, -0.25, BODY, { rx: PI / 2, b: 0.14 });
      g.cyl(0.3, 0.3, 0.02, 0, 2.15, 0.25, 0x4a2e20, { rx: PI / 2 });
    }, { name: 'Body' });
    P.part(g => {
      g.rbox(0.36, 3.2, 0.22, 0, 2.6, 0.05, NECK, { r: 0.08 });
      g.rbox(0.3, 3.0, 0.06, 0, 2.75, 0.17, BOARD, { r: 0.02 });
      for (let i = 0; i < 6; i++) g.box(0.3, 0.02, 0.02, 0, 3.4 + i * 0.36, 0.2, SILVER);
    }, { name: 'Neck' });
    P.part(g => {
      g.rbox(0.62, 0.86, 0.18, 0, 5.75, 0.02, BOARD, { r: 0.1 });
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.rcyl(0.06, 0.18, s * 0.3, 5.95 + i * 0.22, 0.02, CREAM, { rz: -s * PI / 2, b: 0.02 });
    }, { name: 'Headstock' });
    P.part(g => g.rbox(0.92, 0.2, 0.12, 0, 0.75, 0.26, BOARD, { r: 0.05 }), { name: 'Bridge', tol: 1.3 });
    P.part(g => { for (let i = 0; i < 6; i++) g.box(0.018, 4.98, 0.018, -0.1 + i * 0.04, 0.85, 0.32, 0xeef2fa); }, { name: 'Strings', tol: 1.2 });
    P.part(g => g.sph(0.42, 0.52, 1.6, 0.25, PICK, { s: [1, 1.35, 0.08], rz: 0.4 }), { name: 'Pickguard', tol: 1.2 });
    P.part(g => g.ring(0.38, 0.05, 0, 2.15, 0.26, CREAM, { s: [1, 1, 0.6] }), { name: 'Rosette', tol: 1.2 });
  },
};

// ---------- 15. Retro Radio ----------
const radio = {
  id: 'radio', name: 'Retro Radio', bg: ['#ffe9d6', '#ffbf94'], tint: 0xc07a52, az: 0.45, pol: 1.12,
  build(P) {
    const MINT = 0x6fd6c4, BROWN = 0x8a5a3c, Y = 0xffd24a;
    P.part(g => {
      g.rbox(3.0, 1.8, 1.1, 0, 0.22, 0, MINT, { r: 0.32 });
    }, { name: 'Cabinet' });
    P.part(g => {
      g.rbox(1.4, 1.22, 0.08, -0.66, 0.5, 0.52, CREAM, { r: 0.18 });
      for (let i = 0; i < 6; i++) g.rbox(1.12, 0.05, 0.04, -0.66, 0.66 + i * 0.16, 0.6, BROWN, { r: 0.02 });
    }, { name: 'Speaker' });
    P.part(g => {
      g.rbox(0.96, 0.52, 0.08, 0.78, 1.18, 0.52, Y, { r: 0.12 });
      g.rbox(0.04, 0.38, 0.04, 0.68, 1.25, 0.6, 0xff5a5a, { r: 0.02 });
    }, { name: 'Tuning dial', tol: 1.2 });
    for (const x of [0.5, 1.06]) P.part('knob', g => g.rcyl(0.2, 0.16, x, 0.72, 0.52, BROWN, { rx: PI / 2, b: 0.05 }), { name: 'Knob', tol: 1.35 });
    P.part(g => {
      g.torus(0.95, 0.09, 0, 1.98, 0, BROWN, { s: [1, 0.55, 1] });
    }, { name: 'Handle' });
    P.part(g => {
      g.beam([1.1, 2.0, -0.32], [1.85, 3.45, -0.32], 0.06, SILVER);
      g.sph(0.1, 1.85, 3.45, -0.32, SILVER);
    }, { name: 'Antenna', tol: 1.25 });
    P.part(g => {
      for (const s of [-1, 1]) g.rbox(0.5, 0.24, 0.9, s * 1.05, 0, 0, BROWN, { r: 0.08 });
    }, { name: 'Feet' });
  },
};

// ---------- 16. Television ----------
const tv = {
  id: 'tv', name: 'Television', bg: ['#d9ebff', '#a5c9f5'], tint: 0x5a7cb8, az: 0.55, pol: 1.12,
  // holding the back cover turns the TV round to its spot; once it is in, the view eases back
  dragViewByPart: { 'Back cover': { yaw: PI - .34, pitch: 1.19, pan: .16, replacesAssist: true } },
  build(P) {
    const WOOD = 0xffa94a, SCREEN = 0x3e5277;
    P.part(g => {
      g.rbox(2.9, 2.2, 1.7, 0, 0.9, -0.1, WOOD, { r: 0.32 });
      g.rbox(0.62, 1.7, 0.06, 1.0, 1.15, 0.75, 0xf08f2c, { r: 0.12 });
    }, { name: 'Cabinet' });
    // back first, front face last: the TV finishes facing the player, ready to switch on
    P.part(g => g.rbox(1.9, 1.5, 0.7, 0, 1.25, -1.32, 0xf0952f, { r: 0.24 }), { name: 'Back cover' });
    P.part(g => {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.beam([sx * 1.05, 0.92, -0.1 + sz * 0.55], [sx * 1.3, 0.04, -0.1 + sz * 0.75], 0.14, DARK);
    }, { name: 'Legs' });
    P.part(g => {
      g.dome(0.28, 0, 3.1, -0.1, DARK);
      for (const s of [-1, 1]) { g.beam([s * 0.08, 3.25, -0.1], [s * 0.95, 4.35, -0.25], 0.06, SILVER); g.sph(0.09, s * 0.95, 4.35, -0.25, SILVER); }
    }, { name: 'Antenna', tol: 1.2 });
    P.part(g => {
      g.rbox(1.86, 1.56, 0.1, -0.3, 1.22, 0.78, CREAM, { r: 0.28 });
      g.rbox(1.64, 1.34, 0.08, -0.3, 1.33, 0.84, SCREEN, { r: 0.26 });
      g.rbox(0.42, 0.14, 0.03, -0.74, 2.3, 0.89, 0x8fa6d6, { r: 0.06, rz: 0.4 });
    }, { name: 'Screen' });
    for (const [y, colour] of [[1.85, 0xf34b52], [1.3, 0x36cb67]]) {
      P.part(g => g.rcyl(0.17, 0.14, 1.0, y, 0.78, colour, { rx: PI / 2, b: 0.05 }), { name: 'Knob', tol: 1.35 });
    }
  },
};

// ---------- 17. Shopping Cart ----------
const cart = {
  id: 'cart', name: 'Shopping Cart', bg: ['#fff4c9', '#ffd982'], tint: 0xbf8f3a, az: 0.7, pol: 1.08,
  build(P) {
    const WIRE = 0x3d8bff, RED = 0xff5a5a, GREY = 0x8a93ab;
    const x0 = -1.25, x1 = 1.35, y0 = 1.0, y1 = 2.25, z = 0.78, zb = 0.6;
    P.part(g => {
      const w = 0.07;
      for (const s of [-1, 1]) {
        g.beam([x0, y1, s * z], [x1, y1, s * z], w, WIRE);
        g.beam([x0 + 0.15, y0, s * zb], [x1 - 0.2, y0, s * zb], w, WIRE);
        for (let i = 0; i <= 8; i++) { const t = i / 8; g.beam([x0 + 0.15 + t * (x1 - x0 - 0.35), y0, s * zb], [x0 + t * (x1 - x0), y1, s * z], w * 0.7, WIRE, { caps: false }); }
      }
      g.beam([x0, y1, -z], [x0, y1, z], w, WIRE); g.beam([x1, y1, -z], [x1, y1, z], w, WIRE);
      g.beam([x0 + 0.15, y0, -zb], [x0 + 0.15, y0, zb], w, WIRE); g.beam([x1 - 0.2, y0, -zb], [x1 - 0.2, y0, zb], w, WIRE);
      for (let i = 1; i < 6; i++) { const t = i / 6; g.beam([x1 - 0.2, y0, -zb + t * 2 * zb], [x1, y1, -z + t * 2 * z], w * 0.7, WIRE, { caps: false }); g.beam([x0 + 0.15, y0, -zb + t * 2 * zb], [x0 + 0.15, y0, -zb + t * 2 * zb], w * 0.7, WIRE); }
      for (let i = 1; i < 6; i++) { const t = i / 6; g.beam([x0 + 0.15 + t * (x1 - x0 - 0.35), y0, -zb], [x0 + 0.15 + t * (x1 - x0 - 0.35), y0, zb], w * 0.6, WIRE, { caps: false }); }
    }, { name: 'Basket' });
    P.part(g => {
      for (const s of [-1, 1]) { g.beam([-1.2, 0.36, s * 0.6], [1.25, 0.36, s * 0.6], 0.1, GREY); g.beam([-1.05, 0.36, s * 0.6], [-1.1, y0, s * zb], 0.09, GREY); g.beam([1.05, 0.36, s * 0.6], [1.0, y0, s * zb], 0.09, GREY); }
    }, { name: 'Chassis' });
    for (const x of [-1.05, 1.05]) for (const s of [-1, 1]) P.part('wheel', g => {
      g.rbox(0.12, 0.16, 0.2, x, 0.24, s * 0.6, GREY, { r: 0.04 });
      g.wheel(0.16, 0.12, x, 0.16, s * 0.6, TYRE, SILVER, { ry: PI / 2 });
    }, { name: 'Wheel', tol: 1.25 });
    P.part(g => {
      for (const s of [-1, 1]) g.beam([x0, y1, s * z], [x0 - 0.35, y1 + 0.35, s * z], 0.07, WIRE);
      g.beam([x0 - 0.35, y1 + 0.35, -z - 0.05], [x0 - 0.35, y1 + 0.35, z + 0.05], 0.18, RED);
    }, { name: 'Handle' });
    P.part(g => g.rbox(2.2, 0.06, 1.1, 0.05, 0.45, 0, 0x9cc3ff, { r: 0.03 }), { name: 'Bottom tray' });
    P.part(g => {
      g.rbox(0.08, 0.9, 1.4, -0.95, 1.3, 0, RED, { r: 0.04, rz: 0.25 });
      g.rbox(0.55, 0.06, 1.3, -0.72, 1.62, 0, RED, { r: 0.03 });
    }, { name: 'Child seat' });
  },
};

// ---------- 18. Scooter ----------
const scooter = {
  id: 'scooter', name: 'Scooter', bg: ['#dbefff', '#9fcdf7'], tint: 0x5a84bd, az: 0.75, pol: 1.15,
  build(P) {
    const PINK = 0xff5a8a, BAR = 0xb7c4dc, W = 0xf3f6ff, GRIP = 0x3f4566;
    const fx = 1.75, rx = -1.45, wy = 0.4;
    P.part(g => {
      g.rbox(2.6, 0.18, 0.72, 0, 0.36, 0, PINK, { r: 0.08 });
      g.rbox(2.3, 0.03, 0.6, 0, 0.54, 0, GRIP, { r: 0.01 });
    }, { name: 'Deck' });
    for (const x of [rx, fx]) P.part('wheel', g => g.wheel(0.4, 0.24, x, wy, 0, W, PINK, { ry: PI / 2 }), { name: 'Wheel' });
    P.part(g => {
      g.beam([1.15, 0.46, 0], [1.6, 1.0, 0], 0.16, BAR);
      g.beam([fx, wy, 0], [1.5, 3.0, 0], 0.15, BAR);
      for (const s of [-1, 1]) g.beam([fx, wy, s * 0.17], [1.68, 1.0, s * 0.17], 0.08, BAR);
    }, { name: 'Steering column' });
    P.part(g => {
      g.beam([1.5, 3.02, -0.62], [1.5, 3.02, 0.62], 0.12, BAR);
      g.rbox(0.22, 0.2, 0.22, 1.5, 2.92, 0, PINK, { r: 0.06 });
    }, { name: 'Handlebar' });
    for (const s of [-1, 1]) P.part('grip', g => g.rcyl(0.1, 0.36, 1.5, 3.02, s * 0.58, GRIP, { rx: s * PI / 2, b: 0.04 }), { name: 'Grip', tol: 1.35 });
    P.part(g => g.torus(0.5, 0.06, rx, wy, 0, PINK, { arc: PI * 0.62, from: PI * 0.12, s: [1, 1, 4] }), { name: 'Fender' });
    P.part(g => g.beam([-0.55, 0.38, 0.3], [-0.85, 0.03, 0.62], 0.07, BAR), { name: 'Kickstand', tol: 1.35 });
  },
};

// ---------- 19. Bicycle ----------
const bike = {
  id: 'bicycle', name: 'Bicycle', bg: ['#e0f8ea', '#a4e5c0'], tint: 0x4f9e74, az: 0.95, pol: 1.15,
  dragViewByPart: { 'Kickstand': { yaw: 0.53, pitch: 1.42 } },
  build(P) {
    const Y = 0xffc52e, TAN = 0xd59a5a, BROWN = 0x8a5a3c;
    const R = [-1.55, 0.8, 0], F = [1.55, 0.8, 0], B = [-0.05, 0.85, 0], S = [-0.5, 2.0, 0], H = [0.95, 2.05, 0], Hb = [1.08, 1.6, 0];
    P.part(g => {
      g.beam(S, H, 0.15, Y); g.beam(Hb, B, 0.17, Y); g.beam(B, S, 0.15, Y); g.beam(H, Hb, 0.19, Y);
      for (const s of [-1, 1]) { g.beam([B[0], B[1], s * 0.08], [R[0], R[1], s * 0.12], 0.09, Y); g.beam([S[0], S[1] - 0.05, s * 0.06], [R[0], R[1], s * 0.12], 0.08, Y); }
    }, { name: 'Frame' });
    for (const C of [R, F]) P.part('wheel', g => {
      g.ring(0.72, 0.09, C[0], C[1], 0, TYRE, { s: [1, 1, 1.2] });
      g.ring(0.62, 0.03, C[0], C[1], 0, SILVER);
      for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; g.beam([C[0], C[1], (i % 2 ? 0.05 : -0.05)], [C[0] + Math.cos(a) * 0.62, C[1] + Math.sin(a) * 0.62, 0], 0.016, SILVER, { caps: false, seg: 5 }); }
      g.rcyl(0.08, 0.24, C[0], C[1], -0.12, SILVER, { rx: PI / 2, b: 0.02 });
    }, { name: 'Wheel' });
    P.part(g => {
      for (const s of [-1, 1]) g.beam([Hb[0], Hb[1], s * 0.1], [F[0], F[1], s * 0.13], 0.08, SILVER);
      g.rbox(0.3, 0.1, 0.34, Hb[0], Hb[1] - 0.08, 0, SILVER, { r: 0.04 });
    }, { name: 'Fork' });
    P.part(g => {
      g.beam(H, [0.88, 2.42, 0], 0.1, SILVER);
      g.tube([[0.75, 2.5, -0.55], [0.9, 2.44, -0.2], [0.9, 2.44, 0.2], [0.75, 2.5, 0.55]], 0.05, SILVER, { caps: false });
      for (const s of [-1, 1]) g.rcyl(0.07, 0.24, 0.75, 2.5, s * 0.5, BROWN, { rx: s * PI / 2, b: 0.03 });
    }, { name: 'Handlebar' });
    P.part(g => {
      g.beam(S, [-0.6, 2.38, 0], 0.08, SILVER);
      g.sph(0.27, -0.66, 2.46, 0, BROWN, { s: [1.45, 0.38, 0.8] });
    }, { name: 'Saddle' });
    P.part(g => {
      g.ring(0.24, 0.04, B[0], B[1], 0.18, SILVER);
      g.rcyl(0.07, 0.42, B[0], B[1], -0.21, SILVER, { rx: PI / 2, b: 0.02 });
      g.beam([B[0], B[1], 0.24], [B[0] + 0.28, B[1] - 0.32, 0.24], 0.06, SILVER);
      g.beam([B[0], B[1], -0.24], [B[0] - 0.28, B[1] + 0.32, -0.24], 0.06, SILVER);
      g.rbox(0.26, 0.06, 0.14, B[0] + 0.28, B[1] - 0.36, 0.34, DARK, { r: 0.02 });
      g.rbox(0.26, 0.06, 0.14, B[0] - 0.28, B[1] + 0.28, -0.34, DARK, { r: 0.02 });
    }, { name: 'Pedals' });
    P.part(g => g.beam([B[0] + 0.1, B[1] + 0.06, 0.24], [R[0] + 0.3, R[1] + 0.03, 0.24], 0.22, CREAM, { box: true, d: 0.05 }), { name: 'Chain guard' });
    P.part(g => {
      g.rbox(0.66, 0.5, 0.72, 1.62, 1.92, 0, TAN, { r: 0.08 });
      for (let i = 0; i < 3; i++) g.rbox(0.68, 0.04, 0.74, 1.62, 2.0 + i * 0.14, 0, 0xb97d44, { r: 0.02 });
    }, { name: 'Basket' });
    P.part(g => g.beam([-0.55, 0.82, 0.18], [-0.82, 0.04, 0.42], 0.06, SILVER), { name: 'Kickstand', tol: 1.35 });
  },
};

// ---------- 20. Vintage Telephone ----------
const phone = {
  id: 'phone', name: 'Vintage Telephone', bg: ['#fff3dd', '#ffd5a6'], tint: 0xbf8656, az: 0.45, pol: 1.08,
  build(P) {
    const RED = 0xe8423f, Wt = 0xfff7ea;
    P.part(g => {
      g.rbox(2.4, 0.9, 2.0, 0, 0.16, 0, RED, { r: 0.36 });
      g.rbox(1.8, 0.55, 1.3, 0, 0.88, -0.2, RED, { r: 0.26 });
    }, { name: 'Body' });
    P.part(g => g.rbox(2.3, 0.18, 1.9, 0, 0, 0, DARK, { r: 0.07 }), { name: 'Base plate' });
    P.part(g => {
      for (const s of [-1, 1]) { g.rbox(0.2, 0.42, 0.3, s * 0.78, 1.38, -0.2, RED, { r: 0.07 }); g.rbox(0.36, 0.08, 0.36, s * 0.78, 1.78, -0.2, CREAM, { r: 0.03 }); }
    }, { name: 'Cradle' });
    P.part(g => {
      g.rbox(2.2, 0.2, 0.32, 0, 2.0, -0.2, RED, { r: 0.09 });
      for (const s of [-1, 1]) g.rcyl(0.3, 0.32, s * 1.1, 1.72, -0.2, RED, { top: 0.22, b: 0.08 });
    }, { name: 'Handset' });
    P.part(g => g.rcyl(0.62, 0.08, 0, 0.62, 1.0, Wt, { rx: PI / 2, b: 0.03 }), { name: 'Dial plate', tol: 1.1 });
    P.part(g => {
      g.ring(0.42, 0.06, 0, 0.62, 1.12, 0x2f3555, { s: [1, 1, 0.6] });
      for (let i = 0; i < 10; i++) { const a = -0.4 + i / 10 * PI * 1.6; g.sph(0.07, Math.cos(a) * 0.42, 0.62 + Math.sin(a) * 0.42, 1.14, 0xffd24a, { s: [1, 1, 0.5] }); }
    }, { name: 'Finger wheel', tol: 1.1 });
    P.part(g => {
      g.rcyl(0.17, 0.08, 0, 0.62, 1.1, 0xffd24a, { rx: PI / 2, b: 0.02 });
    }, { name: 'Centre label', tol: 1.4 });
    P.part(g => {
      const pts = [];
      for (let i = 0; i <= 120; i++) {
        const t = i / 120;
        const bx = -1.2 - 0.45 * Math.sin(t * PI), by = 0.5 + t * 1.15, bz = 0.2 - t * 0.4;
        pts.push([bx + Math.cos(t * 50) * 0.07, by + Math.sin(t * 50) * 0.07, bz]);
      }
      g.tube(pts, 0.035, DARK, { seg: 360, radial: 6 });
    }, { name: 'Cord' });
  },
};

// ---------- 21. Robot Toy ----------
const robot = {
  id: 'robot', name: 'Robot Toy', bg: ['#ebe4ff', '#bcaaf5'], tint: 0x7864c2, az: 0.45, pol: 1.15,
  build(P) {
    const BODY = 0x8fb3ff, LIGHT = 0xc9dbff, Y = 0xffd24a, RED = 0xff5a5f;
    P.part(g => {
      g.rbox(1.6, 1.62, 1.1, 0, 1.42, 0, BODY, { r: 0.26 });
    }, { name: 'Torso' });
    P.part(g => {
      g.rcyl(0.24, 0.2, 0, 3.0, 0, SILVER, { b: 0.05 });
      g.rbox(1.24, 0.96, 0.96, 0, 3.15, 0, LIGHT, { r: 0.24 });
      for (const s of [-1, 1]) { g.sph(0.17, s * 0.3, 3.7, 0.44, WHITE, { s: [1, 1, 0.5] }); g.sph(0.09, s * 0.3, 3.7, 0.5, DARK, { s: [1, 1, 0.5] }); }
      g.rbox(0.5, 0.12, 0.06, 0, 3.36, 0.47, DARK, { r: 0.05 });
    }, { name: 'Head' });
    P.part(g => {
      g.beam([0, 4.08, 0], [0, 4.55, 0], 0.06, SILVER);
      g.sph(0.14, 0, 4.6, 0, RED);
      for (const s of [-1, 1]) g.rcyl(0.16, 0.12, s * 0.62, 3.62, 0, Y, { rz: -s * PI / 2, b: 0.04 });
    }, { name: 'Antenna & ears', tol: 1.2 });
    for (const s of [-1, 1]) P.part('arm', g => {
      g.sph(0.26, s * 1.0, 2.75, 0, Y);
      g.rcyl(0.17, 0.9, s * 1.05, 1.72, 0, BODY, { b: 0.06 });
      g.torus(0.18, 0.06, s * 1.05, 1.58, 0, SILVER, { rx: PI / 2, rz: PI, arc: PI * 1.4, from: -PI * 0.2 });
    }, { name: 'Arm' });
    for (const s of [-1, 1]) P.part('leg', g => {
      g.rbox(0.5, 1.0, 0.6, s * 0.42, 0.36, 0, LIGHT, { r: 0.14 });
      g.rbox(0.62, 0.36, 0.86, s * 0.42, 0, 0.1, BODY, { r: 0.14 });
    }, { name: 'Leg' });
    P.part(g => {
      g.rbox(0.92, 0.7, 0.08, 0, 1.86, 0.54, Y, { r: 0.14 });
      [RED, 0x4ad08a, 0x4aa8ff].forEach((c, i) => g.sph(0.08, -0.24 + i * 0.24, 2.3, 0.6, c, { s: [1, 1, 0.6] }));
      g.rbox(0.56, 0.12, 0.04, 0, 1.98, 0.6, DARK, { r: 0.04 });
    }, { name: 'Chest panel' });
    P.part(g => {
      g.rbox(1.1, 1.1, 0.4, 0, 1.7, -0.72, RED, { r: 0.16 });
      for (let i = 0; i < 3; i++) g.rbox(0.7, 0.06, 0.04, 0, 1.98 + i * 0.18, -0.94, 0xd8434a, { r: 0.02 });
    }, { name: 'Backpack' });
    P.part(g => g.rbox(1.68, 0.26, 1.18, 0, 1.46, 0, Y, { r: 0.1 }), { name: 'Belt' });
  },
};

// ---------- 22. Racing Car ----------
const racer = {
  id: 'racer', name: 'Racing Car', bg: ['#d6f4f1', '#8fd8cf'], tint: 0x3f9488, az: 0.75, pol: 1.08,
  build(P) {
    const RED = 0xff3b3b, NAVY = 0x2f3a6b, Wt = 0xffffff, Y = 0xffd24a;
    P.part(g => {
      g.rbox(4.2, 0.42, 0.82, 0.1, 0.3, 0, RED, { r: 0.2 });
      g.rbox(1.7, 0.42, 0.9, -0.55, 0.62, 0, RED, { r: 0.2 });
      g.rbox(2.4, 0.06, 0.2, 0.9, 0.71, 0, Wt, { r: 0.03 });
      g.rbox(0.9, 0.12, 0.56, -0.15, 1.0, 0, DARK, { r: 0.05 });
    }, { name: 'Chassis' });
    for (const x of [-1.45, 1.45]) for (const s of [-1, 1]) P.part('wheel', g => g.wheel(0.46, 0.42, x, 0.46, s * 0.86, TYRE, Wt, { ry: PI / 2 }), { name: 'Wheel' });
    P.part(g => {
      g.rbox(0.56, 0.08, 2.1, 2.3, 0.14, 0, NAVY, { r: 0.04 });
      for (const s of [-1, 1]) g.rbox(0.56, 0.32, 0.06, 2.3, 0.14, s * 1.04, NAVY, { r: 0.03 });
    }, { name: 'Front wing' });
    P.part(g => {
      for (const s of [-1, 1]) g.rbox(0.12, 0.62, 0.08, -1.95, 0.7, s * 0.3, NAVY, { r: 0.03 });
      g.rbox(0.66, 0.12, 1.8, -2.0, 1.3, 0, NAVY, { r: 0.05 });
      for (const s of [-1, 1]) g.rbox(0.66, 0.42, 0.06, -2.0, 1.12, s * 0.9, RED, { r: 0.03 });
    }, { name: 'Rear wing' });
    P.part(g => {
      g.sph(0.3, -0.15, 1.28, 0, Y);
      g.sph(0.28, -0.02, 1.3, 0, DARK, { s: [0.9, 0.42, 0.9] });
    }, { name: 'Driver', tol: 1.25 });
    for (const s of [-1, 1]) P.part('pod', g => g.rbox(1.2, 0.4, 0.34, -0.3, 0.32, s * 0.56, Wt, { r: 0.15 }), { name: 'Side pod', tol: 1.2 });
    P.part(g => {
      g.rbox(0.62, 0.48, 0.46, -0.95, 1.02, 0, RED, { r: 0.18 });
      g.rbox(0.06, 0.26, 0.28, -0.63, 1.12, 0, DARK, { r: 0.05 });
    }, { name: 'Air intake', tol: 1.2 });
  },
};

// ---------- 23. Helicopter ----------
const heli = {
  id: 'helicopter', name: 'Helicopter', bg: ['#d8eeff', '#9cccf6'], tint: 0x587fb8, az: 0.8, pol: 1.1,
  build(P) {
    const Y = 0xffc93c, GREY = 0x8d97b2, GLASS = 0xa6dcff, RED = 0xff6b5b;
    P.part(g => {
      g.sph(1.0, 0.25, 1.45, 0, Y, { s: [1.45, 1, 0.95] });
    }, { name: 'Cabin' });
    P.part(g => g.sph(0.82, 1.0, 1.58, 0, GLASS, { s: [0.75, 0.82, 0.86] }), { name: 'Windshield' });
    P.part(g => g.beam([-0.8, 1.6, 0], [-3.3, 1.95, 0], 0.32, Y), { name: 'Tail boom' });
    P.part(g => g.prism([[-0.25, 0], [0.22, 0], [0.04, 0.82], [-0.42, 0.82]], 0.1, -3.3, 1.85, 0, RED, { bevel: 0.03 }), { name: 'Tail fin', tol: 1.2 });
    P.part(g => {
      g.rcyl(0.08, 0.14, -3.32, 2.12, 0.08, GREY, { rx: PI / 2, b: 0.03 });
      for (const a of [0.5, 0.5 + PI / 2]) g.rbox(0.09, 0.95, 0.04, -3.32, 2.12, 0.24, GREY, { r: 0.02, rz: a, s: [1, 1, 1] });
    }, { name: 'Tail rotor', tol: 1.3 });
    P.part(g => {
      g.rcyl(0.16, 0.5, 0.25, 2.35, 0, DARK, { b: 0.05 });
      g.sph(0.2, 0.25, 2.88, 0, GREY);
    }, { name: 'Rotor mast', tol: 1.2 });
    P.part(g => {
      for (const a of [0.3, 0.3 + PI / 2]) g.rbox(4.6, 0.06, 0.26, 0.25, 2.9, 0, GREY, { ry: a, r: 0.03 });
      g.sph(0.14, 0.25, 3.0, 0, RED);
    }, { name: 'Main rotor' });
    for (const s of [-1, 1]) P.part('skid', g => {
      g.tube([[-1.1, 0.1, s * 0.78], [1.2, 0.1, s * 0.78], [1.5, 0.28, s * 0.78]], 0.08, DARK);
      for (const x of [-0.5, 0.8]) g.beam([x, 0.1, s * 0.78], [x * 0.9, 0.62, s * 0.5], 0.07, DARK);
    }, { name: 'Skid' });
    P.part(g => {
      g.rbox(0.78, 0.92, 0.08, 0.05, 1.05, 0.9, 0xffb32e, { r: 0.16 });
      g.rbox(0.5, 0.4, 0.05, 0.05, 1.45, 0.95, GLASS, { r: 0.12 });
    }, { name: 'Door', tol: 1.15 });
  },
};

// ---------- 24. Ice Cream Truck ----------
const truck = {
  id: 'icecream', name: 'Ice Cream Truck', bg: ['#dcf8ec', '#9fe3c6'], tint: 0x4a9c80, az: 0.65, pol: 1.1,
  build(P) {
    const PINK = 0xff9ec7, CONE = 0xf0b469, MINT = 0x9ff0d0, RED = 0xff4f5e, GLASS = 0x7fb8e8;
    P.part(g => {
      g.rbox(3.8, 2.2, 2.0, -0.4, 0.5, 0, PINK, { r: 0.32 });
      g.rbox(1.35, 1.55, 1.92, 2.05, 0.5, 0, CREAM, { r: 0.32 });
      g.rbox(0.06, 0.6, 1.5, 2.72, 1.3, 0, GLASS, { r: 0.08 });
      for (const s of [-1, 1]) g.rbox(0.7, 0.55, 0.05, 2.1, 1.3, s * 0.96, GLASS, { r: 0.1 });
      g.rbox(2.2, 0.95, 0.05, -0.45, 1.25, 1.0, 0x5b4a6b, { r: 0.12 });
    }, { name: 'Body' });
    for (const x of [-1.45, 1.85]) for (const s of [-1, 1]) P.part('wheel', g => g.wheel(0.46, 0.36, x, 0.46, s * 1.0, TYRE, Wt(), { ry: PI / 2 }), { name: 'Wheel' });
    P.part(g => {
      g.lathe([[0.001, 0], [0.5, 1.05], [0.56, 1.1], [0.001, 1.1]], -0.6, 2.62, 0, CONE, { g: 0.1 });
      g.sph(0.58, -0.6, 3.95, 0, MINT);
      g.sph(0.14, -0.6, 4.58, 0, RED);
    }, { name: 'Giant cone' });
    P.part(g => g.rbox(2.5, 0.08, 0.8, -0.45, 2.15, 1.3, PINK, { rx: 0.35, r: 0.03, stripe: { cols: [Wt(), PINK], n: 2.4, axis: 'x' } }), { name: 'Awning' });
    P.part(g => g.rbox(2.3, 0.12, 0.42, -0.45, 1.1, 1.18, CREAM, { r: 0.05 }), { name: 'Counter', tol: 1.15 });
    P.part(g => g.rbox(0.26, 0.3, 2.06, 2.78, 0.3, 0, SILVER, { r: 0.1 }), { name: 'Bumper' });
    P.part(g => { for (const s of [-1, 1]) g.rcyl(0.17, 0.1, 2.72, 0.95, s * 0.66, 0xfff4b0, { rz: -PI / 2, b: 0.04 }); }, { name: 'Headlights', tol: 1.3 });
    P.part(g => {
      g.rbox(0.06, 0.34, 0.8, 2.74, 0.72, 0, SILVER, { r: 0.05 });
      for (let i = 0; i < 3; i++) g.rbox(0.03, 0.04, 0.68, 2.78, 0.79 + i * 0.09, 0, DARK, { r: 0.01 });
    }, { name: 'Grille', tol: 1.3 });
  },
};
function Wt() { return 0xffffff; }

// ---------- 25. Retro Camper Van ----------
const camper = {
  id: 'camper', name: 'Retro Camper Van', bg: ['#ffe9d8', '#ffc29c'], tint: 0xc0805a, az: 0.6, pol: 1.1,
  build(P) {
    const TEAL = 0x3ec9c1, GLASS = 0x7fb8e8;
    P.part(g => {
      g.rbox(4.4, 1.15, 2.2, 0, 0.5, 0, TEAL, { r: 0.36 });
      g.rbox(4.42, 0.12, 2.22, 0, 1.5, 0, CREAM, { r: 0.05 });
    }, { name: 'Lower body' });
    P.part(g => {
      g.rbox(4.4, 1.25, 2.2, 0, 1.5, 0, CREAM, { r: 0.5 });
      for (const s of [-1, 1]) for (const x of [-1.35, -0.3, 0.75]) g.rbox(0.78, 0.55, 0.05, x, 1.95, s * 1.1, GLASS, { r: 0.12 });
      g.rbox(0.05, 0.6, 1.7, 2.2, 1.95, 0, GLASS, { r: 0.12 });
      g.rbox(0.05, 0.5, 1.4, -2.2, 1.98, 0, GLASS, { r: 0.12 });
    }, { name: 'Roof' });
    for (const x of [-1.4, 1.4]) for (const s of [-1, 1]) P.part('wheel', g => g.wheel(0.46, 0.34, x, 0.46, s * 1.1, TYRE, 0xffffff, { ry: PI / 2 }), { name: 'Wheel' });
    for (const s of [-1, 1]) P.part('bumper', g => g.rbox(0.26, 0.26, 2.3, s * 2.25, 0.36, 0, SILVER, { r: 0.11 }), { name: 'Bumper' });
    P.part(g => { for (const z of [-0.72, 0.72]) g.rcyl(0.2, 0.1, 2.2, 1.05, z, 0xfff4b0, { rz: -PI / 2, b: 0.04 }); }, { name: 'Headlights', tol: 1.3 });
    P.part(g => g.wheel(0.36, 0.22, 2.32, 1.05, 0, TYRE, TEAL), { name: 'Spare wheel', tol: 1.15 });
    P.part(g => {
      for (const z of [-0.8, 0.8]) g.beam([-1.6, 2.92, z], [1.4, 2.92, z], 0.08, DARK);
      for (const x of [-1.2, -0.2, 0.8]) g.beam([x, 2.92, -0.8], [x, 2.92, 0.8], 0.07, DARK);
      for (const x of [-1.5, 1.3]) for (const z of [-0.8, 0.8]) g.beam([x, 2.72, z], [x, 2.92, z], 0.07, DARK);
    }, { name: 'Roof rack' });
    for (const s of [-1, 1]) P.part('mirror', g => {
      g.beam([1.9, 1.55, s * 1.08], [1.98, 1.62, s * 1.32], 0.05, DARK);
      g.rbox(0.1, 0.3, 0.2, 1.98, 1.55, s * 1.38, DARK, { r: 0.04 });
    }, { name: 'Mirror', tol: 1.4 });
  },
};

export const objects2 = [mug, clock, can, pot, toaster, fan, phones, camera, mountainboard, guitar, radio, tv, cart, scooter, bike, phone, robot, racer, heli, truck, camper];
