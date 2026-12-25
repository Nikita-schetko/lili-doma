// Plays whole walks without a screen: a child who follows the bubble, one who
// mashes everything, slow and fast tablets, both seasons, both characters.
import assert from 'node:assert/strict';
import {makeWalk} from '../src/yard/walk.js';
import {yardNavigation} from '../src/yard/nav.js';
import {makeFriends} from '../src/yard/friends.js';
import {makeGames,list as games} from '../src/yard/games.js';
import {makeKeep} from '../src/yard/keep.js';
const nav=yardNavigation();
let seed=11;const random=()=>(seed=(Math.imul(seed,48271)>>>0)%2147483647)/2147483647;
const own={spin:'carousel',swing:'swing',gym:'gym'};
// Free but for the thing with this name.
const free=(p,r,but)=>nav.blocks.every(b=>b.id===but||!(p.x>b.x0-r&&p.x<b.x1+r&&p.z>b.z0-r&&p.z<b.z1+r))&&nav.rounds.every(c=>c.id===but||Math.hypot(p.x-c.x,p.z-c.z)>=c.r+r);
const steady=(w,why)=>{
  for(const [n,a] of [['girl',w.girl],['dog',w.dog]]){
    assert([a.x,a.y,a.z,a.heading,a.pace].every(Number.isFinite),n+' is NaN '+why);
    // Lili may stand on a bench or in the sandbox. Then she is above it, not inside.
    // Nor is it a mistake that she sits in the middle of a bush in «Прятки», see yard-seek.mjs.
    const sits=w.games&&w.games.find('seek'),in_=!!sits&&sits.now.on&&!!sits.now.st[n]&&(sits.now.st[n].mode==='place'||!!sits.now.st[n].pop);
    // Whoever pushes the carousel or the swing stands right at it: there only this one thing does not count, and
    // only as long as the game has him. All the rest of the yard does.
    const at=w.games&&Object.keys(own).find(g=>w.games.find(g)&&w.games.find(g).has(a));
    if(a.y<.1&&!in_)assert(nav.valid(a.x,a.z,.15)||at&&free(a,.15,own[at]),n+' is inside something '+why+' '+a.x.toFixed(2)+','+a.z.toFixed(2))
  }
  // On the strap or off it: then she runs for a ball, comes back with it, or sees to a smell of her own.
  // While Lili looks for her, and until she has come back from her hiding place, the girl may be farther away.
  const game=w.games&&w.games.find('lili');if(game&&game.now.phase)w.sought=w.time+5;
  // In «Прятки» they run to opposite ends of the yard, and it takes a while until she has caught up.
  if(w.games&&w.games.find('seek')&&w.games.find('seek').now.on){w.sought=w.time+30;return}
  if(w.time<(w.sought||-1)&&w.sought-w.time>5)return;
  assert(Math.hypot(w.girl.x-w.dog.x,w.girl.z-w.dog.z)<(w.loose()?w.time<(w.sought||-1)?25:17:w.length+1.3),'the leash is '+Math.hypot(w.girl.x-w.dog.x,w.girl.z-w.dog.z).toFixed(1)+' m '+why)
};
function outing(season,fps,who){
  const log=[],emit=(n,d)=>{if(!/^(fill|lap|clip|hands|arms)$/.test(n))log.push(n);if(n==='bark'&&w.guests)w.guests.hear()},w=makeWalk({nav,season,random,emit});
  w.guests=makeFriends({walk:w,nav,random,emit});
  // The errands and what the girl does with them. All games together: yard-together.mjs.
  w.games=makeGames({walk:w,nav,season,random,keep:makeKeep(),emit,games:games.filter(([name])=>/^(girl|pets)$/.test(name))});
  if(who==='dog')w.swap();
  const dt=1/fps;let worst=0,used=0;
  for(let t=0,pause=0;t<600;t+=dt){
    const lead=w.who==='dog'?w.dog:w.girl;
    w.tick(dt,{x:0,z:0});steady(w,season+' '+fps+' '+who+' t='+t.toFixed(1)+' '+w.act);
    worst=Math.max(worst,Math.hypot(w.girl.x-w.dog.x,w.girl.z-w.dog.z));
    if(w.busy()&&!(w.action()&&pause<=0)){pause=Math.max(pause-dt,0);if(!w.guests.prompt())pause=.4;continue}
    if((pause-=dt)>0)continue;
    if(log.includes('leave'))break;
    const want=w.wish(),a=w.action();
    // Her own voice comes before the first errand.
    if(want.voice){assert(w.games.voice('girl'),'nobody hears her');pause=1;continue}
    const fits={toilet:['toilet','clean','bin'],sniff:['sniff'],water:who==='girl'?['serve']:['ask','lapUp'],ball:who==='girl'?['toss']:['ask','hand'],tree:['light'],home:['leave'],pigeons:[],friends:['pet','pet-cat','nose','hush','kis','reply','pull','reach','gift']}[want.id];
    // By the water machine Lili may ask for more, however often: a child who follows the bubble goes on.
    if(a&&fits.includes(a.id)&&!(a.id==='ask'&&a.arg!==want.id)){assert(w.use(),'the button works');used++;continue}
    if(want.id==='pigeons'&&Math.hypot(lead.x-want.at.x,lead.z-want.at.z)<1.2){w.flock(1);pause=1;continue}
    if(!w.ordered())w.send(want.at)
  }
  assert(w.tasks.every(t=>t.done),season+' '+fps+' '+who+' unfinished: '+w.tasks.filter(t=>!t.done).map(t=>t.id)+' at '+JSON.stringify([w.girl.x,w.girl.z])+' act '+w.act+' wish '+JSON.stringify(w.wish()));
  assert.equal(log[log.length-1],'leave');
  assert.equal(log.filter(n=>n==='done').length,6);
  for(const pair of [['mess','bagged'],['bagged','binned'],['throw','grab'],['pour','drunk']].concat(season==='winter'?[]:[['grab','give']]))
    assert.equal(log.filter(n=>n===pair[0]).length,log.filter(n=>n===pair[1]).length,pair.join('→'));
  return {time:w.time,worst,used}
}
for(const season of ['summer','winter'])for(const who of ['girl','dog'])for(const fps of [12,30,60]){
  const r=outing(season,fps,who);
  console.log(season,who,fps+' fps',r.time.toFixed(0)+' s,',r.used,'buttons, leash up to',r.worst.toFixed(1),'m')
}
// Mashing: random stick, taps, jumps, swaps and buttons at once.
for(let round=0;round<6;round++){
  const w=makeWalk({nav,season:round%2?'winter':'summer',random});w.guests=makeFriends({walk:w,nav,random});w.games=makeGames({walk:w,nav,season:round%2?'winter':'summer',random,keep:makeKeep()});
  let x=0,z=0;
  for(let i=0;i<9000;i++){
    if(random()<.03){const a=random()*7,k=random()<.3?0:1;x=Math.sin(a)*k;z=Math.cos(a)*k}
    if(random()<.03)w.use();if(random()<.01)w.swap();if(random()<.02)w.hop();if(random()<.02)w.games.voice(w.who);
    if(random()<.01)w.send({x:random()*56-36,z:random()*108-36});
    if(random()<.002)w.stop();
    if(w.over)w.over=false;
    w.tick(random()<.05?.085:.02,{x,z});steady(w,'mashing '+round+'/'+i+' '+w.act)
  }
}
console.log('PASS · 12 complete walks, 54000 random steps')
