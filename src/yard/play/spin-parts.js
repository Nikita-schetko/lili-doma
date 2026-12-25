import * as T from 'three';
import {group,bake} from '../../kit.js';
import {carousel} from '../furniture.js';
import {hub,pace} from './spin-films.js';

// The carousel: what one sees and hears of it. The disc with its chairs is one mesh. When it gets wild
// a second one appears: the colours run into rings, and streaks of wind go round with it. Five stars stand
// over the pole while I sit there and it is fast. The rules are in spin.js.
const {PI,sin,cos,min,max,hypot,random,round,exp,abs}=Math,tau=PI*2;
const smooth=(a,b,x)=>{const k=min(1,max(0,(x-a)/(b-a)));return k*k*(3-2*k)};

// Rings on the disc and round the chairs, streaks outside. Colours with their own strength: r, g, b, a.
function blur(){
  const pos=[],col=[],idx=[],c=new T.Color(),v=(x,y,z,k,a)=>{pos.push(x,y,z);col.push(k.r,k.g,k.b,a);return pos.length/3-1};
  const n=40,band=(r0,y0,r1,y1,hex,a0,a1,from=0,to=tau)=>{
    c.set(hex);let p=0,q=0;
    for(let i=0;i<=n;i++){const u=i/n,w=from+(to-from)*u,fade=to-from<6?sin(PI*u):1,s=v(cos(w)*r0,y0,-sin(w)*r0,c,a0*fade),t=v(cos(w)*r1,y1,-sin(w)*r1,c,a1*fade);if(i)idx.push(p,s,q,q,s,t);p=s;q=t}
  };
  [[.05,.22,0xffd34d],[.22,.38,0xff8fb4],[.38,.54,0x6fd0ea],[.54,.68,0xffa14d],[.68,.80,0xef5148]].forEach(([a,b,hex])=>band(a,.185,b,.185,hex,.95,.95));
  // The backs of the chairs: orange and blue make a soft hoop.
  band(.605,.42,.605,.60,0xffa14d,.42,.30);band(.735,.64,.735,.69,0xef5148,.6,.6);
  for(const [r,y,h,a,b,k] of [[1.02,.30,.05,0,2.2,.7],[1.12,.55,.035,2.0,4.3,.6],[.98,.80,.045,4.0,6.0,.65],[1.20,.16,.03,1.2,3.0,.5],[1.08,.98,.03,5.2,7.4,.5]])band(r,y-h,r,y+h,0xffffff,k,k,a,b);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,4));g.setIndex(idx);return g
}
export const starShape=()=>{const s=new T.Shape(Array.from({length:10},(_,i)=>{const a=i/10*tau+PI/2,r=i%2?.05:.10;return new T.Vector2(cos(a)*r,sin(a)*r)}));return new T.ShapeGeometry(s)};

