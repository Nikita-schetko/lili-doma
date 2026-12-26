import * as T from 'three';
import {group,bake} from '../../kit.js';
import {trainer} from '../furniture.js';
import {rig,arm} from './gym-films.js';
import {film,icon,shape,line,at,face} from './spin-parts.js';

// The training machine: its two yellow arms, one mesh for both, the bubble with the number over whoever
// trains, his red cheeks. The rules are in gym.js. The posts stand in furniture.js.
const {PI,sin,cos,min,max,exp,round,random}=Math;

export function gymParts({season='summer',models={}}){
  const winter=season==='winter',root=new T.Group();root.name='Gym';
  const g=group(new T.Group());trainer(g,winter);const mat=new T.MeshLambertMaterial({vertexColors:true}),one=bake(g,mat),arms=new T.InstancedMesh(one.geometry,mat,2);
  arms.name='Trainer';arms.castShadow=false;arms.receiveShadow=true;arms.frustumCulled=false;arms.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(arms);arms.userData.spots=[rig.x-1.6,rig.x+1.6,0,2.6,rig.z-1.6,rig.z+1.6];
  const M=new T.Matrix4(),Q=new T.Quaternion(),P=new T.Vector3(),S=new T.Vector3(1,1,1),Z=new T.Vector3(0,0,1);
  // The number, drawn anew only when it changes.
  let can=null,map=null,written=-1;const bubble=new T.Sprite(new T.SpriteMaterial({transparent:true,depthTest:false,fog:false}));bubble.visible=false;bubble.renderOrder=7;bubble.name='GymCount';root.add(bubble);
  function write(n){
    if(n===written)return;written=n;if(!can){can=document.createElement('canvas');can.width=can.height=128;map=new T.CanvasTexture(can);map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;bubble.material.map=map;bubble.material.needsUpdate=true}
    const c=can.getContext('2d');c.clearRect(0,0,128,128);c.fillStyle='#fffaf0';c.strokeStyle='#a4603d';c.lineWidth=6;c.lineJoin='round';
    c.beginPath();c.arc(64,54,46,PI*.62,PI*.38);c.lineTo(64,122);c.closePath();c.fill();c.stroke();
    c.fillStyle=n>=12?'#e5482e':n>=6?'#e0831b':'#3e8f5a';c.font='bold '+(n>9?54:64)+'px "Arial Rounded MT Bold","Trebuchet MS",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(String(n),64,57);map.needsUpdate=true
  }
  // Red cheeks for the girl: two round spots on her own face.
  const blush=new T.MeshBasicMaterial({color:0xff5a55,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),cheeks=[];
  const spots=models.girl&&models.girl.points&&models.girl.points.cheek;
  if(spots){const disc=new T.CircleGeometry(.021,14);spots.forEach((o,i)=>{const m=new T.Mesh(disc,blush);m.position.set(0,0,.004);m.rotation.y=(i?1:-1)*.55;m.visible=false;o.add(m);cheeks.push(m)})}
  let pop=9,was=0,red=0,show=0,drip=0,told=0,tools=null;
  function update(dt,t,game,walk){
    if(!game||!game.m)return;const m=game.m;
    for(const s of [-1,1]){Q.setFromAxisAngle(Z,arm(m,s));arms.setMatrixAt(s<0?0:1,M.compose(P.set(rig.x+rig.ax,rig.ay,rig.z+s*rig.side),Q,S))}arms.instanceMatrix.needsUpdate=true;
    const a=game.who(0),q=a&&game.on[a],on=!!q&&q.stage==='on'&&m.rep>0&&!game.who(1);if(m.rep!==was){was=m.rep;pop=0}pop+=dt;show+=((on?1:0)-show)*(1-exp(-dt*7));
    bubble.visible=show>.03&&m.rep>0;
    if(bubble.visible){write(m.rep);const b=a&&game.body(a);if(b)bubble.position.set(b.x+.02,b.y+(a==='girl'?1.90:1.12),b.z);const s=.36*show*(1+.6*exp(-pop*5)*cos(pop*14));bubble.scale.set(s,s,1)}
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
      case 'sit':k.play('gym-clank',d,.6,{n:0});if(own&&!told){told=1;k.say('Раз-два! Жми в зелёном!',3)}break;
      case 'rep':k.play('gym-clank',d,.7,{n:d.n});if(d.n%4===0)k.play('gym-huff',d,.4+.4*d.heat);
        // Right in the green one sees it: stars from under the feet, the more of them the longer the row.
        if(d.exact){k.burst('stars',x,.35,z,.5+.05*min(10,d.row));if(d.row>=5)k.burst('stars',x,y+.45,z,.35+.05*min(10,d.row))}else k.burst('puffs',x,.12,z,.3);break;
      case 'miss':k.play('gym-slip',d,.8);if(who==='girl')k.play('giggle',d,.4,{voice:0});k.burst('puffs',x,.3,z,.5);break;
      case 'strong':k.play('spin-space',d,1);k.hearts(x,y+.4,z);k.burst('stars',x,y+.5,z,1.2);if(own)k.say(who==='girl'||who==='dog'?'Вот это силачка!':'Вот это силач!',2.4);break;
      case 'enough':k.play('swing-hooray',d,1);k.hearts(x,y+.4,z);k.burst('stars',x,y+.5,z,1);if(own)k.say('Уф! Тридцать шагов!',2.4);break;
      case 'yawn':k.play('swing-yawn',d,.8,{voice:v});break;
      case 'asleep':if(own)k.say('Хр-р-р…',2);break;
      case 'snore':k.play('snore',d,.6);break;
      case 'wake':k.play('slide-huh',d,.8);k.burst('stars',x,y+.2,z,.5);break;
      case 'rival':if(who==='dog')k.woof();else if(who!=='girl')k.meow(who);else k.play('call',d,.5);k.say('Кто сильнее?',2);break;
      case 'pull':k.play('gym-pull',d,.7,{k:d.k});k.burst('puffs',x,.06,z,.35);break;
      case 'won':k.play('swing-hooray',d,1);k.hearts(x,y+.4,z);k.burst('stars',x,y+.4,z,.9);if(d.mine)k.say('Перетянули!',2);break;
      case 'off':if(d.kind!==2)k.play('whoosh',d,.6);break;
      case 'cheer':k.play('giggle',d,.6,{voice:0});break;
      case 'film':film(d,k,x,y,z,v,winter)
    }
  }
  return {root,update,event,clear(){bubble.visible=false;show=red=0;blush.opacity=0;for(const c of cheeks)c.visible=false;tools=null},
    dispose(){arms.geometry.dispose();mat.dispose();bubble.material.dispose();if(map)map.dispose();for(const c of cheeks){c.geometry.dispose();c.removeFromParent()}blush.dispose()}}
}

