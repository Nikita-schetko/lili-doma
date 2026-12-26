import {calm,plain} from './yard/antics.js';
import {steady} from './yard/steady.js';
import {nooks as all} from './nooks-list.js';
import {smooth,finder,achoo,bump,plop,tug,turn,clamp,sin,cos,PI,hypot,abs,min,max,atan2} from './nook-acts.js';

// Hiding places in the flat, just for fun: no clock, no round, nobody loses. Anybody creeps
// under the sofa at any time, and something always sticks out. Whoever sees it tugs at it.
// The body itself stays on the floor before the nook, every screen only draws the model in it:
// so a pause, another hero, a lost line or the front door find everybody on his feet.
// Which nook, which place, turned where: one number in the row of the body (`nook`, see
// crew.js), so a late or lost message heals by itself. Only the tug is an event.
// No three.js, no page: tests/home-nooks.mjs plays it in Node. `w` is the flat it plays in,
// see main.js: {me,body,here,live,mine,busy,room,nav,go,stop,tell,emit,film,say,facing}.
export const heroes=['girl','dog','cat','red'];
const kinds=['boo','achoo','thanks','again'],run=2.42;
// So long are both busy with a find. When the dust gets them there is a sneeze each on top of it.
const long=e=>e.how===1?tug+1.75:tug;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const cats={crouch:0,launch:0,rise:0,tuck:0,reach:0,land:0,swat:0,low:false,creep:0,flop:0,wiggle:0,perk:0,sneeze:0};
const fresh=()=>({h:'',girl:false,dog:false,cat:false,red:false,phase:'',t:0,T:1,slot:0,two:false,peek:0,wig:0,stir:0,knock:0,near:0,crowd:0,tower:0,time:0,o:Object.assign({},calm,{touch:[]}),f:Object.assign({},plain),
  cats:Object.assign({},cats),tail:null,lift:0,rattle:0,k:1,x:0,z:0,y:0,heading:0,how:-1,nook:null});

