// Grandma and grandpa: no wild number breaks them, their palms arrive where they are asked to,
// their feet stay on the ground and do not slide, they are light, and a frame leaves no garbage.
//   node tests/yard-grandfolk.mjs
import assert from 'node:assert/strict';
import v8 from 'node:v8';
import vm from 'node:vm';
import * as T from 'three';
// The paint is of no interest here: a canvas that swallows everything.
const ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:/^create/.test(String(k))?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>(o[k]=v,true)});
globalThis.document={createElement:()=>({getContext:()=>ctx,width:0,height:0})};
const {makeGrand,kinds}=await import('../src/yard/grandfolk.js'),{makeWalker}=await import('../src/yard/walker.js');
const V=(...a)=>new T.Vector3(...a),dt=1/30,seasons=['summer','winter'],{abs,max,min,hypot,PI}=Math;
const mesh=g=>g.root.children.find(o=>o.isSkinnedMesh);
const run=(g,t,pose)=>{for(let i=0;i<Math.round(t/dt);i++)g.update(dt,pose);g.root.updateMatrixWorld(true)};
const at=o=>V().setFromMatrixPosition(o.matrixWorld);
// The way a palm looks: out of its skin.
const looks=(g,side)=>V(side==='l'?1:-1,0,0).transformDirection(g.hand[side].matrixWorld);
// The vertices that belong to a bone, and where the skin really is.
const own=(g,names)=>{const m=mesh(g),b=m.skeleton.bones,list=[],{skinIndex:i,skinWeight:w}=m.geometry.attributes,used=new Set(),d=m.geometry.drawRange;for(let k=d.start;k<d.start+d.count;k++)used.add(m.geometry.index.array[k]);
  for(const v of used)if(names.includes(b[i.array[v*4]].name)&&w.array[v*4]>.6)list.push(v);return list};
const skin=(g,v)=>{const m=mesh(g),p=V().fromBufferAttribute(m.geometry.attributes.position,v);m.applyBoneTransform(v,p);return p.applyMatrix4(m.matrixWorld)};
// The glasses alone, a dozen of their points.
const drawnGlasses=g=>{const m=mesh(g),list=g.lensPoints||(g.lensPoints=own(g,['Glasses']).filter((v,i)=>i%5===0));return list.map(v=>skin(g,v))};
const lowest=(g,list)=>list.reduce((y,v)=>min(y,skin(g,v).y),9);
const sound=(g,what)=>{
  g.root.updateMatrixWorld(true);const m=mesh(g);
  for(const b of m.skeleton.bones)for(const x of b.matrixWorld.elements)assert(Number.isFinite(x),what+': '+b.name+' is not a number');
  for(const k of ['position','normal','uv'])for(const x of m.geometry.attributes[k].array)assert(Number.isFinite(x),what+': '+k+' is not a number')
};
const all=[];for(const kind of kinds)for(const season of seasons)all.push({kind,season,name:kind+' '+season,g:makeGrand(kind,season)});
const check=(name,fn)=>{fn();console.log('✓ '+name)};

check('one mesh, few triangles, the sizes of a family',()=>{
  const girl=makeWalker('summer');girl.update(dt);girl.root.updateMatrixWorld(true);const box=new T.Box3().setFromObject(girl.root);
  for(const {g,name,kind} of all){
    const list=[];g.root.traverse(o=>{if(o.isMesh)list.push(o)});assert.equal(list.length,1,name+' costs more than one draw call');
    const n=list[0].geometry.drawRange.count/3;console.log('   '+name+': '+n+' triangles, '+list[0].geometry.attributes.position.count+' vertices');assert(n<=7500,name+' has '+n+' triangles');
    assert(!list[0].castShadow,name+' would leave a shadow behind');
    assert(kind==='gran'?g.height>box.max.y*1.08&&g.height<box.max.y*1.22:g.height>box.max.y*1.28&&g.height<box.max.y*1.42,name+' does not suit the girl: '+g.height.toFixed(2)+' and '+box.max.y.toFixed(2))
  }
  assert.equal(makeGrand('nobody').root.name,'Grandma','an unknown name gives nobody')
});

