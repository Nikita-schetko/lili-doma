// Leaving and coming back in the middle of the games of the yard: a player goes home, closes the page, loads it
// anew, his tablet sleeps, he comes back as himself or as somebody else, in every phase and in every role. The
// others play on, nobody gets stuck, nothing stays behind. No page, no network; the line itself is in yard-link.mjs.
//   node tests/yard-leaving.mjs            some of each game, about a minute; SEED=1, 2 … others
//   WIDE=1 node tests/yard-leaving.mjs     every way at each game, about four minutes
//   ALL=1 node tests/yard-leaving.mjs      every phase × every way × every role, some minutes
//   ONLY=seek/hide/sleep/boss SEED=3  one of them, as the failure names it
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {post,reseed,random,nav} from './yard-post.mjs';
import {freely} from '../src/tickets.js';
import {floorY} from '../src/yard/layout.js';

const heroes=['girl','dog','cat','red'],seasons={battle:'winter',seek:'summer',worm:'summer',kids:'winter',sums:'summer',statue:'winter',potato:'summer',marks:'summer'};
const ways=['bye','close','silent','reload','crash','slowload','other','become','nap','sleep','sleepaway'],roles=['boss','star','guest'];
const R=p=>p.walk.games.rounds,key=p=>R(p).now()?R(p).now().key:'',{hypot,abs,min}=Math;
const games=Object.keys(seasons),only=process.env.ONLY,all=!!process.env.ALL;

// Who has the leading part besides the one who called: the seeker, the head of the train, the holder of the potato.
function star(p,name){
  const g=p.walk.games.find(name),n=g.now||{},s=g.seeker||n.seeker,pick=q=>typeof q==='number'?heroes[q]:q;
  const q=name==='seek'?pick(s!==undefined?s:R(p).now().order[0]):name==='potato'?pick(n.holder):name==='kids'?R(p).now().order[0]:R(p).now().order[1];
  return heroes.indexOf(q)>=0?q:R(p).now().order[0]
}
// ---- What a child does: runs to somebody or anywhere, presses the button now and then, holds it a little.
const minds=new Map();
function child(p){
  if(!R(p).now()||key(p)==='gather')return null;
  let m=minds.get(p);if(!m)minds.set(p,m={t:0,x:0,z:0,press:0});
  if((m.t-=1/20)<=0){m.t=.6+random()*1.6;const l=p.walk.lead(),q=p.crew.body(heroes[Math.floor(random()*4)]),x=q.x-l.x,z=q.z-l.z,d=hypot(x,z);
    if(d>.5&&random()<.6){m.x=x/d;m.z=z/d}else{const a=random()*6.28;m.x=Math.sin(a);m.z=Math.cos(a)}if(random()<.15)m.x=m.z=0}
  if((m.press-=1/20)<=0&&R(p).only()){m.press=.5+random();if(!p.walk.grab(false)&&!p.walk.grab(true))p.walk.press();if(random()<.2)p.walk.hop()}
  return m
}
const step=(y,s,input=child)=>y.run(s,input,1/20);
const still=()=>null,calm=[];
// Four places in the open where nothing begins.
for(let x=-6;x<9&&calm.length<4;x+=2.4)for(let z=10;z<16&&calm.length<4;z+=2.4)if(nav.valid(x,z,.6))calm.push([x,z]);

