import {makeCrew,heroes} from './yard/crew.js';
import {makeCompanion} from './chase-bot.js';
import {resetJump,settle,leapStep,settleTimers} from './leap.js';
import {turn,clamp} from './navigation.js';

// The flat for everybody who comes in from the common yard, up to four. The rule of
// crew.js holds here too: every body has one owner. Mine is led by the ordinary
// controls of the flat, the friends are puppets, and whom nobody plays the game of one
// player leads. No page and no network in here: a test runs four flats in Node.
const run=2.42,ground=.018;
export const paces={girl:2.2,dog:run,cat:2.18,red:2.18};
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const none=[];
// Side by side at the front door, each on a mat of his own. And where one can stand without
// being in the way: never in the hall, the corridor, a doorway or a small room.
// The lens comes from the door: the tallest stands furthest from it, the smallest next to it.
export const mats={girl:[.28,1.62],dog:[-.2,2.22],cat:[.3,2.92],red:[-.36,3]};
export const posts={
  lounge:[[-1.9,-3.9],[-1.95,-1.35],[.5,-4.55]],
  kitchen:[[5.2,-4.35],[3.1,-1.05]],
  playroom:[[8.05,-4.6],[8.95,-1.75],[7.35,-2.7]]
};
// More than three are company enough: a free friend stays at home only up to here. And only Lili
// and the girl live here: a cat, Winter or Ryzhik, is a guest, he is in the flat while somebody plays him.
const most=3,resident=['dog','girl'];
// The toys travel as rows of numbers: the place in this list, then the numbers.
const keys=['paper','foam','bass','treble','toy','wash','jet','soap'],sizes=[3,3,3,3,6,4,2,2];

// Which of the big rooms: a small one keeps the free friends where they are.
// A dog is long, a child is round: how far the head and the tail are from the middle, and how wide.
const shape={girl:[0,.19],dog:[.32,.16],cat:[.2,.12],red:[.2,.12]};
// The air between two bodies, less than nothing if one stands in the other. `out` points from b to a.
const out={x:0,z:0};
export function between(a,b){
  const [m,r]=shape[a.hero],[n,q]=shape[b.hero];let best=9;
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){
    if(!m&&i||!n&&j)continue;
    const x=a.x+Math.sin(a.heading)*m*i-b.x-Math.sin(b.heading)*n*j,z=a.z+Math.cos(a.heading)*m*i-b.z-Math.cos(b.heading)*n*j,d=Math.hypot(x,z);
    if(d<best){best=d;out.x=x;out.z=z}
  }
  const l=Math.hypot(out.x,out.z);if(l>.01){out.x/=l;out.z/=l}else{out.x=a.x-b.x;out.z=a.z-b.z;const k=Math.hypot(out.x,out.z)||1;out.x/=k;out.z/=k}
  return best-r-q
}
// Is he in the way when somebody looks from `eye` at `me`? The nearer to the eye, the more he hides.
export function covers(eye,me,a,at=a){
  const x=me.x-eye.x,z=me.z-eye.z,l=Math.hypot(x,z)||1,[m,r]=shape[a.hero];
  for(let i=-1;i<2;i++){
    if(!m&&i)continue;
    const px=at.x+Math.sin(a.heading)*m*i-eye.x,pz=at.z+Math.cos(a.heading)*m*i-eye.z,u=(px*x+pz*z)/l;
    if(u>.15&&u<l-.12&&Math.abs(px*z-pz*x)/l<r+.05+.24*u/l)return true
  }
  return false
}
const halls=[['lounge',-2.6,2.6,-5.3,0],['kitchen',2.6,6.25,-4.9,0],['playroom',6.25,10.05,-5.4,-1.36]];
function roomOf(x,z){for(const [id,x0,x1,z0,z1] of halls)if(x>=x0&&x<=x1&&z>=z0&&z<=z1)return id;return ''}

