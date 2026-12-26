// What falls from the kitchen shelves. Rules only: no three, no page, no sound, Node plays them, see
// tests/home-shelf.mjs. Models, pictures and sounds are in shelf-parts.js, the acting is in shelf-films.js.
//
// Eight things stand on the table, on the cooker, on the worktop and on the top shelf. A cat sits beside them,
// Lili stands before them on her hind legs, and one of them goes over the edge: the button is held, the thing
// creeps, let go in the green and it falls just so. Held too long it falls as well, only on somebody's head.
// Whoever is below may catch it. What lies on the floor is a toy of its own. The girl has a broom, and without
// her the broom comes by itself after a while. Nobody has less for anything, there is no score.
//
// A thing belongs to nobody. Its state is a row with an order, the higher order wins on every screen, so two who
// touch it at once come out the same. What follows from a row (it falls, lands, on whom) every screen plays alike.
import {clamp,turn} from '../navigation.js';
import {acts as kinds,last,still,cues,act as play,perch,beg,hide,sweeping,worn,soften,fresh} from './shelf-films.js';
const {PI,sin,cos,min,max,abs,hypot,atan2,floor}=Math;
export const heroes=['girl','dog','cat','red'];
// The broom leans in the corner beside the fridge.
export const corner={x:2.86,z:-1.42};
export const HOME=0,FALL=1,FLOOR=2,WORN=3;
export const CUP=0,SPOON=1,LID=2,FLOUR=3,COOKIES=4,MILK=5,POT=6,PEAS=7;
const ground=.018,W=-PI/2,E=PI/2,puss=h=>h==='cat'||h==='red',gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
// The green part of the scale, and how much of it a second takes.
export const green=[.62,.93],pace=.40;
// How long flour stays in a coat, how long the kitchen is quiet before the broom comes by itself.
const white=15,quietly=26,catching=1.0;

// `x,y,z` where it stands, `dx` which way it goes over the edge, `way` how far, `r` and `h` its size, `land` where it
// comes down. `cat` and `dog`: where they are meanwhile. `side`: on which side of the cat it is, 1 is his left.
const top=.908,high=1.972,board=.781;
const seats={table:{x:3.90,y:board,z:-3.125,h:E},cooker:{x:5.868,y:top,z:-3.14,h:W},shelf:{x:6.088,y:high,z:-1.98,h:W},corner:{x:5.865,y:top,z:-1.16,h:W}};
const thing=(id,place,x,y,z,way,r,h,side)=>{
  const east=place==='table',up=place==='shelf',s=seats[place],q=up?W+side*.86:s.h;
  return {id,place,x,y,z,dx:east?1:-1,way,r,h,side,land:{x:east?4.50:up?5.18:5.22,z},cat:{x:s.x,y:s.y,z:s.z,h:q},
    dog:east?{x:4.405,z:z+.07,h:W}:up?{x:5.34,z,h:E}:{x:5.36,z:z-.07,h:E},rim:east?4.12:up?5.972:5.62}
};
export const things=[
  thing('cup','corner',5.735,top,-1.325,.115,.052,.10,-1),
  thing('spoon','corner',5.725,top,-.995,.105,.030,.03,1),
  thing('lid','cooker',5.794,1.088,-3.401,.18,.135,.05,-1),
  thing('flour','shelf',6.086,high,-1.725,.114,.066,.18,1),
  thing('cookies','table',4.005,board,-3.300,.115,.10,.06,1),
  thing('milk','table',4.012,board,-2.950,.105,.055,.19,-1),
  thing('pot','cooker',5.794,.922,-3.401,.174,.137,.16,-1),
  thing('peas','shelf',6.090,high,-2.235,.118,.055,.16,-1)
];
// He who faces east has his left hand north.
things[COOKIES].side=1;things[MILK].side=-1;
const counter=[LID,POT,PEAS,FLOUR,CUP,SPOON],table=[COOKIES,MILK],group=i=>things[i].place==='table'?table:counter;
// Which of them one can knock about with a paw, or wear.
const kicked=[CUP,SPOON,LID,POT],food=[COOKIES,MILK];

export const shelfMedals=[
  {id:'shelf-sly',name:'Это не я!',hint:'Отпусти лапу в зелёном три раза подряд!',icon:'shelf-paw'},
  {id:'shelf-all',name:'Ураган на кухне',hint:'Столкни на пол всё-всё, до последней ложки!',icon:'shelf'},
  {id:'shelf-catch',name:'Вот так ловкач!',hint:'Поймай то, что падает!',icon:'shelf-catch'}
];

