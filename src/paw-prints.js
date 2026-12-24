import * as T from 'three';
import {firm} from './kit.js';

// The prints that dirty paws leave, in the yard and in the flat: one mesh, one draw call, and none
// while the floor is clean. Flat pictures of a paw, each with a place, an age and a strength; the
// little twinkles in which they vanish and the crumbs of mud that fly off her paws are cards in the
// same mesh. The list knows nothing of polygons (makeTrack), so Node can walk over it.
const {PI,sin,cos,abs,min,max,hypot,floor}=Math;
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};

// ---- The list. `most` prints, the oldest one makes room. `life` seconds, then it dries up.
export function makeTrack({most=40,life=Infinity,fade=6}={}){
  const list=[],news=[];let sweep=0,next=0,queue=false;
  const gone=(p,kind)=>{if(!p.end){p.end=1e-4;p.kind=kind}};
  return {list,news,get size(){return list.length},get sweeping(){return queue},
    add(x,y,z,a,strength=1,flip=false){
      // The first one of a long chain fades away as the last one comes.
      let n=0;for(const p of list)if(!p.end)n++;
      if(n>=most)for(const p of list)if(!p.end){gone(p,'dry');break}
      list.push({x,y,z,a,k:strength,flip,age:0,end:0,kind:''})
    },
    // Somebody's feet or a mop of fur: what lies under them is gone.
    wipe(x,z,r=.15,old=1.6){let n=0;for(const p of list)if(!p.end&&p.age>old&&abs(p.x-x)<r&&abs(p.z-z)<r&&hypot(p.x-x,p.z-z)<r){gone(p,'wiped');n++}return n},
    // All of them, one after another, from the last one back to the first.
    vanish(){queue=true;next=0;let n=0;for(const p of list)if(!p.end)n++;sweep=max(.07,min(.19,5.5/max(1,n)))},
    clear(){list.length=news.length=0;queue=false},
    tick(dt){
      news.length=0;
      if(queue&&(next-=dt)<=0){
        next=sweep;let last=null;for(const p of list)if(!p.end)last=p;
        if(last){gone(last,'star');news.push(last)}else queue=false
      }
      for(let i=0;i<list.length;){
        const p=list[i];p.age+=dt;
        if(!p.end&&p.age>life)gone(p,'dry');
        if(p.end&&(p.end+=dt)>(p.kind==='dry'?fade:p.kind==='star'?.8:.5))list.splice(i,1);else i++
      }
    }}
}
// Which paw has just come down, and where. `most` metres between two prints of the same paw.
export function makeSteps(){
  const up=[false,false,false,false],at=[0,1,2,3].map(()=>({x:1e6,z:1e6}));
  return (feet,x,z,heading,put,all=false)=>{
    const c=cos(heading),s=sin(heading);
    // Only the forelegs: the hind paws of a dog step into their prints, and so it is a neat chain.
    // In a gallop they are far apart, there all four count.
    for(let i=all?0:2;i<4;i++){
      const f=feet[i];
      if(f.y>.044)up[i]=true;
      else if(up[i]&&f.y<.037){
        up[i]=false;const X=x+c*f.x+s*f.z,Z=z-s*f.x+c*f.z;
        if(hypot(X-at[i].x,Z-at[i].z)>.16){at[i].x=X;at[i].z=Z;put(X,Z,heading+(i%2?-.10:.10),i%2===0)}
      }
    }
  }
}

