import * as T from 'three';
import {raiseGrand} from '../grandfolk.js';
import {smooth,hold,clamp,PI} from './party-kit.js';
import {path,lines,chief,stop,breath,swing,SCARE,touch} from './statue.js';

// What one sees and hears of «Тише едешь», see statue.js: chalk lines across the path with a small sign beside them,
// and grandpa at the end of it. He is a model of his own, cooked when somebody calls for the first time: the other
// one naps in his car behind the house, and nobody ever sees both. The round costs three draws: lines, he, the ring
// under him, that is green while he sings and red while he looks. At rest it is one, and only near by.
const {sin,cos,min,max,abs,floor,random}=Math;
// Flat and round things in one mesh, each with a colour of its own.
export function heap(){
  const pos=[],nor=[],col=[],idx=[],c=new T.Color(),p=new T.Vector3(),n=new T.Vector3(),n3=new T.Matrix3();
  return {add(g,color,m=null){
      const first=pos.length/3,P=g.attributes.position,Q=g.attributes.normal;c.set(color);if(m)n3.getNormalMatrix(m);
      for(let i=0;i<P.count;i++){p.fromBufferAttribute(P,i);n.fromBufferAttribute(Q,i);if(m){p.applyMatrix4(m);n.applyMatrix3(n3).normalize()}pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);col.push(c.r,c.g,c.b)}
      if(g.index)for(let i=0;i<g.index.count;i++)idx.push(first+g.index.getX(i));else for(let i=0;i<P.count;i++)idx.push(first+i);g.dispose()
    },done(){
      const g=new T.BufferGeometry();for(const [k,a] of [['position',pos],['normal',nor],['color',col]])g.setAttribute(k,new T.BufferAttribute(new Float32Array(a),3));g.setIndex(idx);g.computeBoundingSphere();return g
    }}
}
export const at=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));

