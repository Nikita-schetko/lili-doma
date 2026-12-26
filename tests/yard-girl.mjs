// The girl's hands and voice, see girl-play.js and girl-friends.js: she calls and Lili comes
// from everywhere, every trick with its small mistakes, «Жди», all eleven neighbours, the same
// for other players over a good line and a bad one, everything broken off at any moment, and
// thumbs that know no pause.
import assert from 'node:assert/strict';
import {post,nav,gap,random,to,onto,free} from './yard-post.mjs';
import * as L from '../src/yard/layout.js';
import {plain,kinds} from '../src/yard/antics.js';
import {girlFilms,girlLong,girlSaid,lasts} from '../src/yard/films-girl.js';
const {hypot,sin,cos,max,min,abs,atan2,PI}=Math;
const put=(a,x,z,heading=0)=>Object.assign(a,{x,z,heading,y:L.floorY,floor:L.floorY,air:false,v:0,pace:0,speed:0,way:[],goal:null,stuck:0});
const near=(p,r=1.2)=>{for(let i=0;i<24;i++){const a=i*2.4,q={x:p.x+sin(a)*r,z:p.z+cos(a)*r};if(nav.valid(q.x,q.z,.3)&&(!nav.valid(p.x,p.z,.1)||nav.clear(p,q)))return q}return null};
const facing=(a,b)=>cos(atan2(b.x-a.x,b.z-a.z)-a.heading);
const alone=(season='summer',hero='girl')=>{const y=post({season}),p=y.join(hero,'Я');y.run(.2);const w=p.walk;return {y,p,w,g:w.games.find('girl'),pets:w.games.find('pets')}};
const said=p=>p.log.filter(q=>q[0]==='game').map(q=>q[1].what);
// All of Lili's errands of her own would only disturb.
const calm=w=>{for(const t of w.tasks)if(/sniff|toilet|tree/.test(t.id))t.done=true};

function sane(p,why){
  const w=p.walk;
  for(const h of ['girl','dog'])if(p.crew.mine(h)){
    const a=w[h];if(w.car.out()||a.perch||w.see&&w.see.has(a))continue;
    assert(a.y>=0&&(h==='dog'||a.y<.1||onto(w,a)&&a.y<3),h+' floats '+a.y.toFixed(2)+' '+why);if(a.y<.1)assert(free(w,a,.12),h+' is inside something '+why+' '+[a.x,a.z])
  }
  for(const a of [w.girl,w.dog])for(const f of [a.fun,a.quiet])if(f)for(const n in f)assert(Number.isFinite(+f[n]),'fun.'+n+' '+why);
  for(const a of w.guests.everyone){
    assert([a.x,a.z,a.heading,a.speed,a.over||0].every(Number.isFinite),a.id+' is NaN '+why);
    if(a.kind==='dog')for(const k of ['sit','lie','sleep','nose','wag','fond','lick','over'])assert(!(a[k]<-1e-6||a[k]>1.0001),a.id+'.'+k+'='+a[k]+' '+why)
  }
}
// Nothing of mine is left over.
function clean(p,why){
  const w=p.walk;
  assert(!w.busy(),'still busy '+why);assert(!w.games.find('pets').host(),'somebody is still held '+why);
  assert(!/^girl/.test(w.aide.name),'Lili still waits '+why);assert(!w.games.find('girl').view(),'the lens stays '+why);
  for(const a of w.guests.dogs){assert(!(a.over>.001),a.id+' lies on his back '+why);assert(!(a.fond>.001)&&!(a.lick>.001),a.id+' melts for ever '+why);assert(a.hold<50,a.id+' is held for ever '+why);if(a.master)assert(!a.master.nod,'nods for ever '+why)}
  for(const c of w.guests.cats)assert(!(c.leap>.01)&&(c.place!=='ground'||c.act),c.id+' forgets to go home '+why);
  assert(!w.guests.bubble(),'a bubble stays '+why);
  // A Lili who is played herself, here or on the other screen, may stand on a bench as long as she likes.
  assert(w.girl.y<.1&&(w.who==='dog'||w.away(w.dog)||w.dog.y<.1),'up in the air '+why);
  for(const a of [w.girl,w.dog])for(const f of [a.fun,a.quiet])assert(!f||!(f.k>.05),'a pose stays '+why+' '+JSON.stringify(f))
}

