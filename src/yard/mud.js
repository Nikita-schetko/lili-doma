import {softly} from './roles.js';
import {mat} from './door.js';
import {front} from './layout.js';
import {clamp,turn} from '../navigation.js';

// Dirty paws. Whoever runs about on the grass brings some of the yard along: first a breath of
// dust, then brown socks, then boots up to the elbows and a splash on the nose; in winter powder,
// slush and little snowballs. It grows with the way Lili really runs and not with the clock, it
// never stops her, and nobody has to do anything about it. At home there is a chain of prints on
// the floor and a bath, see src/home-mud.js. The picture is in src/paw-mud.js and paw-prints.js.
// No page and no polygons in here: Node plays it, see tests/yard-mud.mjs.
//
// One `mud` for the whole page: it lies in the state of the game (main.js) and goes with her from
// the yard into the flat and out again, but not over a reload. Whoever owns the body of Lili
// counts, the others hear a few numbers and show the same, see makeShare().
const {PI,sin,cos,abs,min,max,hypot,atan2,round}=Math;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
// Dusty paws, brown socks, boots. And what stays of it when nobody washes.
export const stages=[.12,.42,.85],dusty=.3;
export function makeMud(){
  const legs=[0,0,0,0];
  const m={legs,body:0,winter:false,
    // `known`: these numbers are worth something, somebody has played with them. `looked`: she has
    // found out herself. `asked`: the bubble has been there long enough to be second to others now.
    // `told`: it has been worth a word to the others.
    known:false,looked:false,asked:false,told:false,
    // The same for the eye: a word from another screen melts in and does not jump.
    seen:{legs:[0,0,0,0],body:0,winter:false},
    get level(){return max(legs[0],legs[1],legs[2],legs[3])},
    get stage(){const l=m.level;return l<stages[0]?0:l<stages[1]?1:l<stages[2]?2:3},
    // More of it, by so much on the two hind legs and the two forelegs.
    soil(d,fore=d,belly=max(d,fore)){for(let i=0;i<4;i++)legs[i]=min(1,legs[i]+(i<2?d:fore));m.body=min(1,m.body+belly)},
    // Every print on the floor takes a little along, but it never makes her clean.
    lose(d){for(let i=0;i<4;i++)if(legs[i]>dusty)legs[i]=max(dusty,legs[i]-d);m.body=max(0,min(m.body,m.level+.12)-d)},
    clean(){legs[0]=legs[1]=legs[2]=legs[3]=m.body=0;m.looked=m.asked=false},
    reset(){m.clean();m.known=m.told=false;if(m.cats)m.cats.cat=m.cats.red=0;for(let i=0;i<4;i++)m.seen.legs[i]=0;m.seen.body=0},
    frame(dt){
      const k=1-Math.exp(-dt*7),v=m.seen;v.winter=m.winter;
      for(let i=0;i<4;i++){v.legs[i]+=(legs[i]-v.legs[i])*k;if(abs(v.legs[i]-legs[i])<.002)v.legs[i]=legs[i]}
      v.body+=(m.body-v.body)*k;if(abs(v.body-m.body)<.002)v.body=m.body
    }};
  return m
}

// ---- The same mud for everybody. `tell(op,…)` is a way to the others that may lose a word or be
// late, `mine()` whether Lili is led on this very screen. 1: so dirty she is. 2: the same from
// whoever had her until you came, so that a new owner who knows nothing goes on from there.
const every=3,again=6;
export function makeShare({mud,mine,company,tell}){
  // One word at the beginning: somebody may have come while it turned from winter to summer here.
  let time=0,said=-9,hand=1,zeros=0,handAt=1.5,had=false,since=0,left=-99;
  const row=()=>mud.legs.concat(mud.body).map(v=>round(v*100)),out=[0,0,0,0,0,0];
  // Without garbage in every frame: only look whether anything has changed enough to be told.
  const moved=()=>{let d=0;for(let i=0;i<4;i++)d=max(d,abs(round(mud.legs[i]*100)-out[i+1]));return max(d,abs(round(mud.body*100)-out[5]))};
  // A few steps on the paving are nobody's business yet.
  const quiet=()=>!mud.told&&mud.level<.06&&mud.body<.06;
  function send(op){mud.told=true;const r=row();for(let i=0;i<5;i++)out[i+1]=r[i];said=time;tell(op,...r)}
  function tick(dt){
    time+=dt;since+=dt;const own=mine();
    if(own&&!had)since=0;else if(had&&!own)left=time;
    // Whoever has just come may be heard of before the list of the places knows him.
    if(!company()){had=own;if(own&&since>1)mud.known=true;if(time>handAt+2)hand=0;return}
    // Somebody has come, and perhaps she is his now: at first he may not even know whose word counts.
    if(hand&&time>handAt){hand--;handAt=time+.9;if(!quiet())send(own?1:2)}
    // New here and nobody has told me anything: a moment of silence, then I begin with clean paws.
    if(own&&!mud.known&&since>4)mud.known=true;
    if(own&&mud.known&&!quiet()){
      const d=moved(),clean=!mud.level&&out[1]+out[2]+out[3]+out[4]>0;
      // «Clean» is said three times: a lost word would leave her dirty over there for good.
      if(clean)zeros=3;
      if(clean||d>3&&time-said>.7||d>0&&time-said>every||mud.level>0&&time-said>again||zeros>0&&!mud.level&&time-said>every){if(zeros)zeros--;send(1)}
    }
    had=own
  }
  return {tick,
    // Somebody has come in here. `left`: when she was mine no more, perhaps this very moment.
    greet(){if(!mud.known||quiet()||!mine()&&!had&&time-left>5)return;if(mine())send(1);hand=3;handAt=time+.2},
    // `lead`: it comes from the one who has her. A newcomer may think so for a moment and be wrong.
    hear(lead,op,...v){
      if(op!==1&&op!==2||v.length<5||v.some(x=>!(x>=0&&x<=100)))return false;
      // Even a moment too late, as long as I have said nothing of her myself.
      if(op===1?mine()||!lead:!mine()||mud.known&&!quiet())return false;
      const dirty=mud.level;for(let i=0;i<4;i++)mud.legs[i]=v[i]/100;mud.body=v[4]/100;mud.known=mud.told=true;
      if(!mud.level){mud.looked=mud.asked=false;return dirty>0}
      return false
    }}
}

