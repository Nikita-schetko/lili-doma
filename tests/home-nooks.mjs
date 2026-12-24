// Hiding places at home, without a page and without a network: the films from the first to the
// last frame, the lens, one to four players whose messages come late, twice or never, two for
// one place, who finds whom, the friends of the game, everybody pressing everything; the walk
// for two and Lili alone. Whatever happens, all stand on the floor in a free place in the end.
import assert from 'node:assert/strict';
import * as T from 'three';
import {navigation} from '../src/navigation.js';
import {resetJump,settle,leapStep,driveScale,settleTimers,prepareJump} from '../src/leap.js';
import {makeHousehold,paces} from '../src/home-crew.js';
import {makeHomeAntics} from '../src/home-antics.js';
import {makeHomeNooks} from '../src/home-nooks.js';
import {nooks} from '../src/nooks-list.js';
import {nooksA} from '../src/nooks-a.js';
import {plop,tug} from '../src/nook-acts.js';
import {gameIcons} from '../src/yard/game-icons.js';
import {heroes,signs} from '../src/yard/crew.js';
import {calm,plain} from '../src/yard/antics.js';
import {blocks} from './home-floor.mjs';

const floor=blocks(),nav=navigation(floor),{hypot,abs,sin,cos,PI}=Math,gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
let seed=+process.env.SEED||77;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const val=(v,h)=>typeof v==='function'?v(h):v;

// ---- The list: numbers go over the network, places where one can stand
assert.deepEqual(nooks.slice(0,2).map(n=>n.id),['sofa','bed'],'the number of a nook must never change');
assert.equal(signs.indexOf('nook'),29,'the numbers go over the network');
assert.equal(new Set(nooks.map(n=>n.id)).size,nooks.length);
for(const n of nooks){
  assert(n.label.length<=16,n.label);assert(gameIcons.includes('id="antic-'+n.icon+'"'),'no picture '+n.icon);
  n.spots.forEach((p,i)=>{assert(nav.valid(p.x,p.z,.252),n.id+' spot '+i);assert(nav.path({x:0,z:2.5},[p]).length,'no way to '+n.id);for(let j=0;j<i;j++)assert(gap(p,n.spots[j])>.4,n.id)});
  assert((n.look||[]).filter(([x,z])=>nav.valid(x,z,.26)).length>=2,n.id+': no place to look for him in vain')
}

// ---- Every film: no jump between two frames, on his feet before and after
{
  const o={},f={},q={time:0};
  const pose=(n,h,phase,t,more={})=>{
    Object.assign(o,calm,{touch:[]});Object.assign(f,plain);const p=n.spots[0];
    Object.assign(q,{h,girl:h==='girl',dog:h==='dog',red:h==='red',cat:h==='cat'||h==='red',phase,t,T:phase==='stay'?1:val(n.time[phase],h),slot:0,two:false,mate:'',peek:0,wig:0,stir:0,knock:0,near:0,crowd:0,found:0,x:p.x,z:p.z,heading:p.h,cats:{},tail:null,lift:0,rattle:0,toes:0},more);
    n.pose(q,o,f);for(const k in o)if(typeof calm[k]==='number')assert(Number.isFinite(o[k]),n.id+' '+h+' '+phase+' o.'+k);for(const k in f)assert(Number.isFinite(f[k]),n.id+' '+h+' '+phase+' f.'+k);
    return {f:o.f,side:o.side,y:o.y,yaw:o.yaw,pitch:o.pitch}
  };
  for(const n of nooks)for(const h of n.who||heroes){
    const a=pose(n,h,'in',0),b=pose(n,h,'out',val(n.time.out,h));
    for(const k of ['f','side','y','pitch'])assert(abs(a[k])<.03&&abs(b[k])<.03,n.id+' '+h+' '+k+' '+a[k]+' '+b[k]);
    assert(abs(a.yaw)<.03&&abs(abs(b.yaw)-PI)<.06,n.id+' '+h+' yaw '+a.yaw+' '+b.yaw);
    let last=a,most=0;const see=c=>{const d=hypot(c.f-last.f,c.side-last.side,c.y-last.y);most=Math.max(most,d);assert(d<.16,n.id+' '+h+' '+q.phase+' '+q.t.toFixed(2)+' jumps '+d.toFixed(2));last=c};
    for(let t=0;t<=val(n.time.in,h);t+=1/60){q.time+=1/60;see(pose(n,h,'in',t))}
    for(let i=0;i<200;i++){q.time+=1/60;see(pose(n,h,'stay',i/60))}
    for(let t=0;t<=val(n.time.out,h);t+=1/60){q.time+=1/60;see(pose(n,h,'out',t))}
    // He looks out and draws back: fast, but only where nobody sees it.
    for(let i=0;i<=60;i++)pose(n,h,'stay',i/60,{peek:i/60,mate:i&1?'girl':'dog',two:true,stir:1,knock:.5,near:1});
    for(let i=0;i<8;i++)assert(n.grab(q).every(Number.isFinite))
  }
}

