import * as F from './bunk-films.js';
import {plain} from '../yard/antics.js';
import {turn,clamp} from '../navigation.js';

// «Верхняя кроватка»: up the ladder, up in one leap, or up in a basket on a rope. Up there: the legs dangle,
// soft things fly at those below and come back, a tent with a shadow theatre, a book with a torch, and down
// again on a blanket. Rules only: no three, no page, no sound, Node plays them. What a body does at which
// moment is in bunk-films.js, what one sees and hears in bunk-parts.js.
//
// Everybody who has to do with it is in `riders[hero]={act,t,p,arg,from,o,f}`, the same on every screen: his
// owner says «act, place, number» once, every screen plays the film, and the owner's body goes where it leads.
// Whom something hits says his owner, whoever pulls says how high the basket is.
export const bunkMedals=[
  {id:'bunk-basket',name:'Точно в корзину',hint:'Кинь игрушку сверху прямо в корзину!',icon:'bunk-basket'},
  {id:'bunk-catch',name:'Ловкие лапы',hint:'Поймай наверху три подушки!',icon:'bunk-catch'},
  {id:'bunk-lift',name:'Главный лифтёр',hint:'Подними корзинку и ни разу не сорвись!',icon:'bunk-lift'}
];
const {sin,cos,abs,min,max,hypot,atan2,exp,round,PI}=Math,none=[];
const heroes=['girl','dog','cat','red'],cat=h=>h==='cat'||h==='red',gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export const toys=['pillow','chicken','frog'];
// Where each of them lies in the bed, and the toy basket of the room.
export const beds=[{x:9.657,y:1.84,z:-.52},{x:8.92,y:1.97,z:-.24},{x:9.20,y:1.95,z:-.22}];
export const crate={x:9.68,y:.46,z:-3.667};
// The floor on which something can be thrown, and where Lili looks up from.
const yard={x0:7.4,x1:9.75,z0:-4.3,z1:-1.75},posts=[[8.7,-1.95],[8.2,-2.5],[9.05,-1.95],[7.7,-2.1]];
const BED=0,FLY=1,FLOOR=2,HOME=3,CRATE=4,HELD=5;
export const states={BED,FLY,FLOOR,HOME,CRATE,HELD};
const high=['leap','climb','up','crawl','aim','throw','hit','catch','read','nod','pull','show','over','dig','flop'],calm=['up','read','nod','show','crawl'];
const figures=6,pages=5,breath=1.15;
// How well the moment for a pull is chosen: the arms are fresh, then tired, then fresh again.
export const strength=t=>.5-.5*cos(PI*2*t/breath);

