import {plain} from '../yard/antics.js';
import * as P from '../yard/poses.js';
import {makeArtWire} from './art-wire.js';
import {makeExhibit} from './art-walk.js';
import {lessonPages} from './lesson-pages.js';
// Homework at the desk in the nursery. Whoever sits down there sighs, the exercise book opens (study.js) and he
// does his sums; Lili sits beside him and is glad with him. The others may whisper the answer, and a cat lies
// down right on the page. Whoever sits is `now.who`, the same on every screen; his owner moves him.
// Rules only: no three, no page, no sound, Node plays them. See rules.js beside it.
//
// Art uses the same chair. 8…12 are the drawing controls and 100+ ink offsets.
// Words: 1 who sits down, 2 he gets up, 3 mood, 4 whisper or cat. 5…7: see lesson-pages.js.
export const lessonsMedals=[
  {id:'lessons-five',name:'Пять с плюсом',hint:'Реши пять примеров без единой ошибки!',icon:'lessons-five'},
  {id:'lessons-topic',name:'Знаток',hint:'Выучи тему: решай её верно в разные дни!',icon:'lessons-topic'}
];
const {sin,cos,abs,min,max,PI,exp,hypot,atan2}=Math,heroes=['girl','dog','cat','red'],none=[];
export const seat={x:7.10,z:-4.057,y:.51,heading:-PI/2},at={x:7.78,z:-4.05},beside={x:7.80,z:-3.52};
// The page on the desk, where a cat likes to lie, and the lens: from the corner before him, his face over the book.
export const page={x:6.60,z:-4.057,y:.775};
export const FLY=2.5,lens={x:9.22,y:1.12,z:-3.55};
export const moods=['','right','wrong','eat','again','end'],SIGH=2.1,LIE=5.2;
const ground=.018,soft=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},turn=(a,b)=>atan2(sin(b-a),cos(b-a)),puss=h=>h==='cat'||h==='red';
export function makeLessons({w,nav,emit=()=>{},tell=()=>{},heroOf,taken=()=>false}){
  const now={art:false,who:'',session:0,looking:false,t:0,mood:'',mt:9,open:false,from:null,f:Object.assign({},plain),k:0,far:0,say:0,n:0,low:0,side:0,cheer:0},lie={who:'',t:9,from:null,f:Object.assign({},plain)};
  let asked=0,called=false,time=0,quiet=0,serial=Math.floor(Math.random()*999999);
  const near=b=>!!b&&hypot(b.x-beside.x,b.z-beside.z)<=1.5,retired={};
  const link={w,now,emit,tell,near},pages=lessonPages(link),art=makeArtWire(link),exhibit=makeExhibit(link);
  const me=()=>w.me(),mine=()=>!!now.who&&now.who===me(),own=h=>{const b=w.body(h);return !!b&&!w.away(b)},idx=h=>heroes.indexOf(h);
  const wipe=f=>{for(const n in f)f[n]=0;return f};
  function drop(b,f){if(b&&b.fun===f)b.fun=null}
  function stand(b,p=at){if(!b||w.away(b))return;b.x=p.x;b.z=p.z;b.y=b.floor=ground;b.air=false;b.pace=b.speed=0}
  function sit(h,t=0,session=0,drawing=false){
    const b=w.body(h);if(!b)return;if(now.who&&now.who!==h)off(now.who);
    now.session=session;now.looking=false;now.art=drawing;art.reset();
    Object.assign(now,{who:h,t,mood:'',mt:9,open:false,from:{x:b.x,z:b.z,y:b.y,heading:b.heading},f:Object.assign({},plain),k:0,far:0,say:3,n:0,low:0});emit('sit',{h,drawing,x:seat.x,z:seat.z,mine:h===me()})
  }
  // Up and beside the chair, whenever it is and whoever says so.
  function off(h){
    if(!now.who||now.who!==h)return;const b=w.body(h),was=now.open;
    if(now.art)art.close();pages.reset();now.art=false;now.session=0;now.who='';now.open=false;drop(b,now.f);stand(b);
    if(h===me()&&was)emit('shut');art.reset();if(now.mood==='end'&&h!==me()&&b&&w.away(b)){ungle();glee={h,t:0,f:Object.assign({},plain)}}emit('up',{h,x:at.x,z:at.z,glad:now.mood==='end'})
  }
  function leave(){if(!mine())return;const h=now.who,glad=now.mood==='end';tell(2,idx(h),now.session);off(h);if(glad)w.play(cheer,{soft:true,name:'lessons-break'})}
  function greet(){exhibit.greet();if(mine())tell(1,idx(now.who),min(99,now.t),now.session,now.art?1:0)}
  const GLEE=FLY+1.9;
  function gleeful(f,t,h){
    wipe(f);const on=t>FLY?1:0,u=t-FLY;f.k=min(1,t*4)*min(1,(GLEE-t)*4);f.hx=on?-.05:-.42*soft(t*2);f.hz=on?.10*sin(t*7):.22*sin(t*3.8);f.mouth=on?.7:.35;f.wide=on?0:.6;f.wag=1;f.laugh=on;f.whee=h==='girl'&&on?sin(PI*min(1,u/1.7)):0;f.squash=on?.35*max(0,1-u*4):0;
  }
  // The same face on the screens of the others: where he stands says his own.
  let glee=null;
  function ungle(){if(glee){drop(w.body(glee.h),glee.f);glee=null}}
  function others(dt){
    if(!glee)return;const b=w.body(glee.h);glee.t+=dt;if(!b||!w.away(b)||glee.t>GLEE||now.who===glee.h){ungle();return}
    if(b.fun&&b.fun!==glee.f)return;gleeful(glee.f,glee.t,glee.h);b.fun=glee.f
  }
  // The break: he turns to the lens, his eyes follow the exercise book (lessons-parts.js lets it fly and sit down on
  // his head after FLY seconds), and he jumps for joy. The stick calls it off.
  function* cheer(k){
    const b=w.lead(),f=Object.assign({},plain),front={x:lens.x-.25,z:lens.z-.2};let t=0;now.cheer=1;
    try{
      while(t<GLEE){
        const dt=yield;t+=dt;k.rest(b,dt);k.face(b,front,dt,8);gleeful(f,t,heroOf(b));b.fun=f;
        if(t>FLY)b.y=ground+.13*abs(sin((t-FLY)*PI*2.2));
      }
    }finally{now.cheer=0;if(b.fun===f)b.fun=null;if(b.y>ground)b.y=b.floor=ground}
  }
  function feel(what,told=true){
    if(what==='ask'){if(now.mood==='end'&&mine())tell(3,idx(now.who),0,now.session);now.mood='';return}
    if(!now.who||moods.indexOf(what)<1)return;now.mood=what;now.mt=0;now.n++;emit('mood',{what,h:now.who,x:seat.x,z:seat.z});if(told&&mine())tell(3,idx(now.who),moods.indexOf(what),now.session)
  }
  // ---- Somebody comes to him
  function visit(h){
    if(!now.who||h===now.who)return;const b=w.body(h);
    if(puss(h)){if(!b)return;lie.who=h;lie.t=0;lie.from={x:b.x,z:b.z,heading:b.heading};lie.f=Object.assign({},plain);emit('lie',{h,x:page.x,z:page.z,mine:mine()})}
    else emit('tip',{h,x:beside.x,z:beside.z,mine:mine()})
  }
  function rise(){const h=lie.who;if(!h)return;lie.who='';const b=w.body(h);drop(b,lie.f);stand(b,beside)}
  function* go(k,drawing=false){yield* k.bring(w.lead(),at,2.3);yield* k.look(w.lead(),seat,.15);if(now.who)return;serial=serial%999999+1;sit(me(),0,serial,drawing===true);greet()}
  const draw=()=>w.play(function* (k){yield* go(k,true)},{soft:true,name:'lessons-art'});
  const drawCard={id:'lessons-art',title:'Рисовать за столом',icon:'paint',go:draw};
  function* look(k){
    const h=now.who,session=now.session,b=w.lead();
    // Leave Lili her usual spot, and room between friends even if they arrive together.
    const spot=me()==='dog'?beside:me()==='cat'?{x:7.86,z:-4.58}:me()==='red'?{x:8.47,z:-3.84}:{x:8.35,z:-4.53};
    if(!h||!session||!(yield* k.bring(b,spot,2.3,.1)))return;
    yield* k.look(b,seat,.2);
    if(h===now.who&&session===now.session)(now.art?art:pages).look()
  }
  function* come(k){const b=w.lead();yield* k.bring(b,beside,2.3,.14);yield* k.look(b,seat,.2);if(!now.who)return;visit(me());tell(4,idx(me()));quiet=time+6}
  // Lili, if nobody plays her, sits beside him until he is ready.
  function* watch(k){
    const b=w.body('dog');if(!(yield* k.bring(b,beside,2.1,.14)))return;const f=Object.assign({},plain,{k:0});
    try{b.fun=f;while(now.who){const dt=yield;f.k=min(1,f.k+dt*4);k.rest(b,dt);k.face(b,seat,dt,6);const j=now.mt<1.2&&(now.mood==='right'||now.mood==='end');f.sit=1;f.wag=1;f.mouth=j?.7:.25;f.hz=now.mood==='wrong'&&now.mt<1.6?.32:.10*sin(time*1.3)}}
    finally{if(b.fun===f)b.fun=null}
  }

  // ---- How they sit there
  function pose(b,h,f,t,mood,mt){
    wipe(f);const k=f.k=soft(t/.35),n=time,sigh=t>.6&&t<SIGH?sin(PI*(t-.6)/(SIGH-.6)):0,glad=mt<1.1&&(mood==='right'||mood==='end')?sin(PI*mt/1.1):0,sorry=mt<1.5&&mood==='wrong'?sin(PI*mt/1.5):0,joy=mood==='end'?1:0;
    // A slip is a small number of its own, each time another one: the forehead comes down on the page and jumps up
    // again, everything turns before the eyes, or it is all blown away with one breath.
    const act=mood==='wrong'&&mt<1.7?1+now.n%3:0,u=mt/1.7,bonk=act===1?u<.22?soft(u/.22):u<.34?1-.35*sin(PI*(u-.22)/.12):u<.6?1:1-soft((u-.6)/.4):0,dizzy=act===2?sin(PI*u):0,blow=act===3?sin(PI*min(1,u*1.2)):0;
    if(h==='girl'){
      P.sit(f,{seat:seat.y-ground,lean:.16+.34*sigh-.2*glad});const scribble=glad||sigh?0:1;
      P.hands(f,.13,.82+.33*glad,.30+.05*sigh-.12*glad,0);f.rx+=.02*sin(n*9)*scribble;f.rz+=.012*sin(n*13)*scribble;
      f.hx=.28+.34*sigh-.35*glad+.52*bonk-.10*blow;f.lean+=.30*bonk;f.hz=.07*sin(n*.9)+.42*dizzy*sin(mt*11);f.puff=max(.8*sigh,blow);f.shut=sigh>.5||bonk>.7||dizzy>.5?1:0;f.laugh=max(glad,act&&u>.62?.8*sin(PI*(u-.62)/.38):0);f.mouth=.5*glad+.4*dizzy;f.whee=joy*glad;f.tongue=dizzy
    }else{
      f.sit=1;f.hx=.22+.3*sigh-.25*glad;f.hx+=.55*bonk-.12*blow;f.bow=.45*bonk;f.hz=.10*sin(n*1.1)+.55*dizzy*sin(mt*11);f.wag=h==='dog'?.4+glad:0;f.mouth=.15+.7*glad+.6*dizzy;f.tongue=dizzy;f.puff=blow;f.shut=sigh>.55||bonk>.7||dizzy>.5?1:0;f.droop=max(sigh,.7*bonk);f.wide=act&&bonk<.3&&!dizzy?sorry:0
    }
    return k
  }
  function tick(dt){
    time+=dt;now.mt+=dt;others(dt);
    if(now.who){
      const h=now.who,b=w.body(h);if(!b)off(h);
      else{
        now.t+=dt;pose(b,h,now.f,now.t,now.mood,now.mt);b.fun=now.f;
        if(own(h)){
          const u=soft(now.t/.5),q=now.from,up=h==='girl'?ground:seat.y,hop=now.mt<1.1&&now.mood!=='wrong'&&(now.mood==='right'||now.mood==='end')?.07*abs(sin(now.mt*PI*2)):0;
          b.x=q.x+(seat.x-q.x)*u;b.z=q.z+(seat.z-q.z)*u;b.y=q.y+(up-q.y)*u+.30*sin(PI*min(1,now.t/.5))+hop;b.heading+=turn(b.heading,seat.heading)*(1-exp(-dt*12));b.floor=b.y;b.air=false;b.pace=b.speed=0;
          if(h===me()&&now.t>SIGH&&!now.open){now.open=true;if(now.art)emit('art-open');else{emit('open');pages.faces()}}
          // His word may be lost: once more after a while.
          if(h===me()&&now.t>now.say){now.say=now.t+12;greet()}
        }else{now.far=now.t>1.5&&hypot(b.x-seat.x,b.z-seat.z)>.6?now.far+dt:0;if(now.far>.8)off(h)}
      }
    }
    if(now.who)(now.art?art:pages).tick();
    if(lie.who){
      const b=w.body(lie.who),f=lie.f;lie.t+=dt;if(!b||!now.who||lie.t>LIE)rise();
      else{
        const u=soft(lie.t/.6);wipe(f);f.k=soft(lie.t/.4);f.sit=.4;f.low=u;f.shut=lie.t>1.2?1:0;f.hz=.2*sin(time*1.5);f.wag=.4;b.fun=f;
        if(own(lie.who)){const q=lie.from;b.x=q.x+(page.x-q.x)*u;b.z=q.z+(page.z-q.z)*u;b.y=ground+(page.y-ground)*u+.35*sin(PI*min(1,lie.t/.6));b.heading+=turn(b.heading,0)*(1-exp(-dt*8));b.floor=b.y;b.air=false;b.pace=b.speed=0}
      }
    }
    asked-=dt;const d=w.body('dog');
    if(now.who&&now.who!=='dog'&&asked<=0&&d&&w.aide&&now.t>1){asked=1.5;if(w.alone(d)&&!taken(d)&&!w.aide.busy('dog'))w.aide.start(watch,'dog',{name:'lessons'})}
    // Once in a stay one hears of it, and never again.
    if(!called&&!now.who&&time>80&&w.room()==='playroom'&&!w.busy()){called=true;emit('call',{x:at.x,z:at.z})}
  }
  const start={id:'lessons-go',label:'Уроки!',icon:'study',at,range:1.15,bias:.1,soft:true,scene:go},pro={id:'lessons-visit',at:beside,range:1.5,bias:-.2,soft:true,scene:come};
  const peek={id:'lessons-look',label:'Заглянуть',icon:'eye',at:beside,look:seat,range:1.5,bias:-.95,soft:true,soon:true,scene:look};
  function prank(){pro.label=puss(me())?'Лечь на тетрадку!':'Шепнуть ответ';pro.icon=puss(me())?'lessons-lie':'lessons-tip';return pro}
  return {now,lie,feel,leave,visit,pages,art,exhibit,
    offers(b){
      if(!now.who)return [start];
      if(mine())return none;
      return now.session?[peek]:time<quiet?none:[prank()]
    },
    extras(b){
      if(w.ordered())return none;
      const more=exhibit.extras(b);
      if(!now.who&&hypot(b.x-at.x,b.z-at.z)<=1.15)more.unshift({id:'lessons-art',label:'Рисовать',icon:'paint',tap:draw});
      if(now.art||!now.session||mine()||time<quiet||!near(b))return more;
      const o=prank();return [{id:o.id,label:o.label,icon:o.icon,tap:()=>w.play(come,{soft:true,name:o.id})}]
    },
    prompt:()=>mine()&&!now.open?{id:'lessons-up',label:'Встать',icon:'study',at:seat,tap:leave}:null,
    busy:()=>exhibit.e.watching||mine()||now.looking||!!lie.who&&lie.who===me(),has(b){const h=heroOf(b);return !!h&&(h===now.who||h===lie.who||now.looking&&h===me())},
    tick,jump(){if(now.looking){(now.art?art:pages).close();return true}if(lie.who&&lie.who===me()){rise();return true}if(!mine())return false;leave();return true},
    release(){ungle();exhibit.release();(now.art?art:pages).close();if(mine())leave();if(lie.who&&own(lie.who))rise()},
    gone(h){exhibit.gone(h);art.gone(h);pages.gone(h);if(glee&&glee.h===h)ungle();if(h===now.who)off(h);if(h===lie.who)rise()},
    greet,
    hear(from,n,i,v=0,...rest){
      if(n===11||n===12){exhibit.hear(from,n,i);return}
      if(n>=8){if(now.art)art.hear(from,n,i,v,...rest);return}
      if(n>=5){if(!now.art)pages.hear(from,n,i,v,...rest);return}
      const h=heroes[i];if(!h||h!==from||h===me())return;
      // Two sat down at the same moment: the first in the row stays.
      if(n===1){
        const session=rest[0]||0;
        if(!w.live(h)||!Number.isInteger(session)||session<0||session>999999||session&&session===retired[h])return;
        if(now.who===h){if(now.session===session)return;retired[h]=now.session;off(h)}
        if(mine()){if(idx(me())<i)return;off(me())}sit(h,v,session,rest[1]===1)
      }else if(n===2){
        // A lost connection may resume the very same lesson. Only an explicit goodbye retires it.
        if(v)retired[h]=v;if(v===now.session)off(h)
      }
      else if(n===3){if(now.who===h&&(!rest[0]||rest[0]===now.session))feel(v===0?'ask':moods[v],false)}else if(n===4)visit(h)},
    nameless:b=>(mine()||now.looking)&&b===w.body(now.who),
    view(){
      if(exhibit.e.lens||exhibit.e.project)return exhibit.view();
      if(now.cheer){const tall=me()==='girl';return {x:lens.x,y:tall?1.32:lens.y,z:lens.z,tx:7.72,ty:tall?1.08:.80,tz:-4.05,fov:tall?70:58,time:.55,follow:5}}
      if(!mine()&&!now.looking)return null;const u=min(1,now.t/1.2),tall=now.who==='girl';
      // In the gap between the desk and the wardrobe. When the cookies lie in it the book is high: the lens looks
      // lower, so that his face stays over it. A phone that lies on its side has the book on the right, and him on the left.
      const low=now.side?0:now.low?.42:0,left=now.side?.62:0;
      return {x:6.39,y:(tall?1.54:1.64)-.08*u,z:-3.225,tx:7.10+.75*left,ty:(tall?.82:.94)-low-(now.side?.10:0),tz:-4.02+.67*left,fov:tall?68:72,time:.7,follow:4}
    },
    menu(){
      // As a scene and not with `at`: on her way she would pick up a toy and forget the lessons.
      if(!now.who||mine())return [{id:'lessons',title:'Уроки',icon:'study',go:()=>{if(!w.play(go,{soft:true,name:'lessons-go'}))emit('book')}},drawCard];
      const cards=[{id:'lessons',title:'Уроки',icon:'study',go:()=>emit('book')}];
      if(now.session)cards.push({id:peek.id,title:now.art?'Заглянуть в альбом':'Заглянуть в тетрадку',icon:peek.icon,mates:[{hero:now.who}],go:()=>w.play(look,{soft:true,name:peek.id})});
      return cards
    }}
}