export function spinParts({season='summer'}){
  const winter=season==='winter',root=new T.Group();root.name='Spin';
  const ride=group(root,hub.x,0,hub.z);carousel(ride,null,winter);const body=bake(ride);body.name='Carousel';
  const fast=new T.Mesh(blur(),new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,opacity:0}));fast.material.forceSinglePass=true;fast.position.set(hub.x,0,hub.z);fast.visible=false;fast.renderOrder=3;fast.name='CarouselBlur';if(winter)fast.material.color.set(0xdfe6f2);root.add(fast);
  const N=5,stars=new T.InstancedMesh(starShape(),new T.MeshBasicMaterial({side:T.DoubleSide,fog:false,transparent:true,depthTest:false}),N);stars.material.forceSinglePass=true;stars.name='CarouselStars';stars.frustumCulled=false;stars.visible=false;stars.renderOrder=6;for(let i=0;i<N;i++)stars.setColorAt(i,new T.Color(1,1,1));root.add(stars);
  const M=new T.Matrix4(),Q=new T.Quaternion(),P=new T.Vector3(),S=new T.Vector3(),R=new T.Vector3(),turn=new T.Quaternion(),Z=new T.Vector3(0,0,1),gold=new T.Color(0xffc62e),dull=new T.Color(0x8d97ab),pop=[9,9,9,9,9];let shown=0,told=0,jolly=0;
  function update(dt,t,game,walk,camera){
    if(!game||!game.disc)return;const d=game.disc;ride.rotation.y=d.a%tau;
    // A little out of balance when it is wild.
    const k=smooth(pace.wild,pace.mad,d.w);ride.rotation.x=.022*k*sin(t*17);ride.rotation.z=.022*k*cos(t*15);
    fast.visible=d.whirl>.02;if(fast.visible){fast.material.opacity=.92*d.whirl;fast.rotation.y=(d.a*1.7)%tau}
    const on=(game.my.on==='ride'||game.my.on==='push')&&(d.w>2.4||d.lit>.05);jolly=max(0,jolly-dt);
    shown+=((on||jolly>0?1:0)-shown)*(1-exp(-dt*5));stars.visible=shown>.02;if(!stars.visible)return;
    // In a bow over the pole, always towards the lens.
    R.set(1,0,0).applyQuaternion(camera.quaternion);
    for(let i=0;i<N;i++){
      const u=i-(N-1)/2,part=jolly>0?1:min(1,max(0,d.lit-i)),full=part>=1;pop[i]=full?pop[i]+dt:0;const s=shown*(.85+.45*part+.7*(full?exp(-pop[i]*5)*cos(pop[i]*13):0)+(jolly>0?.25*sin(t*11+i):0));
      Q.copy(camera.quaternion).multiply(turn.setFromAxisAngle(Z,-.10*u+(full?.12*sin(t*4+i):0)));P.set(hub.x+R.x*u*.27,1.66-.035*u*u,hub.z+R.z*u*.27);stars.setMatrixAt(i,M.compose(P,Q,S.set(s,s,s)));stars.setColorAt(i,tint.copy(dull).lerp(gold,part))
    }
    stars.instanceMatrix.needsUpdate=stars.instanceColor.needsUpdate=true
  }
  const tint=new T.Color(),voices={girl:0,dog:1,cat:2,red:3};
  function event(what,d,k){
    const {x=hub.x,y=.6,z=hub.z,who}=d,own=!!who&&who===k.own(),v=voices[who]||0;
    switch(what){
      case 'hop':k.play('hup',d,.4);break;
      case 'grab':case 'sit':k.play('swing-sit',d,.7);if(own&&!told){told=1;k.say('Жми, когда попадёшь в зелёное!',3)}break;
      case 'push':k.play('spin-push',d,.8*(.6+.4*d.q),{n:min(9,round(d.w*1.7)),k:d.q});if(d.w<3)k.burst(winter?'snow':'puffs',x,.08,z,.45*d.q);break;
      case 'miss':k.play('spin-miss',d,.8);k.burst('puffs',x,.08,z,.7);if(who==='girl')k.play('giggle',d,.35,{voice:0});break;
      case 'round':k.play('spin-round',d,.25+.12*min(4,d.w),{n:d.w});break;
      case 'level':if(d.n===1)k.play('giggle',d,.8,{voice:v});else k.play('sled-whee',d,.9,{voice:v,n:1});if(d.n===2&&told<2){told=2;k.say('Держись!',1.6)}break;
      case 'slip':k.play('gasp',d,.6);break;
      case 'star':k.play('spin-star',d,.9,{n:d.n});break;
      case 'space':jolly=2.6;k.play('spin-space',d,1);k.hearts(x,y+.8,z);k.burst('stars',hub.x,1.5,hub.z,1.4);k.say('Космонавт!',2.4);break;
      case 'off':k.play('whoosh',d,.7);break;
      case 'brake':k.play('sled-skid',d,.45);k.burst('puffs',x,.06,z,.7);break;
      case 'cheer':k.play('giggle',d,.5,{voice:v});break;
      case 'woozy':k.play('sled-dizzy',d,.8);if(own)k.say('Ой, всё кружится!',1.8);break;
      case 'bonk':k.play('swing-bonk',d,.9);k.play('oof',d,.5);k.burst('stars',x,y+.35,z,1);if(d.me)k.say('Бум!',1.2);break;
      case 'film':film(d,k,x,y,z,v,winter)
    }
  }
  return {root,update,event,clear(){stars.visible=fast.visible=false;shown=jolly=0},dispose(){for(const m of [body,fast,stars]){m.geometry.dispose();if(m!==body)m.material.dispose()}}}
}
// The noises on the way down, for the carousel and for the machine.
export function film(d,k,x,y,z,v,winter){
  const dusty=g=>{k.burst(winter?'snow':'puffs',x,.12,z,g);if(!winter&&g>.8)k.burst('leaves',x,.15,z,.5)};
  switch(d.cue){
    case 'whee':k.play('sled-whee',d,.8,{voice:v,n:1});break;
    case 'aaa':k.play('sled-whee',d,1,{voice:v});break;
    case 'step':k.play('thump',d,.4);break;
    case 'land':k.play('slide-flump',d,.6);dusty(.9);break;
    case 'hooray':k.play('swing-hooray',d,.7);break;
    case 'roll':k.play('slide-roll',d,.9);dusty(1);break;
    case 'dizzy':k.play('sled-dizzy',d,.8);break;
    case 'skid':k.play('sled-skid',d,.8);dusty(1);break;
    case 'glide':k.play('sled-glide',d,.7);dusty(.7);break;
    case 'blink':k.play('slide-blink',d,.7);break;
    case 'laugh':k.play('giggle',d,.9,{voice:v});break
  }
}

