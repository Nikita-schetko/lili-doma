// A storm on the line: four yards in Node, and ONE of them hangs, goes deaf, gets everything late, in a heap or in
// the wrong order, while a round or a game in which one body carries another goes on. Afterwards nobody may be stuck.
// No page and no network, see yard-post.mjs. By default every game goes through two or three kinds of bad weather.
// ALL=1 every game with every weather and every victim (long), GAME=bike WEATHER=dead60 VICTIM=dog only those,
// GAME=rounds only the rounds without a yard. SEED=5 other dice, LOG=1 tells more, KEEP=1 goes on after a fault and lists them all.
import assert from 'node:assert/strict';
import {post,nav,gap,reseed,random} from './yard-post.mjs';
import {makeRounds} from '../src/rounds.js';
import {plain} from '../src/yard/antics.js';
import * as S from '../src/yard/play/sleigh-run.js';
import * as W from '../src/yard/play/swing-films.js';
import {hub} from '../src/yard/play/spin-films.js';
import * as R from '../src/yard/play/slip-run.js';

const {env}=process,{sin,cos,hypot,abs,PI}=Math,heroes=['girl','dog','cat','red'],stay={x:0,z:0};
const G=(p,name)=>p.walk.games.find(name),rounds=p=>p.walk.games.rounds,own=p=>p.walk.lead(),body=(p,h)=>p.crew.body(h);
const out=(p,h)=>h==='girl'||h==='dog'||!!(h===(p.walk.skin||'cat')?p.walk.tom:p.walk.mate||{}).out;
const put=(b,x,z)=>b&&Object.assign(b,{x,z,y:.018,floor:.018,air:false,v:0,goal:null,way:[]});

// ---- The line of one player. `cut`: he is off, whatever the others say is lost, his own events wait six seconds
// and no more, as in yard-link.js. `hang`: the Wi-Fi sleeps, everything comes in one heap when it wakes up.
// The server gives his place away 21 s after the last word (15 s until it notices, 6 s of patience).
const news=6,notice=21;
function stormy(y){
  const plainly=y.carry;
  y.line=p=>p.line||(p.line={mode:'',held:[],kept:[],since:0,batch:0});
  y.carry=(p,q,h,m)=>{
    const a=y.line(p),b=y.line(q),l=a.mode?a:b.mode?b:null;if(!l){plainly.call(y,p,q,h,m);return}
    if(l.mode==='cut'){if(l===a&&m.e)l.kept.push({q,h,m:{k:m.k,b:m.b,c:m.c,e:m.e},at:y.t});return}
    if(l.mode==='hang'){l.held.push({q,h,m});return}
    if(l.mode==='late'){const at=Math.max(q.last||0,y.t+.8+random()*.15);q.last=at;y.mail.push({at,to:q,h,m});return}
    if(l.mode==='mixed'){y.mail.push({at:y.t+.05+random()*.9,to:q,h,m});return}
    // On another server: a few packets a second, each with all that has been said since the last one, and `p` says so.
    if(l.mode==='packets'){const at=Math.ceil((y.t+.03)/.3)*.3+.08;y.mail.push({at,to:q,h,m:Object.assign({p:300},m)});return}
    plainly.call(y,p,q,h,m)
  };
  // The place in the list of the others, and back again.
  const seat=(p,on)=>{const i=heroes.indexOf(p.hero);y.seats[i]=on?p.name:null;for(const q of y.players)if(q!==p||on)q.crew.sit(y.seats)};
  y.cut=p=>{Object.assign(y.line(p),{mode:'cut',since:y.t,kept:[],gone:false});for(let i=y.mail.length;i--;)if(y.mail[i].to===p)y.mail.splice(i,1)};
  y.hang=p=>Object.assign(y.line(p),{mode:'hang',held:[]});
  y.set=(p,mode)=>{y.line(p).mode=mode};
  y.heal=p=>{
    const l=y.line(p),was=l.mode;l.mode='';
    if(was==='cut'){if(l.gone)seat(p,true);l.gone=false;for(const {q,h,m,at} of l.kept)if(y.t-at<news)plainly.call(y,p,q,h,m);l.kept=[]}
    if(was==='hang'){let at=y.t+.05;for(const {q,h,m} of l.held){at+=.0005;q.last=Math.max(q.last||0,at);y.mail.push({at:q.last,to:q,h,m})}l.held=[]}
  };
  y.watch=()=>{for(const p of y.players){const l=y.line(p);if(l.mode==='cut'&&!l.gone&&y.t-l.since>notice){l.gone=true;seat(p,false)}}};
  return y
}

