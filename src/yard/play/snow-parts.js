import * as T from 'three';
import {heightAt} from '../terrain.js';
import {along} from './snow.js';
import {globe,carrot,stick,coal,bucket,drop,balloon,makeBatch,rgb,clamp,mix,smooth} from './snow-things.js';
import {snowPictures} from './snow-icons.js';
import {snowNoise,snowCook} from './snow-sounds.js';

// What one sees and hears of the snowballs, see snow.js: the ring where one comes down, the dots of
// my own throw while the finger is on the button, the ball in the hand, the snowman whose face is
// that of a hero, in summer the fountain. One mesh, and nothing at all while no snow flies. The balls
// in the air belong to antic-props.js.
export const snowIcons=snowPictures,snowGaps=snowNoise,snowRecipes=snowCook;
const {PI,sin,cos,abs,min,max,hypot}=Math,heroes=['girl','dog','cat','red'];
// The two balls round each of them: how high the middle is, how wide, how far to the front.
const suit={girl:[[.31,.37,0],[.77,.275,.01]],dog:[[.25,.36,-.10],[.53,.235,.05]],cat:[[.19,.27,-.07],[.40,.175,.03]]};suit.red=suit.cat;
const nosed={girl:.62,dog:.95,cat:.62,red:.62},hatted={girl:.86,dog:.78,cat:.66,red:.66};
const hot=rgb(0xff4f2e),own=rgb(0x12a08f),quiet=rgb(0x5f7fb0),gold=rgb(0xffb21e),wet=rgb(0x4d6b4a),chill=rgb(0x9db9de),water=rgb(0x7fd0f7),foam=rgb(0xe9f8ff),red=rgb(0xef4a3c);
const rubber=[0xf24c5e,0x37a8f0,0xffc531,0x59c45a,0xa978ec,0xff8b3d].map(rgb);

