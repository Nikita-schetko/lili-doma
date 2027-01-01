import * as T from 'three';
import {group,box,ball,rod,bake,texture} from '../kit.js';
import {duvetGeometry,lowBed} from '../bunk.js';
import {bedCentre} from '../nursery-layout.js';
import {artPlaces} from './art-places.js';

// Art is made only when an album has a pin. Each display belongs to its own room
// or to the joint that wears it. No new footprints, shadows or camera blockers.
const {PI,sin,cos,sqrt,min,max}=Math;
const mint=0x4ebcaf,teal=0x267f7b,peach=0xff9e7c,cream=0xfff3ce,pink=0xee6c83,honey=0xffbb3b;
const prop=(root,make)=>{
  const g=group(root);make(g);
  const m=bake(g,new T.MeshLambertMaterial({vertexColors:true}));
  m.castShadow=false
};
function surface(parent,material,cols,rows,shape){
  const geo=new T.PlaneGeometry(1,1,cols,rows),{position:p,uv}=geo.attributes;
  for(let i=0;i<p.count;i++)p.setXYZ(i,...shape(uv.getX(i),uv.getY(i)));
  geo.computeVertexNormals();
  const m=new T.Mesh(geo,material);parent.add(m);return m
}
function print(g,material,w,h,z=0){
  return surface(g,material,1,1,(u,v)=>[(u-.5)*w,(v-.5)*h,z])
}
function flower(g,x,y,z,size,c){
  const a=group(g,x,y,z);a.scale.setScalar(size);
  for(let i=0;i<6;i++)ball(a,c,.69*sin(i*PI/3),.69*cos(i*PI/3),0,.42,.42,.32);
  ball(a,honey,0,0,.25,.45,.45,.28)
}
function bow(g,x,y,z,r){
  for(const s of [-1,1]){
    ball(g,pink,x+s*r,y+.3*r,z,1.26*r,1.03*r,.58*r).rotation.z=s*.45;
    ball(g,peach,x+s*r*.95,y-r,z,.55*r,1.28*r,.42*r).rotation.z=s*.57
  }
  ball(g,honey,x,y,z+.43*r,.74*r)
}
function picture(g,mat){
  prop(g,b=>{
    for(const s of [-1,1])rod(b,0x996447,[0,.6,-.022],[s*.34,.37,-.022],.011);
    ball(b,0xc37646,0,.60,-.022,.027);
    box(b,0xb9633d,0,0,-.014,1.04,.827,.067,.022);
    box(b,honey,0,0,.014,1.018,.802,.027,.012);
    box(b,cream,0,0,.027,.966,.75,.014,.005);
    box(b,0xb9744f,0,0,.034,.864,.66,.009,.004);
    for(const s of [-1,1])for(const t of [-1,1])ball(b,0xffe998,s*.486,t*.376,.033,.014);
    flower(b,-.453,.35,.043,.056,pink);flower(b,.447,-.345,.044,.052,mint)
  });
  print(g,mat,.846,.6345,.041)
}
function magnet(g,mat){
  g.rotation.z=-.073;
  prop(g,b=>{
    box(b,0xecdbbd,0,0,0,.481,.373,.005,.002);
    box(b,0xfff8e9,0,0,.003,.481,.373,.004,.002);
    flower(b,-.211,.183,.021,.038,pink);
    for(const s of [-1,1]){
      ball(b,mint,.177+s*.018,.17,.027,.022,.031,.012).rotation.z=-s*.63;
      ball(b,0x74d7d1,.176+s*.014,.141,.029,.017,.014,.011)
    }
    ball(b,honey,.177,.159,.038,.009,.026,.008)
  });
  print(g,mat,.448,.336,.006)
}
function card(g,mat){
  // A postcard in an open envelope, pinned over the middle cutout in the hall.
  prop(g,b=>{
    box(b,0xbd7651,0,0,0,.494,.409,.013,.006);
    box(b,0xfff5d6,0,0,.009,.484,.396,.009,.004);
    for(let i=0;i<12;i++)for(const s of [-1,1])box(b,i%2?0xed6672:0x499bb9,(i-5.5)*.039,s*.183,.015,.021,.013,.004).rotation.z=.44;
    ball(b,pink,0,.19,.027,.02);
    flower(b,.199,-.162,.035,.04,cream)
  });
  print(g,mat,.426,.3195,.016)
}
function mat(g,ink){
  g.rotation.x=-PI/2;g.scale.setScalar(.826);
  prop(g,b=>{
    box(b,teal,0,0,-.004,1.011,.787,.006,.002);
    for(let i=-10;i<=10;i++)for(const s of [-1,1]){
      const a=i*.035,z=s*.497;
      rod(b,(i%2)?peach:cream,[z,a,-.004],[s*.556,a+.008*sin(i),-.004],.006)
    }
  });
  print(g,ink,.99,.743,.001)
}
function blanket(g,ink){
  // Follow the very same folds as the lower duvet, even near the two pillows.
  const geo=duvetGeometry(lowBed,false),{position:p,uv}=geo.attributes;
  for(let i=0;i<p.count;i++)uv.setXY(i,.5+(p.getX(i)+.074)/.763,.5-p.getZ(i)/.572);
  const m=new T.Mesh(geo,ink),t=g.userData.target;
  m.rotation.y=PI;m.position.set(bedCentre.x-t.x,.004-t.y,bedCentre.z-t.z);g.add(m)
}
function bunny(g,ink){
  // Plush paws and two differently folded ears. The child's drawing is the whole face.
  prop(g,b=>{
    ball(b,0xf8b982,0,.115,0,.135,.116,.102);
    ball(b,0xffe9c8,0,.116,.053,.105,.091,.067);
    for(const s of [-1,1]){
      const ear=group(b,s*.079,.342,0);ear.rotation.z=s<0?.24:-.65;
      ball(ear,0xffd5a2,0,.051,0,.05,.103,.032);
      ball(ear,0xf69593,0,.063,.022,.029,.072,.014);
      ball(b,0xffd5a2,s*.129,.102,.008,.046,.087,.053).rotation.z=s*.51;
      ball(b,0xffd5a2,s*.079,.047,.066,.065,.051,.083);
      ball(b,0xf69486,s*.079,.045,.137,.036,.03,.013)
    }
    ball(b,0xffd5a2,0,.247,0,.182,.143,.122);
    ball(b,mint,0,.143,.03,.134,.025,.102);
    bow(b,.047,.126,.132,.026)
  });
  surface(g,ink,28,24,(u,v)=>{
    const a=u-.5,b=v-.5;
    const x=a*sqrt(1-1.14*b*b),y=b*sqrt(1-1.14*a*a);
    return [x*.281,.26+y*.182,.128*sqrt(1-x*x*2.38-(y+.07)*(y+.07)*1.62)]
  })
}
function badge(g,ink){
  // A curved sewn patch follows the chest joint on both the hoodie and the winter jacket.
  surface(g,ink,16,8,(u,v)=>{
    const x=(u-.5)*.155,y=(v-.5)*.117-.033;
    return [x,y,.01-.117*y-.089*(1-sqrt(1-x*x/.0138))]
  })
}


