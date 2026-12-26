import * as T from 'three';
import {group,bake} from '../../kit.js';
import {trainer} from '../furniture.js';
import {rig,arm,onArm} from './gym-films.js';
import {film,icon,shape,line,at,face} from './spin-parts.js';

// The training machine: its two yellow arms, one mesh for both, the bubble with the number over whoever
// trains, his red cheeks. While I train: a red and a blue plate under the feet, of the same colours as the two buttons,
// and a glow about the one that is next; the first time a drawn hand taps the button. The rules are in gym.js. The posts stand in furniture.js.
const {PI,sin,cos,min,max,exp,round,random}=Math,tint=[0xff6a55,0x35a7f2];
const many=n=>{const a=n%10,b=n%100;return n+(a===1&&b!==11?' шаг!':a>1&&a<5&&(b<12||b>14)?' шага!':' шагов!')};

export function gymParts({season='summer',models={}}){
  const winter=season==='winter',root=new T.Group();root.name='Gym';
  const g=group(new T.Group());trainer(g,winter);const mat=new T.MeshLambertMaterial({vertexColors:true}),one=bake(g,mat),arms=new T.InstancedMesh(one.geometry,mat,2);
  arms.name='Trainer';arms.castShadow=false;arms.receiveShadow=true;arms.frustumCulled=false;arms.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(arms);arms.userData.spots=[rig.x-1.6,rig.x+1.6,0,2.6,rig.z-1.6,rig.z+1.6];
  const M=new T.Matrix4(),Q=new T.Quaternion(),P=new T.Vector3(),S=new T.Vector3(1,1,1),Z=new T.Vector3(0,0,1);
  // The number, drawn anew only when it changes.
  let can=null,map=null,written=-1;const bubble=new T.Sprite(new T.SpriteMaterial({transparent:true,depthTest:false,fog:false}));bubble.visible=false;bubble.renderOrder=7;bubble.name='GymCount';root.add(bubble);
  function write(n,record){
    const sign=n+(record?.5:0);if(sign===written)return;written=sign;if(!can){can=document.createElement('canvas');can.width=can.height=128;map=new T.CanvasTexture(can);map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;bubble.material.map=map;bubble.material.needsUpdate=true}
    const c=can.getContext('2d');c.clearRect(0,0,128,128);c.fillStyle=record?'#ffe680':'#fffaf0';c.strokeStyle='#a4603d';c.lineWidth=6;c.lineJoin='round';
    c.beginPath();c.arc(64,54,46,PI*.62,PI*.38);c.lineTo(64,122);c.closePath();c.fill();c.stroke();
    c.fillStyle=n>=20?'#e5482e':n>=10?'#e0831b':'#3e8f5a';c.font='bold '+(n>99?42:n>9?54:64)+'px "Arial Rounded MT Bold","Trebuchet MS",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(String(n),64,57);map.needsUpdate=true
  }
  // Red cheeks for the girl: two round spots on her own face.
  const blush=new T.MeshBasicMaterial({color:0xff5a55,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),cheeks=[];
  const spots=models.girl&&models.girl.points&&models.girl.points.cheek;
  if(spots){const disc=new T.CircleGeometry(.021,14);spots.forEach((o,i)=>{const m=new T.Mesh(disc,blush);m.position.set(0,0,.004);m.rotation.y=(i?1:-1)*.55;m.visible=false;o.add(m);cheeks.push(m)})}
  // The plates and the glow: two meshes, and only while I am up there.
  const plates=new T.InstancedMesh(new T.BoxGeometry(1,winter?.05:.016,.20),new T.MeshBasicMaterial(),2);plates.name='GymPlates';plates.visible=false;plates.frustumCulled=false;plates.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(plates);
  const C=new T.Color(),light=new T.Color(0xffffff),spot=[0,0];for(const i of [0,1])plates.setColorAt(i,C.set(tint[i]));
  const halo=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,opacity:.72}));halo.visible=false;halo.name='GymGlow';halo.renderOrder=5;root.add(halo);
  function glowMap(){const e=document.createElement('canvas');e.width=e.height=64;const c=e.getContext('2d'),g=c.createRadialGradient(32,32,4,32,32,31);g.addColorStop(0,'#fff');g.addColorStop(.3,'#ffe9a0');g.addColorStop(.62,'#ffb63a88');g.addColorStop(1,'#ffb63a00');c.fillStyle=g;c.fillRect(0,0,64,64);const m=new T.CanvasTexture(e);m.colorSpace=T.SRGBColorSpace;m.generateMipmaps=false;m.minFilter=T.LinearFilter;return m}
  // Which place on the arms belongs to foot i. The small ones stand on one arm: ahead is left, back is right.
  function sole(m,i,girl){const s=girl?(i?-1:1):1;const a=arm(m,s),p=onArm(a,girl?.40:i?.60:.22,winter?-1.318:-1.340);spot[0]=p[0];spot[1]=p[1];return [a,rig.z+s*rig.side,girl?.44:.30]}
  // Really quick now, and for a while already: the wind draws lines past him.
  const lines=new T.InstancedMesh(new T.BoxGeometry(1,.012,.012),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,fog:false}),9);lines.name='GymWind';lines.visible=false;lines.frustumCulled=false;lines.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(lines);let gust=0,blown=0;
  function wind(dt,m,b,girl){
    gust+=((b&&m.rep>=25&&m.pace>.62?min(1,(m.pace-.55)*3):0)-gust)*(1-exp(-dt*2.5));lines.visible=gust>.04;if(!lines.visible||!b)return;blown+=dt*(2.6+2.4*m.pace);lines.material.opacity=.62*gust;
    const tall=girl?1.5:.95;for(let i=0;i<9;i++){const u=(blown*(.8+.05*i)+i*.37)%2.6-1.3,k=1-Math.abs(u)/1.3;Q.setFromAxisAngle(Z,0);lines.setMatrixAt(i,M.compose(P.set(rig.x-.1+u,.35+tall*((i*.381)%1)+(girl?0:.1),b.z+(i%2?.34:-.30)+.1*sin(i*5)),Q,S.set(.10+.42*k*gust,1,1)))}
    S.set(1,1,1);lines.instanceMatrix.needsUpdate=true
  }
  let next=-1,since=0;
  function feet(dt,t,game){
    const q=game.own&&game.own(),on=!!q&&!!game.pads();plates.visible=on;if(!on){halo.visible=false;next=-1;return}
    const m=game.m,girl=q.h==='girl',f=q.i?-1:game.glows();if(f!==next){next=f;since=0}since+=dt;plates.visible=!q.i;halo.visible=f>=0;
    for(const i of [0,1]){
      const [a,z,w]=sole(m,i,girl);Q.setFromAxisAngle(Z,a);plates.setMatrixAt(i,M.compose(P.set(spot[0],spot[1],z),Q,S.set(w,1,1)));S.set(1,1,1);
      C.set(tint[i]);if(i===f)C.lerp(light,.35+.25*sin(since*11));else C.multiplyScalar(.62);plates.setColorAt(i,C);
      if(i===f){if(!halo.material.map){halo.material.map=glowMap();halo.material.needsUpdate=true}const k=(girl?.52:.44)*(1+.55*exp(-since*9)+.10*sin(since*11));halo.position.set(spot[0]-(girl?.05:0),spot[1]+.05,z+.05);halo.scale.set(k*1.25,k,1)}
    }
    plates.instanceMatrix.needsUpdate=true;plates.instanceColor.needsUpdate=true
  }
  // The hand of the first time lies over the button itself, so it belongs to the page. Nothing of it is left afterwards.
  let hand=null,shown=-1;
  function point(t,i){
    if(i<0){if(hand)hand.style.display='none';shown=-1;return}
    const row=document.getElementById('play-pads'),b=row&&row.children[i];if(!b){if(hand)hand.style.display='none';return}
    if(!hand){hand=document.createElement('div');hand.id='gym-hand';hand.setAttribute('aria-hidden','true');hand.innerHTML='<svg viewBox="0 0 64 64" width="100%" height="100%"><path d="M22 60C16 50 7 42 5 36c-1-4 4-7 8-3l7 7V11c0-7 10-7 10 0v16c1-5 9-5 10 1 2-4 9-3 9 3 3-3 9-1 9 5 0 12-2 17-7 24Z" fill="#ffe0c8" stroke="#5f3a30" stroke-width="3.5" stroke-linejoin="round"/></svg>';hand.style.cssText='position:absolute;z-index:4;pointer-events:none;left:0;top:0;filter:drop-shadow(0 4px 5px #4a1e1a50)';row.parentNode.appendChild(hand)}
    const r=b.getBoundingClientRect(),o=row.parentNode.getBoundingClientRect(),w=r.width*.74,tap=.5+.5*sin(t*8);if(shown!==i){shown=i;hand.style.width=hand.style.height=Math.round(w)+'px';hand.style.display='block'}
    hand.style.transform='translate('+Math.round(r.left-o.left+r.width*.34)+'px,'+Math.round(r.top-o.top+r.height*(.36+.20*tap))+'px)'
  }
  let pop=9,was=0,away=0,red=0,show=0,drip=0,told=0,tools=null;
  function update(dt,t,game,walk){
    if(!game||!game.m)return;const m=game.m;
    for(const s of [-1,1]){Q.setFromAxisAngle(Z,arm(m,s));arms.setMatrixAt(s<0?0:1,M.compose(P.set(rig.x+rig.ax,rig.ay,rig.z+s*rig.side),Q,S))}arms.instanceMatrix.needsUpdate=true;
    const a=game.who(0),q=a&&game.on[a],r=game.who(1),tug=!!r&&!game.on[r].done,on=!!q&&q.stage==='on'&&m.rep>0&&!tug&&q.glad<=0;if(m.rep!==was){was=m.rep;pop=0}pop+=dt;show+=((on?1:0)-show)*(1-exp(-dt*7));
    bubble.visible=show>.03&&m.rep>0;
    if(bubble.visible){write(m.rep,game.beaten&&game.beaten());const b=a&&game.body(a);
      // The medal drops in just where the number is: for so long it hangs beside the head.
      away+=((game.aside&&game.aside()?1:0)-away)*(1-exp(-dt*9));if(b)bubble.position.set(b.x+.02+.55*away,b.y+(a==='girl'?1.90-.52*away:(a==='dog'?1.27:1.14)-.36*away),b.z);const s=.36*show*(1+.6*exp(-pop*5)*cos(pop*14));bubble.scale.set(s,s,1)}
    feet(dt,t,game);wind(dt,m,on?game.body(a):null,a==='girl');point(t,game.teach?game.teach():-1);
    // Heat goes away slowly, also on the way home.
    const girl=game.on.girl,hot=girl&&girl.stage==='on'?max(m.heat,.55*girl.kick*(girl.duel?1:0),girl.duel?.7:0):0;red+=(hot-red)*(1-exp(-dt*(hot>red?1.4:.35)));blush.opacity=.62*red;for(const c of cheeks)c.visible=red>.03;
    // Drops fly from the brow of whoever works hard.
    if(tools&&q&&q.stage==='on'&&(m.heat>.45||q.duel)&&q.sleep<.2&&(drip-=dt)<0){drip=.75-.35*m.heat;const b=game.body(a);tools.burst('slobber',b.x,b.y+(a==='girl'?1.34:.62),b.z+(random()-.5)*.1,.9)}
  }
  const voices={girl:0,dog:1,cat:2,red:3};
  function event(what,d,k){
    tools=k;const {x=rig.x,y=.8,z=rig.z,who}=d,own=!!who&&who===k.own(),v=voices[who]||0;
    switch(what){
      case 'hop':k.play('hup',d,.4);break;
      case 'sit':k.play('gym-clank',d,.6,{n:0});if(own&&!told){told=1;k.say('Левой! Правой!',2.4)}break;
      case 'rep':k.play('gym-clank',d,.7,{n:d.n,foot:d.foot});if(d.n%4===0)k.play('gym-huff',d,.4+.4*d.heat);
        // Stars from under the foot that has just stepped, the quicker the more. Every tenth step rings.
        k.burst('stars',x+(d.foot?.12:-.18),.32,z+(d.foot?-.2:.25),.4+.5*d.pace);if(d.n%10===0){k.play('spin-star',d,.8,{n:min(5,d.n/10)});k.burst('stars',x,y+.45,z,.9)}
        if(d.best){k.play('spin-space',d,.7);k.burst('stars',x,y+.5,z,1.1)}else if(d.twice&&own)k.play('gym-twice',d,.6);break;
      case 'miss':k.play('gym-slip',d,.9);k.play(who==='girl'?'giggle':'slide-huh',d,.45,{voice:v});k.burst('puffs',x,.3,z,.6);break;
      case 'strong':k.play('spin-space',d,1);k.hearts(x,y+.4,z);k.burst('stars',x,y+.5,z,1.2);break;
      case 'done':if(own)k.say(d.record?'Рекорд: '+d.n+'!':many(d.n),2.8);if(d.record)k.play('spin-space',d,.7);break;
      case 'yawn':k.play('swing-yawn',d,.8,{voice:v});break;
      case 'asleep':if(own)k.say('Хр-р-р…',2);break;
      case 'snore':k.play('snore',d,.6);break;
      case 'wake':k.play('slide-huh',d,.8);k.burst('stars',x,y+.2,z,.5);break;
      case 'rival':if(who==='dog')k.woof();else if(who!=='girl')k.meow(who);else k.play('call',d,.5);k.say('Кто сильнее?',2);break;
      case 'pull':k.play('gym-pull',d,.7,{k:d.k});k.burst('puffs',x,.06,z,.35);break;
      case 'won':k.play('swing-hooray',d,1);k.hearts(x,y+.4,z);k.burst('stars',x,y+.4,z,.9);if(d.mine)k.say('Перетянули!',2);else if(d.spared&&d.loser===k.own())k.say('Ой! Давай дальше!',2);break;
      case 'off':if(d.kind!==2)k.play('whoosh',d,.6);break;
      case 'cheer':k.play('giggle',d,.6,{voice:0});break;
      case 'film':
        if(d.cue==='knot'){k.play('sled-whee',d,1,{voice:v});k.play('gym-knot',d,.9)}
        else if(d.cue==='plop'){k.play('slide-flump',d,.9);k.burst(winter?'snow':'puffs',x,.12,z,1.1);k.burst('stars',x,y+.35,z,1.2)}
        else if(d.cue==='sigh')k.play('swing-yawn',d,.6,{voice:v});
        else film(d,k,x,y,z,v,winter)
    }
  }
  return {root,update,event,clear(){bubble.visible=plates.visible=halo.visible=lines.visible=false;gust=away=0;if(hand){hand.remove();hand=null}shown=-1;show=red=0;blush.opacity=0;for(const c of cheeks)c.visible=false;tools=null},
    dispose(){if(hand)hand.remove();lines.geometry.dispose();lines.material.dispose();plates.geometry.dispose();plates.material.dispose();if(halo.material.map)halo.material.map.dispose();halo.material.dispose();arms.geometry.dispose();mat.dispose();bubble.material.dispose();if(map)map.dispose();for(const c of cheeks){c.geometry.dispose();c.removeFromParent()}blush.dispose()}}
}

