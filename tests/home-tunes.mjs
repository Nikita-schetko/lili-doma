// The glockenspiel (src/home/tunes*.js) and the blue speaker (src/home/speaker*.js) without a page. First the notes: every
// song fills its bars and stays on the eight bars, the ten tunes of the speaker are clean, a family's own list is taken and
// its titles are not. Then playing: Lili alone, the round that comes again, the ear, the drops. Then several flats with a
// slow post and lost words: two in one round, both on one place, a player who vanishes, another game in the middle, one
// tune at the same place for everybody, dancing in time and out of it. SEED=5.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {navigation} from '../src/navigation.js';
import {resetJump,settle,leapStep,driveScale,settleTimers} from '../src/leap.js';
import {makeHousehold,paces} from '../src/home-crew.js';
import {makeHomeGames} from '../src/home/games.js';
import {makeTunes,tunesMedals,tunes,spots,keyAt,modes,STEPS,PLAY,BAND,DRUM,VOICE,beat,five,scale} from '../src/home/tunes.js';
import {read,tones} from '../src/home/tunes-songs.js';
import {steel,hertz,rate,tunesGaps,tunesRecipes} from '../src/home/tunes-sound.js';
import {speakerIcons,speakerGaps,speakerRecipes} from '../src/home/speaker-parts.js';
import {tunesIcons} from '../src/home/tunes-icons.js';
import {stringsIcons} from '../src/home/strings-icons.js';
import {makeSpeaker,speakerMedals,list,fact,styleOf,spot,dancers,moves,table,put as putAt,place as speakerPlace} from '../src/home/speaker.js';
import {tracks} from '../src/home/speaker-songs.js';
import {check,arrange,STYLES} from '../src/jukebox.js';
import {score,family} from '../build.mjs';
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {roomAt} from '../src/world.js';
import {heroes} from '../src/yard/crew.js';
import {blocks} from './home-floor.mjs';
const nav=navigation(blocks()),{hypot,abs,round,floor}=Math,gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),roomOf=p=>{const r=roomAt(p.x,p.z);return r?r.id:''};
let seed=+process.env.SEED||31;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);

