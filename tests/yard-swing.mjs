// The hanging swings in Node: one to four players, a bad line, thumbs that do anything, leaving in the
// middle. No page and no network, see yard-post.mjs. Prints every part, ends by itself.
import assert from 'node:assert/strict';
import {post,nav,gap,reseed} from './yard-post.mjs';
import {list} from '../src/yard/games.js';
import {freely} from '../src/tickets.js';
import {swingMedals,farJump} from '../src/yard/play/swing.js';
import * as F from '../src/yard/play/swing-films.js';
import {swingParts,swingRecipes,swingGaps,swingIcons} from '../src/yard/play/swing-parts.js';

const {heroes,rig,zone}=F,rnd=(()=>{let s=9241;return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)})();
const G=p=>p.walk.games.find('swing'),own=p=>p.walk.who==='cat'?p.walk.cat:p.walk[p.walk.who],say=t=>console.log('ok',t);
const events={},log=(p,what)=>p.log.filter(l=>l[0]==='game'&&l[1].game==='swing'&&l[1].what===what).map(l=>l[1]),medals=p=>log(p,'medal').map(d=>d.id);
const place=(p,i,back)=>{const d=F.door(i,back),b=own(p);b.x=d.x;b.z=d.z;b.goal=null;b.way=[]};
const until=(y,f,most,input)=>{for(let t=0;t<most;t+=.1){if(f())return t;y.run(.1,input)}return -1};
const seat=p=>G(p).seats[G(p).my.seat],sits=p=>G(p).my.on==='ride'&&seat(p).stage==='on';
// A child who has understood it: presses in the green part, and only while it is too low. `when` says
// how good the push shall be: 3 red, 2 green, 1 orange, 0 nothing.
const now=p=>{const q=G(p).gauge();return q?F.gradeOf(q.value,seat(p).m):-1};
const swingTo=(p,A,when=2)=>{const s=seat(p);if(sits(p)&&now(p)===when&&s.A<A&&G(p).now.time-(s.pumpAt||-9)>1.5)G(p).press()};
// Nobody else about: the friends whom the game leads are far away.
const alone=p=>{const w=p.walk;for(const h of heroes){const b=G(p).body(h);if(b&&b!==own(p)&&!w.away(b)){b.x=-20;b.z=-4;b.goal=null}}};
function grounded(p,why){
  const w=p.walk;
  for(const h of heroes){
    const b=G(p).body(h);if(!b||(h==='cat'||h==='red')&&!((h===(w.skin||'cat')?w.tom:w.mate)||{}).out||b.perch||w.away(b))continue;
    assert(Math.abs(b.y-.018)<.03||b.air,`${why}: ${h} hangs at ${b.y}`);assert(nav.valid(b.x,b.z,.15),`${why}: ${h} stands in something ${b.x.toFixed(2)} ${b.z.toFixed(2)}`);
    assert(!b.fun||!b.fun.swing,`${why}: ${h} still sits`);assert(!b.tilt&&!b.bank&&!b.tumble&&!b.sink,`${why}: ${h} is askew`);assert(!b.fx||!b.fx.swing,`${why}: ${h} keeps his snow`)
  }
}
const quiet=p=>{const g=G(p);return !g.my.on&&!g.seats.some(s=>s.h&&!p.walk.away(g.body(s.h)))&&!Object.keys(g.jobs).length};
const start=(hero,season='summer',more)=>{reseed();const y=post({season,...more}),p=y.join(hero,'A');y.run(.4);return [y,p]};

// ---- The list, and room for everything
assert(list.findIndex(g=>g[0]==='swing')>list.findIndex(g=>g[0]==='rounds'));assert(swingMedals.length===3&&swingMedals.every(m=>m.id&&m.name&&m.hint&&m.icon));
for(const i of [0,1])for(const back of [false,true])assert(nav.valid(F.door(i,back).x,F.door(i,back).z,.24),`no way to the seat ${i} ${back}`);
for(const w of F.watch)assert(nav.valid(w.x,w.z,.24),'nobody can look on from '+w.x);
for(const h of heroes)for(const A of [0,.6,1.3])for(const i of [0,1])assert(nav.valid(F.seatX(i),F.behind({i,A},h),.18)||F.behind({i,A},h)>rig.z-rig.d/2-.2,'no room to push');
for(let z=rig.z+1.2;z<rig.z+7.2;z+=.3)assert(nav.valid(rig.x,z,.27),'the lane is not free at '+z);
say('the way, the seats, the lane');

