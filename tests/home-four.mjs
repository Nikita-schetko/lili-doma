// The flat for everybody from the common yard, without a page and without a network: each
// player has his own household on the real floor of the apartment, the messages travel
// with delays. Who leads whom, coming and going, leaving in the middle, pranks of every
// pair, four who press everything; and the lens of the girl in every corner.
import assert from 'node:assert/strict';
import * as T from 'three';
import {navigation} from '../src/navigation.js';
import {prepareJump,resetJump,settle,leapStep,driveScale,settleTimers} from '../src/leap.js';
import {makeHousehold,posts,mats,paces,between,covers} from '../src/home-crew.js';
import {makeHomeAntics} from '../src/home-antics.js';
import {makeLens,beams} from '../src/home-lens.js';
import {heroes,signs,places} from '../src/yard/crew.js';
import {length} from '../src/yard/films.js';
import {blocks,rows} from './home-floor.mjs';

const floor=blocks(),nav=navigation(floor),gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
assert.equal(floor.length,rows.length,'home-floor.mjs should already know the back of the sofa');
let seed=91;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const doors=[[0,0,1.6,.5],[4.425,0,1.28,.5],[2.5,1.85,1.04,.5],[4.475,1.85,1.04,.5],[7.23,-1.36,1.02,.5]];