// The little reversible saddle coat. A round back, two lower flaps, a golden piping,
// and the picture repeated on both sides so it is visible even from the floor.
function coat(g,ink){
  const textile=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const wrap=(a,z,d=0)=>{
    const k=(z+.17)/.264,r=.003*sin(6*PI*k)*sin(a);
    return [(d+.112+.006*k+r)*sin(a),(d+.142+.011*k+r)*cos(a),z]
  };
  const cloth=surface(g,textile,36,30,(u,v)=>wrap((.5-u)*4.24,-.17+.264*v));
  const colors=[],hue=new T.Color();
  for(let j=0;j<=30;j++)for(let i=0;i<=36;i++){
    const d=min(j,30-j,i,36-i);
    hue.set(!d?teal:d===1?cream:d===2?honey:mint);
    hue.multiplyScalar(.92+.08*cos((j+i*.33)*1.35));colors.push(hue.r,hue.g,hue.b)
  }
  cloth.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  surface(g,ink,12,8,(u,v)=>wrap((.5-u)*1.41,-.056+.127*(v-.5),.004));
  for(const s of [-1,1])surface(g,ink,9,9,(u,v)=>wrap(s*(1.392-(v-.5)*.935),-.052+s*.178*(.5-u),.005));
  // Follow the spine, including its two soft bends from lili.js. The coat has
  // under 1700 vertices and needs no shader variants or extra texture reads.
  const meshes=g.children.map(o=>{
    const a=o.geometry.attributes;
    o.frustumCulled=false;
    return {p:a.position,n:a.normal,start:a.position.clone(),initial:a.normal.clone()}
  });
  const point=new T.Vector3(),normal=new T.Vector3(),rotation=new T.Quaternion();
  const soft=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  function rotate(q,k){
    rotation.set(q.x*k,q.y*k,q.z*k,1-k+k*q.w).normalize();
    point.applyQuaternion(rotation);normal.applyQuaternion(rotation)
  }
  let bent=false;
  return ()=>{
    const uniforms=g.parent.material.uniforms;
    g.visible=!uniforms.wet;
    if(!g.visible)return;
    const on=uniforms.limber.value>0;
    if(!on&&!bent)return;
    bent=on;
    for(const {p,n,start,initial} of meshes){
      if(!on){p.array.set(start.array);n.array.set(initial.array)}
      else for(let i=0;i<p.count;i++){
        point.fromBufferAttribute(start,i);normal.fromBufferAttribute(initial,i);
        const span=uniforms.span.value,k=soft((point.y-span.x)*span.y)*soft((point.z-span.z)*span.w);
        if(k){
          const hub=uniforms.hub.value;
          point.sub(hub).addScaledVector(uniforms.reach.value,k);rotate(uniforms.bend.value,k);point.add(hub)
        }
        const a=soft((point.z+.13)*4.76);
        if(a){point.z+=.02;rotate(uniforms.waist.value,a);point.z-=.02}
        p.setXYZ(i,point.x,point.y,point.z);n.setXYZ(i,normal.x,normal.y,normal.z)
      }
      p.needsUpdate=n.needsUpdate=true
    }
  }
}

