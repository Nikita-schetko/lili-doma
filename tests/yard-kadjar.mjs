// The family car without a screen: every joke in both seasons, for both
// friends, on slow and fast tablets; called off at any moment; the whole ride
// against everything that stands by the road; and a child who presses it all.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=process.env.SRC||new URL('../src/yard',import.meta.url).pathname;
const {makeWalk}=await import(src+'/walk.js'),{yardNavigation}=await import(src+'/nav.js'),{makeFriends}=await import(src+'/friends.js');
const {makeKadjarPlay,course,pose}=await import(src+'/kadjar-play.js'),{front,blocks,rounds}=await import(src+'/layout.js');
const nav=yardNavigation(),still={x:0,z:0},K=front.kadjar,ids=['beep','trunk','wash','ride','disco'],{hypot,abs,sin,cos,max,min,PI}=Math;
let seed=5;const random=()=>(seed=(Math.imul(seed,48271)>>>0)%2147483647)/2147483647;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);

function world({season='summer',who='girl',known=[],road,guests=true}={}){
  const log=[];let walk;const emit=(n,d)=>{log.push({n,d,t:walk?walk.time:0});if(n==='bark'&&walk&&walk.guests)walk.guests.hear()};
  walk=makeWalk({nav,season,random,emit});
  if(guests)walk.guests=makeFriends({walk,nav,random,emit});
  const car=walk.car=makeKadjarPlay({walk,nav,season,known,road,random,emit});
  if(who==='dog')walk.swap();
  Object.assign(walk.girl,{x:-28.6,z:-8.3});Object.assign(walk.dog,{x:-29.4,z:-8});
  return {walk,car,log,emit,count:(n,f=()=>true)=>log.filter(e=>e.n===n&&f(e.d)).length}
}
const zero=['speed','steer','trunk','mirrors','blink','brake','reverse','wipers','window','foam','bounce','lean','disco','wink','lights'];
const range={speed:[-3.2,9.2],steer:[-1,1],blink:[-1,2],lean:[-1,1]};
function sane({walk,car},why){
  const c=car.car;
  for(const k of zero.concat('dirt','snow','x','y','z','heading')){assert(Number.isFinite(c[k]),'car.'+k+' is '+c[k]+' '+why);const r=range[k]||(['x','y','z','heading'].includes(k)?[-99,99]:[0,1]);assert(c[k]>=r[0]-1e-6&&c[k]<=r[1]+1e-6,'car.'+k+'='+c[k]+' '+why)}
  for(const [n,a] of [['girl',walk.girl],['dog',walk.dog]]){
    assert([a.x,a.y,a.z,a.heading,a.speed].every(Number.isFinite),n+' is NaN '+why);assert(a.y>=0&&a.y<2.2,n+' flies '+a.y+' '+why);
    if(a.y<.1)assert(nav.valid(a.x,a.z,.12),n+' is inside something '+why+' '+a.x.toFixed(2)+','+a.z.toFixed(2)+' '+car.act())
  }
  if(!car.riding())assert(c.x===K.x&&c.z===K.z&&c.heading===K.ry,'the car is not at home '+why);
  const v=car.view();if(v)assert([v.x,v.z,v.y,v.yaw,v.far,v.high].every(Number.isFinite),'the lens is lost '+why)
}
// Everything as it was before somebody pressed the button.
function tidy(w,why){
  const {walk,car}=w,c=car.car;
  for(const k of zero)assert(abs(c[k])<1e-6||k==='wink'||k==='mirrors','car.'+k+' stays '+c[k]+' '+why);
  for(const k of ['crouch','throw','pet','reachUp'])assert(!walk.girl[k],'girl.'+k+' stays '+walk.girl[k]+' '+why);
  assert(!walk.busy()&&!car.riding()&&!car.act()&&!car.prompt()&&!car.view()&&!car.ride(),'still busy '+why);
  assert(!car.surprise.kind&&!car.wash.on&&!car.party.on&&!car.ducks.on&&!car.girlSeat.on&&!car.girlSeat.belt&&!car.dogSeat.at,'something is left '+why);
  assert(abs(walk.girl.y-.018)<1e-6,'the girl floats '+why);assert(nav.valid(walk.girl.x,walk.girl.z,.2),'the girl is inside something '+why);assert(walk.dog.y<.1&&nav.valid(walk.dog.x,walk.dog.z,.2),'Lili is inside something '+why);
  const on=w.count('car-disco',d=>d.on),off=w.count('car-disco',d=>!d.on);assert.equal(on,off,'the music plays on '+why);
  assert.equal(w.count('car-trunk',d=>d.open),w.count('car-trunk',d=>!d.open),'the trunk is open '+why)
}
// Plays one joke to the end and presses the yellow button when it appears.
function play(w,id,fps,{stick=still,every=.7}={}){
  const {walk,car}=w,from=walk.time,dt=1/fps;let wait=every,presses=0,ox=0,oz=0,oh=0,ov=0;
  assert(car.choose(id),id+' does not start');
  while(walk.busy()){
    assert(walk.time-from<110,id+' never ends');
    walk.tick(dt,stick);sane(w,id+' '+fps);
    const a=walk.action();if(a&&a.tap&&a.id==='car-scrub'&&(wait-=dt)<=0){walk.use();presses++;wait=every}
    if(car.riding()){
      const c=car.car;
      if(ox)assert(hypot(c.x-ox,c.z-oz)<9.4*dt+.03,'the car jumps '+hypot(c.x-ox,c.z-oz));
      if(ox)assert(abs(Math.atan2(sin(c.heading-oh),cos(c.heading-oh)))<2.4*dt+.01,'the car twists');
      assert(abs(c.speed-ov)<5*dt+.3,'a jerk '+ov+' '+c.speed);ox=c.x;oz=c.z;oh=c.heading;ov=c.speed
    }
  }
  for(let i=0;i<5;i++)walk.tick(dt,still);
  return {time:walk.time-from,presses}
}

