import * as T from 'three';
import {firm} from '../kit.js';
import {sculpt} from './items.js';
import {floorY} from './layout.js';
import {birdBody,birdHead,birdWing} from './pigeons.js';
import {auto} from './grand-kit.js';
import {frameOf} from './grand-glasses.js';

// The small things of two acts: what comes out of grandma's fist (grand-candy.js) and what happens to
// grandpa's glasses (grand-glasses.js). An act only says in `act.items` what is to be seen and where, see
// `thing` in grand-candy.js: from one place `a` to another one `b`, `u` of the way, `k` its size.
// All solid things of an act are one mesh and one draw call, a thing that is not shown costs no triangle.
const {PI,sin,cos,abs,min,max,hypot,atan2}=Math,tau=PI*2;
const smooth=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
const SLOTS=16;

// ---- One mesh for many things: every vertex knows its slot, every slot has a matrix of its own.
function makeRack(things){
  const names=Object.keys(things),base={},range={},mats=[];let V=0,I=0;
  for(let i=0;i<SLOTS;i++)mats.push(new T.Matrix4());
  for(const n of names)for(const g of things[n]){if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));V+=g.attributes.position.count;I+=g.index.count}
  const pos=new Float32Array(V*3),nor=new Float32Array(V*3),rgb=new Uint8Array(V*3),tag=new Float32Array(V*2),all=new Uint16Array(I),shown=new Uint16Array(I);let v=0,k=0;
  names.forEach((n,slot)=>{
    base[n]=slot;const from=k;
    for(const g of things[n]){
      const {position:p,normal:q,color:c}=g.attributes,glow=g.userData.glow||0;pos.set(p.array,v*3);nor.set(q.array,v*3);rgb.set(c.array,v*3);
      for(let i=0;i<p.count;i++){tag[(v+i)*2]=slot;tag[(v+i)*2+1]=glow}
      for(let i=0;i<g.index.count;i++)all[k++]=g.index.getX(i)+v;v+=p.count;g.dispose()
    }
    range[n]=[from,k]
  });
  const g=new T.BufferGeometry(),index=new T.BufferAttribute(shown,1);index.setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('color',new T.BufferAttribute(rgb,3,true));g.setAttribute('tag',new T.BufferAttribute(tag,2));g.setIndex(index);g.setDrawRange(0,0);
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=s=>{
    s.uniforms.slots={value:mats};
    s.vertexShader='attribute vec2 tag;varying float vGlow;uniform mat4 slots['+SLOTS+'];\n'+s.vertexShader
      .replace('#include <beginnormal_vertex>','mat4 own=slots[int(tag.x+.5)];vGlow=tag.y;vec3 objectNormal=normalize((own*vec4(normal,0.)).xyz+vec3(0.,1e-5,0.));')
      .replace('#include <begin_vertex>','vec3 transformed=(own*vec4(position,1.)).xyz;');
    // Sweets shine a little by themselves, white snow and eyes do not go grey in the shade.
    s.fragmentShader='varying float vGlow;\n'+s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight=mix(outgoingLight,diffuseColor.rgb,vGlow);\n#include <opaque_fragment>')
  };
  const mesh=new T.Mesh(g,material);mesh.name='Little things';mesh.frustumCulled=false;mesh.visible=false;mesh.matrixAutoUpdate=false;
  const on=names.map(()=>false),was=names.map(()=>false);
  return {mesh,names,triangles:n=>(range[n][1]-range[n][0])/3,
    begin(){on.fill(false)},
    put(n,m){const i=base[n];if(i===undefined)return;mats[i].copy(m);on[i]=true},
    end(){
      let same=true,any=false;for(let i=0;i<on.length;i++){if(on[i]!==was[i])same=false;any=any||on[i];was[i]=on[i]}
      mesh.visible=any;if(same)return;
      let n=0;for(let i=0;i<on.length;i++)if(on[i]){const [a,b]=range[names[i]];for(let j=a;j<b;j++)shown[n++]=all[j]}
      g.setDrawRange(0,n);index.needsUpdate=true
    },
    dispose(){mesh.removeFromParent();g.dispose();material.dispose()}}
}

