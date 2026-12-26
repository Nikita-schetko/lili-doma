import {floorY} from '../layout.js';
import {posts,count,wells,beside,row,stance} from './marks-posts.js';
import {heroes,names,gap,smooth,hold,dicer,put,pace,mask,judge,verdict,clamp,turn,PI} from './party-kit.js';

// Whose lamp post is it? Lili lifts a leg, a cat trembles with his tail up, the girl ties a bow: a flag with his face
// stays there. One may do it anywhere on a walk, and a friend led by the game comes, sniffs at it and answers.
// «Чей двор?» is the round for everybody: ninety seconds, fourteen posts, the most flags get the crown. Four marks and one
// has to drink (the girl takes ribbons from the basket). A fresh mark holds for three seconds. Whoever is barked at in the
// middle of it jumps and has to begin anew. Now and then a post shines like gold: it gives its two neighbours as well.
//
// Whoever owns the body says what he begins (`ACT`) and that it is done (`MARK`); the later one counts, by the clock of the
// round. The boss repeats all fourteen every 1.2 s (`STATE`): whoever knows better says so again. No polygons, no page and
// no sounds in here, see marks-parts.js. The places are in marks-posts.js.
const {sin,cos,min,max,abs,hypot,atan2,floor,pow}=Math,none=[];
export const READY=2.8,RUN=90,BEST=5.2,most=4,fresh=3,HIT=.86;
export const lasts={mark:1.42,empty:1.35,drink:.44,hic:.85,fright:.95};
// The words for the others. New ones go to the end, of the acts too.
const ACT=1,MARK=2,STATE=3,BOO=4,ALL=5,acts=['mark','empty','drink','hic','fright'];
export const marksMedals=[
  {id:'marksMine',name:'Весь двор мой',hint:'Собери в игре «Чей двор?» восемь флажков или больше!',icon:'marks-crown'},
  {id:'marksBoo',name:'Гав под руку',hint:'За одну игру два раза спугни того, кто ставит метку!',icon:'marks-boo'},
  {id:'marksGold',name:'Золотой нюх',hint:'За одну игру пометь два золотых столба!',icon:'marks-gold'}];
// When a post shines and which one: thrown by the dice of the round, the same on every screen.
export const shine=(dice,t)=>{const k=floor((t-9)/15);if(t<9||t-9-k*15>11||k>4)return null;return {k,p:floor(dice(k*7+611)*count)}};

