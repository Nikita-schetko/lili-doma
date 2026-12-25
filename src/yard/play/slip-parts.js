import * as T from 'three';
import {sculpt} from '../items.js';
import {floorY} from '../layout.js';
import {heightAt} from '../terrain.js';
import {makeBatch,globe,carrot,stick,coal,flag,rgb,spring,smooth,clamp,mix} from './snow-things.js';
import {at,place,stripes,lasts,FOOT,FULL,GREEN,down,home,post as sign} from './slip-run.js';
import {men} from './slip-films.js';

// Down the hill without a sledge: what one sees and hears of it, see slip.js. At rest it is one mesh, the
// icy strip with the four stripes below and the board above. Everything that moves is a second one, and
// that is there only while somebody slides or a flag stands: snowmen, snow that flies, lines of wind.
const {PI,sin,cos,abs,min,max,hypot,exp,random}=Math,tau=PI*2,dyes={girl:0xff6fa0,dog:0x3f86c4,cat:0x2fb7c4,red:0xff8a2a},names={girl:'Девочка',dog:'Лили',cat:'Винтер',red:'Рыжик'};
const balls={girl:.40,dog:.33,cat:.24,red:.24};
const lineDyes=[0x7fb8ef,0x5cc26a,0xff9a3c,0xffc21a];

// ---- The ground: ice, stripes, little poles beside them, the board
function strip1(){
  const pos=[],nor=[],col=[],idx=[],c=new T.Color(),p={x:0,z:0},v=(s,u,up,k,a)=>{place(s,u,p);pos.push(p.x,heightAt(p.x,p.z)+floorY+up,p.z);nor.push(0,1,0);col.push(k.r,k.g,k.b,a);return pos.length/3-1};
  const quad=(a,b,d,e)=>idx.push(a,b,d,b,e,d),west=s=>mix(1.12,2.16,smooth((s+20)/8.5)),east=s=>mix(2.98,5.32,smooth((s+20)/8.5));
  const cols=9,rows=56,s0=-24.95,s1=FOOT+1.0,ice=rgb(0x9fcdf3),pale=rgb(0xe9f6ff);
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const s=mix(s0,s1,j/rows),k=i/cols,edge=min(1,min(k,1-k)*7)*min(1,min(j,rows-j)/3.5),w=.5+.5*sin(i*2.4+sin(s*.5)*1.3);c.copy(ice).lerp(pale,.75*w*w);
    const n=v(s,mix(west(s),east(s),k),.030,c,.80*edge);if(i&&j)quad(n-cols-2,n-1,n-cols-1,n)
  }
  // The stripes one can reach: blue, green, orange, gold.
  stripes.forEach((s,k)=>{const w=k===3?.26:.13;c.set(lineDyes[k]);let o=-1;for(let i=0;i<=16;i++){const u=mix(2.16,5.32,i/16),e=i===0||i===16?0:.9,a=v(s-w,u,.022,c,e),b=v(s+w,u,.022,c,e);if(i)quad(o,o+1,a,b);o=a}});
  const flatMesh={pos,nor,col,idx};
  const add=(g,x,y,z)=>{const o=flatMesh.pos.length/3,a=g.attributes;for(let i=0;i<a.position.count;i++){flatMesh.pos.push(a.position.getX(i)+x,a.position.getY(i)+y,a.position.getZ(i)+z);flatMesh.nor.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));flatMesh.col.push(a.color.getX(i),a.color.getY(i),a.color.getZ(i),1)}for(let i=0;i<g.index.count;i++)flatMesh.idx.push(g.index.getX(i)+o);g.dispose()};
  stripes.forEach((s,k)=>{for(const u of [5.46]){const m=sculpt(),q=at(s,u),h=.42+.10*k;m.add(new T.CylinderGeometry(.022,.026,h,6,5,true).translate(0,h/2,0),0xffffff,(p,n,c)=>{if(sin(p.y*42)>0)c.set(lineDyes[k])},.12);m.add(k===3?starry(.13):new T.SphereGeometry(.055,8,6).translate(0,h+.03,0),lineDyes[k],null,.16);
    if(k===3)m.parts[1].rotateY(down+PI).translate(0,h+.10,0);add(m.merge(),q.x,heightAt(q.x,q.z)+floorY-.02,q.z)}});
  const q=at(sign[0],sign[1]),b=board();b.rotateY(Math.atan2(home.x-q.x,home.z-q.z));add(b,q.x,heightAt(q.x,q.z)+floorY-.02,q.z);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,4));g.setIndex(idx);g.computeBoundingSphere();return g
}
const flat=(pts,deep)=>{const g=new T.ExtrudeGeometry(new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1]))),{depth:deep,bevelEnabled:false,curveSegments:4}).translate(0,0,-deep/2),n=[];for(let i=0;i<g.attributes.position.count;i++)n.push(i);g.setIndex(n);return g};
const starry=r=>flat(Array.from({length:10},(_,i)=>{const a=i/10*tau+PI/2,q=i%2?r*.46:r;return [cos(a)*q,sin(a)*q]}),.04);
// A slope, a child on her bottom with her arms up, an arrow: one understands it without reading.
function board(){
  const m=sculpt(),wood=0xc98645,y=.98,z=.028;m.add(new T.CylinderGeometry(.03,.036,.9,7).translate(0,.42,-.02),wood,null,.2);
  m.add(new T.BoxGeometry(.72,.56,.04).translate(0,y,0),wood,null,.1);m.add(new T.BoxGeometry(.65,.49,.012).translate(0,y,.02),0x8fd0f2,null,0);
  const part=(pts,c,d=.012)=>m.add(flat(pts,d).translate(0,y,z+d),c,null,0);
  part([[-.325,.10],[-.12,.06],[.12,-.12],[.325,-.17],[.325,-.245],[-.325,-.245]],0xffffff);
  const rod=(x0,y0,x1,y1,w,c)=>{const l=hypot(x1-x0,y1-y0),g=new T.BoxGeometry(l+w,w,.016).rotateZ(Math.atan2(y1-y0,x1-x0)).translate((x0+x1)/2,y+(y0+y1)/2,z+.022);m.add(g,c,null,0)};
  rod(-.04,.045,-.075,.135,.085,0xff6fa0);rod(-.03,.035,.10,-.015,.05,0x4a5d9c);rod(-.08,.14,-.17,.215,.032,0xff6fa0);rod(-.065,.14,.02,.225,.032,0xff6fa0);
  m.add(new T.CylinderGeometry(.052,.052,.022,14).rotateX(PI/2).translate(-.085,y+.205,z+.02),0xffdcc3,null,0);m.add(new T.CylinderGeometry(.058,.058,.016,14).rotateX(PI/2).translate(-.092,y+.222,z+.016),0x94724d,null,0);
  rod(.12,.09,.24,.0,.03,0xe8483b);part([[.285,-.035],[.185,.0],[.255,.075]],0xe8483b,.03);return m.merge()
}

