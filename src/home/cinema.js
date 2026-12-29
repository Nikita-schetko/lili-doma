// The cinema in the nursery. Rules only: no three, no page, no sound, Node plays them, see tests/home-cinema.mjs.
// Models, pictures and sounds are in cinema-parts.js, what runs on the wall is drawn in cinema-shows.js.
//
// The projector lives on the shelf in the kitchen. Whoever wants it carries it into the nursery and puts it down
// before the wardrobe: there it shines on the wall, but by day one sees hardly anything. The blinds have a cord:
// held and let go in the green they stay down, let go too early they roll up again, and whoever hangs on the cord
// goes up with them. In the dark everybody who steps into the light throws a shadow on the picture, a real one:
// the nearer to the lamp the bigger. In every show there is one star to be caught with the shadow of a paw, five
// times, then comes its finale and the next show. A shadow like that of a giant frightens the star.
//
// The projector, the blinds and the film belong to nobody: each is a row with an order, the higher one wins on
// every screen. The star goes by the clock of the film alone, so everybody sees it in the same place.
import {clamp,turn} from '../navigation.js';
import {makeSkill} from '../skill.js';
import {soften,fresh} from './shelf-films.js';
const {PI,sin,cos,min,max,abs,hypot,atan2,floor,round}=Math,ground=.018,none=[];
export const heroes=['girl','dog','cat','red'];
export const HOME=0,HELD=1,FLOOR=2;
// Where it stands in the nursery, where its light comes out, and the piece of wall it falls on.
export const lamp={x:7.24,z:-3.0},lens={x:7.42,y:.36,z:-3.0},wall={x:9.985,z0:-3.92,z1:-1.22,y0:.98,y1:2.60};
export const shelf={x:2.79,y:1.75,z:-3.51},ask={x:3.76,z:-3.88},cord={x:9.16,y:1.12,z:-5.21},hook={x:9.08,z:-4.86},beside={x:7.70,z:-2.96};
// The place in this list goes over the network: new ones to the end.
export const shows=['fish','mouse','rabbit','rocket','bones','disco','movie','octopus','ufo'],need=5;
export const titles=['Рыбки!','Мышка и сыр!','Кролик из шляпы!','Ракета!','Косточки танцуют!','Дискотека!','Погоня с тортами!','Осьминог!','Летающая тарелка!'];
// Another show: two round arrows in the lower corners of the picture, and between them, when one has just touched
// them, a strip of film with all nine. `r` is how big the arrows are, on a small screen bigger. No star comes so low.
export const arrow=(i,r)=>({z:i?wall.z1-r-.05:wall.z0+r+.05,y:wall.y0+r+.04}),cell=(i,r)=>({z:wall.z0+2*r+.13+(wall.z1-wall.z0-4*r-.26)*(i+.5)/shows.length,y:wall.y0+.17});
// How high a paw comes, how high the ears are, and how big a shadow may get before the star is afraid of it.
export const reach={girl:1.45,dog:.94,cat:.82,red:.82},ears={girl:1.30,dog:.74,cat:.52,red:.52},huge={girl:2.75,dog:4.6,cat:5,red:5};
const puss=h=>h==='cat'||h==='red',gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),acts=['','swat','miss','laugh','shrug','squint','sneeze','whip','call','boo'];
const last={swat:.5,miss:1.3,laugh:1.5,shrug:1.7,squint:1.0,sneeze:1.3,whip:1.05,call:.8,boo:1.2},hit=.17;
export const cinemaMedals=[
  {id:'cinema-paw',name:'Ловкая тень',hint:'Поймай пятерых на стене и ни разу не промахнись!',icon:'cinema-paw'},
  {id:'cinema-all',name:'Киноман',hint:'Досмотри до конца все девять мультиков!',icon:'cinema'}
];

// The shadow of a point: where it falls on the wall and how many times bigger it is there.
export function cast(x,y,z,o={}){const m=(wall.x-lens.x)/max(.12,x-lens.x);o.z=lens.z+(z-lens.z)*m;o.y=lens.y+(y-lens.y)*m;o.m=m;return o}
// From where to throw it so that it falls on this place of the wall.
export const spot=(z,m,o={})=>{o.x=lens.x+(wall.x-lens.x)/m;o.z=lens.z+(z-lens.z)/m;return o};

// ---- The star of a show: `k` which one, `t` seconds since it came. `u` and `v` 0…1 across and up the picture.
const dice=(a,b)=>{const v=sin(a*127.1+b*311.7+7.3)*4375.85;return v-floor(v)},soft=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
export function star(n,k,t,o={}){
  const s=1+.11*k,q=t*s;o.on=t>.55;o.dir=1;o.up=1;
  if(n===0){const a=q*.86+k*2.1;o.u=.5+.40*sin(a);o.v=.55+.22*sin(a*1.7+1);o.dir=cos(a)>0?1:-1}
  // Runs, stops to nibble, runs on.
  else if(n===1){const p=(q/3.3+k*.37)%2,l=p<1?p:2-p,e=l<.38?l/.38*.5:l<.62?.5:.5+(l-.62)/.38*.5;o.u=.09+.82*e;o.v=k%2?.70:.27;o.dir=p<1?1:-1;o.up=l<.38||l>.62?1:0}
  else if(n===2){const long=2.3/s,i=floor(t/long),p=t/long-i;o.u=[.19,.5,.81][floor(dice(i,k)*2.999)];o.up=soft(p/.18)*(1-soft((p-.80)/.18));o.v=.30+.34*o.up;o.on=o.on&&o.up>.6}
  else if(n===3){const a=q*1.05+k;o.u=.5+.36*sin(a)+.06*sin(3*a);o.v=.56+.27*cos(a);o.dir=cos(a)>0?1:-1;o.up=atan2(-.27*sin(a)*.6,.36*cos(a)+.18*cos(3*a))}
  else if(n===4){o.u=.5+.39*sin(q*.62+k*1.9);o.v=.34+.36*abs(sin(q*2.3));o.dir=cos(q*.62+k*1.9)>0?1:-1}
  else if(n===5){const a=q*.9+k*1.3;o.u=.5+.40*sin(a);o.v=.56+.24*sin(2*a);o.dir=cos(a)>0?1:-1}
  // A cake flies from one side to the other, and back.
  else if(n===6){const i=floor(q/2.7),p=q/2.7-i;o.dir=(i+k)%2?-1:1;o.u=.5+o.dir*(1.16*p-.58);o.v=.34+1.75*p*(1-p);o.on=o.on&&p>.10&&p<.90}
  else if(n===7){const a=q*.74+.30*sin(q*2.6)+k*1.7;o.u=.5+.39*sin(a);o.v=.54+.25*sin(a*1.31+2);o.dir=cos(a)>0?1:-1;o.up=.5+.5*cos(q*2.6)}
  // Hangs still, and all at once it is somewhere else.
  else{const i=floor(q/1.7),p=soft((q/1.7-i)/.26),f=j=>[.13+.74*dice(j,k+3),.44+.40*dice(j+9,k+5)],a=f(i-1),b=f(i);o.u=a[0]+(b[0]-a[0])*p;o.v=a[1]+(b[1]-a[1])*p;o.dir=b[0]>a[0]?1:-1;o.up=1-p}
  o.z=wall.z0+(wall.z1-wall.z0)*o.u;o.y=wall.y0+(wall.y1-wall.y0)*o.v;return o
}

