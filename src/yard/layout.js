// The courtyard of the L-shaped house, from OpenStreetMap (© contributors, ODbL).
// The map is turned 39.6° so that every wall follows an axis, then drawn at
// 60% so that a child crosses the yard in half a minute. Doors, benches and
// pets keep their real size. One unit is one metre for the characters.
//   +x — towards the hill, −x — the long wing with its entrances
//   −z — basketball court and meadow, +z — the short wing
// This file is the only source of positions. Models must fit these boxes.
// The street side of the house lives in front.js and is joined to it below.
import {number} from '../own.js';
import * as front from './front.js';
import {crest} from './terrain.js';

// The courtyard itself, and everything the two friends can reach.
export const courtyard={x0:-22,x1:15.6,z0:-32,z1:31.1};
// Its last metres on the right are the hill behind the end of the house, see terrain.js.
export const site={x0:front.south.x0,x1:34.6,z0:-32,z1:front.south.z1};
export const floorY=.018;

export const house={
  // Wings have 8 storeys, the corner 10. White stair towers rise above entrances.
  levels:10,wingLevels:8,towerLevels:9,floor:2.3,base:1.1,height:24.6,
  long:{x0:-20.3,x1:-12.3,z0:-17.5,z1:39.8},
  short:{x0:-12.3,x1:17.1,z0:31.1,z1:39.8},
  corner:{x0:-20.3,x1:-8.6,z0:25.2,z1:39.8}
};
// Entrances face the yard. `side` is the wall normal pointing at the visitor.
// Numbers run from the tip of the short wing, as painted by the doors.
export const entrances=[
  {id:6,x:-12.3,z:-10.4,side:'x'},
  {id:5,x:-12.3,z:4.9,side:'x'},
  {id:4,x:-12.3,z:21.5,side:'x'},
  {id:3,x:-12.3,z:28.6,side:'x'},
  {id:2,x:-1.7,z:31.1,side:'z'},
  {id:1,x:9.2,z:31.1,side:'z'}
];
// Lili lives behind the last door, next to the water machine.
export const homeId=6;
export const home=entrances.find(e=>e.id===homeId);

export const substation={x0:5.5,x1:11.1,z0:9,z1:16.6,h:3.1};
// On the end wall of the long wing, facing the path to the car park.
export const water={x:-16.5,z:-17.5,standX:-16.5,standZ:-18.55};
export const plate={x:-18.6,y:4.7,z:-17.5};

// Ground, in painting order. Everything not listed inside the site is lawn.
export const paving=[
  {id:'north',x0:-22,x1:15.1,z0:-21.2,z1:-18},
  {id:'drive',x0:-7.9,x1:-4.4,z0:-18,z1:27},
  {id:'south',x0:-7.9,x1:15.6,z0:23.8,z1:27},
  {id:'centre',x0:2.1,x1:4.1,z0:-18,z1:23.8},
  {id:'east',x0:12.7,x1:15.1,z0:-18,z1:23.8},
  {id:'cross',x0:-4.4,x1:12.7,z0:-10.5,z1:-8.9},
  {id:'cross2',x0:-4.4,x1:12.7,z0:5.5,z1:7.1},
  {id:'meadow-path',x0:-6.4,x1:-4.4,z0:-32,z1:-21.2},
  {id:'wall-long',x0:-12.3,x1:-10.9,z0:-17.5,z1:31.1},
  {id:'wall-short',x0:-10.9,x1:15.6,z0:29.7,z1:31.1},
  {id:'gable',x0:-20.3,x1:-12.3,z0:-18,z1:-17.5},
  ...entrances.map(e=>e.side==='x'?
    {id:'porch'+e.id,x0:-12.3,x1:-7.9,z0:e.z-1.5,z1:e.z+1.5}:
    {id:'porch'+e.id,x0:e.x-1.5,x1:e.x+1.5,z0:27,z1:31.1})
];
export const rubber=[
  {id:'sport',x0:4.1,x1:12.7,z0:-.3,z1:5.5,color:'sand'},
  {id:'play',x0:4.6,x1:12.4,z0:-17.6,z1:-10.9,color:'green'}
];
export const court={x0:-3.2,x1:14.3,z0:-31.6,z1:-22.8,gate:{x0:3.6,x1:6.2},fence:3.2};
export const meadow={x0:-21.4,x1:-6.7,z0:-31.4,z1:-21.8};

