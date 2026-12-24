import {turn,clamp} from './navigation.js';
import {light} from './door-light.js';
import {mats} from './home-crew.js';
import {makeHallDoor} from './home-door-parts.js';
import {makeLift} from './lift.js';
import {landing} from './stairs-hall.js';

// The front door seen from indoors, the other half of yard/door.js. It opens when somebody comes
// near and shows our landing on the fourth floor with the lift; the green button, a finger on it or
// simply walking on leads out. Out and in are the same little film as in the yard, the other way
// round: into the lift and out of it. Whoever came along with me comes in with me, the door falls
// shut behind us, and the lens goes round us to its usual place. main.js calls `frame` just before it draws, stage.js asks for the lens.
const {PI,min,max,abs,hypot,sin}=Math;
const run=2.42,at=5.2,floor=.018,paths={girl:2.5,dog:2.9,cat:3,red:3},row=['dog','girl','cat','red'],lane={dog:0,girl:-.12,cat:.14,red:.14},sill={dog:-.05,girl:.08,cat:-.02,red:0};
// If I am a cat, Lili keeps to the other side of the door: she is bigger than I am.
const apart={dog:-.19,girl:0,cat:.2,red:.2};
const feline=h=>h==='cat'||h==='red';
// She has held the door for them: the animals who are with me come in before the girl. The places
// of one party in the row are shared out anew, so nobody else's are touched.
const first=['dog','cat','red','girl'];
const slots=list=>{const free=row.map((h,i)=>list.indexOf(h)<0?-1:i).filter(i=>i>=0),at={};first.filter(h=>list.indexOf(h)>=0).forEach((h,n)=>{at[h]=free[n]});return at};
const ease=(dt,k)=>1-Math.exp(-dt*k),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};

