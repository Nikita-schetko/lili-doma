// «В какой ручке?» (grand-candy.js) and «Где мои очки?» (grand-glasses.js) without pictures: every hero, every
// fist, every joke, every place where the glasses may lie, all ways to break it off, thumbs of all kinds, one to
// four players and a bad line. Nobody can fail or lose, and in the end the glasses are on his nose.
import assert from 'node:assert/strict';
import {post as every,nav,random,gap,to} from './yard-post.mjs';
import {list} from '../src/yard/games.js';
import {grandPlay,acts} from '../src/yard/grand.js';
import {sweets} from '../src/yard/grand-candy.js';
import {hides} from '../src/yard/grand-glasses.js';
import {candyParts} from '../src/yard/grand-sweets.js';
import {auto,calm,post as place,seats,heroes,floor} from '../src/yard/grand-kit.js';

const only=process.argv[2]||'',part=(name,f)=>{if(!only||name.startsWith(only)){const t=Date.now();f();if(only||process.env.LOUD)console.log(name,((Date.now()-t)/1000).toFixed(1)+' s')}};
// The hug and my two acts, whatever else they can do by now. All of them together: yard-grand-all.mjs.
const mine=acts.slice(0,3),games=list.map(([n,m])=>[n,n==='grand'?o=>grandPlay(Object.assign({},o,{acts:mine})):m]),post=o=>every(Object.assign({games},o));
const put=(a,x,z,h=-1.6)=>Object.assign(a,{x,z,heading:h,y:floor,floor,way:[],goal:null,pace:0,speed:0,vx:0,vz:0});
const of=p=>p.walk.games.find('grand'),said=(p,what)=>p.log.filter(q=>q[0]==='game'&&q[1].game==='grand'&&(!what||q[1].what===what)).map(q=>q[1].what);
const at={girl:[-25.2,28.4],dog:[-25.3,26.2],cat:[-25.7,28.9],red:[-25.4,27.4]},kind=h=>h==='red'?'cat':h;
function gather(p,near=true){
  const w=p.walk,k=near?0:14;
  if(p.hero==='girl'||p.hero==='dog'){put(w.girl,at.girl[0],at.girl[1]+k);put(w.dog,at.dog[0],at.dog[1]+k)}else put(w.lead(),at[p.hero][0],at[p.hero][1]+k)
}
// Numbers of their models that nobody puts to rest but the act itself.
const loose=['wonder','shh','search','slap','talk','hug','swift','flip','slip','fit'];
let why='';
function watch(y){
  const was=new Map();
  y.each=()=>{
    for(const p of y.players){
      const g=of(p),r=g.run(),note=why+' '+p.hero+' run '+(r?r.a.id+r.stage+' '+r.t.toFixed(2)+' '+r.v:'-')+' '+g.where();
      for(const b of [g.gran,g.gramps]){
        for(const k in b.p)if(typeof b.p[k]==='number')assert(Number.isFinite(b.p[k])&&Math.abs(b.p[k])<=4,b.id+'.'+k+' '+b.p[k]+note);
        for(const s of ['l','r'])if(b.p.reach[s])assert(b.p.reach[s].every(v=>Number.isFinite(v)&&Math.abs(v)<3.2),b.id+' reaches '+b.p.reach[s]+note);
        if(b.u===1)assert(nav.valid(b.x,b.z,.1),b.id+' stands in something at '+b.x.toFixed(2)+' '+b.z.toFixed(2)+note);
        const o=was.get(b);if(o){const d=Math.hypot(b.x-o[0],b.z-o[1])*30;assert(d<3||o[2]!==b.u||o[3]!==r,b.id+' leaps '+d.toFixed(1)+' m/s'+note)}was.set(b,[b.x,b.z,b.u,r])
      }
      for(const a of [p.walk.girl,p.walk.dog,p.walk.cat])if(a.fun)for(const k in a.fun)if(typeof a.fun[k]==='number')assert(Number.isFinite(a.fun[k])&&Math.abs(a.fun[k])<60,'fun.'+k+' '+a.fun[k]+note);
      const e=g.find('glasses'),c=g.find('candy');
      for(const i of e.items.concat(c.items))for(const k of ['k','u','x','y','z','yaw','pitch','roll'])assert(Number.isFinite(i[k]),i.name+'.'+k+note);
      for(const k in e.bird)assert(Number.isFinite(e.bird[k]),'pigeon.'+k+note);
      // His own glasses are on his head or somewhere else, never twice in the picture.
      const own=g.gramps.p.glasses,free=e.items[0].k>.05||e.bird.k>.05&&e.bird.wears>0;
      if(free)assert(own===0||own===4&&e.items[0].k<.05,'two pairs: '+own+note);if(e.lost()>1&&!r)assert(own===0||e.what()===3,'he has lost them and wears them: '+own+note);
      if(!r||r.a.id!=='candy')assert(c.items.every(i=>!i.k),'a sweet is left'+note);
      // He does not go on patting his pockets while somebody hugs him or she holds out her fists.
      if(r&&r.a.id!=='glasses')assert(!g.gramps.p.search&&!g.gramps.p.flip&&!g.gramps.p.read,'he still looks for them'+note);
      if(!r&&g.where()==='car')for(const k of loose)assert(!g.gramps.p[k],k+' in the car'+note);
      // Looking out of his head, or a blur over the picture: only for those who play it, and only for a moment.
      if(!r||r.a.id!=='glasses')assert(!e.film.inside&&!e.film.blur&&e.film.frame<0,'the blur is left'+note);
      if(e.film.inside)assert(r.stage===4&&r.cast&1<<heroes.indexOf(p.hero),'he does not play it and looks out of his head'+note)
    }
  };return y
}
const alone=(hero='girl',season='summer')=>{const y=watch(post({season})),p=y.join(hero,'Я');y.run(.2);return {y,p,w:p.walk,g:of(p)}};
function tidy(p,note=''){
  const w=p.walk,g=of(p);note+=why;assert(!g.run()&&!g.busy(),'it goes on '+note);
  for(const a of [w.girl,w.dog].concat(w.tom.out?[w.cat]:[])){
    if(a.perch||w.car.out()&&a!==w.cat||a===w.cat&&(w.tom.on||w.tom.den))continue;
    assert(!a.fun||w.busy()||w.games.busy()||w.antics.kept(a),'a pose is left'+note);assert(a.y<.12,'in the air '+a.y+note);assert(nav.valid(a.x,a.z,.08),'in a wall'+note)
  }
  const e=g.find('glasses');assert.equal(g.gramps.wears,[1,2,0,0,0,0][e.lost()],'his glasses'+note);
  if(!e.lost())for(const b of [g.gran,g.gramps])for(const k of loose)assert(!b.p[k],b.id+'.'+k+' is left'+note)
}
const home=(y,p,note='')=>{
  const g=of(p);for(const q of y.players)gather(q,false);y.run(28);
  assert.equal(g.where(),'car',note+why);for(const b of [g.gran,g.gramps])assert(b.u===0&&gap(b,seats[b.seat].at)<.01,b.id+' is not back'+note+why);assert(!g.car.doorL&&!g.car.doorR,'a door is open'+note)
};
// The two are out on the path, and whatever one wants to play is the button.
function open(q,name){
  const g=of(q.p),a=g.find(name),l=g.acts.indexOf(a);q.w.stop();q.y.run(.1);
  const o=g.offers(q.w.lead()).filter(o=>o.i===l)[0];assert(o,'no button for '+name+why);assert(o.label&&/^grand-/.test(o.icon));return o
}
const start=(q,name)=>{const o=open(q,name);assert(q.w.play('guest',o.scene),'it does not start'+why);return o};
// They come out by the first act there is, without a film.
function out(q){gather(q.p);q.y.run(.3);for(const p of q.y.players)of(p).hear('girl',0,1,1);q.y.run(6);q.p.log.length=0}
const lose=(y,n,v=0)=>{for(const p of y.players)of(p).find('glasses').placed([n,v,5])};
const look=(w,note)=>{for(const a of [1.33,.46,2.16]){const v=w.games.view(a);assert(v&&['x','z','yaw','far','y','high'].every(k=>Number.isFinite(v[k]))&&v.far>.2&&v.far<6,'the lens'+note+JSON.stringify(v))}};

