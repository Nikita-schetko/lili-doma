// Building blocks and small things of the nursery. Rules only: no three, no page, no sound, Node plays them, see
// tests/home-mischief.mjs. Models, pictures and sounds are in blocks-parts.js, the short films and the soft toys in prank.js.
//
// The tower: hold, let go in the green, and the block lands on the others. A little too weak and it lies nearer to him, a
// little too strong and it lies further away: whoever sees that it leans to one side may lean it back. Too much of it
// and all comes down on his head. A friend without a player
// creeps up to it, or the robot: shout, or it comes down. A marble that is
// aimed at the tower, a wind-up robot that walks into it, one great leap: bang. Two soft toys fly at heads.
import {clamp,turn} from '../navigation.js';
import {makeSkill} from '../skill.js';
import {makeFilms,makeToss,heroes,puss,gap,hands,flat as ground} from './prank.js';
const {PI,sin,cos,min,max,abs,hypot,atan2,floor,round,pow}=Math,none=[];
export {heroes};
export const blocksMedals=[
  {id:'blocks-tower',name:'Башня до неба',hint:'Построй башню до самой крыши!',icon:'blocks-tower'},
  {id:'blocks-strike',name:'Страйк!',hint:'Сбей высокую башню шариком!',icon:'blocks-marble'},
  {id:'blocks-robot',name:'Главный механик',hint:'Заведи робота точно три раза подряд!',icon:'blocks-robot'}
];
export const tower={x:8.05,z:-4.45,r:.18},most=8,size=.125,step=.052,tip=14;
export const spots=[{x:8.05,z:-3.66},{x:8.64,z:-3.86},{x:7.74,z:-3.62},{x:8.86,z:-4.30}],box={x:7.15,z:-4.85};
export const homes=[{x:7.66,z:-5.10,sx:7.72,sz:-4.70},{x:8.56,z:-5.06,sx:8.56,sz:-4.68}],MARBLE=0,ROBOT=1;
export const toys=[{x:7.98,y:.02,z:-5.13,sx:8.04,sz:-4.88},{x:8.20,y:.02,z:-5.14,sx:8.18,sz:-4.88}];
export const STANDS=0,FELL=1,STRUCK=2,TIDY=3;
const down=4.3,puts=.5,winding=1.6,idx=h=>heroes.indexOf(h);
// How far each block lies from the one below it, −9…9, all in one number for the post.
export const offset=(code,i)=>floor(code/pow(19,i))%19-9;
export const pack=(code,i,q)=>code+(q+9)*pow(19,i);
export const lean=(code,n)=>{let s=0;for(let i=0;i<n;i++)s+=offset(code,i);return s};
export const swing=u=>{u=u%2;return u<1?u:2-u};

