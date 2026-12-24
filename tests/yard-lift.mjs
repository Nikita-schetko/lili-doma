// The stairwell behind both halves of the front door: the lift as a clockwork, the sheet of
// pictures, the shapes and what they cost, and paws that stand on the steps. No page needed.
import assert from 'node:assert/strict';
import * as T from 'three';
import {seed} from '../src/kit.js';
import {makeLift} from '../src/lift.js';
import {stairPlan,stairArt,floors} from '../src/stairs-paint.js';
import {below,above,cage} from '../src/stairs-parts.js';
import {hall,landing} from '../src/stairs-hall.js';
import {forge} from '../src/yard/door-mesh.js';
import {level,glass,sill} from '../src/yard/door.js';

const random=seed(4);
// ---- It comes when somebody opens the door, waits with its doors shut, opens for whoever goes
// to it, and shuts again. The doors are never open while the cabin is somewhere else.
for(const at of [1,4])for(const reduced of [false,true])for(let n=0;n<60;n++){
  const heard=[],l=makeLift({at,reduced,random,play:s=>heard.push(s)});let t=0;
  const run=(s,o)=>{for(const end=t+s;t<end;){const dt=[1/60,1/30,.085][Math.floor(random()*3)];t+=dt;const q=l.update(dt,o);
    assert(q.digit>=0&&q.digit<floors&&q.digit%1===0,'no such floor '+q.digit);for(const k of ['open','lamp','cabin'])assert(q[k]>=0&&q[k]<=1.0001,k+' '+q[k]);if(q.open>.01)assert.equal(q.digit,at-1,'an open door and no cabin')}};
  run(random()*90,{});assert.equal(l.state.open,0);assert(l.state.lamp<.01,'the lamp burns all day');assert(!heard.length,'it makes a noise and nobody is there');
  if(random()<.6)run(3.6,{near:true});if(heard.length)assert.equal(heard[0],'click');
  const from=t;run(1.6,{near:true,call:true});assert(l.state.open>.99&&l.state.cabin>.99&&l.state.lamp>.95,'it does not open in time '+JSON.stringify(l.state));assert.equal(heard.filter(s=>s==='ding').length,1);
  run(2.4,{near:true});assert.equal(l.state.open,0,'it stays open');run(3,{});assert(l.state.lamp<.01);
  l.here();assert.equal(l.update(0,{near:true,call:true}).open,1);run(.3,{near:true,call:true});assert(l.state.open>.99,'it shuts in the face of those who come out');
  l.reset();assert.deepEqual([l.state.open,l.state.lamp,l.state.cabin,l.state.digit],[0,0,0,at-1])
}
// A thumb at the door: open, shut, called, called off.
for(const at of [1,4]){const l=makeLift({at,random});let o={};for(let i=0;i<60000;i++){if(random()<.03)o={near:random()<.6,call:random()<.3};const q=l.update(random()<.02?0:1/30,o);if(q.open>.01)assert.equal(q.digit,at-1)}}

// ---- The pictures lie side by side on their block, and every one of them can be painted
const parts=stairPlan();
for(const [id,x,y,w,h] of parts){
  assert(typeof stairArt[id]==='function','nobody paints '+id);assert(x>=0&&y>=0&&x+w<=512&&y+h<=512,id+' does not fit');
  for(const [b,u,v,a,c] of parts)if(b!==id)assert(x+w<=u||u+a<=x||y+h<=v||v+c<=y,id+' lies on '+b)
}
const rects={white:{x:.97,y:.97,w:.02,h:.02}};for(const [id,x,y,w,h] of parts)rects[id]={x:x/1024,y:y/1024,w:w/1024,h:h/1024};
// ---- What it costs, and that nothing of it sticks out of the house into the yard or the flat
const cost={};
for(const [name,make,front] of [['below summer',(f,g)=>below(f,g,{winter:false,front:glass+.02,floor:sill}),glass+.021],['below winter',(f,g)=>below(f,g,{winter:true,front:glass+.02,floor:sill}),glass+.021],['above',(f,g)=>above(f,g),-.05]]){
  const f=forge(rects),g=new T.Group();make(f,g);assert.equal(g.children.length,0,'something is left over');
  const {position:p,shed,part,uv}=f.build(new T.MeshBasicMaterial()).geometry.attributes;cost[name]=f.triangles;
  for(let i=0;i<p.count;i++){
    assert(p.getZ(i)<=front,name+' sticks out: '+p.getZ(i));assert(Math.abs(p.getX(i))<1.8);assert(Number.isFinite(p.getX(i)+p.getY(i)+p.getZ(i)+uv.getX(i)+uv.getY(i)));
    assert.equal(part.getY(i),2,'lit by the yard');for(const v of [shed.getX(i),shed.getY(i),shed.getZ(i)])assert(v>=0&&v<2.4,name+' light '+v)
  }
}
assert(cost['below winter']<3450&&cost['below summer']<3450&&cost.above<1700,JSON.stringify(cost));
assert(cage.go<cage.w/2&&cage.go>cage.w*.4,'its doors open too far or hardly at all');assert(landing.lift+cage.w/2<landing.x1);
// ---- Five steps, and nobody wades through them or walks on air
const n=5,run=(hall.foot-hall.top)/(n-1),tread=u=>u>=hall.foot?0:hall.rise/n*Math.min(n,1+Math.floor((hall.foot-u)/run+1e-9));
for(let u=glass;u>hall.back+.3;u-=.01){const d=level(u)-sill-tread(u);assert(Math.abs(d)<.072,'at '+u.toFixed(2)+' '+d.toFixed(3)+' m beside the step')}
for(let u=2;u>hall.back;u-=.01)assert(level(u-.01)>=level(u)-1e-9&&level(u-.01)-level(u)<.05,'a jump in the floor at '+u.toFixed(2));
console.log('PASS · the stairwell: the lift, its pictures, '+cost['below winter']+' and '+cost.above+' triangles, five steps under the paws')
