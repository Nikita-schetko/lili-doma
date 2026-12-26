// Children who press everything, in the yard: one to four of them on a slow line, with dice for hands. Any button that
// is offered, any card of «Во что поиграем?», a finger held too long, the stick, a leap, a finger on the ground, the
// pink button, a round called, joined, left, another hero, another season, the page shut. Every now and then a child
// lets go of everything, and then what must always hold is looked at: he stands on the ground where one can stand, no
// pose is left on him, he walks off, no game has him any more, and every button did something.
// No page, no three, no server. SEED=5 RUNS=40 SECONDS=300 SEASON=winter LOUD=1; without them half a minute.
// A fault names its seed and second: SEED=30 RUNS=1 TRACE=cat,59,64 shows that hero from second 59 to 64.
import assert from 'node:assert/strict';
import * as T from 'three';
import {post,nav,random,reseed,gap} from './yard-post.mjs';
import {makeHunt} from '../src/yard/hunt.js';
import {makePigeons} from '../src/yard/pigeons.js';
import {pigeons as spots} from '../src/yard/layout.js';
import {heroes} from '../src/yard/crew.js';

const {hypot,sin,cos,abs,min,max,floor}=Math,pick=l=>l[floor(random()*l.length)];
const first=+process.env.SEED||1,runs=+process.env.RUNS||6,seconds=+process.env.SECONDS||90,only=process.env.SEASON||'',loud=!!process.env.LOUD,step=1/24;

// ---- What goes wrong is collected: the same fault is told once, with the last things the hands did.
const faults=new Map();let run=0,clock=()=>0;
function fault(p,key,text=''){
  const q=faults.get(key);if(q){q.n++;return}
  faults.set(key,{n:1,text:'seed '+run+' at '+clock().toFixed(1)+' s, '+p.hero+': '+text+'\n      '+p.did.slice(-7).join(' · ')})
}
const last=p=>{for(let i=p.log.length-1;i>=0;i--)if(p.log[i][0]==='game')return p.log[i][1].game+':'+p.log[i][1].what;return ''};
const names=p=>p.walk.games.all.filter(g=>g.busy&&g.busy()).map(g=>g.name).join()||(p.walk.busy()?'scene '+p.walk.act:'');
const having=(p,b)=>p.walk.games.all.filter(g=>g.has&&g.has(b)).map(g=>g.name).join();
const up=p=>{const t=p.walk.tom;return (p.hero==='cat'||p.hero==='red')&&(t.on||t.den||t.arc)};

