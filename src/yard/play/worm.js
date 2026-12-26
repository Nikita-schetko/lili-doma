import {court,floorY} from '../layout.js';
import {clamp,turn} from '../../navigation.js';
import {resetJump,prepareJump} from '../../leap.js';
import {plain} from '../antics.js';

// «Паровозик»: a round for everybody on the basketball court. Everybody runs on by himself all the time and
// only steers. Whatever he eats becomes a small friend who runs behind him, in his own colour. The button is
// a dash and costs friends, the arrow is a hop: over somebody else's tail, and the whole train hops after him.
// Head against a tail: bump, stars, the last ones of the tail are treats for everybody. Nobody is out.
//
// The head is the body of the hero, his owner moves it as everywhere in the yard, see crew.js. The tails are laid
// along the way each head has gone, by every screen for itself, see `trail`. How long a tail is, what has been
// eaten and who has bumped into whom says the owner of the head, always with the new length, so that a lost
// word is made good by the next one. Where treats lie nobody has to say: the dice of the round are the same on every screen.
// Are there fewer than four of us, one or two small neighbours run along (`guests`), led by the boss of the round.
// No polygons, no page and no sounds in here.
const {PI,sin,cos,abs,min,max,hypot,atan2,round,floor,ceil,exp,sign}=Math;
const heroes=['girl','dog','cat','red'],none=[],gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const names={girl:'Девочка',dog:'Лили',cat:'Винтер',red:'Рыжик'};
// Where they run: a step away from the fence, two from the hoops, so that the lens never has to stand behind them.
export const field={x0:court.x0+1.9,x1:court.x1-1.9,z0:court.z0+.6,z1:court.z1-.6};
const mid={x:(field.x0+field.x1)/2,z:(field.z0+field.z1)/2},wide=field.x1-field.x0,deep=field.z1-field.z0;
// The small friends wait here for somebody who wants to play: outside, next to the gate.
export const stop={x:7.85,z:-22.12,n:5,gap:.46};
export const READY=3.6,RUN=90,BEST=3.7,most=30,first=3,between=.34;
const pace=2.35,fast=3.85,STUN=1.5,BOOP=.55,near=.42;
// How far behind the middle of a body its first small friend runs: Lili is longer than a cat.
const behind=[.5,.74,.52,.52,.56,.56];
// ---- The words for the others, see hear(). New ones go to the end.
const EAT=1,BUMP=2,DROP=3,KISS=4,GUESTS=5,STATE=6,GOLD=7,TOOT=8,HOP=9,COUNT=10;
export const wormMedals=[
  {id:'wormLong',name:'Самый длинный хвост',hint:'Собери в «Паровозике» хвост длиннее всех, не меньше десяти!',icon:'worm-crown'},
  {id:'wormBig',name:'Двадцать хвостиков',hint:'Собери в «Паровозике» двадцать малышей сразу!',icon:'worm'},
  {id:'wormHop',name:'Летучий поезд',hint:'За одну игру трижды перепрыгни чужой хвост!',icon:'worm-hop'}];
// ---- What lies about: a place in the grid for each treat, so there is something everywhere. Each time it is
// eaten another one comes up near by after a while. `g` counts them, the dice do the rest.
const cols=5,rows=3,SLOTS=cols*rows,again=4.6;
export const kinds=['bone','fish','candy','berry'];
export function spot(dice,i,g,o){
  const k=i*977+g*31,cw=wide/cols,ch=deep/rows;
  o.x=field.x0+cw*(i%cols+.5+(dice(k+11)-.5)*.72);o.z=field.z0+ch*(floor(i/cols)+.5+(dice(k+12)-.5)*.72);o.kind=min(3,floor(dice(k+13)*4));return o
}
// ---- The way a head has gone, a point every `STEP` metres. Whoever runs in the tail stands on it.
const N=192,STEP=.08;
const makeTrack=()=>({x:new Float32Array(N),y:new Float32Array(N),z:new Float32Array(N),at:0,gone:0});
function lay(t,x,z,h){for(let i=0;i<N;i++){const k=(t.at+N-i)%N,d=i*STEP;t.x[k]=x-sin(h)*d;t.y[k]=0;t.z[k]=z-cos(h)*d}}
function trail(t,x,y,z,h){
  let i=t.at,d=hypot(x-t.x[i],z-t.z[i]);
  // Put down somewhere else: the tail stands behind him in a line.
  if(d>1.3){lay(t,x,z,h);return}
  while(d>=STEP){
    const n=(i+1)%N,k=STEP/d;t.x[n]=t.x[i]+(x-t.x[i])*k;t.z[n]=t.z[i]+(z-t.z[i])*k;t.y[n]=t.y[i]+(y-t.y[i])*k;t.gone+=STEP;
    i=t.at=n;d=hypot(x-t.x[i],z-t.z[i])
  }
}
// The place `d` metres behind the head at x, z.
function back(t,x,y,z,d,o){
  const i=t.at,l=hypot(x-t.x[i],z-t.z[i]);
  if(d<=l){const k=l?d/l:0;o.x=x+(t.x[i]-x)*k;o.z=z+(t.z[i]-z)*k;o.y=y+(t.y[i]-y)*k;return o}
  const q=min(N-2.01,(d-l)/STEP),a=floor(q),f=q-a,m=(i+N-a)%N,n=(m+N-1)%N;
  o.x=t.x[m]+(t.x[n]-t.x[m])*f;o.y=t.y[m]+(t.y[n]-t.y[m])*f;o.z=t.z[m]+(t.z[n]-t.z[m])*f;return o
}
// How many are gone after a bump: a third of them, and nobody is ever left alone.
export const scattered=n=>max(0,min(8,ceil(n*.3),n-1));

