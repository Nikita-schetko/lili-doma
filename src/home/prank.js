import {turn} from '../navigation.js';
import {act,last,soften,fresh} from './shelf-films.js';
import {go,bump,hold,mix} from '../nook-acts.js';

// What the small jokes of hall.js and blocks.js have in common: short films that every screen plays by itself, and
// soft things that are taken, thrown and land on a head. Rules only: no three, no page, Node plays them.
const {PI,sin,cos,abs,min,max,hypot,atan2,floor}=Math,ground=.018;
export const heroes=['girl','dog','cat','red'],puss=h=>h==='cat'||h==='red',gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const both=(f,half,y,z)=>{f.right=f.left=1;f.rx=-half;f.lx=half;f.ry=f.ly=y;f.rz=f.lz=z};
export const hands=both;

// ---- Films of its own, beside those of shelf-films.js. The place in the list goes over the network.
const own={flick:.75,toss:.8,kick:1.1,chomp:.8,snap:1.2,cheer:1.6,listen:1.7,shrug:1.6,throw:.55,stretch:1.4,pat:1.2,charge:.9,hide:1.7,wait:1.0,buried:2.6};
export const kinds=['','flick','toss','kick','chomp','snap','cheer','listen','shrug','throw','stretch','pat','charge','bonk','oi','laugh','sly','wobble','proud','slip','shake','whoops','spy','bump','hide','wait','buried'];
export const time=k=>own[k]||last[k]||0;
// A paw that has to reach higher than it can goes up with all of him: how high the body is at that moment.
export const hop=(h,t,y)=>{const reach=h==='girl'?1.45:h==='dog'?.82:.70;return max(0,y-reach)*bump(t,.02,.6)};
function film(k,h,t,f,arg){
  const girl=h==='girl',dog=h==='dog';
  if(k==='flick'){
    const u=hold(t,0,.62,.12,.2),y=min(girl?1.42:dog?.70:.60,arg||1.05);
    if(girl){f.right=u;f.rx=-.07;f.ry=y;f.rz=.27;f.flat=1;f.hx=-.15}else{f.rear=u;f.paw=u;f.px=-.02;f.py=y;f.pz=.24;f.hx=-.35*u;f.wag=1}f.wide=.4*u
  }else if(k==='toss'){
    // Down with it, and up in the air.
    const a=hold(t,0,.22,.12,.08),b=bump(t,.18,.62);
    if(girl){both(f,.10,.74+.62*go(t,.16,.34)-.4*go(t,.5,.8),.28);f.squash=-.3*a+.3*b;f.hx=-.35*b}else if(dog){f.bow=.6*a;f.hx=.4*a-.75*b;f.squash=-.25*a+.35*b;f.mouth=.3*b}else{f.sit=.4;f.paw=1;f.px=0;f.py=.10+.46*b;f.pz=.24;f.hx=-.4*b;f.squash=-.2*a}
    f.wag=1;f.wide=.5
  }else if(k==='kick'){f.back=dog?1:0;f.kick=dog?1:0;f.laugh=girl?1:0;f.shut=1;f.mouth=.35+.2*sin(t*20);f.hz=.12*sin(t*24);f.twist=dog?0:0}
  else if(k==='chomp'){f.shut=1;f.mouth=.55*abs(sin(t*13));f.tongue=girl?0:go(t,.5,.7);f.hx=-.1}
  // Something hard, or his own paw.
  else if(k==='snap'){f.shut=t<.3?1:0;f.mouth=.8*bump(t,.02,.3);f.wide=go(t,.3,.4);f.hx=-.35*bump(t,.25,.8);f.hz=.3*sin(t*26)*bump(t,.3,1);f.droop=.6*go(t,.4,.7)}
  else if(k==='cheer'){const u=hold(t,0,1.5,.15,.3),r=sin(t*15);f.mouth=.7*u;f.wag=1;f.squash=.16*r*u;if(girl){both(f,.24,1.34+.06*r,.10);f.right=f.left=u;f.laugh=.7*u}else{f.rear=.8*u;f.paw=u;f.px=-.05;f.py=(dog?.62:.50)+.05*r;f.pz=.20;f.hx=-.3*u}}
  else if(k==='listen'){f.hz=.42*hold(t,0,.8,.15)-.42*hold(t,.8,1.6,.15);f.wide=.7;f.hx=-.12;f.neck=.3;if(girl){f.right=hold(t,0,1.6,.2);f.rx=-.13;f.ry=1.20;f.rz=.02;f.flat=1}}
  else if(k==='shrug'){const v=hold(t,0,1.5,.2,.3);f.hz=.34*v;f.wide=.5*v;if(girl){both(f,.36,1.02,.14);f.right=f.left=v;f.flat=1;f.squash=-.1*v}else f.hx=-.16*v}
  else if(k==='throw'){const a=hold(t,0,.2,.1,.06),b=bump(t,.16,.5);if(girl){f.right=1;f.rx=-.12;f.ry=mix(1.30,1.0,go(t,.18,.34));f.rz=mix(-.02,.34,go(t,.18,.3))}else{f.hx=.35*a-.5*b;f.hy=.7*a-.5*b;f.mouth=.5*b;f.neck=.4*b}f.wag=1}
  else if(k==='stretch'){const u=hold(t,0,1.3,.25,.3);f.yawn=hold(t,.05,1.0,.2,.3);f.shut=.8*u;if(girl){both(f,.26,1.36,.02);f.right=f.left=u;f.squash=.2*u}else{f.bow=u;f.wag=u}}
  else if(k==='pat'){const s=sin(t*11);if(girl){f.right=1;f.rx=-.08+.05*s;f.ry=.45;f.rz=.36;f.lean=.5;f.flat=1;f.laugh=.4}else{f.paw=1;f.px=.05*s;f.py=.24;f.pz=.32;f.bow=.3;f.wag=1}}
  else if(k==='charge'){const a=1-go(t,.42,.55);f.bow=.75*a;f.hx=.3*a;f.wide=1;f.wag=1;f.squash=-.2*a+.3*(1-a);f.mouth=.6*(1-a);if(girl){f.lean=.5*a;f.fist=1;both(f,.2,.8+.3*(1-a),.12+.2*(1-a))}}
  // It will come down in a moment: one cannot look, one looks after all. He who has built it holds his breath.
  else if(k==='hide'){
    const u=hold(t,0,1.65,.14,.2),peek=hold(t%1.0,.55,.85,.1);f.shut=.95*u*(1-peek);f.squash=-.2*u;f.droop=.8*u;f.hz=.06*sin(t*19)*u;
    if(girl){f.shield=u;f.hx=.1*u}else{f.bow=dog?.55*u:0;f.sit=dog?0:u;f.paw=u;f.px=.03;f.py=(dog?.30:.27)-.05*peek;f.pz=dog?.40:.20;f.hx=(dog?.35:.25)*u}
  }else if(k==='wait'){
    const u=hold(t,0,1,.1,.1);f.wide=u;f.hx=-.5*u;f.mouth=.3*u*go(t,.3,.6);f.neck=.5*u;f.squash=.22*u+.03*sin(t*40)*u;f.puff=.6*u;f.droop=.3*u;
    if(girl){both(f,.095,.99,.12);f.right=f.left=u;f.flat=1}else if(dog)f.wag=0;else f.sit=0
  }else if(k==='buried'){
    // Down on the bottom under all of it. One eye. Stars. And then he has to laugh.
    const d=go(t,.12,.3)*(1-go(t,2.35,2.6)),dizzy=hold(t,.55,1.5,.15,.3),l=go(t,1.45,1.7)*(1-go(t,2.4,2.6));
    f.squash=-.75*bump(t,.02,.34)-.35*bump(t,.40,.62);f.shut=hold(t,.05,.75,.04,.12);f.wide=.9*dizzy;f.hz=.34*sin(t*11)*dizzy+.14*sin(t*15)*l;f.hy=.24*cos(t*11)*dizzy;f.mouth=.35*dizzy+.6*l;f.droop=.8*d*(1-l);f.hx=.18*d*(1-l)-.22*l;
    if(girl){f.seat=d;f.laugh=l;f.right=hold(t,.3,1.45,.15,.2);f.rx=-.07;f.ry=1.24;f.rz=.05;f.flat=1}else{f.sit=d;f.wag=l;if(!dog)f.puff=.5*dizzy;f.shut=max(f.shut,.7*l)}
  }
}

