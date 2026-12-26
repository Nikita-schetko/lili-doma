// Mischief in the hall and Lili's bed. Rules only: no three, no page, no sound, Node plays them, see tests/home-mischief.mjs.
// Models, pictures and sounds are in hall-parts.js, the short films and the soft things in prank.js.
//
// The bed: up, three times round, plop. In his dream he flies and eats, until three alarm clocks have rung: dream.js. A
// bark wakes everybody, the barker too. Friends come and lie down as well, and whoever is awake may tickle: too long, and the sleeper jumps up. The umbrella: held as long as
// the green lasts it pops open and carries him off, and again just above the floor, higher and higher, up to the lamp.
// Slippers fly at heads. Hats. Keys that ring like the door. Switches: click-click-click-click is a disco.
import {clamp,turn} from '../navigation.js';
import {makeSkill} from '../skill.js';
import {makeDream,dozen} from './dream.js';
import {makeFilms,makeToss,heroes,puss,gap,hop,hands,flat as ground} from './prank.js';
const {PI,sin,cos,min,max,abs,hypot,atan2,exp,floor}=Math,none=[];
export {heroes};
export const hallMedals=[
  {id:'hall-dream',name:'Сладкий сон',hint:'Ложись в лежанку и съешь во сне 24 вкусняшки, пока будильник не разбудил!',icon:'hall-dream'},
  {id:'hall-umbrella',name:'Воздушный зонтик',hint:'Хлопай зонтиком у самого пола и взлети до лампы!',icon:'hall-umbrella'},
  {id:'hall-disco',name:'Диско!',hint:'Пощёлкай светом быстро-быстро!',icon:'hall-disco'}
];
// ---- Where everything is, in metres of the flat
export const bed={x:.997,y:.165,z:2.84},near={x:.36,z:2.84};
// Two in the bed, the second one half on the first, two before it with the head on the edge.
export const seats=[{x:.985,y:.165,z:2.80,a:.10},{x:.955,y:.265,z:2.93,a:-1.0},{x:.40,y:ground,z:3.06,a:PI/2+.15},{x:.40,y:ground,z:2.52,a:PI/2-.15}];
export const canopy={x:-.80,y:1.12,z:4.52},holder={x:-.25,z:4.50};
export const pile={x:-1.02,y:.525,z:4.19},hatter={x:-.30,z:4.12},keys={x:-1.157,y:1.45,z:3.82},ringer={x:-.36,z:3.72},door={x:0,z:4.62};
export const slippers=[{x:-.69,y:.02,z:3.06,sx:-.42,sz:3.06},{x:-.69,y:.02,z:3.24,sx:-.42,sz:3.24}];
export const switches=[
  {room:'hall',x:1.06,y:1.05,z:.012,a:0,sx:1.02,sz:.40},{room:'kitchen',x:3.52,y:1.05,z:-.075,a:PI,sx:3.52,sz:-.44},{room:'playroom',x:6.262,y:1.05,z:-.85,a:PI/2,sx:6.62,sz:-.85}];
export const hats=['','cone','top','pirate','chef','crown'],foods=['bone','fish','ice','cake'];
// How high the umbrella carries each of them: under the lamp there is room for the ears.
export const ceiling={girl:.92,dog:1.45,cat:1.62,red:1.62},low=.50;
const IN='in',NAP='nap',OUT='out',phases=['',IN,NAP,OUT],long={in:2.9,sit:1.0,out:.62};
const HAND=1,WIND=2,FLYING=3,WEAK=4,FLIP=5,winding=1.35,flips=1.7,weaks=1.6;
export const umbrella={HAND,WIND,FLYING,WEAK,FLIP};
const idx=h=>heroes.indexOf(h),soft=u=>{u=clamp(u,0,1);return u*u*(3-2*u)},mix=(a,b,u)=>a+(b-a)*u;

