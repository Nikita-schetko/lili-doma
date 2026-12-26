import * as T from 'three';
import {texture} from './kit.js';

const {sin,cos,PI}=Math;
const spool={x:3.811,y:.692,z:3.044}, full=.089, width=.167, loose=.205;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));

function stamp(c,x,y,angle,color){
  c.save();c.translate(x,y);c.rotate(angle);c.fillStyle=color;
  c.beginPath();c.moveTo(0,-7);
  c.bezierCurveTo(-11,-7,-27,18,-17,21);c.bezierCurveTo(-9,25,-6,20,0,20);
  c.bezierCurveTo(6,20,9,25,17,21);c.bezierCurveTo(27,18,11,-7,0,-7);c.fill();
  for(const s of [-1,1])for(const i of [0,1]){
    c.beginPath();c.ellipse(s*(8+13*i),-19+9*i,6,9,s*(.16+.35*i),0,PI*2);c.fill()
  }
  c.restore()
}

// Both circular ends and the outer wrap share one texture and draw call.
function makeSpool(){
  const map=texture(256,512,c=>{
    c.fillStyle='#fffdf5';c.fillRect(0,0,256,512);
    for(let r=125;r>34;r-=7){
      c.strokeStyle='#dfc8b2';c.lineWidth=1.5;c.beginPath();c.arc(128,128,r,0,PI*2);c.stroke()
    }
    for(const [r,color] of [[44,'#e6a562'],[36,'#7a4538']]){
      c.fillStyle=color;c.beginPath();c.arc(128,128,r,0,PI*2);c.fill()
    }
    c.lineWidth=4;c.strokeStyle='#ed9874';c.beginPath();c.arc(128,128,93,.12,1.33);c.stroke();
    for(const x of [42,128,214]){
      c.strokeStyle='#cea794';c.lineWidth=2;c.setLineDash([5,6]);
      c.beginPath();c.moveTo(x,265);c.lineTo(x,505);c.stroke()
    }
    for(const x of [85,171]){
      c.save();c.translate(x,383);c.scale(.57,1.83);
      stamp(c,0,0,PI*.5+.1,x===85?'#fea693':'#83d5cb');c.restore()
    }
  });
  const sides=32,geo=new T.CylinderGeometry(1,1,width,sides),uv=geo.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setY(i,(uv.getY(i)+(i<2*(sides+1)?0:1))*.49+.01);
  geo.clearGroups();
  geo.rotateX(PI/2);
  const roll=new T.Mesh(geo,new T.MeshLambertMaterial({map}));
  roll.position.copy(spool);
  return roll
}

function tissue(){
  const map=texture(128,512,c=>{
    c.fillStyle='#fffdf8';c.fillRect(0,0,128,512);
    for(const x of [6,122]){
      c.strokeStyle='#e6cabb';c.lineWidth=2;c.setLineDash([2,4]);
      c.beginPath();c.moveTo(x,0);c.lineTo(x,512);c.stroke()
    }
    for(let k=0;k<4;k++){
      const y=128*k;
      c.strokeStyle='#c6a595';c.lineWidth=2;c.setLineDash([7,5]);
      c.beginPath();c.moveTo(0,y+1);c.lineTo(128,y+1);c.stroke();
      stamp(c,k%2?52:76,y+64,k%2?.27:-.34,['#6acabd','#ffba58','#8db9dd','#ff9380'][k])
    }
  });
  map.wrapT=T.RepeatWrapping;
  return new T.MeshLambertMaterial({map,side:T.DoubleSide})
}