// ---- Every pose is made of numbers, and nobody jumps from one picture to the next
{
  const o=F.pose(),q=F.pose();let films=0;
  for(const winter of [true,false])for(const h of heroes)for(const i of [0,1]){
    const s={i,a:0,v:0,A:.5,twist:0,side:0,slack:0,hit:9,t:3,sleep:0,yawn:0,joy:1,fear:0,huh:9,wob:9,kick:0,brake:0,trick:0,tk:0,out:0,meet:rig.x};
    for(const [k,vs] of Object.entries({a:[-1.3,0,1.3],sleep:[1],fear:[1],slack:[1],tk:[1],brake:[1],out:[1],twist:[5],side:[.3]}))for(const v of vs)for(const trick of [0,1,2]){
      F.fresh(o);F.seated(Object.assign({},s,{[k]:v,trick}),h,o);for(const n in o.f)assert(Number.isFinite(o.f[n])&&Math.abs(o.f[n])<=7,`${h} ${k}=${v}: ${n} is ${o.f[n]}`);for(const n of ['x','y','z','h','tilt','bank'])assert(Number.isFinite(o[n]),h+' '+n);o.rope.forEach(v=>assert(Number.isFinite(v)))
    }
    for(const [kind,n,far,a,v] of [[F.JUMP,0,4,.5,2.3],[F.JUMP,0,1.3,.1,.8],[F.THROWN,0,3.4,1.2,.3],[F.THROWN,1,3.4,1.2,.3],[F.THROWN,2,3.4,1.2,.3],[F.STEP,0,.6,.1,.2],[F.SLIP,0,0,-.5,-1.5],[F.SLIP,0,0,-.1,-.2]]){
      Object.assign(s,{a,v,A:F.ampOf(a,v)});F.fresh(o);F.seated(s,h,o);const f=F.flight(h,i,kind,n,o.x,Math.max(0,o.y),o.z,a,kind===F.SLIP?o.x:rig.x,kind===F.SLIP?rig.z+.4:Math.max(rig.z+1.14,o.z+far),kind===F.SLIP?F.returns(a,v):0);films++;
      let l=null;for(f.t=0;f.t<=f.end;f.t+=1/60){F.fresh(q);F.flying(f,q,winter);for(const n in q.f)assert(Number.isFinite(q.f[n])&&Math.abs(q.f[n])<=7,`${h} ${kind}/${n}: ${q.f[n]}`);
        assert(q.y>=0&&q.y<4.6,`${h} flies at ${q.y}`);if(l)assert(Math.hypot(q.x-l[0],q.y-l[1],q.z-l[2])<.26,`${h} jumps in film ${kind}.${n} at ${f.t.toFixed(2)}: ${Math.hypot(q.x-l[0],q.y-l[1],q.z-l[2]).toFixed(2)}`);l=[q.x,q.y,q.z]}
      assert(q.y<.05&&Math.abs(q.tumble%1)<.01,`${h} ends film ${kind}.${n} at ${q.y} turned by ${q.tumble}`);const sc=F.score(f);assert(sc.every((c,k)=>c[0]<f.end&&(!k||c[0]>=sc[k-1][0])),'the noises of '+kind+n)
    }
  }
  say(films+' flights')
}

