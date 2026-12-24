import {makePawsteps} from '../src/pawsteps.js';
import assert from 'node:assert/strict';
const taps=[],s={mode:'free',p:{x:0,z:0},speed:1,air:false,hop:0,floor:.018};
const tick=makePawsteps({play(...args){taps.push(args)}},[{x:.4,z:0,w:.21,d:2}]);
function move(x,down=true,active=true){s.p.x=x;tick(s,down,active)}
move(0);move(.06,false);move(.07);move(.07);move(.18,true,false);move(.2);
assert.equal(taps.length,1,'only moving paw contacts, not wall or paused frames');
assert.equal(taps[0][3],false);
move(.25);move(.31);s.floor=.6;move(.55);
assert.equal(taps.length,4);
assert.equal(taps[2][3],true,'rug');
assert.equal(taps[3][3],true,'soft furniture');
s.air=true;move(.65);move(.87);s.air=false;s.speed=0;s.floor=.018;move(.87,false);
assert.equal(taps.length,5);
assert(taps[4][2]>1&&!taps[4][3],'one landing at rest');
s.speed=1;s.hop=.04;move(.95);s.hop=0;move(4);
assert.equal(taps.length,5,'no scripted hop or teleport');
s.mode='chase';s.role='cat';s.other={x:.2,z:0,speed:1,air:false,floor:.018};
move(4);move(4.2);s.other.x=.15;move(4.2);
assert.equal(taps.length,6,'only Lili makes this sound');
assert(taps[5][2]<.5,'quieter at a distance');
s.other.x=.1;move(8);
assert.equal(taps.length,6,'silence across the apartment');
s.watchDog=true;s.other.x=0;move(8);
assert.equal(taps.length,7);
assert(taps[6][2]>.7);
for(let i=0;i<taps.length;i++){
  assert.equal(taps[i][0],'step');
  assert(taps[i][1]>=0&&taps[i][1]<8);
  if(i)assert.notEqual(taps[i][1],taps[i-1][1]);
}
console.log('PASS · paw contacts, materials, landing, stillness, watch mode and distance');
