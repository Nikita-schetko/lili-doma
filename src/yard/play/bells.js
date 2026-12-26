import {entrances,homeId,bushes,props,floorY} from '../layout.js';
import {clamp,turn} from '../../navigation.js';
import {plain} from '../antics.js';
import {people,answers,replies,found,nobody,homes,lasts} from './bells-words.js';

// The door phones of the entrances. Rules only: no three, no page, no sound, Node plays them. See rules.js beside it.
//
// A ring is one word on the network: which door, who, which answer and its dice. Every screen plays the
// same little film from it by itself, a `line` with its own clock `t`, so nobody waits for a lost word.
// Only two things are said on top of it: what somebody answers to a question, and what became of a body
// (hidden, seen, has caught it), which its owner says. Nobody is held longer than it takes to press the
// button: while they talk one may already walk away.
const {PI,sin,cos,abs,min,max,hypot,atan2,floor}=Math;
const heroes=['girl','dog','cat','red'],none=[],gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},go01=(t,a,b)=>smooth((t-a)/(b-a)),bump=(t,a,b)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a));
export const bellsMedals=[
  {id:'bells-many',name:'Звонарь',hint:'Звони в домофоны! Послушай двадцать разных ответов.',icon:'bells-ring'},
  {id:'bells-all',name:'Знает всех соседей',hint:'Найди всех пятнадцать соседей. Они живут у разных дверей!',icon:'bells-granny'},
  {id:'bells-hide',name:'Невидимка',hint:'Спрячься три раза от Дедушки Усы. Кусты — лучшие друзья!',icon:'bells-hide'}
];
// ---- Places. Metres in the words of a door: `u` to the right along the wall, seen from the yard, `v` out of it.
export const doors=entrances.map(e=>({id:e.id,x:e.x,z:e.z,side:e.side,home:e.id===homeId}));
export const spot=(e,u,v)=>e.side==='x'?{x:e.x+v,z:e.z-u}:{x:e.x-u,z:e.z-v};
export const local=(e,p)=>e.side==='x'?{u:e.z-p.z,v:p.x-e.x}:{u:e.x-p.x,v:e.z-p.z};
export const outward=e=>e.side==='x'?PI/2:PI;
// The panel is on the front of the pillar beside the door, its button so high. The window is above the roof.
export const panel={u:1.46,v:.33,y:1.21},pane={u:0,v:.02,y:4.88};
const reachU={girl:1.37,dog:1.46,cat:1.46,red:1.46},reachV={girl:.71,dog:.80,cat:.60,red:.60};
export const stand=(e,h)=>spot(e,reachU[h]||1.46,reachV[h]||.7);
// What one can duck behind from this window: near the door first.
const shelters=bushes.map(b=>({x:b.x,z:b.z,r:b.r,kind:'bush'})).concat(props.filter(p=>p.kind==='bench'||p.kind==='bin').map(p=>({x:p.x,z:p.z,r:p.kind==='bin'?.3:p.w>p.d?.42:.42,long:max(p.w,p.d)/2,kind:p.kind})));
export function covers(e){
  const eye=spot(e,0,0);
  return shelters.map(s=>{
    const d=gap(s,eye),x=(s.x-eye.x)/d,z=(s.z-eye.z)/d,back=s.r+.42;
    return {x:s.x+x*back,z:s.z+z*back,s,d,ux:x,uz:z}
  }).filter(q=>q.d<8.6&&q.d>2.4).sort((a,b)=>a.d-b.d).slice(0,4)
}
// Behind it, and close to it. Kind: a tail may stick out.
export function behind(e,p,list=covers(e)){
  for(const q of list){
    const dx=p.x-q.s.x,dz=p.z-q.s.z,along=dx*q.ux+dz*q.uz,off=abs(dx*q.uz-dz*q.ux);
    if(along>.12&&along<q.s.r+1.25&&off<(q.s.long||q.s.r)+.3)return q
  }
  return null
}
export const FAR=10.5;

// ---- The film, in seconds from the first touch.
const presses={girl:.62,dog:1.12,cat:1.02,red:1.02};
export const FALL=3,LOOK=2,COUNT=5.4,EARS=6.5,REACH=8;
export function times(L){
  const a=answers[L.a],press=presses[L.by],talk=press+.42+1.15*a.rings,said=talk+lasts(a.text);
  return {press,talk,said,D:lasts(a.text)}
}
// What is thrown comes down here, by the dice of the ring: always in front of the little roof.
const drops=[[-.9,2.5],[.7,2.9],[1.7,2.3],[-.2,3.3],[-1.6,3],[1.1,3.6]];
export const lands=(e,seed)=>{const [u,v]=drops[seed%drops.length];return spot(e,u,v)};
export const things=['sock','cookie','duck','bolt','confetti'];
const lies=9,TALL={girl:1.35,dog:.88,cat:.62,red:.62};

const RING=1,SAY=2,FATE=3,GOT=4;
const store='lili.3d.bells';
function memory(){try{const v=JSON.parse(localStorage.getItem(store));if(Array.isArray(v))return v.filter(i=>i>=0&&i<answers.length)}catch(_){/* Without it one begins anew. */}return []}

