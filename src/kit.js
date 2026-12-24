import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const materials = new Map(), shapes = new Map();
const shape=(id,build)=>{if(!shapes.has(id))shapes.set(id,build());return shapes.get(id)};
function put(parent,obj,x,y,z){parent.add(obj);obj.position.set(x,y,z);return obj}
function mesh(g,c,geometry,x,y,z){
  if (!c.isMaterial && !materials.has(c)) materials.set(c,new T.MeshLambertMaterial({color:c}));
  return put(g,new T.Mesh(geometry,c.isMaterial?c:materials.get(c)),x,y,z);
}
export function group(g,x=0,y=0,z=0,ry=0){
  const obj=put(g,new T.Group(),x,y,z);obj.rotation.y=ry;return obj;
}
export function box(g,c,x,y,z,w,h,d,r=0){
  if (r>0) return mesh(g,c,shape([w,h,d,r].join('/'),()=>new RoundedBoxGeometry(w,h,d,1,r)),x,y,z);
  const a=mesh(g,c,shape('box',()=>new T.BoxGeometry()),x,y,z);a.scale.set(w,h,d);return a;
}
export function ball(g,c,x,y,z,rx,ry=rx,rz=rx){
  const seg=Math.max(rx,ry,rz)>.105?14:9;
  const a=mesh(g,c,shape('s'+seg,()=>new T.SphereGeometry(1,seg,seg===14?9:6)),x,y,z);
  a.scale.set(rx,ry,rz);return a;
}
export function cyl(g,c,x,y,z,rt,rb,h,n=16){
  const r=Math.max(rt,rb)||1;
  const a=mesh(g,c,shape('c'+[rt/r,rb/r,n],()=>new T.CylinderGeometry(rt/r,rb/r,1,n)),x,y,z);a.scale.set(r,h,r);return a;
}
export function torus(g,c,x,y,z,r,t){
  return mesh(g,c,shape('t'+[r,t],()=>new T.TorusGeometry(r,t,6,r<.04?12:20)),x,y,z);
}
const up=new T.Vector3(0,1,0);
export function rod(g,c,a,b,r){
  const s=new T.Vector3(...a), v=new T.Vector3(...b).sub(s);s.addScaledVector(v,.5);
  const m=cyl(g,c,s.x,s.y,s.z,r,r,v.length(),8);m.quaternion.setFromUnitVectors(up,v.normalize());return m;
}
export function solid(g,x,z,w,d,h){
  (g.userData.blocks||(g.userData.blocks=[])).push({x,z,w,d,h});
}
export function plant(g,x,y,z,scale=1,pot=0xabcdea,flowers=true){
  const p=group(g,x,y,z); p.scale.setScalar(scale);
  cyl(p,pot,0,.092,0,.109,.081,.18);cyl(p,0x563f39,0,.179,0,.10,.10,.012);
  torus(p,pot,0,.174,0,.108,.01).rotation.x=Math.PI/2;
  for(let i=0;i<13;i++){
    const f=group(p,0,.19,0,i*2.399);const a=i/13;
    const leaf=ball(f,[0x87bd54,0x50984e,0x429365,0x95c149][i%4],.134-a*.1,.051+a*.121,0,.102,.021,.052);
    leaf.rotation.z=-.4+a*1.63;
    if(flowers && i<5){
      const h=.19+.078*Math.cos(i*5);rod(f,0x55824b,[0,0,0],[.105,h,0],.005);
      for(let j=0;j<5;j++)ball(f,i%2?0xff7c8f:0xf65375,.105+.029*Math.cos(j*1.257),h+.027*Math.sin(j*1.257),0,.025);
      ball(f,0xffd566,.105,h,.016,.016);
    }
  }
  return p;
}
export function texture(w,h,draw) {
  const can=document.createElement('canvas');can.width=w;can.height=h;
  draw(can.getContext('2d',{willReadFrequently:true}),w,h);
  const map=new T.CanvasTexture(can);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
// Where half clear layers lie on each other a colour may end up a step brighter than its own alpha.
// Safari takes that for a dark one on the way to the card: coloured specks in every soft cloud.
// Read and written back once the picture is sound.
export function firm(can){const g=can.getContext('2d');g.putImageData(g.getImageData(0,0,can.width,can.height),0,0);return can}
export function plane(g,mat,x,y,z,w,h,ry=0,rx=0){
  const a=mesh(g,mat,new T.PlaneGeometry(w,h),x,y,z);a.rotation.order='YXZ';a.rotation.set(rx,ry,0);return a;
}
export function seed(n){return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296}}
export function softFloor(g,x,z,w,d){
  if(!g.userData.rugs)g.userData.rugs=[];
  g.userData.rugs.push({x,z,w,d})
}
export function rug(g,x,z,w,d,style){
  softFloor(g,x,z,w,d);
  const map=texture(512,512,(ctx,W,H)=>{
    const rnd=seed(66);
    ctx.fillStyle=style==='floral'?'#403341':'#fff3da';ctx.fillRect(0,0,W,H);
    if(style==='stripe'){
      for(let k=0;k<H;){
        const h=3+rnd()*10;ctx.fillStyle=['#bc5667','#74aeae','#fce3bf','#fef2da','#716074','#d9b6a0','#5e8695'][Math.floor(rnd()*7)];
        ctx.fillRect(0,k,W,h);k+=h+2;
      }
      for(let i=0;i<W;i+=2){ctx.fillStyle=i%4?'#fff4':'#4122';ctx.fillRect(i,0,1,H)}
    }else if(style==='floral'){
      ctx.strokeStyle='#f9e2c3';ctx.fillStyle='#f9e2c3';
      for (let f of [6,12,30]){ctx.lineWidth=f===12?2:5;ctx.strokeRect(f,f,W-2*f,H-2*f)}
      for(let i=0;i<3;i++)for(let j=0;j<5;j++){
        ctx.save();ctx.translate(107+i*149,79+j*89);ctx.scale(1.36,.85);
        for(let l=0;l<8;l++){
          ctx.rotate(Math.PI/4);ctx.beginPath();ctx.ellipse(0,19,6,13,0,0,6.29);ctx.fill();
          if(l%2){ctx.beginPath();ctx.moveTo(0,34);ctx.bezierCurveTo(0,67,31,50,41,34);ctx.bezierCurveTo(46,14,29,22,30,30);ctx.stroke()}
        }
        ctx.beginPath();ctx.arc(0,0,6,0,7);ctx.fill();ctx.restore()
      }
    }else{
      for(let i=0;i<10;i++){
        const a=i*.6283;ctx.beginPath();ctx.ellipse(256+258*Math.cos(a),256+250*Math.sin(a),106,87,a-.4,0,6.29);
        ctx.fillStyle=['#f6abb5','#b0d9eb','#d3c2c9','#f3aeb0'][i%4];ctx.fill();
      }
      for(let i=0;i<84;i++){
        ctx.fillStyle=['#eb8b92','#ecc476','#a4ccdf','#c7b2bc'][i%4];ctx.beginPath();ctx.arc(W*rnd(),H*rnd(),2+rnd()*2,0,7);ctx.fill()
      }
    }
    for(let i=0;i<26500;i++){ctx.fillStyle=i%2?'#fff2':'#4221';ctx.fillRect(rnd()*W,rnd()*H,1,2)}
  });
  const color=style==='floral'?0x685058:0xe8c3a9;
  box(g,color,x,.007,z,w,.014,d,.007);
  const r=plane(g,new T.MeshLambertMaterial({map}),x,.015,z,w,d,0,-Math.PI*.5);
  r.userData.floor=true;return r;
}

