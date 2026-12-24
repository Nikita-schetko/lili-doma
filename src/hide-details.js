import * as T from 'three';
import {group,ball,bake,seed} from './kit.js';
import {bedCentre} from './nursery-layout.js';

const {sin,cos,exp,abs,sqrt,PI}=Math;
function smooth(t){
  t=Math.min(1,Math.max(0,t));
  return t*t*(3-2*t)
}

// The hem turns under at the front of the bed. Bake both shapes and their
// normals once so even a slow device only changes a single blend weight.
function blanket(scene){
  const fabric=new T.PlaneGeometry(1,1,40,28);
  const {uv}=fabric.attributes;
  const tint=[],wool=new T.Color(0x867471),edge=new T.Color(0xbf9e8d);
  for(let open=0;open<2;open++){
    const cloth=open?fabric.clone():fabric;
    const pos=cloth.attributes.position;
    for(let i=0;i<pos.count;i++){
      const u=1-2*uv.getX(i), v=uv.getY(i);
      const x=.425*u,offset=u+.054*sin(5*v+.3);
      const width=1-smooth((abs(offset)-.15)/.85);
      const front=smooth(v/.40), back=1-smooth((v-.52)/.46);
      const arch=(1-smooth((abs(u)-.27)/.39))*open;
      const volume=(front+(1-front)*arch)*width*back;
      const fold=(.012*sin(16*u-6*v)+.008*sin(24*u+11*v)+.005*cos(39*u-3*v))*(1-.6*volume);
      const hem=sin(PI*Math.min(1,14*v));
      pos.setXYZ(i,x+.008*sin(6*v+2*u),.347*volume+fold+.009*hem+.007*sin(17*v+5*u),
        -.458+.802*v-.039*hem+.021*arch*(1-front)+.012*sin(12*u+3*v));
      if(!open){
        const band=v<.016?.33:v<.051?.72:0;
        const shade=.76+.22*volume+.07*cos(17*u-8*v)+.04*sin(31*v+5*u);
        const c=wool.clone().lerp(edge,band).multiplyScalar(shade);
        tint.push(c.r,c.g,c.b)
      }
    }
    cloth.computeVertexNormals();
    if(open){
      fabric.morphAttributes.position=[pos];
      fabric.morphAttributes.normal=[cloth.attributes.normal]
    }
  }
  fabric.setAttribute('color',new T.Float32BufferAttribute(tint,3));
  const m=new T.Mesh(fabric,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  m.position.set(bedCentre.x+.025,.565,bedCentre.z);
  m.receiveShadow=true;
  scene.add(m);
  return m
}

// A short, curled tail with individually tapered tufts along the silhouette.
// The root stays under the sofa while the tip flicks independently.
function tailTip(scene){
  const root=group(scene,1.567,0,-2.835);
  const pos=[],norm=[],tint=[],index=[],curl=[],rnd=seed(2403);
  const smoke=new T.Color(0x837a78),slate=new T.Color(0x514d59);
  const sides=13,rings=21;
  function vertex(t,angle,extra=0){
    const c=cos(angle),s=sin(angle),end=smooth((t-.83)/.17);
    const r=(.034+.005*sin(t*PI)+.002*rnd())*sqrt(1-end)+extra;
    const x=-.478*t+.019*t**6,y=.075+.049*t**6-.013*sin(t*PI);
    const z=-.044*sin(3.8*t)+.044*t**8;
    const color=smoke.clone().lerp(slate,smooth((t-.08)/.77)).multiplyScalar(.74+.34*rnd()+.11*s);
    tint.push(color.r,color.g,color.b);
    pos.push(x,y+s*r,z+c*r);
    norm.push(-.4*end,s,c);
    curl.push(x+.009*t**3,y+s*r+.017*t*t,z+c*r+.084*t**3)
  }
  for(let j=0;j<=rings;j++)for(let i=0;i<sides;i++){
    vertex(j/rings,i*2*PI/sides);
    if(j===rings)continue;
    const a=j*sides+i,b=j*sides+(i+1)%sides;
    index.push(a,b,a+sides,b,b+sides,a+sides)
  }
  for(let i=0;i<172;i++){
    const t=.10+rnd()*.83,a=rnd()*2*PI,j=pos.length/3;
    vertex(t,a-.19,-.003);vertex(t,a+.19,-.003);
    vertex(t+.031+rnd()*.034,a+.22*rnd()-.11,.004+rnd()*.006);
    index.push(j,j+1,j+2)
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(tint,3));
  geo.morphAttributes.position=[new T.Float32BufferAttribute(curl,3)];
  geo.setIndex(index);
  const tip=new T.Mesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}));
  root.add(tip);
  shadow(root,-.245,-.013,.60,.175);
  return {root,tip}
}

