import * as T from 'three';
import {group,ball,rod,box,texture,seed,bake} from '../kit.js';
import {hillside,wildwood,blocks,house} from './layout.js';
import {heightAt,crest,tracks,fan} from './terrain.js';
import {Sheet,tuft,flower,head,groundAt,onTrack,onRun} from './ground.js';
import {bench,bin,lamp,pipe,cap,mound,blob} from './furniture.js';

// What stands and grows on the hill behind the end of the house: benches, lamps, a flag on the
// top, steps of logs, wild grass and clover, and the big picture on the end wall. All of it is one
// mesh and one draw call: whatever has no picture of its own looks at a white corner of the sheet.
// The earth itself is in ground.js, bushes and trees are in greenery.js, the shape in terrain.js.
const {PI,sin,cos,min,max,hypot,floor}=Math,mix=(a,b,k)=>a+(b-a)*k;
const oak=0x9a6a42,pale=0xc9a27a,white=0xfbfdff;

const models={bench,bin,lamp,
  // Three posts across the walk, with a red band for those who ride a bicycle.
  bollard(g,p,winter){
    pipe(g,0x3b4048,[[0,0,0],[0,.82,0]],.05,9);for(const y of [.6,.7])pipe(g,0xe5443f,[[0,y,0],[0,y+.045,0]],.0525,9);blob(g,0xf3efe6,0,.83,0,.052,.04,.052,9,5);
    if(winter){cap(g,0,.85,0,.12,.12,.07,8);mound(g,0,0,.16,.1,7)}
  },
  // Somebody was up here first: a birch stick and a red scrap of cloth.
  flag(g,p,winter){
    // Longer than the lens is high, so that the cloth never hangs before the glass.
    rod(g,0xf0ebdf,[0,-.1,0],[.05,3.7,-.02],.024);for(const y of [.5,1.1,1.55,2.05,2.6,2.95])ball(g,0x4a4441,.01+.02*y/3.7+.012,y,.012,.014,.008,.014);
    const sail=(c,pts,k)=>{const n=pts.length,pos=[],idx=[];for(const s of [1,-1])pts.forEach(q=>pos.push(q[0],q[1],q[2]+s*.004));for(let i=1;i<n-1;i++)idx.push(0,i,i+1,n,n+i+1,n+i);
      const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(pos,3));o.setIndex(idx);o.computeVertexNormals();g.add(new T.Mesh(o,new T.MeshLambertMaterial({color:c})))};
    const wave=u=>.07*sin(u*5.2+.4)*u*1.6,top=u=>3.66-.25*u,low=u=>3.06+.27*u,at=(u,y)=>[.05-u*.82,y,wave(u)];
    for(let i=0;i<6;i++){const a=i/6,b=(i+1)/6;sail(i%2?0xef5148:0xe5443f,[at(a,low(a)),at(b,low(b)),at(b,top(b)),at(a,top(a))])}
    // Stones hold it.
    for(let i=0;i<6;i++){const a=i*1.05;blob(g,[0xc9c2b6,0xb5aea4,0xd8d0c2][i%3],.17*cos(a),.05,.17*sin(a),.095,.07,.085,7,5)}
    if(winter){mound(g,0,0,.24,.13,9);ball(g,white,.05,3.72,-.02,.035,.03,.035)}
  }
};

