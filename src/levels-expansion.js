// Additional assembly models. Each callback builds one draggable part in its final position.
const wood = 0xffbd60, cream = 0xffedca, red = 0xf86162, green = 0x52cdae;
const blue = 0x699de8, ink = 0x414a68, gold = 0xffd552, violet = 0xa487e3;
const metal = 0xc4d2ea, glass = 0x7ddbf0, pink = 0xff9ebe;
const PI = Math.PI;

function model(id, name, parts, bg = ['#e5eaff', '#b9b6f0']) {
  return { id, name, bg, az: .56, pol: 1.1, build(P) {
    for (const item of parts) {
      if (item === null) { P.step(); continue; }
      const [label, draw, kind] = item;
      if (kind) P.part(kind, draw, { name: label });
      else P.part(draw, { name: label });
    }
  } };
}

const box = (name, color, w, h, d, x = 0, y = 0, z = 0, r = .11) =>
  [name, g => g.rbox(w, h, d, x, y, z, color, { r })];
const cyl = (name, color, r, h, x = 0, y = 0, z = 0, options = {}) =>
  [name, g => g.rcyl(r, h, x, y, z, color, options)];
const legs = (x, z, height) => [-x, x].flatMap(lx => [-z, z].map(lz =>
  ['Leg', g => g.rcyl(.14, height, lx, 0, lz, wood, { top: .19, b: .06 }), 'leg']));
const table = model('table', 'Table', [...legs(1.42, .82, 1.92),
  ['Tabletop', g => {
    g.rbox(3.6, .26, 2.3, 0, 1.92, 0, green, { r: .12 });
    for (const z of [-.82,.82]) g.rbox(2.6,.3,.12,0,1.62,z,0x3bb48c,{r:.05});
    for (const x of [-1.42,1.42]) g.rbox(.12,.3,1.36,x,1.62,0,0x3bb48c,{r:.05});
  }]], ['#ffe6d3','#ffb895']);
const chair = model('chair', 'Chair', [
  ...[-.8,.8].flatMap(x => [-.74,.74].map(z => box('Leg',0xffb12e,.3,1.62,.3,x,0,z,.08))),
  box('Seat',0xff7a3d,2.05,.34,1.95,0,1.6,0,.14),
  ['Backrest',g => {
    for (const x of [-.8,.8]) g.rbox(.28,1.72,.28,x,1.92,-.74,0xffb12e,{r:.08});
    for (const x of [-.38,0,.38]) g.rbox(.2,1.42,.14,x,1.92,-.74,0xffc23f,{r:.06});
    g.rbox(2.12,.5,.32,0,3.3,-.74,0xffc23f,{r:.15});
  }]], ['#cfe6ff','#8cc2f7']);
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
const wheels = (x,z,r=.35) => ['Wheels',g=>{for(const sx of [-x,x])for(const sz of [-z,z])g.wheel(r,.23,sx,r,sz,ink,cream,{ry:PI/2});}];
const windscreen = (w,y,z) => box('Windshield',glass,w,.52,.14,0,y,z,.065);
const handle = (w,y,z) => ['Handle',g=>g.tube([[-w/2,y,z],[-w/2,y+.28,z],[w/2,y+.28,z],[w/2,y,z]],.085,ink)];
const awning = (w,y,z) => ['Canopy',g=>g.rbox(w,.19,1.43,0,y,z,red,{r:.08,stripe:{cols:[cream,red],n:3,axis:'x'}})];

