// What stands before our windows, from the farthest to the nearest: this is also the order in
// which a window draws it. Numbers are places of the yard, see src/yard/layout.js, front.js.
//   boxes  what is on the picture: [x0,x1,y0,y1,z0,z1], everything else is cut away
//   eye, look, f   the lens: place, direction, pixels per unit of slope. mid: shifted picture
//   the shape: quads (upright walls), ground, wall (a backdrop at this distance), plane (upright
//   at this x), card (always turned to the lens, for round things), or a net of points that
//   follows what was seen
//   also   the same card at other places
//   see    near things have more than one side: 1 only from the living room, 2 from all other
//          rooms, 3 from the nursery, 4 from the kitchen and the balcony, 5 all but these two
//   grow   no picture: the far trees that stand here, each a card with one of the pictures of
//          `leaves`, just as the yard itself draws them
import {backdrop} from '../src/yard/far.js';

// The houses across stand in src/yard/far.js, and here is how to look at them. box: [x0,x1,z0,z1],
// quads: [axis, where, from, to] of every wall one sees. behind: trees past this x or this z stand
// behind the house across. A family's far.json brings its own `view`.
const view=backdrop.view||{
  10:{box:[-65.4,-53.6,-86,-50.3],look:[-.66,-.75],quads:[['z',-50.8,-64,-55],['x',-55,-84,-50.8]]},
  12:{box:[-28,13.5,-87.5,-54.8],quads:[['z',-77.6,-27,-16.2]]},
  behind:[-71.2,9.4],
  back:{box:[-75.4,-70.2,-36.4,.7],quads:[['x',-71.3,-36.1,.5]]},side:{box:[-71.7,-42.7,-2.9,9.4],quads:[['z',.57,-71.7,-42.75]]},end:{box:[-42.9,-42.3,.3,9.4],quads:[['x',-42.75,.57,9.05]]}
};
const big=180,E=[-16,9.45,-10],L=[-16.2,9.45,-5.8],R=[-16.4,9.45,-12.8],B=[-18.3,9.6,-9.7],N=[-18.2,9.8,-14.8];
const west=[-1,0,0],south=[0,0,1],north=[0,0,-1],lawn=[-1,.1],still=/Glow|Lamplight|Cards/,near=/Glow|Lamplight|Walls|Things|Cards/;
const car=(id,z,see,eye,f=560,net=[9,8])=>({id,boxes:[[-32,-27,.03,2.6,z-1.12,z+1.12]],eye,look:[-29.5-eye[0],0,z-eye[2]],mid:[0,-.75],f,net,see});
const flat=(id,plane,[x0,x1,z0,z1],f)=>({id,plane,boxes:[[x0,x1,.1,9,z0,z1]],eye:[-16.8,9.45,-10],look:west,f,mid:[0,-.25],no:still});
const card=(id,x,z,r,top,eye,f,see)=>({id,see,boxes:[[x-r,x+r,.1,top,z-r,z+r]],eye,look:[x-eye[0],0,z-eye[2]],mid:[0,-1.1],f,card:[x,z]});
const tall=([x0,x1,z0,z1])=>[x0,x1,.05,40,z0,z1];
const upright=(axis,at,a,b,y0,y1)=>axis==='x'?[[at,y0,a],[at,y0,b],[at,y1,b],[at,y1,a]]:[[a,y0,at],[b,y0,at],[b,y1,at],[a,y1,at]];
// A house in two parts, cut at a joint of its panels: the lower storeys and those at the height
// of the lens are what one looks at, the upper ones may be softer.
const cut=17.7,house=(id,{box,quads},eye,look,f,high,top=29)=>[[0,cut,f,'low'],[cut,top,high,'high']].map(([a,b,g,name])=>({id:id+'-'+name,only:['houses'],no:still,boxes:[tall(box)],eye,look,f:g,mid:[0,a?.25:-.05],quads:quads.map(q=>upright(...q,a,b))}));

