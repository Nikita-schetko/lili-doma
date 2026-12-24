// Summer or winter, when several play in one yard: node tests/yard-season.mjs, about ten seconds. No page and
// no network. Real crews with a bad line between them, a small server with its lists, and in the
// second half real walks through which the weather turns in the middle of anything.
import assert from 'node:assert/strict';
import {makeCrew,heroes} from '../src/yard/crew.js';
import {makeVote,rules} from '../src/yard/season-vote.js';
import {note,bring,footing} from '../src/yard/season-stay.js';
import {post,nav,body,gap} from './yard-post.mjs';
import {floorY,spruce} from '../src/yard/layout.js';

const from=Date.now(),clock=()=>{if(process.env.TIMES)console.log(((Date.now()-from)/1000).toFixed(1))};
const rounds=+process.env.ROUNDS||20;let seed=+process.env.SEED||5;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const other=s=>s==='winter'?'summer':'winter';
// A walk that only stands there: the crew wants to know where everybody is.
const stand=()=>{
  const a=()=>({x:5,z:7,y:0,floor:0,heading:0,pace:0,speed:0,air:false,v:0,windup:0,impact:0,way:[]});
  const flat={girl:a(),dog:a(),cat:a(),red:a()};
  return {body:h=>flat[h],handed(){},heard(){},girl:a(),dog:a(),cat:a(),tom:{out:true,on:false,wants:null,den:null},tasks:[],who:'girl',lights:0,mess:null,bag:false,bowl:null,busy:()=>false,stop(){}}
};
// `lag`: seconds on the way. `lose`, `twice`: how many of the messages get lost or come twice. `late`:
// so long a list of the server is under way.
function yard({season='summer',lag=[.03,.12],lose=0,twice=0,late=[.02,.1],build=()=>1.5+random()}={}){
  let t=100;const seats=[null,null,null,null],players=[],mail=[],post=(at,fn)=>mail.push({at,fn,n:mail.n=(mail.n||0)+1});
  const server={s:season,since:-9,turns:[]};let beat=0,soon=0;
  const list=()=>{const s=server.s,all=seats.slice();for(const p of players){const at=Math.max(p.listed||0,t+late[0]+random()*(late[1]-late[0]));p.listed=at;post(at,()=>{if(p.gone||p.off)return;p.crew.sit(all);p.vote.server(s)})}};
  const changed=()=>{soon=soon||t+.12};
  const y={players,server,seats,get t(){return t},
    join(hero,{place='yard'}={}){
      const i=heroes.indexOf(hero);assert.equal(seats[i],null);
      const p={hero,season:server.s,log:[],sizes:[],times:[],scene:-1,curtain:-1,turned:[],place,seen:[]};
      p.crew=makeCrew({now:()=>t,place,emit(n,d){if(n==='come'&&p.vote)p.vote.come(d.hero)},hear(h,n,v){if(n==='season')p.vote.hear(h,...v)},
        send(m){
          const text=JSON.stringify({...m,t:'m'});p.sizes.push(text.length);p.times.push(t);
          assert(text.length<512&&!/null/.test(text)&&(!m.e||m.e.length<=8&&m.e.every(r=>r.length<=10&&r.every(v=>Number.isFinite(v)&&Math.abs(v)<=1e6))),text);
          for(const q of players)if(q!==p&&!p.off&&!q.off)for(let n=random()<lose?0:random()<twice?2:1;n--;){
            const at=Math.max(n?0:q['from'+i]||0,t+lag[0]+random()*(lag[1]-lag[0]));if(!n)q['from'+i]=at;const copy=JSON.parse(text);post(at,()=>{if(!q.gone)q.crew.take(heroes.indexOf(p.hero),copy)})
          }
        }});
      p.vote=makeVote({now:()=>t,random,me:p.crew.me,season:()=>p.season,here:()=>heroes.filter(p.crew.here),awaited:p.crew.awaited,busy:()=>p.scene>t,tell:(...n)=>p.crew.tell('season',...n),
        keep(s){post(t+.05,()=>{if(p.gone||p.off||s===server.s||t-server.since<5)return;server.s=s;server.since=t;server.turns.push(t);changed()})},
        turn(s,rude){if(p.photo)return false;assert(p.scene<=t||rude,'called away from a scene');p.scene=-1;p.season=s;p.turned.push({t,s,with:heroes.filter(p.crew.here).length});p.crew.flush(true);p.crew.wait(20);p.curtain=t+build()},
        emit(n,d){p.log.push([n,d,t]);if(n==='open'){assert(p.vote.debug().rest<3.1,'a card in the minute of rest');p.opened=(p.opened||0)+1}}});
      p.walk=stand();seats[i]=hero;players.push(p);p.crew.open(hero,seats);p.crew.bind(p.walk);p.vote.server(server.s);p.scene=-1;changed();return p
    },
    leave(p){p.gone=true;seats[heroes.indexOf(p.hero)]=null;players.splice(players.indexOf(p),1);if(!players.length)server.since=-9;changed()},
    move(p,hero){const i=heroes.indexOf(hero);assert.equal(seats[i],null);seats[heroes.indexOf(p.hero)]=null;seats[i]=hero;p.crew.become(hero);p.hero=hero;changed()},
    run(seconds,act,fps=20){
      for(let n=Math.round(seconds*fps);n--;){
        t+=1/fps;if(soon&&t>=soon){soon=0;list()}if(t>=beat){beat=t+5;list()}
        const now=mail.filter(m=>m.at<=t).sort((a,b)=>a.at-b.at||a.n-b.n);if(now.length){const rest=mail.filter(m=>m.at>t);mail.length=0;mail.push(...rest);for(const m of now)m.fn()}
        for(const p of players){
          if(p.asleep)continue;
          // Behind the curtain only a sign of life, see frame() in outing.js.
          if(p.curtain>t){p.crew.freeze(true);p.crew.flush();continue}
          p.crew.freeze(false);p.crew.pose(1/fps);p.crew.flush();p.vote.tick();const v=p.vote.view();p.card=v&&{...v,faces:{...v.faces},all:v.all.slice()};if(v&&p.shown!==v.id+v.phase){p.shown=v.id+v.phase;p.seen.push([v.phase,v.side,t])}else if(!v)p.shown=''
        }
        if(act)act()
      }
    }};
  // They know each other after a moment.
  return y
}
const cast=(o,...h)=>{const y=yard(o),all=h.map(q=>y.join(q));y.run(3);return [y,...all]};
const same=(y,s,why)=>{for(const p of y.players)assert.equal(p.season,s,p.hero+': '+why);assert.equal(y.server.s,s,'the server: '+why)};
const cards=(y,on,why)=>{for(const p of y.players)assert.equal(!!p.card&&p.card.phase==='ask',on,p.hero+': '+why)};
// How far apart they turn, and that each of them has done so once.
const turns=(y,n=1)=>{const last=y.players.map(p=>{assert.equal(p.turned.length,n,p.hero+' turned '+p.turned.length+' times');return p.turned[n-1].t});return Math.max(...last)-Math.min(...last)};


