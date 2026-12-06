// Additional assembly models. Each callback builds one draggable part in its final position.
const wood = 0xffbd60, cream = 0xffedca, red = 0xf86162, green = 0x52cdae;
const blue = 0x699de8, ink = 0x414a68, gold = 0xffd552, violet = 0xa487e3;
const metal = 0xc4d2ea, glass = 0x7ddbf0, pink = 0xff9ebe;
const PI = Math.PI;

function model(id, name, parts, bg = ['#e5eaff', '#b9b6f0']) {
  return { id, name, bg, az: .56, pol: 1.1, build(P) {
    for (const item of parts) {
      if (item === null) { P.step(); continue; }
      const [label, draw, kind, options] = item;   // options: extra part settings, e.g. warmHighlight
      if (kind) P.part(kind, draw, { name: label, ...options });
      else P.part(draw, { name: label, ...options });
    }
  } };
}

const box = (name, color, w, h, d, x = 0, y = 0, z = 0, r = .11) =>
  [name, g => g.rbox(w, h, d, x, y, z, color, { r })];
const cyl = (name, color, r, h, x = 0, y = 0, z = 0, options = {}) =>
  [name, g => g.rcyl(r, h, x, y, z, color, options)];
const legs = (x, z, height) => [-x, x].flatMap(lx => [-z, z].map(lz =>
  ['Leg', g => g.rcyl(.14, height, lx, 0, lz, wood, { top: .19, b: .06 }), 'leg']));
const musicBox = {
  ...model('musicbox', 'Music Box', [
    ['Base', g => {
      g.rbox(1.72, .6, 1.25, 0, 0, 0, 0xd49355, { r: .16, stripe: { cols: [0xd49355, 0xda9d61], n: 3, axis: 'y' } });
      g.rcyl(.18, .07, 0, .59, .25, 0xbf7944, { b: .024 });
      for (const x of [-.62, .44]) g.rcyl(.055, .18, x, .615, -.61, gold, { rz: -PI / 2, b: .016 });
    }],
    ['Lid', g => {
      // The lid sits partly open during assembly so the star and its guide are accessible.
      const tilt = .95, hingeY = .615, hingeZ = -.61;
      g.rbox(1.72, .16, 1.2, 0, hingeY + .6 * Math.sin(tilt), hingeZ + .6 * Math.cos(tilt),
        0x42b9b7, { rx: -tilt, r: .066 });
    }],
    null,
    ['Star', g => {
      const points = Array.from({ length: 10 }, (_, i) => {
        const angle = PI / 2 + i * PI / 5;
        const radius = i % 2 ? .13 : .29;
        return [radius * Math.cos(angle), radius * Math.sin(angle)];
      });
      g.rcyl(.085, .15, 0, .657, .25, gold, { b: .025 });
      g.prism(points, .124, 0, 1.015, .25, gold, { bevel: .026 });
    }],
    ['Winding key', g => {
      g.beam([.43,.31,.615],[.43,.31,.79],.044,gold);
      g.rbox(.29,.105,.075,.43,.259,.79,gold,{r:.037});
    }],
  ], ['#eee9ff', '#b0a6e8']),
  dragViewByPart: { Star: { yaw: .18, pitch: .72, pan: .35, zoom: 1.08 } },
};
const chair = { ...model('chair', 'Chair', [
  ...[-.8,.8].flatMap(x => [-.74,.74].map(z => box('Leg',0xffb12e,.3,1.62,.3,x,0,z,.08))),
  box('Seat',0xff7a3d,2.05,.34,1.95,0,1.6,0,.14),
  ['Backrest',g => {
    for (const x of [-.8,.8]) g.rbox(.28,1.72,.28,x,1.92,-.74,0xffb12e,{r:.08});
    for (const x of [-.38,0,.38]) g.rbox(.2,1.42,.14,x,1.92,-.74,0xffc23f,{r:.06});
    g.rbox(2.12,.5,.32,0,3.3,-.74,0xffc23f,{r:.15});
  }]], ['#cfe6ff','#8cc2f7']),
  dragViewByPart: {
    Leg: open => open.some(slot => slot.mesh.position.z < 0) ? { yaw: .8, pitch: .74 } : null,
  },
};
const bookshelf = model('bookshelf','Bookshelf',[
  box('Base',wood,2.35,.24,.92), box('Side',wood,.2,2.85,.9,-1.04,.22),box('Side',wood,.2,2.85,.9,1.04,.22),
  box('Back panel',cream,2.09,2.61,.13,0,.24,-.37), null,
  box('Shelf',wood,2.1,.17,.79,0,1.11),box('Shelf',wood,2.1,.17,.79,0,2.04),
  box('Top',wood,2.35,.2,.93,0,3.02),
  ['Books',g=>{ [blue,red,green,gold].forEach((c,i)=>g.rbox(.22,.55-i%2*.1,.48,-.64+i*.28,1.28,.04,c,{r:.035})); }],
]);
const sofa = model('sofa','Sofa',[
  box('Base',ink,2.76,.36,1.42,0,.12), box('Backrest',green,2.82,1.14,.4,0,.43,-.55,.2),
  box('Armrest',green,.4,.81,1.48,-1.21,.34,0,.17),box('Armrest',green,.4,.81,1.48,1.21,.34,0,.17),null,
  box('Cushion',cream,1.02,.29,1.02,-.53,.49,.14,.13),box('Cushion',cream,1.02,.29,1.02,.53,.49,.14,.13),
  box('Cushion',pink,.53,.49,.19,-.64,.78,-.25,.09),box('Cushion',gold,.53,.49,.19,.64,.78,-.25,.09),
]);
const tvStand = model('tvstand','TV Stand',[
  box('Base',wood,2.96,.17,1.16,0,.11),
  box('Side',wood,.18,.68,1.13,-1.37,.26),box('Side',wood,.18,.68,1.13,1.37,.26),
  box('Divider',cream,.14,.68,1.05,0,.25), null,
  box('Shelf',cream,1.26,.12,1.01,.7,.56),box('Top',wood,3.04,.19,1.22,0,.92),
]);

const beam = (name,c,a,b,r=.1) => [name,g=>g.beam(a,b,r,c)];
const sphere = (name,c,r,x,y,z,s=[1,1,1]) => [name,g=>g.sph(r,x,y,z,c,{s})];
const ring = (name,c,r,t,x,y,z,o={}) => [name,g=>g.ring(r,t,x,y,z,c,o)];
const pair = (name,...items) => [name,g=>items.forEach(([,draw])=>draw(g))];
const flat = { rx: PI / 2 };
const horizontal = { rz: -PI / 2 };
const knob = (name,x,y,z) => cyl(name,gold,.16,.14,x,y,z,flat);
const wheels = (x, z, r = .35, axle = 'z') => ['Wheels', g => {
  const rotation = axle === 'x' ? {} : { ry: PI / 2 };
  for (const sx of [-x, x]) {
    for (const sz of [-z, z]) g.wheel(r, .23, sx, r, sz, ink, cream, rotation);
  }
}];
const windscreen = (w,y,z) => box('Windshield',glass,w,.52,.14,0,y,z,.065);
const handle = (w,y,z) => ['Handle',g=>g.tube([[-w/2,y,z],[-w/2,y+.28,z],[w/2,y+.28,z],[w/2,y,z]],.085,ink)];
const awning = (w,y,z) => ['Canopy',g=>g.rbox(w,.19,1.43,0,y,z,red,{r:.08,stripe:{cols:[cream,red],n:3,axis:'x'}})];