// Zones name the place in the interface and choose what Lili may do there.
export const zones=[
  {id:'end',name:'За углом дома',x0:15.66,x1:20.4,z0:23.8,z1:48},
  {id:'hill',name:'Горка',x0:15.66,x1:36,z0:0,z1:48},
  ...front.zones,
  {id:'water',name:'Автомат с водой',x0:-22,x1:-12.3,z0:-21.2,z1:-17.5},
  {id:'meadow',name:'Лужайка',x0:-22,x1:-4.4,z0:-32,z1:-21.2},
  {id:'court',name:'Баскетбол',x0:-4.4,x1:15.6,z0:-32,z1:-21.2},
  {id:'play',name:'Детская площадка',x0:4.1,x1:12.7,z0:-18,z1:-10.5},
  {id:'swings',name:'Качели',x0:4.1,x1:12.7,z0:-8.9,z1:-.3},
  {id:'sport',name:'Турники',x0:4.1,x1:12.7,z0:-.3,z1:5.5},
  {id:'booth',name:'Будка '+number('5А'),x0:4.1,x1:12.7,z0:7.1,z1:23.8},
  {id:'tree',name:'Ёлка',x0:-4.4,x1:2.1,z0:7.1,z1:23.8},
  {id:'garden',name:'Газон',x0:-4.4,x1:2.1,z0:-18,z1:5.5},
  {id:'porch',name:'У подъезда',x0:-12.3,x1:-4.4,z0:-18,z1:31.1},
  {id:'path',name:'Дорожка',x0:-31.6,x1:15.6,z0:-32,z1:66}
];
export const zoneAt=(x,z)=>zones.find(r=>x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1);