check('wild numbers',()=>{
  const wild=[undefined,NaN,Infinity,-Infinity,-7,99,'oops',null,true,{},[NaN,1,2],[1e9,-1e9,1e9],[],0,1,.5],fields=['speed','look','nod','twist','sit','seat','lean','bend','crouch','wave','read','search','shh','slap','hug','laugh','nap','chew','talk','wonder','smile','wink','eyes','wind','glasses','swift','beside','hat','coat','shoes','child','point','grip','reach','palm'];
  let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;
  for(const {g,name} of all){
    g.update();g.update(NaN);g.update(-1,null);g.update(9,{});
    for(const f of fields)for(const w of wild)g.update(dt,{[f]:w});sound(g,name+' alone');
    for(const f of ['reach','palm','grip','point'])for(const w of wild)g.update(dt,{[f]:{l:w,r:wild[(wild.indexOf(w)+3)%wild.length]},reach:{l:[0,1,.4],r:w}});sound(g,name+' hands');
    for(let i=0;i<500;i++){const p={};for(const f of fields)if(rnd()<.5)p[f]=['reach','palm','grip','point'].includes(f)?{l:wild[rnd()*wild.length|0],r:wild[rnd()*wild.length|0]}:wild[rnd()*wild.length|0];g.update(rnd()*.12,p)}
    sound(g,name+' everything');g.settle();run(g,2)
  }
});

check('palms arrive within two centimetres, open and closed, standing, sitting and bent',()=>{
  let worst=0;
  for(const {g,name,kind} of all){
    const h=kind==='gran'?1:1.22,poses=[{},{sit:1},{sit:1,seat:.27},{bend:.6},{crouch:.6},{look:.8,twist:.4},{laugh:1},{lean:-.5}];
    for(const pose of poses)for(const grip of [0,.5,1])for(const [x,y,z] of [[.17,.98,.42],[.05,1.05,.36],[.32,.92,.30],[.12,.80,.44],[-.04,.95,.34]]){
      // On a chair the whole of them is further back and lower.
      const low=pose.sit?pose.seat?.38:.20:pose.crouch?.24:pose.bend?.16:0,back=pose.sit?g.gap-.03:0,l=[x,y*h-low,z-back],q=[-x-.02,y*h-low+.04,z-.02-back];
      run(g,1.6,{...pose,reach:{l,r:q},grip:{l:grip,r:1-grip}});
      for(const [side,to] of [['l',l],['r',q]]){const d=at(g.hand[side]).distanceTo(V(...to));worst=max(worst,d);assert(d<.02,`${name} ${JSON.stringify(pose)} grip ${grip} ${side}: ${(d*100).toFixed(1)} cm beside ${to.map(v=>v.toFixed(2))}`)}
    }
    // A target that moves is followed.
    for(let i=0;i<60;i++){const a=i*dt*2.4;g.update(dt,{reach:{l:[.18+.06*Math.sin(a),h+.05*Math.cos(a),.40]}});if(i>30){g.root.updateMatrixWorld(true);const d=at(g.hand.l).distanceTo(V(.18+.06*Math.sin(a),h+.05*Math.cos(a),.40));worst=max(worst,d);assert(d<.02,name+' runs after the target: '+d.toFixed(3))}}
    g.settle()
  }
  console.log('   worst: '+(worst*100).toFixed(2)+' cm')
});

check('a fist looks down, an open hand up, and a wish of its own is heard',()=>{
  for(const {g,name,kind} of all){
    const y=kind==='gran'?.98:1.15,reach={l:[.16,y,.40],r:[-.16,y,.40]};
    run(g,1.5,{reach,grip:{l:1,r:0}});assert(looks(g,'l').y<-.7,name+': the fist lies on its back');assert(looks(g,'r').y>.8,name+': what lies on the palm would fall: '+looks(g,'r').y.toFixed(2));
    run(g,1.5,{reach,palm:{l:[0,0,1],r:[0,0,1]}});assert(looks(g,'l').z>.75&&looks(g,'r').z>.75,name+': the palms do not look ahead');g.settle()
  }
});