export function makeHomeDoor({s,world,nav,season,play,busy,hush=()=>{}}){
  const parts=makeHallDoor(world.scene,world.lightDevice,season()==='winter');
  const said={click:['lamp-click',.45],hum:['lift-hum',.4],ding:['lift-ding',.5]},ride=makeLift({at:4,reduced:parts.reduced,play:n=>play(said[n][0],said[n][1])});
  let open=0,ajar=0,want=false,phase='',t=0,cast=[],then=null,gone=false,pushing=0,free=false;
  // Alone in the flat there is only Lili, and she is the state of the game itself.
  const solo={get x(){return s.p.x},set x(v){s.p.x=v},get y(){return s.p.y},set y(v){s.p.y=v},get z(){return s.p.z},set z(v){s.p.z=v},
    get heading(){return s.heading},set heading(v){s.heading=v},get speed(){return s.speed},set speed(v){s.speed=v}};
  const mode=()=>s.mode==='free'||s.mode==='play'||!!s.house;
  const hero=()=>s.house?s.house.hero:'dog',body=h=>s.house?s.house.body(h):solo;
  const present=()=>s.house?s.house.present():['dog'];
  // Whom the game leads on this screen, if nobody else is at home who might need him.
  const led=()=>s.house&&!s.house.crew.company()?present().filter(h=>h!==hero()&&s.house.crew.mine(h)):[];

  // Somebody else has put him elsewhere: a portrait, the map, a test. Then it is no longer our film.
  const moved=q=>!!q.wrote&&hypot(s.p.x-q.wrote.x,s.p.z-q.wrote.z)>.9;
  function put(h,x,z,way,late=0){
    const b=body(h);return {h,b,x,z,way,late,pace:0}
  }
  function write(q){
    const b=q.b;b.x=q.x;b.z=q.z;b.y=floor;b.speed=clamp(q.pace/run,0,1);
    if(b===solo||q.h===hero()){s.floor=floor;s.air=false}else{b.pace=q.pace;b.floor=floor}
  }
  // A friend who comes home at the same moment on another screen: one after the other.
  function queue(q){
    if(phase!=='in'||!s.house||q.z<4.2)return false;
    for(const h of present())if(!cast.some(o=>o.h===h)){
      const b=body(h),d=b.z-q.z;
      if(hypot(b.x-q.x,d)<.4&&(d<-.12||d<.12&&row.indexOf(h)<row.indexOf(q.h)))return true
    }
    return false
  }
  function step(q,dt){
    if((q.late-=dt)>0)return;
    if(queue(q)){q.pace*=1-ease(dt,14);return}
    const p=q.way[0];
    if(!p){q.pace*=1-ease(dt,13);if(q.look!==undefined)q.b.heading+=turn(q.b.heading,q.look)*ease(dt,6);return}
    const x=p[0]-q.x,z=p[1]-q.z,d=hypot(x,z);
    q.pace+=(paths[q.h]-q.pace)*ease(dt,9);const n=min(d,q.pace*dt);
    if(d>1e-4){q.x+=x/d*n;q.z+=z/d*n;if(d>.05)q.b.heading+=turn(q.b.heading,Math.atan2(x,z))*ease(dt,13)}
    if(d-n<.05)q.way.shift()
  }
  // Nobody stands between me and my own eyes, and nobody vanishes behind me. An animal is small
  // and the lens hangs low behind it: the girl stops beside it, the other animal runs on ahead.
  const low={dog:{dog:[.24,2.75],girl:[-.46,3.05],cat:[-.4,1.75]},cat:{cat:[.28,2.72],girl:[-.46,3.1],dog:[-.42,1.75]},girl:{cat:[-.04,1.6]}};
  function place(h,me,team){
    const p=low[feline(me)?'cat':me][feline(h)?'cat':h];
    return p&&nav.valid(p[0],p[1],.25)&&present().every(q=>team.indexOf(q)>=0||Math.hypot(body(q).x-p[0],body(q).z-p[1])>.45)?p:null
  }
  // `along`: who has come through the door with me. The others are at home and see us come.
  function arrive(along){
    reset();
    const me=hero(),mine=body(me),spot=[mine.x,mine.z];
    // In the flat of the common yard the others appear with the first picture.
    if(s.house){
      // This is sent to the others already: my place in the row.
      const team=(along||[]).filter(h=>h!==me&&!s.house.crew.taken(h)).concat(me),i=api.crowd?slots(team)[me]:first.filter(h=>team.indexOf(h)>=0).indexOf(me);mine.x=(feline(me)?apart:lane)[me];mine.z=at+.38+i*.42;s.house.frame(0);mine.x=spot[0];mine.z=spot[1];
      // As long as nobody has reported from in here the game waits with them. Not with my own.
      for(const h of along||[])if(h!==me&&present().indexOf(h)<0&&!s.house.crew.taken(h)&&s.house.crew.mine(h))Object.assign(body(h),{x:mats[h][0],z:mats[h][1],y:floor,floor,heading:PI,out:true})
    }
    const from=(along||[]).filter(h=>h!==me&&present().indexOf(h)>=0&&s.house&&s.house.crew.mine(h));
    phase='in';t=0;gone=free=false;open=ajar=1;want=true;ride.here();
    // Lili is always the first. I end where the game has put me.
    // Everybody has his own place in the row: friends who press at the same moment at other
    // screens come in one behind the other as well.
    const order=first.filter(h=>h===me||from.indexOf(h)>=0),many=order.length>1||!!s.house&&s.house.crew.view().some(q=>q.busy),slot=slots(order),stayed=present().filter(h=>order.indexOf(h)<0&&s.house.crew.mine(h)),outer=feline(me)?apart:lane,inner=feline(me)?apart:sill;
    // Behind the lens: it does not look over his head, and there he is when it has gone round us.
    // With a friend at home he stands where he stands.
    if(stayed.length&&!s.house.crew.company())stayed.forEach((h,n)=>{const p=[[me==='girl'?-.05:.62,.95],[.25,.7],[-.4,.75]][n];Object.assign(body(h),{x:p[0],z:p[1]})});
    cast=order.map((h,n)=>{
      const i=api.crowd&&many?slot[h]:n;
      const b=body(h),end=place(h,me,order)||[b.x,b.z],q=put(h,many?outer[h]:0,at+.38+i*.42,[[many?inner[h]:0,at-.25],end],n*.1);
      b.heading=PI;return q
    });
    // Whoever has stayed at home looks up.
    for(const h of stayed){
      const b=body(h);cast.push(Object.assign(put(h,b.x,b.z,[]),{look:Math.atan2(-b.x,at-b.z)}))
    }
    api.crowd=1;for(const q of cast)write(q)
  }
  // `work` is what follows when the light has filled the picture.
  function leave(work){
    if(phase){if(phase==='out')t=max(t,9);return}
    const me=hero(),b=body(me),d=hypot(b.x,at-b.z);
    if(!mode()||d>3.4||s.air||s.windup||s.activity||s.wash||s.floor>.1||busy()){if(!light.on)light.fill({day:true,seconds:.3});work();return}
    phase='out';t=0;gone=free=false;then=work;want=true;hush();
    const near=led().filter(h=>{const q=body(h);return hypot(q.x-b.x,q.z-b.z)<3.2&&!q.air&&q.y<.1&&nav.path(q,[{x:0,z:4.4}]).length});
    const order=['dog','girl','cat','red'].filter(h=>h===me||near.indexOf(h)>=0);
    cast=order.map((h,i)=>{
      const q=body(h),wait=order.length>1?i*.12:0;
      return Object.assign(put(h,q.x,q.z,[[i%2?.12:-.05,4.55],[i%2?.1:-.04,at+.2],[-.4+(i%2?.16:-.1),at+2.1+(i<2?.2:-.1)]],wait),{pace:q.speed*run})
    });
  }
  function reset(){
    const was=phase;phase='';then=null;pushing=0;cast=cast.filter(q=>q.b.z>4.9);
    // Never outside, whatever has happened to the film.
    if(was)for(const q of cast){q.b.x=clamp(q.b.x,-.4,.4);q.b.z=4.4;q.b.speed=0}
    cast=[]
  }
  function frame(dt,stick,playing){
    if(!playing||!mode()){
      if(phase&&!light.on)reset();
      if(!phase){if(open){open=ajar=0;want=false}ride.reset();parts.rest();return}
    }
    const winter=season()==='winter';
    if(!phase){
      const p=s.p,near=q=>hypot(max(0,abs(q.x)-.3),max(0,at-q.z)),d=min(...present().map(h=>near(body(h))));
      const now=d<(want?1.75:1.5);if(now!==want){want=now;play('door',now?.4:.25)}
      // Through the open door, on purpose.
      pushing=stick>.5&&p.z>4.86&&abs(p.x)<.45&&abs(turn(0,s.heading))<.6&&open>.55&&!s.carry&&!busy()?pushing+dt:0;
      if(pushing>.2){pushing=0;if(api.out)api.out()}
    }else if(phase==='out'||!light.on||t>0){
      // Coming in it waits until the light begins to fade.
      t+=dt;
      const me=cast.filter(q=>q.h===hero())[0];
      if(!me||s.house&&me.b!==body(me.h)||moved(me)){reset();return}
      for(const q of cast){
        if(free&&q===me||s.house&&q!==me&&!s.house.crew.mine(q.h))continue;
        step(q,dt);write(q)
      }
      me.wrote={x:s.p.x,z:s.p.z};
      if(phase==='out'){
        // The light that fills the picture is that of the lift: it stands open when we get there.
        if(!gone&&(me.z>at+.5||t>1.9)){
          gone=true;const p=world.project(-landing.lift,1.1,at-landing.back);
          light.fill({x:p.x/innerWidth,y:p.y/innerHeight});if(then)then()
        }
        // Nobody has fetched us: back to the mat, and no empty light over the picture.
        if(t>4&&light.on&&!light.kept)light.lift();
        if(t>4.5&&!light.on)reset()
      }else{
        if(cast.every(q=>q.z<at-.75)&&want){want=false;play('door',.35)}
        if(stick>.3&&t>.25&&me.z<4.7)free=true;
        if(t>(free?.75:1.75)&&(free||!me.way.length)||t>3.4){if(cast.some(q=>q.b.z>4.9))reset();phase=''}
      }
    }
    ajar=clamp(ajar+(want?dt/.42:-dt/.5),0,1);open=smooth(ajar);
    // The lift waits for whoever goes out, and shuts behind whoever comes home.
    parts.update(open,winter,ride.update(dt,{near:open>.02,call:phase==='out'&&t>.3||phase==='in'&&t<.55}))
  }
  // The lens, over what stage.js has worked out for the usual one.
  const eye={x:0,y:0,z:0},aim={x:0,y:0,z:0};
  function lens(camera,aspect){
    if(!phase||cast.some(q=>q.h===hero()&&moved(q)))return;
    const tall=aspect<=1,girl=hero()==='girl',pause=cast.length>1?.78:.42,k=phase==='in'?1-smooth((t-pause)/(free?.45:.95)):smooth(t/.45);
    if(k<=0)return;
    // The usual lens stands ready behind me. It looks there where the arc ends.
    camera.updateMatrixWorld();const e=camera.matrixWorld.elements,g=camera.position,far=2.2;
    const G=[g.x-e[8]*far,g.y-e[9]*far,g.z-e[10]*far],back=tall?1.35:1.75;
    eye.x=.36;eye.y=girl?1.3:1.02;eye.z=back;aim.x=-.02;aim.y=girl?.92:.74;aim.z=at-.2;
    // On the way in it goes round us on the free side of the hall, out it only leans in.
    const round=phase==='in'?sin(PI*k)*.95:0,mix=(a,b)=>a+(b-a)*k;
    camera.position.set(mix(g.x,eye.x)+round*(1-abs(mix(g.x,eye.x))*.5),mix(g.y,eye.y)+round*.18,mix(g.z,eye.z));
    camera.fov=mix(camera.fov,tall?62:52);
    // Half way it looks at me and not into a corner.
    const b=body(hero()),w=sin(PI*k)**.7*(phase==='in'?.85:0),by=(a,b)=>a+(b-a)*w;
    camera.lookAt(by(mix(G[0],aim.x),b.x),by(mix(G[1],aim.y),b.y+(girl?.8:.42)),by(mix(G[2],aim.z),b.z))
  }
  // `crowd`: a friend is in the yard as well and may press at the same moment, see goHome in
  // yard/outing.js. Otherwise nobody has to start further back in the row.
  const api={crowd:1,frame,lens,arrive,leave,reset,out:null,
    busy:()=>!!phase&&!free,holds:b=>!!phase&&cast.some(q=>q.b===b),
    get open(){return open},get phase(){return phase}};
  return api
}
