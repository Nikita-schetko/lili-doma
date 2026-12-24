// The house of the red blanket and the cat on the warm bonnet (grand-fort.js, grand-bonnet.js) without
// pictures: the blanket as numbers, every hero, every stage broken off in every way, thumbs of all kinds,
// one, two and four players, a bad line, somebody who comes later.
import assert from 'node:assert/strict';
import {post as every,nav,random,reseed,gap,to} from './yard-post.mjs';
import {list} from '../src/yard/games.js';
import {grandPlay,acts} from '../src/yard/grand.js';
import {auto,post as place,seats,heroes,spot,floor} from '../src/yard/grand-kit.js';
import {makeCloth,rig,above,over,heap,size} from '../src/yard/grand-cloth.js';
import {gags} from '../src/yard/grand-fort.js';

const only=process.argv[2]||'',part=(name,f)=>{if(!only||name.startsWith(only)){const t=Date.now();reseed();f();if(only||process.env.LOUD)console.log(name,((Date.now()-t)/1000).toFixed(1)+' s')}};
// Only my two acts, whatever else grandma and grandpa can do by now. `all` is everything there is.
const mine=acts.filter(a=>a[0]==='fort'||a[0]==='bonnet'),games=list.map(([n,m])=>[n,n==='grand'?o=>grandPlay(Object.assign({},o,{acts:mine})):m]),post=(o={})=>every(Object.assign({games},o));
const put=(a,x,z,h=-1.6)=>Object.assign(a,{x,z,heading:h,y:floor,floor,way:[],goal:null,pace:0,speed:0,vx:0,vz:0});
const of=p=>p.walk.games.find('grand'),film=(p,id='fort')=>of(p).find(id).film;
const said=(p,what)=>p.log.filter(q=>q[0]==='game'&&q[1].game==='grand'&&(!what||q[1].what===what)).map(q=>q[1].what);
const at={girl:[-25.2,28.4],dog:[-25.3,26.2],cat:[-25.7,28.9],red:[-25.4,27.4]};
function gather(p,near=true){
  const w=p.walk,k=near?0:14;p.put=true;
  if(p.hero==='girl'||p.hero==='dog'){put(w.girl,at.girl[0],at.girl[1]+k);put(w.dog,at.dog[0],at.dog[1]+k)}else put(w.lead(),at[p.hero][0],at[p.hero][1]+k)
}
let why='';
// What must be true after every step, on every screen.
function watch(y){
  const was=new Map(),bodies=new Map();
  y.each=()=>{
    for(const p of y.players){
      const g=of(p),r=g.run(),note=' '+why+' '+p.hero+' run '+(r?r.a.id+r.stage+' '+r.t.toFixed(2):'-')+' '+g.where();
      for(const b of [g.gran,g.gramps]){
        for(const k in b.p)if(typeof b.p[k]==='number')assert(Number.isFinite(b.p[k])&&Math.abs(b.p[k])<=4,b.id+'.'+k+' '+b.p[k]+note);
        for(const s of ['l','r'])if(b.p.reach[s])assert(b.p.reach[s].every(v=>Number.isFinite(v)&&Math.abs(v)<3.2),b.id+' reaches '+b.p.reach[s]+note);
        if(b.u===1)assert(nav.valid(b.x,b.z,.1),b.id+' stands in something at '+b.x.toFixed(2)+' '+b.z.toFixed(2)+note);
        const o=was.get(b);if(o){const d=Math.hypot(b.x-o[0],b.z-o[1])*30;assert(d<3||o[2]!==b.u||o[3]!==r,b.id+' leaps '+d.toFixed(1)+' m/s'+note)}was.set(b,[b.x,b.z,b.u,r]);
      }
      assert(g.car.wipers>=0&&g.car.wipers<=1,'wipers'+note);
      for(const id of ['fort','bonnet']){const f=film(p,id);for(const k in f)if(typeof f[k]==='number')assert(Number.isFinite(f[k])&&(Math.abs(f[k])<40),id+'.'+k+' '+f[k]+note)}
      const f=film(p);assert(f.up>=0&&f.up<=1&&f.roll>=0&&f.roll<=1&&f.held>=0&&f.held<=1,'the blanket'+note);
      for(const h of heroes){
        const a=p.crew.body(h);if(!a)continue;
        if(a.fun)for(const k in a.fun)if(typeof a.fun[k]==='number')assert(Number.isFinite(a.fun[k])&&Math.abs(a.fun[k])<60,h+' fun.'+k+note);
        // Nobody is under a car, nobody behind it, and nobody is thrown from one place to another.
        if(r&&r.cast&1<<heroes.indexOf(h)&&p.hero===h){
          const s=auto.z-a.z,q=a.x-auto.x;assert(a.x>-31.6,h+' in the lane'+note);if(a.y<.4&&!a.air)assert(!(Math.abs(s)<.72&&Math.abs(q)<2.0),h+' under the car at '+s.toFixed(2)+' '+q.toFixed(2)+note);
          const o=bodies.get(p);if(o&&o[2]===r&&!p.put)assert(Math.hypot(a.x-o[0],a.z-o[1])*30<9,h+' leaps '+(Math.hypot(a.x-o[0],a.z-o[1])*30).toFixed(1)+' from '+o[0].toFixed(1)+' '+o[1].toFixed(1)+' to '+a.x.toFixed(1)+' '+a.z.toFixed(1)+' '+a.y.toFixed(1)+note+' '+JSON.stringify(p.log.slice(-6).map(q=>q[0])));bodies.set(p,[a.x,a.z,r]);p.put=false
        }else if(p.hero===h)bodies.delete(p)
      }
    }
  };return y
}
const alone=(hero='girl',season='summer',o={})=>{const y=watch(post(Object.assign({season},o))),p=y.join(hero,'Я');y.run(.2);return {y,p,w:p.walk,g:of(p)}};
function tidy(p,note=''){
  const w=p.walk,g=of(p);note+=' '+why;assert(!g.run()&&!g.busy(),'it goes on '+(g.run()?g.run().who+' '+g.run().a.id+g.run().stage+' '+g.run().t.toFixed(1)+' quiet '+g.run().quiet:'busy')+note);assert.equal(g.car.wipers,0,'the wipers stand up'+note);
  for(const a of [w.girl,w.dog].concat(w.tom.out?[w.cat]:[])){
    if(a.perch||w.car.out()&&a!==w.cat||a===w.cat&&(w.tom.on||w.tom.den))continue;
    assert(!a.fun||w.busy()||w.games.busy()||w.antics.kept(a),'a pose is left'+note);assert(a.y<.12,'in the air '+a.y+note);assert(nav.valid(a.x,a.z,.08),'in a wall '+a.x.toFixed(2)+' '+a.z.toFixed(2)+note);
    assert(!a.tilt&&!a.bank,'he lies askew'+note)
  }
  // Called away before the house stood, the two build on by themselves: then the blanket may still be in their hands.
  const f=film(p);if(g.where()==='fort'&&!g.find('fort').ready())return;
  // The house is no ghost: nobody is left below it, and it lies on nobody who is not there.
  for(const h of heroes)assert(!(f.under[h]>.02),'the blanket still lies on '+h+' '+f.under[h].toFixed(2)+note);
  assert(!f.held&&!f.roll&&!f.drop,'the blanket is left in the air'+note);if(f.on)assert(f.up===1,'it does not hang'+note)
}
const offer=(p,id)=>of(p).offers(p.walk.lead()).filter(o=>o.id==='grand-'+id)[0];
const start=(p,id)=>{const o=offer(p,id);assert(o,'no '+id+' for '+p.hero+' '+why+': '+of(p).offers(p.walk.lead()).map(o=>o.id));assert(p.walk.play('guest',o.scene),'it does not begin '+why);return o};
// Plays on until it is over, and tells the stages.
function through(y,p,most=45,input){const seen=[];let t=0;while(of(p).run()&&t<most){const s=of(p).run().stage;if(seen[seen.length-1]!==s)seen.push(s);y.run(.1,input);t+=.1}assert(t<most,'it never ends '+why);return {seen,t}}
const hides=(y,p,most=12)=>{for(let t=0;t<most&&!offer(p,'tickle');t+=.2)y.run(.2);assert(offer(p,'tickle'),'he does not hide '+why)};

