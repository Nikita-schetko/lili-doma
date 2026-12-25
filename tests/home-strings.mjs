// The guitar one can play (src/home/strings*.js) without a page. First the notes: every tune twice, once as it is
// written there and once as steps of the scale written down here on their own; bars, keys, chords, the one place on
// the neck for every note, and how high the plucked string really sounds. Then playing: the slide, the chord, the
// ear, learning, the foot, by heart, a tune of one's own, paws. Then several flats with a slow post and lost words:
// two on one guitar, both grab it, a player who vanishes, another hero, another game in the middle. SEED=5.
import assert from 'node:assert/strict';
import {navigation} from '../src/navigation.js';
import {resetJump,settle,leapStep,driveScale,settleTimers} from '../src/leap.js';
import {makeHousehold,paces} from '../src/home-crew.js';
import {makeHomeGames} from '../src/home/games.js';
import {makeStrings,stringsMedals,clean,spots,modes,pictures,LEAD,BASS,EAR} from '../src/home/strings.js';
import {tunes,read,open,names,pitch,place,sound,code,string,fret,hertz,chords,harmony,under} from '../src/home/strings-tunes.js';
import {pluck,rate,stringsGaps,stringsRecipes} from '../src/home/strings-sound.js';
import {stringsIcons} from '../src/home/strings-icons.js';
import {roomAt} from '../src/world.js';
import {heroes} from '../src/yard/crew.js';
import {blocks} from './home-floor.mjs';
const nav=navigation(blocks()),{hypot,abs,round,floor}=Math,gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),roomOf=p=>{const r=roomAt(p.x,p.z);return r?r.id:''};
let seed=+process.env.SEED||31;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);

// ---- The strings: E4 B3 G3 D3 A2 E2, and the way back from a note to the only place for it.
assert.deepEqual(open,['E4','B3','G3','D3','A2','E2'].map(pitch));assert.deepEqual(names,['Ми','Си','Соль','Ре','Ля','Ми']);assert.equal(pitch('A4'),69);assert.equal(hertz(69),440);
for(let c=0;c<24;c++){assert.equal(sound(c),open[string(c)]+fret(c));assert.equal(place(sound(c)),c,'two places for one note');assert.equal(code(string(c),fret(c)),c)}
assert.equal(place(pitch('F#3')),-1);assert.equal(place(pitch('A4')),-1);