// ---- The weather. Each gives the seconds that it lasts; `go` begins it, `tick` goes on, then the line is healed.
const weathers={
  hang3:{last:3,go:(y,p)=>y.hang(p)},
  hang10:{last:10,go:(y,p)=>y.hang(p)},
  dead15:{last:15,go:(y,p)=>y.cut(p)},
  dead60:{last:60,go:(y,p)=>y.cut(p)},
  dead300:{last:300,rare:true,go:(y,p)=>y.cut(p)},
  late:{last:25,go:(y,p)=>y.set(p,'late')},
  mixed:{last:25,go:(y,p)=>y.set(p,'mixed')},
  // He is on another server, comes over to ours for a while and goes again.
  servers:{last:30,go:(y,p)=>y.set(p,'packets'),tick(y,p,t){y.set(p,t%14<9?'packets':'')}},
  blink:{last:46,go:(y,p)=>y.cut(p),tick(y,p,t){const off=t%10<2.6,l=y.line(p);if(off&&l.mode!=='cut')y.cut(p);else if(!off&&l.mode==='cut')y.heal(p)}}
};

// ---- The games. `begin` brings all four into it, `press(p)` is what a child does now and then, `most` how long it may go on.
const own_=(p,name)=>{const a=p.walk.action();return a&&a.id.indexOf(name)===0?a:null};
const tap=(p,name)=>{const a=own_(p,name);if(!a)return false;if(a.hold){p.walk.grab(true);p.letgo=.2+random()*.7}else p.walk.use();return true};
const near=(y,at,r=1.5)=>{y.players.forEach(p=>heroes.forEach((h,i)=>{const b=body(p,h);if(!b||p.walk.away(b))return;for(let k=0;k<24;k++){const a=i*PI/2+k*.7,d=r+k*.06,x=at.x+sin(a)*d,z=at.z+cos(a)*d;if(nav.valid(x,z,.3)){put(b,x,z);return}}}));y.run(.7)};
const until=(y,f,most,input)=>{for(let t=0;t<most;t+=.1){if(f())return true;y.run(.1,input)}return !!f()};
const scenes={};
const sample=post().join('girl','x');for(const c of rounds(sample).cards.concat(rounds(post({season:'winter'}).join('girl','x')).cards))scenes[c.name]={round:true,season:c.season,long:14+c.phases.reduce((n,q)=>n+q[1],0)+7};
Object.assign(scenes,{
  sleigh:{season:'winter',begin(y){const T=S.home;y.players.forEach(p=>Object.assign(G(p,'sleigh').run.team,{x:T.x,z:T.z,h:T.h}));near(y,T,1.5);const [a]=y.players.filter(p=>p.hero==='dog').concat(y.players);
      a.walk.use();y.run(1.5);for(const p of y.players)if(p!==a)until(y,()=>G(p,'sleigh').my.on||tap(p,'sleigh'),4);y.run(5);for(const p of y.players){const q=p.walk.action();if(q&&/Поехали/.test(q.label))q.tap()}y.run(1)},on:p=>!!G(p,'sleigh').run.on},
  bike:{season:'summer',begin(y){const b=G(y.players[0],'bike').b;near(y,b,1.4);const p=y.players.find(q=>q.hero==='girl');G(p,'bike').mount();y.run(2)},on:p=>!!G(p,'bike').run.ride},
  swing:{begin(y){y.players.forEach((p,i)=>{const d=W.door(i%2,i>1);put(own(p),d.x,d.z)});y.run(.6);y.players.slice(0,2).forEach(p=>G(p,'swing').sit());y.run(1.5);y.players.slice(2).forEach(p=>tap(p,'swing'));y.run(1)},on:p=>!!G(p,'swing').my.on||G(p,'swing').seats.some(s=>s.h)},
  spin:{begin(y){y.players.forEach((p,k)=>put(own(p),hub.x-1.5+.1*k,hub.z+[.2,-.9,.9,-.3][k]));y.run(.6);y.players.forEach(p=>{G(p,'spin').sit();y.run(.2)});y.run(2)},on:p=>Object.keys(G(p,'spin').on).length>0},
  slip:{season:'winter',begin(y){y.players.forEach(p=>{const i=heroes.indexOf(p.hero),q=R.at(R.sOf(R.home.x,R.home.z)+[-.8,-1.3,-1.5,-2][i],2.05+[-.1,.4,-.5,.1][i]);put(own(p),q.x,q.z)});y.run(.7);for(const p of y.players){tap(p,'slip');y.run(.3)}},on:p=>Object.keys(G(p,'slip').run.acts).length>0},
  climb:{begin(y){y.players.forEach((p,k)=>put(own(p),...[[11.5,3.95],[10.4,4.1],[12.4,3.3],[12.4,1.7]][k]));y.run(.6);y.players.forEach(p=>{G(p,'climb').come();y.run(.3)});y.run(2)},on:p=>Object.keys(G(p,'climb').on).length>0},
  hoop:{begin(y){y.players.forEach((p,i)=>put(own(p),3+i*1.1,-25.4));y.run(.7);G(y.players[0],'hoop').take(y.players[0].hero);y.run(1)},on:p=>!!G(p,'hoop').holder()},
  slide:{begin(y){near(y,{x:-4.6,z:8.2},1.6);y.players.forEach(p=>{const a=p.walk.action();if(a&&!/^round/.test(a.id))p.walk.use()});y.run(2.5)},on:p=>p.walk.busy()||p.walk.games.busy()},
  sled:{season:'winter',begin(y){y.players.forEach(p=>{const q=R.at(R.sOf(R.home.x,R.home.z)-1,.2+heroes.indexOf(p.hero)*.4);put(own(p),q.x,q.z)});y.run(.7);y.players.forEach(p=>{tap(p,'sled');y.run(.3)});y.run(2)},on:p=>!!p.walk.games.busy()},
  lili:{begin(y){const c=y.players.find(p=>p.hero==='cat'),d=y.players.find(p=>p.hero==='dog');const b=own(d),q=c.walk.cat;for(const p of y.players)for(const h of ['dog','cat']){const k=body(p,h);if(!p.walk.away(k))put(k,-2+(h==='cat'?.7:0),15)}y.run(.8);const a=c.walk.action();if(a)c.walk.use();y.run(2.5)},on:p=>p.hero==='cat'&&p.walk.tom.on}
});