// ---- The way: a rectangle a quarter of a metre wider than the car touches nothing.
{
  const rects=blocks.filter(b=>b.id!=='edge'&&!(b.id==='car'&&abs((b.x0+b.x1)/2-K.x)<.01&&abs((b.z0+b.z1)/2-K.z)<.01)).slice();
  const add=(id,x,z,w,d)=>rects.push({id,x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2});
  // Scenery of street.js that nobody can walk to: cars at the back, lamps, signs, the bus stop, planters.
  const code=readFileSync(src+'/street.js','utf8'),rows=/const beyond=\[([\s\S]*?)\n\];/.exec(code);
  assert(rows,'cannot read the far rows');let seen=0;for(const [,line,rest] of rows[1].matchAll(/\.\.\.\[(\[[\s\S]*?\])\]\s*\.map\(([^\n]*)/g))for(const [,n] of line.matchAll(/\['\w+',(-?[\d.]+)/g))
    {seen++;if(/x:-38\.6/.test(rest))add('car',-38.6,+n,4.2,1.75);else add('car',+n,58.9,1.75,4.2)}assert(seen>8,'only '+seen+' cars at the back');
  for(const z of [-16,-13.3,-7.6])add('car',-38.6,z,4.2,1.75);for(const x of [3.2,5.8,8.4,13.6,16.2])add('car',x,58.9,1.75,4.2);
  for(let x=-86;x<=74;x+=16)if(x!==26)add('mast',x,66.3,.3,.3);
  add('sign',1.3,66.95,.16,.62);add('sign',-5.3,79,.16,.62);add('stop',-20,67.45,3.9,1.7);add('sign',-23.1,68.75,.16,.5);add('sign',-37,48.6,.5,.5);add('bench',-12.6,67.05,1.7,.55);add('fence',10.7,66.05,17.4,.1);add('fence',-62.5,66.05,51,.1);
  add('planters',4.7,51.98,23.8,.3);
  const m=.25,hits=(p,r)=>{
    const s=sin(p.heading),c=cos(p.heading),a=.875+m,b=2.1+m,ex=(r.x1-r.x0)/2,ez=(r.z1-r.z0)/2,dx=(r.x0+r.x1)/2-p.x,dz=(r.z0+r.z1)/2-p.z;
    if(abs(dx)>ex+abs(c)*a+abs(s)*b||abs(dz)>ez+abs(s)*a+abs(c)*b)return false;
    return abs(dx*c-dz*s)<=a+abs(c)*ex+abs(s)*ez&&abs(dx*s+dz*c)<=b+abs(s)*ex+abs(c)*ez
  };
  let length=0,last=null,tight=0;
  for(const leg of course()){
    length+=leg.len;let k0=null;
    for(let s=0;s<=leg.len;s+=.04){
      const p=pose(leg,s,{});
      for(const r of rects)assert(!hits(p,r),'the car touches '+r.id+' '+JSON.stringify(r)+' at '+[p.x,p.z,p.heading*180/PI].map(v=>v.toFixed(2)));
      for(const c of rounds){const dx=c.x-p.x,dz=c.z-p.z,a=max(0,abs(dx*cos(p.heading)-dz*sin(p.heading))-.875),b=max(0,abs(dx*sin(p.heading)+dz*cos(p.heading))-2.1);assert(hypot(a,b)>c.r+m,'the car touches a trunk at '+p.x.toFixed(1)+','+p.z.toFixed(1))}
      if(k0!==null)assert(abs(p.k-k0)<.06,'the wheel jumps '+k0.toFixed(2)+' → '+p.k.toFixed(2)+' at '+s.toFixed(2));k0=p.k;tight=max(tight,abs(p.k));
      if(last&&s===0)assert(gap(p,last)<.05&&abs(Math.atan2(sin(p.heading-last.heading),cos(p.heading-last.heading)))<.01,'the way is broken');
      last=p
    }
  }
  assert(gap(last,K)<.02&&abs(Math.atan2(sin(last.heading-K.ry),cos(last.heading-K.ry)))<.01,'she does not come home');
  console.log('the way: '+length.toFixed(0)+' m, the tightest turn '+(1/tight).toFixed(1)+' m, nothing touched')
}

// ---- Every joke, twice, for everybody.
for(const season of ['summer','winter'])for(const who of ['girl','dog'])for(const fps of [12,30,60]){
  const w=world({season,who}),out=[];
  for(let i=0;i<30;i++)w.walk.tick(1/fps,still);
  for(const id of ids){
    const offer=w.car.offers(who==='dog'?w.walk.dog:w.walk.girl)[0],menu=w.car.menu();
    assert(offer&&offer.id==='car-'+id,'the button offers '+(offer&&offer.id)+' instead of '+id);assert.equal(menu.length,5);assert(!menu.find(q=>q.id===id).found);
    const r=play(w,id,fps);tidy(w,id+' '+season+' '+who+' '+fps);out.push(id+' '+r.time.toFixed(1));
    assert(w.car.menu().find(q=>q.id===id).found);
    if(id==='ride'){const at=p=>w.log.find(e=>e.n==='car-ride'&&e.d.phase===p).t,long=at('end')-at('belt');assert(long>45&&long<68,'the ride takes '+long.toFixed(0)+' s');out[out.length-1]+=' ('+long.toFixed(0)+' in the seat)';for(const p of ['belt','start','look','go','ducks','splash','park','end'])assert(w.count('car-ride',d=>d.phase===p),'no '+p);assert.equal(w.count('car-ride',d=>d.cut),0)}
    else assert(r.time>4.5&&r.time<16,id+' takes '+r.time.toFixed(1)+' s');
    if(id==='wash')assert(!w.car.car.dirt&&!w.car.car.snow&&w.count('car-clean')===1&&r.presses>=(season==='winter'?3:4),'the car is not clean')
  }
  assert.equal(w.count('car-all'),1);assert.equal(w.count('car-secret'),5);assert.deepEqual(w.car.found(),ids);
  // Again: other surprises, a car that gets dirty again, and no second medal.
  for(const id of ['beep','trunk','trunk','trunk','trunk','wash','disco']){const r=play(w,id,fps);tidy(w,'again '+id);assert(r.time<17,id+' takes '+r.time)}
  assert.deepEqual([...new Set(w.log.filter(e=>e.n==='car-surprise').map(e=>e.d.kind))].length,4,'four different surprises');assert.equal(w.count('car-secret'),5);
  const k=w.log.filter(e=>e.n==='car-surprise').map(e=>e.d.kind);assert(k.every((q,i)=>!i||q!==k[i-1]),'the same surprise twice');
  assert(w.car.offers(w.walk.girl)[0].id.startsWith('car-'),'still something to press');
  console.log(season,who,fps+' fps',out.join(', ')+' s')
}
// Nobody presses in the middle of the washing: it still gets done.
{const w=world(),r=play(w,'wash',30,{every:999});assert(r.time<30&&!w.car.car.dirt,'washing alone takes '+r.time);tidy(w,'lazy washing')}
// Old secrets are remembered, unknown ones ignored.
{const w=world({known:['beep','ride','nonsense'],guests:false});assert.deepEqual(w.car.found(),['beep','ride']);w.walk.tick(.03,still);assert.equal(w.walk.action().id,'car-trunk')}
// The car winks by itself; whoever presses right then gets a car with open eyes.
for(const id of ids){
  const w=world({guests:false}),{walk,car}=w;Object.assign(walk.dog,{x:-28.4,z:-9});Object.assign(walk.girl,{x:-28,z:-8.4});
  for(let t=0;t<60&&!(car.car.wink&&car.car.mirrors);t+=1/30)walk.tick(1/30,still);assert(car.car.wink&&car.car.mirrors,'it never winks');
  assert(car.choose(id));walk.tick(1/30,still);walk.tick(1/30,still);assert(!car.car.wink&&!car.car.mirrors,'one eye stays shut in '+id);walk.stop()
}
// Asked for on the map, the car wins against a neighbour in front of it. Without that the neighbour may win.
{
  const w=world({guests:false}),{walk,car}=w,near={offers:()=>[{id:'nose',label:'Понюхаться',icon:'friends',at:walk.girl,range:9,scene(){},bias:-3.2}]};
  walk.guests=Object.assign(Object.create({}),{playing:()=>'',prompt:()=>null,tick(){},release(){},threats:[]},near);
  const other=walk.action();car.want();const asked=walk.action();assert.equal(asked.id,'car-beep',other&&other.id);
}
// With the little bag in hand there are no jokes at all: neither pictures nor the yellow button.
{const w=world({guests:false}),{walk,car}=w;walk.bag=true;assert.equal(car.menu(),null);assert.equal(car.offers(walk.girl).length,0);assert(!car.choose('beep'));walk.bag=false;assert(car.menu()&&car.offers(walk.girl).length)}
// She gets in and out through the door: never higher than the sill of the window while she is outside.
for(const season of ['summer','winter']){
  const w=world({season,guests:false}),{walk,car}=w;let top=0,close=new Set();car.choose('ride');
  while(walk.busy()){walk.tick(1/30,still);const v=car.view();if(v&&v.close)close.add(v.close);if(!car.girlSeat.on)top=max(top,walk.girl.y)}
  assert(top<.5,'she flies over the car: '+top);assert.deepEqual([...close].sort(),['ducks','girl','seats','window'],'close pictures of the ride')
}
// Far away there is no panel, and nothing to press.
{const w=world();Object.assign(w.walk.girl,{x:-26.5,z:2});Object.assign(w.walk.dog,{x:-26.5,z:1});assert.equal(w.car.menu(),null);assert(!w.car.choose('beep'))}

// ---- Called off at any moment, from every joke.
for(const season of ['summer','winter'])for(const id of ids)for(let i=0;i<(id==='ride'?70:42);i++){
  const w=world({season,who:i%2?'dog':'girl'}),{walk,car}=w,stop=.05+i*(id==='ride'?.95:.36);let wait=.5;
  if(i%5===0){walk.treasure='ball';walk.dog.carry=true}
  car.choose(id);for(let t=0;t<stop&&walk.busy();t+=1/30){walk.tick(1/30,still);const a=walk.action();if(a&&a.id==='car-scrub'&&(wait-=1/30)<=0){walk.use();wait=.5}}
  walk.stop();tidy(w,id+' stopped after '+stop.toFixed(1)+' '+season);assert.equal(walk.dog.carry,i%5===0,'Lili dropped the ball');assert(!walk.dog.sit&&!walk.dog.dip&&!walk.dog.shake,'Lili stays in a pose');
  for(let q=0;q<40;q++){walk.tick(1/30,{x:.3,z:.9});sane(w,'after stopping '+id)}
  assert(car.choose('beep')||gap(walk.girl,car.car)>5||walk.busy()||gap(walk.dog,car.car)>5,'nothing works after '+id)
}
// «Стоп» in every phase of the ride: with a page that calls home(), and without.
for(let i=0;i<64;i++){
  const w=world({season:i%2?'winter':'summer'}),{walk,car}=w;car.choose('ride');
  for(let t=0;t<30&&!car.riding();t+=.03)walk.tick(.03,still);assert(car.riding());
  for(let t=0;t<i*.93&&car.riding();t+=.03)walk.tick(.03,still);
  if(!car.riding())break;
  assert(car.choose('stop'));assert(!car.choose('stop'),'one stop is enough');assert.equal(w.count('car-ride',d=>d.cut),1);
  if(i%3===0){assert(car.home());assert(!car.home())}
  for(let t=0;t<2;t+=.03){walk.tick(.03,still);sane(w,'stop '+i)}
  // Stopped before the street: not a ride yet. After it: it counts.
  tidy(w,'stop '+i);assert.equal(car.found().includes('ride'),w.count('car-ride',d=>d.phase==='go')>0,'does the ride count? '+i)
}
// The stick only hurries or slows her down. The street is waited for.
{
  const time=(stick,road)=>{const w=world({road});const r=play(w,'ride',30,{stick:stick?{get x(){return stick*sin(w.car.car.heading)},get z(){return stick*cos(w.car.car.heading)}}:still});tidy(w,'with the stick');return r.time};
  const plain=time(0),fast=time(1),slow=time(-1);assert(fast<plain-3&&slow>plain+8,[fast,plain,slow].join());
  let n=0;const waited=time(0,()=>++n>150);assert(waited>plain+2,'she did not wait for the street');const never=time(0,()=>false);assert(never<plain+32,'waits for ever');
  console.log('the ride: '+[fast,plain,slow].map(v=>v.toFixed(0)).join(' / ')+' s with the stick forward / at rest / back')
}
// The ducks: the car never comes near them.
{
  const w=world({guests:false}),{walk,car}=w,trail=[];car.choose('ride');let closest=9,seen=0,waited=0;
  while(walk.busy()){
    walk.tick(1/30,still);const d=car.ducks,c=car.car;if(!d.on){trail.length=0;continue}
    seen++;trail.push([d.x,d.z]);if(c.speed<.05)waited+=1/30;
    // The last child stops to look at something, up to two metres behind.
    let far=0,q=[[d.x,d.z]];for(let i=trail.length-1;i>0&&far<2.4;i--){far+=hypot(trail[i][0]-trail[i-1][0],trail[i][1]-trail[i-1][1]);q.push(trail[i])}
    for(const [x,z] of q){const dx=x-c.x,dz=z-c.z,a=abs(dx*cos(c.heading)-dz*sin(c.heading))-.875,b=abs(dx*sin(c.heading)+dz*cos(c.heading))-2.1;closest=min(closest,hypot(max(0,a),max(0,b)))}
  }
  assert(seen>200,'no ducks');assert(closest>.6,'a duck is '+closest.toFixed(2)+' m from the car');assert(w.count('quack')>3);console.log('ducks: never closer than '+closest.toFixed(1)+' m')
}
// She winks at Lili now and then, not all the time.
{const w=world({guests:false});for(let i=0;i<60*30;i++){w.walk.tick(1/30,still);sane(w,'idle')}const n=w.count('car-wink');assert(n>=2&&n<=6,n+' winks a minute')}

// ---- Mashing: 40 000 random presses.
let presses=0;
for(let round=0;round<8;round++){
  const w=world({season:round%2?'winter':'summer',who:round%3?'girl':'dog'}),{walk,car}=w;let x=0,z=0;
  for(let i=0;i<7000;i++){
    if(!walk.busy()&&random()<.01){Object.assign(walk.girl,{x:-28.6,z:-8.3});Object.assign(walk.dog,{x:-29.4,z:-8})}
    if(random()<.03){const a=random()*7,k=random()<.5?0:1;x=sin(a)*k;z=cos(a)*k}
    const press=(p,f)=>{if(random()<p){f();presses++}};
    press(.2,()=>walk.use());press(.1,()=>car.choose([...ids,'horn','lights','wipers','x'][Math.floor(random()*9)]));press(.05,()=>car.honk());press(.1,()=>walk.hop());press(.05,()=>walk.swap());
    press(.08,()=>car.choose(random()<.05?'stop':'lights'));press(.1,()=>car.menu());press(.03,()=>walk.guests.hear());press(.02,()=>walk.send({x:-31+random()*10,z:-14+random()*12}));press(.0015,()=>walk.stop());press(.02,()=>car.look());
    walk.over=false;walk.tick(random()<.05?.085:random()<.2?.05:.02,{x,z});sane(w,'mashing '+round+'/'+i+' '+car.act())
  }
  walk.stop();for(let i=0;i<60;i++)walk.tick(.02,still);assert(!walk.busy());tidy(w,'after mashing '+round)
}
assert(presses>40000,presses+' presses');
console.log('PASS · every joke 24 times, '+presses+' random presses')
