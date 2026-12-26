// Building blocks and small things of the nursery: what one sees and hears of it. See shows.js beside it, the rules are in
// blocks.js, the pictures in mischief-icons.js. The toys and the helicopter are one mesh and one draw call, the cubes
// another one that is there only while a tower stands or falls.
import * as T from 'three';
import {group,box,ball,cyl,torus,rod} from './low.js';
import {pieces,place,joint} from '../nook-things.js';
import {blocksIcons} from './mischief-icons.js';
import {heroes,tower,box as chest,most,size,unit,middle,tilt,strain,topX,breath,come,height,homes,toys,MARBLE,ROBOT,STANDS,FELL,STRUCK,TIDY} from './blocks.js';
export {blocksIcons};
const {PI,sin,cos,min,max,abs,exp,floor,sqrt,round}=Math,half=PI/2,soft=x=>{x=max(0,min(1,x));return x*x*(3-2*x)},mix=(a,b,u)=>a+(b-a)*u;

export const blocksGaps={'blocks-put':.12,'blocks-neat':.12,'blocks-gold':.8,'blocks-let':.1,'blocks-rotor':.11,'blocks-weak':.3,'blocks-bring':.4,'blocks-sway':.8,'blocks-crash':.6,'blocks-own':.3,'blocks-beside':.2,'blocks-done':1.6,'blocks-tidy':.5,'blocks-sneak':.8,'blocks-click':.06,'blocks-steam':.2,'blocks-aim':.1,'blocks-roll':.4,'blocks-kick':.12,'blocks-march':.18,'blocks-spring':1.0,'blocks-robot-end':1.2,'blocks-robot-flop':.6,'blocks-toy':.15};
const major=[523,587,659,784,880,988,1175,1319,1568];
export const blocksRecipes=({tone,puff,throat,flutter,chime})=>({
  // Wood on wood, every storey a note higher. Neat: two bells on top of it.
  'blocks-put'(t,g,{n=0}={}){puff(t,900,.04,.30*g,{to:480,q:1.6,attack:.002});tone(t,major[n%9]*.5,.10,.20*g,{to:major[n%9]*.47,type:'triangle',attack:.003})},
  'blocks-neat'(t,g,{n=0}={}){puff(t,1100,.03,.26*g,{to:620,q:1.6,attack:.002});tone(t,major[n%9]*.5,.12,.20*g,{type:'triangle',attack:.003});chime(t+.01,major[n%9],.55,.09*g);chime(t+.09,major[n%9]*1.5,.6,.07*g)},
  'blocks-gold'(t,g){[0,2,4,7].forEach((k,i)=>chime(t+.10+i*.07,major[k]*2,.7,.06*g))},
  // The hook opens.
  'blocks-let'(t,g){puff(t,2100,.02,.22*g,{q:2.4,attack:.001});tone(t,900,.22,.06*g,{to:360,type:'triangle',attack:.004})},
  'blocks-rotor'(t,g){puff(t,240,.05,.09*g,{to:170,q:1.1,attack:.012})},
  'blocks-weak'(t,g){tone(t,210,.09,.07*g,{to:120,type:'triangle',attack:.01});puff(t+.02,300,.07,.10*g,{to:120,q:.8,attack:.01})},
  'blocks-bring'(t,g){tone(t,440,.30,.05*g,{to:700,type:'triangle',attack:.05,trill:14})},
  // It creaks, slower and slower, and then nothing for a moment.
  'blocks-sway'(t,g){[0,.17,.38].forEach((d,i)=>{tone(t+d,150-14*i,.15,.16*g,{to:205-20*i,type:'triangle',attack:.03,trill:23});puff(t+d,620,.12,.09*g,{to:380,q:3,attack:.03})})},
  'blocks-crash'(t,g){puff(t,260,.45,.42*g,{to:80,q:.5,attack:.004});puff(t+.25,150,.5,.25*g,{to:60,q:.6,attack:.02});for(let i=0;i<20;i++){const d=.02+i*.05+.02*((i*7)%3),k=[330,392,494,587,440,370][i%6];puff(t+d,1100-i*26,.035,.27*g*(1-i*.04),{to:500,q:1.6,attack:.002});tone(t+d,k,.07,.15*g*(1-i*.04),{to:k*.9,type:'triangle',attack:.002})}},
  'blocks-own'(t,g){puff(t,700,.05,.32*g,{to:300,attack:.002});tone(t,300,.10,.2*g,{to:180,type:'triangle',attack:.003})},
  // The edge, and off it goes.
  'blocks-beside'(t,g){puff(t,760,.05,.28*g,{to:320,attack:.002});tone(t,392,.34,.13*g,{to:150,type:'triangle',attack:.01})},
  'blocks-done'(t,g){[0,2,4,0,2,4,7,8].forEach((k,i)=>{tone(t+i*.10,major[k],.16,.08*g,{type:'triangle',attack:.01});chime(t+i*.10,major[k],.5,.055*g)})},
  'blocks-tidy'(t,g){for(let i=0;i<7;i++)tone(t+i*.11,330+i*50,.09,.09*g,{to:520+i*60,type:'triangle',attack:.01})},
  'blocks-sneak'(t,g){[0,.28,.56,.84].forEach((d,i)=>tone(t+d,[196,185,208,196][i],.13,.12*g,{type:'triangle',attack:.02}))},
  'blocks-click'(t,g,{n=0}={}){puff(t,1900+80*n,.025,.20*g,{q:2.4,attack:.002});tone(t,420+45*n,.035,.06*g,{type:'triangle',attack:.002})},
  'blocks-steam'(t,g){puff(t,2600,.16,.10*g,{to:3400,q:.7,attack:.03});tone(t,1250,.13,.035*g,{to:1500,attack:.02})},
  'blocks-aim'(t,g){tone(t,620,.03,.05*g,{type:'triangle',attack:.004})},
  'blocks-roll'(t,g){chime(t,1760,.3,.07*g);for(let i=0;i<8;i++)puff(t+.05+i*.09,460-i*14,.09,.10*g*(1-i*.09),{q:1.3,attack:.02})},
  'blocks-kick'(t,g){chime(t,1480,.25,.09*g);puff(t,800,.05,.2*g,{to:400,attack:.002})},
  'blocks-march'(t,g,{n=0}={}){puff(t,n%2?900:700,.035,.16*g,{q:1.8,attack:.002});tone(t,n%2?330:262,.06,.07*g,{type:'triangle',attack:.004})},
  'blocks-spring'(t,g){tone(t,180,1.1,.18*g,{to:1500,type:'triangle',attack:.01,trill:17});[0,.12,.22].forEach(d=>chime(t+d,880+d*900,.5,.07*g))},
  'blocks-robot-end'(t,g){[4,2,4,7].forEach((k,i)=>{tone(t+i*.14,major[k]*.5,.11,.12*g,{type:'triangle',attack:.006});tone(t+i*.14,major[k],.08,.05*g,{type:'triangle',attack:.006})})},
  'blocks-robot-flop'(t,g){tone(t,420,.55,.11*g,{to:120,type:'triangle',attack:.01,trill:6});puff(t+.55,420,.10,.28*g,{to:180,attack:.004})},
  'blocks-toy'(t,g){tone(t,1100,.09,.10*g,{to:1650,type:'triangle',attack:.01});tone(t+.10,1500,.10,.08*g,{to:900,type:'triangle',attack:.01})}
});