// ---- «Ко мне!» from everywhere
{
  let far=0;
  for(const [from,lili,limit] of [[[-13,-24],[-10,-26],4],[[-13,-24],[-21,-31],6],[[-13,-26],[-3,-14],8],[[-20,45],[-13,62],10],[[-13,-24],[-13,-23.2],2.5]])for(const season of ['summer','winter']){
    const {y,p,w,g}=alone(season);calm(w);put(w.girl,...from);put(w.dog,...lili);w.clip=false;const n=p.log.length;
    assert(w.games.voice('girl'),'nobody hears her');assert(said(p).includes('call')&&p.log.length>n,'a silent button');
    let t=0;for(;t<14&&g.scene()!=='front';t+=.1){y.run(.1);sane(p,'called')}
    assert(t<limit,'she takes '+t.toFixed(1)+' s from '+gap({x:lili[0],z:lili[1]},w.girl).toFixed(0)+' m');far=max(far,t);y.run(.9);
    const d=gap(w.dog,w.girl);assert(d>.5&&d<1.15,'she sits '+d.toFixed(2)+' m away');assert(facing(w.dog,w.girl)>.95&&facing(w.girl,w.dog)>.95,'they do not look at each other');assert(w.dog.quiet&&w.dog.quiet.sit>.8,'she does not sit');
    assert(!w.busy(),'the stick is taken away');
    // She is free the moment the girl walks on.
    const go=[0,1.5,3,4.5].map(a=>({x:sin(a),z:cos(a)})).find(q=>nav.clear(w.girl,{x:w.girl.x+q.x*3.6,z:w.girl.z+q.z*3.6})&&nav.valid(w.girl.x+q.x*3.6,w.girl.z+q.z*3.6,.3));
    y.run(1.6,()=>go);assert(gap(w.girl,{x:from[0],z:from[1]})>2.5,'the girl cannot walk from '+from);y.run(4);clean(p,'after the call')
  }
  // The first wish of all is her own voice. Once she knows it, it does not come again.
  const {y,p,w}=alone();calm(w);y.run(5);const q=w.wish();assert(q&&q.voice&&q.icon==='cmd-call',JSON.stringify(q));w.games.voice('girl');y.run(6);assert(!w.wish()||!w.wish().voice);assert(p.keep.has('girl',0));
  console.log('Called from everywhere, at most',far.toFixed(1),'s')
}
// ---- Tricks: the first time the right way, never the same mistake twice running
{
  const seen={};
  for(let round=0;round<4;round++){
    const {y,p,w,g}=alone(round%2?'winter':'summer');calm(w);put(w.girl,-13,-24);put(w.dog,-12,-25);w.games.voice('girl');y.run(3);
    const last={},shown=[],film=w.antics.film;w.antics.film=(...v)=>{const ok=film(...v);if(ok&&v[0]!=='sign')shown.push([v[0],v[3]]);return ok};
    for(let i=0;i<14;i++){
      const o=w.action();assert(o,'no button in front of her');
      const c=o.id.replace('girl-','');if(c!=='paw'&&c!=='spin'&&c!=='stay'){y.run(1);if(i>12)break;w.games.voice('girl');y.run(3);continue}
      assert(o.at===w.dog&&o.icon==='cmd-'+c);const n=p.log.length;w.use();assert(p.log.length>n,'no answer to '+c);y.run(.5);
      if(c==='stay'){y.run(2);assert.equal(g.scene(),'stay');w.games.voice('girl');y.run(3.4);continue}
      const [kind,x]=shown.pop()||[],key=kind+x;
      assert(/^(paw|spin|snug)$/.test(kind),kind);if(!last[c]&&round===0)assert.equal(x,0,'the first '+c+' goes wrong');
      assert.notEqual(last[c],key,'twice the same '+key);last[c]=key;(seen[c]=seen[c]||new Set()).add(key);y.run(5);sane(p,c)
    }
    y.run(46);clean(p,'after the tricks')
  }
  assert(seen.paw.size>=3&&seen.spin.size>=3,'always the same: '+[...seen.paw]+' '+[...seen.spin])
}
// ---- «Жди»: she waits, she comes when called, and by herself after a while
{
  let crept=0,sat=0;
  for(let round=0;round<8;round++){
    const {y,p,w,g}=alone();calm(w);put(w.girl,-13,-24);put(w.dog,-12.2,-24.6);w.games.voice('girl');y.run(2.6);
    for(let i=0;i<=round%3;i++){g.say('stay');y.run(1.2);if(i<round%3){w.games.voice('girl');y.run(1.6)}}
    assert.equal(g.scene(),'stay');const at={x:w.dog.x,z:w.dog.z};y.run(2.2,()=>({x:-.4,z:-.9}));
    if(gap(at,w.dog)>.6){crept++;assert(gap(w.dog,w.girl)<3.2);assert(w.dog.quiet.low>.3,'she does not creep')}else{sat++;assert(w.action().id==='girl-come'&&w.wish().voice,'nobody tells her how to go on')}
    y.run(1);sane(p,'stay');
    if(round%2){w.games.voice('girl');y.run(5);assert(gap(w.dog,w.girl)<1.4,'she does not come')}
    else{y.run(45);assert(gap(w.dog,w.girl)<4,'she waits for ever')}
    y.run(22);clean(p,'after the wait')
  }
  assert(crept&&sat,crept+' crept, '+sat+' sat')
}
// ---- «Ап!»: over the arm, up on the bench, over the log, and where there is no room at all
{
  let top=0;
  for(const [at,what] of [[[-13,-24],'arm'],[[-8,-5.6],'bench'],[[-10.6,60.4],'log'],[[-22.4,58.7],'stump']])for(let round=0;round<3;round++){
    const {y,p,w}=alone();calm(w);put(w.girl,...at,3.1);const q=near(w.girl);put(w.dog,q.x,q.z);w.games.voice('girl');y.run(2.6);let up=0,seat=0;
    for(let i=0;i<(what==='arm'?4:1);i++){assert(w.hop(),'the arrow does nothing');y.each=()=>{up=max(up,w.dog.y);if(!w.dog.air&&w.dog.y>.3)seat++;sane(p,'up '+what)};y.run(what==='arm'?6:9);y.each=null}
    assert(up>.6,what+': only '+up.toFixed(2)+' m');if(what==='bench')assert(seat>40,'she does not sit on the bench');top=max(top,up);y.run(14);clean(p,'after '+what)
  }
}
// ---- All eleven: asked first, stroked, in the album, and Lili's own meeting is still to come
{
  let time=0;
  for(const season of ['summer','winter'])for(const id of ['puf','bonya','baton','graf','vjuga','borya','ryzhik','dymka','ugol','musya','snezhok'])for(const lili of [true,false]){
    const {y,p,w}=alone(season),a=w.guests.find(id),why=id+' '+season+(lili?' with Lili':'');calm(w);
    const m=a.master||a.ground||a,q=near(m,1.9);assert(q,why);put(w.girl,q.x,q.z);const r=lili?near(w.girl,.8)||q:{x:-13,z:-26};put(w.dog,r.x,r.z);y.run(.3);
    const o=w.action();assert(o&&/^pet/.test(o.id),why+': '+JSON.stringify(o&&o.id));if(a.master)assert.equal(o.label,'Можно погладить?');
    let waved=false,nod=false,melts=0,over=0,t=0,car=9;w.use();
    for(;t<34&&w.busy();t+=1/30){y.run(1/30);sane(p,why);waved=waved||w.girl.wave>.5;if(a.master&&a.master.nod>.5)nod=true;melts=max(melts,a.fond||a.purr||0);over=max(over,a.over||0);if(a.lawn&&w.girl.quiet&&w.girl.quiet.kneel>.6)for(const b of nav.blocks)if(b.id==='car')car=min(car,hypot(max(b.x0-w.girl.x,0,w.girl.x-b.x1),max(b.z0-w.girl.z,0,w.girl.z-b.z1)))}
    if(a.lawn)assert(car>1.9&&car<9,why+': she kneels '+car.toFixed(1)+' m from a car');
    time=max(time,t);assert(t<30,why+' takes '+t.toFixed(0)+' s');assert(a.known&&a.byCat&&w.guests.greeted.has(id),why+' is no friend');assert(melts>.9,why+' does not melt');
    if(a.master)assert(waved&&nod,why+': nobody is asked');if(id==='puf')assert(over>.95,'Pufik does not roll over');
    assert.equal(w.tasks.find(q=>q.id==='friends').have,1);
    y.run(1);const again=w.action();assert(!again||again.at!==a,why+' is offered again at once');
    // For Lili he is still a stranger with a game of his own, once he has calmed down.
    w.swap('dog');for(let i=0;i<9&&a.joy>0;i++){put(w.dog,q.x,q.z);y.run(.5)}put(w.dog,q.x,q.z);const l=w.guests.offers(w.dog).find(q=>q.at===a||q.at===a.ground);assert(l&&/^(nose|hush|kis)$/.test(l.id),why+' has nothing for Lili');
    y.run(50,()=>null,1/12);clean(p,why)
  }
  // Off in the middle of it: he is a friend all the same. Off before he was touched: ask again.
  for(const [cut,yes] of [[4,false],[10.5,true]]){
    const {y,w}=alone(),a=w.guests.find('graf');calm(w);const q=near(a.master,1.9);put(w.girl,q.x,q.z);put(w.dog,-13,-26);y.run(.3);w.use();y.run(cut);assert(w.busy());
    y.run(1.5,()=>({x:-.8,z:.6}));assert(!w.busy(),'the stick does not free her');y.run(.2);assert.equal(!!a.known,yes,'off after '+cut+' s')
  }
  console.log('Eleven neighbours, twice in both seasons, at most',time.toFixed(0),'s')
}
// ---- Another portrait, home, the car, a walk: at every moment
{
  let cuts=0;
  for(const what of ['call','paw','spin','stay','up','bench','puf','baton','borya','graf','musya','dymka'])for(let cut=.1;cut<17;cut+=what.length>3&&!/spin|stay|call|bench/.test(what)||what==='puf'?1.7:1.1)for(const how of ['dog','cat','stop','walk','portrait']){
    if(/^(call|paw|spin|stay|up|bench)$/.test(what)&&cut>7)break;
    const {y,p,w,g}=alone(cuts%2?'winter':'summer'),a=w.guests.find(what),why=what+' at '+cut.toFixed(1)+' → '+how;calm(w);
    if(a){const q=near(a.master||a.ground||a,1.9),r=near(q,.8);put(w.girl,q.x,q.z);put(w.dog,r.x,r.z);y.run(.2);assert(/^pet/.test(w.action().id),why);w.use()}
    else{put(w.girl,...(what==='bench'?[-8,-5.6]:[-13,-24]),3.1);const q=near(w.girl);put(w.dog,q.x,q.z);w.games.voice('girl');if(what!=='call'){y.run(2.4);if(what==='up'||what==='bench')w.hop();else g.say(what)}}
    y.run(cut);sane(p,why);
    if(how==='dog'||how==='cat')w.swap(how);else if(how==='stop')w.stop();else if(how==='walk')y.run(1.4,()=>({x:.9,z:.3}));else{w.guests.portrait(true);y.run(.3);w.guests.portrait(false)}
    y.each=()=>sane(p,why);y.run(1.2);y.each=null;
    if(how==='portrait')w.stop();y.run(60,()=>null,1/12);clean(p,why);cuts++
  }
  console.log('Broken off',cuts,'times in five ways')
}
// ---- Two children: Lili hears the girl, sees what she would like, and does it if she likes
{
  for(const bad of [false,true]){
    const y=post({lag:bad?[.1,1.1]:[.03,.12]}),a=y.join('girl','А'),b=y.join('dog','Б',4),A=a.walk,B=b.walk;y.run(1);for(const w of [A,B])calm(w);
    if(bad)for(const p of [a,b]){const f=p.walk.games.hear;p.walk.games.hear=(h,v)=>{if(random()<.25)return;f(h,v);if(random()<.3)f(h,v)}}
    put(A.girl,-13,-24);put(B.dog,-8,-29);y.run(1.5);
    let heard=0;for(let i=0;i<6&&!heard;i++){A.games.voice('girl');y.run(1.6);if(B.wish()&&B.wish().id==='girl-call')heard=1}
    assert(heard,'a live Lili hears nothing');assert(gap(B.wish().at,A.girl)<2);y.run(3.6,()=>null);assert(gap(B.dog,{x:-8,z:-29})<.3,'she is dragged along');
    y.run(5,p=>p===b?to(B.dog,B.girl,.9):null);y.run(1);
    for(const c of ['paw','spin','up']){
      put(B.dog,B.girl.x+.9,B.girl.z);y.run(1.6);let o=null;
      for(let i=0;i<9&&!(o&&o.id==='girl-yes');i++){if(c==='up')assert(A.hop(),'no arrow');else A.games.find('girl').say(c);y.run(1.4);o=B.action()}
      assert(o&&o.id==='girl-yes'&&o.icon==='cmd-'+c,'she does not see '+c+' '+JSON.stringify(o&&o.id));assert(B.wish().icon==='cmd-'+c);
      const n=a.log.length;B.use();y.run(1.2);
      if(c!=='up'){assert(/paw|spin|snug/.test(B.antics.acting('dog')),'nothing happens');assert(bad||/paw|spin|snug/.test(A.antics.acting('dog')),'the girl does not see it')}
      y.run(8);for(const p of [a,b]){sane(p,c);clean(p,c+(bad?' on a bad line':''))}
    }
    // The girl strokes a dog: on the other screen the same dog has the same good time.
    for(const id of ['graf','dymka']){
      const q=near(A.guests.find(id).master||A.guests.find(id).ground,1.9);A.stop();put(A.girl,q.x,q.z);put(B.dog,q.x+.6,q.z);y.run(1.6);
      const o=A.action();assert(o&&/^pet/.test(o.id),id+' '+JSON.stringify(o));A.use();let same=0,off=0;
      y.each=()=>{const h=B.games.find('pets').host();if(h&&h.id===id){same++;if(h.fond>.8||h.purr>.8)off=max(off,gap(h,A.guests.find(id)))}};y.run(24);y.each=null;
      if(!bad)assert(same>200,'the other child sees nothing of '+id+' '+same);assert(off<.7,id+' is somewhere else: '+off.toFixed(2)+' m');y.run(40,()=>null,1/12);for(const p of [a,b])clean(p,id+' for two')
    }
    // She goes in the middle of it: nobody is left on his back.
    const q=near(A.guests.find('puf').master,1.9);A.stop();put(A.girl,q.x,q.z);y.run(1.4);A.use();y.run(13);y.leave(a);y.run(50,()=>null,1/12);clean(b,'she has left')
  }
}
// ---- The films: only numbers, and nobody is left in the middle
{
  let n=0;for(const k in girlFilms){assert(kinds.includes(k)&&girlLong[k]&&girlSaid[k],k);for(let x=0;x<7;x++)assert(lasts(k,x)>1&&lasts(k,x)<=girlLong[k]+.31,k+x);n++}
  assert.equal(n,4)
}
// ---- Thumbs
{
  let steps=0,answers=0,longest=0,runs=0;
  const thumbs=[['every .25 s',.25],['every second',1],['every 2.5 s',2.5],['every 5 s',5],['only steers',0],['does nothing',-1],['at random',-2]];
  for(const team of [['girl'],['girl','dog'],['dog','girl','cat','red']])for(const [name,every] of thumbs)for(const season of ['summer','winter']){
    const y=post({season,lag:[.03,.3]}),all=team.map((h,i)=>y.join(h,'И'+i,i*3)),state=new Map(all.map(p=>[p,{t:0,x:0,z:0,turn:0,busy:0}]));y.run(1);
    const at=[[-13,-26],[-8.2,-5.4],[-14.4,55.6],[-24.4,-9],[-20.4,61.6]][runs++%5];
    for(const p of all)if(p.hero==='girl'||p.hero==='dog'){const q=near({x:at[0],z:at[1]},.5+random())||{x:-13,z:-26};put(p.walk[p.hero],q.x,q.z)}
    for(let i=0;i<30*40;i++){
      y.run(1/30,p=>{
        const s=state.get(p);if(every===-1)return null;
        if((s.turn-=1/30)<0){s.turn=.4+random()*2.6;const a=random()*7,k=random()<.5?0:.3+random()*.7;s.x=sin(a)*k;s.z=cos(a)*k}
        return every===0||every===-2||every>1?s:null
      });steps++;
      for(const p of all){
        const s=state.get(p),w=p.walk,why=team+' '+name+' '+season;sane(p,why);
        s.t+=1/30;if(every>0&&s.t>=every||every===-2&&random()<.04){
          s.t=0;const k=random(),n=p.log.length;
          if(k<.3&&w.who==='girl'){assert(w.games.voice('girl'));assert(p.log.length>n,'a silent voice '+why);answers++}
          else if(k<.42)w.hop();else if(w.use())answers++;
          if(every===-2){const j=random();if(j<.08&&team.length===1)w.swap(['girl','dog','cat'][Math.floor(random()*3)]);else if(j<.2)w.antics.use();else if(j<.26)w.send({x:random()*20-22,z:random()*40-32})}
        }
        s.busy=w.busy()?s.busy+1/30:0;longest=max(longest,w.car.act()||w.car.riding()?0:s.busy);assert(s.busy<40||w.car.riding(),'busy for ever with '+w.act+' '+why)
      }
    }
    // A round goes on after stop(): one leaves it with the cross.
    for(const p of all){p.walk.games.rounds.quit();p.walk.stop()}y.run(80,()=>null,1/12);for(const p of all){sane(p,team+' '+name);clean(p,team+' '+name+' '+season)}
  }
  console.log('Thumbs:',steps,'steps,',answers,'answers, the longest scene',longest.toFixed(0),'s')
}
console.log('PASS · the girl: her voice, four tricks, eleven neighbours, two children on a bad line, thumbs');
