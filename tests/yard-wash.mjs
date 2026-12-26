// A cat washes his own paws (src/yard/play/wash.js): they get dirty by the metre, he licks them clean by himself or with a
// finger, too fast is too fast, Lili helps and gets a paw on her nose, somebody vanishes in the middle, everybody sees the
// same. And at home nothing of it is left over. No page, no lens.
import assert from 'node:assert/strict';
import {post,reseed,gap} from './yard-post.mjs';
import {makeMud,stages} from '../src/yard/mud.js';
import {pawsOf,washMedals,lasts} from '../src/yard/play/wash.js';

const W=p=>p.walk.games.find('wash'),of=(p,h)=>W(p).all.find(c=>c.h===h),log=[],events=(p,what)=>p.log.filter(l=>l[0]==='game'&&l[1].game==='wash'&&l[1].what===what).length;
const clean=(p,why)=>{const w=p.walk,g=W(p);assert(!g.busy(),why+': busy');assert.equal(g.view(1.3),null,why);for(const b of [w.girl,w.dog,w.cat,w.mate])if(b)assert(!g.has(b)&&(!b.fun||!b.fun.wash),why+': still held')};
{const m=makeMud(),l=pawsOf(m);l.cat=.7;m.reset();assert.equal(l.cat,0);assert.equal(pawsOf(m),l);for(const q of washMedals)assert(q.hint&&q.icon)}
// ---- By the metre: on the grass, not on the paving
for(const season of ['summer','winter']){
  reseed(3);const y=post({season}),a=y.join('cat','A'),w=a.walk,g=W(a);y.run(1);const c=w.cat;Object.assign(c,{x:-14,z:-26.5});w.girl.x=-14;w.dog.x=-13;w.girl.z=w.dog.z=-25;y.run(.3);assert.notEqual((w.action()||{}).id,'wash-go');
  let t=0;while(g.stage('cat')<3&&t<400){y.run(2,()=>({x:t%12<6?1:-1,z:0}));t+=2}assert(t>40&&t<330,season+': dirty after '+t+' s');log.push(season+' грязный за '+t+' с');y.run(3);
  assert(events(a,'dirty')>=2);const l=w.action();assert(l,'no button at all');
  // By himself.
  g.level.cat=1;const press=()=>{const q=[].concat(g.offers(c));assert.equal(q[0].id,'wash-go');q[0].tap()};press();y.run(1);assert(g.busy()&&g.has(c)&&g.view(1.3));assert.equal(w.action().id,'wash-lick');assert(c.fun&&c.fun.groom>.9);const at={x:c.x,z:c.z};
  y.run(5);assert(g.level.cat<.8&&g.level.cat>.2);assert(gap(c,at)<.05,'he slides');y.run(17);assert.equal(g.level.cat,0);assert(events(a,'boop')===1,'Lili does not meddle');clean(a,'by himself');
  // With a finger, and too fast.
  g.level.cat=1;press();y.run(.5);for(let i=0;i<40&&g.busy()&&of(a,'cat').act==='wash';i++){w.action()&&w.action().id==='wash-lick'&&w.action().tap();y.run(.22)}assert.equal(of(a,'cat').act,'clean','slowly and well');y.run(3);assert(events(a,'medal')||a.log.some(q=>q[1]&&q[1].what==='medal'));clean(a,'finger');
  // Lili keeps out of it for once.
  g.dog.rest=99;g.level.cat=1;press();y.run(.5);for(let i=0;i<60&&of(a,'cat').act==='wash';i++){const q=g.prompt();if(q)q.tap();y.run(.1)}assert(events(a,'pfu')>=1,'no fur in his mouth');y.run(lasts.pfu+.3);assert.equal(of(a,'cat').act,'wash');
  // The stick calls it off, half clean stays half clean.
  y.run(.5);y.run(.6,()=>({x:1,z:0}));assert(!g.busy());assert(g.level.cat>.1&&g.level.cat<1);clean(a,'called off')
}
// ---- Lili helps a cat of another player, on a slow post; then he goes home in the middle of it
{
  reseed(8);const y=post({lag:[.05,.3]}),a=y.join('dog','A'),b=y.join('red','B'),c=y.join('girl','C');y.run(2);const d=a.walk.dog,r=b.walk.lead();Object.assign(r,{x:-6.2,z:0});Object.assign(d,{x:-6.2,z:1});W(b).level.red=.95;y.run(3);y.run(.1);
  W(b).greet();y.run(1.2);assert(Math.abs(W(a).level.red-.95)<.1,'Lili does not see his paws');assert(W(a).offers(d).some(o=>o.id==='wash-help'),'no way to help');W(a).offers(d)[0].tap();y.run(.9);
  assert.equal(of(b,'red').act,'help');assert.equal(of(c,'red').act,'help');assert(W(a).view(1.3)&&W(b).view(1.3));assert(gap(d,r)>.5);y.run(1);assert.equal(events(b,'boop'),1);y.run(2);assert.equal(of(b,'red').act,'wash','he goes on by himself');assert(!W(a).has(d)&&!W(a).busy(),'Lili is still held');
  y.run(4);assert(Math.abs(W(a).level.red-W(b).level.red)<.75);W(a).help();y.run(.8);y.leave(b);y.run(4);clean(a,'he has gone');clean(c,'he has gone, the girl')
}
// ---- Winter whom nobody plays: when all is quiet. And a round takes him out of it at once
{
  reseed(5);const y=post(),a=y.join('girl','A'),b=y.join('cat','B');y.run(1);W(b).level.cat=.8;W(b).greet();y.run(1);y.leave(b);y.run(.5);const w=a.walk;assert(W(a).level.cat>.7);
  if(w.tom.out){for(let i=0;i<60&&!of(a,'cat').act;i++)y.run(.5);assert.equal(of(a,'cat').act,'wash','he never washes');w.games.rounds.start('marks');y.run(8);assert.equal(of(a,'cat').act,'');assert(w.games.find('marks').kids[2].on);w.games.rounds.quit();y.run(1)}else log.push('Винтер ушёл домой');clean(a,'free')
}
// ---- He washes, and somebody calls: he plays, and on no screen does he go on licking his paw
{
  reseed(6);const y=post({lag:[.05,.25]}),a=y.join('girl','A'),b=y.join('red','B');y.run(1.5);W(b).level.red=.95;W(b).greet();y.run(1);W(b).offers(b.walk.lead())[0].tap();y.run(1.5);
  assert.equal(of(a,'red').act,'wash');assert(a.walk.games.rounds.start('kids'));y.run(.6);assert(b.walk.games.rounds.join());y.run(1);assert.equal(of(b,'red').act,'');assert.equal(of(a,'red').act,'','he washes on her screen');clean(a,'he plays')
}
console.log('PASS · коты умываются: '+log.join('; '));
