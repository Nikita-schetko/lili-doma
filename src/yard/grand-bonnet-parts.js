import * as T from 'three';
import {texture,seed} from '../kit.js';
import {auto} from './grand-kit.js';

// What one hears of grand-bonnet.js, and in winter the frost on the warm metal: a thin white veil over
// the bonnet. Where a cat has slept it is gone, and the spot has two ears and a tail.
const {PI,sin,cos,min,max}=Math;
export function bonnetParts({season,car,models,folk}){
  const winter=season==='winter',X=14,Z=11,pos=[],uv=[],index=[],spots=[new T.Vector4(0,1.4,1,0),new T.Vector4(0,1.4,1,0)],weight=new T.Vector2(0,0),melt={value:0},place={value:new T.Vector4(0,1.4,1,0)};
  for(let i=0;i<=X;i++)for(let j=0;j<=Z;j++){const s=mix(-.68,.68,i/X),f=mix(1.0,2.0,j/Z);pos.push(s,car.bonnet(s,f)+.007,f);uv.push(i/X,j/Z);if(i<X&&j<Z){const a=i*(Z+1)+j;index.push(a,a+1,a+Z+1,a+1,a+Z+2,a+Z+1)}}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index);geo.computeVertexNormals();
  const map=texture(winter?256:4,winter?256:4,(k,W)=>{
    // An even film that thins out in soft waves towards the edges, with grains in it.
    const rnd=seed(7),img=k.getImageData(0,0,W,W),d=img.data;if(!winter){k.fillStyle='#000';k.fillRect(0,0,W,W);return}
    for(let y=0;y<W;y++)for(let x=0;x<W;x++){
      const u=x/W,v=y/W,wave=.035*sin(u*17+3*sin(v*7))+.03*sin(v*23+4*sin(u*9))+.02*sin((u+v)*41),e=min(u,1-u,v,1-v)+wave,i=4*(y*W+x);
      d[i]=255*max(0,min(1,(e-.015)/.13))*(.80+.10*sin(u*11+5*v)*sin(v*13)+.10*rnd());d[i+1]=d[i+2]=0;d[i+3]=255
    }
    k.putImageData(img,0,0)
  });map.colorSpace=T.NoColorSpace;
  // Seen from above, his nose looks down on the sheet. As a child would draw him: a round head with two big ears, a
  // loaf of a body and a thick tail round the side.
  const shape=texture(128,128,k=>{
    k.fillStyle='#000';k.fillRect(0,0,128,128);k.fillStyle=k.strokeStyle='#fff';const blob=(x,y,a,b,r=0)=>{k.beginPath();k.ellipse(x,y,a,b,r,0,PI*2);k.fill()};
    blob(64,49,23,29);blob(64,91,22,18);for(const s of [-1,1]){k.beginPath();k.moveTo(64+s*21,90);k.lineTo(64+s*23,121);k.lineTo(64+s*4,106);k.closePath();k.fill()}
    k.lineWidth=11;k.lineCap='round';k.beginPath();k.moveTo(60,26);k.bezierCurveTo(70,6,104,12,102,48);k.stroke();
    // Soft edges without `filter`, which old Safari does not know: the sheet over itself, a little aside.
    k.globalAlpha=.16;for(let i=0;i<10;i++)k.drawImage(k.canvas,3*cos(i*.63),3*sin(i*.63))
  });shape.colorSpace=T.NoColorSpace;
  const material=new T.MeshLambertMaterial({map,transparent:true,depthWrite:false,color:0xf4f8ff});
  material.onBeforeCompile=s=>{
    s.uniforms.melt=melt;s.uniforms.lies=place;s.uniforms.cat={value:shape};s.uniforms.under={value:spots};s.uniforms.much={value:weight};
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform vec4 lies;uniform vec4 under[2];varying vec2 vCat;varying vec4 vUnder;').replace('#include <begin_vertex>',`#include <begin_vertex>
      vec2 d=position.xz-lies.xy;vCat=vec2(d.x*lies.w-d.y*lies.z,d.x*lies.z+d.y*lies.w)/.74+.5;
      vec2 a=position.xz-under[0].xy,b=position.xz-under[1].xy;vUnder=vec4(a.x*under[0].w-a.y*under[0].z,a.x*under[0].z+a.y*under[0].w,b.x*under[1].w-b.y*under[1].z,b.x*under[1].z+b.y*under[1].w);`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float melt;uniform vec2 much;uniform sampler2D cat;varying vec2 vCat;varying vec4 vUnder;').replace('#include <map_fragment>',`float frost=texture2D(map,vMapUv).r;
      float in_=step(0.,vCat.x)*step(vCat.x,1.)*step(0.,vCat.y)*step(vCat.y,1.),c=texture2D(cat,clamp(vCat,0.,1.)).g*in_;
      float white=frost*.92*(1.-smoothstep(1.-melt*.9,1.55-melt*1.05,c));
      // The soft shade below a cat lies along the metal.
      vec2 e=vUnder.xy*vec2(5.2,2.9),h=vUnder.zw*vec2(5.2,2.9);float dark=max(much.x*exp(-dot(e,e)*1.5),much.y*exp(-dot(h,h)*1.5))*.62,all_=white+dark-white*dark;
      diffuseColor=vec4(mix(diffuseColor.rgb,vec3(.03,.05,.09),dark/max(all_,.001)),all_);`)
  };
  const mesh=new T.Mesh(geo,material);mesh.name='Bonnet';mesh.castShadow=false;mesh.renderOrder=2;mesh.position.set(auto.x,0,auto.z);mesh.rotation.y=auto.ry;mesh.userData.keep=true;mesh.visible=winter;
  // The tip of the forefinger that points, seen from the bone of the hand; the palm is what one can lead. What is missing
  // is learned from picture to picture, until pad and paw really meet.
  function meet(f,dt){
    for(const id in f.tips){
      const e=f.tips[id],c=e.fix;if(!(e.on>.3)){c.x=c.y=c.z=0;continue}
      const h=folk[id].hand[e.hand].parent;h.updateWorldMatrix(true,false);v.set(e.hand==='l'?.006:-.006,-.140,-.039).applyMatrix4(h.matrixWorld);
      const k=1-Math.exp(-dt*7);for(const n of ['x','y','z'])c[n]=max(-.2,min(.2,c[n]+(e[n]-v[n])*k))
    }
  }
  const v=new T.Vector3(),turn=(o,x,z,h)=>{h-=auto.ry;o.set(auto.z-z,x-auto.x,-sin(h),cos(h))};
  return {root:mesh,
    update(dt,t,act,game,walk){
      if(!act)return;const f=act.film;meet(f,dt);melt.value=f.spot;if(f.spot)turn(place.value,f.x,f.z,f.h);
      let any=false;['cat','red'].forEach((h,i)=>{const m=f.on[h]?h==='cat'?models.cat:models.red():null,k=i?'y':'x';let w=0;if(m&&m.root.visible){v.copy(m.root.position);turn(spots[i],v.x,v.z,m.root.rotation.y);w=1}weight[k]+=(w-weight[k])*min(1,dt*8);if(weight[k]>.01)any=true;else weight[k]=0});
      mesh.visible=winter||any
    },
    event(what,d,{play,hearts,burst,meow}){
      switch(what){
        case 'mew':meow(d.h);break;
        case 'hop':play('fort-clack',d,.25);play('glass-pat',d,.8);break;
        case 'wipe':play('wiper',d,.9,{n:d.n||0});break;
        case 'pat':play('glass-pat',d,1);break;
        case 'caught':play('glass-ring',d,1);hearts(d.x,d.y+.1,d.z);play('purr',d,.8);break;
        case 'splash':play('fort-splash',d,1);burst('drops',d.x,d.y,d.z,.6);break;
        case 'squeak':play('grand-toot',d,.5);break;
        case 'chirp':meow(d.h);break;
        case 'ha':play('grand-ho',d,.7);play('grand-ha',d,.5);break;
        case 'yawn':play('yawn',d,.8,{voice:d.h==='gramps'?1:0});break;
        case 'snore':play('grand-snore',d,.55);break;
        case 'purr':play('purr',d,.8);break
      }
    },
    dispose(){geo.dispose();material.dispose();map.dispose();shape.dispose()}}
}
const mix=(a,b,k)=>a+(b-a)*k;
