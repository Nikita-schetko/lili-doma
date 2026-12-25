// What one sees of the two rounds that begin right at home and share these things: the clockwork chick and the
// paw prints that glow on the floor. The rules are in inplace.js. At rest nothing of it is drawn. In a game the
// prints are one draw call for all of them, the chick is three: itself, its key and the soft spot below it.
import * as T from 'three';
import {group,ball,cyl,torus,bake,texture} from '../kit.js';
const {PI,sin,cos,abs,min,max,exp}=Math;
export const tau=PI*2,smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)},spring=x=>x<=0?0:x>=1?1:1-exp(-5*x)*cos(9*x)*(1-x);

// ---- The pictures on the buttons: one big shape first, the joke second.
export const ink='#5f3a30',teal='#57bdb2',gold='#ffcb45';
export const icon=(id,body)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
export const shape=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`,line=(d,width=3,color=ink)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`,
  oval=(x,y,rx,ry,fill,more='stroke="none"')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;

// ---- Paw prints. add(x,z,a,colour,{life,size,wait}); the oldest one gives way.
let paw=null;
const pawMap=()=>paw||(paw=texture(96,96,g=>{
  g.fillStyle='#fff';const o=(x,y,rx,ry,a=0)=>{g.beginPath();g.ellipse(x,y,rx,ry,a,0,7);g.fill()};
  for(const [k,c] of [[1.22,'rgba(255,255,255,.34)'],[1,'#fff']]){g.fillStyle=c;o(48,60,20*k,16*k);o(22,40,8.5*k,11*k,-.5);o(39,25,8.5*k,12*k,-.12);o(59,25,8.5*k,12*k,.12);o(75,40,8.5*k,11*k,.5)}
}));
export function makePrints(scene,n=70){
  const list=Array.from({length:n},()=>({t:9,life:1,x:0,z:0,a:0,size:.13,wait:0})),flat=new T.PlaneGeometry(1,1).rotateX(-PI/2).rotateY(PI);
  const mesh=new T.InstancedMesh(flat,new T.MeshBasicMaterial({map:pawMap(),transparent:true,depthWrite:false,color:0xffffff}),n),o=new T.Object3D(),c=new T.Color();
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;mesh.renderOrder=5;mesh.visible=false;scene.add(mesh);
  for(let i=0;i<n;i++)mesh.setColorAt(i,c.set(0xffffff));let next=0,busy=false;
  return {mesh,
    add(x,z,a,colour,{life=5,size=.13,wait=0}={}){const q=list[next];Object.assign(q,{t:-wait,life,x,z,a,size});mesh.setColorAt(next,c.set(colour));mesh.instanceColor.needsUpdate=true;next=(next+1)%n;busy=true},
    update(dt){
      if(!busy)return;busy=false;
      for(let i=0;i<n;i++){const q=list[i];q.t+=dt;const u=q.t/q.life,k=q.t<0||u>=1?0:spring(q.t*3.4)*smooth((1-u)*2.2);if(q.t<q.life)busy=true;o.position.set(q.x,.027+i*.00004,q.z);o.rotation.set(0,q.a,0);o.scale.setScalar(max(1e-5,q.size*k));o.updateMatrix();mesh.setMatrixAt(i,o.matrix)}
      mesh.instanceMatrix.needsUpdate=true;mesh.visible=busy
    },
    clear(){for(const q of list)q.t=9;busy=false;mesh.visible=false}}
}

