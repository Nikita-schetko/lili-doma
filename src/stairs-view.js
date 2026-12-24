import * as T from 'three';
import {below} from './stairs-parts.js';

// The same stairwell as a small picture, for the glass of the other entrances: they are shut, and
// one sees them from outside only. Nothing is photographed or painted twice: the shapes of
// stairs-parts.js are drawn from the far end to the near one, in plain colours, by the light of
// the day that comes in and of a lamp somewhere further up.
const {min,max,pow}=Math;
const plain={tiles:0xbf9672,oil:0x79aaa2,lime:0xe2dccb,stone:0xb3a99c,slide:0xa89e92,call:0xd7dbdc,board:0xd9b58b,post:0x5c8fb0,cabin:0xdcae78,digits:0xb35c34,glass:0xc4dada,padded:0x94593f,white:0xffffff};
// `x0`…`y1` is the piece of the glass front that the picture shows, in metres; `lamp` 0…1.
export function stairView(c,w,h,{winter=false,lamp=.3,x0=-1.36,x1=1.36,y0=.12,y1=2.62,eye=[.2,1.5,3.6],front=-.85}={}){
  const all=[],a=new T.Vector3(),b=new T.Vector3(),n=new T.Vector3(),q=new T.Vector3(),m=new T.Matrix3(),tint=new T.Color();
  const flat=p=>{const k=(eye[2]-front)/(eye[2]-min(p[2],front-.02));return [(eye[0]+(p[0]-eye[0])*k-x0)/(x1-x0)*w,(y1-(eye[1]+(p[1]-eye[1])*k))/(y1-y0)*h]};
  function add(points,normal,color,light){
    const o=points[0],away=normal.x*(eye[0]-o[0])+normal.y*(eye[1]-o[1])+normal.z*(eye[2]-o[2]);if(away<=0)return;
    const s=[0,0,0];let far=0;for(const p of points){const l=light(q.set(p[0],p[1],p[2]),normal);for(let i=0;i<3;i++)s[i]+=l[i]/points.length;far+=((p[0]-eye[0])**2+(p[1]-eye[1])**2+(p[2]-eye[2])**2)/points.length}
    tint.set(color);const to=(v,d,l)=>Math.round(255*pow(min(1,v*(d*s[0]+l*s[1]*lamp)),1/2.2));
    all.push([far,'rgb('+[to(tint.r,.66,1),to(tint.g,.8,.76),to(tint.b,.94,.46)].join(',')+')',points.map(flat)])
  }
  const mix=(p,s,t)=>[0,1,2].map(i=>p[0][i]+(p[1][i]-p[0][i])*s+(p[3][i]-p[0][i])*t);
  const forge={
    quad(p,id,{color=0xffffff,light}){
      a.set(p[1][0]-p[0][0],p[1][1]-p[0][1],p[1][2]-p[0][2]);b.set(p[3][0]-p[0][0],p[3][1]-p[0][1],p[3][2]-p[0][2]);n.crossVectors(a,b).normalize();
      const piece=(s0,s1,t0,t1,k)=>add([mix(p,s0,t0),mix(p,s1,t0),mix(p,s1,t1),mix(p,s0,t1)],n,k,light);
      if(id==='tiles'){for(let i=0;i<4;i++)for(let j=0;j<4;j++)piece(i/4,(i+1)/4,j/4,(j+1)/4,(i+j)%2?0xe2ceac:0x9e6244);return 0}
      piece(0,1,0,1,id==='white'?color:plain[id]||color);
      if(id==='post'){piece(.16,.84,.72,.83,0x24445a);piece(.36,.64,.4,.58,0xf3efe2)}
      if(id==='stone')piece(0,1,.9,1,0x8a5b45);
      return 0
    },
    solid(root,part,glow,light){
      root.updateWorldMatrix(true,true);
      root.traverse(o=>{
        if(!o.isMesh)return;const {position:g,normal:k}=o.geometry.attributes,index=o.geometry.index,at=i=>index?index.getX(i):i;m.getNormalMatrix(o.matrixWorld);
        for(let i=0,end=(index||g).count;i<end;i+=3){
          const t=[0,1,2].map(j=>a.fromBufferAttribute(g,at(i+j)).applyMatrix4(o.matrixWorld).toArray());
          n.fromBufferAttribute(k,at(i)).add(b.fromBufferAttribute(k,at(i+1))).add(b.fromBufferAttribute(k,at(i+2))).applyMatrix3(m).normalize();add(t,n,o.material.color,light)
        }
      })
    }
  };
  below(forge,new T.Group(),{winter,front,floor:.066});
  c.fillStyle='#3d4a4c';c.fillRect(0,0,w,h);c.lineWidth=.7;c.lineJoin='round';
  for(const [,color,p] of all.sort((i,j)=>j[0]-i[0])){c.fillStyle=c.strokeStyle=color;c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();c.stroke()}
}
