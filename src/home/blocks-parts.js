// Building blocks and small things of the nursery: what one sees and hears of it. See shows.js beside it, the rules are in
// blocks.js, the pictures in mischief-icons.js. Everything is one mesh and one draw call.
import {group,box,ball,cyl,torus,rod} from './low.js';
import {pieces,place} from '../nook-things.js';
import {blocksIcons} from './mischief-icons.js';
import {heroes,tower,box as chest,most,size,step,offset,lean,homes,toys,MARBLE,ROBOT,STANDS,FELL,STRUCK,TIDY} from './blocks.js';
export {blocksIcons};
const {PI,sin,cos,min,max,abs,exp,floor}=Math,half=PI/2,soft=x=>{x=max(0,min(1,x));return x*x*(3-2*x)},mix=(a,b,u)=>a+(b-a)*u;

export const blocksGaps={'blocks-put':.12,'blocks-throw':.15,'blocks-crash':.6,'blocks-own':.3,'blocks-over':.4,'blocks-done':1.6,'blocks-tidy':.5,'blocks-sneak':.8,'blocks-click':.06,'blocks-aim':.1,'blocks-roll':.4,'blocks-kick':.12,'blocks-march':.18,'blocks-spring':1.0,'blocks-robot-end':1.2,'blocks-robot-flop':.6,'blocks-toy':.15};
const major=[523,587,659,784,880,988,1175,1319,1568];
export const blocksRecipes=({tone,puff,throat,flutter,chime})=>({
  // Wood on wood, every storey a note higher. {q}: how far beside it lies.
  'blocks-put'(t,g,{n=0}={}){puff(t,900,.04,.30*g,{to:480,q:1.6,attack:.002});tone(t,major[n%9]*.5,.10,.20*g,{to:major[n%9]*.49,type:'triangle',attack:.003});chime(t+.03,major[n%9],.4,.05*g)},
  'blocks-throw'(t,g){puff(t,600,.20,.13*g,{to:1700,q:.8,attack:.05});tone(t,260,.24,.07*g,{to:620,type:'triangle',attack:.03})},
  'blocks-crash'(t,g){puff(t,300,.25,.40*g,{to:110,q:.5,attack:.004});for(let i=0;i<14;i++){const d=.02+i*.058+.02*((i*7)%3),k=[330,392,494,587,440,370][i%6];puff(t+d,1100-i*30,.035,.26*g*(1-i*.05),{to:500,q:1.6,attack:.002});tone(t+d,k,.07,.15*g*(1-i*.055),{to:k*.9,type:'triangle',attack:.002})}},
  'blocks-own'(t,g){puff(t,700,.05,.32*g,{to:300,attack:.002});tone(t,300,.10,.2*g,{to:180,type:'triangle',attack:.003})},
  // Over it, and against the radiator.
  'blocks-over'(t,g){[196,294,392].forEach((k,i)=>chime(t,k*1.01,1.0-.2*i,.13*g/(1+i)));puff(t,500,.08,.22*g,{to:220,attack:.003})},
  'blocks-done'(t,g){[0,2,4,0,2,4,7,8].forEach((k,i)=>{tone(t+i*.10,major[k],.16,.08*g,{type:'triangle',attack:.01});chime(t+i*.10,major[k],.5,.055*g)})},
  'blocks-tidy'(t,g){for(let i=0;i<7;i++)tone(t+i*.11,330+i*50,.09,.09*g,{to:520+i*60,type:'triangle',attack:.01})},
  'blocks-sneak'(t,g){[0,.28,.56,.84].forEach((d,i)=>tone(t+d,[196,185,208,196][i],.13,.12*g,{type:'triangle',attack:.02}))},
  'blocks-click'(t,g,{n=0}={}){puff(t,1900+80*n,.025,.20*g,{q:2.4,attack:.002});tone(t,420+45*n,.035,.06*g,{type:'triangle',attack:.002})},
  'blocks-aim'(t,g){tone(t,620,.03,.05*g,{type:'triangle',attack:.004})},
  'blocks-roll'(t,g){chime(t,1760,.3,.07*g);for(let i=0;i<8;i++)puff(t+.05+i*.09,460-i*14,.09,.10*g*(1-i*.09),{q:1.3,attack:.02})},
  'blocks-kick'(t,g){chime(t,1480,.25,.09*g);puff(t,800,.05,.2*g,{to:400,attack:.002})},
  'blocks-march'(t,g,{n=0}={}){puff(t,n%2?900:700,.035,.16*g,{q:1.8,attack:.002});tone(t,n%2?330:262,.06,.07*g,{type:'triangle',attack:.004})},
  'blocks-spring'(t,g){tone(t,180,1.1,.18*g,{to:1500,type:'triangle',attack:.01,trill:17});[0,.12,.22].forEach(d=>chime(t+d,880+d*900,.5,.07*g))},
  'blocks-robot-end'(t,g){[4,2,4,7].forEach((k,i)=>{tone(t+i*.14,major[k]*.5,.11,.12*g,{type:'triangle',attack:.006});tone(t+i*.14,major[k],.08,.05*g,{type:'triangle',attack:.006})})},
  'blocks-robot-flop'(t,g){tone(t,420,.55,.11*g,{to:120,type:'triangle',attack:.01,trill:6});puff(t+.55,420,.10,.28*g,{to:180,attack:.004})},
  'blocks-toy'(t,g){tone(t,1100,.09,.10*g,{to:1650,type:'triangle',attack:.01});tone(t+.10,1500,.10,.08*g,{to:900,type:'triangle',attack:.01})}
});

