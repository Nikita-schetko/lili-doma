import assert from 'node:assert/strict';
import {packAction,receiveAction} from '../src/playthings.js';

function snapshot(e){
  const m={};
  packAction(e,m);
  return m[e.key]
}

for(const [key,length,mask] of [['paper',7.225,0],['foam',18.225,127]]){
  const empty={key,length,id:0,t:length,mask:0,shown:0};
  const end=Math.round(length*1000);
  assert.equal(snapshot(empty),undefined);
  const winter={...empty,id:9,t:length+.084,mask};
  assert.deepEqual(snapshot(winter),[9,end,mask],'clamp the last physics step');
  assert.equal(snapshot({...winter,t:length-.0001})[1],end-1);

  // Lili rejoins after both players finished several rounds of the activity.
  const lili={...empty};
  assert(receiveAction(lili,snapshot(winter)));
  assert.deepEqual([lili.id,lili.t,lili.mask,lili.shown],[9,length,mask,mask]);
  assert(!receiveAction(lili,[9,0,0]));
  assert.deepEqual(snapshot(lili),[9,end,mask],'late start must not replay the activity');

  // Her very next action, with an even id, reaches Winter immediately.
  Object.assign(lili,{id:2*(1+(lili.id>>1)),t:0,mask:0,shown:0});
  assert(receiveAction(winter,snapshot(lili)));
  assert(!receiveAction(winter,[9,end,mask]));
  assert.deepEqual(snapshot(winter),[10,0,0],'late finish must not stop the next action');
  winter.t=length-.15;
  receiveAction(winter,[10,end,mask]);
  assert.equal(winter.t,length,'finish even if clocks are less than 400 ms apart');
  assert.equal(winter.shown,mask);
}
const foam={key:'foam',length:18.225,id:6,t:5,mask:3,shown:3};
receiveAction(foam,[6,4400,12]);
assert.deepEqual(snapshot(foam),[6,5000,15],'combine simultaneous pops without rewinding time');
receiveAction(foam,[7,7100,32]);
assert.deepEqual(snapshot(foam),[7,7100,32],'a concurrent start converges on the higher id');
console.log('PASS · rejoining after activities, late packets, concurrent pops and starts');
