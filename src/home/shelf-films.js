// How the four of them act round the kitchen shelves, see shelf.js. Only numbers, no three and no page: what
// every field means stands at `plain` in yard/antics.js and in docs-parts/poses.md. A film writes into `f`
// what it wants at the moment `t`; soften() leads the body there, so no film has to end where it began.
import {plain} from '../yard/antics.js';
import {go,bump,hold,mix,achoo,sin,cos,max,min,abs,PI} from '../nook-acts.js';
const puss=h=>h==='cat'||h==='red';
// The place in this list goes over the network: new ones to the end. Seconds, and whether the feet stand still for it.
export const acts=['','catch','bonk','ghost','munch','lap','helm','bump','slip','oi','laugh','sly','whoops','shake','bam','wobble','pounce','nose','proud','spy','caught','splash'];
export const last={catch:3.6,bonk:1.6,ghost:1.9,munch:1.5,lap:1.7,helm:1.2,bump:.8,slip:1.7,oi:1.4,laugh:1.5,sly:1.7,whoops:1.5,shake:1.7,bam:.6,wobble:1.5,pounce:.6,nose:.8,proud:1.5,spy:1.5,caught:1.5,splash:1.6};
export const still={catch:1,bonk:1,ghost:1,munch:1,lap:1,helm:1,bump:1,slip:1,shake:1,bam:1,wobble:1,pounce:1,nose:1,spy:1,caught:1,splash:1};
// What one hears in the middle of it: [second, sound, loudness].
export const cues={munch:[[.35,'shelf-crunch',1],[.62,'shelf-crunch',.8],[.9,'shelf-crunch',.7]],lap:[[.3,'lap',1],[.55,'lap',.9],[.8,'lap',1],[1.05,'lap',.9],[1.3,'lap',.8]],ghost:[[1.32,'sneeze',.8]],
  sly:[[.25,'shelf-whistle',1]],shake:[[.25,'brr',.8],[.35,'flaps',.8]],slip:[[.02,'shelf-slip',1],[.72,'oof',.9]],oi:[[.02,'gasp',.8]],laugh:[[.05,'giggle',.9]],proud:[],bonk:[[.05,'oof',.7],[1.1,'giggle',.5]],
  wobble:[[.1,'dizzy',.5]],whoops:[[.02,'gasp',.7]],splash:[[.1,'gasp',.5]],spy:[[.2,'shelf-hm',1]]};

