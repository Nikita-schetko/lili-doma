// The hands of the girl: open and different at home, closed around the strap only while there
// is one, the right thumb on the right side, the strap without a gap. No browser needed.
//   node tests/yard-hands.mjs
import assert from 'node:assert/strict';
import * as T from 'three';
// The paint of her face is of no interest here: a canvas that swallows everything.
const ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:/^create/.test(String(k))?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({getContext:()=>ctx,width:0,height:0})};
const {addHand}=await import('../src/yard/hands.js'),{makeWalker}=await import('../src/yard/walker.js'),{makeRope,makeLeashMesh}=await import('../src/yard/leash.js'),{plain}=await import('../src/yard/antics.js');
const V=(...a)=>new T.Vector3(...a),dt=1/30;

// ---- The grids of one hand
const pour=(s,winter,kind)=>{
  const list=[],p=V(),g={sheet(color,n,m,at,o){const pos=[],nor=[],c=new T.Color();for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){at(i,j,p,c.setRGB(1,1,1));pos.push(p.clone())}o.rim((i,j,v)=>{nor[i*(m+1)+j]=v.clone()});list.push({n,m,pos,nor,flip:!!o.flip})}};
  addHand(g,s,winter,kind,0,new T.Color(1,1,1),new T.Color(1,0,0));return list
};
let triangles=0;
for(const winter of [false,true]){
  const open=pour(-1,winter,'rest'),left=pour(1,winter,'rest');
  if(!winter)assert.equal(open.length,6,'a palm, four fingers and a thumb');
  if(!winter)triangles=open.reduce((s,q)=>s+2*q.n*q.m,0);
  for(const kind of ['rest','hold','flat']){
    const hand=pour(-1,winter,kind);
    assert.deepEqual(hand.map(q=>[q.n,q.m]),open.map(q=>[q.n,q.m]),kind+' cannot melt into the open hand');
    for(const q of hand)for(const v of q.pos.concat(q.nor))assert(Number.isFinite(v.x+v.y+v.z),kind+' is not a number');
    // The skin looks outwards: the way its triangles are wound and its light agree. Inside a
    // fist some of it lies in folds that nobody sees.
    let good=0,all=0;
    for(const q of hand)for(let i=1;i<q.n-1;i++)for(let j=0;j<q.m;j++){
      const w=q.m+1,a=q.pos[i*w+j],b=q.pos[i*w+j+1],c=q.pos[(i+1)*w+j],n=V().subVectors(b,a).cross(V().subVectors(c,a));if(q.flip)n.negate();
      if(n.length()<1e-8)continue;all++;if(n.dot(q.nor[i*w+j])>0)good++
    }
    // No thorn and no notch in a mitten: every point lies among its neighbours.
    if(winter){const q=hand[0],w=q.m+1,at=(i,j)=>q.pos[i*w+(j+q.m)%q.m];for(let i=1;i<q.n;i++)for(let j=0;j<q.m;j++){const d=V().add(at(i-1,j)).add(at(i+1,j)).add(at(i,j-1)).add(at(i,j+1)).multiplyScalar(.25).distanceTo(at(i,j));assert(d<.009,kind+': a thorn of '+(d*1000).toFixed(0)+' mm on the mitten')}}
    assert(good/all>(kind==='hold'?.86:.93),`${kind} ${winter?'mitten':'hand'} is turned inside out: ${(good/all).toFixed(2)}`)
  }
  // Left and right are mirror images, and both palms look at each other.
  open.forEach((q,i)=>q.pos.forEach((v,k)=>assert(Math.abs(v.x+left[i].pos[k].x)+Math.abs(v.y-left[i].pos[k].y)+Math.abs(v.z-left[i].pos[k].z)<1e-6,'the left hand is another hand')))
}
{
  // Four fingers of different length with daylight between the stretched ones, short and round.
  const hand=pour(-1,false,'flat'),ends=hand.slice(1).map(q=>q.pos[q.n*(q.m+1)]),low=hand.map(q=>Math.min(...q.pos.map(v=>v.y)));
  for(let i=0;i<3;i++)assert(ends[i].distanceTo(ends[i+1])>.0165,'two fingers are glued together');
  assert(ends[4].distanceTo(ends[0])>.04,'the thumb does not stand off');
  const long=-Math.min(...low),wide=Math.max(...hand[0].pos.map(v=>v.z))-Math.min(...hand[0].pos.map(v=>v.z));
  assert(long>.105&&long<.14&&wide/long>.42,'not the hand of a child: '+long.toFixed(3)+' by '+wide.toFixed(3));
  const fist=pour(-1,false,'hold');assert(-Math.min(...fist.map(q=>Math.min(...q.pos.map(v=>v.y))))<.085,'the hand does not close')
}

