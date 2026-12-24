// Grandma and grandpa (grand.js, grand-hug.js) without pictures: the calm life in the car, the hug of
// every hero, a tiny act plugged in as the next ones will be, every interruption, thumbs of all kinds,
// one to four players and a bad line. In the end they always sit in their car again, the doors shut.
import assert from 'node:assert/strict';
import {post as anyYard,nav,random,gap,to} from './yard-post.mjs';
import {list} from '../src/yard/games.js';
import {grandPlay,acts as everyAct,wheres,met} from '../src/yard/grand.js';
import {auto,calm,post as place,seats,heroes,spot,floor} from '../src/yard/grand-kit.js';

// This test is about the core and the hug. The other acts have a test of their own each, and are not at home here:
// what is counted below, buttons and bits, is counted with the hug alone.
const acts=everyAct.slice(0,1),core=list.map(([name,make])=>[name,name==='grand'?o=>grandPlay(Object.assign({},o,{acts})):make]),post=(o={})=>anyYard(Object.assign({},o,{games:o.games||core}));
const only=process.argv[2]||'',part=(name,f)=>{if(!only||name.startsWith(only)){const t=Date.now();f();if(only||process.env.LOUD)console.log(name,((Date.now()-t)/1000).toFixed(1)+' s')}};
const put=(a,x,z,h=-1.6)=>Object.assign(a,{x,z,heading:h,y:floor,floor,way:[],goal:null,pace:0,speed:0,vx:0,vz:0});
const of=p=>p.walk.games.find('grand'),said=(p,what)=>p.log.filter(q=>q[0]==='game'&&q[1].game==='grand'&&(!what||q[1].what===what)).map(q=>q[1].what);
const at={girl:[-25.2,28.4],dog:[-25.3,26.2],cat:[-25.7,28.9],red:[-25.4,27.4]};
// Everybody a player leads stands on the path in front of the bonnet.
function gather(p,near=true){
  const w=p.walk,k=near?0:14;
  if(p.hero==='girl'||p.hero==='dog'){put(w.girl,at.girl[0],at.girl[1]+k);put(w.dog,at.dog[0],at.dog[1]+k)}else put(w.lead(),at[p.hero][0],at[p.hero][1]+k)
}
// What must be true after every step, on every screen.
let why='';
function watch(y){
  const was=new Map();
  y.each=()=>{
    for(const p of y.players){
      const g=of(p),note=why+' '+p.hero+' run '+(g.run()?g.run().a.id+g.run().stage+' '+g.run().t.toFixed(2):'-')+' '+g.where();
      for(const b of [g.gran,g.gramps]){
        for(const k in b.p)if(typeof b.p[k]==='number')assert(Number.isFinite(b.p[k])&&Math.abs(b.p[k])<4,b.id+'.'+k+' '+b.p[k]+note);
        for(const s of ['l','r'])if(b.p.reach[s])assert(b.p.reach[s].every(v=>Number.isFinite(v)&&Math.abs(v)<3.2),b.id+' reaches '+b.p.reach[s]+note);
        assert(b.u>=0&&b.u<=1&&b.on>=0&&b.on<=1);
        if(b.u===1)assert(nav.valid(b.x,b.z,.1),b.id+' stands in something at '+b.x.toFixed(2)+' '+b.z.toFixed(2)+note);
        const o=was.get(b);if(o){const d=Math.hypot(b.x-o[0],b.z-o[1])*30;assert(d<3||o[2]!==b.u||o[3]!==g.run(),b.id+' leaps '+d.toFixed(1)+' m/s'+note)}
        was.set(b,[b.x,b.z,b.u,g.run()])
      }
      const c=g.car;for(const k of ['doorL','doorR','windowL','windowR'])assert(c[k]>=0&&c[k]<=1,k);
      // Nobody gets out through a door that is shut.
      for(const [b,k] of [[g.gran,'doorR'],[g.gramps,'doorL']])if(b.u>.1&&b.u<.9)assert(c[k]>.5,b.id+' comes through the door'+note);
      for(const a of [p.walk.girl,p.walk.dog,p.walk.cat]){if(a.fun)for(const k in a.fun)if(typeof a.fun[k]==='number')assert(Number.isFinite(a.fun[k])&&Math.abs(a.fun[k])<60,'fun.'+k+note)}
    }
  };return y
}
const alone=(hero='girl',season='summer',games)=>{const y=watch(post({season,games})),p=y.join(hero,'Я');y.run(.2);const w=p.walk;return {y,p,w,g:of(p)}};
// After whatever it was: nobody hangs in the air or in a wall, no hand stays up.
function tidy(p,note=''){
  const w=p.walk,g=of(p);note+=why;
  assert(!g.run()&&!g.busy(),'it goes on '+note);
  for(const a of [w.girl,w.dog].concat(w.tom.out?[w.cat]:[])){
    if(a.perch||w.car.out()&&a!==w.cat||a===w.cat&&(w.tom.on||w.tom.den))continue;
    assert(!a.fun||w.busy()||w.games.busy()||w.antics.kept(a),'a pose is left'+note);
    assert(a.y<.12,'in the air '+a.y+note);assert(nav.valid(a.x,a.z,.08),'in a wall '+a.x.toFixed(2)+' '+a.z.toFixed(2)+note)
  }
}
const home=(y,p,note='')=>{
  // The others may play on: these two go back into the car when nobody is near any more.
  const g=of(p);for(const q of y.players)gather(q,false);y.run(26);
  assert.equal(g.where(),'car',note+why);for(const b of [g.gran,g.gramps])assert(b.u===0&&b.on===1&&gap(b,seats[b.seat].at)<.01,b.id+' is not back '+b.u+note+why);
  assert(!g.car.doorL&&!g.car.doorR,'a door is open'+note);for(const a of [p.walk.girl,p.walk.dog,p.walk.cat])assert(!a.fun||a.fun.k<.05||p.walk.busy()||p.walk.games.busy(),'a pose is left')
};
const press=p=>{const a=p.walk.action();return a&&/^grand/.test(a.id)?p.walk.use():false};
// Seen for the first time the two have just woken up: then the button belongs to them already.
const greeting=p=>p.walk.busy()&&of(p).filming()&&!of(p).run();
const ask=p=>{if(greeting(p))return p.walk.use();const o=of(p).offers(p.walk.lead()).slice().sort((a,b)=>a.bias-b.bias)[0];return !!o&&p.walk.play('guest',o.scene)};