const milk=0xfff3dc,ink=0x3a2c33,wood=0xd6a061,colors=[0x19a5b4,0xffc62e,0xe2475c,0x74bf52,0x4f8fd0,0xff9d3c,0x9e7abd];
const P={block:0,marble:most,robot:most+1,left:most+2,right:most+3,key:most+4,toy:most+5};
function models(){
  const s=size*.97,list=[];
  for(let i=0;i<most-1;i++)list.push(g=>{
    box(g,colors[i],0,size/2,0,s,s,s,.010);
    // A paw on every side.
    for(let k=0;k<4;k++){const q=group(g,0,size/2,0,k*half);ball(q,milk,0,-.012,s/2,.022,.017,.004);for(let j=0;j<3;j++)ball(q,milk,(j-1)*.020,.016+(j===1?.007:0),s/2,.0085,.010,.004)}
  });
  list.push(g=>{cyl(g,0xe2475c,0,.075,0,.006,.092,.150,4).rotation.y=PI/4;box(g,milk,0,.006,0,.128,.012,.128,.004);rod(g,wood,[0,.14,0],[0,.215,0],.005);box(g,0xffc62e,.028,.196,0,.052,.034,.004)});
  list.push(g=>{ball(g,0x19b5c4,0,0,0,.058);torus(g,0xffc62e,0,0,0,.055,.009).rotation.x=.7;torus(g,0xff8fb0,0,0,0,.055,.009).rotation.y=.9});
  list.push(g=>{
    box(g,0x19a5b4,0,.125,0,.135,.120,.095,.014);box(g,milk,0,.128,.049,.082,.062,.006,.004);for(let i=0;i<3;i++)ball(g,[0xe2475c,0xffc62e,0x74bf52][i],(i-1)*.024,.128,.054,.009);
    box(g,0xcfd6df,0,.232,0,.115,.080,.085,.014);for(const k of [-1,1]){ball(g,0xffffff,k*.027,.240,.042,.018,.020,.008);ball(g,ink,k*.025,.238,.050,.008);ball(g,0xe2475c,k*.062,.232,0,.012,.018,.018);rod(g,0xcfd6df,[k*.070,.160,0],[k*.098,.105,.030],.011);ball(g,0xffc62e,k*.100,.100,.034,.017)}
    box(g,0xe2475c,0,.207,.043,.050,.010,.006,.002);rod(g,0xcfd6df,[0,.27,0],[0,.312,0],.005);ball(g,0xffc62e,0,.320,0,.014)
  });
  for(const k of [-1,1])list.push(g=>{box(g,0xcfd6df,k*.034,-.028,0,.030,.060,.034,.005);box(g,0xe2475c,k*.034,-.060,.012,.046,.020,.075,.007)});
  list.push(g=>{rod(g,0xffc62e,[0,0,0],[0,0,-.045],.007);for(const k of [-1,1])torus(g,0xffc62e,k*.022,0,-.055,.018,.006)});
  // A bear and a hare, sitting.
  list.push(g=>{ball(g,wood,0,.075,0,.072,.078,.062);ball(g,milk,0,.070,.040,.045,.050,.028);ball(g,0xeab069,0,.182,.006,.066,.060,.058);for(const k of [-1,1]){ball(g,wood,k*.052,.232,0,.024,.024,.014);ball(g,wood,k*.050,.026,.062,.028,.026,.046);ball(g,milk,k*.050,.028,.106,.018,.018,.006);ball(g,wood,k*.074,.092,.030,.022,.042,.024);ball(g,ink,k*.024,.192,.058,.0075)}ball(g,0xffd697,0,.168,.054,.027,.021,.018);ball(g,0x613d32,0,.176,.071,.010,.008,.007)});
  list.push(g=>{const fur=0xf5e6f0;ball(g,fur,0,.070,0,.064,.072,.056);ball(g,0xffffff,0,.066,.034,.040,.046,.026);ball(g,fur,0,.168,.004,.060,.056,.054);for(const k of [-1,1]){const e=ball(g,fur,k*.032,.262,-.004,.018,.066,.014);e.rotation.z=-k*.22;const p=ball(g,0xff9fb8,k*.032,.262,.008,.009,.048,.007);p.rotation.z=-k*.22;ball(g,fur,k*.045,.024,.056,.024,.024,.046);ball(g,fur,k*.066,.086,.026,.018,.038,.020);ball(g,ink,k*.022,.176,.052,.007)}ball(g,0xff7f9e,0,.158,.058,.009,.007,.006)});
  return list
}

