// The street side: parked cars, the shelter with the dustbins, benches and
// lamps, and the street with its slow traffic behind the mesh fence.
// Positions come from front.js; what stands outside the site is chosen here.
import * as T from 'three';
import {group,box,texture,seed} from '../kit.js';
import {front} from './layout.js';
import {add,shell,brick,pipe,slab,stack,blob,foot,cap,mound,tuft,crest,icicle,ring,arc,CAP,bench,bin,lamp,bags,glowMesh} from './furniture.js';

const {PI,sin,cos,abs,min,max,hypot,sqrt,sign,pow,ceil}=Math,tau=PI*2;
const white=0xffffff,snow=0xf7faff,tyre=0x34363f,dark=0x2b2f38,steel=0xb7bccd,iron=0x5a6070,zinc=0xa7aeb6,cream=0xfff0d2;
const clamp=(v,a=0,b=1)=>min(b,max(a,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const line=(pts,z)=>{let i=1;while(i<pts.length-1&&z>pts[i][0])i++;const [a,p]=pts[i-1],[b,q]=pts[i];return mix(p,q,clamp((z-a)/(b-a)))};
const shade=(c,k)=>new T.Color(c).multiplyScalar(k);

// ---- One sheet of drawings ----------------------------------------------
// Everything is welded into batches of one material: colours per vertex times
// this sheet. Plain parts look at its white corner.
const side=2048,tall=1024,cells={};
function paw(k,x,y,s,a=0){
  k.save();k.translate(x,y);k.rotate(a);k.scale(s,s);
  const o=(x,y,r,q=r,t=0)=>{k.beginPath();k.ellipse(x,y,r,q,t,0,7);k.fill()};
  o(0,18,35,29);o(-21,28,16);o(21,28,16);for(const [x,y,t] of [[-43,-18,-.5],[-15,-40,-.15],[16,-40,.15],[44,-18,.5]])o(x,y,14,19,t);
  k.restore()
}
function bone(k,x,y,w,h){
  const r=h*.3;k.fillRect(x-w/2+r,y-h*.2,w-2*r,h*.4);
  for(const s of [-1,1])for(const v of [-1,1]){k.beginPath();k.arc(x+s*(w/2-r),y+v*r*.72,r,0,7);k.fill()}
}
// What one sees behind a car window: sky above, seats and a streak of light.
function pane(k,w,h,{seats=[],wheel=0,warm=false}={}){
  const g=k.createLinearGradient(0,0,0,h);
  for(const [t,c] of warm?[[0,'#ffe9b8'],[.5,'#f2c98a'],[1,'#8a7463']]:[[0,'#b9d9e6'],[.42,'#7fa5b6'],[1,'#3f5865']])g.addColorStop(t,c);
  k.fillStyle=g;k.fillRect(-9,-9,w+18,h+18);
  k.fillStyle=warm?'#8d786c':'#3f5662';
  for(const [x,s] of seats){
    const q=h*s;k.beginPath();k.ellipse(x*w,h*.56,q*.17,q*.12,0,0,7);k.fill();k.fillRect(x*w-q*.05,h*.6,q*.1,h*.2);
    k.beginPath();k.moveTo(x*w-q*.31,h+9);k.quadraticCurveTo(x*w-q*.29,h*.72,x*w-q*.1,h*.72);k.lineTo(x*w+q*.1,h*.72);k.quadraticCurveTo(x*w+q*.29,h*.72,x*w+q*.31,h+9);k.fill()
  }
  if(wheel){k.strokeStyle='#26343c';k.lineWidth=h*.055;k.beginPath();k.ellipse(wheel*w,h*.92,h*.3,h*.25,0,0,7);k.stroke();k.fillStyle='#26343c';k.fillRect(-9,h*.9,w+18,h)}
  k.save();k.transform(1,0,-.6,1,h*.4,0);k.fillStyle='#f4fcff3c';
  for(const [x,q] of [[.08,.11],[.23,.03],[.66,.13]])k.fillRect(x*w,-9,q*w,h+18);k.restore()
}
function frost(k,w,h,rnd,density=1){
  k.fillStyle='#e9f2fa';k.fillRect(-9,-9,w+18,h+18);
  for(let i=0;i<w*h*.012*density;i++){k.fillStyle=i%3?'#ffffffb0':'#c4d8ea90';const s=1+rnd()*3;k.fillRect(rnd()*w,rnd()*h,s,s*.7)}
}
function drawings(winter){
  const list=[],cell=(name,w,h,draw)=>list.push({name,w,h,draw}),rnd=seed(515);
  const swept=(k,w,h,see,fans)=>{
    frost(k,w,h,rnd);
    // The wipers have cleaned two fans, the snow stays in the corners.
    k.save();k.beginPath();for(const [x,r,a,b] of fans){k.moveTo(x*w,h*1.06);k.arc(x*w,h*1.06,r*w,a,b)}k.clip();see();k.restore();
    k.strokeStyle='#ffffff';k.lineWidth=5;for(const [x,r,a,b] of fans){k.beginPath();k.arc(x*w,h*1.06,r*w,a,b);k.stroke()}
  };
  const edge=(k,w,h)=>{
    for(let i=0;i<170;i++){
      const a=rnd()*tau,q=.93+.32*rnd();k.fillStyle=i%2?'#ffffff70':'#dcebf780';
      k.beginPath();k.arc(w/2+cos(a)*w*.55*q,h/2+sin(a)*h*.62*q,h*(.05+.1*rnd()),0,7);k.fill()
    }
  };
  cell('wind',256,112,(k,w,h)=>{
    const see=()=>pane(k,w,h,{seats:[[.29,1],[.71,1]],wheel:.72});
    if(winter)swept(k,w,h,see,[[.18,.42,-PI*.93,-PI*.1],[.6,.41,-PI*.9,-PI*.12]]);else see()
  });
  cell('rear',256,96,(k,w,h)=>{
    const see=()=>pane(k,w,h,{seats:[[.24,.9],[.5,.8],[.76,.9]]});
    if(winter){frost(k,w,h,rnd);for(let i=0;i<7;i++){k.save();k.beginPath();k.rect(w*.12,h*(.17+i*.105),w*.76,h*.05);k.clip();see();k.restore()}}
    else{see();k.fillStyle='#2b3a4240';for(let i=0;i<7;i++)k.fillRect(w*.08,h*(.16+i*.11),w*.84,1.6)}
  });
  cell('side',320,96,(k,w,h)=>{pane(k,w,h,{seats:[[.36,1],[.7,.95]]});if(winter)edge(k,w,h)});
  cell('coach',512,120,(k,w,h)=>{
    pane(k,w,h,{warm:winter,seats:[.07,.2,.33,.46,.59,.72,.85,.96].map(x=>[x,.62])});if(winter)edge(k,w,h);
    k.strokeStyle=winter?'#fff6d8':'#dfeef2';k.lineWidth=3;k.beginPath();k.moveTo(-9,h*.2);k.lineTo(w+9,h*.2);k.stroke();
    k.fillStyle='#2d333c';for(let i=1;i<5;i++)k.fillRect(w*i/5-4,-9,8,h+18)
  });
  cell('door',128,232,(k,w,h)=>{
    pane(k,w,h,{warm:winter});k.strokeStyle='#2d333c';k.lineWidth=10;k.strokeRect(2,2,w/2-2,h-4);k.strokeRect(w/2,2,w/2-2,h-4);
    k.strokeStyle='#ffc52c';k.lineWidth=5;for(const x of [.36,.64]){k.beginPath();k.moveTo(w*x,h*.42);k.lineTo(w*x,h*.72);k.stroke()}
  });
  // Five spokes, or a steel disc with round windows.
  cell('alloy',120,120,(k,w)=>{
    const c=w/2;k.fillStyle='#2f333b';k.fillRect(-9,-9,w+18,w+18);k.fillStyle='#d3d8df';k.beginPath();k.arc(c,c,c+3,0,7);k.arc(c,c,c*.84,0,7,true);k.fill();
    k.strokeStyle='#d3d8df';k.lineCap='round';
    for(let i=0;i<5;i++)for(const d of [-.13,.13]){const a=i*tau/5-PI/2;k.lineWidth=8;k.beginPath();k.moveTo(c+cos(a)*8,c+sin(a)*8);k.lineTo(c+cos(a+d)*c*.88,c+sin(a+d)*c*.88);k.stroke()}
    k.fillStyle='#eef1f4';k.beginPath();k.arc(c,c,13,0,7);k.fill();k.fillStyle='#8d949e';k.beginPath();k.arc(c,c,6,0,7);k.fill()
  });
  cell('disc',120,120,(k,w)=>{
    const c=w/2;k.fillStyle='#b4bac3';k.fillRect(-9,-9,w+18,w+18);k.strokeStyle='#8f96a1';k.lineWidth=5;k.beginPath();k.arc(c,c,c*.86,0,7);k.stroke();
    k.fillStyle='#4b515c';for(let i=0;i<8;i++){const a=i*tau/8;k.beginPath();k.arc(c+cos(a)*c*.62,c+sin(a)*c*.62,7,0,7);k.fill()}
    k.fillStyle='#d9dde3';k.beginPath();k.arc(c,c,20,0,7);k.fill();k.fillStyle='#8f96a1';for(let i=0;i<5;i++){const a=i*tau/5;k.beginPath();k.arc(c+cos(a)*13,c+sin(a)*13,3,0,7);k.fill()}
  });
  // Seven split spokes, ten thin ones, five wide dark ones, a plastic cover
  const rim=(name,draw)=>cell(name,120,120,(k,w)=>{
    const c=w/2;k.fillStyle='#262a31';k.fillRect(-9,-9,w+18,w+18);k.save();k.translate(c,c);k.lineCap='round';
    const ray=(a,r0,r1,q,color,d=0)=>{k.strokeStyle=color;k.lineWidth=q;k.beginPath();k.moveTo(cos(a)*r0,sin(a)*r0);k.lineTo(cos(a+d)*r1,sin(a+d)*r1);k.stroke()};
    draw(k,c,ray);k.strokeStyle='#dfe3e8';k.lineWidth=6;k.beginPath();k.arc(0,0,c*.93,0,7);k.stroke();
    k.fillStyle='#e6e9ed';k.beginPath();k.arc(0,0,11,0,7);k.fill();k.fillStyle='#5a626d';k.beginPath();k.arc(0,0,7,0,7);k.fill();k.restore()
  });
  rim('seven',(k,c,ray)=>{for(let i=0;i<7;i++)for(const d of [-.15,.15])ray(i*tau/7-PI/2+d*.4,9,c*.9,6.5,'#d9dde2',d*.75)});
  rim('ten',(k,c,ray)=>{for(let i=0;i<6;i++){const a=i*tau/6;ray(a,9,c*.55,9,'#dfe3e7');for(const d of [-.2,.2])ray(a,c*.5,c*.92,6,'#dfe3e7',d)}});
  rim('five',(k,c,ray)=>{for(let i=0;i<5;i++){const a=i*tau/5-PI/2;ray(a,8,c*.9,19,'#3f454e');for(const d of [-.17,.17])ray(a,12,c*.9,4.5,'#e4e7eb',d)}});
  rim('cover',(k,c,ray)=>{k.fillStyle='#c6cbd2';k.beginPath();k.arc(0,0,c,0,7);k.fill();for(let i=0;i<8;i++){const a=(i+.5)*tau/8;ray(a,c*.42,c*.74,9,'#3a4049')}});
  // Lamps, drawn with their outer end on the right
  const glass=(k,x,y,q)=>{
    k.fillStyle='#7f8d9a';k.beginPath();k.arc(x,y,q*1.14,0,7);k.fill();
    const g=k.createRadialGradient(x-q*.3,y-q*.35,q*.1,x,y,q);g.addColorStop(0,'#ffffff');g.addColorStop(.4,'#e6f1f6');g.addColorStop(.8,'#a9c2cf');g.addColorStop(1,'#64808f');k.fillStyle=g;k.beginPath();k.arc(x,y,q,0,7);k.fill();
    k.fillStyle='#fff';k.beginPath();k.arc(x-q*.34,y-q*.36,q*.2,0,7);k.fill()
  };
  const ribs=(k,x,y,w,h,color,light)=>{k.fillStyle=color;k.fillRect(x,y,w,h);k.fillStyle=light;for(let i=0;i<w/8;i++)k.fillRect(x+i*8+2,y,2.5,h)};
  const head=(name,w,h,lenses,amber,smoke,more)=>cell('head-'+name,w,h,k=>{
    const g=k.createLinearGradient(0,0,0,h);for(const [t,c] of smoke?[[0,'#59636e'],[.6,'#333a43'],[1,'#4b545e']]:[[0,'#ffffff'],[.45,'#c3ced5'],[1,'#eef2f4']])g.addColorStop(t,c);
    k.fillStyle=g;k.fillRect(-9,-9,w+18,h+18);if(amber)ribs(k,...amber.map((q,i)=>q*(i%2?h:w)),'#ff9a2c','#ffc878');
    for(const [x,y,q] of lenses)glass(k,w*x,h*y,h*q);if(more)more(k,w,h);
    k.strokeStyle='#20242b';k.lineWidth=6;k.strokeRect(0,0,w,h)
  });
  const led=pts=>(k,w,h)=>{k.strokeStyle='#ffffff';k.lineWidth=7;k.lineJoin=k.lineCap='round';k.beginPath();pts.forEach(([x,y],i)=>i?k.lineTo(x*w,y*h):k.moveTo(x*w,y*h));k.stroke()};
  head('passat',190,76,[[.24,.55,.3],[.53,.52,.34]],[.8,.62,.2,.3]);
  head('xc90',180,80,[[.22,.5,.33],[.5,.5,.35]],[.7,0,.31,1]);
  head('smax',200,104,[[.2,.62,.2],[.46,.52,.3]],[.68,.3,.2,.26]);
  head('rav4',200,60,[[.3,.48,.3],[.56,.48,.3]],null,true,led([[.04,.86],[.66,.86],[.95,.2]]));
  head('kuga',200,70,[[.42,.55,.33]],[.72,.42,.2,.22],true,led([[.05,.2],[.6,.16],[.95,.24]]));
  head('astra',170,90,[[.24,.52,.27],[.54,.52,.33]],[.78,.2,.23,.8]);
  head('van',130,124,[[.34,.62,.27],[.72,.42,.16]],[.05,.04,.5,.2]);
  head('logan',160,84,[[.4,.52,.36]],[.74,0,.27,1]);
  head('golf',160,90,[[.25,.42,.29],[.62,.42,.33]],[.1,.8,.5,.16]);
  head('niva',120,34,[],[.5,0,.5,1]);
  // red, then the white and the amber windows [x, y, w, h]
  const rear=(name,w,h,clear,amber,dark)=>cell('tail-'+name,w,h,k=>{
    const g=k.createLinearGradient(0,0,0,h);g.addColorStop(0,'#e8413c');g.addColorStop(.5,'#c3242a');g.addColorStop(1,'#d8332f');k.fillStyle=g;k.fillRect(-9,-9,w+18,h+18);
    k.fillStyle='#ff8a78';for(let i=0;i<3;i++)k.fillRect(w*.1,h*(.14+i*.05),w*.8,2);
    if(clear)ribs(k,...clear.map((q,i)=>q*(i%2?h:w)),'#fff4e6','#ffffff');if(amber)ribs(k,...amber.map((q,i)=>q*(i%2?h:w)),'#ff9d35','#ffc97f');
    if(dark){k.strokeStyle='#ffd0c8';k.lineWidth=5;k.beginPath();k.moveTo(w*.08,h*.8);k.lineTo(w*.7,h*.8);k.lineTo(w*.92,h*.25);k.stroke()}
    k.strokeStyle='#3c1518';k.lineWidth=5;k.strokeRect(0,0,w,h)
  });
  rear('passat',150,70,[.06,.55,.4,.26],[.5,.55,.42,.26]);rear('estate',100,104,[.1,.62,.8,.14],[.1,.42,.8,.16]);rear('xc90',84,104,[.12,.56,.76,.16],[.12,.76,.76,.16]);
  rear('smax',140,66,[.08,.5,.3,.34],[.42,.5,.46,.34]);rear('rav4',170,50,[.06,.4,.22,.4],null,true);rear('kuga',150,64,[.08,.5,.28,.32],[.4,.5,.2,.32],true);
  rear('van',62,150,[.1,.6,.8,.14],[.1,.4,.8,.16]);rear('golf',92,92,[.1,.62,.36,.24],[.5,.62,.4,.24]);rear('niva',130,56,[.05,.1,.2,.8],[.74,.1,.22,.8]);
  // The badge: the same plain, smooth oval on every car, no maker's mark. `q` is half its height.
  const badge=(k,x,y,q)=>{for(const [e,c] of [[1,'#eef1f4'],[.84,'#8c95a0'],[.7,'#aeb6bf']]){k.fillStyle=c;k.beginPath();k.ellipse(x,y+(1-e)*q*.3,q*1.5*e,q*.92*e,0,0,7);k.fill()}};
  cell('badge',110,56,(k,w,h)=>{k.fillStyle='#4b525c';k.fillRect(-9,-9,w+18,h+18);badge(k,w/2,h/2,25)});
  // Grilles
  const grille=(name,w,h,draw)=>cell('grille-'+name,w,h,k=>{k.fillStyle='#181b20';k.fillRect(-9,-9,w+18,h+18);draw(k)}),chrome='#dfe4e9';
  const bars=(k,w,h,n,q,color=chrome)=>{k.fillStyle=color;for(let i=1;i<n;i++)k.fillRect(0,h*i/n-q/2,w,q)},frame=(k,w,h,q)=>{k.strokeStyle=chrome;k.lineWidth=q*2;k.strokeRect(0,0,w,h)};
  const comb=(k,w,h,p,color)=>{k.strokeStyle=color;k.lineWidth=2;k.beginPath();for(let x=-h;x<w+h;x+=p){k.moveTo(x,0);k.lineTo(x+h,h);k.moveTo(x+h,0);k.lineTo(x,h)}k.stroke()};
  grille('passat',240,68,k=>{bars(k,240,68,5,4.5);frame(k,240,68,6);badge(k,120,34,29)});
  grille('xc90',220,82,k=>{for(let x=10;x<220;x+=17){k.fillStyle='#aab1b9';k.fillRect(x,0,3.5,82)}bars(k,220,82,5,3,'#aab1b9');frame(k,220,82,7);badge(k,110,41,31)});
  grille('smax',220,44,k=>{k.fillStyle=chrome;k.fillRect(-9,12,240,9);k.fillRect(-9,27,240,5);badge(k,110,22,18)});
  grille('rav4',230,46,k=>{bars(k,230,46,4,2.5,'#59616b');k.fillStyle=chrome;k.fillRect(-9,41,250,9);badge(k,115,22,18)});
  grille('kuga',220,84,k=>{k.fillStyle=chrome;for(const y of [8,33,58])k.fillRect(-9,y,240,13);k.fillStyle='#f6f8fa';for(const y of [9,34,59])k.fillRect(-9,y,240,4);badge(k,110,40,21)});
  grille('astra',210,58,k=>{bars(k,210,58,5,2.5,'#565e68');k.fillStyle=chrome;k.fillRect(-9,18,230,17);k.fillStyle='#f7f9fa';k.fillRect(-9,19,230,5);k.fillStyle='#22262d';k.beginPath();k.arc(105,28,27,0,7);k.fill();badge(k,105,28,25)});
  grille('van',230,96,k=>{for(const y of [22,56]){k.fillStyle='#4c545f';k.fillRect(-9,y,250,19);k.fillStyle=chrome;k.fillRect(-9,y+15,250,5)}k.fillStyle='#181b20';k.beginPath();k.arc(115,48,44,0,7);k.fill();badge(k,115,48,40)});
  grille('logan',180,58,k=>{k.fillStyle='#4a525c';for(const y of [14,38])k.fillRect(-9,y,200,8);frame(k,180,58,4);k.fillStyle='#181b20';k.fillRect(66,0,48,58);badge(k,90,29,29)});
  grille('golf',210,58,k=>{bars(k,210,58,4,5,'#59626d');badge(k,105,29,27)});
  grille('niva',330,72,k=>{k.fillStyle='#8d949d';for(let x=6;x<330;x+=13)k.fillRect(x,0,4.5,72);k.fillStyle='#c9ced5';k.fillRect(-9,32,350,7);k.fillStyle='#181b20';k.fillRect(128,8,74,56);badge(k,165,36,22)});
  cell('mesh',200,64,(k,w,h)=>{k.fillStyle='#15181d';k.fillRect(-9,-9,w+18,h+18);comb(k,w,h,14,'#474f5a')});
  cell('walker',96,96,(k,w)=>{
    k.fillStyle='#fff';k.fillRect(-9,-9,w+18,w+18);k.fillStyle='#2264b8';k.beginPath();k.arc(48,48,46,0,7);k.fill();k.strokeStyle=k.fillStyle='#fff';k.lineCap=k.lineJoin='round';
    k.beginPath();k.arc(50,20,7,0,7);k.fill();k.lineWidth=12;k.beginPath();k.moveTo(50,36);k.lineTo(47,53);k.stroke();k.lineWidth=7;
    for(const l of [[[46,55],[42,68],[31,80]],[[48,55],[58,66],[61,81]],[[52,36],[62,46],[70,48]],[[48,35],[37,43],[33,54]]]){k.beginPath();l.forEach(([x,y],i)=>i?k.lineTo(x,y):k.moveTo(x,y));k.stroke()}
  });
  cell('chair',96,48,(k,w,h)=>{
    k.fillStyle='#fff';k.fillRect(-9,-9,w+18,h+18);k.fillStyle='#2264b8';k.fillRect(3,3,w-6,h-6);k.strokeStyle=k.fillStyle='#fff';k.lineWidth=4;k.lineCap=k.lineJoin='round';
    k.beginPath();k.arc(47,9,3.6,0,7);k.fill();k.beginPath();k.moveTo(47,15);k.lineTo(48,26);k.lineTo(57,26);k.lineTo(61,37);k.lineTo(65,36);k.stroke();k.lineWidth=3.4;k.beginPath();k.arc(47,31,9.5,-.1,PI*1.32);k.stroke()
  });
  const lampCell=(name,w,h,draw)=>cell(name,w,h,k=>{k.fillStyle='#272b33';k.fillRect(-9,-9,w+18,h+18);k.beginPath();k.ellipse(w/2,h/2,w*.44,h*.43,0,0,7);k.clip();draw(k,w,h)});
  lampCell('wide',150,72,(k,w,h)=>{
    const g=k.createLinearGradient(0,0,0,h);g.addColorStop(0,'#f6f8f7');g.addColorStop(1,'#c9d2d8');k.fillStyle=g;k.fillRect(0,0,w,h);
    ribs(k,w*.79,0,w*.21,h,'#ffa63a','#ffc97a');glass(k,w*.33,h*.5,20);glass(k,w*.62,h*.5,14)
  });
  lampCell('tail',64,110,(k,w,h)=>{
    k.fillStyle='#d92f33';k.fillRect(0,0,w,h);k.fillStyle='#ff6a5e';k.fillRect(0,h*.12,w,h*.2);k.fillStyle='#fff1df';k.fillRect(0,h*.56,w,h*.13);k.fillStyle='#ffa63a';k.fillRect(0,h*.69,w,h*.12)
  });
  cell('wheel',96,96,(k,w)=>{
    const c=w/2;k.fillStyle='#3a3c46';k.fillRect(-9,-9,w+18,w+18);k.fillStyle='#c3c8d0';k.beginPath();k.arc(c,c,c*.64,0,7);k.fill();
    k.fillStyle='#4b515c';for(let i=0;i<5;i++){const a=i*tau/5;k.beginPath();k.arc(c+cos(a)*c*.38,c+sin(a)*c*.38,c*.15,0,7);k.fill()}
  });
  // Instead of a number
  cell('plate',160,34,(k,w,h)=>{
    k.fillStyle='#fdfdf8';k.fillRect(-9,-9,w+18,h+18);k.strokeStyle='#3d4350';k.lineWidth=3;k.strokeRect(2.5,2.5,w-5,h-5);
    k.fillStyle='#3d4350';bone(k,w*.36,h/2,58,18);paw(k,w*.72,h*.53,.2);k.fillStyle='#e5443f';paw(k,w*.88,h*.53,.13,.3)
  });
  cell('paw',140,173,(k,w,h)=>{k.fillStyle='#3f9d4c';k.fillRect(-9,-9,w+18,h+18);k.fillStyle='#fffaf0';paw(k,w/2,h*.56,1)});
  // On the van that brings the dog food
  cell('van',256,120,(k,w,h)=>{
    k.fillStyle='#fff';k.fillRect(-9,-9,w+18,h+18);k.save();k.translate(w/2,h/2);k.rotate(-.12);k.fillStyle='#f78a31';bone(k,0,0,214,84);k.restore();
    k.fillStyle='#fff';paw(k,w/2,h*.5,.36,-.12)
  });
  cell('dogsign',300,300,dogArt);
  cell('name',320,52,(k,w,h)=>{
    k.fillStyle='#2f6fc0';k.fillRect(-9,-9,w+18,h+18);k.fillStyle='#fff';k.font='800 33px Nunito,"Arial Rounded MT Bold",Arial,sans-serif';
    k.textAlign='center';k.textBaseline='middle';k.fillText('Вуліца Вясёлых Лапак',w/2,h*.54,w-20)
  });
  cell('busstop',96,96,(k,w)=>{
    k.fillStyle='#2f6fc0';k.fillRect(-9,-9,w+18,w+18);k.fillStyle='#fff';k.fillRect(14,12,68,72);k.fillStyle='#22262e';
    k.fillRect(25,26,46,38);k.fillStyle='#fff';k.fillRect(30,31,36,14);k.fillStyle='#22262e';k.fillRect(28,63,9,9);k.fillRect(59,63,9,9);
    k.fillStyle='#ffd85c';k.fillRect(29,54,8,5);k.fillRect(59,54,8,5)
  });
  cell('zebra',96,96,(k,w)=>{
    k.fillStyle='#2f6fc0';k.fillRect(-9,-9,w+18,w+18);k.fillStyle='#fff';k.beginPath();k.moveTo(48,9);k.lineTo(90,84);k.lineTo(6,84);k.fill();
    k.strokeStyle=k.fillStyle='#22262e';k.lineCap='round';k.beginPath();k.arc(49,31,5,0,7);k.fill();k.lineWidth=7;k.beginPath();k.moveTo(48,41);k.lineTo(46,55);k.stroke();
    k.lineWidth=5;k.beginPath();k.moveTo(46,56);k.lineTo(38,71);k.moveTo(46,56);k.lineTo(55,63);k.lineTo(57,72);k.moveTo(48,42);k.lineTo(38,50);k.moveTo(48,42);k.lineTo(57,50);k.stroke();
    for(let i=0;i<5;i++)k.fillRect(20+i*12,76,7,5)
  });
  cell('children',104,92,(k,w,h)=>{
    k.fillStyle='#fff';k.fillRect(-9,-9,w+18,h+18);k.strokeStyle='#e0403a';k.lineWidth=11;k.lineJoin='round';k.beginPath();k.moveTo(52,8);k.lineTo(97,85);k.lineTo(7,85);k.closePath();k.stroke();
    k.strokeStyle=k.fillStyle='#22262e';k.lineCap='round';
    for(const [x,s] of [[43,1],[63,.86]]){
      k.beginPath();k.arc(x+2,42,5*s,0,7);k.fill();k.lineWidth=6*s;k.beginPath();k.moveTo(x,50);k.lineTo(x-2,60);k.stroke();
      k.lineWidth=4*s;k.beginPath();k.moveTo(x-2,60);k.lineTo(x-10*s,70);k.moveTo(x-2,60);k.lineTo(x+6*s,66);k.lineTo(x+6*s,74);k.moveTo(x,50);k.lineTo(x+9*s,56);k.moveTo(x,50);k.lineTo(x-9*s,55);k.stroke()
    }
  });
  cell('parking',80,80,(k,w)=>{k.fillStyle='#2f6fc0';k.fillRect(-9,-9,w+18,w+18);k.fillStyle='#fff';k.font='900 66px Arial,sans-serif';k.textAlign='center';k.textBaseline='middle';k.fillText('P',w/2+1,w*.54)});
  cell('times',84,120,(k,w,h)=>{
    k.fillStyle='#fdfdf8';k.fillRect(-9,-9,w+18,h+18);k.fillStyle='#2f6fc0';k.fillRect(-9,-9,w+18,29);k.fillStyle='#8d95a3';
    for(let i=0;i<7;i++){k.fillRect(8,30+i*12,16,5);for(let j=0;j<4;j++)k.fillRect(32+j*12,30+i*12,j<3||i%2?8:0,5)}
  });
  // Glass, plastic, paper and the rest: a bottle, a bottle with a cap, a sheet, a bin.
  const sort=(name,draw)=>cell(name,64,64,(k,w)=>{k.fillStyle='#fff';k.fillRect(-9,-9,w+18,w+18);k.fillStyle='#39424f';draw(k)});
  sort('glass',k=>{k.fillRect(28,8,8,16);k.beginPath();k.moveTo(28,22);k.quadraticCurveTo(20,28,20,36);k.lineTo(20,56);k.lineTo(44,56);k.lineTo(44,36);k.quadraticCurveTo(44,28,36,22);k.fill();k.fillStyle='#fff';k.fillRect(20,38,24,10)});
  sort('plastic',k=>{k.fillRect(26,6,12,7);k.beginPath();k.moveTo(27,15);k.lineTo(37,15);k.lineTo(46,30);k.lineTo(42,40);k.lineTo(46,56);k.lineTo(18,56);k.lineTo(22,40);k.lineTo(18,30);k.fill()});
  sort('paper',k=>{k.fillRect(16,8,32,48);k.fillStyle='#fff';for(let i=0;i<5;i++)k.fillRect(22,16+i*8,i%2?14:20,3)});
  sort('rest',k=>{k.fillRect(14,14,36,6);k.fillRect(26,8,12,6);k.beginPath();k.moveTo(17,24);k.lineTo(47,24);k.lineTo(43,57);k.lineTo(21,57);k.fill();k.fillStyle='#fff';for(const x of [26,31,36])k.fillRect(x,30,2.5,20)});
  cell('route',200,36,(k,w,h)=>{k.fillStyle='#1d2229';k.fillRect(-9,-9,w+18,h+18);k.fillStyle='#ffb52c';paw(k,24,h*.52,.22);bone(k,w*.5,h/2,86,20);paw(k,w-24,h*.52,.22)});
  cell('rings',120,120,(k,w)=>{
    const c=w/2;k.fillStyle='#e6c08a';k.fillRect(-9,-9,w+18,w+18);
    for(let r=6;r<64;r+=5.5){k.strokeStyle=r%11<5?'#b98852':'#cc9d66';k.lineWidth=1.8+rnd();k.beginPath();for(let i=0;i<=40;i++){const a=i*tau/40,q=r*(1+.045*sin(a*3+r*.05));k.lineTo(c+cos(a)*q+3,c+sin(a)*q-2)}k.stroke()}
    k.strokeStyle='#9c6c3f';k.lineWidth=2;for(const a of [.6,2.5,4.4]){k.beginPath();k.moveTo(c+cos(a)*14,c+sin(a)*14);k.lineTo(c+cos(a+.05)*54,c+sin(a+.05)*54);k.stroke()}
  });
  cell('bark',256,72,(k,w,h)=>{
    k.fillStyle='#6d5142';k.fillRect(-9,-9,w+18,h+18);
    for(let i=0;i<150;i++){k.fillStyle=['#54392f','#836452','#5f4437','#947462'][i%4];const x=rnd()*w;k.beginPath();k.ellipse(x,rnd()*h,2+rnd()*3,7+rnd()*15,rnd()*.3-.15,0,7);k.fill()}
  });
  cell('birch',256,120,(k,w,h)=>{
    k.fillStyle='#f1ede4';k.fillRect(-9,-9,w+18,h+18);
    for(let i=0;i<60;i++){k.fillStyle=i%2?'#dcd5c8':'#fbf9f4';k.fillRect(rnd()*w,rnd()*h,2+rnd()*2,8+rnd()*22)}
    for(let i=0;i<46;i++){k.fillStyle=i%5?'#4a4440':'#7b726b';const x=rnd()*w,y=rnd()*h,l=5+rnd()*18;k.beginPath();k.ellipse(x,y,1.2+rnd()*2.1,l/2,0,0,7);k.fill()}
    for(const [x,y] of [[62,38],[176,84]]){k.fillStyle='#4a4440';k.beginPath();k.ellipse(x,y,7,13,0,0,7);k.fill();k.fillStyle='#837970';k.beginPath();k.ellipse(x,y,3,6,0,0,7);k.fill()}
  });
  // Shelves, tallest first. A little of every drawing spills over its edges.
  list.sort((a,b)=>b.h-a.h);let x=74,y=10,row=0;
  for(const c of list){if(x+c.w+10>side){x=10;y+=row+20;row=0}c.x=x;c.y=y;x+=c.w+20;row=max(row,c.h);cells[c.name]=c}
  return texture(side,tall,k=>{
    k.fillStyle='#fff';k.fillRect(0,0,side,tall);
    for(const c of list){k.save();k.beginPath();k.rect(c.x-8,c.y-8,c.w+16,c.h+16);k.clip();k.translate(c.x,c.y);c.draw(k,c.w,c.h);k.restore()}
  })
}
const uvAt=(name,u,v)=>{const c=cells[name];return name?[(c.x+u*c.w)/side,1-(c.y+v*c.h)/tall]:[.015,.98]};

// ---- Shapes ---------------------------------------------------------------
// A grid of points. The outside is where most faces look away from `from`.
function skin(g,c,rows,{art,from=[0,.5,0],loop=false,tint,us}={}){
  const n=rows.length,m=rows[0].length,pos=[],idx=[],uv=[],tone=[];
  rows.forEach((r,i)=>r.forEach((p,j)=>{pos.push(p[0],p[1],p[2]);if(art)uv.push(...uvAt(art,us?us[j]:j/(m-1),i/(n-1)));if(tint)tone.push(tint(i,j))}));
  for(let i=0;i<n-1;i++)for(let j=0;j<(loop?m:m-1);j++){const a=i*m+j,b=i*m+(j+1)%m;idx.push(a,b,a+m,b,b+m,a+m)}
  let out=0;const P=(i,k)=>pos[i*3+k];
  for(let t=0;t<idx.length;t+=3){
    const [a,b,q]=[idx[t],idx[t+1],idx[t+2]],u=[0,1,2].map(k=>P(b,k)-P(a,k)),w=[0,1,2].map(k=>P(q,k)-P(a,k)),f=[0,1,2].map(k=>P(a,k)-from[k]);
    out+=(u[1]*w[2]-u[2]*w[1])*f[0]+(u[2]*w[0]-u[0]*w[2])*f[1]+(u[0]*w[1]-u[1]*w[0])*f[2]
  }
  if(out<0)for(let t=0;t<idx.length;t+=3){const a=idx[t];idx[t]=idx[t+1];idx[t+1]=a}
  const geo=shell(pos,idx);
  if(art)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  if(tint)geo.setAttribute('tint',new T.Float32BufferAttribute(tone,1));
  const mesh=add(g,c,geo);mesh.userData.art=!!art;return mesh
}
// A drawing on a flat shape
function print(g,name,geo,x,y,z,ry=0,rx=0){
  const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,...uvAt(name,uv.getX(i),1-uv.getY(i)));
  const m=add(g,white,geo,x,y,z);m.rotation.order='YXZ';m.rotation.set(rx,ry,0);m.userData.art=true;return m
}
const card=(g,name,x,y,z,w,h,ry=0,rx=0)=>print(g,name,new T.PlaneGeometry(w,h),x,y,z,ry,rx);
// Flat dome looking along +z: lamps, buttons. Small ones are cones in disguise.
function lens(g,c,x,y,z,rx,ry,depth,yaw=0,n=10,full=false){
  const q=group(g,x,y,z,yaw),m=stack(q,c,0,0,0,full?[[1,0],[.84,.62]]:[[1,0]],n,undefined,1);m.scale.set(rx,depth,ry);m.rotation.x=PI/2;return m
}
// The same dome with a drawing on it; `out` is the side with the turn signal.
function eye(g,name,x,y,z,rx,ry,depth,yaw,n,out){
  const m=lens(g,white,x,y,z,rx,ry,depth,yaw,n,n>8),p=m.geometry.attributes.position,uv=[];
  for(let i=0;i<p.count;i++)uv.push(...uvAt(name,.5+.5*p.getX(i)*out,.5+.5*p.getZ(i)));
  m.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));m.userData.art=true;return m
}
// Weld a group into one mesh. As in kit's bake(), things darken near the ground.
function weld(root,material,axles=false){
  root.updateWorldMatrix(true,true);
  const inv=root.matrixWorld.clone().invert(),list=[];let count=0,total=0;
  root.traverse(m=>{if(m.isMesh){list.push(m);count+=m.geometry.attributes.position.count;total+=m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count}});
  const pos=new Float32Array(count*3),nor=new Float32Array(count*3),uv=new Float32Array(count*2),col=new Uint8Array(count*3);
  const idx=count>65535?new Uint32Array(total):new Uint16Array(total),axle=axles?new Float32Array(count*3):null;
  const v=new T.Vector3(),mat=new T.Matrix4(),nm=new T.Matrix3(),blank=uvAt();let p=0,k=0;
  for(const m of list){
    const a=m.geometry.attributes,c=m.material.color,ix=m.geometry.index,n=a.position.count;
    mat.multiplyMatrices(inv,m.matrixWorld);nm.getNormalMatrix(mat);
    for(let j=0;j<(ix?ix.count:n);j++)idx[k++]=p+(ix?ix.array[j]:j);
    // A mirrored part would show its inside.
    if(mat.determinant()<0)for(let j=k-(ix?ix.count:n);j<k;j+=3){const q=idx[j];idx[j]=idx[j+1];idx[j+1]=q}
    for(let j=0;j<n;j++,p++){
      v.fromBufferAttribute(a.position,j).applyMatrix4(mat);v.toArray(pos,p*3);
      const s=(.79+.21*clamp(v.y*2.3))*(a.tint?a.tint.getX(j):1)*255;
      v.fromBufferAttribute(a.normal,j).applyMatrix3(nm).normalize();v.toArray(nor,p*3);
      col[p*3]=min(255,c.r*s);col[p*3+1]=min(255,c.g*s);col[p*3+2]=min(255,c.b*s);
      uv[p*2]=m.userData.art?a.uv.getX(j):blank[0];uv[p*2+1]=m.userData.art?a.uv.getY(j):blank[1];
      if(axles&&m.userData.axle){axle[p*3]=m.userData.axle[0];axle[p*3+1]=m.userData.axle[1];axle[p*3+2]=1}
    }
  }
  const geo=new T.BufferGeometry(),set=(name,a,n,norm=false)=>geo.setAttribute(name,new T.BufferAttribute(a,n,norm));
  set('position',pos,3);set('normal',nor,3);set('uv',uv,2);set('color',col,3,true);if(axles)set('axle',axle,3);
  geo.setIndex(new T.BufferAttribute(idx,1));root.clear();
  const mesh=new T.Mesh(geo,material);root.add(mesh);return mesh
}

