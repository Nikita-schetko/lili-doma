// Where one can hide in the yard, where somebody counts, and what one can dress up as. No three and no
// page in here, see seek.js. The number of a place goes over the network: new ones go to the end.
import {bushes,trees,props,spruce,floorY} from '../layout.js';
const {PI,sin,cos,atan2,hypot}=Math;
const bush=(id,x,z)=>{const b=bushes.find(b=>b.x===x&&b.z===z);return {id,kind:'bush',x,z,r:b.r,h:b.h,reach:1.45}};
const trunk=(id,x,z)=>{const t=trees.find(t=>t.x===x&&t.z===z);return {id,kind:'trunk',x,z,r:t.r,h:t.h,reach:1.5}};
const thing=(kind,x,z)=>props.find(p=>p.kind===kind&&p.x===x&&p.z===z);
const post=thing('lamp',12.3,7.5);
// `reach`: from the middle of the place to somebody who looks into it. `a`: where he looks who sits
// there; without it he looks at whoever is seeking. `lie`: the long side of a bench.
export const places=[
  bush('door',-9.4,-12.9),bush('garden',1.4,-8),bush('lawn',-3.7,4.3),bush('fir',-3.6,19.8),bush('south',1.3,20.6),bush('short',4.2,28.4),bush('meadow',-14.6,-31),
  trunk('maple',-3.3,-15.9),trunk('rowan',-2.5,-5.6),
  {id:'lamp',kind:'trunk',x:post.x,z:post.z,r:.09,h:post.h,reach:1.45},
  {id:'bench',kind:'bench',x:-8.7,z:8,lie:0,reach:1.4},{id:'bench2',kind:'bench',x:-1,z:-17.2,lie:PI/2,reach:1.4},
  // On the deck of the little castle, he looks out through the round hole to crawl in.
  {id:'castle',kind:'castle',x:10.54,z:-12.62,a:0,reach:1.95},
  // Beside the sand cakes, in winter beside the little snowman.
  {id:'sand',kind:'sand',x:6.92,z:-11.94,reach:1.85},
  // With his back to the planks, between the shed and the house.
  {id:'shed',kind:'wall',x:-10.82,z:11.5,a:-PI/2,reach:1.1},
  // A heap of snow or of raked leaves. It lies there only as long as the game lasts.
  {id:'heap',kind:'heap',x:9,z:20,r:.62,reach:1.3},
  {id:'table',kind:'table',x:-.4,z:-13.4,lie:PI/2,reach:1.45},
  // In the passage to the street, flat against the wall. Every giggle echoes.
  {id:'arch',kind:'wall',x:-9.62,z:36,a:-PI/2,reach:1.1},
  // At the foot of the hill, through the gap in the green hoops.
  bush2('hill',16.7,12.2),
  // Under the lowest boughs of the big spruce.
  {id:'spruce',kind:'boughs',x:spruce.x+1.03,z:spruce.z-.87,a:atan2(1.25,-1.05),reach:1.5}
];
function bush2(id,x,z){return {id,kind:'bush',x,z,r:.52,h:.95,reach:1.45}}
export const at=id=>places.findIndex(p=>p.id===id);
// The young rowan in the middle of the yard: here one counts, with the face to the trunk.
const tree=trees.find(t=>t.x===-1.4&&t.z===2.6);
export const base={x:tree.x,z:tree.z-.47,heading:0,tree};
// What one can be. The number goes over the network as well.
export const kinds={winter:['snowman','drift','fir'],summer:['bush','box','gnome']};
// How big they are: the radius on the ground, the height, where the eyes are and how far from the middle.
export const sizes={snowman:[.40,1.18,.86,.17],drift:[.50,.62,.36,.40],fir:[.42,1.25,.52,.33],bush:[.46,.92,.55,.40],box:[.36,.70,.42,.33],gnome:[.34,1.22,.66,.20]};
// Where false ones may stand: on open ground beside the ways.
export const spots=[[-.6,-4.4],[.9,.5],[-3.4,.4],[.9,11],[-3.5,9.6],[1.2,17.6],[-2.2,-11.6],[1.3,-14.8],[4.9,20.7],[11.4,21.6],[4.8,-7.7],[-8.3,-24.4],[-10.4,-28.9],[-9.3,-.9],[-9.3,16.7],[-9.4,21.1],[.9,28.2],[7.4,28.3],[11.8,.3],[3.2,-20.3]];
// Puddles, in winter ice: whoever runs through one leaves no scent behind it. They lie there as long as the game lasts.
export const pools=[{x:-5.9,z:1.4,r:.95},{x:2.5,z:6.6,r:.9},{x:-.4,z:-10.3,r:.95},{x:-5.8,z:12.8,r:.95},{x:4.7,z:-3.2,r:.9},{x:1.4,z:23.4,r:.95}];
export const pool=p=>pools.some(q=>hypot(q.x-p.x,q.z-p.z)<q.r);
// Where the things lie that Lili sniffs at, seen from where she has counted.
export const lay={girl:[-1.25,-.35],cat:[1.25,-.35],red:[.55,-1.3],dog:[-.55,-1.3]};
// The place on the ground for the body of `h` in place `p`, who hides from somebody at `from`.
const seat={x:0,z:0,heading:0};
export function sit(p,h,from,turn){
  const dx=from.x-p.x,dz=from.z-p.z,to=p.a!==undefined?p.a:atan2(dx,dz);
  seat.x=p.x;seat.z=p.z;seat.heading=to;
  if(p.kind==='trunk'){
    // Always on the far side of it, with his nose to the bark.
    const a=turn===undefined?atan2(-dx,-dz):turn,r=p.r+(h==='girl'?.22:h==='dog'?.44:.30);seat.x=p.x+sin(a)*r;seat.z=p.z+cos(a)*r;seat.heading=a+PI
  }else if(p.kind==='bench'||p.kind==='table'&&h==='girl'){
    // Lying along it, the head where the one who seeks comes from.
    const s=sin(p.lie),c=cos(p.lie),k=dx*s+dz*c<0?-1:1,back=h==='girl'?.78:h==='dog'?.06:.02;
    seat.heading=p.lie+(k<0?PI:0);seat.x=p.x-s*k*back;seat.z=p.z-c*k*back
  }
  return seat
}
export const cat=h=>h==='cat'||h==='red';
export const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export {floorY};