// ---- 1. The blanket itself
part('cloth',()=>{
  const roof=(x,z)=>1.45-.2*Math.abs(x)*Math.abs(x),run=(c,s,f,calm=false)=>{for(let i=0;i<s*30;i++){f&&f(i/30);c.update(1/30,calm)}assert(c.finite(),'broken');for(let i=0;i<size.n;i++)for(let j=0;j<size.m;j++)assert(c.p[(i*size.m+j)*3+1]>-.02,'under the ground')};
  const c=makeCloth({roof});c.lay((u,w,o)=>{o.x=(u-.5)*.6-2;o.y=1+.1*Math.sin(w*20);o.z=.4+.1*Math.cos(w*20);return o});run(c,.5);
  // Thrown over it, it hangs like the one that has always hung there, and then it costs nothing any more.
  run(c,1,()=>c.guide(above,.06));run(c,2.5,t=>rig(c,Math.min(1,t),1));let t=0;while(!c.asleep&&t<12){run(c,.5,()=>rig(c,1,1),true);t+=.5}
  assert(c.asleep,'it never comes to rest');const own=Float32Array.from(c.p);
  assert(c.stretch()<1.45,'pulled like rubber '+c.stretch().toFixed(2));
  assert.equal(c.update(1/30,true),false,'asleep it still moves');assert.deepEqual(Float32Array.from(c.p),own);
  const d=makeCloth({roof});d.lay(above);d.settle(3,q=>rig(q,1,1));assert(d.finite()&&d.stretch()<1.45);
  let far=0;for(let i=0;i<own.length;i+=3)far=Math.max(far,Math.hypot(own[i]-d.p[i],own[i+1]-d.p[i+1],own[i+2]-d.p[i+2]));assert(far<.75,'whoever comes later finds another house '+far.toFixed(2));
  // Over four heads and down on them, with wild steps.
  const low={x:0,y:0,z:0};c.chairs=0;
  run(c,1,()=>c.guide(over,.16));run(c,3,()=>{for(const x of [-2.4,-2.1,-1.7,-1.3])c.ball(x,.6,.4,.2);c.guide((u,v,o)=>{heap(u,v,o);o.y=c.get(Math.round(u*(size.n-1)),Math.round(v*(size.m-1)),low).y},.02)});
  let top=0;for(let i=1;i<own.length;i+=3)top=Math.max(top,c.p[i]);assert(top>.6&&top<1.4,'nobody is under it '+top.toFixed(2));for(const dt of [0,1/1000,1/7,.5,1/60])for(let i=0;i<20;i++)c.update(dt);run(c,1)
});

