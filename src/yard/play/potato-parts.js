import * as T from 'three';
import {smooth,hold,clamp,PI} from './party-kit.js';
import {heap,at} from './statue-parts.js';
import {stop} from './potato.js';

// What one sees and hears of «Горячая картошка», see potato.js: a pot of potatoes beside the gate of the court, the hot
// one itself, rings under whoever has it and whoever would get it, and a heap of mashed potato that sticks to a hero.
// At rest one draw, and only near by; in the game three.
const {sin,cos,min,max,abs,floor,random,hypot}=Math;
// One potato: a lumpy egg with a few eyes. Its own colour is white, the heat gives it one.
function spud(detail){
  const g=new T.IcosahedronGeometry(1,detail),p=g.attributes.position,c=new Float32Array(p.count*3),v=new T.Vector3();
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).normalize();const n=1+.07*sin(v.x*4+1)*cos(v.y*3)+.05*sin(v.z*5+v.x*2),dot=[[.5,.6,.62],[-.6,.2,.77],[.1,-.5,.86],[-.2,.7,-.68],[.8,-.1,-.59]].some(q=>v.x*q[0]+v.y*q[1]+v.z*q[2]>.965);
    p.setXYZ(i,v.x*n*1.28,v.y*n*.92,v.z*n);const k=dot?.55:.92+.08*v.y;c.set([k,k,k],i*3)
  }
  g.setAttribute('color',new T.BufferAttribute(c,3));
  // Round, not cut out of paper: every corner looks where it is.
  const q=g.attributes.normal;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);v.set(v.x/1.64,v.y/.85,v.z).normalize();q.setXYZ(i,v.x,v.y,v.z)}
  return g
}
const heatOf=[[0,0xc99a5b],[.45,0xe39a3f],[.8,0xf2622f],[1,0xff3520]].map(([k,c])=>[k,new T.Color(c)]);
function warm(k,o){for(let i=1;i<heatOf.length;i++)if(k<=heatOf[i][0]){const a=heatOf[i-1],b=heatOf[i];return o.copy(a[1]).lerp(b[1],(k-a[0])/(b[0]-a[0]))}return o.copy(heatOf[3][1])}
// Where it sticks: a point of the model, metres beside it to his left, up and ahead, how big, 1 is cream.
const blobs=[['crown',0,.05,0,.105,0],['crown',.07,.02,.03,.07,1],['crown',-.075,.015,-.01,.075,0],['crown',.02,.10,-.01,.06,1],['crown',-.02,.0,-.08,.08,0],['crown',.05,-.02,-.07,.07,1],
  ['cheek0',-.015,.0,.0,.035,1],['cheek1',.015,.01,0,.042,0],['nose',0,.012,.0,.026,1],['nape',.05,0,0,.07,0],['nape',-.05,.01,0,.075,1],
  ['chest',.06,.03,.02,.055,0],['chest',-.05,-.02,.02,.06,1],['chest',.01,-.08,.02,.04,0],['back',.05,.02,0,.07,1],['back',-.04,.04,0,.075,0],['back',0,-.04,0,.05,1],['belly',.05,0,.02,.045,0]];
const MASH=blobs.length+16;

