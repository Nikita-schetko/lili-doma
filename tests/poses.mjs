// The poses for games with things: sitting, pedalling, hanging, climbing, throwing, a lifted leg, the
// big wash, the harness, a yawn, joy at speed. By numbers: hands and feet arrive, knees bend ahead,
// nothing jumps, nothing is NaN, and afterwards everybody stands as if nothing had been. The picture
// of the same: tests/poses.cjs. No browser needed.
//   node tests/poses.mjs
import assert from 'node:assert/strict';
import * as T from 'three';
const ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:/^create/.test(String(k))?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({getContext:()=>ctx,width:0,height:0})};
const {makeWalker}=await import('../src/yard/walker.js'),{makeLili}=await import('../src/lili.js'),{makeWinter}=await import('../src/winter.js'),{makeGinger}=await import('../src/yard/ginger.js');
const {plain,funOf}=await import('../src/yard/antics.js'),P=await import('../src/yard/poses.js'),{makeHousehold}=await import('../src/home-crew.js');
const V=(...a)=>new T.Vector3(...a),dt=1/30,{abs,max,min,sin,PI}=Math,fresh=()=>Object.assign({},plain,{k:1});
const at=o=>o.getWorldPosition(V());
function finite(root,what){root.updateMatrixWorld(true);root.traverse(o=>{for(const v of o.matrixWorld.elements)assert(Number.isFinite(v),what+': '+o.name+' is not a number');if(o.isMesh)for(const v of o.geometry.attributes.position.array)if(!Number.isFinite(v))assert.fail(what+': the skin of '+o.name+' is not a number')})}
// The joints that are to be seen.
const joints=root=>{const list=[];root.updateMatrixWorld(true);root.traverseVisible(o=>list.push(...o.matrixWorld.elements));return list};
const apart=(a,b)=>{assert.equal(a.length,b.length);let d=0;for(let i=0;i<a.length;i++)d=max(d,abs(a[i]-b[i]));return d};