// ---- One player with the friends of the game, each hero, both seasons
for(const season of ['summer','winter'])for(const hero of ['girl','dog','cat']){
  const [y,p]=start(hero,season),g=G(p),name=season+' '+hero;
  place(p,0);y.run(.1);assert(g.offers(own(p)).some(o=>o.id==='swing'),name+': no button at the swing');
  const w=g.wish();assert(w&&w.rank===2,'the wish');assert(g.menu()[0].id==='swing'&&nav.valid(g.menu()[0].at.x,g.menu()[0].at.z,.2));
  // Knowing nothing one is pushed by a friend, and it sings without a finger on the button.
  assert(g.sit());assert(until(y,()=>sits(p),4)>=0,name+' does not get on');assert(until(y,()=>log(p,'shove').length>=3,26)>=0,name+': the friends do not push');
  assert(seat(p).A>zone.good,name+': three pushes are not enough: '+seat(p).A);assert(log(p,'note').length>2,name+': no song');
  assert(log(p,'off').every(o=>o.who!==hero),name+' flies off without having done anything');
  // Kept just right the whole tune comes, and the friend beside takes the paw.
  assert(until(y,()=>medals(p).includes('swing-tune'),60,q=>{swingTo(q,9)})>=0,name+': the tune does not end');
  assert(until(y,()=>medals(p).includes('swing-paws'),60,q=>{swingTo(q,.78)})>=0,name+': no paw in paw, '+g.now.claps);
  // The arrow in front, half way up: a long way, and a flag.
  assert(until(y,()=>seat(p).A>.98,20,q=>{swingTo(q,1.02)})>=0);assert(until(y,()=>seat(p).a>.36&&seat(p).v>1.4,6)>=0);assert(p.walk.hop());
  assert(until(y,()=>g.my.on==='after',8)>=0,name+' does not come down');assert(log(p,'far').length===1&&g.flags[p.hero].paws>=farJump&&medals(p).includes('swing-fly'),name+': '+JSON.stringify(log(p,'far')));
  assert(own(p).z>rig.z+3&&own(p).z<rig.z+7.3);
  assert(until(y,()=>quiet(p),9)>=0,name+': '+JSON.stringify([g.my.on,g.seats.map(s=>s.h+s.stage),Object.keys(g.jobs)]));y.run(1);grounded(p,name);
  // And too high: thrown off, on his feet again with a laugh.
  place(p,1);y.run(.1);assert(g.sit());const n=log(p,'off').length;assert(until(y,()=>log(p,'off').some((o,i)=>i>=n&&o.who===p.hero&&o.kind===F.THROWN),90,q=>{swingTo(q,9,seat(q).A>.9?3:2)})>=0,name+' is never thrown off');
  assert(until(y,()=>!g.my.on||g.my.on==='after',9)>=0);assert(log(p,'film').some(o=>o.cue==='laugh'));until(y,()=>quiet(p),12);y.run(.5);grounded(p,name+' thrown')
}
say('every hero with the friends of the game, both seasons');

