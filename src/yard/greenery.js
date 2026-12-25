import * as T from 'three';
import {group,ball,rod,seed,bake} from '../kit.js';
import {trees,bushes,thujas,spruce,neighbours,outside,courtyard as site,house,front,wildwood} from './layout.js';
import {heightAt} from './terrain.js';

// Trees, bushes and the spruce with its lights. Leaves are puffed cards that
// share one painted atlas, so the whole living yard is one draw, the woodwork
// another, and everything beyond the fence a third.
const {PI,sin,cos,min,max,abs,hypot,pow,floor,round}=Math,tau=2*PI,gold=2.39996;
const clamp=x=>min(1,max(0,x)),mix=(a,b,t)=>a+(b-a)*t;
const W=2048,H=1024;
export const cells={
  leaf:[0,0,512,512],paw:[512,0,512,512],hang:[1024,0,512,512],pinna:[1536,0,512,512],
  bush:[0,512,512,512],round:[512,512,256,256],slim:[768,512,256,256],fir:[512,768,256,256],shrub:[768,768,256,256],
  wood:[1024,512,1024,256],bloom:[1024,768,256,256],rust:[1280,768,256,256],berry:[1536,768,256,256],thuja:[1792,768,256,256]
};

/* ---------- the painted atlas ---------- */

export const shade=(hex,k)=>{
  const f=i=>(256+round(min(255,max(0,parseInt(hex.substr(i,2),16)*k)))).toString(16).slice(1);
  return '#'+f(1)+f(3)+f(5)
};
export const pick=(list,r)=>list[floor(r()*list.length)%list.length];

function mapleLeaf(c){
  c.beginPath();c.moveTo(0,.2);
  const half=[[.2,.36,.5,.34],[.46,.2,.42,.08],[.74,.12,1,-.16],[.8,-.2,.7,-.34],[.72,-.44,.74,-.62],[.52,-.56,.3,-.5],[.36,-.72,.3,-.82],[.1,-.86,0,-1.16]];
  for(const q of half)c.quadraticCurveTo(...q);
  for(let i=half.length-1;i>=0;i--){
    const end=i?half[i-1]:[0,0,0,.2];
    c.quadraticCurveTo(-half[i][0],half[i][1],-end[2],end[3])
  }
  c.closePath()
}
export function oval(c,w=.52,h=1){c.beginPath();c.moveTo(0,h);c.bezierCurveTo(w*1.25,h*.45,w*.95,-h*.6,0,-h);c.bezierCurveTo(-w*.95,-h*.6,-w*1.25,h*.45,0,h);c.closePath()}
function rhomb(c,w=.74,h=1){c.beginPath();c.moveTo(0,h);c.quadraticCurveTo(w*1.15,h*.62,w,h*.12);c.quadraticCurveTo(w*.42,-h*.5,0,-h);c.quadraticCurveTo(-w*.42,-h*.5,-w,h*.12);c.quadraticCurveTo(-w*1.15,h*.62,0,h);c.closePath()}

// One leaf: a shadow on the leaves below, a body lit towards the tip, veins.
export function leaf(c,path,x,y,a,s,color,veins=2){
  c.save();c.translate(x,y);c.rotate(a);
  c.save();c.globalCompositeOperation='source-atop';c.translate(sin(a)*s*.1,s*.14);c.scale(s*1.06,s*1.06);path(c);c.fillStyle='#0b2a1c66';c.fill();c.restore();
  c.scale(s,s);path(c);
  const g=c.createLinearGradient(0,1,0,-1.1);g.addColorStop(0,shade(color,.7));g.addColorStop(.55,color);g.addColorStop(1,shade(color,1.17));
  c.fillStyle=g;c.fill();
  c.strokeStyle=shade(color,.72);c.lineWidth=.045;c.stroke();
  if(veins){
    c.strokeStyle=shade(color,1.32);c.lineWidth=.055;c.lineCap='round';c.beginPath();c.moveTo(0,.55);c.lineTo(0,-.8);
    if(veins>1)for(const d of [-1,1]){c.moveTo(0,.14);c.lineTo(d*.72,-.14);c.moveTo(0,0);c.lineTo(d*.5,-.46)}
    c.stroke()
  }
  c.restore()
}
// A bouquet: outer leaves first, so the light ones end up on top.
export function bouquet(c,path,r,rings,veins,squash=1){
  for(const [n,far,s,colors] of rings)for(let i=0;i<n;i++){
    const a=i*tau/n+(r()-.5)*.5,d=far*(.86+r()*.26);
    leaf(c,path,256+sin(a)*d,256-cos(a)*d*squash,a+(r()-.5)*.7,s*(.84+r()*.32),pick(colors,r),veins)
  }
}
function flower(c,x,y,s,color,r){
  c.save();c.translate(x,y);c.rotate(r()*tau);
  for(let i=0;i<5;i++){
    c.rotate(tau/5);c.beginPath();c.ellipse(0,-s*.55,s*.4,s*.52,0,0,tau);c.fillStyle=shade(color,.93+r()*.12);c.fill();
    c.strokeStyle='#9d7f9a55';c.lineWidth=1;c.stroke()
  }
  c.beginPath();c.arc(0,0,s*.24,0,tau);c.fillStyle='#ffd05c';c.fill();c.restore()
}
// Bare wood for winter. Snow lies on the side facing the sky.
export function twigs(c,x,y,a,len,w,depth,r,spread,bark,snow,droop=0){
  const n=5;let px=x,py=y,ang=a;
  const pts=[[x,y]];
  for(let i=1;i<=n;i++){
    ang+=(r()-.5)*.17+droop*(PI-abs(ang)>.05?(ang>0?1:-1):0)/n;
    px+=sin(ang)*len/n;py-=cos(ang)*len/n;pts.push([px,py])
  }
  const draw=(style,lw,ox,oy,from=0)=>{
    c.strokeStyle=style;c.lineWidth=lw;c.beginPath();c.moveTo(pts[from][0]+ox,pts[from][1]+oy);
    for(let i=from+1;i<=n;i++)c.lineTo(pts[i][0]+ox,pts[i][1]+oy);
    c.stroke()
  };
  c.lineCap=c.lineJoin='round';
  if(depth>0)for(let i=1;i<=n;i++){
    const s=i%2?1:-1,q=pts[i];
    if(i<n||r()<.5)twigs(c,q[0],q[1],ang*(.4+.6*i/n)+a*(.6-.6*i/n)+s*spread*(.8+r()*.4),len*(.62-.05*i)*(.85+r()*.3),w*.62,depth-1,r,spread,bark,snow,droop)
  }
  draw(shade(bark,.8),w,0,0);draw(bark,w*.6,-w*.12,-w*.1);
  if(snow){draw('#cddcf0',w*.62,-w*.2,-w*.46);draw('#ffffff',w*.46,-w*.24,-w*.6)}
}
// A bough of spruce, trunk end down: shoots on shoots, thick with needles.
function paw(c,r,snow){
  const greens=snow?['#1d4637','#2a6049','#3c7b57','#5c9a70']:['#1d4a32','#2f6b41','#4c884c','#86b85c'];
  const spray=(x,y,a,len,w,front)=>{
    const n=max(3,round(len/4.4)),bend=(r()-.5)*.5,fresh=r()<.45,at=t=>{const b=a+bend*t;return [x+sin(b)*len*t,y-cos(b)*len*t,b]};
    c.lineCap='round';c.strokeStyle=shade(greens[0],.8);c.lineWidth=w*1.05;c.beginPath();c.moveTo(x,y);
    for(const t of [.35,.6,.86])c.lineTo(...at(t).slice(0,2));
    c.stroke();
    for(const layer of [0,1,2])for(let i=0;i<=n;i++)for(const s of [-1,1]){
      const t=clamp((i+r()*.8)/n),l=w*[1.08,.95,.7][layer]*(1-.4*t*t)*(.78+r()*.4),[bx,by,b]=at(t),g=b+s*(layer===2?.36:.8)*(1-.5*t)+(r()-.5)*.3;
      c.strokeStyle=shade(greens[min(3,(t>.8&&layer>1&&fresh?2:0)+(layer>1?1+(r()<.3?1:0):layer))],front*(.88+r()*.24));c.lineWidth=layer?3.1:4.2;
      c.beginPath();c.moveTo(bx,by);c.lineTo(bx+sin(g)*l,by-cos(g)*l);c.stroke()
    }
  };
  const parts=[];
  for(let i=0;i<10;i++)for(const s of [-1,1]){
    const t=(i+(s>0?.45:0)+(r()-.5)*.4)*.079,l=mix(214,84,pow(t/.75,1.5));
    parts.push([256+(r()-.5)*6,504-t*440,s*mix(1.16,.2,pow(t/.8,1.2))+(r()-.5)*.2,l*(.82+r()*.3),24-4*t])
  }
  for(const p of parts){
    const [x,y,a,l,w]=p;
    if(l>84)for(const k of [.3,.52,.74])for(const o of [-1,1])if(r()<.86)spray(x+sin(a)*l*k,y-cos(a)*l*k,a+o*(.5+r()*.3),l*(.42-k*.24)*(.8+r()*.5),w*.86,.86);
  }
  for(const [x,y,a,l,w] of parts)spray(x,y,a,l,w,1);
  spray(256,506,0,440,24,1.04);
  if(snow){
    c.save();c.globalCompositeOperation='source-atop';c.lineCap='round';
    let k=0;
    for(const [x,y,a,l] of parts.concat([[256,480,0,330]])){
      if(k++%5>2)continue;
      const t0=.34+r()*.3,n=4+floor(r()*3),lumps=[];
      for(let i=0;i<n;i++){const t=t0+i*.062;lumps.push([x+sin(a)*l*t+(r()-.5)*7,y-cos(a)*l*t+(r()-.5)*7,(9+r()*7)*(1.15-.6*i/n)])}
      for(const [col,k,o] of [['#9dbad4',1.12,4],['#fafcff',1,0]]){c.fillStyle=col;for(const [px,py,s] of lumps){c.beginPath();c.arc(px,py+o,s*k,0,tau);c.fill()}}
    }
    c.restore()
  }
}
// Thuja: flat scaly fans, all of them reaching up. A dry one keeps the shape and loses half.
function fans(c,r,winter,dry){
  c.lineCap='round';
  const tones=dry?['#6b4432','#8d583c','#ab7049','#c98f5f']:winter?['#1d3a2a','#2d5638','#437247','#64935a']:['#1f4228','#2f5e34','#467a3c','#6c9a4b'];
  tones.forEach((col,k)=>{for(let i=0;i<[44,46,36,18][k]*(dry?.36:1);i++){
    const x0=128+(r()-.5)*104,y0=248-pow(r(),.8)*(128+k*10),a=(x0-128)/120*.6+(r()-.5)*.44,len=min(y0-22,44+r()*38);
    c.strokeStyle=shade(col,.88+r()*.24);c.lineWidth=3.6;c.beginPath();c.moveTo(x0,y0);c.lineTo(x0+sin(a)*len,y0-cos(a)*len);c.stroke();c.lineWidth=3.7;
    for(let j=1;j<8;j++)for(const s of [-1,1]){
      const t=j/8,b=a+s*.66,l=16*(1.1-t*.8),x=x0+sin(a)*len*t,y=y0-cos(a)*len*t;c.beginPath();c.moveTo(x,y);c.lineTo(x+sin(b)*l,y-cos(b)*l);c.stroke()
    }
  }})
}
// Rowan berries, round and shiny whatever the distance.
function berries(c,r,winter){
  c.lineCap='round';c.strokeStyle='#7d6a45';c.lineWidth=3;
  const list=[];
  for(let i=0;i<30;i++){const x=(r()-.5)*2,row=i%3;list.push([128+((i%10)-4.5+(row%2)*.5+(r()-.5)*.4)*21,112+row*25+r()*16+(1-x*x)*10+(row===2?(i*7%5)*7:0)])}
  for(const [x,y] of list.filter((q,i)=>i%4===3)){c.beginPath();c.moveTo(128,26);c.quadraticCurveTo(mix(128,x,.6),60,x,y);c.stroke()}
  for(const [x,y] of list.sort((a,b)=>a[1]-b[1])){
    const s=15.5+r()*4,g=c.createRadialGradient(x-s*.35,y-s*.4,1,x,y,s),[l,m,d]=winter?['#ff7a5c','#dd2a2b','#97141f']:['#ffb45a','#ee5524','#b5301a'];
    g.addColorStop(0,l);g.addColorStop(.5,m);g.addColorStop(1,d);c.fillStyle=g;c.beginPath();c.arc(x,y,s,0,tau);c.fill();
    c.fillStyle='#fff4e4';c.beginPath();c.ellipse(x-s*.36,y-s*.42,s*.24,s*.16,-.6,0,tau);c.fill();
    c.fillStyle='#4a1512';c.beginPath();c.arc(x+s*.3,y+s*.5,s*.12,0,tau);c.fill()
  }
}
// Whole trees for the far rows, lit from the upper left.
export function farTree(c,r,kind,winter){
  const puff=(x,y,s,col)=>{c.beginPath();for(let i=0;i<9;i++){const a=i*tau/9;c.lineTo(x+cos(a)*s*(.86+r()*.3),y+sin(a)*s*(.86+r()*.3))}c.closePath();c.fillStyle=col;c.fill()};
  const slim=kind==='slim',bark=slim?'#e8e6df':'#7a5c48';
  if(kind==='shrub'){
    if(winter)for(let i=0;i<26;i++)twigs(c,128+(r()-.5)*120,244,(i/25-.5)*1.7,96+r()*50,5,1,r,.5,'#8a6a5c',true);
    for(let i=0;i<54;i++){
      const a=PI*(1+r()),d=pow(r(),.6),x=128+cos(a)*98*d,y=232+sin(a)*(winter?84:118)*d,k=1-d*.0;
      puff(x,y-(winter?8:0),winter?17:19,winter?shade('#f3f7fd',.86+.14*clamp((232-y)/70)):shade(pick(['#5d9a3c','#74ad46','#4d8a3a'],r),mix(.62,1.18,clamp((236-y)/115))*k))
    }
    return
  }
  if(kind==='fir'){
    c.fillStyle='#6b4f3f';c.fillRect(121,226,14,26);
    for(let k=0;k<9;k++){
      const y=232-k*24.5,w=98*(1-k/9.4)+7,g=winter?'#31604c':'#2f6d47';
      c.beginPath();c.moveTo(128,y-50);
      for(let i=0;i<=8;i++){const u=i/4-1;c.lineTo(128+u*w,y-(i%2?11:0)+abs(u)*-4);}
      c.closePath();c.fillStyle=shade(g,.72+k*.055);c.fill();
      c.save();c.clip();c.fillStyle=winter?'#f4f8ff':'#6fae5d';
      for(let i=0;i<5;i++){c.beginPath();c.ellipse(128+(i-2.3)*w*.42,y-20-(2-abs(i-2))*9,w*.24,winter?8:4,-(i-2)*.25,0,tau);c.fill()}
      c.restore()
    }
    return
  }
  c.strokeStyle=c.fillStyle=bark;c.lineCap='round';
  if(winter){
    for(let k=0;k<(slim?9:8);k++){
      const y=slim?206-k*17:196-k*7,s=k%2?1:-1;
      twigs(c,128,y,s*(slim?.72:.98-k*.07),(slim?72-k*3:92-k*2),slim?5:7,2,r,.52,slim?'#a88d84':'#8d6f60',true)
    }
    twigs(c,128,150,0,slim?120:88,7,2,r,.5,slim?'#c5b6ad':'#8d6f60',true);
    c.strokeStyle=bark;c.lineWidth=slim?9:12;c.beginPath();c.moveTo(128,252);c.lineTo(128,140);c.stroke();
  }else{
    c.lineWidth=slim?9:12;c.beginPath();c.moveTo(128,252);c.lineTo(128,110);c.stroke();
    const base=slim?['#8dbb4a','#a3cb58','#79a845']:['#5f9f3f','#79b548','#4f8d3c'];
    const spots=[];
    for(let i=0;i<(slim?95:105);i++){const a=r()*tau,d=pow(r(),.5);spots.push([128+cos(a)*d*(slim?56:96),(slim?112:106)+sin(a)*d*(slim?96:86),d])}
    spots.sort((a,b)=>b[1]-a[1]);
    for(const [x,y,d] of spots)puff(x,y,(slim?13:20)-d*3,shade(pick(base,r),mix(1.2,.6,clamp((y-10+(x-128)*.3)/190))));
  }
  if(slim){c.fillStyle='#3c3a3a';for(let i=0;i<9;i++)c.fillRect(124+(i%2)*4,250-i*11,5,2.5)}
}
function forest(c,r,winter){
  // Three rows, each nearer one darker and lower. One strip spans four sides of the ring, then a mirrored one.
  // Its top stays empty: from afar the cell above would bleed into the sky.
  for(let row=0;row<3;row++)for(let i=0;i<30+row*4;i++){
    const x=(i+.5+(r()-.5)*.7)*1024/(30+row*4),top=mix(82,152,row/2)+r()*38,fir=r()<.42;
    const col=winter?shade(fir?'#66857f':'#a9a2ab',1.12-row*.09):shade(fir?'#46795a':'#6b9d5a',1.14-row*.12);
    c.fillStyle=col;c.beginPath();
    if(fir){
      const w=24+r()*9;c.moveTo(x,top-22);
      for(let k=1;k<=5;k++){c.lineTo(x+w*k/5,top-22+k*30);c.lineTo(x+w*k/5*.72,top-26+k*30)}
      c.lineTo(x,256);for(let k=5;k>=1;k--){c.lineTo(x-w*k/5*.72,top-26+k*30);c.lineTo(x-w*k/5,top-22+k*30)}
      c.closePath();c.fill()
    }else for(let k=0;k<11;k++){c.beginPath();c.ellipse(x+(r()-.5)*42,top+22+r()*70,19+r()*9,17+r()*9,0,0,tau);c.fillStyle=shade(winter?'#b1aab2':'#6b9d5a',(1.16-row*.1)*(1.08-k*.014));c.fill()}
    c.fillStyle=shade(col.length?winter?'#8f8d98':'#4c7b4b':'#000000',1.06-row*.08);c.fillRect(x-24,top+78,48,256);
    if(winter){c.globalCompositeOperation='source-atop';c.fillStyle='#f4f8ff70';for(let k=0;k<6;k++){c.beginPath();c.ellipse(x+(r()-.5)*44,top+(fir?r()*70:r()*r()*60),6+r()*10,3+r()*4,0,0,tau);c.fill()}c.globalCompositeOperation='source-over'}
  }
}