export function makeMarks({walk,nav,rounds,random=Math.random,bodyOf,taken=()=>false,emit=()=>{},tell=()=>{}}){
  const now={on:false,key:'',r:null,flags:posts.map(()=>({i:-1,n:0,at:-9})),gold:-1,spent:{},winner:-1},dice=dicer(),kit=walk.kit,my={gulp:false,ask:-9,dry:-9,since:0,boos:0,golds:0};
  const kids=heroes.map((hero,i)=>({i,hero,on:false,body:null,face:mask('marks'),act:'',t:0,post:-1,from:{x:0,z:0,h:0},to:null,did:false,water:most,mood:'',moodT:9,hoarse:0,marks:0,stole:0,boos:0,gulps:0,golds:0,seat:{x:0,z:0,h:0},brain:{}}));
  let time=0,told=0,later=[],todo=null,greeted=false,answer=null,calm=0;
  const me=()=>walk.me?walk.me():walk.who,own=()=>kids[heroes.indexOf(me())],lead=()=>walk.lead();
  const playing=()=>now.on&&!!now.r&&now.r.in(me())&&own().on,running=()=>now.on&&now.key==='run';
  const mine=c=>!walk.away||!walk.away(bodyOf(c.hero)),bot=c=>c.on&&c!==own()&&mine(c);
  const about=()=>[walk.girl,walk.dog,walk.tom&&walk.tom.out?walk.cat:null,walk.mate&&walk.mate.out?walk.mate:null].filter(Boolean);
  const say=(what,c,more)=>emit(what,Object.assign({who:c.hero,x:c.body.x,y:c.body.y,z:c.body.z,own:c===own(),game:now.on},more));
  const tellTwice=(...v)=>{tell(...v);later.push({at:time+.5,v})};
  const feel=(c,mood)=>{c.mood=mood;c.moodT=0},score=i=>{let n=0;for(let p=0;p<count;p++)if(now.flags[p].i===i)n++;return n};
  const clock=()=>now.r?floor(now.r.t*20)+1:0,locked=(p,i)=>{const f=now.flags[p];return f.i>=0&&f.i!==i&&time-f.at<fresh};

  // ---- Flags
  function flag(p,i,n,quiet){
    const f=now.flags[p],was=f.i;if(!f)return;if(was===i){f.n=max(f.n,n);return}
    f.i=i;f.n=n;f.at=quiet?-9:time;f.met=null;if(!quiet)emit('flag',{p,who:heroes[i]||'',was:heroes[was]||'',x:posts[p].x,z:posts[p].z,own:kids[i]===own(),lost:playing()&&kids[was]===own(),game:now.on})
  }
  const pack=(from,n)=>{let v=0;for(let k=0;k<n;k++)v+=(now.flags[from+k]?now.flags[from+k].i+1:0)*pow(5,k);return v},digit=(v,k)=>floor(v/pow(5,k))%5-1;
  function land(c){
    const p=c.post,f=now.flags[p],was=f.i,gold=running()&&p===now.gold;c.did=true;
    if(running()&&c.on){if(locked(p,c.i))return;c.water=max(0,c.water-1)}
    flag(p,c.i,clock());tellTwice(MARK,p,c.i,clock(),+gold);score1(c,was);
    if(gold){
      c.golds++;now.spent[shine(now.r.dice,now.r.t)?shine(now.r.dice,now.r.t).k:-1]=true;now.gold=-1;say('gold',c,{x:posts[p].x,z:posts[p].z});if(c===own()&&++my.golds===2)emit('medal',{id:'marksGold'});
      posts.slice(0,count).map((q,k)=>({k,d:gap(q,posts[p])})).filter(q=>q.k!==p&&now.flags[q.k].i!==c.i).sort((a,b)=>a.d-b.d).slice(0,2).forEach(q=>{flag(q.k,c.i,clock());tellTwice(MARK,q.k,c.i,clock(),0)})
    }
    if(!now.on&&c===own()){my.ask=time;if(calm<=0)reply(p)}
  }
  function score1(c,was){if(now.on){c.marks++;if(was>=0&&was!==c.i)c.stole++}}

  // ---- What somebody does. The same film on every screen, whoever owns him moves him as well.
  function begin(c,what,p=-1,heard){
    c.body=bodyOf(c.hero);if(!c.body)return;c.act=what;c.t=0;c.post=p;c.did=false;c.to=null;const b=c.body;
    if(!heard){
      const at=what==='mark'||what==='empty'?posts[p]:what==='drink'?wells[p]:null;c.from.x=b.x;c.from.z=b.z;c.from.h=b.heading;
      if(at){const l=c===own()?walk.lens:null,eye=l&&what!=='drink'?atan2(l.x-at.x,l.z-at.z):null,to=eye===null?b.heading:eye;c.to=what==='drink'?bowl(at,b,c.hero):stance(nav,at,b,c.hero,to,about(),eye)}
      c.side=c.to&&c.to.s||1;b.way=[];b.goal=null;tell(ACT,c.i,acts.indexOf(what),p,c.side)
    }
    if(what==='empty'&&c===own())my.dry=time;say(what,c,{water:c.water})
  }
  function bowl(q,b,hero){const w=hero==='girl'?beside:0,a=atan2(b.x-q.x-w,b.z-q.z),d=hero==='girl'?.46:hero==='dog'?.47:.36;return {x:q.x+w+sin(a)*d,z:q.z+cos(a)*d,h:a+PI}}
  const free=c=>!c.act&&!!(c.body=bodyOf(c.hero))&&!c.body.air&&c.body.y<floorY+.2;
  function lift(c,p){if(!free(c)||p<0||locked(p,c.i)&&now.on||now.flags[p].i===c.i)return false;begin(c,c.on&&running()&&c.water<=0?'empty':'mark',p);return true}
  function sip(c,k){if(!free(c)&&c.act!=='drink')return false;begin(c,c.water>=most?'hic':'drink',k);return true}
  function end(c){c.act='';c.post=-1;c.to=null;if(c.body&&mine(c)){c.body.y=c.body.floor=floorY;c.body.pace=c.body.speed=0}}
  // Somebody barks right beside him. Who owns the frightened one says whether it was in time.
  function boo(c){
    if(!running()||c.hoarse>0)return false;c.hoarse=1.1;let hit=false;
    for(const q of kids)if(q!==c&&q.on&&q.body&&c.body&&q.act==='mark'&&q.t<HIT&&gap(q.body,c.body)<2.7){hit=true;if(mine(q))startle(q,c);else tell(BOO,q.i,c.i)}
    say('boo',c,{hit});return hit
  }
  function startle(c,by){if(c.act!=='mark'||c.did)return;if(by){by.boos++;feel(by,'laugh');if(by===own()&&++my.boos===2)emit('medal',{id:'marksBoo'})}begin(c,'fright',by?by.i:-1);if(c.brain)c.brain.wait=1.2}

  function film(c,dt){
    const b=c.body=bodyOf(c.hero);if(!b){c.act='';return}
    const T=lasts[c.act];c.t+=dt;const t=c.t;
    if(mine(c)){
      if(c.to){
        // Round the post, not through it.
        const q=c.act==='drink'?wells[c.post]:posts[c.post],u=smooth(t/.32),a=atan2(c.from.x-q.x,c.from.z-q.z),e=a+turn(a,atan2(c.to.x-q.x,c.to.z-q.z))*u,d=gap(c.from,q),l=d+(gap(c.to,q)-d)*u;
        b.x=q.x+sin(e)*l;b.z=q.z+cos(e)*l;b.heading=c.from.h+turn(c.from.h,c.to.h)*u;b.pace=t<.32?min(2.6,gap(c.from,c.to)/.32):0;b.speed=b.pace/2.42;b.way=[];b.goal=null
      }
      else b.pace=b.speed=0;
      if(c.act==='fright')b.y=floorY+.38*max(0,sin(PI*clamp(t/.42,0,1)));else if(c.act==='hic')b.y=floorY+.10*max(0,sin(PI*clamp((t-.3)/.22,0,1)))
      if(c.act==='mark'&&!c.did&&t>=HIT)land(c);
      if(c.act==='drink'&&!c.did&&t>=.2){c.did=true;c.water=min(most,c.water+1);c.gulps++}
      if(c.act==='hic'&&!c.did){c.did=true;c.gulps++}
    }else if(!c.did&&(c.act==='drink'||c.act==='hic')){c.did=true;c.gulps++;c.water=min(most,c.water+1)}
    if(t<T)return;
    const was=c.act,p=c.post;end(c);if(was==='mark')feel(c,'proud');
    if(was==='drink'&&c===own()&&my.gulp&&playing())sip(c,p)
  }

  // ---- The round
  function enter(c,k){Object.assign(c,{on:true,body:bodyOf(c.hero),act:'',t:0,water:most,mood:'',moodT:9,hoarse:0,marks:0,stole:0,boos:0,gulps:0,golds:0,brain:{wait:.3+.5*k,goal:null}})}
  // In a row, whoever has won in the middle and a step ahead.
  function line(l,ahead){const n=l.length;l.forEach((c,k)=>{const x=ahead?[0,-1,1,2][k]*(n>3?.92:1.05)-(n===2?-.5:n===4?.46:0):(k-(n-1)/2)*1.0;c.seat.x=row.x+x;c.seat.z=row.z+(ahead&&!k?.45:0);c.seat.h=0;if(c.body&&mine(c))put(walk,c.body,c.seat,floorY)})}
  function start(r){
    for(const c of kids){c.on=false;c.act='';c.face.bare(c.body)}
    Object.assign(now,{on:true,r,key:r.key,gold:-1,spent:{},winner:-1});dice.seed(r.seed+r.id*3);later=[];answer=null;my.gulp=false;my.boos=my.golds=0;my.since=0;told=time;
    for(let p=0;p<count;p++)now.flags[p]={i:-1,n:0,at:-9};
    let k=0;for(const h of r.order)enter(kids[heroes.indexOf(h)],k++);for(const h of r.late)enter(kids[heroes.indexOf(h)],k++);
    if(r.key==='ready')line(kids.filter(c=>c.on));emit('begin',{mine:r.in(me()),x:row.x,z:row.z})
  }
  function join(r,h){const c=kids[heroes.indexOf(h)];if(!now.on||c.on)return;enter(c,1);if(c.body)say('join',c)}
  function part(r,h){const c=kids[heroes.indexOf(h)];if(!c.on)return;c.on=false;end(c);c.face.bare(c.body)}
  function finish(){now.on=false;now.key='';now.r=null;now.gold=-1;my.gulp=false;later=[];for(const c of kids){if(c.on||c.act)end(c);c.on=false;c.face.bare(c.body)}my.ask=-9;emit('off',{})}
  const tests=[[1,c=>c.i===now.winner?1:0],[4,c=>c.stole>2?c.stole:0],[3,c=>c.boos*2],[2,c=>c.gulps>8?c.gulps:0],[5,c=>c.marks]];
  function praise(r){
    const l=kids.filter(c=>c.on);let best=null;for(const c of l)if(!best||score(c.i)>score(best.i)||score(c.i)===score(best.i)&&c.marks>best.marks)best=c;now.winner=best&&score(best.i)?best.i:-1;now.gold=-1;
    for(const c of l){if(c.act)end(c);feel(c,'')}
    if(r.boss())r.share(judge(l,tests,6));const w=kids[now.winner];line((w?[w]:none).concat(l.filter(c=>c!==w)),true);
    if(playing()&&score(own().i)>=8)emit('medal',{id:'marksMine'});if(w&&w.body)say('best',w,{n:score(w.i)})
  }
  const words=[null,['Хозяин двора','marks-crown'],['Главный водохлёб','marks-drink'],['Гав под руку','marks-boo'],['Чужое перекрасил','marks-go'],['Быстрые лапки','marks'],['Нюхач двора','marks']];
  const awards=r=>heroes.filter(h=>r.in(h)).map(h=>{
    const c=kids[heroes.indexOf(h)],k=verdict(r.extra||judge(kids.filter(q=>q.on),tests,6),c.i),w=words[k]||words[6],n=score(c.i),t=k===1&&c.i<2?'Хозяйка двора':h==='girl'&&k!==1?['','','Полная корзинка','Ку-ку под руку','Чужое перевязала','Быстрые бантики','Бантик на память'][k]||w[0]:k===4&&c.i===1?'Чужое перекрасила':w[0];
    return {hero:h,title:t+': '+n,icon:h==='girl'&&k!==1&&k!==3?'marks-bow':w[1]}});
  function label(){
    if(now.key==='ready')return 'Чьих флажков больше — тот хозяин!';const w=kids[now.winner];if(now.key==='best')return w?(w===own()?'Двор твой!':'Двор теперь: '+names[w.hero]+'!'):'Ничья!';
    if(playing()&&own().water<=0)return me()==='girl'?'Бантики кончились! Беги к корзинке!':'Пусто! Беги пить!';if(now.gold>=0)return 'Золотой столб! Кто первый?';
    let a=null,b=0;for(const c of kids)if(c.on){const n=score(c.i);if(n>b){b=n;a=c}}return a?a===own()?'Впереди ты! Флажков: '+b:'Впереди: '+names[a.hero]+', '+b:'Ставь свои флажки!'
  }

  // ---- What friends led by the game do. They are fair: whoever plays gets a chance, however slow he is.
  // Somebody stands on that very spot: near enough.
  const there=(b,at,v,dt,q)=>{q.near=gap(b,at)<.75?(q.near||0)+dt:0;if(!kit.go(b,at,v,dt,.16)&&q.near<.9)return false;q.near=0;return true};
  const lively=()=>{let n=-1;for(const c of kids)if(c.on&&now.r.live(c.hero))n=max(n,score(c.i));return n};
  function choose(c){
    const q=c.brain,b=c.body;q.goal=null;
    if(c.water<=0||c.water<2&&dice.next()<.5){let w=0;wells.forEach((v,i)=>{if(gap(v,b)<gap(wells[w],b))w=i});q.goal={well:w,at:bowl(wells[w],b,c.hero)};q.fill=2+floor(dice.next()*3);return}
    let best=-1,cost=1e9;
    for(let p=0;p<count;p++){
      const f=now.flags[p];if(f.i===c.i)continue;const d=gap(posts[p],b);if(locked(p,c.i)&&d<5)continue;
      const n=d+dice.next()*5+(f.i<0?0:1)+(kids.some(k=>k!==c&&k.on&&k.brain.goal&&k.brain.goal.post===p)?5:0)-(p===now.gold?6:0);if(n<cost){cost=n;best=p}
    }
    if(best>=0){const at=stance(nav,posts[best],b,c.hero,b.heading,about());if(at)q.goal={post:best,at}}
  }
  function think(c,dt){
    const q=c.brain,b=c.body,ease=clamp(.5+(lively()-score(c.i))*.13,.25,1);c.hoarse=max(0,c.hoarse-dt);
    if(c.act)return;
    // Now and then he creeps up and barks. Not in the first half minute, and not again soon.
    if(now.r.t>25&&c.hero!=='girl'&&c.hoarse<=0)for(const k of kids)if(k!==c&&k.on&&k.act==='mark'&&k.t<.3&&k.body&&gap(k.body,b)<2.5){if(dice.next()<.5){boo(c);emit('cry',{who:c.hero});c.hoarse=16}else c.hoarse=1}
    if((q.wait-=dt)>0){kit.rest(b,dt);return}
    if(!q.goal){choose(c);if(!q.goal){q.wait=.8;return}q.t=0}
    const g=q.goal;if(g.post!==undefined&&(now.flags[g.post].i===c.i||locked(g.post,c.i)&&gap(b,g.at)<1)){q.goal=null;q.wait=.3;return}
    if((q.t+=dt)>14){q.goal=null;return}
    if(!there(b,g.at,1.75+.75*ease,dt,q))return;
    if(gap(b,g.at)>1.1){q.goal=null;q.wait=.4;return}
    if(g.post!==undefined){lift(c,g.post);q.goal=null;q.wait=.25+1.1*(1-ease)}
    else if(q.fill>0&&c.water<most){q.fill--;sip(c,g.well);q.wait=.05}else{q.goal=null;q.wait=.3}
  }

  // ---- On a walk: a friend comes, sniffs, is offended, and does it better.
  function reply(p){
    const list=['dog','cat','girl'].map(h=>kids[heroes.indexOf(h==='cat'?walk.skin||'cat':h)]).filter(c=>{const b=bodyOf(c.hero);return c!==own()&&b&&walk.alone&&walk.alone(b)&&!taken(b)&&gap(b,posts[p])<14&&!(walk.due&&walk.due(b))});
    if(!list.length)return;const c=list[floor(random()*list.length)%list.length];c.body=bodyOf(c.hero);answer={c,p,t:0,go:false,at:null,sniff:0};calm=14
  }
  function answering(dt){
    const a=answer,c=a.c,b=c.body=bodyOf(c.hero);a.t+=dt;
    if(!b||now.on||rounds.now()||a.t>12||now.flags[a.p].i===c.i||!walk.alone(b)||walk.given&&walk.given(b)){answer=null;c.face.bare(b);return}
    if(c.act||a.t<2.2)return;a.go=true;if(!a.at)a.at=stance(nav,posts[a.p],b,c.hero,b.heading,about());if(!a.at){answer=null;return}
    if(!a.sniff){if(!there(b,a.at,2.3,dt,a))return;a.sniff=1e-4;feel(c,'sniff');say('sniff',c);return}
    kit.rest(b,dt);if((a.sniff+=dt)>1.15){answer=null;if(gap(b,a.at)<1)lift(c,a.p)}
  }

  // ---- A neighbour's dog passes by a flag before the house: he stops, reads it with his nose and answers. Every screen walks
  // the neighbours by itself, so nothing is told.
  let round_=0;
  function passing(dt){
    if((round_-=dt)>0)return;round_=.5;const g=walk.guests;if(!g||!g.dogs||!g.kit||g.playing&&g.playing()||walk.busy&&walk.busy())return;
    for(const d of g.dogs)if(!d.act&&!d.hold&&!d.chum&&!d.sleep&&!d.mind&&!d.shy)for(let p=count;p<posts.length;p++){
      const f=now.flags[p];if(f.i<0||time-f.at<2.5||f.met&&f.met[d.id]||gap(d,posts[p])>2.8)continue;
      (f.met||(f.met={}))[d.id]=true;d.act=reads(d,p,g.kit);return
    }
  }
  function* reads(d,p,k){
    const q=posts[p],m=d.master&&!d.master.sit?d.master:null,a=atan2(d.x-q.x,d.z-q.z),to={x:q.x+sin(a)*(q.r+.42),z:q.z+cos(a)*(q.r+.42)},rest=dt=>{if(m){k.still(m,dt);k.face(m,q,dt,3)}};d.sit=d.look=0;
    for(let t=0;t<3.5&&gap(d,to)>.12;){const dt=yield;t+=dt;d.wag=.8;k.stride(d,to,.9,dt,.14);if(m&&gap(m,d)>1.3)k.stride(m,to,.8,dt,.2);else rest(dt)}
    say2('reads',d,p);for(let t=0;t<1.7;){const dt=yield;t+=dt;k.still(d,dt);k.face(d,q,dt,8);d.sniff=1;d.wag=1;rest(dt)}
    d.sniff=0;d.bark=1;say2('answers',d,p);if(now.flags[p].i>=0)now.flags[p].at=time;for(let t=0;t<1.2;){const dt=yield;t+=dt;k.still(d,dt);d.play=1;d.wag=1;d.bark=max(0,d.bark-dt/.32);rest(dt)}
    d.play=0;d.bark=0
  }
  const say2=(what,d,p)=>emit(what,{id:d.id,name:d.name,breed:d.breed,x:d.x,z:d.z,own:kids[now.flags[p].i]===own(),near:gap(lead(),d)<13});

  // ---- Faces and limbs
  function wear(c,dt){
    const b=c.body,f=c.face.begin(),girl=c.i===0,dog=c.i===1,t=c.t,m=c.moodT;let on=0,rate=16;
    const hands=(k,x,y,z,flat=0)=>{f.right=f.left=k;f.rx=-x;f.lx=x;f.ry=f.ly=y;f.rz=f.lz=z;f.flat=flat},giggle=v=>{f.laugh=girl?v:0;f.shut=.5*v;if(!girl){f.mouth=.6*v*(.6+.4*sin(time*17+c.i));f.tongue=.5*v}f.squash=.2*v*max(0,sin(time*14+c.i))};
    if(c.act==='mark'){
      on=1;const u=hold(t,.30,1.24,.14,.18);
      if(girl){const w=t*13;f.lean=.14;hands(1,.09+.05*cos(w),.70+.06*sin(w),.30);f.ly=.70-.06*sin(w);f.hx=.22;f.tongue=.6*u;if(t>1.0){hands(1,.22,1.18,.10,1);f.laugh=1;f.hx=-.1}}
      else{f.hike=(c.side||1)*u;const l=hold(t,.02,.34,.1);f.hx=.35*l-.22*u;f.hy=dog?-.25*(c.side||1)*u:.55*u;f.shut=.75*u;f.mouth=.25*u;f.wag=dog?0:1;if(t>1.2){f.wide=.5;f.tongue=.5}}
    }else if(c.act==='empty'){
      // Nothing comes. He looks round: has anybody seen that?
      on=1;const u=hold(t,.22,.88,.13),s=smooth((t-.85)/.2);
      if(girl){hands(1,.24+.16*s,.60+.16*s,.10,1);f.hx=.4*(1-s);f.wide=s;f.hz=.16*s}else{f.hike=(c.side||1)*u;f.hx=.3*u;f.hy=.5*sin(t*7)*u;f.wide=1;f.droop=s;f.hz=.3*s;f.puff=.4*u}
    }else if(c.act==='drink'){
      on=1;const w=sin(t/lasts.drink*PI*2);if(girl){f.kneel=.75;f.right=1;f.rx=-.05;f.ry=.32+.14*max(0,-w);f.rz=.34;f.hx=.35}
      else{f.aim=1;f.ax=0;f.ay=.115+.02*w;f.az=dog?.45:.35;f.bow=.45;f.tongue=1;f.lap=w;f.shut=.5;f.wag=.6}
    }else if(c.act==='hic'){on=1;const u=hold(t,.26,.5,.05,.1);f.wide=1;f.puff=1-u;f.squash=.7*u;f.mouth=.9*u;f.shut=.5*(1-u);f.hx=-.3*u;if(girl)hands(1,.10,.85,.20,1)}
    else if(c.act==='fright'){on=1;rate=30;const u=1-smooth((t-.45)/.4);f.wide=u;f.mouth=.9*u;f.arch=u;f.puff=u;f.squash=-.5*u+.6*hold(t,.40,.6,.05);f.hx=-.25*u;if(girl)hands(u,.26,1.12,.12,1);if(t>.55){f.droop=.8;f.hz=.2*sin(t*20)}}
    else if(now.on&&c.on&&now.key==='ready'){on=1;f.wag=1;f.hx=-.12;f.hy=.35*sin(time*2.4+c.i*2);if(!girl&&now.r.t>1.2+.2*c.i)f.squash=.35*max(0,sin(time*9+c.i));if(girl)hands(1,.12,1.0+.05*sin(time*9),.2,1)}
    else if(now.on&&c.on&&now.key==='best'){
      on=1;const r=now.r.t;if(c.i===now.winner){f.wide=.3;f.puff=r<1.5?.6:0;f.hx=-.24;if(girl)hands(smooth((r-.8)/.3),.24,1.18,.05,1);else if(r>1)f.rear=hold(r,1,3.4,.3);giggle(r>1.6?.8:0)}
      else{const w=kids[now.winner];f.hy=w&&w.body?clamp(atan2(w.body.x-b.x,w.body.z+.6-b.z),-.8,.8):0;f.wag=1;giggle(.55);if(girl){const k=.5+.5*sin(time*14);hands(1,.03+.07*k,.92,.25)}}
    }else if(c.mood==='laugh'&&m<1){on=1-smooth((m-.8)/.2);giggle(1)}
    else if(c.mood==='proud'&&m<.6){on=1-smooth((m-.4)/.2);f.hx=-.28;f.shut=.6;f.puff=.4;f.wag=1}
    else if(c.mood==='sniff'&&m<1.15){on=1;f.hx=.42*(1-smooth((m-.7)/.12));f.wide=smooth((m-.7)/.1);f.puff=f.wide;f.arch=.6*f.wide;f.hy=.12*sin(m*24)*(1-f.wide)}
    else if(running()&&c.on&&b.pace>1.6){on=.7;f.whee=.35;f.wag=1}
    if(on||c.worn){c.worn=on>0||(c.worn||0)&&c.fade<.4;c.fade=on?0:(c.fade||0)+dt;c.face.wear(b,on,dt,rate);if(!on&&c.fade>=.4){c.face.bare(b);c.worn=false}}
  }
  function tick(dt,push=0){
    if(!(dt>0))return;time+=dt;calm-=dt;if(todo){const f=todo;todo=null;f()}
    for(let i=0;i<later.length;)if(later[i].at<=time)tell(...later.splice(i,1)[0].v);else i++;
    const r=now.r;if(now.on&&rounds.now()!==r){finish();return}
    if(now.on){
      now.key=r.key;for(const c of kids)if(c.on){c.body=bodyOf(c.hero);if(!c.body)c.on=false}
      if(now.key==='run'){
        my.since+=dt;own().hoarse=max(0,own().hoarse-dt);const s=shine(r.dice,r.t),g=s&&!now.spent[s.k]?s.p:-1;if(g!==now.gold){now.gold=g;if(g>=0)emit('shine',{p:g,x:posts[g].x,z:posts[g].z,mine:playing()})}
        if(r.boss()&&time-told>1.2){told=time;tell(STATE,pack(0,7),pack(7,7),clock())}
        for(const c of kids)if(bot(c))think(c,dt)
      }else for(const c of kids)if(c.on&&mine(c)){pace(c.body,0,dt,14);c.body.heading+=turn(c.body.heading,c.seat.h)*min(1,dt*10);if(gap(c.body,c.seat)>.5)put(walk,c.body,c.seat,floorY)}
    }else{if(answer)answering(dt);passing(dt)}
    if(greeted&&!now.on&&time>told){greeted=false;if(now.flags.some(f=>f.i>=0)&&(!walk.crew||!walk.crew.host||walk.crew.host()===me())){const v=[];for(let p=0;p<posts.length;p+=7)v.push(pack(p,7));tell(ALL,...v)}}
    for(const c of kids){c.moodT+=dt;if(c.act)film(c,dt);if(c.body&&(c.act||c.on||c.worn||c.moodT<1.3))wear(c,dt)}
  }

  // ---- What the others say
  function hear(from,kind,...v){
    if(kind===ACT){const c=kids[v[0]],what=acts[v[1]];if(!c||!what||mine(c))return;c.side=v[3]||1;begin(c,what,v[2],true);if(what==='fright'&&kids[v[2]]){const k=kids[v[2]];k.boos++;feel(k,'laugh');if(k===own()&&playing()&&++my.boos===2)emit('medal',{id:'marksBoo'})}return}
    if(kind===MARK){
      const [p,i,n,gold]=v,f=now.flags[p],c=kids[i];if(!f||!c||n<f.n||mine(c)||now.on&&p>=count||f.i===i&&f.n>=n)return;
      const was=f.i;flag(p,i,n);if(c.on)score1(c,was);if(c.on&&running())c.water=max(0,c.water-1);if(gold&&now.gold===p){const s=shine(now.r.dice,now.r.t);if(s)now.spent[s.k]=true;now.gold=-1;if(c.body)say('gold',c,{x:posts[p].x,z:posts[p].z})}return
    }
    // While one listens nothing may be told: with the next step.
    if(kind===BOO){const c=kids[v[0]];if(c&&mine(c)&&c.on)todo=()=>startle(c,kids[v[1]]);return}
    if(kind===STATE){
      if(!now.on||now.r.boss())return;
      for(let p=0;p<count;p++){const o=digit(v[p<7?0:1],p%7),f=now.flags[p];if(o===f.i||time-f.at<1.6||f.n>v[2])continue;
        // My own mark has not reached him: once more.
        if(f.i>=0&&mine(kids[f.i])&&time-f.at<7&&f.n>0){later.push({at:time+.05,v:[MARK,p,f.i,f.n,0]});continue}
        flag(p,o,max(0,v[2]-20),true)}
      return
    }
    if(kind===ALL&&!now.on)for(let p=0;p<posts.length;p++){const o=digit(v[floor(p/7)]||0,p%7);if(o>=0&&now.flags[p].i<0)flag(p,o,0,true)}
  }

  // ---- Buttons
  const at={x:0,z:0},verb={girl:['Бантик!','marks-bow'],dog:['Пометить!','marks-go'],cat:['Пометить!','marks-go'],red:['Пометить!','marks-go']};
  const go={id:'marks-go',label:'',icon:'',at,range:2,bias:-1,soon:true,tap(){const p=reach(lead());if(p>=0)lift(own(),p)}};
  const drink={id:'marks-drink',label:'Пей!',icon:'marks-drink',at,range:2,bias:-1.4,soon:true,hold:{down(){const c=own(),w=basin(lead());my.gulp=true;if(w>=0)sip(c,w)},up(){my.gulp=false}}};
  const thirst={id:'marks-thirst',label:'К миске!',icon:'marks-drink',at,range:9,bias:-40,soon:true,tap(){const w=nearest();walk.send({x:wells[w].x,z:wells[w].z+.5})}};
  const more={id:'marks-start',label:'Кто больше?',icon:'marks',at,range:9,bias:-.5,soon:true,tap:()=>{my.ask=-9;rounds.start('marks')}};
  const nearest=()=>{const a=lead();let w=0;wells.forEach((v,i)=>{if(gap(v,a)<gap(wells[w],a))w=i});return w},basin=a=>{const w=nearest();return gap(wells[w],a)<1.15?w:-1};
  // The nearest post that is worth it. On a walk one has to stand close by.
  function reach(a){let best=-1,d=99;const far=now.on?1.15:.8;for(let p=0;p<(now.on?count:posts.length);p++){const q=posts[p],l=gap(q,a)-q.r;if(l<far&&l<d&&now.flags[p].i!==own().i&&!(now.on&&locked(p,own().i))){d=l;best=p}}return best}
  function offers(a){
    if(playing()){
      if(now.key!=='run'||own().act)return none;const out=[],w=basin(a),p=reach(a),c=own();
      // Once he may try it with an empty bottle, that is the joke. Then he is shown the way.
      if(p>=0&&(c.water>0||w<0&&time-my.dry>8)){[go.label,go.icon]=verb[me()];go.id=go.icon;go.at=posts[p];go.range=3;go.bias=-3;out.push(go)}
      if(w>=0&&(c.water<most||p<0)){drink.label=me()==='girl'?'Бантики!':'Пей!';drink.icon=me()==='girl'?'marks-basket':'marks-drink';drink.at=wells[w];out.push(drink)}
      if(!out.length&&c.water<=0){thirst.label=me()==='girl'?'К корзинке!':'К миске!';thirst.icon=me()==='girl'?'marks-basket':'marks-drink';thirst.at=a;out.push(thirst)}
      return out
    }
    if(now.on||rounds.now()||own().act||a.air||a.y>floorY+.15||walk.over)return none;
    const out=[],p=reach(a);if(time-my.ask<9&&!rounds.why('marks')){more.at=a;out.push(more)}
    if(p>=0){[go.label,go.icon]=verb[me()];go.id=go.icon;go.at=posts[p];go.range=posts[p].r+.9;go.bias=time-my.ask<9?-1.2:1.15;out.push(go)}
    return out
  }
  const seek={id:'marks',icon:'marks-go',at,rank:0,say:''};
  function wish(){
    if(!playing()||now.key!=='run')return null;const c=own(),a=lead();
    if(c.water<=0){seek.icon=c.i?'marks-drink':'marks-basket';seek.at=wells[nearest()];return seek}
    if(now.gold>=0&&now.flags[now.gold].i!==c.i){seek.icon='marks-gold';seek.at=posts[now.gold];return seek}
    let best=-1,d=1e9;for(let p=0;p<count;p++)if(now.flags[p].i!==c.i){const l=gap(posts[p],a)+(p===my.to?-2.5:0)+(locked(p,c.i)?4:0);if(l<d){d=l;best=p}}
    my.to=best;if(best<0)return null;seek.icon=c.i?'marks-go':'marks-bow';seek.at=posts[best];return seek
  }
  const scale={value:0,from:0,to:0,fill:true,icon:'',hot:null};
  const lens={id:'marks-row',x:row.x,z:row.z,yaw:0,far:4,y:.62,high:1.35,free:false,own:true,sky:true},close={id:'marks-close',x:0,z:0,yaw:0,far:2.1,y:.45,high:.75,free:false,soft:true};
  return {now,kids,score,posts,wells,mine:()=>playing()?own():null,boo:()=>boo(own()),press:()=>{const p=reach(lead());return p>=0&&lift(own(),p)},locked,answer:()=>answer,
    round:{title:'Чей двор?',icon:'marks',words:'Ставь флажки! Кончились — беги пить.',phases:[['ready',READY,true],['run',RUN],['best',BEST,true]],min:2,max:4,bots:true,late:true,pranks:false,
      ok:()=>!walk.over&&!(walk.car&&walk.car.riding()),
      begin:start,phase(r,name){now.key=name;if(name==='run'){told=time-.6;emit('go',{x:row.x,z:row.z,mine:r.in(me())})}else if(name==='best')praise(r)},join,part,end:finish,awards,label},
    offers,wish,prompt:()=>playing()&&(own().act==='drink'||own().act==='hic')?drink:null,busy:()=>!!own().act||playing()&&now.key!=='run',
    has:b=>kids.some(c=>c.body===b&&(!!c.act||now.on&&c.on&&(now.key!=='run'||c!==own())))||!!answer&&answer.go&&answer.c.body===b,
    still:playing,loose:()=>now.on||kids.some(c=>!!c.act),nameless:()=>now.on&&now.key!=='run',
    speech:()=>playing()&&now.key==='run'?me()==='girl'?{icon:'marks-boo',label:'Ку-ку!'}:null:null,
    voice(){if(!playing()||now.key!=='run')return false;boo(own());if(me()==='girl'){say('kuku',own());return true}return false},
    gauge(){if(!playing()||now.key!=='run')return null;const c=own();scale.value=c.water/most;scale.icon=c.i?'marks-bottle':'marks-bow';scale.hot=c.water<=1?[0,.26]:null;return scale},
    view(aspect=1.33){
      if(playing()&&now.key!=='run'){const tall=aspect<=1;lens.id='marks-'+now.key;const n=kids.filter(c=>c.on).length;const best=now.key==='best';lens.far=(best?tall?.6+1.15*n:1.95+.42*n:tall?3.1+.8*n:4.3)-.1*now.r.t;lens.high=best?1.05+.09*n:tall?1.6:1.35;return lens}
      const c=own();if(now.on||c.act!=='mark'||!c.body||c.t<.2)return null;const l=walk.lens;close.x=c.body.x;close.z=c.body.z;if(c.t-.2<.05&&l)close.yaw=-atan2(l.x-c.body.x,l.z-c.body.z);return close
    },
    jump:()=>!!own().act||playing()&&now.key!=='run',tap:()=>playing()&&now.key!=='run',
    tick,hear,greet(){greeted=true;told=max(told,time+.8)},
    release(){answer=null;for(const c of kids)if(c.act&&(!now.on||c===own()))end(c);if(!now.on)for(const c of kids)c.face.bare(c.body)},clock:()=>time}
}
