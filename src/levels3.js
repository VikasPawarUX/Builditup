// Levels 26–50: a second shelf of objects, a little bigger and busier as they go.
// Same conventions as levels.js: front faces +z (vehicles drive toward +x), y up, base-centred
// primitives, and the first part listed is the base/body because parts reach the tray in that order.
const PI = Math.PI;
const DARK = 0x323a58, CREAM = 0xfff2dc, WHITE = 0xf7f9ff, SILVER = 0xc9d3e6, TYRE = 0x3a3f58;
const RED = 0xff5a5f, ORANGE = 0xff9a3c, YELLOW = 0xffd23f, GREEN = 0x4cd282, BLUE = 0x3d9bff, PURPLE = 0xa46bff, PINK = 0xff7fb4;
const WOOD = 0xd99a5b, BROWN = 0x9a6440, GLASS = 0x9fd8ff, GOLD = 0xffc93c;

// ---------- 26. Rubber Duck ----------
const duck = {
  id: 'duck', name: 'Rubber Duck', bg: ['#dff3ff', '#a6d6f7'], tint: 0x5a86b8, az: 1.0, pol: 1.1,
  build(P) {
    const Y = 0xffd43a, Y2 = 0xffc21f;
    P.part(g => g.sph(1.2, 0, 1.02, 0, Y, { s: [1.3, 0.85, 1] }), { name: 'Body' });
    P.part(g => g.sph(0.45, -1.42, 1.5, 0, Y, { s: [1, 0.7, 0.8], rz: 0.6 }), { name: 'Tail' });
    P.part(g => g.sph(0.78, 0.85, 2.3, 0, Y), { name: 'Head' });
    P.part(g => g.sph(0.36, 1.58, 2.15, 0, ORANGE, { s: [1.2, 0.45, 0.9] }), { name: 'Beak', tol: 1.3 });
    for (const s of [-1, 1]) P.part('wing', g => g.sph(0.56, -0.15, 1.28, s * 0.98, Y2, { s: [1.35, 0.62, 0.35] }), { name: 'Wing' });
    P.part(g => { for (const s of [-1, 1]) { g.sph(0.13, 1.33, 2.55, s * 0.36, DARK); g.sph(0.04, 1.43, 2.6, s * 0.36 + 0.04, WHITE); } }, { name: 'Eyes', tol: 1.35 });
    P.part(g => {
      g.rcyl(0.48, 0.3, 0.72, 2.96, 0, BLUE, { top: 0.42, b: 0.08 });
      g.ring(0.5, 0.07, 0.72, 2.98, 0, WHITE, { rx: PI / 2 });
      g.sph(0.1, 0.72, 3.32, 0, RED);
    }, { name: 'Sailor hat' });
  },
};

// ---------- 27. Fridge ----------
// a rounded retro fridge: freezer on top, big door below, magnets, and a cookie jar on top
const fridge = {
  id: 'fridge', name: 'Fridge', bg: ['#e0f8ee', '#a3e6c8'], tint: 0x4a9c80, az: 0.55, pol: 1.08,
  build(P) {
    const BODY = 0xf4f8ff, DOOR = 0xffb8c8, JAR = 0xd6f0ff, COOKIE = 0xd99a5b;
    P.part(g => {
      g.rbox(1.6, 3.0, 1.5, 0, 0.12, -0.1, BODY, { r: 0.3 });
      for (const x of [-0.55, 0.55]) for (const z of [-0.6, 0.4]) g.rcyl(0.1, 0.14, x, 0, z, DARK, { b: 0.03 });
    }, { name: 'Body' });
    P.part(g => g.rbox(1.54, 1.86, 0.16, 0, 0.2, 0.7, DOOR, { r: 0.07 }), { name: 'Fridge door' });
    P.part(g => g.rbox(1.54, 0.92, 0.16, 0, 2.12, 0.7, DOOR, { r: 0.07 }), { name: 'Freezer door' });
    P.part(g => {
      g.beam([0.58, 1.25, 0.9], [0.58, 1.9, 0.9], 0.09, SILVER);
      g.beam([0.58, 2.3, 0.9], [0.58, 2.85, 0.9], 0.09, SILVER);
    }, { name: 'Handles', tol: 1.3 });
    P.part(g => {
      for (const [x, y, c] of [[-0.45, 1.75, RED], [-0.1, 1.85, YELLOW], [0.22, 1.62, GREEN], [-0.35, 2.7, PURPLE]]) g.sph(0.09, x, y, 0.86, c, { s: [1, 1, 0.5] });
      g.rbox(0.5, 0.62, 0.03, -0.18, 0.75, 0.87, WHITE, { r: 0.03 });
      g.sph(0.1, -0.24, 1.08, 0.9, PINK, { s: [1, 1, 0.4] }); g.sph(0.1, -0.12, 1.08, 0.9, PINK, { s: [1, 1, 0.4] }); g.cone(0.13, 0.16, -0.18, 1.06, 0.9, PINK, { rz: PI, s: [1, 1, 0.4] });
    }, { name: 'Magnets', tol: 1.3 });
    P.part(g => {
      g.rcyl(0.36, 0.55, 0.25, 3.12, -0.15, JAR, { b: 0.1 });
      for (const y of [3.22, 3.36]) g.rcyl(0.25, 0.08, 0.25, y, -0.15, COOKIE, { b: 0.03 });
      g.rcyl(0.38, 0.1, 0.25, 3.66, -0.15, PINK, { b: 0.04 }); g.sph(0.1, 0.25, 3.8, -0.15, RED);
    }, { name: 'Cookie jar', tol: 1.25 });
  },
};

// ---------- 28. Birthday Cake ----------
// one chunky, smiley tier with drippy pink frosting, sprinkles, a cherry and a single big candle
const cake = {
  id: 'cake', name: 'Birthday Cake', bg: ['#f0e6ff', '#c7b3f5'], tint: 0x7a64c4, az: 0.5, pol: 1.08,
  build(P) {
    const SPONGE = 0xffd896, ICING = 0xff8cc0, BLUSH = 0xff9eb8, PLATE = 0x8fd8ff, R = 1.45, TOP = 1.42;
    P.part(g => g.rcyl(1.95, 0.14, 0, 0, 0, PLATE, { b: 0.06, seg: 48 }), { name: 'Plate' });
    P.part(g => {
      g.rcyl(R, TOP - 0.14, 0, 0.14, 0, SPONGE, { b: 0.16, seg: 48 });
      const on = (x, y, d = 0) => [x, y, Math.sqrt(R * R - x * x) + d];
      for (const s of [-1, 1]) {
        g.sph(0.11, ...on(s * 0.4, 0.86, -0.02), DARK, { s: [1, 1.3, 0.5] });
        g.sph(0.035, ...on(s * 0.4 + 0.03, 0.91, 0.03), WHITE);
        g.sph(0.15, ...on(s * 0.72, 0.64, -0.06), BLUSH, { s: [1.3, 0.75, 0.35] });
      }
      g.torus(0.17, 0.045, ...on(0, 0.74, -0.01), DARK, { arc: 2.2, from: -PI / 2 - 1.1 });
    }, { name: 'Cake' });
    P.part(g => {
      g.rcyl(R + 0.08, 0.32, 0, TOP - 0.04, 0, ICING, { b: 0.14, seg: 48 });
      const drips = [1.6, 1.1, 1.9, 1.3, 1.7, 1.0, 1.8, 1.2, 1.5, 1.4, 1.9, 1.1];
      drips.forEach((len, i) => {
        const a = (i + 0.5) / drips.length * PI * 2, rr = R + 0.02;
        g.sph(0.17, Math.sin(a) * rr, TOP - 0.02 - 0.08 * len, Math.cos(a) * rr, ICING, { s: [1, len, 0.7], ry: a });
      });
    }, { name: 'Frosting' });
    P.part(g => {
      const cols = [YELLOW, BLUE, GREEN, PURPLE, WHITE, ORANGE];
      for (let i = 0; i < 16; i++) {
        const a = i * 2.39996, r = 0.45 + 0.75 * ((i * 0.618) % 1), x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (Math.hypot(x - 0.72, z - 0.42) < 0.38) continue;
        g.rbox(0.24, 0.07, 0.07, x, TOP + 0.28, z, cols[i % cols.length], { r: 0.03, ry: a * 1.7 });
      }
    }, { name: 'Sprinkles', tol: 1.2 });
    P.part(g => {
      g.sph(0.27, 0.72, TOP + 0.5, 0.42, RED);
      g.sph(0.07, 0.64, TOP + 0.6, 0.6, WHITE);
      g.tube([[0.72, TOP + 0.72, 0.42], [0.78, TOP + 0.95, 0.38], [0.92, TOP + 1.08, 0.3]], 0.035, GREEN);
    }, { name: 'Cherry', tol: 1.3 });
    P.part(g => {
      g.rcyl(0.15, 0.85, 0, TOP + 0.28, 0, BLUE, { b: 0.04, stripe: { cols: [BLUE, WHITE], n: 6, axis: 'y' } });
      g.beam([0, TOP + 1.12, 0], [0, TOP + 1.22, 0], 0.03, DARK);
      g.sph(0.13, 0, TOP + 1.36, 0, 0xffb52e, { s: [1, 1.7, 1] });
    }, { name: 'Candle', tol: 1.3 });
  },
};