// ---- The clockwork chick: a tin toy, yellow, with a red comb, big feet and a key in its back.
const shared=new Map();
export function chickOf(scene){
  if(shared.has(scene))return shared.get(scene);
  const root=new T.Group(),body=group(root),tin=new T.MeshPhongMaterial({vertexColors:true,shininess:52,specular:0x5b4a24});root.visible=false;root.name='Clockwork chick';
  // Rounder than the balls of the kit: one sees it from close by.
  const round=new T.SphereGeometry(1,18,13),paint={};
  for(const [c,y,z,a,b,d] of [[0xffcf33,.140,-.004,.104,.112,.100],[0xffe48a,.118,.044,.074,.076,.064],[0xffcf33,.252,.012,.079,.074,.076]]){const m=new T.Mesh(round,paint[c]||(paint[c]=new T.MeshLambertMaterial({color:c})));m.position.set(0,y,z);m.scale.set(a,b,d);body.add(m)}
  for(const [y,z,r] of [[.322,.028,.017],[.335,.004,.021],[.326,-.022,.016]])ball(body,0xf0544f,0,y,z,r*.72,r,r);
  for(const s of [-1,1]){
    ball(body,0xffffff,s*.036,.266,.070,.024,.026,.014);ball(body,0x2f2430,s*.034,.264,.081,.012,.014,.007);ball(body,0xffffff,s*.034-.004,.271,.087,.0045,.0045,.003);
    ball(body,0xff9f7a,s*.058,.238,.056,.013,.010,.009);
    // Wings a little off the body, feet like flippers, tin rivets where they turn.
    ball(body,0xf5b41f,s*.104,.150,-.004,.017,.046,.058).rotation.z=s*.24;ball(body,0xb98524,s*.121,.168,.008,.006);
    ball(body,0xff8a2b,s*.046,.013,.030,.037,.012,.056);cyl(body,0xff8a2b,s*.046,.032,.004,.010,.012,.044,8)
  }
  const beak=cyl(body,0xff8a2b,0,.247,.102,.001,.024,.048,10);beak.rotation.x=PI/2;beak.scale.z*=.7;
  const seam=torus(body,0xc98f22,0,.140,-.004,.1035,.0035);seam.rotation.y=PI/2;ball(body,0xf5b41f,0,.160,-.110,.026,.034,.022);
  bake(body,tin).castShadow=false;
  // The key turns by itself.
  const key=group(root,0,.150,-.128);cyl(key,0x9fb4bd,0,0,-.022,.008,.008,.056,8).rotation.x=PI/2;
  for(const s of [-1,1])torus(key,0x9fb4bd,s*.030,0,-.050,.026,.0085);bake(key,new T.MeshPhongMaterial({vertexColors:true,shininess:70,specular:0x9aa7ad})).castShadow=false;
  const soft=texture(64,64,g=>{const r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'rgba(255,255,255,.95)');r.addColorStop(.55,'rgba(255,255,255,.55)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
  const shade=new T.Mesh(new T.PlaneGeometry(.30,.30).rotateX(-PI/2),new T.MeshBasicMaterial({map:soft,transparent:true,color:0x4b2434,opacity:.55,depthWrite:false}));shade.renderOrder=3;shade.visible=false;
  const crown=new T.Object3D();crown.position.set(0,.335,0);body.add(crown);scene.add(root,shade);
  let owner='',fall=0,phase=0;
  const api={root,crown,
    // `b`: the body of the rules, null when that game has none of it. `free`: it sits on a perch and does not walk.
    draw(id,b,dt,{perched=false,dizzy=0}={}){
      if(!b){if(owner===id){owner='';root.visible=shade.visible=false}return}
      owner=id;root.visible=true;shade.visible=!perched||b.y<.05;
      const go=min(1,b.pace/1.6),lie=b.down>0?min(1,(1.5-b.down)/.22)*min(1,b.down/.16):0;fall+=(lie-fall)*(1-exp(-dt*18));phase+=dt*(6+11*go);
      const hop=b.hop>0?.13*sin(PI*min(1,b.hop/.4)):0,w=sin(phase)*go;
      root.position.set(b.x,b.y+abs(cos(phase))*.016*go+hop+.085*fall,b.z);root.rotation.set(0,b.heading+(dizzy>0?sin(phase*1.7)*.2:0),0,'YXZ');
      // It waddles; run down it tips over on its side and the feet go on for a moment.
      body.rotation.z=.20*w+1.42*fall+(dizzy>0?.25*sin(phase*2):0);body.rotation.x=.10*go;body.position.y=0;key.rotation.z=b.key;
      key.position.set(-.150*sin(body.rotation.z),.150*cos(body.rotation.z),-.128);
      if(perched){body.rotation.z=.10*sin(phase*.35);body.rotation.x=0}
      {const o=-.14*sin(body.rotation.z);shade.position.set(b.x+cos(b.heading)*o,.022,b.z-sin(b.heading)*o)}shade.scale.setScalar(1-.5*min(1,hop*5))
    }};
  shared.set(scene,api);return api
}

// ---- What hangs on the wall in the living room and in a game on somebody's head. `fit(h)`: where on the crown.
export function makeHat({scene,mesh,hook,models,chick,fits}){
  let on='',at=null;const P=new T.Vector3(),Q=new T.Quaternion();
  const crown=h=>h==='toy'?chick().crown:models[h]&&models[h].points&&models[h].points.crown;
  function hang(){if(on!=='hook'){on='hook';scene.add(mesh);mesh.position.set(hook.x,hook.y,hook.z);mesh.rotation.set(0,PI,0);mesh.scale.setScalar(1)}}
  return {mesh,hang,crown,on:()=>on,
    // The place on his head, in his own measure: x,y,z, turned by rx, size.
    wear(h){const c=crown(h);if(!c){hang();return null}if(on!==h||at!==c){on=h;at=c;c.add(mesh)}return fits[h]},
    // Out of anybody's hair, for its flight.
    loose(){if(on!=='air'){on='air';scene.add(mesh)}},
    where(h,out,up=0){const c=crown(h);if(!c)return null;c.updateWorldMatrix(true,false);return out.set(0,up,0).applyMatrix4(c.matrixWorld)},
    drop(){on='';mesh.removeFromParent()}}
}