export function makeNooks(w,list=all){
  const dice=w.random||Math.random,acts={},finds={},looks={},script={},seen={},barked={},fades={};
  let time=0,way=null,rest=0,held=0,armed=false,pushed=false,deck=[],left=null,quiet=0,soon=40+dice()*30,shown='';
  for(const h of heroes)looks[h]=fresh();
  const no=h=>heroes.indexOf(h),dur=(n,what,h)=>{const v=list[n].time[what];return typeof v==='function'?v(h):v};
  const spot=e=>list[e.n].spots[e.slot];
  const who=(n,h)=>!list[n].who||list[n].who.indexOf(h)>=0;
  // A round of hide and seek has put him in, home/hide.js: he stays until it lets him go.
  const kept=h=>!!w.keeps&&w.keeps(h);
  const inside=h=>!!acts[h]&&!acts[h].going&&(acts[h].phase==='in'||acts[h].phase==='stay');
  // The place in it that is free for him, or -1.
  const free=(n,h)=>list[n].spots.findIndex((p,i)=>!heroes.some(q=>q!==h&&acts[q]&&acts[q].n===n&&acts[q].slot===i&&acts[q].phase!=='out'));
  // A point seen from a spot: metres into the nook, to the left.
  const point=(p,f,s)=>({x:p.x+sin(p.h)*f+cos(p.h)*s,z:p.z+cos(p.h)*f-sin(p.h)*s});

  // ---- In and out
  function enter(h,n,slot,late){
    delete fades[h];finds[h]=null;
    const e=acts[h]={h,n,slot,phase:late?'stay':'in',t:late?9:0,wig:0,to:0,stir:0,knock:0,peek:0,peep:0,pokes:0,near:0,crowd:0,tower:0,cue:0,how:-1,by:'',left:0,late:0,itch:1.5,going:false};
    if(!late)w.emit('nook-in',{h,n});return e
  }
  function leave(h,to=''){
    const e=acts[h];if(!e||e.phase==='out'||e.phase==='found')return;
    // Not half in yet: he slides back, the film out begins deep inside.
    if(e.phase==='in'&&e.t<dur(e.n,'in',h)*.65){drop(h);return}
    if(!e.going){e.going=true;e.boo=to;w.emit('nook-out',{h,n:e.n})}
    // Whoever just looks out turns round first.
    if(e.phase==='stay'&&e.peek>.06)return;
    e.phase='out';e.t=0;e.cue=0
  }
  // Something stronger has him: the picture slides back to where he stands.
  function drop(h){
    const e=acts[h]||finds[h],b=w.body(h);if(e&&!fades[h]&&b&&gap(b,acts[h]?spot(e):e)<.9)fades[h]={e,find:!acts[h],k:1};
    acts[h]=finds[h]=null
  }
  // The number that travels: which nook, which place, does he look out, where does he push.
  const code=e=>1000*(e.n+1)+100*e.slot+10*(e.peep>0?1:0)+1+(e.stir>.3?Math.sign(e.to)||1:0);
  function read(h,c){
    const e=acts[h];
    if(!c){if(inside(h))leave(h);return}
    const n=Math.floor(c/1000)-1,slot=Math.floor(c/100)%10,peep=Math.floor(c/10)%10,to=c%10-1;
    if(!list[n]||!list[n].spots[slot])return;
    // While he is being pulled out his old number may still be on its way.
    if(e&&(e.phase==='found'||e.phase==='out'&&e.t<1.2))return;
    if(!inside(h)||e.n!==n||e.slot!==slot){enter(h,n,slot,seen[h]<.8);return}
    e.peep=peep?.5:0;if(to&&e.stir<.3)poke(e,to,true)
  }
  // The stick inside: a wriggle, and every other time a look out.
  function poke(e,to,far){
    e.to=to;e.stir=1;if(!far&&++e.pokes%2===0)e.peep=2.6;
    w.emit('nook-stir',{h:e.h,n:e.n})
  }

  // ---- He is found
  function draw(){if(!deck.length){deck=[0,1,2,3];for(let i=3;i>0;i--){const j=Math.floor(dice()*(i+1)),v=deck[i];deck[i]=deck[j];deck[j]=v}}return deck.pop()}
  function find(from,to,how){
    // Whoever finds is not on his way back from somewhere any more.
    const e=acts[to];if(!inside(to)||from===to||!w.here(from)||finds[from]||acts[from])return false;
    e.phase='found';e.t=0;e.cue=0;e.how=how;e.by=from;script[from]=null;
    const a=w.body(from),p=spot(e);delete fades[from];finds[from]={h:from,to,how,t:0,n:e.n,slot:e.slot,x:a.x,z:a.z,heading:atan2(p.x-a.x,p.z-a.z)};
    // Whoever is found needs no second friend looking for him.
    for(const h of heroes)if(script[h]&&script[h].to===to)script[h]=null;
    w.emit('nook-find',{h:from,to,n:e.n});return true
  }
  // Both are out and look at each other. What comes now is one of the pranks one knows already.
  function finale(e){
    const v=e.h,p=e.by;if(!p||!w.here(p)||!w.here(v))return;
    const kind=kinds[e.how],puss=h=>h==='cat'||h==='red';
    if(kind==='boo')w.film('boo',v,p);
    else if(kind==='thanks')v==='girl'?w.film(puss(p)?'carry':'hug',v,p):w.film('lick',v,p,1);
    else p==='girl'?w.film('belly',p,v):w.film(p==='dog'?'lick':'rub',p,v,1)
  }

  // ---- What I can do now
  function near(){
    const me=w.me(),a=me&&w.body(me);let best=null,least=9;
    if(!a)return null;
    for(let n=0;n<list.length;n++){
      const q=list[n];if(!who(n,me)||q.room!==w.room())continue;
      const slot=free(n,me);if(slot<0)continue;
      for(const p of q.spots){const d=gap(a,p);if(d<(q.near||.95)&&d<least&&(d<.45||abs(turn(a.heading,atan2(p.x+sin(p.h)*.5-a.x,p.z+cos(p.h)*.5-a.z)))<1.35)){least=d;best={n,slot,d}}}
    }
    return best
  }
  // Who sticks out within reach of my hands.
  function victim(reach=1.75){
    const me=w.me(),a=me&&w.body(me);let best='',least=reach;if(!a)return '';
    for(const h of heroes)if(h!==me&&acts[h]&&acts[h].phase==='stay'&&w.here(h)&&list[acts[h].n].room===w.room()){const d=gap(a,spot(acts[h]));if(d<least){least=d;best=h}}
    return best
  }
  const able=()=>{const me=w.me(),a=me&&w.body(me);return !!a&&!acts[me]&&!finds[me]&&!way&&!w.busy()&&!up(a)};
  const up=a=>a.air||a.windup>0||a.y>.12;
  // Somebody stands before the nook: whoever is inside can jump out at him.
  const before=e=>heroes.filter(h=>h!==e.h&&w.here(h)&&!acts[h]&&!finds[h]&&gap(w.body(h),spot(e))<1.35)[0]||'';
  function offer(){
    const me=w.me(),e=me&&acts[me];
    if(e){if(e.phase!=='stay'||e.going)return null;const q=before(e);return q?{id:'nook-boo',to:q,label:'Бу!',icon:'boo',now:true}:{id:'nook-out',to:'',label:'Вылезай!',icon:'nook-out',soon:true}}
    if(!able())return null;
    const v=victim();if(v)return {id:'nook-find',to:v,label:v==='girl'?'Пощекотать!':'Дёрнуть!',icon:v==='girl'?'nook-toes':'nook-tail',now:true};
    if(rest>0)return null;
    const q=near();return q?{id:'nook-'+list[q.n].id,to:'',label:list[q.n].label,icon:list[q.n].icon,n:q.n,slot:q.slot}:null
  }
  // One pink button for the nooks and for the pranks: whoever stands right before a nook sees
  // that one, turned to a friend the prank. The finger counts for what the eye has seen.
  const lit=steady(()=>time,{ripe:()=>{const a=w.me()&&w.body(w.me());return a&&a.speed>.1?0:.9},there:o=>{const q=offer();return !!q&&q.id===o.id}});
  let prank=null;
  function button(other,call){
    prank=other||null;const q=offer(),mine=q&&!(call&&!q.now);
    const o=lit.show(mine?q:other?Object.assign({prank:true},other):null,(acts[w.me()]?'!':'')+w.me());shown=o?o.prank?'prank':'nook':'';return o
  }
  // True if it was one of mine. A prank goes back to antics.js.
  function press(){
    const q=offer(),o=lit.press(q||(prank?Object.assign({prank:true},prank):null));
    if(!o||o.prank)return false;
    return use(q&&q.id===o.id?q:o)
  }
  function use(o=offer()){
    if(!o)return false;const me=w.me();
    if(o.id==='nook-out'){leave(me);return true}
    if(o.id==='nook-boo'){leave(me,o.to);w.tell(2,no(me),no(o.to));return true}
    if(!able())return false;
    if(o.id==='nook-find')return seize(o.to);
    if(o.n===undefined||!list[o.n])return false;
    return set(o.n,free(o.n,me))
  }
  function set(n,slot,far=0){if(slot<0)return false;way={n,slot,t:0,asked:0,to:'',p:list[n].spots[slot],far};return true}
  // Beside what sticks out, on the side that is free.
  function beside(e,h){
    const p=spot(e),a=w.body(h),l=list[e.n].finders;let best=null,least=1e9;
    ((typeof l==='function'?l(e.h):l)||[[-.45,.35],[-.45,-.35]]).forEach(([f,s],i)=>{const q=point(p,f,s);
      if(!w.nav.valid(q.x,q.z,.252)||heroes.some(o=>o!==h&&w.here(o)&&!acts[o]&&gap(w.body(o),q)<.36))return;
      const d=gap(a,q)*.12+i*.25;if(d<least){least=d;best=q}});
    return best
  }
  function seize(v){const e=acts[v],p=e&&beside(e,w.me());if(!p)return false;way={n:e.n,slot:e.slot,t:0,asked:0,to:v,p};return true}
  function approach(dt){
    const me=w.me(),a=w.body(me),q=way;q.t+=dt;q.asked-=dt;
    if(!a||w.busy()||q.to&&!inside(q.to)||!q.to&&free(q.n,me)!==q.slot&&(q.slot=free(q.n,me))<0){way=null;w.stop();return}
    if(!q.to)q.p=list[q.n].spots[q.slot];
    const d=gap(a,q.p);
    if(d>.075&&q.t<(q.far||4)){if(q.asked<=0){q.asked=.45;w.go({x:q.p.x,z:q.p.z,stance:true})}return}
    if(d>.3){way=null;w.stop();return}
    // A jump on the way there: first down again.
    if(up(a)){if(q.t>5)way=null;return}
    way=null;w.stop();
    if(q.to){const how=draw();if(find(me,q.to,how))w.tell(1,no(me),no(q.to),how)}
    else{enter(me,q.n,q.slot);armed=false;held=0}
  }

  // ---- The stick while I am inside: a push is a wriggle, a long one leads out.
  function steer(a,f,dt){
    const me=w.me(),e=acts[me],m=hypot(a,f);
    if(!e)return !!finds[me]&&finds[me].t<long(finds[me]);
    if(m<.12){armed=true;held=0;pushed=false}
    else if(e.phase==='stay'){
      held+=dt;
      if(armed&&!pushed&&m>.2){pushed=true;poke(e,a<0?1:-1)}
      if(held>(armed?.8:2.4)){held=0;armed=false;const q=before(e);leave(me,q);if(q)w.tell(2,no(me),no(q))}
    }
    return e.phase!=='out'||e.t<dur(e.n,'out',me)*.8
  }
  // The arrow and a finger on it: a bump.
  function knock(){const e=acts[w.me()];if(!e)return false;if(e.phase==='stay'){e.knock=1;poke(e,e.pokes%2?1:-1)}return true}

  // ---- The friends whom nobody plays
  const led=h=>w.here(h)&&w.mine(h)&&!w.live(h);
  const idle=h=>led(h)&&!acts[h]&&!finds[h]&&!script[h]&&!w.body(h).air&&w.body(h).y<.12&&!w.taken(h);
  function walk(b,s,dt,speed){
    while(s.way.length&&gap(s.way[0],b)<.05)s.way.shift();
    const p=s.way[0];if(!p){b.speed=b.pace=0;return true}
    const d=gap(p,b),k=min(d,speed*dt),x=b.x,z=b.z;
    b.heading+=turn(b.heading,atan2(p.x-b.x,p.z-b.z))*(1-Math.exp(-dt*9));
    b.floor=b.y=w.nav.move(b,(p.x-b.x)/d*k,(p.z-b.z)/d*k);
    const went=gap(b,{x,z});b.pace=went/dt;b.speed=clamp(b.pace/run,0,1);
    if(went<k*.2&&(s.stuck=(s.stuck||0)+dt)>.6){s.stuck=0;s.way=[]}
    return false
  }
  const path=(b,p)=>{const q=w.nav.path(b,[p]);if(q.length)q.push({x:p.x,z:p.z,stance:true});return q};
  // Where is he? Here not, there not, past the tail and looking the other way, and then: there!
  function seek(h,v){
    const e=acts[v],q=list[e.n],b=w.body(h),end=beside(e,h);if(!end)return;
    const places=(q.look||[]).slice(0,2).filter(([x,z])=>w.nav.valid(x,z,.26)).map(([x,z])=>({x,z})).sort((p,r)=>gap(p,b)-gap(r,b));
    const stops=places.concat([{x:end.x,z:end.z,blind:true}]);
    if(!path(b,stops[0]).length)return;
    script[h]={kind:'seek',to:v,stops,at:0,wait:0,way:path(b,stops[0]),end,asked:false,t:0}
  }
  // The other friends stand where one sees them, and look on.
  function watch(h,v){
    const q=list[acts[v].n],b=w.body(h),c=spot(acts[v]);
    const spots=q.look||[],free=spots.slice(2).concat(spots.slice(0,2)).map(([x,z])=>({x,z})).filter(p=>w.nav.valid(p.x,p.z,.26)&&!heroes.some(o=>o!==h&&w.here(o)&&!inside(o)&&(gap(w.body(o),p)<.6||script[o]&&script[o].end&&gap(script[o].end,p)<.5||script[o]&&script[o].stops&&script[o].stops.some(r=>gap(r,p)<.3))))[0];
    if(!free)return;
    const go=path(b,free);if(go.length)script[h]={kind:'watch',to:v,way:go,end:free,face:atan2(c.x-free.x,c.z-free.z),t:0}
  }
  function hide(h){
    const b=w.body(h),me=w.body(w.me()),room=w.room();
    const some=[];list.forEach((q,n)=>{const slot=free(n,h);if(q.room===room&&who(n,h)&&slot>=0&&!heroes.some(o=>acts[o]&&acts[o].n===n)&&gap(me,q.spots[slot])>1.3)some.push([n,slot])});
    if(!some.length)return false;
    const [n,slot]=some[Math.floor(dice()*some.length)],go=path(b,list[n].spots[slot]);if(!go.length)return false;
    script[h]={kind:'hide',n,slot,way:go,t:0};return true
  }
  function play(h,dt){
    const s=script[h],b=w.body(h);s.t+=dt;
    if(!led(h)||b.air||w.taken(h)||s.t>32){script[h]=null;return}
    if(s.kind==='hide'){
      if(s.to&&!inside(s.to)){script[h]=null;return}
      if(free(s.n,h)!==s.slot&&(s.slot=free(s.n,h))<0){script[h]=null;return}
      if(walk(b,s,dt,1.9)){script[h]=null;const p=list[s.n].spots[s.slot];if(gap(b,p)<.2){const e=enter(h,s.n,s.slot);e.left=14+dice()*8;e.mate=s.to||''}}
      return
    }
    if(!inside(s.to)){script[h]=null;return}
    if(s.kind==='watch'){if(walk(b,s,dt,1.7))b.heading+=turn(b.heading,s.face+.22*sin(s.t*.8))*(1-Math.exp(-dt*5));return}
    if(s.wait>0){
      // He stands, looks this way and that, and wonders.
      s.wait-=dt;b.speed=b.pace=0;const p=s.stops[s.at],e=acts[s.to],c=spot(e);
      if(!s.asked){s.asked=true;w.emit('nook-ask',{h,found:false});w.tell(3,no(h),0)}
      const away=atan2(b.x-c.x,b.z-c.z);
      b.heading+=turn(b.heading,p.blind?s.wait>.55?away+.5*sin(s.t*2.4):away+PI:s.base+.9*sin(s.t*2.6))*(1-Math.exp(-dt*(p.blind&&s.wait<.55?14:5)));
      if(p.blind&&s.wait<.55&&!s.told){s.told=true;w.emit('nook-ask',{h,found:true});w.tell(3,no(h),1)}
      if(s.wait<=0){
        s.asked=false;s.at++;
        if(s.at>=s.stops.length){const how=draw(),v=s.to;script[h]=null;if(find(h,v,how))w.tell(1,no(h),no(v),how);return}
        s.way=path(b,s.stops[s.at])
      }
      return
    }
    if(walk(b,s,dt,1.55)){s.wait=s.stops[s.at].blind?1.9:1.15;s.base=b.heading}
  }
  function friends(dt){
    quiet=max(0,quiet-dt);soon-=dt;
    for(const h of heroes)if(script[h])play(h,dt);
    // Somebody who is played has hidden: a friend begins to look, if no other player is about.
    for(const v of heroes){
      const e=acts[v];if(!e||!w.live(v)||!inside(v)||e.t<(e.late||.7)||heroes.some(h=>script[h]&&script[h].kind==='seek'&&script[h].to===v))continue;
      const c=spot(e),there=e.phase==='stay'&&e.t>1,team=heroes.filter(h=>(idle(h)||there&&script[h]&&script[h].kind==='watch'&&led(h))&&gap(w.body(h),c)<9).sort((p,q)=>gap(w.body(p),c)-gap(w.body(q),c));
      if(!team.length){e.late=e.t+.3;continue}
      // Another player is near: the joke is his.
      const joke=there&&quiet<=0&&!heroes.some(h=>h!==v&&w.live(h)&&w.here(h)&&!acts[h]&&gap(w.body(h),c)<4.5);
      if(joke){
        // He looks for him. Or, now and then, he creeps in as well: two noses side by side.
        const h=team[0],slot=who(e.n,h)?free(e.n,h):-1,go=slot>=0&&dice()<.28&&path(w.body(h),list[e.n].spots[slot]);
        if(go&&go.length){quiet=8;script[h]={kind:'hide',n:e.n,slot,way:go,to:v,t:0}}else{quiet=11;seek(h,v)}
      }
      for(const h of team)if(!script[h])watch(h,v);
      e.late=e.phase==='in'?.01:e.t+(e.t<1?1.05-e.t:1.5)
    }
    // And now and then one of them hides himself, where the player can see it.
    if(soon<=0){
      const me=w.me();soon=6;
      if(me&&!acts[me]&&!finds[me]&&!way&&!w.busy()&&!heroes.some(h=>acts[h]||script[h])){
        const c=w.body(me),h=heroes.filter(q=>idle(q)&&gap(w.body(q),c)<6).sort((p,q)=>gap(w.body(q),c)-gap(w.body(p),c))[0];
        if(h&&hide(h))soon=60+dice()*30
      }
    }
  }

  // ---- Every frame. `dt` 0 while my screen is on pause: then only the others go on.
  function tick(dt){
    if(!(dt>0))return;
    time+=dt;rest=max(0,rest-dt);
    const me=w.me();
    if(way)me?approach(dt):way=null;
    // The front door, the wash, a prank that was on its way: whatever wants me, gets me at once.
    if(me&&(acts[me]||finds[me])&&w.busy())drop(me);
    for(const h of heroes){
      const b=w.here(h)&&w.body(h);
      if(!b){acts[h]=finds[h]=script[h]=null;delete fades[h];seen[h]=0;continue}
      seen[h]=(seen[h]||0)+dt;const mine=w.mine(h);
      if(!mine)read(h,b.nook||0);
      const e=acts[h],g=finds[h],p=e&&spot(e);
      if(e){
        e.t+=dt;e.stir=max(0,e.stir-dt/.75);e.knock=max(0,e.knock-dt/.42);e.peep=max(0,e.peep-dt);
        e.wig+=((e.stir>.05?e.to:0)-e.wig)*(1-Math.exp(-dt*9));
        const mate=heroes.filter(q=>q!==h&&acts[q]&&acts[q].n===e.n&&(acts[q].phase==='stay'||acts[q].phase==='in'&&acts[q].t>1.2))[0]||'',two=!!mate,out=e.phase==='stay'&&(two||e.peep>0)&&!e.going?1:0;
        e.two=two;if(two)e.mate=mate;e.peek=clamp(e.peek+(out>e.peek?dt:e.going?-dt*2.4:-dt)/.85,0,1);if(e.going&&e.phase==='stay'&&e.peek<=.06)leave(h);
        const by=e.phase==='stay'&&heroes.some(q=>q!==h&&w.here(q)&&!acts[q]&&gap(w.body(q),p)<1.5);e.near+=((by?1:0)-e.near)*(1-Math.exp(-dt*4));
        // Is somebody looking for him? The lens steps back then.
        const eyes=e.phase!=='in'&&heroes.some(q=>q!==h&&w.here(q)&&!acts[q]&&gap(w.body(q),p)<3.4);e.crowd+=((eyes?1:0)-e.crowd)*(1-Math.exp(-dt*1.6));
        const high=eyes&&h!=='girl'&&w.here('girl')&&!acts.girl&&gap(w.body('girl'),p)<2;e.tower+=((high?1:0)-e.tower)*(1-Math.exp(-dt*2.2));
        // His voice: everything over him hops.
        const loud=h==='girl'?b.wave>.9:b.bark>.3;if(loud&&!barked[h]&&e.phase==='stay'){e.knock=1;w.emit('nook-voice',{h,n:e.n})}barked[h]=loud;
        if(mine){
          // Two who came at the same moment: the first in the row keeps the place.
          if(e.phase!=='out'&&e.phase!=='found')for(const q of heroes)if(q!==h&&no(q)<no(h)&&acts[q]&&acts[q].n===e.n&&acts[q].slot===e.slot&&acts[q].phase!=='out'){const s=free(e.n,h);if(s<0)leave(h);else e.slot=s}
          const o=spot(e);
          if(gap(b,o)>.45&&h!==me){drop(h)}
          else{b.x=o.x;b.z=o.z;b.speed=0;if(h!==me)b.pace=0;b.heading=e.phase==='in'&&e.t<.5?b.heading+turn(b.heading,o.h)*(1-Math.exp(-dt*12)):o.h+PI}
          if(e.left&&e.phase==='stay'&&!kept(h)&&(e.left-=dt)<=0&&(e.near<.4||e.mate||e.left<-8))leave(h);
          // The game waits for him elsewhere: at the balloon, the guitar, the tub.
          if(h!==me&&!w.live(h)&&e.phase==='stay'&&w.taken(h)&&!kept(h))leave(h);
          // Who has crept in to somebody does not stay there alone.
          if(h!==me&&e.left>.8&&e.mate&&!e.two&&e.phase==='stay'&&!kept(h))e.left=.8;
          // A friend who has hidden cannot keep still: a rustle, for whoever has not seen the tail.
          if(h!==me&&e.left&&e.phase==='stay'&&(e.itch-=dt)<0){e.itch=3+dice()*2.5;poke(e,dice()<.5?-1:1,true)}
          // A friend who hid with me has no player any more, or I have become somebody else.
          if(h!==me&&!w.live(h)&&!e.left&&e.phase==='stay'&&!kept(h))e.left=2.5;
          b.nook=inside(h)?code(e):0
        }else if(gap(b,p)>(e.phase==='in'&&e.t<.7?1.3:.6))drop(h);
        cues(h,e)
      }else if(mine&&b.nook)b.nook=0;
      if(acts[h]&&e){
        if(e.phase==='in'&&e.t>=dur(e.n,'in',h)){e.phase='stay';e.t=0;e.cue=0}
        else if(e.phase==='out'&&e.t>=dur(e.n,'out',h)*(e.boo?.62:1)){acts[h]=null;if(h===me){rest=2.2;held=0}if(e.boo&&w.here(e.boo)&&gap(w.body(e.boo),p)<1.7)w.film('boo',h,e.boo)}
        else if(e.phase==='found'&&e.t>=long(e)){acts[h]=null;if(h===me)rest=5;finale(e)}
      }
      if(g){
        g.t+=dt;if(mine){b.speed=0;if(h!==me)b.pace=0;b.heading+=turn(b.heading,g.heading)*(1-Math.exp(-dt*12))}
        if(!acts[g.to]||acts[g.to].by!==h||gap(b,g)>.5)g.t>=long(g)-.06?finds[h]=null:drop(h);
        else if(g.t>=long(acts[g.to]))finds[h]=null
      }
      const q=fades[h];if(q&&(q.k-=dt/.24)<=0)delete fades[h]
    }
    friends(dt)
  }
  // What is heard and seen in the middle of a film.
  function cues(h,e){
    const c=list[e.n].cues,all=typeof c==='function'?c(h):c||[];let i=0;
    for(const [phase,at,sound,gain,burst,where] of all)if(phase===e.phase){if(i===e.cue&&e.t>=at){e.cue++;if(e.t<at+.5)w.emit('nook-cue',{h,n:e.n,sound,gain:gain||1,burst,where})}i++}
    if(e.phase==='found'){const k=[.4,.8,plop,plop+.42];while(e.cue<4&&e.t>=k[e.cue]){const n=e.cue++;w.emit('nook-tug',{h,by:e.by,n:e.n,step:n})}
      if(e.how===1&&e.cue>3&&e.cue<6&&e.t>=tug+(e.cue===4?.38:1.0)){w.emit('nook-tug',{h:e.cue===4?h:e.by,by:e.by,n:e.n,step:e.cue});e.cue++}}
  }

  // ---- How he is drawn: his place, his pose. Null: he is as always.
  function look(h){
    const e=acts[h],g=finds[h],x=e||g?null:fades[h];if(!e&&!g&&!x)return null;
    const s=e||g||x.e,q=looks[h],b=w.body(h),{o,f}=q;if(!b)return null;
    // Carried off to another place this very moment, by a door or a new game: nothing stays behind.
    if(gap(b,e||x&&!x.find?spot(s):s)>1.3)return null;
    for(const k in calm)if(k!=='touch')o[k]=calm[k];for(const k in plain)f[k]=0;Object.assign(q.cats,cats);
    q.h=h;q.girl=h==='girl';q.dog=h==='dog';q.red=h==='red';q.cat=h==='cat'||q.red;q.tail=null;q.lift=q.rattle=q.toes=q.ground=0;q.shade=1;q.time=time;q.nook=list[s.n];q.n=s.n;q.slot=s.slot;q.found=0;q.k=x?smooth(x.k):1;
    const p=spot(s);
    if(e||x&&!x.find){
      q.two=!!s.two;q.mate=s.mate||'';q.peek=s.peek;q.wig=s.wig;q.stir=s.stir;q.knock=s.knock;q.near=s.near;q.crowd=s.crowd;q.tower=s.tower;q.how=s.how;q.phase=s.phase;q.t=s.t;q.boo=!!s.boo;
      q.x=p.x;q.z=p.z;q.heading=p.h;
      if(s.phase==='found'){
        // Two tugs, and he flies out, faster than ever by himself.
        const back=dur(s.n,'out',h);q.T=back;
        if(s.t<plop){q.phase='stay';q.t=9;q.stir=max(q.stir,.75);q.found=smooth(s.t/.3);q.peek=s.peek*(1-smooth(s.t/.4))}
        else{q.phase='out';q.t=min(back,(s.t-plop)/(tug-plop)*back);q.found=1}
        q.whole=s.t;q.by=s.by
      }else q.T=s.phase==='stay'?1:dur(s.n,s.phase,h);
      f.k=1;list[s.n].pose(q,o,f);
      if(s.phase==='in')f.k=smooth(s.t/.14);else if(q.phase==='out')f.k=smooth((q.T-q.t)/.16);
      if(s.phase==='found'&&s.how===1&&s.t>tug){const g=finds[s.by];f.k=1;if(g)o.yaw+=turn(p.h+PI,atan2(g.x-p.x,g.z-p.z))*smooth((s.t-tug)/.3);sneezes(h,s.t-tug,0,o,f)}
    }else{
      const at=list[s.n].grab(looks[s.to]),c=point(p,at[0],at[1]),dx=c.x-s.x,dz=c.z-s.z,k=s.heading;
      q.phase='find';q.t=s.t;q.T=tug;q.x=s.x;q.z=s.z;q.heading=k;
      f.k=min(smooth(s.t/.14),smooth((tug-s.t)/.16));
      reach.x=dx*cos(k)-dz*sin(k);reach.z=dx*sin(k)+dz*cos(k);reach.y=at[2];(list[s.n].finder||finder)(h,s.t,reach,o,f);
      if(s.how===1&&s.t>tug){f.k=smooth((long(s)-s.t)/.16);sneezes(h,s.t-tug,.62,o,f)}
    }
    // Taken away in the middle: back to where the body is.
    if(q.k<1){q.x=b.x+(q.x-b.x)*q.k;q.z=b.z+(q.z-b.z)*q.k;q.heading=b.heading+turn(b.heading,q.heading)*q.k;for(const n of ['f','side','y','yaw','pitch','roll'])o[n]*=q.k;f.k*=q.k;q.lift*=q.k}
    return q
  }
  const reach={x:0,y:0,z:0};
  // One of them, and it is catching.
  function sneezes(h,t,from,o,f){f.k*=smooth(t/.12);if(t>from){achoo(h,t-from,o,f);const b=bump(t,from+.4,from+.7);o.y+=.05*b;o.f-=.06*b}f.laugh=max(f.laugh,.8*smooth((t-from-.8)/.2)*(h==='girl'?1:0));f.wag=1}

  // ---- From another player, see `signs` in crew.js
  function hear(kind,a,b,c=0){
    const h=heroes[a],to=heroes[b];if(!h||!w.here(h))return;
    if(kind===1){if(to&&kinds[c])find(h,to,c)}
    else if(kind===2){if(inside(h)&&to)leave(h,to);else if(acts[h]&&acts[h].phase==='out')acts[h].boo=to||''}
    else if(kind===3)w.emit('nook-ask',{h,found:!!b})
  }
  // A finger on the page: on something that sticks out, or on the nook itself. `hit(x,y,z,r)`
  // says whether the finger is there.
  function tap(hit,only){
    const me=w.me(),e=me&&acts[me];
    if(e){
      const p=list[e.n].finger||[];
      if(e.phase==='stay'){if(p.some(q=>hit(q[0],q[1],q[2],q[3])))knock();else leave(me)}
      return true
    }
    if(finds[me])return true;
    if(!able())return false;
    for(const h of heroes)if(h!==me&&acts[h]&&acts[h].phase==='stay'&&w.here(h)&&looks[h].h){
      // He may have been told of in this very moment and not been drawn yet.
      const p=spot(acts[h]),g=list[acts[h].n].grab(looks[h]),c=point(p,g[0]-.1,g[1]);
      if(gap(w.body(me),p)<6&&hit(c.x,g[2],c.z,.26)){lit.free();return seize(h)}
    }
    if(only)return false;
    for(let n=0;n<list.length;n++)if(who(n,me)&&list[n].room===w.room()&&(list[n].finger||[]).some(q=>hit(q[0],q[1],q[2],q[3]))){const s=free(n,me);if(s>=0){lit.free();return set(n,s)}}
    return false
  }
  // The stick, a finger on the ground or on the map: no more creeping up to it, and out of it.
  function call(){if(way){way=null}}
  function go(){const me=w.me();way=null;if(me&&inside(me))leave(me)}
  function reset(){
    left={time,list:heroes.filter(inside).map(h=>acts[h])};
    for(const h of heroes){acts[h]=finds[h]=script[h]=null;seen[h]=0;delete fades[h];barked[h]=false}
    way=null;held=rest=quiet=0;armed=false;soon=max(soon,25);prank=null
  }
  // The same flat, only I am somebody else now: whoever was inside creeps out.
  function again(){
    if(left&&time-left.time<.6)for(const e of left.list)if(w.here(e.h)){acts[e.h]=e;e.phase='stay';leave(e.h);seen[e.h]=9}
    left=null
  }
  return {tick,look,offer,button,press,use,steer,knock,hear,tap,call,go,reset,again,enter,leave,find,seek,
    // For home/hide.js: what is near me, a free place, off to it (for so many seconds), pull him out, a rustle, «?» and «!».
    near,free,set,who,beside:(v,h)=>inside(v)?beside(acts[v],h):null,pull(h,v){const how=draw();if(!find(h,v,how))return false;w.tell(1,no(h),no(v),how);return true},
    stir(h,to){if(inside(h))poke(acts[h],to,true)},ask(h,found){w.emit('nook-ask',{h,found});w.tell(3,no(h),+found)},
    // Whom I lead just now: home-crew.js keeps its hands off him.
    held:b=>heroes.some(h=>(acts[h]||finds[h]||script[h])&&w.here(h)&&w.body(h)===b),
    inside,pose:h=>looks[h].h&&(acts[h]||fades[h])?looks[h]:null,busy:()=>{const me=w.me();return !!me&&(!!acts[me]||!!finds[me])},
    // I am in one and not on my way out of it.
    stays:()=>{const me=w.me();return !!me&&inside(me)},coming:()=>!!way,act:h=>acts[h]||finds[h]||null,script:h=>script[h],
    // Whom the lens has to look at: my hero in his nook, or whom he pulls out.
    view(){const me=w.me(),e=me&&(acts[me]||finds[me]);return e?acts[me]?looks[me]:looks[e.to]:null},
    list,soon(v){if(v!==undefined)soon=v;return soon},cards:()=>kinds,shown:()=>shown,time:()=>time}
}