// ---- 1. Which hand?
part('fists',()=>{
  let n=0;
  for(const season of ['summer','winter'])for(const hero of ['girl','dog','cat'])for(const side of [0,1,2]){
    // 0 and 1: the pictures, or a finger on the fist itself; 2: a thumb that does nothing at all.
    why=' '+hero+' '+season+' fist '+side;const q=alone(hero,season),{y,p,w,g}=q;gather(p);y.run(4);
    const o=start(q,'candy');assert(o.bias<-3&&o.hop===1);let t=0,met={},cut=new Set(),two=0,joke=0;
    while(g.run()&&t<50){
      y.run(.1);t+=.1;const r=g.run();if(!r)break;met[r.stage]=1;const v=w.games.view(1.33);if(v)cut.add(v.id);look(w,why);
      const b=w.action();assert(b&&/^grand/.test(b.id)&&b.label&&b.icon,'the button is empty');
      if(r.stage===3&&r.v[2]===1)joke=r.v[1]+1;
      const c=g.choice();
      if(r.stage===2&&!r.v[0]&&r.t>.6){assert(c&&c.length===2,'no two pictures');two=1;if(side<2&&r.t>1){if(n++%2)g.pick(side);else{const f=r.a.things(r);assert.equal(f.length,2);const s=f[side];w.games.tap(null,z=>Math.hypot((z.x-s.x)*300,(z.y-s.y)*300,(z.z-s.z)*300))}y.run(.1);t+=.1;assert.equal(g.run().stage,3,'the fist does not open')}}
      // The second time there is one fist left, and one picture.
      if(r.stage===2&&r.v[0]&&r.t>1&&side<2)w.use()
    }
    assert(two&&joke,'the first time there is a joke');assert(t>12&&t<(side<2?31:38),'it takes '+t.toFixed(1)+why);for(const s of [1,2,3,4,5])assert(met[s],'stage '+s);assert(cut.size===1,'cuts '+[...cut]);
    const heard=said(p);for(const s of ['hide','open','joke','laugh','me'].concat(hero==='girl'?['hush']:[]))assert(heard.includes(s),'not heard: '+s+why);
    assert(p.keep.has('grand',4+heroes.indexOf(hero)),'forgotten');y.run(4);tidy(p);
    // Again, until both hands are empty. Then there is a hug, and no end without one.
    if(side)continue;let hug=0;
    for(let k=0;k<4;k++){gather(p);y.run(.4);if(g.find('glasses').lost())lose(y,0);const o=open(q,'candy');assert(o.bias>0,'it calls again as if it were new');w.play('guest',o.scene);for(let i=0;i<60&&g.run();i++){y.run(1);if(g.run()&&g.run().stage===6)hug=k+1}y.run(3);tidy(p)}
    assert(hug===3||hug===4,'the hug comes at '+hug+why)
  }
  why=''
});
// Whatever is asked of it: there is always something sweet in the end, whichever joke and whichever fist.
part('sweet',()=>{
  for(const hero of ['girl','dog','red'])for(const joke of [0,1,2,3])for(const pick of [0,1])for(const n of joke?[(joke+pick)%3]:[0,1,2]){
    why=' '+hero+' joke '+joke+' fist '+pick+' sweet '+n;const y=watch(post({season:n%2?'winter':'summer'})),p=y.join(hero,'Я'),q={y,p,w:p.walk,g:of(p)};y.run(.2);out(q);const a=q.g.find('candy');a.eaten[hero]=n;
    const o=open(q,'candy');o.v=[joke];q.w.play('guest',o.scene);let got=-1,jokes=0,t=0,last=0;
    while(q.g.run()&&t<40){y.run(.1);t+=.1;const r=q.g.run();if(!r)break;if(r.stage===2&&r.t>.7)q.g.pick(r.v[0]?0:pick);if(r.stage!==last&&r.stage===3&&r.v[2]===1){jokes++;assert.equal(r.v[1],joke-1,'another joke')}if(r.stage===4)got=r.v[1];last=r.stage}
    assert.equal(jokes,joke?1:0);assert(got>=3,'nothing sweet'+why);assert.equal(sweets[got]==='bone',hero==='dog');assert.equal(sweets[got]==='fish',kind(hero)==='cat');assert.equal(a.eaten[hero],n+1);y.run(3);tidy(p)
  }
  why=''
});