export function statueParts({season='summer'}={}){
  const winter=season==='winter',root=new T.Group();root.name='Statue';
  const h=heap(),flat=(x,z,w,d,c,y=.028,turn=0)=>h.add(new T.PlaneGeometry(w,d).rotateX(-PI/2),c,at(x,y,z,0,turn)),wide=path.z1-path.z0+.2,mid=(path.z0+path.z1)/2;
  // Chalk is not a ruler: short strokes, none quite like the one before.
  const chalk=winter?[0x3f8fe0,0xff7a4a]:[0xffffff,0xffe27a];
  lines.forEach((x,i)=>{for(let k=0;k<9;k++)flat(x+.012*sin(k*5+i),mid-wide/2+(k+.5)*wide/9,.075+.02*sin(k*3+i*2),wide/9*.86,chalk[i?0:1],.028,.03*sin(k*7+i))});
  // The last one is a chequered ribbon.
  for(let k=0;k<12;k++)for(let j=0;j<2;j++)flat(touch+.42+j*.16,mid-wide/2+(k+.5)*wide/12,.16,wide/12,(k+j)%2?0xfffdf4:0xe85a4f);
  // The sign: a round board with a hand on it, «стой!».
  const sx=stop.x+.15,sz=stop.z-.62,face=.12;
  h.add(new T.CylinderGeometry(.028,.034,.86,8),0xb9814f,at(sx,.43,sz));
  const board=(g,c,x,y,z)=>h.add(g,c,new T.Matrix4().multiplyMatrices(at(sx,.98,sz,0,face),at(x,y,z)));
  board(new T.CylinderGeometry(.235,.235,.045,22).rotateX(PI/2),0xfff6df,0,0,0);board(new T.CircleGeometry(.205,22),0xe8564c,0,0,.0235);
  board(new T.CircleGeometry(.078,14).scale(1,1.05,1),0xfffaf0,0,-.05,.0275);
  for(const [x,y,l,a] of [[-.052,.045,.12,.16],[-.018,.066,.14,.04],[.018,.064,.14,-.05],[.052,.04,.115,-.18]])board(new T.PlaneGeometry(.028,l).rotateZ(a),0xfffaf0,x,y,.0275);
  board(new T.PlaneGeometry(.03,.11).rotateZ(.95),0xfffaf0,-.088,-.03,.0275);
  const ground=new T.Mesh(h.done(),new T.MeshLambertMaterial({vertexColors:true}));ground.name='Statue lines';ground.castShadow=false;ground.visible=false;root.add(ground);
  const ring=new T.Mesh(new T.RingGeometry(.44,.60,36).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x5fd35a,transparent:true,opacity:.85,depthWrite:false}));ring.position.set(chief.x,.032,chief.z);ring.visible=false;ring.renderOrder=3;root.add(ring);
  let man=null,work=null,shown=false,gone=0,tools=null,beat=-1,last='',turned=PI/2,hop=0,glow=0;
  const p={},arms={l:[0,0,0],r:[0,0,0]},go=(side,x,y,z)=>{const a=arms[side];a[0]=x;a[1]=y;a[2]=z;p.reach[side]=a};
  const still=()=>Object.assign(p,{speed:0,look:0,nod:0,twist:0,sit:0,lean:0,bend:0,crouch:0,reach:{l:null,r:null},palm:{l:null,r:null},grip:{l:0,r:0},point:{l:0,r:0},wave:0,laugh:0,wonder:0,shh:0,slap:0,smile:.5,eyes:1,wink:0,glasses:1,hat:1,coat:1,talk:0});
  // What he does at this moment of the song. Gives back where he looks and how high he is off the ground.
  function act(game,t,dt){
    const now=game.now,s=game.song();still();let h=PI/2;hop=0;
    if(!now.on){p.wave=1;p.laugh=.6;return -PI/2}
    if(now.key==='ready'){
      // First he shows how it goes: he looks at everybody, then turns away and puts his hands on his back.
      const u=now.r.t;h=-PI/2+PI*smooth((u-1.7)/.6);p.laugh=.5;p.wave=u<1.6?-1:0;if(u>2)hands();return h
    }
    if(now.key==='best'){
      const u=now.r.t,k=smooth((u-.35)/.25);h=-PI/2;p.eyes=1+.7*k*(1-smooth((u-3.1)/.2));p.laugh=smooth((u-3.1)/.2);
      if(k>.05&&u<3.1){go('l',.42,1.62,.12);go('r',-.42,1.62,.12);p.grip.l=p.grip.r=1;p.crouch=.25*k}else if(u>3.1)p.slap=1;return h
    }
    const u=now.t;
    if(now.stage===1){
      // «Ой-ой-ой!»: up he goes, his glasses askew, and then he laughs more than all of them.
      h=PI/2-PI*smooth((u-.08)/.3);hop=u<.62?.42*4*(u/.62)*(1-u/.62):u>.62&&u<1?.10*4*((u-.62)/.38)*(1-(u-.62)/.38):0;
      if(u<1.15){p.eyes=2;p.wonder=1;p.glasses=3;go('l',.40,1.66,.16);go('r',-.40,1.66,.16);p.smile=0}
      else if(u<SCARE-1){p.laugh=1;p.slap=u<2.6?1:0;p.glasses=u<2.4?3:1;p.bend=.2;if(u>2.6){go('r',-.22,1.42,.36+.05*sin(u*13));p.point.r=1}}
      else{h=-PI/2+PI*smooth((u-SCARE+.9)/.6);hands()}
      return h
    }
    if(u<s.sing){
      h=now.n&&u<.4?-PI/2+PI*smooth(u/.38):PI/2;const w=u*PI/(.62/s.fast);p.lean=.42*sin(w);p.nod=.12+.12*cos(w*2);p.talk=1;hands();
      // One hand conducts.
      go('r',-.30-.10*cos(w),1.30+.12*abs(sin(w)),.20);
      // He pretends: half round, and back again as if nothing had been.
      if(s.trick){const e=u-s.trick*s.sing;if(e>0&&e<.75){const k=hold(e,0,.75,.2);h+=1.35*k;p.look=.9*k;p.wink=k>.6?-1:0}}
      const e=u-(s.sing-breath);if(e>0){const k=smooth(e/breath);p.nod=-.45*k;p.lean*=1-k;h-=.30*k;p.crouch=.22*k;go('r',-.22,1.02,.12)}
      return h
    }
    const e=u-s.sing,k=min(1,e/swing);h=PI/2+PI*(k<1?k*k*(3-2*k)*1.06:1+.06*Math.exp(-(e-swing)*9));
    p.crouch=.32;p.bend=.12;p.eyes=1.8;p.look=.62*sin((e-.25)*2.3);p.glasses=1;
    // A flat hand over his eyes: is there nobody? He points at whoever has been caught.
    const c=game.kids.find(q=>q.on&&q.what==='back'&&q.t<1.6&&q.body);
    if(c&&e>.5){const a=Math.atan2(c.body.x-chief.x,c.body.z-chief.z),d=Math.atan2(sin(a-h),cos(a-h));p.look=clamp(d,-1,1);p.laugh=1;p.eyes=1.2;go('r',-.15+.42*sin(d),1.30,.46);p.point.r=1;p.grip.r=1}
    else{go('r',-.10,1.60,.21);p.palm.r=[0,-1,.2];go('l',.26,.98,.05)}
    return h
  }
  const hands=()=>{go('l',.06,1.00,-.20);go('r',-.06,1.02,-.21);p.palm.l=[0,0,-1];p.palm.r=[0,0,-1]};
  // The tune: his own, five notes up and down, a little higher each time round.
  const tune=[0,2,4,2,5,4,2,1,0,2,4,5,7,5,4,2];
  function hum(game){
    const now=game.now,s=game.song();if(!tools||!now.on||now.key!=='run'||now.stage)return;
    const key=now.race+'.'+now.n+(game.looks()?'!':now.t>s.sing-breath?'?':'');
    if(key!==last){last=key;if(key.slice(-1)==='!')tools.play('statue-stop',chief,1);else if(key.slice(-1)==='?')tools.play('statue-breath',chief,.9);else beat=-1}
    if(now.t<s.sing-breath){const step=.31/s.fast,i=floor(now.t/step);if(i!==beat){beat=i;tools.play('statue-note',chief,.9,{n:tune[(i+now.n*3)%16],k:i})}}
  }
  function update(dt,t,game,walk){
    if(!game){root.visible=false;return}
    const now=game.now,l=walk.lead(),near=Math.hypot(l.x-8,l.z-chief.z)<24,call=walk.games.rounds.now(),mine=call&&call.name==='statue';
    root.visible=true;ground.visible=near||now.on;
    // A step of him in every frame while the call goes round: all at once the picture would stand still.
    if((mine||now.on)&&!man){
      if(!work)work=raiseGrand('gramps',season);const q=work.next();
      if(q.done){work=null;man=q.value;man.root.name='Grandpa who sings';man.root.visible=false;man.root.traverse(m=>{if(m.isMesh){m.castShadow=false;m.frustumCulled=false}});root.add(man.root)}
    }
    const want=now.on||now.after>0;
    if(man){
      if(want&&!shown){shown=true;last='';still();man.root.position.set(chief.x,.018,chief.z);man.root.rotation.y=-PI/2;if(man.settle)man.settle(p);if(tools)tools.burst('puffs',chief.x,.4,chief.z,1.4)}
      if(!want&&shown){shown=false;if(tools)tools.burst('puffs',chief.x,.6,chief.z,1.6)}
      man.root.visible=shown;
      if(shown&&(near||now.on)){turned=act(game,t,dt);man.root.rotation.y=turned;man.root.position.y=.018+hop;man.update(dt,p)}
    }
    // The lines say it as well, right before one's feet: one looks at one's own hero, not at him.
    const red=now.on&&now.key==='run'&&!now.stage&&game.looks();glow+=((red?1:0)-glow)*(1-Math.exp(-dt*16));ground.material.color.setRGB(1,1-.62*glow,1-.68*glow);ground.material.emissive.setRGB(.62*glow,.05*glow,.02*glow);
    ring.visible=shown&&now.on&&now.key==='run';if(ring.visible){ring.material.color.setHex(now.stage?0xffd23f:game.looks()?0xf0402f:0x4fd04a);const k=1+.05*sin(t*(game.looks()?16:5));ring.scale.set(k,1,k)}
    hum(game)
  }
  const voice={girl:0,dog:1,cat:2,red:3};let taught=0;
  function event(what,d,k){
    tools=k;const v={voice:voice[d.who]||0},g=d.own?1:.5,y=(d.y||0)+(d.who==='girl'?1.1:.5);
    switch(what){
      case 'begin':if(d.mine){k.play('grand-ho',chief,.7);k.say('Поёт — крадись. Обернулся — замри!',3)}break;
      case 'go':taught=0;break;
      case 'pose':k.play('statue-pose',d,.8*g,{n:d.kind});k.burst('stars',d.x,y+.2,d.z,.5);break;
      case 'caught':k.play('statue-oops',d,g);k.play('giggle',d,.8*g,v);k.play('grand-ha',chief,.6);k.burst('puffs',d.x,.1,d.z,.7);if(d.own&&taught++<2)k.say('Ой! Обратно к черте!',1.8);break;
      case 'scare':k.play('statue-scare',chief,1);k.play('grand-ah',chief,1);k.burst('stars',chief.x,1.8,chief.z,1.6);k.play('giggle',d,.8,v);k.say(d.race%2?'Ой-ой! Бегите!':'Ой! Напугали! Бегите!',2.2);break;
      case 'photo':if(d.mine){k.flash();k.play('statue-click',d,1)}break;
      case 'best':k.play('grand-ho',chief,.8);break;
      case 'join':k.burst('puffs',d.x,.1,d.z,1.2);break
    }
  }
  function clear(){shown=false;if(man)man.root.visible=false;ring.visible=ground.visible=false;last=''}
  return {root,event,update,clear,dispose(){clear();for(const m of [ground,ring]){m.geometry.dispose();m.material.dispose()}},
    cost:()=>({draws:+ground.visible+ +ring.visible+ +(!!man&&shown),lines:ground.geometry.index.count/3})}
}