// Bake furniture into indexed vertex-colour batches, one draw per room plus the textile maps.
const batchMat=new T.MeshLambertMaterial({vertexColors:true});
export function bake(root,material=batchMat){
  root.updateWorldMatrix(true,true);
  const inv=root.matrixWorld.clone().invert(),sources=[];
  let count=0,indexCount=0;
  root.traverse(m=>{
    if(!m.isMesh)return;
    if(m.material.map||m.material.transparent||m.material.isMeshBasicMaterial||m.userData.keep){
      m.receiveShadow=!m.material.isMeshBasicMaterial;return;
    }
    const n=m.geometry.attributes.position.count;
    sources.push(m);count+=n;indexCount+=m.geometry.index?m.geometry.index.count:n
  });
  if(!count)return;
  const pos=new Float32Array(count*3),norm=new Float32Array(count*3),col=new Uint8ClampedArray(count*3),idx=count>65535?new Uint32Array(indexCount):new Uint16Array(indexCount);
  const point=new T.Vector3(),normal=new T.Vector3(),mat=new T.Matrix4(),nm=new T.Matrix3();
  let p=0,k=0;
  for(const m of sources){
    const geo=m.geometry,attrs=geo.attributes,c=m.material.color;
    mat.multiplyMatrices(inv,m.matrixWorld);nm.getNormalMatrix(mat);
    const index=geo.index?geo.index.array:null;
    for(let j=0;j<(index?index.length:attrs.position.count);j++)idx[k++]=p+(index?index[j]:j);
    for(let j=0;j<attrs.position.count;j++,p++){
      point.fromBufferAttribute(attrs.position,j).applyMatrix4(mat);point.toArray(pos,p*3);
      normal.fromBufferAttribute(attrs.normal,j).applyMatrix3(nm).normalize();normal.toArray(norm,p*3);
      const shade=material===batchMat?.79+.21*Math.min(1,Math.max(0,point.y*2.3)):1;
      col[3*p]=Math.round(255*c.r*shade);col[3*p+1]=Math.round(255*c.g*shade);col[3*p+2]=Math.round(255*c.b*shade);
    }
    m.removeFromParent();
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(pos,3));
  geometry.setAttribute('normal',new T.BufferAttribute(norm,3));
  geometry.setAttribute('color',new T.BufferAttribute(col,3,true));
  geometry.setIndex(new T.BufferAttribute(idx,1));
  const batch=new T.Mesh(geometry,material);batch.castShadow=batch.receiveShadow=true;
  root.add(batch);
  const prune=object=>{for(const child of object.children.slice()){if(!child.isMesh){prune(child);if(!child.children.length)object.remove(child)}}};
  prune(root);
  return batch;
}
export function freeCache(){materials.clear();shapes.clear()}