// ---- Alone, with nobody near: to sleep, awake, all three landings, the stick, the arrow at a bad moment
for(const hero of ['girl','dog','cat']){
  const [y,p]=start(hero),g=G(p);place(p,0);alone(p);assert(g.sit());y.run(1.2);alone(p);assert(sits(p));
  assert(until(y,()=>{alone(p);return log(p,'asleep').length},40)>0,hero+' does not fall asleep');assert(log(p,'yawn').length>=2);y.run(4);assert(log(p,'snore').length);assert.equal(g.prompt().id,'swing-wake');
  assert(g.press());y.run(.2);assert(log(p,'huh').length&&!seat(p).asleep,'does not wake up');
  // Pressed at the wrong moment, or all the time: funny, never a punishment, and never high.
  let k=0;for(let i=0;i<300;i++){y.run(.1);alone(p);g.press();k=Math.max(k,seat(p).A)}assert(sits(p)&&log(p,'miss').length>3&&log(p,'miss').length<31&&k<.95&&k>zone.good,`${hero} hammers: ${log(p,'miss').length} ${k}`);
  // Alone he gets high as well.
  assert(until(y,()=>{alone(p);return seat(p).A>.75},30,q=>{swingTo(q,.8)})>=0,hero+' alone: '+seat(p).A);
  // The stick to the side: the ropes wind up, a joke, and back with a whirl.
  y.run(.7,()=>({x:1,z:0}));assert(seat(p).tk>.9&&Math.abs(seat(p).twist)<.9&&log(p,'fool').length===1,hero+' does not play the fool');y.run(4,()=>({x:1,z:0}));assert(Math.abs(seat(p).twist)>5&&seat(p).tk<.1&&sits(p),hero+' does not twist: '+seat(p).twist);y.run(5);assert(log(p,'giddy').length===1&&Math.abs(seat(p).twist)<1.2,'it does not unwind '+seat(p).twist);
  assert(until(y,()=>{alone(p);return seat(p).A>.75},30,q=>{swingTo(q,.8)})>=0);
  // Backwards: plop, and the seat comes back.
  assert(until(y,()=>seat(p).a<-.2&&seat(p).v<-.8,5)>=0);p.walk.hop();y.run(.1);assert.equal(log(p,'off').pop().kind,F.SLIP);y.run(4.5);assert(log(p,'film').some(o=>o.cue===(hero==='cat'?'whizz':'bonk')),hero+' is missed by the seat');until(y,()=>quiet(p),6);grounded(p,hero+' slipped');
  // Feet down: the stick ahead, and he stands there.
  place(p,1);y.run(.1);assert(g.sit());assert(until(y,()=>sits(p),4)>=0);until(y,()=>{alone(p);return seat(p).A>.6},30,q=>{swingTo(q,.65)});assert(until(y,()=>g.my.on!=='ride',4,()=>({x:0,z:1}))>=0,hero+' cannot get off');y.run(1.2);assert.equal(log(p,'off').pop().kind,F.STEP);grounded(p,hero+' stepped off')
}
say('to sleep, awake, misses, the twist, plop, feet down');