const milk=0xfff3dc,ink=0x3a2c33,wood=0xd6a061,colors=[0x19a5b4,0xff8fb0,0xe2475c,0x74bf52,0x4f8fd0,0xff9d3c,0x9e7abd],golden=0xffcf24;
const P={marble:0,robot:1,left:2,right:3,key:4,toy:5,heli:7,rotor:8,rope:9,shade:10,plate:11,flag:12,ring:13,hand:14};
// One cube, white, with a paw on every side: the white is painted in the colour of each, the paws are not.
function cube(){
  const g=new T.Group(),s=size*.97,pos=[],nor=[],col=[],v=new T.Vector3();box(g,0xffffff,0,size/2,0,s,s,s);
  for(let k=0;k<4;k++){const q=group(g,0,size/2,0,k*half);ball(q,milk,0,-.012,s/2,.022,.017,.004);for(let j=0;j<3;j++)ball(q,milk,(j-1)*.020,.016+(j===1?.007:0),s/2,.0085,.010,.004)}
  g.updateMatrixWorld(true);const N=new T.Matrix3();
  g.traverse(m=>{if(!m.isMesh)return;const a=m.geometry.index?m.geometry.toNonIndexed():m.geometry,c=m.material.color,b=a.attributes;N.getNormalMatrix(m.matrixWorld);
    for(let i=0;i<b.position.count;i++){v.fromBufferAttribute(b.position,i).applyMatrix4(m.matrixWorld);pos.push(v.x,v.y,v.z);v.fromBufferAttribute(b.normal,i).applyMatrix3(N).normalize();nor.push(v.x,v.y,v.z);col.push(c.r,c.g,c.b)}});
  const o=new T.BufferGeometry();for(const [id,l] of [['position',pos],['normal',nor],['color',col]])o.setAttribute(id,new T.Float32BufferAttribute(l,3));return o
}
function models(){
  const list=[];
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
  // The helicopter: a round one with two eyes, it looks where its cube goes.
  list.push(g=>{ball(g,0xe2475c,0,.105,0,.072,.058,.064);ball(g,0xe2475c,0,.105,0,.050,.063,.050);box(g,0xe2475c,.105,.118,0,.110,.022,.020);box(g,golden,.165,.140,0,.026,.062,.010);
    ball(g,0xcdeaf5,-.030,.112,.034,.046,.040,.036);for(const k of [0,1]){ball(g,0xffffff,-.052+k*.040,.120,.062-k*.002,.017,.021,.010);ball(g,ink,-.050+k*.040,.116,.072-k*.002,.0085,.0105,.006)}rod(g,ink,[-.050,.088,.060],[-.026,.084,.062],.004);rod(g,ink,[-.026,.084,.062],[-.006,.090,.060],.004);
    for(const k of [-1,1]){rod(g,golden,[-.060,.040,k*.045],[.060,.040,k*.045],.006);rod(g,golden,[-.02,.042,k*.045],[-.01,.070,k*.030],.005);rod(g,golden,[.03,.042,k*.045],[.02,.070,k*.030],.005)}rod(g,ink,[0,.155,0],[0,.188,0],.006)});
  list.push(g=>{box(g,milk,0,0,0,.31,.006,.026);box(g,milk,0,.001,0,.026,.006,.31);ball(g,golden,0,.004,0,.016)});
  // From its hook down to the cube.
  list.push(g=>{rod(g,ink,[0,0,0],[0,-.030,0],.004);box(g,golden,0,-.036,0,.070,.012,.030)});
  list.push(g=>{box(g,0x4a3442,0,.0015,0,1,.003,1)});
  list.push(g=>{box(g,0x74bf52,0,.007,0,.30,.014,.24);for(const x of [-1,1])for(const z of [-1,1])cyl(g,0x8fd36c,x*.115,.018,z*.085,.018,.018,.010,8)});
  list.push(g=>{rod(g,wood,[0,0,0],[0,.20,0],.006);ball(g,golden,0,.205,0,.013);box(g,0xe2475c,.052,.162,0,.095,.066,.004);ball(g,milk,.050,.156,.003,.016,.013,.003);for(const k of [-1,0,1])ball(g,milk,.050+k*.015,.176+(k?0:.006),.003,.006,.007,.003)});
  list.push(g=>{torus(g,0xffe98a,0,0,0,.10,.010).rotation.x=half});
  // A yellow glove, like the button, that shows how it is done: one finger, down.
  list.push(g=>{ball(g,golden,0,.075,0,.040,.036,.026);rod(g,golden,[-.014,.06,.004],[-.014,-.004,.004],.0125);ball(g,golden,-.014,-.006,.004,.013);for(let i=0;i<3;i++)ball(g,0xf0b41c,.006+i*.013,.048+i*.005,.014,.0105,.014,.012);ball(g,golden,-.040,.060,.006,.012,.022,.012);cyl(g,0xe2475c,.004,.116,0,.030,.030,.022,8)});
  return list
}

