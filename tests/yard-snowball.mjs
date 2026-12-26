// Snowballs one can dodge (src/yard/play/snow.js) and the round of two teams (battle.js), played in
// Node by one, two and four players on a slow post: a ball flies to where he will be, whoever runs
// on is hit and whoever turns round is not, three hits, three dodges, the friend who throws back;
// then the battle alone and together, leaving, late coming, another hero, another weather, and
// stop() at any moment.
import assert from 'node:assert/strict';
import {post,random,reseed,gap,body} from './yard-post.mjs';
import {heroes} from '../src/yard/crew.js';
import {flight,arc,along,landing,power} from '../src/yard/play/snow.js';
import {pack,unpack,draw,field,parts,load} from '../src/yard/play/battle.js';
const snow=p=>p.walk.games.find('snow'),battle=p=>p.walk.games.find('battle'),rounds=p=>p.walk.games.rounds,card=p=>rounds(p).view();
const told=(p,game,what)=>p.log.filter(q=>q[0]==='game'&&q[1].game===game&&q[1].what===what).map(q=>q[1]);
const put=(p,h,x,z,heading=0)=>Object.assign(body(p,h),{x,z,heading,goal:null,way:[],pace:0});
// ---- The arc: slow and high for a tap, flat and quick after a second of the finger; it always goes through its aim
{
  for(let d=1.6;d<9;d+=.4)for(const p of [0,.5,1]){
    const q=arc({sx:0,sz:0,ax:d,az:0,sy:1.2,ay:.6,p}),o={};along(q,q.T,o);assert(Math.hypot(o.x-d,o.y-.6)<1e-6);
    let top=0;for(let t=0;t<q.T;t+=.01)top=Math.max(top,along(q,t,o).y);assert(top<3.4&&(p||top>1.5),'the arc is '+top+' m high at '+d);
    const l=landing(q);assert(l.t>=q.T&&l.x-d<2.2,'comes down '+(l.x-d).toFixed(2)+' m behind')
  }
  assert(flight(5,0)>.9&&flight(5,1)<.62&&flight(5,0)>1.7*flight(5,1));assert(power(.15)===0&&power(.6)>.3&&power(1.2)===1)
}
// ---- One number for the whole battle, and fair teams
{
  for(const teams of [{girl:0,dog:1},{girl:1,dog:0,cat:1},{girl:0,dog:0,cat:1,red:1},{cat:0,red:1}])for(const u of [[0,0],[9,3],[10,10]])for(const e of [[0,0],[3,1],[9,9]]){
    const n=pack(teams,[{units:u[0],done:e[0]},{units:u[1],done:e[1]}]);assert(Number.isInteger(n)&&n>=0&&n<=999999,'too big for the post: '+n);
    const q=unpack(n);assert.deepEqual(q.teams,teams);assert.deepEqual(q.units,u);assert.deepEqual(q.done,e)
  }
  for(const list of [['girl','dog'],['girl','dog','cat'],['dog','girl','red'],heroes])for(let k=1;k<1<<list.length;k++)for(const dice of [0,.7]){
    const live=h=>!!(k&1<<list.indexOf(h)),t=draw(list,live,dice),size=[0,1].map(s=>list.filter(h=>t[h]===s).length),men=[0,1].map(s=>list.filter(h=>t[h]===s&&live(h)).length);
    assert(Math.abs(size[0]-size[1])<=1&&size[0]&&size[1],JSON.stringify(t));assert(Math.abs(men[0]-men[1])<=1,'the players are all on one side '+JSON.stringify(t))
  }
}
// ---- Whoever runs on is hit, whoever stops or turns round is not. The medals. Both see the same
for(const season of ['winter','summer']){
  reseed(31);const y=post({season}),a=y.join('girl','А'),b=y.join('dog','Б');y.run(2);
  let hits=0,misses=0;const lane=()=>{put(a,'girl',-16.6,-26);put(b,'dog',-12.6,-29.4,0);a.log.length=b.log.length=0;y.run(.3)};
  for(let i=0;i<5;i++){
    y.run(4.6);lane();y.run(.5,p=>p===b?{x:0,z:1}:null);assert(snow(a).toss('dog'),'she cannot throw');y.run(2.4,p=>p===b&&body(b,'dog').z<-23?{x:0,z:1}:null);if(told(b,'snow','hit').length+told(b,'snow','frosty').length)hits++;
    y.run(4.6);lane();y.run(.5,p=>p===b?{x:0,z:1}:null);assert(snow(a).toss('dog'));let t=0;y.run(2.4,p=>p===b?(t+=1/30)<.75?{x:0,z:1}:t<1.7?{x:0,z:-1}:null:null);if(told(b,'snow','land').length&&!told(b,'snow','hit').length&&!told(b,'snow','frosty').length)misses++;
  }
  assert(hits>=4,season+': a runner is hit only '+hits+' times of 5');assert(misses>=4,season+': whoever turns round is missed only '+misses+' times of 5');
  // Three hits in a row: he is a snowman for two seconds and nobody throws at him meanwhile, she gets her medal.
  y.run(25);let frosty=0;a.log.length=0;for(let i=0;i<8&&!frosty;i++){put(a,'girl',-16.6,-26);put(b,'dog',-12.6,-26);y.run(.3);snow(a).toss('dog');y.run(2.9);frosty=told(b,'snow','frosty').length}
  assert(frosty===1&&told(a,'snow','frosty').length===1&&told(a,'snow','medal').some(m=>m.id==='snow-sniper'),season+': three hits make no snowman');
  // Three dodges in a row, and he puts out his tongue.
  y.run(9);b.log.length=0;for(let i=0;i<3;i++){put(a,'girl',-16.6,-26);put(b,'dog',-12.6,-27,0);y.run(.3);snow(a).toss('dog');let t=0;y.run(2.2,p=>p===b&&(t+=1/30)>.5&&t<1.1?{x:0,z:1}:null)}
  assert(told(b,'snow','dodge').length>=3&&told(b,'snow','medal').some(m=>m.id==='snow-dodger'),season+': no medal for three dodges');
  // A long press is quicker, a ring runs with him, and nothing hangs when it is let go or broken off.
  y.run(5);put(a,'girl',-16.6,-26);put(b,'dog',-12.6,-26);y.run(.3);assert(a.walk.antics.grab(true)||snow(a).grip(true));y.run(1.2);assert(snow(a).now.aim&&snow(a).now.aim.p===1&&b.walk.antics.acting('girl')==='aim');
  assert(a.walk.games.gauge().value===1);if(!a.walk.antics.grab(false)||snow(a).now.aim)snow(a).grip(false);assert.equal(snow(a).now.aim,null);for(let i=0;i<20&&!snow(b).now.balls.length;i++)y.run(1/30);assert(snow(b).now.balls.length===1&&snow(b).now.balls[0].p===1);y.run(4);assert.equal(snow(b).now.balls.length,0);
  snow(a).grip(true);y.run(.5);a.walk.stop();y.run(.3);assert(!snow(a).now.aim&&!a.walk.busy());
  snow(a).grip(true);y.run(.5);y.leave(b);y.run(5);assert(!snow(a).now.aim||snow(a).now.aim.t<3.4);y.run(4);assert.equal(snow(a).now.aim,null,'the arm stays up for ever')
}
// ---- Alone: the friend throws back, dodges now and then, and is a good friend again after a while
for(const [who,mate] of [['girl','dog'],['dog','girl'],['cat','dog']]){
  reseed(8);const y=post({season:'winter'}),a=y.join(who,'А');y.run(2);put(a,who,-14,-26);put(a,mate,-12,-26);y.run(.4);assert(snow(a).duel(mate),who+': no snowballs with '+mate);
  y.run(1);assert(snow(a).duels[mate]);let far=0;for(let i=0;i<40;i++){if(i%4===0)snow(a).toss();y.run(1);far=Math.max(far,gap(body(a,who),body(a,mate)))}
  const back=told(a,'snow','throw').filter(d=>d.who===mate).length;assert(back>=3,who+': '+mate+' throws only '+back+' times');assert(far<12,'runs away for '+far.toFixed(1)+' m');
  y.run(30);assert(!Object.keys(snow(a).duels).length&&!a.walk.busy(),'the duel never ends')
}
// ---- The battle alone, as everybody, in both seasons, by a child that only taps and runs about
const thumb=style=>{let t=0,next=0,left=0,gx=0,gz=0;return p=>{
  t+=1/30;const n=battle(p).now,s=snow(p).now,o=p.walk.action();if(n.phase!=='fight'||n.team<0){p.walk.grab(false);return null}
  if(o&&o.id==='battle-load'&&t>next){next=t+1;p.walk.use()}
  else if(style==='hold'){if(p.walk.hold.on){if(!s.aim||s.aim.t>.9)p.walk.grab(false)}else if(o&&o.hold&&t>next){next=t+.7;p.walk.grab(true)}}
  else if(style==='tap'&&o&&o.hold&&t>next){next=t+.8+random()*.9;p.walk.use()}
  if(style==='idle'||p.walk.ordered())return null;if((left-=1/30)<0){left=.6+random()*1.5;gx=random()<.45?0:random()*2-1;gz=random()<.45?0:random()*2-1}
  const a=body(p,p.crew.me()),front=n.team?-11:-17;return {x:gx||(Math.abs(front-a.x)>1.5?Math.sign(front-a.x)*.8:0),z:gz}}};