// ---- Cars -----------------------------------------------------------------
// The real ones that stand under these windows, squeezed to one bay of 4.2 m.
// Nose towards +z, origin on the ground. All numbers are taken from side views:
// `deck` is the line of the bonnet, the window sills and the boot, `a` and `d`
// the feet and the tops of the front and the rear window. `prow` and `stern`
// tell how far the ends lean back, from the bottom (0) to the deck (1).
// Lamps and grilles are [way along the body from its middle line, bottom, top].
const chrome=0xd5dae0,lampWhite=0xfdfcf2,rubber=0x23262c;
const kinds={
  // Volkswagen Passat B5.5
  passat:{L:2.08,W:.8,r:.312,ax:[1.25,-1.14],sill:.215,low:[.2,.25],nose:.42,tail:.34,deck:[[-2.08,.9],[-1.93,.95],[-1.45,.955],[-.5,.94],[.85,.925],[1.3,.885],[1.7,.8],[2.08,.665]],
    prow:[[0,.07],[.14,.02],[.42,0],[.52,.015],[.8,.045],[1,.12]],stern:[[0,.09],[.2,.02],[.45,0],[.58,.03],[.88,.05],[1,.11]],
    a:[.86,.2],d:[-1.5,-.9],roof:1.395,droop:[.05,.075],wb:.7,wt:.535,glass:[[.04,.05,.93],[.5,.05,.95],[.8,.05,.94],[.88,.08,.88],[.955,.34,.6]],posts:[[.445,.014],[.8,.009]],
    trim:chrome,strip:chrome,hub:'seven',head:['passat',[[.33,.5,.622],[.46,.49,.655],[.7,.5,.692],[.88,.54,.7],[.95,.6,.685]]],grille:['passat',[[0,.5,.642],[.24,.505,.638],[.3,.535,.62]]],
    rear:['passat',[[.42,.66,.8],[.6,.62,.815],[.86,.62,.835],[.98,.67,.8]]],plates:[.4,.72],mesh:[[[0,.235,.325],[.27,.24,.325],[.32,.265,.31]],[[.38,.25,.33],[.62,.26,.33],[.72,.29,.315]]],fog:[.52,.292]},
  // The same car with a boot for a big dog
  estate:{like:'passat',deck:[[-2.08,.9],[-1.93,.945],[-.5,.94],[.85,.925],[1.3,.885],[1.7,.8],[2.08,.665]],d:[-1.97,-1.74],pinch:.05,tail:.28,droop:[.05,.04],wt:.56,rails:0x6b727c,
    glass:[[.035,.05,.93],[.5,.05,.95],[.86,.05,.93],[.95,.1,.86]],posts:[[.35,.012],[.645,.012]],rear:['estate',[[.54,.6,.83],[.8,.59,.86],[.95,.62,.84]]]},
  // Volvo XC90, the first one
  xc90:{L:2.09,W:.8,r:.36,ax:[1.29,-1.17],sill:.3,low:[.3,.34],nose:.34,tail:.22,pinch:.04,square:3.2,deck:[[-2.09,1],[-1.95,1.04],[-1,1.03],[.95,.995],[1.4,.965],[1.8,.905],[2.09,.815]],crown:[.03,.05],
    prow:[[0,.07],[.15,.01],[.4,0],[.52,.03],[.85,.045],[1,.1]],stern:[[0,.07],[.2,0],[.42,0],[.52,.04],[.9,.05],[1,.1]],
    a:[.98,.42],d:[-2,-1.8],roof:1.555,droop:[.045,.04],wb:.71,wt:.585,glass:[[.035,.05,.92],[.5,.05,.93],[.93,.07,.9]],posts:[[.335,.012],[.625,.012]],clad:.24,cladTone:2.3,
    trim:chrome,rails:0x3b4048,hub:'ten',head:['xc90',[[.37,.6,.775],[.62,.6,.79],[.84,.615,.81],[.93,.645,.8]]],grille:['xc90',[[0,.575,.78],[.28,.575,.775],[.31,.6,.76]]],
    rear:['xc90',[[.6,.76,.98],[.8,.74,1],[.94,.78,.98]]],pillar:.72,plates:[.475,.8],mesh:[[[0,.35,.41],[.5,.36,.41],[.6,.37,.4]]],fog:[.62,.44]},
  // Ford S-Max: big sleepy eyes that run up the wings
  smax:{L:2.08,W:.8,r:.325,ax:[1.27,-1.2],sill:.225,low:[.2,.27],nose:.5,tail:.27,pinch:.08,deck:[[-2.08,.97],[-1.93,1.03],[-.6,1],[1.1,.96],[1.5,.895],[1.85,.795],[2.08,.69]],
    prow:[[0,.05],[.15,.01],[.4,0],[.6,.03],[.85,.075],[1,.15]],stern:[[0,.08],[.2,.01],[.42,0],[.55,.03],[.9,.045],[1,.1]],
    a:[1.14,.36],d:[-2,-1.72],roof:1.505,droop:[.075,.075],wb:.71,wt:.555,glass:[[.02,.04,.3],[.09,.05,.9],[.5,.07,.94],[.78,.13,.92],[.93,.3,.82]],posts:[[.115,.014],[.39,.012],[.69,.012]],
    trim:0x23262c,hub:'seven',head:['smax',[[.36,.57,.655],[.5,.555,.71],[.72,.56,.765],[.95,.63,.82],[1.1,.74,.815]]],grille:['smax',[[0,.59,.665],[.28,.6,.66],[.33,.615,.645]]],
    rear:['smax',[[.46,.8,.93],[.7,.77,.96],[.92,.78,.98],[1.02,.84,.96]]],plates:[.475,.74],mesh:[[[0,.24,.41],[.36,.24,.41],[.45,.27,.38]],[[.54,.27,.36],[.72,.28,.4],[.76,.3,.38]]],fog:[.65,.32]},
  // Toyota RAV4, the angular one
  rav4:{L:2.08,W:.8,r:.35,ax:[1.29,-1.15],sill:.3,low:[.29,.33],nose:.36,tail:.26,pinch:.07,square:3,deck:[[-2.08,1.02],[-1.94,1.08],[-1.1,1.05],[.98,1],[1.4,.975],[1.8,.925],[2.08,.83]],crown:[.025,.05],
    prow:[[0,.08],[.14,.02],[.34,0],[.6,.02],[.84,.03],[1,.1]],stern:[[0,.07],[.2,0],[.4,0],[.5,.05],[.86,.02],[1,.08]],
    a:[1,.4],d:[-1.96,-1.66],roof:1.54,droop:[.05,.06],wb:.71,wt:.575,glass:[[.035,.05,.92],[.45,.07,.94],[.66,.12,.93],[.83,.36,.9],[.93,.62,.82]],posts:[[.365,.014],[.66,.014]],clad:.27,
    trim:0x23262c,rails:0x4a5059,hub:'five',head:['rav4',[[.35,.715,.765],[.6,.7,.795],[.84,.735,.845],[.99,.8,.86]]],grille:['rav4',[[0,.705,.775],[.35,.71,.765]]],
    rear:['rav4',[[.36,.9,.955],[.64,.86,.98],[.86,.85,1],[1.02,.92,1]]],plates:[.52,.72],mesh:[[[0,.4,.68],[.36,.4,.68],[.47,.4,.55]],[[.6,.42,.58],[.76,.46,.62],[.8,.5,.6]]],fog:[.7,.51]},
  // Ford Kuga
  kuga:{L:2.08,W:.8,r:.345,ax:[1.25,-1.21],sill:.285,low:[.27,.32],nose:.46,tail:.28,pinch:.08,deck:[[-2.08,1],[-1.94,1.06],[-1.1,1.04],[1.02,.99],[1.4,.955],[1.8,.88],[2.08,.78]],crown:[.03,.05],
    prow:[[0,.08],[.14,.02],[.34,0],[.6,.02],[.86,.05],[1,.12]],stern:[[0,.08],[.2,0],[.4,0],[.52,.05],[.88,.03],[1,.09]],
    a:[1.05,.38],d:[-1.98,-1.7],roof:1.545,droop:[.06,.07],wb:.71,wt:.56,glass:[[.03,.05,.9],[.4,.06,.94],[.68,.13,.92],[.86,.36,.88],[.95,.58,.76]],posts:[[.375,.013],[.67,.013]],clad:.2,
    trim:0x23262c,rails:0x4a5059,hub:'five',head:['kuga',[[.37,.655,.725],[.6,.65,.775],[.86,.71,.835],[1.06,.79,.84]]],grille:['kuga',[[0,.545,.745],[.25,.55,.74],[.35,.635,.715]]],
    rear:['kuga',[[.4,.82,.92],[.66,.8,.955],[.9,.84,.985],[1.04,.91,.98]]],plates:[.475,.68],mesh:[[[0,.33,.42],[.4,.34,.42],[.47,.36,.4]],[[.56,.38,.49],[.74,.4,.54],[.78,.43,.52]]],fog:[.67,.45]},
  // Opel Astra Caravan
  astra:{L:2.07,W:.795,r:.305,ax:[1.27,-1.24],sill:.22,low:[.2,.25],nose:.44,tail:.24,deck:[[-2.07,.92],[-1.95,.96],[-.5,.95],[.9,.935],[1.3,.895],[1.7,.81],[2.07,.675]],
    prow:[[0,.05],[.15,.01],[.4,0],[.52,.02],[.85,.07],[1,.14]],stern:[[0,.06],[.2,0],[.42,0],[.5,.03],[.9,.04],[1,.07]],
    a:[.93,.3],d:[-1.99,-1.79],roof:1.44,droop:[.05,.03],wb:.7,wt:.555,glass:[[.035,.05,.92],[.5,.05,.94],[.94,.07,.9]],posts:[[.355,.013],[.655,.013]],
    trim:0x23262c,strip:0x4b515b,rails:0x6b727c,hub:'cover',head:['astra',[[.35,.52,.625],[.5,.5,.665],[.72,.51,.705],[.88,.56,.72],[.95,.63,.7]]],grille:['astra',[[0,.55,.645],[.27,.55,.635],[.31,.57,.62]]],
    rear:['estate',[[.66,.6,.9],[.8,.58,.92],[.91,.62,.91]]],pillar:.5,plates:[.415,.7],mesh:[[[0,.25,.33],[.42,.26,.33],[.5,.28,.32]]],fog:[.62,.3]},
  // Volkswagen Transporter
  van:{L:2.09,W:.805,r:.32,ax:[1.35,-1.22],sill:.25,low:[.24,.28],nose:.36,tail:.2,square:3.2,deck:[[-2.09,1.02],[-1.95,1.05],[1.35,1.05],[1.6,1],[1.85,.92],[2.09,.81]],
    prow:[[0,.05],[.15,0],[.4,0],[.5,.02],[.85,.07],[1,.14]],stern:[[0,.03],[.2,0],[.36,0],[.42,.03],[1,.04]],
    a:[1.5,.86],d:[-2.02,-1.97],roof:1.8,droop:[.03,.02],wb:.735,wt:.665,glass:[[.03,.05,.9],[.15,.05,.93],[.27,.05,.93]],posts:[],clad:.12,
    trim:0x23262c,strip:0x3a4049,hub:'disc',head:['van',[[.42,.61,.8],[.6,.59,.86],[.8,.62,.905],[.92,.7,.92]]],grille:['van',[[0,.625,.8],[.36,.64,.79]]],
    rear:['van',[[.71,.62,1.02],[.82,.62,1.03],[.9,.64,1.02]]],plates:[.45,.78],mesh:[[[0,.3,.4],[.5,.31,.4],[.6,.33,.38]]],fog:[.68,.36]},
  // Renault Logan
  logan:{L:2.07,W:.795,r:.305,ax:[1.29,-1.28],sill:.235,low:[.22,.27],nose:.36,tail:.24,square:3.1,deck:[[-2.07,.98],[-1.95,1.02],[-1.4,1.02],[-.5,.98],[.94,.955],[1.3,.925],[1.72,.855],[2.07,.74]],
    prow:[[0,.05],[.15,.01],[.4,0],[.55,.02],[.85,.05],[1,.11]],stern:[[0,.06],[.2,0],[.42,0],[.52,.03],[.95,.05],[1,.08]],
    a:[.94,.36],d:[-1.45,-1.02],roof:1.45,droop:[.045,.06],wb:.7,wt:.56,glass:[[.04,.06,.9],[.45,.06,.93],[.84,.07,.9],[.91,.14,.76]],posts:[[.475,.016],[.82,.01]],
    trim:0x23262c,strip:0x4b515b,hub:'cover',head:['logan',[[.35,.575,.695],[.55,.565,.735],[.78,.585,.775],[.9,.65,.77]]],grille:['logan',[[0,.585,.715],[.2,.59,.7],[.27,.62,.68]]],
    rear:['estate',[[.6,.66,.93],[.78,.64,.955],[.9,.68,.94]]],plates:[.43,.76],mesh:[[[0,.27,.36],[.46,.28,.36],[.55,.3,.34]]],fog:[.66,.32]},
  // Volkswagen Golf, the fourth
  golf:{L:2.06,W:.8,r:.31,ax:[1.24,-1.24],sill:.225,low:[.205,.25],nose:.44,tail:.28,pinch:.06,deck:[[-2.06,.9],[-1.92,.955],[-.5,.95],[.9,.955],[1.4,.945],[1.75,.855],[2.06,.7]],
    prow:[[0,.05],[.15,.01],[.4,0],[.52,.02],[.85,.06],[1,.13]],stern:[[0,.08],[.2,.01],[.42,0],[.54,.04],[.9,.06],[1,.1]],
    a:[.9,.26],d:[-1.97,-1.56],roof:1.405,droop:[.05,.05],wb:.7,wt:.555,glass:[[.035,.05,.92],[.5,.05,.94],[.7,.05,.92],[.77,.13,.84]],posts:[[.42,.014],[.685,.011]],
    trim:0x23262c,strip:0x2f343c,hub:'alloy',head:['golf',[[.34,.535,.66],[.48,.515,.69],[.72,.525,.735],[.86,.58,.74]]],grille:['golf',[[0,.555,.675],[.28,.56,.66]]],
    rear:['golf',[[.52,.62,.84],[.76,.6,.87],[.92,.64,.85]]],plates:[.415,.46],mesh:[[[0,.25,.34],[.5,.26,.34],[.6,.28,.32]]]},
  // Lada Niva stands high on its legs: there is room for a cat below.
  niva:{L:1.95,W:.79,r:.35,ax:[1.24,-1.1],sill:.37,low:[.4,.44],nose:.16,tail:.16,square:4.5,deck:[[-1.95,.94],[-1.85,.98],[-.8,.99],[.78,.985],[1.3,.975],[1.7,.955],[1.95,.905]],crown:[.03,.03],
    prow:[[0,.05],[.12,0],[.3,0],[.36,.03],[.9,.03],[1,.07]],stern:[[0,.05],[.15,0],[.9,.02],[1,.06]],flank:[[0,.05],[.1,.02],[.4,.01],[.72,0],[.76,.02],[.95,.03],[1,.06]],
    a:[.8,.42],d:[-1.86,-1.5],roof:1.53,droop:[.035,.035],wb:.69,wt:.575,glass:[[.045,.07,.9],[.5,.07,.93],[.86,.07,.9],[.93,.14,.8]],posts:[[.475,.02]],
    trim:0x23262c,hub:'disc',head:['niva',[[.38,.835,.875],[.72,.835,.88]]],eyes:[.55,.735,.088],grille:['niva',[[0,.63,.825],[.5,.63,.825],[.74,.65,.82]]],
    rear:['niva',[[.44,.62,.74],[.72,.62,.74]]],plates:[.49,.78],bumper:[.5,.53],mesh:[]}
};
for(const name in kinds){const s=kinds[name];if(s.like)kinds[name]={...kinds[s.like],...s}}
const flank=[[0,.06],[.1,.02],[.32,0],[.62,0],[.8,.014],[.93,.035],[1,.075]];
// One end seen from above is a superellipse; `l` runs along it from the middle
// line, passes the corner and goes on along the straight side.
function outlineAt(s,end,l){
  const D=end>0?s.nose:s.tail,n=end>0?s.square||2.7:s.square||3.2,key=end>0?'bow':'aft',a=abs(l),e=l<0?-1:1;
  let p=s[key];
  if(!p){p=s[key]=[[0,0,0]];for(let i=1,k=0;i<=40;i++){const q=i/40*PI/2,x=s.W*pow(sin(q),2/n),z=D*(1-pow(max(0,cos(q)),2/n)),o=p[i-1];p.push([k+=hypot(x-o[1],z-o[2]),x,z])}}
  const len=p[40][0];if(a>=len)return {x:e*s.W,z:end*(s.L-D-a+len),nx:e,nz:0};
  let i=1;while(p[i][0]<a)i++;
  const t=(a-p[i-1][0])/(p[i][0]-p[i-1][0]),x=mix(p[i-1][1],p[i][1],t),d=mix(p[i-1][2],p[i][2],t),u=pow(x/s.W,n-1)/s.W,v=pow(max(0,1-d/D),n-1)/D,h=hypot(u,v);
  return {x:e*x,z:end*(s.L-d),nx:e*u/h,nz:end*v/h}
}
const corner=(s,end)=>{outlineAt(s,end,0);return s[end>0?'bow':'aft'][40][0]};
// A point of the bodywork: a place on the outline and a share of the height
function lift(s,c,v,o=0){
  const w=c.nz*c.nz,base=mix(s.sill,s.low[c.nz<0?1:0],w),lo=c.arch?max(base,c.arch):base,top=line(s.deck,c.z);
  const m=line(s.flank||flank,c.arch?max(v,.32):v)-o,n=line(c.nz<0?s.stern:s.prow,v)-o;
  return [c.x-c.nx*m,mix(lo,top,v),c.z-c.nz*n]
}
function skid(s,z){
  // The side of the body at `z`, also where it already turns to the bumper
  const end=z>0?1:-1,D=end>0?s.nose:s.tail,d=abs(z)-s.L+D;if(d<=0)return {x:s.W,z,nx:1,nz:0};
  let a=0,b=corner(s,end);for(let i=0;i<12;i++){const m=(a+b)/2;abs(outlineAt(s,end,m).z)>abs(z)?a=m:b=m}
  return outlineAt(s,end,a)
}
function wheel(g,s,x,z,axled,near){
  const sd=sign(x),n=near?14:9,r=s.r,out=abs(x),prof=near?[[.66,-.012],[.96,.002],[1,-.17]]:[[1,-.01],[1,-.17]];
  const rows=prof.map(([q,o])=>ring(n,a=>[sd*(out+o),r+sin(a)*q*r,z+cos(a)*q*r]));
  const inner=add(g,dark,new T.CircleGeometry(r*.99,near?10:7),sd*(out-.165),r,z);inner.rotation.y=-sd*PI/2;
  const parts=[inner,skin(g,tyre,rows,{from:[sd*(out-.1),r,z],loop:true}),print(g,near?s.hub:'wheel',new T.CircleGeometry(near?r*.68:r,n),sd*(out-.013),r,z,sd*PI/2)];
  if(axled)for(const m of parts)m.userData.axle=[r,z]
}
function hull(g,s,paint,near){
  const R=s.r+.055,right=[],over=near?[1,.8,.35,-.35,-.8,-1]:[.98,.5,-.5,-.98],ends=near?[0,.34,.62,.84,1]:[0,.62,.87,1];
  const wheelhouse=z=>{right.push({x:s.W,z:z+R+.01,nx:1,nz:0});for(const q of over)right.push({x:s.W,z:z+q*R,nx:1,nz:0,arch:s.r+sqrt(max(0,1-q*q))*R});right.push({x:s.W,z:z-R-.01,nx:1,nz:0})};
  for(const q of ends)right.push(outlineAt(s,1,q*corner(s,1)));
  wheelhouse(s.ax[0]);wheelhouse(s.ax[1]);
  for(const q of ends.slice().reverse())right.push(outlineAt(s,-1,q*corner(s,-1)));
  const loop=[...right,...right.slice(1,-1).reverse().map(c=>({...c,x:-c.x,nx:-c.nx}))];
  // Dark paint shows the sky on its shoulders more than a light one does.
  const {r,g:G,b}=new T.Color(paint),k=1+1.3*clamp(1-(r+G+b)*1.6),cl=s.clad,plastic=(s.cladTone||.17);
  const rows=near?[[0,cl?plastic:.6],...(cl?[[cl-.005,plastic],[cl,.92]]:[[.12,.86],[.26,.95]]),[.42,1],[.6,1.03],[.78,mix(1,k,.35)],[.91,k*1.06],[1,k*1.02]]:[[0,cl?plastic:.6],[cl||.2,cl?plastic:.9],...(cl?[[cl+.01,.95]]:[]),[.62,1.02],[.9,k*1.05],[1,k]];
  const inner=loop.map(c=>{const p=lift(s,c,0);return [p[0]-c.nx*.3,p[1]+.02,p[2]-c.nz*.25]});
  skin(g,paint,[inner,...rows.map(([v])=>loop.map(c=>lift(s,c,v)))],{loop:true,from:[0,.5,0],tint:i=>i?rows[i-1][1]:.12});
  // One should not see through the wheel arches.
  for(const e of [-1,1])skin(g,dark,[s.r*2+.1,max(.3,s.sill)].map(y=>[-1,1].map(q=>[e*s.W*.62,y,q*(s.L-.35)])),{from:[0,.5,0]});
  // The bonnet, a ledge under the windows, the boot
  const X=[...ends.slice(1).reverse().map(x=>-x),...ends],[c0,c1]=s.crown||[.04,.03],hump=x=>{x=abs(x);return x>.5?c1*(1-x)*2:mix(c0,c1,x*2)};
  const lip=end=>X.map(x=>lift(s,outlineAt(s,end,x*corner(s,end)),1)),at=z=>X.map(x=>[x*(s.W-line(s.flank||flank,1)+.004),line(s.deck,z)+hump(x)-(abs(x)>.9?.006:0),z]);
  const blend=(a,b,t,h)=>a.map((p,i)=>{const z=mix(p[2],b[i][2],t);return [mix(p[0],b[i][0],t),line(s.deck,z)+hump(X[i])*h,z]});
  const zf=s.L-s.nose,zb=s.tail-s.L,A=at(zf),B=at(zb),F=lip(1),Q=lip(-1),mid=(near?[s.ax[0],s.a[0],s.d[0]+.1]:[s.a[0],s.d[0]+.1]).filter(z=>z<zf-.02&&z>zb+.02);
  skin(g,paint,[F,...(near?[blend(F,A,.3,.75)]:[]),blend(F,A,.65,.97),A,...mid.map(at),B,blend(Q,B,.5,.9),Q],{from:[0,.3,0],tint:()=>k*1.03});
}
function car(g,type,paint,winter,{near=true,axles=false,fresh=false,thin=1}={}){
  const s=kinds[type],{L,a,d,wb,wt}=s,deck=z=>line(s.deck,z),zm=mix(a[1],d[1],.36);
  hull(g,s,paint,near);
  const ridge=z=>{const q=z>zm?(z-zm)/(a[1]-zm):(z-zm)/(zm-d[1]);return s.roof-s.droop[z>zm?0:1]*q*q},deep=shade(paint,.42),bulge=.12;
  // A cabin gets narrower towards the tail.
  const slim=u=>1-(s.pinch||0)*pow(clamp(u),3);
  const pt=(u,t,o=0)=>{const z0=mix(a[0],d[0],u),z1=mix(a[1],d[1],u);return [(mix(wb,wt,t)+.07*t*(1-t))*slim(u)+o,mix(deck(z0)-.02,ridge(z1)-.045,t),mix(z0,z1,t)]};
  const ts=near?[1,.5,0]:[1,0],xs=near?[-1,-.5,0,.5,1]:[-1,0,1];
  // On the bodywork: `l` along the outline, `y` above the ground
  const on=(end,l,y,o)=>{const c=outlineAt(s,end,l),lo=mix(s.sill,s.low[end>0?0:1],c.nz*c.nz),top=deck(c.z);return lift(s,{...c,arch:0},clamp((y-lo)/(top-lo)),o)};
  const patch=(art,end,cols,o=.01,pair=true)=>{
    for(const e of pair?[1,-1]:[0]){
      const list=pair?cols:[...cols.slice(1).reverse().map(([l,p,q])=>[-l,p,q]),...cols],use=[];
      list.forEach((c,i)=>{if(i){const p=list[i-1],n=near?ceil((c[0]-p[0])/.15):1;for(let k=1;k<n;k++)use.push(c.map((v,j)=>mix(p[j],v,k/n)))}use.push(c)});
      const l0=use[0][0],l1=use[use.length-1][0],n=near&&max(...use.map(c=>c[2]-c[1]))>.09?2:1,str=typeof art==='string';
      skin(g,str?white:art,[...Array(n+1)].map((_,i)=>use.map(([l,p,t])=>on(end,(pair?e:end)*l,mix(t,p,i/n),o))),{art:str?art:undefined,from:[0,.5,0],us:use.map(c=>(c[0]-l0)/(l1-l0))})
    }
  };
  // Windows
  skin(g,white,ts.map(t=>{const p=pt(0,t);return xs.map(x=>[x*p[0],p[1]+t*.035*(1-x*x),p[2]+bulge*(1-x*x)])}),{art:'wind'});
  skin(g,white,ts.map(t=>{const p=pt(1,t);return xs.map(x=>[-x*p[0],p[1]+t*.035*(1-x*x),p[2]-bulge*.5*(1-x*x)])}),{art:'rear'});
  const win=s.glass,span=win[win.length-1][0]-win[0][0],sideU=near?win:[win[0],win[win.length>>1],win[win.length-1]];
  const rim=u=>{let i=1;while(i<win.length-1&&u>win[i][0])i++;const p=win[i-1],q=win[i],t=clamp((u-p[0])/(q[0]-p[0]));return [mix(p[1],q[1],t),mix(p[2],q[2],t)]};
  for(const e of [-1,1]){
    const to=p=>[p[0]*e,p[1],p[2]];
    skin(g,paint,ts.map(t=>(near?[0,.33,.67,1]:[0,1]).map(u=>to(pt(u,t)))),{tint:()=>.94});
    const sheet=(c,o,art,more)=>skin(g,c,(near?[1,.5,0]:[1,0]).map(k=>sideU.map(([u,p,q],i)=>to(pt(u+(i?i===sideU.length-1?more:0:-more),mix(p-more*1.6,q+more*1.3,k),o)))),{art,us:sideU.map(c=>(c[0]-win[0][0])/span)});
    if(near)sheet(rubber,.004,undefined,.008);sheet(white,.008,'side',0);
    for(const [u,h] of s.posts){const [p,q]=rim(u);skin(g,rubber,ts.map(k=>[u-h,u+h].map(u=>to(pt(u,mix(p,q,k),.0115)))))}
    for(const u of [0,1]){const w=u?.045:.034;pipe(g,paint,ts.map(t=>to(pt(u,t,-w*.55))),w,near?5:4)}
    // Tall lamps climb up the last pillar.
    if(s.pillar){const w=.05;pipe(g,0xc8282b,[-.1,.5,1].slice(near?0:1).map(k=>{const p=pt(1,k*s.pillar,-.024);return [e*p[0],p[1],p[2]-.008]}),w,near?6:4,0,CAP)}
    if(near){
      const side=(z,y,o=.004)=>{const c=skid(s,z),lo=s.sill,p=lift(s,c,clamp((y-lo)/(deck(c.z)-lo)),o);return [e*p[0],p[1],p[2]]};
      const run=(c,z0,z1,y,h,o)=>skin(g,c,[y+h,y-h].map(y=>[0,.5,1].map(q=>side(mix(z0,z1,q),y,o))));
      // A line under the windows, door gaps, handles, a mirror
      pipe(g,s.trim,win.map(([u,p])=>to(pt(u,p-.012,.012))),.0085,3);if(s.trim===chrome)pipe(g,chrome,win.map(([u,p,q])=>to(pt(u,q+.012,.01))),.0075,3);
      const pillar=s.posts.find(p=>p[0]>.25),zb=pillar?mix(a[0],d[0],pillar[0]):.42,low=s.sill+.1,arch=s.ax[1]+s.r+.06,doors=type!=='niva';
      const gap=pts=>skin(g,deep,pts.map(([z,y])=>[-.006,.006].map(o=>side(z+o,y))));
      const zh=min(a[0]-.12,s.ax[0]-s.r-.12);
      gap([[zh+.03,deck(zh)-.05],[zh,.62],[zh,low]]);gap([[zb,deck(zb)-.03],[zb,.6],[zb,low]]);
      if(type==='van'){skin(g,deep,[.8,.785].map(y=>[-.55,-1.85].map(z=>side(z,y))));gap([[-.55,1.02],[-.55,.6],[-.55,low]])}
      else if(doors)gap([[arch+.13,deck(arch)-.03],[arch+.1,.75],[arch-.03,.62]]);
      const hy=deck(zb)-.13;for(const z of type==='van'?[zb+.13,-.42]:doors?[zb+.14,arch+.26]:[zb+.14]){const p=side(z,hy,.012);brick(g,s.trim===chrome?chrome:s.clad?paint:deep,p[0],p[1],p[2],.026,.03,.15,.008)}
      if(s.strip)run(s.strip,zh-.03,arch+.02,mix(s.sill,deck(0),.4),.011,.012);
      const m=pt(.1,.13);blob(g,s.trim===chrome||type==='van'||type==='niva'?type==='passat'||type==='estate'||type==='xc90'?paint:dark:paint,e*(m[0]+.085),m[1]+.05,m[2]+.03,.056,.056,.07,8,4);box(g,dark,e*(m[0]+.03),m[1]+.02,m[2]+.03,.08,.03,.05)
    }
    for(const z of s.ax)wheel(g,s,e*(s.W-.022),z,axles,near)
  }
  // Roof, a lip over the glass at both ends
  const roof=(z,x)=>{const q=abs(x);return [x*(wt+.028)*slim((a[1]-z)/(a[1]-d[1])),ridge(z)+(q>.99?-.07:q>.94?-.022:q>.6?.016:.035),z+bulge*(1-x*x)*(z>zm?1:-.5)]};
  const rs=near?[1,.96,.62,0,-.62,-.96,-1]:[1,.94,0,-.94,-1],za=a[1]+.035,zd=d[1]-.03,zs=near?[0,.02,.3,.65,.98,1]:[0,.02,.5,.98,1];
  skin(g,paint,zs.map((q,i)=>rs.map(x=>{const p=roof(mix(za,zd,q),x);if(!i||i===zs.length-1)p[1]-=.045;return p})),{from:[0,.9,0],tint:()=>1.04});
  // The face: every maker has its own
  patch('head-'+s.head[0],1,s.head[1],.014);patch('grille-'+s.grille[0],1,s.grille[1],.012,false);patch('tail-'+s.rear[0],-1,s.rear[1],.014);
  s.mesh.forEach((m,i)=>{if(near||!i)patch('mesh',1,m,.009,!!i)});
  // Seams above both bumpers and round the lid of the boot
  if(near){
    const y0=mix(s.low[1],deck(-L),.44),y1=mix(s.low[0],deck(L),s.clad?.36:.47),lamp=s.rear[1][0][0],q=lamp<.5?.62:lamp-.025,lid=deck(-L)-.03;
    patch(deep,-1,[[0,y0-.007,y0+.007],[.9,y0-.007,y0+.007]],.006,false);
    if(!s.bumper)patch(deep,1,[[s.mesh[0][s.mesh[0].length-1][0]+.02,y1-.006,y1+.006],[.88,y1-.006,y1+.006]],.006);
    for(const e of [-1,1])skin(g,deep,[-.006,.006].map(o=>[y0,mix(y0,lid,.5),lid].map(y=>on(-1,e*(q+o),y,.005))),{from:[0,.5,0]})
  }
  const plate=(end,y)=>{const p=on(end,0,y,s.bumper&&end>0?.05:.012),q=end>0?0:PI;if(near)box(g,dark,0,y,p[2],.47,.115,.02);card(g,'plate',0,y,p[2]+end*.0125,.44,.0935,q)};
  plate(1,s.plates[0]);plate(-1,s.plates[1]);
  if(s.eyes){const [x,y,q]=s.eyes;for(const e of [-1,1]){const p=on(1,e*x,y,.016);lens(g,chrome,p[0],p[1],p[2],q*1.12,q*1.12,.012,0,near?14:8);lens(g,lampWhite,p[0],p[1],p[2]+.006,q,q,.04,0,near?14:8,near)}}
  if(s.bumper)s.bumper.forEach((y,i)=>{const e=i?-1:1;patch(0xc3c9d1,e,[[0,y-.045,y+.045],[.8,y-.045,y+.045],[1,y-.04,y+.04]],.045,false)});
  if(near){
    if(s.fog)for(const e of [-1,1]){const p=on(1,e*s.fog[0],s.fog[1],.012);lens(g,lampWhite,p[0],p[1],p[2],.034,.034,.02,e*.35,7)}
    const by=type==='golf'?.79:type==='van'?.92:min(deck(-L)-.075,s.plates[1]+.115),p=on(-1,0,by,.012);card(g,'badge',0,p[1],p[2]-.004,.11,.056,PI);
    for(const x of [-.34,.2])pipe(g,dark,[[x,deck(a[0])+.02,a[0]+bulge+.03],[x+.3,deck(a[0])+.075,a[0]+.045]],.009,3);
    pipe(g,steel,[[-.42,s.low[1]+.02,-L+.2],[-.42,s.low[1]+.02,-L+.0]],.026,6);
    if(s.d[0]<-1.8&&type!=='van'&&type!=='niva')brick(g,paint,0,ridge(zd)+.0,zd-.035,wt*1.6,.03,.12,.012);
    if(s.rails)for(const e of [-1,1])pipe(g,s.rails,[[e*wt*.93,ridge(za)-.01,za-.12],[e*wt*.93,ridge(zm)+.03,za-.3],[e*wt*.93,ridge(zm)+.028,zd+.35],[e*wt*.93,ridge(zd)-.01,zd+.14]],.015,4,.08)
  }
  if(winter)carSnow(g,s,{ridge,deck,za,zd,near,fresh,thin});
  const spot=(end,[,l])=>[1,-1].map(e=>on(end,e*(l[0][0]+l[l.length-1][0])/2,(l[1][1]+l[1][2])/2,.03));
  return {lamps:spot(1,s.head),tails:spot(-1,s.rear),pt,s}
}
// A soft cushion on a patch of roof or bonnet. Its rim sinks into the paint.
function cushion(g,z0,z1,halfWidth,y,t,k,near=true){
  const U=near?[-1,-.92,-.76,-.3,.3,.76,.92,1]:[-1,-.8,0,.8,1],V=near?[0,.06,.2,.5,.8,.94,1]:[0,.18,.5,.82,1];
  const up=(i,n)=>{i=min(i,n-1-i);return near?[0,.5,.88,1][min(3,i)]:[0,.8,1][min(2,i)]};
  skin(g,snow,V.map((v,i)=>U.map((u,j)=>{
    const h=min(up(i,V.length),up(j,U.length)),wave=sin(i*2.1+j*1.7+k*5);
    // Round corners
    const w=2*v-1,x=u*halfWidth*(1+(h?0:.012*wave))*(1-.12*pow(w,6)),z=mix(z0,z1,.5+w/2*(1-.1*pow(u,6)))+(h?0:.02*sin(j*2.4+k));
    return [x,y(x,z)+(h?t*h*(1+.12*wave):-.045),z]
  })),{from:[0,.4,(z0+z1)/2]})
}
function carSnow(g,s,{ridge,deck,za,zd,near,fresh,thin}){
  const k=s.L+s.roof*3+za,top=x=>.035-.055*pow(abs(x)/s.wt,4);
  cushion(g,za-.02,zd+.02,s.wt-.005,(x,z)=>ridge(z)+top(x),(fresh?.012:.125)*thin,k,near);
  if(!fresh&&thin>.5&&s.a[0]<1.3)cushion(g,s.a[0]+.17,s.L-.2,s.W-.15,(x,z)=>deck(z)+.045-.06*pow(abs(x)/s.W,3)-.12*pow(abs(x)/s.W,4)*clamp((z-s.L+.6)/.5),.095*thin,k+1,near);
  if(s.d[0]>-1.7)cushion(g,s.d[0]-.12,-s.L+.12,s.W-.15,(x,z)=>deck(z)+.03-.05*pow(abs(x)/s.W,3),.08*thin,k+2,near);
  if(near&&!fresh)for(const e of [-1,1]){const y=line(s.deck,s.a[0]);tuft(g,e*(s.wb+.09),y+.115,s.a[0]-.1,.05,.04,.06)}
}
// A city bus: one skin over cross sections with straight sides, tail to nose,
// climbing over the wheels by itself. Doors are on the kerb side.
function coachwork(g,s,paint){
  const {L,W}=s,R=s.r+.075,top=s.top,wide=(z,y)=>W*(1-.05*pow(clamp((y-top+.4)/.4),2)-.05*pow(clamp((.42-y)/.22),2)),at=[];
  const bend=(z,x)=>z-sign(z)*(z>0?.16:.09)*(x/W)*(x/W)*smooth((abs(z)-L+1)/1);
  at.push([-L,1],[-L+.05,.42],[-L+.17,0]);
  for(const z of [s.ax[1],s.ax[0]]){at.push([z-R-.012,0]);for(const q of [1,.92,.62,.2,-.2,-.62,-.92,-1])at.push([z-q*R,0,s.r+sqrt(max(0,1-q*q))*R]);at.push([z+R+.012,0])}
  at.push([L-.37,0],[L-.17,0],[L-.05,.42],[L,1]);
  const rows=at.map(([z,e,arch=0])=>{
    const lo=max(s.sill,arch)+e*.025,hi=top-e*.13,X=y=>wide(z,y)-e*.12,h=[lo+.03,max(lo+.065,s.sill+.13),max(lo+.09,.6),hi-.12,hi-.025];
    const r=[[.42,max(lo,.36)],[X(lo)-.1,lo],...h.map((y,i)=>[X(y)-(i===4?.035:0),y]),[X(hi)-.15,hi+.012]];
    return [...r,[0,hi+.035],...r.slice().reverse().map(([x,y])=>[-x,y])].map(([x,y])=>[x,y,bend(z,x)])
  });
  const close=z=>rows[0].map(()=>[0,1.35,z]),tones=[.16,.16,.7,.88,.97,1.06,1.1,1.02,1];
  skin(g,paint,[close(-L),...rows,close(L)],{loop:true,from:[0,.5,0],tint:(i,j)=>i<2||i>rows.length-1?1:tones[j>8?16-j:j]});
  for(const e of [-1,1])skin(g,dark,[s.r*2+.1,.3].map(y=>[-1,1].map(q=>[e*W*.62,y,q*(L-.35)])),{from:[0,.5,0]});
  return {wide,bend}
}
function bus(g,winter){
  const s={L:4.4,W:1.17,sill:.3,r:.43,ax:[2.75,-2.35],top:2.62},{wide,bend}=coachwork(g,s,0xf6f3ea);
  const X=(z,y,o)=>wide(z,y)+o,strip=(e,z0,z1,y0,y1,c,o,art)=>skin(g,c,[y1,mix(y0,y1,.5),y0].map(y=>[0,.5,1].map(q=>{const z=mix(z0,z1,q);return [e*X(z,y,o),y,z]})),{art});
  for(const e of [-1,1]){
    strip(e,-4.02,4.02,1.06,1.24,0x2f9e6e,.005);strip(e,-4.02,4.02,.97,1.03,0xffc52c,.005);
    if(e>0)strip(e,-4,4.02,1.34,2.24,white,.006,'coach');
    else{strip(e,-4,.55,1.34,2.24,white,.006,'coach');for(const z of [.72,3.02])strip(e,z,z+1.02,.42,2.26,white,.012,'door');strip(e,1.9,2.88,1.34,2.24,white,.006,'side')}
    for(const z of s.ax)wheel(g,{r:s.r,hub:'disc'},e*(s.W-.01),z,true,true);
    const x=e*.86,z=bend(4.36,x);
    eye(g,'wide',x-e*.04,.74,z+.02,.23,.13,.05,e*.16,14,e);eye(g,'tail',x+e*.04,1.02,bend(-4.38,x),.09,.2,.05,PI-e*.16,10,-e);
    pipe(g,dark,[[e*1.0,2.4,4.2],[e*1.25,2.3,4.5],[e*1.27,2.12,4.5]],.022,5,.1);brick(g,dark,e*1.27,1.98,4.5,.1,.32,.07,.03)
  }
  const face=(z,x0,y0,y1,art,o)=>skin(g,white,[y1,y0].map(y=>[-1,-.6,-.2,.2,.6,1].map(q=>{const x=q*x0*(z>0?1:-1);return [x,y,bend(z+sign(z)*o,x)]})),{art});
  face(4.4,1.02,1.14,2.2,'wind',.02);face(-4.4,.95,1.5,2.2,'rear',.02);
  skin(g,dark,[2.47,2.2].map(y=>[-1.02,-.6,-.2,.2,.6,1.02].map(x=>[x,y,bend(4.42,x)])));card(g,'route',0,2.345,4.43,1.2,.21);
  brick(g,dark,0,.5,4.4,1.3,.12,.05,.02);card(g,'plate',0,.5,4.432,.44,.094);card(g,'plate',0,.72,-4.43,.44,.094,PI);
  for(const z of [-2.2,.6])brick(g,0xe4e1d8,0,2.7,z,1.5,.14,1.5,.05);
  if(winter){cushion(g,-4.1,4.1,1.02,x=>2.64,.12,3)}
  return {lamps:[-1,1].map(e=>[e*.83,.72,4.3]),tails:[-1,1].map(e=>[e*.86,1,-4.35]),s}
}
// Somebody enjoys the wind. Ears up!
function passenger(g,c){
  const [x,y,z]=c.pt(.53,.5),q=group(g,x+.08,y-.04,z,.5),coat=0xf4efe6,ear=0x9a5f3c;
  blob(q,coat,-.02,-.04,-.06,.085,.1,.09,7,4);blob(q,coat,0,.06,0,.105,.1,.115,9,5);blob(q,coat,0,.025,.105,.05,.045,.07,7,4);
  blob(q,dark,0,.055,.17,.021,.018,.016,5,3);blob(q,0xf27f86,.02,-.012,.13,.022,.012,.05,5,3);
  for(const e of [-1,1]){blob(q,dark,e*.045,.09,.092,.015,.018,.01,5,3);const w=blob(q,ear,e*.1,.1,-.075,.035,.05,.11,7,4);w.rotation.set(.35,e*.5,0)}
}