export function makeBunk({w,nav,random=Math.random,emit=()=>{},tell=()=>{},taken=()=>false,heroOf}){
  const riders={},items=toys.map((name,i)=>({i,name,st:BED,t:0,x:0,y:0,z:0,by:'',T:0,from:null,to:null,goal:'',age:0}));
  const tent={on:0,t:9,k:0},slide={k:0,t:9},lift={phase:0,t:9,k:0,goal:0,rider:'',puller:'',heave:9,weak:false,n:0,clean:true},aim={on:false,t:0,i:0,x:0,z:0,s:0,mine:false,hot:false},now={aspect:1.33,dark:0,page:0};
  let time=0,said=0,caught=0,last=2,empty=0,down=0,side=0,going=-1,catching='',mood={},left={};
  const me=()=>w.me(),my=()=>riders[w.me()],own=h=>{const b=w.body(h);return !!b&&!w.away(b)};
  const up=q=>!!q&&high.indexOf(q.act)>=0,live=h=>w.here(h)&&w.live(h),at=p=>{for(const h of heroes)if(up(riders[h])&&riders[h].p===p)return h;return ''};
  const put=(b,n)=>Object.assign(b,n);

  // ---- An act begins. `start` for a body that is mine: then the others hear of it.
  function begin(h,act,p=0,arg=0,t=0,x,z){
    const b=w.body(h);if(!b)return null;
    const was=riders[h],from=was?put({},was.o):{x:b.x,y:b.y,z:b.z,heading:b.heading,tilt:0,bank:0};
    if(!was&&x!==undefined&&(act==='leap'||act==='bonk'||act==='pick')){from.x=x;from.z=z}
    const q=riders[h]={h,act,t,p,arg,c:was?was.c:heroes.indexOf(h)*1.7,from,o:put({},from),f:was?was.f:put({},plain),want:{},idle:0,cue:t>0?t:-1,heard:time,page:9,k:0,sway:0,pace:0,look:null};
    if(F.holds.indexOf(act)>=0&&act!=='pick'&&act!=='loot'&&act!=='throw'&&items[arg])hand(items[arg],h);
    if(act==='slide'){slide.t=0;if(slide.k<.05)emit('unroll',{x:F.spots[0],y:1.6,z:-1.2})}
    if(act==='climb'||act==='leap')empty=0;
    if(was&&was.act==='nod'&&act!=='nod')emit('wake',spot(q));
    return q
  }
  const say=(h,t=0)=>{const q=riders[h];if(q)tell(1,heroes.indexOf(h),F.acts.indexOf(q.act),q.p,q.arg,q.from.x,q.from.z,t)};
  function start(h,act,p,arg){const q=begin(h,act,p,arg);if(q){place(q,0);say(h)}return q}
  const spot=q=>({h:q.h,x:q.o.x,y:q.o.y,z:q.o.z});
  // Out of it: back on the floor, on a place where one can stand.
  function off(h,told=true){
    const q=riders[h];if(!q)return;delete riders[h];
    if(aim.on&&h===me())aim.on=false;
    for(const i of items)if(i.st===HELD&&i.by===h)lay(i,q);
    const b=w.body(h);if(!b)return;
    if(b.fun===q.f)b.fun=null;b.tilt=b.bank=b.tumble=0;
    if(w.away(b))return;
    ground(b,q.o.x,q.o.z);left[h]=time;if(told)bye(h)
  }
  const bye=h=>tell(1,heroes.indexOf(h),0,0,0,0,0,0);
  function ground(b,x,z){const p=free(x,z,.253);b.x=p.x;b.z=p.z;b.y=b.floor=F.ground;b.air=false;b.v=0;b.windup=0;b.speed=b.pace=0}
  // The nearest place where something with this radius fits. In front of the bed rather than beyond the wall.
  function free(x,z,r){
    z=min(z,-1.42);if(nav.valid(x,z,r))return {x,z};
    for(let d=.06;d<2.4;d+=.06)for(let i=0;i<16;i++){const a=PI+(i%2?-1:1)*Math.ceil(i/2)*.393,p={x:x+sin(a)*d,z:z+cos(a)*d};if(nav.valid(p.x,p.z,r)&&p.x>6.4&&p.z<-1.36)return p}
    return {x:8.9,z:-1.9}
  }

  // ---- What the film says goes into the body: mine is led by it, that of a friend is drawn on it.
  const over=o=>o.x>7.9&&o.z>-1.12&&o.y>1.5;
  function place(q,dt){
    const b=w.body(q.h);if(!b)return;
    q.tent=tent.on?tent.k:0;if(q.act==='ride'){q.k=lift.k;q.sway=lift.sway}
    if(q.act==='ride'||q.act==='pull'){q.heave=lift.heave;q.weak=lift.weak}
    F.film(q,q.o,q.want);F.melt(q.f,q.want,dt,q.t);b.fun=q.f;set(b,q)
  }
  function set(b,q){
    const o=q.o;b.x=o.x;b.y=o.y;b.z=o.z;b.heading=o.heading;b.tilt=o.tilt;b.bank=o.bank;b.tumble=o.tumble||0;b.floor=over(o)?F.top+.03:q.act==='ride'?o.y-.03:F.ground;
    b.air=false;b.v=0;b.windup=b.impact=0;b.speed=q.pace;b.pace=q.pace*2.42
  }

  // ---- The soft things: in the bed, in the air, on the floor, and home again by themselves
  const hand=(i,h)=>{i.st=HELD;i.by=h;i.t=0},bed=i=>{i.st=BED;i.t=0;i.by='';i.goal=''};
  function lay(i,q){if(up(q)){bed(i);return}const p=free(q.o.x,q.o.z,.15);i.st=FLOOR;i.t=i.age=0;i.x=p.x;i.y=.02;i.z=p.z;i.by=''}
  function next(){for(let n=1;n<=items.length;n++){const i=items[(last+n)%items.length];if(i.st===BED)return i}return null}
  const palm=q=>({x:q.o.x+(q.h==='girl'?0:.36*sin(q.o.heading)),y:q.o.y+(q.o.y>1?q.h==='girl'?.86:.52:q.h==='girl'?1.22:.62),z:q.o.z+(q.h==='girl'?.20:.40)*cos(q.o.heading)});
  // Up there it flies to somebody, down here to a place.
  function launch(i,h,x,z,goal=''){
    const q=riders[h],T=z>-1.2?1.25:.58+.10*hypot(x-q.o.x,z-q.o.z);
    tell(2,i.i,FLY,heroes.indexOf(h),x,z,goal===''?-1:heroes.indexOf(goal),T);fly(i,h,x,z,goal,T)
  }
  function fly(i,h,x,z,goal,T,t=0){
    const q=riders[h],b=q?q.o:w.body(h)||{x:9,y:1.8,z:-.8},top=z>-1.2;
    i.st=FLY;i.t=t;i.T=T;i.by=h;i.goal=goal;i.from=q?palm(q):{x:b.x,y:b.y+.6,z:b.z};i.to={x,y:top?2.18:.06,z};i.high=top?.42:.30+.05*gap(i.from,i.to);last=i.i;
    emit('fly',{h,i:i.i,x:i.from.x,y:i.from.y,z:i.from.z,up:top});
    if(goal===me()){catching='';if(up(my()))emit('duck',{})}
    // A free friend sees it coming, sometimes in time.
    if(!top)for(const f of heroes){const c=w.body(f);if(c&&w.alone(c)&&!riders[f]&&gap(c,i.to)<.6&&random()<.34)mood[f]={dodge:T-.30}}
  }
  function flying(i,dt){
    const u=min(1,i.t/i.T),{from:a,to:b}=i;i.x=a.x+(b.x-a.x)*u;i.z=a.z+(b.z-a.z)*u;i.y=a.y+(b.y-a.y)*u+4*i.high*u*(1-u);
    if(u<1)return;
    if(i.goal){
      const h=i.goal,q=riders[h];
      if(!up(q)||calm.concat('aim').indexOf(q.act)<0){bed(i);emit('soft',{i:i.i,x:b.x,y:1.9,z:b.z});return}
      // Only his own screen knows whether he has got it. The others wait a moment for the word.
      if(own(h)){const got=h===me()?catching===i.i:random()<.4;if(h===me())catching='';if(aim.on&&h===me())aim.on=false;start(h,got?'catch':'hit',q.p,i.i);if(got&&h===me()&&++caught%3===0)emit('medal',{id:'bunk-catch'})}
      else if(i.t>i.T+1.2)bed(i);
      return
    }
    if(b.z>-1.2){bed(i);emit('soft',{i:i.i,x:b.x,y:1.9,z:b.z});return}
    if(gap(b,crate)<.30){
      i.st=CRATE;i.t=0;i.x=crate.x;i.y=crate.y+.02;i.z=crate.z;emit('score',{i:i.i,x:i.x,y:i.y+.1,z:i.z,h:i.by});if(i.by===me())emit('medal',{id:'bunk-basket'});return
    }
    // On somebody's head? He who leads him says so.
    for(const h of heroes){
      const c=w.body(h);if(!c||h===i.by||riders[h]||w.away(c)||w.other(c)||!w.here(h)||c.y>.34||gap(c,b)>.46)continue;
      if(h===me()?w.busy()||taken(c):taken(c)&&w.aide.name(h)!=='bunk-fan')continue;
      start(h,'bonk',0,i.i);emit('thud',{i:i.i,x:b.x,y:b.y,z:b.z,h});return
    }
    // A little further, as far as it goes.
    const l=gap(a,b)||1,x=b.x+(b.x-a.x)/l*.20,z=b.z+(b.z-a.z)/l*.20,p=nav.valid(x,z,.12)?{x,z}:{x:b.x,z:b.z};
    i.st=FLOOR;i.t=i.age=0;i.x=p.x;i.z=p.z;i.y=.02;emit('thud',{i:i.i,x:b.x,y:b.y,z:b.z,h:''})
  }
  // The way home: over the floor to the ladder, rung by rung, and with a hop into the bed.
  const crawlHome=i=>{const d=hypot(i.from.x-F.edge,i.from.z+1.32);return {walk:d/1.7,climb:1.9,all:d/1.7+1.9+.45}};
  function homing(i,dt){
    const {walk,climb,all}=crawlHome(i),t=i.t,a=i.from,to=beds[i.i];
    if(t<walk){const u=t/walk;i.x=a.x+(F.edge-a.x)*u;i.z=a.z+(-1.32-a.z)*u;i.y=.02+.13*abs(sin(t*9))}
    else if(t<walk+climb){
      const u=(t-walk)/climb*5.6,n=Math.floor(u),v=min(1,(u-n)*1.7),y=n=>n<1?.02:min(1.79,-.018+.301*n+.02);
      i.x=F.edge;i.z=-1.30+.03*n;i.y=y(n)+(y(n+1)-y(n))*v+.12*sin(PI*v);if(n!==i.rung){i.rung=n;emit('hoplet',{i:i.i,x:i.x,y:i.y,z:i.z})}
    }else{const u=min(1,(t-walk-climb)/.45);i.x=F.edge+(to.x-F.edge)*u;i.z=-1.15+(to.z+1.15)*u;i.y=1.80+(to.y-1.80)*u+.8*u*(1-u)}
    if(t>=all){bed(i);emit('soft',{i:i.i,x:to.x,y:to.y,z:to.z})}
  }
  function toysOn(dt){
    const some=heroes.some(h=>up(riders[h]));
    for(const i of items){
      i.t+=dt;
      if(i.st===FLY)flying(i,dt);
      else if(i.st===FLOOR){i.age+=dt;if(i.age>(some?11:5)&&!heroes.some(h=>riders[h]&&riders[h].act==='pick'&&riders[h].arg===i.i))home(i)}
      else if(i.st===CRATE){if(i.t>2.6)home(i)}
      else if(i.st===HOME)homing(i,dt);
      else if(i.st===HELD){const q=riders[i.by];if(!q||F.holds.indexOf(q.act)<0||q.act!=='loot'&&q.arg!==i.i){if(q&&i.t<.7&&q.act!=='up')continue;if(q)lay(i,q);else bed(i)}else{i.x=q.o.x;i.y=q.o.y+.4;i.z=q.o.z}}
    }
  }
  const home=i=>{i.st=HOME;i.t=0;i.rung=-1;i.from={x:i.x,y:i.y,z:i.z}};

  // ---- Aiming: a ring on the floor runs out and back by itself, over whoever is nearest. The stick takes it over.
  const inside=p=>w.roomOf(p)==='playroom';
  function marks(){
    const list=[];for(const h of heroes){const b=w.body(h);if(b&&h!==me()&&w.here(h)&&!riders[h]&&!w.other(b)&&inside(b)&&b.z<-1.3)list.push({x:b.x,z:b.z,h})}
    return list
  }
  function mark(q){const l=marks().sort((a,b)=>gap(a,q.o)-gap(b,q.o));return l[0]||crate}
  function ring(x,z){
    x=clamp(x,yard.x0,yard.x1);z=clamp(z,yard.z0,yard.z1);if(hypot(x-crate.x,z-crate.z)<.42)return {x:crate.x,z:crate.z};
    return nav.valid(x,z,.10)?{x,z}:null
  }
  function aiming(dt,input){
    const q=my();if(!q||q.act!=='aim'){aim.on=false;return}
    aim.t+=dt;if(!w.hold.on&&aim.t>.3){aim.on=false;start(q.h,'up',q.p,0);return}
    const a=input?input.a||0:0,f=input?input.f||0:0,v=lens(q);
    if(hypot(a,f)>.25){
      // Along the floor as it lies in the picture.
      const x=v.tx-v.x,z=v.tz-v.z,l=hypot(x,z)||1,k=2.3*dt;aim.mine=true;step(aim.x+(-z/l*a+x/l*f)*k,aim.z+(x/l*a+z/l*f)*k)
    }else if(!aim.mine){
      const m=mark(q),x=m.x-q.o.x,z=m.z+1.5,l=hypot(x,z)||1,u=abs((aim.t/1.5+1.15)%2-1),s=.35+u*max(.9,l*1.25-.35);step(q.o.x+x/l*s,-1.5+z/l*s)
    }
    aim.hot=gap(aim,crate)<.1||marks().some(m=>gap(m,aim)<.42)
  }
  function step(x,z){let p=ring(x,z);if(!p)p=ring(x,aim.z)||ring(aim.x,z);if(p){aim.x=p.x;aim.z=p.z}}
  function draw(i){
    const q=my();if(!q||!i||calm.indexOf(q.act)<0)return;start(q.h,'aim',q.p,i.i);
    Object.assign(aim,{on:true,t:0,i:i.i,mine:false,x:q.o.x,z:-1.9})
  }
  // A quick tap throws at whoever is there, and now and then beside him.
  function loose(t){
    const q=my();if(!aim.on||!q||q.act!=='aim'){aim.on=false;return}
    aim.on=false;let x=aim.x,z=aim.z;
    if(t<.22&&!aim.mine){const m=mark(q),b=m.h?w.body(m.h):null;x=m.x+(b?sin(b.heading)*b.pace*.4:0)+(random()-.5)*.5;z=m.z+(b?cos(b.heading)*b.pace*.4:0)+(random()-.5)*.5}
    shoot(q.h,q.arg,x,z)
  }
  function shoot(h,i,x,z){
    // The lens stays with what he has thrown until one has seen whom it hit.
    const q=riders[h];if(h===me()){aim.x=x;aim.z=z;aim.after=2.7}
    const p=ring(x,z)||free(clamp(x,yard.x0,yard.x1),clamp(z,yard.z0,yard.z1),.12),n=start(h,'throw',q.p,i);if(n){n.to=p;hand(items[i],h)}
  }

  // ---- The basket on the rope
  function lower(rider,puller){Object.assign(lift,{phase:1,t:0,k:1.25,goal:0,rider,puller,heave:9,weak:false,n:0,clean:true,sway:0,last:''});tell(3,1,heroes.indexOf(rider),heroes.indexOf(puller),0,0);emit('lower',{x:F.lift.x,y:1,z:F.lift.z})}
  function heave(h){
    if(lift.phase!==2||lift.heave<.28)return;
    const good=strength(lift.t)>.58;pulled(min(1,lift.goal+(good?.25:.10)),good,h);tell(3,2,heroes.indexOf(lift.rider),heroes.indexOf(lift.puller),lift.goal,good?1:0)
  }
  function pulled(goal,good,h){lift.goal=goal;lift.heave=0;lift.weak=!good;lift.n++;if(!good)lift.clean=false;lift.last=h;emit(good?'heave':'slip',{x:F.lift.x,y:F.liftY(lift.k),z:F.lift.z,n:lift.n,h})}
  function lifting(dt){
    if(!lift.phase){lift.k=min(1.6,lift.k+dt*1.6);return}
    lift.t+=dt;lift.heave+=dt;const q=riders[lift.rider];
    lift.sway=.10*sin(lift.t*2.6)*(lift.phase===2?.5+.5*exp(-lift.heave*1.5):.3);
    if(lift.phase===1){
      lift.k=max(0,1.25*(1-min(1,lift.t/.85)));
      if(lift.t>1&&q&&q.act==='beg'&&own(lift.rider))start(lift.rider,'ride',0,0);
      if(q&&q.act==='ride'){lift.phase=2;lift.t=0}else if(lift.t>5)lift.phase=0
    }else if(lift.phase===2){
      if(q&&q.act==='over'){arrived();return}
      if(!q||q.act!=='ride'){if(lift.t>.6)lift.phase=0;return}
      if(lift.goal<1)lift.goal=max(0,lift.goal-(lift.heave>.5?.05:0)*dt);
      lift.k+=(lift.goal-lift.k)*(1-exp(-dt*7));
      if(lift.goal>=1&&lift.k>.97&&lift.heave>.3&&own(lift.rider)){
        const p=[1,2,0,3].find(p=>!at(p));start(lift.rider,'over',p===undefined?1:p,1)
      }
    }
  }
  function arrived(){lift.phase=0;emit('arrive',{x:F.lift.x,y:1.9,z:F.lift.z});if(lift.last===me()&&lift.clean&&lift.n>=4)emit('medal',{id:'bunk-lift'})}
  const begging=()=>heroes.find(h=>riders[h]&&riders[h].act==='beg')||'';
  function raise(h,who){const q=riders[h];if(!q||!who||lift.phase)return;const p=q.p,o=at(0);if(o&&o!==h)yieldTo(o,p);lower(who,h);start(h,'pull',0,p)}

  // ---- From place to place. Whoever sits there already changes with me.
  function yieldTo(h,p){const q=riders[h];if(!q)return;if(own(h)){if(calm.indexOf(q.act)>=0)start(h,'crawl',p,q.p)}else tell(6,heroes.indexOf(h),p)}
  function shift(h,p){
    const q=riders[h];p=clamp(p,0,3);if(!q||p===q.p)return false;
    const o=at(p);if(o&&calm.indexOf(riders[o].act)<0||o&&riders[o].act==='read'){const n=p+(p>q.p?1:-1);if(n<0||n>3||at(n))return false;p=n}else if(o)yieldTo(o,q.p);
    start(h,'crawl',p,q.p);return true
  }
  // Down: from the gap on the blanket, from anywhere with a hop.
  const ride=h=>start(h,'slide',0,slide.k>.6?.15:.62),hop=h=>start(h,'hop',riders[h].p,0);
  const room=()=>[1,2,0,3].find(p=>!at(p));
  function climb(h){
    if(riders[h])return;const p=room();if(p===undefined)return;
    if(h==='girl'){if(at(0))yieldTo(at(0),p);start(h,'climb',0,random()<.3?1:0)}else if(cat(h))start(h,'leap',at(1)?p:1,random()<.34?1:0);else start(h,'beg',0,0)
  }

  // ---- How an act ends, and what happens in the middle of it
  function run(q,dt){
    q.t+=dt;q.c+=dt;q.idle=q.act==='up'?q.idle+dt:0;if(q.page<9)q.page+=dt;
    const l=F.length(q),h=q.h,mine=own(h),was=q.cue;q.cue=q.t;
    for(const [act,t,name,odd] of F.cues)if(act===q.act&&was<t&&q.t>=t&&(odd===undefined||odd===!!q.arg))emit('cue',Object.assign({name},spot(q)));
    if(q.act==='throw'&&q.to&&q.t>=F.release.throw){const p=q.to;q.to=null;launch(items[q.arg],h,p.x,p.z)}
    else if(q.act==='pick'){
      if(was<.2&&q.t>=.2)hand(items[q.arg],h);
      if(mine&&was<F.release.pick&&q.t>=F.release.pick){const list=heroes.filter(k=>k!==h&&up(riders[k])),g=list.length?list[Math.floor(random()*list.length)]:'',s=g?riders[g].o:beds[q.arg];launch(items[q.arg],h,s.x,g?-.78:s.z,g)}
    }else if(q.act==='bonk'){if(was<.7&&q.t>=.7&&items[q.arg]&&items[q.arg].by===h){const i=items[q.arg],p=free(q.o.x+.30*cos(q.o.heading),q.o.z-.30*sin(q.o.heading),.12);i.st=FLOOR;i.t=i.age=0;i.x=p.x;i.z=p.z;i.y=.02}}
    else if(q.act==='hit'||q.act==='catch'){if(q.t>(q.act==='hit'?.95:.9)&&items[q.arg]&&items[q.arg].st===HELD&&items[q.arg].by===h)bed(items[q.arg])}
    else if(q.act==='loot'){if(was<F.lootAt(q)+.14&&q.t>=F.lootAt(q)+.14&&items[0].st===BED)hand(items[0],h)}
    else if(q.act==='dig'){if(mine&&was<F.release.dig&&q.t>=F.release.dig&&items[q.arg].st===BED){const m=marks(),p=m.length?m[Math.floor(random()*m.length)]:{x:8.2+random(),z:-2-random()};launch(items[q.arg],h,p.x,p.z)}}
    else if(q.act==='leap'){const T=q.arg?1.86:.82;if(was<T&&q.t>=T&&tent.on)fold(h)}
    else if(q.act==='pull'){if(lift.phase!==1&&lift.phase!==2&&q.t>.5&&mine)start(h,'up',0,0);else if(lift.phase&&mine&&lift.puller!==h&&q.t>.5)start(h,'up',0,0)}
    else if(q.act==='ride'){if(mine&&(lift.phase!==2&&q.t>1||lift.rider!==h))start(h,'hop',0,0)}
    if(q.t<l||riders[h]!==q)return;
    if(F.downs.indexOf(q.act)>=0||q.act==='bonk'||q.act==='pick'){
      if(q.act==='loot'&&items[0].st===HELD&&items[0].by===h){const p=free(q.o.x,q.o.z,.12);Object.assign(items[0],{st:FLOOR,t:0,age:0,x:p.x,y:.02,z:p.z})}
      off(h,false)
    }else{begin(h,'up',q.p,0);if(h===me())emit('hint',{n:q.p===1&&q.act!=='throw'?1:0})}
  }
  // The tent: up it goes, and down it comes on everybody's head when somebody leaps onto it.
  function pitch(on,told=true){if(tent.on===on)return;tent.on=on;tent.t=0;emit(on?'tent':'fold',{x:8.55,y:2.1,z:-.6});if(told)tell(4,on)}
  function fold(by){pitch(0,own(by));emit('crash',{x:8.7,y:2.1,z:-.6});for(const h of heroes){const q=riders[h];if(h!==by&&up(q)&&own(h)&&q.p>1&&q.act!=='climb')start(h,'hit',q.p,-1)}}

  // ---- My stick, while I am up there
  function drive(dt,input){
    const q=my(),a=input?input.a||0:0,f=input?input.f||0:0;if(!q)return;
    if(q.act==='aim'){down=0;return}
    if(q.act==='beg'){if(q.t>.4&&hypot(a,f)>.5){side+=dt;if(side>.18){side=0;off(q.h)}}else side=0;return}
    if(calm.indexOf(q.act)<0||q.act==='crawl')return;
    if(going>=0){if(q.p===going||q.idle>.6)going=-1;else if(q.act==='up'){if(!shift(q.h,q.p+(going>q.p?1:-1)))going=-1;return}}
    // A push down is a wish too.
    down=f<-.72&&abs(a)<.5?down+dt:0;if(down>.5){down=0;if(q.p===0)ride(q.h);else hop(q.h);return}
    if(abs(a)<.45){side=0;return}
    side+=dt;if(side<(q.act==='up'?.02:.16))return;
    if(!shift(q.h,q.p+(a>0?1:-1))&&q.act!=='up'&&q.act!=='nod')start(q.h,'up',q.p,0)
  }

  // ---- Friends whom nobody plays and I lead
  const watched=()=>heroes.some(h=>live(h)&&up(riders[h]));
  function think(h,q,dt){
    const m=mood[h]||(mood[h]={});m.t=(m.t||0)+dt;
    if(q.act==='beg'){if(!lift.phase&&q.t>(m.long||5))off(h);return}
    if(q.act==='ride'){if((!lift.puller||!riders[lift.puller])&&lift.heave>.9&&strength(lift.t)>.8)heave(h);return}
    if(q.act==='pull'){if(lift.phase===2&&lift.heave>.75+(m.lazy||0)&&strength(lift.t)>(m.lazy?.2:.8)){heave(h);m.lazy=random()<.22?.5:0}return}
    if(q.act==='show'||q.act==='read'||q.act==='nod'){if(q.t>7)start(h,'up',q.p,0);return}
    if(q.act!=='up')return;
    const b=begging();if(h==='girl'&&b&&!lift.phase&&q.idle>.35){raise(h,b);return}
    if(lift.phase)return;
    const pals=heroes.filter(k=>k!==h&&live(k)&&!up(riders[k])&&w.body(k)&&inside(w.body(k))),i=next();
    if(!watched()&&(!pals.length||(m.shots||0)>(h==='girl'?6:2))){m.bored=(m.bored||0)+dt;if(m.bored>1.6){m.bored=1.2;if(q.p>0)shift(h,q.p-1)||hop(h);else{m.shots=m.bored=0;ride(h)}}return}
    m.bored=0;if((m.wait=(m.wait===undefined?1.6:m.wait)-dt)>0)return;
    m.wait=2.2+random()*2.6;
    if(pals.length&&i&&!watched()){const c=w.body(pals[0]);m.shots=(m.shots||0)+1;if(q.p===0)shift(h,1)||shoot(h,i.i,c.x,c.z);else shoot(h,i.i,c.x+sin(c.heading)*c.pace*.5+(random()-.5)*.8,c.z+cos(c.heading)*c.pace*.5+(random()-.5)*.8);return}
    const p=Math.floor(random()*4);if(h==='dog'&&i&&random()<.3&&q.p>0)start(h,'dig',q.p,i.i);else if(p!==q.p&&!at(p))shift(h,q.p+(p>q.p?1:-1))
  }
  // Below: she fetches what has come down and throws it back, begs at the ladder, or runs about and looks up.
  function* fan(k,h){
    const b=w.body(h);let n=0;
    try{
      while(n++<16&&(watched()||begging())){
        const i=items.find(i=>i.st===FLOOR&&i.age>.5&&!i.goal&&!heroes.some(k=>k!==h&&w.body(k)&&w.here(k)&&!riders[k]&&live(k)&&gap(w.body(k),i)<.7));
        if(h==='girl'&&room()!==undefined&&(n>1||begging())){yield* k.bring(b,F.foot,2.1,.1,6);if(gap(b,F.foot)<.4&&!riders[h]){climb(h);yield}return}
        if(i){yield* k.bring(b,()=>i.st===FLOOR?i:b,2.5,.36,5);if(i.st===FLOOR&&gap(b,i)<.6&&!riders[h]){start(h,'pick',0,i.i);yield;yield* k.wait(.4)}continue}
        if(h==='dog'&&n%3===2&&!lift.phase&&!begging()&&room()!==undefined){yield* k.bring(b,F.foot,2.3,.1,6);if(gap(b,F.foot)<.4&&!riders[h]&&!lift.phase){(mood[h]||(mood[h]={})).long=5;start(h,'beg',0,0);yield;yield* k.wait(.3)}continue}
        const p=posts[Math.floor(random()*posts.length)];yield* k.bring(b,{x:p[0],z:p[1]},2.1,.12,4);yield* k.look(b,{x:8.9,z:-.8},.25);
        // Come on, throw! Down in front, the tail up.
        k.mime(b,h==='dog'?{bow:1,wag:1,hx:-.45,mouth:.4,tongue:.4}:{hx:-.4});yield* k.wait(.7+random()*.9);k.mime(b,null)
      }
    }finally{k.mime(b,null)}
  }
  function pals(dt){
    for(const h of heroes){
      const b=w.body(h);if(!b||h===me()||!w.here(h)||!w.alone(b))continue;
      const q=riders[h],m=mood[h]||(mood[h]={});
      if(m.dodge!==undefined&&(m.dodge-=dt)<0){m.dodge=undefined;if(!q&&!w.other(b)&&b.y<.1)w.leap(b)}
      if(q){think(h,q,dt);continue}
      // His player has gone in the middle of it, or the word of the end was lost.
      if(b.y>.3&&b.x>7.9&&b.z>-1.3&&!b.air&&!w.other(b)){ground(b,b.x,-1.9);b.fun=null}
      m.rest=max(0,(m.rest||0)-dt);
      const wanted=watched()||h==='girl'&&begging()&&live(begging());
      if(wanted&&!m.rest&&(h==='dog'||h==='girl')&&!w.aide.busy(h)&&!w.other(b)&&!taken(b)&&(inside(b)||gap(b,F.foot)<7)){m.rest=1.6;if(h==='girl'&&room()===undefined)continue;w.aide.start(k=>fan(k,h),h,{name:'bunk-fan'})}
    }
  }

  // ---- The lens. In front of the bed, all of it in the picture: whoever sits there looks into it.
  function lens(q){
    const tall=now.aspect<1,o=q.o,x=clamp(o.x,8.2,9.74);
    switch(aim.after>0&&q.act==='up'?'throw':q.act){
      case 'climb':case 'leap':return tall?{x:8.75,y:1.60,z:-3.75,tx:cat(q.h)?9.15:9.45,ty:1.45,tz:-1.0,fov:62,time:.7}:{x:8.35,y:1.62,z:-3.45,tx:9.15,ty:1.42,tz:-1.0,fov:56,time:.7};
      case 'beg':return tall?{x:7.95,y:.95,z:-3.2,tx:9.68,ty:1.10,tz:-1.15,fov:64}:{x:8.12,y:.82,z:-2.08,tx:9.40,ty:1.16,tz:-1.18,fov:66};
      case 'ride':case 'pull':case 'over':return tall?{x:8.8,y:1.75,z:-4.0,tx:9.25,ty:1.45,tz:-1.1,fov:62}:{x:8.45,y:1.72,z:-3.7,tx:9.15,ty:1.42,tz:-1.0,fov:56};
      // From beside the bed: her face on the one side, those below and the toy basket on the other.
      case 'aim':case 'throw':{const r=aim.on||aim.after>0||act2(q)?aim:{x:8.4,z:-2.4},n=.5+.34*clamp(1.4-gap(r,crate)/.8,0,1);return tall?{x:7.0,y:2.05,z:-4.15,tx:mix2(o.x,r.x,n),ty:1.02,tz:mix2(o.z,r.z,n),fov:70,follow:6}:{x:6.64,y:2.0,z:-4.68,tx:9.02,ty:1.10,tz:-2.36,fov:now.aspect>1.7?50:57,follow:8}}
      case 'slide':case 'hop':case 'loot':return tall?{x:7.75,y:1.55,z:-4.4,tx:mixed(o.x,8.9),ty:low(o),tz:-1.7,fov:62}:{x:7.55,y:1.50,z:-3.95,tx:mixed(o.x,8.9),ty:low(o),tz:-1.6-.35*(1-clamp(o.y/1.8,0,1)),fov:58};
      // Close to the book, right before her nose.
      case 'read':case 'nod':case 'flop':return heroes.some(h=>riders[h]&&riders[h].act==='flop')?{x:8.18,y:2.34,z:tall?-2.5:-2.05,tx:8.48,ty:2.04,tz:-.45,fov:tall?62:52}:{x:8.03,y:tent.on?2.42:2.56,z:-.84,tx:8.60,ty:2.02,tz:-.36,fov:tall?84:70}
      case 'show':return tall?{x:8.5,y:1.90,z:-3.8,tx:8.53,ty:2.05,tz:-.8,fov:50}:{x:8.5,y:1.88,z:-3.3,tx:8.62,ty:1.98,tz:-.8,fov:46}
    }
    // The place where I am, and room below for those who look up.
    return tall?{x:8.8,y:1.95,z:-4.35,tx:.5*x+4.42,ty:2.04,tz:-1.1,fov:58}:{x:8.70+.2*(x-8.9),y:2.0,z:-3.65,tx:8.9+.55*(x-8.9),ty:now.aspect>1.7?1.98:2.03,tz:-1.0,fov:52}
  }
  const low=o=>.60+.35*clamp(o.y/1.8,0,1),mixed=(a,b)=>a+(b-a)*.55,mix2=(a,b,k)=>a+(b-a)*k,act2=q=>q.act==='throw'&&q.h===me();

  const icon=i=>'bunk-'+i.name,face={x:F.edge,z:-1.44},ladder={x:9.62,z:-1.62};
  const sleeper=()=>heroes.find(h=>riders[h]&&(riders[h].act==='read'||riders[h].act==='nod'))||'';
  const bark=h=>emit('voice',{h});
  function go(b){return b?{girl:{id:'bunk-up',label:'Наверх!',icon:'bunk-up'},dog:{id:'bunk-beg',label:'Наверх!',icon:'bunk-beg'}}[me()]||{id:'bunk-leap',label:'Запрыгнуть!',icon:'bunk-leap'}:null}
  function* enter(k){const b=w.lead(),p=cat(me())?{x:9.1,z:-1.95}:F.foot;if(!(yield* k.bring(b,p,2.2,.10,4))&&gap(b,p)>.5)return;yield* k.look(b,{x:p.x,z:0},.16);if(!riders[me()])climb(me())}

  return {riders,items,tent,slide,lift,aim,now,begin,strength,lens,
    has:b=>!!riders[heroOf(b)],busy:()=>!!my(),
    offers(b){
      if(my())return none;const list=[];
      for(const i of items)if(i.st===FLOOR&&i.age>.3)list.push({id:'bunk-pick',label:'Кинь наверх!',icon:icon(i),at:i,range:.85,bias:-.75,tap(){if(!my()&&i.st===FLOOR&&!w.busy()&&!b.air)start(me(),'pick',0,i.i)}});
      if(room()!==undefined)list.push(Object.assign(go(b),{at:ladder,look:{x:9.4,z:-.6},range:1.15,bias:0,soft:true,scene:enter}));
      return list
    },
    prompt(){
      const q=my();if(!q)return null;const {act,p,h}=q,o=q.o,here=(id,label,pic,more)=>Object.assign({id:'bunk-'+id,label,icon:'bunk-'+pic,at:o,now:act==='crawl'},more);
      // Something soft is on its way to my face.
      const i=items.find(i=>i.st===FLY&&i.goal===h&&i.t>i.T*.3&&i.t<i.T);
      if(i&&up(q)&&catching!==i.i)return here('catch','Лови!','catch',{hop:3,soon:true,tap(){catching=i.i;emit('ready',{})}});
      if(act==='beg'){
        const helper=heroes.some(k=>k!==h&&(up(riders[k])||k==='girl'&&w.here(k)&&w.body(k)&&w.alone(w.body(k))&&!w.other(w.body(k))));
        return lift.phase?null:helper&&q.t<8?here('woof',h==='dog'?'Гав!':'Мяу!','beg',{tap(){bark(h)}}):here('self','Сама!','lift',{tap(){if(!lift.phase&&my()===q)lower(h,'')}})
      }
      if(act==='pull'||act==='ride'&&(!riders[lift.puller]||w.alone(w.body(lift.puller))||q.t>5))return lift.phase===2?here('heave','Тяни!','lift',{hop:strength(lift.t)>.58?1:0,tap(){heave(h)}}):null;
      if(act==='read')return here('page',q.arg>=pages?'Спать!':'Дальше!','book',{tap(){if(q.arg>=pages)start(h,'nod',3,0);else{q.arg++;q.page=0;emit('page',spot(q));say(h,-1)}}});
      if(act==='nod')return q.t>2?here('wake','Проснись!','sun',{tap(){start(h,'up',3,0)}}):null;
      if(act==='show')return here('show','Ещё!','show',{tap(){start(h,'show',p,(q.arg+1)%figures)}});
      if(act!=='up'&&act!=='crawl')return null;
      const b=begging();if(p<2&&b&&b!==h&&!lift.phase)return here('raise',b==='dog'?'Поднять Лили!':'Поднять!','lift',{hop:1,tap(){raise(h,b)}});
      const n=next();
      if(p===0)return here('slide','Съехать!','slide',{tap(){ride(h)}});
      if(p===1)return n?here('throw','Бросай!',n.name,{hold:{down(){draw(n)},up:loose}}):here('call',h==='girl'?'Кидай!':h==='dog'?'Гав!':'Мяу!','beg',{tap(){bark(h)}});
      if(p===2)return cat(h)&&sleeper()&&riders[sleeper()].p===3?here('flop','На книжку!','flop',{tap(){start(h,'flop',2,0)}}):tent.on?here('show','Тени!','show',{tap(){start(h,'show',2,Math.floor(random()*figures))}}):here('tent','Палатка!','tent',{tap(){pitch(1)}});
      if(h==='girl')return here('read','Читать!','book',{tap(){start(h,'read',3,0)}});
      if(h==='dog')return n?here('dig','Копать!','dig',{tap(){start(h,'dig',3,n.i)}}):null;
      return items[0].st===BED?here('loot','Стащить!','loot',{tap(){start(h,'loot',3,0)}}):null
    },
    gauge(){const q=my();return q&&lift.phase===2&&(q.act==='pull'||q.act==='ride'&&!riders[lift.puller])?{value:strength(lift.t),from:.58,to:1,icon:'bunk-lift'}:null},
    tick(dt,push,input){
      if(aim.after>0)aim.after=push>.4?0:aim.after-dt;
      time+=dt;
      for(const h of heroes){const q=riders[h];if(!q)continue;if(!w.body(h)){delete riders[h];continue}
        // Not a word of him for so long: the last one was lost.
        if(!own(h)&&F.length(q)===Infinity&&time-q.heard>14){off(h,false);continue}run(q,dt)}
      toysOn(dt);lifting(dt);
      // Those below are looked at, and whatever flies.
      for(const h of heroes){
        const q=riders[h];if(!q)continue;const near=items.find(i=>i.st===FLY);
        q.look=near?near:up(q)?heroes.map(k=>k!==h&&!up(riders[k])&&w.here(k)?w.body(k):null).filter(b=>b&&inside(b)).sort((a,b)=>gap(a,q.o)-gap(b,q.o))[0]||(aim.on&&h===me()?{x:aim.x,y:0,z:aim.z}:null):null;
        if(aim.on&&h===me())q.look={x:aim.x,y:0,z:aim.z};place(q,dt)
      }
      const some=heroes.some(h=>up(riders[h])),open=heroes.some(h=>riders[h]&&riders[h].act==='slide');
      empty=some?0:empty+dt;if(empty>1.5&&tent.on)pitch(0,false);
      tent.t+=dt;tent.k=clamp(tent.k+(tent.on?dt/1.1:-dt/.5),0,1);
      slide.t=open?0:slide.t+dt;slide.k=clamp(slide.k+(slide.t<2.2?dt/.55:-dt/.45),0,1);
      drive(dt,input);if(aim.on)aiming(dt,input);
      pals(dt);
      // Now and then every owner says again how things are, for whoever has missed it.
      said+=dt;if(said>2.4){said=0;for(const h of heroes){const q=riders[h];if(q&&own(h)&&F.length(q)===Infinity)say(h,max(.01,q.t));else if(!q&&own(h)&&time-left[h]<6)bye(h)}if(host()===me()&&(tent.on||tent.t<3))tell(4,tent.on)}
    },
    jump(){const q=my();if(!q)return false;if(q.act==='beg'){off(q.h);return true}if(q.act==='ride'){start(q.h,'hop',0,0);return true}if(calm.indexOf(q.act)>=0||q.act==='pull')hop(q.h);return true},
    // A finger up there: a place on the bed, or a place on the floor to throw something at.
    tap(p,px){
      const q=my();if(!q)return false;if(q.act==='beg'||q.act==='bonk')return false;
      if(calm.indexOf(q.act)<0)return true;
      let best=60,n=-1;F.spots.forEach((x,i)=>{const d=px({x,y:2.02,z:-.85});if(d<best){best=d;n=i}});
      if(n>=0){if(n!==q.p){going=n;q.idle=0;if(q.act!=='up')start(q.h,'up',q.p,0)}return true}
      const i=next();if(p&&i&&inside(p)&&p.z<-1.4){const c=marks().filter(m=>px({x:m.x,y:.45,z:m.z})<70)[0]||p;shoot(q.h,i.i,c.x,c.z)}
      return true
    },
    things(){
      const list=[];if(my())return list;
      if(room()!==undefined)list.push({x:8.95,y:1.92,z:-1.08,r:64,tap(){w.send(cat(me())?{x:9.1,z:-1.95}:F.foot,()=>{if(!my()&&!w.busy())w.play(enter,{soft:true,name:'bunk-enter'})})}});
      for(const i of items)if(i.st===FLOOR)list.push({x:i.x,y:.1,z:i.z,r:44,tap(){const b=w.lead(),l=gap(b,i)||1;w.send(gap(b,i)<.5?b:{x:i.x+(b.x-i.x)/l*.34,z:i.z+(b.z-i.z)/l*.34},()=>{if(!my()&&i.st===FLOOR&&gap(w.lead(),i)<.9)start(me(),'pick',0,i.i)})}});
      return list
    },
    menu:()=>[{id:'bunk',title:'Верхняя кроватка',icon:'bunk',at:cat(me())?{x:9.1,z:-1.95}:F.foot,off:room()===undefined?'Там уже тесно! Подожди немножко.':'',then(){if(!my()&&!w.busy())w.play(enter,{soft:true,name:'bunk-enter'})}}],
    view(){const q=my();return !q||q.act==='bonk'||q.act==='pick'?null:lens(q)},
    fit(b,h){const q=riders[h];if(q)set(b,q)},
    release(){if(my())off(me())},
    gone(h){const q=riders[h];if(q)off(h,false);if(lift.rider===h)lift.phase=0;if(lift.puller===h)lift.puller=''},
    greet(){
      for(const h of heroes)if(riders[h]&&own(h))say(h,max(.01,riders[h].t));
      if(host()!==me())return;
      if(tent.on)tell(4,1);if(lift.phase===2)tell(3,2,heroes.indexOf(lift.rider),heroes.indexOf(lift.puller),lift.goal,2);
      for(const i of items)if(i.st===FLOOR)tell(2,i.i,FLOOR,-1,i.x,i.z,-1,i.age)
    },
    hear(from,n,a,b,c,d,x,z,t){
      if(n===1){
        const h=heroes[a],act=F.acts[b];if(!h||own(h)||!w.body(h))return;
        if(!act){off(h,false);return}
        const q=riders[h];if(q)q.heard=time;
        if(t<0){if(q&&q.act===act&&q.arg!==d){q.arg=d;q.page=0;emit('page',spot(q))}return}
        if(t>0&&q&&(q.act===act||F.length(q)<Infinity)){if(q.act===act){q.p=c;q.arg=d}return}
        const r=begin(h,act,c,d,t,x,z);if(r)place(r,0)
      }else if(n===2){
        const i=items[a];if(!i)return;
        if(b===FLY)fly(i,heroes[c]||from,d,x,z<0?'':heroes[z],t);else if(b===FLOOR){i.st=FLOOR;i.t=0;i.age=t;i.x=d;i.z=x;i.y=.02;i.by=''}
      }else if(n===3){
        const rider=heroes[b]||'',puller=heroes[c]||'';
        if(a===1){Object.assign(lift,{phase:1,t:0,k:1.25,goal:0,rider,puller,heave:9,weak:false,n:0,clean:true,sway:0});emit('lower',{x:F.lift.x,y:1,z:F.lift.z})}
        else{if(lift.phase!==2)Object.assign(lift,{phase:2,t:0,k:x===2?d:lift.k,rider,puller,n:0});if(x===2)lift.goal=d;else pulled(d,x===1,from)}
      }else if(n===4)pitch(a?1:0,false);
      else if(n===6){const h=heroes[a],q=riders[h];if(q&&own(h)&&calm.indexOf(q.act)>=0&&q.act!=='read')start(h,'crawl',clamp(b,0,3),q.p)}
    }
  };
  function host(){return heroes.find(h=>live(h))}
}