// `op`: the number under which these films travel. `pose(h,f,d,b)` of the game writes what he does as long as it lasts.
export function makeFilms({w,emit,tell,op,pose=()=>false}){
  const doing={},films={},wants={},idx=h=>heroes.indexOf(h);
  function begin(h,kind,loud=false,arg=0){
    const b=w.body(h);if(!time(kind)||!b||!w.here(h))return;doing[h]={kind,t:0,arg,y:b.y};
    if(loud)tell(op,idx(h),kinds.indexOf(kind),arg);emit('film',{h,kind,x:b.x,y:b.y,z:b.z})
  }
  function dress(dt){
    for(const h of heroes){
      const b=w.body(h),d=doing[h];if(!b){delete films[h];delete doing[h];continue}
      if(d&&(d.t+=dt)>=time(d.kind)){delete doing[h]}
      let f=films[h];if(b.fun&&b.fun!==f)continue;
      const o=wants[h]||(wants[h]=fresh());for(const n in o)o[n]=0;
      const q=doing[h];let want=pose(h,o,q,b)?o:null;
      if(q){if(!want||q.kind!=='chomp'&&q.kind!=='snap')for(const n in o)if(!want||n!=='hip'&&n!=='hipy'&&n!=='hipz'&&n!=='feet'&&n!=='bend')o[n]=0;want=o;if(own[q.kind])film(q.kind,h,q.t,o,q.arg);else act(q.kind,h,q.t,o,{side:1,high:q.arg||undefined})}
      if(want)want.k=1;if(!f){if(!want)continue;f=films[h]=fresh()}
      if(soften(f,want,dt))b.fun=f;else if(b.fun===f)b.fun=null
    }
  }
  return {doing,films,begin,dress,
    hear(from,a,b,c){const h=heroes[a],y=h&&w.body(h);if(y&&w.away(y)&&kinds[b])begin(h,kinds[b],false,c)},
    drop(h){const b=w.body(h),f=films[h];if(b&&f&&b.fun===f)b.fun=null;delete films[h];delete doing[h]}}
}