// ---- The girl
for(const season of ['summer','winter']){
  const g=makeWalker(season),q=makeWalker(season),step=(f,more)=>g.update(dt,Object.assign({fun:f},more));
  const settle=f=>{for(let i=0;i<24;i++)step(f);g.root.updateMatrixWorld(true)};
  // How far her palms and soles are from where they were asked to be, and which way her knees look.
  function check(f,what,hand=.02){
    finite(g.root,season+' '+what);
    const [sr,sl]=g.points.sole.map(at),[pr,pl]=g.points.palm.map(at),out={};
    if(f.feet===1){assert(sr.distanceTo(V(f.ux,f.uy,f.uz))<.02,`${season} ${what}: her right foot is ${sr.distanceTo(V(f.ux,f.uy,f.uz)).toFixed(3)} off`);assert(sl.distanceTo(V(f.vx,f.vy,f.vz))<.02,`${season} ${what}: her left foot is ${sl.distanceTo(V(f.vx,f.vy,f.vz)).toFixed(3)} off`)}
    if(f.right===1)assert(pr.distanceTo(V(f.rx,f.ry,f.rz))<hand,`${season} ${what}: her right hand is ${pr.distanceTo(V(f.rx,f.ry,f.rz)).toFixed(3)} off`);
    if(f.left===1)assert(pl.distanceTo(V(f.lx,f.ly,f.lz))<hand,`${season} ${what}: her left hand is ${pl.distanceTo(V(f.lx,f.ly,f.lz)).toFixed(3)} off`);
    g.root.traverse(o=>{
      if(o.name!=='Thigh'||!o.isGroup)return;
      const shin=o.children.find(c=>c.name==='Shin'&&c.isGroup),foot=shin.children.find(c=>c.name==='Foot'&&c.isGroup),h=at(o),k=at(shin),a=at(foot),way=a.clone().sub(h),n=V(0,way.z,-way.y).normalize(),bow=k.sub(h).dot(n);
      assert(bow>-.004,`${season} ${what}: a knee bends backwards, ${bow.toFixed(3)}`)
    });
    return out
  }
  const one=(what,fill,hand)=>{const f=fill(fresh());settle(f);check(f,what,hand);return f};
  // Chairs of every height: she sits on it, her feet are on the ground or hang, never below it.
  for(let seat=.02;seat<.62;seat+=.04){
    one('seat '+seat.toFixed(2),f=>P.sit(f,{seat}));
    const hips=at(g.root.getObjectByName('Trunk')).y;assert(abs(hips-seat-.12)<.02+(season==='winter'?.017:0),'she does not sit on it: '+hips);
    for(const s of g.points.sole)assert(at(s).y>-.012,`${season} seat ${seat.toFixed(2)}: a foot is ${at(s).y.toFixed(3)} below the ground`);
    for(const k of g.points.knees)assert(at(k).z>.1,'a knee is not in front of her')
  }
  for(const deck of [0,.06,.12,.2])one('sledge',f=>P.sledge(f,{deck}));
  // Once round with the pedals, in small steps: no jump in the knees.
  let was=null;const ride=fresh();settle(P.cycle(ride,{turn:0}));
  for(let i=0;i<=72;i++){
    const f=P.cycle(ride,{turn:i/72*2*PI});step(f);g.root.updateMatrixWorld(true);check(f,'pedals '+i,.03);
    const now=g.points.knees.map(at);if(was)now.forEach((k,j)=>assert(k.distanceTo(was[j])<.03,'a knee jumps on the bicycle'));was=now
  }
  for(const pump of [-1,-.5,0,.5,1])one('swing '+pump,f=>P.swing(f,{pump}),.03);
  // On a bar: straight arms, all of her below it, and she goes with the bar.
  for(const y of [1.2,1.45,1.8]){
    const f=one('bar '+y,f=>P.hang(f,{y}));
    const top=at(g.points.crown),low=min(...g.points.sole.map(s=>at(s).y));assert(top.y<y+.06&&top.y>y-.2,'her head is at '+top.y+' under a bar at '+y);assert(low<y-1.1&&low>y-1.45,'her feet are at '+low);
    assert(at(g.points.knees[0]).y<y-.7,'her legs do not hang')
  }
  // One hand lets go: she stays below the other one.
  {const f=P.hang(fresh(),{y:1.5});f.left=0;settle(f);const p=at(g.points.palm[0]);assert(p.distanceTo(V(f.rx,f.ry,f.rz))<.02,'the hand that holds has let go');assert(abs(at(g.root.getObjectByName('Trunk')).x-f.rx)<.16,'she does not hang below that hand')}
  // Legs that hang swing on when she stops, and then they are quiet again.
  {
    const f=P.hang(fresh(),{y:1.5});settle(f);const feet=()=>{g.root.updateMatrixWorld(true);return at(g.points.sole[0]).z-g.root.position.z},calm=feet();
    for(let i=0;i<20;i++){g.root.position.z+=2*dt;step(f)}
    let most=0;for(let i=0;i<14;i++){step(f);most=max(most,feet()-calm)}assert(most>.05,'her legs do not swing on: '+most);
    for(let i=0;i<140;i++)step(f);assert(abs(feet()-calm)<.06,'they never come to rest');g.root.position.z=0
  }
  // Hand over hand and up the ladder: hands and feet are at a bar whenever they carry her.
  for(let i=0;i<=60;i++){
    const f=P.monkey(fresh(),{y:1.5,way:i*.02});i?step(f):settle(f);finite(g.root,'monkey bars');
    if(i%5===0){assert(max(f.right,f.left)===1,'no hand holds her');settle(f);check(f,'monkey '+i,.03)}
  }
  for(let i=0;i<=48;i++){
    const f=P.climb(fresh(),{way:i*.02});if(i)step(f);else settle(f);if(i%4===0)settle(f),check(f,'ladder '+i,.03);
    const on=[[f.rx,f.ry,f.rz],[f.lx,f.ly,f.lz]].filter(p=>abs((p[1]+i*.02)/.24-Math.round((p[1]+i*.02)/.24))<.03).length;assert(on>=1,'both hands are in the air')
  }
  for(let t=0;t<=1;t+=.1)for(const high of [0,1])one('throw '+t.toFixed(1),f=>P.toss(f,{t,high}),.03);
  one('kick',f=>Object.assign(P.feet(f,.06,0,.045),{vy:.22,vz:.46,toe:-.25}));
  // Whatever anybody asks for, she stays in one piece.
  let seed=5;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<500;i++){const f=fresh();for(const n of ['hip','feet','dangle','right','left','yawn','whee','kneel','seat','lean'])f[n]=rnd()<.5?0:rnd();for(const n of ['hipy','hipz','bend','ux','uy','uz','vx','vy','vz','toe','rx','ry','rz','lx','ly','lz','grip'])f[n]=rnd()*2.4-1.2;f.k=rnd();step(f,{speed:rnd()});if(i%25===0)finite(g.root,'anything')}
  // Half of the numbers are missing: they count as nothing, see funOf().
  step(funOf({fun:null},{fun:{k:1,hip:1,hipy:.5}}));finite(g.root,'half a film');
  // A film comes and goes softly, and behind it she stands like her twin who has never acted.
  const twin=makeWalker(season),actor=makeWalker(season),f=P.cycle(fresh());let last=null,jump=0;
  for(let i=0;i<150;i++){
    f.k=max(0,min(1,i/10,(80-i)/10));twin.update(dt,{});actor.update(dt,{fun:f.k?f:undefined});actor.root.updateMatrixWorld(true);
    const now=[at(actor.points.crown),...actor.points.palm.map(at),...actor.points.sole.map(at)];if(last)now.forEach((p,j)=>jump=max(jump,p.distanceTo(last[j])));last=now
  }
  assert(jump<.14,season+': she jerks into the saddle by '+jump.toFixed(3));
  const hairless=r=>{const l=[];r.updateMatrixWorld(true);r.traverse(o=>{if(o.isGroup)l.push(...o.matrixWorld.elements)});return l};
  const rest=apart(hairless(actor.root),hairless(twin.root));assert(rest<1e-3,season+': she does not stand as before, '+rest)
}

