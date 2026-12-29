// The doors of calendar.js: what is shut has no card, no button and no medal, keeps its place in the lists of the network,
// and what is open works beside it; everybody walks about, and nothing falls over.
import assert from 'node:assert/strict';
import {post,nav,random} from './yard-post.mjs';
import {calendar,doors,days,shutters,begin,today,setClock,stale,when,sleeps,nights,waiting,cardsOf,inside,signOf,giftBook} from '../src/calendar.js';
import {rules,medals} from '../src/yard/play/rules.js';
import {rules as flat,medals as flatMedals} from '../src/home/rules.js';
import {list} from '../src/yard/games.js';
import {list as homeList,makeHomeGames} from '../src/home/games.js';
const yard=shutters('yard',rules),home=shutters('flat',flat);begin('2026-12-26');
for(const p of ['yard','flat'])for(const n of doors[p])assert((p==='yard'?rules:flat).some(r=>r[0]===n),'an open door without a game: '+n);
assert(yard.shut('spin')&&yard.shut('kids')&&!yard.shut('bike')&&!yard.shut('worm')&&!yard.shut('slide')&&!yard.shut('rounds')&&home.shut('cinema')&&!home.shut('hall')&&!home.shut('lessons'));
const left=medals.filter(yard.medal).map(m=>m.id).concat(flatMedals.filter(home.medal).map(m=>m.id));assert(left.length>4&&left.every(id=>/^(bike|sleigh|worm|snow|hunt|lessons|den|spa|paint|hall)/.test(id)),left.join());
calendar.all=true;assert(!yard.shut('spin')&&!home.shut('cinema')&&medals.every(yard.medal));calendar.all=false;

const may=/^(round:worm|bike|sleigh)/;
// The socket calls what stands under these names: a thing of the same name in a game would stop every frame.
const asked='offers busy prompt wish has tick jump voice speech tap things view loose still steady nameless secret fit keepsOff post lumps release hear greet gone menu pink gauge pads finger'.split(' ');
for(const season of ['summer','winter'])for(const g of post({season}).join('girl','A').walk.games.all)for(const f of asked)assert(!g[f]||typeof g[f]==='function',g.name+' has something else under the name '+f);
for(const season of ['summer','winter']){
  const y=post({season,given:{shut:yard.shut}}),all=['girl','dog','cat','red'].map((h,i)=>y.join(h,'ABCD'[i]));y.run(2);
  const seen=new Set;for(const p of all){const G=p.walk.games;assert.equal(G.all.length,list.length,'a place in the list is lost');for(const c of G.menu())seen.add(c.id);assert.equal(G.find('spin'),null);assert(G.show('spin')&&G.show('spin').disc)}
  for(const id of seen)assert(may.test(id),'a card for a shut game: '+id);for(const w of season==='winter'?['round:worm','sleigh']:['round:worm','bike'])assert(Array.from(seen).some(id=>id.indexOf(w)===0),'no card for '+w+': '+Array.from(seen).join());
  // Everybody is put beside everything that is shut: no button of it comes up.
  const spots=[[6.2,-2.4],[6.4,2.6],[10.6,2.6],[2.55,-27.2]];
  for(const [x,z] of spots){for(const p of all){const b=p.walk.lead();b.x=x+random()-.5;b.z=z+1.4+random()*.6}y.run(.6);for(const p of all){const o=p.walk.action();assert(!o||!rules.some(r=>yard.shut(r[0])&&o.id.indexOf(r[0])===0),'a button of a shut game: '+(o&&o.id));for(const g of p.walk.games.all)assert(!g.shut||!g.tick&&!g.hear&&(!g.offers||['swing','spin','climb','gym','hoop'].indexOf(g.name)>=0))}}
  y.run(20,()=>({x:random()-.5,z:random()-.5}))
}
{
  const b={x:0,y:.018,z:0,heading:0,speed:0,pace:0,floor:.018,air:false,v:0},host={me:()=>'dog',body:h=>h==='dog'?b:null,here:h=>h==='dog',live:h=>h==='dog',mine:h=>h==='dog',other:()=>false,free:()=>true,nav:{valid:()=>true,move:()=>.018,path:()=>[],blocks:[]},room:()=>'hall',roomOf:()=>'hall',go(){},halt(){},film:()=>false,nooks:null};
  const G=makeHomeGames({host,shut:home.shut,keep:{watch(){},get:()=>0,has:()=>false,add(){}}});assert.equal(G.all.length,homeList.length);assert.deepEqual(G.menu().map(c=>c.id.replace(/[:-].*/,'')).filter(id=>!doors.flat.includes(id)),[]);
  for(let i=0;i<200;i++)G.tick(1/30,{x:0,z:0,a:0,f:0});assert.equal(G.extras().length,0);assert.equal(G.find('speaker'),null);G.close()
}

