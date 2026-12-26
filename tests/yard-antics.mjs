// Pranks with each other: every pair, every prank, seen the same on all screens.
import assert from 'node:assert/strict';
import {post,body,gap,random} from './yard-post.mjs';
import {heroes} from '../src/yard/crew.js';
import {kinds,plain,calm,funOf} from '../src/yard/antics.js';
import {length} from '../src/yard/films.js';

// The free friends of a player come along, or the leash would pull him back.
const put=(p,h,x,z,heading=0)=>{
  const set=(a,x,z)=>Object.assign(a,{x,z,way:[],goal:null});
  set(body(p,h),x,z).heading=heading;
  if(h===p.hero)['girl','dog'].filter(o=>o!==h&&p.crew.mine(o)).forEach((o,i)=>set(body(p,o),x+1.5+i*.9,z-(heading?-.6:.6)))
};
const seen={};
// ---- Each pair: the button leads through all pranks, both screens show the same film
for(const season of ['summer','winter'])for(const one of heroes)for(const two of heroes){
  if(one===two)continue;
  const y=post({season}),a=y.join(one,'А'),b=y.join(two,'Б',7);y.run(2.5);
  put(a,one,-9,14);put(b,two,-9,15.1,Math.PI);y.run(.6);
  const names=new Set();
  for(let i=0;i<14&&names.size<9;i++){
    // Face to face again, now and then from behind.
    put(a,one,-9,14);put(b,two,-9,15.1,i%5===3?0:Math.PI);y.run(.5);
    const o=a.walk.antics.offer();if(!o){y.run(.3);continue}
    assert.equal(o.to,two,one+' plays with '+o.to+' instead of '+two);assert(o.label&&o.icon);
    names.add(o.id);seen[o.id]=(seen[o.id]||0)+1;assert(a.walk.antics.use(),o.id);
    let both=0,moved=0;const at={x:b.crew.body(two).x,z:b.crew.body(two).z};
    y.each=()=>{
      const k=a.walk.antics.acting(one),q=b.walk.antics.acting(one);if(k&&k===q)both++;
      // Where the girl stands the lens at home takes all of her, see home-lens.js: without this word her head is cut off.
      const v=a.walk.antics.view();if(v)assert.equal(!!v.tall,(one==='girl'||two==='girl')&&['carry','boo','rub','shake','drench','lick'].includes(o.id),o.id+': the lens at home does not know how tall they are');
      for(const p of [a,b])for(const h of heroes){const l=p.walk.antics.look(h);for(const f in calm)if(typeof calm[f]==='number')assert(Number.isFinite(l[f]),o.id+' '+f);assert(l.y>=0&&l.y<.8&&l.size<1.3&&l.high>.7);
        // The body may be drawn up to a step away from its place, never further. The whirled cat flies in a circle.
        assert(Math.hypot(l.dx,l.dz)<(o.id==='tail'?1.9:1.3),o.id+' is drawn '+Math.hypot(l.dx,l.dz).toFixed(2)+' m away');
        for(const f in plain){const v=l.fun[f];assert(Number.isFinite(v)&&(/^[aprlg][xyz]$|^h[hd]$/.test(f)||Math.abs(v)<=1.35),o.id+' '+h+' '+f+' '+v)}for(const q of l.touch)assert(!(q.k>0)||q.k<=1.001&&q.by&&q.at&&Number.isFinite(q.dy+q.dz),o.id+' touches '+JSON.stringify(q))}
      moved=Math.max(moved,gap(at,b.crew.body(two)))
    };
    y.run(length[o.id]+2);y.each=null;
    assert(o.id==='bow'?b.walk.antics.bow()===two&&a.walk.antics.bow()===two:both>6,season+' '+one+' '+o.id+' '+two+': not seen by the other '+both);
    assert(moved<.75,o.id+' drags the friend '+moved.toFixed(2)+' m');assert(!a.walk.busy()&&!b.walk.busy(),o.id+' does not end');
    assert.notEqual(o.id,'ball',one+' and '+two+' stand face to face');
  }
  assert(names.size>3,one+'→'+two+' '+[...names]);
}
for(const k of ['sniff','five','lick','tail','shake','boo','hug','belly','bow'])assert(seen[k],k+' is never offered');
// ---- High five: the other one answers, or a friend without a player does it himself
{
  const y=post(),a=y.join('dog','А'),b=y.join('cat','Б');y.run(2);put(a,'dog',-9,14);put(b,'cat',-9,14.9,Math.PI);y.run(.5);
  for(let i=0;i<14&&(a.walk.antics.offer()||{}).id!=='five';i++){a.walk.antics.use();y.run(5.6);put(a,'dog',-9,14);put(b,'cat',-9,14.9,Math.PI);y.run(.3)}
  a.walk.antics.use();y.run(1.1);assert(b.walk.antics.waiting(),'nobody holds out a paw to him');assert.equal(b.walk.antics.offer().id,'clap');
  b.walk.antics.use();y.run(.6);assert(a.walk.antics.acting('dog')==='clap'&&a.log.some(q=>q[0]==='antic-clap')&&b.log.some(q=>q[0]==='antic-clap'));
  y.leave(b);y.run(1);put(a,'girl',-9,14.9,Math.PI);put(a,'cat',-4,14);y.run(.3);
  for(let i=0;i<14&&(a.walk.antics.offer()||{}).id!=='five';i++){a.walk.antics.use();y.run(6);put(a,'girl',-9,14.9,Math.PI);y.run(.3)}
  a.log.length=0;a.walk.antics.use();y.run(2);assert(a.log.some(q=>q[0]==='antic-clap'),'the girl of the game does not answer')
}
// ---- Snowballs hit, and miss whoever jumps. The bow goes round by touch
{
  const y=post({season:'winter'}),a=y.join('girl','А'),b=y.join('dog','Б');y.run(2);put(a,'girl',-9,12);put(b,'dog',-9,16.5,Math.PI);y.run(.5);
  assert.equal(a.walk.antics.offer().id,'ball');a.walk.antics.use();y.run(2);
  assert(a.log.some(q=>q[0]==='antic-splat')&&b.log.some(q=>q[0]==='antic-splat')&&a.walk.antics.look('dog').white>0);
  y.run(1);a.log.length=0;a.walk.antics.use();y.run(1);b.walk.hop();y.run(1.5);assert(!a.log.some(q=>q[0]==='antic-splat'),'she jumped over it');
  put(a,'girl',-9,15.4);y.run(.5);
  for(let i=0;i<12&&a.walk.antics.bow()!=='dog';i++){a.walk.antics.use();y.run(5.6);put(a,'girl',-9,15.4);y.run(.2)}
  assert.equal(b.walk.antics.bow(),'dog');put(a,'girl',-9,10);y.run(3.5);assert.equal(a.walk.antics.bow(),'dog');
  put(b,'dog',-9,10.5);y.run(.8);assert(a.walk.antics.bow()==='girl'&&b.walk.antics.bow()==='girl','the bow does not go on');
  y.run(1);put(b,'dog',-9,20);y.run(90);assert(a.walk.antics.bow()===''&&b.walk.antics.bow()==='','the bow stays for ever')
}
// ---- What the reviewers found: Lili gets up when she wants to go, nobody rides on her back
// while she lies on it, and the bow is gone on every screen when its wearer is
{
  const y=post(),a=y.join('girl','А'),b=y.join('dog','Б'),c=y.join('cat','В');y.run(2);
  const lay=()=>{put(a,'girl',-9,14);put(b,'dog',-9,14.9,Math.PI);put(c,'cat',-5,18);y.run(.4)};
  const lead=id=>{for(let i=0;i<14;i++){lay();const o=a.walk.antics.offer();if(o&&o.id===id)return true;a.walk.antics.use();y.run(5)}return false};
  assert(lead('belly'),'no belly');a.walk.antics.use();y.run(1.4);assert(b.walk.antics.look('dog').fun.back>.9);
  const from={x:b.walk.dog.x,z:b.walk.dog.z};let far=0;y.each=()=>{if(a.walk.antics.look('dog').fun.back*a.walk.antics.look('dog').fun.k>.5)far=gap(from,b.walk.dog)};y.run(1.6,p=>p===b?{x:1,z:0}:null);y.each=null;assert(far<1,'she runs on her back '+far.toFixed(1)+' m');
  y.run(3);c.walk.tom.on=true;for(let i=0;i<9;i++){const o=a.walk.antics.offer();assert(!o||o.id!=='belly','the cat would be under her');lay();c.walk.tom.on=true;a.walk.antics.use();y.run(5.6)}
  c.walk.stop();c.walk.tom.on=false;y.run(1);assert(lead('bow'),'no bow');a.walk.antics.use();y.run(1.5);const h=a.walk.antics.bow();assert(h);
  y.leave(h==='dog'?b:c);y.run(1);assert(a.walk.antics.bow()===''&&(h==='dog'?c:b).walk.antics.bow()==='','the bow is left in the air')
}
// ---- Hugs of all, a player leaves in the middle, and four who press everything
{
  const y=post(),p=[];for(const h of heroes)p.push(y.join(h,'И'));y.run(3);
  const near=()=>{put(p[0],'girl',-9,14,0);put(p[1],'dog',-9,15,Math.PI);put(p[2],'cat',-8.2,14.5,-1.5);put(p[3],'red',-9.8,14.5,1.5)};
  near();y.run(.5);p[0].walk.antics.use();y.run(6);near();y.run(.3);
  let o=p[1].walk.antics.offer();for(let i=0;i<4&&o.id!=='heap';i++){p[1].walk.antics.use();y.run(6);near();y.run(.3);o=p[1].walk.antics.offer()}
  assert.equal(o.id,'heap');p[1].walk.antics.use();y.run(1.6);
  for(const q of p)assert.equal(heroes.filter(h=>q.walk.antics.acting(h)==='heap').length,4,q.hero);
  y.leave(p[1]);y.run(4);assert(y.players.every(q=>!q.walk.busy()));
  for(const season of ['summer','winter']){
    const y=post({season,lag:[.02,.3]});for(const h of heroes)y.join(h,'И'+h);let n=0;const wild=new Map();
    const steer=p=>{let w=wild.get(p);if(!w||(w.t-=1/30)<0)wild.set(p,w={t:.4+random()*2,x:random()<.5?0:random()*2-1,z:random()<.5?0:random()*2-1});return w};
    for(let i=0;i<1500;i++){
      y.run(1/8,steer);const q=y.players[Math.floor(random()*y.players.length)],k=random();
      if(k<.4){if(q.walk.antics.use())n++}else if(k<.5)q.walk.hop();else if(k<.55)q.walk.use();else if(k<.6){const f=body(q,heroes[Math.floor(random()*4)]);q.walk.send({x:f.x+.8,z:f.z})}else if(k<.61)q.walk.stop()
    }
    // The longest film, Lili with her paws over her eyes, takes nine seconds on the screens of the others.
    for(const q of y.players)q.walk.stop();y.run(9.5);
    for(const q of y.players){for(const h of heroes)assert(!q.walk.antics.acting(h)||q.walk.antics.acting(h)==='brr'||q.walk.antics.acting(h)==='bow',q.walk.antics.acting(h));assert(!q.walk.antics.balls().length)}
    const bows=new Set(y.players.map(q=>q.walk.antics.bow()));assert(bows.size===1,'the bow is on '+[...bows]);
    console.log(season,n,'pranks of four children')
  }
}
// Three layers on one body, and each names only what it needs: Lili looks at her muddy paw while she
// wears a hat, and somebody plays a prank on her.
for(const [quiet,game,prank] of [[{k:1,droop:.4},{k:.5,paw:1,px:.1},null],[{k:.6,hx:.2},{k:1,wag:1},{k:.5,sit:1}],[null,{k:1,paw:.5},{k:.3,aim:1,ax:.2}]]){
  const f=funOf({fun:prank},{fun:game,quiet});for(const k in plain)assert(Number.isFinite(f[k]),k+' '+f[k])
}
console.log('PASS · pranks for every pair,',kinds.length-1,'films, answers, snowballs, the bow and hugs')
