import * as T from 'three';

const clamp = x => Math.min(1, Math.max(0,x));
const tau = Math.PI * 2;
const circle = Array.from({length:64}, (_,i) => ({
  x:Math.cos(tau*i/64), z:Math.sin(tau*i/64)
}));
const teal = new T.Color(0x0addcd), jade = new T.Color(0x008b96);
const mint = new T.Color(0xa7fff1), white = new T.Color(0xfffdec);
const honey = new T.Color(0xffa323), lemon = new T.Color(0xffe278);

// The trail, both waves and their glints share one transparent draw call.
// All positions are in world space, with the usual depth test against walls.
export function makeChaseFX(scene, reduced=false) {
  const tracks = Array.from({length:reduced?4:8}, () => ({age:1}));
  // 8 paw prints (101 vertices each), 2 rings (320 each), 24 stars (14 each).
  const geometry = new T.BufferGeometry();
  const xyz = new T.BufferAttribute(new Float32Array(2048*3),3);
  const rgba = new T.BufferAttribute(new Uint8Array(2048*4),4,true);
  const index = new T.BufferAttribute(new Uint16Array(3072*3),1);
  for (const buffer of [xyz,rgba,index]) buffer.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',xyz);
  geometry.setAttribute('color',rgba);
  geometry.setIndex(index);
  const material = new T.MeshBasicMaterial({
    vertexColors:true, transparent:true, depthWrite:false, side:T.DoubleSide,forceSinglePass:true
  });
  material.forceSinglePass=true;
  const mesh = new T.Mesh(geometry,material);
  mesh.name='ChaseFX';
  mesh.frustumCulled=false;
  mesh.renderOrder=5;
  mesh.visible=false;
  scene.add(mesh);

  let count=0, used=0;
  function vertex(x,y,z,c,a) {
    xyz.setXYZ(count,x,y,z);
    rgba.setXYZW(count,c.r,c.g,c.b,a);
    return count++;
  }
  function triangle(a,b,c) {
    index.array[used++]=a;
    index.array[used++]=b;
    index.array[used++]=c;
  }
  function quad(a,b,c,d) {
    triangle(a,b,c);
    triangle(c,d,a);
  }

  // A pinched, six-pointed sparkle retains its shape from any camera angle.
  function star(x,y,z,r,tint,alpha) {
    const top=vertex(x,y+r,z,white,alpha);
    const bottom=vertex(x,y-r,z,tint,alpha);
    const first=count;
    for (let i=0;i<4;i++) {
      const {x:u,z:v}=circle[i*16+8], axis=circle[(i+1)*16%64];
      vertex(x+u*r*.20,y+r*.15,z+v*r*.20,white,alpha);
      vertex(x+u*r*.20,y-r*.15,z+v*r*.20,tint,alpha);
      vertex(x+axis.x*r*.76,y,z+axis.z*r*.76,tint,alpha);
    }
    for(let i=0;i<4;i++) {
      const a=first+3*i, b=first+3*((i+1)%4);
      triangle(top,a,b);
      triangle(bottom,b+1,a+1);
      triangle(a,b,a+2);
      triangle(b,b+1,a+2);
      triangle(b+1,a+1,a+2);
      triangle(a+1,a,a+2);
    }
  }

  // Local +Z follows the path. The central pad is wider at the heel.
  function pad(p,x,z,rx,rz,size,alpha,heel=false) {
    const n=heel?16:8;
    const cx=p.x+size*(p.dz*x+p.dx*z), cz=p.z+size*(p.dz*z-p.dx*x);
    const center=vertex(cx,p.y,cz,teal,alpha);
    for(let i=0;i<n;i++) {
      const {x:u,z:v}=circle[i*64/n];
      const h=rx*u*(heel?1-.28*v:1), k=rz*(v+(heel?.21*u*u:0));
      const dx=(p.dz*h+p.dx*k)*size, dz=(p.dz*k-p.dx*h)*size;
      vertex(cx+dx*.78,p.y,cz+dz*.78,jade,alpha);
      vertex(cx+dx,p.y,cz+dz,mint,alpha*.86);
      const a=center+1+i*2,b=center+1+((i+1)%n)*2;
      triangle(center,a,b);
      quad(a,a+1,b+1,b);
    }
  }
  function print(p,fade) {
    const t=p.age/(reduced?.39:.56);
    if(t>=1) return;
    const size=reduced?.96:1.12-.32*t*t;
    const alpha=fade*clamp((1-t)*1.7);
    pad(p,0,-.032,.055,.043,size,alpha,true);
    pad(p,-.061,.016,.017,.022,size,alpha);
    pad(p,.061,.016,.017,.022,size,alpha);
    pad(p,-.023,.049,.018,.025,size,alpha);
    pad(p,.023,.049,.018,.025,size,alpha);
    if(!reduced) {
      const reach=p.side*(.091+.071*t);
      const rise=.035+t*(.25+.07*p.twinkle);
      star(p.x+p.dz*reach,p.y+rise,p.z-p.dx*reach,
        (.032+.022*p.twinkle)*Math.sin(Math.PI*t),mint,alpha);
    }
  }

  let previous=0, next=0, remaining=0, lastX=0, lastY=0, lastZ=0;
  function clearTrail() {
    for(const p of tracks) p.age=1;
    previous=next=remaining=0;
  }
  function trail(dt,cat,dash) {
    const dx=cat.x-lastX, dz=cat.z-lastZ, length=Math.hypot(dx,dz);
    // Never connect separate sprints or a teleport with a line of prints.
    if(!previous || dash>previous+.15 || length>.95 || dt>.32) {
      clearTrail();
      remaining=.038;
    } else {
      for(const p of tracks) p.age+=dt;
      if(length>.00001) {
        const u=dx/length, v=dz/length;
        while(remaining<=length) {
          const t=remaining/length, p=tracks[next];
          p.side=next%2?1:-1;
          p.twinkle=(next*7%5)/4;
          p.x=lastX+dx*t-u*.13+v*.071*p.side;
          p.z=lastZ+dz*t-v*.13-u*.071*p.side;
          p.y=lastY+(cat.y-lastY)*t+.015;
          p.dx=u; p.dz=v;
          p.age=(1-t)*dt;
          next=(next+1)%tracks.length;
          remaining+=reduced?.32:.251;
        }
        remaining-=length;
      }
      const fade=clamp(dash*7);
      for(const p of tracks) print(p,fade);
    }
    lastX=cat.x; lastY=cat.y; lastZ=cat.z; previous=dash;
  }

  function wave(dog,phase,second) {
    if(phase<0 || phase>=1) return;
    const r=reduced?(second?.44:.71):.302+1.23*(1-(1-phase)**1.5);
    const alpha=clamp((1-phase)*3.1)*(second?.8:.98)*clamp(.4+phase*6);
    const y=dog.y+.016, first=count;
    for(let i=0;i<64;i++) {
      const {x:u,z:v}=circle[i], x=dog.x+u*r, z=dog.z+v*r;
      vertex(x-.068*u,y,z-.068*v,honey,0);
      vertex(x-.014*u,y,z-.014*v,honey,.75*alpha);
      vertex(x,y,z,white,alpha);
      vertex(x+.014*u,y,z+.014*v,lemon,.88*alpha);
      vertex(x+.051*u,y,z+.051*v,honey,0);
      const a=first+i*5,b=first+((i+1)%64)*5;
      for(let k=0;k<4;k++) quad(a+k,a+k+1,b+k+1,b+k);
    }
    if(reduced) return;
    for(let i=0;i<8;i++) {
      const {x:u,z:v}=circle[i*8+(second?4:0)];
      const flicker=.5+.5*Math.sin(phase*tau*2+i*2.42);
      const rise=.042+phase*(.09+.06*(i%3));
      star(dog.x+u*r,y+rise,dog.z+v*r,.023+.044*flicker,lemon,alpha*(.54+.46*flicker));
    }
  }

  function reset() {
    clearTrail();
    geometry.setDrawRange(0,0);
    mesh.visible=false;
  }
  function update(dt,cat,dog,dash=0,sniff=0) {
    count=used=0;
    if(dash>0 && cat) trail(dt,cat,clamp(dash));
    else if(previous) clearTrail(); // Hiding must erase every print immediately.
    if(sniff>0 && dog) {
      const t=1-clamp(sniff);
      wave(dog,reduced?t:t/.82,false);
      wave(dog,reduced?t:(t-.2)/.8,true);
    }
    mesh.visible=used>0;
    geometry.setDrawRange(0,used);
    if(mesh.visible) xyz.needsUpdate=rgba.needsUpdate=index.needsUpdate=true;
  }
  return {update,reset};
}