// ---- The things. Metres, a little bigger than life: a child has to see them. The middle of what a palm
// holds is the zero, only the toys stand on it.
const shine=(g,k)=>{g.userData.glow=k;return g};
const curve=(pts,closed)=>new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),closed);
const clay=f=>{const m=sculpt();f(m);return m.parts};
const eyes=(m,x,y,z,r,turn=.9)=>{for(const s of [1,-1]){shine(m.add(new T.SphereGeometry(r,7,5).translate(s*x,y,z),0x2b2028),.2);shine(m.add(new T.CircleGeometry(r*.42,5).rotateY(s*turn).translate(s*(x+r*.72*sin(turn)),y+r*.42,z+r*.92*cos(turn)),0xffffff),1)}};
// Something flat with a round edge, cut out of a line of points.
function slab(m,color,pts,deep,round,paint){
  const s=new T.Shape(pts.map(p=>new T.Vector2(...p)));
  const g=new T.ExtrudeGeometry(s,{depth:deep,bevelEnabled:true,bevelThickness:round,bevelSize:round*.8,bevelOffset:-round*.8,bevelSegments:2,curveSegments:2}).translate(0,0,-deep/2);
  return m.add(g,color,paint)
}
// Pink on a pink mitten nobody sees: in winter the toffee has turquoise paper. Belly, ears, shade, crushed.
const paperOf=winter=>winter?[0x12a9b4,0x55cdd0,0x0b7480,0x3dbfc6]:[0xff5fa2,0xff8fbe,0xd63f84,0xff7fb4];
const things={
  // Yellow, round and very sure of himself.
  duck:()=>clay(m=>{
    const shade=new T.Color(0xf6a51c);
    m.add(new T.SphereGeometry(1,13,9).scale(.040,.030,.052).translate(0,.030,-.004),0xffd02e,(p,n,c)=>{if(n.y<-.2)c.lerp(shade,.6)});
    m.add(new T.ConeGeometry(.020,.036,7).rotateX(-.75).translate(0,.053,-.052),0xffd02e);
    m.oval(0xffd735,0,.077,.022,.029,.028,.028,12,8);
    for(const s of [1,-1])m.add(new T.SphereGeometry(1,8,6).scale(.010,.017,.029).rotateX(.35).translate(s*.037,.036,-.010),0xffbf1f);
    m.oval(0xff7a26,0,.074,.052,.017,.0055,.016,9,5);m.oval(0xf0641a,0,.068,.049,.013,.0045,.012,8,5);
    eyes(m,.0165,.086,.041,.0062,.5)
  }),
  // As big as a saucer, with four holes and a thread.
  button:()=>clay(m=>{
    const deep=new T.Color(0x6a37a8);
    m.add(new T.LatheGeometry([[0,-.006],[.046,-.006],[.055,-.001],[.056,.005],[.050,.011],[.043,.010],[.039,.005],[.012,.003],[0,.003]].map(p=>new T.Vector2(...p)),22).rotateX(PI/2),0x9b5fe0,(p,n,c)=>{if(hypot(p.x,p.y)<.041&&p.z>0)c.lerp(deep,.35)});
    for(const x of [-1,1])for(const y of [-1,1])for(const z of [.0042,-.0068])m.add(new T.CircleGeometry(.0085,8).rotateY(z<0?PI:0).translate(x*.0145,y*.0145,z),0x33184f);
    for(const s of [1,-1])m.add(new T.CylinderGeometry(.0024,.0024,.042,4).rotateZ(s*PI/4).translate(0,0,.0062),0xffe9a8);
    for(const a of [.6,3.9])shine(m.add(new T.SphereGeometry(1,6,4).scale(.012,.0035,.002).rotateZ(a+PI/2).translate(cos(a)*.0465,sin(a)*.0465,.0105),0xe9d2ff),.6)
  }),
  specs:()=>specs(),
  // A cockerel of red sugar, clear enough to look through. Zero is where the stick goes in, and the stick is a thing of
  // its own: it stays as it is while the cockerel goes into a mouth.
  cockerel:()=>clay(m=>{
    const k=.0128,body=[[-.6,-2.7],[-1.9,-2.3],[-2.9,-1.2],[-3.4,.2],[-4.7,.9],[-5.3,2.3],[-4.9,3.7],[-3.9,4.2],[-3.5,3.0],[-2.7,1.9],[-1.5,1.2],[-.3,1.3],[.5,2.2],[.8,3.5],[.5,4.4],[1.0,5.1],[1.6,4.6],[2.1,5.3],[2.7,4.5],[3.2,4.7],[3.1,3.7],[4.3,3.0],[3.1,2.6],[3.3,1.7],[2.8,1.5],[2.9,.2],[2.5,-1.3],[1.6,-2.4],[.6,-2.7]].map(([x,y])=>[x*k,(y+3.2)*k]);
    const lit=new T.Color(0xff6a5c);
    shine(slab(m,0xef2238,body,.011,.0055,(p,n,c)=>{c.lerp(lit,.55*smooth((p.y-.03)/.07))}),.34);
    for(const s of [1,-1]){
      const z=s*.0113,flat=(pts,c,g=.9)=>shine(m.add(new T.TubeGeometry(curve(pts.map(([x,y])=>[x*k,(y+3.2)*k,z])),7,.0016,4),c),g);
      flat([[-1.7,-.7],[-.7,-1.3],[.6,-.9],[1.1,.1]],0xffb0a4);flat([[-1.2,.2],[-.4,-.3],[.4,0]],0xffb0a4);flat([[-4.4,3.2],[-4.2,2.0],[-3.2,.9]],0xffb0a4);
      shine(m.add(new T.CircleGeometry(.0042,8).rotateY(s<0?PI:0).translate(2.1*k,6.5*k,z*1.02),0x4a0a18),.5);
      shine(m.add(new T.SphereGeometry(1,6,4).scale(.004,.012,.001).rotateZ(-.5).translate(-2.0*k,2.6*k,z*1.02),0xfff1ec),1)
    }
  }),
  // The red bead at its end is hidden in the cockerel, and what is left of it in the end.
  stick:()=>clay(m=>{m.add(new T.CylinderGeometry(.0040,.0040,.112,6).translate(0,-.036,0),0xfff0d2);shine(m.add(new T.SphereGeometry(1,7,5).scale(.0118,.0104,.0100).translate(0,.020,0),0xf23a48),.35)}),
  // The toffee without its paper.
  drop:winter=>clay(m=>{const white=new T.Color(0xfff6ee);m.add(new T.SphereGeometry(1,14,9).rotateZ(PI/2).scale(.027,.020,.020),paperOf(winter)[0],(p,n,c)=>{if((atan2(p.z,p.y)+p.x*30+20)%1.0472<.42)c.lerp(white,.95)});shine(m.add(new T.SphereGeometry(1,7,4).scale(.010,.003,.002).rotateX(-.9).translate(-.004,.0165,.0122),0xffffff),.95)}),
  // A toffee: a fat belly with stripes and two paper ears.
  toffee:winter=>clay(m=>{
    const [belly,ears,shade]=paperOf(winter),white=new T.Color(0xfff6ee),dark=new T.Color(shade);
    m.add(new T.SphereGeometry(1,16,10).rotateZ(PI/2).scale(.036,.025,.025),belly,(p,n,c)=>{const q=(atan2(p.z,p.y)+p.x*26+20)%1.0472;if(q<.42)c.lerp(white,.95);else if(n.y<-.3)c.lerp(dark,.4)});
    for(const s of [1,-1]){
      const pts=[],ids=[],n=10;for(let i=0;i<=n;i++){const a=i/n*tau,r=i%2?.031:.022;pts.push(s*.031,cos(a)*.007,sin(a)*.007,s*(i%2?.064:.068),cos(a)*r,sin(a)*r*.75);if(i){const q=i*2;ids.push(q-2,q-1,q,q-1,q+1,q)}}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Array(pts.length/3*2).fill(0),2));g.setIndex(ids);g.computeVertexNormals();
      shine(m.add(g,ears,(p,q,c)=>{if(abs(p.x)>.06)c.lerp(white,.75)}),.25)
    }
    shine(m.add(new T.SphereGeometry(1,7,4).scale(.013,.0035,.002).rotateX(-.9).translate(-.006,.0205,.0155),0xffffff),.95)
  }),
  // The paper of it, crushed in a small fist.
  paper:winter=>clay(m=>{const g=new T.IcosahedronGeometry(.019,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.34*sin(x*430+y*170)*sin(z*390-y*260);p.setXYZ(i,x*k,y*k*.8,z*k)}g.computeVertexNormals();const w=new T.Color(0xfff6ee);shine(m.add(g,paperOf(winter)[3],(q,n,c)=>{if(sin(q.x*260+q.y*190)>.1)c.lerp(w,.8)},.34),.12)}),
  mandarin:()=>clay(m=>{
    const deep=new T.Color(0xf26a10);
    m.add(new T.SphereGeometry(1,16,11).scale(.041,.034,.041),0xff9420,(p,n,c)=>{c.lerp(deep,.45*smooth(-n.y+.2)+.12*(sin(p.x*900)*sin(p.y*820)*sin(p.z*870)>.1?1:0));const r=hypot(p.x,p.z);if(p.y>0&&r<.012)c.lerp(deep,.5)});
    m.add(new T.CircleGeometry(.010,5).rotateX(-PI/2).translate(0,.0348,0),0x5d8a34);
    m.add(new T.CylinderGeometry(.0024,.003,.012,5).translate(0,.040,0),0x7a5a34);
    const leaf=new T.SphereGeometry(1,8,5).scale(.011,.0028,.024).rotateX(-.32).rotateY(1.0).translate(.021,.046,.013);m.add(leaf,0x4fa53a,(p,n,c)=>{if(n.y<0)c.offsetHSL(0,0,-.08)});
    shine(m.add(new T.SphereGeometry(1,7,4).scale(.010,.006,.002).rotateX(-.6).rotateY(-.5).translate(-.016,.018,.030),0xffe2b0),.8)
  }),
  // One piece of it for the mouth, and the peel, all in one curl.
  slice:()=>clay(m=>{const w=new T.Color(0xffe0a0);const g=new T.SphereGeometry(1,10,7).scale(.034,.017,.015),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)-9*p.getX(i)*p.getX(i));g.computeVertexNormals();shine(m.add(g,0xffa52e,(q,n,c)=>{if(q.y+9*q.x*q.x>.010)c.lerp(w,.6)}),.2)}),
  peel:()=>clay(m=>{
    const pts=[],ids=[],n=24;
    for(let i=0;i<=n;i++){const u=i/n,a=u*tau*1.55,r=.034*(1-.62*u),y=-.020+.030*u,w=.0115*sin(PI*min(1,.12+u*.95));for(const s of [-1,1])pts.push(cos(a)*r,y+s*w,sin(a)*r);if(i){const q=i*2;ids.push(q-2,q-1,q,q-1,q+1,q)}}
    for(const inside of [false,true]){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts.map((v,i)=>i%3===1?v:v*(inside?.94:1)),3));g.setAttribute('uv',new T.Float32BufferAttribute(new Array(pts.length/3*2).fill(0),2));g.setIndex(ids);g.computeVertexNormals();m.add(g,inside?0xffe9c4:0xff9420)}
  }),
  strawberry:()=>clay(m=>{
    const deep=new T.Color(0xc4152c);
    m.add(new T.LatheGeometry([[0,-.044],[.008,-.041],[.019,-.028],[.028,-.010],[.032,.006],[.029,.017],[.018,.024],[0,.026]].map(p=>new T.Vector2(...p)),14),0xf23145,(p,n,c)=>c.lerp(deep,.4*smooth(-n.y+.1)));
    for(let i=0;i<15;i++){const a=i*2.4,y=-.030+i*.0030,r=y<-.010?.017+(y+.030)*.55:.028+(y+.010)*.24;shine(m.add(new T.SphereGeometry(1,5,3).scale(.0017,.0030,.0010).rotateY(-a+PI/2).translate(cos(a)*(r+.002),y,sin(a)*(r+.002)),0xffdf7a),.5)}
    cap(m)
  }),
  cap:()=>clay(m=>{cap(m);m.add(new T.CircleGeometry(.013,8).rotateX(PI/2).translate(0,.021,0),0xffd9cf)}),
  // For Lili: a biscuit like a bone. For the cats: a small silver fish.
  bone:()=>clay(m=>{
    const dark=new T.Color(0xa96a2c);const paint=(p,n,c)=>c.lerp(dark,.55*smooth(-n.y+.15));
    m.add(new T.CylinderGeometry(.0125,.0125,.056,9,1,true).rotateZ(PI/2),0xe5ab5c,paint);
    for(const x of [-1,1])for(const y of [-1,1])m.add(new T.SphereGeometry(1,9,6).scale(.0175,.0165,.0145).translate(x*.036,y*.0125,0),0xe5ab5c,paint);
    for(const x of [-.014,0,.014])for(const z of [.0122,-.0122])m.add(new T.CircleGeometry(.0022,5).rotateY(z<0?PI:0).translate(x,0,z),0x8a5322)
  }),
  fish:()=>clay(m=>{
    const belly=new T.Color(0xf3fbff),back=new T.Color(0x3f79b8);
    m.add(new T.SphereGeometry(1,13,9).rotateZ(PI/2).scale(.045,.0215,.0125),0x8fc4ea,(p,n,c)=>{if(n.y>.25)c.lerp(back,.7);else c.lerp(belly,.85*smooth(-n.y+.25))},.12);
    slab(m,0xffa23c,[[-.040,.002],[-.066,.022],[-.061,.001],[-.066,-.020],[-.040,-.002]],.002,.0014);
    slab(m,0xffa23c,[[.010,.018],[-.004,.034],[-.018,.017]],.002,.0014);
    for(const s of [1,-1])m.add(new T.SphereGeometry(1,6,4).scale(.010,.006,.0025).rotateZ(.5).translate(.004,-.006,s*.0125),0xffb95c);
    for(const s of [1,-1]){shine(m.add(new T.CircleGeometry(.0058,9).rotateY(s<0?PI:0).translate(.029,.0045,s*.0108),0xffffff),.7);shine(m.add(new T.CircleGeometry(.0033,8).rotateY(s<0?PI:0).translate(.030,.0045,s*.0114),0x1f2230),.3)}
    shine(m.add(new T.TorusGeometry(.0045,.0011,3,7,PI).rotateZ(PI).translate(.041,-.001,0),0xd9637a),.3)
  }),
  crumbs:()=>clay(m=>{for(let i=0;i<8;i++){const a=i*2.4,r=.010+.004*(i%3);m.add(new T.TetrahedronGeometry(.0052+.0018*(i%3)).rotateX(a).translate(cos(a)*r*1.4,.012*sin(i*3.1),sin(a)*r*1.4),i%2?0xe5ab5c:0xc58a44)}}),
  // One who has just come by. Nobody knows where he got them.
  pigeon:()=>bird(birdBody()),beak:()=>bird(birdHead()),wing:()=>bird(birdWing()),
  wing2:()=>{const g=birdWing(),p=g.attributes.position,n=g.attributes.normal,i=g.index;for(let k=0;k<p.count;k++){p.setX(k,-p.getX(k));n.setX(k,-n.getX(k))}if(i)for(let k=0;k<i.count;k+=3){const a=i.getX(k);i.setX(k,i.getX(k+2));i.setX(k+2,a)}return bird(g)}
};
const bird=g=>{g.deleteAttribute('plume');return [g]};
function cap(m){
  m.add(new T.CylinderGeometry(.0020,.0028,.016,5).rotateZ(.3).translate(-.002,.034,0),0x6aa83f);
  for(let i=0;i<6;i++){const a=i/6*tau+.3;m.add(new T.SphereGeometry(1,5,3).scale(.0165,.0024,.0075).rotateZ(-.28-.1*(i%2)).translate(.0155,.0235,0).rotateY(a),0x55a83a,(p,n,c)=>{if(i%2)c.offsetHSL(0,0,.05)})}
}
// The same frame as on his nose, see makeGlasses in grandfolk.js, only a hair thicker. Zero is the bridge.
function specs(){
  return clay(m=>{
    const k=1.17,c=0x1c1b20,sq=x=>(x<0?-1:1)*Math.pow(abs(x),.62),tube=(pts,n,closed)=>m.add(new T.TubeGeometry(curve(pts.map(p=>p.map(v=>v*k)),closed),n,.0038,5,!!closed),c,null,.3);
    for(const s of [1,-1]){
      const ring=[];for(let i=0;i<16;i++){const a=i/16*tau;ring.push([s*(.0452+sq(cos(a))*.0338),sq(sin(a))*.0250-.004,-.2*max(0,sq(cos(a))*.0338)])}tube(ring,24,true);
      tube([[s*.078,.006,-.0068],[s*.1025,.006,-.040],[s*.109,.003,-.085],[s*.105,-.014,-.108]],7);
      // A little sky in each glass.
      shine(m.add(new T.CircleGeometry(.0052,6).scale(1.9,.5,1).rotateZ(.75).translate(s*.0452*k-.012,.009,.0004),0xffffff),1)
    }
    tube([[-.0114,.002,0],[0,.0065,.0026],[.0114,.002,0]],3)
  })
}
// A twig that grows out of a trunk, just as high as a cat likes it: leaves, or snow on it.
function twig(winter){
  return clay(m=>{
    const bark=0x6b5544,line=[[0,0,0],[0,.075,.13],[.03,.115,.28],[0,.10,.44]];
    m.add(new T.TubeGeometry(curve(line),7,.017,6),bark);m.add(new T.TubeGeometry(curve([[.02,.105,.24],[.08,.16,.33],[.10,.22,.39]]),4,.008,5),bark);m.oval(bark,0,.10,.44,.013,.013,.016,6,4);
    if(winter)for(const [x,y,z,r,l] of [[.004,.082,.12,.021,.055],[.022,.132,.26,.024,.075],[.008,.126,.39,.019,.05]])shine(m.oval(0xffffff,x,y,z,r,r*.62,l,8,5),.25);
    else for(const [x,y,z,a,s] of [[.10,.23,.42,.5,1],[.13,.20,.36,1.5,.9],[-.01,.12,.48,-.2,1.1],[.05,.10,.47,.9,.85],[-.06,.135,.30,-1.3,1],[.02,.24,.40,-.7,.8]])m.add(new T.SphereGeometry(1,7,4).scale(.032*s,.005,.055*s).translate(0,0,.05*s).rotateX(-.25).rotateY(a).translate(x,y,z),0x6fb23e,(p,n,c)=>{if(n.y<0)c.offsetHSL(.01,0,-.10)})
  })
}

