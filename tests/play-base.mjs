// What all the later games share: tickets, «Профи», the moving green part, and a round that costs a ticket.
import assert from 'node:assert/strict';
import {makeTickets,freely,defaults} from '../src/tickets.js';
import {makePro} from '../src/pro.js';
import {makeSkill} from '../src/skill.js';
import {makeRounds} from '../src/rounds.js';

let clock=1000,store=null;const memory={now:()=>clock,read:()=>store&&JSON.parse(store),write:v=>{store=JSON.stringify(v)}};
let t=makeTickets(memory);
assert(t.take('bike')&&t.take('bike')&&t.count()===0,'as long as there are no sums everything is free');
assert.equal(t.trials('bike'),3,'and nothing is counted');
t.ready=true;
assert(t.take('worm')&&t.take('worm')&&t.take('worm'),'three goes for nothing');assert(!t.take('worm')&&!t.can('worm'));
assert(t.take('swing'),'what is not in the list never costs');
let asked=[],went=0;t.ask=(id,then)=>asked.push([id,then]);
assert.equal(t.fee('worm',()=>went++),false);assert.equal(went,0);t.earn(2);asked[0][1]();assert.equal(went,1);assert.equal(t.count(),1);
assert(t.take('bike')&&t.left('bike')===900&&t.trials('bike')===2);clock+=600;assert(t.take('bike')&&t.trials('bike')===2,'still paid for');clock+=301;assert(t.take('bike')&&t.trials('bike')===1);
t.take('worm');assert.equal(t.count(),0);t.back('worm');assert.equal(t.count(),1,'nobody came: it is given back');t.back('worm');assert.equal(t.count(),1,'only once');
clock+=3600*10;assert.equal(t.count(),3,'one an hour, three at most');t.earn(4);clock+=7200;assert.equal(t.count(),7,'earned ones are not cut off');
const same=makeTickets(memory);same.ready=true;assert.equal(same.count(),7);assert.equal(same.trials('bike'),1);
clock-=1e6;assert.equal(t.count(),7);clock+=3600;assert.equal(t.count(),7);
t.rules({on:false});assert(t.can('worm')&&!t.asks('worm'));assert.equal(defaults.on,true);
store='{"n":"many","used":5,"till":null}';const odd=makeTickets(memory);odd.ready=true;assert.equal(odd.count(),0);assert(odd.take('worm'));
assert(freely.fee('worm',()=>went++)&&went===2);

let kept=null,shown=[];const p=makePro({read:()=>kept,write:v=>{kept=JSON.parse(JSON.stringify(v))},show:q=>shown.push(q.id)});
assert(!p.open('sleigh')&&p.grant('sleigh','Санки')&&!p.grant('sleigh')&&p.open('sleigh'));assert.deepEqual(shown,['sleigh']);
assert(p.record('lap',50,true)&&!p.record('lap',60,true)&&p.record('lap',44,true)&&p.best('lap')===44);assert(p.record('hits',3)&&!p.record('hits',2)&&p.best('none')===null);
assert(makePro({read:()=>kept}).open('sleigh'));

let seed=7;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),s=makeSkill({wide:.18,random}),places=[0,0,0];let last=-1;
for(let i=0;i<300;i++){const z=s.zone();assert(z.from>=.119&&z.to<=.941&&z.to-z.from>.17&&z.to-z.from<.19,JSON.stringify(z));assert.notEqual(z.place,last);last=z.place;places[z.place]++}
assert(places.every(n=>n>60),places.join());for(let i=0;i<3;i++)s.done(false);assert(s.help>1.1);for(let i=0;i<40;i++)s.done(true);assert(s.help>=.72&&s.help<.8);

// A round that costs a ticket: who calls pays, and gets it back when nobody comes.
clock=5000;store=null;const purse=makeTickets(memory);purse.ready=true;purse.rules({trials:0});purse.earn(2);const events=[];
const heroes=['girl','dog'],w={me:()=>'girl',here:h=>heroes.includes(h),live:h=>h==='girl',mine:()=>true,season:()=>'winter',random,stop(){}};
let friends=true;const r=makeRounds({w,tickets:purse,emit:(n,d)=>events.push(n+(d.why||''))});r.add('worm',{title:'x',icon:'x',ticket:'worm',bots:true,phases:[['go',5]],ok:()=>true});
assert(r.start('worm'));assert.equal(purse.count(),1);r.quit();assert.equal(purse.count(),2,'called off before it began');
assert(r.start('worm'));for(let i=0;i<200&&(!r.now()||!r.now().at);i++)r.tick(.1);assert.equal(r.now().key,'go');r.quit();assert.equal(purse.count(),1,'it had begun');
assert(r.start('worm'));for(let i=0;i<300;i++)r.tick(.1);assert.equal(purse.count(),0);let offered=0;purse.ask=(id,then)=>{offered++;purse.earn(1);then()};
assert.equal(r.start('worm'),false);assert.equal(offered,1);assert(r.now(),'after the sums it begins');
console.log('play base: ok');
