import {floorY,paving} from './layout.js';
import {clamp,turn} from '../navigation.js';
import {resetJump} from '../leap.js';
import {plain} from './antics.js';

// «Снеговик без носа», winter only. The girl rolls the big ball with the stick, Lili the
// small one with her nose. Up it goes, then eyes, twigs, a hat and a carrot, and behind
// everybody's back somebody eats the carrot. No polygons in here: Node plays it, the
// pictures are in snowman-parts.js.
//
// What is done is a bit in keep.js, so it is done for all players and for good, and a lost
// message can only cost a film. Whoever owns a body moves it, every screen plays the same
// film over it from one message. Heroes nobody plays do their share by themselves.
const {PI,sin,cos,abs,min,max,hypot,atan2,sqrt,random:chance}=Math;
const run=2.42,none=[];
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const ease=(dt,k)=>1-Math.exp(-dt*k);
const mix=(a,b,k)=>a+(b-a)*k;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const go=(t,a,b)=>smooth((t-a)/(b-a));
const bump=(t,a,b)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a));
const hold=(t,a,b,e=.18,l=e)=>smooth((t-a)/e)*smooth((b-t)/l);

// Where he stands: on the lawn in front of our door, and he looks at it. All places of the
// story are told from him: `s` to his left (on the right of the picture), `f` ahead.
export const man={x:-3.1,z:-11.9,h:-PI/2,base:.44,low:.385,head:.3,top:1.03,hat:1.27};
export const spot=(s,f,out={})=>{out.x=man.x+cos(man.h)*s+sin(man.h)*f;out.z=man.z-sin(man.h)*s+cos(man.h)*f;return out};
// Radius of the two balls when they are done, and where they belong.
export const full=[man.base,man.head],park=spot(1.06,.02);
export const steps={base:0,second:1,up:2,eyes:3,arms:4,hat:5,nose:6,done:7,eyes2:8,arms2:9,hat2:10,nose2:11,lili:12,puss:13};
// The family beside him: `at` is where it grows.
export const family={lili:{at:spot(1.08,-.12),r:.27},puss:{at:spot(-1.02,-.02),r:.24}};
// Parts of him the others reach for: s, y, f.
export const face={eye:[.092,1.085,.262],nose:[0,1.02,.285],tip:[0,1.0,.5],arm:[.37,.62,.08]};
const heroes=['girl','dog','cat','red'],pair=['girl','dog'],tabby=['cat','red'];
const lawn=(x,z)=>!paving.some(r=>x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1);
// From the hero to the middle of what he pushes: her arms, and Lili's neck.
const arm={girl:.27,dog:.44},small=.12;
// Numbers go over the network: new ones to the end.
const ROLL=1,FILM=2,CAT=3,ASK=4,films=['','settle','park','lift','eyes','arms','hat','nose','crime','steal','share','cone','lili','puss'];

