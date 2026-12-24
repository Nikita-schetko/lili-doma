import * as T from 'three';
import {ball,box,bake,group} from './kit.js';
import {makeSoap} from './soap.js';
import {makeShallows} from './bath-water.js';
import {linen,wipe} from './bath-linen.js';
import {rinseTime} from './wash-timing.js';
import {makePawShower} from './paw-shower.js';
import {clamp} from './navigation.js';

const {sin,cos,PI}=Math;
const unit=x=>clamp(x,0,1);
const smooth=x=>unit(x)**2*(3-2*unit(x));
export const shakeAt=t=>unit((t-.83)/1.24);

export function makeWashScene(scene,dog){
  const root=group(scene);
  // The tap is at the right-hand end of the bath, opposite the room's +X.
  const mirror=group(root,2*2.648);mirror.scale.x=-1;
  const shower=makePawShower(mirror),target=new T.Vector3();
  const tips=dog.pawTips.map(()=>new T.Vector3());
  const water=makeShallows(root),soap=makeSoap(root,dog);
  const mud=tips.map(()=>{
    const g=group(root);
    // Thin marks on the actual foot, with a few specks up the ankle. After a walk through the mud
    // her own coat is dirty (`w.real`, see home-mud.js) and shows it better.
    ball(g,0x754d3d,.012,.002,0,.038,.019,.036);
    for(let k=0;k<8;k++){
      const a=k*2.4;
      const q=.007+.004*(k%2);
      ball(g,k%3?0x835d4a:0xad8160,.038+.022*cos(a),.011+.028*(k%4)/3,.035*sin(a),q,.68*q,q)
    }
    bake(g).castShadow=false;return g
  });
  // A folded bath towel across the opposite end for Winter.
  const seat=group(root,3.29,.594,3.594);
  box(seat,0xe9be8c,0,-.01,0,.437,.018,.797,.008);
  bake(seat).castShadow=false;
  linen(seat,true).position.y=.031;
  const towel=linen(root);
  const drops=group(root),positions=new Float32Array(54*3);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
  // Little round droplets, one draw call even with WebGL 1.
  const shader=new T.ShaderMaterial({
    vertexShader:`void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(13./-p.z,3.,26.);
    }`,
    fragmentShader:`void main(){
      vec2 q=2.*gl_PointCoord-1.;
      float r=dot(q,q);
      if(r>1.)discard;
      float h=1.-smoothstep(.12,.32,length(q+vec2(.33,.37)));
      gl_FragColor=vec4(mix(vec3(.27,.80,.98),vec3(1.),max(h,r*.79)),.56+.42*h);
    }`,transparent:true,depthWrite:false
  });
  const mist=new T.Points(geo,shader);mist.frustumCulled=false;drops.add(mist);
  const end=new T.Vector3(),nozzle=new T.Vector3(),goal=new T.Vector3(),old=new T.Vector3(),hit=new T.Vector3();
  const rest=new T.Vector3(3.315,.497,3.39);
  let id=0,previous=-1;
  return w=>{
    root.visible=!!w;
    if(!w){id=0;soap(null);return}
    const t=w.time;
    if(id!==w.id){id=w.id;nozzle.copy(rest);previous=-1;target.set(3.112,.25,3.46)}
    seat.visible=w.winter;
    w.tips=tips;
    dog.root.updateMatrixWorld(true);
    for(let i=0;i<4;i++){
      tips[i].setFromMatrixPosition(dog.pawTips[i].matrixWorld);
      const k=w.real?0:w.paw===i?1-smooth((w.rinse-.37)/.57):w.mask&(1<<i)?0:1;
      mud[i].visible=k>.001;
      if(mud[i].visible){
        mud[i].position.copy(tips[i]);mud[i].position.y+=.013;
        mud[i].scale.setScalar(k)
      }
    }
    const {dry,paw,rinse}=w;
    let power=0;
    const holding=w.aim&&!dry&&w.mask!==15;
    if(paw!==previous){old.copy(nozzle);previous=paw}
    if(dry)shower(null);
    else{
      if(paw>=0){
        hit.copy(tips[paw]);
        const span=rinse/rinseTime,side=paw%2?1:-1;
        const reach=smooth(span/.29);
        const pulse=sin(PI*reach);
        const x=mirror.position.x-hit.x+(paw>1?.186:-.146);
        goal.set(clamp(x+.026*sin(span*11),2.417,3.331),hit.y+.294+.018*sin(span*9),
          clamp(hit.z+side*(.103+.018*cos(14*span)),3.367,3.814));
        nozzle.lerpVectors(old,goal,reach);
        // Move around the raised foot as the wrist changes sides.
        nozzle.y+=pulse*.103;
        nozzle.x+=pulse*(paw>1?.082:-.071);
        power=smooth((span-.14)/.15)*smooth((.92-span)/.18);
      }else if(holding){
        hit.set(w.aim[0]*.01,.262,w.aim[1]*.01);
        const x=mirror.position.x-hit.x;
        goal.set(clamp(x+(x>=2.77?.126:-.135),2.4,3.34),.584,clamp(hit.z+(hit.z>=3.57?.117:-.112),3.361,3.816));
        nozzle.lerp(goal,1-Math.exp(-w.dt*19));power=.84;
      }else{
        goal.copy(rest);goal.y+=.005*sin(3.4*t);
        nozzle.lerp(goal,1-Math.exp(-w.dt*7.5));
        hit.set(2.184,.25,3.46)
      }
      end.copy(hit);end.x=mirror.position.x-end.x;
      // Ease out of a rinse, keeping the hose grounded at the same end.
      const side=nozzle.z>3.576?1:-1;
      target.lerp(end,1-Math.exp(-w.dt*21));
      if(t<.14||power>.38)target.copy(end);
      if(paw<0&&!holding&&Math.abs(nozzle.z-rest.z)>.023)target.y=.255;
      shower(target,power,t,side,nozzle,Math.min(1,(w.mud||0)*1.4),w.slush)
    }
    soap(w);
    water(w,hit,power);
    wipe(towel,tips,dry);
    drops.visible=dry>.88&&dry<2.42;
    if(drops.visible){
      for(let i=0;i<54;i++){
        const k=dry-.88-(i%10)*.09,a=i*2.4;
        const x=2.47+.22*cos(i)+k*1.32*cos(a),y=.71+.12*cos(7*i)+(1.03+.11*(i%7))*k-3.8*k*k;
        const z=3.56+k*1.19*sin(a);
        geo.attributes.position.setXYZ(i,x,k<0||y<.245?-10:y,z)
      }
      geo.attributes.position.needsUpdate=true
    }
  }
}