// ---- The dustbins' house ----------------------------------------------------
// Ribbed steel with the wave drawn by light: every rib is a little brighter.
function ribbed(g,c,w,y0,top,both=false,pitch=.19){
  const n=max(1,Math.round(w/pitch)),p=w/n,xs=[],tone=[];
  for(let i=0;i<n;i++)for(const [q,o] of [[0,0],[.42,0],[.56,.024],[.86,.024]]){xs.push([-w/2+(i+q)*p,o]);tone.push(o?1.08:q?.9:.8)}
  xs.push([w/2,0]);tone.push(.8);
  const h=typeof top==='function'?top:()=>top,rows=[1,0].map(t=>xs.map(([x,o])=>[x,mix(y0,h(x),t),o]));
  skin(g,c,rows,{from:[0,1,-9],tint:(i,j)=>tone[j]});
  if(both)skin(g,c,rows.map(r=>r.map(([x,y,z])=>[x,y,z-.012])),{from:[0,1,9],tint:(i,j)=>tone[j]*.74})
}
function container(g,x,z,c,icon,treat){
  const q=group(g,x,0,z,PI),lid=shade(c,.82);
  slab(q,c,[[-.41,.15],[.41,.15],[.475,1.02],[-.475,1.02]],.76,0,0,0,.035);
  brick(q,lid,0,1.03,0,1.02,.07,.86,.025);
  slab(q,lid,[[-.49,1.05],[.49,1.05],[.46,1.12],[.27,1.19],[0,1.215],[-.27,1.19],[-.46,1.12]],.82,0,0,0,.03);
  for(const e of [-1,1]){
    box(q,shade(c,.9),e*.33,.56,.385,.05,.76,.03);pipe(q,iron,[[e*.49,.82,.2],[e*.56,.82,.2],[e*.56,.82,-.2],[e*.49,.82,-.2]],.016,4);
    for(const v of [-.26,.26])blob(q,tyre,e*.32,.08,v,.04,.08,.08,7,3)
  }
  pipe(q,iron,[[-.3,1.07,.45],[.3,1.07,.45]],.014,4);card(q,icon,0,.62,.386,.36,.36);
  if(treat){
    // The smell has a tail.
    const f=group(q,.3,1.075,.44,.3);f.rotation.x=.5;
    blob(f,0x9fc4d6,0,0,0,.05,.035,.1,8,5);slab(f,0x86aec4,[[0,0],[.075,.1],[0,.07],[-.075,.1]],.02,0,0,.07).rotation.x=PI/2
  }
}
function shelter(g,sheets,winter){
  const {w,d,h,x:X,z:Z}=front.shelter,wall=0x979ea6,frame=0x596069,blue=0x748aa3,x1=w/2-.05,zN=-d/2+.24,zS=d/2-.05,lo=1.42,hi=1.98,eave=2.385,peak=2.64,reach=1.5;
  const top=z=>peak-(peak-eave)*abs(z)/reach-.05;
  const net=(a,b,y0,y1)=>sheets.push({a:[a[0]+X,a[1]+Z],b:[b[0]+X,b[1]+Z],y0,y1,kind:'net',c:0x7d8791});
  const post=(x,z)=>box(g,frame,x,top(z)/2,z,.07,top(z),.07),rail=(a,b,y,t=.05)=>box(g,frame,(a[0]+b[0])/2,y,(a[1]+b[1])/2,abs(a[0]-b[0])+t,.05,abs(a[1]-b[1])+t);
  // [from, to, open below]: the back, both ends, then the front with its way in.
  const run=(a,b,ry)=>{
    const l=hypot(b[0]-a[0],b[1]-a[1]),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,q=group(g,mx,0,mz,ry),n=Math.round(l/.95);
    ribbed(q,wall,l,.1,lo,true);ribbed(q,wall,l,hi,ry%PI?x=>top(-sin(ry)*x+mz):top(mz),true);net(a,b,lo,hi);
    rail(a,b,.1);rail(a,b,lo);rail(a,b,hi);
    for(let i=1;i<n;i++){const t=i/n;box(g,frame,mix(a[0],b[0],t),(lo+hi)/2,mix(a[1],b[1],t),.045,hi-lo,.045)}
  };
  const door=[-1.25,1.05];
  run([-x1,zS],[x1,zS],0);run([x1,zN],[x1,zS],PI/2);run([-x1,zN],[-x1,zS],-PI/2);run([-x1,zN],[door[0],zN],PI);run([door[1]+.7,zN],[x1,zN],PI);
  for(const x of [-x1,x1])for(const z of [zN,zS])post(x,z);for(const x of [door[0],door[1]+.7])post(x,zN);post(0,zS);
  const q=group(g,(door[0]+door[1]+.7)/2,0,zN,PI);ribbed(q,wall,door[1]+.7-door[0],2.12,top(zN),true);rail([door[0],zN],[door[1]+.7,zN],2.12);
  // The sliding door is never quite shut.
  const sx=door[1]-.12,sw=.86,dz=zN+.06;net([sx,dz],[sx+sw,dz],.12,2.06);for(const x of [sx,sx+sw])box(g,frame,x,1.09,dz,.05,1.98,.04);for(const y of [.12,1.05,2.06])box(g,frame,sx+sw/2,y,dz,sw,.05,.04);
  box(g,0x8d9096,0,.02,.1,w-.14,.04,d-.36);
  [[0x3b8f4f,'glass'],[0xf2bd35,'plastic'],[0x2f74c4,'paper'],[0xd9603f,'rest']].forEach(([c,icon],i)=>container(g,(i-1.5)*1.1,.58,c,icon,i===3));
  // A box somebody has made into a bed, and a pallet against the wall
  const b=group(g,-.72,.04,-.38,.2),card_=0xcfa06b;
  for(const [x,z,a,c] of [[0,.17,.5,.02],[0,-.17,.5,.02],[.25,0,.02,.36],[-.25,0,.02,.36]])box(b,card_,x,.15,z,a,.3,c);
  for(const e of [-1,1]){box(b,0xdcb17d,e*.31,.265,0,.17,.014,.34).rotation.z=-e*.65;box(b,0xdcb17d,0,.255,e*.235,.48,.014,.15).rotation.x=e*.75}
  blob(b,0xe07a6a,0,.13,0,.25,.09,.17,12,5);blob(b,cream,.08,.17,.02,.13,.06,.12,9,5);box(b,0xf0d9a8,0,.15,-.182,.07,.3,.004);
  stack(g,0x4c9bd6,-.2,.04,-.62,[[.075,0],[.09,.045],[.075,.045],[.06,.02]],12,undefined,.018);
  const t=group(g,-1.86,0,-d/2+.12);t.rotation.x=.045;
  for(let i=0;i<5;i++)box(t,[0xc79a66,0xb88a58,0xd2a873][i%3],0,.09+i*.185,-.055,1,.13,.022);
  for(const x of [-.46,0,.46]){box(t,0xb08250,x,.46,0,.09,.92,.075)}
  // Roof: sheets with ribs down the slope, a flat ridge cat could sleep on
  const L=w+.6;
  for(const e of [-1,1]){
    const n=26,xs=[],tone=[];for(let i=0;i<n;i++)for(const [u,o] of [[0,0],[.62,0],[.7,.028],[.92,.028]]){xs.push([-L/2+(i+u)*L/n,o]);tone.push(o?1.12:u?.96:.86)}
    xs.push([L/2,0]);tone.push(.9);
    skin(g,blue,[0,1].map(v=>xs.map(([x,o])=>[x,mix(peak,eave,v)+o,e*reach*v])),{from:[0,-9,0],tint:(i,j)=>tone[j]});
    skin(g,shade(blue,.55),[0,1].map(v=>[-1,1].map(x=>[x*L/2,mix(peak,eave,v)-.035,e*reach*v])),{from:[0,9,0]});
    box(g,shade(blue,.86),0,eave-.012,e*reach,L+.03,.075,.025);
    for(const x of [-1,1]){const m=box(g,shade(blue,.86),x*L/2,(peak+eave)/2-.005,e*reach/2,.03,.085,hypot(reach,peak-eave)+.02);m.rotation.x=e*Math.atan2(peak-eave,reach)}
    pipe(g,shade(blue,.8),[[-L/2,eave-.05,e*(reach+.045)],[L/2,eave-.05,e*(reach+.045)]],.04,5,0,CAP)
  }
  box(g,shade(blue,.92),0,peak+.018,0,L+.02,.03,.3);
  if(winter){
    // The cats have melted two warm hollows in the snow.
    const beds=[].concat(...front.cats.map(c=>[c.perch,c.safe])).filter(q=>abs(q.x-X)<w/2&&abs(q.z-Z)<d/2).map(q=>[q.x-X,q.z-Z]);
    const U=[-1,-.985,-.93,-.83,-.72,-.61,-.5,-.4,-.29,-.14,0,.14,.29,.4,.47,.54,.61,.68,.76,.85,.93,.985,1],V=[-1,-.965,-.85,-.65,-.45,-.32,-.2,-.08,.04,.16,.3,.5,.7,.87,.965,1];
    skin(g,snow,U.map((u,i)=>V.map((v,j)=>{
      const x=u*(L/2+.01),z=v*(reach+.01),rim=abs(u)===1||abs(v)===1,near1=abs(u)>.98||abs(v)>.96;
      let warm=1;for(const [a,b] of beds)warm=min(warm,smooth((hypot((x-a)*.8,z-b)-.17)/.2));
      return [x,peak-(peak-eave)*sqrt(v*v+.01)+(rim?-.02:.012+.13*warm*(near1?.55:1)*(1+.12*sin(i*1.9+j*2.3))),z]
    })),{from:[0,0,0]});
    for(let i=0;i<13;i++)icicle(g,-2.6+i*.43+.08*sin(i*4),eave-.05,-reach-.02,.1+.13*abs(sin(i*2.3)),.02);
    for(const [x,z,r] of [[-2.2,-1.02,.14],[2.2,-1.05,.13]])mound(g,x,z,r,.1);cap(t,0,.92,-.02,.98,.09,.05,10)
  }
}

