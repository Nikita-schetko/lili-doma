import assert from 'node:assert/strict';
import {resetJump,prepareJump,leapStep,settle,settleTimers,driveScale,poseFor,jumpSample,followJump}
  from '../src/leap.js';

const floor=.018, seat=.568;
const phases=['crouch','launch','rise','tuck','reach','land'];

function simulate(cat,hz,landing){
  const s={p:{y:floor},floor}, frames=[];
  const dt=1/hz, steps=Math.ceil(dt/.017);
  let pushes=0;
  resetJump(s);
  assert.equal(prepareJump(s,cat),true);
  assert.equal(prepareJump(s,cat),false,'already winding up');
  // Match the render clock and movement substeps used on the tablet.
  for(let i=0;i<1.4*hz;i++){
    settleTimers(s,dt);
    for(let j=0;j<steps;j++){
      if(leapStep(s,s.p,dt/steps,cat))pushes++;
      if(s.air&&s.v<0)s.floor=landing;
      settle(s,s.p);
      assert(s.p.y>=s.floor,'no tunnelling below the landing surface');
    }
    const pose=poseFor(s,cat);
    for(const key of phases)assert(pose[key]>=0&&pose[key]<=1,key+' outside [0,1]');
    if(s.windup>0)assert.equal(s.p.y,floor,'paws stay grounded during crouch');
    if(s.air||s.windup>0||pose.land>.2||s.impact>.20){
      assert.equal(prepareJump(s,cat),false,'no re-trigger before the landing absorbs the jump');
    }
    frames.push({...pose,y:s.p.y,air:s.air,scale:driveScale(s,cat)});
  }
  assert.equal(pushes,1);
  let last=-1;
  for(const key of phases){
    const peak=Math.max(...frames.map(f=>f[key]));
    const index=frames.findIndex(f=>f[key]===peak);
    assert(peak>.65&&index>last,`${key} missing or out of order at ${hz} Hz`);
    last=index;
  }
  const top=Math.max(...frames.map(f=>f.y));
  assert(Math.abs(top-floor-(cat ? .802 : .771))<.012,'apex height');
  assert(frames.some(f=>f.crouch>.65&&!f.air&&f.scale<.75));
  assert(frames.some(f=>f.air&&f.y>top-.02&&f.tuck>.85));
  assert(frames.some(f=>f.air&&f.reach>.8),'front paws extend before contact');
  assert(frames.some(f=>!f.air&&f.land>.8&&f.scale<.85));
  assert.equal(s.p.y,landing);
  assert.equal(s.v,0);
  assert.equal(s.air,false);
  assert.equal(driveScale(s,cat),1);
  for(const key of phases)assert.equal(poseFor(s,cat)[key],0,'recovered '+key);
  assert.equal(prepareJump(s,cat),true,'ready for the next jump');
  return frames.findIndex(f=>f.land>.8)/hz;
}

for(const cat of [false,true]){
  for(const hz of [15,30,60]){
    const ground=simulate(cat,hz,floor),sofa=simulate(cat,hz,seat);
    assert(ground>.85&&ground<1.06&&sofa<ground-.09,'earlier contact on a sofa');
  }
  // A remote player has y on the animal itself, rather than on s.p.
  const local={y:floor,floor}, remote={y:floor,floor};
  resetJump(local);resetJump(remote);
  local.swat=.9;
  assert.equal(prepareJump(local,cat),false,'paw busy');
  assert.equal(poseFor(local,cat).swat,.9);
  resetJump(local);
  assert.equal(poseFor(local,cat).swat,0);
  // Stepping off the sofa while preparing the jump cancels the push.
  local.y=seat;
  prepareJump(local,cat);
  settle(local,local);
  assert(local.air&&local.windup===0);
  assert.equal(leapStep(local,local,1/60,cat),false);
  assert(local.v<0);
  resetJump(local);
  local.y=floor;
  prepareJump(local,cat);
  followJump(remote,{a:0,j:jumpSample(local)},.1);
  assert(poseFor(remote,cat).crouch>.75,'allow for time in transit');
  followJump(remote,{a:1,j:jumpSample({air:true,v:-4.1})},0);
  assert(poseFor(remote,cat).reach>.9);
  followJump(remote,{a:0},0);
  settleTimers(remote,.07);
  followJump(remote,{a:0},0);
  assert(poseFor(remote,cat).land>.95,'ground updates do not restart the landing');
  settleTimers(remote,.4);
  assert.equal(remote.impact,0);
}
console.log('PASS · Lili and Winter, 15/30/60 Hz, floor and sofa, jump locks, remote poses');
