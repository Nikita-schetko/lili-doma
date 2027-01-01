import * as T from 'three';
import {group,cyl,torus,ball,box} from '../kit.js';
import {unpack} from './pancakes-ink.js';
const {sin,cos,PI}=Math;
function disk(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,PI*2);c.fill()}
function line(c,path,color,width,dy=0){
  c.lineWidth=width;c.lineCap=c.lineJoin='round';c.strokeStyle=color;c.beginPath();
  const points=path.map(([x,y])=>[256+x*248,256+y*248+dy]);
  const a=points[0];c.moveTo(...a);
  for(let i=1;i<points.length-1;i++){
    const b=points[i],d=points[i+1];c.quadraticCurveTo(...b,(b[0]+d[0])/2,(b[1]+d[1])/2)
  }
  const end=points[points.length-1];c.lineTo(end[0]+.01,end[1]);c.stroke()
}
function berry(c,x,y){
  disk(c,x+3,y+4,29,'#87333062');
  const p=c.createRadialGradient(x-10,y-12,1,x,y,30);
  p.addColorStop(0,'#a1b6ef');p.addColorStop(.52,'#424795');p.addColorStop(1,'#181437');disk(c,x,y,28,p);
  c.beginPath();for(let i=0;i<10;i++){
    const a=i*PI/5,r=i%2?5:12;c.lineTo(x+4+r*cos(a),y-5+r*sin(a))
  }
  c.fillStyle='#262453';c.fill();disk(c,x-12,y-14,4,'#f2f5ffbc')
}
export function decorate(c,type,p){
  const [x,y]=p[0].map(a=>256+a*248);
  if(type===1||type===2){
    line(c,p,'#7a27168a',25,3);line(c,p,type===1?'#96431e':'#a71043',23);
    line(c,p,type===1?'#b45621':'#df1c44',17);line(c,p,type===1?'#cf7635':'#ff6979',5,-4)
  }else if(type===3)berry(c,x,y);
  else if(type===4){
    disk(c,x+4,y+5,42,'#bf5e335e');disk(c,x,y,41,'#ffed98');disk(c,x,y,35,'#fff5c3');
    for(let i=0;i<6;i++)disk(c,x+13*sin(i*1.047),y+13*cos(i*1.047),3.8,'#cc8f43')
  }else if(type===5){
    for(const k of [-1,1])line(c,[[k*.62,-.16],[k*.50,-.57],[k*.18,-.31]],'#8d3c19',23);
    line(c,[[-.29,.18],[-.18,.31],[0,.18],[.18,.31],[.29,.18]],'#934420',19);
    disk(c,191,238,22,'#85331e');disk(c,321,238,22,'#85331e');disk(c,256,287,16,'#8c3514')
  }else if(type===6){
    const path=[];for(let i=0;i<=44;i++){const a=i*PI/22;path.push([.044*16*sin(a)**3,-.043*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))])}
    line(c,path,'#9e481d',27);line(c,path,'#be6927',16,-2)
  }
}
export function paintCake(c,seed,marks,preview=null,secret=false){
  let n=seed||7;const rnd=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
  const grad=c.createRadialGradient(227,214,6,256,256,278);grad.addColorStop(0,'#ffe097');grad.addColorStop(.65,'#f9ba59');grad.addColorStop(.88,'#e39642');grad.addColorStop(.97,'#ab5926');grad.addColorStop(1,'#71351d');
  c.clearRect(0,0,512,512);
  if(!secret){
    c.fillStyle=grad;c.fillRect(0,0,512,512);
    for(let i=0;i<1250;i++){const a=rnd()*PI*2,r=Math.sqrt(rnd())*256,b=2+rnd()**3*16;disk(c,256+r*cos(a),256+r*sin(a),b,i%4===0?'#fff7b855':'#b761182d')}
    for(let i=0;i<110;i++){const x=rnd()*512,y=rnd()*512,r=rnd()*4+.6;disk(c,x,y+2,r,'#ffdf8d');disk(c,x,y,r,'#ac5823')}
  }
  for(const {type,data} of marks)decorate(c,type,unpack(data));
  if(preview&&preview.p.length)decorate(c,preview.type,preview.p);
  if(secret){
    c.globalCompositeOperation='source-in';c.fillStyle='#ffdd99';c.fillRect(0,0,512,512);c.globalCompositeOperation='source-over'
  }
}
// The top of the pancake is its own little drawing, in the same orientation
// in the pan, in flight, on a plate and in the book.
export function makeCake(parent){
  const root=group(parent),canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const c=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const skin=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide});
  const disc=new T.Mesh(new T.CircleGeometry(.149,64),skin);
  disc.rotation.x=-PI/2;disc.position.y=.007;root.add(disc);
  const base=cyl(root,0xd78c3a,0,0,0,.149,.147,.012,48);
  let last='';
  return {root,canvas,skin,update(g,preview,secret,hide){
    const stamp=[g.q.sid,g.art.dirty,secret,hide].join(':');
    if(preview||stamp!==last){
      last=preview?'':stamp;
      paintCake(c,g.q.sid,hide?[]:g.art.marks(true),preview,secret);map.needsUpdate=true
    }
    base.visible=!secret
  },dispose(){skin.dispose();disc.geometry.dispose();map.dispose()}}
}
export function platter(root){
  const p=group(root);cyl(p,0x73a6ae,0,0,0,.206,.162,.023,48);
  cyl(p,0xfff9e3,0,.013,0,.201,.19,.007,48);
  for(const [r,color] of [[.197,0x55b0b3],[.167,0x73c4ce]])torus(p,color,0,.018,0,r,.0038).rotation.x=PI/2;
  for(let i=0;i<24;i++)ball(p,0x78bcca,.183*cos(PI*i/12),.016,.183*sin(PI*i/12),.006,.003,.006);
  return p
}
export function fryingPan(root){
  const p=group(root);
  cyl(p,0x4f4b5b,0,0,0,.174,.148,.023,48);
  torus(p,0x282638,0,.015,0,.169,.008).rotation.x=PI/2;
  torus(p,0xa8a1a2,0,.023,0,.169,.0025).rotation.x=PI/2;
  const handle=group(p,0,0,0,-1.14);box(handle,0xaeb2b2,0,.007,.185,.046,.016,.09,.005);
  box(handle,0xa9472d,0,.018,.263,.056,.034,.137,.016);box(handle,0xe8854a,0,.031,.257,.043,.014,.127,.006);
  for(const x of [-.014,.014])ball(handle,0xb4afac,x,.012,.147,.005,.003,.005);
  return p
}
