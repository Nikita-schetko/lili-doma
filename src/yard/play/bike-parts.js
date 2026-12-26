import * as T from 'three';
import {shadowMap} from '../../surfaces.js';
import {sculpt} from '../items.js';
import {floorY} from '../layout.js';
import {bikeIcons} from './bike-icons.js';
import {bikeGaps,bikeRecipes} from './bike-sounds.js';
import {makeBikeModel,frogShape} from './bike-model.js';
import * as P from './bike-places.js';
export {bikeIcons,bikeGaps,bikeRecipes};

// The bicycle of the summer: what one sees and hears of it, see bike.js beside it. At rest it costs one
// draw and its shade. Stars, bubbles, ducks, chalk, ramps and puddles come when somebody gets on and go when he is off.
const {PI,sin,cos,min,max,exp,hypot,abs,floor,random}=Math,tau=2*PI,clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
const spring=x=>x<=0?0:x>=1.2?1:1-exp(-6*x)*cos(13*x);
// ---- One picture for everything that turns to the eye: a bubble, two notes, a spark, a star, a paw.
const cell={ball:[0,0],note:[1,0],pair:[0,1],spark:[1,1],star:[2,0],paw:[3,0],halo:[2,1],arrow:[3,1]};
function cardMap(){
  const c=document.createElement('canvas'),S=128;c.width=S*4;c.height=S*2;const g=c.getContext('2d');
  const r=S*.42,m=S/2;let q=g.createRadialGradient(m,m,r*.5,m,m,r);q.addColorStop(0,'rgba(235,250,255,.10)');q.addColorStop(.72,'rgba(214,240,255,.26)');q.addColorStop(.93,'rgba(255,255,255,.62)');q.addColorStop(1,'rgba(190,226,255,.75)');
  g.fillStyle=q;g.beginPath();g.arc(m,m,r,0,tau);g.fill();g.lineCap='round';
  // The colours of soap swim round its rim.
  [['#ff8ec7',.2,1.5],['#ffd66b',1.6,2.5],['#7ff0c0',2.6,3.7],['#79c4ff',3.8,5],['#c79bff',5.1,6.2]].forEach(([k,a,b])=>{g.strokeStyle=k;g.globalAlpha=.8;g.lineWidth=S*.05;g.beginPath();g.arc(m,m,r*.90,a,b);g.stroke();g.globalAlpha=.34;g.lineWidth=S*.09;g.beginPath();g.arc(m,m,r*.74,a+.3,b+.2);g.stroke()});
  g.globalAlpha=.95;g.fillStyle='#fff';g.beginPath();g.ellipse(m-r*.38,m-r*.42,r*.22,r*.12,-.7,0,tau);g.fill();g.beginPath();g.arc(m+r*.42,m+r*.46,r*.07,0,tau);g.fill();g.globalAlpha=1;
  const one=(x,y)=>{g.beginPath();g.ellipse(x,y,17,13,-.35,0,tau);g.fill()};
  g.fillStyle=g.strokeStyle='#fff';g.lineWidth=9;
  one(S+50,92);g.beginPath();g.moveTo(S+63,90);g.lineTo(S+63,26);g.quadraticCurveTo(S+68,46,S+92,54);g.stroke();
  one(36,S+98);one(86,S+88);g.beginPath();g.moveTo(49,S+96);g.lineTo(49,S+34);g.lineTo(99,S+24);g.lineTo(99,S+86);g.stroke();g.lineWidth=15;g.beginPath();g.moveTo(49,S+38);g.lineTo(99,S+28);g.stroke();
  q=g.createRadialGradient(S+m,S+m,0,S+m,S+m,m*.9);q.addColorStop(0,'#fff');q.addColorStop(.3,'rgba(255,255,255,.85)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(S,S,S,S);
  // A plump star with a face.
  const arms=(k,c)=>{g.beginPath();for(let i=0;i<10;i++){const a=-PI/2+i*PI/5,l=(i%2?.27:.47)*S*k;g[i?'lineTo':'moveTo'](S*2+m+cos(a)*l,m+4+sin(a)*l)}g.closePath();g.lineJoin='round';g.fillStyle=g.strokeStyle=c;g.lineWidth=S*.09;g.fill();g.stroke()};
  arms(.92,'#d98a12');arms(.76,'#ffc62e');g.fillStyle='#ffe27a';g.beginPath();g.ellipse(S*2+m-9,m-15,11,7,-.6,0,tau);g.fill();
  g.fillStyle='#5f3a30';for(const k of [-1,1]){g.beginPath();g.ellipse(S*2+m+k*11,m+3,4,5.5,0,0,tau);g.fill()}g.strokeStyle='#5f3a30';g.lineWidth=4;g.beginPath();g.arc(S*2+m,m+9,8,.35,PI-.35);g.stroke();
  // A paw, white, its colour comes from outside.
  g.fillStyle='#fff';g.beginPath();g.ellipse(S*3+m,m+22,29,23,0,0,tau);g.fill();for(const [x,y,a] of [[-35,-6,-.45],[-13,-30,-.12],[13,-30,.12],[35,-6,.45]]){g.beginPath();g.ellipse(S*3+m+x,m+y,11,15,a,0,tau);g.fill()}
  // The light behind the star one goes for.
  q=g.createRadialGradient(S*2+m,S+m,S*.12,S*2+m,S+m,S*.48);q.addColorStop(0,'rgba(255,240,160,.95)');q.addColorStop(.6,'rgba(255,214,90,.40)');q.addColorStop(1,'rgba(255,200,60,0)');g.fillStyle=q;g.fillRect(S*2,S,S,S);
  // This way! A fat arrow head.
  g.lineCap=g.lineJoin='round';for(const [c,w] of [['#a4603d',38],['#ffd23f',24]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(S*3+44,S+26);g.lineTo(S*3+84,S+m);g.lineTo(S*3+44,S+102);g.stroke()}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.onUpdate=()=>{c.width=c.height=1};return t
}
// What lies on the ground: a puddle with a piece of sky in it, flowers of chalk below the ducks.
function floorMap(){
  const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');
  const blob=(k,a)=>{g.fillStyle=a;g.beginPath();for(let i=0;i<=40;i++){const t=i/40*tau,r=112*k*(1+.07*sin(t*3+1)+.05*sin(t*5+2)),x=128+cos(t)*r,y=128+sin(t)*r;i?g.lineTo(x,y):g.moveTo(x,y)}g.fill()};
  blob(1,'rgba(74,92,104,.42)');let q=g.createLinearGradient(0,20,0,236);q.addColorStop(0,'#cfeaf8');q.addColorStop(.55,'#8fc6e6');q.addColorStop(1,'#6fadd6');blob(.92,q);
  g.save();blob(.92,'rgba(0,0,0,0)');g.clip();g.fillStyle='rgba(255,255,255,.75)';for(const [x,y,r] of [[92,84,17],[114,76,23],[138,86,17],[156,150,12],[172,146,16]]){g.beginPath();g.ellipse(x,y,r*1.3,r*.62,0,0,tau);g.fill()}g.restore();
  g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=4;g.lineCap='round';g.beginPath();g.arc(128,128,92,2.5,3.5);g.stroke();
  // A flower drawn by hand, twice over.
  g.translate(384,128);g.lineWidth=7;for(let k=0;k<2;k++){g.strokeStyle=k?'rgba(255,255,255,.75)':'rgba(255,140,190,.9)';g.beginPath();for(let i=0;i<=72;i++){const t=i/72*tau,r=(k?92:97)*(.80+.20*abs(sin(t*3)))+2*sin(t*17+k);i?g.lineTo(cos(t)*r,sin(t)*r):g.moveTo(cos(t)*r,sin(t)*r)}g.stroke()}
  g.strokeStyle='rgba(255,222,90,.9)';g.beginPath();g.arc(0,0,40,0,tau);g.stroke();
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.onUpdate=()=>{c.width=c.height=1};return t
}
function flat(list,y){
  const pos=[],uv=[],idx=[];for(const {x,z,r,u,k=1,a=0} of list){const n=pos.length/3;for(const [sx,sz] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const X=sx*r,Z=sz*r*k;pos.push(x+X*cos(a)+Z*sin(a),y,z-X*sin(a)+Z*cos(a));uv.push(u+(sx+1)*.25,.5-sz*.5)}idx.push(n,n+2,n+1,n,n+3,n+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);return g
}
// Leaves in her hair, with a ladybird; or straw and a daisy. The middle of it lies on top of her head.
function crownShape(hay){
  const m=sculpt();
  const leaf=(a,b,l,c)=>{const g=new T.SphereGeometry(1,7,5).scale(l*.52,.0075,l).translate(0,0,l*.9);g.rotateX(-b).rotateY(a).translate(sin(a)*.030,.004,cos(a)*.030);m.add(g,c)};
  if(hay){
    for(let i=0;i<17;i++){const a=i*2.4,g=new T.CylinderGeometry(.0042,.0042,.15+.05*sin(i*5),4).rotateX(PI/2-.42+.36*sin(i*3)).rotateY(a).translate(sin(a)*.055,.018+.012*(i%3),cos(a)*.055);m.add(g,[0xf4dc92,0xe3bf62,0xcf9f43][i%3])}
    for(let i=0;i<8;i++){const a=i/8*tau;m.oval(0xffffff,.055+cos(a)*.024,.072,.05+sin(a)*.024,.013,.005,.013,6,4)}m.oval(0xffc21a,.055,.076,.05,.013,.008,.013,7,5)
  }else{
    [[.2,-.34,.066,0x6fae45],[1.5,-.42,.070,0x8cc152],[2.7,-.30,.064,0x5f9a3c],[3.9,-.44,.068,0x9ccc5a],[5.1,-.32,.064,0x78b548],[.9,.35,.052,0xa9d66a],[4.4,.55,.048,0x6fae45]].forEach(q=>leaf(...q));
    m.add(new T.CylinderGeometry(.005,.007,.12,5).rotateX(.5).translate(-.03,.050,-.02),0x8a6238);
    m.oval(0xe8443a,.052,.022,.070,.019,.014,.023,9,6);m.oval(0x33262a,.052,.020,.092,.011,.009,.009,7,5);for(const s of [-1,1])m.oval(0x33262a,.052+s*.010,.034,.068,.005,.003,.005,5,3)
  }
  return m.merge()
}
export function bikeParts({season,lightDevice=false,reduced=false,models}){
  if(season==='winter')return {};
  const root=new T.Group(),model=makeBikeModel(),made=[];root.name='Bike';root.add(model.root);
  const own=o=>{made.push(o);return o};
  const shade=new T.Mesh(own(new T.PlaneGeometry(1,1).rotateX(-PI/2)),own(new T.MeshBasicMaterial({map:shadowMap(),transparent:true,depthWrite:false,opacity:.5,color:0x33402c})));shade.renderOrder=1;root.add(shade);
  // ---- What is only there during a ride
  const fun=new T.Group();fun.visible=false;root.add(fun);
  const ground=new T.Mesh(own(flat(P.puddles.map((q,i)=>({x:q.x,z:q.z,r:q.r*1.12,u:0,k:.86,a:i*1.7})).concat(P.ducks.map((q,i)=>({x:q.x,z:q.z,r:.40,u:.5,a:i})),P.ramps.map(q=>({x:q.x,z:q.z,r:0,u:0}))),floorY+.012)),own(new T.MeshBasicMaterial({map:own(floorMap()),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})));ground.renderOrder=1;fun.add(ground);
  const ramps=model.ramps();made.push(ramps.geometry);fun.add(ramps);ramps.position.y=floorY;
  const many=P.ducks.length+P.duck.most,ducks=new T.InstancedMesh(own(model.duck()),own(model.matte.clone()),many);ducks.frustumCulled=false;fun.add(ducks);ducks.instanceMatrix.setUsage(T.DynamicDrawUsage);
  // Bubbles and notes: quads that look at the eye, all of them in one draw.
  const N=lightDevice?96:120,pos=new Float32Array(N*12),uvs=new Float32Array(N*8),cols=new Float32Array(N*16),idx=[];for(let i=0;i<N;i++){const n=i*4;idx.push(n,n+1,n+2,n,n+2,n+3)}
  const cg=own(new T.BufferGeometry()),ap=new T.BufferAttribute(pos,3),au=new T.BufferAttribute(uvs,2),ac=new T.BufferAttribute(cols,4);for(const a of [ap,au,ac])a.setUsage(T.DynamicDrawUsage);cg.setAttribute('position',ap);cg.setAttribute('uv',au);cg.setAttribute('color',ac);cg.setIndex(idx);
  const cards=new T.Mesh(cg,own(new T.MeshBasicMaterial({map:own(cardMap()),vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})));cards.frustumCulled=false;cards.renderOrder=6;cards.visible=false;root.add(cards);
  const right=new T.Vector3(),up=new T.Vector3(),M=new T.Matrix4(),Q=new T.Matrix4(),E=new T.Euler(0,0,0,'YXZ'),q0=new T.Quaternion(),v0=new T.Vector3(),v1=new T.Vector3();
  let used=0;
  function card(kind,x,y,z,size,turn,r,g,b,a,wide=1){
    if(used>=N)return;const n=used++,c=cos(turn)*size,s=sin(turn)*size,[u,v]=cell[kind];
    [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j],k)=>{
      const X=(i*c-j*s)*wide,Y=i*s+j*c,o=(n*4+k);pos[o*3]=x+right.x*X+up.x*Y;pos[o*3+1]=y+right.y*X+up.y*Y;pos[o*3+2]=z+right.z*X+up.z*Y;uvs[o*2]=(u+(i+1)/2)/4;uvs[o*2+1]=1-(v+(1-j)/2)/2;cols[o*4]=r;cols[o*4+1]=g;cols[o*4+2]=b;cols[o*4+3]=a
    })
  }
  // Four sticks of chalk, each in its own colour.
  const chalks=new T.InstancedMesh(own(model.chalk()),own(model.matte.clone()),P.chalks.length),tint=new T.Color();chalks.frustumCulled=false;fun.add(chalks);chalks.instanceMatrix.setUsage(T.DynamicDrawUsage);[0xff8fb0,0xffd24a,0x6fd08c,0x6ab8f2].forEach((c,i)=>chalks.setColorAt(i,tint.set(c)));
  // Notes that fly up from a bubble, sparks from the same place.
  const loose=[],hues=[[1,.36,.55],[1,.72,.16],[.18,.72,.62],[.42,.52,1],[.75,.42,.95]];
  function rise(x,y,z,n,big=1){loose.push({kind:n%2?'pair':'note',x,y,z,vx:(random()-.5)*.35,vy:.95,vz:(random()-.5)*.35,age:0,life:1.35,size:.105*big,hue:hues[n%5],turn:(random()-.5)*.5});if(loose.length>34)loose.shift()}
  function spark(x,y,z,n,power=1,hue=[.86,.96,1]){for(let i=0;i<n;i++){const a=i/n*tau+random();loose.push({kind:'spark',x,y,z,vx:cos(a)*1.3*power,vy:.7+random()*.8,vz:sin(a)*1.3*power,age:0,life:.42,size:.040,hue,turn:0,g:3.4});if(loose.length>34)loose.shift()}}
  // ---- Leaves on her head
  const crowns=[0,1,2].map(k=>{const o=new T.Mesh(own(k===2?frogShape():crownShape(k)),model.matte);o.visible=false;o.name='Leaves';return o});let wearing=0,worn=0;
  const head=models&&models.girl&&models.girl.points&&models.girl.points.crown;if(head)for(const o of crowns)head.add(o);
  let trail=0,tick=0,drip=0,told={go:0,jump:0,fast:0,tip:0,wet:0},croak=0,gust=0,puffAt=0,play=()=>{},burst=()=>{};
  const at={x:0,z:0};
  function update(dt,t,game,walk,camera){
    if(!game||!game.b)return;const b=game.b,now=game.now,r=game.run.ride,on=!!r&&r.stage!=='come'||!!game.run.call;
    now.aspect=camera.aspect;now.calm=reduced;
    const far=hypot(camera.position.x-b.x,camera.position.z-b.z);model.root.visible=far<70;
    model.pose(b,on);
    const high=(b.y||0)+max(0,b.rise||0);shade.visible=far<45;shade.position.set(b.x+sin(b.h)*.1,floorY+.010,b.z+cos(b.h)*.1);shade.rotation.y=b.h;const k=1+high*.35;shade.scale.set(.62*k,1,1.45*k);shade.material.opacity=.5/(1+high*1.5);
    // On her head as long as the leaves stay.
    const leaves=r&&r.leaves>0?r.leaves:0;if(leaves)worn=leaves;else worn=max(0,worn-dt);
    const film=r&&r.stage==='crash'&&r.t>1.2;if(film)worn=9;
    if(r&&(r.frog>0||r.stage==='slide'&&r.wet&&r.t>1.02)){wearing=2;worn=r.stage==='slide'?min(8,(r.t-1.02)*4+.05):r.frog;if(r.frog>0&&r.frog<4.4&&!croak){croak=1;play('bike-frog',b,.9)}}else croak=0;
    crowns.forEach((o,i)=>{const v=worn>0&&i===wearing;if(o.visible!==v)o.visible=v;if(v){const k=i===2?1.25:1,h=i===2?1+.10*max(0,sin(t*2.6))*max(0,sin(t*2.6)):1;o.scale.set(k*min(1,worn*2.2)/h,k*min(1,worn*2.2)*h,k*min(1,worn*2.2)/h)}});
    const g=now.grow,show=g>.01;if(fun.visible!==show)fun.visible=show;
    if(show){
      ground.material.opacity=clamp(g*1.2);ramps.visible=true;ramps.scale.y=max(.02,spring(g*1.15));
      drawDucks(t,b,now,game,on);drawChalks(t,g,game);
    }
    // ---- Everything that turns to the eye
    used=0;right.setFromMatrixColumn(camera.matrixWorld,0);up.setFromMatrixColumn(camera.matrixWorld,1);
    if(show)for(let k=0;k<game.bubbles.length;k++)for(const p of game.bubbles[k].at){
      if(p.back>0&&p.pop<0){const u=1-clamp(p.back/.5);if(u<=0)continue;ball(p,t,g*spring(u),1);continue}
      if(p.pop>=0){if(p.pop<.10)ball(p,t,g*(1+p.pop*4),1-p.pop*8);continue}
      ball(p,t,spring(clamp(g*1.7-p.i*.09,0,1.2)),1)
    }
    if(show)drawStars(t,g,game,b,r,camera,dt);
    // It pulls to one side: two arrows beside her show the other one.
    if(r&&r.stage==='go'&&game.my.on==='ride'&&r.sp>.12&&abs(r.sway)>.30){const s=r.sway>0?1:-1;for(let i=0;i<2;i++){const u=(t*2.1+i*.5)%1,d=(.50+.45*u)*s;card('arrow',b.x+right.x*d,.86+(b.y||0),b.z+right.z*d,.20,s>0?0:PI,1,1,1,1-u*u)}}
    for(let i=loose.length-1;i>=0;i--){const p=loose[i];p.age+=dt;if(p.age>=p.life){loose.splice(i,1);continue}const u=p.age/p.life;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;if(p.g)p.vy-=p.g*dt;else p.vy*=exp(-dt*.9);card(p.kind,p.x+(p.g?0:.05*sin(p.age*6)*right.x),p.y,p.z,p.size*spring(u*3+.12),p.turn+(p.g?0:.22*sin(p.age*5)),p.hue[0],p.hue[1],p.hue[2],u>.65?(1-u)/.35:1)}
    if(cards.visible!==used>0)cards.visible=used>0;if(used){cg.setDrawRange(0,used*6);ap.needsUpdate=au.needsUpdate=ac.needsUpdate=true}
    // ---- What rolls is heard. The dust of a skid, drops from a wet wheel.
    if(on&&dt>0){
      const v=r?r.v:game.run.call.v;at.x=b.x;at.z=b.z;trail+=dt;puffAt+=dt;
      if(!(r&&r.air)&&v>.5&&trail>.34){trail=0;play('bike-roll',at,.8,{n:min(9,floor(v*1.8)),voice:r&&r.soft?1:0})}
      if(r&&r.stage==='go'&&!r.push&&v>.45&&!r.air){tick+=dt;if(tick>.17){tick=0;play('bike-tick',at,.55,{n:min(9,floor(v*1.8))})}}
      if(r&&r.skid>0&&puffAt>.07){puffAt=0;burst('puffs',b.x-sin(b.h)*.3,.06,b.z-cos(b.h)*.3,.9)}
      // The wind of a sprint, and the water that runs out of her clothes.
      if(r&&r.sp>.45&&(gust+=dt)>.05){gust=0;const k=random()<.5?-1:1,o=.45+.5*random();loose.push({kind:'spark',x:b.x+cos(b.h)*k*o+sin(b.h)*.9,y:.35+random()*.9,z:b.z-sin(b.h)*k*o+cos(b.h)*.9,vx:-sin(b.h)*3,vy:0,vz:-cos(b.h)*3,age:0,life:.26,size:.030,hue:[1,1,1],turn:0,g:.01});if(loose.length>34)loose.shift()}
      if(now.soaked>0&&(drip+=dt)>.22){drip=0;burst('drops',b.x,.75+(b.y||0),b.z,.13)}
      if(now.wet>1.6&&v>1.5&&puffAt>.12){puffAt=0;burst('drops',b.x-sin(b.h)*.42,.16,b.z-cos(b.h)*.42,.30)}
    }
  }
  function ball(p,t,s,a){if(!(s>0))return;const y=floorY+p.y+.05*sin(t*1.7+p.i*1.1);card('ball',p.x+.03*sin(t*1.1+p.i*2),y,p.z,P.bubble.r*1.18*s*(1+.03*sin(t*4+p.i*1.7)),.15*sin(t*.9+p.i),1,1,1,a)}
  function drawChalks(t,g,game){
    const k=spring(g*1.1);game.chalks.forEach((q,i)=>{
      // Knocked, it goes over and swings back and forth like a toy with lead in its foot.
      const u=q.hit,a=u<2.4?1.25*exp(-u*1.7)*sin(u*7.4):.03*sin(t*1.6+i*2);
      E.set(a,q.h,0);q0.setFromEuler(E);v0.set(q.x,floorY,q.z);v1.set(k,k,k);chalks.setMatrixAt(i,M.compose(v0,q0,v1))});chalks.instanceMatrix.needsUpdate=true
  }
  // The stars of the lap. In «Профи» only the next one is big, the one after it can be seen, and three paws
  // over her head say how much time there is: they go out one after the other.
  const lit=[1,.38,.05],dark=[.62,.60,.66];
  // Right before the glass a star would hide everything, and in a fall whatever stands between the lens and her.
  let hush=0;const e0=new T.Vector3();
  function glass(q,b,fell){const d=hypot(q.x-e0.x,q.z-e0.z),n=hypot(b.x-e0.x,b.z-e0.z);return clamp((d-1.15)/.9)*(fell&&d<n+.7?1-hush:1)}
  function drawStars(t,g,game,b,r,camera,dt){
    const fell=!!r&&(r.stage==='crash'||r.stage==='topple'||r.stage==='slide');hush=clamp(hush+(fell?dt*7:-dt*3));e0.setFromMatrixPosition(camera.matrixWorld);
    const l=game.ring,aim=game.next(),here=!!r&&(r.stage==='go'||r.stage==='mount'),size=.20;
    if(!l.goal)P.stars.forEach((q,i)=>{
      if(l.got[i])return;const o=glass(q,b,hush>0);if(!(o>.02))return;const y=floorY+(q.up?P.star.above:P.star.y)+.06*sin(t*2.2+i),turn=.14*sin(t*1.9+i*1.3);
      if(l.pro){
        const n=(i-l.i+P.stars.length)%P.stars.length;if(n>4)return;const k=n?.62-.10*n:1.45+.10*sin(t*7);if(!n)card('halo',q.x,y,q.z,size*2.7*g,0,1,1,1,.85*o);card('star',q.x,y,q.z,size*k*g,turn,1,1,1,(n?.8-.14*n:1)*o);return
      }
      const k=spring(clamp(g*1.8-(i%9)*.07,0,1.2));if(i===aim&&l.n>0)card('halo',q.x,y,q.z,size*2.1*k,0,1,1,1,.6*o);card('star',q.x,y,q.z,size*k,turn,1,1,1,o)
    });
    // Crumbs of light that lead to the next one: always in «Профи», else when she has not found any for a while.
    if(here&&aim>=0&&!l.goal&&(l.pro||l.n>0&&(l.quiet>5||P.stars.length-l.n<6))){
      const q=P.stars[aim],x=q.x-b.x,z=q.z-b.z,d=hypot(x,z)||1;if(d>2.2)for(let i=0;i<4;i++){const f=.9+((t*1.6+i*.55)%2.2);if(f<d-.6)card('spark',b.x+x/d*f,floorY+.16+.05*sin(f*5),b.z+z/d*f,.075,0,1,.82,.25,.95*sin(PI*clamp((f-.9)/2.2)))}
    }
    if(!r)return;const up=1.62+(b.y||0);
    if(l.count>0){const n=3-Math.ceil(l.count/.75)+1;for(let i=0;i<3;i++)card('paw',b.x+right.x*(i-1)*.34,floorY+up+.12,b.z+right.z*(i-1)*.34,.15*(i===n-1?1.35:1),0,...(i<n?lit:dark),i<n?1:.45)}
    else if(l.goal>0&&l.paws){const u=6-l.goal;for(let i=0;i<3;i++){
      // Two beside her shoulders, the third one above her: the medal at the top hides none of the first.
      const on=i<l.paws,o=[-.70,.70,0][i],k=spring(clamp((u-.25-.28*i)*2.2,0,1.2));card('paw',b.x+right.x*o,floorY+up+(i<2?-.50:.16)+(on?.05*abs(sin(t*4+i)):0),b.z+right.z*o,(on?.22:.14)*k,.12*sin(t*3+i),...(on?lit:dark),on?1:.4)}}
    else if(l.pro&&r.stage!=='slide'&&r.stage!=='crash'&&r.stage!=='topple'){const n=l.t<=P.paws[0]&&!l.falls?3:l.t<=P.paws[1]?2:1,warn=n>1&&(P.paws[n===3?0:1]-l.t)<5;for(let i=0;i<3;i++){const on=i<n;card('paw',b.x+right.x*(i-1)*.20,floorY+up,b.z+right.z*(i-1)*.20,.085*(on&&warn&&i===n-1?1+.25*sin(t*12):1),0,...(on?lit:dark),on?1:.4)}}
  }
  function drawDucks(t,b,now,game,on){
    const g=spring(now.grow*1.1);let n=0;
    game.flock.forEach((q,i)=>{
      const u=q.hit,away=u<1.7;let x=q.x,z=q.z,y=floorY,rx=0,ry=q.look||.4*sin(t*.5+i),rz=0,s=g,h=1;
      if(away){
        // It flies off, turns over, sits up and waddles home.
        const f=clamp(u/.62),back=clamp((u-.95)/.7),d=f*(1-back)*.42;x+=q.vx*d;z+=q.vz*d;y+=1.5*f*(1-f)*(u<.62?1:0);rx=u<.62?-f*tau:0;if(u>=.62&&u<.95)h=1-.4*exp(-(u-.62)*9)*cos((u-.62)*24);if(back>0&&back<1){rz=.22*sin(u*22);y+=.02*abs(sin(u*22))}
      }else if(q.quack<.7){const e=q.quack;h=1+.25*sin(e*18)*exp(-e*4);y+=.16*max(0,sin(min(1,e/.3)*PI))}
      else rz=.05*sin(t*2+i);
      E.set(rx,ry,rz);q0.setFromEuler(E);v0.set(x,y,z);v1.set(s,s*h,s);ducks.setMatrixAt(n++,M.compose(v0,q0,v1))
    });
    model.root.updateMatrixWorld();
    for(let i=0;i<P.duck.most;i++){
      const has=i<now.ducks,fresh=i===now.ducks-1?spring(now.parade*1.6):1,s=has?.74*fresh:0;
      // They sit one behind the other on the mudguard, look out to both sides and duck their heads in a bend.
      const a=1.42+.50*i;E.set(.05*sin(t*9+i)-(a-PI/2)*.7,(i%2?-1:1)*.35+.2*sin(t*1.3+i*2),.10*sin(t*7+i));q0.setFromEuler(E);v0.set(0,P.bike.wheel+sin(a)*P.bike.guard+(on?.008*abs(sin(t*11+i)):0),P.bike.rear+cos(a)*P.bike.guard);v1.set(s,s,s);M.compose(v0,q0,v1);Q.multiplyMatrices(model.root.matrixWorld,M);ducks.setMatrixAt(n++,Q)
    }
    ducks.instanceMatrix.needsUpdate=true
  }
  function event(what,d,tools){
    play=tools.play;burst=tools.burst;const p=d,mine=()=>{const o=tools.own();return o==='girl'};
    switch(what){
      case 'mount':play('bike-mount',p,.9);break;
      case 'sit':if(!told.go&&mine()){told.go=1;tools.say('Поехали! Собирай звёзды!',2.4)}break;
      case 'off':play('bike-off',p,.8);break;
      case 'bell':play('bike-bell',p,1);tools.shout(p,false,true);burst('stars',p.x,.95,p.z,.35);break;
      case 'come':play('bike-come',p.to||p,1);break;
      case 'here':play('bike-mount',p,.6);burst('stars',p.x,.8,p.z,.7);break;
      case 'skid':play('bike-skid',p,.5+.5*(d.k||.6));burst('puffs',p.x,.08,p.z,1.3);break;
      case 'bump':play('bike-bump',p,.5+.5*(d.k||.5));play('oof',p,.35);burst('stars',p.x,.6,p.z,.6+.6*(d.k||0));tools.flash&&mine()&&d.k>.75&&tools.flash();break;
      case 'edge':if(mine())tools.say('Велосипед катается во дворе!',2.4);break;
      case 'hop':play('bike-hop',p,.8);break;
      case 'jump':play('bike-fly',p,1);play('sled-whee',p,.7,{voice:0,n:1});burst('puffs',p.x,.12+(p.y||0),p.z,.8);break;
      case 'trick':if(d.asked)play('bike-trick',p,1);break;
      case 'land':play('bike-land',p,1,{n:d.big?1:0});if(d.big){burst('puffs',p.x,.06,p.z,1.1);play('giggle',p,.8,{voice:0});if(!d.tricked&&told.jump<3&&mine()){told.jump++;tools.say('В воздухе жми стрелку: будет трюк!',2.8)}}break;
      case 'pop':play('bike-pop',p,1,{note:d.note});rise(p.x,p.y+.12,p.z,d.n);spark(p.x,p.y+floorY,p.z,5);break;
      case 'tune':play('bike-tune',p,1);for(let i=0;i<5;i++)rise(p.x+cos(i*1.26)*.55,1.3+.1*(i%2),p.z+sin(i*1.26)*.55,i,1.25);burst('stars',p.x,1.3,p.z,1.2);burst('hearts',p.x,1.5,p.z,.7);if(models.dog&&d.row!==undefined&&dogNear(p))tools.woof();break;
      case 'splash':{play('bike-splash',p,.6+.4*d.k,{n:d.k>.8?1:0});for(const s of [-1,1])burst('drops',p.x+cos(p.h)*s*.28,.10,p.z-sin(p.h)*s*.28,1.1*d.k);burst('drops',p.x+sin(p.h)*.4,.12,p.z+cos(p.h)*.4,d.k);play('giggle',p,.55,{voice:0});break}
      case 'squeak':play('bike-squeak',p,1);burst('stars',p.x,.3,p.z,.5);break;
      case 'quack':play('bike-quack',p,.9,{n:d.n});rise(p.x,.45,p.z,d.n,.8);break;
      case 'parade':play('bike-parade',p,1);burst('stars',p.x,.8,p.z,1.1);burst('hearts',p.x,1.1,p.z,.6);if(mine())tools.say(d.n>1?'И этот утёнок едет с нами!':'Утёнок едет с тобой!',2.4);break;
      case 'star':{const c=[1,.80,.22];play('bike-star',p,1,{n:d.n});spark(p.x,p.y+floorY,p.z,7,1.15,c);if(d.left===5&&mine())tools.say('Ещё пять!',1.6);break}
      case 'fast':play('bike-fast',p,.8);burst('puffs',p.x,.08,p.z,.8);if(told.fast<2&&mine()){told.fast++;tools.say('Держи равновесие!',2)}break;
      case 'veer':play('bike-veer',p,1);play('gasp',p,.6);burst('puffs',p.x,.08,p.z,.9);if(told.tip<3&&mine()){told.tip++;tools.say('Рули в другую сторону!',1.8)}break;
      case 'jolt':play('bike-drop',p,.9);burst('puffs',p.x+sin(p.h)*.4,.05,p.z+cos(p.h)*.4,.6);break;
      case 'gale':play('bike-stunt',p,.9);burst('stars',p.x,1.4,p.z,1.2);break;
      case 'chalk':play('bike-chalk',p,d.soft?.5:1);if(!d.soft)burst('stars',p.x,.7,p.z,.5);break;
      case 'ready':if(mine())tools.say(d.first?'Звезда за звездой, как можно быстрее!':'На старт!',2.2);break;
      case 'count':play('bike-beat',p,1,{n:d.n});break;
      case 'go':play('bike-go',p,1);if(mine())tools.say('Марш!',1.2);burst('stars',p.x,1.2,p.z,.8);break;
      case 'lap':play('bike-lap',p,1);party(p);if(d.mine)tools.say(d.clean?'Круг без падений! Ура!':d.open?'Все звёзды!':'Все звёзды! А без падений сможешь?',3);break;
      case 'goal':play('bike-lap',p,1);party(p);if(mine())tools.say(d.best?'Быстрее, чем раньше!':['Есть круг! Давай ещё разок!','Две лапки! А три сможешь?','Три лапки! Вот это скорость!'][d.paws-1],3);if(d.paws===3&&dogNear(p))tools.woof();break;
      case 'late':if(mine())tools.say('Покатаемся просто так!',2.2);break;
      case 'pull':play('bike-pull',p,.9);break;
      case 'drop':play('bike-drop',p,.7);break;
      case 'stunt':play('bike-stunt',p,1);burst('stars',p.x,1.4,p.z,1.3);break;
      case 'aside':play('gasp',p,.4);break;
      case 'tour':play('friend',p,.8);break;
      case 'ask':if(d.who==='dog')tools.woof();else tools.meow(d.who,1);break;
      case 'busy':tools.say('Девочка сейчас занята. Попробуй ещё раз!',2.2);break;
      case 'film':filmed(d,tools)
    }
  }
  function party(p){for(let i=0;i<5;i++)rise(p.x+cos(i*1.26)*.55,1.3+.1*(i%2),p.z+sin(i*1.26)*.55,i,1.25);burst('stars',p.x,1.4,p.z,1.4);burst('hearts',p.x,1.5,p.z,.9);spark(p.x,1.3,p.z,9,1.5,[1,.8,.2])}
  const dogNear=p=>{const r=models.dog.root;return !!r&&hypot(r.position.x-p.x,r.position.z-p.z)<7};
  function filmed(d,tools){
    const p=d,wet=d.kind==='wet';
    if(wet||d.kind==='dry'){
      switch(d.cue){
        case 'skid':play('bike-skid',p,1);play('gasp',p,.7);burst(wet?'drops':'puffs',d.bx,.1,d.bz,1.4);break;
        case 'bottom':play(wet?'bike-splash':'bike-bottom',p,1,{n:1});play('bike-bump',{x:d.bx,z:d.bz},.5);
          if(wet)for(let i=0;i<5;i++)burst('drops',p.x+cos(i*1.26)*.4,.15,p.z+sin(i*1.26)*.4,1.5);else{burst('puffs',p.x,.1,p.z,1.4);burst('stars',p.x,.9,p.z,.8)}break;
        case 'frog':if(wet){play('bike-frog',p,1);burst('drops',p.x,1,p.z,1.2)}break;
        case 'laugh':play('giggle',p,1,{voice:0});if(wet){burst('drops',p.x,.3,p.z,.8);if(told.wet<2&&tools.own()==='girl'){told.wet++;tools.say('Плюх! По луже — только прямо!',2.6)}}break;
        case 'ring':play('bike-bell',{x:d.bx,z:d.bz},.6);break;
        case 'back':play('bike-mount',p,.7);if(wet)burst('drops',p.x,.6,p.z,.6)
      }
      return
    }
    switch(d.cue){
      case 'hit':play('bike-bump',p,.8);play('oof',p,.6);break;
      case 'plunge':wearing=d.kind==='hay'?1:0;play('bike-plunge',p,1);if(d.kind==='bush')burst('leaves',p.x,.85,p.z,1.7);else{burst('puffs',p.x,.5,p.z,1.5);straw(p,9)}break;
      case 'rummage':play('bike-rummage',p,1);if(d.kind==='bush')burst('leaves',p.x,.8,p.z,.7);else straw(p,5);break;
      case 'peek':play('bike-peek',p,1);if(d.kind==='bush')burst('leaves',p.x,1.0,p.z,1.2);else straw(p,8);play('giggle',p,1,{voice:0});break;
      case 'slip':play('bike-slip',p,1);break;
      case 'bottom':play('bike-bottom',p,1);burst('puffs',p.x,.1,p.z,1.2);burst('stars',p.x,.9,p.z,.8);break;
      case 'drop':play('bike-land',{x:d.bx,z:d.bz},.9,{n:1});burst('puffs',d.bx+sin(d.h)*.45,.08,d.bz+cos(d.h)*.45,.7);break;
      case 'laugh':play('giggle',p,1,{voice:0});break;
      case 'ring':play('bike-bell',{x:d.bx,z:d.bz},.6);break;
      case 'back':play('bike-mount',p,.7)
    }
  }
  const gold=[[.96,.86,.57],[.89,.75,.38],[.81,.62,.26]];
  function straw(p,n){for(let i=0;i<n;i++){const a=i*2.4+random();loose.push({kind:'spark',x:p.x+cos(a)*.2,y:.75,z:p.z+sin(a)*.2,vx:cos(a)*.9,vy:1.5+random(),vz:sin(a)*.9,age:0,life:.8,size:.032,hue:gold[i%3],turn:0,g:4.4});if(loose.length>34)loose.shift()}}
  return {root,update,event,clear(){loose.length=0;worn=0;crowns.forEach(o=>{o.visible=false});cards.visible=false},
    cost:()=>model.cost(),
    dispose(){for(const o of crowns)if(o.parent)o.parent.remove(o);root.traverse(o=>{if(o.geometry)o.geometry.dispose()});made.forEach(o=>o.dispose());model.matte.dispose()}}
}
