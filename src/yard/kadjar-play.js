import {kadjar} from './front.js';
import {floorY} from './layout.js';
import {turn,clamp} from '../navigation.js';
import {prepareJump,resetJump} from '../leap.js';

// The family car and its five jokes. Like walk.js this knows nothing about
// polygons: numbers from 0 to 1 go to kadjar.js, words and noises to `emit`.
// Nothing here can be lost or done wrong. Whatever is called off, release()
// puts the car on its place and everybody next to it.
const {PI,sin,cos,min,max,abs,hypot,atan2,atan,sqrt,exp,ceil,floor,round}=Math;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const ease=(dt,k)=>1-exp(-dt*k);
const soft=u=>u*u*(3-2*u);
const ids=['beep','trunk','wash','ride','disco'];
const near=4.2;
// Inside the car: x to the left, z to the nose. The seats of the model are the
// same places; here they only tell where the voices and the lens go.
export const inside={driver:{x:.38,y:.585,z:.2},child:{x:-.38,y:.685,z:-.71},boot:{x:.27,y:.61,z:-1.5}};

// ---- The way of the ride -----------------------------------------------------
// The back wheels follow a line, the nose swings out in front of them: `tail`
// is from the middle of the car to the rear axle, `base` between the axles.
const tail=1.25,base=2.5,step=.12,top=7.4,grip=5.6,brakes=2.9,pick=3.3;
const lane=-34,gate=-.3,yard=58.2,far=75,close=71;
// [x, z, how far before the corner the turn begins]
const plan=[
  {gear:1,pts:[[kadjar.x+tail,kadjar.z],[lane,kadjar.z,3.5],[lane,far,5],[gate,far,3.6],[gate,yard,2.35],[-2.65,yard]]},
  // There is no room for a circle between the rows, so she turns in three moves.
  {gear:-1,pts:[[-2.65,yard],[gate,yard,2.35],[gate,yard-2.4]]},
  {gear:1,pts:[[gate,yard-2.4],[gate,close,3.6],[lane,close,3.6],[lane,kadjar.z-4.3]]},
  {gear:-1,pts:[[lane,kadjar.z-4.3],[lane,kadjar.z,3.6],[kadjar.x+tail,kadjar.z]]}
];
// A corner is a curve of the fifth degree: the steering wheel starts and ends
// straight, and in between the turn is hardly tighter than a plain arc.
function lay({gear,pts}){
  const raw=[],put=(x,z,dx,dz,k)=>{const q=raw[raw.length-1];if(q&&hypot(q.x-x,q.z-z)<1e-6)return;raw.push({x,z,h:atan2(dx,dz),k,s:q?q.s+hypot(q.x-x,q.z-z):0})};
  const unit=(a,b)=>{const n=hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/n,(b[1]-a[1])/n]};
  let u=unit(pts[0],pts[1]);put(pts[0][0],pts[0][1],u[0],u[1],0);
  for(let i=1;i<pts.length-1;i++){
    const [cx,cz,d]=pts[i],v=unit(pts[i],pts[i+1]);
    const P=[1,.7,.37].map(q=>[cx-u[0]*d*q,cz-u[1]*d*q]).concat([.37,.7,1].map(q=>[cx+v[0]*d*q,cz+v[1]*d*q]));
    const D=P.slice(1).map((p,j)=>[5*(p[0]-P[j][0]),5*(p[1]-P[j][1])]),E=D.slice(1).map((p,j)=>[4*(p[0]-D[j][0]),4*(p[1]-D[j][1])]);
    const at=(Q,t)=>{let q=Q;while(q.length>1)q=q.slice(1).map((p,j)=>[q[j][0]+(p[0]-q[j][0])*t,q[j][1]+(p[1]-q[j][1])*t]);return q[0]};
    for(let j=0;j<=60;j++){const t=j/60,p=at(P,t),a=at(D,t),b=at(E,t);put(p[0],p[1],a[0],a[1],(a[1]*b[0]-a[0]*b[1])/hypot(a[0],a[1])**3)}
    u=v
  }
  const end=pts[pts.length-1];put(end[0],end[1],u[0],u[1],0);
  const len=raw[raw.length-1].s,n=ceil(len/step),line=[];
  for(let i=0,j=0;i<=n;i++){
    const s=len*i/n;while(j<raw.length-2&&raw[j+1].s<s)j++;
    const a=raw[j],b=raw[j+1],t=clamp((s-a.s)/(b.s-a.s),0,1),k=a.k+(b.k-a.k)*t;
    // Going backwards the nose points the other way, and so does the wheel.
    line.push({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,h:a.h+turn(a.h,b.h)*t+(gear<0?PI:0),k:k*gear,v:min(gear>0?top:3,sqrt(grip/max(1e-4,abs(k)))),b:0})
  }
  line[n].v=0;
  for(let i=n;i--;)line[i].v=min(line[i].v,sqrt(line[i+1].v**2+2*brakes*len/n));
  // The indicator starts some way before the corner.
  if(gear>0)for(let i=0;i<=n;i++){for(let j=i;j<=min(n,i+round(9/step));j++)if(abs(line[j].k)>.12){line[i].b=line[j].k>0?1:-1;break}}
  return {gear,line,len,n}
}
let road_=null;
export const course=()=>road_||(road_=plan.map(lay));
export function pose(leg,s,out={}){
  const f=clamp(s/leg.len,0,1)*leg.n,i=min(leg.n-1,floor(f)),t=f-i,a=leg.line[i],b=leg.line[i+1];
  const h=a.h+turn(a.h,b.h)*t;
  out.x=a.x+(b.x-a.x)*t+sin(h)*tail;out.z=a.z+(b.z-a.z)*t+cos(h)*tail;out.heading=h;
  out.k=a.k+(b.k-a.k)*t;out.limit=a.v+(b.v-a.v)*t;out.b=a.b;return out
}
// Where on a leg the middle of the car passes a place.
function when(leg,test){const p={};for(let s=0;s<leg.len;s+=.05)if(test(pose(leg,s,p)))return s;return leg.len}

// Ducks go over the crossing, then sit down on the grass and look on.
const duckWay=[[-2.9,78.7],[-2.9,69.6],[-3.7,67.6],[-5.3,65.3]];

