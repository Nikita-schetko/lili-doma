// Makes friends with everybody on the street side without a screen: a child who
// presses the yellow button when it appears, and one who mashes everything. Then the
// same for a played cat, who has friends and little films of his own.
import assert from 'node:assert/strict';
const src=process.env.SRC||new URL('../src/yard',import.meta.url).pathname;
const {makeWalk}=await import(src+'/walk.js'),{yardNavigation}=await import(src+'/nav.js'),{makeFriends}=await import(src+'/friends.js');
const {front,site}=await import(src+'/layout.js'),{makeWinterPlay}=await import(src+'/winter-play.js'),{makeHunt}=await import(src+'/hunt.js'),{plain}=await import(src+'/antics.js'),{makeGames}=await import(src+'/games.js'),{makeKeep}=await import(src+'/keep.js');
const nav=yardNavigation(),still={x:0,z:0};
let seed=7;const random=()=>(seed=(Math.imul(seed,48271)>>>0)%2147483647)/2147483647;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function world(season='summer',known=[],puss=false){
  const log=[];let since=1;
  const emit=(n,d)=>{
    log.push({n,d,t:walk?walk.time:0});
    if(n==='bark'&&since>.62){since=0;walk.guests.hear()}
  };
  const walk=makeWalk({nav,season,random,emit});
  walk.guests=makeFriends({walk,nav,known,random,emit});walk.games=makeGames({walk,nav,season,random,keep:makeKeep(),emit});
  if(puss){walk.tom=makeWinterPlay({walk,nav,season,random,emit});walk.hunt=makeHunt({walk,nav,season,random,emit});walk.swap('cat')}
  const tick=walk.tick;walk.tick=(dt,i)=>{since+=dt;tick(dt,i)};
  return {walk,log,friends:walk.guests,count:n=>log.filter(e=>e.n===n).length}
}
const sane=({walk,friends},why)=>{
  for(const a of [walk.girl,walk.dog,...friends.everyone,...friends.dogs.map(d=>d.master).filter(Boolean)])
    assert([a.x,a.y||0,a.z,a.heading,a.speed].every(Number.isFinite),(a.id||a.kind||'somebody')+' is NaN '+why);
  for(const a of [walk.girl,walk.dog])if(a.y<.1)assert(nav.valid(a.x,a.z,.12),'a player is inside something '+why+' '+a.x.toFixed(2)+','+a.z.toFixed(2)+' '+walk.act);
  for(const d of friends.dogs){
    assert(nav.valid(d.x,d.z,.04),d.id+' is inside something '+why+' '+d.x.toFixed(2)+','+d.z.toFixed(2));
    for(const k of ['sit','lie','sleep','sniff','nose','wag','bark','howl','shy','play','tug','shake','lick','fond'])assert(d[k]>=-1e-6&&d[k]<=1.0001,d.id+'.'+k+'='+d[k]+' '+why);
    if(d.master&&!friends.playing())assert(d.owner==='reader'||gap(d,d.master)<3,d.id+' is '+gap(d,d.master).toFixed(1)+' m from its person '+why+' '+JSON.stringify({x:d.x,z:d.z,v:d.speed,hold:d.hold,joy:d.joy,act:!!d.act,leg:d.leg,m:[d.master.x,d.master.z,d.master.speed]}))
  }
  for(const c of friends.cats)assert(c.y>=0&&c.y<3.6,c.id+' flies '+c.y);
  const c=walk.cat,f=c.fun;
  if(walk.tom&&walk.tom.out){
    assert([c.x,c.y,c.z,c.heading,c.pace,c.speed].every(Number.isFinite),'the cat is NaN '+why);
    if(!walk.tom.on&&!walk.tom.den&&!walk.tom.arc&&c.y<.1)assert(nav.valid(c.x,c.z,.12),'the cat is inside something '+why+' '+c.x.toFixed(2)+','+c.z.toFixed(2))
  }
  // Only the fields of the contract, all of them numbers in their range, and nothing without a scene.
  if(!f)c.fades=walk.time;else{
    // Or with a prank of his own idea, while somebody else is played, or as long as a game holds him or a round
    // goes on in which he runs about, see cats.js and marks.js.
    // A game may leave him a glad face (see the moods in marks.js) and takes it off softly: a second and a half later nothing of it is left.
    if(walk.busy()||walk.aide.busy('cat')||walk.games.has(c)||walk.games.only()||c.fades===undefined)c.fades=walk.time;
    const marked=walk.games.all.some(g=>f[g.name]===1);
    assert(walk.time-c.fades<(marked?1.5:1e-6),'he goes on acting '+why);
    // A game that has him, or had him a moment ago, writes its own name on it.
    const games=walk.games.all.map(g=>g.name);
    for(const k in f)if(games.indexOf(k)<0)assert(k in plain&&Number.isFinite(f[k])&&(/^[aphgrl]?[xyz]$|^h[xyzhd]$|^groom(At|Side)$/.test(k)?Math.abs(f[k])<(k==='groomAt'?9:3):f[k]>=(/^(neck|squash|lap|kick|lean|turnaway|rub)$/.test(k)?-1.001:-1e-6)&&f[k]<=1.001),'fun.'+k+'='+f[k]+' '+why)
  }
};
// Follows one resident until they are friends. Presses whatever the button says.
function befriend(w,id,fps,who='girl'){
  const {walk,friends}=w,a=friends.find(id),dt=1/fps;if(walk.who!==who)walk.swap();
  const from=walk.time;let pause=0,presses=0;
  while(!a.known){
    assert(walk.time-from<150,id+' takes too long: '+walk.act+' playing '+friends.playing()+' quest '+JSON.stringify(friends.quest())+' at '+[walk.girl.x,walk.girl.z,walk.dog.x,walk.dog.z,a.x,a.z].map(v=>v.toFixed(2))+' '+walk.who+' '+JSON.stringify([walk.ordered(),(walk.who==='dog'?walk.dog:walk.girl).way.slice(0,3),walk.girl.way.slice(0,3),walk.length,friends.everyone.filter(q=>gap(q,walk.dog)<1.5).map(q=>q.id)]));
    walk.tick(dt,still);sane(w,id+' '+fps+' '+who);
    if((pause-=dt)>0)continue;
    const o=walk.action(),q=friends.quest(),goal=friends.playing()||q?friends.wish()?.at:a.kind==='cat'?a.ground:a;
    if(o&&(o.id==='pull'||o.id==='reply'||o.at===a||o.at===a.master&&o.id==='pet'||o.at===a.ground||['reach','gift'].includes(o.id)&&id==='borya')&&o.id!=='fetch'){assert(walk.use(),'the button works');presses++;pause=.7;continue}
    if(walk.busy()||!goal)continue;
    if(!walk.ordered()||gap(walk.ordered(),goal)>1)walk.send(goal)
  }
  return {time:walk.time-from,presses}
}
for(const [season,who,fps] of [['summer','girl',30],['winter','dog',12],['summer','dog',60]]){
  const w=world(season),out=[];
  for(const a of w.friends.everyone){const r=befriend(w,a.id,fps,who);out.push(a.id+' '+r.time.toFixed(0)+'s/'+r.presses)}
  assert.equal(w.count('friend'),11);assert(w.log.filter(e=>e.n==='friend').pop().d.all,'the last one completes the album');
  assert(w.walk.tasks.find(t=>t.id==='friends').done);
  assert(!w.walk.treasure&&!w.walk.dog.carry,'nothing left in the mouth');
  for(let i=0;i<900;i++){w.walk.tick(1/30,still);sane(w,'afterwards')}
  for(const c of w.friends.cats)assert(['perch','ground'].includes(c.place),c.id+' did not go home: '+c.place);
  // The picture, and back again.
  const was=w.friends.dogs.map(d=>d.x);w.friends.portrait(true);
  for(const [i,a] of w.friends.everyone.entries())for(const b of w.friends.everyone.slice(i+1))assert(gap(a,b)>.24,a.id+' stands in '+b.id);
  w.walk.tick(.03,still);w.friends.portrait(false);assert.deepEqual(w.friends.dogs.map(d=>d.x),was);
  console.log(season,who,fps+' fps',out.join(', '))
}
// Everybody remembers: a known dog is greeted, played with again and counted.
{
  const w=world('summer',front.dogs.map(d=>d.id).concat(front.cats.map(c=>c.id)));
  for(const id of ['puf','graf','vjuga','baton','bonya','borya']){
    const d=w.friends.find(id);let t=0;
    for(;t<90&&!w.friends.greeted.has(id);t+=1/30){
      w.walk.tick(1/30,still);if(w.walk.busy())continue;
      const o=w.walk.action();if(o&&(o.at===d||o.at===d.master)){w.walk.use();continue}
      if(!w.walk.ordered())w.walk.send(d)
    }
    assert(w.friends.greeted.has(id),id+' was not greeted again')
  }
  assert.equal(w.count('friend'),0,'old friends are not announced twice')
}
// Noise: the shy one hides, cats leap to safety and come back by themselves.
{
  const w=world(),c=w.friends.find('ryzhik');Object.assign(w.walk.girl,{x:-20.9,z:51.4});Object.assign(w.walk.dog,{x:-20.7,z:50.6});
  w.friends.hear();for(let i=0;i<60;i++)w.walk.tick(1/30,still);
  assert.equal(c.place,'safe');assert.equal(w.count('hiss'),1);
  for(let i=0;i<500;i++)w.walk.tick(1/30,still);assert.equal(c.place,'perch','the cat comes back');
  const b=w.friends.find('bonya');Object.assign(w.walk.girl,{x:b.x+2.6,z:b.z});Object.assign(w.walk.dog,{x:b.x+2.2,z:b.z-.6});
  for(let i=0;i<60;i++)w.walk.tick(1/30,still);assert(b.shy>.9,'Bonya hides');
  assert(gap(b,w.walk.dog)>gap(b.master,w.walk.dog),'behind her mistress')
}
// Walking away from a game ends it, and nobody stays frozen.
{
  const w=world(),d=w.friends.find('puf');w.walk.swap('dog');
  for(let t=0;t<60&&!w.friends.playing();t+=1/30){w.walk.tick(1/30,still);const o=w.walk.action();if(!w.walk.busy()){if(o&&o.at===d)w.walk.use();else if(!w.walk.ordered())w.walk.send(d)}}
  assert(w.friends.playing(),'the game starts');
  w.walk.send({x:-10.6,z:44});for(let i=0;i<900;i++){w.walk.tick(1/30,still);sane(w,'leaving')}
  assert(!w.friends.playing(),'the game is over '+w.friends.playing()+' '+JSON.stringify([w.walk.girl.x,w.walk.girl.z,d.x,d.z,w.walk.act,!!w.walk.ordered()]));assert(!w.friends.bubble());const x=d.z;for(let i=0;i<900;i++)w.walk.tick(1/30,still);
}
// Small joys: an old friend shows a trick, neighbours greet each other, a cat
// that has just been stroked walks along and goes home by itself.
{
  const w=world('summer',['puf','dymka']),d=w.friends.find('puf');Object.assign(w.walk.girl,{x:-24.9,z:d.z+3});Object.assign(w.walk.dog,{x:-24.7,z:d.z+2.2});
  let spun=0,h=d.heading;for(let i=0;i<240;i++){w.walk.tick(1/30,still);sane(w,'trick');spun+=Math.abs(Math.atan2(Math.sin(d.heading-h),Math.cos(d.heading-h)));h=d.heading}
  assert(spun>10,'Pufik did not spin: '+spun.toFixed(1));
  const c=w.friends.find('dymka');Object.assign(w.walk.girl,{x:-25.4,z:7.2});Object.assign(w.walk.dog,{x:-25.6,z:6.6});
  w.walk.tick(1/30,still);const o=w.walk.games.offers(w.walk.girl).find(o=>o.at===c.ground);assert(o&&w.walk.play('guest',o.scene),'the cat may be stroked');
  while(w.walk.busy())w.walk.tick(1/30,still);
  for(let i=0;i<80;i++)w.walk.tick(1/30,still);
  w.walk.send({x:-26.4,z:13});for(let i=0;i<200;i++){w.walk.tick(1/30,still);sane(w,'with the cat')}
  assert(gap(c,w.walk.girl)<1.6,'the cat stayed behind '+gap(c,w.walk.girl).toFixed(1));
  for(let i=0;i<1100;i++){w.walk.tick(1/30,still);sane(w,'the cat goes home')}
  assert.equal(c.place,'perch');assert(gap(c,c.perch)<.05&&Math.abs(c.y-c.perch.y)<.01,'on its own place');
  const v=world();Object.assign(v.walk.girl,{x:-21.5,z:63.6});Object.assign(v.walk.dog,{x:-21,z:63.6});let touched=0;
  for(let i=0;i<9000&&!touched;i++){v.walk.tick(1/30,still);sane(v,'gossip');if(v.friends.dogs.some(a=>a.chum&&a.nose&&a.chum.nose))touched=i}
  assert(touched,'nobody says hello to a neighbour')
}
// Mashing, with the players dropped next to random residents.
for(let round=0;round<8;round++){
  const w=world(round%2?'winter':'summer',round%3?[]:['puf','graf','ryzhik']);let x=0,z=0;
  for(let i=0;i<9000;i++){
    if(random()<.004&&!w.walk.busy()){
      const a=w.friends.everyone[Math.floor(random()*11)],p=a.ground||a,k=random()*7,q={x:p.x+Math.sin(k)*2,z:p.z+Math.cos(k)*2};
      if(nav.valid(q.x,q.z,.3)&&nav.valid(q.x+.5,q.z,.3)){Object.assign(w.walk.girl,q);Object.assign(w.walk.dog,{x:q.x+.5,z:q.z,y:.018})}
    }
    if(random()<.03){const a=random()*7,k=random()<.5?0:1;x=Math.sin(a)*k;z=Math.cos(a)*k}
    if(random()<.05)w.walk.use();if(random()<.01)w.walk.swap();if(random()<.02)w.walk.hop();if(random()<.03)w.friends.hear();
    if(random()<.01)w.walk.send({x:site.x0+random()*48,z:site.z0+random()*98});
    if(random()<.002)w.walk.stop();
    w.walk.over=false;w.walk.tick(random()<.05?.085:.02,{x,z});sane(w,'mashing '+round+'/'+i+' '+w.walk.act)
  }
}
// ---- The played cat makes friends himself
const rested=a=>{for(const k of a.kind==='dog'?['nose','sniff','play','lick','fond','tug','shake']:['box','snug','nose','wash','leap'])assert(!(a[k]>.001),a.id+'.'+k+' stays '+a[k])};
// All three a few steps away from somebody, where there is room.
function visit(w,a,far=2.4,from=0){
  const p=a.kind==='cat'&&a.place!=='ground'?a.ground:a;
  for(let r=far;r<far+3;r+=.3)for(let i=0;i<20;i++){
    const k=from+i*Math.PI/10,q={x:p.x+Math.sin(k)*r,z:p.z+Math.cos(k)*r};
    if(!nav.valid(q.x,q.z,.35)||!nav.valid(q.x+.8,q.z,.3)||!nav.valid(q.x+.4,q.z+.8,.3)||!nav.clear(q,p))continue;
    Object.assign(w.walk.cat,q,{y:.018,floor:.018,way:[],goal:null,heading:k+Math.PI});Object.assign(w.walk.girl,{x:q.x+.8,z:q.z,way:[],goal:null});Object.assign(w.walk.dog,{x:q.x+.4,z:q.z+.8,y:.018,way:[],goal:null});return true
  }
  return false
}
const offer=(w,a)=>w.friends.offers(w.walk.cat).find(o=>o.at===a||o.at===a.ground);
for(const [season,fps] of [['summer',30],['winter',12],['summer',60]]){
  const w=world(season,[],true),{walk,friends}=w,dt=1/fps,out=[],go=(s,why)=>{for(let t=0;t<s-1e-9;t+=dt){walk.tick(dt,still);sane(w,why)}};
  for(const a of friends.everyone){
    const from=walk.time;let pause=0,asked='',touch=9,most=0,shake=0,lick=0,pressed=0;
    while(!a.known){
      assert(walk.time-from<120,a.id+' does not become his friend: '+walk.act+' '+JSON.stringify([walk.cat.x,walk.cat.z,a.x,a.z,a.place,(walk.action()||{}).id]));
      const n=w.log.length;go(dt,'the cat and '+a.id+' '+fps);
      // The moment of the noses: that near, and looking at each other.
      for(const e of w.log.slice(n))if(e.n==='nose')touch=gap(walk.cat,a);
      const f=walk.cat.fun;if(f){most=Math.max(most,f.k);shake=Math.max(shake,f.twist)}lick=Math.max(lick,a.lick||0);
      if((pause-=dt)>0||walk.busy())continue;
      const o=walk.action();
      if(o&&(o.at===a||o.at===a.ground)){
        assert.equal(o.label,a.kind==='cat'&&a.place!=='ground'?'Позвать':'Понюхаться');assert.equal(o.face,a.icon);asked=o.id;assert(walk.use());pressed++;pause=.7;continue
      }
      const p=friends.nearby(a);if(!walk.ordered()||gap(walk.ordered(),p)>1)walk.send(p)
    }
    const e=w.log.filter(e=>e.n==='friend').pop();assert(e.d.id===a.id&&e.d.icon===a.icon&&e.d.text&&e.d.total===friends.known().length,'the paw in the album is another one');
    assert(asked&&touch<(a.kind==='cat'?.72:1.1)&&touch>.5,a.id+': the noses are '+touch.toFixed(2)+' m apart');assert(most>.99,a.id+': he does not act');
    if(a.kind==='dog')assert(lick>.8&&shake>.9,a.id+' does not lick him, or he does not shake '+lick+' '+shake);
    while(walk.busy())go(dt,'after '+a.id);
    assert.equal(walk.cat.fun,null);rested(a);assert(a.byCat&&!friends.greeted.has(a.id));
    assert(!offer(w,a),'at once the same again');out.push(a.id+' '+(walk.time-from).toFixed(0)+'s');
    if(a.kind==='cat'){
      // She comes along, the tail up.
      go(3,'with '+a.id);const c=walk.cat,q=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,z])=>({x:c.x+x*3,z:c.z+z*3})).find(q=>nav.valid(q.x,q.z,.3)&&nav.clear(c,q));
      if(q){walk.send(q);go(4,'a walk with '+a.id);assert(gap(a,c)<1.4,a.id+' stays behind: '+gap(a,c).toFixed(1))}
    }
    go(1,'a rest')
  }
  assert.equal(w.count('friend'),11);assert(w.log.filter(e=>e.n==='friend').pop().d.all);
  assert(!w.log.some(e=>/^(progress|done|cancel)$/.test(e.n)),'the errand of Lili is hers');
  console.log('the cat,',season,fps+' fps',out.join(', '));
  if(fps!==30)continue;
  // ---- Later: a game with every cat, a rub with every dog
  for(const a of friends.everyone){
    // The grandparents may just be saying hello: then there is no button, one waits and comes back.
    go(20,'later');do{while(walk.busy())go(dt,'somebody says hello');assert(visit(w,a),'no room near '+a.id);go(.3,'later')}while(walk.busy());
    const o=offer(w,a);assert(o,'nothing to do with '+a.id);assert.equal(o.label,a.kind==='dog'?'Потереться':a.place==='ground'?'Играть':'Позвать');
    const n=w.log.length,f=[];assert(walk.play('guest',o.scene),'the game with '+a.id+' is refused');let paw=0,rub=0,tongue=0,box=0,fond=0,far=0;const at={x:walk.cat.x,z:walk.cat.z};
    while(walk.busy()){go(dt,'a game with '+a.id);const g=walk.cat.fun||plain;paw=Math.max(paw,g.paw);rub=Math.max(rub,Math.abs(g.rub));tongue=Math.max(tongue,g.tongue);box=Math.max(box,a.box||0);fond=Math.max(fond,a.fond||0);far=Math.max(far,gap(at,walk.cat));f.push(1);assert(f.length<900,'a game without an end')}
    const said=w.log.slice(n).map(e=>e.n);assert(said.includes('love')&&said.includes('purr')&&!said.includes('friend'),a.id+' '+said);
    if(a.kind==='cat')assert(paw>.8&&box>.8&&tongue>.3&&said.includes('puss-boop'),a.id+': a dull game '+[paw,box,tongue]);else assert(rub>.8&&fond>.8&&said.includes('puss-lick'),a.id+': no rub '+[rub,fond]);
    assert.equal(walk.cat.fun,null);rested(a);assert(!offer(w,a),'he never has a rest')
  }
  // ---- And after all that Lili still has her own games with all six
  walk.swap('dog');
  const mark={puf:'right',bonya:'hush',baton:'caught',graf:'won',vjuga:'choir',borya:'returned'};w.log.length=0;
  for(const a of friends.dogs){
    a.known=false;befriend(w,a.id,30,'dog');assert(w.count(mark[a.id])>0,a.id+' has no game for Lili any more');
    assert(!a.byCat&&friends.greeted.has(a.id));while(walk.busy()||friends.playing())go(dt,'the end of the game')
  }
  console.log('Lili plays with',Object.keys(mark).join(', '))
}
// The same without a trick: known to the cats only, Lili is offered the game, and the album is not filled twice.
for(const [id,button,sign] of [['puf','nose','right'],['bonya','hush','hush'],['graf','nose','won'],['borya','nose','ask'],['vjuga','nose','choir'],['baton','nose','caught']]){
  const w=world('summer',[],true),a=w.friends.find(id);assert(visit(w,a));w.walk.tick(1/30,still);w.walk.play('guest',offer(w,a).scene);
  while(w.walk.busy())w.walk.tick(1/30,still);assert(a.known&&a.byCat);
  w.walk.swap('dog');const seen=new Set();let pause=0;
  for(let t=0;t<130&&!w.count(sign);t+=1/30){
    w.walk.tick(1/30,still);sane(w,id+' after the cat');if((pause-=1/30)>0)continue;const o=w.walk.action();
    if(o&&(o.at===a||o.id==='pull'||o.id==='reply')){seen.add(o.id);w.walk.use();pause=.6}else if(!w.walk.busy()){const p=w.friends.playing()||w.friends.quest()?w.friends.wish()?.at:w.friends.beside(a);if(p&&(!w.walk.ordered()||gap(w.walk.ordered(),p)>1))w.walk.send(p)}
  }
  assert(seen.has(button)&&w.count(sign),id+': Lili finds '+[...seen]);assert.equal(w.count('friend'),1,'announced twice')
}
// Remembered from another day all six games are there for her as well.
{
  const w=world('summer',front.dogs.map(d=>d.id)),ids={bonya:'hush',borya:'ask'};
  for(const id in ids){
    const a=w.friends.find(id);w.friends.greeted.add(id);Object.assign(w.walk.girl,{x:a.x+1.6,z:a.z});if(!nav.valid(a.x+1.6,a.z,.3))Object.assign(w.walk.girl,{x:a.x-1.6,z:a.z});Object.assign(w.walk.dog,{x:w.walk.girl.x,z:a.z+.6});
    let o=null;for(let i=0;i<300&&!o;i++){w.walk.tick(1/30,still);o=w.friends.offers(w.walk.girl).find(o=>o.at===a);if(!w.walk.ordered())w.walk.send(w.friends.beside(a))}
    assert(o&&o.id==='again',id+' has no game');if(o.tap)o.tap();else w.walk.play('guest',o.scene);
    for(let i=0;i<900&&(w.walk.busy()||i<30);i++){w.walk.tick(1/30,still);sane(w,'again '+id)}assert(w.count(ids[id]),id)
  }
  assert.equal(w.friends.quest().step,'find');assert.equal(w.friends.ball(),'lost')
}
// ---- What the lens sees: nobody's legs before the noses once everybody has taken his place, he looks
// into the lens in the end, and a cat really holds up her paw before it lands on his nose.
{
  let worst=0,turned=0,paws=0,n=0;
  for(const a0 of front.dogs)for(const known of [false,true])for(let from=0;from<6;from+=1.05){
    const w=world('summer',known?[a0.id]:[],true),{walk,friends}=w,a=friends.find(a0.id);for(let i=0;i<from*20;i++)walk.tick(1/30,still);
    if(!visit(w,a,2.2,from))continue;walk.tick(1/30,still);const o=offer(w,a);if(!o)continue;walk.play('guest',o.scene);
    let t=0,bad=0,look=9;
    while(walk.busy()){
      walk.tick(1/30,still);const s=friends.shot(0);if(!s||s.film.a!==a)continue;t+=1/30;
      const m=a.master,dx=Math.sin(-s.yaw),dz=Math.cos(-s.yaw);
      if(t>2.6&&m&&!m.sit){const x=m.x-s.x,z=m.z-s.z,k=x*dx+z*dz;if(k>.25&&k<s.far&&Math.abs(x*dz-z*dx)<.15+.7*(s.far-k))bad+=1/30}
      if(walk.cat.fun&&walk.cat.fun.shut>.9)look=Math.abs(Math.atan2(Math.sin(walk.cat.heading+s.yaw),Math.cos(walk.cat.heading+s.yaw)))
    }
    n++;worst=Math.max(worst,bad);if(look>1.45)turned++;
  }
  console.log('Films with dogs:',n+', legs before the lens for at most',worst.toFixed(1)+' s, away from the lens in the end',turned);
  assert(n>50&&worst<1&&turned<n*.12);
  for(const id of ['ugol','dymka']){
    const w=world('summer',[id],true),a=w.friends.find(id);assert(visit(w,a));w.walk.tick(1/30,still);w.walk.play('guest',offer(w,a).scene);let held=0,met=9;
    while(w.walk.busy()){w.walk.tick(1/30,still);const c=w.friends.contact(),f=w.walk.cat.fun;if(c&&c.part==='paw'&&f&&f.aim>.7&&a.box>.4)held+=1/30;if(w.log.length&&w.log[w.log.length-1].n==='puss-boop')met=Math.min(met,gap(w.walk.cat,a))}
    assert(held>.2&&met<.7,id+' only waves in the air '+held.toFixed(2)+' '+met.toFixed(2));paws++
  }
  assert.equal(paws,2)
}
// ---- Cut off at any moment: by the stick, by a stop, by another hero, by a tap on the ground
{
  let cuts=0,held=0;
  for(const id of ['ugol','snezhok','musya','graf','borya','bonya'])for(const known of [false,true])for(const way of ['stick','stop','swap','send','gone'])for(let s=.15;s<13;s+=way==='stop'?.83:2.3){
    const w=world('summer',known?[id]:[],true),{walk,friends}=w,a=friends.find(id);if(!visit(w,a,2.2,s))continue;
    walk.tick(1/30,still);const o=offer(w,a);if(!o)continue;assert(walk.play('guest',o.scene));
    for(let t=0;t<s&&walk.busy();t+=1/30)walk.tick(1/30,still);
    if(!walk.busy())continue;
    cuts++;
    if(way==='stop')walk.stop();
    else if(way==='swap'){if(walk.swap('girl')==='girl')assert(!walk.busy(),'the scene goes on without him');else held++}
    else if(way==='send'){if(!walk.send({x:walk.cat.x+1,z:walk.cat.z+1}))held++}
    else if(way==='gone'){a.gone=true;walk.tick(1/30,still);assert(!walk.busy()&&!walk.cat.fun,'a scene with nobody');a.gone=false}
    else for(let i=0;i<20;i++){walk.tick(1/30,{x:.8,z:.6});sane(w,'pushed '+id)}
    if(way==='stop'){assert.equal(walk.cat.fun,null,'his face stays '+id+' at '+s.toFixed(1));assert(!walk.busy()&&walk.cat.y<.1);for(let i=0;a.leap&&i<40;i++)walk.tick(1/30,still);rested(a)}
    // Whatever goes on is over soon, and then he walks as ever.
    for(let i=0;i<900&&walk.busy();i++){walk.tick(1/30,still);sane(w,way+' '+id)}
    assert(!walk.busy()&&!walk.cat.fun);if(walk.who!=='cat')walk.swap('cat');
    const at={x:walk.cat.x,z:walk.cat.z};let went=0;for(const [x,z] of [[1,0],[0,1],[-1,0],[0,-1]]){for(let i=0;i<14;i++){walk.tick(1/30,{x,z});sane(w,'on his way '+id)}went=Math.max(went,gap(at,walk.cat))}
    assert(went>.4,'he cannot walk after '+way+' '+id);
    // And she is not left standing there for ever.
    if(way==='stop'&&a.kind==='cat'){for(let i=0;i<1700;i++)walk.tick(1/30,still);assert(a.place==='perch'&&!a.act||a.act,a.id+' does not go home')}
  }
  assert(cuts>150);console.log('Cut off at',cuts+' moments in five ways,',held+' times he finished what he had begun')
}
// Ryzhik is played: the neighbour of the same name is not there for himself.
{
  const w=world('summer',[],true),r=w.friends.find('ryzhik');r.gone=true;assert(visit(w,r));w.walk.tick(1/30,still);assert(!offer(w,r));assert.notEqual(w.friends.stranger(w.walk.cat),r)
}
// With several players the neighbours walk where the first one says. Not the one who has a guest here.
if(!process.env.SRC){
  const {post}=await import('./yard-post.mjs'),y=post(),g=y.join('girl','А'),c=y.join('red','Р',5);y.run(1);
  for(const id of ['puf','graf','ugol']){
    const a=c.walk.guests.find(id),far=g.walk.guests.find(id);
    const p=a.ground||a;for(let i=0;i<40;i++){const q={x:p.x+Math.sin(i)*2.2,z:p.z+Math.cos(i)*2.2};if(nav.valid(q.x,q.z,.35)&&nav.clear(q,p)){Object.assign(c.walk.cat,q);break}}
    y.run(.2);const o=c.walk.guests.offers(c.walk.cat).find(o=>o.at===a||o.at===a.ground);assert(o,'no friends for Ryzhik: '+id);
    // On the first screen he is somewhere else altogether.
    if(far.master)for(const q of [far.master,far]){q.x+=far.route[1][0]>far.route[0][0]?-3:3;q.z+=2.5}
    c.walk.play('guest',o.scene);let worst=0,at=null;
    y.run(16,()=>{if(c.walk.busy()&&a.hold>50||a.kind==='cat'&&a.place==='ground'&&c.walk.busy()){if(at&&a.kind==='dog')worst=Math.max(worst,gap(at,a));at=at||{x:a.x,z:a.z}}return null});
    assert(a.known&&worst<.5,id+' is dragged away: '+worst.toFixed(2));assert(!c.walk.cat.fun&&!c.walk.busy());assert(!far.known,'every screen has its own')
  }
  assert(!c.walk.guests.offers(c.walk.cat).some(o=>o.at.id==='ryzhik'))
}
// ---- Mashing with a cat, everything at once
let films=0;
for(let round=0;round<8;round++){
  const w=world(round%2?'winter':'summer',round%3?[]:['puf','graf','dymka','ugol'],true);let x=0,z=0;
  for(let i=0;i<9000;i++){
    if(random()<.006&&!w.walk.busy())visit(w,w.friends.everyone[Math.floor(random()*11)],1.6,random()*7);
    const quietly=!!w.walk.cat.fun;
    if(random()<.03){const a=random()*7,k=random()<(quietly?.85:.5)?0:1;x=Math.sin(a)*k;z=Math.cos(a)*k}
    if(random()<.05){const was=w.walk.busy();w.walk.use();if(!was&&w.walk.cat.fun)films++}
    if(random()<.004)w.walk.swap(['girl','dog','cat','cat','cat'][Math.floor(random()*5)]);if(w.walk.who!=='cat'&&random()<.02)w.walk.swap('cat');
    if(random()<.02)w.walk.hop();if(random()<.02)w.friends.hear(random()<.7,w.walk.cat);
    if(random()<.006)w.walk.send({x:w.walk.cat.x+random()*8-4,z:w.walk.cat.z+random()*8-4});if(random()<.0015)w.walk.stop();
    w.walk.over=false;w.walk.tick(random()<.05?.085:.02,{x,z});sane(w,'a cat mashing '+round+'/'+i+' '+w.walk.act)
  }
  // A round goes on after stop(): one leaves it with the cross.
  w.walk.games.rounds.quit();w.walk.stop();for(let i=0;i<60;i++)w.walk.tick(1/30,still);assert(!w.walk.cat.fun&&!w.walk.busy());for(const a of w.friends.everyone)assert(!(a.lick>0)&&!(a.box>0),a.id+' is stuck')
}
assert(films>40,'only '+films+' films');
console.log('PASS · 33 new friends, 72000 random steps; the cat: 33 friends, 11 games, 72000 random steps with '+films+' films')
