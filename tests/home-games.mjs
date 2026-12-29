// The socket for the later games of the flat (src/home/games.js), without a page and without a network: a
// toy game and a toy round go through all hands, with four flats whose messages come late, and with Lili alone.
// Who leads whom, scenes that are broken off, a boss who goes, another hero, letting go in the middle.
import assert from 'node:assert/strict';
import {navigation} from '../src/navigation.js';
import {resetJump,settle,leapStep,driveScale,settleTimers} from '../src/leap.js';
import {makeHousehold,paces} from '../src/home-crew.js';
import {makeHomeGames,list} from '../src/home/games.js';
import {rules} from '../src/home/rules.js';
import {roomAt} from '../src/world.js';
import {heroes,signs} from '../src/yard/crew.js';
import {blocks} from './home-floor.mjs';

const nav=navigation(blocks()),{hypot,sin,cos,abs}=Math,gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),roomOf=p=>{const r=roomAt(p.x,p.z);return r?r.id:''};
let seed=+process.env.SEED||31;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
assert.deepEqual(list.map(g=>g[0]),['rounds','bunk','lessons','hall','blocks','tunes','speaker','shelf','cinema','tag','hide','strings','pancakes','den','spa','paint'],'the place in the list goes over the network');
assert.equal(list.length,rules.length+1);

// ---- The toy: a swing in the lounge. One gets on, holds the button, gets off again; a friend is called to look on.
const at={x:-1.2,z:-2.2},spot={x:-1.2,z:-3.6};
const swing=({w,emit,tell,taken,heroOf,keep})=>{
  const g={rider:{},log:[],ended:0};
  const on=()=>!!g.rider[w.me()];
  function leave(h){if(g.rider[h]){delete g.rider[h];const b=w.body(h);if(b&&!w.away(b)){b.y=b.floor=.018;b.x=at.x;b.z=at.z}}}
  return {g,has:b=>!!g.rider[heroOf(b)],busy:on,
    offers:b=>on()?[]:[{id:'swing-on',label:'Качаться!',icon:'heart',at,range:1.3,bias:0,scene:function*(k){
      try{
        const me=w.me();yield* k.bring(w.lead(),at,2.2,.08,5);if(gap(w.lead(),at)>.3)return;
        yield* k.look(w.lead(),spot);g.rider[me]={t:0,y:.4};tell(1,heroes.indexOf(me));emit('on',{h:me})
      }finally{g.ended++}},soft:true},
      {id:'swing-pal',label:'Смотри!',icon:'heart',at:spot,range:.8,bias:0,tap(){const h=['dog','girl'].find(h=>w.here(h)&&w.alone(w.body(h))&&!taken(w.body(h)));if(h)g.pal=w.aide.start(function*(k){const b=w.body(h);yield* k.bring(b,{x:0,z:-1.3},1.8);k.mime(b,{sit:1});yield* k.wait(1);k.mime(b,null);g.log.push('pal')},h)&&h}},
      {id:'swing-far',label:'?',icon:'heart',at:{x:4.4,z:-2.5},range:99,bias:-9,tap(){g.log.push('through the wall')}}],
    prompt:()=>on()?{id:'swing-push',label:'Раскачать',icon:'heart',at,hold:{down(){g.log.push('down')},up(t){g.log.push('up '+t.toFixed(1));const q=g.rider[w.me()];if(q)q.y=.4+t}}}:null,
    gauge:()=>on()&&w.hold.on?{value:w.hold.t%1,from:.4,to:.6}:null,
    tick(dt){for(const h in g.rider){const b=w.body(h);if(!b||!w.here(h)){delete g.rider[h];continue}if(w.away(b))continue;g.rider[h].t+=dt;b.x=at.x;b.z=at.z;b.y=g.rider[h].y;b.air=false}},
    jump(){if(!on())return false;leave(w.me());tell(2,heroes.indexOf(w.me()));return true},
    view:()=>on()?{x:0,y:1.6,z:-1,tx:at.x,ty:.6,tz:at.z,fov:50}:null,
    speed:()=>g.slow?.5:1,lumps:()=>g.ball?[{x:g.ball.x,z:g.ball.z,r:.3}]:[],
    menu:()=>[{id:'swing',title:'Качели',icon:'heart',at,then(){g.log.push('there')}}],
    release(){const h=w.me();if(g.rider[h]){leave(h);tell(2,heroes.indexOf(h))}},gone(h){g.gone=h;leave(h)},
    hear(h,n,i){if(n===1)g.rider[heroes[i]]={t:0,y:.4};else delete g.rider[heroes[i]]},greet(){for(const h in g.rider)if(!w.away(w.body(h)))tell(1,heroes.indexOf(h))}}
};
const run=({w,rounds,heroOf})=>{
  const g={begun:0,ended:0,phases:[],free:0};
  return {g,round:{title:'Беготня',icon:'heart',words:'Бегаем',min:2,max:4,bots:true,pranks:false,phases:[['run',14],['rest',4]],
      begin(r){g.begun++;g.order=r.order.slice()},phase(r,n,late){g.phases.push(n+(late?'*':''))},
      tick(r,dt){if(r.key!=='run')return;r.players().forEach((h,i)=>{const b=w.body(h);if(h!==w.me()&&!r.live(h)&&r.mine(h)){g.free+=dt;w.kit.go(b,[{x:.4,z:-4.1},{x:-1,z:-1.2}][Math.floor(r.t/3)%2],2.3,dt)}})},
      end(){g.ended++},awards:r=>r.players().map(h=>({hero:h,title:'Бегун',icon:'heart'}))},
    offers:b=>rounds.now()&&rounds.now().key==='run'?[{id:'run-hop',label:'Прыг',icon:'heart',at:b,range:2,bias:0,tap(){}}]:[]}
};
const games=[['rounds',()=>({})],['swing',swing],['run',run]];

