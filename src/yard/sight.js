import {house,front} from './layout.js';

// What is worth drawing. Everything that stands still hangs together in a few big meshes, each as
// wide as the world, and the card worked through all of them although most stood behind the house.
// So each is known here as a rough chart of squares, and yard-stage.js draws it only if one of its
// squares lies in the picture and not behind a wall. Nothing that one could see is ever left out: a
// square counts as hidden only if all of it lies behind ONE block of the house, and the shadow of a
// block has no holes. No three and no page in here, a test plays it in Node: tests/yard-sight.mjs.
const {min,max,floor}=Math,step=3,row=66,edge=row*step/2;
const {long,short}=house,{arch}=front;
// The blocks of the house, a little thinner than they are. The passage to the street stays open.
const thin=.3,blocks=[[long.x0,long.x1,long.z0,long.z1],[long.x0,arch.x0,short.z0,short.z1],[arch.x1,short.x1,short.z0,short.z1]];
// Lower than every roof. From up there, or for what is higher, no wall counts.
export const roof=17;

// Six numbers for every square with something in it: from and to along x, y and z. `p` are the
// places in the world, `idx` says which three make a triangle. A big one, like a lawn, lies in all
// the squares between its corners. Leaves in the wind need a little more room.
const box=new Float32Array(row*row*6),place=v=>max(0,min(row-1,floor((v+edge)/step)));
export function chart(p,idx,slack=.15){
  for(let i=0;i<box.length;i+=2){box[i]=1e9;box[i+1]=-1e9}
  const at=i=>idx?idx[i]*3:i*3,count=idx?idx.length:p.length/3;
  for(let i=0;i<count;i+=3){
    const a=at(i),b=at(i+1),c=at(i+2),x0=min(p[a],p[b],p[c]),x1=max(p[a],p[b],p[c]),z0=min(p[a+2],p[b+2],p[c+2]),z1=max(p[a+2],p[b+2],p[c+2]),y0=min(p[a+1],p[b+1],p[c+1]),y1=max(p[a+1],p[b+1],p[c+1]);
    const i0=place(x0),i1=place(x1),j0=place(z0),j1=place(z1);
    for(let j=j0;j<=j1;j++)for(let k=i0;k<=i1;k++){
      // What reaches over the border lies in this square up to the border.
      const o=(j*row+k)*6,l=k>i0?k*step-edge:x0,r=k<i1?(k+1)*step-edge:x1,n=j>j0?j*step-edge:z0,f=j<j1?(j+1)*step-edge:z1;
      if(l<box[o])box[o]=l;if(r>box[o+1])box[o+1]=r;if(y0<box[o+2])box[o+2]=y0;if(y1>box[o+3])box[o+3]=y1;if(n<box[o+4])box[o+4]=n;if(f>box[o+5])box[o+5]=f
    }
  }
  let n=0;for(let o=0;o<box.length;o+=6)if(box[o]<1e9)n++;
  const squares=new Float32Array(n*6);n=0;
  for(let o=0;o<box.length;o+=6)if(box[o]<1e9)for(let k=0;k<6;k++)squares[n++]=box[o+k]+(k&1?slack:-slack);
  return squares
}

export function makeSight(){
  const planes=new Float32Array(16),open=blocks.map(()=>false);let ex=0,ey=0,ez=0;
  // `e`: the matrix that turns the world into the picture. Its left, right, lower and upper edge.
  function look(e,eye){
    for(let i=0;i<16;i++)planes[i]=e[(i&3)*4+3]+(i&4?-1:1)*e[(i&3)*4+(i>>3)];
    ex=eye.x;ey=eye.y;ez=eye.z;
    // In the doorway the lens itself may be inside a block.
    blocks.forEach(([x0,x1,z0,z1],i)=>{open[i]=ey<roof&&!(ex>x0&&ex<x1&&ez>z0&&ez<z1)})
  }
  function pictured(c,o){
    for(let i=0;i<16;i+=4){const a=planes[i],b=planes[i+1],d=planes[i+2];if(a*c[a>0?o+1:o]+b*c[b>0?o+3:o+2]+d*c[d>0?o+5:o+4]+planes[i+3]<0)return false}
    return true
  }
  // Does the straight way from the lens to (x,z) lead through this block?
  function through(b,x,z){
    const u=1/(x-ex||1e-9),v=1/(z-ez||1e-9),a=(b[0]+thin-ex)*u,c=(b[1]-thin-ex)*u,d=(b[2]+thin-ez)*v,f=(b[3]-thin-ez)*v;
    return max(0,min(a,c),min(d,f))<min(1,max(a,c),max(d,f))
  }
  function shown(c,o){
    if(!pictured(c,o))return false;
    if(c[o+3]<roof)for(let i=0;i<blocks.length;i++){const b=blocks[i];if(open[i]&&through(b,c[o],c[o+4])&&through(b,c[o+1],c[o+4])&&through(b,c[o],c[o+5])&&through(b,c[o+1],c[o+5]))return false}
    return true
  }
  // `q.at` remembers the last square that was seen: mostly it still is.
  function sees(q){
    const c=q.squares;if(shown(c,q.at))return true;
    for(let o=0;o<c.length;o+=6)if(shown(c,o)){q.at=o;return true}
    return false
  }
  return {look,sees,shown}
}