check('the hug: both palms on the back of the girl, nobody inside anybody',()=>{
  for(const {g,name,season,kind} of all){
    const girl=makeWalker(season),z=kind==='gran'?.36:.40;girl.root.position.set(0,0,z);girl.root.rotation.y=PI;for(let i=0;i<30;i++)girl.update(dt);girl.root.updateMatrixWorld(true);
    run(g,2,{hug:1,bend:kind==='gran'?0:.75,child:{z}});
    const trunk=[],p=V();girl.root.getObjectByName('Trunk').traverse(o=>{if(o.isMesh&&o.name==='Trunk'){const q=o.geometry.attributes.position;for(let i=0;i<q.count;i++)trunk.push(p.fromBufferAttribute(q,i).applyMatrix4(o.matrixWorld).clone())}});
    for(const s of ['l','r']){const h=at(g.hand[s]),d=min(...trunk.map(v=>v.distanceTo(h)));assert(h.z>z+.05,name+': the hand is not behind her');assert(d<.045,name+': the palm is '+(d*100).toFixed(1)+' cm off her back');assert(looks(g,s).z<-.7,name+': the back of the hand lies on her')}
    const a=at(g.points.nose),b=girl.points.crown.getWorldPosition(V());assert(hypot(a.x-b.x,a.z-b.z)>.05||a.y>b.y,name+': the noses meet');g.settle()
  }
});

check('feet on the ground in every pose, and none slides in a walk',()=>{
  for(const {g,name} of all){
    const soles=own(g,['Shoe L','Shoe R']);
    for(const pose of [{},{bend:1},{crouch:1},{crouch:.5},{laugh:1},{laugh:1,slap:1},{search:1},{read:1},{sit:1},{sit:1,seat:.27},{sit:1,seat:.36},{hug:1},{lean:1},{lean:-1},{sit:1,nap:1,lean:-1,seat:.27},{wave:1},{twist:1,look:1}]){
      run(g,1.4,pose);
      for(let i=0;i<8;i++){run(g,.1,pose);for(const s of ['L','R']){const y=lowest(g,soles.filter(v=>mesh(g).skeleton.bones[mesh(g).geometry.attributes.skinIndex.array[v*4]].name==='Shoe '+s));assert(y>-.014&&y<.016,name+' '+JSON.stringify(pose)+' '+s+': the sole is at '+(y*100).toFixed(1)+' cm')}}
    }
    g.settle();
    for(const speed of [.5,1,1.5]){
      // The bone of a planted foot must not travel while the body does.
      g.root.position.set(0,0,0);const foot=['Foot L','Foot R'].map(n=>g.root.getObjectByName(n)),was=foot.map(()=>null);let slide=0,steps=0,planted=0;
      for(let i=0;i<150;i++){
        g.root.position.z+=speed*dt;if(g.update(dt,{speed})&&i>30)steps++;g.root.updateMatrixWorld(true);
        foot.forEach((f,k)=>{const p=at(f),low=p.y<.0745;if(low&&was[k]&&i>30){planted++;slide=max(slide,abs(p.z-was[k].z))}was[k]=low?p:null})
      }
      assert(steps>=5,name+' does not step at '+speed);assert(planted>40,name+' hovers at '+speed);assert(slide<.012,name+' slides '+(slide*100).toFixed(1)+' cm in a frame at '+speed);g.root.position.set(0,0,0);g.settle()
    }
  }
});

check('nothing jumps: poses melt into one another',()=>{
  for(const {g,name} of all){
    const poses=[{},{hug:1},{laugh:1,slap:1},{reach:{l:[.2,1,.4],r:[-.2,1,.4]},grip:{l:1,r:1}},{shh:1},{sit:1},{search:1},{wave:-1},{reach:{r:[-.5,1.2,.2]}},{crouch:1},{nap:1,sit:1,lean:-1},{speed:1.2},{read:1}];
    const h=[g.hand.l,g.hand.r,g.head],was=h.map(()=>null);let far=0,when='';
    for(let round=0;round<2;round++)poses.forEach((pose,k)=>{const next=poses[(k*5+round*3)%poses.length];for(let i=0;i<24;i++){g.update(dt,next);g.root.updateMatrixWorld(true);h.forEach((o,j)=>{const p=at(o),d=was[j]?p.distanceTo(was[j]):0;if(d>far){far=d;when=JSON.stringify(next)+' '+o.name}was[j]=p})}});
    assert(far<.16,name+' jumps '+(far*100).toFixed(0)+' cm in a frame: '+when);g.settle()
  }
});