// Nothing east of x = -17 is ever seen: our own wall stands in the way.
export const pieces=[
  // Woods and far houses. The sky itself is painted by the window.
  {id:'far-west',woods:true,only:['houses'],no:still,boxes:[[-big,-80,.1,60,-big,big]],eye:E,look:west,f:100,rect:[-1.5,1.5,-.13,.2],wall:115},
  {id:'woods',ring:true},
  {id:'far-south',woods:true,only:['houses','verge','street','greenery'],no:/Glow|Lamplight|spots|Cards$/,boxes:[[-big,60,.1,60,66.4,big]],eye:[-17.6,9.45,-8],look:south,f:200,rect:[-.25,1.3,-.14,.24],wall:88},
  {id:'far-north',woods:true,only:['houses'],no:still,boxes:[[-big,30,.1,60,-big,-100]],eye:[-17.6,9.45,-12],look:north,f:100,rect:[-1.4,.1,-.14,.14],wall:105},
  {id:'ground-south',boxes:[[-big,-18,...lawn,-20,big]],no:near,eye:[-17.6,9.45,-8],look:south,f:190,rect:[.02,1.5,-1.35,-.09],ground:1},
  {id:'ground-north',boxes:[[-big,40,...lawn,-big,20]],no:near,eye:[-17.6,9.45,-12],look:north,f:200,rect:[-1.5,-.05,-1.7,-.09],ground:1},
  {id:'ground',boxes:[[-big,-20.6,...lawn,-big,big]],no:still,eye:E,look:west,f:555,mid:[0,-.4],rect:[-.86,.86,-.76,-.095],ground:1,strips:5},
  // The strip right below, with its low bushes, as one sees it from the balcony.
  {id:'ground-below',boxes:[[-36,-18.6,...lawn,-60,60],[-22.3,-20.4,.1,1.3,-60,60]],no:near,eye:[-23,9.45,-9.5],look:[0,-1,0],f:275,mid:[0,.35],rect:[-.92,1.02,-.29,.77],ground:1,strips:1},
  ...house('house-10',view[10],E,[view[10].look[0],0,view[10].look[1]],430,200),
  {id:'house-12',only:['houses'],no:still,boxes:[tall(view[12].box)],eye:[-18,9.45,-11.5],look:north,f:250,quads:view[12].quads.map(q=>upright(...q,0,29))},
  {id:'grove-far',grow:(x,z)=>x<-17&&z<66&&(x<view.behind[0]||z>view.behind[1])},
  {id:'glade',boxes:[[-41.3,-20.6,.1,9,47.4,66]],eye:[-17.6,9.45,-8],look:south,f:290,net:[10,4],no:still},
  ...house('house-3-back',view.back,E,west,780,300,27.6),
  ...house('house-3-side',view.side,[-16,9.45,-15],west,400,200,27.6),
  ...house('house-3-end',view.end,E,west,280,100,25.4),
  // Thin posts and flat roofs: planes. A net over them would bend every lamp.
  {id:'grove-64',grow:(x,z)=>x<-64&&z>-27.5},
  flat('play-back',-64,[-69,-61.4,-21.4,-3.2],820),{id:'grove-58',grow:(x,z)=>x<-57.6&&z>-27.5},
  flat('playground',-57.6,[-61.4,-53.4,-21.4,-3.2],880),{id:'grove-53',grow:(x,z)=>x<-53&&z>-27.5},
  flat('fence',-53,[-53.4,-51,-21.4,-3.2],760),flat('court-lamp',-50.1,[-50.7,-49.5,-21.4,-19.95],800),
  {id:'grove-48',grow:(x,z)=>x<-48.2&&z>-21.4},flat('arbour',-48.2,[-51,-45.8,-14.4,-3.2],900),
  {id:'grove-41',grow:(x,z)=>x<-41.2&&z>-21.4},flat('shed',-43.6,[-45.8,-41.3,-14.4,-3.2],860),
  // The hedges round the red pitch: one bush, planted again and again. [x,z,how large]
  {...card('bush',-36.4,-23.72,.9,1.3,E,1250),mid:[0,-.37],also:[[-42.6,-23.7,.86],[-39.3,-23.7,.93],[-33.1,-23.7,.86],[-29.8,-23.7,.93],[-22.9,-30.6,1],[-23.1,-27.9,1.3],[-22.8,-25,1.18],[-23.2,-23.2,1.05]]},
  {id:'grove-north',grow:(x,z)=>x<-17&&z<-18},
  {id:'row-south',boxes:[[-41.4,-36.2,.04,2.3,8.6,36.5]],eye:L,look:[-.66,0,.75],f:380,mid:[0,-.3],net:[14,3],no:still},
  {id:'row-north',boxes:[[-41.4,-36.2,.04,2.3,-17.6,-11.8]],eye:E,look:west,f:900,mid:[0,-.4],net:[16,7],no:still},
  {id:'lawn-north',boxes:[[-22,-17,.1,12,-57,-18.2]],eye:[-17.6,9.45,-12],look:north,f:200,mid:[0,-.4],net:[12,5],no:near},
  {id:'hedge',boxes:[[-36,-21.6,.1,2.4,-21.4,-17.7]],eye:E,look:[-.6,0,-.8],f:300,mid:[0,-.6],net:[8,2],no:near},
  {id:'cars-south',boxes:[[-32,-27,.03,2.6,8.4,36]],eye:L,look:[-.5,0,.86],f:350,mid:[0,-.4],net:[12,5],no:still},
  {id:'walk-south',boxes:[[-26,-20.7,.1,6,5.4,47.4]],eye:[-17.8,9.45,-8.4],look:[-.2,0,.98],f:300,mid:[0,-.4],net:[8,6],no:near},
  car('golf',4.6,0,[-16.2,9.45,-8],440),
  car('van-l',-.6,1,L,520),car('van-r',-.6,2,B,400),
  car('estate-l',-3.2,1,L,620),car('estate-r',-3.2,2,B,430),
  car('logan-l',-13.6,1,L,480),car('logan-r',-13.6,2,B,540),
  car('kadjar-l',-11,1,L,680,[10,10]),car('kadjar-n',-11,3,N,470,[11,12]),car('kadjar-r',-11,4,B,620,[12,12]),
  card('sign',-25.25,-7.8,.42,2.9,[-17,9.45,-9],400),
  card('lamp',-24.9,-9.4,.4,4.3,[-17,9.45,-9],400),
  card('tree-l',-23.2,1.6,1.7,5.2,[-17,9.45,-3],200),
  card('tree-r',-23,-13.4,1.7,5.2,[-17,9.45,-12],172,5),
  // From the balcony one looks into its crown.
  {id:'tree-down',boxes:[[-24.8,-21.3,.1,5.4,-15.2,-11.6]],eye:[-19.6,9.9,-10.8],look:[-3.4,-3,-2.6],f:250,net:[7,7],no:near,see:4}
];

