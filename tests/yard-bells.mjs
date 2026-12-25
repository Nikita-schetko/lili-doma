// The door phones in Node: every answer, every hero, four players on a bad line, one who leaves in the
// middle, another game that begins meanwhile. No page, no network, see yard-post.mjs.
import assert from 'node:assert/strict';
import {post,nav,gap,reseed,to} from './yard-post.mjs';
import * as W from '../src/yard/play/bells-words.js';
import * as B from '../src/yard/play/bells.js';

const heroes=['girl','dog','cat','red'],G=p=>p.walk.games.find('bells'),own=p=>p.walk.lead(),say=t=>console.log('ok',t),at=(id,fx)=>W.homes[id].find(i=>W.answers[i].fx===fx);
const events=(p,what)=>p.log.filter(l=>l[0]==='game'&&l[1].game==='bells'&&l[1].what===what).map(l=>l[1]),medals=p=>events(p,'medal').map(d=>d.id);
const put=(p,q)=>{const b=own(p);b.x=q.x;b.z=q.z;b.goal=null;b.way=[]};
const until=(y,f,most,input)=>{for(let t=0;t<most;t+=.1){if(f())return t;y.run(.1,input)}return -1};
const start=(hero,season='summer',more)=>{reseed();const y=post({season,...more}),p=y.join(hero,'A');y.run(.4);return [y,p]};
const press=p=>p.walk.use();
const door=id=>B.doors.find(d=>d.id===id),line=(p,id)=>G(p).core.lines[id];
function calm(p,why){
  const g=G(p);assert(!g.busy(),why+': still busy');assert.deepEqual(Object.keys(g.core.lines),[],why+': a line is left');
  for(const h of heroes){const b=g.body(h);if(!b||(h==='cat'||h==='red')&&!((h===(p.walk.skin||'cat')?p.walk.tom:p.walk.mate)||{}).out||p.walk.away(b)||b.perch)continue;assert(!g.has(b),why+': '+h+' is held');assert(Math.abs(b.y-.018)<.03||b.air,why+': '+h+' hangs at '+b.y);assert(nav.valid(b.x,b.z,.15),why+': '+h+' stands in something')}
}

// ---- The words: enough of them, short ones, everybody lives somewhere.
assert(W.answers.length>=45,'too few answers');assert(W.people.length>=12);
assert.equal(new Set(W.answers.map(a=>a.text)).size,W.answers.length,'the same twice');
W.people.forEach((p,i)=>{assert(W.answers.filter(a=>a.p===i).length>=3,p.id+' says too little');assert(Object.values(W.homes).some(l=>l.some(a=>W.answers[a].p===i)),p.id+' lives nowhere')});
for(const a of W.answers){assert(a.p>=0,a.text);assert(a.text.length<=62,'too long: '+a.text);assert(['','sock','cookie','duck','bolt','confetti','crack','ask','hide'].includes(a.fx),a.fx);if(a.fx==='ask')assert(W.replies.some(r=>r.p===a.p&&r.say.length===4))}
W.answers.forEach((a,i)=>assert(Object.values(W.homes).some(l=>l.includes(i)),'nobody can hear: '+a.text));
assert.equal(W.aloud('Кто-о-о та-а-ам? Дзынь-дзынь! „Да“…'),'Ктооо тааам? Дзынь-дзынь! Да, ');
for(const m of B.bellsMedals)assert(m.id&&m.name&&m.hint&&m.icon);
say(W.answers.length+' answers of '+W.people.length+' neighbours');

// ---- The places: one can stand at each door, and there is something to hide behind.
for(const e of B.doors){
  for(const h of heroes){const p=B.stand(e,h);assert(nav.valid(p.x,p.z,.24),h+' cannot stand at '+e.id)}
  for(let s=0;s<6;s++){const p=B.lands(e,s);assert(nav.valid(p.x,p.z,.2),'nobody can catch it at '+e.id+' '+s)}
  if(!W.homes[e.id].some(i=>W.answers[i].fx==='hide'))continue;
  const list=B.covers(e).filter(q=>nav.valid(q.x,q.z,.24));assert(list.length>=2,'too few bushes at '+e.id);
  for(const q of list){assert(B.behind(e,q),'not hidden behind '+q.s.kind);const from=B.stand(e,'girl');assert(gap(from,q)<8,'too far');const f={x:q.s.x-q.ux*(q.s.r+.4),z:q.s.z-q.uz*(q.s.r+.4)};assert(!B.behind(e,f),'hidden before the '+q.s.kind)}
}
say('the places');

