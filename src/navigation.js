import {roomAt} from './world.js';
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const radius=.252,step=.11,cols=124,rows=116,size=cols*rows;
export function navigation(blocks){

  for(const b of blocks){
    // Keep the low sofa seat accessible and give its back a separate collider.
    if(b.id==='lounge'&&b.h===1.217){
      b.h=.558;blocks.push({...b,x0:b.x1-.296,h:1.22});
    }
  }
  function valid(x,z,R){
    if(!roomAt(x,z))return false;
    for(const b of blocks)if(x>b.x0-R&&x<b.x1+R&&z>b.z0-R&&z<b.z1+R)return false;
    return true;
  }
  // The nearest place where one can stand, round and round from here. Never on the other side of a wall far away.
  function free(p,x,z){
    p.x=x;p.z=z;
    // First of all where a way leads on, not into the gap behind a cupboard.
    for(const R of [.305,radius+.001])for(let i=0;i<420;i++){const l=i*.004,u=x+Math.sin(i*2.4)*l,v=z+Math.cos(i*2.4)*l;if(valid(u,v,R)){p.x=u;p.z=v;return}}
  }
  function move(p,dx,dz){
    const ox=p.x,oz=p.z;
    // Resolve each axis separately so the puppy can slide along cabinets.
    if(dx){
      p.x+=dx;
      for(const b of blocks)if(b.h>p.y+.046&&p.x>b.x0-radius&&p.x<b.x1+radius&&p.z>b.z0-radius+.00001&&p.z<b.z1+radius-.00001)
        p.x=dx>0?b.x0-radius:b.x1+radius
    }
    if(dz){
      p.z+=dz;
      for(const b of blocks)if(b.h>p.y+.046&&p.z>b.z0-radius&&p.z<b.z1+radius&&p.x>b.x0-radius+.00001&&p.x<b.x1+radius-.00001)
        p.z=dz>0?b.z0-radius:b.z1+radius
    }
    // He was inside something already, for instance let down a hair's breadth too near a wardrobe: that would put him
    // out on its far side, and from there through the next wall, out of the flat.
    if(Math.abs(p.x-ox)>Math.abs(dx)+.2||Math.abs(p.z-oz)>Math.abs(dz)+.2)free(p,ox,oz);
    let floor=.018;
    for(const b of blocks)if(p.x>b.x0-radius+.0001&&p.x<b.x1+radius-.0001&&p.z>b.z0-radius+.0001&&p.z<b.z1+radius-.0001&&b.h<=p.y+.05)
      floor=Math.max(floor,b.h+.01);
    return floor;
  }
  function cameraSpace(p,dx,dz,dist,height,tilt=0){
    const margin=.123;
    for(const b of blocks){
      if(b.h<height-.12)continue;
      let x0=(b.x0-margin-p.x)/(dx||.000001),x1=(b.x1+margin-p.x)/(dx||.000001),
        z0=(b.z0-margin-p.z)/(dz||.000001),z1=(b.z1+margin-p.z)/(dz||.000001);
      const t=Math.max(Math.min(x0,x1),Math.min(z0,z1)),end=Math.min(Math.max(x0,x1),Math.max(z0,z1));
      const slope=b.id==="kitchen"?.45+Math.min(0,tilt)*.43:.45;
      if(t<=end&&end>0&&t<dist && (b.wall||height+Math.max(0,t)*slope<b.h+.21)) dist=Math.max(.026,t);
    }
    return dist
  }
  // A small grid is reused for map navigation and the scent trail. Unwalkable corners
  // are never cut. This keeps all auto-runs on the same floor as manual movement.
  const nodes=new Array(size),parent=new Int16Array(size),queue=new Int16Array(size);
  for(let i=0;i<size;i++){
    const x=(i%cols)*step-2.9,z=Math.floor(i/cols)*step-7;
    if(valid(x,z,.305))nodes[i]={x,z};
  }
  function closest(p){
    let best=Infinity,idx=-1;
    for(let i=0;i<size;i++)if(nodes[i]){
      const dx=nodes[i].x-p.x,dz=nodes[i].z-p.z,v=dx*dx+dz*dz;
      if(v<best){best=v;idx=i}
    }
    return idx
  }
  function clear(p,q){
    const n=Math.ceil(Math.hypot(p.x-q.x,p.z-q.z)/.047);
    for(let i=1;i<n;i++)if(!valid(p.x+(q.x-p.x)*i/n,p.z+(q.z-p.z)*i/n,.299))return false;
    return true
  }
  function path(p,goals){
    if(!goals.length)return [];
    const keys=goals.map(closest),start=closest(p);
    let k=0,end=1;parent.fill(-1);parent[start]=start;queue[0]=start;
    while(k<end){
      const i=queue[k++];
      if(keys.includes(i)){
        const seq=[nodes[i]];
        for(let j=i;j!==start;){j=parent[j];seq.push(nodes[j])}
        if(Math.hypot(seq[seq.length-1].x-p.x,seq[seq.length-1].z-p.z)<.13)seq.pop();
        let at=p,out=[];
        while(seq.length){
          let j=0;
          while(j<seq.length-1&&!clear(at,seq[j]))j++;
          at=seq[j];out.push(at);seq.length=j
        }
        return out.length?out:[nodes[i]];
      }
      for(const j of [i-1,i+1,i-cols,i+cols]){
        if(nodes[j]&&parent[j]===-1){queue[end++]=j;parent[j]=i}
      }
    }
    return []
  }
  return {valid,move,path,clear,cameraSpace};
}
