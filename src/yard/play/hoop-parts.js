import * as T from 'three';
import {firm,seed} from '../../kit.js';
import {court,floorY} from '../layout.js';
import {R,RIM,rings,middle,low} from './hoop-flight.js';
import {slate} from './hoop.js';
import {spots as places} from './hoop-aim.js';

// Basketball: what one sees and hears of it, its pictures and sounds. See shows.js beside it.
// Two draw calls near the court and none far away: the ball, and one mesh for everything else (both
// nets, the board with its strokes, the star in the middle, the shade below the ball, the light on
// the ring one aims at). The nets of furniture.js are gone: these here give way when the ball goes
// through. Its rules and all places are in hoop.js and hoop-flight.js.
const {PI,sin,cos,abs,min,max,hypot,sqrt,exp,round,floor,random}=Math,tau=PI*2;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,k)=>a+(b-a)*k,smooth=x=>{x=clamp(x);return x*x*(3-2*x)};

// ---- One sheet of pictures. Where on it, in pixels: x, y, width, height.
const W=512,H=512;
const spots={ball:[4,4,240,120],net:[252,4,254,124],board:[4,136,330,196],chalk:[342,136,36,104],slash:[386,136,120,56],star:[386,200,64,64],wood:[456,200,50,64],shade:[342,268,64,64],glow:[414,272,60,60],plain:[482,272,20,20],spot:[4,340,166,166],flame:[178,398,64,96]};
for(let i=0;i<10;i++)spots['n'+i]=[177+i*33,344,27,44];
function pictures(light){
  const k=light?.75:1.5,c=document.createElement('canvas');c.width=W*k;c.height=H*k;const g=c.getContext('2d'),rnd=seed(77);g.scale(k,k);
  const on=(name,f)=>{const [x,y,w,h]=spots[name];g.save();g.beginPath();g.rect(x-3,y-3,w+6,h+6);g.clip();g.translate(x,y);g.lineCap=g.lineJoin='round';f(w,h);g.restore()};
  // Eight panels of orange leather with little dots, dark seams between them.
  on('ball',(w,h)=>{
    const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#ffa24a');q.addColorStop(.5,'#f5842c');q.addColorStop(1,'#d9641c');g.fillStyle=q;g.fillRect(-3,-3,w+6,h+6);
    for(let i=0;i<900;i++){g.fillStyle=i%2?'rgba(130,52,10,.16)':'rgba(255,220,170,.18)';g.fillRect(rnd()*w,rnd()*h,1.6,1.6)}
    g.strokeStyle='#4a2415';g.lineWidth=4;g.beginPath();g.moveTo(-4,h/2);g.lineTo(w+4,h/2);for(const x of [0,.5,1]){g.moveTo(x*w,-4);g.lineTo(x*w,h+4)}g.stroke();
    for(const x of [.25,.75])for(const s of [-1,1]){g.beginPath();for(let i=0;i<=20;i++){const v=i/20;g.lineTo((x+s*(.13+.11*(2*v-1)*(2*v-1)))*w,v*h)}g.stroke()}
  });
  // Half of a net, cords crossed to diamonds, a knot at every crossing.
  on('net',(w,h)=>{
    const n=6,m=4,X=w/n,Y=h/m,cords=(color,wide)=>{g.strokeStyle=color;g.lineWidth=wide;for(let i=-m;i<=n+m;i++)for(const s of [-1,1]){g.beginPath();g.moveTo(i*X-s*2*X/Y*1,-1*Y*.0-2);g.lineTo(i*X+s*m*X*.5,h+2);g.stroke()}};
    cords('#b9a88d',8.5);cords('#fffaf0',5.6);g.fillStyle='#fffaf0';g.strokeStyle='#c9b99d';g.lineWidth=1.4;
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)for(const o of [0,.5]){if((j%2?.5:0)!==o)continue;g.beginPath();g.arc((i+o)*X,j*Y,5,0,tau);g.fill();g.stroke()}
    g.fillRect(-3,-3,w+6,7)
  });
  const paw=(x,y,s)=>{g.beginPath();g.ellipse(x,y+s*.28,s*.42,s*.34,0,0,tau);g.fill();for(const [a,b,r] of [[-.5,-.1,.17],[-.19,-.4,.19],[.19,-.4,.19],[.5,-.1,.17]]){g.beginPath();g.ellipse(x+a*s,y+b*s,r*s*.85,r*s*1.1,a*.6,0,tau);g.fill()}};
  const star=(x,y,s)=>{g.beginPath();for(let i=0;i<=10;i++){const a=i/10*tau-PI/2,r=i%2?s*.45:s;g[i?'lineTo':'moveTo'](x+cos(a)*r,y+sin(a)*r)}};
  // Chalk is dry: it leaves little holes.
  const crumbs=(w,h,n)=>{g.save();g.globalCompositeOperation='destination-out';for(let i=0;i<n;i++){g.globalAlpha=.35+.6*rnd();g.fillRect(rnd()*w,rnd()*h,1+rnd()*2.2,1+rnd()*1.6)}g.restore()};
  on('board',(w,h)=>{
    const q=g.createLinearGradient(0,0,w,h);q.addColorStop(0,'#2f6b53');q.addColorStop(1,'#23543f');g.fillStyle=q;g.fillRect(-3,-3,w+6,h+6);
    for(let i=0;i<26;i++){g.strokeStyle='rgba(255,255,255,'+(.02+.03*rnd())+')';g.lineWidth=8+rnd()*16;const x=rnd()*w,y=rnd()*h;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+40,y+(rnd()-.5)*40,x+60+rnd()*50,y+(rnd()-.5)*30);g.stroke()}
    g.strokeStyle=g.fillStyle='rgba(255,252,240,.93)';g.lineWidth=4;
    // The hoop with a ball that goes in: that is what one gets a stroke for.
    g.strokeRect(20,20,58,40);g.strokeRect(38,34,22,18);g.strokeStyle='#ffb06b';g.beginPath();g.ellipse(49,66,17,5,0,0,tau);g.stroke();g.strokeStyle='rgba(255,252,240,.9)';g.lineWidth=2.5;for(const [a,b] of [[34,40],[43,46],[55,52],[64,58]]){g.beginPath();g.moveTo(a,70);g.lineTo(b,92);g.stroke()}
    g.fillStyle='#ff9b4a';g.beginPath();g.arc(96,28,13,0,tau);g.fill();g.strokeStyle='#23543f';g.lineWidth=2;g.beginPath();g.moveTo(83,28);g.lineTo(109,28);g.moveTo(96,15);g.lineTo(96,41);g.stroke();
    // The title, and a shelf of stars below: one for every ten.
    g.fillStyle='#fff6cf';g.font='bold 25px "Trebuchet MS",Verdana,sans-serif';g.textAlign='center';g.fillText('ВМЕСТЕ',214,38);
    g.strokeStyle='rgba(255,246,207,.8)';g.lineWidth=3;g.beginPath();g.moveTo(146,48);g.quadraticCurveTo(214,54,284,47);g.stroke();
    g.setLineDash([5,6]);g.strokeStyle='rgba(255,252,240,.4)';g.lineWidth=2;g.beginPath();g.moveTo(16,142);g.lineTo(w-16,142);g.stroke();g.setLineDash([]);
    g.fillStyle='rgba(255,176,200,.9)';paw(296,24,16)
  });
  on('chalk',(w,h)=>{g.strokeStyle='#fffdf2';g.lineWidth=15;g.beginPath();g.moveTo(w*.60,h*.10);g.quadraticCurveTo(w*.34,h*.5,w*.48,h*.90);g.stroke();crumbs(w,h,150)});
  on('slash',(w,h)=>{g.strokeStyle='#ffd873';g.lineWidth=14;g.beginPath();g.moveTo(w*.07,h*.78);g.quadraticCurveTo(w*.5,h*.62,w*.93,h*.2);g.stroke();crumbs(w,h,190)});
  on('star',(w,h)=>{g.fillStyle='#ffd23f';g.strokeStyle='#fff6cf';g.lineWidth=5;star(w/2,h*.53,w*.42);g.fill();g.stroke();crumbs(w,h,90)});
  on('wood',(w,h)=>{g.fillStyle='#d9964f';g.fillRect(-3,-3,w+6,h+6);for(let i=0;i<22;i++){g.strokeStyle=i%2?'rgba(120,66,22,.22)':'rgba(255,232,190,.25)';g.lineWidth=1+rnd()*2;const x=rnd()*w;g.beginPath();g.moveTo(x,-3);g.quadraticCurveTo(x+(rnd()-.5)*8,h/2,x,h+3);g.stroke()}});
  const soft=(x,y,r,color,a)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,color+a+')');q.addColorStop(.45,color+a*.72+')');q.addColorStop(1,color+'0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)};
  on('shade',(w,h)=>soft(w/2,h/2,w/2,'rgba(40,20,24,',.62));
  on('glow',(w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.4,'rgba(255,255,255,.95)');q.addColorStop(.6,'rgba(255,255,255,.95)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(-3,0,w+6,h)});
  on('plain',(w,h)=>{g.fillStyle='#fff';g.fillRect(-3,-3,w+6,h+6)});
  // The star in the middle: from there it is a feat.
  on('spot',(w,h)=>{g.strokeStyle='rgba(255,252,240,.9)';g.lineWidth=6;g.beginPath();g.arc(w/2,h/2,w*.45,0,tau);g.stroke();g.strokeStyle='#ffd23f';g.lineWidth=7;star(w/2,h*.52,w*.33);g.stroke();g.fillStyle='rgba(255,210,63,.35)';g.fill();g.fillStyle='rgba(255,252,240,.92)';paw(w/2,h*.52,w*.15);crumbs(w,h,900)});
  // White numbers and a flame: they get their colour when they are laid down.
  for(let i=0;i<10;i++)on('n'+i,(w,h)=>{g.fillStyle='#fff';g.font='bold 47px "Trebuchet MS",Verdana,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(i,w/2,h/2+3,w)});
  on('flame',(w,h)=>{const q=g.createRadialGradient(w/2,h*.68,2,w/2,h*.62,h*.55);q.addColorStop(0,'#fff');q.addColorStop(.45,'#ffd9b0');q.addColorStop(1,'rgba(255,150,90,.55)');g.fillStyle=q;g.beginPath();g.moveTo(w*.52,2);g.bezierCurveTo(w*.60,h*.26,w*1.02,h*.42,w*.95,h*.70);g.bezierCurveTo(w*.90,h*1.04,w*.10,h*1.04,w*.05,h*.70);g.bezierCurveTo(0,h*.52,w*.24,h*.44,w*.28,h*.26);g.bezierCurveTo(w*.40,h*.34,w*.52,h*.20,w*.52,2);g.fill()});
  const map=new T.CanvasTexture(firm(c));map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.onUpdate=()=>{c.width=c.height=1};return map
}
const uvOf=(name,u,v,o)=>{const [x,y,w,h]=spots[name];o[0]=(x+1+(w-2)*u)/W;o[1]=(y+1+(h-2)*v)/H;return o};

const B={x:slate.x,y:slate.y,z:slate.z,w:2.26,h:1.34};
const SECT=16,ROWS=6,PROF=[[.205,0],[.196,-.07],[.176,-.15],[.156,-.24],[.142,-.33],[.139,-.42]];
const green=new T.Color(0x63e06a),amber=new T.Color(0xffd23f);

export const hoopParts=({season='winter',lightDevice=false,models={}})=>{
  const winter=season==='winter',root=new T.Group();root.name='Hoop';
  const pos=[],nor=[],col=[],uv=[],idx=[],q2=[0,0],parts={};
  const v=(x,y,z,nx,ny,nz,name,u,w,a=1,s=1)=>{pos.push(x,y,z);nor.push(nx,ny,nz);uvOf(name,u,w,q2);uv.push(q2[0],q2[1]);col.push(s,s,s,a);return pos.length/3-1};
  const part=(name,f)=>{const a=pos.length/3;f();parts[name]=[a,pos.length/3]};
  // A flat piece: middle, half of its width along x, half of its height along y (or z on the ground).
  const card=(name,x,y,z,w,h,flat=false,a=1)=>{const i=v(x-w,flat?y:y+h,flat?z-h:z,0,+flat,+!flat,name,0,0,a);v(x+w,flat?y:y+h,flat?z-h:z,0,+flat,+!flat,name,1,0,a);v(x-w,flat?y:y-h,flat?z+h:z,0,+flat,+!flat,name,0,1,a);v(x+w,flat?y:y-h,flat?z+h:z,0,+flat,+!flat,name,1,1,a);idx.push(i,i+2,i+1,i+1,i+2,i+3)};
  const block=(name,x,y,z,w,h,d,shade=1)=>{
    for(const [nx,ny,nz] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){
      const ax=nx?[0,0,1]:[1,0,0],ay=ny?[0,0,1]:[0,1,0],e=[w/2,h/2,d/2],i=pos.length/3;
      for(const [p,q] of [[-1,-1],[1,-1],[-1,1],[1,1]])v(x+(nx+ax[0]*p+ay[0]*q)*e[0],y+(ny+ax[1]*p+ay[1]*q)*e[1],z+(nz+ax[2]*p+ay[2]*q)*e[2],nx,ny,nz,name,.5+.5*p*(w>h&&!nx?1:.3),.5+.5*q,1,shade);
      idx.push(i,i+1,i+2,i+1,i+3,i+2)
    }
  };
  // What lies on the ground first, then what stands behind, the nets last.
  part('spot',()=>card('spot',middle.x,floorY+.012,middle.z,.86,.86,true,winter?.75:.92));
  part('shade',()=>card('shade',0,-9,0,1,1,true));
  part('board',()=>{
    block('wood',B.x,B.y+B.h/2+.045,B.z,B.w+.2,.09,.07);block('wood',B.x,B.y-B.h/2-.045,B.z+.03,B.w+.2,.09,.13,.94);
    for(const s of [-1,1]){block('wood',B.x+s*(B.w/2+.05),B.y,B.z,.1,B.h,.07,.97);block('wood',B.x+s*(B.w/2-.12),B.y/2-.36,B.z-.02,.08,B.y-B.h/2+.7,.05,.8)}
    card('board',B.x,B.y,B.z+.02,B.w/2,B.h/2);
    // Chalk and a sponge on the shelf.
    const y=B.y-B.h/2+.02,at=pos.length/3;block('plain',B.x-.5,y+.015,B.z+.06,.12,.025,.025);block('plain',B.x-.3,y+.015,B.z+.065,.10,.025,.025);block('plain',B.x+.62,y+.035,B.z+.06,.2,.07,.07);
    for(let i=at;i<pos.length/3;i++){const c=i<at+24?[1,.98,.92]:i<at+48?[1,.72,.80]:[1,.80,.36];for(let j=0;j<3;j++)col[i*4+j]*=c[j]}
    if(winter)block('plain',B.x,B.y+B.h/2+.115,B.z,B.w+.24,.06,.1)
  });
  part('marks',()=>{for(let i=0;i<10;i++)card(i%5===4?'slash':'chalk',0,-9,0,0,0)});
  part('stars',()=>{for(let i=0;i<8;i++)card('star',0,-9,0,0,0)});
  // «Пять точек»: the spots on the ground, over the hoop a clock with a star for each of them.
  part('dots',()=>{for(let i=0;i<5;i++)card('spot',0,-9,0,0,0,true);for(let i=0;i<5;i++)card('star',0,-9,0,0,0,true)});
  part('clock',()=>{card('wood',0,-9,0,0,0);card('plain',0,-9,0,0,0);for(let i=0;i<20;i++)card('n'+i%10,0,-9,0,0,0);for(let i=0;i<5;i++)card('star',0,-9,0,0,0)});
  // The light round the ring: twice, one for each hoop, seen from every side.
  const GL=20;part('glow',()=>{const f=pos.length/3;for(let i=0;i<=GL;i++)for(let j=0;j<2;j++)v(0,-9,0,0,1,0,'glow',i/GL,j,1);for(let i=0;i<GL;i++){const a=f+i*2;idx.push(a,a+1,a+2,a+2,a+1,a+3)}});
  for(let k=0;k<2;k++)part('net'+k,()=>{
    const f=pos.length/3;for(let j=0;j<ROWS;j++)for(let i=0;i<=SECT;i++){const a=i/SECT*tau,e=i/SECT*2;v(0,0,0,sin(a),.1,cos(a),'net',e<=1?e:2-e,j/(ROWS-1),1,j?1:.95)}
    for(let j=0;j<ROWS-1;j++)for(let i=0;i<SECT;i++){const a=f+j*(SECT+1)+i,b=a+SECT+1;idx.push(a,b,a+1,a+1,b,b+1)}
  });
  const FIRE=8;part('fire',()=>{for(let i=0;i<FIRE;i++)card('flame',0,-9,0,0,0)});
  const P=new Float32Array(pos),C=new Float32Array(col),geo=new T.BufferGeometry(),position=new T.BufferAttribute(P,3).setUsage(T.DynamicDrawUsage),color=new T.BufferAttribute(C,4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',position);geo.setAttribute('normal',new T.Float32BufferAttribute(nor,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',color);geo.setIndex(idx);
  geo.boundingSphere=new T.Sphere(new T.Vector3(middle.x,1.4,middle.z-1),10);
  const map=pictures(lightDevice),mat=new T.MeshLambertMaterial({map,vertexColors:true,transparent:true,alphaTest:.04,side:T.DoubleSide});mat.forceSinglePass=true;
  const things=new T.Mesh(geo,mat);things.name='HoopThings';things.matrixAutoUpdate=false;root.add(things);
  // ---- The ball
  const round_=new T.SphereGeometry(R,lightDevice?16:22,lightDevice?11:15),U=round_.attributes.uv,skin=new T.MeshLambertMaterial({map});
  for(let i=0;i<U.count;i++){uvOf('ball',U.getX(i),1-U.getY(i),q2);U.setXY(i,q2[0],q2[1])}
  const ball=new T.Mesh(round_,skin);ball.name='Basketball';root.add(ball);ball.position.set(middle.x,low,middle.z);
  ball.quaternion.setFromEuler(new T.Euler(.5,.4,.3));

  // ---- Laying things down
  const put=(i,x,y,z)=>{P[i*3]=x;P[i*3+1]=y;P[i*3+2]=z};
  function flag(first,x,y,z,w,h,turn=0){const c=cos(turn),s=sin(turn);[[-w,h],[w,h],[-w,-h],[w,-h]].forEach(([a,b],i)=>put(first+i,x+a*c-b*s,y+a*s+b*c,z))}
  // How far each of the nets is out of its shape: `gulp` runs down it when the ball goes through.
  const nets=[0,1].map(()=>({gulp:9,shake:0,t:0,load:0,rest:true}));
  function net(k,dt,t,hang){
    const n=nets[k],o=rings[k];n.gulp+=dt;n.shake*=exp(-dt*2.6);n.load+=((hang?1:0)-n.load)*(1-exp(-dt*(hang?14:9)));
    const busy=n.gulp<1.6||n.shake>.01||n.load>.01;if(!busy&&n.rest)return false;n.rest=!busy;
    const f=parts['net'+k][0],flip=n.gulp<1.6?exp(-3.4*max(0,n.gulp-.18))*smooth((n.gulp-.12)/.12):0;
    for(let j=0;j<ROWS;j++){
      const d=j/(ROWS-1),at=n.gulp/.30,bulge=n.gulp<.42?.055*exp(-14*(d-at)*(d-at)):0;
      const sway=d*d*(n.shake*.10*sin(t*17+j*.6)+flip*.12*sin(n.gulp*15)+n.load*.05*sin(t*5)),up=d*d*(flip*.22*cos(n.gulp*13)-n.load*.17),r=PROF[j][0]+bulge+flip*.03*d-n.load*.045*d;
      for(let i=0;i<=SECT;i++){const a=i/SECT*tau,w=1+.05*d*flip*sin(3*a+n.gulp*20);put(f+j*(SECT+1)+i,o.x+sin(a)*r*w+sway,RIM-.012+PROF[j][1]+up,o.z+cos(a)*r*w+sway*.5)}
    }
    return true
  }
  // Strokes: two bundles of five, the fifth goes across. A new one is drawn, not simply there.
  // Ten strokes hop for a while, then a star is there and the board is clean.
  const TEN=2.5;let shown=-1,drawn=1,wiped=0;const lean=[.10,-.06,.04,-.10,0,-.05,.08,-.07,.05,0];
  function board(dt,total){
    if(shown<0){shown=total;drawn=1}
    if(total!==shown){const ten=floor(total/10)>floor(shown/10);if(ten)wiped=TEN;drawn=total===shown+1?0:1;shown=total}
    else if(drawn>=1&&wiped<=0&&board.done)return false;
    drawn=min(1,drawn+dt/.34);wiped=max(0,wiped-dt);
    const n=wiped>0?10:shown%10,z=B.z+.05,f=parts.marks[0];
    for(let i=0;i<10;i++){
      const g=floor(i/5),k=i%5,x=B.x-.40+g*.88,last=i===(shown-1)%10,u=i<n?last?smooth(drawn):1:0,hop=wiped>0?1+.12*sin(wiped*9+i):1;
      if(!u){flag(f+i*4,0,-9,z,0,0);continue}
      if(k<4)flag(f+i*4,x+(k-1.5)*.155,B.y-.02+.19*(1-u),z,.062*hop,.19*u*hop,lean[i]);else flag(f+i*4,x-.36*(1-u),B.y-.02,z+.012,.36*u,.15*hop,.05)
    }
    const s=parts.stars[0],stars=min(8,floor(shown/10));for(let i=0;i<8;i++){const born=wiped>0&&i===stars-1?smooth((TEN-wiped-1.3)/.45):1,k=i<stars?.105*born*(1+(born<1?1.6*sin(PI*born):0)):0;if(k)flag(s+i*4,B.x-.92+i*.262,B.y-.47,z,k,k,.12*sin(i*7));else flag(s+i*4,0,-9,z,0,0)}
    board.done=drawn>=1&&wiped<=0;return true
  }
  const tint=(first,cr,cg,cb,a=1)=>{for(let i=0;i<4;i++){const q=(first+i)*4;C[q]=cr;C[q+1]=cg;C[q+2]=cb;C[q+3]=a}},gone=(first,n)=>{for(let i=0;i<n*4;i++)put(first+i,0,-9,0)};
  // Whose minute it is: five spots on the ground, and over the board the seconds and the stars he has.
  let shows=false;
  function five(q,t){
    const d=parts.dots[0],k=parts.clock[0];
    if(!q||!places[q.hoop]){if(shows){shows=false;gone(d,10);gone(k,27)}return}
    shows=true;const o=rings[q.hoop],over=q.stage>2;
    places[q.hoop].forEach((p,i)=>{
      const got=q.got>>i&1,now=!over&&i===q.i,s=got?0:now?.50+.05*sin(t*7):.33,b=got?.36*(over?1+.12*sin(t*9+i):1):now?.17+.02*sin(t*7):0,y=floorY+.014;
      [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,c],j)=>{put(d+i*4+j,p.x+a*s,y,p.z+c*s);put(d+20+i*4+j,p.x+a*b,y+.004,p.z+c*b)});tint(d+i*4,1,1,1,now?1:.5)
    });
    // It hangs over the board and looks into the court. `u` to the right of whoever stands before it.
    const lay=(first,u,y,w,h,out)=>[[-w,h],[w,h],[-w,-h],[w,-h]].forEach(([a,c],i)=>put(k+first*4+i,o.x-o.dir*(.27-out),y+c,o.z-o.dir*(u+a)));
    const y=RIM+1.10,n=max(0,Math.ceil(min(99,q.left))),hurry=q.stage===2&&n<=10,beat=hurry?1+.12*abs(sin(t*PI)):1;
    lay(0,0,y,.68,.47,0);lay(1,0,y,.62,.41,.012);tint(k+4,.13,.24,.30);
    for(let i=0;i<20;i++){const ten=i<10,on=(ten?floor(n/10):n%10)===i%10&&(!ten||n>9);if(on)lay(2+i,ten?-.15:n>9?.15:0,y+.11,.135*beat,.22*beat,.024);else gone(k+(2+i)*4,1);tint(k+(2+i)*4,1,hurry?.42:.93,hurry?.30:.55)}
    for(let i=0;i<5;i++){const got=q.got>>i&1,now=!over&&i===q.i,s=.095*(got?over?1+.2*sin(t*9+i):1:now?1+.18*sin(t*7):.8);lay(22+i,(i-2)*.23,y-.26,s,s,.024);if(got)tint(k+(22+i)*4,1.2,1.1,.9);else tint(k+(22+i)*4,.45,.55,.62,now?.95:.6)}
  }
  // The burning ball: flames that lick up round it and stay behind where it flies.
  const trail=[];for(let i=0;i<FIRE;i++)trail.push(new T.Vector3());let heat=0,step=0;
  function fire(dt,t,hot,ball,camera){
    heat+=((hot?1:0)-heat)*(1-exp(-dt*(hot?6:9)));const f=parts.fire[0];
    if(heat<.02){if(heat){heat=0;gone(f,FIRE);skin.emissive.setRGB(0,0,0)}for(const p of trail)p.copy(ball);return}
    skin.emissive.setRGB(.50*heat,.13*heat,.0);if((step+=dt)>.028){step=0;for(let i=FIRE-1;i;i--)trail[i].copy(trail[i-1])}trail[0].copy(ball);
    const e=camera.matrixWorld.elements;
    for(let i=0;i<FIRE;i++){
      const p=trail[i],k=i/FIRE,l=.5+.5*sin(t*19+i*2.3),w=(.215-.13*k)*heat*(.86+.2*l),h=w*(1.45+.35*l),s=.5*sin(t*13+i*1.7)*(.3+k),x=p.x+e[0]*(i%2?1:-1)*.07*(1-k)*(i?1:0),y=max(p.y+.05+.20*k+.03*l,floorY+h*.96),z=p.z+e[2]*(i%2?1:-1)*.07*(1-k)*(i?1:0),c=cos(s),q=sin(s);
      [[-w,h],[w,h],[-w,-h],[w,-h]].forEach(([a,b],j)=>{const u=a*c-b*q,v=a*q+b*c;put(f+i*4+j,x+e[0]*u+e[4]*v,y+e[1]*u+e[5]*v,z+e[2]*u+e[6]*v)});tint(f+i*4,1.5,1.15-.75*k,.45-.35*k,.9-.45*k)
    }
  }
  const eye=new T.Vector3(),a3=new T.Vector3(),b3=new T.Vector3(),at=new T.Vector3(),was=new T.Vector3(middle.x,low,middle.z),off=new T.Vector3(),axis=new T.Vector3(),turn=new T.Quaternion(),up=new T.Vector3(0,1,0);
  const world=(o,v)=>v.setFromMatrixPosition(o.matrixWorld);
  let key='',spin=0,lit=0,lamp=0,first=true;
  // Where the ball is on this very screen: on a nose, in two hands, below four paws, or on its way.
  function where(game,t){
    const c=game.core,h=c.where==='held'?c.by:'',b=h&&game.body(h);at.set(c.x,max(low,c.y),c.z);if(!b)return;
    const m=h==='girl'?models.girl:h==='dog'?models.dog:h==='red'&&models.red?models.red():models.cat,p=m&&m.points;
    if(h==='girl'){
      const u=c.beat-floor(c.beat),y=low+.50*4*u*(1-u);at.y=y+b.y-floorY;if(!p)return;
      if(c.calm>.01){world(p.palm[0],a3);a3.y+=R+.045;at.lerp(a3,smooth(c.calm)*(1-c.up))}
      if(c.up>.01){world(p.palm[0],a3);world(p.palm[1],b3);a3.add(b3).multiplyScalar(.5);a3.x+=sin(b.heading)*.05;a3.z+=cos(b.heading)*.05;a3.y+=.02;at.lerp(a3,smooth(c.up))}
    }else if(h==='dog'){
      const k=smooth(max(c.calm,c.up));if(k>.01&&p){world(p.nose,a3);a3.y+=R*.96;a3.x+=.012*sin(t*5.1);a3.z+=.012*cos(t*4.3);at.lerp(a3,k);at.y+=.10*sin(PI*k)}
    }else at.y=low+max(0,b.y-floorY)
  }
  function update(dt,t,game,walk,camera){
    if(!game||!game.core){root.visible=false;return}
    const c=game.core,far=hypot(camera.position.x-middle.x,camera.position.z-middle.z);root.visible=far<48;if(!root.visible){first=true;return}
    let dirty=board(dt,c.total);
    const r=c.rider;for(let k=0;k<2;k++)dirty=net(k,dt,t,!!r&&r.o===rings[k]&&r.t>r.path.main&&r.t<r.path.main+1.35)||dirty;
    // From hand to hand it glides, it does not jump.
    where(game,t);const now=c.n+c.where+c.by;if(now!==key){off.copy(was).sub(at);if(key===''||off.length()>1.6)off.set(0,0,0);key=now}
    off.multiplyScalar(exp(-dt*(c.where==='held'?11:16)));at.add(off);if(at.y<low)at.y=low;
    // It rolls as far as it goes. In the air it turns backwards, on a finger round and round.
    const dx=at.x-was.x,dy=at.y-was.y,dz=at.z-was.z,l=hypot(dx,dz);
    if(c.where==='held'&&c.by==='girl'&&c.calm>.5&&c.up<.5){spin+=(13-spin)*min(1,dt*4);turn.setFromAxisAngle(up,spin*dt);ball.quaternion.premultiply(turn)}
    else{spin=0;if(l>1e-4&&l<1){axis.set(dz/l,0,-dx/l);turn.setFromAxisAngle(axis,min(.5,l/R)*(at.y>low+.25?-.55:1));ball.quaternion.premultiply(turn)}}
    was.copy(at);ball.position.copy(at);
    // A hop on the ground squashes it a little.
    const near=c.where==='held'&&c.by==='girl'?max(0,1-(at.y-low)/.05)*(1-max(c.calm,c.up)):0;ball.scale.set(1+.07*near,1-.12*near,1+.07*near);
    five(game.five&&game.five.runner(),t);fire(dt,t,!!c.hot,at,camera);
    const s=parts.shade[0],hgt=at.y-low,k=.21*(1+.35*min(2,hgt)),al=.95*exp(-hgt*.75);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b],i)=>{put(s+i,at.x+a*k,floorY+.016,at.z+b*k);C[(s+i)*4+3]=al});
    // The ring one aims at: amber, and green as long as it is the right moment.
    const m=game.my.charge;lamp+=((m?1:0)-lamp)*(1-exp(-dt*(m?10:7)));
    if(lamp>.01||lit){
      const good=m&&m.v>=m.from&&m.v<=m.to,o=rings[m?m.hoop:lit-1],f=parts.glow[0],c1=good?green:amber,w=(good?.115:.075)*(1+.16*sin(t*(good?18:7)));if(m)lit=m.hoop+1;
      const dir=eye.copy(camera.position);dir.x-=o.x;dir.y-=RIM;dir.z-=o.z;const tilt=clamp(dir.y/max(.1,hypot(dir.x,dir.z)),-1,1);
      for(let i=0;i<=GL;i++){const a=i/GL*tau,e=1-abs(tilt)*.7;for(let j=0;j<2;j++){const d=(j?1:-1)*w*lamp;put(f+i*2+j,o.x+sin(a)*(.225+(j?.0:.05)*lamp),RIM+.01+d*e,o.z+cos(a)*(.225+(j?.0:.05)*lamp));const q=(f+i*2+j)*4;C[q]=c1.r;C[q+1]=c1.g;C[q+2]=c1.b;C[q+3]=lamp*.9}}
      if(lamp<.01&&!m){lit=0;for(let i=0;i<=GL*2+1;i++)put(f+i,0,-9,0)}
    }
    // A net right before the lens is in the way of everything.
    for(let k=0;k<2;k++){
      const o=rings[k],a=round(smooth((hypot(camera.position.x-o.x,camera.position.y-RIM+.2,camera.position.z-o.z)-.75)/.7)*20)/20,n=nets[k];
      if(a!==n.seen){n.seen=a;for(let i=parts['net'+k][0];i<parts['net'+k][1];i++)C[i*4+3]=a}
    }
    position.needsUpdate=color.needsUpdate=true;first=false
  }
  for(let k=0;k<2;k++){nets[k].rest=false;net(k,0,0,false)}

  // ---- What happens, and what one hears of it
  const cheer=['Есть!','Гол!','В корзине!','Ура!'],near2=o=>o.x>middle.x?1:0;let n=0;
  const name={girl:'Девочка',dog:'Лили',cat:'Винтер',red:'Рыжик'},voice={girl:0,dog:1,cat:2,red:3};
  function event(what,d,k){
    const {play}=k,winterDust=(x,z,g)=>k.burst(winter?'snow':'puffs',x,.08,z,g),snow=winter;
    switch(what){
      case 'teach':k.say('Держи кнопку! Зелёное — отпускай.',3.4);break;
      case 'take':play('hoop-catch',d,d.how==='pass'?.8:.6);
        if(d.how==='air'){k.burst('stars',d.x,d.y+.3,d.z,.8);if(d.me)k.say(d.who==='cat'||d.who==='red'?'Поймал на лету!':'Поймала на лету!',1.6)}
        else if(d.how==='snatch'){play('giggle',d,.7,{voice:voice[d.who]});k.burst('stars',d.x,d.y,d.z,.5);if(d.me)k.say('Цап! Мой мяч!',1.4)}break;
      case 'dribble':play('hoop-thud',d,d.fast?.34:.26,{n:2});break;
      case 'nudge':play(d.cat?'hoop-squeak':'hoop-roll',d,.35);break;
      case 'load':play('hoop-load',d,.5);break;
      case 'throw':play('hoop-throw',d,.8);if(d.hot)play('hoop-fire',d,.7);if(d.who==='girl')play('hup',d,.45);if(d.ride){play('whirl',d,.6);k.meow(d.who,.9)}break;
      case 'pass':if(d.who===d.to){play('boing',d,.35);break}play('hoop-throw',d,.5,{n:1});if(d.who===k.own())k.say('Лови, '+name[d.to]+'!',1.2);break;
      case 'ask':if(d.who==='dog')k.woof();else if(d.who==='cat'||d.who==='red')k.meow(d.who,.7);else play('hoop-me',d,.8);break;
      case 'jump':play('hup',d,.4);break;
      case 'land':case 'plump':play('thump',d,.5);winterDust(d.x,d.z,what==='plump'?1:.5);if(what==='plump')play('giggle',d,.6,{voice:voice[d.who]});break;
      case 'cue':cue(d,k,winterDust);break;
      case 'goal':{
        const i=near2(d);nets[i].gulp=min(nets[i].gulp,.02);play('hoop-chalk',{x:B.x,z:B.z},.6);
        if(d.ten){play('hoop-ten',d,1);k.say('Десять! Ура-а!',3);for(const [x,z] of [[d.x,d.z],[B.x-1,B.z+1],[B.x+1,B.z+1],[middle.x,middle.z]]){k.burst('stars',x,2,z,1.8);k.burst(snow?'snow':'leaves',x,2.4,z,1.6)}k.hearts(middle.x,1.6,middle.z)}
        else{play('hoop-goal',d,.9,{n:(d.total-1)%5});k.burst('stars',d.x,RIM-.1,d.z,1.1);if(d.hot){play('hoop-fire',d,.8);k.burst('smack',d.x,RIM,d.z,1.4);k.burst('stars',d.x,RIM+.4,d.z,1.4)}if(d.me)k.say(d.five?d.five+' из 5!':cheer[n++%4]+' Уже '+d.total+'!',1.5)}
        break}
      case 'hot':play('hoop-fire',d,1);k.burst('smack',d.x,d.y,d.z,1.4);k.say('Три подряд! Мяч горит!',2.2);break;
      case 'puff':play('hoop-blow',d,.6);k.burst('puffs',d.x,d.y-.25,d.z,.9);nets[near2(d)].shake=max(nets[near2(d)].shake,.85);break;
      case 'swat':play('hoop-swat',d,1);play('giggle',d,.6,{voice:voice[d.who]});k.burst('smack',d.x,d.y,d.z,1.5);k.burst('stars',d.x,d.y,d.z,.8);if(d.mine)k.say('Бац! Не пройдёт!',1.6);else if(d.me)k.say(name[d.who]+' не пускает! Ещё раз!',1.9);break;
      case 'five':
        if(d.phase==='set')k.say('Пять точек за минуту!',2.2);
        else if(d.phase==='go')play('hoop-me',d,.8);
        else if(d.phase==='spot')play('hoop-star',d,.8);
        else if(d.phase==='tick')play('hoop-tick',d,d.n<4?.8:.5);
        else if(d.phase==='more'){k.say('Горячий гол! Ещё +3 секунды!',1.5);k.burst('stars',d.x,1.4,d.z,1)}
        else if(d.phase==='off')k.say('Потом доиграем!',1.8);
        else if(d.phase==='end'){
          if(d.won){play('hoop-ten',d,1);k.hearts(d.x,1.5,d.z);k.burst('stars',d.x,2,d.z,1.8);k.say((d.best&&!d.first?'Новый рекорд: ':'Все пять! ')+Math.round(d.time)+' сек!',3.4)}
          else{play('hoop-goal',d,.8,{n:min(4,d.n)});k.say(d.n+' из 5! Ещё разок?',3.4)}
        }
        break;
      case 'miss':
        if(d.out==='bonk'){play('giggle',d,.7,{voice:voice[d.who]})}
        else if(d.out==='tease')play('hoop-aww',d,.8);else if(d.out==='over')play('gasp',d,.6);else if(d.me)play('hoop-aww',d,.45,{n:1})
    }
  }
  function cue(d,k,dust){
    const {play}=k,i=near2(d);
    switch(d.name){
      case 'thud':play('hoop-thud',d,.25+.75*d.k);if(d.k>.5)dust(d.x,d.z,.35*d.k);break;
      case 'rim':play('hoop-rim',d,.4+.6*d.k);nets[i].shake=max(nets[i].shake,.7*d.k);k.burst('smack',d.x,d.y-R,d.z,.8);break;
      case 'board':play('hoop-board',d,.3+.7*d.k);if(d.k>.6)k.burst('smack',d.x,d.y,d.z,1);break;
      case 'fence':play('hoop-fence',d,min(1,d.k));if(d.k>1){k.burst('stars',d.x,d.y,d.z,1.2);play('boing',d,.9)}break;
      case 'spin':play('hoop-spin',d,.8);nets[i].shake=.5;break;
      case 'stuck':play('plop',d,.6);play('gasp',d,.5);break;
      case 'creak':play('creak',d,.7);nets[i].shake=.6;break;
      case 'slip':play('hoop-slip',d,.7);break;
      case 'swish':play('hoop-swish',d,1);nets[i].gulp=0;break;
      case 'whiff':play('whoosh',d,.6);break;
      case 'bonk':play('hoop-bonk',d,1);k.burst('stars',d.x,d.y-R,d.z,1);break
    }
  }
  return {root,update,event,clear(){key='';first=true},dispose(){geo.dispose();mat.dispose();map.dispose();round_.dispose();skin.dispose()},cost:()=>({things:idx.length/3,ball:round_.index.count/3})}
};

