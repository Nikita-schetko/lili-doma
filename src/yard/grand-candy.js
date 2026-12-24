import {turn} from '../navigation.js';
import {heroes,floor,spot,before,gap,toward,ease,smooth,go,bump,hold,mix} from './grand-kit.js';

// «В какой ручке?» Grandma hides something behind her back and holds out two fists. One taps a fist or
// its picture. Often the first one holds a joke, then she shuts it again and the other one can hardly
// wait. The sweet goes from palm to palm and into the mouth, one cheek bulges. Then a big palm comes into
// the picture: «А мне?» And while grandpa chews with his eyes shut, one more goes into a pocket: «тс-с!»
// Lili gets a biscuit and a cat a little fish, and so does grandpa: he looks at it, and gives it away.
// Nobody can guess wrong. After three of them both hands are empty: then there is a hug.
//
// Stage 1: they come, both hands behind her back: [joke, 0 none, 1 duck, 2 button, 3 his glasses].
// 2, the fists: [side that is open already or 0, joke]. 3, a fist opens: [side, thing, 0 sweet · 1 joke · 2 nothing]. 4, it is eaten: [side, thing].
// 5, «А мне?»: [side, thing]. 6, two empty palms and a hug: [side]. A side is +1 for her left hand, the
// one on the right of the picture, as the yellow button is the right one of the two.
const {PI,sin,cos,abs,min,max}=Math;
export const sweets=['duck','button','specs','cockerel','toffee','mandarin','strawberry','bone','fish'];
const rest={cockerel:'stick',toffee:'paper',mandarin:'peel',strawberry:'cap'},all=sweets.concat(['stick','drop','paper','peel','slice','cap','crumbs']);
const LAUGH=3.1,OPEN=1.3,EAT={girl:4.6,dog:3.5,cat:3.6},MORE={girl:5.4,dog:5.0,cat:5.0},HUG=5.2,plenty=3;
const cat=h=>h==='cat'||h==='red';
// One little thing in the picture: `k` its size, from `a` to `b` by `u`, `arc` how high it flies, see grand-sweets.js.
export const thing=name=>({name,k:0,a:'gran',la:'l',b:null,lb:'',u:0,arc:0,x:0,y:0,z:0,yaw:0,pitch:0,roll:0,sx:1,sy:1,sz:1});

// A hand of the girl on its way: from0(x,y,z), then(q,k) … holdOut(f,'r'). A place is one of her own, [x,y,z],
// or local(body,q) of a place in the yard. So a hand goes from place to place and never drops in between.
export function handPath(){
  const loc=[0,0,0],spin=[0,0,0];
  return {local:(b,q,up=0)=>{const x=q.x-b.x,z=q.z-b.z,s=sin(b.heading),c=cos(b.heading);loc[0]=x*c-z*s;loc[1]=q.y+up-(b.y||0);loc[2]=x*s+z*c;return loc},
    from0:(x,y,z)=>{spin[0]=x;spin[1]=y;spin[2]=z},then:(q,k)=>{k=smooth(k);for(let i=0;i<3;i++)spin[i]=mix(spin[i],q[i],k)},
    holdOut:(f,l)=>{if(l==='r'){f.right=1;f.rx=spin[0];f.ry=spin[1];f.rz=spin[2]}else{f.left=1;f.lx=spin[0];f.ly=spin[1];f.lz=spin[2]}}}
}
export const line=(t,a,b)=>max(0,min(1,(t-a)/(b-a)));

// A cat who looks on is up in somebody's arms, soft and long like a warm sock: on the ground he would sit right before
// the lens and show his back. `who` holds him, `d` metres before his chest, `y` metres over the ground. move() is
// for the one screen that leads the cat, hold() for all of them: `one` is the only hand he has for him.
export function inArms(g,who,d,y){
  const a=g[who],q={x:0,y:0,z:0,h:0},w={x:0,z:0,h:0},K={};let held=0;const place=()=>{before(a,d,0,q);q.y=floor+y-.10*a.p.bend-.30*a.p.crouch;q.h=a.heading;return q};
  const up=b=>gap(b,place())<.3?smooth(((b.y||0)-floor-.25)/.3):0;
  return {up,
    move(h,dt,side=1){
      const b=g.body(h);place();
      if((b.y||0)>floor+y*.6&&gap(b,q)<.25){g.lift(b,q.y);b.floor=floor;const k=ease(dt,20);b.x+=(q.x-b.x)*k;b.z+=(q.z-b.z)*k;b.heading+=turn(b.heading,q.h)*k;b.pace=b.speed=0;return}
      // From before his feet with one leap, as soon as he stands still.
      before(a,.60,side*.22,w);w.h=toward(w,a);const low=(b.y||0)<=floor+.05,here=low&&g.stand(b,w,2.5,dt);
      // Lili may sit just there: then from where he has got to.
      held=low&&gap(b,q)<1&&a.pace<.05&&a.u===1?held+dt:low?0:held;if(low&&!(here&&held>0)&&held<.5)return;
      g.spring(b,q,dt,.5)
    },
    hold(h,dt,one=''){
      const k=K[h]=(K[h]||0)+(up(g.body(h))-(K[h]||0))*ease(dt,10);if(k<.02)return 0;
      const f=g.fun(h),t=g.time,l=who+'';f.k=1;f.held=k;f.sit=0;f.wag=.6;f.kick=.25*k*sin(t*2.1);f.hz=.10*sin(t*1.7)*k;f.droop=.15*k;
      if(one!=='l')g.touch(l,'r',h,'belly',k,-.03,-.02,.02);if(one!=='r')g.touch(l,'l',h,'belly',k,.03,.06,.02);a.p.bend*=1-.6*k;return k
    }}
}
// Whoever crouches leans with his free hand on his knee, and not into his trousers.
export const onKnee=(g,b,w=1)=>{const k=w*smooth((b.p.crouch-.15)/.3);if(k>.02)g.touch(b.id,'l',b.id,'knee',k,0,.03,.01)};