// ---- On the girl herself
const mesh=(g,arm)=>{const q=[];g.root.traverse(o=>{if(o.isMesh&&o.name==='Forearm')q.push(o)});return q[arm]};
const reach=(g,arm)=>{const p=mesh(g,arm).geometry.attributes.position;let y=0;for(let i=1;i<p.array.length;i+=3)y=Math.min(y,p.array[i]);return -y};
const run=(g,t,pose={})=>{for(let i=0;i<Math.round(t/dt);i++)g.update(dt,pose);g.root.updateMatrixWorld(true)};
const at=o=>V().setFromMatrixPosition(o.matrixWorld);
for(const season of ['summer','winter']){
  const g=makeWalker(season);run(g,1);
  const open=reach(g,0);
  assert(Math.abs(open-reach(g,1))<.012,season+': one hand is a fist without a leash');
  // Orange belongs to the leash, not to her hand.
  for(const arm of [0,1]){const c=mesh(g,arm).geometry.attributes.color.array,strap=new T.Color(0xff5a1f);for(let i=0;i<c.length;i+=3)assert(Math.abs(c[i]-strap.r)+Math.abs(c[i+1]-strap.g)+Math.abs(c[i+2]-strap.b)>.05,season+': a piece of the strap sticks to her hand')}
  // Both arms hang, the thumbs in front, the elbows a little bent, and never alike.
  let same=0,n=0;for(let i=0;i<90;i++){run(g,dt);const r=at(g.points.palm[0]),l=at(g.points.palm[1]);assert(r.y<.72&&l.y<.72,'an arm is held up');n++;if(Math.abs(r.x+l.x)<.002&&Math.abs(r.z-l.z)<.002)same++}
  assert(same<n*.2,season+': the arms hang like a mirror image');
  // With the strap the right one closes within a fifth of a second, the left one stays as it is.
  run(g,.2,{hold:1});assert(open-reach(g,0)>.02,season+': the hand closes too slowly');assert(Math.abs(open-reach(g,1))<.012,season+': the left hand closes too');
  run(g,1,{hold:1,aim:.4});assert(at(g.hand).y>.66,season+': the leash is held too low');
  run(g,.2);assert(open-reach(g,0)<.012,season+': the hand opens too slowly');run(g,.6);
  // Palms: down on the fur, forward when she waves.
  const face=(palm,arm)=>V(arm?1:-1,0,0).transformDirection(palm.matrixWorld);
  run(g,1.2,{wave:1});assert(face(g.points.palm[1],1).z>.6,season+': she waves with the back of her hand');
  run(g,1.4,{pet:1,crouch:1});assert(face(g.points.palm[1],1).y<-.6,season+': she strokes with the edge of her hand');
  run(g,1);assert(face(g.points.palm[0],0).x>.4&&face(g.points.palm[1],1).x<-.4,season+': the palms do not look at each other');
  // The handle of the seesaw, 28 cm before her seat, is really in both hands.
  run(g,1,{bar:1,crouch:.6});const seat=g.root.getObjectByName('Trunk').position;
  for(const [o,s] of [[g.hand,-1],[g.left,1]]){const p=at(o);assert(Math.hypot(p.y-seat.y-.105,p.z-.28)<.04&&Math.abs(p.x-s*.1)<.03,season+': the handle is beside her hand: '+[p.x,p.y-seat.y,p.z].map(v=>v.toFixed(3)))}
  run(g,1);
  // Nothing breaks when everything comes at once and changes all the time.
  let r=7;const rnd=()=>(r=r*16807%2147483647)/2147483647;
  for(let i=0;i<900;i++){const q=()=>rnd()<.5?0:rnd();g.update([.016,.033,.1,0][i&3],{speed:q(),hold:rnd()<.5?1:0,grab:q(),bar:q(),lap:q(),wave:q(),cheer:q(),pet:q(),crouch:q(),throw:q(),pull:q(),aim:rnd()*6-3,fun:rnd()<.4?{...plain,k:q(),right:q(),rx:-.1,ry:.9,rz:.3,left:q(),lx:.1,ly:.8,lz:.3,flat:q(),kneel:q(),laugh:q()}:undefined})}
  for(const arm of [0,1])for(const k of ['position','normal'])assert(mesh(g,arm).geometry.attributes[k].array.every(Number.isFinite),season+': broken numbers in her hand');
  run(g,1.5);assert(Math.abs(open-reach(g,0))<.012&&Math.abs(open-reach(g,1))<.012,season+': something stays in her hands');

  // ---- The strap: from the fist into the leash without a gap, its loop always below the hand
  const leash=makeLeashMesh(),rope=makeRope(),pos=leash.root.geometry.attributes.position;
  for(const [x,z,pull] of [[.5,1.3,0],[-.6,-1.1,0],[.1,2.3,1],[.3,.35,0],[-1.4,.2,.4]]){
    const neck={x,y:.36,z};
    for(let i=0;i<45;i++){g.update(dt,{hold:1,pull,aim:Math.atan2(x,z)});g.root.updateMatrixWorld(true);const h=at(g.hand);const l=Math.min(2.4,Math.hypot(h.x-x,h.y-.36,h.z-z)*1.04+.2);if(!i)rope.reset(h,neck,l,.03);rope.step(dt,h,neck,l,.03);leash.update(rope.points,pull,g.hand)}
    const h=at(g.hand),middle=o=>{const v=V();for(let j=0;j<8;j++)v.add(V().fromBufferAttribute(pos,o+j));return v.multiplyScalar(1/8)},sewn=pos.count-8*28,ways=[];
    assert(pos.array.every(Number.isFinite),'broken strap');
    for(let i=0;i<28;i++)ways.push(middle(sewn+i*8));
    assert(ways[27].distanceTo(middle(0))<.002,season+': a gap of '+(ways[27].distanceTo(middle(0))*100).toFixed(1)+' cm in the strap at '+[x,z]);
    for(let i=1;i<28;i++)assert(ways[i].distanceTo(ways[i-1])<.05,'the strap jumps');
    assert(Math.max(...ways.map(v=>v.y))<h.y+.05,season+': the loop stands above her hand');assert(Math.min(...ways.map(v=>v.distanceTo(h)))<.02,'the strap runs beside the hand')
  }
}
assert(triangles<1300,'a hand of '+triangles+' triangles');
console.log('PASS · her hands: open at home, closed around the strap within .2 s, thumbs on the right side, the handle and the strap really in them')