// ---- 2. «Домик!» and «Щекотать!», alone, for everybody
part('fort',()=>{
  for(const season of ['summer','winter'])for(const hero of ['girl','dog','cat']){
    why=hero+' '+season;const {y,p,w,g}=alone(hero,season),me=w.lead(),i=heroes.indexOf(hero);gather(p);y.run(6);w.stop();y.run(.1);gather(p);
    const o=start(p,'fort');assert.equal(o.label,'Домик!');assert(o.icon==='grand-fort'&&o.bias<-3&&o.hop===1);const doors=()=>g.car.doorL+g.car.doorR;
    y.run(.14);assert(doors()>0||me.fun,'nothing happens within .15 s');
    let t=.14,flew=false,deep=false,peeked=false;const stages=new Set(),lens=new Set(),jokes=new Set();
    while(g.run()&&t<40){
      y.run(.1);t+=.1;const r=g.run(),f=film(p);if(!r)break;stages.add(r.stage);if(f.fly>0)flew=true;if(r.stage===3){jokes.add(gags[(r.v[1]+r.v[0])%4]);if(r.t>1&&f.under[hero]>.5&&me.x<auto.x+.6)deep=true;if(f.peep[hero]>.9)peeked=true}
      const v=w.games.view(1.33);if(v){lens.add(v.id);assert(['x','z','yaw','far','y','high'].every(k=>Number.isFinite(v[k])));assert(v.far<5&&Math.abs(Math.atan2(Math.sin(v.yaw+Math.PI/2),Math.cos(v.yaw+Math.PI/2)))<.5,'not seen from the path')}
      const b=w.action();assert(b&&/^grand/.test(b.id)&&b.label&&b.icon,'the button is empty at '+r.stage+' '+r.t.toFixed(1))
    }
    assert(t>15&&t<28,'it takes '+t.toFixed(1)+' s');assert.deepEqual([...stages],[1,2,3,4]);assert(flew,'nobody throws the blanket');assert(deep&&peeked,'nobody hides');assert.deepEqual([...jokes],gags.slice(0,3));assert(lens.has('grand-fort')&&lens.size===1);
    for(const q of ['clack','flap','whoosh','giggles','boo','plump','ho'])assert(said(p,q).length,'not heard: '+q);assert(!w.wish()||w.wish().icon!=='grand-fort','once is enough for the bubble');
    // Now it stands. She has her arm round him, then he has an idea.
    y.run(1);tidy(p);assert.equal(g.where(),'fort');assert(film(p).on&&film(p).up===1);assert(gap(g.gran,g.gramps)<1.2);
    gather(p);hides(y,p);assert(w.wish()&&w.wish().icon==='grand-socks'&&w.wish().say,'no bubble for the socks '+JSON.stringify(w.wish())+' '+gap(me,g.gramps).toFixed(1)+' '+why);y.run(6);assert(g.gramps.p.soles===1&&g.gramps.p.shoes===0,'no socks');assert(offer(p,'tickle').hop===2);
    start(p,'tickle');y.run(.14);assert(me.fun||me.pace>.05,'nothing happens within .15 s');let low=9,out=0;stages.clear();t=0;const touches=new Set();
    while(g.run()&&t<40){y.run(.1);t+=.1;const r=g.run(),f=film(p);if(!r)break;const s=r.stage;stages.add(s);if(s===6)low=Math.min(low,gap(me,g.gramps));if(s===7&&r.t>5)out=heroes.filter(h=>r.cast&1<<heroes.indexOf(h)).every(h=>f.out[h]===1)&&f.out.gramps===1?1:out;if(s===7&&r.t>1.4)assert(f.drop>0&&f.flat===1)}
    assert(t>8&&t<26,'the socks take '+t.toFixed(1)+' s');assert.deepEqual([...stages],[1,6,7,8]);assert(low<1.5,'too far to tickle '+low.toFixed(2));assert(out,'a head is missing');for(const q of ['whoosh','flump','out','love'])assert(said(p,q).length,'not heard: '+q);
    y.run(1);tidy(p);assert(film(p).on&&film(p).up===1&&!film(p).flat,'nobody puts it up again');
    // Once more: he looks for them in other places, and nobody has to build it again.
    gather(p);const again=start(p,'fort');assert.equal(again.label,'Прятки!');assert(!(again.bias<0));jokes.clear();stages.clear();t=0;while(g.run()&&t<40){y.run(.1);t+=.1;const r=g.run();if(!r)break;stages.add(r.stage);if(r.stage===3)jokes.add(gags[(r.v[1]+r.v[0])%4])}
    assert.deepEqual([...stages],[1,3,4]);assert.equal([...jokes][0],'gran');assert(jokes.has('chair'),'always the same jokes');assert(t<24);y.run(1);tidy(p);
    // Everybody goes away: they sit in their car again, and the house stays for this walk.
    gather(p,false);y.run(40);assert.equal(g.where(),'car');for(const b of [g.gran,g.gramps])assert(b.u===0&&gap(b,seats[b.seat].at)<.01,b.id+' is not back');assert(film(p).on&&film(p).up===1&&film(p).under.gramps===0,'the house is gone')
  }
  why=''
});
// Two pictures while he looks for them.
part('press',()=>{
  const {y,p,w,g}=alone('girl');gather(p);start(p,'fort');while(g.run().stage<3)y.run(.1);y.run(.7);
  assert.deepEqual(g.choice().map(q=>q[0]),['Хи-хи!','Бу!']);const f=film(p);y.run(.3);assert(f.peep.girl>.9);
  w.use();y.run(.1);assert(f.shake>.5,'the blanket does not giggle at once');y.run(.65);assert(g.gramps.p.eyes>1.5,'he has not heard it');assert(f.peep.girl<.1,'she still looks out');y.run(1.6);assert(f.peep.girl>.8);
  assert(g.pick(1));y.run(.15);assert.equal(g.run().stage,4);assert(said(p,'boo').length,'no «Бу!» at once');assert.equal(g.choice(),null);through(y,p);y.run(1);tidy(p);
  // A finger on the blanket is a giggle, and on the socks a tickle.
  gather(p);y.run(1);assert(g.things().length>=3);hides(y,p);start(p,'tickle');while(g.run().stage<6)y.run(.1);y.run(.5);const n=said(p).length;g.things().forEach(q=>q.tap());y.run(.1);assert(said(p).length>n);through(y,p);y.run(1);tidy(p)
});