clock();// ---- Alone: at once. A friend at home does not count, and there is no minute of rest.
{
  const [y,a]=cast({},'girl');y.join('cat',{place:'home'});y.run(2);
  for(const s of ['winter','summer','winter']){assert.equal(a.vote.ask(s),'now');a.season=s;y.run(1)}
  assert(!a.vote.resting());assert.equal(a.vote.ask('winter'),'same');y.run(20);
  assert.equal(a.season,'winter');assert.equal(y.server.s,'winter','the server hears of it in the end, although it lets the weather turn only once in 5 s');assert.equal(a.turned.length,0,'turned by an old list')
}

clock();// ---- Two. Nobody answers: the wish is granted at the end. One against one: it stays. Both: at once.
{
  const [y,a,b]=cast({},'girl','dog'),at=y.t;assert.equal(a.vote.ask('winter'),'vote');y.run(.3);cards(y,true,'no card');
  assert.deepEqual(b.card.faces,{girl:2});assert.equal(b.card.mine,0);assert(Math.abs(b.card.left-a.card.left)<.02);
  y.run(13);cards(y,true,'over too early');y.run(6);same(y,'winter','a silent friend is no no');assert(turns(y)<.4,'not together');assert(a.turned[0].t-at<18.5);
  assert.deepEqual(a.seen.map(q=>q[0]),['ask','change']);assert.deepEqual(b.seen.map(q=>q[0]),['ask','change']);
  // And now it rests.
  y.run(3);for(const p of [a,b]){assert(p.vote.resting());assert.equal(p.vote.ask('summer'),'rest')}y.run(30);assert.equal(b.vote.ask('summer'),'rest');y.run(30);assert(!a.vote.resting());
  assert.equal(b.vote.ask('summer'),'vote');y.run(4);a.vote.choose('winter');const then=y.t;y.run(.5);
  for(const p of [a,b])assert.equal(p.card.phase+p.card.side,'stay2','all have spoken and it goes on');same(y,'winter','one against one');y.run(4);assert(!a.card&&!b.card&&a.vote.resting());assert(y.t-then<5);
  y.run(60);a.vote.ask('summer');y.run(2);b.vote.choose('summer');y.run(.6);assert.equal(a.card.phase+a.card.side,'change1');y.run(3);same(y,'summer','both want it');turns(y,2)
}