// ---- Every tune once more, from the memory of a singer and not of a guitar: the step of the scale (1 is the
// keynote, `,` an octave lower), a dot after it: half as long again, `-`: twice, `_`: half, `=`: four times. In quarters.
const sung={
  geese:{key:'G3',minor:false,text:'4_ 3_ 2_ 1_ 5 5 4_ 3_ 2_ 1_ 5 5 4_ 6_ 6_ 4_ 3_ 5_ 5_ 3_ 2_ 3_ 4_ 2_ 1 1 4_ 6_ 6_ 4_ 3_ 5_ 5_ 3_ 2_ 3_ 4_ 2_ 1 1'},
  bells:{key:'C4',minor:false,text:'3 3 3- 3 3 3- 3 5 1. 2_ 3= 4 4 4. 4_ 4 3 3 3_ 3_ 3 2 2 3 2- 5- 3 3 3- 3 3 3- 3 5 1. 2_ 3= 4 4 4. 4_ 4 3 3 3_ 3_ 5 5 4 2 1='},
  birch:{key:'A3',minor:true,text:'5_ 5_ 5_ 5_ 4 3_ 3_ 2 1 5_ 5_ 7_ 5_ 4_ 4_ 3_ 3_ 2 1 2 3 4 3_ 3_ 2 1 2 3 4 3_ 3_ 2 1'},
  joy:{key:'C4',minor:false,text:'3 3 4 5 5 4 3 2 1 1 2 3 3. 2_ 2- 3 3 4 5 5 4 3 2 1 1 2 3 2. 1_ 1- 2 2 3 1 2 3_ 4_ 3 1 2 3_ 4_ 3 2 1 2 5,- 3 3 4 5 5 4 3 2 1 1 2 3 2. 1_ 1-'},
  jacques:{key:'G3',minor:false,text:'1 2 3 1 1 2 3 1 3 4 5- 3 4 5- 5_ 6_ 5_ 4_ 3 1 5_ 6_ 5_ 4_ 3 1 1 5, 1- 1 5, 1-'},
  star:{key:'G3',minor:false,text:'1 1 5 5 6 6 5- 4 4 3 3 2 2 1- 5 5 4 4 3 3 2- 5 5 4 4 3 3 2- 1 1 5 5 6 6 5- 4 4 3 3 2 2 1-'}
};
const major=[0,2,4,5,7,9,11],minor=[0,2,3,5,7,8,10];
function song({key,minor:m,text}){
  return text.split(' ').map(w=>{const q=/^([1-7])(,?)([_.=-]?)$/.exec(w);assert(q,w);return {p:pitch(key)+(m?minor:major)[q[1]-1]-(q[2]?12:0),len:{'':2,_:1,'.':3,'-':4,'=':8}[q[3]]}})
}
assert.equal(new Set(tunes.map(t=>t.id)).size,tunes.length);
for(const t of tunes){
  const bars=t.bars.split('|'),names=t.chords.split('|'),r=read(t);
  assert.equal(bars.length,names.length,t.id+': a chord for every bar');
  bars.forEach((b,i)=>assert.equal(b.trim().split(/\s+/).reduce((n,w)=>n+(+w.split(':')[1]||1),0),t.meter,t.id+' bar '+(i+1)+' has the wrong length'));
  assert.equal(r.length,bars.length*t.meter);let at=0;for(const n of r.notes){assert.equal(n.at,at);at+=n.len}
  const scale=t.tones.split(' ').map(n=>pitch(n+'4')%12);
  for(const n of r.notes){assert(n.c>=0&&n.c<24,t.id+': no place on the neck');assert.equal(open[string(n.c)]+fret(n.c),n.p,t.id+': the place sounds another note');assert(fret(n.c)<=3);assert(scale.includes(n.p%12),t.id+': '+n.p+' is not in the key')}
  if(sung[t.id])assert.deepEqual(r.notes.map(n=>[n.p,n.len]),song(sung[t.id]).map(n=>[n.p,n.len]),t.id+' is sung in another way');
  // The bass: its open string belongs to the chord, and the melody agrees with the chord where it changes.
  for(const b of r.bass){const tones=harmony[b.name][0];assert(tones.includes(open[b.s]%12),t.id+': wrong bass for '+b.name);const n=r.notes.find(n=>n.at<=b.at&&n.at+n.len>b.at);assert(tones.includes(n.p%12),t.id+': '+n.p+' against '+b.name+' at '+b.at)}
  assert.equal(under(r.bass,0),0);assert.equal(under(r.bass,r.length),r.bass.length-1);
  if(t.part){const s=read(t,false);assert.equal(s.notes[0].at,0);assert.equal(s.length,(t.part[1]-t.part[0])*t.meter)}
  assert(stringsIcons.includes('id="strings-'+t.id+'-icon"'),t.id+' has no picture');assert(t.bpm>60&&t.bpm<125)
}
// The picking: thumb, first, middle, ring finger on a string of its own, and only notes of the chord.
{
  const t=tunes.find(t=>t.id==='fingers'),r=read(t);assert.equal(t.right,'pima');const row={Am:'Am',Dm:'Dm',E:'E'};
  for(const n of r.notes){const b=r.bass[under(r.bass,n.at)],k=n.at%4,ch=chords.find(c=>c.id===row[b.name]);assert.equal(ch.frets[string(n.c)],fret(n.c),'another hand than that of '+b.name);
    if(k)assert.equal(string(n.c),3-k,'i, m, a have strings 3, 2 and 1');else assert.equal(string(n.c),b.s,'the thumb plays the root')}
}
// The four chords: only their own notes, all of them, the lowest string is the root, no finger in two places.
for(const c of chords){
  const tones=harmony[c.id][0],got=c.frets.map((f,s)=>f<0?null:(open[s]+f)%12).filter(v=>v!==null);assert(got.every(p=>tones.includes(p)),c.id);assert(tones.every(p=>got.includes(p)),c.id+' lacks a note');
  const low=c.frets.map((f,s)=>f<0?-1:s).reduce((a,b)=>Math.max(a,b));assert.equal((open[low]+c.frets[low])%12,tones[0],c.id+': the root is not below');
  const used=c.hand.filter(Boolean);assert.equal(new Set(used).size,used.length);c.frets.forEach((f,s)=>assert.equal(f>0,c.hand[s]>0,c.id))
}

