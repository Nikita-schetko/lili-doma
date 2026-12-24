// Nothing solid between the lens and my hero, and the way to a wish behind the lens: eyeline.js.
// The same questions are asked all over the yard that a child would ask: do I see her face?
import assert from 'node:assert/strict';
import {nav,random} from './yard-post.mjs';
import {makeEyeline,makeBow,makeRound,shapes} from '../src/yard/eyeline.js';
import {props,trees,front} from '../src/yard/layout.js';

const {sin,cos,abs,hypot,atan2,PI,max}=Math,eye=makeEyeline(),tall=Math.tan(27*PI/180);
const wides={tablet:tall*4/3,phone:tall*390/844,across:tall*844/390};
const turn=(a,b)=>atan2(sin(b-a),cos(b-a));

// ---- Whatever is thin and tall in the yard is known, or the lens would hang behind it.
for(const p of props.concat(front.props))if(/^(lamp|bin|bags|nodogs|dogsign|gazebo|sandbox|swing|bench|stump|log)$/.test(p.kind))assert(eye.still.some(q=>hypot(q.x-p.x,q.z-p.z)<max(p.w||0,p.d||0,1)),'the lens does not know the '+p.kind+' at '+p.x+' '+p.z);
for(const t of trees.concat(front.trees))assert(eye.still.some(q=>hypot(q.x-t.x,q.z-t.z)<.05),'nor the tree at '+t.x+' '+t.z);
for(const c of front.cars.concat(front.megane))assert(eye.still.some(q=>hypot(q.x-c.x,q.z-c.z)<.6&&q.y1>1.2),'nor the car at '+c.x+' '+c.z);
for(const q of eye.still)assert(q.r>0&&q.y1>q.y0&&[q.x,q.z,q.r,q.y0,q.y1].every(Number.isFinite));

// ---- What hides what
{
  const post={x:0,z:1,r:.1,y0:0,y1:3},from={x:0,y:1.2,z:3},at={x:0,y:1,z:0};
  assert(eye.cover(from,at,post,.09)===1,'a post right before a face hides it');assert.equal(eye.cover(from,at,{...post,z:-1},.2),0,'a post behind her hides nothing');
  assert.equal(eye.cover(from,at,{...post,x:.7},.2),0);assert.equal(eye.cover(from,at,{...post,y1:.3},.2),0,'one looks over what is low');
  assert(eye.fill(from,at,{x:0,z:2.6,r:.2,y0:0,y1:1.4},wides.tablet,tall)>.4,'a child before the glass fills the picture');
}

// ---- All over the yard, standing and looking eight ways: the face and the chest are free
const heroes={girl:{far:3.7,high:2.1,y:1,sights:[[1.15,.13,.6],[.8,.17,.4]]},dog:{far:2.4,high:1.15,y:.42,sights:[[.62,.13,.6],[.45,.17,.4]]},cat:{far:2.5,high:1.3,y:.42,sights:[[.4,.13,.6],[.3,.15,.4]]}};
const covered=(p,yaw,far,h,sights)=>{const from={x:p.x-sin(yaw)*far,y:h,z:p.z+cos(yaw)*far};let most=0;for(const s of sights)for(const q of eye.around(p))most=max(most,eye.cover(from,s,q,s.half));return most};
// The largest piece of the picture that one thing between the lens and her takes.
const stands=(p,yaw,far,h,y,wide)=>{const from={x:p.x-sin(yaw)*far,y:h,z:p.z+cos(yaw)*far};let most=0;for(const q of eye.around(p))if((q.x-from.x)*sin(yaw)-(q.z-from.z)*cos(yaw)<far*.8)most=max(most,eye.fill(from,{x:p.x,y,z:p.z},q,wide,tall));return most};
let places=0;const worst={};
for(const [who,h] of Object.entries(heroes))for(const [screen,wide] of Object.entries(wides)){
  let before=0,after=0,n=0,turned=0,wall0=0,wall1=0;
  for(let x=-34;x<17;x+=1.7)for(let z=-34;z<66;z+=1.7){
    if(!nav.valid(x,z,.3))continue;const p={x,z};
    for(let k=0;k<4;k++){
      const yaw=random()*2*PI,sights=h.sights.map(([y,half,w])=>({of:p,x,y,z,half,w}));
      const room=(a,far)=>nav.cameraSpace(p,-sin(a),cos(a),far,1.6),r=eye.lean({x,y:h.y,z},yaw,h.far,h.high,sights,{wide,tall,room,most:1.7}),{lean,pull}=r;
      assert(Number.isFinite(lean+pull+r.cost)&&abs(lean)<=1.7&&pull>.5&&pull<=1);n++;places++;
      const dist=a=>Math.min(h.far,room(a,h.far));
      if(covered(p,yaw,dist(yaw),h.high,sights)>.45)before++;if(covered(p,yaw+lean,Math.min(h.far*pull,room(yaw+lean,h.far)),h.high,sights)>.45)after++;
      if(lean)turned++;
      if(stands(p,yaw,dist(yaw),h.high,h.y,wide)>.08)wall0++;if(stands(p,yaw+lean,Math.min(h.far*pull,room(yaw+lean,h.far)),h.high,h.y,wide)>.08)wall1++;
    }
  }
  worst[who+' '+screen]=before+' -> '+after+' of '+n+', leans '+turned;
  assert(after<=before*.12+1,who+' on '+screen+' is still hidden: '+before+' -> '+after+' of '+n);
  // Nor does a post or a beam right before the glass take a good piece of the picture.
  worst[who+' '+screen]+=', posts '+wall0+' -> '+wall1;assert(wall1<=wall0*.25+2,who+' on '+screen+': posts before the lens '+wall0+' -> '+wall1);
  // One rule, not a dance: in the open the lens stays where the child has put it.
  assert(turned<n*.45,who+' on '+screen+': the lens never rests '+turned+' of '+n)
}