// ---- What is under her paws. By the metre: two or three minutes of an ordinary walk until one
// sees it clearly, about five until she has boots on.
const sands=[{x0:12.9,x1:15.6,z0:-3.6,z1:1.8}],beds=front.flowerbeds.map(p=>({x0:p.x-p.w/2-.35,x1:p.x+p.w/2+.35,z0:p.z-p.d/2-.35,z1:p.z+p.d/2+.35}));
const inside=(list,x,z)=>list.some(r=>x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1);
export function surface(x,z,winter){
  const soft=softly(x,z);
  // The trodden brown slush lies where the lawn meets the path.
  if(winter)return !soft?.0010:softly(x-.9,z)&&softly(x+.9,z)&&softly(x,z-.9)&&softly(x,z+.9)?.0026:.0044;
  return inside(sands,x,z)?.0068:inside(beds,x,z)?.0085:soft?.0031:.0008
}

// ---- In the yard, a game among the others, see games.js.
export const lookFor=2.2;
export function makeMudWalk({walk,season,emit=()=>{},tell=()=>{},taken=()=>false}){
  const {girl,dog}=walk,winter=season==='winter',mud=walk.mud||(walk.mud=makeMud());
  mud.winter=winter;
  const link=makeShare({mud,mine:()=>!walk.away(dog),company:()=>!!walk.crew&&!!walk.crew.awaited(),tell});
  const was={x:dog.x,z:dog.z,air:false};
  const acting=h=>walk.antics?walk.antics.acting(h):'';
  // `look`: she looks at her paw. The same few seconds on every screen, nobody is held by it.
  const now={look:0,mud};let time=0,still=0,shown=0,nearer=0,came=0,face=0,late=0;
  const film={k:0},mirth={k:0};

  function grow(dt){
    const x=dog.x,z=dog.z,d=hypot(x-was.x,z-was.z);was.x=x;was.z=z;
    const down=!dog.air&&was.air;was.air=!!dog.air;
    if(walk.away(dog)||walk.over||walk.car&&walk.car.riding()||dog.perch||dog.y>.12||d>1)return;
    const on=surface(x,z,winter);
    if(!dog.air&&d>0)mud.soil(on*d*(dog.pace>2.7&&on>.002?1.35:1));
    // Down on all fours out of a jump: that splashes.
    if(down&&on>.002)mud.soil(on*3.2);
    const a=acting('dog');
    if(a==='roll'||a==='tumble')mud.soil(.028*dt,.028*dt,.10*dt);else if(a==='dig')mud.soil(.010*dt,.07*dt)
  }
  // ---- She stands still for the first time in her new boots.
  const calm=()=>!walk.busy()&&!walk.over&&!walk.ordered()&&!dog.air&&!dog.perch&&!dog.fun&&!dog.part&&dog.y<.12&&!dog.carry&&!taken(dog)&&!acting('dog')&&!(walk.games&&walk.games.busy())&&!(walk.tom&&walk.tom.on)&&!(walk.mate&&walk.mate.on)&&!(walk.car&&walk.car.riding());
  function begin(){
    mud.looked=walk.hushed=true;now.look=1e-4;face=walk.lens?atan2(walk.lens.x-dog.x,walk.lens.z-dog.z):dog.heading;
    emit('look',{x:dog.x,z:dog.z})
  }
  function stop(){if(dog.fun===film)dog.fun=null;if(girl.fun===mirth)girl.fun=null;now.look=0;walk.hushed=false}
  // Up comes the paw, she looks at it, shakes it, and then she looks at us: did you see that?
  function play(dt,push){
    const t=now.look+=dt,own=!walk.away(dog);
    // Off she runs again, or somebody wants her for something else: gone in a moment.
    late=push>.25&&walk.lead()===dog||dog.pace>.5||dog.air||own&&(walk.busy()||taken(dog)||acting('dog'))?late+dt:0;
    if(t>=lookFor||late>.12||dog.fun&&dog.fun!==film){stop();return}
    const up=smooth(t/.34)*smooth((lookFor-.12-t)/.3),shake=smooth((t-.78)/.1)*smooth((1.34-t)/.14),us=smooth((t-1.24)/.24),see=smooth((t-.12)/.25)*(1-us);
    // Three quarters to the lens, so that one sees the paw and the face.
    const to=face+.62,off=turn(dog.heading,to);
    if(own&&t<1){dog.heading+=off*(1-Math.exp(-dt*9));if(abs(off)>.25)dog.speed=.34}
    film.k=min(1,t/.16)*smooth((lookFor-t)/.24);film.paw=up;film.offer=.35;
    film.px=-.10+.05*shake*sin(t*46);film.py=.36+.03*see+.035*shake*cos(t*39)-.05*us;film.pz=.41;
    film.hx=.62*see+.10*us;film.hy=-.28*see+us*clamp(turn(dog.heading,face),-1.1,1.1);film.hz=-.14*see+.17*us*sin(min(1,(t-1.24)*3.4)*PI*.5);
    film.wide=.75*see*(1-shake)+.35*us;film.shut=.75*shake;film.mouth=.5*us;film.droop=.55*see;film.wag=.7*us;
    if(t-dt<.84&&t>=.84||t-dt<1.06&&t>=1.06)emit('flick',{x:dog.x+sin(dog.heading)*.30-cos(dog.heading)*.085,z:dog.z+cos(dog.heading)*.30+sin(dog.heading)*.085,y:dog.y+.27});
    if(t-dt<1.3&&t>=1.3)emit('huh',{x:dog.x,z:dog.z});
    dog.fun=film;
    // The girl has seen it too.
    if(gap(girl,dog)<4.6&&girl.pace<.25&&!girl.perch&&(!girl.fun||girl.fun===mirth)&&!taken(girl)&&!acting('girl')){
      const l=smooth((t-.95)/.3)*smooth((lookFor-t)/.25);
      if(walk.alone(girl)&&!walk.busy())walk.kit.face(girl,dog,dt,7);
      mirth.k=l;mirth.laugh=l;mirth.right=smooth((t-.95)/.25);mirth.rx=-.03;mirth.ry=.968+.008*sin(t*21)*l;mirth.rz=.165;mirth.flat=1;mirth.hx=.16;mirth.shut=.4*l;mirth.lean=.05;
      girl.fun=mirth;if(t-dt<1.05&&t>=1.05)emit('giggle',{x:girl.x,z:girl.z})
    }else if(girl.fun===mirth)girl.fun=null
  }
  function tick(dt,push=0){
    time+=dt;link.tick(dt);grow(dt);
    if(now.look){play(dt,push);return}
    still=dog.pace<.08&&push<.1?still+dt:0;
    if(mud.stage>2&&!mud.looked&&!walk.away(dog)&&still>.7&&calm()){begin();tell(3)}
    // Half a minute before the errands, longer only for a child who is on her way home already:
    // from then on it waits until there is nothing else.
    if(mud.stage<3||mud.asked)shown=0;
    else if(shown||walk.games&&walk.games.wanted('mud')){
      if(!shown){nearer=1e9;came=0}
      shown+=dt;const d=gap(walk.lead(),mat);if(d<nearer-.6){nearer=d;came=shown}
      if(shown>25&&shown-came>5||shown>90)mud.asked=true
    }
  }
  const wishes={id:'mud',icon:'mud',at:mat,rank:2,say:''};
  // Three quarters from the front and low: her paw, her face, and the girl behind her.
  const shot={id:'mud',x:0,z:0,yaw:0,far:1.3,y:.42,high:.30,free:false,soft:true};
  return {now,tick,
    wish(){
      // It belongs to whoever has her: the other child goes on with what he is doing.
      if(walk.who==='cat'||mud.stage<2||walk.away(dog))return null;
      wishes.rank=mud.stage>2&&!mud.asked?1:2;
      wishes.say=walk.who==='dog'?'Ой, мои лапки! Бежим домой мыть!':'У Лили грязные лапки! Домой, мыть!';return wishes
    },
    view(){
      if(!now.look||walk.who==='cat'||now.look>lookFor-.3)return null;
      const me=walk.lead();if(me!==dog&&(gap(me,dog)>3.6||me.pace>.3))return null;
      shot.x=dog.x;shot.z=dog.z;shot.yaw=-face;shot.far=me===dog?1.3:1.9;return shot
    },
    // The strap would hang right before the lens, with the girl behind it.
    loose:()=>!!now.look&&walk.who==='dog',
    // The friend whom the game leads waits for these two seconds.
    keepsOff:b=>!!now.look&&(b===dog||b===girl)&&b!==walk.lead(),
    release:stop,
    greet(){link.greet()},
    hear(hero,op,...v){
      if(op===3){mud.looked=true;if(walk.away(dog)&&!now.look&&!dog.fun)begin();return}
      if(link.hear(!walk.crew||!walk.crew.owner||walk.crew.owner('dog')===hero,op,...v))emit('clean',{x:dog.x,z:dog.z})
    }}
}
