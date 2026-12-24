import * as T from 'three';
import {bake} from './kit.js';
import {bathDuck} from './bath.js';

// Any screen can reproduce the bath from just the launch time and seven bits.
// The high bubbles invite a jump. The low ones drift within nose height.
const spots=[
  [-.49,.87,3.12,.128],[.33,1.24,2.97,.165],[-.36,1.52,2.94,.139],
  [.50,.72,2.58,.105],[-.02,1.01,2.45,.117],[-.61,1.22,2.43,.143],[.05,1.67,3.17,.172]
];
const clamp=x=>Math.max(0,Math.min(1,x));
const {sin,cos,PI}=Math;
export function makeBubbles(scene){
  const duck=bathDuck(scene);
  const mesh=bake(duck);mesh.castShadow=false;
  // One shared shader. View-space reflections move across each 3D sphere.
  const film=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 vNormal;
      varying vec3 vEye;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        vNormal=normalMatrix*normal;
        vEye=-v.xyz;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec3 vNormal;
      varying vec3 vEye;
      void main(){
        vec3 n=normalize(vNormal);
        float face=clamp(dot(n,normalize(vEye)),0.,1.);
        float edge=1.-face;
        vec3 rainbow=.72+.28*cos(vec3(.1,2.2,4.3)+n.y*5.6+face*3.6+n.x*1.7);
        float rim=1.-smoothstep(.06,.58,face);
        float shine=smoothstep(.962,.976,dot(n,vec3(-.39,.61,.69)))+
          smoothstep(.987,.995,dot(n,vec3(.02,.75,.66)));
        float arc=smoothstep(.65,.975,dot(n,vec3(.34,-.8,.49)))*smoothstep(.25,.38,face);
        vec3 glass=mix(vec3(.45,.92,1.),rainbow,.78);
        glass=mix(glass,vec3(1.),clamp(shine+.56*arc+rim*.62,0.,1.));
        gl_FragColor=vec4(glass,min(.97,.14+edge*.51+rim*.41+arc*.36+shine));
      }`
  });
  const geo=new T.SphereGeometry(1,20,14),bits=new T.OctahedronGeometry(.026);
  const colors=[0xfff7db,0x68fff7,0xffb3e0].map(color=>new T.MeshBasicMaterial({color}));
  const group=new T.Group();group.visible=false;scene.add(group);
  const bubbles=spots.map(()=>{
    const m=new T.Mesh(geo,film);m.visible=false;group.add(m);return m
  });
  const spark=Array.from({length:24},(_,i)=>{
    const m=new T.Mesh(bits,colors[i%3]);m.visible=false;group.add(m);return m
  });
  let next=0,previous=-1;
  function pop(i){
    const b=bubbles[i];if(!b.visible)return;
    for(let k=0;k<8;k++){
      const m=spark[next++%spark.length];
      m.position.copy(b.position);m.visible=true;
      const a=(k+.17*i)*PI/4;
      m.userData={dx:.87*cos(a),dy:.86*sin(a)+.26,dz:.48*cos(3*a),life:.34}
    }
    b.visible=false
  }
  function update(t,mask,dt){
    if(t<0&&previous<0)return;
    previous=t;group.visible=t>=0;
    if(!group.visible){
      for(const m of spark)m.visible=false;
      for(const b of bubbles)b.visible=false;
      duck.position.set(2.518,.522,3.533);duck.rotation.set(0,PI+.54,0);duck.scale.setScalar(1);
      return
    }
    const kick=sin(PI*clamp(t/.32));
    duck.scale.set(1+kick*.21,1-kick*.39,1+kick*.15);
    duck.rotation.x=sin(t*11)*.29*Math.exp(-t*.62);
    duck.rotation.z=sin(t*5)*.16;
    duck.position.y=.522+.016*sin(t*6);
    for(let i=0;i<bubbles.length;i++){
      const b=bubbles[i],u=t-i*.245;
      b.visible=u>0&&!(mask&(1<<i));
      if(!b.visible)continue;
      const [x,y,z,r]=spots[i],q=1-(1-clamp(u/1.24))**2;
      b.position.set(2.518+q*(x+.088*sin(u*2.23+i)),.658+q*(y-.658+.075*sin(u*2.6+i))+.16*sin(PI*q),
        3.46+q*(z-3.46+.077*cos(u*1.65+i)));
      const radius=r*clamp(u/.28)*(1+.11*sin(u*15)*Math.exp(-u*2));
      b.scale.setScalar(radius)
    }
    for(const m of spark)if(m.visible){
      const a=m.userData;a.life-=dt;
      if(a.life<=0){m.visible=false;continue}
      m.position.x+=dt*a.dx;m.position.y+=dt*a.dy;m.position.z+=dt*a.dz;
      a.dy-=dt*3;m.rotation.z+=dt*4;m.scale.set(a.life*2,a.life*5,a.life*2)
    }
  }
  return {duck,bubbles,pop,update}
}