// ---- Once aside it stays there: the same place asked again gives the same answer
for(let i=0;i<400;i++){
  const x=random()*50-34,z=random()*96-32;if(!nav.valid(x,z,.3))continue;
  const h=heroes.girl,yaw=random()*6.3,sights=h.sights.map(([y,half,w])=>({x,y,z,half,w})),ask=(now,held)=>{const r=eye.lean({x,y:1,z},yaw,3.7,2.1,sights,{wide:wides.tablet,tall,now,held,most:1.7});return [r.lean,r.pull]};
  let [a,b]=ask(0,1),flips=0;for(let k=0;k<12;k++){const [c,d]=ask(a,b);if(abs(c-a)+abs(d-b)>.01)flips++;a=c;b=d}
  assert(flips<3,'the lens swings to and fro at '+x.toFixed(1)+' '+z.toFixed(1))
}

// ---- Two who meet beside a lamp or a bin: nobody is hidden and nobody cut off by the edge
let films=0;
for(const p of props.concat(front.props))if(/^(lamp|bin|bags)$/.test(p.kind))for(let k=0;k<12;k++){
  const a=random()*6.3,d=.7+random()*.6,x=p.x+sin(a)*d,z=p.z+cos(a)*d,b=random()*6.3,one={x:x+sin(b)*.4,z:z+cos(b)*.4},two={x:x-sin(b)*.4,z:z-cos(b)*.4};
  if(!nav.valid(one.x,one.z,.25)||!nav.valid(two.x,two.z,.25))continue;films++;
  const yaw=PI-b+PI/2,sights=[one,two].map((q,i)=>({of:q,x:q.x,y:i?.5:1.1,z:q.z,half:.15,w:.8})),r=eye.lean({x,y:.7,z},yaw,2.4,1.2,sights,{wide:wides.tablet,tall,most:1.35,tight:1.7});
  const c=covered({x,z},yaw+r.lean,2.4*r.pull,1.2,sights);assert(c<.5,'the '+p.kind+' at '+p.x+' '+p.z+' hides one of the two: '+c.toFixed(2)+' lean '+r.lean);
  const far=2.4*r.pull,from={x:x-sin(yaw+r.lean)*far,z:z+cos(yaw+r.lean)*far};
  for(const q of sights){const ux=(x-from.x)/far,uz=(z-from.z)/far,t=(q.x-from.x)*ux+(q.z-from.z)*uz,s=abs((q.x-from.x)*uz-(q.z-from.z)*ux)/t;assert(s<wides.tablet*.95,'cut off by the edge '+s.toFixed(2))}
}
assert(films>60,'too few lamps: '+films);

