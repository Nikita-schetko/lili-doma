// The street side of the house, from OpenStreetMap (© contributors, ODbL), the
// family's photos and old panoramas. Same axes and scale as layout.js, which
// adds these places to the walkable world. The street itself is turned to
// follow the axes; the dogs, the cats and the glade are made up.
//   A real passage in the corner of the house leads here from the courtyard,
//   and so does the path round its end wall, past the water machine.
export const arch={x0:-11.9,x1:-9.3,z0:31.1,z1:39.8,h:2.75};
// The strip along the long wing, then everything in front of the short one.
export const west={x0:-31.6,x1:-20.3,z0:-17.5,z1:39.8};
export const south={x0:-31.6,x1:15.6,z0:39.8,z1:66};

export const paving=[
  {id:'west-walk',x0:-27.4,x1:-25.6,z0:-21.2,z1:47.2},
  {id:'south-walk',x0:-25.6,x1:17.6,z0:45.4,z1:47.2},
  {id:'arch',x0:arch.x0,x1:arch.x1,z0:arch.z0,z1:45.4},
  {id:'corner',x0:-27.4,x1:-22,z0:-21.2,z1:-18},
  // Trodden and paved ways over the big lawn.
  {id:'glade-walk',x0:-17.4,x1:-15.8,z0:47.2,z1:66},
  {id:'glade-cross',x0:-31.6,x1:-7.4,z0:62.4,z1:64},
  {id:'shelter-pad',x0:-28.6,x1:-21.6,z0:49.4,z1:54.2},
  // Back doors of the ground floor.
  ...[-6.2,12.6,27.4].map((z,i)=>({id:'back'+i,x0:-25.6,x1:-20.3,z0:z-.9,z1:z+.9})),
  {id:'back3',x0:3.6,x1:5.4,z0:39.8,z1:45.4},
  // Round the other end of the house: from the barrier of the yard along the end wall, and the
  // walk before the house goes on to the neighbours.
  {id:'end-stub',x0:15.6,x1:19.8,z0:23.8,z1:27},
  {id:'end-walk',x0:17.9,x1:19.8,z0:27,z1:45.4},
  {id:'south-on',x0:17.6,x1:48,z0:45.4,z1:47.2}
];
export const backDoors=[
  {x:-20.3,z:-6.2,side:'x'},{x:-20.3,z:12.6,side:'x'},{x:-20.3,z:27.4,side:'x'},{x:4.5,z:39.8,side:'z'}
];
// Concrete for the cars. Children stay on the paths: a kerb and a rail end the
// walkable ground before the lanes.
export const roads=[
  {id:'lane',x0:-36.4,x1:-27.4,z0:-20,z1:47.2},
  {id:'bend',x0:-36.4,x1:-31.6,z0:47.2,z1:69},
  {id:'lot',x0:-6,x1:19,z0:47.2,z1:61},
  {id:'drive',x0:-4.6,x1:1.4,z0:61,z1:69},
  // The far row of cars, broken by the end wall of the house beyond.
  {id:'row',x0:-41,x1:-36.4,z0:-17.5,z1:-6},{id:'row',x0:-41,x1:-36.4,z0:10.8,z1:35.5},
  {id:'street',x0:-95,x1:95,z0:69,z1:77}
];
export const sidewalks=[{x0:-95,x1:95,z0:66.6,z1:69},{x0:-95,x1:95,z0:77,z1:79.4}];
export const school={x0:-50,x1:30,z0:88,z1:104,h:13};