clock();// ---- Three and four: more than half is enough, two against two is not. One may think again.
{
  const [y,a,b,c]=cast({season:'winter'},'girl','cat','red');b.vote.ask('summer');y.run(3);a.vote.choose('winter');y.run(.5);cards(y,true,'one against one of three');assert.deepEqual(c.card.faces,{girl:1*2,cat:1});
  c.vote.choose('summer');y.run(.8);assert.equal(a.card.phase+a.card.side,'change1');y.run(3);same(y,'summer','two of three');assert(turns(y)<.4)
}
{
  const [y,a,b,c,d]=cast({season:'winter'},...heroes);d.vote.ask('summer');y.run(1);c.vote.choose('summer');y.run(1);cards(y,true,'two of four are not more than half');
  c.vote.choose('winter');a.vote.choose('winter');y.run(1);cards(y,true,'he has thought again');assert.deepEqual(b.card.faces,{girl:2,cat:2,red:1});b.vote.choose('summer');y.run(.5);
  assert.equal(b.card.phase+b.card.side,'stay2','two against two');same(y,'winter','a tie');y.run(64);
  a.vote.ask('summer');y.run(.5);b.vote.choose('summer');y.run(.5);c.vote.choose('winter');y.run(.5);cards(y,true,'2:1 of four');d.vote.choose('summer');y.run(.8);assert.equal(c.card.phase,'change');y.run(3);same(y,'summer','three of four')
}

clock();// ---- Whoever goes takes his face along
{
  let [y,a,b,c]=cast({},'girl','dog','cat');b.vote.ask('winter');y.run(1);y.leave(b);y.run(2);cards(y,false,'nobody has a face there any more');assert.equal(a.vote.ask('winter'),'vote','that was no vote, so there is no rest');
  // The one who has asked goes, the others go on.
  y.run(1);y.leave(a);const d=y.join('red');y.run(2.8);assert(!c.card);c.vote.ask('winter');y.run(1);d.vote.choose('winter');y.run(4);same(y,'winter','two of two');
  // Only one is left: his own face says it at once. And one who has said nothing keeps what he has.
  [y,a,b]=cast({},'girl','dog');a.vote.ask('winter');y.run(2);y.leave(b);const t=y.t;y.run(3);same(y,'winter','alone, and his face is there');assert(a.turned[0].t-t<2.6);
  [y,a,b]=cast({},'girl','dog');a.vote.ask('winter');y.run(2);y.leave(a);y.run(3);same(y,'summer','he has not said anything');assert(!b.card&&!b.vote.resting())
}

clock();// ---- Whoever comes sees the card with the time that is left. Somebody else's hero: the face goes with me.
{
  const [y,a,b]=cast({},'dog','cat');a.vote.ask('winter');y.run(6);const c=y.join('girl');y.run(.6);
  assert(c.card&&c.card.phase==='ask'&&Math.abs(c.card.left-a.card.left)<.03&&c.card.faces.dog===2,'the newcomer sees nothing '+JSON.stringify(c.card));assert.equal(c.crew.host(),'girl');
  y.move(a,'red');y.run(.8);for(const p of y.players)assert.deepEqual(p.card.faces,{red:2},p.hero);
  c.vote.choose('summer');y.run(1);cards(y,true,'1:1 of three');b.vote.choose('winter');y.run(4);same(y,'winter','two of three');assert(turns(y)<.4)
}