export function blocksParts({scene,reduced,tools}){
  const set=pieces(scene,models(),'Nursery blocks',tools.seen),V={x:0,y:0,z:0};let time=0,land=9,march=0,wag=0;
  const rnd=(i,k)=>{const v=sin(i*91.7+k*37.1)*917.3;return v-floor(v)};
  // How a tower falls: from where each block stood, away from the paw, up a little, and it hops on the floor.
  function falling(i,g,o){
    const {tw}=g,t=tw.t,s=lean(tw.code,min(i+1,tw.n)),y=i*size,z=tower.z-s/9*step,a=tw.dir+(rnd(i,1)-.5)*(tw.mode===STRUCK?1.5:.9),v=(tw.mode===STRUCK?.75:.35)+.09*i+.3*rnd(i,2),late=tw.mode===FELL?.02*(tw.n-i):0,u=max(0,t-late),up=(tw.mode===STRUCK?1.1:.3)+.9*rnd(i,3),G=6.5;
    // The first flight, one hop, still.
    const T=(up+Math.sqrt(up*up+2*G*y))/G,hop=.30,way=min(u,T)+min(hop,max(0,u-T))*.5;let h=0;if(u<T)h=y+up*u-G/2*u*u;else if(u<T+hop){const w=(u-T)/hop;h=.10*4*w*(1-w)}
    let x=tower.x+sin(a)*v*way,q=z+cos(a)*v*way;x=min(9.3,max(7.55,x));q=min(-2.4,max(-5.05,q));const spin=(1-exp(-2.2*u))*(3+5*rnd(i,4)),k=soft((u-T)/hop);
    o.x=x;o.y=max(0,h);o.z=q;o.rx=spin*(1-k)+Math.round(spin/half)*half*k*(1-k);o.ry=rnd(i,5)*6*min(1,u*2);o.rx*=1-k;return o
  }
  const O={};
  function home(i,x,y,z,t){const u=soft((t-i*.09)/.42);return [mix(x,chest.x+.05,u),mix(y,.10,u)+.55*4*u*(1-u),mix(z,chest.z,u),1-.75*soft((u-.7)/.3)]}
  function update(dt,t,g,w,camera){
    if(!g||!g.tw)return;time+=dt;land+=dt;g.now.aspect=camera.aspect;const {tw,build}=g,me=w.body(tools.own());
    const s=lean(tw.code,tw.n),shaky=abs(s)>8?(abs(s)-8)/6:0,sway=reduced?0:(.004+.020*shaky)*sin(time*(2.2+shaky*2))+.03*sin(land*24)*exp(-land*6);
    for(let i=0;i<most;i++){
      if(i>=tw.n){set.hide(i);continue}
      const m=set.at(P.block+i);
      if(tw.mode===STANDS){const p=lean(tw.code,i+1)/9*step,k=i/most,sq=i===tw.n-1?1-.22*sin(min(1,land*5)*PI)*(land<.2?1:0):1;place(m,tower.x+.006*sin(i*2.4),i*size,tower.z-p+sway*k*(i+1)*.35,.16*sin(i*3.7),sway*k*1.4,0,1,sq)}
      else if(tw.mode===TIDY){const [x,y,z,k]=home(tw.n-i,tower.x,i*size,tower.z-lean(tw.code,i+1)/9*step,tw.t);place(m,x,y,z,tw.t*3,0,0,k)}
      else{falling(i,g,O);if(tw.t>3.1){const [x,y,z,k]=home(i,O.x,O.y,O.z,tw.t-3.1);place(m,x,y,z,O.ry+tw.t*2,0,0,k)}else place(m,O.x,O.y+(O.rx%PI?.02:0),O.z,O.ry,O.rx,0)}
    }
    // In the air, and the next one in my hands.
    let shown={};
    for(const f of g.flights){
      const i=min(most-1,f.n);if(shown[i]||i<tw.n&&tw.mode===STANDS)continue;shown[i]=1;const u=min(1,f.t/f.T),over=f.t-f.T,m=set.at(P.block+i);
      if(over>0){if(f.q===-99){const k=min(1,over/.4);place(m,f.tx+.25*k,max(0,f.ty*(1-k*k)),f.tz+.2*k,0,k*5,0)}else{const k=min(1,over/.55);place(m,f.tx+.2*k,max(0,f.ty*(1-k*k)),f.tz+.35*k,k*3,k*6,0)}continue}
      const high=f.q===-99?.55:.40;place(m,mix(f.x,f.tx,u),mix(f.y,f.ty-.06,u)+high*4*u*(1-u),mix(f.z,f.tz,u),u*PI*2,(f.q?1:.5)*u*PI*2,0)
    }
    if(build.on&&me&&tw.mode===STANDS&&tw.n<most&&!build.fly&&!shown[tw.n]){
      const h=tools.own(),girl=h==='girl',v=build.hold?build.v:0,f=girl?.27:.36,x=me.x+sin(me.heading)*f,z=me.z+cos(me.heading)*f,k=soft((.55-build.cool)/.3);place(set.at(P.block+tw.n),x,(girl?.86-.12*v:0)+me.y-.018,z,me.heading+.05*sin(time*30)*v,0,0,max(.01,k))
    }
    // ---- What runs by itself
    const a=g.runs[MARBLE],b=g.runs[ROBOT];let p=g.where(a,V);const roll=a.on?a.t*min(6,p.v*14):0;place(set.at(P.marble),p.x,.058,p.z,p.a,roll,0);
    p=g.where(b,V);const go=g.rolling(b),wind=g.wind.i===ROBOT,hard=wind?g.wind.t:0,ph=time*(b.on===4?6:13),wild=(b.on===3||b.on===5)&&go,over=b.on&&!go?b.t-(b.path.length-1)/30:0;
    const flop=b.on===2||b.on===3||b.on===5?soft(over/.35):0,dance=b.on===1&&over>0&&over<2.6?1:0,y=.072+(go?.012*abs(sin(ph)):0)+(wild?.12*abs(sin(time*9)):0)+(dance?.05*abs(sin(time*10)):0)+(wind?.004*sin(time*60):0),turn=(b.on?p.a:.15)+(dance?over*7:0)+(wild?time*6:0),lie=flop*half;
    const tilt=(go?.09*sin(ph):0)+(wind?.03*sin(time*50)*hard:0);place(set.at(P.robot),p.x,y*(1-.35*flop),p.z,turn,lie,tilt);
    for(const k of [0,1]){const swing=go||dance?.55*sin(ph+k*PI):flop?.5*sin(over*20+k*PI)*max(0,1-over*.5):0;place(set.at(P.left+k),p.x,(y+(go?.012*max(0,sin(ph+k*PI)):0))*(1-.35*flop),p.z,turn,lie+swing*.5,tilt*.4)}
    wag+=dt*(wind?9:go?wild?-30:-5:0);const kx=sin(turn)*-.048,kz=cos(turn)*-.048;place(set.at(P.key),p.x+kx*(1-flop),y*(1-.35*flop)+.13*(1-flop)+.05*flop,p.z+kz*(1-flop),turn,lie,wag);
    if(go&&(march-=dt)<0){march=wild?.10:.24;tools.play('blocks-march',p,.8,{n:floor(time*4)})}
    g.toss.items.forEach((o,i)=>{
      const q=g.toss.where(o,V),m=set.at(P.toy+i),c=o.who&&w.body(o.who);
      if(o.kind===0)place(m,q.x,q.y,q.z,i?-.25:.3,0,.03*sin(time*1.3+i));else if(o.kind===3)place(m,q.x,.015,q.z,o.x*9,0,0);else if(o.kind===2)place(m,q.x,q.y,q.z,time*4,time*10,0);
      else if(o.kind===4)place(m,q.x+(c?sin(c.heading)*(o.who==='girl'?-.02:.26):0),q.y-(o.who==='girl'?.06:.04),q.z+(c?cos(c.heading)*(o.who==='girl'?-.02:.26):0),(c?c.heading:0)+.3*sin(o.t*9)*max(0,1-o.t*.4),0,.16*sin(o.t*8)*max(0,1-o.t*.3));
      else place(m,q.x,q.y-.10,q.z,(c?c.heading:0)+half*.7,.10*sin(time*9),.25)
    });
    set.mesh.visible=set.out()
  }
  const voice=h=>max(0,heroes.indexOf(h));
  function event(what,d,q){
    const at={x:d.x===undefined?tower.x:d.x,z:d.z===undefined?tower.z:d.z};
    if(what==='throw')q.play('blocks-throw',at,1);
    else if(what==='block'){land=0;q.play('blocks-put',at,1,{n:d.n-1});if(!d.q)q.burst('stars',d.x,d.y,d.z,.5);if(abs(d.s)>9)q.play('creak',at,.8)}
    else if(what==='done'){land=0;q.play('blocks-put',at,1,{n:7});q.play('blocks-done',at,1);q.burst('stars',d.x,d.y+.15,d.z);q.burst('hearts',d.x,d.y,d.z)}
    else if(what==='crash'){q.play('blocks-crash',at,1);q.burst('puffs',d.x,.3,d.z,.9);q.burst('stars',d.x,d.y+.2,d.z,.6)}
    else if(what==='own')q.play('blocks-own',at,1);
    else if(what==='over')q.play('blocks-over',at,1);
    else if(what==='tidy')q.play('blocks-tidy',at,.8);
    else if(what==='sneak')q.play('blocks-sneak',at,1);
    else if(what==='shoo'){if(d.h==='dog')q.woof(.7);else if(d.h!=='robot'&&d.h!=='girl')q.meow(d.h,.8)}
    else if(what==='voice'){if(d.h==='dog')q.woof(1);else if(d.h!=='girl')q.meow(d.h,1);else q.play('gasp',at,1)}
    else if(what==='click')q.play('blocks-click',at,1,{n:d.n});
    else if(what==='aim')q.play('blocks-aim',at,1);
    else if(what==='run'){if(d.i===MARBLE)q.play(d.was?'blocks-kick':'blocks-roll',at,1);else if(d.on===3||d.on===5)q.play('blocks-spring',at,1)}
    else if(what==='stop'){q.play(d.on===1?'blocks-robot-end':'blocks-robot-flop',at,1);if(d.on===1)q.burst('stars',d.x,.4,d.z,.6)}
    else if(what==='item')q.play(d.kind===2?'whoosh':'blocks-toy',at,d.kind===0?.5:.9);
    else if(what==='hit')q.play('oof',at,.7);
    else if(what==='film'){if(d.kind==='laugh')q.play('giggle',at,.6,{voice:voice(d.h)});else if(d.kind==='bonk')q.play('oof',at,.7);else if(d.kind==='oi')q.play('gasp',at,.5);else if(d.kind==='shake')q.play('flaps',at,.6)}
  }
  return {update,event,clear(){set.clear()},things:set,dispose(){set.clear()}}
}
