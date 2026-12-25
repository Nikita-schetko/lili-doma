import {paving,rubber,bushes,sideOf,home} from '../layout.js';

// Where the bicycle stands and what there is to do on it: rows of soap bubbles that play a tune,
// ducks and sticks of chalk to ride round, two low ramps, puddles, a lap of stars. All of it is there only while somebody rides, so it
// is in nobody's way and costs nothing. Places and measures only: rules, pictures and tests ask the
// same numbers. Metres as in layout.js, a heading of 0 looks along +z.
const {sin,cos,abs,min,max,hypot}=Math;

// ---- The bicycle itself. Its root is the ground below the saddle, like the root of who sits on it.
export const bike={
  saddle:.50,bar:[.17,.78,.36],axle:.33,crank:{y:.21,z:.13,r:.085,half:.075},
  // Wheels: how far behind and ahead, and how big.
  rear:-.27,front:.50,wheel:.19,
  // The mudguard over the hind wheel: ducks sit on it.
  guard:.232};
// Next to the shed at the kerb of the drive, beyond the nest of the kitten.
export const stand={x:-7.42,z:14.5,h:0};

// ---- The tunes are made up for it. Each bubble is the next note, from whichever end one comes.
const line=(n,f)=>Array.from({length:n},(_,i)=>f(i));
export const rows=[
  // Round the corner of the drive: the first ones one sees from the saddle.
  {at:[[-6.05,18.6],[-6.1,20.3],[-5.95,22],[-5.3,23.6],[-4,24.7],[-2.4,25.3],[-.7,25.5],[1,25.5]],tune:[523,659,784,659,880,784,988,1047]},
  {at:line(8,i=>[10.6-1.8*i,-19.6+.2*sin(i*1.6)]),tune:[587,740,880,1175,988,880,740,1175]},
  {at:line(8,i=>[3.1+.3*sin(i*1.4),16.8-1.85*i]),tune:[392,523,494,587,523,659,784,1047]}
];
export const bubble={r:.21,y:1.02,back:8,hold:9};

// ---- Low wooden ramps for both directions: up, a short top, down. They lie along z.
export const ramps=[{x:-5.95,z:-1.5},{x:13.95,z:2.0}];
export const ramp={half:.56,long:1.25,top:.16,high:.34};
export function rampAt(x,z){
  for(const q of ramps){
    const s=abs(z-q.z);if(s>=ramp.long||abs(x-q.x)>=ramp.half)continue;
    return s<=ramp.top?ramp.high:ramp.high*(ramp.long-s)/(ramp.long-ramp.top)
  }
  return 0
}
export const slope=ramp.high/(ramp.long-ramp.top);

// ---- Five rubber ducks on the eastern path. Whoever weaves round all of them has one more passenger.
export const ducks=line(5,i=>({x:13.9,z:21.4-2.75*i}));
export const duck={r:.17,near:1.75,turns:3,most:3};

export const puddles=[{x:-5.45,z:6.2,r:.82},{x:3.1,z:-14.6,r:.7},{x:7.6,z:25.7,r:.86},{x:-.2,z:6.25,r:.66},{x:-5.4,z:-16.2,r:.74}];

// ---- Sticks of chalk on the drive, as high as a cat: left, right, left, right. Whoever touches one sends it rocking.
export const chalks=line(4,i=>({x:-6.12,z:-13.2+2.5*i}));
export const chalk={r:.105,high:.62,near:.36};

// ---- The lap of stars, in the order in which one comes past them; `up`: one has to jump for it.
export const stars=[[-6.3,16.4],[-6,21.2],[-4.6,24.4],[3.2,25.5],[5.4,25.4],[7.6,25.7],[9.9,25.4],[12.4,24.9],[14.45,21.4],[13.3,18.65],[14.5,15.9],[13.3,13.15],[14.5,10.4],[13.95,7],[13.95,.75,1],
  [13.95,-4],[13.95,-7.2],[13.95,-10.4],[13.7,-16.6],[-4.2,-19.3],[-6.95,-13.2],[-5.3,-10.7],[-6.95,-8.2],[-5.3,-5.7],[-5.95,-.25,1],[-5.45,6.2],[-5.1,9.6]].map(q=>({x:q[0],z:q[1],up:!!q[2]}));
export const star={r:.9,strict:.66,y:.98,above:2.05};
// Seconds for three paws and for two: with a sprint on the straights, and without one.
export const paws=[39,54];

// ---- The ground. On the paving she is fast, on the grass it bumps along.
const hard=paving.concat(rubber);
export const paved=(x,z)=>hard.some(r=>x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1);
// The bicycle belongs to the yard: not down to the cars, not through the passage, not up the hill.
export const inYard=(x,z)=>x>-21.4&&x<15.25&&z<30.8&&sideOf(x,z)==='yard';
export const shrubs=bushes.filter(b=>inYard(b.x,b.z));
// Nobody finds his way home blocked by it.
export const doorstep=q=>hypot(q.x-home.x-1.2,q.z-home.z)<1.9;

// ---- A lap past all of it, for a friend who rides by herself. `s`: slower here.
export const lap=[[-6.1,17],[-6.05,18.6],[-6.1,20.3],[-5.95,22],[-5.2,23.7],[-3.9,24.8],[-2.4,25.3],[1,25.5],[7.6,25.5],[11.6,25.4],[13.4,24.3],[14.45,21.4],[13.3,18.65],[14.5,15.9],[13.3,13.15],[14.5,10.4],[13.95,6.6],[13.95,3.6],[13.95,-1],[13.95,-6],[13.95,-15.5],[13.2,-18.4],[11.6,-19.5],
  ...rows[1].at,[-4.3,-19.2],[-6.2,-17.6],[-7.05,-15],[-6.95,-13],[-5.3,-10.7],[-6.95,-8.2],[-5.3,-5.7],[-5.9,-3.8],[-5.95,-1.5],[-5.9,2],[-5.6,4.6],[-5.45,6.2],[-5.1,9.4],[-5,11.4],[-6.4,13.4]];
export const near=(list,p,r)=>list.some(q=>hypot(q.x-p.x,q.z-p.z)<r);