// ---- Nothing has stayed behind
const empty=o=>!o||typeof o!=='object'||Object.keys(o).every(k=>o[k]===0||o[k]===null||o[k]===undefined||o[k]===false||empty(o[k])&&typeof o[k]==='object');
// A story may begin by itself where somebody stands: the kitten, the bells, the hiding of Lili and the girl. That is no
// trace: it lets go when it is told to, and does not begin again where nothing is.
function clean(y,why){
  for(let i=0;;i++)try{tidy(y,why);return}catch(e){
    if(i>9)throw e;if(process.env.SHOW)console.log('  try',i,e.message.slice(0,200));
    if(i===4)y.players.forEach((p,k)=>{p.walk.stop();const l=p.walk.lead();Object.assign(l,{x:calm[k][0],z:calm[k][1],y:floorY,floor:floorY})});step(y,1.5,still)}
}
// Who has run over the court has the ball in his hands: that is no trace, and he walks with it.
const own=(p,b)=>!!(b.fun&&b.fun.hoop);
function tidy(y,why){
  for(const p of y.players){
    const w=p.walk,g=w.games,who=why+': '+p.hero+' ('+p.name+')';w.grab(false);
    assert.equal(R(p).now(),null,who+' still has a round, '+key(p));
    const busy=g.all.filter(q=>q.busy&&q.busy()).map(q=>q.name);assert(!busy.length,who+' is still busy: '+busy+' '+JSON.stringify(g.prompt()));
    assert(!g.only()&&!g.mute(),who+' is still kept from everything else');assert(!g.pink(),who+' has still a pink button');
    const seen=g.all.filter(q=>q.view&&q.view(1.3)).map(q=>q.name);assert(!seen.length,who+': the lens is stuck in '+seen);
    for(const h of heroes){
      const b=p.crew.body(h);if(b===w.cat&&!w.tom.out||b===w.mate&&!w.mate.out)continue;
      if(own(p,b))continue;const has=g.all.filter(q=>q.name!=='hoop'&&q.has&&q.has(b)).map(q=>q.name);assert(!has.length,who+': '+h+' is still had by '+has);
      assert(empty(b.fun),who+': a pose is left on '+h+' '+JSON.stringify(b.fun));assert(empty(b.fx),who+': something is left on '+h+' '+JSON.stringify(b.fx));
      for(const k of ['tilt','bank','sink','tumble','gone'])assert(abs(b[k]||0)<.02,who+': '+h+' has '+k+' '+b[k]);
      assert(!b.next&&!b.perch,who+': '+h+' is on his way somewhere');
      // On the ground, or on something one can stand on, Lili's back for instance.
      if(!w.away(b)&&!(b===w.cat&&w.tom.on)&&!(b===w.mate&&w.mate.on)){const q={x:b.x,y:b.y+.02,z:b.z},y=w.nav.move(q,0,0,.05);assert(b.air||abs(b.y-y)<.06,who+': '+h+' hangs at '+b.y.toFixed(2)+' over '+y.toFixed(2));if(h==='girl')assert(b.y<floorY+.4,who+': the girl is up at '+b.y)}
    }
  }
  // Everybody sees everybody where he is.
  for(const p of y.players)for(const q of y.players)if(p!==q){const a=p.crew.body(q.hero),b=q.crew.body(q.hero);assert(hypot(a.x-b.x,a.z-b.z)<.5&&abs(a.y-b.y)<.3,why+': '+p.hero+' sees '+q.hero+' '+hypot(a.x-b.x,a.z-b.z).toFixed(2)+' m away, '+(a.y-b.y).toFixed(2)+' up')}
}
// He walks where the stick leads: some way in one of the directions.
function walks(y,P,why){
  const from=P.map(p=>({p,best:0,x:0,z:0}));
  for(let i=0;i<4&&from.some(q=>q.best<.5);i++){
    for(const q of from){const l=q.p.walk.lead();q.x=l.x;q.z=l.z}
    step(y,.7,p=>P.includes(p)?{x:Math.sin(i*1.571+.5),z:Math.cos(i*1.571+.5)}:null);
    for(const q of from){const l=q.p.walk.lead();q.best=Math.max(q.best,hypot(l.x-q.x,l.z-q.z))}
  }
  for(const q of from)assert(q.best>.5,why+': '+q.p.hero+' ('+q.p.name+') cannot walk, '+q.best.toFixed(2)+' m, act '+q.p.walk.act+', busy '+q.p.walk.games.all.filter(g=>g.busy&&g.busy()).map(g=>g.name))
}

// The browser has thrown the page away and loads it again: his place was his all the time, nobody hears that he was gone.
// The clock of the new page begins at nought.
function crash(y,p){const i=heroes.indexOf(p.hero),name=y.seats[i];y.silence(p);step(y,1.6);y.seats[i]=null;return y.join(p.hero,name,.5-y.t)}
// Whoever has come back with an empty page and walks about does so for all the others too.
function known(y,back,why){
  const free=()=>!back.walk.games.busy()&&!back.walk.busy()&&!R(back).only(),bad=()=>y.players.filter(p=>p!==back).map(p=>{const b=p.crew.body(back.hero),q=back.walk.lead(),has=p.walk.games.all.filter(g=>g.name!=='hoop'&&g.name!=='lili'&&g.has&&g.has(b)).map(g=>g.name),d=hypot(b.x-q.x,b.z-q.z);return has.length||d>1?p.hero+' sees him '+d.toFixed(1)+' m away, had by '+has:''}).filter(Boolean);
  for(let i=0;i<5&&free()&&bad().length;i++)step(y,1,still);if(free())assert(!bad().length,why+': '+back.hero+' is back, but '+bad().join(', '))
}

