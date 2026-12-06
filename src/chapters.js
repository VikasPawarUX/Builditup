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
// Furniture that was once built and is now part of the room: the retro stool under the fan and the
// kitchen table under the cake, drawn as they were built (red and cream, at their old size).
const STOOL_K = 0.467, STOOL_TOP = 1.56 * STOOL_K;
const retroStool = (g, x, z, k = STOOL_K) => {
  g.rcyl(.68 * k, .14 * k, x, 0, z, 0xc4d2ea);
  g.rcyl(.14 * k, 1.16 * k, x, .14 * k, z, 0xc4d2ea);
  g.ring(.47 * k, .07 * k, x, .61 * k, z, 0xc4d2ea, { rx: PI / 2 });
  g.rcyl(.75 * k, .27 * k, x, 1.29 * k, z, 0xf86162, { b: .1 * k });
};
const TABLE_K = 0.5735, TABLE_TOP = 1.71 * TABLE_K;
const kitchenTable = (g, x, z, y = 0, k = TABLE_K) => {
  g.rcyl(.91 * k, .24 * k, x, y, z, 0xf86162, { top: .77 * k, b: .1 * k });
  g.rcyl(.32 * k, 1.24 * k, x, y + .21 * k, z, 0xffedca, { top: .38 * k, b: .08 * k });
  g.rcyl(1.26 * k, .18 * k, x, y + 1.34 * k, z, 0xffedca, { b: .075 * k });
  g.rcyl(1.36 * k, .22 * k, x, y + 1.49 * k, z, 0xf86162, { b: .09 * k });
};
// a round pedestal table; `y` lifts it (e.g. onto a rug, so the foot doesn't flicker against it)
const table = (g, x, z, r, h, top, leg, y = 0) => { g.rcyl(r, 0.12, x, y + h - 0.12, z, top, { b: 0.04 }); g.rcyl(0.12, h - 0.12, x, y, z, leg, { b: 0.03 }); g.rcyl(r * 0.5, 0.06, x, y, z, leg, { b: 0.02 }); };