// ---- Alone: the button is there, the film begins and ends for every hero, and nobody is held for long.
for(const hero of heroes)for(const id of [1,2,3,4,5,6]){
  if(hero!=='girl'&&id!==6&&(id+heroes.indexOf(hero))%2)continue;
  const [y,p]=start(hero,id%2?'winter':'summer'),g=G(p),e=door(id);put(p,B.spot(e,1.3,1.1));y.run(.2);
  const a=p.walk.action();assert(a&&a.id==='bells-ring'||id===6,hero+' '+id+': '+(a&&a.id));
  if(id===6)put(p,B.stand(e,hero));y.run(.1);assert.equal(p.walk.action().id,'bells-ring',hero+' at home');
  assert(press(p));assert(g.busy());
  assert(until(y,()=>events(p,'press').length,4)>=0,hero+': no finger on it');assert(until(y,()=>line(p,id)&&g.words(line(p,id)),6)>=0,'nobody answers');
  assert(until(y,()=>!g.busy(),1)>=0,hero+' is held while they talk');
  assert(until(y,()=>!Object.keys(g.core.lines).length,40)>=0,'it never ends');calm(p,hero+' '+id);assert.equal(g.core.heard.length,1);
  assert(events(p,'start').length===1)
}
say('alone at every door');

// ---- Every single answer comes and goes, with everything that may come of it, watched by all four.
{
  reseed();const y=post({}),all=['girl','dog','cat','red'].map(h=>y.join(h,h));y.run(1);let n=0;
  const heard=new Set();
  for(const id of [1,2,3,4,5])for(const a of W.homes[id]){
    if(heard.has(a)&&W.answers[a].fx!=='hide')continue;heard.add(a);
    const by=all[n%4],e=door(id);all.forEach((p,i)=>{own(p).pace=0;put(p,B.spot(e,.2+i*.55,2+i*.3))});y.run(.8);
    G(by).begin(id,by.hero,a,n*7%1000);y.run(.6);for(const p of all)assert(line(p,id)&&line(p,id).a===a,p.hero+' does not hear '+W.answers[a].text);
    y.run(W.answers[a].fx==='hide'?15:9);for(const p of all)if(line(p,id))assert.equal(line(p,id).got,line(all[0],id)?line(all[0],id).got:line(p,id).got,'another one has caught it on the screen of '+p.hero);
    until(y,()=>all.every(p=>!Object.keys(G(p).core.lines).length),25);y.run(.5);for(const p of all)calm(p,W.answers[a].text);n++
  }
  assert(events(all[0],'got').length>8,'nobody catches anything');for(const p of all)assert(medals(p).includes('bells-many'),p.hero+' has heard so many');
  say(n+' films on four screens')
}

// ---- He looks out of the window: whoever is behind a bush is not seen, whoever stands there gets a cookie.
for(const hide of [true,false]){
  const [y,p]=start('girl'),g=G(p),e=door(1);let hits=0;
  for(let round=0;round<3;round++){
    put(p,B.stand(e,'girl'));y.run(.1);g.begin(1,'girl',at(1,'hide'),round+11);const L=line(p,1);
    assert(until(y,()=>g.counting(L),9)>=0);assert(p.walk.games.wish(0)&&p.walk.games.wish(0).id==='bells-hide','no bubble shows the way');
    // A finger on the bubble that shows the way.
    if(hide)p.walk.send(g.core.aim);y.run(5.2);
    assert(until(y,()=>L.verdict,6)>=0);assert.equal(L.fate.girl,hide?1:0,'round '+round);assert.equal(L.verdict.seen,Object.values(L.fate).includes(0));y.run(1.8);
    if(!hide)assert(events(p,'got').some(d=>d.who==='girl'&&d.thing==='cookie'));hits++;y.run(20);calm(p,'after hiding')
  }
  assert.equal(medals(p).includes('bells-hide'),hide)
}
say('hiding, and being seen');

// ---- Something falls down: whoever stands below has caught it. A question: an answer for each kind of voice.
for(const hero of heroes){
  const [y,p]=start(hero),g=G(p),e=door(5);put(p,B.stand(e,hero));y.run(.1);g.begin(5,hero,at(5,'duck'),0);const L=line(p,5);
  y.run(L.at.talk+.5);y.run(9,()=>L.land?to(own(p),L.land):null);assert.equal(L.got,hero,hero+' has not caught it');y.run(20);calm(p,'caught');
  put(p,B.stand(door(2),hero));y.run(.1);g.begin(2,hero,at(2,'ask'),3);const Q=line(p,2);assert(until(y,()=>g.asks(Q),9)>=0);
  y.run(.1);assert.equal(p.walk.action().id,'bells-say');press(p);y.run(1.4);assert.equal(Q.reply.k,hero==='girl'?0:hero==='dog'?1:2);assert(g.words(Q).text!==W.answers[Q.a].text);y.run(30);calm(p,'answered');
  g.begin(2,hero,at(2,'ask'),4);y.run(16);assert.equal(line(p,2)?line(p,2).reply.k:3,3,'silence');y.run(20);calm(p,'silent')
}
say('catching and answering');

// ---- The button: new neighbours first, and the medal for all of them.
{
  const [y,p]=start('girl'),g=G(p),seen=[];
  for(let i=0;i<60&&!medals(p).includes('bells-all');i++){const id=1+i%5;put(p,B.stand(door(id),'girl'));y.run(.1);assert(g.ring(id),'no ring '+i);y.run(8);seen.push(line(p,id)?line(p,id).a:-1);put(p,B.spot(door(id),0,6));y.run(15)}
  assert(medals(p).includes('bells-all'),'only '+g.count());say('all neighbours after '+seen.length+' rings')
}