export function slipParts({season='winter',lightDevice=false,models={}}){
  if(season!=='winter')return {};
  const root=new T.Group();root.name='Slip';
  const geo=strip1(),mat=new T.MeshLambertMaterial({vertexColors:true,transparent:true,alphaTest:.03}),ground=new T.Mesh(geo,mat);ground.name='SlipIce';ground.receiveShadow=false;ground.renderOrder=1;root.add(ground);
  const batch=makeBatch('SlipThings',7000,9500,3),ball=globe(lightDevice?12:16,lightDevice?8:11),crumb=globe(5,4,0),nose=carrot(),arm=stick(),eye=coal(),cloth=flag();root.add(batch.mesh);
  const white=rgb(0xffffff),wind=rgb(0xffffff),M=new T.Matrix4(),S=new T.Vector3(),tones={};for(const h in dyes)tones[h]=rgb(dyes[h]);
  // Snow that flies: crumbs and soft puffs.
  const N=lightDevice?90:170,bits=Array.from({length:N},()=>({on:false}));let next=0,alive=0;
  function toss(x,y,z,vx,vy,vz,r,life,soft=false,wait=0){const b=bits[next];next=(next+1)%N;Object.assign(b,{on:true,x,y:y+heightAt(x,z),z,vx,vy,vz,r,life,age:0,soft,wait,a:random()*6});alive=max(alive,life+wait)}
  function crown(n,x,y,z,out,up,size=.035){for(let i=0;i<n;i++){const a=(i+random())/n*tau,v=out*(.4+.8*random());toss(x+cos(a)*.15,y,z+sin(a)*.15,cos(a)*v,up*(.4+.8*random()),sin(a)*v,size*(.5+random()),.7+.5*random())}}
  function cloud(n,x,y,z,out,size=.2){for(let i=0;i<n;i++){const a=(i+random())/n*tau,v=out*(.4+.7*random());toss(x+cos(a)*.1,y,z+sin(a)*.1,cos(a)*v,.3+.6*random(),sin(a)*v,size*(.7+.6*random()),.6+.35*random(),true)}}
  const heroes=['girl','dog','cat','red'],last={};let told=0,rush=0,note=0,flagAge=9,flagKey='';
  const modelOf=h=>h==='red'?models.red&&models.red():models[h];

  function snowman(a,h,b,t,noseAt){
    const q=men[h],age=a.t,up=heightAt(b.x,b.z)+b.y-floorY,c=cos(b.heading),n=sin(b.heading),j=a.hop||0,air=j>.14?sin(PI*(j-.14)/.86):0;
    // It is there with a plop, wobbles, and before the bang it swells.
    const full=a.left===undefined?0:smooth((.7-a.left)/.6),k=max(.2,spring(age*2.4+.12)),squash=1-.16*sin(PI*min(1,j/.2))*(j<.2?1:0)+.04*air,wide=(1/Math.sqrt(squash))*(1+.16*full+.03*sin(t*40)*full);
    const put=(shape,x,y,z,ry,rx,rz,sx,sy,sz,tone=white)=>batch.stamp(shape,batch.place(b.x+c*x+n*z,up+y,b.z-n*x+c*z,b.heading+ry,rx,rz,sx,sy,sz),tone);
    const r=q.r*k*wide,r2=q.r2*k*wide,y1=q.y*squash*k,y2=q.y2*squash*k,lean=.04*sin(t*3+q.r*9);
    put(ball,0,y1,0,.7,0,0,r,r*.94*squash,r);put(ball,lean*.5,y2,0,2.1,0,0,r2,r2*.96*squash,r2);
    for(const i of [0,1])put(eye,0,y2+(i?-.36:.22)*r2,r2*(i?.95:.98),0,0,0,.085*r2+.008,.085*r2+.008,.045*r2);
    // Two twigs that wave, wildly in the air.
    const s=r2*2.1,w=.5*sin(t*11)*(.3+.7*air);for(const e of [-1,1])put(arm,e*r2*.82,y2+.10*r2,0,0,.15,-e*(1.05-.55*air+w*e*.5),s,s,s);
    if(noseAt){M.copy(noseAt.matrixWorld);const z=h==='girl'?.62:h==='dog'?.95:.50;M.scale(S.set(z,z,z));batch.stamp(nose,M)}
  }
  function streaks(b,o,t,u0){
    // Lines of wind on both sides of whoever is in the middle and fast.
    const k=smooth((o.v-3)/1.8)*(1-smooth((abs(o.bal)-GREEN)/.25));if(k<.04||o.mode!=='sit')return;
    for(let i=0;i<7;i++){const w=(t*(1.7+.2*i)+i*.37)%1,side=i%2?1:-1,x=side*(.42+.10*((i*37)%5)),z=mix(1.5,-1.7,w),y=.22+.17*((i*53)%6),c=cos(down),n=sin(down),X=b.x+c*x+n*z,Z=b.z-n*x+c*z;
      batch.stamp(crumb,batch.place(X,heightAt(X,Z)+y,Z,down,-.2,0,.009,.009,.34),wind,.85*k*sin(PI*w))}
  }
  function update(dt,t,game,walk,camera){
    if(!game||!game.run)return;const run=game.run;game.now.aspect=camera.aspect;
    const e=camera.matrixWorld.elements,far=hypot(e[12]-29,e[14]-28);ground.visible=far<52;
    batch.begin();batch.eye(camera);
    for(const h of heroes){
      const a=run.acts[h],b=a&&game.body(h);if(!a||!b){last[h]=null;continue}const o=a.o,own=h===(walk.who==='cat'?walk.skin||'cat':walk.who),was=last[h];
      if(a.stage==='man'){const m=modelOf(h),p=m&&m.points&&m.points.nose;snowman(a,h,b,t,a.t>.12?p:null)}
      if(a.stage==='slide'&&dt>0){
        // Snow sprays from under him, much of it when he brakes, and two grooves of it when he goes fast.
        const fast=min(1,o.v/FULL),deep=o.s>FOOT?1:0,much=(8+26*fast*(o.mode==='sit'?abs(o.bal)*.9+.35:1.2)+40*deep*fast)*(lightDevice?.55:1);a.due=(a.due||0)+dt*much;
        while(a.due>1){a.due--;const s=random()<.5?-1:1,c=cos(down),n=sin(down),v=(.5+1.3*random())*(.4+fast);toss(b.x+c*s*.2-n*.1,.04,b.z-n*s*.2-c*.1,c*s*v+n*o.v*.5,(.5+1.3*random())*(.4+fast+.6*deep),-n*s*v+c*o.v*.5,.018+.03*random(),.55+.3*random());if(random()<.35+.3*deep)toss(b.x,.06,b.z,c*s*v*.6+n*o.v*.35,.4,-n*s*v*.6+c*o.v*.35,.13+.10*random(),.55,true)}
        if(own)streaks(b,o,t)
      }
      // Head over heels he winds himself up: a snowball with a head, a tail and boots.
      if(a.stage==='slide'&&o.mode==='roll'){
        const T=lasts.roll,k=smooth(o.mt/.45)*(1-smooth((o.mt-T+.14)/.14)),q=balls[h],r=q*(.55+.45*k);
        if(k>.05)batch.stamp(ball,batch.place(b.x,heightAt(b.x,b.z)+b.y-floorY+q*.92,b.z,b.heading,(b.tumble||0)*tau,0,r*k),white)
      }
      if(own&&a.stage==='slide'&&tools){rush+=dt;if(rush>.28){rush=0;tools.play('sled-rush',b,o.mode==='sit'?.9:.5,{n:Math.round(9*min(1,o.v/FULL))})}}
      // The shake a moment after the bang.
      if(a.stage==='boom'&&tools&&was&&was.stage==='boom'&&was.t<.62&&a.t>=.62){if(h==='girl'){tools.play('slide-shuh',b,.6);tools.play('giggle',b,.9,{voice:0})}else{tools.play('brr',b,.8);tools.play('flaps',b,.5)}crown(12,b.x,.4,b.z,1.4,1.2,.025)}
      const k=last[h]||(last[h]={});k.stage=a.stage;k.t=a.t
    }
    // The flag of the best one of this visit. It drops out of the sky and quivers.
    const f=run.best;if(f&&far<52){const key=f.who+f.s;if(key!==flagKey){flagKey=key;flagAge=0}flagAge+=dt;const q=at(f.s,f.u),w=min(1,flagAge/.4),s=2.3;batch.stamp(cloth,batch.place(q.x,heightAt(q.x,q.z)+floorY-.06+2.6*(1-w*w),q.z,down+PI/2+.25*sin(t*1.7)+.5*sin(flagAge*22)*exp(-flagAge*3),.10*sin(flagAge*26)*exp(-flagAge*4),0,s),tones[f.who]||white)}
    if(alive>0&&dt>0){
      alive-=dt;for(const b of bits){
        if(!b.on)continue;if(b.wait>0){b.wait-=dt;continue}b.age+=dt;if(b.age>=b.life){b.on=false;continue}
        const d=exp(-(b.soft?3:.6)*dt);b.vx*=d;b.vz*=d;b.vy=b.vy*d-(b.soft?.4:6)*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;const g=heightAt(b.x,b.z)+floorY+(b.soft?b.r*.5:b.r*.6);if(b.y<g){b.y=g;b.vx*=.6;b.vz*=.6;b.vy=0}
        const w=b.age/b.life;if(b.soft)batch.spot(b.x,b.y,b.z,b.r*(.6+1.1*w),puffy,.62*(1-w)*(1-w),0,8);else{const r=b.r*(1-.5*w*w);batch.stamp(crumb,batch.place(b.x,b.y,b.z,b.a,b.a,0,r),white,1)}
      }
    }
    batch.end()
  }
  const puffy=rgb(0xf4f9ff),voices={girl:0,dog:1,cat:2,red:3};let tools=null;
  function event(what,d,k){
    tools=k;const {x=home.x,y=.3,z=home.z,who}=d,own=!!who&&who===k.own(),v=voices[who]||0;
    switch(what){
      case 'call':k.play('hup',d,.8);if(d.first&&!own)k.say('Садись рядом!',2);break;
      case 'sit':k.play('slide-flump',d,.55);crown(6,x,.05,z,.8,.9,.025);cloud(3,x,.05,z,.7,.14);break;
      case 'ready':k.play('sled-wiggle',d,.8);k.play('sled-gulp',d,.6);break;
      case 'push':k.play('sled-push',d,.9);k.play('sled-whee',d,own?1:.6,{voice:v});crown(9,x,.05,z,1.1,1.3,.03);if(own&&told<3){told++;k.say(told===1?'Держи стрелку в зелёном!':'Греби руками!',2.6)}break;
      case 'paddle':k.play('slip-paddle',d,.9,{n:note++&3});crown(8,x,.06,z,1.1,1.1,.028);break;
      case 'kick':k.play('slide-scrape',d,.5);crown(5,x,.15,z,1,1.2,.025);break;
      case 'flip':k.play('gasp',d,.6);k.play(d.mode==='roll'?'slide-roll':d.mode==='lie'?'sled-spin':'sled-skid',d,.8);crown(16,x,.1,z,1.7,1.9,.035);cloud(6,x,.1,z,1.3,.2);if(own)k.say({back:'Ой, задом наперёд!',lie:'Ой, вверх ногами!',roll:'Кувырок!'}[d.mode],1.6);break;
      case 'knock':k.play('boing',d,.7);k.burst('stars',x,y+.4,z,.6);if(own)k.say('Бумс!',1);break;
      case 'upright':k.play('giggle',d,.5,{voice:v});if(d.was==='roll'){k.play('slide-flump',d,.5);crown(16,x,.3,z,1.7,1.8,.045);cloud(6,x,.3,z,1.3,.2)}break;
      case 'man':k.play('sled-pop',d,1,{n:v});k.play('slip-man',d,.8);crown(20,x,.3,z,1.6,2.2,.04);cloud(10,x,.35,z,1.5,.26);if(own)k.say('Ты снеговик! Прыгай!',2.4);break;
      case 'hop':k.play('slip-hop',d,.7,{n:v});crown(5,x,.04,z,.8,.7,.022);break;
      case 'bump':k.play('boing',d,.9);k.burst('stars',x,y+.8,z,1);break;
      case 'bang':k.play('sled-crash',d,.9);k.play('slip-bang',d,1);k.burst('snow',x,.5,z,1.3);crown(34,x,.5,z,2.5,3.1,.055);cloud(14,x,.5,z,2,.34);if(own&&k.glass)k.glass(.35);break;
      case 'flag':k.play('slip-flag',d,.8);crown(8,x,.05,z,.9,1.2,.025);if(d.mine)k.say('Твой флажок! Кто дальше?',2.6);break;
      case 'win':k.play('sled-tada',d,.9);k.hearts(x,y+1,z);k.say(d.mine?'Ты дальше всех!':'Дальше всех: '+names[who]+'!',2.6);break;
      case 'up':k.play('hup',d,.4);break;
      case 'off':k.play('slide-hop',d,.5)
    }
  }
  return {root,update,event,clear(){for(const b of bits)b.on=false;alive=0;batch.begin();batch.end();tools=null},dispose(){geo.dispose();mat.dispose();batch.dispose()},cost:()=>({ice:geo.index.count/3,things:batch.cost()})}
}

