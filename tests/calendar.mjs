// The doors of calendar.js: what is shut has no card, no button and no medal, keeps its place in the lists of the network,
// and what is open works beside it; everybody walks about, and nothing falls over.
import assert from 'node:assert/strict';
import {post,nav,random} from './yard-post.mjs';
import {calendar,doors,shutters} from '../src/calendar.js';
import {rules,medals} from '../src/yard/play/rules.js';
import {rules as flat,medals as flatMedals} from '../src/home/rules.js';
import {list} from '../src/yard/games.js';
import {list as homeList,makeHomeGames} from '../src/home/games.js';
const yard=shutters('yard',rules),home=shutters('flat',flat);
for(const p of ['yard','flat'])for(const n of doors[p])assert((p==='yard'?rules:flat).some(r=>r[0]===n),'an open door without a game: '+n);
assert(yard.shut('spin')&&yard.shut('kids')&&!yard.shut('bike')&&!yard.shut('worm')&&!yard.shut('slide')&&!yard.shut('rounds')&&home.shut('cinema')&&!home.shut('hall')&&!home.shut('lessons'));
const left=medals.filter(yard.medal).map(m=>m.id).concat(flatMedals.filter(home.medal).map(m=>m.id));assert(left.length>4&&left.every(id=>/^(bike|sleigh|worm|snow|hunt|lessons|hall)/.test(id)),left.join());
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
  for(const [x,z] of spots){for(const p of all){const b=p.walk.lead();b.x=x+random()-.5;b.z=z+1.4+random()*.6}y.run(.6);for(const p of all){const o=p.walk.action();assert(!o||!rules.some(r=>yard.shut(r[0])&&o.id.indexOf(r[0])===0),'a button of a shut game: '+(o&&o.id));for(const g of p.walk.games.all)assert(!g.shut||!g.tick&&!g.offers&&!g.hear)}}
  y.run(20,()=>({x:random()-.5,z:random()-.5}))
}
{
  const b={x:0,y:.018,z:0,heading:0,speed:0,pace:0,floor:.018,air:false,v:0},host={me:()=>'dog',body:h=>h==='dog'?b:null,here:h=>h==='dog',live:h=>h==='dog',mine:h=>h==='dog',other:()=>false,free:()=>true,nav:{valid:()=>true,move:()=>.018,path:()=>[],blocks:[]},room:()=>'hall',roomOf:()=>'hall',go(){},halt(){},film:()=>false,nooks:null};
  const G=makeHomeGames({host,shut:home.shut,keep:{watch(){},get:()=>0,has:()=>false,add(){}}});assert.equal(G.all.length,homeList.length);assert.deepEqual(G.menu().map(c=>c.id.replace(/[:-].*/,'')).filter(id=>id!=='lessons'&&id!=='hall'),[]);
  for(let i=0;i<200;i++)G.tick(1/30,{x:0,z:0,a:0,f:0});assert.equal(G.extras().length,0);assert.equal(G.find('speaker'),null);G.close()
}
console.log('PASS · shut games have no card, no button, no medal; bike, sleigh, the train, the lessons and the dreams are there');