// ---- The rhythm: what is green gets narrower the higher one is, red grows at the end
{
  let w=9,hot=2;for(let A=.2;A<1.15;A+=.05){const m=F.marks(A);assert(m.near<m.from&&m.from<m.to&&m.to<=m.hot&&m.hot<=1&&m.near>=0,'the colours at '+A.toFixed(2)+': '+JSON.stringify(m));assert(m.to-m.from<=w+1e-9&&m.hot<=hot+1e-9,'wider again at '+A.toFixed(2));w=m.to-m.from;hot=m.hot}
  assert(F.marks(.3).hot===1&&F.marks(1.1).hot<.92&&F.marks(1.1).to-F.marks(1.1).from<.5*(F.marks(.4).to-F.marks(.4).from));assert(F.marks(1.1,1.3).from<F.marks(1.1).from&&F.marks(1.1,1,true).from>F.marks(1.1,1,true).near);
  assert.deepEqual([.5,F.marks(1).near+.02,F.marks(1).from+.02,.99].map(u=>F.gradeOf(u,F.marks(1))),[0,1,2,3]);
}
for(const hero of ['girl','dog','cat']){
  // A push every time, always in the green: never off, up to the top, and eight of them are the song.
  const have={},pro={open:id=>!!have[id],grant(id){if(have[id])return false;return have[id]=true},b:null,best:()=>pro.b,record(id,v){if(pro.b!==null&&v<=pro.b)return false;pro.b=v;return true},list:()=>[]},paid=[];
  const tickets=Object.assign({},freely,{fee(id,then){paid.push(id);then();return true}}),[y,p]=start(hero,'summer',{given:{pro,tickets}}),g=G(p),off=()=>log(p,'off').filter(o=>o.who===p.hero);place(p,0);alone(p);
  const cards=()=>g.menu();assert.deepEqual(cards().map(c=>c.id),['swing','swing-pro']);assert(cards()[1].off&&cards()[1].pro&&cards()[1].ticket==='pro');
  assert(g.sit());y.run(1);alone(p);const good=()=>log(p,'exact').filter(e=>e.who===p.hero).length;
  assert(until(y,()=>{alone(p);return log(p,'sung').length},60,q=>{swingTo(q,9)})>0,hero+': no song');assert(good()>=8&&good()<=10,hero+': the song took '+good()+' pushes');assert.equal(log(p,'note').filter(n=>n.who===p.hero).length,32);assert(have.swing&&!cards()[1].off,'«Профи» stays shut');
  assert(log(p,'note').some(n=>n.rich===2)&&log(p,'note')[0].rich===0,'the music does not grow');
  y.run(40,q=>{alone(p);swingTo(q,9)});assert(sits(p)&&!off().length&&seat(p).A>1.02&&seat(p).A<zone.high+.01,hero+' in the green for a long time: '+seat(p).A+' '+off().length);assert(!log(p,'over').length&&!log(p,'slack').length);
  // An orange one is half a push and a bent note, a wrong one breaks the song off, and it waits.
  y.run(14,()=>{alone(p)});assert(seat(p).A<.85&&seat(p).row===0,'it does not swing out '+seat(p).A);const notes=log(p,'note').length;y.run(3);assert.equal(log(p,'note').length,notes,'it sings without a push');
  assert(until(y,()=>log(p,'near').length,12,q=>{alone(p);swingTo(q,9,1)})>=0,'no orange');assert(until(y,()=>log(p,'near').length&&log(p,'miss').length,12,q=>{alone(p);swingTo(q,9,0)})>=0,'no miss');assert(seat(p).charge===0&&seat(p).note%8===0,'the song goes on: '+seat(p).note);
  // The red one: up, and off he goes.
  assert(until(y,()=>{alone(p);return seat(p).A>.9},40,q=>{swingTo(q,9)})>=0);assert(until(y,()=>log(p,'over').length,9,q=>{swingTo(q,9,3)})>=0,'no red');assert(until(y,()=>off().length,3)>=0&&off()[0].kind===F.THROWN,hero+' does not fly out of the red');
  until(y,()=>quiet(p),14);y.run(.5);grounded(p,hero+' out of the red');
  // Too often at the very top.
  place(p,0);alone(p);assert(g.sit());assert(until(y,()=>{alone(p);return sits(p)&&seat(p).A>1},60,q=>{swingTo(q,9)})>=0);const n=off().length;let tick=0;assert(until(y,()=>off().length>n,14,()=>{if(++tick%5===0)g.press()})>=0,hero+' may rattle up there for ever');until(y,()=>quiet(p),14);y.run(.5);grounded(p,hero+' rattled');
  // «Профи»: ten at the top, the best is kept, and too low once: it counts anew.
  place(p,1);alone(p);cards()[1].then();assert(g.my.pro&&paid.join()==='pro','no «Профи»');assert(until(y,()=>{alone(p);return log(p,'ten').length},90,q=>{swingTo(q,9)})>=0,hero+' counts to '+g.now.count);assert(!log(p,'shove').length,'a friend pushes');
  until(y,()=>{alone(p);return log(p,'lost').length},30);assert(log(p,'lost').length===1&&g.now.count===0&&pro.b>=10,'the best: '+pro.b);assert(until(y,()=>g.now.count>1,40,q=>{alone(p);swingTo(q,9)})>=0);
  p.walk.stop();y.run(1);assert(!g.my.pro&&!g.my.on);grounded(p,hero+' after «Профи»')
}
{
  // Two in the same beat: one chord, on both screens. And whoever pushes in the red sends the friend off.
  reseed();const y=post({lag:[.05,.3]}),a=y.join('girl','A'),b=y.join('dog','B');y.run(1);place(a,0);place(b,1);y.run(.6);assert(G(a).sit()&&G(b).sit());y.run(1);
  assert(until(y,()=>log(a,'both').length>2&&log(b,'both').length>2,70,p=>{swingTo(p,9)})>=0,'no chord: '+log(a,'both').length+' '+log(b,'both').length);
  assert(log(a,'note').some(n=>n.who==='dog')&&log(b,'note').some(n=>n.who==='girl'),'the music of the other is not heard');
  b.walk.stop();y.run(1);place(b,0,true);y.run(.6);assert(G(b).help(0));y.run(1.5);assert(until(y,()=>seat(b).A>.7,30,p=>{if(p===b&&now(b)===2&&seat(b).pusher&&seat(b).pusher.k>1.5)G(b).press()})>=0);
  assert(until(y,()=>log(a,'off').some(o=>o.who==='girl'&&o.kind===F.THROWN),20,p=>{if(p===b&&now(b)===3&&seat(b).pusher&&seat(b).pusher.k>1.5)G(b).press()})>=0,'pushed in the red she stays');y.run(6);
  // One vanishes up there, and the other begins a round for all.
  place(a,1);place(b,0);y.run(1);G(a).sit();G(b).sit();y.run(4,p=>{swingTo(p,9)});const card=b.walk.games.rounds.cards.find(k=>!b.walk.games.rounds.why(k.name));assert(card,'no round');b.walk.games.rounds.start(card.name);y.run(3,p=>{swingTo(p,9)});assert(!G(b).my.on,'he sits in the middle of a round');y.leave(b);y.run(9,p=>{swingTo(p,9)});assert(!G(a).seats.some(s=>s.h&&a.walk.away(G(a).body(s.h))),'he is gone and still sits');a.walk.stop();y.run(2);grounded(a,'left alone')
}
say('the rhythm, the song, orange and red, «Профи», two in one beat');