const garage = [
  { ...model('toolbox','Toolbox',[
    ['Body', g => {
      g.rbox(2.45, .22, 1.28, 0, 0, 0, red, { r: .1 });
      for (const x of [-1.12, 1.12]) g.rbox(.21, .63, 1.27, x, .13, 0, red, { r: .085 });
      for (const z of [-.54, .54]) g.rbox(2.32, .63, .2, 0, .13, z, red, { r: .085 });
      g.rbox(2.03, .13, .87, 0, .21, 0, ink, { r: .055 });
    }],
    null,
    ['Screwdriver', g => {
      g.beam([-.8,.47,.2],[-.23,.47,.2],.115,gold);
      g.beam([-.23,.47,.2],[.67,.47,.2],.043,metal);
    }],
    ['Wrench', g => {
      g.beam([-.55,.45,-.2],[.57,.45,-.2],.074,metal);
      g.ring(.19,.068,-.62,.45,-.2,metal,flat);
      for (const z of [-.34,-.06]) g.beam([.48,.45,-.2],[.78,.45,z],.065,metal);
    }],
    null,
    box('Lid',red,2.5,.22,1.31,0,.76),handle(1,.98,0),box('Latch',gold,.33,.28,.1,0,.66,.68),
  ]),
    worldUsesAssemblyGuide: true,
    dragViewByPart: { Screwdriver: { pitch: .73 }, Wrench: { pitch: .73 } },
    guideParts: {
      Body(g) { g.rbox(2.45, .75, 1.28, 0, 0, 0, cream, { r: .12 }); },
    },
  },
  { ...model('rccar', 'Remote Control Car', [
    box('Chassis', ink, 1.55, .30, 2.52, 0, .31, 0, .15),
    ...[[.78,.36],[-.77,.43]].map(([z, radius]) => ['Wheels', g => {
      g.beam([-1.01,radius,z],[1.01,radius,z],.064,metal);
      for (const x of [-1.01,1.01]) {
        g.wheel(radius,.34,x,radius,z,0x252b3a,gold);
        for (let tread = 0; tread < 10; tread++) {
          const angle = tread * PI / 5;
          const rim = radius - .012;
          g.box(.29,.065,.118,x,radius + Math.cos(angle)*rim,z + Math.sin(angle)*rim,ink,{rx:angle});
        }
      }
    }]),
    ['Body', g => {
      g.rbox(1.57,.42,2.27,0,.58,0,0x287be8,{r:.19});
      g.rbox(1.03,.31,.91,0,.88,-.21,blue,{r:.13});
      g.rbox(.78,.19,.10,0,.97,.21,ink,{r:.047,rx:-.26});
      g.rbox(.31,.074,.67,0,.975,.65,red,{r:.035});
      g.rbox(1.29,.17,.13,0,.62,1.18,red,{r:.061});
      for (const x of [-.43,.43]) g.sph(.117,x,.72,1.27,cream,{s:[1,.78,.42]});
    }],
    null,
    ['Spoiler', g => {
      for (const x of [-.46,.46]) g.beam([x,.84,-.89],[x,1.24,-1.07],.066,ink);
      g.rbox(1.79,.14,.49,0,1.2,-1.1,red,{r:.055});
      for (const x of [-.87,.87]) g.rbox(.105,.28,.46,x,1.16,-1.1,gold,{r:.035});
    }],
    ['Remote', g => {
      g.rbox(.47,.19,.65,1.56,.015,.5,ink,{r:.082});
      g.beam([1.62,.17,.27],[1.65,.46,.21],.025,metal);
      g.sph(.046,1.65,.47,.21,blue);
    }],
    ['Buttons', g => {
      g.rcyl(.092,.07,1.44,.197,.45,red,{b:.026});
      g.rcyl(.077,.065,1.67,.197,.51,gold,{b:.023});
    }],
  ], ['#dff4ff', '#9cbbea']),
    dragViewByPart: { Buttons: { yaw: .42, pitch: .72, pan: .65, zoom: 1.12 } },
    guideParts: {
      Wheels(g, center) {
        const radius = center.z > 0 ? .36 : .43;
        for (const x of [-1.01,1.01]) {
          g.rcyl(radius, .34, x - .17, radius, center.z, cream, { rz: -PI / 2, seg: 16, b: .045 });
        }
      },
      Body(g) { g.rbox(1.57, .58, 2.44, 0, .61, .08, cream, { r: .19 }); },
    },
  },
  model('extinguisher', 'Fire Extinguisher', [
    ['Body', g => {
      const black = 0x252b38;
      g.rcyl(.58, 2.05, 0, 0, 0, 0xec353f, { top: .48, b: .19, seg: 24 });
      g.rcyl(.18, .22, 0, 1.99, 0, black, { b: .048 });
      g.beam([-.12,2.19,0],[-.54,2.07,0],.052,black);
      g.rbox(.37,.47,.085,0,.84,.534,cream,{r:.032});
      g.rbox(.21,.035,.018,0,1.15,.579,red,{r:.007});
      g.rbox(.15,.03,.02,0,1.06,.582,red,{r:.007});
    }],
    ['Hose', g => {
      g.tube([[.14,2.08,0],[.63,2,.03],[.82,1.67,.13],[.82,1.13,.3],[.83,1.09,.51]],.079,0x252b38,{seg:24,radial:8});
      g.beam([.83,1.09,.45],[.83,1.09,.68],.098,0x252b38,{caps:false});
    }],
    ['Pressure gauge', g => {
      g.rcyl(.155,.13,.17,2.12,.31,ink,{rx:PI/2,b:.032});
      g.rcyl(.12,.04,.17,2.12,.431,cream,{rx:PI/2,b:.012});
      g.beam([.17,2.106,.474],[.238,2.166,.474],.014,green,{caps:false});
      g.beam([.11,2.09,.09],[.17,2.12,.33],.051,ink,{caps:false});
    }],
    null,
    beam('Handle',0x252b38,[-.12,2.2,0],[-.57,2.24,0],.075),
    ['Safety pin', g => {
      g.beam([-.19,2.12,.042],[-.19,2.12,.34],.032,gold);
      g.ring(.109,.026,-.19,2.23,.34,gold);
    }],
  ], ['#e9f5ff', '#abd0f1']),
  model('toolcabinet','Tool Cabinet',[box('Body',blue,2.25,1.83,.98,0,.2),wheels(.83,.34,.16),box('Top',ink,2.33,.17,1.04,0,2.02),null,...[[.39,gold],[.89,green],[1.39,red]].map(([y,color])=>pair('Drawer',box('Drawer',color,1.94,.44,.12,0,y,.51),box('Handle',metal,.65,.09,.11,0,y+.21,.61,.04)))]),
  model('gokart','Go-Kart',[box('Chassis',red,1.63,.23,2.62,0,.33),pair('Wheels', wheels(.95, 1.01, .35, 'x'),
    ...[-1.01, 1.01].map(z => beam('Axle', metal, [-.95,.35,z], [.95,.35,z], .065))),box('Seat',ink,.72,.27,.69,0,.54,-.23),box('Backrest',ink,.72,.74,.22,0,.5,-.57),null,beam('Steering column',metal,[0,.51,.64],[0,1.11,.31]),ring('Steering wheel',ink,.35,.08,0,1.16,.28,{rx:.62}),box('Bumper',gold,1.8,.21,.19,0,.38,1.29)]),
];
// ---------- Drum Kit ----------
// The drummer's stool is behind the kit (−z); the bass drum faces the front (+z).
// Drum positions and the sticks' resting place are shared with the drum solo in alive-expansion.js.
export const DRUM = {
  snare: [.98, -.42], floor: [-1.02, -.36], toms: [[.37, .15], [-.37, .15]],
  crash: [1.58, 1.95, -.14], ride: [-1.26, 1.76, .24],
  // the sticks rest side by side across the snare
  sticks: [[[.64, 1.09, -.56], [1.36, 1.09, -.4]], [[.62, 1.12, -.38], [1.34, 1.12, -.22]]],
};
const drumHead = (g, r, x, y, z, shell) => {
  g.rcyl(r, .03, x, y, z, cream, { b: .012 });
  g.ring(r + .01, .035, x, y + .02, z, shell === gold ? ink : gold, flat);
};
// one chunky pole on a round foot: reads cleanly at room size, unlike a spindly tripod
export const drumStand = (g, x, z, top) => {
  g.rcyl(.25, .07, x, 0, z, metal, { b: .03 });
  g.rcyl(.065, top, x, 0, z, metal, { b: .02 });
};
const cymbal = (g, [x, y, z]) => {
  drumStand(g, x, z, y);
  g.rcyl(.48, .06, x, y, z, gold, { top: .13, b: .02, rx: -.16 });
  g.sph(.1, x, y + .07, z - .01, gold, { s: [1, .7, 1] });
};
const drumKit = { ...model('drumkit', 'Drum Kit', [
  ['Bass drum', g => {
    g.rcyl(.62, .7, 0, .62, -.2, blue, { rx: PI / 2, b: .07 });
    g.rcyl(.56, .05, 0, .62, .48, cream, { rx: PI / 2, b: .015 });
    g.rcyl(.22, .03, 0, .62, .52, red, { rx: PI / 2, b: .01 });
    for (const z of [-.2, .5]) g.ring(.62, .055, 0, .62, z, gold);
  }],
  ['Stool', g => {
    g.rcyl(.32, .07, 0, 0, -1.08, ink, { b: .03 });
    g.beam([0, .05, -1.08], [0, .66, -1.08], .1, metal);
    g.rcyl(.4, .18, 0, .62, -1.08, red, { b: .07 });
  }],
  null,
  ['Toms', g => {
    g.rbox(.5, .14, .2, 0, 1.2, .15, metal, { r: .05 });   // one mount holds both toms
    DRUM.toms.forEach(([x, z], i) => {
      g.rcyl(.28, .3, x, 1.3, z, i ? green : pink, { b: .05 });
      drumHead(g, .26, x, 1.6, z, pink);
    });
  }],
  ['Snare drum', g => {
    const [x, z] = DRUM.snare;
    drumStand(g, x, z, .8);
    g.rcyl(.31, .22, x, .79, z, red, { b: .05, stripe: { cols: [red, 0xff8a7a], n: 6 } });
    drumHead(g, .29, x, 1.01, z, red);
  }],
  ['Floor tom', g => {
    const [x, z] = DRUM.floor;
    for (const a of [.6, 2.7, 4.8]) g.rcyl(.07, .3, x + .26 * Math.cos(a), 0, z + .26 * Math.sin(a), metal, { b: .03 });
    g.rcyl(.37, .52, x, .3, z, violet, { b: .06 });
    drumHead(g, .35, x, .82, z, violet);
  }],
  null,
  ['Cymbals', g => { cymbal(g, DRUM.crash); cymbal(g, DRUM.ride); }],
  ['Drumsticks', g => {
    for (const [a, b] of DRUM.sticks) {
      g.beam(a, b, .09, wood);
      g.sph(.065, ...b, cream);
    }
  }],
], ['#ffe9f4', '#f2a9cf']), az: .5, pol: 1.02,
  // the solo reads best from the front, a little above the drum heads
  completeView: { az: .2, pol: .9 } };

