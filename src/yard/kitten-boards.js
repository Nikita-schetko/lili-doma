import * as T from 'three';
import {sculpt} from './items.js';
import {floorY} from './layout.js';

// A few old boards lean on the back wall of the bicycle shed, one of them blue: the best
// house in the world for somebody very small. Open towards the path, dark inside.
// One mesh; its shade on the grass is part of it.
const {sin,cos,atan2,hypot,abs,max,min,PI}=Math;
const rgb=c=>new T.Color(c);
const WALL=12.5,FOOT=13.03,TOP=.66;
const planks=[
  // x, width, length more or less, turn, lift of the foot, colour
  [-9.505,.165,0,.035,0,0xdda868],[-9.69,.18,.10,-.03,.004,0xc98d54],[-9.875,.17,-.05,.012,0,0x58b6b4],[-10.055,.18,.05,.05,.004,0xe2ba80],[-10.235,.165,-.10,-.05,0,0xc08650]];

export function shingle(season){
  const winter=season==='winter',m=sculpt(),snow=rgb(0xf4f9ff),blue=rgb(0xa9cdf8),night=rgb(0x1c1418);
  const dz=WALL+.035-FOOT,long=hypot(TOP,dz),lean=atan2(TOP,-dz);
  planks.forEach(([x,w,more,turn,up,color],n)=>{
    const L=long+more,g=new T.BoxGeometry(w,.026,L,2,1,6),p=g.attributes.position;
    // Not one of them is straight, and the ends are chewed.
    for(let i=0;i<p.count;i++){const z=p.getZ(i)/L,o=p.getX(i);p.setY(i,p.getY(i)+.012*sin(z*3+n*2)+.004*sin(o*40+n));if(abs(z)>.49)p.setZ(i,p.getZ(i)+.014*sin(o*61+n*5));p.setX(i,o+.005*sin(z*11+n))}
    g.computeVertexNormals();
    // Local +z is the upper end.
    g.rotateY(turn);g.translate(0,0,L/2);g.rotateX(-lean);g.rotateY(PI);g.translate(x,floorY+up+.014,FOOT);
    const base=rgb(color),dark=base.clone().multiplyScalar(.62),worn=rgb(0xc9a27a);
    m.add(g,color,(q,o,c)=>{
      const under=o.y<-.05,along=(q.y-floorY)/TOP,grain=.5+.5*sin((q.x-x)*150+3*sin(along*5+n));
      c.copy(base).lerp(dark,.34*grain);if(n===2)c.lerp(worn,.75*max(0,sin(along*23+q.x*60)-.55));
      // Damp and mossy at the foot; night on the inner side.
      if(under)c.lerp(night,.90);else{if(along<.2&&!winter)c.lerp(rgb(0x6f8f45),.5*(1-along/.2));if(winter&&o.y>.2){const k=max(0,min(1,(along+.13*sin(q.x*31+n)+.10*sin(along*17+n*3)-.34)/.14));c.lerp(rgb(snow).lerp(blue,.25*grain*(1-along)),k)}}
    },winter?.10:.2)
  });
  // The far end is shut by a short one, the wall behind and the ground are only dark.
  const shut=new T.BoxGeometry(.024,.60,.50,1,2,2);shut.translate(-10.27,floorY+.28,12.76);
  const sp=shut.attributes.position;for(let i=0;i<sp.count;i++){const y=sp.getY(i)-floorY,z=sp.getZ(i);if(y>.1)sp.setZ(i,min(z,FOOT-.03-(y/TOP)*(FOOT-WALL-.04)))}
  m.add(shut,0xa87646,(q,o,c)=>{if(o.x>.3)c.copy(night);else c.lerp(rgb(0x6b4526),.4*(.5+.5*sin(q.z*90)))},.15);
  const back=new T.PlaneGeometry(.86,.56,1,2);back.translate(-9.86,floorY+.28,WALL+.012);
  const bp=back.attributes.position;m.add(back,0x1c1418,(q,o,c)=>{c.lerp(rgb(0x3a2620),max(0,(q.x+9.75)/.35))},0);
  // Dry leaves inside, or a dry spot in the snow: her bed.
  for(let i=0;i<10;i++){const a=i*2.4,r=.035+.012*(i%5)*1.4,g=new T.CircleGeometry(.034+.009*(i%3),5).scale(1,.62,1).rotateX(-PI/2+.35*sin(i*3)).rotateY(a).translate(-9.70+cos(a)*r*2.2,floorY+.012+.004*(i%4),12.72+sin(a)*r*1.4);
    m.add(g,[0xd9a13c,0xb5702c,0xe0b95a,0x9a5a2a][i%4],(q,o,c)=>{c.multiplyScalar(.55)},.1)}
  if(winter)for(let i=0;i<5;i++)m.oval(0xf4f9ff,-10.28+.19*i,floorY+.012,FOOT+.055+.02*sin(i*4),.125,.045+.012*sin(i*3),.075,8,4,(q,o,c)=>{c.lerp(blue,max(0,.35-o.y*.5))});
  const solid=m.parts.reduce((s,g)=>s+(g.index?g.attributes.position.count:g.attributes.position.count),0);
  // The shade: three soft strips, dark at the boards and nothing at the edge.
  const pos=[],alpha=[],idx=[];const cols=8;
  for(let i=0;i<=cols;i++){const u=i/cols,x=-10.42+u*1.20,e=sin(PI*min(1,max(0,u)))**.6;[[12.52,.50],[12.98,.62],[13.12,.34],[13.30,0]].forEach(([z,a])=>{pos.push(x,floorY+.0065,z);alpha.push(a*e)})}
  for(let i=0;i<cols;i++)for(let j=0;j<3;j++){const a=i*4+j,b=a+4;idx.push(a,a+1,b,b,a+1,b+1)}
  const shade=new T.BufferGeometry();shade.setAttribute('position',new T.Float32BufferAttribute(pos,3));shade.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));shade.setIndex(idx);shade.computeVertexNormals();
  m.add(shade,winter?0x4a5c8c:0x24301c,null,0);
  const g=m.merge(),rgbs=g.attributes.color,all=new Uint8Array(rgbs.count*4);
  for(let i=0;i<rgbs.count;i++){all[i*4]=rgbs.array[i*3];all[i*4+1]=rgbs.array[i*3+1];all[i*4+2]=rgbs.array[i*3+2];all[i*4+3]=i<solid?255:255*alpha[i-solid]}
  g.setAttribute('color',new T.BufferAttribute(all,4,true));
  g.translate(-.15,0,0);
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,transparent:true}));
  mesh.name='Boards';mesh.castShadow=false;mesh.renderOrder=2;mesh.matrixAutoUpdate=false;mesh.updateMatrix();return mesh
}
