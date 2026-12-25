import {clamp,turn} from '../../navigation.js';
import {prepareJump} from '../../leap.js';
import {BURST} from './snow-films.js';

// Snowballs one can dodge, in summer water balloons. A ball does not follow anybody any more: it
// flies in an arc to where he will be if he goes on like that, a ring on the ground shows the place,
// and whoever sees it steps aside, turns round or jumps. A tap throws at once, high and slowly; the
// longer the finger stays on the button, the flatter and faster it goes. So there are tricks: wait
// until he stands, a high one and a quick one after it, from behind.
// Three hits on the same one make a snowman of him for two seconds, three dodges in a row a «Ловкач».
//
// Whoever has thrown says once from where to where it flies, and it is the same arc on every screen.
// The owner of a body alone says whether it was hit. A friend whom the game leads gets into the
// mood when somebody throws at him: he runs about, dodges now and then and throws back, see duel.
// The round of two teams is battle.js: it lays its walls and its teams into `now.arena`.
// Rules only: no three, no page, no sound, Node plays them.
const {PI,sin,cos,abs,min,max,hypot,atan2,round,floor,sqrt}=Math;
const heroes=['girl','dog','cat','red'],none=[],gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export const snowMedals=[
  {id:'snow-sniper',name:'Снайпер',hint:'Попади три раза подряд в одного и того же.',icon:'snow-sniper'},
  {id:'snow-dodger',name:'Ловкач',hint:'Увернись от трёх бросков подряд.',icon:'snow-dodger'}
];
// ---- The arc. `p`: 0 a tap, 1 held to the end. How long it is in the air, how high it goes.
export const reach=8.6,full=.95,pauseFor=.55;
export const flight=(d,p)=>(.56+.105*d)*(1-p)+(.26+.050*d)*p;
const top=(d,p)=>(.55+.17*d)*(1-p)+(.10+.055*d)*p;
// Seconds of the finger on the button: a short one is a tap.
export const power=t=>clamp((t-.20)/(full-.20),0,1);
// How wide and how tall they are for a ball, where it leaves the hand and where one aims.
const wide={girl:.35,dog:.43,cat:.37,red:.37},tall={girl:1.42,dog:.84,cat:.62,red:.62},from={girl:1.22,dog:.58,cat:.48,red:.48},aimAt={girl:.62,dog:.34,cat:.22,red:.22};
// Over the edge of a wall: there only the head looks out, and that of an animal is up on two legs.
const headAt={girl:1.08,dog:.98,cat:.86,red:.86};
export function arc(q){
  const d=hypot(q.ax-q.sx,q.az-q.sz);q.T=flight(d,q.p);q.g=8*top(d,q.p)/(q.T*q.T);q.vy=(q.ay-q.sy)/q.T+q.g*q.T/2;return q
}
// Where it is `t` seconds after it has left the hand. Behind the place it goes on down to the ground.
export function along(q,t,o=q){const u=t/q.T;o.x=q.sx+(q.ax-q.sx)*u;o.z=q.sz+(q.az-q.sz)*u;o.y=q.sy+q.vy*t-q.g*t*t/2;return o}
// Where it comes down on the ground, seconds and place.
export function landing(q,o={}){const t=(q.vy+sqrt(q.vy*q.vy+2*q.g*(q.sy-.07)))/q.g;along(q,t,o);o.t=t;return o}

