import * as T from 'three';
import {group,box,ball,cyl,torus,rod,solid} from './kit.js';

// The wicker basket for the washing, in the corner of the bathroom beside the door: one can hide in
// it, see nook-laundry.js. Baked into the room like the rest of the furniture. `basket` is its middle
// in the coordinates of the room, half its length and width at the rim, and how high that is.
export const basket={x:-.845,z:.82,a:.272,b:.222,h:.45};
const {PI,sin,cos,sign,abs,pow}=Math;
const straw=0xe6bd83,cane=0xcf9a5b,rim=0xdcaa68,linen=0xfff5e2,mint=0x8fd3bd,coral=0xf58377,sky=0x8cc3dd,honey=0xffcb5c,cream=0xfffbef,lilac=0xb9a4dc;
// An oval that is almost a rectangle, narrower at the foot.
export const at=(a,y,out=0)=>{const k=.80+.20*y/basket.h,s=v=>sign(v)*pow(abs(v),.62);return [s(cos(a))*(basket.a*k+out),y,s(sin(a))*(basket.b*k+out)]};
function skin(g,color,pos,idx){
  const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(pos,3));q.setIndex(idx);q.computeVertexNormals();g.add(new T.Mesh(q,new T.MeshLambertMaterial({color})))
}
export function laundry(room){
  const g=group(room,basket.x,0,basket.z),n=30,rows=8,step=(basket.h-.035)/rows;
  // Over and under: every second plait stands out, in two shades of cane.
  for(const tone of [0,1]){
    const pos=[],idx=[];
    for(let r=0;r<rows;r++)for(let i=0;i<n;i++){
      if((i+r)%2!==tone)continue;const y=.02+r*step,o=pos.length/3;
      for(let v=0;v<=2;v++)for(let u=0;u<=2;u++){const bulge=.011*(tone?1:.55)*(u===1?1:.15)*(v===1?1:.55);pos.push(...at((i+u/2)/n*2*PI,y+step*(.02+.96*v/2),bulge))}
      for(let v=0;v<2;v++)for(let u=0;u<2;u++){const p=o+v*3+u;idx.push(p,p+3,p+1,p+1,p+3,p+4)}
    }
    skin(g,tone?straw:cane,pos,idx)
  }
  // Inside it is dusky.
  {const pos=[],idx=[];for(let v=0;v<=1;v++)for(let i=0;i<=n;i++)pos.push(...at(i/n*2*PI,.02+v*(basket.h-.02),-.012));for(let i=0;i<n;i++)idx.push(i,i+1,i+n+1,i+1,i+n+2,i+n+1);skin(g,0x9c7247,pos,idx)}
  // A plaited rim, a hem of linen over it in waves, two handles.
  for(let i=0;i<n;i++){const p=at(i/n*2*PI,basket.h,.004),q=at((i+1.35)/n*2*PI,basket.h+(i%2?.010:-.004),.004);rod(g,i%2?rim:straw,p,q,.0125)}
  {const pos=[],idx=[],m=60;for(let v=0;v<=2;v++)for(let i=0;i<=m;i++){const a=i/m*2*PI;pos.push(...at(a,v===2?basket.h-.004:v?basket.h-.030:basket.h-.085-.018*abs(sin(a*7)),v===2?.012:v?.024:.021))}for(let v=0;v<2;v++)for(let i=0;i<m;i++){const p=v*(m+1)+i;idx.push(p,p+m+1,p+1,p+1,p+m+1,p+m+2)}skin(g,linen,pos,idx)}
  for(const s of [-1,1]){const h=torus(g,rim,s*(basket.a+.012),basket.h-.05,0,.052,.010);h.rotation.y=PI/2}
  // A paw is sewn on the hem, to the room.
  const paw=group(g,0,basket.h-.048,-(basket.b+.026));ball(paw,coral,0,-.006,0,.017,.013,.004);for(const [x,y] of [[-.018,.010],[-.007,.018],[.007,.018],[.018,.010]])ball(paw,coral,x,y,0,.006,.0075,.004);
  heap(g);
  solid(room,basket.x,basket.z,2*basket.a+.03,2*basket.b+.03,.46)
}
// What waits for the wash: everything over y .345 sinks and hops with whoever digs in it.
function heap(room){
  const g=group(room);g.scale.set(.80,1,.78);
  // A crumpled piece: a flat cushion with folds that run round it.
  const rag=(color,x,y,z,a,b,d,turn,seed)=>{
    const q=new T.SphereGeometry(1,20,11),p=q.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=p.getX(i),v=p.getY(i),w=p.getZ(i),r=Math.atan2(w,u),far=Math.hypot(u,w);
      const fold=.16*sin(r*5+seed+far*4)+.10*sin(r*9-seed*2)+.09*sin(u*7+w*5+seed);
      p.setXYZ(i,(u+fold*.28*u)*a,(v*(v<0?.6:1)+fold*far*.9)*b,(w+fold*.28*w)*d)
    }
    q.computeVertexNormals();const m=new T.Mesh(q,new T.MeshLambertMaterial({color}));m.position.set(x,y,z);m.rotation.set(.12*sin(seed*3),turn,.14*sin(seed*5));g.add(m)
  };
  rag(cream,.08,.420,-.07,.165,.060,.120,-.3,1.1);rag(sky,-.13,.425,.02,.125,.062,.150,.4,2.3);rag(mint,.14,.440,.08,.115,.058,.100,.7,3.7);rag(lilac,-.13,.455,-.09,.095,.050,.080,.2,4.9);
  rag(coral,.01,.475,.04,.125,.050,.095,-.6,6.2);rag(cream,.03,.440,.14,.150,.050,.060,.1,7.4);rag(honey,.13,.470,-.06,.080,.044,.075,1.1,8.6);
  // A striped sock has nearly got away.
  const s=group(room,.105,0,-(basket.b+.030));for(let i=0;i<6;i++)box(s,i%2?cream:coral,0,.455-.021*i,.004*(i<1?6:0),.050,.022,.018,.006);
  box(s,coral,0,.466,.028,.050,.016,.060,.006);ball(s,cream,.0,.322,-.006,.027,.024,.014);ball(s,coral,.028,.312,-.006,.034,.021,.014);
}