// ---- The glade ----------------------------------------------------------------
// A cut-out: a board and the dog who holds it. The outline is the same on both
// sides, so one drawing serves two.
const half=[[0,0],[.35,0],[.4,.05],[.4,.35],[.36,.4],[.28,.405],[.285,.5],[.265,.6],[.2,.695],[.11,.755],[0,.775]];
const outline=[...half,...half.slice(1,-1).reverse().map(([x,y])=>[-x,y])];
function dogArt(k,w,h){
  const s=w/.8,X=x=>w/2+x*s,Y=y=>h-y*s,o=(x,y,r,q=r,a=0)=>{k.beginPath();k.ellipse(X(x),Y(y),r*s,q*s,a,0,7);k.fill()};
  k.fillStyle='#8a5a3c';k.fillRect(-9,-9,w+18,h+18);
  // Head: white with brown ears, very glad to see everybody
  k.fillStyle='#fbf5ea';o(0,.56,.2,.215);k.fillStyle='#a86a42';o(-.215,.565,.075,.155,.25);o(.215,.565,.075,.155,-.25);
  k.fillStyle='#c98a5a';o(.085,.62,.075,.085,.3);k.fillStyle='#fbf5ea';o(0,.5,.12,.095);
  k.fillStyle='#2b2623';o(-.08,.6,.026,.032);o(.08,.6,.026,.032);o(0,.545,.042,.03);k.fillStyle='#fff';o(-.072,.611,.009);o(.088,.611,.009);o(-.012,.555,.012,.007);
  k.strokeStyle='#2b2623';k.lineWidth=.011*s;k.lineCap='round';
  k.beginPath();k.moveTo(X(0),Y(.52));k.lineTo(X(0),Y(.495));k.moveTo(X(-.075),Y(.5));k.quadraticCurveTo(X(-.04),Y(.462),X(0),Y(.493));k.quadraticCurveTo(X(.04),Y(.462),X(.075),Y(.5));k.stroke();
  k.fillStyle='#f0787f';o(.012,.452,.03,.036);k.fillStyle='#f4a9a0';o(-.135,.53,.026,.016);o(.135,.53,.026,.016);
  // Board
  k.fillStyle='#4c9c5b';k.beginPath();k.moveTo(X(-.39),Y(.385));k.lineTo(X(.39),Y(.385));k.lineTo(X(.39),Y(.012));k.lineTo(X(-.39),Y(.012));k.fill();
  k.fillStyle='#fff8e8';k.fillRect(X(-.365),Y(.362),.73*s,.325*s);
  k.fillStyle='#40362f';k.textAlign='center';k.textBaseline='middle';k.font='900 '+Math.round(.1*s)+'px Nunito,"Arial Rounded MT Bold",Arial,sans-serif';
  k.fillText('Собачья',X(0),Y(.285),.66*s);k.fillText('полянка',X(0),Y(.18),.66*s);
  k.fillStyle='#f78a31';bone(k,X(0),Y(.082),.26*s,.075*s);k.fillStyle='#4c9c5b';paw(k,X(-.25),Y(.083),.0011*s,-.2);paw(k,X(.25),Y(.083),.0011*s,.2);
  // Paws over the edge
  for(const e of [-1,1]){k.fillStyle='#fbf5ea';o(e*.265,.385,.055,.045);k.strokeStyle='#c9b49c';k.lineWidth=.007*s;for(const q of [-.018,.018]){k.beginPath();k.moveTo(X(e*.265+q),Y(.352));k.lineTo(X(e*.265+q),Y(.375));k.stroke()}}
}
function dogsign(g,winter){
  const y=.95,k=.92,a=group(g,0,0,0,PI+.18),wood=0x8a5a3c;
  stack(a,wood,0,0,0,[[.06,0],[.055,.02],[.05,1.0],[.04,1.02]],8);foot(a,0,0,.075,0x6d4936);
  const b=group(a,0,y,0);b.scale.setScalar(k);slab(b,wood,outline,.05,0,0,0,.012);
  for(const q of [0,PI]){const e=group(b,0,0,0,q),geo=new T.ShapeGeometry(new T.Shape(outline.map(([x,y])=>new T.Vector2(x*.985,.004+y*.985)))),uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/.8+.5,uv.getY(i)/.8);print(e,'dogsign',geo,0,0,.0262)}
  if(winter){for(const e of [-1,1])tuft(b,e*.33,.4,0,.06,.035,.04);cap(b,0,.755,0,.32,.09,.07,12);mound(a,0,0,.17,.1)}
  else for(const [x,z,c] of [[.09,.05,0xffd34a],[-.08,.08,0xf28bb0],[.02,-.1,0xffffff]]){pipe(a,0x5f9a4c,[[x*.8,0,z*.8],[x,.13,z]],.006,3);lens(a,c,x,.13,z,.03,.03,.014,0,6).rotation.x=0;blob(a,0xffb52c,x,.143,z,.011,.009,.011,5,3)}
}
function mushroom(g,x,y,z,s,c){
  stack(g,0xf3e4c8,x,y-.02,z,[[.3*s,0],[.24*s,1.1*s]],6);stack(g,c,x,y+.85*s,z,[[.3*s,.0],[.72*s,.0],[.66*s,.24*s],[.4*s,.46*s]],9,undefined,.55*s)
}
function stump(g,winter){
  const n=16,R=(a,y)=>.285*(1+.045*sin(a*3+1)+.03*sin(a*7))+max(0,.17-y)*.33*(.55+.45*sin(a*5+.6));
  // Bark runs round: rows are heights.
  skin(g,white,[.4,.27,.12,.0].map(y=>arc(n,0,tau,a=>[cos(a)*R(a,y),y,sin(a)*R(a,y)])),{art:'bark',from:[0,.2,0]});
  const geo=new T.CircleGeometry(1,n),p=geo.attributes.position;for(let i=1;i<p.count;i++){const a=Math.atan2(-p.getY(i),p.getX(i)),r=R(a,.4)*1.005;p.setXY(i,cos(a)*r,-sin(a)*r)}
  print(g,'rings',geo,0,.402,0,0,-PI/2);
  for(const [x,z,r] of [[.2,.24,.1],[-.27,.1,.085]])blob(g,winter?snow:0x7fae4a,x,.05,z,r,.045,r*.8,8,4);
  const c=winter?0xe8902f:0xc9793a;for(const [x,y,z,s] of [[.255,.1,.17,.062],[.3,.055,.09,.045],[.2,.045,.265,.05],[-.24,.09,.2,.05]])mushroom(g,x,y,z,s,c);
  if(winter){cap(g,-.01,.405,0,.55,.54,.13,14);mound(g,-.12,-.22,.12,.09,8)}
}
function log(g,winter){
  const R=.178,y=.19,xs=[-1.06,-.7,-.3,.1,.5,.85,1.06],at=(x,a)=>{const r=R*(1+.03*sin(x*5+a*2)+(abs(x)>1?-.012:0));return [x,y+.012*sin(x*2)+sin(a)*r,cos(a)*r]};
  skin(g,white,arc(12,PI/2,PI/2+tau,a=>xs.map(x=>at(x,a))),{art:'birch',from:[0,y,0]});
  for(const e of [-1,1])print(g,'rings',new T.CircleGeometry(R*.99,12),e*1.062,at(e*1.06,0)[1],0,e*PI/2);
  pipe(g,0xe9e3d8,[[.42,.3,-.03],[.5,.43,-.1]],.036,7);print(g,'rings',new T.CircleGeometry(.036,7),.5,.4305,-.1,.0,-1.05);
  for(const e of [-1,1])for(const x of [-.78,.72])brick(g,0x7a5a45,x,.045,e*.15,.13,.09,.09,.02);
  // Moss, a few mushrooms, and the stick with the marks of teeth
  if(!winter){for(const [x,z,r] of [[-.55,.06,.15],[.05,-.05,.11],[.74,.05,.09]])blob(g,0x86b552,x,y+.155,z,r,.035,r*.62,8,3);mushroom(g,-.9,.05,.17,.05,0xd9503f);mushroom(g,-.81,.04,.2,.036,0xd9503f)}
  const st=group(g,.12,.03,.215,.13);pipe(st,0x9b6b45,[[-.24,0,0],[.02,.012,.012],[.22,0,-.004]],.017,6,0,CAP);for(const x of [-.1,.03,.12])pipe(st,0xe9c795,[[x-.008,.006,.005],[x+.008,.006,.005]],.0185,6);
  if(winter){
    cap(g,-.5,y+.165,.0,.95,.25,.1,14);cap(g,.62,y+.165,0,.78,.24,.085,14);for(const [x,z] of [[-.9,.17],[.3,.18],[.85,-.16],[-.2,-.17]])mound(g,x,z,.12,.075,8)
  }
}
function rails(g,sheets,winter,rail){
  if(rail.id==='low'){
    const x=(rail.x0+rail.x1)/2,l=rail.z1-rail.z0,n=Math.round(l/2.05),d=l/n,H=.455,c=0x4f9a6e;
    for(let i=0;i<n;i++){
      const z=rail.z0+d*i+.05,w=d-.1;pipe(g,c,[[x,0,z],[x,H,z],[x,H,z+w],[x,0,z+w]],.023,4,.13);pipe(g,c,[[x,.21,z],[x,.21,z+w]],.013,4);
      if(winter&&i%2)crest(g,[[x,H+.015,z+.2],[x,H+.015,z+w-.2]],.03,.45)
    }
  }else fence(g,sheets,winter,rail.x0+.03,rail.x1-.03,(rail.z0+rail.z1)/2,1)
}
function fence(g,sheets,winter,x0,x1,z,near){
  const n=Math.round((x1-x0)/2.5),d=(x1-x0)/n;
  for(let i=0;i<=n;i++){
    const x=x0+d*i;if(near){brick(g,zinc,x,.54,z,.055,1.08,.055,.01);if(winter)tuft(g,x,1.075,z,.045,.05)}else box(g,zinc,x,.54,z,.055,1.08,.055);
    if(winter&&near&&i%3===1)mound(g,x,z,.19,.09,7)
  }
  pipe(g,zinc,[[x0,1.04,z],[x1,1.04,z]],.013,4);pipe(g,zinc,[[x0,.12,z],[x1,.12,z]],.011,4);
  sheets.push({a:[x0,z],b:[x1,z],y0:.1,y1:1.05,kind:'weld',c:0xaab2ba});
  if(winter)crest(g,[[x0+.1,1.045,z],[x1-.1,1.045,z]],.022,near?.8:2.4)
}