export function potatoParts({season='summer',models={}}={}){
  const winter=season==='winter',root=new T.Group();root.name='Potato';
  // ---- The pot on three bricks, potatoes in it.
  const h=heap(),px=stop.x-.1,pz=stop.z-.62;
  h.add(new T.CylinderGeometry(.26,.22,.30,20),0xe4574b,at(px,.27,pz));h.add(new T.TorusGeometry(.262,.022,8,22).rotateX(PI/2),0xfff0d2,at(px,.42,pz));h.add(new T.CircleGeometry(.245,18).rotateX(-PI/2),0x7a4a2c,at(px,.405,pz));
  for(const s of [-1,1])h.add(new T.TorusGeometry(.055,.018,6,12),0x5f3a30,at(px+s*.30,.33,pz));
  for(let k=0;k<3;k++){const a=k*2.1+.4;h.add(new T.BoxGeometry(.16,.12,.11),0xb5654a,at(px+sin(a)*.17,.06,pz+cos(a)*.17,0,a))}
  [[0,.44,.03],[.11,.43,-.07],[-.12,.43,-.04],[.05,.43,.13],[-.09,.44,.10],[0,.53,0]].forEach(([x,y,z],i)=>h.add(new T.SphereGeometry(1,10,8),[0xd6a566,0xc99455,0xe0b071][i%3],at(px+x,y,pz+z,0,i*1.3,.2*i,.095,.066,.075)));
  const pot=new T.Mesh(h.done(),new T.MeshLambertMaterial({vertexColors:true}));pot.name='Potato pot';pot.castShadow=false;pot.visible=false;root.add(pot);
  const cooked=new T.MeshLambertMaterial({vertexColors:true,emissive:0x000000}),spuds=new T.InstancedMesh(spud(3),cooked,5),mash=new T.InstancedMesh(spud(1),new T.MeshLambertMaterial({color:0xffffff}),MASH),rings=new T.InstancedMesh(new T.RingGeometry(.33,.43,30).rotateX(-PI/2),new T.MeshBasicMaterial({transparent:true,opacity:.9,depthWrite:false}),3);
  spuds.name='Potatoes';mash.name='Mashed potato';rings.name='Potato rings';rings.renderOrder=3;
  for(const m of [spuds,mash,rings]){m.frustumCulled=false;m.castShadow=false;m.visible=false;m.setColorAt(0,new T.Color(1,1,1));root.add(m)}
  const v=new T.Vector3(),w=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),s=new T.Vector3(),m=new T.Matrix4(),c=new T.Color(),cream=new T.Color(0xfffdf6),yolk=new T.Color(winter?0xffdf8a:0xffe08a);
  const drops=Array.from({length:16},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,r:0,on:false}));
  let tools=null,beat=-1,throb=0,whirl=0,glow=0,steam=0,step=0,stuck=0,sticky=null,fallen=false,puffed=0,own=null;
  const hero=i=>i===3?models.red&&models.red():models[['girl','dog','cat'][i]];
  const point=(i,name,n,out)=>{const o=hero(i),p=o&&o.points&&o.points[name],a=Array.isArray(p)?p[n]:p;if(!a)return false;out.setFromMatrixPosition(a.matrixWorld);return true};
  // Where the hot one is in his hands: from palm to palm in small bows, or up from the nose and down again.
  function inHand(game,i,out){
    const a=game.kids[i],b=a.body,r=game.now.jig/PI,u=r-floor(r),bow=4*u*(1-u);
    if(i===0&&point(0,'palm',floor(r)%2,v)&&point(0,'palm',1-floor(r)%2,w)){out.copy(v).lerp(w,smooth(u));out.y+=.07+.14*bow;return}
    if(point(i,'nose',0,out)){out.y+=.075+.26*bow;return}
    out.set(b.x,.9,b.z)
  }
  const lay=(mesh,n,x,y,z,r,turn,colour,flat=1)=>{mesh.setMatrixAt(n,m.compose(v.set(x,y,z),q.setFromEuler(e.set(turn*.7,turn,turn*.4)),s.set(r,r*flat,r)));if(colour)mesh.setColorAt(n,colour)};
  function update(dt,t,game,walk){
    if(!game){root.visible=false;return}
    root.visible=true;const now=game.now,l=walk.lead(),near=hypot(l.x-stop.x,l.z-stop.z)<22;pot.visible=near;own=game.mine();
    if(near&&!now.on&&tools&&(steam-=dt)<0){steam=1.1;tools.burst('puffs',px,.62,pz,.28)}
    let n=0,g=0,b=0;
    if(now.on&&now.key==='run'&&!now.stage&&now.holder>=0){
      const a=now.air,h=game.kids[now.holder],k=game.heat();
      if(a){
        const u=clamp(a.t/a.T,0,1),y0=a.kind===3?4.2:a.kind===2?.1:1.0,y1=.75;
        w.set(a.x0+(a.x1-a.x0)*u,y0+(y1-y0)*u+(a.kind===3?0:4*(a.kind===2?.95:.55)*u*(1-u)),a.z0+(a.z1-a.z0)*u);
        if(a.kind===1)ringAt(a.x1,a.z1,1.15-.35*u,0xff5a3a)
      }else if(h&&h.on&&h.body)inHand(game,now.holder,w);else w.set(0,-9,0);
      // It throbs and turns quicker and quicker: added up as well, see `jig` in potato.js.
      throb+=dt*(6+26*k);whirl+=dt*(2+6*k);glow+=dt*(6+14*k);
      const r=.112*(1+.36*k)*(1+.07*sin(throb)*k);warm(k,c);lay(spuds,n++,w.x,w.y,w.z,r,whirl,c);cooked.emissive.setRGB(.42*k*k*(.75+.25*sin(throb)),.06*k*k,0);
      if(!a&&h&&h.body)ringAt(h.body.x,h.body.z,1.15+.12*sin(glow),k>.7?0xff3a24:0xff9d2e);
      const to=game.aim();if(to&&to.body)ringAt(to.body.x,to.body.z,.95+.10*sin(t*9),0x4fd04a);else if(own&&own.body&&h!==own)ringAt(own.body.x,own.body.z,.72,0xfff3b8);
      if(tools&&(puffed-=dt)<0){puffed=.42-.27*k;tools.burst('puffs',w.x,w.y+.1,w.z,.22+.22*k)}
      // The tune runs faster and faster.
      if(tools){step-=dt;if(step<=0){step=.36-.235*k;beat++;tools.play('potato-note',h&&h.body||l,.8,{n:beat,k})}}
    }else if(now.on&&now.key==='best'){
      cooked.emissive.setRGB(0,0,0);for(const a of game.kids)if(a.on&&a.body&&point(a.i,'crown',0,w)){const u=now.r.t,up=u>2.7?.55*4*clamp((u-2.7)/.7,0,1)*(1-clamp((u-2.7)/.7,0,1)):0;warm(.05+.1*a.i,c);lay(spuds,n++,w.x+.012*sin(t*2.3+a.i),w.y+.085+up,w.z,.10,a.i+.2*sin(t*2.3),c)}
    }
    function ringAt(x,z,r,colour){rings.setMatrixAt(g,m.compose(v.set(x,.036,z),q.identity(),s.set(r,1,r)));rings.setColorAt(g++,c.setHex(colour))}
    // ---- Mashed: it sits on him while he dances and flies off when he shakes himself.
    if(now.on&&now.stage===1&&now.key==='run'&&now.holder>=0){
      const i=now.holder,a=game.kids[i],u=now.t,o=a.body,on=smooth(u/.12);if(o&&u<3.35){
        const sn=sin(o.heading),cs=cos(o.heading),big=i===0?1.25:i===1?1.2:.95;
        blobs.forEach(([name,x,y,z,r,sour],k)=>{const two=/[01]$/.test(name);if(!point(i,two?name.slice(0,-1):name,two?+name.slice(-1):0,w))return;const fall=u>3.05?(u-3.05)*(1.5+k%3):0,rr=r*big*on*(1+.08*sin(t*13+k))*(u>3.05?max(0,1-(u-3.05)/.3):1);
          lay(mash,b++,w.x+cs*x+sn*(z+fall*.3*(k%2?1:-1)),w.y+y*big-fall*fall*.3-.012*smooth(u/3)*(k%3),w.z-sn*x+cs*z,rr,k*1.7,sour?cream:yolk,.8)})
      }
      for(const d of drops)if(d.on){d.vy-=9.8*dt;d.x+=d.vx*dt;d.z+=d.vz*dt;d.y+=d.vy*dt;if(d.y<.03){d.y=.03;d.vx=d.vz=d.vy=0}lay(mash,b++,d.x,d.y,d.z,d.r*(1-smooth((u-2.9)/.7)),d.r*90,d.sour?cream:yolk,d.y<.04?.45:.9)}
    }else for(const d of drops)d.on=false;
    for(const [mesh,k] of [[spuds,n],[mash,b],[rings,g]]){mesh.count=k;mesh.visible=k>0;if(k){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}}
  }
  function splash(x,y,z,r,up){for(const d of drops){const a=random()*2*PI,l=.5+random()*1.9;d.x=x;d.y=y;d.z=z;d.vx=sin(a)*l;d.vz=cos(a)*l;d.vy=up*(1+random());d.r=r*(.5+random());d.sour=random()<.5;d.on=true}}
  const voice={girl:0,dog:1,cat:2,red:3};let taught=0;
  function event(what,d,k){
    tools=k;const v={voice:voice[d.who]||0},g=d.own?1:.55,y=(d.y||0)+(d.who==='girl'?1.15:.55);
    switch(what){
      case 'begin':taught=0;if(d.mine)k.say('Кто с картошкой — тот догоняет!',2.8);break;
      case 'new':k.play('potato-fall',d,.9);if(d.own)k.say('Лови!',1.2);break;
      case 'pass':k.play('potato-pass',d,g);k.play('giggle',d,.45,{voice:voice[d.from]||0});k.burst('stars',d.x,y-.2,d.z,.6);if(d.own&&taught++<2)k.say('Уй, горячо! Отдай другому!',1.8);break;
      case 'throw':k.play('potato-throw',d,g);break;
      case 'hit':case 'caught':k.play('potato-pass',d,g);if(d.own&&taught++<2)k.say('Уй, горячо! Отдай другому!',1.8);if(what==='hit')k.burst('stars',d.x,y-.2,d.z,.7);break;
      case 'miss':k.play('potato-miss',d,.8);k.burst('puffs',d.x,.1,d.z,.8);break;
      case 'dodged':k.say(d.who==='girl'||d.who==='dog'?'Увернулась!':'Увернулся!',1.3);break;
      case 'far':k.play('potato-far',d,.7);k.say('Подбеги поближе!',1.2);break;
      case 'dash':k.play('potato-dash',d,.7*g);k.burst('puffs',d.x,.08,d.z,.7);break;
      case 'boom':k.play('potato-boom',d,1);k.play('giggle',d,.8,v);k.burst('puffs',d.x,y-.2,d.z,1.8);k.burst('stars',d.x,y+.2,d.z,1.4);splash(d.x,y-.15,d.z,.05,1.6);beat=-1;break;
      case 'best':k.play('potato-win',d,.9);break;
      case 'join':k.burst('puffs',d.x,.1,d.z,1.2);break
    }
  }
  function clear(){for(const x of [pot,spuds,mash,rings])x.visible=false;for(const d of drops)d.on=false}
  return {root,event,update,clear,dispose(){clear();for(const x of [pot,spuds,mash,rings]){x.geometry.dispose();x.material.dispose();if(x.dispose)x.dispose()}},
    cost:()=>({draws:+pot.visible+ +spuds.visible+ +mash.visible+ +rings.visible,pot:pot.geometry.index.count/3})}
}

