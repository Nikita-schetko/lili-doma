// The map of the yard: two sheets, one for each side of the house. Every place
// is big enough for a finger and leads to ground where a girl can stand. Also:
// the sounds never pile up.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {yardNavigation} from '../src/yard/nav.js';
import * as L from '../src/yard/layout.js';
import {sheets,sheetOf,standAt,placeFlags,placeFriends,showYardMap} from '../src/yard/yard-map.js';
import {makeYardSounds} from '../src/yard/yard-sounds.js';

const nav=yardNavigation(),card={w:880,h:909},finger=44*card.w/560,both=Object.keys(sheets);
const reach=(p,name)=>{
  const q=standAt(p);
  assert(nav.valid(q.x,q.z,.3),name+' is not walkable');
  const way=nav.path(L.spawn.girl,[q]),end=way[way.length-1]||L.spawn.girl;
  assert(Math.hypot(end.x-q.x,end.z-q.z)<.45,name+' cannot be reached');
  return Math.hypot(q.x-p.x,q.z-p.z)
};
// ---- Places
const inside=(shape,x,z)=>shape.reduce((odd,[ax,az],i)=>{
  const [bx,bz]=shape[(i+1)%shape.length];
  return az>z!==bz>z&&x<ax+(bx-ax)*(z-az)/(bz-az)?!odd:odd
},false);
assert.deepEqual(both,['yard','front']);
const share={};
for(const id of both){
  const {zones,project}=sheets[id];
  for(const z of zones){
    assert(reach(z.to,z.name)<.7,z.name+' leads somewhere else');
    assert(inside(z.shape,z.to.x,z.to.z),z.name+' leads outside itself');
    assert.equal(sheetOf(z.to),id,z.name+' leads to the other sheet');
    const p=z.shape.map(([x,zz])=>project({x,z:zz})),X=p.map(q=>q.x),Y=p.map(q=>q.y);
    assert(Math.max(...X)-Math.min(...X)>=finger&&Math.max(...Y)-Math.min(...Y)>=finger,z.name+' is too small for a finger');
    assert(Math.min(...X)>20&&Math.max(...X)<card.w-20&&Math.min(...Y)>95&&Math.max(...Y)<card.h-140,z.name+' leaves the card')
  }
  assert.equal(new Set(zones.map(z=>z.name)).size,zones.length,'two places share a name');
  assert.equal(new Set(zones.map(z=>z.id)).size,zones.length,'two places share an id');
  let ground=0,covered=0;
  for(let x=L.site.x0+.35;x<L.site.x1;x+=.5)for(let z=L.site.z0+.35;z<L.site.z1;z+=.5){
    const n=zones.filter(q=>inside(q.shape,x,z)).length;
    assert(n<2,'two places overlap at '+x+','+z);
    // Together the two sheets answer for the whole world, not a step is left out.
    if(nav.valid(x,z,.3)&&sheetOf({x,z})===id){ground++;covered+=n}
  }
  share[id]=covered/ground;
  assert(ground>2000&&share[id]>.99,id+': only '+Math.round(100*share[id])+'% of '+ground+' answer a tap')
}
// Every place that the game names in front of the house can be pressed there.
for(const z of L.front.zones)assert.equal((sheets.front.zones.find(q=>q.id===z.id)||{}).name,z.name,z.name+' is not on the sheet');
assert(sheets.yard.zones.some(z=>z.id==='arch'),'the passage opens on both sheets');
// ---- Errands can be anywhere on the walk, and so can the neighbours
const bins=[...L.props,...L.front.props].filter(p=>p.kind==='bin'),errands=[...L.sniffs,...L.toilets,...L.pigeons,...bins];
errands.forEach((p,i)=>assert(reach(p,'errand '+i)<1.1));
const people=[
  ...L.front.dogs.map(d=>({id:d.id,kind:'dog',name:d.name,icon:'lili',spots:d.route.map(([x,z])=>({x,z})).concat(L.front.chaseSpots)})),
  ...L.front.cats.map(d=>({id:d.id,kind:'cat',name:d.name,icon:'mouse-icon',spots:[d.perch,d.safe,d.ground]}))
];
people.forEach(q=>q.spots.forEach(p=>assert(reach(p,q.name)<2.2,q.name+' is too far away')));
let seed=11;const rnd=(a,b)=>a+(b-a)*((seed=Math.imul(seed,48271)%2147483647,Math.abs(seed)/2147483647));
const any=id=>{for(;;){const p=standAt({x:rnd(L.site.x0,L.site.x1),z:rnd(L.site.z0,L.site.z1)});if(sheetOf(p)===id)return p}};
const ids=['sniff','toilet','water','ball','pigeons'],pick=list=>list[Math.floor(rnd(0,list.length))];
const apart=(list,others,slack,name)=>list.forEach((a,k)=>{
  assert(a.x>30&&a.x<850&&a.y>100&&a.y<734,name+' leaves the map');
  [...list.slice(k+1),...others].forEach(b=>assert(Math.hypot(a.x-b.x,a.y-b.y)>a.r+b.r-slack,name+' is hidden'))
});
for(const id of both)for(let i=0;i<300;i++){
  const sheet=sheets[id],here=list=>list.filter(p=>sheetOf(p)===id),sniffs=here(L.sniffs),toilets=here(L.toilets);
  const spots=[sniffs[i%sniffs.length],toilets[i%toilets.length],...id==='yard'?[{x:L.water.standX,z:L.water.standZ},{x:-12.5,z:-26.5},L.pigeons[i%4]]:[pick(here(bins))]];
  const g=sheet.project(any(id)),pair=[{...g,r:24},{x:g.x+50,y:g.y,r:24}];
  // On the busiest day everybody is a friend and is at home.
  const crowd=id==='front'?placeFriends(people.map(q=>({...q,...pick(q.spots),known:i%2===0||rnd(0,1)<.5})),pair,sheet):[];
  apart(crowd,pair,9,'a neighbour');
  apart(placeFlags(spots.map((p,k)=>({...p,id:ids[k],done:!!(i>>k&1)})),[...pair,...crowd],sheet),[],9,'a flag')
}
// ---- The picture itself
const texts=['../src/map.js','../public/index.html'].map(f=>readFileSync(new URL(f,import.meta.url),'utf8'));
const interfaceText=readFileSync(new URL('../src/yard/yard-ui.js',import.meta.url),'utf8');
const taken=new Set([...texts.join('').matchAll(/ id="([\w-]+)"/g)].map(m=>m[1]));
for(const m of interfaceText.matchAll(/icon\('(\w+)'/g))taken.add(m[1]+'-icon');
for(const m of interfaceText.matchAll(/(?:button|small)\('([\w-]+)'/g))taken.add(m[1]);
// Whatever the button and the bubble of a played cat may show is drawn somewhere: a missing picture is an empty button.
{
  const {makeWalk}=await import('../src/yard/walk.js'),{makeFriends}=await import('../src/yard/friends.js'),{makeWinterPlay}=await import('../src/yard/winter-play.js');
  const drawing=['../src/yard/friends-ui.js','../src/yard/yard-ui.js','../src/yard/antic-icons.js'].map(f=>readFileSync(new URL(f,import.meta.url),'utf8')).join('');
  const drawn=id=>new RegExp("(?:icon|symbol)\\('"+id.replace(/-icon$/,'')+"(?:-icon)?'").test(drawing)||new RegExp('id="'+id+'"').test(drawing)||/^(dog|cat)-/.test(id)&&new RegExp("\\b"+id.slice(4)+"\\b").test(drawing);
  assert(!drawn('nonsense-icon')&&!drawn('cat-nessie'));
  const w=makeWalk({nav,season:'summer'});w.guests=makeFriends({walk:w,nav});w.tom=makeWinterPlay({walk:w,nav});w.swap('cat');let n=0;
  for(const known of [false,true])for(const a of w.guests.everyone){
    const p=a.ground||a;a.known=known;for(let i=0;i<40;i++){const q={x:p.x+1.9*Math.sin(i),z:p.z+1.9*Math.cos(i)};if(nav.valid(q.x,q.z,.3)){Object.assign(w.cat,q,{y:.018});break}}
    const o=w.guests.offers(w.cat).find(o=>o.at===a||o.at===a.ground);assert(o,a.id+' has nothing for a cat');
    assert(o.label&&o.label.length<13&&drawn(o.icon+'-icon')&&drawn(o.face),o.label+' has no picture '+[o.icon,o.face]);n++;
    if(!known){for(const q of w.guests.everyone)if(q!==a)q.known=true;w.tick(1/60,{x:0,z:0});const v=w.tom.wish(true);assert(v&&drawn(v.icon+'-icon'),'a wish without a picture');for(const q of w.guests.everyone)q.known=false}
  }
  assert.equal(n,22);assert(w.tom.pranks.every(q=>drawn(q.icon+'-icon')))
}
// Ryzhik sees himself: every picture with Winter in it has a twin in ginger, and nothing grey is left there.
{
  const {anticIcons}=await import('../src/yard/antic-icons.js'),{gameIcons}=await import('../src/yard/game-icons.js'),{redIcons,redId}=await import('../src/yard/icons-red.js');
  const own=anticIcons+gameIcons,twins=redIcons(own),mine=[...twins.matchAll(/<symbol[^>]* id="([\w-]+)"[^>]*>([\s\S]*?)<\/symbol>/g)];
  const winter=own.split('</symbol>').filter(s=>/#8b7b77/.test(s)&&!/#c4622a/.test(s)).map(s=>s.match(/id="([\w-]+)"/)[1]);
  assert(winter.length>=8&&winter.every(id=>mine.some(m=>m[1]===redId(id))),'without a twin: '+winter.filter(id=>!mine.some(m=>m[1]===redId(id))));
  for(const [,id,body] of mine){assert(!/#8b7b77|#83def9|#f3e4cf/.test(body),id+' is still Winter');assert(/#f2a450/.test(body),id+' is not ginger')}
  assert(/redIcons\(icons\+anticIcons\+gameIcons\)/.test(interfaceText),'the twins are not in the page');for(const what of ['act','prank','wish'])assert(new RegExp("set\\('"+what+"',[^;]*\\+ginger").test(interfaceText),what+' keeps the face of the other cat')
}
const glade={x:-15,z:58},porch=L.spawn.girl;
function draw(season,{done=[],girl=porch,friends,front=[],...more}={}){
  const picked=[],tasks=[...ids.slice(0,4),season==='winter'?'tree':'pigeons'].map((id,i)=>{
    const spots=L.sniffs.filter(q=>sheetOf(q)===(front.includes(id)?'front':'yard'));
    return {id,icon:id,name:'Дело '+i,done:done.includes(id),x:spots[i].x,z:spots[i].z}
  });
  const holder={html:'',nodes:[],
    get innerHTML(){return this.html},set innerHTML(v){this.html=v;this.nodes=[]},
    querySelectorAll(q){
      const key=q.slice(1,-1);
      return [...this.html.matchAll(new RegExp(key+'="(\\w+)"','g'))].map(m=>{
        const on={},el={getAttribute:()=>m[1],addEventListener:(n,f)=>on[n]=f,on,key,value:m[1]};this.nodes.push(el);return el
      })
    }};
  showYardMap(holder,{girl,dog:{x:girl.x+1,z:girl.z},season,tasks,friends,...more,onSelect:(p,name,id)=>picked.push({p,name,id})});
  return {holder,picked,tasks,html:holder.html,nodes:holder.nodes}
}
const event=key=>({key,stopped:0,preventDefault(){this.stopped++},stopPropagation(){this.stopped++}});
const opened=html=>html.match(/data-sheet="(\w+)" role="tab" aria-selected="true"/)[1];
const count=(html,what)=>(html.match(new RegExp('data-'+what+'="\\d+" role="button" tabindex="0" focusable="true" aria-label="[^"]+"','g'))||[]).length;
const friends=people.map((q,i)=>({id:q.id,kind:q.kind,name:q.name,icon:q.icon,known:i%2===0,...q.spots[0]}));
const met=friends.filter(q=>q.known||q.kind==='dog');
for(const season of ['summer','winter'])for(const [id,girl] of [['yard',porch],['front',glade]]){
  const all=draw(season,{done:['water'],front:['ball','sniff'],girl,friends}),{html,nodes,picked,tasks}=all,{zones}=sheets[id];
  assert.equal(opened(html),id,'the map opens where the girl is');
  const own=[...html.matchAll(/ id="([\w-]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(own).size,own.length,'an id repeats');
  own.forEach(id=>assert(!taken.has(id),id+' is already used on the page'));
  [...html.matchAll(/(?:href="#|url\(#)([\w-]+)/g)].forEach(([,id])=>assert(own.includes(id)||taken.has(id),'nothing is called '+id));
  assert(!/NaN|undefined|Infinity|null/.test(html),'a number is missing');
  const open=[];
  for(const [,close,name,self] of html.matchAll(/<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g))close?assert.equal(open.pop(),name):self||open.push(name);
  assert.equal(open.length,0);
  // An errand has its flag on its own sheet and a line in the list on both.
  const local=tasks.filter(t=>sheetOf(t)===id);
  assert(local.length&&local.length<tasks.length);
  assert.equal(count(html,'zone'),zones.length);assert.equal(count(html,'task'),local.length);
  assert.equal(count(html,'friend'),id==='front'?met.length:0,'the neighbours live on the street side');
  tasks.forEach((t,i)=>assert.equal(nodes.filter(el=>el.key==='data-task'&&el.value===String(i)).length,local.includes(t)?2:1));
  assert(html.includes('>Дело 2</text>')&&html.includes('Куда гуляем?')&&html.includes('viewBox="0 0 880 909"')&&html.includes('Мы здесь'));
  if(id==='yard'){
    assert(html.includes('aria-label="Дело 2, сделано"'));
    for(const e of L.entrances)assert(html.includes('>'+e.id+'</text>'),'no number on door '+e.id)
  }else{
    assert(html.includes('>Школа</text>')&&html.includes('#ym-bus')&&html.includes('#ym-shelter')&&html.includes('#ym-lime')&&html.includes('#ym-stump')&&html.includes('#ym-log'));
    assert.equal((html.match(/#ym-(car|van)" transform="translate\([^)]+\)[^"]*scale/g)||[]).length,L.front.cars.length+1,'a parked car is missing, the guests have one more');
    for(const q of friends){
      const shown=html.includes('aria-label="'+q.name+'"');
      assert.equal(shown,q.known,q.name+(shown?' was not met yet':' is a friend'))
    }
    assert.equal((html.match(/>\?<\/text>/g)||[]).length,friends.filter(q=>q.kind==='dog'&&!q.known).length,'strange dogs are a question, strange cats a secret');
    assert(html.includes('href="#lili-icon"')&&html.includes('href="#mouse-icon"'))
  }
  // Two tabs, big enough, and the way back to the first sheet.
  const other=id==='yard'?'front':'yard',sizes=[...html.matchAll(/<rect x="[\d.]+" y="[\d.]+" width="([\d.]+)" height="([\d.]+)" rx="[\d.]+" fill="#(?:c5f1e2|ffd55e)" stroke="#(?:1a9c8e|a4603d)" stroke-width="3"\/>\s*<g pointer-events="none">/g)];
  assert.equal(sizes.length,2);sizes.forEach(m=>assert(m[1]>=finger&&m[2]>=finger,'a tab is too small'));
  assert(html.includes('>Двор</text>')&&html.includes('>Перед домом</text>'));
  for(const el of nodes){
    if(el.key==='data-sheet')continue;
    const n=picked.length;
    el.on.click(event());el.on.keydown(event('Enter'));el.on.keydown(event(' '));
    el.on.keydown(event('Tab'));el.on.keydown({...event('Enter'),repeat:true});
    assert.equal(picked.length,n+3);
    if(el.key==='data-zone')assert.equal(picked[n].name,zones[el.value].name);
    if(el.key==='data-friend')assert.equal(picked[n].name===friends[el.value].name,friends[el.value].known)
  }
  picked.forEach(({p,name})=>assert(nav.valid(p.x,p.z,.3)&&name));
  const before=picked.length,tab=to=>all.holder.nodes.find(el=>el.key==='data-sheet'&&el.value===to);
  tab(id).on.click(event());assert.equal(all.holder.html,html,'the open sheet stays');
  for(let i=0;i<3;i++){
    tab(other).on.click(event());assert.equal(opened(all.holder.html),other);assert(!all.holder.html.includes('Мы здесь'));
    const twin=all.holder.nodes.find(el=>el.key==='data-zone'&&el.value==='0');
    twin.on.click(event());assert.equal(picked[picked.length-1].name,sheets[other].zones[0].name);
    tab(id).on.keydown(event('Enter'));assert.equal(opened(all.holder.html),id)
  }
  assert.equal(picked.length,before+3,'old sheets do not answer')
}
assert.equal(opened(draw('summer',{girl:{x:-10.6,z:33}}).html),'yard');assert.equal(opened(draw('summer',{girl:{x:-10.6,z:38}}).html),'front');
assert.equal(count(draw('summer',{girl:glade}).html,'friend'),0,'the map works without neighbours');
assert(draw('summer',{done:ids}).html.includes('можно домой'));
// Our car, and Grandma's face where the two wait: a badge on the street side, a line in the list on both.
{
  const {post}=await import('../src/yard/grand-kit.js'),{gameIcons}=await import('../src/yard/game-icons.js');
  const car={x:L.front.kadjar.x,z:L.front.kadjar.z,name:'Наша машина'},hosts={x:post.x,z:post.z,name:'Бабушка и дедушка'};
  assert(gameIcons.includes('id="grand-gran-icon"'));
  for(const season of ['summer','winter'])for(const [id,girl] of [['yard',porch],['front',glade]]){
    const {html,nodes,picked}=draw(season,{girl,friends,car,hosts}),mine=nodes.filter(el=>el.key==='data-hosts');
    assert(!/NaN|undefined|null/.test(html));assert.equal(mine.length,id==='front'?2:1);assert(html.includes('#grand-gran-icon"'),'her face is missing');
    assert.equal(nodes.filter(el=>el.key==='data-car').length,mine.length,'our own car is still there');
    for(const el of mine){el.on.click(event());const q=picked.pop();assert.equal(q.id,'hosts');assert.equal(q.name,hosts.name);assert(Math.hypot(q.p.x-post.x,q.p.z-post.z)<.8&&nav.valid(q.p.x,q.p.z,.3),'the way does not end before them')}
  }
}

// ---- Sounds: optional, quiet when told so, and one timer for the air
const names='door flap coo slurp pour rustle bin throw catch leash bell crunch grass step sniffs fanfare bark-spitz bark-dachshund bark-corgi bark-labrador bark-husky bark-bulldog howl snore purr cat hiss echo nose tug squeak pass bus shutter friend car-beep car-trunk car-honk car-tick car-reverse car-wipers car-splash car-sponge car-brush car-belt car-shake car-disco quack balloon surprise climb plop snuffle sneeze clap boing whirl fluff brr whoosh splat splash giggle swoop creak flutter lap smooch flaps patter dizzy thump rub gasp oof cat-yikes cat-thud cat-bonk cat-scamper cat-skid cat-huff cat-sorry cat-lick cat-shake season-snow season-sun season-card season-stay season-rest'.split(' ');
const all=s=>{names.forEach(n=>s.play(n));s.play('howl',1,{note:2});s.play('cat',1,null);s.engine(true,3);s.engine(true);s.stop('car-disco');s.stop('door');s.engine(false);s.ambience(true,'winter');s.ambience(true,'winter','front');s.setEnabled(false);s.setEnabled(true);s.ambience(false,'winter')};
all(makeYardSounds());
let contexts=0,started=0,running=0,state='running';
const param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(v){assert(v>0)},setTargetAtTime(){},cancelScheduledValues(){}});
const node=()=>({connect(){},frequency:param(),gain:param(),Q:param(),playbackRate:param(),
  start(){started++;this.on=true;running++},stop(){if(this.on&&!this.ends){this.ends=true;running--}}});
class Fake{
  constructor(){contexts++;this.sampleRate=8000;this.currentTime=0;this.destination={}}
  get state(){return state}
  resume(){return Promise.reject(new Error('not now'))}
  createGain(){return node()}createOscillator(){return node()}createBufferSource(){return node()}createBiquadFilter(){return node()}
  createBuffer(c,n){return {getChannelData:()=>new Float32Array(n)}}
}
globalThis.window={AudioContext:Fake};
const timers=new Map(),real=[globalThis.setTimeout,globalThis.clearTimeout];let tid=0;
globalThis.setTimeout=(f,ms)=>{timers.set(++tid,{f,ms});return tid};globalThis.clearTimeout=id=>timers.delete(id);
const fire=()=>{const [id,q]=[...timers][0];timers.delete(id);q.f()};
try{
  const s=makeYardSounds();
  assert.equal(contexts,0,'the context waits for the first sound');
  names.forEach(n=>{const before=started;s.play(n);assert(started>before,n+' is silent');const after=started;s.play(n);assert.equal(started,after,n+' repeats at once')});
  s.play('constructor');s.play('nothing');s.play('door',NaN);
  // Other notes and other cats have a voice of their own.
  for(const [name,key,n] of [['howl','note',3],['cat','voice',5],['giggle','voice',4],['lap','n',5]]){
    for(let i=1;i<n;i++){const before=started;s.play(name,1,{[key]:i});assert(started>before,name+' '+i+' is silent');const after=started;s.play(name,1,{[key]:i});assert.equal(started,after)}
    if(name==='howl'){const before=started;s.play(name,1,{note:0,lili:true});assert(started>before,'Lili does not sing along')}
    for(const odd of [-3,99,1.5,NaN,'x',null])s.play(name,1,{[key]:odd})
  }
  for(const [name,options,what] of [['quack',{voice:1},'the ducklings'],['slurp',{voice:1},'the lick'],['car-trunk',{open:false},'the closing door']]){
    const before=started;s.play(name,1,options);assert(started>before,what);const after=started;s.play(name,1,options);assert.equal(started,after)
  }
  assert.equal(contexts,1);assert.equal(running,0,'every note ends');
  // The tune of the mirror ball is long and still only a handful of nodes. Called
  // off, it may begin again at once.
  s.stop('car-disco');{const before=started;s.play('car-disco');assert(started>before&&started-before<16,'the tune is made of '+(started-before)+' nodes')}
  s.stop('car-disco');s.stop('car-disco');assert.equal(running,0);
  // One engine for the whole ride, called on every frame.
  for(let i=0;i<400;i++)s.engine(true,i/60);
  const motor=running;assert(motor>0&&motor<6,'the engine is made of '+motor+' nodes');
  for(const odd of [NaN,-3,1e9,'x',undefined])s.engine(true,odd);
  assert.equal(running,motor);
  s.setEnabled(false);assert.equal(running,0,'a silent engine');s.engine(true,4);assert.equal(running,0);
  s.setEnabled(true);assert.equal(running,motor,'the engine comes back with the sound');
  s.ambience(true,'summer','front');s.ambience(true,'winter','front');assert.equal(running,motor+6,'another place does not stop it');
  s.engine(false);s.engine(false);assert.equal(running,6);
  s.engine(true,2);s.ambience(false);assert.equal(running,0,'nobody drives after the walk');s.setEnabled(true);assert.equal(running,0);
  for(let i=0;i<9;i++)s.ambience(true,'winter');
  assert.equal(timers.size,1);assert.equal(running,3,'one wind with two slow waves');
  for(let i=0;i<20;i++){fire();assert.equal(timers.size,1);assert.equal(running,3)}
  s.ambience(true,'summer');assert.equal(timers.size,1);assert.equal(running,0,'no winter wind in summer');
  const before=started;fire();assert(started>before,'a bird');
  // In front of the house the street hums, however often one asks.
  for(let i=0;i<9;i++)s.ambience(true,'summer','front');
  assert.equal(timers.size,1);assert.equal(running,3,'one street with two slow waves');
  for(let i=0;i<20;i++){fire();assert.equal(timers.size,1);assert.equal(running,3)}
  s.ambience(true,'winter','front');assert.equal(running,6,'wind and street');assert.equal(timers.size,1);
  for(let i=0;i<20;i++){const [id]=[...timers.keys()];s.ambience(true,'winter',i%2?'front':'yard');assert.equal([...timers.keys()][0],id,'the timer goes on');assert.equal(running,i%2?6:3)}
  s.ambience(true,'winter');assert.equal(running,3,'the street stays behind the house');
  s.ambience(true,'winter');s.setEnabled(false);assert.equal(timers.size,0);assert.equal(running,0);
  const quiet=started;s.play('fanfare');s.ambience(true,'summer');assert.equal(started,quiet);assert.equal(timers.size,0);
  s.setEnabled(true);s.setEnabled(true);assert.equal(timers.size,1,'the air comes back');
  s.ambience(false);assert.equal(timers.size,0);s.setEnabled(false);s.setEnabled(true);assert.equal(timers.size,0);
  // A sleeping context must not collect a whole minute of sounds.
  state='suspended';const asleep=makeYardSounds(),n=started;
  names.forEach(q=>asleep.play(q));assert(started>n&&started-n<40,'too much is waiting: '+(started-n))
}finally{[globalThis.setTimeout,globalThis.clearTimeout]=real;delete globalThis.window}
console.log('PASS · '+both.map(id=>sheets[id].zones.length).join(' + ')+' places on two sheets, '+both.map(id=>Math.round(100*share[id])).join('% and ')+'% of the ground answers, '+names.length+' sounds');