// ---------- 29. Sewing Machine ----------
const sewing = {
  id: 'sewing', name: 'Sewing Machine', bg: ['#ffece0', '#ffc6a3'], tint: 0xc0805a, az: 0.45, pol: 1.1,
  build(P) {
    const BODY = 0x6fd6c4;
    P.part(g => g.rbox(3.2, 0.35, 1.4, 0, 0, 0, BODY, { r: 0.12 }), { name: 'Base' });
    P.part(g => g.rbox(0.75, 1.6, 1.0, 1.1, 0.35, 0, BODY, { r: 0.2 }), { name: 'Pillar' });
    P.part(g => g.rbox(2.9, 0.62, 0.92, 0.05, 1.75, 0, BODY, { r: 0.28 }), { name: 'Arm' });
    P.part(g => g.rbox(0.62, 0.9, 0.86, -1.2, 1.12, 0, BODY, { r: 0.2 }), { name: 'Head' });
    P.part(g => { g.beam([-1.2, 1.15, 0.15], [-1.2, 0.52, 0.15], 0.05, SILVER); g.rbox(0.3, 0.06, 0.24, -1.2, 0.42, 0.15, SILVER, { r: 0.02 }); }, { name: 'Needle', tol: 1.35 });
    P.part(g => g.rbox(1.7, 0.04, 1.15, -0.8, 0.35, 0, PINK, { r: 0.02, stripe: { cols: [PINK, WHITE], n: 3, axis: 'x' } }), { name: 'Fabric' });
    P.part(g => g.wheel(0.48, 0.18, 1.6, 1.95, 0, CREAM, RED), { name: 'Hand wheel' });
    P.part(g => { g.beam([0.3, 2.35, 0], [0.3, 2.72, 0], 0.05, SILVER); g.rcyl(0.18, 0.32, 0.3, 2.37, 0, RED, { b: 0.05, stripe: { cols: [RED, 0xffb3b8], n: 8, axis: 'y' } }); }, { name: 'Spool' });
    P.part(g => g.rcyl(0.2, 0.12, 0.55, 2.05, 0.46, DARK, { rx: PI / 2, b: 0.04 }), { name: 'Dial', tol: 1.4 });
  },
};

// ---------- 30. Rocking Horse ----------
const horse = {
  id: 'rockinghorse', name: 'Rocking Horse', bg: ['#dcefff', '#a2cdf7'], tint: 0x5a84bd, az: 0.75, pol: 1.15,
  build(P) {
    const COAT = 0xfff0dc, MANE = 0xff7fb4;
    for (const z of [-0.45, 0.45]) P.part('rocker', g => g.torus(2.2, 0.11, 0, 2.32, z, WOOD, { arc: 1.1, from: -PI / 2 - 0.55, s: [1, 1, 1.6] }), { name: 'Rocker' });
    P.part(g => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.beam([sx * 0.78, 0.3, sz * 0.45], [sx * 0.58, 1.35, sz * 0.24], 0.15, COAT); }, { name: 'Legs' });
    P.part(g => g.sph(0.8, 0, 1.65, 0, COAT, { s: [1.5, 0.75, 0.75] }), { name: 'Body' });
    P.part(g => {
      g.rbox(0.46, 1.0, 0.48, 0.95, 1.72, 0, COAT, { rz: -0.5, r: 0.18 });
      g.rbox(0.95, 0.48, 0.46, 1.42, 2.55, 0, COAT, { rz: -0.3, r: 0.2 });
      for (const s of [-1, 1]) { g.sph(0.07, 1.62, 2.72, s * 0.23, DARK); g.cone(0.09, 0.25, 1.22, 2.98, s * 0.14, COAT); }
    }, { name: 'Head' });
    P.part(g => { for (let i = 0; i < 6; i++) g.sph(0.16, 0.7 + i * 0.12, 1.95 + i * 0.17, 0, MANE); }, { name: 'Mane' });
    P.part(g => g.tube([[-1.15, 1.8, 0], [-1.55, 1.7, 0], [-1.7, 1.15, 0]], 0.11, MANE), { name: 'Tail' });
    P.part(g => { g.rbox(0.85, 0.14, 0.95, -0.05, 2.15, 0, RED, { r: 0.06 }); g.rbox(0.18, 0.3, 0.05, -0.05, 1.85, 0.48, GOLD, { r: 0.03 }); }, { name: 'Saddle' });
    P.part(g => g.beam([1.22, 2.45, -0.42], [1.22, 2.45, 0.42], 0.08, GOLD), { name: 'Handles', tol: 1.3 });
  },
};

// ---------- 31. Typewriter ----------
const typewriter = {
  id: 'typewriter', name: 'Typewriter', bg: ['#fff6d6', '#ffdf8f'], tint: 0xbf8f3a, az: 0.4, pol: 1.0,
  build(P) {
    const BODY = 0x2ec4b6;
    P.part(g => g.rbox(3.0, 0.9, 2.0, 0, 0, 0, BODY, { r: 0.3 }), { name: 'Body' });
    P.part(g => { for (let r = 0; r < 3; r++) for (let k = 0; k < 7 - (r === 2 ? 1 : 0); k++) g.rcyl(0.12, 0.1, -1.0 + k * 0.33 + r * 0.12, 0.88, 0.45 - r * 0.3, CREAM, { b: 0.03, seg: 16 }); }, { name: 'Keys' });
    P.part(g => g.rbox(1.4, 0.1, 0.2, 0, 0.88, 0.78, CREAM, { r: 0.05 }), { name: 'Space bar', tol: 1.25 });
    P.part(g => { g.rcyl(0.28, 2.9, -1.45, 1.25, -0.6, DARK, { rz: -PI / 2, b: 0.06 }); for (const x of [-1.6, 1.6]) g.rcyl(0.2, 0.15, x, 1.25, -0.6, SILVER, { rz: x < 0 ? PI / 2 : -PI / 2, b: 0.04 }); }, { name: 'Roller' });
    P.part(g => {
      const tilt = -0.25;
      g.rbox(1.6, 1.4, 0.03, 0, 1.25, -0.82, 0xffecc8, { rx: tilt, r: 0.01 });
      // Keep the printed strokes bold and clear of both faces of the page.
      for (const side of [-1, 1]) {
        const face = side * 0.027;
        const rows = [[.32,.17,.42], [.35,.42,.29], [.48,.26,.27], [.25,.45], [.42,.22]];
        rows.forEach((words, row) => {
          let x = -.6;
          const y = 1.14 - row * .21;
          words.forEach((width, word) => {
            g.box(width, row % 2 ? .071 : .085, .012, x + width / 2,
              1.25 + y * Math.cos(tilt) - face * Math.sin(tilt),
              -.82 + y * Math.sin(tilt) + face * Math.cos(tilt),
              0x151619, { rx: tilt, g: 0, edge: false });
            x += width + (word % 2 ? .065 : .07);
          });
        });
      }
    }, { name: 'Paper' });
    P.part(g => { g.beam([-1.5, 1.4, -0.6], [-1.95, 1.62, -0.15], 0.06, SILVER); g.sph(0.1, -1.95, 1.62, -0.15, RED); }, { name: 'Return lever', tol: 1.3 });
    for (const x of [-0.85, 0.85]) P.part('spool', g => g.rcyl(0.26, 0.1, x, 0.9, -0.3, RED, { b: 0.03 }), { name: 'Ribbon spool', tol: 1.3 });
    P.part(g => g.rbox(0.9, 0.32, 0.06, 0, 0.95, -0.12, SILVER, { r: 0.04 }), { name: 'Type guide', tol: 1.2 });
  },
};