// ---- The lens is never in a wall, a cupboard or under a deck, whoever is inside
{
  const walls=floor.filter(b=>b.wall||b.h>1.05);
  const free=(x,y,z,d=.05)=>!walls.some(b=>x>b.x0-d&&x<b.x1+d&&z>b.z0-d&&z<b.z1+d&&(b.wall||b.h>y-.1));
  for(const n of nooks)for(const h of n.who||heroes)for(const wide of [true,false])for(const crowd of [0,.5,1])for(const peek of [0,.5,1])for(const mate of ['','girl','dog'])for(let slot=0;slot<n.spots.length;slot++)for(const [phase,t] of [['in',0],['in',1],['stay',3],['out',.3],['out',1.6]]){
    const a=n.shot({h,girl:h==='girl',dog:h==='dog',phase,t,T:2,crowd,peek:phase==='stay'?peek:0,mate,two:!!mate,slot,near:0,wig:0,stir:0,how:-1,x:n.spots[slot].x,z:n.spots[slot].z},wide),name=n.id+' '+h+' '+phase+(wide?' wide':' tall');
    assert(a.length===7&&a.every(Number.isFinite),name);assert(a[1]>.3&&a[1]<2.2&&a[6]>=34&&a[6]<=74,name);assert(free(a[0],a[1],a[2]),name+' in the wall '+a.slice(0,3).map(v=>v.toFixed(2)));
    // To where it looks there is no wall either.
    for(let i=1;i<9;i++)assert(free(a[0]+(a[3]-a[0])*i/10,a[1]+(a[4]-a[1])*i/10,a[2]+(a[5]-a[2])*i/10,0),name+' looks at a wall')
  }
}

// ---- Living room, hall, balcony: who has come out stands in the picture from top to toe, and the
// curtain hangs beside him, not through him, until he is behind it and before he comes out again
{
  const tall={girl:1.32,dog:.84,cat:.58,red:.58},cam=new T.PerspectiveCamera(),V=new T.Vector3();
  for(const n of nooksA)for(const h of heroes)for(const [w,l] of [[1024,768],[390,844],[844,390]]){
    const p=n.spots[0],t=val(n.time.out,h),a=n.shot({h,girl:h==='girl',dog:h==='dog',phase:'out',t,T:t,crowd:0,peek:0,mate:'',two:false,slot:0,near:0,wig:0,stir:0,how:-1,x:p.x,z:p.z},w>l);
    // What lens() in nook-parts.js adds for whoever is on his feet again.
    const k=h==='girl'?1:w/l>1.7?.62:.35;a[0]-=.10*k;a[1]+=.30*k;a[2]-=.06*k;a[4]+=.34*k;a[6]+=8*k;
    cam.fov=a[6];cam.aspect=w/l;cam.updateProjectionMatrix();cam.position.set(a[0],a[1],a[2]);cam.lookAt(a[3],a[4],a[5]);cam.updateMatrixWorld();
    for(const y of [.06,tall[h]]){V.set(p.x,y,p.z).project(cam);assert(V.z<1&&abs(V.x)<.97&&abs(V.y)<1.02,n.id+' '+h+' '+w+'x'+l+' is cut at '+y+': '+V.x.toFixed(2)+' '+V.y.toFixed(2))}
  }
  const c=nooksA.filter(n=>n.id==='curtain')[0],o={},f={};
  for(const h of heroes)for(const slot of [0,1])for(const phase of ['in','out'])for(let t=0;t<val(c.time[phase],h);t+=.02){
    Object.assign(o,calm,{touch:[]});Object.assign(f,plain);const s=c.spots[slot],q={h,girl:h==='girl',dog:h==='dog',red:h==='red',cat:h==='cat'||h==='red',phase,t,T:9,slot,two:false,mate:'',peek:0,wig:0,stir:0,knock:0,near:0,crowd:0,found:0,k:1,time:t,x:s.x,z:s.z,heading:s.h,cats:{}};
    c.pose(q,o,f);if(!(q.veil>.03))continue;
    const x=s.x-o.side,z=s.z-o.f,half=h==='girl'?.12:.09;
    if(phase==='in'?t<.5:z>-4.96)assert(q.b<x-half||q.a>x+half,'the curtain hangs through '+h+' '+slot+' '+phase+' '+t.toFixed(2)+': '+[q.a,q.b,x].map(v=>v.toFixed(2)))
  }
}

