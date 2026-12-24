// Run with node tests/camera.mjs. No browser, timer, or scene is required.
import assert from 'node:assert/strict';
import test from 'node:test';
import {followCamera} from '../src/follow.js';

const pi = Math.PI, deg = pi/180;
const angle = a => Math.atan2(Math.sin(a), Math.cos(a));
function near(a,b,limit=.5*deg) {
  const delta = Math.abs(angle(a-b));
  assert.ok(delta<=limit, 'expected '+(b/deg).toFixed(2)+'°, got '+(a/deg).toFixed(2)+'°');
}

function rig(hz, reduced=false, yaw=0) {
  globalThis.matchMedia = query => ({matches: reduced && query.includes('reduced-motion')});
  const s = {yaw, heading:pi-yaw, tilt:.32, follow:true, projecting:false};
  const cam = followCamera(s);
  let travel=0, lastDirection=yaw;
  // Sample the stick once per frame, then use the same physics substeps as drive().
  function frame(side,forward,manual=false) {
    const count = Math.ceil(1/hz/.017), dt=1/hz/count;
    for (let i=0;i<count;i++) {
      const basis=cam.basis(side,forward);
      const x=Math.cos(basis)*side+Math.sin(basis)*forward;
      const z=Math.sin(basis)*side-Math.cos(basis)*forward;
      const previous=s.yaw;
      cam.update(dt,x,z,manual,false);
      if (side || forward) {
        lastDirection=Math.atan2(x,-z);
        s.heading+=angle(Math.atan2(x,z)-s.heading)*(1-Math.exp(-21*dt));
      }
      assert.ok([s.yaw,s.tilt,s.heading,basis].every(Number.isFinite));
      travel+=Math.abs(s.yaw-previous);
    }
    return lastDirection;
  }
  function hold(seconds,side=0,forward=0,manual=false) {
    for(let i=0;i<Math.round(hz*seconds);i++) frame(side,forward,manual);
    return lastDirection;
  }
  return {s,cam,frame,hold,travel:()=>travel};
}

for(const hz of [15,30,60,90,120]) {
  test(hz+' Hz — a held stick keeps its world bearing and the camera settles',()=>{
    for(const reduced of [false,true]) {
      for(const [side,forward] of [[1,0],[-1,0],[0,-1],[1,1],[-.6,-.8],[0,1]]) {
        const start=2.84, goal=start+Math.atan2(side,forward);
        const r=rig(hz,reduced,start);
        for(let i=0;i<8*hz;i++) near(r.frame(side,forward),goal);
        near(r.s.yaw,goal);
        near(r.s.tilt,0);
        // Checking the final angle modulo 2π alone would miss complete circles.
        assert.ok(r.travel()<=Math.abs(angle(goal-start))+.02);
      }
    }
  });

  test(hz+' Hz — orbit, idle inspection, and movement after the grace period',()=>{
    const r=rig(hz);
    r.cam.orbit(.85);
    r.hold(3);
    near(r.s.yaw,.85);
    near(r.s.tilt,.32);
    r.hold(.2,1,0);
    r.cam.orbit(-.61);
    const manualYaw=r.s.yaw;
    near(r.hold(.25,1,0,true),.85-.61+pi/2);
    r.hold(.36,1,0);
    near(r.s.yaw,manualYaw);
    r.hold(2,1,0);
    near(r.s.yaw,.85-.61+pi/2);
  });

  test(hz+' Hz — free camera and explicit recenter',()=>{
    const r=rig(hz);
    r.hold(.16,1,0);
    r.s.follow=false;
    r.cam.reset();
    r.cam.orbit(-.4);
    const yaw=r.s.yaw;
    r.hold(3,0,-1);
    near(r.s.yaw,yaw);
    r.cam.center();
    r.hold(2);
    near(r.s.yaw,pi-r.s.heading);
    near(r.s.tilt,0);
    assert.equal(r.s.follow,false);
    const centered=r.s.yaw;
    r.hold(3,1,0);
    near(r.s.yaw,centered);
  });

  test(hz+' Hz — stick toward viewer, then straight up without a release',()=>{
    for(const duration of [.32,2.5]) {
      const r=rig(hz,false,-.84);
      r.hold(duration,0,-1);
      const aligned=r.s.yaw;
      if(duration>2) near(aligned,pi-.84);
      near(r.frame(0,1),aligned);
      near(r.hold(2,0,1),aligned);
      near(r.s.yaw,aligned);
    }
  });

  test(hz+' Hz — a release allows another screen-relative turn',()=>{
    const r=rig(hz);
    for(let i=1;i<=5;i++) {
      near(r.hold(2,1,0),i*pi/2);
      near(r.s.yaw,i*pi/2);
      r.frame(0,0);
    }
  });
}

test('Touch drift — a finger held sideways with two degrees of wobble',()=>{
  const motion=[];
  for(const hz of [15,30,60,120]) {
    const r=rig(hz);
    r.hold(2,1,0);
    const yaw=r.s.yaw;
    for(let i=0;i<hz*10;i++) {
      const a=pi/2+2*deg*Math.sin(2*pi*4*i/hz);
      r.frame(Math.sin(a), Math.cos(a));
    }
    motion.push([hz,Math.round(Math.abs(r.s.yaw-yaw)/deg)]);
  }
  assert.ok(motion.every(([,drift])=>drift<30), 'Extra yaw [Hz, degrees] '+JSON.stringify(motion));
});

test('Returning the stick to twelve through either edge of its travel', t=>{
  // Distinguish a continuous thumb sweep from a single change of input.
  for(const hz of [15,30,60,120]) {
    const turns=[];
    for(const sign of [-1,1]) {
      const r=rig(hz);
      r.hold(2.4,0,-1);
      const back=r.s.yaw, count=Math.round(.55*hz);
      let previous=back, jump=0;
      for(let i=1;i<=count;i++){
        const a=sign*pi*(1-i/count);
        const direction=r.frame(Math.sin(a), Math.cos(a));
        jump=Math.max(jump,Math.abs(angle(direction-previous)));
        previous=direction;
      }
      const settled=r.s.yaw;
      near(r.hold(2,0,1),settled);
      near(r.s.yaw,settled);
      assert.ok(Math.abs(angle(settled-back))<8*deg && jump<12*deg, 'U-turn should keep moving straight ahead');
      turns.push({side:sign<0?'left':'right',extraYaw:Math.round(angle(settled-back)/deg),
        largestStep:Math.round(jump/deg)});
    }
    t.diagnostic(hz+' Hz, angles in degrees '+JSON.stringify(turns));
  }
});
