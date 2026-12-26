import {floorY} from '../layout.js';
import {heroes,names,fetchCat,gap,smooth,hold,dicer,put,pace,face,step,runTo,apart,mask,judge,verdict,clamp,turn,PI} from './party-kit.js';

// «Горячая картошка»: a round for everybody on the basketball court. Whoever has the steaming potato runs after the
// others: a touch hands it on, the button throws it to the nearest one. He may leap aside, then it hops back like a
// boomerang. It gets redder, the music quicker, and at some moment: boom! Whoever has it then stands there in mashed
// potato and sour cream, and dances. Nobody is out. Three potatoes.
//
// `now.n` counts the hands it has gone through, the highest number is the truth on every screen. Who gives it away says
// so (`PASS`): the screen that leads the giver. Whether a throw has missed says the screen that leads whom it was meant
// for. When it bursts says the boss, and once in a while he repeats where we are (`STATE`): whoever knows of a later
// hand than he answers. No polygons, no page and no sounds in here, see potato-parts.js.
const {sin,cos,min,max,abs,hypot,atan2,floor}=Math,none=[];
export const field={x0:1.8,x1:9.4,z0:-31.0,z1:-27.3},stop={x:1.1,z:-21.55};
const box={x0:0,x1:0,z0:0,z1:0},mid={x:(field.x0+field.x1)/2,z:(field.z0+field.z1)/2};
export const READY=3.2,RUN=118,BEST=4.4,BOOM=3.7,potatoes=3,reach=3.7,fly=.62,home=.8;
const quick=3.2,plain=2.72,leap=4.9;
// The words for the others. New ones go to the end.
const STATE=1,PASS=2,DASH=3,COUNT=4;
export const potatoMedals=[
  {id:'potatoCool',name:'Холодные лапки',hint:'Подержи картошку три раза и ни разу не взорвись за всю игру!',icon:'potato-cool'},
  {id:'potatoAim',name:'Меткая картошка',hint:'За одну игру восемь раз попади картошкой в друга!',icon:'potato-throw'}];
// How long the potato `k` lasts. Nobody knows it, but one hears and sees it coming.
export const fuse=(dice,k)=>17+8*dice(k*5+401);

