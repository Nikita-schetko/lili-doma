import * as T from 'three';
import {heightAt} from './terrain.js';
import {snowAt} from './ground.js';
import {floorY} from './layout.js';

// What one sees and hears of the hunt, see hunt.js and hunt-help.js: a ring of paw prints round the
// flock (from there he gets one), what the guard looks at, the crumbs, and the small waves of a noise.
// All of it is one flat mesh and one draw call, and only while there is something to show.
const {PI,sin,cos,abs,min,max,hypot,random,floor}=Math,tau=PI*2;
const clamp=x=>x<0?0:x>1?1:x,smooth=x=>{x=clamp(x);return x*x*(3-2*x)};

// ---- One print: a pad and four toes, seen from above, 1 m long, ahead is +z.
const print=[[0,-.16,.30,.25,8],[-.32,.10,.12,.15,6],[-.12,.32,.12,.16,6],[.12,.32,.12,.16,6],[.32,.10,.12,.15,6]];
export function huntParts({season}){
  const winter=season==='winter',root=new T.Group(),most=4200,P=new Float32Array(most*3),C=new Float32Array(most*4),geo=new T.BufferGeometry();
  const position=new T.BufferAttribute(P,3).setUsage(T.DynamicDrawUsage),color=new T.BufferAttribute(C,4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',position);geo.setAttribute('color',color);geo.setDrawRange(0,0);
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));
  mesh.name='HuntMarks';mesh.frustumCulled=false;mesh.renderOrder=4;mesh.visible=false;root.add(mesh);root.name='Hunt';
  // On white ground white says nothing: there the marks are blue and gold.
  const tone=c=>{const q=new T.Color(c);return [q.r,q.g,q.b]},gold=tone(0xffc22e),green=tone(0x57c94f),rest=tone(winter?0x5b86c9:0xfff3cf),lemon=tone(winter?0xffc83a:0xfff0a0),hot=tone(0xff8f3c),wave=tone(winter?0x6f93cf:0xffffff),bread=tone(0xe3a85a),crust=tone(0xb06f2f);
  let n=0,kit=null,seen=0,glow=0,cone=0,spray=0,star=0,told=0;const waves=[];
  const high=(x,z)=>floorY+.022+heightAt(x,z)+(winter?snowAt(x,z):0);
  function vert(x,z,c,a,up=0){if(n>=most)return;const i=n*3,j=n*4;P[i]=x;P[i+1]=high(x,z)+up;P[i+2]=z;C[j]=c[0];C[j+1]=c[1];C[j+2]=c[2];C[j+3]=a;n++}
  const tri=(ax,az,bx,bz,cx,cz,c,a,b=a,d=a,up=0)=>{if(n+3>most)return;vert(ax,az,c,a,up);vert(bx,bz,c,b,up);vert(cx,cz,c,d,up)};
  function oval(x,z,h,ox,oz,rx,rz,m,c,a,s){
    const q=cos(h),w=sin(h),at=(u,v)=>[x+(u*q+v*w)*s,z+(v*q-u*w)*s];
    for(let i=0;i<m;i++){const e=i/m*tau,g=(i+1)/m*tau,p0=at(ox,oz),p1=at(ox+cos(e)*rx,oz+sin(e)*rz),p2=at(ox+cos(g)*rx,oz+sin(g)*rz);tri(p0[0],p0[1],p1[0],p1[1],p2[0],p2[1],c,a,a,a,.004)}
  }
  const paw=(x,z,h,s,c,a)=>{for(const [ox,oz,rx,rz,m] of print)oval(x,z,h,ox,oz,rx,rz,m,c,a,s)};
  // A band between two radii, soft at both edges.
  function band(x,z,r0,r1,c,a,edge=0,m=44){
    for(let i=0;i<m;i++){const e=i/m*tau,g=(i+1)/m*tau,mid=(r0+r1)/2,s0=sin(e),c0=cos(e),s1=sin(g),c1=cos(g);
      for(const [u,v,au,av] of [[r0,mid,edge,a],[mid,r1,a,edge]]){tri(x+s0*u,z+c0*u,x+s0*v,z+c0*v,x+s1*v,z+c1*v,c,au,av,av);tri(x+s0*u,z+c0*u,x+s1*v,z+c1*v,x+s1*u,z+c1*u,c,au,av,au)}}
  }
  function crumb(q){
    // From her hand in a bow, then they lie there and grow fewer.
    const fly=.5,eaten=smooth((q.t-1.6)/5.6);
    for(let i=0;i<13;i++){
      if(i/13<eaten)continue;
      const a=i*2.4,r=.10+.34*Math.sqrt(i/13),u=clamp((q.t-i*.012)/fly),x=q.fx+(q.x+sin(a)*r-q.fx)*u,z=q.fz+(q.z+cos(a)*r-q.fz)*u,up=(1-u)*.9+1.1*u*(1-u),s=.014+.008*(i%3);
      // Small dice of bread: they stand up a little, so that one sees them from low down as well.
      const c=i%3?bread:crust;for(let k=0;k<2;k++){const e=a+k*PI/2,dx=sin(e)*s,dz=cos(e)*s;if(n+6>most)return;const y=high(x,z)+up;
        for(const [f,g] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){const j=n*3,l=n*4;P[j]=x+dx*f;P[j+1]=y+g*s*1.7;P[j+2]=z+dz*f;const v=.82+.18*g;C[l]=c[0]*v;C[l+1]=c[1]*v;C[l+2]=c[2]*v;C[l+3]=1;n++}}
    }
  }
  function update(dt,t,game,walk){
    const h=walk.hunt;n=0;if(!h||!h.beam){mesh.visible=false;return}
    const f=h.on&&h.phase==='creep'?h.flock:null,e=k=>1-Math.exp(-dt*k);
    seen+=((f?1:0)-seen)*e(f?3:9);
    if(f){
      const c=h.spot(f),ok=h.good()&&h.W.mode!=='look';glow+=((ok?1:0)-glow)*e(9);
      const r0=h.near,r1=h.far,mid=(r0+r1)/2,beat=.5+.5*sin(t*8);
      band(c.x,c.z,r0,r1,ok?green:rest,seen*(winter?.24:.22)+glow*(.20+.12*beat));
      const m=16,face=Math.atan2(walk.cat.x-c.x,walk.cat.z-c.z);
      for(let i=0;i<m;i++){
        const a=i/m*tau+.10*sin(i*2.1),x=c.x+sin(a)*(mid+(i%2?.09:-.09)),z=c.z+cos(a)*(mid+(i%2?.09:-.09)),off=abs(Math.atan2(sin(a-face),cos(a-face))),near=smooth(1-off/1.5);
        // Those right before him are the brightest.
        paw(x,z,a+PI,.32+.06*near*glow*beat,gold,seen*(.5+.5*near))
      }
    }else glow=0;
    // The guard: a fan of light where she looks.
    const b=h.beam();cone+=((b?b.k:0)-cone)*e(12);
    if(b&&cone>.02){
      const {half,far}=walk.hunt.cone,m=14,c=b.hot?hot:lemon,a0=(b.hot?.55:.42)*cone;
      for(let i=0;i<m;i++){
        const q=b.yaw-half+2*half*i/m,w=q+2*half/m,u=.22,v=far*.55;
        const at=(a,r)=>[b.x+sin(a)*r,b.z+cos(a)*r],p0=at(q,u),p1=at(w,u),p2=at(q,v),p3=at(w,v),p4=at(q,far),p5=at(w,far);
        tri(...p0,...p2,...p3,c,a0,a0*.62,a0*.62);tri(...p0,...p3,...p1,c,a0,a0*.62,a0);tri(...p2,...p4,...p5,c,a0*.62,0,0);tri(...p2,...p5,...p3,c,a0*.62,0,a0*.62)
      }
    }
    for(let i=waves.length;i--;){const w=waves[i];w.t+=dt;if(w.t>.7){waves.splice(i,1);continue}const r=.2+w.t*2.2;band(w.x,w.z,r,r+.09,wave,.75*(1-w.t/.7),0,26)}
    if(game)for(const q of game.now.crumbs)crumb(q);
    mesh.visible=n>0;if(n){geo.setDrawRange(0,n);position.needsUpdate=color.needsUpdate=true}
    // What flies up behind him, and what goes round in his head.
    if(kit&&dt>0)h.films.forEach((s,a)=>{
      if(s.name==='fly'&&s.v===3&&a.y<.16&&(spray-=dt)<0){spray=.09;kit.burst('puffs',a.x-sin(a.heading)*.15,a.y+.06,a.z-cos(a.heading)*.15,1.1)}
      if(s.name==='fly'&&s.v===4&&(spray-=dt)<0){spray=.55;kit.hearts(a.x,a.y+.7,a.z)}
      if((s.name==='dizzy'||s.name==='swirl'&&s.t>1.4)&&(star-=dt)<0){star=.42;kit.burst('stars',a.x+sin(t*6)*.16,a.y+.62,a.z+cos(t*6)*.16,.5)}
    })
  }
  const ends={proud:'hunt-tada',belly:'oof',dizzy:'dizzy'};
  function event(what,d,k){
    kit=k;const at={x:d.x,z:d.z,y:d.y||0};
    if(what==='start'){told=0}
    else if(what==='look'){if(!d.bot&&told++<2&&k.own()!=='girl'&&k.own()!=='dog')k.say('Замри!',1.1)}
    else if(what==='seen')k.play('gasp',d,.5);
    else if(what==='noise'){waves.push({x:d.x,z:d.z,t:0});k.play(k.winter?'crunch':'grass',d,.55)}
    else if(what==='wait')k.play('hunt-no',d,.6);
    else if(what==='hint'){k.play('hunt-psst',d,.7);k.say(d.near?'Ой, близко! Отползи назад.':d.far?'Ползи, пока они клюют!':'Нажми «Прыг!»',2.2)}
    else if(what==='jingle'){k.play('leash',d,.9);k.say('Тс-с, Лили!',1.4)}
    // Somebody has spoilt it for him.
    else if(what==='spoil'){k.woof();waves.push({x:d.x,z:d.z,t:0})}
    else if(what==='hush'){k.play('hunt-psst',d,.8);k.say('Тс-с! Не спугни!',2)}
    else if(what==='grump'){k.play('hunt-grrr',d,1,{voice:d.n===3?1:0});k.burst('puffs',d.x,.55,d.z,.9);if(d.who===k.own())k.say((d.n===3?'Рыжик':'Винтер')+' обиделся! Помиримся?',3);else if(k.own()===(d.n===3?'red':'cat'))k.say('Мрр-р! Спугнули!',2)}
    else if(what==='huff')k.play('hunt-hmpf',d,.6);
    else if(what==='peace'){k.play('purr',d,.9);k.hearts(d.x,.75,d.z);k.burst('feathers',d.x,.6,d.z,.7);if(d.who===k.own()||k.own()===(d.n===3?'red':'cat'))k.say('Мир!',1.8)}
    else if(what==='drive'){k.play('hunt-wuff',d,.9);waves.push({x:d.x,z:d.z,t:0})}
    else if(what==='crumbs')k.play('hunt-crumbs',{x:d.fx,z:d.fz},.8);
    else if(what==='leapt')k.play('swoop',d,.7);
    else if(what==='fly'){k.play('hunt-lift',d,1);k.play('hunt-coo',d,.8);k.burst('feathers',d.x,.5,d.z,.6);if(!d.bot&&!d.far)told=9}
    else if(what==='hold')k.play('hunt-tug',d,.8);
    else if(what==='bump'){k.play('boing',d,.55);k.burst('puffs',d.x,.05,d.z,1)}
    else if(what==='away'){k.play('flutter',d,1);k.burst('feathers',d.x,.6,d.z,1.2)}
    else if(ends[what]){k.play(ends[what],d,.8);if(what==='proud')k.hearts(d.x,.75,d.z)}
    else if(what==='stare'){k.play('hunt-hm',d,.9)}
    else if(what==='poke'){k.play('hunt-tick',d,.8);k.play('hunt-hm',d,.5)}
    else if(what==='laugh')k.play('hunt-laugh',d,1);
    else if(what==='slide'){k.play('sled-glide',d,.9);k.burst(k.winter?'snow':'leaves',d.x,.1,d.z,.8)}
    else if(what==='swirl'||what==='moult'||what==='flip'){k.play('hunt-lift',d,1);k.burst('feathers',d.x,.55,d.z,what==='moult'?2.4:1.3);if(what==='flip')k.play('boing',d,.6)}
    else if(what==='duck'){k.play('hunt-lift',d,.8);k.burst('feathers',d.x,.9,d.z,.8)}
    else if(what==='wash'){k.play('hunt-lift',d,.7);k.play('hunt-whistle',d,.8)}
    else if(what==='after')k.play('hunt-coo',d,.6)
  }
  return {root,update,event,clear(){n=0;mesh.visible=false;waves.length=0;kit=null},dispose(){geo.dispose();mesh.material.dispose()}}
}

