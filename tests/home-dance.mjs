// Dancing from memory, see src/home/dance.js and speaker.js, without a page. First the rules alone, and robots who play them: whoever does
// nothing is through after twenty seconds, whoever forgets now and then gets some rows far, nobody goes on for ever. Then in the flat:
// Lili alone with the speaker as her teacher; a friend whom nobody plays shows it; two players at once, a slow post, lost words, a page that
// stands still, a teacher who is taken away in the middle, somebody who vanishes, another game, the music switched off. SEED=5.
import assert from 'node:assert/strict';
import {navigation} from '../src/navigation.js';
import {resetJump,settle,leapStep,driveScale,settleTimers} from '../src/leap.js';
import {makeHousehold,paces} from '../src/home-crew.js';
import {makeHomeGames} from '../src/home/games.js';
import {makeDance,count,pace,MOVES,TOP,HEART,BORED,NOD} from '../src/home/dance.js';
import {makeSpeaker,speakerMedals,moves,steps,buttons,stage,table} from '../src/home/speaker.js';
import {speakerIcons} from '../src/home/speaker-parts.js';
import {roomAt} from '../src/world.js';
import {heroes} from '../src/yard/crew.js';
import {blocks} from './home-floor.mjs';
const nav=navigation(blocks()),{hypot,abs,round,floor}=Math,gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),roomOf=p=>{const r=roomAt(p.x,p.z);return r?r.id:''};
let seed=+process.env.SEED||31;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);

// ---- The rules alone
assert.deepEqual([1,2,5,11,12,21,24].map(count),['1 движение','2 движения','5 движений','11 движений','12 движений','21 движение','24 движения']);
assert.equal(MOVES,4);assert.equal(steps.length,4);assert.equal(buttons.length,4);assert.equal(new Set(steps).size,4);for(const m of steps)assert(moves[m]);
for(const b of buttons)assert(speakerIcons.includes('id="'+b.icon+'-icon"'),b.icon);assert(/7 движений/.test(speakerMedals[0].hint)&&HEART===7);
assert.deepEqual(moves.slice(0,6),['spin','flip','shimmy','paws','bow','moon'],'the numbers go over the network: new ones to the end');
for(const p of [stage.show,stage.beside].concat(stage.mine,stage.crowd))assert(nav.valid(p.x,p.z,.252),'nobody can stand at '+p.x+' '+p.z);
assert(hypot(stage.box.x-3.727,stage.box.z+3.125)<.32,'the speaker hangs over the edge of the table');assert(pace(4)===pace(1)&&pace(5)<pace(4)&&pace(30)>=.5);
// `late` between two presses, `slip` a wrong button, `span` how many he keeps in his head.
function robot(kind,late=0,slip=0,span=99){
  let clock=0,end=null,next=0,was='',rows=[],told=0;const pulse=[.5,.6,.75,.9,1.2][floor(random()*5)]/2;
  const d=makeDance({random,cue:(w,q)=>{if(w==='end')end=q;if(w==='row')rows.push(d.row.slice());if(w==='again')told++},wait:x=>Math.max(.05,round((clock+x)/pulse)*pulse-clock)});d.begin();
  for(let i=0;i<60*400&&!end;i++){
    clock+=1/60;if(d.st==='in'&&d.t>1)d.ready();if(d.st!=='mine')assert.equal(d.press(0),false,'heard while somebody shows');d.step(1/60);
    if(d.st==='mine'&&kind!=='idle'){if(was!=='mine')next=clock+late+.15;if(clock>=next){next=clock+late;let m=d.want();if(kind==='mash')m=floor(random()*4);else if(random()<slip+Math.max(0,d.i+1-span)*.09)m=(m+1+floor(random()*3))%4;d.press(m)}}was=d.st
  }
  assert(end,kind+' never ends');for(let i=0;i<rows.length;i++){assert.equal(rows[i].length,i+1,'not one more every time');if(i)assert.deepEqual(rows[i].slice(0,i),rows[i-1],'the old ones do not stay')}
  for(const r of rows)for(let i=2;i<r.length;i++)assert(!(r[i]===r[i-1]&&r[i]===r[i-2]),'three alike');if(rows.length>1)assert(rows[1][0]!==rows[1][1]);
  return {n:d.n,t:clock,why:end.why,told}
}
{
  const med=a=>a.sort((x,y)=>x-y)[a.length>>1],many=(...v)=>Array.from({length:60},()=>robot(...v)),of=(r,k)=>med(r.map(q=>q[k])),table_=[];
  const say=(name,r)=>{table_.push(name+': '+of(r,'n')+' moves, '+of(r,'t').toFixed(0)+' s, medal '+r.filter(q=>q.n>=HEART).length+'/60');return r};
  const idle=say('idle',many('idle'));for(const r of idle){assert.equal(r.why,'quiet');assert(r.t<=BORED+1.5&&r.t>NOD,'nobody plays for '+r.t);assert.equal(r.told,1,'she does not show it once more')}
  const mash=say('presses anything',many('mash',.4));assert(of(mash,'n')<=1&&of(mash,'t')<20);
  const child=say('child, every fifth wrong',many('play',.8,.2)),keeps=say('child, keeps five',many('play',.65,.02,5)),dad=say('father, every twentieth wrong',many('play',.45,.05)),all=say('perfect',many('play',.3));
  assert(of(child,'t')>=25&&of(child,'t')<=50,'a child plays '+of(child,'t'));assert(of(dad,'t')>=45&&of(dad,'t')<=90,'a father plays '+of(dad,'t'));assert(keeps.filter(q=>q.n>=HEART).length>=15,'nobody gets the medal');
  for(const r of all){assert.equal(r.why,'top');assert.equal(r.n,TOP);assert(r.t<180,'on and on: '+r.t)}console.log(table_.join('\n'))
}