// ---- 2. Where are my glasses?
part('lost',()=>{
  // In the car he has them. Out on the path he pushes them up and forgets them; the first time they are on his forehead.
  const q=alone('girl'),{y,p,w,g}=q,e=g.find('glasses');gather(p);y.run(12);assert.equal(e.lost(),0,'lost in the car');out(q);y.run(5);assert.equal(e.lost(),1);assert.equal(g.gramps.p.glasses,2);
  let cloud=0,did={};for(let i=0;i<700;i++){y.run(.1);cloud=Math.max(cloud,e.cloud.k);did[e.what()]=1;if(gap(w.lead(),place)>4)gather(p);assert.equal(g.gramps.p.glasses,2,'he looks for what he wears')}
  assert(cloud>.9);assert(did[0]&&did[1]&&did[2],'pockets, the lamp, the book: '+Object.keys(did));for(const s of ['pat','meet','post','page'])assert(said(p).includes(s),'not heard: '+s);
  const wish=g.wish();assert(wish);const o=open(q,'glasses');assert.equal(o.label,'Да вот же они!');
  // Nobody has to help. When all have gone they go home as they are, and there he does not wear them either.
  home(y,p);y.run(4);assert.equal(g.gramps.wears,2);
  // In whichever way he wakes up.
  for(let k=0;k<4;k++){gather(p);for(let i=0;i<60;i++){y.run(.1);assert.equal(g.gramps.p.glasses,2,'asleep he has found them, '+k)}gather(p,false);y.run(14)}
  gather(p);y.run(2);
  // Later they are somewhere else, and never twice running in the same place.
  const seen=[1];for(let k=0;k<11;k++){lose(y,0);w.stop();gather(p);if(g.where()!=='out')out(q);let t=0;while(!e.lost()&&t<60){y.run(1);t++;if(gap(w.lead(),place)>4)gather(p)}assert(e.lost(),'they are never lost again');assert(e.lost()!==seen[seen.length-1],'twice running '+seen);seen.push(e.lost())}
  for(const n of [2,3,4,5])assert(seen.includes(n),'never at '+n+': '+seen);assert(!seen.slice(1).includes(1),'the forehead once only: '+seen)
});
part('find',()=>{
  for(const season of ['summer','winter'])for(const hero of ['girl','dog','cat','red'])for(const n of [1,2,3,4,5]){
    why=' '+hero+' '+season+' place '+n;const q=alone(hero,season),{y,p,w,g}=q,e=g.find('glasses');out(q);lose(y,n);y.run(1.5);
    const all=g.offers(w.lead()).filter(o=>o.i===2);assert.equal(all.length,n>1?2:1);
    // The second button is where they lie, one can walk up to it, and Lili's wish leads there.
    if(n>1){assert(gap(all[1].at,hides[n])<1.2);assert(nav.path(w.lead(),[{x:all[1].at.x,z:all[1].at.z}]));const v=g.find('glasses').wish(kind(hero));if(hero==='dog')assert(gap(v.at,hides[n])<1.2);if(hero==='girl')assert.equal(v.at,place)}
    start(q,'glasses');let t=0,met={},high=0,worn=0,film=0,frame=0;
    while(g.run()&&t<45){
      y.run(.1);t+=.1;const r=g.run();if(!r)break;met[r.stage]=r.t;look(w,why);const b=w.action();assert(b&&/^grand/.test(b.id)&&b.label&&b.icon);high=Math.max(high,w.lead().y);
      if(r.stage===2){const s=e.items[0];assert(gap(w.lead(),n===5?{x:hides[5].x,z:hides[5].z}:hides[n])<1.25,'too far to take them '+gap(w.lead(),hides[n]).toFixed(2)+why);if(s.k>.05&&s.b===hero&&s.u>.99)worn=1}
      if(r.stage===3)assert(e.items[0].b===hero&&e.items[0].u===1&&e.items[0].turn===1,'not on the nose');
      if(e.film.inside){film+=.1;assert.equal(w.games.view(1.33).id,'grand-eyes');frame=Math.max(frame,e.film.frame)}
    }
    assert(t>9&&t<27,'it takes '+t.toFixed(1)+why);assert(n===1?met[5]&&!met[2]:met[2]&&met[3]&&worn,'stages '+Object.keys(met));assert(met[4]);assert(film>1.6&&film<2.8&&frame>.95,'through his eyes '+film.toFixed(1)+' '+frame);
    if(kind(hero)==='cat'&&(n===2||n===3))assert(high>.7,'he does not jump up: '+high);assert(w.lead().y<.05,'still up there');
    for(const s of ['sharp','who','ho','love'])assert(said(p).includes(s),'not heard: '+s);assert(!said(p).some(s=>s===undefined));
    assert.equal(e.lost(),0);assert.equal(g.gramps.wears,1);assert(p.keep.has('grand',7+Math.min(2,heroes.indexOf(hero))),'forgotten');y.run(4);tidy(p);
    // Quiet for a while: he does not lose them again at once.
    y.run(20);assert.equal(e.lost(),0,'lost again at once');if(n===5||n===3)home(y,p)
  }
  why=''
});