// ---- The songs of the glockenspiel
assert.equal(new Set(tunes.map(t=>t.id)).size,tunes.length);assert(tunes.length>=6&&tunes.length<32);
for(const t of tunes){
  const r=read(t),bars=t.bars.split('|'),names=t.chords.split('|');assert.equal(bars.length,names.length,t.id+': a chord for every bar');
  bars.forEach((b,i)=>assert.equal(b.trim().split(/\s+/).reduce((n,w)=>n+(+w.split(':')[1]||1),0),t.meter,t.id+' bar '+(i+1)+' has the wrong length'));
  assert.equal(r.length,bars.length*t.meter);for(const n of r.notes)assert(n.key>=0&&n.key<=VOICE,t.id);for(const c of r.chords)assert(tones[c.name],t.id+' '+c.name);
  // Where the chord changes the note belongs to it, or at least lies beside no strange one: no more than a few passing notes.
  const strange=r.chords.filter(c=>{const n=r.notes.find(n=>n.at<=c.at&&n.at+n.len>c.at);return n&&n.key<8&&!tones[c.name].includes(scale[n.key]%12)});assert(strange.length<=r.chords.length*.25,t.id+': '+strange.map(c=>c.name+'@'+c.at));
  assert((tunesIcons+stringsIcons).includes('id="'+t.icon+'-icon"'),t.icon);assert(r.length*30/t.bpm<50,t.id+' is long')
}
assert.deepEqual(five.map(n=>n%12).filter(n=>![0,2,4,7,9].includes(n)),[]);
for(const m of tunesMedals)assert(tunesIcons.includes('id="'+m.icon+'-icon"'),m.icon);
for(const m of speakerMedals)assert(speakerIcons.includes('id="'+m.icon+'-icon"'),m.icon);
// How high a bar really sounds: the strongest tone in the middle of its ringing.
for(const p of [...new Set(five.concat(scale))].map(n=>n+72)){
  const a=steel(p),from=2400,n=6000;let top=0,best=0;for(const v of a){assert(Number.isFinite(v));top=Math.max(top,abs(v))}assert(top>.85&&top<=.91);
  for(let c=-90;c<=90;c+=5){const w=2*Math.PI*hertz(p+c/100)/rate;let x=0,y=0;for(let i=0;i<n;i++){x+=a[from+i]*Math.cos(w*i);y+=a[from+i]*Math.sin(w*i)}const e=x*x+y*y;if(e>best){best=e;top=c}}
  assert(abs(top)<=5,p+' is '+top+' cents out of tune')
}
{
  let made=0;const fine=(...v)=>{made++;assert(v.every(n=>Number.isFinite(n)&&n>0),v)},kitchen={tone:(t,h,d,g)=>fine(t,h,d,g),puff:(t,h,d,g)=>fine(t,h,d,g),chime:(t,h,d,g)=>fine(t,h,d,g),sample(t,data,r,g){fine(t,r,g);assert(r>=22050&&data.length>4000);return ()=>{}}};
  for(const [recipes,gaps] of [[tunesRecipes(kitchen),tunesGaps],[speakerRecipes(kitchen),speakerGaps]]){assert.deepEqual(Object.keys(recipes).sort(),Object.keys(gaps).sort());for(const id in recipes)for(let i=0;i<4;i++)recipes[id](1,1,{note:60+i*7,voice:i,n:i*30})}assert(made>120)
}
// ---- The ten of the speaker, and those of a family
assert.equal(tracks.length,10);for(const t of tracks){const c=check(t);assert.deepEqual(c.wrong,[]);assert(STYLES.includes(t.st));assert(c.seconds>=25&&c.seconds<=45,c.seconds);assert(arrange(t,t.st).notes.length>50)}
assert(new Set(tracks.map(t=>t.st)).size===4);
{
  const own=score([Object.assign({title:'a secret',from:'somewhere',n:'no'},tracks[1])]);assert(!/secret|somewhere|"n":"no"/.test(JSON.stringify(own)),'the title of a family song goes into the game');assert.equal(own[0].st,'paws');assert.deepEqual(check(own[0]).wrong,[]);
  assert.throws(()=>score([{bpm:9}]),/song 1/);assert.throws(()=>score([Object.assign({},tracks[0],{st:'opera'})]),/st has/);assert.throws(()=>score({}),/list/);
  const dir=mkdtempSync(join(tmpdir(),'lili-songs-')),here=process.env.MADE_UP;delete process.env.MADE_UP;mkdirSync(join(dir,'private/music'),{recursive:true});writeFileSync(join(dir,'.env.family'),'CHILD_NAME=Соня\n');
  try{assert.equal(family(join(dir,'.env.family')).songs,undefined);writeFileSync(join(dir,'private/music/songs.json'),JSON.stringify([Object.assign({title:'a secret'},tracks[4])]));const got=family(join(dir,'.env.family'));assert.equal(got.songs.length,1);assert(!/secret/.test(JSON.stringify(got)))}finally{rmSync(dir,{recursive:true,force:true});if(here!==undefined)process.env.MADE_UP=here}
  for(const f of ['src/home/speaker-songs.js','src/home/speaker.js'])assert(!/title/.test(readFileSync(new URL('../'+f,import.meta.url),'utf8').replace(/title:'(Другая музыка|Убрать колонку|Музыка)'/g,'')),f)
}
for(let i=0;i<list.length;i++){const f=fact(i);assert(f.pulse>=.5&&f.pulse<=1.4,i+' has a pulse of '+f.pulse);assert(STYLES.includes(styleOf(i)))}
for(const p of spots)assert(nav.valid(p.x,p.z,.252),'nobody can stand at '+p.x);for(const p of dancers.concat(spot))assert(nav.valid(p.x,p.z,.252),'nobody can dance at '+p.x+' '+p.z);assert.equal(moves.length,6);