// ---- The page in short, as in home-strings.mjs
const saved=()=>{let v=null;return {read:()=>v,write(x){v=JSON.parse(JSON.stringify(x))}}};
const other=({w})=>{const g={};return {g,round:{title:'Беготня',icon:'heart',words:'',min:2,max:4,bots:true,phases:[['run',6]],begin(){g.on=1},end(){g.on=0},awards:()=>[]}}};
function person(s){
  const p={s,route:[],events:[],stick:null,busy:false,earned:0,memory:saved(),best:{},granted:{}};
  const body=h=>p.house?p.house.here(h)?p.house.body(h):null:h==='dog'?p.solo:null,me=()=>p.house?p.house.hero:'dog';
  const host={me,body,nav,here:h=>p.house?p.house.here(h):h==='dog',live:h=>p.house?h===me()||p.house.crew.here(h):h==='dog',mine:h=>p.house?h===me()||p.house.crew.mine(h):h==='dog',
    other:h=>p.busy&&h===me(),free:()=>!p.busy,room:()=>roomOf(s.p),roomOf,go(q){p.route=nav.path(s.p,[q]).concat([{x:q.x,z:q.z}])},halt(){p.route=[];s.speed=0},film:()=>false};
  const games=[['rounds',()=>({})],['speaker',makeSpeaker],['other',other]];
  p.play=()=>{p.games=makeHomeGames({host,random,games,emit:d=>p.events.push(d),tickets:{ready:false,asks:()=>false,can:()=>true,take:()=>true,back(){},earn(n){p.earned+=n},fee(id,then){then();return true}},
    pro:{open:id=>!!p.granted[id],grant(id){p.granted[id]=1;return true},best:id=>id in p.best?p.best[id]:null,record(id,v){if(p.best[id]>=v)return false;p.best[id]=v;return true}},
    tell:(...v)=>{assert(v.length<=9&&v.every(n=>Number.isFinite(n)&&abs(n)<1e6),v);p.told=(p.told||0)+1;if(p.house)p.house.tell('game',...v)}});s.games={holds:p.games.holds,fit:p.games.fit};p.g=p.games.find('speaker');p.rounds=p.games.rounds};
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
    const f=s.fun;if(f)for(const n in f)assert(Number.isFinite(f[n]),'the pose has no number for '+n)
  };
  p.count=(what,f=()=>true)=>p.events.filter(d=>d.what===what&&f(d)).length;p.medal=id=>p.count('medal',d=>d.id===id);
  return p
}
const state=(x,z)=>{const s={mode:'chase',p:{x,y:.018,z},heading:Math.PI,speed:0,room:'kitchen',activity:0,floor:.018};resetJump(s);return s};
function flats({lag=[.05,.3]}={}){
  let t=50;const seats=[null,null,null,null],players=[],mail=[];
  const f={players,seats,lose:0,
    join(hero,name){
      const i=heroes.indexOf(hero);seats[i]=name;const s=state(0,-1.2),p=person(s);p.hero=hero;
      const send=m=>{assert(!m.e||m.e.length<=8&&m.e.every(r=>r.length<=10&&r.every(Number.isFinite)),JSON.stringify(m));
        if(f.lose&&random()<f.lose&&m.e)m=Object.assign({},m,{e:undefined});
        for(const q of players)if(q!==p){const at=Math.max(q.last||0,t+lag[0]+random()*(lag[1]-lag[0]));q.last=at;mail.push({at,to:q,h:i,m:JSON.parse(JSON.stringify(m))})}return true};
      p.house=makeHousehold({s,nav,hero,seats,send,random,now:()=>t,held:a=>p.games?p.games.holds(a):0,emit:(n,d)=>{if(n==='come'&&p.games)p.games.greet(d.hero)},hear:(h,n,v)=>{if(n==='game')p.games.hear(h,v)}});
      Object.assign(s.p,{x:p.house.start.x,z:p.house.start.z});p.play();players.push(p);for(const q of players)q.house.seats(seats);return p
    },
    leave(p,silent){if(silent)p.house.tell=()=>{};p.games.close();seats[heroes.indexOf(p.hero)]=null;p.house.close();players.splice(players.indexOf(p),1);for(const q of players)q.house.seats(seats)},
    run(seconds,dt=1/30){for(let n=round(seconds/dt);n--;){
      t+=dt;for(let i=0;i<mail.length;)if(mail[i].at<=t){const {to,h,m}=mail.splice(i,1)[0];if(players.includes(to))to.house.take(h,m)}else i++;
      for(const p of players){if(p.asleep)continue;p.house.frame(dt);p.drive(dt);for(const h of heroes){const a=p.house.body(h);for(const k of ['x','y','z','heading','pace','speed'])assert(Number.isFinite(a[k]),p.hero+' '+h+' '+k);
        if(p.house.here(h)&&p.house.crew.mine(h)&&a.floor<.05&&!a.air)assert(nav.valid(a.x,a.z,.2),h+' stands in the furniture '+a.x.toFixed(2)+' '+a.z.toFixed(2))}}}}};
  return f
}
const put=(p,x,z)=>{Object.assign(p.s.p,{x,z,y:.018});p.s.floor=.018;p.s.air=false;p.route=[];p.s.room=roomOf({x,z})};
const use=(p,id)=>{const o=p.games.action();assert(o,'no button, '+id+' was wanted');assert.equal(o.id,id);p.games.use()};
const alone=()=>{
  const s=state(4.6,-1.4),p=person(s);p.solo={hero:'dog',get x(){return s.p.x},set x(v){s.p.x=v},get y(){return s.p.y},set y(v){s.p.y=v},get z(){return s.p.z},set z(v){s.p.z=v},get pace(){return s.speed*2.42},set pace(v){s.speed=v/2.42}};
  for(const k of ['heading','speed','air','v','windup','impact','floor','fun','quiet'])Object.defineProperty(p.solo,k,{get:()=>s[k],set(v){s[k]=v}});
  p.play();p.go=(sec,dt=1/30)=>{for(let n=round(sec/dt);n--;)p.drive(dt)};p.go(.2);return p
};