// ---- 3. Broken off at any moment, in every way
const ways={
  stick:(y,p)=>y.run(1,()=>({x:1,z:0})),
  stop:(y,p)=>p.walk.stop(),
  portrait:(y,p)=>{y.move(p,p.hero==='girl'?'dog':'girl')},
  cat:(y,p)=>{y.move(p,p.hero==='cat'?'dog':'cat')},
  home:(y,p)=>{p.walk.stop();p.walk.over=true;y.run(.5);p.walk.over=false}
};
part('break',()=>{
  let n=0;const cuts={candy:[.4,3.5,6,8.5,10.5,13,16,19.5,22,25],glasses:[.4,1.3,2.2,3.4,4.6,5.8,7,8.4,9.8,12,14]};
  for(const name of ['candy','glasses'])for(const hero of ['girl','dog','cat'])for(const way in ways)for(let i=n%3;i<cuts[name].length;i+=3){
    const t=cuts[name][i],spot=1+n%5;why=' '+name+' '+hero+' '+way+' at '+t+(name==='glasses'?' place '+spot:'');const q=alone(hero,n++%3?'summer':'winter'),{y,p,g}=q;out(q);if(name==='glasses')lose(y,spot);
    start(q,name);y.run(t);const r=g.run(),stage=r&&r.stage;ways[way](y,p);y.run(1.2);tidy(p,' stage '+stage);assert(!g.run());
    // What was lost is lost until somebody brings it.
    if(name==='glasses'&&stage&&stage<4)assert.equal(g.find('glasses').lost(),spot,'found by nobody'+why);y.run(3);
    if(n%6===0){gather(p);y.run(.5);start(q,g.find('glasses').lost()?name:'candy');y.run(38);tidy(p)}if(n%9===0)home(y,p)
  }
  why=''
});