// Everybody stays in his own half and out of the walls; nobody has more than four balls.
function sane(p,why){
  const n=battle(p).now;if(!n.on||n.phase!=='fight')return;
  // Round a snowman that is ready both teams dance together, and then they need a moment to come home.
  if(n.party>0)p.steady=6;
  for(const h in n.teams){
    const b=body(p,h),s=n.teams[h];assert(n.ammo[h]>=0&&n.ammo[h]<=load,why+' '+h+' has '+n.ammo[h]);if(p.walk.away(b)||n.late)continue;
    if(p.steady>9){assert(s?b.x>field.mid+.1:b.x<field.mid-.1,why+': '+h+' is over the line at '+b.x.toFixed(2));assert(b.z<field.z1+.7&&b.z>field.z0-.7&&b.x>field.x0-.7&&b.x<field.x1+.7,why+': '+h+' has left the field '+b.x.toFixed(1)+' '+b.z.toFixed(1))}
    for(const w of n.walls)if(b.y<.5&&p.steady>9)assert(!(Math.abs(b.x-w.x)<.2&&Math.abs(b.z-w.z)<w.w/2-.15),why+': '+h+' stands in a wall')
  }
}
const quiet=(p,why)=>{const n=battle(p).now;assert(!n.on&&!snow(p).now.arena&&!snow(p).now.aim,why+': the field stays');assert(!p.walk.busy(),why+': the walk is busy');for(const h of heroes){const b=body(p,h);if(p.walk.away(b))continue;assert(!(b.crouch>0)&&!(h==='dog'&&b.sit>0)&&!b.low,why+': '+h+' stays down')}};
for(const season of ['winter','summer'])for(const who of ['girl','dog','cat'])for(const style of ['tap','hold','idle']){
  reseed(17);const y=post({season}),a=y.join(who,'А'),why=season+' '+who+' '+style;y.run(2);assert.equal(rounds(a).why('battle'),'',why);assert(rounds(a).start('battle'));
  y.run(11);const n=battle(a).now;assert.equal(n.phase,'fight',why);assert(card(a).players.length>=3||who!=='girl','the cat does not come along');
  const f=thumb(style);a.steady=0;y.each=()=>{a.steady+=1/30;sane(a,why)};let hid=0;y.run(104,p=>{if(n.down[who]>.5)hid++;return f(p)});y.each=null;
  const thrown=told(a,'snow','throw'),mine=thrown.filter(d=>d.who===who).length,others=thrown.length-mine;assert(others>20,why+': the friends throw only '+others);assert(style==='idle'||mine>25,why+': only '+mine+' throws');
  // Whoever hides all the time is nearly safe, but the team still has its fun.
  assert(n.stats[who].got<13,why+': hit '+n.stats[who].got+' times');if(style==='idle')assert(hid>1500,why+': she does not duck behind the wall');else assert(n.stats[who].hits>=3,why+': only '+n.stats[who].hits+' hits');
  assert(told(a,'battle','grow').length+told(a,'battle','ready').length>=4,why+': the snowmen do not grow');assert(told(a,'battle','wall').length>2,why+': no wall was hit');
  y.run(10);assert(card(a).key==='cheer'||card(a).key==='end',card(a).key);y.run(7);assert(card(a)&&card(a).list.length===card(a).players.length&&card(a).list.every(q=>q.title),why+': somebody has no title');
  y.run(12,()=>null,1/12);assert.equal(card(a),null);quiet(a,why)
}
// ---- Together on a slow post: the same teams, the same snowmen, 1:1, 1:2 with a friend, 2:2
for(const [season,team] of [['winter',['girl','dog']],['summer',['dog','cat']],['summer',['girl','dog','cat']],['winter',['girl','dog','cat','red']]]){
  reseed(23);const y=post({season,lag:[.06,.32]}),all=team.map((h,i)=>y.join(h,'И'+i,i*2)),why=season+' '+team;y.run(3);assert(rounds(all[0]).start('battle'),why);y.run(4);for(const p of all.slice(1))if(card(p)&&!card(p).in)rounds(p).join();
  y.run(19);for(const p of all)assert(card(p)&&card(p).in&&battle(p).now.phase==='fight',why+' '+p.hero+': '+JSON.stringify(card(p)));
  const t=battle(all[0]).now.teams;for(const p of all)assert.deepEqual(battle(p).now.teams,t,why+': other teams');
  const men=[0,1].map(s=>team.filter(h=>t[h]===s).length);assert(Math.abs(men[0]-men[1])<=1,why+': '+JSON.stringify(t));
  const play=new Map(all.map((p,i)=>[p,thumb(i%2?'hold':'tap')]));for(const p of all)p.steady=0;y.each=()=>{for(const p of all){p.steady+=1/30;sane(p,why)}};y.run(80,p=>play.get(p)(p));y.each=null;
  // The friends go on throwing, and the word of a snowman that is finished just now is on its way for a third of a second.
  y.run(3);const m=battle(all[0]).now.men,alike=p=>battle(p).now.men.every((k,s)=>k.done===m[s].done&&Math.abs(k.units-m[s].units)<=6);
  for(let i=0;i<15&&!all.every(alike);i++)y.run(.1);for(const p of all)assert(alike(p),why+' '+p.hero+': other snowmen')
  assert(m[0].units+m[1].units+10*(m[0].done+m[1].done)>=8,why+': hardly a hit');
  y.run(45,()=>null,1/12);for(const p of all){assert.equal(card(p),null,why);quiet(p,why+' '+p.hero)}
}
// ---- Coming late, leaving, another hero, the weather, the boss goes: at any moment, and it goes on or ends cleanly
let cuts=0,turn=0;
for(const how of ['late','leave','boss','hero','stop','swap','weather','out'])for(const at of [1.5,8,16.4,21,27.7,60]){
  // Every second one of them today, the whole lot with ALL=1.
  if(!process.env.ALL&&(Math.floor(turn/6)+turn++)%2)continue;
  reseed(40+cuts);const y=post({season:cuts%2?'summer':'winter',lag:[.05,.3]}),a=y.join('girl','А'),b=y.join('dog','Б');let c=how==='late'?null:y.join('cat','В');y.run(2.5);const why=how+' at '+at;
  assert(rounds(a).start('battle'),why);y.run(Math.min(at,1));for(const p of [b,c])if(p&&card(p)&&!card(p).in)rounds(p).join();
  const f=new Map([a,b].map(p=>[p,thumb('hold')])),g=p=>f.has(p)&&y.players.includes(p)?f.get(p)(p):null;y.run(Math.max(.1,at-1),g);
  let all=[a,b,c].filter(Boolean);
  if(how==='late'){c=y.join('cat','В');all.push(c);y.run(2);if(card(c)&&!card(c).in&&card(c).key!=='end')rounds(c).join()}
  else if(how==='leave'){y.leave(c);all=[a,b]}
  else if(how==='boss'){y.leave(a);all=[b,c]}
  else if(how==='hero')y.move(c,'red');
  else if(how==='stop')for(const p of all)p.walk.stop();
  else if(how==='swap'){a.walk.antics.use();b.walk.hop();a.walk.stop()}
  else if(how==='weather')for(const p of all){p.walk.stop();p.season=cuts%2?'winter':'summer';p.crew.bind(p.dress(p.season))}
  else if(how==='out')rounds(b).leave&&rounds(b).leave();
  y.run(6,g);for(const p of all)if(battle(p).now.on&&battle(p).now.phase==='fight'){const t=battle(p).now.teams;assert([0,1].every(s=>heroes.some(h=>t[h]===s)),why+' '+p.hero+': a team without anybody '+JSON.stringify(t))}
  y.run(20,g);y.run(145,()=>null,1/12);for(const p of all){assert.equal(card(p),null,why+' '+p.hero+' has still '+JSON.stringify(card(p)));quiet(p,why+' '+p.hero)}cuts++
}
console.log('PASS · snowballs: arcs, hits and dodges, medals, friends who throw back; the battle alone, together and broken off',cuts,'times')
