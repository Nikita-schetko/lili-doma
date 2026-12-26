// How they look while they hide, on every screen alike, see seek.js: numbers for faces and limbs in the
// words of `plain` in antics.js, how deep somebody sits in the leaves, who lies flat under a bench. All
// of it hangs on the body only as long as the round lasts, undress() takes it off again.
import {calm,plain} from '../antics.js';
import {cat} from './seek-places.js';
const {PI,sin,cos,abs,min,max}=Math;
const worn=new Map(),fields=['sink','tilt','bank','tumble'];
const suit=b=>{let q=worn.get(b);if(!q)worn.set(b,q={fun:Object.assign({},plain),fx:Object.assign({},calm),sink:0,tilt:0,bank:0,gone:0,creep:0,on:false});return q};
export function undress(b){
  const q=worn.get(b);if(!q||!q.on)return;
  if(b.fun===q.fun)b.fun=null;if(b.fx===q.fx)b.fx=null;
  for(const k of fields)b[k]=0;if(q.gone){b.gone=0}if(q.creep)b.creep=0;q.on=false;q.sink=q.tilt=q.bank=q.gone=q.creep=0
}
// What they do in each place: numbers for `fun`, `sink`: how deep (below 0: raised), `tilt`: lying down.
// `u` is 1 while he looks out and 0 when he ducks, `n`: the seeker is right in front of him.
const aims={};
function act(h,kind,u,n,t){
  const a=aims;for(const k in a)delete a[k];a.sink=a.tilt=a.white=0;const kid=h==='girl',dog=h==='dog',shiver=sin(t*41)*n;
  // Eyes wide open while he looks about, squeezed shut when she is near: whoever sees nothing is not seen.
  a.wide=.5*u*(1-n);a.shut=n>.4?1:0;a.hy=(kid?.5:.6)*u*(1-n)*sin(t*1.7);a.hz=.03*shiver;
  if(kid){a.left=a.right=1;a.flat=1;a.rx=-.05;a.lx=.05;a.rz=a.lz=.17;a.ry=a.ly=.735;a.laugh=.2}
  switch(kind){
    case 'bush':case 'heap':case 'boughs':
      // The girl stands in it up to her chin, the small ones have climbed up a little.
      if(kind==='boughs'){if(kid)a.kneel=1;else a.sit=1;break}
      if(kind==='heap'){if(kid){a.kneel=1;a.sink=.30-.16*u}else{a.sit=1;a.sink=dog?.31-.34*u:.12-.30*u}}
      else if(kid)a.sink=.80-.62*u;else{a.sit=1;a.sink=dog?.24-.46*u:.12-.52*u}
      a.white=1;break;
    case 'trunk':
      // Both arms round it, the cheek at the bark.
      if(kid){a.flat=0;a.rx=-.10;a.lx=.10;a.ry=1.0;a.ly=.86;a.rz=a.lz=.27;a.hy=.9;a.lean=.05;a.neck=-.4*n;a.shut=max(n,.6)}
      else{a.rear=1;a.hands=1;a.hh=dog?.62:.42;a.hd=dog?.36:.24;a.hy=.7;a.shut=max(n,.5);a.wag=1-n}break;
    case 'bench':
      if(kid){a.tilt=PI/2;a.sink=-.17;a.rx=-.12;a.lx=.12;a.ry=a.ly=1.36;a.rz=a.lz=.12;a.hx=-.5;a.hy*=.6}
      else if(dog){a.low=1;a.splat=1;a.wag=1-n;a.hx=-.1}else a.creep=1;break;
    case 'castle':
      a.sink=-.44;if(kid){a.hip=1;a.hipy=.15;a.bend=.42;a.hx=-.15;a.rx=-.16;a.lx=.16;a.ry=a.ly=.42;a.rz=a.lz=.26}else{a.sit=1;a.sink=-.44+.2*(1-u)}break;
    case 'sand':if(kid)a.seat=1;else a.sit=1;a.shut=1;a.hy=0;break;
    case 'wall':
      if(kid){a.flat=1;a.rx=-.30;a.lx=.30;a.ry=a.ly=.62;a.rz=a.lz=-.02;a.puff=.9;a.lean=-.12;a.laugh=0}else{a.sit=1;a.puff=.9;a.squash=.5}
      a.wide=.9*(1-n);break;
    case 'table':if(kid){a.tilt=PI/2;a.sink=-.17;a.rx=-.12;a.lx=.12;a.ry=a.ly=1.36;a.rz=a.lz=.12;a.hx=-.5;a.hy*=.6}else{a.low=.7;a.sit=dog?0:.6}break
  }
  return a
}
// Hands or paws over the eyes, with the face to the tree.
function blind(h,t){
  const a=aims;for(const k in a)delete a[k];a.sink=a.tilt=a.white=0;a.shut=1;
  if(h==='girl'){a.right=a.left=1;a.flat=1;a.rx=-.055;a.lx=.055;a.ry=a.ly=1.235;a.rz=a.lz=.155;a.hx=.22;a.lean=.12;a.hz=.05*sin(t*2.6)}
  else{a.sit=1;a.hx=.35;a.hz=.10*sin(t*2.6);a.droop=.4;a.paw=1;a.px=0;a.py=h==='dog'?.62:.40;a.pz=h==='dog'?.30:.20}
  return a
}
// A hand behind the ear, the nose at a mitten, eyes like saucers, a yell.
function sense(h,what,t,u){
  const a=aims;for(const k in a)delete a[k];a.sink=a.tilt=a.white=0;const kid=h==='girl';
  if(what==='ear'){a.wide=.5;a.hz=-.26+.05*sin(t*1.7);a.hy=.35*sin(t*.9);if(kid){a.right=1;a.flat=1;a.rx=-.155;a.ry=1.11;a.rz=.05}}
  else if(what==='nose'){a.hx=.35;a.wag=1;if(kid){a.lean=.7;a.right=a.left=1;a.rx=-.12;a.lx=.12;a.ry=a.ly=.55;a.rz=a.lz=.2}}
  else if(what==='eye'){a.wide=1;a.neck=.5;a.hy=.8*sin(t*2.6);if(kid){a.right=1;a.flat=1;a.rx=-.09;a.ry=1.27;a.rz=.13}}
  else{const k=sin(PI*min(1,u/1.1));a.mouth=k;a.hx=-.35*k;a.puff=k;a.wide=.6;if(kid){a.right=a.left=1;a.rx=-.17;a.lx=.17;a.ry=a.ly=1.1;a.rz=a.lz=.1}}
  return a
}
// Lili creeps like a dog in a cartoon: her belly over the grass, and one forepaw after the other hangs in the air
// for a moment, before it is put down very, very carefully. Also for «Тише едешь». `t` goes with her steps.
export function tiptoe(a,t,v=1){
  const u=(t*1.15)%1,up=min(1,max(0,1.25*sin(u*PI)))*v;
  a.low=.8*v;a.hx=.10+.10*up;a.neck=-.4*v;a.droop=.7;a.squash=.12*v*sin(u*PI);a.lefty=((t*1.15)|0)%2;a.paw=up;a.px=a.lefty?.06:-.06;a.py=.30;a.pz=.33;a.wide=.7;return a
}
// On tiptoe past the one who seeks: like a thief in a cartoon.
function sneak(h,t){
  const a=aims;for(const k in a)delete a[k];a.sink=a.tilt=a.white=0;a.wide=.7;a.hy=.55*sin(t*2.3);
  if(h==='girl'){a.lean=.30;a.right=a.left=1;a.rx=-.16;a.lx=.16;a.ry=.98+.05*sin(t*7);a.ly=.98-.05*sin(t*7);a.rz=a.lz=.24;a.neck=.2}
  else if(h==='dog')tiptoe(a,t);else a.creep=.8;
  return a
}
export function dress(b,h,s,{seeker,phase,time,place,since,acting,act:doing='',actT=0,creep=false,held=false},dt){
  const masked=s.mode==='mask',blinded=seeker&&phase==='hide'&&(b.pace||0)<.6,flip=since<.62&&!!s.by,q=suit(b);
  const kind=place?place.kind:'';
  if(!masked&&!kind&&!blinded&&!flip&&!doing&&!creep){if(q.on&&!(q.k>.02&&!acting)){undress(b);return}if(!q.on)return}
  if(!q.on){q.on=true;for(const k in plain)q.fun[k]=0;q.k=0}
  const e=1-Math.exp(-dt*11),a=kind?act(h,kind,s.hop>0?1+.5*sin(PI*min(1,s.hop/.62)):s.peep,s.near||0,time+s.i):blinded?blind(h,time):masked||flip?null:doing?sense(h,doing,time,actT):creep?sneak(h,time):null;
  q.k+=((a&&!acting?1:0)-q.k)*e;if(q.k<.004)q.k=0;
  const f=q.fun,far=/^(rx|ry|rz|lx|ly|lz|hh|hd|px|py|pz|hipy|hipz)$/;
  if(a){for(const k in plain)if(k!=='k'){const v=a[k]||0;f[k]=q.k<.12&&far.test(k)?v:f[k]+(v-f[k])*e}}
  f.k=q.k;f.shut=max(f.shut,0);if(!b.fun||b.fun===f)b.fun=q.k>0?f:null;
  // Flat on the ground as on the hunt: that comes with his body, see hunt.js.
  const c=a&&a.creep&&!acting?a.creep:0;if(c||q.creep){q.creep+=(c-q.creep)*e;if(q.creep<.02&&!c)q.creep=0;b.creep=q.creep}
  // The breath held, cheeks like balloons, and it shakes him all the same.
  if(held&&a){f.puff=1;f.shut=1;f.mouth=0;f.laugh=0;f.squash=.35+.12*sin(time*23);f.hz=.05*sin(time*31)}
  // Trembling with laughter: the whole of him.
  if(s.shiver>0&&a){f.laugh=1;f.hz=.12*sin(time*17)*min(1,s.shiver)}
  q.sink+=((a?a.sink:0)-q.sink)*e;q.tilt+=((a?a.tilt:0)-q.tilt)*e;b.sink=abs(q.sink)<.002?0:q.sink;b.tilt=abs(q.tilt)<.002?0:q.tilt;
  b.tumble=flip&&!acting?since/.62:0;
  if(flip&&!acting)b.sink=b.sink-(.34*sin(PI*min(1,since/.62)));
  q.fx.white+=((a?a.white:0)-q.fx.white)*e;if(q.fx.white>.01){if(!b.fx||b.fx===q.fx)b.fx=q.fx}else if(b.fx===q.fx)b.fx=null;
  // In a disguise he himself is not drawn at all.
  if(masked){q.gone=1;b.gone=1}else if(q.gone){q.gone=0;b.gone=0}
}
export {cat};