function paint(ctx,winter){
  const cell=(name,draw)=>{
    const [x,y,w,h]=cells[name];
    ctx.save();ctx.beginPath();ctx.rect(x+5,y+4,w-10,h-8);ctx.clip();ctx.translate(x,y);draw(ctx,seed(name.length*97+y));ctx.restore()
  };
  if(winter){
    cell('leaf',(c,r)=>{for(const a of [-.6,.58,-.26,.3,0])twigs(c,256,508,a,(a?270:310)+r()*60,14,3,r,.46,'#8a6655',true)});
    cell('hang',(c,r)=>{for(let i=0;i<13;i++)twigs(c,166+i*15,12,PI-(i-6)*.05,330+r()*120,5.4,2,r,.27,i%3?'#b08d7a':'#c7a994',i%2===0)});
    cell('pinna',(c,r)=>{for(const a of [-.42,.4,-.13,.14])twigs(c,256,508,a,300+r()*60,13,3,r,.38,'#93786a',true)});
    cell('bush',(c,r)=>{for(let i=0;i<13;i++)twigs(c,256+(i-6)*9,508,(i-6)*.105,300+r()*110,10,2,r,.3,i%3?'#a06a55':'#84574a',i%2===0)});
    cell('bloom',(c,r)=>{for(let i=0;i<9;i++)twigs(c,128,252,(i-4)*.17,150+r()*50,8,1,r,.35,'#9b6a56',true)});
  }else{
    cell('leaf',(c,r)=>bouquet(c,mapleLeaf,r,[[17,176,68,['#4d8d2f','#5a9a35','#447f31']],[15,138,66,['#62a637','#6fb23e','#589a36']],[11,86,66,['#7cbd43','#8ac94c','#6fb33d']],[6,34,62,['#96d154','#a5da5f','#86c64a']]],2));
    cell('hang',(c,r)=>{
      for(let i=0;i<21;i++){
        const x0=112+r()*288,lean=(x0-256)*.55+(r()-.5)*50,len=250+r()*226,n=floor(len/15);
        c.strokeStyle='#7b6a4a';c.lineWidth=2.6;c.beginPath();c.moveTo(x0,8);c.quadraticCurveTo(x0+lean,len*.4,x0+lean,len);c.stroke();
        for(let k=0;k<=n;k++){
          const t=k/n,x=x0+lean*(1-(1-t)*(1-t)),y=8+len*t*.97,s=k%2?1:-1;if(r()<.13)continue;
          leaf(c,rhomb,x+s*(8+r()*9),y+7,PI-s*(.35+r()*1.05),16+r()*8,shade(pick(['#84b440','#9bc94c','#76a63c','#b2d862'],r),.82+.24*i/21),1)
        }
      }
    });
    cell('pinna',(c,r)=>{
      for(const [n,len,colors] of [[15,236,['#3f7f3a','#4a8c3e','#387338']],[12,178,['#579a42','#64a848','#4f913f']],[7,112,['#77b850','#86c659','#6bae4a']]])for(let i=0;i<n;i++){
        const a=i*tau/n+(r()-.5)*.35,col=pick(colors,r),l=len*(.9+r()*.12);
        c.save();c.translate(256,256);c.rotate(a);c.strokeStyle=shade(col,.75);c.lineWidth=4;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(12,-l*.5,0,-l*.9);c.stroke();
        for(let k=0;k<7;k++)for(const s of [-1,1]){const t=.22+k*.105;leaf(c,oval,s*24+12*sin(t*PI),-l*t-9,s*1.02,(30-abs(k-2.5)*2.4)*l/236+3,shade(col,.93+r()*.16),1,.4)}
        leaf(c,oval,0,-l*.96,0,24*l/236+3,shade(col,1.1),1);
        c.restore()
      }
    });
    cell('bush',(c,r)=>bouquet(c,oval,r,[[40,196,33,['#3d7a34','#478939','#36703a']],[34,172,33,['#4f943c','#5ba142','#448638']],[28,128,34,['#67ad46','#74ba4c','#5a9f40']],[20,82,33,['#7dc152','#8ccd5a','#70b549']],[11,36,32,['#98d765','#a7e070','#87ca58']]],1));
    cell('bloom',(c,r)=>{
      for(let i=0;i<15;i++){const a=i*tau/15;leaf(c,oval,128+sin(a)*88,128-cos(a)*88,a,25,pick(['#4f943c','#5ba142'],r),1)}
      for(let i=0;i<26;i++){const d=sqrt01(i/26)*82,a=i*gold;flower(c,128+sin(a)*d,128+cos(a)*d,20,pick(['#ffffff','#fff3f6','#ffe6ee'],r),r)}
    });
  }
  cell('paw',(c,r)=>paw(c,r,winter));cell('thuja',(c,r)=>fans(c,r,winter));cell('berry',(c,r)=>berries(c,r,winter));
  cell('rust',(c,r)=>fans(c,r,winter,true));
  for(const kind of ['round','slim','fir','shrub'])cell(kind,(c,r)=>farTree(c,r,kind,winter));
  cell('wood',(c,r)=>forest(c,r,winter));
}
const sqrt01=x=>Math.sqrt(x);
export const whole={W,H,cells,paint};