export function makeBlocks({w,nav,random=Math.random,emit,tell,taken,heroOf}){
  const tw={ord:0,n:0,code:0,mode:STANDS,by:'',dir:0,t:9,at:-99,quiet:0},build={on:false,i:0,t:0,hold:false,v:0,from:.4,to:.6,cool:0,fly:0,q:0,left:-9},flights=[];
  const runs=homes.map((h,i)=>({i,ord:0,on:0,x:h.x,z:h.z,a:0,p:0,t:99,at:-99,path:none,by:'',last:-1,bumped:0})),wind={i:-1,t:0,from:.5,to:.7},P={x:0,z:0,a:0,v:0};
  const throws=makeSkill({wide:.27,from:.16,to:.94,random}),keysOf=makeSkill({wide:.20,from:.40,to:.92,random}),aims=makeSkill({wide:.24,from:.20,to:.85,random});
  let time=0,said=0,pushed=0,thief={h:'',t:0,near:false,scared:false,next:11},row=0,into=-1,kick=0;
  const me=()=>w.me(),body=h=>w.body(h),mine=h=>{const b=body(h);return !!b&&!w.away(b)},live=h=>w.here(h)&&w.live(h),first=()=>heroes.filter(live)[0];
  const inside=b=>b.x>6.25&&b.x<10.05&&b.z<-1.3&&b.z>-5.4;
  const films=makeFilms({w,emit,tell,op:5,pose}),{begin,doing}=films;
  const toss=makeToss({w,nav,emit,tell,op:6,homes:toys,random,films,inside});
  const rank=o=>(floor(o.ord/4)+1)*4+max(0,idx(me())),keeper=o=>{const h=heroes[o.ord%4];return live(h)?h:first()};

  // ---- The tower
  const sayTower=()=>{tw.at=time;tell(1,tw.ord,tw.n,tw.code,tw.mode,max(0,idx(tw.by)),round(tw.dir*100))};
  const topOf=n=>({x:tower.x,y:n*size+.06,z:tower.z-lean(tw.code,min(n,tw.n))/9*step});
  function setTower(n,code,mode,by,dir){
    const was=tw.n,mood=tw.mode;tw.n=n;tw.code=code;tw.by=by;tw.dir=dir;
    if(mode!==mood||mode===STANDS&&n!==was){tw.mode=mode;tw.t=0}
    if(mode===STANDS){if(n>was){const q=offset(code,n-1),s=lean(code,n),p=topOf(n);emit(n>=most?'done':'block',{n,q,s,h:by,x:p.x,y:p.y,z:p.z});if(n>=most)for(const h of heroes)if(w.here(h)&&inside(body(h)))begin(h,'cheer')}}
    else if(mode!==mood){
      emit(mode===TIDY?'tidy':'crash',{n,mode,h:by,x:tower.x,y:n*size*.5,z:tower.z});
      if(mode!==TIDY)for(const h of heroes){const b=body(h);if(!b||!w.here(h)||!inside(b)||h===by&&mode===STRUCK)continue;begin(h,mode===FELL&&h===by?'bonk':'oi')}
    }
  }
  function own(n,code,mode,by=me(),dir=0){tw.ord=rank(tw);setTower(n,code,mode,by,dir);sayTower()}
  const stands=()=>tw.mode===STANDS&&tw.n>0;
  function strike(by,dir){if(!stands())return false;own(tw.n,tw.code,STRUCK,by,dir);return true}

  // ---- Building
  const free=()=>{const taken=heroes.filter(h=>h!==me()&&w.here(h)).map(body);const i=spots.findIndex(s=>nav.valid(s.x,s.z,.25)&&!taken.some(b=>gap(b,s)<.40));return i<0?0:i};
  function zone(){const z=throws.zone(max(.62,1.12-.06*tw.n));build.from=z.from;build.to=z.to}
  function enter(i){build.on=true;build.i=i;build.t=0;build.hold=false;build.v=0;build.cool=.2;zone();emit('enter',{})}
  function leave(){if(!build.on)return;build.on=build.hold=false;build.left=time;const b=body(me());if(b&&!w.away(b)&&!b.air)b.y=b.floor=nav.move(b,0,0)}
  const ready=()=>build.on&&!build.cool&&!build.fly&&tw.mode===STANDS&&tw.n<most;
  const throwing={down(){if(ready()){build.hold=true;build.t=build.v=0}},up(){
    if(!build.hold)return;build.hold=false;if(build.t<.09)return;
    const c=(build.from+build.to)/2,e=(build.v-c)/((build.to-build.from)/2);let q=0;
    if(abs(e)<=.35)q=0;else if(abs(e)<=1)q=round(e*3)||(e>0?1:-1);else{const far=(abs(e)-1)*(build.to-build.from)/2/.10;q=far<=1?(e>0?1:-1)*(4+round(far*3)):e>0?99:-99}
    throws.done(abs(q)<4);build.q=q;build.fly=puts;build.cool=.75;begin(me(),'toss',true);flight(me(),q);tell(3,idx(me()),q)}};
  // For the eyes only: where the block goes. The tower grows by the word of whoever has thrown it.
  function flight(h,q){const b=body(h);if(!b)return;const n=tw.n,p=topOf(n);flights.push({h,q,n,t:0,T:q===-99?.42:puts,x:b.x+sin(b.heading)*.26,y:h==='girl'?1.0:h==='dog'?.45:.3,z:b.z+cos(b.heading)*.26,tx:q===-99?b.x:p.x,ty:q===-99?h==='girl'?1.5:h==='dog'?.85:.6:q===99?p.y+.25:p.y,tz:q===-99?b.z:q===99?-5.2:p.z-q/9*step});emit('throw',{h,q,x:b.x,z:b.z})}
  function landed(){
    const q=build.q,h=me();
    if(tw.mode!==STANDS||tw.n>=most)return;
    if(q===-99){begin(h,'bonk',true);emit('own',{h,x:body(h).x,z:body(h).z});return}
    if(q===99){emit('over',{x:tower.x,z:-5.25});if(tw.n>2){const n=tw.n-1;own(n,tw.code-(offset(tw.code,n)+9)*pow(19,n),STANDS);emit('topple',{x:tower.x,y:n*size,z:tower.z})}begin(h,'oi',true);return}
    const n=tw.n+1,code=pack(tw.n?tw.code:0,tw.n,q),s=lean(code,n);
    if(abs(s)>tip){own(n,code,FELL,h,s>0?PI:0);return}
    own(n,code,STANDS,h);if(n>=most)emit('medal',{id:'blocks-tower'});zone()
  }
  let coming=false;
  const toBuild=function*(k){const b=w.lead(),i=free(),s=spots[i];coming=true;try{if(!(yield* k.bring(b,s,2.2,.10,9))&&gap(b,s)>.5)return;yield* k.look(b,tower,.16);into=i}finally{coming=false}};
  // One great leap through it.
  const charge=function*(k){
    const b=w.lead(),h=me();leave();let a=atan2(b.x-tower.x,b.z-tower.z),at={x:tower.x+sin(a)*1.0,z:tower.z+cos(a)*1.0};if(!nav.valid(at.x,at.z,.25)){at=spots[0];a=0}
    yield* k.bring(b,at,2.4,.12,4);yield* k.look(b,tower,.12);if(!stands())return;begin(h,'charge',true);yield* k.wait(.44);
    const x=b.x,z=b.z;let hit=false;
    try{yield* k.wait(.42,u=>{b.x=x+(tower.x-x)*u*.82;b.z=z+(tower.z-z)*u*.82;b.y=ground+.34*4*u*(1-u);b.speed=.8;if(!hit&&u>.55){hit=true;strike(h,atan2(tower.x-x,tower.z-z))}})}
    finally{b.y=ground;b.speed=0;if(!nav.valid(b.x,b.z,.24)){b.x=x;b.z=z}b.floor=nav.move(b,0,0)}
    yield* k.wait(.3);begin(h,'laugh',true);yield* k.wait(.4)
  };

  // ---- The thief: a friend without a player who cannot bear that something stands
  function creeping(dt){
    const t=thief;if(t.robot){const r=runs[ROBOT];if(r.on!==4||!rolling(r)||!stands())t.robot=t.near=false;return}if(t.h){t.t+=dt;if(!w.aide.busy(t.h)&&t.t>.3){t.h='';t.near=false;t.next=13+random()*9}return}
    if(!build.on||tw.n<4||tw.n>=most||!stands())return;if((t.next-=dt)>0)return;
    const can=h=>h!==me()&&w.here(h)&&w.alone(body(h))&&!w.other(body(h))&&!w.aide.busy(h)&&!taken(body(h)),h=heroes.find(h=>puss(h)&&can(h))||heroes.find(can);
    // Nobody else at home: the robot does it.
    if(!h){const r=runs[ROBOT];if(r.on){t.next=5;return}const p=homes[ROBOT];start(r,4,p.x,p.z,atan2(tower.x-p.x,tower.z-p.z),6);t.robot=t.near=true;t.next=16+random()*9;emit('sneak',{h:'robot',x:p.x,z:p.z});return}
    t.scared=false;t.near=false;
    if(w.aide.start(function*(k){
      const b=body(h),from={x:9.0,z:-3.3};yield* k.bring(b,from,2.4,.2,9);if(!stands())return;t.near=true;emit('sneak',{h,x:b.x,z:b.z});
      for(let s=0;s<4.2&&gap(b,tower)>.48&&!t.scared&&stands();){const dt=yield;s+=dt;w.mime(b,{bow:.55,hx:-.1,wide:.6,wag:.4});k.go(b,tower,s%1.1<.7?.52:.0001,dt,.42)}
      w.mime(b,null);t.near=false;
      if(t.scared){begin(h,'oi',true);emit('shoo',{h,x:b.x,z:b.z});w.leap(b);yield* k.wait(.5);yield* k.bring(b,{x:8.6,z:-2.1},3.2,.2,4);begin(h,'sly',true);yield* k.wait(1.5);return}
      if(!stands())return;yield* k.look(b,tower,.1);begin(h,'flick',true,.4);yield* k.wait(.22);strike(h,atan2(tower.x-b.x,tower.z-b.z));yield* k.wait(1);begin(h,'sly',true);yield* k.wait(1.6)
    },h,{name:'blocks-thief'})){t.h=h;t.t=0}else t.next=4
  }
  function shoo(){if(!thief.near)return false;if(thief.robot){const r=runs[ROBOT],p=where(r,{});thief.robot=thief.near=false;start(r,5,p.x,p.z,atan2(p.x-tower.x,p.z-tower.z),2.2);emit('shoo',{h:'robot',x:p.x,z:p.z});return true}if(!thief.h)return false;thief.scared=true;return true}

  // ---- Things that run by themselves: from the same four numbers the same way on every screen
  function trace(r){
    const out=[],dt=1/30;let {x,z,a}=r,v=r.i===MARBLE?r.p:r.on===3?1.3:r.on===5?.9:r.on===4?.15:.42;const wide=r.i===MARBLE?.06:.12,room=(x,z)=>x>6.3&&x<10&&z<-1.45&&z>-5.32,ok=(x,z)=>room(x,z)&&nav.valid(x,z,wide),long=r.i===MARBLE?7:r.p;
    let dx=sin(a),dz=cos(a);
    for(let t=0;t<long;t+=dt){
      out.push([x,z,atan2(dx,dz),v]);
      if(r.i===MARBLE){v=max(0,v-dt*(.18+.42*v));if(v<.05)break;const nx=x+dx*v*dt,nz=z+dz*v*dt;if(ok(nx,nz)||t<.5&&!ok(x,z)&&room(nx,nz)){x=nx;z=nz}else{if(!ok(nx,z))dx=-dx;if(!ok(x,nz))dz=-dz;v*=.86}}
      else{
        if(r.on===3){const b=atan2(dx,dz)+dt*(5*sin(t*4));dx=sin(b);dz=cos(b)}
        const nx=x+dx*v*dt,nz=z+dz*v*dt;if(ok(nx,nz)||t<1&&!ok(x,z)&&room(nx,nz)){x=nx;z=nz}else{const b=atan2(dx,dz)+1.9;dx=sin(b);dz=cos(b)}
      }
    }
    out.push([x,z,atan2(dx,dz),0]);return out
  }
  function where(r,o=P){
    if(!r.on){o.x=homes[r.i].x;o.z=homes[r.i].z;o.a=0;o.v=0;return o}
    const u=min(r.path.length-1,r.t*30),i=floor(u),p=r.path[i],q=r.path[min(r.path.length-1,i+1)],k=u-i;o.x=p[0]+(q[0]-p[0])*k;o.z=p[1]+(q[1]-p[1])*k;o.a=p[2];o.v=u>=r.path.length-1?0:p[3];return o
  }
  const rolling=r=>!!r.on&&r.t*30<r.path.length-1;
  const sayRun=r=>{r.at=time;tell(2,r.i,r.ord,r.on,r.x,r.z,r.a,r.p)};
  function setRun(r,on,x,z,a,p){const was=r.on;r.on=on;r.x=x;r.z=z;r.a=a;r.p=p;r.t=0;r.bumped=.3;r.path=on?trace(r):none;r.fell=false;r.crashed=false;emit(on?'run':'home',{i:r.i,on,was,x,z,p})}
  // The robot: 1 it walks and dances at the end, 2 hardly wound up, 3 overwound, 4 on the sly to the tower, 5 off with a fright.
  const cut=v=>round(v*1000)/1000;
  function start(r,on,x,z,a,p){r.ord=rank(r);setRun(r,on,cut(x),cut(z),cut(a),cut(p));sayRun(r)}
  function running(dt){
    for(const r of runs){
      r.t+=dt;if(!r.on)continue;const p=where(r),go=rolling(r);r.bumped-=dt;
      // It runs into the tower. He who has set it going says so.
      if(go&&stands()&&!r.crashed&&r.on!==5&&hypot(p.x-tower.x,p.z-tower.z)<(r.i===MARBLE?.17:.21)&&(r.i===MARBLE?p.v>.35:true)){r.crashed=true;if(keeper(r)===me()){const n=tw.n;strike(me(),p.a);if(r.i===MARBLE&&n>=5)emit('medal',{id:'blocks-strike'})}}
      if(!go&&!r.fell){r.fell=true;emit(r.i===MARBLE?'rest':'stop',{on:r.on,x:p.x,z:p.z});if(r.i===ROBOT&&r.on===1)for(const h of heroes)if(w.here(h)&&inside(body(h))&&!doing[h]&&!build.on)begin(h,'cheer')}
      if(r.bumped<=0)for(const h of heroes){
        const b=body(h);if(!b||!mine(h)||!w.here(h)||w.other(b)||b.y>.12)continue;const d=hypot(p.x-b.x,p.z-b.z);
        // Whoever runs into the marble kicks it on.
        if(r.i===MARBLE&&d<.23&&(b.pace>.3||p.v>.3)&&kick<=0){kick=.35;start(r,1,p.x,p.z,atan2(p.x-b.x,p.z-b.z)+(random()-.5)*.3,min(3.4,1.3+.55*(b.pace||0)));begin(h,'bump',true);break}
        if(r.i===ROBOT&&go&&d<.30&&!doing[h]&&!(h===me()&&build.on)){r.bumped=2.2;begin(h,'whoops',true);break}
      }
      if(!go&&r.t*30>r.path.length+(r.i===MARBLE?420:170)&&keeper(r)===me())start(r,0,homes[r.i].x,homes[r.i].z,0,0)
    }
    kick=max(0,kick-dt)
  }
  // Friends run after it, one behind the other.
  function follow(r){
    let n=0;for(const h of heroes){
      const b=body(h);if(!b||h===me()||!w.alone(b)||w.other(b)||taken(b)||w.aide.busy(h)||gap(b,homes[0])>6.5)continue;const far=r.i===MARBLE?.12:.55+.5*n++;
      w.aide.start(function*(k){for(let t=0;t<8&&rolling(r);){const dt=yield;t+=dt;const p=where(r,{});if(r.i===ROBOT){p.x-=sin(p.a)*far;p.z-=cos(p.a)*far}k.go(b,p,r.i===MARBLE?2.7:1.5,dt,.08)}begin(h,'laugh',true);yield* k.wait(1.2)},h,{name:'blocks-follow'})
    }
  }
  const winder=i=>({down(){wind.i=i;wind.t=0;const z=(i===ROBOT?keysOf:aims).zone(1);wind.from=z.from;wind.to=z.to},up(){
    if(wind.i!==i)return;wind.i=-1;const r=runs[i],h=me(),b=body(h);if(!b||r.on||wind.t<.09)return;
    if(i===ROBOT){
      const v=min(1,wind.t/winding),hit=v>=wind.from&&v<=wind.to;keysOf.done(hit);row=hit?row+1:0;if(row>=3){row=0;emit('medal',{id:'blocks-robot'})}
      start(r,hit?1:v<wind.from?2:3,homes[i].x,homes[i].z,-.35+random()*.7,hit?11:v<wind.from?1.6:3.4);begin(h,hit?'laugh':v<wind.from?'shrug':'oi',true);if(hit)follow(r)
    }else{
      const v=swing(wind.t/.9),c=(wind.from+wind.to)/2,e=(v-c)/((wind.to-wind.from)/2);aims.done(abs(e)<=1);
      const a=stands()?atan2(tower.x-homes[0].x,tower.z-homes[0].z)+clamp(e,-3,3)*.13:.25+1.1*v;start(r,1,homes[0].x,homes[0].z,a,2.9);r.by=h;begin(h,'flick',true,.12);follow(r)
    }}});
  const winders=[winder(0),winder(1)];

  function pose(h,f,d,b){
    const girl=h==='girl',dog=h==='dog';
    if(h===me()&&build.on){
      const v=build.hold?build.v:0,s=sin(time*24)*v;
      if(girl){hands(f,.09,.92-.12*v,.27);f.squash=-.35*v;f.hx=-.18-.012*tw.n;f.wide=.3}else if(dog){f.bow=.55*v;f.hx=-.15+.35*v;f.wag=1;f.hz=.05*s;f.mouth=.12}else{f.sit=1-v;f.bow=.5*v;f.paw=v;f.px=0;f.py=.10;f.pz=.25;f.wide=.6;f.wag=.6;f.hx=-.15}
      if(abs(lean(tw.code,tw.n))>9&&stands()&&!build.hold){f.wide=1;f.mouth=.3;f.hz=.12*sin(time*3)}return true
    }
    if(h===me()&&wind.i>=0){const s=sin(time*16);if(girl){f.kneel=0;f.lean=.8;hands(f,.07,.38+.03*s,.38);f.hx=.2}else{f.bow=.6;f.paw=1;f.px=.05*s;f.py=.12;f.pz=.30;f.wag=1}return true}
    const o=toss.held(h);if(o){if(girl){f.right=f.left=1;f.rx=-.09;f.lx=.09;f.ry=f.ly=.86;f.rz=f.lz=.24}else{f.mouth=.28;f.hx=-.14;f.wag=1;f.hz=.12*sin(time*9)*min(1,b.pace)}return true}
    return false
  }

  function tick(dt,push=0){
    time+=dt;tw.t+=dt;const h=me(),b=body(h);
    for(let i=flights.length;i--;)if((flights[i].t+=dt)>flights[i].T+(flights[i].q===99||flights[i].q===-99?.7:0))flights.splice(i,1);
    if(build.on){
      if(!b||w.away(b)||w.other(b)||w.busy()||taken(b))leave();
      else{
        const s=spots[build.i];b.speed=b.pace=0;if(!b.air){b.x+=(s.x-b.x)*min(1,dt*9);b.z+=(s.z-b.z)*min(1,dt*9);b.y=b.floor=ground}b.heading+=turn(b.heading,atan2(tower.x-b.x,tower.z-b.z))*min(1,dt*9);
        build.cool=max(0,build.cool-dt);if(build.hold){build.t+=dt;build.v=swing(build.t/1.05)}
        if(build.fly>0&&(build.fly-=dt)<=0){build.fly=0;landed()}
        pushed=push>.5?pushed+dt:0;if(pushed>.22&&!build.hold){pushed=0;leave()}
      }
    }
    if(wind.i>=0){wind.t+=dt;if((wind.t%.16)<dt)emit(wind.i===ROBOT?'click':'aim',{x:homes[wind.i].x,z:homes[wind.i].z,n:floor(wind.t/.16)});if(!w.hold.on||runs[wind.i].on)wind.i=-1;else if(wind.i===ROBOT&&wind.t>winding)winders[1].up()}
    creeping(dt);running(dt);toss.tick(dt);
    if(tw.ord&&keeper(tw)===h){
      if(tw.mode!==STANDS&&tw.t>(tw.mode===TIDY?1.1:down))own(0,0,STANDS);
      const near=heroes.some(g=>live(g)&&body(g)&&hypot(body(g).x-tower.x,body(g).z-tower.z)<4);tw.quiet=near||!tw.n?0:tw.quiet+dt;if(tw.quiet>26&&stands()){tw.quiet=0;own(tw.n,tw.code,TIDY)}
    }
    if((said-=dt)<=0){
      said=1.4;const list=[tw].concat(runs).filter(o=>o.ord&&keeper(o)===h&&(o===tw?tw.n>0||time-o.at<9:o.on||time-o.at<9)&&!(o!==tw&&rolling(o)&&time-o.at<2)).sort((a,b)=>(a.heard||0)-(b.heard||0))[0];
      if(list){list.heard=time;const at=list.at;if(list===tw)sayTower();else sayRun(list);list.at=at}
    }
    films.dress(dt)
  }

  const put={id:'blocks-put',label:'Ставь!',icon:'blocks-tower',at:null,hold:throwing},bang={id:'blocks-bang',label:'Бабах!',icon:'blocks-bang',at:null,hop:1,soft:false,scene:charge},cry={id:'blocks-shoo',label:'Кыш!',icon:'blocks-cat',at:null,hop:3,soon:true,tap(){emit('voice',{h:me()});shoo()}};
  const play=(scene,name)=>w.play(scene,{soft:true,name}),wide=()=>g.now.aspect>=1;
  function offers(b){
    if(!inside(b)&&!toss.held(me())||b.y>.35||w.other(b))return none;const out=toss.offers(b,'Возьми!','blocks-bear');if(toss.held(me()))return out;
    if(tw.mode===STANDS){
      if(tw.n<most)out.push({id:'blocks-build',label:'Строить!',icon:'blocks-tower',at:{x:tower.x,z:tower.z+.5},range:.95,bias:0,soft:true,scene:toBuild});
      if(tw.n>=3&&time-build.left>.6)out.push(Object.assign({},bang,{at:tower,range:1.7,bias:tw.n>=most?-.4:.42}))
    }
    if(!runs[0].on)out.push({id:'blocks-marble',label:stands()?'Целься!':'Шарик!',icon:'blocks-marble',at:{x:homes[0].sx,z:homes[0].sz},range:.55,bias:0,hold:winders[0]});
    if(!runs[1].on)out.push({id:'blocks-robot',label:'Заведи!',icon:'blocks-robot',at:{x:homes[1].sx,z:homes[1].sz},range:.55,bias:0,hold:winders[1]});
    return out
  }
  const shot={x:0,y:0,z:0,tx:0,ty:0,tz:0,fov:56,time:.7,follow:4};
  const g={bodyOf:body,tw,build,runs,flights,wind,thief,toss,doing,where,rolling,trace,stands,topOf,setAll:own,now:{aspect:1.33},get time(){return time}};
  return Object.assign(g,{offers,
    tick(dt,push,input){if(into>=0){const i=into;into=-1;if(!taken(w.lead())&&!w.busy())enter(i)}tick(dt,push,input)},
    has:b=>build.on&&heroOf(b)===me(),busy:()=>build.on,steer:()=>build.on||wind.i>=0,
    prompt(){if(!build.on)return null;const b=body(me());if(thief.near){const h=me();cry.at=b;cry.label=h==='dog'?'Гав!':h==='girl'?'Кыш!':'Мяу!';cry.icon=thief.robot?'blocks-robot':thief.h==='dog'?'blocks-dog':'blocks-cat';return cry}if(tw.mode===STANDS&&tw.n>=most){bang.at=b;return Object.assign({},bang,{scene:undefined,tap(){leave();play(charge,'blocks-bang')}})}if(tw.mode!==STANDS)return null;put.at=b;return put},
    gauge(){
      if(build.on)return tw.mode===STANDS&&tw.n<most&&!build.fly?{value:build.v*(build.hold?1:0),from:build.from,to:build.to,warm:[[max(0,build.from-.10),build.from],[build.to,min(1,build.to+.10)]],icon:'blocks-tower'}:null;
      if(wind.i===ROBOT)return {value:min(1,wind.t/winding),from:wind.from,to:wind.to,hot:[wind.to,1],icon:'blocks-robot'};
      return wind.i===MARBLE?{value:swing(wind.t/.9),from:wind.from,to:wind.to,icon:'blocks-marble'}:null
    },
    view(){
      // Whoever has built or struck it sees it come down, too.
      const b=body(me()),falls=(tw.mode===FELL||tw.mode===STRUCK)&&tw.t<2.4&&!!b&&inside(b)&&(tw.by===me()||time-build.left<9||gap(b,tower)<1.6),leaps=!!b&&w.busy()&&doing[me()]&&doing[me()].kind==='charge';
      if(!build.on&&!falls&&!leaps&&!(stands()&&(wind.i===MARBLE||runs[0].on&&runs[0].t<1&&runs[0].by===me())))return null;const h=.22+.06*tw.n;
      return wide()?Object.assign(shot,{x:9.72,y:1.46,z:-2.26,tx:8.08,ty:.06+h,tz:-4.20,fov:43}):Object.assign(shot,{x:9.42,y:1.40,z:-2.10,tx:8.30,ty:-.02+h,tz:-4.10,fov:66})
    },
    things(){
      const list=[];if(w.room()!=='playroom')return list;
      if(tw.mode===STANDS)list.push({x:tw.n?tower.x:box.x,y:tw.n?tw.n*size*.6:.15,z:tw.n?tower.z:box.z,r:46,tap(){w.send(spots[free()],()=>{if(!w.busy()&&!build.on){if(tw.n>=most)play(charge,'blocks-bang');else play(toBuild,'blocks-build')}})}});
      runs.forEach((r,i)=>{if(!r.on)list.push({x:r.x,y:.12,z:r.z,r:36,tap(){w.send({x:homes[i].sx,z:homes[i].sz},()=>{winders[i].down();wind.t=i===ROBOT?winding*(wind.from+wind.to)/2:.45;winders[i].up()})}})});
      if(!toss.held(me()))for(const o of toss.items)if(o.kind===0||o.kind===3){const s=toys[o.i],at=o.kind?{x:o.x,z:o.z+.34}:{x:s.sx,z:s.sz};list.push({x:o.kind?o.x:s.x,y:.1,z:o.kind?o.z:s.z,r:36,tap(){w.send(nav.valid(at.x,at.z,.252)?at:{x:o.x+.34,z:o.z},()=>{if(gap(w.lead(),o)<.95)toss.take(me(),o)})}})}
      return list
    },
    tap(){return build.on&&thief.near?(cry.tap(),true):false},
    menu:()=>[{id:'blocks-tower',title:'Башня',icon:'blocks-tower',at:spots[0],then(){if(!build.on&&!w.busy()&&tw.mode===STANDS)play(tw.n>=most?charge:toBuild,'blocks-build')}},
      {id:'blocks-robot',title:'Заводной робот',icon:'blocks-robot',at:{x:homes[1].sx,z:homes[1].sz}}],
    jump(){if(!build.on)return false;leave();return true},
    voice(){shoo();return false},
    // On the way to a game nobody picks up the hare that lies on the rug.
    full:()=>!!toss.held(me())||build.on||!!w.ordered()||w.busy()&&coming,
    speed:()=>doing[me()]&&(doing[me()].kind==='slip'||doing[me()].kind==='bonk')?.25:1,
    lumps:()=>stands()?[{x:tower.x,z:tower.z,r:tower.r}]:none,
    release(){leave();wind.i=-1;into=-1},
    gone(h){films.drop(h);toss.gone(h)},
    greet(){if(tw.ord&&keeper(tw)===me())sayTower();for(const r of runs)if(r.ord&&keeper(r)===me())sayRun(r);toss.greet()},
    hear(from,op,a,b,c,d,e,f,goal){
      if(op===5){films.hear(from,a,b,c);return}
      if(op===6){toss.hear(a,b,c,d,e,f,goal);return}
      if(op===1){
        if(!(a>tw.ord)){if(a<tw.ord&&keeper(tw)===me()&&time-tw.at>.6)sayTower();return}
        if(!(b>=0&&b<=most)||!(c>=0)||!(d>=0&&d<=3))return;tw.ord=a;setTower(b,c,d,heroes[e]||from,f/100)
      }else if(op===2){
        const r=runs[a];if(!r)return;if(!(b>r.ord)){if(b<r.ord&&keeper(r)===me()&&time-r.at>.6)sayRun(r);return}r.ord=b;setRun(r,clamp(c|0,0,5),d,e,f,clamp(goal,0,12))
      }else if(op===3&&heroes[a]&&body(heroes[a]))flight(heroes[a],b)
    }
  })
}