// ---- What a grown-up sees at once: nobody walks through anybody, the house is solid, and another scene does not
// pull the blanket along.
const sf=a=>[auto.z-a.z,a.x-auto.x],tell=a=>sf(a).map(v=>v.toFixed(2)).join(' ');
const stand=(y,p,most=40)=>{start(p,'fort');for(let t=0;t<most&&of(p).run()&&of(p).run().stage<3;t+=.1)y.run(.1);y.run(1);of(p).pick(1);through(y,p);y.run(.6)};
part('solid',()=>{
  // With three chairs under his arm he goes round everybody, and out of the chair nobody lands on him.
  for(const hero of ['girl','dog','cat'])for(const boo of [false,true]){
    why='room for '+hero;const {y,p,w,g}=alone(hero);gather(p);y.run(6);w.stop();y.run(.1);gather(p);start(p,'fort');let t=0,carried=0;
    while(g.run()&&t<40){
      y.run(1/30);t+=1/30;const r=g.run();if(!r)break;if(r.stage===1&&film(p).carry===3)carried++;if(boo&&r.stage===3&&r.t>1.2)g.pick(1);
      for(const h of heroes)if(r.cast&1<<heroes.indexOf(h))for(const b of [g.gran,g.gramps])if(b.u===1&&(r.stage===1||r.stage===4)){const d=gap(p.crew.body(h),b);assert(d>.42,b.id+' walks through '+h+' '+d.toFixed(2)+' in '+r.stage+' '+r.t.toFixed(2)+' '+tell(b))}
    }
    assert(carried>20,'he carries no chairs');
  }
  // Four in it, and out they come: everybody has a place of his own.
  why='four places';const q=watch(post({lag:[.02,.06]})),four=heroes.map(h=>q.join(h,h));q.run(1);for(const p of four)gather(p);q.run(1);for(const p of four)p.walk.stop();q.run(.2);for(const p of four)gather(p);
  start(four[0],'fort');q.run(.5);for(const p of four.slice(1)){const o=of(p).offers(p.walk.lead())[0];assert(o&&o.label==='И я!'&&p.walk.play('guest',o.scene))}
  while(of(four[0]).run().stage<3)q.run(.1);q.run(1.2);for(const h of heroes)assert(film(four[0]).under[h]>.9,h+' is not in the house');assert(of(four[0]).pick(1));q.run(1.6);
  for(const a of heroes)for(const b of heroes)if(a<b)assert(gap(four[0].crew.body(a),four[0].crew.body(b))>.4,a+' stands in '+b);through(q,four[0]);
  // A friend from any side of the car: round it on his own feet, never through it.
  for(const [s,f] of [[1.5,-.8],[1.5,-1.6],[1.45,.6],[1.6,2.4],[-3.6,-.6]]){
    why='in from '+s+' '+f;const y=watch(post({lag:[.02,.06]})),p=y.join('girl','А'),d=y.join('dog','Б');y.run(1);gather(p);y.run(1);p.walk.stop();d.walk.stop();y.run(.2);gather(p);start(p,'fort');while(of(p).run().stage<3)y.run(.1);y.run(.5);
    d.walk.stop();const c=spot(s,f);put(d.walk.dog,c.x,c.z);d.put=true;y.run(.1);assert(start(d,'fort').label==='И я!');let deep=0;
    for(let i=0;i<150;i++){y.run(1/30);const [S,F]=sf(d.walk.dog),fm=film(p);assert(!(Math.abs(S)<.9&&Math.abs(F)<1.95),'through the car at '+tell(d.walk.dog));if(fm.under.dog>.9)deep++;else if(gap(d.walk.dog,spot(-1.8,.2))>1.3)assert(fm.under.dog<.02&&fm.peep.dog<.02,'he pulls the hem over to himself from '+tell(d.walk.dog))}
    assert(deep>10,'he never gets in');of(p).pick(1);y.run(.3);through(y,p);y.run(1.4);tidy(p);tidy(d)
  }
  // Nobody pushes through the chairs, the blanket or him with the stick.
  for(const hero of ['girl','dog','cat']){
    why=hero+' at the wall';const {y,p,w,g}=alone(hero);gather(p);stand(y,p);const me=w.lead();
    for(const [a,b] of [[[-1.8,1.6],[-1.8,-1.6]],[[-3.4,1.9],[-2.7,-1]],[[-3.7,-1.4],[-1.3,-1.2]],[[-1.3,1.6],[-1.3,-1]]]){
      const A=spot(...a),B=spot(...b);w.stop();y.run(.1);put(me,A.x,A.z);p.put=true;
      y.run(2.6,()=>to(me,B));const [S,F]=sf(me);assert(!(S>-2.45&&S<-1.05&&F<-.22&&F>-2.1),'he stands in the blanket at '+tell(me));for(const [s,f] of [[-2.73,-.67],[-2.73,-1.29],[-3,1.32]])assert(Math.hypot(S-s,F-f)>.24,'he stands in a chair at '+tell(me));assert(!(film(p).under[hero]>.02),'the blanket lies on him at '+tell(me)+' '+film(p).under[hero].toFixed(2)+' '+why+' '+a)
    }
  }
  // He sits in there and something else begins: he comes out, and the blanket stays with the house.
  for(const [hero,id] of [['girl','hug'],['dog','lick'],['cat','chin'],['cat','bonnet']]){
    why=id+' out of the house';const y=every({}),p=y.join(hero,'Я'),w=p.walk,g=of(p);y.run(.2);gather(p);stand(y,p);gather(p);hides(y,p);y.run(6);assert(film(p).shin>.9&&film(p).under.gramps>.9);
    gather(p);w.stop();y.run(.1);gather(p);start(p,id);let t=0,out=0;
    while(g.run()&&t<45){y.run(1/30);t+=1/30;const f=film(p),b=g.gramps;assert(f.on&&f.up===1,'the house comes down');assert(!f.shin&&!f.hem||t<.1,'the hem hangs on his shins '+t.toFixed(2));if(b.u<1||gap(b,spot(-1.86,-.13))>1){out++;assert(!f.under.gramps,'the blanket goes with him '+tell(b))}}
    assert(out>60&&t<45,'he does not come out');y.run(1.2);tidy(p);assert(film(p).on&&film(p).up===1)
  }
  // Called away in the first seconds: the two finish the house by themselves.
  for(const [stage,late] of [[1,.4],[1,3],[1,5.5],[2,.4],[2,2]]){
    why='called away in '+stage+' '+late;const {y,p,w,g}=alone(stage===1?'girl':'dog');gather(p);start(p,'fort');while(g.run().stage<stage)y.run(.1);y.run(late);w.stop();const own=g.find('fort');let t=0;while((g.run()||!own.ready()||t<1)&&t<20){y.run(.1);t+=.1}
    assert(t<15,'they build for '+t.toFixed(1));y.run(.5);if(stage===2||late>1)assert(film(p).on&&film(p).up===1&&film(p).chairs[1]===1&&g.where()==='fort','no house');tidy(p);gather(p);y.run(.2);assert(offer(p,'fort')||offer(p,'tickle'))
  }
  why=''
});