// ---- 4. Thumbs. One button does it all, whatever is offered.
part('thumbs',()=>{
  for(const hero of ['girl','dog','cat'])for(const every of [.2,1,3]){
    why=' '+hero+' every '+every;const q=alone(hero,every===1?'winter':'summer'),{y,p,w,g}=q;gather(p);let t=0,on=null;const played={};
    y.run(170,()=>{t+=1/30;if(t>every){t=0;const a=w.action();if(a&&/^grand/.test(a.id))w.use();else if(g.busy())g.tap();else if(gap(w.lead(),place)>4&&!w.busy())gather(p)}const r=g.run();if(r&&r!==on)played[r.a.id]=(played[r.a.id]||0)+1;on=r;return null});
    assert(played.hug&&played.candy&&played.glasses,'played '+JSON.stringify(played)+why);w.stop();y.run(1);tidy(p)
  }
  for(const hero of ['girl','dog','cat']){
    why=' '+hero+' at random';const q=alone(hero,'winter'),{y,p,w,g}=q;out(q);const goals=[place,auto,calm.gran,calm.gramps,hides[4],hides[5],hides[3],{x:-26.6,z:23.4}];let t=0,goal=null;
    y.run(150,()=>{t+=1/30;if(t>.5){t=0;const r=random();goal=r<.5?null:goals[random()*goals.length|0];if(r>.3&&r<.7)w.use();if(r>.9)g.tap(null,()=>40);if(r>.97)w.stop();if(gap(w.lead(),place)>9&&!w.busy()&&!w.car.out())gather(p)}return goal&&to(w.lead(),goal)});
    w.stop();y.run(1);if(!w.car.out()){tidy(p);home(y,p)}
  }
  why=''
});