// ---------- 32. Hot Air Balloon ----------
const balloon = {
  id: 'balloon', name: 'Hot Air Balloon', bg: ['#dff2ff', '#a6d4f7'], tint: 0x5a86b8, az: 0.5, pol: 1.25,
  dragViewByPart: { Crown: { pitch: .62 } },
  build(P) {
    const STR = { cols: [RED, YELLOW, BLUE, WHITE], n: 2 };
    P.part(g => g.rbox(0.9, 0.7, 0.9, 0, 0, 0, 0xd8a066, { r: 0.12, stripe: { cols: [0xd8a066, 0xc48a50], n: 6, axis: 'y' } }), { name: 'Basket' });
    P.part(g => g.rbox(1.02, 0.12, 1.02, 0, 0.68, 0, BROWN, { r: 0.05 }), { name: 'Rim' });
    P.part(g => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.beam([sx * 0.42, 0.78, sz * 0.42], [sx * 0.5, 1.78, sz * 0.5], 0.03, BROWN, { caps: false }); }, { name: 'Ropes' });
    P.part(g => { g.rcyl(0.2, 0.28, 0, 1.55, 0, SILVER, { b: 0.05 }); g.cone(0.13, 0.35, 0, 1.83, 0, ORANGE); }, { name: 'Burner', tol: 1.3 });
    P.part(g => g.lathe([[0.42, 0], [0.9, 0.6], [1.45, 1.3], [1.75, 2.1]], 0, 1.85, 0, RED, { stripe: STR, seg: 48 }), { name: 'Lower balloon' });
    P.part(g => g.ring(1.76, 0.08, 0, 3.95, 0, GOLD, { rx: PI / 2 }), { name: 'Band' });
    P.part(g => g.lathe([[1.75, 0], [1.72, 0.6], [1.42, 1.22], [0.8, 1.66], [0.001, 1.8]], 0, 3.95, 0, RED, { stripe: STR, seg: 48 }), { name: 'Upper balloon' });
    P.part(g => g.sph(0.38, 0, 5.72, 0, RED, { s: [1, 0.45, 1] }), { name: 'Crown', tol: 1.3 });
    for (const s of [-1, 1]) P.part('bag', g => { g.beam([s * 0.46, 0.66, 0], [s * 0.52, 0.45, 0], 0.02, BROWN, { caps: false }); g.sph(0.16, s * 0.54, 0.33, 0, 0xe8d3a8, { s: [1, 1.15, 1] }); }, { name: 'Sandbag', tol: 1.4 });
  },
};

// ---------- 33. Gumball Machine ----------
const gumball = {
  id: 'gumball', name: 'Gumball Machine', bg: ['#fff0f6', '#ffbdd6'], tint: 0xc06486, az: 0.35, pol: 1.15,
  build(P) {
    const BODY = 0xff4f5e;
    P.part(g => g.rcyl(0.92, 0.9, 0, 0.12, 0, BODY, { top: 0.72, b: 0.14 }), { name: 'Stand' });
    P.part(g => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.sph(0.14, sx * 0.6, 0.1, sz * 0.6, DARK, { s: [1, 0.75, 1] }); }, { name: 'Feet', tol: 1.2 });
    P.part(g => g.rcyl(0.82, 0.22, 0, 1.0, 0, BODY, { b: 0.08 }), { name: 'Collar' });
    P.part(g => g.sph(1.05, 0, 2.15, 0, 0xd8f1ff), { name: 'Globe' });
    P.part(g => {
      const cols = [RED, YELLOW, BLUE, GREEN, PURPLE, ORANGE, PINK];
      let k = 0;
      for (let ring = 0; ring < 4; ring++) {
        const el = -0.95 + ring * 0.38, n = 8 + ring;
        for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + ring; g.sph(0.2, Math.cos(el) * Math.cos(a) * 0.94, 2.15 + Math.sin(el) * 0.94, Math.cos(el) * Math.sin(a) * 0.94, cols[k++ % cols.length], { seg: 14 }); }
      }
    }, { name: 'Gumballs' });
    P.part(g => { g.rcyl(0.56, 0.22, 0, 3.08, 0, BODY, { top: 0.42, b: 0.08 }); g.sph(0.14, 0, 3.4, 0, GOLD); }, { name: 'Lid' });
    P.part(g => { g.rbox(0.72, 0.5, 0.18, 0, 0.3, 0.68, SILVER, { r: 0.08 }); g.rbox(0.06, 0.2, 0.04, 0, 0.45, 0.78, DARK, { r: 0.02 }); }, { name: 'Coin plate' });
    P.part(g => { g.rcyl(0.2, 0.14, 0, 0.62, 0.78, CREAM, { rx: PI / 2, b: 0.04 }); g.rbox(0.38, 0.08, 0.08, 0, 0.58, 0.95, CREAM, { r: 0.03 }); }, { name: 'Crank', tol: 1.35 });
    P.part(g => g.rbox(0.36, 0.14, 0.32, 0, 0.12, 0.82, SILVER, { r: 0.05 }), { name: 'Chute', tol: 1.35 });
  },
};

// ---------- 34. Sailboat ----------
const sailboat = {
  id: 'sailboat', name: 'Sailboat', bg: ['#d8f6f3', '#8fdad1'], tint: 0x3f9488, az: 0.6, pol: 1.2,
  build(P) {
    const HULL = 0xff5a5f;
    P.part(g => g.prism([[-0.35, 0.3], [0.5, 0.3], [0.3, -0.5], [-0.1, -0.5]], 0.14, 0, 0, 0, DARK, { bevel: 0.03 }), { name: 'Keel' });
    P.part(g => g.prism([[-1.7, 1.0], [2.4, 1.0], [1.6, 0.25], [-1.4, 0.25]], 1.3, 0, 0, 0, HULL, { bevel: 0.1 }), { name: 'Hull' });
    P.part(g => g.rbox(3.6, 0.08, 1.12, 0.25, 0.98, 0, WOOD, { r: 0.03 }), { name: 'Deck' });
    P.part(g => { g.rbox(1.1, 0.5, 0.8, -0.6, 1.05, 0, WHITE, { r: 0.12 }); for (const x of [-0.85, -0.35]) g.ring(0.09, 0.025, x, 1.3, 0.41, DARK); }, { name: 'Cabin' });
    P.part(g => g.rcyl(0.07, 3.4, 0.4, 1.05, 0, BROWN, { b: 0.02 }), { name: 'Mast' });
    P.part(g => g.beam([0.4, 1.5, 0], [-1.45, 1.5, 0], 0.07, BROWN), { name: 'Boom', tol: 1.3 });
    P.part(g => g.prism([[0, 0], [0, 2.8], [-1.75, 0]], 0.04, 0.32, 1.6, 0, WHITE, { bevel: 0.015 }), { name: 'Mainsail' });
    P.part(g => g.prism([[0, 0], [0, 2.5], [1.75, 0]], 0.04, 0.48, 1.35, 0, YELLOW, { bevel: 0.015 }), { name: 'Jib' });
    P.part(g => g.prism([[0, 0], [0.55, -0.16], [0, -0.32]], 0.03, 0.44, 4.42, 0, BLUE), { name: 'Flag', tol: 1.35 });
    P.part(g => g.ring(0.2, 0.065, -0.6, 1.3, 0.42, RED, { stripe: { cols: [RED, WHITE], n: 4 }, rx: 0 }), { name: 'Lifebuoy', tol: 1.3 });
  },
};

// ---------- 35. Windmill ----------
const windmill = {
  id: 'windmill', name: 'Windmill', bg: ['#e6f8dc', '#b4e59a'], tint: 0x5e9a4a, az: 0.3, pol: 1.15,
  build(P) {
    const hub = [0, 2.78, 0.92];
    P.part(g => g.sph(1.6, 0, 0, 0, 0x7ed67a, { s: [1, 0.28, 1] }), { name: 'Hill' });
    P.part(g => g.rcyl(0.88, 2.45, 0, 0.2, 0, CREAM, { top: 0.6, b: 0.06 }), { name: 'Tower' });
    P.part(g => { g.rbox(0.42, 0.62, 0.08, 0, 0.25, 0.83, BROWN, { r: 0.12 }); }, { name: 'Door', tol: 1.3 });
    for (const x of [-0.24, 0.24]) P.part('window', g => g.rbox(0.22, 0.28, 0.06, x, 1.35, 0.72, GLASS, { r: 0.06 }), { name: 'Window', tol: 1.4 });
    P.part(g => { g.rcyl(1.0, 0.08, 0, 1.0, 0, WOOD, { b: 0.03 }); for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; g.beam([Math.cos(a) * 0.98, 1.08, Math.sin(a) * 0.98], [Math.cos(a) * 0.98, 1.3, Math.sin(a) * 0.98], 0.035, WOOD, { caps: false, seg: 6 }); } g.ring(0.98, 0.03, 0, 1.3, 0, WOOD, { rx: PI / 2 }); }, { name: 'Balcony' });
    P.part(g => g.dome(0.72, 0, 2.6, 0, RED, { s: [1, 1.1, 1] }), { name: 'Roof' });
    P.part(g => g.rcyl(0.16, 0.32, 0, 2.78, 0.62, DARK, { rx: PI / 2, b: 0.04 }), { name: 'Hub', tol: 1.35 });
    for (let k = 0; k < 4; k++) P.part('blade', g => {
      // a wooden spoke with a lattice sail beside it, turned to its quarter of the hub
      const a = PI / 4 + k * PI / 2, dx = -Math.sin(a), dy = Math.cos(a), px = Math.cos(a) * 0.22, py = Math.sin(a) * 0.22;
      g.rbox(0.07, 1.7, 0.05, hub[0], hub[1], hub[2], WOOD, { rz: a, r: 0.03 });
      g.rbox(0.4, 1.25, 0.03, hub[0] + dx * 0.4 + px, hub[1] + dy * 0.4 + py, hub[2] - 0.03, WHITE, { rz: a, r: 0.015, stripe: { cols: [WHITE, 0xe9dcc6], n: 7, axis: 'y' } });
    }, { name: 'Sail' });
  },
};