// Mip levels by hand: colours bleed into the empty pixels, so no dark rims,
// and every cell keeps its coverage, so distant twigs and leaves do not melt.
const cutoff=.42;
export function atlas(winter,{W,H,cells,paint}=whole){
  const can=document.createElement('canvas');can.width=W;can.height=H;
  const ctx=can.getContext('2d',{willReadFrequently:true});paint(ctx,winter);
  const src=ctx.getImageData(0,0,W,H).data,linear=new Uint8Array(256);
  for(let i=0;i<256;i++)linear[i]=round(255*pow(i/255,2.2));
  const base=new Uint8Array(src.length);
  for(let i=0;i<src.length;i+=4){base[i]=linear[src[i]];base[i+1]=linear[src[i+1]];base[i+2]=linear[src[i+2]];base[i+3]=src[i+3]}
  can.width=can.height=1;
  const levels=[{data:base,width:W,height:H}];
  for(let w=W/2,h=H/2,up=levels[0];w>=1||h>=1;w/=2,h/=2){
    const cw=max(1,w),ch=max(1,h),data=new Uint8Array(cw*ch*4),p=up.data,sx=up.width>1?1:0,sy=up.height>1?up.width:0;
    for(let y=0,o=0;y<ch;y++)for(let x=0;x<cw;x++,o+=4){
      const i=(y*(sy?2:1)*up.width+x*(sx?2:1))*4;let a=0,R=0,G=0,B=0;
      for(const j of [i,i+4*sx,i+4*sy,i+4*(sx+sy)]){const q=p[j+3];a+=q;R+=p[j]*q;G+=p[j+1]*q;B+=p[j+2]*q}
      if(a){data[o]=R/a;data[o+1]=G/a;data[o+2]=B/a;data[o+3]=a/4}
    }
    levels.push(up={data,width:cw,height:ch});
    if(cw===1&&ch===1)break
  }
  for(let l=levels.length-2;l>=0;l--){
    const a=levels[l],b=levels[l+1];
    for(let y=0,o=0;y<a.height;y++)for(let x=0;x<a.width;x++,o+=4)if(!a.data[o+3]){
      const j=(min(b.height-1,y>>1)*b.width+min(b.width-1,x>>1))*4;a.data[o]=b.data[j];a.data[o+1]=b.data[j+1];a.data[o+2]=b.data[j+2]
    }
  }
  const bins=new Uint32Array(256);
  for(const id in cells){
    const [cx,cy,cw,ch]=cells[id];let want=0,k=1;
    levels.forEach((m,l)=>{
      const x0=cx>>l,y0=cy>>l,w=cw>>l,h=ch>>l;
      if(l>8||!w||!h)return;
      if(w>=8&&h>=8){
        bins.fill(0);
        for(let y=y0;y<y0+h;y++)for(let x=x0,o=(y*m.width+x0)*4+3;x<x0+w;x++,o+=4)bins[m.data[o]]++;
        let sum=0,v=255;
        if(!l){for(v=255;v>cutoff*255;v--)want+=bins[v];want/=w*h;return}
        for(;v>8&&sum<want*w*h;v--)sum+=bins[v];
        k=max(1,cutoff*255/v)
      }
      for(let y=y0;y<y0+h;y++)for(let x=x0,o=(y*m.width+x0)*4+3;x<x0+w;x++,o+=4)m.data[o]=min(255,m.data[o]*k)
    })
  }
  const map=new T.DataTexture(base,W,H,T.RGBAFormat);
  map.mipmaps=levels;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.anisotropy=4;map.needsUpdate=true;
  return map
}

// Both sides of the house share one picture. Whoever frees it, frees it for all.
const kept={};
export function yardAtlas(winter){
  const id=winter?'winter':'summer';
  if(!kept[id]){
    const map=kept[id]=atlas(winter);
    map.addEventListener('dispose',()=>{if(kept[id]===map)kept[id]=null})
  }
  return kept[id]
}

/* ---------- geometry collectors ---------- */

export const norm=v=>{const l=hypot(...v)||1;return [v[0]/l,v[1]/l,v[2]/l]};
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const along=(p,d,k)=>[p[0]+d[0]*k,p[1]+d[1]*k,p[2]+d[2]*k];
const lerp3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];

// Cards of leaves. `aux` = wind amplitude, and the level at which the
// garland starts to warm this bit of the tree (9 = never).
export function sheet({W,H,cells}=whole){
  const pos=[],nor=[],uv=[],col=[],aux=[],idx=[];
  let count=0;
  const at=(cell,u,v)=>{const [x,y,w,h]=cells[cell];uv.push((x+6+u*(w-12))/W,(y+5+v*(h-10))/H)};
  const vert=(p,n,cell,u,v,c,wind,lamp)=>{pos.push(...p);nor.push(...n);at(cell,u,v);col.push(...c);aux.push(wind,lamp);return count++};
  return {
    vert,
    // Whatever was made since `from` stands `h` higher: a plant on the hill.
    count:()=>count,raise(from,h){for(let i=from*3+1;i<pos.length;i+=3)pos[i]+=h},
    face(...i){idx.push(...i)},
    // A quad with a raised middle, so that a tuft has volume up close.
    card(cell,p,right,upward,n,w,h,tint,o={}){
      const {puff=.16,wind=[.02,.02],lamp=9,low=.84,round=.45,mirror=false}=o,start=count;
      for(const [u,v] of [[0,1],[1,1],[1,0],[0,0]]){
        const q=along(along(p,right,(u-.5)*w),upward,(.5-v)*h),out=norm([n[0]+(right[0]*(u-.5)+upward[0]*(.5-v))*2*round,n[1]+(right[1]*(u-.5)+upward[1]*(.5-v))*2*round,n[2]+(right[2]*(u-.5)+upward[2]*(.5-v))*2*round]);
        const k=v?low:1.06;vert(q,out,cell,mirror?1-u:u,v,[tint[0]*k,tint[1]*k,tint[2]*k],wind[v],lamp)
      }
      if(puff){vert(along(p,n,puff*w),n,cell,.5,.5,tint,(wind[0]+wind[1])/2,lamp);for(let i=0;i<4;i++)idx.push(start+i,start+(i+1)%4,start+4)}
      else idx.push(start,start+1,start+2,start,start+2,start+3)
    },
    geometry(){
      const g=new T.BufferGeometry(),f=(a,n)=>new T.BufferAttribute(new Float32Array(a),n);
      g.setAttribute('position',f(pos,3));g.setAttribute('normal',f(nor,3));g.setAttribute('uv',f(uv,2));g.setAttribute('color',f(col,3));g.setAttribute('aux',f(aux,2));
      g.setIndex(new T.BufferAttribute(count>65535?new Uint32Array(idx):new Uint16Array(idx),1));return g
    }
  }
}
// Smooth solid forms of one colour; kit's bake() joins them later.
export function mass(){
  const pos=[],nor=[],idx=[];let count=0;
  const vert=(p,n)=>{pos.push(...p);nor.push(...n);return count++};
  return {
    count:()=>count,raise(from,h){for(let i=from*3+1;i<pos.length;i+=3)pos[i]+=h},
    tube(points,r0,r1,sides=6,lift=0){
      const start=count,n=points.length-1;
      points.forEach((p,i)=>{
        const d=norm(points[min(n,i+1)].map((v,k)=>v-points[max(0,i-1)][k])),a=norm(cross(d,abs(d[1])>.9?[1,0,0]:[0,1,0])),b=cross(a,d);
        const r=typeof r0==='function'?r0(i/n):mix(r0,r1,i/n);
        for(let s=0;s<sides;s++){const w=s*tau/sides,o=[0,1,2].map(k=>a[k]*cos(w)+b[k]*sin(w));vert([p[0]+o[0]*r,p[1]+o[1]*r+lift,p[2]+o[2]*r],o)}
      });
      for(let i=0;i<n;i++)for(let s=0;s<sides;s++){const a=start+i*sides+s,b=start+i*sides+(s+1)%sides;idx.push(a,a+sides,b,b,a+sides,b+sides)}
    },
    // A lumpy ellipsoid; `flat` presses the underside down, as snow lies.
    blob(p,rx,ry,rz,{seg=8,rings=6,lump=.1,flat=1,phase=0,yaw=0}={}){
      const start=count,C=cos(yaw),S=sin(yaw);
      for(let j=0;j<=rings;j++)for(let i=0;i<=seg;i++){
        const a=i*tau/seg,b=j*PI/rings,x=sin(b)*cos(a),y=cos(b),z=sin(b)*sin(a),k=1+lump*(sin(x*4.1+phase)+sin(z*3.7+y*2.3+phase*1.7))*.5;
        const X=x*rx*k,Z=z*rz*k,n=norm([x/rx,y/ry,z/rz]);
        vert([p[0]+X*C+Z*S,p[1]+y*ry*k*(y<0?flat:1),p[2]-X*S+Z*C],[n[0]*C+n[2]*S,n[1],-n[0]*S+n[2]*C])
      }
      for(let j=0;j<rings;j++)for(let i=0;i<seg;i++){const a=start+j*(seg+1)+i,b=a+seg+1;if(j)idx.push(a,a+1,b);if(j<rings-1)idx.push(a+1,b+1,b)}
    },
    into(root,color){
      if(!count)return;
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(nor),3));
      g.setIndex(new T.BufferAttribute(count>65535?new Uint32Array(idx):new Uint16Array(idx),1));
      root.add(new T.Mesh(g,new T.MeshLambertMaterial({color})))
    }
  }
}

/* ---------- plants ---------- */

export const turnedBasis=(n,roll)=>{
  const a=norm(cross(abs(n[1])>.95?[1,0,0]:[0,1,0],n)),b=cross(n,a),C=cos(roll),S=sin(roll);
  return [[0,1,2].map(k=>a[k]*C+b[k]*S),[0,1,2].map(k=>b[k]*C-a[k]*S)]
};
export function curve(p,dir,len,bend,n=4){
  // Grows along dir and bends towards the sky (bend>0) or the ground.
  const out=[p];let d=dir;
  for(let i=0;i<n;i++){d=norm([d[0],d[1]+bend/n,d[2]]);p=along(p,d,len/n);out.push(p)}
  return {points:out,end:p,dir:d}
}