// Models. w runs along x, d along z, h is the collision height.
export const props=[
  {kind:'sandbox',x:6.4,z:-12.4,w:2.3,d:2.3,h:.26},
  // A toddlers' castle with a blue cone, and the big wooden tower with a yellow roof.
  {kind:'playhouse',x:10.9,z:-12.3,w:1.9,d:1.9,h:2.6},
  {kind:'tower',x:9.7,z:-15.7,w:4.5,d:2.2,h:3.3},
  {kind:'picket',x:12.55,z:-14.2,w:.1,d:6.4,h:.62},
  {kind:'picket',x:8.7,z:-17.8,w:7.7,d:.1,h:.62},
  // The table stops the pets. The roof on its posts covers 3.2 x 3 m.
  {kind:'gazebo',x:-.4,z:-13.4,w:1.5,d:.9,h:.75},
  {kind:'rocker',x:6,z:-16.1,w:.5,d:.95,h:.8},
  {kind:'swing',x:8.4,z:-5.9,w:3.7,d:1.5,h:2.1},
  {kind:'carousel',x:6.2,z:-2.4,w:1.7,d:1.7,h:.75},
  {kind:'seesaw',x:10.6,z:-2.4,w:2.6,d:.5,h:.62},
  {kind:'bars',x:6.4,z:2.6,w:2,d:1.1,h:1.9},
  {kind:'ladder',x:10.6,z:2.6,w:2.4,d:1.3,h:2.3},
  {kind:'bench',x:-8.7,z:-7.4,w:.55,d:1.7,h:.48,ry:Math.PI/2},
  {kind:'bench',x:-8.7,z:8,w:.55,d:1.7,h:.48,ry:Math.PI/2},
  {kind:'bench',x:-8.7,z:18.6,w:.55,d:1.7,h:.48,ry:Math.PI/2},
  {kind:'bench',x:-2.6,z:22.9,w:1.7,d:.55,h:.48,ry:Math.PI},
  {kind:'bench',x:11.9,z:-7.4,w:.55,d:1.7,h:.48,ry:-Math.PI/2},
  {kind:'bench',x:-1,z:-17.2,w:1.7,d:.55,h:.48,ry:0},
  {kind:'bin',x:-8.7,z:6.7,w:.4,d:.4,h:.85},
  {kind:'bin',x:-8.7,z:-6.1,w:.4,d:.4,h:.85},
  {kind:'bin',x:1.6,z:-17.2,w:.4,d:.4,h:.85},
  {kind:'bin',x:-7.2,z:-22,w:.4,d:.4,h:.85},
  {kind:'bin',x:-.9,z:22.9,w:.4,d:.4,h:.85},
  {kind:'shed',x:-9.4,z:10.9,w:2.2,d:3.2,h:2.5},
  {kind:'lamp',x:-3.9,z:-14.4,w:.18,d:.18,h:3.7},
  {kind:'lamp',x:-3.9,z:-1.6,w:.18,d:.18,h:3.7},
  {kind:'lamp',x:-3.9,z:12.4,w:.18,d:.18,h:3.7},
  {kind:'lamp',x:12.3,z:7.5,w:.18,d:.18,h:3.7},
  {kind:'lamp',x:12.3,z:22.8,w:.18,d:.18,h:3.7},
  {kind:'lamp',x:-10.4,z:-21.7,w:.18,d:.18,h:3.7},
  {kind:'nodogs',x:3.9,z:-10.75,w:.12,d:.12,h:1.3},
  {kind:'bags',x:-7.2,z:-23.1,w:.16,d:.16,h:1.25}
];
// ---- The hill and the way round the end of the house, built in hill.js. All of it stands on the
// slope as high as the earth is there. The bench on the top looks over the whole yard.
export const hillside=[
  {kind:'bench',x:crest.x+1.55,z:crest.z+.1,w:.55,d:1.7,h:.48,ry:-Math.PI/2},
  {kind:'flag',x:crest.x+1.5,z:crest.z-2.3,w:.2,d:.2,h:3.7},
  // The bench at the edge of the path, the sand behind it, a lamp a few steps on.
  {kind:'bench',x:20.2,z:24.7,w:.55,d:1.7,h:.48,ry:-Math.PI/2},
  {kind:'bin',x:20.2,z:23.3,w:.4,d:.4,h:.85},
  {kind:'lamp',x:20.15,z:29,w:.18,d:.18,h:3.7},
  {kind:'lamp',x:20.15,z:41.4,w:.18,d:.18,h:3.7},
  // The walk goes on to the neighbours, we do not: three posts, one can look between them.
  ...[45.75,46.3,46.85].map(z=>({kind:'bollard',x:33.9,z,w:.16,d:.16,h:.86}))
];
// Wild roses and young trees. `far` ones stand beyond the edge and only close the view.
export const wildwood={
  trees:[[22.6,43.9,'birch'],[27.4,44.2,'maple'],[31.8,42.4,'birch'],[33.4,36.4,'rowan'],[34.2,5.2,'birch'],[21.4,3.2,'rowan'],[17.3,29.4,'birch']].map(([x,z,kind])=>({x,z,r:.13,h:3,kind,free:true})),
  bushes:[[16.6,2.7],[16.9,4.7],[16.7,12.2],[16.9,18.4],[16.6,21],[34.35,9.4],[34.35,16.4],[33.2,20.6],[34.35,24.6],[32.9,29.4],[33.2,33],[24.8,43.7],[30,43.9],[33,44.4],[19.4,2.6],[24.6,2.9],[27.9,1.55],[31,2.7],[18.3,48.6],[21,48.4],[24.4,48.5],[27.2,48.4],[30.6,48.6]].map(([x,z])=>({x,z,r:.52,h:.95,neat:z>48}))
};
// Green hoops along the eastern path. Next to the lamp one of them is missing: there
// the children run up the hill. The barrier stands open.
export const opening={z0:8.2,z1:9.9},barrier={x:15.56,z0:23.72,z1:27.08};
const hoopline=[[-32,opening.z0],[opening.z1,barrier.z0],[barrier.z1,31.06]].map(([z0,z1])=>({x0:15.53,x1:15.59,z0,z1,h:.46}));
// Beyond these the hill is only to be looked at: past the saddle in the north, and its far side.
const brink=[{x0:15.7,x1:36,z0:-33,z1:1.6},{x0:34.3,x1:36,z0:0,z1:48}];
// Young trees with a pair of stakes, planted when the houses were finished.
export const trees=[
  [-3.3,-15.9],[1.3,-11.5],[-2.5,-5.6],[.5,-2.4],[-1.4,2.6],[11.6,18.6],[6.2,20.6],
  [-9.5,-3.3],[-9.5,14.9],[-20.4,-23.4],[-16.6,-30.4],[-9.2,-30.2],[11.8,-5.2],[4.8,-.9]
].map(([x,z],i)=>({x,z,r:.13,h:3,kind:i%4===3?'birch':i%3===1?'rowan':'maple'}));
// Knee-high thujas on the meadow. One of them never got enough water.
export const thujas=[[-19.6,-27.4],[-15.1,-24.8],[-11,-27.7],[-9.2,-24.6],[-17.9,-23.2]]
  .map(([x,z],i)=>({x,z,r:.2,h:.85,dry:i===4}));