// ---- Where something is. `who`: gran, gramps, a hero, or a place {x,y,z}; `limb`: 'l', 'r' for the palms, or
// any part of the body with a name, see `rough` in grand-kit.js.
const size0=new T.Vector3();
function finder({folk,models,point}){
  const palm={l:1,r:0};
  return (who,limb,out,turned)=>{
    if(typeof who!=='string')return out.set(who.x,who.y||0,who.z);
    const f=folk[who];if(f)return palm[limb]!==undefined?f.hand[limb].getWorldPosition(out):point(f,limb,1,out);
    const m=who==='red'?models.red():models[who],p=m&&m.points;if(!p)return null;
    const o=palm[limb]!==undefined?p.palm&&p.palm[palm[limb]]:p[limb],q=Array.isArray(o)?o[1]:o;if(!q)return null;if(turned)q.matrixWorld.decompose(out,turned,size0);return out.setFromMatrixPosition(q.matrixWorld)
  }
}
const A=new T.Vector3(),B=new T.Vector3(),S=new T.Vector3(),Q=new T.Quaternion(),R=new T.Quaternion(),E=new T.Euler(),M=new T.Matrix4(),O=new T.Vector3();
function draw(rack,find,items,more){
  rack.begin();if(more)more();
  for(const q of items){
    if(!(q.k>.02)||!find(q.a,q.la,A))continue;
    Q.setFromEuler(E.set(q.pitch||0,q.yaw||0,q.roll||0,'YXZ'));
    if(q.u>0&&q.b&&find(q.b,q.lb,B,R)){
      // Put onto a nose it turns with the head: ox, oy, oz are metres on that head.
      if(q.turn){B.add(O.set(q.ox,q.oy,q.oz).applyQuaternion(R));Q.slerp(R,q.turn)}
      A.lerp(B,q.u);A.y+=(q.arc||0)*4*q.u*(1-q.u)
    }
    A.x+=q.x||0;A.y+=q.y||0;A.z+=q.z||0;
    rack.put(q.name,M.compose(A,Q,S.set(q.k*(q.sx||1),q.k*(q.sy||1),q.k*(q.sz||1))))
  }
  rack.end()
}
const pick=(names,winter,extra)=>{const o={};for(const n of names)o[n]=things[n](winter);return Object.assign(o,extra)};