// ---- The flat for up to four, as in home-four.mjs, with the nooks as main.js has them
const world=()=>({scene:new T.Scene(),camera:new T.PerspectiveCamera(),lightDevice:false,project:()=>({x:0,y:0,front:false,far:1}),sees:()=>true});
function nookOf(p,practice=()=>true){
  const {s}=p;
  p.nooks=s.nooks=makeHomeNooks({s,world:p.world,nav,antics:p.antics,show(o){p.button=o},play(){},sound:{},go(q){p.route=nav.path(s.p,[q]);if(p.route.length)p.route.push({x:q.x,z:q.z});p.nooks.free()},stop(){p.route=[];s.speed=0},
    busy:()=>!!p.busy,paused:()=>!!p.paused,practice,random})
}
function flat({lag=[.03,.12],loss=0,twice=0}={}){
  let t=50;const seats=[null,null,null,null],players=[],mail=[];
  const post={players,seats,
    join(hero,name,skew=0){
      const i=heroes.indexOf(hero);assert.equal(seats[i],null,hero+' is taken');seats[i]=name;
      const s={mode:'chase',stroll:true,p:{x:0,y:.018,z:2.5},heading:PI,speed:0,room:'hall',activity:0,floor:.018,bark:0},p={hero,name,s,route:[],online:true,button:null,world:world(),seen:[]};
      resetJump(s);
      const send=m=>{
        const text=JSON.stringify({t:'m',...m});assert(text.length<1000&&!text.includes('null'),text);
        assert(m.b.length<=4&&m.b.every(r=>r.length<=18&&r.every(v=>Number.isFinite(v)&&abs(v)<=1e6)),text);
        assert(!m.e||m.e.length<=8&&m.e.every(r=>r.length<=10&&r.every(Number.isFinite)),text);
        if(!p.online)return false;
        for(const q of players)if(q!==p&&q.online)for(let n=random()<twice?2:1;n--;)if(random()>=loss){const at=Math.max(q.last||0,t+lag[0]+random()*(lag[1]-lag[0]));q.last=at;mail.push({at,to:q,h:i,m:JSON.parse(text)})}
        return true
      };
      p.house=s.house=makeHousehold({s,nav,hero,seats,send,random,now:()=>t+skew,emit(){},
        hear:(h,n,v)=>{if(n==='antic')p.antics.hear(v);if(n==='nook'){p.seen.push(v);p.nooks.hear(v)}},held:a=>s.nooks&&s.nooks.held(a)?2:!!s.antics&&s.antics.held(a),
        toys:{pack:m=>m,receive(){},reset(){}}});
      Object.assign(s.p,{x:p.house.start.x,z:p.house.start.z});
      p.antics=makeHomeAntics({s,nav,world:p.world,show:(o,c)=>p.nooks.button(o,c),play(){},flash(){},glass(){},model:()=>null,go(q){p.route=nav.path(s.p,[q]).concat([{x:q.x,z:q.z}])},stop(){p.route=[];s.speed=0},
        busy:()=>!!p.busy||s.air||p.nooks.busy()||p.nooks.coming(),say(){}});
      nookOf(p);p.nooks.rules.soon(1e6);
      p.antics.open(p.house);players.push(p);for(const q of players)q.house.seats(seats);
      return p
    },
    leave(p){seats[heroes.indexOf(p.hero)]=null;p.house.close();p.nooks.reset();players.splice(players.indexOf(p),1);for(const q of players)q.house.seats(seats)},
    run(seconds,input=()=>null,dt=1/30){
      for(let n=Math.round(seconds/dt);n--;){
        t+=dt;
        for(let i=0;i<mail.length;)if(mail[i].at<=t){const {to,h,m}=mail.splice(i,1)[0];if(players.includes(to)&&to.online)to.house.take(h,m)}else i++;
        for(const p of players){if(!p.online)continue;p.house.frame(dt);p.antics.frame(dt);p.nooks.tick(dt);drive(p,input(p),dt);check(p)}
        if(post.each)post.each()
      }
    }};
  return post
}
// The controls of main.js in short.
const room=p=>p.x>6.25&&p.z<-1.36?'playroom':p.x<2.6&&p.z<0&&p.x>-2.6?'lounge':p.x>2.6&&p.x<6.25&&p.z<-4.9?'balcony':p.x>2.6&&p.z<0?'kitchen':p.x>1.34&&p.x<3.66&&p.z>1.85?'bath':p.x>1.325?'passage':'hall',may=(n,h)=>!nooks[n].who||nooks[n].who.includes(h);
function drive(p,q,dt){
  const {s,hero}=p,cat=hero==='cat'||hero==='red';settleTimers(s,dt);s.room=room(s.p);s.bark=Math.max(0,s.bark-dt*3);
  for(let k=0;k<2;k++){
    const h=dt/2;
    if(p.nooks.steer(q?q.x:0,q?q.z:0,h)){s.speed=0;p.route=[];continue}
    if(q&&(q.x||q.z)){p.route=[];p.antics.call();p.nooks.call()}
    while(p.route.length&&gap(p.route[0],s.p)<.03)p.route.shift();
    let g=q;if((!g||!g.x&&!g.z)&&p.route.length){const b=p.route[0],d=gap(b,s.p);g={x:(b.x-s.p.x)/d,z:(b.z-s.p.z)/d}}
    const x=g?g.x:0,z=g?g.z:0,n=Math.min(1,hypot(x,z)),l=Math.max(1,hypot(x,z)),w=Math.min(h*driveScale(s,cat)*(paces[hero]),p.route.length&&!(q&&(q.x||q.z))?gap(p.route[0],s.p):9);
    s.speed=n;if(n>.015)s.heading+=Math.atan2(sin(Math.atan2(x,z)-s.heading),cos(Math.atan2(x,z)-s.heading))*(1-Math.exp(-21*h));
    leapStep(s,s.p,h,cat);s.floor=nav.move(s.p,x/l*w,z/l*w);settle(s,s.p)
  }
}
function check(p){
  const R=p.nooks.rules;
  for(const h of heroes){
    const a=p.house?p.house.body(h):h===p.hero||!p.pair?p.s.p:p.s.other;if(!a||p.house&&!p.house.here(h)){assert(!R.look(h)||!p.house,h+' is drawn and not here');continue}
    for(const k of ['x','y','z'])assert(Number.isFinite(a[k]),p.hero+' '+h+' '+k);
    // The picture may be under the sofa, the body never.
    if((!p.house||p.house.crew.mine(h))&&a.y<.05&&(h!==p.hero||R.act(h)))assert(nav.valid(a.x,a.z,.2),h+' stands in the furniture '+a.x.toFixed(2)+' '+a.z.toFixed(2));
    const q=R.look(h);
    if(q){for(const k in q.o)if(typeof calm[k]==='number')assert(Number.isFinite(q.o[k]),h+' o.'+k+' '+(process.env.LOUD?JSON.stringify([R.act(h),q.phase,q.t,q.how,q.n,q.k]):''));for(const k in q.f)assert(Number.isFinite(q.f[k]),h+' f.'+k);
      assert(gap(q,a)<1.3,h+' is drawn '+gap(q,a).toFixed(2)+' m from himself');
      if(R.inside(h)&&(!p.house||p.house.crew.mine(h)))assert(a.y<.05&&!a.speed||R.act(h).t<.1,h+' hovers')}
  }
}
const put=(p,x,z,h=0)=>{Object.assign(p.s.p,{x,z,y:.018});p.s.floor=.018;p.s.heading=h;p.route=[]};
const place=(p,h,x,z,k=0)=>{if(h===p.hero)put(p,x,z,k);else Object.assign(p.house.body(h),{x,z,heading:k})};
const at=(p,n,i=0,back=.25)=>{const q=nooks[n].spots[i];put(p,q.x-sin(q.h)*back,q.z-cos(q.h)*back,q.h)};
// As far from it as there is floor.
const before=(p,s,r=1.05)=>{while(!nav.valid(s.x-r*sin(s.h),s.z-r*cos(s.h),.26))r-=.05;put(p,s.x-r*sin(s.h),s.z-r*cos(s.h),s.h)};
const clean=(f,why)=>{for(const p of f.players)for(const h of heroes){assert(!p.nooks.rules.act(h),why+': '+h+' still in on the screen of '+p.hero+(process.env.LOUD?JSON.stringify([p.nooks.rules.act(h),p.house.crew.mine(h),p.house.crew.here(h)]):''));if(p.house.here(h)&&p.house.crew.mine(h)){const b=p.house.body(h);assert(b.y<.05&&nav.valid(b.x,b.z,.2)||b.y>.19&&Math.abs(b.y-b.floor)<.03,why+': '+h+' '+[b.x,b.y,b.z]);assert(!b.nook,why+' nook '+h)}}};
const away=[[.28,1.62],[-.2,2.22],[.3,2.92],[-.36,3]];
const far=(p,x,z)=>heroes.forEach((h,i)=>{if(h!==p.hero&&p.house.here(h)&&p.house.crew.mine(h))z>0?place(p,h,away[i][0],away[i][1]):place(p,h,x+(i&1)*.7,z+(i>>1)*.8)});
// Where nobody can see this nook, and where one is not far from it.
const apart=(p,n)=>nooks[n].room==='hall'?far(p,7.9,-4.4):far(p,0,3),around=(p,n)=>({lounge:()=>far(p,-2,-4.4),hall:()=>far(p,0,3),balcony:()=>far(p,4.5,-4.4)}[nooks[n].room]||(()=>far(p,7.8,-4.4)))();
for(const [x,z] of [[7.9,-4.4],[7.8,-4.4],[0,3],[-2,-4.4],[4.5,-4.4]])assert(nav.valid(x,z,.25),'a friend begins in the furniture '+x+' '+z);
const press=p=>p.nooks.press();