// ---------- 36. Birdhouse ----------
const birdhouse = {
  id: 'birdhouse', name: 'Birdhouse', bg: ['#fff0df', '#ffcc9c'], tint: 0xc0805a, az: 0.5, pol: 1.12,
  build(P) {
    P.part(g => { g.rbox(1.3, 0.14, 0.32, 0, 0, 0, BROWN, { r: 0.05 }); g.rbox(0.32, 0.14, 1.3, 0, 0, 0, BROWN, { r: 0.05 }); }, { name: 'Stand' });
    P.part(g => g.rbox(0.3, 1.95, 0.3, 0, 0.12, 0, WOOD, { r: 0.08 }), { name: 'Post' });
    P.part(g => g.rbox(1.4, 1.3, 1.2, 0, 2.05, 0, YELLOW, { r: 0.12 }), { name: 'House' });
    for (const s of [-1, 1]) P.part('roof', g => g.beam([0, 3.82, 0], [s * 0.98, 3.12, 0], 0.16, RED, { box: true, d: 1.6 }), { name: 'Roof' });
    P.part(g => g.rcyl(0.26, 0.05, 0, 2.8, 0.58, DARK, { rx: PI / 2, b: 0.02 }), { name: 'Doorway', tol: 1.3 });
    P.part(g => g.beam([0, 2.42, 0.6], [0, 2.42, 0.98], 0.07, WOOD), { name: 'Perch', tol: 1.4 });
    P.part(g => { g.sph(0.2, 0, 2.66, 1.0, BLUE, { s: [0.9, 0.85, 1.2] }); g.sph(0.13, 0, 2.88, 1.1, BLUE); g.cone(0.04, 0.12, 0, 2.86, 1.2, ORANGE, { rx: PI / 2 }); g.sph(0.025, 0.07, 2.92, 1.17, DARK); }, { name: 'Bird', tol: 1.35 });
    P.part(g => g.rbox(0.22, 0.42, 0.22, 0.5, 3.4, -0.35, 0xb04a4a, { r: 0.05 }), { name: 'Chimney', tol: 1.35 });
    P.part(g => { g.rbox(1.0, 0.2, 0.26, 0, 2.08, 0.72, PINK, { r: 0.06 }); [RED, YELLOW, PURPLE, ORANGE].forEach((c, i) => g.sph(0.1, -0.33 + i * 0.22, 2.36, 0.72, c)); }, { name: 'Flower box' });
  },
};

// ---------- 37. Tractor ----------
const tractor = {
  id: 'tractor', name: 'Tractor', bg: ['#fff5cc', '#ffdc7a'], tint: 0xbf8f3a, az: 0.7, pol: 1.12,
  build(P) {
    const G1 = 0x46c35f;
    P.part(g => g.rbox(2.7, 0.5, 1.0, 0, 0.62, 0, G1, { r: 0.15 }), { name: 'Chassis' });
    P.part(g => g.rbox(1.45, 0.72, 0.92, 0.72, 1.1, 0, G1, { r: 0.24 }), { name: 'Hood' });
    P.part(g => {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.rbox(0.1, 1.2, 0.1, -0.65 + sx * 0.45, 1.1, sz * 0.5, YELLOW, { r: 0.04 });
      g.rbox(1.0, 0.45, 1.1, -0.65, 1.1, 0, YELLOW, { r: 0.12 });
      g.rbox(0.05, 0.55, 0.9, -0.17, 1.62, 0, GLASS, { r: 0.04 });
    }, { name: 'Cab' });
    P.part(g => g.rbox(1.3, 0.14, 1.35, -0.65, 2.3, 0, RED, { r: 0.06 }), { name: 'Roof' });
    P.part(g => { g.rcyl(0.07, 0.75, 0.95, 1.8, 0.25, DARK, { b: 0.02 }); g.rcyl(0.1, 0.08, 0.95, 2.53, 0.25, DARK, { b: 0.02 }); }, { name: 'Exhaust', tol: 1.35 });
    for (const s of [-1, 1]) P.part('bigwheel', g => g.wheel(0.8, 0.5, -0.7, 0.8, s * 0.82, TYRE, YELLOW, { ry: PI / 2 }), { name: 'Big wheel' });
    for (const s of [-1, 1]) P.part('smallwheel', g => g.wheel(0.45, 0.34, 1.05, 0.45, s * 0.66, TYRE, YELLOW, { ry: PI / 2 }), { name: 'Small wheel' });
    P.part(g => { g.rbox(0.06, 0.5, 0.7, 1.46, 1.18, 0, 0xffad38, { r: 0.04 }); for (const z of [-0.3, 0.3]) g.rcyl(0.1, 0.06, 1.46, 1.55, z, 0xfff4b0, { rz: -PI / 2, b: 0.02 }); }, { name: 'Grille', tol: 1.25, warmHighlight: true });
  },
};

// ---------- 38. Fire Truck ----------
const firetruck = {
  id: 'firetruck', name: 'Fire Truck', bg: ['#e0f0ff', '#a9cff7'], tint: 0x5a84bd, az: 0.65, pol: 1.1,
  build(P) {
    const R = 0xff3b3b;
    P.part(g => g.rbox(4.3, 0.4, 1.8, 0, 0.42, 0, DARK, { r: 0.12 }), { name: 'Chassis' });
    P.part(g => { g.rbox(2.8, 1.2, 1.8, -0.65, 0.82, 0, R, { r: 0.18 }); for (const s of [-1, 1]) for (const x of [-1.6, -0.65, 0.3]) g.rbox(0.8, 0.8, 0.04, x, 0.98, s * 0.91, 0xd92e2e, { r: 0.08 }); }, { name: 'Body' });
    P.part(g => { g.rbox(1.3, 1.5, 1.8, 1.45, 0.82, 0, R, { r: 0.25 }); g.rbox(0.05, 0.6, 1.5, 2.1, 1.55, 0, GLASS, { r: 0.08 }); for (const s of [-1, 1]) g.rbox(0.7, 0.55, 0.04, 1.45, 1.55, s * 0.91, GLASS, { r: 0.08 }); }, { name: 'Cab' });
    for (const x of [-1.45, 1.4]) for (const s of [-1, 1]) P.part('wheel', g => g.wheel(0.45, 0.36, x, 0.45, s * 0.9, TYRE, SILVER, { ry: PI / 2 }), { name: 'Wheel' });
    P.part(g => g.rcyl(0.45, 0.22, -1.6, 2.02, 0, SILVER, { b: 0.06 }), { name: 'Turntable' });
    P.part(g => {
      for (const z of [-0.32, 0.32]) g.beam([-2.1, 2.3, z], [1.1, 2.62, z], 0.09, WHITE);
      for (let i = 0; i <= 8; i++) { const t = i / 8; g.beam([-2.1 + t * 3.2, 2.3 + t * 0.32, -0.32], [-2.1 + t * 3.2, 2.3 + t * 0.32, 0.32], 0.05, WHITE, { caps: false }); }
    }, { name: 'Ladder' });
    P.part(g => { g.rbox(0.62, 0.16, 0.34, 1.4, 2.32, -0.28, BLUE, { r: 0.06 }); g.rbox(0.62, 0.16, 0.34, 1.4, 2.32, 0.28, R, { r: 0.06 }); }, { name: 'Siren', tol: 1.3 });
    P.part(g => { g.rcyl(0.42, 0.3, -0.65, 1.42, 0.92, YELLOW, { rx: PI / 2, b: 0.06 }); g.ring(0.3, 0.07, -0.65, 1.42, 1.24, 0xf0f0f0); }, { name: 'Hose reel' });
    P.part(g => g.rbox(0.22, 0.32, 1.9, 2.2, 0.3, 0, SILVER, { r: 0.1 }), { name: 'Bumper' });
  },
};