// ---- 1. They live in there, and nobody has to press anything
part('calm',()=>{
  const {y,p,w,g}=alone('girl');
  y.run(3);assert.equal(said(p).length,0,'heard in the courtyard');assert.equal(g.mood(),'nap');
  gather(p,false);y.run(3);
  assert.deepEqual(said(p),['toot','answer'],'one toot for whoever comes round the house, and our car answers');
  y.run(9);assert.equal(g.mood(),'nap');assert(g.gramps.p.nap===1&&g.gramps.p.eyes===0&&g.gran.p.read===1&&g.gramps.p.lean>.7,'he sleeps on her shoulder, she reads');
  let turned=0;for(let i=0;i<80;i++){y.run(.1);turned=Math.max(turned,g.gran.p.page)}assert(turned>.5,'a page');
  // Near: the lens leans in through the windscreen. She nudges him, he starts, his glasses hang from one
  // ear, both wave: all of it in the picture, and I run up to them meanwhile.
  gather(p);const seen={},sees=()=>{const a=g.gran.p,b=g.gramps.p,v=w.games.view(1.33),k=v&&v.id==='grand-hello'?1:2,on=n=>{seen[n]=seen[n]||k};if(b.eyes>1.5)on('start');if(b.glasses===3)on('askew');if(a.wave)on('gran');if(b.wave>.8)on('gramps');if(b.laugh>.5)on('laugh');if(g.car.blink)on('lamps');if(a.lean>.8)on('elbow')};
  let lens=0;for(let i=0;i<70;i++){y.run(.1);sees();if(w.games.view(1.33)){lens+=.1;assert(w.action()&&w.action().id==='grand-hug','no button meanwhile')}}
  assert.deepEqual(seen,{elbow:1,start:1,askew:1,lamps:1,gran:1,gramps:1,laugh:1});assert(lens>3&&lens<4.2,'the lens stays '+lens.toFixed(1));
  assert(gap(w.lead(),place)<2,'not in front of them');assert(w.wish()&&w.wish().quiet,'the bubble hangs before their faces');
  assert.equal(said(p,'beep').length,1);assert.equal(said(p,'start').length,1);assert.equal(g.gramps.p.glasses,1,'straight again');assert.equal(g.mood(),'watch');assert(g.car.windowR>.8,'her window goes down');
  y.run(20);assert.equal(said(p,'beep').length,1,'once is enough');
  gather(p,false);y.run(14);assert.equal(g.mood(),'nap');assert.equal(said(p,'toot').length,1);assert(g.car.windowR<.05);
  // The second, third and fourth time they wake up in another way, without the lens and the horn.
  const ways=[];for(let i=0;i<3;i++){const n=p.log.length;let wink=0;gather(p);for(let k=0;k<40;k++){y.run(.1);assert(!w.games.view(1.33)&&!w.busy(),'the lens again');if(g.gramps.p.wink)wink=1}ways.push(p.log.slice(n).filter(q=>q[0]==='game'&&q[1].game==='grand').map(q=>q[1].what).filter(q=>/start|beep|wink|sneeze|laugh/.test(q)).join()+wink);gather(p,false);y.run(14);assert.equal(g.mood(),'nap')}
  assert.deepEqual(ways,['laugh1','wink0','sneeze0']);
  // The stick ends it at once; one that has been pushed all the time a little later.
  for(const held of [false,true]){
    const c=alone('girl');gather(c.p);let t=0;c.y.run(.2);assert(greeting(c.p));const l=c.w.lead();
    if(!held)c.y.run(.4);while(greeting(c.p)&&t<5){c.y.run(.1,()=>({x:0,z:1}));t+=.1}assert(t<(held?2.8:.25),'the stick waits '+t.toFixed(1));assert.equal(c.w.games.view(1.33),null);const z=l.z;c.y.run(.5,()=>({x:0,z:1}));assert(l.z>z+.5,'she does not walk on')
  }
  // On the way to somebody else, with a bag in her hand or from the other side of the house nothing of this happens.
  {const c=alone('girl');gather(c.p,false);c.w.send({x:-23.4,z:12});let on=false;for(let i=0;i<120;i++){c.y.run(.1);on=on||greeting(c.p)}assert(!on,'held up on her way')}
  // A finger on the car calls the hero over and presses the button for him.
  assert(g.things().length>=5&&g.things().every(q=>Number.isFinite(q.x+q.y+q.z)));g.things()[0].tap();
  y.run(16);assert(g.run()||said(p,'hug').length,'the finger on the car led to nothing');
  // Nobody has to press: with a thumb that does nothing all goes on for ever.
  const z=alone('dog','winter');gather(z.p);z.y.run(60);tidy(z.p)
});