// ---------- 3D Printer ----------
// An open frame: the print head rides up and down on its crossbar, the bed slides beneath it.
export const PRINTER = { bed: [0, .72, .1], nozzle: 1.34 };   // bed = top of the print surface
const printer3d = { ...model('printer3d', '3D Printer', [
  ['Base', g => {
    g.rbox(2.2, .4, 1.7, 0, 0, 0, violet, { r: .14 });
    g.rbox(.5, .24, .5, 0, .38, .1, ink, { r: .06 });
  }],
  ['Frame', g => {
    for (const x of [-1, 1]) g.rbox(.2, 1.92, .2, x, .38, -.58, gold, { r: .07 });
    g.rbox(2.2, .2, .24, 0, 2.28, -.58, gold, { r: .08 });
  }],
  null,
  ['Print bed', g => {
    g.rbox(1.42, .1, 1.18, 0, .6, .1, green, { r: .04 });
    g.rbox(1.26, .03, 1.02, 0, .69, .1, cream, { r: .012 });
  }],
  ['Print head', g => {
    g.rbox(2.04, .14, .17, 0, 1.76, -.58, metal, { r: .06 });
    g.rbox(.26, .14, .66, 0, 1.76, -.24, metal, { r: .05 });
    g.rbox(.46, .44, .44, 0, 1.5, .1, red, { r: .1 });
    g.rcyl(.15, .04, 0, 1.72, .33, cream, { rx: PI / 2, b: .015 });
    g.cyl(.11, .035, .16, 0, PRINTER.nozzle, .1, gold);
  }],
  null,
  ['Filament spool', g => {
    g.beam([1.08, 1.98, -.58], [1.6, 1.98, -.58], .09, metal);
    for (const x of [1.18, 1.5]) g.rcyl(.46, .05, x, 1.98, -.58, ink, { rz: -PI / 2, b: .015 });
    g.rcyl(.38, .27, 1.21, 1.98, -.58, 0xffd23a, { rz: -PI / 2, b: .04, stripe: { cols: [0xffd23a, 0xffc21f], n: 4 } });
  }],
  ['Screen', g => {
    g.rbox(.74, .3, .1, .55, .05, .85, ink, { r: .05 });
    g.rbox(.5, .18, .04, .48, .11, .92, 0x8affad, { r: .02 });
    g.rcyl(.07, .06, .84, .2, .9, gold, { rx: PI / 2, b: .02 });
  }],
], ['#e3f6ff', '#9fd4f2']), az: .62, pol: 1.04,
  // look in between the frame's pillars at the bed, where the duck is printed
  completeView: { az: .28, pol: 1.06 },
  // the screen sits low on the base's front: turn to face it and dip down a little closer
  dragViewByPart: { Screen: { yaw: .3, pitch: 1.28, pan: .45, zoom: 1.25 } } };

const studio = [
  drumKit,
  printer3d,
  model('speaker','Speaker',[
    box('Cabinet', violet, 1.55, 2.3, .95, 0, .1, 0, .19),
    box('Front panel', ink, 1.32, 2.05, .14, 0, .23, .46, .14),
    pair('Woofer', ring('Trim', green, .46, .063, 0, .87, .56),
      cyl('Cone', blue, .42, .11, 0, .87, .55, flat),
      sphere('Dust cap', ink, .19, 0, .87, .6, [1,1,.34])),
    pair('Tweeter', ring('Trim', gold, .24, .052, 0, 1.76, .56),
      cyl('Cone', ink, .21, .1, 0, 1.76, .56, flat)),
    cyl('Power button', red, .1, .08, .43, 2.39, 0),
  ]),
  model('keyboard','Keyboard Piano',[box('Body',ink,3.62,.37,1.2,0,.17),box('Panel',blue,3.44,.1,.43,0,.53,-.32),null,
    ...[0,1,2].map(bank=>['Keys',g=>{
      for(let i=0;i<5;i++){const x=-1.58+(bank*5+i)*.225;g.rbox(.2,.13,.66,x,.51,.24,cream,{r:.04});if(i%3!==1)g.rbox(.12,.16,.37,x+.07,.63,.1,ink,{r:.025});}
    }]),pair('Stand',beam('Leg',metal,[-1.27,0,0],[.9,.7,0],.12),beam('Leg',metal,[1.27,0,0],[-.9,.7,0],.12))]),
  { ...model('projector','Film Projector',[box('Base',ink,2.09,.18,1.22),box('Body',blue,1.91,1.12,1.12,0,.17),cyl('Lens',ink,.32,.52,0,.79,.47,{rx:PI/2}),null,
    ...[-.58,.58].map((x,i)=>cyl('Reel',i?gold:metal,.52,.19,x,1.68,.08,{rx:PI/2})),cyl('Dial',red,.16,.14,.64,.46,.55,flat),box('Handle',ink,.68,.15,.19,0,1.33,-.28)]),
    dragViewByPart: { Handle: { yaw: 2.65, pitch: .95 } } },
];
// ---------- Retro Handheld ----------
// A chunky pocket console standing upright, its screen facing the front (+z); the cartridge plugs in at
// the top. Six pieces, each a different size and shape. The pixel game on its screen is in alive-expansion.js.
export const HANDHELD = { screen: [0, 1.84, .305], w: .98, h: .78 };   // the glass: centre, width, height
const handheld = { ...model('handheld', 'Retro Handheld', [
  ['Body', g => {
    g.rbox(1.7, 2.6, .5, 0, 0, 0, violet, { r: .24 });
    for (let i = 0; i < 4; i++) g.rbox(.055, .32, .03, .44 + i * .1, .12, .245, 0x6d56b0, { r: .02, rz: -.5 });   // speaker
  }],
  ['Screen', g => {
    g.rbox(1.42, 1.16, .1, 0, 1.26, .22, ink, { r: .12 });
    g.rbox(1.06, .86, .04, 0, 1.41, .27, 0x9bbc5a, { r: .03 });
    g.sph(.045, -.6, 2.15, .275, red);   // power light
  }, undefined, { warmHighlight: true }],
  ['Cartridge', g => {
    g.rbox(1.16, .98, .2, 0, 2.1, -.1, gold, { r: .07 });
    g.rbox(.84, .32, .03, 0, 2.64, -.005, cream, { r: .02 });
    g.rbox(.84, .08, .035, 0, 2.86, -.006, red, { r: .02 });
  }],
  null,
  ['D-pad', g => {
    g.rbox(.48, .16, .12, -.43, .7, .27, ink, { r: .045 });
    g.rbox(.16, .48, .12, -.43, .54, .27, ink, { r: .045 });
  }],
  ['Buttons', g => {
    g.rcyl(.15, .12, .32, .6, .24, red, { rx: PI / 2, b: .04 });
    g.rcyl(.15, .12, .66, .84, .24, gold, { rx: PI / 2, b: .04 });
  }],
  ['Menu buttons', g => { for (const x of [-.2, .2]) g.rbox(.3, .09, .08, x, .22, .27, ink, { r: .04, rz: .4 }); }, undefined, { warmHighlight: true }],
], ['#fff0dc', '#ffbe96']), az: .42, pol: 1.08,
  // the little game plays face on, a touch from above
  completeView: { az: .16, pol: 1.22 },
  // small or face-on pieces: swing round to the front and move in close while one is held
  dragViewByPart: {
    Screen: { yaw: .12, pitch: 1.2, pan: .45, zoom: 1.3 },
    'D-pad': { yaw: .12, pitch: 1.22, pan: .6, zoom: 1.5 },
    Buttons: { yaw: .12, pitch: 1.22, pan: .6, zoom: 1.5 },
    'Menu buttons': { yaw: .12, pitch: 1.25, pan: .7, zoom: 1.6 },
  } };