// ---- The street --------------------------------------------------------------------
const lanes={near:71,far:75},stop={x:-20,z:67.6},zebra=-2,headY=7.32;
function mast(g,x,z,winter){
  const c=0x9ea5ad;
  stack(g,c,x,0,z,[[.14,0],[.13,.04],[.115,.9],[.1,1]],8);
  pipe(g,c,[[x,.95,z],[x,6.7,z],[x,7.2,z+.2],[x,7.4,z+.7],[x,7.42,z+2.05]],t=>.085-.045*t,6);
  brick(g,0x6c737c,x,7.42,z+2.2,.24,.09,.62,.03);brick(g,winter?0xffefc8:0xf4f6f8,x,7.37,z+2.24,.18,.05,.46,.015);
  if(winter){cap(g,x,7.465,z+2.2,.25,.6,.07,8);mound(g,x,z,.26,.16,8)}
}
function roadSign(g,name,x,z,yaw,w=.62,h=.62,y=2.35,triangle=false){
  const q=group(g,x,0,z,yaw);pipe(q,zinc,[[0,0,0],[0,y+h*.4,0]],.03,6);foot(q,0,0,.08,0x8b929b);
  const plate=triangle?[[-w/2,-h/2],[w/2,-h/2],[0,h/2]]:[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]];
  slab(q,0xc9ced4,plate,.025,0,y,.035,.006);
  for(const e of [1,-1]){const s=e>0?.049:.0215,geo=new T.PlaneGeometry(w*.98,h*.98);
    if(triangle){geo.setIndex([0,2,3]);const p=geo.attributes.position;p.setX(0,0);p.setY(0,h*.49);geo.attributes.uv.setXY(0,.5,1)}
    print(q,name,geo,0,y,s,e>0?0:PI)}
  return q
}
function busStop(g,sheets,winter){
  const {x:X}=stop,w=3.5,z0=66.86,z1=67.98,blue=0x2f6fc0,H=2.3;
  for(const e of [-1,1]){
    box(g,0x5f6873,X+e*w/2,H/2,z0,.07,H,.07);box(g,0x5f6873,X+e*w/2,H/2,z1,.07,H,.07);box(g,0x5f6873,X+e*w/2,.36,(z0+z1)/2,.04,.04,z1-z0);
    sheets.push({a:[X+e*w/2,z0],b:[X+e*w/2,z1],y0:.38,y1:2.1,kind:'glass',c:0xbfe0ee})
  }
  for(const y of [.36,2.12])box(g,0x5f6873,X,y,z0,w,.045,.045);for(const e of [-1,1])box(g,0x5f6873,X+e*w/6,1.24,z0,.035,1.76,.035);
  sheets.push({a:[X-w/2,z0],b:[X+w/2,z0],y0:.38,y1:2.1,kind:'glass',c:0xbfe0ee});
  brick(g,0xe9edf1,X,H+.07,(z0+z1)/2+.06,w+.4,.1,z1-z0+.42,.04);brick(g,blue,X,H+.1,z1+.27,w+.42,.24,.05,.015);brick(g,blue,X,H+.1,z0-.16,w+.42,.24,.05,.015);
  card(g,'name',X,H+.1,z1+.298,1.32,.214);card(g,'name',X,H+.1,z0-.188,1.32,.214,PI);
  // Bench
  for(let i=0;i<3;i++)brick(g,[0x9b664d,0x8f5a43,0xa9755a][i],X-.35,.47,z0+.2+i*.125,2.1,.04,.11,.01);for(const e of [-1,1])box(g,iron,X-.35+e*.8,.23,z0+.32,.05,.44,.34);
  card(g,'times',X+1.3,1.35,z0+.03,.42,.6);
  roadSign(g,'busstop',X-3.1,68.75,PI/2,.5,.5,2.5);
  bin(group(g,X+2.25,0,67.1),null,winter);
  if(winter){cushion(group(g,X,H+.06,(z0+z1)/2+.06,PI/2),-w/2-.18,w/2+.18,(z1-z0)/2+.18,()=>.06,.13,2);cap(g,X-.35,.49,z0+.33,1.9,.3,.05,12)}
}
// Wires, diamonds and glass: one sheet with three bands, repeated along x.
function sheetMesh(list){
  const pos=[],nor=[],uv=[],idx=[],col=[],c=new T.Color(),bands={net:[.5,1,.5],weld:[.26,.48,1],glass:[.04,.18,1]};
  for(const s of list){
    const [x0,z0]=s.a,[x1,z1]=s.b,l=hypot(x1-x0,z1-z0),i=pos.length/3,[lo,hi,run]=bands[s.kind],n=s.kind==='net'?Math.ceil((s.y1-s.y0)/.52):1;
    c.set(s.c);
    for(let r=0;r<n;r++){
      const ya=mix(s.y0,s.y1,r/n),yb=mix(s.y0,s.y1,(r+1)/n),k=i+r*4;pos.push(x0,ya,z0,x1,ya,z1,x0,yb,z0,x1,yb,z1);uv.push(0,lo,l/run,lo,0,hi,l/run,hi);
      for(let q=4;q--;){nor.push((z1-z0)/l,.25,(x0-x1)/l);col.push(c.r,c.g,c.b)}idx.push(k,k+1,k+2,k+1,k+3,k+2)
    }
  }
  const map=texture(256,512,(k,W,H)=>{
    k.fillStyle='#000';k.fillRect(0,0,W,H);k.strokeStyle='#fff';
    k.save();k.beginPath();k.rect(0,0,W,H/2);k.clip();k.lineWidth=5;for(let i=-8;i<=16;i++)for(const s of [-1,1]){k.beginPath();k.moveTo(i*32-s*8,-8);k.lineTo(i*32+s*(H/2+8),H/2+8);k.stroke()}k.restore();
    // Welded panels: thin uprights, a pair of wires at every fold
    const y=v=>H*(1-v),a=y(.5)+6,b=y(.24)-6;k.fillStyle='#f4f4f4';for(let i=0;i<16;i++)k.fillRect(i*16+6,a,3,b-a);
    k.fillStyle='#ddd';for(const v of [.268,.284,.36,.376,.455,.471])k.fillRect(0,y(v)-1,W,2.4);
    k.fillStyle='#4b4b4b';k.fillRect(0,y(.2),W,H);k.save();k.beginPath();k.rect(0,y(.2),W,H);k.clip();k.fillStyle='#7a7a7a';for(const x of [30,64]){k.beginPath();k.moveTo(x+70,y(.2));k.lineTo(x+92,y(.2));k.lineTo(x+12,H);k.lineTo(x-10,H);k.fill()}k.restore()
  });
  map.wrapS=T.RepeatWrapping;map.colorSpace=T.NoColorSpace;map.anisotropy=8;
  const geo=shell(pos,idx,nor);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
  const m=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,alphaMap:map,transparent:true,depthWrite:false,side:T.DoubleSide}));
  m.material.forceSinglePass=true;m.renderOrder=2;m.name='street-mesh';return m
}