export const habit={
  maple:{top:2.95,fork:1.52,limbs:7,rise:.95,len:[1,.62],bend:.45,trunk:.047,bark:'bark',cell:'leaf',size:.66,lobes:[[0,2.46,0,.62,.58],[.14,2.86,.08,.47,.43],[-.2,2.74,-.14,.44,.42]],ring:[5,.52,2.22,.47,.42]},
  birch:{top:3.85,fork:1.6,limbs:10,rise:1.5,len:[.85,.36],bend:-.5,trunk:.042,bark:'birch',cell:'hang',size:.52,lobes:[[0,2.3,0,.34,.42],[.05,3.3,.03,.34,.46],[0,3.8,0,.18,.28]],ring:[4,.3,2.75,.34,.44]},
  rowan:{top:2.7,fork:1.42,limbs:6,rise:1.7,len:[1.25,.9],bend:.12,trunk:.043,bark:'grey',cell:'pinna',size:.62,lobes:[[0,2.42,0,.42,.44],[.08,3,.05,.4,.4]],ring:[5,.6,2.6,.37,.36]}
};

export function plantTree(t,i,ctx){
  const {leaves,solid,winter}=ctx,r=seed(811+i*131),h=t.habit||habit[t.kind],size=.94+r()*.15,X=t.x,Z=t.z;
  const P=(x,y,z)=>[X+x*size,y*size,Z+z*size],turn=r()*tau,wood=solid[h.bark];
  const leanX=(r()-.5)*.1,leanZ=(r()-.5)*.1,axis=y=>[X+leanX*y*y*.12,y*size,Z+leanZ*y*y*.12];
  wood.tube([0,.35,.9,1.5,2.1,h.top].map(axis),u=>h.trunk*size*mix(u<.05?1.35:1,.22,u),0,8);
  if(t.kind==='birch')for(let k=0;k<11;k++){
    const y=.25+k*.25+r()*.08,a=r()*tau,q=axis(y),R=h.trunk*size*mix(1,.22,clamp(y/h.top))+.001;
    for(let j=0;j<1;j++)solid.ink.blob([q[0]+cos(a)*R*.62,q[1],q[2]+sin(a)*R*.62],R*.5,.012+r()*.01,R*.72,{seg:5,rings:3,lump:0,yaw:-a})
  }
  // Limbs carry the crown in summer and are the whole picture in winter.
  const tips=[],perches=[];
  for(let k=0;k<h.limbs;k++){
    const u=k/(h.limbs-1),y=mix(h.fork,h.top*.9,u),a=turn+k*gold,elev=h.rise*(.86+r()*.28);
    const dir=norm([cos(a),elev,sin(a)]),len=mix(h.len[0],h.len[1],u)*(.88+r()*.24)*size,arm=curve(axis(y),dir,len,h.bend,4),R=h.trunk*size*mix(.52,.3,u);
    wood.tube(arm.points,R,R*.36,5);
    tips.push({p:arm.end,dir:arm.dir,s:1});perches.push({p:along(arm.points[2],[0,1,0],mix(R,R*.36,.5)*1.6),a});
    if(!winter)continue;
    solid.snow.tube(arm.points.slice(1).map((p,j)=>along(p,[0,1,0],R*mix(.8,.35,j/3))),R*.92,R*.45,4);
    for(const s of [-1,1]){
      const m=arm.points[s>0?2:3],b=norm([dir[0]-dir[2]*s*.8,dir[1]*.75+.15,dir[2]+dir[0]*s*.8]),sub=curve(m,b,len*.46,h.bend*.6,2);
      wood.tube(sub.points,R*.5,R*.22,3);solid.snow.tube(sub.points.map(p=>along(p,[0,1,0],R*.36)),R*.52,R*.28,3);
      tips.push({p:sub.end,dir:sub.dir,s:.8})
    }
  }
  const tone=[mix(.9,1.08,r()),mix(.93,1.05,r()),mix(.8,1.05,r())];
  if(winter){
    tips.push({p:axis(h.top),dir:[leanX,1,leanZ],s:1});
    for(const q of tips){
      const hang=t.kind==='birch',up=hang?[q.dir[0]*.25,1,q.dir[2]*.25]:q.dir,[right]=turnedBasis(norm(up),r()*tau),w=(hang?.55:.62)*q.s*size;
      for(let j=0;j<2;j++){
        const R=j?cross(norm(up),right):right,n=norm([q.dir[0],.8,q.dir[2]]);
        leaves.card(h.cell,along(q.p,norm(up),hang?-w*.5:w*.42),R,norm(up),n,w,w*(hang?1.25:1),tone,{puff:0,wind:hang?[.004,.05]:[.03,0],low:1})
      }
    }
  }else{
    const lobes=h.lobes.map(([x,y,z,R,V])=>({p:P(x,y,z),r:R*size,v:V*size}));
    const [n,far,y,R,V]=h.ring;
    for(let k=0;k<n;k++){const a=turn+k*tau/n+(r()-.5)*.4,q=(.88+r()*.24);lobes.push({p:P(cos(a)*far,y+(r()-.5)*.3+(k%2)*.12,sin(a)*far),r:R*size*q,v:V*size*q})}
    const mid=P(0,h.lobes[0][1],0),high=max(...lobes.map(l=>l.p[1]+l.v)),low=min(...lobes.map(l=>l.p[1]-l.v));
    for(const l of lobes){
      solid[t.kind==='birch'?'coreLight':'core'].blob(l.p,l.r*.72,l.v*.74,l.r*.72,{seg:t.thin?6:7,rings:t.thin?4:5,lump:.2,phase:l.p[0]*5});
      const count=round((t.kind==='birch'?17:20)*(l.r/.45)*(t.thin||1)),spin=r()*tau;
      for(let k=0;k<count;k++){
        const yy=1-2*(k+.5)/count,rr=Math.sqrt(1-yy*yy),a=spin+k*gold,d=[cos(a)*rr,yy,sin(a)*rr],q=[l.p[0]+d[0]*l.r*.93,l.p[1]+d[1]*l.v*.93,l.p[2]+d[2]*l.r*.93];
        if(lobes.some(o=>o!==l&&hypot((q[0]-o.p[0])/o.r,(q[1]-o.p[1])/o.v,(q[2]-o.p[2])/o.r)<.78))continue;
        if(q[1]<1.5*size&&yy<-.5&&t.kind!=='birch')q[1]+=.12;
        const n0=norm([d[0]*.6+(q[0]-mid[0])*.7,d[1]*.6+(q[1]-mid[1])*.5+.12,d[2]*.6+(q[2]-mid[2])*.7]);
        const height=clamp((q[1]-low)/(high-low)),lit=mix(.7,1.2,height*.6+clamp(yy*.5+.5)*.4)*(.88+r()*.26)*(t.kind==='birch'?1.22:t.kind==='rowan'?1.16:1),warm=mix(.92,1.12,height),tint=[tone[0]*lit*warm,tone[1]*lit,tone[2]*lit*(2.02-warm)];
        const s=h.size*size*(.84+r()*.34)*min(1,l.r/.4)*(t.thin?pow(t.thin,-.4):1);
        if(t.kind==='birch'){
          const flat=norm([d[0],.0001,d[2]]),[right]=turnedBasis(flat,(r()-.5)*.3),up=norm([-d[0]*.3,1,-d[2]*.3]);
          leaves.card('hang',along(q,[0,1,0],-s*.32),right,up,n0,s*.95,s*1.25,tint,{puff:.12,wind:[.006,.05],mirror:r()<.5})
        }else{
          const f=norm([d[0]+(r()-.5)*.95,d[1]+(r()-.5)*.95,d[2]+(r()-.5)*.95]),[right,up]=turnedBasis(f,r()*tau);
          leaves.card(h.cell,q,right,up,n0,s,s,tint,{puff:.17,wind:[.022,.022],mirror:r()<.5,low:1})
        }
      }
    }
  }
  if(t.kind==='rowan'){
    // Clusters hang from the outer twigs; in winter each wears a cap of snow.
    const spots=winter?tips.filter((q,k)=>k%2===0||k%3===0).map(q=>along(q.p,[0,1,0],-.02)):
      Array.from({length:15},(_,k)=>{const [n,far,y,R,V]=h.ring,a=turn+(k%n)*tau/n,b=a+(r()-.5)*1.9,e=-.35+r()*1.05;return P(cos(a)*far+cos(b)*cos(e)*R*1.2,y+.06+sin(e)*V*1.12,sin(a)*far+sin(b)*cos(e)*R*1.2)});
    for(const p of spots){
      
      const a0=r()*3;
      for(let k=0;k<3;k++){const a=a0+k*PI/3;leaves.card('berry',along(p,[0,1,0],-.03),[cos(a),0,sin(a)],[0,1,0],norm([-sin(a)*.5,.9,cos(a)*.5]),.24,.2,[1,1,1],{puff:.0,wind:[.02,.012],low:1})}
      if(winter)solid.snow.blob(along(p,[0,1,0],.018),.09,.045,.09,{seg:7,rings:3,flat:.4})
    }
  }
  // Two or three pale stakes, never quite upright, with a soft tie to each.
  const posts=t.free?0:i%3===2?3:2;
  for(let k=0;k<posts;k++){
    const a=turn+k*tau/posts,ca=cos(a),sa=sin(a),lean=.012+r()*.03,h=1.12+r()*.2,x=X+ca*.16,z=Z+sa*.16,yt=.98+k*.03,tx=x-ca*lean*.8,tz=z-sa*lean*.8;
    solid.stake.tube([[x+ca*.012,0,z+sa*.012],[x-ca*lean-sa*lean,h,z-sa*lean+ca*lean]],.021,.018,6);
    solid.stakeEnd.blob([x-ca*lean-sa*lean,h,z-sa*lean+ca*lean],.018,.007,.018,{seg:6,rings:2,lump:0});
    if(winter)solid.snow.blob([x-ca*lean-sa*lean,h+.012,z-sa*lean+ca*lean],.028,.024,.028,{seg:6,rings:3,flat:.3});
    for(const w of [-1,1])solid.tie.tube([[tx-sa*w*.02,yt,tz+ca*w*.02],[X+ca*.05-sa*w*.03,yt+.004,Z+sa*.05+ca*w*.03],[X-ca*.04,yt+.01,Z-sa*.04]],.0095,.0095,3)
  }
  if(winter)solid.snow.blob([X,.012,Z],.2,.05,.19,{seg:10,rings:4,lump:.2,phase:i,flat:.2});
  return perches
}