// ---- The picture
function atlas(){
  const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');
  // Toes of a paw, a little uneven, thin in the middle of the pads where the floor shines through.
  const pad=(x,y,rx,ry,a)=>{
    g.save();g.translate(x,y);g.rotate(a);g.scale(rx,ry);
    const q=g.createRadialGradient(-.1,.1,0,0,0,1);q.addColorStop(0,'rgba(255,255,255,.80)');q.addColorStop(.62,'rgba(255,255,255,.92)');q.addColorStop(.86,'rgba(255,255,255,1)');q.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=q;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore()
  };
  for(let v=0;v<2;v++){
    const o=v*128,j=v?1.5:-1.5;
    pad(o+27,57+j,13,19,-.42);pad(o+50,33-j,13.5,20,-.12);pad(o+79,34+j,13.5,20,.14);pad(o+101,59-j,12.5,18.5,.44);
    pad(o+64,85,27,22,0);pad(o+48,96,15,13,.4);pad(o+81,96,15,13,-.4);pad(o+64,74,17,16,0);
    // What has dripped beside it.
    g.fillStyle='rgba(255,255,255,.85)';for(const [x,y,r] of v?[[14,98,3.4],[112,28,2.6],[20,24,2]]:[[113,102,3],[10,34,2.4],[106,18,2]]){g.beginPath();g.arc(o+x,y,r,0,7);g.fill()}
  }
  // A twinkle.
  g.save();g.translate(320,64);for(const [l,w] of [[58,9],[30,7]]){const n=l>40?0:PI/4;for(let i=0;i<4;i++){g.save();g.rotate(n+i*PI/2);const q=g.createLinearGradient(0,0,0,-l);q.addColorStop(0,'#fff');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.beginPath();g.moveTo(-w,0);g.quadraticCurveTo(-1,-w,0,-l);g.quadraticCurveTo(1,-w,w,0);g.fill();g.restore()}}
  const h=g.createRadialGradient(0,0,0,0,0,22);h.addColorStop(0,'#fff');h.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=h;g.fillRect(-22,-22,44,44);g.restore();
  // A crumb of mud: round, light from above.
  const d=g.createRadialGradient(444,52,3,448,60,40);d.addColorStop(0,'#fff');d.addColorStop(.5,'#d8d8d8');d.addColorStop(.92,'#8c8c8c');d.addColorStop(1,'rgba(120,120,120,0)');g.fillStyle=d;g.beginPath();g.arc(448,62,40,0,7);g.fill();
  const map=new T.CanvasTexture(firm(c));map.colorSpace=T.NoColorSpace;map.minFilter=T.LinearFilter;map.generateMipmaps=false;return map
}
const cells={paw:[0,.25],paw2:[.25,.5],star:[.5,.75],bit:[.75,1]};
// `lift`: how far above the paws' floor it lies, `shade` darkens the tone in this scene.
export function makePrints({most=40,bits=26,lift=.0065,size=1}={}){
  const MAX=2*most+bits+24,g=new T.BufferGeometry(),P=new Float32Array(MAX*12),U=new Float32Array(MAX*8),C=new Uint8Array(MAX*16),I=new Uint16Array(MAX*6);
  for(let i=0;i<MAX;i++){const v=i*4;I.set([v,v+1,v+2,v+2,v+3,v],i*6)}
  const attribute=(a,n,byte)=>{const b=new T.BufferAttribute(a,n,byte);b.setUsage(T.DynamicDrawUsage);return b};
  const xyz=attribute(P,3),uv=attribute(U,2),tint=attribute(C,4,true);
  g.setAttribute('position',xyz);g.setAttribute('uv',uv);g.setAttribute('color',tint);g.setIndex(new T.BufferAttribute(I,1));g.setDrawRange(0,0);
  const map=typeof document==='undefined'?null:atlas();
  const material=new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});material.forceSinglePass=true;
  const mesh=new T.Mesh(g,material);mesh.name='Paw prints';mesh.frustumCulled=false;mesh.renderOrder=2;mesh.visible=false;mesh.matrixAutoUpdate=false;
  const specks=[],stars=[];for(let i=0;i<bits;i++)specks.push({age:9,life:1,x:0,y:0,z:0,vx:0,vy:0,vz:0,r:0,g:0});for(let i=0;i<24;i++)stars.push({age:9,life:1,x:0,y:0,z:0,r:0,wait:0});
  let used=0,at=0,sat=0,drawn=0;const right=new T.Vector3(),up=new T.Vector3(),wet=new T.Color(),dry=new T.Color(),glow=new T.Color(0xfff2b0),crumb=new T.Color();let snow=null;
  function tones(winter){
    if(snow===winter)return;snow=winter;
    wet.setHex(winter?0x6d655f:0x5a3a22);dry.setHex(winter?0x8e8a88:0x8a6544);crumb.setHex(winter?0xf4f8ff:0x5c3b23)
  }
  const color=new T.Color();
  function vertex(i,x,y,z,u,v,c,a){const p=i*3,q=i*2,k=i*4;P[p]=x;P[p+1]=y;P[p+2]=z;U[q]=u;U[q+1]=v;C[k]=min(255,c.r*255);C[k+1]=min(255,c.g*255);C[k+2]=min(255,c.b*255);C[k+3]=max(0,min(1,a))*255}
  function flat(cell,x,y,z,w,l,ang,c,a){
    if(used>=MAX||a<.01)return;
    const [u0,u1]=cells[cell],i=used++*4,s=sin(ang),k=cos(ang),put=(n,p,q,U0,V0)=>vertex(i+n,x-k*p+s*q,y,z+s*p+k*q,U0,V0,c,a);
    put(0,-w/2,-l/2,u0,0);put(1,w/2,-l/2,u1,0);put(2,w/2,l/2,u1,1);put(3,-w/2,l/2,u0,1)
  }
  function card(cell,x,y,z,r,c,a,lean=0){
    if(used>=MAX||a<.01)return;
    const [u0,u1]=cells[cell],i=used++*4,s=sin(lean)*r,k=cos(lean)*r;
    const put=(n,p,q,U0,V0)=>{const X=p*k-q*s,Y=p*s+q*k;vertex(i+n,x+right.x*X+up.x*Y,y+right.y*X+up.y*Y,z+right.z*X+up.z*Y,U0,V0,c,a)};
    put(0,-1,-1,u0,0);put(1,1,-1,u1,0);put(2,1,1,u1,1);put(3,-1,1,u0,1)
  }
  return {root:mesh,tones,
    // A crumb of mud, or of snow, that flies and falls down again.
    speck(x,y,z,vx,vy,vz,r=.008,life=.8,ground=.02){const q=specks[at=(at+1)%bits];Object.assign(q,{age:0,life,x,y,z,vx,vy,vz,r,g:ground})},
    twinkle(x,y,z,r=.05,wait=0,life=.7){const q=stars[sat=(sat+1)%stars.length];Object.assign(q,{age:0,life,x,y,z,r,wait})},
    clear(){for(const q of specks)q.age=9;for(const q of stars)q.age=9;mesh.visible=false},
    draw(track,dt,camera){
      used=0;const e=camera.matrixWorld.elements;right.set(e[0],e[1],e[2]);up.set(e[4],e[5],e[6]);
      // Side by side in one picture: the older a print the drier it is.
      if(track)for(const p of track.list){
        const wiped=p.kind==='wiped',star=p.kind==='star',u=p.end?p.end/(wiped?.5:star?.8:6):0,come=smooth(p.age/.12);
        color.copy(wet).lerp(dry,smooth(p.age/26));
        const a=p.k*.92*come*(p.end?star?1-smooth(u*2.6):1-smooth(u):1),grow=wiped?1+.35*smooth(u):1;
        flat(p.flip?'paw2':'paw',p.x,p.y+lift,p.z,.098*size*grow,.106*size*grow,p.a,color,a);
        if(star){const h=sin(PI*min(1,u*1.05));card('star',p.x,p.y+.05+.10*u,p.z,.125*h,glow,h,.5*u);card('star',p.x+.05*cos(p.x*50),p.y+.03+.16*u,p.z+.05*sin(p.x*50),.065*h,glow,h*.9,-u)}
      }
      for(const q of specks)if(q.age<q.life){
        q.age+=dt;q.vy-=7.5*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;
        if(q.y<q.g+q.r*.5){q.y=q.g+q.r*.5;q.vx*=.5;q.vz*=.5;q.vy=0}
        card('bit',q.x,q.y,q.z,q.r,crumb,1-smooth((q.age/q.life-.7)/.3))
      }
      for(const q of stars)if(q.age<q.life){
        if(q.wait>0){q.wait-=dt;continue}
        q.age+=dt;const u=q.age/q.life,h=sin(PI*min(1,u));card('star',q.x,q.y+.10*u,q.z,q.r*h,glow,h,.8*u)
      }
      const on=used>0;if(mesh.visible!==on)mesh.visible=on;
      if(on||drawn){g.setDrawRange(0,used*6);xyz.needsUpdate=uv.needsUpdate=tint.needsUpdate=true}
      drawn=used;return used
    },
    dispose(){g.dispose();if(map)map.dispose();material.dispose()}}
}