function dress(p,season){
  const w=p.dress(season);p.crew.bind(w);w.hunt=makeHunt({walk:w,nav,season,random,emit:(n,d)=>p.log.push([n,d])});w.birds=makePigeons(new T.Scene(),spots,season);w.threats=[w.dog,w.girl,w.cat];w.wt=0;w.hunt.alone=null;
  if(p.hero==='girl'||p.hero==='dog')w.who=p.hero;else{w.who='girl';w.swap('cat')}return w
}
// ---- Every frame
function always(p){
  const w=p.walk;
  if(process.env.TRACE){const [h,x,y]=process.env.TRACE.split(','),n=clock();if(n>+x&&n<+y){const b=p.crew.body(h);console.log(n.toFixed(2),p.hero,h,b.x.toFixed(2),b.z.toFixed(2),'y',b.y.toFixed(2),'sink',(b.sink||0).toFixed(2),b.air?'air':'',names(p),'has',having(p,b),last(p),p.shown?p.shown.id:'',w.act,p.did[p.did.length-1])}}
  for(const h of heroes){
    const a=p.crew.body(h);if(!a||h!==p.hero&&!p.crew.mine(h))continue;
    for(const k of ['y','tilt','bank','tumble','sink'])if(a[k]!==undefined&&!Number.isFinite(a[k]))fault(p,h+' '+k+' is no number',last(p));
    if(a.y>9||a.y<-1.5)fault(p,h+' is in the sky or under the ground',a.y.toFixed(2)+' '+last(p));
    if(abs(a.x)>90||abs(a.z)>90)fault(p,h+' has left the yard',a.x.toFixed(1)+' '+a.z.toFixed(1)+' '+last(p))
  }
}
// ---- And when a child has let go of everything
// Whoever stands, stands; and after a hop aside he has to get his breath.
const same=['statue-pose','potato-dash'];
function free(y,p){
  p.push=null;p.holding=false;p.did.push('LETS GO');let w=p.walk;w.grab(false);if(w.antics)w.antics.grab(false);if(w.games.rounds.now())w.games.rounds.quit();w.stop();
  // Free for a moment at least: what comes to him afterwards by itself, he may walk away from.
  const b=w.lead();let freed=false,own=false,had='';for(let i=0;i<16;i++){y.go(.25);if(p.walk!==w)return;had=names(p);freed=freed||!w.games.busy();own=own||!w.games.has(b)}
  if(!freed)fault(p,had+' does not let go',last(p));
  else if(!own&&!w.games.busy()&&!up(p))fault(p,having(p,b)+' still has him',last(p));
  else if(b.y>.12&&!b.air&&!up(p)&&!w.see.riding()&&!w.busy()&&!w.games.busy())fault(p,'he hangs in the air',b.y.toFixed(2)+' '+last(p));
  // What is still on him. Twice: a fright may just have come from another player, but it passes.
  const marks=()=>{const l=[];if(w.games.busy()||w.busy()||up(p)||w.see.riding()||w.games.only())return l;
    // Whoever has the big ball bounces it on his way.
    if(b.fun&&b.fun.hoop||p.shown&&/^hoop-/.test(p.shown.id))return l;
    for(const k of ['tilt','bank','tumble','sink'])if(abs(b[k]||0)>.05)l.push([k+' is left on him',b[k].toFixed(2)]);
    if(b.y>.12&&!b.air)l.push(['he walks in the air',b.y.toFixed(2)]);
    if(b.fun&&b.fun.k>.05&&b.pace>.5)l.push(['a pose is left on him',Object.keys(b.fun).filter(k=>abs(b.fun[k])>.02).map(k=>k+' '+(+b.fun[k]).toFixed(2)).join()]);
    if(!w.games.has(b)&&!nav.valid(b.x,b.z,.12))l.push(['he walks through something',b.x.toFixed(2)+' '+b.z.toFixed(2)]);return l};
  const goals=[{x:-9,z:6},{x:8,z:9},{x:0,z:14},{x:15,z:7},{x:-16,z:9}].filter(q=>nav.valid(q.x,q.z,.4)&&gap(q,b)>4),x=b.x,z=b.z;let far=0,to=pick(goals),old=[];
  for(let i=0;i<55;i++){
    if(gap(b,to)<1)to=pick(goals);const route=nav.path(b,[to],w.games.lumps()),q=route.find(q=>gap(q,b)>.25)||to,d=gap(q,b)||1;p.push={x:(q.x-b.x)/d,z:(q.z-b.z)/d};y.go(.12);if(p.walk!==w)return;far=max(far,hypot(b.x-x,b.z-z));
    if(i===20)old=marks();if(i===54)for(const [k,t] of marks())if(old.some(o=>o[0]===k))fault(p,k,t+' '+last(p))
  }
  // Into a corner? Then he tries it another way.
  for(let i=0;i<4&&far<.7;i++){p.push={x:[1,0,-1,0][i],z:[0,1,0,-1][i]};y.go(.9);if(p.walk!==w)return;far=max(far,hypot(b.x-x,b.z-z))}
  p.push=null;if(far<.7)fault(p,'he cannot walk off',far.toFixed(2)+' m from '+x.toFixed(1)+' '+z.toFixed(1)+', '+(names(p)||last(p)))
}
// ---- The hands
const sign=p=>{const w=p.walk,r=w.games.rounds.now();return [w.busy(),w.act,w.games.busy(),names(p),!!w.ordered(),r?r.id+r.players().join():'',p.shown?p.shown.id+p.shown.label:'',w.antics.acting(p.hero),w.lead().air,w.lead().windup>0,w.hunt.on,w.see.riding(),p.crew.sentGames,w.bag,w.lights,p.log.filter(([n,d])=>n!=='game'||d.game==='rounds').length].join('|')};
const looking=[],played={};
function hands(y,p){
  const w=p.walk,n=random(),did=t=>p.did.push(clock().toFixed(1)+' '+t);
  if(n<.42){
    const o=p.shown;if(!o)return;const was=p.log.length+sign(p);did('['+o.id+']');
    if(o.hold){w.grab(true);p.holding=true;p.until=clock()+pick([.05,.2,.5,.9,1.4,2.5,6])}
    // The second tap of two quick ones is swallowed, see steady.js.
    else{w.press();const twice=same.includes(o.id)||clock()-(p.tapped||-9)<.5;p.tapped=clock();if(!twice&&!(clock()-(p.tried[o.id]||-9)<4))looking.push({p,w,o,was,t:clock()});p.tried[o.id]=clock()}
  }else if(n<.52){
    if(w.car.riding())return;const list=w.games.menu().filter(c=>!c.off&&!w.games.busy()&&!w.games.only()&&(!c.id.startsWith('round:')||random()<.35)),c=list.length&&pick(list);if(!c)return;did('card '+c.id);
    if(c.go)c.go();else if(c.at)w.send(c.at,c.then)
  }else if(n<.66){const a=random()*6.28,k=pick([1,1,.5]);p.push={x:sin(a)*k,z:cos(a)*k};p.till=clock()+pick([.1,.4,1,3])
    // Children go where something is.
    const g=random()<.5&&pick(w.games.menu().filter(c=>c.at));if(g){const b=w.lead(),d=gap(b,g.at)||1;p.push={x:(g.at.x-b.x)/d,z:(g.at.z-b.z)/d};p.till=clock()+4}did('stick')}
  else if(n<.73){w.hop();did('jump')}
  else if(n<.76){did('voice');w.games.voice(p.hero)}
  else if(n<.86){const b=w.lead(),q={x:b.x+random()*8-4,z:b.z+random()*8-4};
    if(w.games.busy()){did('floor');if(!w.games.tap(q,()=>1e9)){w.stop();w.send(q)}}
    else{const l=w.games.things().filter(q=>gap(q,b)<9);if(l.length&&random()<.6){did('finger on a thing');pick(l).tap()}else{did('floor');w.send(q)}}}
  else if(n<.885){if(w.games.rounds.now()){did('leaves the round');w.games.rounds.quit()}}
  else if(n<.915){if(w.games.rounds.open()){did('joins');w.games.rounds.join()}}
  else if(n<.96){did('pink');if(random()<.7)w.antics.press();else{w.antics.grab(true);y.go(.4);if(p.walk===w)w.antics.grab(false)}}
  else if(n<.97&&w.car.riding()){did('stops the car');w.car.release()}
}
function play(n){
  run=n;reseed(n*7919+13);for(let i=0;i<20;i++)random();
  const season=only||(n%2?'summer':'winter'),y=post({season,lag:pick([[.02,.08],[.05,.4],[.1,1]])}),many=1+floor(n/2)%4,order=heroes.slice().sort(()=>random()-.5);clock=()=>y.t-100;let now=season;
  y.go=s=>y.run(max(step,s),p=>p.push&&!p.holding?p.push:null,step);
  y.each=()=>{for(const p of y.players){const w=p.walk;w.wt+=step;p.shown=w.button();for(const g of w.games.all)if(g.busy&&g.busy())played[g.name]=(played[g.name]||0)+step;w.games.gauge();w.games.view();w.view();for(const h of heroes)w.antics.look(h);always(p)}};
  const come=(hero,name)=>{const p=y.join(hero,name);Object.assign(p,{did:[],tried:{},push:null});dress(p,now);return p};
  for(let i=0;i<many;i++)come(order[i],'P'+i);
  // They do not stand on one spot in the beginning.
  y.go(1.5);let next=12+random()*18,wake=0;
  const end=y.t+seconds;while(y.t<end){
    for(const p of y.players.slice()){
      if(p.holding&&clock()>p.until){p.holding=false;p.walk.grab(false)}
      if(p.push&&clock()>p.till)p.push=null;
      if(random()<.45&&y.players.includes(p))hands(y,p)
    }
    y.go(.2);
    for(let i=0;i<looking.length;){const q=looking[i],age=clock()-q.t;if(!y.players.includes(q.p)||q.p.walk!==q.w||age<0){looking.splice(i,1);continue}
      if(q.p.log.length+sign(q.p)!==q.was){looking.splice(i,1);continue}if(age<1.4){i++;continue}looking.splice(i,1);fault(q.p,'the button «'+(q.o.label||q.o.id)+'» does nothing',q.o.id)}
    if((next-=.2)<0){
      next=12+random()*18;const p=pick(y.players),k=random();
      if(k<.15){const free1=heroes.filter(h=>!y.players.some(q=>q.hero===h));if(free1.length){const h=pick(free1);p.did.push('BECOMES '+h);p.push=null;y.move(p,h)}}
      else if(k<.27){p.did.push('GOES');const {hero,name,did}=p;p.walk.stop();y.leave(p);y.go(random()*8);const all=heroes.filter(h=>!y.players.some(q=>q.hero===h)),q=come(random()<.6&&all.includes(hero)?hero:pick(all),name);q.did=did}
      else if(k<.34&&!only){now=now==='summer'?'winter':'summer';y.season=now;for(const q of y.players){q.did.push('NOW IT IS '+now);q.walk.stop();q.push=null;q.holding=false;dress(q,now)}}
      else free(y,p)
    }
  }
  for(const p of y.players.slice())free(y,p);
  for(const p of y.players){p.push=null;if(p.walk.games.rounds.now())p.walk.games.rounds.quit();p.walk.stop()}y.go(40);
  for(const p of y.players){
    if(p.walk.games.rounds.now())fault(p,'a round without anybody in it goes on',p.walk.games.rounds.now().name+' '+p.walk.games.rounds.now().key);
    for(const q of y.players)if(q!==p){const a=p.crew.body(q.hero),b=q.walk.lead();if(p.walk.games.has(a)&&!q.walk.games.has(b))fault(p,having(p,a)+' has somebody else for ever',q.hero+' '+last(q));if(gap(a,b)>.7||abs(a.y-b.y)>.35)fault(p,'he is seen elsewhere',q.hero+' '+gap(a,b).toFixed(2)+' m, '+(a.y-b.y).toFixed(2)+' higher '+last(q))}
  }
}
const began=Date.now();for(let n=first;n<first+runs;n++){try{play(n)}catch(e){console.error('seed '+n+' at '+clock().toFixed(1));throw e}if(loud)console.log('seed '+n+' '+((Date.now()-began)/1000).toFixed(0)+' s, faults '+faults.size)}
if(loud)console.log('seconds in a game: '+Object.keys(played).map(k=>k+' '+played[k].toFixed(0)).join(', '));
for(const [k,q] of faults)console.log('  · '+k+' ×'+q.n+'\n    '+q.text);
assert.equal(faults.size,0,'the yard does not bear wild hands');
console.log('PASS · wild hands in the yard: '+runs+' × '+seconds+' s, one to four players, both seasons, all games at once')