const garage = [
  model('toolbox','Toolbox',[box('Body',red,2.45,.76,1.28),box('Lid',red,2.5,.22,1.31,0,.76),handle(1,.98,0),box('Latch',metal,.33,.28,.1,0,.66,.68)]),
  model('helmet','Helmet',[
    ['Shell',g=>g.dome(1.04,0,.66,0,blue,{s:[1,.82,1.05],stripe:{cols:[blue,cream,blue],n:1,axis:'x'}})],
    ring('Rim',ink,.97,.1,0,.66,0,flat),box('Visor',blue,1.43,.14,.57,0,.73,.78,.066),
    ['Strap',g=>g.tube([[-.8,.67,0],[-.48,.22,0],[.48,.22,0],[.8,.67,0]],.08,ink)],
  ]),
  model('airpump','Air Pump',[box('Base',ink,1.5,.19,.68),cyl('Cylinder',blue,.23,1.54,0,.16),cyl('Piston',metal,.079,.68,0,1.69),beam('Handle',ink,[-.53,2.36,0],[.53,2.36,0],.13),['Hose',g=>g.tube([[.18,.26,0],[.82,.27,0],[.88,1.1,0],[.54,1.35,0]],.075,ink)]]),
  model('toolcabinet','Tool Cabinet',[box('Body',blue,2.25,1.83,.98,0,.2),wheels(.83,.34,.16),box('Top',ink,2.33,.17,1.04,0,2.02),null,...[.39,.89,1.39].map(y=>pair('Drawer',box('Drawer',red,1.94,.44,.12,0,y,.51),box('Handle',metal,.65,.09,.11,0,y+.21,.61,.04)))]),
  model('gokart','Go-Kart',[box('Chassis',red,1.63,.23,2.62,0,.33),wheels(.88,1.01),box('Seat',ink,.72,.27,.69,0,.54,-.23),box('Backrest',ink,.72,.74,.22,0,.5,-.57),null,beam('Steering column',metal,[0,.51,.64],[0,1.11,.31]),ring('Steering wheel',ink,.35,.08,0,1.16,.28,{rx:.62}),box('Bumper',gold,1.8,.21,.19,0,.38,1.29)]),
];
const studio = [
  model('easel','Artist’s Easel',[
    beam('Leg',wood,[-.68,0,.21],[-.42,2.52,0],.1),beam('Leg',wood,[.68,0,.21],[.42,2.52,0],.1),beam('Leg',wood,[0,0,-.68],[0,2.3,0],.1),
    box('Shelf',wood,1.56,.15,.32,0,.85,.16),box('Canvas',cream,1.36,1.25,.15,0,1.02,.16),
    ['Picture',g=>{g.prism([[-.52,0],[-.08,.7],[.51,0]],.025,0,1.17,.25,green);g.sph(.14,.29,1.92,.256,gold,{s:[1,1,.22]});}],
  ]),
  model('palette','Paint Palette',[
    ['Palette',g=>g.rcyl(1.05,.17,0,0,0,wood,{s:[1.25,1,.79]})],
    ...[-2.5,-1.2,.1,1.4,2.6].map((a,i)=>sphere('Paint',[red,gold,green,blue,violet][i],.25,Math.cos(a)*.78,.22,Math.sin(a)*.52,[1,.35,1])),
    beam('Brush',ink,[-.74,.22,.25],[.67,.26,-.26],.064),
  ]),
  model('microphone','Microphone',[cyl('Base',ink,.64,.19),cyl('Stand',metal,.095,1.6,0,.17),cyl('Handle',blue,.24,.56,0,1.74),sphere('Grille',metal,.38,0,2.4,0,[1,1.19,1]),box('Switch',red,.15,.18,.05,0,1.98,.24,.03)]),
  model('keyboard','Keyboard Piano',[box('Body',ink,3.62,.37,1.2,0,.17),box('Panel',blue,3.44,.1,.43,0,.53,-.32),null,
    ...[0,1,2].map(bank=>['Keys',g=>{
      for(let i=0;i<5;i++){const x=-1.58+(bank*5+i)*.225;g.rbox(.2,.13,.66,x,.51,.24,cream,{r:.04});if(i%3!==1)g.rbox(.12,.16,.37,x+.07,.63,.1,ink,{r:.025});}
    }]),pair('Stand',beam('Leg',metal,[-1.27,0,0],[.9,.7,0],.12),beam('Leg',metal,[1.27,0,0],[-.9,.7,0],.12))]),
  model('projector','Film Projector',[box('Base',ink,2.09,.18,1.22),box('Body',blue,1.91,1.12,1.12,0,.17),cyl('Lens',ink,.32,.52,0,.79,.47,{rx:PI/2}),null,
    ...[-.58,.58].map((x,i)=>cyl('Reel',i?gold:metal,.52,.19,x,1.68,.08,{rx:PI/2})),knob('Dial',.64,.46,.55),box('Handle',ink,.68,.15,.19,0,1.33,-.28)]),
];
const retro = [
  model('retrostool','Retro Stool',[cyl('Base',metal,.68,.14),cyl('Stand',metal,.14,1.16,0,.14),ring('Footrest',metal,.47,.07,0,.61,0,flat),cyl('Seat',red,.75,.27,0,1.29,0,{b:.1})]),
  model('lavalamp','Lava Lamp',[cyl('Base',violet,.54,.45,0,0,0,{top:.38}),['Glass',g=>g.lathe([[.36,0],[.54,.48],[.32,1.56],[.22,1.81]],0,.39,0,glass)],cyl('Cap',violet,.3,.31,0,2.17,0,{top:.22}),sphere('Bubble',pink,.24,.09,1.24,.04,[.92,1.33,.9]),sphere('Bubble',gold,.16,-.13,.83,.05)]),
  model('cassette','Cassette Player',[box('Body',red,2.7,1.38,.71),box('Door',metal,1.34,.76,.13,0,.29,.39),box('Window',glass,1.01,.28,.075,0,.57,.46),knob('Dial',.94,.77,.37),box('Buttons',cream,1.34,.12,.29,0,1.37,0),handle(.95,1.48,0)]),
  model('recordplayer','Record Player',[box('Base',wood,2.54,.38,1.67),box('Top',cream,2.55,.17,1.66,0,.36),cyl('Record',ink,.66,.075,-.36,.52,0),cyl('Label',red,.24,.04,-.36,.58,0),null,pair('Tonearm',cyl('Stand',metal,.13,.25,.91,.52,-.49),beam('Arm',metal,[.91,.78,-.49],[.21,.66,.1],.058)),knob('Dial',.85,.33,.81)]),
  model('pinball','Pinball Machine',[...legs(.65,.86,.64),box('Cabinet',blue,1.68,.45,2.2,0,.64),null,box('Playfield',glass,1.5,.13,1.87,0,1.08,.06),box('Back panel',pink,1.68,.86,.31,0,1.0,-1.03),box('Screen',ink,1.3,.5,.09,0,1.16,-.83),knob('Button',.56,.82,1.12)]),
];
const kitchen = [
  model('kitchentable','Kitchen Table',[...legs(.91,.59,1.54),box('Tabletop',cream,2.74,.29,1.84,0,1.54),box('Apron',red,2.29,.24,1.37,0,1.31)]),
  model('kettle','Kettle',[cyl('Base',ink,.73,.18),['Body',g=>g.lathe([[.65,0],[.75,.29],[.64,1.23],[.49,1.46]],0,.18,0,red)],cyl('Lid',metal,.49,.14,0,1.59),['Spout',g=>g.tube([[.52,.68,0],[.88,.84,0],[1.19,1.28,0]],.18,metal)],['Handle',g=>g.tube([[-.5,.41,0],[-1.04,.57,0],[-1.01,1.28,0],[-.48,1.45,0]],.13,ink)]]),
  model('blender','Blender',[box('Body',blue,1.53,.64,1.16),knob('Dial',0,.28,.58),cyl('Jug',glass,.59,1.3,0,.64,0,{top:.68,seg:12}),pair('Blades',beam('Blade',metal,[-.4,1.72,0],[.4,1.72,0],.07),beam('Blade',metal,[0,1.72,-.37],[0,1.72,.37],.07)),cyl('Lid',ink,.68,.15,0,1.94),['Handle',g=>g.tube([[.52,.88,0],[.96,.94,0],[.95,1.57,0],[.65,1.74,0]],.088,ink)]]),
  model('mixer','Stand Mixer',[box('Base',cream,2.06,.25,1.42),box('Stand',red,.5,1.62,1.18,-.71,.23),box('Motor',red,2.04,.49,1.04,0,1.68),cyl('Bowl',metal,.69,.71,.38,.25,0,{top:.79}),beam('Whisk',metal,[.38,1.02,0],[.38,1.68,0],.1),knob('Dial',-.64,1.31,.56)]),
  model('oven','Oven',[box('Body',cream,2.42,2.07,1.5),box('Door',blue,2.01,1.35,.15,0,.18,.75),box('Window',ink,1.65,.75,.08,0,.4,.85),box('Handle',metal,1.35,.12,.16,0,1.32,.87),null,box('Panel',red,2.02,.35,.1,0,1.64,.79),pair('Dials',knob('Dial',-.61,1.8,.81),knob('Dial',.61,1.8,.81)),box('Top',metal,2.46,.14,1.54,0,2.07)]),
];
const garden = [
  model('gardenbench','Garden Bench',[...legs(.94,.36,.55),box('Seat',wood,2.62,.17,.98,0,.55),box('Backrest',green,2.62,.53,.19,0,.93,-.44),pair('Frame',beam('Stand',ink,[-.97,.42,-.4],[-.97,1.49,-.48]),beam('Stand',ink,[.97,.42,-.4],[.97,1.49,-.48]))]),
  model('wheelbarrow','Wheelbarrow',[box('Tray',green,1.22,.37,1.61,0,.56),['Wheel',g=>g.wheel(.32,.26,0,.32,.78,ink,gold,{})],pair('Frame',beam('Stand',metal,[-.37,0,-.46],[-.38,.59,.58]),beam('Stand',metal,[.37,0,-.46],[.38,.59,.58])),pair('Handles',beam('Handle',wood,[-.42,.53,.63],[-.44,.71,-1.38],.075),beam('Handle',wood,[.42,.53,.63],[.44,.71,-1.38],.075))]),
  model('gardenswing','Garden Swing',[
    ...[-1,1].map(x=>pair('Frame',beam('Stand',wood,[x,0,-.58],[x,2.33,0]),beam('Stand',wood,[x,0,.67],[x,2.33,0]))),
    beam('Beam',green,[-1.1,2.33,0],[1.1,2.33,0],.13),null,
    pair('Ropes',beam('Rope',cream,[-.43,.64,0],[-.43,2.33,0],.047),beam('Rope',cream,[.43,.64,0],[.43,2.33,0],.047)),box('Seat',red,1.04,.17,.57,0,.57)]),
  model('lawnmower','Lawn Mower',[box('Deck',green,1.42,.32,1.67,0,.2),wheels(.66,.61,.24),cyl('Motor',red,.37,.43,0,.51,.02),pair('Handle',beam('Stand',metal,[-.5,.36,-.69],[-.48,1.34,-1.28]),beam('Stand',metal,[.5,.36,-.69],[.48,1.34,-1.28]),beam('Handle',ink,[-.48,1.34,-1.28],[.48,1.34,-1.28],.1))]),
  model('fountain','Water Fountain',[cyl('Base',blue,1.18,.21),ring('Basin',metal,1.05,.14,0,.29,0,flat),cyl('Water',glass,.99,.09,0,.23),cyl('Stand',cream,.23,.94,0,.32),cyl('Bowl',blue,.56,.16,0,1.22),cyl('Nozzle',metal,.16,.26,0,1.36)]),
];
const town = [
  model('streetlamp','Street Lamp',[cyl('Base',ink,.42,.21),cyl('Pole',ink,.105,2.52,0,.18),['Arm',g=>g.tube([[0,2.63,0],[0,2.94,0],[.52,3.05,0],[.72,2.9,0]],.087,ink)],cyl('Shade',ink,.44,.17,.73,2.73),sphere('Bulb',gold,.28,.73,2.72,0,[1,.53,1])]),
  model('postbox','Postbox',[cyl('Base',ink,.56,.19),cyl('Body',red,.46,1.41,0,.18),['Cap',g=>g.dome(.48,0,1.58,0,red,{s:[1,.56,1]})],box('Slot',ink,.58,.12,.09,0,1.24,.43,.04),box('Door',cream,.47,.45,.09,0,.53,.43,.075)]),
  model('trafficlight','Traffic Light',[cyl('Base',ink,.42,.19),cyl('Pole',metal,.1,1.5,0,.19),box('Body',ink,.65,1.42,.41,0,1.64),null,...[red,gold,green].map((c,i)=>sphere('Light',c,.177,0,2.78-i*.43,.23,[1,1,.52]))]),
  model('foodcart','Food Cart',[box('Body',red,1.66,.82,1.14,0,.35),wheels(.78,.43,.28),box('Counter',cream,1.79,.16,1.28,0,1.16),null,pair('Frame',...[-.69,.69].flatMap(x=>[-.46,.46].map(z=>beam('Stand',metal,[x,1.3,z],[x,2.09,z],.055)))),awning(1.92,2.1,0),box('Sign',gold,.79,.32,.1,0,2.28,.59)]),
  model('taxi','Taxi',[box('Chassis',gold,1.63,.48,2.92,0,.31),wheels(.82,.93),box('Cabin',gold,1.46,.69,1.34,0,.78,-.16),windscreen(1.29,.92,.53),null,box('Window',glass,1.23,.38,.13,0,.98,-.85),box('Sign',cream,.57,.24,.29,0,1.46,-.14),pair('Headlights',...[-.53,.53].map(x=>sphere('Light',cream,.16,x,.61,1.45,[1,1,.38])))]),
];
const park = [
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
  model('airplane','Passenger Airplane',[['Body',g=>g.sph(1,0,.7,0,cream,{s:[.51,.62,1.92]})],pair('Wings',beam('Wing',blue,[-1.68,.64,-.33],[1.68,.64,-.33],.22),box('Wing',blue,3.52,.18,.74,0,.56,-.12)),box('Tail',blue,.16,.84,.59,0,1.01,-1.47),null,pair('Engines',...[-1,1].map(x=>cyl('Engine',metal,.24,.57,x,.34,-.27,flat))),box('Windshield',glass,.73,.28,.17,0,1.0,1.43),['Windows',g=>{for(const side of [-1,1])for(let i=0;i<5;i++)g.sph(.105,side*.44,.94,-.85+i*.31,blue,{s:[.4,1,1]});}],wheels(.38,.62,.19)]),
  model('satellite','Satellite',[box('Body',metal,1.03,.89,.87,0,.34),cyl('Dish',cream,.55,.17,0,1.22,0,{top:.44}),beam('Antenna',metal,[0,1.27,0],[0,1.77,0],.059),null,...[-1,1].map(x=>['Solar panel',g=>{g.rbox(1.1,.13,.85,x*1.08,.69,0,blue,{r:.06,stripe:{cols:[blue,0x4163ad],n:4,axis:'x'}});g.beam([x*.43,.74,0],[x*1.05,.74,0],.067,metal);}]),pair('Stand',beam('Leg',metal,[-.36,0,0],[0,.38,0]),beam('Leg',metal,[.36,0,0],[0,.38,0]))]),
];
export const expansionObjects = [table, chair, bookshelf, sofa, tvStand, ...garage, ...studio, ...retro, ...kitchen, ...garden, ...town, ...park, ...seaside, ...sky];
