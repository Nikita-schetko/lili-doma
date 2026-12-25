import {props,trees,bushes} from '../layout.js';

// What can be marked in the yard, see marks.js: lamp posts, trees, bins and bushes, taken from layout.js. The place in
// this list goes over the network. The first fourteen stand all round the middle of the yard: they count in the round.
const {PI,sin,cos,abs,hypot,atan2}=Math;
const near=(list,[x,z])=>list.find(q=>hypot(q.x-x,q.z-z)<.05);
// `r`: how thick it is, `y`: where a flag is tied to it.
const lamp=(x,z)=>{const q=near(props,[x,z]);return {kind:'lamp',x:q.x,z:q.z,r:.10,y:1.02}},bin=(x,z)=>{const q=near(props,[x,z]);return {kind:'bin',x:q.x,z:q.z,r:.21,y:.80}};
const tree=(x,z)=>{const q=near(trees,[x,z]);return {kind:'tree',x:q.x,z:q.z,r:.14,y:1.02}},bush=(x,z)=>{const q=near(bushes,[x,z]);return {kind:'bush',x:q.x,z:q.z,r:.50,y:.80}};
const first=[lamp(-3.9,-14.4),tree(1.3,-11.5),bin(-8.7,-6.1),bush(1.4,-8),tree(11.8,-5.2),tree(.5,-2.4),lamp(-3.9,-1.6),bush(-9.4,1.7),tree(-1.4,2.6),bin(-8.7,6.7),lamp(12.3,7.5),lamp(-3.9,12.4),tree(-9.5,14.9),bush(-3.6,19.8)];
export const count=first.length;
const known=q=>first.some(p=>hypot(p.x-q.x,p.z-q.z)<.05),inner=q=>q.z>-22.6||q.x<-6.7;
export const posts=first.concat(
  props.filter(p=>(p.kind==='lamp'||p.kind==='bin')&&!known(p)).map(p=>p.kind==='lamp'?lamp(p.x,p.z):bin(p.x,p.z)),
  trees.filter(p=>!known(p)&&inner(p)).map(p=>tree(p.x,p.z)),bushes.filter(p=>!known(p)).map(p=>bush(p.x,p.z)));
// Bowls of water and baskets of ribbons, on the paths: only there while the round goes on.
export const wells=[{x:-5.3,z:-9.7},{x:3.1,z:-4.6},{x:-6.1,z:5.2},{x:3.1,z:12.4}];
// The row before and after: on the drive, with room for the lens.
export const row={x:-6.15,z:1.1};

// Where he stands to do it, seen from where he comes. Lili has the post at her side and a little behind, a cat turns his
// back to it, the girl looks at it. `to`: which way he would like to look, so that one sees his face.
// `others`: whoever stands about there already keeps his place, if there is room elsewhere.
export function stance(nav,p,b,hero,to=b.heading,others=[]){
  const dog=hero==='dog',side=.33+p.r,d=dog?hypot(side,.2):hero==='girl'?.34+p.r:.32+p.r,from=atan2(b.x-p.x,b.z-p.z);
  for(const o of others.length?[others,[]]:[others])for(const k of [0,.35,-.35,.7,-.7,1.1,-1.1,1.6,-1.6,2.2,-2.2,PI]){
    const a=from+k,x=p.x+sin(a)*d,z=p.z+cos(a)*d;if(!nav.valid(x,z,.2)||o.some(q=>q!==b&&hypot(q.x-x,q.z-z)<.52))continue;
    const at=a+PI;if(!dog)return {x,z,h:hero==='girl'?at:at-PI,s:1};
    const off=atan2(side,-.2),best=[1,-1].map(s=>({s,h:at-s*off})).sort((q,w)=>abs(atan2(sin(q.h-to),cos(q.h-to)))-abs(atan2(sin(w.h-to),cos(w.h-to))))[0];
    return {x,z,h:best.h,s:best.s}
  }
  return null
}