// ---------- 40. Lighthouse ----------
const lighthouse = {
  id: 'lighthouse', name: 'Lighthouse', bg: ['#dbf0ff', '#9fcbf5'], tint: 0x587fb8, az: 0.4, pol: 1.15,
  build(P) {
    const ROCK = 0xa9b3c9, R = 0xff4f5e;
    P.part(g => { g.sph(1.6, 0, 0, 0, ROCK, { s: [1, 0.32, 1] }); g.sph(0.5, 1.1, 0.25, 0.6, 0x96a0b8); g.sph(0.4, -1.0, 0.2, -0.7, 0x96a0b8); }, { name: 'Rocks' });
    P.part(g => g.rcyl(0.92, 1.25, 0, 0.42, 0, WHITE, { top: 0.82, b: 0.06 }), { name: 'Base' });
    P.part(g => g.rcyl(0.82, 1.2, 0, 1.67, 0, R, { top: 0.72, b: 0.05 }), { name: 'Red band' });
    P.part(g => g.rcyl(0.72, 1.2, 0, 2.87, 0, WHITE, { top: 0.62, b: 0.05 }), { name: 'Upper tower' });
    P.part(g => g.rbox(0.42, 0.62, 0.08, 0, 0.45, 0.88, DARK, { r: 0.14 }), { name: 'Door', tol: 1.3 });
    for (const y of [2.15, 3.35]) P.part('window', g => g.rbox(0.22, 0.32, 0.06, 0, y, y < 3 ? 0.78 : 0.68, GLASS, { r: 0.06 }), { name: 'Window', tol: 1.4 });
    P.part(g => { g.rcyl(0.88, 0.12, 0, 4.07, 0, DARK, { b: 0.04 }); for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; g.beam([Math.cos(a) * 0.84, 4.19, Math.sin(a) * 0.84], [Math.cos(a) * 0.84, 4.42, Math.sin(a) * 0.84], 0.035, DARK, { caps: false, seg: 6 }); } g.ring(0.84, 0.03, 0, 4.42, 0, DARK, { rx: PI / 2 }); }, { name: 'Gallery' });
    P.part(g => { g.rcyl(0.5, 0.7, 0, 4.19, 0, 0xfff1a6, { b: 0.03 }); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; g.beam([Math.cos(a) * 0.51, 4.19, Math.sin(a) * 0.51], [Math.cos(a) * 0.51, 4.89, Math.sin(a) * 0.51], 0.04, DARK, { caps: false, seg: 6 }); } }, { name: 'Lantern' });
    P.part(g => { g.cone(0.64, 0.6, 0, 4.89, 0, R, { seg: 32 }); g.sph(0.1, 0, 5.52, 0, GOLD); }, { name: 'Roof' });
  },
};

// ---------- 41. Submarine ----------
const submarine = {
  id: 'submarine', name: 'Submarine', bg: ['#d6f6f2', '#8ad8cc'], tint: 0x3f9488, az: 0.6, pol: 1.12,
  build(P) {
    const Y = 0xffcf33;
    P.part(g => g.sph(1.0, 0, 1.0, 0, Y, { s: [2.3, 1, 1] }), { name: 'Hull' });
    P.part(g => g.rbox(1.0, 0.85, 0.62, -0.1, 1.75, 0, Y, { r: 0.26 }), { name: 'Tower' });
    P.part(g => { g.beam([0.1, 2.55, 0], [0.1, 3.2, 0], 0.09, SILVER); g.beam([0.1, 3.2, 0], [0.42, 3.2, 0], 0.09, SILVER); g.rcyl(0.07, 0.06, 0.45, 3.2, 0, GLASS, { rz: -PI / 2 }); }, { name: 'Periscope', tol: 1.3 });
    for (const x of [-0.9, 0, 0.9]) P.part('porthole', g => { const z = Math.sqrt(Math.max(0, 1 - (x / 2.3) ** 2)) * 0.98; g.ring(0.2, 0.05, x, 1.05, z, SILVER); g.sph(0.17, x, 1.05, z - 0.04, GLASS, { s: [1, 1, 0.4] }); }, { name: 'Porthole', tol: 1.3 });
    P.part(g => { g.rcyl(0.1, 0.2, -2.3, 1.0, 0, DARK, { rz: PI / 2, b: 0.03 }); for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; g.sph(0.28, -2.45, 1.0 + Math.cos(a) * 0.28, Math.sin(a) * 0.28, ORANGE, { s: [0.15, 1, 0.45], rx: a }); } }, { name: 'Propeller' });
    P.part(g => { g.rbox(0.55, 0.95, 0.07, -1.95, 0.55, 0, RED, { r: 0.03 }); g.rbox(0.55, 0.07, 1.3, -1.95, 0.97, 0, RED, { r: 0.03 }); }, { name: 'Tail fins' });
    P.part(g => g.sph(0.2, 2.25, 1.0, 0, 0xfff4b0, { s: [0.6, 1, 1] }), { name: 'Headlight', tol: 1.35 });
    P.part(g => { for (const s of [-1, 1]) g.rbox(0.5, 0.06, 0.5, 1.3, 1.2, s * 0.95, RED, { r: 0.03 }); }, { name: 'Dive planes' });
  },
};

// ---------- 42. Carousel ----------
const carousel = {
  id: 'carousel', name: 'Carousel', bg: ['#ffe9f3', '#ffb7d4'], tint: 0xc06486, az: 0.5, pol: 1.15,
  build(P) {
    P.part(g => g.rcyl(2.0, 0.35, 0, 0, 0, CREAM, { b: 0.1, seg: 48, stripe: { cols: [CREAM, 0xffd0e2], n: 12 } }), { name: 'Platform' });
    P.part(g => g.rcyl(0.26, 2.42, 0, 0.35, 0, GOLD, { b: 0.04, stripe: { cols: [GOLD, WHITE], n: 10, axis: 'y' } }), { name: 'Centre pole' });
    for (let k = 0; k < 4; k++) P.part('horse', g => {
      const a = k / 4 * PI * 2 + PI / 4, x = Math.cos(a) * 1.4, z = Math.sin(a) * 1.4, yaw = -a + PI;
      g.beam([x, 0.35, z], [x, 2.77, z], 0.06, GOLD);
      const fx = Math.cos(a + PI / 2), fz = Math.sin(a + PI / 2);   // facing direction round the ring
      g.sph(0.32, x, 1.35, z, WHITE, { s: [1.5, 0.75, 0.75], ry: yaw });
      g.rbox(0.22, 0.5, 0.24, x + fx * 0.38, 1.4, z + fz * 0.38, WHITE, { r: 0.08, ry: yaw });
      g.rbox(0.42, 0.22, 0.22, x + fx * 0.52, 1.82, z + fz * 0.52, WHITE, { r: 0.08, ry: yaw });
      g.rbox(0.42, 0.06, 0.5, x, 1.58, z, PINK, { r: 0.03, ry: yaw });
      for (const s of [-1, 1]) g.beam([x + s * fx * 0.3, 1.2, z + s * fz * 0.3], [x + s * fx * 0.38, 0.85, z + s * fz * 0.38], 0.08, WHITE);
    }, { name: 'Horse' });
    P.part(g => g.lathe([[0.001, 0], [2.2, 0], [2.12, 0.12], [0.35, 1.05], [0.001, 1.12]], 0, 2.77, 0, PINK, { seg: 48, stripe: { cols: [PINK, WHITE], n: 6 } }), { name: 'Canopy' });
    P.part(g => g.ring(2.16, 0.09, 0, 2.78, 0, GOLD, { rx: PI / 2 }), { name: 'Trim' });
    P.part(g => { for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; g.sph(0.08, Math.cos(a) * 2.1, 2.62, Math.sin(a) * 2.1, i % 2 ? 0xfff4b0 : 0xffd23f); } }, { name: 'Lights', tol: 1.15 });
    P.part(g => { g.beam([0, 3.85, 0], [0, 4.35, 0], 0.05, GOLD); g.prism([[0, 0], [0.45, -0.13], [0, -0.26]], 0.03, 0.02, 4.35, 0, BLUE); g.sph(0.11, 0, 3.9, 0, GOLD); }, { name: 'Flag', tol: 1.35 });
  },
};