// ---- «В какой ручке?»
export function candyParts(options){
  const rack=makeRack(pick(['duck','button','specs','cockerel','stick','drop','toffee','paper','mandarin','slice','peel','strawberry','cap','bone','fish','crumbs'],options.season==='winter')),find=finder(options),voice={girl:0,dog:1,cat:2,red:3};
  return {root:rack.mesh,rack,update(dt,t,act){draw(rack,find,act.items)},
    event(what,d,{play,burst,hearts,meow,woof}){
      switch(what){
        case 'rustle':play('grand-paper',d,.7);play('rustle',d,.3);break;
        case 'hide':play('grand-hm',d,.9);break;
        case 'swish':play('whoosh',d,.35);break;
        case 'knock':play('grand-knock',d,.9);break;
        case 'open':play('grand-tada',d,.9);burst('stars',d.x,d.y,d.z,.4);break;
        case 'joke':play('grand-pop',d,.8);if(d.thing==='duck')play('grand-duck',d,1);else if(d.thing==='button')play('boing',d,.7);else play('grand-oh',d,.9);break;
        case 'duck':play('grand-duck',d,1);break;
        case 'laugh':play('grand-ha',d,.9);break;
        case 'ho':play('grand-ho',d,.9);break;
        case 'giggle':play('giggle',d,.9,{voice:voice[d.h]||0});break;
        case 'wow':play('gasp',d,.4);break;
        case 'paper':play('grand-paper',d,1);break;
        case 'crunch':play('grand-crunch',d,d.big?1:.8);break;
        case 'yum':play('grand-yum',d,.9);hearts(d.x,d.y,d.z);break;
        case 'gulp':play('slurp',d,.8,{voice:1});break;
        case 'lick':play('slurp',d,.8,{voice:1});break;
        case 'purr':play('purr',d,.9);break;
        case 'yip':play('yip',d,.8);break;
        case 'mew':meow(d.h);break;
        case 'me':play('grand-me',d,1);break;
        case 'hush':play('hush',d,.9);break;
        case 'love':hearts(d.x,d.y,d.z);play('grand-ha',d,.7);break;
        case 'hug':play('oof',d,.35);play('fluff',d,.4);play('grand-hum',d,.8);hearts(d.x,d.y,d.z);break
      }
    },
    dispose(){rack.dispose()}}
}