export const spruce={x:-1.2,z:15.4,r:1.85,h:7.6};
// Bushes are soft: the pets can walk behind them, never through the middle.
export const bushes=[
  [-9.4,1.7],[-9.4,-12.9],[-9.4,24.6],[-3.6,19.8],[1.3,20.6],[-18.7,-29.6],[-14.6,-31],[1.4,-8],[-3.7,4.3],[-6.6,28.4],[4.2,28.4],[12.6,28.4]
].map(([x,z])=>({x,z,r:.52,h:.95}));

// Places with something to do.
// fx, fz is the thing itself; Lili stands at x, z with her nose towards it.
export const sniffs=[
  ...front.sniffs,
  {id:'lamp',name:'Фонарь',news:'Тут проходил рыжий кот!',x:-3.2,z:-1.6,fx:-3.9,fz:-1.6},
  {id:'tree',name:'Дерево',news:'Пахнет белкой!',x:-2.6,z:-15.2,fx:-3.3,fz:-15.9},
  {id:'bench',name:'Скамейка',news:'Кто-то ел печенье!',x:-7.9,z:9.4,fx:-8.7,fz:8.7},
  {id:'booth',name:'Дорожка',news:'Тут пробегал ёжик!',x:3.6,z:12.6,fx:3.1,fz:12.9},
  {id:'shed',name:'Сарайчик',news:'Там прячутся велосипеды!',x:-7.8,z:11.4,fx:-8.4,fz:11.4},
  {id:'court',name:'Ворота площадки',news:'Ого, сколько кроссовок!',x:2.9,z:-22.1,fx:3.1,fz:-22.9},
  {id:'maple',name:'Дерево на лужайке',news:'Привет от таксы!',x:-15.9,z:-29.7,fx:-16.6,fz:-30.4},
  {id:'swings',name:'Следы у качелей',news:'Тут прыгал воробей!',x:12.4,z:-4.6,fx:11.8,fz:-5.2},
  {id:'crest',name:'Верхушка горки',news:'Тут катались на картонке!',x:30.4,z:10.5,fx:31,fz:10.1},
  {id:'endwall',name:'Рисунки мелом',news:'Мелки пахнут каникулами!',x:18.2,z:33.4,fx:17.5,fz:33.4}
];
export const toilets=[...front.toilets,{x:-17.6,z:-28.5},{x:-13.4,z:-30.1},{x:-2.7,z:20.6},{x:.6,z:-7.2},{x:-2.9,z:3.4}];
export const pigeons=[{x:-6.1,z:16.4},{x:3.1,z:19.3},{x:-6.1,z:-14},{x:13.9,z:-9.7}];
// Things overhead. The camera ducks below `y` when it gets there.
export const roofs=[
  ...entrances.map(e=>e.side==='x'?
    {x0:e.x-.6,x1:e.x+1.3,z0:e.z-1.85,z1:e.z+1.85,y:2.28}:{x0:e.x-1.85,x1:e.x+1.85,z0:e.z-1.3,z1:e.z+.6,y:2.28}),
  // The lid over the wall with the number, the eaves of the booth and of the shed.
  ...entrances.map(e=>e.side==='x'?
    {x0:e.x-.4,x1:e.x+.4,z0:e.z-5.1,z1:e.z-1.6,y:2.5}:{x0:e.x-5.1,x1:e.x-1.6,z0:e.z-.4,z1:e.z+.4,y:2.5}),
  {x0:substation.x0-.55,x1:substation.x1+.55,z0:substation.z0-.55,z1:substation.z1+.55,y:2.45},
  {x0:-10.65,x1:-8.15,z0:9.15,z1:12.65,y:1.75},
  // Sandbox, gazebo, water machine.
  {x0:5.05,x1:7.75,z0:-13.75,z1:-11.05,y:1.95},
  {x0:-2.1,x1:1.3,z0:-15.1,z1:-11.7,y:2.2},
  {x0:water.x-.95,x1:water.x+.95,z0:water.z-1.15,z1:water.z,y:1.95},
  // The monkey bars and the beam of the swing.
  {x0:9.1,x1:12.1,z0:1.75,z1:3.45,y:1.72},{x0:6.5,x1:10.3,z0:-6.3,z1:-5.5,y:1.7},
  // On the street side: the passage, the shelter, the awnings of the back doors.
  {x0:front.arch.x0-.2,x1:front.arch.x1+.2,z0:front.arch.z0-.35,z1:front.arch.z1+.35,y:2.3},
  {x0:front.shelter.x-3,x1:front.shelter.x+3,z0:front.shelter.z-1.7,z1:front.shelter.z+1.7,y:1.95},
  ...front.backDoors.map(d=>d.side==='x'?{x0:d.x-1.5,x1:d.x+.4,z0:d.z-1.4,z1:d.z+1.4,y:2.1}:{x0:d.x-1.4,x1:d.x+1.4,z0:d.z-.4,z1:d.z+1.5,y:2.1})
];
export const spawn={
  // On the porch, with the house behind.
  girl:{x:-10.6,z:home.z+.35,heading:Math.PI/2},
  dog:{x:-9.6,z:home.z-.35,heading:Math.PI/2}
};

