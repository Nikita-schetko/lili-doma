// What those who hide leave behind for Lili's nose: a mitten, a bone, a ball of wool, a bowl. Each in the colour
// of his trail, see hide-senses.js. One mesh for each thing, drawn only while it lies there.
import * as T from 'three';
import {bake} from './kit.js';
const {PI,sin,cos,abs}=Math;
export function makeThings(){
  const root=new T.Group(),paint=new T.MeshLambertMaterial({vertexColors:true});root.name='Hide things';
  const orb=(g,c,x,y,z,a,b=a,d=a)=>{const m=new T.Mesh(new T.SphereGeometry(1,a>.07?14:8,a>.07?10:6),new T.MeshLambertMaterial({color:c}));m.position.set(x,y,z);m.scale.set(a,b,d);g.add(m);return m};
  const tube=(g,c,x,y,z,a,b,h,n=14)=>{const m=new T.Mesh(new T.CylinderGeometry(a,b,h,n),new T.MeshLambertMaterial({color:c}));m.position.set(x,y,z);g.add(m);return m};
  const hoop=(g,c,x,y,z,r,s)=>{const m=new T.Mesh(new T.TorusGeometry(r,s,4,16),new T.MeshLambertMaterial({color:c}));m.position.set(x,y,z);g.add(m);return m};
  const make={
    girl(g){orb(g,0xff5fa6,0,.055,.06,.085,.055,.115);const t=orb(g,0xff5fa6,.085,.05,.03,.035,.035,.065);t.rotation.y=.7;const c=tube(g,0xffffff,0,.055,-.075,.072,.076,.07);c.rotation.x=PI/2;c.scale.z=.75;orb(g,0xfff0a8,0,.106,.08,.026,.008,.026)},
    dog(g){const c=tube(g,0xfff3dc,0,.05,0,.030,.030,.20);c.rotation.z=PI/2;for(const s of [-1,1])for(const k of [-1,1])orb(g,0xfff3dc,s*.115,.05,k*.036,.044,.042,.044);const b=tube(g,0x23b39d,0,.05,0,.038,.038,.045);b.rotation.z=PI/2},
    cat(g){orb(g,0x5b86ff,0,.10,0,.10);for(let i=0;i<5;i++){const r=hoop(g,i%2?0x9db6ff:0x3f68de,0,.10,0,.099,.0085);r.rotation.set(i*.7,i*1.1,0)}for(let i=0;i<9;i++)orb(g,0x5b86ff,.10+.032*i,.012,.05*sin(i*.9),.022,.011,.014)},
    red(g){tube(g,0xff8420,0,.045,0,.135,.105,.09,20);hoop(g,0xffa95c,0,.09,0,.13,.014).rotation.x=PI/2;for(let i=0;i<11;i++){const a=i*2.4,r=.022*Math.sqrt(i)*1.35;orb(g,i%3?0x9a5a35:0xb9774a,r*sin(a),.095+.02*(1-r/.1),r*cos(a),.03,.02,.03)}}
  };
  const mesh={};for(const h in make){const g=new T.Group();make[h](g);const m=bake(g,paint);m.castShadow=false;m.visible=false;m.name='Hide thing '+h;root.add(m);mesh[h]=m}
  root.visible=false;let k={};
  return {root,
    // `list`: [{h,x,z}], `ground(x,z)`: how high the ground is there, `big`: how large.
    draw(list,dt,t,ground,big=1,mark=''){
      let any=false;
      for(const h in mesh){
        const q=list&&list.filter(o=>o.h===h)[0],m=mesh[h],was=k[h]||0,v=k[h]=q?Math.min(1,was+dt*2.6):Math.max(0,was-dt*4);
        if(q)m.position.set(q.x,ground(q.x,q.z),q.z);m.visible=v>0;any=any||v>0;if(!v)continue;
        const j=q&&mark===h?abs(sin(t*5))*.10:0;m.position.y=ground(m.position.x,m.position.z)+j;m.rotation.y=.5*sin(t*.8+h.length);m.scale.setScalar(Math.max(.001,big*(v<1?v*(2-v)*(1+.25*sin(v*PI)):1)))
      }
      root.visible=any
    },
    clear(){k={};for(const h in mesh)mesh[h].visible=false;root.visible=false},
    dispose(){for(const h in mesh)mesh[h].geometry.dispose()}}
}