function flat({lag=[.03,.12]}={}){
  let t=50;const seats=[null,null,null,null],players=[],mail=[],played=[-99,-99,-99,-99];
  const post={players,seats,played,get t(){return t},
    // `where`: somebody may sit in the yard and only tell that he is there.
    join(hero,name,{skew=0,light=false}={}){
      const i=heroes.indexOf(hero);assert.equal(seats[i],null,hero+' is taken');seats[i]=name;
      const s={mode:'chase',stroll:true,p:{x:0,y:.018,z:2.5},heading:Math.PI,speed:0,room:'hall',activity:0},p={hero,name,s,log:[],heard:[],sizes:[],fun:[],route:[],online:true};
      Object.assign(s,{floor:.018});resetJump(s);
      const send=m=>{
        const text=JSON.stringify({t:'m',...m});p.sizes.push(text.length);
        // The same rules as on the server.
        assert(text.length<1000&&!text.includes('null'),'too long: '+text.length);
        assert(m.b.length<=4&&m.b.every(r=>r.length<=18&&r.every(v=>Number.isFinite(v)&&Math.abs(v)<=1e6)),text);
        assert(!m.e||m.e.length<=8&&m.e.every(r=>r.length<=10&&r.every(Number.isFinite)),text);
        assert(!m.f||m.f.length<=8&&m.f.every(r=>r.length<=8&&r.every(Number.isFinite)),text);
        assert(!m.w&&!m.n&&m.c[0]===places.indexOf('home'),text);
        if(!p.online)return false;
        for(const q of players)if(q!==p&&q.online){const at=Math.max(q.last||0,t+lag[0]+random()*(lag[1]-lag[0]));q.last=at;mail.push({at,to:q,h:i,m:JSON.parse(text)})}
        return true
      };
      p.house=makeHousehold({s,nav,hero,seats,send,random,light,now:()=>t+skew,emit:(n,d)=>p.log.push([n,d.hero,d]),
        hear:(h,n,v)=>{p.heard.push([h,n,v]);if(n==='antic')p.antics.hear(v)},held:a=>!!s.antics&&s.antics.held(a),
        toys:{pack:m=>Object.assign(m,p.pack),receive:(m,far)=>p.fun.push([m,!!far]),reset(half){p.fun.push('reset');p.half=!!half}}});
      Object.assign(s.p,{x:p.house.start.x,z:p.house.start.z});
      p.antics=makeHomeAntics({s,nav,world:{scene:new T.Scene(),camera:new T.PerspectiveCamera(),lightDevice:false},show(){},play(){},flash(){},glass(){},model:()=>null,
        go(q){p.route=nav.path(s.p,[q]).concat([{x:q.x,z:q.z}])},stop(){p.route=[];s.speed=0},busy:()=>s.air,say(){}});
      p.antics.open(p.house);players.push(p);
      for(const q of players)q.house.seats(seats);
      return p
    },
    leave(p){seats[heroes.indexOf(p.hero)]=null;p.house.close();players.splice(players.indexOf(p),1);for(const q of players)q.house.seats(seats)},
    // Out into the yard: his place is his, his messages come from there.
    outdoors(p){p.house.close();players.splice(players.indexOf(p),1);p.yard=true;const h=heroes.indexOf(p.hero);p.call=()=>{for(const q of players)mail.push({at:t+.05,to:q,h,m:{k:Math.round(t*1000),b:[[h,0,900]],c:[0]}})};p.call()},
    run(seconds,input=()=>null,dt=1/30){
      for(let n=Math.round(seconds/dt);n--;){
        t+=dt;
        for(let i=0;i<mail.length;)if(mail[i].at<=t){const {to,h,m}=mail.splice(i,1)[0];if(players.includes(to)&&to.online)to.house.take(h,m)}else i++;
        seats.forEach((name,i)=>{if(name!==null)played[i]=t});
        for(const p of players){if(!p.online)continue;p.house.frame(dt);p.antics.frame(dt);drive(p,input(p),dt);check(p,post,lag[1])}
        if(post.each)post.each()
      }
    }};
  return post
}
// The controls of main.js in short.
function drive(p,q,dt){
  const {s,hero}=p,cat=hero==='cat'||hero==='red';
  settleTimers(s,dt);
  if(q){p.route=[];p.antics.call()}
  const stick=q;
  for(let k=0;k<2;k++){
    while(p.route.length&&gap(p.route[0],s.p)<.058)p.route.shift();
    q=stick;if(!q&&p.route.length){const b=p.route[0],d=gap(b,s.p);q={x:(b.x-s.p.x)/d,z:(b.z-s.p.z)/d}}
    const x=q?q.x:0,z=q?q.z:0,n=Math.min(1,Math.hypot(x,z)),ox=s.p.x,oz=s.p.z;s.speed=n;
    if(n>.015)s.heading+=Math.atan2(Math.sin(Math.atan2(x,z)-s.heading),Math.cos(Math.atan2(x,z)-s.heading))*(1-Math.exp(-21*dt/2));
    leapStep(s,s.p,dt/2,cat);const l=Math.max(1,Math.hypot(x,z)),w=dt/2*driveScale(s,cat)*paces[hero];
    s.floor=nav.move(s.p,x/l*w,z/l*w);settle(s,s.p);
    if(Math.hypot(s.p.x-ox,s.p.z-oz)<2e-5&&!s.air)s.speed=0
  }
}
function check(p,post,late){
  // Winter and Ryzhik do not live here: a cat is at home only while somebody plays him. A word that was
  // still on its way when his player went may bring him back for a moment, not longer.
  for(const h of ['cat','red'])if(h!==p.hero&&p.house.here(h)&&!p.house.crew.taken(h)){const ago=post.t-post.played[heroes.indexOf(h)];assert(ago<late+.6,p.hero+' has '+h+' at home without a player for '+ago.toFixed(1)+' s')}
  // Nothing for two is offered or played on without the other half.
  const cat=p.house.here('cat')||p.house.here('red');assert.equal(p.house.paired(),cat&&p.house.here('dog'));
  if(p.house.practice()||p.hero==='dog'&&p.house.partner())assert(p.house.here(p.house.partner()),p.hero+' plays with somebody who is not there');
  for(const h of heroes){const a=p.house.body(h);for(const k of ['x','y','z','heading','pace','speed'])assert(Number.isFinite(a[k]),p.hero+' '+h+' '+k);
    // Nobody led by the game stands in a wall.
    if(h!==p.hero&&p.house.here(h)&&p.house.crew.mine(h)&&a.floor<.05)assert(nav.valid(a.x,a.z,.2),h+' stands in the furniture '+a.x.toFixed(2)+' '+a.z.toFixed(2))}
  assert(p.house.present().length<=4)
}
const put=(p,x,z,h=0)=>{Object.assign(p.s.p,{x,z,y:.018});p.s.heading=h;p.route=[]};
const place=(p,h,x,z,k=0)=>{if(h===p.hero)put(p,x,z,k);else Object.assign(p.house.body(h),{x,z,heading:k})};

