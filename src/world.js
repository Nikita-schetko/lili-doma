import {nursery,door,niche,returnWidth,returnX,inReturn} from './nursery-layout.js';
import {opening,patioWindow} from './patio.js';
import {frontFrame} from './home-door-parts.js';
import * as T from 'three';
import {group,box,cyl,ball,rod,plane,plant,bake,solid,freeCache} from './kit.js';
import {floor,meadow} from './surfaces.js';
import {lounge} from './lounge.js';
import {playroom} from './playroom.js';
import {hall} from './hall.js';
import {kitchen} from './kitchen.js';
import {balcony} from './balcony.js';
import {bath,wc} from './bath.js';
const PI=Math.PI, H=2.85, ivory=0xfff2d9;
const galleryX=5.6875;
// Local openings use their distance from the centre of the wall before rotation.
export const rooms=[
  {id:'lounge',name:'Гостиная',x:0,z:-2.7,w:5.4,d:5.2,ry:-PI/2,make:lounge,color:0xf5c4a8,
    east:[[0,1.6]], west:[[-.6,2.54,'window']],sun:[-.68,.06,PI/2,2.05,3.8],bone:[-.84,-.46]},
  {id:'hall',name:'Прихожая',x:0,z:2.6,w:2.65,d:5.2,make:hall,color:0xf9dbbd,
    north:[[0,1.6]],east:[[-1.675,1.85,'pass']],south:[[0,1.104,'front']],bone:[.34,-1.47]},
  {id:'passage',name:'Коридор',x:galleryX,z:.925,w:8.725,d:1.85,color:0xfbe0bd,
    west:[[0,1.85,'pass']],north:[[4.425-galleryX,1.28],[returnX-galleryX,returnWidth,'pass']],
    south:[[2.5-galleryX,1.04],[4.475-galleryX,1.04]]},
  {id:'kitchen',name:'Кухня',x:4.425,z:-2.45,w:3.65,d:4.9,make:kitchen,color:0xced1d1,
    north:opening,south:[[0,1.28]],sun:[-.19,-.6,0,1.5,3.53],bone:[.55,-.7]},
  {id:'playroom',name:'Детская',...nursery,make:playroom,color:0xffdab4,
    north:[[0,2.16,'window']],south:[[returnX-nursery.x,returnWidth,'pass']],sun:[.1,-.88,0,2.03,3.5],bone:[.24,-.68]},
  {id:'balcony',name:'Балкон',x:4.425,z:-5.825,w:3.65,d:1.85,make:balcony,color:0xfff0d6,
    south:opening,north:[[0,3.54,'view']],
    east:[[0,1.68,'view']],west:[[0,1.68,'view']],sun:[-.06,0,0,3.4,1.8],bone:[-.82,-.12]},
  {id:'bath',name:'Ванная',x:2.5,z:2.95,w:2.35,d:2.2,ry:PI,make:bath,color:0xe4dfd8,south:[[0,1.04]]},
  {id:'wc',name:'Туалет',x:4.475,z:2.95,w:1.6,d:2.2,ry:PI,make:wc,color:0xffe1ce,south:[[0,1.04]]}
];
export function localPoint(r,x,z){
  const a=r.ry||0;return {x:r.x+x*Math.cos(a)+z*Math.sin(a),z:r.z+z*Math.cos(a)-x*Math.sin(a)}
}
const passage=rooms.find(r=>r.id==='passage');
export function roomAt(x,z){
  if(inReturn(x,z))return passage;
  for(const r of rooms){
    const a=r.id==='lounge',w=a?r.d:r.w,d=a?r.w:r.d;
    if (Math.abs(x-r.x)<=w*.5+.001 && Math.abs(z-r.z)<=d*.5+.001)return r;
  }
}
function lightFixture(g,x,z,style){
  const c=group(g,x,0,z);
  cyl(c,0xcf9571,0,H-.04,0,.11,.085,.071);
  if(!style){
    cyl(c,new T.MeshBasicMaterial({color:0xfff6d7}),0,H-.08,0,.145,.128,.06,24).userData.lamp=true;return;
  }
  cyl(c,0x715347,0,2.665,0,.009,.009,.35,6);
  cyl(c,0xffcf89,0,2.426,0,.11,.248,.24,24);
  for(let i=0;i<24;i++){
    let a=i*Math.PI/12;
    rod(c,0xffecd2,[Math.sin(a)*.11,2.55,Math.cos(a)*.11],[Math.sin(a)*.25,2.302,Math.cos(a)*.25],.014)
  }
  ball(c,new T.MeshBasicMaterial({color:0xfff4c9}),0,2.302,0,.213,.077,.213).userData.lamp=true;
}
function windowTrim(f,width,r,type){
  if(type==='glass'){if(r.id==='kitchen')patioWindow(f,width);return}
  const patio=type==='view', base=patio?.046:.85, top=2.56;
  const frame=0xfff9e9;
  // What one sees through it is drawn by street-view.js.
  const pane=group(f,0,(top+base)/2,.005);pane.updateWorldMatrix(true,false);panes.push({m:pane.matrixWorld.clone(),w:width,h:top-base,room:r.id});pane.removeFromParent();
  for(const side of [-1,1])box(f,frame,side*(width/2-.027),(base+top)/2,.046,.055,top-base,.094,.007);
  for(const h of [base,top])box(f,frame,0,h,.04,width,.072,.084,.01);
  const n=patio?Math.ceil(width/1.26):2;
  for(let i=1;i<n;i++)box(f,frame,(i/n-.5)*width,(base+top)/2,.05,.058,top-base,.082,.006);
  if(patio){
    box(f,frame,0,1.19,.106,width,.047,.05,.009);
    for(let i=-width/2+.1;i<width/2;i+=.167)cyl(f,frame,i,.615,.113,.0115,.0115,1.15,7);
    return;
  }
  if(r.id==='balcony')return;
  box(f,frame,0,.822,.108,width+.13,.057,.26,.014);
  {
    box(f,0xfff9ee,0,.435,.115,width*.671,.517,.147,.02);
    for(let i=-5;i<=5;i++)box(f,0xd0bcac,0,.675-i*.001,.119+.009*i,width*.645,.05,.004);
    for(let i of [-1,1])cyl(f,0xe4d6c4,i*width*.253,.124,.101,.016,.017,.242);
  }
  if(r.id==='playroom'){
    for(let k=0;k<4;k++)box(f,k%2?0xd7af83:0xe0bb8d,0,2.69-k*.111,.084,width+.09,.147,.079,.022);
    plant(f,.555,.852,.13,.88,0x74b4ab,false);plant(f,-.65,.852,.125,1.02,0xf4b59a,true);
    box(f,0xfcdd8e,0,.93,.16,.094,.15,.078,.008);
    for(let k of [-1,1])box(f,0xdc735a,.03*k,1.03,.16,.102,.019,.104,.005).rotation.z=-.76*k;

  }
  if(r.id!=='playroom'){
    for(let dir of [-1,1])curtain(f,dir*(width/2-.086));
  }
}
function curtain(g,x){
  const f=group(g,x,0,.143);
  for(let i=0;i<6;i++)cyl(f,i%2?0xfff5df:0xffe5d0,(i-2.5)*.061,1.372,i%2*.041,.04,.056,2.58,9)
}
function wall(r,shell,trim,side,x,z,length,yaw,sign){
  const a=group(shell,x,0,z,yaw),b=group(trim,x,0,z,yaw);
  function locate(x,z,w,d,h){
    const flip=Math.abs(Math.sin(yaw))>.5;
    solid(shell,a.position.x+x*Math.cos(yaw)+z*Math.sin(yaw),a.position.z+z*Math.cos(yaw)-x*Math.sin(yaw),flip?d:w,flip?w:d,h);
  }
  function panel(start,end,bottom=0,top=H){
    const mid=(start+end)/2,l=end-start;
    if(l<.001)return;
    box(a,r.color,mid,(bottom+top)/2,.017,l,top-bottom,.034);
    if(bottom===0&&top===H&&((r.id==='hall'&&side==='east')||(r.id==='lounge'&&side==='south')||(r.id==='playroom'&&side==='east'))){
      meadow(a,mid,l,r.color);
    }
    if(bottom===0){
      if(!gaps.some(g=>g[2]==='front'))locate(mid,.018,l,.04,H);
      if (top>.14){
        box(a,ivory,mid,.056,.045,l,.11,.047);
        box(a,0xfff4dd,mid,.12,.045,l,.024,.055,.005);
      }
    }
    if (top===H) box(a,ivory,mid,H-.04,.028,l,.081,.077)
  }
  let last=-length/2;
  const gaps=(r[side]||[]).map(([cx,w,type])=>[cx*sign,w,type]).sort((a,b)=>a[0]-b[0]);
  for(const [cx,w,type] of gaps){
    const u=cx-w/2,v=cx+w/2;panel(last,u);
    const f=group(b,cx);
    if(type==='window'||type==='view'||type==='glass'){
      panel(u,v,0,type==='view'?.046:.85);panel(u,v,2.56,H);
      windowTrim(f,w,r,type);
      if(type==='window')locate(cx,.11,w*.68,.23,.74);
      if(type==='glass'&&r.id==='kitchen')locate(cx,.11,w,.22,.74);
    }else if(type==='front'){
      // The leaf in it moves, see home-door.js. For the feet the whole wall is one piece as before.
      panel(u,v,2.05,H);locate(0,.018,length,.04,H);frontFrame(a)
    }else if(type!=='pass'){
      const h=type==='balcony'?2.56:2.24;
      panel(u,v,h,H);
      if(type==='balcony'){
        const frame=0xf8f8f6;
        for(const dir of [-1,1])box(a,frame,cx+dir*(w/2-.021),h/2,.027,.061,h,.081,.006);
        box(a,frame,cx,h-.018,.027,w,.067,.081,.004);
        box(a,frame,cx,.036,.048,w,.054,.11,.005);
        if(r.id==='kitchen'){
          box(a,frame,cx,.022,.147,w+.03,.033,.105,.006);
          box(a,frame,cx-.417,h+.019,.093,w+.945,.048,.18,.006);
        }
      }else{
        for(let dir of [-1,1]){
          box(a,ivory,cx+dir*(w/2+.01),h/2,.04,.092,h,.099,.012);
          box(a,0xedceae,cx+dir*(w/2+.052),h/2,.062,.016,h,.069,.003);
        }
        box(a,ivory,cx,h,.04,w+.112,.108,.097,.01);
      }
    }
    last=v;
  }
  panel(last,length/2);
}
// The L-shaped end of the corridor runs alongside the bunk. The door in
// the inner wall opens directly into the room, flush with the recess mouth.
function nurseryEntrance(r,shell,decor){
  const length=r.w/2+niche.left,mid=niche.left-length/2;
  const gap=[[door.x-mid,door.width]];
  wall({...r,south:gap},shell,decor,'south',mid,door.z,length,PI,-1);
  wall({...passage,north:gap},shell,decor,'north',mid,door.z,length,0,1);
  for(const dir of [-1,1]){
    box(shell,ivory,door.x+dir*(door.width/2+.01),1.12,door.z,.089,2.24,.103,.004);
  }
  box(shell,ivory,door.x,2.24,door.z,door.width+.096,.097,.101,.004);
  lightFixture(decor,returnX-nursery.x,2.031,false);
}
function gallery(g){
  // Small framed paper cutouts mark the corridor leading to the child's room.
  const f=group(g,2.48,1.385,.88,PI);
  for(const [j,color] of [0xeaa474,0x7cc5bc,0xfa8680].entries()){
    let a=group(f,(j-1)*.74,0,.006);
    box(a,0xb27749,0,0,0,.581,.68,.05,.013);
    box(a,0xfff3d8,0,0,.026,.537,.635,.016);
    box(a,[0xfbe1c4,0xceece3,0xfddfc9][j],0,0,.038,.452,.55,.01);
    for(let i=0;i<7;i++){
      const theta=PI*i/3.5;
      ball(a,color,.101*Math.sin(theta),.101*Math.cos(theta),.05,.051,.091,.013).rotation.z=-theta;
    }
    ball(a,0xffcd5a,0,0,.067,.057,.057,.018);
  }
  for(const x of [-2.9,0,2.9])lightFixture(g,x,0,false);
}
let panes=[];
export function buildWorld(scene,rugs=[],glass=[]){
  panes=glass;
  const blocks=[];
  for(const r of rooms){
    const root=group(scene,r.x,0,r.z,r.ry||0),decor=group(root),shell=group(root);
    r.root=root;
    if(r.make)r.make(decor);
    if(r.id==='playroom'){
      nurseryEntrance(r,shell,decor);
      lightFixture(decor,0,(door.z-r.d/2)/2,true);
    }else if(r.id==='passage')gallery(decor);
    else if(!['balcony','kitchen'].includes(r.id))lightFixture(decor,0,0,r.id==='lounge');
    wall(r,shell,decor,'north',0,-r.d/2,r.w,0,1);
    wall(r,shell,decor,'south',0,r.d/2,r.w,PI,-1);
    wall(r,shell,decor,'east',r.w/2,0,r.d,-PI/2,1);
    wall(r,shell,decor,'west',-r.w/2,0,r.d,PI/2,-1);
    box(shell,0xfff6e4,0,H+.025,0,r.w,.05,r.d);
    floor(root,r,decor.userData.blocks||[]);
    for(const b of decor.userData.rugs||[]){
      const p=localPoint(r,b.x,b.z),flip=r.id==='lounge';
      rugs.push({x:p.x,z:p.z,w:flip?b.d:b.w,d:flip?b.w:b.d})
    }
    for(const part of [shell,decor]){
      for(const b of part.userData.blocks||[]){
        const p=localPoint(r,b.x,b.z),flip=r.id==='lounge',w=flip?b.d:b.w,d=flip?b.w:b.d;
        blocks.push({x:p.x,z:p.z,w,d,h:b.h,x0:p.x-w/2,x1:p.x+w/2,z0:p.z-d/2,z1:p.z+d/2,wall:b.h===H,id:r.id});
      }
    }
    const surfaces=bake(shell);surfaces.castShadow=false;
    bake(decor);
    r.decor=decor;
    // Freeze static nodes, retaining only a few transforms per room.
    root.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false});
  }
  // Two gaps between the furniture, just wide enough to fall into from above, and the pot in the corner with higher
  // things all round it: no way out for a finger or the stick. Whoever hops off the end of the sofa slides along them. tests/home-wild.mjs finds such places.
  for(const [id,x,z] of [['lounge',2.26,-5.04],['lounge',1.84,-5.04],['playroom',6.605,-5.055]])blocks.push({x,z,w:.02,d:.02,h:1.6,x0:x-.01,x1:x+.01,z0:z-.01,z1:z+.01,wall:false,id});
  freeCache();return blocks;
}
