// Chapters: ten little worlds of five objects each. Every world is a simple low-poly diorama built
// with the same geometry kit as the objects, plus five "spots" where its objects stand once built.
//
//   id        stable key (saves, translations)        emoji  icon shown beside the world's name
//   objects   level ids in build order                 bg     background gradient [top, bottom]
//   az/pol    camera angles for the diorama           turn   how far the player may swing the view (radians)
//   env(g)    builds the scenery (floor top at y = 0; the diorama spans about x, z ∈ [-4, 4])
//   spots     { id, x, y, z, ry, h }: where each object stands, its yaw, and its height in world units
//
// Objects keep their own geometry, colours and materials: the world just scales them to `h` and
// stands them on their spot.
const PI = Math.PI;
const W = 8;                       // floor size
const H = W / 2;
const CREAM = 0xfff3df, WHITE = 0xf7f9ff, DARK = 0x3a4466, GREEN = 0x6fcf6b, LEAF = 0x4fb85c;

// ---------- scenery helpers ----------
const base = (g, top, side, o = {}) => {
  g.rbox(W + 0.5, 0.6, W + 0.5, 0, -0.66, 0, side, { r: 0.28, g: 0.25 });
  g.rbox(W + 0.1, 0.1, W + 0.1, 0, -0.1, 0, top, { r: 0.05, g: 0.05, ...(o.stripe ? { stripe: o.stripe } : {}) });
};
const walls = (g, back, left, o = {}) => {
  const h = o.h ?? 3.9, t = 0.3;
  g.rbox(W + 0.1, h, t, 0, 0, -H + t / 2 - 0.05, back, { r: 0.08, g: 0.08, ...(o.backStripe ? { stripe: o.backStripe } : {}) });
  g.rbox(t, h, W + 0.1, -H + t / 2 - 0.05, 0, 0, left, { r: 0.08, g: 0.08, ...(o.leftStripe ? { stripe: o.leftStripe } : {}) });
  // skirting boards
  g.rbox(W, 0.22, 0.08, 0.05, 0, -H + 0.32, o.trim ?? WHITE, { r: 0.03 });
  g.rbox(0.08, 0.22, W, -H + 0.32, 0, 0.05, o.trim ?? WHITE, { r: 0.03 });
};
// a window on the back wall (x = centre, y = bottom edge)
const windowBack = (g, x, y, o = {}) => {
  const z = -H + 0.38, w = o.w ?? 1.7, h = o.h ?? 1.45;
  g.rbox(w + 0.2, h + 0.2, 0.12, x, y - 0.1, z, o.frame ?? WHITE, { r: 0.06 });
  g.rbox(w, h, 0.08, x, y, z + 0.03, o.sky ?? 0x9fd8ff, { r: 0.04, g: 0.3 });
  g.sph(0.45, x - w * 0.18, y + 0.15, z + 0.06, 0x7fd66b, { s: [1.4, 0.6, 0.2] });
  g.rbox(0.07, h, 0.1, x, y, z + 0.06, o.frame ?? WHITE, { r: 0.02 });
  g.rbox(w, 0.07, 0.1, x, y + h / 2, z + 0.06, o.frame ?? WHITE, { r: 0.02 });
  g.rbox(w + 0.4, 0.1, 0.32, x, y - 0.12, z + 0.12, o.frame ?? WHITE, { r: 0.04 });   // sill
  if (o.curtain) {
    g.beam([x - w / 2 - 0.4, y + h + 0.25, z + 0.18], [x + w / 2 + 0.4, y + h + 0.25, z + 0.18], 0.07, 0xd99a5b);
    for (const s of [-1, 1]) g.rbox(0.48, h + 0.5, 0.12, x + s * (w / 2 + 0.12), y - 0.25, z + 0.2, o.curtain, { r: 0.06, stripe: { cols: [o.curtain, o.curtain2 ?? o.curtain], n: 5, axis: 'x' } });
  }
};
const frameBack = (g, x, y, o = {}) => {
  const z = -H + 0.36;
  g.rbox(0.95, 0.75, 0.08, x, y, z, o.frame ?? 0xf0a25a, { r: 0.04 });
  g.rbox(0.75, 0.55, 0.05, x, y + 0.1, z + 0.04, o.art ?? 0xbfe7ff, { r: 0.02 });
  g.prism([[-0.3, 0], [0.05, 0.38], [0.3, 0]], 0.03, x, y + 0.12, z + 0.08, o.hill ?? 0x6fcf6b);
  g.sph(0.07, x + 0.2, y + 0.5, z + 0.08, 0xffd23f);
};
// a shelf on the left wall at height y (top surface), centred on z
const shelfLeft = (g, z, y, len = 1.5, books = true) => {
  const x = -H + 0.55;
  g.rbox(0.55, 0.08, len, x, y - 0.08, z, 0xd99a5b, { r: 0.03 });
  if (books) [0xff5a5f, 0x3d9bff, 0xffd23f, 0x4cd282].forEach((c, i) => g.rbox(0.36, 0.42 - (i % 2) * 0.08, 0.12, x, y, z + len / 2 - 0.15 - i * 0.14, c, { r: 0.02 }));
};
const plant = (g, x, z, s = 1, pot = 0xffffff) => {
  g.rcyl(0.32 * s, 0.5 * s, x, 0, z, pot, { top: 0.38 * s, b: 0.06 });
  for (const [dx, dy, dz, r] of [[0, 0.95, 0, 0.42], [0.22, 0.75, 0.12, 0.3], [-0.2, 0.8, -0.1, 0.3], [0.05, 1.25, -0.05, 0.25]]) g.sph(r * s, x + dx * s, dy * s, z + dz * s, LEAF, { s: [1, 0.9, 1] });
};
const bush = (g, x, z, s = 1, c = GREEN) => { for (const [dx, dy, dz, r] of [[0, 0.3, 0, 0.42], [0.35, 0.22, 0.1, 0.3], [-0.32, 0.2, -0.05, 0.3]]) g.sph(r * s, x + dx * s, dy * s, z + dz * s, c); };
const rug = (g, x, z, r, c1, c2) => { g.rcyl(r, 0.05, x, 0, z, c1, { b: 0.02, seg: 48 }); g.rcyl(r * 0.7, 0.06, x, 0, z, c2, { b: 0.02, seg: 48 }); };
const tree = (g, x, z, s = 1) => { g.rcyl(0.13 * s, 1.0 * s, x, 0, z, 0xb07a4f, { b: 0.03 }); g.sph(0.7 * s, x, 1.45 * s, z, LEAF); g.sph(0.5 * s, x + 0.35 * s, 1.15 * s, z + 0.2 * s, GREEN); };
const flowers = (g, x, z, c) => { for (let i = 0; i < 5; i++) { const a = i * 1.3; g.beam([x + Math.cos(a) * 0.2, 0, z + Math.sin(a) * 0.2], [x + Math.cos(a) * 0.2, 0.32, z + Math.sin(a) * 0.2], 0.04, LEAF, { caps: false }); g.sph(0.09, x + Math.cos(a) * 0.2, 0.36, z + Math.sin(a) * 0.2, c); } };
const fence = (g, from, to, c = WHITE) => {
  const n = Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.42);
  for (let i = 0; i <= n; i++) { const t = i / n, x = from[0] + (to[0] - from[0]) * t, z = from[1] + (to[1] - from[1]) * t; g.rbox(0.14, 0.75, 0.08, x, 0, z, c, { r: 0.04, ry: Math.atan2(to[0] - from[0], to[1] - from[1]) }); }
  for (const y of [0.25, 0.55]) g.beam([from[0], y, from[1]], [to[0], y, to[1]], 0.06, c, { box: true, d: 0.05 });
};
// a round pedestal table; `y` lifts it (e.g. onto a rug, so the foot doesn't flicker against it)
const table = (g, x, z, r, h, top, leg, y = 0) => { g.rcyl(r, 0.12, x, y + h - 0.12, z, top, { b: 0.04 }); g.rcyl(0.12, h - 0.12, x, y, z, leg, { b: 0.03 }); g.rcyl(r * 0.5, 0.06, x, y, z, leg, { b: 0.02 }); };