// The pictures for the cards and for the woods all round: cells of the yard's own atlas, see
// greenery.js. `crop` is cut off above, `w`, `h` in pixels.
export const leaves=[{id:'round',w:124,h:130},{id:'slim',w:118,h:130},{id:'fir',w:112,h:128},{id:'shrub',crop:.36,w:120,h:77},{id:'wood',w:480,h:92}];

// Small figures of whoever may be out there, as one sees them from above. `pose(k,g,m)` sets
// picture number k; `m` is empty at first and keeps the models from picture to picture.
const settle=(n,go)=>{for(let i=0;i<n;i++)go(.05)};
const friend=(id,make,w,h,f,y,frames,pose)=>({id,w,h,f,y,frames,pose(k,g,m,q){if(!m.a){m.a=make(q);g.add(m.a.root)}pose(m.a,k)}});
const cat=(id,make)=>friend(id,make,62,80,96,.33,2,(a,k)=>settle(20,dt=>a.update(dt,0,false,0,{swat:k,crouch:0,launch:0,rise:0,tuck:0,reach:0,land:0})));
const pair=(id,season,kind,breed,strap)=>({id,season,w:120,h:90,f:54,y:.76,frames:4,from:[0,.34,1],pose(k,g,m,q){
  if(!m.a){m.a=q.makePerson(kind,season);m.d=q.makeDog(breed,season);g.add(m.a.root,m.d.root);m.a.root.position.set(-.42,0,-.1);m.d.root.position.set(.62,0,.16);m.a.root.rotation.y=m.d.root.rotation.y=Math.PI/2;settle(40,dt=>{m.a.update(dt,{speed:.8,aim:.2});m.d.update(dt,{speed:.8,wag:.7})})}
  for(let i=0;i<5;i++){m.a.update(.046,{speed:.8,aim:.2});m.d.update(.046,{speed:.8,wag:.7})}
  g.updateMatrixWorld(true);if(m.s)g.remove(m.s);g.add(m.s=q.strap(m.a.hand,m.d.neck,strap))
}});
const bird=(id,w,h,f,y,from,turns,steps)=>({id,w,h,f,y,frames:2,from,pose(k,g,m,q){
  if(!m.a){m.g=new q.T.Group();m.a=q.makePigeons(m.g,q.places,q.season);g.add(m.g);m.t=0}
  const near=id==='fly'&&!k?[{x:q.places[0].x,z:q.places[0].z}]:[];
  for(let i=0;i<steps[k];i++)m.a.update(1/30,m.t+=1/30,i<30&&near.length?[]:near);
  const [body,head,wing,shade]=m.g.children;head.count=body.count=1;wing.count=2;shade.visible=false;for(const o of m.g.children.slice(4))o.visible=false;
  const e=body.instanceMatrix.array,turn=turns[k]-Math.atan2(e[8],e[10]),s=Math.sin(turn),c=Math.cos(turn);
  m.g.rotation.y=turn;m.g.position.set(-(e[12]*c+e[14]*s),-e[13],-(e[14]*c-e[12]*s))
}});
export const cast=[
  friend('girl',q=>q.makeWalker(q.season),62,102,70,.68,3,(a,k)=>settle(k?22+k*4:22,dt=>a.update(dt,{speed:0,wave:k?1:0}))),
  friend('dog',q=>q.makeLili(true,false),74,86,92,.385,2,(a,k)=>settle(20,dt=>a.update(dt,0,false,k,false,false,0,0,{crouch:0,launch:0,rise:0,tuck:0,reach:0,land:0,swat:.8*k}))),
  cat('cat',q=>q.makeWinter(false)),cat('red',q=>q.makeGinger(false)),
  pair('pair','summer','granny','spitz',0xe2557d),pair('pair','winter','boy','labrador',0x3f6fc4),
  bird('bird',84,84,200,.187,[0,.22,1],[1.05,-.75],[8,16]),
  // Two strokes of the wings, seen from above.
  bird('fly',84,96,126,.16,[-.55,.8,.8],[1.3,1.3],[115,3])
];
