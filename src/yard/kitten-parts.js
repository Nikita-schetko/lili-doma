import * as T from 'three';
import {shingle} from './kitten-boards.js';
import {makeCat} from './cats.js';
import {floorY} from './layout.js';
import {snowAt} from './ground.js';
import {heightAt,raise} from './terrain.js';

// Пуговка to look at and to hear, see kitten.js: one little cat and the boards she hides
// behind. The boards are gone when she has moved in. Who touches whom is found here, because
// only the models know where a nose, a paw or the tip of a tail is at this moment.
const {PI,sin,cos,min,max,abs}=Math;
// She is as high as his chest.
export const SIZE=.66;
const MID=.118;

export function makeKittenParts({season,models}){
  const root=new T.Group(),outer=new T.Group(),inner=new T.Group(),kit=makeCat('button',season),boards=shingle(season);
  root.name='Kitten';outer.name='Button';kit.root.traverse(o=>{if(o.isMesh)o.castShadow=false});
  inner.position.y=MID*SIZE;inner.add(kit.root);outer.add(inner);root.add(boards,outer);outer.visible=false;
  const v=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),seatAt=new T.Vector3(),seatTurn=new T.Quaternion(),flatTurn=new T.Quaternion(),pose={},up=new T.Vector3(0,1,0),fore=new T.Vector3();
  const model=(h,walk)=>h==='girl'?models.girl:h==='dog'?models.dog:h==='red'?models.red():models.cat;
  const spot=(h,part)=>{const m=model(h);if(!m||!m.points)return null;const p=m.points[part];return Array.isArray(p)?p[0]:p||null};
  const handOf=()=>models.girl.left||models.girl.hand;
  let late=0,snow=0;

  // Where her own places are this moment, seen from a hero: what his nose, paw or hand is after.
  function reach(g,k){
    for(const t of k.touch){
      if(!(t.k>.001)||!t.h)continue;
      const b=g.bodyOf(t.h),f=b&&b.fun,p=kit.points[t.part]||kit.nose;if(!f)continue;
      p.getWorldPosition(v);v.y-=heightAt(v.x,v.z);const x=v.x-b.x,z=v.z-b.z,s=sin(b.heading),c=cos(b.heading),ax=x*c-z*s+t.dx,ay=v.y-b.y+t.dy,az=x*s+z*c+t.dz;
      if(t.by==='hand'){f.lx=ax;f.ly=ay;f.lz=az}else if(t.by==='paw'){f.px=ax;f.py=ay;f.pz=az}else{f.ax=ax;f.ay=ay;f.az=az}
    }
  }
  function update(dt,t,g,walk,camera){
    if(!g)return;
    const k=g.k,mode=g.mode();
    boards.visible=!g.settled();g.spots.tall=!!camera&&camera.aspect<1;
    // The tip of his tail for her eyes.
    const boss=g.boss(),tail=boss&&spot(boss,'tail');
    if(tail){tail.getWorldPosition(v);v.y-=heightAt(v.x,v.z);g.spots.tail.x=v.x;g.spots.tail.y=v.y;g.spots.tail.z=v.z;g.spots.tail.ok=true}else g.spots.tail.ok=false;
    const lead=walk.lead(),far=Math.hypot(k.x-lead.x,k.z-lead.z);
    outer.visible=k.seen&&far<40;
    // The walk stands still while the car drives. She has gone behind a bush: never near its wheels.
    const car=walk.car;if(car&&car.riding()&&car.car&&Math.hypot(k.x-car.car.x,k.z-car.car.z)<6)outer.visible=false;
    if(!outer.visible)return;
    // On her own feet, or on somebody: then the place on his model carries her.
    // She is so light that she walks on top of the shovelled snow.
    if(season==='winter'){snow+=(max(0,snowAt(k.x,k.z)-.012)*.92-snow)*(1-Math.exp(-dt*14));k.snow=snow}
    v.set(k.x,k.y+k.up+snow,k.z);e.set(0,k.heading+k.yaw,0);q.setFromEuler(e);
    if(k.seat&&k.on>0){
      const p=spot(k.seat.h,k.seat.part)||spot(k.seat.h,'back');
      if(p){
        p.getWorldPosition(seatAt);seatAt.y-=heightAt(seatAt.x,seatAt.z);p.getWorldQuaternion(seatTurn);
        // Of his leaning she takes along what goes forward and to the side, softened; the turn is his.
        fore.set(0,0,1).applyQuaternion(seatTurn);const h=Math.atan2(fore.x,fore.z);
        e.set(-Math.asin(max(-1,min(1,fore.y)))*.6,h,0);flatTurn.setFromEuler(e);
        const f=k.seat.f||0,s=sin(h),c=cos(h),w=k.on;
        const dh=k.heading-(g.bodyOf(k.seat.h)||k).heading;
        v.x+=(seatAt.x+s*f-v.x)*w;v.y+=(seatAt.y+(k.seat.up||0)+k.up-v.y)*w;v.z+=(seatAt.z+c*f-v.z)*w;
        flatTurn.multiply(seatTurn.setFromAxisAngle(up,k.seat.h==='dog'||k.on<1?dh:0));q.slerp(flatTurn,w)
      }
    }
    outer.position.copy(v);outer.quaternion.copy(q);raise(outer,1-min(1,k.seat&&k.on||0));
    // Flattened she gets broader, stretched she gets thinner. She turns over about the middle of her body.
    const s=k.squash,wide=SIZE*(1-.35*s),tall=SIZE*(1+s*(1-.55*(abs(sin(k.roll/2)))));
    inner.position.set(0,MID*SIZE,0);inner.rotation.set(k.pitch,0,k.roll);kit.root.scale.set(wide,tall,wide);kit.root.position.y=-MID*tall;
    outer.updateMatrixWorld(true);
    Object.assign(pose,k);pose.speed=k.speed/SIZE;pose.gx=pose.gy=pose.gz=0;
    if(k.paws&&k.grab>0){
      const p=k.paws.part==='hand'?handOf():spot(k.paws.h,k.paws.part);
      if(p){p.getWorldPosition(v);kit.root.worldToLocal(v);
        // Never farther than her arms are long.
        const l=Math.hypot(v.x,v.y-.17,v.z-.08),m=min(1,.24/max(.001,l));pose.gx=v.x*m;pose.gy=.17+(v.y-.17)*m;pose.gz=.08+(v.z-.08)*m}else pose.grab=0
    }else pose.grab=0;
    late+=dt;if(far<14||late>.045){kit.update(late,pose);late=0}
    kit.live.shade.value=k.dark;
    outer.updateMatrixWorld(true);reach(g,k)
  }

  // ---- What she says and what he answers
  function event(what,d,o){
    const {x,y,z}=d,at={x,z},gain=d.gain||1,top=(y||floorY)+.24;
    switch(what){
      case 'pi':o.play('kitten-pi',at,1.1*gain,{n:d.n||0});break;
      case 'sing':o.play('kitten-sing',at,1.1,{n:d.n||0});break;
      case 'chi':o.play('kitten-chi',at,1);o.burst('puffs',x+.1,.12,z,.4);break;
      case 'growl':o.play('kitten-growl',at,.9);break;
      case 'hint':if(o.loud(at)>.2&&d.n<0)o.say('Ой! Кто там пищит?',2.6);break;
      case 'ring':o.ring&&o.ring(x,z);break;
      case 'mur':o.play('purr',at,1);o.burst('hearts',x,y,z,.4);break;
      case 'purr':o.play('purr',at,.9);break;
      case 'mew':o.meow?o.meow(d.h):o.play('cat',at,.8);break;
      case 'mama':o.play('kitten-mama',at,d.soft?.7:1);break;
      case 'swish':o.play('kitten-swish',at,.7);o.burst('puffs',x,y||.05,z,.3);break;
      case 'step':o.play('paws',at,.5);if(d.n>2)o.hearts(x,top,z);break;
      case 'jump':o.play('boing',at,.5);o.burst('puffs',x,.05,z,.5);break;
      case 'pat':o.play('kitten-pat',at,gain);break;
      case 'plop':o.play('kitten-plop',at,gain);o.burst('puffs',x,.05,z,.5);break;
      case 'ruffle':o.play('kitten-ruffle',at,.8);break;
      case 'nose':o.play('nose',at,.9);o.burst('smack',x,top-.05,z,.55);break;
      case 'lick':o.play('kitten-lick',at,d.big?1:.8,{n:d.big?1:0});break;
      case 'love':o.hearts(x,top+.05,z);break;
      case 'leaves':o.play('rustle',at,.8);o.burst(o.winter?'snow':'leaves',x,(y||2.2)-.05,z,.6);break;
      case 'rustle':o.play('rustle',at,.4*gain);break;
      case 'sniffs':o.play('sniffs',at,.6);break;
      case 'dogchi':o.play('kitten-dogchi',at,1);break;
      case 'puff':o.burst('puffs',x,.08,z,1);break;
      case 'zzz':o.play('kitten-zzz',at,.6);break;
      case 'tired':o.play('kitten-pi',at,.8,{n:2});break;
      case 'hopon':case 'hopoff':o.play('kitten-pat',at,.8);break;
      case 'hello':o.hearts(x,top,z);break
    }
  }
  return {root,update,event,kit,boards,dispose(){root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})}}
}
