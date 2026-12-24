import {turn} from '../navigation.js';
import {auto,heroes,spot,before,gap,toward,ease,smooth,go,bump,hold,mix} from './grand-kit.js';

// The first act of grand.js: «Обняться!» The door opens, grandma spreads her arms, the girl runs into
// them, and they rock. Grandpa comes round and lays his arms about both, Lili sits down in front:
// the photograph. Lili alone licks grandpa's moustache until his glasses hang from one ear. A cat has
// his chin scratched, or goes round and round in grandma's dress. Read it as an example of an act.
//
// Stage 1: they come out, the hero runs up and can hardly wait. Stage 2: the touch. Stage 3, only for
// the girl: all three. In stage 1 the numbers are: which of the two ways of a cat, and where. ±1: grandpa
// comes to the front of his bonnet, ±2: where the two stand already. + for a hero who comes from the
// arch, − for one from the other side: nobody has to run round anybody.
const {PI,sin,cos,abs,min,max,hypot}=Math;
const long=4.6,lick=6.9,chin=6.4,dress=7;
const strokes=[[.95,.5],[1.55,.5],[2.2,.55],[3.0,.85]];
const cat=h=>h==='cat'||h==='red';

const bonnet={s:.75,f:2.46},path={s:-1.75,f:2.35},bay={s:-1.95,f:2.3};

