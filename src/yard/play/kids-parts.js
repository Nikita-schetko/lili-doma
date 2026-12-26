import * as T from 'three';
import {texture} from '../../kit.js';
import {floorY} from '../layout.js';
import {heightAt} from '../terrain.js';
import {makeKidsModel} from './kids-model.js';
import {spots,fort,GAV,MEW,HOP,WAVE,HIDE} from './kids.js';

// Children who play in the yard: what one sees and hears of it, its pictures and sounds. Two draw calls
// while they are near and none far away: the three of them with their things (kids-model.js), and one
// mesh of flat pictures: soft shadows, the chalk on the paving, the balloons over their heads.
const {PI,sin,cos,min,max,hypot,round}=Math,tau=PI*2,FAR=44;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const ink='#4a2f47';

// ---- One sheet: four pictures in chalk, twelve balloons, a shadow.
const words=['ГАВ!','МЯУ!','ОЙ!','АЙ!','АГА!','ХА-ХА!','УРА!','ОП!','УФ!','ПРИВЕТ!','МЕНЯ НЕТ','heart'];
const [WOOF,MEOW,OY,AY,AHAA,HAHA,HOORAY,HOPP,PHEW,HELLO,NOBODY,LOVE]=words.map((w,i)=>i);
function sheet(px){
  return texture(px,px,g=>{
    const k=px/512;g.scale(k,k);g.lineCap=g.lineJoin='round';let seed_=5;const rnd=()=>(seed_=(seed_*16807)%2147483647)/2147483647;
    const cell=(x,y,f)=>{g.save();g.beginPath();g.rect(x,y,128,128);g.clip();g.translate(x,y);f();
      // Chalk is dry, it leaves holes.
      g.globalCompositeOperation='destination-out';for(let i=0;i<520;i++){g.globalAlpha=.3+.6*rnd();g.fillRect(rnd()*128,rnd()*128,1+rnd()*2,1+rnd()*1.5)}g.restore()};
    const line=(c,w,f)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();f();g.stroke()};
    cell(0,0,()=>{line('#ffd84f',7,()=>g.arc(64,64,25,0,tau));for(let i=0;i<9;i++){const a=i/9*tau;line('#ffb03f',6,()=>{g.moveTo(64+cos(a)*36,64+sin(a)*36);g.lineTo(64+cos(a)*(50+5*(i%2)),64+sin(a)*(50+5*(i%2)))})}line('#fffdf2',4.5,()=>{g.moveTo(55,58);g.lineTo(55,60);g.moveTo(73,58);g.lineTo(73,60);g.moveTo(52,69);g.quadraticCurveTo(64,82,76,69)})});
    cell(128,0,()=>{line('#ff9fc0',6,()=>{g.moveTo(34,24);g.lineTo(38,52);g.quadraticCurveTo(24,96,64,100);g.quadraticCurveTo(104,96,90,52);g.lineTo(94,24);g.lineTo(76,42);g.quadraticCurveTo(64,38,52,42);g.closePath()});line('#fffdf2',5,()=>{g.moveTo(50,62);g.lineTo(50,65);g.moveTo(78,62);g.lineTo(78,65);g.moveTo(54,80);g.quadraticCurveTo(60,87,64,79);g.quadraticCurveTo(68,87,74,80)});line('#8fd0ff',3.5,()=>{for(const s of [-1,1])for(const d of [-4,5]){g.moveTo(64+s*22,76+d*.4);g.lineTo(64+s*52,72+d*1.6)}})});
    cell(256,0,()=>{line('#7fdc7a',6,()=>{g.moveTo(64,74);g.quadraticCurveTo(58,98,64,118);g.moveTo(62,102);g.quadraticCurveTo(42,90,36,100);g.quadraticCurveTo(50,112,62,104)});for(let i=0;i<6;i++){const a=i/6*tau;line(i%2?'#ff9fc0':'#fffdf2',6,()=>g.arc(64+cos(a)*22,48+sin(a)*22,11,0,tau))}line('#ffd84f',7,()=>g.arc(64,48,7,0,tau))});
    cell(384,0,()=>{line('#fffdf2',6,()=>{g.moveTo(20,64);g.quadraticCurveTo(14,46,26,36);g.moveTo(24,66);g.quadraticCurveTo(50,56,82,62);g.lineTo(82,106);g.moveTo(24,66);g.lineTo(26,106);g.moveTo(40,86);g.lineTo(40,106);g.moveTo(40,86);g.lineTo(70,86);g.lineTo(70,106)});line('#ffb06b',6,()=>{g.arc(94,48,19,0,tau);g.moveTo(80,34);g.quadraticCurveTo(68,38,74,58)});line('#8fd0ff',5,()=>{g.moveTo(98,44);g.lineTo(98,46);g.moveTo(112,50);g.lineTo(113,50);g.moveTo(100,59);g.lineTo(108,58)})});
    words.forEach((w,i)=>{
      const x=i%4*128,y=136+(i>>2)*92,love=w==='heart',c=['#ff8a4c','#4cb8e0','#f0526f','#f0526f','#8a63c4','#ff8a4c','#3fae5a','#4cb8e0','#8a63c4','#3fae5a','#8a63c4','#f0526f'][i];
      g.fillStyle='#fffdf6';g.strokeStyle=ink;g.lineWidth=5;g.beginPath();
      const l=x+7,r=x+121,t=y+7,b=y+62,q=22;g.moveTo(l+q,t);g.lineTo(r-q,t);g.quadraticCurveTo(r,t,r,t+q);g.lineTo(r,b-q);g.quadraticCurveTo(r,b,r-q,b);g.lineTo(x+76,b);g.lineTo(x+60,b+19);g.lineTo(x+52,b);g.lineTo(l+q,b);g.quadraticCurveTo(l,b,l,b-q);g.lineTo(l,t+q);g.quadraticCurveTo(l,t,l+q,t);g.closePath();g.fill();g.stroke();
      if(love){g.fillStyle=c;g.beginPath();g.moveTo(x+64,y+55);g.bezierCurveTo(x+24,y+32,x+44,y+8,x+64,y+25);g.bezierCurveTo(x+84,y+8,x+104,y+32,x+64,y+55);g.fill()}
      else{g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';let s=38;g.font='900 '+s+'px "Trebuchet MS",Verdana,sans-serif';while(g.measureText(w).width>98&&s>12)g.font='900 '+(--s)+'px "Trebuchet MS",Verdana,sans-serif';g.fillText(w,x+64,y+36)}
    });
    const q=g.createRadialGradient(464,464,0,464,464,40);q.addColorStop(0,'rgba(255,255,255,.95)');q.addColorStop(.5,'rgba(255,255,255,.6)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(420,420,88,88)
  })
}

export function kidsParts({season,lightDevice}){
  const winter=season==='winter',root=new T.Group();root.name='Kids';root.visible=false;
  const model=makeKidsModel({season,lightDevice});root.add(model.root);
  // ---- eight flat pictures in one mesh: three shadows, two in chalk, three balloons
  const N=8,pos=new Float32Array(N*12),uv=new Float32Array(N*8),col=new Float32Array(N*16),ids=[];for(let i=0;i<N;i++)ids.push(i*4,i*4+1,i*4+2,i*4+1,i*4+3,i*4+2);
  const geo=new T.BufferGeometry(),live=(n,a,k)=>{const b=new T.BufferAttribute(a,k);b.setUsage(T.DynamicDrawUsage);geo.setAttribute(n,b);return b},P=live('position',pos,3),U=live('uv',uv,2),C=live('color',col,4);geo.setIndex(ids);
  const map=sheet(lightDevice?256:512),flat=new T.Mesh(geo,new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  flat.name='Kids chalk';flat.frustumCulled=false;flat.renderOrder=4;root.add(flat);
  // The shades go with the children, two pictures lie where she draws.
  const where=flat.userData.spots=new Float32Array(30);
  const p=new T.Vector3(),q=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3(),shade=new T.Color(winter?0x3d4a70:0x33402c);
  // A picture lying on the ground (`h`: which way is up in it) or facing the lens.
  function quad(i,x,y,z,ax,ay,az,bx,by,bz,[u0,v0,u1,v1],r,g,b,a){
    let k=i*12;for(const [s,t] of [[-1,1],[1,1],[-1,-1],[1,-1]]){pos[k++]=x+ax*s+bx*t;pos[k++]=y+ay*s+by*t;pos[k++]=z+az*s+bz*t}
    k=i*8;uv[k]=u0;uv[k+1]=v0;uv[k+2]=u1;uv[k+3]=v0;uv[k+4]=u0;uv[k+5]=v1;uv[k+6]=u1;uv[k+7]=v1;
    k=i*16;for(let j=0;j<4;j++){col[k++]=r;col[k++]=g;col[k++]=b;col[k++]=a}
  }
  const none=i=>{pos.fill(0,i*12,i*12+12);col.fill(0,i*16,i*16+16)};
  const box=(x,y,w,h)=>[x/512,1-y/512,(x+w)/512,1-(y+h)/512],round_=box(424,424,80,80),cells=words.map((w,i)=>box(i%4*128,136+(i>>2)*92,128,88));
  const talk=[{cell:0,t:9,len:0},{cell:0,t:9,len:0},{cell:0,t:9,len:0}];
  const speak=(i,cell,len=1.3)=>{const b=talk[i];if(b){b.cell=cell;b.t=0;b.len=len}};
  // The chalk comes from left to right, as she draws it.
  function chalk(i,n,k,a){
    if(n<0||winter||k<=0||a<=0){none(i);return}
    const s=spots[n%4],r=.60,x=s.x+sin(s.h)*.72,z=s.z+cos(s.h)*.72,c=n%4,w=clamp(k),h=s.h+PI,ax=cos(h),az=-sin(h),bx=-sin(h),bz=-cos(h);
    quad(i,x+ax*r*(w-1),floorY+.012+heightAt(x,z),z+az*r*(w-1),ax*r*w,0,az*r*w,bx*r,0,bz*r,[c/4,1,(c+w)/4,.75],1,1,1,.92*a)
  }
  let time=0,shyAt=-9,owed=0,idle=0;
  function update(dt,t,game,walk,camera){
    if(!game||!game.core){root.visible=false;return}
    const {core}=game,a=walk.lead();let near=99;for(const k of core.kids)near=min(near,hypot(k.x-a.x,k.z-a.z));
    root.visible=near<FAR;if(!root.visible)return;time+=dt;owed+=dt;
    // Behind the house or behind one's back it is enough to know where they are.
    // Far off every second picture will do.
    if((model.mesh.userData.hid||near>15)&&++idle%(model.mesh.userData.hid?4:2)){model.where(core);return}
    dt=owed;owed=0;
    model.kid.forEach(q=>{q.lowly=walk.who!=='girl'});
    model.update(min(dt,.1),core.time,core);
    core.kids.forEach((k,i)=>{
      const f=max(0,k.y-floorY),s=(i===2?.24:.29)*(1-min(.4,f)),y=floorY+.009+heightAt(k.x,k.z);
      quad(i,k.x,y,k.z,s,0,0,0,0,-s,round_,shade.r,shade.g,shade.b,.62*(1-min(.6,f)));
      const b=talk[i];b.t+=dt;if(k.shy>.6&&time-shyAt>3){shyAt=time;speak(i,NOBODY,1.8)}
      if(b.t<b.len){
        const m=smooth(b.t/.16)*(1-smooth((b.t-b.len+.2)/.2)),pop=m*(1+.18*sin(PI*min(1,b.t/.3))),d=model.head(i,p).distanceTo(camera.position),w=.29*pop*clamp(d/4.2,.8,2.1);
        side.setFromMatrixColumn(camera.matrixWorld,0);up.setFromMatrixColumn(camera.matrixWorld,1);
        const lift=(i===2?.33:.36)+w*.62;quad(5+i,p.x+side.x*w*.12,p.y+lift,p.z+side.z*w*.12,side.x*w,side.y*w,side.z*w,up.x*w*.69,up.y*w*.69,up.z*w*.69,cells[b.cell],1,1,1,m)
      }else none(5+i)
    });
    const l=core.kids[1];chalk(3,l.arg,l.code===0||l.work>0?l.work:0,1);chalk(4,core.art.old,1,1-clamp(l.work*1.4));
    where.set(model.mesh.userData.spots.subarray(0,18));for(const [i,n] of [[3,l.arg],[4,core.art.old]]){const s=spots[max(0,n)%4],y=heightAt(s.x,s.z);where.set([s.x-1.5,s.x+1.5,y-.1,y+.2,s.z-1.5,s.z+1.5],i*6)}
    P.needsUpdate=U.needsUpdate=C.needsUpdate=true
  }
  function event(what,d,{play,burst,hearts,say,own,winter:cold}){
    const y=(d.y||0)+(d.h||1),v={voice:d.i||0};
    switch(what){
      case 'oy':speak(d.i,OY,.95);play('kids-oy',d,.8,v);break;
      case 'shriek':speak(d.i,AY,1);play('kids-shriek',d,.8,v);break;
      case 'land':play(cold?'crunch':'plop',d,.35);break;
      case 'laugh':speak(d.i,HAHA,1.3);play('kids-laugh',d,.8,v);break;
      case 'heart':hearts(d.x,y+.1,d.z);break;
      case 'purr':play('purr',d,.6);break;
      case 'slurp':play('slurp',d,.6,{voice:1});burst('slobber',d.x,y-.1,d.z,.4);break;
      case 'five':play('clap',d,.9);burst('stars',d.x,y-.2,d.z,.7);break;
      case 'eek':play('kids-eek',d,.7,v);break;
      case 'hooray':speak(d.i,HOORAY,1.3);play('kids-hooray',d,.7,v);break;
      case 'copy':
        if(d.arg===GAV){speak(d.i,WOOF,1.1);play('kids-gav',d,.9)}else if(d.arg===MEW){speak(d.i,MEOW,1.2);play('kids-mew',d,.9)}
        else if(d.arg===HOP){speak(d.i,HOPP,.9);play(cold?'crunch':'plop',d,.5);burst(cold?'snow':'leaves',d.x,.1,d.z,.3)}else{speak(d.i,HELLO,1.4);play('kids-hi',d,.8,v)}
        break;
      case 'aha':speak(d.i,AHAA,1.1);play('kids-aha',d,.8,v);break;
      case 'bell':play('kids-bell',d,.6);break;
      case 'puff':speak(d.i,PHEW,1.2);play('kids-puff',d,.8,v);break;
      case 'crash':burst('snow',d.x,.4,d.z,1.6);play('crunch',d,.9);break;
      case 'done':speak(1,HOORAY,1.6);play('kids-hooray',d,.6,v);burst('stars',d.x,.5,d.z,.7);break;
      case 'caught':speak(d.i,HAHA,1.6);burst('stars',d.x,y,d.z,1);play('kids-shriek',d,.6,v);play('kids-got',d,1,{n:d.n});if(d.n===3)say('Поймали всех! Ура!',2);break;
      case 'tickle':speak(d.i,HAHA,1.2);play('kids-laugh',d,.9,v);if(d.mine)say('Ой, щекотно! Беги!',1.5);break;
      case 'phase':if(d.key==='catch')say('Лови ребят!',1.8);else if(d.key==='swap')say('Теперь водят они! Разбегайся!',2.6);else if(d.key==='bow')play('kids-hooray',d,.8,{voice:0});break;
      case 'grab':play('swoop',d,.6);break;
      case 'booed':if(d.n<3)say(d.n===1?'Бу! Напугали! Ещё двое.':'Бу! Остался ещё один!',2.4);break
    }
  }
  return {root,update,event,clear(){for(const b of talk)b.t=9},model,
    dispose(){model.dispose();geo.dispose();map.dispose();flat.material.dispose()}}
}

// ---- Pictures for the buttons
const icon=(id,body)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const head=(x,y,r,hair,face='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#ffdcc4"/><path d="M${x-r} ${y-1}q0 ${-r-2} ${r} ${-r-1}t${r} ${r+1}q${-r*.5} ${-r*.75} ${-r} ${-r*.6}t${-r} ${r*.6}z" fill="${hair}"/>${face}`;
const eyes=(x,y,d=4)=>`<path d="M${x-d} ${y}v.6M${x+d} ${y}v.6" stroke-width="4"/>`,smile=(x,y,w=5)=>`<path d="M${x-w} ${y}q${w} ${w*1.6} ${w*2} 0z" fill="#c9364f" stroke-width="2.200"/>`;
export const kidsIcons=
  icon('kids-boo',head(36,34,19,'#e0b45c',`${eyes(36,34,7)}<ellipse cx="36" cy="45" rx="5" ry="6.500" fill="#c9364f" stroke-width="2.400"/>`)+'<path d="M12 40c-6-6-5-14 0-18M18 44c-3-4-3-14 1-19" fill="none" stroke="#ff8a4c" stroke-width="5"/><path d="M52 8l-4 7M60 17l-8 3M41 5l-1 6" stroke="#f0526f" stroke-width="4"/>')+
  icon('kids-five','<path d="M18 58V34L11 24c-3-5 3-8 6-4l5 6V10c0-5 7-5 7 0v12V7c0-5 7-5 7 0v15V9c0-5 7-5 7 0v16-10c0-5 7-5 7 0v24c0 9-5 13-7 19z" fill="#ffdcc4"/><path d="M55 8l5-5M57 18h6" stroke="#ffb52e" stroke-width="4"/>')+
  icon('kids-lick',head(26,28,18,'#5d3b29',`<path d="M16 28q4-4 8 0M30 28q4-4 8 0" fill="none"/>${smile(26,35)}`)+'<path d="M62 44c-10 0-18-4-22-10 0 10 4 20 16 22" fill="#ff7f93"/><path d="M44 12c5 5 5 8 2 10s-7-1-2-10z" fill="#8fd0ff" stroke-width="2.400"/>')+
  icon('kids-rub','<path d="M10 58V30l-2-14 11 7h14l11-7-2 14v28z" fill="#9b8f8a"/><path d="M17 33q4-4 8 0M29 33q4-4 8 0M23 41l3 2 3-2" fill="none"/><path d="M50 44c-8-5-5-12 0-8 5-4 8 3 0 8zM54 24c-6-4-4-9 0-6 4-3 6 2 0 6z" fill="#f0526f" stroke-width="2.400"/>')+
  icon('kids-heart','<path d="M32 56C2 38 10 8 32 22 54 8 62 38 32 56z" fill="#ff7f9c"/><path d="M20 30q3-3 6 0M38 30q3-3 6 0M24 38q8 8 16 0" fill="none"/>')+
  icon('kids-tag',head(42,16,10,'#e0b45c')+'<path d="M38 27l-10 6-9-4M38 27l12 9 8-5M38 27l-3 15 10 6-2 11M35 42l-9 7-12-2" fill="none" stroke-width="7"/><path d="M38 27l-10 6-9-4M38 27l12 9 8-5M38 27l-3 15 10 6-2 11M35 42l-9 7-12-2" fill="none" stroke="#ffd044" stroke-width="3.400"/><path d="M4 22h9M2 33h8M5 57h7" stroke="#4cb8e0" stroke-width="4"/>')+
  icon('kids-grab','<path d="M6 40c8-2 12-8 20-10l10-6c4-2 6 3 3 5l-7 5 20-3c5 0 5 6 0 6l-12 2 14 1c5 1 4 7-1 6l-14-1 9 4c4 2 1 7-3 5l-14-5c-10 6-16 6-25 4z" fill="#ffdcc4"/><path d="M44 8l2 8M55 11l-4 7M33 10l4 6" stroke="#ffb52e" stroke-width="4"/>')+
  icon('kids-free','<path d="M38 8c10 0 16 7 14 16l-6 12 10 8-8 4-10-8-12 4-14 12-6-6 12-14c0-14 8-28 20-28z" fill="#ffd044"/><circle cx="41" cy="20" r="3.500" fill="#fff"/><path d="M4 18h14M2 30h10M8 8h12" stroke="#4cb8e0" stroke-width="4"/>')+
  icon('kids-laugh',head(32,33,23,'#5d3b29',`<path d="M18 32q5-6 10 0M36 32q5-6 10 0" fill="none"/><path d="M20 40q12 20 24 0z" fill="#c9364f"/>`)+'<path d="M8 38c-5 6-3 10 0 10s5-4 0-10zM56 38c-5 6-3 10 0 10s5-4 0-10z" fill="#8fd0ff" stroke-width="2.400"/>');

// ---- What they sound like: three voices, high and soft. Nobody shrieks for real.
export const kidsGaps={'kids-oy':.25,'kids-shriek':.3,'kids-laugh':.35,'kids-eek':.4,'kids-hooray':.4,'kids-gav':.3,'kids-mew':.4,'kids-hi':.5,'kids-aha':.5,'kids-bell':1,'kids-puff':.5,'kids-got':.2};
export const kidsRecipes=({tone,puff,throat,chime})=>{
  const high=[1,1.16,1.36],ha=(t,g,k,n)=>{for(let i=0;i<n;i++){const a=t+i*.135,f=(430-22*i+(i%2?26:0))*k;throat(a,.11,.30*g*(1-.07*i),{type:'triangle',pitch:[[0,f*1.08],[1,f*.84]],mouth:[[0,900],[.5,1150],[1,760]],rough:.16,hold:.3,attack:.012,q:1.5,top:3600})}};
  const call=(t,d,g,k,pitch,mouth,more)=>throat(t,d,g,Object.assign({type:'triangle',pitch:pitch.map(([a,f])=>[a,f*k]),mouth,rough:.08,hold:.6,attack:.02,q:1.4,top:3400},more));
  return {
    'kids-oy'(t,g,{voice:v=0}){call(t,.30,.38*g,high[v],[[0,420],[.3,560],[1,390]],[[0,560],[.45,620],[1,1500]])},
    'kids-shriek'(t,g,{voice:v=0}){call(t,.42,.30*g,high[v],[[0,520],[.35,800],[1,560]],[[0,900],[.6,1100],[1,1500]])},
    'kids-laugh'(t,g,{voice:v=0}){ha(t,g,high[v],6+v%2)},
    'kids-eek'(t,g,{voice:v=0}){call(t,.34,.24*g,high[v],[[0,600],[.5,820],[1,700]],[[0,520],[1,560]])},
    'kids-hooray'(t,g,{voice:v=0}){call(t,.20,.28*g,high[v],[[0,430],[1,470]],[[0,420],[1,460]]);call(t+.19,.50,.36*g,high[v],[[0,500],[.35,660],[1,520]],[[0,820],[.5,1100],[1,900]])},
    // «Гав!» of somebody who is four, twice, in all earnest.
    'kids-gav'(t,g){for(const d of [0,.27])call(t+d,.19,.42*g,1.3,[[0,340],[.3,520],[1,330]],[[0,480],[.35,1150],[1,560]],{rough:.22,attack:.01})},
    'kids-mew'(t,g){call(t,.62,.34*g,1.36,[[0,430],[.35,610],[1,400]],[[0,430],[.4,1250],[1,500]],{sway:9})},
    'kids-hi'(t,g,{voice:v=0}){call(t,.16,.26*g,high[v],[[0,420],[1,430]],[[0,480],[1,520]]);call(t+.16,.38,.34*g,high[v],[[0,520],[.4,600],[1,420]],[[0,1300],[1,900]])},
    'kids-aha'(t,g,{voice:v=0}){call(t,.15,.30*g,high[v],[[0,400],[1,420]],[[0,900],[1,900]]);call(t+.19,.42,.38*g,high[v],[[0,470],[.4,640],[1,430]],[[0,850],[.5,1100],[1,820]])},
    'kids-bell'(t,g){for(const d of [0,.13,.36,.49]){chime(t+d,1976,.35,.10*g);chime(t+d,2637,.25,.05*g)}},
    'kids-puff'(t,g,{voice:v=0}){for(let i=0;i<4;i++)puff(t+i*.30,i%2?900:1500,.22,(.22-.03*i)*g,{to:i%2?560:1100,q:.9,attack:.05})},
    'kids-got'(t,g,{n=1}){[523,659,784].slice(0,n).forEach((k,i)=>chime(t+i*.09,k*2,.4,.12*g))}
  }
};