// ---- 3. The bonnet belongs to the cats
part('bonnet',()=>{
  for(const season of ['summer','winter'])for(const hero of ['cat','red']){
    why='bonnet '+hero+' '+season;const y=watch(post({season}));if(hero==='red'){y.join('girl','А');gather(y.players[0],false)}const p=y.join(hero,'Б'),w=p.walk,g=of(p);y.run(.5);gather(p);y.run(6);w.stop();y.run(.1);gather(p);
    const me=w.lead(),o=start(p,'bonnet');assert.equal(o.label,'На капот!');y.run(.14);assert(said(p,'mew').length||me.pace>.05,'nothing happens within .15 s');
    let t=.14,swings=0,up=0,was=0,high=0,near=0,lie=0;const stages=new Set();
    while(g.run()&&t<45){
      y.run(1/30);t+=1/30;const r=g.run();if(!r)break;stages.add(r.stage);const c=g.car.wipers;if(c>.5&&was<=.5)swings++;was=c;
      if(r.stage>1){up++;assert(me.y>.75&&me.y<1.4,'he does not stand on the bonnet '+me.y.toFixed(2)+' '+r.stage+' '+r.t.toFixed(1));assert(Math.abs(auto.z-me.z)<.75&&me.x-auto.x>1.0&&me.x-auto.x<1.8,'beside the bonnet');high=Math.max(high,me.y);assert(g.gran.u===0&&g.gramps.u===0,'they do not sit in the car')}
      if(r.stage===3&&r.t>5.4){if(me.fun&&me.fun.hands>.5&&g.gramps.p.reach.r&&g.gramps.p.point)near++}if(r.stage===4&&me.flop>.9&&g.gramps.p.nap>.9&&g.gran.p.shh>.9)lie++;
      const v=w.games.view(.46);if(v)assert(Number.isFinite(v.x+v.z+v.yaw+v.far+v.y+v.high));const b=w.action();assert(b&&/^grand/.test(b.id)&&b.label&&b.icon)
    }
    assert.deepEqual([...stages],[1,2,3,4]);assert(t>18&&t<32,'it takes '+t.toFixed(1)+' s');assert(swings>=5&&up>300);assert(near>5,'the paw does not meet the finger');assert(lie>30,'they do not sleep in the same pose');
    if(season==='winter')assert(film(p,'bonnet').spot===1,'the frost has not melted');
    y.run(1.2);tidy(p);assert(!me.flop&&!me.creep&&!me.low,'he still lies');assert.equal(g.where(),'car');for(const q of ['wipe','pat','caught','yawn','snore','purr'])assert(said(p,q).length,'not heard: '+q);
    // Water the second time, the horn the third time.
    for(const [n,q] of [[1,'splash'],[2,'squeak']]){p.log.length=0;gather(p);y.run(.2);const o=start(p,'bonnet');assert(o.scene);y.run(.2);assert.equal(g.run().v[0],n);through(y,p);y.run(1.2);tidy(p);assert(said(p,q).length,'the same joke again')}
    assert(!offer(y.players[0],'bonnet')||hero==='cat','the girl on the bonnet')
  }
  // From the house of the blanket they have to get into the car first; he waits up there, not for ever.
  why='bonnet from the house';const {y,p,g,w}=alone('cat');gather(p);start(p,'fort');through(y,p);y.run(1);gather(p);start(p,'bonnet');const {seen,t}=through(y,p,60);assert.deepEqual(seen,[1,2,3,4]);assert(t<48);y.run(1.2);tidy(p);assert(film(p).on&&g.where()==='car');
  // Every press is answered.
  gather(p);start(p,'bonnet');while(g.run()&&g.run().stage<2)y.run(.1);for(let i=0;i<60&&g.run();i++){const n=said(p).length;w.use();y.run(.3);assert(said(p).length>n||g.run()&&g.car.wipers>0,'a press without an answer '+(g.run()&&g.run().stage+' '+g.run().t.toFixed(1)))}through(y,p);y.run(1.2);tidy(p);why=''
});

