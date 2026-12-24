import {home,floorY,front} from './layout.js';
import {clamp,turn} from '../navigation.js';
import {hall} from '../stairs-hall.js';

// The way home and out again. Our door opens by itself when somebody comes near. A touch on it,
// on its sign, on a signpost or on the picture that floats over it brings my hero there; the
// yellow button, or simply walking on through the open door, leads in. Going in and coming out
// are little films in which everybody whom I lead takes part. No model and no page in here: a
// test plays it in Node, see tests/yard-door.mjs. The pictures are in door-parts.js, and what
// belongs to the page comes in through `hooks`, see outing.js.
const {min,max,abs,hypot,atan2,sin,PI}=Math;
const run=2.42,side=home.side==='x';
export const reach=2.5,glass=-.85,sill=.066;
// Metres from the wall (`u`, minus is indoors) and along it to the right, seen from the yard.
export const spot=(u,v)=>side?{x:home.x+u,z:home.z-v}:{x:home.x-v,z:home.z-u};
export const local=p=>side?{u:p.x-home.x,v:home.z-p.z}:{u:home.z-p.z,v:home.x-p.x};
const outward=side?PI/2:PI,inward=outward+PI;
// Up the step into the house, and up the five steps to the lift: a line through the middle of each.
const stride=(hall.foot-hall.top)/4,climb=u=>hall.rise*clamp((hall.foot+stride/2-u)/(stride*5),0,1);
export const level=u=>floorY+(sill-floorY)*clamp((.4-u)/.14,0,1)+climb(u);
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
// Where one stands to be asked in, and where the button measures from.
export const mat=spot(.75,0),knob=spot(.35,0);
// What lies underfoot there: the mat, and the step, which begins a little before its edge.
function tread(p){
  const {u,v}=local(p);if(u>1.2||u<hall.back||abs(v)>1.7)return 0;
  const low=abs(v)<.74?.036:floorY;return low+(sill-low)*clamp((.62-u)/.2,0,1)+climb(u)
}
// The rope of leash.js knows one flat ground only: on our threshold it lies on top as well and
// is not torn in two by the edge of the step.
export function overSill({points,step,reset}){
  const lift=()=>{for(let i=1;i<points.length-1;i++){const p=points[i],y=tread(p)+.012;if(p.y<y)p.y=y}};
  return {points,step(...v){const taut=step(...v);lift();return taut},reset(...v){reset(...v);lift()}}
}
// A film may take so long. What is not there by then goes in as in older days.
const dusk=2.5,fade=.42,most=4.8;