export function makeBells({walk,nav,random=Math.random,emit=()=>{},tell=()=>{},taken=()=>false,rounds=null}){
  const {girl,dog,kit}=walk;
  // games.js makes a copy of what comes out of here: everything that changes lives one step deeper.
  // `next`: this answer comes next, for the pictures and the tests.
  const core={next:undefined,again:0,lines:{},heard:memory(),fresh:0,go:null,lens:null,hidden:0,tall:false,aim:null};
  const my={rings:0,grump:-1,last:{},view:'',cut:0,push:0,free:0,lens:null,idle:0};
  const me=()=>walk.who==='cat'?walk.skin||'cat':walk.who,lead=()=>walk.lead();
  const body=h=>h==='girl'?girl:h==='dog'?dog:h===(walk.skin||'cat')?walk.cat:walk.mate;
  const slot=h=>h===(walk.skin||'cat')?walk.tom:walk.mate;
  const there=h=>{if(h==='girl'||h==='dog')return true;const j=slot(h);return !!j&&!!j.out&&!j.on&&!j.den&&!j.arc};
  const mine=b=>!!b&&!walk.away(b);
  const busyRound=()=>!!rounds&&!!rounds.only&&!!rounds.only();
  // Led by the game on this very screen, and nobody else needs him just now.
  const led=h=>{const b=body(h);return !!b&&mine(b)&&b!==lead()&&there(h)&&!b.perch&&!b.air&&!taken(b)&&!walk.due(b)&&!(b===dog&&(walk.fetched||walk.treasure))};
  const door=id=>doors.find(d=>d.id===id);
  const near=(p,far)=>{let best=null,d=far;for(const e of doors){const q=gap(p,stand(e,me()));if(q<d){d=q;best=e}}return best};

  // ---- Which answer: first of all somebody new, then a new sentence, never the same twice in a row.
  function choose(e){
    const list=homes[e.id],last=my.last[e.id]||[],known=core.heard,met=known.map(i=>answers[i].p),calm=my.rings-my.grump<3;
    let best=-1,cost=1e9;
    if(core.next!==undefined){best=core.next;core.next=undefined;return best}
    for(const i of list){
      const a=answers[i],hide=a.fx==='hide';
      // The window with the moustache is something for in between: the third ring at the earliest.
      let c=random()+(known.indexOf(i)>=0?2:0)+(met.indexOf(a.p)>=0?.7:0)+(last.indexOf(i)>=0?4:0);
      if(hide)c+=calm?9:my.rings-my.grump>4?-3:-.6;
      if(c<cost){cost=c;best=i}
    }
    if(answers[best].fx==='hide')my.grump=my.rings;
    my.last[e.id]=[best].concat(last).slice(0,max(1,min(5,list.length-1)));
    return best
  }
  function open(e,by,a,seed,t=0){
    const L=core.lines[e.id]={e,by,a,seed,t,id:by+seed,at:times({by,a}),reply:null,fx:'',fxAt:0,land:null,got:'',gotAt:0,miss:false,fate:{},look:0,told:false,verdict:null,done:{},end:0,heard:false,list:null,crack:0};
    const {fx}=answers[a],{said,talk}=L.at;
    if(things.indexOf(fx)>=0)fling(L,fx,said-.35);else if(fx==='hide')L.look=said+COUNT;
    if(fx==='crack')L.crack=talk;
    return L
  }
  function fling(L,fx,at){L.fx=fx;L.fxAt=at;L.land=lands(L.e,L.seed)}
  // Until then the button rings for nobody else.
  const over=L=>{
    if(L.verdict)return L.verdict.at+lasts(L.verdict.text)+.3;
    if(L.look)return L.look+3+LOOK;
    if(L.reply)return max(L.reply.at+lasts(L.reply.text)+.2,L.fx?L.fxAt+(L.fx==='confetti'?1:FALL+.5):0);
    if(answers[L.a].fx==='ask')return L.at.said+EARS+3;
    return max(L.at.said+.2,L.fx?L.fxAt+(L.fx==='confetti'?1:FALL+.5):0)
  };
  const last=L=>max(over(L)+.4,L.fx&&L.fx!=='confetti'?L.fxAt+FALL+(L.got?.1:lies):L.fx?L.fxAt+2.5:0,L.got?L.gotAt+5:0);

  // ---- My ring
  const stops=()=>walk.over||walk.car&&walk.car.riding()||walk.see&&walk.see.riding()||!!lead().perch||!!lead().air||busyRound();
  const able=()=>!stops()&&!walk.busy()&&!taken(lead())&&!(walk.who==='dog'&&(dog.carry||walk.fetched))&&!(walk.who==='girl'&&(walk.bag||walk.pouring))&&!(walk.who==='cat'&&!there(me()));
  const speaking=e=>{const L=core.lines[e.id];return !!L&&L.t<over(L)};
  function ring(id){
    const e=door(id);if(!e||core.go||!able())return false;
    emit('warm',{});
    // Somebody talks: as soon as he has finished.
    if(speaking(e)){core.again=id;return false}
    core.again=0;core.go={e,t:0,on:false,push:0};lead().goal=null;return true
  }
  // From further away: one runs there first, steering away calls it off.
  function run(id){
    const e=door(id);if(!e||core.go)return;
    emit('warm',{});if(gap(lead(),stand(e,me()))<1.6&&ring(id))return;
    if(walk.busy()&&!stops())walk.stop();walk.send(stand(e,me()),()=>ring(id))
  }
  function start(){
    const {e}=core.go,by=me(),a=choose(e),seed=floor(random()*1000);my.rings++;
    const L=open(e,by,a,seed);core.go.on=true;core.go.L=L;tell(RING,e.id,heroes.indexOf(by),a,seed);emit('start',{e:e.id,who:by})
  }
  // Everything that holds me is over.
  function quit(){
    const g=core.go;core.go=null;if(!g)return;
    const b=lead();if(g.on&&mine(b)){b.y=floorY;b.floor=floorY}
  }
  function mount(dt,push){
    const g=core.go;if(!g)return;
    const b=lead(),h=me(),p=stand(g.e,h);g.t+=dt;
    if(!g.on){
      g.push=push>.6?g.push+dt:0;
      if(stops()||g.t>4||g.push>.35&&g.t>.4){core.go=null;return}
      // A friend may stand in the way: near enough will do after a moment.
      if(kit.go(b,p,2.7,dt,.10)||gap(b,p)<(g.t>.7?.45:.1)){if(gap(b,p)<.5)start();else core.go=null}
      return
    }
    const L=g.L,t=L.t,{press,talk}=L.at,k=1-Math.exp(-dt*14);
    b.x+=(p.x-b.x)*k;b.z+=(p.z-b.z)*k;b.pace=b.speed=0;b.goal=null;b.way=[];
    b.heading+=turn(b.heading,outward(g.e)+PI+(h==='girl'?.06:0))*(1-Math.exp(-dt*16));
    // The floor comes along: he does not fly, he holds on.
    b.y=b.floor=floorY+lift(h,t,press,talk);
    // He may go as soon as somebody speaks. The cat has to slide down first.
    if(t>talk+(h==='girl'||h==='dog'?.05:.5)||core.lines[g.e.id]!==L){b.y=b.floor=floorY;core.go=null}
  }
  // Two hops of Lili, the first one too low. The cat climbs up, hangs there and slides down again.
  function lift(h,t,press,talk){
    if(h==='girl')return 0;
    if(h==='dog')return .13*bump(t,.22,.60)+.34*bump(t,.78,1.42);
    return .52*go01(t,.12,.66)*(1-go01(t,talk-.12,talk+.45))+.04*bump(t,.3,.45)+.03*sin(t*9)*go01(t,1.2,1.4)*(1-go01(t,talk-.2,talk))
  }

  // ---- What I may answer
  const asks=L=>answers[L.a].fx==='ask'&&!L.reply&&L.t>L.at.said-.35&&L.t<L.at.said+EARS;
  const kindOf=h=>h==='girl'?0:h==='dog'?1:2;
  function reply(L,k,at){
    if(L.reply)return;
    const r=replies.find(q=>q.p===answers[L.a].p);if(!r)return;
    const s=r.say[k];L.reply={k,at,text:s.text};
    if(things.indexOf(s.fx)>=0)fling(L,s.fx,at+lasts(s.text)-.5)
  }
  function speak(L){
    if(!asks(L))return;
    const h=me(),k=kindOf(h);emit('voice',{who:h,x:lead().x,z:lead().z});tell(SAY,L.e.id,heroes.indexOf(L.by),L.seed,k);reply(L,k,L.t+.95)
  }

  // ---- «Кто там балуется?» Everybody near the door is in it. His owner says what became of him.
  const counting=L=>!!L.look&&L.t>L.at.talk+1&&L.t<L.look;
  function fate(h,e){
    const b=body(h);if(gap(b,spot(e,0,1))>FAR)return 2;
    return behind(e,b)?1:0
  }
  function settle(L,h,f){
    if(L.fate[h]!==undefined)return;
    L.fate[h]=f;const b=body(h);
    if(f===1)emit('snug',{who:h,x:b.x,z:b.z});
    if(h===me()&&f===1&&++core.hidden===3)emit('medal',{id:'bells-hide'})
  }
  function judge(L){
    for(const h of heroes){
      const b=body(h);if(!b||!mine(b)||!there(h)||h!==me()&&taken(b)||gap(b,spot(L.e,0,1))>15||rounds&&rounds.drafted&&rounds.drafted(h))continue;
      const f=fate(h,L.e);settle(L,h,f);tell(FATE,L.e.id,heroes.indexOf(L.by),L.seed,heroes.indexOf(h),f)
    }
  }
  // Friends whom the game leads run as well, each to a place of his own. Lili is sometimes too curious.
  const bots={};
  function hiders(L,dt){
    const list=L.list||(L.list=covers(L.e)),m=body(me()),used=[];
    // Where I run is mine.
    let best=null,c=9;for(const q of list){const d=gap(q,m);if(d<c){c=d;best=q}}core.aim=best;if(best&&c<1.6)used.push(best);
    for(const h of heroes){
      const b=body(h),r=bots[h];if(!b||h===me())continue;
      if(!led(h)||gap(b,spot(L.e,0,1))>FAR){if(r)delete bots[h];continue}
      const q=r||(bots[h]={L,at:null,silly:(L.seed+heroes.indexOf(h))%4===1,wait:.25+.3*((L.seed>>2)%3)*.5});
      q.wait-=dt;if(q.wait>0)continue;
      if(!q.at){q.at=list.filter(o=>used.indexOf(o)<0&&!heroes.some(k=>bots[k]&&bots[k]!==q&&bots[k].at===o))[0]||list[0];if(!q.at)continue}
      const goal=q.silly?spot(L.e,q.at.s.x>0?1:-.8,3.6):q.at;
      if(kit.go(b,goal,3,dt,.14))kit.face(b,spot(L.e,0,0),dt,9)
    }
  }
  // While somebody rings the friends come and listen, each where he hides nobody from the lens.
  const ears=[[2.35,1.25],[-.15,.95],[.62,.72]];
  function gather(L,dt){
    let n=0;const face=spot(L.e,1.3,.3);
    for(const h of heroes){
      const b=body(h),r=bots[h];if(!b||h===me())continue;
      if(!led(h)||gap(b,face)>6){if(r)delete bots[h];continue}
      const q=r||(bots[h]={L,at:null,wait:0});if(q.L!==L){q.L=L;q.at=null}if(!q.at)q.at=spot(L.e,...ears[h==='girl'||me()==='girl'&&h==='dog'?0:1+n++%2]);
      if(kit.go(b,q.at,2.6,dt,.16)&&L.t>L.at.press)kit.face(b,L.t>L.at.talk+.3?spot(L.e,.2,2.2):face,dt,7)
    }
  }
  const stays=L=>L.by===me()&&!L.look&&(L.t<L.at.talk||my.view==='phone'||my.view==='window')&&gap(lead(),stand(L.e,me()))<1.6;
  // I listen too: half turned round, so that one sees my face.
  function turnUp(L,dt){
    const b=lead();if(core.go||L.t<L.at.talk+.25||my.push>0||b.pace>.2||!mine(b)||L.t>over(L))return;
    kit.face(b,spot(L.e,-.9,1.75),dt,5)
  }
  function free(L){for(const h in bots)if(!L||bots[h].L===L)delete bots[h]}

  // ---- What flies out of the window
  const flying=L=>!!L.fx&&L.fx!=='confetti'&&L.t>L.fxAt&&!L.got;
  function grab(L){
    if(!flying(L)||L.t<L.fxAt+FALL-.28)return;
    const late=L.t>L.fxAt+FALL+.25;
    for(const h of heroes){
      const b=body(h);if(!b||!mine(b)||!there(h)||b.perch||h!==me()&&!led(h)||gap(b,L.land)>(late?.42:.72))continue;
      got(L,h,late);tell(GOT,L.e.id,heroes.indexOf(L.by),L.seed,heroes.indexOf(h),late?1:0);return
    }
    if(L.t>L.fxAt+FALL&&!L.miss){L.miss=true;emit('plop',{thing:L.fx,x:L.land.x,z:L.land.z})}
  }
  function got(L,h,late){if(L.got)return;L.got=h;L.gotAt=L.t;L.late=late;const b=body(h);emit('got',{who:h,thing:L.fx,late,x:b.x,y:TALL[h],z:b.z,me:h===me()})}

  // ---- One film a little further. Every noise of it once, on every screen.
  function once(L,key,at,f){if(L.t>=at&&!L.done[key]){L.done[key]=true;if(L.t<at+1.2)f();return true}return false}
  function note(L){
    if(L.heard||L.t<L.at.talk+.4||gap(lead(),spot(L.e,1,1))>7)return;L.heard=true;
    const h=core.heard,p=answers[L.a].p,met=h.some(i=>answers[i].p===p);if(h.indexOf(L.a)>=0)return;
    h.push(L.a);L.fresh=!met;try{localStorage.setItem(store,JSON.stringify(h))}catch(_){/* Not kept. */}
    if(!met)emit('met',{n:count(),of:people.length});
    if(h.length===20)emit('medal',{id:'bells-many'});if(!met&&count()===people.length)emit('medal',{id:'bells-all'})
  }
  function count(){const seen={};let n=0;for(const i of core.heard){const p=answers[i].p;if(!seen[p]){seen[p]=1;n++}}return n}
  function play(L,dt){
    const q=spot(L.e,panel.u,panel.v),w=spot(L.e,0,.2),b=body(L.by),{press,talk,said}=L.at,p={x:q.x,y:panel.y,z:q.z};L.t+=dt;
    if(L.by==='dog')once(L,'miss',.56,()=>emit('thud',p));
    if(L.by==='cat'||L.by==='red')once(L,'scratch',.16,()=>emit('scratch',p));
    once(L,'press',press,()=>emit('press',Object.assign({who:L.by},p)));
    const n=answers[L.a].rings;for(let i=0;i<n;i++)once(L,'ring'+i,press+.32+1.15*i,()=>emit('dial',p));
    once(L,'talk',talk,()=>emit('pick',p));
    note(L);
    if(stays(L)){gather(L,dt);turnUp(L,dt)}else if(!L.look)free(L);
    if(L.crack){once(L,'crack',L.crack,()=>emit('creak',Object.assign({open:true},w)));once(L,'shut',said+.5,()=>emit('creak',Object.assign({open:false},w)))}
    if(answers[L.a].fx==='ask'&&!L.reply&&L.t>said+EARS+.4)reply(L,3,said+EARS+.4);
    if(L.fx){
      once(L,'window',L.fxAt-.45,()=>emit('window',{open:true,x:w.x,z:w.z}));
      once(L,'throw',L.fxAt,()=>emit('throw',{thing:L.fx,x:w.x,y:pane.y,z:w.z,land:L.land}));
      once(L,'close',L.fxAt+1.6,()=>emit('window',{open:false,x:w.x,z:w.z}));
      grab(L)
    }
    if(L.look){
      once(L,'alarm',said-.2,()=>emit('alarm',{x:w.x,z:w.z}));
      if(counting(L)){hiders(L,dt);for(let i=1;i<=5;i++)once(L,'tick'+i,L.look-i,()=>emit('count',{n:i,x:w.x,z:w.z}))}
      once(L,'window',L.look-.25,()=>emit('window',{open:true,x:w.x,z:w.z}));
      once(L,'look',L.look+.15,()=>{judge(L);emit('look',{x:w.x,z:w.z})});
      if(L.t>L.look+LOOK&&!L.verdict){
        const seen=heroes.some(h=>L.fate[h]===0);
        L.verdict={at:L.t,seen,text:(seen?found:nobody)[L.seed%3]};emit(seen?'aha':'hm',{x:w.x,z:w.z});
        for(const h of heroes)if(L.fate[h]===1){const b=body(h);emit('giggle',{who:h,x:b.x,z:b.z})}
      }
      if(L.verdict){
        for(const h of heroes)if(L.fate[h]===0){const b=body(h);once(L,'yum'+h,L.verdict.at+1.5,()=>emit('got',{who:h,thing:'cookie',late:false,x:b.x,y:TALL[h],z:b.z,me:h===me()}))}
        once(L,'close',L.verdict.at+lasts(L.verdict.text),()=>emit('window',{open:false,x:w.x,z:w.z}));
        if(L.t>L.verdict.at+1)free(L);
        // Found out: up go the eyes, to the window.
        const l=lead();if(L.fate[me()]===0&&mine(l)&&l.pace<.2&&!core.go&&L.t<L.verdict.at+3.5&&!l.perch&&!l.air){const p=local(L.e,l);kit.face(l,L.t>L.verdict.at+.6&&p.v<2.2?spot(L.e,p.u-1.1,p.v+1.2):spot(L.e,0,0),dt,6)}
      }
    }
    if(b&&L.t>last(L)){free(L);delete core.lines[L.e.id]}
  }
  // What is said just now at this door: {who, text, t, long, key}. Pictures and voice live on it.
  function words(L){
    const {talk,said}=L.at,p=answers[L.a].p;
    if(L.verdict&&L.t<over(L))return {who:p,text:L.verdict.text,t:L.t-L.verdict.at,long:lasts(L.verdict.text),key:L.id+'v'};
    if(L.verdict||L.look&&L.t>said+.15)return null;
    if(L.reply&&L.t>=L.reply.at)return L.t<L.reply.at+lasts(L.reply.text)+.25?{who:p,text:L.reply.text,t:L.t-L.reply.at,long:lasts(L.reply.text),key:L.id+'r'}:null;
    if(L.t<talk||L.reply)return null;
    const ask=answers[L.a].fx==='ask';
    return L.t<(ask?said+EARS:said+.25)?{who:p,text:answers[L.a].text,t:L.t-talk,long:lasts(answers[L.a].text),key:L.id+'a'}:null
  }

  // ---- How they look meanwhile. Numbers in the words of `plain` in antics.js, on every screen alike.
  const suits=new Map(),want={},limbs=/^([aprlguv][xyz]|h[hdw]|lefty|hip[yz]|toe|groom(Side|At))$/;
  function clean(){for(const k in want)delete want[k];return want}
  function wear(b,w,dt,hop){
    let q=suits.get(b);if(!q)suits.set(b,q={fun:Object.assign({},plain,{bells:1}),on:false});const f=q.fun;
    if(w&&b.fun&&b.fun!==f)w=null;
    if(!w&&!q.on)return;
    const e=1-Math.exp(-dt*(hop?22:12));
    if(!q.on){Object.assign(f,plain);q.on=true}
    f.k+=((w?1:0)-f.k)*e;
    for(const n in plain)if(n!=='k'){const v=w&&w[n]||0;if(limbs.test(n)){if(w&&w[n]!==undefined)f[n]=f[n]?f[n]+(v-f[n])*min(1,e*1.6):v}else f[n]+=(v-f[n])*e}
    if(!w&&f.k<.03){q.on=false;if(b.fun===f)b.fun=null;return}
    b.fun=f
  }
  function hand(b,p,y){const x=p.x-b.x,z=p.z-b.z,s=sin(b.heading),c=cos(b.heading);return {x:x*c-z*s,y,z:x*s+z*c}}
  function ringer(L,h,b){
    const w=clean(),t=L.t,{press,talk}=L.at,q=hand(b,spot(L.e,panel.u,panel.v-.02),panel.y);
    if(h==='girl'){
      // On tiptoe, the tongue between the teeth. Then an ear at the panel.
      const up=go01(t,.12,.5)*(1-go01(t,press+.12,press+.45)),ear=go01(t,press+.35,press+.75);
      w.feet=1;w.ux=-.056;w.vx=.056;w.uz=w.vz=.045;w.toe=.62*up;w.right=up;w.rx=q.x;w.ry=q.y;w.rz=q.z-.03;w.tongue=.6*up;w.hx=-.12*up;w.lean=.14*ear;w.hz=-.30*ear;w.wide=.5*ear;
      if(ear>.1){w.left=ear;w.flat=1;w.lx=.15;w.ly=1.10;w.lz=.08}
    }else{
      const dogs=h==='dog',on=dogs?go01(t,.18,.34):1;
      w.rear=on;w.hands=on;w.hh=dogs?.74:.42;w.hd=dogs?.40:.24;w.hx=-.25;w.wide=.4;w.wag=1;
      if(dogs)w.mouth=.8*bump(t,press-.2,press+.12);
      else if(t>.72){w.paw=bump(t,press-.24,press+.22);w.px=-.02;w.py=.50;w.pz=.26;w.hz=.18*sin(t*3)}
      if(t>press+.5){w.hz=.30*sin((t-press)*2.2);w.wide=.8}
    }
    return w
  }
  // Everybody else near the panel: an ear for it, and at the end of the sentence they laugh.
  function listener(L,h,b,t){
    const s=words(L);if(!s)return null;
    const w=clean(),p=people[s.who].id,joke=go01(s.t,s.long*.62,s.long*.62+.25)*(1-go01(s.t,s.long+.3,s.long+.7)),like=1-joke;
    w.hz=.22*like*sin(t*1.3+(h==='dog'?1:0));w.wide=.55*like;w.wag=1;
    if(p==='sleepy'&&s.t>1){w.yawn=bump(s.t,1.1,2.7);return w}
    w.laugh=joke;w.shut=.65*joke;w.mouth=joke*(.55+.35*sin(t*17));w.hx=-.20*joke;
    if(h==='girl'&&joke>.05){w.right=joke;w.flat=1;w.rx=-.05;w.ry=.97;w.rz=.165;w.lean=.10*sin(t*9)*joke}
    if(p==='opera'&&h!=='girl'){w.hx=-.5*like;w.mouth=max(w.mouth,.7*like*max(0,sin(t*3)));w.sit=1}
    return w
  }
  function ducked(L,h,b,t){
    const w=clean(),k=L.t>L.look-.3&&!L.verdict?1:0;w.hx=.15;w.shut=k;w.wide=.7*(1-k);w.hy=.5*(1-k)*sin(t*2.3);
    if(h==='girl'){w.kneel=1;w.right=w.left=1;w.flat=1;w.rx=-.05;w.lx=.05;w.ry=w.ly=.735;w.rz=w.lz=.17}else{w.low=1;w.sit=h==='dog'?.4:1;w.wag=h==='dog'?1:.2}
    if(L.verdict){w.shut=.5;w.laugh=1;w.mouth=.5+.3*sin(t*17);w.hz=.12*sin(t*15)}
    return w
  }
  function caught(t){const w=clean(),k=1-go01(t,1.7,2.2);w.mouth=k*(.4+.4*abs(sin(t*9)));w.wide=.4*k;w.hx=-.25*(1-go01(t,.1,.5))+.1*k;w.wag=1;return w}
  function crowned(t){const w=clean();w.wide=.9*(1-go01(t,1,1.3));w.hx=-.35;w.hz=.25*sin(t*4);w.laugh=go01(t,1.2,1.5);w.mouth=.5*w.laugh;return w}
  function dress(dt,t){
    for(const h of heroes){
      const b=body(h);if(!b)continue;let w=null,hop=false;
      if(there(h)&&!b.perch)for(const id in core.lines){
        const L=core.lines[id],d=gap(b,spot(L.e,1,1));
        if(L.by===h&&L.t<L.at.talk+(h==='girl'||h==='dog'?.1:.45)&&d<2.5){w=ringer(L,h,b);hop=h!=='girl';break}
        if(d>FAR+2||b.pace>.35||b.air)continue;
        if(L.got===h&&L.t<L.gotAt+(L.fx==='cookie'?2.2:4.4)){w=L.fx==='cookie'?caught(L.t-L.gotAt):crowned(L.t-L.gotAt);break}
        if(L.verdict&&L.fate[h]===0&&L.t>L.verdict.at+1.5&&L.t<L.verdict.at+3.8){w=caught(L.t-L.verdict.at-1.5);break}
        if(L.look&&L.t>L.at.said+.3&&L.t<over(L)){if(behind(L.e,b,L.list||(L.list=covers(L.e))))w=ducked(L,h,b,t);break}
        if(d<3.4){w=listener(L,h,b,t);if(w)break}
      }
      wear(b,w,dt,hop)
    }
  }

  // ---- The lens: eye and what it looks at, in the words of a door.
  function look(name,e,eye,to,tall=1){
    if(my.view!==name){my.view=name;my.cut++;my.lens={id:'bells'+my.cut+name,own:true,melt:true}}
    const k=core.tall?tall:1,x=to[0]+(eye[0]-to[0])*k,z=to[1]+(eye[1]-to[1])*k,a=spot(e,x,z),o=spot(e,to[0],to[1]),dx=a.x-o.x,dz=a.z-o.z,l=hypot(dx,dz)||1,f=my.lens;
    f.x=o.x+dx/l*.9;f.z=o.z+dz/l*.9;f.yaw=atan2(-dx,dz);f.far=max(.5,l-.9)/(core.tall?1.38:1);f.y=to[2];f.high=eye[2];return f
  }
  function lens(dt,push){
    const g=core.go;my.push=push>.3?my.push+dt:0;core.lens=null;
    if(walk.over||busyRound())return;
    const small=me()!=='girl',phone=e=>look('phone',e,[-.75,2.75,small?1.35:1.55],[1.15,.45,small?1.12:1.38],1.18);
    // On his last steps already: when the finger comes down the lens is there.
    if(g&&!g.on){if(gap(lead(),stand(g.e,me()))<1.6)core.lens=phone(g.e);return}
    const L=g?g.L:mineLine();if(!L){my.view='';return}
    const {talk,said}=L.at;
    if(L.t<talk+.1||L.t<over(L)&&!L.look&&!(L.fx&&L.t>L.fxAt-.5)&&my.view==='phone'&&my.push<.15||L.look&&L.t<said-.25&&my.view==='phone'&&my.push<.15&&gap(lead(),stand(L.e,me()))<.5){
      core.lens=phone(L.e);return
    }
    // The window and the ground before the door, until it is down: so one sees where to run. The stick
    // means what one sees, see yard-stage.js.
    if(L.fx&&L.t>L.fxAt-.5&&L.t<L.fxAt+(L.fx==='confetti'?1.4:FALL+.35)&&(my.view==='phone'&&my.push<.15||my.view==='window')&&gap(lead(),spot(L.e,.3,2))<4.6){core.lens=look('window',L.e,[1.2,8.2,3.4],[.3,1.6,2],1.18);return}
    // Seen: the cookie comes flying right into his face.
    if(L.verdict&&L.fate[me()]===0&&L.t>L.verdict.at+1.05&&L.t<L.verdict.at+3.5&&my.push<.15&&(my.view==='peep'||my.view==='stare'||my.view==='yum')){
      if(my.view!=='yum'){
        const p=local(L.e,lead()),d=hypot(p.u,p.v)||1,r=min(1.75,p.v-.35),s=p.u>0?-1:1,y=me()==='girl'?1.12:.55;
        my.yum=p.v<2.2?{u:p.u-1.35,v:p.v+1.25,tu:p.u,tv:p.v,y}:{u:p.u-p.u/d*r*.8+s*.9,v:p.v-p.v/d*r,tu:p.u,tv:p.v,y}
      }
      const q=my.yum;core.lens=look('yum',L.e,[q.u,q.v,q.y+.25],[q.tu,q.tv,q.y],1.1);return
    }
    // From behind his back, over the bush, up to the window.
    if(L.look&&L.t>L.look-.2&&L.t<L.look+LOOK+1.4&&my.push<.3){
      if(my.view==='stare'||my.view!=='peep'&&!behind(L.e,lead())){if(gap(lead(),spot(L.e,0,1))<5.5){core.lens=look('stare',L.e,[2.1,7.2,2.3],[.5,.7,2.6],1.25);return}}
      else if(my.view!=='peep'){const p=local(L.e,lead()),d=hypot(p.u,p.v)||1;my.peep=d>FAR||p.v<.8?null:{u:p.u+p.u/d*1.3+(p.u<0?-.5:.5),v:p.v+max(1.9,p.v/d*2.6),tu:p.u*.35,tv:p.v*.35}}
      const q=my.view==='stare'?null:my.peep;if(q){core.lens=look('peep',L.e,[q.u,q.v,1.35],[q.tu,q.tv,2.35],1.15);return}
    }
    my.view=''
  }
  function mineLine(){let best=null;for(const id in core.lines){const L=core.lines[id];if(L.by===me()&&(!best||L.t<best.t))best=L}
    // Whoever hides from it has a part in it as well.
    if(!best)for(const id in core.lines){const L=core.lines[id];if(L.look&&L.t>L.look-.3&&gap(lead(),spot(L.e,0,1))<FAR)best=L}
    return best}

  let clock=0;
  function tick(dt,push=0){
    clock+=dt;mount(dt,push);core.aim=null;
    if(core.again){const e=door(core.again);if(push>.5||gap(lead(),stand(e,me()))>2.2)core.again=0;else if(!speaking(e))ring(e.id)}
    if(busyRound()){if(core.go)quit();for(const id in core.lines){delete core.lines[id];emit('hush',{})}free()}
    for(const id in core.lines)play(core.lines[id],dt);
    dress(dt,clock);lens(dt,push)
  }
  function hear(h,kind,id,...v){
    const e=door(id);if(!e||h===me())return;
    if(kind===RING){
      const by=heroes[v[0]],a=v[1],seed=v[2];
      if(!by||!answers[a]||!(seed>=0&&seed<1000)||homes[id].indexOf(a)<0||mine(body(by)))return;
      const L=core.lines[id];
      // The same word again, or two at one door in the same moment: the first in the row has it.
      if(L&&(L.id===by+seed||L.t<1.4&&heroes.indexOf(L.by)<v[0]))return;
      if(L){free(L);if(core.go&&core.go.L===L)quit()}
      open(e,by,a,seed);return
    }
    const L=core.lines[id],by=heroes[v[0]];if(!L||L.id!==by+v[1])return;
    if(kind===SAY&&v[2]>=0&&v[2]<3){if(L.t<L.at.said-1.5)return;const b=body(h);emit('voice',{who:h,x:b.x,z:b.z,far:true});reply(L,v[2]|0,L.t+.85)}
    else if(kind===FATE&&heroes[v[2]]&&v[3]>=0&&v[3]<3){if(!mine(body(heroes[v[2]])))settle(L,heroes[v[2]],v[3]|0)}
    else if(kind===GOT&&heroes[v[2]]&&L.fx&&L.t>L.fxAt){
      // Two have caught it in the same moment: the first in the row has it, on every screen.
      if(!L.got)got(L,heroes[v[2]],!!v[3]);else if(heroes.indexOf(L.got)>v[2]){L.got=heroes[v[2]];L.gotAt=L.t}
    }
  }

  // ---- What the button offers
  const rings=doors.map(e=>({id:'bells-ring',label:'Позвонить!',icon:'bells-ring',at:null,range:e.home?.62:1.9,bias:e.home?-8:-.7,soon:true,e,tap(){ring(e.id)}}));
  const speaks=[['Это я!','bells-me'],['Гав!','bells-woof'],['Мяу!','bells-meow']],talkers=doors.map(e=>({id:'bells-say',label:'',icon:'',at:null,range:5,bias:-30,soon:true,hop:2,e,tap(){const L=core.lines[e.id];if(L)speak(L)}}));
  function offers(){
    if(core.go||walk.over)return none;
    const b=lead(),e=near(b,5);if(!e)return none;
    const L=core.lines[e.id],i=doors.indexOf(e);
    // One touch, and he runs to the nearest bush.
    if(L&&counting(L)&&core.aim&&!behind(L.e,b,L.list||undefined)&&able()){hide.at=b;return [hide]}
    if(L&&asks(L)){const o=talkers[i],[label,icon]=speaks[kindOf(me())];o.label=label;o.icon=icon;o.at=b;return [o]}
    // While he talks the button waits for the next one: a second touch in between is kept, see ring().
    if(L&&speaking(e)&&(L.by!==me()||L.look||answers[L.a].fx==='ask'&&!L.reply||L.t<L.at.talk+.5)||!able())return none;
    const o=rings[i];o.at=stand(e,me());
    // Pigeons far away call a cat as well: what is right before his nose comes first.
    if(!e.home)o.bias=walk.who==='cat'?-1.9:-.7;o.label=core.again?'Сейчас…':L||my.last[e.id]?'Ещё раз!':'Позвонить!';return [o]
  }
  const hide={id:'bells-run',label:'Прячься!',icon:'bells-hide',at:null,range:9,bias:-30,soon:true,hop:2,tap(){if(core.aim)walk.send(core.aim)}};
  const hint={id:'bells-hide',icon:'bells-hide',at:null,rank:0,say:'Прячься скорей!'};
  function wish(){
    for(const id in core.lines){const L=core.lines[id];if(counting(L)&&core.aim&&gap(lead(),spot(L.e,0,1))<FAR&&!behind(L.e,lead(),L.list||undefined)){hint.at=core.aim;return hint}}
    return null
  }
  const card={id:'bells',title:'Домофоны',icon:'bells-ring',at:null,then:null},cards=[card];
  function menu(){
    const b=lead();let e=null,d=1e9;for(const q of doors)if(!q.home){const k=gap(b,q);if(k<d){d=k;e=q}}
    card.at=stand(e,me());card.then=()=>run(e.id);card.off=walk.over?'busy':'';return cards
  }
  const felt=doors.map(e=>{const p=spot(e,panel.u,panel.v);return {x:p.x,y:panel.y,z:p.z,r:40,tap(){run(e.id)}}});
  const hot=()=>{for(const id in core.lines)if(counting(core.lines[id]))return true;return false};
  return {core,doors,offers,wish,menu,tick,hear,words,over,asks,counting,flying,ring,run,body,count,
    things:()=>felt,busy:()=>!!core.go,
    has:b=>!!core.go&&b===lead()||heroes.some(h=>!!bots[h]&&body(h)===b),
    view(aspect){core.tall=aspect<=1;return core.lens},
    loose:()=>!!core.lens||hot(),still:()=>!!core.lens,
    release(){quit();free();my.view='';core.lens=null},
    // For the picture and the tests.
    begin(id,by,a,seed){const L=open(door(id),by,a,seed);tell(RING,id,heroes.indexOf(by),a,seed);return L},choose}
}
