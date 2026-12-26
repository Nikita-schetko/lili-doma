// The slide, the kitten, the snowman, «Где моя девочка?», the voice of the girl and the way home in one yard, with the friend who does her half, the errands
// and the neighbours. Each game has a test of its own; here is only what happens between them.
// About a minute; ONLY=bubble|shadow|search|girl|halves|break|door|crew plays one part, LOG=1 tells more.
import assert from 'node:assert/strict';
import {post,nav,random,reseed,gap,body} from './yard-post.mjs';
import {makeWalk} from '../src/yard/walk.js';
import {makeFriends} from '../src/yard/friends.js';
import {makeWinterPlay} from '../src/yard/winter-play.js';
import {makeKadjarPlay} from '../src/yard/kadjar-play.js';
import {makeSeesaw} from '../src/yard/seesaw.js';
import {makeHunt} from '../src/yard/hunt.js';
import {makeAntics,yardPlace,lonely,funOf,plain} from '../src/yard/antics.js';
import {makeGames} from '../src/yard/games.js';
import {makeKeep} from '../src/yard/keep.js';
import {rim,entry,cards,drift} from '../src/yard/slide.js';
import {man,steps,story} from '../src/yard/snowman.js';
import {floorY} from '../src/yard/layout.js';
import {spot,local,knob,mat} from '../src/yard/door.js';

const part=(name,f)=>{if(!process.env.ONLY||name===process.env.ONLY){reseed();f()}},report=(...v)=>{if(process.env.LOG)console.log(...v)};
const {hypot,sin,cos,abs,min,max,PI}=Math,bits=(...n)=>n.reduce((s,k)=>s|1<<steps[k],0);
const built=bits('base','second','up','eyes','arms','hat','nose','done'),friends=3;
const S=w=>w.games.find('slide'),K=w=>w.games.find('kitten'),M=w=>w.games.find('snowman').core,P=w=>w.games.find('lili');
const place=(a,x,z,heading=a.heading)=>Object.assign(a,{x,z,heading,y:floorY,floor:floorY,air:false,v:0,pace:0,speed:0,way:[],goal:null,stuck:0});

// ---- One child with all of it. `marks` is what stays from earlier walks.
function alone(who,{season='winter',marks={}}={}){
  const log=[],keep=makeKeep({read:()=>marks}),emit=(n,d)=>log.push([n==='game'?d.game+'-'+d.what:n,d]),w=makeWalk({nav,season,random,emit});w.nav=nav;
  w.guests=makeFriends({walk:w,nav,random,emit});w.car=makeKadjarPlay({walk:w,nav,season,random,emit});w.tom=makeWinterPlay({walk:w,nav,season,random,emit});w.hunt=makeHunt({walk:w,nav,season,random,emit});w.see=makeSeesaw({walk:w,nav,random,emit});
  w.antics=makeAntics(yardPlace({random,walk:w,crew:lonely(w),nav,emit,winter:season==='winter'}));
  w.games=makeGames({walk:w,nav,season,random,keep,emit});if(who!=='girl')w.swap(who);
  const y={w,keep,log,season,t:0,why:'',each:null,
    tick(dt,x=0,z=0){y.t+=dt;w.tick(dt,{x,z});for(const h of ['girl','dog','cat','red'])w.antics.look(h);sound(w,y.why);y.each&&y.each(dt)},
    run(s,x=0,z=0,dt=1/40){for(let n=Math.round(s/dt);n-->0;)y.tick(dt,x,z)},
    until(f,s=20){for(let t=0;t<s;t+=1/40){if(f())return true;y.tick(1/40)}return !!f()}};
  return y
}
const bodies=w=>[w.girl,w.dog].concat(w.tom.out?[w.cat]:[],w.mate&&w.mate.out?[w.mate]:[]);
const called=(w,a)=>a===w.girl?'the girl':a===w.dog?'Lili':a===w.cat?'the cat':'the other cat';
// What is true after every single step, whatever goes on.
function sound(w,why){
  for(const a of bodies(w)){
    assert(Number.isFinite(a.x+a.z+a.y+a.heading+a.pace),called(w,a)+' is not a number '+why);
    const f=funOf(w.antics.look(a===w.girl?'girl':a===w.dog?'dog':a===w.cat?w.skin:w.skin==='red'?'cat':'red'),a);if(f)for(const k in plain)assert(Number.isFinite(f[k]),called(w,a)+' '+k+' '+f[k]+' '+why);
    // One master for one body.
    if(w.away(a))continue;
    const of=w.games.all.filter(g=>g.has&&g.has(a)).map(g=>g.name);assert(of.length<2,called(w,a)+' belongs to '+of+' '+why);
    // The step in which a game takes her is the last one of her own scene.
    a.twice=of.length&&w.aide.busy(a===w.girl?'girl':a===w.dog?'dog':'cat')?(a.twice||0)+1:0;assert(a.twice<2,called(w,a)+' plays '+of+' in the middle of '+w.aide.name+' '+why)
  }
  // The little one: on her own feet on free ground, never inside a drift, a ball or the snowman.
  const g=K(w),k=g.k;if(!k.seen||g.mode()==='hide'||g.mode()==='court')return;
  assert(Number.isFinite(k.x+k.y+k.z+k.heading),'kitten '+why);
  const boss=g.boss()&&g.bodyOf(g.boss());
  if(k.on>.5){const s=k.seat&&g.bodyOf(k.seat.h);assert(s&&(s.y<1||s.perch||w.tom.on),'she hangs in the air on '+k.seat.h+' at '+(s?[s.x,s.y,s.z].map(v=>v.toFixed(2)):'-')+' '+g.mode()+' '+(g.film()?g.film().kind:'')+' '+why);return}
  assert(k.y<1.2,'she is up in the air at '+k.y.toFixed(2)+' '+why);
  if(w.car.riding())return;
  k.deep=!g.film()&&w.games.bars(k.x,k.z,-.03)?(k.deep||0)+1:0;
  assert(k.deep<14,'she stands inside something at '+k.x.toFixed(2)+' '+k.z.toFixed(2)+', '+g.mode()+', he is at '+(boss?[boss.x,boss.y,boss.z].map(v=>v.toFixed(2)):'-')+' '+why)
}
// Everybody on his own feet in a free place, nothing left on anybody.
function calm(y,why){
  const {w}=y;
  assert(!P(w).now.phase&&!w.roams&&!w.hush&&!w.aide.busy('hide'),why+': the search is not over');
  assert(!/^girl/.test(w.aide.name)&&!w.games.find('pets').host(),why+': Lili or a neighbour still waits for the girl');
  assert(!w.busy()&&!w.games.busy(),why+': busy with '+w.act+' '+w.games.all.filter(g=>g.busy&&g.busy()).map(g=>g.name));
  for(const a of bodies(w)){
    const on=(a===w.cat&&w.tom.on)||a===w.mate&&w.mate.on;if(a.perch||on||w.car.out()&&a!==w.cat)continue;
    assert(a.y<.1||a===w.cat&&w.tom.den||a.floor>.3&&abs(a.y-a.floor)<.05&&a.y<.7||a.air&&a.y<.6,why+': '+called(w,a)+' is at the height '+a.y.toFixed(2)+' floor '+a.floor);
    if(a.y<.1)assert(nav.valid(a.x,a.z,.12),why+': '+called(w,a)+' in a wall at '+a.x.toFixed(2)+' '+a.z.toFixed(2));
    assert(!a.tumble&&!a.tilt&&!a.bank&&!a.cradle,why+': '+called(w,a)+' hangs askew');
    assert(!(a.fun&&a.fun.slide&&S(w).acts.cat===null&&S(w).acts.red===null&&!S(w).has(a)),why+': a face of the slide is left')
  }
}
const way={at:null,p:[],n:0};
// A thumb that goes where the trail leads.
function steer(w,at,near=.5){
  const a=w.lead();if(!at||gap(a,at)<near)return [0,0];
  if(!way.at||gap(way.at,at)>.5||--way.n<0){way.at={x:at.x,z:at.z};way.n=30;way.p=nav.path(a,[at],w.games.lumps())||[]}
  while(way.p.length>1&&gap(way.p[0],a)<.3)way.p.shift();
  const q=way.p[0]||at,l=gap(q,a)||1;return [(q.x-a.x)/l,(q.z-a.z)/l]
}
const key=q=>q?q.id+' '+q.icon+(q.face||''):'';