// ---- A bad line, two at one door in the same moment, one leaves in the middle, thumbs that do anything.
{
  reseed();const y=post({lag:[.05,.9]}),a=y.join('girl','A'),b=y.join('dog','B'),c=y.join('cat','C'),e=door(3);y.run(1);
  put(a,B.stand(e,'girl'));put(b,B.stand(e,'dog'));put(c,B.spot(e,0,3));y.run(1);G(a).ring(3);G(b).ring(3);y.run(3.5);
  const ids=[a,b,c].map(p=>line(p,3)&&line(p,3).id);assert(ids[0]&&ids.every(i=>i===ids[0]),'two films at one door: '+ids);y.run(30);for(const p of [a,b,c])calm(p,'two at once');
  // In the middle of it he is gone, while he hangs there.
  put(c,B.stand(e,'cat'));y.run(.5);const rang=G(c).ring(3);y.run(2.2);assert(line(a,3),'no line: '+rang+' '+G(c).busy()+' '+JSON.stringify([own(c).x,own(c).z,own(c).perch,own(c).air,c.walk.tom.on,Object.keys(G(c).core.lines)]));y.leave(c);y.run(30);for(const p of [a,b])calm(p,'one has left');
  G(a).begin(3,'girl',at(3,'hide'),8);y.run(5);y.leave(b);y.run(30);calm(a,'left while hiding');
  let s=5;const r=()=>(s=Math.imul(s,1103515245)+12345>>>0)/4294967296;
  for(let i=0;i<60;i++){const v=r();if(v<.3)G(a).ring(1+(r()*6|0));else if(v<.5)G(a).run(1+(r()*6|0));else if(v<.6)a.walk.stop();else if(v<.8){const o=a.walk.action();if(o&&o.id!=='leave')press(a)}y.run(r()*3,()=>v>.8?{x:r()*2-1,z:r()*2-1}:null)}
  a.walk.stop();y.run(45);calm(a,'wild thumbs');say('a bad line, leaving, wild thumbs')
}

// ---- Somebody else begins another game, and the walk is stopped, both in the middle of the press.
for(const hero of heroes){
  const [y,p]=start(hero),g=G(p),e=door(1);put(p,B.stand(e,hero));y.run(.1);g.ring(1);y.run(.9);assert(g.busy());
  p.walk.stop();y.run(.1);assert(!g.busy());y.run(40);calm(p,'stopped');
  put(p,B.stand(e,hero));y.run(.1);g.ring(1);y.run(.9);p.walk.games.rounds.start('worm');y.run(1.5);if(p.walk.games.rounds.only()){assert(!g.busy());assert.equal(Object.keys(g.core.lines).length,0)}y.run(2);assert(!g.busy(),'held in another game')
}
say('another game');

// ---- The voice: a Russian one of the device itself, else a mumble. Never the network, never in the dark of a test.
{
  const spoken=[],desk={speaking:false,pending:false,voices:[],getVoices(){return desk.voices},speak(u){spoken.push(u);if(!desk.mute&&u.onstart){desk.speaking=true;u.onstart()}},cancel(){desk.speaking=false;spoken.push('cancel')}};
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{webdriver:true}});
  globalThis.window={speechSynthesis:desk,SpeechSynthesisUtterance:class{constructor(t){this.text=t}}};
  const {makeVoice,syllables}=await import('../src/yard/play/bells-voice.js'),notes=[],on=(v,s,ok=true)=>{for(let i=0;i<s*30;i++)v.update(1/30,ok,(...n)=>notes.push(n))};
  for(const p of W.people)for(const a of W.answers.filter(a=>a.p===W.people.indexOf(p))){const q=syllables(a.text,p);assert(q.length,a.text);for(const [t,n,k] of q)assert(t>=0&&t<9&&Number.isInteger(n)&&n>=0&&n<110&&k>=0&&k<5,a.text+' '+[t,n,k])}
  let v=makeVoice();v.warm();v.say(0,'Где пицца?',1);on(v,3);assert.equal(spoken.length,0,'a test talks');assert(notes.length===3);
  navigator.webdriver=false;notes.length=0;v=makeVoice();desk.voices=[{lang:'ru-RU',localService:false},{lang:'en-US',localService:true}];v.warm();v.say(0,'Где пицца?',1);on(v,3);assert(!spoken.some(u=>u.text&&u.text.trim()),'over the network');assert.equal(notes.length,3);
  desk.voices.push({lang:'ru-RU',localService:true,name:'own'});notes.length=0;v.say(5,'Кто-о-о та-а-ам?',.5);const u=spoken[spoken.length-1];assert(u.voice.name==='own'&&u.pitch===W.people[5].pitch&&u.volume===.5&&u.text==='Ктооо тааам?');on(v,2);assert.equal(notes.length,0);
  on(v,.1,false);assert.equal(spoken[spoken.length-1],'cancel','it goes on without sound');
  // It promises and says nothing: he mumbles.
  desk.mute=true;v.say(0,'Где пицца?',1);on(v,4);assert.equal(notes.length,3);assert(!v.talking);delete globalThis.window;say('the voice')
}
console.log('PASS · door phones');
