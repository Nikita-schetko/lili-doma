import {turn,clamp} from '../navigation.js';
import {resetJump} from '../leap.js';
import {floorY} from './layout.js';
import {bough} from './winter-play.js';

// Up to four players in one yard. Every body has exactly one owner: his player,
// or, while nobody plays him, the first player in the order below. The owner
// moves the body as on a walk alone and tells the others where it is. For them
// it is a puppet that follows a little late, so that it glides between two
// messages. No page and no network in here: a test runs four yards in Node.
export const heroes=['girl','dog','cat','red'];
const car=4,run=2.42,delay=.14,beat=.08,calm=.5,lostAfter=4;
// What a friend on another server does comes in packets, `p` ms apart, see lib/yard-post.js. He is shown
// so much later that the next packet is always there in time: then he runs as smoothly as the others.
// `quiet`: while he stands still, two of his messages may be that far apart, and with a gap in the Wi-Fi more.
const spare=.12,quiet=2.6;
// Where somebody is. Each place has a crew of its own on the same line, see src/home-crew.js.
export const places=['yard','home'];
// What the others have to hear about, as numbers. New ones go to the end.
export const signs=['','bark','meow','mess','bagged','binned','pour','drunk','throw','grab','give','lights','love','shake','plop','hop','count','call','wave','climb','down','antic','seesaw','hunt','game','keep','ask','toot','mud','nook','season'];
const {round,min,max,hypot,sin,cos}=Math;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const c2=v=>round((v||0)*100),c3=v=>round((v||0)*1000);