export function blocksParts({scene,reduced,tools,models:who}){
  const set=pieces(scene,models(),'Nursery blocks',tools.seen),V={x:0,y:0,z:0},H={};let time=0,land=9,march=0,wag=0,spin=0,hum=0,ring=9,rx=0,ry=0,face=1,told=9;
  const mat=new T.MeshLambertMaterial({vertexColors:true}),cubes=new T.InstancedMesh(cube(),mat,most+3),M=new T.Matrix4(),K=new T.Color(),tint=[];
  mat.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('#include <color_vertex>','vColor=dot(color,vec3(1.))>2.98?instanceColor:color;')};mat.customProgramCacheKey=()=>'tower-cubes';
  for(let i=0;i<most+3;i++)cubes.setColorAt(i,K.setHex(colors[0]));
  cubes.name='Tower cubes';cubes.frustumCulled=false;cubes.receiveShadow=true;cubes.castShadow=false;cubes.visible=false;cubes.count=0;scene.add(cubes);
  const rnd=(i,k)=>{const v=sin(i*91.7+k*37.1)*917.3;return v-floor(v)};
  let count=0;
  function put(color,x,y,z,ry=0,rx=0,rz=0,s=1,sy=s){place(M,x,y,z,ry,rx,rz,s,sy,s);cubes.setMatrixAt(count,M);if(tint[count]!==color){tint[count]=color;cubes.setColorAt(count,K.setHex(color));cubes.instanceColor.needsUpdate=true}count++}
  // How a tower falls: each from where it stood, over to the side it leans to, up a little, and it hops on the floor.
  function falling(i,g,t,o){
    const {tw}=g,x0=tower.x+middle(tw.list,i),y=i*size,a=tw.dir+(rnd(i,1)-.5)*(tw.mode===STRUCK?1.5:1.7),v=(tw.mode===STRUCK?.75:.30)+.075*i+.35*rnd(i,2),late=tw.mode===FELL?.012*(tw.n-i):0,u=max(0,t-late),up=(tw.mode===STRUCK?1.1:.25)+.9*rnd(i,3),G=7.5;
    const T=(up+sqrt(up*up+2*G*y))/G,hop=.30,way=min(u,T)+min(hop,max(0,u-T))*.5;let h=0;if(u<T)h=y+up*u-G/2*u*u;else if(u<T+hop){const w=(u-T)/hop;h=.10*4*w*(1-w)}
    let x=x0+sin(a)*v*way,q=tower.z+cos(a)*v*way;x=min(9.35,max(7.5,x));q=min(-2.6,max(-5.05,q));const roll=(1-exp(-2.2*u))*(3+5*rnd(i,4)),k=soft((u-T)/hop);
    o.x=x;o.y=max(0,h);o.z=q;o.rx=(roll*(1-k)+round(roll/half)*half*k*(1-k))*(1-k);o.ry=rnd(i,5)*6*min(1,u*2);return o
  }
  const O={};
  function home(i,x,y,z,t){const u=soft((t-i*.045)/.42);return [mix(x,chest.x+.05,u),mix(y,.10,u)+.55*4*u*(1-u),mix(z,chest.z,u),1-.75*soft((u-.7)/.3)]}
  const hue=(tw,i)=>tw.gold>>i&1?golden:colors[i%colors.length],above={girl:.17,dog:.115,cat:.075,red:.075},W=new T.Vector3(),N={x:0,y:0,z:0};
  // Where a cube lies on his head: over the head itself, wherever he holds it just now.
  function crown(h,b){
    const m=who&&who[h],j=m&&joint(m,'Head');if(j){j.getWorldPosition(W);if(abs(W.x-b.x)<.7&&abs(W.z-b.z)<.7){N.x=W.x;N.y=W.y+above[h];N.z=W.z;return N}}
    const f=h==='girl'?0:h==='dog'?.24:.18;N.x=b.x+sin(b.heading)*f;N.z=b.z+cos(b.heading)*f;N.y=(h==='girl'?1.30:h==='dog'?.80:.44)+(b.y||0);return N
  }
  // The castle of the old walk lies just there: it is put away as long as anybody builds.
  let castle=null,put_=false,since=0;
  function room(g,dt){
    const on=g.tw.n>0||g.build.on||Object.keys(g.team).length>0;
    if(on&&!castle&&(since-=dt)<0){since=1;castle=scene.getObjectByName('Toy castle')||null}
    if(!castle)return;if(on){if(castle.visible){castle.visible=false;put_=true}}else if(put_){put_=false;if(tools.seen(8.19,-3.53)&&g.inside())castle.visible=true}
  }
  function building(g,w){
    const {tw,crane,build}=g,list=tw.list,s=strain(list),shaky=max(0,abs(s)-.55),lean=tilt(list),breathe=tw.mode===FELL&&!tw.roared,off=tw.mode===FELL?tw.t-breath:tw.t;
    // It never stands quite still any more once it is crooked, and it swings after every cube.
    let sway=reduced?0:.010*shaky*sin(time*3.4)+(.010+.03*shaky)*sin(land*19)*exp(-land*4.5);
    if(breathe)sway=(s>0?-1:1)*(.045*sin(tw.t*9.5)*max(0,1-tw.t/.62)-.10*soft((tw.t-.5)/.45)*soft((tw.t-.5)/.45));
    count=0;
    for(let i=0;i<tw.n;i++){
      const c=hue(tw,i);
      if(tw.mode===STANDS||breathe){const a=lean-sway*(i+1)/tw.n,sq=i===tw.n-1&&land<.2?1-.20*sin(land*5*PI):1,y=i*size;put(c,tower.x+middle(list,i)-sway*(i+.5)*size*(i+1)/tw.n,y*cos(a),tower.z,.10*sin(i*3.7),0,-a,1,sq)}
      else if(tw.mode===TIDY){const [x,y,z,k]=home(tw.n-i,tower.x+middle(list,i),i*size,tower.z,tw.t);put(c,x,y,z,tw.t*3,0,0,k)}
      else{
        falling(i,g,off,O);
        // One of them stays on the head of whoever has built it.
        const b=tw.mode===FELL&&i===tw.n-1?w.body(tw.by):null,wait=tw.mode===FELL?2.75:2.4;
        if(b){
          const u=min(1,off/.55),T1=1.9,q=crown(tw.by,b),X=q.x+.34*sin(b.heading+1.2),Z=q.z+.34*cos(b.heading+1.2);
          if(off<T1){const x=tower.x+middle(list,i);put(c,mix(x,q.x,u),mix(tw.n*size,q.y,u)+.25*4*u*(1-u),mix(tower.z,q.z,u),b.heading+.4+(1-u)*5,0,(1-u)*4+.10*sin(off*11),1);continue}
          const k=min(1,(off-T1)/.45);if(off<wait){put(c,mix(q.x,X,k),q.y*(1-k*k),mix(q.z,Z,k),b.heading+.4,0,k*half*2);continue}O.x=X;O.z=Z;O.y=0;O.rx=0;O.ry=b.heading+.4
        }
        if(off>wait){const [x,y,z,k]=home(i,O.x,O.y,O.z,off-wait);put(c,x,y,z,O.ry+off*2,0,0,k)}else put(c,O.x,O.y+(O.rx%PI?.02:0),O.z,O.ry,O.rx,0)
      }
    }
    // ---- What falls just now
    for(const f of g.flights){
      if(f.n<tw.n&&!f.miss||count>=most+3)continue;const c=colors[f.n%colors.length],u=min(1,f.t/f.T),y=mix(f.y,f.to,u*u),t=f.t-f.T;
      if(!f.miss||t<0){put(c,f.x,y,tower.z,0,0,0);continue}
      const b=w.body(f.h);if(!b)continue;const k=min(1,t/.55),v=max(0,min(1,(t-.55)/.55)),q=crown(f.h,b);
      if(t<.55)put(c,mix(f.x,q.x,k),mix(f.to,q.y,k)+(.30+.12*(f.to<.4?1:0))*4*k*(1-k),mix(tower.z,q.z,k),k*3,k*5,-f.side*k*4);
      else put(c,q.x+.36*v*sin(b.heading+.9),max(0,q.y*(1-v*v)),q.z+.36*v*cos(b.heading+.9),3+v,5+v*4,0,1-.9*soft((v-.75)/.25))
    }
    // ---- The helicopter, the cube on its hook, the shadow under it
    const on=tw.mode===STANDS&&(!!crane.who||g.flights.some(f=>f.t<.5))&&tw.n<most||false,room=tw.mode===STANDS&&tw.n<most&&(crane.who||land<1.2);
    for(const i of [P.heli,P.rotor,P.rope,P.shade,P.hand])set.hide(i);
    if(crane.who&&tw.mode===STANDS&&crane.n===tw.n){
      const c=g.hanging(H),y=c.y+c.up,weak=c.weak,way=c.x-rx;rx=c.x;ry=y;if(abs(way)>1e-4)face+=((way>0?-1:1)-face)*.12;
      const hx=c.x-c.swing*.16,buzz=.006*sin(time*31)*(1+3*weak),dip=.035*weak*abs(sin(time*13));
      spin+=(1-.45*weak*(.5+.5*sin(time*17)))*.62;
      put(colors[crane.n%colors.length],c.x,y-dip,tower.z,0,0,c.swing);
      set.show=1;place(set.at(P.rope),c.x,y+size+.045-dip,tower.z,0,0,c.swing);
      copter(hx,y+size+.012+buzz-dip,weak);
      // Its shadow: on the topmost cube as much of it as lies over it, or on the floor.
      const top=g.top(),d=c.x-top,over=size-abs(d),n=tw.n;
      if(n&&over>.004)place(set.at(P.shade),top+d/2,n*size+.0015,tower.z,0,0,0,over*.96,1,size*.96);else place(set.at(P.shade),c.x,n?.001:abs(d)<.13?.0145:.001,tower.z,0,0,0,size,1,size);
      if(build.on&&build.hint&&crane.who===w.me()&&!reduced){const near=abs(d)<.06?1:0,k=near?1-.05*abs(sin(time*16)):1;place(set.at(P.hand),top+.018,n*size+.05+(near?0:.03*abs(sin(time*5))),tower.z+.09,0,0,0,1.15*k)}
      told=0
    }else if(told<.75&&(told+=g.dt)&&tw.mode===STANDS){
      // Empty it flies off to fetch the next one.
      const u=min(1,told/.75);spin+=.62;copter(rx+face*-.9*u*u,ry+size+.012+.10*u,0,1-.6*soft((u-.6)/.4))
    }
    if(tw.n>0&&tw.mode!==TIDY||room||build.on)place(set.at(P.plate),tower.x,0,tower.z,0);else set.hide(P.plate);
    if(tw.n>=most&&tw.mode===STANDS)place(set.at(P.flag),g.top()+sway*-.5*size*most,most*size-.004,tower.z,.25*sin(time*3),0,-lean,1);else set.hide(P.flag);
    ring+=g.dt;if(ring<.45&&tw.mode===STANDS&&tw.n){const u=ring/.45;place(set.at(P.ring),g.top(),(tw.n-1)*size+.05,tower.z,0,0,0,.9+1.7*soft(u),1-u*.9,.9+1.7*soft(u))}else set.hide(P.ring);
    cubes.count=count;cubes.visible=count>0&&(!tools.seen||tools.seen(tower.x,tower.z));if(count)cubes.instanceMatrix.needsUpdate=true
  }
  function copter(x,y,weak,s=1){place(set.at(P.heli),x,y,tower.z,-.10,0,.10*sin(time*4)+face*.10,s*(face>=0?1:-1),s,s);place(set.at(P.rotor),x,y+.190*s,tower.z,spin*2.3,0,0,s);
    if((hum-=1)<=0){hum=8;tools.play(weak>.05?'blocks-weak':'blocks-rotor',{x,z:tower.z},.8)}}
  function update(dt,t,g,w,camera){
    if(!g||!g.tw)return;time+=dt;land+=dt;g.dt=dt;g.now.aspect=camera.aspect;room(g,dt);building(g,w);
    // ---- What runs by itself
    const a=g.runs[MARBLE],b=g.runs[ROBOT];let p=g.where(a,V);const roll=a.on?a.t*min(6,p.v*14):0,back=g.drawn();
    // The marble goes back with the paw, straight away from the tower, and trembles there.
    if(back>0){const x=homes[0].x-tower.x,z=homes[0].z-tower.z,l=sqrt(x*x+z*z),d=.27*back+.006*sin(time*50)*back*(g.wind.t>1.6?2.2:1);place(set.at(P.marble),p.x+x/l*d,.058,p.z+z/l*d,.4,-back*4.5,0)}
    else place(set.at(P.marble),p.x,.058,p.z,p.a,roll,0);
    p=g.where(b,V);const go=g.rolling(b),wind=g.wind.i===ROBOT,hard=wind?min(1.15,g.wind.t/g.steam()):0,ph=time*(b.on===4?6:13),wild=(b.on===3||b.on===5)&&go,over=b.on&&!go?b.t-(b.path.length-1)/30:0;
    const flop=b.on===2||b.on===3||b.on===5?soft(over/.35):0,dance=b.on===1&&over>0&&over<2.6?1:0,jig=wind&&hard>.45?(hard-.45)*.11*abs(sin(time*(9+7*hard))):0,y=.072+(go?.012*abs(sin(ph)):0)+(wild?.12*abs(sin(time*9)):0)+(dance?.05*abs(sin(time*10)):0)+(wind?.004*sin(time*60)*hard+jig:0),turn=(b.on?p.a:.15)+(dance?over*7:0)+(wild?time*6:0)+(wind?.10*sin(time*37)*hard:0),lie=flop*half;
    const tilt=(go?.09*sin(ph):0)+(wind?.10*sin(time*43)*hard*hard:0);place(set.at(P.robot),p.x,y*(1-.35*flop),p.z,turn,lie,tilt,1+(wind?.05*hard*hard:0),(1+(wind?.05*hard*hard:0))*(1-(wind?.06*hard*abs(sin(time*20)):0)));
    for(const k of [0,1]){const swing=go||dance?.55*sin(ph+k*PI):flop?.5*sin(over*20+k*PI)*max(0,1-over*.5):0;place(set.at(P.left+k),p.x,(y+(go?.012*max(0,sin(ph+k*PI)):0))*(1-.35*flop),p.z,turn,lie+swing*.5,tilt*.4)}
    wag+=dt*(wind?6+10*hard:go?wild?-30:-5:0);const kx=sin(turn)*-.048,kz=cos(turn)*-.048;place(set.at(P.key),p.x+kx*(1-flop),y*(1-.35*flop)+.13*(1-flop)+.05*flop,p.z+kz*(1-flop),turn,lie,wag,wind?1.25:1);
    if(go&&(march-=dt)<0){march=wild?.10:.24;tools.play('blocks-march',p,.8,{n:floor(time*4)})}
    g.toss.items.forEach((o,i)=>{
      const q=g.toss.where(o,V),m=set.at(P.toy+i),c=o.who&&w.body(o.who);
      if(o.kind===0)place(m,q.x,q.y,q.z,i?-.25:.3,0,.03*sin(time*1.3+i));else if(o.kind===3)place(m,q.x,.015,q.z,o.x*9,0,0);else if(o.kind===2)place(m,q.x,q.y,q.z,time*4,time*10,0);
      else if(o.kind===4)place(m,q.x+(c?sin(c.heading)*(o.who==='girl'?-.02:.26):0),q.y-(o.who==='girl'?.06:.04),q.z+(c?cos(c.heading)*(o.who==='girl'?-.02:.26):0),(c?c.heading:0)+.3*sin(o.t*9)*max(0,1-o.t*.4),0,.16*sin(o.t*8)*max(0,1-o.t*.3));
      else place(m,q.x,q.y-.10,q.z,(c?c.heading:0)+half*.7,.10*sin(time*9),.25)
    });
    set.mesh.visible=set.out()
  }
  const voice=h=>max(0,heroes.indexOf(h)),floors=n=>n+(n%10===1&&n%100!==11?' этаж':n%10>1&&n%10<5&&(n%100<12||n%100>14)?' этажа':' этажей');
  function event(what,d,q){
    const at={x:d.x===undefined?tower.x:d.x,z:d.z===undefined?tower.z:d.z};
    if(what==='bring')q.play('blocks-bring',at,.8);
    else if(what==='let')q.play('blocks-let',at,1);
    else if(what==='block'){
      land=0;if(!d.q){ring=0;q.play('blocks-neat',at,1,{n:d.n-1});q.burst('stars',d.x,d.y,d.z+.06,d.gold?1:.45)}else q.play('blocks-put',at,1,{n:d.n-1});
      if(d.gold){q.play('blocks-gold',at,1);q.burst('hearts',d.x,d.y+.1,d.z)}if(abs(d.s)>.6)q.play('creak',at,.5+.5*min(1,abs(d.s)))
    }
    else if(what==='done'){land=0;q.play('blocks-neat',at,1,{n:7});q.play('blocks-done',at,1);q.play('fanfare',at,1);q.burst('stars',d.x,d.y+.15,d.z);q.burst('hearts',d.x,d.y,d.z)}
    else if(what==='sway'){q.play('blocks-sway',at,1);q.play('gasp',at,.6)}
    else if(what==='crash'){const k=min(1,.5+d.n/20);q.play('blocks-crash',at,k);q.burst('puffs',d.x,.3,d.z,.9);q.burst('puffs',d.x+.3,.2,d.z+.2,.7);q.burst('stars',d.x,d.y+.2,d.z,.6)}
    else if(what==='beside'){q.play('blocks-beside',at,1);q.burst('puffs',d.x,d.y+.05,d.z,.3)}
    else if(what==='own'){q.play('blocks-own',at,1);const h=d.h==='girl'?1.3:d.h==='dog'?.8:.45;q.burst('stars',d.x,h,d.z,.7)}
    else if(what==='result'){if(d.n>0)q.say(d.why==='top'?'До потолка! Ура!':d.record?'Рекорд: '+floors(d.n)+'!':floors(d.n)+'!',3);else q.say('Ой, мимо!',2)}
    else if(what==='tidy')q.play('blocks-tidy',at,.8);
    else if(what==='sneak')q.play('blocks-sneak',at,1);
    else if(what==='shoo'){if(d.h==='dog')q.woof(.7);else if(d.h!=='robot'&&d.h!=='girl')q.meow(d.h,.8)}
    else if(what==='voice'){if(d.h==='dog')q.woof(1);else if(d.h!=='girl')q.meow(d.h,1);else q.play('gasp',at,1)}
    else if(what==='click')q.play('blocks-click',at,1,{n:d.n});
    else if(what==='steam'){q.play('blocks-steam',at,1);q.burst('puffs',d.x,.36,d.z,.25)}
    else if(what==='aim')q.play('blocks-aim',at,1);
    else if(what==='run'){if(d.i===MARBLE)q.play(d.was?'blocks-kick':'blocks-roll',at,1);else if(d.on===3||d.on===5)q.play('blocks-spring',at,1)}
    else if(what==='stop'){q.play(d.on===1?'blocks-robot-end':'blocks-robot-flop',at,1);if(d.on===1)q.burst('stars',d.x,.4,d.z,.6)}
    else if(what==='item')q.play(d.kind===2?'whoosh':'blocks-toy',at,d.kind===0?.5:.9);
    else if(what==='hit')q.play('oof',at,.7);
    else if(what==='film'){if(d.kind==='laugh')q.play('giggle',at,.6,{voice:voice(d.h)});else if(d.kind==='bonk')q.play('oof',at,.7);else if(d.kind==='oi')q.play('gasp',at,.5);else if(d.kind==='shake')q.play('flaps',at,.6);else if(d.kind==='buried'){q.play('oof',at,.8);q.burst('stars',d.x,d.h==='girl'?1:.5,d.z,1);laughs.push({t:1.45,h:d.h,at})}}
  }
  const laughs=[];
  return {update(dt,t,g,w,camera){for(let i=laughs.length;i--;)if((laughs[i].t-=dt)<0){const l=laughs.splice(i,1)[0];tools.play('giggle',l.at,1,{voice:voice(l.h)})}update(dt,t,g,w,camera)},event,clear(){set.clear();cubes.visible=false;laughs.length=0;told=9;put_=false;castle=null},things:set,dispose(){set.clear();cubes.visible=false}}
}