check('faces: closed eyes when they sleep and laugh, the moustache flutters',()=>{
  for(const {g,name,kind} of all){
    const p=mesh(g).geometry.attributes.position,face=()=>p.array.slice(0,3*1220),diff=(a,b)=>a.reduce((s,x,i)=>max(s,abs(x-b[i])),0);
    run(g,1.2,{});const calm=face();run(g,1.5,{laugh:1});assert(diff(calm,face())>.008,name+' laughs with a face of stone');run(g,1.5,{wonder:1});assert(diff(calm,face())>.006,name+' does not wonder');
    run(g,3,{nap:1});let live=0;for(let i=0;i<150;i++){const a=face();run(g,dt,{nap:1});live=max(live,diff(a,face()))}
    if(kind==='gramps')assert(live>.0015,name+': the moustache does not flutter in his sleep: '+live);g.settle()
  }
});

check('the jacket, the shoes, the cap and the glasses come off',()=>{
  const {g}=all.find(q=>q.name==='gramps summer'),d=mesh(g).geometry.drawRange,b=n=>g.root.getObjectByName(n);
  run(g,.5,{});const whole=[d.start,d.count];run(g,1.4,{coat:0,shoes:0,glasses:0});assert(d.start===0&&d.count!==whole[1],'he keeps his jacket on');assert(b('Shoe L').scale.x<.05&&b('Glasses').scale.x<.05,'shoes or glasses stay');
  run(g,1.4,{});assert.deepEqual([d.start,d.count],whole);assert(b('Glasses').scale.x>.98);
  run(g,1.5,{glasses:4,reach:{r:[-.2,1.1,.35]},grip:{r:1}});assert(at(b('Glasses')).distanceTo(at(g.hand.r))<.3,'the glasses are not in his hand');
  run(g,1.5,{glasses:2});assert(at(b('Glasses')).y>at(g.points.nose).y+.09,'not on the forehead');
  const w=all.find(q=>q.name==='gramps winter').g;run(w,1.5,{hat:2});assert(at(w.root.getObjectByName('Hat')).distanceTo(at(w.hand.l))<.35,'the cap is not in his hand')
});

// Everything drawn of somebody, in the world: points, the bone that holds each, triangles.
const drawn=g=>{
  g.root.updateMatrixWorld(true);const m=mesh(g);m.skeleton.update();const b=m.skeleton.bones,A=m.geometry.attributes,I=m.geometry.index.array,d=m.geometry.drawRange,p=[],bone=[],tris=[];
  for(let i=d.start;i<d.start+d.count;i+=3){tris.push([I[i],I[i+1],I[i+2]]);for(const v of tris[tris.length-1])if(!p[v]){p[v]=m.applyBoneTransform(v,V().fromBufferAttribute(A.position,v)).applyMatrix4(m.matrixWorld);let k=0;for(let q=1;q<4;q++)if(A.skinWeight.array[v*4+q]>A.skinWeight.array[v*4+k])k=q;bone[v]=b[A.skinIndex.array[v*4+k]].name}}
  return {p,bone,tris,of:re=>tris.filter(t=>re.test(bone[t[0]])),points:re=>p.filter((v,i)=>re.test(bone[i]))}
};
// How far along the ray from o the last of these triangles is met, 0 if none.
const E1=V(),E2=V(),HH=V(),QQ=V(),SS=V(),beyond=(P,tris,o,d,least=0)=>{let far=0;for(const [a,b,c] of tris){E1.subVectors(P[b],P[a]);E2.subVectors(P[c],P[a]);HH.crossVectors(d,E2);const k=E1.dot(HH);if(abs(k)<1e-12)continue;SS.subVectors(o,P[a]);const u=SS.dot(HH)/k;if(u<0||u>1)continue;QQ.crossVectors(SS,E1);const v=d.dot(QQ)/k;if(v<0||u+v>1)continue;const l=E2.dot(QQ)/k;if(l>least&&l>far)far=l}return far};

check('glasses lie on the head: no piece of a rim under hair, kerchief, cap or skin',()=>{
  for(const {g,name} of all)for(const glasses of [1,2,3])for(const pose of [{},{laugh:1}]){
    g.settle({...pose,glasses});const S=drawn(g),head=S.of(/^(Head|Hat|Flap|Tuft)/),out=[V(0,0,1),V(0,.5,.87)].map(v=>v.transformDirection(g.head.matrixWorld));
    for(const [a,b] of mesh(g).geometry.userData.rims)for(let j=a;j<b;j++)if(S.p[j])for(const d of out){const l=beyond(S.p,head,S.p[j],d,.0004);assert(l===0,name+', glasses '+glasses+': a rim lies '+(l*100).toFixed(1)+' cm deep')}
    g.settle()
  }
});