export function makeSnow({walk,nav,season='winter',random=Math.random,emit=()=>{},tell=()=>{},taken=()=>false,bodyOf}){
  const winter=season==='winter',{kit}=walk;
  const body=bodyOf||(h=>h==='girl'?walk.girl:h==='dog'?walk.dog:h===(walk.skin||'cat')?walk.cat:walk.mate);
  // `aim`: my finger is on the button. `arena`: the round has it, see battle.js. `fight`: how long the snow still flies.
  const now={balls:[],aim:null,arena:null,fight:0,time:0,winter};
  const hits={},streak={},safe={},duels={},windup={},known=[];
  // A medal is handed out with the next step: while one listens to the others nobody gets any.
  let time=0,shot=-9,serial=0,prize='';
  for(const h of heroes){hits[h]={at:-99,by:[]};streak[h]=0;safe[h]=-9}
  const me=()=>walk.me?walk.me():walk.who==='cat'?walk.skin||'cat':walk.who;
  const mine=h=>{const b=body(h);return !!b&&!walk.away(b)},live=h=>h===me()||!!walk.crew&&walk.crew.here(h);
  const antics=()=>walk.antics,acting=h=>antics()?antics().acting(h):'';
  const slot=h=>h===(walk.skin||'cat')?walk.tom:walk.mate;
  // Is he out here on his own feet?
  function out(h){
    const b=body(h);if(!b||b.perch||b.gone)return false;
    if(h==='girl'||h==='dog')return !(walk.car&&walk.car.out&&walk.car.out());
    const j=slot(h);return !!j&&j.out&&!j.on&&!j.den
  }
  const frozen=h=>acting(h)==='frosty'&&antics().age(h)<BURST+.15;
  // Is my own hero free to throw?
  function able(){
    const h=me(),b=body(h);
    return out(h)&&!walk.over&&!walk.busy()&&!b.air&&!walk.treasure&&!(walk.hunt&&walk.hunt.on)&&!(walk.car&&walk.car.riding())&&!(walk.see&&walk.see.riding())&&
      !(walk.games&&walk.games.busy())&&(now.arena?now.arena.may(h):!(walk.games&&walk.games.only()))&&(!antics()||antics().free(h)||acting(h)==='aim')
  }

  // ---- Whom it is meant for: rather the one before my nose than the nearest one
  function target(){
    const h0=me(),a=body(h0);let best='',least=1e9;
    if(!out(h0)||time-shot<pauseFor)return '';
    for(const h of heroes){
      if(h===h0||!out(h))continue;const b=body(h),d=gap(a,b);
      if(now.arena?!now.arena.foe(h0,h):d>reach||abs((a.y||0)-(b.y||0))>.8)continue;
      const c=cos(turn(a.heading,atan2(b.x-a.x,b.z-a.z))),s=d+2.4*(1-c)+(safe[h]>time+.8?3:0)+(now.arena?now.arena.cover(h)*2.4:0)-(live(h)?.4:0);
      if(s<least){least=s;best=h}
    }
    return best
  }
  // Where he will be when it comes down, if he runs on as he does. One sees the others a moment late,
  // and Lili gets quicker as she runs, so a little more than that. Never behind a bush or a wall.
  const spot={x:0,z:0};
  function lead(a,h,p,o=spot){
    const b=body(h);let T=flight(gap(a,b),p),x=b.x,z=b.z;
    const v=b.air||b.pace<.5?0:b.pace+(h==='dog'&&b.pace>2.3&&b.pace<3.4?.6:0),late=walk.away(b)?.26:0;
    for(let i=0;i<2;i++){
      let s=min(5,v*(T*1.04+late));x=b.x+sin(b.heading)*s;z=b.z+cos(b.heading)*s;
      if(s>.4&&!nav.clear(b,{x,z})){s*=.5;x=b.x+sin(b.heading)*s;z=b.z+cos(b.heading)*s}
      T=flight(hypot(x-a.x,z-a.z),p)
    }
    if(now.arena)now.arena.keep(h,(o.x=x,o.z=z,o));else{o.x=x;o.z=z}return o
  }

  // ---- A throw. `wind`: the arm takes so long; then it leaves the hand, and only then the others hear of it.
  function wind(h,to,p,held,at=null){
    if(windup[h])return false;
    windup[h]={to,p,at,wait:held?.10:.30,tone:floor(random()*6)};
    if(antics())antics().show('ball',h,to,0,held?.20:0);return true
  }
  function release(h){
    const w=windup[h];delete windup[h];const a=body(h);if(!a||!out(h)||w.to&&!out(w.to)&&!w.at)return;
    const at=w.at||lead(a,w.to,w.p),n=serial=serial%90+1,q=launch(h,w.to,a.x+sin(a.heading)*.12,a.z+cos(a.heading)*.12,at.x,at.z,w.p,w.tone,n);
    tell(1,heroes.indexOf(h)+10*(w.to?heroes.indexOf(w.to):9),q.sx,q.sz,q.ax,q.az,round(w.p*20)+100*w.tone+1000*q.over,n)
  }
  // The same on every screen.
  const r2=v=>round(v*100)/100;
  function launch(h,to,sx,sz,ax,az,p,tone,n,over=to&&now.arena?now.arena.over(to):0){
    const q={by:h,to,n,over,sx:r2(sx),sz:r2(sz),ax:r2(ax),az:r2(az),p:round(p*20)/20,sy:from[h]+(now.arena&&h!=='girl'?.32:0),ay:to?(over?headAt:aimAt)[to]:.12,tone,t:0,age:.05,x:sx,y:0,z:sz,dodge:false,fair:false,lx:0,lz:0};
    arc(q);q.y=q.sy;q.end=landing(q);if(now.balls.length>9)now.balls.shift();now.balls.push(q);
    // Would it hit him if he went on like that? Only then there is anything to dodge.
    if(to&&body(to)&&mine(to)){const o=lead(body(h),to,q.p);q.lx=o.x;q.lz=o.z;q.fair=hypot(o.x-q.ax,o.z-q.az)<.9}
    if(h===me()||to===me())now.fight=9;
    emit('throw',{who:h,to,x:q.x,y:q.y,z:q.z,p:q.p,mine:h===me(),me:to===me()});
    if(now.arena&&now.arena.thrown)now.arena.thrown(h);
    // A friend led by the game: he sees it coming, or he does not.
    if(to&&mine(to)&&!live(to)){if(!now.arena)provoke(to,h);q.dodge=now.arena?now.arena.sees(to,q):random()<.45}
    return q
  }
  // My button. A tap in one go, or the finger down and up again.
  function toss(to){if(!able()||now.aim)return false;to=to&&out(to)?to:target();if(!to||!wind(me(),to,0,false))return false;shot=time;now.fight=9;return true}
  function grip(on,to){
    if(on){
      if(!able()||now.aim)return false;to=to&&out(to)?to:target();if(!to)return false;
      now.aim={to,t:0,p:0,x:0,z:0,shown:false,q:{}};aiming(0);return true
    }
    const q=now.aim;if(!q)return true;now.aim=null;
    if(!able()){drop();return true}
    if(now.arena||gap(body(me()),body(q.to))<reach+2)if(wind(me(),q.to,power(q.t),q.shown)){shot=time;now.fight=9}
    return true
  }
  function drop(){now.aim=null;if(acting(me())==='aim')antics().quit(me())}
  // As long as the finger is on it: the ring runs along with him, and the arm goes back.
  function aiming(dt){
    const q=now.aim,h=me(),a=body(h);if(!q)return;
    q.t+=dt;if(!able()||!out(q.to)){drop();return}
    // He has run behind somebody else's back, or far away: whoever is nearer now.
    if(!now.arena&&gap(a,body(q.to))>reach+1.5||now.arena&&!now.arena.foe(h,q.to)){const o=target();if(!o){drop();return}q.to=o}
    q.p=power(q.t);const at=lead(a,q.to,q.p);q.x=at.x;q.z=at.z;
    Object.assign(q.q,{sx:a.x+sin(a.heading)*.12,sz:a.z+cos(a.heading)*.12,ax:at.x,az:at.z,p:q.p,sy:from[h]+(now.arena&&h!=='girl'?.32:0),ay:(now.arena&&now.arena.over(q.to)?headAt:aimAt)[q.to]});arc(q.q);
    if(!q.shown&&q.t>.2){q.shown=true;if(antics())antics().show('aim',h,q.to);tell(4,heroes.indexOf(h)+10*heroes.indexOf(q.to))}
    // Nobody holds his arm up for ever.
    if(q.t>3.3)grip(false)
  }

  // ---- In the air
  // How near this step of the way comes to a body, seen from above, and how high it is there.
  function meets(q,x0,y0,z0,b,h){
    const dx=q.x-x0,dz=q.z-z0,l=dx*dx+dz*dz,u=l>1e-9?clamp(((b.x-x0)*dx+(b.z-z0)*dz)/l,0,1):1,d=hypot(x0+dx*u-b.x,z0+dz*u-b.z),y=y0+(q.y-y0)*u;
    return d<wide[h]&&y<(b.y||0)+(now.arena?now.arena.tall(h,tall[h]):tall[h])&&y>(b.y||0)-.12
  }
  // True: it is gone.
  function fly(q,dt){
    const x0=q.x,y0=q.y,z0=q.z,A=now.arena;q.t+=dt;q.age+=dt;along(q,q.t);
    if(A&&A.wall(q,x0,y0,z0))return true;
    for(const h of heroes){
      // On the first half of its way it goes over the heads of his friends.
      if(h===q.by||h!==q.to&&q.t<q.T*.5||!out(h)||A&&!A.foe(q.by,h))continue;
      const b=body(h);if(!meets(q,x0,y0,z0,b,h))continue;
      // In a leap it flies past under his paws, and who has just had one is left in peace.
      if(mine(h)){if(b.air&&b.y>.3||safe[h]>time||!A&&taken(b)&&!duels[h])continue;struck(h,q);return true}
      // Another screen decides. Here one sees it burst already.
      emit('ghost',{x:q.x,y:max(.15,q.y),z:q.z,tone:q.tone});return true
    }
    if(q.t<q.end.t)return false;
    emit('land',{x:q.end.x,z:q.end.z,tone:q.tone,near:q.to===me()||q.by===me()});
    if(q.to&&mine(q.to))missed(q.to,q);return true
  }
  // ---- Hit! His owner counts. The third one within a while makes a snowman of him.
  function struck(h,q){
    const s=hits[h];if(time-s.at>22)s.by.length=0;s.at=time;s.by.push(q.by);streak[h]=0;
    let flag=0;if(s.by.length>=3){flag=s.by.filter(b=>b===q.by).length>1?2:1;s.by.length=0}
    safe[h]=time+(flag?4.4:now.arena?3.1:2.4);tell(2,heroes.indexOf(h)+10*heroes.indexOf(q.by),q.n,flag);reaction(h,q.by,flag)
  }
  function reaction(h,by,flag){
    const b=body(h);if(!b)return;
    if(h===me()){now.aim=null;delete windup[h]}
    if(antics())antics().show(flag?'frosty':'splat',h,by,floor(time)%2);
    if(b.goal!==undefined&&mine(h)&&flag)b.goal=null;
    emit(flag?'frosty':'hit',{who:h,by,x:b.x,y:b.y||0,z:b.z,mine:by===me(),me:h===me()});
    if(flag){
      if(flag===2&&by===me())prize='snow-sniper';
      // That is funny for everybody who has seen it.
      if(antics()&&!now.arena)for(const o of heroes)if(o!==h&&out(o)&&gap(body(o),b)<8&&antics().free(o)&&!now.aim)antics().show('haha',o,h)
    }
    if(now.arena)now.arena.hit(h,by,flag);
    else if(mine(h)&&!live(h))provoke(h,by)
  }
  // Past him! That counts only for whoever has moved: a bad throw is no art.
  function missed(h,q){
    const b=body(h);if(!out(h)||safe[h]>time||gap(b,{x:q.ax,z:q.az})>3)return;
    if(!q.fair||!(b.y>.1||hypot(b.x-q.lx,b.z-q.lz)>.42))return;
    const n=++streak[h];tell(3,heroes.indexOf(h)+10*heroes.indexOf(q.by),n);laugh(h,q.by,n);
    if(n>=3){streak[h]=0;if(h===me())prize='snow-dodger'}
  }
  function laugh(h,by,n){
    const b=body(h);if(antics()&&antics().free(h)&&!(h===me()&&now.aim)&&!windup[h])antics().show('nyah',h,by);
    emit('dodge',{who:h,by,n,x:b.x,y:b.y||0,z:b.z,me:h===me()});if(now.arena&&now.arena.dodge)now.arena.dodge(h,by)
  }

  // ---- A friend whom nobody plays gets into the mood. He keeps some metres between us, stops now and
  // then, takes aim and throws; after a while without snow in the air he comes back by himself.
  const led=h=>{const b=body(h);return !!b&&mine(h)&&!live(h)&&out(h)&&!taken(b)&&!walk.due(b)&&!(walk.aide&&walk.aide.busy(h==='red'?'cat':h))};
  function provoke(h,foe){
    if(foe===h||now.arena||!live(foe))return false;
    let d=duels[h];if(!d){if(!led(h))return false;d=duels[h]={foe,till:0,goal:null,rest:.2,aim:0,fresh:true};body(h).goal=null}
    d.foe=foe;d.till=time+13;return true
  }
  // From the pink button: a friend next to me runs off laughing, turns round, and there it comes.
  function duel(h,ask){
    if(!able()||now.arena||duels[h]||live(h)||!out(h)||mine(h)&&!led(h))return false;if(ask)return true;
    if(provoke(h,me()))duels[h].first=true;now.fight=9;emit('duel',{who:h,x:body(h).x,z:body(h).z});tell(5,heroes.indexOf(h),heroes.indexOf(me()));return true
  }
  function place(d,b,foe){
    // Where one sees him: before the other one rather than behind his back.
    const g=walk.lens&&d.foe===me()?atan2(foe.x-walk.lens.x,foe.z-walk.lens.z):foe.heading;
    for(let i=0;i<14;i++){
      const a=g+(random()*2-1)*(i<9?1.0:2.6),r=(d.first?3.2:2.9)+random()*2.1,p={x:foe.x+sin(a)*r,z:foe.z+cos(a)*r};
      if(nav.valid(p.x,p.z,.34)&&gap(p,b)>.8&&nav.clear(foe,p)&&!(walk.games&&walk.games.bars(p.x,p.z,.3)))return p
    }
    return null
  }
  function calm(h){const b=body(h);delete duels[h];if(!b)return;if(mine(h)){b.goal=null;b.way=[]}if(acting(h)==='aim')antics().quit(h);delete windup[h]}
  const coming=h=>now.balls.find(q=>q.to===h&&q.t<q.T);
  // A step out of its way, across it, there where there is room; on four paws now and then a leap.
  function aside(h,q,far=1.15){
    const b=body(h),x=q.ax-q.sx,z=q.az-q.sz,l=hypot(x,z)||1,s=(b.x-q.ax)*z/l-(b.z-q.az)*x/l>=0?1:-1;
    for(const k of [s,-s]){const p={x:b.x+z/l*k*far,z:b.z-x/l*k*far};if(nav.valid(p.x,p.z,.3)&&nav.clear(b,p))return p}return null
  }
  function fighter(h,d,dt){
    const b=body(h),foe=body(d.foe);
    if(!foe||!out(d.foe)||!out(h)||walk.away(b)||live(h)||now.arena||time>d.till||gap(b,foe)>14||walk.over||walk.games&&walk.games.only()){calm(h);return}
    const a=acting(h);if(a==='frosty'||a==='splat'&&antics().age(h)<1.1){kit.rest(b,dt);kit.face(b,foe,dt,4);d.goal=null;d.aim=0;return}
    if(a&&a!=='aim'&&a!=='ball'&&a!=='nyah'&&a!=='haha'&&a!=='splat'&&a!=='brr'){kit.rest(b,dt);return}
    const q=coming(h);
    // His eyes are quicker than his feet: he starts when it is half way.
    if(q&&q.dodge&&!d.off&&q.t>q.T*.32){d.off=q;d.aim=0;if(acting(h)==='aim')antics().quit(h);if(h!=='girl'&&random()<.35&&q.T-q.t>.3)d.hop=max(0,q.T-q.t-.42);else d.goal=aside(h,q)}
    if(d.off&&now.balls.indexOf(d.off)<0){d.off=null;d.hop=undefined}
    if(d.hop!==undefined){kit.rest(b,dt);if((d.hop-=dt)<=0){prepareJump(b,h!=='dog');d.hop=undefined}return}
    if(d.goal){
      if(kit.go(b,d.goal,d.off?3.3:d.first?3.4:3,dt,.14)||(d.late=(d.late||0)+dt)>4){d.goal=null;d.late=0;d.rest=d.first?.15:.2+random()*.6}
      return
    }
    kit.rest(b,dt);kit.face(b,foe,dt,9);
    if(d.aim>0){
      if((d.aim-=dt)<=0){
        // Not every one of them is good: that is what makes it a game.
        const p=random()<.3?.35+.5*random():0,at=lead(b,d.foe,p,{x:0,z:0}),bad=random()<(d.first?.0:.42),k=random()*2*PI,r=bad?.55+.7*random():.10*random();
        d.first=false;at.x+=sin(k)*r;at.z+=cos(k)*r;wind(h,d.foe,p,true,at);d.rest=.55
      }
      return
    }
    if((d.rest-=dt)>0)return;
    const g=gap(b,foe);
    if(g<2.2||d.fresh||random()<.25||g>7||!nav.clear(b,foe)){d.fresh=false;d.goal=place(d,b,foe);d.rest=.4;if(!d.goal)d.rest=1}
    // Never while he is still white: a child shall have time to laugh.
    else if(safe[d.foe]<time&&!coming(d.foe)&&time-(d.shot||-9)>1.6&&!frozen(d.foe)){d.shot=time;d.aim=.5+.4*random();if(antics())antics().show('aim',h,d.foe);tell(4,heroes.indexOf(h)+10*heroes.indexOf(d.foe))}
    else d.rest=.3
  }

  // ---- Every small step
  function tick(dt){
    time+=dt;now.time=time;now.fight=max(0,now.fight-dt);
    if(prize){const id=prize;prize='';emit('medal',{id})}
    if(now.aim)aiming(dt);
    for(const h of heroes)if(windup[h]&&(windup[h].wait-=dt)<=0){if(mine(h))release(h);else delete windup[h]}
    for(const h in duels)fighter(h,duels[h],dt);
    for(let i=0;i<now.balls.length;)if(fly(now.balls[i],dt))now.balls.splice(i,1);else i++;
    // White all over he stands where he is, whoever leads him.
    for(const h of heroes)if(frozen(h)&&mine(h)&&!duels[h]&&!now.arena){const b=body(h);b.goal=null;kit.rest(b,dt)}
  }
  function hear(who,op,a,...v){
    const h=heroes[a%10],o=heroes[floor(a/10)];
    if(op===5){if(heroes[a]&&heroes[v[0]]&&mine(heroes[a]))provoke(heroes[a],heroes[v[0]]);return}
    if(!h)return;
    if(op===1){
      if(v.length<6||v.some(x=>!Number.isFinite(x)))return;
      const [sx,sz,ax,az,c,n]=v,key=h+n;if(mine(h)||known.indexOf(key)>=0)return;known.push(key);if(known.length>8)known.shift();
      if(antics())antics().show('ball',h,o||'',0,.28);launch(h,o||'',sx,sz,ax,az,c%100/20,floor(c/100)%10,n,floor(c/1000))
    }else if(op===2){
      if(!o||mine(h))return;const [n,flag]=v,i=now.balls.findIndex(q=>q.by===o&&q.n===n);if(i>=0)now.balls.splice(i,1);reaction(h,o,flag)
    }else if(op===3){if(o&&!mine(h))laugh(h,o,v[0])}
    else if(op===4){if(o&&!mine(h)&&antics())antics().show('aim',h,o)}
  }
  // My own two seconds as a snowman, seen from before: everybody shall see that face. In a battle
  // there is a wall before him, so he turns round to the lens, see battle.js.
  const eye={x:0,z:0,yaw:0,far:0,high:0,y:.5,id:''};let faced=0;
  function view(aspect=1.33){
    const h=me();if(!frozen(h)||antics().age(h)<.12){eye.id='';return null}
    const b=body(h),first=eye.id!=='frosty';if(first||!now.arena&&antics().age(h)<.3){eye.id='frosty';const l=walk.lens,to=l?atan2(l.x-b.x,l.z-b.z):b.heading;faced=now.arena?to:b.heading+clamp(turn(b.heading,to),-.6,.6)}
    eye.x=b.x;eye.z=b.z;eye.yaw=-faced;eye.far=h==='girl'?2.35:h==='dog'?2.0:1.75;eye.high=h==='girl'?1.15:.85;eye.y=h==='girl'?.78:h==='dog'?.46:.36;return eye
  }
  function release2(){now.aim=null;for(const h in duels)calm(h);for(const h in windup)delete windup[h]}
  // For the friends in battle.js: everybody sees the arm go back; and a throw that misses by `off` metres.
  const warn=(h,to)=>tell(4,heroes.indexOf(h)+10*heroes.indexOf(to));
  function shy(h,to,p,off){const at=lead(body(h),to,p,{x:0,z:0}),k=random()*2*PI;at.x+=sin(k)*off;at.z+=cos(k)*off;return wind(h,to,p,true,at)}
  return {now,tick,hear,warn,shy,toss,grip,target,duel,view,release:release2,wind,aside,coming,safeUntil:h=>safe[h],frozen,out,able,duels,
    // The bodies of friends in the mood, and whoever is a snowman just now.
    has:b=>{for(const h in duels)if(body(h)===b)return true;return heroes.some(h=>body(h)===b&&mine(h)&&frozen(h))},
    // While the snow flies the yellow button throws as well: one thumb runs, the other one throws.
    offers(a){
      if(now.arena||!(now.fight>0)||!able())return none;const to=now.aim?now.aim.to:target();if(!to||gap(a,body(to))<1.6)return none;
      return [{id:'snow-throw',label:winter?'Бросить!':'Брызнуть!',icon:winter?'snow':'snow-bomb',at:a,range:1,bias:-1.6,soon:true,tap(){toss(to)},hold:{down(){grip(true,to)},up(){grip(false)}}}]
    },
    gauge:()=>now.aim&&now.aim.t>.28?{value:now.aim.p,from:.74,to:1,icon:winter?'snow':'snow-bomb',fill:true}:null}
}