// ---------- Pinball Machine ----------
// A sloped cabinet on chrome legs (the player stands at +z), a tall backbox with a score screen at the back,
// and a navy playfield with three bumpers, two flippers and a plunger. PINBALL.at(u, w, h) turns a point on
// the playfield (u across, w along it: −1 at the back, +1 at the front; h above it) into model space, so the
// ball in alive-expansion.js rolls on the same tilted surface the parts sit on.
export const PINBALL = (() => {
  const tilt = .1, c = Math.cos(tilt), s = Math.sin(tilt), y0 = 1.43, z0 = .05;
  const at = (u, w, h = 0) => [u, y0 + (.06 + h) * c - w * s, z0 + (.06 + h) * s + w * c];
  return { tilt, at, normal: [0, c, s], bumpers: [[-.3, -.5], [.3, -.38], [0, -.78]], flippers: [[-.38, .7, 1], [.38, .7, -1]],
    plunger: [.55, 1.12, 1.2], screen: [0, 2.11, -.805], lane: .56 };   // screen: the middle of its glass
})();
export const pinballBumper = (g, i) => {
  const [u, w] = PINBALL.bumpers[i], col = [red, gold, 0x4fd1ff][i];
  g.rcyl(.17, .2, ...PINBALL.at(u, w), col, { rx: PINBALL.tilt, b: .06 });
  g.sph(.11, ...PINBALL.at(u, w, .22), 0xfff4d6);
};
export const pinballFlipper = (g, i) => {
  const [u, w, side] = PINBALL.flippers[i];
  g.beam(PINBALL.at(u, w, .06), PINBALL.at(u + side * .27, w + .12, .06), .12, cream);
  g.sph(.08, ...PINBALL.at(u, w, .06), red);
};
const pinball = { ...model('pinball', 'Pinball Machine', [
  ...[-.6, .6].flatMap(x => [-.9, .9].map(z => ['Leg', g => {
    g.rcyl(.09, 1.1, x, 0, z, metal, { top: .11, b: .03 });
    g.rcyl(.15, .08, x, 0, z, ink, { b: .03 });
  }, 'leg'])),
  ['Cabinet', g => {
    g.rbox(1.5, .5, 2.4, 0, .95, 0, blue, { r: .1, rx: PINBALL.tilt });
    g.rbox(1.54, .1, 2.2, 0, 1.06, 0, pink, { r: .04, rx: PINBALL.tilt });   // side stripe
    g.rbox(.46, .3, .05, -.1, .92, 1.2, ink, { r: .05, rx: PINBALL.tilt });   // coin door
    for (const x of [-.2, 0]) g.rbox(.08, .12, .03, x, 1.0, 1.23, gold, { r: .02, rx: PINBALL.tilt });
  }],
  null,
  ['Playfield', g => {
    g.rbox(1.32, .06, 2.06, 0, 1.43, .05, 0x2d2f7a, { r: .03, rx: PINBALL.tilt });
    for (const x of [-.7, .7]) g.beam(PINBALL.at(x, 1.05, .04), PINBALL.at(x, -1.02, .04), .08, metal);
    g.beam(PINBALL.at(PINBALL.lane - .1, .98, .03), PINBALL.at(PINBALL.lane - .1, -.55, .03), .05, metal);   // plunger lane
    for (const [u, w, col] of [[-.3, .15, pink], [.25, .25, gold], [0, -.1, 0x4fd1ff], [-.15, -1.05 + .12, gold]]) {
      g.rbox(.2, .025, .2, ...PINBALL.at(u, w), col, { r: .06, rx: PINBALL.tilt, ry: PI / 4 });
    }
  }],
  ['Backbox', g => {
    g.rbox(1.5, 1.6, .42, 0, 1.42, -1.1, pink, { r: .1 });
    g.rbox(1.56, .3, .48, 0, 2.74, -1.1, gold, { r: .1 });
    g.rbox(.6, .14, .05, 0, 2.82, -.85, red, { r: .05 });
  }],
  null,
  ['Screen', g => {
    g.rbox(1.18, .82, .06, 0, 1.7, -.88, ink, { r: .08 });
    g.rbox(.98, .6, .03, 0, 1.81, -.84, 0x6a4fd0, { r: .05 });
  }, undefined, { warmHighlight: true }],
  ['Bumpers', g => { for (let i = 0; i < 3; i++) pinballBumper(g, i); }],
  ['Flippers', g => { pinballFlipper(g, 0); pinballFlipper(g, 1); }, undefined, { warmHighlight: true }],
  ['Plunger', g => {
    const [x, y, z] = PINBALL.plunger;
    g.beam([x, y, z], [x, y, z + .3], .07, metal);
    g.sph(.11, x, y, z + .34, red);
  }, undefined, { warmHighlight: true }],
], ['#fff0d2', '#f3b27e']), az: .5, pol: 1.0,
  // from the front and above, looking down the playfield
  completeView: { az: .2, pol: .82 },
  dragViewByPart: {
    Bumpers: { pitch: .8 },
    Flippers: { yaw: .15, pitch: .8, pan: .4, zoom: 1.2 },
    Plunger: { yaw: .4, pitch: 1.15, pan: .45, zoom: 1.25 },
  } };

