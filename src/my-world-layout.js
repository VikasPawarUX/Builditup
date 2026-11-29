// Districts share one board. Coordinates are local to each district, with +Z toward the street.
export const board = { width: 51, depth: 30 };
const PI = Math.PI;
const WHITE = 0xfff8e9, INK = 0x526488, WOOD = 0xc18d61, LEAF = 0x54c46e;

// Scenery motifs adapted from the backed-up dioramas: awnings, potted plants, bunting and helipads.
function window(g, x, y, z, w = 1.4) {
  g.rbox(w + .16, 1.06, .12, x, y, z, WHITE, { r: .07 });
  g.rbox(w, .9, .08, x, y + .08, z + .07, 0x8ed4f5, { r: .04 });
  g.rbox(.055, .9, .08, x, y + .08, z + .12, WHITE, { r: .018 });
  g.rbox(w, .055, .09, x, y + .5, z + .12, WHITE, { r: .018 });
}

function bench(g, x, z) {
  g.rbox(1.65, .14, .55, x, .48, z, WOOD, { r: .055 });
  g.rbox(1.65, .31, .1, x, .67, z - .24, WOOD, { r: .04 });
  for (const dx of [-.59, .59]) g.rbox(.14, .5, .43, x + dx, 0, z, INK, { r: .035 });
}

function bunting(g, z) {
  g.beam([-4.4, 2.9, z], [4.4, 2.9, z], .032, INK);
  for (const x of [-4.4, 4.4]) g.rcyl(.085, 3.05, x, 0, z, WOOD, { b: .03 });
  for (let i = 0; i < 13; i++) {
    g.prism([[-.22, 0], [.22, 0], [0, -.35]], .04, (i - 6) * .65, 2.9, z,
      [0xff6d83, 0xffcc47, 0x6db8ff, 0x64d6a8][i % 4]);
  }
}

const terrace = (g, color) => g.rbox(10.6, .13, 10, 0, -.01, 0, color, { r: .065 });
const counter = (g, x, z, w, color) => {
  g.rbox(w - .15, .86, 1.42, x, .12, z, color, { r: .08 });
  g.rbox(w, .16, 1.58, x, .98, z, WHITE, { r: .07 });
  for (let i = -1; i <= 1; i++) g.rbox(.32, .05, .08, x + i * w / 3, .73, z + .73, WOOD, { r: .025 });
};
function shops(g) {
  for (const [x, color, h] of [[-3.55, 0xff9ec7, 2.7], [-.2, 0x83c8fa, 3.4], [3.15, 0xffca67, 2.9]]) {
    g.rbox(2.9, h, 1.9, x, 0, -3.8, color, { r: .14 });
    g.rbox(3.03, .17, 2.04, x, h - .07, -3.8, WHITE, { r: .07 });
    window(g, x, h - 1.22, -2.82, 1.5);
    g.rbox(.72, 1.05, .13, x, 0, -2.81, INK, { r: .06 });
    g.rbox(2.45, .19, .65, x, 1.18, -2.55, color, {
      r: .07, rx: .12, stripe: { cols: [color, WHITE], n: 2, axis: 'x' },
    });
  }
}

export function tree(g) {
  g.rcyl(.13, 1, 0, 0, 0, WOOD, { b: .04, seg: 10 });
  g.sph(.75, 0, 1.5, 0, LEAF, { seg: 12 });
  g.sph(.51, .41, 1.16, .11, 0x83d765, { seg: 12 });
  g.sph(.43, -.43, 1.2, -.13, 0x6bd37b, { seg: 12 });
}
export function flowers(g) {
  for (const [x, z, y, c] of [[-.21, 0, .43, 0xff70a0], [.2, .1, .32, 0xffcb4c], [.05, -.18, .49, 0xba96f4]]) {
    g.rcyl(.035, y, x, 0, z, LEAF, { seg: 8 });
    g.sph(.131, x, y, z, c, { seg: 10 });
  }
}