// ---- Sounds
export const gymGaps={'gym-clank':.09,'gym-twice':.1,'gym-knot':.6,'gym-huff':.5,'gym-slip':.4,'gym-pull':.15};
export const gymRecipes=({tone,puff,chime,spring})=>{
  const up=n=>261.63*Math.pow(2,n/12),scale=[0,4,7,9,7,4,2,7,9,12,14,16];
  return {
    // The joint clacks, and each stride has its note: twelve of them are a little tune.
    'gym-clank'(t,g,{n=0,foot=0}){tone(t,foot?360:300,.06,.16*g,{to:foot?205:170,type:'triangle',attack:.003});puff(t,2300,.04,.10*g,{q:2.2,attack:.003});if(n){const k=scale[(n-1)%12];chime(t+.03,up(k+12),.4,.07*g);tone(t+.03,up(k),.16,.05*g,{type:'triangle',attack:.01})}},
    // The same foot once more: two quick ticks.
    'gym-twice'(t,g){for(const e of [.03,.12]){tone(t+e,880,.05,.07*g,{to:1175,type:'triangle',attack:.004});chime(t+e,1760,.18,.035*g)}},
    // Round and round, like a rope that is wound up, and then it gives way.
    'gym-knot'(t,g){for(let i=0;i<7;i++)puff(t+i*.065,500+i*170,.07,(.07+.012*i)*g,{to:900+i*220,q:1.4,attack:.01});spring(t+.48,520,150,.5,.14*g,{fast:23,slow:9,deep:.3})},
    'gym-huff'(t,g){puff(t,900,.22,.13*g,{to:420,q:.7,attack:.03});puff(t+.26,520,.2,.08*g,{to:980,q:.7,attack:.07})},
    'gym-slip'(t,g){for(let i=0;i<6;i++)puff(t+i*.055,1500-i*120,.035,(.13-.012*i)*g,{q:2,attack:.003});spring(t+.1,420,260,.5,.11*g,{fast:19,slow:8,deep:.22})},
    'gym-pull'(t,g,{k=0}){const p=150+70*k;tone(t,p,.24,.13*g,{to:p*1.35,type:'triangle',attack:.05,trill:14});puff(t+.02,700,.18,.08*g,{to:1200,attack:.04})}
  }
};