// ---- Pictures for the buttons, drawn like those of the other games
const ink='#5f3a30',teal='#19b5c4',sun='#ffc62e',orange='#f5862e',skin='#ffdcc3',hair='#94724d',red='#ef5148';
const icon=(id,body)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const shape=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`,line=(d,width,color=ink)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const ballAt=(x,y,r,turn=0)=>{const q=n=>Math.round(n*10)/10;return `<g transform="translate(${x} ${y}) rotate(${turn})"><circle r="${r}" fill="${orange}"/><path d="M${-r} 0H${r}M0 ${-r}V${r}M${q(-r*.72)} ${q(-r*.7)}Q${q(-r*.12)} 0 ${q(-r*.72)} ${q(r*.7)}M${q(r*.72)} ${q(-r*.7)}Q${q(r*.12)} 0 ${q(r*.72)} ${q(r*.7)}" fill="none" stroke-width="${q(max(1.6,r*.13))}"/></g>`};
// The board with its ring and net, the middle of the ring at x, y.
const basket=(x,y,k=1)=>`<g transform="translate(${x} ${y}) scale(${k})" stroke-width="${Math.round(30/k)/10}">`+shape('M-22-30H22V-3H-22Z','#fffaf0')+line('M-9-21H9V-8H-9Z',2.6,red)+line('M-12 1-7 19H7L12 1M-4 2 2 19M4 2-2 19',2.2,'#b9a88d')+`<ellipse cx="0" cy="0" rx="14" ry="4.500" fill="none" stroke="${red}" stroke-width="4"/></g>`;
const star=(x,y,s,fill=sun)=>{let d='';for(let i=0;i<10;i++){const a=i/10*tau-PI/2,r=i%2?s*.46:s;d+=(i?'L':'M')+round((x+cos(a)*r)*10)/10+' '+round((y+sin(a)*r)*10)/10}return shape(d+'Z',fill)};
const arms=(x,y)=>line(`M${x-9} ${y+22}Q${x-13} ${y+8} ${x-9} ${y-4}M${x+9} ${y+22}Q${x+13} ${y+8} ${x+9} ${y-4}`,7,ink)+line(`M${x-9} ${y+22}Q${x-13} ${y+8} ${x-9} ${y-4}M${x+9} ${y+22}Q${x+13} ${y+8} ${x+9} ${y-4}`,3.6,skin);
const head=(x,y,k=1)=>`<g transform="translate(${x} ${y}) scale(${k*.62})" stroke-width="${Math.round(48/k)/10}">`+shape('M-23 26C-28 8-27-27 0-27S28 8 23 26Q17 30 12 24H-12Q-17 30-23 26Z',hair)+shape('M-17 1C-17-14-9-18 0-18S17-14 17 1C17 14 8 22 0 22S-17 14-17 1Z',skin)+shape('M-19 4C-20-12-12-21 2-21-4-15-12-11-19 4ZM19 5C20-10 14-20 1-21 7-14 15-10 19 5Z',hair)+`<g fill="${ink}" stroke="none"><circle cx="-7" cy="3" r="2.800"/><circle cx="7" cy="3" r="2.800"/></g>`+shape('M-6 9Q0 18 6 9Z','#e8717a','stroke-width="3"')+'</g>';
export const hoopIcons=
  // A ball on its way into the ring.
  icon('hoop',basket(38,40,.98)+ballAt(17,18,12.500,18)+line('M5 36Q7 31 9 34M2 27Q4 24 6 27',2.6,teal))+
  icon('hoop-ball',ballAt(32,32,25,-16))+
  icon('hoop-shoot',basket(42,35,.80)+line('M12 34Q14 12 32 11',4,teal)+shape('M29 4 40 11 30 18Z',teal)+ballAt(15,46,13,14))+
  // Over the head, without looking.
  icon('hoop-back',basket(48,28,.60)+line('M20 21Q26 4 40 8',4,teal)+shape('M38 1 47 11 35 14Z',teal)+head(20,45,1.02)+ballAt(17,17,9.500,12))+
  // From here to somebody who holds up his hands.
  icon('hoop-pass',arms(48,25)+head(48,46,.82)+ballAt(14,30,12,20)+line('M17 13Q26 4 35 10',4,teal)+shape('M34 3 43 14 30 17Z',teal)+line('M3 47H9M8 53H14',3,teal))+
  icon('hoop-ask',arms(32,26)+head(32,48,.86)+ballAt(32,12,9.500,-10)+line('M10 10 14 15M54 10 50 15M7 22H13M57 22H51',3,teal))+
  // A finished arc of stars round the hoop; one who blows; a paw that hits the ball away.
  icon('hoop-pro',basket(32,32,.82)+star(7,40,6)+star(17,53,6)+star(32,58,6)+star(47,53,6)+star(57,40,6))+
  icon('hoop-blow',head(21,38,1.12)+shape('M27 41a4 4 0 1 0 .1 0Z','#e8717a','stroke-width="2.500"')+line('M37 40H50Q58 39 56 32 52 27 48 32M38 47H56M37 33Q43 31 44 25 43 19 38 22',3.6,teal)+ballAt(51,13,8.500,14))+
  icon('hoop-block',shape('M19 61 17 38Q12 26 21 20 31 15 38 23 43 31 37 39L36 61Z','#aeb4c0')+line('M22 21 24 28M30 18 30 26',2.6)+ballAt(46,19,13,-14)+line('M33 5 35 11M57 38 52 35M62 5 57 9',3.2,teal))+
  icon('hoop-three',ballAt(32,19,12,10)+ballAt(17,42,12,-20)+ballAt(47,42,12,40)+star(32,36,10))+
  icon('hoop-far',basket(47,28,.62)+star(13,50,10)+line('M14 37Q18 9 36 14',3.4,teal)+ballAt(27,15,8,0));

// ---- Sounds. Cooked in the kitchen of yard-sounds.js, soft and short.
export const hoopGaps={'hoop-thud':.07,'hoop-catch':.12,'hoop-throw':.15,'hoop-swish':.4,'hoop-rim':.09,'hoop-board':.15,'hoop-fence':.3,'hoop-spin':.8,'hoop-slip':.4,'hoop-bonk':.4,'hoop-chalk':.5,'hoop-goal':.6,'hoop-ten':3,'hoop-aww':.8,'hoop-me':.6,'hoop-squeak':.2,'hoop-roll':.3,'hoop-load':.5,'hoop-fire':.4,'hoop-swat':.3,'hoop-blow':.07,'hoop-star':.3,'hoop-tick':.5};
export const hoopRecipes=({tone,puff,throat,chime})=>({
  // Leather and air on rubber. {n:2} is the quiet one of bouncing it by hand.
  'hoop-thud'(t,g,{n}){tone(t,n?150:132,.13,.42*g,{to:n?84:62,attack:.004});tone(t+.004,n?420:360,.07,.10*g,{to:220,type:'triangle',attack:.003});puff(t,700,.05,.26*g,{to:330,q:.8,attack:.003})},
  'hoop-catch'(t,g){puff(t,900,.06,.30*g,{to:480,q:1.1,attack:.004});tone(t,220,.09,.2*g,{to:130,attack:.004});tone(t+.05,520,.09,.07*g,{to:760,type:'triangle',attack:.01})},
  'hoop-throw'(t,g,{n}){puff(t,520,n?.2:.3,.30*g,{to:1900,q:1,attack:.09});tone(t,260,.2,.05*g,{to:n?480:620,attack:.06})},
  // Clean through the net: the finest sound of all.
  'hoop-swish'(t,g){puff(t,2600,.10,.24*g,{to:4300,q:.9,attack:.02});puff(t+.07,4400,.26,.30*g,{to:1700,q:.8,attack:.03});for(let i=0;i<5;i++)puff(t+.12+i*.035,3000-i*260,.03,.10*g,{q:2.4,attack:.003})},
  // Iron rings, and the whole post hums with it.
  'hoop-rim'(t,g){[[392,.16,.5],[587,.10,.36],[1046,.07,.24],[1571,.035,.16]].forEach(([k,v,d])=>tone(t,k,d,v*g,{to:k*.992,attack:.003}));puff(t,2100,.035,.22*g,{q:1.6,attack:.002});tone(t,98,.18,.2*g,{to:72,attack:.004})},
  'hoop-board'(t,g){puff(t,480,.09,.42*g,{to:240,q:.9,attack:.003});tone(t,186,.16,.30*g,{to:118,attack:.004});tone(t+.01,560,.08,.07*g,{to:380,type:'triangle',attack:.003})},
  // The mesh throws it back.
  'hoop-fence'(t,g){for(let i=0;i<9;i++)puff(t+i*.032,3300+(i%3)*700,.045,(.22-.02*i)*g,{q:3,attack:.002});[880,1174,1568].forEach((k,i)=>tone(t+i*.012,k,.4,.03*g,{to:k*.97,attack:.004}));tone(t,140,.2,.16*g,{to:90,attack:.005})},
  // Round and round the ring, slower and slower.
  'hoop-spin'(t,g){let a=0;for(let i=0;i<13;i++){const k=1-i*.05;tone(t+a,520+(i%2?70:0)+i*9,.07,.10*k*g,{type:'triangle',attack:.012});puff(t+a,1500,.05,.07*k*g,{q:1.6,attack:.01});a+=.055+i*.0085}},
  'hoop-slip'(t,g){tone(t,620,.34,.13*g,{to:200,attack:.02,trill:7})},
  // Plonk! On the own head.
  'hoop-bonk'(t,g){tone(t,300,.10,.34*g,{to:170,attack:.003});tone(t+.05,620,.30,.17*g,{to:410,type:'triangle',attack:.006,trill:14});puff(t,800,.05,.24*g,{attack:.003});[1318,1568,1318].forEach((k,i)=>chime(t+.22+i*.11,k,.3,.05*g))},
  'hoop-chalk'(t,g){for(let i=0;i<4;i++)puff(t+i*.045,3600+i*160,.04,.13*g,{to:2900,q:2.6,attack:.008});tone(t+.2,1900,.05,.02*g,{to:1500})},
  // One step higher with every stroke, five of them make a tune.
  'hoop-goal'(t,g,{n=0}){const k=[523,587,659,784,880][n];chime(t+.05,k,.5,.15*g);chime(t+.16,k*1.25,.5,.12*g);chime(t+.27,k*1.5,.7,.12*g);tone(t+.27,k/2,.4,.06*g,{type:'triangle',attack:.02})},
  'hoop-ten'(t,g){[[0,523],[.13,659],[.26,784],[.39,1047],[.62,988],[.75,1047],[.95,1319]].forEach(([d,k],i)=>{chime(t+d,k,i===6?1.3:.4,.15*g);tone(t+d,k/2,i===6?.9:.22,.08*g,{type:'triangle',attack:.015})});for(let i=0;i<16;i++)puff(t+.3+i*.075+Math.random()*.03,1500+Math.random()*1300,.05,.12*g,{q:1.2,attack:.004});[262,330,392].forEach(k=>tone(t+.95,k,1.2,.06*g,{type:'triangle',attack:.03}))},
  // Everybody: «О-о-о…» {n:1} is a short one.
  'hoop-aww'(t,g,{n}){const l=n?.4:.75;[[1,.13],[1.26,.09],[.76,.10]].forEach(([k,v])=>throat(t,l,v*g,{type:'triangle',pitch:[[0,430*k],[.25,450*k],[1,290*k]],mouth:[[0,620],[1,430]],rough:.04,hold:.55,attack:.07,q:1.1,sway:5,top:1700}))},
  'hoop-me'(t,g){tone(t,620,.10,.16*g,{to:880,type:'triangle',attack:.012});tone(t+.13,880,.16,.17*g,{to:1240,type:'triangle',attack:.012})},
  // It catches fire: a breath and a crackle.
  'hoop-fire'(t,g){puff(t,380,.5,.34*g,{to:1500,q:.7,attack:.09});for(let i=0;i<8;i++)puff(t+.08+i*.05+Math.random()*.03,2400+Math.random()*1800,.025,.13*g,{q:3,attack:.002});tone(t,150,.4,.10*g,{to:300,attack:.08})},
  // A paw on leather.
  'hoop-swat'(t,g){puff(t,1500,.05,.46*g,{to:600,q:.9,attack:.002});tone(t,240,.14,.36*g,{to:96,attack:.003});tone(t+.06,700,.16,.08*g,{to:380,type:'triangle',attack:.01})},
  'hoop-blow'(t,g){puff(t,900,.15,.30*g,{to:1700,q:1.3,attack:.03})},
  'hoop-star'(t,g){chime(t,988,.35,.13*g);chime(t+.09,1319,.5,.13*g)},
  'hoop-tick'(t,g){tone(t,1180,.05,.12*g,{to:1040,type:'triangle',attack:.003});puff(t,2600,.02,.07*g,{q:3,attack:.002})},
  'hoop-squeak'(t,g){tone(t,640,.07,.07*g,{to:820,type:'triangle',attack:.02});puff(t,900,.09,.10*g,{to:1300,attack:.03})},
  'hoop-roll'(t,g){puff(t,420,.24,.16*g,{to:300,q:.9,attack:.06});tone(t,120,.12,.10*g,{to:96,attack:.03})},
  'hoop-load'(t,g){tone(t,260,.3,.08*g,{to:420,type:'triangle',attack:.05});puff(t,600,.24,.08*g,{to:1000,attack:.08})}
});