check('glasses never fly: a hand goes along with them, the free one, or they wait for it',()=>{
  const lens=g=>g.root.getObjectByName('Glasses'),low={};
  for(const {g,name,season} of all)for(const [from,to,more,side] of [[1,2,{},'r'],[2,1,{},'r'],[1,0,{},'r'],[0,1,{},'r'],[1,4,{},'r'],[4,1,{},'r'],[4,3,{},'r'],[2,4,{},'r'],[1,2,{reach:{r:[-.25,1,.4]}},'l'],[2,1,{wave:-1},'l'],[1,2,{sit:1,seat:.27},'r']]){
    const was={...more,glasses:from},now={...more,glasses:to};g.settle(was);run(g,.4,was);let before=null,size=1,moved=0,t=0,done=0;
    for(let i=0;i<48;i++){
      g.update(dt,now);t+=dt;g.root.updateMatrixWorld(true);const o=lens(g),in_=g.head.worldToLocal(at(o)),near=min(...['l','r'].map(s=>{const h=at(g.hand[s]);return min(...drawnGlasses(g).map(v=>v.distanceTo(h)))})),l=before?in_.distanceTo(before):0;
      if(l>.004&&o.scale.x>.3&&size>.3){moved+=l;done=t;assert(near<.10,`${name} ${from}→${to} ${JSON.stringify(more)}: they fly ${(l*100).toFixed(1)} cm, the next hand is ${(near*100).toFixed(0)} cm away`)}
      if(size>.9&&o.scale.x<.9&&to===0)assert(near<.10,name+': they vanish on the nose');
      before=in_;size=o.scale.x
    }
    assert(moved>.04,name+' '+from+'→'+to+': nothing happens');if(from%4&&to%4){low[season]=max(low[season]||0,done);assert(done<.75,name+' '+from+'→'+to+' takes '+done.toFixed(2)+' s')}
    g.settle()
  }
  // With both hands busy they stay where they are for a while. A jolt needs no hand, a jump in space neither.
  const {g}=all[0],two={reach:{l:[.2,.9,.4],r:[-.2,.9,.4]}};g.settle({...two,glasses:1});run(g,1,{...two,glasses:1});const y0=g.head.worldToLocal(at(lens(g))).y;run(g,.5,{...two,glasses:2});assert(abs(g.head.worldToLocal(at(lens(g))).y-y0)<.004,'they move without a hand');
  run(g,1,{glasses:2});assert(g.head.worldToLocal(at(lens(g))).y>y0+.06,'they wait for ever');g.settle({glasses:1});g.root.updateMatrixWorld(true);assert(abs(g.head.worldToLocal(at(lens(g))).y-y0)<.006,'settle leaves them on the forehead');
  g.update(dt,{glasses:2,swift:1});run(g,.5,{glasses:2,swift:1});assert(g.head.worldToLocal(at(lens(g))).y>y0+.06,'swift does nothing');g.settle()
});

