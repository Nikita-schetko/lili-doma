// The guests' car without a screen: a closed skin whose panels share their light, doors that
// open without cutting into the wing, room for two people in front who are seen through the
// windscreen from the path, and a place in the yard that is in nobody's way.
//   node tests/yard-megane.mjs
import assert from 'node:assert/strict';
import * as T from 'three';
// The drawings are of no interest here, only that no word and no number is written on the car.
let words=0;const ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:/^create/.test(String(k))?()=>({addColorStop(){}}):/Text$/.test(String(k))?()=>{words++}:()=>{},set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({getContext:()=>ctx,width:0,height:0})};
const {makeMegane}=await import('../src/yard/megane.js'),{makePerson}=await import('../src/yard/people.js');
const {front,blocks}=await import('../src/yard/layout.js'),{yardNavigation}=await import('../src/yard/nav.js');
const {abs,hypot,PI,sin,cos,min,max}=Math,V=(...a)=>new T.Vector3(...a);
let seed=11;const random=()=>(seed=(Math.imul(seed,48271)>>>0)%2147483647)/2147483647,between=(a,b)=>a+(b-a)*random();

// The two meshes as the shader would draw them: every point moved by its bone.
function solid(car,name){
  const g=car.root.getObjectByName(name).geometry,p=g.attributes.position.array,n=g.attributes.normal.array,l=g.attributes.look.array,ix=g.index.array,b=car.bones,q=new Float64Array(p.length);
  const pose=()=>{for(let i=0;i<p.length/3;i++){const k=max(0,l[i*3])*3;for(let r=0;r<3;r++){const v=b[k+r];q[i*3+r]=l[i*3]<0?p[i*3+r]:v.x*p[i*3]+v.y*p[i*3+1]+v.z*p[i*3+2]+v.w}}return q};
  pose();return {p,n,l,ix,q,pose,geometry:g}
}
// The first triangle a ray meets: how far, which one, seen from its front or its back
function shoot(m,o,d,skip,far=99){
  let best=far,hit=-1,front=true;const {q,ix}=m,E1=[0,0,0],E2=[0,0,0];
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3;for(let k=0;k<3;k++){E1[k]=q[b+k]-q[a+k];E2[k]=q[c+k]-q[a+k]}
    const px=d.y*E2[2]-d.z*E2[1],py=d.z*E2[0]-d.x*E2[2],pz=d.x*E2[1]-d.y*E2[0],det=E1[0]*px+E1[1]*py+E1[2]*pz;if(abs(det)<1e-12)continue;
    const tx=o.x-q[a],ty=o.y-q[a+1],tz=o.z-q[a+2],u=(tx*px+ty*py+tz*pz)/det;if(u<0||u>1)continue;
    const rx=ty*E1[2]-tz*E1[1],ry=tz*E1[0]-tx*E1[2],rz=tx*E1[1]-ty*E1[0],v=(d.x*rx+d.y*ry+d.z*rz)/det;if(v<0||u+v>1)continue;
    const t=(E2[0]*rx+E2[1]*ry+E2[2]*rz)/det;if(t>1e-4&&t<best&&!(skip&&skip(ix[i]))){best=t;hit=ix[i];front=det>0}
  }
  return {t:best,hit,front}
}
const BODY='Megane body',GLASS='Megane glass';