// ---- The page in short, as in home-strings.mjs
const saved=()=>{let v=null;return {read:()=>v,write(x){v=JSON.parse(JSON.stringify(x))}}};
const other=({w})=>{const g={};return {g,round:{title:'Беготня',icon:'heart',words:'',min:2,max:4,bots:true,phases:[['run',6]],begin(){g.on=1},end(){g.on=0},awards:()=>[]}}};
function person(s){
  const p={s,route:[],events:[],stick:null,busy:false,earned:0,memory:saved(),best:{},granted:{}};
  const body=h=>p.house?p.house.here(h)?p.house.body(h):null:h==='dog'?p.solo:null,me=()=>p.house?p.house.hero:'dog';
  const host={me,body,nav,here:h=>p.house?p.house.here(h):h==='dog',live:h=>p.house?h===me()||p.house.crew.here(h):h==='dog',mine:h=>p.house?h===me()||p.house.crew.mine(h):h==='dog',
    other:h=>p.busy&&h===me(),free:()=>!p.busy,room:()=>roomOf(s.p),roomOf,go(q){p.route=nav.path(s.p,[q]).concat([{x:q.x,z:q.z}])},halt(){p.route=[];s.speed=0},film:()=>false};
  const games=[['rounds',()=>({})],['tunes',makeTunes],['speaker',makeSpeaker],['other',other]];
  p.play=()=>{p.games=makeHomeGames({host,random,games,emit:d=>p.events.push(d),tickets:{ready:false,asks:()=>false,can:()=>true,take:()=>true,back(){},earn(n){p.earned+=n},fee(id,then){then();return true}},
    pro:{open:id=>!!p.granted[id],grant(id){p.granted[id]=1;return true},best:id=>p.best[id],record(id,v){if(!(p.best[id]>=v))p.best[id]=v;return true}},
    tell:(...v)=>{assert(v.length<=9&&v.every(n=>Number.isFinite(n)&&abs(n)<1e6),v);p.told=(p.told||0)+1;if(p.house)p.house.tell('game',...v)}});s.games={holds:p.games.holds,fit:p.games.fit};p.g=p.games.find('tunes');p.sp=p.games.find('speaker');p.rounds=p.games.rounds};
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
const state=(x,z)=>{const s={mode:'chase',p:{x,y:.018,z},heading:Math.PI,speed:0,room:'playroom',activity:0,floor:.018};resetJump(s);return s};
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
const put=(p,x,z)=>{Object.assign(p.s.p,{x,z,y:.018});p.s.floor=.018;p.s.air=false;p.route=[];p.s.room=roomOf({x,z})};
const use=(p,id)=>{const o=p.games.action();assert(o,'no button, '+id+' was wanted');assert.equal(o.id,id);p.games.use()};
const alone=()=>{
  const s=state(8.6,-2.2),p=person(s);p.solo={hero:'dog',get x(){return s.p.x},set x(v){s.p.x=v},get y(){return s.p.y},set y(v){s.p.y=v},get z(){return s.p.z},set z(v){s.p.z=v},get pace(){return s.speed*2.42},set pace(v){s.speed=v/2.42}};
  for(const k of ['heading','speed','air','v','windup','impact','floor','fun','quiet'])Object.defineProperty(p.solo,k,{get:()=>s[k],set(v){s[k]=v}});
  p.play();p.go=(sec,dt=1/30)=>{for(let n=round(sec/dt);n--;)p.drive(dt)};p.go(.2);return p
};
const sits=(p,f=p.go)=>{put(p,8.9,-1.9);f(.1);use(p,'tunes-play');f(2.5);assert(p.g.board(),'he does not sit there')};

// ---- Lili alone. The round: what she strikes comes again at its place, four times, softer and softer.
{
  const p=alone(),g=(sits(p),p.g),s=p.s;assert(p.games.menu().some(c=>c.id==='tunes')&&p.games.menu().some(c=>c.id==='speaker'));assert(gap(s.p,spots[0])<.15);assert(p.games.view());assert.equal(p.games.action(),null);
  assert.equal(p.count('beat'),0,'it plays before anybody has touched it');g.touch(0);p.go(beat*3);g.touch(DRUM);p.go(beat*2);g.touch(VOICE);assert.equal(g.filled(),3);
  p.events.length=0;p.go(beat*STEPS-beat*5-.2);p.events.length=0;p.go(beat*STEPS);const again=p.events.filter(e=>e.what==='note'&&e.how==='round');assert.deepEqual(again.map(e=>e.key),[0,DRUM,VOICE]);assert(abs(again[1].at-again[0].at-3*beat)<.002&&abs(again[2].at-again[1].at-2*beat)<.002,'it is not in the beat');
  assert(p.count('beat')>=STEPS-1&&p.count('beat')<=STEPS+1);const loud=again[0].gain;p.go(beat*STEPS*3);assert(p.events.filter(e=>e.how==='round'&&e.key===0).slice(-1)[0].gain<loud);p.go(beat*STEPS*1.2);assert.equal(g.filled(),0,'it never ends');
  p.go(8);p.events.length=0;p.go(3);assert.equal(p.count('beat'),0,'the beat goes on for ever');
  // Always in tune: five notes, whatever one does. A full round is a feast.
  p.events.length=0;for(let i=0;i<40;i++){g.touch(floor(random()*10));p.go(beat*(random()<.7?1:.5))}for(const e of p.events)if(e.what==='note'&&e.key<8)assert([0,2,4,7,9].includes(e.p%12),'out of tune: '+e.p);assert(p.count('feast')>=1&&p.medal('tunes-band')>=1);
  g.clear();assert.equal(g.filled(),0);p.stick={x:-1,z:0};p.go(.6);p.stick=null;assert(g.board(),'the stick pulls her off');assert(p.games.tap({x:8,z:-2},()=>99)&&g.board());
  // The ear: two, three … six. A slip, and she hears it once more, slower.
  g.mode('echo');assert.equal(g.board().echo.n,2);assert.equal(g.touch(0),false,'she shows, one waits');p.go(3);let e=g.board().echo;assert.equal(e.phase,'play');g.touch((e.list[0]+1)%8);assert.equal(e.phase,'oops');p.go(4.4);assert(e.slow&&e.phase==='play');const first=e.list.slice();
  for(let k=2;k<=6;k++){e=g.board().echo;assert.equal(e.n,k);assert.deepEqual(e.list.slice(0,2),first);for(const c of e.list){g.touch(c);p.go(.1)}assert.equal(e.phase,'good');p.go(2.2+.9*(k+2))}
  assert.equal(p.medal('tunes-ear'),1);assert.equal(p.best['tunes-echo'],6);assert(g.pro());g.blind();g.mode('echo');p.go(1);assert.equal(g.light(),null,'with a light it is no art');g.blind();
  // Drops: every song from the first to the last. They wait for whoever is late, a wrong bar is no end.
  for(const t of tunes){
    assert(g.pick(t.id,0));const all=read(t).notes;for(let n=0;n<4000&&g.board().task.phase==='go';n++){const q=g.board().task;if(q.at>=q.notes[q.i].at-.05)g.touch(q.notes[q.i].key);p.go(1/30)}p.go(1);
    const q=g.board().task;assert.equal(q.phase,'done',t.id);assert.equal(q.i,all.length);assert.equal(q.stars,3,t.id+' '+q.ok+'/'+all.length)
  }
  assert(p.medal('tunes-star')>=1);g.pick('lamb',2);p.go(9);let q=g.board().task;assert.equal(q.i,0);assert(q.at<=.4,'the song runs away');g.touch((q.notes[0].key+3)%8);assert.equal(q.i,0);g.touch(q.notes[0].key);assert.equal(q.i,1);assert.equal(q.ok,0,'late is not in the beat');const far=g.board().task;far.at=far.notes[1].at-3;g.touch(far.notes[1].key);assert.equal(far.i,1,'far too early counts');
  g.list();assert(!g.board().task);const struck=g.now.struck;p.games.jump();assert(g.board()&&g.now.struck===struck+1,'the space bar is no drum');g.leave();p.go(1);assert(!g.board()&&!g.on.dog&&s.p.y<.03&&!s.fun&&nav.valid(s.p.x,s.p.z,.2));p.stick={x:-1,z:0};const x=s.p.x;p.go(.5);p.stick=null;assert(s.p.x<x-.3,'she cannot walk');
  // The menu in the middle.
  sits(p);g.touch(1);p.games.close();p.go(.5);assert(s.p.y<.03&&!s.fun&&nav.valid(s.p.x,s.p.z,.2));
  // The bunk's ladder and the way through the room stay free.
  put(p,9.73,-1.44);p.go(.4);assert(hypot(s.p.x-9.73,s.p.z+1.44)<.05,'the toy pushes her off the ladder')
}
// ---- Lili alone in the kitchen: a bang, it tumbles on the table and plays; another tune, back on the shelf. Dancing in time, and out of it.
{
  const p=alone(),g=p.sp,s=p.s;put(p,4.1,-4.5);p.go(.1);assert.equal(p.games.action().id,'speaker-on');assert.equal(p.games.extras().length,0);const more=id=>p.games.extras().find(o=>o.id===id),lies=on=>{const q=g.box(),t=on?table:speakerPlace;return !q.held&&gap(q,t)<.01&&abs(q.y-t.y)<.01};assert(lies(false));
  p.games.use();p.go(2.2);assert.equal(p.count('knock'),1);assert(!g.now(),'it plays before it stands on the table');p.go(2.4);assert.equal(g.now().n,0);assert(g.out()&&lies(true),'it does not stand on the table');assert(s.p.y<.03&&!g.acts.dog&&gap(s.p,putAt)<.2,'she stays on the sofa');assert(s.fun&&s.fun.k>0,'she does not sway');
  p.go(.3);assert.equal(p.games.action().id,'speaker-dance');more('speaker-next').tap();assert.equal(g.now().n,1,'another tune comes at once');more('speaker-next').tap();assert.equal(g.now().n,1,'two fingers, two tunes');p.go(1.5);assert(s.p.y<.03);
  more('speaker-home').tap();p.go(.4);assert.equal(p.games.extras().length,0,'buttons in the middle of the film');p.go(4);assert.equal(g.now(),null,'it plays on the shelf');assert(!g.out()&&lies(false),'it is not back on the shelf');assert.equal(p.count('off'),1);assert(!s.fun,'she sways without music');
  // Called away with it in the air: it stands on the table, silent, and one press is enough.
  put(p,4.1,-4.5);p.go(.3);p.games.use();for(let i=0;i<200&&!(g.acts.dog&&g.acts.dog.t>1.1);i++)p.go(1/30);p.games.stop();p.go(.2);assert(g.out()&&!g.now()&&lies(true)&&s.p.y<.03&&nav.valid(s.p.x,s.p.z,.2));put(p,4.4,-3.6);p.go(.3);assert.equal(p.games.action().id,'speaker-on');p.games.use();assert(g.now());p.go(1);more('speaker-home').tap();p.go(6);assert(!g.out());put(p,4.1,-4.5);p.go(.3);
  assert.equal(p.games.action().id,'speaker-on');p.games.use();p.go(4.4);put(p,4.6,-1.6);p.go(.2);assert.equal(p.games.action().id,'speaker-dance');
  const until=(f,why)=>{for(let i=0;i<200;i++){if(f())return;p.go(1/60,1/60)}assert(0,why)};p.events.length=0;
  for(let i=0;i<9;i++){until(()=>g.pulse().off<.03&&!(g.acts.dog&&g.acts.dog.t<.45),'no pulse');p.games.use();assert(g.acts.dog&&g.acts.dog.good,'in time and not good');p.go(.2)}
  assert(g.combo()>=8);assert.equal(p.medal('speaker-star'),1);assert(p.count('party')>=2);p.go(1);until(()=>abs(g.pulse().k-.5)<.04,'no half');p.games.use();assert(!g.acts.dog.good&&g.combo()===0);assert.equal(p.count('oops'),1);
  p.stick={x:0,z:1};const z=s.p.z;p.go(1.4);p.stick=null;assert(s.p.z>z+.3,'she is stuck');assert(!s.fun&&s.p.y<.03);
  // One tune follows the other, and it goes on in the next room. Five of them: a medal.
  const n=g.now().n;p.go(fact(n).length);assert.equal(g.now().n,(n+1)%list.length);p.games.close();p.go(.3);assert(!s.fun)
}
// ---- Two in one round, a slow post: his stroke has its own place in my round. Free friends join in.
{
  const f=flats({lag:[.05,.6]}),a=f.join('girl','A'),b=f.join('cat','B');f.run(2);put(a,8.9,-1.9);put(b,8.5,-2.2);f.run(.3);use(a,'tunes-play');f.run(2.5);assert(b.g.on.girl&&b.house.body('girl').fun);
  put(b,8.9,-1.9);f.run(.2);use(b,'tunes-join');f.run(3);assert(a.g.on.cat&&a.g.on.cat.role===PLAY);assert(a.g.on.cat.spot!==a.g.on.girl.spot&&b.g.on.cat.spot!==b.g.on.girl.spot);
  a.g.touch(3);f.run(1.4);assert(b.count('beat')>0,'his beat does not begin');const place=a.g.loop.hits.find(q=>q.h==='girl').s,his=b.g.loop.hits.find(q=>q.h==='girl');assert(his&&his.s===place&&his.key===3);
  b.events.length=0;f.run(beat*STEPS*1.6);const got=b.events.filter(e=>e.what==='note'&&e.how==='round'&&e.by==='girl');assert(got.length>=2,'he does not hear her');
  // Lili comes and sings. She knows her place.
  f.run(12);assert(a.g.on.dog&&a.g.on.dog.role===BAND,'Lili does not come');assert.equal(a.games.holds(a.house.body('dog')),3);a.g.touch(1);f.run(6);assert(a.events.some(e=>e.what==='note'&&e.h==='dog'&&e.key===VOICE),'she does not sing');
  // A song: his bars ring in the same order.
  b.events.length=0;a.g.pick('jacques',0);for(let n=0;n<2000&&a.g.board().task.phase==='go';n++){const q=a.g.board().task;if(q.at>=q.notes[q.i].at-.05)a.g.touch(q.notes[q.i].key);f.run(1/30)}f.run(2);
  assert.deepEqual(b.events.filter(e=>e.what==='note'&&e.how==='far').map(e=>e.key),read(tunes.find(t=>t.id==='jacques')).notes.map(n=>n.key));assert(b.count('bravo')>=1);
  // Another game begins beside them, somebody comes later, she vanishes without a word.
  const c=f.join('red','C');f.run(2.5);assert(c.g.on.girl&&c.g.on.cat,'who comes later does not see them');put(c,0,-1.3);f.run(.2);assert(c.rounds.start('other'));f.run(5);assert(a.g.board(),'another game throws her off');f.run(8);
  f.leave(a,true);f.run(11);assert(!b.g.on.girl&&!c.g.on.girl,'she sits there for ever');assert(b.g.board());b.g.leave();f.run(1.5);for(const p of [b,c]){assert.deepEqual(Object.keys(p.g.on),[],p.hero);assert(p.s.p.y<.05)}
}
// ---- All at once on one place, words get lost. Nobody shares a place, nobody floats, few words.
for(let n=0;n<4;n++){
  const f=flats({lag:[.05,.4]}),all=[f.join('dog','A'),f.join('girl','B'),f.join('red','C')];f.run(2);f.lose=n?.25:0;all.forEach((p,i)=>put(p,8.6,-1.7-i*.4));f.run(.4);all.forEach(p=>p.games.use());f.run(14);
  for(const p of all){assert(p.g.board(),p.hero+' has no keys');const on=Object.keys(p.g.on).filter(h=>p.g.on[h].role===PLAY);assert.equal(on.length,3);assert.equal(new Set(on.map(h=>p.g.on[h].spot)).size,3,'two on one place')}
  for(let i=0;i<60;i++){all.forEach(p=>p.g.touch(floor(random()*10)));f.run(.1)}for(const p of all){assert(p.told<60*3.4,'too many words '+p.told);assert(p.g.loop.hits.length<=60)}
  for(const p of all){p.g.leave();f.run(.3)}f.run(17);for(const p of all){assert(!p.g.board()&&!Object.keys(p.g.on).length,p.hero+' '+Object.keys(p.g.on));assert(p.s.p.y<.05)}
}
// ---- One speaker for everybody: the same tune at the same place, also for him who comes later, and when the one who put it on has gone.
{
  const f=flats({lag:[.05,.35]}),a=f.join('girl','A'),b=f.join('red','B');f.run(2);put(a,4.1,-4.5);put(b,5.0,-1.2);f.run(.3);use(a,'speaker-on');f.run(1.7);assert(b.sp.box().held,'he does not see it in her hands');f.run(3);assert(a.sp.now()&&b.sp.now()&&a.sp.out()&&b.sp.out());assert(b.count('grab')===1&&b.count('laid')===1,'he does not see her take it');
  const same=(p,q,why)=>{assert(p.sp.now()&&q.sp.now(),why+': silence');assert.equal(p.sp.now().n,q.sp.now().n,why);assert(abs(p.sp.now().t-q.sp.now().t)<.5,why+' '+(p.sp.now().t-q.sp.now().t))};same(a,b,'two flats');
  put(a,4.4,-1.2);f.run(9);assert(a.events.filter(e=>e.what==='step'||e.what==='oops').some(e=>e.h==='dog'||e.h==='cat'),'the friends do not dance');assert(b.events.some(e=>(e.what==='step')&&(e.h==='dog'||e.h==='cat')),'he does not see them dance');
  const c=f.join('cat','C');f.run(4);same(a,c,'who comes later');assert(c.sp.out(),'who comes later sees it on the shelf');f.leave(a,true);f.run(12);same(b,c,'the DJ has gone');
  // Both bang in the same moment: one tune in the end.
  put(b,3.9,-4.1);put(c,4.1,-4.2);f.run(.3);b.sp.press('next');c.sp.press('next');f.run(3);same(b,c,'two at once');b.sp.press('next');f.run(1.5);same(b,c,'the next one');
  assert(c.rounds.start('other'));f.run(8);same(b,c,'another game');c.sp.press('off');f.run(1);assert(!b.sp.now()&&!c.sp.now(),'it does not stop');assert(b.sp.out()&&c.sp.out());c.sp.press('home');f.run(1);assert(!b.sp.out()&&!c.sp.out(),'it is not back for both');
  f.run(10);for(const p of [b,c]){assert.deepEqual(Object.keys(p.sp.acts),[]);for(const h of heroes)assert(!p.house.body(h).fun||p.house.body(h).fun.k===undefined||p.house.body(h).y<.7,h)}
  f.lose=.3;b.sp.press('next');f.run(20);same(b,c,'lost words');assert(b.sp.out()&&c.sp.out());for(const p of [b,c])assert(p.told<140,'too many words: '+p.told)
}
console.log('PASS · the glockenspiel: '+tunes.length+' songs, a round that comes again, the ear, the drops; the speaker: '+tracks.length+' tunes, one place for all, dancing')