// ---- 2. The hug, alone, for everybody
part('hug',()=>{
  for(const season of ['summer','winter'])for(const hero of ['girl','dog','cat']){
    why=' '+hero+' '+season;
    const {y,p,w,g}=alone(hero,season),i=heroes.indexOf(hero);put(w.lead(),at[hero][0],36);y.run(1);
    const wish=w.wish();assert(wish&&wish.icon==='grand-gran','the bubble shows her face, not '+(wish&&wish.id));assert(gap(wish.at,place)<.01&&!wish.quiet);gather(p);y.run(1);
    assert(!p.keep.has('grand',i));assert(press(p),'no button');
    // The answer of the button: something moves at once.
    y.run(.14);assert(g.run()&&(g.car.doorR>0||g.car.doorL>0),'nothing happens within .15 s');
    let t=0,closest=9,stages=new Set(),cut=new Set();const me=w.lead(),who=hero==='girl'?g.gran:g.gramps;
    while(g.run()&&t<30){y.run(.1);t+=.1;const r=g.run();if(!r)break;stages.add(r.stage);const v=w.games.view(1.33);if(v){cut.add(v.id);assert(['x','z','yaw','far','y','high'].every(k=>Number.isFinite(v[k])))}
      if(r.stage>1){closest=Math.min(closest,gap(me,who));if(r.t>.9&&r.t<2){assert(gap(me,who)<.75,'too far for a touch '+gap(me,who).toFixed(2));const off=Math.abs(Math.atan2(Math.sin(Math.atan2(who.x-me.x,who.z-me.z)-me.heading),Math.cos(Math.atan2(who.x-me.x,who.z-me.z)-me.heading)));assert(off<.5,'he looks away '+off.toFixed(2))}}
      const b=w.action();assert(b&&/^grand/.test(b.id)&&b.label&&b.icon,'the button is empty')}
    // They wave good-bye, and the friends do not walk through the picture.
    y.run(.3);const bye=w.games.view(1.33);assert(bye&&bye.id==='grand-bye'&&(g.gran.p.wave||y.run(.4)||g.gran.p.wave),'no good-bye');y.run(3);assert(!w.games.view(1.33));
    assert(t>6&&t<18,'it takes '+t.toFixed(1)+' s');assert.equal(stages.size,hero==='girl'?3:2);assert.deepEqual([...cut],['grand-hug']);
    const heard=said(p);for(const q of hero==='girl'?['door','ah','hug','all','love','kiss']:hero==='dog'?['door','lick','askew','love']:['door','purr','love'])assert(heard.includes(q),'not heard: '+q);
    assert(p.keep.has('grand',i),'forgotten');assert.equal(g.where(),'out');y.run(1);tidy(p);
    // They stay on the path as long as somebody is there, he has his arm round her.
    y.run(12);assert.equal(g.where(),'out',why+' '+gap(w.lead(),place).toFixed(1)+' '+w.lead().x.toFixed(1)+' '+w.lead().z.toFixed(1)+' busy '+w.busy()+w.act);assert(gap(g.gran,calm.gran)<.05&&gap(g.gramps,calm.gramps)<.05);assert(g.gramps.p.reach.r,'his arm');
    assert(!w.wish()||w.wish().icon!=='grand-gran','once is enough for the bubble');
    // Whoever looked on has his own still before him.
    for(const h of heroes)if(h!==hero)assert(!p.keep.has('grand',heroes.indexOf(h)),h+' has got something for looking on');
    // Once more: the cat gets the other one.
    gather(p);y.run(.3);const o=g.offers(w.lead())[0];assert(o);if(hero==='cat')assert.equal(o.label,'Потереться');assert(ask(p));y.run(20);tidy(p);home(y,p)
  }
  why=''
});
// The red cat is a player of his own.
part('red',()=>{const y=watch(post({})),p=y.join('girl','А'),q=y.join('red','Б');y.run(1);gather(p,false);gather(q);y.run(1);assert(ask(q));y.run(3);assert(of(p).run()&&of(p).run().who==='red');y.run(18);assert(q.keep.has('grand',met.red));tidy(p);tidy(q);home(y,p)});