const districts = [
  {
    x: -18, z: 6.5,
    decorate(g) {
      terrace(g, 0xffd39a);
      g.rbox(10.5, 2.45, .26, 0, .12, -4.75, 0xffe8d4, { r: .1 });
      window(g, -2.9, 1, -4.56, 1.8);
      window(g, 2.8, 1, -4.56, 1.8);
      g.rcyl(2.4, .045, -.7, .12, 1.2, 0x8ecaff, { b: .018 });
      g.rcyl(1.8, .045, -.7, .16, 1.2, 0xd9f0ff, { b: .018 });
      counter(g, -2.95, -3.33, 3.7, 0xfcaa96);
      counter(g, 2.76, -3.33, 3.7, 0xa5dcd3);
      g.rcyl(.76, .11, -3.55, .61, .85, WHITE, { b: .04 });
      g.rcyl(.24, .51, -3.55, .12, .85, WOOD, { b: .06 });
    },
    spots: [
      ['lamp', -3.55, .85, .75, .72, .45], ['clock', -3.65, -3.28, 1.14, .58, .13],
      ['toaster', -2.23, -3.28, 1.14, 1.14, -.12], ['fan', 2.94, 3.18, .12, 1.45, .35],
      ['chair', -2.72, 2.9, .12, 1.3, -.64], ['table', -.18, 1.19, .20, 2.1, .02],
      ['mug', 1.74, -3.35, 1.14, .61, .3], ['tv', 3.27, -3.25, 1.14, 1.34, -.15],
      ['teapot', 1.7, -.65, .12, 1.14, -.4],
    ],
  },
  {
    x: -6, z: 6.5,
    decorate(g) {
      terrace(g, 0xa6d8a1);
      g.rbox(10.1, .07, 3, 0, .11, .12, 0x7b91ac, { r: .03 });
      for (let i = -3; i <= 3; i++) g.rbox(.6, .025, .075, i * 1.35, .177, .1, 0xffe1a0, { r: .01 });
      g.rbox(4.5, 2.55, 1.2, -2.5, .12, -4.2, 0xa1c7ef, { r: .12 });
      g.rbox(3.1, 2.05, .12, -2.5, .12, -3.54, 0xe5eef7, {
        r: .055, stripe: { cols: [0xf2f6ff, 0xcbdcf0], n: 3, axis: 'y' },
      });
      g.rbox(4.65, .21, 1.49, -2.5, 2.59, -4.19, INK, { r: .09 });
      g.rbox(3.4, .06, 2.1, 2.77, .12, -3.41, 0xc4ddec, { r: .03 });
      for (const x of [1.15, 2.77, 4.39]) g.rbox(.055, .03, 1.7, x, .18, -3.39, WHITE, { r: .01 });
    },
    spots: [
      ['skateboard', -3.88, 3.32, .12, 1.62, -.21], ['scooter', -1.15, 3.2, .12, 1.7, .25],
      ['bicycle', 1.35, 3.08, .12, 1.9, .08], ['racer', -1.9, -.55, .18, 2.75, .08],
      ['motorcycle', 3.1, -3.4, .18, 1.9, .22], ['tractor', 2.8, .72, .18, 2.36, -.1],
      ['train', .6, -2.76, .12, 1.95, .05],
    ],
  },
  {
    x: 6, z: 6.5,
    decorate(g) {
      terrace(g, 0xffe1a4);
      g.rcyl(4.65, .085, 0, .11, 0, 0xffefd1, { b: .03 });
      bunting(g, -4.25);
      bench(g, -4.42, 3.42);
    },
    spots: [
      ['carousel', -2.13, -.88, .195, 2.75, .2], ['robot', 1.34, .8, .195, 1.44, .15],
      ['camper', 2.9, -2.36, .195, 2.52, -.26], ['suitcase', -2.31, 2.83, .195, 1.13, .22],
      ['rockinghorse', .11, 3.04, .195, 1.56, .28], ['arcade', 3.55, 2.79, .195, 1.62, -.37],
      ['jukebox', 3.55, -.08, .195, 1.52, -.22],
    ],
  },
  {
    x: 18, z: 6.5,
    decorate(g) {
      // The blue inlet is cut into the same base, with a boardwalk connected to the road.
      g.rbox(12.5, .1, 12.45, 1.18, -.035, 1.6, 0x6ed6ed, { r: .048 });
      g.rbox(10.7, .14, 2.7, 0, .045, -3.72, 0xf6d59b, { r: .06 });
      g.rbox(1.44, .18, 6.5, -3.55, .03, -.39, WOOD, {
        r: .075, stripe: { cols: [0xd49e6d, 0xe4b282], n: 1.5, axis: 'z' },
      });
      g.rcyl(1.19, .36, -3.5, -.01, -2.7, 0xa6b6cb, { b: .13 });
      for (const [x, z] of [[3.7, 3.2], [1.6, .5], [4.5, -1.4], [-.6, 4.4], [-5, 4.2]]) {
        g.rbox(.83, .012, .05, x, .069, z, 0xbeeff7, { r: .005, ry: .16 });
        g.rbox(.43, .012, .05, x + .33, .069, z + .26, 0xacedea, { r: .005, ry: .16 });
      }
    },
    spots: [
      ['lighthouse', -3.51, -2.65, .35, 2.72, .22], ['pirateship', 2.84, 1.75, .07, 3.12, -.43],
      ['submarine', 2.95, -1.36, .07, 2.04, .14], ['sailboat', -.38, 2.82, .07, 2.03, .28],
      ['duck', -1.18, -.87, .07, 1.17, -.31],
    ],
  },
  {
    x: -18, z: -6.5,
    decorate(g) {
      terrace(g, 0x9bdf94);
      for (let i = 0; i < 8; i++) {
        g.rcyl(.38, .045, 4 - i * .97, .12, .98 + Math.sin(i * .6) * .48, 0xffe9bd, { b: .02, seg: 10 });
      }
      bench(g, -.9, -3.8);
      g.rcyl(1.9, .07, 2.65, .12, -2.65, 0x73cbe4, { b: .025 });
      g.rcyl(1.54, .04, 2.65, .18, -2.65, 0x89def0, { b: .016 });
    },
    spots: [
      ['windmill', -3.39, -2.76, .12, 2.87, .32], ['birdhouse', .5, -2.34, .12, 1.87, .16],
      ['pot', -1.68, 3.32, .12, .94, .3], ['can', .58, 3.29, .12, .98, .1],
    ],
  },
  {
    x: -6, z: -6.5,
    decorate(g) {
      terrace(g, 0xdecaf8);
      g.rbox(10.5, 2.35, .25, 0, .12, -4.77, 0xf0e5ff, { r: .1 });
      window(g, -.34, 1.27, -4.58, 1.6);
      counter(g, -2.46, -3.35, 4.5, 0xb9adea);
      counter(g, 2.65, -3.35, 4, 0x87c2e4);
      g.rcyl(2.77, .045, .15, .12, 1.75, 0xffb4d4, { b: .02 });
      g.rcyl(2.37, .043, .15, .16, 1.75, 0xffd3eb, { b: .02 });
    },
    spots: [
      ['typewriter', -3.42, -3.31, 1.14, 1.37, .1], ['sewing', -1.42, -3.34, 1.14, 1.49, .14],
      ['camera', 1.7, -3.29, 1.14, 1.03, -.18], ['headphones', 3.49, -3.27, 1.14, 1.05, -.07],
      ['guitar', -3.56, 2.52, .12, 1.8, -.12], ['radio', -.16, 1.84, .20, 1.54, .1],
      ['phone', 2.1, 1.72, .20, 1.38, -.12],
    ],
  },
  {
    x: 6, z: -6.5,
    decorate(g) {
      terrace(g, 0xf5d7ad);
      shops(g);
      bench(g, 3.77, .43);
      g.rbox(8.9, .053, 2.55, 0, .12, 2.76, 0x9daec4, { r: .025 });
      for (let i = -3; i <= 3; i++) g.rbox(.56, .018, .06, i * 1.16, .172, 2.2, WHITE, { r: .008 });
    },
    spots: [
      ['icecream', -3.42, .2, .12, 1.95, .09], ['cart', -1.26, -.77, .12, 1.24, .27],
      ['gumball', 1.31, -.75, .12, 1.36, -.22], ['cake', 3.22, -.92, .12, 1.06, .17],
      ['firetruck', -2.53, 3.11, .17, 2.29, .04], ['bus', 1.62, 3.13, .17, 2.52, .06],
    ],
  },
  {
    x: 18, z: -6.5,
    decorate(g) {
      terrace(g, 0xb0c8e9);
      g.rbox(3.3, .11, 3.05, -2.85, .11, 1.85, INK, { r: .05, ry: .12 });
      for (const x of [-3.09, -2.61]) g.rbox(.105, .024, .8, x, .22, 1.85, WHITE, { r: .01 });
      g.rbox(.57, .024, .11, -2.85, .22, 1.85, WHITE, { r: .01 });
      g.rcyl(1.45, .16, 2.78, .11, -1.89, 0xe3eaf4, { b: .045 });
      g.ring(1.32, .033, 2.78, .27, -1.89, 0xffcc5a, { rx: PI / 2 });
      g.rbox(2.4, 1.96, .77, -2.5, .12, -4.36, 0x93afd6, { r: .1 });
      window(g, -2.51, .96, -3.93, 1.42);
    },
    spots: [
      ['balloon', -3.9, -1.5, .12, 2, .28], ['rocket', 2.78, -1.89, .27, 2.3, -.35],
      ['helicopter', -2.85, 1.85, .22, 2.61, .2], ['biplane', .5, 3.25, .12, 2.15, .23],
      ['rover', 3.94, 2.83, .12, 1.47, -.34],
    ],
  },
];