// ---- Soft things. Each is a row with an order, the higher one wins on every screen.
export const HOME=0,HELD=1,FLY=2,FLOOR=3,HAT=4;
const wear=4.2,lies=24;
// `homes`: [{x,y,z}] where they live. `op`: the number of their rows.
export function makeToss({w,nav,emit,tell,op,homes,random,films,inside}){
  const items=homes.map((o,i)=>({i,ord:0,kind:HOME,who:'',x:o.x,y:o.y,z:o.z,t:9,T:.5,from:null,at:-99,heard:0})),plans={};
  let now=0,said=0;
  const idx=h=>heroes.indexOf(h),live=h=>w.here(h)&&w.live(h),first=()=>heroes.filter(live)[0],keeper=o=>{const h=heroes[o.ord%4];return live(h)?h:first()};
  const rank=o=>(floor(o.ord/4)+1)*4+max(0,idx(w.me())),mine=h=>{const b=w.body(h);return !!b&&!w.away(b)};
  const held=h=>items.find(o=>o.kind===HELD&&o.who===h)||null;
  function where(o,p={}){
    const b=o.who&&w.body(o.who);
    if(o.kind===HOME){p.x=homes[o.i].x;p.y=homes[o.i].y;p.z=homes[o.i].z}
    else if(o.kind===HELD&&b){const f=o.who==='girl'?.26:o.who==='dog'?.40:.30;p.x=b.x+sin(b.heading)*f;p.z=b.z+cos(b.heading)*f;p.y=b.y+(o.who==='girl'?.86:o.who==='dog'?.56:.26)}
    else if(o.kind===HAT&&b){p.x=b.x;p.z=b.z;p.y=b.y+(o.who==='girl'?1.44:o.who==='dog'?.80:.56)}
    else if(o.kind===FLY){const u=min(1,o.t/o.T),a=o.from;p.x=a.x+(o.x-a.x)*u;p.z=a.z+(o.z-a.z)*u;p.y=a.y+((o.goal?.5:.06)-a.y)*u+4*.42*u*(1-u)}
    else{p.x=o.x;p.y=.05;p.z=o.z}
    return p
  }
  function apply(o,kind,who,x,z){
    const from=where(o),was=o.kind,h=o.who;o.from=from;o.kind=kind;o.who=who;o.x=x;o.z=z;o.t=0;o.at=now;o.goal='';
    if(kind===FLY){o.T=.42+.09*hypot(x-from.x,z-from.z);o.goal=who;o.who=h;o.by=h}
    if(kind===HAT&&w.body(who))films.begin(who,'bonk');
    emit('item',{i:o.i,kind,was,x:from.x,y:from.y,z:from.z,h:kind===FLY?h:who})
  }
  const row=o=>{o.at=now;tell(op,o.i,o.ord,o.kind,max(0,idx(o.kind===FLY?o.goal:o.who)),o.x,o.z,o.kind===FLY?o.goal?1:0:0)};
  function set(o,kind,who='',x=0,z=0){o.ord=rank(o);apply(o,kind,who,x,z);row(o)}
  const spot=(x,z)=>{if(nav.valid(x,z,.12))return {x,z};for(let d=.08;d<1.2;d+=.08)for(let i=0;i<8;i++){const p={x:x+sin(i*.785)*d,z:z+cos(i*.785)*d};if(nav.valid(p.x,p.z,.12))return p}return {x,z}};
  function take(h,o){if(held(h)||!mine(h)||o.kind===HELD||o.kind===FLY)return false;const b=w.body(h);films.begin(h,'pat',true);set(o,HELD,h,b.x,b.z);return true}
  // Straight ahead, and if somebody is there, at him.
  function fling(h,aim){
    const o=held(h),b=w.body(h);if(!o||!b)return;let best=aim||'',d=9;
    if(!best)for(const q of heroes){const c=w.body(q);if(q===h||!c||!w.here(q)||w.other(c))continue;const g=gap(b,c),a=abs(turn(b.heading,atan2(c.x-b.x,c.z-b.z)));if(g<3.4&&a<.62&&g<d){d=g;best=q}}
    films.begin(h,'throw',true);
    if(best){const c=w.body(best);set(o,FLY,best,c.x,c.z);return}
    let x=b.x,z=b.z;for(let g=.35;g<2.4;g+=.12){const u=b.x+sin(b.heading)*g,v=b.z+cos(b.heading)*g;if(!nav.valid(u,v,.12))break;x=u;z=v}set(o,FLY,'',x,z)
  }
  // A free friend does not take it lying down: he picks it up and throws it back.
  function answer(h,o){
    w.aide.start(function*(k){
      const b=w.body(h);yield* k.wait(1.5+random()*.8);if(o.kind!==FLOOR)return;if(!(yield* k.bring(b,o,2.2,.34,6))||o.kind!==FLOOR)return;take(h,o);yield* k.wait(.5);
      const c=w.lead();if(!c)return;yield* k.bring(b,()=>({x:c.x+(b.x-c.x)/(gap(b,c)||1)*1.5,z:c.z+(b.z-c.z)/(gap(b,c)||1)*1.5}),2.2,.25,3);yield* k.look(b,c,.35);if(held(h)===o)fling(h,w.me());yield* k.wait(.6)
    },h,{name:'toss-back'})
  }
  function tick(dt){
    now+=dt;
    for(const o of items){
      o.t+=dt;const boss=keeper(o)===w.me();
      if((o.kind===HELD||o.kind===HAT)){
        const b=w.body(o.who);if(b){o.x=b.x;o.z=b.z}
        if(!b||!w.here(o.who)||w.other(b)){if(b?mine(o.who):boss){const p=spot(o.x,o.z);set(o,FLOOR,'',p.x,p.z)}else if(o.t>9){o.kind=FLOOR;o.who='';o.t=0}continue}
        if(o.kind===HAT&&o.t>wear&&mine(o.who)){const h=o.who,p=spot(b.x+sin(b.heading+1.3)*.4,b.z+cos(b.heading+1.3)*.4);films.begin(h,'shake',true);set(o,FLOOR,'',p.x,p.z);if(w.alone(b))answer(h,o)}
        else if(o.kind===HAT&&o.t>wear+3){o.kind=FLOOR;o.who='';o.t=0}
      }else if(o.kind===FLY&&o.t>=o.T){
        if(boss){
          const c=o.goal&&w.body(o.goal);
          // He has gone out of the way: past him.
          if(c&&w.here(o.goal)&&!w.other(c)&&gap(c,o)<.62&&!items.some(q=>q.kind===HAT&&q.who===o.goal)){const by=o.by;set(o,HAT,o.goal,c.x,c.z);if(by&&mine(by))films.begin(by,'laugh',true);emit('hit',{h:o.goal,by})}
          else{const p=spot(o.x,o.z);set(o,FLOOR,'',p.x,p.z);const f=heroes.find(h=>{const b=w.body(h);return b&&w.alone(b)&&!w.other(b)&&inside(b)&&h!==o.by});if(f&&o.by===w.me())answer(f,o)}
        }else if(o.t>o.T+2){o.kind=FLOOR;o.who='';o.t=0}
      }else if(o.kind===FLOOR&&o.t>lies&&boss){if(heroes.some(h=>live(h)&&w.body(h)&&gap(w.body(h),o)<1.1))o.t=lies-5;else set(o,HOME)}
    }
    if((said-=dt)<=0){said=1.7;const o=items.filter(o=>o.ord&&keeper(o)===w.me()&&(o.kind!==HOME||now-o.at<9)&&o.kind!==FLY).sort((a,b)=>a.heard-b.heard)[0];if(o){o.heard=now;const at=o.at;row(o);o.at=at}}
  }
  return {items,tick,where,take,fling,held,set,row,
    offers(b,label,icon){
      const h=w.me(),q=held(h),out=[];if(b.y>.3&&b.floor>.1)return out;
      if(q){out.push({id:'toss-throw',label:'Кидай!',icon,at:b,range:9,far:true,bias:-40,tap(){fling(h)}});return out}
      for(const o of items)if(o.kind===HOME||o.kind===FLOOR&&o.t>.3)out.push({id:'toss-take-'+op,label,icon,at:{x:o.kind===HOME?homes[o.i].sx||o.x:o.x,z:o.kind===HOME?homes[o.i].sz||o.z:o.z},range:.62,bias:.22,soft:true,scene:function*(k){
        const me=w.lead();if(o.kind===FLOOR)yield* k.bring(me,o,2,.36,2);yield* k.look(me,o.kind===HOME?homes[o.i]:o,.12);take(w.me(),o);yield* k.wait(.3)}});
      return out
    },
    gone(h){for(const o of items)if((o.kind===HELD||o.kind===HAT)&&o.who===h&&(keeper(o)===w.me()||first()===w.me())){const p=spot(o.x,o.z);set(o,FLOOR,'',p.x,p.z)}},
    greet(){for(const o of items)if(o.ord&&o.kind!==FLY&&keeper(o)===w.me())row(o)},
    hear(i,ord,kind,who,x,z,goal){
      const o=items[i];if(!o||kind<0||kind>4)return;if(!(ord>o.ord)){if(ord<o.ord&&keeper(o)===w.me()&&now-o.at>.6)row(o);return}
      const h=kind===HELD||kind===HAT?heroes[who]:kind===FLY&&goal?heroes[who]:'';o.ord=ord;if(o.kind===kind&&o.who===h&&hypot(o.x-x,o.z-z)<.05)return;apply(o,kind,h,x,z)
    }}
}
export const flat=ground;