// ---- Pictures
const ink='#5f3a30',icon=(id,b)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${b}</g></symbol>`;
const line=(d,w=3,c=ink)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`,shape=(d,c,m='')=>`<path d="${d}" fill="${c}" ${m}/>`;
const eye=(x,y,r=2.6)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${ink}" stroke="none"/>`;
export const statueIcons=
  // A child frozen in the middle of a dance, two short strokes on each side: he shakes a little.
  icon('statue',line('M20 34 8 22M44 34 56 22',6.500,'#ffcf9e')+line('M20 34 8 22M44 34 56 22',0)+shape('M24 30H40L45 47H19Z','#ff7fb2')+line('M28 47V60M37 47 47 55',6)+`<circle cx="32" cy="18" r="12.500" fill="#ffdcb5"/>`+shape('M19 17Q20 4 32 5 45 4 45 17 38 10 32 11 25 10 19 17Z','#a9653a')+eye(27.500,19)+eye(36.500,19)+shape('M28 24H36Q35 31 32 31 29 31 28 24Z','#ff6b7d','stroke-width="2"')+line('M3 34 6 40M61 34 58 40M2 46 5 50M62 46 59 50',3,'#35b8cc'))+
  // A mouse on tiptoe, a finger on its mouth.
  icon('statue-mouse','<circle cx="17" cy="17" r="11" fill="#c9cfdd"/><circle cx="47" cy="17" r="11" fill="#c9cfdd"/><circle cx="17" cy="17" r="5" fill="#ffb3c4" stroke="none"/><circle cx="47" cy="17" r="5" fill="#ffb3c4" stroke="none"/>'+shape('M32 14C46 14 52 26 50 38 47 52 38 57 32 57 26 57 17 52 14 38 12 26 18 14 32 14Z','#dfe4ee')+eye(24,33,3)+eye(40,33,3)+'<circle cx="32" cy="42" r="3.500" fill="#ff7f93" stroke-width="2"/>'+line('M18 42 6 40M18 47 7 50M46 42 58 40',2.200)+line('M44 60 33 47',6,'#ffcf9e')+line('M27 49H37',2.500))+
  icon('statue-laugh','<circle cx="32" cy="33" r="25" fill="#ffd95a"/>'+line('M17 28q5-7 10 0M37 28q5-7 10 0',3.500)+shape('M18 37H46Q44 52 32 52 20 52 18 37Z','#7a2e35')+shape('M24 46Q32 40 40 46 37 52 32 52 27 52 24 46Z','#ff7f93','stroke="none"')+shape('M10 31Q3 40 8 43 14 42 10 31ZM54 31Q61 40 56 43 50 42 54 31Z','#6fc8f5','stroke-width="2"'))+
  icon('statue-stop','<circle cx="32" cy="32" r="27" fill="#ee5a4e"/>'+shape('M20 36V21q0-3 3-3t3 3v-5q0-3 3-3t3 3v-1q0-3 3-3t3 3v5q0-3 3-3t3 3V38q0 13-12 13-7 0-11-7l-7-11q3-4 6 0Z','#fffaf0'))+
  icon('statue-step',shape('M10 47Q8 35 18 34 30 34 33 43 45 42 56 48 58 56 50 56H14Q10 55 10 47Z','#7fc9ff')+line('M9 26H27M5 18H20M12 10H26',3.600,'#35b8cc')+line('M10 50H56',2.500));