export function hugAct(g){
  const {gran,gramps}=g,done={},at={},near={},ways={cat:{last:1},red:{last:1}},route={};let close=0,arms=0,squeeze=0,extra=0,more=-9,hands=0,low=.45;
  // `e` is 1 where the lens hangs on the left of the one in front, −1 on his right.
  let e=1,kind='girl',base=bay;
  const marks={front:{x:0,z:0,h:0},behind:{x:0,z:0,h:0},aside:{x:0,z:0,h:0}},p={x:0,z:0,h:0},to={x:0,z:0,h:0};
  // Behind her back and not through the lens.
  const past=spot(-1.78,1.6,2);
  const pairs=()=>kind==='girl'||kind==='dress'?[gran,gramps]:[gramps,gran];
  function begin(run){
    close=arms=squeeze=extra=hands=0;more=-9;low=.45;for(const h of heroes)near[h]=route[h]=0;
    kind=run.who==='girl'?'girl':run.who==='dog'?'dog':'chin';e=1
  }
  function staged(run){
    if(cat(run.who))kind=run.v[0]?'dress':'chin';
    const side=run.v[1]||1,out=abs(side)>1;e=side<0?-1:1;more=-9;if(run.stage===2&&run.t<.2)extra=0;
    base=kind==='girl'||kind==='dress'?bay:out?path:bonnet;
    spot(base.s,base.f,e>0?.3:PI-.3,marks.front);if(kind==='dress')spot(e>0?-.92:-2.85,e>0?2.44:2.12,e>0?1.05:2.0,marks.behind);else spot(-2.60,2.06,PI/2+.46,marks.behind);
    // The other one stands behind the first. Nobody's way leads through the lens.
    if(out)spot(base.s+e*(e>0?.95:1.05),2.3,e>0?1.05:2.0,marks.aside);else spot(e>0?-1.27:-.36,e>0?1.92:2.46,2.0,marks.aside);
    film()
  }
  // Where the lens hangs during the touch, and which way it looks. The friends go round behind it.
  const eye={x:0,z:0,ux:0,uz:0},shot={id:'grand-hug',x:0,z:0,yaw:0,far:0,y:0,high:0,free:false,soft:true,own:true};
  const reach=()=>kind==='girl'?2.6:kind==='dog'?2.4:kind==='dress'||!(base===bonnet&&e>0)?2.3:2.1;
  function film(){
    const f=marks.front,roomy=base===bonnet&&e>0,k=kind==='girl'?.2:kind==='dress'?.15:roomy?kind==='dog'?.4:.3:.12;
    // Whose face one wants to see: grandpa's while his moustache is washed, the cat's while he is scratched.
    shot.yaw=-PI/2-e*(kind==='dog'?.08:kind==='chin'?roomy?.28:.10:kind==='dress'?.06:.28);eye.ux=sin(shot.yaw);eye.uz=-cos(shot.yaw);
    eye.cx=f.x+sin(f.h)*k;eye.cz=f.z+cos(f.h)*k;eye.x=eye.cx-eye.ux*reach();eye.z=eye.cz-eye.uz*reach()
  }
  // Where a hero belongs while it goes on, and where he looks.
  function mark(h,run){
    const a=pairs()[0],s=run.stage,t=run.t;
    if(h===run.who){
      if(s===1){before({x:marks.front.x,z:marks.front.z,heading:marks.front.h},kind==='girl'?1.3:kind==='dog'?1.05:.95,0,to);to.h=marks.front.h+PI;return to}
      // Two winter coats need more room.
      const d=kind==='girl'?g.winter?.45:.345:kind==='dog'?(t>lick+extra-2.75?.80:.51):.50;
      before(a,s===3?mix(d,.86,go(t,len()-.62,len()-.1)):d,0,to);to.h=a.heading+PI;return to
    }
    // The friends: Lili sits in front of all, a cat at the hem of the dress, the girl looks on.
    const q=marks.front;p.x=q.x;p.z=q.z;p.heading=q.h;
    if(kind==='girl'){
      if(h==='dog'){before(p,-.52,e*.64,to);to.h=q.h+e*(PI/2-.35);return to}
      if(h==='girl')return null;
      before(p,h==='red'?.95:.12,e*(h==='red'?.42:.46),to);to.h=q.h+e*(h==='red'?1.9:1.1);return to
    }
    // On the side where grandma is not, beyond the two and well in the picture.
    if(h==='girl'){if(kind!=='dress'&&base===bonnet&&e>0)before(p,-1.05,-e*.12,to);else if(kind==='dress'&&e<0)before(p,1.66,0,to);else before(p,kind==='dog'?1.5:1.25,-e*.8,to);to.h=toward(to,p);return to}
    if(h==='dog'){if(kind==='dress')before(p,1.28,e*.5,to);else before(p,1.62,-e*.1,to);to.h=q.h+PI;return to}
    before(p,h==='red'?-.72:-.62,h==='red'?e*.42:-e*.02,to);to.h=toward(to,p);return to
  }
  const len=()=>long+extra;

  // ---- The bodies, only on the screen that leads them.
  function move(h,dt,k,run){
    const b=g.body(h),q=mark(h,run),fast=h===run.who;if(!q)return false;
    if(kind==='dress'&&fast&&run.stage===2){round(b,run.t,dt);return}
    if(!fast&&kind!=='girl'&&around(h,b,q,dt,k,run))return;
    g.stand(b,q,fast?2.42:2.3,dt)
  }
  // A friend never walks between the lens and the two. From the wrong side the way leads out of the
  // picture, round behind the lens and in again over there. True as long as he is on that way.
  function around(h,b,q,dt,k,run){
    const x=b.x-eye.x,z=b.z-eye.z,ahead=x*eye.ux+z*eye.uz,right=-x*eye.uz+z*eye.ux,s=-(q.x-eye.x)*eye.uz+(q.z-eye.z)*eye.ux>0?1:-1;
    if(!route[h])route[h]=right*s>1.1?3:ahead>0?1:2;
    if(route[h]===1&&ahead<-.2)route[h]=2;if(route[h]===2&&right*s>1.2)route[h]=3;
    // The hero comes past just here: let him through first, or he pushes her into the picture.
    if(route[h]===3){if(run.stage>1||right*s<1.1||near[run.who]>.4||gap(b,g.body(run.who))>1.6)return false;k.rest(b,dt);return true}
    const w=route[h]===1?(right>0?1:-1)*max(1.3,abs(right)):s*1.6,d=route[h]===1?-.6:-.15;
    via.x=eye.x+eye.ux*d-eye.uz*w;via.z=eye.z+eye.uz*d+eye.ux*w;
    if(!g.nav.valid(via.x,via.z,.2)||k.go(b,via,3,dt,.25))route[h]++;
    return true
  }
  const via={x:0,z:0};
  // Round and round in the folds of her dress.
  const lap=t=>PI*2*go(t,.35,5.2);
  function round(b,t,dt){
    const a=gran.heading+lap(t)*e,r=.34+.24*max(0,cos(a-gran.heading)),x=gran.x+sin(a)*r,z=gran.z+cos(a)*r,l=hypot(x-b.x,z-b.z),n=min(l,1.7*dt),v=n/max(dt,.004);
    b.moved=true;if(l>1e-4){b.x+=(x-b.x)/l*n;b.z+=(z-b.z)/l*n}
    b.pace+=((v>.06?v:0)-b.pace)*ease(dt,12);if(b.pace<.03)b.pace=0;b.speed=min(1,b.pace/2.42);
    b.heading+=turn(b.heading,t>4.9?gran.heading+PI:a+e*(PI/2+.12))*ease(dt,12)
  }

  // ---- The picture, on every screen.
  const cue=(run,dt,t)=>run.t>=t&&run.t-dt<t;
  function tick(dt,run){
    const [a,b]=pairs(),me=g.body(run.who),t=run.t,s=run.stage,nearHand=e>0?'l':'r',farHand=e>0?'r':'l';
    squeeze=max(0,squeeze-dt*1.5);
    const first=g.to(a,marks.front,kind==='girl'||kind==='dress'?1.35:1.6),second=g.to(b,kind==='dress'&&e<0&&b.z<auto.z+1.7?past:kind==='girl'||kind==='dress'?marks.behind:marks.aside,b===gran?1.35:1.75);
    for(const h of heroes)if(g.in(h)){const q=mark(h,run),d=q?gap(g.body(h),q):9;near[h]+=((d<.30&&s>0?1:0)-near[h])*ease(dt,6)}else near[h]=0;
    const d=gap(me,a);
    if(d>4.5&&s>1&&g.mine()){if((hands+=dt)>.8){g.end();return}}else hands=0;
    if(s===1)coming(dt,run,a,b,me,first);
    else if(kind==='girl')embrace(dt,run,d,second,nearHand,farHand);
    else if(kind==='dog')licked(dt,run,d,nearHand,farHand);
    else if(kind==='chin')scratched(dt,run,nearHand,farHand);
    else skirts(dt,run,nearHand,farHand,second);
    guests(dt,run)
  }
  function coming(dt,run,a,b,me,first){
    const t=run.t,far=gap(a,marks.front),wide=a.u===1?go(1.1-far,0,.5):0;at.w=(at.w||0)+(wide-(at.w||0))*ease(dt,8);const w=t<.1?at.w=0:at.w;
    for(const q of [a,b]){g.glance(q,me,1);q.p.laugh=.55+.3*sin(t*3+(q===a?0:2));q.p.eyes=1+.35*hold(t,0,1.4,.1)}
    // Oh, look who is here! Out of the open door she waves, then both arms fly apart.
    a.p.wave=a.u===1?(1-w)*.9:hold(t,.02,.8,.1);b.p.wave=hold(t,.1,.9,.15);
    if(a===gran||kind!=='girl')open(a,w);
    a.p.crouch=(kind==='girl'?.03:kind==='dress'?.1:.45)*w;a.p.bend=(kind==='girl'?.16:.3)*w;
    if(cue(run,dt,.12))g.emit('ah',{x:gran.x,y:1.2,z:gran.z});
    const f=g.fun(run.who),bob=abs(sin(t*6.4));
    if(kind==='girl'){
      // Both hands to them, on tiptoe, down again.
      const k=max(.35,w);f.laugh=.75;f.wide=.3;f.squash=.35*bob-.1;f.right=f.left=k;f.rx=-.17;f.lx=.17;f.ry=f.ly=mix(.92,1.02,bob);f.rz=f.lz=.26;f.flat=.7;f.hx=-.08
    }else if(kind==='dog'){f.wag=1;f.mouth=.5;f.tongue=.45;f.hx=-.22-.1*bob;f.squash=.22*bob-.1;f.hz=.16*sin(t*3.2);f.wide=.4;f.bow=.5*hold(t,.2,1.3,.2)*(1-w)}
    else{f.sit=1;f.wag=.8;f.neck=.3;f.hx=-.32;f.hz=.14*sin(t*2);f.wide=.3}
    if(g.mine()&&(first&&gap(me,mark(run.who,run))<.4||t>9))g.next(2,run.v[0]||0,run.v[1]||1)
  }
  const open=(a,w)=>{for(const q of ['l','r']){const s=q==='l'?1:-1;g.hand(a,q,s*.52,a===gran?1.12:1.18,.24,w);if(w>.3)g.palm(a,q,-s*.6,.3,.75)}};

  // Into her arms. The nearer she is the more they close: so it fits however late a message comes.
  function embrace(dt,run,d,second,nearHand,farHand){
    const t=run.t,s=run.stage,L=len(),off=s===3?go(t,L-.75,L-.35):0;
    close+=((d<.62?1:0)*(1-off)-close)*ease(dt,off?9:7);arms+=((second&&s>=2?1:0)*(1-off)-arms)*ease(dt,5);
    if(cue(run,dt,.55)&&s===2)g.emit('hug',{x:gran.x,y:1.05,z:gran.z+.2});
    const c=smooth(close),k=smooth(arms),rock=sin(run.age*2.5)*c*(1-off),p=gran.p,q=gramps.p,f=g.fun('girl');
    const photo=s===3?hold(t,.9,2.4,.35):0,kiss=s===3?hold(t,L-1.95,L-1.05,.3,.3):0,press=max(squeeze,.7*bump(t,.5,1.05)*(s===2?1:0),.8*bump(t,.15,.8)*(s===3?1:0));
    marks.front.h=.3+.13*rock;
    open(gran,1-c);
    // One hand between the shoulders, the other one in the hair. Not lower: she is not much taller
    // than the girl, and would go down on her knees for it.
    g.touch('gran',nearHand,'girl','neck',c,-e*.05,-.07+.03*press,-.13);g.touch('gran',farHand,'girl','crown',c,e*.05,-.13+.02*sin(t*3),-.09);
    p.crouch=.04*press;p.bend=(g.winter?.05:.12)+.13*c+.16*kiss;p.nod=.24*c*(1-.7*photo)+.28*kiss;p.look=e*(.30*c+.55*photo)*(1-kiss);p.laugh=mix(.75,1,photo)*(1-kiss);p.eyes=1-c*(1-photo)*hold(t,.45,s===2?9:L-.9,.25)*.95;p.lean=.45*rock+.2*k;
    f.lean=.10+.06*c;f.squash=.22*bump(t,.1,.5)*(1-c)-.22*press;
    const reach=1-c;
    if(reach>.02){f.right=f.left=reach;f.rx=-.2;f.lx=.2;f.ry=f.ly=.98;f.rz=f.lz=.27;f.flat=reach}
    // Round as much of her as short arms can hold.
    if(c>.02){g.touch('girl',e>0?'right':'left','gran','side',c,0,.02,-.05,e);g.touch('girl',e>0?'left':'right','gran','side',c,0,.05,-.05,-e)}
    f.hy=-e*(.62*c+.35*photo);f.hz=e*.16*c*(1-photo);f.hx=-.16*c-.12*photo-.1*kiss;f.laugh=max(.75*(1-c),.55*c,.95*photo,.9*press)*(1-kiss*.4);f.shut=max(.95*hold(t,.45,s===2?9:.95,.2)*c*(1-photo),.95*kiss);f.wide=.4*reach+.5*off;
    // He takes both in his long arms and looks into the lens.
    if(k>.01){
      g.touch('gramps',nearHand,'gran','shoulder',k,e*.0,.03,.03,e);g.touch('gramps',farHand,'girl','shoulder',k,0,.02,-.03,-e);
      q.bend=.16*k+.06*press;q.nod=.12*k*(1-photo);q.look=.30*rock*(1-photo);q.lean=.25*rock;q.eyes=1-.95*k*hold(t,.1,s===3?.95:9,.2)*(1-photo)-(s===3&&t>L-1.7?.9*kiss:0)
    }else g.glance(gramps,g.body('girl'),1);
    q.laugh=max(.5,k);
    if(s===3){
      if(cue(run,dt,.2))g.emit('all',{x:gramps.x,y:1.4,z:gramps.z});if(cue(run,dt,1.35))g.emit('love',{x:gran.x+.2,y:1.4,z:gran.z+.2});if(cue(run,dt,L-1.4))g.emit('kiss',{x:gran.x+.15,y:1.22,z:gran.z+.3});
      if(t>1.2)done[run.who]=true;
      if(off){p.wave=0;p.laugh=.8;p.look=0;g.glance(gran,g.body('girl'),off)}
      if(t>=L)g.end()
    }else if(g.mine()&&(arms>.8&&t>1.7||t>8))g.next(3,0,1)
  }

  // A tongue as long as his moustache is wide.
  function licked(dt,run,d,nearHand,farHand){
    const t=run.t,L=lick+extra,f=g.fun('dog'),q=gramps.p,p=gran.p,up=go(t,.15,.6)*(1-go(t,L-2.75,L-2.3));
    close+=((d<.86?1:0)-close)*ease(dt,7);const c=smooth(close)*up;
    let u=-1,big=0;for(const [x,l] of strokes)if(t>=x&&t<x+l)u=(t-x)/l;if(t>=more&&t<more+.45)u=(t-more)/.45;if(u>=0)big=sin(PI*u);
    f.rear=.92*c;f.wag=1;f.mouth=.35+.3*c;f.tongue=max(c*(u<0?.55:1),.5*hold(t,L-2.4,L-.2,.3));f.lap=u<0?-.6:mix(-1,1,smooth(u));f.shut=.6*c*(u<0?.4:1);f.neck=.25*c;f.hx=c*(u<0?.05:mix(.14,-.2,u));
    if(c>.02){g.touch('dog','hands','gramps','belly',c,0,-.06,0);g.touch('dog','aim','gramps','moustache',c,e*mix(-.05,.05,u<0?.5:u),u<0?-.05:mix(-.05,.05,u),.01)}
    // Afterwards the most satisfied dog on the whole parking.
    const proud=go(t,L-2.5,L-2)*(1-go(t,L-.25,L));f.sit=proud;f.hz=.24*proud*sin(t*2.6);f.hx-=.16*proud;f.droop=.2*proud;f.squash=.12*big;
    // Down until the moustache is where the tongue is.
    const m=g.found('dog','aim');if(m&&c>.5)low=max(.3,min(1,low+(m.y-.85)*9*dt));
    q.crouch=low*(1-go(t,L-1.3,L-.6));q.bend=(.34+.16*c)*(1-.7*go(t,L-1.6,L-.8));q.nod=c*(.30-.12*big);q.look=e*(.30*c+.12*big)*(1-proud);q.laugh=c>.2?1:.8;q.eyes=1-.98*c;
    if(q.glasses===1)q.glasses=t>1.75&&t<L-1.35?3:1;
    open(gramps,1-go(t,.1,.7));
    g.touch('gramps',nearHand,'dog','back',c,e*.08,-.02,.05+.05*sin(t*5));g.touch('gramps',farHand,'dog','nape',c,-e*.05,-.03,0);
    // What a wash! He wipes his moustache and puts the glasses straight.
    const wipe=hold(t,L-2.2,L-1.45,.25,.2),fix=hold(t,L-1.6,L-.8,.25,.25);if(wipe>.02&&wipe>=fix)g.touch('gramps',farHand,'gramps','moustache',wipe,-e*.05+.08*sin((t-L+2.2)*9)*e,.0,.03);else if(fix>.02)g.touch('gramps',farHand,'gramps','face',fix,-e*.07,.05,.03);
    if(!c&&!up)g.glance(gramps,g.body('dog'),1);
    laughs(p,t,L);
    strokes.forEach(([x],i)=>{if(cue(run,dt,x+.05))g.emit('lick',{x:gramps.x,y:1.2,z:gramps.z,big:i===3})});if(more>0&&cue(run,dt,more+.05))g.emit('lick',{x:gramps.x,y:1.2,z:gramps.z});
    if(cue(run,dt,1.75))g.emit('askew',{x:gramps.x,y:1.4,z:gramps.z});if(cue(run,dt,L-2.1))g.emit('love',{x:g.body('dog').x,y:.95,z:g.body('dog').z});
    if(t>2)done.dog=true;if(t>=L)g.end()
  }
  // Grandma laughs loudest of all, with both hands on her cheeks.
  function laughs(p,t,L){
    const w=hold(t,1.4,L-1.6,.4,.4);p.laugh=mix(.6,1,w);p.bend=.10*w*(1+.5*sin(t*6));p.nod=.12*w+.05*sin(t*12)*w;p.eyes=1-.9*hold(t,2,L-2.6,.3);g.glance(gran,g.body(kind==='dog'?'dog':'cat')||gramps,1);
    g.touch('gran','l','gran','cheek',w,.02,-.03,.0,1);g.touch('gran','r','gran','cheek',w,-.02,-.03,.0,-1)
  }

  function scratched(dt,run,nearHand,farHand){
    const h=run.who,t=run.t,L=chin+extra,f=g.fun(h),q=gramps.p,k=smooth(near[h])*(1-go(t,L-.6,L-.1)),s=sin(t*11);
    q.crouch=.92*(1-go(t,L-.7,L));q.bend=.42*(1-go(t,L-.7,L));q.nod=.25;q.laugh=.5+.3*bump(t,3.2,4.6);g.glance(gramps,g.body(h),1);open(gramps,1-go(t,0,.5));
    // Under the chin, round the ear, and once more under the chin.
    const ear=hold(t,2.6,4.1,.35);
    if(ear>.5)g.touch('gramps',farHand,h,'crown',k,-e*.05+.014*s,.012,-.02);else g.touch('gramps',farHand,h,'neck',k,.012*s,.035,.035);
    g.touch('gramps',nearHand,'gramps','knee',.9,0,.05,.06,e);
    f.sit=1;f.neck=.55*k;f.hx=mix(-.52,.12,ear)*k;f.hz=e*(.18+.12*sin(t*2.2))*k-e*.25*ear*k;f.shut=.96*k;f.wag=.7;f.puff=.25*k;f.squash=.10*k*sin(t*2.6)+.2*squeeze;
    // Then he pushes his whole head into the hand.
    const butt=hold(t,4.4,L-.9,.3);if(butt>.02)g.touch(h,'aim','gramps','hand',butt*.8,0,.02,0,-e);
    if(cue(run,dt,.55)||cue(run,dt,2.4)||cue(run,dt,4.3))g.emit('purr',{x:g.body(h).x,y:.3,z:g.body(h).z});if(cue(run,dt,3.1))g.emit('love',{x:g.body(h).x,y:.75,z:g.body(h).z});
    gran.p.laugh=.55;gran.p.bend=.08;g.glance(gran,g.body(h),1);g.touch('gran','l','gran','chest',.9,.03,.05,.05);g.touch('gran','r','gran','chest',.9,-.03,.01,.06);
    if(t>2)had(h,0);if(t>=L)g.end()
  }
  // A cat has two ways, one after the other. Only what has really been played counts.
  const had=(h,n)=>{done[h]=true;ways[h][n]=true;ways[h].last=n},wayOf=h=>!ways[h][0]?0:!ways[h][1]?1:1-ways[h].last;
  function skirts(dt,run,nearHand,farHand,second){
    const h=run.who,b=g.body(h),t=run.t,L=dress+extra,f=g.fun(h),p=gran.p,k=go(t,.3,.9)*(1-go(t,4.7,5.3)),end=go(t,5.1,5.7)*(1-go(t,L-.7,L-.2)),a=turn(gran.heading,toward(gran,b));
    f.rub=.55*k*sin(t*3.4);f.shut=.7*k;f.wag=1;f.neck=.2*k;f.arch=.45*k;f.hz=-e*.25*k;f.sit=go(t,5.3,5.8);f.hx=-.30*go(t,5.3,5.8);f.shut=max(f.shut,.9*end);f.squash=.2*squeeze;
    // She turns after him as far as she can, laughs, and strokes whatever comes by.
    p.look=max(-1.2,min(1.2,a))*(abs(a)<2.4?1:.3);p.nod=.45;p.bend=.56*go(t,.4,1)*(1-go(t,L-.7,L));p.crouch=.26*go(t,.4,1)*(1-go(t,L-.7,L));p.laugh=.8;
    const l=hold(a,.1,2.1,.4),r=hold(-a,.1,2.1,.4),w=go(t,.5,1.1)*(1-go(t,L-.7,L-.2));
    g.touch('gran','l',h,'back',l*w,0,.02,.04*sin(t*4));if(end>.02)g.touch('gran','r',h,'crown',end,.02*sin(t*9),.015,-.02);else g.touch('gran','r',h,'back',r*w,0,.02,.04*sin(t*4));
    if(cue(run,dt,.8)||cue(run,dt,2.9)||cue(run,dt,5))g.emit('purr',{x:b.x,y:.3,z:b.z});if(cue(run,dt,2))g.emit('tickle',{x:gran.x,y:1.2,z:gran.z});if(cue(run,dt,5.8))g.emit('love',{x:b.x,y:.75,z:b.z});
    gramps.p.laugh=.6;g.glance(gramps,b,1);gramps.p.nod=.2;
    if(t>2)had(h,1);if(t>=L)g.end()
  }
  // The friends who take part, or look on because they came along.
  function guests(dt,run){
    const t=run.age;
    for(const h of heroes){
      if(!g.in(h)||h===run.who||!(near[h]>.03))continue;
      const k=near[h],f=g.fun(h);f.k=min(1,k*1.4);
      if(h==='girl'){const c=.5+.5*sin(t*13);f.laugh=.9;f.right=f.left=1;f.rx=-.03-.07*c;f.lx=.03+.07*c;f.ry=f.ly=.86;f.rz=f.lz=.25;f.lean=.12;f.hx=.05;continue}
      f.sit=1;f.wag=1;f.hx=-.24+.06*sin(t*1.7);f.hz=.16*sin(t*1.3);f.mouth=.4;f.wide=.2;
      if(h==='dog'){f.tongue=.5;f.droop=.1;f.hx=-.2}
      else if(kind==='girl'){f.sit=.4;f.mouth=0;f.shut=.85;f.rub=.4*sin(t*2.6);f.hz=e*.3}
    }
  }

  const moreAt={id:'grand-more',label:'',icon:'grand-hug',at:gran,hop:1,tap:()=>poke()};
  function poke(told){
    const run=g.run;if(!run)return;
    const b=g.body(run.who);
    if(run.stage===1){if(run.who==='girl'&&!g.walk.away(b))b.cheer=1;if(!told)g.emit(run.who==='girl'?'giggle':run.who==='dog'?'yip':'mew',{x:b.x,y:.8,z:b.z,h:run.who})}
    else{
      squeeze=1;
      // As long as you like, but dinner is waiting.
      if(run.stage===(kind==='girl'?3:2)&&extra<4.5&&run.t<(kind==='girl'?len()-2:4.2+extra))extra+=.8;
      if(kind==='dog'&&run.t>more+.6)more=run.t;
      g.emit('more',{x:gran.x,y:1.1,z:gran.z,kind})
    }
    if(!told)g.tell(1)
  }
  // From which side he comes, and whether the two are out already, see the head of this file.
  function sideFor(h,kind){
    const s=auto.z-g.body(h).z,out=gramps.u===1||g.where==='out',b=kind==='dress'?bay:out?path:bonnet;
    return (s<b.s?1:-1)*(kind==='dress'||out?2:1)
  }
  return {id:'hug',most:40,range:6,begin,staged,tick,move,poke,talk(){poke(true)},
    offers(h){
      if(h==='girl')return [{id:'hug',label:'Обняться!',icon:'grand-hug',v:[0,1],bias:done.girl?1.2:-3.2,hop:done.girl?0:1}];
      if(h==='dog')return [{id:'lick',label:'Лизнуть усы',icon:'grand-lick',v:[0,sideFor(h,'dog')],bias:done.dog?1.2:-3.2,hop:done.dog?0:1}];
      const v=wayOf(h),fresh=!ways[h][v];
      return [{id:v?'dress':'chin',label:v?'Потереться':'Почеши!',icon:v?'grand-dress':'grand-chin',v:[v,sideFor(h,v?'dress':'chin')],bias:fresh?-3.2:1.2,hop:fresh?1:0}]
    },
    // Everybody may come to everybody's: whoever looks on claps, purrs or laughs, and keeps his own wish.
    joins:(h,run)=>run.stage===(kind==='girl'?3:2)&&run.t>(kind==='girl'?len():kind==='dog'?lick+extra:kind==='chin'?chin+extra:dress+extra)-2?null:{label:'И я!',icon:h==='girl'||kind==='girl'?'grand-hug':'grand-gran'},
    wish:h=>done[h]?null:{icon:'grand-gran',rank:1,say:'Бабушка и дедушка приехали!'},
    prompt(run){
      moreAt.label=run.stage===1?'Ура!':kind==='girl'?'Крепче!':kind==='dog'?'Ещё!':'Мур!';moreAt.icon=run.stage===1?'grand-gran':kind==='girl'?'grand-hug':kind==='dog'?'grand-lick':kind==='chin'?'grand-chin':'grand-gran';return moreAt
    },
    view(run,aspect){
      // From the path, where the bonnet is in the picture and their faces as well. While they come
      // out the hero who has pressed is in it from the first moment: half way between him and them.
      const s=run.stage,b=g.body(run.who),tall=kind==='girl'?1:kind==='dog'?.74:kind==='dress'?.62:.42;
      shot.x=eye.cx;shot.z=eye.cz;
      if(s===1){
        const dx=b.x-eye.cx,dz=b.z-eye.cz,d=hypot(dx,dz),k=.5*go(d,.7,1.9);
        shot.x+=dx*k;shot.z+=dz*k;shot.far=max(3.1,min(4.7,(d*k+.75)/(aspect<1?.93*aspect:.554*aspect)));shot.y=.8;shot.high=1.4
      }else{
        // Grandpa comes past here: only then a step nearer.
        shot.far=kind==='girl'?mix(3.15,reach(),smooth(arms)):kind==='dog'?reach()-(base===bonnet&&e>0?.36:.2)*hold(run.t,.7,lick+extra-2.4,1.1):reach();shot.y=mix(.55,.86,tall);shot.high=mix(.95,1.24,tall)
      }
      return shot
    },
    stop(run,ok){
      // Only for the one whose scene it was: whoever looked on has his own still before him.
      if(ok)done[run.who]=true;if(done[run.who])g.mark(heroes.indexOf(run.who));
      close=arms=0
    }}
}