// ---- The places are where one can stand, and the way of a guest is free
for(const r in posts)for(const [x,z] of posts[r]){assert(nav.valid(x,z,.3),r+' '+x+' '+z);assert(nav.path({x:0,z:2.5},[{x,z}]).length,'no way to '+r);for(const [a,b,w] of doors)assert(Math.hypot(Math.max(0,Math.abs(x-a)-w/2),z-b)>.7,'a post in the door: '+r)}
for(const h of heroes)assert(nav.valid(mats[h][0],mats[h][1],.253),h);
// ---- Alone: Lili and the girl live here, a cat is there only if I am one. One comes along, nobody
// stands in a door
for(const h of heroes){
  const f=flat(),p=f.join(h,'Я');f.run(2);
  const cat=h==='cat'||h==='red',mate=h==='dog'?'girl':'dog';
  assert.deepEqual(p.house.present(),heroes.filter(q=>q==='girl'||q==='dog'||q===h),h+' '+p.house.present());
  assert(p.house.here(mate));assert.equal(p.sizes.length,0,'alone nobody has to hear of it');
  assert.equal(p.house.practice(),cat);assert.equal(p.house.paired(),cat);assert.equal(p.house.partner(),h==='dog'?'':'dog');assert.equal(p.s.other,p.house.body(mate));
  assert(gap(p.house.body(mate),p.s.p)<1.4,mate+' does not come along with '+h);
  // Through the flat and back, to every room. The follower comes after, the third one stays in the big rooms.
  let stood=0,all=0;const third=cat?'girl':'';
  f.each=()=>{if(!third)return;all++;const a=p.house.body(third);if(a.speed<.05&&doors.some(([x,z,w])=>Math.abs(a.x-x)<w/2&&Math.abs(a.z-z)<.45))stood++};
  for(const [x,z] of [[0,-2.7],[4.4,-1.5],[4.4,-5.6],[8.2,-3.2],[4.475,2.5],[2.5,2.5],[0,3.5]]){p.route=nav.path(p.s.p,[{x,z}]);f.run(9);assert(gap(p.s.p,{x,z})<.3,h+' does not reach '+x+' '+z)}
  f.each=null;assert(!third||stood<all*.02,third+' stands in a door '+stood+' of '+all)
}
// An old iPad draws a girl nobody plays only as the second one: for Lili, or she would be alone here.
for(const h of heroes){const f=flat(),p=f.join(h,'Я',{light:true});f.run(3);assert.equal(p.house.here('girl'),h==='girl'||h==='dog',h);assert.equal(p.house.present().length,2,h+' on an old iPad: '+p.house.present())}
// ---- Four come one after another: owners, places, names
{
  const f=flat(),a=f.join('dog','Л',{skew:3});f.run(3);
  assert(!a.house.here('cat')&&a.house.here('girl'));const was={...a.house.body('girl')};
  const b=f.join('girl','Т',{skew:-40});f.run(1.5);
  assert.deepEqual(heroes.map(a.house.crew.owner),['girl','dog','dog','girl']);assert.deepEqual(heroes.map(b.house.crew.owner),['girl','dog','dog','girl']);
  assert.deepEqual(a.house.present(),['girl','dog']);assert.deepEqual(b.house.present(),['girl','dog']);assert(was.out);
  assert(b.log.some(q=>q[0]==='come'&&q[1]==='dog')&&a.log.some(q=>q[0]==='come'&&q[1]==='girl'));
  const c=f.join('cat','В',{skew:12}),d=f.join('red','Р');f.run(2);
  for(const p of f.players){assert.deepEqual(heroes.map(p.house.crew.owner),heroes);assert.deepEqual(p.house.present(),heroes)}
  // On four mats, and what one does is what the others see.
  for(const p of f.players)for(const q of f.players)if(p!==q)assert(gap(p.s.p,q.s.p)>.33,p.hero+' stands in '+q.hero+' '+gap(p.s.p,q.s.p).toFixed(2));
  const goal={girl:[4.4,-1.2],dog:[0,-2.8],cat:[8.2,-3],red:[5.4,.9]};for(const p of f.players)p.route=nav.path(p.s.p,[{x:goal[p.hero][0],z:goal[p.hero][1]}]);
  let worst=0;f.each=()=>{for(const p of f.players)for(const q of f.players)worst=Math.max(worst,gap(p.house.body(q.hero),q.s.p))};f.run(9);f.each=null;
  assert(worst<1.2,'seen '+worst.toFixed(2)+' m away');
  for(const p of f.players)for(const q of f.players)assert(gap(p.house.body(q.hero),q.s.p)<.05,p.hero+' sees '+q.hero+' somewhere else');
  // A cat on the sofa is on the sofa for everybody.
  put(c,1.1,-2.4,Math.PI/2);f.run(.5);prepareJump(c.s,true);f.run(1.4,p=>p===c?{x:1,z:0}:null);f.run(.5);assert(c.s.p.y>.5&&Math.abs(d.house.body('cat').y-c.s.p.y)<.02&&!d.house.body('cat').air,'he floats '+c.s.p.y);
  console.log('Four at home: seen at most',worst.toFixed(2),'m behind, message',Math.max(...f.players.map(p=>Math.max(...p.sizes))),'bytes');
  // Lili goes out into the yard: she is not at home any more, her player is.
  f.outdoors(a);for(let i=0;i<8;i++){f.run(.5);a.call()}
  for(const p of f.players){assert(!p.house.here('dog')&&!p.house.present().includes('dog'),p.hero+' still sees Lili at home');assert(p.log.some(q=>q[0]==='inside'&&q[1]==='dog'))}
  // Ryzhik's player leaves the game: nobody leads him at home, he lives in the yard.
  f.leave(d);f.run(1.5);for(const p of f.players)assert(!p.house.here('red'));
  // The girl's connection breaks: after a moment she goes on without her player, and takes over again.
  b.online=false;const at={...b.s.p};f.run(6);assert(c.house.here('girl')&&c.house.crew.mine('girl'),'she vanishes');b.online=true;f.run(2);assert(!c.house.crew.mine('girl')&&gap(c.house.body('girl'),b.s.p)<.1&&gap(at,b.s.p)<.6);
  f.leave(b);f.run(2);assert.deepEqual(c.house.present(),['girl','cat'],'with one seat out in the yard a free friend stays: '+c.house.present())
}
// ---- The toys for two: Lili and one cat hear each other fully, the others only look on
{
  const f=flat(),a=f.join('dog','Л'),b=f.join('cat','В'),c=f.join('red','Р'),d=f.join('girl','Т');f.run(2);
  assert.equal(a.house.partner(),'cat');assert(!a.house.practice()&&!b.house.practice());for(const p of f.players)p.fun.length=0;
  a.pack={c:1,paper:[4,200,0],toy:[6,1,2,300,1,2],wash:[3,1,2,0]};f.run(.6);
  const last=p=>p.fun.filter(q=>q!=='reset'&&q[0].paper).pop();
  assert.deepEqual(last(b),[{c:1,paper:[4,200,0],toy:[6,1,2,300,1,2],wash:[3,1,2,0]},false]);
  // All who are not Lili have her for a partner: they see her in the tub.
  assert.deepEqual(last(d)[0].wash,[3,1,2,0]);a.pack=null;for(const p of f.players)p.fun.length=0;
  c.pack={c:1,toy:[8,2,1,100,0,1],wash:[3,1,2,0]};f.run(.6);const seen=a.fun.filter(q=>q!=='reset'&&q[0].toy).pop();
  assert(seen&&seen[1]&&seen[0].toy[5]===0&&!seen[0].wash,'the second cat pulls Lili into his game');
  // Winter goes: Ryzhik is her partner now, and the toys begin anew.
  a.fun.length=0;f.leave(b);f.run(1.5);assert.equal(a.house.partner(),'red');assert(a.fun.includes('reset'));
  // Ryzhik goes as well: no cat, no other half. What was going on ends, the girl's taps at the tub count alone.
  a.fun.length=0;f.leave(c);f.run(1.5);assert.equal(a.house.partner(),'');assert(!a.house.paired()&&!a.house.practice()&&a.fun.includes('reset'));assert.deepEqual(a.house.present(),['girl','dog']);
  // A cat comes in again: at once it is as before, and nothing Lili is just doing alone is broken off.
  a.fun.length=0;const e=f.join('cat','В');f.run(.6);assert.equal(a.house.partner(),'cat');assert(a.house.paired()&&!a.fun.includes('reset'));
  // His line is cut. For the few seconds until his place is free the game leads him, then he is gone.
  e.online=false;f.run(3);assert(a.house.here('cat')&&!a.house.practice());f.run(3);assert(a.house.here('cat')&&a.house.practice(),'he keeps his body while his place is his');
  assert(a.half,'whoever goes ends the bath, the bubbles and the roll of Lili as well');
  f.leave(e);f.run(.2);assert(!a.house.here('cat')&&!a.house.practice(),'Winter stays without a player')
}
// ---- It is my own line that is broken: the list still has his name and nobody tells me that he has gone.
// He goes on for as long as his place would be kept, not for the whole evening. And when the line is back, so is he.
for(const me of ['dog','girl']){
  const f=flat(),a=f.join(me,'Я'),b=f.join('cat','В');f.run(2);b.online=false;f.run(12);assert(a.house.here('cat'),'he goes too early');
  f.run(18);assert(!a.house.here('cat')&&!a.house.paired()&&!a.house.practice()&&a.house.crew.taken('cat'),me+': Winter stays for ever when the line is broken');
  b.online=true;f.run(1.5);assert(a.house.here('cat')&&a.house.crew.here('cat')&&gap(a.house.body('cat'),b.s.p)<.1,me+': he does not come back')
}
// ---- I am Winter and play with a Lili led by the game. Somebody sits down on her place and walks in the
// yard with her: what we have played ends, no button of it is left. She comes in: at once we are two again.
{
  const f=flat(),c=f.join('cat','В');f.run(2);assert(c.house.paired()&&c.house.practice());c.fun.length=0;
  const a=f.join('dog','Л');f.outdoors(a);for(let i=0;i<4;i++){f.run(.4);a.call()}
  assert(!c.house.here('dog')&&!c.house.paired()&&c.fun.includes('reset')&&!c.half,'the game with Lili goes on without her');
  c.fun.length=0;for(let i=0;i<6;i++){f.run(.4);a.call()}assert(!c.fun.includes('reset'),'the toys begin anew again and again')
}
// ---- The girl comes along with Lili, and into the bathroom too when Lili is to be washed. At the tub
// she stands before it and looks into it, and she does not leap onto the sofa.
{
  const seats=[null,'Я',null,null];let t=10,bath=false;
  const s={mode:'chase',stroll:true,p:{x:0,y:.018,z:2.5},heading:Math.PI,speed:0,room:'hall',activity:0,floor:.018};resetJump(s);
  const log=[],house=makeHousehold({s,nav,hero:'dog',seats,send(){},random,now:()=>t,emit:(n,d)=>log.push([n,d.hero]),bathing:()=>bath,music:()=>bath?{x:2.24,z:2.91}:{x:.96,z:-2.71}});Object.assign(s.p,{x:house.start.x,z:house.start.z});
  const run=(sec,f)=>{for(let i=0;i<sec*30;i++){t+=1/30;house.frame(1/30);if(f)f()}},g=house.body('girl');
  s.p.x=0;s.p.z=-2.2;run(5);assert(gap(g,s.p)<1.5);assert(gap(g,{x:.96,z:-2.71})>.1,'she goes to the place of the cat at the guitar');
  s.air=true;s.v=2;let high=0,glad=0;run(.4,()=>{high=Math.max(high,g.y);glad=Math.max(glad,g.cheer)});s.air=false;s.v=0;assert(high<.1&&!g.windup&&glad>.8,'she leaps '+high);
  house.call('dog');run(1.2);assert(log.some(q=>q[0]==='answer'&&q[1]==='girl'),'she does not answer');
  s.p.x=2.71;s.p.z=2.83;s.heading=0;bath=true;run(9);assert(gap(g,{x:2.24,z:2.91})<.09&&Math.abs(Math.atan2(Math.sin(g.heading),Math.cos(g.heading)))<.2,'she is not at the tub '+g.x.toFixed(2)+' '+g.z.toFixed(2)+' '+g.heading.toFixed(2));
  bath=false;s.p.x=0;s.p.z=-2.2;run(8);assert(gap(g,s.p)<1.6,'she stays at the tub')
}
// ---- The basket of the toys is put down where she stands just now: she steps out of it.
{
  const seats=[null,'Я',null,null],basket={x:.91,z:-3.54};let t=10,there=false,wet=0;
  for(const [x,z,k] of [[1.05,-2.6,-2.4],[.3,-3.2,1.6],[.2,-4.2,.6],[1,-4.4,0]]){
    there=false;const s={mode:'chase',stroll:true,p:{x:0,y:.018,z:2.5},heading:k,speed:0,room:'lounge',activity:0,floor:.018};resetJump(s);
    const house=makeHousehold({s,nav,hero:'dog',seats,send(){},random,now:()=>t,eyes:()=>({x:s.p.x-Math.sin(k)*1.6,z:s.p.z-Math.cos(k)*1.6}),occupied:(x,z)=>there&&Math.hypot(x-basket.x,z-basket.z)<.75}),g=house.body('girl');
    const run=(sec,f)=>{for(let i=0;i<sec*30;i++){t+=1/30;house.frame(1/30);if(f)f()}};Object.assign(s.p,{x,z});run(5);Object.assign(g,basket);run(.1);there=true;run(2.5);run(2,()=>{if(gap(g,basket)<.38)wet++});assert(gap(g,s.p)<2.3)
  }
  assert.equal(wet,0,'the girl stands in the basket')
}
// ---- Every pair, every prank: the button, the way to the friend, the same film for both
const seen={};
for(const one of heroes)for(const two of heroes){
  if(one===two)continue;
  for(const live of [true,false]){
    if(!live&&(two==='red'||two==='cat'))continue;
    const f=flat(),a=f.join(one,'А'),b=live?f.join(two,'Б',{skew:7}):null;f.run(2);
    assert(a.house.here(two),two+' is not at home for '+one);
    const names=new Set();
    for(let i=0;i<15&&names.size<(live?7:3);i++){
      // The third one is sent away, or there would only be hugs for all.
      for(const p of f.players)for(const h of heroes)if(h!==one&&h!==two&&p.house.here(h)&&p.house.crew.mine(h))place(p,h,8,-4.6);
      place(a,one,-.4,-2.9);place(b||a,two,-.4,-1.9,i%5===3?0:Math.PI);f.run(.45);
      const o=a.antics.offer();if(!o||o.to!==two){f.run(.4);continue}
      assert(!['ball'].includes(o.id),'snowballs indoors');names.add(o.id);seen[o.id]=(seen[o.id]||0)+1;assert(a.antics.use(),o.id);
      let both=0;f.each=()=>{if(a.antics.antics.acting(one)&&(!b||b.antics.antics.acting(one)===a.antics.antics.acting(one)))both++};
      f.run(length[o.id]+1.9);f.each=null;
      assert(o.id==='bow'?a.antics.antics.bow()===two:both>6,one+' '+o.id+' '+two+': not seen '+both)
    }
    assert(names.size>=(live?4:2),one+'→'+two+(live?'':' (free)')+' '+[...names])
  }
}
for(const k of ['sniff','lick','five','hug','carry','belly','rub','tail','shake','boo','bow'])assert(seen[k],k+' is never offered at home');
// Hugs for all four, and one of them leaves in the middle.
{
  const f=flat(),p=heroes.map(h=>f.join(h,h));f.run(2);const near=()=>[[-.4,-3.2,0],[-.4,-2.2,Math.PI],[.2,-2.7,-1.5],[-1,-2.7,1.5]].forEach(([x,z,k],i)=>put(p[i],x,z,k));
  let ok=false;for(let i=0;i<8&&!ok;i++){near();f.run(.4);const o=p[1].antics.offer();ok=!!o&&o.id==='heap';p[1].antics.use();f.run(ok?1.5:5.5)}
  assert(ok,'no hugs for all');for(const q of p)assert.equal(heroes.filter(h=>q.antics.antics.acting(h)==='heap').length,4,q.hero);
  f.leave(p[0]);f.run(4);assert(f.players.every(q=>heroes.every(h=>q.antics.antics.acting(h)!=='heap')))
}
// ---- Four children press everything, come and go, with a bad connection
{
  let total=0;
  for(const lag of [[.02,.08],[.05,.45]])for(let round=0;round<3;round++){
    const f=flat({lag}),free=heroes.slice(),wild=new Map();
    const steer=p=>{let w=wild.get(p);if(!w||(w.t-=1/30)<0)wild.set(p,w={t:.3+random()*2,go:random()<.35?null:{x:random()*2-1,z:random()*2-1}});return w.go};
    for(let i=0;i<900;i++){
      f.run(1/10,steer);total++;
      const p=f.players[Math.floor(random()*f.players.length)],k=random();
      if(!p||free.length&&k<.03){const h=free.splice(Math.floor(random()*free.length),1)[0];if(h)f.join(h,'И'+i,{skew:random()*9});continue}
      if(k<.25)p.antics.use();else if(k<.35){if(p.hero!=='girl')prepareJump(p.s,p.hero!=='dog')}else if(k<.37&&f.players.length>1){f.leave(p);free.push(p.hero)}
      else if(k<.42)p.house.tell(p.hero==='dog'?'bark':p.hero==='girl'?'wave':'meow');else if(k<.45){const to=heroes[Math.floor(random()*4)];if(p.house.here(to))p.route=nav.path(p.s.p,[p.house.body(to)])}
    }
    f.run(4);
    for(const p of f.players)for(const q of f.players){assert(p.house.here(q.hero),p.hero+' does not see '+q.hero);const e=gap(p.house.body(q.hero),q.s.p);assert(e<.3,p.hero+' sees '+q.hero+' '+e.toFixed(2)+' m off')}
    // The free ones are led once, and the same for all.
    for(const h of heroes)if(!f.players.some(p=>p.hero===h)){const set=new Set(f.players.map(p=>p.house.here(h)));assert.equal(set.size,1,h+' is at home only for some');assert(!((h==='red'||h==='cat')&&set.has(true)),h+' stays without a player')}
  }
  console.log('Random play of four at home:',total,'steps')
}
// ---- Whoever the game leads stands beside my hero, not between him and the lens, and not in him
for(const hero of heroes){
  const seats=[null,null,null,null];seats[heroes.indexOf(hero)]='Я';let t=10;
  const s={mode:'chase',stroll:true,p:{x:0,y:.018,z:2.5},heading:Math.PI,speed:0,room:'hall',activity:0,floor:.018},eye={x:0,z:5};resetJump(s);
  const house=makeHousehold({s,nav,hero,seats,send(){},random,now:()=>t,eyes:()=>eye});Object.assign(s.p,{x:house.start.x,z:house.start.z});
  const goals=[[0,-2.7],[-1.5,-4],[1.5,-1],[4.4,-1.5],[5,-3.8],[8.2,-3.2],[7.2,-2.2],[-1.6,-1.2],[0,2.6],[3.2,-1.2]],dt=1/30,within={},far=Math.PI*2;
  let yaw=0,route=[],pause=0,all=0,behind=0,still=0,seen=0,run=0,longest=0,stood=0,deep=0;
  for(let i=0;i<30*240;i++){
    t+=dt;house.frame(dt);
    if(!route.length&&(pause-=dt)<0){const [x,z]=goals[Math.floor(random()*goals.length)];route=nav.path(s.p,[{x,z}]);pause=1.5+random()*4}
    while(route.length&&gap(route[0],s.p)<.06)route.shift();
    const p=route[0];s.speed=p?1:0;stood=p?0:stood+dt;
    if(p){const w=Math.atan2(p.x-s.p.x,p.z-s.p.z),d=gap(p,s.p),k=Math.min(d,dt*paces[hero]*.85);s.heading+=Math.atan2(Math.sin(w-s.heading),Math.cos(w-s.heading))*.5;s.floor=nav.move(s.p,(p.x-s.p.x)/d*k,(p.z-s.p.z)/d*k)}
    // The usual lens: it turns behind his back while he walks, and slowly when he stands.
    const back=Math.PI-s.heading-yaw;yaw+=Math.atan2(Math.sin(back),Math.cos(back))*(p?.12:.03);
    const dx=-Math.sin(yaw%far),dz=Math.cos(yaw%far),room=nav.cameraSpace(s.p,dx,dz,2.42,.48);eye.x=s.p.x+dx*room;eye.z=s.p.z+dz*room;
    const own=house.body(hero),others=heroes.filter(h=>h!==hero&&house.here(h)),hid=others.some(h=>covers(eye,own,house.body(h)));
    all++;if(hid)behind++;if(stood>1){still++;if(hid)seen++}run=hid?run+dt:0;longest=Math.max(longest,run);
    for(const h of others)for(const q of heroes)if(q!==h&&house.here(q)){const k=h+q,b=between(house.body(h),house.body(q));within[k]=b<-.08?(within[k]||0)+dt:0;deep=Math.max(deep,within[k])}
  }
  assert(behind<all*.36,hero+' is hidden for '+(100*behind/all).toFixed(0)+' % of the walk');assert(seen<still*.12,hero+' is hidden while he stands: '+(100*seen/still).toFixed(0)+' %');
  assert(longest<4.5,hero+' is hidden for '+longest.toFixed(1)+' s on end');assert(deep<1.6,'somebody stands in somebody for '+deep.toFixed(1)+' s, '+hero+' is played');
  console.log('Somebody before the lens of the',hero+':',(100*behind/all).toFixed(0)+' % of the time, standing',(100*seen/still).toFixed(0)+' %, at most',longest.toFixed(1),'s')
}
// ---- One word for whoever comes home, by his name; who changes his hero has not come
{
  const f=flat(),a=f.join('girl','Соня');f.run(3);const b=f.join('dog','Папа',{skew:5});f.run(3);
  const said=()=>a.log.filter(q=>q[0]==='hello').map(q=>q[2]);let q=said();assert.equal(q.length,1);assert(q[0].name==='Папа'&&q[0].hero==='dog'&&!q[0].was&&!q[0].inside);
  // Lili's player sits down on Winter's place: the seat of Lili is empty in the same list.
  a.log.length=0;f.seats[heroes.indexOf('dog')]=null;b.house.close();f.players.splice(f.players.indexOf(b),1);f.join('cat','Папа',{skew:5});f.run(3);q=said();assert.equal(q.length,1);
  assert(q[0].hero==='cat'&&q[0].was==='dog','he is somebody else, he has not come: '+JSON.stringify(q[0]))
}
// ---- The girl walks through the whole flat at random and never sticks in a door
{
  const f=flat(),g=f.join('girl','Т');f.run(2);const rooms=[[0,3.6],[0,-2.7],[4.4,-1.4],[3.3,-5.8],[5,-5.8],[7.6,-2.2],[8.2,-4.4],[2.5,2.5],[4.5,2.5],[9.4,.9]];let ways=0;
  for(let i=0;i<60;i++){const [x,z]=rooms[Math.floor(random()*rooms.length)],way=nav.path(g.s.p,[{x,z}]);let l=0,q=g.s.p;for(const p of way){l+=gap(p,q);q=p}g.route=way;f.run(l/1.7+1.2);assert(gap(g.s.p,{x,z})<.35,'stuck at '+g.s.p.x.toFixed(2)+' '+g.s.p.z.toFixed(2)+' on the way to '+x+' '+z);ways++}
  // With the stick too: straight at the door, a hand's breadth beside the middle.
  for(const [x,z,w] of doors)for(const off of [-.18,0,.18])for(const dir of [-1,1]){put(g,x+off,z-dir*.75);if(!nav.valid(g.s.p.x,g.s.p.z,.252))continue;f.run(1,()=>({x:0,z:dir}));assert((g.s.p.z-z)*dir>.4,'she does not get through the door '+x+' '+z+' '+off)}
  console.log(ways,'ways of the girl through the flat')
}
// ---- Her lens: never in a wall, nothing before it, head and feet in the picture
{
  const lens=makeLens(floor),walls=floor.filter(b=>b.wall||b.h>1.3);let n=0,films=0,hidden=0,outside=0;
  const cut=(a,b)=>{const dx=b.x-a.x||1e-9,dy=b.y-a.y,dz=b.z-a.z||1e-9;
    for(const w of walls){const x0=(w.x0-a.x)/dx,x1=(w.x1-a.x)/dx,z0=(w.z0-a.z)/dz,z1=(w.z1-a.z)/dz,t=Math.max(Math.min(x0,x1),Math.min(z0,z1),0),e=Math.min(Math.max(x0,x1),Math.max(z0,z1),1);if(t<=e&&(w.wall||Math.min(a.y+dy*t,a.y+dy*e)<w.h))return 'the wall of '+w.id}
    for(const w of beams){const t=(w.z-a.z)/dz;if(t>=0&&t<=1&&Math.abs(a.x+dx*t-w.x)<w.w/2&&a.y+dy*t>2.2)return 'the beam over a door'}return ''};
  for(const portrait of [false,true])for(let x=-2.7;x<10.1;x+=.17)for(let z=-6.75;z<5.2;z+=.17){
    if(!nav.valid(x,z,.253))continue;
    for(let i=0;i<20;i++)for(const tilt of [0,.5]){
      const yaw=i*Math.PI/10,e=lens.girl({x,y:.018,z},yaw,tilt,portrait,1,Math.PI-yaw,0,true),at=x.toFixed(2)+' '+z.toFixed(2)+' '+i;n++;
      const bad=cut(e,{x,y:1.3,z})||cut(e,{x,y:.75,z});assert(!bad,bad+' stands before the lens at '+at);assert(e.y<2.4&&e.y>1.2,'height '+e.y+' at '+at);
      if(tilt)continue;
      const f=[e.tx-e.x,e.ty-e.y,e.tz-e.z],l=Math.hypot(...f);
      for(const h of [1.42,.8,.03]){const v=[x-e.x,h-e.y,z-e.z],deg=Math.acos((f[0]*v[0]+f[1]*v[1]+f[2]*v[2])/l/Math.hypot(...v))*180/Math.PI;assert(deg<e.fov/2,'she is cut off at '+at+' '+h)}
    }
  }
  // With her back to a wall, a window or a cupboard she turns, and the lens does not look at her crown.
  let crowns=0,places=0;
  for(let x=-2.7;x<10;x+=.5)for(let z=-6.7;z<5;z+=.5){
    if(!nav.valid(x,z,.253))continue;
    for(let i=0;i<8;i++){
      const own=makeLens(floor),s={yaw:i*Math.PI/4,p:{x,y:.018,z},speed:0,heading:0};let e;for(let k=0;k<75;k++)e=own.girl(s.p,s.yaw,0,true,1/30,Math.PI-s.yaw,s.speed,k===0,k?s:undefined);
      places++;if(Math.hypot(e.x-x,e.z-z)<.7)crowns++;const bad=cut(e,{x,y:1.3,z});assert(!bad,bad+' before the lens that has gone round at '+x.toFixed(2)+' '+z.toFixed(2)+' '+i)
    }
  }
  assert(crowns<places*.005,'only her crown is seen in '+crowns+' of '+places);
  // Two nose to nose, everywhere: the lens stays in the room.
  for(let i=0;i<4000;i++){const x=-2.6+random()*12.6,z=-6.7+random()*11.8,k=random()*6.28,v={x:x+Math.sin(k)*.66,z:z+Math.cos(k)*.66,id:i+1,tall:i&1};if(!nav.valid(x,z,.253)||!nav.clear({x,z},v))continue;
    lens.reset();const aspect=i&2?.46:1.33,e=lens.pair({x,y:.018,z},v,aspect,9,{x,z:z+1}),at=x.toFixed(2)+' '+z.toFixed(2)+' '+k.toFixed(2);const bad=cut(e,{x:e.tx,y:e.ty,z:e.tz});assert(!bad,bad+' before the two at '+at);n++;films++;
    if(cut(e,{x,y:.4,z})||cut(e,{x:v.x,y:.4,z:v.z}))hidden++;
    // Both in the picture: the angle to the side against half its width.
    const f=[e.tx-e.x,e.ty-e.y,e.tz-e.z],l=Math.hypot(...f),half=Math.tan(e.fov*Math.PI/360)*aspect,r=[-f[2],0,f[0]],rl=Math.hypot(...r)||1;
    for(const q of [{x,z},v]){const w=[q.x-e.x,.4-e.y,q.z-e.z],deep=(w[0]*f[0]+w[1]*f[1]+w[2]*f[2])/l,side=Math.abs(w[0]*r[0]+w[2]*r[2])/rl;if(!(deep>0&&side/deep<half))outside++}}
  assert(hidden<films*.01&&outside<films*.02,hidden+' hidden, '+outside+' outside of '+films);
  console.log('Lens:',n,'pictures, of two in a prank',films,'—',hidden,'with one behind a wall,',outside,'with one outside')
}
assert.equal(signs.indexOf('antic'),21,'the numbers go over the network');
console.log('PASS · four at home: one owner each, coming and going, toys, pranks of every pair, no door blocked, no wall before the lens')