// ---- One yard: a round up to the phase, somebody goes in his way, the others go on, the end.
function scene(name,phase,way,role,seed){
  const why=[name,phase,way,role].join('/');reseed(1000+seed);minds.clear();
  // Every ticket is counted: a round that never began gives it back.
  const purse={A:0,B:0,C:0,D:0},till=who=>Object.assign({},freely,{asks:()=>true,take:()=>{purse[who]++;return true},back:()=>{purse[who]--}});
  const spare=way==='other'||way==='become',y=post({lag:[.03,.25],season:seasons[name]}),given=heroes.map((h,i)=>i);
  const cast=(spare?given.slice().sort(()=>random()-.5).slice(0,3):given).map(i=>y.join(heroes[i],'ABCD'[i]));
  step(y,1.2,still);
  const boss=cast[Math.floor(random()*cast.length)];assert(R(boss).start(name),why+' does not begin: '+R(boss).why(name));step(y,.6,still);
  // A child who is somewhere in the middle of something comes too.
  for(const p of cast)if(p!==boss)assert(R(p).join(),why+': '+p.hero+' cannot join');step(y,.8,still);
  for(let i=0;i<400&&key(boss)!==phase;i++){if(key(boss)!=='gather'&&i%4===3)R(boss).now().next();step(y,.7)}
  assert.equal(key(boss),phase,why+' never comes to it');step(y,phase==='gather'?.2:.3+random()*2.4);if(key(boss)!==phase&&phase!=='gather')return why+' (over)';
  const lead=phase==='gather'?'':star(boss,name),who=role==='boss'?boss:cast.find(p=>role==='star'?p.hero===lead:p!==boss&&p.hero!==lead)||cast.find(p=>p!==boss),{hero}=who,late=cast.filter(p=>p!==who),free=heroes.find(h=>!cast.some(p=>p.hero===h));
  let back=null;
  const gone=s=>{step(y,s);for(const p of late)assert(!R(p).now()||!R(p).now().players().some(h=>h===hero&&!p.crew.here(h)&&!R(p).now().card.bots),why+': '+hero+' is still in the round of '+p.hero)};
  if(way==='bye'){R(who).quit();step(y,.2);y.leave(who);gone(7)}
  else if(way==='close'){y.leave(who);gone(7)}
  else if(way==='silent'){y.silence(who);gone(7);y.forget(hero);gone(1)}
  else if(way==='reload'){y.leave(who);step(y,2);back=y.join(hero,who.name)}
  else if(way==='crash'){back=crash(y,who)}
  else if(way==='slowload'){y.leave(who);step(y,8);back=y.join(hero,who.name)}
  else if(way==='other'){y.leave(who);step(y,3);back=y.join(free,who.name)}
  else if(way==='become'){back=who;y.move(who,free)}
  else if(way==='nap'){who.asleep=true;step(y,2.5);who.asleep=false;back=who}
  else if(way==='sleep'){who.asleep=true;step(y,15);who.asleep=false;back=who}
  else{who.asleep=true;step(y,10);y.silence(who);y.forget(hero);step(y,20);y.players.push(who);y.seats[heroes.indexOf(hero)]=who.name;who.asleep=false;for(const p of y.players)p.crew.sit(y.seats);back=who}
  // Whoever has come back plays with them or walks about.
  if(back){step(y,3);if(!R(back).now()||!R(back).now().in(back.hero)){if(R(back).now()&&R(back).now().key!=='end'&&random()<.5&&R(back).open())R(back).join();else{walks(y,[back],why+', back');known(y,back,why)}}}
  step(y,3);
  // Everybody who is in it is in the same round and at the same place in it.
  const live=y.players.filter(p=>R(p).now()),set=new Set(live.map(p=>R(p).now().id+' '+key(p)));
  if(live.length&&set.size>1){step(y,2.6);const again=new Set(y.players.map(p=>R(p).now()?R(p).now().id+' '+key(p):'none'));assert(again.size===1,why+': they are in different rounds: '+[...again])}
  // To its end, with the hands of whoever is the boss now.
  for(let i=0;i<60&&y.players.some(p=>R(p).now()&&key(p)!=='end');i++){for(const p of y.players)if(R(p).now()&&key(p)!=='gather'&&i>2)R(p).now().next();step(y,1)}
  for(const p of y.players)assert(!R(p).now()||key(p)==='end',why+': it never ends for '+p.hero+', '+key(p));
  const lists=y.players.map(p=>R(p).view()).filter(Boolean).map(v=>v.list);for(const l of lists)assert(Array.isArray(l)&&l.every(q=>q.title&&q.icon),why+': no kind word');
  step(y,13,still);clean(y,why);walks(y,y.players,why);
  assert(Object.keys(purse).every(k=>purse[k]>=0&&purse[k]<2));
  return why
}

