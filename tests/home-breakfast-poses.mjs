// Real skeletons at the table. The hand must arrive before the lips close,
// cheeks and jaws should keep moving, and all four actors must settle back.
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {plain} from '../src/yard/antics.js';
import {breakfastPose} from '../src/home/breakfast-poses.js';
const ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:/^create/.test(String(k))?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({getContext:()=>ctx,width:0,height:0})};
const {makeWalker}=await import('../src/yard/walker.js'),{makeLili}=await import('../src/lili.js'),{makeWinter}=await import('../src/winter.js'),{makeGinger}=await import('../src/yard/ginger.js');
const at=o=>o.getWorldPosition(new Vector3()),dt=1/30,meal={phase:'bite',round:2,mask:15,ready:15,t:0};
for(const [h,m] of [['girl',makeWalker('summer')],['dog',makeLili()],['cat',makeWinter()],['red',makeGinger()]]){
  const f={...plain,k:1},girl=h==='girl',dog=h==='dog';
  const sample=t=>{
    meal.t=t;breakfastPose(f,h,meal,t+8);
    if(girl)m.update(dt,{fun:f});else if(dog)m.update(dt,0,false,0,false,false,0,0,{fun:f});else m.update(dt,0,false,0,{fun:f});
    m.root.updateMatrixWorld(true);
    for(const k of Object.keys(f))assert(Number.isFinite(f[k]),h+' '+k);
    return at(girl?m.points.mouth:dog?m.grip:m.points.nose)
  };
  for(let i=0;i<20;i++)sample(0);
  const home=sample(0),idle={...f};
  let last=home,palm=null,low=1,high=0,peak=0;
  for(let j=1;j<=108;j++){
    const t=j*dt,mouth=sample(t);
    assert(mouth.distanceTo(last)<.05,h+' sudden head motion at '+t);last=mouth;
    if(girl){
      const hand=at(m.points.palm[0]);
      if(palm)assert(hand.distanceTo(palm)<.035,'jumping hand');palm=hand;
      if(j===17)assert(hand.distanceTo(new Vector3(-.15,.985,.396))<.022,'reach for piece');
      if(j===44){const gap=mouth.distanceTo(hand);assert(gap>.045&&gap<.115,'piece between fingers and lips')}
    }
    if(j===34)peak=mouth.y;
    if(j===44){
      assert(f.mouth>.95);
      if(!girl)assert(mouth.y<Math.min(peak,home.y)-.026,h+' tracks the arc before taking a bite');
      if(dog)assert(m.root.getObjectByName('Tongue').scale.z<.36)
    }
    if(j>=55&&j<=73){const chew=girl?Math.abs(f.cheek):f.mouth;low=Math.min(low,chew);high=Math.max(high,chew)}
    if(j===93&&!girl)assert(f.tongue>.6,h+' lick after swallowing')
  }
  assert(high-low>.3,h+' chews');
  for(const name of ['cheek','tongue','lap','wipe','fist','lean'])assert.equal(Math.abs(f[name]),Math.abs(idle[name]),h+' reset '+name);
  const guest={...plain,k:1};breakfastPose(guest,h,{...meal,phase:'gift',mask:0,t:1.48},8);
  assert.deepEqual(guest,idle,'neighbours wait while a friend gets a treat')
}
console.log('PASS · four real breakfast poses, hand to lips, jaws, lick and recovery')
