// «Прятки» in Node: one child with friends of the game, two to four players on a slow post, lost words,
// two in one bush, leaving, coming late, another hero, another season, stop() at any moment. See
// src/yard/play/seek.js. No page and no network, prints every part, ends by itself.
import assert from 'node:assert/strict';
import {post,nav,gap,reseed,to} from './yard-post.mjs';
import {places,spots,base,kinds,sit,pools,pool,lay,at} from '../src/yard/play/seek-places.js';
import {seekMedals,hideFor,seekFor} from '../src/yard/play/seek.js';
import {list} from '../src/yard/games.js';

const heroes=['girl','dog','cat','red'],G=p=>p.walk.games.find('seek'),R=p=>p.walk.games.rounds,N=p=>G(p).now,body=(p,h)=>p.crew.body(h);
const own=p=>body(p,p.hero),act=(p,id)=>{const o=p.walk.action();assert(o&&(!id||o.id.indexOf(id)===0),p.hero+' has '+(o&&o.id)+', not '+id);o.tap();return o.id};
const say=t=>console.log('ok',t),mode=(p,h)=>N(p).st[h]&&N(p).st[h].mode,put=(p,x,z)=>{const b=own(p);b.x=x;b.z=z;b.way=[]};
function until(y,f,most,input){for(let t=0;t<most;t+=.2){if(f())return t;y.run(.2,input)}return -1}
// Nothing of the game stays on anybody, and all of them stand on free ground.
function clean(p,why){
  for(const h of heroes){const b=body(p,h);if(!b||(h==='cat'||h==='red')&&!(h===p.crew.skin()?p.walk.tom:p.walk.mate).out)continue;
    assert(!b.gone&&!b.sink&&!b.tilt&&!b.tumble,`${why}: ${p.hero} sees ${h} askew ${b.gone} ${b.sink} ${b.tilt} ${b.tumble}`);
    assert(!b.fun||!(b.fun.k>.05&&b.fun.kneel&&!p.walk.antics.acting(h)),`${why}: ${h} still kneels`);
    if(!p.walk.away(b)){assert(nav.valid(b.x,b.z,.15),`${why}: ${h} stands in something ${b.x.toFixed(2)} ${b.z.toFixed(2)}`);assert(b.y<.1||b.air,`${why}: ${h} hangs at ${b.y}`)}}
  assert.equal(N(p).on,false,why)
}