// ---- Behind it: a friend of the game sits down, one pushes at the right time
for(const hero of ['girl','dog','cat']){
  const [y,p]=start(hero),g=G(p);place(p,0,true);for(const h of ['girl','dog'])if(h!==hero){const b=g.body(h);b.x=5.2;b.z=-3.4}y.run(.1);const o=g.offers(own(p)).find(o=>o.id==='swing-push');assert(o,hero+': no button behind the swing');assert(o.tap());
  assert(until(y,()=>g.seats[0].stage==='on',14)>=0,hero+': nobody sits down');
  assert(until(y,()=>g.seats[0].A>.7,30,()=>{if(now(p)===2&&g.seats[0].pusher&&g.seats[0].pusher.k>1.5)g.press()})>=0,hero+' pushes in vain: '+g.seats[0].A);
  // And at the wrong time there is nothing but air.
  assert(until(y,()=>log(p,'air').length,12,()=>{const s=g.seats[0];if(s.a>.4*s.A&&s.v>0)g.press()})>=0);y.run(2);assert(until(y,()=>quiet(p),14,()=>({x:0,z:-1}))>=0,hero+' cannot leave');y.run(2);grounded(p,hero+' pushed')
}
say('pushing');

// ---- Whoever stands in the way is bumped softly, his own body only
{
  const [y,p]=start('girl'),g=G(p),s=g.seats[1];s.a=0;s.v=F.speedFor(0,.9);const b=own(p);b.x=F.seatX(1);b.z=rig.z+1.15;
  assert(until(y,()=>log(p,'bump').length,4)>=0,'one walks through a flying seat');y.run(2);assert(b.z>rig.z+1.3);grounded(p,'bumped')
}
say('bumped');