export function candyAct(g){
  const {local,from0,then,holdOut}=handPath();
  const {gran,gramps}=g,both=[gran,gramps],items=all.map(thing),shown={},done={},eaten={},near={},joked={last:-1};for(const q of items)shown[q.name]=q;
  const p={x:0,z:0,heading:0},to={x:0,z:0,h:0},C={x:0,z:0},F={'1':{x:0,y:0,z:0},'-1':{x:0,y:0,z:0}};
  // How high the fists are, how far down she comes for it, and how far from them he stands.
  const size={girl:{y:.99,crouch:0,bend:.12,r:.66,a:-.12},dog:{y:.62,crouch:0,bend:1,r:.74,a:.02},cat:{y:.48,crouch:.34,bend:1,r:.60,a:.02}};
  // Out on the path, she half towards the lens, he looks over her shoulder, between her and the hero. When her left
  // hand is asked she turns that way, and he makes room: his face is half of the joke.
  const home={gran:spot(-1.72,2.72,1.25),gramps:spot(-2.12,2.22,1.50)},beside=spot(-2.27,2.24,1.55),bonnet=spot(-.52,1.55,PI/2);
  const crossed=run=>(run.stage===3||run.stage===4)&&run.v[0]>0,arms=inArms(g,'gramps',.235,.66);
  let kind='girl',hid=0,hop=0,squeak=0,close=0,lost=0,said={};
  const zone=size.girl;let H=zone;
  function begin(run){
    if(run.who===g.me()){joked.last=plan[run.who]||joked.last;plan[run.who]=undefined}
    kind=run.who==='girl'?'girl':run.who==='dog'?'dog':'cat';H=size[kind];hid=hop=squeak=close=lost=0;for(const h of heroes)near[h]=0;
    before({x:home.gran.x,z:home.gran.z,heading:home.gran.h},.49,0,C);clear()
  }
  const clear=()=>{for(const q of items){q.k=q.u=q.arc=q.x=q.y=q.z=q.pitch=q.roll=0;q.b=null;q.sx=q.sy=q.sz=1;q.yaw=PI/2-.25}};
  // Bigger than life by a third: a child has to see it.
  const BIG=1.32,show=(name,k,a,la,y=0)=>{const q=shown[name];q.k=k*BIG;q.a=a;q.la=la;q.y=y;return q},pass=(q,b,lb,u,arc=.05)=>{q.b=b;q.lb=lb;q.u=smooth(u);q.arc=arc};

  // ---- Where everybody belongs. The hero stands on the left of the picture, she on the right.
  function mark(h,run){
    const s=run.stage;p.x=home.gran.x;p.z=home.gran.z;p.heading=home.gran.h;
    if(h===run.who){
      if(s===6){before(gran,kind==='girl'?mix(.60,g.winter?.45:.36,go(run.t,1.5,2.2)):kind==='dog'?.60:.52,0,to);to.h=gran.heading+PI;return to}
      before(p,.45+H.a,-H.r+(crossed(run)?.10:0),to);to.h=toward(to,C);return to
    }
    // The friends sit behind the fists and look over them.
    if(h==='girl'){before(p,kind==='dog'?-.30:-.46,kind==='dog'?-1.20:-1.34,to);to.h=toward(to,C);return to}
    if(h==='dog'){before(p,kind==='girl'?-.05:.0,kind==='girl'?-.42:-1.22,to);to.h=PI/2+(kind==='girl'?.1:.55);return to}
    if(kind==='girl')return bonnet;
    before(p,h==='red'?.55:.12,-1.5,to);to.h=PI/2+.4;return to
  }
  // With the girl all is high up: one cat looks on from grandpa's arms, a second one from the warm bonnet.
  const lap=(h,run)=>cat(h)&&h!==run.who&&kind==='girl'?h==='red'&&g.in('cat')?'bonnet':'arms':'';
  function move(h,dt,k,run){
    const b=g.body(h),up=lap(h,run);
    if(up==='arms'){arms.move(h,dt);return}
    if(up){const y=g.car.bonnet(-.52,1.55);if((b.y||0)>.3){if(g.spring(b,Object.assign(aloft,bonnet,{y}),dt,.45))g.lift(b,y);return}
      if(g.stand(b,reached,2.5,dt))g.spring(b,Object.assign(aloft,bonnet,{y}),dt,.45);return}
    g.stand(b,mark(h,run),h===run.who?2.42:2.5,dt)
  }
  const aloft={x:0,y:0,z:0,h:0},reached=spot(-.62,2.48,-PI/2);

  // ---- Her two hands. `u` 0 behind the back, 1 out in front, on the way round the hips.
  const place=(s,u,out)=>{const v=1-u;out[0]=s*(v*v*.07+2*u*v*.40+u*u*.215);out[1]=v*v*.82+2*u*v*(H.y*.5+.42)+u*u*H.y;out[2]=v*v*-.23+2*u*v*.10+u*u*.51;return out},at=[0,0,0];
  function hand(s,x,y,z,grip,open=0){
    const l=s>0?'l':'r';g.hand(gran,l,x,y,z,1);gran.p.grip[l]=grip;
    if(open>.02)g.palm(gran,l,-s*.10*open,mix(-.6,1,open),.25);
    const a=before(gran,z,x,F[s]);a.y=y
  }
  const bring=(s,u,grip=1)=>{place(s,smooth(u),at);hand(s,at[0],at[1],at[2],grip)};
  const behind=()=>{bring(1,0,.7);bring(-1,0,.7)};
  // The fist one has touched comes to meet him.
  const meet=(s,k)=>{place(s,1,at);const d=kind==='girl'?s>0?.215:.33:kind==='dog'?s>0?.16:.20:s>0?.13:.17;at[0]=mix(at[0],-d,k);at[2]-=.02*k;return at};

  const cue=(run,dt,t)=>run.t>=t&&run.t-dt<t,who=run=>g.body(run.who);
  const from=b=>({x:b.x,y:kindTall(b),z:b.z}),kindTall=b=>b===g.walk.girl?1.1:b===g.walk.dog?.5:.4;
  function tick(dt,run){
    const s=run.stage,t=run.t,me=who(run),f=g.fun(run.who);clear();hop=max(0,hop-dt*2.2);squeak=max(0,squeak-dt*1.6);
    H=size[kind];for(const b of both){const q=b.p;q.wonder=q.shh=q.search=q.slap=q.swift=0;q.smile=.35}
    const here=g.to(gran,s===6?hugged:home.gran,1.45),there=g.to(gramps,s===5&&kind!=='girl'&&run.t>2.2?aside:crossed(run)?beside:home.gramps,1.75);
    // Whose glasses are in her fist is seen when it opens, and not a moment earlier.
    if(gramps.wears===1&&(s===1?run.v[0]===3:s===2?!run.v[0]&&run.v[1]===3:s===3&&run.v[1]===2&&run.v[2]===1&&t<1.72)){gramps.p.glasses=0;gramps.p.swift=1}
    for(const h of heroes)if(g.in(h)){const u=lap(h,run),d=u==='arms'?1-arms.up(g.body(h)):gap(g.body(h),mark(h,run));near[h]+=((d<.3?1:0)-near[h])*ease(dt,6)}else near[h]=0;
    // Whose hero has gone far away does not want it any more.
    if(g.mine()&&s>1&&gap(me,gran)>4.5){if((lost+=dt)>.8){g.end();return}}else lost=0;
    const low=s===1?go(near[run.who],.3,.9)*.7:s===6?0:1;
    gran.p.crouch=H.crouch*low;gran.p.bend=H.bend*low;gran.p.smile=.8;g.glance(gran,me,.62);gran.p.nod=kind==='girl'?.12:.25;
    g.glance(gramps,gran,.9);gramps.p.smile=.7;gramps.p.laugh=.15;
    if(s===1)hides(dt,run,me,f,here);
    else if(s===2)fists(dt,run,me,f);
    else if(s===3)opens(dt,run,me,f);
    else if(s===4)eats(dt,run,me,f);
    else if(s===5)metoo(dt,run,me,f);
    else empty(dt,run,me,f);
    guests(dt,run)
  }
  // What falls out of a mouth that crunches: `t` the time since the bite.
  function crumble(h,t){if(!(t>0&&t<.55))return;const q=show('crumbs',1-.5*go(t,.35,.55),h,h==='gramps'?'mouth':'nose',-.03-1.1*t*t);q.sx=q.sz=1+3*t}
  // Down to a small one he comes a step nearer, or she would stand before him.
  const aside=before({x:home.gran.x,z:home.gran.z,heading:home.gran.h},-.22,-.62,{h:1.75});
  const hugged=Object.assign({},home.gran,{h:.55});

  // Eyes and nose of the hero go to a place: `k` how much.
  function eye(f,b,q,k,lift=0){
    const a=turn(b.heading,toward(b,q)),y=kindTall(b);f.hy+=max(-1.1,min(1.1,a))*k;f.hx+=max(-.5,min(.55,(y-q.y)*(kind==='girl'?.9:.7)-lift))*k
  }
  // He can hardly wait. The girl on tiptoe with both hands at her chin, the small ones sit and tremble.
  function eager(f,t,k=1){
    const bob=abs(sin(t*6.2));
    if(kind==='girl'){f.laugh=.35*k;f.wide=.35;f.squash=(.22*bob-.08)*k;f.right=f.left=.95*k;f.rx=-.035;f.lx=.035;f.ry=f.ly=.95+.012*bob;f.rz=f.lz=.16;f.hx=-.05}
    else{f.sit=1;f.wag=1;f.wide=.45;f.squash=.10*bob*k;f.hz=.10*sin(t*2.6);if(kind==='dog'){f.mouth=.35;f.tongue=.4}else f.neck=.3}
  }

  // ---- 1. Behind her back something rustles, and she looks at the sky as if nothing were there.
  function hides(dt,run,me,f,here){
    const t=run.t,k=here?1:0;if(k)hid+=dt;
    const w=go(hid,0,.35),sly=go(hid,.25,.6);
    if(gran.u<1)gran.p.wave=hold(t,.02,.9,.1);
    if(w>.02){place(1,0,at);const j=.02*sin(t*14)*sly;g.hand(gran,'l',at[0]+j,at[1]+.03*sin(t*9),at[2],w);g.hand(gran,'r',-at[0]+j,at[1]-.03*sin(t*9),at[2],w);gran.p.grip.l=gran.p.grip.r=.7*w}
    gran.p.lean=.22*sin(t*5)*sly;gran.p.look+=.45*sly*sin(t*1.7);gran.p.nod-=.35*sly;gran.p.smile=1;gran.p.laugh=.25*(1-sly);
    // Grandpa would like to know as well.
    gramps.p.lean=.35*sly;gramps.p.bend=.25*sly;gramps.p.wonder=.5*sly;
    if(cue(run,dt,.1))g.emit('giggle',{...from(me),h:run.who});
    if(hid>=.1&&hid-dt<.1&&k)g.emit('hide',{x:gran.x,y:1.2,z:gran.z});if(hid>=.35&&hid-dt<.35&&k)g.emit('rustle',{x:gran.x,y:.8,z:gran.z});
    eager(f,t);eye(f,me,face(gran),.6*near[run.who]);
    if(g.mine()&&(hid>1.0&&near[run.who]>.7&&heroes.every(h=>!g.in(h)||h===run.who||near[h]>.5||t>4.5)||t>9))g.next(2,0,run.v[0]||0)
  }

  // ---- 2. Two fists. Which one would you like? His eyes go from one to the other.
  const eyeing=t=>t<.7?0:sin((t-.7)*2.3)>=0?-1:1,soft=t=>t<.7?0:max(-1,min(1,-1.9*sin((t-.7)*2.3)));
  function fists(dt,run,me,f){
    const t=run.t,spent=run.v[0]||0,wait=go(t,3,4.5),out=go(t,.05,spent?.4:.55);
    for(const s of [1,-1]){
      if(s===spent){place(s,0,at);hand(s,at[0],at[1],at[2],.7);continue}
      place(s,out,at);
      // They weigh something up and down. The longer it takes the less they can keep still.
      const up=spent?.012*sin(t*31)+.025*abs(sin(t*7)):.026*sin(t*3.4)*s+(.012*sin(t*29+s)+.02*max(0,sin(t*6+s)))*wait;
      if(spent&&out>.9)at[0]*=.55;hand(s,at[0],at[1]+(up+.05*hop)*out,at[2],1)
    }
    if(cue(run,dt,.12))g.emit('swish',{x:gran.x,y:1,z:gran.z});
    if(spent&&(cue(run,dt,.75)||cue(run,dt,1.0)||cue(run,dt,1.25)))g.emit('knock',{x:F[-spent].x,y:F[-spent].y,z:F[-spent].z});
    const look=spent?-spent:soft(t),a=F[1],b=F[-1],m=mid;m.x=mix(b.x,a.x,(look+1)/2);m.z=mix(b.z,a.z,(look+1)/2);m.y=(a.y+b.y)/2;if(spent){const q=F[-spent];m.x=q.x;m.y=q.y;m.z=q.z}
    // She looks from him to her hand and back again, one eyebrow higher than the other.
    gran.p.wonder=.35+.3*sin(t*2);gran.p.wink=bump(t,1.5,2.0)+bump(t%6,4.4,4.9);gran.p.smile=1;gran.p.look+=.22*sin(t*1.3);gran.p.lean=.10*sin(t*1.7);gran.p.laugh=.3*hop;
    gramps.p.lean=.3;gramps.p.bend=.2;g.glance(gramps,m,.8);
    if(kind==='girl'){
      // Her hands have to hold each other, or they would go there by themselves.
      f.wide=.6;f.laugh=.15+.4*hop;f.squash=.08*sin(t*5);f.hz=-.10*look;f.right=f.left=.95;f.rx=-.03;f.lx=.03;f.ry=f.ly=.955+.008*sin(t*5);f.rz=f.lz=.155
    }else{
      f.sit=1;f.wag=1;f.wide=.6;f.hz=-.12*look;f.squash=.06*sin(t*8);f.neck=.25;
      if(kind==='dog'){f.mouth=.3;f.tongue=.35;f.paw=.8*go(t,2.2,2.6)*(1-go(t%5,4.4,4.8));if(f.paw>.02){f.px=.05;f.py=.20+.03*sin(t*7);f.pz=.33}}
      else if(t>1.6){f.paw=.7*(.5+.5*sin(t*4));f.px=.03;f.py=.24;f.pz=.26}
    }
    eye(f,me,m,1);
    // A thumb that does nothing: his own hand has decided.
    if(g.mine()&&t>(spent?2.4:6))choose(spent?-spent:eyeing(t)||1)
  }
  const mid={x:0,y:0,z:0};
  const cheeks=[-.03,.955,.155],shows=[-.17,.79,.28],chest=[-.08,.82,.20],bare=[-.10,.88,.29];
  // The joke for the next time is thought of while nobody plays: often there is one, the first time always,
  // and never the same twice running. His glasses only as long as he has them.
  const plan={};
  function joke(h){
    if(eaten[h]>=plenty)return 0;
    if(plan[h]===undefined){let j=0;if(!done[h])j=joked.last===1?2:1;else if(g.random()<.55){j=1+(g.random()*3|0);if(j===joked.last)j=j%3+1}plan[h]=j}
    return plan[h]===3&&gramps.wears!==1?joked.last===1?2:1:plan[h]
  }
  function choose(side){
    const run=g.run;if(!run||run.stage!==2||run.t<.3||side===run.v[0])return;
    if(!g.mine()){g.tell(1,side);return}
    const n=eaten[run.who]||0;
    if(n>=plenty){g.next(3,side,0,2);return}
    if(!run.v[0]&&run.v[1]>0){g.next(3,side,run.v[1]-1,1);return}
    const list=kind==='girl'?['cockerel','toffee',g.winter?'mandarin':'strawberry']:[kind==='dog'?'bone':'fish'];
    g.next(3,side,sweets.indexOf(list[n%list.length]),0)
  }

  // ---- 3. His finger on her fist, a real one, and it opens like a flower.
  function opens(dt,run,me,f){
    const t=run.t,s=run.v[0]>=0?1:-1,name=sweets[run.v[1]]||'duck',what=run.v[2]||0,l=s>0?'l':'r';
    const press=go(t,.05,.28),go1=go(t,.46,.84),shutting=what===1?go(t,LAUGH-.75,LAUGH-.4):0,open=go1*(1-shutting),w=go(t,.0,.26);
    // The other fist waits for its turn, and behind her back goes the one that is done with.
    place(-s,s>0?1-.62*w:1,at);hand(-s,at[0],at[1]+.008*sin(t*3),at[2],1);
    meet(s,w);const dip=-.035*bump(t,.26,.44)+.03*go1;
    if(shutting>.98){const k=1-go(t,LAUGH-.4,LAUGH);place(s,smooth(k),at)}
    let hy=0,hold1=0;
    if(what===1&&name==='button'){
      // As big as her eye: she looks through one of the holes.
      hold1=hold(t,1.35,LAUGH-.8,.3,.25)
    }
    if(hold1>.02){g.hand(gran,l,at[0],at[1]+dip,at[2],1);g.touch('gran',l,'gran','face',hold1,s*.05,-.125,.075);gran.p.grip[l]=.35;gran.p.look=mix(gran.p.look,.34,hold1);gran.p.nod*=1-hold1;gran.p.bend*=1-.5*hold1}
    else hand(s,at[0],at[1]+dip,at[2]+hy,1-open*(name==='cockerel'?.12:1),name==='cockerel'?0:open);
    // A stick is held and not laid down: the fist stays shut and turns its thumb up.
    if(name==='cockerel'&&go1>.02)g.palm(gran,l,-s,mix(-.6,.05,go1),-.1);
    const q=F[s];q.y=at[1]+dip;
    if(cue(run,dt,.27))g.emit('knock',q);if(cue(run,dt,.52)&&what<2)g.emit(what?'joke':'open',{x:q.x,y:q.y+.1,z:q.z,thing:name});
    if(what<2){
      const u=(t-.54)/.42,k=u<=0?0:u<1?smooth(u)*(1+.32*sin(PI*u)):1,i=show(name,k*(1-go(t,LAUGH-.72,LAUGH-.45)*(what===1?1:0)),'gran',l,lifted(name)+.07*bump(t,.55,1.0));
      if(name==='duck'){
        const q1=max(bump(t,1.25,1.55),bump(t,1.85,2.15),squeak);i.sy=1-.28*q1;i.sx=i.sz=1+.14*q1;i.y=.018+.035*max(0,sin(q1*PI))*q1;i.yaw=PI/2-.45+.5*sin(t*2.2);i.roll=.16*sin(t*8)*go(t,.9,1.1);
        if(what===1&&(cue(run,dt,1.27)||cue(run,dt,1.87)))g.emit('duck',q)
      }else if(name==='cockerel')stand(i,shown.stick,PI-.2+.35*sin(t*2.4),.10*sin(t*3.1)*go1,mix(.02,LOW,smooth(u))+.05*bump(t,.55,1.0));
      else if(name==='button'){i.yaw=PI/2-.1;i.pitch=-.35*(1-hold1);i.roll=.5*sin(t*2.2)*(1-hold1)}
      else if(name==='specs'){i.yaw=PI/2-.15;i.pitch=.1}
      else{i.yaw=PI/2-.2+.35*sin(t*2.4);if(name==='toffee')i.roll=.12*sin(t*5);if(name==='bone')i.roll=.25+.1*sin(t*5);if(name==='fish')i.roll=.10*sin(t*9)}
    }
    // Everybody looks, and then everybody laughs.
    const oh=hold(t,.55,1.15,.08,.3),ha=what===1?hold(t,1.15,LAUGH-.3,.3,.4):0;
    gran.p.wonder=max(oh,.4*(1-press));gran.p.eyes=1+.5*oh*(what===1?1:.3);gran.p.look=what===1||what===2?mix(gran.p.look,turn(gran.heading,toward(gran,q)),.5*oh):gran.p.look;gran.p.nod+=.2*oh;gran.p.laugh=max(ha,what===0?.5*go1:0);
    gramps.p.wonder=oh;gramps.p.laugh=.9*ha;g.glance(gramps,q,1);gramps.p.bend=.25;
    if(what===1&&cue(run,dt,1.2))g.emit('laugh',{x:gran.x,y:1.3,z:gran.z});if(what===1&&cue(run,dt,1.35))g.emit('giggle',{...from(me),h:run.who});
    if(what===1&&name==='specs'){
      // Where have they … He feels for them on his own nose, and takes them out of her palm.
      const nose=hold(t,.85,1.4,.2,.2),take=hold(t,1.45,2.05,.25,.2);gramps.p.eyes=t<2.1?.45+.9*oh:1;gramps.p.laugh=.8*go(t,2,2.3);
      if(nose>.02&&nose>=take)g.touch('gramps','r','gramps','face',nose,-.03,.0,.04);else if(take>.02)g.touch('gramps','r','gran','hand',take,0,.04,0,s);
      const mineNow=t>=1.72;if(mineNow)shown.specs.k=0;if(gramps.wears===1)gramps.p.glasses=mineNow?t<2.0?4:1:0;if(cue(run,dt,1.72))g.emit('ho',{x:gramps.x,y:1.4,z:gramps.z})
    }
    // The hand of the girl, the nose of the dog, the paw of the cat.
    const tap=hold(t,.02,.72,.26,.26);
    if(kind==='girl'){
      f.wide=max(.5*(1-go1),oh)*(1-ha);f.laugh=max(.95*ha,what===0?.55*go(t,.8,1.1):.1);f.left=.95;f.lx=.03;f.ly=.955;f.lz=.155;f.squash=.14*ha*sin(t*12)-.12*oh;
      from0(...cheeks);then(local(me,q,.05),line(t,.02,.30));then(cheeks,line(t,.50,.80));holdOut(f,'r')
    }else{
      f.sit=1;f.wag=1;f.wide=.6*max(oh,1-go1);f.neck=.2;
      if(kind==='dog'){if(tap>.02)g.touch('dog','aim','gran','hand',tap,0,.01,0,s);f.mouth=.2+.6*ha;f.tongue=.5*ha;f.hz+=.35*oh;f.squash=.15*ha*sin(t*11);if(what===1&&cue(run,dt,1.4))g.emit('yip',from(me))}
      else{if(tap>.02)g.touch(run.who,'paw','gran','hand',tap,0,.045,0,s);f.puff=.5*oh*(what===1?1:0);f.hz+=.3*oh;f.back=0;f.shut=.7*ha}
      // The nose goes nearer to it, and comes back when it moves.
      if(what===1)f.neck+=.4*hold(t,.7,1.25,.2,.08)-.5*hold(t,1.27,1.7,.06,.3)
    }
    eye(f,me,q,1-tap*(kind==='dog'?1:0));
    if(what===1&&t>=LAUGH-.02&&g.mine())g.next(2,s,0);else if(what===0&&t>=OPEN&&g.mine())g.next(4,s,run.v[1]);else if(what===2&&t>=1.0&&g.mine())g.next(6,s)
  }
  // A cockerel and its stick are one thing. `h`: where the one looks who holds it; `tilt` 0 upright … PI/2 level, its top
  // towards his face; `low` metres from the middle of the fist to where the sweet begins. The stick may be longer in
  // the picture than the cockerel: that goes into a mouth.
  const same=['a','la','b','lb','u','arc','x','y','z','yaw','pitch','roll'],LOW=.10,TOP=.144;
  function stand(i,rod,h,tilt,low){
    i.yaw=h-PI/2;i.roll=tilt;i.pitch=0;i.x=-sin(h)*sin(tilt)*low;i.y=cos(tilt)*low;i.z=-cos(h)*sin(tilt)*low;
    if(rod){for(const n of same)rod[n]=i[n];rod.k=i.k;rod.sx=rod.sy=rod.sz=1}
  }
  // How high above the middle of a palm it lies.
  const lifted=name=>({toffee:.034,mandarin:.048,strawberry:.060,bone:.030,fish:.034,button:.072,specs:.050,duck:.020}[name]||.028);

  // ---- 4. From palm to palm, before the eyes, into the mouth.
  function eats(dt,run,me,f){
    const t=run.t,s=run.v[0]>=0?1:-1,name=sweets[run.v[1]]||'toffee',l=s>0?'l':'r',L=EAT[kind],left=rest[name];
    meet(s,1);const q=F[s],empty1=go(t,.7,1.2);place(-s,1-.9*go(t,.2,.9),at);const ox=at[0],oy=at[1],oz=at[2];
    hand(-s,ox,oy,oz,.8);meet(s,1);
    gran.p.laugh=.45+.25*sin(t*2);gran.p.smile=1;gran.p.wonder=.4*bump(t,.6,1.5);gramps.p.lean=.35;gramps.p.bend=.28;gramps.p.eyes=1+.35*hold(t,.8,3.4,.3);g.glance(gramps,me,1);gramps.p.laugh=0;gramps.p.smile=.2;
    if(kind==='girl')tastes(dt,run,me,f,q,s,l,name,left,L);
    else if(kind==='dog'){
      // Out of the palm so softly that one feels only the nose. Then it crunches in the whole car park.
      const take=hold(t,.0,.62,.25,.2),chew=hold(t,.75,2.2,.12,.3),lick=hold(t,2.2,3.2,.25,.2),beat=abs(sin(t*9.5));
      // She holds it right under his nose for that: a short tongue goes round in the palm.
      hand(s,at[0]-.13*lick,at[1]+.01+.02*lick,at[2]+.03*lick,0,1);f.sit=1;f.wag=1;
      if(take>.02&&t<1)g.touch('dog','aim','gran','hand',take,0,.03,0,s);else if(lick>.02){f.tongue=.55;f.mouth=.45;f.lap=sin(t*13);f.neck=.45*lick;f.hx+=.16*lick;g.touch('dog','aim','gran','hand',lick,.02*sin(t*5),.045,0,s)}
      const i=show('bone',1-go(t,.95,2.0),'gran',l,.022);pass(i,'dog','nose',go(t,.38,.55),.0);if(t>.55){i.y=-.045;i.sx=1-.5*go(t,.95,1.8)}i.yaw=t<.5?PI/2-.2:me.heading;i.roll=.12*sin(t*18)*chew;
      f.mouth=max(f.mouth,.55*bump(t,.2,.5),chew*(.12+.35*beat));f.hx-=.30*chew;f.hz+=.22*chew*sin(t*6);f.shut=max(.75*chew,.6*lick);f.puff=.2*chew;
      for(const c of [.85,1.2,1.55,1.9]){crumble('dog',t-c);if(cue(run,dt,c))g.emit('crunch',{x:me.x,y:.42,z:me.z,big:true})}if(cue(run,dt,2.3)||cue(run,dt,2.75))g.emit('lick',from(me));if(cue(run,dt,2.45))g.emit('love',{x:gran.x,y:1.3,z:gran.z});
      gran.p.laugh=max(gran.p.laugh,lick);gran.p.eyes=1-.9*lick
    }else{
      const take=hold(t,.0,.62,.25,.2),proud=hold(t,.75,1.45,.2,.2),gulp=go(t,1.5,2.05),wash=hold(t,2.15,3.2,.2,.3);
      hand(s,at[0],at[1]+.01,at[2],0,1);f.sit=1;f.wag=.8;
      if(take>.02&&t<1)g.touch(run.who,'aim','gran','hand',take,0,.03,0,s);
      // Across the mouth like a moustache: everybody has to see it. Then the tail goes in as well.
      const i=show('fish',1-go(t,1.95,2.1),'gran',l,.024);pass(i,run.who,'nose',go(t,.38,.55),0);if(t>.55){i.y=-.035;i.sx=1-.55*gulp}i.yaw=t<.5?PI/2-.2:me.heading+.25*gulp;i.roll=.10*sin(t*20)*(1-gulp);
      f.mouth=max(.6*bump(t,.2,.5),.45*bump(t,1.4,2.05));f.hx-=.42*proud+.25*bump(t,1.4,2.0);f.neck=.45*proud;f.shut=max(.55*proud,.9*wash);f.tongue=.9*wash;f.lap=sin(t*9)*wash;f.puff=.25*proud;f.hz+=.15*wash*sin(t*3);
      if(cue(run,dt,.7))g.emit('mew',{...from(me),h:run.who});if(cue(run,dt,1.55))g.emit('gulp',from(me));if(cue(run,dt,2.3)||cue(run,dt,2.8))g.emit('lick',from(me));if(cue(run,dt,2.4)){g.emit('purr',from(me));g.emit('love',{x:me.x,y:.7,z:me.z})}
      gran.p.laugh=max(gran.p.laugh,.8*wash)
    }
    if(t>2&&!said.eaten){said.eaten=true;done[run.who]=true;if(run.who===g.me())eaten[run.who]=(eaten[run.who]||0)+1}
    if(t>=L&&g.mine())g.next(5,s,run.v[1])
  }

  // Everything is measured in the last picture: her fist goes to the stick, the sweet to her lips.
  const seen=(limb,who,part,n,rough)=>{g.touch('girl',limb,who,part,1,0,0,0,n);return g.found('girl',limb)||rough},lipAt={x:0,y:0,z:0},goal={x:0,y:0,z:0};
  const off=(q,x,y,z)=>{goal.x=q.x+x;goal.y=q.y+y;goal.z=q.z+z;return goal};
  function tastes(dt,run,me,f,q,s,l,name,left,L){
    const t=run.t,stick=name==='cockerel',wrapped=name==='toffee'||name==='mandarin',lookAt=go(t,.72,1.0)*(1-go(t,1.45,1.75)),chew=hold(t,1.98,L-.1,.12,.4),peel=wrapped?hold(t,1.0,1.62,.18,.2):0;
    before(me,.12,0,lipAt);lipAt.y=1.1;const palm=seen('deals','gran','hand',s,q),lip=seen('eats','girl','mouth',1,lipAt);
    eye(f,me,face(gran),(1-lookAt)*(.4*(1-chew)+.2));f.hx+=.12*lookAt;f.hy-=.18*lookAt;f.hz+=.10*lookAt*sin(t*4);
    const h=me.heading+.8*f.hy,fx=sin(h),fz=cos(h);let i;
    // Her palm stays there: whatever is left goes back into it, and from there into her pocket.
    const pocket=left?hold(t,3.95,L+.4,.3):0,shut=stick?.9*(1-go(t,.40,.56)):0;hand(s,at[0],at[1]+.02,at[2],shut,1-shut);if(shut>.4)g.palm(gran,l,-s,.05,-.1);
    if(pocket>.02){g.touch('gran',l,'gran','pocket',pocket,0,.02,.02,s);gran.p.grip[l]=pocket}
    if(stick){
      // First she has to look at it. Then in with it: a little of the red looks out as long as she sucks, and then out comes
      // the bare stick.
      const low=.05,suck=hold(t,1.98,3.2,.1,.05),tilt=mix(mix(mix(.10+.06*sin(t*5)*lookAt,1.18,go(t,1.40,1.72)),.15,go(t,3.2,3.42)),PI/2,go(t,3.46,3.74))+.10*sin(t*5.2)*suck;
      const ux=-fx*sin(tilt),uy=cos(tilt),uz=-fz*sin(tilt),d=TOP*(1-go(t,1.74,1.95)),out=low+d;
      from0(...cheeks);then(local(me,off(palm,0,LOW-low,0)),line(t,.02,.34));then(shows,line(t,.52,.92));then(local(me,off(lip,-ux*out,-uy*out,-uz*out)),line(t,1.40,1.74));then(chest,line(t,2.15,2.5));
      then(local(me,off(lip,-ux*low,-uy*low,-uz*low)),line(t,2.88,3.14));then(bare,line(t,3.2,3.42));then(local(me,off(palm,0,.055,0)),line(t,3.48,3.76));then(chest,line(t,3.92,4.25));holdOut(f,'r');
      f.fist=max(hold(t,.24,2.25,.1,.2),hold(t,3.0,3.95,.12,.12));
      const u=line(t,.36,.48);i=show(name,t<1.95?1:0,'gran',l);stand(i,null,mix(PI-.2,h,go(t,.4,.7)),tilt,mix(LOW,low,smooth(u)));if(t<.48)pass(i,'girl','r',u,0);else{i.a='girl';i.la='r'}
      // It goes in as far as it is gone: its top stays at her lips.
      if(d<TOP){i.sy=max(.02,d/TOP);i.sx=.3+.7*d/TOP;i.sz=.6+.4*d/TOP}
      const r=show('stick',1-go(t,4.12,4.4),'girl','r');if(t<1.95){for(const n of same)r[n]=i[n]}
      else if(t<3.2){r.la='mouth';stand(r,null,h,tilt,-.022)}
      else{const w=line(t,3.70,3.84);stand(r,null,h,tilt,mix(low,.048,smooth(w)));r.y+=.012*w;if(t<3.84)pass(r,'gran',l,w,.01);else{r.a='gran';r.la=l}}
      if(cue(run,dt,2.15)||cue(run,dt,2.7))g.emit('gulp',from(me));
      f.hz+=.08*suck*sin(t*2.6);f.mouth=max(hold(t,1.50,2.0,.2,.06),.35*bump(t,3.12,3.36))
    }else{
      from0(...cheeks);then(local(me,off(palm,0,.045,0)),line(t,.02,.36));then(shows,line(t,.58,.98));then(local(me,off(lip,fx*.052,-.028,fz*.052)),line(t,1.45,1.78));then(chest,line(t,2.1,2.45));
      if(left)then(local(me,off(palm,0,.05,0)),line(t,3.1,3.42));if(left)then(cheeks,line(t,3.62,3.95));holdOut(f,'r');
      f.offer=hold(t,.42,1.55,.2,.2)+(left?hold(t,2.1,3.5,.3,.2):0);f.fist=.8*hold(t,1.45,2.2,.2,.2);
      const c=wrapped&&t>=1.35?name==='mandarin'?'slice':'drop':name,w=go(t,1.45,1.78);i=show(c,1-go(t,1.86,1.96),'gran',l,lifted(name));pass(i,'girl','r',line(t,.40,.60),.03);i.yaw=PI/2-.2+.3*sin(t*2.4);
      if(t>.62){i.a='girl';i.la='r';i.b=null;i.u=0;i.x=-fx*.034*w;i.z=-fz*.034*w;i.y=mix(lifted(c),.018,w);if(t>1.78)pass(i,'girl','mouth',line(t,1.78,1.92),0)}
      if(left){
        const m=wrapped?go(t,1.32,1.5):go(t,1.9,2.0),b=wrapped?'l':'r',r=show(left,m*(1-go(t,4.12,4.4)),'girl',t<2.4?b:'r',lifted(left));
        if(t>=2.4&&b==='l'){r.a='girl';r.la='l';pass(r,'girl','r',go(t,2.4,2.75),.02)}
        if(t>3.2){r.a='girl';r.la='r';pass(r,'gran',l,go(t,3.42,3.62),.02)}
      }
      f.mouth=hold(t,1.55,1.94,.2,.06)
    }
    from0(.03,.955,.155);if(peel>.02)then([-.10,.90,.29],peel);then([.05,.84,.19],chew);holdOut(f,'l');
    f.wide=.95*hold(t,.45,1.15,.15,.3);f.laugh=.6*hold(t,1.0,1.5,.2);
    // One cheek on the side of the lens, for a moment the other one, and never both. On a stick she takes her time.
    const over=go(t,2.75,2.9)-go(t,3.3,3.45),beat=abs(sin((t-2)*(stick&&t<3.2?3.4:7.4)));f.cheek=chew*(2*over-1)*(1-.45*over)*(.74+.26*beat);
    f.shut=.92*hold(t,2.35,L-.9,.25,.3);f.hz+=.06*chew*sin(t*3.7);f.hx-=.06*chew*beat;f.squash=.05*chew*sin(t*7.4);if(!stick||t>3.4)f.mouth+=.10*chew*(1-beat);
    if(cue(run,dt,.55))g.emit('wow',from(me));if(wrapped&&cue(run,dt,1.1))g.emit('paper',q);
    for(const c of stick?[3.45,3.8,4.15]:[2.05,2.5,2.95,3.4,3.85])if(cue(run,dt,c))g.emit('crunch',{...from(me),big:stick&&c<3.5});
    if(cue(run,dt,2.6))g.emit('yum',{x:me.x,y:1.35,z:me.z});if(pocket&&cue(run,dt,4.05))g.emit('rustle',{x:gran.x,y:.8,z:gran.z})
  }

  // ---- 5. «А мне?»
  function metoo(dt,run,me,f){
    const t=run.t,s=run.v[0]>=0?1:-1,name=sweets[run.v[1]]||'toffee',L=MORE[kind],q=gramps.p,p=gran.p,small=kind!=='girl';
    const beg=hold(t,.05,small?1.75:1.65,.3),drop=go(t,1.05,1.3);
    // His big palm between them, and eyes like Lili's.
    q.bend=.30+.34*beg;q.lean=.25*beg;q.eyes=1+.55*hold(t,.1,1.3,.15);q.smile=.9;q.wonder=.4*hold(t,.1,1.1,.2);g.glance(gramps,gran,1);
    if(beg>.02){g.hand(gramps,'r',-.11,small?.96:1.04,.47,beg);g.palm(gramps,'r',.1,1,.15)}
    if(cue(run,dt,.12))g.emit('me',{x:gramps.x,y:1.5,z:gramps.z});
    // She looks at him, at the sky, and of course she has one for him.
    const sigh=hold(t,.35,.95,.2);g.glance(gran,gramps,hold(t,.15,small?4.2:1.9,.2));p.nod-=.40*sigh;p.eyes=1+.2*sigh;p.wonder=.6*sigh;p.laugh=.35+.4*hold(t,1.2,2.2,.3);p.crouch*=1-.7*go(t,.1,.6);p.bend*=1-.6*go(t,.1,.6);
    const give=hold(t,.75,1.45,.3,.25);
    if(give>.02)g.touch('gran','r','gramps','hand',give,.0,.07,0,-1);
    const i=show(name,go(t,.55,.8),'gran','r',lifted(name)*.4),stick=name==='cockerel'&&!small;if(stick){p.grip.r=t<1.25?.85:p.grip.r;q.grip.r=.9*go(t,1.0,1.2)*(1-go(t,2.1,2.3))}else if(t>1.3)i.y=lifted(name);
    if(!stick)pass(i,'gramps','r',drop,.03);
    if(small)gives(dt,run,me,f,i);
    else{
      // Into the moustache with it, and his eyes are shut.
      const up=hold(t,1.5,2.0,.25,.3),chew=hold(t,1.95,L-.25,.15,.4);
      if(stick){
        // Four bites, and every one is seen: it comes from the side, flat to the lens. The stick stays in his fist.
        const bites=.30*go(t,2.05,2.17)+.26*go(t,2.55,2.67)+.24*go(t,3.15,3.27)+.2*go(t,3.75,3.87),near1=hold(t,1.45,4.15,.3,.35),
          tilt=mix(.12,-1.12,near1),d=TOP*(1-bites),low=mix(LOW,.055,drop),out=low+d+.03*near1*(1-near2(t,2.1)-near2(t,2.6)-near2(t,3.2)-near2(t,3.8))*go(t,1.9,2);
        if(near1>.02)g.touch('gramps','r','gramps','moustache',near1,sin(tilt)*out,-.030-cos(tilt)*out,.030);q.grip.r=.9*go(t,1.0,1.2)*(1-go(t,4.3,4.5));
        stand(i,shown.stick,PI-.2,tilt,low);if(t<1.3)pass(i,'gramps','r',drop,0);else{i.a='gramps';i.la='r'}i.sy=max(.02,d/TOP);i.sx=.45+.55*d/TOP;i.k*=1-go(t,3.8,3.88);
        for(const n of ['a','la','b','lb','u'])shown.stick[n]=i[n];shown.stick.k=BIG*go(t,.55,.8)*(1-go(t,4.2,4.4))
      }else{
        if(up>.02)g.touch('gramps','r','gramps','moustache',up,-.01,-.055,.05);
        i.a='gran';if(t>1.75){i.a='gramps';i.la='r';pass(i,'gramps','mouth',go(t,1.75,1.92),0)}i.k*=1-go(t,1.88,1.98)
      }
      q.chew=chew;q.eyes=t>1.9?1-.98*hold(t,2.0,4.75,.2,.3):q.eyes;q.bend=mix(q.bend,.05,go(t,1.7,2.2));q.nod=-.10*chew+.13*sin(t*6.4)*chew;q.lean=mix(q.lean,.30*sin(t*3.2),chew);if(t>2)g.glance(gramps,me,.3);
      for(const c of [2.1,2.6,3.2,3.8])if(cue(run,dt,c))g.emit('crunch',{x:gramps.x,y:1.4,z:gramps.z});
      // Now quick, he does not look: one more, for later.
      const secret=hold(t,2.3,3.08,.3,.22),shh=hold(t,3.22,4.75,.25,.3),lens=hold(t,3.85,4.9,.3);g.glance(gran,t<2.2?gramps:me,t<2.2?.8:.75);p.look=mix(p.look,.42,lens);
      if(secret>.02){const b=before(me,.13,-.10,pocket);b.y=.72;g.touch('gran','r',pocket,'',secret);p.bend=.34*secret;const j=t>2.2?show(stick?'toffee':name,go(t,2.2,2.35)*(1-go(t,2.80,2.95))*.92,'gran','r',.01):null;if(j){j.b=null;j.u=0}}
      if(t>2.0&&t<2.25&&!stick)i.k=0;
      p.shh=shh;p.wink=hold(t,4.1,4.5,.08);p.laugh*=1-shh;p.lean=.15*shh;p.nod=.18*shh;p.eyes=1+.25*shh*(t<4.0?1:0);
      if(cue(run,dt,2.75))g.emit('rustle',{x:me.x,y:.7,z:me.z});if(cue(run,dt,3.3))g.emit('hush',{x:gran.x,y:1.3,z:gran.z});if(cue(run,dt,4.2))g.emit('giggle',{...from(me),h:run.who});if(cue(run,dt,4.8))g.emit('love',{x:gran.x,y:1.45,z:gran.z});
      const oh=hold(t,2.6,3.3,.15,.3),hush=hold(t,3.6,4.8,.25,.3);f.wide=.8*oh;f.laugh=max(.5*hold(t,.3,2,.3),.75*go(t,4.1,4.5));f.cheek=-.6*(1-go(t,2.2,2.8));
      // She has understood: both hands on her mouth, and the shoulders shake.
      if(hush>.02){from0(-.10,.72,.14);then([-.02,1.055,.165],hush);holdOut(f,'r');f.right=hush;from0(.10,.72,.14);then([.03,1.035,.155],hush);holdOut(f,'l');f.left=hush}f.squash=-.10*hush*abs(sin(t*9));
      eye(f,me,t<2.3?face(gramps):face(gran),.8*(1-.4*hush));
      p.laugh=max(p.laugh,go(t,4.5,4.9));q.laugh=.5*go(t,4.9,5.2)
    }
    if(t>=L&&g.mine())g.end()
  }
  const near2=(t,c)=>bump(t,c-.17,c+.17),pocket={x:0,y:0,z:0},top={x:0,y:0,z:0},face=b=>{const l=1-.32*b.p.crouch-.15*b.p.bend;top.x=b.x;top.z=b.z;top.y=(b===gran?1.36:1.54)*l;return top};
  // A bone? A fish? He turns it round, he smells it, and down there are two eyes.
  function gives(dt,run,me,f,i){
    const t=run.t,q=gramps.p,L=MORE[kind],look=hold(t,1.45,2.55,.3,.3),down=go(t,2.75,3.35),got=go(t,3.45,3.6),after=go(t,3.7,4.0);
    if(look>.02){g.touch('gramps','r','gramps','moustache',look,-.03,-.115,.10);g.palm(gramps,'r',.2,.75,.5)}
    q.wonder=max(q.wonder,look);q.eyes=t>1.4?1+.5*look:q.eyes;q.nod+=.25*look;q.look=mix(q.look,.12*sin(t*7),look);q.smile=.4;
    if(cue(run,dt,1.8))g.emit('hide',{x:gramps.x,y:1.4,z:gramps.z});if(cue(run,dt,2.65))g.emit('ho',{x:gramps.x,y:1.4,z:gramps.z});
    q.laugh=.9*hold(t,2.6,L,.25,.3);if(t>2.55)g.glance(gramps,me,1);
    if(down>.02){
      const w=down*(1-after);q.bend=.95*down*(1-.7*go(t,4.3,L));q.crouch=.55*down*(1-.7*go(t,4.3,L));onKnee(g,gramps);
      const m=before(me,kind==='dog'?.52:.40,0,pocket);m.y=kind==='dog'?.46:.34;if(w>.02){g.touch('gramps','r',pocket,'',w);g.palm(gramps,'r',.1,1,.1)}
    }
    if(t>1.3){i.a='gramps';i.la='r';pass(i,run.who,'nose',got,0);i.y=t<3.5?.022:-.04;i.yaw=t<3.5?PI/2-.2+.5*look*sin(t*3):me.heading}i.k*=1-go(t,4.0,4.6);
    gran.p.laugh=max(gran.p.laugh,.9*hold(t,2.0,L-.2,.4));gran.p.lean=-.55*hold(t,2.5,4.6,.4);if(t>2.6)g.glance(gran,me,.7);
    const ask=hold(t,1.5,3.3,.3);f.sit=1;f.wag=1;f.wide=.7*ask;f.hx-=.18*ask;f.hz+=.20*ask;f.mouth=max(.4*bump(t,3.25,3.65),.3*hold(t,3.9,4.7,.1)*abs(sin(t*9)));
    if(kind==='dog'){f.tongue=.45*(1-hold(t,3.1,4.6,.2));f.mouth=max(f.mouth,.3*(1-hold(t,3.1,4.6,.2)));f.droop=.5*ask}else f.neck=.3*ask;
    const reach=hold(t,3.0,3.7,.3,.2);if(reach>.02)g.touch(run.who,'aim','gramps','hand',reach,0,.03,0,-1);else eye(f,me,face(gramps),kind==='cat'?.42:.8);
    f.shut=max(f.shut,.8*go(t,3.9,4.2));if(kind==='dog'){for(const c of [3.85,4.2,4.5]){crumble('dog',t-c);if(cue(run,dt,c))g.emit('crunch',{x:me.x,y:.42,z:me.z,big:true})}}else if(cue(run,dt,4.0)){g.emit('gulp',from(me));g.emit('purr',from(me))}
    if(cue(run,dt,4.3))g.emit('love',{x:me.x,y:kind==='dog'?.62:.42,z:me.z})
  }

  // ---- 6. Two empty palms. No more for today, but there is something else.
  function empty(dt,run,me,f){
    const t=run.t,shrug=hold(t,.0,1.25,.3,.35),wide=hold(t,1.2,2.0,.3,.4),in1=gap(me,gran)<(kind==='girl'?.66:.75)&&t>1.7;
    close+=((in1&&t<HUG-.7?1:0)-close)*ease(dt,in1?7:8);const c=smooth(close),p=gran.p;
    p.crouch=H.crouch*(1-go(t,HUG-.7,HUG));p.bend=mix(H.bend,.2,shrug)*(1-go(t,HUG-.7,HUG));
    for(const s of [1,-1]){const l=s>0?'l':'r';const y=H.y+.10;if(shrug>.02){g.hand(gran,l,s*.34,y,.28,shrug);if(shrug>.3)g.palm(gran,l,-s*.1,.8,.55)}if(wide>.02){g.hand(gran,l,s*.46,H.y+.04,.28,wide);if(wide>.5)g.palm(gran,l,-s*.6,.3,.75)}}
    p.wonder=.9*shrug;p.eyes=1+.3*shrug-.95*c;p.nod=.1+.2*c;p.look=mix(p.look,.3*sin(t*5),.5*shrug);p.laugh=max(.9*go(t,1.0,1.3)*(1-c),.6*c);p.lean=.10*sin(t*3)*c;
    gramps.p.laugh=.8*go(t,.8,1.2);g.glance(gramps,me,1);
    if(cue(run,dt,.1))g.emit('hide',{x:gran.x,y:1.2,z:gran.z});if(cue(run,dt,1.1))g.emit('laugh',{x:gran.x,y:1.3,z:gran.z});if(cue(run,dt,2.3))g.emit('hug',{x:gran.x,y:kind==='girl'?1.4:.9,z:gran.z});
    if(kind==='girl'){
      f.wide=.8*shrug;f.laugh=.8*go(t,1,1.3)*(1-.5*c);f.shut=.95*c*hold(t,2.2,HUG-.8,.3);f.lean=.16*c;f.hy=-.6*c;f.hz=.16*c;f.hx=-.16*c;const r=wide*(1-c);
      if(r>.02){f.right=f.left=r;f.rx=-.2;f.lx=.2;f.ry=f.ly=.98;f.rz=f.lz=.27;f.flat=r}
      if(c>.02){g.touch('girl','right','gran','side',c,0,.02,-.05,1);g.touch('girl','left','gran','side',c,0,.05,-.05,-1);g.touch('gran','l','girl','neck',c,-.05,-.07,-.13);g.touch('gran','r','girl','crown',c,.05,-.13+.02*sin(t*3),-.09)}
      if(!c&&!r)eye(f,me,face(gran),.4)
    }else{
      f.sit=1-c*.0;f.wag=1;f.wide=.7*shrug;f.hz+=.35*shrug;f.shut=.85*c;f.puff=.2*c;
      if(c>.02){g.touch('gran','l',run.who,'back',c,.04,.0,.04*sin(t*4));g.touch('gran','r',run.who,'crown',c,.02*sin(t*8),.015,-.02);
        const l=hold(t,2.7,3.9,.25);if(l>.02&&kind==='dog'){f.tongue=1;f.mouth=.5;f.lap=sin(t*11);g.touch('dog','aim','gran','cheek',l*c,0,-.02,.02,1);p.look=-.3*l}else if(l>.02)f.rub=.4*sin(t*5)*l}
      if(cue(run,dt,2.8))g.emit(kind==='dog'?'lick':'purr',from(me))
    }
    if(t>2)done[run.who]=true;if(t>=HUG&&g.mine())g.end()
  }

  // The friends look over the fists, from one to the other.
  function guests(dt,run){
    const s=run.stage,t=run.t,q=s===2?(run.v[0]?F[-run.v[0]]:eyeing(t)<0?F[-1]:F[1]):s===3||s===4?F[run.v[0]>=0?1:-1]:gran;
    for(const h of heroes){
      if(!g.in(h)||h===run.who||!(near[h]>.03))continue;
      const f=g.fun(h),b=g.body(h),a=turn(b.heading,toward(b,q)),up=lap(h,run);if(up==='arms'){if(arms.hold(h,dt,s===5&&t<2.6||s===3&&run.v[2]===1&&sweets[run.v[1]]==='specs'?'l':'')){f.hy=max(-.9,min(.9,a));f.hx=.12;f.wide=.3}continue}
      f.k=min(1,near[h]*1.4);f.hy=max(-1,min(1,a))*.8;
      if(h==='girl'){const c=.5+.5*sin(run.age*13),clap=s>=4?1:.0;f.laugh=.5+.4*clap;f.wide=.3*(1-clap);f.right=f.left=.95;f.rx=-.03-.07*c*clap;f.lx=.03+.07*c*clap;f.ry=f.ly=clap?.86:.95;f.rz=f.lz=clap?.25:.17;f.hx=kind==='girl'?0:.16;continue}
      f.sit=1;f.wag=1;f.hx=-.10;f.hz=.14*sin(run.age*1.6);f.wide=.3;if(h==='dog'){f.mouth=.35;f.tongue=.45}
    }
  }

  // ---- What the thumb may do.
  const moreAt={id:'grand-more',label:'',icon:'grand-candy',at:gran,hop:1,tap:()=>poke()};
  function poke(told){
    const run=g.run;if(!run)return;const s=run.stage,b=who(run);
    if(s===2){if(run.v[0]&&!told){choose(-run.v[0]);return}hop=1;g.emit('knock',{x:C.x,y:H.y,z:C.z})}
    else if(s===3&&run.v[2]===1&&sweets[run.v[1]]==='duck'&&run.t>.8&&run.t<LAUGH-.8){squeak=1;g.emit('duck',{x:C.x,y:H.y,z:C.z})}
    else g.emit(kind==='girl'?'giggle':kind==='dog'?'yip':'mew',{...from(b),h:run.who});
    if(!told)g.tell(2)
  }
  const pictures=[['Эта!','grand-fist'],['Эта!','grand-fist2']],single=['Эта!','grand-fist'];
  const spots=[1,-1].map(s=>({x:0,y:0,z:0,r:96,side:s,tap:()=>choose(s)})),felt=[];
  const names={girl:'candy',dog:'biscuit',cat:'fish'},label={girl:'В какой ручке?',dog:'Что в ручке?',cat:'Что в ручке?'},pic={girl:'grand-candy',dog:'grand-bone',cat:'grand-fish'};
  const kindOf=h=>h==='girl'?'girl':h==='dog'?'dog':'cat';
  const shot={id:'grand-candy',x:0,z:0,yaw:0,far:0,y:0,high:0,free:false,soft:true,own:true};
  const api={eaten,id:'candy',most:60,range:6,items,begin,tick,move,
    staged(run){said={};if(run.stage===2&&run.t<.2)hop=0},
    offers(h){const k=kindOf(h),n=eaten[h]||0;return [{id:names[k],label:label[k],icon:pic[k],v:[joke(h)],bias:done[h]?n>=plenty?1.5:1.2:-3.2,hop:done[h]?0:1}]},
    joins:(h,run)=>run.stage>4?null:{label:'И я!',icon:pic[kindOf(h)]},
    wish:h=>done[h]?null:{icon:pic[kindOf(h)],rank:1,say:'Что у бабушки в ручке?'},
    things(run){
      felt.length=0;if(run.stage===2&&run.t>.3)for(const q of spots)if(q.side!==run.v[0]){const f=F[q.side];q.x=f.x;q.y=f.y;q.z=f.z;felt.push(q)}
      return felt
    },
    choice:run=>run.stage===2&&run.t>.3&&!run.v[0]?pictures:null,pick(i){choose(i?-1:1)},
    poke,talk(h,what,side){if(what===1&&g.mine())choose(side>=0?1:-1);else if(what===2)poke(true)},
    prompt(run){
      const s=run.stage;if(s===2&&run.v[0]){single[1]=run.v[0]>0?'grand-fist2':'grand-fist';moreAt.label='Эта!';moreAt.icon=single[1];return moreAt}
      moreAt.label=s===1?'Что там?':s===3?run.v[2]===1&&sweets[run.v[1]]==='duck'?'Кря!':'Ого!':s===4?'Ням!':s===5?'Хи-хи!':'Ура!';moreAt.icon=s===3&&run.v[2]===1&&sweets[run.v[1]]==='duck'?'grand-duck':s===6?'grand-hug':s===5?kind==='girl'?'grand-hush':'grand-gramps':pic[kind];return moreAt
    },
    view(run,aspect){
      const s=run.stage,b=who(run),tall=aspect<1,girl=kind==='girl',wide=tall?1.28:1;let x=C.x,z=C.z+.12,far=(girl?.80:kind==='dog'?.94:.98)*wide,y=girl?1.03:kind==='dog'?.84:.80,high=girl?1.10:kind==='dog'?.94:.90,yaw=-PI/2-.12;
      if(s===1){const d=gap(b,C),k=.5*go(d,.8,2.2);x=mix(x,b.x,k);z=mix(z,b.z,k);far=max(2.2,min(4.5,(d*k+.7)/(tall?.93*aspect:.554*aspect)));y=mix(y,.8,.6);high=1.38}
      else if(s===3)far+=.06;
      else if(s===4){const k=.3+.3*hold(run.t,1.5,3.1,.6);x=mix(C.x,b.x,k);z=mix(C.z,b.z,k)+.04;far*=girl?1:1.1}
      else if(s===5){const k=girl?0:go(run.t,2.4,2.9);x-=.10;z+=.16*k+(tall&&girl?.09:0);far=(girl?tall?.92:.80:1.08)*wide;y=girl?1.06:mix(1.0,.84,k);high=girl?1.12:1.08}
      else if(s===6){const k=go(run.t,1.0,2.4);x=(gran.x+b.x)/2;z=(gran.z+b.z)/2;far=mix(girl?1.45:1.35,girl?1.0:1.1,k)*(tall?1.15:1);y=girl?1.08:.86;high=girl?1.2:1.05;yaw-=.1}
      // Both fists stand free of the two pictures: those are on the right of a wide screen, and under them on a tall one.
      if(s===2||s===3){const c=cos(yaw),n=sin(yaw),a=tall?0:girl?max(.10,.185-.08*(aspect-1.33)):max(.07,.14-.08*(aspect-1.33));x+=c*a;z+=n*a;if(tall){const u=girl?.03:kind==='dog'?.12:.20;y-=u;high-=u}}
      // On a telephone on its side the name of the place would hang before grandpa's face.
      if(!girl&&aspect>1.7&&s>1&&s<5){far*=1.12;y+=.07;high+=.07}
      shot.x=x;shot.z=z;shot.yaw=yaw;shot.far=far;shot.y=y;shot.high=high;return shot
    },
    stop(run,ok){
      if(ok)done[run.who]=true;if(done[run.who])g.mark(heroes.indexOf(run.who)>1?2:heroes.indexOf(run.who));
      clear();for(const b of both){const q=b.p;q.wonder=q.shh=q.swift=0;q.smile=.35}
    }}
  return api
}
