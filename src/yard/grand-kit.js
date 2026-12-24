import {front,floorY} from './layout.js';
import {clamp} from '../navigation.js';

// Where everything about the car of the grandparents is, and how a film cuts its time. Numbers
// only, for grand.js and for every act of it.
export const auto=front.megane,floor=floorY;
export const heroes=['girl','dog','cat','red'];
const {PI,sin,cos,min,max,hypot,atan2}=Math;
export const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),toward=(a,b)=>atan2(b.x-a.x,b.z-a.z),ease=(dt,k)=>1-Math.exp(-dt*k);
export const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},go=(t,a,b)=>smooth((t-a)/(b-a)),mix=(a,b,k)=>a+(b-a)*k;
// Up and down again between two moments; and there, stay, and away.
export const bump=(t,a,b)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a)),hold=(t,a,b,e=.25,l=e)=>smooth((t-a)/e)*smooth((b-t)/l);

// All places are told from the middle of the car: `s` metres to its left (the side of the wheel),
// `f` ahead of it, towards the path. `h` is a heading of the yard: 0 looks along the row of cars
// away from the bonnet (+z), PI/2 to the path and the house, so to whoever comes.
export const spot=(s,f,h=0,out={})=>{out.x=auto.x+cos(auto.ry)*s+sin(auto.ry)*f;out.z=auto.z-sin(auto.ry)*s+cos(auto.ry)*f;out.h=h;return out};
// `d` metres in front of somebody (or behind, with a minus) and `k` to his left.
export const before=(a,d,k=0,out={})=>{out.x=a.x+sin(a.heading)*d+cos(a.heading)*k;out.z=a.z+cos(a.heading)*d-sin(a.heading)*k;return out};
// The two front seats, and where one stands beside an open door.
export const seats={
  driver:{s:.36,f:-.03,side:1,step:spot(1.34,.46,auto.ry+PI/2),door:'doorL',window:'windowL'},
  front:{s:-.36,f:-.03,side:-1,step:spot(-1.34,.46,auto.ry-PI/2),door:'doorR',window:'windowR'}
};
for(const n in seats)Object.assign(seats[n],{at:spot(seats[n].s,seats[n].f,auto.ry)});
// Out of the car they stand at its right front corner, on their own half of the path: she on the side
// of the free place, he between her and the bonnet. In front of them is room for one who comes.
export const calm={gran:spot(-2.02,2.18,PI/2-.10),gramps:spot(-1.56,2.06,PI/2+.16)};
// From here one is asked in, and here the wish of the bubble leads: beside the bonnet, on the path.
export const post=spot(-1.2,2.75);
// Rough places on a body as long as nobody has measured the model: to the left, up, ahead. In a test
// without pictures there are only these.
export const rough={
  gran:{crown:[0,1.52,.03],face:[0,1.36,.13],moustache:[0,1.31,.14],cheek:[.07,1.31,.11],chest:[0,1.06,.13],belly:[0,.9,.17],back:[0,1.08,-.13],shoulder:[.17,1.18,0],side:[.19,.94,.02],hand:[.2,.7,.1],knee:[.08,.5,.12],hem:[0,.4,.2]},
  gramps:{crown:[0,1.72,.03],face:[0,1.54,.13],moustache:[0,1.49,.15],cheek:[.07,1.49,.12],chest:[0,1.2,.12],belly:[0,1.02,.13],back:[0,1.22,-.12],shoulder:[.19,1.33,0],side:[.17,1.04,.02],hand:[.22,.8,.1],knee:[.08,.56,.12],hem:[0,.8,.14],sole:[.1,.12,.42]},
  girl:{crown:[0,1.32,0],nose:[0,1.15,.13],mouth:[0,1.1,.12],cheek:[.06,1.11,.1],neck:[0,1.0,.04],chest:[0,.84,.09],shoulder:[.1,.97,0],palm:[.12,.6,.08],knee:[.05,.36,.05]},
  dog:{crown:[0,.68,.3],nose:[0,.5,.45],tongue:[0,.47,.44],brow:[0,.6,.38],cheek:[.05,.5,.36],neck:[0,.45,.26],nape:[0,.55,.14],chest:[0,.35,.26],back:[0,.5,0],belly:[0,.3,0],tail:[0,.55,-.3],paw:[.07,.03,.2]},
  cat:{crown:[0,.5,.2],nose:[0,.38,.34],tongue:[0,.36,.33],brow:[0,.45,.28],cheek:[.05,.39,.27],neck:[0,.34,.2],nape:[0,.42,.1],back:[0,.42,-.02],belly:[0,.2,0],tail:[0,.5,-.24],paw:[.05,.02,.15]}
};
rough.red=rough.cat;