const retro = [
  handheld,
  model('retrocomputer','Retro Computer',[
    box('Base', cream, 2.5, .36, 1.3, 0, 0, -.32, .13),
    ['Monitor', g => {
      g.rbox(1.89, 1.34, 1.09, 0, .35, -.38, cream, { r: .21 });
      for (let i = 0; i < 4; i++) g.rbox(.057, .29, .045, -.27 + i * .16, 1.05, -.93, ink);
    }],
    box('Screen', ink, 1.51, .95, .13, 0, .57, .18, .16),
    null,
    ['Keyboard', g => {
      g.rbox(2.02, .17, .61, -.15, 0, .77, metal, { r: .065 });
      for (let row = 0; row < 3; row++) for (let key = 0; key < 8; key++) {
        g.rbox(.16, .074, .105, -.94 + key * .225, .16, .61 + row * .15, row === 2 ? cream : violet, { r: .019 });
      }
    }],
    box('Mouse', cream, .33, .17, .43, 1.16, 0, .8, .07),
    box('Power button', red, .21, .14, .1, .94, .13, .36, .042),
  ], ['#fff0cf', '#e7aa77']),
  model('cassette','Cassette Player',[box('Body',red,2.7,1.38,.71),box('Door',metal,1.34,.76,.13,0,.29,.39),box('Window',glass,1.01,.28,.075,0,.57,.46),knob('Dial',.94,.77,.37),box('Buttons',cream,1.34,.12,.29,0,1.37,0),handle(.95,1.48,0)]),
  model('recordplayer','Record Player',[box('Base',wood,2.54,.38,1.67),box('Top',cream,2.55,.17,1.66,0,.36),cyl('Record',ink,.66,.075,-.36,.52,0),cyl('Label',red,.24,.04,-.36,.58,0),null,pair('Tonearm',cyl('Stand',metal,.13,.25,.91,.52,-.49),beam('Arm',metal,[.91,.78,-.49],[.21,.66,.1],.058)),knob('Dial',.85,.33,.81)]),
  pinball,
];
// ---------- Waffle Maker ----------
// The lid is hinged at the back (−z) and is built standing open, so the plates stay in view. `lidPart`
// draws a piece in the lid's closed position (relative to the hinge) and swings it open.
export const WAFFLE = { hinge: [0, .56, -.92], open: 1.85, plate: .56 };   // plate = top of the bottom plate
const lidPart = (draw, yc, zc) => {
  const a = WAFFLE.open, [, hy, hz] = WAFFLE.hinge;
  draw(hy + yc * Math.cos(a) + zc * Math.sin(a), hz - yc * Math.sin(a) + zc * Math.cos(a), { rx: -a });
};
const plateGrey = 0x6b7090, plateDark = 0x575b78;
const waffleMaker = { ...model('waffle', 'Waffle Maker', [
  ['Base', g => {
    g.rbox(2.2, .5, 1.9, 0, 0, 0, red, { r: .2 });
    g.rbox(.7, .2, .26, 0, .42, -.9, cream, { r: .08 });   // hinge block
  }],
  ['Bottom plate', g => {
    g.rcyl(.84, .08, 0, .48, .02, plateGrey, { b: .025 });
    for (const x of [-.45, -.15, .15, .45]) for (const z of [-.45, -.15, .15, .45]) {
      g.rbox(.2, .05, .2, x, WAFFLE.plate - .01, z + .02, plateDark, { r: .02 });
    }
  }],
  ['Dial', g => g.rcyl(.16, .14, .66, .2, .95, gold, flat)],
  ['Light', g => g.rcyl(.09, .06, -.66, .24, .95, cream, flat)],
  null,
  ['Lid', g => {
    lidPart((y, z, o) => g.rbox(2.2, .42, 1.86, 0, y, z, red, { r: .2, ...o }), 0, .93);
    lidPart((y, z, o) => g.rcyl(.84, .06, 0, y, z, plateGrey, { b: .02, ...o }), -.06, .95);
    lidPart((y, z, o) => g.rcyl(.4, .03, 0, y, z, cream, { b: .012, ...o }), .42, .93);   // badge on top
  }],
  ['Handle', g => lidPart((y, z, o) => g.rbox(.8, .16, .36, 0, y, z, ink, { r: .07, ...o }), .13, 1.95)],
], ['#fff3dc', '#ffc6a7']), az: .5, pol: 1.0,
  completeView: { az: .32, pol: 1.0 } };

// ---------- Electric Kettle ----------
// Body round the y axis, spout to the right (+x), handle and power switch to the left (−x).
export const KETTLE = { light: [0, .5, .78], spout: [.88, 1.66, 0], hinge: [-.5, 1.72, 0] };
const kettleBlue = 0x5aa8f0;
const kettle = { ...model('kettle', 'Electric Kettle', [
  ['Base', g => {
    g.rcyl(.86, .2, 0, 0, 0, ink, { b: .07 });
    g.rcyl(.64, .04, 0, .19, 0, metal, { b: .015 });
    g.rbox(.26, .1, .2, 0, .03, -.86, ink, { r: .04 });   // cord
  }],
  ['Body', g => {
    g.lathe([[.001, 0], [.62, 0], [.71, .12], [.73, .42], [.67, 1.22], [.57, 1.46], [.5, 1.5], [.001, 1.5]], 0, .22, 0, kettleBlue);
    g.rbox(.44, .18, .36, .6, 1.5, 0, kettleBlue, { r: .08, rz: -.32 });   // spout lip
    g.rbox(.2, .74, .05, -.39, .5, .62, glass, { r: .05, ry: -.56 });       // water window
    g.rbox(.36, .17, .07, KETTLE.light[0], KETTLE.light[1] - .085, .71, cream, { r: .07 });   // light
  }],
  ['Lid', g => {
    g.rcyl(.55, .1, 0, 1.7, 0, cream, { b: .04 });
    g.rcyl(.17, .13, 0, 1.78, 0, ink, { b: .05 });
  }],
  null,
  ['Handle', g => g.tube([[-.68, .5, 0], [-1.06, .66, 0], [-1.08, 1.34, 0], [-.62, 1.64, 0]], .12, cream)],
  ['Power switch', g => g.rbox(.3, .16, .26, -.92, .36, 0, red, { r: .06 })],
], ['#e6f7ff', '#a9d8f5']), completeView: { az: .3, pol: 1.12 } };

const kitchen = [
  waffleMaker,
  kettle,
  { ...model('blender','Blender',[box('Body',blue,1.53,.64,1.16),knob('Dial',0,.28,.58),cyl('Jug',glass,.59,1.3,0,.64,0,{top:.68,seg:12}),pair('Blades',beam('Blade',metal,[-.4,1.72,0],[.4,1.72,0],.07),beam('Blade',metal,[0,1.72,-.37],[0,1.72,.37],.07)),cyl('Lid',ink,.68,.15,0,1.94),['Handle',g=>g.tube([[.52,.88,0],[.96,.94,0],[.95,1.57,0],[.65,1.74,0]],.088,ink)]]),
    dragViewByPart: { Blades: { pitch: .62 } } },
  model('mixer','Stand Mixer',[box('Base',cream,2.06,.25,1.42),box('Stand',red,.5,1.62,1.18,-.71,.23),box('Motor',red,2.04,.49,1.04,0,1.68),cyl('Bowl',metal,.69,.71,.38,.25,0,{top:.79}),beam('Whisk',metal,[.38,1.02,0],[.38,1.68,0],.1),knob('Dial',-.64,1.31,.56)]),
  model('oven','Oven',[box('Body',cream,2.42,2.07,1.5),box('Door',blue,2.01,1.35,.15,0,.18,.75),box('Window',ink,1.65,.75,.08,0,.4,.85),box('Handle',metal,1.35,.12,.16,0,1.32,.87),null,box('Panel',red,2.02,.35,.1,0,1.64,.79),pair('Dials',knob('Dial',-.61,1.8,.81),knob('Dial',.61,1.8,.81)),box('Top',metal,2.46,.14,1.54,0,2.07)]),
];
// ---------- Garden Sprinkler ----------
// A spike-base sprinkler: the hose plugs in at the side, the stand carries a red hub and three arms that
// spin round it. SPRINKLER gives the arms' height and the nozzle tips (for the spray in alive-expansion.js).
export const SPRINKLER = { y: 1.5, reach: 1.02, arms: [PI / 2, PI / 2 + 2 * PI / 3, PI / 2 + 4 * PI / 3] };
const sprinkler = { ...model('sprinkler', 'Garden Sprinkler', [
  ['Base', g => {
    g.rcyl(.86, .26, 0, 0, 0, gold, { top: .72, b: .09 });
    g.rcyl(.3, .14, 0, .24, 0, 0xf2b43c, { b: .05 });
  }],
  ['Hose connector', g => {
    g.rcyl(.19, .36, -.66, .17, 0, 0xff8a3d, { rz: PI / 2, b: .06 });
    g.rcyl(.15, .1, -1.02, .17, 0, 0xffb066, { rz: PI / 2, b: .03 });
  }],
  ['Hose', g => g.tube([[-1.1, .16, 0], [-1.55, .12, .32], [-1.62, .12, .95], [-1.1, .12, 1.32], [-.3, .12, 1.42], [.4, .12, 1.25]], .11, 0x4fc95a)],
  null,
  ['Stand', g => {
    g.rcyl(.13, 1.1, 0, .36, 0, metal, { b: .04 });
    g.rcyl(.2, .1, 0, 1.2, 0, metal, { b: .035 });
  }],
  ['Hub', g => {
    g.rcyl(.3, .3, 0, 1.3, 0, red, { top: .26, b: .09 });
    g.sph(.15, 0, 1.62, 0, red);
  }],
  ['Arms', g => {
    for (const a of SPRINKLER.arms) {
      const c = Math.cos(a), s = Math.sin(a), y = SPRINKLER.y, r = SPRINKLER.reach;
      g.beam([c * .2, y, s * .2], [c * r, y, s * r], .13, blue);
      g.beam([c * r, y, s * r], [c * r - s * .22, y + .14, s * r + c * .22], .13, blue);
      g.sph(.11, c * r - s * .22, y + .14, s * r + c * .22, gold);
    }
  }],
], ['#e2f6ff', '#9ed8f5']), az: .5, pol: 1.08,
  // a little from above, so the spinning arms and the spray read against the ground
  completeView: { az: .45, pol: .98 },
  dragViewByPart: { Hose: { pitch: .9 }, 'Hose connector': { yaw: -.5, pitch: 1.1 } } };