// Parked cars, noses to the path: the models that really stand here, see `kinds`
// in street.js. A bay is 4.2 x 1.75 m, `ry` turns the nose. A cat lies on the blue
// Golf (bonnet .98, roof 1.44), another one under the yellow Niva.
const high={passat:1.45,estate:1.5,xc90:1.62,smax:1.56,rav4:1.6,kuga:1.6,astra:1.5,van:1.85,logan:1.5,golf:1.45,niva:1.58};
const westCar=(z,type,color)=>({x:-29.5,z,ry:Math.PI/2,w:4.2,d:1.75,h:high[type],type,color});
const southCar=(x,type,color)=>({x,z:49.5,ry:Math.PI,w:1.75,d:4.2,h:high[type],type,color});
export const cars=[
  westCar(-13.6,'logan',0xeceeed),westCar(-3.2,'xc90',0x2f3239),westCar(-.6,'van',0x8a939c),
  westCar(4.6,'golf',0x3f86c4),westCar(9.8,'passat',0x565d66),westCar(17.6,'smax',0x343840),westCar(20.2,'niva',0xf0c23c),
  westCar(30.6,'kuga',0x4a4f57),westCar(33.2,'estate',0xc3c8cd),
  southCar(-4.6,'astra',0xc6cacf),southCar(.6,'passat',0x2e4a78),southCar(3.2,'rav4',0xf1f2f1),southCar(8.4,'golf',0xd0493c),southCar(13.6,'estate',0x5a7a68)
];
// The family's own Renault Kadjar stands with its trunk to the path, next to the
// free places, so that one can walk round it. See kadjar.js and kadjar-play.js.
export const kadjar={x:-29.5,z:-11,ry:-Math.PI/2,w:4.2,d:1.75,h:1.6};
// Grandma and Grandpa have come: their car, nose to the path, a free bay on both sides. See megane.js.
export const megane={x:-29.5,z:25.4,ry:Math.PI/2,w:4.2,d:1.75,h:1.47};
// Where the dustbins live: grey ribbed walls, mesh windows, a pitched roof.
export const shelter={x:-25.1,z:52.4,w:5,d:2.4,h:2.35};
export const props=[
  {kind:'bench',x:-13.6,z:53.4,w:.55,d:1.7,h:.48,ry:-Math.PI/2},
  {kind:'bench',x:-20.4,z:60.8,w:1.7,d:.55,h:.48,ry:Math.PI},
  {kind:'bench',x:-22.8,z:44.3,w:1.7,d:.55,h:.48,ry:0},
  {kind:'bench',x:8.6,z:44.3,w:1.7,d:.55,h:.48,ry:0},
  {kind:'bin',x:-13.6,z:51.9,w:.4,d:.4,h:.85},
  {kind:'bin',x:-21.2,z:44.3,w:.4,d:.4,h:.85},
  {kind:'bin',x:10.2,z:44.3,w:.4,d:.4,h:.85},
  {kind:'bin',x:-24.9,z:15.2,w:.4,d:.4,h:.85},
  {kind:'bags',x:-14.6,z:48,w:.16,d:.16,h:1.25},
  // A sign with a paw: dogs may play here.
  {kind:'dogsign',x:-18.2,z:48.1,w:.72,d:.12,h:1.5},
  {kind:'stump',x:-22.4,z:57.6,w:.7,d:.7,h:.42},
  {kind:'log',x:-10.4,z:58.6,w:2.2,d:.5,h:.4},
  {kind:'lamp',x:-24.9,z:-9.4,w:.18,d:.18,h:3.7},{kind:'lamp',x:-24.9,z:6.4,w:.18,d:.18,h:3.7},{kind:'lamp',x:-24.9,z:22.2,w:.18,d:.18,h:3.7},
  {kind:'lamp',x:-24.9,z:37.4,w:.18,d:.18,h:3.7},{kind:'lamp',x:-8.4,z:44.7,w:.18,d:.18,h:3.7},{kind:'lamp',x:12.6,z:44.7,w:.18,d:.18,h:3.7},
  {kind:'lamp',x:-15.2,z:56.8,w:.18,d:.18,h:3.7},
  // Two free places are kept for those who find it hard to walk; a path for feet.
  {kind:'sign',art:'parking',x:-25.25,z:-7.8,w:.12,d:.12,h:2.4,ry:-Math.PI/2},
  {kind:'sign',art:'walker',x:-25.3,z:43.6,w:.12,d:.12,h:2.4,ry:-Math.PI/2}
];
// Signposts with our little house: where the passage begins, next to our car, behind the end wall. They
// stand on the grass beside the path, `to` is the way the arrow points. See door-parts.js.
export const waymarks=[{x:-12.6,z:42.6,w:.14,d:.14,h:1.9,to:[.94,-.34]},{x:-25.1,z:-13.1,w:.14,d:.14,h:1.9,to:[.8,-.6]},
  // Where one comes round the end wall: home is through the yard.
  {x:20.35,z:44.6,w:.14,d:.14,h:1.9,to:[-.34,-.94]}];