// ---- 3. An act as the next programmers will write it. It uses every place where one plugs in.
const book=[];
function tinyAct(g){
  let n=0,seen=0;const mark=spot(-1.6,2.4,Math.PI/2),ball={x:0,z:0,r:.2};
  return {id:'tiny',most:30,
    offers:h=>[{label:'Раз',icon:'grand-gran',v:[3,.25]},{label:'Два',icon:'grand-gramps',v:[4],bias:1}],
    joins:(h,run)=>run.stage===2?{label:'И я!',icon:'grand-hug'}:null,
    wish:h=>g.marked(0)?null:{icon:'grand-gramps',rank:1},
    begin(run){n=seen=0;book.push('begin '+g.me()+' '+run.who)},
    staged(run){book.push('stage '+g.me()+' '+run.stage+' '+run.v.join())},
    joined(h,run){book.push('joined '+g.me()+' '+h)},
    tick(dt,run){
      const there=g.to(g.gramps,mark,1.5);g.sit(g.gran);g.glance(g.gramps,g.body(run.who),1);g.gramps.p.laugh=1;g.car.trunk=1;
      for(const h of heroes)if(g.in(h))g.fun(h).laugh=1;
      if(run.stage===1&&g.mine()&&there)g.next(2,run.v[0]*2,run.v[1],7);
      if(run.stage===2){g.touch('gramps','r',run.who,'crown',1);if(run.t>3)seen=1;if(g.mine()&&run.t>5)g.end()}
    },
    move:(h,dt,k,run)=>g.stand(g.body(h),{x:mark.x+1+.3*heroes.indexOf(h),z:mark.z,h:-Math.PI/2},2.4,dt),
    prompt:run=>({id:'tiny',label:'Тык',icon:'grand-gran',at:g.gramps,tap(){g.tell(5,.5);n++}}),
    view:()=>({id:'tiny',x:mark.x,z:mark.z,yaw:-1.6,far:4,y:.8,high:1.4}),
    poke(){n++;g.tell(5,.5)},talk(h,a,b){book.push('talk '+g.me()+' '+h+' '+a+' '+b)},
    lies:()=>{ball.x=mark.x;ball.z=mark.z+1;return n?[ball]:[]},
    stop(run,ok){g.car.trunk=0;if(ok)g.mark(0);book.push('stop '+g.me()+' '+ok);n=0},count:()=>n}
}
const two=list.map(([name,make])=>[name,name==='grand'?o=>grandPlay(Object.assign({},o,{acts:acts.concat([['tiny',tinyAct]])})):make]);
part('plug',()=>{
  book.length=0;const y=watch(post({games:two})),p=y.join('girl','А'),q=y.join('dog','Б'),g=of(p),h=of(q);
  y.run(.5);gather(p);gather(q);y.run(5);
  const mine=g.offers(p.walk.lead());assert.equal(mine.length,3);assert.equal(mine[1].id,'grand-tiny');assert.equal(mine[2].id,'grand-tiny1');
  assert(p.walk.play('guest',mine[1].scene));y.run(.4);assert(h.run()&&h.run().a.id==='tiny'&&h.run().who==='girl');
  y.run(6);assert.equal(g.run().stage,2);assert.deepEqual(h.run().v,[6,.25,7]);assert(Math.abs(g.run().t-h.run().t)<.4,'the clocks');assert.equal(h.car.trunk,1);
  assert(gap(g.gramps,h.gramps)<.15&&g.gran.u===0,'the same picture on both screens');
  // Lili comes to it, and each finger is heard over there.
  assert(ask(q));y.run(.5);assert.equal(g.run().cast,h.run().cast);assert(g.run().cast&2);g.tap();q.walk.games.prompt().tap();y.run(.5);
  // Somebody new comes into the yard in the middle of it.
  const r=y.join('cat','В'),c=of(r);y.run(1);assert(c.run()&&c.run().stage===2&&c.run().t>1.5,'the newcomer');assert(gap(c.gramps,g.gramps)<.3);
  y.run(8);for(const z of [p,q,r]){tidy(z);assert.equal(of(z).car.trunk,0);assert(z.keep.has('grand',4),z.hero+' has not got the bit')}
  for(const s of ['begin girl girl','begin dog girl','begin cat girl','stage girl 1 3,0.25','stage dog 1 3,0.25','stage girl 2 6,0.25,7','stage dog 2 6,0.25,7','joined girl dog','talk dog girl 5 0.5','talk girl dog 5 0.5','stop girl true','stop dog true','stop cat true'])assert(book.includes(s),'missing: '+s+'\n'+book.join('\n'));
  assert(!book.some(s=>/^talk (girl girl|dog dog)/.test(s)),'my own finger came back');
  home(y,p)
});
// What the later acts need: a fist one can touch, two pictures, a thing that lies hidden and is known on
// every screen, and a cat up on the bonnet.
function fistAct(g){
  let hit='',n=0;
  return {id:'fist',most:30,offers:h=>[{label:'В какой ручке?',icon:'grand-gran',bias:n?1.2:-3.2}],
    tick(dt,run){g.sit(g.gran);if(g.mine()&&run.t>9)g.end()},
    things:run=>[-1,1].map(s=>({x:g.gran.x+s*.3,y:1,z:g.gran.z,tap(){hit+=s<0?'L':'R';book.push('fist '+hit)}})),
    choice:run=>run.t>2&&run.t<4?[['Левая','grand-gran'],['Правая','grand-gramps']]:null,pick(i){hit+=i;book.push('pick '+i)},
    tap(q){if(q&&q.x>-20){book.push('ground '+q.x);return true}return false},poke(){book.push('poke')},
    placed(v){book.push('placed '+g.me()+' '+v)},seed(){if(!g.shared&&g.first())g.share(3,.255)},say:(...v)=>g.share(...v),known:()=>g.shared,
    stop(){n++}}
}
function bonnetAct(g){
  const up=spot(0,1.35,Math.PI/2),there={x:up.x,z:up.z,h:up.h,y:g.car.bonnet(0,1.35)},before=spot(0,2.55,-Math.PI/2);let land=false;
  return {id:'bonnet',most:30,offers:h=>h==='cat'?[{label:'На капот',icon:'grand-gran',bias:-9}]:[],begin(){land=false},
    tick(dt,run){g.sit(g.gran);g.sit(g.gramps);if(g.mine()&&run.t>7)g.end()},
    move(h,dt,k,run){const b=g.body(h);if(!land&&run.t<1.6)return g.stand(b,before,2.4,dt);if(!land){land=g.spring(b,there,dt);return}g.lift(b,there.y)},
    stop(){}}
}
const all4=list.map(([name,make])=>[name,name==='grand'?o=>grandPlay(Object.assign({},o,{acts:acts.concat([['fist',fistAct],['bonnet',bonnetAct]])})):make]);
part('socket',()=>{
  book.length=0;const y=watch(post({games:all4,lag:[.05,.3]})),p=y.join('girl','А'),q=y.join('dog','Б'),A=()=>of(p).find('fist');
  y.run(.5);gather(p);gather(q);y.run(5);
  // Nobody plays, and both know where it lies. Only one of them decides.
  A().seed();of(q).find('fist').seed();y.run(1);assert.deepEqual(A().known(),[3,.26]);assert.deepEqual(of(q).find('fist').known(),[3,.26]);assert(book.includes('placed girl 3,0.26')&&book.includes('placed dog 3,0.26'));
  // Both say something in the same moment: in the end both believe the same.
  A().say(1);of(q).find('fist').say(2);y.run(1);assert.deepEqual(A().known(),of(q).find('fist').known());
  const was=A().known();const r=y.join('cat','В');y.run(2);assert.deepEqual(of(r).find('fist').known(),was,'the newcomer does not know it');
  y.leave(p);y.run(1);const p2=y.join('girl','А');y.run(2);assert.deepEqual(of(p2).find('fist').known(),was,'after a reload');A().say(9);
  // A finger on the left fist, on the right one, beside them, on the lawn; and the pets keep out of it.
  gather(p2);y.run(5);const o=of(p2).offers(p2.walk.lead()).find(o=>o.id==='grand-fist');assert(p2.walk.play('guest',o.scene));y.run(1);book.length=0;
  const g=of(p2),at=s=>({x:g.gran.x+s*.3,y:1,z:g.gran.z}),px=t=>v=>Math.hypot((v.x-t.x)*200,(v.y-t.y)*200,(v.z-t.z)*200),tap=(t,ground)=>p2.walk.games.tap(ground,px(t));
  const noise=p2.log.length;assert(tap(at(-1),null)&&tap(at(1),{x:-30,z:25})&&tap({x:0,y:0,z:0},{x:-10,z:25})&&tap({x:0,y:0,z:0},null));
  assert.deepEqual(book,['fist L','fist LR','ground -10','poke']);assert(!p2.log.slice(noise).some(e=>e[0]==='game'&&e[1].game!=='grand'),'another game has heard the finger');
  // Two pictures, and one button again.
  assert.equal(g.choice(),null);y.run(1.5);assert.deepEqual(g.choice()[1],['Правая','grand-gramps']);assert.equal(p2.walk.action().label,'Левая');p2.walk.use();assert(g.pick(1));assert(book.includes('pick 0')&&book.includes('pick 1'));y.run(2);assert.equal(g.choice(),null);assert(!g.pick(1));y.run(8);tidy(p2);
  // Up on the warm bonnet. He stays there, on the other screens as well, and comes down by himself however it ends.
  for(const end of ['alone','stick','portrait','leave']){
    why=' bonnet '+end;gather(r);r.walk.stop();y.run(5);const o=of(r).offers(r.walk.lead()).find(o=>o.id==='grand-bonnet');assert(o&&r.walk.play('guest',o.scene),'no bonnet');y.run(3.5);
    const c=r.walk.cat,h=of(r).car.bonnet(0,1.35);assert(Math.abs(c.y-h)<.02&&gap(c,spot(0,1.35))<.05,'he sinks '+c.y);assert(Math.abs(p2.crew.body('cat').y-h)<.05);assert(of(r).post(c)===place);
    if(end==='stick')y.run(1,()=>({x:1,z:0}));else if(end==='portrait'){r.walk.stop();y.run(1)}else if(end==='leave')r.walk.over=true;y.run(end==='alone'?5:1.2);r.walk.over=false;y.run(.5);
    assert(c.y<.03&&nav.valid(c.x,c.z,.2),'he hangs at '+c.x.toFixed(2)+' '+c.y.toFixed(2)+' '+c.z.toFixed(2)+why);tidy(r)
  }
  why=''
});
// Everything known, the acts take turns.
part('turns',()=>{
  const mk=(id,label)=>g=>{let done=false;return {id,offers:h=>[{label,icon:'grand-gran',bias:done?1.2:-3.2}],wish:h=>done?null:{icon:'grand-gran',rank:1,say:id},tick(dt,r){g.sit(g.gran);if(g.mine()&&r.t>2)g.end()},stop(){done=true}}};
  const games=list.map(([n,m])=>[n,n==='grand'?o=>grandPlay(Object.assign({},o,{acts:acts.concat([['candy',mk('candy','Конфета')],['glasses',mk('glasses','Очки')]])})):m]);
  for(const hero of ['girl','cat']){
    const y=post({games}),p=y.join(hero,'А'),got=[];y.run(1);gather(p);y.run(5);
    for(let i=0;i<9;i++){const a=p.walk.action();got.push(a?a.label:'-');assert(a&&/^grand/.test(a.id),'the button is '+(a&&a.id));p.walk.use();for(let t=0;t<30&&of(p).busy();t++)y.run(1);y.run(.5);if(gap(p.walk.lead(),place)>2.5)gather(p)}
    for(let i=1;i<9;i++)assert(got[i]!==got[i-1],'twice running: '+got.join(' > '));for(let i=2;i<9;i++)assert(got[i]!==got[i-2],'only two of three: '+got.join(' > '))
  }
});

