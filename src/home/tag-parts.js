// «Догонялки»: what one sees and hears of it, its pictures and sounds. The rules are in tag.js beside this file.
// While nobody plays one thing is drawn, and only in the living room and the hall: the bell on the wall. In the
// game it sits on a spring on the head of him who has it; the others leave paw prints that glow on the floor.
import * as T from 'three';
import {group,ball,cyl,torus,bake} from '../kit.js';
import {hook,stars,flight} from './tag.js';
import {icon,shape,line,oval,ink,teal,gold,smooth,spring,tau,makePrints,chickOf,makeHat} from './inplace-parts.js';
const {PI,sin,cos,abs,min,max,exp,hypot}=Math;
const bell=(x,y,k,turn=0)=>`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">`+shape('M0-24Q5-24 5-19 17-16 17 1 17 9 23 14H-23Q-17 9-17 1-17-16-5-19-5-24 0-24Z',gold)+line('M-9-5Q-9-11-3-13',3,'#fff3b8')+shape('M-24 14H24V19H-24Z','#ffb02e')+oval(0,22,5.5,5.5,'#e8717a',`stroke="${ink}"`)+'</g>';
const pads=(x,y,k,turn,fill='#ff9f8c')=>`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">`+oval(0,8,11,8.5,fill)+oval(-13,-2,4.6,6,fill)+oval(-5,-10,4.6,6.4,fill)+oval(5,-10,4.6,6.4,fill)+oval(13,-2,4.6,6,fill)+'</g>';
export const tagIcons=
  icon('tag-game',bell(35,30,1.02,14)+line('M6 26Q3 34 8 42M14 20Q9 34 16 47',3.5,teal)+pads(16,55,.42,-14,'#e8717a'))+
  icon('tag-paw',shape('M62 20Q48 12 36 17 20 14 14 27 9 40 21 47 34 53 42 44 52 42 63 44Z','#d3c9cd')+pads(27,33,.92,-88)+line('M4 14 12 20M2 30H8M5 50 12 45',3.5,teal))+
  icon('tag-roll',oval(32,34,21,21,'#d3c9cd',`stroke="${ink}"`)+shape('M22 20Q15 14 13 22 14 29 20 29ZM41 19Q49 13 51 21 49 28 43 28Z','#6a5c69')+line('M23 34Q27 30 30 34M35 34Q38 30 42 34')+oval(32.500,40,4,3,ink)+line('M27 45Q32 50 38 45',2.6)+line('M6 38Q4 14 24 7M24 7 17 5M24 7 20 14',3.6,teal)+line('M58 30Q60 52 42 60',3.6,teal))+
  icon('tag-tongue',oval(32,30,24,23,'#ffdcc3',`stroke="${ink}"`)+line('M17 27 26 24M47 27 38 24')+oval(23,29,2.6,3.2,ink)+oval(41,29,2.6,3.2,ink)+line('M20 38Q32 45 44 38')+shape('M25 41Q24 60 32 60 40 60 39 41 32 45 25 41Z','#f7697e')+line('M32 46V53',2.4,'#c9465f'))+
  icon('tag-wind',shape('M22 46Q16 34 26 26 36 20 34 10 52 14 50 32 48 48 34 54 26 55 22 46Z','#d3c9cd')+shape('M34 10Q52 14 50 32 44 26 40 30 42 18 34 10Z','#6a5c69')+line('M4 24H18M2 35H14M6 46H16',3.8,teal));
export const tagGaps={'tag-bell':.13,'tag-ding':.3,'tag-fall':1,'tag-peep':.35,'tag-key':.6,'tag-down':.6,'tag-tick':.09,'tag-nah':.6};
export const tagRecipes=({tone,puff,chime})=>({
  // Every step a small one, and a big one when it lands on a head.
  'tag-bell'(t,g,{n=0}={}){const k=[1,1.12,.94][n%3];chime(t,2093*k,.16,.055*g);chime(t+.05,2637*k,.13,.035*g);puff(t,5200,.03,.03*g,{q:3,attack:.002})},
  'tag-ding'(t,g){[1319,1976,2637,3322].forEach((f,i)=>chime(t+i*.012,f,.8-.13*i,(.15-.03*i)*g));tone(t,330,.12,.16*g,{to:196,attack:.003})},
  'tag-fall'(t,g){tone(t,1500,.62,.10*g,{to:420,attack:.05})},
  // Tin: a peep, the ratchet of the key, the spring that has run down.
  'tag-peep'(t,g,{n=0}={}){const k=1+.1*(n%3);tone(t,1700*k,.07,.13*g,{to:2300*k,type:'triangle',attack:.008});tone(t+.10,1800*k,.09,.11*g,{to:2500*k,type:'triangle',attack:.008})},
  'tag-key'(t,g){for(let i=0;i<13;i++){puff(t+i*.075,2600+i*70,.022,.10*g,{q:4,attack:.002});tone(t+i*.075,420+i*18,.02,.05*g,{type:'square',attack:.002})}},
  'tag-down'(t,g){tone(t,700,.6,.12*g,{to:150,type:'triangle',trill:11});puff(t+.55,320,.12,.2*g,{to:160,attack:.005})},
  'tag-tick'(t,g){puff(t,3100,.014,.06*g,{q:5,attack:.002})},
  'tag-nah'(t,g){[523,440,523,440].forEach((f,i)=>tone(t+i*.13,f,.11,.12*g,{to:f*.97,type:'triangle',attack:.01,trill:18}))}
});
const tints={girl:0xff8fc0,dog:0x4fd8c4,cat:0x9b8bff,red:0xffa03c,toy:0xffd23c};
const names={girl:'Девочка',dog:'Лили',cat:'Винтер',red:'Рыжик',toy:'Цыпа'};