const until=(p,f,why,go=p.go,limit=24)=>{for(let t=0;t<limit;t+=1/30){if(f())return;go(1/30)}assert(0,why+' '+JSON.stringify({st:p.g.game.st,row:p.g.game.row,i:p.g.game.i,at:p.g.at()}))};
const st=p=>p.g.game.st,mine=(p,go)=>until(p,()=>st(p)==='mine','it is never my turn',go),hit=(p,i)=>p.games.pads().down(i);
const row=(p,go=p.go)=>{mine(p,go);const n=p.g.game.row.length;for(const m of p.g.game.row.slice()){hit(p,m);go(.2)}return n},wrong=(p,go=p.go)=>{mine(p,go);hit(p,(p.g.game.want()+1)%4)};
const free=(p,why)=>{assert(!p.g.at()&&!st(p),why+': it goes on');assert.equal(p.games.pads(),null,why);assert(!p.g.acts[p.house?p.hero:'dog'],why);assert(p.s.p.y<.03&&nav.valid(p.s.p.x,p.s.p.z,.2),why+': she stands badly')};
const music=(p,go=p.go)=>{p.g.press('next');go(.3)};

// ---- Lili alone: the speaker is her teacher.
{
  const p=alone(),s=p.s;assert.notEqual((p.games.action()||{}).id,'speaker-dance','a dance without music');music(p);put(p,4.0,-1.0);p.go(.2);assert.equal(p.games.pads(),null);assert(p.games.extras().length===2);use(p,'speaker-dance');
  assert(p.g.at()&&p.games.busy());assert.equal(p.games.extras().length,0,'small buttons in the middle of it');assert.equal(p.games.action(),null,'a yellow button in the middle of it');assert(p.games.view());
  assert(p.games.pads().list.length===4&&p.games.pads().list.every(q=>q.dim&&q.icon&&q.label&&q.color));until(p,()=>st(p)==='show','nobody shows');assert(gap(s.p,stage.mine[0])<.2,'she does not come to her place');
  until(p,()=>p.g.game.glow>=0,'nothing glows');const m=p.g.game.row[0];assert(p.games.pads().list[m].lit&&!p.games.pads().list[m].dim);assert.equal(p.g.bubble().m,m);assert.equal(p.g.pal.m,steps[m],'the speaker does another one');hit(p,m);assert.equal(st(p),'show','heard while it is shown');
  p.go(.3);const q=p.g.box();assert(q.size>1.4&&hypot(q.x-stage.box.x,q.z-stage.box.z)<.02,'it does not wake up');
  // The first time: the right button glows, the hand points at it. In the third row nobody is told any more.
  mine(p);p.go(.6);assert.equal(p.g.hand(),m);assert(p.games.pads().list[m].lit);hit(p,m);assert(p.g.acts.dog&&p.g.acts.dog.m===steps[m],'not at once');assert.equal(st(p),'good');assert.equal(p.count('row'),1);
  assert.equal(row(p),2);mine(p);p.go(.8);assert.equal(p.g.hand(),-1,'told for ever');assert(p.games.pads().list.every(q=>!q.lit));assert(p.games.tap({x:4,z:-1},()=>99)&&p.g.at(),'a finger on the floor ends it');
  // The first wrong one: on her bottom, and the same row once more.
  const same=p.g.game.row.slice();wrong(p);assert.equal(st(p),'slip');assert(!p.g.acts.dog.good);assert.equal(p.g.pal.m,moves.indexOf('giggle'));p.go(.5);assert(s.fun.k>0&&s.fun.wide>0);mine(p);assert.deepEqual(p.g.game.row,same);const songs=p.count('song',e=>!e.quiet);
  for(let n=3;n<=8;n++){assert.equal(row(p),n);assert.equal(p.medal('speaker-star'),n>=HEART?1:0)}assert.equal(p.count('song',e=>!e.quiet),songs+1,'no other tune from the eighth on');
  // The second one: flat on her back, how many it was, all dance, and once more.
  p.events.length=0;wrong(p);assert.equal(st(p),'fall');const end=p.events.find(e=>e.what==='fall');assert.equal(end.n,8);assert.equal(end.record,false,'a first try is no record');assert.equal(p.best.dance,8);assert.equal(p.games.pads(),null);p.go(.8);assert(s.fun.back>.5);assert.equal(p.games.action(),null);
  until(p,()=>st(p)==='wild','no wild dance');p.go(.5);assert(p.g.acts.dog);use(p,'speaker-again');assert.equal(p.g.game.row.length,1);assert(p.g.at());
  // Nine this time: a record. And the end comes by itself, too.
  for(let n=1;n<=9;n++)assert.equal(row(p),n);p.events.length=0;wrong(p);wrong(p);assert.equal(p.events.find(e=>e.what==='fall').record,true);p.go(6);free(p,'it is over');assert.equal(p.games.action().id,'speaker-dance');assert(p.g.now(),'the music stops');assert(p.g.box().size<1.05,'it does not fall asleep');
}
// ---- All of it by heart: at the end nobody can show any more, it is the speaker that falls over.
{
  const p=alone();music(p);use(p,'speaker-dance');for(let n=1;n<=TOP;n++)assert.equal(row(p),n);p.go(.8);assert.equal(st(p),'fall');const e=p.events.find(e=>e.what==='fall');assert(e.won&&e.n===TOP);assert.equal(p.count('slip'),0);assert(p.g.pal.m===-2&&abs(p.g.box().spin)>.8,'the speaker still stands');assert.equal(p.medal('speaker-star'),1);p.go(6);free(p,'the very end');assert.equal(p.best.dance,TOP)
}
// ---- Alone: nothing pressed, the stick, the arrow, the menu, the other song, the shelf, every step of the clock.
{
  const p=alone(),s=p.s,go=()=>{put(p,4.5,-1.3);p.go(.2);use(p,'speaker-dance')};music(p);go();p.go(BORED+1.5);free(p,'nobody presses');assert.equal(p.count('slip'),0);
  go();until(p,()=>st(p)==='show','nobody shows');p.stick={x:0,z:1};const z=s.p.z;p.go(1);p.stick=null;free(p,'the stick');assert(s.p.z>z+.3,'she is stuck');
  go();mine(p);wrong(p);p.go(.3);assert(p.games.jump());free(p,'the arrow');p.go(.4);assert(!s.fun||!s.fun.wide);
  go();mine(p);hit(p,p.g.game.want());p.go(.2);p.games.close();free(p,'the menu');assert(!s.fun);p.play();music(p);
  go();mine(p);p.games.stop();free(p,'called away');go();row(p);p.g.press('off');p.go(1.2);free(p,'no music');music(p);go();p.g.press('home');p.go(1.2);free(p,'on the shelf');assert(!p.g.out());
  // In every state of it, at any moment.
  music(p);for(let i=0;i<40;i++){go();const until_=random()*14;for(let t=0;t<until_&&p.g.at();t+=.25){if(st(p)==='mine'&&random()<.4)hit(p,random()<.8?p.g.game.want():floor(random()*4));p.go(.25,1/24)}const how=i%4;if(how===0)p.games.stop();else if(how===1)p.games.jump();else if(how===2){p.stick={x:.8,z:0};p.go(.5);p.stick=null}else{p.games.close();p.play();music(p)}free(p,'at any moment '+i)}
}
// ---- A row keeps its step with every tune, however long it is: a move never lasts twice as long as the one before, nor half as long.
{
  const p=alone(),said=[],emit=p.events.push.bind(p.events);p.events.push=e=>{if(e.what==='show')said.push([e.i,now]);return emit(e)};let now=0;const run=t=>{for(let n=round(t*60);n--;){const dt=(.8+.4*random())/60;now+=dt;p.drive(dt)}};
  for(let i=0;i<p.g.list.length;i++){
    p.g.press('off');run(.1);for(let k=0;k<=i;k++)p.g.press('next');run(.3);use(p,'speaker-dance');until(p,()=>st(p)==='show','nobody shows',run);
    // Far from the end of the tune: there the beat begins anew.
    for(const n of [4,5,6,7,8,9,10,12]){
      p.g.game.row=Array.from({length:n},(q,k)=>k%4);p.g.game.n=n-1;said.length=0;until(p,()=>st(p)==='mine','it is never my turn',run);assert.equal(said.length,n);
      const each=said.slice(1).map((q,k)=>q[1]-said[k][1]),lo=Math.min(...each),hi=Math.max(...each);assert(hi-lo<.14&&lo>.3,'tune '+i+', a row of '+n+': the moves last '+each.map(q=>q.toFixed(2)).join(' '));
      wrong(p,run);p.g.game.slips=0;p.g.now().t=2;until(p,()=>st(p)==='show','not once more',run)
    }
    p.g.leave()
  }
}
// ---- What he has reached stays, however he leaves: by the stick, the arrow, the menu, or because nobody presses any more.
for(const how of ['arrow','stick','menu','quiet','no music']){
  const p=alone();music(p);use(p,'speaker-dance');for(let n=1;n<=3;n++)row(p);mine(p);
  if(how==='arrow')p.games.jump();else if(how==='stick'){p.stick={x:0,z:1};p.go(.6);p.stick=null}else if(how==='menu')p.games.close();else if(how==='quiet')p.go(BORED+3);else{p.g.press('off');p.go(1.2)}
  assert(!p.g.at(),how);assert.equal(p.best.dance,3,'three rows are forgotten: '+how)
}
// ---- From the window: the card fetches the speaker and begins.
{
  const p=alone(),card=()=>p.games.menu().find(c=>c.id==='speaker-dance');put(p,4.6,-1.4);p.go(.2);assert(card());card().then();until(p,()=>p.g.at(),'the card does not begin it');assert(p.g.out()&&p.g.now());assert.equal(row(p),1);p.g.leave();p.g.press('off');p.go(.3);card().then();assert(p.g.at()&&p.g.now());p.g.leave();free(p,'the card')
}
// ---- A cat plays, and Lili, whom nobody plays, shows it to him (a cat in the flat leads her, see crew.js). The girl looks on and sees every move of both.
const meet=(f,...list)=>{f.run(2);list.forEach(([p,x,z])=>put(p,x,z));f.run(.3)},rests=(f,why)=>{for(const p of f.players)for(const h of heroes){const b=p.house.body(h);assert(!p.house.here(h)||b.y<.03||p.house.crew.here(h)&&h!==p.hero,why+': '+h+' floats at '+b.y);if(p.house.here(h)&&p.house.crew.mine(h))assert(nav.valid(b.x,b.z,.2),why+': '+h+' stands in the furniture')}};
for(let k=0;k<3;k++){
  const f=flats({lag:k?[.05,.6]:[.03,.12]}),a=f.join('red','A'),b=f.join('girl','B'),go=t=>f.run(t);meet(f,[a,4.3,-1.0],[b,5.0,-.6]);f.lose=k===2?.2:0;const lili=a.house.body('dog');assert(a.house.crew.mine('dog'));
  a.g.press('next');f.run(1.5);b.events.length=0;use(a,'speaker-dance');until(a,()=>st(a)==='show','nobody shows',go);assert.equal(a.g.at().show,'dog');assert(gap(lili,stage.show)<.5,'Lili is not there');assert(gap(a.s.p,stage.beside)<.2);
  until(a,()=>a.g.acts.dog,'she does not show it',go);const first=a.g.game.row[0];assert.equal(a.g.acts.dog.m,steps[first]);assert.equal(a.g.bubble().h,'dog');assert.equal(a.g.pal.m,-1,'the speaker shows it too');
  for(let n=1;n<=4;n++)assert.equal(row(a,go),n);f.run(1);const seen=h=>b.events.filter(e=>e.what==='step'&&e.h===h).map(e=>e.m);
  if(!k){assert.deepEqual(seen('red'),[].concat(...[1,2,3,4].map(n=>a.g.game.row.slice(0,n))),'she does not see what he does');assert(seen('dog').length>=10)}else assert(seen('red').length>=(k===2?5:10),seen('red').length);
  // Behind paws she laughs, then the same once more. In the end all of them dance.
  wrong(a,go);assert(a.g.acts.dog&&moves[a.g.acts.dog.m]==='giggle');f.run(1);if(k<2)assert(b.count('oops')>=1);wrong(a,go);b.events.length=0;until(a,()=>st(a)==='wild','no wild dance',go);f.run(1.2);assert(a.g.acts.dog&&a.g.acts.red);assert(k===2||b.count('party')>=1);
  f.run(4);assert(!a.g.at()&&!st(a));f.run(9);assert(a.events.some(e=>e.what==='step'&&e.h==='dog'),'she never dances for herself again');rests(f,'over');assert(a.told<150&&b.told<30,'too many words '+[a.told,b.told])
}
// ---- Somebody becomes Lili while she shows: the speaker goes on in the same moment. And her player goes again.
{
  const f=flats(),a=f.join('girl','A'),go=t=>f.run(t);meet(f,[a,4.3,-1.0]);a.g.press('next');f.run(.5);use(a,'speaker-dance');row(a,go);row(a,go);until(a,()=>st(a)==='show'&&a.g.game.i===1,'nobody shows',go);
  const d=f.join('dog','D');f.run(.4);assert(a.g.at(),'it ends when Lili gets a player');assert.equal(row(a,go),3);until(a,()=>st(a)==='show'&&a.g.game.i>0,'nobody shows',go);assert(a.g.pal.m>=0&&!a.g.bubble().h,'nobody shows it now');assert(a.g.box().size>1.2);assert.equal(row(a,go),4);
  // Both at once, each for himself: two places, and each sees the other.
  put(d,4.4,-1.2);f.run(.5);d.events.length=0;use(d,'speaker-dance');until(d,()=>st(d)==='mine','it is not his turn',go);assert(a.g.at()&&d.g.at());assert(gap(a.house.body('dog'),a.s.p)>.4,'one stands in the other');hit(d,d.g.game.want());f.run(1);assert(a.events.some(e=>e.what==='step'&&e.h==='dog'));row(a,go);f.run(.6);assert(d.events.some(e=>e.what==='step'&&e.h==='girl'));
  // Her page stands still, then it goes on where it was; he plays on meanwhile.
  mine(a,go);a.asleep=true;const n=a.g.game.n;for(let i=0;i<3;i++)row(d,go);a.asleep=false;f.run(.5);assert(a.g.at()&&a.g.game.n===n);assert.equal(row(a,go),n+1);
  // She vanishes in the middle of a move, without a word.
  mine(a,go);hit(a,a.g.game.want());f.leave(a,true);f.run(3);assert(!d.g.acts.girl&&d.g.at());row(d,go);d.g.leave();f.run(1);free(d,'she has gone');rests(f,'she has gone')
}
// ---- He sees the speaker dance as she does, although only one word goes over the line for a whole row; another game begins; the music goes.
{
  const f=flats(),a=f.join('girl','A'),b=f.join('cat','B'),d=f.join('dog','D'),r=f.join('red','R'),go=t=>f.run(t);meet(f,[a,4.3,-1.0],[b,4.9,-1.0],[d,5.1,-.5],[r,4.3,-.5]);a.g.press('next');f.run(1);use(a,'speaker-dance');assert.equal(a.g.at().show,'','somebody who is played has to show it');
  row(a,go);row(a,go);until(a,()=>a.g.game.i===3,'nobody shows',go);f.run(.6);assert(b.g.pal.k>.5&&b.g.box().size>1.3,'he does not see it alive');assert.equal(b.g.bubble(),null);const told=b.told;row(a,go);f.run(12);assert(b.told-told<4,'whoever looks on talks');
  // She leaves in the middle of a row: it falls asleep on his screen as well, and does not dance to the end for nobody.
  until(a,()=>st(a)==='show'&&a.g.game.i===2||st(a)==='mine'&&hit(a,a.g.game.want())&&0,'nobody shows',go);a.g.leave();f.run(1.6);assert.equal(b.g.pal.k,0,'the speaker goes on dancing for nobody');f.run(.5);use(a,'speaker-dance');row(a,go);
  // All four at once: nobody stands in another.
  for(const p of [b,d,r]){f.run(.3);use(p,'speaker-dance')}for(const p of f.players)until(p,()=>st(p)==='mine','no turn for '+p.hero,go);const all=f.players;for(const p of all)for(const q of all)if(p!==q)assert(gap(p.s.p,q.s.p)>.35,p.hero+' stands in '+q.hero);
  // The girl is tall: a small one behind her would not see himself. The line goes from his place to the lens, which stands between him and the speaker.
  const girl=a.s.p;for(const p of [b,d,r]){const v=p.games.view(),q=p.s.p,k=(girl.z-q.z)/(v.z-q.z);assert(girl.z<q.z+.2||abs(q.x+(v.x-q.x)*k-girl.x)>.3,p.hero+' dances behind her: '+[q.x,q.z,girl.x,girl.z,v.x,v.z].map(n=>n.toFixed(2)))}
  assert(d.rounds.start('other'));f.run(.5);assert(!d.g.at(),'the round has to wait for her dance');assert(a.g.at()&&b.g.at(),'the round of another throws them off');for(const p of all)if(p!==d&&p.rounds.open&&p.games.action()&&p.games.action().id==='round-join')p.games.use();f.run(8);
  for(const p of all){p.g.leave()}f.run(8);use(a,'speaker-dance');row(a,go);b.g.press('off');f.run(2);assert(!a.g.at(),'she dances without music');b.g.press('next');f.run(1);use(a,'speaker-dance');row(a,go);b.g.press('next');f.run(1);assert(a.g.at(),'another song ends it');assert.equal(row(a,go),2);f.leave(a);f.run(9);rests(f,'all over');
  for(const p of f.players){assert.equal(p.g.pal.k,0,'the speaker never falls asleep');for(const h of heroes)assert(!p.g.acts[h]||!p.g.at())}
}
// ---- Whatever they do in whatever order, and a fifth of the words gets lost: in the end nobody floats, sticks or dances with himself.
for(let k=0;k<4;k++){
  const f=flats({lag:[.05,.5]}),names=['girl','cat','dog','red'],go=t=>f.run(t);let gone=0;f.lose=.2;for(let i=0;i<=k;i++)f.join(names[(i+k)%4],'P'+i);f.run(2);f.players.forEach((p,i)=>put(p,4.2+.3*i,-1-.2*i));f.run(.3);
  for(let n=0;n<220;n++){
    const p=f.players[floor(random()*f.players.length)],x=random();p.asleep=random()<.02;if(p.asleep){f.run(random()*9);p.asleep=false;continue}
    if(st(p)==='mine'&&x<.75)hit(p,random()<.85?p.g.game.want():floor(random()*4));else if(!p.g.at()&&p.g.now()&&x<.6)p.g.dance();else if(x<.62)p.g.press(p.g.now()?'next':'on');else if(x<.64)p.g.press('off');else if(x<.65)p.g.press('home');else if(x<.68)p.games.jump();else if(x<.70)p.games.stop();else if(x<.72){p.stick={x:random()-.5,z:.8};f.run(.5);p.stick=null}
    else if(x<.725)p.rounds.start('other');else if(x<.735&&f.players.length>1){const h=p.hero;gone+=p.count('row');f.leave(p,random()<.5);f.run(2);const q=f.join(h,'N');f.run(1);put(q,4.5,-1.1)}
    f.run(.1+random()*.6);for(const q of f.players)assert(!q.g.at()||q.games.view(),'no lens')
  }
  assert(f.players.reduce((n,p)=>n+p.count('row'),gone)>=5,'nobody has danced');f.lose=0;for(const p of f.players){p.g.leave();p.g.press('off')}f.run(14);rests(f,'the wild ones '+k);for(const p of f.players){free(p,'the wild ones '+k);assert.equal(p.g.pal.k,0);for(const h of heroes)assert(!p.g.acts[h],p.hero+' sees '+h+' dance for ever')}
}
console.log('PASS · dancing from memory: rows, the hand, two slips, the wild dance; Lili or the speaker shows; four at once, lost words, a page that sleeps')