for(const season of ['summer','winter']){
  const car=makeMegane(season),body=solid(car,BODY),glass=solid(car,GLASS),meshes=[];car.root.traverse(o=>{if(o.isMesh)meshes.push(o)});
  // ---- Size and budget
  assert.equal(meshes.length,2,'two draw calls');const triangles=(body.ix.length+glass.ix.length)/3;assert(triangles<=9000,triangles+' triangles');
  for(const m of [body,glass])for(const a of [m.p,m.n])assert(a.every(Number.isFinite),'NaN in the shape');
  assert.equal(words,0,'something is written on the car');
  const box=new T.Box3();for(let i=0;i<body.p.length/3;i++)if(body.l[i*3+2]===1&&body.l[i*3]!==3&&body.l[i*3]!==4)box.expandByPoint(V(body.p[i*3],body.p[i*3+1],body.p[i*3+2]));
  const size=box.getSize(V());assert(abs(size.z-4.2)<.04&&abs(size.x-1.8)<.06&&abs(box.max.y-1.47)<.01,'size '+size.toArray().map(v=>v.toFixed(2)));
  // ---- Nothing in the numbers whatever one asks for
  const keys=['doorL','doorR','backL','backR','trunk','windowL','windowR','lights','bounce','lean','snow','wipers','steer','blink'];
  for(let i=0;i<600;i++){
    const s={};for(const k of keys)if(random()<.4)s[k]=random()<.1?undefined:k==='blink'?[-1,1,2][Math.floor(random()*3)]:k==='steer'||k==='lean'?between(-1,1):random();
    car.update([0,1/60,1/30,.085][i%4],s);assert(car.bones.every(b=>[b.x,b.y,b.z,b.w].every(Number.isFinite)),'a bone is lost');
    if(i%60===0)for(const m of [body,glass])assert(m.pose().every(Number.isFinite));
    assert(car.wiper(0).concat(car.wiper(1)).every(Number.isFinite))
  }
  car.settle();car.update(0);body.pose();glass.pose();
  // ---- One skin: panels that meet share their light, whatever door they belong to
  const cells=new Map();let shared=0;
  for(let i=0;i<body.p.length/3;i++)if(body.l[i*3+2]===1&&abs(body.l[i*3+1]-.42)<.01){
    const k=[0,1,2].map(e=>Math.round(body.p[i*3+e]*4000)).join(),c=cells.get(k);
    if(!c)cells.set(k,i);else{const d=body.n[i*3]*body.n[c*3]+body.n[i*3+1]*body.n[c*3+1]+body.n[i*3+2]*body.n[c*3+2];if(body.l[c*3]!==body.l[i*3]){shared++;assert(d>.995||body.p[i*3+1]<.31,'a crease between bones '+body.l[c*3]+' and '+body.l[i*3]+' at '+k)}}
  }
  assert(shared>90,'the doors do not meet the body: '+shared);
  // ---- Closed: from wherever one looks, the first thing is the outside of something. The
  // wheel arches are cut out on the sheet, so look above them.
  const lamp=i=>glass.l[i*3+2]>.4,arm=i=>body.l[i*3]>8&&body.l[i*3]<12;let seen=0;const holes=[];
  for(let i=0;i<2500;i++){
    const a=random()*2*PI,h=between(-.1,1.2),o=V(sin(a)*cos(h)*7,.9+sin(h)*7,cos(a)*cos(h)*7);if(o.y<.3)o.y=.3;
    const to=V(between(-.8,.8),between(.72,1.4),between(-1.95,1.95)),d=to.clone().sub(o).normalize(),q=shoot(body,o,d,arm),w=shoot(glass,o,d,lamp);
    if(q.hit<0&&w.hit<0)continue;const y=o.y+d.y*min(q.t,w.t);if(y<.72)continue;
    seen++;if(!(w.t<q.t?w.front:q.front))holes.push(o.clone().addScaledVector(d,min(q.t,w.t)).toArray().map(v=>v.toFixed(2)).join())
  }
  // A look along the glass may slip behind a frame: the pane lies a few millimetres deeper.
  assert(seen>1800&&holes.length<=2,holes.length+' looks into the car: '+holes.slice(0,5).join(' / '));

  // ---- Paint where it belongs. Beside the windows the edges of the doors and of their openings
  // are black: a blue one looks like a gap. The lips of the wheel arches stand on the skin from the
  // sill to the sill, or the two cut each other to splinters.
  const color=body.geometry.attributes.color.array,blueish=i=>color[i*4+2]-color[i*4]>.06;let edges=0;
  for(let i=0;i<body.p.length/3;i++){
    const [x,y,z]=[0,1,2].map(k=>body.p[i*3+k]),e=abs(x);if(body.l[i*3+2]<.4||y<1.09||y>1.33||z>.5||z<-1.1||e<.5)continue;
    const deep=car.side(z,y)[0]-e;if(deep>.004&&deep<.07){edges++;assert(!blueish(i),'a blue edge beside the window at '+[x,y,z].map(v=>v.toFixed(2)))}
  }
  assert(edges>60,'only '+edges+' edges beside the windows');
  for(const e of [-1,1])for(const c of [1.26,-1.32])for(let a=-10;a<=190;a+=5){
    const y=.325+sin(a*PI/180)*.374,z=c+cos(a*PI/180)*.374,w=shoot(body,V(e*2,y,z),V(-e,0,0));assert(w.hit>=0&&color[w.hit*4]<.5,'the skin cuts through the lip of an arch at '+a+' degrees, '+[e,c])
  }
  // The lining of the tailgate ends on the edge of its skin
  {const lid=[];for(let i=0;i<body.p.length/3;i++)if(body.l[i*3]===15)lid.push(i);const rim=lid.filter(i=>body.l[i*3+2]===1&&abs(body.p[i*3+1]-.6)<.002);assert(rim.length>=10);
    for(const i of rim)assert(lid.some(j=>body.l[j*3+2]===0&&hypot(...[0,1,2].map(k=>body.p[j*3+k]-body.p[i*3+k]))<.005),'a gap between the skin of the tailgate and its lining')}

  // ---- Doors: the hinge stays, the edge swings out, nothing of the door comes through the wing
  const edge=(bone,f)=>{let best=-1,v=-1e9;for(let i=0;i<body.p.length/3;i++)if(body.l[i*3]===bone&&body.l[i*3+2]===1){const q=f(i);if(q>v){v=q;best=i}}return best};
  for(const [key,bone,e] of [['doorL',3,1],['doorR',4,-1],['backL',1,1],['backR',2,-1]]){
    const i=edge(bone,i=>-body.p[i*3+2]),x0=body.p[i*3],handle=[];for(let k=0;k<=10;k++){
      car.settle();car.update(0,{[key]:k/10});body.pose();handle.push(e*body.q[i*3]);
      // In front of its seam the door dives behind the skin of the body
      for(let j=0;j<body.p.length/3;j++)if(body.l[j*3]===bone&&body.l[j*3+2]>=.5&&body.p[j*3+1]<.95&&abs(body.p[j*3])<.9){
        const x=e*body.q[j*3],y=body.q[j*3+1],z=body.q[j*3+2];const was=body.p[j*3+2];if(z>was+.004&&z>(bone>2?.81:-.24))assert(x<car.side(z,y)[0]+.003,key+' cuts through the skin by '+(x-car.side(z,y)[0]).toFixed(3)+' at '+y.toFixed(2)+','+z.toFixed(2)+' open '+k/10)
      }
    }
    assert(handle.every((v,k)=>!k||v>handle[k-1])&&handle[10]>abs(x0)+.55,key+' does not swing out')
  }
  {const i=edge(15,i=>-body.p[i*3+1]);car.settle();car.update(0,{trunk:1});body.pose();assert(body.q[i*3+1]>1.35,'the tailgate stays down')}
  // A pane that is down shows nothing above its sill
  car.settle();car.update(0,{windowL:1,windowR:.5});glass.pose();let whole=0;
  for(let i=0;i<glass.q.length/3;i++)if(glass.l[i*3]===13){const [x,y,z]=[0,1,2].map(k=>glass.q[i*3+k]);assert(y<car.side(z,.9)[1]+.14&&y<1.02,'the pane still stands at '+y);assert(abs(x)<car.side(z,.8)[0]+.01)}else if(glass.l[i*3]===14)whole=max(whole,glass.q[i*3+1]);
  assert(whole>1.12&&whole<1.25,'half a pane '+whole);

  // ---- The wipers run over the glass and never through it
  for(let k=0;k<=20;k++){
    car.settle();car.update(0,{wipers:k/20});body.pose();
    for(let i=0;i<body.p.length/3;i++)if(body.l[i*3]===9||body.l[i*3]===10){
      const o=V(body.q[i*3],body.q[i*3+1]+.4,body.q[i*3+2]),w=shoot(glass,o,V(0,-1,0),i=>lamp(i)||glass.l[i*3]!==0);if(w.hit>=0)assert(w.t-.4<.085&&w.t-.4>.002,'a wiper '+(w.t-.4).toFixed(3)+' off the glass at '+k/20)
    }
    for(const i of [0,1]){const [x,y,z]=car.wiper(i);assert(y>.95&&y<1.5&&abs(x)<.8,'the tip is at '+[x,y,z].map(v=>v.toFixed(2)))}
  }
  car.settle();car.update(0,{snow:season==='winter'?1:0});body.pose();glass.pose();

  // ---- One can stand on it: roof(x,z) and bonnet(x,z) lie on the metal
  const metal=i=>body.l[i*3+2]!==1||body.l[i*3]!==0||body.p[i*3+1]<.7;
  for(let i=0;i<60;i++){
    let x=between(-.45,.45),z=between(-1.3,.05),w=shoot(body,V(x,3,z),V(0,-1,0),metal);assert(abs(3-w.t-car.roof(x,z)+(season==='winter'?.085:0))<.008,'the roof is at '+(3-w.t)+' not '+car.roof(x,z));
    x=between(-.5,.5);z=between(1.2,1.75);w=shoot(body,V(x,3,z),V(0,-1,0),metal);assert(abs(3-w.t-car.bonnet(x,z))<.008,'the bonnet is at '+(3-w.t)+' not '+car.bonnet(x,z))
  }
  assert(Number.isFinite(car.roof(9,9))&&Number.isFinite(car.bonnet(-9,0)));

  // ---- Two people in front: as tall as Grandpa and Grandma, legs folded as in a car
  const room={};car.root.updateMatrixWorld(true);
  for(const [seat,kind,tall] of [['driver','reader',1.62/1.75],['front','granny',1.42/1.57]]){
    const p=makePerson(kind,season),holder=new T.Group(),q=new T.Quaternion(),e=new T.Euler(),bone={};holder.scale.setScalar(tall);car.seats[seat].add(holder);holder.add(p.root);p.root.position.set(0,-.48,.4);
    p.root.traverse(o=>{if(o.isBone)bone[o.name]=o});for(let i=0;i<80;i++)p.update(.05,{sit:1});
    for(const s of ['L','R']){bone['Thigh '+s].quaternion.setFromEuler(e.set(-1.62,0,0));bone['Shin '+s].quaternion.setFromEuler(e.set(.45,0,0));bone['Foot '+s].quaternion.setFromEuler(e.set(.5,0,0))}
    car.root.updateMatrixWorld(true);const mesh=p.root.children.find(o=>o.isSkinnedMesh),v=V(),g=mesh.geometry.attributes;mesh.skeleton.update();
    const [hx,hy,hz]=car.helm.at,ring=V(),up=V(0,0,1).applyEuler(new T.Euler(car.helm.tilt,0,0));let head=9,side=9,wheel=9,low=9;
    for(let i=0;i<g.position.count;i++){
      mesh.getVertexPosition(i,v);v.applyMatrix4(mesh.matrixWorld);
      head=min(head,car.roof(v.x,v.z)-(season==='winter'?.085:0)-v.y);low=min(low,v.y);
      // The inner side of the door is seven centimetres behind its skin
      if(v.y>.34)side=min(side,car.side(v.z,min(1.3,v.y))[0]-(v.y<.95?.075:.02)-abs(v.x));
      if(seat==='driver'){ring.set(v.x-hx,v.y-hy,v.z-hz);const a=ring.dot(up),r=hypot(...ring.clone().addScaledVector(up,-a).toArray());wheel=min(wheel,hypot(r-car.helm.r,a)-.0145)}
    }
    assert(head>.015,seat+' touches the roof: '+head.toFixed(3));assert(side>.01,seat+' touches the door: '+side.toFixed(3));if(seat==='driver')assert(wheel>.01,'the steering wheel cuts into him: '+wheel.toFixed(3));assert(low>.27,seat+' stands through the floor: '+low.toFixed(2));
    room[seat]=[head,side,wheel].filter(v=>v<9).map(v=>Math.round(v*100)).join('/')+' cm'
  }
  // Their soles are .27 below the cushion: the carpet is there, and the belly of the car below it
  for(const seat of ['driver','front']){
    const c=car.seats[seat].getWorldPosition(V()),o=V(c.x+.08*Math.sign(c.x),c.y-.06,.7),down=shoot(body,o,V(0,-1,0)),sole=c.y-.27;
    assert(abs(o.y-down.t-sole)<.012,seat+': the carpet is at '+(o.y-down.t).toFixed(3)+', the soles at '+sole.toFixed(3));
    const side=shoot(body,V(c.x*8,sole+.01,.7),V(-Math.sign(c.x),0,0));assert(side.hit>=0&&abs(c.x*8)-side.t>.6,seat+': the shoes are seen below the sill')
  }
  // Their faces are free for the lens of the girl, of Lili and of a cat, as they come along the
  // path. Mouth, eyes, forehead and the hair on top (his tuft!): above the cushion and forward of
  // it, as measured on Grandpa and Grandma themselves.
  const face={driver:[[.615,.1],[.725,.11],[.82,.08],[.915,-.02]],front:[[.59,.1],[.685,.11],[.78,.08],[.865,-.02]]},parts=['mouth','eyes','forehead','hair'],free=[0,0,0,0];let looks=0;
  for(const [y,back] of [[2.1,3.7],[1.65,2.6],[1.35,2.5]])for(let along=-1.65;along<=1.66;along+=.55)for(const seat in face){
    looks++;face[seat].forEach(([up,ahead],i)=>{
      const o=V(along*1.5,y,2.1+.9+back),d=car.seats[seat].getWorldPosition(V()).add(V(0,up,ahead)).sub(o),far=d.length();d.normalize();
      if(shoot(body,o,d,i=>body.l[i*3]===9||body.l[i*3]===10,far).hit<0)free[i]++
    })
  }
  const share=free.map(f=>Math.round(100*f/looks));share.forEach((v,i)=>assert(v>=(i<3?95:80),'their '+parts[i]+' is hidden: free in '+v+' % of the looks'));
  // From the path, at the height of the girl's lens, nothing at all hangs before hair and forehead
  for(const seat in face)for(const [up,ahead] of face[seat])for(const x of [-1.2,-.4,.4,1.2]){
    const o=V(x,2.1,5.2),d=car.seats[seat].getWorldPosition(V()).add(V(0,up,ahead)).sub(o),far=d.length();d.normalize();
    const q=shoot(body,o,d,null,far);assert(q.hit<0,seat+': something hangs before the face, '+up+' above the cushion, seen from '+x+': bone '+body.l[q.hit*3]+' at '+[0,1,2].map(k=>body.p[q.hit*3+k]?.toFixed(2)))
  }
  console.log(season+': '+triangles+' triangles, '+seen+' looks at a closed skin, '+shared+' shared points at the seams; roof/door/wheel: '+Object.keys(room).map(k=>k+' '+room[k]).join(', ')+'; from the path one sees '+parts.map((p,i)=>p+' '+share[i]+' %').join(', '));
  car.dispose()
}

// ---- Its place: a solid box, free bays on both sides, the ways past it stay open.
{
  const m=front.megane,nav=yardNavigation(),b=blocks.find(b=>b.id==='car'&&abs((b.x0+b.x1)/2-m.x)<.01&&abs((b.z0+b.z1)/2-m.z)<.01);assert(b&&b.h===m.h&&abs(b.x1-b.x0-m.w)<1e-6,'no solid body');
  for(const c of front.cars.concat(front.kadjar))assert(abs(c.x-m.x)>3||abs(c.z-m.z)>5,'no free bay beside it');
  assert(!nav.valid(m.x,m.z,.1));for(const [x,z] of [[-29.5,23.6],[-28.4,27.4],[-26.6,25.4],[-26.5,30],[-29.5,28]])assert(nav.valid(x,z,.3),'no room at '+x+','+z);
  assert(nav.clear({x:-26.5,z:18},{x:-26.5,z:31}),'the walk of the Spitz is blocked');
  console.log('its place: free on both sides, the path stays free')
}