export function makeCrew({send=()=>{},emit=()=>{},hear=()=>{},now=()=>performance.now()/1000,place='yard'}){
  // At home there are only the four bodies: nobody rides, hides in a tree or drives.
  const flat=place==='home',grounded={on:false,wants:null,den:null};
  let walk=null,me='girl',seats=[null,null,null,null],closed=true,frozen=false;
  let sent=0,fresh='',told=[],due=[],owned={},worldAt=-9,worldSent=-9,guided=-9,since=0;
  // One entry for every player we hear: his clock, and whether his cat holds Lili.
  let voices={},tracks={},shown={},seen={};
  // Whoever comes or wakes up listens first: his own yard is empty or old. `spill`:
  // the first player until now tells the newcomer what lies about.
  let informed=true,boundAt=0,posed=0,spill=false,engaged=false;
  // Whoever leaves his place for a far one, because his player has come back, see `leaves`.
  let left={},born=0;
  // Who has changed his hero: from which one. And who comes down because his player is silent.
  let moved={},falls={};
  // All of them build their yards anew, see season-vote.js: an old tablet is silent for a while.
  let patient=-1;

  const seat=h=>seats[heroes.indexOf(h)];
  const live=h=>h===me||!closed&&seat(h)!==null&&!!voices[h];
  // One who is somewhere else keeps his hero, but takes no part in this place.
  const where=h=>h===me?place:voices[h]?voices[h].place:place;
  const here=h=>live(h)&&where(h)===place;
  const host=()=>heroes.find(here);
  const skin=()=>me==='red'?'red':'cat',other=()=>me==='red'?'cat':'red';
  // On her back, or waiting for her in the spruce: then a cat needs Lili. Not while
  // she is in the middle of something with the girl, see `wants` in winter-play.js.
  const claims=h=>h===me?!!walk&&!!walk.tom&&(walk.tom.on||!!walk.tom.wants):!!voices[h]&&voices[h].claims;
  function owner(h){
    if(here(h))return h;
    // Indoors Lili and a cat share the toys, so the one leads the other.
    if(flat){const q=h==='dog'?['cat','red'].find(here):h==='cat'&&here('dog')?'dog':'';if(q)return q}
    else if(h==='dog'){const c=['cat','red'].find(q=>here(q)&&claims(q));if(c)return c}
    return host()
  }
  const mine=h=>owner(h)===me;
  const company=()=>heroes.some(h=>h!==me&&here(h));
  // Somebody holds a place, perhaps still behind his curtain: he wants to know where we are.
  const awaited=()=>!closed&&heroes.some((h,i)=>h!==me&&seats[i]!==null);
  const bodyOf=h=>flat?walk.body(h):h==='girl'?walk.girl:h==='dog'?walk.dog:h===skin()?walk.cat:walk.mate;
  const heroOf=a=>flat?heroes.find(h=>walk.body(h)===a):a===walk.girl?'girl':a===walk.dog?'dog':a===walk.cat?skin():other();
  const far=a=>company()&&owned[heroOf(a)]===false;

  // ---- What I tell the others
  function row(h){
    const a=bodyOf(h),r=[heroes.indexOf(h),c2(a.x),c2(a.z),c2(a.heading%(2*Math.PI)),c2(a.pace),c2(a.y),0,c2(a.v),c3(a.windup),c3(a.impact)];
    if(h==='girl'){r[6]=(a.air?1:0)+(a.look?8:0);r.push(c2(a.crouch),c2(a.throw),c2(a.pet),c2(a.cheer),c2(a.wave),c2(a.reachUp))}
    else if(h==='dog'){r[6]=(a.air?1:0)+(a.carry?2:0)+(!flat&&walk.who!=='cat'&&walk.busy()?4:0);r.push(c2(a.dip),c2(a.shake),c2(a.sit),c2(a.swat))}
    else{const t=flat?grounded:walk.tom;r[6]=(a.air?1:0)+(t.on?4:0)+(t.on||t.wants?8:0)+(t.den?16:0);r.push(c2(a.creep),c2(a.flop),c2(a.sneeze),c2(a.swat),t.den&&!t.arc?c2(t.den.a)+10000:0,c2(a.wiggle),c2(a.perk))}
    // Which end of the seesaw he sits on, see seesaw.js.
    r[6]+=32*(a.perch||0);
    // At home: the nook he hides in, see nooks.js. The last of the 18 numbers.
    if(flat&&a.nook){while(r.length<17)r.push(0);r.push(a.nook)}
    while(r.length>4&&!r[r.length-1])r.pop();
    return r
  }
  function rows(){
    const list=heroes.filter(h=>mine(h)&&(h===me||(flat?walk.body(h).out:h==='girl'||h==='dog'||h===skin()&&walk.tom.out))).map(row),k=walk.car;
    // The car takes both of them along, so the others see it drive.
    if(k&&k.riding()&&mine('girl')&&mine('dog')){const q=k.car;list.push([car,c2(q.x),c2(q.z),c2(q.heading),c2(q.speed),0,0,c2(q.steer),c2(q.blink),c2(q.lights),c2(q.brake)])}
    return list.slice(0,4)
  }
  const world=()=>[walk.lights,(walk.mess?1:0)+(walk.bowl||walk.pouring?2:0),walk.mess?c2(walk.mess.x):0,walk.mess?c2(walk.mess.z):0,walk.bag?1:0].concat(walk.tasks.map(q=>q.have));
  function flush(force){
    const t=now();
    if(!walk||!awaited()){told.length=0;return}
    // Looking at a picture: stand still, but give a sign of life.
    if(frozen){
      told.length=0;
      if(fresh&&t-sent>=calm){const b=JSON.parse(fresh);for(const r of b)if(r.length>4)r[4]=0;sent=t;send({k:round(t*1000)%2147483647,b,c:[places.indexOf(place)]})}
      return
    }
    if(!force&&!told.length&&t-sent<beat)return;
    // `f`: what Lili and a cat do with the toys of the flat.
    const b=rows(),f=flat&&walk.pack?walk.pack():null,same=JSON.stringify(f&&f.length?[b,f]:b);
    const first=host()===me,m={k:round(t*1000)%2147483647,b,c:[places.indexOf(place)]};
    if(!told.length&&same===fresh&&t-sent<calm)return;
    if(told.length)m.e=told.splice(0,8);
    if(f&&f.length)m.f=f;
    if(!informed&&t-boundAt>4)informed=true;
    if(!flat)if(spill||first&&informed&&t-worldSent>2){spill=false;worldSent=t;m.w=world()}
    if(first&&t-guided>1&&walk.guests&&walk.guests.where){guided=t;m.n=walk.guests.where().map(c2)}
    fresh=same;sent=t;send(m)
  }
  // A sign goes out at once, together with where everybody is.
  function tell(name,...n){
    if(!awaited())return;
    if(/^(mess|bagged|binned|lights|pour|drunk)$/.test(name))worldAt=now();
    told.push([signs.indexOf(name)].concat(n.map(v=>round(v*100)/100)));flush(true)
  }

  // ---- What I hear
  function take(h,m){
    const from=heroes[h],t=now();
    // No page forgets its clock, but one word without it would spoil his for good.
    if(!from||from===me||!Number.isFinite(m.k)||!Array.isArray(m.b))return;
    let v=voices[from];
    if(!v){
      const led=!!walk&&informed&&host()===me;
      v=voices[from]={off:null,claims:false,at:t,place:'',wait:m.p?min(m.p,1000)/1000+spare:delay,far:0};change();if(led)spill=true
    }
    // The quickest message shows the real difference of the two clocks.
    const off=t-m.k/1000,spot=places[m.c&&m.c[0]]||place;
    v.at=t;
    // A packet from the server that he has just left may come after his first word on the new one. That has said
    // where he is, but what he did here before still counts. (A page loaded anew has another clock.)
    if(m.k<v.k&&off-v.off<2){if(spot===place)note(from,m);return}
    // His page was thrown away and loaded again, and the server has kept his place: nobody has told us. What he did
    // before is over, he comes like a new one.
    if(v.off!==null&&(m.k<v.k||Math.abs(off-v.off)>4)){v.place='';v.claims=false;due=due.filter(q=>q.from!==from)}
    v.k=m.k;v.far=min(m.p||0,1000)/1000;
    // In a packet every message but the last is late, and that says nothing about the clocks.
    v.off=v.off===null||Math.abs(off-v.off)>4?off:min(off,v.off+(v.far&&off-v.off<v.far*2?.0004:max(.002,(off-v.off)*.05)));
    const at=m.k/1000+v.off,was=v.place;v.place=spot;
    if(was!==v.place){v.hail=t;emit(v.place===place?'come':'inside',{hero:from,name:seat(from)||''});hail(from)}
    if(v.place!==place){if(was!==v.place){v.claims=false;change()}return}
    for(const r of m.b)if(r[0]>1&&heroes[r[0]]===from)v.claims=!!(r[6]&8);
    change();
    if(flat){
      // Whom he does not mention any more is not here any more.
      for(const q of heroes)if(tracks[q]&&tracks[q].from===from&&!m.b.some(r=>heroes[r[0]]===q))delete tracks[q];
      if(walk&&walk.heard)walk.heard(from,m.f||[])
    }
    // The ride is over when the car is no longer mentioned, not when a message is late.
    if(tracks.car&&tracks.car.from===from&&!m.b.some(r=>r[0]===car))delete tracks.car;
    for(const r of m.b)if(r[0]===1&&owner('dog')===from)engaged=!!(r[6]&4);
    for(const r of m.b){
      const id=r.length<4?'':r[0]===car?'car':heroes[r[0]];
      // Where the hero stood whom I have just taken over.
      if(id)seen[id]={x:r[1]/100,z:r[2]/100,heading:r[3]/100,at:t};
      if(!id||id!=='car'&&owner(id)!==from)continue;
      const q=tracks[id]||(tracks[id]={from,list:[],fresh:true});
      if(q.from!==from){q.from=from;q.list.length=0;q.fresh=true;q.soft=null}
      if(q.list.length&&at<=q.list[q.list.length-1].at)continue;
      q.list.push({at,r});if(q.list.length>24)q.list.shift()
    }
    note(from,m);
    if(m.w&&(!informed||from===host()&&t-worldAt>1.5)){informed=true;emit('world',m.w)}
    if(m.n&&from===host()&&walk&&walk.guests&&walk.guests.guide)walk.guests.guide(m.n.map(x=>x/100))
  }

  // After a pause the noise of long ago is not played all at once. The bow (13) still counts.
  // Nor does an old word of a vote: whoever comes out of his curtain is told anew.
  const noise=/^(antic|bark|meow|wave|love|season|hop|call|toot|climb|down|seesaw)$/;
  // `passing`: a game that says everything again anyway, see games.js.
  const passing=e=>signs[e[0]]==='game'&&!!walk&&!!walk.games&&!!walk.games.passing&&walk.games.passing(e[1]);
  const stale=({at,from,e})=>clock(from)-at>2&&(noise.test(signs[e[0]])&&!(signs[e[0]]==='antic'&&e[1]===13)||passing(e))
  // What he has done waits until his clock comes to it, in his own order.
  function note(from,m){
    if(!m.e||!m.e.length)return;
    // Before the photograph nobody listens, perhaps for half an hour: the noise is not even kept.
    due=due.filter(q=>!stale(q));
    for(const e of m.e){const i=due.findIndex(q=>q.from===from&&q.k>m.k);due.splice(i<0?due.length:i,0,{at:m.k/1000+voices[from].off,from,k:m.k,e})}
  }

  // The word for whoever comes waits for his name: the list of the places may be a moment behind.
  // `was`: he has been here all the time and only plays somebody else now.
  function hail(h){
    const v=voices[h],name=seat(h)||'';
    if(!v||!v.hail||!name&&now()-v.hail<1.4)return;
    v.hail=0;v.name=name;emit('hello',{hero:h,name,was:moved[h]||'',inside:v.place!==place});delete moved[h]
  }

  // ---- Puppets
  // The time that I see of him. It changes softly: for a moment he runs a little slower or quicker.
  const clock=from=>now()-(voices[from]?voices[from].wait:delay);
  function drift(dt){for(const h in voices){const v=voices[h];v.wait+=clamp((v.far?v.far+spare:delay)-v.wait,-dt*.08,dt*.25)}}
  const mix=(a,b,u,i)=>((a[i]||0)+((b[i]||0)-(a[i]||0))*u)/100;
  function sample(q,t){
    const l=q.list;
    if(!l.length)return null;
    while(l.length>2&&l[1].at<=t)l.shift();
    const a=l[0],b=l[1]||a;let u=b===a||b.at<=a.at?1:clamp((t-a.at)/(b.at-a.at),0,1);
    // A jump cut is a jump cut: nobody slides across the whole yard.
    if(hypot(a.r[1]-b.r[1],a.r[2]-b.r[2])>300)u=1;
    const o={near:u<.5?a.r:b.r,x:mix(a.r,b.r,u,1),z:mix(a.r,b.r,u,2),heading:a.r[3]/100+turn(a.r[3]/100,(b.r[3]||0)/100)*u,pace:mix(a.r,b.r,u,4),y:mix(a.r,b.r,u,5),
      f:i=>mix(a.r,b.r,u,i),late:0};
    // The next message is late: a few steps on in the same direction, then stop.
    const late=o.late=t-b.at;
    if(late>0){
      const s=min(late,.18)*o.pace;o.x+=sin(o.heading)*s;o.z+=cos(o.heading)*s;
      if(late>.18)o.pace*=max(0,1-(late-.18)*5)
    }
    return o
  }
  // His way from another server may have a step in it: he has just gone over there, or one message was
  // quicker than all before it. He does not jump, he makes it up within a moment. A step that goes on
  // is no step but a ride.
  function glide(q,o,dt){
    const v=voices[q.from],p=q.soft||(q.soft={x:o.x,z:o.z,dx:0,dz:0,v:0,hop:false}),x=o.x-p.x,z=o.z-p.z,s=hypot(x,z),go=max(0,p.v,o.pace)*dt;
    p.hop=!p.hop&&!!v&&(v.far>0||v.wait>delay+.01)&&s>.03+go*1.4&&s<1.5;
    if(p.hop){p.dx-=x*(1-go/s);p.dz-=z*(1-go/s);p.v=o.pace}else p.v=dt>0?s/dt:0;
    p.x=o.x;p.z=o.z;const k=Math.exp(-dt*7);p.dx*=k;p.dz*=k;o.x+=p.dx;o.z+=p.dz
  }
  function put(h,o){
    const a=bodyOf(h),r=o.near,bits=r[6]||0;
    a.x=o.x;a.z=o.z;a.heading=o.heading;a.pace=o.pace;a.speed=clamp(o.pace/run,0,1);a.y=max(floorY,o.y);a.goal=null;if(a.way&&a.way.length)a.way=[];
    a.perch=bits>>5&3;if(flat)a.nook=r[17]||0;
    if(h==='girl'){a.look=bits&8?1:0;a.crouch=o.f(10);a.throw=o.f(11);a.pet=o.f(12);a.cheer=o.f(13);a.wave=o.f(14);a.reachUp=o.f(15);a.air=!!(bits&1);a.v=(r[7]||0)/100;a.floor=floorY;return}
    a.air=!!(bits&1);a.v=(r[7]||0)/100;a.windup=(r[8]||0)/1000;a.impact=(r[9]||0)/1000;a.swat=o.f(13);
    if(!a.air)a.floor=a.y;else if(a.floor>a.y)a.floor=floorY;
    if(flat)return;
    if(h==='dog'){a.carry=!!(bits&2);a.dip=o.f(10);a.shake=o.f(11);a.sit=o.f(12);return}
    a.creep=o.f(10);a.flop=o.f(11);a.sneeze=o.f(12);a.wiggle=o.f(15);a.perk=o.f(16);a.low=a.creep>.3||a.flop>.3;
    const j=h===skin()?walk.tom:walk.mate,deep=r[14]?(r[14]-10000)/100:null;
    if(!j.out){j.out=true;emit('appear',{hero:h,x:a.x,z:a.z})}
    j.on=!!(bits&4);j.arc=null;
    if(deep===null)j.den=null;else if(!j.den||j.den.a!==deep){j.den=bough(deep);j.load=0}
  }
  // His player has fallen silent in the middle of a leap or a climb. Nobody hangs in the air until
  // somebody else has him: he lets go and comes down on his paws, on free ground next to it. Was his
  // player only slow, he is back where he belongs in one soft move.
  const firm=4|16|96;
  // His last two messages say the same: he sits there on purpose.
  const rests=({from,list:l})=>{const v=voices[from],a=l[l.length-1],b=l[l.length-2];return !!v&&v.far>0&&!!b&&a.r.length===b.r.length&&a.r.every((n,i)=>n===b.r[i])};
  function sink(h,o){
    const a=bodyOf(h),bits=o.near[6]||0,t=now(),up=bits&1?.6:.9;let f=falls[h];
    if(!f){
      if(flat||h==='girl'||!walk.nav||o.late<up||bits&firm||o.late<quiet&&rests(tracks[h]))return;
      // The jump from the roof is played to its end on every screen by itself.
      const roof=walk.games&&walk.games.find('slide'),act=roof&&roof.acts&&roof.acts[h];if(act&&act.kind==='dive')return;
      const p={x:a.x,y:a.y+.02,z:a.z},y=walk.nav.move(p,0,0,.05);if(a.y-y<.15){if(a.air){a.y=a.floor=y;a.air=false;a.v=0}return}
      const to={x:a.x,z:a.z,y};
      for(let i=0;i<72&&!walk.nav.valid(to.x,to.z,.24);i++){const w=i*Math.PI/6,q=.35+.3*(i/12|0);to.x=a.x+sin(w)*q;to.z=a.z+cos(w)*q;to.y=floorY}
      f=falls[h]={t,x:a.x,y:a.y,z:a.z,to,time:.1+Math.sqrt((a.y-to.y)/4.9),back:0};
      // The climb on the shed is over for this screen, as if he had said so himself, see hear() there.
      if(roof)roof.hear(h,4)
    }
    const {to}=f,u=min(1,(t-f.t)/f.time),x=f.x+(to.x-f.x)*u,z=f.z+(to.z-f.z)*u,y=f.y+(to.y-f.y)*u*u;
    // Whoever sits still says little: once on his way back he does not come down again between two of his words.
    if(o.late<(f.back?up:.2)){
      f.back=f.back||t;const k=(t-f.back)/.3;
      if(k>=1||hypot(a.x-x,a.z-z)>3){delete falls[h];return}
      a.x=x+(a.x-x)*k;a.y=y+(a.y-y)*k;a.z=z+(a.z-z)*k;return
    }
    f.back=0;a.x=x;a.y=y;a.z=z;a.floor=to.y;a.pace=a.speed=0;a.air=u<1;a.v=u<1?-2*u*(f.y-to.y)/f.time:0;a.windup=0;a.impact=u<1?0:max(0,.235-(t-f.t-f.time))
  }
  // On Lili's back he is exactly where she is on this very screen.
  function ride(a,j){
    const d=walk.dog;
    if(j.on)Object.assign(a,{x:d.x,z:d.z,y:d.y+.49,floor:d.floor,heading:d.heading,pace:d.pace,speed:d.speed,air:false})
  }
  function haze(j,dt){
    j.rustle=max(0,(j.rustle||0)-dt*1.5);
    if(j.den)j.load=min(1,(j.load||0)+dt/1.5);
    if(j.fall&&(j.fall.age+=dt)>j.fall.time+.05)j.fall=null;
    if(j.heap){const p=j.heap;p.age+=dt;if(p.hit)p.shake=clamp((p.age-1.35)/1.2,0,1);if(p.age>(p.hit?3.15:3.2))j.heap=null}
  }
  function pose(dt){
    const t=now()-delay;since+=dt;drift(dt);
    if(posed&&t-posed>3&&company()){informed=false;boundAt=now()}
    posed=t;
    if(since>.5){since=0;listen();for(const h in voices)hail(h)}
    change();
    // In the order in which each of them has said it. One who is shown later does not hold up the others.
    let behind=0;
    for(let i=0;i<due.length;){
      const q=due[i],{at,from,e}=q,t=clock(from),bit=1<<heroes.indexOf(from),name=signs[e[0]];
      if(behind&bit||at>t){behind|=bit;i++;continue}
      due.splice(i,1);if(name&&!stale(q))hear(from,name,e.slice(1))}
    shown={};
    if(flat){
      for(const h of heroes)if(!mine(h)){
        const o=tracks[h]&&tracks[h].from===owner(h)?sample(tracks[h],clock(tracks[h].from)):null;
        if(o){glide(tracks[h],o,dt);shown[h]=o;if(!bodyOf(h).out)tracks[h].fresh=false}bodyOf(h).out=!!o
      }
      hold();return
    }
    if(!company()){if(walk.mate)walk.mate.out=false;if(walk.car&&walk.car.mirror)walk.car.mirror(null);return}
    for(const h of heroes)if(!mine(h)&&tracks[h]&&tracks[h].from===owner(h)){const o=sample(tracks[h],clock(tracks[h].from));if(o){glide(tracks[h],o,dt);shown[h]=o}}
    // A free cat whom nobody shows any more has gone home.
    const o=other();if(!shown[o]&&(!here(o)||mine(o)))walk.mate.out=walk.mate.on=false;
    const k=skin();
    if(k!==me&&!mine(k)&&!shown[k]&&!live(k)&&walk.tom&&walk.tom.out){walk.tom.out=walk.tom.on=false;walk.tom.den=walk.tom.fall=walk.tom.heap=null}
    const drives=!mine('girl')&&!mine('dog')&&tracks.car,q=drives&&sample(drives,clock(drives.from));
    if(walk.car&&walk.car.mirror)walk.car.mirror(q&&voices[drives.from]?{x:q.x,z:q.z,heading:q.heading,speed:q.pace,steer:q.f(7),blink:q.near[8]/100||0,lights:q.near[9]/100||0,brake:q.near[10]/100||0}:null);
    hold();haze(walk.mate,dt);if(!mine(skin()))haze(walk.tom,dt)
  }
  // The game has led her beside me while her player was at home. Now he comes out of the door:
  // nobody blinks away before my eyes. She goes in a puff, `gone` 0…1 for the picture, and only
  // then she is there. `next` tells the door at once who comes, see door.js.
  const puff=.24;
  function leaves(h,o){
    const a=bodyOf(h),q=tracks[h],t=now();
    if(q&&q.fresh){
      q.fresh=false;
      const j=h==='girl'||h==='dog'?null:h===skin()?walk.tom:walk.mate;
      if(t-born>1&&!frozen&&gap(a,o)>1.2&&!(!flat&&j&&!j.out)){
        emit('vanish',{hero:h,x:a.x,y:a.y,z:a.z});
        if(!flat&&!(j&&(j.on||j.den)))left[h]={t,x:a.x,y:a.y,z:a.z,heading:a.heading}
      }
    }
    const l=left[h];if(!l)return false;
    const u=(t-l.t)/puff;
    if(u<1){a.x=l.x;a.y=l.y;a.z=l.z;a.heading=l.heading;a.pace=a.speed=0;a.next=o;a.gone=u*u;return true}
    back(h);return false
  }
  function back(h){const a=left[h]&&bodyOf(h);delete left[h];if(a){a.gone=0;a.next=null}}
  // Scenes may have pulled at a puppet meanwhile. The last word has its owner.
  function hold(){
    for(const h in shown){if(!leaves(h,shown[h])){put(h,shown[h]);sink(h,shown[h])}if(walk.see)walk.see.fit(bodyOf(h));if(walk.games&&walk.games.fit)walk.games.fit(bodyOf(h),h)}
    if(flat)return;
    if(walk.tom&&shown[skin()])ride(walk.cat,walk.tom);
    if(walk.mate&&walk.mate.out)ride(walk.mate,walk.mate)
  }

  // ---- Who comes and who goes
  // A body changes hands: the new owner takes over where it stands.
  function change(){
    if(!walk)return;
    for(const h of heroes){
      const now=mine(h),was=owned[h];
      if(now===was)continue;
      owned[h]=now;back(h);delete falls[h];
      if(was===undefined)continue;
      // The new owner goes on from where he stands.
      if(flat){if(now){delete tracks[h];delete shown[h]}walk.handed(h,now);continue}
      const a=bodyOf(h),j=h===skin()?walk.tom:null;
      if(!now){
        // My scene needs somebody who has his own mind now.
        if(h!==me&&h!==other()&&walk.who!=='cat'&&walk.busy()&&!(j&&!j.out)&&!(walk.see&&walk.see.riding()))walk.stop();
        // Borya's ball stays behind the fence until Lili's new player asks for it.
        if(h==='dog'&&walk.treasure){walk.treasure='';const q=walk.guests&&walk.guests.quest&&walk.guests.quest();if(q)q.step='find'}
        continue
      }
      delete tracks[h];delete shown[h];
      if(h===other()){walk.mate.out=walk.mate.on=false;walk.mate.den=walk.mate.fall=walk.mate.heap=null;continue}
      // Out of the car of a driver who is gone: onto the ground next to it.
      if((h==='girl'||h==='dog')&&a.y>.5&&!a.air&&walk.car&&walk.car.helpOut)walk.car.helpOut(a);
      a.way=[];a.goal=null;a.stuck=0;a.refresh=0;
      if(h==='girl')Object.assign(a,{crouch:0,throw:0,pet:0,look:0,reachUp:0,y:floorY,air:false,v:0});
      else{
        if(h==='dog'){Object.assign(a,{dip:0,shake:0,sit:0});if(a.carry&&!walk.treasure){a.carry=false;emit('drop')}engaged=false}
        else if(j.den)j.release();
        else j.fall=j.heap=null;
        if(!a.air&&!(j&&j.on)){resetJump(a);a.floor=a.y=max(floorY,a.floor||0)}
      }
    }
  }
  // Nobody has said a word for a while: his place in the list is not enough.
  function listen(){
    const t=now();
    for(const h of Object.keys(voices))if(seat(h)===null||t-voices[h].at>(t<patient?14:lostAfter+(voices[h].far?quiet:0))){
      // A late word of one who plays somebody else by now: nobody came, so nobody goes.
      const {name,hail:unheard}=voices[h];delete voices[h];change();if(!unheard)emit('gone',{hero:h,name:name||''})
    }
  }
  function sit(list){
    const was=seats;seats=list.slice();
    // The same name on another place: he has not gone, he plays somebody else.
    heroes.forEach((h,i)=>{if(seats[i]&&seats[i]!==was[i]){const k=was.indexOf(seats[i]);if(k>=0&&k!==i&&seats[k]!==was[k])moved[h]=heroes[k]}else if(seats[i]===null)delete moved[h]});
    heroes.forEach((h,i)=>{if(voices[h]&&seats[i]!==null)voices[h].name=seats[i];if(was[i]!==null&&seats[i]===null&&h!==me)listen()});
    for(const h in voices)hail(h);
    emit('seats',view())
  }
  const view=()=>heroes.map((h,i)=>({hero:h,me:h===me,busy:!closed&&seats[i]!==null&&h!==me,live:live(h),here:here(h),inside:live(h)&&!here(h),name:seats[i]||''}));

  // Winter and Ryzhik change roles: who is played stands in the place of the cat.
  const flags=['out','on','den','load','rustle','fall','heap'];
  const fields=['x','z','y','floor','heading','pace','speed','air','v','windup','impact','swat','meow','creep','flop','wiggle','perk','sneeze','tumble','plume','low','perch',
    // What a game has drawn over him goes along: he may be in the middle of a ride.
    'fun','fx','tilt','bank','sink','rein','cradle','seat','part','flip'];
  function exchange(){
    const a=walk.cat,b=walk.mate,t=walk.tom;
    for(const k of fields){const v=a[k];a[k]=b[k];b[k]=v}
    for(const k of flags){const v=t[k];t[k]=b[k];b[k]=v}
    t.arc=null
  }
  function become(h){
    if(h===me)return;
    heroes.forEach(back);
    const red=h==='red',was=me;
    if(walk&&(red||was==='red')){walk.stop();if(walk.tom.on&&was!==h)walk.tom.on=false;exchange()}
    me=h;owned={};fresh='';if(voices[h])delete voices[h];
    if(!walk)return;
    walk.skin=skin();
    for(const q of heroes)owned[q]=mine(q);
    delete tracks[h];delete shown[h]
    // She may be in the middle of something that this screen has not heard of: then she stands on the ground.
    const g=walk.girl;if(h==='girl'&&!flat&&!g.air&&!g.perch&&!(walk.car&&walk.car.out())&&!(walk.games&&walk.games.has(g)))g.y=g.floor=floorY
  }
  function bind(w){
    walk=w;owned={};left={};born=now();
    w.crew=api;if(flat){for(const h of heroes)owned[h]=mine(h);informed=true;posed=0;return}
    w.skin=skin();
    w.mate={x:0,z:0,y:floorY,floor:floorY,heading:0,pace:0,speed:0,air:false,v:0,windup:0,impact:0,swat:0,meow:0,out:false,on:false,arc:null,den:null,load:0,rustle:0,fall:null,heap:null};
    for(const h of heroes)owned[h]=mine(h);
    informed=!company();boundAt=now();posed=0;spill=engaged=false;
    // Everybody already stands somewhere: take them as they are.
    pose(0)
  }
  function close(){if(walk)heroes.forEach(back);closed=true;voices={};tracks={};seen={};moved={};falls={};due=[];told=[];shown={};seats=[null,null,null,null];if(walk)change()}
  const api={bind,take,pose,hold,flush,tell,sit,become,far,company,live,here,where,owner,mine,host,view,close,skin,other,
    open(h,list){close();closed=false;me=h;seats=list.slice();owned={}},
    freeze(on){frozen=on},wait(seconds){patient=now()+seconds},
    me:()=>me,name:h=>seat(h)||'',taken:h=>!closed&&seat(h)!==null,body:bodyOf,claims,
    // One leash, one hand: it is off while two people play the two of them.
    loose:()=>company()&&owner('girl')!==owner('dog'),
    engaged:()=>engaged&&!mine('dog'),awaited,pending:()=>due.length,seen:h=>seen[h]&&now()-seen[h].at<20?seen[h]:null,gap:h=>gap(bodyOf(h),walk.lead())};
  return api
}