// Clipped balls stand by the doors, shaggy ones grow loose on the lawns.
export function plantBush(b,i,ctx,rough=false){
  const {leaves,solid,winter}=ctx,r=seed(4099+i*67),X=b.x,Z=b.z,S=(b.h||.95)/.95,phase=r()*9,neat=!rough&&(b.neat!==undefined?b.neat:abs(b.x+9.4)<.3||b.z>28);
  const tone=[mix(.86,1.12,r()),mix(.94,1.05,r()),mix(.75,1.1,r())],C=cos(phase),D=sin(phase),turn=(x,z)=>[X+(x*C+z*D)*S,Z+(z*C-x*D)*S];
  if(winter){
    // Bent under a pillow of snow, with the shoots sticking out of it.
    const lumps=neat?[[0,.5,0,.43,.25],[.17,.38,.14,.3,.2],[-.18,.36,-.1,.28,.2]]:[[0,.5,0,.37,.23],[.2,.36,.12,.23,.19],[-.2,.33,-.05,.26,.18]];
    if(!rough)solid.twig.blob([X,.2*S,Z],(neat?.3:.17)*S,.24*S,(neat?.3:.17)*S,{seg:neat?8:6,rings:4,lump:.2,phase});
    for(const [x,y,z,q,v] of rough?lumps.slice(0,2):lumps){const [px,pz]=turn(x,z);solid.snow.blob([px,(y+(r()-.5)*.05)*S,pz],q*S*1.06,v*S,q*S,{seg:rough?7:9,rings:rough?4:5,lump:neat?.1:.24,phase:phase+x*9,flat:.45})}
    if(neat)solid.snow.blob([X,.02,Z],.5*S,.17*S,.49*S,{seg:11,rings:4,lump:.14,phase,flat:.2});
    const n=rough?6:neat?16:15;
    for(let k=0;k<n;k++){
      const a=phase+k*gold,first=k<3&&!neat,tilt=first?.25+.2*k:neat?mix(.2,.95,k/n):mix(.8,1.7,k/n),d=norm([cos(a)*tilt,1,sin(a)*tilt]),[right]=turnedBasis(d,r()*tau),s=(first?.98:(neat?.66:.7)+r()*.12)*S,g=mix(1,.78,k/n),o=neat?.17*S:0;
      leaves.card('bush',[X+d[0]*s*.42+cos(a)*o,(neat?.09:.02)+d[1]*s*.47,Z+d[2]*s*.42+sin(a)*o],right,d,norm([d[0],1,d[2]]),s*.92,s,tone.map(v=>v*g),{puff:0,wind:[.03,0],low:.8})
    }
    return
  }
  if(neat){
    // A clipped dome that sits on the ground, leaves flush with the shears.
    solid.core.blob([X,.26*S,Z],.4*S,.4*S,.4*S,{seg:9,rings:6,lump:.06,phase});
    const n=60;
    for(let j=0;j<n;j++){
      const yy=1-1.68*(j+.5)/n,rr=yy<0?1+yy*.12:Math.sqrt(1-yy*yy),a=phase+j*gold,k=1+.05*sin(a*3+yy*5),d=[cos(a)*rr,yy,sin(a)*rr],q=[X+d[0]*.4*S*k,(.37+d[1]*(yy<0?.42:.38)*k)*S,Z+d[2]*.4*S*k];
      const lit=mix(.58,1.16,clamp(q[1]/(.76*S)))*(.8+r()*.4),f=norm([d[0]+(r()-.5)*.9,d[1]+(r()-.5)*.9,d[2]+(r()-.5)*.9]),[right,up]=turnedBasis(f,r()*tau),s=.25*S*(.76+r()*.5);
      leaves.card('bush',q,right,up,norm([d[0],d[1]+.2,d[2]]),s,s,[tone[0]*lit*.95,tone[1]*lit,tone[2]*lit],{puff:.12,wind:[.008,.008],low:1,mirror:r()<.5})
    }
    return
  }
  // Several uneven heads on thin stems, light green at the ends.
  const heads=[[.03,.56,0,.27,.3],[.25,.34,.1,.24,.26],[-.24,.38,.06,.23,.27],[.0,.27,-.25,.25,.22],[-.02,.22,.24,.24,.18]].slice(0,rough?3:5).map(([x,y,z,q,v])=>{const [px,pz]=turn(x*(.85+r()*.3),z);return {p:[px,y*(.88+r()*.24)*S,pz],r:q*S,v:v*S}});
  solid.core.blob([X,.2*S,Z],(rough?.2:.26)*S,.24*S,(rough?.2:.26)*S,{seg:7,rings:5,lump:.3,phase});
  for(const [k,l] of heads.entries()){
    if(!rough)solid.twig.tube([[X+(l.p[0]-X)*.25,0,Z+(l.p[2]-Z)*.25],[mix(X,l.p[0],.8),l.p[1]*.6,mix(Z,l.p[2],.8)],l.p],.011,.006,4);
    const n=rough?8:15;
    for(let j=0;j<n;j++){
      const yy=1-1.75*(j+.5)/n,rr=Math.sqrt(1-yy*yy),a=phase+k*1.7+j*gold,d=[cos(a)*rr,yy,sin(a)*rr],q=[l.p[0]+d[0]*l.r,max(.1*S,l.p[1]+d[1]*l.v),l.p[2]+d[2]*l.r];
      if(heads.some(o=>o!==l&&hypot((q[0]-o.p[0])/o.r,(q[1]-o.p[1])/o.v,(q[2]-o.p[2])/o.r)<.68))continue;
      const up1=clamp(q[1]/(.85*S)),lit=mix(.72,1.5,up1*.65+.35*clamp(yy*.6+.4))*(.88+r()*.26),f=norm([d[0]+(r()-.5)*1.1,d[1]+(r()-.5)*1.1,d[2]+(r()-.5)*1.1]),[right,up]=turnedBasis(f,r()*tau),s=(rough?.42:.34)*S*(.8+r()*.42);
      leaves.card('pinna',q,right,up,norm([d[0],d[1]+.3,d[2]]),s,s,[tone[0]*lit*mix(1,1.45,up1),tone[1]*lit*1.06,tone[2]*lit*.9],{puff:.2,wind:[.045*q[1],.045*q[1]],low:1,mirror:r()<.5})
    }
  }
  for(let k=0;k<(rough?2:7);k++){
    const l=heads[k%heads.length],a=phase+2+k*gold,e=.5+r()*.5,top=[l.p[0]+cos(a)*(l.r*e+.08*S),l.p[1]+l.v+(.04+r()*.14)*S,l.p[2]+sin(a)*(l.r*e+.08*S)],d=norm([cos(a)*.5,1,sin(a)*.5]);
    solid.twig.tube([along(l.p,[0,1,0],l.v*.4),top],.007,.003,3);
    for(let j=0;j<2;j++){const [right,up]=turnedBasis(j?norm([d[2],.35,-d[0]]):norm([cos(a),.8,sin(a)]),r()*tau),s=(.2+r()*.08)*S;leaves.card('pinna',along(top,d,-.07*j*S),right,up,d,s,s,[1.5*tone[0],1.35*tone[1],tone[2]],{puff:.2,wind:[.05,.05],low:1})}
  }
  if(i%2)for(let k=0;k<(rough?3:6);k++){
    const l=heads[k%heads.length],a=phase+k*gold,yy=.55+.4*r(),rr=Math.sqrt(1-yy*yy),d=[cos(a)*rr,yy,sin(a)*rr],[right,up]=turnedBasis(d,r()*tau),s=(.17+r()*.06)*S,pink=i%4===3?[1,.62,.74]:[1,1,.97];
    leaves.card('bloom',[l.p[0]+d[0]*l.r*1.1,l.p[1]+d[1]*l.v*1.12,l.p[2]+d[2]*l.r*1.1],right,up,norm([d[0],d[1]+.4,d[2]]),s,s,pink,{puff:.2,wind:[.035,.035],low:1})
  }
}

// Little shaggy flames of the meadow, each leaning its own way.
function plantThuja(b,i,ctx){
  const {leaves,solid,winter}=ctx,r=seed(6151+i*97),X=b.x,Z=b.z,S=b.h/.85*(.9+r()*.2),R=b.r*S/.9,a0=r()*tau,lx=cos(a0)*(.04+r()*.1),lz=sin(a0)*(.04+r()*.1),dry=b.dry;
  const at=(x,y,z)=>[X+x+lx*y,y,Z+z+lz*y],girth=u=>R*mix(.72,1,min(1,u/.36))*pow(1-pow(max(0,u-.2)/.86,1.7),.8);
  solid[dry?'twig':'thuja'].tube([0,.12,.4,.7,.95].map(u=>at(0,u*.8*S,0)),u=>dry?mix(.016,.004,u):max(.012,girth(u)*.6),0,dry?5:7);
  if(dry)for(let k=0;k<7;k++){const a=k*gold,y=(.12+k*.07)*S;solid.twig.tube([at(0,y,0),at(cos(a)*R*.95,y+.17*S,sin(a)*R*.95)],.007,.003,3)}
  const n=dry?22:30;
  for(let k=0;k<n;k++){
    const u=(k+.5)/n,a=a0+k*gold,q=girth(u)*.78,y=(.1+u*.62)*S,tilt=.34*(1-u*.7),up=norm([cos(a)*tilt+(r()-.5)*.22,1,sin(a)*tilt+(r()-.5)*.22]),yaw=(r()-.5)*.8;
    const right=norm(cross(up,[cos(a+yaw),0,sin(a+yaw)])),lit=mix(.6,1.14,u)*(.86+r()*.28),h=mix(.36,.27,u)*S*(.88+r()*.24);
    const tint=dry?[lit*1.05,lit*(.88+r()*.14),lit*.95]:[lit*(.92+u*.25),lit,lit*.95];
    leaves.card(dry?'rust':'thuja',at(cos(a)*q,max(y,h*.44),sin(a)*q),right,up,norm([cos(a),.55,sin(a)]),h*(dry?.62:.74),h,tint,{puff:.12,wind:[.018*u+.004,.002],low:.8,mirror:r()<.5})
  }
  for(let j=0;j<2;j++){const a=a0+j*PI/2;leaves.card(dry?'rust':'thuja',at(0,.79*S,0),[cos(a),0,sin(a)],[0,1,0],norm([.1,1,.1]),.17*S,.3*S,[1.2,1.18,1.05],{puff:0,wind:[.026,.012],low:.9})}
  if(winter){
    solid.snow.blob(at(0,.83*S,0),.075*S,.06*S,.07*S,{seg:7,rings:5,lump:.2,phase:i,flat:.35});
    for(let k=0;k<3;k++){const a=a0+1+k*2.2,y=(.34+.13*k)*S,q=girth(y/S)*.86;solid.snow.blob(at(cos(a)*q,y,sin(a)*q),.085*S,.045*S,.06*S,{seg:7,rings:4,lump:.24,phase:k+i,flat:.35,yaw:-a})}
    solid.snow.blob([X,.01,Z],R*1.5,.06,R*1.4,{seg:10,rings:4,lump:.2,phase:i,flat:.2})
  }
}

/* ---------- the spruce ---------- */

const crown=7.02;
// Reach of the boughs. Below the players' heads it stays inside the round
// collider, above it the skirt spreads, as on the big tree of the district.
const reach=y=>y<1.6?mix(1.22,1.5,clamp((y-.3)/1.1)):y<2.05?mix(1.5,2.2,(y-1.6)/.45):mix(2.2,.1,pow((min(y,crown)-2.05)/(crown-2.05),.9));

