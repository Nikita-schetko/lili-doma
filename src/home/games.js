// The later games of the flat, see rules.js: the same contract as in the yard, all its answers are
// described at the head of src/yard/games.js. No page, no three, no sound: Node plays it, see
// tests/home-games.mjs. The page around it is play.js. What is different here:
//
// `make({w,nav,season,random,keep,rounds,tickets,pro,emit,tell,taken,bodyOf,heroOf})`. `w` plays the part of `walk`:
//   me() / who     my hero: 'girl','dog','cat','red'
//   body(h)        his body {x,y,z,heading,speed,pace,floor,air,v,…}, all of it may be written. NULL for whoever
//                  is not there: Lili alone at home has nobody. Ask here(h) first
//   here(h) live(h)  he is in the flat; somebody plays him
//   lead()         the body of my hero
//   away(b)        another player moves him, hands off. alone(b): a friend whom nobody plays and I lead
//   other(b)       a nook, a prank, the front door or the bath has him just now: wait, or take somebody else
//   given(b)       a scene (mine or an aide) has him
//   nav, time, random, room() id of my room, roomOf(p), hold {on,t}
//   kit            {go,step,face,rest,ease,wait,bring,look,mime}, the steps of walk.kit, for every body I move
//   play(scene,{with,soft,name})   a scene of my own hero: function*(k). `with`: friends who take part too. `soft`:
//                  a push on the stick calls it off. A scene that is broken off runs its `finally`
//   stop() busy()  break it off; is there one
//   aide.start(scene,hero,{name}) .busy(hero) .stop(hero)   the same for a free friend, my own stick stays free
//   send(p,then)   my hero runs there by himself, any other wish of the player calls it off
//   film(kind,a,b,x)  a prank of antics.js for all to see
//   leap(b)        he jumps, if he stands
//   mime(b,{…}|null)  a quiet pose, only on this screen
// An object of a game may have as well:
//   gone(h)        nobody plays this hero any more: his player has left, or become somebody else, perhaps without
//                  a last word. His body may be null now, or mine to lead: take him off whatever he sat on
//   speed()        a factor for the pace of my own hero while the stick leads him
//   steer(a,f,dt)  true: the game wants the raw stick itself, my hero stays where the game puts him
//   whisper()      the yellow button although my hero sits in a nook: an offer with `hold`, or null
//   nooks()        true: in the middle of this round the hiding places of nooks.js are open. They are `w.nooks`,
//                  null in a test without them. The pink button only leads out of them then
//   full()         my hero has something of mine in his mouth or his hands: no toy of the flat besides
//   keeps(h)       a friend whom the game leads stays in his nook until the game calls nooks.leave(h)
//   secret(b)      nobody may read on the screen where he is: not on the map, and nobody is led to him
// An offer counts only in the room where I am, unless it is `far:true` or less than .9 m away.
// `has(body)` of my own hero: stick, taps, nooks, toys and pranks keep their hands off him, nothing pulls him to
// the ground: put him where you want, and in release() let go of him where one can stand.
import {makeRounds,heroes} from '../rounds.js';
import {freely} from '../tickets.js';
import {amateur} from '../pro.js';
import {prepareJump,leapStep,settle} from '../leap.js';
import {turn,clamp} from '../navigation.js';
import {steady} from '../yard/steady.js';
import {rules} from './rules.js';
// The place in this list goes over the network, that of rules.js after the rounds.
export const list=[['rounds',()=>({})]].concat(rules);
const {hypot,sin,cos,min,max,atan2,exp}=Math,none=[],run=2.42,ground=.018;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),ease=(dt,k)=>1-exp(-dt*k),puss=h=>h==='cat'||h==='red';