// ---- The little films. `cast` is where everybody stands when it begins: s, f and what he
// looks at. `way(h,t,o)` moves him, `act(h,t,f,x)` is his face and his limbs (see `plain` in
// antics.js), `him(t,m,x)` the snowman's own, `cues` what happens on the way.
// She stands as near as her short arms want it, Lili looks on from the other side.
const G=[-.37,.47],L=[1.02,.46],F=[-.4,.62];
const lead=(o,s,f,a,b)=>{o.s=s;o.f=f;o.ls=a;o.lf=b};
// Looking on: head a little to one side, the tail wags.
const looks=(f,t,k=1)=>{f.sit=k;f.wag=.8;f.hz=.16*sin(t*1.7)*k;f.hy=.12*sin(t*1.1)*k;f.wide=.25*k;f.mouth=.18*k;f.tongue=.3*k*smooth(sin(t*.9)*2)};
export const story={
  // The big ball rolls into the ring by itself for the last bit.
  settle:{T:2,cues:[[.62,'plop'],[.62,'did','base'],[.95,'joy']],
    act(h,t,f){if(h==='dog')return story.park.act(h,t,f);const p=1-go(t,.42,.7);f.lean=.45*p;hands(f,0,p,.16);f.laugh=hold(t,.7,1.9,.2)}},
  park:{T:1.9,cues:[[.6,'plop'],[.6,'did','second'],[.9,'woof']],
    act(h,t,f){if(h==='girl')return story.settle.act(h,t,f);const p=1-go(t,.4,.62);f.aim=p;nudge(f,1);const s=go(t,.75,1.05);f.sit=s;f.wag=1;f.mouth=.7*s;f.tongue=.8*s;f.puff=.5*bump(t,.7,1.3);f.hz=.2*s*sin(t*5)}},
  // Once it is too heavy. Then one, two, up on top.
  lift:{T:6.4,cast:{girl:[1.49,.02,0,0],dog:[-.72,.2,0,0]},
    cues:[[.62,'heave'],[1.28,'thud'],[1.62,'woof'],[2.1,'heave'],[4.42,'plop'],[4.42,'did','up'],[4.95,'sneeze','dog'],[5.3,'joy']],
    way(h,t,o){if(h==='girl')lead(o,mix(1.49,.66,go(t,2.85,3.75)),.02,0,.02);else lead(o,-.72,.2,0,.02)},
    act(h,t,f){
      if(h==='girl'){
        const down=max(1-go(t,2.2,2.7),0),grab=hold(t,.1,5.15,.35,.3),up=go(t,3.75,4.35);
        f.lean=.55*down*go(t,0,.35)+.12*up;
        const q=held(t);for(let s=-1;s<2;s+=2)hand(f,s,grab,q.s,q.y,q.f,s*.25,.12,.07);
        f.puff=.9*max(hold(t,.62,1.25,.12),hold(t,2.05,2.8,.15));f.shut=.9*max(hold(t,.7,1.25,.12),.8*hold(t,2.1,2.6,.12));f.hz=.05*sin(t*34)*hold(t,.7,1.25,.1)+.09*sin(t*6.2)*hold(t,2.8,3.8,.2);
        f.mouth=.6*hold(t,1.35,1.9,.12);f.squash=-.3*hold(t,.55,1.3,.15)+.55*up*(1-go(t,4.4,4.7));f.hx=-.28*up*(1-go(t,4.5,4.9));f.laugh=hold(t,5.05,6.3,.2);f.wide=.6*hold(t,4.4,5.1,.1)
      }else{
        // Up on her hind legs on the other side, and she knows better all the time.
        const s=hold(t,.5,5.6,.35,.35),n=bump(t,4.9,5.15),z=bump(t,5.13,5.5);
        f.rear=.82*s;f.hands=s;f.hh=.62;f.hd=.32;f.wag=1;f.mouth=.25*s+.8*bump(t,1.58,1.85)+.5*n;f.hx=-.16*s-.1*bump(t,1.58,1.9)-.5*n+.6*z;f.hy=.2*sin(t*2.2)*s;f.wide=.6*hold(t,2.6,4.7,.3);
        f.shut=max(n,z);f.tongue=.6*hold(t,2,2.6,.2);f.squash=.25*n-.3*z;f.sit=go(t,5.7,6)
      }},
    him(t,m){m.squash=-.22*bump(t,4.4,4.75)+.09*bump(t,4.72,5);const w=hold(t,4.42,5.6,.06,.7);m.roll=.16*sin((t-4.42)*8.5)*w*(1-go(t,4.6,5.6));m.yaw=.1*sin((t-4.42)*6)*w}},
  // One pebble, and another one: and he wakes up.
  eyes:{T:4,cast:{girl:[...G,0,.2],dog:[...L,0,.2]},
    way(h,t,o){if(h==='dog')return lead(o,L[0],L[1],0,.2);const u=go(t,1.12,1.45);lead(o,mix(-.37,-.25,u),mix(.47,.56,u),0,.2)},
    cues:[[.3,'pocket'],[1.05,'poke'],[1.85,'poke'],[1.86,'did','eyes'],[2.35,'wake'],[2.7,'joy']],
    act(h,t,f,x){
      if(h==='dog'){looks(f,t);f.hz+=.3*hold(t,2.3,3.6,.25);f.wide=.9*hold(t,2.2,3.4,.12);return}
      pocket(f,t);const a=hold(t,.72,1.22,.24,.18),b=hold(t,1.48,2.05,.26,.25),[s,y,q]=face.eye;
      hand(f,-1,a,-s,y,q+.03);if(b>a)hand(f,-1,b,s,y,q+.03);
      f.lean=.3*hold(t,.6,2.1,.3);f.wide=.5*hold(t,.5,2.6,.2);f.tongue=0;f.mouth=.25*hold(t,.7,1.9,.2)+.7*hold(t,2.3,2.8,.12);f.hz=.12*hold(t,.7,2,.3);f.laugh=hold(t,2.65,3.9,.2);
      if(t>2.5){const c=hold(t,2.5,3.6,.2);f.right=max(f.right,0);clasp(f,c,t)}
    },
    him(t,m){m.one=t>1.05?1:0;m.two=t>1.85?1:0;m.blink=max(m.blink,bump(t,1.95,2.2),bump(t,2.3,2.5));m.wide=hold(t,2.45,3.3,.1);m.yaw=-.42*hold(t,2.5,3.2,.2)+.42*hold(t,3.2,3.95,.2);m.pop=max(bump(t,1.05,1.3),bump(t,1.85,2.1));m.smile=go(t,2.5,2.8)}},
  // Right through his front to the other side for the second one.
  arms:{T:5,cast:{girl:[-.93,.36,-.45,.05],dog:[1.5,.72,.2,.2]},
    cues:[[.95,'poke'],[3.25,'poke'],[3.26,'did','arms'],[3.7,'creak'],[4,'joy']],
    way(h,t,o){
      if(h==='dog')return lead(o,1.5,.72,.2,.2);
      const u=go(t,1.3,2.6);lead(o,mix(-.93,.93,u),.36+.55*sin(PI*u),t<1.35?-.45:t<2.45?mix(-.2,1.6,u):.45,t<1.35?.05:t<2.45?mix(1.1,.5,u):.05)
    },
    act(h,t,f){
      if(h==='dog'){looks(f,t);f.hz+=.25*hold(t,3.6,4.8,.2);return}
      const [s,y,q]=face.arm,a=hold(t,.1,1.3,.35,.25),b=hold(t,2.35,3.55,.35,.25);
      hand(f,-1,a,-s-mix(.34,.15,go(t,.6,.95)),y+.17,q+.05);if(b>a)hand(f,-1,b,s+mix(.34,.15,go(t,2.9,3.25)),y+.17,q+.05);
      f.lean=.2*max(a,b);f.puff=.6*max(bump(t,.6,1.05),bump(t,2.9,3.35));f.laugh=hold(t,3.7,4.9,.2);f.wide=.4*hold(t,3.3,3.9,.15)
    },
    him(t,m){m.left=t>.95?1:0;m.right=t>3.25?1:0;m.wave=hold(t,3.6,4.9,.15,.3);m.yaw=.25*sin((t-3.6)*3)*hold(t,3.6,4.9,.2);m.pop=max(bump(t,.95,1.2),bump(t,3.25,3.5));m.shiver=max(bump(t,.9,1.35),bump(t,3.2,3.6))*.5}},
  hat:{T:4.4,cast:{girl:[-.5,.68,0,.1],dog:[...L,0,.2]},
    cues:[[.35,'pocket'],[1.12,'toss'],[1.75,'thud'],[1.76,'did','hat'],[2.3,'boing'],[3.1,'joy']],
    // Up to his head she cannot reach. So it has to fly.
    way(h,t,o){if(h==='dog')return lead(o,L[0],L[1],0,.2);const u=go(t,2.3,2.65);lead(o,mix(-.5,-.36,u),mix(.68,.5,u),0,.1)},
    act(h,t,f){
      if(h==='dog'){looks(f,t);f.hx=-.34*hold(t,1.1,2.1,.2);f.wide=.8*hold(t,1.7,3,.15);return}
      const k=hold(t,.05,1.75,.3,.3),low=bump(t,.55,1.08),u=go(t,.98,1.14);for(let s=-1;s<2;s+=2)local(f,s,k,s*mix(.13,.2,u),mix(mix(.4,.72,go(t,.1,.5))-.2*low,1.16,u),mix(.27,.2,u));
      f.lean=.5*(1-go(t,.2,.5))*go(t,0,.2)+.4*low-.12*hold(t,1.05,1.7,.12);f.squash=-.45*low+.9*hold(t,1.02,1.6,.1);f.hx=-.35*hold(t,1.1,1.85,.15);
      // It slides down over his eyes. A push from below, and he can see again.
      const r=hold(t,2.6,3.2,.22,.2);if(r>0)hand(f,-1,r,-.05,man.hat-.17+.1*go(t,2.85,3),.3);
      if(t>1.75){const c=hold(t,1.95,2.5,.15);clasp(f,max(0,c),t*.4);if(r>c)hand(f,-1,r,-.05,man.hat-.17+.1*go(t,2.85,3),.3)}
      f.mouth=.5*hold(t,1.1,1.7,.1)+.6*hold(t,2.3,2.7,.1);f.wide=.7*max(hold(t,1.05,1.75,.1),hold(t,2.3,2.9,.1));f.laugh=hold(t,3.1,4.3,.2)
    },
    him(t,m){m.hat=t>=1.75?1:0;const s=hold(t,2.28,2.98,.07,.12);m.slip=.95*s;m.roll=.1*s;m.squash=-.1*bump(t,1.73,2)-.13*bump(t,2.25,2.5);m.wide=.8*hold(t,2.98,3.6,.1);m.blink=max(m.blink,bump(t,3.02,3.2));m.oh=hold(t,2.3,3,.1)}},
  nose:{T:4.4,cast:{girl:[...F,0,.32],dog:[...L,0,.2]},
    cues:[[.3,'pocket'],[2.1,'squeak'],[2.1,'did','nose'],[3.05,'achoo'],[3.4,'joy']],
    act(h,t,f){
      if(h==='dog'){
        // She has never seen anything as beautiful as this carrot.
        looks(f,t);f.wide=.9*hold(t,.5,4.2,.2);f.hz=.0;f.hy=.0;const l=hold(t,1.2,2.1,.15);f.tongue=max(f.tongue,l);f.lap=l?sin((t-1.2)*9):0;f.hx=-.12*hold(t,.5,2.4,.3);f.neck=.6*hold(t,.7,2.6,.4);f.wag=1;return
      }
      pocket(f,t);const show=hold(t,.55,1.15,.25,.3),push=hold(t,1.1,2.4,.35,.3),[s,y,q]=face.nose,far=mix(.26,.1,go(t,1.45,2.1));
      if(show>0)local(f,-1,show,-.13,.86,.3);if(push>show)hand(f,-1,push,s,y,q+far+.02);
      f.lean=.3*push;f.mouth=.35*hold(t,.6,2,.2);f.hz=.16*hold(t,1.2,2.1,.3);f.puff=.4*hold(t,1.5,2.1,.15);f.wide=.5*show;
      const d=hold(t,3.05,3.5,.05,.15);f.shut=d;f.turnaway=-.4*d;f.laugh=hold(t,3.4,4.3,.15)
    },
    him(t,m){m.nose=t>=2.1?1:0;const w=bump(t,2.75,3.05),z=bump(t,3.03,3.3);m.cross=hold(t,2.15,2.75,.12);m.pitch=-.22*w+.3*z;m.blink=max(m.blink,w>.4?1:0,z);m.squash=.07*w-.12*z;m.oh=w;m.smile=1-w;m.pop=bump(t,2.1,2.35);m.sniff=hold(t,2.35,3,.1);m.roll=.05*sin(t*38)*z}},
  // Everybody is proud. Behind them somebody looks left, looks right, and хрум.
  crime:{T:9.6,cast:{girl:[...F,0,.32],dog:[...L,0,.2]},
    cues:[[1.15,'proud'],[1.5,'love'],[3.92,'crunch'],[3.93,'stolen'],[5.35,'gasp'],[6.9,'blink']],
    way(h,t,o){
      if(h==='girl'){const u=go(t,.05,.95),v=go(t,5.05,5.4),w=go(t,6.1,6.45);lead(o,mix(F[0],-.95,u),mix(F[1],.86,u),mix(mix(0,-.95,go(t,.5,.95)),mix(0,.8,w),v),mix(mix(.32,4,go(t,.5,.95)),mix(1.05,.78,w),v));return}
      const u=go(t,2.3,2.95),v=go(t,4.62,5.2);lead(o,mix(mix(L[0],.56,u),.84,v),mix(mix(L[1],.43,u),.8,v),mix(mix(0,-.05,u),mix(.5,.05,go(t,6,6.4)),v),mix(mix(.2,.42,u),mix(3,2.4,go(t,6,6.4)),v))
    },
    act(h,t,f,x){thief(h,t,f,x);if(h!=='girl')return;
      f.laugh=.8*hold(t,.9,3.6,.25);f.hy=.0;const o=hold(t,5.35,6.5,.12,.3);
      // Both mittens to the cheeks: where is it?
      if(o>0){local(f,-1,o,-.08,1.066,.106);local(f,1,o,.08,1.066,.106)}
      f.wide=hold(t,5.2,6.9,.12,.4);f.mouth=.9*hold(t,5.35,6.6,.1,.3);f.lean=-.2*o;const q=hold(t,6.6,9.5,.3,.2);f.lean+=.3*q;f.hz=.22*q;f.laugh=max(f.laugh,hold(t,8,9.5,.3));
      if(q>0){local(f,-1,q,-.16,.62,.06);local(f,1,q,.16,.62,.06)}
    },
    him(t,m){robbed(t,m);m.yaw=t<3.8?.12*sin(t*2):m.yaw;m.wave=hold(t,1.2,3,.2)}},
  // The same for a Lili who has a player of her own. The girl is proud if nobody plays her.
  steal:{T:7.3,from:2.3,cast:{dog:[...L,0,.2],girl:[-.95,.86,-.95,4]},cues:[[.1,'love'],[1.62,'crunch'],[1.63,'stolen'],[3.05,'gasp'],[4.6,'blink']],
    way(h,t,o){story.crime.way(h,t+2.3,o)},act(h,t,f,x){story.crime.act(h,t+2.3,f,x)},him(t,m){robbed(t+2.3,m)}},
  // Half for you, half for me. Nobody moves: wherever Lili has got to with it.
  share:{T:8,near:.62,cues:[[1.05,'gasp2'],[2.05,'snap'],[3.15,'munch'],[3.65,'munch'],[4.15,'munch'],[4.65,'munch'],[5.15,'munch'],[6.05,'kiss'],[6.2,'love'],[6.35,'eaten']],
    // He looks on, and in the end they both look at him.
    him(t,m){m.oh=max(hold(t,1.9,2.9,.1),hold(t,6.6,8,.2));m.smile=1-m.oh;m.wide=.8*m.oh;m.blink=max(m.blink,bump(t,7.1,7.3),bump(t,7.45,7.65))},
    act(h,t,f){
      const tug=hold(t,1.15,2.05,.2,.05),w=sin(t*13)*tug,rec=bump(t,2.04,2.6),chew=hold(t,2.95,5.5,.2,.25),j=.5+.5*sin((t-2.95)*4*PI),near=hold(t,5.55,6.6,.3,.35),look=hold(t,6.85,7.9,.25,.2);
      if(h==='girl'){
        f.kneel=hold(t,0,7.95,.45,.4);const grab=hold(t,.55,2.06,.35,.05);
        if(grab>0){f.right=grab;f.reach='mouth'}
        else{const u=go(t,2.1,2.5),e=1-go(t,5.35,5.7);local(f,-1,e,mix(-.12,-.045,go(t,2.75,3)),mix(.62,.735,go(t,2.75,3))+.01*j*chew,mix(.3,.215,go(t,2.75,3)));f.right*=u}
        f.lean=.25*grab-.18*tug-.5*rec+.12*near;f.hz=.06*w+.12*sin(t*2)*chew;f.hx=.05*chew*j;f.laugh=max(.7*hold(t,.3,1.1,.2),hold(t,2.25,2.9,.15),.5*hold(t,6.4,7,.2));f.puff=.55*chew*(1-j)+.35*tug;f.mouth=.5*chew*j+.6*rec;f.wide=.6*rec;
        f.shut=max(.75*chew*(.4+.6*(1-j)),near);f.neck=.45*near;f.turnaway=.0;f.hy=look*(f.side||1)*.9
      }else{
        f.sit=hold(t,.0,7.95,.3,.3);f.neck=-.5*tug-.6*rec+.5*near;f.hz=-.12*w+.16*sin(t*2+1)*chew;f.hx=.16*tug+.08*chew*(1-j)-.1*rec;f.wide=max(.8*hold(t,.2,1.9,.2),.8*rec);f.droop=.5*hold(t,.1,1.1,.2);f.wag=1;f.mouth=.18+.35*chew*j;
        f.shut=max(.7*chew*(.4+.6*j),near);f.puff=.4*chew*(1-j);const l=hold(t,5.45,5.9,.12);f.tongue=l;f.lap=l?sin((t-5.45)*11):0;f.squash=-.2*rec;f.aim=near;f.reach=near>0?'nose':'';f.hy=look*(f.side||1)*.9
      }}},
  // A cone is a nose as well. Then all of them for the picture.
  cone:{T:6.6,cast:{girl:[...F,0,.32],dog:[...L,0,.2]},
    cues:[[.3,'pocket'],[1.6,'squeak'],[1.6,'did','done'],[2.1,'wake'],[3.2,'joy'],[4.1,'photo'],[4.6,'love'],[5.2,'love']],
    way(h,t,o){
      const u=go(t,2.5,3.3);
      if(h==='girl')lead(o,mix(F[0],-.66,u),mix(F[1],.42,u),mix(0,-.45,u),mix(.32,4,u));else lead(o,mix(L[0],.78,u),L[1],mix(0,.45,u),mix(.2,4,u))
    },
    act(h,t,f){
      const p=hold(t,3.2,6.4,.35,.3);
      if(h==='dog'){looks(f,t,1);f.droop=.4*hold(t,.2,2.2,.3);f.mouth=max(f.mouth,.75*p);f.tongue=max(f.tongue*(1-p),.7*p);f.hz=.2*p*sin(t*3);f.puff=.3*p;const l=hold(t,.8,1.5,.15);f.tongue=max(f.tongue,l);f.lap=l?sin((t-.8)*10):0;return}
      pocket(f,t);const push=hold(t,.6,1.95,.35,.3),[s,y,q]=face.nose;hand(f,-1,push,s,y,q+mix(.2,.08,go(t,1.1,1.6)));f.lean=.3*push;f.hz=.14*push;f.mouth=.3*push;f.wide=.4*hold(t,1.6,2.5,.15);f.laugh=max(hold(t,2.2,2.9,.15),p);
      // Her arm round his shoulder.
      if(p>0){hand(f,1,p,-.2,.98,.18);local(f,-1,.0,-.2,1.1,.1)}f.hz=mix(f.hz,-.2,p)
    },
    him(t,m){m.nose=0;m.cone=t>=1.6?1:0;m.cross=hold(t,1.7,2.4,.12);m.smile=1+.6*go(t,2.3,2.7);m.wide=.7*hold(t,2.3,3.2,.12);m.pop=bump(t,1.6,1.85);m.wave=hold(t,3.2,6.3,.2,.3);m.roll=-.08*hold(t,3.3,6.3,.3);m.blink=max(m.blink,bump(t,2.4,2.6),.0)}},
  // On later walks: Lili sits as a model, and out of a heap of snow comes another Lili.
  lili:{T:9,cast:{girl:[1.74,.06,1.08,-.05],dog:[.42,.98,1.1,4]},
    cues:[[.5,'scoop'],[1.1,'pat'],[1.6,'pat'],[2.1,'pat'],[2.7,'pat'],[3.2,'pat'],[3.8,'pop'],[4.4,'pop'],[4.41,'did','lili'],[5.2,'joy'],[6.2,'kiss'],[6.9,'sneeze','dog'],[7.5,'love']],
    way(h,t,o){if(h==='girl')lead(o,1.74,.06,1.08,-.05);else{const u=go(t,4.85,5.6);lead(o,mix(.42,.76,u),mix(.98,.56,u),mix(1.1,1.08,u),mix(4,.14,u))}},
    act(h,t,f){
      if(h==='dog'){f.sit=1-go(t,4.8,5.1)+go(t,7.6,7.9);f.puff=.7*hold(t,.3,4.6,.3);f.hx=-.16*hold(t,.3,4.6,.3);f.wag=.5+.5*go(t,4.5,5);f.wide=.6*hold(t,4.4,5.8,.2);f.neck=.5*hold(t,.3,4.6,.3)+.4*hold(t,5.5,6.6,.2);f.aim=hold(t,5.6,6.6,.25,.2);const q=family.lili.at;f.world=[q.x-.27,.47,q.z];const n=bump(t,6.7,7),z=bump(t,6.98,7.4);f.hx+=-.5*n+.6*z;f.shut=max(n,z);f.mouth=.5*n;f.squash=-.3*z;return}
      f.kneel=hold(t,0,8.9,.45,.45);const k=hold(t,.35,4.7,.3,.3),q=family.lili.at,b=t*2*PI/1.05,y=mix(.16,.52,go(t,.6,4.2));
      if(k>0)for(const s of [-1,1]){const p=.5+.5*sin(b+(s>0?PI:0));handAt(f,s,k,q.x+s*-.13,y+.09*p+.05,q.z+.17+.05*p)}
      f.lean=.25*k;f.hy=.35*sin(t*2.1)*hold(t,.8,4,.3);f.laugh=max(.4*k,hold(t,5,8.8,.25));f.wide=.4*hold(t,4.4,5,.15)
    }},
  puss:{T:7.4,cast:{girl:[-1.66,.14,-1,0],dog:[...L,0,.2]},
    cues:[[.5,'scoop'],[1.1,'pat'],[1.6,'pat'],[2.1,'pat'],[2.7,'pop'],[3.4,'pop'],[3.41,'did','puss'],[4.2,'joy'],[5,'purr'],[5.6,'love']],
    act(h,t,f){
      if(h==='dog'){looks(f,t);f.hz+=.3*hold(t,3.4,5.6,.3);return}
      f.kneel=hold(t,0,7.3,.45,.45);const k=hold(t,.35,3.7,.3,.3),q=family.puss.at,b=t*2*PI/1.05,y=mix(.14,.32,go(t,.6,3.2));
      if(k>0)for(const s of [-1,1]){const p=.5+.5*sin(b+(s>0?PI:0));handAt(f,s,k,q.x+s*.12,y+.09*p+.04,q.z-.15-.05*p)}
      f.lean=.3*k;f.laugh=max(.4*k,hold(t,4,7.2,.25));f.wide=.4*hold(t,3.4,4,.15);const r=hold(t,4.7,6.6,.35,.35);if(r>k)handAt(f,-1,r,q.x-.1+.02*sin(t*5),.35+.012*sin(t*5),q.z-.01+.05*sin(t*5))
    }}
};
// What Lili does with the carrot. The clock is that of `crime`.
function thief(h,t,f,x){
  if(h!=='dog')return;
  const up=hold(t,2.85,4.55,.4,.3),sly=hold(t,1.55,2.75,.2,.2),bite=bump(t,3.75,4.15),good=go(t,5,5.35);
  f.sit=max(1-go(t,2.1,2.35),good);f.wag=.5*(1-go(t,2.1,2.4))+.22*good+.9*up;
  // Left, right, nobody is looking.
  f.hy=.95*sin((t-1.55)*5.2)*sly;f.wide=max(.7*sly,.6*up,hold(t,4.5,9.6,.15));
  const l=hold(t,1.2,1.7,.12);f.tongue=l;f.lap=l?sin((t-1.2)*12):0;
  f.rear=up;f.hands=up;f.hh=.62;f.hd=.31;f.aim=hold(t,3.05,4.12,.35,.15);f.tip=1;f.neck=.7*f.aim-.25*bump(t,4.05,4.4);f.mouth=.5*hold(t,3.35,3.86,.15,.05)+.12*good;
  if(x&1&&t>3.1&&t<3.75){const u=(t-3.1)/.65;f.tongue=max(f.tongue,sin(PI*u));f.lap=mix(-1,1,u)}
  f.hz=.24*bite;f.squash=-.3*bump(t,4.45,4.8);
  // The most innocent eyes in the yard: up to the sky, down to her, up again.
  if(good){const s=hold(t,5.5,6.5,.25,.2),d=hold(t,6.7,9.4,.25,.3);f.droop=.75*good;f.hx=-.3*s-.1*d;f.hz=.3*d-.16*s;f.hy=.35*s;f.shut=max(bump(t,6.9,7.15),bump(t,7.4,7.62));f.neck=-.25*good}
}
function innocent(f,t){f.sit=1;f.wag=.25;f.wide=.8;f.mouth=.12;f.droop=.75;f.neck=-.2;f.hx=-.1-.18*smooth(sin(t*.8)*2);f.hz=.22*sin(t*.5);f.hy=.3*sin(t*.8+1)}
function robbed(t,m){
  m.nose=t<3.92?1:0;m.roll=.12*bump(t,3.7,4.05)-.08*bump(t,4.02,4.4);m.yaw=.18*hold(t,3.2,3.95,.3);m.wide=hold(t,3.95,7,.08,.4);m.oh=hold(t,3.98,9.6,.08,.3);m.smile=1-m.oh;m.cross=hold(t,4.25,5.6,.15);m.blink=max(m.blink,bump(t,4.1,4.28),bump(t,5.7,5.9));if(t>5.9)m.yaw=.55*hold(t,5.9,9.5,.25)
}
// The ball in her arms: from the snow to his shoulders.
const carried={s:0,y:0,f:0,tilt:0};
export function held(t){
  const o=carried,low=full[1]*.94,try1=hold(t,.72,1.24,.28,.1),up=go(t,2.12,2.7),top=go(t,3.75,4.25),drop=go(t,4.25,4.42);
  const s=mix(1.49,.66,go(t,2.85,3.75));
  o.s=mix(mix(1.06,s-.43,up),0,top);o.f=.02;o.y=mix(mix(low+.055*try1,.7,up),man.top+.1,top)-.1*drop+.02*sin(t*12.4)*hold(t,2.8,3.75,.15);
  o.tilt=.05*sin(t*33)*try1+.1*sin(t*6.2)*hold(t,2.7,3.8,.2);return o
}
// The hat in the air: from her hands with one somersault to his head. `spin` 0…1.
export const flight=[1.12,1.75];
export function toss(t,from,out){
  const u=clamp((t-flight[0])/(flight[1]-flight[0]),0,1);
  out.x=mix(from.x,man.x,u);out.z=mix(from.z,man.z,u);out.y=mix(from.y,man.hat-.055,u)+.42*4*u*(1-u);out.spin=u;return out
}
// ---- Hands. In a film they get places in the yard, `lay` below turns them into her own space.
const V=[];for(let i=0;i<8;i++)V.push({x:0,y:0,z:0,wide:0,back:0,low:0,own:false});
let vn=0;const fresh=()=>V[vn=(vn+1)%8];
// `side` −1 is her right hand. `wide`, `back`, `low`: how far beside, before and under that point.
function hand(f,side,k,s,y,q,wide=0,back=0,low=0){const p=fresh();spot(s,q,p);p.y=y;p.wide=wide;p.back=back;p.low=low;p.own=false;if(side<0){f.right=k;f.R=p}else{f.left=k;f.Lh=p}}
function handAt(f,side,k,x,y,z){const p=fresh();p.x=x;p.z=z;p.y=y;p.wide=p.back=p.low=0;p.own=false;if(side<0){f.right=k;f.R=p}else{f.left=k;f.Lh=p}}
function local(f,side,k,x,y,z){const p=fresh();p.x=x;p.y=y;p.z=z;p.own=true;if(side<0){f.right=k;f.R=p}else{f.left=k;f.Lh=p}}
const pocket=(f,t)=>{const k=hold(t,.02,.62,.2,.25);if(k>0)local(f,-1,k,-.15,.55,.05)};
const clasp=(f,k,t)=>{const c=.02+.05*abs(sin(t*8));local(f,-1,k,-c,.9,.24);local(f,1,k,c,.88,.24)};
// Both mittens on the ball, one always a little ahead of the other.
function hands(f,ball,k,beat){f.ball=ball;f.press=k;f.beat=beat}
function nudge(f,ball){f.ball=ball}