export function makeShelf({w,nav,random=Math.random,emit,tell,taken,heroOf}){
  const q=things.map((o,i)=>({i,kind:HOME,p:0,x:o.x,z:o.z,t:9,ord:0,c:0,by:'',who:'',mode:'',hop:0,from:null,at:-99,show:0}));
  // up[h]: who sits up there or stands at the edge. doing[h]: what he acts. films[h]: his body.
  const up={},doing={},ghost={},sweep={},slide={},films={},wants={};
  // What the page tells and asks: is the picture wide. The object of a game is copied once, so this lies one deeper.
  const live={wide:true,since:99,streak:0};
  let time=0,quiet=0,tease=null,said=0,turnOf=0,wand=null,dropAt=-99,dropped=-1,armed=false;
  const idx=h=>heroes.indexOf(h),me=()=>w.me(),my=()=>up[me()],body=h=>w.body(h),mine=h=>{const b=body(h);return !!b&&!w.away(b)};
  const present=h=>!!body(h)&&w.here(h),boss=()=>heroes.filter(h=>w.here(h)&&w.live(h))[0]===me();
  const home=i=>q[i].kind===HOME,out=()=>q.filter(o=>o.kind!==HOME).length;
  const inside=p=>p.x>2.62&&p.x<6.24&&p.z>-4.9&&p.z<.05;
  // The pot is under its lid, and nobody pushes what another one has his paw on.
  const free=(i,h)=>home(i)&&!(i===POT&&home(LID))&&!heroes.some(g=>g!==h&&up[g]&&up[g].i===i);

  // ---- Where a thing is that stands, or creeps
  const spot={x:0,y:0,z:0};
  function stand(i,p=q[i].p,o=spot){
    const n=things[i];o.x=n.x+n.dx*n.way*p;o.y=n.y;o.z=n.z;
    if(i===LID&&!home(POT))o.y=things[POT].y;return o
  }
  // Out of the middle of the room, never in the table or under a cupboard.
  function rest(i){
    const n=things[i];
    for(let k=0;k<14;k++){
      const a=random()*2*PI,r=.12+.34*random(),x=n.land.x+sin(a)*r-(n.dx<0?.12:-.06),z=clamp(n.land.z+cos(a)*r,-4.55,-.45);
      if(nav.valid(x,z,.10)&&x>4.24&&x<5.42&&q.every(o=>o.i===i||o.kind!==FLOOR||hypot(o.x-x,o.z-z)>.27||k>9))return {x,z}
    }
    return {x:n.land.x,z:n.land.z}
  }

  // ---- The rows
  function put(i,kind,a,b,c=0,by=me()){
    const o=q[i];o.ord=(floor(o.ord/4)+1)*4+max(0,idx(me()));take(i,kind,a,b,c,by);row(i)
  }
  // Whose word counts for it: that of whoever has touched it last, and when he has gone that of the first player.
  const keeper=o=>{const h=heroes[o.ord%4];return w.here(h)&&w.live(h)?h:heroes.filter(h=>w.here(h)&&w.live(h))[0]};
  // Somebody who comes late hears of what falls just now as of something that lies there.
  function row(i,late=false){
    const o=q[i];let k=o.kind,a=o.x,b=o.z,c=o.c;
    if(k===HOME){a=o.p;b=late?0:o.hop;c=0}else if(k===WORN){a=idx(o.who);b=0;c=o.mode==='helm'?1:o.mode==='nose'?2:0}else if(k===FALL&&late){k=FLOOR;c=start(i,c)}
    o.at=time;tell(5,i,o.ord,k,a,b,c,max(0,idx(o.by)))
  }
  function take(i,kind,a,b,c,by){
    const o=q[i],was=here(i);o.from={x:was.x,y:was.y,z:was.z};o.was=o.kind;o.kind=kind;o.t=0;o.by=by;o.at=time;
    if(kind===HOME){if(!inside(o.from))o.from=null;o.p=a;o.hop=b?1:0;o.x=things[i].x;o.z=things[i].z;o.c=0;o.who='';emit('home',{i,hop:b,x:o.x,z:o.z})}
    else if(kind===FALL){o.x=a;o.z=b;o.c=c;o.p=1;o.who='';quiet=0;dropAt=time;dropped=i;emit('drop',{i,x:o.from.x,z:o.from.z,y:o.from.y,by})}
    else if(kind===FLOOR){o.x=a;o.z=b;o.c=c;o.who='';o.glide=.34;quiet=min(quiet,12);emit('moved',{i,x:a,z:b,c,was:o.was})}
    else{o.who=heroes[a]||'girl';o.mode=c===1?'helm':c===2?'nose':'hold';emit('worn',{i,h:o.who,x:o.x,z:o.z,mode:o.mode})}
  }
  // How much of it there is when it lies down: cookies are bits, milk is laps, flour is puffs, peas slip.
  const start=(i,c=0)=>i===COOKIES?(c>=10&&c<20&&c!==19?30:31):i===MILK?3:i===FLOUR?2:i===PEAS?1:0;
  // Where it is now, for the picture and for whoever wants it. It hangs in the air for a moment, as in every film.
  const falls=i=>things[i].place==='shelf'?.78:.50,hang=o=>o.c>=10&&o.c<20||o.c>=30?.34:.14;
  function here(i,o=spot){
    const s=q[i],n=things[i];
    if(s.kind===HOME){
      stand(i,s.p,o);
      if(s.from&&s.t<.62){const u=s.t/.62,k=u*u*(3-2*u),z=s.hop?.5:.12;o.x=s.from.x+(o.x-s.from.x)*k;o.z=s.from.z+(o.z-s.from.z)*k;o.y=s.from.y+(o.y-s.from.y)*min(1,k*1.25)+z*sin(PI*u)}
      return o
    }
    if(s.kind===FALL){
      const u=clamp((s.t-hang(s))/falls(i),0,1),b=goal(i),f=s.from;
      o.x=f.x+(b.x-f.x)*u;o.z=f.z+(b.z-f.z)*u;o.y=f.y+(b.y-f.y)*u*u+.05*sin(PI*min(1,u*2.2));return o
    }
    if(s.kind===WORN){const b=body(s.who);if(b){s.x=b.x;s.z=b.z}o.x=s.x;o.z=s.z;o.y=(b?b.y:0)+(s.who==='girl'?1:.5);return o}
    o.x=s.x;o.z=s.z;o.y=ground;
    // From a head it hops on, and a paw knocks it over the floor.
    if(s.from&&s.t<s.glide){const u=s.t/s.glide,k=1-(1-u)*(1-u);o.x=s.from.x+(s.x-s.from.x)*k;o.z=s.from.z+(s.z-s.from.z)*k;const h=max(0,s.from.y-ground);o.y=ground+h*(1-u*u)*(h>.1?1:0)+(h>.1?.55:.08)*h*u*(1-u)*2+(h<.1?.05*sin(PI*u):0)}
    return o
  }
  // Where the first bounce is: the floor, a head, a pair of hands.
  const target={x:0,y:0,z:0},tall={girl:1.30,dog:.68,cat:.50,red:.50};
  function goal(i){
    const s=q[i],n=things[i],h=heroes[s.c%10],b=h&&body(h);
    if(b){target.x=b.x+sin(b.heading)*(h==='girl'?0:h==='dog'?.16:.12);target.z=b.z+cos(b.heading)*(h==='girl'?0:h==='dog'?.16:.12);target.y=b.y+tall[h]*(s.c>=20?.80:1)}
    else{target.x=n.land.x+(s.x-n.land.x)*.4;target.z=n.land.z+(s.z-n.land.z)*.4;target.y=ground}
    return target
  }

  // ---- What the four of them act. The owner of a body begins it, or it follows from a thing that lands.
  function begin(h,kind,i=0,loud=true){
    if(!last[kind]||!present(h))return;
    doing[h]={kind,i,t:0,cue:0,push:0};if(loud)tell(8,idx(h),kinds.indexOf(kind),i);
    if(kind==='slip'){const b=body(h);slide[h]={x:sin(b.heading),z:cos(b.heading)}}
    emit('act',{h,kind,i,x:body(h).x,z:body(h).z,y:body(h).y})
  }
  function finish(h){const e=doing[h];if(!e)return;delete doing[h];delete slide[h];if(e.kind==='shake')clean(h)}
  function clean(h){if(ghost[h]){delete ghost[h];emit('clean',{h})}}
  function flour(h,t=0){if(!ghost[h])emit('ghost',{h,x:body(h).x,z:body(h).z});ghost[h]={t}}
  // Whoever has nothing better to do shows that he has seen it.
  function crowd(kind,p,but){
    for(const h of heroes)if(h!==but&&present(h)&&!doing[h]&&!up[h]&&mine(h)&&!w.other(body(h))&&!w.given(body(h))&&gap(body(h),p)<3.2&&body(h).pace<1.2&&!(tease&&tease.on&&h==='girl'))begin(h,h==='girl'?kind:h==='dog'?'laugh':'laugh')
  }

  // ---- It goes over the edge. Whoever pushed it decides once and for all where it lands and on whom.
  function drop(i,h,late){
    const o=q[i],n=things[i];if(o.kind!==HOME)return;
    const at=n.land,below=heroes.filter(g=>g!==h&&present(g)&&!up[g]&&!(tease&&g==='girl')&&body(g).y<.3&&!w.other(body(g))&&!worns(g));
    const hands=below.filter(g=>doing[g]&&doing[g].kind==='catch'&&gap(body(g),at)<catching).sort((a,b)=>gap(body(a),at)-gap(body(b),at))[0];
    let hit=hands||below.filter(g=>gap(body(g),at)<.42).sort((a,b)=>gap(body(a),at)-gap(body(b),at))[0]||'';
    // Lili pulls towards herself: then it is her own head.
    if(!hit&&h==='dog'&&(late||[CUP,POT,COOKIES,FLOUR].indexOf(i)>=0))hit='dog';
    const to=rest(i),c=(hit?idx(hit):9)+(hands?20:0)+(late?0:10);
    o.p=1;put(i,FALL,to.x,to.z,c,h);
    if(h===me()){
      live.streak=late?0:live.streak+1;if(live.streak===3){live.streak=0;emit('medal',{id:'shelf-sly'})}
      if(out()===things.length)emit('medal',{id:'shelf-all'})
    }
    const e=up[h];if(e){e.press=false;e.idle=0;e.after=.9;if(puss(h))begin(h,late?'whoops':'sly',i)}
  }
  // Hands that go up while it is still in the air have caught it as well.
  function rescue(h){
    const b=body(h);if(worns(h))return;
    for(let i=0;i<q.length;i++){const o=q[i];if(o.kind!==FALL||o.c>=20||gap(b,things[i].land)>=catching)continue;const neat=o.c>=10;o.ord=(floor(o.ord/4)+1)*4+idx(me());o.c=idx(h)+(neat?30:20);row(i);return}
  }
  const worns=h=>q.some(o=>o.kind===WORN&&o.who===h);
  // Whoever is hit turns his face to the room, there the lens is.
  const lens={girl:1.50,dog:1.34,cat:1.15,red:1.15};
  function star(h,i){
    const e=doing[h],b=body(h);if(!e||!b)return;let best=null,most=-9;
    const far=lens[h];
    for(let k=-6;k<7;k++){const a=(things[i].dx>0?E:W)+k*.32,u={x:b.x+sin(a)*far,z:b.z+cos(a)*far},m=(inside(u)&&u.x<5.45&&u.x>3.0&&u.z>-4.5&&u.z<-.15&&hypot(u.x-3.55,u.z+3.1)>.55?3:0)+cos(turn(b.heading,a))*.5-abs(k)*.1;if(m>most){most=m;best=a}}
    if(most>1.5)e.lens={a:best}
  }
  // «Ой!» And whoever it did not hit finds it funny.
  function echo(p,h,i){
    const g=body('girl');if(g&&mine('girl')&&h!=='girl'&&!doing.girl&&!up.girl&&!sweep.girl&&!w.other(g)&&!w.given(g)&&gap(g,p)<4)begin('girl','oi',i);
    if(h)crowd('laugh',p,h)
  }
  // It is down. From here on every screen knows by itself what happens, nobody has to tell.
  function landed(i){
    const o=q[i],h=heroes[o.c%10]||'',code=o.c,neat=code>=10&&code<20||code>=30,caught=code>=20,p=here(i),y=p.y,ok=h&&present(h);
    emit('land',{i,x:p.x,z:p.z,y,h,neat,caught});o.from={x:p.x,y,z:p.z};o.t=0;live.since=0;
    if(ok&&caught){
      o.kind=WORN;o.who=h;o.mode='hold';begin(h,'caught',i,false);star(h,i);if(h===me())emit('medal',{id:'shelf-catch'});if(i===FLOUR&&mine(h)){flour(h);tell(7,idx(h),1)}return
    }
    if(ok&&(i===CUP&&neat||i===POT&&(neat||h!=='dog'||o.by!=='dog'))&&!worns(h)){o.kind=WORN;o.who=h;o.mode=i===POT?'helm':'nose';begin(h,i===POT?'helm':'bonk',i,false);star(h,i);echo(p,h,i);return}
    o.kind=FLOOR;o.c=start(i,ok?code:0);o.glide=ok?.55:.34;
    if(ok)begin(h,i===FLOUR?'ghost':i===MILK?'splash':i===COOKIES&&neat?'munch':'bonk',i,false);if(ok)star(h,i);
    if(i===FLOUR)for(const g of heroes)if(present(g)&&mine(g)&&!ghost[g]&&gap(body(g),p)<1.3&&body(g).y<.6){flour(g);tell(7,idx(g),1);if(g!==h&&!w.other(body(g)))begin(g,'ghost',i)}
    echo(p,h,i)
  }

  // ---- Up on it, or up at it
  const seat=(h,i)=>puss(h)?things[i].cat:Object.assign({y:ground},things[i].dog);
  function mount(h,i){
    const b=body(h),s=seat(h,i);if(!b||!free(i,h))return false;
    finish(h);const d=hypot(b.x-s.x,b.z-s.z);
    up[h]={i,own:true,mode:puss(h)?'leap':'step',t:0,T:puss(h)?.34+.16*d+.10*max(0,s.y-b.y):max(.05,d/1.5),from:{x:b.x,y:b.y,z:b.z,h:b.heading},press:false,idle:0,said:time,k:0,c:0,after:0};
    tell(1,idx(h),i);if(puss(h))emit('leap',{h,x:b.x,z:b.z,y:b.y});return true
  }
  // Away with him, onto the floor before it.
  function foot(h,i){const n=things[i],x=puss(h)?n.dx>0?4.62:5.06:n.dog.x,z=clamp(puss(h)?n.cat.z:n.dog.z,-4.4,-.5);return {x,y:ground,z,h:n.dx>0?E:W}}
  function leave(h,soft=true){
    const e=up[h],b=body(h);if(!e)return;tell(2,idx(h));
    if(b&&!w.away(b)&&puss(h)&&soft&&e.mode!=='down'){const g=foot(h,e.i);Object.assign(e,{mode:'down',press:false,t:0,T:.30+.14*b.y,from:{x:b.x,y:b.y,z:b.z,h:b.heading},to:g});emit('leap',{h,x:b.x,z:b.z,y:b.y});return}
    ground2(h);delete up[h]
  }
  // At once, whatever he was about.
  function ground2(h){
    const b=body(h),e=up[h];if(!b||w.away(b)||!e)return;
    if(puss(h)){const g=foot(h,e.i);if(b.y>.12||!nav.valid(b.x,b.z,.252)){b.x=g.x;b.z=g.z}b.y=b.floor=ground}
    else if(!nav.valid(b.x,b.z,.252)){b.x=things[e.i].dog.x;b.z=things[e.i].dog.z}
    b.air=false;b.v=0;b.windup=0;b.speed=0;b.pace=0
  }
  const around=(h,i,dir)=>{
    let best=-1,least=9;for(const k of group(i))if(k!==i&&free(k,h)){const d=(things[k].z-things[i].z)*dir;if(d>.02&&d<least){least=d;best=k}}
    return best
  };
  // The nearest one that still stands, the other half of the kitchen last.
  function nearest(h,p,only){
    let best=-1,least=99;for(let i=0;i<things.length;i++)if(free(i,h)&&(!only||only(i))){const s=puss(h)?things[i].cat:things[i].dog,d=hypot(s.x-p.x,s.z-p.z)+(puss(h)?.05*things[i].cat.y:0);if(d<least){least=d;best=i}}
    return best
  }
  function hop(h,i){
    const e=up[h];if(!e||i<0||i===e.i||!free(i,h)||e.mode==='down')return false;
    const b=body(h),from=things[e.i],to=things[i];e.i=i;e.press=false;e.idle=0;e.gather=0;e.said=time;tell(1,idx(h),i);
    if(puss(h)&&from.place===to.place){emit('turn',{h,x:b.x,z:b.z});return true}
    const s=seat(h,i),d=hypot(b.x-s.x,b.z-s.z);Object.assign(e,{mode:puss(h)?'leap':'step',t:0,T:puss(h)?.32+.15*d+.10*max(0,s.y-b.y):max(.05,d/1.5),from:{x:b.x,y:b.y,z:b.z,h:b.heading}});
    if(puss(h))emit('leap',{h,x:b.x,z:b.z,y:b.y});return true
  }
  function press(h,on){
    const e=up[h];if(!e||e.mode!=='sit'||on===e.press)return;const o=q[e.i];
    if(on&&!free(e.i,h))return;
    e.press=on;e.idle=0;e.gather=0;quiet=0;
    if(doing[h]&&on)finish(h);
    if(on){tell(3,idx(h),e.i,o.p);emit('press',{h,i:e.i,x:body(h).x,z:body(h).z});return}
    if(bumps(h,e.i))return;
    if(o.p>=green[0]){drop(e.i,h,o.p>green[1]);return}
    tell(4,idx(h),e.i,o.p);emit('stop',{h,i:e.i,x:body(h).x,z:body(h).z,p:o.p});if(o.p>.12)begin(h,'sly',e.i)
  }
  // Lili is too small for the top shelf. But she can run against the cupboard.
  const bumps=(h,i)=>h==='dog'&&things[i].place==='shelf',swing=t=>{const u=(t*.75)%2;return u<1?u:2-u};
  function bump(h,t){
    const e=up[h];if(!e||!bumps(h,e.i)||e.mode!=='sit')return;const o=q[e.i],v=swing(t),good=v>=.60&&v<=.92,p=min(1,o.p+(t<.15?.10:good?.56:.30));
    begin(h,'bump',e.i);emit('bump',{h,i:e.i,x:body(h).x,z:body(h).z,good});e.press=false;e.gather=0;e.idle=0;
    if(p>=.99){o.p=1;e.fall=.30;e.good=good}else{o.p=p;tell(4,idx(h),e.i,p)}
    // What stands beside it hops along.
    for(const k of [FLOUR,PEAS])if(k!==e.i&&home(k)&&q[k].p<.5){q[k].p=min(.6,q[k].p+.10);q[k].at=time;tell(4,idx(h),k,q[k].p)}
  }

  function ride(h,dt){
    const e=up[h],b=body(h);if(!b){delete up[h];return}
    e.t+=dt;e.c+=dt;e.after=max(0,e.after-dt);
    if(!e.own){
      // Seen from another screen. He says it again and again: silent for long, he is down.
      if(time-e.said>7){delete up[h];return}
      if(e.press&&!bumps(h,e.i)&&home(e.i))q[e.i].p=min(.97,q[e.i].p+pace*dt);return
    }
    if(w.away(b)){delete up[h];return}
    if(w.other(b)){ground2(h);delete up[h];tell(2,idx(h));return}
    if(time-e.said>2.6){e.said=time;tell(1,idx(h),e.i)}
    const s=e.mode==='down'?e.to:seat(h,e.i);
    if(e.mode==='leap'||e.mode==='down'){
      const cock=.15,u=clamp((e.t-cock)/e.T,0,1),f=e.from,way=atan2(s.x-f.x,s.z-f.z),far=hypot(s.x-f.x,s.z-f.z);
      b.speed=0;b.pace=0;
      if(e.t<cock){b.windup=.196*(1-e.t/cock)+.001;b.air=false;b.v=0;b.x=f.x;b.y=f.y;b.z=f.z;b.floor=f.y;if(far>.15)b.heading+=turn(b.heading,way)*min(1,dt*16)}
      else if(u<1){
        const lift=(e.mode==='down'?.12:.20)+.10*far+max(0,s.y-f.y)*.12;
        b.windup=0;b.air=true;b.v=4*(1-2*u);b.x=f.x+(s.x-f.x)*u;b.z=f.z+(s.z-f.z)*u;b.y=f.y+(s.y-f.y)*u+4*lift*u*(1-u);b.floor=u<.5?f.y:s.y;
        b.heading+=turn(b.heading,u>.72&&e.mode!=='down'?s.h:far>.15?way:b.heading)*min(1,dt*(u>.72?12:16))
      }else{
        b.x=s.x;b.y=b.floor=s.y;b.z=s.z;b.air=false;b.v=0;b.windup=0;b.impact=.235;emit('down',{h,x:b.x,z:b.z,y:b.y});
        if(e.mode==='down'){delete up[h];if(e.next&&h===me())w.send(e.next);return}e.mode='sit';e.t=0
      }
      return
    }
    if(e.mode==='step'){
      const u=clamp(e.t/e.T,0,1),f=e.from;b.x=f.x+(s.x-f.x)*u;b.z=f.z+(s.z-f.z)*u;b.y=b.floor=ground;b.speed=u<1?.45:0;b.heading+=turn(b.heading,s.h)*min(1,dt*10);if(u>=1){e.mode='sit';e.t=0}
      return
    }
    b.impact=max(0,(b.impact||0)-dt*.6);b.speed=0;b.pace=0;b.air=false;b.v=0;
    // Against the cupboard with the shoulder.
    const a=doing[h],hit=a&&a.kind==='bump'?sin(PI*clamp(a.t/.34,0,1)):0,back=e.press&&bumps(h,e.i)?.16*min(1,e.gather*2.2):0;
    b.x+=(s.x-back+.02*hit-b.x)*min(1,dt*(hit?26:9));b.z+=(s.z-b.z)*min(1,dt*10);b.y=s.y+(hit?.09*hit:0);b.floor=s.y;b.heading+=turn(b.heading,s.h)*min(1,dt*11);
    if(e.fall!==undefined){e.fall-=dt;if(e.fall<=0){const g=e.good;e.fall=undefined;drop(e.i,h,!g)}return}
    if(!home(e.i)){
      e.press=false;
      if(h!=='dog'){
        // Something else within reach? By himself, if his player only looks on.
        e.idle+=dt;if(e.idle>1.9&&!e.after&&h===me()&&!armed){const k=nearest(h,things[e.i].cat);if(k>=0)hop(h,k)}
      }else if(q[e.i].kind!==FALL){leave(h)}
      return
    }
    if(!free(e.i,h)){const k=nearest(h,things[e.i][puss(h)?'cat':'dog']);if(k>=0)hop(h,k);else leave(h);return}
    if(e.press){
      if(bumps(h,e.i)){e.gather+=dt;return}
      const o=q[e.i];o.p+=pace*dt;o.at=time;if(o.p>=1){o.p=1;drop(e.i,h,true)}
    }
  }

  // ---- The girl who does not look, and Lili who believes it
  const fits=i=>things[i].place!=='shelf';
  function peek(){
    const d=body('dog'),g=body('girl');if(!d||!g||tease)return;
    const i=nearest('dog',g,fits);if(i<0)return;
    // She stands a step behind Lili and a little to the side: one sees her face and what goes on behind it.
    const n=things[i],x=n.dx>0?4.98:4.68,side=[.52,-.52,.7,-.7].map(k=>n.dog.z+k).filter(z=>nav.valid(x,z,.252)).sort((a,b)=>abs(a-g.z)-abs(b-g.z))[0];
    tease={on:true,i,t:0,over:0,x,z:side===undefined?g.z:side,face:n.dx>0?E:W,side:side<n.dog.z?-1:1};finish('girl');
    if(up.dog){if(!hop('dog',i)&&up.dog.i!==i)tease.i=up.dog.i}
    else if(w.alone(d)&&!taken(d))w.aide.start(function*(k){const s=things[i].dog;yield* k.bring(d,s,2.6,.12,6);if(tease&&gap(d,s)<.5&&free(i,'dog'))mount('dog',i)},'dog',{name:'shelf-sneak'});
    emit('peek',{x:g.x,z:g.z})
  }
  function look2(){
    const e=tease;if(!e||!e.on)return;e.on=false;e.over=1.5;const a=up.dog,o=q[e.i];
    if(!a||a.mode!=='sit'||!home(e.i)){if(home(e.i)&&e.t<.8)emit('hint',{n:1});else if(home(e.i))begin('girl','spy',e.i);if(!a)w.aide.stop('dog');return}
    a.press=false;
    if(o.p>=green[0]){
      // Got it! The arms are quicker than the milk.
      const n=things[e.i],g=body('girl');slideTo(g,n);begin('girl','catch',e.i);const to=rest(e.i);o.p=1;put(e.i,FALL,to.x,to.z,idx('girl')+30,'dog');begin('dog','sly',e.i)
    }else{tell(4,idx('dog'),e.i,o.p);begin('girl','spy',e.i);begin('dog','sly',e.i)}
  }
  // One step nearer, as far as the floor goes and Lili leaves her room.
  function slideTo(b,n){for(let k=.55;k>=0;k-=.11){const x=b.x+(n.land.x-b.x)*k,z=b.z+(n.land.z-b.z)*k;if(nav.valid(x,z,.252)&&hypot(x-body('dog').x,z-body('dog').z)>.38){tease.x=x;tease.z=z;return}}}
  function tricks(dt){
    const e=tease;if(!e)return;const g=body('girl'),a=up.dog;
    if(!g||w.away(g)||!body('dog')||me()!=='girl'||w.other(g)){stopTease();return}
    e.t+=dt;{const x=e.x-g.x,z=e.z-g.z,d=hypot(x,z),v=min(d,2.6*dt);if(d>1e-4){g.x+=x/d*v;g.z+=z/d*v}g.y=g.floor=ground;g.speed=d>.05?.8:0}
    const at=things[e.i];g.heading+=turn(g.heading,e.on?e.face:atan2(at.x-g.x,at.z-g.z))*min(1,dt*(e.on?9:14));
    if(e.on){
      if(a&&a.mode==='sit'&&home(e.i)&&!a.press&&a.t>.45){a.press=true;tell(3,idx('dog'),e.i,q[e.i].p)}
      if(!home(e.i)&&q[e.i].kind!==FALL&&!doing.dog){e.on=false;e.over=.4}
      if(!a&&!w.aide.busy('dog')&&e.t>1&&home(e.i)&&!doing.dog){const d=body('dog');if(w.alone(d)&&!taken(d)&&gap(d,at.dog)<.6)mount('dog',e.i);else{e.on=false;e.over=.1}}
      return
    }
    e.over-=dt;if(e.over<=0)stopTease()
  }
  function stopTease(){if(!tease)return;const a=up.dog;tease=null;if(a&&a.own)leave('dog');if(w.aide.name('dog')==='shelf-sneak')w.aide.stop('dog')}

  // ---- What one can do with the things on the floor. `near` a point before it that lets the mouth reach.
  const before=(b,p,d)=>{for(const a of [0,.5,-.5,1,-1,1.6,-1.6,2.3,-2.3,PI]){const k=atan2(b.x-p.x,b.z-p.z)+a,o={x:p.x+sin(k)*d,z:p.z+cos(k)*d};if(nav.valid(o.x,o.z,.252))return o}return {x:b.x,z:b.z}};
  const reach=h=>h==='girl'?.42:h==='dog'?.44:.34;
  function deed(i,kind,when,then){
    return function*(k){
      const b=w.lead(),h=me(),o=q[i],p={x:o.x,z:o.z};yield* k.bring(b,before(b,p,reach(h)),2.2,.09,4);yield* k.look(b,p,.16);
      if(o.kind!==FLOOR||hypot(o.x-p.x,o.z-p.z)>.5)return;
      begin(h,kind,i);yield* k.wait(when);if(o.kind===FLOOR)then(o,h);yield* k.wait(max(0,last[kind]-when-.25))
    }
  }
  const bite=o=>{let m=o.c;for(let k=0;k<5;k++)if(m>>k&1){m&=~(1<<k);break}put(o.i,FLOOR,o.x,o.z,m)};
  const lick=o=>put(o.i,FLOOR,o.x,o.z,max(0,o.c-1));
  function bat(o,h){
    const b=body(h);let x=o.x,z=o.z;for(let d=.9;d>.1;d-=.13){const a=b.heading+(random()-.5)*.7,u=o.x+sin(a)*d,v=o.z+cos(a)*d;if(nav.valid(u,v,.12)&&inside({x:u,z:v})){x=u;z=v;break}}
    put(o.i,FLOOR,x,z,o.i===LID?0:o.c)
  }
  function don(o,h){put(o.i,WORN,idx(h),0,o.i===POT?1:2);begin(h,o.i===POT?'helm':'nose',o.i)}
  function doff(o,b,far=.38){const a=(b?b.heading:0)+1.1,p={x:o.x+sin(a)*far,z:o.z+cos(a)*far},ok=nav.valid(p.x,p.z,.12)&&inside(p);
    // Taken off in another room it is back on its shelf, by whatever way.
    if(!inside(o)){put(o.i,HOME,0,0);return}put(o.i,FLOOR,ok?p.x:o.x,ok?p.z:o.z,0)}
  // The girl has a broom for all of it: her toys count only right before her feet.
  function floorOffers(b,h,list){
    const cat=puss(h);
    for(const o of q)if(o.kind===FLOOR&&o.t>.5){
      const at={x:o.x,z:o.z},add=(id,label,icon,scene,bias=-.30)=>list.push({id:'shelf-'+id,label,icon,at,range:h==='girl'?.55:.95,bias:h==='girl'?-.60:bias,soft:true,scene});
      if(o.i===COOKIES&&o.c)add('eat','Ням!','shelf-cookie',deed(o.i,'munch',.40,bite));
      else if(o.i===MILK&&o.c&&h!=='girl')add('lap','Лакать!','shelf-milk',deed(o.i,'lap',1.3,lick));
      else if(o.i===POT&&!worns(h))add('don','Надеть!','shelf-pot',deed(o.i,'nose',.45,don));
      else if(o.i===LID)add(o.t<5.4&&!o.c?'clap':'spin',o.t<5.4&&!o.c?'Хлоп!':'Крути!','shelf-lid',deed(o.i,'pounce',.18,s=>put(LID,FLOOR,s.x,s.z,s.t<5.4&&!s.c?1:0)));
      else if(o.i===FLOUR&&o.c&&h!=='girl')add('puff','Пуф!','shelf-flour',deed(o.i,'pounce',.20,(s,g)=>{put(FLOUR,FLOOR,s.x,s.z,s.c-1);tell(7,idx(g),1);flour(g)}),-.1);
      else if(o.i===CUP&&h==='dog'&&!worns(h))add('nose','Сунуть нос','shelf-cup',deed(o.i,'nose',.45,don),-.2);
      else if(h!=='girl'&&(o.i===CUP&&cat||o.i===SPOON))add('bat','Дзынь!','shelf-spoon',deed(o.i,'pounce',.18,bat),-.1)
    }
    // Bong! It only tickles.
    for(const g of heroes){const c=g!==h&&present(g)&&body(g),o=c&&q[POT];if(o&&o.kind===WORN&&o.who===g&&o.mode==='helm'&&o.t>1.2)
      list.push({id:'shelf-bam',label:'Бам!',icon:'shelf-pot',at:c,range:1.15,bias:-.65,soft:true,scene:function*(k){yield* k.bring(b,()=>before(b,c,.55),2.3,.12,3);yield* k.look(b,c,.14);if(gap(b,c)>1||o.who!==g)return;begin(h,'bam',POT);yield* k.wait(.18);tell(6,idx(g));bong(g);yield* k.wait(.35)}})}
    const mineOn=q.find(o=>o.kind===WORN&&o.who===h&&o.mode==='helm'&&o.t>2);
    if(mineOn)list.push({id:'shelf-doff',label:'Снять',icon:'shelf-pot',at:b,range:9,bias:1.3,tap(){doff(mineOn,b)}});
    if(ghost[h]&&ghost[h].t>1.9&&!doing[h])list.push({id:'shelf-shake',label:'Отряхнуться',icon:'shelf-flour',at:b,range:9,bias:.9,tap(){begin(h,'shake')}})
  }
  function bong(h){begin(h,'wobble',POT,false);const b=body(h);if(b)emit('bong',{h,x:b.x,z:b.z,y:b.y})}

  // ---- Hands and brooms
  function broom(h,on){
    if(on){if(sweep[h])return;sweep[h]={t:0,beat:.35,until:1e9,said:time,own:true};tell(9,idx(h),1);emit('broom',{h,on:true})}
    else if(sweep[h]){delete sweep[h];tell(9,idx(h),0)}
  }
  const mess=(p,r)=>q.filter(o=>o.kind===FLOOR&&o.t>.3&&hypot(o.x-p.x,o.z-p.z)<r).sort((a,b)=>hypot(a.x-p.x,a.z-p.z)-hypot(b.x-p.x,b.z-p.z))[0];
  function brush(dt){
    for(const h of heroes){
      const e=sweep[h];if(!e)continue;e.t+=dt;
      if(!e.own){if(time-e.said>4)delete sweep[h];continue}
      const b=body(h);if(!b||w.away(b)||w.other(b)||h!==me()&&!w.alone(b)){delete sweep[h];continue}
      if(time-e.said>1.6){e.said=time;tell(9,idx(h),1)}
      if((e.beat-=dt)<=0){const o=mess(b,1.15);e.beat=.55;if(o)put(o.i,HOME,0,1);else if(e.t>e.until)broom(h,false)}
      if(e.t>e.until&&!mess(b,1.15))broom(h,false)
    }
  }
  const sweeper={id:'shelf-sweep',label:'Подмести!',icon:'shelf-broom',at:null,range:1.45,bias:-.30,hold:{down(){broom(me(),true)},up(t){const e=sweep[me()];if(e)e.until=max(e.t+.1,1.4)}}};
  // Nobody has swept: the broom has had enough of it and comes by itself.
  function magic(dt){
    if(wand){wand.t+=dt;if(!boss()){if(wand.t>4)wand=null;return}}
    else if(!boss())return;
    const lying=q.filter(o=>o.kind===FLOOR&&o.t>1||o.kind===HOME&&o.p>.01&&!heroes.some(h=>up[h]&&up[h].i===o.i));
    const amid=heroes.some(h=>up[h]&&up[h].mode!=='down'&&home(up[h].i)||sweep[h]||doing[h]&&doing[h].kind!=='laugh')||!!tease;
    // Only the pot on my own head is left over: the broom knocks on it, «bong», and has that too.
    const hat=q[POT],h=me();if(!lying.length&&wand&&wand.own&&wand.t>1.1&&hat.kind===WORN&&hat.mode==='helm'&&hat.who===h&&hat.t>6&&!up[h]&&!doing[h]&&inside(hat)){wand.t=0;tell(6,idx(h));bong(h);doff(hat,body(h));return}
    if(!lying.length){if(wand&&wand.t>1.1){wand=null;tell(10,0);emit('wand',{on:false})}return}
    // Nobody is in the kitchen, and nobody will know how it came to be tidy again.
    if(!wand&&quiet>14&&!heroes.some(h=>present(h)&&w.live(h)&&inside(body(h)))){for(const o of lying)put(o.i,HOME,0,0);return}
    if(!wand){if(amid||quiet<(out()===things.length?9:quietly))return;next(lying)}
    else if(wand.own){
      if(amid&&wand.t>1.2){wand=null;tell(10,0);emit('wand',{on:false});quiet=min(quiet,quietly-8);return}
      if(wand.t>.85&&!wand.done){wand.done=true;const o=q[wand.i];if(o.kind===FLOOR||o.kind===HOME)put(wand.i,HOME,0,1)}
      if(wand.t>1.3)next(lying)
    }else next(lying)
  }
  function next(lying){
    const p=wand||corner,o=lying.sort((a,b)=>hypot(a.x-p.x,a.z-p.z)-hypot(b.x-p.x,b.z-p.z))[0],x=o.kind===HOME?things[o.i].land.x:o.x,z=o.z;
    const first=!wand;wand={own:true,i:o.i,x,z,t:0,done:false};tell(10,1,o.i,x,z);if(first)emit('wand',{on:true,x:corner.x,z:corner.z})
  }

  // ---- Lili without a player: under the cat with an open mouth, or at the milk
  let snack=1.5;
  function helper(dt){
    const d=body('dog');if(!d||me()==='dog'||!w.alone(d)||!w.here('dog')||tease||up.dog||doing.dog||w.other(d)){snack=1.5;return}
    const h=heroes.find(h=>puss(h)&&up[h]&&up[h].mode==='sit'&&present(h)),busy=w.aide.busy('dog');
    if(h&&home(up[h].i)){
      const p=below(up[h].i);
      if(!busy&&!taken(d)&&gap(d,p)>.22&&inside(d))w.aide.start(function*(k){yield* k.bring(d,p,2.5,.12,5);yield* k.look(d,body(h)||p,.2)},'dog',{name:'shelf-beg'});return
    }
    if(busy||taken(d)||!inside(d)||!heroes.some(g=>w.live(g)&&present(g)&&inside(body(g))))return;
    if((snack-=dt)>0)return;snack=2.2+random()*2;
    const o=q.find(o=>o.kind===FLOOR&&o.c&&o.t>1.5&&food.indexOf(o.i)>=0);if(!o)return;
    w.aide.start(function*(k){
      const p={x:o.x,z:o.z};yield* k.bring(d,before(d,p,reach('dog')),1.9,.10,5);yield* k.look(d,p,.2);if(o.kind!==FLOOR||!o.c||gap(d,p)>.8)return;
      const eat=o.i===COOKIES;begin('dog',eat?'munch':'lap',o.i);yield* k.wait(eat?.4:1.3);const was=quiet;if(o.kind===FLOOR&&o.c)(eat?bite:lick)(o);quiet=was;yield* k.wait(.5)
    },'dog',{name:'shelf-snack'})
  }
  // The girl without a player: when it has been quiet for a moment she shakes her finger and takes the broom.
  let sigh=0;
  function maid(dt){
    const b=body('girl');if(!b||me()==='girl'||!w.alone(b)||!w.here('girl')||tease||w.other(b)||doing.girl||worns('girl')||ghost.girl){sigh=0;return}
    if(w.aide.busy('girl')||taken(b)||quiet<7||!heroes.some(g=>w.live(g)&&present(g)&&inside(body(g))))return;
    const o=q.filter(o=>o.kind===FLOOR&&o.t>2).sort((x,y)=>hypot(x.x-b.x,x.z-b.z)-hypot(y.x-b.x,y.z-b.z))[0];if(!o){sigh=0;return}
    w.aide.start(function*(k){
      const p={x:o.x,z:o.z};yield* k.bring(b,()=>before(b,p,.62),1.9,.12,7);yield* k.look(b,p,.2);
      if(!sigh){sigh=1;const c=heroes.find(h=>puss(h)&&present(h)&&up[h])||me();if(body(c)){yield* k.look(b,body(c),.25);begin('girl','spy',o.i);yield* k.wait(1.5);yield* k.look(b,p,.2)}}
      if(!mess(b,1.2))return;broom('girl',true);if(sweep.girl)sweep.girl.until=1;yield* k.wait(1.5);while(sweep.girl&&sweep.girl.own)yield
    },'girl',{name:'shelf-sweep'})
  }
  function below(i){const n=things[i];return {x:n.dx>0?4.62:5.06,z:clamp(n.z,-4.3,-.6)}}
  const begging=h=>h==='dog'&&!up.dog&&!!body('dog')&&w.alone(body('dog'))&&heroes.some(g=>puss(g)&&up[g]&&up[g].mode==='sit'&&gap(body('dog'),below(up[g].i))<.35);

  // ---- Who runs into something, or over the peas
  const touched={};
  function bumped(h,dt){
    touched[h]=max(0,(touched[h]||0)-dt);const b=body(h);
    if(!b||w.away(b)||up[h]||doing[h]||w.other(b)||b.y>.12||b.pace<.7||!inside(b))return;
    const s=q[PEAS];
    if(s.kind===FLOOR&&s.t>.5&&hypot(b.x-s.x,b.z-s.z)<.55&&!touched[h]){touched[h]=3.2;begin(h,'slip',PEAS);return}
    if(touched[h])return;
    for(const i of kicked){
      const o=q[i];if(o.kind!==FLOOR||o.t<.5||hypot(b.x+sin(b.heading)*.16-o.x,b.z+cos(b.heading)*.16-o.z)>.24)continue;
      const x=o.x+sin(b.heading)*.42,z=o.z+cos(b.heading)*.42;if(!nav.valid(x,z,.10)||!inside({x,z}))continue;
      touched[h]=.7;put(i,FLOOR,x,z,i===LID?1:o.c);return
    }
  }

  // ---- Every small step
  function tick(dt,push=0,input){
    time+=dt;quiet+=dt;live.since+=dt;armed=push>.3;
    for(const o of q){
      o.t+=dt;
      if(o.kind===FALL&&o.t>=hang(o)+falls(o.i))landed(o.i);
      else if(o.kind===WORN){
        const b=body(o.who);if(b){o.x=b.x;o.z=b.z}
        if(!b||!w.here(o.who)){if(boss())put(o.i,inside(o)&&nav.valid(o.x,o.z,.1)?FLOOR:HOME,inside(o)&&nav.valid(o.x,o.z,.1)?o.x:0,o.z,start(o.i));continue}
        if(w.away(b))continue;
        // The nose sneezes the cup away, what was caught goes back to its place, a helmet is for longer.
        if(o.mode==='hold'){if(o.t>1.35){quiet=0;put(o.i,HOME,0,1)}}
        else if(o.mode==='nose'){if(o.t>6.5&&!up[o.who]){begin(o.who,'ghost',CUP);doff(o,b,.5)}}
        else if(o.t>50&&!up[o.who]&&!doing[o.who])doff(o,b)
      }
    }
    // My stick up there: from thing to thing, down again.
    const e=my();
    if(e&&e.own&&input){
      const a=input.a||0,f=input.f||0,l=hypot(a,f);
      if(l<.35)e.ready=true;
      else if(e.ready&&l>.55&&e.mode==='sit'&&e.fall===undefined){
        e.ready=false;
        if(abs(a)>=abs(f)){const n=things[e.i],dir=(a>0?1:-1)*(puss(me())===(n.dx<0)||bumps(me(),e.i)?1:-1),k=around(me(),e.i,dir);if(k>=0){if(e.press)press(me(),false);if(up[me()])hop(me(),k)}else emit('edge',{x:n.x,z:n.z})}
        else if(f<0||!puss(me()))leave(me())
      }
    }
    for(const h of heroes){
      if(up[h])ride(h,dt);
      const d=doing[h];
      if(d){
        d.t+=dt;const b=body(h),list=cues[d.kind];
        if(b&&list)while(d.cue<list.length&&d.t>=list[d.cue][0]){const c=list[d.cue++];emit('cue',{name:c[1],gain:c[2],h,x:b.x,z:b.z,y:b.y})}
        const s=slide[h];if(s&&b&&!w.away(b)&&d.t<.7&&!up[h]){const v=.95*(1-d.t/.7)*dt;b.floor=nav.move(b,s.x*v,s.z*v);if(!b.air)b.y=b.floor;b.speed=.0}
        if(d.lens&&b&&!w.away(b)&&!up[h]&&b.pace<.3&&d.t<.9)b.heading+=turn(b.heading,d.lens.a)*min(1,dt*12);
        // A firm push gets my hero out of everything that lasts.
        d.push=h===me()&&push>.5?d.push+dt:0;
        if(!b||d.t>=last[d.kind]||d.push>.25&&d.t>.9||b.air&&d.t>.4&&!up[h])finish(h);
        else if(d.kind==='shake'&&d.t>1.0)clean(h)
      }
      bumped(h,dt);
      const g=ghost[h];if(g){g.t+=dt;const b=body(h);if(!b||g.t>white+4)clean(h);else if(g.t>white&&!doing[h]&&!up[h]&&mine(h)&&b.pace<.3&&!w.other(b))begin(h,'shake')}
    }
    tricks(dt);brush(dt);magic(dt);helper(dt);maid(dt);
    // Who has touched a thing last says it again for a while, and as long as it does not stand in its place: one at a time.
    // Whoever knows better answers, see hear().
    if((said-=dt)<=0){said=1.35;for(let k=0;k<q.length;k++){const o=q[turnOf=(turnOf+1)%q.length];if(o.ord&&o.kind!==FALL&&keeper(o)===me()&&(time-o.at<9||o.kind!==HOME)){const at=o.at;row(o.i,true);o.at=at;break}}}
    for(const h of heroes)dress(h,dt)
  }

  // ---- The body of everybody, on this screen, also that of a player far away
  const none={};
  function dress(h,dt){
    const b=body(h);if(!b){delete films[h];return}
    let f=films[h];if(b.fun&&b.fun!==f){return}
    let want=null;const o=wants[h]||(wants[h]=fresh()),ask=()=>{if(!want){Object.assign(o,none);for(const n in o)o[n]=0;want=o}return o},e=up[h],d=doing[h],hat=q.find(s=>s.kind===WORN&&s.who===h);
    if(e&&!b.air&&(puss(h)||home(e.i))&&(e.own?e.mode==='sit':abs(b.y-(puss(h)?things[e.i].cat.y:ground))<.10&&hypot(b.x-seat(h,e.i).x,b.z-seat(h,e.i).z)<.22)){
      const n=things[e.i],p=stand(e.i),bump=bumps(h,e.i);
      // The far side of it for a cat, its near side for Lili, who pulls.
      const X=p.x-n.dx*n.r*(puss(h)?.9:-.15)-b.x,Y=p.y+min(n.h*.62,.13)-b.y,Z=p.z-b.z,c=cos(b.heading),s=sin(b.heading);
      e.k+=((e.press?1:0)-e.k)*min(1,dt*9);if(!e.own&&e.press&&bump)e.gather=(e.gather||0)+dt;
      perch(h,ask(),{t:e.c,press:home(e.i)?e.k:0,p:q[e.i].p,side:n.side,at:[X*c-Z*s,Y,X*s+Z*c],hh:n.y-b.y+(e.i===LID?-.18:0),hd:abs(n.rim-b.x)+.02,look:gaze(h,e.i,b),gather:bump?e.press?min(1,(e.gather||0)*2.2):0:-1});
    }else if(tease&&tease.on&&h==='girl'&&!d)hide(ask(),tease.t,q[tease.i].p>green[0]?1:0);
    else if(sweep[h])sweeping(ask(),sweep[h].t);
    else if(!d&&begging(h)&&b.pace<.15)beg(ask(),time);
    if(d){const s=things[d.i]||things[0],t=q[d.i];play(d.kind,h,d.t,ask(),{up:!!e,side:s.side,far:t&&t.kind===FLOOR?clamp(hypot(t.x-b.x,t.z-b.z),.20,.5):0,high:.62})}
    if(hat&&hat.mode!=='hold'&&(want||b.pace<.05||hat.mode==='nose'))worn(h,hat.mode,ask(),time);
    if(want)want.k=1;
    if(!f){if(!want)return;f=films[h]=fresh()}
    if(soften(f,want,dt))b.fun=f;else{if(b.fun===f)b.fun=null}
  }
  // Where the lens stands while somebody is at the thing `i`: a little to the side of it, so that one sees his
  // face, the thing, the edge and who waits below. It is also where he looks so innocently.
  function eye(h,i,wide=true){
    const n=things[i],side=n.z<n.cat.z?-1:1,c=n.cat.z;
    if(puss(h))return n.place==='table'?[wide?5.50:5.54,1.38,c+.62*side,3.96,.80,c+.06*side,wide?54:70]:
      n.place==='shelf'?[wide?3.60:3.52,1.46,c+.62*side,5.92,1.36,c+.08*side,wide?66:82]:
      [wide?4.12:4.02,1.46,c+.86*side,5.70,.92,c+.13*side,wide?55:72];
    if(n.place==='shelf')return [3.72,1.22,n.z+(wide?.75:.5),5.72,1.06,n.z,wide?62:80];
    if(n.place==='table')return [3.44,1.30,n.z+(i===COOKIES?-.66:.66),4.36,.74,n.z+.02,wide?54:70];
    // Along the front of the worktop: her face from the side, her paws, and the floor below.
    const s=i===LID||i===POT?1:-1;return [wide?5.42:5.36,1.24,n.dog.z+(wide?1.40:1.50)*s,5.50,wide?.74:.70,n.dog.z+.06*s,wide?54:66]
  }
  const gaze=(h,i,b)=>{const v=eye(h,i);return clamp(turn(b.heading,atan2(v[0]-b.x,v[2]-b.z))*.86,-1.05,1.05)};

  // ---- The lens
  const shot={x:0,y:0,z:0,tx:0,ty:0,tz:0,fov:50,time:.6,follow:4.5};
  const aim=(x,y,z,tx,ty,tz,fov)=>{shot.x=x;shot.y=y;shot.z=z;shot.tx=tx;shot.ty=ty;shot.tz=tz;shot.fov=fov;return shot};
  const g={now:q,up,doing,ghost,sweep,all:things,here,stand,live,wand:()=>wand,tease:()=>tease};
  function view(){
    const h=me(),e=up[h],wide=live.wide,b=body(h);if(!b)return null;
    if(tease){
      // Her face before, and behind her back the things take their course.
      const n=things[tease.i],east=n.dx>0,x=east?wide?5.78:5.70:wide?3.42:3.34,m=tease.z*.5+n.dog.z*.5;
      return aim(x,1.62,tease.z+.30*tease.side,tease.x*.6+n.dog.x*.4,.86,m,wide?56:74)
    }
    if(e&&e.own){
      // When something has just fallen a look down after it.
      const v=eye(h,e.i,wide),down=puss(h)&&live.since<1.5&&dropped>=0&&group(dropped)===group(e.i)?things[e.i].place==='shelf'?.07:.20:0;
      return aim(v[0],v[1],v[2],v[3],v[4]-down,v[5],v[6]+(down&&down<.1?8:0))
    }
    const d=doing[h];
    if(d&&d.lens&&d.t<last[d.kind]-.2&&inside(b)&&b.y<.3){
      // What has just come down on me: my face, from the middle of the kitchen.
      const a=d.lens.a,t=h==='girl'?1.0:h==='dog'?.46:.34,far=lens[h];return aim(b.x+sin(a)*far,t+.40,b.z+cos(a)*far,b.x,t,b.z,wide?48:62)
    }
    return null
  }

  // ---- What the yellow button says
  const label=(h,i)=>puss(h)?'Толкай!':bumps(h,i)?'Разбегись!':'Тяни!';
  const handle={down(){const h=me();if(up[h])press(h,true)},up(t){const h=me(),e=up[h];if(!e)return;if(bumps(h,e.i)){if(e.press)bump(h,t)}else press(h,false)}};
  const pushing={id:'shelf-push',label:'',icon:'shelf-paw',at:null,hold:handle},downward={id:'shelf-down',label:'Спрыгнуть',icon:'shelf-down',at:null,tap(){leave(me())}};
  const hush={id:'shelf-peek',label:'Не смотрю!',icon:'shelf-eyes',at:null,range:1.7,bias:.35,hold:{down:peek,up:look2}};
  return Object.assign(g,{tick,view,
    has:b=>{const h=heroOf(b);return !!h&&(!!up[h]||!!tease&&h==='girl')},
    keepsOff:b=>{const h=heroOf(b);return !!h&&h!==me()&&(!!doing[h]&&!!still[doing[h].kind]||begging(h))},
    busy:()=>!!my()||!!tease||!!sweep[me()],
    steer:()=>!!my()||!!tease,
    speed(){const d=doing[me()];return d&&still[d.kind]?0:sweep[me()]?.6:1},
    prompt(){
      const h=me(),e=my();
      if(tease){hush.at=body(h);return hush}
      if(sweep[h]){sweeper.at=body(h);return sweeper}
      if(!e||!e.own)return null;
      if(e.mode==='sit'&&home(e.i)&&e.fall===undefined){pushing.label=label(h,e.i);pushing.at=body(h);return pushing}
      if(puss(h)&&e.mode==='sit'&&nearest(h,things[e.i].cat)<0){downward.at=body(h);return downward}
      return null
    },
    gauge(){
      const e=my();if(e&&e.press){const s=bumps(me(),e.i);return {value:s?swing(e.gather):q[e.i].p,from:s?.60:green[0],to:s?.92:green[1],icon:'shelf-paw'}}
      if(tease&&tease.on&&up.dog&&up.dog.mode==='sit')return {value:q[tease.i].p,from:green[0],to:green[1],icon:'shelf-eyes'};
      return null
    },
    offers(b){
      const h=me(),list=[];if(!inside(b)||b.y>.6&&!puss(h))return list;
      if(doing[h]&&still[doing[h].kind])return list;
      floorOffers(b,h,list);
      // Somebody up there has his paw on something.
      const g=heroes.find(g=>g!==h&&up[g]&&present(g)&&home(up[g].i)&&(up[g].press||q[up[g].i].p>.3));
      if(g&&!worns(h)){const i=up[g].i,p=below(i);p.x=things[i].dx>0?4.62:5.14;list.push({id:'shelf-catch',label:'Лови!',icon:'shelf-catch',at:p,range:1.8,bias:-1.2,soft:true,scene:function*(k){yield* k.bring(b,p,2.4,.10,3);yield* k.look(b,things[i],.14);begin(h,'catch',i);rescue(h)}})}
      if(h==='girl'){
        const o=mess(b,1.45);if(o){sweeper.at={x:o.x,z:o.z};list.push(sweeper)}
        const d=body('dog');if(d&&w.alone(d)&&w.here('dog')&&!taken(d)&&!up.dog&&!w.other(d)&&!doing.dog){const i=nearest('dog',b,fits);if(i>=0){hush.at={x:things[i].dog.x,z:things[i].dog.z};list.push(hush)}}
        return list
      }
      const i=nearest(h,b);
      if(i>=0){
        const n=things[i],to=n[puss(h)?'cat':'dog'];
        if(puss(h))list.push({id:'shelf-up',label:'Наверх!',icon:'shelf',at:{x:n.dx>0?4.45:5.36,z:clamp(b.z,n.dx>0?-3.5:-3.7,n.dx>0?-2.7:-.7)},range:1.05,bias:.15,tap(){mount(h,i)}});
        else list.push({id:'shelf-stand',label:n.place==='shelf'?'Бум по шкафу!':'Лапы на стол!',icon:'shelf',at:{x:to.x,z:to.z},range:1.05,bias:.10,soft:true,scene:approach(h,i)})
      }
      return list
    },
    // A finger on a thing: thither, and up to it. Up there: over to that one.
    things(){
      if(w.room()!=='kitchen'||me()==='girl')return [];const h=me(),list=[];
      for(let i=0;i<things.length;i++)if(free(i,h)&&!(puss(h)===false&&i===PEAS&&free(FLOUR,h))){const p=stand(i,q[i].p,{x:0,y:0,z:0});list.push({x:p.x,y:p.y+things[i].h/2,z:p.z,r:34,tap(){if(puss(h)){const n=foot(h,i);if(gap(body(h),things[i].cat)<1.7)mount(h,i);else w.send({x:n.x,z:n.z},()=>mount(h,i))}else w.send({x:things[i].dog.x,z:things[i].dog.z},()=>mount(h,i))}})}
      return list
    },
    tap(p,px){
      const h=me(),e=my();if(!e||!px)return false;
      let best=-1,least=64;for(let i=0;i<things.length;i++)if(free(i,h)){const o=stand(i,q[i].p,{x:0,y:0,z:0}),d=px({x:o.x,y:o.y+things[i].h/2,z:o.z});if(d<least){least=d;best=i}}
      // Beside it all: down there, and run on to where the finger was.
      if(best<0){if(e.mode==='down')return true;leave(h);if(up[h])up[h].next=p;else if(p)w.send(p);return true}
      if(best!==e.i)hop(h,best);return true
    },
    menu(){
      const h=me(),i=h==='girl'?nearest('dog',{x:4.4,z:-3.1},fits):nearest(h,{x:4.6,z:-3});
      if(i<0)return [{id:'shelf',title:'Плюх с полки!',icon:'shelf',at:{x:4.95,z:-2.2}}];const n=things[i],at=h==='girl'?{x:n.dx>0?4.95:4.75,z:clamp(n.z+.3,-4.2,-.7)}:puss(h)?{x:n.dx>0?4.62:5.1,z:clamp(n.cat.z,-4.2,-.7)}:{x:n.dog.x,z:n.dog.z};
      return [{id:'shelf',title:'Плюх с полки!',icon:'shelf',at,then(){if(h==='girl')emit('hint',{n:body('dog')&&w.alone(body('dog'))?1:2});else mount(h,nearest(h,body(h)))}}]
    },
    jump(){const e=my();if(!e)return false;if(e.own&&e.mode!=='down')leave(me());return true},
    release(){const h=me();stopTease();if(up[h]&&up[h].own){leave(h,false)}if(sweep[h])broom(h,false);const f=films[h],b=body(h);if(doing[h]&&doing[h].kind==='catch')finish(h);if(b&&b.fun===f&&!doing[h])b.fun=null},
    gone(h){
      if(up[h]){ground2(h);delete up[h]}delete sweep[h];finish(h);delete ghost[h];if(tease&&h==='girl')tease=null;
      const b=body(h),f=films[h];if(b&&f&&b.fun===f)b.fun=null;delete films[h];
      for(const o of q)if(o.kind===WORN&&o.who===h&&!body(h)&&boss()&&inside(o)&&nav.valid(o.x,o.z,.1))put(o.i,FLOOR,o.x,o.z,start(o.i))
    },
    greet(){
      for(const h of heroes){if(up[h]&&up[h].own){up[h].said=time;tell(1,idx(h),up[h].i)}if(ghost[h]&&mine(h))tell(7,idx(h),1)}
      if(heroes.filter(h=>w.here(h)&&w.live(h)).slice(0,2).indexOf(me())>=0)for(const o of q)if(o.ord&&(o.kind!==HOME||o.p>0))row(o.i,true)
    },
    hear(from,op,a,b,c,d,e,f,by){
      const h=heroes[a];
      if(op===5){
        const o=q[a];if(o&&b<o.ord&&o.kind!==FALL&&keeper(o)===me()&&time-(o.told||-9)>.5){o.told=time;row(a,true)}
        if(!o||c<0||c>3||!(b>o.ord||b===o.ord&&c!==o.kind&&c!==FALL&&o.kind!==FALL&&o.t>1.2&&keeper(o)===from))return;
        o.ord=b;
        // Hands under it while it falls: it goes on falling, only somewhere else.
        if(c===FALL&&o.kind===FALL&&f>=20)o.c=f;else take(a,c,d,e,f,heroes[by]||from);
        if(c===FALL&&doing[me()]&&doing[me()].kind==='catch')rescue(me());
      }else if(op===10){
        if(a)emit('wand',{on:!wand,x:corner.x,z:corner.z});else if(wand)emit('wand',{on:false});
        wand=a?{own:false,i:clamp(b|0,0,things.length-1),x:c,z:d,t:0}:null
      }else if(op===1){
        const o=things[b];if(!h||!o||!body(h)||!w.away(body(h)))return;const s=up[h];
        if(s){if(s.i!==b){s.i=b;s.press=false;s.gather=0}s.said=time}else up[h]={i:b,own:false,mode:'sit',t:0,press:false,said:time,k:0,c:0,idle:0,gather:0,after:0}
      }else if(!h||!body(h)||!w.away(body(h))&&op!==6)return;
      else if(op===2){delete up[h]}
      else if(op===3){const s=up[h];if(s&&things[b]){s.i=b;s.press=true;s.gather=0;s.said=time;if(home(b))q[b].p=c;emit('press',{h,i:b,x:body(h).x,z:body(h).z})}}
      else if(op===4){const s=up[h];if(s){s.press=false;s.gather=0;s.said=time}if(things[b]&&home(b))q[b].p=clamp(c,0,1)}
      else if(op===6)bong(h);
      else if(op===7)flour(h);
      else if(op===8){if(kinds[b])begin(h,kinds[b],clamp(c|0,0,things.length-1),false)}
      else if(op===9){if(b){if(sweep[h])sweep[h].said=time;else{sweep[h]={t:0,said:time,own:false};emit('broom',{h,on:true})}}else delete sweep[h]}
    }
  });
  function approach(h,i){return function*(k){const s=things[i].dog;yield* k.bring(w.lead(),s,2.3,.10,5);if(gap(w.lead(),s)<.4&&free(i,h)){yield* k.look(w.lead(),{x:s.x+sin(s.h),z:s.z},.12);mount(h,i)}}}
}
