import * as T from 'three';
import {group} from '../kit.js';
// The builders of kit.js once more, with as few corners as a small thing can do with: a toy of ten centimetres is
// drawn all the time. The same arguments, only no rounded edges.
const paints={},shapes={},shape=(id,make)=>shapes[id]||(shapes[id]=make()),up=new T.Vector3(0,1,0);
function put(g,c,geo,x,y,z,sx=1,sy=sx,sz=sx){const m=new T.Mesh(geo,paints[c]||(paints[c]=new T.MeshLambertMaterial({color:c})));m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m}
export {group};
export const box=(g,c,x,y,z,w,h,d)=>put(g,c,shape('box',()=>new T.BoxGeometry()),x,y,z,w,h,d);
export function ball(g,c,x,y,z,rx,ry=rx,rz=rx){
  const r=Math.max(rx,ry,rz);
  return put(g,c,r<.0205?shape('bead',()=>new T.OctahedronGeometry(1,0)):r<.045?shape('drop',()=>new T.SphereGeometry(1,6,4)):shape('ball',()=>new T.SphereGeometry(1,8,6)),x,y,z,rx,ry,rz)
}
export function cyl(g,c,x,y,z,rt,rb,h,n=10){const r=Math.max(rt,rb);return put(g,c,shape('c'+[(rt/r).toFixed(3),(rb/r).toFixed(3),n],()=>new T.CylinderGeometry(rt/r,rb/r,1,n)),x,y,z,r,h,r)}
export const torus=(g,c,x,y,z,r,t)=>put(g,c,shape('t'+[r,t],()=>new T.TorusGeometry(r,t,3,r<.03?6:10)),x,y,z);
export function rod(g,c,a,b,r){
  const s=new T.Vector3(...a),v=new T.Vector3(...b).sub(s);s.addScaledVector(v,.5);
  const m=put(g,c,shape('rod',()=>new T.CylinderGeometry(1,1,1,5,1,true)),s.x,s.y,s.z,r,v.length(),r);m.quaternion.setFromUnitVectors(up,v.normalize());return m
}