// ---- The sound, measured: how long is one swing of the string? The second way to check the pitch.
function measure(a,near){
  const o=2400,n=8000,like=l=>{let s=0;for(let i=o;i<o+n;i++)s+=a[i]*a[i+l];return s};let p=0,best=-1e9;
  for(let l=floor(rate/near*.55);l<=rate/near*1.9;l++){const s=like(l);if(s>best){best=s;p=l}}
  for(let k=2;p*k<4000;k*=2){let top=-1e9,at=0;const c=round(p*k),r={};for(let l=c-Math.min(k,round(p*.3))-2;l<=c+Math.min(k,round(p*.3))+2;l++){r[l]=like(l);if(r[l]>top){top=r[l];at=l}}
    const x=r[at-1],y=r[at+1],d=x===undefined||y===undefined?0:(x-y)/(2*(x-2*top+y))||0;p=(at+d)/k}
  return rate/p
}
for(let c=0;c<24;c++){
  const want=hertz(sound(c)),a=pluck(want);let top=0,early=0,late=0;for(let i=0;i<a.length;i++){assert(Number.isFinite(a[i]));top=Math.max(top,abs(a[i]))}for(let i=0;i<4800;i++){early+=a[i]*a[i];late+=a[36000+i]**2}
  const cents=1200*Math.log2(measure(a,want)/want);assert(abs(cents)<4,names[string(c)]+' '+fret(c)+' is '+cents.toFixed(1)+' cents out of tune');
  assert(top<=.91&&top>.8);assert(late<early*.1&&late>0,'it neither rings nor dies away')
}
{
  let made=0;const fine=(...v)=>{made++;assert(v.every(n=>Number.isFinite(n)&&n>0),v)},kitchen={tone:(t,h,d,g)=>fine(t,h,d,g),puff:(t,h,d,g)=>fine(t,h,d,g),chime:(t,h,d,g)=>fine(t,h,d,g),sample(t,data,r,g){fine(t,r,g);assert(data.length>1e4);return (at,soft)=>fine(at,soft)}};
  const all=stringsRecipes(kitchen);assert.deepEqual(Object.keys(all).sort(),Object.keys(stringsGaps).sort());for(const id in all)for(let i=0;i<24;i++)all[id](1,1,{note:i});assert(made>200);stringsRecipes(Object.assign({},kitchen,{sample:null}))['strings-pluck'](1,1,{note:3});
  for(const m of stringsMedals)assert(stringsIcons.includes('id="'+m.icon+'-icon"'),m.icon);for(const p of pictures)assert(stringsIcons.includes('id="strings-p-'+p+'-icon"'),p)
}
// What the browser gives back may be rubbish.
assert.deepEqual(clean(null),{flip:false,learned:{},own:[]});assert.deepEqual(clean({own:[{pic:99,notes:[[0,3],[5,77],[3,2],['x',1],[9,23]]},{notes:7},null],learned:{joy:1,evil:1},flip:1}),{flip:true,learned:{joy:1},own:[{pic:0,notes:[[0,3],[3,2],[9,23]]}]});