export function makePotato({walk,rounds,bodyOf,emit=()=>{},tell=()=>{}}){
  const now={on:false,key:'',r:null,k:0,stage:0,t:0,n:0,holder:-1,from:-1,born:0,air:null,last:null,done:false,jig:0},dice=dicer(),my={press:false};
  const kids=heroes.map((hero,i)=>({i,hero,on:false,body:null,face:mask('potato'),seat:{x:0,z:0,h:0},dash:0,rest:0,dir:0,had:0,gave:0,aimed:0,dodged:0,booms:0,mood:'',moodT:0,brain:{}}));
  let time=0,told=0,ask=false,again=false;
  const me=()=>walk.me?walk.me():walk.who,own=()=>kids[heroes.indexOf(me())],lead=()=>walk.lead();
  const playing=()=>now.on&&!!now.r&&now.r.in(me())&&own().on,mine=c=>!!c&&!!c.body&&!!now.r&&now.r.mine(c.hero);
  const say=(what,c,more)=>emit(what,Object.assign({who:c.hero,x:c.body.x,y:c.body.y,z:c.body.z,own:c===own()&&playing()},more));
  const ons=()=>kids.filter(c=>c.on),has=c=>now.stage===0&&now.holder===c.i&&!now.air,heat=()=>clamp(now.t/fuse(now.r.dice,now.k),0,1);
  const feel=(c,mood)=>{c.mood=mood;c.moodT=0};
  const seats=[[-1.5,-.7],[1.5,-.7],[-1.5,1.1],[1.5,1.1]];
  function enter(c,k){
    Object.assign(c,{on:true,body:bodyOf(c.hero),k,dash:0,rest:0,had:0,gave:0,aimed:0,dodged:0,booms:0,mood:'',moodT:0,brain:{wait:0,a:0,v:.85,tease:0,shy:0}});
    c.seat.x=mid.x+seats[k%4][0];c.seat.z=mid.z+seats[k%4][1];c.seat.h=atan2(mid.x-c.seat.x,mid.z+.2-c.seat.z);if(c.body&&mine(c))put(walk,c.body,c.seat,floorY)
  }
  function begin(r){
    for(const c of kids){c.on=false;c.face.bare(c.body)}
    Object.assign(now,{on:true,r,key:r.key,k:0,stage:0,t:0,n:0,holder:-1,from:-1,born:0,air:null,last:null,done:false});dice.seed(r.seed+r.id);told=time;ask=again=false;my.press=false;
    let k=0;for(const h of r.order)enter(kids[heroes.indexOf(h)],k++);for(const h of r.late)enter(kids[heroes.indexOf(h)],k++);
    emit('begin',{mine:r.in(me()),x:mid.x,z:mid.z})
  }
  function join(r,h){const c=kids[heroes.indexOf(h)];if(!now.on||c.on)return;const used=ons().map(q=>q.k);let k=0;while(used.indexOf(k)>=0)k++;enter(c,k%4);say('join',c);if(r.boss())ask=true}
  function part(r,h){const c=kids[heroes.indexOf(h)];if(!c.on)return;c.on=false;c.face.bare(c.body)}
  function finish(r){now.on=false;now.key='';now.r=null;now.air=null;for(const c of kids){c.face.bare(c.body);c.on=false}emit('off',{done:r.key==='end'})}

  // ---- From hand to hand. kind 0: a touch, 1: a throw, 2: missed, back to whoever has thrown, 3: a new one from above.
  function give(n,from,to,kind,x,z){
    const a=kids[from],b=kids[to];if(!b||!b.on||!b.body)return;
    now.n=n;now.from=from;now.holder=to;now.born=0;now.last={n,from,to,kind,x,z};
    if(kind){const s=kind===1&&a&&a.body||null;now.air={t:0,T:kind===2?home:kind===3?.7:fly,kind,x0:s?s.x:x,z0:s?s.z:z,x1:kind===1?x:b.body.x,z1:kind===1?z:b.body.z,to,from,judged:false}}
    else now.air=null;
    if(kind===0){a.gave++;b.had++;feel(a,'phew');feel(b,'hot');say('pass',b,{from:a.hero})}
    else if(kind===1){a.gave++;feel(a,'throw');say('throw',a,{to:b.hero})}
    else if(kind===2){if(a&&a.body){a.dodged++;feel(a,'phew');say('miss',a,{x,z,to:b.hero})}if(b.gave>0)b.gave--}
    else say('new',b,{k:now.k,x,z})
  }
  function pass(from,to,kind,x=0,z=0){const n=now.n+(kind===3?8:1);give(n,from,to,kind,x,z);tell(PASS,n,from,to,kind,x,z)}
  // The nearest one: he must not have it back at once, except with only two of us.
  function nearest(c,far=99){let best=null,d=far;const two=ons().length<3;for(const q of ons())if(q!==c&&q.body&&(two||q.i!==now.from||now.born>1.3)){const l=gap(q.body,c.body);if(l<d){d=l;best=q}}return best}
  function toss(c){
    if(!has(c)||now.born<.3)return false;const q=nearest(c,reach);if(!q)return false;
    // It flies to where he is going to be, but only half believes it: whoever turns round gets away.
    const b=q.body,v=(b.glide||b.pace||0)*.38;pass(c.i,q.i,1,clamp(b.x+sin(b.heading)*v,field.x0,field.x1),clamp(b.z+cos(b.heading)*v,field.z0,field.z1));return true
  }
  function dash(c){if(c.rest>0||has(c)||now.key!=='run'||now.stage)return false;c.dash=.34;c.rest=1.9;feel(c,'dash');say('dash',c);tell(DASH,c.i);return true}
  function press(){const c=own();if(!playing())return;if(now.key==='ready'){feel(c,'hop');return}if(now.stage)return;if(has(c)){if(!toss(c)&&now.born>.3)say('far',c)}else dash(c)}

  // ---- What the boss decides
  const next=()=>{const l=ons().filter(c=>c.i!==now.holder),q=l.length?l[floor(now.r.dice(now.k*3+431)*l.length)]:ons()[0];if(q)pass(-1,q.i,3,mid.x,mid.z)};
  // Something new is said once more a third of a second later, for whoever has missed it.
  let known='';
  const announce=()=>{told=time;tell(STATE,now.k*4+now.stage,now.t,now.n,now.holder,now.from)};
  function decide(){
    const h=kids[now.holder],f=fuse(now.r.dice,now.k);
    if(now.stage===0){
      if(now.holder<0)next();
      else if(!h.on||!h.body){now.holder=-1;next()}
      // Never in the air, and not in hands that have only just caught it.
      else if(now.t>f&&!now.air&&(now.born>.9||now.t>f+4)){burst();announce()}
    }else if(now.t>=BOOM){
      if(now.k+1>=potatoes){now.r.next();return}
      now.k++;now.stage=0;now.t=0;next();announce()
    }
    const news=now.n+'.'+now.stage+'.'+now.k;if(news!==known){known=news;told=time-.85}
    if(ask||time-told>1.2){ask=false;announce()}
  }
  function burst(){
    const c=kids[now.holder];now.stage=1;now.t=0;now.air=null;if(!c||!c.on||!c.body)return;c.booms++;for(const q of kids)if(q.on){q.dash=0;feel(q,q===c?'boom':'laugh')}
    // The others make a half circle round him, behind him from where the lens is.
    let k=0;const room=c.body.z-1.3>field.z0-.3;for(const q of ons())if(q!==c){const s=[[-1.4,-.3],[1.4,-.3],room?[.15,-1.3]:[2.3,.1]][k++%3];q.seat.x=c.body.x+s[0];q.seat.z=max(field.z0-.3,c.body.z+s[1])}
    say('boom',c,{k:now.k})
  }

  // ---- Running
  function run(c,dt,a,v){
    // Whoever has just got rid of it runs for his life.
    const b=c.body,top=c.dash>0?leap:has(c)?quick*(now.born<.6?.55:1):plain*(c.mood==='phew'&&c.moodT<1?1.22:1);
    if(a!==null&&(c.dash<=0||c.dash>.30))face(b,a,dt,c.dash>0?40:13);pace(b,c.dash>0?leap:a===null?0:top*v,dt,c.dash>0?26:a===null?13:9);
    // From the circle round the mashed one he may still stand outside: he runs in, he does not jump in.
    box.x0=min(field.x0,b.x);box.x1=max(field.x1,b.x);box.z0=min(field.z0,b.z);box.z1=max(field.z1,b.z);step(b,box,dt);apart(b,ons().filter(q=>q!==c).map(q=>q.body),.42,box)
  }
  // Which way is the most air? Seen from him who has it.
  function away(b,h){let best=0,cost=-99;for(let k=0;k<12;k++){const a=k*PI/6,x=clamp(b.x+sin(a)*1.6,field.x0,field.x1),z=clamp(b.z+cos(a)*1.6,field.z0,field.z1),s=hypot(x-h.x,z-h.z)+.55*hypot(x-b.x,z-b.z)-.10*hypot(x-mid.x,z-mid.z)-.25*abs(turn(b.heading,a));if(s>cost){cost=s;best=a}}return best}
  function think(c,dt){
    const q=c.brain,b=c.body;q.wait-=dt;q.tease-=dt;
    if(has(c)){
      const to=nearest(c);if(!to){run(c,dt,null,0);return}
      if(now.born<dt*1.5){q.aim=1.0+1.7*dice.next();q.v=.82+.12*dice.next()}
      if(now.born>q.aim&&gap(to.body,b)<2.9){q.aim=now.born+1.5;if(toss(c))return}
      run(c,dt,atan2(to.body.x-b.x,to.body.z-b.z),q.v);return
    }
    const h=kids[now.holder],a=now.air;
    // One flies at him: sometimes he sees it.
    if(a&&a.kind===1&&a.to===c.i&&a.t<dt*1.5&&dice.next()<.32)q.dodge=.16;
    if(q.dodge>0&&(q.dodge-=dt)<=0&&now.air){q.a=b.heading+(dice.next()<.5?1.7:-1.7);if(c.rest<=0){b.heading=q.a;dash(c)}}
    if(!h||!h.body){run(c,dt,null,0);return}
    const d=gap(h.body,b);
    // Now and then somebody stands there, sticks out his tongue and forgets to run.
    if(q.tease>0){run(c,dt,null,0);face(b,atan2(h.body.x-b.x,h.body.z-b.z),dt);if(d<1.3)q.tease=0;return}
    if(q.wait<=0){q.wait=.22+.25*dice.next();q.a=d<3.4?away(b,h.body)+(dice.next()-.5)*.7:atan2(mid.x-b.x+(dice.next()-.5)*6,mid.z-b.z+(dice.next()-.5)*4);q.v=d<3.4?.72+.16*dice.next():.35;if(d>2.6&&dice.next()<.10){q.tease=1.1;feel(c,'tease')}}
    run(c,dt,q.a,q.v)
  }
  function drive(c,dt,push,input){
    const b=c.body,player=c===own()&&now.r.in(me());
    if(now.key==='best'||now.key==='ready'){pace(b,0,dt,14);face(b,c.seat.h,dt);if(gap(b,c.seat)>.9)put(walk,b,c.seat,floorY);return}
    if(now.stage===1){
      const h=kids[now.holder];if(c===h){pace(b,0,dt,18);if(now.t<.7||now.t>3)face(b,0,dt,12);else b.heading+=dt*7.2*(now.t<1.85?1:-1);return}
      if(now.t<.45)pace(b,0,dt,12);else if(runTo(b,c.seat,3.6,dt)&&h&&h.body)face(b,clamp(atan2(h.body.x-b.x,h.body.z-b.z),-1.15,1.15),dt);return
    }
    if(player){const on=push>.12&&input;run(c,dt,on?atan2(input.x,input.z):null,min(1,push))}else think(c,dt);
    // A touch is enough.
    if(has(c)&&now.born>.85){const q=nearest(c,.64);if(q)pass(c.i,q.i,0)}
  }
  // It comes down. Only the screen that leads him for whom it is knows where he really is.
  function flight(dt){
    const a=now.air,c=kids[a.to];a.t+=dt;if(!c.on||!c.body){now.air=null;return}
    if(a.kind!==1){a.x1=c.body.x;a.z1=c.body.z}
    if(a.t<a.T)return;now.air=null;now.born=0;
    if(a.kind===1&&mine(c)&&hypot(c.body.x-a.x1,c.body.z-a.z1)>.8&&kids[a.from]&&kids[a.from].on){if(c===own()&&playing())say('dodged',c);pass(c.i,a.from,2,a.x1,a.z1);return}
    c.had++;feel(c,'hot');
    if(a.kind===1){const f=kids[a.from];if(f&&f.on&&f.body){f.aimed++;say('hit',c,{from:f.hero});if(f===own()&&playing()&&f.aimed===8)emit('medal',{id:'potatoAim'})}}else say('caught',c,{back:a.kind===2})
  }
  function wear(c,dt){
    const b=c.body,f=c.face.begin(),girl=c.i===0,t=c.moodT,k=c.i,hot=has(c)&&now.key==='run';let on=.35,rate=13;const x=c.face.fx;x.white=x.snow=x.spray=x.dizzy=0;
    const giggle=v=>{f.laugh=girl?v:0;f.shut=.55*v;if(!girl){f.mouth=.55*v*(.6+.4*sin(time*17+k));f.tongue=.5*v}f.squash=.2*v*max(0,sin(time*14+k))},up=(v,y=1.2)=>{f.right=f.left=v;f.rx=-.2;f.lx=.2;f.ry=f.ly=y;f.rz=f.lz=.1;f.flat=1};
    if(now.key==='ready'){giggle(.6);f.wag=1;f.hx=-.25*max(0,sin(time*2+k));on=1;if(c.mood==='hop'&&t<.4)f.squash=.8*sin(PI*t/.4)}
    else if(now.key==='best'){
      // Everybody balances a potato on his head, and bows for it.
      // It rocks more and more, eyes up at it, breath held; he ducks, up it flies, and then they laugh.
      const r=now.r.t,calm=1-smooth((r-2.55)/.12),sway=(.07+.11*smooth(r/2.3))*sin(2.3*r+.5*r*r+k*1.7);
      f.hz=sway*(.35+.65*calm);f.hy=.12*sin(1.3*r+k)*calm;f.hx=-.17*calm;f.wide=.8*calm;f.puff=.7*calm;f.lean=-.5*sway*calm;f.tongue=girl?0:.55*calm;f.squash=.55*hold(r,2.38,2.62,.1)+.4*hold(r,0,.2,.05);if(girl){f.right=f.left=1;f.rx=-.44;f.lx=.44;f.ry=.93+.05*sin(time*2.3);f.ly=.93-.05*sin(time*2.3);f.rz=f.lz=.03;f.flat=1}else f.sit=1;if(r>2.7){const q=f.squash;giggle(1);f.squash=max(q,f.squash);if(girl)up(1)}on=1
    }else if(now.stage===1&&c.i===now.holder){
      const u=now.t,d=smooth((u-.7)/.2)*(1-smooth((u-3)/.2)),beat=sin(u*13);on=1;rate=20;
      f.wide=1-smooth((u-.6)/.2);f.squash=.9*hold(u,0,.3,.06)+.35*d*max(0,beat);f.shut=u<.12?1:.5*d;f.laugh=girl?d:0;f.tongue=d*(.6+.4*sin(u*9));f.mouth=girl?0:.7*d;
      if(girl){f.right=f.left=max(d,hold(u,0,.7,.08));f.rx=-.25-.12*beat*d;f.lx=.25-.12*beat*d;f.ry=d?1.12+.14*beat*d:.80;f.ly=d?1.12-.14*beat*d:.80;f.rz=f.lz=.12;f.flat=1;f.lean=.35*beat*d}
      else{f.rear=d;f.hands=d;f.hh=(k===1?.60:.44)+.05*beat;f.hd=.2;f.hz=.3*beat*d}
      x.spray=u>3.05&&u<3.6?1:0;if(x.spray){f.twist=girl?0:1;f.hy=.6*sin(u*34);f.shut=1}
    }else if(now.stage===1){giggle(1);on=now.t>.25?1:.5;f.wag=1;if(girl){const c1=.5+.5*sin(time*14);f.right=f.left=1;f.rx=-.03-.07*c1;f.lx=.03+.07*c1;f.ry=f.ly=.92;f.rz=f.lz=.25}else f.rear=.5*max(0,sin(time*3+k))}
    else if(hot){
      // From one hand into the other, «уй-уй-уй!»; the animals toss it up with their noses.
      const h=heat(),w=sin(now.jig);on=1;f.mouth=.5+.3*w;f.wide=.5+.5*h;f.puff=.5*h;
      if(girl){f.right=f.left=1;f.rx=-.15;f.lx=.15;f.ry=.84+.06*w;f.ly=.84-.06*w;f.rz=f.lz=.30;f.hx=.12}else{f.hx=-.55-.18*w;f.neck=.3}
    }else if(c.mood==='phew'&&t<.7){giggle(1);on=1-smooth((t-.5)/.2);if(girl)up(1,1.1)}
    else if(c.mood==='throw'&&t<.35){f.right=girl?1:0;f.rx=-.1;f.ry=1.2;f.rz=.3;f.hx=girl?0:-.6*(1-t/.35);on=1}
    else if(c.mood==='tease'&&t<1.1){f.tongue=1;f.mouth=.4;f.hz=.3*sin(time*9);on=1;if(girl){f.right=f.left=1;f.rx=-.17;f.lx=.17;f.ry=f.ly=1.13;f.rz=f.lz=.02;f.flat=1}}
    else if(c.dash>0){f.whee=1;on=1}
    else{const h=kids[now.holder],d=h&&h.body&&h!==c?gap(h.body,b):9,s=smooth((2.8-d)/1.6);f.whee=.7*s;f.mouth=girl?0:.5*s;f.laugh=girl?.7*s:0;f.wide=.4*s;on=max(.35,s);if(girl&&b.pace>1&&s>.5)up(s,1.12+.05*sin(time*15))}
    c.face.wear(b,on,dt,rate)
  }
  function tick(dt,push=0,input=null){
    if(!(dt>0))return;time+=dt;const r=now.r;if(!now.on)return;
    if(rounds.now()!==r){finish({key:'off'});return}
    now.key=r.key;
    // How far it has hopped from hand to hand. Added up, because the time since the game was opened times a speed that
    // grows leaps ahead, the farther the longer the page is open: the hands shook with it.
    if(r.key==='run'&&!now.stage)now.jig+=dt*(11+7*heat());
    for(const c of kids)if(c.on){c.body=bodyOf(c.hero);if(!c.body){c.on=false;continue}c.moodT+=dt;c.dash=max(0,c.dash-dt);c.rest=max(0,c.rest-dt)}
    if(r.key==='run'){
      now.t+=dt;if(!now.air)now.born+=dt;else flight(dt);
      if(r.boss()){decide();if(r.key!=='run')return}
      if(again){again=false;const l=now.last;if(l)tell(PASS,l.n,l.from,l.to,l.kind,l.x,l.z)}
    }
    for(const c of kids)if(c.on){if(mine(c))drive(c,dt,push,input);wear(c,dt)}
  }
  function praise(r){
    now.air=null;now.done=true;const l=ons();if(r.boss())r.share(judge(l,tests,6));
    l.forEach((c,k)=>{c.seat.x=mid.x+(k-(l.length-1)/2)*1.05;c.seat.z=mid.z+.2;c.seat.h=0;if(mine(c)&&c.body){put(walk,c.body,c.seat,floorY);tell(COUNT,c.i,c.had,c.gave,c.dodged,c.booms)}});
    const c=own();if(playing()&&!c.booms&&c.had>2&&now.k===potatoes-1)emit('medal',{id:'potatoCool'});emit('best',{x:mid.x,z:mid.z})
  }
  const words=[null,['Ни капельки пюре','potato-cool'],['Лучший танец в пюре','potato-dance'],['Мастер увернуться','potato-dash'],['Меткая картошка','potato-throw'],['','potato'],['Самый горячий игрок','potato']];
  const tests=[[2,c=>c.booms],[1,c=>c.booms?0:c.had],[3,c=>c.dodged],[4,c=>c.gave]];
  const awards=r=>heroes.filter(h=>r.in(h)).map(h=>{const c=kids[heroes.indexOf(h)],w=words[verdict(r.extra||judge(ons(),tests,6),c.i)]||words[6];return {hero:h,title:w[0],icon:w[1]}});
  function label(){
    const c=kids[now.holder];if(now.key==='ready')return 'Получил — отдай!';if(now.key==='best')return 'Всем по картошке!';
    if(!c||!c.on)return 'Лови!';if(now.stage)return c===own()?'БАБАХ! Вся в пюре!'.replace('Вся',c.i<2?'Вся':'Весь'):'БАБАХ! '+names[c.hero]+' в пюре!';
    if(now.air&&now.air.kind===1)return c===own()&&playing()?'Летит в тебя! Отскочи!':'Летит!';
    return c===own()&&playing()?'Горячо! Отдай!':'Убегай!'
  }
  function hear(from,kind,...v){
    const r=now.r;if(!now.on||!r)return;
    if(kind===STATE){
      if(r.boss()||now.key==='best')return;const [code,t,n,holder,was]=v,k=floor(code/4),stage=code%4;
      if(k<now.k||k===now.k&&stage<now.stage)return;
      if(k>now.k){now.k=k;now.stage=0;now.air=null;now.n=-1}
      if(n>now.n){now.n=n;now.holder=holder;now.from=was;now.air=null;now.born=0;now.last=null}
      // I know of a later hand than he: he has missed my word.
      else if(n<now.n&&!stage&&now.last&&(now.last.from<0||mine(kids[now.last.from])))again=true;
      if(stage&&!now.stage){now.n=n;now.holder=holder;burst();now.t=t}else if(abs(t-now.t)>.4)now.t=t;
      return
    }
    if(kind===PASS){const [n,a,b,how,x,z]=v;if(n<=now.n||now.stage&&how!==3||now.key!=='run'&&now.key!=='ready')return;if(how===3&&now.stage){now.stage=0;now.k=min(potatoes-1,now.k+1);now.t=0}give(n,a,b,how,x,z);return}
    const c=kids[v[0]];if(!c||!c.on||!c.body||mine(c))return;
    if(kind===DASH){c.dash=.34;feel(c,'dash');say('dash',c)}else if(kind===COUNT){c.had=v[1];c.gave=v[2];c.dodged=v[3];c.booms=v[4]}
  }
  // ---- The lens: before them, a little above, it never turns.
  const lens={id:'potato',x:0,z:0,yaw:0,far:4.6,y:.55,high:4.1,free:false,own:true,sky:true},boom={id:'potato-boom',x:0,z:0,yaw:0,far:2.9,y:.75,high:1.5,free:false,own:true,sky:true},feast={id:'potato-best',x:mid.x,z:mid.z,yaw:0,far:3.9,y:.7,high:1.5,free:false,own:true,sky:true};
  function view(aspect=1.33){
    if(!playing())return null;const tall=aspect<=1;
    if(now.key==='best'){// As near as so many of them allow, and nearer all the time.
      const n=ons().length;feast.far=(tall?.8+1.02*n:2.0+.42*n)-.12*now.r.t;feast.high=1.18+.08*n;return feast}
    const h=kids[now.holder];
    if(now.key==='run'&&now.stage===1&&h&&h.body&&now.t>.05){boom.id='potato-boom'+now.k;boom.x=h.body.x;boom.z=h.body.z;boom.y=h.i?.55:.78;boom.high=h.i?1.15:1.35;boom.far=(tall?3.5:2.7)-.14*min(now.t,2.6);return boom}
    const b=own().body;lens.id='potato'+(now.key==='run'?now.k:0);
    // Held upright the phone looks along the court. Whoever has it is always in the picture as well.
    const q=h&&h.on&&h.body?h.body:b;
    if(tall){lens.yaw=PI/2;lens.x=clamp(b.x*.6+q.x*.4+.5,field.x0+2.0,field.x1-2.4);lens.z=mid.z+(b.z-mid.z)*.6;lens.far=4.4;lens.high=4.9}
    else{
      // Both of them, and neither under the stick: the farther apart, the farther away is the lens.
      const wide=max(0,abs(b.x-q.x)-2.2);lens.yaw=0;lens.x=(b.x*.55+q.x*.45)-.3;lens.z=mid.z+.35+((b.z+q.z)/2-mid.z)*.45;const low=1-.24*clamp((aspect-1.45)/.6,0,1);lens.far=(4.5+.16*wide)*low;lens.high=(4.1+.28*wide)*low
    }
    return lens
  }
  const at={x:stop.x,z:stop.z},call={id:'potato-go',label:'Горячая картошка!',icon:'potato',at,range:1.7,bias:-.4,tap:()=>rounds.start('potato')};
  const cast={id:'potato-throw',label:'Кидай!',icon:'potato-throw',at,hop:0,now:true,tap:press},skip={id:'potato-dash',label:'Отскочи!',icon:'potato-dash',at,hop:0,now:true,tap:press};
  return {now,kids,heat,holds:has,aim:()=>playing()&&now.key==='run'&&has(own())?nearest(own(),reach):null,press,mine:()=>playing()?own():null,
    round:{title:'Горячая картошка',short:'Картошка',icon:'potato',words:'Получил — скорее отдай другому!',phases:[['ready',READY,true],['run',RUN,true],['best',BEST,true]],min:2,max:4,bots:true,late:true,pranks:false,
      call:()=>fetchCat(walk),begin,phase(r,name){now.key=name;if(name==='run'){now.t=0;told=-9;emit('go',{x:mid.x,z:mid.z,mine:r.in(me())})}else if(name==='best')praise(r)},join,part,end:finish,awards,label},
    offers(a){return !now.on&&gap(a,at)<call.range&&!rounds.why('potato')?[call]:none},
    prompt(){if(!playing()||now.key==='best'||now.stage||now.key==='ready'||now.holder<0||now.air&&now.air.kind===3)return null;const c=own(),q=has(c)?cast:skip;if(q===skip&&c.rest>0)return null;q.at=lead();return q},
    busy:playing,has:b=>now.on&&kids.some(c=>c.on&&c.body===b),loose:()=>now.on,still:playing,steady:playing,nameless:()=>now.on&&(now.key==='best'||now.stage===1),
    tick,hear,view,greet(){ask=true},jump(){if(!playing())return false;press();return true},tap:()=>playing(),
    release(){if(!now.on)for(const c of kids)if(!c.on)c.face.bare(c.body)},clock:()=>time}
}