// `host` is the flat: {me,body,here,live,mine,other(h),free(),nav,room,roomOf,go(p),halt(),film,nooks?}.
export function makeHomeGames({host,season='winter',random=Math.random,keep,emit=()=>{},tell=()=>{},games=list,tickets=freely,pro=amateur,shut=()=>false}){
  const {nav}=host,me=()=>host.me(),bodyOf=h=>h?host.body(h):null,heroOf=b=>b?heroes.find(h=>host.body(h)===b)||'':'',lead=()=>bodyOf(me());
  let touched=null,time=0,script=null,inside=null,order=null,insist=0,eased=true,grip=null;
  const aides={},motors={};for(const h of heroes)motors[h]={way:[],goal:null,refresh:0,stuck:0,pace:0,moved:false,at:-9};
  const given=h=>!!script&&script.list.indexOf(h)>=0||!!aides[h];

  // ---- Moving about. Only bodies that are mine, and that nothing stronger has.
  const away=b=>!b||!host.mine(heroOf(b)),other=b=>host.other(heroOf(b)),deaf=b=>away(b)||other(b);
  function motor(b){const m=motors[heroOf(b)];if(time-m.at>.12){m.way=[];m.goal=null;m.stuck=0;m.pace=b.pace||0}m.at=time;return m}
  const show=(b,m)=>{b.pace=m.pace;b.speed=clamp(m.pace/run,0,1)};
  function face(b,p,dt,k=11){if(!deaf(b))b.heading+=turn(b.heading,atan2(p.x-b.x,p.z-b.z))*ease(dt,k)}
  function step(b,x,z,speed,dt){
    if(deaf(b))return;
    const m=motor(b),n=hypot(x,z);m.moved=true;
    m.pace+=((n>1e-5?speed:0)-m.pace)*ease(dt,speed>m.pace?9:14);
    if(n>1e-5){
      b.heading+=turn(b.heading,atan2(x,z))*ease(dt,15);
      const d=min(m.pace*dt,n>1?Infinity:n),ox=b.x,oz=b.z;
      b.floor=nav.move(b,x/n*d,z/n*d);clear(b,.2);
      // Over the edge of a sofa he falls, he does not blink down.
      if(!b.air){if(b.floor<b.y-.05){b.air=true;b.v=0}else b.y=b.floor}
      const went=hypot(b.x-ox,b.z-oz);m.stuck=went<d*.2?m.stuck+dt:0;if(went<d*.2)m.pace*=1-ease(dt,20)
    }
    show(b,m)
  }
  function rest(b,dt){if(deaf(b))return;const m=motor(b);m.pace+=-m.pace*ease(dt,14);if(m.pace<.02)m.pace=0;m.stuck=0;show(b,m)}
  // True on arrival, or when there is no way any closer.
  function go(b,goal,speed,dt,near=.09){
    if(away(b))return true;if(other(b))return false;
    const m=motor(b),d=gap(b,goal);let planned=false;m.refresh-=dt;
    if(d<=near){m.way=[];m.goal=null;rest(b,dt);return true}
    if(m.stuck>.55){m.stuck=0;m.way=[];m.goal=null;if(d<near+.6)return true}
    if(!m.goal||m.refresh<=0&&gap(goal,m.goal)>.12){
      m.goal={x:goal.x,z:goal.z};m.refresh=.3;m.way=nav.path(b,[goal]);planned=true;
      const end=m.way[m.way.length-1];if((!end||gap(end,goal)>.02)&&nav.valid(goal.x,goal.z,.252))m.way.push(m.goal)
    }
    while(m.way.length&&gap(m.way[0],b)<.07)m.way.shift();
    if(!m.way.length){m.goal=null;rest(b,dt);return planned||d<near+.45}
    const q=m.way[0];step(b,q.x-b.x,q.z-b.z,m.way.length===1?min(speed,.5+d*3.4):speed,dt);return false
  }
  // In the air: the same leap as that of the player, with the paws of a cat or those of Lili.
  function fall(b,dt){leapStep(b,b,dt,puss(heroOf(b)));b.floor=nav.move(b,0,0);settle(b,b)}
  const leap=b=>!deaf(b)&&prepareJump(b,puss(heroOf(b)));

  // ---- Quiet poses, as in walk.js: they come and go softly and lie in `body.quiet`. `spots`: the same list as there.
  const poses={},spots=/^([aprlguv][xyz]|h[xyzhd]|hip[yz]|toe|groom(Side|At))$/;
  function mime(b,numbers){const h=heroOf(b);if(!h)return;let q=poses[h];if(!q){if(!numbers)return;q=poses[h]={want:null,k:0,now:{}}}q.want=numbers}
  function easePoses(dt){
    for(const h in poses){
      const q=poses[h],b=bodyOf(h),w=b&&host.mine(h)?q.want:null,e=ease(dt,9);
      if(!w&&!q.k)continue;
      q.k+=((w?1:0)-q.k)*e;
      if(!b||!w&&q.k<.03||!host.mine(h)){q.k=0;if(b&&b.quiet===q.now)b.quiet=null;q.now={};continue}
      const swift=ease(dt,26);
      for(const n in w||q.now){
        const place=spots.test(n)&&!/^h[xyz]$/.test(n),v=w?w[n]:place?q.now[n]:0,was=q.now[n];
        q.now[n]=was===undefined?place?v:v*e:was+(v-was)*(place?swift:e)
      }
      if(w)for(const n in q.now)if(w[n]===undefined)q.now[n]*=1-e;
      q.now.k=q.k;b.quiet=q.now
    }
  }

  // ---- Scenes: generators, every `yield` waits for the next step and gets its dt.
  function* wait(seconds,each){for(let t=0;t<seconds;){const dt=yield;t+=dt;if(each)each(min(1,t/seconds),dt)}}
  function* bring(b,goal,speed=2,near=.09,limit=14){
    motors[heroOf(b)].goal=null;
    for(let t=0;t<limit;){const dt=yield;t+=dt;if(go(b,typeof goal==='function'?goal():goal,speed,dt,near))return true}
    return false
  }
  function* look(b,p,seconds=.22){yield* wait(seconds,(u,dt)=>face(b,p,dt,18))}
  const kit={wait,bring,look,face,step,go,rest,ease,mime,leap,soft(on){if(inside)inside.soft=!!on}};
  function begin(scene,hs,opts){
    const r={list:hs,name:opts.name||'scene',soft:!!opts.soft,gen:null,dead:false,t:0};
    r.gen=scene(kit);return r
  }
  function play(scene,opts={}){
    const h=me();if(script||!h||!host.free())return false;
    const more=(opts.with||none).filter(q=>q!==h&&host.here(q)&&host.mine(q)&&!host.other(q));
    for(const q of more)if(aides[q])dismiss(q);
    order=null;host.halt();insist=0;eased=false;script=begin(scene,[h].concat(more),opts);advance(script,0);return true
  }
  // One step of a run. It may break itself off in the middle of it.
  function advance(r,dt){
    const was=inside;inside=r;let done;
    try{done=r.gen.next(dt).done}finally{inside=was}
    if(r.dead)r.gen.return();
    if(done||r.dead){for(const h of r.list){motors[h].way=[];motors[h].goal=null}if(r===script)script=null;for(const h in aides)if(aides[h]===r)delete aides[h]}
  }
  function end(r){
    if(!r)return;if(inside===r){r.dead=true;return}
    if(r===script)script=null;for(const h in aides)if(aides[h]===r)delete aides[h];
    r.gen.return();for(const h of r.list){motors[h].way=[];motors[h].goal=null;const b=bodyOf(h);if(b)mime(b,null)}
  }
  const dismiss=h=>{if(h)end(aides[h]);else for(const q of heroes)end(aides[q])};
  const aide={
    start(scene,h,opts={}){
      const b=bodyOf(h);if(!b||!host.here(h)||away(b)||h===me()||host.other(h)||given(h)||all.some(g=>g.has&&g.has(b)))return false;
      const r=aides[h]=begin(scene,[h],opts);advance(r,0);return true
    },
    busy:h=>h?!!aides[h]:heroes.some(q=>!!aides[q]),stop:dismiss,name:h=>aides[h]?aides[h].name:''
  };

  // ---- My hero runs there by himself: the page finds the way, as for a finger on the floor.
  function send(p,then){if(script)end(script);if(!lead())return false;order={x:p.x,z:p.z,then,t:0,asked:0,still:0};return true}
  function approach(dt){
    const b=lead(),q=order;if(!b||!host.free()){order=null;return}
    q.t+=dt;q.asked-=dt;const d=gap(b,q);
    if(d<.09&&!b.air){order=null;host.halt();if(q.then)q.then();return}
    q.still=b.speed>.05||b.air?0:q.still+dt;
    if(q.asked<=0&&(q.still>.25||q.t<=dt)){q.asked=.8;host.go({x:q.x,z:q.z,stance:nav.valid(q.x,q.z,.252)})}
    // Somebody stands on that very spot, or it lies in a sofa: near enough.
    if(q.still>1.2||q.t>16){order=null;host.halt();if(d<.7&&q.then)q.then()}
  }
  function stop(){order=null;grip=null;hold.on=false;insist=0;end(script);for(const g of all)if(g.release)g.release()}

  // ---- What the games get
  const hold={on:false,t:0};
  const w={me,get who(){return me()},body:bodyOf,here:h=>host.here(h),live:h=>host.live(h),lead,away,other,given:b=>given(heroOf(b)),
    alone:b=>!!b&&b!==lead()&&host.mine(heroOf(b))&&host.here(heroOf(b)),
    nav,get time(){return time},random,room:()=>host.room(),roomOf:p=>host.roomOf(p),hold,kit,mime,leap,play,stop,busy:()=>!!script,aide,send,
    nooks:host.nooks||null,ordered:()=>order,film:(kind,a,b='',x=0)=>host.film(kind,a,b,x)};
  // Two games may each want to know of the other whether it has him: whoever is asking is not asked back.
  const asking=games.map(()=>false),seat=games.findIndex(g=>g[0]==='rounds');
  function taken(i,b){
    const h=heroOf(b);if(!h||given(h)||host.other(h))return true;
    const r=rounds.now();if(r&&all[i].name!==r.name&&rounds.drafted(h))return true;
    const was=asking[i];asking[i]=true;try{return all.some((g,k)=>!asking[k]&&g.has&&g.has(b))}finally{asking[i]=was}
  }
  const rounds=makeRounds({tickets,emit:(what,d)=>emit(Object.assign({},d,{game:'rounds',what})),tell:(...v)=>{if(seat>=0)tell(seat,...v)},
    w:{me,here:h=>host.here(h),live:h=>host.live(h),mine:h=>host.mine(h),season:()=>season,random,stop(){if(script||order||busy())stop()}}});
  // Behind its door, see calendar.js: it keeps its place, says nothing and hears nothing.
  const all=games.map(([name,make],i)=>shut(name)?{name,shut:true}:Object.assign({name},make({w,nav,season,random,keep,rounds,tickets,pro,bodyOf,heroOf,taken:b=>taken(i,b),
    emit:(what,d)=>emit(Object.assign({},d,{game:name,what})),tell:(...v)=>tell(i,...v)})));
  for(const g of all)if(g.round)rounds.add(g.name,g.round);
  // As in the yard: a new page of his knows nothing of what he did here, and one that has slept is asked (word 4).
  let asked='',answered=-9;
  function greet(h){for(const g of all){if(g.gone)g.gone(h);if(g.greet)g.greet(h)}if(seat>=0&&heroes.indexOf(h)>=0)tell(seat,4,heroes.indexOf(h));answered=time}
  function hearRounds(h,kind,...v){if(kind!==4)rounds.hear(h,kind,...v);else if(heroes[v[0]]===me()&&time-answered>1)asked=h}
  if(seat>=0)all[seat]=Object.assign(all[seat],{hear:hearRounds,greet:rounds.greet,tick(dt){if(asked){const h=asked;asked='';answered=time;for(const g of all)if(g.greet)g.greet(h)}rounds.tick(dt)},offers(b){
    const r=rounds.now();if(!r)return none;
    if(rounds.open())return [{id:'round-join',label:'Играю!',icon:r.card.icon,at:b,range:9,bias:-60,hop:2,soon:true,tap:rounds.join}];
    return r.at===0&&r.boss()&&r.t>1.5&&r.players().length>=r.card.min?[{id:'round-go',label:'Начали!',icon:r.card.icon,at:b,range:9,bias:-60,soon:true,tap:()=>r.next()}]:none
  }});
  const only=()=>rounds.only(),sole=(g,name)=>!name||g.name===name||g.name==='rounds';
  const first=(f,...v)=>{for(const g of all)if(g[f]){const q=g[f](...v);if(q)return q}return null},any=(f,...v)=>all.some(g=>g[f]&&g[f](...v));
  const busy=()=>any('busy'),hasBody=b=>!!b&&any('has',b),drafted=h=>rounds.drafted(h),amid=()=>!!script||busy();
  // My hero is not led by the stick just now.
  const drives=()=>!!script||hasBody(lead());

  // ---- The yellow button. Many games stand close to each other in a flat, and there is one button. One rule for all of them:
  // first what one stands at (`at`, `bias`), of two such things the one he looks at (`look`, where the thing itself is, if one
  // stands beside it); and whoever stands there for WEARY seconds and does not want it gets the next one, round and round.
  // A few steps, or a press, and it begins anew.
  const WEARY=8;let stock=[],spot=null,shown1='',since=0,asked1=-9,passed={};
  const gaze=(b,p)=>{const l=gap(b,p);return l<.12?0:.15*min(1,l/.5)*(1-cos(turn(b.heading,atan2(p.x-b.x,p.z-b.z))))};
  function weary(b,list){
    const best=list[0];if(!best||best.bias<=-9||b.speed>.05||!spot||gap(b,spot)>.6||time-asked1>1){spot={x:b.x,z:b.z};passed={};shown1=best?best.id:'';since=asked1=time;return best||null}
    asked1=time;if(best.id!==shown1){shown1=best.id;since=time}
    if(time-since<WEARY||hold.on||list.length<2)return best;
    passed[best.id]=(passed[best.id]||0)+1;for(const o of list)if(o.id===best.id)o.score+=3;list.sort((p,q)=>p.score-q.score);shown1=list[0].id;since=time;return list[0]
  }
  function action(){
    stock=[];const b=lead();if(!b)return null;
    const soft=first('whisper');if(soft)return soft;
    // In the middle of a game that has no button of its own just now, a call of the others is one.
    if(amid())return first('prompt')||(rounds.open()?all[seat].offers(b)[0]:null);
    if(!host.free())return null;
    // Who waits for a round to begin is not sent to bed or after a slipper meanwhile.
    const name=only()||(rounds.now()&&!rounds.open()&&rounds.now().at===0&&rounds.now().in(me())?'rounds':''),room=host.room();
    for(const g of all)if(g.offers&&sole(g,name))for(const o of g.offers(b)||none){
      // On the way to what the window has sent him to, the jokes along the road keep quiet: a child would press them.
      // What he has in his hands or his part in a round has a very low `bias` and stays.
      if(order&&!(o.bias<=-9))continue;
      const d=gap(b,o.at);if(d<=o.range&&(o.far||d<.9||host.roomOf(o.at)===room))stock.push(Object.assign({},o,{score:d+(o.bias||0)+(o.bias<=-9?0:gaze(b,o.look||o.at)+3*(passed[o.id]||0))}))
    }
    return weary(b,stock.sort((p,q)=>p.score-q.score))
  }
  function act(o){
    if(!o)return false;spot=null;
    if(o.tap){o.tap();return true}
    if(o.hold){if(o.hold.down)o.hold.down();if(o.hold.up)o.hold.up(0);return true}
    return o.scene?play(o.scene,{soft:o.soft,name:o.id}):false
  }
  const lit=steady(()=>time,{ripe:()=>{const b=lead();return b&&b.speed>.12?0:1.1},there:o=>stock.some(q=>q.id===o.id)});
  const button=()=>lit.show(action(),me()+(script?'?':'')+(busy()?'!':'')+only());
  const press=()=>act(lit.press(action()));
  function grab(on){
    if(on){const o=grip?null:button();if(!o||!o.hold)return !!grip;grip=o.hold;spot=null;hold.on=true;hold.t=0;if(grip.down)grip.down();return true}
    const g=grip;if(!g)return false;grip=null;hold.on=false;if(g.up)g.up(hold.t);return true
  }
  // Round things of a game on the floor: whoever walks into one is led round it.
  function clear(p,r=0){
    for(const g of all||none)if(g.lumps)for(const q of g.lumps()||none){
      const x=p.x-q.x,z=p.z-q.z,l=hypot(x,z)||1e-3,d=min(q.r+r-l,.09);if(d<=0)continue;
      const s=x*cos(p.heading)-z*sin(p.heading)>=0?-.35:.35,ox=p.x,oz=p.z;p.x+=(x/l+z/l*s)*d;p.z+=(z/l-x/l*s)*d;
      if(p.y<.1&&!nav.valid(p.x,p.z,.25)){p.x=ox;p.z=oz}
    }
  }

  // ---- Every small step. `input`: {x,z} where the stick leads in the flat, {a,f} the raw stick.
  const alive={};
  function tick(dt,input){
    if(!(dt>0))return;
    for(const h of heroes){const on=host.here(h)&&host.live(h);if(alive[h]&&!on)for(const g of all)if(g.gone)g.gone(h);alive[h]=on}
    time+=dt;if(hold.on)hold.t+=dt;
    const push=input?hypot(input.x,input.z):0,b=lead();
    if(order)approach(dt);
    if(push<.2)eased=true;
    // A firm push calls off a scene that may be called off, a thumb that was pushing already gets more time.
    insist=push>.35&&script&&script.soft?insist+dt:0;if(insist>(eased?.3:2.5)){insist=0;end(script)}
    for(const h of heroes){
      const a=bodyOf(h);if(!a||!host.here(h)||away(a)||other(a))continue;
      const m=motors[h],led=h===me()?drives():drafted(h)||given(h)||hasBody(a)||any('keepsOff',a);
      if(led){
        if(a.air||a.windup>0)fall(a,dt);if(!m.moved)rest(a,dt)
      }
      m.moved=false
    }
    if(b&&!drives()&&!b.air&&push>.02)clear(b,.2);
    if(script&&!(b&&b.air&&script.t===0)){script.t+=dt;advance(script,dt)}
    for(const h of heroes){
      const r=aides[h];if(!r)continue;const a=bodyOf(h);
      if(!a||!host.here(h)||away(a)||h===me()||(r.t+=dt)>95){end(r);continue}
      if(other(a)||hasBody(a)||a.air)continue;
      advance(r,dt)
    }
    for(const g of all)if(g.tick)g.tick(dt,push,input);
    easePoses(dt)
  }
  // Everything is over: another hero, the yard, the menu. Everybody back on the floor, no trace left.
  function close(){
    stop();dismiss();rounds.stop('off');
    for(const h of heroes){const b=bodyOf(h);if(!b)continue;b.quiet=null;b.fun=null;b.tilt=b.bank=b.tumble=b.sink=0;if(!away(b)&&!b.air&&b.y>ground+.05){b.floor=nav.move(b,0,0);if(b.y>b.floor+.05){b.air=true;b.v=0}}}
  }
  return {all,w,find:name=>all.filter(g=>g.name===name&&!g.shut)[0]||null,rounds,tick,close,stop,send,
    busy:amid,drives,only,mute:rounds.mute,has:b=>!!b&&(hasBody(b)||!!script&&script.list.indexOf(heroOf(b))>=0),
    // For home-crew.js: 3 a game has him, he may be anywhere, 2 he is led with a speed of his own.
    holds(b){const h=heroOf(b);return !b?0:hasBody(b)||!!script&&script.list.indexOf(h)>=0?3:drafted(h)||!!aides[h]||any('keepsOff',b)?2:0},
    action,button,press,grab,use:()=>{lit.free();return act(action())},
    // The stick or a finger on the floor: no more running to where the game wanted him.
    call(){order=null},ordered:()=>order,
    steer(a,f,dt){if(drives()){any('steer',a,f,dt);return true}return any('steer',a,f,dt)},
    speed:()=>all.reduce((k,g)=>g.speed?k*g.speed():k,1),
    jump:()=>any('jump')||drives(),voice:()=>any('voice',me()),
    tap:(p,px)=>all.some(g=>g.tap&&(!g.busy||g.busy()||g.name===only())&&g.tap(p,px)),
    things(){let out=none;const name=only();for(const g of all)if(g.things&&sole(g,name)){const q=g.things();if(q&&q.length)out=out.concat(q)}return out},
    // What else can be done with the thing in his hands or in this room: small buttons beside the yellow one, two at most.
    extras(){if(!lead()||amid()||!host.free())return none;const b=lead(),name=only();let out=none;for(const g of all)if(g.extras&&sole(g,name)){const q=g.extras(b);if(q&&q.length)out=out.concat(q)}return out.slice(0,2)},
    whisper:()=>first('whisper'),view:()=>first('view'),gauge:()=>first('gauge'),pads:()=>first('pads'),finger(phase,q){if(phase===0)touched=all.find(g=>g.finger&&(!g.busy||g.busy())&&g.finger(0,q))||null;else if(touched){const g=touched;if(phase===2)touched=null;return !!g.finger(phase,q)}return !!touched},nameless:b=>any('nameless',b),secret:b=>any('secret',b),full:()=>any('full'),nooks:()=>any('nooks'),keeps:h=>any('keeps',h),fit:(b,h)=>{for(const g of all)if(g.fit)g.fit(b,h)},
    menu(){
      const on=rounds.open()?rounds.now().name:'';
      const out=rounds.cards.map(c=>({id:'round:'+c.name,game:c.name,title:c.title,icon:c.icon,all:true,ticket:c.name===on?'':c.ticket,off:c.name===on?'':rounds.why(c.name),go:()=>c.name===on?rounds.join():rounds.start(c.name)})).filter(c=>c.off!=='summer'&&c.off!=='winter');
      for(const g of all)if(g.menu)for(const c of g.menu()||none){c.game=g.name;out.push(c)}return out
    },
    greet,
    hear(h,v){const g=all[v[0]];if(g&&g.hear)g.hear(h,...v.slice(1))}}
}