// ---- Sounds, cooked in the kitchen of yard-sounds.js, soft and short
export const slipGaps={'slip-paddle':.14,'slip-man':.4,'slip-hop':.12,'slip-bang':.3,'slip-flag':.8};
export const slipRecipes=({tone,puff,chime,spring:boing})=>({
  // Both mittens in the snow.
  'slip-paddle'(t,g,{n=0}={}){puff(t,900+140*n,.16,.24*g,{to:420,q:.8,attack:.01});tone(t,210+30*n,.10,.10*g,{to:320+40*n,attack:.01})},
  // Three balls one on the other: plop, plop, plip.
  'slip-man'(t,g){[196,262,392].forEach((f,i)=>{tone(t+i*.09,f,.11,.18*g,{to:f*1.5,attack:.006});puff(t+i*.09,700+300*i,.10,.14*g,{to:300,q:.8,attack:.005})})},
  'slip-hop'(t,g,{n=0}={}){const f=[150,170,240,220][n]||160;tone(t+.38,f,.11,.18*g,{to:f*.6,attack:.006});puff(t+.38,620,.15,.18*g,{to:260,q:.7,attack:.008});if(boing)boing(t,f*1.3,f*2.1,.16,.05*g,{fast:16,slow:9,deep:.15})},
  'slip-bang'(t,g){tone(t,300,.16,.22*g,{to:90,attack:.004});puff(t+.02,1500,.36,.24*g,{to:300,q:.5,attack:.006});[784,988,1319].forEach((f,i)=>chime(t+.12+i*.05,f,.4,.045*g))},
  'slip-flag'(t,g){puff(t+.28,900,.10,.22*g,{to:300,q:.8,attack:.004});tone(t+.30,240,.09,.14*g,{to:150,attack:.004});[659,880].forEach((f,i)=>chime(t+.42+i*.09,f,.5,.07*g))}
});