// ---- Pictures
const ink='#5f3a30',icon=(id,b)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${b}</g></symbol>`;
const line=(d,w=3,k=ink)=>`<path d="${d}" fill="none" stroke="${k}" stroke-width="${w}"/>`,shape=(d,k,more='')=>`<path d="${d}" fill="${k}" ${more}/>`;
// A potato with a face, its middle at 0,0.
const tater=(x,y,k,c,mouth,turn=0)=>`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">`+shape('M-20 3C-22-10-10-17 2-16 14-16 22-9 21 3 20 14 10 17-2 17-13 17-19 13-20 3Z',c)+'<g fill="#a8713a" stroke="none"><ellipse cx="-13" cy="6" rx="2.200" ry="1.500"/><ellipse cx="13" cy="9" rx="2.400" ry="1.500"/><ellipse cx="-3" cy="-11" rx="2.200" ry="1.300"/><ellipse cx="14" cy="-7" rx="1.800" ry="1.300"/></g><circle cx="-7" cy="-3" r="2.600" fill="#5f3a30" stroke="none"/><circle cx="7" cy="-3" r="2.600" fill="#5f3a30" stroke="none"/>'+mouth+'</g>';
const oh='<circle cx="0" cy="7" r="4" fill="#7a2e35" stroke-width="2"/>',smile=line('M-6 5Q0 12 6 5',2.600),steamy=line('M20 16q-5-5 0-9M32 13q-5-5 0-9M44 16q-5-5 0-9',3.400,'#35b8cc');
const flame=shape('M8 50C0 38 8 28 9 18 15 22 17 25 18 28 20 18 26 14 30 6 36 13 40 18 42 27 45 22 48 20 53 16 53 27 64 37 56 50 50 60 42 62 32 62 22 62 14 60 8 50Z','#ff7a3c')+shape('M15 50C11 42 15 37 17 32 22 36 24 34 31 24 37 33 41 36 46 32 49 38 53 43 49 50 44 57 20 57 15 50Z','#ffd04a','stroke="none"');
export const potatoIcons=
  icon('potato',flame+tater(32,41,.98,'#deab68',oh))+
  icon('potato-throw',line('M4 50Q14 20 38 20',3.600,'#35b8cc')+line('M4 38Q10 26 20 20M10 58Q14 48 20 42',3,'#35b8cc')+tater(43,26,.95,'#deab68',oh,14))+
  icon('potato-dash',line('M4 20H22M2 32H17M6 44H22',4,'#35b8cc')+shape('M27 36Q26 27 35 27 44 28 46 35 55 35 60 40 61 47 54 47H31Q27 46 27 36Z','#7fc9ff')+line('M28 42H55',2.500)+tater(15,54,.36,'#deab68','')+line('M24 12l6 6M34 8v8M44 12l-6 6',3,'#ffb52e'))+
  // Cool paws: a potato in an ice cube.
  icon('potato-cool',shape('M8 18 32 6 56 18V46L32 59 8 46Z','#bfe8fb')+tater(32,34,.80,'#d6a566',smile)+line('M8 18 32 30 56 18',2.200,'#6fb8e0')+line('M15 26V34M49 40V46',3,'#fff'))+
  icon('potato-dance',tater(32,38,1.05,'#ffe08a',line('M-7 4Q0 14 7 4',2.600))+shape('M12 32C10 20 20 14 24 19 25 9 40 9 41 18 48 14 55 22 51 32 47 26 43 33 39 27 34 33 30 32 27 27 22 34 17 27 12 32Z','#fffdf6')+line('M8 44 2 36M56 44 62 36M22 54 18 61M42 54 47 61',4));