const body=hero=>({hero,x:0,y:ground,z:0,heading:Math.PI,speed:0,pace:0,floor:ground,air:false,v:0,windup:0,impact:0,swat:0,bark:0,out:false,
  wave:0,cheer:0,crouch:0,throw:0,pet:0,look:0,reachUp:0,perch:0,nook:0,fun:null,tilt:0,bank:0,tumble:0,sink:0});

export function makeHousehold({s,nav,hero,seats,send,emit=()=>{},hear=()=>{},now,random=Math.random,light=false,held=()=>false,
  music=()=>null,bathing=()=>false,toys=null,quiet=()=>false,eyes=()=>null,occupied=()=>false}){
  const bodies={};for(const h of heroes)bodies[h]=body(h);
  // My own body is spread over the state of the game.
  const own=bodies[hero]={hero,out:true,swat:0,wave:0,cheer:0,crouch:0,throw:0,pet:0,look:0,reachUp:0,perch:0,nook:0,tilt:0,bank:0,tumble:0,sink:0,
    // The film of a game, the same place as for a player who is alone at home.
    get fun(){return s.fun||null},set fun(v){s.fun=v},
    get x(){return s.p.x},set x(v){s.p.x=v},get y(){return s.p.y},set y(v){s.p.y=v},get z(){return s.p.z},set z(v){s.p.z=v},
    get heading(){return s.heading},set heading(v){s.heading=v},get speed(){return s.speed},set speed(v){s.speed=v},get pace(){return s.speed*paces[hero]},
    get air(){return s.air},get v(){return s.v},get windup(){return s.windup},get impact(){return s.impact},get floor(){return s.floor},get bark(){return s.bark}};
  // A game may lead me as well, see home/games.js: then all of it can be written.
  for(const k of ['air','v','windup','impact','floor','bark'])Object.defineProperty(own,k,{get:()=>s[k],set(v){s[k]=v}});
  Object.defineProperty(own,'pace',{get:()=>s.speed*paces[hero],set(v){s.speed=v/paces[hero]}});
  const minds={},voices={};for(const h of heroes)voices[h]={n:0,age:9};
  let time=0,closed=false,pal='',led=null;
  const sight={};
  const walk={body:h=>bodies[h],get games(){return s.games||null},
    // It was his player's until now, or it is mine no more. He goes on from where he stands.
    handed(h,mine){
      const a=bodies[h];minds[h]=null;
      if(!mine||a===own||a.air)return;
      resetJump(a);a.floor=a.y=Math.max(ground,nav.move(a,0,0));
      // A puppet runs on a few centimetres when a message is late, perhaps into a wall. From
      // in there nav.move would lead him out on the other side.
      if(a.y<.05&&!nav.valid(a.x,a.z,.252))for(let i=1;i<200;i++){
        const x=a.x+Math.sin(i*2.4)*i*.004,z=a.z+Math.cos(i*2.4)*i*.004;
        if(nav.valid(x,z,.253)){a.x=x;a.z=z;break}
      }
    },
    pack(){
      if(!toys)return none;
      const m={c:1};toys.pack(m);
      // Soap bubbles burst for the girl as well, the other toys are for paws.
      // And she has hands for the shower, see home-mud.js.
      return keys.reduce((list,k,i)=>{if(m[k]&&(hero!=='girl'||i===1||i>4))list.push([i].concat(m[k]));return list},[])
    },
    heard(from,rows){
      if(!toys)return;
      const m={c:1};
      for(const r of rows)if(sizes[r[0]]===r.length-1&&r.every(v=>Number.isInteger(v)&&v>=0))m[keys[r[0]]]=r.slice(1);
      if(from===partner()){toys.receive(m);return}
      // The girl at the tub: her taps count for a Lili who has a player of her own.
      if(toys.help){
        if(from==='girl'&&hero==='dog')toys.help(m,!crew.here(partner()),from);
        // Nobody plays Lili: then whoever leads her answers for her at the tub, and calls him too.
        else if(!crew.here('dog')&&here('dog')&&from===(crew.mine('dog')?second():crew.owner('dog')))toys.help(m,true,from)
      }
      // From the others only what everybody can see. They do not invite me and wash nobody of mine.
      delete m.wash;delete m.jet;delete m.soap;if(m.toy)m.toy[5]=0;
      toys.receive(m,true)
    }};
  const crew=makeCrew({send,hear,now,place:'home',emit});
  crew.open(hero,seats);crew.bind(walk);
  const here=h=>h===hero||bodies[h].out;
  // The other half of the toys for two: Lili and one cat. '' for Lili while no cat is visiting. His name
  // may be on the line a moment before he is to be seen: he counts from then on.
  const cats=['cat','red'],puss=()=>cats.find(h=>crew.here(h)&&here(h))||cats.find(here)||'';
  const partner=()=>hero!=='dog'?'dog':puss();
  // Both halves are in the flat, whoever leads them. If not, nothing that needs two is offered.
  const paired=()=>here('dog')&&!!puss();
  // Lili has no player and I lead her: who of the others is the second one at the tub.
  const second=()=>hero!=='cat'&&crew.here('cat')?'cat':hero!=='red'&&crew.here('red')?'red':'girl';
  // Alone, the game plays the other half as in the practice for one.
  const practice=()=>hero!=='girl'&&paired()&&crew.mine(partner());

  // ---- Whom nobody plays
  // His player may only be silent for a moment, then he goes on without him.
  // A cat only so long, as his place is kept on the server: if it is my own line that is broken, nobody
  // tells me that he has gone.
  const silent=h=>crew.taken(h)&&!crew.live(h),hush={cat:0,red:0},patience=21;
  const sure=()=>time>1||!crew.awaited();
  function stays(h){
    if(crew.live(h))return false;
    if(silent(h))return bodies[h].out&&!(hush[h]>patience);
    if(!sure())return bodies[h].out;
    let n=heroes.filter(q=>crew.here(q)||silent(q)&&bodies[q].out).length;
    for(const q of resident){
      // For an old tablet a girl whom nobody plays is the second one at most: Lili is not alone then.
      if(crew.live(q)||silent(q)||q==='girl'&&light&&n>1)continue;
      if(n++>=most)return false;
      if(q===h)return true
    }
    return false
  }
  const clearOf=(x,z,h,d)=>heroes.every(q=>q===h||!here(q)||Math.hypot(bodies[q].x-x,bodies[q].z-z)>d);
  function mat(h){
    const list=[h].concat(heroes).map(q=>({x:mats[q][0],z:mats[q][1]}));
    return list.find(p=>clearOf(p.x,p.z,h,.45)&&heroes.every(q=>q===h||!crew.here(q)||!crew.seen(q)||gap(crew.seen(q),p)>.45))||list[0]
  }
  function appear(h){
    const a=bodies[h],q=crew.seen(h),p=q&&nav.valid(q.x,q.z,.253)?q:mat(h);
    Object.assign(a,{x:p.x,z:p.z,y:ground,floor:ground,heading:p===q?q.heading:Math.PI,speed:0,pace:0,out:true,fun:null,tilt:0,bank:0,tumble:0,sink:0});resetJump(a);minds[h]=null
  }
  // One of them comes along with me: Lili, with her a cat, and if there is none, the girl.
  function follower(){
    const q=partner()||'girl';
    return crew.mine(q)&&bodies[q].out?q:''
  }
  // Where he is wanted: at the toys for two, or at the tub. There the girl helps Lili as well.
  const wanted=(h,q)=>hero!=='girl'&&h===partner()||bathing()?music(q):null;
  // The others keep the player company in the big rooms: from place to place, not underfoot.
  function lodge(h,dt){
    const a=bodies[h],m=minds[h]||(minds[h]={post:null,way:[],wait:.4+random()*1.5,room:'',since:0,met:0});
    const room=roomOf(own.x,own.z);
    if(room!==m.room){m.room=room;m.since=0}else m.since+=dt;
    m.met=Math.max(0,m.met-dt);
    const follow=posts[room]&&m.since>1.6&&(!m.post||m.post.room!==room),eye=view();
    // Between the lens and my hero he does not stay: a few steps to the side.
    m.shut=!m.way.length&&eye&&covers(eye,own,a)?(m.shut||0)+dt:0;
    if(m.shut>.2){
      m.shut=0;const p=beside(h,a,eye);
      if(p){m.post={x:p.x,z:p.z,room:m.post?m.post.room:room||'lounge'};m.way=nav.path(a,[p]);m.way.push(p);m.quick=1.7;m.wait=Math.max(m.wait,4+random()*3)}
    }
    if(!m.way.length){m.wait-=dt;a.speed=0}
    if(follow&&m.post&&m.wait>1)m.wait=random();
    if(!m.way.length&&m.wait<=0){
      const at=posts[room]&&(follow||!m.post||m.post.room===room)?room:m.post?m.post.room:'lounge';
      const free=posts[at].map(([x,z])=>({x,z,room:at})).filter(p=>gap(p,a)>.3&&clearOf(p.x,p.z,h,.8)&&!(eye&&covers(eye,own,a,p))&&!heroes.some(q=>q!==h&&minds[q]&&minds[q].post&&gap(minds[q].post,p)<.1));
      const p=free[Math.floor(random()*free.length)];
      m.wait=5+random()*7;
      if(p){m.post=p;m.way=nav.path(a,[p]);if(m.way.length)m.way.push(p);m.quick=follow?1.9:1.25}
    }
    if(m.way.length){
      while(m.way.length&&gap(m.way[0],a)<.06)m.way.shift();
      const p=m.way[0];
      if(p){
        const d=gap(p,a),k=Math.min(d,m.quick*dt),x=a.x,z=a.z;
        a.heading+=turn(a.heading,Math.atan2(p.x-a.x,p.z-a.z))*(1-Math.exp(-dt*9));
        shift(a,(p.x-a.x)/d*k,(p.z-a.z)/d*k);
        const went=Math.hypot(a.x-x,a.z-z);a.speed=clamp(went/dt/run,0,1);
        if(went<k*.2&&(m.stuck=(m.stuck||0)+dt)>.5){m.stuck=0;m.way=[]}
      }
      return
    }
    // Standing, he looks at whoever is nearest, and the girl waves to a guest.
    const q=heroes.filter(q=>q!==h&&here(q)&&gap(bodies[q],a)<3.4).sort((p,q)=>gap(bodies[p],a)-gap(bodies[q],a))[0];
    if(!q)return;
    a.heading+=turn(a.heading,Math.atan2(bodies[q].x-a.x,bodies[q].z-a.z))*(1-Math.exp(-dt*4));
    if(h==='girl'&&!m.met&&gap(bodies[q],a)<2&&crew.live(q)){m.met=25;a.wave=1.1}
  }
  function shift(a,x,z){
    const ox=a.x,oz=a.z;a.floor=a.y=nav.move(a,x,z);
    if(a.y<.05&&!nav.valid(a.x,a.z,.249)){a.x=ox;a.z=oz}
  }
  // His player has gone while his picture was cutting a corner: a step out of the furniture.
  function rescue(a){
    for(let r=.06;r<2;r+=r<.6?.06:.2)for(let i=0;i<12;i++){
      const x=a.x+Math.sin(i*.524)*r,z=a.z+Math.cos(i*.524)*r;
      if(nav.valid(x,z,.25)){a.x=x;a.z=z;return}
    }
    const p=mat(heroes.filter(h=>bodies[h]===a)[0]);a.x=p.x;a.z=p.z
  }
  // Nobody whom the game leads is in anybody's way: he steps aside, also out of a door.
  function yieldTo(h,dt){
    const a=bodies[h];
    if(a.air||a.windup)return;
    for(const q of heroes){
      if(q===h||!here(q))continue;
      const b=bodies[q],x=a.x-b.x,z=a.z-b.z,d=Math.hypot(x,z)||.001,live=crew.here(q);
      let ux=x/d,uz=z/d,k=0;
      if(live&&b.pace>.4&&d<.78&&ux*Math.sin(b.heading)+uz*Math.cos(b.heading)>.35){
        // To the side on which he is already. In a corner past him, the other way round.
        const side=ux*Math.cos(b.heading)-uz*Math.sin(b.heading)<0?-1:1,sx=Math.cos(b.heading)*side,sz=-Math.sin(b.heading)*side;
        const open=nav.valid(a.x+sx*.3,a.z+sz*.3,.252)?1:-1;ux=sx*open;uz=sz*open;k=1.7
      }else if(d<1.3&&(live||heroes.indexOf(q)<heroes.indexOf(h))){
        // No tail in anybody's face: a hand's breadth of air from skin to skin.
        const free=between(a,b);if(free<.1){
          ux=out.x;uz=out.z;k=free<0?1.15:.6;
          // Along the wall, when there is one behind him.
          for(const w of [0,.7,-.7,1.3,-1.3,1.9,-1.9]){
            const c=Math.cos(w),n=Math.sin(w),vx=out.x*c+out.z*n,vz=out.z*c-out.x*n;
            if(nav.valid(a.x+vx*.14,a.z+vz*.14,.252)){ux=vx;uz=vz;break}
          }
        }
      }
      if(!k)continue;
      shift(a,ux*k*dt,uz*k*dt);a.speed=Math.max(a.speed,k/run*.8)
    }
  }
  // The lens, as long as it is the usual one behind my hero.
  const view=()=>eyes();
  // A free place for h near `a` from where he hides nobody. For the one who comes along: beside me.
  function beside(h,a,eye,mine=false){
    // He runs along: where I shall be in a moment, or he would always be behind.
    const on=mine?Math.min(1,own.speed)*.75:0,from=mine?{x:own.x+Math.sin(own.heading)*on,z:own.z+Math.cos(own.heading)*on}:a,v=Math.atan2(own.x-eye.x,own.z-eye.z);let best=null,least=1e9;
    for(const r of mine?[.95,.75,1.2,1.6,2.1]:[.6,.85,1.15,1.6])if(r<1.3||!best)for(const k of mine?[1.35,-1.35,1,-1,1.75,-1.75,.6,-.6,0]:[1.57,-1.57,1.05,-1.05,2.1,-2.1,.5,-.5,0,3.14]){
      const w=v+k,p={x:from.x+Math.sin(w)*r,z:from.z+Math.cos(w)*r};
      if(!nav.valid(p.x,p.z,.27)||occupied(p.x,p.z)||r<1.3&&!nav.clear(from,p)||!clearOf(p.x,p.z,h,h==='girl'?.62:.55)||covers(eye,own,{hero:h,heading:Math.atan2(own.x-p.x,own.z-p.z)},p))continue;
      const n=gap(p,a)*(mine?.8:1)+(mine?Math.abs(Math.abs(k)-1.35)*.35+Math.abs(r-.95):0);
      if(n<least){least=n;best=p}
    }
    return best
  }
  let seat=null,seatAt=0;
  function lead(dt){
    for(const h of cats)hush[h]=silent(h)?hush[h]+dt:0;
    const mate=follower(),q=partner(),half=q&&here(q)?q+(crew.mine(q)?'':'!'):'';
    if(half!==pal){
      // Another half of the pair begins the toys anew, as when a friend comes in or goes. What does not
      // need him goes on, whoever comes or goes: Lili's bath, the bubbles, the roll.
      if(pal&&toys)toys.reset(hero==='dog');
      pal=half;led=null
    }
    for(const h of heroes){
      const a=bodies[h];
      if(a===own||!crew.mine(h))continue;
      const stay=stays(h);
      if(stay!==a.out){if(stay){appear(h);emit('appear',a)}else{a.out=false;minds[h]=null;a.speed=a.pace=0;emit('vanish',a)}}
      if(!a.out||!(dt>0))continue;
      settleTimers(a,dt);a.wave=Math.max(0,a.wave-dt);a.cheer=Math.max(0,a.cheer-dt);
      // Held for a prank he stands. 2: nooks.js or a game leads him just now, with a speed of his own. 3: a game
      // has put him somewhere, perhaps up on a bunk or into a tent.
      const hold=held(a);
      if(hold>1)minds[h]=null;
      else if(hold&&!a.air&&!a.windup)a.speed=0;
      else if(h===mate){
        if(!led||led.h!==h)led={h,go:makeCompanion(nav,h!=='dog',q=>wanted(h,q))};
        minds[h]=null;
        const eye=view();if(!eye)seat=null;else if((seatAt-=dt)<=0||seat&&!nav.valid(seat.x,seat.z,.26)){seatAt=.16;seat=beside(h,a,eye,true)}
        const kid=h==='girl',leap=s.air&&s.v>0&&hero!=='girl',call=wanted(h,a);
        if(led.go(dt,a,own,voices[hero].age,leap&&!kid,eye?seat:null))emit('answer',a);
        // She does not leap with Lili, nor dance: she hops for joy. At the tub she looks into it.
        if(kid&&(leap||s.hop>.05)&&a.cheer<=0&&gap(a,own)<2.6)a.cheer=1.24;
        if(kid&&call&&a.speed<.05)a.heading+=turn(a.heading,0)*(1-Math.exp(-dt*8));
        if(hero==='girl'||!call)yieldTo(h,dt)
      }else if(a.air||a.windup){
        // He was in the middle of a leap when his player went.
        leapStep(a,a,dt,h!=='dog');a.floor=nav.move(a,0,0);settle(a,a)
      }else{lodge(h,dt);yieldTo(h,dt)}
      a.pace=a.speed*run
      // Beyond the front door is no floor to be rescued to: there the film of home-door.js has him.
      if(hold!==3&&a.floor<.05&&!nav.valid(a.x,a.z,.2)&&!(a.z>4.9&&held(a)))rescue(a)
    }
  }
  // Two players on one spot part while they stand. With a toy each has a place of his own.
  function part(dt){
    if(s.speed>.02||s.air||s.windup||!(dt>0)||quiet())return;
    for(const q of heroes){
      const b=bodies[q],d=gap(own,b);
      if(q===hero||!b.out||d>=1.1||!crew.here(q)||Math.abs(b.y-own.y)>.2||between(own,b)>=.02)continue;
      const k=d>.01?Math.atan2(out.x,out.z):heroes.indexOf(hero)*1.57;
      s.floor=nav.move(s.p,Math.sin(k)*.4*dt,Math.cos(k)*.4*dt)
    }
  }
  function frame(dt){
    if(closed)return;
    time+=dt;
    own.wave=Math.max(0,own.wave-dt);own.cheer=Math.max(0,own.cheer-dt);own.swat=s.swat||0;
    for(const h of heroes)voices[h].age+=dt;
    crew.pose(dt);lead(dt);
    // He was out of sight, and the games could not take off him what they had put on: he comes in as himself.
    for(const h of heroes){const a=bodies[h];if(a!==own&&a.out!==!!sight[h]){sight[h]=a.out;a.fun=null;a.tilt=a.bank=a.tumble=a.sink=0}}
    part(dt);
    s.other=bodies[partner()||'girl'];
    crew.flush()
  }
  // Where I begin: beside the others, or where the hero stood until now whom I have taken.
  const from=mat(hero);
  // The dog of a player who walks in the yard is not here. She waits behind the scenes.
  s.other=bodies[partner()||'girl'];
  return {hero,crew,bodies,body:h=>bodies[h],here,partner,paired,practice,voices,frame,start:from,
    present:()=>heroes.filter(here),
    call(h){voices[h].n++;voices[h].age=0},
    seats:list=>crew.sit(list),take:(h,m)=>crew.take(h,m),tell:crew.tell,
    close(){closed=true;s.fun=null;crew.close()}}
}