export function makeSnowman({walk,nav,season='winter',random=chance,keep,emit=()=>{},tell=()=>{},taken=()=>false}){
  if(season!=='winter')return {};
  const kit=walk.kit;
  // `owed`: my screen has seen it done in a film that somebody else leads. His word is on its way.
  // Does it not come, because he has just left, then I say it: nothing falls apart again.
  const owed={},has=n=>keep.has('snowman',steps[n])||owed[n]>0,did=n=>{owed[n]=0;return keep.add('snowman',steps[n])};
  function settleUp(dt){for(const n in owed)if(owed[n]>0){if(keep.has('snowman',steps[n]))owed[n]=0;else if((owed[n]-=dt)<=0)did(n)}}
  // He stood here before this walk: then a bird sits on his hat.
  const old=has('done'),had={lili:has('lili')};
  const balls=[0,1].map(k=>({k,x:0,z:0,r:0,by:'',v:0,age:0,idle:0,kick:0,told:0,off:0,late:0,silent:0,goal:null,leg:0,moved:0,sneezed:0,rest:0}));
  // His face and body, see `him` in the films. `one`…`cone` hide a part until it is there.
  const mood={yaw:0,pitch:0,roll:0,blink:0,wide:0,smile:0,oh:0,cross:0,squash:0,wave:0,slip:0,shiver:0,pop:0,sniff:0,leap:0,spin:0,one:1,two:1,left:1,right:1,hat:1,nose:1,cone:1,gx:0,gy:0};
  const cats={cat:null,red:null},mimes={},g={};
  // One cat to a ball. The other one runs beside it and pushes with his forehead: {k,t,s}.
  const shoves={cat:null,red:null};
  // Another player's cat who has jumped where one sits already. His own screen will send him away as
  // soon as it hears of it: until then he is shown beside it, not inside the other one.
  const beaten={cat:null,red:null};
  function putAside(h,on){
    const a=body(h),q=balls[on],r=q&&q.by&&body(q.by);cats[h]=null;beaten[h]={on,t:0,x:a.x,z:a.z};
    shoves[h]=r?{k:on,t:0,idle:0,s:(a.x-q.x)*cos(r.heading)-(a.z-q.z)*sin(r.heading)>0?1:-1}:null
  }
  function besides(h,c){
    const a=body(h),q=balls[c.on],r=q&&q.by&&body(q.by),o=r?q:man,b=r?r.heading+PI+(shoves[h]?shoves[h].s:1)*-.92:atan2(c.x-man.x,c.z-man.z),d=r?q.r+.27:max(.95,gap(c,man));
    const u=go(c.t,0,.25);a.x=mix(c.x,o.x+sin(b)*d,u);a.z=mix(c.z,o.z+cos(b)*d,u);a.y=a.floor=floorY;a.air=false;a.v=a.tumble=0;a.heading+=turn(a.heading,atan2(o.x-a.x,o.z-a.z))*u
  }
  for(const h of heroes)mimes[h]={raw:{},was:{},shown:{},key:'',q:1,k:0};
  let film=null,time=0,awake=0,pause=0,after=0,haste=0,nose='',stolen=false,root=has('nose2')?1:0,idle=0,shy=0,lately=-99,seat=null,loose=true,tug=0,close=true,first=true,gaze=null,gazeFor=0,again=0,chased=0;
  // How long the others have been waiting for me, or I for somebody, and whether he has been called.
  let waited=0,wants=0,called=0,last='snowball',beside=0,crowned=false;

  // ---- Who is who
  const me=()=>walk.who==='cat'?walk.skin:walk.who;
  const body=h=>walk.crew?walk.crew.body(h):h==='girl'?walk.girl:h==='dog'?walk.dog:h===walk.skin?walk.cat:walk.mate;
  const away=h=>walk.away(body(h)),live=h=>walk.crew?walk.crew.here(h):h===me();
  const riding=()=>!!walk.car&&(walk.car.riding()||walk.car.out());
  const place=h=>h===walk.skin?walk.tom:walk.mate;
  const here=h=>{const a=body(h);if(!a||a.perch||riding()&&(h==='girl'||h==='dog'))return false;return h==='girl'||h==='dog'||(p=>!!p&&!!p.out&&!p.on&&!p.den)(place(h))};
  // Nobody plays him and I lead him: he does his share by himself, unless he has something to
  // finish or another game has him.
  const led=h=>!away(h)&&!live(h)&&here(h)&&!walk.busy()&&!walk.over&&!(walk.antics&&walk.antics.kept(body(h)))&&!taken(body(h))&&!walk.due(body(h));
  const roller=h=>balls.find(q=>q.by===h);
  const inFilm=h=>!!film&&(h==='girl'?film.girl:h==='dog'?film.dog:false);
  const laden=h=>h==='dog'&&(!!walk.treasure||body('dog').carry)||h==='girl'&&walk.bag;
  // Where the story is.
  const parts=['eyes','arms','hat','nose'];
  function stage(){
    if(!has('up'))return has('base')&&has('second')?'lift':'roll';
    for(const n of parts)if(!has(n))return n;
    // Lili has it in her mouth, he has none, or he has one that nobody has eaten yet.
    if(stolen)return 'share';if(nose==='none')return 'cone';if(!has('done')||nose==='carrot')return 'crime';
    return old&&!has('lili')?'lili':had.lili&&!has('puss')?'puss':''
  }
  // The first row for a cat: beside him in the picture, never behind his back.
  const front2=spot(1.62,1.05),brim=spot(1.02,.98);
  const missing=k=>!has('up')&&!has(k?'second':'base');
  const target=k=>k?park:man;
  // Somebody of flesh and blood is near him.
  const crowd=far=>heroes.some(h=>live(h)&&here(h)&&(gap(body(h),man)<far||balls.some(q=>q.by&&gap(body(h),q)<far)));

  // ---- Rolling. She pushes, so the ball is the middle of every turn and she walks round it.
  const lump={x:0,y:0,z:0};
  function grab(h,k){
    const a=body(h),q=balls[k],lying=q.r>0;
    q.by=h;q.v=q.age=q.idle=q.kick=q.rest=q.late=0;q.goal=null;q.leg=-1;
    q.off=0;if(lying){a.heading=atan2(q.x-a.x,q.z-a.z);q.off=gap(a,q)-q.r-arm[h];q.age=.8}
    else{q.r=.03;q.moved=q.sneezed=0;const d=arm[h]+small;q.x=a.x+sin(a.heading)*d;q.z=a.z+cos(a.heading)*d;
      if(!nav.valid(q.x,q.z,.2))for(let i=1;i<12;i++){const b=a.heading+(i%2?1:-1)*i*.28,x=a.x+sin(b)*d,z=a.z+cos(b)*d;if(nav.valid(x,z,.2)){a.heading=b;q.x=x;q.z=z;break}}}
    // One that lies far away may still be rolled home from there.
    q.out=max(21,gap(q,man)+.6);
    a.way=[];a.goal=null;q.told=0;awake=8;pause=0;report(q);emit('start',{x:q.x,y:.1,z:q.z,h,k,lying})
  }
  const report=q=>{q.told=1.4;tell(ROLL,q.k,q.x,q.z,q.r,heroes.indexOf(q.by),q.moved)};
  function letGo(q,quiet){if(!q.by)return;const mine=!away(q.by);q.by='';q.v=0;if(q.r<small)q.r=0;if(mine&&!quiet)report(q)}
  // Where somebody rolls who has nobody at the stick: round the ring she, on the lawn across the path Lili.
  const loops=[[],[]];
  for(let i=0;i<9;i++){const a=i/9*2*PI,p={x:man.x-.35+sin(a)*1.75,z:man.z+cos(a)*1.75},o={x:-2.35+sin(a)*1.5,z:-7.0+cos(a)*1.05};if(nav.valid(p.x,p.z,.42))loops[0].push(p);if(nav.valid(o.x,o.z,.36))loops[1].push(o)}
  function next(q){
    if(ready(q))return target(q.k);
    const l=loops[q.k];
    if(q.leg<0){let best=0;l.forEach((p,i)=>{if(gap(p,q)+(gap(p,q)<.5?2:0)<gap(l[best],q))best=i});q.leg=best}
    if(gap(l[q.leg],q)<.5)q.leg=(q.leg+1)%l.length;
    return l[q.leg]
  }
  const ready=q=>q.r>=full[q.k]*.93;
  function drive(q,dt,push,input){
    const h=q.by,a=body(h),mine=h===me(),reach=q.r+arm[h]+(q.off-=clamp(q.off*ease(dt,7),-2.4*dt,2.4*dt));
    let wx=0,wz=0,v=0;
    // The stick, a finger on the ground, or, if nobody does anything for a while, by herself.
    const cat=heroes.find(c=>cats[c]&&cats[c].on===q.k&&c===me()),steer=mine||!!cat&&!live(h);
    if(steer&&push>.12){q.idle=0;q.goal=null;wx=input.x/push;wz=input.z/push;v=min(1,push*1.1)}
    else{
      q.idle+=dt;
      const p=q.goal||(steer&&q.idle<(mine?4.5:.6)?null:next(q));
      if(p){wx=p.x-q.x;wz=p.z-q.z;const l=hypot(wx,wz);if(q.goal&&l<.3)q.goal=null;else{wx/=l;wz/=l;v=.9}}
    }
    // Big enough and still nowhere near the ring: little by little it finds the way home by itself.
    q.late=ready(q)?q.late+dt:0;
    const pull=steer&&v>0?clamp((q.late-(cat?1:7))/(cat?3:16),0,1):0;
    if(pull>0){const p=target(q.k),x=p.x-q.x,z=p.z-q.z,l=hypot(x,z)||1;wx=wx*(1-pull*.8)+x/l*pull;wz=wz*(1-pull*.8)+z/l*pull}
    if(q.age<.95||q.rest>0)v=0;
    // The one who is ahead waits for the other, so that both are done together.
    if(!mine&&!cat&&q.k===1&&balls[0].by&&!has('base')&&q.r/full[1]>balls[0].r/full[0]+.12)v*=.45;
    const goal=v>0?atan2(wx,wz):a.heading,d=turn(a.heading,goal),rate=mix(4.6,2.5,q.r/.44);
    if(v>0)a.heading+=clamp(d,-rate*dt,rate*dt);
    q.v+=(v*max(0,cos(turn(a.heading,goal)))*mix(1.95,1.25,(q.r-small)/.32)*(q.kick>0?1.55:1)-q.v)*ease(dt,v>0?7:9);
    q.kick=max(0,q.kick-dt);
    const ox=q.x,oz=q.z,ax=a.x,az=a.z,R=max(.24,q.r*.9);
    lump.x=q.x;lump.y=0;lump.z=q.z;nav.move(lump,sin(a.heading)*q.v*dt,cos(a.heading)*q.v*dt,R);
    if(q.k===1&&has('base'))clear(lump,man,man.base+q.r+.02,3*dt);
    for(const o of balls)if(o!==q&&o.r>.1&&(o.by||missing(o.k)))clear(lump,o,o.r+q.r,2*dt);
    q.x=lump.x;q.z=lump.z;
    const px=q.x-sin(a.heading)*reach,pz=q.z-cos(a.heading)*reach;
    const far=hypot(px-a.x,pz-a.z),k=min(1,4*dt/max(1e-6,far));a.floor=nav.move(a,(px-a.x)*k,(pz-a.z)*k,.23);a.y=a.floor=floorY;a.air=false;a.v=0;a.windup=0;
    if(has('base'))clear(a,man,man.base+(h==='girl'?.15:.19),3*dt);
    // A wall behind her: then the ball comes to her, never the other way round.
    if(hypot(a.x-px,a.z-pz)>.04){
      a.heading+=turn(a.heading,atan2(q.x-a.x,q.z-a.z))*ease(dt,10);
      lump.x=q.x;lump.z=q.z;nav.move(lump,a.x+sin(a.heading)*reach-q.x,a.z+cos(a.heading)*reach-q.z,.24);q.x=lump.x;q.z=lump.z
    }
    const way=hypot(q.x-ox,q.z-oz),moved=min(3,hypot(a.x-ax,a.z-az)/dt);
    a.moved=true;a.pace+=(moved-a.pace)*ease(dt,12);if(a.pace<.03)a.pace=0;a.speed=clamp(a.pace/run,0,1);a.way.length=0;a.goal=null;
    grow(q,way,mine||!!cat)
  }
  function grow(q,way,mine){
    q.age+=dt0;q.moved+=way;
    if(q.age<.95)q.r=max(q.r,mix(.03,small+.015,go(q.age,.1,.9)));
    else q.r=min(full[q.k],q.r+way*.0215*(lawn(q.x,q.z)?1:.6)*(q.kick>0?1.7:1)*(q.k&&has('base')&&!mine?1.7:1));
    // Brought home too early: the ring itself lends the rest, handful by handful.
    if(q.age>1&&!ready(q)&&q.r>full[q.k]*.45&&gap(q,target(q.k))<.6&&q.by){q.r+=.04*dt0;if((q.crunch=(q.crunch||0)+dt0*.9)>.4){q.crunch=0;emit('pat',{x:q.x,y:q.r,z:q.z,r:q.r,k:q.k})}}
    // Snow in her nose, twice on the way.
    if(q.by==='dog'&&q.sneezed<2&&q.r>(q.sneezed?.235:.18)&&!q.rest){q.sneezed++;q.rest=1.25;emit('tickle',Object.assign({h:'dog'},nosePoint('dog')))}
    if(q.rest>0){const b=q.rest;q.rest=max(0,q.rest-dt0);if(b>.62&&q.rest<=.62)emit('sneeze',Object.assign({h:'dog'},nosePoint('dog')))}
    if(way>0&&(q.crunch=(q.crunch||0)+way)>.4){q.crunch=0;emit('roll',{x:q.x,y:q.r,z:q.z,r:q.r,k:q.k})}
  }
  let dt0=0;
  const nosePoint=h=>{const a=body(h);return {x:a.x+sin(a.heading)*.42,y:.42,z:a.z+cos(a.heading)*.42}};
  // Out of a round thing, and past it if one walks right at its middle.
  function clear(p,o,r,most=9){
    let x=p.x-o.x,z=p.z-o.z,d=hypot(x,z);if(d>=r)return;
    if(d<1e-3){x=1;z=0;d=1}
    // Not in one leap: `most` is what one step may do.
    const k=min(r-d,most);p.x+=x/d*k;p.z+=z/d*k
  }
  // Somebody else's ball: it is where his hero pushes it on this very screen.
  function follow(q,dt){
    const a=body(q.by),d=q.r+arm[q.by],ox=q.x,oz=q.z;q.x=a.x+sin(a.heading)*d;q.z=a.z+cos(a.heading)*d;
    const way=hypot(q.x-ox,q.z-oz);
    // She is somebody else's all at once, who knows nothing of it: it stays where it was.
    if(way>2||(q.silent+=dt)>4.5){q.x=ox;q.z=oz;letGo(q);return}
    q.v=min(3,way/dt);grow(q,way<.5?way:0,true)
  }
  function rolling(dt,push,input){
    dt0=dt;
    for(const q of balls){
      if(!missing(q.k)){if(q.by||q.r){q.by='';q.r=0}continue}
      if(!q.by)continue;
      const mine=!away(q.by);
      if(!here(q.by)||mine&&(walk.busy()||walk.over||laden(q.by))){letGo(q);continue}
      if(inFilm(q.by))continue;
      if(mine){
        q.silent=0;drive(q,dt,push,input);
        // She has gone right out of the yard with it.
        if(gap(q,man)>(q.out||21)){letGo(q);continue}
        if((q.told-=dt)<=0)report(q);
        if(ready(q)&&q.age>1&&gap(q,target(q.k))<1.05&&!film)begin(q.k?'park':'settle',0,q)
      }else follow(q,dt)
    }
  }

  // ---- Films
  const mineIn=o=>o.girl&&!away('girl')||o.dog&&!away('dog');
  // Who leads a film: the owner of the one who does the work.
  const leads=()=>!!film&&!away(film.girl&&film.id!=='steal'?'girl':'dog');
  // First to their places, then everybody hears of it. Returns false when it cannot be now.
  // `asked`: I have pressed for it myself, so my own Lili takes part.
  function plan(id,x=0,asked=false){
    const c=story[id].cast,girl=id==='share'||(id==='steal'?led('girl')&&!laden('girl'):!!c&&!!c.girl),dog=id==='share'||!!c&&!!c.dog&&(id==='steal'||(led('dog')||asked&&me()==='dog'&&!away('dog')&&here('dog')&&!walk.busy())&&!laden('dog'));
    if(film||girl&&(away('girl')||!here('girl'))||id==='steal'&&away('dog'))return false;
    for(const q of balls)if(q.by==='girl'&&girl||q.by==='dog'&&dog)return false;
    if(dog&&walk.tom&&walk.tom.on&&!away(walk.skin))walk.tom.alight();
    film={id,x,girl,dog,t:-1,wait:0,near:{},n:0,from:{},px:0,pz:0};loose=false;tug=0;last=picture(id,x);
    if(id==='share')side();
    for(const h of pair)if(inFilm(h)&&!away(h)){const a=body(h);a.goal=null;a.way=[]}
    awake=8;return true
  }
  function begin(id,x,q){
    // Whoever has rolled it brings it home, she or Lili.
    // It begins by itself, so the thumb is still pushing: that does not call it off, see play().
    if(!film){film={id,x,girl:q.by==='girl',dog:q.by==='dog',t:0,wait:0,n:0,from:{},px:q.x,pz:q.z};loose=false;tug=0}
    film.k=q?q.k:0;starts();if(q)aside(q);
    if(q){q.by='';q.v=0}
    tell(FILM,films.indexOf(film.id),film.x,(film.girl?1:0)+(film.dog?2:0),film.px,film.pz,film.k||0)
  }
  // She may stand on the very spot where the ball belongs: then she makes room for it.
  function aside(q){
    const h=film.girl?'girl':'dog',a=body(h),o=target(q.k),r=max(gap(a,o),full[q.k]+arm[h]+.05);let least=1e9;
    for(let i=0;i<16;i++){
      const b=i*PI/8,x=o.x+sin(b)*r,z=o.z+cos(b)*r;let n=hypot(x-a.x,z-a.z);
      if(!nav.valid(x,z,.24))n+=9;if(q.k&&hypot(x-man.x,z-man.z)<.68)n+=5;if(!q.k&&(has('second')||balls[1].r)&&hypot(x-(has('second')?park.x:balls[1].x),z-(has('second')?park.z:balls[1].z))<.5)n+=5;
      if(n<least){least=n;film.sx=x;film.sz=z}
    }
  }
  function starts(){
    const id=film.id;film.t=0;film.n=0;awake=8;last=picture(id,film.x);waited=wants=called=0;
    for(const h of pair){const a=body(h);film.from[h]={x:a.x,z:a.z}}
    if(id==='crime'||id==='steal'){nose='carrot';stolen=false}
    if(id==='share'){nose='none';stolen=true;side()}
    if(id==='cone'){nose='none';stolen=false}
    if(id==='nose'){nose=has('done')?'none':'';stolen=false;root=film.x&2?1:0}
    emit('film',{id})
  }
  // From where one sees both of them, and no snowman, post or bush stands in between.
  function side(){const a=body('girl'),b=body('dog');look(a,b);film.yaw=best;film.home=atan2(man.x-(a.x+b.x)/2,man.z-(a.z+b.z)/2)}
  let best=0;
  function look(a,b){
    const x=(a.x+b.x)/2,z=(a.z+b.z)/2,h=atan2(b.x-a.x,b.z-a.z),c=walk.lens,l=c?atan2(-(c.x-x),c.z-z):PI/2;
    let least=1e9;
    // Best of all he looks on between the two.
    const him=has('base')&&hypot(man.x-x,man.z-z)<2.2?atan2(man.x-x,z-man.z):null;
    for(const o of [0,.22,-.22,.45,-.45])for(const s of [1,-1]){
      const yaw=h+s*PI/2+o;let n=abs(turn(l,yaw))*.35+abs(o)*1.7+(him===null?0:abs(turn(yaw,him))*.8);
      for(let d=.5;d<2.7;d+=.3){const u=x-sin(yaw)*d,v=z+cos(yaw)*d;if(hypot(u-man.x,v-man.z)<.72||has('lili')&&hypot(u-family.lili.at.x,v-family.lili.at.z)<.4||has('puss')&&hypot(u-family.puss.at.x,v-family.puss.at.z)<.4)n+=4;else if(!nav.valid(u,v,.12))n+=.7}
      if(n<least){least=n;best=yaw}
    }
    return least
  }
  function seatFor(f,a,b){
    const p={x:0,z:0};let least=1e9;f.for={x:b.x,z:b.z};f.at={x:a.x,z:a.z};f.two=null;
    if(!away('dog')&&has('base')&&gap(b,man)<2.4&&!roller('dog')){const s=b.z>=a.z?1:-1;f.at=spot(-.35*s,1.02);f.two=spot(.35*s,1.02);return}
    for(let i=0;i<16;i++){
      const w=i*PI/8;p.x=b.x+sin(w)*.68;p.z=b.z+cos(w)*.68;
      if(!nav.valid(p.x,p.z,.2)||has('base')&&gap(p,man)<.66)continue;
      const n=look(p,b)+gap(p,a)*.55;if(n<least){least=n;f.at.x=p.x;f.at.z=p.z}
    }
  }
  function cancel(quiet){
    if(!film)return;
    const mine=leads(),f=film;film=null;
    if(f.t>=0&&(f.id==='settle'||f.id==='park')&&missing(f.k)){const q=balls[f.k];q.x=f.px;q.z=f.pz}
    pause=1.5;idle=0;
    if(mine&&f.t>=0&&!quiet)tell(FILM,0)
  }
  // My hero does something else. His own film ends with that, on every screen. A film that
  // somebody else leads goes on over there, so it goes on here as well, only without him.
  function depart(){
    if(!film)return;
    if(film.t<0||leads()){cancel();return}
    for(const h of pair)if(film[h]&&!away(h))film[h]=false
  }
  const goal={s:0,f:0,ls:0,lf:0},pt={},eye={};
  function gather(dt){
    const f=film,c=story[f.id].cast;f.wait+=dt;let there=true;
    if(f.id==='share'){
      // She comes round to the side of Lili from where one sees them both, and him in between.
      const a=body('girl'),b=body('dog'),d=gap(a,b);
      if(!away('girl')){
        if(!f.at||!f.two&&gap(f.for,b)>.3)seatFor(f,a,b);
        spot(0,0,pt);pt.x=f.at.x;pt.z=f.at.z;if(has('base')&&crosses(a,pt))round(a,pt);
        if(!(gap(a,f.at)<.1)&&!kit.go(a,pt,2.5,dt,pt.x===f.at.x?.07:.2)&&f.wait<4||pt.x!==f.at.x&&f.wait<4)there=false;else{kit.rest(a,dt);kit.face(a,b,dt,10)}
      }
      if(!away('dog')){
        // Near him they sit down before him, one on each side, and he looks on between them.
        const past=f.two&&crosses(b,f.two);if(f.two){pt.x=f.two.x;pt.z=f.two.z;if(past)round(b,pt)}
        if(f.two&&gap(b,f.two)>.1&&f.wait<4&&(!kit.go(b,pt,2.4,dt,past?.2:.07)||past))there=false;else{kit.rest(b,dt);kit.face(b,a,dt,8)}
      }
      if(d>.95||f.wait<.25)there=false;else if(f.wait>.25)there=true;
      if(f.wait>7&&!there)return cancel(true)
    }else for(const h in c)if(inFilm(h)){
      if(away(h)){if(h==='girl')return cancel(true);continue}
      const a=body(h),[s,q,ls,lf]=c[h],p=spot(s,q,pt);
      // Not right through him: round his front.
      const last=!(has('base')&&crosses(a,p));if(!last)round(a,p);
      const d=gap(a,p);f.near[h]=last&&d<.8;
      if(last&&d<.1||kit.go(a,p,h==='dog'?2.8:2.4,dt,last?.07:.2)&&last){kit.rest(a,dt);kit.face(a,spot(ls,lf,eye),dt,10)}else there=false
    }
    // Somebody else may stand on that very spot: near enough is good enough.
    if(there||f.wait>2.4&&(!f.girl||f.near.girl||away('girl'))&&(!f.dog||f.near.dog||away('dog')))return begin(f.id,f.x);
    if(f.wait<6.5)return;
    // Something is in somebody's way. Without her it does not work, without Lili it mostly does.
    for(const h of pair)if(inFilm(h)&&!away(h)&&!f.near[h]){if(h==='girl'&&f.id==='steal'){f.girl=false;continue}if(h==='girl'||f.id==='crime'||f.id==='steal')return cancel(true);f.dog=false}
    begin(f.id,f.x)
  }
  // The next step on a circle round his front, on the way to p.
  function round(a,p){
    const at=q=>atan2(q.z-man.z,man.x-q.x),b=at(a),c=b+clamp(at(p)-b,-.7,.7),r=clamp(gap(a,man),1.15,1.6);
    return spot(sin(c)*r,cos(c)*r,p)
  }
  // Does the straight way lead through the snowman?
  function crosses(a,p){
    const x=p.x-a.x,z=p.z-a.z,l=x*x+z*z;if(l<.2)return false;
    const u=clamp(((man.x-a.x)*x+(man.z-a.z)*z)/l,0,1);return u>.05&&u<.95&&hypot(a.x+x*u-man.x,a.z+z*u-man.z)<.62
  }
  function play(dt,push){
    const f=film;
    if(f.girl&&!here('girl')||(f.id==='steal'||f.id==='share')&&!here('dog')||walk.over){cancel(true);return}
    // My own scene, a prank or the pause of the walk has the bodies.
    if(!away('girl')&&f.girl&&walk.busy()||!away('dog')&&f.dog&&walk.busy()){depart();if(film!==f)return}
    // A firm push on the stick calls it off. A thumb that was already pushing gets more time.
    if(f.girl&&me()==='girl'||f.dog&&me()==='dog'){
      if(push<.2)loose=true;tug=push>.4?tug+dt:0;
      if(tug>(loose?(f.t<0?.3:.8):3)){depart();if(film!==f)return}
    }
    if(f.t<0){if(mineIn(f))gather(dt);return}
    const S=story[f.id],speed=haste>0?1.5:1;haste=max(0,haste-dt);
    f.t+=dt*speed;
    for(const h of pair)if(inFilm(h)&&!away(h)){
      const a=body(h),ox=a.x,oz=a.z;a.moved=true;
      if(S.way){
        S.way(h,f.t,goal);const p=spot(goal.s,goal.f,pt),k=go(f.t,0,.4),o=f.from[h];
        a.x=mix(o.x,p.x,k);a.z=mix(o.z,p.z,k);const l=spot(goal.ls,goal.lf,eye);
        if(hypot(l.x-a.x,l.z-a.z)>.05)a.heading+=turn(a.heading,atan2(l.x-a.x,l.z-a.z))*ease(dt,11)
      }else if(S.cast&&S.cast[h]){
        const [s,q,ls,lf]=S.cast[h],p=spot(s,q,pt),k=go(f.t,0,.4),o=f.from[h];a.x=mix(o.x,p.x,k);a.z=mix(o.z,p.z,k);kit.face(a,spot(ls,lf,eye),dt,10)
      }else if(f.sx!==undefined){const k=go(f.t,.02,.6),o=f.from[h];a.x=mix(o.x,f.sx,k);a.z=mix(o.z,f.sz,k);kit.face(a,target(f.k),dt,10)}
      else if(f.id==='share')kit.face(a,body(h==='girl'?'dog':'girl'),dt,8);
      a.y=a.floor=floorY;a.air=false;a.v=0;
      const v=min(3,hypot(a.x-ox,a.z-oz)/dt);a.pace+=(v-a.pace)*ease(dt,12);if(a.pace<.03)a.pace=0;a.speed=clamp(a.pace/run,0,1);a.way.length=0;a.goal=null
    }
    if((f.id==='settle'||f.id==='park')&&missing(f.k)){
      const q=balls[f.k],u=go(f.t,.05,.62),o=target(f.k);q.r=max(q.r,mix(full[f.k]*.93,full[f.k],u));q.x=mix(f.px,o.x,u);q.z=mix(f.pz,o.z,u)
    }
    while(film===f&&f.n<S.cues.length&&f.t>=S.cues[f.n][0])cue(S.cues[f.n++]);
    if(film===f&&f.t>=S.T)ended()
  }
  const tall={girl:1.05,dog:.62};
  function cue([,name,arg]){
    const f=film,own=leads(),g1=body('girl'),d1=body('dog');
    if(name==='did'){
      const two=f.x&2?{eyes:'eyes2',arms:'arms2',hat:'hat2',nose:'nose2'}[arg]:'';
      for(const n of two?[arg,two]:[arg])if(own)did(n);else if(!keep.has('snowman',steps[n]))owed[n]=1.6;
      if(arg==='nose')nose=has('done')?'carrot':'';if(arg==='done')nose='';return
    }
    if(name==='stolen'){stolen=true;nose='none';chased=0;emit(name,{x:d1.x,y:.6,z:d1.z,h:'dog'});return}
    if(name==='eaten'){stolen=false;nose='none'}
    if(name==='joy'&&!away('girl')&&f.girl)g1.cheer=max(g1.cheer||0,f.id==='settle'?1:0);
    if(name==='proud'&&!away('girl'))g1.cheer=1.9;
    const him=/plop|poke|thud|wake|creak|boing|squeak|achoo|crunch/.test(name),who=arg||(/woof|sneeze|blink/.test(name)?'dog':'girl'),a=body(who);
    const y=name==='plop'?f.id==='lift'?.82:.1:name==='thud'&&f.id==='lift'?.1:name==='poke'&&f.id==='arms'?.66:1.02;
    const p=f.id==='park'||name==='thud'&&f.id==='lift'?park:man;
    emit(name,him?{id:f.id,x:p.x-(name==='plop'||p===park?0:.3),y,z:p.z,h:who}:{id:f.id,x:a.x,y:tall[who],z:a.z,h:who})
  }
  function ended(){
    const f=film,own=leads();lately=time;if(inFilm(me()))after=.5;film=null;pause=.35;idle=0;
    if(!own)return;
    // One thing leads to the next as long as the one who does it is led by the game or has just done it.
    // A Lili with a player of her own has a button for that.
    if(f.id==='nose'&&led('dog')&&!laden('dog'))plan('crime',f.x&1|(random()<.5?1:0));
    else if(f.id==='share'&&!away('girl'))plan('cone',0,f.dog)
  }

  // ---- Cats: on the ball like in a circus, and on top of his hat
  const top=(c,out)=>{
    if(c.on===2){out.x=man.x;out.z=man.z;out.y=man.hat+(has('hat')?has('hat2')?.2:.27:0)-.05*c.push;out.h=man.h;return out}
    // Face to face with the one who rolls, on the far side of the ball: her nose is on this one.
    const q=balls[c.on],a=q.by?body(q.by):null,h=a?a.heading:c.h+PI,d=a?mix(.13,.05,clamp((q.r-.2)/.24,0,1)):0;
    out.x=q.x+sin(h)*d;out.z=q.z+cos(h)*d;out.y=q.r*.95+sqrt(q.r*q.r-d*d)-.03;out.h=h+PI;return out
  };
  const tp={x:0,y:0,z:0,h:0};
  const rider=(k,but)=>tabby.find(h=>h!==but&&cats[h]&&cats[h].on===k&&!cats[h].down);
  // Two in the same moment for one place: a played cat stays before a led one, Winter before Ryzhik.
  const first2=h=>(live(h)?0:10)+tabby.indexOf(h);
  function giveWay(h,on){
    const c=cats[h],o=1-on;if(!c||c.down)return;
    if(on<2&&balls[o].by&&balls[o].r>.21&&!ready(balls[o])&&!rider(o,h)&&gap(body(h),balls[o])<3){const air=c.t>0;hopOn(h,o);if(air)cats[h].t=0;return}
    hopOff(h);if(on<2)c.then=on
  }
  // Beside the ball, half behind it, his forehead on the snow.
  function shoulder(h,k){
    const a=body(h),q=balls[k],r=q.by&&body(q.by);if(!r||cats[h])return;
    const x=a.x-q.x,z=a.z-q.z;shoves[h]={k,t:0,idle:0,s:x*cos(r.heading)-z*sin(r.heading)>0?1:-1,loose:false,tug:0};
    a.way=[];a.goal=null;tell(CAT,heroes.indexOf(h),5+k,shoves[h].s);awake=8;nudged(k,h)
  }
  function unshove(h,quiet){if(!shoves[h])return;shoves[h]=null;if(!away(h)&&!quiet)tell(CAT,heroes.indexOf(h),9,0)}
  // The ball belongs to whoever rolls it, so his screen has to hear of the push.
  function nudged(k,h){
    const q=balls[k];if(!q.by)return;
    if(away(q.by))tell(ASK,5,k);else{q.kick=.75;if(q.age>1&&!ready(q))q.r=min(full[k],q.r+.004)}
    emit('shove',{x:q.x,y:q.r,z:q.z,h,r:q.r})
  }
  function shoulders(dt,push){
    for(const h of tabby){
      const c=shoves[h];if(!c)continue;
      const a=body(h),p=place(h),q=balls[c.k],r=q.by&&body(q.by);
      if(!p||!p.out||p.on||p.den||cats[h]||!missing(c.k)){unshove(h);continue}
      if(away(h))continue;
      if(!r||ready(q)||inFilm(q.by)||walk.busy()||walk.over){unshove(h);continue}
      c.t+=dt;c.idle+=dt;
      if(h===me()){if(push<.2)c.loose=true;c.tug=push>.4?c.tug+dt:0;if(c.tug>(c.loose?.2:1.2)||c.idle>7){unshove(h);continue}}
      else if(c.t>7){unshove(h);continue}
      const w=r.heading+PI+c.s*-.92,d=q.r+.27,tx=q.x+sin(w)*d-a.x,tz=q.z+cos(w)*d-a.z,l=hypot(tx,tz),k=min(l,min(3.1,l*7+q.v)*dt),ox=a.x,oz=a.z;
      a.floor=nav.move(a,l>1e-4?tx/l*k:0,l>1e-4?tz/l*k:0,.2);a.y=a.floor=floorY;a.air=false;a.v=0;a.moved=true;a.way.length=0;a.goal=null;
      const v=min(3,hypot(a.x-ox,a.z-oz)/dt);a.pace+=(v-a.pace)*ease(dt,12);if(a.pace<.03)a.pace=0;a.speed=clamp(a.pace/run,0,1);
      a.heading+=turn(a.heading,l>.5?atan2(tx,tz):atan2(q.x-a.x,q.z-a.z))*ease(dt,12);c.near=l<.3
    }
  }
  function hopOn(h,on){
    const a=body(h);cats[h]={on,t:-.14,x:a.x,y:a.y,z:a.z,h:a.heading,push:0,flip:0,up:false,down:null,age:0,rest:0,loose:false,tug:0};
    a.way=[];a.goal=null;a.pace=a.speed=0;tell(CAT,heroes.indexOf(h),on,0);awake=8;emit('hop',{x:a.x,y:.3,z:a.z,h})
  }
  // A finger on the button may mean what was true a moment ago, see steady.js. Is somebody up there by
  // now, he pushes; two bodies in one place there are never.
  function board(h,k){
    const q=balls[k];if(cats[h]||shoves[h]||body(h).air||!q.by||ready(q))return;
    if(rider(k,h))shoulder(h,k);else hopOn(h,k)
  }
  function hopOff(h){
    const c=cats[h],a=body(h);if(!c||c.down)return;
    let best=null,cost=1e9;
    for(let i=0;i<16;i++){const b=a.heading+i*PI/8,x=a.x+sin(b)*(c.on===2?.95:.85),z=a.z+cos(b)*(c.on===2?.95:.85);if(!nav.valid(x,z,.24))continue;let n=.12*min(i,16-i);for(const o of heroes)if(o!==h&&here(o)&&hypot(body(o).x-x,body(o).z-z)<.5)n+=2;for(const q of balls)if(q.r&&hypot(q.x-x,q.z-z)<q.r+.3)n+=2;if(has('base')&&hypot(man.x-x,man.z-z)<.75)n+=3;if(n<cost){cost=n;best={x,z}}}
    c.down=best||{x:a.x,z:a.z};c.t=0;c.x=a.x;c.y=a.y;c.z=a.z;tell(CAT,heroes.indexOf(h),9,0);emit('off',{x:a.x,y:a.y,z:a.z,h})
  }
  function flip(h){const c=cats[h];if(!c||!c.up||c.down||c.flip>0)return;c.flip=1e-3;tell(CAT,heroes.indexOf(h),c.on,1);const a=body(h);emit('flip',{x:a.x,y:a.y,z:a.z,h,on:c.on})}
  // Where he is drawn and stands, on every screen from its own ball.
  function perch(h,dt){
    const c=cats[h],a=body(h);
    if(!c)return;
    const mine=!away(h);
    if(dt){
      c.age+=dt;c.t+=dt;c.push+=((c.up?1:0)-c.push)*ease(dt,14);
      if(c.flip>0){c.flip+=dt/.56;if(c.flip>=1){c.flip=0;c.push=1.9;emit('land',{x:a.x,y:a.y,z:a.z,h,on:c.on})}}
    }
    if(c.down){
      const u=min(1,c.t/.42);
      if(mine){a.x=mix(c.x,c.down.x,u);a.z=mix(c.z,c.down.z,u);a.y=mix(c.y,floorY,u)+.3*4*u*(1-u);a.air=u<1;a.v=((floorY-c.y)+1.2*(1-2*u))/.42;a.floor=floorY;a.heading+=turn(a.heading,atan2(c.down.x-c.x,c.down.z-c.z))*ease(dt||0,16)}
      a.tumble=0;if(u>=1){cats[h]=null;if(mine){resetJump(a);a.y=a.floor=floorY;a.impact=.235;a.pace=a.speed=0;if(c.then>=0&&balls[c.then].by&&!ready(balls[c.then]))shoulder(h,c.then)}}
      return
    }
    top(c,tp);
    if(!c.up){
      if(c.t<0){if(mine){a.windup=max(.001,-c.t/.14*.196);a.heading+=turn(a.heading,atan2(tp.x-a.x,tp.z-a.z))*ease(dt||0,24)}return}
      const high=c.on===2,u=min(1,c.t/(high?.5:.38));
      a.x=mix(c.x,tp.x,u);a.z=mix(c.z,tp.z,u);a.y=mix(c.y,tp.y,u)+(high?.42:.3)*4*u*(1-u);a.air=true;a.windup=0;a.v=((tp.y-c.y)+(high?1.7:1.2)*(1-2*u))/(high?.5:.38);a.floor=floorY;
      if(u<1)return;
      if(high&&h===me())crowned=true;
      c.up=true;c.age=0;c.push=high?2.2:1.4;a.air=false;a.v=0;a.impact=.235;emit('land',{x:tp.x,y:tp.y,z:tp.z,h,on:c.on,first:true});return
    }
    const v=c.on===2?0:balls[c.on].v,e=c.flip>0?c.flip:0;
    a.x=tp.x;a.z=tp.z;a.y=tp.y+.46*4*e*(1-e);a.air=false;a.v=0;a.windup=0;a.floor=floorY;a.tumble=e;
    a.heading+=turn(a.heading,tp.h)*(dt?ease(dt,10):1);a.pace=c.flip>0?0:min(2.3,v*1.25);a.speed=clamp(a.pace/run,0,1)
  }
  function circus(dt,push){
    for(const h of tabby){
      const c=cats[h];if(!c)continue;
      const p=place(h);
      if(!p||!p.out||p.on||p.den){cats[h]=null;continue}
      if(!away(h)&&(walk.busy()||walk.over)){drop(h);continue}
      perch(h,dt);
      if(!cats[h]||away(h)||c.down)continue;
      if(c.on===2?!has('up'):!missing(c.on)||!balls[c.on].r||film&&(film.id==='settle'||film.id==='park')&&film.k===c.on){hopOff(h);continue}
      // Nobody rolls it any more, or he has had enough up there.
      c.rest=c.on<2&&!balls[c.on].by?c.rest+dt:0;
      if(c.rest>3||!live(h)&&c.age>(c.on===2?9:14)&&!(film&&film.id==='cone')){hopOff(h);continue}
      if(h===me()&&c.on===2){if(push<.2)c.loose=true;c.tug=push>.4?c.tug+dt:0;if(c.tug>(c.loose?.25:2.5))hopOff(h)}
    }
  }
  // At once and without a leap: something else has him.
  function drop(h){
    const a=body(h),c=cats[h];cats[h]=null;a.tumble=0;if(!c)return;
    if(away(h))return;
    const p=c.down||{x:a.x,z:a.z};if(c.up||c.down||c.t>0){let q=p;for(let i=0;i<24&&(!nav.valid(q.x,q.z,.22)||has('base')&&gap(q,man)<.75);i++){const r=.55+.15*(i/8|0),b=i*PI/4;q={x:a.x+sin(b)*r,z:a.z+cos(b)*r}}a.x=q.x;a.z=q.z}
    resetJump(a);a.y=a.floor=floorY;a.pace=a.speed=0;a.way=[];a.goal=null
  }

  // ---- Those nobody plays
  const sitting={dog:0,cat:0};
  function helpers(dt){
    if(film||pause>0||walk.busy()||walk.over||awake<=0){shy=film?0:shy;return}
    const s=stage(),free=h=>led(h)&&!laden(h)&&!roller(h);
    // Her Lili only sits and looks at the carrot: after a while it is too much for her.
    shy=s==='crime'&&me()==='dog'&&!laden('dog')&&gap(body('dog'),man)<2.6&&walk.dog.pace<.2?shy+dt:0;
    if(shy>13){plan('steal',1);return}
    if(s==='roll'){
      // She takes the big one, Lili the other. Nobody begins before somebody has asked for it.
      if(missing(0)&&!balls[0].by&&free('girl'))rolls('girl',0,dt);
      if(missing(1)&&!balls[1].by&&free('dog')&&(balls[0].by||has('base')||balls[1].r>0)&&(!balls[0].by||balls[0].age>1.4))rolls('dog',1,dt)
    }else if(free('girl')||me()==='girl'&&alone()&&!laden('girl')&&!cats.cat&&!cats.red){
      // Whoever only looks on is not left without an end: after a while she goes on by herself.
      idle+=dt;const near=crowd(6.5),mine=me()==='girl';
      if(!near||mine&&walk.lead().pace>.2)idle=0;
      else if(mine){if(idle>12&&!/^(lili|puss)?$/.test(s))plan(s,random()<.5?2:0)}
      else if(s==='lift'&&idle>1.1)plan('lift');
      else if(/^(eyes|arms|hat|nose)$/.test(s)&&idle>7)plan(s,random()<.5?2:0);
      else if(s==='crime'&&idle>1&&free('dog'))plan('crime',random()<.5?1:0);
      else if(s==='share'&&idle>1.6)chase(dt);
      else if(s==='cone'&&idle>.6)plan('cone');
    }else idle=0
  }
  function rolls(h,k,dt){
    const a=body(h),q=balls[k];
    // Half done and left behind: she goes there and goes on. Otherwise near her place.
    const p=q.r>0?q:k?{x:-2.5,z:-8.3}:{x:man.x-.9,z:man.z+.5};
    if(kit.go(a,p,2.5,dt,q.r>0?q.r+arm[h]+.08:.35))grab(h,k);else sitting[h]=.2
  }
  const alone=()=>!walk.crew||!walk.crew.company();
  // Lili has a player and runs about with the carrot: the girl comes after her.
  function chase(dt){
    const a=body('girl'),b=body('dog');sitting.girl=.2;chased+=dt;
    if(!live('dog')){plan('share');return}
    if(gap(a,b)>1.1)kit.go(a,b,2.42,dt,.9);else if(b.pace<.35&&b.y<.1)plan('share')
  }
  // Whoever looks on sits in the first row.
  function audience(dt){
    for(const h of ['dog','cat']){
      const k=h==='dog'?'dog':walk.skin,a=body(k);sitting[h]=max(0,(sitting[h]||0)-dt);
      const on=awake>0&&led(k)&&!inFilm(k)&&!cats[k]&&!shoves[k]&&!roller(k)&&!laden(k)&&(!!film||balls.some(q=>q.by)||/^(lift|eyes|arms|hat|nose|crime|share|cone)$/.test(stage()))&&crowd(6.5);
      if(!on||sitting[h]>0){if(a.seat)a.seat=null;continue}
      const p=h!=='dog'?spot(1.85,1.25,pt):stolen?a:missing(1)?spot(1.6,.9,pt):spot(L[0],L[1],pt);
      a.seat=a.seat||{at:0};const past=has('base')&&crosses(a,p);if(past)round(a,p);
      if(kit.go(a,p,2.2,dt,past?.2:.14)&&!past){kit.rest(a,dt);kit.face(a,balls[0].by&&missing(0)?balls[0]:stolen?walk.girl:man,dt,5);a.seat.at=1}else a.seat.at=0;
      a.moved=true
    }
    sitting.girl=max(0,(sitting.girl||0)-dt)
  }
  // A led cat cannot see a ball roll without having to be on top of it.
  let urge=6;
  function temptation(dt){
    for(const h of tabby){
      if(!body(h)||cats[h]||!led(h))continue;
      const q=balls.find(q=>q.by&&q.r>.2&&!ready(q)&&gap(q,body(h))<2.6);
      if(q&&!shoves[h]&&(urge-=dt)<0){urge=22;if(rider(q.k,h))shoulder(h,q.k);else hopOn(h,q.k)}
    }
  }

  // ---- What the body acts
  const keys=Object.keys(plain);
  function lay(h,f){
    // From places in the yard to the space of the one who reaches out.
    const a=body(h),s=sin(a.heading),c=cos(a.heading);
    for(let i=0;i<2;i++){
      const p=i?f.Lh:f.R,x=i?'lx':'rx',y=i?'ly':'ry',z=i?'lz':'rz';
      if(!p)continue;
      if(p.own){f[x]=p.x;f[y]=p.y;f[z]=p.z;continue}
      const dx=p.x-a.x,dz=p.z-a.z,sx=dx*c-dz*s,sz=dx*s+dz*c;
      f[x]=sx+p.wide;f[y]=p.y-a.y-p.low;f[z]=sz-p.back
    }
    const aim=(x,y,z)=>{const dx=x-a.x,dz=z-a.z;f.ax=dx*c-dz*s;f.ay=y-a.y;f.az=dx*s+dz*c};
    if(f.world)aim(f.world[0],f.world[1],f.world[2]);
    if(f.tip){const p=spot(face.tip[0],face.tip[2]-.05,pt);aim(p.x,face.tip[1],p.z)}
    if(f.ball!==undefined&&f.ball>=0){
      const q=balls[f.ball],r=q.r,reach=hypot(q.x-a.x,q.z-a.z)||r+arm[h];
      if(h==='girl'){
        // Open palms on the round of it, pushing: `n` is the ball where that hand lies, off its middle.
        const k=f.press,b=f.beat,out=min(.15,.42*r+.03);f.right=max(f.right,k);f.left=max(f.left,k);f.flat=max(f.flat,.85*k);
        for(const i of [-1,1]){const e=.62+.3*sin(b*2.6+(i>0?PI:0)),n=sqrt(max(.0004,r*r*1.04-out*out));f[i<0?'rx':'lx']=i*out;f[i<0?'ry':'ly']=r*.94+n*sin(e);f[i<0?'rz':'lz']=reach-n*cos(e)*.93}
      }else{
        // Lili with her nose, a cat with his forehead: he reaches no higher than that.
        const y=h==='dog'?r*1.24:min(.27,r*1.24),n=y-r*.94;f.ax=0;f.ay=y;f.az=reach-(h==='dog'?r*.95:sqrt(max(.0009,r*r-n*n)))
      }
    }
    const o=f.reach&&g.points&&g.points[f.reach==='mouth'?'dogMouth':h==='dog'?'girlNose':'dogNose'];
    if(f.reach==='mouth'){const d=body('dog'),x=o?o.x:d.x+sin(d.heading)*.3,y=o?o.y:.5,z=o?o.z:d.z+cos(d.heading)*.3,dx=x-a.x,dz=z-a.z;f.rx=dx*c-dz*s;f.ry=y-a.y;f.rz=dx*s+dz*c}
    else if(f.reach==='nose'&&o)aim(o.x,o.y,o.z)
  }
  function pose(h,dt){
    const m=mimes[h],a=body(h),f=m.raw;if(!a)return;
    let key='';
    for(const k in plain)f[k]=0;f.R=f.Lh=f.world=null;f.ball=-1;f.reach='';f.tip=0;f.k=1;
    const q=roller(h);
    if(inFilm(h)&&film.t>=0){key=film.id;const S=story[film.id];
      if(film.id==='share'){f.side=film.home===undefined?1:turn(a.heading,film.home)>0?1:-1}
      S.act(h,film.t,f,film.x);if(f.ball>=0)f.ball=film.k;if(S.T-film.t<.22)f.k=(S.T-film.t)/.22}
    else if(q){key='roll'+q.k;push2(h,q,f)}
    else if(cats[h]){key='cat'+cats[h].on;stunt(cats[h],f)}
    else if(shoves[h]&&balls[shoves[h].k].by){const q=balls[shoves[h].k],u=go(shoves[h].t,.15,.5)*(shoves[h].near===false?.3:1);key='shove';f.aim=u;nudge(f,q.k);f.wag=.6;f.shut=.7*u*(q.kick>0?1:.3);f.hz=.1*sin(q.moved*8)*u;f.squash=-.16*(q.kick>0?1:0);f.neck=.3*u;f.wide=.2;f.puff=.4*(q.kick>0?1:0)}
    else if(a.seat&&a.seat.at&&h!=='girl'&&!away(h)){key=stolen&&h==='dog'?'guilty':'seat';if(key==='seat')looks(f,time+h.length);else innocent(f,time)}
    else if(stolen&&h==='dog'){key='thief';f.mouth=.14;f.droop=a.pace<.4?.6:0;f.wide=a.pace<.4?.8:.3;f.wag=.5;f.hz=.14*sin(time*1.6)}
    if(!key){
      if(m.key){m.key='';m.q=0;for(const k of keys)m.was[k]=m.shown[k]||0}
      if(a.fun!==m.shown)return;
      m.q=min(1,m.q+dt/.24);
      if(m.q>=1){a.fun=null;return}
      for(const k of keys)m.shown[k]=m.was[k];m.shown.k=(m.was.k||0)*(1-smooth(m.q));return
    }
    // Another film with a neighbour has him.
    if(a.fun&&a.fun!==m.shown&&a.fun.k>0&&!away(h))return;
    lay(h,f);
    if(key!==m.key){m.key=key;m.q=a.fun===m.shown?0:1;for(const k of keys)m.was[k]=m.shown[k]||0}
    m.q=min(1,m.q+dt/.24);const u=smooth(m.q);
    for(const k of keys)m.shown[k]=u<1?mix(m.was[k],f[k],u):f[k];
    // The hands go along with their weight: from a hand that does nothing no arm swings over.
    if(u<1)for(const [w,...p] of limbs)if(!(m.was[w]>.02))for(const k of p)m.shown[k]=f[k];else if(!(f[w]>.02))for(const k of p)m.shown[k]=m.was[k];
    a.fun=m.shown
  }
  const limbs=[['right','rx','ry','rz'],['left','lx','ly','lz'],['aim','ax','ay','az'],['hands','hh','hd']];
  function push2(h,q,f){
    const v=min(1,q.v/1.4),u=go(q.age,0,.3),big=(q.r-small)/(full[q.k]-small);
    if(h==='girl'){
      // A handful first: pat, pat, and down with it.
      const s=1-go(q.age,.85,1.15);
      f.lean=mix(.5,.18,big)*u+.3*s+.12*v;hands(f,q.k,u,s>0?q.age*5:q.moved/max(.12,q.r));f.hx=-.24*(1-s)*u;f.hz=.05*sin(q.moved*4)*v;
      f.puff=.55*(q.kick>0?1:0);f.laugh=s*.4+(ready(q)?.5:0);f.mouth=.25*v;f.squash=-.1*(q.kick>0?1:0);f.hy=.1*sin(time*1.3)
    }else{
      const n=q.rest>0?bump(1.25-q.rest,.05,.62):0,z=q.rest>0?bump(1.25-q.rest,.6,1.05):0;
      f.aim=u*(1-n)*(1-z);nudge(f,q.k);f.wag=1;f.hx=-.55*n+.65*z+.05*sin(q.moved*9)*v;f.shut=max(n>.3?n:0,z);f.mouth=.5*n;f.squash=.3*n-.4*z;f.neck=.25*u;f.hz=.05*sin(q.moved*7)*v;f.wide=.3*(1-n);f.puff=.3*(q.kick>0?1:0)
    }
  }
  function stunt(c,f){
    if(!c.up||c.down){f.wide=.6;f.k=.6;return}
    if(c.on===2){const b=c.flip>0?0:1;f.sit=b;f.wag=.7;f.hy=.4*sin(time*.9);f.hz=.12*sin(time*1.3);f.shut=.7*smooth(sin(time*.7)*3-1);f.squash=-.25*max(0,c.push-1);return}
    const q=balls[c.on],v=min(1,q.v/1.2);f.wide=.35+.4*(1-v)*abs(sin(time*2.3));f.mouth=.35*v;f.wag=1;f.hz=.14*sin(time*5.2);f.droop=.0;f.arch=.25*(1-v);f.squash=-.22*max(0,c.push-1);f.twist=0;f.hy=.12*sin(time*2.1)
  }

  // ---- His face
  const still0=['pitch','roll','wide','oh','cross','squash','wave','slip','shiver','pop','sniff','leap','spin'];
  let wink=2;
  function feel(dt){
    const m=mood,f=film&&film.t>=0?film:null,S=f&&story[f.id];
    for(const k of still0)m[k]=0;
    m.smile=1;m.one=m.two=has('eyes')?1:0;m.left=m.right=has('arms')?1:0;m.hat=has('hat')?1:0;
    m.nose=nose==='carrot'?1:nose==='none'?0:has('nose')&&!has('done')?1:0;m.cone=nose===''&&has('done')?1:0;
    wink-=dt;if(wink<0)wink=1.8+3.4*random();m.blink=wink<.14?sin(PI*wink/.14):0;
    // His eyes go with whoever comes near.
    if((gazeFor-=dt)<=0){
      gazeFor=1.6+2.4*random();gaze=null;let n=5.5;
      for(const h of heroes)if(here(h)&&!(cats[h]&&cats[h].on===2)){const a=body(h),d=gap(a,man)+random()*1.5;if(d<n){n=d;gaze=h}}
    }
    let yaw=0,gy=0;
    if(gaze&&here(gaze)&&(!f||f.id==='share')){const a=body(gaze),d=turn(man.h,atan2(a.x-man.x,a.z-man.z));if(abs(d)<1.9){yaw=clamp(d,-.62,.62);gy=clamp((a.y+(gaze==='girl'?1:.4)-man.top)/max(.6,gap(a,man)),-.5,.2)}}
    m.gx+=(clamp(yaw*1.5,-1,1)-m.gx)*ease(dt,6);m.gy+=(gy-m.gy)*ease(dt,6);m.yaw+=(yaw*.6-m.yaw)*ease(dt,3);
    const y=m.yaw;if(S&&S.him){S.him(f.t,m,f.x);if(m.yaw!==y){const to=m.yaw;m.yaw=y+(to-y)*ease(dt,9);m.gx+=(clamp(to*2.2,-1,1)-m.gx)*ease(dt,9)}}
    // Under a cat everybody shuts his eyes.
    for(const h of tabby){const c=cats[h];if(c&&c.on===2&&c.up){m.slip=max(m.slip,.8+.12*min(1,c.push-1));m.squash-=.05*max(0,c.push-1);m.oh=max(m.oh,min(1,max(0,c.push-1)));m.smile=1-m.oh}}
    if(jolt&&(jolt.t+=dt)>2.7)jolt=null;
    if(jolt){
      // Off flies the head, once round, and it sits again. The hat is over his eyes, he shakes himself and laughs.
      const t=jolt.t,s=Math.exp(-t*2.3),up=has('up');
      if(up){m.leap=.62*bump(t,.02,.62)+.12*bump(t,.62,.9);m.spin=jolt.side*2*PI*smooth(t/.6)}
      m.roll+=jolt.side*.42*s*sin(t*10);m.pitch+=.16*s*sin(t*8);m.squash-=.22*bump(t,0,.22)+.18*bump(t,.6,.86);
      m.oh=max(m.oh,hold(t,.02,1.5,.06));m.slip=max(m.slip,hold(t,.62,1.75,.08,.2));m.wide=max(m.wide,hold(t,0,2,.05));m.shiver=max(m.shiver,hold(t,1.7,2.3,.1));m.smile=t>1.5?1.6:0
    }
  }

  // ---- Nobody walks through him, the balls or his family
  const rounds=[],pool=[],mounds=[],wait={x:0,z:0};
  function solid(){
    rounds.length=0;
    if(has('base'))rounds.push(man,man.base);
    if(has('second')&&!has('up')&&!(film&&film.id==='lift'))rounds.push(park,full[1]);
    if(has('lili'))rounds.push(family.lili.at,family.lili.r);if(has('puss'))rounds.push(family.puss.at,family.puss.r);
    for(const q of balls)if(q.r>.1&&missing(q.k))rounds.push(q,q.r);
    // Whoever plays a scene has his place for himself.
    if(film&&film.t>=0)for(const h of pair)if(inFilm(h))rounds.push(body(h),.26);
  }
  function bounce(dt){
    solid();if(!rounds.length)return;
    for(const h of heroes){
      const a=body(h);if(!a||!here(h)||away(h)||a.y>.5||cats[h]||inFilm(h)&&(film.t>=0||film.near&&film.near[h]))continue;
      // Between two of them she is pushed no faster than by one.
      let left=5*dt;
      for(let i=0;i<rounds.length;i+=2){
        const o=rounds[i],r=rounds[i+1]+(h==='girl'?.14:h==='dog'?.18:.14);
        if(o===a||o.by===h||o.by&&(roller(h)||shoves[h]))continue;
        let x=a.x-o.x,z=a.z-o.z,d=hypot(x,z);if(d>=r)continue;
        if(d<.01){x=1;z=0;d=1}
        // With the stick she comes to a stand before him. Whoever has a way of his own goes round.
        const s=sin(a.heading),c=cos(a.heading),into=-(s*x+c*z)/d,own=a===walk.lead()&&!(a.way&&a.way.length);
        const w=!own&&into>.5?((s*z-c*x)>0?1:-1)*min(r-d,2.6*dt)*1.1*into:0;if(own&&into>.6)a.pace*=max(0,1-(into-.6)*1.2);
        const e=min(r-d,(o===man?4.8:3)*dt,left);left-=e;a.floor=max(floorY,nav.move(a,x/d*e+z/d*w,z/d*e-x/d*w,a.radius||.2))
      }
    }
  }

  // Ryzhik comes sliding on his belly and hits him: see flop() in play/cats.js. Every screen sees it by itself.
  let jolt=null,joltAt=-9,struck=false;
  function hits(){
    const a=here('red')&&body('red'),near=!!a&&a.flop>.35&&a.y<.5&&gap(a,man)<man.base+.60;
    if(near&&!struck&&has('base')&&!film&&time-joltAt>2.8&&!tabby.some(h=>cats[h])){joltAt=time;jolt={t:0,side:cos(a.heading)*(man.x-a.x)-sin(a.heading)*(man.z-a.z)>0?1:-1};emit('jolt',{x:man.x,y:has('up')?man.top:man.base,z:man.z,h:'red',own:me()==='red'})}
    struck=near
  }
  // ---- Every step
  function tick(dt,push=0,input=none){
    if(!(dt>0))return;
    time+=dt;pause=max(0,pause-dt);after=max(0,after-dt);pushed=push>.25;
    if(awake>0){awake=crowd(9)?8:awake-dt;if(awake<=0)for(const q of balls)if(q.by&&!away(q.by)&&!live(q.by))letGo(q)}
    if(film)play(dt,leaving(push,input));
    if(stolen&&!away('dog')&&(again-=dt)<0){again=4;tell(ASK,4,1)}
    settleUp(dt);rolling(dt,push,input);circus(dt,push);shoulders(dt,push);
    patience2(dt);helpers(dt);audience(dt);temptation(dt);bounce(dt);hits();feel(dt);
    for(const h of heroes)pose(h,dt);
    // The strap lies on the ground meanwhile, nobody is pulled by it.
    if(g.loose())walk.length=max(walk.length,gap(walk.girl,walk.dog)+.5);
    lens(dt);wanting()
  }
  // A thumb that holds the stick towards him, or towards the friend in the same scene, wants to
  // be here: that does not call it off.
  function leaving(push,input){
    if(!input||push<.1)return push;
    const l=walk.lead(),at=q=>{const x=q.x-l.x,z=q.z-l.z,d=hypot(x,z);return d>.05&&d<3.5&&(input.x*x+input.z*z)/(push*d)>.5};
    return at(man)||film.girl&&film.dog&&at(l===walk.dog?walk.girl:walk.dog)?0:push
  }
  // At his door he is asked for before the errands, and beside a ball that somebody has left
  // lying about; further away only when some of them are done.
  function wanting(){
    const l=walk.lead(),d=balls.reduce((n,q)=>q.r>.1?min(n,gap(l,q)*2):n,gap(l,man));close=d<(close?12:8);
    first=(walk.who==='cat'?walk.tom?walk.tom.pranks:none:walk.tasks).filter(q=>q.done).length<2
  }

  // ---- The lens
  const L0={id:'snow',x:0,z:0,yaw:PI/2,far:3.7,y:1,high:2,free:true},to={x:0,z:0,yaw:0,far:0,y:0,high:0};
  let on=false,cut='',stay=0,still=0,held1=0,pushed=false;
  const set=(x,z,yaw,far,y,high)=>{to.x=x;to.z=z;to.yaw=yaw;to.far=far;to.y=y;to.high=high};
  const front=(s,f,a,far,y,high)=>{const p=spot(s,f,pt);set(p.x,p.z,PI/2+a,far,y,high)};
  let turned=0;
  // Does he stand between that lens and q?
  function hides(x,z,q,r){
    const dx=q.x-x,dz=q.z-z,l=dx*dx+dz*dz,u=((man.x-x)*dx+(man.z-z)*dz)/(l||1);
    return u>.05&&u<.97&&hypot(x+dx*u-man.x,z+dz*u-man.z)<r
  }
  // The nearest way to look at q past him.
  function aside2(q,yaw,far){
    let best=yaw,least=1e9;
    for(let i=0;i<=12;i++)for(const s of i?[1,-1]:[1]){
      const y=yaw+s*i*.16,x=q.x-sin(y)*far,z=q.z+cos(y)*far;let n=i*.16+(hides(x,z,q,.74)?9:0);
      for(const d of [.5,.8,1])if(!nav.valid(q.x+(x-q.x)*d,q.z+(z-q.z)*d,.12))n+=.5;
      if(n<least){least=n;best=y}
    }
    return best
  }
  // The same for one who looks on at a film: as little to the side as it takes to see him, too, and
  // as far back. A picture without my own hero is no picture of mine.
  function peer(q){
    const wide=g.tall?.25:.4;
    for(let i=0;i<6;i++){
      const x=to.x-sin(to.yaw)*to.far,z=to.z+cos(to.yaw)*to.far,off=turn(atan2(to.x-x,to.z-z),atan2(q.x-x,q.z-z));
      if(abs(off)<wide&&gap({x,z},q)>1.1)break;
      to.far*=1.09;to.x+=(q.x-to.x)*.11;to.z+=(q.z-to.z)*.11
    }
    for(let i=0;i<=5;i++)for(const s of i?[1,-1]:[1]){
      const y=to.yaw+s*i*.2,x=to.x-sin(y)*to.far,z=to.z+cos(y)*to.far;
      if(!hides(x,z,q,.5)){to.yaw=y;return}
    }
  }
  function lens(dt){
    const h=me(),a=body(h),tallScreen=!!g.tall,f0=film&&film.t>=0&&inFilm(h);let id='',free=false;
    // After a film the picture stays with him until she walks on. It also comes when somebody
    // stands before him and does not know what next.
    const wait=!f0&&!pushed&&!film&&!roller(h)&&!cats[h]&&!walk.busy()&&gap(a,man)<2.4&&/^(lift|eyes|arms|hat|nose|crime|cone)$/.test(stage());
    still=wait?still+dt:0;if(still>1.8||wait&&stay>0)stay=max(stay,2);
    if(f0)stay=6;else if(stay>0){held1=pushed?held1+dt:0;if(!pushed)loose=true;stay=pushed&&(loose||held1>1.8)||walk.busy()||gap(a,man)>2.6?0:max(0,stay-dt)}
    const c=cats[h],q=roller(h)||c&&c.on<2&&balls[c.on],f=film&&film.t>=0?film:null;
    // Whoever only looks on keeps the picture as long as he stands still.
    const high=c&&c.on===2&&c.up&&!c.down;
    const watch=f&&(inFilm(h)||high||gap(a,man)<6&&a.pace<.3&&!walk.busy()&&!(f.id==='settle'||f.id==='park'));
    // From the hat of the snowman he sees it all, and all of him is seen.
    if(f&&high){id='top';const u=f.id==='share'||f.id==='crime'||f.id==='steal'?1:0;front(.05,mix(.1,.45,u),mix(.1,-.12,u),mix(2.85,3.15,u),mix(1.02,.84,u),1.45)}
    else if(f&&watch){
      const t=f.t;id='film';
      if(f.id==='settle'||f.id==='park'){const o=target(f.k);set(mix(a.x,o.x,.6),mix(a.z,o.z,.6),L0.yaw,2.9,.5,1.35);if(!on)id=''}
      else if(f.id==='lift')front(mix(.62,.2,go(t,2.8,3.8)),.1,.12,mix(2.75,2.55,go(t,3,4)),mix(.56,.8,go(t,2.4,4)),1.12);
      else if(f.id==='hat')front(.05,.25,-.3,2.5,.94,1.34);
      else if(f.id==='arms')front(.12,.2,-.06,2.6,.76,1.3);
      else if(f.id==='eyes'||f.id==='nose')front(.12,.25,-.36,2.2,.82,1.26);
      else if(f.id==='cone'){const u=go(t,2.3,3.2);front(mix(.1,.06,u),.2,mix(-.36,-.02,u),mix(2.2,2.7,u),mix(.82,.74,u),1.2)}
      else if(f.id==='crime'||f.id==='steal'){
        const s=f.id==='steal'?t+2.3:t,near=s>6.35;
        if(near){id='eyes';const d=body('dog');set(d.x,d.z-.13,PI/2+.1,1.22,.53,.7)}
        else{const u=go(s,1.6,3.2);front(mix(.05,-.02,u),mix(.5,.45,u),mix(-.2,-.05,u),mix(3.0,2.65,u),mix(.8,.76,u),mix(1.25,1.12,u))}
      }else if(f.id==='share'){const p=body('girl'),d=body('dog'),u=go(t,2.4,3.2)-go(t,6.7,7.4);set((p.x+d.x)/2,(p.z+d.z)/2,f.yaw,mix(1.75,1.38,u),mix(.52,.6,u),mix(.85,.74,u))}
      else if(f.id==='lili'){const u=go(t,4.8,5.8);front(mix(1.06,1.12,u),.25,mix(-.34,-.42,u),mix(2.35,1.8,u),.46,.95)}
      else if(f.id==='puss')front(-1.1,.1,mix(-.1,.12,go(t,3,4.2)),mix(2.2,1.75,go(t,2.4,4)),.42,.92);
      if(!inFilm(h)&&id==='film')peer(a)
    }else if(q){
      // Over her shoulder, high enough to see the ball in front of her.
      id='roll';const o=q.by?body(q.by):a,big=q.r/.44;set(mix(o.x,q.x,.65),mix(o.z,q.z,.65),0,mix(3.3,4.05,big),mix(.42,.6,big),mix(1.75,2.15,big));free=true
    }else if(high){id='top';front(0,.1,.1,2.75,1.05,1.45)}
    if(!id&&(stay>0||film&&film.t<0&&on&&inFilm(h))){
      // Past her, not at her back: from the side where she does not stand.
      id='film';const f=man.x-a.x,s=a.z-man.z,c=f>.3&&h==='girl';front(c?clamp(s*.35,-.3,.3):.12,.3,c?(s>0?.42:-.42):-.2,c?3:2.6,.8,1.3);if(h!=='girl')peer(a)
    }
    // He stands right between the lens and my hero: it goes round, he does not have to turn to glass.
    const e0=walk.lens,shut=!id&&e0&&has('up')&&!walk.busy()&&!a.perch&&a.y<.6&&gap(a,man)<4.5&&hides(e0.x,e0.z,a,.6);
    turned=shut?.8:max(0,turned-dt);
    if(!id&&turned>0&&gap(a,man)<5){
      id='round';const cat=h==='cat'||h==='red',far=cat?2.5:h==='dog'?2.7:3.4;
      set(a.x,a.z,aside2(a,on?L0.yaw:atan2(-(e0.x-a.x),e0.z-a.z),far),far,cat?.42:h==='dog'?.46:1.05,cat?1.35:h==='dog'?1.4:2.1)
    }
    if(!id){on=false;cut='';return}
    // On a phone held upright the two on his left and right need more room.
    if(tallScreen&&f&&watch&&id==='film'&&/^(lift|crime|steal|arms|cone|lili|puss)$/.test(f.id))to.far*=1.2;
    const e=walk.lens;
    if(!on){
      // From wherever the lens is now, in one soft move.
      on=true;const k=tallScreen?1.38:1,x=e?e.x-a.x:0,z=e?e.z-a.z:3.7;
      L0.x=a.x;L0.z=a.z;L0.yaw=e?atan2(-x,z):PI/2;L0.far=clamp(hypot(x,z)/k,1.2,4.4);L0.y=h==='girl'?1.08:.5;L0.high=clamp(e?e.y||1.8:1.8,.6,2.6);cut=id
    }
    const hard=(id==='eyes')!==(cut==='eyes')&&cut!=='';cut=id;L0.free=free;
    L0.id=id==='eyes'?'snow-eyes':'snow';L0.own=id==='round';
    if(hard)Object.assign(L0,to);
    else{if(free&&e&&hypot(e.x-L0.x,e.z-L0.z)>.5)L0.yaw=atan2(-(e.x-L0.x),e.z-L0.z);const k=ease(dt,free?3.2:2.7);for(const n of ['x','z','far','y','high'])L0[n]+=(to[n]-L0[n])*(n==='x'||n==='z'?ease(dt,free?6:3.2):k);if(!free)L0.yaw+=turn(L0.yaw,to.yaw)*ease(dt,2.6)}
  }

  // ---- The button
  const say={roll:'Слепим снеговика!',lift:'Поднимем!',eyes:'Снеговику нужны глазки!',arms:'Снеговику нужны ручки!',hat:'Снеговику нужна шапка!',nose:'Снеговику нужен нос!',crime:'Снеговик готов!',share:'Ой! А где нос?',cone:'Снеговику нужен нос!',lili:'Слепим снежную Лили!',puss:'Слепим снежного кота!','':'К снеговику!'};
  const wishes={roll:'snowman',lift:'snow-up',eyes:'snow-eyes',arms:'snow-arms',hat:'snow-hat',nose:'snow-nose',crime:'snowman',share:'snow-half',cone:'snow-cone',lili:'snow-lili',puss:'snow-puss','':'snowman'};
  // While a film runs the button shows the very step it helps along.
  const picture=(id,x)=>{const n={settle:'snowball',park:'snowball',lift:'snow-up',cone:'snow-cone',lili:'snow-lili',puss:'snow-puss'}[id];return n||(pairs[id]?pairs[id][x&2?1:0][1]:'')};
  function dressed(){more.label=last?'Давай!':'Ещё!';more.icon=last||'heart';return more}
  // Whose turn it is, when he has a player of his own and I am somebody else.
  const turnOf=s=>/^(lift|eyes|arms|hat|nose|cone|lili|puss)$/.test(s)&&live('girl')&&here('girl')?'girl':/^(crime|share)$/.test(s)&&live('dog')&&here('dog')?'dog':'';
  // Somebody waits for me: my button hops, and after six seconds it goes on by itself. Only while I
  // stand there and do nothing else. And whoever waits is let go when nobody comes.
  const slow=6;
  function patience2(dt){
    const s=stage(),h=me(),who=film?'':turnOf(s),l=walk.lead();called=max(0,called-dt);
    for(const q of tabby)if(beaten[q]&&((beaten[q].t+=dt)>3.4||!away(q)))beaten[q]=null;
    // The girl stands there with his eyes in her pocket: then it is going on, before the first press.
    beside=live('girl')&&/^(lift|eyes|arms|hat|nose|crime|cone)$/.test(s)&&gap(body('girl'),man)<4?beside+dt:0;
    const others=heroes.some(q=>q!==h&&live(q)&&here(q)&&gap(body(q),man)<4.5);
    if(who===h&&(others||called>0)&&gap(l,man)<4.2&&!walk.busy()&&!walk.over&&!laden(h)&&!roller(h)&&pause<=0&&after<=0){
      if(l.pace>.4||pushed)waited=min(waited,slow-2.5);else waited+=dt;
      if(waited>slow){waited=0;if(s==='crime')plan('steal',random()<.5?1:0);else if(s!=='share')plan(s,random()<.5?2:0,true);else plan('share')}
    }else waited=0;
    wants=who&&who!==h&&near(man,4)?wants+dt:max(0,min(wants,14)-dt)
  }
  const hop=()=>waited>3||called>0?2:waited>1.2?1:0;
  const calling={id:'snow-wait',label:'Зови!',icon:'heart',at:man,range:3.4,bias:3,wait:'',tap(){const h=calling.wait;emit('press',at0());tell(ASK,6,heroes.indexOf(h));emit('calls',{h,x:man.x,y:1.6,z:man.z})}};
  // Two pictures for each part of his face.
  const pairs={eyes:[['Камешки','snow-eyes'],['Пуговки','snow-eyes2']],arms:[['Веточки','snow-arms'],['Варежки','snow-arms2']],hat:[['Ведёрко','snow-hat'],['Шапка','snow-hat2']],nose:[['Морковка','snow-nose'],['Смешная','snow-nose2']]};
  // Who may say what comes next: the girl, or, while nobody plays her, everybody.
  // A cat on Lili's back, up in the spruce or in a drift has a button of his own.
  const free=h=>here(h)&&!((h==='cat'||h==='red')&&walk.tom&&walk.tom.arc);
  // Lili's child sees the two pictures as well: whoever presses first, the girl does it.
  const chooser=()=>me()==='girl'||me()==='dog'||!live('girl');
  function choice(){
    const s=stage();
    if(film||!pairs[s]||after>0||!free(me())||walk.busy()||walk.over||roller(me())||cats[me()]&&cats[me()].on<2||!chooser()||gap(walk.lead(),man)>3.4)return null;
    return pairs[s]
  }
  function pick(i){
    const s=stage();if(!choice())return false;
    idle=0;emit('press',at0());
    if(away('girl')){tell(ASK,2,i?1:0);pause=.8;return true}
    return plan(s,i?2:0,true)
  }
  const at0=()=>{const a=walk.lead();return {x:a.x,y:me()==='girl'?1.2:.6,z:a.z,h:me()}};
  const lying=h=>{const a=body(h);return balls.filter(q=>missing(q.k)&&q.r>0&&!q.by).sort((p,q)=>gap(p,a)-gap(q,a))[0]};
  // Which ball is hers now.
  function mineToRoll(h){
    const q=lying(h);if(q&&gap(q,body(h))<2.4)return q.k;
    const first=h==='girl'?0:1,other=1-first;
    if(missing(first)&&!balls[first].by&&!balls[first].r)return first;
    if(missing(other)&&!balls[other].by&&!balls[other].r&&(h==='girl'||live('girl')||has('base')||balls[0].by))return other;
    return -1
  }
  function startRoll(h,k){
    const q=balls[k],a=body(h);
    if(q.r>0){const d=gap(a,q);if(d>q.r+arm[h]+.12){walk.send(q,()=>{if(!roller(h)&&!balls[k].by&&missing(k)&&gap(body(h),q)<q.r+arm[h]+.6)grab(h,k)});emit('press',at0());return}}
    grab(h,k)
  }
  const near=(o,r)=>gap(walk.lead(),o)<r;
  function offers(lead){
    const h=me(),s=stage(),list=[];if(cats[h]||after>0||!free(h))return none;
    // While the others play a scene, whoever stands by cheers, and does not call them away.
    if(shoves[h])return none;
    if(film){more.at=lead;return gap(lead,man)<4.5?[Object.assign({},dressed(),{range:9,bias:-30})]:none}
    const add=(id,label,icon,at,range,bias,tap)=>list.push({id:'snow-'+id,label,icon,at,range,bias,tap,hop:hop()});
    // It is a friend's turn: his face is on the button, and a press calls him.
    const who=turnOf(s);
    if(who&&who!==h&&wants<16){calling.bias=time-lately<40||beside>0?-5:3;calling.wait=who;calling.face=who==='girl'?'girl-icon':'lili-icon';list.push(calling)}
    if(h==='girl'||h==='dog'){
      if(laden(h)&&s!=='share')return none;
      if(s==='roll'){
        const k=mineToRoll(h);
        // Hers is done, and the girl has stopped: Lili calls her.
        if(k<0&&!balls.some(q=>q.by))add('start','Лепить!','snowball',man,3.1,-7,call);
        if(k>=0){const q=balls[k],lie=q.r>0;add('start',lie?'Катить!':'Лепить!',lie?'snow-roll':'snowball',lie?q:k&&has('base')||near(park,2)&&!near(man,1)?park:man,lie?2.6:3.1,-7,()=>startRoll(h,k))}
      }
      if(s==='lift'&&!who||s==='lift'&&who===h)add('lift','Поднять!','snow-up',man,3.4,-7,()=>act('lift'));
      // Her own ball is home, the other one still on its way: she cheers, and it goes faster.
      if(s==='roll'&&!list.length){const q=balls.find(q=>q.by&&gap(q,lead)<4.5);if(q)list.push(Object.assign({},more,{label:'Ещё!',icon:'heart',at:lead,range:9,bias:-30,tap(){more.tap();if(!away(q.by))q.kick=.75}}))}
      const c=choice();if(c)add('pick',c[0][0],c[0][1],man,3.4,-7,()=>pick(0));
      if(s==='crime'&&h==='dog')add('steal','Хрум!','snow-crunch',man,3,-8,()=>{emit('press',at0());plan('steal',random()<.5?1:0)});
      if(s==='crime'&&h==='girl'&&!who)add('proud','Ура!','snowman',man,3.4,led('dog')?-7:2,()=>{if(led('dog'))act('crime',random()<.5?1:0);else{walk.girl.cheer=1;emit('press',at0())}});
      if(s==='share')add('share',h==='girl'?'Пополам!':'Поделиться',  'snow-half',h==='girl'?walk.dog:walk.girl,2.6,-8,()=>act('share'));
      if(s==='cone'&&(h==='girl'||!live('girl')))add('cone','Новый нос!','snow-cone',man,3.4,-7,()=>act('cone'));
      if(s==='lili'||s==='puss')add(s,s==='lili'?'Слепить Лили!':'Слепить кота!','snow-'+s,man,3.2,-5,()=>act(s));
      // Not at once: first he is looked at.
      if(!s&&has('done')&&time-lately>14){if(h==='girl')add('again','Морковка!','snow-nose',man,2.1,1.2,()=>act('nose',4));else if(!live('girl'))add('again','Хочу морковку!','snow-nose',man,2.1,1.2,()=>act('nose',4))}
    }else{
      // One cat to a ball. Is somebody up there already, he pushes.
      const q=balls.filter(q=>q.by&&q.r>.21&&!ready(q)).sort((p,q)=>gap(p,lead)+(rider(p.k,h)?1.6:0)-gap(q,lead)-(rider(q.k,h)?1.6:0))[0],c=choice();
      if(q&&!body(h).air){if(rider(q.k,h))add('shoulder','Толкай!','snow-roll',q,2.6,-9,()=>board(h,q.k));else add('hop','Прыг на шар!','snow-circus',q,2.6,-9,()=>board(h,q.k))}
      else if(c)add('pick',c[0][0],c[0][1],man,3.4,-7,()=>pick(0));
      else if(s==='roll'&&!live('girl')&&!balls.some(q=>q.by))add('start','Лепить!','snowball',man,3.1,-6,call);
      else if(has('hat')&&has('nose')&&!tabby.some(k=>cats[k]&&cats[k].on===2))add('hat','На макушку!','snow-top',man,3,awake>0&&!crowned?-9:s==='lili'||s==='puss'?-1:-2.5,()=>{
        // A scene may have begun while he ran here. He has no part in these, and up there he is not in their way.
        const up=()=>{if(!cats[h]&&!rider(2)&&(!film||/^(crime|steal|share|cone)$/.test(film.id))&&free(h)&&!walk.busy()&&gap(body(h),man)<2.2)hopOn(h,2)};
        if(gap(lead,man)<2.1)up();else{emit('press',at0());const k=1.3/gap(lead,man);walk.send({x:man.x+(lead.x-man.x)*k,z:man.z+(lead.z-man.z)*k},up)}
      });
      if((s==='lili'||s==='puss')&&!live('girl'))add(s,s==='lili'?'Слепить Лили!':'Слепить кота!','snow-'+s,man,3.2,-5,()=>act(s))
    }
    return list
  }
  // The girl shall begin (again), whoever leads her.
  function call(){awake=8;idle=0;emit('press',at0());if(away('girl'))tell(ASK,1,0)}
  // My press, and the girl may belong to another screen.
  function act(id,x=0){
    emit('press',at0());idle=0;awake=8;
    if(id!=='steal'&&away('girl')&&!live('girl')){tell(ASK,3,films.indexOf(id),x);return}
    if(id==='share'&&(away('girl')||away('dog'))){
      // Each of the two belongs to somebody else: whoever has pressed goes there, the girl's screen begins.
      if(away('girl')){tell(ASK,3,films.indexOf(id),x);return}
    }
    if(!away('girl'))plan(id,x,true)
  }
  const more={id:'snow-more',label:'Ещё!',icon:'heart',at:man,tap(){haste=.7;emit('spark',at0())}};
  const shove={id:'snow-push',label:'Толкай!',icon:'snow-roll',at:man,hop:0,tap(){const q=roller(me());if(!q)return;q.kick=.75;if(q.age>1&&!ready(q))q.r=min(full[q.k],q.r+.004);emit('shove',{x:q.x,y:q.r,z:q.z,h:me(),r:q.r})}};
  const stuntB={id:'snow-flip',label:'Ап!',icon:'snow-circus',at:man,tap(){const h=me(),c=cats[h];if(c&&c.on===2){c.push=2.2;flip(h)}else flip(h);emit('spark',at0())}};
  const shoveB={id:'snow-shoulder',label:'Толкай!',icon:'snow-roll',at:man,tap(){const h=me(),c=shoves[h];if(!c)return;c.idle=0;nudged(c.k,h)}};
  function prompt(){
    const h=me(),a=walk.lead();
    if(cats[h]){stuntB.at=a;return stuntB}
    if(shoves[h]){shoveB.at=a;return shoveB}
    const q=roller(h);
    if(q&&!inFilm(h)){shove.at=a;shove.hop=ready(q)?1:0;return shove}
    // For a moment after a scene as well: that thumb still belongs to the scene.
    if(film&&inFilm(h)||after>0){more.at=a;return dressed()}
    return null
  }
  function wish(){
    const s=stage(),h=me(),l=walk.lead();
    // First the bag to the bin, or the stick out of her mouth.
    if(laden(h))return null;
    // For a cat it is a side show, unless it is going on right now. The best of it is his hat.
    const cat=h==='cat'||h==='red';
    if(cats[h]&&cats[h].on===2)return {id:'snowman',icon:'snow-top',at:man,rank:0,say:'Отсюда всё видно!',quiet:true};
    if(cat&&has('hat')&&has('nose')&&!crowned&&!rider(2)&&lately>0&&time-lately<45&&(!film||!/^(crime|steal|share)$/.test(film.id)))return {id:'snowman',icon:'snow-top',at:brim,rank:0,say:'На макушку!',quiet:!!film};
    if(!s)return null;
    const going=awake>0||beside>0,rank=close||!first?1:2;
    if(cat&&!going)return s==='roll'||s==='lili'||s==='puss'?{id:'snowman',icon:wishes[s],at:man,rank,say:say[s]}:null;
    // The girl dresses him, and whoever has a place in the first row stays with them: soon a cat may
    // sit on his hat. Has nothing happened for a while, other wishes come first again.
    const row=cat?front2:man,stay=going&&(gap(l,man)<13||wants>0)&&(film||time-lately<40||beside<20)&&!(film&&film.id==='share')?0:2;
    if(live('girl')&&h!=='girl'&&s!=='roll'&&!(s==='crime'&&h==='dog'))return going?{id:'snowman',icon:cat?'snow-top':wishes[s],at:row,rank:stay,say:cat?'Скоро можно на макушку!':say[s],quiet:!!film}:null;
    const own=roller(h),q=s==='roll'&&!cat&&!own&&lying(h),k=own?own.k:s==='roll'&&!cat?mineToRoll(h):0;
    const at=own?target(own.k):q?q:s==='share'&&h!=='dog'?walk.dog:s==='share'?walk.girl:k===1&&has('base')?park:cat&&s!=='roll'?front2:man;
    return {id:'snowman',icon:s==='crime'&&h==='dog'?'snow-nose':q?'snow-roll':wishes[s],at,rank:going?0:rank,say:say[s],quiet:!!film&&!own}
  }

  // ---- For walk.js, outing.js and the parts
  Object.assign(g,{balls,mood,cats,old,points:null,tall:false,
    missing,ready,target,made:has,story,force:plan,
    offers,prompt,wish,choice,pick,tick,
    busy(){const h=me();return !!roller(h)||!!cats[h]||!!shoves[h]||!!film&&inFilm(h)||after>0},
    has:has2,keepsOff:()=>false,
    // No strap across the picture, and nobody pulled by it: see hold() in walk.js.
    loose:()=>!!film||balls.some(q=>q.by)||awake>0&&!!stage()&&crowd(6.5)||has('base')&&crosses(walk.girl,walk.dog),
    fit(a,h){
      if(cats[h]){perch(h,0);return}
      if(beaten[h]){besides(h,beaten[h]);return}
      // In a film the hands reach for places in the yard: so she stands where it wants her on this very
      // screen, also when her player's word is late or he has just gone.
      const f=film,S=f&&f.t>=0&&inFilm(h)&&story[f.id];if(!S||!S.way&&!(S.cast&&S.cast[h]))return;
      if(S.way)S.way(h,f.t,goal);else{const c=S.cast[h];lead(goal,c[0],c[1],c[2],c[3])}
      const p=spot(goal.s,goal.f,pt),o=f.from[h],k=go(f.t,0,.4),x=mix(o?o.x:a.x,p.x,k),z=mix(o?o.z:a.z,p.z,k);
      if(hypot(x-a.x,z-a.z)>1.1)return;
      a.x=x;a.z=z;const l=spot(goal.ls,goal.lf,eye);if(hypot(l.x-x,l.z-z)>.05)a.heading+=turn(a.heading,atan2(l.x-x,l.z-z))*k
    },
    // Whoever is too small for it runs beside the ball, or sits before him and looks up at the hat.
    post(a){
      const h=tabby.find(h=>cats[h]&&body(h)===a);if(!h)return null;
      if(cats[h].on===2)return spot(-.76,.5,wait);
      const q=balls[cats[h].on],b=q.by?body(q.by).heading:cats[h].h;wait.x=q.x+cos(b)*(q.r+.42);wait.z=q.z-sin(b)*(q.r+.42);return wait
    },
    lumps(){solid();mounds.length=0;for(let i=0;i<rounds.length;i+=2){const q=pool[i]||(pool[i]={});q.x=rounds[i].x;q.z=rounds[i].z;q.r=rounds[i+1];mounds.push(q)}return mounds},
    jump(){
      const h=me(),q=roller(h);
      if(cats[h]){hopOff(h);return true}
      // Up from beside it, when there is room.
      if(shoves[h]){const k=shoves[h].k;unshove(h);if(balls[k].r>.21&&!rider(k,h))hopOn(h,k);return true}
      if(q&&!inFilm(h)){letGo(q);pause=1;if(h==='girl')walk.girl.cheer=1;emit('letgo',{x:q.x,y:q.r,z:q.z,h});return true}
      if(film&&inFilm(h)){more.tap();return true}
      return false
    },
    tap(p){
      const h=me(),q=roller(h);
      if(film&&inFilm(h)){more.tap();return true}
      if(cats[h]){if(p&&cats[h].on===2&&hypot(p.x-man.x,p.z-man.z)>1.6)hopOff(h);else stuntB.tap();return true}
      if(q){if(p)q.goal={x:p.x,z:p.z};else shove.tap();return true}
      if(shoves[h]){if(p&&gap(p,balls[shoves[h].k])>1.6){unshove(h);return false}shoveB.tap();return true}
      return false
    },
    things(){
      if(!has('base')||film)return none;
      return [{x:man.x,y:has('up')?.75:.4,z:man.z,r:52,tap(){const o=offers(walk.lead()).filter(o=>gap(walk.lead(),o.at)<=o.range)[0];if(o)o.tap();else walk.send(spot(-.3,1.35))}}]
    },
    view(){return on?L0:null},
    release(){
      depart();
      for(const q of balls)if(q.by&&!away(q.by)){const a=body(q.by);letGo(q);a.pace=a.speed=0}
      for(const h of tabby){if(cats[h]&&body(h))drop(h);if(shoves[h]&&body(h))unshove(h)}
      for(const h of heroes){const a=body(h);if(a&&a.fun===mimes[h].shown){a.fun=null;mimes[h].key=''}if(a&&a.seat)a.seat=null}
      pause=1;after=0;idle=0;on=false;haste=0
    },
    gone(h){if(h===me())return;if(cats[h]&&body(h))drop(h);if(shoves[h]&&body(h))unshove(h);for(const q of balls)if(q.by===h)letGo(q,true)},
    greet(){for(const q of balls)if(missing(q.k)&&q.r>0&&(q.by?!away(q.by):host()))report(q);if(host()&&stolen)tell(ASK,4,1)},
    hear(h,what,...v){
      if(what===ROLL){
        const [k,x,z,,by,moved]=v,q=balls[k],r=clamp(v[3]||0,0,full[k]||0);if(!q||!missing(k)||!(hypot(x-man.x,z-man.z)<30))return;
        const who=heroes[by]||'';
        // My own hero knows better where his ball is.
        if(q.by&&!away(q.by)&&q.by!==who)return;if(who&&!away(who)&&who!==q.by&&live(who))return;
        const was=q.by;q.by=who;q.silent=0;if(who!==was||!who){q.x=x;q.z=z;q.age=r<small?0:1;if(who)emit('start',{x,y:.1,z,h:who,k,lying:r>small})}
        q.r=who&&was===who?max(q.r,r):r;q.moved=max(q.moved,moved||0);awake=8;return
      }
      if(what===FILM){
        const id=films[v[0]];
        if(!id){if(film&&!leads())film=null;return}
        if(!story[id])return;
        if(film&&film.t>=0&&film.id===id&&film.t<story[id].T-.5)return;
        if(film&&leads()&&film.t>=0)return;
        const k=v[5]===1?1:0,q=balls[k];film={id,x:v[1]||0,girl:!!(v[2]&1),dog:!!(v[2]&2),t:0,wait:0,n:0,from:{},px:v[3]||0,pz:v[4]||0,k};
        if(id==='settle'||id==='park'){q.by='';if(!q.r)q.r=full[k]*.93;q.x=film.px;q.z=film.pz}
        // Nobody moves my heroes by a message. Only for the carrot the two stand together anyway.
        for(const h of pair)if(film[h]&&!away(h)&&!(id==='share'&&gap(walk.girl,walk.dog)<1.5&&here('girl')&&here('dog')))film[h]=false;
        loose=false;tug=0;starts();return
      }
      if(what===CAT){
        const c=heroes[v[0]],on=v[1];if(!c||!away(c)||!body(c))return;
        const a=body(c);beaten[c]=null;
        if(on===9){if(cats[c])cats[c]=null;shoves[c]=null;a.tumble=0;return}
        if(on===5||on===6){cats[c]=null;shoves[c]={k:on-5,t:0,idle:0,s:v[2]<0?-1:1};awake=8;return}
        if(!(on>=0&&on<3))return;
        shoves[c]=null;
        if(v[2]&&cats[c]){cats[c].flip=1e-3;emit('flip',{x:a.x,y:a.y,z:a.z,h:c,on});return}
        // Two on one hat or on one ball do not go: on both screens the same one makes room.
        const k=rider(on,c);
        if(k&&first2(k)<first2(c)){putAside(c,on);awake=8;return}
        if(k){if(away(k))putAside(k,on);else giveWay(k,on)}
        cats[c]={on,t:-.05,x:a.x,y:a.y,z:a.z,h:a.heading,push:0,flip:0,up:false,down:null,age:0,rest:0};awake=8;return
      }
      if(what===ASK){
        awake=8;idle=0;
        // Lili says again and again that she has it, until the girl has seen it or knows better.
        if(v[0]===4){
          if(film||!has('nose'))return;
          if(!v[1]){if(!away('dog')&&stolen){stolen=false;nose=has('done')?'':'none'}}
          else if(stage()==='crime'){stolen=true;nose='none'}
          else if(!stolen&&!away('girl'))tell(ASK,4,0);
          return
        }
        // The other cat has pushed my ball, and somebody waits for me at the snowman.
        if(v[0]===5){const q=balls[v[1]===1?1:0];if(q.by&&!away(q.by)){q.kick=.75;if(q.age>1&&!ready(q))q.r=min(full[q.k],q.r+.004)}return}
        if(v[0]===6){const h=heroes[v[1]];if(h===me()&&h===turnOf(stage())&&!film){if(!(called>0))emit('called',{x:man.x,y:1.2,z:man.z});called=9;waited=max(waited,1.3)}return}
        if(away('girl')||v[0]===1)return;
        // Her player says himself what she does.
        if(live('girl')&&v[0]===2&&h==='dog'){if(me()==='girl'&&choice())plan(stage(),v[1]?2:0,true);return}
        if(live('girl')&&v[0]!==3)return;
        if(v[0]===2&&!film&&pairs[stage()]&&led('girl'))plan(stage(),v[1]?2:0);
        if(v[0]===3){const id=films[v[1]];if(id===stage()||id==='nose'&&!stage()&&has('done'))if(!film&&(led('girl')||id==='share'&&!walk.busy()&&gap(walk.girl,walk.dog)<2.6))plan(id,v[2]||0)}
      }
    }
  });
  const host=()=>!walk.crew||walk.crew.host()===me();
  function has2(a){
    const h=heroes.find(h=>body(h)===a);if(!h||away(h))return false;
    return !!roller(h)&&!inFilm(h)||inFilm(h)||!!cats[h]||!!shoves[h]||!!a.seat||(sitting[h]||0)>0
  }
  // games.js copies this object once, so what changes is asked of `core`: the pictures do.
  const now={root:()=>root,film:()=>film,time:()=>time,stolen:()=>stolen,nose:()=>nose,stage,awake:()=>awake>0};
  for(const n in now)Object.defineProperty(g,n,{get:now[n]});
  g.core=g;return g
}