// ---- The four of them play like children: they run about, change their minds, press now and then.
const wild=(y,name)=>{
  for(const p of y.players)p.hand={x:0,z:0,t:0,tap:random()*2};
  return dt=>{
    for(const p of y.players){
      const h=p.hand;if((h.t-=dt)<=0){const a=random()*2*PI,k=random()<.25?0:1;h.x=sin(a)*k;h.z=cos(a)*k;h.a=random()*2-1;h.t=.5+random()*1.8}
      // Not out of the yard: whoever is far away turns back to where it is going on.
      const l=own(p);if(name.at&&gap(l,name.at)>14){const d=gap(l,name.at);h.x=(name.at.x-l.x)/d;h.z=(name.at.z-l.z)/d}
      if(p.letgo&&(p.letgo-=dt)<=0){p.letgo=0;p.walk.grab(false)}
      if(!name.still&&(h.tap-=dt)<=0){h.tap=.6+random()*2.2;const a=p.walk.action();if(a&&(a.id.indexOf(name.id)===0||name.round&&rounds(p).only()===name.id))if(!(name.stays&&/off|down|Слез|Приехали/.test(a.id+a.label)))tap(p,'')}
    }
  }
};

// ---- What must always hold, afterwards
const bare=f=>{if(!f)return '';for(const k in f){const v=f[k];if(k==='k'||k==='wide'||k==='tall'||k==='s')continue;if(typeof v==='number'&&abs(v-(plain[k]||0))>.02&&f.k!==0)return k+'='+v.toFixed(2)}return ''};
function clean(y,why){
  const bad=[];
  for(const p of y.players){
    const w=p.walk,g=w.games,say=t=>bad.push(p.hero+' '+t);
    if(rounds(p).now())say('is still in the round '+rounds(p).now().name+' '+rounds(p).now().key);
    if(g.busy())say('is busy with '+g.all.filter(q=>q.busy&&q.busy()).map(q=>q.name));
    if(w.busy())say('is in the scene '+(w.act||'?'));
    for(const k of ['view','gauge','pink','prompt'])if(g[k]())say('has a '+k+' left: '+JSON.stringify(g[k]()).slice(0,90));
    // Whoever stands beside the ball and has played with it leaves no crumbs, that is meant so.
    for(const k of ['steady','still']){const of=g.all.filter(q=>q.name!=='hoop'&&q[k]&&q[k]()).map(q=>q.name);if(of.length)say('is '+k+' because of '+of)}
    if(w.roams)say('has a free camera left');
    for(const h of heroes){
      const b=body(p,h);if(!b||!out(p,h))continue;
      if(!Number.isFinite(b.x+b.y+b.z+b.heading))say('sees '+h+' nowhere');
      if(g.secret(b))say('does not see '+h+': hidden');
      for(const k of ['tilt','bank','tumble','sink','cradle'])if(b[k])say(`sees ${h} with ${k}=${b[k]}`);
      const j=h==='cat'||h==='red'?h===(w.skin||'cat')?w.tom:w.mate:null;
      const up=b.perch||j&&(j.on||j.den);
      if(!up&&!b.air){const q={x:b.x,y:b.y+.02,z:b.z},f=nav.move(q,0,0,.05);if(b.y-f>.12)say(`sees ${h} in the air, ${(b.y-f).toFixed(2)} m at ${b.x.toFixed(1)} ${b.z.toFixed(1)}`);if(!w.away(b)&&b.y<.1&&!nav.valid(b.x,b.z,.12))say(`has ${h} inside something at ${b.x.toFixed(1)} ${b.z.toFixed(1)}`)}
      const left=['sleigh','swing','slip','spin','gym','climb','hoop','slide','sled','bike','worm','battle','seek'].filter(k=>(b.fun&&b.fun[k]||b.fx&&b.fx[k])&&!(k==='climb'&&G(p,'climb').shoe.by===h));if(left.length)say(`sees ${h} in a pose of ${left}`)
    }
    // Everybody sees everybody where he is.
    for(const q of y.players)if(q!==p){const d=gap(body(p,q.hero),own(q));if(d>1.2)say(`sees ${q.hero} ${d.toFixed(1)} m beside his place`)}
  }
  return bad
}
// Everybody can walk: in one of eight directions he gets away.
function walks(y,list=y.players){
  const from=list.map(p=>({x:own(p).x,z:own(p).z,far:0}));
  for(let i=0;i<8;i++){
    if(from.every(f=>f.far>.8))break;
    const at=list.map(p=>({x:own(p).x,z:own(p).z}));
    y.run(1.1,p=>{const k=list.indexOf(p);return k<0||from[k].far>.8?null:{x:sin(i*PI/4*3),z:cos(i*PI/4*3)}});
    list.forEach((p,k)=>{from[k].far=Math.max(from[k].far,gap(own(p),at[k]),gap(own(p),from[k]))})
  }
  return list.filter((p,k)=>from[k].far<=.8).map(p=>p.hero+' cannot walk: '+[p.walk.act,p.walk.games.all.filter(q=>q.busy&&q.busy()||q.has&&q.has(own(p))).map(q=>q.name),p.walk.over?'over':'',p.crew.owner(p.hero)].join(' '))
}
const faults=[],stats={runs:0,time:0};
function play(id,weather,victim,seed){
  const sc=scenes[id],w=weathers[weather],why=`${id}, ${victim}: ${weather}, dice ${seed}`,bad=[],season=sc.season||(seed%2?'winter':'summer'),t0=Date.now();
  reseed(seed*7919+id.length*31);
  const y=stormy(post({season,lag:[.03,.16]})),P=heroes.map((h,i)=>y.join(h,'ABCD'[i],i*3-4)),him=P[heroes.indexOf(victim)];y.run(1.5);
  const name={id,round:sc.round,stays:!sc.round,at:null};
  if(sc.round){
    const caller=P[seed%4];if(!rounds(caller).start(id)){return bad.push(why+': cannot begin, '+rounds(caller).why(id)),bad}
    y.run(1);for(const p of P)if(rounds(p).open())rounds(p).join();
    if(!until(y,()=>P.every(p=>rounds(p).now()&&rounds(p).now().at>0),18))bad.push(why+': it does not begin for all')
  }else{sc.begin(y);if(!P.some(p=>sc.on(p)))bad.push(why+': it does not begin')}
  const l=own(P[0]);name.at={x:l.x,z:l.z};const hands=wild(y,name),input=p=>p.hand;
  const dt=.1,go=(s,f)=>{for(let t=0;t<s;t+=dt){if(f&&f(t))return t;hands(dt);y.watch();y.run(dt,input,.05)}return -1};
  // Storms begin at any moment of it.
  go(sc.round?random()*Math.min(40,sc.long*.4):1+random()*5);
  const was=sc.round&&P.filter(p=>p!==him).map(p=>rounds(p).now()&&{id:rounds(p).now().id,at:rounds(p).now().at,t:rounds(p).now().t});
  w.go(y,him);
  let frozen=0,mark='';
  go(w.last,t=>{if(w.tick)w.tick(y,him,t);
    // Those who stayed play on: the round of each of them has a clock that runs, and one boss.
    if(sc.round)for(const p of P)if(p!==him){const r=rounds(p).now();if(r&&r.key!=='end'&&r.left<=0){p.zero=(p.zero||0)+dt;if(p.zero>5)frozen=p.zero}else p.zero=0}return false});
  if(frozen)bad.push(why+': the clock of those who stayed stands at zero for '+frozen.toFixed(0)+' s');
  y.heal(him);y.set(him,'');
  // Ten seconds after the line is back.
  go(9.5);
  if(sc.round){
    const mine=rounds(him).now(),others=P.filter(p=>p!==him).map(p=>rounds(p).now());
    const says=r=>r?`${r.name} ${r.key} ${r.t.toFixed(1)} boss ${r.host} [${r.players()}]`:'none',all=P.map(p=>p.hero+': '+says(rounds(p).now())).join(' | ');if(env.LOG)console.log('  ',why,all);
    const live=others.filter(Boolean);
    if(live.length&&live.length<3)bad.push(why+': some of those who stayed are out of it: '+all);
    for(const r of live)if(mine&&(r.id!==mine.id))bad.push(why+': two rounds: '+all);else if(mine&&r.key!==mine.key&&abs(r.left)>1.5&&abs(mine.left)>1.5&&abs(r.t)>1.5&&abs(mine.t)>1.5)bad.push(why+': not in the same phase: '+all);
    // Whoever is counted in is in it on his own screen, too. Else a ghost seeks, pulls or holds the ball.
    if(live.length&&!mine&&live.every(r=>r.in(him.hero)&&r.key!=='end'&&r.left>2))bad.push(why+': the others think he plays, and he does not: '+all);
    const hosts=new Set(live.concat(mine||[]).map(r=>r.host));if(hosts.size>1&&live[0].left>2)bad.push(why+': more than one boss: '+all);
    // It ends by itself, for all of them.
    const t=go(sc.long+30,()=>P.every(p=>!rounds(p).now()));if(t<0)bad.push(why+': it does not end: '+P.map(p=>p.hero+': '+says(rounds(p).now())).join(' | '))
  }else{
    const on=P.map(p=>!!sc.on(p));if(id!=='slide'&&id!=='sled'&&id!=='lili'&&id!=='swing'&&new Set(on).size>1){go(2.5);const now=P.map(p=>!!sc.on(p));if(new Set(now).size>1)bad.push(why+': it goes on only for '+P.filter((p,i)=>now[i]).map(p=>p.hero))}
    // Each gets off by himself, the way a child does: the arrow, the stick, the button, and in the end somebody takes him out of it.
    for(let k=0;k<12&&P.some(p=>p.walk.games.busy());k++){for(const p of P)if(p.walk.games.busy()){const a=p.walk.action();if(a&&/off|down|Слез|Приехали|Стоп|Съехать/.test(a.id+a.label)&&!a.hold)p.walk.use();else p.walk.hop()}y.run(1.5)}
  }
  name.still=true;y.run(1);for(const p of P){if(p.letgo){p.letgo=0;p.walk.grab(false)}p.walk.stop()}
  y.run(11);
  // Whoever has walked against the ball holds it, that is no fault: he lets go and walks away from it.
  for(const p of P){const g=G(p,'hoop');if(g.holder()===p.hero){p.walk.stop();const c=g.core,b=own(p);for(let k=0;k<16;k++){const a=k*PI/8,x=c.x+sin(a)*3.2,z=c.z+cos(a)*3.2;if(nav.valid(x,z,.3)){put(b,x,z);break}}}}
  y.run(2);for(const p of P)p.walk.stop();y.run(2.5);
  for(const t of clean(y,why))bad.push(why+': afterwards '+t);
  for(const t of walks(y))bad.push(why+': '+t);
  stats.runs++;stats.time+=y.t-100;if(env.LOG)console.log(bad.length?'BAD':'ok ',why,((Date.now()-t0)/1000).toFixed(1)+' s of',(y.t-100).toFixed(0));
  return bad
}