// ---- The other games: somebody begins, a friend gets on too, others stand by. Then one of them goes in his way.
const rides={swing:'summer',spin:'summer',climb:'winter',gym:'summer',hoop:'summer',bells:'winter',bike:'summer',sleigh:'winter',slip:'winter',slide:'summer',sled:'winter',snow:'winter',snowman:'winter',seesaw:'summer',cats:'summer',wash:'winter'},hours=[.8,3,7,14];
const crews={sleigh:g=>g.run.on?g.run.acts:{},sled:g=>g.run.ride?g.run.ride.acts:{},slip:g=>g.run.acts,spin:g=>g.on,gym:g=>g.on,climb:g=>g.on,swing:g=>g.seats.reduce((o,s)=>{if(s.h)o[s.h]=1;return o},{})};
// To the place, and whatever the yellow button says there.
function begin(p,name){
  const w=p.walk,g=w.games,card=g.menu().find(c=>c.id===name),wish=card?null:name==='seesaw'?null:g.find(name).wish&&g.find(name).wish(),at=card&&card.at||wish&&wish.at||name==='seesaw'&&{x:9.4,z:-1.7};
  if(at){const l=w.lead();let q={x:at.x,z:at.z};for(let i=0;i<60&&!w.nav.valid(q.x,q.z,.26);i++)q={x:at.x+Math.sin(i*2.4)*.05*i,z:at.z+Math.cos(i*2.4)*.05*i};l.x=q.x;l.z=q.z;l.y=l.floor=floorY}
  if(card&&card.off)return false;if(card)(card.then||card.go)();else w.press();return true
}
// Presses and holds what there is, seldom the arrow: that one gets off.
function rider(p){
  let m=minds.get(p);if(!m)minds.set(p,m={t:0,x:0,z:0,press:.4+random()});
  if((m.press-=1/20)<=0){m.press=.35+random()*.8;if(!p.walk.grab(false)&&!p.walk.grab(true))p.walk.press();if(random()<.06)p.walk.hop()}
  if(!p.walk.games.busy()&&!p.walk.busy()){m.x=m.z=0;return m}
  if((m.t-=1/20)<=0){m.t=.5+random();const a=random()*6.28;m.x=Math.sin(a);m.z=Math.cos(a)}return m
}
function outing(name,hour,way,role,seed){
  const why=[name,hour,way,role].join('/');reseed(2000+seed);minds.clear();
  const spare=way==='other'||way==='become',y=post({lag:[.03,.25],season:rides[name]}),given=heroes.map((h,i)=>i),cast=(spare?given.slice().sort(()=>random()-.5).slice(0,3):given).map(i=>y.join(heroes[i],'ABCD'[i]));
  // Whom it likes best: the bicycle is for the girl, Lili pulls the sledge.
  const first=cast.find(p=>p.hero===(name==='bike'?'girl':name==='sleigh'?'dog':''))||cast[Math.floor(random()*cast.length)],rest=cast.filter(p=>p!==first);
  step(y,1.2,still);begin(first,name);step(y,1.4,p=>null);
  const second=rest[Math.floor(random()*rest.length)];{const l=second.walk.lead(),q=first.walk.lead();l.x=q.x+.7;l.z=q.z+.3;l.y=l.floor=floorY;if(!y.players[0].walk.nav.valid(l.x,l.z,.25)){l.x=q.x-.6;l.z=q.z-.4}}
  step(y,.4,still);if(second.walk.action())second.walk.press();else begin(second,name);
  step(y,+hour,p=>p===first||p===second?rider(p):null);
  if(process.env.SHOW)console.log(why,first.hero,first.walk.games.all.filter(g=>g.busy&&g.busy()).map(g=>g.name)+' '+(first.walk.act||''),'·',second.hero,second.walk.games.all.filter(g=>g.busy&&g.busy()).map(g=>g.name)+' '+(second.walk.act||''));
  const who=role==='boss'?first:second,{hero}=who,free=heroes.find(h=>!cast.some(p=>p.hero===h));let back=null;
  const play=s=>step(y,s,p=>p===first||p===second?rider(p):null);
  if(way==='bye'){who.walk.stop();step(y,.2);y.leave(who);play(6)}
  else if(way==='close'){y.leave(who);play(6)}
  else if(way==='silent'){y.silence(who);play(9);y.forget(hero);play(1)}
  else if(way==='reload'){y.leave(who);play(2);back=y.join(hero,who.name)}
  else if(way==='crash'){back=crash(y,who)}
  else if(way==='slowload'){y.leave(who);play(8);back=y.join(hero,who.name)}
  else if(way==='other'){y.leave(who);play(3);back=y.join(free,who.name)}
  else if(way==='become'){back=who;y.move(who,free)}
  else if(way==='nap'){who.asleep=true;play(2.5);who.asleep=false}
  else if(way==='sleep'){who.asleep=true;play(15);who.asleep=false}
  else{who.asleep=true;play(10);y.silence(who);y.forget(hero);play(20);y.players.push(who);y.seats[heroes.indexOf(hero)]=who.name;who.asleep=false;for(const p of y.players)p.crew.sit(y.seats)}
  if(back){step(y,3,still);walks(y,[back],why+', back');known(y,back,why)}
  play(4);
  // Who sits on it is no secret: all of them see the same riders, though one has slept.
  if(crews[name]){let l;for(let i=0;i<8;i++){step(y,1,still);l=y.players.map(p=>heroes.filter(h=>crews[name](p.walk.games.find(name))[h]).join('+')||'nobody');if(l.every(q=>q===l[0]))break}assert(l.every(q=>q===l[0]),why+': they see different riders: '+l)}
  // Those who are still up there get off as the page lets them: the cross, the door home and the weather all do this.
  for(const p of y.players){p.walk.grab(false);p.walk.stop();R(p).quit()}
  step(y,6,still);clean(y,why);walks(y,y.players,why);return why
}