// ---- Two to four on a slow line: all of them see the same
const same=(y,why,far=.45)=>{
  for(const p of y.players)for(const q of y.players)if(p!==q){
    const a=G(p),b=G(q);for(const i of [0,1]){
      assert.equal(a.seats[i].h,b.seats[i].h,`${why}: ${p.hero} sees ${a.seats[i].h||'nobody'} on ${i}, ${q.hero} sees ${b.seats[i].h||'nobody'}`);
      if(a.seats[i].stage==='on'&&b.seats[i].stage==='on')assert(Math.abs(a.seats[i].A-b.seats[i].A)<far,`${why}: ${i} is at ${a.seats[i].A.toFixed(2)} and ${b.seats[i].A.toFixed(2)}`)
    }
  }
};
for(const season of ['summer','winter']){
  reseed();const y=post({lag:[.12,.5],season}),a=y.join('girl','A'),b=y.join('red','B',3);y.run(1.5);
  place(a,0);place(b,1);y.run(1);assert(G(a).sit()&&G(b).sit());assert(until(y,()=>sits(a)&&sits(b),5)>=0);y.run(1);same(y,'both sit');
  // Two players find the time of each other and clap.
  assert(until(y,()=>medals(a).includes('swing-paws')&&medals(b).includes('swing-paws'),110,p=>{swingTo(p,.8)})>=0,'two players never clap: '+G(a).now.claps+' '+G(b).now.claps);same(y,'they clap');
  // On both screens each of them sits on his seat.
  for(const p of y.players)for(const q of y.players){const h=q.hero,i=G(q).my.seat,k=G(p).body(h);assert(Math.abs(k.x-F.seatX(i))<.5&&k.y>.05,`${p.hero} sees ${h} at ${k.x.toFixed(2)} ${k.y.toFixed(2)}`)}
  // Somebody comes in the middle of it, and sees them sitting.
  const c=y.join('dog','C',-2);y.run(2.5);same(y,'came later');
  place(c,0,true);y.run(.6);assert(G(c).help(0),'the third cannot push');y.run(1.5);for(const p of y.players)assert(G(p).seats[0].pusher&&G(p).seats[0].pusher.h==='dog',p.hero+' does not see who pushes');
  const up=seat(a).good;assert(until(y,()=>log(c,'shove').length>1,12,p=>{if(p===c&&now(p)===2&&seat(p).pusher&&seat(p).pusher.k>1.5)G(p).press()})>=0);y.run(.6);assert(seat(a).good>up,'the push does not arrive');
  // A jump is seen by all, and so is the flag.
  assert(until(y,()=>seat(a).A>.9,20,p=>{if(p===a)swingTo(p,.95)})>=0);assert(until(y,()=>seat(a).a>.35&&seat(a).v>1.2,6)>=0);a.walk.hop();y.run(3.5);
  for(const p of y.players){assert(G(p).flags.girl,p.hero+' sees no flag');assert(G(p).seats[0].h!=='girl')}
  // One leaves with his body up there: it comes down by itself.
  y.leave(b);y.run(8);for(const p of y.players)assert(!G(p).seats.some(s=>s.h==='red'),p.hero+' still sees him up there');
  y.players.forEach(p=>p.walk.stop());y.run(3);same(y,'after all');y.players.forEach(p=>grounded(p,'after all'))
}
say('two, three, one leaves');

// ---- One seat, two who want it at the same moment
{
  reseed();const y=post({lag:[.2,.4]}),a=y.join('girl','A'),b=y.join('dog','B'),c=y.join('cat','C');y.run(1);for(const p of [a,b,c])place(p,0);y.run(.8);
  assert(G(a).sit(0)&&G(b).sit(0)&&G(c).sit(0));y.run(5);same(y,'three for one seat');const up=G(a).seats.map(s=>s.h).sort();assert.deepEqual(up.filter(Boolean).length,2,'the seats: '+up);y.players.forEach(p=>p.walk.stop());y.run(2);y.players.forEach(p=>grounded(p,'three for one'))
}
// ---- Another hero in the middle of it, another season, and an end at any moment
{
  reseed();const y=post(),a=y.join('girl','A'),b=y.join('dog','B');y.run(1);place(a,0);y.run(.5);assert(G(a).sit());y.run(5,p=>{swingTo(p,.7)});y.move(a,'cat');y.run(6);same(y,'another hero');y.players.forEach(p=>p.walk.stop());y.run(2);y.players.forEach(p=>grounded(p,'another hero'));
  for(const hero of ['girl','dog','cat'])for(let i=0;i<26;i++){
    const [y,p]=start(hero),g=G(p);place(p,i%2,i%5===4);y.run(.1);if(i%5===4)g.help();else g.sit();const t=.2+i*.7;y.run(t,q=>{if(i%3)swingTo(q,i%3===1?9:.8);if(i%4===3&&rnd()<.004)q.walk.hop()});p.walk.stop();y.run(.1);grounded(p,`${hero} stopped after ${t.toFixed(1)} s`);assert(!g.my.on&&!g.busy(),'still on');y.run(3);grounded(p,'a while later')
  }
  const [z,p]=start('girl');place(p,0);z.run(.1);G(p).sit();z.run(6,q=>{swingTo(q,.8)});p.dress('winter');p.crew.bind(p.walk);z.run(2);grounded(p,'a new season')
}
say('one seat for three, another hero, another season, stop at any moment');