// The mesh fence by the street has no gate: the road is not for a walk. A low
// rail keeps the lawn apart from the lane and from the car park.
export const rail=[
  {id:'street',x0:-31.6,x1:-7.4,z0:66,z1:66.1,h:1.1},
  {id:'low',x0:-31.6,x1:-31.5,z0:47.4,z1:66,h:.5},
  {id:'low',x0:-7.5,x1:-7.4,z0:51.9,z1:66,h:.5}
];
// Ground one can see but not walk on. These blocks are never drawn.
export const edges=[
  {x0:-32.6,x1:-22,z0:-33,z1:-21.2},{x0:-32.6,x1:-27.4,z0:-21.2,z1:-17.6},{x0:-7.4,x1:16.6,z0:51.9,z1:67},
  // Behind the end of the house: before the neighbours and beside its lawn. The hill has edges of its own, see layout.js.
  {x0:15.7,x1:36,z0:47.75,z1:67}
];
export const trees=[
  [-23,-13.4],[-23.2,1.6],[-23,19.4],[-22.8,33.6],[-18.4,43],[-4.2,42.8],[1.2,42.8],[14,42.8],
  [-29.6,57.4],[-26.4,59.8],[-12,49.8],[-10.8,54.6],[-23.5,64.9],[-13.2,65],[-28.4,65],[-9,61]
].map(([x,z],i)=>({x,z,r:.13,h:3,kind:i%4===3?'birch':i%3===1?'rowan':'maple'}));
// One old lime that was here before the houses. A cat likes it.
export const lime={x:-24.2,z:57.6,r:.34,h:6.4};
export const bushes=[
  [-21.4,-15.6],[-21.4,-1.4],[-21.4,8.2],[-21.4,17],[-21.4,31.6],[-21.4,37.6],[-16,41],[-13.6,41],[-6.6,41],[-1.6,41],[8.8,41],[12.4,41],
  [-30.6,50.4],[-30.4,61.6],[-8.4,48.6],[-8.4,65]
].map(([x,z])=>({x,z,r:.52,h:.95}));
export const flowerbeds=[{x:-19.6,z:41.9,w:1.8,d:.9},{x:6.9,z:41.9,w:1.8,d:.9}];

export const zones=[
  {id:'arch',name:'Арка',x0:-12.3,x1:-9,z0:31.1,z1:39.8},
  {id:'shelter',name:'Навес у парковки',x0:-29,x1:-21.2,z0:48.6,z1:55},
  {id:'glade',name:'Собачья полянка',x0:-31.6,x1:-7.4,z0:47.2,z1:66},
  {id:'parking',name:'Парковка',x0:-31.6,x1:-20.3,z0:-17.5,z1:44},
  {id:'front',name:'Перед домом',x0:-31.6,x1:15.6,z0:39.8,z1:66}
];
export const sniffs=[
  {id:'wheel',name:'Колесо',news:'Эта машина ездила на озеро!',x:-26.8,z:-3.2,fx:-27.5,fz:-3.2},
  {id:'corner17',name:'Угол дома',news:'Тут ходит хаски!',x:-21.2,z:40.6,fx:-20.5,fz:40},
  {id:'dustbins',name:'Навес',news:'Фу! Рыбьи головы!',x:-21.9,z:52.6,fx:-22.5,fz:52.6},
  {id:'stump',name:'Пенёк',news:'Пахнет грибами!',x:-21.5,z:57.6,fx:-22.2,fz:57.6},
  {id:'log',name:'Бревно',news:'Здесь грызли палку!',x:-10.4,z:57.7,fx:-10.4,fz:58.4}
];
export const toilets=[{x:-30.3,z:53.6},{x:-8.6,z:51.2}];