// ---------- Butterfly House ----------
// A wooden house on a post with slot doorways, a pastel roof, a flower box and a butterfly sign. Its three
// butterflies live in alive-expansion.js; BUTTERFLY.door is the middle of the slots they fly out of.
export const BUTTERFLY = { door: [0, 2.32, .56], centre: [0, 2.25, 0] };
const butterflyHouse = { ...model('butterflyhouse', 'Butterfly House', [
  ['Stand', g => {
    g.rbox(1.25, .16, 1.0, 0, 0, 0, 0x8fd97a, { r: .07 });
    g.rbox(.26, 1.45, .26, 0, .14, 0, wood, { r: .06 });
  }],
  ['House', g => {
    g.rbox(1.42, 1.5, .98, 0, 1.5, 0, 0xffb3cf, { r: .1 });
    g.rbox(1.56, .14, 1.1, 0, 1.44, 0, wood, { r: .05 });
  }],
  ['Roof', g => {
    const tri = [[-.98, 0], [.98, 0], [0, .78]];
    g.prism(tri, 1.28, 0, 2.95, 0, violet, { bevel: .06 });
    g.rbox(.24, .24, .24, 0, 3.62, 0, gold, { r: .1 });
  }],
  null,
  ['Door', g => {
    g.rbox(.84, 1.06, .1, 0, 1.78, .48, cream, { r: .08 });
    for (const x of [-.22, 0, .22]) g.rbox(.1, .6, .06, x, 2.04, .53, ink, { r: .045 });
  }],
  ['Flower box', g => {
    g.rbox(1.2, .26, .34, 0, 1.46, .68, wood, { r: .07 });
    for (const [x, col] of [[-.38, red], [0, gold], [.38, 0xa46bff]]) {
      g.sph(.11, x, 1.76, .7, 0x6fd36b, { s: [1.4, .7, 1.1] });
      for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; g.sph(.085, x + Math.cos(a) * .1, 1.9 + Math.sin(a) * .1, .74, col, { s: [1, 1, .6] }); }
      g.sph(.06, x, 1.9, .79, cream);
    }
  }],
  ['Butterfly sign', g => {
    for (const side of [-1, 1]) {
      g.sph(.26, side * .24, 3.2, .7, 0xff8fc0, { s: [1, 1.1, .3], rz: side * .4 });
      g.sph(.17, side * .2, 2.92, .7, gold, { s: [1, 1, .3], rz: -side * .5 });
    }
    g.rbox(.09, .5, .1, 0, 2.82, .72, ink, { r: .045 });
  }],
], ['#ffeaf6', '#f5b2d6']), az: .42, pol: 1.08,
  completeView: { az: .3, pol: 1.08 },
  dragViewByPart: { 'Butterfly sign': { yaw: .2, pitch: 1.12, pan: .3 } } };

// ---------- Miniature Greenhouse ----------
// An open pastel frame and rafter roof (no glass, so the plants stay in view) over a planter bed. The bed
// and plants go in first, then the flowers, frame and door, and the roof last. GREENHOUSE gives the hinge
// and the plant positions for the growing, blooming and door animation in alive-expansion.js.
export const GREENHOUSE = { hinge: [-.42, 0, .78], bed: .62, plants: [-.62, 0, .62], bloom: 1.42, z: -.36 };
const greenhouse = { ...model('greenhouse', 'Miniature Greenhouse', [
  ['Base', g => g.rbox(2.6, .2, 1.8, 0, 0, 0, wood, { r: .08 })],
  ['Planter bed', g => {
    g.rbox(2.1, .42, .62, 0, .2, GREENHOUSE.z, 0xff8a5c, { r: .08 });
    g.rbox(1.96, .06, .5, 0, .58, GREENHOUSE.z, 0x8a5a3c, { r: .03 });
  }],
  ['Plants', g => {
    for (const x of GREENHOUSE.plants) {
      g.tube([[x, GREENHOUSE.bed, GREENHOUSE.z], [x + .04, 1.0, GREENHOUSE.z], [x, GREENHOUSE.bloom - .08, GREENHOUSE.z]], .055, 0x46b864, { caps: false });
      g.sph(.2, x + .17, .92, GREENHOUSE.z, 0x6fd36b, { s: [1.3, .45, .8], rz: .5 });
      g.sph(.2, x - .17, 1.12, GREENHOUSE.z, 0x58c95f, { s: [1.3, .45, .8], rz: -.5 });
    }
  }],
  null,
  ['Flowers', g => {
    GREENHOUSE.plants.forEach((x, i) => {
      const col = [0xff6fa8, gold, 0xa46bff][i];
      for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; g.sph(.12, x + Math.cos(a) * .15, GREENHOUSE.bloom + Math.sin(a) * .15, GREENHOUSE.z, col, { s: [1, 1, .55] }); }
      g.sph(.09, x, GREENHOUSE.bloom, GREENHOUSE.z + .05, cream);
    });
  }],
  ['Frame', g => {
    const F = 0x8fe0c6, K = 0xffb8cf;
    for (const x of [-1.2, 1.2]) for (const z of [-.8, .8]) g.rbox(.14, 1.42, .14, x, .2, z, F, { r: .05 });
    for (const z of [-.8, .8]) g.rbox(2.54, .14, .14, 0, 1.56, z, F, { r: .05 });
    for (const x of [-1.2, 1.2]) g.rbox(.14, .14, 1.74, x, 1.56, 0, F, { r: .05 });
    for (const x of [-.42, .42]) g.rbox(.12, 1.36, .12, x, .2, .8, F, { r: .045 });
    g.rbox(2.3, .46, .08, 0, .2, -.78, K, { r: .04 });
    for (const x of [-1.18, 1.18]) g.rbox(.08, .46, 1.5, x, .2, 0, K, { r: .04 });
    for (const x of [-.81, .81]) g.rbox(.7, .46, .08, x, .2, .78, K, { r: .04 });
  }],
  ['Door', g => {
    g.rbox(.8, 1.3, .08, 0, .22, .8, 0xffd2e2, { r: .05 });
    g.rbox(.52, .52, .04, 0, .86, .85, 0xe9fbff, { r: .04 });
    g.sph(.06, .28, .76, .87, gold);
  }],
  null,
  ['Roof', g => {
    // open rafters (no glass), so the plants can be seen growing from above
    for (const x of [-1.2, -.6, 0, .6, 1.2]) for (const side of [-1, 1]) g.beam([x, 1.68, side * .86], [x, 2.36, 0], .11, 0xe9fbff);
    for (const side of [-1, 1]) g.beam([-1.26, 2.02, side * .43], [1.26, 2.02, side * .43], .09, 0x8fe0c6);
    g.rbox(2.78, .16, .16, 0, 2.3, 0, 0xffb8cf, { r: .06 });
  }],
], ['#e8fbe9', '#9fdfb2']), az: .5, pol: 1.05,
  // from a little higher, looking in through the rafters at the plants
  completeView: { az: .32, pol: .9 },
  // the plants and flowers sit low behind the planter's lip: look down on the bed while one is held
  dragViewByPart: { Plants: { pitch: .85 }, Flowers: { pitch: .9 } } };