export function tagParts({scene,models,reduced,lightDevice,tools}){
  const body=new T.Group(),gilt=new T.MeshPhongMaterial({vertexColors:true,shininess:64,specular:0xffe9a0,emissive:0x5a3200});
  // The bell itself with its bow, mouth down, and the spring it bobs on.
  const cup=group(body),prof=[[.004,.118],[.022,.116],[.033,.106],[.038,.090],[.041,.064],[.047,.042],[.060,.026],[.066,.018],[.060,.014]].reverse().map(([x,y])=>new T.Vector2(x,y));
  const dome=new T.Mesh(new T.LatheGeometry(prof,22),new T.MeshLambertMaterial({color:0xffc42e}));cup.add(dome);torus(cup,0xffe07a,0,.030,0,.0565,.005).rotation.x=PI/2;ball(cup,0xe2574c,0,.006,0,.017);
  ball(cup,0xe5434d,0,.127,0,.012);for(const s of [-1,1]){ball(cup,0xe5434d,s*.030,.134,0,.026,.018,.010).rotation.z=s*.42;ball(cup,0xc93440,s*.018,.106,.008,.009,.020,.006).rotation.z=s*.5}
  const bellMesh=bake(cup,gilt);bellMesh.castShadow=false;
  const coil=group(body);for(let i=0;i<5;i++){const r=torus(coil,0xb9c6cc,0,.006+i*.0135,0,.015,.0032);r.rotation.x=PI/2+.16}
  torus(coil,0xe5434d,0,.002,0,.036,.007).rotation.x=PI/2;const coilMesh=bake(coil,new T.MeshPhongMaterial({vertexColors:true,shininess:50,specular:0x8a979c}));coilMesh.castShadow=false;coil.visible=false;
  const fits={girl:{y:.004,z:-.004,s:1.25,rx:0},dog:{y:-.008,z:-.01,s:1.18,rx:.06},cat:{y:-.006,z:-.004,s:1,rx:.06},red:{y:-.006,z:-.004,s:1,rx:.06},toy:{y:-.004,z:0,s:.95,rx:0}};
  const hat=makeHat({scene,mesh:body,hook,models,chick:()=>chickOf(scene),fits});body.name='Bell';hat.hang();
  let prints=null,was='',phase=0,steps={},n=0,swing=0,swift=0,last=null,nag=0,landed=false;const A=new T.Vector3(),B=new T.Vector3();
  const play=(name,at,g=1,more)=>tools.play(name,at,g,more);

  function update(dt,t,game,w){
    const g=game&&game.g,chick=g&&g.toy.on?chickOf(scene):null;if(chick||g&&!g.toy.on&&was==='toy')chickOf(scene).draw('tag',chick?g.toy:null,dt,{dizzy:g.st.toy?g.st.toy.dizzy:0});was=chick?'toy':'';
    if(prints)prints.update(dt);
    if(!g||!g.on||!g.it||g.phase!=='ready'&&g.phase!=='run'){
      // On its nail. Only where one can see the wall.
      hat.hang();coil.visible=false;cup.position.y=0;cup.rotation.set(0,0,.05*sin(t*1.3));cup.scale.setScalar(1.55);const r=w&&w.room();body.visible=r==='lounge'||r==='hall';last=null;landed=false;return
    }
    body.visible=true;coil.visible=true;cup.scale.setScalar(1);
    const h=g.it,b=game.body(h);if(!b||!hat.crown(h)){body.visible=false;return}
    const late=g.phase==='ready'&&g.seq<2,u=late?(g.clock-.35)/.72:(g.time-g.at)/flight,from=late?'':g.from;
    if(u<1&&(late||from&&from!==h&&hat.crown(from))){
      // Down from above, or in an arc from one head to the other.
      hat.loose();hat.where(h,B);if(late){A.set(B.x,B.y+1.35,B.z);const k=max(0,u);body.position.set(B.x,A.y+(B.y-A.y)*k*k,B.z);body.visible=u>0}
      else{hat.where(from,A);const k=smooth(u);body.position.lerpVectors(A,B,k);body.position.y+=.42*sin(PI*k)}
      body.rotation.set(0,t*3,sin(t*21)*.3);body.scale.setScalar(1.25);landed=false;return
    }
    const f=hat.wear(h);if(!f)return;
    if(!landed){landed=true;swing=1;play('tag-ding',b,1);tools.burst('stars',b.x,b.y+(h==='girl'?1.45:h==='toy'?.5:.75),b.z,.9)}
    // It bobs with every step, and one hears him come.
    const pace=min(1,b.speed||0);swift+=(pace-swift)*(1-exp(-dt*6));swing=max(0,swing-dt*1.1);phase+=dt*(5+9*swift);
    const m=reduced?.25:1,amp=(.05+.24*swift+.55*swing*swing)*m;body.position.set(0,f.y,f.z);body.scale.setScalar(f.s);body.rotation.set(f.rx+sin(phase*2)*amp*.45,0,sin(phase)*amp);
    const jump=1+(.12*swift+.35*swing)*abs(sin(phase*2))*m;coil.scale.y=jump;cup.position.y=.060*jump;cup.rotation.z=sin(phase+.7)*amp*.8;
    const beat=Math.floor(phase/PI);if(beat!==nag){nag=beat;if(swift>.25||swing>.35)play('tag-bell',b,h===tools.own()?.45:.9,{n:n++})}
    trail(g,game)
  }
  // Prints of those who run, in their own colour, gold for him who has the bell.
  function trail(g,game){
    if(!prints)prints=makePrints(scene,lightDevice?50:80);
    for(const h of Object.keys(g.st)){
      const b=game.body(h);if(!b||b.y>.1||b.air)continue;const q=steps[h]||(steps[h]={x:b.x,z:b.z,k:1}),d=hypot(b.x-q.x,b.z-q.z);if(d>1.4){q.x=b.x;q.z=b.z;continue}
      if(d<.34)continue;const a=Math.atan2(b.x-q.x,b.z-q.z);q.k=-q.k;q.x=b.x;q.z=b.z;prints.add(b.x+cos(a)*.075*q.k,b.z-sin(a)*.075*q.k,a,h===g.it?0xffd23c:tints[h],{life:h===g.it?2.2:5.5,size:h==='girl'?.15:.13})
    }
  }
  function event(what,d,q){
    const up=d.h==='girl'?1.2:d.h==='toy'?.35:.55,own=tools.own();
    if(what==='it'){q.play('tag-fall',d,.8);if(d.mine)q.say('Динь-динь! Ты водишь!',2.6);else q.say('Водит '+names[d.h]+'. Убегай!',2.6)}
    else if(what==='tag'){
      q.burst('stars',d.x,d.y+up,d.z,1.1);q.play('boing',d,.7);q.play('giggle',d,.7,{voice:max(0,['girl','dog','cat','red'].indexOf(d.by))});
      if(d.mine)q.say('Ой! Теперь водишь ты!',2.2);else if(d.did)q.say('Есть! Теперь водит '+names[d.h]+'. Беги!',2.2);else q.say('Водит '+names[d.h]+'!',1.6)
    }else if(what==='go'){q.play('season-card',d,.8)}
    else if(what==='leap'){q.play('whoosh',d,.8);q.burst('puffs',d.x,d.y+.08,d.z,.5)}
    else if(what==='slip'){q.play('swoop',d,.6);q.play('oof',d,.7);q.burst('puffs',d.x,d.y+.08,d.z,.9);q.burst('stars',d.x,d.y+up,d.z,.6);if(d.mine)q.say(d.why==='trip'?'Ой!':'Мимо! Ещё разок!',1.4)}
    else if(what==='roll'){q.play('whirl',d,.6);q.burst('puffs',d.x,d.y+.08,d.z,.6)}
    else if(what==='dodge'){q.play('giggle',d,.8,{voice:max(0,['girl','dog','cat','red'].indexOf(d.h))});q.burst('stars',d.x,d.y+up,d.z,1);if(d.mine)q.say('Вжух! Увернулась!'.replace('лась!',own==='girl'||own==='dog'?'лась!':'лся!'),1.6)}
    else if(what==='faces'){q.play('tag-nah',d,.8);if(d.mine)q.say('Бе-бе-бе! Не поймаешь!',1.4)}
    else if(what==='toy'){q.play('tag-key',d,.9);q.burst('puffs',d.x,.2,d.z,.8);q.say('Заводная Цыпа тоже играет!',2.4)}
    else if(what==='toy-down'){q.play('tag-down',d,1);q.burst('puffs',d.x,.1,d.z,.6)}
    else if(what==='toy-up'){q.play('tag-key',d,.7);q.play('tag-peep',d,.8)}
    else if(what==='toy-off'){q.burst('puffs',d.x,.2,d.z,.8);q.play('tag-peep',d,.6)}
  }
  return {root:null,update,event,
    clear(){if(prints)prints.clear();hat.hang();body.visible=false;coil.visible=false;steps={};was='';chickOf(scene).draw('tag',null,0)}}
}