const box=(x0,x1,z0,z1,h,id)=>({x0,x1,z0,z1,h,id});
const {long,short}=house;
// What came with the hill is always last in both lists, so that everything older keeps its number.
export const eastern={
  blocks:[
    ...front.waymarks.slice(2).map(p=>box(p.x-p.w/2,p.x+p.w/2,p.z-p.d/2,p.z+p.d/2,p.h,'waymark')),
    ...hoopline.map(r=>box(r.x0,r.x1,r.z0,r.z1,r.h,'fence')),
    ...[barrier.z0,barrier.z1].map(z=>box(barrier.x-.06,barrier.x+.06,z-.06,z+.06,.9,'post')),
    ...hillside.map(p=>box(p.x-p.w/2,p.x+p.w/2,p.z-p.d/2,p.z+p.d/2,p.h,p.kind)),
    // Not higher than anybody jumps: pigeons fly out over the hill.
    ...brink.map(r=>box(r.x0,r.x1,r.z0,r.z1,2,'edge'))
  ],
  rounds:[...wildwood.trees,...wildwood.bushes]
};
export const blocks=[
  box(long.x0,long.x1,long.z0,long.z1,house.height,'house'),
  // The passage to the street cuts the corner of the house.
  box(short.x0,front.arch.x0,short.z0,short.z1,house.height,'house'),
  box(front.arch.x1,short.x1,short.z0,short.z1,house.height,'house'),
  box(substation.x0,substation.x1,substation.z0,substation.z1,substation.h,'booth'),
  // Low fence of the court, open at the gate.
  box(court.x0-.05,court.x0+.05,court.z0,court.z1,court.fence,'fence'),
  box(court.x1-.05,court.x1+.05,court.z0,court.z1,court.fence,'fence'),
  box(court.x0,court.gate.x0,court.z1-.05,court.z1+.05,court.fence,'fence'),
  box(court.gate.x1,court.x1,court.z1-.05,court.z1+.05,court.fence,'fence'),
  ...props.map(p=>box(p.x-p.w/2,p.x+p.w/2,p.z-p.d/2,p.z+p.d/2,p.h,p.kind)),
  ...front.props.map(p=>box(p.x-p.w/2,p.x+p.w/2,p.z-p.d/2,p.z+p.d/2,p.h,p.kind)),
  ...front.waymarks.slice(0,2).map(p=>box(p.x-p.w/2,p.x+p.w/2,p.z-p.d/2,p.z+p.d/2,p.h,'waymark')),
  ...front.cars.concat(front.kadjar,front.megane).map(p=>box(p.x-p.w/2,p.x+p.w/2,p.z-p.d/2,p.z+p.d/2,p.h,'car')),
  box(front.shelter.x-front.shelter.w/2,front.shelter.x+front.shelter.w/2,front.shelter.z-front.shelter.d/2,front.shelter.z+front.shelter.d/2,front.shelter.h,'shelter'),
  ...front.flowerbeds.map(p=>box(p.x-p.w/2,p.x+p.w/2,p.z-p.d/2,p.z+p.d/2,.2,'bed')),
  ...front.rail.map(r=>box(r.x0,r.x1,r.z0,r.z1,r.h,'fence')),
  ...front.edges.map(r=>box(r.x0,r.x1,r.z0,r.z1,9,'edge')),
  ...eastern.blocks
];
// The hoops stand inside the court, on the short sides.
export const hoops=[{x:court.x0+.75,z:-27.2,dir:1},{x:court.x1-.75,z:-27.2,dir:-1}];
export const rounds=[
  ...trees,...bushes,...thujas,spruce,...front.trees,...front.bushes,front.lime,...hoops.map(h=>({x:h.x,z:h.z,r:.12,h:3})),
  ...eastern.rounds
];