export function makeWorm({walk,season='summer',rounds,bodyOf,heroOf,emit=()=>{},tell=()=>{}}){
  const now={on:false,key:'',r:null,after:null,seed:0,gold:null,goldN:0,done:false},p={x:0,y:0,z:0};
  const guest=i=>({guest:true,x:mid.x,y:floorY,z:mid.z,heading:0,pace:0,speed:0});
  const worms=[0,1,2,3,4,5].map(i=>({i,hero:heroes[i]||'',on:false,body:i<4?null:guest(i),track:makeTrack(),len:0,px:new Float32Array(most),py:new Float32Array(most),pz:new Float32Array(most),ph:new Float32Array(most),
    stun:0,kind:'',safe:0,hurry:false,burn:0,rest:0,up:-1,over:-1,serial:0,news:0,note:0,fed:-9,waves:[],tease:0,seat:{x:0,z:0,h:0},brain:{},
    ate:0,lost:0,hops:0,dash:0,film:Object.assign({},plain),fx:{worm:1,white:0,snow:0,spray:0,dizzy:0}}));
  const slots=Array.from({length:SLOTS},(_,i)=>({i,g:0,x:0,z:0,kind:0,on:false,wait:0,t:0}));
  const crumbs=[],my={hurry:false,till:0,goal:null,tug:0};
  let time=0,said=0,ask=false,decided=0,dicey=1,awake=false;
  // Dice of its own: the ones of the yard stay as they are.
  const random=()=>{dicey=(Math.imul(dicey,48271)>>>0)%2147483647||1;return dicey/2147483647};
  const me=()=>walk.me?walk.me():walk.who,mineOf=w=>w.i>3?!!now.r&&now.r.boss():!!w.body&&now.r.mine(w.hero);
  const own=()=>worms[heroes.indexOf(me())],lead=()=>walk.lead();
  const playing=()=>now.on&&!!now.r&&now.r.in(me())&&own().on;
  const say=(what,w,more)=>emit(what,Object.assign({i:w.i,who:w.hero,x:w.body.x,y:w.body.y,z:w.body.z,own:w===own()&&playing()},more));

  // ---- Who runs where at the beginning: four lanes, each the other way round, and two at the ends.
  const lanes=[[mid.x-3.4,-26.35,PI/2],[mid.x+3.4,-28.05,-PI/2],[mid.x-3.4,-29.75,PI/2],[mid.x+3.4,-24.65,-PI/2],[mid.x-6.2,-28.05,PI/2],[mid.x+6.2,-26.35,-PI/2]];
  function sit(w,k){const l=lanes[k%6];w.seat.x=l[0];w.seat.z=l[1];w.seat.h=l[2]}
  function enter(w,k){
    Object.assign(w,{on:true,len:first,stun:0,kind:'',safe:1.2,hurry:false,burn:0,rest:0,up:-1,over:-1,serial:0,news:time,note:0,fed:-9,tease:0,ate:0,lost:0,hops:0,dash:0,bye:0,slow:w.i>3?.93:1});
    w.waves.length=0;w.brain={wait:0,goal:null,blind:3+random()*5,look:0,want:null,hurry:0};
    if(w.i<4)w.body=bodyOf(w.hero);
    sit(w,k);const b=w.body;if(!b)return;
    // Whoever takes over a friend in the middle of it goes on from where she runs.
    const mine=mineOf(w),runs=now.key==='run'&&b.x>=field.x0&&b.x<=field.x1&&b.z>=field.z0&&b.z<=field.z1;
    if(mine&&!runs)put(b,w.seat);
    const at=mine||runs?b:w.seat;lay(w.track,at.x,at.z,mine||runs?b.heading:w.seat.h);spread(w)
  }
  // On his own feet on this very spot, whatever he has been doing.
  function put(b,q){
    if(!b.guest){
      const t=b===walk.cat?walk.tom:null;if(t){t.on=false;t.arc=null;t.den=null}
      resetJump(b);b.goal=null;b.way=[];b.stuck=0;b.floor=floorY;b.air=false
    }
    b.x=q.x;b.z=q.z;b.y=floorY;b.heading=q.h;b.pace=b.speed=0
  }
  function leave(w,quiet){
    if(!w.on)return;w.on=false;bare(w);
    // Out in the middle of a hop: on his own feet at once, or he would walk about up there.
    if(w.i===0&&w.up>=0){w.up=-1;if(w.body&&!walk.away(w.body))w.body.y=w.body.floor=floorY}
    // The small ones stay behind as treats, on every screen in the same way.
    if(!quiet&&w.len&&w.body){const e=end(w);scatter(w,w.len,124,e.x,e.z);say('part',w)}
    w.len=0
  }
  function begin(r){
    sweep();Object.assign(now,{on:true,r,key:r.key,after:null,seed:r.seed,gold:null,goldN:0,done:false});dicey=1+r.seed*7+r.id;said=time;ask=false;decided=0;my.hurry=false;my.goal=null;
    for(const s of slots){s.g=0;s.on=true;s.wait=0;s.t=-.1*s.i;spot(r.dice,s.i,0,s)}
    let k=0;for(const h of r.order)enter(worms[heroes.indexOf(h)],k++);for(const h of r.late)enter(worms[heroes.indexOf(h)],k++);
    fill(r,k);emit('begin',{mine:r.in(me()),x:lead().x,z:lead().z})
  }
  // One or two small neighbours, as long as there are fewer than four of us.
  function fill(r,k=r.players().length){
    const n=max(0,4-r.players().length);
    for(let i=0;i<2;i++){const w=worms[4+i];if(i<n&&!w.on)enter(w,k+i);else if(i>=n&&w.on)leave(w)}
  }
  // Whoever comes in the middle begins where there is room.
  function join(r,h){
    if(!now.on)return;const w=worms[heroes.indexOf(h)];if(w.on)return;
    let best=0,far=-1;for(let k=0;k<6;k++){const l=lanes[k];let d=9;for(const o of worms)if(o.on){d=min(d,hypot(o.body.x-l[0],o.body.z-l[1]));for(let i=0;i<o.len;i+=2)d=min(d,hypot(o.px[i]-l[0],o.pz[i]-l[1])+.5)}if(d>far){far=d;best=k}}
    enter(w,best);w.safe=2.2;fill(r);say('join',w);if(r.boss())ask=true
  }
  function part(r,h){const w=worms[heroes.indexOf(h)];leave(w);if(now.on)fill(r)}
  // The last picture, a phase of its own: everybody runs to the longest tail, and that dances round its engine.
  function praise(r){
    now.gold=null;now.done=true;my.hurry=false;my.goal=null;for(const s of slots)s.on=false;crumbs.length=0;counted();
    for(const w of worms)if(w.on){w.stun=0;w.hurry=false;w.over=-1;if(w.i===0&&w.up>=0){w.up=-1;if(mineOf(w))w.body.y=floorY}}
    const list=worms.filter(w=>w.on&&w.i<4),top=list.sort((a,b)=>(kindOf(r,b)===1?1:0)-(kindOf(r,a)===1?1:0)||b.len-a.len||a.i-b.i)[0]||null,b=top&&top.body;
    // The lens stands on the side of the middle, there is always room.
    now.after={t:0,top,film:!!top,seen:r.in(me()),push:0,look:!b?0:hypot(mid.x-b.x,mid.z-b.z)>1.2?atan2(mid.x-b.x,mid.z-b.z):PI/2,bye:0};if(top)say('best',top,{n:top.len})
  }
  // Broken off: all gone at once.
  function finish(r){
    const a=now.after,full=r.key==='end'&&!!a;now.on=false;now.key='';now.r=null;now.gold=null;my.hurry=false;my.goal=null;
    for(const w of worms){bare(w);if(w.i===0&&w.body&&!walk.away(w.body))w.body.y=w.body.floor=floorY}
    for(const s of slots)s.on=false;crumbs.length=0;
    if(full){a.film=false;a.t=0;return}
    for(const w of worms)leave(w,true);now.after=null;emit('off',{})
  }
  function sweep(){for(const w of worms){bare(w);w.on=false;w.len=0;w.waves.length=0}crumbs.length=0;for(const s of slots)s.on=false;now.after=null;now.gold=null}

  // ---- Treats
  const end=w=>{const n=w.len-1;return n>=0?{x:w.px[n],z:w.pz[n]}:{x:w.body.x,z:w.body.z}};
  // They fly apart from the end of the tail and lie there for whoever comes, also for him.
  function scatter(w,n,serial,x,z){
    const dice=k=>{const r=now.r;return r?r.dice(5000+w.i*4001+serial*41+k):.5};
    for(let k=0;k<n;k++){
      const a=dice(k*3)*PI*2,l=n<2?.12:.45+1.35*dice(k*3+1),c={id:w.i*4000+serial*32+k,fx:x,fz:z,x:clamp(x+sin(a)*l,field.x0+.15,field.x1-.15),z:clamp(z+cos(a)*l,field.z0+.15,field.z1-.15),kind:floor(dice(k*3+2)*3.99),t:0,on:true};
      if(crumbs.length>47)crumbs.shift();crumbs.push(c)
    }
  }
  function grow(w,n){
    const old=w.len;w.len=clamp(n,0,most);if(w.len>old&&w.body)spread(w);w.news=time;w.ate++;w.note=time-w.fed<2.8?min(9,w.note+1):0;w.fed=time;
    // The news runs down the tail from one to the next, and at its end somebody new hops in.
    if(w.waves.length>3)w.waves.shift();w.waves.push(time);
    if(w===own()&&playing()&&old<20&&w.len>=20)emit('medal',{id:'wormBig'})
  }
  function gone(what,ref){
    if(what===0){const s=slots[floor(ref/1000)],g=ref%1000;if(!s||g<s.g)return null;s.g=g+1;s.on=false;s.wait=again;return s}
    if(what===1){const i=crumbs.findIndex(c=>c.id===ref);return i<0?null:crumbs.splice(i,1)[0]}
    const q=now.gold;if(q&&q.n===ref)now.gold=null;return q
  }
  function eat(w,what,ref){
    const q=gone(what,ref),n=what===2?4:1;grow(w,w.len+n);tell(EAT,w.i,what,ref,w.len);
    say(what===2?'gold':'yum',w,{note:w.note,kind:q?q.kind:0,tx:q?q.x:w.body.x,tz:q?q.z:w.body.z,n:w.len})
  }
  function mouth(w,b){
    if(b.y>.75)return;const x=b.x+sin(b.heading)*.16,z=b.z+cos(b.heading)*.16;
    for(const s of slots)if(s.on&&s.t>.2&&hypot(s.x-x,s.z-z)<.52){eat(w,0,s.i*1000+s.g);return}
    for(const c of crumbs)if(c.on&&c.t>.55&&hypot(c.x-x,c.z-z)<.48){eat(w,1,c.id);return}
    const q=now.gold;if(q&&q.t>.4&&hypot(q.x-x,q.z-z)<.62){if(q.who===w.i)eat(w,2,q.n);else if(time-(q.shy||-9)>1.2){q.shy=time;emit('shy',{x:q.x,z:q.z,who:heroes[q.who]})}}
  }

  // ---- Bump! `o`: whose tail it was.
  function bump(w,o){
    const n=scattered(w.len),e=end(w);w.serial=(w.serial+1)%120;const s=w.serial;w.len-=n;
    tell(BUMP,w.i,o.i,w.len,n,s,e.x,e.z);crash(w,o,n,s,e.x,e.z)
  }
  function crash(w,o,n,serial,x,z){
    w.stun=STUN;w.kind='bump';w.safe=STUN+1.7;w.hurry=false;w.lost+=n;w.news=time;w.over=-1;o.tease=1;scatter(w,n,serial,x,z);
    say('bump',w,{n,tail:o.hero});if(w===own()){my.goal=null;my.hurry=false}
  }
  // Nose to nose: a kiss, and each goes his way.
  function kiss(w,o){
    w.stun=BOOP;w.kind='kiss';w.safe=1.7;w.flee=atan2(w.body.x-o.body.x,w.body.z-o.body.z)+(w.i<o.i?.5:-.5);tell(KISS,w.i,o.i);say('kiss',w,{tail:o.hero})
  }
  function touch(w,b){
    const x=b.x+sin(b.heading)*.12,z=b.z+cos(b.heading)*.12,y=b.y-floorY;
    if(y>.24){for(const o of worms)if(o!==w&&o.on&&w.over<0)for(let i=0;i<o.len;i++)if(hypot(o.px[i]-b.x,o.pz[i]-b.z)<.26&&o.py[i]<.2){w.over=o.i;break}return}
    if(w.safe>0)return;
    for(const o of worms)if(o!==w&&o.on){
      if(o.body&&o.stun<=0&&hypot(o.body.x-b.x,o.body.z-b.z)<.46&&abs(o.body.y-b.y)<.3&&abs(turn(b.heading,atan2(o.body.x-b.x,o.body.z-b.z)))<1.25){kiss(w,o);return}
      for(let i=0;i<o.len;i++){const d=hypot(o.px[i]-x,o.pz[i]-z);if(d<.29&&abs(o.py[i]-y)<.22){bump(w,o);return}}
    }
  }
  // ---- A hop: Lili and the cats jump as they always do, for the girl it is done here.
  function hop(w){
    const b=w.body;if(!now.on||now.key!=='run'||!w.on||w.stun>0||w.rest>0||b.guest||b.air||b.y>.1)return false;
    if(w.i>0){if(!prepareJump(b,w.i>1))return false}else{w.up=0;b.cheer=1}
    w.rest=1.35;w.over=-1;say('hop',w);tell(HOP,w.i);return true
  }
  const T=.66,H=.52;
  function flight(w,b,dt){
    if(w.i===0&&w.up>=0){w.up+=dt;const u=w.up/T;b.y=floorY+(u<1?4*H*u*(1-u):0);if(u>=1){w.up=-1;b.y=floorY;b.impact=.2}}
    if(w.over>=0&&b.y<.12&&!b.air){const o=worms[w.over];w.over=-1;w.hops++;say('over',w,{n:w.hops,tail:o.hero});if(w===own()&&playing()&&w.hops===3&&w.len>2)emit('medal',{id:'wormHop'})}
  }

  // ---- Running. Near the fence the way bends along it by itself, in a corner to the open side: nobody ever stands.
  function along(x,z,a,h){
    let dx=sin(a),dz=cos(a);const ex=x<field.x0+near&&dx<0?1:x>field.x1-near&&dx>0?-1:0,ez=z<field.z0+near&&dz<0?1:z>field.z1-near&&dz>0?-1:0;
    if(!ex&&!ez)return a;
    if(ex)dx=0;if(ez)dz=0;
    if(abs(dx)+abs(dz)<.3){
      if(ex&&ez)return abs(turn(h,atan2(ex,0)))<abs(turn(h,atan2(0,ez)))?atan2(ex,0):atan2(0,ez);
      if(ex)dz=abs(cos(h))>.12?sign(cos(h)):sign(mid.z-z)||1;else dx=abs(sin(h))>.12?sign(sin(h)):sign(mid.x-x)||1
    }
    return atan2(dx,dz)
  }
  function go(w,b,want,dt){
    const v=(w.hurry?fast:pace)*(w.slow||1),a=along(b.x,b.z,want===null?b.heading:want,b.heading),rate=(w.hurry?6.6:5.6)*dt;
    b.heading+=clamp(turn(b.heading,a),-rate,rate);b.pace+=(v-b.pace)*(1-exp(-dt*7));b.speed=clamp(b.pace/2.42,0,1);
    b.x=clamp(b.x+sin(b.heading)*b.pace*dt,field.x0,field.x1);b.z=clamp(b.z+cos(b.heading)*b.pace*dt,field.z0,field.z1);b.goal=null;b.stuck=0
  }
  function stand(b,dt){b.pace*=exp(-dt*12);if(b.pace<.03)b.pace=0;b.speed=clamp(b.pace/2.42,0,1)}

  // ---- Friends led by the game. They look for something good, look out for tails, and now and then they
  // do not look at all. Whoever has more than the children strolls. Nobody says so.
  const rays=[0,.45,-.45,.9,-.9,1.4,-1.4,2.1,-2.1];
  function blocked(w,b,a){
    let bad=0;const s=sin(a),c=cos(a);
    for(const d of [.5,.85,1.25]){const x=b.x+s*d,z=b.z+c*d;
      for(const o of worms)if(o!==w&&o.on){for(let i=0;i<o.len;i++)if(abs(o.px[i]-x)<.42&&abs(o.pz[i]-z)<.42){bad=max(bad,2-d);break}if(o.body&&hypot(o.body.x-x,o.body.z-z)<.5)bad=max(bad,1.6-d)}}
    return bad
  }
  function wishes(w,b){
    let best=null,cost=1e9;const lazy=ahead(w);
    // A stroll: anywhere, and only what lies on the way.
    if(lazy&&random()<(w.i>3?.8:.5)&&!(now.gold&&now.gold.who===w.i))return {x:field.x0+wide*random(),z:field.z0+deep*random()};
    const look=(q,plus)=>{const d=hypot(q.x-b.x,q.z-b.z);if(d<.3)return;const off=abs(turn(b.heading,atan2(q.x-b.x,q.z-b.z))),k=d+1.1*off+(d<1.1&&off>1?2.5:0)+plus+(lazy?2.4*random():.7*random());if(k<cost){cost=k;best=q}};
    for(const s of slots)if(s.on)look(s,0);for(const c of crumbs)if(c.on)look(c,-.5);
    if(now.gold&&now.gold.who===w.i)look(now.gold,-7);
    return best
  }
  const ahead=w=>{const r=now.r;let n=0;for(const h of r.players())if(r.live(h))n=max(n,worms[heroes.indexOf(h)].len);return w.len>(w.i>3?max(3,n-2):n)};
  function think(w,b,dt){
    const q=w.brain;q.wait-=dt;q.look-=dt;q.blind-=dt;q.hurry-=dt;
    if(q.wait<=0){q.wait=.35+.3*random();q.goal=wishes(w,b);w.slow=ahead(w)?.86:1;if(w.i<4&&q.hurry<-7&&w.len>7&&random()<.12)q.hurry=.9+random()*.7}
    if(q.blind<-1.5)q.blind=(ahead(w)?5:9)+random()*7;
    if(q.look<=0){
      q.look=.09;let a=q.goal?atan2(q.goal.x-b.x,q.goal.z-b.z):b.heading;
      if(q.blind>0&&w.safe<=0){
        let best=a,cost=1e9;
        for(const k of rays){const h=k?b.heading+k:a,bad=blocked(w,b,along(b.x,b.z,h,b.heading)),c=bad*4+abs(turn(h,a))*.55;if(c<cost){cost=c;best=h}if(!bad&&!k)break}
        if(cost>3.2&&w.i<4&&w.rest<=0&&random()<.3)hop(w);
        a=best
      }
      q.want=a
    }
    w.hurry=q.hurry>0&&w.len>4;go(w,b,q.want,dt)
  }
  // The guests are on every screen the same clockwork: a place, a heading and where he wants to go. The boss
  // says so once in a while, and each time with everything.
  const code=(x,z)=>round((x-field.x0)/.02)*400+round((z-field.z0)/.02),placeOf=(n,o)=>{o.x=field.x0+floor(n/400)*.02;o.z=field.z0+n%400*.02;return o};
  function decide(dt){
    decided-=dt;const list=[worms[4],worms[5]];if(!list.some(w=>w.on))return;
    const alarm=decided<.85&&list.some(w=>w.on&&w.stun<=0&&w.safe<=0&&w.brain.blind%4>0&&blocked(w,w.body,along(w.body.x,w.body.z,w.body.heading,w.body.heading))>.9);
    if(decided>0&&!alarm)return;decided=1.25;
    for(const w of list)if(w.on){
      const b=w.body,g=wishes(w,b);let a=g?atan2(g.x-b.x,g.z-b.z):b.heading;
      w.brain.blind=(floor(w.brain.blind)+1)%64;
      if(w.brain.blind%4>0||w.len<5)for(const k of rays)if(!blocked(w,b,along(b.x,b.z,a+k,b.heading))){a+=k;if(k||!g){w.goal={x:clamp(b.x+sin(a)*3,field.x0,field.x1),z:clamp(b.z+cos(a)*3,field.z0,field.z1)}}else w.goal={x:g.x,z:g.z};break}
      if(!w.goal)w.goal={x:mid.x,z:mid.z}
    }
    sayGuests()
  }
  function sayGuests(){
    const row=w=>{const b=w.body;return w.on?[code(b.x,b.z),code(w.goal?w.goal.x:mid.x,w.goal?w.goal.z:mid.z),round((b.heading%(2*PI)+2*PI)%(2*PI)/(2*PI)*100)%100*100+w.len]:[-1,0,0]};
    tell(GUESTS,...row(worms[4]),...row(worms[5]))
  }
  function drive(w,b,dt){
    const g=w.goal;let a=null;if(g){const d=hypot(g.x-b.x,g.z-b.z);if(d<.35)w.goal=null;else a=atan2(g.x-b.x,g.z-b.z)}
    go(w,b,a,dt);
    if(w.fix){const k=min(1,dt*4);b.x+=w.fix.x*k;b.z+=w.fix.z*k;w.fix.x*=1-k;w.fix.z*=1-k;if(abs(w.fix.x)+abs(w.fix.z)<.01)w.fix=null}
  }

  // ---- Every small step
  function spread(w){
    const b=w.body,y=max(0,b.y-floorY);let d=behind[w.i];
    for(let i=0;i<w.len;i++,d+=between){back(w.track,b.x,y,b.z,d,p);w.px[i]=p.x;w.py[i]=p.y;w.pz[i]=p.z;const q=i?null:b,ax=q?q.x:w.px[i-1],az=q?q.z:w.pz[i-1];if(hypot(ax-p.x,az-p.z)>.02)w.ph[i]=atan2(ax-p.x,az-p.z)}
  }
  // Whoever has bumped sits down and looks at his own child: there is something to laugh about.
  function tick(dt,push=0,input=null){
    if(!(dt>0))return;time+=dt;awake=gap(lead(),stop)<18;
    for(const w of worms){w.safe=max(0,w.safe-dt);w.rest=max(0,w.rest-dt);w.tease=max(0,w.tease-dt*.9);while(w.waves.length&&time-w.waves[0]>3)w.waves.shift()}
    const r=now.r;if(!now.on){if(now.after)ending(dt);return}
    // Somebody has forgotten to say that it is over: nothing of it stays.
    if(rounds.now()!==r){finish({key:'off'});return}
    now.key=r.key;if(now.after){dance(dt,push);return}

    if(r.key==='run'){
      for(const s of slots){s.t+=dt;if(!s.on&&(s.wait-=dt)<=0){spot(r.dice,s.i,s.g,s);s.on=true;s.t=0}}
      for(let i=crumbs.length;i--;){const c=crumbs[i];c.t+=dt;if(c.t>13)crumbs.splice(i,1)}
      if(now.gold&&((now.gold.t+=dt)>15||!worms[now.gold.who].on))now.gold=null
    }else for(const s of slots)s.t+=dt;
    const still=r.key!=='run'||now.done;
    // First every head, then every tail, then who has touched whom.
    for(const w of worms){
      if(!w.on)continue;if(w.i<4)w.body=bodyOf(w.hero);const b=w.body,mine=mineOf(w);if(!b){w.on=false;continue}
      if(w.stun>0){w.stun=max(0,w.stun-dt);if(mine||b.guest)stand(b,dt);if(mine&&w.stun>0&&(w.kind==='kiss'||w===own()&&r.in(me()))){const to=w.kind==='kiss'?w.flee:-lens.yaw;b.heading+=clamp(turn(b.heading,to),-7*dt,7*dt)}}
      else if(r.key!=='run'){if(mine){stand(b,dt);if(!b.guest&&gap(b,w.seat)>.8)put(b,w.seat)}}
      else if(now.done){if(mine||b.guest)stand(b,dt)}
      else if(b.guest)drive(w,b,dt);
      else if(mine){if(w===own()&&r.in(me()))steer(w,b,dt,push,input);else think(w,b,dt)}
      if(mine&&!b.guest)flight(w,b,dt);
      trail(w.track,b.x,max(0,b.y-floorY),b.z,b.heading);spread(w)
    }
    if(!still)for(const w of worms)if(w.on&&mineOf(w)&&w.stun<=0){mouth(w,w.body);touch(w,w.body);if(w.hurry)burn(w,dt)}
    for(const w of worms)if(w.on&&!w.body.guest)wear(w,dt);
    if(r.boss()&&r.key==='run'&&!now.done){
      if(!worms[4].goal)decided=min(decided,.2);decide(dt);golden(r);
      if(ask||time-said>4.8){ask=false;said=time;state()}
    }
    // Half a second before the end nothing counts any more: then all screens agree on who has what.
    if(r.key==='run'&&r.left<.5&&!now.done){now.done=true;counted();if(r.boss())r.share(judge(r))}
  }
  // The last word about a tail is that of its owner. Said twice, for one may be lost.
  function counted(){for(const w of worms)if(w.on&&w.i<4&&mineOf(w))tell(COUNT,w.i,w.len)}
  function steer(w,b,dt,push,input){
    let want=null;
    if(push>.15&&input){want=atan2(input.x,input.z);my.goal=null}
    else if(my.goal){if(gap(b,my.goal)<.45)my.goal=null;else want=atan2(my.goal.x-b.x,my.goal.z-b.z)}
    w.hurry=(my.hurry||time<my.till)&&w.len>2;go(w,b,want,dt)
  }
  // A dash costs a friend every half a second. He stays behind as something good for others.
  function burn(w,dt){
    w.dash+=dt;if((w.burn+=dt)<.55)return;w.burn=0;const e=end(w);w.serial=(w.serial+1)%120;w.len--;w.news=time;
    tell(DROP,w.i,w.len,w.serial,e.x,e.z);scatter(w,1,w.serial,e.x,e.z);say('drop',w,{tx:e.x,tz:e.z})
  }
  // The golden one is for whoever has the shortest tail, the child first. It comes up before his nose.
  function golden(r){
    const n=floor((r.t+4)/22);if(n<=now.goldN||n>3)return;now.goldN=n;
    const list=r.players().map(h=>worms[heroes.indexOf(h)]).filter(w=>w.on).sort((a,b)=>a.len-b.len||(r.live(b.hero)?1:0)-(r.live(a.hero)?1:0)),w=list[0];if(!w||list.length>1&&w.len===list[list.length-1].len)return;
    const b=w.body,x=clamp(b.x+sin(b.heading)*3.2,field.x0+.6,field.x1-.6),z=clamp(b.z+cos(b.heading)*3.2,field.z0+.6,field.z1-.6);tell(GOLD,n,w.i,x,z);gild(n,w.i,x,z)
  }
  function gild(n,who,x,z){now.goldN=max(now.goldN,n);now.gold={n,who,x,z,t:0,kind:4};emit('gild',{x,z,who:heroes[who],own:heroes[who]===me()&&playing()})}
  // Everything at once, for whoever comes in or has missed a word.
  function state(){
    const v=[0,0,0,0];slots.forEach((s,i)=>{v[i>>2]+=(s.g%16)*Math.pow(16,i%4)});
    const l=[0,0];worms.forEach((w,i)=>{l[i/3|0]+=(w.on?w.len:0)*Math.pow(40,i%3)});tell(STATE,...v,...l)
  }

  // ---- A kind word for each of them. The boss judges, so that it is the same on every screen.
  const words=[null,['Самый длинный хвост','worm-crown'],['Самый прыгучий','worm-hop'],['Главный сластёна','worm-candy'],['Самый щедрый','worm-gift'],['Самый быстрый','worm-run'],['Весёлый паровозик','worm']];
  function judge(r){
    const list=r.players().map(h=>worms[heroes.indexOf(h)]).filter(w=>w.on),out=new Map(),top=list.reduce((n,w)=>max(n,w.len),0);
    for(const w of list)if(w.len===top)out.set(w,1);
    for(const [n,f] of [[2,w=>w.hops],[4,w=>w.lost],[5,w=>floor(w.dash)],[3,w=>w.ate]]){const w=list.filter(w=>!out.has(w)&&f(w)>0).sort((a,b)=>f(b)-f(a))[0];if(w)out.set(w,n)}
    return heroes.reduce((n,h,i)=>n+(out.get(worms[i])||(list.indexOf(worms[i])>=0?6:0))*Math.pow(7,i),0)
  }
  const kindOf=(r,w)=>floor((r.extra||judge(r))/Math.pow(7,w.i))%7;
  function awards(r){return r.players().map(h=>{const w=worms[heroes.indexOf(h)],k=kindOf(r,w)||6;return {hero:h,title:words[k][0],icon:words[k][1],medal:k===1&&w.len>=10?'wormLong':undefined}})}
  function label(){
    if(now.after)return now.after.top?names[now.after.top.hero]+': хвост '+now.after.top.len+'!':'';
    if(!playing())return 'У кого самый длинный хвост?';const w=own();let best=null;for(const o of worms)if(o.on&&o!==w&&(!best||o.len>best.len))best=o;
    return now.key==='ready'?'Беги за угощением!':!best||w.len>best.len?'Хвост\u00a0'+w.len+', впереди!':'Хвост\u00a0'+w.len+', '+(best.hero?names[best.hero]:season==='winter'?'снеговик':'утка')+'\u00a0'+best.len
  }

  // ---- What one sees of it in a face. The same on every screen, whoever moves the body.
  const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
  function wear(w,dt){
    const b=w.body,f=w.film,s=w.stun>0;let k=now.key==='run'||now.key==='ready'?1:0;
    for(const n in f)f[n]=0;
    if(s&&w.kind==='bump'){
      const t=STUN-w.stun,in_=smooth(t/.13),out=smooth(w.stun/.28),d=in_*out;
      if(w.i===0){f.kneel=d;f.laugh=.75*smooth((t-.55)/.2)*out;f.right=smooth((t-.05)/.2)*out*(1-smooth((t-.8)/.2));f.rx=-.10;f.ry=1.0;f.rz=.12;f.flat=1}
      else{f.sit=d;f.tongue=smooth((t-.5)/.2)*out;f.mouth=.5*f.tongue;f.wag=f.tongue}
      f.wide=smooth(t/.08)*(1-smooth((t-.35)/.2));f.shut=.8*smooth((t-.3)/.15)*(1-smooth((t-.7)/.15));f.hy=.42*sin(t*9)*d;f.hz=.22*cos(t*9)*d;f.squash=.6*smooth(t/.05)*(1-smooth((t-.05)/.2));f.droop=d;
      // The lens hangs high over the court: she lifts her face up to it.
      f.hx=-(w.i===0?.42:.30)*d
    }else if(s){f.shut=.9;f.squash=.35*sin(PI*w.stun/BOOP);f.neck=.6*sin(PI*w.stun/BOOP);f.wag=1;f.laugh=.6}
    else if(now.key==='ready'){f.wag=.8;f.squash=.22*max(0,sin(time*5.2+w.i));f.hy=.4*sin(time*1.6+w.i*1.9);if(w.i===0)f.laugh=.4;else{f.mouth=.35;f.tongue=.5}}
    else{
      const joy=max(0,1-(time-w.fed)/.7),run=smooth((b.pace-2.7)/.8);f.wind=run;f.whee=run;f.laugh=w.i===0?max(.7*run,joy*.8):0;f.mouth=w.i?max(.75*joy*abs(cos((time-w.fed)*13)),.5*run,w.i===1?.25:0):0;f.tongue=w.i===1?.6:.5*run;f.shut=.55*joy;f.wag=w.i===1?.6:0;k=max(.35,joy,run);
      // Safe for a moment: he looks back at them, did you see that?
      f.hz=.12*sin(time*7)*joy
    }
    f.k=(w.k||0)+(k-(w.k||0))*(1-exp(-dt*12));w.k=f.k;
    if(!b.fun||b.fun===f||b.fun.worm)b.fun=f;f.worm=1;
    const x=w.fx;x.dizzy=s&&w.kind==='bump'?min(1,w.stun/.3):0;if(!b.fx||b.fx.worm)b.fx=x
  }
  function bare(w){const b=w.i<4?w.body||bodyOf(w.hero):null;w.k=0;if(!b)return;if(b.fun===w.film)b.fun=null;if(b.fx===w.fx)b.fx=null}

  // ---- «Самый длинный хвост»: he stands there and the small ones dance round him in one ring or two, the others
  // come running and are glad. Whoever pushes the stick may go.
  // Beside him and a little behind: nearer to the lens they would be cut off by the edge of the picture.
  const seats2=[2.3,-2.3,2.85,-2.85];
  function dance(dt,push){
    const a=now.after,k=smooth(a.t/.8),top=a.top;a.t+=dt;a.push=push>.35?a.push+dt:0;if(a.push>.45&&a.t>1)a.seen=false;let n=0;
    for(const w of worms){
      if(!w.on)continue;if(w.i<4)w.body=bodyOf(w.hero);const b=w.body;if(!b){w.on=false;continue}
      if(b.guest)stand(b,dt);
      else if(mineOf(w)&&(w!==own()||a.seen)){
        if(w===top){stand(b,dt);b.heading+=turn(b.heading,a.look)*(1-exp(-dt*8))}
        else{
          const c=top.body,q=seats2[n%4],R=1.9,to={x:clamp(c.x+sin(a.look+q)*R,court.x0+.4,court.x1-.4),z:clamp(c.z+cos(a.look+q)*R,court.z0+.4,court.z1-.4)};
          if(walk.kit.go(b,to,3.6,dt,.25)){walk.kit.rest(b,dt);walk.kit.face(b,c,dt,8)}
        }
      }
      if(w!==top&&!b.guest)n++;
      trail(w.track,b.x,max(0,b.y-floorY),b.z,b.heading);spread(w);
      if(w===top)ring(w,b,k,a.t);
      if(!b.guest)glad(w,b,b.pace<.6&&(w!==own()||a.seen)?1:0,a.t,w===top,dt)
    }
  }
  // Round and round, twelve in the first ring. Near the fence the ring is pressed flat.
  function ring(w,b,k,t){
    const inner=min(w.len,12);
    for(let i=0;i<w.len;i++){
      const out=i>=inner,m=out?w.len-inner:inner,R=out?1.42:max(.72,.30*m/PI/2*2.2),u=(out?i-inner:i)/m*2*PI+(out?-1:1)*(t*1.5+.6),x=clamp(b.x+sin(u)*min(R,1.0+(out?.5:0)),court.x0+.22,court.x1-.22),z=clamp(b.z+cos(u)*min(R,1.0+(out?.5:0)),court.z0+.22,court.z1-.22),h=u+(out?-1:1)*PI/2;
      w.px[i]+=(x-w.px[i])*k;w.pz[i]+=(z-w.pz[i])*k;w.py[i]*=1-k;w.ph[i]+=turn(w.ph[i],h)*k
    }
  }
  function glad(w,b,on,t,top,dt){
    const f=w.film;for(const n in f)f[n]=0;f.worm=1;f.k=w.k=(w.k||0)+(on-(w.k||0))*(1-exp(-dt*9));f.squash=.3*max(0,sin(t*8.5+w.i));f.wag=1;f.mouth=w.i?.55:0;f.laugh=.9;f.tongue=.5;
    if(w.i===0){f.right=f.left=1;f.rx=-.22;f.lx=.22;f.ry=f.ly=(top?1.22:1.02)+.05*sin(t*12);f.rz=f.lz=.12;f.flat=1}else if(top){f.rear=.8*smooth((t-.2)/.4)*smooth((3.3-t)/.3);f.hx=-.2}
    if(!b.fun||b.fun===f)b.fun=f;if(b.fx===w.fx)b.fx=null
  }
  // Afterwards they run along for a while, and one after the other says good-bye.
  const stay=4.5;
  function ending(dt){
    const a=now.after;a.t+=dt;let any=false;
    for(const w of worms){
      if(!w.on)continue;if(w.i<4)w.body=bodyOf(w.hero);const b=w.body;if(!b){w.on=false;continue}
      if(b.guest)stand(b,dt);
      const home=w.i>1&&w.i<4&&!(b===walk.cat?walk.tom&&walk.tom.out:walk.mate&&walk.mate.out);
      // From the ring back into a line behind him: nobody jumps.
      const line=smooth(a.t/.9);if(line<1){p2.set(w.px);q2.set(w.pz)}
      trail(w.track,b.x,max(0,b.y-floorY),b.z,b.heading);
      if(a.t>stay||home){w.bye-=dt;if(w.bye<=0){w.bye=max(.05,min(.13,2.4/w.len));const e=end(w);w.len--;emit('bye',{i:w.i,x:e.x,z:e.z});if(w.len<=0){w.on=false;w.len=0;bare(w);continue}}}
      spread(w);if(line<1)for(let i=0;i<w.len;i++){w.px[i]=p2[i]+(w.px[i]-p2[i])*line;w.pz[i]=q2[i]+(w.pz[i]-q2[i])*line}
      any=true
    }
    if(!any){for(const w of worms)bare(w);now.after=null}
  }
  const p2=new Float32Array(most),q2=new Float32Array(most);

  // ---- What the others say. Only of whom I do not lead myself.
  function hear(from,kind,...v){
    const r=now.r;if(!now.on||!r)return;
    const w=kind===GUESTS||kind===STATE||kind===GOLD?null:worms[v[0]];
    if(w&&(!w.on||!w.body||mineOf(w)))return;
    if(kind===EAT){
      const [,what,ref,len]=v,q=gone(what,ref);if(len===w.len&&!q)return;grow(w,len);say(what===2?'gold':'yum',w,{note:w.note,kind:q?q.kind:0,tx:q?q.x:w.body.x,tz:q?q.z:w.body.z,n:w.len})
    }else if(kind===BUMP){const [,o,len,n,serial,x,z]=v;if(serial===w.serial&&time-w.news<1||!worms[o])return;w.serial=serial;w.len=clamp(len,0,most);crash(w,worms[o],clamp(n,0,8),serial,x,z)}
    else if(kind===DROP){const [,len,serial,x,z]=v;if(serial===w.serial)return;w.serial=serial;w.len=clamp(len,0,most);w.news=time;w.dash+=.55;scatter(w,1,serial,x,z);say('drop',w,{tx:x,tz:z})}
    else if(kind===KISS){w.stun=BOOP;w.kind='kiss';w.safe=1.7;w.flee=w.body.heading;if(worms[v[1]])say('kiss',w,{tail:worms[v[1]].hero})}
    else if(kind===TOOT)cheer(w);
    else if(kind===HOP){w.over=-1;say('hop',w)}
    else if(kind===COUNT){w.len=clamp(v[1],0,most);w.news=time;if(w.body)spread(w)}
    else if(kind===GOLD){if(v[0]>now.goldN&&worms[v[1]])gild(v[0],v[1],v[2],v[3])}
    else if(kind===GUESTS){
      if(r.boss())return;
      for(let i=0;i<2;i++){
        const g=worms[4+i],[at,to,hl]=v.slice(i*3,i*3+3);if(!(at>=0)||!g.on)continue;
        const b=g.body,q=placeOf(at,{}),h=floor(hl/100)/100*2*PI;g.goal=placeOf(to,{});if(time-g.news>1.5)g.len=clamp(hl%100,0,most);
        // What he has run since the word was sent.
        q.x+=sin(h)*b.pace*.12;q.z+=cos(h)*b.pace*.12;
        if(hypot(q.x-b.x,q.z-b.z)>1.6){b.x=q.x;b.z=q.z;b.heading=h;g.fix=null}else g.fix={x:q.x-b.x,z:q.z-b.z}
      }
    }else if(kind===STATE){
      if(r.boss())return;
      slots.forEach((s,i)=>{const g=floor(v[i>>2]/Math.pow(16,i%4))%16,d=(g-s.g%16+16)%16;if(d>0&&d<8){s.g+=d;s.on=false;s.wait=.6}});
      worms.forEach((w,i)=>{const n=floor(v[4+(i/3|0)]/Math.pow(40,i%3))%40;if(w.on&&!mineOf(w)&&time-w.news>2&&n!==w.len&&n>0){w.len=min(most,n);w.news=time}})
    }
  }
  // Somebody calls, and all his small friends answer one after the other.
  function cheer(w){if(w.waves.length>3)w.waves.shift();w.waves.push(time);say('answer',w,{n:w.len})}

  // ---- The lens: high over the court, never turning, so that up on the stick is always up in the picture. Held
  // upright the phone looks along the court, for the long side of it is the long side of the picture.
  const lens={id:'worm',x:0,z:0,yaw:0,far:4,y:.4,high:6,free:false,own:true,sky:true},last={id:'worm-best',x:0,z:0,yaw:0,far:3,y:.4,high:1.7,free:false,own:true,sky:true};
  let close=0,seenAt=0;
  function view(aspect=1.33){
    if(!playing())return null;
    const a=now.after,b=own().body,dt=min(.1,max(0,time-seenAt));seenAt=time;
    if(a){
      if(!a.seen||!a.film)return null;
      // From before him: his face, the ring round him and the others behind.
      const c=a.top.body;last.id='worm-best'+now.seed;last.yaw=-a.look+.16*(a.t-1.8);last.x=c.x;last.z=c.z;last.far=3.1;last.high=2.15-.12*a.t;last.y=a.top.i===0?.72:.42;return last
    }
    if(aspect<=1){lens.yaw=PI/2;lens.far=3.5;lens.high=8.2;lens.x=clamp(b.x+.9,field.x0+1.5,field.x1-2.9);lens.z=mid.z+clamp(b.z-mid.z,-2.1,2.1)*.9}
    else{
      // The wider the picture the lower it is: there the lens goes nearer.
      const low=clamp((aspect-1.45)/.6,0,1);lens.yaw=0;lens.high=6.7-1.6*low;lens.far=3.2-.4*low;
      // Low in the picture are the stick and the buttons: there he is kept away from both corners.
      const side=max(0,wide/2-(4.6+1.2*(aspect-1.33))*(1-.75*smooth((b.z-mid.z+.4)/1.8)));lens.x=mid.x+clamp(b.x-mid.x,-side,side);lens.z=clamp(b.z-.35,field.z0+2.3,field.z1-1.9)
    }
    // While he sits there with stars round his head one wants to see his face: nearer, and in time back again.
    const w=own(),to=w.stun>.45&&w.kind==='bump'?1:0;close+=(to-close)*(1-exp(-dt*(to?7:4.5)));if(close<.004)close=0;
    // Close to the fence behind the lens it stays high: else one would look through the mesh.
    const k=smooth(close)*(aspect<=1?smooth((b.x-field.x0-1)/2.4):smooth((field.z1-b.z-.6)/1.8));lens.x+=(b.x-lens.x)*k;lens.z+=(b.z-lens.z)*k;lens.high*=1-.45*k;lens.far*=1-.30*k;return lens
  }
  // ---- What the button says
  const at={x:stop.x-.6,z:stop.z+.6},call={id:'worm-go',label:'Паровозик!',icon:'worm',at,range:2.5,bias:-.6,tap:()=>rounds.start('worm')};
  const dash={id:'worm-run',label:'Быстрее!',icon:'worm-run',at,hop:0,hold:{down(){my.hurry=true;if(own().len<3&&now.key==='run')say('tired',own())},up(){my.hurry=false;my.till=max(my.till,time+.35)}}},toot={id:'worm-toot',label:'Ту-ту!',icon:'worm-toot',at,hop:0,tap(){cheer(own());say('toot',own());tell(TOOT,own().i)}};
  const active=()=>now.on&&!now.after&&(now.key==='ready'||now.key==='run');
  return {now,worms,slots,crumbs,my,field,stop,spot:k=>lanes[k],
    round:{title:'Паровозик',icon:'worm',ticket:'worm',words:'Собирай угощение, хвост растёт!',phases:[['ready',READY],['run',RUN],['best',BEST,true]],min:1,max:4,bots:true,late:true,pranks:false,
      begin,phase(r,name){now.key=name;if(name==='run')emit('go',{mine:r.in(me()),x:lead().x,z:lead().z});else if(name==='best')praise(r)},join,part,end:finish,awards,label},
    offers(a){return !now.on&&gap(a,at)<call.range&&!rounds.why('worm')?[call]:none},
    prompt(){if(!playing()||now.after)return null;const q=now.key==='ready'?toot:dash;q.at=lead();return q},
    busy:()=>playing()&&!(now.after&&!now.after.seen),has:b=>(active()||now.key==='best'&&!!now.after&&(b!==lead()||now.after.seen))&&worms.some(w=>w.on&&w.i<4&&w.body===b),
    loose:()=>now.on&&(worms[0].on||worms[1].on),still:playing,
    nameless:()=>!!now.after&&now.after.film&&now.after.seen,
    tick,hear,view,greet(){ask=true},
    jump(){if(!playing()||now.after)return playing()&&now.after.seen;hop(own());return true},
    voice(){if(playing()){cheer(own());tell(TOOT,own().i)}else if(awake&&gap(lead(),stop)<6)emit('hallo',{x:stop.x,z:stop.z});return false},
    // A finger on the ground: thither, and then straight on.
    tap(q){if(!playing()||now.after)return playing()&&now.after.seen;if(q)my.goal={x:clamp(q.x,field.x0,field.x1),z:clamp(q.z,field.z0,field.z1)};return true},
    // Everybody back on the ground. The round itself goes on without him or with him, that is for rounds.js to say.
    release(){my.hurry=false;my.till=0;my.goal=null;if(!now.on){for(const w of worms)if(w.i<4&&!w.on)bare(w)}else{const w=own();if(w.on&&w.up>=0){w.up=-1;w.body.y=floorY}}},
    // For the picture: the small friends at the gate wait only while nobody plays with them.
    waits:()=>!now.on&&!now.after,awake:()=>awake,clock:()=>time,
    // His name hangs over him: the number has to be higher.
    named:h=>h!==me()&&!!walk.crew&&walk.crew.here(h)}
}