// ---- 4. Broken off at any moment, in every way
const ways={
  stick:(y,p)=>y.run(1,()=>({x:1,z:0})),
  stop:(y,p)=>p.walk.stop(),
  portrait:(y,p)=>{y.move(p,p.hero==='girl'?'dog':'girl')},
  cat:(y,p)=>{y.move(p,p.hero==='cat'?'dog':'cat')},
  home:(y,p)=>{gather(p);p.walk.stop();p.walk.over=true;y.run(.5);p.walk.over=false}
};
part('break',()=>{
  let n=0;
  for(const hero of ['girl','dog','cat'])for(const way in ways)for(let t=.1+n%3*.9;t<13;t+=3.1){
    why=' '+hero+' '+way+' at '+t.toFixed(1);const {y,p,g}=alone(hero,n++%2?'winter':'summer');gather(p);y.run(.4);assert(ask(p));y.run(t);
    ways[way](y,p);y.run(1.2);tidy(p);assert(!(g.run()));y.run(3);
    // And it can be played again at once.
    if(n%5===0){gather(p);p.walk.stop();y.run(.5);assert(ask(p),'not again');y.run(22);tidy(p)}if(n%7===0)home(y,p)
  }
  why=''
});

// ---- 5. Thumbs
part('thumbs',()=>{
  for(const hero of ['girl','dog','cat'])for(const every of [.25,1,2.5,5]){
    why=' '+hero+' every '+every;const {y,p,w,g}=alone(hero,every===1?'winter':'summer');gather(p);let t=0,hugs=0,on=false;
    y.run(48,()=>{t+=1/30;if(t>every){t=0;const a=w.action();if(a&&/^grand/.test(a.id))w.use();else if(g.busy())g.tap();else if(gap(w.lead(),place)>3)gather(p)}const r=!!g.run();if(r&&!on)hugs++;on=r;return null});
    assert(hugs>=1,'no hug');assert(p.keep.has('grand',heroes.indexOf(hero)),'not finished');w.stop();y.run(1);tidy(p)
  }
  // One who only steers, and one who does everything at random.
  for(const hero of ['girl','dog','cat']){
    why=' '+hero+' steers';const a=alone(hero);gather(a.p);const goals=[place,auto,calm.gran,calm.gramps,{x:-26.6,z:23.4},{x:-29.4,z:27.6}];let t=0,goal=place;
    a.y.run(60,()=>{t+=1/30;if(t>1.3){t=0;goal=goals[random()*goals.length|0]}return to(a.w.lead(),goal)});tidy(a.p);
    why=' '+hero+' at random';const b=alone(hero,'winter');gather(b.p);t=0;goal=null;
    b.y.run(120,()=>{t+=1/30;if(t>.5){t=0;const r=random();goal=r<.45?null:goals[random()*goals.length|0];if(r>.3&&r<.7)b.w.use();if(r>.9)of(b.p).tap();if(r>.97)b.w.stop();if(gap(b.w.lead(),place)>9&&!b.w.busy()&&!b.w.car.out())gather(b.p)}return goal&&to(b.w.lead(),goal)});
    b.w.stop();b.y.run(1);if(!b.w.car.out()){tidy(b.p);home(b.y,b.p)}
  }
  why=''
});

