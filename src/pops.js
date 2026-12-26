import * as T from 'three';

// One atlas and one draw call for notes, bubbles, hearts and ribbons.
function icons(){
  const c=document.createElement('canvas');c.width=512;c.height=128;
  const g=c.getContext('2d');
  const fill=()=>{g.stroke();g.fill()};
  g.lineWidth=6;g.lineJoin='round';g.strokeStyle='#fff4cc';g.fillStyle='#fff';
  g.beginPath();g.moveTo(40,91);g.lineTo(40,29);g.lineTo(106,14);g.lineTo(106,80);
  g.bezierCurveTo(106,103,67,108,66,89);g.bezierCurveTo(66,78,77,68,91,68);
  g.lineTo(91,41);g.lineTo(55,49);g.lineTo(55,95);
  g.bezierCurveTo(55,117,10,124,11,103);g.bezierCurveTo(11,88,29,83,40,85);g.closePath();fill();
  g.save();g.translate(128,0);
  const grad=g.createRadialGradient(58,52,2,64,64,54);
  for(const [o,col] of [[0,'#fff0'],[.7,'#deffff40'],[.89,'#ffd1f5af'],[1,'#95feffde']])grad.addColorStop(o,col);
  g.fillStyle=grad;g.strokeStyle='#ffffffbc';g.lineWidth=4;
  g.beginPath();g.arc(64,64,53,0,2*Math.PI);fill();
  g.fillStyle='white';g.beginPath();g.ellipse(39,32,12,6,-.65,0,Math.PI*2);g.fill();
  g.beginPath();g.arc(48,48,4,0,2*Math.PI);g.fill();g.restore();
  g.translate(256,0);g.beginPath();g.moveTo(64,113);
  g.bezierCurveTo(-42,43,36,-19,64,33);g.bezierCurveTo(93,-19,170,43,64,113);fill();
  g.translate(128,0);g.beginPath();g.moveTo(19,25);g.quadraticCurveTo(34,69,71,37);
  g.quadraticCurveTo(103,11,116,69);g.lineTo(99,105);g.quadraticCurveTo(86,62,54,88);
  g.quadraticCurveTo(22,109,7,62);g.closePath();fill();
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
}

export function pops(world){
  const n=13,g=new T.BufferGeometry(),data=new Float32Array(n*12),
    uv=new Float32Array(n*8),rgb=new Float32Array(n*12),indices=[];
  for(let i=0;i<n;i++){
    const a=i*4;indices.push(a,a+1,a+2,a+2,a+1,a+3);
  }
  g.setIndex(indices);g.setAttribute('position',new T.BufferAttribute(data,3));
  g.setAttribute('color',new T.BufferAttribute(rgb,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));
  const m=new T.Mesh(g,new T.MeshBasicMaterial({map:icons(),vertexColors:true,depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true}));
  m.material.forceSinglePass=true;m.visible=false;m.frustumCulled=false;m.renderOrder=6;
  world.scene.add(m);
  const center=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3();
  const colours=[0xff4c6a,0x35bfcd,0xffae30,0xb16be9];
  let age=0,style=0,duration=0;
  function play(id,p,y){
    age=0;m.visible=true;style=id;duration=id===0?2.25:1.44;
    center.set(p.x,y,p.z);
    for(let i=0;i<n;i++){
      const tint=new T.Color(id===1?0xffffff:id===2?[0xf83261,0xffbea6,0xff669f][i%3]:colours[i%4]);
      for(let j=0;j<4;j++){
        const k=i*4+j;
        uv[k*2]=.25*(id+(j%2?.989:.011));uv[k*2+1]=j>1?.989:.011;
        tint.toArray(rgb,k*3);
      }
    }
    g.attributes.color.needsUpdate=g.attributes.uv.needsUpdate=true;
  }
  function tick(dt){
    if(!m.visible)return;
    age+=dt;if(age>=duration){m.visible=false;return}
    right.setFromMatrixColumn(world.camera.matrixWorld,0);
    up.setFromMatrixColumn(world.camera.matrixWorld,1);
    for(let i=0;i<n;i++){
      const delay=i/n*(style===0?.62:.36);
      const t=Math.min(1,Math.max(0,(age/duration-delay)/(style===0?.38:.64)));
      const a=i*2.4+t*.42,w=(style===0?.93:.64)*Math.sqrt(t),scale=(i%4*.013+.068)*Math.sin(Math.PI*t)**.48;
      const h=style===3?2.4*t-1.9*t*t:(.87+.1*(i%4))*t;
      const x=center.x+Math.cos(a)*w,y=center.y+h,z=center.z+Math.sin(a)*w;
      const angle=style===3?t*9:Math.sin(a+t*4)*.38;
      for(let j=0;j<4;j++){
        const k=(i*4+j)*3,u=j%2?scale:-scale,v=j>1?scale:-scale;
        const dx=u*Math.cos(angle)-v*Math.sin(angle),dy=u*Math.sin(angle)+v*Math.cos(angle);
        data[k]=x+right.x*dx+up.x*dy;data[k+1]=y+right.y*dx+up.y*dy;data[k+2]=z+right.z*dx+up.z*dy;
      }
    }
    g.attributes.position.needsUpdate=true;
  }
  return {play,tick,clear(){m.visible=false}};
}