// ---- Lili and the cats
for(const [name,make] of [['Lili',()=>makeLili()],['Winter',()=>makeWinter()],['Ryzhik',()=>makeGinger()]]){
  const dog=name==='Lili',m=make(),twin=make(),go=(o,f,speed=0,run=0)=>dog?o.update(dt,speed,false,0,false,false,0,0,{run,fun:f}):o.update(dt,speed,false,0,{run,fun:f});
  const settle=(f,n=20)=>{for(let i=0;i<n;i++)go(m,f);m.root.updateMatrixWorld(true)};
  const paws=()=>{const l=[];m.root.traverse(o=>{if(o.name==='Paw')l.push(at(o))});return l},tail=()=>at(m.points.tail),nose=()=>at(m.points.nose);
  settle(Object.assign(fresh(),{}));const stand=paws(),up=tail(),face=nose();assert.equal(stand.length,4);
  for(const side of [-1,1]){
    let least=9,most=0,quiver=0,prev=0;const f=Object.assign(fresh(),{hike:side});settle(f);
    for(let i=0;i<40;i++){go(m,f);finite(m.root,name+' hike');const p=paws(),t=tail();
      if(dog){
        // The paws come in the order: hind right, hind left, then the forelegs.
        const i0=side<0?0:1;assert(p[i0].y>.26&&p[i0].x*side>.22,`${name}: the leg is not up, ${p[i0].toArray().map(v=>v.toFixed(2))}`);
        p.forEach((q,j)=>{if(j!==i0)assert(q.distanceTo(stand[j])<.045,name+': another paw has moved, '+q.distanceTo(stand[j]).toFixed(3))})
      }else{least=min(least,p[0].y,p[1].y);most=max(most,p[0].y,p[1].y);quiver+=abs(t.x-prev);prev=t.x;assert(t.y>up.y&&abs(t.z-up.z)<.2,name+': the tail is not up');p.slice(2).forEach((q,j)=>assert(q.distanceTo(stand[j+2])<.03,name+': a forepaw has moved'))}
    }
    if(!dog)assert(most-least>.015&&quiver>.05,name+' neither treads nor trembles')
  }
  for(const side of [-1,1]){
    const i0=side<0?2:3;let near=9,ear=9;
    for(let t=0;t<3.6;t+=dt){const f=Object.assign(fresh(),{groom:1,groomSide:side,groomAt:t+.001});t?go(m,f):settle(f);m.root.updateMatrixWorld(true);
      const p=paws();near=min(near,p[i0].distanceTo(at(m.points.tongue)));assert(p[i0].y>.2,name+': the paw is not up');assert(p[5-i0].y<.09,name+': the other forepaw is in the air');
      ear=min(ear,p[i0].distanceTo(at(m.points.crown)))}
    finite(m.root,name+' wash');assert(near<.09,`${name} does not lick the paw: ${near.toFixed(3)}`);if(!dog)assert(ear<.13,`${name} does not wash behind the ear: ${ear.toFixed(3)}`)
  }
  // By his own clock it goes on by itself.
  {const f=Object.assign(fresh(),{groom:1}),seen=new Set();settle(f);for(let i=0;i<110;i++){go(m,f);m.root.updateMatrixWorld(true);seen.add(Math.round(paws()[2].y*50))}assert(seen.size>(dog?1:4),name+' has frozen in the middle of the wash')}
  if(dog){
    settle(Object.assign(fresh(),{pull:1}));const chest=at(m.points.chest);settle(fresh());const high=at(m.points.chest);assert(chest.y<high.y-.05,'the breast is not low in the harness');
    for(const run of [0,2.4,3.4]){let low=9;for(let i=0;i<90;i++){go(m,Object.assign(fresh(),{pull:1}),run?1:0,run);m.root.updateMatrixWorld(true);low=min(low,...paws().map(p=>p.y))}assert(low>.012,'a paw goes through the ground in the harness: '+low);finite(m.root,'harness')}
  }
  settle(Object.assign(fresh(),{yawn:1}),30);finite(m.root,name+' yawn');assert(nose().y>face.y+.03,name+': the head does not go back');const jaw=m.root.getObjectByName(dog?'Lower jaw':'Chin');assert(jaw.rotation.x>.5,name+': the mouth is hardly open, '+jaw.rotation.x);
  settle(Object.assign(fresh(),{whee:1}),30);finite(m.root,name+' whee');assert(jaw.rotation.x>.25,name+' does not cheer');
  let seed=9;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<300;i++){const f=fresh();for(const n of ['hike','groom','groomSide','pull','yawn','whee','sit','aim','wag'])f[n]=rnd()<.5?0:rnd()*(/hike|Side/.test(n)?2:1)-(/hike|Side/.test(n)?1:0);f.k=rnd();f.ay=.4;f.az=.4;go(m,f,rnd(),rnd()*3);if(i%25===0)finite(m.root,name+' anything')}
  // Behind it he stands like his twin who has never acted.
  const actor=make(),f=Object.assign(fresh(),{hike:.7,groom:.5,pull:.5,yawn:.6,whee:.6});
  for(let i=0;i<120;i++){f.k=max(0,min(1,i/10,(60-i)/10));go(twin,undefined);go(actor,f.k?f:undefined)}
  const rest=apart(joints(actor.root),joints(twin.root));assert(rest<1e-3,`${name} does not stand as before: ${rest}`);
  finite(actor.root,name+' at rest')
}