// ---- «Где мои очки?»
export function glassesParts(options){
  const {season,lightDevice,reduced,folk}=options,winter=season==='winter';
  const rack=makeRack(pick(['specs','pigeon','beak','wing','wing2'],winter,{twig:twig(winter)})),find=finder(options),soft=makeSoft(winter),root=new T.Group();root.add(rack.mesh,soft.mesh);
  const eyes=makeEyes(lightDevice,reduced),voice={girl:0,dog:1,cat:2,red:3};
  return {root,rack,update(dt,t,act,game,walk,camera){
      const {gramps}=folk,run=game.run(),mine=!!run&&run.a===act,f=act.film,own=mine&&act.takes();if(run&&!mine)act.asleep();
      draw(rack,find,act.items,()=>flock(rack,act.bird));
      soft.begin(camera);if(camera){const e=camera.matrixWorld.elements;f.yaw=Math.atan2(-e[8],e[10])}
      const s=act.shades;for(const q of s)if(q.k>.02)soft.shade(q.x,q.y,q.z,q.r,.55*q.k);
      const c=act.cloud;if(c.k>.02&&gramps.root.visible&&(!run||mine)){point0(gramps,A);soft.cloud(A,c.k,t,c.side)}
      const g=act.glint;if(g.k>.02&&find(g.a,g.la,A))soft.star(A.x+(g.x||0),A.y+(g.y||0),A.z+(g.z||0),.13*g.k,t);
      soft.end();
      eyes.update(own?f.blur:0,own?f.frame:-1,dt);
      // Nobody looks out of his own head from inside.
      if(own&&f.inside){gramps.root.visible=false;f.hidden=true}else if(f.hidden){gramps.root.visible=true;f.hidden=false}
    },
    event(what,d,{play,burst,hearts,say,meow}){
      switch(what){
        case 'lost':play('grand-hm',d,.8);if(d.say)say('Где мои очки?',2.6);break;
        case 'pat':play('grand-pat',d,.6);break;
        case 'meet':play('grand-pleased',d,.9);break;
        case 'post':play('grand-post',d,.8);break;
        case 'page':play('grand-page',d,.6);break;
        case 'go':play('grand-oh',d,.8);break;
        case 'laugh':play('grand-ha',d,.9);break;
        case 'ho':play('grand-ho',d,1);break;
        case 'giggle':play('giggle',d,.9,{voice:voice[d.h]||0});break;
        case 'yip':play('yip',d,.8);break;
        case 'mew':meow(d.h);break;
        case 'glint':play('grand-glint',d,.8);burst('stars',d.x,d.y,d.z,.7);break;
        case 'take':play('grand-click',d,.9);break;
        case 'snuff':play('snuffle',d,.8);break;
        case 'sneeze':play('sneeze',d,.8);burst(winter?'snow':'drops',d.x,d.y,d.z,.6);break;
        case 'dig':play(winter?'snow-crunch':'grass',d,.8);burst(winter?'snow':'leaves',d.x,d.y,d.z,.7);break;
        case 'shake':play('rustle',d,.7);burst(winter?'snow':'leaves',d.x,d.y,d.z,1);break;
        case 'hop':play('slide-hop',d,.8);break;
        case 'coo':play('coo',d,.9);break;
        case 'wings':play('flaps',d,.8);burst('fluff',d.x,d.y,d.z,.5);break;
        case 'drop':play('grand-click',d,.8);play('boing',d,.35);break;
        case 'plop':play('grand-pop',d,.8);play('boing',d,.4);break;
        case 'sharp':play('grand-sharp',d,1);break;
        case 'who':play('grand-who',d,1);break;
        case 'slap':play('clap',d,.35);break;
        case 'love':hearts(d.x,d.y,d.z);break
      }
    },
    away(){eyes.update(0,-1);folk.gramps.root.visible=true},
    dispose(){rack.dispose();soft.dispose();eyes.dispose();if(folk.gramps)folk.gramps.root.visible=true}}
}
// One pigeon out of the four pieces of its flock, see draw() in pigeons.js, and what it wears on its beak.
const BODY=new T.Matrix4(),PART=new T.Matrix4(),X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3();
function flock(rack,b){
  if(!(b.k>.02))return;
  BODY.compose(A.set(b.x,b.y,b.z),Q.setFromEuler(E.set(b.pitch+.4*max(0,b.dip),b.yaw,0,'YXZ')),S.setScalar(1.2*b.k));rack.put('pigeon',BODY);
  const d=max(0,b.dip),a=1.42*d-b.pitch*.75*(1-d);
  PART.compose(A.set(0,.178-.042*d,.062+b.nod+.03*d),Q.setFromEuler(E.set(a,b.look,0,'XYZ')),S.setScalar(1));PART.premultiply(BODY);rack.put('beak',PART);
  if(b.wears>0){M.compose(A.set(0,.106,.080),Q.setFromEuler(E.set(.08,0,0)),S.setScalar(.68));rack.put('specs',M.premultiply(PART))}
  const k=smooth(b.fold),flap=b.flap*sin(b.beat)+.14*b.flap;
  for(const q of [1,-1]){
    X.set(q*cos(flap)*(1-k),sin(flap)*(1-k)-.1*k,-.12*(1-k)-k).normalize();Z.set(q*.2*k,.18*sin(b.beat+1.2)*(1-k)*b.flap-.96*k,1-k+.1*k);Z.addScaledVector(X,-X.dot(Z)).normalize();
    Y.crossVectors(Z,X).multiplyScalar(q);const w=1+.28*(1-k);
    PART.makeBasis(X.multiplyScalar(q*w),Y,Z.multiplyScalar(w));PART.setPosition(q*(.062+.0225*k),.158-.013*k,.028+.018*k);rack.put(q>0?'wing':'wing2',PART.premultiply(BODY))
  }
}
const point0=(m,out)=>m.points.crown.getWorldPosition(out);