const both=(f,half,y,z)=>{f.right=f.left=1;f.rx=-half;f.lx=half;f.ry=f.ly=y;f.rz=f.lz=z};
const spare={f:0,side:0,y:0,yaw:0,pitch:0};
// `n` numbers of the moment: up (he sits on or stands at something), low (a point on the floor ahead of him: [up, ahead]).
export function act(kind,h,t,f,n={}){
  const girl=h==='girl',dog=h==='dog',cat=puss(h),T=last[kind],far=n.far||(dog?.40:.30);
  if(kind==='catch'){
    const j=.03*sin(t*7);
    if(girl){both(f,.13,1.22+j,.23);f.flat=1;f.hx=-.42;f.mouth=.35;f.wide=.5}
    else if(dog){f.rear=1;f.hx=-.42;f.mouth=.75;f.wide=.5;f.wag=1;f.hz=.10*sin(t*3)}
    else{f.rear=.9;f.paw=1;f.px=-.03;f.py=.50+j;f.pz=.20;f.hx=-.50;f.wide=.7}
  }else if(kind==='bonk'){
    // Everything goes round for a moment, then it was funny.
    const k=1-go(t,.9,1.3);f.squash=-.75*bump(t,0,.34);f.shut=hold(t,0,.32,.04,.1);f.wide=.9*hold(t,.3,1.1,.1)*k;f.hz=.36*sin(t*12)*k;f.hy=.25*cos(t*12)*k;f.mouth=.4*hold(t,.1,.9);
    if(girl){f.right=hold(t,.1,1.05,.15,.2);f.rx=-.06;f.ry=1.25;f.rz=.05;f.flat=1;f.seat=0;f.laugh=go(t,1,1.2)*(1-go(t,1.4,1.6))}else{f.droop=.7*k;f.wag=1-k;if(cat)f.puff=.4*k}
  }else if(kind==='ghost'){
    // Two eyes in all the white. Blink. Blink. And a sneeze.
    f.wide=1-go(t,.8,.95);f.shut=max(bump(t,.30,.46),bump(t,.56,.72));f.squash=.25*hold(t,0,.8,.06,.2);f.puff=.5;
    if(girl){f.right=f.left=1-go(t,.7,.95);f.rx=-.24;f.lx=.24;f.ry=f.ly=.80;f.rz=f.lz=.20;f.flat=1}
    if(t>.9){spare.f=spare.side=spare.y=spare.yaw=spare.pitch=0;achoo(h,t-.92,spare,f)}
    f.laugh=girl?hold(t,1.55,1.9,.1):0
  }else if(kind==='munch'){
    const chew=.32+.30*sin(t*19),down=hold(t,0,.62,.16,.2);
    if(girl){f.right=hold(t,0,1.1,.16);f.rx=-.02;f.ry=.945;f.rz=.17;f.mouth=chew*hold(t,.2,1.3);f.shut=.4*hold(t,.7,1.4);f.wag=1}
    else{f.aim=down;f.ax=0;f.ay=.06;f.az=far;f.mouth=chew*hold(t,.2,1.4);f.wag=1;f.shut=.85*hold(t,.75,1.4,.15);f.hx=-.1*go(t,.7,.9);f.hz=.14*sin(t*9.5)*go(t,.7,.9)}
  }else if(kind==='lap'){
    const s=hold(t,0,T-.05,.18,.2);f.aim=s;f.ax=0;f.ay=.050+.012*sin(t*25);f.az=far;f.tongue=s;f.lap=sin(t*25);f.shut=.55*s;f.wag=1;f.mouth=.25*s;
    if(cat)f.bow=.5*s
  }else if(kind==='helm'){
    f.squash=-.6*bump(t,0,.35)+.25*bump(t,.35,.6);f.hz=.30*sin(t*17)*(1-go(t,.3,1));f.hx=.12;f.mouth=.3*hold(t,.2,.9);if(girl){both(f,.17,1.13,.05);f.right=f.left=hold(t,.2,1.05,.15);f.laugh=go(t,.6,.8)}else{f.wag=1;if(dog)f.sit=hold(t,.05,1,.1)}
  }else if(kind==='bump'){
    f.squash=-.6*bump(t,.05,.3)+.3*bump(t,.3,.5);f.shut=hold(t,.02,.35,.05);f.wide=.8*hold(t,.35,.8,.08);f.hx=-.45*go(t,.35,.5);f.wag=1
  }else if(kind==='slip'){
    // The legs run on the spot, there is nothing to hold on to, and down on the bottom.
    const s=1-go(t,.62,.74),d=go(t,.66,.78)*(1-go(t,1.4,1.65));f.wide=.95*hold(t,0,1.3,.05,.2);f.mouth=.6*s+.2*d;f.whee=.4*s;f.hz=.25*sin(t*15)*s;f.squash=-.5*bump(t,.68,.95);
    if(girl){both(f,.36,1.0+.1*sin(t*16),.12);f.ly=2-f.ry;f.right=f.left=s;f.lean=-.5*s;f.seat=d;f.laugh=hold(t,1.0,1.7,.1)}else{f.skid=s;f.sit=d;f.droop=.5*d;f.wag=go(t,1.2,1.4)}
  }else if(kind==='oi'){
    const s=hold(t,0,T-.1,.12,.25);
    if(girl){both(f,.088,.985,.115);f.right=f.left=s;f.flat=1;f.mouth=.85*s;f.wide=s;f.hx=-.08*s;f.hz=.10*sin(t*6)*s;f.squash=.2*bump(t,0,.25)}
    else{f.wide=.8*s;f.hz=.30*s;f.neck=.4*s;f.mouth=dog?.25*s:0;f.squash=.35*bump(t,0,.25)}
  }else if(kind==='laugh'){
    const s=hold(t,0,T,.15,.25);if(girl){f.laugh=s;f.right=s;f.rx=-.03;f.ry=.96;f.rz=.165;f.flat=1}else{f.wag=1;f.mouth=.55*s;f.shut=.8*s;f.hz=.16*sin(t*14)*s;f.hx=-.15*s;if(!n.up)f.bow=dog?.7*s:0}
  }else if(kind==='sly'){
    // Who, me? I am only sitting here.
    const s=hold(t,0,T,.16,.25);
    if(girl){f.laugh=.4*s;f.hy=.5*s}else if(cat){f.sit=1;f.groom=s;f.groomSide=n.side>0?-1:1;f.groomAt=t+.05}
    else{f.hx=-.42*s;f.hy=(n.side||1)*.62*s;f.hz=-.12*s;f.shut=.35*s;f.mouth=.10*s;f.wag=.5;f.neck=.3*s}
  }else if(kind==='whoops'){
    f.sit=0;f.bow=.85*hold(t,0,1.3,.12,.25);f.hx=.62*hold(t,0,1.2,.1,.2);f.wide=1;f.puff=.7*hold(t,0,.9,.06,.3);f.neck=.7*hold(t,0,1.2,.1,.2);f.paw=.0
  }else if(kind==='shake'){
    if(girl){f.brush=min(.999,t/1.5);f.laugh=.6*hold(t,.2,1.6,.2);f.shut=.5*hold(t,.1,1.2)}else{f.twist=min(.999,max(.001,t/1.55));f.shut=hold(t,0,1.3,.1)}
  }else if(kind==='bam'){
    const s=hold(t,0,.5,.1,.15),y=n.high||.7,k=go(t,.10,.22);
    if(girl){f.right=s;f.rx=-.06;f.ry=y+.22*(1-k);f.rz=.36+.06*k;f.flat=1;f.laugh=.6*k}else{f.rear=dog?.4*s:.7*s;f.paw=s;f.px=-.03;f.py=min(dog?.62:.5,y)+.12*(1-k);f.pz=dog?.40:.30;f.wag=1}
  }else if(kind==='wobble'){
    const s=1-go(t,.7,1.45);f.hz=.42*sin(t*21)*s;f.hy=.22*sin(t*17)*s;f.squash=-.5*bump(t,0,.3)+.2*sin(t*20)*s;f.mouth=.3*s;if(!girl)f.droop=.6*s;else f.laugh=1-s
  }else if(kind==='pounce'){
    const s=hold(t,0,.55,.08,.2);if(girl){f.lean=.7*s;f.right=s;f.rx=-.05;f.ry=.42;f.rz=.40}else{f.bow=.6*s;f.paw=s;f.px=0;f.py=mix(.24,.03,go(t,.08,.2));f.pz=dog?.44:.32;f.wide=.8;f.hx=.3*s}
  }else if(kind==='nose'){
    const s=hold(t,0,.75,.2,.12);f.aim=s;f.ax=0;f.ay=.05;f.az=far;f.wag=1
  }else if(kind==='proud'){
    const s=hold(t,0,T,.2,.3);f.hx=-.24*s;f.shut=.8*s;f.wag=1;f.squash=.3*s;f.neck=.3*s;if(girl){f.laugh=.5*s;both(f,.2,.76,.02);f.right=f.left=s}else if(cat)f.sit=1
  }else if(kind==='spy'){
    // One finger, one eyebrow: I have seen nothing, but I know it.
    const s=hold(t,0,T,.12,.25);f.shut=.42*s;f.lean=.35*s;f.hz=.16*s;f.right=s;f.rx=-.12;f.ry=1.0+.05*sin(t*11);f.rz=.24;f.fist=.4;f.neck=.4*s
  }else if(kind==='caught'){
    const s=hold(t,0,T,.06,.2),y=.05*abs(sin(t*9));f.squash=.3*bump(t,0,.25);
    if(girl){both(f,.095,1.02+y,.27);f.right=f.left=s;f.laugh=go(t,.2,.4);f.hx=-.1}else if(dog){f.sit=0;f.mouth=.22;f.wag=1;f.hx=-.28*s;f.shut=.6*go(t,.3,.5);f.neck=.4}else{f.sit=1;f.paw=s;f.px=-.02;f.py=.27+y;f.pz=.22;f.shut=.6*go(t,.3,.5)}
  }else if(kind==='splash'){
    f.shut=hold(t,0,.6,.03,.1);f.squash=-.5*bump(t,0,.3);f.hz=.4*sin(t*24)*hold(t,.5,1.05,.08);f.tongue=girl?0:hold(t,1.05,1.6,.1);f.lap=girl?0:.9;f.mouth=.3*hold(t,1.05,1.6,.1);f.wag=1;f.laugh=girl?go(t,1,1.2):0
  }
}

