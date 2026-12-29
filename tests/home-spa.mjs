// The same bath, from Lili's own screen or with up to three friends and a slow line.
import assert from 'node:assert/strict';
import {navigation} from '../src/navigation.js';
import {resetJump} from '../src/leap.js';
import {makeHousehold} from '../src/home-crew.js';
import {makeHomeGames} from '../src/home/games.js';
import {heroes} from '../src/yard/crew.js';
import {roomAt} from '../src/world.js';
import {blocks} from './home-floor.mjs';
import {SOAP,SHOWER,TOWEL,AIR,BRUSH,PAW,TILT,SHAKE,mat,tub} from '../src/home/spa.js';

const nav=navigation(blocks()),roomOf=p=>roomAt(p.x,p.z)?.id;
const near=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z)<.08;
let seed=+process.env.SEED||12;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const spots={dog:mat,girl:{x:2.2,z:2.9},cat:{x:2.22,z:2.34},red:{x:2.77,z:2.26}};
for(const p of Object.values(spots))assert(nav.valid(p.x,p.z,.252)&&roomOf(p)==='bath',JSON.stringify(p));

function flats(){
  let t=50;
  const seats=[null,null,null,null],players=[],mail=[],f={
    players,drop:()=>false,
    join(hero,where=spots[hero]){
      const index=heroes.indexOf(hero),s={mode:'chase',p:{...where,y:.018},heading:0,speed:0,activity:0,floor:.018,bark:0};
      resetJump(s);seats[index]='ABCD'[index];
      const p={s,hero,events:[],sent:[]};
      function send(m){
        const text=JSON.stringify({t:'m',...m});assert(!text.includes('null')&&text.length<=512,text);
        for(const q of players)if(q!==p&&!f.drop(p,q,m)){
          const at=Math.max(q.last||0,t+.04+random()*.25);
          q.last=at;mail.push({at,to:q,h:index,m:JSON.parse(text)})
        }
        return true
      }
      const house=p.house=s.house=makeHousehold({s,nav,hero,seats,send,random,now:()=>t,held:a=>p.games&&p.games.holds(a),
        emit:(n,d)=>{if(n==='come'&&p.games)p.games.greet(d.hero)},toys:{pack:m=>m,receive(){},reset(){}},
        hear:(h,n,v)=>{if(n==='game')p.games.hear(h,v)}});
      Object.assign(s.p,where);
      const host={me:()=>hero,body:h=>house.here(h)?house.body(h):null,here:house.here,nav,mine:h=>h===hero||house.crew.mine(h),
        live:h=>h===hero||house.crew.here(h),other:()=>false,free:()=>true,room:()=>roomOf(s.p),roomOf,halt(){},film:()=>false};
      p.games=makeHomeGames({host,random,emit:d=>p.events.push(d),tell:(...v)=>{
        assert(v.length<=9&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e6),v);
        p.sent.push(v);house.tell('game',...v)
      }});
      s.games={holds:p.games.holds,fit:p.games.fit,keeps:p.games.keeps,nooks:p.games.nooks};
      p.spa=p.games.find('spa');p.n=p.spa.now;p.go=()=>p.games.menu().find(g=>g.id==='spa').go();
      players.push(p);for(const q of players)q.house.seats(seats);
      return p
    },
    leave(p){
      p.house.tell=()=>{};p.games.close();seats[heroes.indexOf(p.hero)]=null;p.house.close();players.splice(players.indexOf(p),1);
      for(const q of players)q.house.seats(seats)
    },
    run(sec){
      for(let n=Math.round(sec*30);n--;){
        t+=1/30;
        for(let i=0;i<mail.length;)if(mail[i].at<=t){
          const {to,h,m}=mail.splice(i,1)[0];if(players.includes(to))to.house.take(h,m)
        }else i++;
        for(const p of players){
          p.house.frame(1/30);p.games.tick(1/60);p.games.tick(1/60);
          const v=p.games.view();if(v)assert(roomOf(v)==='bath'&&Object.values(v).every(Number.isFinite),'bad lens')
        }
      }
    }
  };
  return f
}
function home(p){
  assert(!p.n.inside&&!p.n.waiting&&!p.games.busy()&&!p.games.view(),p.hero+' is still in the salon');
  const b=p.s.p;assert(b.y<.1&&nav.valid(b.x,b.z,.2)&&!p.s.fun,JSON.stringify(b))
}
{
  const f=flats(),a=f.join('dog',{x:0,z:-2});
  f.run(1);a.go();f.run(8);assert(a.n.inside);assert(near(a.s.p,tub));
  const old=a.n.id;
  for(let i=1;i<=3;i++){a.spa.touch(SOAP,0,i,11);f.run(.25)}
  assert.equal(a.n.collect,7);assert.equal(a.events.filter(e=>e.id==='spa-style').length,1);
  a.spa.touch(PAW,2);f.run(.2);assert.equal(a.n.paw,2);
  a.spa.touch(TILT,1);f.run(.25);assert.equal(a.n.tilt,1);
  a.spa.touch(SHAKE);a.spa.touch(SHAKE);f.run(.2);assert.equal(a.n.splash,1);
  a.games.stop();f.run(.4);home(a);assert(near(a.s.p,mat));
  assert.equal(a.games.action().id,'spa');a.games.use();f.run(2);assert(a.n.inside&&a.n.id!==old&&!a.n.foam&&!a.n.splash);
  a.games.close();home(a)
}
{
  const f=flats(),a=f.join('girl');
  f.run(2);a.go();f.run(8);assert(a.n.inside&&a.n.host==='girl'&&a.spa.canPose(),'Lili comes by herself');
  assert(near(a.house.body('dog'),tub));a.games.stop();f.run(.3);home(a);
  assert(a.house.body('dog').y<.1&&nav.valid(a.house.body('dog').x,a.house.body('dog').z,.21))
}
{
  const f=flats(),a=f.join('dog'),b=f.join('girl'),c=f.join('cat');
  f.run(2);b.go();f.run(1.9);assert(b.n.waiting&&!a.n.inside);
  assert.equal(a.games.action().label,'В ванну!');a.games.use();f.run(3);
  assert(a.n.inside&&b.n.inside&&!c.n.inside);
  c.go();f.run(2);assert(c.n.inside&&!c.spa.canPose());
  const first=a.n.id;
  a.spa.touch(SOAP,1);b.spa.touch(SOAP,0,1,13);c.spa.touch(SOAP,3);f.run(1.6);
  for(const p of f.players)assert.equal(p.n.foam,11);
  const d=f.join('red');f.run(3.5);assert(!d.n.inside&&d.n.style===1&&d.n.id===first);
  d.go();f.run(3);assert(d.n.inside);for(const p of f.players)assert.equal(p.n.faces.length,4);
  d.spa.touch(SHAKE);f.run(.7);assert(!a.n.splash,'a helper shook someone else');
  for(let i=0;i<4;i++)c.spa.touch(SHOWER,i);f.run(1.9);
  for(const p of f.players)assert.deepEqual([p.n.style,p.n.foam,p.n.wet,p.n.rinsed],[0,0,15,15]);
  // Lose the very first brush stroke and some full snapshots. The repeated word repairs it.
  let dropped=false;
  f.drop=(from,to,m)=>{if(!dropped&&from===d&&to===a&&m.e&&m.e.some(e=>e[2]===3)){dropped=true;return true}return false};
  d.spa.touch(BRUSH,3);a.spa.touch(TOWEL,2);b.spa.touch(AIR,1);f.run(2);
  assert(dropped);for(const p of f.players)assert.deepEqual([p.n.wet,p.n.brushed],[9,8]);
  const sent=a.sent.filter(e=>e[1]===4),old=sent[0];
  d.spa.hear('dog',...old.slice(1));assert.equal(d.n.brushed,8);
  f.drop=(from,to)=>from===a&&to===b;
  a.spa.touch(SHAKE);f.run(1);assert.equal(b.n.splash,0);f.drop=()=>false;f.run(3);
  for(const p of f.players)assert.equal(p.n.splash,1);
  b.games.stop();f.run(1);home(b);assert(a.n.inside&&c.n.inside);
  f.leave(c);f.run(2);assert(a.n.inside&&!a.n.faces.includes('cat'));
  b.go();f.run(2);assert(b.n.inside);f.leave(a);f.run(3);home(b);home(d)
}
{
  // The helper lends Lili a hand in one bath, leaves and tries again while a
  // goodbye is missing. A delayed old report cannot take the new one's place.
  const f=flats(),a=f.join('dog'),b=f.join('girl');
  f.run(2);a.go();f.run(1.4);b.go();f.run(1.5);assert(b.n.inside);
  const old=a.sent.filter(v=>v[1]===4).pop(),id=a.n.id;
  f.drop=(from,to,m)=>!!m.e&&m.e.some(e=>e[2]===5);
  a.games.stop();f.run(.3);a.go();f.run(2);
  assert(a.n.id!==id&&a.n.id===b.n.id);assert(!b.n.inside);
  b.spa.hear('dog',...old.slice(1));assert.equal(b.n.id,a.n.id);
  b.go();f.run(2);assert(b.n.inside);
  f.drop=()=>false;assert(a.games.rounds.start('tag'));
  f.run(1.5);assert(!a.n.id&&!b.n.inside,'a round takes precedence');
  f.leave(b);f.leave(a)
}
{
  // Nobody plays Lili. Winter leads her, while the girl gets to ask her to
  // come, choose an ear and leave. Winter keeps his own controls meanwhile.
  const f=flats(),a=f.join('cat'),b=f.join('girl');
  f.run(2);b.go();f.run(7);
  assert(b.n.inside&&b.n.host==='cat'&&b.spa.canPose());assert(!a.games.busy());
  b.spa.touch(TILT,1);f.run(.55);assert.equal(a.n.tilt,1);assert.equal(b.n.tilt,1);
  b.games.stop();f.run(2);home(a);home(b);assert(!a.n.id);
  assert(a.house.body('dog').y<.1)
}
{
  // A helper's page times out, but Lili and her bath are still there. The
  // first touch after coming back must count even after a long brushing.
  const f=flats(),a=f.join('dog'),b=f.join('girl');
  f.run(2);a.go();f.run(1.5);b.go();f.run(2);
  const id=a.n.id;
  for(let i=0;i<20;i++){b.spa.touch(BRUSH,0);f.run(.18)}
  f.run(1);assert.equal(a.n.brushed,1);
  f.drop=(from,to,m)=>from===a&&to===b&&m.e&&m.e.some(e=>e[2]===4);
  f.run(9.5);home(b);assert.equal(a.n.id,id);
  f.drop=()=>false;f.run(3);b.go();f.run(2);assert(b.n.inside&&b.n.id===id);
  b.spa.touch(SOAP,3);f.run(2);
  for(const p of [a,b])assert.equal(p.n.foam,8,'the very first stroke after the timeout')
}
{
  // Lose the first of two quick touches, before the usual repeat. The second
  // word carries the first one too. A friend who got both applies each only once.
  const f=flats(),a=f.join('dog'),b=f.join('girl'),c=f.join('cat');
  f.run(2);a.go();f.run(1.5);b.go();c.go();f.run(2);
  let lost=false;
  f.drop=(from,to,m)=>{if(lost||from!==b||to!==a||!m.e||!m.e.some(e=>e[2]===3))return false;lost=true;return true};
  b.spa.touch(SOAP,0,2,15);f.run(.2);b.spa.touch(SOAP,3);f.run(2);
  assert(lost);
  for(const p of [a,b,c]){
    assert.deepEqual([p.n.foam,p.n.style,p.n.size],[9,2,15],'a crown lost in the middle of a stroke');
    assert.equal(p.events.filter(e=>e.what==='stroke'&&e.h==='girl').length,2,'each local or remote touch is heard once')
  }
  // A delayed copy must not put foam back on a head just rinsed by somebody else.
  b.spa.touch(SOAP,0,1,7);f.run(.53);a.spa.touch(SHOWER,0);b.spa.touch(BRUSH,3);f.run(2);
  for(const p of [a,b,c])assert.deepEqual([p.n.foam,p.n.style,p.n.brushed],[8,0,8]);
  // Another gap, across a change of tools, with the same recovery order.
  lost=false;b.spa.touch(SHOWER,3);f.run(.2);b.spa.touch(TOWEL,3);f.run(2);assert(lost);
  for(const p of [a,b,c])assert.deepEqual([p.n.rinsed,p.n.foam,p.n.wet,p.n.brushed],[9,0,1,0])
}
console.log('PASS · salon · Lili alone, a free dog, four friends, spare hands, late join, lost strokes, one shake and a silent exit');