// ---- The soft things: a shade under something small, a glint, and what he is thinking of. One sheet of
// pictures and one draw call, every picture looks at the lens.
function makeSoft(winter){
  const c=document.createElement('canvas'),S=256;c.width=c.height=S;const x=c.getContext('2d');
  // The cloud on the left half above, the star and the shade below, two bubbles beside them.
  x.lineJoin=x.lineCap='round';x.fillStyle='#fffdf6';x.strokeStyle='#5f3a30';x.lineWidth=5;
  const puffs=[[62,66,34],[98,48,36],[140,46,38],[180,62,36],[190,92,30],[150,106,34],[104,108,36],[66,96,32]];
  x.beginPath();for(const [a,b,r] of puffs){x.moveTo(a+r,b);x.arc(a,b,r,0,tau)}x.stroke();x.beginPath();for(const [a,b,r] of puffs){x.moveTo(a+r-2,b);x.arc(a,b,r-2,0,tau)}x.rect(66,52,120,56);x.fill();
  x.strokeStyle='#26242b';x.lineWidth=9;x.fillStyle='rgba(170,215,245,.55)';
  for(const s of [-1,1]){const X=126+s*33;x.beginPath();x.moveTo(X-22,64);x.quadraticCurveTo(X-24,56,X-15,56);x.lineTo(X+15,56);x.quadraticCurveTo(X+24,56,X+22,66);x.lineTo(X+19,86);x.quadraticCurveTo(X+17,95,X+7,95);x.lineTo(X-8,95);x.quadraticCurveTo(X-18,95,X-20,85);x.closePath();x.fill();x.stroke()}
  x.beginPath();x.moveTo(116,68);x.quadraticCurveTo(126,61,136,68);x.moveTo(70,66);x.lineTo(58,60);x.moveTo(182,66);x.lineTo(194,60);x.stroke();
  x.fillStyle='#fffdf6';x.strokeStyle='#5f3a30';x.lineWidth=5;x.beginPath();x.arc(214,170,17,0,tau);x.fill();x.stroke();
  let g=x.createRadialGradient(48,200,2,48,200,46);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.45,'rgba(255,255,255,.62)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,152,96,104);
  g=x.createRadialGradient(148,204,1,148,204,48);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.16,'rgba(255,250,214,.8)');g.addColorStop(.5,'rgba(255,240,170,.16)');g.addColorStop(1,'rgba(255,240,170,0)');x.fillStyle=g;x.fillRect(100,156,96,96);
  x.fillStyle='#fff';x.beginPath();for(let i=0;i<8;i++){const a=i*PI/4,r=i%2?5.5:i%4?34:46;x[i?'lineTo':'moveTo'](148+sin(a)*r,204-cos(a)*r)}x.fill();
  const map=new T.CanvasTexture(firm(c));map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
  const box={cloud:[18,8,226,148],ball:[194,150,234,190],shade:[2,154,94,246],star:[100,156,196,252]};for(const n in box){const b=box[n];b[0]/=S;b[2]/=S;const y=1-b[1]/S;b[1]=1-b[3]/S;b[3]=y}
  const MAX=9,pos=new Float32Array(MAX*12),uv=new Float32Array(MAX*8),tint=new Float32Array(MAX*16),ids=[];for(let i=0;i<MAX;i++)ids.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3);
  const geo=new T.BufferGeometry(),dyn=(a,n)=>{const b=new T.BufferAttribute(a,n);b.setUsage(T.DynamicDrawUsage);return b},P=dyn(pos,3),U=dyn(uv,2),C=dyn(tint,4);geo.setAttribute('position',P);geo.setAttribute('uv',U);geo.setAttribute('color',C);geo.setIndex(ids);geo.setDrawRange(0,0);
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,depthWrite:false,fog:false}));mesh.name='Soft things';mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=5;mesh.matrixAutoUpdate=false;
  const right=new T.Vector3(),up=new T.Vector3(),back=new T.Vector3(),dark=new T.Color(winter?0x3d4a70:0x33402c),N=new T.Vector3();let n=0,eye=null,side=1,lean=1;
  function quad(name,cx,cy,cz,ax,ay,az,bx,by,bz,r,g,b,a){
    if(n>=MAX)return;const o=n*12,u=n*8,t=n*16,q=box[name],k=[[-1,-1],[1,-1],[1,1],[-1,1]];n++;
    for(let i=0;i<4;i++){const s=k[i][0],v=k[i][1];pos[o+i*3]=cx+ax*s+bx*v;pos[o+i*3+1]=cy+ay*s+by*v;pos[o+i*3+2]=cz+az*s+bz*v;uv[u+i*2]=s<0?q[0]:q[2];uv[u+i*2+1]=v<0?q[1]:q[3];tint[t+i*4]=r;tint[t+i*4+1]=g;tint[t+i*4+2]=b;tint[t+i*4+3]=a}
  }
  const face=(name,x,y,z,w,h,roll,a)=>{const c=cos(roll),s=sin(roll);quad(name,x,y,z,(right.x*c+up.x*s)*w,(right.y*c+up.y*s)*w,(right.z*c+up.z*s)*w,(up.x*c-right.x*s)*h,(up.y*c-right.y*s)*h,(up.z*c-right.z*s)*h,1,1,1,a)};
  return {mesh,
    begin(camera){n=0;eye=camera;if(!camera)return;const e=camera.matrixWorld.elements;right.set(e[0],e[1],e[2]);up.set(e[4],e[5],e[6]);back.set(e[8],e[9],e[10])},
    shade(x,y,z,r,a){quad('shade',x,y+.006,z,r,0,0,0,0,-r,dark.r,dark.g,dark.b,a)},
    star(x,y,z,r,t){for(let i=0;i<2;i++){const k=i?.6:1;face('star',x+back.x*.05,y+back.y*.05,z+back.z*.05,r*k,r*k,(i?-1:1)*t*.5+i*.7,1)}},
    // Two small bubbles and a big one, beside his head and never over it. Of the two sides the one where the page has no
    // buttons, and never up among them either. `wish` −1: the left one, a lamp is on the other.
    cloud(p,k,t,wish=0){
      let drop=0;
      if(eye){
        const w=eye.projectionMatrix.elements,q=N.copy(p).applyMatrix4(eye.matrixWorldInverse),d=max(.3,-q.z),px=q.x*w[0]/d,tall=eye.aspect<1,wide=.55*w[0]/d;
        if(side>0?wish<0||px+wide>.70:!(wish<0)&&px+wide*1.35<.62){side=-side;if(k<.2)lean=side}
        lean+=(side-lean)*.09;drop=max(0,(q.y+.44)*w[5]/d-(tall?.43:.74))*d/w[5]
      }
      const side1=lean,s=smooth(k),sway=.012*sin(t*1.7)-drop,x=side1*.34,X=(a,b)=>[p.x+right.x*a+up.x*b,p.y+right.y*a+up.y*b,p.z+right.z*a+up.z*b];
      if(k>.15){const q=X(side1*.10,.07-.3*drop);face('ball',q[0],q[1],q[2],.022*s,.022*s,0,1)}if(k>.35){const q=X(side1*.165,.135+sway);face('ball',q[0],q[1],q[2],.034*s,.034*s,0,1)}
      if(k>.5){const w=.21*smooth((k-.5)*2)*(1+.03*sin(t*2.3)),q=X(x,.30+sway);face('cloud',q[0],q[1],q[2],w,w*.67,.03*sin(t*1.3),1)}
    },
    end(){geo.setDrawRange(0,n*6);mesh.visible=n>0;if(n)P.needsUpdate=U.needsUpdate=C.needsUpdate=true},
    dispose(){mesh.removeFromParent();geo.dispose();map.dispose();mesh.material.dispose();c.width=c.height=1}}
}