// ---- Sounds
export const gymGaps={'gym-clank':.12,'gym-huff':.5,'gym-slip':.4,'gym-pull':.15};
export const gymRecipes=({tone,puff,chime,spring})=>{
  const up=n=>261.63*Math.pow(2,n/12),scale=[0,4,7,9,7,4,2,7,9,12,14,16];
  return {
    // The joint clacks, and each stride has its note: twelve of them are a little tune.
    'gym-clank'(t,g,{n=0}){tone(t,300,.06,.16*g,{to:170,type:'triangle',attack:.003});puff(t,2300,.04,.10*g,{q:2.2,attack:.003});if(n){const k=scale[(n-1)%12];chime(t+.03,up(k+12),.4,.07*g);tone(t+.03,up(k),.16,.05*g,{type:'triangle',attack:.01})}},
    'gym-huff'(t,g){puff(t,900,.22,.13*g,{to:420,q:.7,attack:.03});puff(t+.26,520,.2,.08*g,{to:980,q:.7,attack:.07})},
    'gym-slip'(t,g){for(let i=0;i<6;i++)puff(t+i*.055,1500-i*120,.035,(.13-.012*i)*g,{q:2,attack:.003});spring(t+.1,420,260,.5,.11*g,{fast:19,slow:8,deep:.22})},
    'gym-pull'(t,g,{k=0}){const p=150+70*k;tone(t,p,.24,.13*g,{to:p*1.35,type:'triangle',attack:.05,trill:14});puff(t+.02,700,.18,.08*g,{to:1200,attack:.04})}
  }
};

// ---- Pictures
const red='#ef5148',teal='#19b5c4',sun='#ffc62e',grey='#9aa1ae',pink='#ff8fb4',skin='#ffdcc3';
const post=line('M9 61V7',8)+line('M9 61V7',3.500,grey),swingArm=(d)=>line(d,6.500)+line(d,3,sun);
const weight=shape('M4 26H12V46H4ZM52 26H60V46H52ZM12 21H20V51H12ZM44 21H52V51H44Z',red)+line('M20 36H44',6)+line('M20 36H44',2.600,grey);
export const gymIcons=
  icon('gym-ride',post+swingArm('M13 9 20 50 44 58')+swingArm('M13 9 34 49 54 50')+at(38,17,1,face())+shape('M30 24H46L45 40H31Z',pink)+line('M32 27 19 32',4.500,pink)+line('M34 40 28 51M42 40 47 48',5,'#6fc3b4'))+
  // Two feet, one ahead, one behind.
  icon('gym-step',at(18,24,.74,shape('M-9-22H7L8-4 22 2Q27 4 26 12H-9Z',red)+line('M-8 7H26',3.500,'#fff'))+at(34,48,.74,shape('M-9-22H7L8-4 22 2Q27 4 26 12H-9Z',red)+line('M-8 7H26',3.500,'#fff'))+line('M44 14H60M54 8 60 14 54 20',3.800,teal)+line('M22 48H6M12 42 6 48 12 54',3.800,teal))+
  // This way! No, that way!
  icon('gym-pull',line('M14 34H50',6.500)+line('M14 34H50',3,sun)+shape('M32 27 37 34 32 41 27 34Z',red)+at(12,30,.86,face('red'))+at(52,30,.86,face('red'))+line('M22 52H4M10 46 4 52 10 58M42 52H60M54 46 60 52 54 58',3.800,teal))+
  icon('gym-weight',weight)+
  // Over her head with one hand.
  icon('gym-strong',`<g transform="translate(6 -13) scale(.82)">${weight}</g>`+line('M44 44 47 24M20 44 17 24',6.500)+line('M44 44 47 24M20 44 17 24',3.500,skin)+shape('M18 62C17 46 24 43 32 43S47 46 46 62Z',pink)+at(32,39,1.12,face('red')));