export const chapters = [
  {
    id: 'home', emoji: '🏠', objects: ['chair', 'musicbox', 'lamp', 'clock', 'bookshelf', 'vacuum', 'sofa', 'fishtank', 'tvstand', 'tv'], bg: ['#cfe6ff', '#8cc2f7'], az: 0.72, pol: 1.02,
    env(g) {
      base(g, 0xf8cf98, 0xe39a5c, { stripe: { cols: [0xf8cf98, 0xf1c084], n: 1.6, axis: 'x' } });
      walls(g, 0xfff1e0, 0xffe4cf);
      windowBack(g, -1.3, 1.45, { curtain: 0x7fb6ff, curtain2: 0x9ac6ff });
      frameBack(g, 1.0, 2.45);
      shelfLeft(g, 0.6, 2.3, 1.35, false);   // wall perch for the clock
      rug(g, 0.18, 0.65, 2.05, 0x8cc2ff, 0xdcecff);
      plant(g, -3.18, -3.22, .83);
      // Permanent study table, shared by the lamp and music box.
      g.rbox(1.65, .12, 1.06, -1.7, .88, -2.3, 0x52cdae, { r: .055 });
      for (const x of [-2.35, -1.05]) for (const z of [-2.68, -1.92]) {
        g.rcyl(.064, .9, x, 0, z, 0xffbd60, { top: .086, b: .025 });
      }
    },
    spots: [
      { id: 'musicbox', x: -2.26, z: -2.16, y: 1.0, ry: .14, h: .43, width: .43 },
      { id: 'lamp', x: -1.48, y: 1.0, z: -2.38, ry: .9, h: 1.02 },
      { id: 'chair', x: -2.37, z: -.84, ry: .13, h: 1.44 },
      { id: 'clock', x: -3.35, y: 2.3, z: .6, ry: PI / 2, h: .69 },
      { id: 'bookshelf', x: .17, z: -3.12, ry: .04, h: 1.91 },
      { id: 'vacuum', x: -2.08, z: 2.48, ry: .56, h: .91 },
      { id: 'sofa', x: -.32, y: .06, z: .18, ry: -.5, h: 1.07 },
      { id: 'fishtank', x: 1.91, z: 1.91, ry: .17, h: 1.18 },
      { id: 'tvstand', x: 2.27, z: -2.72, ry: -.2, h: .83 },
      { id: 'tv', x: 2.27, y: .83, z: -2.72, ry: -.2, h: 1.44, support: 'tvstand' },
    ],
  },
  {
    id: 'garage', emoji: '🛹', objects: ['toolbox', 'mountainboard', 'rccar', 'scooter', 'extinguisher', 'bicycle', 'toolcabinet', 'motorcycle', 'gokart', 'racer'], bg: ['#e4ecf7', '#a9bcd9'], az: 0.72, pol: 1.0,
    env(g) {
      base(g, 0xc4ccd8, 0x8d97ad);
      walls(g, 0x8fb3e8, 0xa6c4ee, { trim: 0x5f7399 });
      // garage door, pegboard with tools, tyre stack, toolbox
      g.rbox(3.4, 2.9, 0.1, 0.9, 0, -H + 0.36, 0xe8eef8, { r: 0.05, stripe: { cols: [0xe8eef8, 0xcfd9ea], n: 3, axis: 'y' } });
      g.rbox(0.08, 1.4, 2.4, -H + 0.36, 1.5, 0.6, 0xd9a066, { r: 0.03 });
      for (const [z, y, c] of [[-0.2, 2.3, 0xff5a5f], [0.5, 2.1, 0xffd23f], [1.2, 2.35, 0x3d9bff]]) g.rbox(0.08, 0.6, 0.14, -H + 0.45, y - 0.3, z, c, { r: 0.04 });
      for (let i = 0; i < 3; i++) g.wheel(0.42, 0.26, 3.1, 0.13 + i * 0.27, -3.1, 0x3a3f58, 0x8d97ad, { rz: PI / 2, cap: false });
      g.sph(0.7, -0.6, 0.01, 0.9, 0x9aa5bb, { s: [1, 0.02, 0.7] });   // oil stain
    },
    spots: [
      { id: 'gokart', x: 0.91, z: 3.14, y: 0, ry: 0.7, h: 0.55, width: 1.18 },
      { id: 'toolcabinet', x: -2.96, z: -2.8, y: 0, ry: 0, h: 1.13, width: 1.15 },
      { id: 'extinguisher', x: -3, z: -0.55, y: 0, ry: 0, h: 1.02, width: 0.58 },
      { id: 'rccar', x: -.16, z: -3.18, y: 0, ry: .12, h: .56, width: 1.12 },
      { id: 'toolbox', x: -3.1, z: 3.05, y: 0, ry: 0, h: 0.54, width: 1.02 },
      { id: 'racer', x: 0.8, z: -1.6, ry: 0.15, h: 0.85 },
      { id: 'motorcycle', x: -2.0, z: -1.8, ry: 0.25, h: 1.35 },
      { id: 'bicycle', x: 1.9, z: 1.6, ry: 0.2, h: 1.45 },
      { id: 'scooter', x: -2.3, z: 1.1, ry: 0.3, h: 1.35 },
      { id: 'mountainboard', x: -0.7, z: 2.6, ry: 0.3, h: 0.56, width: 1.72 },
    ],
  },
  {
    id: 'studio', emoji: '🎨', objects: ['headphones', 'printer3d', 'camera', 'guitar', 'typewriter', 'drumkit', 'speaker', 'sewing', 'keyboard', 'projector'], bg: ['#ebe2ff', '#bba8f4'], az: 0.72, pol: 1.02,
    env(g) {
      base(g, 0xe8b98a, 0xb98055, { stripe: { cols: [0xe8b98a, 0xdcaa7a], n: 1.6, axis: 'z' } });
      walls(g, 0xf1e8ff, 0xe4d6ff);
      // A studio in zones, with clear floor round every piece:
      //   back wall   a writing / sewing desk, pictures above it
      //   back corner the projector on a cube, looking out across the room
      //   left wall   the printing table, then the keyboard
      //   centre      the drum kit on its own round stage, the amp and guitar beside it
      //   front left  a cosy rug and pouf for listening; the stool with the camera behind it
      // The front-right corner stays open (the world's name sits over it), and phones crop the room's
      // left and right corners, so the drum kit stands near the middle where every screen shows it.
      // the desk: a chunky top on a drawer pedestal (left) and two legs (right)
      const deskX = -0.5, deskZ = -H + 0.82, deskTop = 1.0;
      g.rbox(2.9, 0.14, 1.05, deskX, deskTop - 0.14, deskZ, 0xffcf86, { r: 0.06 });
      g.rbox(0.82, deskTop - 0.14, 0.95, deskX - 1.0, 0, deskZ, 0xffb86b, { r: 0.06 });
      for (let i = 0; i < 3; i++) {
        const y = 0.1 + i * 0.25;
        g.rbox(0.66, 0.2, 0.06, deskX - 1.0, y, deskZ + 0.47, [0xffe2ef, 0xdff6ff, 0xfff3c4][i], { r: 0.04 });
        g.sph(0.045, deskX - 1.0, y + 0.1, deskZ + 0.52, 0xa46bff);
      }
      for (const dz of [-0.38, 0.38]) g.rcyl(0.07, deskTop - 0.14, deskX + 1.3, 0, deskZ + dz, 0xe8a83a, { b: 0.02 });
      frameBack(g, deskX - 0.75, 2.35, { art: 0xffe0ef, hill: 0xa46bff });
      frameBack(g, deskX + 0.65, 2.55, { art: 0xdff6ff, hill: 0xff9a3c, frame: 0x7fb6ff });
      // the printing table: a shelf of filament spools under the top, against the left wall
      const ptX = -H + 0.72, ptZ = -1.6, ptTop = 0.82;
      g.rbox(1.08, 0.1, 1.08, ptX, ptTop - 0.1, ptZ, 0x7fd0c8, { r: 0.05 });
      g.rbox(0.94, 0.07, 0.94, ptX, 0.28, ptZ, 0x7fd0c8, { r: 0.03 });
      for (const dx of [-0.44, 0.44]) for (const dz of [-0.44, 0.44]) g.rcyl(0.055, ptTop - 0.1, ptX + dx, 0, ptZ + dz, 0x4fa9a1, { b: 0.015 });
      [[0xff6fa8, -0.22], [0x3d9bff, 0.2]].forEach(([c, dz]) => {
        g.rcyl(0.17, 0.2, ptX, 0.35, ptZ + dz, c, { rz: PI / 2, b: 0.03 });
      });
      // the projector's cube stand in the back corner
      g.rbox(0.95, 0.62, 0.95, -H + 0.68, 0, -H + 0.68, 0xa46bff, { r: 0.1 });
      // the drum stage
      rug(g, 1.35, 0.75, 1.5, 0x8f7bea, 0xb9acff);
      // the listening corner
      rug(g, -1.45, 1.8, 1.15, 0xffb3d6, 0xffe2ef);
      g.rcyl(0.5, 0.4, -1.45, 0, 1.8, 0xffd23f, { top: 0.46, b: 0.16 });   // pouf
      g.rcyl(0.36, 0.1, -1.9, 0.72, -0.35, 0xff6fa8, { b: 0.04 }); g.rcyl(0.07, 0.72, -1.9, 0, -0.35, DARK);   // stool
      plant(g, 3.35, -3.3, 0.8, 0xffd2b0);
    },
    // Spot heights follow each object's real size: the drum kit is the biggest thing in the room.
    spots: [
      { id: 'projector', x: -H + 0.68, z: -H + 0.68, y: 0.62, ry: 0.78, h: 0.78, width: 0.95 },
      { id: 'keyboard', x: -3.2, z: 0.45, y: 0, ry: PI / 2, h: 0.85, width: 1.85 },
      { id: 'speaker', x: 2.95, z: -0.45, y: 0, ry: -0.55, h: 1.15, width: 0.75 },
      { id: 'printer3d', x: -H + 0.72, z: -1.6, y: 0.82, ry: 0.95, h: 0.95, width: 0.95 },
      { id: 'drumkit', x: 1.35, z: 0.75, y: 0.06, ry: 0.45, h: 1.9, width: 2.8 },
      { id: 'typewriter', x: -1.1, y: 1.0, z: -3.22, ry: 0.12, h: 0.72 },
      { id: 'sewing', x: 0.45, y: 1.0, z: -3.22, ry: -0.15, h: 0.85 },
      { id: 'camera', x: -1.9, y: 0.82, z: -0.35, ry: 0.7, h: 0.58 },
      { id: 'headphones', x: -1.45, y: 0.4, z: 1.8, ry: 0.5, h: 0.66 },
      { id: 'guitar', x: 2.3, z: -1.85, ry: -0.5, h: 2.05 },
    ],
  },
  {
    id: 'retro', emoji: '📻', objects: ['handheld', 'radio', 'phone', 'fan', 'retrocomputer', 'cassette', 'recordplayer', 'pinball', 'jukebox', 'arcade'], bg: ['#ffe9d6', '#ffbf94'], az: 0.72, pol: 1.02,
    env(g) {
      base(g, 0x4c5a8f, 0x2b3556);
      walls(g, 0xff9a3c, 0xffb86b, { backStripe: { cols: [0xff9a3c, 0xffb86b], n: 3.5, axis: 'x' }, trim: 0x2b3556 });
      g.sph(0.35, 0.9, 3.3, 0.9, 0xd8e3ff, { seg: 8, flat: true });   // disco ball
      g.beam([0.9, 3.65, 0.9], [0.9, 3.9, 0.9], 0.03, DARK);
      table(g, -2.55, 1.3, 0.75, 1.0, 0x4cd282, 0x2b3556);
      g.rbox(1.46, .14, 1.03, -2.55, .76, 2.92, 0xffcf86, { r: .07 });
      for (const x of [-3.13, -1.97]) for (const z of [2.57, 3.27]) {
        g.rbox(.13, .77, .13, x, 0, z, 0x9b5a43, { r: .035 });
      }
      table(g, 0.5, 1.4, 0.8, 0.7, 0xfff0dc, 0x2b3556, 0.06);   // stands on the rug
      table(g, -0.16, -2.71, 0.65, 0.73, 0xfff0dc, DARK);
      rug(g, 0.4, 1.3, 1.9, 0x4cd2c1, 0xa8f0e6);
      retroStool(g, 2.6, 1.4);   // the fan stands on it
    },
    spots: [
      { id: 'pinball', x: 0.24, z: -0.63, y: 0, ry: -0.05, h: 1.6, width: 1.4 },
      { id: 'recordplayer', x: -0.16, z: -2.71, y: 0.73, ry: 0, h: 0.37, width: 1.12 },
      { id: 'cassette', x: 1.42, z: 2.54, y: 0, ry: 0, h: 0.45, width: 0.72 },
      { id: 'retrocomputer', x: -2.55, z: 2.92, y: .9, ry: 0, h: .84, width: 1.21 },
      { id: 'jukebox', x: -2.3, z: -2.6, ry: 0.4, h: 2.45 },
      { id: 'arcade', x: 1.9, z: -2.7, ry: -0.2, h: 2.6 },
      { id: 'radio', x: -2.55, y: 1.0, z: 1.3, ry: 1.0, h: 0.9 },
      { id: 'phone', x: 0.28, y: 0.76, z: 1.22, ry: 0.4, h: 0.68 },
      { id: 'handheld', x: 0.8, y: 0.76, z: 1.8, ry: 0.72, h: 0.72 },
      { id: 'fan', x: 2.6, y: STOOL_TOP, z: 1.4, ry: 0.4, h: 1.15 },
    ],
  },
  {
    id: 'kitchen', emoji: '🍳', objects: ['waffle', 'mug', 'kettle', 'toaster', 'coffee', 'blender', 'mixer', 'oven', 'fridge', 'cake'], bg: ['#dcf7ea', '#99dfc2'], az: 0.72, pol: 1.0,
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
      kitchenTable(g, 1, 0.9, 0.06);   // the birthday cake stands on it
      plant(g, 3.3, 0.6, 0.95, 0x6cc3ff);
      for (const [x, z] of [[2.76, 1.85]]) { g.rcyl(0.55, 0.1, x, 0.6, z, 0xffd23f, { b: 0.03 }); g.rcyl(0.08, 0.6, x, 0, z, 0xe8a868); g.rcyl(0.3, 0.05, x, 0, z, 0xe8a868, { b: 0.02 }); }
      plant(g, 3.3, -3.2, 0.75, 0xffd2b0);
      // an open shelf with jars on the back wall
      g.rbox(1.8, 0.08, 0.42, 1.35, 2.3, -H + 0.5, 0xe8a868, { r: 0.03 });
      [[0.75, 0xff8a5c], [1.15, 0x6cc3ff], [1.55, 0xffd23f]].forEach(([x, c]) => { g.rcyl(0.15, 0.36, x, 2.38, -H + 0.5, 0xe9f7ff, { b: 0.04 }); g.rcyl(0.11, 0.2, x, 2.42, -H + 0.5, c, { b: 0.03 }); g.rcyl(0.16, 0.08, x, 2.74, -H + 0.5, c, { b: 0.03 }); });
      g.rcyl(0.17, 0.26, 2.0, 2.38, -H + 0.5, 0xff9ec7, { top: 0.2, b: 0.04 }); for (const [dx, dy, r] of [[0, 0.42, 0.18], [0.12, 0.34, 0.13], [-0.12, 0.36, 0.13]]) g.sph(r, 2.0 + dx, 2.38 + dy, -H + 0.5, LEAF);   // little plant
      // herbs on the window sill
      for (const z of [-0.95, -0.25]) { g.rcyl(0.13, 0.2, -H + 0.5, 1.76, z, 0xff8a5c, { top: 0.15, b: 0.03 }); g.sph(0.15, -H + 0.5, 2.05, z, LEAF); }
      // fruit bowl at the right end of the counter
      // striped mat in front of the counter
      g.rbox(2.6, 0.03, 0.85, -1.2, 0, -1.9, 0xff9ec7, { r: 0.02, stripe: { cols: [0xff9ec7, 0xffd0e2], n: 4, axis: 'x' } });
    },
    spots: [
      { id: 'oven', x: -2.55, z: -0.65, y: 0, ry: 1.55, h: 1.27, width: 1.2 },
      { id: 'mixer', x: 2.67, z: -2.96, y: 1.52, ry: 0.03, h: 0.9, width: 0.79 },
      { id: 'blender', x: 1.67, z: -2.98, y: 1.52, ry: 0.04, h: 0.8, width: 0.62 },
      { id: 'kettle', x: -2.92, z: -2.97, y: 1.52, ry: 0.15, h: 0.8, width: 0.6 },
      { id: 'toaster', x: -1.85, y: 1.52, z: -2.95, ry: 0.15, h: 0.95 },
      { id: 'mug', x: 0.55, y: 1.52, z: -2.8, ry: 0.5, h: 0.62 },
      { id: 'fridge', x: -3.0, y: 0, z: 2.3, ry: PI / 2, h: 3.1 },
      { id: 'waffle', x: 2.76, y: 0.7, z: 1.85, ry: -0.3, h: 0.74, width: 0.9 },
      { id: 'cake', x: 1.0, y: 0.06 + TABLE_TOP, z: 0.9, ry: 0, h: 0.95 },
      { id: 'coffee', x: -0.45, y: 1.52, z: -3.0, ry: 0.1, h: 0.85 },
    ],
  },
  {
    id: 'garden', emoji: '🌻', objects: ['sprinkler', 'birdhouse', 'wheelbarrow', 'butterflyhouse', 'rockinghorse', 'lawnmower', 'gardenswing', 'greenhouse', 'windmill', 'fountain'], bg: ['#e6f8dc', '#a9e08f'], az: 0.72, pol: 1.02,
    env(g) {
      base(g, 0x8edc6a, 0xb07a4f);
      fence(g, [-H + 0.2, -H + 0.2], [H - 0.2, -H + 0.2]);
      fence(g, [-H + 0.2, -H + 0.2], [-H + 0.2, H - 0.2]);
      for (let i = 0; i < 6; i++) g.rcyl(0.32, 0.05, 0.6 + i * 0.45 - Math.sin(i) * 0.3, 0, 3.4 - i * 0.7, 0xe8dcc8, { b: 0.02 });
      flowers(g, -3.1, 2.8, 0xff6fa8); flowers(g, 3.0, -1.0, 0xffd23f); flowers(g, -0.6, -3.1, 0xa46bff); flowers(g, 3.2, 3.1, 0xff9a3c);
      bush(g, 3.2, -3.1, 1.2); bush(g, -3.25, -1.05, 0.8, 0x7ed67a);
      tree(g, 3.3, 1.2, 1.1);
    },
    spots: [
      { id: 'fountain', x: 2.82, z: -0.4, y: 0, ry: 0, h: 1.15, width: 1.34 },
      { id: 'lawnmower', x: 0.99, z: 2.73, y: 0, ry: 0.13, h: 0.66, width: 1.1 },
      { id: 'gardenswing', x: 0.08, z: -2.63, y: 0, ry: 0.13, h: 1.67, width: 1.39 },
      { id: 'wheelbarrow', x: -2.69, z: 2.68, y: 0, ry: 0.16, h: 0.67, width: 1.22 },
      { id: 'greenhouse', x: -2.62, z: 0.05, y: 0, ry: 1.57, h: 1.3, width: 1.95 },
      { id: 'windmill', x: -2.2, z: -2.2, ry: 0.5, h: 2.9 },
      { id: 'birdhouse', x: 1.6, z: -2.6, ry: -0.2, h: 2.3 },
      { id: 'rockinghorse', x: 1.4, z: 1.2, ry: -0.5, h: 1.25 },
      { id: 'butterflyhouse', x: -1.3, z: 2.0, ry: 0.55, h: 1.45 },
      { id: 'sprinkler', x: -0.35, z: 0.55, ry: 0.5, h: 0.62, width: 1.05 },
    ],
  },
  {
    id: 'town', emoji: '🏙️', objects: ['streetlamp', 'postbox', 'trafficlight', 'cart', 'gumball', 'foodcart', 'icecream', 'taxi', 'firetruck', 'bus'], bg: ['#fff4c9', '#ffd982'], az: 0.72, pol: 1.0,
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
    },
    spots: [
      { id: 'taxi', x: 0.58, z: -0.45, y: 0.06, ry: PI / 2, h: 0.75, width: 1.04 },
      { id: 'foodcart', x: 0.81, z: 1.98, y: 0, ry: 0.04, h: 1.15, width: 0.91 },
      { id: 'trafficlight', x: 3.23, z: -0.61, y: 0, ry: 0, h: 1.59, width: 0.63 },
      { id: 'postbox', x: 0.78, z: -1.72, y: 0, ry: 0.72, h: 0.98, width: 0.66 },
      { id: 'streetlamp', x: -1.5, z: 3.4, y: 0, ry: 0, h: 2.0, width: 0.75 },
      { id: 'bus', x: -1.4, z: -0.55, ry: 0, h: 1.7 },
      { id: 'firetruck', x: 1.7, z: 0.75, ry: 0, h: 1.35 },
      { id: 'icecream', x: -1.2, z: 1.55, ry: 0.1, h: 1.35 },
      { id: 'cart', x: 2.4, z: 2.6, ry: -0.7, h: 0.9 },
      { id: 'gumball', x: 0.6, z: 3.0, ry: 0.4, h: 0.95 },
    ],
  },
  {
    id: 'park', emoji: '🎡', objects: ['popcornmachine', 'tent', 'picnictable', 'robot', 'bumpercar', 'tractor', 'camper', 'minitrain', 'carousel', 'ferriswheel'], bg: ['#ffe6f1', '#ffb7d4'], az: 0.72, pol: 1.0,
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
      { id: 'ferriswheel', x: -3, z: -3.0, y: 0, ry: 0.04, h: 2.74, width: 1.38 },
      { id: 'minitrain', x: -0.45, z: 3.1, y: 0.06, ry: 0.04, h: 0.83, width: 1.29 },
      { id: 'bumpercar', x: -0.21, z: 0.19, y: 0.06, ry: 0.08, h: 0.84, width: 1.07 },
      { id: 'picnictable', x: 3.2, z: 0.9, y: 0, ry: 0.15, h: 0.67, width: 0.92 },
      { id: 'tent', x: -0.13, z: -2.91, y: 0, ry: 0, h: 1.02, width: 1.21 },
      { id: 'carousel', x: -1.6, z: -1.6, ry: 0, h: 2.5, width: 1.54 },
      { id: 'camper', x: 1.9, z: -0.6, ry: -0.6, h: 1.5, width: 1.57 },
      { id: 'robot', x: 0.6, z: 1.6, ry: 0.4, h: 1.5 },
      { id: 'popcornmachine', x: -2.0, z: 1.5, ry: 0.22, h: 1.27, width: 1.03 },
      { id: 'tractor', x: 2.4, z: 2.4, ry: -1.0, h: 1.15 },
    ],
  },
  {
    id: 'seaside', emoji: '⚓', objects: ['duck', 'beachumbrella', 'beachchair', 'surfboard', 'jetski', 'sailboat', 'lighthouse', 'fishingboat', 'submarine', 'pirateship'], bg: ['#d6f5f2', '#8dd8cf'], az: 0.72, pol: 1.0,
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
    },
    spots: [
      { id: 'fishingboat', x: 2.42, z: -1.94, y: -0.14, ry: -0.21, h: 1.08, width: 1.19 },
      { id: 'jetski', x: 3.3, z: 2.61, y: -0.14, ry: 0.05, h: 0.56, width: 0.79 },
      { id: 'surfboard', x: -2.36, z: 0.16, y: 0, ry: 0.36, h: 0.24, width: 1.2 },
      { id: 'beachchair', x: -0.93, z: -1.47, y: 0, ry: 0.38, h: 0.59, width: 0.55 },
      { id: 'beachumbrella', x: -0.51, z: -2.93, y: 0, ry: 0, h: 1.36, width: 1.01 },
      { id: 'lighthouse', x: -2.6, y: 0.25, z: -2.6, ry: 0.4, h: 3.1 },
      { id: 'pirateship', x: 1.7, y: -0.2, z: 1.2, ry: -0.7, h: 2.3, width: 1.63 },
      { id: 'submarine', x: 2.7, y: -0.25, z: -0.4, ry: -0.4, h: 0.95, width: 1.25 },
      { id: 'sailboat', x: 0.0, y: -0.2, z: 2.8, ry: 0.2, h: 1.9, width: 1.19 },
      { id: 'duck', x: 1.61, y: -0.3, z: 3.24, ry: -0.25, h: 1.3, width: 0.58 },
    ],
  },
  {
    id: 'sky', emoji: '🚀', objects: ['telescope', 'kite', 'balloon', 'drone', 'helicopter', 'biplane', 'airplane', 'rocket', 'satellite', 'rover'], bg: ['#d8eeff', '#9ccaf6'], az: 0.72, pol: 1.0,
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
      { id: 'satellite', x: 3.16, z: 0.12, y: 0, ry: 0.14, h: 1.05, width: 0.98 },
      { id: 'airplane', x: 0.23, z: 2.88, y: 0, ry: 0.33, h: 0.93, width: 1.19 },
      { id: 'drone', x: 2.99, z: -2.95, y: 0, ry: 0.1, h: 0.46, width: 0.94 },
      { id: 'kite', x: -0.37, z: -2.95, y: 0, ry: 0.21, h: 1.17, width: 0.82 },
      { id: 'telescope', x: -3.11, z: -3.29, y: 0, ry: 0.07, h: 1.02, width: 0.62 },
      { id: 'balloon', x: -2.3, z: -2.0, ry: 0.3, h: 3.1, width: 1.42 },
      { id: 'helicopter', x: 1.8, y: 0.06, z: -1.4, ry: -0.4, h: 1.25, width: 1.28 },
      { id: 'rocket', x: 2.6, z: 1.6, ry: -0.3, h: 2.9, width: 1.35 },
      { id: 'biplane', x: -1.67, z: 1.93, ry: 0.8, h: 0.95, width: 1.35 },
      { id: 'rover', x: 0.1, y: 0.08, z: 0.3, ry: 0.5, h: 0.85, width: 0.91 },
    ],
  },
];

export const chapterOf = id => chapters.findIndex(c => c.objects.includes(id));
