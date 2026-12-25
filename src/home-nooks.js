import {makeNooks,heroes} from './nooks.js';
import {makeNookStage} from './nook-parts.js';
import {kinds} from './yard/antics.js';
import {bearing} from './hide-senses.js';

// The page around nooks.js: whose flat it is just now, what one hears, what the button shows.
// Three kinds of play use it: Lili alone (free play and the bones), the walk for two, and
// everybody from the common yard. Never the rounds of chase and hide and seek.
const puss=h=>h==='cat'||h==='red',no=h=>heroes.indexOf(h);
export function makeHomeNooks({s,world,nav,antics,show,play,sound,go,stop,busy,paused,practice,called=()=>false,random}){
  // My own body is the state of the game itself, unless home-crew.js has a better one.
  const solo={nook:0,wave:0,pace:0,get x(){return s.p.x},set x(v){s.p.x=v},get y(){return s.p.y},set y(v){s.p.y=v},get z(){return s.p.z},set z(v){s.p.z=v},
    get heading(){return s.heading},set heading(v){s.heading=v},get speed(){return s.speed},set speed(v){s.speed=v},get air(){return s.air||s.windup>0},get bark(){return s.bark},get floor(){return s.floor}};
  let auto=false,pulls=0,last=[0,0],got={},lent=false,still=0;
  const alone=()=>s.mode==='free'||s.mode==='play',duo=()=>s.stroll&&!s.house&&(s.mode==='chase'||s.mode==='watch'),live=()=>!s.house&&s.mode==='chase';
  const w={nav,random,
    me:()=>s.house?s.house.hero:alone()?'dog':duo()&&live()?s.role:'',
    body:h=>s.house?s.house.body(h):alone()?h==='dog'?solo:null:duo()?h===s.role?s.mode==='watch'?s.p:solo:h==='dog'||h==='cat'?s.other:null:null,
    here:h=>s.house?s.house.here(h):alone()?h==='dog':duo()&&(h==='dog'||h==='cat'),
    live:h=>s.house?h===s.house.hero||s.house.crew.here(h):alone()||h===s.role||!practice(),
    mine:h=>s.house?s.house.crew.mine(h):alone()||live()&&(h===s.role||practice()),
    taken:h=>{const b=w.body(h);return !!s.antics&&s.antics.held(b)||!!s.door&&s.door.holds(b)||!!s.house&&!!s.mud&&!!s.mud.holds&&s.mud.holds(b)||!!s.house&&!!s.games&&s.games.holds(b)>0||!!(s.house||duo())&&(s.activity>0||called(b))},
    // In a round of hide and seek, see home/hide.js.
    keeps:h=>!!s.games&&s.games.keeps(h),
    room:()=>s.room,busy:()=>busy()||!!s.antics&&!!antics.antics.acting(w.me()),
    go(p){auto=true;go(p);auto=false},stop(){auto=true;stop();auto=false},
    // In the walk for two there is one word on the line, see `nook` in api/duo.js.
    tell(kind,a,b=0,c=0){if(s.house)s.house.tell('nook',kind,a,b,c);else if(duo()&&live()&&!practice()&&kind<3)last=[pulls=pulls%60000+1,kind*10+c]},
    film(kind,a,b,x=0){
      if(!s.house&&!alone()){if(!antics.on()){antics.open(pair);lent=true}still=0}
      if(antics.on())antics.antics.hear(kinds.indexOf(kind),no(a),no(b),x)
    },
    emit};
  // The two of them as home-antics.js wants to see a flat. It only plays the end of a joke here.
  const pair={mute:true,get hero(){return s.role||'dog'},here:h=>w.here(h),body:h=>w.body(h),tell(){},crew:{here:h=>w.live(h),mine:h=>w.mine(h),host:()=>s.role||'dog'}};
  const rules=makeNooks(w),stage=makeNookStage({world,rules,body:w.body,noise:(name,x,y,z,gain=1,burst='',more)=>{at.x=x;at.y=y;at.z=z;if(name)noise(name,at,gain,more);if(burst)antics.burst(burst,x,y,z,gain)},reduced:typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion:reduce)').matches});

  // ---- What one hears and sees of it
  const loud=d=>Math.max(0,Math.min(1,1.15-Math.hypot(d.x-s.p.x,d.z-s.p.z)/8)),at={x:0,y:0,z:0};
  function place(h,n,where){
    const q=rules.pose(h),b=w.body(h),g=q&&n!==undefined&&(where||rules.list[n].grab(q));
    if(g){const k=q.heading,f=g[0]-(where?0:.12);at.x=q.x+Math.sin(k)*f+Math.cos(k)*g[1];at.z=q.z+Math.cos(k)*f-Math.sin(k)*g[1];at.y=g[2]}
    else{at.x=b.x;at.y=b.y+.2;at.z=b.z}return at
  }
  const noise=(name,p,gain,more)=>{const g=loud(p)*gain;if(g>.03)play(name,g,world.camera?Object.assign({pan:bearing(world.camera.matrixWorld.elements,s.p,p).pan},more):more)};
  function emit(name,d){
    const p=place(d.h,d.n,d.burst&&d.where),voice={voice:Math.max(0,no(d.h))};
    if(name==='nook-cue'){noise(d.sound,p,d.gain,voice);if(d.burst)antics.burst(d.burst,p.x,Math.max(.08,p.y),p.z,.7)}
    else if(name==='nook-stir'){noise('rub',p,.45);if(d.h==='girl')noise('giggle',p,.5,voice);antics.burst('fluff',p.x,.1,p.z,.35)}
    else if(name==='nook-voice'){noise('thump',p,.8);antics.burst('puffs',p.x,.05,p.z,.6)}
    else if(name==='nook-ask'){stage.ask(d.h,d.found);noise(d.found?'gasp':'snuffle',p,.55)}
    else if(name==='nook-tug'){
      const n=d.step;
      if(n<2){noise('rub',p,.6);noise(d.h==='girl'?'giggle':'boing',p,.5+.2*n,voice)}
      else if(n===2){noise('grand-pop',p,1);noise('gasp',p,.6);antics.burst('fluff',p.x,.16,p.z,1.1);antics.burst('stars',p.x,.24,p.z,.7)}
      else if(n===3){noise('oof',w.body(d.by)||p,.8);noise('giggle',p,.7,voice)}
      else{const b=w.body(d.h);noise('sneeze',b,1,voice);antics.burst('fluff',b.x+.2*Math.sin(b.heading),d.h==='girl'?.95:.45,b.z+.2*Math.cos(b.heading),1.2)}
    }
  }

  // ---- The button is that of the pranks: whoever has more to say just now gets it.
  // In such a round the yellow button leads into the nooks, the pink one only out of them.
  let clean=true;const given=()=>!!s.games&&s.games.nooks()&&!rules.busy();
  function button(prank,call){
    if(paused()||!w.me()||given()){if(!clean){clean=true;show(null)}if(s.house)show(null);return}
    const o=rules.button(prank,call);clean=!o;show(o,o&&!o.prank?o.id==='nook-find':call)
  }
  function tick(dt){
    rules.tick(dt);stage.signs(dt,paused());
    if(!s.house)button(null,false);
    if(lent&&(still+=dt)>.4&&!antics.antics.acting('dog')&&!antics.antics.acting('cat')||lent&&s.house){lent=false;if(!s.house)antics.close()}
  }
  function hit(x,y){return (px,py,pz,r)=>{const v=world.project(px,py,pz);return v.front&&Math.hypot(v.x-x,v.y-y)<Math.max(30,Math.min(120,r*innerHeight/v.far))&&world.sees(px,py,pz-(0))}}
  function reset(){rules.reset();stage.reset();if(lent){lent=false;antics.close()}got={};solo.nook=0;if(!clean){clean=true;show(null)}}
  return {rules,tick,reset,button,again:rules.again,press:()=>!given()&&rules.press(),steer:rules.steer,knock:rules.knock,call:rules.call,
    free(){if(!auto)rules.go()},films:()=>lent,
    tap:(x,y,only)=>rules.tap(hit(x,y),only),
    hear:v=>rules.hear(v[0],v[1],v[2],v[3]),
    inside:rules.inside,stays:rules.stays,held:rules.held,view:rules.view,busy:rules.busy,coming:rules.coming,
    draw:stage.draw,frame(dt,t){stage.frame(dt,t);stage.lens(dt)},
    // The walk for two: my number, and my last word with a count, see chase.js.
    pack(m){if(duo()&&(solo.nook||last[0]))m.nook=[solo.nook||0,last[0],last[1]]},
    receive(m,from=s.role==='dog'?'cat':'dog'){
      const v=m.nook||[0,0,0],old=got[from];if(live())s.other.nook=v[0];
      if(v[1]!==old){got[from]=v[1];if(old!==undefined&&v[1])rules.hear(Math.floor(v[2]/10),no(from),no(from==='dog'?'cat':'dog'),v[2]%10)}
    }}
}