function plantSpruce(ctx){
  const {leaves,solid,winter}=ctx,r=seed(1217),{x:X,z:Z}=spruce,tips=[];
  solid.bark.tube([0,.5,2,5,7.05].map(y=>[X,y,Z]),u=>mix(.15,.02,u),0,9);
  for(let k=0;k<5;k++){const a=k*gold;solid.bark.tube([[X+cos(a)*.08,.16,Z+sin(a)*.08],[X+cos(a)*.2,.02,Z+sin(a)*.2]],.05,.03,5)}
  // The dark heart that closes gaps between the boughs.
  const rings=[[.3,.3],[.5,.8],[1.3,.92],[2.1,1.2],[3,.94],[4,.66],[5,.36],[6,.12],[6.7,.03]];
  for(let k=0;k<rings.length-1;k++){const [y0,a]=rings[k],[y1,b]=rings[k+1];solid.heart.tube([[X,y0,Z],[X,y1,Z]],a,b,11)}
  const tiers=17,seg=4;
  for(let k=0;k<tiers;k++){
    const u=k/(tiers-1),yTip=mix(.46,6.72,pow(u,.95)),n=round(mix(11,5,pow(u,1.1)));
    // Old boughs hang and lift their tips; the young ones on top reach up.
    const a=mix(-.78,.3,pow(u,.75)),b=mix(.4,.36,u),phase=k*1.13,lamp=lampAt(yTip);
    for(let j=0;j<n;j++){
      const R=reach(yTip)*(yTip<2.05?.9+r()*.11:.84+r()*.3),az=phase+(j+(r()-.5)*.36)*tau/n,y0=yTip-R*(a+b)+(r()-.5)*.14,g=.88+r()*.22,twist=(r()-.5)*.14;
      const tone=[g*mix(.9,1.06,r()),g,g*mix(.9,1.12,r())],width=max(mix(.5,.3,u),R*mix(.74,1,u)),dx=cos(az),dz=sin(az),sx=-dz,sz=dx,ids=[];
      const at=s=>[X+dx*R*s,y0+R*(a*s+b*s*s),Z+dz*R*s];
      for(let q=0;q<=seg;q++){
        const s=mix(.12,1,q/seg),p=at(s),slope=a+2*b*s;
        for(const e of [-1,0,1]){
          const w=e*width*.5,drop=abs(e)*width*.2*(.4+.6*sin(PI*min(1,s)))+e*twist*width,k1=mix(.42,1.08,s)*(e?1:.94);
          const m=norm([dx*(.6-slope*.4)+sx*e*.5,.8,dz*(.6-slope*.4)+sz*e*.5]);
          ids.push(leaves.vert([p[0]+sx*w,p[1]-drop,p[2]+sz*w],m,'paw',(e+1)/2,1-q/seg,[tone[0]*k1,tone[1]*k1,tone[2]*k1],.022*s*s,lamp))
        }
      }
      for(let q=0;q<seg;q++)for(const e of [0,1]){const i=q*3+e;leaves.face(ids[i],ids[i+1],ids[i+3],ids[i+1],ids[i+4],ids[i+3])}
      // Shoots hang from every bough like shingles and face the visitor.
      for(const [s,o,dark] of [[.5,.26,.6],[.7,-.3,.76],[.84,.24,.92],[.95,-.12,1.04]]){
        if(u>.85&&s<.6)continue;
        const p=at(s),h=mix(.66,.27,pow(u,1.5))*(.86+r()*.3)*(s>.9?.86:1),dir=norm([dx*1.05,-1,dz*1.05]),side=o*width;
        const c0=[p[0]+sx*side+dir[0]*h*.36,p[1]-abs(o)*width*.1+dir[1]*h*.36+.05,p[2]+sz*side+dir[2]*h*.36];
        const yaw=(r()-.5)*.5,right=norm([sx+dx*yaw,(r()-.5)*.24,sz+dz*yaw]);
        if(c0[1]-h*.4<.1)c0[1]=.1+h*.4;
        leaves.card('paw',c0,right,dir,norm([dx*.7+sx*o,.7,dz*.7+sz*o]),h*1.18,h,tone.map(v=>v*dark),{puff:.12,wind:[.012,.026],lamp,low:.7,mirror:r()<.5})
      }
      tips.push({p:at(.97),az,R,y:yTip,k,j});
      if(winter&&R>.3&&(j+k*2)%3){
        // Pillows lie on the open ends, where nothing above covers them.
        const s=.8+r()*.07,q=at(s),w=width*(.2+r()*.07);q[1]+=.02;
        solid.snow.blob(q,.07+R*.085,.045+w*.2,w,{seg:8,rings:4,lump:.14,phase:k+j*2,flat:.35,yaw:-az})
      }
    }
  }
  // The leader: whorls of young shoots reaching up to the star.
  for(const [y,n,h,out] of [[6.42,6,.46,1.05],[6.66,5,.38,.8],[6.86,5,.3,.55]])for(let j=0;j<n;j++){
    const a=j*tau/n+y*3,d=norm([cos(a)*out,.8,sin(a)*out]);
    leaves.card('paw',[X+d[0]*h*.42,y+d[1]*h*.42,Z+d[2]*h*.42],[-sin(a),0,cos(a)],d,norm([cos(a)*.6,.8,sin(a)*.6]),h*.8,h,[1.1,1.12,1.02],{puff:.1,wind:[.014,0],lamp:2.5,low:.7})
  }
  for(let j=0;j<2;j++){const a=j*PI/2;leaves.card('paw',[X,7,Z],[cos(a),0,sin(a)],[0,1,0],norm([.2,1,.1]),.24,.5,[1,1,1],{puff:0,wind:[.012,0],lamp:2.6,low:.8})}
  return tips
}
// Level on the 0–3 scale from which a point at this height is lit.
const lampAt=y=>{const u=clamp((y-.6)/5.9)*2.999,g=floor(u);return g+(u-g)*.7};

// Display colours: the lamp shader writes them as they are.
const paints=[[1,.76,.2],[1,.86,.42],[1,.24,.2],[1,.76,.2],[.22,.55,1],[1,.86,.42],[.25,.9,.38],[1,.5,.1]];

function dressSpruce(ctx,tips){
  const {solid,winter}=ctx,r=seed(77),lamps=[],toys=[],{x:X,z:Z}=spruce;
  if(winter){
    const hues=['red','blue','red','silver','red','blue','silver'];let last=-9;
    tips.forEach((q,i)=>{
      if(q.k<1||q.k>16||(q.j+q.k*2)%3||q.y-last<0)return;
      const size=mix(.165,.105,q.y/6.6),off=q.y>1.75?.12:.02,p=[q.p[0]+cos(q.az)*off,q.p[1]-size-.03,q.p[2]+sin(q.az)*off];
      toys.push({p,size,hue:hues[i%hues.length]});
      solid.gilt.tube([[p[0],p[1]+size*.93,p[2]],[p[0],p[1]+size+.028,p[2]]],size*.24,size*.2,7);
      solid.wire.tube([[p[0],p[1]+size,p[2]],[p[0],p[1]+size+.075,p[2]]],.004,.004,3)
    });
    const rows=10;
    for(let k=0;k<rows;k++){
      const u=k/(rows-1),y=mix(1.05,6.15,pow(u,.95)),n=round(mix(8,3,u)),off=k*.71;
      for(let j=0;j<n;j++){
        const a0=off+j*tau/n,a1=off+(j+1)*tau/n,sag=mix(.42,.2,u),pts=[],m=8,y0=y+sin(j*2.4+k)*.07,y1=y+sin(((j+1)%n)*2.4+k)*.07;
        for(let q=0;q<=m;q++){
          const s=q/m,a=mix(a0,a1,s),h=mix(y0,y1,s)-sag*4*s*(1-s),R=min(h<1.6?1.5:9,reach(y)*(1+.07*sin(PI*s)));
          pts.push([X+cos(a)*R,h,Z+sin(a)*R])
        }
        solid.wire.tube(pts,.0065,.0065,3);
        for(let q=0;q<m;q++){const p=lerp3(pts[q],pts[q+1],.5);p[1]-=.014;lamps.push({p,size:.15+r()*.02,thr:lampAt(y),color:paints[lamps.length%paints.length]})}
      }
    }
  }else{
    // Without its garland the tree still answers, with a cloud of fireflies.
    for(let k=0;k<170;k++){
      const y=mix(.75,6.5,pow((k+.5)/170,1.25)),a=k*gold,R=(y<1.6?1.44:reach(y))*(1.02+r()*.14);
      lamps.push({p:[X+cos(a)*R,y,Z+sin(a)*R],size:.075+r()*.055,thr:lampAt(y),color:[mix(.75,1,r()),1,mix(.25,.5,r())],drift:1})
    }
    for(let k=0;k<12;k++){
      const q=tips.filter(t=>t.y>4.6)[k*2];if(!q)break;
      const p=along(q.p,[cos(q.az),0,sin(q.az)],-.12);solid.cone.blob([p[0],p[1]-.12,p[2]],.042,.115,.042,{seg:7,rings:6,lump:.12})
    }
  }
  return {lamps,toys}
}

/* ---------- beyond the fence ---------- */