// ---- Sounds. The tune is made of plucked notes, one at a time, so that it can run away.
export const potatoGaps={'potato-note':.05,'potato-pass':.1,'potato-throw':.15,'potato-miss':.2,'potato-far':.6,'potato-dash':.15,'potato-boom':1,'potato-fall':.5,'potato-win':1};
const air=[0,4,7,4,5,9,12,9,7,4,2,4,0,7,0,-5];
export const potatoRecipes=({tone,puff,throat,spring,chime})=>({
  // {n} which note, {k} how hot it is.
  'potato-note'(t,g,{n=0,k=0}){const hz=294*Math.pow(2,(air[((n%16)+16)%16]+(k>.75?2:k>.45?1:0))/12);tone(t,hz,.13,.16*g,{to:hz*.995,type:'triangle',attack:.004});if(n%2===0)tone(t,hz/4,.10,.20*g,{to:hz/4.4,attack:.005});else puff(t,2600,.03,.07*g,{attack:.002});if(k>.6)puff(t,3200,.10,.05*g*k,{to:1800,attack:.02})},
  // «Уй!»
  'potato-pass'(t,g){throat(t,.20,.24*g,{type:'triangle',pitch:[[0,420],[.4,760],[1,540]],mouth:[[0,500],[.5,1500],[1,1900]],rough:.05,hold:.5,attack:.015,q:1.3,top:3400});puff(t,2800,.16,.12*g,{to:1500,attack:.01})},
  'potato-throw'(t,g){puff(t,600,.30,.22*g,{to:1900,q:.7,attack:.07});tone(t,330,.28,.11*g,{to:880,type:'triangle',attack:.02})},
  'potato-miss'(t,g){tone(t,160,.12,.26*g,{to:75,attack:.005});spring(t+.04,300,640,.5,.13*g)},
  'potato-far'(t,g){tone(t,520,.10,.12*g,{to:430,type:'triangle',attack:.015});tone(t+.13,400,.14,.12*g,{to:330,type:'triangle',attack:.015})},
  'potato-dash'(t,g){puff(t,900,.20,.22*g,{to:2100,q:.7,attack:.02});tone(t,360,.14,.10*g,{to:720,attack:.01})},
  'potato-fall'(t,g){tone(t,1300,.6,.09*g,{to:420,attack:.03});tone(t+.66,190,.10,.24*g,{to:100,attack:.005})},
  // A soft one: more cushion than cannon, then it drips.
  'potato-boom'(t,g){tone(t,190,.34,.42*g,{to:52,attack:.006});puff(t,900,.40,.42*g,{to:180,q:.5,attack:.006});for(let i=0;i<7;i++){const a=t+.16+i*.075;puff(a,700+(i*317%900),.07,.13*g,{to:300,attack:.008});tone(a,420-(i*53%180),.06,.07*g,{to:220,attack:.006})}},
  'potato-win'(t,g){[[0,523],[.13,659],[.26,784],[.39,1047],[.62,880],[.75,1047]].forEach(([a,k])=>{chime(t+a,k,.45,.09*g);tone(t+a,k/2,.14,.08*g,{type:'triangle',attack:.008})})}
});