// The striped napkin follows the circular tabletop. Two small paws are
// visible until the cloth lifts and Winter himself takes their place.
function underTable(scene){
  const root=group(scene,3.727,0,-3.125);
  const cloth=new T.PlaneGeometry(1,1,24,18),tint=[];
  const {position:p,uv}=cloth.attributes;
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i)*2-1,v=1-uv.getY(i),a=u*.726;
    const shade=sin(15*u+v*2)*.09+.04*sin(24*u-v);
    const r=v<.01?.315:.437+shade*.137*(.35+.65*v);
    p.setXYZ(i,r*cos(a),v<.01?0:-.69*(v-.049)/.951+.01*v*cos(11*u),r*sin(a));
    const c=new T.Color(abs(v-.836)<.009||v>.98?0x77bfb9:0xfff1d5);
    c.multiplyScalar(1-.18*v+shade);
    tint.push(c.r,c.g,c.b)
  }
  cloth.setAttribute('color',new T.Float32BufferAttribute(tint,3));
  cloth.computeVertexNormals();
  const drape=new T.Mesh(cloth,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}));
  drape.position.y=.787;
  root.add(drape);
  const paws=group(root);
  for(const s of [-1,1]){
    const z=s*.075,x=.453+s*.009;
    ball(paws,0x867b79,x-.036,.058,z,.091,.042,.042);
    for(const j of [-1,0,1])ball(paws,0x6c6469,x+.036-abs(j)*.007,.035,z+.021*j,.032,.023,.018)
  }
  bake(paws).castShadow=false;
  shadow(paws,.442,0,.235,.32);
  return {root,paws,drape}
}

// Vertex alpha gives a soft contact shadow without any extra texture.
function shadow(root,x,z,w,d){
  const geo=new T.PlaneGeometry(w,d,12,8),colors=[],uv=geo.attributes.uv;
  for(let i=0;i<uv.count;i++){
    const u=2*uv.getX(i)-1,v=2*uv.getY(i)-1;
    colors.push(1,1,1,.38*(1-smooth(u*u+v*v)))
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,4));
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:0x482337,vertexColors:true,transparent:true,depthWrite:false}));
  m.rotation.x=-PI/2;m.position.set(x,.007,z);root.add(m)
}

export function makeHideDetails(scene,reduced=false){
  let bed,sofa,table,kind='',time=0,lift=0,alert=0;
  function reset(){
    if(bed)bed.visible=false;
    if(sofa)sofa.root.visible=false;
    if(table)table.root.visible=false;
    kind='';time=lift=alert=0
  }
  function update(dt,spot,peek,near){
    const next=spot?.kind||'';
    if(kind!==next){
      reset();kind=next;
      if(kind==='bed'){bed=bed||blanket(scene);bed.visible=true}
      if(kind==='sofa'){sofa=sofa||tailTip(scene);sofa.root.visible=true}
      if(kind==='table'){table=table||underTable(scene);table.root.visible=true}
    }
    if(!reduced)time+=dt;
    alert+=((near?1:0)-alert)*(1-exp(-dt*6));
    if(reduced)lift=+peek;
    else lift+=((peek?1:0)-lift)*(1-exp(-dt*17));
    if(kind==='bed'){
      bed.scale.y=1+.018*sin(3.5*time)+alert*.009*sin(10*time);
      bed.morphTargetInfluences[0]=lift
    }else if(kind==='sofa'){
      const flick=sin(time*5.3+.5*sin(time*2))*(.5+.5*cos(time*3.7));
      sofa.root.rotation.y=.066*sin(time*2.14)+(.047+.18*alert)*flick;
      sofa.tip.morphTargetInfluences[0]=.39+(.22+.24*alert)*sin(time*5.3-.83)
    }else if(kind==='table'){
      table.drape.scale.y=1-.78*lift;
      table.drape.rotation.x=(.008+alert*.026)*sin(time*4.7);
      table.paws.visible=!peek;
      table.paws.position.x=.008*sin(3.85*time)+alert*.011*sin(8*time)
    }
  }
  return {update,reset}
}