// ---- The page in short: the state, the host, the stick. See play.js and main.js.
function person(s,place){
  const p={s,route:[],events:[],stick:null,busy:false};
  const body=h=>p.house?p.house.here(h)?p.house.body(h):null:h==='dog'?p.solo:null,me=()=>p.house?p.house.hero:'dog';
  const host={me,body,nav,here:h=>p.house?p.house.here(h):h==='dog',live:h=>p.house?h===me()||p.house.crew.here(h):h==='dog',mine:h=>p.house?h===me()||p.house.crew.mine(h):h==='dog',
    other:h=>p.busy&&h===me(),free:()=>!p.busy,room:()=>roomOf(s.p),roomOf,go(q){p.route=nav.path(s.p,[q]).concat([{x:q.x,z:q.z}])},halt(){p.route=[];s.speed=0},film:()=>false};
  p.play=()=>{p.games=makeHomeGames({host,random,games,emit:d=>p.events.push(d),tell:(...v)=>{assert(v.length<=9&&v.every(Number.isFinite),v);if(p.house)p.house.tell('game',...v)}});s.games={holds:p.games.holds,fit:p.games.fit};p.toy=p.games.find('swing').g;p.run=p.games.find('run').g;p.rounds=p.games.rounds};
  p.drive=dt=>{
    const cat=/cat|red/.test(me()),q=p.stick;settleTimers(s,dt);
    for(let k=0;k<2;k++){
      p.games.tick(dt/2,{x:q?q.x:0,z:q?q.z:0,a:0,f:0});
      if(p.games.steer(0,q?1:0,dt/2)){p.route=[];continue}
      if(q){p.route=[];p.games.call()}
      while(p.route.length&&gap(p.route[0],s.p)<.03)p.route.shift();
      let v=q;if(!v&&p.route.length){const b=p.route[0],d=gap(b,s.p);v={x:(b.x-s.p.x)/d,z:(b.z-s.p.z)/d}}
      const x=v?v.x:0,z=v?v.z:0,n=Math.min(1,hypot(x,z)),ox=s.p.x,oz=s.p.z;s.speed=n;if(n>.015)s.heading=Math.atan2(x,z);
      leapStep(s,s.p,dt/2,cat);const w=dt/2*driveScale(s,cat)*paces[me()]*p.games.speed();s.floor=nav.move(s.p,x*w,z*w);settle(s,s.p);
      if(hypot(s.p.x-ox,s.p.z-oz)<2e-5&&!s.air)s.speed=0
    }
  };
  return p
}
const state=(x,z)=>{const s={mode:'chase',p:{x,y:.018,z},heading:Math.PI,speed:0,room:'hall',activity:0,floor:.018};resetJump(s);return s};
function flats({lag=[.05,.3]}={}){
  let t=50;const seats=[null,null,null,null],players=[],mail=[];
  const f={players,seats,lose:0,
    join(hero,name){
      const i=heroes.indexOf(hero);seats[i]=name;const s=state(0,2.5),p=person(s);p.hero=hero;p.sizes=[];let last=0;
      const send=m=>{const text=JSON.stringify({t:'m',...m});p.sizes.push(text.length);assert(text.length<1000,text);assert(!m.e||m.e.length<=8&&m.e.every(r=>r.length<=10&&r.every(Number.isFinite)),text);
        if(f.lose&&random()<f.lose&&m.e)m=Object.assign({},m,{e:undefined});
        for(const q of players)if(q!==p){const at=Math.max(q.last||0,t+lag[0]+random()*(lag[1]-lag[0]));q.last=at;mail.push({at,to:q,h:i,m:JSON.parse(JSON.stringify(m))})}return true};
      p.house=makeHousehold({s,nav,hero,seats,send,random,now:()=>t,held:a=>p.games?p.games.holds(a):0,emit:(n,d)=>{if(n==='come'&&p.games)p.games.greet(d.hero)},
        hear:(h,n,v)=>{if(n==='game')p.games.hear(h,v)}});
      Object.assign(s.p,{x:p.house.start.x,z:p.house.start.z});p.play();players.push(p);for(const q of players)q.house.seats(seats);return p
    },
    leave(p){p.games.close();seats[heroes.indexOf(p.hero)]=null;p.house.close();players.splice(players.indexOf(p),1);for(const q of players)q.house.seats(seats)},
    run(seconds,dt=1/30){for(let n=Math.round(seconds/dt);n--;){
      t+=dt;for(let i=0;i<mail.length;)if(mail[i].at<=t){const {to,h,m}=mail.splice(i,1)[0];if(players.includes(to))to.house.take(h,m)}else i++;
      for(const p of players){p.house.frame(dt);p.drive(dt);check(p)}}}};
  return f
}
function check(p){
  for(const h of heroes){const a=p.house.body(h);for(const k of ['x','y','z','heading','pace','speed'])assert(Number.isFinite(a[k]),p.hero+' '+h+' '+k);
    if(p.house.here(h)&&p.house.crew.mine(h)&&a.floor<.05&&!a.air)assert(nav.valid(a.x,a.z,.2),h+' stands in the furniture '+a.x.toFixed(2)+' '+a.z.toFixed(2))}
}
const put=(p,x,z)=>{Object.assign(p.s.p,{x,z,y:.018});p.s.floor=.018;p.s.air=false;p.route=[]};
const press=p=>{const o=p.games.action();assert(o,'no button');return p.games.use(),o.id};

