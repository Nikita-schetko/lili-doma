import * as T from 'three';
import {group,ball,box,cyl,torus,rod,bake,texture} from '../kit.js';
import {shadowMap} from '../surfaces.js';
import {bunkIcons} from './bunk-icons.js';
import {bunkGaps,bunkRecipes} from './bunk-sounds.js';
import {beds,states,crate} from './bunk.js';
import * as F from './bunk-films.js';

// The upper bunk, see bunk.js: the soft things, the blanket that is a slide, the tent and its shadows, the book
// with the torch, the basket on its rope, the ring on the floor. At rest nothing of it is drawn: the pillow
// lies there as a baked piece of the room, the rest is hidden in the bed.
export {bunkIcons,bunkGaps,bunkRecipes};
const {PI,sin,cos,min,max,abs,hypot,atan2,exp,floor}=Math,tau=PI*2;
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),ink=0x4a3340;

// ---- Three things to throw. Each says something of its own when it lands, see event().
function pillowShape(){
  const geo=new T.SphereGeometry(1,16,10),p=geo.attributes.position,round=x=>Math.sign(x)*Math.pow(abs(x),.54);
  for(let i=0;i<p.count;i++){const a=round(p.getX(i)),v=round(p.getY(i)),c=round(p.getZ(i)),fold=sin(a*10+c)*.017+sin(a*18+c*4)*.013;p.setXYZ(i,a*.235*(1+.03*sin(c*5+a*2)),.066*(v*(1+fold)+.13*a*a+.09*c*c),c*.30*(1+fold))}
  geo.computeVertexNormals();return geo
}
function pillow(g){const m=new T.Mesh(pillowShape(),new T.MeshLambertMaterial({color:0xd99077}));g.add(m);for(const s of [-1,1])for(const e of [-1,1])ball(g,0xf6cdb4,s*.218,.01,e*.278,.022)}
// A rubber chicken: thin neck, long legs, and eyes that look past each other.
function chicken(g){
  const yellow=0xffd24a,orange=0xf28a2e,red=0xe8483f;
  ball(g,yellow,0,-.03,0,.085,.105,.075).rotation.x=.15;cyl(g,yellow,0,.09,.01,.032,.05,.12,10);ball(g,yellow,0,.165,.018,.052,.05,.05);
  cyl(g,orange,0,.155,.088,.004,.024,.06,8).rotation.x=PI/2;for(let i=0;i<3;i++)ball(g,red,0,.215-.004*i*i,.036-.026*i,.013,.02,.013);ball(g,red,0,.118,.062,.011,.02,.01);
  for(const s of [-1,1]){ball(g,0xffffff,s*.03,.182,.052,.019);ball(g,ink,s*.034+.004,.182+s*.006,.067,.0085);ball(g,0xf5bd2c,s*.088,-.02,-.004,.02,.065,.045).rotation.z=s*.35;rod(g,orange,[s*.035,-.11,0],[s*.045,-.235,.015],.0095);for(const k of [-1,0,1])rod(g,orange,[s*.045,-.235,.015],[s*.045+k*.022,-.243,.055],.0075)}
}
function frog(g){
  const green=0x74bf52,light=0xd7efa6,dark=0x4d9a3c;
  ball(g,green,0,0,0,.115,.075,.10);ball(g,light,0,-.012,.028,.094,.055,.082);
  for(const s of [-1,1]){
    ball(g,green,s*.055,.078,.035,.036);ball(g,0xfffdf2,s*.057,.086,.058,.025);ball(g,ink,s*.050,.084,.079,.011,.014,.008);ball(g,0xf29aa4,s*.082,.012,.078,.014,.009,.008);
    rod(g,green,[s*.095,-.035,-.02],[s*.16,-.09,.03],.021);ball(g,dark,s*.168,-.105,.045,.03,.014,.036);rod(g,green,[s*.075,-.045,.05],[s*.095,-.11,.085],.016);ball(g,dark,s*.098,-.12,.092,.022,.012,.024)
  }
  let was=null;for(let i=0;i<=8;i++){const a=-1.05+i*.2625,p=[.078*sin(a),.020-.026*cos(a),.104-.032*abs(sin(a))];if(was)rod(g,0xb23c4c,was,p,.0055);was=p}
}
// The basket for Lili, with its handle.
function wicker(g){
  cyl(g,0xd9a466,0,.10,0,.25,.20,.20,20);cyl(g,0x8a5a35,0,.197,0,.225,.225,.006,20);for(let i=0;i<4;i++)torus(g,i%2?0xc48a4e:0xe6bb80,0,.03+i*.05,0,.208+.0125*i,.014).rotation.x=PI/2;
  torus(g,0xc07f45,0,.205,0,.25,.02).rotation.x=PI/2;for(const s of [-1,1])rod(g,0xf3e3c4,[s*.245,.20,0],[0,.86,0],.009);torus(g,0xf6b73c,0,.885,0,.026,.009);
  // A bow in front.
  for(const s of [-1,1])ball(g,0xe95f7d,s*.045,.16,-.245,.042,.028,.014).rotation.z=s*.5;ball(g,0xc8405f,0,.16,-.25,.017)
}
const made=(scene,build)=>{const g=group(scene);build(g);const m=bake(g);m.castShadow=false;m.receiveShadow=false;g.visible=false;return g};

// ---- Cloth: a grid of points that is laid anew in every frame.
function cloth(nu,nv,material,tint){
  const n=nu*nv,geo=new T.BufferGeometry(),pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),col=tint?new Float32Array(n*3):null,index=[],c=new T.Color();
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const o=j*nu+i;uv[o*2]=i/(nu-1);uv[o*2+1]=j/(nv-1);if(tint){tint(c,i/(nu-1),j/(nv-1));col[o*3]=c.r;col[o*3+1]=c.g;col[o*3+2]=c.b}if(i&&j)index.push(o,o-1,o-nu,o-1,o-nu-1,o-nu)}
  geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(nor,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2));if(col)geo.setAttribute('color',new T.BufferAttribute(col,3));geo.setIndex(index);
  const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.visible=false;
  return {mesh,pos,uv,done(){geo.attributes.position.needsUpdate=true;geo.computeVertexNormals()}}
}

