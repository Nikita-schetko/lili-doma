import {projector} from './projector.js';
import * as T from 'three';
import {makeToy,makeBasket} from './fetch-models.js';
import {roomAt} from './world.js';
import {plane} from './kit.js';
import {shadowMap} from './surfaces.js';
import {pops} from './pops.js';
import {turn} from './navigation.js';
import {hooray} from './own.js';

const ground=.018, PI=Math.PI;
const $=id=>document.getElementById(id);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const size=t=>t.mesh.userData.halfHeight;
const target=(id,name,x,z)=>({id,name,x,z});
const basket=target('basket','Корзинка',.91,-3.54);
const guitar=target('guitar','Гитара',.99,-2.28);
const spots=[
  [target('duck','Утёнок',.96,-1.47),target('rope','Канатик',4.91,-3.30),target('bunny','Зайка',7.99,-3.33)],
  [target('duck','Утёнок',3.67,-5.87),target('rope','Канатик',.34,1.12),target('bunny','Зайка',-.95,-1.26)]
];
const resting={duck:-1.74,bunny:-.42,rope:.34};
const inBasket={duck:[.10,.228,.09],bunny:[-.137,.252,-.06],rope:[.037,.179,-.126]};

export function makeFetch(world,nav,s,{go,stop,sound,announce,burst,ball}){
  const fx=pops(world);
  const light=projector(world,s,{sound,announce,burst,go,stop,ball});
  const scene=world.scene,bag=makeBasket(),shadow=shadowMap();
  const toys=spots[0].map(t=>({...t,mesh:makeToy(t.id)}));
  bag.position.set(basket.x,ground,basket.z);bag.rotation.y=-.97;
  scene.add(bag);
  const pad=(size,opacity,colour=0x542338)=>{
    const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity,map:shadow,color:colour});
    const p=plane(scene,mat,0,.025,0,size,size,0,-PI/2);p.renderOrder=3;return p;
  };
  const under=pad(1.25,.44);
  under.position.set(basket.x,.024,basket.z);
  const halo=pad(.86,.82,0xffbd23);halo.renderOrder=2;
  halo.material.blending=T.AdditiveBlending;
  const twinkle=new T.Mesh(new T.OctahedronGeometry(.039),new T.MeshBasicMaterial({color:0xffd133}));
  scene.add(twinkle);
  for(const t of toys){
    scene.add(t.mesh);t.shadow=pad(t.id==='rope'?.56:.45,.58);
  }
  let enabled=false,held=null,flight=null,approach=null,shake=0,elapsed=0,turnBack=0,lock=0,round=0,dance=0,turnStart=0,pan=0;
  const total=()=>toys.reduce((n,t)=>n+Number(t.done),0);
  const complete=()=>total()===toys.length;
  function sync(){
    s.carry=!!held;
    $('hud').classList.toggle('roaming',enabled);
    $('fetch').hidden=!enabled;
    $('toss').hidden=!enabled||!held;
    $('throw').hidden=!enabled||!!held;
    $('packed').textContent=String(total());
    $('fetch').classList.toggle('ready',!!held||complete());
    $('fetch').setAttribute('aria-label',held?'Нести в корзинку':complete()?'Сыграть ещё раз':'Найти игрушку');
  }
  function place(t){
    t.mesh.position.set(t.x,ground+size(t),t.z);
    t.mesh.scale.setScalar(1);t.mesh.rotation.set(0,resting[t.id],0);
    t.shadow.position.set(t.x,.025,t.z);
  }
  function reset(free,again=false){
    light.reset();fx.clear();pan=dance=s.hop=0;enabled=free;held=flight=approach=null;
    shake=elapsed=turnBack=lock=s.dip=s.shake=0;
    round=again?(round+1)%spots.length:0;
    bag.visible=under.visible=free;twinkle.visible=halo.visible=false;
    toys.forEach((t,i)=>{
      Object.assign(t,spots[round][i],{done:false});
      scene.add(t.mesh);place(t);
      t.mesh.visible=t.shadow.visible=free;
    });
    sync();
  }
  reset(false);
  function targets(){return held?[basket]:toys.filter(t=>!t.done&&flight?.toy!==t)}
  function closest(){
    return targets().reduce((a,b)=>!a||dist(b,s.p)<dist(a,s.p)?b:a,null);
  }
  function cancel(){approach=null;turnBack=pan=dance=s.hop=0}
  function seek(t=closest()){
    if(!enabled||flight)return;
    light.reset();
    if(complete()&&t!==guitar){
      reset(true,true);announce('Новые тайники! Найди игрушки.',2.6);return;
    }
    if(!t)return;
    ball.reset();go(t,t.name);approach=t;turnBack=0;
  }
  function inRoom(id){
    const t=targets().find(p=>roomAt(p.x,p.z)?.id===id);
    if(t){seek(t);return true}
    return false;
  }
  function face(t){s.heading=Math.atan2(t.x-s.p.x,t.z-s.p.z)}
  function react(){
    if(!held||flight)return false;
    shake=.58;sound.play(held.id);
    fx.play({duck:1,bunny:2,rope:3}[held.id],world.grip.getWorldPosition(new T.Vector3()),s.p.y+.67);
    announce({duck:'Кря-кря!',bunny:'Зайка прыгает!',rope:'Тяни-тяни!'}[held.id],1.2);
    return true;
  }
  function lift(t){
    approach=null;stop();face(t);
    flight={toy:t,kind:'lift',age:0,duration:.49,start:t.mesh.position.clone()};
    t.shadow.visible=false;
  }
  function grip(t){
    world.grip.add(t.mesh);
    t.mesh.position.set(0,t.id==='bunny'?-.074:t.id==='duck'?-.024:.010,t.id==='rope'?-.018:.004);
    t.mesh.rotation.set(.03,t.id==='rope'?0:.37,t.id==='bunny'?.42:.09);
    t.mesh.scale.setScalar(.81);
    held=t;sync();shake=.31;turnBack=1.17;
    sound.play(t.id);burst(s.p);
    fx.play({duck:1,bunny:2,rope:3}[t.id],s.p,s.p.y+.78);
    announce('Неси в корзинку!',2.2);
  }
  function release(pack){
    if(!held||flight)return;
    const t=held;
    let end;
    if(pack){
      face(basket);
      const [x,y,z]=inBasket[t.id];
      end=new T.Vector3(basket.x+x,ground+y,basket.z+z);
    }else{
      // Probe the throwing lane, keeping every landing on navigable floor.
      // At a wall, try a shallow bounce to either side of the initial aim.
      for(const offset of [0,.6,-.6,1.3,-1.3,2.1,-2.1,PI]){
        const angle=s.yaw+offset;
        for(let d=.12;d<2.16;d+=.06){
          const x=s.p.x+Math.sin(angle)*d,z=s.p.z-Math.cos(angle)*d;
          if(!nav.valid(x,z,t.mesh.userData.radius+.025)){
            if(s.p.y>.16&&d<.59)continue;
            break;
          }
          if(d<.51||!nav.valid(x,z,.302)||dist({x,z},basket)<.67||
            toys.some(q=>q!==t&&!q.done&&dist(q,{x,z})<.4))continue;
          end=new T.Vector3(x,ground+size(t),z);
        }
        if(end)break;
      }
      if(!end){announce('Нужно чуть больше места!',1.7);return}
      face(end);
    }
    light.reset();cancel();stop();scene.attach(t.mesh);
    pan=pack?.67:0;
    flight={toy:t,kind:pack?'pack':'throw',age:0,duration:pack?.44:.68,
      start:t.mesh.position.clone(),initial:t.mesh.quaternion.clone(),end};
    held=null;sync();sound.play('tap');lock=1.22;
  }
  function moveToy(dt){
    const f=flight,t=f.toy,obj=t.mesh;
    const u=Math.min(1,(f.age+=dt)/f.duration),v=u*u*(3-2*u);
    if(f.kind==='lift'){
      s.dip=Math.sin(PI*u);
      const point=world.grip.getWorldPosition(new T.Vector3());
      obj.position.copy(f.start).lerp(point,Math.max(0,(v-.32)/.68));
      obj.scale.setScalar(1-.19*u);
      if(u>=1){flight=null;s.dip=0;grip(t)}
      return;
    }
    const pack=f.kind==='pack';
    const w=pack?u:Math.min(1,u/.77);
    obj.position.copy(f.start).lerp(f.end,w);
    obj.position.y+=4*(pack?.19:.34)*w*(1-w);
    if(!pack&&u>.77)obj.position.y+=.086*Math.sin(PI*(u-.77)/.23);
    obj.scale.setScalar(.81+(pack?-.013:.19)*v);
    const rot=new T.Quaternion().setFromEuler(new T.Euler(0,pack?-1:resting[t.id],pack?.18:0));
    obj.quaternion.copy(f.initial).slerp(rot,v);
    if(!pack)obj.rotateX(2*PI*w);
    t.shadow.visible=!pack;
    t.shadow.position.set(obj.position.x,.025,obj.position.z);
    t.shadow.material.opacity=.58/(1+3*Math.max(0,obj.position.y-size(t)));
    if(u<1)return;
    flight=null;
    if(pack){
      t.done=true;sync();burst(basket);fx.play(2,basket,.34);sound.play(complete()?'win':'found',total());
      announce(complete()?hooray+' Все игрушки в корзинке!':'В корзинке! Ищем дальше?',2.7);
    }else{
      t.x=f.end.x;t.z=f.end.z;place(t);sound.play(t.id);
    }
  }
  function tick(dt){
    if(!enabled)return;
    elapsed+=dt;lock-=dt;fx.tick(dt);light.tick(dt);
    if(pan>0){
      const step=Math.min(dt,pan);
      s.yaw+=step*1.15;pan-=step;
    }
    if(approach===guitar&&dist(guitar,s.p)<.24&&!s.air){
      stop();approach=null;sound.play('guitar');dance=2.04;turnStart=s.heading;
      fx.play(0,{x:1.74,z:-2.27},.82);announce('Лили танцует!',1.85);
    }
    if(dance>0){
      dance=Math.max(0,dance-dt);
      const t=1-dance/2.04;
      s.heading=turnStart+PI*2*t*t*(3-2*t);
      s.hop=.133*Math.abs(Math.sin(PI*6*t));
      s.speed=Math.abs(Math.sin(PI*6*t))*.58;
      return;
    }
    if(approach===guitar){halo.visible=twinkle.visible=false;return}
    if(flight)moveToy(dt);
    if(shake>0)shake=Math.max(0,shake-dt);
    s.shake=Math.sin(shake*31)*Math.sin(PI*shake/.58);
    if(held){
      const mesh=held.mesh;
      if(held.id==='bunny')mesh.rotation.x=.2+.53*s.shake;
      if(held.id==='rope')mesh.rotation.z=.09+.48*s.shake;
      if(held.id==='duck')mesh.scale.y=.81-.19*Math.abs(s.shake);
      if(turnBack>0){
        turnBack-=dt;
        if(s.speed>.01)turnBack=0;
        else s.heading+=turn(s.heading,-s.yaw-.57)*(1-Math.exp(-dt*5));
      }
    }
    const aim=approach||closest();
    const ready=aim&&!light.active()&&!flight&&!ball.position();
    halo.visible=twinkle.visible=!!ready;
    if(ready){
      halo.position.set(aim.x,.027,aim.z);
      halo.scale.setScalar((aim===basket?1.6:1)+Math.sin(elapsed*5)*.1);
      twinkle.position.set(aim.x,(aim===basket?.46:2*size(aim)+.15)+.046*Math.sin(elapsed*4),aim.z);
      twinkle.rotation.y=elapsed*2.3;twinkle.scale.y=1.49;
      // On the way into a hiding place, and in it, the toy at her feet has to wait.
      if(lock<=0&&!s.air&&s.p.y<.14&&!(s.nooks&&(s.nooks.busy()||s.nooks.coming()))&&dist(aim,s.p)<(held?.73:.49)){
        if(held)release(true);else lift(aim);
      }
    }
    for(const t of toys)if(!t.done&&t!==held&&flight?.toy!==t){
      t.mesh.rotation.z=Math.sin(elapsed*3.8)*(t===aim?.10:.025);
      if(t.id==='bunny')t.mesh.position.y=ground+size(t)+.075*Math.max(0,Math.sin(elapsed*3))**3;
    }
  }
  function pick(x,y){
    if(!enabled||flight)return false;
    const camera=world.camera,canvas=world.renderer.domElement;
    function near(o,margin){
      const p=o.getWorldPosition(new T.Vector3());
      if(dist(p,s.p)>6||roomAt(p.x,p.z)?.id!==s.room)return false;
      if(o===bag)p.y=.15;
      p.project(camera);
      if(p.z<0||p.z>1)return false;
      return Math.hypot(x-(p.x+1)*canvas.clientWidth*.5,y-(1-p.y)*canvas.clientHeight*.5)<margin;
    }
    if(light.pick(x,y)){approach=null;turnBack=pan=0;return true}
    if(held&&near(held.mesh,45))return react();
    if(near(bag,74)){seek();return true}
    for(const t of toys)if(!held&&!t.done&&near(t.mesh,50)){seek(t);return true}
    if(s.room==='lounge'){
      // Sample along the strings of the guitar baked into the sofa mesh.
      for(let i=0;i<12;i++){
        const q=new T.Vector3(1.77,.774,-3.045+i*.105).project(camera);
        if(q.z>=0&&q.z<1&&Math.hypot(x-(q.x+1)*canvas.clientWidth*.5,y-(1-q.y)*canvas.clientHeight*.5)<39){
          seek(guitar);return true
        }
      }
    }
    return false;
  }
  // For the girl who comes along at home: she stands neither in the basket nor on a toy.
  const occupied=(x,z)=>enabled&&(dist(basket,{x,z})<.75||toys.some(t=>!t.done&&t!==held&&flight?.toy!==t&&dist(t,{x,z})<.36));
  return {light,reset,seek,targets,pick,tick,cancel,inRoom,react,occupied,toss:()=>release(false),
    unpan:()=>{pan=0},busy:()=>flight?.kind==='lift',state:()=>({held:held?.id||'',count:total(),flight:flight?.kind||''})};
}