// ---- Which of them. By default every phase, every way and every role of each game at least once.
const steps={},names=games.concat(Object.keys(rides));{const y=post({season:'winter'}),a=y.join('girl','A');for(const c of R(a).cards)steps[c.name]=['gather'].concat(c.phases.map(q=>q[0]),['end'])}
assert.deepEqual(Object.keys(steps).sort(),games.slice().sort(),'a new round wants to be tried here too');
function plan(name){
  const out=[],list=rides[name]?hours:name==='sums'?['gather','ask1','show1','ask3','show5','end']:steps[name];
  if(all||only)for(const f of list)for(const w of ways)for(const r of roles)out.push([f,w,r]);
  else{const n=Math.max(ways.length,list.length),k=names.indexOf(name);for(let i=0;i<n;i++)out.push([list[(i+k)%list.length],ways[i%ways.length],roles[(i+k)%3]])}
  // In short: a few of them, others at each game, so that every way and every role comes up somewhere.
  if(!all&&!only&&!process.env.WIDE){const n=rides[name]?1:3,k=names.indexOf(name)*3+(+process.env.SEED||0)*n,l=out.splice(0);for(let i=0;i<n;i++)out.push(l[(k+i)%l.length])}
  return out.map(([f,w,r])=>[name,f,w,r,Array.from(name+f+w+r).reduce((n,c)=>(n*31+c.charCodeAt(0))%9973,+process.env.SEED||0)])
}
const part=process.env.PART,play=q=>(rides[q[0]]?outing:scene)(...q);
if(only){const [n,f,w,r]=only.split('/');for(const q of plan(n))if(q[1]==f&&(!w||q[2]===w)&&(!r||q[3]===r)){play(q);console.log('ok',q.join('/'))}}
else if(part){
  const bad=[];let n=0;for(const q of plan(part)){try{play(q);n++}catch(e){bad.push(q.join('/')+'\n    '+String(e.stack||e).split('\n').slice(0,all?2:5).join('\n    '))}}
  console.log(part+': '+n+' of '+(n+bad.length));for(const b of bad)console.log('  FAIL '+b);process.exitCode=bad.length?1:0
}else{
  // Each game in a process of its own, two at a time (JOBS=4: four).
  const file=fileURLToPath(import.meta.url),wait=names.slice(),said=[];let broken=0;
  const work=async()=>{for(;;){const g=wait.shift();if(!g)return;await new Promise(done=>{const c=spawn(process.execPath,[file],{env:Object.assign({},process.env,{PART:g}),stdio:['ignore','pipe','inherit']});let text='';c.stdout.on('data',d=>text+=d);c.on('close',code=>{if(code)broken++;said.push(text.trim());done()})})}};
  await Promise.all(Array.from({length:+process.env.JOBS||2},work));
  if(broken){console.log(said.join('\n'));process.exit(1)}
  console.log('PASS · кто ушёл и вернулся посреди игры во дворе: '+said.join('; '))
}