// ---- The rounds alone, without a yard: hundreds of storms in a few seconds. One line, two or all of them are cut, hang
// or mix up and lose what is said. Nine seconds later all of them are in the same phase of the same round, with one boss.
function alone(count){
  let seed=1,runs=0;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),bad={},note=(k,s)=>{(bad[k]=bad[k]||[]).push(s)};
  const phases=[['a',6],['b',20],['c',12],['d',3,true]];
  for(let n=0;n<count;n++){
    seed=(n+(+env.SEED||0)*1000)*77+5;let t=0;const bots=n%3===0,P=[],mail=[],lag=[.03,.05+rnd()*.4];
    const kind=['cut','hang','cut','hang','all','two','mess'][n%7],him=()=>P[who];const who=Math.floor(rnd()*4),T=[2,3,5,8,10,15,30,60][Math.floor(rnd()*8)];
    for(const h of heroes){
      const p={h,cut:false,held:null,heard:{},kept:[],log:[],begun:0,ended:0,skew:(rnd()-.5)*.01};P.push(p);
      p.live=q=>q===h||p.heard[q]!==undefined&&t-p.heard[q]<4;
      p.r=makeRounds({w:{me:()=>h,here:()=>true,live:p.live,mine:q=>p.live(q)?q===h:heroes.find(p.live)===h,season:()=>'summer',random:rnd,stop(){}},emit:(k,d)=>p.log.push([k,d]),tell:(...v)=>{for(const q of P)if(q!==p)send(p,q,v)}});
      p.r.add('x',{title:'x',icon:'x',phases,min:n%2?2:1,max:4,bots,late:true,begin(){p.begun++},end(){p.ended++}});for(const q of heroes)if(q!==h)p.heard[q]=0
    }
    function send(p,q,v){
      if(p.cut||q.cut){if(v&&p.cut)p.kept.push([t,q,v]);return}
      if(p.held||q.held){(p.held||q.held).push([p,q,v]);return}
      if(p.mess||q.mess){if(rnd()>.15)mail.push({at:t+.05+rnd()*.9,p,q,v});return}
      const at=Math.max(q.last||0,t+lag[0]+rnd()*(lag[1]-lag[0]));q.last=at;mail.push({at,p,q,v})
    }
    const run=s=>{for(let k=0;k<s*10;k++){
      t+=.1;for(const p of P)for(const q of P)if(q!==p)send(p,q,null);
      for(let i=0;i<mail.length;)if(mail[i].at<=t){const {p,q,v}=mail.splice(i,1)[0];q.heard[p.h]=t;if(v)q.r.hear(p.h,...v)}else i++;
      for(const p of P)p.r.tick(.1*(1+p.skew))
    }};
    run(1);const c=P[n%4];assert(c.r.start('x'));run(1);for(const p of P)if(p!==c&&rnd()<.85)p.r.join();run(rnd()*40);
    const p0=him(),off=kind==='all'?P:kind==='two'?[p0,P[(who+1)%4]]:[p0],was=p0.r.now()&&p0.r.now().in(p0.h);
    for(const p of off)if(kind==='hang')p.held=[];else if(kind==='mess')p.mess=true;else p.cut=true;
    run(T);
    for(const p of off){const l=p.held||[];p.held=null;p.mess=p.cut=false;for(const [at,q,v] of p.kept.splice(0))if(t-at<news)send(p,q,v);let at=t+.05;for(const [a,q,v] of l){q.last=Math.max(q.last||0,at);mail.push({at:q.last,p:a,q,v})}}
    run(9);runs++;
    const s=P.map(p=>p.r.now()),on=s.filter(Boolean),others=s.filter((r,i)=>P[i]!==p0),mine=p0.r.now(),differ=f=>on.length>1&&new Set(on.map(f)).size>1,edge=r=>r.left<1.5||r.t<1.5;
    const say=s.map((r,i)=>P[i].h+': '+(r?`${r.key} ${r.t.toFixed(1)} ${r.host} [${r.players()}]`:'-')).join(' | ')+` (${p0.h} ${kind} ${T}, dice ${n})`;
    if(others.some(r=>!r)&&s.some((r,i)=>r&&P[i]!==p0&&r.key!=='end'&&r.in(P[i].h)))note('some of them are out of it',say);
    if(differ(r=>r.host))note('more than one boss',say);if(differ(r=>r.key)&&!on.every(edge))note('not in the same phase',say);if(differ(r=>r.players().slice().sort().join()))note('not the same players',say);
    if(!mine&&others.every(r=>r&&r.in(p0.h)&&r.key!=='end'))note('they think he plays',say);if(mine&&was&&!mine.in(p0.h)&&others.every(r=>r&&r.key!=='end'))note('he is left out',say);
    const plays=P.map(p=>!!p.r.now()&&p.r.now().in(p.h));run(70);if(P.some(p=>p.r.now()))note('it does not end',say);
    for(const [i,p] of P.entries()){if(p.begun!==p.ended)note('begun and not put away',say+' '+p.h);if(p!==p0&&plays[i]&&p.log.some(e=>e[0]==='off'&&e[1].why==='lost'))note('broken off for the others',say+' '+p.h)}
  }
  for(const k in bad)console.log('FAULT rounds alone:',k,bad[k].length,'times\n    '+bad[k].slice(0,3).join('\n    '));
  console.log('rounds alone:',runs,'storms');return Object.keys(bad).map(k=>k)
}

