// Completion poses for the additional objects, using the existing animation rig and effects.
const { sin, PI } = Math;
const pulse = (t, period = 3) => Math.sin(Math.PI * Math.min(1, (t % period) * 1.1)) ** 2;
const lift = (A, amount = .07) => t => A.pose(A.whole, { offset: [0, amount * pulse(t), 0] });
const spin = (part, axis, rate = 2) => A => t => A.poseAll(A.parts(part), { axis, angle: t * rate });
const hinge = (part, pivot, axis, angle) => A => t =>
  A.poseAll(A.parts(part), { pivot, axis, angle: angle * pulse(t, 3.8) });
const puff = (position, kind = 'puff', interval = .45) => A => {
  const emit = A.every(interval);
  return t => {
    if (emit(t)) A.emit(kind, position, { size: .09, life: .55, v: [.15,.64,0] });
  };
};
const glow = (position, color) => A => {
  const light = A.glow(position, color, .76);
  return t => light.set(.25 + .55 * pulse(t, 3.6));
};

export const expansionAnimations = {
  table: lift, chair: lift, bookshelf: lift, tvstand: lift,
  sofa: A => t => A.parts('Cushion').forEach((m,i) => A.pose(m,{offset:[0,.14*pulse(t+i*.12),0]})),
  toolbox: A => t => A.poseAll(A.parts('Lid','Handle','Latch'), {
    pivot: [0,.76,-.66], axis: [1,0,0], angle: -1.15 * pulse(t, 3.8),
  }),
  helmet: lift,
  airpump: A => t => A.poseAll(A.parts('Piston','Handle'), { offset: [0,-.37*pulse(t),0] }),
  toolcabinet: A => t => A.parts('Drawer').forEach((m,i) => A.pose(m,{offset:[0,0,.25*pulse(t+i*.17)]})),
  gokart: A => t => A.pose(A.whole,{offset:[0,0,.26*sin(t*2)]}),
  easel: lift,
  palette: hinge('Brush',[0,.23,0],[0,1,0],.28),
  speaker: A => {
    const notes = puff([0,2.55,.35], 'note', .8)(A);
    return t => {
      A.pose(A.part('Woofer'), { offset: [0, 0, .065 * Math.sin(t * 18) ** 2] });
      notes(t);
    };
  },
  keyboard: A => t => A.parts('Keys').forEach((m,i)=>A.pose(m,{offset:[0,-.055*pulse(t+i*.2),0]})),
  projector: A => {
    const lamp=A.glow([0,.78,.79],0xfff0b3,1.22);
    const reels=spin('Reel',[0,0,1],2.3)(A);
    return t => { reels(t); lamp.set(.5+.25*pulse(t)); };
  },
  retrostool: A => t => A.pose(A.part('Seat'),{axis:[0,1,0],angle:t*.65}),
  retrocomputer: A => {
    // Keep the boot display on the screen face so it stays visible as the model turns.
    const display = A.panel([0,1.04,.249], 1.30, .67, 0x124936);
    const lines = [
      A.panel([-.11,1.20,.251], .71, .058, 0x8affad),
      A.panel([-.23,1.06,.251], .47, .048, 0x5df28f),
      A.panel([-.32,.93,.251], .29, .048, 0x5df28f),
    ];
    const cursor = A.panel([-.41,.81,.251], .12, .038, 0xb7ffd0);
    return t => {
      display.material.opacity = Math.min(1, t * 5);
      lines.forEach((line, i) => { line.material.opacity = Math.max(0, Math.min(1, (t - .18 - .12 * i) * 9)); });
      cursor.material.opacity = t > .5 && sin(t * 6) > 0 ? 1 : 0;
    };
  },
  cassette: spin('Dial',[0,0,1]),
  recordplayer: spin('Record',[0,1,0],3),
  pinball: glow([0,1.53,-.73],0xffe66d),
  kitchentable: lift,
  kettle: puff([1.16,1.28,.03]),
  blender: spin('Blades',[0,1,0],8),
  mixer: spin('Whisk',[0,1,0],6),
  oven: glow([0,.85,.92],0xff9236),
  gardenbench: lift,
  wheelbarrow: hinge('Wheel',[0,.32,.78],[1,0,0],1.4),
  gardenswing: hinge('Seat',[0,2.33,0],[1,0,0],.46),
  lawnmower: A => t => A.pose(A.whole,{offset:[0,.045*pulse(t),.19*sin(t*2.6)]}),
  fountain: A => {
    const emit=A.every(.12);
    return t => {
      if (!emit(t)) return;
      const angle=t*4.1;
      A.emit('drop',[0,1.63,0],{size:.075,life:.59,floor:.24,v:[Math.cos(angle)*1.55,2.04,Math.sin(angle)*1.55]});
    };
  },
  streetlamp: glow([.73,2.7,.05],0xffe08a),
  postbox: hinge('Door',[-.24,.53,.43],[0,1,0],.42),
  trafficlight: A => {
    const lamps=[0xff5656,0xffd445,0x62f0a0].map((c,i)=>A.glow([0,2.78-i*.43,.31],c,.43));
    return t=>lamps.forEach((light,i)=>light.set(Math.floor(t/.86)%3===i?.84:.05));
  },
  foodcart: lift,
  taxi: A => t => A.pose(A.whole,{offset:[0,0,.25*sin(t*1.8)]}),
  tent: hinge('Door',[-.64,.15,1.05],[0,1,0],.28),
  picnictable: lift,
  popcornmachine: A => {
    const pop = A.every(.34, .22);
    return t => {
      if (pop(t)) {
        const side = sin(t * 17);
        A.emit('ball', [.17 * side,1.2,.16], {
          color: 0xffe8a1, size: .135, life: .48, v: [.52 * side,1.58,.46], floor: .49,
        });
      }
    };
  },
  bumpercar: A => t => A.pose(A.whole,{axis:[0,1,0],angle:.15*sin(t*2),offset:[.18*sin(t*1.8),0,0]}),
  minitrain: A => {
    const steam=puff([-.67,1.84,0])(A);
    return t=>{A.pose(A.whole,{offset:[.16*sin(t*1.75),0,0]});steam(t);};
  },
  ferriswheel: A => t => {
    const angle=t*.52;
    A.pose(A.part('Wheel'),{pivot:[0,2.02,.3],axis:[0,0,1],angle});
    A.parts('Gondola').forEach((m,i)=>{
      const a=i*PI/3, x=1.37*(Math.cos(a+angle)-Math.cos(a)),y=1.37*(Math.sin(a+angle)-Math.sin(a));
      A.pose(m,{offset:[x,y,0]});
    });
  },
  beachumbrella: A => t => A.pose(A.part('Canopy'),{axis:[0,1,0],angle:t*.52,offset:[0,.06*pulse(t),0]}),
  beachchair: lift,
  surfboard: A => t => A.pose(A.whole,{axis:[0,0,1],angle:.11*sin(t*2.2),offset:[0,.1*pulse(t),0]}),
  jetski: A => t => A.pose(A.whole,{axis:[1,0,0],angle:.09*sin(t*2),offset:[0,.09*pulse(t),.12*sin(t*2)]}),
  fishingboat: A => t => A.pose(A.whole,{axis:[0,0,1],angle:.07*sin(t*2.1)}),
  telescope: hinge('Tube',[0,1.31,0],[0,0,1],.12),
  kite: A => t => A.pose(A.whole,{axis:[0,0,1],angle:.11*sin(t*2),offset:[0,.22*pulse(t),0]}),
  drone: A => t => {
    A.poseAll(A.parts('Propeller'),{axis:[0,1,0],angle:t*16});
    A.pose(A.whole,{offset:[0,.56*pulse(t),0]});
  },
  airplane: A => t => A.pose(A.whole,{axis:[1,0,0],angle:.11*sin(t*1.4),offset:[0,.28*pulse(t),.12*sin(t)]}),
  satellite: A => t => A.parts('Solar panel').forEach((m,i)=>A.pose(m,{
    pivot:[i===0?-.49:.49,.72,0],axis:[0,0,1],angle:(i===0?-1:1)*.7*(1-Math.min(1,t/.75)),
  })),
};