// ---- What the hands show in the light of the torch. `t` runs, nothing here stands still. Drawn on a sheet of 320 by 256.
const shadows=[
  // Two ears that listen.
  (c,t)=>{oval(c,160,178,46,40);for(const s of [-1,1]){c.save();c.translate(160+s*20,148);c.rotate(s*(.16+.16*max(0,sin(t*3+s)))+.05*sin(t*5));oval(c,0,-46,13,50);c.restore()}oval(c,160,236,58,42);oval(c,208+3*sin(t*9),236,14,14);hole(c,176,170,6)},
  // A dog who has a lot to say.
  (c,t)=>{const j=max(0,sin(t*7))*.42;oval(c,142,132,50,44);c.save();c.translate(166,140);c.rotate(-.10-j*.35);bar(c,0,-20,82,24);oval(c,80,-14,11,9);c.restore();c.save();c.translate(162,152);c.rotate(.10+j);bar(c,0,-6,62,17);c.restore();c.save();c.translate(112,112);c.rotate(.5+.25*sin(t*7));oval(c,-4,26,16,38);c.restore();bar(c,96,150,58,106);hole(c,156,118,6)},
  // Two wings, over the whole sky.
  (c,t)=>{const x=160+66*sin(t*.9),y=122+22*sin(t*1.7),a=sin(t*8);c.save();c.translate(x,y);oval(c,0,8,20,30);oval(c,0,-26,14,13);for(const s of [-1,1]){c.save();c.scale(s,1);c.rotate(-.35*a);c.beginPath();c.moveTo(8,-10);c.quadraticCurveTo(54,-62-22*a,104,-22-30*a);c.quadraticCurveTo(84,-6-16*a,88,8-14*a);c.quadraticCurveTo(66,2-8*a,64,20-6*a);c.quadraticCurveTo(40,8,10,26);c.fill();c.restore()}c.restore()},
  // The goose who has swallowed a trumpet.
  (c,t)=>{const j=max(0,sin(t*4.2)),n=.06*sin(t*2.1);c.save();c.translate(120,256);c.rotate(n);c.beginPath();c.moveTo(-34,0);c.quadraticCurveTo(-16,-110,18,-160);c.lineTo(58,-146);c.quadraticCurveTo(24,-84,44,0);c.fill();oval(c,40,-160,33,28);c.save();c.translate(62,-160);c.rotate(-.10-.30*j);tri(c,0,-13,96,2,0,12);c.restore();c.save();c.translate(60,-150);c.rotate(.12+.42*j);tri(c,0,-9,82,0,0,11);c.restore();hole(c,46,-168,6);c.restore()},
  // A snail in a great hurry.
  (c,t)=>{const x=300-((t*34)%380),b=6*abs(sin(t*4));c.save();c.translate(x+20,214);oval(c,0,-58-b*.4,52,50);c.beginPath();c.moveTo(62,18);c.quadraticCurveTo(-20,30,-74-b,16);c.quadraticCurveTo(-92-b,-8,-84-b,-48);c.quadraticCurveTo(-70-b,-62,-60-b,-44);c.quadraticCurveTo(-62,-8,10,-8);c.fill();for(const s of [0,1]){c.lineWidth=6;c.beginPath();c.moveTo(-72-b,-50);c.lineTo(-84-b+s*22,-82+5*sin(t*6+s*2));c.stroke();oval(c,-84-b+s*22,-84+5*sin(t*6+s*2),7,7)}c.globalCompositeOperation='destination-out';c.lineWidth=6;c.beginPath();for(let i=0;i<=40;i++){const a=i*.36+t*.4,r=5+i*.95;c.lineTo(cos(a)*r,-58-b*.4+sin(a)*r)}c.stroke();c.globalCompositeOperation='source-over';c.restore()},
  // Something with horns grows and grows. Then it puts its tongue out.
  (c,t)=>{const k=smooth(min(1,t/1.6)),w=.05*sin(t*6),lick=smooth((t-1.8)*3)*(.7+.3*sin(t*9));c.save();c.translate(160,270);c.scale(k*.94,k*.9);c.rotate(w);oval(c,0,-110,92,100);for(const s of [-1,1]){c.save();c.scale(s,1);c.beginPath();c.moveTo(34,-196);c.quadraticCurveTo(60,-262,96,-244);c.quadraticCurveTo(82,-216,72,-172);c.fill();c.save();c.translate(92,-70);c.rotate(-.6+.4*sin(t*7));bar(c,0,-10,66,22);for(let i=-1;i<2;i++)oval(c,68,i*11,12,6);c.restore();c.restore();hole(c,s*32,-142,s>0?17:13);oval(c,s*32+5*sin(t*2),-142,6,6)}c.globalCompositeOperation='destination-out';c.beginPath();c.moveTo(-46,-92);c.quadraticCurveTo(0,-44,46,-92);c.quadraticCurveTo(0,-70,-46,-92);c.fill();c.globalCompositeOperation='source-over';if(lick>0)oval(c,8,-66+20*lick,13,22*lick+1);c.restore()}
];
function oval(c,x,y,a,b){c.beginPath();if(c.ellipse)c.ellipse(x,y,max(.1,a),max(.1,b),0,0,tau);else c.arc(x,y,a,0,tau);c.fill()}
function tri(c,a,b,d,e,f,g){c.beginPath();c.moveTo(a,b);c.quadraticCurveTo(d*.7,(b+e)/2-3,d,e);c.quadraticCurveTo(d*.7,(g+e)/2+3,f,g);c.fill()}
function bar(c,x,y,w,h){const r=min(w,h)/2;c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.arc(x+w-r,y+r,r,-PI/2,PI/2);c.lineTo(x+r,y+h);c.arc(x+r,y+h-r,r,PI/2,PI*1.5);c.fill()}
function hole(c,x,y,r){c.save();c.globalCompositeOperation='destination-out';oval(c,x,y,r,r);c.restore()}