// ---- The page in short, as in home-games.mjs
const saved=()=>{let v=null;return {read:()=>v,write(x){v=JSON.parse(JSON.stringify(x))}}};
const other=({w})=>{const g={};return {g,round:{title:'Беготня',icon:'heart',words:'',min:2,max:4,bots:true,phases:[['run',6]],begin(){g.on=1},end(){g.on=0},awards:()=>[]}}};
function person(s){
  const p={s,route:[],events:[],stick:null,busy:false,earned:0,memory:saved(),best:{}};
  const body=h=>p.house?p.house.here(h)?p.house.body(h):null:h==='dog'?p.solo:null,me=()=>p.house?p.house.hero:'dog';
  const host={me,body,nav,here:h=>p.house?p.house.here(h):h==='dog',live:h=>p.house?h===me()||p.house.crew.here(h):h==='dog',mine:h=>p.house?h===me()||p.house.crew.mine(h):h==='dog',
    other:h=>p.busy&&h===me(),free:()=>!p.busy,room:()=>roomOf(s.p),roomOf,go(q){p.route=nav.path(s.p,[q]).concat([{x:q.x,z:q.z}])},halt(){p.route=[];s.speed=0},film:()=>false};
  const games=[['rounds',()=>({})],['strings',o=>makeStrings(Object.assign({memory:p.memory},o))],['other',other]];
  p.play=()=>{p.games=makeHomeGames({host,random,games,emit:d=>p.events.push(d),tickets:{ready:false,asks:()=>false,can:()=>true,take:()=>true,back(){},earn(n){p.earned+=n},fee(id,then){then();return true}},
    pro:{open:()=>false,grant:()=>false,best:id=>p.best[id],record(id,v){if(!(p.best[id]>=v))p.best[id]=v;return true}},
    tell:(...v)=>{assert(v.length<=9&&v.every(n=>Number.isFinite(n)&&abs(n)<1e6),v);p.told=(p.told||0)+1;if(p.house)p.house.tell('game',...v)}});s.games={holds:p.games.holds,fit:p.games.fit};p.g=p.games.find('strings');p.rounds=p.games.rounds};
  p.drive=dt=>{
    const cat=/cat|red/.test(me()),q=p.stick;settleTimers(s,dt);
    for(let k=0;k<2;k++){
      p.games.tick(dt/2,{x:q?q.x:0,z:q?q.z:0,a:0,f:0});
      if(p.games.steer(0,q?1:0,dt/2)){p.route=[];continue}
      if(q){p.route=[];p.games.call()}
      while(p.route.length&&gap(p.route[0],s.p)<.03)p.route.shift();
      let v=q;if(!v&&p.route.length){const b=p.route[0],d=gap(b,s.p);v={x:(b.x-s.p.x)/d,z:(b.z-s.p.z)/d}}
      const x=v?v.x:0,z=v?v.z:0,n=Math.min(1,hypot(x,z)),ox=s.p.x,oz=s.p.z;s.speed=n;if(n>.015)s.heading=Math.atan2(x,z);
      leapStep(s,s.p,dt/2,cat);const w=dt/2*driveScale(s,cat)*paces[me()]*p.games.speed();s.floor=nav.move(s.p,x*w,z*w);settle(s,s.p);
      if(hypot(s.p.x-ox,s.p.z-oz)<2e-5&&!s.air)s.speed=0
    }
    const f=s.fun;if(f)for(const n in f)assert(Number.isFinite(f[n]),'the pose has no number for '+n)
  };
  p.count=(what,f=()=>true)=>p.events.filter(d=>d.what===what&&f(d)).length;p.medal=id=>p.count('medal',d=>d.id===id);
  return p
}
const state=(x,z)=>{const s={mode:'chase',p:{x,y:.018,z},heading:Math.PI,speed:0,room:'lounge',activity:0,floor:.018};resetJump(s);return s};
function flats({lag=[.05,.3]}={}){
  let t=50;const seats=[null,null,null,null],players=[],mail=[];
  const f={players,seats,lose:0,
    join(hero,name){
      const i=heroes.indexOf(hero);seats[i]=name;const s=state(0,-1.2),p=person(s);p.hero=hero;
      const send=m=>{assert(!m.e||m.e.length<=8&&m.e.every(r=>r.length<=10&&r.every(Number.isFinite)),JSON.stringify(m));
        if(f.lose&&random()<f.lose&&m.e)m=Object.assign({},m,{e:undefined});
        for(const q of players)if(q!==p){const at=Math.max(q.last||0,t+lag[0]+random()*(lag[1]-lag[0]));q.last=at;mail.push({at,to:q,h:i,m:JSON.parse(JSON.stringify(m))})}return true};
      p.house=makeHousehold({s,nav,hero,seats,send,random,now:()=>t,held:a=>p.games?p.games.holds(a):0,emit:(n,d)=>{if(n==='come'&&p.games)p.games.greet(d.hero)},hear:(h,n,v)=>{if(n==='game')p.games.hear(h,v)}});
      Object.assign(s.p,{x:p.house.start.x,z:p.house.start.z});p.play();players.push(p);for(const q of players)q.house.seats(seats);return p
    },
    leave(p,silent){if(silent)p.house.tell=()=>{};p.games.close();seats[heroes.indexOf(p.hero)]=null;p.house.close();players.splice(players.indexOf(p),1);for(const q of players)q.house.seats(seats)},
    run(seconds,dt=1/30){for(let n=round(seconds/dt);n--;){
      t+=dt;for(let i=0;i<mail.length;)if(mail[i].at<=t){const {to,h,m}=mail.splice(i,1)[0];if(players.includes(to))to.house.take(h,m)}else i++;
      for(const p of players){p.house.frame(dt);p.drive(dt);for(const h of heroes){const a=p.house.body(h);for(const k of ['x','y','z','heading','pace','speed'])assert(Number.isFinite(a[k]),p.hero+' '+h+' '+k);
        if(p.house.here(h)&&p.house.crew.mine(h)&&a.floor<.05&&!a.air)assert(nav.valid(a.x,a.z,.2),h+' stands in the furniture '+a.x.toFixed(2)+' '+a.z.toFixed(2))}}}}};
  return f
}
const put=(p,x,z)=>{Object.assign(p.s.p,{x,z,y:.018});p.s.floor=.018;p.s.air=false;p.route=[]};
const use=(p,id)=>{const o=p.games.action();assert(o,'no button, '+id+' was wanted');assert.equal(o.id,id);p.games.use()};
for(const q of spots)assert(nav.valid(q.rug?q.x:1.08,q.z,.252),'nobody can stand before seat '+q.z);
// Whoever plays along with the lights. `f` one step of time.
function follow(p,f,{limit=900,wrong=0}={}){let n=0;for(;n<limit&&p.g.board().task&&p.g.board().task.phase!=='done';n++){const l=p.g.light(),t=p.g.board().task;if(l&&(t.kind!==1||t.at>=t.steps[t.i].at-.05)){if(wrong-->0)p.g.touch((string(l.c)+1)%6,0);p.g.touch(string(l.c),fret(l.c));p.g.lift(string(l.c))}f(1/30)}assert(n<limit,'the tune has no end');return p.g.board().task}