// ---- Traffic --------------------------------------------------------------------
// Five machines share one minute. Each has its own timetable, worked out once:
// where it is, how it sways, how far its wheels have turned.
const period=60,tick=.1,edge=94,fadeOver=13;
const crew=[
  {type:'golf',color:0x3f9d98,dir:1,off:0,v:8.4},
  {type:'bus',dir:-1,off:11.4,v:7.4},
  {type:'logan',color:0xf0b93a,dir:1,off:24.2,v:8.8},
  {type:'van',color:0xf4f2ec,dir:-1,off:36.6,v:7.8},
  {type:'kuga',color:0xc94f43,dir:1,off:48.4,v:8}
];
function timetable(c){
  const n=Math.ceil(period/tick)+1,at=new Float32Array(n).fill(1e3),dip=new Float32Array(n),brake=1.7;
  // `s` runs along the lane, whichever way it goes.
  const halt=c.type==='bus'?stop.x*c.dir:null,cross=zebra*c.dir,near=(s,p,v,r)=>sqrt(v*v+2*brake*max(0,abs(s-p)-r));
  let s=-edge,v=c.v,wait=0;
  for(let i=0;i<n&&s<edge;i++){
    at[i]=s;
    let want=min(c.v,near(s,cross,3.2,4.5));
    if(halt!==null){want=min(want,max(.16,near(s,halt,0,0)));if(abs(s-halt)<.03&&wait<5){wait+=tick;want=0}else if(wait>=5&&s<halt+.4)want=.7}
    dip[i]=want-v;v=want;s+=v*tick
  }
  // Springs are slower than the brakes.
  for(let q=0;q<4;q++)for(let i=1;i<n-1;i++)dip[i]=(dip[i-1]+dip[i]*2+dip[i+1])/4;
  return {at,dip}
}
function rolling(map){
  const m=new T.MeshLambertMaterial({map,vertexColors:true,transparent:true}),roll={value:0};m.userData.roll=roll;
  m.onBeforeCompile=s=>{
    s.uniforms.roll=roll;
    s.vertexShader='attribute vec3 axle;uniform float roll;\nvec3 spun(vec3 p,float k){float s=sin(roll),c=cos(roll);vec2 q=p.yz-axle.xy*k;return vec3(p.x,vec2(c*q.x-s*q.y,s*q.x+c*q.y)+axle.xy*k);}\n'+s.vertexShader
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nif(axle.z>.5)objectNormal=spun(objectNormal,0.);')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nif(axle.z>.5)transformed=spun(transformed,1.);')
  };
  m.customProgramCacheKey=()=>'street-wheels';return m
}
// Soft spots: shade under what moves, halos of lamps, light on the snow.
// kind 0 faces the camera, 1 is a shadow on the ground, 2 a pool of light.
function spots(list){
  const n=list.length,pos=new Float32Array(n*12),power=new Float32Array(n*4),corner=[],size=[],ink=[],aim=[],idx=[],c=new T.Color();
  list.forEach((q,i)=>{
    c.set(q.color);for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]]){corner.push(a,b,q.kind);size.push(q.w,q.h);ink.push(c.r,c.g,c.b,q.alpha);aim.push(q.aim?q.aim[0]:0,q.aim?q.aim[1]:0)}
    const k=i*4;q.kind?idx.push(k,k+2,k+1,k+1,k+2,k+3):idx.push(k,k+1,k+2,k+1,k+3,k+2)
  });
  const geo=new T.BufferGeometry(),set=(name,a,s,live)=>{const b=new T.BufferAttribute(a instanceof Float32Array?a:new Float32Array(a),s);if(live)b.setUsage(T.DynamicDrawUsage);geo.setAttribute(name,b);return b};
  const P=set('position',pos,3,true),W=set('power',power,1,true);set('corner',corner,3);set('size',size,2);set('ink',ink,4);set('aim',aim,2);geo.setIndex(idx);
  const mat=new T.ShaderMaterial({uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{}]),transparent:true,depthWrite:false,fog:true,
    vertexShader:`attribute float power;attribute vec3 corner;attribute vec2 size,aim;attribute vec4 ink;varying vec3 vCorner;varying vec4 vInk;
#include <fog_pars_vertex>
void main(){
  vCorner=corner;vInk=ink;vInk.a*=power;
  float up=step(corner.z,.5);
  vec2 way=cameraPosition.xz-position.xz;
  // A headlamp is bright only from the front.
  vInk.a*=mix(1.,smoothstep(-.05,.45,dot(normalize(way+vec2(1e-4,0.)),aim)),step(.5,dot(aim,aim)));
  vec4 mvPosition=modelViewMatrix*vec4(position+vec3(corner.x*size.x,0.,corner.y*size.y)*(1.-up),1.);
  mvPosition.xyz*=1.-up*.25/length(mvPosition.xyz);
  mvPosition.xy+=corner.xy*size*up;
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}`,
    fragmentShader:`varying vec3 vCorner;varying vec4 vInk;
#include <common>
#include <fog_pars_fragment>
void main(){
  vec2 p=vCorner.xy;
  float d=max(0.,1.-length(p)),box=1.-smoothstep(.55,1.,pow(p.x*p.x*p.x*p.x+p.y*p.y*p.y*p.y,.25));
  float halo=d*d*(.35+.65*d)*.9+smoothstep(.72,.92,d)*.7;
  float a=vCorner.z<.5?halo:vCorner.z<1.5?box:d*d*(3.-2.*d);
  gl_FragColor=vec4(mix(vInk.rgb,vec3(1.),vCorner.z<.5?smoothstep(.7,.95,d)*.8:0.),min(1.,a*vInk.a));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`});
  const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=1;mesh.name='street-spots';
  return {mesh,place(i,x,y,z,on){for(let k=i*4;k<i*4+4;k++){pos[k*3]=x;pos[k*3+1]=y;pos[k*3+2]=z;power[k]=on}},flush(){P.needsUpdate=W.needsUpdate=true}}
}