export function snowParts({season,models,lightDevice}){
  const winter=season==='winter',things={ball:globe(12,9),lump:globe(8,6,.05),nose:carrot(),arm:stick(),coal:coal(),pail:bucket(),drop:drop(),rubber:balloon()};
  const b=makeBatch('SnowPlay',5200,5200),{place,stamp}=b,M=b.M,P=new T.Matrix4(),v=new T.Vector3(),o={x:0,y:0,z:0};
  const model=h=>h==='red'?models.red&&models.red():models[h],stains=[],was={};let time=0,tools=null;for(const h of heroes)was[h]=0;
  const stain=(x,z,r,age=0)=>{stains.push({x,z,r,age});if(stains.length>12)stains.shift()};
  const within=(parent,x,y,z,ry,rx,rz,sx,sy,sz)=>place(x,y,z,ry,rx,rz,sx,sy,sz).premultiply(parent);

  // Where it will come down. It draws together until the ball is there, and it is loud only for me.
  function mark(q,me){
    const u=clamp(max(0,q.t)/q.T),mine=q.by===me,forMe=q.to===me,c=forMe?hot:mine?own:quiet,k=forMe?1:mine?.85:.5,r=mix(.80,.36,smooth(u)),beat=forMe?.5+.5*sin(time*17):1;
    b.disc(q.ax,q.az,r,c,(forMe?.16+.20*u:.12)*k,.5);b.ring(q.ax,q.az,r-.05,r+.03,c,(.62+.35*beat)*k);
    if(forMe)b.ring(q.ax,q.az,.95+.12*beat,1.0+.12*beat,c,.45*(1-u))
  }
  // My own throw: a string of dots to the ring. Yellow is a high one, red a fast one.
  function aiming(n){
    const a=n.aim,k=smooth((a.t-.14)/.14);if(!k)return;const c=tint.copy(gold).lerp(hot,a.p),q=a.q,N=9;
    b.disc(a.x,a.z,.42,c,.20*k,.4);b.ring(a.x,a.z,.36,.46,c,.95*k);const w=time*1.6;for(let i=0;i<4;i++)b.ring(a.x,a.z,.50,.60,c,.9*k,.017,3,(i/4+w/6)%1,(i/4+w/6)%1+.09);
    for(let i=1;i<N;i++){const t=(i-(1-time*1.7%1))/N*q.T;along(q,max(0,t),o);b.spot(o.x,o.y+heightAt(o.x,o.z),o.z,.030+.018*a.p,c,.9*k,1,8)}
  }
  const tint=rgb(0);
  // His own face looks out of a snowman: two balls, two twigs, three pieces of coal, a carrot and a bucket.
  function dressed(h,m,k,age){
    const W=m.root.matrixWorld,s=smooth(k),[[y0,r0,z0],[y1,r1,z1]]=suit[h],wave=sin(age*13)*.35;
    if(s<.02)return;
    stamp(things.ball,within(W,0,y0*s,z0,.4,0,0,r0*(.5+.5*s),r0*s*.96));stamp(things.ball,within(W,0,y1*s,z1,1.7,0,0,r1*(.4+.6*s),r1*s*.98));
    const f=y1>.6?1:y1>.5?.86:.66;
    for(const i of [-1,1])stamp(things.arm,within(W,i*r1*.86,y1*s+.03,z1,i>0?0:PI,0,-1.0-.35*(i>0?wave:-wave),f*s*.95));
    for(let i=0;i<3;i++){const a=[.42,-.12,-.62][i],on=i<1?[y1,r1,z1]:[y0,r0,z0],e=i<1?-.05:i<2?.72:.12;stamp(things.coal,within(W,0,on[0]*s+sin(e)*on[1]*.98,on[2]+cos(e)*on[1]*.99,0,0,0,.034*f*s))}
    const p=m.points;if(!p)return;
    if(p.nose)stamp(things.nose,within(p.nose.matrixWorld,0,-.004,-.012,0,0,0,nosed[h]*s));
    if(p.crown)stamp(things.pail,within(p.crown.matrixWorld,0,-.02+.10*(1-s),-.01,0,-.10,.16,hatted[h]*s),red)
  }
  // Water shoots up out of the top of his head and falls down round him.
  function fountain(h,m,k,age){
    const p=m.points&&m.points.crown;if(!p||k<.02)return;v.setFromMatrixPosition(p.matrixWorld);const x=v.x,y=v.y,z=v.z,H=(h==='girl'?.52:.46)*k,g=lightDevice?18:30;
    for(let i=0;i<7;i++){const u=i/6;b.spot(x,y+H*u*.82,z,.055*(1-.35*u)+.006*sin(age*31+i*2),i%2?foam:water,.75*k,.55,8)}
    b.spot(x,y+H*.86,z,.11+.015*sin(age*23),foam,.7*k,.2,10);
    for(let i=0;i<g;i++){
      const u=(age*1.35+i*.618)%1,a=i*2.4+.4*sin(i),far=(.16+.30*((i*.37)%1))*u,Y=y+H*.9+.30*u-(y-heightAt(x,z)+H*.9+.28)*u*u;if(Y<heightAt(x,z)+.02)continue;
      stamp(things.drop,place(x+cos(a)*far,Y,z+sin(a)*far,0,0,0,.016+.012*((i*.71)%1),.026+.02*u))
    }
  }
  // A ball in the paw that is held back. It grows with the seconds.
  function held(h,m,walk,n){
    const p=m.points;if(!p)return;const spot=h==='girl'?p.palm&&p.palm[1]:p.paw;if(!spot)return;
    const a=n.aim&&h===walk.antics_me?n.aim.p:clamp(walk.antics.age(h)/1.2),r=(h==='girl'?.062:.056)*(1+.35*a);v.setFromMatrixPosition(spot.matrixWorld);
    if(winter)stamp(things.lump,place(v.x,v.y+(h==='girl'?.03:.05),v.z,time*2,0,0,r));else stamp(things.rubber,place(v.x,v.y+(h==='girl'?.05:.07),v.z,time,.2*sin(time*9),0,r*1.12),rubber[heroes.indexOf(h)+1],1,.9)
  }
  return {root:b.mesh,
    update(dt,t,game,walk,camera){
      if(!game||!walk.antics)return;
      const n=game.now,A=walk.antics,me=walk.me();time+=dt;walk.antics_me=me;b.begin();b.eye(camera);
      for(let i=0;i<stains.length;i++){const s=stains[i];s.age+=dt;const a=1-s.age/(winter?3.2:5);if(a>0)b.disc(s.x,s.z,s.r*(.8+.2*min(1,s.age*8)),winter?chill:wet,(winter?.42:.34)*min(1,a*2),winter?.05:.25,.010)}
      while(stains.length&&stains[0].age>5)stains.shift();
      for(let i=0;i<n.balls.length;i++)if(n.balls[i].t>=0)mark(n.balls[i],me);
      if(n.aim)aiming(n);
      for(const h of heroes){
        const m=model(h),k=A.acting(h);if(!m||!m.root.visible||!k){was[h]=0;continue}
        if(k==='frosty'){
          const o=A.look(h),x=m.root.matrixWorld.elements[12],z=m.root.matrixWorld.elements[14];
          if(winter){dressed(h,m,o.man,A.age(h));if(was[h]>.5&&o.man<.3&&tools){tools.burst('snow',x,h==='girl'?.75:.4,z,2.2);tools.burst('snow',x,h==='girl'?.35:.2,z,1.6);stain(x,z,.5)}was[h]=o.man}
          else{if(o.fount>.05&&dt>0&&(was[h]||0)<.05)stain(x,z,.62);fountain(h,m,o.fount,A.age(h));was[h]=o.fount}
        }else{was[h]=0;if(k==='aim')held(h,m,walk,n)}
      }
      b.end()
    },
    event(what,d,k){
      tools=k;const at=d.mine||d.me?1:.7;
      switch(what){
        case 'throw':if(d.me)k.play('snow-near',d,.9);break;
        case 'land':k.burst(winter?'snow':'drops',d.x,.05,d.z,d.near?.85:.5);k.play(winter?'snow-land':'snow-land2',d,d.near?1:.6);stain(d.x,d.z,.24+.06*sin(d.x*9));break;
        case 'ghost':k.burst(winter?'snow':'drops',d.x,d.y,d.z,.5);break;
        case 'hit':if(d.mine)k.play('snow-mine',d,1);if(!winter)stain(d.x,d.z,.34);break;
        case 'frosty':if(d.mine)k.play('snow-mine',d,1);if(!winter)k.play('snow-spout',d,.9);k.say(winter?(d.me?'Ты снеговик!':'Получился снеговик!'):d.me?'Ты фонтан!':'Получился фонтан!',1.9);break;
        case 'dodge':if(d.me)k.say(d.n>2?'Мимо, мимо, мимо!':'Мимо! Ха-ха!',1.1);break;
        case 'duel':k.play('giggle',d,.9,{voice:heroes.indexOf(d.who)});k.say(winter?'Снежки! Бросай!':'Обрызгаем? Бросай!',1.8)
      }
    },
    clear(){stains.length=0;b.begin();b.end();for(const h of heroes)was[h]=0},
    cost:b.cost,dispose:b.dispose}
}