// ---- A film over a quiet pose: weights melt, a place is taken over from where it is
{
  const f=funOf({fun:Object.assign({},plain,{k:.5,hip:1,hipy:.5})},{fun:Object.assign({},plain,{k:1,feet:1,ux:-.1,uy:.3,uz:.2,groom:1,groomSide:1})});
  assert(f.hip>.2&&f.hip<.6&&f.hipy===.5,'the hips come from nowhere');assert(f.feet>.4&&f.feet<.6&&f.uy===.3);for(const n in plain)assert(Number.isFinite(f[n]),n)
}
// ---- At home: the film of my own hero lies in the state of the game, that of a friend in his body
{
  const s={p:{x:0,y:.018,z:0},heading:0,speed:0,air:false,v:0,windup:0,impact:0,floor:.018,bark:0},nav={valid:()=>true,clear:()=>true,move:()=>.018,path:()=>[]};
  const house=makeHousehold({s,nav,hero:'girl',seats:['Соня',null,null,null],send:()=>{},now:()=>0}),me=house.body('girl'),f=fresh();
  me.fun=f;assert.equal(s.fun,f);s.fun=null;assert.equal(me.fun,null);
  for(const h of ['girl','dog','cat','red'])for(const n of ['tilt','bank','tumble','sink'])assert.equal(house.body(h)[n],0,h+' '+n);
  s.fun=f;house.close();assert.equal(s.fun,null)
}
console.log('poses: she sits, rides, hangs, climbs and throws, the animals wash, pull, yawn and lift a leg');