export const chapters = [
  {
    id: 'home', emoji: '🏠', objects: ['lamp', 'vacuum', 'fishtank', 'clock', 'tv'], bg: ['#cfe6ff', '#8cc2f7'], az: 0.72, pol: 1.02,
    env(g) {
      base(g, 0xf8cf98, 0xe39a5c, { stripe: { cols: [0xf8cf98, 0xf1c084], n: 1.6, axis: 'x' } });
      walls(g, 0xfff1e0, 0xffe4cf);
      windowBack(g, -1.3, 1.45, { curtain: 0x7fb6ff, curtain2: 0x9ac6ff });
      frameBack(g, 1.0, 2.45);
      shelfLeft(g, 0.6, 2.3, 1.5, false);
      shelfLeft(g, -1.6, 1.6, 1.2);
      rug(g, 0.2, 0.7, 2.1, 0x8cc2ff, 0xdcecff);
      table(g, -2.75, -1.1, 0.55, 0.8, 0xffffff, 0xd99a5b);   // side table for the lamp

      // Study desk under the window, with its chair facing the desktop.
      const wood = 0xc48b63, top = 0xe7b782, seat = 0x66aaa2;
      const deskX = -1.27, deskZ = -2.96;
      g.rbox(1.78, 0.14, 0.93, deskX, 0.92, deskZ, top, { r: 0.06 });
      for (const dx of [-0.74, 0.74]) for (const dz of [-0.32, 0.32]) {
        g.rbox(0.13, 0.94, 0.13, deskX + dx, 0, deskZ + dz, wood, { r: 0.035 });
      }
      g.rbox(0.56, 0.22, 0.72, deskX + 0.47, 0.71, deskZ, wood, { r: 0.045 });
      g.rbox(0.22, 0.046, 0.075, deskX + 0.47, 0.79, deskZ + 0.37, CREAM, { r: 0.02 });

      const chairX = -1.42, chairZ = -1.85;
      for (const dx of [-0.28, 0.28]) for (const dz of [-0.26, 0.26]) {
        g.rbox(0.10, 0.51, 0.10, chairX + dx, 0, chairZ + dz, wood, { r: 0.028 });
      }
      g.rbox(0.73, 0.12, 0.68, chairX, 0.50, chairZ, seat, { r: 0.055 });
      for (const dx of [-0.28, 0.28]) g.rbox(0.10, 0.61, 0.11, chairX + dx, 0.53, chairZ + 0.26, wood, { r: 0.028 });
      g.rbox(0.73, 0.24, 0.14, chairX, 0.92, chairZ + 0.26, seat, { r: 0.045 });
      plant(g, -3.2, -3.2, 1.1);
      plant(g, 3.3, -3.2, 0.8, 0xffd2b0);
    },
    spots: [
      { id: 'fishtank', x: 0.45, z: 0.75, ry: 0.15, h: 1.55 },
      { id: 'lamp', x: -2.75, y: 0.8, z: -1.1, ry: 0.9, h: 1.15 },
      { id: 'vacuum', x: -1.88, z: 1.22, ry: 0.95, h: 1.30 },
      { id: 'clock', x: -3.35, y: 2.3, z: 0.6, ry: PI / 2, h: 0.75 },
      { id: 'tv', x: 2.0, z: -2.55, ry: -0.2, h: 2.0 },
    ],
  },
  {
    id: 'garage', emoji: '🛹', objects: ['skateboard', 'scooter', 'bicycle', 'racer', 'motorcycle'], bg: ['#e4ecf7', '#a9bcd9'], az: 0.72, pol: 1.0,
    env(g) {
      base(g, 0xc4ccd8, 0x8d97ad);
      walls(g, 0x8fb3e8, 0xa6c4ee, { trim: 0x5f7399 });
      // garage door, pegboard with tools, tyre stack, toolbox
      g.rbox(3.4, 2.9, 0.1, 0.9, 0, -H + 0.36, 0xe8eef8, { r: 0.05, stripe: { cols: [0xe8eef8, 0xcfd9ea], n: 3, axis: 'y' } });
      g.rbox(0.08, 1.4, 2.4, -H + 0.36, 1.5, 0.6, 0xd9a066, { r: 0.03 });
      for (const [z, y, c] of [[-0.2, 2.3, 0xff5a5f], [0.5, 2.1, 0xffd23f], [1.2, 2.35, 0x3d9bff]]) g.rbox(0.08, 0.6, 0.14, -H + 0.45, y - 0.3, z, c, { r: 0.04 });
      for (let i = 0; i < 3; i++) g.wheel(0.42, 0.26, 3.1, 0.13 + i * 0.27, -3.1, 0x3a3f58, 0x8d97ad, { rz: PI / 2, cap: false });
      g.rbox(0.9, 0.55, 0.5, -3.0, 0, 3.0, 0xff5a5f, { r: 0.08 });
      g.sph(0.7, -0.6, 0.01, 0.9, 0x9aa5bb, { s: [1, 0.02, 0.7] });   // oil stain
    },
    spots: [
      { id: 'racer', x: 0.8, z: -1.6, ry: 0.15, h: 0.85 },
      { id: 'motorcycle', x: -2.0, z: -1.8, ry: 0.25, h: 1.35 },
      { id: 'bicycle', x: 1.9, z: 1.6, ry: 0.2, h: 1.45 },
      { id: 'scooter', x: -2.3, z: 1.1, ry: 0.3, h: 1.35 },
      { id: 'skateboard', x: -0.4, z: 2.6, ry: 0.3, h: 0.36 },
    ],
  },
  {
    id: 'studio', emoji: '🎨', objects: ['camera', 'guitar', 'headphones', 'sewing', 'typewriter'], bg: ['#ebe2ff', '#bba8f4'], az: 0.72, pol: 1.02,
    env(g) {
      base(g, 0xe8b98a, 0xb98055, { stripe: { cols: [0xe8b98a, 0xdcaa7a], n: 1.6, axis: 'z' } });
      walls(g, 0xf1e8ff, 0xe4d6ff);
      // long desk along the back wall
      g.rbox(5.4, 0.14, 1.3, 0.1, 1.15, -H + 0.85, 0xffd23f, { r: 0.05 });
      for (const x of [-2.4, 2.6]) g.rbox(0.14, 1.15, 1.1, x, 0, -H + 0.85, 0xe8a83a, { r: 0.04 });
      frameBack(g, -1.6, 2.4, { art: 0xffe0ef, hill: 0xa46bff });
      frameBack(g, 1.4, 2.6, { art: 0xdff6ff, hill: 0xff9a3c, frame: 0x7fb6ff });
      // easel and a stool
      g.beam([-3.2, 0, 1.9], [-2.9, 2.2, 1.4], 0.08, 0xb07a4f); g.beam([-2.4, 0, 1.6], [-2.9, 2.2, 1.4], 0.08, 0xb07a4f);
      g.rbox(1.1, 0.8, 0.06, -2.85, 1.15, 1.45, WHITE, { r: 0.03, ry: 0.9, rx: -0.15 });
      g.rcyl(0.42, 0.12, -1.0, 0.75, 1.7, 0xff6fa8, { b: 0.04 }); g.rcyl(0.08, 0.75, -1.0, 0, 1.7, DARK);
      rug(g, 0.8, 1.0, 1.6, 0xffb3d6, 0xffe2ef);
      g.rcyl(0.55, 0.42, 0.9, 0, 1.2, 0xa46bff, { top: 0.5, b: 0.18 });   // pouf
      plant(g, 3.3, 1.0, 0.85, 0xffd2b0);
    },
    spots: [
      { id: 'typewriter', x: -0.9, y: 1.29, z: -3.05, ry: 0.15, h: 0.8 },
      { id: 'sewing', x: 1.3, y: 1.29, z: -3.05, ry: -0.2, h: 1.0 },
      { id: 'camera', x: -1.0, y: 0.87, z: 1.7, ry: 0.7, h: 0.66 },
      { id: 'headphones', x: 0.9, y: 0.42, z: 1.2, ry: 0.5, h: 0.72 },
      { id: 'guitar', x: 2.7, z: -0.9, ry: 0.35, h: 2.1 },
    ],
  },
  {
    id: 'retro', emoji: '📻', objects: ['radio', 'phone', 'fan', 'jukebox', 'arcade'], bg: ['#ffe9d6', '#ffbf94'], az: 0.72, pol: 1.02,
    env(g) {
      base(g, 0x4c5a8f, 0x2b3556);
      walls(g, 0xff9a3c, 0xffb86b, { backStripe: { cols: [0xff9a3c, 0xffb86b], n: 3.5, axis: 'x' }, trim: 0x2b3556 });
      g.sph(0.35, 0.9, 3.3, 0.9, 0xd8e3ff, { seg: 8, flat: true });   // disco ball
      g.beam([0.9, 3.65, 0.9], [0.9, 3.9, 0.9], 0.03, DARK);
      table(g, -2.55, 1.3, 0.75, 1.0, 0x4cd282, 0x2b3556);
      table(g, 0.5, 1.4, 0.8, 0.7, 0xfff0dc, 0x2b3556, 0.06);   // stands on the rug
      g.rcyl(0.45, 0.8, 2.6, 0, 1.4, 0xffd23f, { top: 0.4, b: 0.08 });   // stool
      rug(g, 0.4, 1.3, 1.9, 0x4cd2c1, 0xa8f0e6);
    },
    spots: [
      { id: 'jukebox', x: -2.3, z: -2.6, ry: 0.4, h: 2.45 },
      { id: 'arcade', x: 1.9, z: -2.7, ry: -0.2, h: 2.6 },
      { id: 'radio', x: -2.55, y: 1.0, z: 1.3, ry: 1.0, h: 0.9 },
      { id: 'phone', x: 0.5, y: 0.76, z: 1.4, ry: 0.4, h: 0.68 },
      { id: 'fan', x: 2.6, y: 0.8, z: 1.4, ry: 0.4, h: 1.15 },
    ],
  },
  {
    id: 'kitchen', emoji: '🍳', objects: ['coffee', 'toaster', 'mug', 'fridge', 'cake'], bg: ['#dcf7ea', '#99dfc2'], az: 0.72, pol: 1.0,
    env(g) {
      base(g, 0xfff6e8, 0xc9926a, { stripe: { cols: [0xfff6e8, 0xb9e6d6], n: 2.5, axis: 'x' } });
      walls(g, 0xd9f5ea, 0xc6eedd, { backStripe: { cols: [0xd9f5ea, 0xe9faf3], n: 4, axis: 'y' } });
      // counter with cupboards along the back wall
      g.rbox(5.4, 1.38, 1.15, -0.4, 0, -H + 0.85, 0xffffff, { r: 0.08 });
      g.rbox(5.6, 0.14, 1.3, -0.4, 1.38, -H + 0.85, 0xe8a868, { r: 0.05 });
      for (let i = 0; i < 4; i++) { g.rbox(1.22, 1.1, 0.06, -2.4 + i * 1.33, 0.14, -H + 1.44, 0xbfeee0, { r: 0.05 }); g.rbox(0.3, 0.07, 0.07, -2.4 + i * 1.33, 1.0, -H + 1.5, DARK, { r: 0.03 }); }
      // wall cupboards and a window on the left wall
      g.rbox(2.6, 0.9, 0.6, -1.4, 2.65, -H + 0.45, 0xffffff, { r: 0.06 });
      g.rbox(1.2, 1.2, 0.12, -H + 0.36, 1.75, -0.6, WHITE, { r: 0.05, ry: PI / 2 });
      g.rbox(1.0, 1.0, 0.08, -H + 0.4, 1.85, -0.6, 0x9fd8ff, { r: 0.03, ry: PI / 2 });
      g.rbox(1.5, 0.1, 0.4, -H + 0.45, 1.66, -0.6, WHITE, { r: 0.03, ry: PI / 2 });
      rug(g, 1.0, 0.9, 1.75, 0xffd23f, 0xfff0b0);
      table(g, 1.0, 0.9, 1.05, 1.05, 0xffb3c8, 0xe8a868, 0.06);   // stands on the rug
      plant(g, 3.3, 0.6, 0.95, 0x6cc3ff);
      for (const [x, z] of [[2.3, 1.4], [-0.2, 1.6]]) { g.rcyl(0.32, 0.1, x, 0.6, z, 0xffd23f, { b: 0.03 }); g.rcyl(0.06, 0.6, x, 0, z, 0xe8a868); }
      plant(g, 3.3, -3.2, 0.75, 0xffd2b0);
      // an open shelf with jars on the back wall
      g.rbox(1.8, 0.08, 0.42, 1.35, 2.3, -H + 0.5, 0xe8a868, { r: 0.03 });
      [[0.75, 0xff8a5c], [1.15, 0x6cc3ff], [1.55, 0xffd23f]].forEach(([x, c]) => { g.rcyl(0.15, 0.36, x, 2.38, -H + 0.5, 0xe9f7ff, { b: 0.04 }); g.rcyl(0.11, 0.2, x, 2.42, -H + 0.5, c, { b: 0.03 }); g.rcyl(0.16, 0.08, x, 2.74, -H + 0.5, c, { b: 0.03 }); });
      g.rcyl(0.17, 0.26, 2.0, 2.38, -H + 0.5, 0xff9ec7, { top: 0.2, b: 0.04 }); for (const [dx, dy, r] of [[0, 0.42, 0.18], [0.12, 0.34, 0.13], [-0.12, 0.36, 0.13]]) g.sph(r, 2.0 + dx, 2.38 + dy, -H + 0.5, LEAF);   // little plant
      // herbs on the window sill
      for (const z of [-0.95, -0.25]) { g.rcyl(0.13, 0.2, -H + 0.5, 1.76, z, 0xff8a5c, { top: 0.15, b: 0.03 }); g.sph(0.15, -H + 0.5, 2.05, z, LEAF); }
      // fruit bowl at the right end of the counter
      g.lathe([[0.001, 0], [0.2, 0], [0.38, 0.18], [0.36, 0.2], [0.001, 0.06]], 1.65, 1.52, -3.0, 0x6cc3ff);
      for (const [dx, dz, c] of [[-0.12, 0, 0xff5a5f], [0.12, 0.05, 0xff9a3c], [0, -0.12, 0x4cd282], [0.02, 0.12, 0xffd23f]]) g.sph(0.13, 1.65 + dx, 1.74, -3.0 + dz, c);
      // striped mat in front of the counter
      g.rbox(2.6, 0.03, 0.85, -1.2, 0, -1.9, 0xff9ec7, { r: 0.02, stripe: { cols: [0xff9ec7, 0xffd0e2], n: 4, axis: 'x' } });
    },
    spots: [
      { id: 'toaster', x: -1.85, y: 1.52, z: -2.95, ry: 0.15, h: 0.95 },
      { id: 'mug', x: 0.55, y: 1.52, z: -2.8, ry: 0.5, h: 0.62 },
      { id: 'fridge', x: -3.0, y: 0, z: 2.3, ry: PI / 2, h: 3.1 },
      { id: 'cake', x: 1.0, y: 1.11, z: 0.9, ry: 0, h: 0.95 },
      { id: 'coffee', x: -0.45, y: 1.52, z: -3.0, ry: 0.1, h: 0.85 },
    ],
  },
  {
    id: 'garden', emoji: '🌻', objects: ['pot', 'can', 'birdhouse', 'windmill', 'rockinghorse'], bg: ['#e6f8dc', '#a9e08f'], az: 0.72, pol: 1.02,
    env(g) {
      base(g, 0x8edc6a, 0xb07a4f);
      fence(g, [-H + 0.2, -H + 0.2], [H - 0.2, -H + 0.2]);
      fence(g, [-H + 0.2, -H + 0.2], [-H + 0.2, H - 0.2]);
      for (let i = 0; i < 6; i++) g.rcyl(0.32, 0.05, 0.6 + i * 0.45 - Math.sin(i) * 0.3, 0, 3.4 - i * 0.7, 0xe8dcc8, { b: 0.02 });
      flowers(g, -3.1, 2.8, 0xff6fa8); flowers(g, 3.0, -1.0, 0xffd23f); flowers(g, -0.6, -3.1, 0xa46bff); flowers(g, 3.2, 3.1, 0xff9a3c);
      bush(g, 3.2, -3.1, 1.2); bush(g, -3.2, 0.4, 0.9, 0x7ed67a);
      tree(g, 3.3, 1.2, 1.1);
    },
    spots: [
      { id: 'windmill', x: -2.2, z: -2.2, ry: 0.5, h: 2.9 },
      { id: 'birdhouse', x: 1.6, z: -2.6, ry: -0.2, h: 2.3 },
      { id: 'rockinghorse', x: 1.4, z: 1.2, ry: -0.5, h: 1.25 },
      { id: 'pot', x: -1.7, z: 1.4, ry: 0.4, h: 0.95 },
      { id: 'can', x: -0.4, z: 2.4, ry: 0.9, h: 0.72 },
    ],
  },
  {
    id: 'town', emoji: '🏙️', objects: ['cart', 'icecream', 'firetruck', 'bus', 'gumball'], bg: ['#fff4c9', '#ffd982'], az: 0.72, pol: 1.0,
    env(g) {
      base(g, 0xd6dbe6, 0x8d97ad);
      g.rbox(W + 0.05, 0.06, 2.6, 0, 0, 0.2, 0x5b6380, { r: 0.02 });   // road
      for (let i = 0; i < 6; i++) g.rbox(0.6, 0.07, 0.12, -3.2 + i * 1.3, 0, 0.2, 0xffd23f, { r: 0.03 });
      // little shop fronts along the back and a tower on the left
      [[-2.6, 0xff9ec7, 2.4], [-0.4, 0x8fd5ff, 3.0], [1.9, 0xffd23f, 2.2]].forEach(([x, c, h]) => {
        g.rbox(2.0, h, 1.2, x, 0, -H + 0.65, c, { r: 0.1 });
        g.rbox(1.0, 0.9, 0.06, x, 0, -H + 1.27, 0x5b6380, { r: 0.05 });
        for (const dx of [-0.5, 0.5]) g.rbox(0.5, 0.5, 0.06, x + dx, h - 0.9, -H + 1.27, 0xdff3ff, { r: 0.05 });
        g.rbox(2.1, 0.12, 0.5, x, 1.15, -H + 1.4, 0xff5a5f, { r: 0.04, stripe: { cols: [0xff5a5f, WHITE], n: 3, axis: 'x' } });
      });
      g.rbox(1.0, 3.4, 1.6, -H + 0.55, 0, 2.6, 0xa6c4ee, { r: 0.1 });
      for (const y of [1.0, 1.8, 2.6]) g.rbox(0.06, 0.45, 0.9, -H + 1.07, y, 2.6, 0xdff3ff, { r: 0.05 });
      tree(g, 3.3, -1.6, 0.9); bush(g, 3.4, 3.4, 0.8);
      g.beam([-1.5, 0, 3.4], [-1.5, 2.2, 3.4], 0.1, DARK); g.sph(0.2, -1.5, 2.3, 3.4, 0xfff1a6);
    },
    spots: [
      { id: 'bus', x: -1.4, z: -0.55, ry: 0, h: 1.7 },
      { id: 'firetruck', x: 1.7, z: 0.75, ry: 0, h: 1.35 },
      { id: 'icecream', x: -1.2, z: 1.55, ry: 0.1, h: 1.35 },
      { id: 'cart', x: 2.4, z: 2.6, ry: -0.7, h: 0.9 },
      { id: 'gumball', x: 0.6, z: 3.0, ry: 0.4, h: 0.95 },
    ],
  },
  {
    id: 'park', emoji: '🎡', objects: ['carousel', 'robot', 'suitcase', 'camper', 'tractor'], bg: ['#ffe6f1', '#ffb7d4'], az: 0.72, pol: 1.0,
    env(g) {
      base(g, 0x8edc6a, 0xb07a4f);
      g.rcyl(3.2, 0.06, 0.2, 0, 0.3, 0xf2dcb5, { b: 0.02, seg: 48 });   // sandy plaza
      g.rcyl(0.9, 0.05, 2.9, 0.02, -2.6, 0x7fc8ff, { b: 0.02 });          // pond
      // bunting across the back
      g.beam([-3.8, 3.0, -3.8], [3.8, 3.0, -3.8], 0.03, DARK);
      for (let i = 0; i < 14; i++) g.prism([[-0.2, 0], [0.2, 0], [0, -0.35]], 0.03, -3.5 + i * 0.54, 3.0 - Math.sin(i / 13 * PI) * 0.25, -3.78, [0xff5a5f, 0xffd23f, 0x3d9bff, 0x4cd282][i % 4]);
      for (const x of [-3.8, 3.8]) g.beam([x, 0, -3.8], [x, 3.1, -3.8], 0.12, 0xb07a4f);
      tree(g, -3.2, 3.0, 1.0); bush(g, -3.3, -0.2, 1.0); bush(g, 3.4, 3.5, 0.7);
      for (const [x, z, c] of [[1.2, -3.2, 0xff6fa8], [-1.0, -3.3, 0xffd23f]]) { g.beam([x, 0.2, z], [x, 2.0, z], 0.02, DARK, { caps: false }); g.sph(0.28, x, 2.25, z, c, { s: [1, 1.2, 1] }); }
    },
    spots: [
      { id: 'carousel', x: -1.6, z: -1.6, ry: 0, h: 2.5 },
      { id: 'camper', x: 1.9, z: -0.6, ry: -0.6, h: 1.5 },
      { id: 'robot', x: 0.6, z: 1.6, ry: 0.4, h: 1.5 },
      { id: 'suitcase', x: -2.0, z: 1.5, ry: 0.6, h: 1.25 },
      { id: 'tractor', x: 2.4, z: 2.4, ry: -1.0, h: 1.15 },
    ],
  },
  {
    id: 'seaside', emoji: '⚓', objects: ['duck', 'sailboat', 'lighthouse', 'submarine', 'pirateship'], bg: ['#d6f5f2', '#8dd8cf'], az: 0.72, pol: 1.0,
    env(g) {
      g.rbox(W + 0.5, 0.6, W + 0.5, 0, -0.66, 0, 0x5aa8d8, { r: 0.28, g: 0.25 });
      // sand along the back and left, sea in the front right corner
      g.slab([[-H - 0.05, H + 0.05], [H + 0.05, H + 0.05], [H + 0.05, 1.6], [-0.4, 0.9], [-1.4, -H - 0.05], [-H - 0.05, -H - 0.05]], 0.1, 0, -0.1, 0, 0xf6dca0);   // slab() turns its shape over: +y here is -z in the world
      g.rbox(W + 0.1, 0.06, W + 0.1, 0, -0.2, 0, 0x5ec2f0, { r: 0.04, stripe: { cols: [0x5ec2f0, 0x7fd4f6], n: 3, axis: 'x' } });
      g.sph(1.0, -2.7, -0.15, -2.7, 0xa9b3c9, { s: [1.2, 0.45, 1.2] });   // rocks under the lighthouse
      // a little sandcastle and a beach ball on the sand
      g.rbox(1.3, 0.4, 1.0, -3.0, 0, 1.3, 0xf0c878, { r: 0.08 });
      for (const [x, z] of [[-3.5, 0.95], [-2.5, 0.95], [-3.5, 1.65], [-2.5, 1.65]]) { g.rcyl(0.2, 0.75, x, 0, z, 0xf0c878, { b: 0.05 }); g.cone(0.24, 0.35, x, 0.75, z, 0xff8a5c); }
      g.beam([-3.0, 0.4, 1.3], [-3.0, 1.2, 1.3], 0.03, DARK); g.prism([[0, 0], [0.4, 0.13], [0, 0.26]], 0.02, -3.0, 0.95, 1.3, 0xff5a5f);
      g.sph(0.32, -2.2, 0.32, 2.7, 0xff5a5f, { stripe: { cols: [0xff5a5f, WHITE, 0x3d9bff, WHITE], n: 1, axis: 'a' } });
      g.rcyl(0.35, 0.05, -1.0, 0, -3.2, 0xff6fa8, { b: 0.02 });   // beach towel
      g.beam([-0.4, 0, -2.8], [-0.4, 1.4, -2.8], 0.05, WHITE); g.dome(0.7, -0.4, 1.25, -2.8, 0xff5a5f, { stripe: { cols: [0xff5a5f, WHITE], n: 4 } });
    },
    spots: [
      { id: 'lighthouse', x: -2.6, y: 0.25, z: -2.6, ry: 0.4, h: 3.1 },
      { id: 'pirateship', x: 1.7, y: -0.2, z: 1.2, ry: -0.7, h: 2.3 },
      { id: 'submarine', x: 2.7, y: -0.25, z: -0.4, ry: -0.4, h: 0.95 },
      { id: 'sailboat', x: 0.0, y: -0.2, z: 2.8, ry: 0.2, h: 1.9 },
      { id: 'duck', x: 2.85, y: -0.3, z: 2.9, ry: -0.25, h: 1.3 },
    ],
  },
  {
    id: 'sky', emoji: '🚀', objects: ['balloon', 'helicopter', 'biplane', 'rocket', 'rover'], bg: ['#d8eeff', '#9ccaf6'], az: 0.72, pol: 1.0,
    env(g) {
      // a soft cloud island with a rainbow
      g.rbox(W + 0.5, 0.6, W + 0.5, 0, -0.66, 0, 0xe6efff, { r: 0.3, g: 0.2 });
      g.rbox(W + 0.1, 0.1, W + 0.1, 0, -0.1, 0, 0xffffff, { r: 0.05, g: 0.05 });
      for (const [x, z, r] of [[-3.6, 2.4, 0.9], [3.7, -1.0, 0.8], [3.4, 3.4, 0.7], [-3.4, -3.4, 0.8], [0.4, 3.8, 0.8]]) g.sph(r, x, -0.25, z, 0xffffff, { s: [1.3, 0.7, 1.1] });
      ['#ff5a5f', '#ff9a3c', '#ffd23f', '#4cd282', '#3d9bff', '#a46bff'].forEach((c, i) => g.torus(3.0 - i * 0.17, 0.09, 0.4, 0, -H + 0.3, parseInt(c.slice(1), 16)));
      g.rcyl(0.85, 0.06, 1.8, 0, -1.4, 0x5b6380, { b: 0.02 });   // helipad
      g.rbox(0.12, 0.07, 0.8, 1.55, 0.03, -1.4, WHITE); g.rbox(0.12, 0.07, 0.8, 2.05, 0.03, -1.4, WHITE); g.rbox(0.5, 0.07, 0.12, 1.8, 0.03, -1.4, WHITE);
      g.rbox(3.0, 0.05, 0.9, -1.2, 0, 1.9, 0x5b6380, { r: 0.02, ry: 0.8 });   // runway
      g.rcyl(1.0, 0.08, 0.1, 0, 0.3, 0xc9cfe0, { b: 0.03 });   // moon-rock patch
      for (const [x, z] of [[-0.4, 0.7], [0.6, -0.1]]) g.sph(0.16, x, 0.08, z, 0xa9b3c9);
    },
    spots: [
      { id: 'balloon', x: -2.3, z: -2.0, ry: 0.3, h: 3.1 },
      { id: 'helicopter', x: 1.8, y: 0.06, z: -1.4, ry: -0.4, h: 1.25 },
      { id: 'rocket', x: 2.6, z: 1.6, ry: -0.3, h: 2.9 },
      { id: 'biplane', x: -1.3, z: 1.9, ry: 0.8, h: 0.95 },
      { id: 'rover', x: 0.1, y: 0.08, z: 0.3, ry: 0.5, h: 0.85 },
    ],
  },
];

export const chapterOf = id => chapters.findIndex(c => c.objects.includes(id));