// ---- Lili alone: the button by the thing, not through a wall; the scene, the hold, the jump off; the card
{
  const s=state(0,-1.2),p=person(s);p.solo={hero:'dog',get x(){return s.p.x},set x(v){s.p.x=v},get y(){return s.p.y},set y(v){s.p.y=v},get z(){return s.p.z},set z(v){s.p.z=v},get pace(){return s.speed*2.42},set pace(v){s.speed=v/2.42}};
  for(const k of ['heading','speed','air','v','windup','impact','floor'])Object.defineProperty(p.solo,k,{get:()=>s[k],set(v){s[k]=v}});
  p.play();const go=(sec,dt=1/30)=>{for(let n=Math.round(sec/dt);n--;)p.drive(dt)};go(.2);
  assert.equal(p.games.action(),null,'offered from far away or through a wall');assert.equal(p.rounds.why('run'),'few');
  assert(p.games.menu().some(c=>c.id==='swing')&&p.games.menu().some(c=>c.id==='round:run'&&c.off==='few'));
  // The card leads her there, her own legs do it; the stick calls it off.
  const card=p.games.menu().find(c=>c.id==='swing');p.games.send(card.at,card.then);go(.4);assert(gap(s.p,{x:0,z:-1.2})>.3);p.stick={x:1,z:0};go(.1);p.stick=null;go(.5);assert(!p.games.ordered());assert.deepEqual(p.toy.log,[]);
  p.games.send(card.at,card.then);go(3);assert.deepEqual(p.toy.log,['there']);assert(gap(s.p,at)<.12);
  put(p,-.2,-2.2);go(.1);assert.equal(press(p),'swing-on');assert(p.games.busy()&&p.games.steer(0,1,.01),'the stick is not hers now');go(1.6);
  assert(p.toy.rider.dog,'she does not get on');assert(abs(s.p.y-.4)<.01,'she falls off '+s.p.y);assert.equal(p.toy.ended,1);assert.equal(p.games.holds(p.solo),3);assert(p.games.view().tx!==undefined);
  // The button that is held, the pointer above it.
  p.games.button();assert(p.games.grab(true));go(.5);assert(p.games.gauge().value>.4);assert(p.games.grab(false));assert.deepEqual(p.toy.log.slice(1),['down','up 0.5']);go(.1);assert(s.p.y>.85);
  p.stick={x:1,z:0};go(.5);assert(gap(s.p,at)<.01,'the stick pulls her off');p.stick=null;
  assert(p.games.jump());go(.6);assert(s.p.y<.03&&!p.games.busy()&&!p.games.steer(0,1,.01));
  // Broken off: by a push on the stick, and from outside.
  put(p,-.2,-2.2);go(.1);press(p);go(.05);p.stick={x:0,z:1};go(.7);p.stick=null;assert(!p.games.busy()&&p.toy.ended===2,'a soft scene does not give way');
  put(p,-.2,-2.2);go(.1);press(p);go(.1);p.games.stop();assert.equal(p.toy.ended,3);assert(!p.games.busy());
  // Pressed in the middle of a leap: she lands first.
  put(p,-.2,-2.2);s.p.y=.6;s.air=true;go(.03);press(p);go(1.9);assert(p.toy.rider.dog);p.games.stop();
  // In a nook or a film nothing is offered, and her pace answers to the game.
  p.busy=true;assert.equal(p.games.action(),null);p.busy=false;
  const dash=slow=>{p.toy.slow=slow;put(p,-1.8,-1.4);p.stick={x:1,z:0};go(.5);p.stick=null;return s.p.x+1.8};const a=dash(false),b=dash(true);assert(b<a*.6&&b>a*.4,a+' '+b);p.toy.slow=false;
  // Round a ball on the floor, not through it.
  p.toy.ball={x:-.6,z:-1.9};put(p,-1.6,-1.95);p.stick={x:1,z:0};let near=9;for(let i=0;i<40;i++){go(1/30);near=Math.min(near,gap(s.p,p.toy.ball))}p.stick=null;assert(near>.4&&s.p.x>0,'through the ball '+near+' '+s.p.x);p.toy.ball=null;
  put(p,-.2,-2.2);go(.1);press(p);go(2);assert(p.toy.rider.dog);p.games.close();go(.5);assert(s.p.y<.03,'she hangs in the air')
}
// ---- Four at home, a slow line: a rider is seen up there by all, a free friend plays along, a round without its boss
{
  const f=flats(),a=f.join('girl','A');f.run(2);assert(a.house.here('dog'));
  // Alone with Lili whom the game leads: she comes when she is called, sits down and goes her own way again.
  put(a,spot.x,spot.z);f.run(.3);assert.equal(press(a),'swing-pal');assert.equal(a.toy.pal,'dog');f.run(.3);assert(!a.games.busy(),'my own stick stays free');assert.equal(a.games.holds(a.house.body('dog')),2);f.run(4);assert(a.toy.log.includes('pal'));assert.equal(a.games.holds(a.house.body('dog')),0);
  // One child alone may play a round with her.
  assert.equal(a.rounds.why('run'),'');assert(a.rounds.start('run'));f.run(4.2);assert.equal(a.games.only(),'run');assert.equal(a.games.action().id,'run-hop');assert(a.games.mute());f.run(4.6);
  assert(a.run.free>1);const d=a.house.body('dog');assert(gap(d,{x:-1,z:-1.2})<.9||gap(d,{x:.4,z:-4.1})<.9,'Lili is not led by the round '+d.x+' '+d.z);
  a.games.stop();assert(a.rounds.now(),'letting go of my hero is not the end of the round');assert(a.rounds.quit());f.run(.2);assert(!a.rounds.now()&&a.run.ended===1&&!a.games.holds(d));
  const b=f.join('dog','B'),c=f.join('cat','C'),e=f.join('red','D');f.run(2.5);for(const p of f.players)assert.equal(p.house.present().length,4,p.hero);
  put(b,-.2,-2.2);put(a,.3,-1.2);put(c,-1.9,-1.2);put(e,1,-4.4);f.run(.5);assert.equal(press(b),'swing-on');f.run(3);
  for(const p of f.players){assert(p.toy.rider.dog,p.hero+' does not know');assert(abs(p.house.body('dog').y-.4)<.05,p.hero+' sees her on the floor');assert.equal(!!p.games.has(p.house.body('dog')),true)}
  // Her player goes in the middle: she is on the floor again, for everybody.
  // Not a word of it: his page was shut.
  b.house.tell=()=>{};f.leave(b);f.run(3);assert(a.toy.gone==='dog'&&!a.toy.rider.dog&&!c.toy.rider.dog,'she is left up there');for(const p of f.players)if(p.house.here('dog'))assert(p.house.body('dog').y<.1,p.hero+' '+p.house.body('dog').y);
  // Three and the led one; the boss goes away; one is late.
  put(a,-.5,-1.2);put(c,-1.5,-1.5);put(e,.5,-1.5);f.run(1);
  assert(a.rounds.start('run'));f.run(1);for(const p of [c,e]){const o=p.games.action();assert.equal(o.id,'round-join',p.hero);o.tap()}f.run(6);
  for(const p of [a,c,e]){assert.equal(p.rounds.now().key,'run',p.hero);assert.equal(p.run.begun-(p===a?1:0),1);assert.deepEqual(p.run.order,a.run.order);assert.equal(p.games.action().id,'run-hop')}
  f.leave(a);f.run(4);for(const p of [c,e]){assert(p.rounds.now(),'it goes on without the first boss');assert.notEqual(p.rounds.now().host,'girl')}
  const g=f.join('girl','G');f.run(2.5);assert(g.rounds.open(),'late, but she may still play');g.games.action().tap();f.run(1.5);for(const p of [c,e,g])assert(p.rounds.now().in('girl'),p.hero);
  f.run(20);for(const p of [c,e,g]){assert(!p.rounds.now(),p.hero+' '+(p.rounds.now()||{}).key);assert.equal(p.run.ended,p===a?2:1,p.hero)}
  // Another hero: everything is let go, nobody is left up there.
  put(c,-.2,-2.2);f.run(.4);press(c);f.run(3);assert(c.toy.rider.cat);f.leave(c);const h=f.join('dog','C');f.run(3);for(const p of f.players)for(const q of heroes)if(p.house.here(q))assert(p.house.body(q).y<.1,p.hero+' '+q);
  assert(h.house.here('dog'));assert.equal(Math.max(...f.players.map(p=>Math.max(...p.sizes)))<1000,true)
}
// ---- Every fifth word is lost, and everybody presses whatever there is
{
  const f=flats({lag:[.05,.5]});f.lose=.2;const all=['girl','dog','cat','red'].map((h,i)=>f.join(h,'P'+i));f.run(2);all.forEach((p,i)=>put(p,-1.6+i*.6,-1.3-(i%2)));
  for(let i=0;i<220;i++){
    const p=all[Math.floor(random()*4)],n=random();
    if(n<.35){const o=p.games.action();if(o&&!o.hold)p.games.use();else if(o){p.games.button();p.games.grab(true)}}
    else if(n<.45)p.games.grab(false);else if(n<.6)p.stick={x:sin(i),z:cos(i)};else if(n<.75)p.stick=null;else if(n<.82)p.games.jump();else if(n<.86)p.rounds.start('run');else if(n<.89)p.rounds.quit();else if(n<.93)p.games.stop();
    f.run(.25)
  }
  for(const p of all){p.stick=null;p.games.grab(false);p.games.stop();if(p.rounds.now())p.rounds.quit()}
  f.run(26);for(const p of all){assert(!p.rounds.now(),p.hero+' is left in a round');assert.equal(p.run.begun,p.run.ended,p.hero);assert(!p.games.busy());assert(p.s.p.y<.03||p.s.floor>.1)}
}
// ---- The real list: ten games by name, none of them stands in the way of another one
{
  const s=state(0,-2),p=person(s);p.solo={hero:'dog',x:0,y:.018,z:-2,heading:0,speed:0,pace:0,air:false,v:0,windup:0,impact:0,floor:.018};
  const all=makeHomeGames({host:{me:()=>'dog',body:h=>h==='dog'?p.solo:null,nav,here:h=>h==='dog',live:h=>h==='dog',mine:h=>h==='dog',other:()=>false,free:()=>true,room:()=>'lounge',roomOf,go(){},halt(){},film:()=>false},random,keep:{get:()=>0,has:()=>false,add:()=>false,watch(){}}});
  for(let i=0;i<60;i++){all.tick(1/30,{x:0,z:0,a:0,f:0});all.button()}all.menu();all.greet('cat');all.close()
}
// ---- The real list in the real rooms: one button for games that stand close to each other. What one stands at goes first, of two
// the one he looks at, and whoever does not want it gets the next one after a while.
{
  const b={hero:'dog',x:0,y:.018,z:0,heading:0,speed:0,pace:0,air:false,v:0,windup:0,impact:0,floor:.018};
  const all=makeHomeGames({host:{me:()=>'dog',body:h=>h==='dog'?b:null,nav,here:h=>h==='dog',live:h=>h==='dog',mine:h=>h==='dog',other:()=>false,free:()=>true,room:()=>roomOf(b),roomOf,go(){},halt(){},film:()=>false},random,keep:{get:()=>0,has:()=>false,add:()=>false,watch(){}}});
  const go=sec=>{let id='';for(let n=Math.round(sec*30);n--;){all.tick(1/30,{x:0,z:0,a:0,f:0});const o=all.button();id=o?o.id:''}return id},stand=(x,z,a)=>{b.x=x;b.z=z;b.heading=a;return go(2)};
  const west=-Math.PI/2;
  assert.equal(stand(4.3,-4.1,west),'cinema-take','the loudspeaker hides the projector');assert.equal(go(9),'speaker-on','no turn for the loudspeaker');const round=[go(8.2),go(8.2),go(8.2),go(8.2)];assert(round.includes('cinema-take'),'and not back again '+round);
  assert.equal(stand(3.95,-4.6,west),'speaker-on');
  assert.equal(stand(9.35,-1.8,0),'bunk-beg','the glockenspiel hides the ladder');assert.equal(go(9),'tunes-play');assert.equal(stand(9.0,-2.1,Math.PI/2),'tunes-play');
  // Half way between the two: his nose decides.
  const mid=[9.44,-1.90];stand(7,-2,0);assert.equal(stand(...mid,0),'bunk-beg','he looks at the bed');stand(7,-2,0);assert.equal(stand(...mid,2.0),'tunes-play','he looks at the glockenspiel');
  // On the way to what the window has sent him to nothing calls from the side.
  stand(7,-2,0);all.send({x:9.0,z:-2.1});b.x=9.35;b.z=-1.8;assert.equal(all.action(),null,'a joke by the road');all.close()
}
assert(signs.includes('game')&&signs.includes('keep'));
console.log('PASS · the socket of the flat: one and four players, button, hold, scenes, a led friend, rounds, a boss who goes, lost words')