// ---- 1. One bubble for all of them
part('bubble',()=>{
  // Winter follows his bubble: the slide, the squeak behind the shed, her mother, then his old jokes.
  for(const season of ['winter','summer']){
    const y=alone('cat',{season}),{w}=y,row=[];let press=0,since=0,last='',flicker=0;
    const hold=1/20;
    for(;y.t<420&&!(row.length&&w.tom.pranks.filter(q=>q.done).length>=3);){
      const q=w.wish(),n=key(q);
      if(n!==last){if(since<1&&last)flicker++;since=0;last=n;if(q&&!q.quiet)row.push(q.id==='kitten'?q.icon:q.id)}else since+=hold;
      const go=q&&!w.busy()&&!w.games.busy()?steer(w,q.at,q.id==='slide'?.5:.6):[0,0];y.run(hold,...go,hold);
      // Once down the roof, once down the hill is enough for this child: whoever presses on the way down goes up again. And it does not
      // sit down on the swings, the carousel or the training machine on its way: there it would stay, for nobody here ever moves the stick to get off.
      if((press+=hold)>1.2){press=0;const o=w.action(),down=S(w).acts.cat&&S(w).acts.cat.kind==='dive';const game=o&&/^(slide|kitten|snow)/.exec(o.id);if(o&&!down&&!/^(slide-again|sled-more|sled-up|swing|swing-push|spin|spin-push|gym|gym-rival|climb[a-z-]*)$/.test(o.id)&&(w.busy()||w.games.busy()||(game?q&&q.id.indexOf(game[1])===0:q&&!/^(slide|kitten|snowman)$/.test(q.id))))w.use()}
    }
    const main=row.filter((n,i)=>row.indexOf(n)===i);report(season,'cat follows:',row.join(' → '),y.t.toFixed(0)+' s');
    assert.deepEqual(main.slice(0,3),['slide','kitten-ears','kitten-mama'],season+' the order of a new walk: '+main);
    assert(main.slice(3).some(n=>/^(ride|den|bench|birds|friend)$/.test(n)),season+' no jokes after the story: '+main);
    assert(y.keep.has('slide',0)&&y.keep.has('kitten',1));assert(flicker<=3,season+' the bubble flickers '+flicker+' times: '+row)
  }
  // Lili follows hers: the snowman where there is one, an errand or two, then «Где моя девочка?». She does not
  // sit down on the carousel or the machine either, see above, nor does she call a round: it ends by itself, but takes a minute or more.
  for(const season of ['winter','summer']){
    const y=alone('dog',{season}),{w}=y,row=[];let press=0,last='',at=0;y.why=season+' Lili follows';
    for(;y.t<400&&P(w).now.turn<1;){
      const q=w.wish(),n=key(q);if(n!==last){last=n;if(q&&!q.quiet&&row[row.length-1]!==q.id)row.push(q.id)}
      const done=w.tasks.filter(t=>t.done).length;if(q&&q.id==='seek'&&!at)at=done+1;
      y.run(1/20,...(q&&!w.busy()?steer(w,q.at,q.id==='seek'?1.1:.5):[0,0]),1/20);
      if((press+=1/20)>1.1){press=0;const o=w.action();if(o&&(w.games.busy()||w.busy()||q&&!/^(leave|pat|roll|car|again|kis|hide|spin|gym|seek-call|worm-go|statue-go|potato-go|marks-start|kids-tag|round-join)/.test(o.id)&&(o.id!=='shut'||q.id==='seek')&&(o.id!=='ask'||q.id==='water'||q.id==='ball')))w.use()}
    }
    report(season,'Lili follows:',row.join(' → '),y.t.toFixed(0)+' s');assert(P(w).now.turn>0,season+' she never plays the search: '+row);assert(at>1,season+' the search comes before the first errand: '+row);
    assert.equal(row[0]==='snowman',season==='winter',season+': '+row);w.stop();y.run(1);calm(y,y.why)
  }
  // Whoever does not care is not nagged: everything has its turn, nothing stays for good, nothing flickers.
  for(const [who,marks,expect] of [['cat',{},['slide','kitten','snowman']],['cat',{kitten:friends,snowman:built,slide:1},['slide']],['girl',{},['girl-call','snowman','ball']],['dog',{},['snowman','sniff','seek']]])for(const wander of [false,true]){
    const y=alone(who,{marks}),{w}=y,times={};let last='',since=0,asked=0,longest=0,short=0,empty=0,turn=0,s=[0,0];
    for(;y.t<330;){
      if(wander&&(turn-=.1)<0){turn=.5+random()*2;s=random()<.3?[0,0]:[random()*2-1,random()*2-1]}
      y.run(.1,...s,.05);const q=w.wish(),n=key(q);
      if(n!==last){if(last&&since<1.5)short++;since=asked=0;last=n}else{since+=.1;asked=w.busy()||w.games.busy()?0:asked+.1}
      if(q&&/^(slide|kitten|snowman|seek)$/.test(q.id)&&q.rank>0)longest=max(longest,asked);empty=q||w.busy()?0:empty+.1;if(q)times[q.id]=(times[q.id]||0)+.1;assert(empty<46,who+' has no wish for '+empty.toFixed(0)+' s')
    }
    report(who,JSON.stringify(marks),wander?'wanders':'stands',Object.keys(times).map(k=>k+' '+times[k].toFixed(0)).join(', '),'longest',longest.toFixed(0),'short',short);
    if(!wander)for(const id of expect)assert(times[id]>5,who+' is never shown «'+id+'»: '+Object.keys(times));
    assert(Object.keys(times).length>=(who==='cat'&&!wander?4:2),who+': only '+Object.keys(times));assert(longest<(wander?90:45),who+': the same wish of a game for '+longest.toFixed(0)+' s');assert(short<=(wander?14:5),who+': the bubble changed '+short+' times within a moment')
  }
  // Away from the door the errands come first, after two of them the snowman is asked for again.
  {
    const y=alone('girl',{marks:{girl:1}}),{w}=y;place(w.girl,-12,22);place(w.dog,-11,22);y.run(.5);assert.notEqual(w.wish().id,'snowman');
    for(const t of w.tasks.slice(0,2))t.done=true;y.run(.1);y.run(9);assert.equal(w.wish().id,'snowman','the snowman is forgotten: '+w.wish().id);
    // Somebody waits: that comes before any game.
    w.asked={what:'water',at:w.time};assert.equal(w.wish().id,'water');w.asked=null
  }
  // On her way to an errand nobody calls her back, though the snowman has had his pause.
  {
    const y=alone('girl',{marks:{girl:1}}),{w}=y;y.run(1);assert.equal(w.wish().id,'snowman');for(let t=0;t<44;t+=.1){w.wish();y.run(.1)}
    const q=w.wish();assert.notEqual(q.id,'snowman','he nags');const id=q.id;let changed=0;
    for(let t=0;t<9;t+=.1){const v=w.wish();if(v.id==='snowman')changed++;y.run(.1,...steer(w,v.at))}
    assert.equal(changed,0,'she is called away from '+id)
  }
});
// ---- 2. The little shadow of a cat who goes where she cannot
part('shadow',()=>{
  const near=y=>gap(K(y.w).k,y.w.cat),ready=(marks,season,x,z)=>{
    const y=alone('cat',{season,marks}),{w}=y;place(w.cat,x,z);place(w.girl,x+1.2,z-.9);place(w.dog,x+1.6,z);K(w).lead('cat');K(w).set('follow',{x:x+.4,z:z-.3,y:floorY,seen:true,dark:0});y.run(.6);return y
  };
  // Down the slide in all six ways: she follows, she rides on him, she sleeps beside him, she is on her way to her mother.
  let waited=0,far=0;
  for(const season of ['winter','summer'])for(let card=0;card<6;card++)for(const state of ['follow','ride','sleep','quest']){
    const y=ready({kitten:state==='quest'?1:friends},season,-6.4,7.2),{w}=y,g=K(w),k=g.k,why=season+' '+cards[card]+' '+state;y.why=why;
    if(state==='ride'){g.ride(true);y.run(.8);assert.equal(g.mode(),'ride')}else if(state==='sleep')g.set('sleep',{x:w.cat.x+.3,z:w.cat.z});
    S(w).force(card);assert(S(w).start(),why+' does not start');let up=0,seat=0;
    y.each=()=>{const a=S(w).acts.cat;if(!a)return;if(a.kind==='top'&&a.t>.4&&a.t<.44)S(w).press();if(w.cat.y>1.2){up++;if(gap(k,drift)<2.2&&k.on<.1)waited++;if(k.on>.4)seat++;far=max(far,gap(k,S(w).post(w.cat)))}};
    assert(y.until(()=>S(w).run.phase==='after',22),why+' does not end: '+S(w).run.phase);assert(up>20,why+': he was not up there');assert(seat<14,why+': she rides him up there');
    y.run(3.4);w.stop();y.run(2);y.each=null;assert(near(y)<1.7&&!w.games.bars(k.x,k.z),why+': she does not come back, '+near(y).toFixed(1)+' m '+g.mode());calm(y,why)
  }
  report('she waited below in',waited,'steps, at most',far.toFixed(1),'m from her place');assert(waited>2000,'she does not wait below: '+waited);
  // On the rolling ball and on the hat of the snowman.
  {
    const y=ready({kitten:friends},'winter',-4.8,-12.6),{w}=y,g=K(w);place(w.girl,-5,-10.7);y.why='on the ball';y.run(1);assert.equal(w.action().id,'snow-start');w.use();let rides=0,beside=0;
    for(let t=0;t<150&&!M(w).made('base');t+=.25){const q=M(w).balls.find(q=>q.by&&q.r>.22),o=w.action();if(o&&o.id==='snow-hop'){w.use();rides++}if(M(w).cats.cat&&M(w).cats.cat.up&&gap(g.k,w.cat)<2)beside++;y.run(.25,...(q&&!M(w).cats.cat?steer(w,q):[0,0]))}
    assert(rides>0&&M(w).made('base'),'no circus '+M(w).stage);assert(beside>4,'she does not run beside the ball: '+beside);
    w.stop();y.run(3);assert(near(y)<1.7,'after the ball she is '+near(y).toFixed(1)+' m away');calm(y,'after the ball')
  }
  {
    const y=ready({kitten:friends,snowman:built},'winter',-4.6,-11.2),{w}=y,g=K(w);y.why='on the hat';y.run(.5);
    const o=w.games.offers(w.cat).find(o=>o.id==='snow-hat');assert(o,'not on his hat');g.ride(true);y.run(.7);o.tap();y.run(3);assert(w.cat.y>1.2);assert(g.k.on<.01&&gap(g.k,w.cat)<2&&gap(g.k,man)>.5,'she sits at '+gap(g.k,man).toFixed(2)+' '+g.mode());
    w.hop();y.run(3.5);assert(near(y)<1.7,'after the hat she is '+near(y).toFixed(1)+' m away');calm(y,'after the hat');
    // Her games need room: beside him they step aside first.
    for(const kind of ['roll','tail','nap','song']){
      place(w.cat,man.x-.72,man.z+.1);g.set('follow',{x:man.x-1.1,z:man.z+.1,y:floorY});y.run(.3);g.begin(kind);let deep=0;
      y.each=()=>{if(g.film()&&w.games.bars(g.k.x,g.k.z,-.06))deep++};y.until(()=>g.film(),6);assert(g.film(),kind+' beside the snowman does not begin');y.until(()=>!g.film()&&!w.busy(),12);y.each=null;w.stop();y.run(1);assert(deep<4,kind+': she lies in the snowman for '+deep+' steps')
    }
  }
  // Nobody runs on the spot before the drift: the trail, a finger on the ground and a companion lead round it.
  for(const who of ['cat','girl','dog'])for(const [x,z,tx,tz] of [[-6.95,8.6,-8.84,12.93],[-5.3,9.3,-7.4,12.3],[-7.4,11.6,-6.9,8.5],[-8.06,10.12,-7.9,9.4],[-8.05,10.3,-5.4,10.1],[-5.6,10.1,-7.9,9.4]]){
    const y=alone(who,{season:'summer',marks:{kitten:friends}}),{w}=y,a=w.lead();place(a,x,z);y.why=who+' round the drift';for(const b of [w.girl,w.dog])if(b!==a)place(b,x+.7,z-.8);y.run(.1);
    let done=false;w.send({x:tx,z:tz},()=>{done=true});for(let t=0;t<9&&!done;t+=.1)y.run(.1);assert(done&&gap(a,{x:tx,z:tz})<.4,who+' from '+x+' '+z+' is stuck at '+a.x.toFixed(1)+' '+a.z.toFixed(1))
  }
});
// ---- 3. A friend is in the middle of her half when a game begins
part('search',()=>{
  // Past the drift, the rolling balls and the snowman in every state: no print leads through them, the girl is
  // nobody else's as long as she hides, and nobody builds on while Lili is looking for her.
  let n=0;const round=[[man.x,man.z],[drift.x,drift.z],[-3.7,4.3],[-3.9,-1.6]];
  for(const marks of [0,bits('base','second'),bits('base','second','up','eyes'),built])for(const [i,[cx,cz]] of round.entries())for(let k=0;k<4;k++){
    const a=k*PI/2+i*.4,r=i<2?2.6:5,x=cx+sin(a)*r,z=cz+cos(a)*r;if(!nav.valid(x,z,.3)||!nav.valid(x+.7,z-.6,.3))continue;
    const y=alone('dog',{season:marks||k%2?'winter':'summer',marks:{snowman:marks,kitten:friends}}),{w}=y,now=P(w).now,why=y.why='search '+marks+' '+i+' '+k;place(w.dog,x,z);place(w.girl,x+.7,z-.6);y.run(.3);
    now.turn=k;P(w).start();if(!now.phase)continue;n++;const inside=now.trail.filter(p=>w.games.bars(p.x,p.z,-.02));assert(!inside.length,why+': '+inside.length+' prints in a drift or a snowman');
    const mark=y.keep.get('snowman');let deep=0;
    for(let t=0;t<70&&now.phase;t+=.1){
      const q=now.trail[min(now.trail.length-1,now.at+3)]||w.girl;y.run(.1,...(k%3&&now.phase==='seek'?steer(w,q,.2):[0,0]),1/20);if(random()<.08)w.use();
      if(M(w)&&w.aide.busy('hide')){assert(!M(w).balls.some(b=>b.by==='girl')&&!(M(w).film&&M(w).film.girl),why+': the snowman takes her out of her hiding place');deep=w.games.bars(w.girl.x,w.girl.z,-.05)?deep+1:0;assert(deep<8,why+': she hides inside something at '+w.girl.x.toFixed(1)+' '+w.girl.z.toFixed(1))}
    }
    assert(!now.phase,why+' does not end: '+now.phase);assert.equal(y.keep.get('snowman'),mark,why);w.stop();y.run(1.2);calm(y,why)
  }
  report('searches past the other games',n);assert(n>40,'only '+n+' searches');
  // In the middle of a ball, a lift or a slide with her there is no search: she has her hands full.
  {
    const y=alone('dog'),{w}=y;place(w.dog,-4.7,-11.2);place(w.girl,-5.2,-10.4);y.run(.4);w.use();let busy=0;for(let t=0;t<30;t+=.25){if(M(w).film||M(w).balls.some(b=>b.by)){busy++;P(w).start();assert(!P(w).now.phase,'the search begins in the middle of '+(M(w).film?M(w).film.id:'a ball'))}y.run(.25,...(t%6<3?[.5,-.6]:[0,0]));if(random()<.3)w.use()}
    assert(busy>30,'the snowman was not played: '+busy);w.stop();y.run(1.5);calm(y,'no search')
  }
  // With a cat on the slide and his kitten, the girl led by one of them: everybody ends well.
  for(const names of [['dog','cat'],['cat','dog'],['dog','girl','cat']])for(let i=0;i<3;i++){
    const y=post({season:i%2?'summer':'winter',lag:[.04,.25]}),ps=names.map((h,k)=>y.join(h,'АБВ'[k],k*2)),d=ps[names.indexOf('dog')],c=ps[names.indexOf('cat')],why=names.join('+')+' search and slide '+i;c.keep.add('kitten',0);c.keep.add('kitten',1);y.run(1.2);
    const g=ps.find(p=>p.crew.mine('girl'));place(d.walk.dog,-3.8,8.6);place(g.walk.girl,-3.2,7.9);place(c.walk.cat,-6.3,7.5);y.run(1);const now=P(d.walk).now;
    y.each=()=>{for(const p of ps)sound(p.walk,why+' on '+p.hero)};if(i<2)P(d.walk).start();S(c.walk).force([5,4,0][i]);S(c.walk).start();y.run(.6);if(i===2)P(d.walk).start();
    y.run(34,p=>p===d&&now.phase==='seek'?(q=>{const l=gap(q,d.walk.dog)||1;return {x:(q.x-d.walk.dog.x)/l,z:(q.z-d.walk.dog.z)/l}})(now.trail[min(now.trail.length-1,now.at+3)]||d.walk.girl):p===c&&random()<.02?(p.walk.use(),null):null);
    y.each=null;for(let k=0;k<4&&(!k||ps.some(p=>p.walk.busy()||p.walk.games.busy()));k++){for(const p of ps)p.walk.stop();y.run(2)}for(const p of ps)calm({w:p.walk},why+' on '+p.hero)
  }
});
// ---- «Ко мне!» in the middle of everything: Lili comes, but nobody tears her out of a scene
part('girl',()=>{
  const mine=w=>/^girl-/.test(w.aide.name),L=w=>w.games.has(w.dog);
  // On her first walk her own voice comes first, then the game that is near, then the errands. Later she knows it.
  for(const season of ['winter','summer']){
    const y=alone('girl',{season}),{w}=y;y.why=season+' her voice';y.run(5);const q=w.wish();assert.equal(q.id,'girl-call',season+': '+q.id);assert(q.voice);
    assert(w.games.voice('girl'));y.run(7);assert(mine(w)&&/^girl-/.test(w.action().id),season+' she does not sit in front of her: '+w.aide.name);
    assert.equal(w.wish().id==='snowman',season==='winter',season+' then '+w.wish().id);y.run(20);assert(!mine(w),'she sits there for ever');w.stop();y.run(1);calm(y,y.why);
    const z=alone('girl',{season,marks:{girl:1}});z.run(5);assert.notEqual(z.w.wish().id,'girl-call','she is told once more')
  }
  // Her half of something goes first: the ball, the water. Then she comes by herself.
  for(const what of ['toy','fetched','bowl']){
    const y=alone('girl',{season:'summer',marks:{girl:1}}),{w}=y;y.why='called with '+what;place(w.girl,-9,-20);place(w.dog,-13,-22);y.run(.3);
    if(what==='toy')w.toy={x:-12,z:-25,at:w.time,old:w.time+9};else if(what==='fetched')w.fetched=w.dog.carry=true;else w.bowl={x:w.bowlAt.x,z:w.bowlAt.z,at:0,since:w.time};
    y.run(1);const name=w.aide.name;assert(/^(fetch|comeBack|lapUp)$/.test(name),what+': '+name);w.games.voice('girl');y.run(.3);assert.equal(w.aide.name,name,what+': she drops everything');
    w.stop();y.run(1.5);calm(y,y.why)
  }
  // The snowman with a Lili who helps: the film goes on to its end, a call is answered afterwards.
  let calls=0,held=0,came=0;
  for(let i=0;i<16;i++){
    const marks=[0,bits('base','second'),bits('base','second','up','eyes'),bits('base','second','up','eyes','arms','hat','nose')][i%4],y=alone('girl',{marks:{girl:1,snowman:marks}}),{w}=y,m=M(w);y.why='called at the snowman '+i;
    place(w.girl,-4.8,-11.3);place(w.dog,-5.6,-10.5);y.run(.4);
    for(let t=0;t<36;t+=.25){
      if(random()<.3){const o=w.action();if(o&&/^snow/.test(o.id))w.use()}
      if(random()<.1){const f=m.film&&m.film.t>=0&&m.film.dog?m.film.id:'',at=f?m.film.t:0;w.games.voice('girl');calls++;y.run(.1);if(f){held++;assert(m.film&&m.film.id===f?!mine(w)&&m.film.t>=at:story[f].T-at<.35,y.why+': '+f+' is broken off at '+at.toFixed(1))}if(random()<.3)w.hop()}
      if(mine(w))came++;y.run(.25,...(m.balls.some(b=>b.by==='girl')?steer(w,man,.9):[0,0]))
    }
    w.stop();y.run(1.6);calm(y,y.why)
  }
  report('called at the snowman',calls,'times,',held,'in the middle of a film with her, she came for',came,'steps');assert(held>8&&came>40,'called in a film '+held+', came '+came);
  // A cat on the slide who takes Lili along or leaps into the arms of the girl who calls, and all four together.
  let part=0;
  for(const names of [['girl','cat'],['cat','girl'],['girl','cat','red','dog']])for(let i=0;i<4;i++){
    const y=post({season:i%2?'summer':'winter',lag:[.04,.25]}),ps=names.map((h,k)=>y.join(h,'АБВГ'[k],k*2)),g=ps[names.indexOf('girl')],c=ps[names.indexOf('cat')],d=ps[names.indexOf('dog')],why=names.join('+')+' slide and voice '+i;g.keep.add('girl',0);y.run(1.2);
    place(c.walk.cat,-6.3,7.5);place(g.walk.girl,-4.9,7.1);place((d||ps.find(p=>p.crew.mine('dog'))).walk.dog,-7.1,6.7);if(d)place(ps[names.indexOf('red')].walk.lead(),-5.6,5.9);y.run(1);
    S(c.walk).force(i<2?4:5);assert(S(c.walk).start(),why);y.each=()=>{for(const p of ps){sound(p.walk,why+' on '+p.hero);if(L(p.walk))part++}};
    for(let t=0;t<16;t+=.5){if(random()<.35)g.walk.games.voice('girl');if(random()<.2&&g.walk.action())g.walk.use();if(random()<.1)g.walk.hop();S(c.walk).press();y.run(.5)}
    y.each=null;for(let k=0;k<4&&(!k||ps.some(p=>p.walk.busy()||p.walk.games.busy()));k++){for(const p of ps)p.walk.stop();y.run(2)}for(const p of ps)calm({w:p.walk},why+' on '+p.hero)
  }
  assert(part>60,'Lili had no part in the slide: '+part);
  // Hidden from a live Lili she giggles when she presses it: no trail leads to her place, nobody is moved.
  {
    const y=post({season:'summer',lag:[.03,.15]}),d=y.join('dog','А'),g=y.join('girl','Б',2);g.keep.add('girl',0);y.run(1);place(d.walk.dog,-6,-3.4);place(g.walk.girl,-6.7,-4);y.run(.8);
    P(d.walk).start();y.run(3,p=>p===g?{x:-.8,z:-.6}:null);assert(P(g.walk).now.her,'she does not hide');const n=d.log.length;let on=0;
    for(let i=0;i<4&&P(g.walk).now.her&&!P(g.walk).now.her.meet;i++){g.walk.games.voice('girl');y.run(1.3);on++}
    const heard=d.log.slice(n).filter(([k,v])=>k==='game').map(([,v])=>v.game+' '+v.what);assert(on>1&&heard.indexOf('lili giggle')>=0,'nobody hears her: '+heard);assert(heard.indexOf('girl called')<0,'her call leads Lili to her place');
    for(const p of [d,g])p.walk.stop();y.run(2);for(const p of [d,g])calm({w:p.walk},'giggles on '+p.hero)
  }
});
part('halves',()=>{
  const lying=w=>[w.toy&&'a ball',w.fetched&&'the ball in her mouth',w.bowl&&'a bowl',w.pouring&&'water',w.mess&&'a heap',w.bag&&'a bag',w.asked&&'a please'].filter(Boolean);
  const half={
    toy:w=>{w.toy={x:w.lead().x+2.4,z:w.lead().z-2,at:w.time,old:w.time+9}},fetched:w=>{w.fetched=w.dog.carry=true},bowl:w=>{w.bowl={x:w.bowlAt.x,z:w.bowlAt.z,at:0,since:w.time}},
    mess:w=>{w.mess={x:w.lead().x+1.8,z:w.lead().z-1.6}},bag:w=>{w.bag=true},water:w=>{w.asked={what:'water',at:w.time}},ball:w=>{w.asked={what:'ball',at:w.time}}
  };
  const games={
    slide:{at:[-6.2,7.6],go(y,i){S(y.w).force([4,5,0][i%3]);S(y.w).start();return S(y.w).run.on}},
    kitten:{at:[-13,-26],go(y,i){K(y.w).begin(['crown','roll','song'][i%3]);return true}},
    snowman:{at:[-4.9,-11.3],go(y,i){const o=y.w.games.offers(y.w.lead()).find(o=>/^snow-(start|lift|pick|steal|share|again|cone|proud)/.test(o.id));if(o)o.tap();return !!o}}
  };
  const seen={};let n=0;
  for(const [who,name,marks] of [['cat','slide',{}],['cat','kitten',{kitten:friends}],['girl','snowman',{}],['dog','snowman',{}],['girl','snowman',{snowman:bits('base','second')}],['dog','snowman',{snowman:bits('base','second')}],['dog','snowman',{snowman:bits('base','second','up','eyes','arms','hat','nose')}]])
    for(const what in half)for(let i=0;i<3;i++){
      // What only a live Lili or a live girl can do is none of the friend's halves.
      if(who==='girl'&&/^(mess|bag|water|ball)$/.test(what)||who==='dog'&&/^(toy|fetched|bowl)$/.test(what))continue;
      const y=alone(who,{marks}),{w}=y,g=games[name],[x,z]=g.at,why=y.why=who+' '+name+' '+what+' '+i;
      place(w.lead(),x,z);place(w.girl===w.lead()?w.dog:w.girl,x+.8,z-.9);if(who==='cat')place(w.dog,x-.9,z-1);if(name==='kitten'){K(w).lead('cat');K(w).set('follow',{x:x+.3,z,seen:true})}
      y.run(.4);half[what](w);y.run([.1,1.1,3.4][i]);if(w.aide.busy())seen[w.aide.name]=1;
      if(!w.busy())g.go(y,i);n++;
      let t=0;for(;t<(name==='snowman'?26:18);t+=1){const o=w.action();if(o&&/^(slide|kitten|snow)/.test(o.id)&&random()<.5&&!(name==='slide'&&t>9))w.use();y.run(1,0,0,1/20)}
      w.stop();y.run(1);calm(y,why);
      // Nothing waits for nobody: what has been begun gets done, now or a little later.
      if(who==='girl'&&w.dog.carry)w.dog.carry=w.fetched=false;
      const wait=()=>lying(w).filter(q=>!(who==='dog'&&/ball/.test(q)));let s=0;for(;s<95&&wait().length;s+=1)y.run(1,0,0,1/12);
      assert(!wait().length,why+': '+wait()+' stays behind, '+w.aide.name)
    }
  report('games begun in the middle of',Object.keys(seen).join(', '),n,'times');for(const k of ['fetch','lapUp','clean','bin','serve','toss'])assert(seen[k],'never in the middle of '+k)
});
// ---- 4. In the middle of each game something quite different
const flock=()=>{
  const flocks=[{x:-6.1,z:16.4},{x:3.1,z:19.3}].map((p,id)=>({id,x:p.x,z:p.z,grounded:true,state:'ground',rest:0,birds:[0,1,2].map(i=>({i:id*3+i,x:p.x+.7*sin(i*2.1),y:floorY,z:p.z+.7*cos(i*2.1),yaw:0}))}));
  return {flocks,scatter(){return false},alert(){},nearest:p=>flocks.slice().sort((a,b)=>gap(a,p)-gap(b,p))[0]}
};
// Into the middle of a game: true when it goes on.
let round=0;
const enter={
  slide(w){if(w.who!=='cat')return false;place(w.cat,-6.2,7.6);place(w.girl,-5.2,7);place(w.dog,-6.9,6.9);K(w).lead('cat');K(w).set('follow',{x:-5.9,z:7.4,seen:true,dark:0});S(w).start();S(w).press();return S(w).run.on},
  kitten(w,i){const k=K(w);if(w.who==='cat'){place(w.cat,-4,-6);place(w.girl,-3,-6.6);place(w.dog,-3.2,-5.2);k.lead('cat');k.set('follow',{x:-4.4,z:-6.2,seen:true,dark:0});k.begin(['tail','roll','nap','song','crown'][round++%5])}
    else{place(w.lead(),-4,-6);place(w.who==='girl'?w.dog:w.girl,-3,-6.6);w.tom.out=false;k.set('home',{x:-4.3,z:-5.2,seen:true});k.begin(w.who==='girl'?'pet':'sniff')}return w.busy()},
  snowman(w){place(w.lead(),-4.6,-11.4);for(const a of [w.girl,w.dog])if(a!==w.lead())place(a,-5,-10.6);const o=w.games.offers(w.lead()).find(o=>/^snow-/.test(o.id));if(o)o.tap();return !!o},
  lili(w,i){if(w.who!=='dog')return false;w.stop();place(w.dog,-6.4,-9.8);place(w.girl,-7.2,-10.6);P(w).now.turn=i;P(w).start();return !!P(w).now.phase}
};
const other={
  girl:w=>w.swap('girl'),dog:w=>w.swap('dog'),cat:w=>w.swap('cat'),home:w=>w.stop(),
  car(w){w.stop();if(w.who==='cat')w.swap('girl');place(w.girl,-28.6,-8.3);place(w.dog,-29.4,-8);w.car.choose('car-beep')},
  seesaw(w){w.stop();const p=w.see.seat(1);place(w.lead(),p.x-.4,p.z-1.3);const o=w.see.offers()[0];if(o)w.play('guest',o.scene)},
  hunt(w){w.stop();if(w.who!=='cat')w.swap('cat');place(w.cat,-6.1,13.4,0);const o=w.hunt.offers()[0];if(o)w.play('guest',o.scene)},
  steer:(w,y)=>y.run(2.6,.7,.6),jump:w=>w.hop(),finger(w){if(!w.games.tap({x:w.lead().x+4,z:w.lead().z-3})){w.stop();w.send({x:w.lead().x+2,z:w.lead().z-1})}}
};
part('break',()=>{
  let n=0,hunts=0,swings=0;
  for(const who of ['cat','girl','dog'])for(const name in enter)for(const how in other)for(let i=who==='cat'?0:n%2;i<3;i+=who==='cat'?1:3){
    if(how===who||name==='slide'&&who!=='cat'||name==='lili'&&who!=='dog')continue;
    const marks={kitten:friends,snowman:i%2?who==='cat'?bits('base','second','up'):bits('base','second'):0},y=alone(who,{marks}),{w}=y;w.birds=flock();y.why=who+' '+name+' '+how+' '+i;y.run(.3);
    assert(enter[name](w,i),y.why+' does not begin');const at=[.5,2.2,4.6][i]*(name==='slide'?1:name==='lili'?2.6:.9);for(let t=0;t<at;t+=.5){y.run(.5,0,0,1/30);if(name!=='slide')w.use()}
    const before=Object.keys(marks).map(k=>y.keep.get(k));other[how](w,y);n++;if(w.hunt.on)hunts++;y.run(1.5,0,0,1/30);if(w.see.riding())swings++;
    y.run(4,0,0,1/30);assert(Object.keys(marks).every((k,j)=>(y.keep.get(k)&before[j])===before[j]),y.why+': a step is lost');
    w.stop();y.run(1.2,0,0,1/30);calm(y,y.why);
    // And the same game begins again.
    if(i===0&&w.who===who&&!w.car.riding()){assert(enter[name](w,1),y.why+' cannot be played any more');y.run(1.5,0,0,1/30);w.stop();y.run(.6);calm(y,y.why+' again')}
  }
  report('broken off',n,'times, hunts',hunts,'seesaws',swings);assert(hunts>5&&swings>5,'hunts '+hunts+', seesaws '+swings);
  // With a friend: his prank in the middle, he leaves, he takes another hero.
  let turn=0;
  for(const [a,b] of [['cat','girl'],['girl','cat'],['dog','red'],['red','dog'],['dog','girl']])for(const name in enter)for(const how of ['prank','leave','move']){
    if(name==='slide'&&a!=='cat'&&a!=='red'||name==='lili'&&a!=='dog'||b==='girl'&&a==='dog'&&name!=='lili')continue;const i=turn++%3;
    const y=post({season:'winter',lag:[.05,.3]}),p=y.join(a,'А'),q=y.join(b,'Б',3),w=p.walk;p.keep.add('kitten',0);p.keep.add('kitten',1);y.run(1.4);const why=[a,b,name,how,i].join(' ');
    enter[name](w,i);if(name!=='lili')place(body(q,b),w.lead().x+1.1,w.lead().z-.8);
    y.run([.6,2.4,4.4][i]*(name==='lili'?2.2:1));if(how==='prank')q.walk.antics.film(b==='girl'?'hug':'lick',b,a,0);else if(how==='leave')y.leave(q);else y.move(q,['girl','dog','cat','red'].find(h=>h!==a&&h!==b));
    y.each=()=>{for(const v of y.players)sound(v.walk,why+' on '+v.hero)};y.run(4);y.each=null;
    for(const v of y.players)v.walk.stop();y.run(1.6);for(const v of y.players)calm({w:v.walk},why+' on '+v.hero)
  }
});
// ---- Home and out again in the middle of everything
part('door',()=>{
  const D=w=>w.games.find('door'),at=(a,u,v)=>{const q=spot(u,v);place(a,q.x,q.z)};
  const wall=(y,why)=>{for(const a of [y.w.girl,y.w.dog])if(!y.w.away(a)&&a.y<.1)assert(nav.valid(a.x,a.z,.15)||D(y.w).has(a),why+': '+called(y.w,a)+' in the wall at '+a.x.toFixed(2)+' '+a.z.toFixed(2))};
  // What goes on when the sign is touched. `s`: how long already; it must be on by then.
  const begin={
    slide(y,i){const {w}=y;enter.slide(w);S(w).force([4,5,0,2][i%4]);y.run([.8,2.4,4.2,5.6][i%4]);S(w).press();y.run(.4);return S(w).run.on||w.games.busy()},
    kitten(y,i){const {w}=y;enter.kitten(w,i);y.run([.4,1.6,3][i%3]);return true},
    ride(y){const {w}=y;place(w.cat,-4,-6);K(w).lead('cat');K(w).set('follow',{x:-4.4,z:-6.2,seen:true,dark:0});y.run(.4);K(w).ride(true);y.run(1.6);return K(w).mode()==='ride'},
    ball(y){const {w}=y;enter.snowman(w);y.run(2.4,.8,.3);return M(w).balls.some(b=>b.by===w.who)},
    film(y,i){const {w}=y;enter.snowman(w);for(let t=0;t<40&&!(M(w).film&&M(w).film.t>.6+i%3);t+=.1){if(random()<.1)w.use();y.run(.1)}return !!M(w).film},
    shut(y){const {w}=y;enter.lili(w,0);y.run(1.1);return P(w).now.phase==='shut'},
    seek(y,i){const {w}=y;enter.lili(w,i);for(let t=0;t<12&&P(w).now.phase!=='seek';t+=.1)y.run(.1);y.run(.5+i);return !!P(w).now.phase},
    meet(y){const {w}=y;enter.lili(w,0);for(let t=0;t<60&&P(w).now.phase!=='meet';t+=.1){const q=P(w).now.trail[min(P(w).now.trail.length-1,P(w).now.at+3)]||w.girl;y.run(.1,...steer(w,q,.2))}y.run(1.2);return P(w).now.phase==='meet'},
    wait(y){const {w}=y;place(w.girl,-6,-16);place(w.dog,-6.6,-15.2);y.run(.3);w.games.voice('girl');y.run(3);w.games.find('girl').say('stay');y.run(1.4);y.run(2.2,.6,.5);return w.games.find('girl').scene()==='stay'},
    stroke(y,i){const {w}=y;for(const a of w.guests.dogs){const m=a.master;if(!m||!nav.valid(m.x+1.2,m.z+.6,.3))continue;place(w.girl,m.x+1.2,m.z+.6);place(w.dog,m.x+1.9,m.z+1);y.run(.2);const o=w.games.offers(w.girl).find(o=>o.id==='pet'&&(o.at===a||o.at===m));if(o){w.play('guest',o.scene);y.run(2+3*i);return w.busy()}}return false}
  };
  const who={slide:['cat'],kitten:['cat','girl','dog'],ride:['cat'],ball:['girl','dog'],film:['girl','dog'],shut:['dog'],seek:['dog'],meet:['dog'],wait:['girl'],stroke:['girl']};
  let trips=0,later=0,slowest=0;
  for(const name in begin)for(const hero of who[name])for(let i=0;i<3;i++)for(const how of ['sign','mat']){
    const y=alone(hero,{marks:{kitten:friends,girl:1,snowman:i===2&&/film/.test(name)?bits('base','second'):0}}),{w}=y,d=D(w),why=y.why=hero+' goes home from '+name+' '+i+' '+how;let home=0;w.birds=flock();
    d.hooks({leave(){if(!d.enter())home=home||y.t},home(){home=home||y.t;d.release()},say(){}});y.run(.3);assert(begin[name](y,i),why+': does not begin');
    // Somebody who stands on the mat with his game still on: the button there, the thumb through the door.
    if(how==='mat'){if(w.busy()||w.lead().y>.2||/^(slide|kitten|meet|stroke)$/.test(name))continue;at(w.lead(),.8,.1);y.run(.1)}
    const from=y.t;let film='';y.each=()=>{wall(y,why);film=film||d.phase()&&K(w).k.on>.3&&local(w.cat).u<.1?'the kitten rides in with him':'';if(d.phase()==='in')for(const g of w.games.all)if(g.name!=='door'&&g.busy)assert(!g.busy(),why+': '+g.name+' goes on in the doorway')};
    d.go();if(!d.going()&&!d.phase())later++;
    assert(y.until(()=>home,75),why+': never comes home, '+w.act+' '+w.games.all.filter(g=>g.busy&&g.busy()).map(g=>g.name)+' at '+w.lead().x.toFixed(1)+' '+w.lead().z.toFixed(1));assert.equal(film,'',why);trips++;slowest=max(slowest,y.t-from);
    y.run(.2);y.each=null;const k=K(w).k;if(k.seen&&K(w).mode()!=='hide')assert(nav.valid(k.x,k.z,.08),why+': the kitten is in the wall at '+k.x.toFixed(2)+' '+k.z.toFixed(2));
    w.stop();y.run(1.4);calm(y,why);
    // Out again, that is a new walk: the very same game can begin at once.
    const n=alone(hero,{marks:{kitten:friends,girl:1}});n.why=why+' and out';D(n.w).hooks({say(){}});D(n.w).appear();n.run(3.4);wall(n,n.why);assert.equal(D(n.w).phase(),'');calm(n,n.why);
    if(!i){assert(begin[name](n,i),n.why+': cannot be played again');n.w.stop();n.run(1.4);calm(n,n.why+' and again')}
  }
  report('home from the middle of a game',trips,'times,',later,'of them when it was over, the slowest after',slowest.toFixed(0),'s');assert(trips>45&&later>3,trips+' '+later);
  // The button «Домой» never pushes a game away, though all errands are done and one stands at the door.
  {
    const y=alone('girl',{marks:{girl:1}}),{w}=y;for(const t of w.tasks)t.done=true;y.run(8.2);at(w.girl,1.6,.2);at(w.dog,1.9,1);w.girl.heading=-Math.PI/2;y.run(.1);y.why='at the door';assert.equal(w.action().id,'leave');
    const b=M(w).balls[0];place(w.girl,-4.7,-11);place(w.dog,-5.5,-10.4);y.run(.4);w.use();y.run(1.2,.4,0);assert(b.by==='girl');const o=D(w).offers(w.girl);assert(!o.length,'«Домой» in the middle of a game')
  }
  // A story that waits somewhere else does not take the button away: the kitten trots along to her
  // mother, or somebody else dresses the snowman over there.
  for(const story of ['none','kitten','snowman']){
    const y=post({season:'winter'}),p=y.join('cat','А'),w=p.walk;if(story==='kitten')p.keep.add('kitten',0);y.run(1.5);
    if(story==='kitten')K(w).set('follow',{x:-8,z:-9.4,seen:true,dark:0});
    if(story==='snowman'){const q=y.join('girl','Б',2);y.run(1);q.keep.add('snowman',0);q.keep.add('snowman',1);q.keep.add('snowman',2);Object.assign(q.walk.girl,{x:man.x-1.5,z:man.z,way:[],goal:null})}
    y.run(7.4);Object.assign(w.cat,{x:mat.x+2.6,z:mat.z,heading:-Math.PI/2,way:[],goal:null});let n=0;
    for(let i=0;i<60;i++){y.run(.15,r=>r===p&&w.cat.x>mat.x+.5?{x:-.6,z:0}:null);const a=w.button();if(a&&a.id==='leave')n++}
    if(story!=='none'){const q=w.wish();assert(q&&q.rank===0&&q.id===story,'the bubble shows '+(q&&q.id)+' and not '+story)}
    assert(n>24,'a cat at the door is not asked home, '+story+': '+n)
  }
  // The stick takes back what was said on the roof.
  {
    const y=alone('cat'),{w}=y;enter.slide(w);y.run(2.6);D(w).hooks({leave(){D(w).enter()},home(){assert.fail('he is taken home')},say(){}});assert(w.cat.y>.3);D(w).go();y.run(.4,.8,0);y.run(20);w.stop();y.run(2);calm(y,'changed his mind')
  }
  // The film at the door and the snowman are not in each other's way.
  for(const aspect of [.46,1.33,2.2]){
    const y=alone('girl',{marks:{snowman:built}}),{w}=y;at(w.girl,1.2,0);y.run(.2);D(w).hooks({home(){}});D(w).enter();y.run(.4);
    const v=D(w).view(aspect),eye={x:v.x-sin(v.yaw)*v.far,z:v.z+cos(v.yaw)*v.far},l=gap(eye,v)||1,t=((man.x-eye.x)*(v.x-eye.x)+(man.z-eye.z)*(v.z-eye.z))/l;assert(t<-.8,'the snowman stands before the lens at the door: '+t.toFixed(1));assert(gap(man,mat)>4)
  }
  // Two children: one goes home in the middle, the other one goes on, and he comes out again.
  let shared=0;
  for(const [a,b] of [['cat','girl'],['girl','cat'],['girl','dog'],['dog','girl'],['dog','cat']])for(const name of ['slide','kitten','ball','film','seek','wait'])for(let i=0;i<2;i++){
    if(!who[name].includes(a))continue;
    const y=post({season:'winter',lag:i?[.2,.8]:[.03,.15]}),p=y.join(a,'А'),q=y.join(b,'Б',3),why=[a,'leaves',b,name,i].join(' ');for(const v of [p,q]){D(v.walk).hooks({say(){}});v.keep.add('girl',0)}p.keep.add('kitten',0);p.keep.add('kitten',1);y.run(1.4);
    // The part of the test that plays alone, on the screen of the first one.
    const z={w:p.walk,run:(s,x=0,v=0)=>y.run(s,r=>r===p&&(x||v)?{x,z:v}:null)};if(!begin[name](z,i))continue;
    let home=0;D(p.walk).hooks({leave(){if(!D(p.walk).enter())home=1},home(){home=1},say(){}});D(p.walk).go();for(let t=0;t<75&&!home;t+=.1)y.run(.1);assert(home,why+': never comes home');shared++;
    D(p.walk).release();y.leave(p);y.each=()=>sound(q.walk,why+' on the screen of the other');y.run(3);if(q.walk.action())q.walk.use();y.run(5);y.each=null;
    const r=y.join(a,'А');D(r.walk).hooks({say(){}});D(r.walk).appear();y.run(5);
    for(const v of y.players)v.walk.stop();y.run(2.5);for(const v of y.players){calm({w:v.walk},why+' on '+v.hero);for(const h of [v.walk.girl,v.walk.dog])if(!v.walk.away(h)&&h.y<.1)assert(nav.valid(h.x,h.z,.15),why+': '+called(v.walk,h)+' in the wall')}
  }
  report('of two, one went home',shared,'times');assert(shared>12,'only '+shared)
});
// ---- 5. Two and four of them, each with a thumb of their own, on a good and on a bad line
part('crew',()=>{
  const done={};
  for(const [names,lag,time] of [[['cat','girl'],[.03,.12],70],[['dog','red'],[.2,.9],60],[['girl','dog','cat','red'],[.03,.2],75]]){
    const why=names.join('+'),y=post({season:'winter',lag}),ps=names.map((h,i)=>y.join(h,'АБВГ'[i],i*3)),plan=new Map();
    // The cats begin at the shed and with the kitten, the girl and Lili at the snow.
    // With a cat for company Lili starts on the open lawn: at the snowman nobody goes and looks for the girl.
    const at={cat:[-6.4,7.4],red:[-3.4,-3.6],girl:[-4.7,-11],dog:names[0]==='dog'?[-7.5,-16]:[-5,-12]};for(const p of ps){place(p.walk.lead(),...at[p.hero]);plan.set(p,{t:0,push:[0,0],press:.5,way:{at:null,p:[],n:0}})}
    for(const p of ps)if(p.hero==='red'||p.hero==='cat')p.keep.add('kitten',0);
    if(names[0]==='dog'){const w=ps[0].walk,g=w.games.find('lili');place(w.girl,-7,-16.8);y.run(.6);g.start();assert(g.now.phase,why+': she may not look for the girl')}
    y.each=()=>{for(const p of ps){
      sound(p.walk,why+' on the screen of '+p.hero);const w=p.walk,q=plan.get(p);
      for(const [n,d] of p.log.splice(0))if(n==='game')done[d.game+' '+p.hero]=(done[d.game+' '+p.hero]||0)+1;
      q.t-=1/30;q.press-=1/30;
      if(q.press<0){q.press=.7+random()*1.6;if(w.action())w.use();if(p.hero==='girl'&&random()<.12)w.games.voice('girl')}
      if(q.t<0){q.t=.4;const o=w.wish();Object.assign(way,q.way);q.push=w.busy()||w.games.busy()||random()<.12?[0,0]:steer(w,o&&o.at,1);q.way=Object.assign({},way);if(random()<.03)w.hop();if(random()<.02)w.games.tap({x:w.lead().x+2,z:w.lead().z-2})}
    }};
    const input=p=>{const q=plan.get(p).push;return {x:q[0],z:q[1]}};
    y.run(time/2,input);
    // One goes and comes back as somebody who is free.
    if(ps.length===2){const free=['girl','dog','cat','red'].find(h=>names.indexOf(h)<0);y.move(ps[1],free);place(ps[1].walk.lead(),...at[free])}
    y.run(time/2,input);y.each=()=>{for(const p of ps)sound(p.walk,why+' at the end, '+p.hero)};
    // The helpers may begin the next step of the snowman by themselves: then once more.
    for(let i=0;i<4&&(!i||ps.some(p=>p.walk.busy()||p.walk.games.busy()));i++){for(const p of ps)p.walk.stop();y.run(2.2)}
    for(const p of ps){calm({w:p.walk},why+' on the screen of '+p.hero);assert(p.sizes.reduce((a,b)=>max(a,b),0)<700,'a message of '+max(...p.sizes))}
    // What one has reached all have, and all see each other in the same places.
    y.run(4);const marks=n=>ps.map(p=>p.keep.get(n));for(const n of ['kitten','slide','snowman','lili','girl'])assert(marks(n).every(v=>v===marks(n)[0]),why+' '+n+': '+marks(n));
    for(const p of ps)for(const q of ps)if(p!==q){const a=p.crew.body(q.hero),b=q.walk.lead();assert(gap(a,b)<.5&&abs(a.y-b.y)<.3,why+': '+q.hero+' is '+gap(a,b).toFixed(2)+' m away on the screen of '+p.hero)}
    report(why,'longest message',max(...ps.map(p=>max(...p.sizes))),'marks',['slide','kitten','snowman','lili'].map(marks).join(' | '))
  }
  report(JSON.stringify(done));for(const k of ['slide cat','snowman girl','snowman dog','lili dog','girl girl'])assert(done[k],'nobody has played '+k);assert(done['kitten cat']||done['kitten red'],'nobody has played with the kitten')
});
console.log('PASS · slide, kitten, snowman, search, the voice of the girl and the way home in one yard');