// ---- Lili alone: paws, only open strings
{
  const s=state(.4,-2.4),p=person(s);p.solo={hero:'dog',get x(){return s.p.x},set x(v){s.p.x=v},get y(){return s.p.y},set y(v){s.p.y=v},get z(){return s.p.z},set z(v){s.p.z=v},get pace(){return s.speed*2.42},set pace(v){s.speed=v/2.42}};
  for(const k of ['heading','speed','air','v','windup','impact','floor','fun','quiet'])Object.defineProperty(p.solo,k,{get:()=>s[k],set(v){s[k]=v}});
  p.play();const go=(sec,dt=1/30)=>{for(let n=round(sec/dt);n--;)p.drive(dt)};go(.2);assert(p.games.menu().some(c=>c.id==='strings'));
  put(p,.9,-2.5);go(.1);use(p,'strings-take');go(3);const d=p.g.board();assert(d&&d.paws&&p.g.lead()==='dog');assert(s.p.y>.5&&gap(s.p,{x:1.84,z:-3.05})<.02,'she does not sit there');assert.equal(p.games.view()!==null,true);assert.equal(p.games.action(),null);
  assert.equal(p.g.touch(2,3),code(2,0),'a paw on a fret');go(.1);assert(p.count('pluck',e=>e.c===8&&e.mine));p.stick={x:-1,z:0};go(.5);p.stick=null;assert(p.g.on.dog,'the stick pulls her off');assert(p.games.tap({x:0,z:-2},()=>99));assert(p.g.board());
  // Every tune: one right paw, and a bar of the melody rings; all of it, in the right order.
  for(const t of tunes){
    p.g.pick(t.id,0);const before=p.events.length;follow(p,go,{limit:4000});const got=p.events.slice(before).filter(e=>e.what==='pluck'&&e.how==='song').map(e=>e.c);assert.deepEqual(got,read(t,false).notes.map(n=>n.c),t.id+': the melody over the paws');assert.equal(p.g.board().task.stars,3)
  }
  p.g.pick('bells',1);assert(follow(p,go,{limit:4000}).ok>=p.g.board().task.steps.length*.8);assert(p.g.have.learned.bells);assert.equal(p.earned,1);assert(p.count('beat')>20);p.g.pick('bells',1);follow(p,go,{limit:4000});assert.equal(p.earned,1,'one ticket for one tune');
  // The menu in the middle: nothing is left of it.
  p.games.close();go(.5);assert(s.p.y<.03&&!s.fun&&nav.valid(s.p.x,s.p.z,.2));put(p,.9,-2.5);go(.1);use(p,'strings-take');go(2);assert(p.games.jump());go(.8);assert(!p.g.board()&&!p.g.on.dog&&s.p.y<.03&&!s.fun);p.stick={x:-1,z:0};go(.5);assert(s.p.x<.6,'she cannot walk away')
}
// ---- The girl: a chord, a slide, the ear, a tune three ways, one of her own. Lili comes and listens.
{
  const f=flats(),a=f.join('girl','A');f.run(1.5);put(a,.8,-2.6);f.run(.2);use(a,'strings-take');f.run(3);const g=a.g;assert(g.board()&&!g.board().paws);assert.equal(g.lead(),'girl');
  assert.equal(g.touch(0,3),code(0,3));assert.equal(g.touch(0,0),code(0,0));assert.equal(g.touch(5,4),code(5,0),'the hole is the open string');
  let n=a.events.length;const list=()=>a.events.slice(n).filter(e=>e.what==='pluck').map(e=>sound(e.c));
  g.strum(0);f.run(.4);assert.deepEqual(list(),['A2','E3','A3','C4','E4'].map(pitch),'A minor');assert.equal(g.touch(5,4),-1);assert.equal(a.count('thud'),1);n=a.events.length;for(let s=4;s>=0;s--)g.touch(s,2,s<4);assert.deepEqual(list(),['B2','E3','A3','C4','E4'].map(pitch),'one finger is one note, a slide is the chord');
  n=a.events.length;g.strum(1);f.run(.4);assert.deepEqual(list(),['D3','A3','D4','F4'].map(pitch));n=a.events.length;g.strum(2);f.run(.4);assert.deepEqual(list(),['E2','B2','E3','G#3','B3','E4'].map(pitch));n=a.events.length;g.strum(3);f.run(.4);assert.deepEqual(list(),['C3','E3','G3','C4','E4'].map(pitch));g.strum(-1);assert.equal(g.touch(4,4),code(4,0));
  f.run(8);assert(g.on.dog&&g.on.dog.role===EAR&&a.house.body('dog').y>.5,'Lili does not listen');assert.equal(a.games.holds(a.house.body('dog')),3);
  g.mode('echo');let e=g.board().echo;assert.equal(e.list.length,2);f.run(.9);assert(g.on.dog.teach>0,'Lili does not show it');assert.equal(g.touch(0,0),null,'he shows, she waits');f.run(3);e=g.board().echo;assert.equal(e.phase,'play');
  g.touch((string(e.list[0])+1)%6,0);assert.equal(e.phase,'oops');f.run(4.5);assert(e.slow&&e.phase==='play'&&e.i===0);const first=e.list.slice();
  for(let k=2;k<=6;k++){e=g.board().echo;assert.equal(e.n,k);assert.deepEqual(e.list.slice(0,2),first,'it does not grow');for(const c of e.list){g.touch(string(c),fret(c));f.run(.1)}assert.equal(e.phase,'good');f.run(2.2+.7*(k+2))}
  assert.equal(a.medal('strings-ear'),1);assert(a.best['strings-echo']>=6);
  g.mode('tune');assert(!g.pick('joy',2),'by heart before it was learned');g.pick('joy',0);let t=follow(a,f.run,{wrong:1});assert.equal(t.steps.length,30);assert.equal(t.stars,3);assert(!g.have.learned.joy);
  // With the foot. She does not come in for a while: it waits for her, nobody loses.
  g.pick('joy',1);f.run(6);t=g.board().task;assert.equal(t.i,0);assert(t.at<=1.2,'the tune runs away');const taps=a.count('beat');f.run(2);assert.equal(a.count('beat'),taps);t=follow(a,f.run);assert(t.ok>=20&&g.have.learned.joy&&t.first);assert.equal(a.earned,1);assert.equal(a.medal('strings-tune'),1);
  g.pick('joy',2);assert.equal(g.light(),null);t=g.board().task;for(let i=0;i<3;i++)g.touch(5,1);assert(g.light(),'no help after three');for(const s of read(tunes.find(q=>q.id==='joy')).notes){g.touch(string(s.c),fret(s.c));f.run(.034)}f.run(1.5);assert.equal(t.phase,'done');assert(a.best['strings-joy']>90&&a.best['strings-joy']<100);
  // Her own: recorded, named, kept, played, learned, thrown away.
  g.record();for(const c of [0,4,9,4]){g.touch(string(c),fret(c));f.run(.5)}g.record();assert(g.board().rec.name);assert(g.keepSong(3));assert.equal(g.have.own.length,1);assert.deepEqual(a.memory.read().own[0].notes.map(q=>q[1]),[0,4,9,4]);assert(abs(a.memory.read().own[0].notes[2][0]-100)<8);
  n=a.events.length;g.playSong(0);f.run(2.5);assert.deepEqual(a.events.slice(n).filter(e=>e.how==='own').map(e=>e.c),[0,4,9,4]);assert.equal(g.board().playing,-1);assert(g.pick('own:0',0));follow(a,f.run);g.mode('own');g.record();f.run(1);g.record();assert(!g.board().rec,'an empty tune has no name');
  g.record();for(let i=0;i<32;i++){if(g.board().rec.on)g.touch(0,0);f.run(1)}assert(g.board().rec.name&&!g.board().rec.on,'half a minute is enough');g.keepSong(0);g.dropSong(0);g.dropSong(0);assert.equal(g.have.own.length,0);
  g.leave();f.run(1.5);assert(!g.on.girl&&!g.on.dog&&!g.board());for(const h of ['girl','dog'])assert(a.house.body(h).y<.05,h);const x=a.s.p.x;a.stick={x:-1,z:0};f.run(.6);a.stick=null;assert(a.s.p.x<x-.3)
}
// ---- Two on one guitar, a slow post: he hears the same notes in the same beat, his light follows her.
{
  const f=flats({lag:[.05,.5]}),a=f.join('girl','A'),b=f.join('cat','B');f.run(2);put(a,.8,-2.6);put(b,-.6,-1.6);f.run(.3);use(a,'strings-take');f.run(3);assert.equal(b.g.lead(),'girl');assert(b.house.body('girl').fun);
  put(b,.7,-2.8);f.run(.2);use(b,'strings-join');f.run(3);assert.equal(b.g.on.cat.role,BASS);assert(b.g.board()&&a.g.on.cat,'she does not see him beside her');assert.equal(b.g.light(),null);
  a.events.length=b.events.length=0;const at=[];a.g.pick('jacques',0);const hear=[];for(let i=0;i<700&&a.g.board().task.phase==='go';i++){if(i%12===0){const l=a.g.light();a.g.touch(string(l.c),fret(l.c));at.push(i)}f.run(1/30);const h=b.events.filter(e=>e.what==='pluck'&&e.h==='girl').length;while(hear.length<h)hear.push(i);if(i===100){const l=b.g.light();assert.equal(l.c,code(2,0),'the bass of G');for(let k=0;k<12;k++)b.g.touch(2,0)}}
  f.run(2);assert.deepEqual(b.events.filter(e=>e.what==='pluck'&&e.h==='girl').map(e=>e.c),read(tunes.find(t=>t.id==='jacques')).notes.map(n=>n.c),'a note is lost or in the wrong place');
  const steps=hear.slice(8).map((v,i)=>v-hear[i+7]),odd=steps.filter(v=>abs(v-12)>4).length;assert(odd<=3,'the beat is gone: '+steps);assert(a.count('pluck',e=>e.h==='cat')>=12);assert(a.medal('strings-duo')===1&&b.medal('strings-duo')===1);
  // Another game begins beside them: she plays on, the free friend goes.
  assert(a.g.on.dog,'Lili does not sit with them');assert(a.count('tail')>2);const c=f.join('red','C');f.run(2.5);assert(c.g.on.girl&&c.g.on.cat,'who comes later does not see them');put(c,0,-1.3);f.run(.2);assert(c.rounds.start('other'));f.run(5);assert(a.g.board()&&b.g.board(),'somebody else began a game and the guitar is gone');f.run(16);assert(!c.rounds.now());
  // He becomes somebody else, she vanishes without a word: all the others are free again.
  b.games.close();f.run(2);assert(!a.g.on.cat);put(b,.7,-2.8);f.run(.2);use(b,'strings-join');f.run(2.5);assert(a.g.on.cat);f.leave(a,true);f.run(5);assert(!b.g.on.girl&&b.g.lead()==='cat'&&b.g.board().role===LEAD&&c.g.lead()==='cat','nobody takes the guitar over');b.g.leave();f.run(4);assert(!b.g.on.cat&&!b.g.board(),'he sits there for ever');for(const p of f.players)for(const h of heroes){const q=p.house.body(h);if(p.house.here(h))assert(q.y<.6&&!(q.fun&&q.fun.k>0),p.hero+' '+h+' is left behind '+JSON.stringify([q.y,q.fun&&q.fun.k,p.g.on,p.house.crew.mine(h),f.players.map(x=>[x.hero,Object.keys(x.g.on)])]))}
  f.run(1);put(b,.9,-2.6);f.run(.2);use(b,'strings-take');f.run(2);assert.equal(b.g.lead(),'cat')
}
// ---- Both grab it in the same moment; words get lost; three beside her.
for(let round_=0;round_<4;round_++){
  const f=flats({lag:[.05,.4]}),all=[f.join('dog','A'),f.join('girl','B'),f.join('red','C')];f.run(2);f.lose=round_?.25:0;all.forEach((p,i)=>put(p,.7,-2.3-i*.45));f.run(.4);all.forEach(p=>p.games.use());f.run(13);
  const leads=all.map(p=>p.g.lead());assert(leads.every(l=>l===leads[0]&&l),'two guitars: '+leads);for(const p of all){assert(p.g.board(),p.hero+' has no neck');assert.equal(p.g.board().role===LEAD,p.hero===leads[0])}
  assert.equal(new Set(all.map(p=>p.g.on[p.hero].spot)).size>=2,true);
  for(let i=0;i<60;i++){all.forEach(p=>p.g.touch(floor(random()*6),floor(random()*5)));f.run(.1)}assert(all[0].count('howl')>0,'Ryzhik does not sing');for(const p of all)assert(p.told<60*3,'too many words '+p.told);
  for(const p of all.slice().sort((a,b)=>(b.hero===leads[0])-(a.hero===leads[0]))){p.g.leave();f.run(.3)}f.run(12);
  for(const p of all){assert(!p.g.board()&&!Object.keys(p.g.on).length,p.hero+' '+Object.keys(p.g.on));assert(p.s.p.y<.05)}
}
console.log('PASS · the guitar: '+tunes.length+' tunes twice over, 24 places in tune, paws and fingers, two on one guitar, lost words')
