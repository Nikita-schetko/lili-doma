import * as T from 'three';
import {makeWinter} from '../winter.js';

const {sin,max,abs,exp,hypot}=Math;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
const ease=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)};
const near=(a,b)=>abs(a-b)<.002;
const rgb=c=>new T.Color(c);

// Ryzhik, for a player. He has the bones, the manners and the fur of Winter,
// only wider, and is painted anew: every colour comes from the place of the
// vertex in the resting pose, so a stripe runs on from the skin into the hair.
const back=rgb(0xe68a3a),side=rgb(0xf0a14e),stripe=rgb(0xa94c1b),cream=rgb(0xfff0da).multiplyScalar(1.1),peach=rgb(0xffdcae);
const pink=rgb(0xf2a797),blush=rgb(0xc9685f),kohl=rgb(0x4a2418);
const irisTop=rgb(0x6d8d1c),irisLow=rgb(0xe3ee62),glint=rgb(0xf8ffe0);
const noseTop=rgb(0xf39a90),noseLow=rgb(0xb9574f);

// Soft stripes: 0 between them, 1 in the middle. `wide` is the share they take.
const bars=(phase,wide=.5)=>ease(-.42,.42,sin(phase)-1+2*wide);
// How close (x,y) is to a stroke from a to b.
function stroke(x,y,ax,ay,bx,by,r){
  const dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy));
  return ease(r*1.5,r*.55,hypot(x-ax-dx*t,y-ay-dy*t))
}

// Each painter gets a point and its normal in the space of the part.
const coat={
  Spine(c,x,y,z,nx,ny,nz){
    c.copy(side).lerp(back,ease(-.1,.85,ny));
    const chest=ease(.3,.75,nz)*ease(.05,.13,z),belly=ease(-.18,-.62,ny);
    // Ribs of colour hang from a dark line along the back and thin out below.
    const flank=bars(z*84+3.4*abs(x)+9*y+.7*sin(z*23),.30+.2*ease(-.05,.1,y))*ease(-.075,-.01,y);
    const line=ease(.026,.012,abs(x))*ease(.5,.75,z>0?max(ny,-nz):ny);
    const pale=max(belly,chest);c.lerp(stripe,.92*max(flank,line)*(1-pale)).lerp(cream,pale)
  },
  Head(c,x,y,z,nx,ny,nz){
    const a=abs(x),face=ease(.0,.05,z),behind=1-face;
    c.copy(side).lerp(back,ease(.02,.09,y)*.8+.25*behind);
    // The M: two legs over the eyes, a notch between them.
    let m=max(stroke(a,y,.061,.038,.041,.080,.0085),stroke(a,y,.041,.078,0,.045,.0078))*face;
    // From the crown the lines run on down to the neck, seen from behind.
    m=max(m,bars(a*150+1.1,.42)*ease(.0,-.03,z)*ease(-.07,-.02,y));
    m=max(m,bars(a*150+1.1,.42)*ease(.075,.095,y));
    // Two lines on each cheek, from the corner of the eye backwards.
    const cheek=ease(.068,.086,a)*ease(.085,.06,z)*ease(-.075,-.04,z);
    m=max(m,cheek*max(stroke(z,y,.075,.004,-.05,-.012,.0085),stroke(z,y,.07,-.028,-.04,-.048,.008)));
    const ring=exp(-(((a-.052)/.040)**2+((y-.004)/.036)**2))*face;
    c.lerp(peach,ring*.8).lerp(stripe,.95*m);
    c.lerp(cream,max(ease(-.016,-.045,y)*ease(.02,.06,z),ease(-.045,-.075,y)*.8))
  },
  Ear(c,x,y,z,nx,ny,nz,s){
    // The middle and the depth of the horn at this height.
    const t=clamp((y+.015)/.125),mid=s*.034*t*t,w=.05*(1-t)+.008;
    const inside=ease(.80,.55,abs(x-mid)/w)*ease(-.022,-.010,z+.006*t)*ease(.12,.3,t)*ease(.96,.8,t);
    c.copy(side).lerp(back,.8).lerp(stripe,.55*ease(.35,1,t)).lerp(pink,inside)
  },
  Tail(c,x,y,z){
    c.copy(side).lerp(back,.6);
    c.lerp(stripe,.92*max(bars(y*112-1.2,.44)*ease(.012,.045,y),ease(.345,.372,y)))
  },
  Shoulder(c,x,y,z,nx,ny,nz,s){
    c.copy(side).lerp(stripe,.8*bars(y*98+z*22+.8,.40)*ease(-.2,.35,nx*s));
    c.lerp(cream,.85*ease(.1,.75,-nx*s))
  },
  Forearm(c,x,y,z,nx,ny,nz,s){
    c.copy(side).lerp(stripe,.8*bars(y*98+.2,.40)*ease(-.45,.2,nx*s+.5*nz));
    c.lerp(cream,max(.85*ease(.2,.8,-nx*s),ease(-.075,-.1,y)))
  },
  Thigh(c,x,y,z,nx,ny,nz,s){
    c.copy(side).lerp(back,.35*ease(-.05,.06,y)).lerp(stripe,.84*bars(y*84-z*36+.6,.40)*ease(-.1,.4,nx*s));
    c.lerp(cream,.9*ease(.15,.75,-nx*s))
  },
  Shin(c,x,y,z,nx,ny,nz,s){
    c.copy(side).lerp(stripe,.8*bars(y*92+1.2,.40)*ease(-.45,.2,nx*s-.4*nz));
    c.lerp(cream,.85*ease(.2,.8,-nx*s))
  },
  Hock(c,x,y){c.copy(side).lerp(cream,ease(-.008,-.04,y))},
  Paw(c){c.copy(cream)}
};