function horizon(winter){
  const pos=[],nor=[],uv=[],col=[],aux=[],idx=[],r=seed(5521);let n=0;
  // The street side and its cars are a place of their own now, see front-greenery.js.
  const taken=(x,z)=>x>-41.2&&x<-36.4&&z>-20.4&&z<36||x>=-36.4&&x<house.long.x0&&z>-23.6&&z<front.school.z0;
  // Nothing grows out of concrete. Asked after the dice are rolled, so that all
  // other trees stay as they are.
  const paved=(x,z)=>front.roads.concat(front.sidewalks).some(q=>inside(x,z,q.x0,q.x1,q.z0,q.z1,.5));
  // The court of the neighbours is an open lawn with paths, see acrossTheLawn(): only
  // bushes grow by its walls, with gaps for the porches.
  const theirCourt=(x,z,cell)=>x>-70.6&&x<-41.2&&z>-27&&z<-.9&&(cell!=='shrub'||!(x<-67.2&&Math.abs(z+20.8)>2.6&&z<-5.4||z>-2.6&&x>-63&&Math.abs(x+48.4)>2.6));
  // Seen from two steps away a card is only paper. Round the hill grow real plants, see `wildwood`.
  const beside=(x,z)=>x>15.7&&x<38&&z>0&&z<49.4;
  let garden=false;
  const card=(cell,x,z,w,h,k=1,y=0,crop=0)=>{
    const [cx,cy,cw,ch]=cells[cell],flip=r()<.5,tint=[k*(.93+r()*.12),k*(.95+r()*.08),k*(.9+r()*.12)];
    if(taken(x,z)||paved(x,z)||!garden&&theirCourt(x,z,cell)||beside(x,z))return;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      pos.push(x,y+h*v,z);aux.push((u-.5)*w,0);nor.push(-.35,.85,-.4);col.push(...tint);
      uv.push((cx+5+(flip?1-u:u)*(cw-10))/W,(cy+4+(crop+(1-crop)*(1-v))*(ch-8))/H)
    }
    idx.push(n,n+1,n+2,n,n+2,n+3);n+=4
  };
  const inside=(x,z,a,b,c,d,m)=>x>a-m&&x<b+m&&z>c-m&&z<d+m;
  const {parking:p,pitch:q,hill:h}=outside,{long,short}=house;
  const free=(x,z)=>!inside(x,z,p.x0,p.x1,p.z0,p.z1,.7)&&!inside(x,z,q.x0,q.x1,q.z0,q.z1,.9)&&!inside(x,z,h.x0,h.x1,h.z0,h.z1,1)&&!inside(x,z,site.x0,site.x1,site.z0,site.z1,1.6)&&
    !inside(x,z,long.x0,long.x1,long.z0,long.z1,1.6)&&!inside(x,z,short.x0,short.x1,short.z0,short.z1,1.6)&&!neighbours.some(b=>b.wings.some(w=>inside(x,z,w[0],w[1],w[2],w[3],1.3)));
  const tree=(x,z,s=1)=>{
    x+=(r()-.5)*1.5;z+=(r()-.5)*1.5;if(!free(x,z))return;
    const kind=r(),t=s*(4.2+r()*1.9);
    if(kind<.24)card('slim',x,z,t*1.02,t*1.12);else if(kind<.37)card('fir',x,z,t*.92,t*1.05);else card('round',x,z,t*.95,t)
  };
  const shrub=(x,z,s=1)=>{x+=(r()-.5)*.5;z+=(r()-.5)*.5;if(free(x,z))card('shrub',x,z,s*(1.7+r()*.6),s*(1.05+r()*.35),1,-.05,.36)};
  const row=(put,x0,z0,x1,z1,step,s)=>{const m=round(hypot(x1-x0,z1-z0)/step);for(let i=0;i<=m;i++)put(mix(x0,x1,i/m),mix(z0,z1,i/m),s)};
  // Along the car park and around the red pitch.
  row(shrub,-23.9,-12,-23.9,38,1.7);row(tree,-24,-9,-24,36,6.2,.85);
  row(shrub,-38,-19,-38,-3,1.6);row(tree,-38.6,-20,-38.6,-4,4.6);
  row(tree,-45.5,-22.4,-27,-22.4,4.4,.9);row(shrub,-46,-22,-26,-22,2.4,.9);row(tree,-46.5,-36.3,-24,-36.3,4.2);row(tree,-46.8,-35,-46.8,-23,4);
  // The meadow runs on to the north with saplings and thujas, open towards the houses.
  row((x,z,k)=>tree(x,z,k),-21,-38,16,-38.5,7.4,.6);
  for(let i=0;i<13;i++){const x=mix(-34,15,(i+r())/13),z=-35-r()*9;if(free(x,z))card('fir',x,z,.62+r()*.2,1+r()*.35)}
  row(shrub,-19,-40.5,15,-41,5.4);row(tree,-60,-47,14,-47,8.2,.95);row(tree,-60,-53,64,-53,8.6,1.05);row(shrub,-34,-49.5,16,-49.5,4.6,1.1);
  // A dark old grove on the ridge behind the court.
  for(let i=0;i<30;i++){
    const a=i*gold,d=Math.sqrt((i+.5)/30),x=52+cos(a)*d*13,z=-45+sin(a)*d*13,k=9+r()*4.2-d*2.4;
    if(free(x,z))card(i%5===2?'fir':i%7===3?'slim':'round',x,z,k*.95,k,i%5===2?.8:.72,.6)
  }
  // At the foot of every neighbour that the woods do not hide.
  for(const b of neighbours)for(const [x0,x1,z0,z1] of b.wings){
    if(x0>100)continue;
    const m=3.4,z=z1<0?z1+m:z0-m;
    row(tree,x0,z,x1,z,5.4,.95);row(shrub,x0,z<0?z-1.6:z+1.7,x1,z<0?z-1.6:z+1.7,2.6,1.05);
    const x=x0>0?x0-m:x1+m;row(tree,x,z0,x,z1,5.6,.95);row(shrub,x>0?x+1.6:x-1.6,z0,x>0?x+1.6:x-1.6,z1,2.9)
  }
  // The bank stays bare against the towers, with a few loners past its crest.
  row(tree,51,-24,51,42,11,1.25);row(tree,58,-28,60,46,9.5,1.6);row(shrub,48.5,-20,48.5,40,7,1.3);
  // The gap towards the neighbours.
  row(tree,18,43.5,48,43.5,4.6,1.05);row(shrub,18.6,41.6,34,41.6,2.1);
  // Young trees and round bushes on the lawns of the neighbours, clear of its playground.
  garden=true;
  for(const [cell,x,z,h] of [['round',-61.6,-24.6,3.4],['slim',-68.6,-25.6,3.8],['round',-68.7,-12.6,3.2],['slim',-60.8,-8.2,3.6],['round',-54.6,-7.6,3.1],['round',-42.9,-19.4,3.2],['fir',-68.4,-8.4,2.6],
    ['shrub',-63,-22.6,1.1],['shrub',-49.4,-17.8,1.05],['shrub',-46.4,-15.4,1.1],['shrub',-56.8,-8.2,1],['shrub',-44.4,-12.2,1]])card(cell,x,z,h*(cell==='shrub'?1.6:.95),h,1,cell==='shrub'?-.05:0,cell==='shrub'?.36:0);
  // The woods close the horizon behind the last houses.
  const ring=[];
  for(let i=0;i<56;i++){const a=i*tau/56,C=cos(a),S=sin(a),k=pow(pow(abs(C/108),5)+pow(abs(S/116),5),-.2);ring.push([-2+C*k,-1+S*k])}
  ring.forEach(([x,z],i)=>{
    const [x1,z1]=ring[(i+1)%56],[cx,cy,cw,ch]=cells.wood,flip=i&4;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      pos.push(u?x1:x,-.4+v*10.6,u?z1:z);aux.push(0,1);nor.push(-.3,.9,-.3);col.push(1,1,1);const q=(i%4+u)/4;uv.push((cx+5+(flip?1-q:q)*(cw-10))/W,(cy+50+(1-v)*(ch-62))/H)
    }
    idx.push(n,n+1,n+2,n,n+2,n+3);n+=4
  });
  const g=new T.BufferGeometry(),f=(a,k)=>new T.BufferAttribute(new Float32Array(a),k);
  g.setAttribute('position',f(pos,3));g.setAttribute('normal',f(nor,3));g.setAttribute('uv',f(uv,2));g.setAttribute('color',f(col,3));g.setAttribute('aux',f(aux,2));g.setIndex(idx);
  return g
}

/* ---------- materials with a little life ---------- */

export function leafMaterial(map,shared,far){
  const m=new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:cutoff,side:T.DoubleSide});
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,shared);
    s.vertexShader='attribute vec2 aux;uniform float uTime;uniform vec4 uShake;varying float vLamp;\n'+s.vertexShader.replace('#include <begin_vertex>',far?`
      vec3 transformed=position;vLamp=0.;
      vec3 eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
      transformed.xz+=aux.x*normalize(vec2(eye.z,-eye.x)+vec2(1e-4,0.));`:`
      vec3 transformed=position;vLamp=aux.y;
      float gust=.62+.38*sin(uTime*.43+position.x*.21+position.z*.13);
      float wave=gust*(sin(uTime*1.55+position.x*1.1+position.z*.9)+.45*sin(uTime*3.7+position.y*2.6+position.z*3.1+position.x*2.3));
      transformed+=aux.x*wave*vec3(1.,-.22,.62);
      // Somebody giggles in this bush: see shake() below.
      float rattle=uShake.w*(1.-smoothstep(uShake.z,uShake.z+.7,distance(position.xz,uShake.xy)))*clamp(position.y,0.,1.)*(1.-smoothstep(2.,3.,position.y));
      transformed+=rattle*vec3(sin(uTime*33.+position.y*5.),.45*sin(uTime*41.+position.x*7.),cos(uTime*29.+position.y*4.))*.075;`);
    s.fragmentShader='uniform float uLevel,uSpark;varying float vLamp;\n'+s.fragmentShader
      // Tufts keep the normals of the whole crown on both sides.
      .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'+(far?'':'if(!gl_FrontFacing)diffuseColor.rgb*=.8;'))
      // Leaves right in front of the lens dissolve instead of covering the walk.
      .replace('#include <alphatest_fragment>','#include <alphatest_fragment>\n'+(far?'':'float lens=(length(vViewPosition)-.55)*1.5;if(lens<1.&&fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))))>lens)discard;'))
      .replace('#include <emissivemap_fragment>',far?'':'float warm=clamp((uLevel-vLamp)*4.,0.,1.)*step(vLamp,5.);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.62,.24)*warm*(.85+uSpark*.9);')
  };
  m.customProgramCacheKey=()=>far?'yard-far':'yard-leaves';
  return m
}

// All bulbs, their halos, the glow of the star and the burst of sparks.
function lampMesh(lamps,star,shared){
  const pos=[],corner=[],col=[],data=[],fly=[],idx=[],r=seed(9091);let n=0;
  const quad=(p,color,size,phase,thr,kind,v)=>{
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){pos.push(...p);corner.push(a,b);col.push(...color);data.push(size,phase,thr,kind);fly.push(...v)}
    idx.push(n,n+1,n+2,n,n+2,n+3);n+=4
  };
  for(const l of lamps)quad(l.p,l.color,l.size,r()*40,l.thr,l.drift?1:0,[0,0,0]);
  // A rosy pool of light: yellow snow would tell a different story.
  quad([spruce.x,.07,spruce.z],[1,.83,.7],4.6,0,0,4,[0,0,0]);
  quad(star,[1,.8,.26],1.25,0,2.75,2,[0,0,0]);
  for(let i=0;i<64;i++){
    const a=i*gold,y=mix(1.2,6.9,i/64),R=y<1.6?1.4:reach(y)*.95,up=1.5+r()*1.5,out=.9+r()*1.1;
    quad([spruce.x+cos(a)*R,y,spruce.z+sin(a)*R],paints[i%paints.length],.1+r()*.1,r()*40,r()*.35,3,[cos(a)*out,up,sin(a)*out])
  }
  const g=new T.BufferGeometry(),f=(a,k)=>new T.BufferAttribute(new Float32Array(a),k);
  g.setAttribute('position',f(pos,3));g.setAttribute('corner',f(corner,2));g.setAttribute('color',f(col,3));g.setAttribute('data',f(data,4));g.setAttribute('fly',f(fly,3));g.setIndex(idx);
  g.boundingSphere=new T.Sphere(new T.Vector3(spruce.x,3.9,spruce.z),6);
  const m=new T.ShaderMaterial({uniforms:shared,transparent:true,depthWrite:false,premultipliedAlpha:true,
    vertexShader:`attribute vec2 corner;attribute vec3 color,fly;attribute vec4 data;uniform float uTime,uLevel,uSpark,uAge;varying vec2 vC;varying vec3 vColor;varying vec2 vLit;varying float vKind;
    void main(){
      vC=corner;vColor=color;vKind=data.w;vec3 p=position;float size=data.x;
      float on=clamp((uLevel-data.z)*4.,0.,1.),beat=.74+.26*sin(uTime*(1.3+fract(data.y)*1.9)+data.y*6.3);
      float flash=uSpark*(.55+.45*sin(uTime*17.+data.y*31.));
      if(data.w>3.5){on=clamp(uLevel/3.,0.,1.);beat=1.;}
      else if(data.w>2.5){
        float k=clamp((uAge-data.z)/1.45,0.,1.);
        p+=fly*(k*1.45)*(1.-.3*k);p.y-=2.6*k*k;size*=sin(k*3.1416)*1.5;on=1.;
      }else if(data.w>1.5){size*=on*(.94+.06*sin(uTime*2.1)+flash*.5);}
      else if(data.w>.5){
        p+=vec3(sin(uTime*.7+data.y),.6*sin(uTime*.9+data.y*1.7),cos(uTime*.6+data.y*2.3))*.13;
        size*=on*(1.+flash*.6);beat=.5+.5*sin(uTime*1.4+data.y*6.3);
      }else size*=1.+flash*.5;
      vLit=vec2(on*(beat+flash*1.4),on);
      if(data.w>3.5)p.xz+=vec2(corner.x,-corner.y)*size;
      vec4 mv=modelViewMatrix*vec4(p,1.);
      // Lit bulbs keep their size on the screen for a while, so that the whole yard sees them.
      if(data.w<1.5)size*=1.+.8*on*clamp((-mv.z-5.)/12.,0.,1.);
      // The halo of the star goes behind it, everything else a little forward.
      mv.xyz*=1.-min(.3,(data.w>3.5?.03:data.w>1.5&&data.w<2.5?-.3:.09)/max(.3,-mv.z));
      if(data.w<3.5)mv.xy+=corner*size;
      gl_Position=projectionMatrix*mv;
    }`,
    // Halos are paint rather than added light: they must glow on a pale winter sky.
    fragmentShader:`varying vec2 vC;varying vec3 vColor;varying vec2 vLit;varying float vKind;
    void main(){
      float d=length(vC);if(d>=1.)discard;
      float soft=1.-d;soft*=soft;vec3 c;float a,cover=1.;
      if(vKind>3.5){
        a=(1.-d)*(.45+.55*(1.-d))*.72*vLit.x;c=vColor;cover=.8;
      }else if(vKind>1.5&&vKind<2.5){
        float ray=max(0.,1.-abs(vC.x*vC.y)*60.)*soft*1.4;
        a=min(1.,(soft*.9+ray)*vLit.x);c=mix(vColor,vec3(1.,.97,.8),min(1.,soft*soft*.7+ray*.6));cover=.8;
      }else{
        float lit=vKind<.5?vLit.y*(.86+.14*min(vLit.x,1.)):min(vLit.x,1.),core=smoothstep(.31,.25,d),hot=smoothstep(.27,.08,d);
        vec2 q=vC-vec2(-.08,.1);
        vec3 bead=mix(vColor*.3+.1+.4*smoothstep(.1,.03,length(q)),mix(vColor*.75+.25,vec3(1.,.99,.92),hot),vKind<.5?lit:1.);
        float glow=min(1.,soft*1.1*vLit.x);
        // Sparks and fireflies have no glass, only light.
        if(vKind>.5){core=smoothstep(.42,0.,d)*lit;bead=mix(vColor,vec3(1.,.99,.92),core);}
        a=max(core,glow);c=mix(vColor,bead,core);cover=mix(.6,1.,core);
      }
      gl_FragColor=vec4(c*a,a*cover);
    }`});
  const mesh=new T.Mesh(g,m);mesh.renderOrder=6;return mesh
}