// ---- The lists
{
  assert(list.findIndex(g=>g[0]==='seek')>list.findIndex(g=>g[0]==='rounds'));assert(places.length>=16);assert(new Set(places.map(p=>p.id)).size===places.length);
  assert(nav.valid(base.x,base.z,.26));for(const [x,z] of spots)assert(nav.valid(x,z,.45),'a false snowman in a wall '+x+' '+z);
  for(const p of places){
    let best=9;for(let a=0;a<6.28;a+=.1)for(let r=.05;r<2.4;r+=.05)if(nav.valid(p.x+Math.sin(a)*r,p.z+Math.cos(a)*r,.26))best=Math.min(best,r);
    assert(best<p.reach-.2,p.id+' cannot be reached: '+best);const e=nav.path(base,[p]).pop();assert(e&&gap(e,p)<p.reach,p.id+': the way ends '+gap(e,p).toFixed(2)+' m away');
    for(const h of heroes){const q=sit(p,h,base);assert(gap(q,p)<1&&Number.isFinite(q.heading),p.id)}
  }
  for(const p of pools){assert(nav.valid(p.x,p.z,.5),'a puddle in a wall');assert(pool(p)&&!places.some(q=>gap(p,q)<p.r))}for(const h of heroes)assert(nav.valid(base.x+lay[h][0],base.z+lay[h][1],.3),'the thing of '+h+' lies in a wall');
  for(const s of ['winter','summer'])assert.equal(kinds[s].length,3);assert.equal(seekMedals.length,3);say('the places can be reached')
}
// ---- One child alone, as each hero, in both seasons: the friends come along, one seeks, all of it ends
for(const season of ['summer','winter'])for(const hero of ['girl','dog','cat']){
  reseed(hero.length*31+season.length);const y=post({season}),p=y.join(hero,'A');y.run(2);const w=p.walk;
  assert.equal(R(p).why('seek'),'');assert(R(p).start('seek'));y.run(4.4);const r=R(p).now();assert.equal(r.key,'hide',hero);
  assert(r.players().length===3,season+' '+hero+': '+r.players());assert.equal(N(p).seeker,'dog','Lili has the nose');assert.equal(N(p).fakes.length,6);assert.equal(R(p).only(),'seek');
  if(hero==='dog'){
    {const n=N(p).count;act(p,'seek-count');act(p,'seek-count');assert.equal(N(p).count,n+2)}y.run(12);assert(gap(own(p),base)<.4,'she stands at the tree '+gap(own(p),base).toFixed(1));
    assert(until(y,()=>r.key==='seek',30)>=0);
    // Both are hidden, nobody reads where. The nose, then «Кто тут?».
    for(const h of ['girl','cat']){assert.notEqual(mode(p,h),'run',h+' has found no place');assert(w.games.secret(body(p,h))&&w.games.nameless(body(p,h)));assert(w.games.has(body(p,h)))}
    assert.equal(w.action().id,'seek-sniff');act(p,'seek-sniff');assert(N(p).sniff>3);assert(N(p).st.girl.trail.l.length>5,'no scent of the girl');assert(N(p).nose&&N(p).scent.length>3,'she smells nothing');assert.equal(w.action(),null,'the nose has to rest');
    // The things of the other two lie at the tree: with her nose at one of them she has his trail.
    for(const o of N(p).things.slice().sort(a=>a.h===N(p).nose?1:-1).slice(0,1)){put(p,o.x+.3,o.z);y.run(.1);assert.equal(act(p),'seek-thing-'+o.h);assert.equal(N(p).nose,o.h);assert(N(p).scent.length>3,o.h);y.run(.2)}
    // A wrong one first: a pigeon, and it is gone.
    const f=N(p).fakes[0];put(p,f.x+.7,f.z);y.run(.1);assert.equal(act(p),'seek-look');assert(f.gone&&p.log.some(q=>q[0]==='game'&&q[1].what==='poke'));y.run(1);
    for(const h of ['girl','cat']){
      const b=body(p,h),q=G(p).stateOf(h);const o=[0,1,2,3,4,5,6,7].map(i=>({x:b.x+Math.sin(i*.8)*.8,z:b.z+Math.cos(i*.8)*.8})).find(o=>nav.valid(o.x,o.z,.26))||(q.mode==='place'&&places[q.i]);
      put(p,o.x,o.z);y.run(.1);let n=0;while(!q.found&&n++<6){const a=w.action();assert(a&&a.id==='seek-look',h+' is not to be found, '+(a&&a.id)+' at '+gap(own(p),b).toFixed(2));a.tap();y.run(.9)}
      assert(q.found,h);y.run(1.2);assert(w.antics.acting('dog'),'no kiss for '+h);y.run(4.5);assert(!w.games.secret(b))
    }
    assert(until(y,()=>R(p).now().key==='end',9)>=0,'all of them are found: it ends early');const a=R(p).view().list;assert.equal(a.find(q=>q.hero==='dog').medal,'seek-nose')
  }else{
    // A bush of my own, then something else on.
    const i=places.findIndex(q=>q.id==='garden');put(p,places[i].x+1.1,places[i].z);y.run(.1);assert.equal(act(p),'seek-in'+i);y.run(1);assert.equal(mode(p,hero),'place');assert(gap(own(p),places[i])<.2);assert(w.games.has(own(p)));
    y.run(1.4,()=>({x:1,z:0}));assert.equal(mode(p,hero),'run','the stick leads out');assert(nav.valid(own(p).x,own(p).z,.2));
    put(p,2,-13.4);y.run(.2);act(p,'seek-mask');y.run(.5);assert.equal(mode(p,hero),'mask');assert.equal(own(p).gone,1);const k=N(p).st[hero].i;act(p,'seek-other');assert.equal(N(p).st[hero].i,(k+1)%3);
    const x=own(p).x;y.run(1,()=>({x:-1,z:0}));assert(x-own(p).x>.5&&x-own(p).x<2.3,'he sneaks on in it');
    assert(until(y,()=>r.key==='seek',32)>=0);y.run(1);assert.equal(act(p),'seek-cuckoo');assert(w.hop(),'he hops where he is');
    const left=until(y,()=>R(p).now().key==='end',seekFor+8);assert(left>=0,'it does not end');
    const other=hero==='girl'?'cat':'girl';assert(N(p).st[other].found,'Lili has not found '+other);const a=R(p).view().list;assert.equal(a.length,3);for(const q of a)assert(q.title)
  }
  y.run(8.5);assert(!R(p).now());clean(p,season+' '+hero);
  // The next time somebody else seeks.
  assert(R(p).start('seek'));y.run(5);assert.notEqual(N(p).seeker,'dog','always the same one');w.stop();y.run(1);assert(R(p).now());assert(R(p).quit());y.run(1);clean(p,'quit '+hero)
}
say('one child as each hero, in both seasons');
// ---- What the seeker of the game does to a child who only sits there: near by, but late, and not always. Whoever
// holds the button when it tickles is not heard, and is found less often or later.
{
  const luck=held=>{
    let never=0,first=999,giggles=0;
    for(let n=0;n<12;n++){reseed(100+n*17);const y=post({season:n%2?'winter':'summer'}),p=y.join('girl','A');y.run(2);R(p).start('seek');y.run(5);const i=places.findIndex(q=>q.id===['garden','fir','rowan','heap'][n%4]);put(p,places[i].x+(n%4===2?.6:1.1),places[i].z);y.run(.1);act(p,'seek-in');let near=99,on=0;
      until(y,()=>R(p).now().key==='seek',32);const t=until(y,()=>{near=Math.min(near,gap(body(p,'dog'),own(p)));
        // Two seconds with the finger on it, one to breathe.
        const a=p.walk.action(),q=N(p).tickle;if(held&&a&&a.hold){assert.equal(a.id,'seek-hush');assert(G(p).gauge().value>=0);if(q.v>.35&&q.breath>.6||on&&q.breath>.08&&q.v>.05){if(!on)a.hold.down();on=1}else if(on){a.hold.up(1);on=0}}
        return N(p).st.girl.found||R(p).now().key==='end'},seekFor+15);assert(t>=0,'it does not end');
      if(N(p).st.girl.found)first=Math.min(first,t);else never++;giggles+=p.log.filter(q=>q[0]==='game'&&q[1].what==='giggle'&&q[1].h==='girl').length;assert(near<4.5,'she never comes near the child: '+near.toFixed(1))}
    return {never,first,giggles}
  },loud=luck(false),still=luck(true);
  assert(loud.first>32&&still.first>loud.first,'found too soon: '+loud.first+' '+still.first);assert(loud.never>0&&loud.never<12&&still.never<12,'never found '+loud.never+' '+still.never);assert(loud.giggles>12&&still.giggles<loud.giggles*.2,'holding on does not help: '+loud.giggles+' '+still.giggles);
  say('the seeker of the game is kind: '+loud.never+' of 12 stay hidden, the first is found after '+loud.first.toFixed(0)+' s; with the button held '+still.never+', '+still.first.toFixed(0)+' s, giggles '+loud.giggles+' and '+still.giggles)
}
// ---- Four players on a slow line that loses words. SEEDS=1,2,3 plays that part with other dice.
for(const seed of (process.env.SEEDS||'5,6').split(',').map(Number)){
  reseed(seed);const y=post({lag:[.1,.4]}),P=heroes.map((h,i)=>y.join(h,'ABCD'[i])),[girl,dog,cat,red]=P;y.run(2.5);
  for(const p of P){const take=p.crew.take;let n=0;p.crew.take=(h,m)=>{if(++n%5===0&&m.e)m=Object.assign({},m,{e:undefined});take(h,m)}}
  assert(R(cat).start('seek'));for(let i=0;i<6;i++){y.run(.4);for(const p of P)if(R(p).open())R(p).join()}y.run(6);
  for(const p of P){assert.equal(R(p).now().key,'hide',p.hero);assert.equal(N(p).seeker,'dog',p.hero)}
  assert.deepEqual(N(girl).fakes.map(f=>[f.x,f.kind]),N(red).fakes.map(f=>[f.x,f.kind]),'the same false ones for all');
  // Two in one bush: one of them bounces off again.
  const i=places.findIndex(q=>q.id==='lawn'),b=places[i];put(girl,b.x+1.1,b.z);put(cat,b.x-1.1,b.z);y.run(.6);G(girl).now.st.girl.mode;act(girl,'seek-in');act(cat,'seek-in');y.run(4);
  for(const p of P)assert.equal(heroes.filter(h=>N(p).st[h].mode==='place'&&N(p).st[h].i===i).join(),'girl',p.hero+' sees two in one bush');
  put(red,1.2,-4.6);y.run(.6);act(red,'seek-mask');put(cat,.6,10);y.run(.4);act(cat,'seek-mask');y.run(6);
  for(const p of P){assert.equal(mode(p,'girl'),'place',p.hero);assert.equal(mode(p,'red'),'mask',p.hero);assert.equal(N(p).st.red.i,N(red).st.red.i,p.hero);assert(p.hero==='red'||p.walk.games.secret(body(p,'red')))}
  assert(until(y,()=>P.every(p=>R(p).now().key==='seek'),30)>=0);y.run(1);
  // A bark: the bush giggles on every screen.
  put(dog,b.x+3,b.z);y.run(.6);assert.equal(dog.walk.games.voice('dog'),false,'she still barks');y.run(1);// A word may be lost, a giggle is not said twice.
  assert(P.filter(p=>p.log.some(q=>q[0]==='game'&&q[1].what==='giggle'&&q[1].h==='girl')).length>1,'who hears it');
  put(dog,b.x+1.1,b.z);y.run(.6);act(dog,'seek-look');assert(until(y,()=>P.every(p=>N(p).st.girl.found),4)>=0,'not found on every screen');assert(!girl.walk.games.secret(body(girl,'girl')));y.run(5.5);
  // Now the girl helps: she finds the ginger one.
  const r=body(girl,'red');put(girl,r.x+1,r.z);y.run(.6);act(girl,'seek-look');assert(until(y,()=>P.every(p=>N(p).st.red.found),4)>=0);
  // The seeker leaves in the middle: somebody else goes on, a helper first.
  y.run(5);y.leave(dog);assert(until(y,()=>[girl,cat,red].every(p=>R(p).now()&&N(p).seeker),6)>=0);y.run(1.5);const s=N(girl).seeker;for(const p of [cat,red])assert.equal(N(p).seeker,s);
  assert(until(y,()=>[girl,cat,red].every(p=>!R(p).now()),seekFor+30)>=0,'it never ends');y.run(1);for(const p of [girl,cat,red]){clean(p,'four');assert(p.log.filter(q=>q[0]==='game'&&q[1].game==='seek'&&q[1].what==='off').length===1)}
  const most=Math.max(...P.map(p=>Math.max(...p.sizes)));assert(most<900);say('dice '+seed+': four players, a bad line, two in one bush, a helper, the seeker leaves; longest message '+most)
}
// ---- Somebody comes late, once while they count and once while she seeks
{
  reseed(8);const y=post({lag:[.05,.3]}),a=y.join('girl','A'),b=y.join('cat','B');y.run(2.5);R(a).start('seek');y.run(1);R(b).join();y.run(6);
  assert.equal(N(a).seeker,'dog','a Lili of the game seeks');const c=y.join('red','C');y.run(2.5);assert(R(c).open());R(c).join();y.run(1.5);assert.equal(N(c).seeker,'dog');assert(R(a).now().in('red')&&!N(a).st.red.helper);
  put(c,1,16.6);y.run(.3);c.walk.action().tap();y.run(1.5);assert.notEqual(mode(a,'red'),'run','he may still hide');until(y,()=>R(a).now().key==='seek',30);y.run(3);
  y.leave(b);y.run(5);const d=y.join('dog','D');y.run(3.5);
  if(R(d).open()){R(d).join();y.run(2)}for(const p of [a,c,d]){assert.equal(R(p).now().key,'seek',p.hero);assert.equal(N(p).seeker,N(a).seeker,p.hero)}
  assert(until(y,()=>[a,c,d].every(p=>!R(p).now()),seekFor+30)>=0);y.run(1);for(const p of [a,c,d])clean(p,'late');say('coming late, and as Lili who seeks already')
}
// ---- Another hero, another season, stop() at any moment
{
  for(let n=0;n<14;n++){
    reseed(300+n*7);const y=post({season:n%2?'winter':'summer'}),p=y.join(['girl','dog','cat'][n%3],'A');y.run(1.5);R(p).start('seek');y.run(4.5+n*3.1);
    if(n%2&&p.walk.action())p.walk.action().tap();y.run(.4);
    if(n%4===0){p.walk.stop();y.run(1);assert(R(p).now(),'the round goes on')}
    if(n%4===1){const h=['dog','cat','girl'][n%3];y.move(p,h);p.walk.who=h==='red'?'cat':h;y.run(1.5);assert(R(p).now()&&R(p).now().in(h));assert.equal(R(p).now().host,h);if(N(p).seeker===h&&N(p).phase==='hide')assert.equal(p.walk.action().id,'seek-count')}
    if(n%4===2){p.walk.stop();const w=p.dress(n%2?'summer':'winter');p.crew.bind(w);y.run(1);assert(!R(p).now());clean(p,'season');continue}
    if(n%4===3){R(p).stop('off');y.run(.2);clean(p,'broken off');continue}
    assert(until(y,()=>!R(p).now(),seekFor+hideFor+20)>=0,'it never ends '+n);y.run(.5);clean(p,'moment '+n)
  }
  say('another hero, another season, stop() at any moment')
}
// ---- Heard and not heard, a puddle, ten seconds more, a player who vanishes with his finger on the button
{
  reseed(12);const y=post({lag:[.05,.2]}),dog=y.join('dog','A'),girl=y.join('girl','B'),cat=y.join('cat','C'),P=[dog,girl,cat];y.run(2.5);R(dog).start('seek');y.run(1);R(girl).join();R(cat).join();assert(until(y,()=>P.every(p=>N(p).seeker),9)>=0);y.run(.3);
  assert.equal(N(dog).seeker,'dog');const heard=(p,what,h)=>p.log.filter(q=>q[0]==='game'&&q[1].what===what&&(!h||q[1].h===h)).length;
  put(girl,.9,16.6);y.run(1.5);let n=heard(dog,'noise','girl');y.run(1.6,q=>q===girl||q.hero==='girl'?{x:0,z:-1}:null);const loud=heard(dog,'noise','girl')-n;assert(loud>1&&heard(girl,'feet')>1,'she runs and nobody hears it '+loud);
  y.run(1);n=heard(dog,'noise','girl');const m=heard(girl,'feet');y.run(1.6,q=>q.hero==='girl'?{x:0,z:.5}:null);assert.equal(heard(girl,'feet'),m,'she creeps and hears herself');assert(heard(dog,'noise','girl')-n<=1,'she creeps and is heard');
  // Through the puddle: her trail breaks off, on the screen of the one who smells it too.
  put(girl,pools[2].x,pools[2].z+3.4);y.run(.6);y.run(2.8,q=>q.hero==='girl'?{x:0,z:-1}:null);assert(heard(girl,'lost')===1,'the puddle does not wash it off '+heard(girl,'lost'));assert(N(dog).st.girl.trail.l.filter(q=>q.cut).length>1);
  assert(!R(girl).start('worm')&&R(girl).now().name==='seek','another game begins in the middle');
  const g=places[at('garden')];put(girl,g.x+1.1,g.z);y.run(.5);act(girl,'seek-in');put(cat,.6,10);y.run(.4);act(cat,'seek-mask');assert(until(y,()=>P.every(p=>R(p).now().key==='seek'),30)>=0);y.run(.6);
  // She stands before the cat: he has the button, on his screen only.
  put(dog,1.6,10.3);y.run(1);const a=cat.walk.action();assert.equal(a.id,'seek-hush');assert(G(cat).gauge()&&!G(girl).gauge());a.hold.down();y.run(1.5);assert(N(cat).tickle.v<.2,'holding does not help');
  const left=R(dog).now().left;act(dog,'seek-look');y.run(1);for(const p of P){assert(N(p).st.cat.found,p.hero);assert(R(p).now().left>left+7,p.hero+': no ten seconds more '+left.toFixed(1)+' '+R(p).now().left.toFixed(1))}assert(!N(cat).held&&!G(cat).gauge(),'the finger still holds');
  // One tickles her and she is gone without a word.
  put(dog,g.x+1.9,g.z);y.run(1);girl.walk.action().hold.down();y.leave(girl);y.run(1.5);for(const p of [dog,cat]){assert(R(p).now(),p.hero);assert(N(p).seeker==='dog')}
  assert(until(y,()=>[dog,cat].every(p=>!R(p).now()),seekFor+40)>=0,'it never ends');y.run(1);for(const p of [dog,cat])clean(p,'heard');assert(R(cat).start('seek'));say('heard and not heard, a puddle, ten seconds more, one vanishes with his finger on the button')
}
// ---- Before and after it everything is as ever: only at the tree there is a button
{
  reseed(3);const y=post(),p=y.join('girl','A');y.run(1);put(p,base.x+.9,base.z);y.run(.2);const o=G(p).offers(own(p));assert.equal(o[0]&&o[0].id,'seek-call');assert.equal(G(p).lumps().length,0);assert(!G(p).has(own(p))&&!G(p).loose());o[0].tap();assert.equal(R(p).now().name,'seek');say('the button at the tree')
}
console.log('PASS · seek');