clock();// ---- The first player goes, or his tablet falls asleep in the middle: the next one closes the vote.
for(const how of ['leaves','sleeps','sleeps late']){
  const [y,a,b,c]=cast({},'girl','dog','red');b.vote.ask('winter');y.run(1);if(how!=='sleeps late')a.vote.choose('summer');y.run(how==='sleeps late'?13.4:4);
  if(how==='leaves')y.leave(a);else a.asleep=true;
  y.run(18);const rest=y.players.filter(p=>!p.asleep);for(const p of rest)assert.equal(p.season,'winter',how+': '+p.hero);assert.equal(y.server.s,'winter');
  if(a.asleep){a.asleep=false;y.run(6);same(y,'winter','he wakes up in the season of the others');assert(a.turned.length===1&&b.turned.length===1&&!a.card)}
}

clock();// ---- My own line breaks in the middle: all the others fall silent. That is no reason to decide alone, nor to turn the weather over their heads.
{
  const [y,a,b,c]=cast({},'girl','dog','cat');a.vote.ask('winter');y.run(1);a.off=true;y.run(9);assert.equal(a.season,'summer','he has decided alone');y.run(20);assert.equal(a.season,'summer');assert(!a.card);assert.equal(a.vote.ask('winter'),'lost');
  for(const p of [b,c])assert.equal(p.season,'summer','his face went with him');a.off=false;y.run(8);same(y,'summer','he is back');b.vote.ask('winter');y.run(.6);c.vote.choose('winter');y.run(5);same(y,'winter','two of three')
}
clock();
// ---- Two ask in one moment: it is one question
{
  const [y,a,b,c]=cast({lag:[.2,.5]},'girl','dog','cat');a.vote.ask('winter');b.vote.ask('winter');y.run(1.2);
  const ids=new Set(y.players.map(p=>p.vote.debug().round&&p.vote.debug().round.id||p.vote.debug().closed.slice(-1)[0].ids[0]));assert.equal(ids.size,1);y.run(5);same(y,'winter','both have asked');assert(turns(y)<1.2);for(const p of y.players)assert.equal(p.vote.debug().closed.length,1)
}

clock();// ---- The minute of rest holds for one who has just come, too. And nobody can make it flicker.
{
  const [y,a,b]=cast({},'girl','dog');a.vote.ask('winter');b.vote.ask('winter');y.run(5);same(y,'winter','two of two');const c=y.join('cat');y.run(1);assert(c.vote.resting());assert.equal(c.vote.ask('summer'),'rest');
  const from=y.t;y.run(180,()=>{for(const p of y.players)if(random()<.2){p.vote.ask(other(p.season));p.vote.choose(random()<.5?'summer':'winter')}});
  const all=y.server.turns.filter(t=>t>from);assert(all.length<=3,all.length+' turns in three minutes');for(let i=1;i<all.length;i++)assert(all[i]-all[i-1]>59);
  for(const p of y.players){const quick=p.times.filter((q,i)=>i>=23&&q-p.times[i-23]<1).length;assert.equal(quick,0,'more messages than the server allows')}
}

clock();// ---- A ride may end first, all wait for it. But not for ever.
{
  let [y,a,b,c]=cast({},'girl','dog','cat');b.scene=y.t+7;a.vote.ask('winter');y.run(1);c.vote.choose('winter');y.run(4.5);same({players:[a,b,c],server:{s:'summer'}},'summer','they turn without her');assert.equal(a.card.phase,'change');
  y.run(3);same(y,'winter','the ride is over');assert(turns(y)<.4,'they turn one after the other');assert(a.turned[0].t>=b.scene);
  [y,a,b,c]=cast({},'girl','dog','cat');b.scene=y.t+70;const at=y.t;a.vote.ask('winter');c.vote.choose('winter');y.run(1);c.vote.choose('winter');y.run(9);same(y,'winter','six seconds are enough');assert(turns(y)<.6&&a.turned[0].t-at<9.5)
}