export function makePaper(scene){
  const point={x:3.92,y:.545,z:spool.z};
  const roll=makeSpool();
  // Sample the centreline by arc length once. Bend around the bathmat and
  // through the doorway. The last fold comes to rest on the parquet.
  const path=new T.CatmullRomCurve3([
    [3.90,.692,3.044],[3.915,.51,3.044],[3.88,.31,3.044],[3.925,.114,3.044],
    [4.023,.022,3.03],[4.135,.046,2.93],[4.17,.108,2.767],[4.21,.043,2.60],
    [4.37,.061,2.42],[4.49,.14,2.29],[4.50,.026,2.11],[4.38,.016,1.85],
    [4.34,.076,1.68],[4.23,.016,1.55],[4.05,.03,1.47],[3.87,.12,1.43],
    [3.75,.013,1.33],[3.68,.012,1.12],[3.76,.052,.96],[3.937,.018,.87]
  ].map(p=>new T.Vector3(...p)));
  const N=120,len=path.getLength(),points=path.getSpacedPoints(N);
  // Right vector across the paper. It starts parallel to the spindle,
  // then follows the horizontal turns without flipping on vertical folds.
  const edges=points.map((p,i)=>{
    const a=points[Math.max(0,i-1)],b=points[Math.min(N,i+1)];
    return i*len/N<.61?0:Math.atan2(a.z-b.z,b.x-a.x)
  });
  for(let i=1;i<=N;i++){
    const d=edges[i]-edges[i-1];edges[i]=edges[i-1]+Math.atan2(sin(d),cos(d))
  }
  const geo=new T.PlaneGeometry(width,1,2,N);
  const {position,uv,normal}=geo.attributes;
  for(const a of [position,uv,normal])a.setUsage(T.DynamicDrawUsage);
  geo.boundingSphere=new T.Sphere(new T.Vector3(4.1,.35,2),1.36);
  const paper=new T.Mesh(geo,tissue());
  scene.add(roll,paper);
  // A projected, feathered shadow under the moving paper. The room's
  // shared shadow map stays frozen while the sheet dances.
  const fade=texture(64,32,c=>{
    const g=c.createLinearGradient(0,0,64,0);
    g.addColorStop(0,'#fff0');g.addColorStop(.24,'#fff');
    g.addColorStop(.76,'#fff');g.addColorStop(1,'#fff0');
    c.fillStyle=g;
    for(let i=0;i<32;i++){c.globalAlpha=i/32;c.fillRect(0,i,64,1)}
  });
  const shade=new T.PlaneGeometry(1,1,1,N);
  const shadow=new T.Mesh(shade,new T.MeshBasicMaterial({
    map:fade,color:0x602f3c,transparent:true,opacity:.26,depthWrite:false,side:T.DoubleSide,forceSinglePass:true
  }));
  shadow.material.forceSinglePass=true;
  shade.boundingSphere=geo.boundingSphere;
  const shadowPos=shade.attributes.position,shadowUV=shade.attributes.uv;
  shadowPos.setUsage(T.DynamicDrawUsage);shadowUV.setUsage(T.DynamicDrawUsage);
  scene.add(shadow);
  const p=new T.Vector3();
  let last;
  function update(age){
    const t=age>=0&&age<7?age:0;
    if(last===t)return;
    last=t;
    const run=clamp(t/1.45),amount=(.72*ease(run)+.28*sin(run*PI/2))*(1-ease((t-5.5)/1.5));
    const length=loose+(len-loose)*amount;
    const r=Math.sqrt(full*full-amount*(full*full-.056*.056));
    shadow.visible=length>.50;
    roll.scale.set(r,r,1);
    roll.rotation.z=-2*(length-loose)/(full+r);
    // Moving texture coordinates keep individual sheets attached to the
    // loose end. The leading edge curls over and a wave travels down it.
    const kick=sin(PI*clamp(t/.41)), flutter=amount*(1-.73*ease((t-1.45)/.74));
    for(let i=0;i<=N;i++){
      const s=length*(i/N),u=s*N/len,j=Math.min(N-1,Math.floor(u));
      p.lerpVectors(points[j],points[j+1],u-j);
      const a=edges[j]+(edges[j+1]-edges[j])*(u-j);
      const nx=sin(a),nz=cos(a),wave=sin(22*s-13*t);
      const fall=1-ease((s-.19)/.46),flat=ease((s-.62)/.24);
      const tip=clamp(1-(length-s)/.184);
      p.x+=fall*((r-full)+s*(.37*kick+.12*flutter*wave+.105*tip*tip));
      p.y+=s*fall*kick*.09;
      const curl=flat*tip*(1.94+.42*sin(t*5));
      const back=.184*tip-.184*tip*(curl>.001?sin(curl)/curl:1);
      p.x-=nz*back;p.z+=nx*back;
      p.y+=.082*(1-cos(curl))+flat*(.007+flutter*(1+wave)*.015);
      if(shadow.visible){
        const h=.003+.029*ease((2.975-p.z)/.08)*ease((p.z-2.30)/.09);
        const d=clamp((p.y-h)*3.55);
        for(let k=0;k<=1;k++){
          const side=(k-.5)*(.208+.056*d);
          shadowPos.setXYZ(2*i+k,p.x+.012+.03*d+side*nx,h,p.z+.025*d+side*nz);
          shadowUV.setY(2*i+k,d)
        }
      }
      for(let k=-1;k<=1;k++){
        const index=i*3+k+1,side=k*width*.5;
        const fold=k*k*.004+k*.006*wave*flutter;
        position.setXYZ(index,p.x+side*nx+fold*fall,p.y+fold*flat,p.z+side*nz);
        uv.setY(index,(length-s)/.82);
      }
    }
    if(shadow.visible)shadowPos.needsUpdate=shadowUV.needsUpdate=true;
    position.needsUpdate=uv.needsUpdate=true;
    geo.computeVertexNormals()
  }
  update(-1);
  return {point,update}
}