// ---- 6. Two and four players, a bad line
// `d` metres apart is the same: on the way they are as far behind as the message was.
const same=(y,d=.4)=>{const note=' ';const l=y.players.map(of),a=l[0];for(const g of l){assert.equal(g.where(),a.where(),'they are somewhere else on another screen'+note+why);assert.equal(!!g.run(),!!a.run());for(const b of ['gran','gramps'])assert(gap(g[b],a[b])<d,b+' '+gap(g[b],a[b]).toFixed(2)+note+why)}};
part('two',()=>{
  for(const lag of [[.03,.12],[.3,1.2]]){
    why=' lag '+lag;const y=watch(post({lag})),p=y.join('girl','А'),q=y.join('dog','Б');y.run(1);gather(p);gather(q);y.run(1.5);
    assert(ask(p));y.run(4);assert(of(q).run()&&of(q).run().who==='girl');same(y,.4+1.9*lag[1]);
    // Lili wants to be in the picture.
    const o=of(q).offers(q.walk.lead())[0];assert(o&&o.label==='И я!');assert(q.walk.play('guest',o.scene));y.run(3);assert(of(p).run().cast&2);assert(gap(q.walk.dog,of(q).gran)<1.4,'not in the picture');
    let t=0;while(of(p).run()&&t<20){y.run(.5);t+=.5}y.run(6);tidy(p);tidy(q);same(y);assert(q.keep.has('grand',0)&&p.keep.has('grand',0));
    // Both press in the same moment: one film for both, and the other one has his turn.
    gather(p);gather(q);y.run(1);assert(ask(p)&&ask(q));y.run(5);assert(of(p).run()&&of(q).run());assert.equal(of(p).run().who,of(q).run().who);assert.equal(of(p).run().id,of(q).run().id);y.run(30);tidy(p);tidy(q);same(y);
    // He who is being hugged goes home: the door does not stay open for ever.
    gather(p);gather(q);y.run(1);assert(ask(p));y.run(4.5);y.leave(p);y.run(12);tidy(q);
    home(y,q);
    // Whoever comes later finds them where they are.
    gather(q);y.run(1);assert(ask(q));y.run(16);assert.equal(of(q).where(),'out');const r=y.join('cat','В');gather(r,false);y.run(6);same(y);assert.equal(of(r).where(),'out')
  }
  why=''
});
// A page is loaded anew: its first scene is new for the others as well.
part('reload',()=>{
  for(let n=0;n<4;n++){
    const y=watch(post({lag:[.05,.4]})),q=y.join('dog','Б');let p=y.join('girl','А');y.run(1);gather(p);gather(q);y.run(5);
    assert(ask(p));y.run(n<2?16:5);y.leave(p);y.run(n%2?.4:8);p=y.join('girl','А');y.run(2);gather(p);gather(q);y.run(1.5);if(of(p).run())y.run(16);gather(p);y.run(1);
    assert(ask(p),'no button after the reload');y.run(2.5);const a=of(p),b=of(q);assert(a.run()&&b.run()&&a.run().id===b.run().id&&b.run().who==='girl','the others do not see it '+n);
    for(let i=0;i<9;i++){y.run(1);if(a.run()&&b.run())assert(gap(a.gran,b.gran)<.5&&gap(a.gramps,b.gramps)<1,'two pictures '+n+' '+a.run().stage+' '+a.run().t.toFixed(1)+' '+gap(a.gran,b.gran).toFixed(2)+' '+gap(a.gramps,b.gramps).toFixed(2)+' u '+a.gramps.u.toFixed(1)+' '+b.gramps.u.toFixed(1))}y.run(8);same(y);tidy(p);tidy(q)
  }
});
// Whoever plays the girl first has not seen anything of Lili's and of the cats.
part('order',()=>{
  const y=watch(post({})),p=y.join('girl','А'),r=y.join('cat','В');y.run(1);gather(p);gather(r);y.run(5);assert(ask(p));y.run(3);
  assert.equal(of(r).offers(r.walk.lead())[0].label,'И я!');assert(ask(r));y.run(18);gather(r);y.run(1);
  const c=of(r).offers(r.walk.lead())[0];assert.equal(c.label,'Почеши!');assert(c.bias<-3&&c.hop===1);assert.equal(r.walk.wish().icon,'grand-gran');
  y.move(p,'dog');y.run(1);gather(p);y.run(1);const o=of(p).offers(p.walk.lead())[0],w=of(p).wish();assert(o.id==='grand-lick'&&o.bias<-3&&o.hop===1);assert(w&&w.icon==='grand-gran');assert(p.keep.has('grand',0)&&!p.keep.has('grand',1)&&!p.keep.has('grand',2));
  // Two cats' ways one after the other, both new.
  gather(r);assert(ask(r));y.run(18);gather(r);y.run(1);const d=of(r).offers(r.walk.lead())[0];assert(d.label==='Потереться'&&d.bias<-3&&d.hop===1);
});
// Lili is just licking, and somebody else presses. He may come to it; and when an act has no place for
// him he waits, every press is answered, and his own scene follows by itself, however long it takes.
part('wait',()=>{
  const slow=g=>({id:'slow',most:40,offers:h=>h==='dog'?[{label:'Долго',icon:'grand-gran',bias:-9}]:[],tick(dt,r){g.sit(g.gran);if(g.mine()&&r.t>17)g.end()},stop(){}});
  const games=list.map(([n,m])=>[n,n==='grand'?o=>grandPlay(Object.assign({},o,{acts:acts.concat([['slow',slow]])})):m]);
  for(const hero of ['cat','girl']){
    const y=watch(post({games})),q=y.join('dog','Б'),p=y.join(hero,'А');y.run(1);gather(p);gather(q);y.run(5);assert(ask(q));y.run(1);assert.equal(of(q).run().a.id,'slow');
    assert(ask(p),'no button');let t=0,presses=0;
    while(!(of(p).run()&&of(p).run().who===hero)&&t<30){const a=p.walk.action();assert(a&&/^grand/.test(a.id)&&a.icon,'no button while he waits');assert(a.hop);const n=said(p,'cheer').length;p.walk.use();y.run(.5);presses++;t+=.5;if(of(p).run()&&of(p).run().who!==hero)assert.equal(said(p,'cheer').length,n+1,'not answered')}
    assert(t>9&&t<25,'his turn comes after '+t);y.run(20);assert(p.keep.has('grand',heroes.indexOf(hero)));tidy(p);tidy(q);
    // And the stick lets him go at any time.
    gather(p);gather(q);y.run(1);assert(ask(q));y.run(1);assert(ask(p));y.run(1);y.run(.6,z=>z===p?{x:1,z:0}:null);assert(!of(p).busy());y.run(18);tidy(p)
  }
  // The girl and a cat may both come to Lili's washing day.
  const y=watch(post({})),all=['dog','girl','cat'].map(h=>y.join(h,h));y.run(1);all.forEach(p=>gather(p));y.run(5);assert(ask(all[0]));y.run(3);
  for(const p of [all[1],all[2]]){assert.equal(of(p).offers(p.walk.lead())[0].label,'И я!');assert(ask(p));y.run(.5);assert(p.walk.games.view(1.33)&&p.walk.action())}
  y.run(1);assert.equal(of(all[0]).run().cast&7,7);
  // Whoever leaves it is out of it for good, though the next message still names him.
  all[1].walk.stop();y.run(4);assert(!(of(all[0]).run()&&of(all[0]).run().cast&1)&&!(of(all[1]).run()&&of(all[1]).run().cast&1),'back in it by an old message');y.run(16);all.forEach(p=>tidy(p));
  // Both in the same moment: first the one, then by itself the other. What was cut off counts as nothing.
  const z=watch(post({lag:[.1,.3]})),c=z.join('cat','Б'),g=z.join('girl','А');z.run(1);gather(c);gather(g);z.run(5);assert(ask(c)&&ask(g));z.run(3);assert.equal(of(c).run().who,'girl');assert(of(c).run().cast&4,'he is not in it');
  let own=false;for(let i=0;i<30&&!own;i++){z.run(1);own=!!of(c).run()&&of(c).run().who==='cat'}assert(own,'his turn has never come');z.run(20);assert(c.keep.has('grand',2));tidy(c);tidy(g)
});
// ---- The lens: my hero is in it from the first moment, and no friend walks between it and the two.
part('lens',()=>{
  let n=0;const starts=[[-25.2,28.4],[-25,31],[-25.6,21.5],[-23.6,25],[-26.4,24.6],[-24.6,26.6]];
  for(const hero of ['dog','cat','girl'])for(const [x,z] of starts)for(const out of [false,true]){
    why=' '+hero+' from '+x+' '+z+(out?' out':'');const {y,p,w,g}=alone(hero);gather(p);y.run(5);if(out){assert(ask(p));y.run(20);p.log.length=0}
    put(w.lead(),x,z);const a=n++*1.1;for(const b of [w.girl,w.dog])if(b!==w.lead()){const q={x:x+Math.sin(a+(b===w.dog?2:0))*1.1,z:z+Math.cos(a+(b===w.dog?2:0))*1.1};if(nav.valid(q.x,q.z,.26))put(b,q.x,q.z)}
    y.run(.1);if(!g.offers(w.lead()).length){w.stop();y.run(.2)}if(gap(w.lead(),place)>4.3||!ask(p))continue;
    for(let i=0;i<150&&g.run();i++){
      y.run(.1);const v=w.games.view(1.33),r=g.run();if(!v||!r)break;
      const ux=Math.sin(v.yaw),uz=-Math.cos(v.yaw),ex=v.x-ux*v.far,ez=v.z-uz*v.far,see=b=>{const X=b.x-ex,Z=b.z-ez;return [X*ux+Z*uz,-X*uz+Z*ux]},[d,s]=see(w.lead());
      if(i>4)assert(d>.6&&Math.abs(s)/d<.74,'the hero is not in the picture at '+r.stage+' '+r.t.toFixed(1)+why+' '+s.toFixed(1)+'/'+d.toFixed(1));
      if(hero==='girl'||r.stage<2)continue;const me=w.lead(),old=g.gran.u===1&&r.v[0]===1?g.gran:g.gramps;
      for(const b of [w.girl,w.dog])if(b!==me){const [D,S]=see(b),one=see(me),two=see(old),near=Math.min(one[0],two[0]);if(D<.25||D>near-.1)continue;const k=D/near,lo=Math.min(one[1],two[1])*k-.12,hi=Math.max(one[1],two[1])*k+.12;assert(S<lo||S>hi,(b===w.girl?'the girl':'Lili')+' walks through the picture at '+r.t.toFixed(1)+why)}
    }
  }
  why='';assert(n>30)
});
part('four',()=>{
  for(const lag of [[.03,.12],[.2,1.5]]){
    why=' four, lag '+lag;const y=watch(post({lag,season:lag[1]>1?'winter':'summer'})),all=['girl','dog','cat','red'].map((h,i)=>y.join(h,'P'+i));y.run(1);for(const p of all)gather(p);y.run(1.5);
    const m=all.map(()=>({t:0,goal:null})),goals=[place,calm.gran,calm.gramps,{x:-25.4,z:24},{x:-25.6,z:30}];let hugs=0,on=null;
    y.run(110,p=>{const s=m[all.indexOf(p)];s.t+=1/30;const g=of(p);if(p===all[0]){const r=g.run();if(r&&r!==on)hugs++;on=r}
      if(s.t>.9){s.t=random()*.4;const r=random();s.goal=g.busy()?r>.93?goals[0]:null:goals[random()*goals.length|0];if(r<.5)press(p);else if(r<.6)g.tap();if(gap(p.walk.lead(),place)>8&&!p.walk.busy()&&!p.walk.car.out())gather(p)}return s.goal&&to(p.walk.lead(),s.goal)});
    assert(hugs>=4,'only '+hugs+' hugs');for(const p of all){p.walk.stop();p.quiet=false}y.run(12);
    for(const p of all)if(!p.walk.car.out()){tidy(p);gather(p)}y.run(7);same(y);
    // The one who led them leaves, then one after the other.
    y.leave(all[0]);y.run(3);y.leave(all[1]);y.run(3);home(y,all[2]);same(y)
  }
  why=''
});
// ---- 7. The neighbours have their way
part('path',()=>{
  for(const q of [calm.gran,calm.gramps,place]){assert(nav.valid(q.x,q.z,.2));if(q!==place)assert(-26.5-q.x>.6,'Пуфик cannot pass')}
  for(const k in seats)assert(nav.valid(seats[k].step.x,seats[k].step.z,.2),'no room beside the door');
  assert(!nav.valid(auto.x,auto.z,.1),'one can walk through the car');assert.equal(wheres[0],'car');assert.equal(acts[0][0],'hug');
  // Both sides of the car can be reached from the path, and the lane behind is not needed.
  for(const [a,b] of [[place,seats.front.step],[place,seats.driver.step],[seats.driver.step,calm.gramps]]){const l=nav.path(a,[b]);assert(l.length&&l.every(q=>q.x>-31.4),'round the back')}
});
if(!only)console.log('PASS yard-grand: calm life, hug for girl, dog and both cats, a plugged act, every interruption, thumbs, one, two and four players, a bad line');
