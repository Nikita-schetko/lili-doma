// Four independent copies of the flat. Every packet, even history, travels through crew.tell, with
// the real bound on a row, its rounding, the puppet clock and goodbye with no last word.
import assert from 'node:assert/strict';
import {navigation} from '../src/navigation.js';
import {makeHomeGames} from '../src/home/games.js';
import {makeHousehold} from '../src/home-crew.js';
import {resetJump} from '../src/leap.js';
import {roomAt} from '../src/world.js';
import {heroes} from '../src/yard/crew.js';
import {rug} from '../src/home/paint.js';
import {makeBook,artists,FREE,PASS,BEAST,limit} from '../src/home/paint-book.js';
import {blocks} from './home-floor.mjs';
const nav=navigation(blocks()),roomOf=b=>roomAt(b.x,b.z)?.id||'';
assert(nav.valid(rug.x,rug.z,.252)&&roomOf(rug)==='playroom');
assert(nav.path({x:0,z:-2},[rug]).length);
let seed=Number(process.env.SEED)||7;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function flats(){
  const players=[],mail=[],seats=[null,null,null,null];let t=60;
  const f={players,lose:0,max:0,
    join(hero){
      const s={mode:'chase',p:{x:rug.x,z:rug.z,y:.018},room:'playroom',heading:0,speed:0,activity:0,floor:.018,bark:0};
      resetJump(s);seats[heroes.indexOf(hero)]='A'+hero;
      const p={hero,s,events:[],sent:0,inkMail:0},send=m=>{
        const wire=JSON.stringify({t:'m',...m});assert(wire.length<=512&&!wire.includes('null'),wire);f.max=Math.max(f.max,wire.length);
        for(const to of players)if(to!==p&&random()>=f.lose){
          const at=to.due=Math.max(to.due||0,t+.05+random()*.18),o={to,from:heroes.indexOf(hero),at,m:JSON.parse(wire)};
          mail.push(o);if(m.e&&random()<.1)mail.push(o)
        }
        return true
      };
      const house=s.house=p.house=makeHousehold({s,nav,hero,seats,send,random,now:()=>t,
        held:a=>p.games&&p.games.holds(a),emit:(n,d)=>{if(n==='come'&&p.games)p.games.greet(d.hero)},
        toys:{pack:m=>m,receive(){},reset(){}},hear:(h,n,v)=>{if(n==='game')p.games.hear(h,v)}});
      Object.assign(s.p,rug);
      const host={me:()=>hero,body:h=>house.here(h)?house.body(h):null,here:house.here,live:h=>h===hero||house.crew.here(h),
        mine:h=>h===hero||house.crew.mine(h),nav,other:()=>false,free:()=>true,room:()=>roomOf(s.p),roomOf,go(){},halt(){},film(){}};
      p.games=makeHomeGames({host,random,emit:d=>p.events.push(d),tell:(...v)=>{
        assert(v.length<=9&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<1e6),v.join());p.sent++;if(v[0]===p.penSlot)p.inkMail++;house.tell('game',...v)
      }});
      s.games={holds:p.games.holds,fit:p.games.fit};p.g=p.games.find('paint');p.b=p.g.book;p.penSlot=p.games.all.indexOf(p.g);
      players.push(p);for(const q of players)q.house.seats(seats);return p
    },
    leave(p){
      p.house.tell=()=>{};p.games.close();p.house.close();players.splice(players.indexOf(p),1);
      seats[heroes.indexOf(p.hero)]=null;for(const q of players)q.house.seats(seats)
    },
    run(secs){
      for(let i=Math.round(secs*30);i--;){
        t+=1/30;for(let j=0;j<mail.length;)if(mail[j].at<=t){
          const {to,from,m}=mail.splice(j,1)[0];if(players.includes(to))to.house.take(from,m)
        }else j++;
        for(const p of players){p.house.frame(1/30);p.games.tick(1/60);p.games.tick(1/60)}
      }
    }
  };
  return f
}
const stroke=(p,amount=8)=>{
  const b=p.b;assert(b.down(599,359,23));for(let i=0;i<amount;i++)b.mark(i%10===0?590:i,i%10===0?350:i);b.up()
};
const compare=list=>{
  const first=list[0].b.n;for(const {b,hero} of list){
    assert(!b.wait(),'still missing points: '+hero+' '+b.n.rolls.map(r=>r.n+'/'+r.want).join());
    for(const k of ['mode','turn','fold','page'])assert.equal(b.n[k],first[k],hero+' '+k);
    assert.deepEqual(b.n.rolls,first.rolls,hero+' sees other ink')
  }
};
{
  // The same corner point may be sent twice. A later point comes before the pencil.
  const w={me:()=>artists[1],live:()=>true,time:0},b=makeBook({w,tell(){},emit(){}});b.open();
  b.hear('girl',1,17,0,1,3,0,0,0);assert.equal(b.n.mode,FREE);
  b.hear('girl',102,17,2159.99);b.hear('girl',102,17,2000);assert.equal(b.n.rolls[0].n,0);
  b.hear('girl',100,17,-98,0);assert.deepEqual(b.n.rolls[0].list,[-98,0,215999]);assert(!b.wait());
  for(const v of [[1,12,3,2,0,0,0,0],[1,33,0,2,999999,0,0,0],[1,32,0,3,0,0,0,0],[103,17,999999],[103,17,-.1],[99+4*limit,17,1,2,3]])b.hear('girl',...v);
  assert.equal(b.n.page,17);assert.equal(b.n.rolls[0].n,3);
  assert(!b.down(NaN,0,1));assert(!b.down(1,1,99));assert(!b.begin(7))
}
for(const lose of [0,.2]){
  const f=flats(),a=f.join('girl'),d=f.join('dog');f.run(2);
  a.games.menu().find(g=>g.id==='paint').then();f.run(.8);assert(a.b.n.open&&a.games.has(a.house.body('girl')));
  assert(a.b.begin(FREE));d.b.open();f.run(3);assert(d.b.enabled());
  assert(!d.b.begin(BEAST));assert(!a.b.pass());assert(!a.g.project(true));
  f.lose=lose;const before=a.sent;
  for(let i=0;i<5;i++){stroke(a,20);stroke(d,15);f.run(.38)}
  assert(a.sent-before<31,'sends on every frame');f.run(2);
  assert(d.b.undo());assert.equal(a.b.n.rolls[0].lines.length,5);
  const c=f.join('cat'),r=f.join('red');f.run(1.5);c.b.open();r.b.open();f.run(3);
  f.lose=0;f.run(12);compare(f.players);
  assert.equal(a.b.n.rolls[1].lines.length,4);assert.equal(c.b.hands().length,4);
  for(const p of f.players){stroke(p,5);p.b.heart()}f.run(2);compare(f.players);
  assert(a.g.project(true));f.run(1);assert(r.b.onWall()&&a.games.view()&&!a.b.enabled());
  assert(!a.b.down(2,2,0));assert(c.b.down(4,11,2));c.b.up();f.run(1);compare(f.players);
  a.g.project(false);f.run(.8);assert(!r.b.onWall());
  f.lose=1;assert(a.b.begin(PASS));stroke(a);a.b.pass();f.run(1.2);f.lose=0;f.run(5);
  compare(f.players);assert(d.b.enabled()&&!a.b.enabled());assert(!a.b.down(10,10,13));
  for(const p of [d,c,r]){stroke(p);p.b.pass();f.run(.8)}assert(a.b.enabled());compare(f.players);
  assert(a.b.begin(BEAST));f.run(1);assert(!a.g.project(true)&&!a.b.pass());stroke(a);a.b.pass();f.run(1);
  assert(!c.b.enabled()&&!c.g.project(true));assert(d.b.enabled());stroke(d);d.b.pass();f.run(1);
  assert(c.b.enabled()&&!c.b.visible());f.leave(c);f.run(4);assert(a.b.enabled()&&a.b.n.fold===2,'the pencil has not come back');
  stroke(a);a.b.pass();f.run(1);compare(f.players);assert(a.b.n.fold===3&&r.b.visible());
  assert(!a.b.undo(),'a later hand cannot rub out an earlier fold');assert(!d.b.pass());stroke(r);f.run(1);compare(f.players);
  assert(r.g.project(true));f.run(.6);assert(d.b.onWall());f.lose=1;r.games.stop();f.run(1);f.lose=0;f.run(8);assert(!d.b.onWall(),'a lost goodbye kept the lamp burning');
  const p=f.join('cat');f.run(1.5);p.b.open();f.run(7);compare([a,d,p]);
  f.leave(a);f.run(3);assert(d.b.owner()===d.b.mine);assert(d.b.begin(FREE));
  f.run(1);p.games.stop();d.games.stop();f.run(1);
  for(const p of f.players)assert(!p.games.busy()&&!p.games.view()&&!p.s.fun&&nav.valid(p.s.p.x,p.s.p.z,.2));
  console.log('four, '+lose*100+'% lost · longest packet '+f.max+' bytes')
}
{
  // The server loses the artist in mid-stroke. A replacement can pick up this very pencil.
  const f=flats(),a=f.join('girl'),d=f.join('dog');f.run(2);a.b.open();a.b.begin(FREE);f.run(1);d.b.open();f.run(1);
  f.lose=1;stroke(a,30);f.run(.3);f.lose=0;f.run(.42);f.leave(a);f.run(10);assert(!d.b.wait());
  const g=f.join('girl');f.run(1.5);g.b.open();f.run(2);assert(g.b.enabled());stroke(g,23);f.run(2);compare([g,d]);
  assert(d.g.project(true));f.run(1);assert(g.games.rounds.start('tag'));f.run(.9);assert(d.games.rounds.join());
  assert(!d.b.n.open&&!g.b.n.open&&!d.g.view());f.run(1);assert(!d.b.onWall()&&!g.b.onWall())
}
for(const lostGoodbye of [false,true]){
  // Lili was elsewhere in the flat. Only her copy lacks the middle or the end of the drawing.
  const f=flats(),a=f.join('girl'),d=f.join('dog');f.run(2);a.b.open();a.b.begin(FREE);f.run(1);
  stroke(a,10);f.run(2);f.lose=1;stroke(a,4);f.run(.25);
  if(!lostGoodbye)f.lose=0;
  stroke(a,9);f.run(3);a.b.close();f.run(1);f.lose=0;f.run(22);
  assert.equal(a.b.n.rolls[0].n,29);assert.equal(d.b.n.rolls[0].n,12);
  const before=a.inkMail+d.inkMail;f.run(8);assert.equal(a.inkMail+d.inkMail,before,'closed albums are chatting');
  d.b.open();assert(d.g.project(true));f.run(7);compare([a,d]);
  assert(a.b.onWall()&&!a.b.n.open);assert.deepEqual(d.b.hands(),[1]);
  const supplied=a.inkMail;f.run(6);assert.equal(a.inkMail,supplied,'closed album keeps advertising');
  const c=f.join('cat');f.run(5);assert(c.b.onWall()&&!c.b.n.open);compare([a,d,c]);
  assert(d.g.project(false));stroke(d,4);f.run(1);compare([a,d,c]);assert(!a.b.onWall()&&!c.b.onWall())
}
{
  // A new window takes the same pencil, and the only remaining copy is in a closed album.
  const f=flats(),a=f.join('girl'),d=f.join('dog');f.run(2);a.b.open();a.b.begin(FREE);f.run(1);
  stroke(a,10);f.run(2);a.b.close();f.run(2);const old=d.b.n.page;
  f.leave(a);f.run(3);const g=f.join('girl');f.run(3);assert.equal(g.b.n.page,old);
  assert.deepEqual(g.b.hands(),[]);g.b.open();f.run(3);compare([d,g]);
  assert(g.b.enabled()&&g.b.begin(FREE));assert(g.b.n.page>old);
  f.run(1);assert(g.b.down(1,2,3));g.b.up();f.run(3);d.b.open();f.run(4);
  compare([g,d]);assert.deepEqual(d.b.n.rolls[0].list,[-101,1201],'old line attached to a fresh dot');
  assert(g.b.undo());f.run(2);compare([g,d]);assert(!d.b.ink())
}
console.log('PASS · common ink, late arrivals, a missing pencil, three folds, wall recovery and a returning artist')