// ---- Sounds, cooked in the kitchen of yard-sounds.js, soft and short
export const spinGaps={'spin-push':.12,'spin-miss':.4,'spin-round':.3,'spin-star':.3,'spin-space':2};
export const spinRecipes=({tone,puff,chime,spring})=>{
  const up=n=>261.63*Math.pow(2,n/12),scale=[0,2,4,7,9,12,14,16,19,21];
  return {
    // A foot on the ground, air, and a note that climbs with the speed.
    'spin-push'(t,g,{n=0,k=1}){puff(t,380+90*n,.30,.22*g,{to:1200+160*n,q:.7,attack:.05});tone(t,150,.07,.16*g,{to:90,attack:.004});if(k>.8)chime(t+.05,up(scale[n]+12),.42,.075*g)},
    'spin-miss'(t,g){puff(t,1900,.26,.16*g,{to:600,q:1.6,attack:.01});spring(t+.05,300,210,.4,.11*g,{fast:15,slow:7,deep:.2})},
    // The old bearing sings once in every turn.
    'spin-round'(t,g,{n=1}){const k=1+.12*n;tone(t,470*k,.22,.035*g,{to:590*k,type:'triangle',attack:.07,trill:17});puff(t,500*k,.4,.09*g,{to:900*k,q:.6,attack:.14})},
    'spin-star'(t,g,{n=1}){const k=[0,4,7,12,16][min(4,max(0,n-1))];chime(t,up(k+12),.6,.10*g);chime(t+.07,up(k+19),.5,.06*g)},
    'spin-space'(t,g){[0,4,7,12,16,19,24].forEach((n,i)=>{chime(t+i*.08,up(n+12),.8,.075*g);tone(t+i*.08,up(n),.26,.04*g,{type:'triangle',attack:.012})});for(const n of [0,7,16])tone(t+.6,up(n),1,.045*g,{type:'triangle',attack:.05})}
  }
};