// ---- Pictures
const red='#ef5148',teal='#19b5c4',sun='#ffc62e',grey='#9aa1ae',pink='#ff8fb4',skin='#ffdcc3';
const post=line('M9 61V7',8)+line('M9 61V7',3.500,grey),swingArm=(d)=>line(d,6.500)+line(d,3,sun);
const weight=shape('M4 26H12V46H4ZM52 26H60V46H52ZM12 21H20V51H12ZM44 21H52V51H44Z',red)+line('M20 36H44',6)+line('M20 36H44',2.600,grey);
const shoe=(c,s)=>shape('M36 8H54C56 20 57 30 58 44H12C5 44 3 37 9 33 18 28 31 24 36 8Z',c)+shape('M4 42H60V50Q60 54 56 54H10Q4 54 4 48Z',s)+line('M37 20 46 24M31 28 40 32M24 33 31 38',3.6,'#fff')+line('M38 9H53',5,'#fff');
const paw=c=>shape('M31 30C42 28 52 40 49 49 46 57 38 53 32 53S17 58 14 50C11 41 21 31 31 30Z',c)+['12 27 6 8 -24','25 17 6.5 9 -8','40 17 6.5 9 10','53 28 6 8 26'].map(v=>{const [x,y,a,b,r]=v.split(' ');return `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}" transform="rotate(${r} ${x} ${y})"/>`}).join('');
export const gymIcons=
  icon('gym-ride',post+swingArm('M13 9 20 50 44 58')+swingArm('M13 9 34 49 54 50')+at(38,17,1,face())+shape('M30 24H46L45 40H31Z',pink)+line('M32 27 19 32',4.500,pink)+line('M34 40 28 51M42 40 47 48',5,'#6fc3b4'))+
  // The two buttons: a shoe each, seen from the side, and a sole of its colour. Paws for the small ones.
  icon('gym-left',shoe('#ef5148','#ffd0c6'))+icon('gym-right',`<g transform="translate(64 0) scale(-1 1)">${shoe('#2f8fe0','#cbe8ff')}</g>`)+
  icon('gym-paw-left',paw('#ef5148'))+icon('gym-paw-right',`<g transform="translate(64 0) scale(-1 1)">${paw('#2f8fe0')}</g>`)+
  // This way! No, that way!
  icon('gym-pull',line('M14 34H50',6.500)+line('M14 34H50',3,sun)+shape('M32 27 37 34 32 41 27 34Z',red)+at(12,30,.86,face('red'))+at(52,30,.86,face('red'))+line('M22 52H4M10 46 4 52 10 58M42 52H60M54 46 60 52 54 58',3.800,teal))+
  // Over her head with one hand.
  icon('gym-strong',`<g transform="translate(6 -13) scale(.82)">${weight}</g>`+line('M44 44 47 24M20 44 17 24',6.500)+line('M44 44 47 24M20 44 17 24',3.500,skin)+shape('M18 62C17 46 24 43 32 43S47 46 46 62Z',pink)+at(32,39,1.12,face('red')));