// ---- One player: the button, in, a wriggle, a look, the voice, a bump, out by the button
for(const hero of heroes)for(let n=0;n<nooks.length;n++)if(may(n,hero)){
  const f=flat(),p=f.join(hero,'Я'),R=p.nooks.rules;f.run(1);
  // The friends are in another room: nobody looks for him.
  f.each=()=>apart(p,n);
  at(p,n);f.run(.5);const own=nooks[n];
  assert(p.button&&p.button.icon===own.icon,hero+' gets no button at '+own.id+' '+JSON.stringify(p.button));
  const here={...p.s.p};assert(press(p));f.run(.7);assert(R.inside(hero)&&R.act(hero).phase==='in',hero+' does not go in');
  assert(gap(p.s.p,own.spots[R.act(hero).slot])<.31);assert(gap(p.s.p,here)<1);
  f.run(val(own.time.in,hero)+.1);assert.equal(R.act(hero).phase,'stay');assert(p.button&&p.button.id==='nook-out',JSON.stringify(p.button));
  // A short push is a wriggle, the second one a look out; he does not walk.
  const was={...p.s.p};let n0=0;f.run(.3,()=>({x:1,z:0}));assert(R.act(hero).stir>.3);f.run(.8);f.run(.3,()=>({x:-1,z:0}));f.run(.9);assert(R.act(hero).peek>.5,'no look out');assert(gap(was,p.s.p)<1e-6,'he walked in there');
  p.s.bark=1;if(hero==='girl')p.house.body('girl').wave=1.1;f.run(.1);assert(R.act(hero).knock>0,hero+': nobody hears the voice');
  f.run(3);assert(p.nooks.knock());assert(R.act(hero).knock>.9);f.run(.6);
  assert(R.inside(hero));assert(press(p));f.run(.05);assert(!R.inside(hero),'the button does not let him out at once');f.run(val(own.time.out,hero)+.6);
  assert(!R.act(hero)&&!p.nooks.busy());assert(gap(was,p.s.p)<.02);assert(nav.valid(p.s.p.x,p.s.p.z,.25));
  // Not at once again, that would be a trap for whoever goes on pressing.
  assert(!p.button||!/^nook-/.test(p.button.id)||p.button.prank,'the same button straight away');
  // Out by the stick: held for a second.
  f.run(2.6);R.enter(hero,n,0);f.run(3.2);assert.equal(R.act(hero).phase,'stay');f.run(1.1,()=>({x:0,z:1}));assert(!R.inside(hero),'the stick does not lead out');f.run(3);clean(f,'alone')
}
// ---- Doing nothing: he stays as long as he likes, the friends come and find him
{
  let found=0,joined=0,asked=0;const ways=new Set();
  for(let round=0;round<Math.max(14,4*nooks.length);round++){
    const f=flat(),hero=heroes[round%4],n=round%nooks.length,p=f.join(hero,'Я'),R=p.nooks.rules;f.run(1);at(p,n);around(p,n);f.run(.4);press(p);
    let first=0,sec=0,by='',mate=false;f.each=()=>{sec+=1/30;const s=heroes.map(h=>R.script(h)).filter(s=>s&&s.kind==='seek')[0];if(s&&s.wait>0)asked++;const a=R.act(hero);if(a&&a.two)mate=true;if(a&&a.phase==='found'&&!first){first=sec;by=a.by;ways.add(a.how)}};
    f.run(26);if(first){found++;assert(first>4.5&&(first<20||mate),'found after '+first.toFixed(1)+' s');assert(p.house.here(by))}
    if(mate)joined++;p.nooks.free();f.each=null;f.run(9);
    // Let everybody finish.
    for(const h of heroes)if(R.inside(h))R.leave(h);f.run(5)
  }
  assert(found>=8&&joined>=1&&joined<=9,'found '+found+', joined '+joined);assert(asked>100);assert(ways.size>=3,'one ending again and again')
}
// ---- Now and then a friend hides himself. He comes out alone, or somebody tugs
{
  let hid=0,pulled=0;
  for(const hero of ['girl','dog','cat','red']){
    const f=flat(),p=f.join(hero,'Я'),R=p.nooks.rules;f.run(1);put(p,-1.4,-2.2);f.run(3);R.soon(.5);let who='';
    f.each=()=>{const h=heroes.find(h=>h!==hero&&R.act(h)&&R.act(h).phase==='stay');if(h)who=h};f.run(14);if(!who)continue;hid++;
    f.each=null;if(R.act(who)&&R.act(who).phase==='stay'&&hero!=='red'){
      const e=R.act(who),q=nooks[e.n].spots[e.slot];put(p,q.x-.75*sin(q.h)+.1,q.z-.75*cos(q.h),q.h);f.run(.4);assert(p.button&&p.button.id==='nook-find',hero+': no button at the tail of '+who+' '+JSON.stringify(p.button));
      assert(press(p));f.run(1.6);assert(R.act(who)&&R.act(who).phase==='found'&&R.act(who).by===hero,hero+' does not get him');pulled++;f.run(9)
    }else f.run(30);
    assert(!R.act(who)||R.act(who).phase!=='stay'||f.run(25)||!R.act(who),who+' never comes out');f.run(4);clean(f,'hidden friend')
  }
  assert(hid>=3,'the friends hide '+hid);assert(pulled>=2)
}
// ---- Everybody finds everybody, on all screens the same, with every ending
for(let n=0;n<nooks.length;n++)for(let how=0;how<4;how++)for(const [a,b] of [['girl','dog'],['dog','cat'],['cat','girl'],['red','cat'],['dog','red'],['girl','red']])if(may(n,b)){
  const f=flat({lag:[.05,.2]}),p=f.join(a,'А'),q=f.join(b,'Б',-12);f.run(1);apart(p,n);apart(q,n);at(q,n);f.run(.6);assert(press(q),b+' '+n);f.run(4);
  assert(p.nooks.rules.inside(b),'the other screen does not see him go in');assert.equal(p.nooks.rules.act(b).slot,q.nooks.rules.act(b).slot);
  const s=nooks[n].spots[q.nooks.rules.act(b).slot];before(p,s);f.run(.5);
  assert(p.button&&p.button.id==='nook-find'&&p.button.to===b,a+' sees no button for '+b+JSON.stringify(p.button));
  assert(q.button&&(q.button.id==='nook-boo'),b+' cannot jump out at '+a+' '+JSON.stringify(q.button));
  assert(press(p));let both=0,film=0;f.each=()=>{const x=p.nooks.rules.act(b),y=q.nooks.rules.act(b);if(x&&y&&x.phase==='found'&&y.phase==='found'){both++;assert.equal(x.how,y.how);assert.equal(y.by,a)}if(p.antics.antics.acting(a)||q.antics.antics.acting(b))film++};
  f.run(6.5);assert(both>40,a+' and '+b+' do not see the same '+both);if(q.seen[0][3]!==1)assert(film>20,'no ending '+q.seen[0]);f.each=null;f.run(5);clean(f,'found')
}
// ---- Boo: he comes out with it
{
  const f=flat(),p=f.join('dog','А'),q=f.join('girl','Б');f.run(1);far(p,0,3);far(q,0,3);at(q,0);f.run(.6);press(q);f.run(4);put(p,.35,-3.6,1.5);f.run(1);assert.equal(q.button.id,'nook-boo');press(q);
  let film=0;f.each=()=>{if(p.antics.antics.acting('dog')&&q.antics.antics.acting('girl'))film++};f.run(4);assert(film>20,'no boo');f.each=null;f.run(5);clean(f,'boo')
}
// ---- Two at the same moment for the same place, both screens agree in the end
for(let i=0;i<10;i++)if(may(i%nooks.length,'dog')){
  const n=i%nooks.length,f=flat({lag:[.1,.35]}),p=f.join('dog','А'),q=f.join('cat','Б',5);f.run(1);apart(p,n);apart(q,n);p.nooks.rules.soon(1e6);
  const s=nooks[n].spots;put(p,s[0].x,s[0].z,s[0].h);put(q,s[0].x-.5*sin(s[0].h),s[0].z-.5*cos(s[0].h),s[0].h);p.nooks.rules.enter('dog',n,0);q.nooks.rules.enter('cat',n,0);f.run(6);
  // Room for one only: the first in the row stays, the other one is out again on both screens.
  if(s.length<2){for(const c of [p,q]){const e=c.nooks.rules.act('dog');assert(e&&e.phase==='stay','dog on the screen of '+c.hero);assert(!c.nooks.rules.act('cat'),'two of them in '+nooks[n].id)}p.nooks.free();f.run(5);clean(f,'two for one');continue}
  for(const c of [p,q])for(const h of ['dog','cat']){const e=c.nooks.rules.act(h);assert(e&&e.phase==='stay',h+' on the screen of '+c.hero+' '+(e&&e.phase))}
  assert.notEqual(p.nooks.rules.act('dog').slot,p.nooks.rules.act('cat').slot,'both in one place');assert.equal(p.nooks.rules.act('cat').slot,q.nooks.rules.act('cat').slot);
  assert(p.nooks.rules.act('dog').peek>.9&&q.nooks.rules.act('dog').peek>.9,'two inside do not look out');
  p.nooks.free();q.nooks.free();f.run(5);clean(f,'two')
}
// ---- Whoever comes later finds him inside; whoever goes in the middle takes nobody along
for(let i=0;i<16;i++){
  const f=flat({lag:[.05,.3],twice:.2}),hero=heroes[i%4],n=i%nooks.length,p=f.join(hero,'А');f.run(1);apart(p,n);at(p,n);f.run(.5);press(p);f.run(1+i*.33);
  const o=heroes[(i+1+(i>>2)%3)%4],q=f.join(o,'Б',3);f.run(1.2);if(p.nooks.rules.inside(hero))assert(q.nooks.rules.act(hero),'the newcomer does not see '+hero);
  const e=p.nooks.rules.act(hero),s=nooks[n].spots[e?e.slot:0];before(q,s,1);f.run(.5);press(q);f.run(.4+.27*i);
  if(i&1){f.leave(p);f.run(17);assert(!q.nooks.rules.act(hero)||q.house.crew.mine(hero));clean({players:[q]},'left '+i);assert(!q.nooks.rules.coming())}
  else{
    // Another portrait in the middle: the old one creeps out, the new one stands on his feet.
    f.leave(q);const h=heroes.find(x=>f.seats[heroes.indexOf(x)]===null&&x!==o)||o,r=f.join(h,'Б',3);f.run(8);p.nooks.free();r.nooks.free();f.run(16);clean(f,'portrait '+i)
  }
}
// ---- My own portrait: whoever was inside comes out in front of my eyes
{
  const f=flat(),p=f.join('dog','А');f.run(1);far(p,0,3);at(p,0);f.run(.5);press(p);f.run(4);const R=p.nooks.rules;assert(R.inside('dog'));R.reset();assert(!R.act('dog'));R.again();assert(R.act('dog')&&R.act('dog').phase!=='in');f.run(4);clean(f,'my portrait')
}
// ---- A line that breaks, messages lost and twice, four who press everything
let loudest=0;
for(const [loss,twice,secs] of [[0,0,90],[.25,.2,90],[.5,0,60]]){
  const f=flat({lag:[.03,.4],loss,twice}),ps=heroes.map((h,i)=>f.join(h,'И'+i,i*7-9));f.run(1);ps.forEach(p=>p.nooks.rules.soon(4));
  const want={};let pressed=0,inside=0,pulls=0;
  ps.forEach((p,i)=>put(p,i&2?8.6+.5*(i&1):.6,i&2?-1.9:-3.2-(i&1)*.7,i&2?0:PI/2));
  f.each=()=>{for(const p of ps)if(!p.online&&(p.back-=1/30)<0)p.online=true};
  f.run(secs,p=>{
    const w=want[p.hero]||(want[p.hero]={t:0,q:null});
    if(random()<.10&&press(p))pressed++;
    if(random()<.03){p.s.bark=1}
    if(random()<.03&&!p.nooks.knock()&&!p.s.air)prepareJump(p.s,p.s.p);
    if(random()<.05)p.nooks.tap(200,200,random()<.5);
    if(random()<.004){p.online=false;p.back=1.5+random()*2}
    if((w.t-=1/30)<0){w.t=.2+random()*1.2;const a=random()*7;w.q=random()<.7?null:{x:sin(a),z:cos(a)};if(!p.nooks.busy()&&random()<.35){const n=random()<.4?random()<.5?0:1:Math.floor(random()*nooks.length);at(p,n,Math.floor(random()*nooks[n].spots.length))}}
    for(const h of heroes){const e=p.nooks.rules.act(h);if(e){inside++;if(e.phase==='found')pulls++}}
    return w.q
  });
  if(process.env.LOUD)console.log(loss,{pressed,inside,pulls});loudest=Math.max(loudest,pulls);assert(pressed>12&&inside>900,'too quiet: '+[pressed,inside,pulls]);
  for(const p of f.players)p.online=true;f.run(1.5);for(const p of f.players){p.online=true;p.nooks.rules.soon(1e6);p.nooks.free()}
  f.run(30);for(const p of f.players)p.nooks.free();f.run(5);clean(f,'everybody presses everything, loss '+loss)
}
assert(loudest>60,'nobody was found '+loudest);
// ---- The wash, a pause, the menu, another mode in the middle of any phase
let turn=0;for(const T of [.3,1.2,2.4,3.5,5])for(const way of ['busy','reset','pause','busy','reset','pause']){
  const f=flat(),p=f.join('girl','А'),n=++turn%nooks.length;f.run(1);apart(p,n);at(p,n);f.run(.5);press(p);f.run(T);
  if(way==='busy'){p.busy=true;f.run(.4);assert(!p.button,'a button during the wash');assert(!p.nooks.busy()&&!p.nooks.rules.look('girl'),'still under the blanket during the wash');f.run(4)}
  else if(way==='reset'){p.nooks.reset();assert(!p.nooks.busy()&&!p.nooks.rules.look('girl')&&!p.button);assert(nav.valid(p.s.p.x,p.s.p.z,.25));f.run(1)}
  else{p.paused=true;const e=p.nooks.rules.act('girl'),was=e&&e.t;for(let i=0;i<30;i++){p.antics.frame(0,true);p.nooks.tick(0)}assert(!p.button);assert(!e||e.t===was,'time goes on during the pause');p.paused=false;f.run(.2);p.nooks.free();f.run(5)}
  p.busy=false;clean(f,way+' '+T)
}
// ---- Called away when he is hardly in: he slides back, his picture never leaps through the room
for(const h of ['girl','dog','cat'])nooks.forEach((q,n)=>{
  if(!may(n,h))return;const f=flat(),p=f.join(h,'А');f.run(1);p.nooks.rules.soon(1e6);apart(p,n);
  for(const k of [.2,.6]){
    at(p,n,0,0);p.nooks.rules.enter(h,n,0);f.run(val(q.time.in,h)*k);const was={},now=()=>{const l=p.nooks.rules.look(h),b=p.house.body(h);if(!l){was.x=b.x;was.z=b.z;return}was.x=l.x+sin(l.heading)*l.o.f+cos(l.heading)*l.o.side;was.z=l.z+cos(l.heading)*l.o.f-sin(l.heading)*l.o.side};now();p.nooks.free();
    f.each=()=>{const x=was.x,z=was.z;now();assert(hypot(was.x-x,was.z-z)<.6,h+' leaps '+hypot(was.x-x,was.z-z).toFixed(2)+' m at '+q.id+' '+k)};f.run(.8);f.each=null;clean(f,'called away '+q.id)
  }
});
// ---- Lili, led by the game, has hidden, and the balloon or the tub waits for her: out she comes. And
// whoever the dirty paws of home-mud.js have just now, here the girl, is left alone
{
  const f=flat(),p=f.join('cat','А');f.run(1);p.nooks.rules.soon(1e6);const c=p.house.body('dog'),q=nooks[0].spots[0];put(p,-1,-2);
  Object.assign(c,{x:q.x,z:q.z,heading:q.h});p.nooks.rules.enter('dog',0,0).left=60;f.run(4);assert(p.nooks.inside('dog'));p.s.activity=1;f.run(3);assert(!p.nooks.rules.act('dog'),'Lili stays under the sofa while the balloon waits for her')
}
const met=[false,true].map(held=>{
  const f=flat(),p=f.join('dog','А');f.run(1);const c=p.house.body('girl');let n=0;
  Object.assign(c,{x:-.6,z:-2.6});if(held)p.s.mud={holds:b=>b===c};at(p,0,0,0);p.nooks.rules.enter('dog',0,0);f.each=()=>{if(p.nooks.rules.script('girl')||p.nooks.rules.act('girl'))n++};f.run(6);return n
});
assert(met[0]>20,'the girl never looks for Lili '+met[0]);assert(!met[1],'two films for one girl');
// ---- Lili alone: looking for bones, running about. In a round of chase there is nothing
for(const mode of ['free','play','chase','menu','watch']){
  const s={mode,p:{x:.75,y:.018,z:-3.98},floor:.018,heading:PI/2,speed:0,room:'lounge',activity:0,bark:0},p={hero:'dog',s,route:[],world:world(),button:null};resetJump(s);
  p.antics={on:()=>false,open(){},close(){},burst(){},antics:{acting:()=>null,hear(){}}};nookOf(p);const run=(sec,q=null)=>{for(let i=0;i<sec*30;i++){p.nooks.tick(1/30);drive(p,q,1/30);if(mode==='free'||mode==='play')check(p)}};run(.5);
  if(mode==='free'||mode==='play'){assert.equal(p.button&&p.button.id,'nook-sofa',mode);press(p);run(4);assert(p.nooks.inside('dog'));assert.equal(p.button.id,'nook-out');run(1.2,{x:1,z:0});run(3);assert(!p.nooks.busy());assert(gap(s.p,nooks[0].spots[0])<.6)}
  else{assert(!p.button,mode+' has a button');assert(!press(p));assert(!p.nooks.tap(1,1))}
}
// ---- The walk for two: one word on the line, late or lost; and with the trainer
{
  const make=hero=>{const s={mode:'chase',stroll:true,role:hero,p:{x:.75,y:.018,z:-3.98},floor:.018,heading:PI/2,speed:0,room:'lounge',activity:0,bark:0,other:{x:-1.5,y:.018,z:-1.5,heading:0,speed:0,bark:0,floor:.018}},p={hero,s,pair:true,route:[],world:world(),button:null};resetJump(s);
    p.films=0;p.antics={on:()=>p.lent,open(){p.lent=true},close(){p.lent=false},burst(){},antics:{acting:()=>null,hear(){p.films++}}};nookOf(p,()=>false);return p};
  const d=make('dog'),c=make('cat');put(c,-1,-1.5);let n=0;const line=[],swap=lost=>{for(const [a,b] of [[d,c],[c,d]]){const m={};a.nooks.pack(m);assert(!m.nook||m.nook.length===3&&m.nook.every(v=>Number.isInteger(v)&&v>=0&&v<65000),JSON.stringify(m));if(random()<lost)continue;line.push({at:n+3,b,m:JSON.parse(JSON.stringify(m)),p:{...a.s.p,heading:a.s.heading}})}while(line.length&&line[0].at<=n){const q=line.shift();Object.assign(q.b.s.other,q.p);q.b.nooks.receive(q.m)}};
  const run=(sec,lost=0)=>{for(let i=0;i<sec*30;i++){n++;for(const p of [d,c]){p.nooks.tick(1/30);drive(p,null,1/30);check(p)}if(i%3===0)swap(lost)}};
  run(1);assert(press(d));run(4,.4);assert(c.nooks.inside('dog'),'the other one does not see it');put(c,.35,-3.6,PI/2);run(.6);assert.equal(c.button&&c.button.id,'nook-find');assert(press(c));run(2);
  assert.equal(d.nooks.rules.act('dog')&&d.nooks.rules.act('dog').phase,'found');assert.equal(d.nooks.rules.act('dog').how,c.nooks.rules.act('dog').how);run(6);assert(!d.nooks.rules.act('dog')&&!c.nooks.rules.act('dog'));
  // An old tug is not a new one for whoever has just come.
  c.nooks.reset();run(1);assert(!c.nooks.rules.act('dog'));
  const t=make('dog');nookOf(t,()=>true);at(t,0);t.s.p.x=.75;Object.assign(t.s.other,{x:-1.6,z:-3});let seen=0,both=0;const go=sec=>{for(let i=0;i<sec*30;i++){t.nooks.tick(1/30);drive(t,null,1/30);check(t);const e=t.nooks.rules.act('dog');if(e&&e.phase==='found')seen++;if(e&&e.two)both++}};go(.5);assert(press(t));go(22);assert(seen>20||both>20,'the trainer does not look for Lili');const m={};t.nooks.pack(m);assert(!m.nook||!m.nook[1],'the trainer sends');go(6)
}
assert(plop<tug);
console.log('PASS · nooks: '+nooks.length+' of them, every film, the lens, one to four players, finds, lost and late messages, everything pressed, two and alone');