// A square power-of-two backing makes the artwork mipmapped even on WebGL 1.
// The panel itself restores the 4:3 proportions. Cloth includes decorative seams.
function stamp(canvas,key,side){
  return texture(side,side,(c,w)=>{
    c.scale(w/512,w/512);
    if(key!=='print'){
      c.fillStyle='#fff1cf';c.fillRect(0,0,512,512);
      c.strokeStyle='#30877e';c.lineWidth=14;c.strokeRect(0,0,512,512);
      c.lineWidth=5;c.strokeStyle='#ea9061';c.setLineDash([14,10]);c.strokeRect(17,17,478,478);
      c.drawImage(canvas,29,29,454,454);
      // UVs outside the middle of the duvet should show its original fabric.
      if(key==='quilt'){
        c.clearRect(0,0,512,6);c.clearRect(0,506,512,6);
        c.clearRect(0,0,6,512);c.clearRect(506,0,6,512)
      }
    }else c.drawImage(canvas,0,0,512,512)
  })
}

const fittings={
  frame:['playroom',picture,PI/2],fridge:['kitchen',magnet,PI/2],
  bed:['playroom',blanket,0],rug:['playroom',mat,0],
  toy:['playroom',bunny,PI/2+.17],postcard:['passage',card,PI],
  shirt:['girl',badge,0],scarf:['dog',coat,0]
};
const gallery=Object.keys(fittings),fabric=s=>s!=='frame'&&s!=='fridge'&&s!=='postcard';