export function makeCinema({w,nav,random=Math.random,emit,tell,taken,heroOf}){
  const proj={ord:0,kind:HOME,x:shelf.x,z:shelf.z,who:'',t:9,from:null,back:false,at:-99};
  // The sketchbook may borrow it for the wall only while it is still on the shelf.
  w.projectorTaken=()=>proj.kind!==HOME;
  const blind={ord:0,shut:0,how:0,t:9,p:0,at:-99};
  const film={ord:0,n:0,count:0,t:0,born:.8,since:99,by:'',z:0,y:0,on:false,taunt:99,fright:0,jump:99,at:-99};
  const pulls={},doing={},films={},wants={},guests={},still={},skill=makeSkill({wide:.20,from:.40,to:.92,random}),aimer=makeSkill({random});
  // What the page tells: how wide the picture is. The object of a game is copied once, so this lies one deeper.
  const now={aspect:1.33,inn:false,dark:0,row:0,seen:{},glance:0,strip:0,knob:.16};
  let time=0,said=0,away=0,left=-9,eager=true,goal=null,cool=0,shrugged=0,side=1;
  const idx=h=>heroes.indexOf(h),me=()=>w.me(),body=h=>w.body(h),mine=h=>{const b=body(h);return !!b&&!w.away(b)},here=h=>!!body(h)&&w.here(h),live=h=>w.here(h)&&w.live(h);
  const nursery=p=>p.x>6.25&&p.z<-1.36&&p.z>-5.4&&p.x<10.05,first=()=>heroes.filter(live)[0];
  const set=()=>proj.kind===FLOOR&&gap(proj,lamp)<.06,dark=()=>!!blind.shut&&film.on,mine2=()=>pulls[me()];
  const keeper=o=>{const h=heroes[o.ord%4];return live(h)?h:first()},rank=o=>(floor(o.ord/4)+1)*4+max(0,idx(me()));

  // ---- The three rows
  const where={x:0,y:0,z:0};
  function place(o=where){
    if(proj.kind===HOME){o.x=shelf.x;o.y=shelf.y;o.z=shelf.z}
    else if(proj.kind===HELD){const b=body(proj.who),h=proj.who;if(b){const f=h==='girl'?.27:h==='dog'?.40:.40;o.x=b.x+sin(b.heading)*f;o.z=b.z+cos(b.heading)*f;o.y=b.y+(h==='girl'?.84:h==='dog'?.13:.09)}else{o.x=proj.x;o.y=.1;o.z=proj.z}}
    else{o.x=proj.x;o.z=proj.z;o.y=ground+.09+(set()?.14:0)}
    return o
  }
  function apply(kind,x,z,who){
    const p=place({}),was=proj.kind,s=set();proj.from=p;proj.kind=kind;proj.x=x;proj.z=z;proj.who=who;proj.t=0;proj.at=time;
    if(kind===HELD)proj.back=s;
    const on=set();if(on!==film.on){film.on=on;if(on){shrugged=1.6;emit('on',{x:lamp.x,z:lamp.z});if(here(me())&&nursery(body(me())))now.glance=blind.shut?0:2.6}else emit('off',{x:p.x,z:p.z})}
    emit('proj',{kind,was,x:p.x,z:p.z,who})
  }
  function put(kind,x,z,who=''){proj.ord=rank(proj);apply(kind,x,z,who);rowProj();if(film.on&&!film.ord){film.ord=rank(film);film.born=film.t+.9;rowFilm()}}
  const rowProj=()=>{proj.at=time;tell(1,proj.ord,proj.kind,proj.x,proj.z,max(0,idx(proj.who)))};
  function shade(shut,how=0,by=me()){
    blind.shut=shut;blind.how=how;blind.t=0;blind.at=time;emit(shut?'shut':'open',{how,x:cord.x,z:cord.z,by});
    if(shut){film.born=max(film.born,film.t+.9);for(const h of heroes)if(here(h)&&nursery(body(h))&&how===2)begin(h,'sneeze')}
    else for(const h of heroes)if(here(h)&&nursery(body(h)))begin(h,'squint')
  }
  function draw(shut,how){blind.ord=rank(blind);shade(shut,how);rowBlind();if(film.on&&shut){film.ord=rank(film);rowFilm()}}
  const rowBlind=()=>{blind.at=time;tell(2,blind.ord,blind.shut,blind.how)};
  const rowFilm=()=>{film.at=time;tell(4,film.ord,film.n,film.count,round(film.t*100)/100,round(film.born*100)/100,max(0,idx(film.by)))};
  function next(n=(film.n+1)%shows.length){film.ord=rank(film);film.n=n;film.count=0;film.born=film.t+1.0;film.since=99;film.taunt=99;rowFilm();emit('next',{n,x:lamp.x,z:lamp.z})}

  // Somebody wants to see another one: with an arrow the next or the one before, on the strip any of them.
  function change(n){if(cool>0||!film.on)return;cool=.45;now.strip=5;n=(n+shows.length)%shows.length;if(n!==film.n||film.count>=need)next(n);emit('title',{n,x:lamp.x,z:lamp.z})}
  const knobs=()=>{const list=[];if(set()&&dark()){for(const i of [0,1])list.push({r:44,tap(){change(film.n+(i?1:-1))}});if(now.strip>.2)shows.forEach((s,i)=>list.push({r:30,tap(){change(i)}}));list.forEach((q,i)=>{const p=i<2?arrow(i,now.knob):cell(i-2,now.knob);q.x=wall.x-.08;q.y=p.y;q.z=p.z})}return list};

  // ---- The star, and the paw that wants it
  const S={},C={},T={};
  const out=()=>film.on&&film.count<need&&film.t>=film.born,actor=()=>star(film.n,film.count,max(0,film.t-film.born),S);
  const giant=h=>{const b=body(h);return !!b&&b.x>lens.x+.05&&cast(b.x,b.y+ears[h],b.z,T).m>huge[h]};
  const area=(b,k=0)=>b.x>7.82-k&&b.x<9.75+k&&b.z>-4.02-k&&b.z<-1.52+k&&b.y<.9;
  function mark(h,o=C){const b=body(h);cast(b.x+sin(b.heading)*.04,reach[h]+b.y-ground,b.z,o);return o}
  function strike(h){
    const s=actor(),c=mark(h);if(!out()||!s.on)return 'none';if(giant(h))return 'huge';
    return abs(c.z-s.z)<.27*aimer.help&&c.y>s.y-.20?'hit':'miss'
  }
  function begin(h,kind,loud=false){if(!last[kind]||!here(h))return;doing[h]={kind,t:0,done:false};if(loud)tell(5,idx(h),acts.indexOf(kind));const b=body(h);emit('act',{h,kind,x:b.x,z:b.z,y:b.y})}
  function swat(h){
    if(doing[h]&&doing[h].kind==='swat'||!here(h))return;begin(h,'swat',true);still[h]=0
  }
  function judge(h){
    const r=strike(h),s=S;
    if(r==='hit'){caught(h,s.z,s.y);film.ord=max(film.ord,1);rowFilm();aimer.done(true);if(h===me()){now.row++;if(now.row===need){now.row=0;emit('medal',{id:'cinema-paw'})}}return}
    if(r==='none')return;
    if(r==='huge'){film.fright=1.6;begin(h,'boo',true);emit('huge',{h,x:wall.x,z:s.z});return}
    if(h===me()){now.row=0;aimer.done(false)}taunt(h);tell(5,idx(h),2)
  }
  // It has missed: the star puts out its tongue, and whoever threw the paw slides down the wall with his shadow.
  function taunt(h){film.taunt=0;begin(h,'miss');emit('miss',{h,n:film.n,x:wall.x,z:body(h).z})}
  function caught(h,z,y){
    film.count++;film.by=h;film.z=z;film.y=y;film.since=0;film.born=film.t+2.0;film.taunt=99;
    emit('hit',{h,n:film.n,k:film.count,x:wall.x,z,y});for(const g of heroes)if(here(g)&&nursery(body(g))&&(!doing[g]||doing[g].kind!=='swat'))begin(g,'laugh')
  }

  // ---- The cord. `p` how far down, `hold` a hand is on it.
  function grip(h){const z=skill.zone(1);pulls[h]={p:0,hold:false,own:true,from:z.from,to:z.to,t:0,fly:0,push:0};tell(3,idx(h),1)}
  function loosen(h,quiet){const q=pulls[h];if(!q)return;delete pulls[h];const b=body(h);if(b&&!w.away(b)){b.y=b.floor=ground;b.tumble=0;b.air=false}if(!quiet&&q.own)tell(3,idx(h),0)}
  function letgo(h){
    const q=pulls[h];if(!q||!q.hold)return;q.hold=false;if(q.p<.06){q.p=0;tell(3,idx(h),1);return}
    if(q.p<q.from){skill.done(false);whip(h);tell(3,idx(h),3);return}
    const neat=q.p<=q.to;skill.done(neat);loosen(h);draw(1,neat?1:2)
  }
  function whip(h){const q=pulls[h];if(!q)return;q.high=q.p;q.p=0;q.hold=false;q.fly=last.whip;begin(h,'whip');emit('whip',{h,x:cord.x,z:cord.z});if(q.own){const z=skill.zone(1);q.from=z.from;q.to=z.to}}
  function tow(h,dt){
    const q=pulls[h],b=body(h);if(!b||q.own&&(w.away(b)||w.other(b))){loosen(h);return}
    q.t+=dt;if(q.hold){q.p=min(1,q.p+dt*.56);if(q.p>=1&&q.own)letgo(h);if(pulls[h]!==q)return}
    if(!q.own){q.fly=max(0,q.fly-dt);if(q.t>14)delete pulls[h];return}
    if(q.fly>0){
      // Up with the cord, over he goes, and down again on his feet.
      q.fly=max(0,q.fly-dt);const u=1-q.fly/last.whip,far=(puss(h)?1.15:h==='dog'?.62:.42)*(.45+.55*q.high);b.y=ground+far*4*u*(1-u);b.tumble=h==='girl'?0:-soft(u);if(!q.fly){b.y=b.floor=ground;b.tumble=0;emit('land',{h,x:b.x,z:b.z})}
    }else b.y=ground+(puss(h)?.34*soft(q.hold?1-q.p:0)*min(1,q.p*8):0);
    b.floor=ground;b.air=false;b.speed=b.pace=0;b.x+=(hook.x-b.x)*min(1,dt*9);b.z+=(hook.z-b.z)*min(1,dt*9);b.heading+=turn(b.heading,PI)*min(1,dt*10)
  }
  const toCord=function*(k){
    const b=w.lead(),h=me();if(!(yield* k.bring(b,hook,2.3,.10,9))&&gap(b,hook)>.5)return;yield* k.look(b,cord,.16);
    if(blind.shut){begin(h,'swat',true);yield* k.wait(.2);draw(0,0)}else grip(h)
  };
  const closing=()=>w.play(toCord,{soft:true,name:'cinema-cord'});

  // ---- It is taken, carried, put down
  const free=h=>proj.kind!==HELD||!here(proj.who);
  const fetch=function*(k){
    const b=w.lead(),h=me(),home=proj.kind===HOME,goalAt=home?ask:near();
    if(!(yield* k.bring(b,goalAt,2.3,.10,12))&&gap(b,goalAt)>.6)return;yield* k.look(b,home?shelf:proj,.18);if(!free())return;
    if(home){begin(h,'call',true);emit('wake',{x:shelf.x,z:shelf.z,h});yield* k.wait(.75)}if(!free())return;
    put(HELD,b.x,b.z,h);yield* k.wait(.55)
  };
  const near=()=>{const b=w.lead();if(set())return beside;for(let i=0;i<9;i++){const a=atan2(b.x-proj.x,b.z-proj.z)+(i%2?1:-1)*(i>>1)*.5,p={x:proj.x+sin(a)*.42,z:proj.z+cos(a)*.42};if(nav.valid(p.x,p.z,.252))return p}return {x:proj.x,z:proj.z}};
  const setting=function*(k){
    const b=w.lead(),h=me();yield* k.bring(b,beside,2,.10,12);if(proj.who!==h||gap(b,beside)>.8)return;yield* k.look(b,lamp,.2);if(proj.who!==h)return;
    put(FLOOR,lamp.x,lamp.z);yield* k.wait(.35);yield* k.look(b,{x:10,z:b.z},.2)
  };
  const shelving=function*(k){
    const b=w.lead(),h=me();yield* k.bring(b,ask,2.2,.10,12);if(proj.who!==h||gap(b,ask)>.8)return;yield* k.look(b,shelf,.2);if(proj.who!==h)return;put(HOME,shelf.x,shelf.z);yield* k.wait(.5)
  };
  // Enough of it: down on the floor, right here. Whoever wants it picks it up again.
  const dropping=function*(k){const h=me();if(!holds(h))return;w.kit.rest(w.lead(),0);lay(h);yield* k.wait(.55)};
  const play=(scene,name)=>w.play(scene,{soft:true,name});
  const holds=h=>proj.kind===HELD&&proj.who===h;
  // Somebody else has him, or he goes to bathe: it stays where he was.
  function lay(h){const b=body(h),p=b||proj;let x=p.x,z=p.z;if(b)for(const d of [.38,.2,0]){const u=b.x+sin(b.heading)*d,v=b.z+cos(b.heading)*d;if(nav.valid(u,v,.12)){x=u;z=v;break}}put(FLOOR,x,z)}

  // ---- In the light: the stick leads him before the wall, and out again
  function enter(){now.inn=true;now.strip=max(now.strip,3.5);goal={t:0,x:8.4,z:[-2.25,-2.72,-3.15,-3.5][idx(me())]||-2.72};still[me()]=0;emit('enter',{})}
  function leave(){if(!now.inn)return;now.inn=false;left=time;eager=false;goal=null;const b=body(me());if(b&&!w.away(b)&&!b.air)b.y=b.floor=nav.move(b,0,0)}
  function walk(dt,input){
    const b=w.lead(),a=input&&input.a||0,f=input&&input.f||0,n=min(1,hypot(a,f)),h=me();
    if(!dark()||!b||w.other(b)||taken(b)||!area(b,.16)||pulls[h]){leave();return}
    if(!b.air&&b.floor<.3)b.y=b.floor;
    if(n>.14){goal=null;still[h]=0;w.kit.step(b,f,a,1.25*n,dt);return}
    if(goal){
      goal.t+=dt;if(goal.star&&out()){const s=actor();spot(s.z,goal.m,goal);goal.z=clamp(goal.z,-4.0,-1.55)}
      const x=goal.x-b.x,z=goal.z-b.z,d=hypot(x,z);if(d>.05&&goal.t<2.4&&still[h]<.6){w.kit.step(b,x,z,min(1.7,.35+d*4),dt);still[h]=b.pace<.1?still[h]+dt:0;return}
      const s=goal.swat;goal=null;if(s)swat(h)
    }
    // From the side: only like that a shadow has a nose, ears and a tail.
    if(abs(sin(b.heading-PI/2))>.2)side=cos(b.heading)>0?1:-1;w.kit.rest(b,dt);w.kit.face(b,{x:b.x+.45,z:b.z+side},dt,8)
  }
  // From here my shadow is just tall enough for that height.
  function tall(h,y){const now=mark(h).m,least=(y-.12-lens.y)/(reach[h]-lens.y);return clamp(now,max(1.9,least),max(1.3,huge[h]*.92))}

  // ---- Friends without a player: they come, sit down at the side, laugh, and sometimes try as well
  const seats=[{x:8.76,z:-3.66},{x:9.30,z:-1.74},{x:8.74,z:-1.62}];
  function audience(dt){
    const boss=dark()&&heroes.some(h=>live(h)&&here(h)&&nursery(body(h)));
    for(const h of heroes){
      const b=body(h),q=guests[h];
      if(!boss||!b||h===me()||!w.alone(b)||w.other(b)||doing[h]&&doing[h].kind==='whip'||taken(b)){if(q){delete guests[h];if(b&&mine(h)&&b.fun===films[h])b.fun=null}continue}
      if(!q){const free=seats.findIndex((s,i)=>!heroes.some(g=>guests[g]&&guests[g].i===i));if(free>=0)guests[h]={i:free,t:0,next:6+random()*5,stuck:0};continue}
      const s=seats[q.i];q.t+=dt;
      if(q.up>0){q.up-=dt;w.kit.go(b,q.to,1.7,dt,.1);if(q.up<=0||gap(b,q.to)<.12&&!q.did){q.did=true;swat(h);q.up=min(q.up,.7)}continue}
      if(w.kit.go(b,s,2.1,dt,.1)||gap(b,s)<.15){w.kit.face(b,{x:wall.x+1,z:-2.6},dt,6);q.sat=true}
      q.next-=dt;if(q.next<=0&&q.sat&&out()&&film.t-film.born>1){
        // When nobody has caught it for a long time, a friend shows how it goes.
        const help=film.t-film.born>19,a=actor(),m=tall(h,a.y),p=spot(a.z,m,{});q.next=help?3:9+random()*6;p.z=clamp(p.z+(help?0:.25*(random()-.5)),-3.95,-1.6);if(nav.valid(p.x,p.z,.252)){q.up=1.7;q.to=p;q.did=false}
      }
    }
  }

  // ---- Every small step
  function tick(dt,push=0,input){
    time+=dt;proj.t+=dt;blind.t+=dt;cool=max(0,cool-dt);now.glance=max(0,now.glance-dt);now.strip=max(0,now.strip-dt);if(push<.2)eager=true;if(push>.5)now.glance=0;
    // The blinds follow the hand, or they roll.
    const pull=heroes.map(h=>pulls[h]?pulls[h].p:0).reduce((a,b)=>max(a,b),0),to=blind.shut?1:pull;blind.p+=(to-blind.p)*(1-Math.exp(-dt*(to>blind.p?16:9)));
    now.dark=blind.p;
    if(film.on){
      film.t+=dt;film.since+=dt;film.taunt+=dt;film.jump+=dt;film.fright=max(0,film.fright-dt);
      if(film.count>=need&&film.since>1.6&&film.since-dt<=1.6){emit('finale',{n:film.n,x:wall.x,z:-2.6});for(const h of heroes)if(here(h)&&nursery(body(h)))begin(h,'laugh');const b=body(me());if(b&&nursery(b)&&dark()){now.seen[film.n]=1;if(Object.keys(now.seen).length===shows.length){now.seen={};emit('medal',{id:'cinema-all'})}}}
      if(film.count>=need&&film.since>6.4&&keeper(film)===me())next();
      if(!blind.shut&&(shrugged-=dt)<0){shrugged=8;for(const h of heroes)if(here(h)&&nursery(body(h))&&body(h).pace<.4&&!doing[h])begin(h,'shrug')}
    }
    for(const h of heroes)if(pulls[h])tow(h,dt);
    for(const h of heroes){
      const d=doing[h],b=body(h);if(!b){delete doing[h];continue}
      if(d){d.t+=dt;if(d.kind==='swat'&&!d.done&&d.t>=hit){d.done=true;if(mine(h)&&dark()&&(h===me()?now.inn:!!guests[h]))judge(h)}if(d.t>=last[d.kind]&&doing[h]===d)delete doing[h]}
      if(h!==me()||!now.inn)still[h]=b.pace<.06&&!b.air?(still[h]||0)+dt:0;else if(!goal&&push<.14)still[h]+=dt
    }
    const b=body(me());
    // Whoever only runs through the light on his way, sent by a finger, is not stopped in it.
    if(b&&!now.inn&&eager&&time-left>.9&&(push>.2||(b.pace||0)<.5)&&dark()&&area(b)&&!b.air&&!w.busy()&&!w.other(b)&&!holds(me())&&!mine2()&&!taken(b))enter();
    if(now.inn)walk(dt,input);
    // A firm push while no hand is on the cord: he goes away from it.
    {const q=mine2();if(q&&!q.hold&&!q.fly){q.push=push>.5?q.push+dt:0;if(q.push>.25)loosen(me())}}
    audience(dt);
    // Who carries it and has gone, or has something else to do.
    if(proj.kind===HELD){
      const c=body(proj.who);if(c){proj.x=c.x;proj.z=c.z}
      if(!c||!w.here(proj.who)){if(keeper(proj)===me()||first()===me())put(FLOOR,nav.valid(proj.x,proj.z,.12)?proj.x:8.0,nav.valid(proj.x,proj.z,.12)?proj.z:-2.4)}
      else if(mine(proj.who)&&(w.other(c)||!w.busy()&&taken(c)))lay(proj.who)
    }
    // Nobody is there any more: by and by it is all as it was.
    if(first()===me()){
      const crowd=heroes.some(h=>live(h)&&here(h)&&(nursery(body(h))||proj.kind===FLOOR&&!set()&&gap(body(h),proj)<3));
      away=crowd||proj.kind===HELD||proj.kind===HOME&&!blind.shut?0:away+dt;if(away>45){away=0;if(proj.kind===FLOOR)put(HOME,shelf.x,shelf.z);if(blind.shut)draw(0,0)}
    }
    // Whoever has touched a thing last says it again now and then, one at a time.
    if((said-=dt)<=0){
      said=1.3;const list=[[proj,rowProj,proj.kind!==HOME],[blind,rowBlind,!!blind.shut],[film,rowFilm,film.on]].filter(q=>q[0].ord&&keeper(q[0])===me()&&(q[2]||time-q[0].at<9)).sort((a,b)=>a[0].at-b[0].at)[0];
      if(list){const at=list[0].at;list[1]();if(!list[2])list[0].at=at}
    }
    for(const h of heroes)dress(h,dt)
  }

  // ---- What the four of them do with their bodies, on every screen alike
  const both=(f,half,y,z)=>{f.right=f.left=1;f.rx=-half;f.lx=half;f.ry=f.ly=y;f.rz=f.lz=z},wave=(t,a,b)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a));
  function pose(h,f,d,b){
    const girl=h==='girl',q=pulls[h];
    if(q){
      const s=sin(q.t*(q.hold?9:3)),u=q.hold?1:.35;
      if(q.fly>0){f.mouth=.9;f.wide=1;f.whee=1;if(girl){both(f,.10,1.30,.22);f.grip=-1}else{f.rear=.8;f.puff=.8}return true}
      if(girl){f.right=f.left=1;f.rx=-.02;f.lx=.02;f.ry=1.14+.14*s*u;f.ly=1.14-.14*s*u;f.rz=f.lz=.30;f.grip=-1;f.lean=-.10*u;f.hx=-.12;f.cheek=.6*u;f.mouth=q.hold?.15:0}
      else{f.rear=.95;f.hx=-.40+.10*s*u;f.mouth=h==='dog'?.45:.2;f.hz=.12*s*u;f.paw=1;f.px=0;f.py=h==='dog'?.70:.60;f.pz=.22;f.wide=.4;f.wag=1;if(q.hold)f.shut=.35}
      return true
    }
    let any=false;
    if(d){
      any=true;const t=d.t,k=d.kind;
      if(k==='swat'){const u=wave(t,0,.5),up=min(1,u*1.7);if(girl){f.right=up;f.rx=-.09;f.ry=1.20+.27*u;f.rz=.16;f.flat=1;f.mouth=.3*u;f.wide=.4}else{f.rear=up;f.paw=up;f.px=-.03;f.py=(h==='dog'?.62:.52)+.22*u;f.pz=.20;f.hx=-.35*up;f.mouth=.35*u;f.wide=.5}}
      else if(k==='miss'){const u=wave(t,0,1.3);f.squash=.35*u;f.shut=t<.5?1:0;f.hz=.30*u;f.droop=u;f.cheek=.7*u;if(girl){f.right=u;f.rx=-.07;f.ry=1.22;f.rz=.05;f.flat=1}}
      else if(k==='laugh'){const u=wave(t,0,1.5),r=sin(t*21);f.mouth=.75*u;f.shut=.8*u;f.hx=-.22*u;f.squash=.10*r*u;f.wag=1;if(girl){f.laugh=u;both(f,.10,.86,.15);f.right*=u;f.left*=u}else f.hz=.12*r*u}
      else if(k==='shrug'){const u=wave(t,0,1.7),v=min(1,u*1.8);f.hz=.34*v;f.wide=.5*v;f.mouth=.08;if(girl){both(f,.36,1.02,.14);f.right*=v;f.left*=v;f.flat=1;f.squash=-.10*v}else f.hx=-.16*v}
      else if(k==='squint'){f.shut=.92*min(1,wave(t,-.2,1)*2);f.hx=.12;if(girl){f.right=min(1,wave(t,0,1)*2);f.rx=-.02;f.ry=1.24;f.rz=.17;f.flat=1}}
      else if(k==='sneeze'){const a=t<.62?t/.62:0,c=wave(t,.62,1.1);f.hx=-.42*a+.5*c;f.shut=a>.4||c?1:0;f.mouth=.6*a+.3*c;f.squash=-.1*a+.35*c;f.puff=c}
      else if(k==='whip'){f.whee=wave(t,0,1.05);f.mouth=.8}
      else if(k==='call'){const u=min(1,wave(t,0,.8)*1.8);if(girl){both(f,.15,1.30,.22);f.right*=u;f.left*=u;f.hx=-.4*u;f.mouth=.4*u}else{f.rear=.9*u;f.hx=-.45*u;f.mouth=.6*u;f.wag=1}}
      else if(k==='boo'){const u=min(1,wave(t,0,1.2)*1.6);if(girl){both(f,.30,1.38,.14);f.right*=u;f.left*=u;f.mouth=.7*u}else{f.rear=u;f.paw=u;f.px=-.10;f.py=.66;f.pz=.18;f.mouth=.8*u;f.puff=u}f.wide=u}
    }
    if(holds(h)&&proj.t>.25){
      any=true;const s=sin(time*7)*min(1,b.pace);
      if(girl){both(f,.155,.83,.27);f.flat=.6;f.lean=-.06;f.hz=.05*s}else if(h==='dog'){f.mouth=.22;f.hx=-.16;f.wag=1}else{f.hx=.22;f.bow=.12;f.shut=.25;f.hz=.10*s}
    }else if(!any&&dark()&&area(b,.3)&&(still[h]||0)>(guests[h]?.5:3.2)&&!b.air){
      any=true;const s=sin(time*1.4+idx(h)),r=film.t*9+idx(h)*1.3;
      // To the mirror ball nobody sits still.
      if(shows[film.n]==='disco'){f.mouth=.35;f.wag=1;f.squash=.14*sin(r*2);f.hz=.22*sin(r);if(girl){f.right=f.left=1;f.rx=-.24;f.lx=.24;f.ry=1.16+.22*sin(r);f.ly=1.16-.22*sin(r);f.rz=f.lz=.12;f.twist=.3*sin(r)}else{f.rear=.85;f.hands=0;f.paw=.6+.4*sin(r);f.px=-.04;f.py=(h==='dog'?.60:.48)+.08*sin(r);f.pz=.20;f.hx=-.15}return true}
      if(girl){f.hip=1;f.hipy=.17;f.hipz=-.05;f.bend=.12;f.feet=1;f.ux=-.10;f.vx=.10;f.uy=f.vy=.04;f.uz=f.vz=.42;f.toe=-.4;both(f,.13,.40,.28)}else f.sit=1;f.hx=-.24;f.hz=.10*s;f.wag=.6;f.wide=.3
    }
    return any
  }
  function dress(h,dt){
    const b=body(h);if(!b){delete films[h];return}
    let f=films[h];if(b.fun&&b.fun!==f)return;
    const o=wants[h]||(wants[h]=fresh());for(const n in o)o[n]=0;let want=pose(h,o,doing[h],b)?o:null;if(want)want.k=1;
    if(!f){if(!want)return;f=films[h]=fresh()}
    if(soften(f,want,dt))b.fun=f;else if(b.fun===f)b.fun=null
  }

  // ---- The lens
  const shot={x:0,y:0,z:0,tx:0,ty:0,tz:0,fov:50,time:.7,follow:4.5,cut:false};
  const aim=(x,y,z,tx,ty,tz,fov,cut=false)=>{shot.x=x;shot.y=y;shot.z=z;shot.tx=tx;shot.ty=ty;shot.tz=tz;shot.fov=fov;shot.cut=cut;return shot};
  function view(){
    const h=me(),b=body(h),wide=now.aspect>=1,d=doing[h];if(!b)return null;
    if(pulls[h])return wide?aim(7.80,1.44,-3.30,8.98,1.04,-5.25,60):aim(8.10,1.52,-3.10,9.10,1.02,-5.2,76);
    if(d&&d.kind==='call'||proj.kind===HELD&&proj.who===h&&proj.t<.5&&proj.from&&proj.from.y>1.5)return wide?aim(4.92,1.55,-4.42,3.15,1.18,-3.62,56):aim(4.90,1.55,-4.42,3.2,1.10,-3.66,76);
    if(now.inn&&film.count>=need&&film.since>2.9&&film.since<4.9)return aim(9.62,1.02,-2.0,b.x-.1,h==='girl'?.86:.42,b.z-.05,wide?54:70,film.since<3.0);
    if(now.inn||now.glance>0&&nursery(b)&&film.on)return wide?aim(7.04,1.86,-2.56,10,1.16,-2.56,min(66,64+(now.aspect>1.6?-6:0)),film.count>=need&&film.since>=4.9&&film.since<5.0):aim(6.98,1.90,-2.56,10,1.14,-2.56,90,film.count>=need&&film.since>=4.9&&film.since<5.0);
    return null
  }

  // ---- What the yellow button says
  const pulling={id:'cinema-pull',label:'Держи!',icon:'cinema-cord',at:null,hold:{down(){const q=mine2();if(q&&!q.fly){q.hold=true;q.t=0;tell(3,idx(me()),2);emit('grip',{x:cord.x,z:cord.z})}},up(){letgo(me())}}};
  const paw={id:'cinema-paw',label:'Лапой!',icon:'cinema-paw',at:null,tap(){if(cool>0)return;cool=.42;goal=null;swat(me())}},more={id:'cinema-next',label:'Дальше!',icon:'cinema-next',at:null,tap(){change(film.n+1)}};
  const bring=()=>{if(w.lead())w.send(beside,()=>play(setting,'cinema-set'))},take=()=>play(fetch,'cinema-take');
  function reachIt(){const p=proj.kind===HOME?ask:near();if(gap(w.lead(),p)<.6)take();else w.send(p,take)}
  function offers(b){
    const h=me(),list=[],in2=nursery(b);if(b.y>.5||w.other(b))return list;
    if(holds(h)){
      // With it in the hands the button knows only one thing: where to with it.
      const home=proj.back,at=home?ask:beside,d=gap(b,at),there=d<1.3&&(home?b.x<6.25:in2);
      list.push(there?{id:'cinema-set',label:home?'На полку!':'Поставь!',icon:home?'cinema-shelf':'cinema',at:b,range:9,far:true,bias:-50,soft:true,scene:home?shelving:setting}
        :{id:'cinema-bring',label:home?'На полку!':'В детскую!',icon:home?'cinema-shelf':'cinema-go',at:b,range:9,far:true,bias:-50,tap(){if(home)w.send(ask,()=>play(shelving,'cinema-shelve'));else bring()}});
      return list
    }
    if(proj.kind===HOME)list.push({id:'cinema-take',label:'Возьми!',icon:'cinema',at:ask,look:shelf,range:1.35,bias:.05,soft:true,scene:fetch});
    else if(proj.kind===FLOOR&&proj.t>.8)list.push({id:'cinema-take',label:set()?'Унести':'Возьми!',icon:set()?'cinema-shelf':'cinema',at:{x:proj.x,z:proj.z},range:set()?.62:1.2,bias:!set()?.1:proj.t<9||!blind.shut?.9:0,soft:true,scene:fetch});
    if(in2){
      if(film.on&&dark())list.push({id:'cinema-in',label:'В кино!',icon:'cinema',at:b,range:9,bias:min(blind.t,proj.t)<7?-.5:.75,tap(){eager=true;left=-9;w.send({x:8.45,z:-2.75})}});
      const d=gap(b,hook),far=film.on&&!blind.shut;list.push({id:'cinema-cord',label:blind.shut?'Открой!':far?'Закрой жалюзи!':'Тяни!',icon:blind.shut?'cinema-sun':'cinema-cord',at:far&&d>1?b:hook,range:far?9:1.0,bias:far&&d>1?.3:0,soft:true,scene:toCord});
      if(!film.on&&blind.shut&&proj.kind===HOME)list.push({id:'cinema-fetch',label:'За проектором!',icon:'cinema',at:b,range:9,bias:1.2,tap:reachIt})
    }
    return list
  }
  const g={bodyOf:body,skip:()=>next(),change,knobs,proj,blind,film,pulls,doing,guests,now,place,actor,out,mark,giant,area,set,dark,live,here,seats};
  return Object.assign(g,{tick,view,offers,
    // With it in the hands there is more to choose than where the yellow button wants to go.
    extras(b){
      if(!holds(me())||proj.t<.6)return none;const list=[{id:'cinema-put',label:'Поставь тут!',icon:'cinema-down',tap(){play(dropping,'cinema-put')}}];
      if(!proj.back&&w.roomOf(b)==='kitchen')list.push({id:'cinema-home',label:'На полку!',icon:'cinema-shelf',tap(){w.send(ask,()=>play(shelving,'cinema-shelve'))}});return list
    },
    has:b=>{const h=heroOf(b);return !!h&&(!!pulls[h]&&(h!==me()||pulls[h].own)||h===me()&&now.inn||!!guests[h]&&h!==me())},
    busy:()=>!!mine2()||now.inn,steer:()=>!!mine2()||now.inn,
    speed:()=>holds(me())?.82:doing[me()]&&doing[me()].kind==='sneeze'?.3:1,
    prompt(){
      const h=me(),b=body(h);if(!b)return null;if(pulls[h]){if(pulls[h].fly>0)return null;pulling.at=b;return pulling}
      if(!now.inn)return null;if(b.x<lens.x+.62&&abs(b.z-lens.z)<.55){more.at=b;return more}paw.at=b;return paw
    },
    gauge(){const q=mine2();return q&&!q.fly?{value:q.p,from:q.from,to:q.to,warm:[max(0,q.from-.09),q.from],hot:[q.to,1],icon:'cinema-cord'}:null},
    things(){
      const r=w.room(),list=[];if(r!=='playroom')return list;
      list.push({x:cord.x,y:cord.y,z:cord.z,r:44,tap(){closing()}});if(proj.kind===FLOOR)list.push({x:proj.x,y:.3,z:proj.z,r:40,tap(){reachIt()}});return list.concat(knobs())
    },
    // A finger on the picture: my shadow goes there and strikes. On the floor: go there. Elsewhere: out of the light.
    tap(p,px){
      const h=me(),b=body(h);if(mine2()){loosen(h);return false}if(!now.inn||!b)return false;
      const s=out()&&actor(),far=s?px(at3(s.z,s.y)):99;let knob=null,by=1;for(const q of knobs()){const d=px(q);if(d<q.r&&d/q.r<by&&d<far){knob=q;by=d/q.r}}if(knob){knob.tap();return true}
      if(far<62){goal={t:0,swat:true,star:true,m:tall(h,s.y)};spot(s.z,goal.m,goal);still[h]=0;return true}
      let best=null,least=46;for(let i=0;i<=12;i++)for(let j=0;j<=6;j++){const z=wall.z0+(wall.z1-wall.z0)*i/12,y=wall.y0+(wall.y1-wall.y0)*j/6,d=px(at3(z,y));if(d<least){least=d;best=[z,y]}}
      if(proj.kind===FLOOR&&px({x:proj.x,y:.3,z:proj.z})<44){change(film.n+1);return true}
      if(best){goal={t:0,swat:true,star:false,m:tall(h,best[1])};spot(best[0],goal.m,goal);still[h]=0;return true}
      if(p&&area(p)&&nav.valid(p.x,p.z,.252)){goal={t:0,x:p.x,z:p.z};still[h]=0;return true}
      return false
    },
    menu(){
      const h=me(),b=body(h);if(!b)return none;const on=film.on;
      return [{id:'cinema',title:'Кино на стене',icon:'cinema',at:on?dark()?{x:8.45,z:-2.75}:{x:hook.x,z:hook.z}:holds(h)?beside:proj.kind===HOME?ask:near(),
        then(){if(holds(h))play(setting,'cinema-set');else if(!on)take();else if(!blind.shut)closing();else{eager=true;left=-9}}}]
    },
    jump(){if(mine2()){loosen(me());return true}if(now.inn){const b=body(me());w.leap(b);return true}return false},
    voice(){if(now.inn&&out()){film.jump=0;emit('startle',{x:wall.x,z:actor().z})}return false},
    full:()=>holds(me())||!!mine2(),
    lumps:()=>proj.kind===FLOOR?[{x:proj.x,z:proj.z,r:.17}]:none,
    release(){const h=me();if(pulls[h])loosen(h);leave()},
    gone(h){
      if(pulls[h])delete pulls[h];delete doing[h];delete guests[h];const b=body(h),f=films[h];if(b){if(f&&b.fun===f)b.fun=null;b.tumble=0}delete films[h];
      if(proj.kind===HELD&&proj.who===h&&(keeper(proj)===me()||first()===me())){const ok=nav.valid(proj.x,proj.z,.12);put(FLOOR,ok?proj.x:8.0,ok?proj.z:-2.4)}
    },
    greet(){if(heroes.filter(live).slice(0,2).indexOf(me())<0)return;if(proj.ord)rowProj();if(blind.ord)rowBlind();if(film.ord)rowFilm();const h=me();if(pulls[h])tell(3,idx(h),pulls[h].hold?2:1)},
    hear(from,op,a,b,c,d,e,f){
      if(op===1){
        if(!(a>proj.ord)||b<0||b>2||!heroes[e]){if(a<proj.ord&&keeper(proj)===me()&&time-proj.at>.6)rowProj();return}
        proj.ord=a;const h=heroes[e];if(proj.kind===b&&gap(proj,{x:c,z:d})<.02&&proj.who===(b===HELD?h:''))return;apply(b,c,d,b===HELD?h:'')
      }else if(op===2){
        if(!(a>blind.ord)){if(a<blind.ord&&keeper(blind)===me()&&time-blind.at>.6)rowBlind();return}
        blind.ord=a;if(!!b!==!!blind.shut)shade(b?1:0,c,from);if(b)for(const h of heroes)if(pulls[h])loosen(h)
      }else if(op===4){
        // The later order wins, in the same show the higher count, and of the clock the word of whoever leads it.
        if(!shows[b]||a<film.ord||a===film.ord&&c<film.count){if(keeper(film)===me()&&time-film.at>.6)rowFilm();return}
        const same=a===film.ord&&b===film.n;
        if(same&&c>film.count){const s=star(film.n,film.count,max(0,d-film.born),{});film.count=c-1;film.t=d;caught(heroes[f]||from,s.z,s.y);film.born=e;film.count=c;return}
        const was=film.n;film.ord=a;if(!same){film.n=b;film.count=c;film.since=c>=need?3:99;film.taunt=99;if(was!==b&&film.on)emit('next',{n:b,x:lamp.x,z:lamp.z})}
        film.born=e;if(abs(d-film.t)>.45||!same)film.t=d;else film.t+=(d-film.t)*.3
      }else{
        const h=heroes[a],y=h&&body(h);if(!y||!w.away(y))return;
        if(op===3){
          const q=pulls[h];if(!b){delete pulls[h];return}
          if(!q)pulls[h]={p:0,hold:b===2,own:false,from:.5,to:.7,t:0,fly:0,push:0};else{q.t=0;if(b===3)whip(h);else q.hold=b===2}
          if(b===2)emit('grip',{x:cord.x,z:cord.z});if(b===3&&pulls[h])pulls[h].fly=last.whip
        }else if(op===5){if(b===2)taunt(h);else if(acts[b])begin(h,acts[b])}
      }
    }
  });
  function at3(z,y){return {x:wall.x,y,z}}
}
