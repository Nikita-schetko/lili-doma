import * as T from 'three';
import {lay} from './yard/antics.js';
import {rooms} from './world.js';
import {quilt,quiltTint,lowBed} from './bunk.js';
import {bedCentre} from './nursery-layout.js';
import {smooth,plop} from './nook-acts.js';

// The nooks of the flat on the screen, see nooks.js: the heroes in them, the furniture that
// hops, the lens and the question mark of a friend who looks in vain. Every nook brings its own
// `prop`, which is made when somebody goes in for the first time.
// Inside there is nothing to throw, to play or to open, and the lens is not hers to turn: three
// buttons are left, and the stick.
const css=`#hud.in-nook #center,#hud.in-nook #tip,#hud.in-nook #toybox,#hud.in-nook #tricks,#hud.in-nook #play-object,#hud.in-nook #tags,#hud.in-nook #fetch,#hud.in-nook #wash-join,#hud.in-nook #throw{visibility:hidden}
.nook-ask{position:absolute;left:0;top:0;width:46px;height:46px;margin:-46px 0 0 -23px;pointer-events:none;opacity:0;transition:opacity .16s}
.nook-ask.on{opacity:1}.nook-ask svg{width:100%;height:100%;transform-origin:50% 100%}.nook-ask.on svg{animation:nookAsk .5s ease-out}
@keyframes nookAsk{0%{transform:scale(.2) rotate(-20deg)}60%{transform:scale(1.18) rotate(9deg)}100%{transform:none}}
@media(prefers-reduced-motion:reduce){.nook-ask.on svg{animation:none}}`;

// A piece of the furniture is baked into the one batch of its room. Here the painter gets up to
// eight boxes and a matrix for each: whatever lies in the box moves, without a draw call more.
const most=8;
export function makeLoose(){
  const done={};
  return (id,lo,hi)=>{
    const r=rooms.filter(q=>q.id===id)[0];let d=done[id];
    if(!d){
      const mesh=r.decor.children.filter(m=>m.isMesh&&m.material.vertexColors&&!m.material.map)[0],v=()=>Array.from({length:most},()=>new T.Vector3(1,1,1)),w=()=>Array.from({length:most},()=>new T.Vector3(-1,-1,-1));
      d=done[id]={n:0,lo:{value:v()},hi:{value:w()},m:{value:Array.from({length:most},()=>new T.Matrix4())}};
      const mat=new T.MeshLambertMaterial({vertexColors:true});
      mat.onBeforeCompile=q=>{
        q.uniforms.looseLo=d.lo;q.uniforms.looseHi=d.hi;q.uniforms.looseAt=d.m;
        q.vertexShader='uniform vec3 looseLo['+most+'];uniform vec3 looseHi['+most+'];uniform mat4 looseAt['+most+'];\n'+q.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nfor(int i=0;i<'+most+';i++){vec3 a=step(looseLo[i],position)*step(position,looseHi[i]);if(a.x*a.y*a.z>.5)transformed=(looseAt[i]*vec4(transformed,1.)).xyz;}')
      };
      mat.customProgramCacheKey=()=>'loose';if(mesh)mesh.material=mat
    }
    if(d.n>=most)return new T.Matrix4();
    const i=d.n++;d.lo.value[i].set(lo[0],lo[1],lo[2]);d.hi.value[i].set(hi[0],hi[1],hi[2]);return d.m.value[i]
  }
}

// What the hiding places build with. By name: the whole of three handed over would mean that all of it has to come along,
// 190 KB that nobody uses. tests/size.mjs knows if a word is missing.
const three={BoxGeometry:T.BoxGeometry,BufferAttribute:T.BufferAttribute,BufferGeometry:T.BufferGeometry,CircleGeometry:T.CircleGeometry,Color:T.Color,CylinderGeometry:T.CylinderGeometry,DoubleSide:T.DoubleSide,
  DynamicDrawUsage:T.DynamicDrawUsage,Euler:T.Euler,Float32BufferAttribute:T.Float32BufferAttribute,FrontSide:T.FrontSide,InstancedMesh:T.InstancedMesh,LatheGeometry:T.LatheGeometry,Matrix4:T.Matrix4,Mesh:T.Mesh,
  MeshBasicMaterial:T.MeshBasicMaterial,MeshLambertMaterial:T.MeshLambertMaterial,Quaternion:T.Quaternion,RepeatWrapping:T.RepeatWrapping,SphereGeometry:T.SphereGeometry,TorusGeometry:T.TorusGeometry,Vector2:T.Vector2,Vector3:T.Vector3};