export function makeArtHouse({scene,models,decor,reduced,lightDevice,wardrobe=false,winter=false},canvasForSlot){
  const slots=wardrobe?['shirt','scarf']:gallery;
  const pool=new Map(),mounted={},at=new T.Vector3();
  let clock=0,duvet;
  function release(slot){
    const p=mounted[slot];if(!p)return;
    p.g.removeFromParent();
    const materials=new Set();
    p.g.traverse(m=>{if(m.isMesh){materials.add(m.material);m.geometry.dispose()}});
    for(const m of materials)m.dispose();
    if(!--p.tile.count){
      const can=p.tile.map.image;p.tile.map.dispose();can.width=can.height=1;
      const entry=pool.get(p.canvas);
      entry[p.key]=null;
      if(!entry.print&&!entry.sewn&&!entry.quilt)pool.delete(p.canvas)
    }
    delete mounted[slot]
  }
  function mount(slot,canvas,build,angle,parent,wear){
    const g=group(parent);g.name='Art '+slot;
    const key=slot==='bed'?'quilt':fabric(slot)?'sewn':'print';
    if(!pool.has(canvas))pool.set(canvas,{});
    const entry=pool.get(canvas);
    if(!entry[key])entry[key]={count:0,map:stamp(canvas,key,lightDevice?256:512)};
    const tile=entry[key];tile.count++;
    const ink=new T.MeshLambertMaterial({map:tile.map,emissiveMap:tile.map,emissive:0x646464,color:0xe7e7e7});
    if(key==='quilt'){ink.alphaTest=.72;tile.map.minFilter=T.LinearFilter;tile.map.generateMipmaps=false}
    if(!wear){
      const view=artPlaces[slot].view;
      at.set(view.tx,slot==='toy'?.018:view.ty,view.tz);g.userData.target=at.clone();
      g.position.copy(parent.worldToLocal(at));g.rotation.y=angle;
      if(slot==='frame')g.position.x-=.025;
      if(slot==='rug')g.position.y-=.002
    }
    if(slot==='shirt'&&winter)g.position.z=.012; // Over the zipper.
    const step=build(g,ink);
    mounted[slot]={canvas,tile,key,g,step,parent}
  }
  function carry(p,h){
    const m=h&&models[h],point=m&&(h==='girl'?m.points.palm[1]:m.points.nose),g=p.g;
    if(!point){
      if(g.parent!==p.parent){
        p.parent.add(g);g.position.copy(p.parent.worldToLocal(at.copy(g.userData.target)));
        g.scale.setScalar(1);g.rotation.set(0,fittings.toy[2],0)
      }
      g.visible=true;if(!reduced)g.rotation.z=.023*sin(clock*2);return
    }
    if(g.parent!==scene)scene.add(g);
    g.visible=m.root.visible;
    const size=h==='girl'?.66:h==='dog'?.53:.42;
    point.getWorldPosition(at);
    const dir=m.root.rotation.y;
    g.position.set(at.x+.047*sin(dir),max(.017,at.y-size*.47),at.z+.047*cos(dir));
    g.scale.setScalar(size);g.rotation.set(-.18,dir+(h==='girl'?0:1.12),reduced?0:.1*sin(clock*6),'YXZ')
  }
  function update(dt,holder=''){
    clock+=dt;
    for(const slot of slots){
      const canvas=canvasForSlot(slot),current=mounted[slot];
      if(!canvas){if(current)release(slot);continue}
      const [room,build,angle]=fittings[slot],wear=room==='girl'||room==='dog';
      const model=wear&&models[room],parent=wear?model&&(room==='girl'?model.points.chest:model.points.back.parent):decor(room);
      if(current&&(current.canvas!==canvas||parent!==current.parent))release(slot);
      if(!parent)continue;
      if(!mounted[slot])mount(slot,canvas,build,angle,parent,wear);
      const p=mounted[slot];
      if(slot==='toy')carry(p,holder);
      if(slot==='bed'){
        if(!duvet||!duvet.parent)duvet=scene.children.find(o=>o.name==='Nook blanket');
        p.g.visible=!duvet||!duvet.visible
      }
      if(p.step)p.step()
    }
  }
  function clear(){for(const slot of slots)release(slot);duvet=null}
  return {update,clear,dispose:clear}
}