// ---------- 43. Rocket ----------
const rocket = {
  id: 'rocket', name: 'Rocket', bg: ['#e9e4ff', '#b6a9f2'], tint: 0x7064c2, az: 0.45, pol: 1.25,
  build(P) {
    P.part(g => { g.rcyl(1.45, 0.2, 0, 0, 0, 0xa9b3c9, { b: 0.06, seg: 48 }); g.ring(1.1, 0.05, 0, 0.2, 0, YELLOW, { rx: PI / 2 }); }, { name: 'Launch pad' });
    P.part(g => g.rcyl(0.46, 0.42, 0, 0.2, 0, DARK, { top: 0.32, b: 0.05 }), { name: 'Engine' });
    P.part(g => g.rcyl(0.74, 2.6, 0, 0.6, 0, WHITE, { b: 0.08, seg: 40 }), { name: 'Body' });
    P.part(g => g.cyl(0.765, 0.765, 0.3, 0, 1.2, 0, RED, { open: true, seg: 40 }), { name: 'Stripe' });
    P.part(g => { g.ring(0.26, 0.07, 0, 2.55, 0.74, SILVER); g.sph(0.21, 0, 2.55, 0.7, GLASS, { s: [1, 1, 0.45] }); }, { name: 'Window', tol: 1.3 });
    for (let k = 0; k < 3; k++) P.part('fin', g => g.prism([[0.66, 0], [1.4, -0.3], [1.4, 0.3], [0.66, 1.05]], 0.1, 0, 0.62, 0, RED, { ry: k / 3 * PI * 2 + PI / 2, bevel: 0.03 }), { name: 'Fin' });
    P.part(g => g.lathe([[0.74, 0], [0.62, 0.62], [0.36, 1.05], [0.001, 1.3]], 0, 3.2, 0, RED, { seg: 40 }), { name: 'Nose cone' });
    P.part(g => {
      for (const z of [-0.35, 0.35]) g.beam([-1.25, 0.2, z], [-1.25, 4.1, z], 0.09, ORANGE);
      for (let i = 0; i < 6; i++) g.beam([-1.25, 0.5 + i * 0.65, -0.35], [-1.25, 0.5 + i * 0.65, 0.35], 0.06, ORANGE, { caps: false });
      g.beam([-1.25, 3.2, 0], [-0.72, 3.2, 0], 0.08, ORANGE);
    }, { name: 'Gantry' });
  },
};

// ---------- 44. Biplane ----------
const plane = {
  id: 'biplane', name: 'Biplane', bg: ['#dbefff', '#9ccaf6'], tint: 0x587fb8, az: 0.75, pol: 1.15,
  build(P) {
    const R = 0xff4f5e, W = 0xffd23f;
    P.part(g => g.sph(0.62, 0, 1.05, 0, R, { s: [2.9, 1, 1] }), { name: 'Fuselage' });
    P.part(g => g.rbox(1.1, 0.12, 4.6, 0.35, 0.92, 0, W, { r: 0.06 }), { name: 'Lower wing' });
    P.part(g => { for (const z of [-1.6, 1.6]) for (const x of [0.0, 0.7]) g.beam([x, 1.0, z], [x + 0.05, 1.98, z], 0.06, BROWN); }, { name: 'Struts' });
    P.part(g => g.rbox(1.05, 0.1, 4.3, 0.4, 1.98, 0, W, { r: 0.05 }), { name: 'Upper wing' });
    P.part(g => g.rcyl(0.6, 0.42, 1.42, 1.05, 0, SILVER, { rz: -PI / 2, b: 0.1 }), { name: 'Cowling' });
    P.part(g => { g.sph(0.14, 1.92, 1.05, 0, RED); for (const s of [-1, 1]) g.rbox(0.05, 0.75, 0.16, 1.92, 1.05, 0, BROWN, { r: 0.04, rz: s > 0 ? 0 : PI, rx: 0.25 }); }, { name: 'Propeller', tol: 1.2 });
    P.part(g => { g.dome(0.35, -0.35, 1.5, 0, GLASS, { s: [1.3, 1, 1] }); g.sph(0.15, -0.45, 1.68, 0, 0x8a5a3c); }, { name: 'Cockpit', tol: 1.3 });
    P.part(g => g.prism([[-0.5, 0], [0.15, 0], [-0.25, 0.8], [-0.6, 0.8]], 0.07, -1.55, 1.2, 0, R, { bevel: 0.02 }), { name: 'Tail fin', tol: 1.2 });
    P.part(g => g.rbox(0.6, 0.08, 1.7, -1.7, 1.12, 0, W, { r: 0.04 }), { name: 'Tailplane', tol: 1.2 });
    P.part(g => { for (const s of [-1, 1]) { g.beam([0.45, 0.6, s * 0.3], [0.5, 0.3, s * 0.55], 0.06, DARK); g.wheel(0.28, 0.16, 0.5, 0.28, s * 0.6, TYRE, WHITE, { ry: PI / 2 }); } }, { name: 'Landing gear' });
    P.part(g => { g.beam([-1.6, 0.75, 0], [-1.7, 0.2, 0], 0.05, DARK); g.wheel(0.12, 0.08, -1.7, 0.12, 0, TYRE, WHITE, { ry: PI / 2 }); }, { name: 'Tail wheel', tol: 1.4 });
  },
};

// ---------- 45. Jukebox ----------
const jukebox = {
  id: 'jukebox', name: 'Jukebox', bg: ['#f2e3ff', '#c9a6f5'], tint: 0x7a5ec2, az: 0.35, pol: 1.12,
  build(P) {
    const BODY = 0xff5a7a, ARCH = 0xff9a3c, RAIN = { cols: [RED, ORANGE, YELLOW, GREEN, BLUE, PURPLE], n: 1.2, axis: 'y' };
    P.part(g => g.rbox(2.1, 0.4, 1.2, 0, 0, 0, BROWN, { r: 0.12 }), { name: 'Base' });
    P.part(g => {
      g.rbox(2.0, 2.0, 1.1, 0, 0.4, 0, BODY, { r: 0.2 });
      g.rbox(0.36, 0.2, 0.05, 0.55, 1.05, 0.56, SILVER, { r: 0.04 });
      g.rbox(0.03, 0.12, 0.02, 0.55, 1.09, 0.59, DARK);
    }, { name: 'Cabinet' });
    P.part(g => g.rcyl(1.0, 1.1, 0, 2.4, -0.55, ARCH, { rx: PI / 2, b: 0.12, seg: 48 }), { name: 'Arch' });
    P.part(g => { g.rbox(1.3, 0.9, 0.06, 0, 1.5, 0.56, 0x7a5ec2, { r: 0.14 }); for (const x of [-0.3, 0.3]) g.rcyl(0.26, 0.03, x, 1.95, 0.6, DARK, { rx: PI / 2 }); }, { name: 'Record window' });
    P.part(g => { g.rbox(1.4, 0.6, 0.06, 0, 0.55, 0.56, GOLD, { r: 0.12 }); for (let i = 0; i < 5; i++) g.rbox(1.2, 0.04, 0.03, 0, 0.64 + i * 0.1, 0.6, BROWN, { r: 0.01 }); }, { name: 'Speaker' });
    for (const s of [-1, 1]) P.part('tube', g => g.rbox(0.18, 2.0, 0.22, s * 0.96, 0.4, 0.48, RED, { r: 0.08, stripe: RAIN }), { name: 'Light tube' });
    P.part(g => g.torus(0.86, 0.08, 0, 2.4, 0.56, YELLOW, { stripe: { cols: [RED, ORANGE, YELLOW, GREEN, BLUE, PURPLE], n: 0.5 } }), { name: 'Arch lights' });
    P.part(g => { for (let i = 0; i < 8; i++) g.rbox(0.12, 0.1, 0.06, -0.49 + i * 0.14, 1.27, 0.57, [RED, YELLOW, GREEN, BLUE][i % 4], { r: 0.03 }); }, { name: 'Buttons', tol: 1.2 });
    P.part(g => g.sph(0.22, 0, 3.55, -0.55, GOLD, { s: [1, 1, 0.6] }), { name: 'Topper', tol: 1.35 });
  },
};