export const placements = new Map(districts.flatMap(({ x, z, spots }) =>
  spots.map(([id, dx, dz, y, size, yaw]) => [id, { x: x + dx, y, z: z + dz, size, yaw }])));

export function buildBoard(g) {
  g.rbox(board.width, 1.15, board.depth, 0, -1.36, 0, 0xc39168, { r: .52, g: .17 });
  g.rbox(board.width - .18, .25, board.depth - .18, 0, -.26, 0, 0xa7df91, { r: .11, g: .12 });
  g.rbox(49.8, .055, 2.05, 0, 0, 0, 0x899bb2, { r: .025 });
  for (const x of [-12, 0, 12]) g.rbox(1.37, .053, 24.8, x, 0, 0, 0x899bb2, { r: .025 });
  for (let i = -16; i <= 16; i++) {
    if (i % 8) g.rbox(.64, .02, .064, i * 1.45, .054, 0, 0xffe0a0, { r: .008 });
  }
  for (const x of [-12, 0, 12]) for (const z of [-1.65, 1.65]) {
    for (let i = -2; i <= 2; i++) g.rbox(.11, .019, .51, x + i * .22, .053, z, WHITE, { r: .008 });
  }
  for (const { x, z, decorate } of districts) {
    g.xf = g.constructor.mat(x, 0, z);
    decorate(g);
  }
  g.xf = null;
}