check('asleep his head lies on her shoulder, on narrow seats and on wide ones',()=>{
  const book={reach:{l:[.115,.71,-.02],r:[-.115,.71,-.02]},palm:{l:[-.35,.2,-.9],r:[.35,.2,-.9]}},hers=[{lean:.12,nod:.52,smile:.4,...book},{read:1,lean:.25},{look:.3,nod:.2}],up=V(0,1,0),side=V(1,0,0);let gap=0,deep=0,rough=0;
  for(const season of seasons){
    const her=all.find(q=>q.kind==='gran'&&q.season===season).g,his=all.find(q=>q.kind==='gramps'&&q.season===season).g,P=V();
    for(const d of [.50,.58,.66,.72])for(const [k,pose] of hers.entries())for(const given of d===.72||d===.58?[1,0]:[1]){
      her.settle();his.settle();her.root.position.set(0,.055,her.sitting.z);his.root.position.set(d,0,his.sitting.z);
      for(let i=0;i<75;i++){her.update(dt,{sit:1,seat:0,...pose});her.root.updateMatrixWorld(true);P.copy(at(her.points.shoulder[1]));his.root.updateMatrixWorld(true);his.root.worldToLocal(P);his.update(dt,{sit:1,seat:0,nap:1,lean:.83,nod:.33,look:-.32,beside:given?[P.x,P.y,P.z]:d})}
      const H=drawn(her),coat=H.of(/^(Chest|Spine|Pelvis|Arm)/).filter(t=>t.some(j=>H.p[j].x>.02)),hair=H.of(/^Head/),box=new T.Box3();hair.forEach(t=>t.forEach(j=>box.expandByPoint(H.p[j])));const mid=box.getCenter(V()),tri=new T.Triangle(),q=V(),dir=V();
      const pts=drawn(his).points(/^(Head|Hat|Flap R)/).filter(v=>v.x<his.root.position.x),what=season+', '+d+' m, '+k+(given?'':', only the distance known');
      let touch=9;for(const v of pts){
        const in_=min(beyond(H.p,coat,v,up),beyond(H.p,coat,v,side));if(given)deep=max(deep,in_);else rough=max(rough,in_);assert(in_<(given?.0101:.02),what+': his head is '+(in_*100).toFixed(1)+' cm in her shoulder');
        const l=v.distanceTo(mid),hit=l<.2?beyond(H.p,hair,v,dir.subVectors(v,mid).normalize()):0;if(hit){if(given)deep=max(deep,hit);else rough=max(rough,hit);assert(hit<(given?.01:.025),what+': his head is '+(hit*100).toFixed(1)+' cm in hers')}
        if(v.y<mid.y+.05)for(const [a,b,c] of coat){if(H.p[a].distanceToSquared(v)>.02)continue;tri.set(H.p[a],H.p[b],H.p[c]);const e=tri.closestPointToPoint(v,q).distanceTo(v);if(e<touch)touch=e}
      }
      gap=max(gap,touch);assert(touch<.02,what+': his head hangs '+(touch*100).toFixed(1)+' cm over her shoulder')
    }
    her.root.position.set(0,0,0);his.root.position.set(0,0,0);her.settle();his.settle()
  }
  console.log('   the widest gap '+(gap*100).toFixed(1)+' cm, the deepest place '+(deep*100).toFixed(1)+' cm; with nothing but the distance known '+(rough*100).toFixed(1)+' cm')
});

check('little is left behind by a frame, and it is quick',()=>{
  v8.setFlagsFromString('--expose-gc');const gc=vm.runInNewContext('gc');
  // The best one of six counts, each after some rounds more: the engine itself is ready only after a while. update() makes
  // no object, array or function, but V8 boxes numbers that travel between functions: 7-9.5 KB were
  // measured, the limit leaves room for the noise. The girl is only printed, her count jumps from run to run.
  const count=step=>{step(1500);let least=Infinity,ms=Infinity;for(let q=0;q<6;q++){step(700);gc();const a=process.memoryUsage().heapUsed,t=performance.now();step(300);ms=min(ms,(performance.now()-t)/300);least=min(least,(process.memoryUsage().heapUsed-a)/300)}return [least,ms]};
  const girl=makeWalker('summer'),[hers,slow]=count(n=>{for(let i=0;i<n;i++)girl.update(1/60,(i>>5)%2?{speed:.6,wave:1}:{cheer:1})});console.log('   for comparison the girl: '+hers.toFixed(0)+' bytes and '+slow.toFixed(3)+' ms a frame');
  const poses=[{},{speed:1.1},{nap:1,sit:1,lean:1},{laugh:1,slap:1},{hug:1,child:{x:0,z:.4,h:1.3}},{reach:{l:[.2,1,.4],r:[-.2,1,.4]},palm:{l:[0,0,1]},grip:{l:1,r:0}},{search:1},{read:1,chew:1}];
  for(const {g,name} of all){
    const [least,ms]=count(n=>{for(let i=0;i<n;i++)g.update(1/60,poses[(i>>5)%poses.length])});
    console.log('   '+name+': '+least.toFixed(0)+' bytes and '+ms.toFixed(3)+' ms a frame');assert(least<12000,name+' leaves '+(least|0)+' bytes a frame');assert(ms<max(2,slow*1.5),name+' takes '+ms.toFixed(2)+' ms')
  }
});
console.log('Grandma and grandpa are well');