export function makeNookStage({world,rules,body,noise=()=>{},reduced=false}){
  const {scene,camera}=world,props=[],inside=[];
  const decor=id=>rooms.filter(q=>q.id===id)[0].decor,loose=world.loose||(world.loose=makeLoose());
  const kit={T:three,scene,light:world.lightDevice,reduced,decor,loose,noise,body,quilt:{at:quilt,tint:quiltTint[0],y:lowBed,x:bedCentre.x,z:bedCentre.z},find:(id,name)=>decor(id).getObjectByName(name)};
  rules.list.forEach((n,i)=>{if(n.early&&decor(n.room))props[i]=n.prop(kit)});
  const tails={},look={fun:null};
  const tail=m=>tails[m.root.uuid]||(tails[m.root.uuid]=m.root.getObjectByName('Tail'));

  // ---- A hero in a nook, in place of all that stage.js does with him. False: as always.
  function draw(h,m,dt,dark){
    const q=rules.look(h);if(!q)return false;
    const b=body(h),{o,f}=q;let step=false;
    if(h==='girl'){look.speed=o.pace;look.crouch=o.crouch;look.throw=0;look.wave=Math.max(o.wave,q.phase==='stay'?0:Math.min(1,b.wave||0));look.cheer=o.cheer;look.pet=0;look.fun=f;m.update(dt,look)}
    else{
      const c=q.cats;c.fun=f;
      step=h==='dog'?m.update(dt,o.pace,false,b.bark||0,false,false,o.dip,o.shake,c):m.update(dt,o.pace,false,b.bark||0,c)
    }
    const y=b.y||0;
    lay(m.root,q.x,y,q.z,q.heading,o);
    if(q.tail){const t=tail(m);if(t){const k=q.k*(q.tail[3]===undefined?1:q.tail[3]);t.rotation.x+=(q.tail[0]-t.rotation.x)*k;t.rotation.y+=(q.tail[1]-t.rotation.y)*k;t.rotation.z+=(q.tail[2]-t.rotation.z)*k}}
    q.model=m;if(q.nook&&q.nook.after)q.nook.after(q,m);
    if(dark){
      dark.position.set(m.root.position.x,y+.008+(q.ground||0),m.root.position.z);dark.rotation.y=q.heading+o.yaw;
      dark.material.opacity=.6*(q.shade===undefined?1:q.shade)*(1-Math.min(.8,Math.max(0,o.y-(q.ground||0))*1.2))
    }
    return step?2:1
  }

  // ---- The things themselves
  function frame(dt,time){
    rules.list.forEach((n,i)=>{
      inside.length=0;for(const h of ['girl','dog','cat','red']){const e=rules.act(h),q=e&&e.phase&&e.n===i&&rules.pose(h);if(q)inside.push(q)}
      if(inside.length&&!props[i])props[i]=n.prop(kit);
      if(props[i])props[i].update(inside,dt,time)
    })
  }
  function reset(){for(const p of props)if(p)p.reset();shot.k=0;for(const h in marks)marks[h].until=0;if(hud&&inNook){inNook=false;hud.classList.remove('in-nook')}}

  // ---- The lens: from where the joke is seen, and softly back again.
  const shot={k:0,x:0,y:0,z:0,tx:0,ty:0,tz:0,fov:50},P=new T.Vector3(),Q=new T.Quaternion();
  function lens(dt){
    const v=rules.view(),wide=camera.aspect>1;
    shot.k=Math.max(0,Math.min(1,shot.k+(v?dt/.7:-dt/.62)));if(reduced)shot.k=v?1:0;
    if(v&&v.nook){
      const a=v.nook.shot(v,wide),up=v.tower;
      // The girl beside it: room for her head too.
      if(up>0){a[0]-=.12*up;a[1]+=.26*up;a[4]+=.24*up;a[6]+=7*up}
      // Out again, both on their feet: a little higher and wider, the girl is as tall as two dogs.
      if(v.phase==='out'){const r=smooth((v.how>=0?v.whole-plop:v.t-.35)/.8)*(1-.8*up),t=v.girl||v.by==='girl'?1:camera.aspect>1.7?.62:.35;a[0]-=.10*r*t;a[1]+=.30*r*t;a[2]-=.06*r*t;a[4]+=(v.tall||.34)*r*t;a[6]+=8*r*t}
      const e=shot.k<.06||!shot.on?1:1-Math.exp(-dt*3.4);
      ['x','y','z','tx','ty','tz','fov'].forEach((n,i)=>{shot[n]+=(a[i]-shot[n])*e});shot.on=true
    }
    if(!(shot.k>0)){shot.on=false;return}
    const k=smooth(shot.k),f=camera.fov;
    P.copy(camera.position);Q.copy(camera.quaternion);
    camera.position.set(shot.x,shot.y,shot.z);camera.lookAt(shot.tx,shot.ty,shot.tz);
    Q.slerp(camera.quaternion,k);P.lerp(camera.position,k);camera.quaternion.copy(Q);camera.position.copy(P);camera.fov=f+(shot.fov-f)*k
  }

  // ---- «?» over somebody who looks in the wrong place, «!» when he sees it.
  const marks={},hud=typeof document!=='undefined'&&document.getElementById('hud');let layer=null,inNook=false;
  if(hud){layer=document.createElement('div');layer.setAttribute('aria-hidden','true');document.head.appendChild(Object.assign(document.createElement('style'),{textContent:css}));hud.insertBefore(layer,hud.firstChild)}
  function ask(h,found){
    if(!layer)return;
    let q=marks[h];if(!q){q=marks[h]={el:document.createElement('div'),until:0,on:false};q.el.className='nook-ask';layer.appendChild(q.el)}
    const id=found?'nook-found':'nook-why';q.el.innerHTML='<svg viewBox="0 0 64 64"><use href="#'+id+'" xlink:href="#'+id+'"/></svg>';
    q.el.classList.remove('on');void q.el.offsetWidth;q.until=found?.8:1.2
  }
  const tall={girl:1.5,dog:.92,cat:.7,red:.7};
  function signs(dt,hidden){
    if(hud&&inNook!==rules.busy()){inNook=!inNook;hud.classList.toggle('in-nook',inNook)}
    for(const h in marks){
      const q=marks[h];q.until-=dt;const b=body(h),v=q.until>0&&b&&!hidden&&world.project(b.x,b.y+tall[h],b.z),on=!!v&&v.front;
      if(on!==q.on){q.on=on;q.el.classList.toggle('on',on)}
      if(on)q.el.style.transform='translate('+Math.round(v.x)+'px,'+Math.round(v.y)+'px)'
    }
  }
  return {draw,frame,lens,reset,ask,signs}
}