// ---------- 46. Arcade Cabinet ----------
const arcade = {
  id: 'arcade', name: 'Arcade Cabinet', bg: ['#dfe8ff', '#a8b9f5'], tint: 0x5a6ab8, az: 0.55, pol: 1.12,
  build(P) {
    const BODY = 0x4a6cff;
    P.part(g => g.rbox(1.6, 1.4, 1.4, 0, 0, 0, BODY, { r: 0.12 }), { name: 'Base' });
    P.part(g => g.rbox(1.6, 1.6, 1.0, 0, 1.4, -0.2, BODY, { r: 0.12 }), { name: 'Upper cabinet' });
    P.part(g => { g.rbox(1.6, 0.45, 1.15, 0, 3.0, -0.13, YELLOW, { r: 0.1 }); g.rbox(1.2, 0.25, 0.04, 0, 3.1, 0.45, RED, { r: 0.06 }); }, { name: 'Marquee' });
    P.part(g => { g.rbox(1.3, 1.05, 0.06, 0, 1.75, 0.31, DARK, { r: 0.1 }); g.rbox(1.1, 0.85, 0.04, 0, 1.85, 0.34, 0x3fd6a0, { r: 0.08 }); g.rbox(0.18, 0.18, 0.03, -0.2, 2.2, 0.36, YELLOW, { r: 0.04 }); }, { name: 'Screen' });
    P.part(g => g.rbox(1.6, 0.2, 0.7, 0, 1.38, 0.45, RED, { r: 0.08 }), { name: 'Control panel' });
    P.part(g => { g.beam([-0.4, 1.56, 0.5], [-0.4, 1.86, 0.5], 0.06, DARK); g.sph(0.11, -0.4, 1.9, 0.5, RED); }, { name: 'Joystick', tol: 1.4 });
    P.part(g => { [YELLOW, GREEN, BLUE, WHITE].forEach((c, i) => g.rcyl(0.08, 0.07, 0.1 + (i % 2) * 0.22, 1.57, 0.4 + Math.floor(i / 2) * 0.2, c, { b: 0.02, seg: 16 })); }, { name: 'Buttons', tol: 1.35 });
    for (const s of [-1, 1]) P.part('side', g => g.rbox(0.05, 2.9, 1.42, s * 0.82, 0.1, 0, PINK, { r: 0.02, stripe: { cols: [PINK, 0xffb3d6], n: 2.5, axis: 'y' } }), { name: 'Side panel' });
    P.part(g => { g.rbox(0.6, 0.5, 0.04, 0, 0.45, 0.71, SILVER, { r: 0.06 }); for (const x of [-0.13, 0.13]) g.rbox(0.07, 0.16, 0.03, x, 0.6, 0.73, RED, { r: 0.02 }); }, { name: 'Coin door', tol: 1.2 });
    P.part(g => { g.rbox(1.2, 0.2, 0.05, 0, 2.75, 0.33, DARK, { r: 0.05 }); for (let i = 0; i < 6; i++) g.rbox(0.05, 0.12, 0.03, -0.4 + i * 0.16, 2.79, 0.36, SILVER); }, { name: 'Speaker', tol: 1.2 });
  },
};

// ---------- 47. Motorcycle ----------
const motorbike = {
  id: 'motorcycle', name: 'Motorcycle', bg: ['#ffeedd', '#ffc093'], tint: 0xc0805a, az: 0.9, pol: 1.15,
  dragViewByPart: { 'Rear fender': { yaw: 0.15, pitch: 0.68 } },
  build(P) {
    const R = 0xff3b5c;
    const RW = [-1.3, 0.72, 0], FW = [1.35, 0.72, 0];
    P.part(g => { g.beam([-0.6, 1.45, 0], [0.9, 1.7, 0], 0.14, DARK); g.beam([0.9, 1.7, 0], [0.3, 0.6, 0], 0.13, DARK); g.beam([-0.6, 1.45, 0], RW, 0.11, DARK); g.beam([0.3, 0.6, 0], RW, 0.11, DARK); }, { name: 'Frame' });
    P.part(g => { g.rbox(0.8, 0.6, 0.55, -0.05, 0.55, 0, SILVER, { r: 0.12 }); for (let i = 0; i < 3; i++) g.rbox(0.82, 0.04, 0.6, -0.05, 0.75 + i * 0.12, 0, 0xa9b3c9, { r: 0.02 }); }, { name: 'Engine' });
    for (const C of [RW, FW]) P.part('wheel', g => {
      g.ring(0.56, 0.18, C[0], C[1], 0, TYRE, { s: [1, 1, 1.1] });
      g.rcyl(0.38, 0.16, C[0], C[1], -0.08, SILVER, { rx: PI / 2, b: 0.04 });
      g.rcyl(0.12, 0.26, C[0], C[1], -0.13, R, { rx: PI / 2, b: 0.03 });
    }, { name: 'Wheel' });
    P.part(g => g.sph(0.5, 0.35, 1.78, 0, R, { s: [1.3, 0.62, 0.78] }), { name: 'Fuel tank' });
    P.part(g => g.rbox(1.1, 0.2, 0.55, -0.65, 1.52, 0, DARK, { r: 0.09 }), { name: 'Seat' });
    P.part(g => { for (const s of [-1, 1]) g.beam([0.95, 2.05, s * 0.16], FW.map((v, i) => i === 2 ? s * 0.16 : v), 0.08, SILVER); }, { name: 'Front fork' });
    P.part(g => { g.tube([[0.75, 2.35, -0.6], [0.95, 2.2, -0.25], [0.95, 2.2, 0.25], [0.75, 2.35, 0.6]], 0.05, SILVER, { caps: false }); for (const s of [-1, 1]) g.rcyl(0.07, 0.22, 0.75, 2.35, s * 0.52, DARK, { rx: s * PI / 2, b: 0.03 }); }, { name: 'Handlebar' });
    P.part(g => g.rcyl(0.24, 0.22, 1.08, 1.92, 0, CREAM, { rz: -PI / 2, b: 0.06 }), { name: 'Headlight', tol: 1.3 });
    P.part(g => g.tube([[0.15, 0.45, 0.3], [-0.6, 0.45, 0.4], [-1.25, 0.62, 0.42], [-1.55, 0.72, 0.42]], 0.08, SILVER), { name: 'Exhaust' });
    P.part(g => g.torus(0.72, 0.07, ...FW, R, { arc: PI * 0.55, from: PI * 0.2, s: [1, 1, 3.4] }), { name: 'Front fender' });
    P.part(g => g.torus(0.72, 0.07, ...RW, R, { arc: PI * 0.5, from: PI * 0.4, s: [1, 1, 3.4] }), { name: 'Rear fender' });
  },
};

// ---------- 48. Double-Decker Bus ----------
const bus = {
  id: 'bus', name: 'Double-Decker Bus', bg: ['#e6f2ff', '#a9cbf5'], tint: 0x5a80b8, az: 0.65, pol: 1.08,
  build(P) {
    const R = 0xff3b3b;
    P.part(g => g.rbox(4.6, 1.45, 1.9, 0, 0.4, 0, R, { r: 0.3 }), { name: 'Lower deck' });
    P.part(g => g.rbox(4.6, 1.35, 1.9, 0, 1.85, 0, R, { r: 0.42 }), { name: 'Upper deck' });
    P.part(g => g.rbox(4.64, 0.12, 1.94, 0, 1.8, 0, CREAM, { r: 0.05 }), { name: 'Stripe' });
    P.part(g => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.rbox(0.82, 0.55, 0.04, -1.7 + i * 0.95, 1.05, s * 0.96, GLASS, { r: 0.1 }); }, { name: 'Lower windows' });
    P.part(g => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.rbox(0.82, 0.55, 0.04, -1.55 + i * 0.95, 2.25, s * 0.96, GLASS, { r: 0.1 }); }, { name: 'Upper windows' });
    for (const x of [-1.45, 1.45]) for (const s of [-1, 1]) P.part('wheel', g => g.wheel(0.46, 0.34, x, 0.46, s * 0.92, TYRE, SILVER, { ry: PI / 2 }), { name: 'Wheel' });
    P.part(g => { g.rbox(0.05, 0.7, 1.55, 2.31, 0.95, 0, GLASS, { r: 0.1 }); g.rbox(0.05, 0.3, 1.2, 2.31, 2.6, 0, DARK, { r: 0.06 }); g.rbox(0.03, 0.14, 0.8, 2.34, 2.68, 0, YELLOW, { r: 0.03 }); }, { name: 'Windscreen & sign' });
    P.part(g => { for (const z of [-0.65, 0.65]) g.rcyl(0.15, 0.08, 2.3, 0.65, z, 0xfff4b0, { rz: -PI / 2, b: 0.03 }); }, { name: 'Headlights', tol: 1.3 });
    P.part(g => g.rbox(0.55, 1.1, 0.04, 1.7, 0.45, 0.97, DARK, { r: 0.08 }), { name: 'Door', tol: 1.2 });
    P.part(g => g.rbox(0.22, 0.3, 2.0, 2.38, 0.28, 0, SILVER, { r: 0.1 }), { name: 'Bumper' });
  },
};

