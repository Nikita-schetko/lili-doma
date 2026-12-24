import * as T from 'three';
import {texture,seed} from './kit.js';

// Embroidered terry cloth. Fold the sides down and gather the centre, so
// each end hangs past the toes rather than sliding through the tub wall.
function terry(mint){
  return texture(256,256,c=>{
    const random=seed(1789);
    const tone=mint?'#66bcb6':'#f07870';
    c.fillStyle=tone;c.fillRect(0,0,256,256);
    for(const x of [12,224]){
      for(const [k,b] of [[0,3],[6,9],[18,2]]){
        c.fillStyle='#fff1c9';c.fillRect(x+k,0,b,256)
      }
    }
    c.save();c.translate(128,175);
    c.rotate(.04);c.fillStyle='#fff8da';
    for(const [x,y,w,h,a] of [[-29,-5,8,11,-.59],[-12,-20,8,12,-.2],[11,-20,8,12,.2],[29,-5,8,11,.59]]){
      c.beginPath();c.ellipse(x,y,w,h,a,0,Math.PI*2);c.fill()
    }
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-17,-2,-39,37,-12,32);c.bezierCurveTo(5,23,17,42,24,28);c.bezierCurveTo(30,16,10,-1,0,0);c.fill();c.restore();
    for(let k=0;k<22000;k++){
      c.fillStyle=k%2?'rgba(255,244,217,.16)':'rgba(74,24,53,.114)';
      c.fillRect(random()*256,random()*256,.8,2.3)
    }
    for(const y of [4,251]){
      c.fillStyle='#fff5e0aa';
      for(let i=0;i<256;i+=4)c.fillRect(i,y,2,1.1)
    }
  })
}
const {sin,cos,PI}=Math;
export function linen(parent,mint=false){
  const geo=new T.PlaneGeometry(1,1,24,20),p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=-p.getY(i),a=v*3.72;
    const weave=.007*sin(u*21+.9*sin(v*7))+.004*cos(u*47+v*10);
    const x=u*(mint?.436:.22)+.005*cos(v*9+u*3);
    const y=mint?weave*.37-.035*(v*2)**10:
      .09*cos(a)+weave*(1+.62*v)+.006*sin(v*9)-.023*(u*2)**6;
    const z=mint?.816*v:.102*sin(a)+weave*.46;
    p.setXYZ(i,x,y,z)
  }
  geo.computeVertexNormals();
  const cloth=new T.Mesh(geo,new T.MeshLambertMaterial({map:terry(mint),side:T.DoubleSide}));
  parent.add(cloth);return cloth
}
export function wipe(towel,tips,dry){
  towel.visible=dry>0&&dry<.84;
  if(!towel.visible)return;
  const progress=dry/.84,s=progress*4,i=Math.min(3,Math.floor(s));
  const current=tips[[3,2,1,0][i]],last=tips[[3,3,2,1][i]],f=Math.min(1,(s-i)*2.25);
  towel.position.lerpVectors(last,current,.5-.5*cos(PI*f));
  towel.position.x+=.033+.04*sin(s*PI*2);towel.position.z+=.016*cos(s*PI*2);
  towel.position.y+=.03+.048*(1-f)+.025*cos(s*PI*2);
  towel.rotation.set(.17*sin(s*PI),-.22*sin(s*PI*2),.12*cos(s*PI*2));
  towel.scale.setScalar(Math.min(1,progress*13,(1-progress)*13))
}