// ---- Sounds, cooked in the kitchen of yard-sounds.js
export const huntGaps={'hunt-lift':.5,'hunt-coo':.5,'hunt-tug':.12,'hunt-hm':.9,'hunt-tick':.8,'hunt-laugh':1.2,'hunt-whistle':1.6,'hunt-psst':1,'hunt-no':.3,'hunt-wuff':.5,'hunt-crumbs':.3,'hunt-tada':.8,'hunt-grrr':1,'hunt-hmpf':1};
const rnd=(a,b)=>a+random()*(b-a);
export const huntRecipes=({tone,puff,throat,chime})=>({
  // «Мрр-р-р!», more offended than angry: up at the end like a question, and a snort after it.
  'hunt-grrr'(t,g,{voice}){const k=voice?1.14:1;throat(t+.12,.8,.34*g,{type:'triangle',pitch:[[0,190*k],[.35,265*k],[.8,215*k],[1,300*k]],mouth:[[0,420],[.3,880],[.75,620],[1,980]],rough:.3,rasp:.25,growl:23,hold:.7,attack:.05,q:1.6,top:1900});throat(t+1.14,.26,.24*g,{type:'triangle',pitch:[[0,280*k],[1,190*k]],mouth:[[0,900],[1,480]],rough:.3,growl:26,hold:.5,attack:.02,top:1700});puff(t+1.8,900,.16,.12*g,{to:420,attack:.02})},
  'hunt-hmpf'(t,g){puff(t,800,.22,.16*g,{to:380,attack:.03});tone(t,240,.2,.07*g,{to:180,type:'triangle',attack:.04})},
  // Two small wings that have to carry a whole cat.
  'hunt-lift'(t,g){for(let i=0;i<15;i++){const v=(1-i*.045)*g;puff(t+i*.085+rnd(0,.008),900+rnd(-90,90),.07,.40*v,{to:420,q:.9,attack:.012});if(i%2)puff(t+i*.085+.02,2300,.04,.06*v,{to:1500,attack:.008})}tone(t,190,1.1,.05*g,{to:330,type:'triangle',attack:.2,trill:12})},
  // «Кру-у-у?!»
  'hunt-coo'(t,g){tone(t,400,.16,.2*g,{to:620,attack:.03,trill:26});tone(t+.17,640,.42,.2*g,{to:470,attack:.05,trill:31});puff(t+.17,620,.4,.05*g,{attack:.1})},
  'hunt-tug'(t,g){tone(t,300,.09,.15*g,{to:460,type:'triangle',attack:.01});puff(t,1100,.07,.14*g,{to:600,attack:.01})},
  // All of them at once, with their heads to one side: «м-м-м?»
  'hunt-hm'(t,g){[0,.09,.17].forEach((d,i)=>tone(t+d,360+i*45,.42,.11*g,{to:520+i*60,attack:.12,trill:20+i*3}));[0,.09].forEach((d,i)=>tone(t+.95+d,380+i*50,.34,.09*g,{to:500+i*60,attack:.1,trill:21}))},
  // A beak on a nose, three times.
  'hunt-tick'(t,g){for(let i=0;i<3;i++){tone(t+.75+i*.57,1450,.03,.15*g,{to:900,attack:.002});puff(t+.75+i*.57,2600,.03,.12*g,{attack:.002})}},
  // Pigeons laugh in short coos that run downstairs.
  'hunt-laugh'(t,g){for(let r=0;r<2;r++)for(let i=0;i<6;i++){const k=(560-i*36)*(1+.06*r);tone(t+r*.86+i*.125,k,.10,.16*g*(1-i*.08),{to:k*.86,attack:.012,trill:24});if(i%2)puff(t+r*.86+i*.125,800,.06,.05*g,{attack:.02})}},
  // It was not me. I am only washing myself here.
  'hunt-whistle'(t,g){[[0,1175,.16],[.2,1319,.16],[.4,1047,.3],[.84,1175,.14],[1.02,1568,.36]].forEach(([d,k,l])=>tone(t+.5+d,k*.97,l,.085*g,{to:k,attack:.03,trill:6}))},
  'hunt-psst'(t,g){puff(t,4200,.16,.12*g,{to:3400,q:.8,attack:.03});puff(t+.22,4400,.26,.13*g,{to:3300,q:.8,attack:.05})},
  'hunt-no'(t,g){tone(t,420,.10,.12*g,{to:360,type:'triangle',attack:.015});tone(t+.13,360,.12,.12*g,{to:300,type:'triangle',attack:.015})},
  // As small as a bark can be.
  'hunt-wuff'(t,g){throat(t,.15,.26*g,{type:'triangle',pitch:[[0,230],[.3,300],[1,190]],mouth:[[0,380],[.3,620],[1,360]],rough:.3,hold:.35,attack:.02,q:1.1,top:1300});puff(t,500,.12,.12*g,{to:260,attack:.02})},
  'hunt-crumbs'(t,g){puff(t,700,.2,.12*g,{to:1500,attack:.08});for(let i=0;i<8;i++){const at=t+.42+i*.026+rnd(0,.02);tone(at,rnd(900,1700),.03,.05*g,{to:700,attack:.003});puff(at,2600,.022,.05*g,{attack:.003})}},
  'hunt-tada'(t,g){[587,740,880,1175].forEach((k,i)=>{chime(t+i*.07,k,.5,.075*g);tone(t+i*.07,k,.2,.035*g,{type:'triangle',attack:.012})})}
});