const garden = [
  sprinkler,
  butterflyHouse,
  greenhouse,
  model('wheelbarrow','Wheelbarrow',[box('Tray',green,1.22,.37,1.61,0,.56),['Wheel',g=>g.wheel(.32,.26,0,.32,.78,ink,gold,{})],pair('Frame',beam('Stand',metal,[-.37,0,-.46],[-.38,.59,.58]),beam('Stand',metal,[.37,0,-.46],[.38,.59,.58])),pair('Handles',beam('Handle',wood,[-.42,.53,.63],[-.44,.71,-1.38],.075),beam('Handle',wood,[.42,.53,.63],[.44,.71,-1.38],.075))]),
  model('gardenswing','Garden Swing',[
    ...[-1,1].map(x=>pair('Frame',beam('Stand',wood,[x,0,-.58],[x,2.33,0]),beam('Stand',wood,[x,0,.67],[x,2.33,0]))),
    beam('Beam',green,[-1.1,2.33,0],[1.1,2.33,0],.13),null,
    pair('Ropes',beam('Rope',cream,[-.43,.64,0],[-.43,2.33,0],.047),beam('Rope',cream,[.43,.64,0],[.43,2.33,0],.047)),box('Seat',red,1.04,.17,.57,0,.57)]),
  model('lawnmower','Lawn Mower',[box('Deck',green,1.42,.32,1.67,0,.2),
    pair('Wheels', wheels(.83, .61, .24, 'x'),
      ...[-.61, .61].map(z => beam('Axle', metal, [-.83,.24,z], [.83,.24,z], .045))),
    cyl('Motor',red,.37,.43,0,.51,.02),pair('Handle',beam('Stand',metal,[-.5,.36,-.69],[-.48,1.34,-1.28]),beam('Stand',metal,[.5,.36,-.69],[.48,1.34,-1.28]),beam('Handle',ink,[-.48,1.34,-1.28],[.48,1.34,-1.28],.1))]),
  model('fountain','Water Fountain',[cyl('Base',blue,1.18,.21),ring('Basin',metal,1.05,.14,0,.29,0,flat),cyl('Water',glass,.99,.09,0,.23),cyl('Stand',cream,.23,.94,0,.32),cyl('Bowl',blue,.56,.16,0,1.22),cyl('Nozzle',metal,.16,.26,0,1.36)]),
];
const town = [
  { ...model('streetlamp','Street Lamp',[cyl('Base',ink,.42,.21),cyl('Pole',ink,.105,2.52,0,.18),['Arm',g=>g.tube([[0,2.63,0],[0,2.94,0],[.52,3.05,0],[.72,2.9,0]],.087,ink)],cyl('Shade',ink,.44,.17,.73,2.73),sphere('Bulb',gold,.28,.73,2.72,0,[1,.53,1])]),
    dragViewByPart: { Bulb: { yaw: .95, pitch: 1.62 } } },
  { ...model('postbox','Postbox',[cyl('Base',ink,.56,.19),cyl('Body',red,.46,1.41,0,.18),['Cap',g=>g.dome(.48,0,1.58,0,red,{s:[1,.56,1]})],box('Slot',ink,.58,.12,.09,0,1.24,.43,.04),box('Door',cream,.47,.45,.09,0,.53,.43,.075)]),
    // finish facing the slot, so the letters can be seen going in
    completeView: { az: .28, pol: 1.02 } },
  model('trafficlight','Traffic Light',[cyl('Base',ink,.42,.19),cyl('Pole',metal,.1,1.5,0,.19),box('Body',ink,.65,1.42,.41,0,1.64),null,...[red,gold,green].map((c,i)=>sphere('Light',c,.177,0,2.78-i*.43,.23,[1,1,.52]))]),
  model('foodcart','Food Cart',[box('Body',red,1.66,.82,1.14,0,.35),wheels(.78,.43,.28),box('Counter',cream,1.79,.16,1.28,0,1.16),null,pair('Frame',...[-.69,.69].flatMap(x=>[-.46,.46].map(z=>beam('Stand',metal,[x,1.3,z],[x,2.09,z],.055)))),awning(1.92,2.1,0),box('Sign',gold,.79,.32,.1,0,2.28,.59)]),
  { ...model('taxi','Taxi',[box('Chassis',gold,1.63,.48,2.92,0,.31),pair('Wheels', wheels(.95, .93, .35, 'x'),
    ...[-.93, .93].map(z => beam('Axle', metal, [-.95,.35,z], [.95,.35,z], .06))),box('Cabin',gold,1.46,.69,1.34,0,.78,-.16),windscreen(1.29,.92,.53),null,box('Window',glass,1.23,.38,.13,0,.98,-.85),box('Sign',cream,.57,.24,.29,0,1.46,-.14),pair('Headlights',...[-.53,.53].map(x=>sphere('Light',cream,.16,x,.61,1.45,[1,1,.38])))]),
    dragViewByPart: { Window: { yaw: 2.82, pitch: 1.05 } } },
];
const park = [
  model('popcornmachine','Popcorn Machine',[
    ['Base', g => {
      g.rbox(1.72, .49, 1.17, 0, 0, 0, red, { r: .14 });
      g.rbox(1.37, .31, .05, 0, .08, .58, cream, { r: .025 });
      for (const x of [-.44, 0, .44]) g.rbox(.19, .28, .055, x, .095, .6, red, { r: .026 });
    }],
    ['Frame', g => {
      for (const x of [-.72, .72]) for (const z of [-.48, .48]) {
        g.rbox(.14, 1.23, .14, x, .48, z, red, { r: .045 });
      }
    }],
    box('Back panel', glass, 1.34, 1.15, .09, 0, .5, -.49, .04),
    null,
    pair('Kettle', cyl('Pot', metal, .38, .27, 0, .9, -.05, { b: .09 }),
      beam('Bracket', metal, [0,1.09,-.33], [0,1.71,-.33], .047)),
    ['Canopy', g => {
      g.rbox(1.79, .34, 1.23, 0, 1.68, 0, red, { r: .15 });
      g.rbox(1.8, .1, 1.25, 0, 1.69, 0, cream, { r: .04 });
    }],
    box('Switch', gold, .19, .17, .07, .62, .08, .61, .04),
  ], ['#fff2d8', '#ffb6a1']),
  model('tent','Camping Tent',[box('Base',ink,2.32,.13,2.06),pair('Frame',beam('Stand',wood,[-1.05,.15,0],[0,1.64,0]),beam('Stand',wood,[1.05,.15,0],[0,1.64,0])),['Canopy',g=>g.prism([[-1.13,0],[0,1.55],[1.13,0]],2.05,0,.13,0,blue,{bevel:.05})],['Door',g=>g.prism([[-.64,0],[0,.98],[.64,0]],.07,0,.15,1.05,cream,{bevel:.037})],['Flag',g=>{g.beam([0,1.47,0],[0,2.13,0],.041,metal);g.prism([[0,0],[.43,.12],[0,.24]],.03,0,1.87,0,red);}]]),
  model('picnictable','Picnic Table',[pair('Frame',...[-.75,.75].flatMap(z=>[beam('Leg',wood,[-.82,0,z],[.45,1.02,z]),beam('Leg',wood,[.82,0,z],[-.45,1.02,z])])),box('Tabletop',wood,1.37,.18,2.03,0,1.04),box('Seat',green,.42,.15,2.11,-.93,.53),box('Seat',green,.42,.15,2.11,.93,.53),box('Beam',wood,2.23,.16,.17,0,.46,0)]),
  model('bumpercar','Bumper Car',[box('Body',red,1.65,.61,1.93,0,.22,0,.28),box('Bumper',ink,1.8,.24,2.13,0,.16,0,.28),box('Seat',cream,.8,.47,.43,0,.63,-.43),ring('Steering wheel',ink,.29,.075,0,1.04,.34,{rx:.52}),pair('Pole',beam('Pole',metal,[.61,.54,-.8],[.61,1.91,-.8],.055),sphere('Light',gold,.14,.61,1.91,-.8))]),
  model('minitrain','Miniature Train',[box('Chassis',red,2.63,.27,1.17,0,.37),wheels(.83,.51,.31),cyl('Boiler',green,.49,1.54,-.99,.91,0,horizontal),box('Cabin',blue,.82,1.1,1.07,.71,.59),null,box('Roof',cream,.98,.17,1.19,.71,1.66),cyl('Chimney',ink,.19,.5,-.67,1.32),sphere('Headlight',gold,.19,-1.0,1.05,.35)]),
  model('ferriswheel','Ferris Wheel',[box('Base',blue,2.76,.23,1.47),pair('Frame',beam('Stand',cream,[-.98,.18,0],[0,2.02,0],.12),beam('Stand',cream,[.98,.18,0],[0,2.02,0],.12)),cyl('Axle',ink,.16,.61,0,2.02,-.13,flat),null,
    ['Wheel',g=>{g.ring(1.36,.084,0,2.02,.3,red);for(let i=0;i<6;i++){const a=i*PI/3;g.beam([0,2.02,.3],[1.37*Math.cos(a),2.02+1.37*Math.sin(a),.3],.051,metal);}}],
    ...[0,1,2,3,4,5].map((i)=>{const a=i*PI/3;return box('Gondola',[blue,gold,green,pink,violet,red][i],.38,.26,.39,1.37*Math.cos(a),1.85+1.37*Math.sin(a),.38,.08);})]),
];
const seaside = [
  model('beachumbrella','Beach Umbrella',[cyl('Base',cream,.48,.16),cyl('Pole',metal,.062,1.87,0,.15),['Canopy',g=>g.dome(1.12,0,1.88,0,red,{s:[1,.43,1],stripe:{cols:[red,cream],n:4}})],sphere('Cap',gold,.105,0,2.37,0)]),
  model('beachchair','Beach Chair',[pair('Frame',...[-.43,.43].flatMap(x=>[beam('Leg',wood,[x,0,.65],[x,1.34,-.65],.077),beam('Leg',wood,[x,0,-.52],[x,.42,.52],.077)])),box('Seat',blue,1.02,.13,1.04,0,.38,.14),['Backrest',g=>g.rbox(.99,1.13,.13,0,.39,-.31,red,{r:.06,rx:-.43,stripe:{cols:[cream,red],n:3,axis:'x'}})],pair('Armrests',box('Armrest',wood,.15,.15,.87,-.53,.69),box('Armrest',wood,.15,.15,.87,.53,.69))]),
  model('surfboard','Surfboard',[['Deck',g=>g.sph(1,0,.24,0,blue,{s:[.55,.19,1.49]})],['Stripe',g=>g.sph(1,0,.285,0,cream,{s:[.12,.16,1.37]})],['Fin',g=>g.prism([[0,0],[.45,0],[.13,.36]],.11,0,.14,-.84,ink,{ry:PI/2})],box('Pad',ink,.54,.1,.4,0,.38,-.58)]),
  model('jetski','Jet Ski',[box('Hull',blue,1.37,.42,2.47,0,.12,0,.24),box('Deck',cream,1.17,.26,2.05,0,.5,0,.18),box('Seat',ink,.59,.32,.99,0,.71,-.33),box('Panel',red,.66,.54,.54,0,.58,.59),beam('Handlebar',ink,[-.5,1.19,.63],[.5,1.19,.63],.083)]),
  model('fishingboat','Fishing Boat',[box('Hull',blue,1.57,.55,2.84,0,0,0,.3),box('Deck',wood,1.41,.18,2.38,0,.47),box('Cabin',cream,1.06,.89,1.02,0,.63,-.32),windscreen(.82,1.01,.24),box('Roof',red,1.18,.19,1.13,0,1.51,-.32),null,beam('Mast',metal,[.38,.62,.38],[.38,2.02,.38],.07),ring('Life ring',red,.23,.065,.56,1.13,-.22,{ry:PI/2}),box('Crate',wood,.51,.36,.49,-.26,.63,.81)]),
];
const sky = [
  model('telescope','Telescope',[...[-1,0,1].map((x,i)=>beam('Leg',metal,[x*.65,0,i===1?-.71:.42],[0,1.2,0],.095)),cyl('Mount',ink,.24,.21,0,1.12),cyl('Tube',blue,.27,1.57,-.66,1.24,0,{rz:-1.13}),sphere('Lens',glass,.29,.75,1.87,0,[.46,1,1]),knob('Dial',.12,1.26,.25)]),
  model('kite','Kite',[beam('Spine',wood,[0,.22,0],[0,2.23,0],.06),beam('Beam',wood,[-.79,1.49,0],[.79,1.49,0],.059),['Sail',g=>g.prism([[0,0],[.92,1.13],[0,1.91],[-.92,1.13]],.08,0,.31,.06,red,{bevel:.035})],['Tail',g=>g.tube([[0,.38,0],[-.21,.15,0],[-.42,.28,0],[-.67,.1,0]],.049,blue)]]),
  model('drone','Drone',[box('Body',blue,1.07,.4,.81,0,.43),pair('Frame',beam('Arm',ink,[-1, .54,-.78],[1,.54,.78],.083),beam('Arm',ink,[-1,.54,.78],[1,.54,-.78],.083)),box('Camera',ink,.37,.31,.35,0,.22,.4),null,...[-1,1].flatMap(x=>[-.78,.78].map(z=>pair('Propeller',cyl('Motor',metal,.17,.25,x,.48,z),box('Blade',cream,.75,.078,.12,x,.72,z,.035))))]),
  model('airplane','Passenger Airplane',[['Body',g=>g.sph(1,0,.7,0,cream,{s:[.51,.62,1.92]})],pair('Wings',beam('Wing',blue,[-1.68,.64,-.33],[1.68,.64,-.33],.22),box('Wing',blue,3.52,.18,.74,0,.56,-.12)),box('Tail',blue,.16,.84,.59,0,1.01,-1.47),null,pair('Engines',...[-1,1].map(x=>cyl('Engine',metal,.24,.57,x,.34,-.27,flat))),box('Windshield',glass,.73,.28,.17,0,1.0,1.43),['Windows',g=>{for(const side of [-1,1])for(let i=0;i<5;i++)g.sph(.105,side*.44,.94,-.85+i*.31,blue,{s:[.4,1,1]});}],['Wheels', g => {
      for (const x of [-.43, .43]) {
        g.wheel(.19, .17, x, .19, -.39, ink, cream);
        g.beam([x,.19,-.39],[x * .73,.53,-.39],.043,metal);
      }
      g.wheel(.16, .14, 0, .16, .91, ink, cream);
      g.beam([0,.16,.91],[0,.36,.91],.042,metal);
    }]]),
  model('satellite','Satellite',[box('Body',metal,1.03,.89,.87,0,.34),cyl('Dish',cream,.55,.17,0,1.22,0,{top:.44}),beam('Antenna',metal,[0,1.27,0],[0,1.77,0],.059),null,...[-1,1].map(x=>['Solar panel',g=>{g.rbox(1.1,.13,.85,x*1.08,.69,0,blue,{r:.06,stripe:{cols:[blue,0x4163ad],n:4,axis:'x'}});g.beam([x*.43,.74,0],[x*1.05,.74,0],.067,metal);}]),pair('Stand',beam('Leg',metal,[-.36,0,0],[0,.38,0]),beam('Leg',metal,[.36,0,0],[0,.38,0]))]),
];
export const expansionObjects = [musicBox, chair, bookshelf, sofa, tvStand, ...garage, ...studio, ...retro, ...kitchen, ...garden, ...town, ...park, ...seaside, ...sky];