// ---- 5. Two and four players
// On his way to the lamp he is as far behind as the word was that sent him there. Whoever stands, stands in one place.
const same=(y,late=0,d=.45)=>{const l=y.players.map(of),a=l[0];for(const g of l){assert.equal(g.where(),a.where(),'somewhere else'+why);assert.equal(!!g.run(),!!a.run(),'one plays'+why);assert.equal(g.find('glasses').lost(),a.find('glasses').lost(),'they lie somewhere else on another screen'+why);for(const b of ['gran','gramps'])assert(gap(g[b],a[b])<d+(g[b].pace>.1||a[b].pace>.1?1.3*late:0),b+' '+gap(g[b],a[b]).toFixed(2)+' '+g[b].pace.toFixed(2)+' '+a[b].pace.toFixed(2)+why)}};
part('two',()=>{
  for(const lag of [[.03,.12],[.3,1.2]])for(const name of ['candy','glasses']){
    why=' lag '+lag+' '+name;const y=watch(post({lag})),p=y.join('girl','А'),q=y.join('dog','Б'),P={y,p,w:p.walk,g:of(p)},Q={y,p:q,w:q.walk,g:of(q)};y.run(1);gather(q);out(P);y.run(3);
    if(name==='glasses'){const e=P.g.find('glasses');assert(e.lost()>0,'not lost');assert.equal(Q.g.find('glasses').lost(),e.lost())}
    start(P,name);y.run(4+2*lag[1]);assert(Q.g.run()&&Q.g.run().a.id===name&&Q.g.run().who==='girl');assert(Math.abs(Q.g.run().t-P.g.run().t)<lag[1]+.5||Q.g.run().stage!==P.g.run().stage);
    // Lili wants to be in the picture. Once he has his glasses there is nothing left to look for.
    const o=Q.g.offers(Q.w.lead())[0];
    if(name==='candy'||P.g.run().stage<4){assert.equal(o.label,'И я!');assert(Q.w.play('guest',o.scene));y.run(2+lag[1]);assert(P.g.run().cast&2)}
    // Somebody new comes into the yard in the middle of it.
    const r=y.join('cat','В');y.run(2.5);if(P.g.run()&&P.g.run().t>2)assert(of(r).run()&&of(r).run().stage===P.g.run().stage,'the newcomer sees something else'+why);
    let t=0;while(P.g.run()&&t<45){y.run(.5);t+=.5}assert(t<45);y.run(5);for(const z of [p,q,r])tidy(z);same(y,lag[1]);const bit=name==='candy'?4:7;assert(q.keep.has('grand',bit)&&p.keep.has('grand',bit)&&r.keep.has('grand',bit));assert(!q.keep.has('grand',bit+1),'Lili has got it for looking on')
  }
  why=''
});
// The one who has begun it leaves, in every stage; the other one is not left alone with a hand in the air.
part('leave',()=>{
  let n=0;for(const name of ['candy','glasses'])for(const hero of ['girl','dog','cat'])for(const t of (name==='candy'?[1,5,8,12,17,21,24]:[.6,2,3.4,5,7,9,11]).filter((t,i)=>i%2===heroes.indexOf(hero)%2)){
    const spot=1+n++%5;why=' '+name+' '+hero+' leaves at '+t+' place '+spot;const y=watch(post({})),p=y.join(hero,'А'),q=y.join(hero==='red'?'cat':'red','Б'),P={y,p,w:p.walk,g:of(p)};y.run(.5);gather(q);out(P);lose(y,name==='glasses'?spot:0);
    start(P,name);y.run(t);y.leave(p);
    // Whoever stays plays it to its end, and with the longest search that takes 27.5 s from its beginning.
    y.run(name==='candy'?34:30);tidy(q);const a=of(q).find('glasses').lost();assert(name==='candy'||a>=0);y.run(1);if(n%4===0)home(y,q)
  }
  why=''
});
part('four',()=>{
  for(const lag of [[.03,.12],[.2,1.4]]){
    why=' four, lag '+lag;const y=watch(post({lag,season:lag[1]>1?'winter':'summer'})),all=['girl','dog','cat','red'].map((h,i)=>y.join(h,'P'+i));y.run(1);for(const p of all)gather(p);y.run(1.5);
    const m=all.map(()=>({t:0,goal:null})),goals=[place,calm.gran,calm.gramps,hides[4],hides[5],hides[3]],played={};let on=null;
    const child=p=>{const s=m[all.indexOf(p)];s.t+=1/30;const g=of(p);if(p===all[0]){const r=g.run();if(r&&r!==on)played[r.a.id]=(played[r.a.id]||0)+1;on=r}
      if(s.t>.9){s.t=random()*.4;const r=random();s.goal=g.busy()?r>.95?goals[0]:null:goals[random()*goals.length|0];const a=p.walk.action();if(r<.5&&a&&/^grand/.test(a.id))p.walk.use();else if(r<.6)g.tap();if(gap(p.walk.lead(),place)>8&&!p.walk.busy()&&!p.walk.car.out())gather(p)}return s.goal&&to(p.walk.lead(),s.goal)};
    // What they begin is left to chance: they go on until each of the three has had its turn.
    y.run(200,child);for(let k=0;k<12&&!(played.hug&&played.candy&&played.glasses);k++)y.run(25,child);
    assert(played.hug&&played.candy&&played.glasses,'played '+JSON.stringify(played)+why);for(const p of all)p.walk.stop();y.run(12);for(const p of all)if(!p.walk.car.out()){tidy(p);gather(p)}y.run(9);same(y,lag[1]);
    y.leave(all[0]);y.run(3);y.leave(all[1]);y.run(3);home(y,all[2]);same(y)
  }
  why=''
});