export const trees = [
  [-23.8, 5.8, .91], [-23.68, 12.4, 1.15], [-12.92, 11.7, .86], [-.96, 11.55, 1.08],
  [12.92, 11.6, .9], [-23.7, -10.7, 1.17], [-23.4, -4.18, .88], [-18.8, -12.6, 1.12],
  [-13.15, -11.7, .88], [-.91, -11.73, 1.07], [12.92, -11.64, .96], [23.8, -11.25, 1.11],
  [24.1, -4.93, .76], [24.02, -1.95, .98], [11.01, -5.45, .62], [11, 2.7, .65],
  [-17.8, -1.84, .57], [-10.99, -7.2, .75], [-1.02, 2.73, .55],
];
export const flowerBeds = [
  [-22.9, -4.3, .86], [-21.6, -4.24, .83], [-19.5, -3.6, .8], [-16.4, -10.93, .81],
  [-14.3, -11.1, .95], [-13.35, -4.23, .85], [-22.48, 11.42, .89], [-15.6, 11.54, .85],
  [-8.4, -11.45, .8], [-6.9, -11.53, .88], [5.2, -11.44, .77], [8.25, -1.45, .88],
  [10.75, 11.25, .85], [2.12, 11.33, .76], [13.83, 2.89, .76], [-1.8, 11.8, .83],
];