// ---- Pictures
const ink='#5f3a30',teal='#19b5c4',sun='#ffc62e',skin='#ffdcc3',hair='#94724d',red='#ef5148',grey='#8b8f98',pink='#ff8fb4';
export const icon=(id,b)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${b}</g></symbol>`;
export const shape=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`,line=(d,w,c=ink)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`,at=(x,y,k,b,turn=0)=>`<g transform="translate(${x} ${y})${turn?` rotate(${turn})`:''} scale(${k})">${b}</g>`;
export const face=(mood='')=>shape('M-11-1C-12-13-6-17 0-17S12-13 11-1C11 5-11 5-11-1Z',hair)+shape('M-8-3C-8-11-4-12 0-12S8-11 8-3C8 3 4 6 0 6S-8 3-8-3Z',skin)+(mood==='shut'?line('M-6-4-3-3-6-2M6-4 3-3 6-2',2.2):line('M-4-4V-3M4-4V-3',2.800))+shape('M-3.500 0Q0 5 3.500 0Z','#e8717a','stroke-width="1.6"')+(mood==='red'?`<g stroke="none" fill="#ff7d7d"><circle cx="-6" cy="0" r="2.400"/><circle cx="6" cy="0" r="2.400"/></g>`:'');
const child=shape('M-7 13C-8 4-4 1 0 1S8 4 7 13Z',pink)+at(0,-4,.86,face());
const disc=`<ellipse cx="32" cy="46" rx="28" ry="10" fill="#4aa3dd"/><ellipse cx="32" cy="42.500" rx="28" ry="10" fill="${sun}"/>`+shape('M32 42.500 13 35.200A28 10 0 0 1 32 32.500Z',red)+shape('M32 42.500 51 49.800A28 10 0 0 1 32 52.500Z',red)+shape('M32 42.500 60 42.500A28 10 0 0 0 51 35.200Z','#fff3d6')+shape('M32 42.500 4 42.500A28 10 0 0 0 13 49.800Z','#fff3d6');
const pole=line('M32 42V22',5)+line('M32 42V22',2.200,grey)+`<ellipse cx="32" cy="22" rx="8" ry="3" fill="${sun}"/>`;
const round1=line('M6 16Q32-2 58 16M58 16 57 6M58 16 48 15',4,teal);
const star=(x,y,k)=>at(x,y,k,shape('M0-14 4-5 14-4 6 3 9 13 0 8-9 13-6 3-14-4-4-5Z','#ffd23f'));
export const spinIcons=
  icon('spin-ride',round1+disc+pole+at(14,30,.80,child)+at(50,30,.80,child))+
  // She runs beside it and pushes.
  icon('spin-push',`<g transform="translate(18 2) scale(.80)">${disc}${pole}</g>`+line('M24 34 38 30',5,pink)+at(15,33,1.02,child)+line('M12 47 6 58M19 47 25 57',5)+line('M4 24H-1M5 32H0',3,teal)+line('M34 12Q48 4 60 14M60 14 60 6M60 14 52 13',3.500,teal))+
  // One foot against the ground.
  icon('spin-foot',line('M4 57H60',3.500)+at(35,31,.94,shape('M-8-28H6L8-4 22 2Q27 4 26 12H-9Z',red)+line('M-8 7H26',3.500,'#fff')+line('M6-12 1-10M7-6 2-4',2.600,'#fff'))+line('M22 49Q12 48 7 38M7 38 4 46M7 38 14 41',3.800,teal))+
  // For the scale: the disc from above.
  icon('spin-disc',`<circle cx="32" cy="32" r="25" fill="${sun}"/>`+shape('M32 32V7A25 25 0 0 1 57 32ZM32 32V57A25 25 0 0 1 7 32Z',red)+`<circle cx="32" cy="32" r="6" fill="#fff3d6"/>`)+
  // A helmet, and all the stars.
  icon('spin-space',star(10,14,.55)+star(54,14,.55)+star(8,46,.42)+star(57,45,.42)+`<circle cx="32" cy="32" r="21" fill="#eaf4ff"/>`+shape('M16 34C16 22 24 18 32 18S48 22 48 34 40 46 32 46 16 42 16 34Z','#8fd8ea')+at(32,36,.92,face())+line('M20 26Q23 21 28 20',2.800,'#fff')+shape('M18 53H46L48 61H16Z','#eaf4ff')+`<circle cx="32" cy="57" r="2.500" fill="${red}"/>`);
