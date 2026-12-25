import * as T from 'three';
import {shadowMap} from '../../surfaces.js';
import {sculpt} from '../items.js';
import {floorY} from '../layout.js';
import {bikeIcons} from './bike-icons.js';
import {bikeGaps,bikeRecipes} from './bike-sounds.js';
import {makeBikeModel} from './bike-model.js';
import * as P from './bike-places.js';
export {bikeIcons,bikeGaps,bikeRecipes};

// The bicycle of the summer: what one sees and hears of it, see bike.js beside it. At rest it costs one
// draw and its shade. Bubbles, ducks, ramps and puddles come when somebody gets on and go when he is off.
const {PI,sin,cos,min,max,exp,hypot,abs,floor,random}=Math,tau=2*PI,clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
const spring=x=>x<=0?0:x>=1.2?1:1-exp(-6*x)*cos(13*x);
// ---- One picture for everything that turns to the eye: a bubble, two notes, a spark, a streak of wind.
const cell={ball:[0,0],note:[1,0],pair:[0,1],spark:[1,1]};
function cardMap(){
  const c=document.createElement('canvas'),S=128;c.width=c.height=S*2;const g=c.getContext('2d');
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
  const many=P.ducks.length+P.duck.most,ducks=new T.InstancedMesh(own(model.duck()),model.matte,many);ducks.frustumCulled=false;fun.add(ducks);ducks.instanceMatrix.setUsage(T.DynamicDrawUsage);
  // Bubbles and notes: quads that look at the eye, all of them in one draw.
  const N=lightDevice?56:72,pos=new Float32Array(N*12),uvs=new Float32Array(N*8),cols=new Float32Array(N*16),idx=[];for(let i=0;i<N;i++){const n=i*4;idx.push(n,n+1,n+2,n,n+2,n+3)}
  const cg=own(new T.BufferGeometry()),ap=new T.BufferAttribute(pos,3),au=new T.BufferAttribute(uvs,2),ac=new T.BufferAttribute(cols,4);for(const a of [ap,au,ac])a.setUsage(T.DynamicDrawUsage);cg.setAttribute('position',ap);cg.setAttribute('uv',au);cg.setAttribute('color',ac);cg.setIndex(idx);
  const cards=new T.Mesh(cg,own(new T.MeshBasicMaterial({map:own(cardMap()),vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide})));cards.frustumCulled=false;cards.renderOrder=6;cards.visible=false;root.add(cards);
  const right=new T.Vector3(),up=new T.Vector3(),M=new T.Matrix4(),Q=new T.Matrix4(),E=new T.Euler(0,0,0,'YXZ'),q0=new T.Quaternion(),v0=new T.Vector3(),v1=new T.Vector3();
  let used=0;
  function card(kind,x,y,z,size,turn,r,g,b,a,wide=1){
    if(used>=N)return;const n=used++,c=cos(turn)*size,s=sin(turn)*size,[u,v]=cell[kind];
    [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j],k)=>{
      const X=(i*c-j*s)*wide,Y=i*s+j*c,o=(n*4+k);pos[o*3]=x+right.x*X+up.x*Y;pos[o*3+1]=y+right.y*X+up.y*Y;pos[o*3+2]=z+right.z*X+up.z*Y;uvs[o*2]=(u+(i+1)/2)/2;uvs[o*2+1]=1-(v+(1-j)/2)/2;cols[o*4]=r;cols[o*4+1]=g;cols[o*4+2]=b;cols[o*4+3]=a
    })
  }
  // Notes that fly up from a bubble, sparks from the same place.
  const loose=[],hues=[[1,.36,.55],[1,.72,.16],[.18,.72,.62],[.42,.52,1],[.75,.42,.95]];
  function rise(x,y,z,n,big=1){loose.push({kind:n%2?'pair':'note',x,y,z,vx:(random()-.5)*.35,vy:.95,vz:(random()-.5)*.35,age:0,life:1.35,size:.105*big,hue:hues[n%5],turn:(random()-.5)*.5});if(loose.length>30)loose.shift()}
  function spark(x,y,z,n,power=1){for(let i=0;i<n;i++){const a=i/n*tau+random();loose.push({kind:'spark',x,y,z,vx:cos(a)*1.3*power,vy:.7+random()*.8,vz:sin(a)*1.3*power,age:0,life:.42,size:.040,hue:[.86,.96,1],turn:0,g:3.4});if(loose.length>30)loose.shift()}}
  // ---- Leaves on her head
  const crowns=[0,1].map(k=>{const o=new T.Mesh(own(crownShape(k)),model.matte);o.visible=false;o.name='Leaves';return o});let wearing=0,worn=0;
  const head=models&&models.girl&&models.girl.points&&models.girl.points.crown;if(head)for(const o of crowns)head.add(o);
  let trail=0,tick=0,told={go:0,jump:0},puffAt=0,play=()=>{},burst=()=>{};
  const at={x:0,z:0};
  function update(dt,t,game,walk,camera){
    if(!game||!game.b)return;const b=game.b,now=game.now,r=game.run.ride,on=!!r&&r.stage!=='come'||!!game.run.call;
    now.aspect=camera.aspect;now.calm=reduced;
    const far=hypot(camera.position.x-b.x,camera.position.z-b.z);model.root.visible=far<70;
    model.pose(b,on);
    const high=(b.y||0)+max(0,b.rise||0);shade.visible=far<45;shade.position.set(b.x+sin(b.h)*.1,floorY+.010,b.z+cos(b.h)*.1);shade.rotation.y=b.h;const k=1+high*.35;shade.scale.set(.62*k,1,1.45*k);shade.material.opacity=.5/(1+high*1.5);
    // On her head as long as the leaves stay.
    const leaves=r&&r.leaves>0?r.leaves:0;if(leaves)worn=leaves;else worn=max(0,worn-dt);
    const film=r&&r.stage==='crash'&&r.t>1.2;if(film)worn=9;crowns.forEach((o,i)=>{const v=worn>0&&i===wearing;if(o.visible!==v)o.visible=v;if(v)o.scale.setScalar(min(1,worn*2.2))});
    const g=now.grow,show=g>.01;if(fun.visible!==show)fun.visible=show;
    if(show){
      ground.material.opacity=clamp(g*1.2);ramps.visible=true;ramps.scale.y=max(.02,spring(g*1.15));
      drawDucks(t,b,now,game,on);
    }
    // ---- Everything that turns to the eye
    used=0;right.setFromMatrixColumn(camera.matrixWorld,0);up.setFromMatrixColumn(camera.matrixWorld,1);
    if(show)for(let k=0;k<game.bubbles.length;k++)for(const p of game.bubbles[k].at){
      if(p.back>0&&p.pop<0){const u=1-clamp(p.back/.5);if(u<=0)continue;ball(p,t,g*spring(u),1);continue}
      if(p.pop>=0){if(p.pop<.10)ball(p,t,g*(1+p.pop*4),1-p.pop*8);continue}
      ball(p,t,spring(clamp(g*1.7-p.i*.09,0,1.2)),1)
    }
    for(let i=loose.length-1;i>=0;i--){const p=loose[i];p.age+=dt;if(p.age>=p.life){loose.splice(i,1);continue}const u=p.age/p.life;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;if(p.g)p.vy-=p.g*dt;else p.vy*=exp(-dt*.9);card(p.kind,p.x+(p.g?0:.05*sin(p.age*6)*right.x),p.y,p.z,p.size*spring(u*3+.12),p.turn+(p.g?0:.22*sin(p.age*5)),p.hue[0],p.hue[1],p.hue[2],u>.65?(1-u)/.35:1)}
    if(cards.visible!==used>0)cards.visible=used>0;if(used){cg.setDrawRange(0,used*6);ap.needsUpdate=au.needsUpdate=ac.needsUpdate=true}
    // ---- What rolls is heard. The dust of a skid, drops from a wet wheel.
    if(on&&dt>0){
      const v=r?r.v:game.run.call.v;at.x=b.x;at.z=b.z;trail+=dt;puffAt+=dt;
      if(!(r&&r.air)&&v>.5&&trail>.34){trail=0;play('bike-roll',at,.8,{n:min(9,floor(v*1.8)),voice:r&&r.soft?1:0})}
      if(r&&r.stage==='go'&&!r.push&&v>.45&&!r.air){tick+=dt;if(tick>.17){tick=0;play('bike-tick',at,.55,{n:min(9,floor(v*1.8))})}}
      if(r&&r.skid>0&&puffAt>.07){puffAt=0;burst('puffs',b.x-sin(b.h)*.3,.06,b.z-cos(b.h)*.3,.9)}
      if(now.wet>1.6&&v>1.5&&puffAt>.12){puffAt=0;burst('drops',b.x-sin(b.h)*.42,.16,b.z-cos(b.h)*.42,.30)}
    }
  }
  function ball(p,t,s,a){if(!(s>0))return;const y=floorY+p.y+.05*sin(t*1.7+p.i*1.1);card('ball',p.x+.03*sin(t*1.1+p.i*2),y,p.z,P.bubble.r*1.18*s*(1+.03*sin(t*4+p.i*1.7)),.15*sin(t*.9+p.i),1,1,1,a)}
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
      // They sit one behind the other, look out to both sides and duck their heads in a bend.
      E.set(.05*sin(t*9+i),(i%2?-1:1)*.35+.2*sin(t*1.3+i*2),.10*sin(t*7+i));q0.setFromEuler(E);v0.set(0,P.bike.rack.y-.004+(on?.008*abs(sin(t*11+i)):0),-.20-.115*i);v1.set(s,s,s);M.compose(v0,q0,v1);Q.multiplyMatrices(model.root.matrixWorld,M);ducks.setMatrixAt(n++,Q)
    }
    ducks.instanceMatrix.needsUpdate=true
  }
  function event(what,d,tools){
    play=tools.play;burst=tools.burst;const p=d,mine=()=>{const o=tools.own();return o==='girl'};
    switch(what){
      case 'mount':play('bike-mount',p,.9);break;
      case 'sit':if(!told.go&&mine()){told.go=1;tools.say('Поехали! Держи пузыри!',2.2)}break;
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
      case 'pull':play('bike-pull',p,.9);break;
      case 'drop':play('bike-drop',p,.7);break;
      case 'stunt':play('bike-stunt',p,1);burst('stars',p.x,1.4,p.z,1.3);break;
      case 'basket':play('boing',p,.6);tools.meow(d.who,.7);break;
      case 'out':play('boing',p,.45);break;
      case 'aside':play('gasp',p,.4);break;
      case 'tour':play('friend',p,.8);break;
      case 'ask':if(d.who==='dog')tools.woof();else tools.meow(d.who,1);break;
      case 'busy':tools.say('Девочка сейчас занята. Попробуй ещё раз!',2.2);break;
      case 'film':filmed(d,tools)
    }
  }
  const dogNear=p=>{const r=models.dog.root;return !!r&&hypot(r.position.x-p.x,r.position.z-p.z)<7};
  function filmed(d,tools){
    const p=d;
    switch(d.what){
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
  function straw(p,n){for(let i=0;i<n;i++){const a=i*2.4+random();loose.push({kind:'spark',x:p.x+cos(a)*.2,y:.75,z:p.z+sin(a)*.2,vx:cos(a)*.9,vy:1.5+random(),vz:sin(a)*.9,age:0,life:.8,size:.032,hue:gold[i%3],turn:0,g:4.4});if(loose.length>30)loose.shift()}}
  return {root,update,event,clear(){loose.length=0;worn=0;crowns.forEach(o=>{o.visible=false});cards.visible=false},
    cost:()=>model.cost(),
    dispose(){for(const o of crowns)if(o.parent)o.parent.remove(o);root.traverse(o=>{if(o.geometry)o.geometry.dispose()});made.forEach(o=>o.dispose());model.matte.dispose()}}
}