// ---------- 49. Space Rover ----------
const rover = {
  id: 'rover', name: 'Space Rover', bg: ['#ece6ff', '#bbaef3'], tint: 0x7064c2, az: 0.6, pol: 1.1,
  build(P) {
    const BODY = 0xf5f7ff, GOLDF = 0xffc93c, PANEL = 0x3b6fd8;
    P.part(g => { g.rbox(2.4, 0.7, 1.6, 0, 0.95, 0, BODY, { r: 0.2 }); g.rbox(2.42, 0.12, 1.62, 0, 1.2, 0, GOLDF, { r: 0.05 }); }, { name: 'Body' });
    P.part(g => { for (const s of [-1, 1]) { g.beam([-1.1, 0.42, s * 0.95], [1.1, 0.42, s * 0.95], 0.08, SILVER); for (const x of [-0.8, 0.8]) g.beam([x, 0.95, s * 0.75], [x * 1.3, 0.42, s * 0.95], 0.09, SILVER); } }, { name: 'Suspension' });
    for (const x of [-1.1, 0, 1.1]) for (const s of [-1, 1]) P.part('wheel', g => g.wheel(0.4, 0.32, x, 0.4, s * 1.08, 0x8a93ab, DARK, { ry: PI / 2 }), { name: 'Wheel' });
    for (const s of [-1, 1]) P.part('panel', g => { g.rbox(1.15, 0.06, 1.3, s * 0.65, 1.78, 0, PANEL, { r: 0.02, rz: -s * 0.18, stripe: { cols: [PANEL, 0x5a8af0], n: 3, axis: 'x' } }); g.beam([s * 0.35, 1.65, 0], [s * 0.35, 1.78, 0], 0.06, SILVER); }, { name: 'Solar panel' });
    P.part(g => { g.beam([0.95, 1.7, 0.5], [0.95, 2.6, 0.5], 0.08, SILVER); g.rbox(0.5, 0.3, 0.42, 0.95, 2.6, 0.5, BODY, { r: 0.08 }); for (const z of [0.38, 0.62]) g.rcyl(0.07, 0.06, 1.2, 2.75, z, DARK, { rz: -PI / 2 }); }, { name: 'Camera mast' });
    P.part(g => { g.beam([-0.8, 1.65, -0.45], [-0.8, 2.05, -0.45], 0.06, SILVER); g.dome(0.4, -0.8, 2.42, -0.45, SILVER, { rx: PI }); g.sph(0.05, -0.8, 2.2, -0.45, RED); }, { name: 'Antenna dish' });
    P.part(g => { g.beam([1.15, 1.1, -0.45], [1.75, 1.45, -0.45], 0.08, SILVER); g.beam([1.75, 1.45, -0.45], [2.0, 0.85, -0.45], 0.07, SILVER); g.sph(0.1, 1.75, 1.45, -0.45, GOLDF); g.torus(0.1, 0.03, 2.0, 0.78, -0.45, DARK, { rz: PI }); }, { name: 'Robot arm' });
    P.part(g => { for (const z of [-0.45, 0.45]) g.rcyl(0.12, 0.06, 1.2, 1.05, z, 0xfff4b0, { rz: -PI / 2, b: 0.02 }); }, { name: 'Headlights', tol: 1.35 });
  },
};

// ---------- 50. Pirate Ship ----------
const pirate = {
  id: 'pirateship', name: 'Pirate Ship', bg: ['#d9f5f2', '#8dd6cc'], tint: 0x3f9488, az: 1.15, pol: 1.15,
  build(P) {
    const HULL = 0x8a5a3c, SAIL = 0xfff3dc;
    P.part(g => g.sph(3.0, 0.1, 0.05, 0, 0x5ab8f0, { s: [1.1, 0.1, 0.6] }), { name: 'Sea' });
    P.part(g => { g.prism([[-2.3, 0], [1.8, 0], [2.7, 1.2], [-2.6, 1.5]], 1.6, 0, 0.05, 0, HULL, { bevel: 0.1 }); g.prism([[-2.25, 0.55], [2.15, 0.55], [2.35, 0.75], [-2.4, 0.75]], 1.64, 0, 0.05, 0, GOLD); }, { name: 'Hull' });
    P.part(g => g.rbox(4.5, 0.1, 1.42, 0.15, 1.2, 0, WOOD, { r: 0.04 }), { name: 'Deck' });
    P.part(g => { g.rbox(1.05, 0.85, 1.5, -1.95, 1.25, 0, 0xb27a52, { r: 0.12 }); for (const z of [-0.4, 0.4]) g.rbox(0.05, 0.3, 0.3, -2.48, 1.55, z, 0xfff1a6, { r: 0.05 }); }, { name: "Captain's cabin" });
    P.part(g => g.rcyl(0.1, 3.7, 0.2, 1.25, 0, BROWN, { top: 0.07, b: 0.02 }), { name: 'Main mast' });
    P.part(g => g.rcyl(0.09, 2.7, 1.55, 1.25, 0, BROWN, { top: 0.06, b: 0.02 }), { name: 'Fore mast' });
    P.part(g => g.sph(1, 0.28, 3.0, 0, SAIL, { s: [0.16, 0.85, 1.0], stripe: { cols: [SAIL, 0xff5a5f], n: 2.5, axis: 'y' } }), { name: 'Main sail' });
    P.part(g => g.sph(1, 1.62, 2.65, 0, SAIL, { s: [0.14, 0.62, 0.78], stripe: { cols: [SAIL, 0xff5a5f], n: 2.5, axis: 'y' } }), { name: 'Fore sail' });
    P.part(g => { g.rcyl(0.32, 0.26, 0.2, 4.0, 0, WOOD, { b: 0.04 }); }, { name: "Crow's nest", tol: 1.3 });
    P.part(g => { g.prism([[0, 0], [0.75, 0], [0.75, -0.48], [0, -0.48]], 0.03, 0.23, 4.92, 0, DARK); g.sph(0.09, 0.6, 4.7, 0.02, WHITE, { s: [1, 1, 0.3] }); }, { name: 'Jolly Roger', tol: 1.3 });
    for (const x of [-0.7, 0.6]) P.part('cannon', g => g.rcyl(0.12, 0.42, x, 0.88, 0.78, DARK, { rx: PI / 2, top: 0.1, b: 0.04 }), { name: 'Cannon', tol: 1.35 });
    P.part(g => g.beam([2.55, 1.3, 0], [3.45, 1.85, 0], 0.09, BROWN), { name: 'Bowsprit', tol: 1.3 });
  },
};

// ---------- Coffee Machine ----------
// a sunny little espresso machine: tower at the back, brew head over a cup on the drip tray
const coffee = {
  id: 'coffee', name: 'Coffee Machine', bg: ['#fff3dc', '#ffd59a'], tint: 0xb98a4a, az: 0.5, pol: 1.08,
  build(P) {
    const BODY = 0xffc94a, TOPC = 0xff8a5c, COFFEE = 0x7a4a2c;
    P.part(g => {
      g.rbox(2.3, 0.28, 1.75, 0, 0, 0.05, SILVER, { r: 0.12 });
      for (let i = 0; i < 4; i++) g.rbox(1.3, 0.03, 0.06, 0, 0.27, 0.05 + (i - 1.5) * 0.24, 0x9aa6bd, { r: 0.015 });
    }, { name: 'Drip tray' });
    P.part(g => g.rbox(2.1, 2.3, 0.95, 0, 0.28, -0.4, BODY, { r: 0.3 }), { name: 'Body' });
    P.part(g => g.rbox(2.3, 0.6, 1.75, 0, 2.5, 0.0, TOPC, { r: 0.28 }), { name: 'Top' });
    P.part(g => {
      g.rcyl(0.34, 0.26, 0, 2.24, 0.4, SILVER, { b: 0.07 });
      g.beam([0.25, 2.33, 0.55], [0.95, 2.33, 1.05], 0.14, DARK);
    }, { name: 'Portafilter' });
    P.part(g => {
      g.lathe([[0.001, 0], [0.3, 0], [0.4, 0.12], [0.44, 0.62], [0.38, 0.62], [0.34, 0.16], [0.001, 0.12]], 0, 0.28, 0.4, WHITE);
      g.rcyl(0.37, 0.04, 0, 0.82, 0.4, COFFEE, { b: 0.01 });
      g.torus(0.14, 0.045, 0.46, 0.57, 0.4, WHITE, { rz: -PI / 2 });
    }, { name: 'Cup', tol: 1.25 });
    P.part(g => {
      g.rcyl(0.27, 0.08, -0.6, 2.8, 0.86, WHITE, { rx: PI / 2, b: 0.03 });
      g.beam([-0.6, 2.8, 0.95], [-0.47, 2.92, 0.95], 0.04, RED);
    }, { name: 'Dial', tol: 1.35 });
    P.part(g => { for (const [x, c] of [[0.35, GREEN], [0.78, BLUE]]) g.rcyl(0.13, 0.08, x, 2.8, 0.86, c, { rx: PI / 2, b: 0.03 }); }, { name: 'Buttons', tol: 1.35 });
    P.part(g => {
      g.tube([[-1.1, 2.55, 0.35], [-1.3, 2.4, 0.45], [-1.32, 1.55, 0.55]], 0.06, SILVER);
      g.rcyl(0.09, 0.12, -1.32, 1.45, 0.55, SILVER, { b: 0.03 });
    }, { name: 'Steam wand', tol: 1.3 });
  },
};

export const objects3 = [duck, fridge, coffee, cake, sewing, horse, typewriter, balloon, gumball, sailboat, windmill,
  birdhouse, tractor, firetruck, lighthouse, submarine, carousel, rocket, plane, jukebox,
  arcade, motorbike, bus, rover, pirate];
