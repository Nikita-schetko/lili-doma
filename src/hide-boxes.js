import * as T from 'three';
import {group,box,bake} from './kit.js';

const half=Math.PI/2, gold=0xffb542, cream=0xfff2cc, caramel=0xb77c48;
const card=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
const dye=(color,other,t)=>new T.Color(color).lerp(new T.Color(other),t).getHex();

function panel(g,color,outline,x,y,z) {
  const coords=[x,y,z], ids=[];
  for(let i=0;i<outline.length;i++) {
    coords.push(x+outline[i][0],y+outline[i][1],z);
    ids.push(0,i+1,(i+1)%outline.length+1);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  geometry.setIndex(ids);
  geometry.computeVertexNormals();
  g.add(new T.Mesh(geometry,new T.MeshLambertMaterial({color})));
}

function ellipse(g,color,x,y,z,rx,ry,n,angle=0) {
  const points=[];
  const s=Math.sin(angle), c=Math.cos(angle);
  for(let i=0; i<n; i++) {
    const u=rx*Math.cos(4*half*i/n), v=ry*Math.sin(4*half*i/n);
    points.push([u*c-v*s,u*s+v*c]);
  }
  panel(g,color,points,x,y,z);
}

function seal(side,ink) {
  const badge=group(side,0,.18,.002);
  const disk=(color,x,y,z,r,n=28)=>ellipse(badge,color,x,y,z,r,r,n);
  disk(ink,0,0,0,.119);
  disk(cream,0,0,.002,.112);
  const print=group(badge,0,-.027,.004);
  print.rotation.z=-.125;
  panel(print,ink,[[-.062,-.015],[-.059,-.029],[-.047,-.039],[-.028,-.038],
    [0,-.03],[.028,-.038],[.047,-.039],[.059,-.029],[.062,-.015],
    [.057,0],[.023,.036],[.012,.042],[0,.044],[-.012,.042],[-.023,.036],[-.057,0]],0,0,0);
  for (const s of [-1,1]) {
    for (let i=0;i<2;i++) {
      ellipse(print,ink,s*(i?.065:.024),i?.035:.069,0,
        i?.017:.019,i?.024:.026,12,-s*(i?.52:.18));
    }
    const star=group(badge,.185*s,.035*s,0);
    star.rotation.z=-.14;
    panel(star,cream,[[0,.042],[-.008,.011],[-.031,0],[-.008,-.011],
      [0,-.042],[.008,-.011],[.031,0],[.008,.011]],0,0,0);
    disk(ink,.206*s,.081*s,0,.008,8);
    disk(cream,.159*s,-.032*s,0,.009,8);
  }
}

// Woven strips curl back into the knot. The hems are a second colour.
function ribbon(g,sign,points,tail=false) {
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  const steps=tail?10:18;
  const verts=[],border=[],fill=[];
  for(let j=0;j<=steps;j++) {
    const t=j/steps,p=path.getPoint(t);
    const width=(tail?.029:.037)*(.72+.35*Math.sin(t*Math.PI)+t*.3);
    for(const [k,u] of [-1,-.84,0,.84,1].entries()) {
      const notch=tail && j===steps && k===2 ? .024 : 0;
      const fold=.007*(1-u*u)*Math.sin(t*Math.PI);
      const x=tail ? p.x+width*u*.83-notch*.65 : p.x+.009*u*Math.sin(t*5);
      const z=tail ? p.z-width*u*.55-notch : p.z+width*u;
      verts.push(x*sign,p.y+fold,z);
      if(k && j) {
        const i=j*5+k;
        (k===1||k===4?border:fill).push(i-6,i-1,i,i-6,i,i-5);
      }
    }
  }
  for(const [ids,c] of [[fill,0xffba48],[border,0xffeaa3]]) {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geo.setIndex(ids);
    geo.computeVertexNormals();
    g.add(new T.Mesh(geo,new T.MeshLambertMaterial({color:c})));
  }
}

function gift(scene,spot) {
  const {x,z,angle=0,color}=spot;
  const ink=dye(color,0x4d2135,.54), lidColor=dye(color,cream,.19);
  const root=group(scene,x,.018,z,angle);
  const base=group(root);
  box(base,caramel,0,.023,0,.588,.04,.515,.01);
  // A quilted insert hides the standing rig below the shoulders.
  box(base,dye(color,caramel,.47),0,.236,0,.552,.123,.48,.049);
  for (const sign of [-1,1]) {
    box(base,lidColor,sign*.223,.274,0,.104,.117,.471,.05);
    box(base,lidColor,0,.27,sign*.192,.415,.116,.091,.045);
  }
  for(let i=0;i<4;i++){
    const end=i%2===0, d=end?.26:.295, w=end?.59:.52;
    const wall=group(base,0,0,0,i*half);
    box(wall,0xedbc82,0,.186,d-.011,w,.371,.022,.006);
    box(wall,0xc18a5a,0,.188,d-.022,w-.034,.349,.004);
    box(wall,0xffdda1,0,.364,d-.011,w,.016,.025);
    box(wall,caramel,0,.03,d,w,.022,.004);
    box(wall,cream,0,.046,d,w,.006,.004);
    box(wall,caramel,0,.344,d,w,.012,.004);
    seal(group(wall,0,0,d),ink);
  }
  bake(base,card).castShadow=false;

  // The lid pivots on the upper edge of the back panel.
  const pivot=group(root,0,.375,-.273);
  const lid=group(pivot,0,0,.273);
  box(lid,lidColor,0,.022,0,.617,.043,.547,.012);
  box(lid,cream,0,.001,0,.57,.013,.497,.006);
  for(let i=0;i<4;i++){
    const end=i%2===0,d=end?.266:.301,w=end?.62:.532;
    const rim=group(lid,0,0,0,i*half);
    box(rim,color,0,-.004,d,w,.073,.018,.007);
    box(rim,ink,0,-.03,d+.009,w-.01,.005,.002);
    box(rim,0xffc553,0,.001,d+.009,.067,.078,.006);
    for (const s of [-1,1])
      box(rim,cream,s*.027,.001,d+.012,.004,.072,.001);
  }
  for (const angle of [0,half]) {
    const strip=group(lid,0,.046,0,angle);
    const len=angle?.62:.55;
    box(strip,gold,0,0,0,.067,.007,len,.003);
    for (const s of [-1,1]) box(strip,cream,.027*s,.004,0,.004,.002,len);
  }
  const bow=group(lid,0,.05,0,-.128);
  for(const s of [-1,1]) {
    ribbon(bow,s,[[0,.022,0],[.06,.077,-.006],[.136,.103,-.009],
      [.173,.079,.002],[.156,.036,.017],[.084,.012,.008],[.011,.016,0]]);
    ribbon(bow,s,[[0,.021,0],[.047,.034,.061],[.078,.016,.102],
      [.118,.008,.149],[.15,.026,.196]],true);
  }
  box(bow,0xf6a12e,0,.036,0,.079,.067,.09,.021);
  box(bow,0xffcf60,0,.038,.001,.055,.073,.095,.02);
  bake(pivot,card).castShadow=false;
  root.visible=false;
  return {root,pivot};
}

// Both the contact shadow and the selection halo have feathered edges.
function fringe(radiusX,radiusZ,rings,colour,power) {
  const c=new T.Color(colour), xyz=[],rgba=[],ids=[];
  const curve=v=>Math.sign(v)*Math.abs(v)**power;
  const n=48;
  for(const [radius,alpha] of rings) {
    const base=xyz.length/3;
    for(let i=0;i<n;i++){
      const a=2*Math.PI*i/n;
      xyz.push(radiusX*radius*curve(Math.sin(a)),0,radiusZ*radius*curve(Math.cos(a)));
      rgba.push(c.r,c.g,c.b,alpha);
      if(base){
        const j=base+i,k=base+(i+1)%n;
        ids.push(j-n,j,k,k,k-n,j-n);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
  geo.setIndex(ids);
  const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
  return new T.Mesh(geo,mat);
}

export function makeBoxes(scene,spots,reduced=false) {
  const shadow=fringe(.295,.26,[[0,.4],[.93,.4],[1.06,.26],[1.25,0]],0x482023,.37);
  const gifts=spots.map(spot=>{
    const giftModel=gift(scene,spot);
    const shade=shadow.clone();
    shade.position.y=.004;
    giftModel.root.add(shade);
    return giftModel;
  });
  const glow=fringe(.464,.464,[[.64,0],[.962,.41],[.984,1],[1.017,1],[1.04,.47],[1.23,0]],0xffcf34,1);
  glow.visible=false;
  glow.renderOrder=5;
  scene.add(glow);
  let time=0;
  function update(dt,observer,highlightIndex=-1,peekIndex=-1,mark) {
    time+=dt;
    glow.visible=false;
    if(mark?.kind&&Math.hypot(observer.x-mark.x,observer.z-mark.z)<6){
      glow.visible=true;
      glow.position.set(mark.x+.44*Math.sin(mark.angle),.031,mark.z+.44*Math.cos(mark.angle));
      glow.scale.setScalar(reduced?.82:.82+.038*Math.sin(time*4.6))
    }
    for(let i=0;i<gifts.length;i++) {
      const {root,pivot}=gifts[i];
      const dx=observer.x-root.position.x,dz=observer.z-root.position.z;
      root.visible=dx*dx+dz*dz<49;
      if(!root.visible){pivot.rotation.x=0;continue}
      const open=i===peekIndex;
      const target=open?-1.05:0;
      // Clear the ears in the first visible frame, then ease the lid back.
      if(open && pivot.rotation.x>-.83) pivot.rotation.x=-.83;
      pivot.rotation.x+=(target-pivot.rotation.x)*(reduced?1:1-Math.exp(-dt*17));
      if(Math.abs(target-pivot.rotation.x)<.001) pivot.rotation.x=target;
      if(i===highlightIndex){
        glow.visible=true;
        glow.position.set(root.position.x,.031,root.position.z);
        glow.scale.setScalar(reduced?1:1+.038*Math.sin(time*4.6));
        glow.material.opacity=reduced?1:.88+.12*Math.sin(time*4.6);
      }
    }
  }
  function reset() {
    time=0;
    glow.visible=false;
    for(const {root,pivot} of gifts) {
      root.visible=false;
      pivot.rotation.x=0;
    }
  }
  return {update,reset};
}