clock();// ---- A picture on the screen is not taken away. When it is closed, he follows.
{
  const [y,a,b]=cast({},'girl','dog');b.photo=true;b.scene=y.t+99;a.vote.ask('winter');y.run(30);assert.equal(a.season,'winter');assert.equal(b.season,'summer');b.photo=false;b.scene=-1;y.run(3);same(y,'winter','the picture is closed');turns(y)
}

clock();// ---- One turns the weather alone while another one is on his way in, and an old list comes very late.
{
  const y=yard({late:[.02,3]}),a=y.join('girl');y.run(6);assert.equal(a.vote.ask('winter'),'now');a.season='winter';const b=y.join('dog');y.run(12);same(y,'winter','the newcomer');assert.equal(a.turned.length,0,'the old list has turned it back');assert(b.turned.length<=1)
}

clock();// ---- A bad line: a third of all messages lost, a third twice, up to two seconds late
for(let n=0;n<40;n++){
  const [y,a,b,c]=cast({lag:[.05,2],lose:.33,twice:.33,late:[.05,2]},'girl','cat','red');y.run(6);const h=[a,b,c][n%3];
  if(h.vote.ask('winter')!=='vote')assert.equal(heroes.filter(h.crew.here).length,1);
  y.run(3);const friend=[a,b,c][(n+1)%3];friend.vote.choose('winter');y.run(45);same(y,'winter','bad line '+n);turns(y);assert(y.players.every(p=>!p.card))
}