// Neighbours, seen over the fence. They are scenery outside the site.
export const neighbours=[
  // [x0,x1,z0,z1] of each wing. The ids are made-up numbers, number() in own.js tells what is painted.
  {id:'3',levels:10,wings:[[-79,-70.6,-29.6,7.6],[-70.6,-39.5,-.9,7.6]]},
  {id:'10',levels:11,wings:[[-76.7,-67.5,-86,-49.5],[-67.5,-38.4,-85.3,-78.5]]},
  {id:'12',levels:11,wings:[[-19.9,-11,-93,-57.3],[-11,18.4,-92,-84.4]]},
  // Kept on this side of the straightened street.
  {id:'7',levels:10,wings:[[20.6,29.8,49.4,65.2],[29.8,76,56.4,65.2]]},
  {id:'14',levels:10,wings:[[37.2,46,-99,-63.3],[46,74.3,-98.8,-91.5]]},
  {id:'olive',levels:9,wings:[[110,123,22.6,78.4]]},
  {id:'tall',levels:18,wings:[[118.4,139.2,-16.7,3.8]]}
];
export const outside={
  // Car park between two houses, and the red pitch behind it.
  parking:{x0:-37,x1:-25,z0:-20,z1:26},
  pitch:{x0:-44.5,x1:-27.1,z0:-34.1,z1:-24.1},
  // The bank of earth behind the yard, in front of the hill.
  hill:{x0:18,x1:46,z0:-46,z1:40,h:4.2}
};
// The boards behind the hoops hang lower than the lens.
roofs.push(...hoops.map(h=>({x0:h.x+Math.min(0,h.dir*1.1),x1:h.x+Math.max(0,h.dir*1.1),z0:h.z-.75,z1:h.z+.75,y:2.1})));
// Which side of the house a place is on. The passage belongs to both. The hill is a side of its own:
// the games of the yard that ask for it stay down there.
export const sideOf=(x,z)=>x>15.66&&z<=front.arch.z1?'hill':z>front.arch.z0&&z<front.arch.z1&&x>long.x1?'arch':z>front.arch.z1||x<-22&&z>-21.2||x<long.x0&&z>long.z0?'front':'yard';
export {front};