// Glass toys. The window of light stays on the side of the viewer.
function toyMesh(toys){
  const colors={red:[.86,.035,.045],blue:[.03,.13,.62],silver:[.66,.7,.76]},unit=new T.SphereGeometry(1,11,7),m=unit.attributes.position.count,k=unit.index.count;
  const pos=new Float32Array(toys.length*m*3),nor=new Float32Array(toys.length*m*3),col=new Float32Array(toys.length*m*3),idx=new Uint16Array(toys.length*k);
  toys.forEach((t,i)=>{
    const c=colors[t.hue];
    for(let j=0;j<m;j++){
      const o=(i*m+j)*3,y=unit.attributes.position.getY(j),shade=.72+.28*clamp(y*.6+.6);
      for(let a=0;a<3;a++){const v=unit.attributes.position.array[j*3+a];pos[o+a]=t.p[a]+v*t.size;nor[o+a]=v;col[o+a]=c[a]*shade}
    }
    for(let j=0;j<k;j++)idx[i*k+j]=unit.index.array[j]+i*m
  });
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.setIndex(new T.BufferAttribute(idx,1));
  const mat=new T.MeshLambertMaterial({vertexColors:true});
  mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`
      float shine=pow(max(0.,dot(normal,normalize(vec3(-.45,.58,.68)))),48.),rim=pow(1.-max(0.,normal.z),2.5);
      totalEmissiveRadiance+=vec3(1.,.98,.94)*(shine*1.1+smoothstep(.93,.96,dot(normal,normalize(vec3(.42,-.3,.86))))*.14)+(diffuseColor.rgb*.6+.1)*rim*.55;`)
  };
  mat.customProgramCacheKey=()=>'yard-toys';
  return new T.Mesh(g,mat)
}

function starMesh(){
  const pos=[],pts=[];
  for(let i=0;i<10;i++){const a=i*PI/5,r=i%2?.155:.36;pts.push([sin(a)*r,cos(a)*r,0])}
  const tri=(a,b,c)=>pos.push(...a,...b,...c);
  for(let i=0;i<10;i++){const a=pts[i],b=pts[(i+1)%10];tri([0,0,.12],b,a);tri([0,0,-.12],a,b)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));g.computeVertexNormals();
  return new T.Mesh(g,new T.MeshLambertMaterial({color:0xffc53a,emissive:0xff9d1c,emissiveIntensity:.12}))
}

// Bullfinches: a cherry breast, a black cap, and a round winter belly.
function bullfinch(root,x,y,z,ry,s=1){
  const g=group(root,x,y,z,ry);g.scale.setScalar(s);
  const back=0x7f8a9b,black=0x26262e,red=0xe8513f;
  ball(g,back,0,.075,-.012,.062,.066,.078).rotation.x=-.5;
  ball(g,red,0,.073,.017,.059,.063,.062).rotation.x=-.4;
  ball(g,0xf3efe9,0,.026,-.038,.035,.025,.04);
  ball(g,black,0,.142,.028,.043,.04,.044);
  ball(g,red,0,.121,.045,.04,.03,.034);
  for(const d of [-1,1]){
    ball(g,0x5b6473,d*.052,.075,-.026,.019,.04,.066).rotation.x=-.5;
    ball(g,0xffffff,d*.066,.071,-.02,.007,.012,.028).rotation.x=-.5;
    ball(g,0xffffff,d*.027,.153,.057,.0095);ball(g,0x111016,d*.029,.153,.0605,.0082);
    rod(g,0x7a5a4d,[d*.02,.02,.008],[d*.022,-.012,.014],.004)
  }
  ball(g,0x3a3a42,0,.139,.075,.013,.012,.016);
  const tail=ball(g,black,0,.022,-.108,.022,.01,.062);tail.rotation.x=.62;
}

export function makeGreenery(season){
  const winter=season==='winter',root=new T.Group(),still=group(root);root.name='greenery';
  const shared={uShake:{value:new T.Vector4(0,0,1,0)},uTime:{value:0},uLevel:{value:0},uSpark:{value:0},uAge:{value:9}};
  const names={bark:0x7d5e4b,grey:0x8b7a70,birch:0xf1efe8,ink:0x3a3738,snow:0xffffff,core:0x2f6a2c,coreLight:0x5f8f35,heart:winter?0x1c3f33:0x1c4431,twig:0x8a5f4e,
    stake:0xe2c496,stakeEnd:0xf0dcb4,thuja:winter?0x1f3a2a:0x23452a,tie:0x3f7fb0,gilt:0xe8b64a,wire:winter?0xe9efe6:0x35523f,cone:0x9a6a43};
  const solid={};for(const k in names)solid[k]=mass();
  const leaves=sheet(),ctx={leaves,solid,winter};
  const perches=trees.map((t,i)=>plantTree(t,i,ctx));
  bushes.forEach((b,i)=>plantBush(b,i,ctx));
  thujas.forEach((b,i)=>plantThuja(b,i,ctx));
  // A loose hedge marks the edge of the walk; paths stay open.
  [[-22.9,-30.6],[-23.1,-27.9],[-22.8,-25],[-23.2,-23.2],[-23.3,-15.6],[-23,-13.2],
    [-19.4,-33.1],[-17.2,-33.4],[-12.1,-33],[-9.3,-33.3],[-1.2,-33],[2.2,-33.4],[5.1,-33],[10.4,-33.2],[13.2,-33],
    [16.7,-29.4],[16.9,-25.2],[16.6,-21.6],[16.9,-13.8],[16.7,-11.4],[16.9,-4.2]
  ].forEach(([x,z],i)=>{
    // Beside the end wall the hedge had to go: the walk leads on to the street there.
    if(x>-22||z<-21)plantBush({x,z,h:.85+(i*37%10)*.035},i+40,ctx,true)
  });
  // On the hill they stand as high as the earth is there.
  const wild=(plant,b,...more)=>{const from=[leaves].concat(Object.keys(solid).map(k=>solid[k])).map(q=>[q,q.count()]);plant(b,...more);const h=heightAt(b.x,b.z)-.02;if(h>0)for(const [q,n] of from)q.raise(n,h)};
  wildwood.trees.forEach((t,i)=>wild(plantTree,t,i+20,ctx));// Where nobody walks right past them a lighter model will do.
  wildwood.bushes.forEach((b,i)=>wild(plantBush,b,i+70,ctx,i>4&&!b.neat));
  const tips=plantSpruce(ctx),{lamps,toys}=dressSpruce(ctx,tips);
  for(const k in names)solid[k].into(still,names[k]);
  if(winter){
    // They sit on the rowan by the gazebo, facing the home porch.
    const near=perches[1].sort((a,b)=>cos(a.a)-cos(b.a));
    near.slice(0,2).forEach(({p},i)=>bullfinch(still,p[0],p[1],p[2],[-1.9,-.9][i],[1.1,1][i]))
  }
  bake(still);
  const map=yardAtlas(winter);
  const foliage=new T.Mesh(leaves.geometry(),leafMaterial(map,shared,false));foliage.castShadow=foliage.receiveShadow=true;root.add(foliage);
  const far=new T.Mesh(horizon(winter),leafMaterial(map,shared,true));far.frustumCulled=false;far.renderOrder=1;root.add(far);
  const top={x:spruce.x,y:spruce.h-.3,z:spruce.z};
  let star,swing=0;
  if(winter){
    root.add(toyMesh(toys));
    star=starMesh();star.position.set(top.x,top.y,top.z);root.add(star);
    // Seen edge-on it would be a stick, so it always faces the visitor.
    star.onBeforeRender=(renderer,scene,camera)=>{
      const e=camera.matrixWorld.elements;star.rotation.y=Math.atan2(e[12]-top.x,e[14]-top.z)+swing;star.updateMatrixWorld()
    }
  }
  root.add(lampMesh(lamps,[top.x,top.y,top.z],shared));
  let goal=0,level=0,age=9;
  return {
    root,
    // The bush or tree at x,z trembles for a moment, `r` metres round.
    shake(x,z,r,k=1){shared.uShake.value.set(x,z,r,k)},
    update(dt,t){
      shared.uTime.value=t;shared.uShake.value.w*=Math.exp(-dt*2.6);
      // The light climbs from tier to tier instead of switching.
      level+=max(-dt*2.4,min(dt*1.15,goal-level));shared.uLevel.value=level;
      age+=dt;shared.uAge.value=age;
      const spark=age<2.4?pow(1-age/2.4,1.5):0;shared.uSpark.value=spark;
      if(star){
        const on=clamp((level-2.75)*4);
        star.material.emissiveIntensity=.12+on*(.92+.1*sin(t*2.1)+spark*.5);swing=on*sin(t*.7)*.3+spark*sin(age*9)*.35
      }
    },
    tree:{
      setLights(n){goal=max(0,min(3,n))},
      sparkle(){age=0},
      top
    }
  }
}