// ---- Sounds. His song is a soft low hum, a note at a time: so it can stop at any moment.
export const statueGaps={'statue-note':.08,'statue-breath':.5,'statue-stop':.5,'statue-pose':.08,'statue-oops':.15,'statue-scare':1,'statue-click':.5};
const keys=[262,294,330,349,392,440,494,523];
export const statueRecipes=({tone,puff,throat,spring,chime})=>({
  'statue-note'(t,g,{n=0,k=0}){const hz=keys[n]||262;throat(t,.24,.20*g,{type:'triangle',pitch:[[0,hz*.5*.97],[.3,hz*.5],[1,hz*.5*.99]],mouth:k%2?[[0,520],[1,700]]:[[0,820],[1,620]],rough:.06,hold:.6,attack:.03,q:1.2,top:2200});chime(t+.01,hz*2,.22,.035*g)},
  // He takes a breath: now, watch out!
  'statue-breath'(t,g){puff(t,500,.36,.26*g,{to:1900,q:.8,attack:.2});tone(t,330,.36,.09*g,{to:700,type:'triangle',attack:.12})},
  'statue-stop'(t,g){[[0,392],[.0,523],[.0,659]].forEach(([a,k])=>tone(t+a,k,.34,.10*g,{to:k*.99,type:'triangle',attack:.006}));puff(t,900,.10,.26*g,{to:300,attack:.004});chime(t+.02,1319,.4,.05*g)},
  // «Дзынь»: he has turned into stone. Each pose a little higher.
  'statue-pose'(t,g,{n=0}){const k=[659,784,880,988][n]||659;tone(t,k*.5,.08,.16*g,{to:k,attack:.005,type:'triangle'});chime(t+.05,k,.4,.12*g);puff(t,1400,.05,.12*g,{to:700,attack:.004})},
  'statue-oops'(t,g){tone(t,620,.14,.15*g,{to:880,type:'triangle',attack:.01});tone(t+.16,700,.3,.15*g,{to:290,type:'triangle',attack:.01,trill:9})},
  'statue-scare'(t,g){spring(t,220,760,.6,.18*g);tone(t,300,.22,.18*g,{to:900,type:'triangle',attack:.008})},
  'statue-click'(t,g){puff(t,2600,.03,.35*g,{to:1500,attack:.002});puff(t+.09,1800,.05,.30*g,{to:900,attack:.002});tone(t+.12,1200,.5,.05*g,{to:3200,attack:.1})}
});