// ---- 4. Broken off in every stage, in every way
const ways={
  stick:(y,p)=>y.run(1,q=>q===p?{x:1,z:0}:null),
  stop:(y,p)=>p.walk.stop(),
  portrait:(y,p)=>y.move(p,p.hero==='girl'?'dog':'girl'),
  cat:(y,p)=>y.move(p,p.hero==='cat'?'red':'cat'),
  home:(y,p)=>{p.walk.stop();p.walk.over=true;y.run(.5);p.walk.over=false}
};
part('break',()=>{
  let n=0;
  for(const id of ['fort','tickle','bonnet'])for(const way in ways)for(const stage of id==='fort'?[1,2,3,4]:id==='tickle'?[1,6,7,8]:[1,2,3,4])for(const late of [n%2?.1:1.7]){
    const hero=id==='bonnet'?'cat':['girl','dog','cat'][n%3];why=id+' '+hero+' '+way+' in '+stage+' after '+late;const {y,p,w,g}=alone(hero,n++%2?'winter':'summer');gather(p);y.run(.3);w.stop();y.run(.1);
    if(id==='tickle'){start(p,'fort');y.run(.5);while(g.run()&&g.run().stage<3)y.run(.1);y.run(1);g.pick(1);through(y,p);gather(p);hides(y,p)}
    start(p,id);let t=0;while(g.run()&&g.run().stage<stage&&t<40){y.run(.1);t+=.1}y.run(late);if(!g.run())continue;
    ways[way](y,p);y.run(1.4);tidy(p);y.run(2.5);
    // Whatever was begun is finished by the blanket itself, and it can be played again at once.
    if(n%4===0){gather(p);w.stop();y.run(.5);const o=offer(p,'tickle')||offer(p,'fort');assert(o&&p.walk.play('guest',o.scene),'not again');through(y,p,60);y.run(1.2);tidy(p)}
    if(n%6===0){gather(p,false);y.run(42);assert.equal(g.where(),'car',why);assert(g.gran.u===0&&g.gramps.u===0&&!g.car.doorL&&!g.car.doorR,'not back in the car '+why)}
  }
  assert(n>=55);why=''
});