// ---- Every later game has exactly one door, and by the last day all of them are open.
{
  for(const [place,list] of [['yard',rules],['flat',flat]])for(const [n] of list){if(n==='rounds')continue;
    const at=days.filter(d=>d[place].indexOf(n)>=0).length;assert.equal(at+(doors[place].indexOf(n)>=0?1:0),1,n+' has '+at+' days')}
  for(const d of days)for(const p of ['yard','flat'])for(const n of d[p])assert((p==='yard'?rules:flat).some(r=>r[0]===n),'a day for a game that is not there: '+n);
  assert.deepEqual(days.map(d=>d.day),days.map(d=>d.day).slice().sort());
  const count=()=>rules.filter(r=>yard.shut(r[0])).length+flat.filter(r=>home.shut(r[0])).length,left=[];
  for(const day of ['2026-12-26'].concat(days.map(d=>d.day),'2027-03-01')){begin(day);left.push(count())}
  for(let i=1;i<=days.length;i++)assert(left[i]<left[i-1],'nothing opens on day '+i);assert.equal(left[days.length],0);assert.equal(left[days.length+1],0);
  // Somebody's tablet believes it is 1970: it is shut then and says nothing wrong.
  begin('1970-01-01');assert.equal(count(),left[0]);assert(sleeps(days[0].day).length<40);
}
// ---- The words of the day.
{
  begin('2026-12-26');assert.equal(when('2026-12-27'),'завтра');assert.equal(when('2026-12-31'),'31 декабря');assert.equal(nights('2026-12-31'),5);
  assert.equal(sleeps('2026-12-27'),'Поспи одну ночку!');assert(/ 2 раза!$/.test(sleeps('2026-12-28')));assert(/ 5 раз!$/.test(sleeps('2026-12-31')));begin('2026-12-05');assert(/ 22 раза!$/.test(sleeps('2026-12-27')));begin('2026-12-15');assert(/ 12 раз!$/.test(sleeps('2026-12-27')));
  begin('2026-12-29');assert.equal(signOf('yard','gym'),'');assert.equal(signOf('yard','hoop'),'31 декабря');assert.equal(signOf('yard','hoop',true),'2026-12-31');assert.equal(signOf('yard','bike'),'');
}
// ---- The clock of the site is right, whatever the tablet believes. An open page keeps its day and knows that it is old.
{
  const noon=(y,m,d,h=12)=>new Date(y,m-1,d,h).getTime();
  setClock(noon(2026,12,28));begin();assert.equal(today(),'2026-12-28');assert(!stale());
  assert(!stale(Date.now()+11*36e5),'the same evening');assert(stale(Date.now()+13*36e5),'after midnight there is a new gift');
  setClock(noon(2026,12,31));begin();assert(!stale(Date.now()+40*864e5),'nothing new comes after the last door');
  setClock(NaN);assert.equal(today(),'2026-12-31');
  // `?calendar=26` looked at on the 28th: that page is not old, it would load itself anew for ever.
  setClock(noon(2026,12,28));begin('2026-12-26');assert(!stale(),'a day that was asked for is old at once');assert(stale(Date.now()+13*36e5));setClock(Date.now());
}
// ---- The grey cards are those of the real games: title and picture.
{
  calendar.all=true;
  const real={};for(const season of ['summer','winter']){const G=post({season}).join('girl','A').walk.games;for(const g of G.all){const l=(g.menu?g.menu()||[]:[]).filter(c=>!c.pro&&c.id!=='lessons').map(c=>c.title+'|'+c.icon).concat(g.round?[g.round.title+'|'+g.round.icon]:[]);real[season+g.name]=l}}
  for(const d of days)for(const n of d.yard)for(const season of ['summer','winter']){const mine=cardsOf('yard',n,season).map(c=>c.title+'|'+c.icon);
    if(n==='slip'&&season==='summer'){assert.equal(mine.length,0);continue}if(n==='wash'){assert.equal(mine.length,0);continue}
    assert(mine.length&&mine.every(c=>real[season+n].indexOf(c)>=0),n+' in '+season+': '+mine+' is not '+real[season+n])}
  const b={x:0,y:.018,z:0,heading:0,speed:0,pace:0,floor:.018,air:false,v:0},host={me:()=>'girl',body:h=>h==='girl'?b:null,here:h=>h==='girl',live:h=>h==='girl',mine:h=>h==='girl',other:()=>false,free:()=>true,nav:{valid:()=>true,move:()=>.018,path:()=>[],blocks:[],door:()=>null},emit(){},tell(){},say(){}};
  const G=makeHomeGames({host,shut:()=>false,keep:{watch(){},get:()=>0,has:()=>false,add(){}}}),menu=G.menu().map(c=>c.game+'|'+c.title+'|'+c.icon);
  for(const d of days)for(const n of d.flat)for(const c of cardsOf('flat',n))assert(menu.indexOf(n+'|'+c.title+'|'+c.icon)>=0,n+': '+c.title+' is not in '+menu.filter(m=>m.indexOf(n)===0));
  calendar.all=false;begin('2026-12-26');const grey=['yard','flat'].reduce((l,p)=>l.concat(waiting(p,'winter')),[]);assert.equal(grey.length,days.reduce((n,d)=>n+inside(d).length,0));assert(grey.every(c=>c.day&&c.when));
  assert(!waiting('yard','summer').some(c=>c.game==='slip'));begin('2026-12-31');assert.equal(waiting('yard','winter').length+waiting('flat','winter').length,0)
}
// ---- What a child has unwrapped and tried stays with him, and nonsense in the memory does no harm.
{
  let kept=null;const book=()=>giftBook({read:()=>kept,write:v=>{kept=JSON.parse(JSON.stringify(v))}});
  begin('2026-12-26');assert.equal(book().ready().length,0);assert(!book().news('yard'));
  begin('2026-12-28');let g=book();assert.deepEqual(g.ready().map(d=>d.day),['2026-12-27','2026-12-28']);assert(g.fresh('yard','battle')&&!g.fresh('yard','gym'),'new is what the last door has opened');
  g.unwrap('2026-12-27');g.unwrap('2026-12-27');g=book();assert.deepEqual(g.ready().map(d=>d.day),['2026-12-28']);assert(g.opened('2026-12-27'));
  assert(g.news('yard')&&g.news('flat'));for(const n of ['battle','climb','bike'])g.tried('yard',n);assert(!g.news('yard'),'every card of the yard was tapped');assert(g.news('flat'));g=book();assert(!g.fresh('yard','battle')&&g.fresh('flat','shelf'));
  begin('2027-01-04');assert(!book().news('flat'),'not new for ever');
  // «Кто играет?» opens by itself, but not over the gifts: not at the first start of a day, not as long as a gift waits.
  kept=null;begin('2026-12-26');assert(book().first(),'nobody has seen the grey gifts yet');assert(!book().first(),'once is enough while all of them are shut');
  begin('2026-12-27');for(let i=0;i<3;i++)assert(book().first(),'a gift waits');g=book();g.unwrap('2026-12-27');assert(!g.first()&&!book().first());begin('2026-12-28');assert(book().first());
  for(const d of days)book().unwrap(d.day);begin('2027-01-04');assert(!book().first(),'nothing to see there any more');calendar.all=true;assert(!giftBook({read:()=>null,write(){}}).first());calendar.all=false;
  for(const bad of [null,5,'x',{open:7,seen:{}},{open:[1,null,'2026-12-27'],seen:[{}]}]){kept=bad;begin('2026-12-27');const q=book();q.ready();q.fresh('yard','gym');q.tried('yard','gym')}
}
// ---- Beside what stands there although it is shut a sign says when, and nothing else happens.
for(const day of ['2026-12-26','2026-12-31']){
  begin(day);const said=[],y=post({season:'winter',given:{shut:yard.shut,sign:(n,d)=>signOf('yard',n,d)}}),p=y.join('girl','A');y.run(1);
  for(const n of ['swing','spin','climb','gym','hoop']){const g=p.walk.games.all.find(g=>g.name===n);if(day>'2026-12-30'){assert(!g.shut);continue}
    const o=g.offers(p.walk.lead())[0];assert(o&&o.icon==='lock'&&/^Откроется (завтра|\d+ декабря)$/.test(o.label),n);const b=p.walk.lead();b.x=o.at.x;b.z=o.at.z;assert.equal(o.id,'door-'+n);o.tap();y.run(.3);assert(!p.walk.games.busy()&&!p.walk.games.rounds.now(),n+' has begun')}
}
// ---- A friend's page may be of yesterday, or of 1.19.0 with its fixed doors, which are those of the 26th: a round that is
// shut for him he does not hear of, and never of another one instead. Whoever has the door open plays, and it ends for all.
{
  const dates=['2026-12-26'].concat(days.map(d=>d.day)),doorsOf=day=>{begin(day);const l=rules.filter(r=>yard.shut(r[0])).map(r=>r[0]);return n=>l.indexOf(n)>=0},heard=(p,name)=>{const r=p.walk.games.rounds.now();return !r?'':r.name===name?'yes':r.name};
  for(const a of dates)for(const b of dates){const given={},y=post({season:'winter',given});given.shut=doorsOf(a);const p=y.join('girl','A');given.shut=doorsOf(b);const q=y.join('dog','B');y.run(1);
    for(const c of p.walk.games.rounds.cards){const known=q.walk.games.rounds.cards.some(d=>d.name===c.name);assert(p.walk.games.rounds.start(c.name),c.name);y.run(.6);assert.equal(heard(q,c.name),known?'yes':'','the page of '+a+' calls '+c.name+', what the page of '+b+' hears');p.walk.games.rounds.quit();y.run(.6);assert.equal(heard(p)+heard(q),'')}}
  // «Паровозик» has the number 0: it is the only round that 1.19.0 knows.
  const told=[],y=post({season:'winter'}),p=y.join('girl','A'),q=y.join('dog','B');y.run(1);p.walk.games.rounds.start('worm');y.run(.5);for(const [h,n,v] of q.heard)if(n==='game'&&list[v[0]][0]==='rounds'&&v[1]===1)told.push(v[2]);assert(told.length&&told.every(n=>n<16),'the number of the only round of 1.19.0: '+told)
}
begin('2026-12-26');
console.log('PASS · shut games have no button and no medal, but a grey card with their day; each has one door, and all are open on the last day');