// ---- On a tall screen the lens steps back until both fit in, but not out through the railing
for(let x=-29;x<-10;x+=1.3){
  const at={x,y:.42,z:62.7},sights=[-.5,.5].map(k=>({of:{},x:x+k,y:.4,z:62.7,half:.17,w:.9})),both=sights.map(s=>({of:s.of,x:s.x,z:s.z,r:.2,y0:0,y1:.9})),r=eye.lean(at,0,3.6,.95,sights,{both,wide:wides.phone,tall,most:1.35,tight:1.7}),far=3.6*r.pull,z=62.7+cos(r.lean)*far,from={x:x-sin(r.lean)*far,y:.95,z};
  // Nor from where the one of them hides the other.
  for(const s of sights)for(const q of both)if(q.of!==s.of)assert(eye.cover(from,s,q,.17)<.4,'one of the two hides the other, lean '+r.lean);
  assert(z<65.7,'the lens looks through the railing from '+z.toFixed(1)+' at '+x.toFixed(1))
}

// ---- A friend right before the lens is a thing in the way as well
{
  const p={x:-3,z:8},h=heroes.cat,sights=h.sights.map(([y,half,w])=>({of:p,x:p.x,y,z:p.z,half,w})),yaw=.4,mate={x:p.x-sin(yaw)*1.3,z:p.z+cos(yaw)*1.3,r:shapes.girl.r,y0:0,y1:shapes.girl.h};
  const r=eye.lean({x:p.x,y:.4,z:p.z},yaw,2.5,1.3,sights,{more:[mate],wide:wides.phone,tall,most:1.7});assert(abs(r.lean)>.1,'the girl stands before the cat and the lens does not mind')
}

// ---- The way to a wish behind the lens
let bows=0;
for(let i=0;i<3000;i++){
  const p={x:random()*20-10,z:random()*20-10},view=random()*6.3,from={x:p.x+sin(view)*3,z:p.z+cos(view)*3},heading=random()*6.3,goal=random()*6.3,far=1.5+random()*14;
  const list=[{x:p.x+sin(goal)*far*.5,z:p.z+cos(goal)*far*.5},{x:p.x+sin(goal+.2)*far,z:p.z+cos(goal+.2)*far}],bow=makeBow(),round=makeRound(),way=bow.trace(p,heading,from,list);
  const off=abs(turn(view,goal));
  if(off>1.4){assert.equal(way,list,'the way ahead is changed');assert.equal(bow.side,0);continue}
  if(off<.9&&far>4){assert(bow.side,'nothing says «turn round»');bows++}
  if(!bow.side)continue;
  // It ends at the side which the arrow shows, well in the picture and not below the lens.
  const end=way[way.length-1],dx=p.x-from.x,dz=p.z-from.z,l=hypot(dx,dz),right=((end.x-p.x)*-dz+(end.z-p.z)*dx)/l;
  assert(right*bow.side>1,'the arrow shows the wrong side '+right.toFixed(2)+' '+bow.side);
  for(const q of way)assert(hypot(q.x-from.x,q.z-from.z)>1.1,'it runs into the lens');
  const soft=round(p,way);let last=null,a=p;
  for(const q of soft){const l=hypot(q.x-a.x,q.z-a.z);if(l<.02)continue;const b=atan2(q.x-a.x,q.z-a.z);if(last!==null&&a!==soft[0])assert(abs(turn(last,b))<1,'a sharp bend '+turn(last,b).toFixed(2));last=b;a=q}
}
assert(bows>600);
// It goes on round the same side while the lens turns, and lets go once the wish is ahead.
{
  const bow=makeBow(),p={x:0,z:0},list=[{x:0,z:9}],seen=new Set();let changes=0,was=0;
  for(let a=-.3;a<3;a+=.02){bow.trace(p,0,{x:sin(a)*3,z:cos(a)*3},list);if(bow.side!==was){changes++;was=bow.side}seen.add(bow.side)}
  assert(changes<=3,'the arrow jumps from side to side '+changes);assert.equal(bow.side,0);
  assert.equal(bow.trace(p,0,{x:0,z:3},[]).length,0);assert.equal(bow.side,0)
}
console.log('PASS · nothing between the lens and the hero: '+places+' looks, '+films+' films beside a post, '+bows+' wishes behind the lens; '+Object.entries(worst).map(([k,v])=>k+' '+v).join('; '))