// The picture on the end wall, as painters of the town make them: our own hill in the evening sun,
// three friends on the top of it, seen from behind, and the sandy way that leads up to them.
const wall={x:house.short.x1+.02,z0:31.75,z1:37.05,y0:4.35,y1:10.95};
function mural(c,S){
  // A thousand units are 5.3 metres. The sheet is square, the wall is not.
  const r=seed(2117),X=1000,Y=1000,tall=X*(wall.y1-wall.y0)/(wall.z1-wall.z0),up=tall-Y;
  c.save();c.scale(S/X,S/tall);c.translate(0,up);
  const path=(pts,fill)=>{c.beginPath();pts();c.closePath();c.fillStyle=fill;c.fill()};
  // The sky in broad bands, each a little uneven, as rollers leave them.
  const sky=['#3f86b8','#5a9fca','#80b9d6','#a9d0d9','#d7ddc9','#f7dcae','#fbc98d','#f9b27a'];
  sky.forEach((k,i)=>{const y=i?i*114-up:-up-30;c.fillStyle=k;c.beginPath();c.moveTo(0,y);for(let x=0;x<=X;x+=50)c.lineTo(x,y+13*sin(x*.009+i*1.7)+9*sin(x*.021+i));c.lineTo(X,Y);c.lineTo(0,Y);c.fill()});
  // The sun with two soft rings.
  for(const [q,k] of [[236,'#fbd79a'],[196,'#fde3a6'],[158,'#fff0bd']]){c.fillStyle=k;c.beginPath();c.arc(560,470,q,0,7);c.fill()}
  // Clouds and swifts.
  const cloud=(x,y,s)=>{c.fillStyle='#fdf3e4';for(const [a,b,q] of [[-70,6,34],[-28,-14,46],[24,-6,40],[66,8,28]]){c.beginPath();c.arc(x+a*s,y+b*s,q*s,0,7);c.fill()}c.fillRect(x-84*s,y+4*s,166*s,32*s);};
  cloud(200,180,1.15);cloud(820,270,.86);
  c.strokeStyle='#33506b';c.lineWidth=9;c.lineCap='round';for(const [x,y,s] of [[330,330,1],[395,290,.8],[272,384,.7],[770,140,.9]]){c.beginPath();c.moveTo(x-34*s,y-10*s);c.quadraticCurveTo(x-14*s,y-20*s,x,y);c.quadraticCurveTo(x+14*s,y-20*s,x+34*s,y-10*s);c.stroke()}
  // Far houses and woods, then the hill.
  c.fillStyle='#7fa7a6';for(const [x,w,h] of [[20,120,120],[150,86,170],[250,150,104],[690,110,150],[812,160,112]]){c.fillRect(x,690-h,w,h+80)}
  c.fillStyle='#fbe2a4';for(let i=0;i<46;i++){const [x,w,h]=[[20,120,120],[150,86,170],[250,150,104],[690,110,150],[812,160,112]][i%5];if(r()<.62)c.fillRect(x+12+floor(r()*(w/26-1))*26,690-h+14+floor(r()*(h/28))*28,11,14)}
  path(()=>{c.moveTo(0,700);c.bezierCurveTo(140,640,220,700,330,676);c.bezierCurveTo(560,640,760,720,1000,660);c.lineTo(X,Y);c.lineTo(0,Y)},'#4f8a6d');
  path(()=>{c.moveTo(0,860);c.bezierCurveTo(200,820,300,640,560,628);c.bezierCurveTo(760,628,860,760,1000,800);c.lineTo(X,Y);c.lineTo(0,Y)},'#7fb457');
  path(()=>{c.moveTo(0,910);c.bezierCurveTo(260,900,420,760,640,770);c.bezierCurveTo(800,780,900,850,1000,860);c.lineTo(X,Y);c.lineTo(0,Y)},'#69a04b');
  path(()=>{c.moveTo(300,Y);c.bezierCurveTo(330,900,520,900,520,820);c.bezierCurveTo(520,760,440,740,520,640);c.lineTo(556,636);c.bezierCurveTo(500,744,620,760,616,830);c.bezierCurveTo(610,920,470,930,470,Y)},'#edc7a4');
  c.fillStyle='#d9a884';for(let i=0;i<34;i++){const u=i/34,x=mix(384,540,min(1,u*1.25))+30*sin(u*9)+(i%2?13:-13),y=mix(985,655,u);c.beginPath();c.ellipse(x,y,9-5*u,6-3*u,.3,0,7);c.fill()}
  // Flowers in front, big as cartwheels.
  const bloom=(x,y,q,k,h)=>{c.strokeStyle='#3f7a43';c.lineWidth=q*.2;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+q*.4,y+q*1.6,x-q*.1,Y);c.stroke();c.fillStyle=k;for(let i=0;i<9;i++){const a=i*.698;c.beginPath();c.ellipse(x+cos(a)*q*.62,y+sin(a)*q*.62,q*.42,q*.24,a,0,7);c.fill()}c.fillStyle=h;c.beginPath();c.arc(x,y,q*.34,0,7);c.fill()};
  bloom(98,820,58,'#fffaf0','#ffc93c');bloom(204,902,44,'#ef8fb0','#ffd9e4');bloom(890,838,62,'#fffaf0','#ffc93c');bloom(774,912,46,'#ffd34d','#f09a2f');bloom(962,926,40,'#ef8fb0','#ffd9e4');bloom(28,936,40,'#ffd34d','#f09a2f');
  // Lili and Winter shoulder to shoulder, and a girl with a kite on their left.
  const ink='#3b4256',grey='#6d7484',light='#e9e6e2';
  c.save();c.translate(600,632);
  c.fillStyle=grey;c.beginPath();c.ellipse(0,-62,40,64,0,0,7);c.fill();c.fillStyle=light;c.beginPath();c.arc(0,-158,34,0,7);c.arc(-20,-146,22,0,7);c.arc(21,-146,22,0,7);c.fill();
  c.fillStyle=ink;for(const s of [-1,1]){c.beginPath();c.ellipse(s*35,-118,15,34,s*-.18,0,7);c.fill()}
  c.strokeStyle=grey;c.lineWidth=17;c.beginPath();c.moveTo(20,-10);c.quadraticCurveTo(70,-4,58,-50);c.stroke();c.fillStyle=light;c.beginPath();c.arc(58,-56,17,0,7);c.fill();c.restore();
  c.save();c.translate(692,640);c.fillStyle='#d9cfc4';c.beginPath();c.ellipse(0,-44,31,47,0,0,7);c.fill();c.fillStyle='#8b7d78';c.beginPath();c.arc(0,-98,27,0,7);c.fill();
  for(const s of [-1,1]){c.beginPath();c.moveTo(s*26,-104);c.lineTo(s*21,-140);c.lineTo(s*5,-120);c.fill()}c.strokeStyle='#8b7d78';c.lineWidth=13;c.beginPath();c.moveTo(-18,-8);c.quadraticCurveTo(-62,-2,-46,-44);c.stroke();c.restore();
  c.save();c.translate(486,640);c.fillStyle='#ef7f8f';c.beginPath();c.moveTo(-26,-128);c.lineTo(26,-128);c.lineTo(48,-34);c.lineTo(-48,-34);c.fill();c.fillStyle='#f3cfb4';c.fillRect(-23,-36,14,34);c.fillRect(9,-36,14,34);c.fillStyle='#4a7fb0';c.fillRect(-25,-8,18,12);c.fillRect(7,-8,18,12);
  c.strokeStyle='#f3cfb4';c.lineWidth=13;c.beginPath();c.moveTo(-24,-118);c.lineTo(-56,-186);c.moveTo(24,-118);c.lineTo(52,-82);c.stroke();c.fillStyle='#6b4637';c.beginPath();c.arc(0,-160,32,0,7);c.fill();c.beginPath();c.moveTo(-31,-162);c.quadraticCurveTo(-38,-96,-22,-84);c.lineTo(22,-84);c.quadraticCurveTo(38,-96,31,-162);c.fill();
  c.strokeStyle='#fffaf0';c.lineWidth=4;c.beginPath();c.moveTo(-56,-186);c.quadraticCurveTo(-150,-330,-210,-424);c.stroke();c.restore();
  // The kite with its tail.
  c.save();c.translate(266,196);c.rotate(-.5);c.fillStyle='#e5443f';c.beginPath();c.moveTo(0,-74);c.lineTo(50,0);c.lineTo(0,84);c.lineTo(-50,0);c.fill();c.fillStyle='#ffc93c';c.beginPath();c.moveTo(0,-74);c.lineTo(50,0);c.lineTo(0,0);c.fill();c.beginPath();c.moveTo(0,84);c.lineTo(-50,0);c.lineTo(0,0);c.fill();
  c.strokeStyle='#fffaf0';c.lineWidth=5;c.beginPath();c.moveTo(0,84);c.quadraticCurveTo(40,130,0,170);c.quadraticCurveTo(-36,204,10,240);c.stroke();for(const [x,y] of [[18,124],[-8,176],[-4,226]]){c.fillStyle='#4fae62';c.beginPath();c.moveTo(x-20,y-10);c.lineTo(x+20,y+10);c.lineTo(x+20,y-10);c.lineTo(x-20,y+10);c.fill()}c.restore();
  // It is paint on concrete: weather, brush marks and the joints of the panels.
  c.globalCompositeOperation='multiply';for(let i=0;i<260;i++){const x=r()*X,y=r()*tall-up,q=20+r()*90,g=c.createRadialGradient(x,y,0,x,y,q);g.addColorStop(0,i%2?'rgba(120,120,135,.10)':'rgba(170,150,120,.08)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(x-q,y-q,2*q,2*q)}
  c.globalCompositeOperation='source-over';for(let i=0;i<1700;i++){c.fillStyle=i%2?'rgba(255,255,255,.07)':'rgba(40,50,70,.06)';c.fillRect(r()*X,r()*tall-up,8+r()*46,1.6)}
  const seam=v=>Y-tall*(v-wall.y0)/(wall.y1-wall.y0);for(const y of [6.2,8.5,10.8]){const v=seam(y);c.fillStyle='rgba(50,60,80,.42)';c.fillRect(0,v-2,X,4);c.fillStyle='rgba(255,255,255,.22)';c.fillRect(0,v+2,X,2)}
  const v=X*(34.4-wall.z0)/(wall.z1-wall.z0);c.fillStyle='rgba(50,60,80,.42)';c.fillRect(v-3,-up,6,tall);c.restore();
  // The white corner for everything else.
  c.fillStyle='#fff';c.fillRect(0,0,S*.016,S*.016)
}

function growth(sheet,winter){
  const r=seed(4343),low=winter?0xb9a67e:0x54822f,tips=winter?[0xd9c693,0xcdb583,0xe3d3a6]:[0x9cc05a,0xb4c763,0x83b04a,0xc9cf7c,0x74a544];
  const near=hillside.concat(wildwood.trees),solid=blocks.filter(b=>b.id!=='edge'&&b.x1>15.5&&b.z1>1);
  const open=(x,z,m=.1)=>{const k=groundAt(x,z).k;return (k==='hill'||k==='lawn')&&!onTrack(x,z,m)&&!onRun(x,z,m-.25)&&hypot(x-crest.x+.6,z-crest.z)>1.7+m&&
    !near.some(p=>hypot(x-p.x,z-p.z)<.34+m)&&!wildwood.bushes.some(p=>hypot(x-p.x,z-p.z)<p.r)&&!solid.some(b=>x>b.x0-m&&x<b.x1+m&&z>b.z0-m&&z<b.z1+m)};
  const spot=(m,x0=16,x1=34.6,z0=1.6,z1=45.2)=>{for(let i=0;i<20;i++){const x=mix(x0,x1,r()),z=mix(z0,z1,r());if(open(x,z,m))return [x,z]}return null};
  const tip=()=>tips[floor(r()*tips.length)],clump=(x,z,n,wide,size)=>{for(let k=0;k<n;k++){const a=x+(r()-.5)*wide,b=z+(r()-.5)*wide;if(open(a,b,.02))tuft(sheet,a,b,size*(.7+r()*.7),r,low,tip(),winter?3:4)}};
  // Tall and uneven, thickest on both sides of the gully.
  for(let i=0;i<(winter?46:128);i++){const p=i%3?spot(.15):spot(.15,20,30,14,34);if(p)clump(p[0],p[1],winter?2:4,.9,winter?.2:.21)}
  const edge=(l,a,b)=>{for(let i=a;i<l.length-1;i+=.5){const j=floor(i),u=i-j,[x,z]=l[j],[X,Z]=l[j+1],n=hypot(X-x,Z-z);for(const s of [-1,1])for(let k=0;k<b;k++){const o=(.62+r()*.5)*s,v=u+(r()-.5)*.4;clump(x+(X-x)*v+(Z-z)/n*o,z+(Z-z)*v-(X-x)/n*o,2,.4,winter?.16:.18)}}};
  edge(tracks.gully,.7,winter?1:3);edge(tracks.steps,.6,winter?0:2);
  // Under the bench and round the fan some of it has pushed through the sand.
  if(!winter){for(let i=0;i<26;i++)tuft(sheet,20.02+r()*.45,23.7+r()*2.2,.07+r()*.09,r,low,tip(),4);for(let i=0;i<30;i++){const a=r()*6.3,d=fan.r*(.9+r()*.35),x=fan.x+.85*d*cos(a),z=fan.z+1.05*d*sin(a);if(x>19.95)tuft(sheet,x,z,.08+r()*.13,r,low,tip(),4)}}
  for(let i=0;i<(winter?8:50);i++)tuft(sheet,17.2+r()*.55,mix(31.4,39.6,r()),.06+r()*.1,r,low,tip(),winter?3:4);
  if(winter)return;
  // Pink clover, yellow St John's wort and tansy, a few chamomiles.
  for(let i=0;i<26;i++){const p=spot(.1);if(p)for(let k=0;k<6;k++){const x=p[0]+(r()-.5)*1.1,z=p[1]+(r()-.5)*1.1;if(open(x,z,.02))head(sheet,x,z,.09+r()*.1,.026+r()*.012,r)}}
  for(let i=0;i<20;i++){const p=spot(.1);if(p)for(let k=0;k<4;k++){const x=p[0]+(r()-.5)*1.2,z=p[1]+(r()-.5)*1.2;if(open(x,z,.02))i%4?flower(sheet,x,z,.16+r()*.16,.034,0xffc62e,0xffe071,r,5):flower(sheet,x,z,.14+r()*.1,.036,0xffffff,0xffd44a,r,7)}}
}

export function makeHill(season,light=false){
  const winter=season==='winter',root=new T.Group(),still=group(root),count={};root.name='HillThings';
  for(const p of hillside){count[p.kind]=(count[p.kind]||0)+1;models[p.kind](group(still,p.x,heightAt(p.x,p.z)-(p.kind==='bench'?.012:0),p.z,p.ry||0),p,winter,count[p.kind]+(p.kind==='bench'?1:0))}
  // Short logs hold the steps that lead up from the playground.
  const r=seed(66),way=tracks.steps;
  for(let i=1;i<way.length-1;i++)for(const u of [.1,.35,.6,.85]){
    const [x0,z0]=way[i],[x1,z1]=way[i+1],n=hypot(x1-x0,z1-z0),x=mix(x0,x1,u),z=mix(z0,z1,u),w=.42+r()*.1,a=(z1-z0)/n*w,b=-(x1-x0)/n*w,k=(r()-.5)*.08,y=o=>heightAt(x+a*o+k,z+b*o)+(winter?-.012:.006);
    rod(still,i%2?oak:0x8a5c3a,[x-a+k,y(-1),z-b],[x+a+k,y(1),z+b],.052);for(const s of [-1,1])rod(still,pale,[x+a*s*1.001+k,y(s),z+b*s*1.001],[x+a*s*1.02+k,y(s),z+b*s*1.02],.044)
  }
  // Two walls meet at each corner of the house, and the wind has filled the gap between their snow.
  if(winter)for(const [x,z] of [[house.short.x1+.02,house.short.z0-.02],[house.short.x1+.02,house.short.z1+.02]]){blob(still,0xf6f8fb,x,.03,z,.42,.2,.42,12,6);blob(still,0xf6f8fb,x+.1,.02,z+(z>35?.2:-.2),.3,.11,.26,9,5)}
  // A pale stone lies where the sand comes out of the gully, smaller ones have rolled further.
  for(const [x,z,q,c] of [[22.15,24.95,.17,0xddd3c4],[22.5,26.6,.08,0xc4bbae],[21.6,24.75,.06,0xcfc6b8],[24.6,24.6,.1,0xd2c8ba],[26.6,18.6,.09,0xc9c0b3]])blob(still,winter&&q>.12?0xe9ebee:c,x,heightAt(x,z)+q*.28,z,q,q*.62,q*.82,9,6);
  const solid=bake(still,new T.MeshLambertMaterial({color:0xffffff}));still.remove(solid);solid.material.dispose();
  // One geometry out of three: solids, blades, the picture.
  const green=new Sheet();growth(green,winter);
  const a=solid.geometry.attributes,n=a.position.count,m=green.size,total=n+m+4,pos=new Float32Array(total*3),nor=new Float32Array(total*3),col=new Uint8Array(total*3),uv=new Float32Array(total*2).fill(.004);
  pos.set(a.position.array);nor.set(a.normal.array);col.set(a.color.array);pos.set(green.p,n*3);nor.set(green.n,n*3);for(let i=0;i<m*3;i++)col[n*3+i]=min(255,green.c[i]*255);
  for(let i=0;i<n+m;i++)uv[i*2+1]=.996;
  // It lies in the shade all day, so its paint is a little brighter than the walls.
  [[0,0],[1,0],[1,1],[0,1]].forEach(([u,v],i)=>{const k=n+m+i;pos.set([wall.x,mix(wall.y0,wall.y1,v),mix(wall.z1,wall.z0,u)],k*3);nor.set([1,0,0],k*3);col.set([255,255,255],k*3);uv[k*2]=u*.98+.018;uv[k*2+1]=v*.98});
  const idx=new (total>65535?Uint32Array:Uint16Array)(solid.geometry.index.count+green.i.length+6),s0=solid.geometry.index.count;
  idx.set(solid.geometry.index.array);for(let i=0;i<green.i.length;i++)idx[s0+i]=green.i[i]+n;
  const q=n+m;idx.set([q,q+1,q+2,q,q+2,q+3],s0+green.i.length);solid.geometry.dispose();
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('color',new T.BufferAttribute(col,3,true));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(idx,1));g.computeBoundingSphere();
  const S=light?512:1024,map=texture(S,S,mural);map.anisotropy=8;
  const paint=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});
  // Both faces of a blade are lit from above, see `blades` in ground.js.
  paint.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};
  paint.customProgramCacheKey=()=>'yard-hill';
  const mesh=new T.Mesh(g,paint);mesh.name='Hill things';mesh.castShadow=mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;root.add(mesh);root.remove(still);
  return {root,mesh}
}