// Out of reach, so only simple shapes. The far row stands as the balcony of house
// 17 sees it, noses to the house: from the left a silver estate, a black S-Max, a
// white RAV4, a free place, a graphite Kuga and a silver Astra.
const beyond=[
  ...[['logan',-16,0x8d2f36],['passat',-13.3,0x3c4a63],['golf',12.4,0x55705c],['astra',18.4,0xc3c8cd],['kuga',21,0x474c54],['rav4',26.2,0xf1f2f1],['smax',28.8,0x2f3339],['estate',31.4,0xbfc4c9]]
    .map(([type,z,color])=>({type,x:-38.6,z,ry:PI/2,color})),
  ...[['passat',3.2,0xb9bec4],['golf',5.8,0x2e4a78],['xc90',8.4,0x5b6672],['estate',13.6,0x33523f],['van',16.2,0xe9ebec]].map(([type,x,color],i)=>({type,x,z:58.9,ry:i%2?0:PI,color}))
];

export function makeStreet(season){
  const winter=season==='winter',root=new T.Group(),map=drawings(winter),paint=new T.MeshLambertMaterial({map,vertexColors:true});
  root.name='street';
  const [west,south,far]=['west','south','far'].map(name=>{const g=group(root);g.name=name;return g});
  const sheets=[],lights=[],count={};
  // Cars at the path. One of them greets its owner with its lamps. Where a cat
  // lies on the bonnet, the engine is still warm: no snow there.
  const warm=c=>front.cats.some(({perch:q})=>q.y>.5&&abs(q.x-c.x)<c.w/2&&abs(q.z-c.z)<c.d/2);
  const hello=front.cars.find(c=>c.type==='passat');let greeting=null;
  for(const c of front.cars){
    const g=group(c.z<40?west:south,c.x,0,c.z,c.ry),made=car(g,c.type,c.color,winter,{fresh:warm(c)});
    if(c===hello){g.updateWorldMatrix(true,true);greeting=[...made.lamps,...made.tails].map((p,i)=>({p:new T.Vector3(...p).applyMatrix4(g.matrixWorld),aim:[sin(c.ry)*(i<2?1:-1),cos(c.ry)*(i<2?1:-1)]}))}
  }
  for(const c of beyond)car(group(c.z<48?west:south,c.x,0,c.z,c.ry),c.type,c.color,winter,{near:false});
  shelter(group(south,front.shelter.x,0,front.shelter.z),sheets,winter);
  const labels=[],models={
    bench,bin,lamp,bags:(g,p,w)=>bags(g,p,w,labels),
    sign:(g,p,w)=>{const q=roadSign(g,p.art,0,0,0,.5,.5,2.1);if(p.art==='parking')for(const e of [0,PI])card(q,'chair',0,1.72,e?.022:.048,.5,.25,e);if(w)cap(q,0,2.35,.035,.46,.07,.05,8)},
    dogsign:(g,p,w)=>dogsign(g,w),stump:(g,p,w)=>stump(g,w),log:(g,p,w)=>log(g,w)
  };
  for(const p of front.props){
    const i=count[p.kind]=(count[p.kind]||0)+1;
    models[p.kind](group(p.z<40?west:south,p.x,0,p.z,p.ry||0),p,winter,i+1);
    if(p.kind==='lamp')lights.push([p.x,3.5,p.z])
  }
  // The paw on the box of bags moves from the other sheet of signs to this one.
  for(const [geo,parent,x,y,z] of labels){
    const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)*512-366)/140,1-((1-uv.getY(i))*512-40)/173);
    print(parent,'paw',geo,x,y,z)
  }
  for(const r of front.rail)rails(south,sheets,winter,r);
  // The street
  fence(far,sheets,winter,-88,-37,66.05,0);fence(far,sheets,winter,2,19.4,66.05,0);
  for(let x=-86;x<=74;x+=16)if(x!==26){mast(far,x,66.3,winter);lights.push([x,headY,68.5])}
  busStop(far,sheets,winter);
  roadSign(far,'zebra',zebra+3.3,66.95,PI/2);roadSign(far,'zebra',zebra-3.3,79,-PI/2);
  roadSign(far,'children',15,66.95,PI/2,.72,.64,2.35,true);roadSign(far,'children',-44,79,-PI/2,.72,.64,2.35,true);
  roadSign(far,'parking',-37,48.6,PI*.75,.5,.5,2.1);
  bench(group(far,-12.6,0,67.05),{w:1.7,d:.55},winter,9);bin(group(far,-11.2,0,67),null,winter);
  weld(west,paint).castShadow=true;weld(south,paint).castShadow=true;weld(far,paint);
  for(const g of [west,south,far])g.children[0].receiveShadow=true;
  root.add(sheetMesh(sheets));
  let glow=null;if(winter)root.add(glow=glowMesh(lights));

  // Everything that moves, and the shade under the parked ones: the sun alone
  // leaves their near side hanging in the air.
  const marks=[...front.cars,...beyond].map(c=>{const long=abs(cos(c.ry))>.5;return {kind:1,color:winter?0x3d4a70:0x2c3440,alpha:.4,w:long?.98:2.25,h:long?2.25:.98,at:[c.x,.034,c.z]}});
  const parked=marks.length,movers=crew.map(c=>{
    const g=group(root,0,0,0,c.dir*PI/2),made=c.type==='bus'?bus(g,winter):car(g,c.type,c.color,winter,{axles:true,thin:.35});
    g.rotation.order='YXZ';
    if(c.type==='kuga')passenger(g,made);
    if(c.type==='van')for(const e of [-1,1]){const p=made.pt(.7,.42,.02);card(g,'van',e*(p[0]+.004),p[1]-.1,p[2],1.05,.49,e*PI/2)}
    const mesh=weld(g,rolling(map),true);g.name='traffic-'+c.type;
    const big=c.type==='bus',first=marks.length;
    marks.push({kind:1,color:winter?0x3d4a70:0x2c3440,alpha:.62,w:made.s.L*1.09,h:made.s.W*1.22,y:.03});
    if(winter){
      marks.push({kind:2,color:0xffdc9a,alpha:.3,w:big?3.4:2.8,h:1.5,y:.036,dx:made.s.L+2.2,dz:0});
      for(const [p,color,alpha,r] of [...made.lamps.map(p=>[p,0xfff0c4,.95,big?.62:.5]),...made.tails.map(p=>[p,0xff5a48,.6,.27])])
        marks.push({kind:0,color,alpha,w:r,h:r,y:p[1],dx:p[2],dz:-p[0],aim:[c.dir*sign(p[2]),0]})
    }
    return {...c,...timetable(c),g,mesh,first,last:marks.length,r:made.s.r,lane:c.dir>0?lanes.far:lanes.near}
  });
  const blink=marks.length;
  for(const q of greeting)marks.push({kind:0,color:0xffb13d,alpha:1,w:.44,h:.44,aim:q.aim});
  const soft=spots(marks);root.add(soft.mesh);
  for(let i=0;i<parked;i++)soft.place(i,...marks[i].at,1);

  // While the family car is out, nobody new turns into the street. Those who are
  // already on their way finish it.
  function update(dt,t,quiet){
    for(const m of movers){
      const run=Math.floor((t-m.off)/period);if(run!==m.run){m.skip=quiet===true&&m.run!==undefined;m.run=run}
      const f=((t+period-m.off)%period+period)%period/tick,i=min(m.at.length-2,Math.floor(f)),q=f-i,s=mix(m.at[i],m.at[i+1],q),on=m.at[i+1]<500&&!m.skip?smooth((edge-abs(s))/fadeOver):0;
      m.g.visible=on>.004;m.s=on>0?s:1e3;
      if(m.g.visible){
        const x=s*m.dir,sway=mix(m.dip[i],m.dip[i+1],q);
        // The bus pulls in to the kerb and bows to those who wait.
        const pull=m.type==='bus'?1-smooth((abs(x-stop.x)-1)/17):0,kneel=m.type==='bus'?1-smooth((abs(x-stop.x)-.1)/1.6):0;
        m.g.position.set(x,.006*sin(t*13+m.off),m.lane-.62*pull);
        m.g.rotation.set(-sway*.055,m.dir*PI/2+(m.type==='bus'?-.05*sin((x-stop.x)/18*PI)*(abs(x-stop.x)<18?1:0):0),kneel*.022);
        m.mesh.material.opacity=on;m.mesh.material.userData.roll.value=(s/m.r)%tau;
        for(let k=m.first;k<m.last;k++){const p=marks[k];soft.place(k,x+(p.dx||0)*m.dir,p.y,m.g.position.z+(p.dz||0)*m.dir,on)}
      }else for(let k=m.first;k<m.last;k++)soft.place(k,0,-9,0,0)
    }
    // Two winks, like a car that has just been locked
    const w=t%23-6,wink=w>0&&w<.95?smooth(min(1,3*sin(w/.95*tau-(w>.475?tau/2:0)))):0;
    for(let i=0;i<4;i++){const p=greeting[i].p;soft.place(blink+i,p.x,p.y,p.z,wink)}
    soft.flush();
    if(glow)glow.material.uniforms.power.value=1+.035*sin(t*2.3)+.02*sin(t*7.1)
  }
  update(0,0);
  // Nobody between x -60 and 40, and nobody about to come there
  const free=()=>movers.every(m=>m.s>(m.dir>0?40:60));
  return {root,update,free}
}