// ---- The book: pictures on both pages, one story in six spreads. Nothing to read in it.
const pagesDrawn=[
  c=>{sky(c,'#bfe6f5');hills(c,'#9ed07b');sun(c,206,30);house(c,64,78);cat(c,190,84,'#f0a04b')},
  c=>{sky(c,'#a8d8ef');c.fillStyle='#3f8fb5';c.fillRect(0,84,256,44);boat(c,86,82);cat(c,86,64,'#f0a04b',.7);fish(c,196,106,'#ef6a5b');fish(c,160,114,'#ffd24a')},
  c=>{sky(c,'#23264f');stars(c);rocket(c,96,60);moon(c,204,40,22)},
  c=>{sky(c,'#3a3568');stars(c);c.fillStyle='#d8d3c4';oval(c,128,146,150,52);dragon(c,176,82);cat(c,70,92,'#f0a04b')},
  c=>{sky(c,'#ffd9a8');c.fillStyle='#d98b4a';oval(c,128,140,150,44);dragon(c,168,84);cat(c,112,86,'#f0a04b');heart(c,140,34,17)},
  c=>{sky(c,'#1f2147');stars(c);moon(c,60,40,24);c.fillStyle='#7b6fb8';bar(c,110,84,128,30);c.fillStyle='#fff3dc';bar(c,116,70,40,22);cat(c,136,74,'#f0a04b',.8,true);c.fillStyle='#8f84cc';bar(c,146,80,92,32)}
];
const sky=(c,a)=>{c.fillStyle=a;c.fillRect(0,0,256,128)},hills=(c,a)=>{c.fillStyle=a;oval(c,60,136,110,46);oval(c,200,140,110,44)},sun=(c,x,y)=>{c.fillStyle='#ffd24a';oval(c,x,y,17,17)};
const stars=c=>{c.fillStyle='#ffeaa0';for(let i=0;i<22;i++)oval(c,(i*73)%256,(i*37)%92,1.4+(i%3)*.6,1.4+(i%3)*.6)},moon=(c,x,y,r)=>{c.fillStyle='#ffe9a6';oval(c,x,y,r,r);c.fillStyle='#e3c67c';oval(c,x-r*.3,y-r*.2,r*.2,r*.2);oval(c,x+r*.3,y+r*.3,r*.26,r*.26)};
function house(c,x,y){c.fillStyle='#fff3dc';c.fillRect(x-22,y-20,44,36);c.fillStyle='#e8646b';c.beginPath();c.moveTo(x-30,y-18);c.lineTo(x,y-46);c.lineTo(x+30,y-18);c.fill();c.fillStyle='#7fb6d8';c.fillRect(x-7,y-10,14,14)}
function cat(c,x,y,a,k=1,sleep=false){c.save();c.translate(x,y);c.scale(k,k);c.fillStyle=a;oval(c,0,12,17,15);oval(c,0,-8,14,12);for(const s of [-1,1]){c.beginPath();c.moveTo(s*4,-17);c.lineTo(s*13,-27);c.lineTo(s*14,-10);c.fill()}c.fillStyle='#4a3340';for(const s of [-1,1])if(sleep)c.fillRect(s*5-3,-8,6,2);else oval(c,s*5,-9,2,2.6);c.fillStyle='#e8717a';oval(c,0,-4,2,1.4);c.restore()}
function fish(c,x,y,a){c.fillStyle=a;oval(c,x,y,13,8);c.beginPath();c.moveTo(x+10,y);c.lineTo(x+22,y-8);c.lineTo(x+22,y+8);c.fill();c.fillStyle='#4a3340';oval(c,x-6,y-2,1.8,1.8)}
function boat(c,x,y){c.fillStyle='#b5673a';c.beginPath();c.moveTo(x-38,y-4);c.lineTo(x+38,y-4);c.lineTo(x+24,y+16);c.lineTo(x-24,y+16);c.fill();c.fillStyle='#fff';c.beginPath();c.moveTo(x+20,y-52);c.lineTo(x+20,y-10);c.lineTo(x+48,y-12);c.fill()}
function rocket(c,x,y){c.save();c.translate(x,y);c.rotate(.6);c.fillStyle='#ffb52e';tri(c,-9,30,0,62,9,30);c.beginPath();c.moveTo(-9,30);c.lineTo(0,60);c.lineTo(9,30);c.fill();c.fillStyle='#ef5148';for(const s of [-1,1]){c.beginPath();c.moveTo(s*12,8);c.lineTo(s*26,34);c.lineTo(s*10,30);c.fill()}c.fillStyle='#f4f1ea';oval(c,0,0,16,36);c.fillStyle='#ef5148';c.beginPath();c.moveTo(-13,-20);c.quadraticCurveTo(0,-50,13,-20);c.fill();c.fillStyle='#7fc4e8';oval(c,0,-4,9,9);c.fillStyle='#f0a04b';oval(c,0,-3,6,5);c.restore()}
function dragon(c,x,y){c.fillStyle='#5cb074';oval(c,x,y,30,22);oval(c,x+22,y-26,18,15);bar(c,x+8,y-26,18,30);c.beginPath();c.moveTo(x-26,y);c.quadraticCurveTo(x-60,y+6,x-52,y-24);c.quadraticCurveTo(x-44,y-4,x-20,y+14);c.fill();c.fillStyle='#ffd24a';for(let i=0;i<4;i++){c.beginPath();c.moveTo(x-22+i*12,y-16-(i>2?8:0));c.lineTo(x-15+i*12,y-32-(i>2?8:0));c.lineTo(x-9+i*12,y-17-(i>2?8:0));c.fill()}c.fillStyle='#4a3340';oval(c,x+26,y-30,2.5,3);c.strokeStyle='#4a3340';c.lineWidth=2;c.beginPath();c.arc(x+30,y-24,6,.2,1.6);c.stroke()}
function heart(c,x,y,r){c.fillStyle='#e8646b';c.beginPath();c.moveTo(x,y+r);c.bezierCurveTo(x-r*2,y-r*.2,x-r,y-r*1.3,x,y-r*.4);c.bezierCurveTo(x+r,y-r*1.3,x+r*2,y-r*.2,x,y+r);c.fill()}