// ---- Thumbs that do anything, four of them on a bad line
for(let round=0;round<4;round++){
  reseed(100+round);const y=post({lag:[.05,.7],season:round%2?'winter':'summer'}),hs=round<2?heroes:heroes.slice(round-2,round),ps=hs.map((h,i)=>y.join(h,'P'+i,i-1)),stick=ps.map(()=>({x:0,z:0}));y.run(1);ps.forEach((p,i)=>place(p,i%2,i>1));
  for(let t=0;t<60;t+=.25){
    ps.forEach((p,i)=>{const g=G(p),r=rnd();if(!g.my.on){if(r<.3){if(gap(own(p),rig)>3.5)place(p,i%2,rnd()<.5);(rnd()<.6?g.sit:g.help)()}stick[i].x=stick[i].z=0}else if(r<.45)g.press();else if(r<.49)p.walk.hop();else if(r<.56){const a=rnd()*7;stick[i].x=Math.sin(a);stick[i].z=Math.cos(a)}else if(r<.75)stick[i].x=stick[i].z=0;else if(r<.752)p.walk.stop()});
    y.run(.25,p=>stick[ps.indexOf(p)]);
    for(const p of ps)for(const s of G(p).seats){assert(Number.isFinite(s.a+s.v+s.twist+s.side)&&Math.abs(s.a)<1.5&&Math.abs(s.twist)<13,'the seat went mad '+[s.a,s.v,s.twist])}
  }
  // An empty seat swings on for a while and may still bump somebody.
  ps.forEach(p=>p.walk.stop());y.run(11);same(y,'after the mashing '+round);ps.forEach(p=>grounded(p,'after the mashing '+round));
  for(const p of ps)for(const [n,d] of p.log)if(n==='game'&&d.game==='swing')events[d.what+(d.cue||'')+d.who+(d.best||'')+(d.second||'')]=d;
  // What it costs: events only.
  const told=ps.map(p=>p.sizes.length);assert(Math.max(...told)<64*40,'too many messages '+told)
}
say('anything goes');

// ---- What one sees and hears of it: every event that has come up, both seasons, no page needed
{
  const sounds=new Set(),known=/^(burst|hearts|say|glass|woof|meow)$/;let calls=0;
  for(const season of ['summer','winter']){
    const parts=swingParts({season}),tools={winter:season==='winter',own:()=>'girl',loud:()=>1,play:(n,at,g)=>{sounds.add(n);assert(Number.isFinite(g)&&g>0&&Number.isFinite(at.x+at.z),n+' '+g);calls++}};
    for(const n of ['burst','hearts','say','glass','woof','meow'])tools[n]=(...v)=>{assert(known.test(n)&&v.every(q=>typeof q!=='number'||Number.isFinite(q)),n+' '+v);calls++};
    for(const d of Object.values(events))if(d.what!=='medal')for(const own of ['girl',d.who])parts.event(d.what,d,Object.assign(tools,{own:()=>own}));
    parts.clear();parts.dispose()
  }
  const recipes=swingRecipes(new Proxy({},{get:()=>()=>{}}));for(const n of sounds)if(/^swing-/.test(n))assert(recipes[n]&&swingGaps[n],'no sound '+n);
  for(const n in recipes)recipes[n](0,1,{note:0,voice:0,n:1});
  for(const m of swingMedals)assert(swingIcons.includes(`id="${m.icon}-icon"`),'no picture '+m.icon);
  for(const n of ['swing-ride','swing-top','swing-pump','swing-push','swing-wake','swing-seat'])assert(swingIcons.includes(`id="${n}-icon"`),'no picture '+n);
  say(calls+' noises and sparks, '+sounds.size+' sounds')
}