// ---- Pictures
const ink='#5f3a30',teal='#19b5c4',sun='#ffc62e',skin='#ffdcc3',hair='#94724d',red='#ef5148',pink='#ff8fb4',snow='#f4f9ff',blue='#4a5d9c',wood='#a87446';
const icon=(id,b)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${b}</g></symbol>`;
const shape=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`,line=(d,w,c=ink)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`,rod=(d,w,c)=>line(d,w+3.4)+line(d,w,c);
const head=(x,y,k=1,open=true)=>`<g transform="translate(${x} ${y}) scale(${k})">`+shape('M-10 1C-11-11-6-15 0-15S11-11 10 1C10 6-10 6-10 1Z',hair)+shape('M-7-1C-7-8-4-9 0-9S7-8 7-1C7 4 4 7 0 7S-7 4-7-1Z',skin)+line('M-3.200-2V-1M3.200-2V-1',2.600)+(open?shape('M-3 2Q0 7 3 2Z','#e8717a','stroke-width="1.6"'):line('M-2.500 3Q0 5 2.500 3',1.800))+'</g>';
// She sits, her legs ahead, her arms up in the air.
const slider=(arms='M20 30 11 18M28 30 38 19')=>rod('M25 44 46 47',6.5,blue)+shape('M43 41 53 42V52H44Z',red)+rod(arms,4.5,pink)+shape('M15 46C14 33 18 28 24 28S34 33 33 46Z',pink)+head(24,21,1);
const ball=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${snow}"/>`;
const star=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})">`+shape('M0-14 4-5 14-4 6 3 9 13 0 8-9 13-6 3-14-4-4-5Z',sun)+'</g>';
export const slipIcons=
  icon('slip',shape('M2 34Q18 36 32 47T62 58V63H2Z',snow)+'<g transform="rotate(20 28 42) translate(3 -5) scale(.98)">'+slider()+'</g>'+line('M5 20H-1M7 28H1',3,teal)+line('M49 20 57 30M57 30 57 21M57 30 48 29',3.6,red))+
  icon('slip-paddle',shape('M2 55Q32 50 62 55V63H2Z',snow)+'<g transform="translate(6 5)">'+slider('M19 34 7 45M29 34 38 41')+'</g>'+line('M6 38Q3 26 14 21M14 21 7 20M14 21 11 28',3.6,teal)+line('M4 57 1 51M10 60 8 55',2.6,teal))+
  icon('slip-lean',shape('M2 58Q32 52 62 58V63H2Z',snow)+'<g transform="rotate(-15 28 54) translate(4 6)">'+slider('M19 33 7 34M29 33 41 27')+'</g>')+
  // On her back, legs in the air, and an arrow: up!
  icon('slip-kick',shape('M2 54Q32 49 62 54V63H2Z',snow)+rod('M30 46 36 24',6.5,blue)+shape('M31 14 41 16 39 26 30 23Z',red)+rod('M22 42 25 25M16 42 8 32',4.5,pink)+shape('M34 52C20 54 14 50 13 44S22 38 33 41Z',pink)+'<g transform="rotate(-80 10 46)">'+head(9,47,.82)+'</g>'+line('M53 46V24M46 31 53 23 60 31',4.4,teal))+
  icon('slip-boom',line('M10 14 5 8M32 7V1M54 14 60 7M8 34H1M56 34H63',3.6,red)+ball(32,45,16)+line('M16 38 5 28M48 38 59 28',3.4,wood)+head(32,23,1.02)+shape('M31 22 45 25 31 27Z','#ff8420','stroke-width="2"')+`<circle cx="32" cy="41" r="1.800" fill="${ink}" stroke="none"/><circle cx="32" cy="49" r="1.800" fill="${ink}" stroke="none"/>`)+
  icon('slip-far',shape('M2 50H62V63H2Z',snow)+shape('M8 54H56V59H8Z',sun,'stroke-width="2"')+line('M22 54V8',6.5)+line('M22 54V8',2.800,wood)+shape('M24 9 54 18 24 30Z',pink)+star(52,40,.62))+
  icon('slip-pro',shape('M2 38Q18 40 32 50T62 59V63H2Z',snow)+'<g transform="rotate(14 28 40)">'+rod('M22 40 17 53M29 40 35 53',6,blue)+rod('M19 28 6 23M31 28 45 27',4.5,pink)+shape('M15 42C14 28 18 24 25 24S36 28 35 42Z',pink)+head(25,16,.96)+'</g>'+star(52,14,.80));