// ---- Who lives here. `route` is walked there and back, `rest` are the stops.
export const dogs=[
  // A round orange Spitz: small, loud, wants an answer.
  {id:'puf',name:'Пуфик',breed:'spitz',owner:'granny',game:'answer',route:[[-26.5,-12],[-26.5,30]],rest:[0,1],pace:.62},
  // A shy dachshund. She hides until it is quiet.
  {id:'bonya',name:'Боня',breed:'dachshund',owner:'student',game:'quiet',route:[[-21,46.3],[-1.5,46.3]],rest:[0,1],pace:.75},
  // A corgi that would rather be chased than walked.
  {id:'baton',name:'Батон',breed:'corgi',owner:'reader',game:'chase',route:[[-14.4,54.6]],rest:[0],pace:.9},
  // A big golden friend with a big stick.
  {id:'graf',name:'Граф',breed:'labrador',owner:'boy',game:'tug',route:[[-12.4,60.6],[-19.4,56.4]],rest:[0,1],pace:.85},
  // A husky who talks more than she walks.
  {id:'vjuga',name:'Вьюга',breed:'husky',owner:'runner',game:'song',route:[[-29,63.2],[-16.6,63.2],[-10,63.2]],rest:[0,2],pace:1.5},
  // An old bulldog. He lost his ball and is too proud to look for it.
  {id:'borya',name:'Боря',breed:'bulldog',owner:null,game:'lost',route:[[-20.4,59.6]],rest:[0],pace:0}
];
export const chaseSpots=[[-20.6,50.4],[-28.4,60.6],[-13,56.6],[-18.6,65],[-9.6,55.8],[-23.4,64.6]].map(([x,z])=>({x,z}));
// The lost ball rolled under a car next to the passage.
export const lostBall={x:3.2,z:47.05};
// Every cat has a first perch, a safe one for when it gets loud, and a place on
// the ground where it comes down to say hello. `lawn`: there the girl strokes it, on the lawn
// and a good step away from the cars.
export const cats=[
  {id:'ryzhik',name:'Рыжик',coat:'ginger',perch:{x:-23.4,y:2.62,z:52.1},safe:{x:-26.6,y:2.62,z:52.4},ground:{x:-21.4,z:51.2},pose:'loaf'},
  {id:'dymka',name:'Дымка',coat:'grey',perch:{x:-28.1,y:.98,z:4.6},safe:{x:-29.6,y:1.44,z:4.6},ground:{x:-26.9,z:5.9},lawn:{x:-23.8,z:6},pose:'loaf'},
  {id:'ugol',name:'Уголёк',coat:'black',perch:{x:-27.75,y:.018,z:20.2},safe:{x:-29.2,y:.018,z:20.2},ground:{x:-26.8,z:18.9},lawn:{x:-23.8,z:18.1},pose:'crouch'},
  {id:'musya',name:'Муся',coat:'calico',perch:{x:-23.55,y:2.3,z:57.6},safe:{x:-24.7,y:3.05,z:57.9},ground:{x:-23.2,z:58.5},pose:'stretch'},
  {id:'snezhok',name:'Снежок',coat:'white',perch:{x:-3.4,y:1.36,z:40.05},safe:{x:-5.4,y:1.36,z:40.05},ground:{x:-2.6,z:42},pose:'sit'}
];
// Everybody comes here for the picture when they are all friends.
export const party={x:-18.6,z:54.6};