// ---- Pictures, drawn like those in antic-icons.js: one big shape first, a story second
const ink='#5f3a30',milk='#f3e4cf',mask='#8b7b77',teal='#57bdb2',blue='#a9b6cc',slate='#8393b0',skin='#ffdcc3';
const icon=(id,body)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const shape=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`,flat=(d,fill)=>shape(d,fill,'stroke="none"'),line=(d,w=3,c=ink)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const oval=(x,y,rx,ry,fill,more='stroke="none"')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`,put=(x,y,k,body,a=0)=>`<g transform="translate(${x} ${y})${a?` rotate(${a})`:''} scale(${k})" stroke-width="${Math.round(28/k)/10}">${body}</g>`;
// The face of a cat, its middle at zero, and a pigeon that looks to the right.
const cat=(x,y,k,eyes,a)=>put(x,y,k,shape('M-22 0Q-27-13-25-27-13-25-8-17 0-19 8-17 13-25 25-27 27-13 22 0C32 33-32 33-22 0Z',milk)+flat('M-21-21-14-15-19-9ZM21-21 14-15 19-9ZM-17 3Q-12-9 0-8 12-9 17 3 18 14 0 18-18 14-17 3Z',mask)+eyes+flat('M-5 8H5L0 14Z','#493639'),a);
const wide='<g fill="#83def9" stroke-width="2.6"><circle cx="-10" cy="0" r="8"/><circle cx="10" cy="0" r="8"/></g>'+oval(-9,0,3.4,4.6,'#342630')+oval(11,0,3.4,4.6,'#342630'),shut='<path d="M-15 1Q-10 6-5 1M5 1Q10 6 15 1" fill="none"/>';
const bird=(x,y,k,a=0)=>put(x,y,k,shape('M-24 6C-18-6-6-10 2-6 3-18 9-23 15-23 22-23 25-17 24-12L32-8 24-6C25 8 16 20 0 20-10 20-18 16-22 12L-31 13Z',blue)+shape('M-14 4Q-2-3 8 5 1 15-14 4Z',slate)+flat('M5-8Q12-3 22-6 22 0 18 3 8 3 5-8Z','#2fbd90')+oval(17,-15,3,3.2,'#ff9a3d','stroke-width="1.6"')+line('M-2 20V27M7 19V26',3,'#ef6d5e'),a);
const wings=(x,y,k)=>put(x,y,k,shape('M-6 2C-20-20-36-22-40-14-40-4-26 8-8 10ZM6 2C20-20 36-22 40-14 40-4 26 8 8 10Z',slate)+shape('M-11 0C-12-14-6-20 0-20S12-14 11 0C12 14 6 18 0 18S-12 14-11 0Z',blue)+oval(-4.5,-9,2.4,2.8,'#ff9a3d','stroke-width="1.4"')+oval(4.5,-9,2.4,2.8,'#ff9a3d','stroke-width="1.4"')+flat('M-3-4H3L0 2Z','#4a4652'));
const quill=(x,y,k,a)=>put(x,y,k,shape('M0 26C-10 12-12-10 2-26 12-12 11 10 0 26Z',blue)+line('M0 32V-8M0 12-6 6M0 6 7-2',2.6),a);
const star=(x,y,k)=>put(x,y,k,shape('M0-14 4-5 14-4 6 3 9 13 0 8-9 13-6 3-14-4-4-5Z','#ffd23f'));
const grass=shape('M2 62V54L7 47 12 56 18 49 23 57 29 50 34 57 41 47 46 55 53 48 58 55 62 50V62Z','#5fbf5a');
export const huntIcons=[
  // Her hand from above, and bread falls out of it before a beak.
  icon('hunt-crumbs',shape('M4 4H20L34 11Q44 14 41 20 36 22 30 19L24 18 34 26Q35 31 29 30L16 23 4 20Z',skin)+`<g fill="#e3a85a" stroke-width="2.2">`+[[44,24],[37,31],[49,31],[42,38],[52,40],[46,47],[56,49]].map(([x,y],i)=>`<rect x="${x-3}" y="${y-3}" width="6" height="6" rx="1.6" transform="rotate(${i*27} ${x} ${y})"/>`).join('')+'</g>'+bird(23,45,.62)),
  // Lili from the side with her chest down, and they walk off.
  icon('hunt-drive',put(20,34,.62,shape('M-15-10C-32-12-36 26-17 18L0 4 17 18C36 26 32-12 15-10Z','#6a5c69')+shape('M-19-8Q-26-20-13-20-9-28 0-24 9-28 13-20 26-20 19-8 19 23 0 23T-19-8Z','#d3c9cd')+oval(0,10,12,9,'#f6e9db')+oval(-9,-3,4,4.4,'#342630')+oval(9,-3,4,4.4,'#342630')+oval(0,6,5,3.5,'#342630')+shape('M-5 13Q0 21 5 13Z','#f98083'))+line('M37 26Q40 32 37 38M42 21Q47 31 42 42',3.4,teal)+bird(52,22,.36)+bird(54,45,.36)),
  // He purrs with his eyes shut, a heart over him and a hand under his chin.
  icon('hunt-peace',cat(30,37,.92,shut)+shape('M50 22C36 12 41 2 47 3 50 3.500 51 6 51 8 52 5 54 3 57 4 63 6 61 15 50 22Z','#ff7f96')+shape('M4 61 12 50Q18 46 24 50L34 54Q38 58 33 60L20 62Z',skin)),
  // Eyes as big as plates over the grass: not a whisker moves.
  icon('hunt-freeze',cat(32,33,1,wide)+grass),
  // Two paws hold on to two red legs.
  icon('hunt-hold',wings(32,17,.72)+line('M27 30V41M37 30V41',3.4,'#ef6d5e')+shape('M14 62V46Q14 36 23 36 32 36 32 44 32 36 41 36 50 36 50 46V62Z',milk)+line('M20 38V44M26 37.500V44M38 37.500V44M44 38V44M32 44V56',2.6)),
  // ---- The medals
  icon('hunt-paws',shape('M20 60V44Q9 41 10 30 9 21 18 19 20 10 28 11 31 5 38 10 47 10 47 19 55 23 53 32 53 42 43 45V60Z',milk)+oval(31.5,34,8.500,7,'#ff9fae')+oval(20.5,27,3.6,4.4,'#ff9fae')+oval(28,19.5,3.6,4.6,'#ff9fae')+oval(37,19.5,3.6,4.6,'#ff9fae')+oval(44,27,3.6,4.4,'#ff9fae')+quill(48,42,.62,28)),
  icon('hunt-ghost',shape('M50 40C66 30 62 8 48 6 42 6 42 13 47 14 54 18 52 28 44 34Z',mask)+cat(27,33,.86,shut)+grass+line('M8 10 12 14M18 5 19 10',3,teal)),
  icon('hunt-plane',wings(34,14,.62)+line('M31 25V33M37 25V32',3,'#ef6d5e')+put(30,42,.62,line('M22-12 32-22M12-12 24-20',11)+line('M22-12 32-22M12-12 24-20',6,milk)+line('M-16 8-32 20M-10 14-24 28M-26 2Q-42-2-44-14',9)+line('M-16 8-32 20M-10 14-24 28',5,milk)+line('M-26 2Q-42-2-44-14',4.4,mask)+line('M-14 6 12-10',22)+line('M-14 6 12-10',16,milk))+cat(45,34,.42,wide)+line('M4 34H14M2 44H10M8 54H18',3,teal))
].join('');