const drape=lit=>texture(256,256,(c,w,h)=>{
  c.fillStyle=lit?'#ffcf7d':'#4f78c9';c.fillRect(0,0,w,h);const pts=(x,y,r)=>{c.beginPath();for(let i=0;i<10;i++){const a=i*PI/5-PI/2,q=i%2?r*.46:r;c.lineTo(x+cos(a)*q,y+sin(a)*q)}c.fill()};
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){const x=32+i*64+(j%2)*32,y=32+j*64;for(const d of [0,-256]){c.fillStyle=lit?(i+j)%3?'#ffe9b4':'#ffb98a':(i+j)%3?'#ffe08a':'#ffb7c8';pts(x+d,y,(i*3+j)%2?13:9)}}
  c.fillStyle='rgba(255,255,255,.10)';for(let i=0;i<w;i+=4)c.fillRect(i,0,1,h);for(let i=0;i<h;i+=4)c.fillRect(0,i,w,1)
});
const smoothSpot=()=>texture(128,128,(c,w)=>{const g=c.createRadialGradient(64,64,2,64,64,63);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,w)});

export function bunkParts({scene,lightDevice,models,loose,tools,world}){
  const root=group(scene);root.name='Bunk';
  // Flat below the sheet: the baked piece is away, without a draw call. Boxes in the coordinates of the room.
  const away=new T.Matrix4().set(1,0,0,0, 0,0,0,1.74, 0,0,1,0, 0,0,0,1);
  const bakedPillow=loose('playroom',[1.185,1.787,1.675],[1.77,2.1,2.562]),bakedQuilt=loose('playroom',[.246,1.787,1.675],[1.175,2.1,2.562]);
  const toys=[pillow,chicken,frog].map(b=>made(root,b)),spins=[0,0,0],lasts=toys.map(()=>V());
  const soft=shadowMap(),spot=new T.MeshBasicMaterial({map:soft,transparent:true,color:0x4b2434,depthWrite:false});
  const flat=(mat,order)=>{const m=new T.Mesh(new T.PlaneGeometry(1,1),mat);m.rotation.x=-PI/2;m.renderOrder=order;m.visible=false;root.add(m);return m};
  const shades=toys.map(()=>flat(spot.clone(),4));
  // The things that are made when they are wanted for the first time.
  let basket=null,ropes=null,ring=null,dots=null,sheet=null,tent=null,stage=null,glow=null,book=null;
  const P=V(),Q=V(),R=V(),qa=new T.Quaternion(),mat4=new T.Matrix4(),X=V(),Y=V(),Z=V(),path={},one=V(1,1,1);
  const where=(o,to)=>{o.updateWorldMatrix(true,false);return to.setFromMatrixPosition(o.matrixWorld)};
  let dark=0,squeal=0,shownPage=-1,shownFigure=-1,drawn=0,puppet=0,heavy=0,sheetK=0,fallen=9,wasTent=0,clock=0;

  // ---- Where a toy is that somebody has in his hands, between his teeth, on his head or in his face.
  function carried(i,q,m){
    const act=q.act,girl=q.h==='girl',pts=m.points;
    if(act==='bonk'||act==='hit'){const f=act==='bonk'?pts.crown:pts.nose;where(f,P);m.root.getWorldQuaternion(qa);if(act==='bonk')P.y+=i?.10:.045;else{Q.set(0,0,i?.08:.06).applyQuaternion(qa);P.add(Q);if(q.t>.45){P.y-=(q.t-.45)*(q.t-.45)*2.2}}return act==='bonk'?1:2}
    if(act==='loot'&&q.t>F.lootAt(q)+1.5){P.set(q.o.x,.085,q.o.z);return 5}
    if(girl){where(pts.palm[0],P);where(pts.palm[1],Q);P.add(Q).multiplyScalar(.5);m.root.getWorldQuaternion(qa);P.y+=act==='catch'&&!i?-.20:.03;return 3}
    where(pts.nose,P);pts.nose.parent.getWorldQuaternion(qa);Q.set(0,-.05,.06).applyQuaternion(qa);P.add(Q);return 4
  }
  function throwables(g,w,dt){
    const some=Object.keys(g.riders).length>0;let gone=false;
    g.items.forEach((i,n)=>{
      const o=toys[n],shade=shades[n],here=i.st!==states.BED;shade.visible=false;
      if(n===0)gone=here;
      o.visible=here||n>0&&(some||g.tent.k>0);if(!o.visible)return;
      o.scale.setScalar(1);o.rotation.set(0,0,0,'YXZ');
      if(i.st===states.BED){const b=beds[n];o.position.set(b.x,b.y,b.z);o.rotation.set(-.5,PI+(n===1?.4:-.35),n===1?.25:0,'YXZ')}
      else if(i.st===states.FLY){spins[n]+=dt*(n?11:8);o.position.set(i.x,i.y,i.z);o.rotation.set(spins[n],spins[n]*.35,n?0:PI/2*.4,'YXZ')}
      else if(i.st===states.FLOOR){const u=min(1,i.t/.42),hop=n?.20:.08;o.position.set(i.x,(n===0?.075:n===1?.10:.10)+hop*abs(sin(PI*u*2))*(1-u),i.z);o.rotation.set(n===1?-1.25:0,spins[n]*.35,n===1?.2:0,'YXZ');const k=.35*exp(-i.t*7)*cos(i.t*30);o.scale.set(1+k,1-k,1+k)}
      else if(i.st===states.CRATE){const u=min(1,i.t/.5);o.position.set(i.x,i.y+.12+.22*abs(sin(PI*u*1.5))*(1-u),i.z);o.rotation.set(n?0:1.2,.6,.15,'YXZ')}
      else if(i.st===states.HOME){
        // On its own feet, as if nobody were looking. The pillow walks from corner to corner.
        const h=i.y-.02;o.position.set(i.x,i.y+(n===0?.30:n===1?.245:.125),i.z);const d=i.x<9.6?atan2(F.edge-i.x,-1.32-i.z):0;o.rotation.set(n===0?PI/2:.12*sin(i.t*18),n===0?0:d,(n===0?.28:.22)*sin(i.t*9),'YXZ');if(n===0)o.rotation.set(-PI/2,d,.28*sin(i.t*9),'YXZ');const k=.10*sin(i.t*18);o.scale.set(1-k*.5,1-k*.5,1+k);if(h<0)o.position.y=.12
      }else{
        const q=g.riders[i.by],m=q&&models[i.by];if(!m){o.visible=false;return}
        const how=carried(n,q,m);o.position.copy(P);
        if(how===1){o.rotation.set(n?0:.12*sin(q.t*15),q.o.heading,.18*sin(q.t*13),'YXZ');if(!n)o.scale.set(1.05,.9,.8)}
        else if(how===2){o.quaternion.copy(qa);o.rotateX(n?0:PI/2);if(!n)o.scale.set(1,.8,.75)}
        else if(how===3){o.quaternion.copy(qa);if(n===0){o.rotateX(.9);o.position.y+=.02;o.scale.set(1,1,.85)}}
        else if(how===5)o.rotation.y=q.o.heading;
        else{o.quaternion.copy(qa);if(n===0){o.rotateY(PI/2);o.rotateZ(.5);o.position.y-=.05;Q.set(0,-.03,.05).applyQuaternion(qa);o.position.add(Q)}else{o.rotateZ(PI/2)}}
        spins[n]=0
      }
      lasts[n].copy(o.position);
      // Where it will come down: a shadow that grows, for whoever wants to get out of the way.
      if(i.st===states.FLY&&i.to.y<1){const u=min(1,i.t/i.T);shade.visible=true;shade.position.set(i.to.x,.026,i.to.z);shade.scale.setScalar(.35+.45*u);shade.material.opacity=.25+.5*u}
      else if(i.st===states.FLOOR||i.st===states.HOME&&i.y<.3){shade.visible=true;shade.position.set(i.x,.024,i.z);shade.scale.setScalar(n?.36:.62);shade.material.opacity=.5}
    });
    bakedPillow.copy(gone?away:mat4.identity())
  }

  // ---- The ring where it will land, and the way there in dots
  function aiming(g){
    const a=g.aim;if(!a.on){if(ring)ring.visible=dots.visible=false;return}
    if(!ring){
      ring=flat(new T.MeshBasicMaterial({map:firmRing(),transparent:true,depthWrite:false,depthTest:false}),63);
      dots=new T.InstancedMesh(new T.SphereGeometry(.022,8,6),new T.MeshBasicMaterial({color:0xfff2b0,transparent:true,opacity:.9}),9);dots.renderOrder=63;dots.frustumCulled=false;root.add(dots)
    }
    ring.visible=dots.visible=true;const s=(a.hot?.98:.80)+.06*sin(clock*(a.hot?16:7));const top=hypot(a.x-crate.x,a.z-crate.z)<.05;ring.material.depthTest=!top;ring.position.set(a.x,top?crate.y+.08:.05,a.z);ring.scale.setScalar(top?s*.8:s);ring.rotation.z=clock*1.4;ring.material.color.setHex(a.hot?0x8df26a:0xffd23e);
    const q=g.riders[Object.keys(g.riders).find(h=>g.riders[h].act==='aim')];if(!q){dots.visible=false;return}
    const x=q.o.x,y=q.o.y+.75,z=q.o.z-.1,h=.30+.05*hypot(a.x-x,a.z-z);
    for(let i=0;i<9;i++){const u=((i+1+(clock*1.6)%1)/10);P.set(x+(a.x-x)*u,y+(.06-y)*u+4*h*u*(1-u),z+(a.z-z)*u);R.setScalar(.6+.6*u);mat4.compose(P,qa.identity(),R);dots.setMatrixAt(i,mat4)}dots.instanceMatrix.needsUpdate=true;mat4.identity()
  }
  const firmRing=()=>texture(128,128,c=>{c.clearRect(0,0,128,128);c.translate(64,64);c.lineWidth=11;c.strokeStyle='#fff';c.lineCap='round';for(let i=0;i<4;i++){c.beginPath();c.arc(0,0,50,i*PI/2+.22,i*PI/2+PI/2-.22);c.stroke()}c.fillStyle='rgba(255,255,255,.30)';c.beginPath();c.arc(0,0,42,0,7);c.fill();
    // A paw in the middle.
    c.fillStyle='#fff';c.beginPath();c.ellipse?c.ellipse(0,10,17,13,0,0,7):c.arc(0,10,15,0,7);c.fill();for(const [x,y] of [[-19,-5],[-7,-16],[7,-16],[19,-5]]){c.beginPath();c.arc(x,y,6.5,0,7);c.fill()}});

  // ---- The blanket: it rolls out from the gap to the floor, striped like a sweet.
  const LEN=2.5,nu=5,nv=lightDevice?25:34;
  function rolls(g){
    const k=g.slide.k;if(k<.02&&!g.slide.k){if(sheet)sheet.mesh.visible=false;return}
    if(!sheet){const tones=[0xff8fb0,0xfff1dc,0xffc94f,0xfff1dc,0x6cc7cf,0xfff1dc].map(c=>new T.Color(c));sheet=cloth(nu,nv,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),(c,u,v)=>c.copy(tones[floor(v*15.999)%6]));sheet.mesh.receiveShadow=true;root.add(sheet.mesh)}
    sheet.mesh.visible=true;const p=sheet.pos,reach=smooth(k),busy=Object.keys(g.riders).map(h=>g.riders[h]).filter(q=>q.act==='slide'&&q.t>q.arg&&q.t<q.arg+F.rideLong+.1);
    for(let j=0;j<nv;j++){
      const v=j/(nv-1),flat=min(v,reach),over=(v-reach)*LEN;F.slideAt(flat,path);
      let x=path.x,y=path.y,z=path.z;const fx=sin(path.heading)*cos(path.slope),fy=-sin(path.slope),fz=cos(path.heading)*cos(path.slope),ux=sin(path.heading)*sin(path.slope),uy=cos(path.slope),uz=cos(path.heading)*sin(path.slope);
      // What is not spread yet is a roll at its end.
      if(over>0){const r=.05+.05*(1-reach),a=over/r;x+=fx*sin(a)*r+ux*(1-cos(a))*r;y+=fy*sin(a)*r+uy*(1-cos(a))*r;z+=fz*sin(a)*r+uz*(1-cos(a))*r}
      if(j===0){z+=.22;y+=.0}
      let dip=0;for(const q of busy){const d=hypot(x-q.o.x,z-q.o.z);dip=max(dip,.05*exp(-d*d*14))}
      const wave=.012*sin(v*21-clock*6)*(1-reach*.6),half=.25+.02*sin(v*9);
      for(let i=0;i<nu;i++){const s=i/(nu-1)*2-1,o=(j*nu+i)*3,edge=.055*s*s*smooth(v*4)*(1-.7*smooth((v-.86)*7));p[o]=x+cos(path.heading)*s*half;p[o+1]=y+edge+wave-dip*(1-s*s)*.6;p[o+2]=z-sin(path.heading)*s*half}
    }
    sheet.done()
  }

  // ---- The tent: from the wall over a ridge and down in front of the guard, in two halves with a gap between them.
  // The rows of points: up the wall, over the ridge, down to the guard, over it.
  const steps=[0,.14,.28,.42,.56,.70,.82,.919,1],rows=steps.length,west=7.99,east=9.06,cols=7,back=[-.13,1.99],ridge=[-.74,2.77],front=[-1.09,1.90],brim=2.095;
  function canvas(g,w){
    const on=g.tent.on;if(on!==wasTent){wasTent=on;fallen=on?9:0}
    fallen+=heavy;const k=g.tent.k,lies=!on&&fallen<1.5,see=k>0||lies;
    bakedQuilt.copy(see?away:mat4.identity());
    if(!see){if(tent){tent.a.mesh.visible=tent.b.mesh.visible=false}return}
    if(!tent){
      const [sky,shine]=[drape(false),drape(true)];for(const m of [sky,shine]){m.wrapS=m.wrapT=T.RepeatWrapping;m.repeat.set(1.1,1.7)}
      const day=new T.MeshLambertMaterial({map:sky,side:T.DoubleSide}),night=new T.MeshBasicMaterial({map:shine,side:T.DoubleSide,transparent:true});
      tent={a:cloth(cols,rows,day),b:cloth(cols,rows,day),day,night};root.add(tent.a.mesh,tent.b.mesh);
      for(const [q,x0,x1] of [[tent.a,0,.62],[tent.b,.62,1]])for(let i=0;i<q.uv.length;i+=2)q.uv[i]=x0+(x1-x0)*q.uv[i]
    }
    const list=Object.keys(g.riders).map(h=>g.riders[h]),show=list.some(q=>q.act==='show'),lit=show&&dark>.25,open=smooth(max(0,min(1,(tent.open=mix(tent.open===undefined?1:tent.open,show?0:1,1-exp(-heavy*7)))))),up=on?smooth(k)*(1+.16*sin(k*PI)*(1-k)*3):smooth(k*.9);
    const hides=on?0:1-smooth((fallen-.8)/.45),under=list.filter(q=>q.o.y>1.6&&q.o.x<9.3);tent.lit=lit;
    // The curtain parts before whoever sits inside, so that no head ever comes through the cloth.
    const within=list.filter(q=>q.p>1&&q.o.y>1.6&&/^(up|crawl|hit|catch|dig)$/.test(q.act)).map(q=>max(8.3,min(8.78,q.o.x))),lo=min.apply(null,within.concat(within.length?[]:[8.70])),hi=max.apply(null,within.concat(within.length?[]:[8.70])),slow=1-exp(-heavy*9);
    const mid=tent.mid=mix(tent.mid||(lo+hi)/2,(lo+hi)/2,slow),wide=tent.wide=mix(tent.wide||.27,.27+(hi-lo)*.42,slow);
    for(const [q,x0,x1,side] of [[tent.a,mid,west,-1],[tent.b,east,mid,1]]){
      q.mesh.visible=true;q.mesh.material=lit?tent.night:tent.day;q.mesh.renderOrder=lit?62:0;const p=q.pos;
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        const v=steps[j],s=i/(cols-1),o=(j*cols+i)*3;let x=mix(x0,x1,s),y,z;
        // Up the back, over the ridge with a soft bend, down the front.
        const h=.42;if(v<h){const u=v/h;z=mix(back[0],ridge[0],u);y=mix(back[1],ridge[1],u*(1.18-.18*u))}else{
          // Down to the guard, over it, and a hem that hangs in front of it.
          const u=(v-h)/(1-h);if(u<.861){z=mix(ridge[0],front[0],u/.86);y=mix(ridge[1],brim,u/.86)}else{z=front[0]-.012;y=mix(brim,front[1],(u-.86)/.14)}
        }
        // The ridge hangs a little between its two ends, the front parts like a curtain.
        y-=.05*sin(PI*(x-west)/(east-west))*sin(PI*v);const f=max(0,(v-h)/(1-h)),gap=min(open*wide*Math.pow(f,.8),abs(x1-x0)-.05)*(side<0?1-s:s);x+=side<0?-gap:gap;z-=.012*(1+sin(x*31+v*3))*f*(1+open);
        // Down it comes, and lies on whoever is under it.
        const low=1.93+.02*sin(x*17+z*9);let lump=low;if(up<.98){const zz=mix(-.16,-.97,v);for(const r of under){const c=cos(r.o.heading),n=sin(r.o.heading),back=-r.o.tilt*.5,hx=r.o.x-n*back,hz=r.o.z-c*back,d=(x-hx)*(x-hx)+(zz-hz)*(zz-hz);lump=max(lump,low+hides*((r.h==='girl'?.80:.60)*cos(r.o.tilt)*exp(-d*9)+.03*sin(clock*21+x*14)*exp(-d*7)))}z=mix(zz,z,up);y=mix(lump,y,up)}
        p[o]=x;p[o+1]=y;p[o+2]=z
      }
      q.done()
    }
    theatre(list,show,lit)
  }
  function theatre(list,show,lit){
    if(!lit){if(stage)stage.visible=false;return}
    if(!stage){
      const can=document.createElement('canvas');can.width=320;can.height=256;const map=new T.CanvasTexture(can);map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
      stage=new T.Mesh(new T.PlaneGeometry(.94,.75),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));stage.renderOrder=63;stage.can=can;root.add(stage);
      X.set(-1,0,0);Y.set(0,ridge[1]-brim,ridge[0]-front[0]).normalize();Z.crossVectors(X,Y);stage.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z));
      stage.position.set((west+east)/2,(ridge[1]+brim)/2,(ridge[0]+front[0])/2).addScaledVector(Z,.035)
    }
    const q=list.filter(q=>q.act==='show')[0];stage.visible=true;puppet+=heavy;if(q.arg!==shownFigure){shownFigure=q.arg;puppet=0;drawn=-1}
    // A dozen new sheets a second are plenty for a shadow.
    if(puppet-drawn<(lightDevice?.12:.07)&&drawn>=0)return;drawn=puppet;
    const c=stage.can.getContext('2d');c.save();c.clearRect(0,0,320,256);c.fillStyle=c.strokeStyle='#38264d';c.globalAlpha=1;const s=min(1,puppet*4);c.translate(160,256);c.scale(s,s);c.translate(-160,-256);shadows[q.arg%shadows.length](c,puppet);c.restore();stage.material.opacity=.86;stage.material.map.needsUpdate=true
  }

  // ---- The book and the torch
  function reading(g){
    const h=Object.keys(g.riders).find(h=>/^(read|nod)$/.test(g.riders[h].act)),q=h&&g.riders[h],on=!!q&&q.t>.25;
    if(!on){if(book){book.visible=false;glow.visible=false}shownPage=-1;return}
    if(!book){
      book=group(root);const cover=group(book);box(cover,0xd6455f,0,-.012,0,.40,.012,.27,.004);box(cover,0xfff6e6,0,.0,0,.38,.014,.25,.004);const c=bake(cover);c.castShadow=false;
      const can=document.createElement('canvas');can.width=256;can.height=128;const map=new T.CanvasTexture(can);map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
      const page=new T.Mesh(new T.PlaneGeometry(.37,.235),new T.MeshBasicMaterial({map,transparent:true}));page.rotation.x=-PI/2;page.position.y=.0085;page.renderOrder=62;book.add(page);book.page=page;book.can=can;
      const leaf=new T.Mesh(new T.PlaneGeometry(.185,.235).translate(.0925,0,0),new T.MeshBasicMaterial({color:0xfff3dc,side:T.DoubleSide,transparent:true}));leaf.rotation.order='YXZ';leaf.renderOrder=62;const hinge=group(book,0,.012,0);leaf.rotation.x=-PI/2;hinge.add(leaf);book.leaf=hinge;
      const torch=group(book,.25,.03,.06,.7);cyl(torch,0x3b7f8f,0,0,0,.018,.018,.13,10).rotation.x=PI/2;cyl(torch,0xffc62e,0,0,-.085,.03,.02,.05,12).rotation.x=PI/2;const t=bake(torch);t.castShadow=false;
      glow=new T.Sprite(new T.SpriteMaterial({map:smoothSpot(),color:0xffc676,transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,opacity:.5}));glow.renderOrder=61;root.add(glow)
    }
    book.visible=true;book.position.set(8.26,2.09,-.36);book.rotation.set(0,PI/2,0,'YXZ');book.rotateX(-.16);
    const n=min(5,q.arg);if(n!==shownPage){shownPage=n;const c=book.can.getContext('2d');c.save();pagesDrawn[n](c);c.restore();const s=c.createLinearGradient(108,0,148,0);s.addColorStop(0,'rgba(70,40,40,0)');s.addColorStop(.5,'rgba(70,40,40,.38)');s.addColorStop(1,'rgba(70,40,40,0)');c.fillStyle=s;c.fillRect(108,0,40,128);book.page.material.map.needsUpdate=true}
    const u=min(1,(q.page>8?9:q.page)/.42);book.leaf.visible=u<1;book.leaf.rotation.z=PI*smooth(u);
    glow.visible=dark>.05;glow.position.set(8.38,2.18,-.40);glow.scale.setScalar(1.15);glow.material.opacity=.42*min(1,dark*1.6)*(q.act==='nod'?.7:1)*(1+.05*sin(clock*9)+.04*sin(clock*23))
  }

  // ---- The basket on its rope
  function hoist(g){
    const l=g.lift,on=l.phase>0||l.k<1.5;if(!on){if(basket)basket.visible=ropes[0].visible=ropes[1].visible=false;return}
    if(!basket){
      basket=made(root,wicker);const m=new T.MeshLambertMaterial({color:0xe9d3a4}),c=new T.CylinderGeometry(.011,.011,1,7);ropes=[0,1].map(()=>{const r=new T.Mesh(c,m);r.frustumCulled=false;root.add(r);return r})
    }
    basket.visible=true;const y=F.liftY(l.k),x=F.lift.x+.5*l.sway;basket.position.set(x,y,F.lift.z);basket.rotation.z=l.sway;
    P.set(x-.88*sin(l.sway),y+.90*cos(l.sway),F.lift.z);Q.set(F.lift.x,F.lift.hook+.06,F.lift.z);line(ropes[0],P,Q);ropes[0].visible=y<F.lift.hook-.9;
    // The other end: in her hands, between his teeth, or she has it herself.
    const h=l.puller&&g.riders[l.puller]&&g.riders[l.puller].act==='pull'?l.puller:l.phase===2?l.rider:'',m=h&&models[h];
    if(m&&m.root.visible){if(h==='girl'){where(m.points.palm[1],P)}else{where(m.points.nose,P);P.y-=.05}line(ropes[1],P,Q);ropes[1].visible=true}else ropes[1].visible=false
  }
  function line(m,a,b){m.position.copy(a).add(b).multiplyScalar(.5);R.subVectors(b,a);const l=R.length()||1;m.scale.set(1,l,1);m.quaternion.setFromUnitVectors(Y.set(0,1,0),R.divideScalar(l))}

  // Dark for the book and the shadows, but only in the room where they are.
  const told=[];let darkened=false;
  function light(g,w,dt){
    const acts=Object.keys(g.riders).map(h=>g.riders[h]),near=w.room()==='playroom',mine=g.riders[w.me()],show=acts.some(q=>q.act==='show'&&q.t>.1),read=acts.some(q=>/^(read|nod)$/.test(q.act)&&q.t>.3);
    const want=!near?0:show?.80:read?(mine&&/^(read|nod)$/.test(mine.act)?.62:.35):0;
    if(want>0){if(!darkened||light.k!==want){tools.dim(want,{seconds:.7});light.k=want}darkened=true}else if(darkened){darkened=false;light.k=0;tools.dim(0,{seconds:.5})}
    dark+=(want-dark)*(1-exp(-dt*4));if(!want&&dark<.01)dark=0
  }
  let still=true;
  return {root,
    update(dt,t,g,w,camera){
      if(!g||!g.riders)return;g.now.aspect=camera.aspect;
      const busy=Object.keys(g.riders).length||g.tent.k>0||g.slide.k>0||g.lift.phase||g.lift.k<1.5||dark>0||fallen<1.5||g.items.some(i=>i.st!==states.BED);
      if(!busy&&still)return;still=!busy;
      heavy=dt;clock+=dt;squeal=max(0,squeal-dt);throwables(g,w,dt);aiming(g);rolls(g);canvas(g,w);if(stage&&!g.tent.k)stage.visible=false;light(g,w,dt);reading(g);hoist(g);heavy=0;
      if(!busy)rest()
    },
    event(what,d,q){
      const voice=d.h==='dog'?1:d.h==='cat'?2:d.h==='red'?3:0,toy=i=>i===1?'bunk-chicken':i===2?'bunk-frog':'bunk-puff';
      const c={rung:['bunk-rung',.7],creak:['bunk-creak',.6],wiggle:['bunk-creak',.5],leap:['whoosh',.7],land:['bunk-bounce',.9],claws:['climb',1],whee:['swoop',.7],giggle:['giggle',.8],growl:['tug',.8],shake:['flaps',.5],grab:['fluff',.8],purr:['purr',1],snore:['snore',.8],yawn:['bunk-yawn',.8],dig:['rustle',.8],throw:['throw',.8],catch:['catch',1],oops:['bunk-oops',1]};
      if(what==='cue'){
        if(d.name==='face'||d.name==='bonk'){q.play('bunk-puff',d,1);q.play('oof',d,.6);q.burst('feathers',d.x,d.y+(d.name==='bonk'?(d.h==='girl'?1.3:.75):.55),d.z,.8);return}
        const v=c[d.name];if(v)q.play(v[0],d,v[1],{voice});if(d.name==='land'&&d.y<.5)q.burst('puffs',d.x,.05,d.z,.8);return
      }
      if(what==='thud'||what==='soft'||what==='score')q.play(toy(d.i),d,what==='soft'?.5:1);
      if(what==='thud'&&d.i===0)q.burst('feathers',d.x,.12,d.z,.7);
      if(what==='score'){q.play('bunk-ding',d,1);q.burst('stars',d.x,d.y+.25,d.z,1);if(d.h===q.own())q.say('В корзину! Ура!',1.8)}
      else if(what==='hoplet'){if(d.i!==0)q.play('squeak',d,.22);else q.play('fluff',d,.25)}
      else if(what==='ready')q.play('boing',null,.5);
      else if(what==='duck')q.play('gasp',null,.7);
      // Said once to everybody who comes up here for the first time.
      else if(what==='hint'){if(!told[d.n]){told[d.n]=true;q.say(d.n?'Держи кнопку и целься лапкой!':'Влево и вправо: пересядь!',3)}}
      else if(what==='unroll'){q.play('bunk-unroll',d,1)}
      else if(what==='lower'){q.play('bunk-rope',d,1)}
      else if(what==='heave'){q.play('bunk-heave',d,1,{n:d.n})}
      else if(what==='slip'){q.play('bunk-slip',d,1)}
      else if(what==='arrive'){q.play('bunk-ding',d,1);q.hearts(d.x,2.5,-1.1)}
      else if(what==='tent'){q.play('bunk-unroll',d,.8);q.play('fluff',d,.8)}
      else if(what==='fold')q.play('fluff',d,.8);
      else if(what==='crash'){q.play('bunk-bounce',d,1);q.play('fluff',d,1);q.burst('feathers',d.x,d.y,d.z,1.2)}
      else if(what==='page')q.play('bunk-page',d,.8);
      else if(what==='wake')q.play('gasp',d,.8);
      else if(what==='voice'){if(d.h==='dog')q.woof();else if(d.h==='girl')q.play('friend',null,.8);else q.meow(d.h)}
    },
    clear(){if(darkened){darkened=false;tools.dim(0,{seconds:.1})}rest();for(const o of toys)o.visible=false;for(const o of shades)o.visible=false;still=true},
    dispose(){}};
  function rest(){
    bakedPillow.identity();bakedQuilt.identity();dark=0;fallen=9;wasTent=0;
    for(const o of [basket,ring,dots,sheet&&sheet.mesh,tent&&tent.a.mesh,tent&&tent.b.mesh,stage,glow,book].concat(ropes||[]))if(o)o.visible=false;
    toys.forEach((o,i)=>{o.visible=shades[i].visible=false})
  }
}