export function makeKadjarPlay({walk,nav,season='summer',known=[],road=()=>true,random=Math.random,emit=()=>{}}){
  const winter=season==='winter',{girl,dog}=walk,secrets=new Set(ids.filter(id=>known.includes(id)));
  const calm={speed:0,steer:0,trunk:0,mirrors:0,lights:0,blink:0,brake:0,reverse:0,wipers:0,window:0,foam:0,bounce:0,lean:0,disco:0,wink:0};
  // She has been out in the yard all night: muddy paws in summer, a cap of snow in winter.
  const car={x:kadjar.x,y:0,z:kadjar.z,heading:kadjar.ry,...calm,dirt:winter?.14:1,snow:winter?1:0};
  const surprise={kind:'',t:0,x:0,y:0,z:0},wash={k:0,on:false,u:0,need:4,at:{x:0,z:0}},party={on:false,t:0};
  const ducks={on:false,x:0,z:0,heading:PI,step:0,n:5,walk:0,hop:0};
  const girlSeat={on:false,belt:0,peek:0},dogSeat={at:''};
  let act='',riding=false,trip=null,prompt=null,film=null,leaving=0,cut=false,time=0,nextWink=4,winking=0,boost=1,box=0,lastDone=[];
  const later=[],lamps={lights:false,wipers:false};
  const lead=()=>walk.who==='dog'?dog:girl;
  const label={beep:'Пик-пик!',trunk:'Багажник',wash:winter?'Смахнуть снег':'Помыть',ride:'Прокатиться',disco:'Дискотека'};
  const icon=id=>id==='wash'&&winter?'car-snow':'car-'+id;
  const list=ids.map(id=>({id,label:label[id],icon:icon(id),found:secrets.has(id)}));

  // ---- Places. Written as seen from the car, so they stay right if it moves.
  function spot(p,q=car){return {x:q.x+cos(q.heading)*p.x+sin(q.heading)*(p.z||0),z:q.z-sin(q.heading)*p.x+cos(q.heading)*(p.z||0)}}
  const guests=()=>walk.guests?walk.guests.dogs:[];
  const taken=(q,r)=>guests().some(d=>gap(d,q)<r||d.master&&gap(d.master,q)<r);
  // The first place that is free, or at least one can stand on.
  function room(...places){
    const all=places.map(p=>spot({x:p[0],z:p[1]})).filter(q=>nav.valid(q.x,q.z,.27));
    return all.find(q=>!taken(q,.6))||all[0]||{x:girl.x,z:girl.z}
  }
  const after=(t,f)=>later.push({t,f});
  // Neighbours answer. Nobody near? Then somebody barks behind the corner.
  const voices=['labrador','spitz','corgi','husky','bulldog'];
  function answer(n){
    const all=guests().filter(d=>gap(d,car)<17&&!d.sleep).sort((a,b)=>gap(a,car)-gap(b,car));
    for(let i=0;i<n;i++){
      const d=all[i];
      after(.12+i*.34,()=>{if(d)d.bark=1;emit('voice',d?{id:d.id,breed:d.breed,x:d.x,z:d.z,quiet:false}:{breed:voices[i%5],x:girl.x+6+i*2,z:girl.z+3,quiet:i%2>0})})
    }
  }

  // ---- The lens. `film` changes with every scene, which means a cut.
  // `ways` are directions as seen from the car; the first one without a person,
  // a trunk or a lamp in between wins.
  function frame(at,y,ways,dist,high){
    const c=spot(at),posts=nav.rounds.concat(nav.blocks.filter(b=>b.id==='lamp').map(b=>({x:(b.x0+b.x1)/2,z:(b.z0+b.z1)/2,r:.12})));
    const people=guests().map(d=>d.master).filter(Boolean).map(m=>({x:m.x,z:m.z,r:.25}));
    let best=null,score=Infinity;
    ways.forEach((w,i)=>{
      const n=hypot(w[0],w[1]),o=spot({x:w[0]/n,z:w[1]/n},{x:0,z:0,heading:car.heading});let s=i*.3;
      for(const p of posts.concat(people)){const x=p.x-c.x,z=p.z-c.z,t=x*o.x+z*o.z;if(t>.5&&t<dist+.6&&abs(x*o.z-z*o.x)<p.r+.35)s+=2}
      if(s<score){score=s;best=o}
    });
    film={x:c.x,z:c.z,y,yaw:atan2(-best.x,best.z),far:dist,high,free:false}
  }
  const lens=()=>({x:film.x-sin(film.yaw)*film.far,z:film.z+cos(film.yaw)*film.far});
  function view(){
    if(!film)return null;
    if(riding){
      // Behind the car and a little to Lili's side, so that her ears are seen.
      const f=film.side||0;
      film.x=car.x;film.z=car.z;film.yaw=PI-car.heading+f;film.moving=true
    }
    return film
  }

  // ---- Small steps. The walk lends the rest: wait, look, go, lock.
  function* gather(k,d,g,limit=8){
    girl.goal=dog.goal=null;k.lock(true,true,9,true);
    for(let t=0;t<limit;){const dt=yield;t+=dt;const a=k.go(dog,d,2.6,dt,.1),b=k.go(girl,g,2.4,dt,.16);if(a&&b)break}
    k.lock(true,true,9)
  }
  const both=(k,p,dt)=>{k.face(dog,p,dt,13);k.face(girl,p,dt,9)};
  // One jump from here to there. A dog on a car floor stands on that floor.
  function* hop(a,to,seconds,up,each){
    const x=a.x,z=a.z,y=a.y,h=to.y===undefined?floorY:to.y,h0=a.heading;
    if(a===dog){resetJump(dog);prepareJump(dog);for(let t=0;t<.15;){const dt=yield;t+=dt;each&&each(0,dt)}}
    for(let t=0;t<seconds;){
      const dt=yield;t+=dt;const u=min(1,t/seconds);
      a.x=x+(to.x-x)*u;a.z=z+(to.z-z)*u;
      if(to.heading!==undefined)a.heading=h0+turn(h0,to.heading)*soft(min(1,u*1.25));
      const at=y+(h-y)*u+4*up*u*(1-u);
      if(a===dog&&u<1){
        // The walk adds one step of falling by itself, so it is taken off here.
        const v=(h-y+4*up*(1-2*u))/seconds;dog.windup=0;dog.air=true;dog.v=v;dog.y=at-(v-6*dt)*dt;dog.floor=min(at-.02,u>.6?h:y)
      }else a.y=at;
      each&&each(u,dt)
    }
    a.y=h;if(a===dog){dog.floor=h;dog.v=0;dog.air=false;dog.impact=.235}
  }
  const pulse=(t,every)=>max(0,sin(t/every*PI))**2;
  // Nobody wanders into the middle of a joke: neighbours stop and watch.
  function crowd(){for(const d of guests())if(d.hold<1&&gap(d,car)<5&&d.owner&&!d.act)d.hold=.6}
  // Whoever stands right behind the trunk steps aside and gets the best seat.
  function clear(){
    const mid=spot({x:-.2,z:-3.2});
    for(const d of guests())if(d.master&&!d.act&&!d.master.sit&&d.hold<50&&min(gap(d,mid),gap(d.master,mid))<2.3)d.act=watch(d,spot({x:-2.55,z:-3.35}),spot({x:-2.05,z:-3.75}))
  }
  function* watch(d,place,seat){
    const mine=act,m=d.master,to=[[m,place,1.15,.22],[d,seat,1.5,.14]];
    for(let t=0;act===mine&&t<16;){
      const dt=yield;t+=dt;let there=true;
      for(const [a,q,fast,R] of to){
        const x=q.x-a.x,z=q.z-a.z,n=hypot(x,z),far=n>.12&&t<5;
        a.speed+=((far?min(fast,.3+n*3):0)-a.speed)*ease(dt,8);
        if(far){there=false;a.heading+=turn(a.heading,atan2(x,z))*ease(dt,9);const s=min(n,a.speed*dt);nav.move(a,x/n*s,z/n*s,R)}
        else a.heading+=turn(a.heading,atan2(car.x+1.6-a.x,car.z-a.z))*ease(dt,6)
      }
      d.sit=there&&!d.play?1:0;d.sniff=d.look=0;d.wag=1;d.bark=max(0,d.bark-dt/.32)
    }
    d.sit=d.speed=m.speed=0;d.hold=1
  }

  // ---- «Пик-пик!» She folds her ears, winks, and the whole yard answers.
  function* beep(k){
    const d=room([1.75,1.45],[1.75,1.05],[2.3,1.5]),g=room([2.1,.25],[2.5,.1],[2.1,-.4]),face=spot({x:.5,z:1.5});
    yield* gather(k,d,g);
    frame({x:1.25,z:1.2},.62,[[.9,1],[.55,1],[1,.35]],3.9,1.35);
    yield* k.wait(.4,(u,dt)=>{both(k,face,dt);girl.reachUp=.55*sin(PI*u)});girl.reachUp=0;
    const peep=()=>{emit('car-beep',{x:car.x,z:car.z});car.blink=2;car.lights=1;car.bounce=1};
    peep();car.mirrors=1;
    // Lili is not ready for a car that talks.
    prepareJump(dog);yield* k.wait(.95,(u,dt)=>{both(k,face,dt);car.bounce=pulse(u,.5)*(1-u)});
    yield* k.wait(.7,(u,dt)=>{both(k,face,dt);dog.dip=-.5*sin(PI*u);dog.shake=.35*sin(PI*u)});
    dog.dip=dog.shake=0;
    // Three flaps with both ears, then a wink with one eye.
    for(let i=0;i<3;i++){car.mirrors=0;yield* k.wait(.2,(u,dt)=>both(k,face,dt));car.mirrors=1;if(i===1)peep();yield* k.wait(.2,(u,dt)=>both(k,face,dt))}
    car.mirrors=0;car.blink=0;car.wink=1;emit('car-wink',{x:car.x,z:car.z});
    yield* k.wait(.7,(u,dt)=>{both(k,face,dt);dog.sit=.8*soft(min(1,u*2))});car.wink=0;
    answer(4);emit('bark');
    const you=lens();yield* k.wait(1.7,(u,dt)=>{both(k,u<.3?face:you,dt);dog.sit=.8*(1-u);dog.dip=-.35*pulse(u,.34);girl.cheer=max(girl.cheer,u>.35?abs(sin(u*PI*2.6)):0)});
    dog.sit=dog.dip=0;car.lights=0
  }

  // ---- «Багажник». Never the same thing twice in a row.
  const kinds=['cat','balloons','fruit','bone'];
  function* boot(k){
    const back=spot({x:0,z:-2.1}),d=room([.55,-3.15],[.7,-3.5],[.3,-3.6]),g=room([1.35,-2.45],[1.5,-2.7],[1.4,-3.35],[-1.5,-3.5]);
    clear();yield* gather(k,d,g);
    frame({x:.1,z:-2.4},.7,[[-.12,-1],[-.4,-1],[.2,-1],[-.8,-1]],3.7,1.55);
    yield* k.wait(.45,(u,dt)=>{both(k,back,dt);girl.reachUp=sin(PI*u)});girl.reachUp=0;
    const kind=kinds[box++%kinds.length],still=kind==='cat',p=spot({x:still?-.27:0,z:inside.boot.z});
    car.trunk=1;car.blink=2;emit('car-trunk',{open:true,x:back.x,z:back.z});
    Object.assign(surprise,{kind,t:0,x:p.x,y:inside.boot.y,z:p.z});
    yield* k.wait(.75,(u,dt)=>{both(k,back,dt);dog.dip=-.45*soft(u);surprise.t=0});
    car.blink=0;emit('car-surprise',{kind,x:p.x,y:inside.boot.y,z:p.z});
    if(kind==='cat'){
      // Somebody has been asleep in there all morning. He yawns, she copies him.
      yield* k.wait(3.4,(u,dt)=>{both(k,back,dt);dog.sit=.85*soft(min(1,u*3));dog.dip=u>.5?-.5*sin(PI*(u-.5)*2):.25*sin(u*PI*4);girl.crouch=.35*sin(PI*u)});girl.crouch=0;emit('purr',{x:p.x,z:p.z})
    }else if(kind==='balloons'){
      yield* k.wait(1.1,(u,dt)=>{both(k,back,dt);dog.dip=-.45-.3*u;girl.cheer=max(girl.cheer,pulse(u,.5))});
      // Off they go. Two good jumps are not enough.
      for(let i=0;i<2;i++){prepareJump(dog);yield* k.wait(1.05,(u,dt)=>{both(k,back,dt);dog.dip=-.8;girl.reachUp=sin(PI*u)})}
      girl.reachUp=0
    }else if(kind==='fruit'){
      // They roll out right in front of her nose. She has to look twice.
      yield* k.wait(.45,(u,dt)=>both(k,back,dt));prepareJump(dog);const from={x:dog.x,z:dog.z},off=room([.95,-3.1],[.95,-3.5]),pile=spot({x:-.2,z:-3.5});
      yield* k.wait(.7,(u,dt)=>{both(k,pile,dt);dog.x=from.x+(off.x-from.x)*soft(u);dog.z=from.z+(off.z-from.z)*soft(u)});
      yield* k.wait(1.5,(u,dt)=>{both(k,pile,dt);dog.dip=.8*sin(PI*u)**.6;dog.shake=.25*sin(u*40)*dog.dip;girl.crouch=.6*sin(PI*u)});girl.crouch=dog.shake=dog.dip=0;
      // And one more, a little late.
      yield* k.wait(1.2,(u,dt)=>{both(k,back,dt);dog.sit=.6*sin(PI*u);girl.cheer=max(girl.cheer,u>.5?pulse(u,.25):0)})
    }else{
      // A bone of her own size, and it is stuck. It jumps out like a cork.
      const land=spot({x:-.45,z:-3.4});
      yield* k.wait(1.05,(u,dt)=>{both(k,back,dt);dog.shake=.3*sin(u*31);dog.sit=.5*u});dog.shake=0;prepareJump(dog);
      yield* k.wait(1.25,(u,dt)=>{dog.sit*=1-ease(dt,9);both(k,u<.5?back:land,dt);girl.reachUp=.6*sin(PI*u)});girl.reachUp=0;const h=dog.heading;
      yield* k.wait(1.4,(u,dt)=>{dog.heading=h+PI*4*soft(u);dog.speed=.45;k.face(girl,dog,dt);girl.cheer=max(girl.cheer,pulse(u,.5))});dog.heading=h;dog.speed=0
    }
    dog.dip=dog.sit=0;
    // Up she goes and sits there like the owner of the car.
    const seat=spot({x:still?inside.boot.x:0,z:inside.boot.z});dogSeat.at='boot';
    yield* hop(dog,{x:seat.x,y:inside.boot.y,z:seat.z},.48,.3,(u,dt)=>k.face(girl,back,dt));
    car.bounce=1;emit('car-hop',{x:seat.x,z:seat.z});if(!winter)car.dirt=min(1,car.dirt+.12);
    const out=car.heading+PI;
    yield* k.wait(.6,(u,dt)=>{car.bounce=1-u;dog.heading+=turn(dog.heading,out)*ease(dt,9);dog.sit=soft(u)});car.bounce=0;
    emit('bark');if(kind==='cat')emit('love',{x:p.x,y:inside.boot.y,z:p.z});
    yield* k.wait(1.9,(u,dt)=>{dog.heading=out;dog.sit=1;dog.dip=-.3*sin(PI*u);k.face(girl,back,dt);girl.cheer=max(girl.cheer,u<.75?pulse(u,.25):0)});
    const land=room([.55,-3.4],[.7,-3.7],[.3,-3.8]);dog.sit=dog.dip=0;
    yield* hop(dog,{x:land.x,z:land.z},.44,.22,(u,dt)=>k.face(girl,back,dt));dogSeat.at='';
    car.bounce=.6;car.trunk=0;emit('car-trunk',{open:false,x:back.x,z:back.z});
    yield* k.wait(.7,(u,dt)=>{both(k,back,dt);car.bounce=.6*(1-u);dog.shake=.5*sin(u*32)*(1-u)});
    dog.shake=0;surprise.kind=''
  }

  // ---- «Помыть» and «Смахнуть снег». Every press is one more stroke. Whoever
  // only watches sees it done as well, a little later.
  function* scrub(k){
    const clean=winter?car.snow<.05:car.dirt<.3&&!car.foam;
    const d=room([1.6,-1.35],[1.8,-1.5],[2.2,-1.2]),stands=[1.35,.75,.2,-.3].map(z=>room([1.18,z],[1.45,z],[1.7,z]));
    yield* gather(k,d,stands[0]);
    frame({x:1.15,z:.1},.68,[[1,.5],[1,.12],[1,.85],[1,-.25]],4.3,1.75);
    const side=z=>spot({x:.7,z});
    if(clean){
      // Already shining? Lili knows what to do about that.
      const g0=side(0);
      if(winter){emit('tip','Опять насыпало!');yield* k.wait(1.3,(u,dt)=>{both(k,g0,dt);car.snow=soft(u);dog.dip=-.5*sin(PI*u)})}
      else{emit('tip','Ой, лапки!');yield* k.wait(1.5,(u,dt)=>{both(k,g0,dt);car.dirt=max(car.dirt,soft(u));dog.dip=-.55*pulse(u,.25);dog.shake=.2*sin(u*40);car.bounce=.4*pulse(u,.25)});car.bounce=0}
      dog.dip=dog.shake=0
    }
    const mud=car.dirt,cap=car.snow,need=winter?3:4;
    let taps=0,shown=0,idle=0,stroke=0;
    Object.assign(wash,{k:0,on:true,u:0,need});
    prompt={id:'car-scrub',label:winter?'Смахнуть!':'Тереть!',icon:icon('wash'),at:girl,tap(){taps++}};
    for(let t=0;wash.k<need||stroke>0;){
      const dt=yield;t+=dt;idle+=dt;
      if(idle>4.4&&wash.k<need){if(!wash.k)emit('tip','Нажимай на жёлтую кнопку!');taps=max(1,taps)}
      if(taps&&stroke<.35&&wash.k<need){taps=min(1,taps-1);idle=0;stroke=1;wash.k++;emit('car-wash',{k:wash.k,need,x:girl.x,z:girl.z});if(wash.k===need)prompt=null}
      stroke=max(0,stroke-dt/.8);shown+=(wash.k/need-shown)*ease(dt,5);wash.u=shown;
      const here=stands[min(wash.k,need)?min(wash.k,need)-1:0];
      if(k.go(girl,here,1.5,dt,.09))k.face(girl,side(stands.indexOf(here)*-.55+1.35),dt,12);
      girl.reachUp=stroke>0?.35+.4*sin(t*15)*min(1,stroke*3):girl.reachUp+(.35-girl.reachUp)*ease(dt,8);
      // Lili helps with her nose, which mostly makes a white nose.
      k.face(dog,side(-1.1),dt,10);dog.dip=stroke>0?.3*sin(t*13):dog.dip*(1-ease(dt,6));dog.shake=stroke>0?.18*sin(t*22):0;
      if(winter){car.snow=cap*(1-shown*.45);car.dirt=mud*(1-shown)}
      else{car.foam=shown;car.dirt=mud*(1-shown*.55)}
      car.bounce=.25*max(0,sin(t*15))*stroke;wash.at.x=dog.x;wash.at.z=dog.z
    }
    girl.reachUp=0;car.bounce=0;wash.on=false;
    if(winter){
      // The cap on the roof has been waiting for this. Lili looks up too late.
      const sill=side(-1.1),left=car.snow,c=spot({x:1.15,z:-.45});film.x=c.x;film.z=c.z;
      yield* k.wait(.4,(u,dt)=>{k.face(dog,girl,dt);k.face(girl,dog,dt)});emit('car-snow',{x:dog.x,z:dog.z});
      yield* k.wait(.8,(u,dt)=>{k.face(dog,sill,dt);k.face(girl,dog,dt);car.snow=left*(1-soft(u));dog.dip=-.7*soft(u);girl.reachUp=.5*u});car.snow=girl.reachUp=0;
      // A snowdrift with two eyes for a moment.
      emit('car-flop',{x:dog.x,z:dog.z});
      yield* k.wait(1.15,(u,dt)=>{dog.sit=1;dog.dip=.35;k.face(girl,dog,dt);girl.crouch=.3*sin(PI*u)});girl.crouch=0
    }else yield* k.wait(.5,(u,dt)=>{k.face(dog,girl,dt);k.face(girl,dog,dt);dog.dip=.2*sin(PI*u)});
    // And now everybody around gets a share.
    emit('car-shake',{x:dog.x,z:dog.z,foam:!winter});
    yield* k.wait(1.25,(u,dt)=>{dog.sit=max(0,dog.sit-dt*4);dog.dip*=1-ease(dt,8);dog.shake=.95*sin(u*46)*sin(PI*min(1,u*1.1));k.face(girl,dog,dt);girl.cheer=max(girl.cheer,u>.4?pulse(u,.3):0);if(!winter){car.foam=1-soft(u);car.dirt=min(car.dirt,mud*.45*(1-u))}});
    dog.shake=dog.sit=dog.dip=0;car.foam=0;car.dirt=0;car.lights=1;car.blink=2;car.mirrors=1;emit('car-clean',{x:car.x,z:car.z});
    yield* k.wait(.5,(u,dt)=>both(k,side(.4),dt));car.mirrors=0;
    const you=lens();yield* k.wait(1.2,(u,dt)=>{both(k,you,dt);car.bounce=.5*pulse(u,.25)*(1-u);girl.cheer=max(girl.cheer,pulse(u,.34))});
    car.bounce=car.lights=car.blink=0
  }

  // ---- «Дискотека». Two beats a second, everything that can move does.
  const beat=.5,song=9;
  function* dance(k){
    const d=room([2,1.15],[2.4,1.1],[1.8,.9]),g=room([2.15,-.25],[2.6,-.3],[2,-.7]),me=spot({x:0,z:.4});
    yield* gather(k,d,g);
    frame({x:1.25,z:.45},.7,[[1,.75],[1,.3],[1,1.3],[1,-.3]],4.7,1.7);const yaw=film.yaw;
    // They dance for whoever is looking.
    const you=lens();yield* k.wait(.45,(u,dt)=>both(k,u<.4?me:you,dt));
    party.on=true;party.t=0;car.disco=1;car.lights=1;car.blink=2;car.window=1;emit('car-disco',{on:true,x:car.x,z:car.z});
    const h0=dog.heading,h1=girl.heading;let last=-1;
    yield* k.wait(song,(u,dt)=>{
      const t=party.t=u*song,b=floor(t/beat),f=t/beat-b,bar=floor(b/4),up=sin(PI*f);
      car.bounce=up**.7*(b%4===3?1:.75);car.lean=(b%2?1:-1)*.5*up;car.mirrors=b%4<2?0:b%2;car.wipers=bar%2;car.wink=b%8===7?1:0;car.trunk=bar===3?.55*up:0;
      if(!film.free)film.yaw=yaw+.32*sin(t*.55);
      // Lili: twist, spin, bow, jump. The girl: arms up, a twirl, arms up.
      const v=(t/beat/4)%1;
      if(bar%4===1){dog.heading=h0+PI*2*soft(v);dog.speed=.35}else{dog.speed=0;dog.heading=h0+.5*sin(t/beat*PI)*(bar%4===0?1:.4)}
      dog.sit=bar%4===2?up:0;dog.dip=bar%4===2?-.55*up:.2*sin(t/beat*PI);dog.shake=bar%4===0?.4*sin(t*18):0;
      girl.heading=bar%4===2?h1+PI*2*soft(v):h1+.35*sin(t/beat*PI);girl.reachUp=bar%4===2?.2:up;girl.cheer=bar%4===2?0:max(girl.cheer,up*.7);
      if(b!==last){
        last=b;emit('car-beat',{n:b,x:car.x,z:car.z});
        if(bar%4===3&&b%2===0)prepareJump(dog);
        // The neighbours keep time.
        if(b%4===3){const near_=guests().filter(q=>gap(q,car)<14&&!q.sleep);const q=near_[bar%max(1,near_.length)];if(q){q.bark=1;q.play=1;emit('voice',{id:q.id,breed:q.breed,x:q.x,z:q.z,quiet:true})}else emit('voice',{breed:voices[bar%5],x:girl.x+7,z:girl.z+4,quiet:true})}
        if(b===13)emit('bark')
      }
    });
    party.on=false;emit('car-disco',{on:false,x:car.x,z:car.z});
    Object.assign(car,{disco:0,bounce:0,lean:0,mirrors:0,wipers:0,wink:0,trunk:0,blink:0,window:0});girl.reachUp=0;
    dog.speed=dog.sit=dog.shake=dog.dip=0;
    // A deep bow at the end.
    yield* k.wait(1.1,(u,dt)=>{both(k,you,dt);dog.dip=.8*sin(PI*u);girl.crouch=.5*sin(PI*u)});
    dog.dip=girl.crouch=0;car.lights=0
  }

  // ---- «Прокатиться» ---------------------------------------------------------
  function sitDown(){
    for(const [a,p] of [[dog,inside.driver],[girl,inside.child]]){
      const q=spot(p);a.x=q.x;a.z=q.z;a.y=a.floor=p.y;a.heading=car.heading;a.speed=a.pace=0
    }
    dog.v=0;dog.air=false;dog.sit=1;walk.pull=0
  }
  function* ride(k){
    const d=room([1.6,.75],[1.9,.8],[1.5,1.1]),g=room([1.6,-.75],[1.9,-.8],[1.6,-1.1]);
    yield* gather(k,d,g);
    frame({x:1.15,z:0},.75,[[1,.35],[1,-.1],[1,.8],[1,-.6]],4,1.6);
    car.blink=2;car.window=1;emit('car-beep',{x:car.x,z:car.z});
    const face=spot({x:0,z:.2});yield* k.wait(.4,(u,dt)=>both(k,face,dt));car.blink=0;
    const s=spot(inside.child),w=spot(inside.driver);
    // Low and through the door: past the sill she is already in her seat.
    yield* hop(girl,{...s,y:inside.child.y,heading:car.heading},.5,.1,u=>{if(u>.34)girlSeat.on=true});girlSeat.on=true;car.bounce=.5;
    // The driver uses the window, as racing drivers do.
    yield* hop(dog,{...w,y:inside.driver.y,heading:car.heading},.5,.55,u=>{car.bounce=.5*(1-u)});dogSeat.at='wheel';car.bounce=0;
    cut=false;boost=1;riding=true;trip=drive();trip.next();
    // From here the car carries them: walk.js waits until riding() is over.
    while(riding)yield;
    if(cut)return;
    frame({x:1.15,z:0},.75,[[1,.35],[1,-.1],[1,.8],[1,-.6]],4,1.6);
    const a=room([1.65,.7],[2,.8],[1.6,1.2]),b=room([1.65,-.8],[2,-.8],[1.6,-1.2]);dog.sit=0;
    dogSeat.at='';yield* hop(dog,{...a,heading:car.heading+PI/2},.5,.5);
    girlSeat.belt=0;yield* hop(girl,{...b,heading:car.heading+PI/2},.5,.08,u=>{if(u>.62)girlSeat.on=false});girlSeat.on=false;
    car.window=0;car.lights=0;emit('love');
    yield* k.wait(1,(u,dt)=>{k.face(girl,dog,dt);k.face(dog,girl,dt);girl.cheer=max(girl.cheer,pulse(u,.5));car.wink=u>.3&&u<.8?1:0});car.wink=0
  }
  // Runs inside tick(), in small steps, whatever the tablet can draw.
  const here={};
  let v=0,push=0,ticking=0;
  function* rest(seconds,each){for(let t=0;t<seconds;){const dt=yield;t+=dt;v=push=0;car.speed=0;each&&each(min(1,t/seconds),dt)}}
  function* roll(leg,from,to,each){
    let s=from;
    while(s<to-.004){
      // The pedal lags behind the wish, so she wishes a moment ahead.
      const dt=yield;pose(leg,s+v*.23,here);
      const want=max(.36,min(here.limit*(leg.gear>0?boost:1),sqrt(2*brakes*max(0,to-s-v*.23))));
      push+=(clamp((want-v)*6,-4.6,pick)-push)*ease(dt,16);v=max(.05,v+push*dt);s=min(to,s+v*dt);
      pose(leg,s,here);car.x=here.x;car.z=here.z;car.heading=here.heading;
      car.speed=v*leg.gear;car.steer=clamp(atan(here.k*base)/.62,-1,1);car.lean=clamp(-v*v*here.k/grip,-1,1);
      car.brake=push<-.6||s>to-.5?1:0;car.reverse=leg.gear<0?1:0;car.blink=here.b;
      each&&each(s,dt)
    }
    v=push=0;car.speed=car.lean=0
  }
  function* family(){
    // One stubborn mother and her children in single file.
    let i=0,x=duckWay[0][0],z=duckWay[0][1],quack=0;
    Object.assign(ducks,{on:true,x,z,heading:PI,step:0,walk:0,hop:0});
    while(i<duckWay.length-1){
      const dt=yield,q=duckWay[i+1],n=hypot(q[0]-ducks.x,q[1]-ducks.z),d=min(n,dt*(ducks.hop>.1?1.75:1.28));
      if(n<.03){i++;continue}
      ducks.x+=(q[0]-ducks.x)/n*d;ducks.z+=(q[1]-ducks.z)/n*d;ducks.heading+=turn(ducks.heading,atan2(q[0]-ducks.x,q[1]-ducks.z))*ease(dt,5);
      ducks.step+=d;ducks.walk+=(1-ducks.walk)*ease(dt,6);
      if((quack-=dt)<=0){quack=.75+random()*.5;emit('quack',{x:ducks.x,z:ducks.z})}
    }
    while(true){const dt=yield;ducks.walk*=1-ease(dt,5);ducks.heading+=turn(ducks.heading,atan2(car.x-ducks.x,car.z-ducks.z))*ease(dt,2.5)}
  }
  let birds=null;
  const phase=(name,more)=>emit('car-ride',{phase:name,x:car.x,z:car.z,...more});
  function* drive(){
    const [there,turnBack,home,park]=course();
    film={x:car.x,z:car.z,y:1,yaw:0,far:5,high:2.15,free:false,ride:true,side:.85,close:'seats'};
    // `close` asks the stage for a close picture: the seats, the ducks from the
    // other side of the crossing, Lili in her window, or the girl in hers.
    // Without it the lens follows the car.
    // Slowly moves the lens round the car. 0 is right behind it.
    const swing=(to,dt,k=1.6)=>{film.side+=(to-film.side)*ease(dt,k)};
    sitDown();emit('tip','Пристегнись!');yield* rest(1.1,(u,dt)=>swing(1.05,dt));
    phase('belt');yield* rest(.5,u=>{girlSeat.belt=soft(u)});girlSeat.belt=1;
    car.lights=lamps.lights=1;lamps.wipers=false;car.wipers=0;phase('start');yield* rest(.6,u=>{car.bounce=.45*pulse(u,.34)*(1-u)});car.bounce=0;film.close='';
    // To the street. Nobody drives out without a look to both sides.
    const kerb=when(there,p=>p.z>=63.9);
    yield* roll(there,0,kerb,(s,dt)=>{swing(s<9?.6:s<kerb-14?.5:.25,dt,1.1);film.close=car.x<-33&&car.z>43&&car.z<57?'window':''});car.brake=1;car.blink=1;film.close='seats';
    phase('look',{side:1});emit('tip','Посмотри налево…');yield* rest(.8,(u,dt)=>{girlSeat.peek=sin(PI*u);swing(.15,dt)});
    phase('look',{side:-1});emit('tip','Посмотри направо…');yield* rest(.8,(u,dt)=>{girlSeat.peek=-sin(PI*u);swing(-.15,dt)});girlSeat.peek=0;
    // Somebody is still on the way? Wait. But never for ever.
    for(let t=0,told=0;t<30&&!road();){const dt=yield;t+=dt;girlSeat.peek=sin(t*1.7);if(t>told){told+=5;emit('tip','Кто-то едет. Пропустим!')}}
    girlSeat.peek=0;film.close='';left=true;phase('look',{side:0});emit('tip','Никого! Поехали!');yield* rest(.35);phase('go');
    const zebra=when(there,p=>p.z>74&&p.x>=-7.1);
    yield* roll(there,kerb,zebra,(s,dt)=>{swing(s<kerb+16?.35:.8,dt);if(!birds&&s>zebra-16){birds=family();birds.next()}});
    phase('ducks');car.blink=2;girl.wave=1;
    for(let t=0;ducks.z>70.1;){const dt=yield;t+=dt;v=0;swing(.92,dt);if(t>.4)film.close='ducks';if(t>1.6&&girl.wave<=0)girl.wave=1}
    film.close='';car.blink=1;phase('go');yield* roll(there,zebra,there.len,(s,dt)=>swing(.2,dt));car.brake=1;
    yield* rest(.15);phase('back');yield* roll(turnBack,0,turnBack.len,(s,dt)=>swing(.1,dt));car.brake=1;yield* rest(.15);car.reverse=0;
    // Back along the street, and right through the puddle.
    let wet=false;const puddle=when(home,p=>p.x<-30&&p.z<=20);
    yield* roll(home,0,home.len,(s,dt)=>{
      swing(s<17?.3:s<44?.85:s<60?.35:.5,dt,1.2);
      const hers=car.x<-33&&car.z>42&&car.z<58;film.close=s>18&&s<39?'window':hers?'girl':'';
      if(hers&&!film.waved){film.waved=true;girl.wave=1}girlSeat.peek+=((hers?-.8:0)-girlSeat.peek)*ease(dt,6);
      car.bounce=max(0,car.bounce-dt*1.6);
      if(!wet&&s>=puddle){wet=true;car.bounce=1;phase('splash',{winter});emit('bark');if(winter)car.snow=max(car.snow,.12);else car.dirt=min(1,car.dirt+.35)}
      if(s>puddle+26&&ducks.on){ducks.on=false;birds=null}
    });
    car.bounce=0;car.brake=1;phase('park');yield* rest(.25);
    yield* roll(park,0,park.len,(s,dt)=>swing(s>park.len-6?.2:.7,dt));
    settle();car.brake=1;yield* rest(.45,u=>{girlSeat.belt=1-u});car.brake=0;
    phase('end',{cut:false})
  }
  // The car on its place, engine off.
  function settle(){car.x=kadjar.x;car.z=kadjar.z;car.heading=kadjar.ry;car.y=0;car.speed=car.steer=car.lean=car.reverse=car.blink=car.bounce=0;v=push=0}
  function finishRide(){riding=false;trip=birds=null;ducks.on=false;leaving=0;boost=1;lamps.lights=lamps.wipers=false;car.wipers=0;girlSeat.peek=0;film=null}
  // «Стоп»: she slows down, the curtain falls, and they stand at home. The page
  // calls home() behind the curtain; without a page it happens by itself.
  function stopRide(){
    if(!riding||leaving)return false;
    leaving=.7;phase('end',{cut:true});return true
  }
  function home(){
    if(!riding)return false;
    finishRide();settle();Object.assign(car,calm);cut=true;stepOut();return true
  }
  // Next to the doors, on their own feet.
  function stepOut(){
    girlSeat.on=false;girlSeat.belt=0;dogSeat.at='';
    for(const [a,places] of [[dog,[[1.65,.7],[2,.8],[1.6,1.2],[2.6,.6]]],[girl,[[1.65,-.8],[2,-.8],[1.6,-1.2],[2.6,-.9]]]]){
      if(a.y>floorY+.05||!nav.valid(a.x,a.z,a.radius-.03)){const q=room(...places);a.x=q.x;a.z=q.z;a.heading=car.heading+PI/2}
      a.y=a.floor=floorY;a.speed=a.pace=0;a.way=[];a.goal=null
    }
    resetJump(dog);dog.sit=dog.dip=dog.shake=0
  }

  // ---- What the page sees
  const make={beep,trunk:boot,wash:scrub,ride,disco:dance};
  let left=false,wanted=0;
  function* play(id,k){
    act=id;cut=left=false;wanted=winking=hail=0;car.wink=car.mirrors=car.blink=car.lights=0;
    yield* make[id](k);
    tidy();lastDone=lastDone.filter(q=>q!==id).concat(id);
    // Who stops before the street has not seen the ride yet.
    if(id!=='ride'||!cut||left)discover(id)
  }
  function discover(id){
    if(secrets.has(id))return;
    secrets.add(id);const q=list.find(l=>l.id===id);q.found=true;
    emit('car-secret',{id,label:q.label,icon:q.icon,n:secrets.size,total:ids.length});
    if(secrets.size===ids.length)emit('car-all',{total:ids.length})
  }
  function tidy(){
    act='';prompt=null;film=null;surprise.kind='';wash.on=party.on=false;ducks.on=false;birds=null;girl.reachUp=0;
    Object.assign(car,calm);winking=0;nextWink=time+6+random()*8
  }
  // A scene was called off half way: put everything back.
  function release(){
    later.length=0;
    if(!act&&!riding)return;
    const was=riding,loud=party.on,open=act==='trunk'&&car.trunk>0;
    if(was){finishRide();settle();phase('end',{cut:true,quiet:true})}
    tidy();stepOut();girl.cheer=0;
    if(loud)emit('car-disco',{on:false,x:car.x,z:car.z});
    if(open)emit('car-trunk',{open:false,quiet:true,x:car.x,z:car.z})
  }
  // Another player is out for a ride: here the car is only shown on its way.
  let mirrored=false;
  function mirror(q){
    if(!q&&!mirrored)return;
    if(act||riding)return;
    mirrored=!!q;
    if(q){Object.assign(car,q);girlSeat.on=true;girlSeat.belt=1;dogSeat.at='wheel'}
    else{settle();Object.assign(car,calm);girlSeat.on=false;girlSeat.belt=0;dogSeat.at=''}
  }
  // The driver is gone in the middle of the road: his friends get out at the parking place.
  function helpOut(a){
    mirror(null);
    const q=room(...(a===dog?[[1.65,.7],[2,.8],[1.6,1.2],[2.6,.6]]:[[1.65,-.8],[2,-.8],[1.6,-1.2],[2.6,-.9]]));
    a.x=q.x;a.z=q.z;a.heading=car.heading+PI/2;a.y=a.floor=floorY;a.speed=a.pace=0;a.way=[];a.goal=null
  }
  const idle=()=>!act&&!riding&&!mirrored&&!walk.over&&!walk.busy()&&!walk.mess&&!walk.bag&&!(walk.guests&&walk.guests.playing());
  // The next joke nobody has seen; later the one not seen for the longest time.
  const next=()=>ids.find(id=>!secrets.has(id))||ids.slice().sort((a,b)=>lastDone.indexOf(a)-lastDone.indexOf(b))[0];
  // A new joke wins against a neighbour, unless that one is nearer than the car.
  // Whoever asked for the car on the map gets the car. And first things first:
  // with the little bag in hand there are no jokes, as with all other games.
  function offers(me){
    if(act||riding||mirrored||walk.mess||walk.bag||gap(me,car)>near)return [];
    const id=next();
    return [{id:'car-'+id,label:label[id],icon:icon(id),at:car,range:near,bias:wanted>0?-9:secrets.has(id)?.8:-3.4,scene:k=>play(id,k)}]
  }
  function menu(me=lead()){return idle()&&gap(me,car)<=near?list:null}
  // From the panel: one of the five. During the ride also the buttons there.
  function choose(name){
    const id=String(name).replace(/^car-/,'');
    if(riding){
      if(id==='stop')return stopRide();
      if(id==='honk'||id==='horn')return honk();
      if(id==='lights'||id==='wipers'){lamps[id]=!lamps[id];car[id]=lamps[id]?1:0;return true}
      return false
    }
    if(!make[id]||!idle()||gap(lead(),car)>near+1.5)return false;
    return walk.play('guest',k=>play(id,k))
  }
  let honked=-9;
  function honk(){
    if(time-honked<.35)return false;
    honked=time;emit('car-honk',{x:car.x,z:car.z});
    if(riding){
      girl.cheer=1;if(v<.2)car.bounce=.5;
      if(ducks.on){ducks.hop=1;emit('quack',{x:ducks.x,z:ducks.z})}
      const d=guests().filter(q=>gap(q,car)<13&&!q.sleep).sort((a,b)=>gap(a,car)-gap(b,car))[0];
      if(d)after(.45,()=>{d.bark=1;emit('voice',{id:d.id,breed:d.breed,x:d.x,z:d.z,quiet:false})})
    }
    return true
  }
  // Lili and the girl have a player each: no jokes for two, but the car says hello.
  let hail=0;
  function hello(quiet){
    if(act||riding||mirrored||hail>0)return false;
    hail=1.5;car.blink=2;car.lights=1;if(!quiet)emit('car-toot',{x:car.x,z:car.z});return true
  }
  const horn={id:'car-honk',label:'Би-би!',icon:'car-horn',at:car,tap:honk};

  function tick(dt,input){
    if(!(dt>0))return;
    time+=dt;wanted=max(0,wanted-dt);
    for(let i=0;i<later.length;)if((later[i].t-=dt)<=0)later.splice(i,1)[0].f();else i++;
    if(surprise.kind)surprise.t+=dt;
    if(act&&!riding)crowd();
    if(mirrored)return;
    if(hail>0&&!act&&!riding){hail-=dt;car.bounce=.8*pulse(1.5-hail,.5)*min(1,hail);if(hail<=0)car.blink=car.lights=car.bounce=0}
    if(!act&&!riding){
      // Lili walks past, and the car cannot help itself.
      if(winking>0){winking-=dt;if(winking<=0)car.wink=car.mirrors=0;else car.mirrors=winking<.3&&winking>.12?1:0}
      else if(time>nextWink){
        if(gap(dog,car)<3.7&&!walk.busy()){winking=.6;car.wink=1;nextWink=time+14+random()*14;emit('car-wink',{x:car.x,z:car.z})}
        else nextWink=time+.4
      }
      return
    }
    if(!riding)return;
    // The stick along the car: a little faster, a little slower, never more.
    const along=input?input.x*sin(car.heading)+input.z*cos(car.heading):0;
    boost+=((leaving?.12:along>.25?1+.22*min(1,along):along<-.25?1+.5*max(-1,along):1)-boost)*ease(dt,2.2);
    if(leaving&&(leaving-=dt)<=0){home();return}
    const n=max(1,ceil(dt/.02));
    for(let i=0;i<n&&riding;i++){
      const h=dt/n;
      if(birds)birds.next(h);
      ducks.hop=max(0,ducks.hop-h/.8);girl.wave=max(0,girl.wave-h/1.1);girl.cheer=max(0,girl.cheer-h/.8);
      if(trip.next(h).done){finishRide();dog.sit=1;break}
      if(abs(car.blink)===1&&(ticking-=h)<=0){ticking=.38;emit('car-tick',{x:car.x,z:car.z})}
      if(ducks.hop<=0&&v<.05&&car.bounce>0)car.bounce=max(0,car.bounce-h*2)
    }
    const s=dog.sit;sitDown();dog.sit=s||1
  }
  return {car,girlSeat,dogSeat,tick,offers,prompt:()=>riding?leaving?null:horn:prompt,release,riding:()=>riding,mirror,helpOut,out:()=>riding||mirrored,menu,choose,honk,hello,want(){wanted=25},
    found:()=>ids.filter(id=>secrets.has(id)),total:ids.length,ducks,surprise,wash,party,view,look(){if(film)film.free=true},
    stop:stopRide,home,act:()=>act,
    // For the little panel during the ride.
    ride:()=>riding&&!leaving?lamps:null}
}