export function makeDoor({walk,nav,season,random=Math.random,emit=()=>{},taken=()=>false}){
  const winter=season==='winter',{girl,dog,cat}=walk;
  let hook={},open=0,want=false,ajar=0,phase='',t=0,cast=[],going=null,quick=false,late=0,lit=0,called=0,pushing=0,back=0,free=false,film=0,stray=[],soon=0,guest=null,bid=false;
  // Whoever has just come out does not hold the door open: only who comes back to it.
  const been=new Map();
  const say=text=>hook.say&&hook.say(text);
  const bodies=()=>[girl,dog,cat,walk.mate].filter(b=>b&&(b===girl||b===dog||(b===cat?walk.tom&&walk.tom.out&&!walk.tom.on:b.out&&!b.on)));
  const me=()=>walk.lead(),mine=b=>b===me()||walk.alone(b);
  // Another game has one of us, see games.js. Going home is the end of it: everybody lets go.
  const playing=()=>!!walk.games&&(walk.games.busy()||[girl,dog,cat].some(taken)||walk.games.engaged('door'));
  // Right in the middle of it. A kitten who trots along to her mother, or a snowman whom somebody
  // dresses over there, waits: that alone keeps nobody from going home.
  const amid=()=>{
    if(!playing())return false;
    if(walk.games.busy()||[girl,dog,cat].some(taken))return true;
    const w=walk.games.wish(0);return !!w&&!!w.at&&gap(w.at,me())<4
  };
  const fit=b=>!b.air&&(b.y||0)<.12&&!b.perch&&!(b===cat&&walk.tom&&(walk.tom.on||walk.tom.den||walk.tom.arc));

  // ---- Everybody in a film has his own few steps. `q.x`, `q.z` are the truth: whatever else
  // pushes at a body meanwhile must not throw him out of the house.
  function actor(b,make,at){
    const p=at||b,q={b,x:p.x,z:p.z,pace:at?0:b.pace||0,done:false};
    q.play=make(q);q.play.next();return q
  }
  function write(q){
    const {u}=local(q),b=q.b;
    b.x=q.x;b.z=q.z;b.y=b.floor=level(u);b.pace=q.pace<.03?0:q.pace;b.speed=clamp(b.pace/run,0,1);b.goal=null;b.way=[];b.stuck=0
  }
  function go(q,p,speed,dt,near=.06){
    const x=p.x-q.x,z=p.z-q.z,d=hypot(x,z);
    q.pace+=(speed-q.pace)*(1-Math.exp(-dt*9));
    const s=min(d,q.pace*dt);
    if(d>1e-4){q.x+=x/d*s;q.z+=z/d*s;if(d>.05)q.b.heading+=turn(q.b.heading,atan2(x,z))*(1-Math.exp(-dt*13))}
    return d-s<=near
  }
  function rest(q,dt){q.pace*=Math.exp(-dt*13)}
  function* to(q,p,speed,near){for(;;){const dt=yield;if(go(q,p,speed,dt,near))return}}
  // From further away round the bushes, as on every walk.
  function* come(q,p,speed){
    for(;;){
      const dt=yield;
      if(gap(q,p)<3.4&&nav.clear(q,p)){if(go(q,p,speed,dt,.1))return;continue}
      q.b.x=q.x;q.b.z=q.z;const there=walk.kit.go(q.b,p,speed,dt,.2);q.x=q.b.x;q.z=q.b.z;q.pace=q.b.pace;if(there)return
    }
  }
  function* wait(q,seconds,each){for(let s=0;s<seconds;){const dt=yield;s+=dt;rest(q,dt);if(each)each(min(1,s/seconds),dt)}}
  const face=(q,h,dt)=>{q.b.heading+=turn(q.b.heading,h)*(1-Math.exp(-dt*12))};
  const part=b=>cast.filter(q=>q.b===b)[0]||null,inside=(b,u=-.2)=>{const q=part(b);return !q||local(q).u<u};

  // ---- Going in. Lili first, in winter with clean paws. The girl holds the door for her, and
  // at the very last moment the cat shoots in before her feet, his tail in the air.
  function* houndIn(q){
    yield* come(q,spot(winter?.66:.5,0),3.5);
    if(winter&&!quick){
      emit('paws',{x:q.x,y:.1,z:q.z});
      yield* wait(q,.42,(u,dt)=>{face(q,inward,dt);dog.shake=.62*sin(u*34)*(1-u*.5)});dog.shake=0
    }
    yield* to(q,spot(-.6,0),2.9);yield* to(q,spot(-2.6,.16),3.2);
    // Up the steps, and before the lift she looks round: is everybody there?
    yield* to(q,spot(-3.9,.2),3);yield* to(q,spot(-4.55,.36),2.7);yield* wait(q,2,(u,dt)=>face(q,outward+.5,dt))
  }
  // Her left hand is on the edge of the leaf.
  const holds={left:1,lx:.33,ly:.98,lz:.1,hy:.28,hx:.12,lean:.1};
  function* childIn(q){
    const others=cast.some(o=>o.b!==girl);
    if(others){
      yield* come(q,spot(.47,-.66),2.9);
      if(!quick)walk.mime(girl,holds);
      for(let s=0;s<1.1&&!(inside(dog,.1)&&(!part(cat)||local(part(cat)).u<.45))&&!quick;){const dt=yield;s+=dt;rest(q,dt);face(q,inward-1.25,dt)}
      walk.mime(girl,null)
    }else yield* come(q,spot(.5,0),2.9);
    yield* to(q,spot(.1,-.12),2.6);yield* to(q,spot(-.7,.02),2.8);yield* to(q,spot(-2.7,-.1),2.95);yield* to(q,spot(-3.9,-.1),2.5);yield* to(q,spot(-4.75,-.12),2.3)
  }
  function* catIn(q){
    yield* come(q,spot(1.05,-.1),3.4);
    for(let s=0;s<.9&&!inside(dog)&&!quick;){const dt=yield;s+=dt;rest(q,dt);face(q,inward,dt)}
    // Two cats of two children side by side, not one inside the other.
    const o=walk.skin==='red'?.3:0;
    yield* to(q,spot(.2,-.3+o),3);yield* to(q,spot(-.7,-.1+o),3.2);yield* to(q,spot(-2.7,-.3+o),3.3);yield* to(q,spot(-3.9,-.36+o),3);yield* to(q,spot(-4.7+o,-.34+o),2.6);yield* wait(q,2,(u,dt)=>face(q,outward-.5,dt))
  }
  // ---- Winter does not live here, see home-crew.js. Led by the game he comes along as far as the mat
  // and sits down beside it. He says a small «мяу», looks after them and stays: he is in nobody's film,
  // so nobody waits for him. When they come out again he sits there, gets up and says hello.
  const seat=spot(.95,.82),sits={sit:.95},doorstep=spot(-1.2,0);
  function* seeOff(q){
    yield* come(q,seat,3.1);
    for(let s=0,said=false;;){const dt=yield;s+=dt;rest(q,dt);face(q,atan2(doorstep.x-q.x,doorstep.z-q.z),dt);if(s>.15)walk.mime(cat,sits);if(!said&&s>.45){said=true;emit('mew',{x:q.x,z:q.z,h:walk.skin})}}
  }
  function* welcome(q){
    walk.mime(cat,sits);const at=()=>atan2(me().x-q.x,me().z-q.z);
    for(;;){const dt=yield;rest(q,dt);face(q,at(),dt);if(local(me()).u>-.3)break}
    walk.mime(cat,null);emit('mew',{x:q.x,z:q.z,h:walk.skin});yield* wait(q,.4,(u,dt)=>face(q,at(),dt));
    // To meet them, but not before their feet.
    yield* to(q,spot(1.75,1.05),1.7);yield* wait(q,.7,(u,dt)=>face(q,at(),dt))
  }
  function attend(dt){
    // Perhaps he is mine only now: a friend has led him, who goes in before me. From Lili's back he gets off first.
    if(bid&&!guest&&phase==='in'&&walk.alone(cat)){if(walk.tom.on)walk.tom.alight();else if(near(cat)){bid=false;guest=actor(cat,seeOff)}}
    const q=guest;if(!q)return;
    if(walk.away(q.b)||q.b===me()||!walk.tom.out||q.wrote&&hypot(q.b.x-q.wrote.x,q.b.z-q.wrote.z)>1.6||q.play.next(dt).done){letGo();return}
    write(q);q.wrote={x:q.x,z:q.z}
  }
  function letGo(){const q=guest;guest=null;bid=false;if(q)walk.mime(q.b,null)}
  // ---- And out again: with a rush, the girl last.
  const ends=new Map([[girl,[2.55,-.45]],[dog,[3.65,.3]],[cat,[3.2,-.1]]]);
  // Four players come out as four casts of one, often in the same second: each hero has a place of
  // his own out there, or four bodies stand in one another.
  const places={girl:[2.35,-.5],dog:[3.2,.35],cat:[2.45,.55],red:[4,-.5]};
  // And on the steps, from which they come down one behind the other.
  const treads={girl:[-3.8,-.1],dog:[-2.7,.12],cat:[-3.1,-.3],red:[-3.45,.3]};
  const bound=(first,late,speed)=>function*(q){
    yield* wait(q,late);yield* to(q,spot(.3,first),speed);
    yield* to(q,spot(...(cast.length>1?ends.get(q.b):walk.crew&&walk.crew.company()&&places[walk.crew.me()]||[2.35,0])),speed,.05)
  };

  const near=b=>mine(b)&&fit(b)&&gap(b,knob)<8&&(b===me()||!taken(b));
  function begin(kind){
    cast=[];phase=kind;t=lit=called=back=age=0;quick=free=false;film++;going=null;pushing=0;want=true
  }
  // `true`: the film runs and `hook.home` is called behind the curtain of light.
  function enter(){
    if(phase)return true;
    const lead=me();
    if(!fit(lead)||gap(lead,knob)>6)return false;
    if(playing())walk.stop();else walk.aide.stop();
    // The little one stays in the yard with her mother.
    const kitten=walk.games&&walk.games.find('kitten');if(kitten&&kitten.k.on>.01)kitten.ride(false);
    walk.over=false;begin('in');
    // Whoever has pressed from a few steps away gets there first, and the film is as long as ever.
    late=clamp((gap(lead,knob)-1.7)/3,0,1.1);
    const make=new Map([[dog,houndIn],[girl,childIn],[cat,catIn]]);
    // First of all who, then the steps: each looks at the others.
    bid=cat!==lead;
    const who=[dog,cat,girl].filter(b=>near(b)&&(b!==cat||b===lead));
    cast=who.map(b=>({b,x:b.x,z:b.z,pace:b.pace||0}));
    cast=who.map(b=>actor(b,make.get(b)));
    return true
  }
  // Out of the flat. They have just left the lift and are on the steps when the light fades.
  // `waits`: the cat has seen them off and is still here.
  function appear(waits){
    release();begin('out');open=1;ajar=1;
    const lead=me(),all=!(walk.crew&&walk.crew.company());
    const who=[dog,girl,cat].filter(b=>b===lead||b!==cat&&all&&walk.alone(b)),alone=who.length<2;
    if(waits&&all&&lead!==cat&&walk.who!=='cat'&&!(walk.crew&&walk.crew.taken('cat'))){
      walk.tom.come();cat.heading=inward;guest=actor(cat,welcome,seat);write(guest)
    }
    // Two cats of two children may come in the same second and not have heard of each other yet.
    const start=new Map([[dog,[-2.85,.05,bound(.05,0,3.2)]],[girl,[-3.55,-.12,bound(-.15,0,alone?2.7:2.9)]],[cat,walk.skin==='red'?[-2.45,-.36,bound(-.14,alone?0:.12,alone?2.9:3.15)]:[-3.3,.3,bound(.14,alone?0:.12,alone?2.9:3.15)]]]);
    cast=who.map(b=>({b}));
    cast=who.map(b=>{const [u,v,make]=start.get(b);b.heading=outward;return actor(b,make,all?spot(alone?-3:u,alone?0:v):spot(...treads[walk.crew.me()]))});
    for(const q of cast)write(q);for(const b of bodies())been.set(b,false);emit('out',{});
  }
  // Nobody may stay in the wall, whatever has ended the film.
  function release(){
    // The light has begun, and nobody will change what is behind it.
    if(lit&&!called)emit('dark',{});
    letGo();const was=cast;cast=[];phase='';going=null;soon=0;lit=called=pushing=back=0;quick=free=false;
    for(const q of was){
      if(q.b===girl)walk.mime(girl,null);if(q.b===dog)dog.shake=0;
      if(walk.away(q.b))continue;
      if(nav.valid(q.b.x,q.b.z,q.b.radius||.2)){q.b.y=q.b.floor=floorY;continue}
      for(const v of [0,.55,-.55,1.05,-1.05]){const p=spot(.55,v);if(nav.valid(p.x,p.z,.26)&&!was.some(o=>o!==q&&gap(o.b,p)<.4)){Object.assign(q.b,p);break}}
      q.b.y=q.b.floor=floorY;q.b.pace=q.b.speed=0;q.x=q.b.x;q.z=q.b.z
    }
  }

  // ---- The way there
  function knock(){
    going=null;
    if(phase)return;
    if(hook.leave)hook.leave()
  }
  function route(tries=4){
    // The girl to where she will hold the door, everybody else to the middle of the mat.
    const lead=me(),to=lead===girl&&(walk.alone(dog)||walk.alone(cat))?spot(.72,-.6):mat;
    if(gap(lead,to)<.45){knock();return true}
    // Somebody stands in the way for a moment: once more.
    if(!walk.send(to,()=>{if(gap(lead,to)>1.6&&tries-->0&&lead===me())route(tries);else knock()}))return false;
    going={order:walk.ordered(),t:0};return true
  }
  // From anywhere in the yard. No question asked, steering away calls it off.
  function lead(){
    if(phase){quick=true;return true}
    if(going)return true;
    const lead=me();
    // Up on a roof, or in the middle of a scene: as soon as that is over. The stick calls it off.
    if((lead.y||0)>.3||lead.perch||lead.air||walk.busy()&&taken(lead)){soon=15;say('Сейчас, только доиграем!');return true}
    if(playing())walk.stop();
    if(gap(lead,knob)<1.5&&!walk.busy()){knock();return true}
    if(!route()){say('Сейчас, только доиграем!');return false}
    if(hook.trail)hook.trail();if(hook.run)hook.run();return true
  }
  // Home is no game: one is asked only before the door, looking at it or on the way to it, not
  // when one has just come out, and never in the middle of a game. The door itself, its sign and
  // the menu lead home at any time.
  let age=0,asked=false,since=0;
  function turned(b,range){
    // On the mat itself it is enough not to turn one's back to it: one may have come along the wall.
    const d=gap(b,knob),on=d<.8,to=on?inward:atan2(knob.x-b.x,knob.z-b.z);
    return d<range+(asked?.3:0)&&local(b).u>.1&&abs(turn(b.heading,to))<(on?1.9:.9)+(asked?.35:0)
  }
  function offers(){
    if(phase||going||age<8||amid()){asked=false;return []}
    const all=walk.tasks.every(q=>q.done),cat=walk.who==='cat',range=!cat&&all?3.1:2.5;
    if(!turned(me(),range)){asked=false;return []}
    if(!asked){asked=true;since=age}
    // A finger on its way to the button that was there before does not end the walk.
    return [{id:'leave',label:'Домой',icon:'home',at:knob,range:range+.3,bias:cat?walk.tom.on?-3.4:.8:all?-6.4:.8,tap(){if(age-since>.45)knock()}}]
  }

  function swing(dt){
    // Near, and either on the way to it or not just come out of it. A friend who only trots
    // round me on my own screen does not keep it swinging.
    let near=0;
    for(const b of bodies())if(b===me()||walk.away(b)||b===walk.mate){
      // Somebody else who comes out from indoors: at once, he is there in a moment.
      // At a gallop she would be there before it is open.
      const {u,v}=local(b.next||b),d=hypot(max(0,u),max(0,abs(v)-.3))-max(0,b.pace-2.5)*.8,out=u<-.6&&walk.away(b);
      if(out&&u>hall.back)been.set(b,true);
      if(d>2.9||u<hall.back){been.set(b,true);continue}
      const to=turn(b.heading,atan2(knob.x-b.x,knob.z-b.z));
      if(!been.has(b))been.set(b,false);
      if(!been.get(b)&&!phase&&d<reach&&u>.45&&b.pace>.3&&abs(to)<.9)been.set(b,true);
      if(been.get(b)&&d<(want?reach+.25:reach)&&(out||u>-3))near++
    }
    const now=!!phase||!!stray.length||near>0||!!walk.over;
    if(now!==want){want=now;emit(now?'open':'shut',{x:knob.x,z:knob.z})}
    ajar=clamp(ajar+(want?dt/.42:-dt/.6),0,1);open=ajar*ajar*(3-2*ajar)
  }
  // A body that has become mine while its player went in: it comes out again by itself.
  function astray(b){
    if(b!==girl&&b!==dog&&b!==cat||b===cat&&!(walk.tom&&walk.tom.out&&!walk.tom.on)||walk.away(b)||cast.some(q=>q.b===b))return false;
    const {u,v}=local(b);return u<.26&&u>hall.back&&abs(v)<1.35&&!nav.valid(b.x,b.z,.2)
  }
  function lost(dt){
    const was=stray;stray=[girl,dog,cat].filter(astray);
    // Out at last, by himself or pulled by somebody: from the doorstep down to the ground.
    for(const b of was)if(stray.indexOf(b)<0&&!walk.away(b)&&!b.air&&!b.perch&&b.y<.1&&!cast.some(q=>q.b===b))b.y=b.floor=floorY;
    for(const b of stray){
      const {u,v}=local(b),pace=u<-1.5?2.8:1.9,p=spot(u+pace*dt,v+(clamp(v,-.12,.12)-v)*min(1,dt*6));
      b.x=p.x;b.z=p.z;b.y=b.floor=level(u);b.heading+=turn(b.heading,outward)*(1-Math.exp(-dt*12));b.pace=pace;b.speed=min(1,pace/run);b.air=false
    }
  }
  // «Домой» was touched up on the roof or in the middle of a scene: now.
  function later(dt,push){
    if(!(soon>0))return;
    const b=me();soon=push>.3||phase||going?0:soon-dt;
    if(soon>0&&!walk.busy()&&!taken(b)&&(b.y||0)<.1&&!b.air&&!b.perch){soon=0;lead()}
  }
  function tick(dt,push,input){
    later(dt,push);if(!phase)age+=dt;
    if(going){going.t+=dt;if(walk.ordered()!==going.order||going.t>60)going=null}
    lost(dt);swing(dt);
    const lead=me(),{u,v}=local(lead);
    if(!phase){
      // Through the open door, on purpose: against the wall there one would only run on the spot.
      const into=push>.5&&input?-(side?input.x:-input.z)/push:0;
      pushing=u<.36&&u>0&&abs(v)<.46&&into>.72&&open>.55&&fit(lead)&&!walk.busy()&&!taken(lead)&&!(walk.car&&walk.car.riding())?pushing+dt:0;
      if(pushing>.2){pushing=0;knock()}
      return
    }
    t+=dt;
    // Somebody else has taken one of them meanwhile: he goes his own way.
    cast=cast.filter(q=>q.b===lead||!walk.away(q.b));
    const q=part(lead);
    // Dropped somewhere else by a portrait, a car or a test: then this is no longer our film.
    if(!q&&!free||q&&q.wrote&&hypot(lead.x-q.wrote.x,lead.z-q.wrote.z)>1.6){release();return}
    for(const o of cast)if(!o.done){o.done=!!o.play.next(dt).done;if(o.done)o.play=null}else rest(o,dt);
    for(const o of cast){write(o);o.wrote={x:o.x,z:o.z}}
    attend(dt);
    const at=local(q||lead).u;
    if(phase==='in'){
      // Away from the door: then not. Only as long as he is still outside.
      const off=push>.4&&input?(side?input.x:-input.z)/push:0;
      back=off>.3&&at>.3&&!lit?back+dt:0;
      if(back>.28){release();return}
      if(!lit&&(quick||t>dusk+late||at<-4||at<-2.7&&(t>1.75+late||cast.every(o=>local(o).u<-1.4)))){lit=1e-6;emit('light',{seconds:quick?.3:fade})}
      if(lit){
        lit+=dt;
        if(!called&&(lit>(quick?.3:fade)||t>most)){called=1e-6;if(hook.home)hook.home();else release()}
        // Nobody has drawn the curtain: back into the yard.
        else if(called&&(called+=dt)>2.5){emit('dark',{});release()}
      }
    }else{
      // The stick is mine again as soon as I am out of the house, see `facing`.
      if(!free&&at>.45&&push>.3)free=true;
      if(free)cast=cast.filter(o=>o.b!==lead);
      if(t>2.5&&cast.every(o=>o.done)||t>most)release()
    }
  }

  // ---- What the lens sees: from behind up to the door, and out again from the front, once
  // round them until one looks into the yard as always.
  const shot={},toYard=PI-outward,toDoor=PI-inward;
  function view(aspect=1.33){
    if(!phase)return null;
    // A narrow picture steps back by itself, see yard-stage.js.
    const near=aspect<1?.78:1;
    const s=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
    if(phase==='in'){
      // Behind them up to the door and a little way in, until one sees the lift open.
      const k=s(t/1.7),j=s((t-1.15-late)/1.2),p=spot(.62-.17*j,0);
      return Object.assign(shot,p,{id:'door-in'+film,yaw:toDoor,far:(3.9-1.35*k-.95*j)*(aspect<1?.92:1),y:1.02+.1*j,high:1.5-.1*k,free:false,soft:true,own:true})
    }
    // Between our two lanterns and not through one of them: it is close to her by then.
    const k=s((t-1.12)/.95),j=s((t-1.12)/.45),l=local(me()),p=spot(.95+(clamp(l.u+.4,.95,8)-.95)*j,l.v*.7*j);
    return Object.assign(shot,p,{id:'door-out'+film,yaw:toDoor+PI*k,far:(3.5-1.1*(1-s(t/1.05))-1.35*s((t-1.12)/.75))*near,y:.92,high:1.42+.35*k,free:false,soft:false,own:true})
  }
  // Where a finger counts, wherever it lands: the little house on the sign and every letter, the
  // door from top to bottom, the glass beside it; on a signpost its house and the whole board.
  const touch=[];
  const feel=(p,y,r)=>touch.push(Object.assign(p,{y,r,tap:lead}));
  for(const v of [-.95,-.45,.05,.55,1.05])feel(spot(1.28,v),3.02,44);feel(spot(1.28,-.86),3.5,40);
  for(const y of [.4,1.1,1.75])feel(spot(-.4,0),y,46);for(const v of [-.92,.92])for(const y of [.8,1.6])feel(spot(-.7,v),y,38);
  for(const {x,z,to} of front.waymarks||[]){
    const n=hypot(to[0],to[1]),along=a=>({x:x+to[0]/n*a,z:z+to[1]/n*a});
    feel(along(0),2.24,46);for(const a of [-.1,.4,.9])feel(along(a),1.56,46)
  }
  return {hooks(h){hook=h||{}},enter,appear,go:lead,release,offers,tick,view,
    // How far the door is open, 0…1, and what goes on: '', 'in' or 'out'. For door-parts.js.
    open:()=>open,phase:()=>phase,going:()=>!!going,
    // Whoever sits at another screen and is at home now, see crew.js.
    faces:()=>walk.crew&&walk.crew.view?walk.crew.view().filter(q=>q.inside).map(q=>q.hero):[],
    busy:()=>phase==='in'||phase==='out'&&!free,
    // Somebody goes to the lift or comes out of it, here or on the screen of a friend.
    rides(){
      if(phase==='in')return t>.6+late*.9||cast.some(o=>local(o).u<-1);
      if(phase==='out')return t<.75;
      for(const b of [girl,dog,cat,walk.mate])if(b&&walk.away(b)){const {u,v}=local(b.next||b);if(u<-.9&&u>-6&&abs(v)<1.6)return true}
      return false
    },
    // The lens looks at the door while we come out and turns only then. Up on the stick means
    // into the yard all the time, and not straight back into the house.
    facing:()=>phase==='out'?toDoor+PI:null,
    has:b=>cast.some(q=>q.b===b)||!!guest&&guest.b===b||astray(b),
    prompt:()=>phase==='in'&&!called?{id:'leave',label:'Домой',icon:'home',at:knob,tap(){quick=true}}:null,
    wish:()=>going?{id:'home',icon:'home',at:mat,rank:0,say:'Бежим домой!'}:null,
    tap:()=>{if(phase==='in')quick=true;return !!phase&&!free},
    jump:()=>!!phase&&!free,
    things(){
      if(phase)return [];
      return touch
    },
    // The round picture over the door, for whoever is too far away to be asked in.
    mark(){
      if(phase||going||walk.busy()||walk.over)return null;
      const lead=me(),d=gap(lead,knob);if(d<7||d>48)return null;
      return Object.assign(spot(1.1,-1.62),{y:3.98,d})
    }}
}