// The bare parts: `r` is how light Winter's colour was, `shine` tells them apart.
// Two of them also move a little, that gives him his cheerful face.
const bare={
  Head(c,r,shine,ny,p){
    if(near(shine,.02))return;                                   // whiskers
    if(near(shine,.08))c.copy(noseLow).lerp(noseTop,clamp(r*7-.25));
    else if(r>.32)c.copy(cream).lerp(peach,.55*clamp(ny*1.2-.1)); // muzzle
    else if(r>.185)c.copy(back);                                 // whisker roots
    else if(r>.09){
      // The corners of the mouth go up.
      const k=ease(.012,.038,abs(p.x));
      c.copy(blush).multiplyScalar(.55);p.y+=.0055*k;p.z+=.002*k;p.x*=1+.06*k
    }else c.copy(kohl)
  },
  Eyes(c,r,shine,ny,p){
    if(near(shine,.13)){if(r>.05)c.copy(irisTop).lerp(irisLow,clamp((r-.075)/.5))}
    else if(r<.1){
      c.copy(kohl);if(shine)return;
      // The line of the lid cuts across Winter's eye and makes him stern. Here
      // it follows the round rim: up at the nose, in at the temple.
      const a=abs(p.x),out=clamp((a-.072)/.015);
      p.y+=.002+.003*clamp((.05-a)/.018)+.009*clamp((.032-a)/.008)-.006*out;p.x*=1-.06*out
    }
    else if(c.b>c.r*1.05)c.copy(glint)
  },
  // The lids of the shut eyes, see winter-acts.js.
  Squint(c,r,shine,ny){if(r>.1)c.copy(side).lerp(peach,.55*clamp(.5+.6*ny));else c.copy(kohl)},
  Paw(c,r,shine,ny){c.copy(cream).multiplyScalar(.92+.08*ny)}
};

function repaint(mesh,s,random){
  const g=mesh.geometry,{position:p,normal:n,uv,color}=g.attributes,c=new T.Color(),q=new T.Vector3();
  const paint=coat[mesh.name],plain=bare[mesh.name];
  for(let i=0;i<p.count;i++){
    const v=uv.getY(i);
    if(uv.getX(i)<0){
      if(!plain)continue;
      c.fromBufferAttribute(color,i);q.fromBufferAttribute(p,i);plain(c,c.r,v,n.getY(i),q);
      color.setXYZ(i,c.r,c.g,c.b);p.setXYZ(i,q.x,q.y,q.z);continue
    }
    if(!paint)continue;
    if(v<.62){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      paint(c,x,y,z,n.getX(i),n.getY(i),n.getZ(i),s);
      c.multiplyScalar((.9+.1*n.getY(i))*(1+.05*sin(151*x+78*z)*sin(115*y-82*x)));
      color.setXYZ(i,c.r,c.g,c.b);continue
    }
    // Four corners make one lock. It has the colour of its root, dark below.
    const x=(p.getX(i)+p.getX(i+1))/2,y=(p.getY(i)+p.getY(i+1))/2,z=(p.getZ(i)+p.getZ(i+1))/2;
    paint(c,x,y,z,n.getX(i),n.getY(i),n.getZ(i),s);c.multiplyScalar(.86+.3*random());
    for(let k=0;k<4;k++)color.setXYZ(i+k,c.r*(k<2?.76:1),c.g*(k<2?.76:1),c.b*(k<2?.76:1));
    i+=3
  }
}

// A little rounder than Winter. The joints and the length of the legs stay, so
// all his poses fit.
const shape={
  Spine(p){p.x*=1.07;if(p.y<0)p.y*=1.05}
};
for(const name of ['Shoulder','Forearm','Thigh','Shin','Hock','Paw'])shape[name]=p=>{p.x*=1.08;p.z*=1.05};
function reshape(g,move){
  const {position}=g.attributes,p=new T.Vector3();
  for(let i=0;i<position.count;i++){p.fromBufferAttribute(position,i);move(p);position.setXYZ(i,p.x,p.y,p.z)}
}

export function makeGinger(lightDevice=false){
  const cat=makeWinter(lightDevice),{root}=cat;
  let seed=2207;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  root.name='Ryzhik';
  root.traverse(o=>{
    if(!o.isMesh)return;
    // Which flank a leg is on: its joints below the first have no offset.
    let q=o;while(q.parent&&q.parent!==root&&abs(q.position.x)<.01)q=q.parent;
    repaint(o,q.position.x<0?-1:1,random);
    if(shape[o.name])reshape(o.geometry,shape[o.name])
  });
  // No pose touches these three, so his own figure stays.
  root.getObjectByName('Head').scale.set(1.12,1,1.02);
  root.getObjectByName('Tail').scale.set(1.2,.97,1.17);
  root.traverse(o=>{if(o.name==='Ear')o.scale.set(1.1,.76,1.05)});
  return cat
}