// ---- 5. Thumbs
const grand=p=>{const a=p.walk.action();return a&&/^grand/.test(a.id)?p.walk.use():false};
part('thumbs',()=>{
  for(const hero of ['girl','dog','cat'])for(const often of [.12,.7,3]){
    why=hero+' every '+often;const {y,p,w,g}=alone(hero,often===.7?'winter':'summer');gather(p);let t=0,runs=0,last=null;const ids=new Set();
    y.run(110,()=>{t+=1/30;if(t>often){t=0;if(!grand(p)&&g.busy())g.tap();if(!g.busy()&&gap(w.lead(),place)>3)gather(p)}// One may begin in the very step in which the other has ended.
      const r=g.run();if(r&&r!==last){runs++;last=r;ids.add(r.a.id+(r.v[0]===5?'!':''))}return null});
    assert(runs>=3&&ids.has('fort')&&ids.has('fort!'),'only '+[...ids]);if(hero==='cat')assert(ids.has('bonnet'),'never on the bonnet '+why+' '+runs+' '+[...ids]);w.stop();y.run(1.4);tidy(p)
  }
  // One who does nothing at all once it has begun, one who only steers, one who does everything at random.
  for(const hero of ['girl','dog','cat']){
    const goals=[place,auto,spot(-1.8,.6),spot(-1.8,-1.2),spot(-2.9,1),{x:-26.6,z:23.4},{x:-26.4,z:29.6}];
    why=hero+' does nothing';const c=alone(hero);gather(c.p);start(c.p,'fort');c.y.run(70);tidy(c.p);assert.equal(c.g.where(),'fort');assert(offer(c.p,'tickle')||offer(c.p,'fort'));
    why=hero+' steers';const a=alone(hero);gather(a.p);let t=0,goal=place;a.y.run(45,()=>{t+=1/30;if(t>1.3){t=0;goal=goals[random()*goals.length|0]}return to(a.w.lead(),goal)});tidy(a.p);
    why=hero+' at random';const b=alone(hero,'winter');gather(b.p);t=0;goal=null;
    b.y.run(150,()=>{t+=1/30;if(t>.5){t=0;const r=random();goal=r<.6?null:goals[random()*goals.length|0];if(r>.25&&r<.75)b.w.use();if(r>.9)b.g.tap();if(r<.06&&b.g.choice())b.g.pick(random()*2|0);if(r>.985)b.w.stop();if(gap(b.w.lead(),place)>9&&!b.w.busy()&&!b.w.car.out())gather(b.p)}return goal&&to(b.w.lead(),goal)});
    b.w.stop();b.y.run(1.4);if(!b.w.car.out())tidy(b.p)
  }
  why=''
});