clock();// ---- Four children press everything, come, go, sleep and change. When it gets quiet all of them see the same.
{
  let steps=0,votes=0,most=0,longest=0;
  for(let n=0;n<rounds;n++){
    const y=yard({season:n%2?'winter':'summer',lag:[.02,n%3?.3:1.2],lose:n%4===3?.2:0,twice:n%5===4?.2:0,late:[.02,n%3===2?1.5:.2],build:()=>.6+random()*(n%6===5?7:1.5)}),free=heroes.slice(),since=new Map();
    y.join(free.splice(Math.floor(random()*4),1)[0]);
    for(let i=0;i<260;i++){
      y.run(.1+random(),()=>{for(const p of y.players)if(p.card&&!p.asleep){if(since.get(p)!==p.card.id){since.set(p,p.card.id);p.since=y.t}longest=Math.max(longest,y.t-p.since)}else since.delete(p)},12);steps++;
      const p=y.players[Math.floor(random()*y.players.length)],k=random();
      if(!p||free.length&&k<.04){y.join(free.splice(Math.floor(random()*free.length),1)[0]);continue}
      if(p.asleep){if(k<.3)p.asleep=false;continue}
      if(p.curtain>y.t)continue;
      if(k<.24){const s=random()<.8?other(p.season):p.season,how=p.vote.ask(s);if(how==='now')p.season=s;if(how==='vote')votes++}
      else if(k<.5)p.vote.choose(random()<.6?'summer':'winter');
      else if(k<.53&&y.players.length>1){y.leave(p);free.push(p.hero)}
      else if(k<.56&&free.length){const h=free.shift();free.push(p.hero);y.move(p,h)}
      else if(k<.59)p.asleep=true;
      else if(k<.63)p.scene=y.t+random()*12
    }
    for(const p of y.players){p.asleep=false;p.scene=-1}
    y.run(55,null,12);same(y,y.server.s,'round '+n);for(const p of y.players){assert(!p.card,'a card stays '+JSON.stringify(p.card));most=Math.max(most,...p.sizes)}
  }
  assert(longest<40,'a card for '+longest.toFixed(1)+' s');
  console.log('Four at random:',steps,'steps,',votes,'votes, a card at most',longest.toFixed(1),'s, a message at most',most,'bytes')
}
clock();
// ---- The weather turns in the middle of anything. As flip() in outing.js does it: stop, note, a new walk, bring.
function turn(p,to){
  const {crew}=p,h=p.hero;p.walk.stop();const kept=p.kept=note(p.walk,p.kept);crew.flush(true);crew.wait(20);
  const at=crew.seen,w=p.dress(to);crew.bind(w);if(h==='girl'||h==='dog')w.who=h;else{w.who='girl';w.swap('cat')}
  bring(w,kept,q=>crew.mine(q==='cat'?crew.skin():q));p.season=to;return kept
}
// Everybody of mine on his own feet, on free ground, nobody inside somebody else.
function standing(p,why){
  const {walk:w,crew:c}=p;assert.equal(w.who==='cat'?w.skin:w.who,p.hero,why+': another hero');assert(!w.busy()&&!w.games.busy()&&!(c.mine(c.skin())&&(w.tom.on||w.tom.den))&&!w.see.riding()&&!w.car.riding(),why+': something goes on');
  for(const h of ['girl','dog','cat']){const a=w[h];if(!c.mine(h==='cat'?c.skin():h)||h==='cat'&&!w.tom.out)continue;
    assert(Math.abs(a.y-floorY)<.02&&!a.air&&!a.perch,why+': '+h+' is in the air '+a.y);assert(nav.valid(a.x,a.z,.2),why+': '+h+' stands in something '+a.x.toFixed(2)+' '+a.z.toFixed(2));assert(!w.games.bars(a.x,a.z,.15),why+': '+h+' in a drift')}
}
{
  // Three players in the middle of six things. Who is somewhere in the way is put beside it, nobody far away.
  const middles={
    tree(y,[g,l,c]){Object.assign(c.walk.cat,{x:spruce.x-spruce.r-.6,z:spruce.z});assert(c.walk.play('guest',c.walk.tom.hide));y.run(6);assert(c.walk.tom.den)},
    back(y,[g,l,c]){Object.assign(c.walk.cat,{x:body(c,'dog').x+1,z:body(c,'dog').z});assert(c.walk.play('guest',c.walk.tom.mount));y.run(4);assert(c.walk.tom.on)},
    leap(y,[g,l]){l.walk.hop();y.run(.45);assert(l.walk.dog.air)},
    roof(y,[g,l,c]){Object.assign(g.walk.girl,{x:-4.6,z:8.6,way:[]});Object.assign(c.walk.cat,{x:-7.6,z:7.9,way:[],goal:null});y.run(1);c.walk.use();for(let t=0;t<6&&c.walk.cat.y<1;t+=1/30)y.run(1/30);assert(c.walk.cat.y>=1)},
    hug(y,[g,l]){Object.assign(g.walk.girl,{x:-13,z:-24});Object.assign(l.walk.dog,{x:-12.2,z:-24.4});y.run(.6);assert(g.walk.antics.film('snug','girl','dog',0)||l.walk.antics.film('snug','dog','girl',0));y.run(1);assert(g.walk.antics.acting('dog')||g.walk.antics.acting('girl'))},
    nose(y,[g,l]){l.walk.press&&l.walk.play('sniff',{x:l.walk.dog.x+1,z:l.walk.dog.z,fx:l.walk.dog.x+1.4,fz:l.walk.dog.z,id:'x',news:'!'});y.run(1);assert(l.walk.busy())}
  };
  for(const from of ['summer','winter'])for(const name in middles){
    const y=post({season:from}),all=['girl','dog','cat'].map((h,i)=>y.join(h,'И'+i));y.run(2.5);middles[name](y,all);const [g,l,c]=all,why=name+' in '+from;
    l.walk.tasks[0].have=2;l.walk.smelled.add('a');g.walk.bag=true;g.walk.tasks[3].have=1;g.walk.tasks[3].done=true;
    const was=all.map(p=>{const a=body(p,p.hero);return {x:a.x,z:a.z}});
    all.forEach((p,i)=>{const kept=turn(p,other(from));assert(kept.at[p.hero]);standing(p,why);const a=body(p,p.hero);assert(gap(a,was[i])<2.6,why+': '+p.hero+' is '+gap(a,was[i]).toFixed(1)+' m away');y.run(.1)});
    assert.equal(l.walk.season,other(from));assert.equal(l.walk.tasks[0].have,2);assert(l.walk.smelled.has('a')&&g.walk.bag&&g.walk.tasks[3].done,why+': what was done is forgotten');
    y.run(3);for(const p of all)for(const q of all)assert(gap(body(p,q.hero),body(q,q.hero))<.35,why+': '+p.hero+' sees '+q.hero+' somewhere else');
    assert(!all.some(p=>p.log.some(e=>e[0]==='gone')),why+': somebody is said to have gone')
  }
}
{
  // The car on the road: she and Lili belong to one player. Everybody gets out beside it, on the parking place.
  const y=post(),a=y.join('girl','А'),c=y.join('cat','В');y.run(1);const k=a.walk.car.car;Object.assign(a.walk.girl,{x:k.x+2,z:k.z});Object.assign(a.walk.dog,{x:k.x+2,z:k.z+1});y.run(1);assert(a.walk.car.choose('car-ride'));y.run(16);assert(a.walk.car.riding());
  for(const p of [a,c]){turn(p,'winter');standing(p,'the car')}y.run(3);assert(!c.walk.car.out());
  // Borya's ball: looked for, or in her mouth. The lights of the tree wait for the next winter.
  a.walk.guests.resume({id:'borya',step:'carry'});a.walk.treasure='ball';a.walk.dog.carry=true;a.walk.lights=2;a.walk.tasks[5].have=2;turn(a,'summer');
  assert(a.walk.treasure==='ball'&&a.walk.dog.carry&&a.walk.guests.quest().step==='carry');assert.equal(a.walk.tasks[5].have,0);assert(a.walk.guests.offers(a.walk.dog).some(o=>o.id==='gift'));
  a.walk.tasks[5].have=1;turn(a,'winter');assert.equal(a.walk.lights,2);assert.equal(a.walk.tasks[5].have,2);turn(a,'summer');assert.equal(a.walk.tasks[5].have,1)
}
{
  // Alone, whoever it is, and every place of the yard is a place to stand on.
  let far=0;
  for(const who of ['girl','dog','cat']){
    const y=post(),p=y.join(who,'А');y.run(1);
    for(let i=0;i<120;i++){const w=p.walk,a=w.lead();Object.assign(a,{x:random()*70-45,z:random()*90-30,y:random()<.3?1.2:floorY});const was={x:a.x,z:a.z},ok=nav.valid(a.x,a.z,.27);turn(p,other(w.season));standing(p,'alone');if(ok)far=Math.max(far,gap(p.walk.lead(),was));if(i%20===0)y.run(.3)}
  }
  assert(far<2,'put '+far.toFixed(1)+' m away')
}
{
  // Four children press everything, and every now and then the weather turns, for each of them a little later.
  let n=0;
  for(let round=0;round<4;round++){
    const y=post({season:round%2?'winter':'summer',lag:[.02,.3]}),all=heroes.map((h,i)=>y.join(h,'И'+i)),wild=new Map();let season=y.season;
    const steer=p=>{let w=wild.get(p);if(!w||(w.t-=1/30)<0)wild.set(p,w={t:.3+random()*2,x:random()<.35?0:random()*2-1,z:random()<.35?0:random()*2-1});return w};
    for(let k=0;k<5;k++){
      for(let i=0;i<90;i++){y.run(1/10,steer);const p=all[Math.floor(random()*4)],q=random();if(q<.2)p.walk.use();else if(q<.3)p.walk.hop();else if(q<.4&&p.walk.antics.offer())p.walk.antics.use();else if(q<.46)p.walk.send({x:random()*30-20,z:random()*70-10});else if(q<.5&&p.walk.who==='cat'&&!p.walk.busy())p.walk.play('guest',random()<.5?p.walk.tom.hide:p.walk.tom.mount)}
      season=other(season);const order=all.slice().sort(()=>random()-.5);for(const p of order){turn(p,season);standing(p,'at random');n++;y.run(random()*.4,steer)}
      for(const p of all)p.walk.stop();y.run(3);for(const p of all)for(const q of all)assert(gap(body(p,q.hero),body(q,q.hero))<.4,p.hero+' sees '+q.hero+' '+gap(body(p,q.hero),body(q,q.hero)).toFixed(2)+' m off')
    }
  }
  console.log('The weather has turned',n,'times under four children')
}
console.log('PASS · the vote on the season, and what stays when it turns')