// ---- Which ones
const ids=Object.keys(scenes).filter(n=>!env.GAME||env.GAME.split(',').includes(n)),names=Object.keys(weathers).filter(n=>env.WEATHER?env.WEATHER.split(',').includes(n):env.ALL||!weathers[n].rare);
const plan=[],base=+env.SEED||0;
if(env.ALL||env.GAME||env.WEATHER||env.VICTIM)for(const id of ids)for(const w of names)for(const v of env.VICTIM?env.VICTIM.split(','):env.ALL?heroes:[heroes[(ids.indexOf(id)+names.indexOf(w)+base)%4]])plan.push([id,w,v,base+plan.length%7]);
else ids.forEach((id,i)=>{for(let k=0;k<2;k++)plan.push([id,names[(i*3+k*4+base)%names.length],heroes[(i+k*2+base)%4],base+i+k])});
const began=Date.now();
if(!env.GAME||env.GAME==='rounds')faults.push(...alone(+env.ALONE||(env.ALL?6000:500)));
for(const [id,w,v,seed] of plan){
  let bad;try{bad=play(id,w,v,seed)}catch(e){bad=[`${id}, ${v}: ${w}, dice ${seed}: `+(e.stack||e).split('\n').slice(0,4).join(' / ')]}
  faults.push(...bad);if(bad.length&&!env.KEEP)break
}
for(const t of faults)console.log('FAULT',t);
console.log(`yard storm: ${stats.runs} storms in ${ids.length} games, ${(stats.time/60).toFixed(0)} minutes of play in ${((Date.now()-began)/1000).toFixed(0)} s, faults ${faults.length}`);
assert(!faults.length,faults.length+' faults')