// ---- 6. Two and four players, a bad line
const hid=p=>of(p).find('fort').offers('girl')[0].id==='tickle';
// He may be just on his way into it: then the word is still on the wire, or he is a second behind over there.
const apart=(y,d)=>y.players.some(p=>['gran','gramps'].some(b=>gap(of(p)[b],of(y.players[0])[b])>=d));
const same=(y,d=.4)=>{for(let i=0;i<5&&(y.players.some(p=>hid(p)!==hid(y.players[0]))||apart(y,d));i++)y.run(1);const l=y.players.map(of),a=l[0];y.players.forEach((p,i)=>{const g=l[i];assert.equal(g.where(),a.where(),'they are somewhere else on another screen '+why);assert.equal(!!g.run(),!!a.run(),'a film on one screen only '+why);assert.equal(film(p).on,film(y.players[0]).on,'a house on one screen only '+why);assert.equal(hid(p),hid(y.players[0]),'he hides on one screen only '+why);for(const b of ['gran','gramps'])assert(gap(g[b],a[b])<d,b+' '+gap(g[b],a[b]).toFixed(2)+' '+why)})};
part('two',()=>{
  for(const lag of [[.03,.12],[.3,1.2]]){
    why='lag '+lag;const y=watch(post({lag})),p=y.join('girl','А'),q=y.join('dog','Б');y.run(1);gather(p);gather(q);y.run(1.5);p.walk.stop();q.walk.stop();y.run(.2);
    start(p,'fort');y.run(2+lag[1]);const o=of(q).offers(q.walk.lead())[0];assert(o&&o.label==='И я!'&&o.icon==='grand-fort');assert(q.walk.play('guest',o.scene));while(of(p).run().stage<3)y.run(.1);y.run(1+2*lag[1]);
    assert(of(p).run().cast&2&&of(q).run().cast&1);assert(film(p).under.dog>.5&&film(q).under.girl>.5&&film(q).under.dog>.5,'somebody is not in the house');assert(gap(p.crew.body('dog'),q.walk.dog)<.5);
    // Lili says «Бу!», and all jump out on both screens.
    assert(of(q).pick(1));y.run(.6+2*lag[1]);assert.equal(of(p).run().stage,4);assert.equal(of(q).run().stage,4);through(y,p);y.run(2+2*lag[1]);tidy(p);tidy(q);same(y,.4+1.9*lag[1]);
    // Somebody comes later: the house stands there for him too.
    const r=y.join('cat','В');gather(r,false);y.run(3+2*lag[1]);assert(film(r).on&&film(r).up===1&&film(r).chairs[2]===1,'the newcomer finds no house');assert.equal(of(r).where(),'fort');gather(p);gather(q);gather(r);hides(y,p);y.run(6+4*lag[1]);same(y);
    // Two press in the same moment.
    start(p,'tickle');start(r,'tickle');y.run(1+3*lag[1]);assert(of(p).run()&&of(q).run()&&of(r).run());assert.equal(of(p).run().id,of(r).run().id);assert.equal(of(p).run().who,of(r).run().who);
    let t=0;while(y.players.some(z=>of(z).run())&&t<70){y.run(.5);t+=.5}assert(t<70);y.run(2+2*lag[1]);for(const z of y.players)tidy(z);same(y);
    // And one of them on the bonnet, everybody sees him up there.
    gather(r);r.walk.stop();y.run(.3);if(of(r).run())through(y,r,60);start(r,'bonnet');t=0;while(of(r).run()&&of(r).run().stage<3&&t<40){y.run(.2);t+=.2}y.run(1+2*lag[1]);assert(p.crew.body('cat').y>.7&&q.crew.body('cat').y>.7,'he is on the ground for the others');
    // Another newcomer in the middle of it.
    const s=y.join('red','Г');y.run(1+2*lag[1]);assert(of(s).run()&&of(s).run().a.id==='bonnet');through(y,r,40);y.run(2+2*lag[1]);for(const z of y.players)tidy(z);same(y,.6)
  }
  why=''
});
// He who leads it leaves in every stage: the others are not left before half a house.
part('leave',()=>{
  for(const id of ['fort','tickle','bonnet'])for(const stage of id==='tickle'?[1,6,7,8]:[1,2,3,4]){
    why=id+' leaves in '+stage;const y=watch(post({lag:[.05,.3]})),q=y.join('dog','Б'),p=y.join(id==='bonnet'?'cat':'girl','А');y.run(1);gather(p);gather(q);y.run(1.5);p.walk.stop();q.walk.stop();y.run(.4);
    if(id==='tickle'){start(p,'fort');while(of(p).run().stage<3)y.run(.1);y.run(1);of(p).pick(1);through(y,p);y.run(1);gather(p);gather(q);hides(y,p);y.run(1)}
    start(p,id);let t=0;while(of(p).run()&&of(p).run().stage<stage&&t<40){y.run(.1);t+=.1}y.run(.8);y.leave(p);
    // Somebody else leads it on to its end, on his own.
    y.run(1);through(y,q,50);y.run(9);tidy(q);
    assert.equal(of(q).gran.p.shh||0,of(q).where()==='fort'?of(q).gran.p.shh||0:0);if(id!=='bonnet'&&(stage>1||id==='tickle'))assert(film(q).on&&film(q).up===1,'the house is lost');
    gather(q);y.run(1);const o=of(q).offers(q.walk.lead())[0];assert(o,'nothing to press '+why);assert(q.walk.play('guest',o.scene));y.run(2);through(y,q,60);y.run(1.4);tidy(q)
  }
  why=''
});
part('four',()=>{
  for(const lag of [[.03,.12],[.2,1.5]]){
    why='four, lag '+lag;const y=watch(post({lag,season:lag[1]>1?'winter':'summer',games:list})),all=['girl','dog','cat','red'].map((h,i)=>y.join(h,'P'+i));y.run(1);for(const p of all)gather(p);y.run(1.5);
    const m=all.map(()=>({t:0,goal:null})),goals=[place,spot(-1.8,.8),spot(-2.4,-1),{x:-25.4,z:24},{x:-25.6,z:29.4}],ids=new Set();
    y.run(240,p=>{const s=m[all.indexOf(p)];s.t+=1/30;const g=of(p),r=g.run();if(r)ids.add(r.a.id+r.stage);
      if(s.t>.9){s.t=random()*.4;const r=random();s.goal=g.busy()?r>.95?goals[0]:null:goals[random()*goals.length|0];const o=r<.12&&!g.busy()&&offer(p,'bonnet');if(o)p.walk.play('guest',o.scene);else if(r<.5)grand(p);else if(r<.6)g.tap();else if(r<.64&&g.choice())g.pick(1);if(gap(p.walk.lead(),place)>8&&!p.walk.busy()&&!p.walk.car.out())gather(p)}return s.goal&&to(p.walk.lead(),s.goal)});
    for(const s of ['fort3','fort4','bonnet2'])assert(ids.has(s),'never '+s+': '+[...ids]);for(const p of all){p.walk.stop();p.quiet=false}y.run(14);
    for(const p of all)if(!p.walk.car.out()){tidy(p);gather(p)}y.run(8);same(y,.6);
    y.leave(all[0]);y.run(3);y.leave(all[1]);y.run(3);tidy(all[2]);for(const p of [all[2],all[3]])gather(p,false);y.run(44);assert.equal(of(all[2]).where(),'car',why);same(y)
  }
  why=''
});
if(!only)console.log('PASS yard-grand-fort: the blanket as numbers, the house for girl, dog and cat, the socks, both cats on the bonnet, every stage broken off in five ways, thumbs, two and four players, newcomers, a bad line');