// A friend opens the fist: he sees it as soon as the word has gone there and back, and goes on in step.
part('friend',()=>{
  for(const lag of [[.03,.12],[.3,.6]])for(const both of [false,true]){
    why=' a friend picks, lag '+lag;const y=watch(post({lag})),p=y.join('girl','А'),q=y.join('dog','Б'),P={y,p,w:p.walk,g:of(p)},Q={y,p:q,w:q.walk,g:of(q)};y.run(1);gather(q);out(P);lose(y,0);
    start(P,'candy');y.run(1.5);const o=Q.g.offers(Q.w.lead())[0];assert.equal(o.label,'И я!');Q.w.play('guest',o.scene);
    for(let i=0;i<200&&!(P.g.run().stage===2&&P.g.run().t>1.2+lag[1]);i++)y.run(.1);assert.equal(Q.g.run().stage,2,'he does not see the fists'+why);
    Q.g.pick(1);if(both)P.g.pick(0);let t=0;while(Q.g.run().stage===2&&t<9){y.run(1/30);t+=1/30}
    assert(t<2*lag[1]+.3,'his own fist opens after '+t.toFixed(2)+why);y.run(lag[1]+.1);assert.equal(P.g.run().stage,Q.g.run().stage,why);assert.equal(P.g.run().v[0],Q.g.run().v[0],'two fists open'+why);
    // From now on every stage begins on his screen as it does on hers.
    const at=[{},{}];for(let i=0;i<1100&&(P.g.run()||Q.g.run());i++){y.run(1/30);[P,Q].forEach((z,k)=>{const r=z.g.run();if(r&&at[k][r.stage+' '+r.v]===undefined)at[k][r.stage+' '+r.v]=i/30})}
    for(const k in at[0])if(at[1][k]!==undefined)assert(Math.abs(at[0][k]-at[1][k])<lag[1]+.3,'out of step at '+k+' by '+(at[0][k]-at[1][k]).toFixed(2)+why);assert(at[0]&&Object.keys(at[1]).length>=3);y.run(4);tidy(p);tidy(q)
  }
  why=''
});
// A cat who joins in is taken up into their arms, and in the end he is down again, however it ends.
part('arms',()=>{
  let n=0;for(const name of ['candy','glasses'])for(const hero of ['cat','red'])for(const way of ['end','stick','leave','portrait']){
    why=' '+hero+' up in their arms, '+name+' '+way;const y=watch(post({season:n++%2?'winter':'summer'})),p=y.join('girl','А'),q=y.join(hero,'Б'),P={y,p,w:p.walk,g:of(p)},Q={y,p:q,w:q.walk,g:of(q)};y.run(1);gather(q);out(P);lose(y,name==='glasses'?1:0);
    start(P,name);y.run(name==='candy'?1.5:.5);const o=Q.g.offers(Q.w.lead())[0];assert(o&&o.label==='И я!',why);Q.w.play('guest',o.scene);
    let high=0;for(let i=0;i<90&&high<.4;i++){y.run(.1);high=Math.max(high,Q.w.lead().y)}assert(high>.4,'nobody takes him up '+high.toFixed(2)+why);y.run(.6);
    if(way==='stick')y.run(1,z=>z===q?{x:1,z:0}:null);if(way==='leave')y.leave(p);if(way==='portrait')y.move(q,'dog');
    y.run(way==='end'?32:way==='leave'?34:3);if(way!=='portrait')assert(Q.w.lead().y<.12&&(!Q.w.lead().fun||!Q.w.lead().fun.held||P.g.run()&&way==='portrait'),'he is still up there '+Q.w.lead().y+why);
    if(way!=='leave'){for(let i=0;i<40&&P.g.run();i++)y.run(1);y.run(3);tidy(p)}y.run(1);tidy(q)
  }
  why=''
});
// Whoever stands there and looks on has him in the picture; whoever goes away has his own lens again. And a finger on what
// it is about begins to look for them, whatever the yellow button says.
part('look',()=>{
  for(const hero of ['girl','dog','cat']){
    why=' '+hero+' looks on';const q=alone(hero),{y,p,w,g}=q,e=g.find('glasses');out(q);lose(y,1);y.run(4.5);const seen={};
    for(let i=0;i<500;i++){y.run(.1);const v=w.games.view(1.33);if(!v){assert(!(e.cloud.k>.5),'nobody films him at '+e.what()+why);continue}assert.equal(v.id,'grand-watch',why);seen[e.what()]=1;
      const off=Math.abs((g.gramps.x-v.x)*Math.cos(e.film.yaw)+(g.gramps.z-v.z)*Math.sin(e.film.yaw)),deep=v.far-(v.x-g.gramps.x)*Math.sin(e.film.yaw)+(v.z-g.gramps.z)*Math.cos(e.film.yaw);assert(deep>1.4&&off/deep<.74*.95,'he is out of the picture '+off.toFixed(2)+' '+deep.toFixed(2)+why)}
    for(const k of [0,1,2])assert(seen[k],'not filmed: '+k+why);
    y.run(.4,()=>({x:0,z:1}));assert(!w.games.view(1.33),'the lens does not let go'+why);
    gather(p);y.run(1);w.stop();w.games.things().filter(z=>z.b===g.gramps)[0].tap();let t=0;while(!(g.run()&&g.run().a.id==='glasses')&&t<9){y.run(.1);t+=.1}assert(t<9,'a finger on him begins '+(g.run()&&g.run().a.id)+why);w.stop();y.run(3);
    // On the glasses in the grass.
    lose(y,4);gather(p);y.run(1);const s=w.games.things().filter(z=>e.signs().indexOf(z)===1)[0];assert(s,'nothing to touch'+why);s.tap();t=0;while(!(g.run()&&g.run().a.id==='glasses')&&t<12){y.run(.1);t+=.1}assert(t<12,'a finger on them begins nothing'+why);y.run(26);tidy(p)
  }
  why=''
});

// ---- 6. All places can be reached, nobody stands in the way of the others, and the things are light.
part('path',()=>{
  assert.deepEqual(acts.slice(0,3).map(a=>a[0]),['hug','candy','glasses']);
  for(const n of [4,5])assert(nav.valid(hides[n].x,hides[n].z,.12),'nobody gets to place '+n);
  const rack=candyParts({folk:{},models:{},point(){}}).rack;let most=0;for(const n of rack.names){const t=rack.triangles(n);assert(t>0&&t<1300,n+' '+t);most=Math.max(most,t)}assert(most+rack.triangles('paper')+rack.triangles('crumbs')<3000,'too many triangles')
});
if(!only)console.log('PASS yard-grand-sweets: every fist and joke, five places for the glasses, every interruption, thumbs, one, two and four players, a bad line, a friend who picks, a cat in their arms, the lens on him');
