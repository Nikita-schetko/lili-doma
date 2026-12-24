import * as T from 'three';
import {plane, texture} from './kit.js';
import {shadowMap} from './surfaces.js';

const R = .112, floor = .018;

function paintBall(c, w, h) {
  c.fillStyle='#f4313a';
  c.fillRect(0,0,w,h);
  for (const [width,color] of [[67,'#ac2833'],[62,'#fff4bd'],[48,'#ffbd12']]) {
    c.fillStyle=color;
    c.fillRect(0,(h-width)/2,w,width);
  }
  for (let i=0; i<5; i++) {
    const cx=w*(i+.5)/5;
    c.beginPath();
    for(let j=0; j<10; j++){
      const a=Math.PI*j/5, r=j%2?13:29;
      c.lineTo(cx+r*Math.sin(a),h/2-r*Math.cos(a));
    }
    c.closePath();
    c.lineJoin='round';
    c.strokeStyle='#dc432a'; c.lineWidth=8; c.stroke();
    c.fillStyle='#fff9ce'; c.fill();
  }
}

export function makeBall(scene, blocks) {
  const ball = new T.Mesh(new T.SphereGeometry(R,32,20), new T.MeshPhongMaterial({
    map:texture(512,256,paintBall), shininess:42, specular:0x53433a
  }));
  scene.add(ball);
  const shade=plane(scene,new T.MeshBasicMaterial({
    map:shadowMap(),color:0x53202d,transparent:true,depthWrite:false
  }),0,0,0,.386,.386,0,-Math.PI/2);
  shade.renderOrder=3;

  const pos=ball.position, vel=new T.Vector3(), axis=new T.Vector3();
  let age=0, ground=floor;

  function reset(){
    ball.visible=shade.visible=false;
  }
  reset();

  // Sweep each axis against the near face of every expanded box. This also
  // applies to the initial offset, even when Lili is facing a very thin wall.
  function roll(dt) {
    const ox=pos.x, oz=pos.z;
    let x=ox+vel.x*dt, z=oz+vel.z*dt;
    for (const b of blocks) {
      if (pos.y-R>=b.h-1e-6 || oz<=b.z0-R || oz>=b.z1+R) continue;
      if (ox<=b.x0-R && x>b.x0-R) x=b.x0-R;
      if (ox>=b.x1+R && x<b.x1+R) x=b.x1+R;
    }
    if (x!==ox+vel.x*dt) vel.x*=-.76;
    for (const b of blocks) {
      if (pos.y-R>=b.h-1e-6 || x<=b.x0-R || x>=b.x1+R) continue;
      if (oz<=b.z0-R && z>b.z0-R) z=b.z0-R;
      if (oz>=b.z1+R && z<b.z1+R) z=b.z1+R;
    }
    if (z!==oz+vel.z*dt) vel.z*=-.76;
    pos.x=x; pos.z=z;
    ground=floor;
    for (const b of blocks) {
      if (x>b.x0-R && x<b.x1+R && z>b.z0-R && z<b.z1+R) ground=Math.max(ground,b.h);
    }
    const distance=Math.hypot(x-ox,z-oz);
    if (distance>0) ball.rotateOnWorldAxis(axis.set(z-oz,0,ox-x).normalize(),distance/R);
  }

  function shadow() {
    const gap=Math.max(0,pos.y-ground-R);
    shade.position.set(pos.x,ground+.005,pos.z);
    shade.scale.setScalar(1+.42*gap);
    shade.material.opacity=.52/(1+gap*2.5);
  }

  function launch(p,yaw) {
    age=0;
    pos.set(p.x,p.y+.6,p.z);
    vel.set(3.72*Math.sin(yaw),2.04,-3.72*Math.cos(yaw));
    ball.rotation.set(.27,-yaw,.54);
    ball.visible=shade.visible=true;
    for (let i=0;i<12;i++) roll(.01);
    shadow();
  }

  // A thin partition can fit inside the catch radius.
  function clearReach(p) {
    const dx=pos.x-p.x, dz=pos.z-p.z;
    for (const b of blocks) {
      if (b.h<=Math.max(p.y,pos.y-R)+1e-6) continue;
      const x0=(b.x0-p.x)/(dx||1e-9), x1=(b.x1-p.x)/(dx||1e-9);
      const z0=(b.z0-p.z)/(dz||1e-9), z1=(b.z1-p.z)/(dz||1e-9);
      if (Math.max(0,Math.min(x0,x1),Math.min(z0,z1))<=Math.min(1,Math.max(x0,x1),Math.max(z0,z1))) return false;
    }
    return true;
  }

  function tick(dt,p) {
    if (!ball.visible) return false;
    const n=Math.ceil(dt*120);
    for (let i=0;i<n;i++) {
      const h=dt/n;
      age+=h;
      roll(h);
      vel.y-=10.6*h;
      pos.y+=vel.y*h;
      let drag=Math.exp(-.19*h);
      if (pos.y<=ground+R) {
        pos.y=ground+R;
        if (vel.y<-.58) {
          vel.y*=-.63;
          drag*=.81;
        } else {
          vel.y=0;
          drag=Math.max(0,1-1.65*h/(Math.hypot(vel.x,vel.z)||1));
        }
      }
      vel.x*=drag;
      vel.z*=drag;
      if (age>=.45 && pos.y<p.y+.67 && Math.hypot(pos.x-p.x,pos.z-p.z)<.47 && clearReach(p)) {
        reset();
        return true;
      }
    }
    shadow();
    return false;
  }

  function position(){
    return ball.visible ? {x:pos.x,z:pos.z} : null;
  }
  return {launch,reset,tick,position};
}
