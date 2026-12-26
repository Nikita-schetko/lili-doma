import * as T from 'three';
import {group,bake} from '../../kit.js';
import {carousel} from '../furniture.js';
import {hub,pace} from './spin-films.js';

// The carousel: what one sees and hears of it. The disc with its chairs is one mesh. When it gets wild
// a second one appears: the colours run into rings, and streaks of wind go round with it. The stars hang in bows over the
// pole, one for each wild turn; saved they rain into the pocket of the one who has braked, lost they are scattered over
// the ground. The first time a drawn hand shows the circles. The rules are in spin.js.
const {PI,sin,cos,min,max,hypot,random,round,exp,abs,floor}=Math,tau=PI*2;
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
  // `row` stars to a bow, the next bow above it. The rest of the mesh are those on their way.
  const row=8,most=32,N=most*2,stars=new T.InstancedMesh(starShape(),new T.MeshBasicMaterial({side:T.DoubleSide,fog:false,transparent:true,depthTest:false}),N);stars.material.forceSinglePass=true;stars.name='CarouselStars';stars.frustumCulled=false;stars.visible=false;stars.renderOrder=6;for(let i=0;i<N;i++)stars.setColorAt(i,new T.Color(1,1,1));root.add(stars);
  const M=new T.Matrix4(),Q=new T.Quaternion(),P=new T.Vector3(),S=new T.Vector3(),W=new T.Vector3(),turn=new T.Quaternion(),Z=new T.Vector3(0,0,1),gold=new T.Color(0xffc62e),dull=new T.Color(0xa7b2c6),tint=new T.Color(),pop=[],loose=[];
  let shown=0,told=0,jolly=0,smoke=0,bell=0,tools=null,right={x:1,z:0};
  // Where star `i` of `n` hangs.
  function spotOf(i,n){const r=floor(i/row),k=min(row,n-r*row),u=i-r*row-(k-1)/2;P.set(hub.x+right.x*u*.29,1.86+r*.27-.024*u*u,hub.z+right.z*u*.29);return -.09*u}
  function draw(j,x,y,z,s,a,c,camera){Q.copy(camera.quaternion).multiply(turn.setFromAxisAngle(Z,a));stars.setMatrixAt(j,M.compose(P.set(x,y,z),Q,S.set(s,s,s)));stars.setColorAt(j,c)}
  function update(dt,t,game,walk,camera){
    if(!game||!game.disc)return;const d=game.disc,my=game.my;ride.rotation.y=d.a%tau;
    // A little out of balance when it is wild.
    const k=smooth(pace.wild,pace.mad,d.w);ride.rotation.x=.022*k*sin(t*17);ride.rotation.z=.022*k*cos(t*15);
    fast.visible=d.whirl>.02;if(fast.visible){fast.material.opacity=.92*d.whirl;fast.rotation.y=(d.a*1.7)%tau}
    pointer(t,game,camera);
    // Dust and sparks from under every shoe as long as somebody brakes.
    if(tools&&d.brake>0&&d.w>.5&&(smoke-=dt)<0){
      smoke=.09;for(const h in game.on){const q=game.on[h],b=game.body(h);if(!b||q.stage!=='on'||q.stop<.4||random()<.35)continue;const e=hypot(b.x-hub.x,b.z-hub.z)||1,f=1.0/e;tools.burst(winter?'snow':'puffs',hub.x+(b.x-hub.x)*f,.07,hub.z+(b.z-hub.z)*f,.95);if(d.w>2)tools.burst('stars',hub.x+(b.x-hub.x)*f,.10,hub.z+(b.z-hub.z)*f,.22)}
    }
    // ---- The stars
    jolly=max(0,jolly-dt);W.set(1,0,0).applyQuaternion(camera.quaternion);right={x:W.x,z:W.z};
    const mine=my.on==='ride'||my.on==='push',me=my.on==='fly'?walk.lead():null,near=mine||d.near<14,next=mine&&d.w>pace.wild&&d.n<most,n=min(most,d.n),all=n+(next?1:0);let j=0;
    shown+=((near&&all?1:0)-shown)*(1-exp(-dt*7));
    if(near)for(let i=0;i<all;i++){
      const full=i<n;pop[i]=full?(pop[i]||0)+dt:0;
      const a=spotOf(i,all)+(full?.12*sin(t*4+i):0),s=full?1.32+.8*exp(-pop[i]*5)*cos(pop[i]*13)+.12*sin(t*5+i*.8):.35+.75*d.part;
      draw(j++,P.x,P.y+(full?.02*sin(t*6+i):0),P.z,s*max(.2,shown),a,full?gold:tint.copy(dull).lerp(gold,.55*d.part*d.part),camera)
    }
    for(let i=n;i<pop.length;i++)pop[i]=0;
    for(let i=loose.length;i--;){
      const q=loose[i];q.t+=dt;if(q.t<0){draw(j++,q.x,q.y,q.z,1.32,0,gold,camera);continue}
      if(q.to){
        // Up a little, then into the pocket, one after the other.
        const b=game.body(q.to),u=min(1,q.t/.5);if(!b||u>=1){loose.splice(i,1);if(b&&tools){tools.play('spin-coin',{x:b.x,y:b.y+.5,z:b.z},.7,{n:bell++});tools.burst('stars',b.x,b.y+(q.to==='girl'?.82:.42),b.z,.25)}continue}
        const e=u*u,x=q.x+(b.x-q.x)*e,z=q.z+(b.z-q.z)*e,y=q.y+(b.y+(q.to==='girl'?.75:.38)-q.y)*e+.35*sin(PI*u);draw(j++,x,y,z,1.32-.65*u,u*4,gold,camera)
      }else{
        q.v-=6.5*dt;q.x+=q.vx*dt;q.z+=q.vz*dt;q.y+=q.v*dt;if(q.y<.10){q.y=.10;q.v=abs(q.v)*.42;q.vx*=.6;q.vz*=.6}q.a+=q.spin*dt*(q.y>.12?1:.2);
        if(q.t>2.6){loose.splice(i,1);continue}let s=1.25*(q.t<1.7?1:max(0,1-(q.t-1.7)/.9));
        // Never over the face of whoever flies there.
        if(me){const u=(q.x-me.x)*right.x+(q.z-me.z)*right.z,h=q.y-me.y-(me===walk.girl?1.1:.5);s*=.25+.75*smooth(.30,.70,hypot(u,h*.8))}
        draw(j++,q.x,q.y,q.z,s,q.a,gold,camera)
      }
    }
    stars.count=j;stars.visible=j>0;if(j){stars.instanceMatrix.needsUpdate=stars.instanceColor.needsUpdate=true}
  }
  // The string comes off: to somebody, or everywhere.
  function off(n,to){
    n=min(most,n);bell=0;for(let i=0;i<n&&loose.length<most;i++){
      spotOf(i,n);const w=random()*tau,v=.9+1.7*random();
      loose.push(to?{x:P.x,y:P.y,z:P.z,t:-.07*i,to}:{x:P.x,y:P.y,z:P.z,t:0,a:0,vx:cos(w)*v,vz:sin(w)*v,v:1+1.6*random(),spin:(random()-.5)*14})
    }
  }
  // ---- The first time: a hand that draws circles on the picture, with the arrow of its way.
  let hand=null,paw=null,seen=0;
  function pointer(t,game,camera){
    const want=!!game.hint&&game.hint();seen+=((want?1:0)-seen)*.12;if(!want&&seen<.03){if(hand&&!hand.hidden)hand.hidden=true;return}
    // The first one in the row: words and buttons lie over it.
    if(!hand){hand=document.createElement('div');hand.id='spin-hand';hand.setAttribute('aria-hidden','true');hand.style.cssText='position:absolute;left:0;top:0;width:300px;height:220px;margin:-110px 0 0 -150px;pointer-events:none;z-index:0';hand.innerHTML=pointing;const hud=document.getElementById('hud')||document.body;hud.insertBefore(hand,hud.firstChild);paw=hand.querySelector('.paw')}
    hand.hidden=false;W.set(hub.x,.36,hub.z).project(camera);const w=innerWidth,h=innerHeight,k=min(1.5,max(.72,min(w,h)/560)),a=t*3.6;
    hand.style.opacity=seen.toFixed(2);hand.style.transform='translate('+((W.x+1)/2*w).toFixed(1)+'px,'+((1-W.y)/2*h).toFixed(1)+'px) scale('+k.toFixed(3)+')';
    paw.setAttribute('transform','translate('+(150+104*cos(a)).toFixed(1)+' '+(104+66*sin(a)).toFixed(1)+')')
  }
  const voices={girl:0,dog:1,cat:2,red:3};
  function event(what,d,k){
    tools=k;const {x=hub.x,y=.6,z=hub.z,who}=d,own=!!who&&who===k.own(),v=voices[who]||0;
    switch(what){
      case 'hop':k.play('hup',d,.4);break;
      case 'grab':case 'sit':k.play('swing-sit',d,.7);if(own&&!told){told=1;k.say('Крути пальцем по кругу!',3)}break;
      case 'push':k.play('spin-push',d,.8*(.6+.4*d.q),{n:min(9,round(d.w*1.7)),k:d.q});if(d.w<3)k.burst(winter?'snow':'puffs',x,.08,z,.45*d.q);break;
      case 'round':k.play('spin-round',d,.25+.12*min(4,d.w),{n:d.w});break;
      case 'level':if(d.n===1)k.play('giggle',d,.8,{voice:v});else k.play('sled-whee',d,.9,{voice:v,n:1});if(d.n===2&&told<2){told=2;k.say('Держись! Каждый круг — звезда!',2.2)}break;
      // A finger lets go, and one more; then a whole hand.
      case 'finger':k.play('spin-finger',d,d.own?.9:.35,{n:d.n});if(d.own)k.burst('slobber',x,y+.25,z,.6);break;
      case 'slip':k.play('spin-oy',d,d.own?1:.5,{voice:v});k.burst('slobber',x,y+.3,z,1.1);if(own)k.say('Ой-ой-ой!',1.1);break;
      case 'star':k.play('spin-star',d,1,{n:d.n});if(d.k>1)k.play('spin-star',d,.6,{n:d.n+2});break;
      case 'save':off(d.n,who);if(d.own){k.play('giggle',d,.7,{voice:v});k.say(d.record?'Рекорд: '+many(d.all)+'!':(d.all>d.n?'Уже ':'')+many(d.all)+'!',2.2)}break;
      case 'lost':off(d.n,'');k.play('spin-scatter',d,.9,{n:d.n});break;
      // What the ride has brought, as he lies there.
      case 'sum':if(d.n&&d.record){k.play('spin-space',d,.8);k.say('Дзынь! Рекорд: '+many(d.n)+'!',2.6)}else if(d.n)k.say('В кармане '+many(d.n)+'!',2.4);else if(d.fell)k.say(d.lost?'Ой! Звёзды разлетелись!':'Ух, вот это полёт!',2.2);break;
      case 'space':k.hearts(x,y+.8,z);k.burst('stars',hub.x,1.5,hub.z,1.4);break;
      case 'off':k.play('whoosh',d,.7);break;
      case 'brake':k.play(d.w>1.6?'spin-squeal':'sled-skid',d,d.w>1.6?.8:.45);k.burst('puffs',x,.06,z,.7);break;
      case 'cheer':k.play('giggle',d,.5,{voice:v});break;
      case 'woozy':k.play('sled-dizzy',d,.8);if(own)k.say('Ой, всё кружится!',1.8);break;
      case 'bonk':k.play('swing-bonk',d,.9);k.play('oof',d,.5);k.burst('stars',x,y+.35,z,1);if(d.me)k.say('Бум!',1.2);break;
      case 'film':film(d,k,x,y,z,v,winter)
    }
  }
  return {root,update,event,clear(){stars.visible=fast.visible=false;shown=jolly=seen=0;loose.length=0;tools=null;if(hand){hand.remove();hand=paw=null}},dispose(){for(const m of [body,fast,stars]){m.geometry.dispose();if(m!==body)m.material.dispose()}}}
}
// One, two, five of them.
export const many=n=>n+' '+(n%100>10&&n%100<15?'звёзд':n%10===1?'звезда':n%10>1&&n%10<5?'звезды':'звёзд');
// A big white glove, its fingertip at 0 0, and the ring it draws. The arrow runs with the hand, clockwise.
const pointing='<svg viewBox="0 0 300 220" width="300" height="220" style="overflow:visible"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="150" cy="104" rx="104" ry="66" stroke="#4a2c26" stroke-opacity=".5" stroke-width="17"/><ellipse cx="150" cy="104" rx="104" ry="66" stroke="#ffd23f" stroke-width="10"/>'+
  '<path d="M134 22 158 38 134 54M166 186 142 170 166 154" stroke="#4a2c26" stroke-opacity=".6" stroke-width="17"/><path d="M134 22 158 38 134 54M166 186 142 170 166 154" stroke="#ffd23f" stroke-width="10"/></g>'+
  '<g class="paw" transform="translate(254 104)"><path d="M-9 4C-10-10 10-10 11 3L14 34C18 28 28 29 30 36 36 32 44 35 45 42 51 40 57 45 57 52L56 74C55 92 45 100 28 100 10 100 2 94-6 82L-24 56C-29 47-17 39-10 46L-5 52Z" fill="#fffdf6" stroke="#5f3a30" stroke-width="5" stroke-linejoin="round"/><path d="M30 37V52M45 43V55" stroke="#5f3a30" stroke-width="4" stroke-linecap="round" fill="none"/></g></svg>';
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
export const spinGaps={'spin-push':.12,'spin-round':.3,'spin-star':0,'spin-space':2,'spin-finger':.08,'spin-oy':.9,'spin-squeal':.5,'spin-coin':0,'spin-scatter':.5};
export const spinRecipes=({tone,puff,chime,throat})=>{
  const up=n=>261.63*Math.pow(2,n/12),scale=[0,2,4,7,9,12,14,16,19,21];
  return {
    // A foot on the ground, air, and a note that climbs with the speed.
    'spin-push'(t,g,{n=0,k=1}){puff(t,380+90*n,.30,.22*g,{to:1200+160*n,q:.7,attack:.05});tone(t,150,.07,.16*g,{to:90,attack:.004});if(k>.8)chime(t+.05,up(scale[n]+12),.42,.075*g)},
    // The old bearing sings once in every turn.
    'spin-round'(t,g,{n=1}){const k=1+.12*n;tone(t,470*k,.22,.035*g,{to:590*k,type:'triangle',attack:.07,trill:17});puff(t,500*k,.4,.09*g,{to:900*k,q:.6,attack:.14})},
    // Each star a step higher than the last one, for ever.
    'spin-star'(t,g,{n=1}){const i=max(0,round(n)-1),k=min(30,scale[i%5]+12*floor(i/5));chime(t,up(k+9),.6,.10*g);chime(t+.07,up(k+16),.5,.055*g)},
    // Skin on a smooth rail: a small squeak, and the next one is higher.
    'spin-finger'(t,g,{n=1}){const k=1+.16*n;tone(t,620*k,.11,.11*g,{to:930*k,type:'triangle',attack:.012,trill:28});puff(t,2100*k,.07,.05*g,{to:2900*k,q:2,attack:.01})},
    // Oy, oy, oy, higher and higher.
    'spin-oy'(t,g,{voice=0}){
      const f=[430,300,560,480][voice]||430,girl=voice===0;
      for(let i=0;i<3;i++){const k=f*(1+.13*i);throat(t+i*.24,.21,.26*g,{type:'triangle',pitch:[[0,k*1.25],[.45,k*1.05],[1,k*1.45]],mouth:[[0,520],[.5,760],[1,girl?2100:1700]],rough:.08,hold:.6,attack:.02,q:1.3,top:3200})}
    },
    // Rubber on the ground and iron on iron, down with the speed.
    'spin-squeal'(t,g){tone(t,1250,.95,.045*g,{to:560,type:'triangle',attack:.05,trill:31});tone(t+.03,1890,.7,.018*g,{to:840,attack:.05,trill:23});puff(t,2200,1,.17*g,{to:520,q:.8,attack:.03})},
    'spin-coin'(t,g,{n=0}){const k=min(24,scale[n%5]+12*floor(n/5));chime(t,up(k+12),.32,.10*g)},
    'spin-scatter'(t,g,{n=4}){for(let i=0;i<min(9,n+2);i++)chime(t+.10+i*.09+.03*sin(i*7),up(24-2*i+(i%2?5:0)),.35,.065*g);puff(t,900,.4,.10*g,{to:2600,q:.7,attack:.03})},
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
  // A shoe that brakes, the arrow is held up.
  icon('spin-brake',line('M4 57H60',3.500)+at(37,33,.98,shape('M-8-28H6L8-4 22 2Q27 4 26 12H-9Z',red)+line('M-8 7H26',3.500,'#fff')+line('M6-12 1-10M7-6 2-4',2.600,'#fff'),-14)+line('M22 50 12 46M20 43 11 35M26 54 14 56',3.500,'#ff9d2e')+line('M8 8V26M17 5V24',5,teal))+
  // A helmet, and all the stars.
  icon('spin-space',star(10,14,.55)+star(54,14,.55)+star(8,46,.42)+star(57,45,.42)+`<circle cx="32" cy="32" r="21" fill="#eaf4ff"/>`+shape('M16 34C16 22 24 18 32 18S48 22 48 34 40 46 32 46 16 42 16 34Z','#8fd8ea')+at(32,36,.92,face())+line('M20 26Q23 21 28 20',2.800,'#fff')+shape('M18 53H46L48 61H16Z','#eaf4ff')+`<circle cx="32" cy="57" r="2.500" fill="${red}"/>`);