// ---- Up there, or with the paws on the edge. `q`: {t, press 0…1, p 0…1 how far it is, side, at:[left,up,ahead] the thing seen
// from him, hh, hd the edge for Lili's paws, look −1…1 where the lens is, gather 0…1}.
export function perch(h,f,q){
  const c=q.t,nudge=.5+.5*sin(c*7),s=q.press;
  if(puss(h)){
    // He pushes, and looks at us. Not at the thing. What thing?
    f.sit=1;f.paw=max(s,.0);f.px=q.at[0];f.py=q.at[1]+.02*nudge*s;f.pz=q.at[2]+.012*nudge*s;
    const edge=go(q.p,.62,.72)*s,peek=(1-s)*hold(c%3.2,.3,1.5,.25);
    f.hy=mix(q.look,q.side*.62,peek);f.hx=.06+.26*peek+.12*edge;f.wide=.25+.65*edge;f.hz=q.side*(.10*s+.07*edge*sin(c*21));f.neck=.15+.35*edge;f.squash=-.18*edge;
    // A slow, a very slow blink.
    f.shut=(1-edge)*max(.95*bump(c%2.7,1.1,1.55)*s,.9*bump(c%4.1,2.2,2.45));f.wag=.5+.5*edge
  }else{
    // Two paws and a nose over the edge. One of the paws goes for a walk.
    if(q.gather>=0){const k=q.gather;f.low=.55*k;f.squash=-.45*k;f.hx=-.30-.10*k;f.wide=.6;f.wag=1;f.hz=.05*sin(c*30)*k;return}
    const edge=go(q.p,.62,.72)*s;
    f.rear=1;f.hands=1;f.hh=q.hh;f.hd=q.hd;f.paw=s;f.px=q.at[0];f.py=q.at[1]+.025*nudge*s;f.pz=q.at[2];
    const peek=(1-s)*hold(c%2.8,.2,1.5,.25);
    f.hy=mix(q.look,-.30,peek)*(1-.3*edge);f.hx=mix(-.02,.20,max(peek,.5*edge));f.hz=.10*s+.06*edge*sin(c*21);f.neck=.45;f.wide=.3+.6*edge;f.wag=1;f.mouth=.18*edge;
    f.shut=(1-edge)*.9*bump(c%2.7,1.1,1.5)*s
  }
}
// Below, looking up at him: something good will fall in a moment.
export function beg(f,c){f.sit=1;f.hx=-.52;f.neck=.55;f.wag=1;f.mouth=.18+.16*max(0,sin(c*2.1));f.wide=.45;f.hz=.16*sin(c*1.3)}
// The girl who does not look. Really not. Well, a little.
export function hide(f,c,edge){f.shield=1;f.hz=.10*sin(c*2.2);f.hy=.12*sin(c*1.3);f.shut=.9*(1-hold(c%1.9,.9,1.5,.1));f.laugh=.35*hold(c%1.9,.9,1.6,.15);f.squash=.12*sin(c*5);f.lean=-.12*edge}
export function sweeping(f,c){f.lean=.42;f.turnaway=.16*sin(c*6.2);f.right=f.left=1;const x=.10*sin(c*6.2);f.rx=-.05+x;f.ry=.70;f.rz=.30;f.lx=.05+x*.5;f.ly=.90;f.lz=.22;f.fist=.8;f.hx=.25;f.squash=.06*sin(c*12.4)}
export function worn(h,mode,f,c){
  if(mode==='nose'){f.hx+=.10;f.hz+=.20*sin(c*8)*hold(c%2.4,.2,1.3,.15);f.wide=max(f.wide,.6);f.wag=1}
  else if(mode==='helm'){f.hx+=.06;f.hz+=.05*sin(c*3)}
}

// ---- From where the body is to where a film wants it. A place of a paw jumps while the paw is not there yet.
const spots=/^([aprluv][xyz]|h[hd]|hip[yz]|groom(Side|At))$/,by={a:'aim',p:'paw',r:'right',l:'left',u:'feet',v:'feet',h:'hands',g:'groom'};
const kinds={};for(const n in plain)kinds[n]=n==='k'?0:n==='twist'||n==='brush'||n==='lap'?3:spots.test(n)?2:1;
export function soften(f,want,dt){
  const e=1-Math.exp(-dt*13),q=1-Math.exp(-dt*20);
  for(const n in kinds){
    const to=want?want[n]||0:0,k=kinds[n];
    if(k===3)f[n]=to;
    else if(k===1)f[n]+=(to-f[n])*e;
    else if(k===2&&want){const w=f[by[n[0]]]||0;f[n]=w<.08||n[0]==='g'?to:f[n]+(to-f[n])*q}
  }
  f.k+=((want?1:0)-f.k)*(1-Math.exp(-dt*11));if(!want&&f.k<.03)f.k=0;return f.k>0
}
export const fresh=()=>Object.assign({},plain);
