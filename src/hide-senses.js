// What the two games of hide and seek share, the one in the yard (yard/play/seek.js) and the one in the
// flat (home/hide.js): who can be heard and how loud, the giggle that wants out, the prints that Lili
// smells. No three, no page, no sound: Node plays it. What one sees and hears of it is hide-page.js.
import {turn} from './navigation.js';
const {min,max,hypot,exp,sin,cos,atan2,floor}=Math,clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
// For each one who is found the seekers get so many seconds more.
export const bonus=10;
// How long a nose, an ear, an eye tells something, and how long it rests afterwards.
export const smell=4,pause=6;

// ---- Steps. Whoever creeps, the stick half way, is not heard. `v` is measured from where he really is: so it
// is the same for my own hero, for a friend of the game and for somebody on another screen.
export const quiet=1.6,brisk=2.3;
const stride={girl:.62,dog:.56,cat:.60,red:.60,toy:.4};
export const loudness=v=>clamp((v-quiet)/(brisk-quiet));
export function makeSteps(){
  const legs={};
  return {
    // Every small step; tells how loud the foot is that has just come down, 0: none or nobody hears it.
    move(h,b,dt){
      const q=legs[h]||(legs[h]={x:b.x,z:b.z,v:0,run:0}),d=gap(q,b);q.x=b.x;q.z=b.z;
      // Put somewhere else, or out of a bush: that is no step.
      if(d>.6||!(dt>0)){q.run=0;return 0}
      q.v+=(d/dt-q.v)*(1-exp(-dt*7));const k=b.air?0:loudness(q.v);if(!k){q.run=0;return 0}
      q.run+=d;if(q.run<(stride[h]||.6))return 0;q.run=0;return max(.25,k)
    },
    pace:h=>legs[h]?legs[h].v:0,loud:h=>legs[h]?loudness(legs[h].v):0,reset(){for(const h in legs)delete legs[h]}}
}

// ---- «Тс-с!» The seeker stands right before him, and he cannot help it: it tickles. Held, the button keeps the
// giggle in, but only as long as the breath lasts; then he has to let go for a moment, best when she looks away.
export const lungs=2.6;
export function makeTickle(){
  const q={v:0,breath:1,on:false,
    // `near` 0…1, `held`: the finger lies on the button. True: now it is out.
    tick(dt,near,held){
      if(!(near>0)){q.v=max(0,q.v-dt*.4);q.breath=min(1,q.breath+dt*.6);if(!q.v)q.on=false;return false}
      q.on=true;
      if(held&&q.breath>0){q.breath=max(0,q.breath-dt/lungs);q.v=max(0,q.v-dt*.6)}
      else{if(!held)q.breath=min(1,q.breath+dt/1.1);q.v+=dt*(.14+.26*near)*(held?1.7:1)}
      if(q.v<1)return false;q.v=.25;return true
    },
    reset(){q.v=0;q.breath=1;q.on=false}};
  return q
}

// ---- The prints of one who hides: {x,z,a,s,t,cut}. Wet paws and a jump onto something leave none, nor do the
// next steps after it: there the trail breaks off (`cut` stands on the first print of the next piece).
export const lost=2.4,longest=170;
export const makeTrail=()=>({l:[],skip:0,cut:false,x:0,z:0,any:false});
// `off`: 'wet' or 'high' as long as he stands in a puddle or up on something. Tells it once when that ends his trail.
export function leaveTrail(q,b,t,off='',wide=.46){
  const l=q.l,d=q.any?gap(q,b):9;
  if(off){const was=!q.cut&&l.length>2;q.cut=true;q.skip=lost;q.x=b.x;q.z=b.z;q.any=true;return was?off:''}
  if(d<wide)return '';
  const z=q.any?q:null,far=d>3;q.x=b.x;q.z=b.z;q.any=true;
  if(q.skip>0&&z){q.skip-=min(d,1);return ''}
  const a=z&&!far?atan2(b.x-z.x,b.z-z.z):b.heading||0,k=l.length%2?1:-1;
  l.push({x:b.x+cos(a)*.09*k,z:b.z-sin(a)*.09*k,a,s:k,t,cut:q.cut||far});q.cut=false;if(l.length>longest)l.shift();return ''
}
// What a nose at `p` finds of it: the piece that begins next to it and leads on, to where it breaks off. At the
// end of a piece the next one is smelled, if it is not too far. Nothing within `far` metres: an empty list.
export function follow(l,p,far=6){
  let j=-1,d=far;const end=i=>{let k=i;while(k+1<l.length&&!l[k+1].cut)k++;return k};
  l.forEach((q,i)=>{const n=gap(q,p)-i*.004;if(n<d){d=n;j=i}});if(j<0)return [];
  const e=end(j);if(e<l.length-1&&gap(l[e],p)<2.2&&gap(l[e+1],p)<far+2)j=e+1;
  return l.slice(j,end(j)+1)
}
// How strong a print still smells: fresh ones bright, old ones pale, never quite gone.
export const fresh=age=>.28+.72*exp(-max(0,age)/22);

// ---- From where something comes, seen through the lens: `a` 0 ahead, a quarter turn to the right is PI/2, `pan`
// -1 left … 1 right. `e`: the numbers of camera.matrixWorld.
const way={a:0,pan:0,d:0};
export function bearing(e,from,to){
  const x=to.x-from.x,z=to.z-from.z,d=hypot(x,z);let rx=e[0],rz=e[2],n=hypot(rx,rz)||1;rx/=n;rz/=n;
  // Ahead on the ground lies a quarter turn to the left of the right hand.
  const r=x*rx+z*rz,f=x*rz-z*rx;way.d=d;way.a=d<.05?0:atan2(r,f);way.pan=d<.05?0:clamp(r/d,-1,1)*min(1,d/1.6)*.92;return way
}
export {gap,turn,clamp,floor};