export function makeHall({w,nav,random=Math.random,emit,tell,taken,heroOf}){
  const sleepers={},hat={},lights={ord:0,bits:0,at:-99,t:0},party={left:0,room:0,beat:0},umb={h:'',phase:0,t:0,y:0,H:0,n:0,up:0,x:0,z:0,side:1,from:.5,to:.7,own:false,heard:0,best:0};
  const dream=makeDream({random,cue}),tick2={h:'',from:.5,to:.7,t:0},winds=makeSkill({wide:.22,from:.34,to:.9,random}),tickles=makeSkill({wide:.24,from:.36,to:.92,random});
  let time=0,said=0,ring={t:9,n:0,by:''},rings=[],clicks=[],pushed=0,room='';
  const me=()=>w.me(),body=h=>w.body(h),mine=h=>{const b=body(h);return !!b&&!w.away(b)},live=h=>w.here(h)&&w.live(h),first=()=>heroes.filter(live)[0];
  const inside=b=>b.x>-1.4&&b.x<1.45&&b.z>-.1&&b.z<5.2;
  const roomOf=b=>{if(!b)return -1;if(b.x>6.1&&b.z<-.02)return 2;const r=w.roomOf(b);return r==='hall'||r==='passage'&&b.x<1.6?0:r==='kitchen'?1:-1};
  const films=makeFilms({w,emit,tell,op:5,pose}),{begin,doing}=films;
  const toss=makeToss({w,nav,emit,tell,op:6,homes:slippers,random,films,inside});

  // ---- The bed
  const napping=h=>!!sleepers[h]&&sleepers[h].phase===NAP,asleep=()=>heroes.find(h=>sleepers[h]&&sleepers[h].phase!==OUT&&sleepers[h].slot<2);
  function room4(h){const order=h==='girl'?[2,3]:[0,1,2,3],used=heroes.filter(q=>sleepers[q]&&q!==h).map(q=>sleepers[q].slot);return order.find(i=>used.indexOf(i)<0)}
  const wayIn=q=>q.slot<2&&q.h!=='girl'?long.in:long.sit;
  function lie(h,phase,slot,t=0){
    const b=body(h);if(!b)return;const was=sleepers[h];
    sleepers[h]={h,phase,slot,t,c:was?was.c:0,x:b.x,y:b.y,z:b.z,a:b.heading,heard:time,snore:1.4,bite:9,hit:0,n:was?was.n:0};
    if(!was)emit('lie',{h,x:b.x,z:b.z});if(phase===OUT)emit('wake',{h,x:b.x,y:b.y,z:b.z})
  }
  const sayBed=h=>{const q=sleepers[h];tell(1,idx(h),q?phases.indexOf(q.phase):0,q?q.slot:0,q?q.t:0)};
  function goToBed(h){const i=room4(h);if(i===undefined||sleepers[h]||!mine(h))return false;lie(h,IN,i);sayBed(h);return true}
  function getUp(h){const q=sleepers[h];if(!q||q.phase===OUT)return;lie(h,OUT,q.slot);sayBed(h)}
  function leave(h,told=true){
    const q=sleepers[h],b=body(h);if(!q)return;delete sleepers[h];
    if(b&&!w.away(b)){const p=q.slot>1?q:near;stand(b,q.phase===OUT&&q.slot<2?b.x:p.slot>1?seats[q.slot].x:p.x,q.slot>1?seats[q.slot].z:near.z);b.speed=b.pace=0}
    if(told&&mine(h))sayBed(h)
  }
  function stand(b,x,z){if(!nav.valid(x,z,.252)){let best=9;for(let u=-.5;u<.5;u+=.1)for(let v=.3;v<4.9;v+=.1)if(nav.valid(u,v,.252)){const d=hypot(u-x,v-z);if(d<best){best=d;b.x=u;b.z=v}}}else{b.x=x;b.z=z}b.y=b.floor=ground;b.air=false;b.v=0;b.tilt=b.bank=b.tumble=0}
  function place(q,b,dt){
    const s=seats[q.slot],bedded=q.slot<2&&q.h!=='girl';b.air=false;b.v=0;
    if(q.phase===IN){
      const t=q.t,T=wayIn(q);b.speed=b.pace=0;
      if(!bedded){const u=soft(t/T);b.x=mix(q.x,s.x,u);b.z=mix(q.z,s.z,u);b.heading+=turn(b.heading,s.a)*min(1,dt*8);b.speed=.35*(1-u);b.pace=.8*(1-u);b.y=ground}
      else{
        // In with a hop, three times round, plop.
        const u=soft(t/.42),r=clamp((t-.42)/1.95,0,1),k=1-soft((t-2.2)/.3);b.x=mix(q.x,s.x,u)+.07*sin(r*18.85)*u*k;b.z=mix(q.z,s.z,u)+.07*cos(r*18.85)*u*k;b.y=mix(q.y,s.y,u)+.30*4*u*(1-u);
        const from=q.a+turn(q.a,PI/2);if(t<.42)b.heading+=turn(b.heading,from)*min(1,dt*14);else b.heading=from+(s.a-PI/2+6*PI)*r;if(r>0&&r<1){b.speed=.45;b.pace=1.1}
      }
    }else if(q.phase===NAP){b.x+=(s.x-b.x)*min(1,dt*10);b.z+=(s.z-b.z)*min(1,dt*10);b.heading+=turn(b.heading,s.a)*min(1,dt*10);b.y=bedded?s.y:ground;b.speed=b.pace=0}
    else{const u=soft(q.t/long.out),to=bedded?near:s;b.x=mix(q.x,to.x,u);b.z=mix(q.z,to.z,u);b.y=mix(q.y,ground,u)+(bedded?.26:0)*4*u*(1-u);b.heading+=turn(b.heading,bedded?-PI/2:s.a)*min(1,dt*8);b.speed=b.pace=0}
    b.floor=b.y
  }
  function sleeping(dt){
    for(const h of heroes){
      const q=sleepers[h],b=body(h);if(!q)continue;if(!b||!w.here(h)){delete sleepers[h];continue}
      q.t+=dt;q.c+=dt;q.bite+=dt;const own=mine(h);
      if(!own&&time-q.heard>6||own&&(w.other(b)||taken(b))){if(own)leave(h);else delete sleepers[h];continue}
      if(q.phase===IN&&q.t>=wayIn(q)){q.phase=NAP;q.t=0;emit('plop',{h,x:b.x,y:b.y,z:b.z});if(own)sayBed(h)}
      else if(q.phase===OUT&&q.t>=long.out){if(own){leave(h);begin(h,'stretch',true);continue}if(q.t>2){delete sleepers[h];continue}}
      if(q.phase===NAP&&(q.snore-=dt)<=0){q.snore=2.7;emit('snore',{h,x:b.x,y:b.y,z:b.z})}
      if(own)place(q,b,dt)
    }
    // The dream of my hero begins when he lies, and once it has burst he is awake.
    const q=sleepers[me()],naps=!!q&&q.phase===NAP;
    if(naps&&!dream.on)dream.begin(q.h==='dog'?0:q.h==='girl'?2:1);else if(!naps&&dream.on)dream.end();
    if(naps){dream.step(dt,lean);if(dream.over&&dream.hurt>.55)wake(me())}
  }
  let lean=0;
  // What happens in the dream one sees on the sleeper: he munches, he starts. The others are told every third bite.
  function cue(what,d){
    const h=me(),b=body(h);if(!b)return;const at={h,n:d.n,x:b.x,y:b.y,z:b.z};
    if(what==='ate'){bitten(h,d.n,1,d.food);if(d.n%3===0)tell(7,idx(h),d.n%dozen,1,d.food);if(d.n===2*dozen)emit('medal',{id:'hall-dream'})}
    else if(what==='rung'){bitten(h,d.n,0,0);tell(7,idx(h),d.n%dozen,0,0)}
    else if(what==='sky')emit('feast',at);else if(what==='over')emit('burst',Object.assign(at,{n:d.n,best:d.best,record:d.record}));else emit('pillow',at)
  }
  // Out of the dream with a start: a clock, or a bark.
  function wake(h){const q=sleepers[h],b=body(h);if(!q||q.phase===OUT)return;const was=q.phase;getUp(h);if(was===NAP){begin(h,'oi',true);emit('startled',{h,x:b.x,z:b.z,quiet:h===me()&&!dream.over})}}
  // Whoever barks or miaows by the bed wakes everybody in it, himself too.
  function woken(h,from){
    for(const g of heroes)if(napping(g)&&mine(g)&&(g===h||hypot(body(g).x-from.x,body(g).z-from.z)<3.2)){
      // My own dream bursts first, then the eyes open.
      if(g===me()&&dream.on){if(!dream.over){dream.burst();const b=body(g);emit('burst',{h:g,x:b.x,y:b.y,z:b.z,called:true})}}else wake(g)
    }
  }
  function bitten(h,n,hit,food){
    const q=sleepers[h],b=body(h);if(!q||!b)return;q.n=n;q.hit=hit;q.bite=0;q.food=food;if(!hit||!doing[h])begin(h,hit?'chomp':'snap');emit(hit?'bite':'miss',{h,n,x:b.x,y:b.y,z:b.z});
    // The one beside him pricks up an ear.
    if(!hit)for(const g of heroes)if(g!==h&&napping(g)&&abs(sleepers[g].slot-q.slot)===1)begin(g,'listen')
  }

  // ---- A paw in the ribs
  const ticklish=()=>{const b=w.lead();return b?heroes.find(h=>h!==me()&&napping(h)&&gap(body(h),b)<1.15):''};
  function tickled(h,res,by){
    const q=sleepers[h],b=body(h);if(!b)return;emit('tickled',{h,res,by,x:b.x,y:b.y,z:b.z});
    if(res===1){begin(h,'kick');begin(by,'laugh')}
    else if(res===2){begin(by,'slip');if(q&&q.phase===NAP&&mine(h)){getUp(h);begin(h,'oi',true);emit('startled',{h,x:b.x,z:b.z})}}
    else begin(h,'listen')
  }
  const tickling={down(){tick2.h=ticklish()||'';const z=tickles.zone(1);tick2.from=z.from;tick2.to=z.to;tick2.t=0},up(t){
    const h=tick2.h;tick2.h='';if(!h||!napping(h))return;const v=t/1.6,res=v<tick2.from?0:v<=tick2.to?1:2;tickles.done(res===1);tickled(h,res,me());tell(9,idx(h),res,idx(me()))}};

  // ---- Everybody who has no player comes and lies down too, and gets up with the others.
  function company(dt){
    const lead=heroes.find(h=>live(h)&&napping(h)),l=lead&&sleepers[lead];
    for(const h of heroes){
      const b=body(h);if(!b||h===me()||!w.alone(b)||w.other(b))continue;const q=sleepers[h];
      if(q){if(!lead&&q.phase===NAP){q.alone=(q.alone||0)+dt;if(q.alone>.5+idx(h)*.35)getUp(h)}else q.alone=0;continue}
      if(l&&l.t>1.4+idx(h)*.5&&!w.aide.busy(h)&&!taken(b)&&room4(h)!==undefined&&(!l.tired||!l.tired[h])){
        (l.tired||(l.tired={}))[h]=1;
        w.aide.start(function*(k){if(yield* k.bring(b,h==='girl'?{x:-.15,z:2.8}:{x:.20,z:2.86},2.2,.22,9))called[h]=1},h,{name:'hall-cuddle'})
      }
      if(called[h]&&!w.aide.busy(h)){delete called[h];if(lead)goToBed(h)}
    }
  }
  const called={};

  // ---- The umbrella
  const sayUmb=()=>{tell(3,idx(umb.h),umb.phase,umb.n,umb.H);umb.said=time};
  function shut(told=true){const b=body(umb.h),own=umb.own;if(b){b.tilt=b.bank=0;if(own&&!w.away(b)&&b.y>ground+.03){b.air=true;b.v=0;b.floor=nav.move(b,0,0)}}const h=umb.h;umb.phase=0;umb.h='';umb.own=false;umb.t=0;if(own&&told)tell(3,idx(h),0,0,0);emit('fold',{h})}
  function phase(p){umb.phase=p;umb.t=0;const b=body(umb.h);emit('umbrella',{h:umb.h,phase:p,n:umb.n,x:b?b.x:holder.x,y:b?b.y:0,z:b?b.z:holder.z})}
  function grabIt(h){umb.h=h;umb.own=true;umb.n=0;umb.y=0;umb.best=0;umb.side=1;const z=winds.zone(1);umb.from=z.from;umb.to=z.to;phase(HAND);sayUmb()}
  function launch(){const h=umb.h,b=body(h);umb.H=ceiling[h]*min(1,.46+.18*umb.n);umb.up=.42;umb.y0=b.y;phase(FLYING);sayUmb();if(umb.n===0)pop(h);if(umb.H>=ceiling[h]){emit('lamp',{h,x:b.x,z:b.z});emit('medal',{id:'hall-umbrella'})}}
  // It opens with a bang, and whoever stands before it sits down.
  function pop(h){const b=body(h);for(const g of heroes){const c=body(g);if(g!==h&&c&&mine(g)&&!w.other(c)&&!sleepers[g]&&gap(b,c)<1.5&&c.y<.3)begin(g,'slip',true);else if(g!==h&&sleepers[g]&&napping(g)&&mine(g))begin(g,'listen',true)}}
  const windUp={down(){if(umb.own&&umb.phase===HAND){phase(WIND);sayUmb()}},up(){
    if(!umb.own||umb.phase!==WIND)return;const v=umb.t/winding;if(v<.08){phase(HAND);sayUmb();return}
    const hit=v>=umb.from&&v<=umb.to;winds.done(hit);if(hit)launch();else{phase(v<umb.from?WEAK:FLIP);sayUmb()}}};
  const down=()=>umb.phase===FLYING&&umb.t>umb.up;
  function flap(){if(!umb.own||!down())return;const b=body(umb.h);if(b.y-umb.base<low){umb.n++;launch()}else{phase(WEAK);sayUmb()}}
  function umbrellas(dt,input){
    if(!umb.phase)return;umb.t+=dt;const h=umb.h,b=body(h);
    if(!umb.own){if(!b||time-umb.heard>5)shut(false);return}
    if(!b||w.away(b)||w.other(b)||taken(b)){shut();return}
    b.air=false;b.v=0;b.speed=b.pace=0;umb.base=b.floor=nav.move(b,0,0);
    if(umb.phase<FLYING){b.heading+=turn(b.heading,PI)*min(1,dt*9);b.y=umb.base;if(umb.phase===WIND&&umb.t>winding)windUp.up()}
    else if(umb.phase===FLYING){
      const a=input&&input.a||0,f=input&&input.f||0,top=umb.H;
      // The lens looks south, so his right hand is my left one.
      if(hypot(a,f)>.15){nav.move(b,-a*1.25*dt,f*1.25*dt);b.heading+=turn(b.heading,atan2(-a,f))*min(1,dt*3)}else b.heading+=turn(b.heading,PI)*min(1,dt*2);
      if(umb.t<umb.up)b.y=mix(umb.y0,umb.base+top,soft(umb.t/umb.up)*.98);else b.y-=(.55+.10*umb.n)*dt;
      b.bank=.16*sin(time*3.1);b.tilt=.08*sin(time*2.3);
      if(umb.t>umb.up&&b.y<=umb.base+.012){b.y=umb.base;b.bank=b.tilt=0;const n=umb.n;shut();begin(h,n>1?'proud':'laugh',true);return}
    }else if(umb.phase===WEAK){b.y=max(umb.base,b.y-4.2*dt);if(umb.t>weaks){shut();begin(h,'shake',true)}}
    else{b.y=umb.base+.16*abs(sin(umb.t*9))*(1-umb.t/flips);b.heading+=dt*13*(1-umb.t/flips);if(umb.t>flips){shut();begin(h,'wobble',true)}}
    if(umb.phase&&time-umb.said>1.2)sayUmb()
  }

  // ---- Hats, keys, switches
  function dressUp(h,n){hat[h]=n;const b=body(h);if(b)emit('hat',{h,n,x:b.x,y:b.y,z:b.z})}
  function nextHat(h){let n=hat[h]||0;for(let i=0;i<hats.length;i++){n=(n+1)%hats.length;if(!n||!heroes.some(g=>g!==h&&hat[g]===n&&w.here(g)))break}return n}
  function jingle(h){
    ring={t:0,n:ring.n+1,by:h};rings=rings.filter(t=>time-t<32);rings.push(time);emit('ring',{h,x:keys.x,y:keys.y,z:keys.z});const wise=rings.length>2;
    for(const g of heroes){
      const b=body(g);if(!b||g===h||g===me()||!w.alone(b)||w.other(b)||taken(b)||w.aide.busy(g)||!inside(b)&&gap(b,{x:0,z:2.6})>5)continue;
      w.aide.start(wise?function*(k){yield* k.wait(.25);const c=body(h);if(c)yield* k.look(b,c,.3);begin(g,'spy',true);yield* k.wait(1.6)}:function*(k){
        begin(g,'oi',true);yield* k.wait(.45);yield* k.bring(b,{x:door.x+(idx(g)-1.5)*.34,z:door.z-.1*(idx(g)%2)},2.5,.14,6);yield* k.look(b,{x:0,z:6},.3);begin(g,'listen',true);yield* k.wait(1.6);
        const c=body(h);if(c)yield* k.look(b,c,.3);begin(g,'shrug',true);yield* k.wait(1.2)},g,{name:'hall-door'})
    }
  }
  const rank=o=>(floor(o.ord/4)+1)*4+max(0,idx(me())),keeper=o=>{const h=heroes[o.ord%4];return live(h)?h:first()};
  const sayLights=()=>{lights.at=time;tell(2,lights.ord,lights.bits)};
  function lit(bits){
    const was=lights.bits;lights.bits=bits;lights.t=0;
    for(let i=0;i<switches.length;i++)if((was^bits)&1<<i){const off=!!(bits&1<<i);emit('light',{i,off,x:switches[i].x,y:switches[i].y,z:switches[i].z});if(off)for(const h of heroes)if(w.here(h)&&roomOf(body(h))===i&&!doing[h]&&!sleepers[h]&&umb.h!==h)begin(h,'oi')}
  }
  function click(i){
    lights.ord=rank(lights);lit(lights.bits^1<<i);sayLights();clicks=clicks.filter(t=>time-t<4.5);clicks.push(time);
    if(clicks.length>3){clicks=[];if(lights.bits&1<<i){lights.ord=rank(lights);lit(lights.bits^1<<i);sayLights()}disco(i);tell(10,i);emit('medal',{id:'hall-disco'})}
  }
  function disco(i){party.left=8;party.room=i;party.beat=0;emit('disco',{i,x:switches[i].x,z:switches[i].z})}
  function dance(dt){if(!(party.left>0))return;party.left=max(0,party.left-dt);if((party.beat-=dt)<=0){party.beat=1.62;for(const h of heroes)if(w.here(h)&&roomOf(body(h))===party.room&&!sleepers[h]&&umb.h!==h&&(h!==me()||body(h).pace<.3))begin(h,'cheer')}}

  // ---- What they do as long as it lasts
  function pose(h,f,d,b){
    const q=sleepers[h],girl=h==='girl',dog=h==='dog';
    if(q&&q.phase!==OUT){
      const c=q.c,s=sin(c*2.33),n=q.phase===NAP?1:0,wide=q.slot>1;
      if(q.phase===IN){if(!wide&&!girl){f.hx=.35;f.wag=1;f.squash=-.45*soft((q.t-2.45)/.2);f.shut=soft((q.t-2.5)/.3)}else if(girl)f.yawn=sin(PI*clamp(q.t,0,1));return true}
      if(girl){
        // On the floor beside the bed, the head on her arms, the arms on the edge.
        f.hip=1;f.hipy=.17;f.bend=.62+.03*s;f.feet=1;f.ux=-.16;f.vx=.16;f.uy=f.vy=.03;f.uz=.26;f.vz=.20;f.toe=-.2;hands(f,.12,.30,.40);f.flat=1;f.shut=1;f.hx=.42+.03*s;f.hz=.24;f.mouth=.12+.08*s
      }else if(dog){f.splat=1;f.shut=1;f.hx=.30;f.neck=-.35;f.squash=.08*s;f.mouth=.10+.10*max(0,s);f.wag=0;f.hz=.16;if(!wide&&c%9>6){f.splat=0;f.back=1;f.kick=.35;f.hx=0;f.neck=0;f.mouth=.3}}
      else if(!wide&&c%11>8){f.back=1;f.shut=1;f.kick=.25;f.mouth=.15}else{f.sit=1;f.shut=1;f.hx=.55+.04*s;f.squash=-.38+.07*s;f.hz=.22;f.neck=-.3;f.droop=.35;f.mouth=.06}
      return n>0
    }
    if(umb.h===h&&umb.phase){
      const p=umb.phase,s=sin(umb.t*22);
      if(p===WEAK){f.squash=-.3;f.hz=.25*sin(umb.t*9);f.wide=1;f.hx=.3;if(girl){hands(f,.2,.98,.2)}else f.sit=1;return true}
      const flying=p===FLYING,up=p===FLIP?.8:1;
      if(girl){f.right=1;f.rx=-.05;f.ry=1.36*up;f.rz=.10;f.grip=-1;if(flying){f.dangle=1;f.left=1;f.lx=.34;f.ly=1.10+.10*sin(time*4);f.lz=.1}else{f.left=1;f.lx=.06;f.ly=1.10;f.lz=.18}}
      else{f.rear=1;f.paw=1;f.px=0;f.py=dog?.70:.58;f.pz=.15;f.hx=-.25;f.wag=1}
      if(p===WIND){f.shut=.5;f.hz=.05*s;f.squash=-.25*min(1,umb.t);f.mouth=.1}else if(flying){f.whee=1;f.mouth=.7;f.wide=.6}else if(p===FLIP){f.mouth=.8;f.wide=1}
      return true
    }
    if(tick2.h&&h===me()){const s=sin(time*17);if(girl){f.lean=.55;f.right=1;f.rx=-.08+.07*s;f.ry=.42;f.rz=.38;f.laugh=.5}else{f.paw=1;f.px=.07*s;f.py=.22;f.pz=.34;f.bow=.35;f.wag=1;f.shut=.3}return true}
    const o=toss.held(h);if(o){if(girl){f.right=1;f.rx=-.12;f.ry=.92;f.rz=.24;f.fist=.6}else{f.mouth=.25;f.hx=-.12;f.wag=1;f.hz=.10*sin(time*8)*min(1,b.pace)}return true}
    return false
  }

  function tick(dt,push=0,input){
    time+=dt;ring.t+=dt;lights.t+=dt;const h=me(),b=body(h);room=w.room();
    sleeping(dt);umbrellas(dt,input);toss.tick(dt);dance(dt);company(dt);
    if(tick2.h){tick2.t+=dt;if(!napping(tick2.h))tick2.h='';else if((tick2.t%.28)<dt)emit('feather',{x:b.x,z:b.z,n:floor(tick2.t/.28)})}
    // In the dream the stick steers, up and down; firmly to the side, and he gets up.
    const q=sleepers[h],naps=q&&q.phase===NAP,a=input&&input.a||0,f=input&&input.f||0;lean=naps&&push>.2&&abs(f)>=abs(a)?f:0;
    pushed=(naps?abs(a)>.6&&abs(a)>abs(f):umb.own&&umb.phase===HAND&&push>.4)?pushed+dt:0;if(pushed>(naps?.7:.25)){pushed=0;if(q)getUp(h);else shut()}
    for(const g of heroes)if(!w.here(g)&&hat[g])delete hat[g];
    if((said-=dt)<=0){
      said=1.5;for(const g of heroes)if(sleepers[g]&&mine(g))sayBed(g);
      if(lights.ord&&keeper(lights)===h&&(lights.bits||time-lights.at<9)){const at=lights.at;sayLights();if(!lights.bits)lights.at=at;if(lights.bits&&lights.t>50){lights.ord=rank(lights);lit(0);sayLights()}}
    }
    // A bare head is told again too: a lost word would leave him the hat on the other screens for ever.
    if((hatSaid-=dt)<=0){hatSaid=6;for(const g of heroes)if(hat[g]!==undefined&&g===h)tell(4,idx(g),hat[g],0)}
    films.dress(dt)
  }
  let hatSaid=3;

  // ---- The yellow button
  const dreaming={id:'hall-fly',label:'Лети!',icon:'hall-fly',at:null,hold:{down(){dream.up=true},up(){dream.up=false}}},holding={id:'hall-open',label:'Держи!',icon:'hall-umbrella',at:null,hold:windUp},again={id:'hall-flap',label:'Хлоп!',icon:'hall-umbrella',at:null,hop:1,tap:flap};
  const toBed=function*(k){const b=w.lead(),h=me();yield* k.bring(b,h==='girl'?{x:-.02,z:2.8}:near,2.2,.24,8);if(gap(b,near)<1.1)into=true};let into=false;
  const toUmb=function*(k){const b=w.lead();if(!(yield* k.bring(b,holder,2.2,.12,8))&&gap(b,holder)>.6)return;yield* k.look(b,canopy,.2);if(umb.phase)return;begin(me(),'flick',true,1.0);yield* k.wait(.3);if(!umb.phase)wish=true};let wish=false;
  const poke=(at,y,then)=>function*(k){const b=w.lead(),h=me();yield* k.look(b,at,.14);begin(h,'flick',true,y);const y0=b.y;let did=false;yield* k.wait(.62,u=>{const t=u*.62;b.y=y0+hop(h,t,y);if(!did&&t>.24){did=true;then(h)}});b.y=b.floor=nav.move(b,0,0)};
  const play=(scene,name)=>w.play(scene,{soft:true,name});
  const wear=()=>poke(pile,.62,h=>{const n=nextHat(h);dressUp(h,n);tell(4,idx(h),n,1)}),bell=()=>poke(keys,1.28,h=>{jingle(h);tell(8,idx(h))}),flip=i=>poke(switches[i],switches[i].y,()=>click(i));
  function offers(b){
    const out=[];if(b.y>.35||w.other(b))return none;
    const held=toss.held(me());if(!held)for(let i=0;i<switches.length;i++){const s=switches[i],d=hypot(b.x-s.sx,b.z-s.sz);if(d<.62)out.push({id:'hall-light',label:lights.bits&1<<i?'Включи!':'Щёлк!',icon:'hall-light',at:{x:s.sx,z:s.sz},range:.62,far:true,bias:i?.45:.2,soft:true,scene:flip(i)})}
    if(!inside(b)&&!held)return out;
    for(const o of toss.offers(b,'Тапок!','hall-slipper'))out.push(o);if(held)return out;
    // At the head of a sleeper the button tickles, at his tail one lies down beside him.
    const t=ticklish();if(t)out.push({id:'hall-tickle',label:'Щекочи!',icon:'hall-tickle',at:{x:.38,z:3.22},range:1.0,bias:-.12,hold:tickling});
    if(room4(me())!==undefined)out.push({id:'hall-bed',label:asleep()?'К ним!':'Спать!',icon:'hall-bed',at:t?{x:.38,z:2.45}:near,range:.85,bias:0,soft:true,scene:toBed});
    if(!umb.phase)out.push({id:'hall-umbrella',label:'Зонтик!',icon:'hall-umbrella',at:holder,range:.72,bias:0,soft:true,scene:toUmb});
    out.push({id:'hall-hat',label:'Шляпа!',icon:'hall-hat',at:hatter,range:.6,bias:.02,soft:true,scene:wear()},{id:'hall-ring',label:'Дзынь!',icon:'hall-ring',at:ringer,range:.6,bias:.02,soft:true,scene:bell()});
    return out
  }
  const run=(p,scene,name)=>w.send(p,()=>{if(!w.busy())play(scene,name)});
  const shot={x:0,y:0,z:0,tx:0,ty:0,tz:0,fov:50,time:.7,follow:4},lens=(x,y,z,tx,ty,tz,fov)=>Object.assign(shot,{x,y,z,tx,ty,tz,fov});
  const g={bodyOf:body,sleepers,umb,hat,lights,party,dream,tickle:tick2,toss,doing,napping,goToBed,getUp,click,roomOf,now:{aspect:1.33},get ring(){return ring},get time(){return time}};
  return Object.assign(g,{offers,
    tick(dt,push,input){
      if(into){into=false;if(!taken(w.lead()))goToBed(me())}if(wish){wish=false;if(!umb.phase&&!taken(w.lead()))grabIt(me())}
      tick(dt,push,input)
    },
    has:b=>{const h=heroOf(b);return !!h&&(!!sleepers[h]||umb.h===h&&umb.phase>0)},
    busy:()=>!!sleepers[me()]||umb.own,steer:()=>!!sleepers[me()]||umb.own,
    prompt(){
      const h=me(),b=body(h);if(!b)return null;
      if(umb.own){if(umb.phase===HAND||umb.phase===WIND){holding.at=b;return holding}if(down()){again.at=b;again.hop=b.y-umb.base<low?2:0;return again}return null}
      if(napping(h)){dreaming.at=b;return dreaming}return null
    },
    gauge(){
      if(umb.own){if(umb.phase===WIND)return {value:min(1,umb.t/winding),from:umb.from,to:umb.to,warm:[max(0,umb.from-.08),umb.from],hot:[umb.to,1],icon:'hall-umbrella'};
        if(down()){const H=umb.H,v=clamp((H-(body(umb.h).y-umb.base))/H,0,1),a=1-min(.85,low/H);return {value:v,from:a,to:1,warm:[max(0,a-.1),a],icon:'hall-umbrella'}}return null}
      if(tick2.h&&w.hold.on)return {value:min(1,w.hold.t/1.6),from:tick2.from,to:tick2.to,hot:[tick2.to,1],icon:'hall-tickle'};
      return null
    },
    view(){
      const h=me(),b=body(h),wide=g.now.aspect>=1;if(!b)return null;
      if(sleepers[h])return dream.on||sleepers[h].phase===OUT?wide?lens(-.52,1.18,4.28,.86,.86,2.80,52):lens(-.34,1.42,4.6,.88,.86,2.82,68):wide?lens(-.36,1.16,4.22,.80,.54,2.86,50):lens(-.22,1.48,4.6,.88,.60,2.86,66);
      if(umb.own)return wide?lens(.22,1.30,max(.5,b.z-2.75),b.x*.7,.95+b.y*.35,b.z,58):lens(.22,1.35,max(.4,b.z-3.2),b.x*.8,1.0+b.y*.4,b.z,70);
      return null
    },
    things(){
      const list=[],b=w.lead(),i=switches.findIndex((s,i)=>roomOf(b)===i);
      if(i>=0){const s=switches[i];list.push({x:s.x,y:s.y,z:s.z,r:40,tap(){run({x:s.sx,z:s.sz},flip(i),'hall-light')}})}
      if(w.room()!=='hall')return list;
      list.push({x:bed.x,y:.2,z:bed.z,r:52,tap(){run(near,toBed,'hall-bed')}},{x:pile.x,y:.7,z:pile.z,r:42,tap(){run(hatter,wear(),'hall-hat')}},{x:keys.x,y:1.4,z:keys.z,r:40,tap(){run(ringer,bell(),'hall-ring')}});
      if(!umb.phase)list.push({x:canopy.x,y:.75,z:canopy.z,r:40,tap(){run(holder,toUmb,'hall-umbrella')}});
      if(!toss.held(me()))for(const o of toss.items)if(o.kind===0||o.kind===3){const q=toss.where(o,{}),s=slippers[o.i],at=o.kind?{x:o.x+.34,z:o.z}:{x:s.sx,z:s.sz};list.push({x:q.x,y:.06,z:q.z,r:38,tap(){w.send(nav.valid(at.x,at.z,.252)?at:q,()=>{if(gap(w.lead(),o)<.95)toss.take(me(),o)})}})}
      return list
    },
    tap(){if(napping(me())){dream.flap();return true}if(umb.own){if(down())flap();return true}return false},
    menu:()=>[{id:'hall-bed',title:'Сны Лили',icon:'hall-dream',at:near,off:room4(me())===undefined?'Там уже тесно! Подожди.':'',then(){if(!w.busy())play(toBed,'hall-bed')}},
      {id:'hall-umbrella',title:'Летающий зонтик',icon:'hall-umbrella',at:holder,off:umb.phase&&!umb.own?'Зонтик занят!':'',then(){if(!umb.phase&&!w.busy())play(toUmb,'hall-umbrella')}}],
    jump(){const h=me();if(napping(h)){getUp(h);return true}if(umb.own){if(umb.phase===HAND)shut();else flap();return true}return !!sleepers[h]},
    full:()=>!!toss.held(me())||umb.own,
    voice(){const b=body(me());if(b&&w.room()==='hall'){woken(me(),b);tell(11,idx(me()))}return false},
    fit(b,h){const q=sleepers[h];if(q&&q.phase===NAP&&w.away(b)){const s=seats[q.slot];b.x=s.x;b.z=s.z;b.y=q.slot<2&&h!=='girl'?s.y:ground;b.heading=s.a}},
    nameless:b=>!!sleepers[heroOf(b)],
    speed:()=>doing[me()]&&(doing[me()].kind==='slip'||doing[me()].kind==='bonk')?.25:1,
    release(){const h=me();into=wish=false;tick2.h='';if(sleepers[h])leave(h);if(umb.own)shut();const o=toss.held(h);if(o&&w.other(body(h)))return},
    gone(h){delete sleepers[h];if(umb.h===h&&!umb.own)shut(false);films.drop(h);toss.gone(h);delete hat[h];delete called[h]},
    greet(){for(const h of heroes)if(sleepers[h]&&mine(h))sayBed(h);if(hat[me()])tell(4,idx(me()),hat[me()],0);if(umb.own)sayUmb();if(lights.ord&&keeper(lights)===me())sayLights();toss.greet()},
    hear(from,op,a,b,c,d,e,f,goal){
      if(op===2){if(!(a>lights.ord)){if(a<lights.ord&&keeper(lights)===me()&&time-lights.at>.6)sayLights();return}lights.ord=a;if(b!==lights.bits)lit(b&7);return}
      if(op===5){films.hear(from,a,b,c);return}
      if(op===6){toss.hear(a,b,c,d,e,f,goal);return}
      if(op===10){if(switches[a])disco(a);return}
      const h=heroes[a],y=h&&body(h);if(!y)return;
      if(op===11){woken(h,y);return}
      if(op===9){if(heroes[c]&&b>=0&&b<3&&body(heroes[c]))tickled(h,b,heroes[c]);return}
      if(!w.away(y))return;
      if(op===1){
        const q=sleepers[h],p=phases[b];if(!p){delete sleepers[h];return}if(!seats[c])return;
        if(!q||q.phase!==p||q.slot!==c)lie(h,p,c,clamp(d||0,0,60));sleepers[h].heard=time;
        // Two have lain down in the same place at the same moment: the later one moves up.
        const mineIs=heroes.find(g=>g!==h&&sleepers[g]&&mine(g)&&sleepers[g].slot===c);if(mineIs&&idx(h)<idx(mineIs)){const i=room4(mineIs);if(i===undefined)leave(mineIs);else{sleepers[mineIs].slot=i;sayBed(mineIs)}}
      }else if(op===3){
        if(!b){if(umb.h===h&&!umb.own)shut(false);return}
        if(umb.own){if(idx(h)<idx(me()))shut();else return}
        umb.heard=time;umb.H=d;const news=umb.h!==h||umb.phase!==b||umb.n!==c;umb.h=h;umb.n=c;if(news){phase(b);umb.up=.42;if(b===FLYING&&c===0)pop(h)}
      }else if(op===4){if(hats[b]!==undefined&&(hat[h]||0)!==b)dressUp(h,b)}
      else if(op===7)bitten(h,clamp(b|0,0,dozen),c?1:0,clamp(d|0,0,3));
      else if(op===8)jingle(h)
    }
  })
}