// ---- As he sees it: everything is a blur, then the black frame comes down, and the world has edges again.
const css=`#grand-eyes{position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;pointer-events:none}#grand-eyes[hidden]{display:none}
#grand-eyes i{position:absolute;left:0;top:0;width:100%;height:100%;background:rgba(255,247,232,.55)}
#grand-eyes svg{overflow:visible;position:absolute;left:50%;top:50%;will-change:transform}`;
function makeEyes(light,reduced){
  let pane=null,milk=null,frame=null,view=null,was=-1,seen=-9,on=false;
  function make(){
    view=document.getElementById('world');const hud=document.getElementById('hud');if(!view||!hud||!hud.parentNode)return false;
    document.head.appendChild(Object.assign(document.createElement('style'),{textContent:css}));
    pane=document.createElement('div');pane.id='grand-eyes';pane.hidden=true;pane.setAttribute('aria-hidden','true');
    const rim=x=>`<path d="M${x-150}-60Q${x-158}-128 ${x-92}-130L${x+92}-130Q${x+158}-128 ${x+150}-56L${x+132} 76Q${x+122} 140 ${x+56} 142L${x-62} 142Q${x-126} 140 ${x-134} 74Z"/>`;
    pane.innerHTML=`<i></i><svg viewBox="-400 -200 800 400" preserveAspectRatio="none"><g fill="none" stroke="#1c1b20" stroke-width="30" stroke-linejoin="round" stroke-linecap="round">${rim(-190)}${rim(190)}<path d="M-42-52Q0-84 42-52M-340-66-1100-190M340-66 1100-190"/></g><g fill="none" stroke="#fff" stroke-opacity=".33" stroke-width="7" stroke-linecap="round"><path d="M-318-92-290-108M62-92 90-108"/></g></svg>`;
    hud.parentNode.insertBefore(pane,hud);milk=pane.querySelector('i');frame=pane.querySelector('svg');return true
  }
  return {update(blur,down){
      if(!(blur>0)&&!(down>=0)){if(on){on=false;pane.hidden=true;view.style.filter='';was=-1;seen=-9}return}
      if(!pane&&!make())return;
      if(!on){on=true;pane.hidden=false}
      // Old tablets see milk instead of a blur: it costs nothing.
      const b=Math.round(blur*16)/16;if(b!==was){was=b;if(!light)view.style.filter=b>.03?`blur(${(b*Math.max(5,view.clientHeight*.012)).toFixed(1)}px)`:'';milk.style.opacity=light?b:b*.25}
      if(down!==seen){
        seen=down;const W=pane.clientWidth,H=pane.clientHeight,o=frameOf(W/H),w=W*o.w,h=W*o.high,k=smooth(down),hop=reduced?0:.035*sin(PI*min(1,max(0,down-.7)/.3));
        frame.style.width=w+'px';frame.style.height=h+'px';frame.style.marginLeft=W*o.x-w/2+'px';frame.style.marginTop=-h/2+'px';frame.style.visibility=down>=0?'visible':'hidden';
        frame.style.transform=`translate(0,${((1-k)*-(H*.5+h*.6)+hop*H).toFixed(1)}px) rotate(${(-9*k-4*(1-k)).toFixed(2)}deg)`
      }
    },
    dispose(){if(pane){if(on)view.style.filter='';pane.remove();pane=null}}}
}
