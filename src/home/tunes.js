import {plain} from '../yard/antics.js';
import {sit} from '../yard/poses.js';
import {tunes,read,tones,DRUM,VOICE} from './tunes-songs.js';

// The toy glockenspiel in the nursery: eight bars of eight colours, a drum, and the voice of whoever plays. Rules only:
// no three, no page, no sound, Node plays them. The notes are in tunes-songs.js, what one sees and hears in tunes-parts.js.
//
// «Оркестр»: a beat goes round, sixteen eighths long. Whatever one strikes comes again in the next rounds, at its own
// place, and fades: so a child builds a piece of music layer by layer, and it is always in tune, the bars have only
// five different notes then and the voices follow the chord. A friend's stroke has a place in the round and not a
// time: a slow post cannot bring him out of the beat. Is the round nearly full, everybody goes wild.
// «Повтори»: Lili shows two notes, then three. «Песенка»: drops fall on the bars, and wait for whoever is late.
//
// Whoever sits there is in `on[hero]={role,spot,mode,…}`, the same on every screen: role 0 plays, 1 is a friend whom
// nobody plays and who makes music in his own way. `desk` is mine alone.
export {tunes,DRUM,VOICE};
export const tunesMedals=[
  {id:'tunes-band',name:'Оркестр',hint:'Ксилофон: заполни музыкой весь круг!',icon:'tunes'},
  {id:'tunes-ear',name:'Звонкая память',hint:'Ксилофон: повтори шесть звуков подряд!',icon:'tunes-ear'},
  {id:'tunes-star',name:'Музыкант',hint:'Сыграй песенку по капелькам на три звезды!',icon:'tunes-drop'}
];
const {sin,cos,abs,min,max,hypot,atan2,exp,round,floor,PI}=Math,heroes=['girl','dog','cat','red'],none=[];
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k,gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export const PLAY=0,BAND=1,modes=['loop','echo','tune'],STEPS=16,beat=60/106/2,ground=.018,life=4;
// The stand against the wall, between the armchair and the ladder. Seen from the wall the low bars are on the left, as on the screen.
export const stand={x:9.80,y:.215,z:-2.0},keyAt=k=>k<8?{x:stand.x,y:stand.y,z:-1.79-.055*k}:{x:stand.x,y:.25,z:-2.29};
export const spots=[{x:9.32,z:-1.93},{x:9.36,z:-1.45},{x:8.86,z:-1.62},{x:8.80,z:-2.06}];
// Three free friends: who sits where, which places of the round are his, and with what.
const part={cat:{key:DRUM,at:[0,8,11]},dog:{key:VOICE,at:[14,15]},red:{key:VOICE,at:[6]},girl:{key:DRUM,at:[4,12]}};
export const five=[0,2,4,7,9,12,14,16],scale=[0,2,4,5,7,9,11,12],circle=['C','Am','F','G'];
const pool=[0,1,2,4,5,7];

export function makeTunes({w,rounds,random=Math.random,emit=()=>{},tell=()=>{},taken=()=>false,heroOf,tickets,pro}){
  const on={},loop={t:0,step:0,hits:[],warm:0,idle:99,full:0,rest:0,count:0},queue=[],now={aspect:1.33,struck:0,yay:0,huh:0},clocks={};
  let time=0,desk=null,out=[],outAt=0,base=0,mail=[],mailAt=0,said=0,wish=0,sat=false;
  const join=[],me=()=>w.me(),mine=h=>{const b=w.body(h);return !!b&&!w.away(b)},paws=h=>h!=='girl',idx=h=>heroes.indexOf(h),my=()=>on[me()];
  const players=()=>heroes.filter(h=>on[h]&&on[h].role===PLAY&&!on[h].out),looping=()=>players().some(h=>on[h].mode===0);

  // ---- Who sits where
  function seatFor(role,h,not=-1){for(const n of role===PLAY?[0,1,2,3]:[2,3,1])if(n!==not&&!heroes.some(q=>q!==h&&on[q]&&on[q].spot===n))return n;return -1}
  const face=(spot,k=DRUM)=>{const p=spots[spot],q=keyAt(k);return atan2(q.x-p.x,q.z-p.z)};
  const free=q=>{if(q.body&&q.body.fun===q.f)q.body.fun=null};
  function begin(h,spot,role){
    const b=w.body(h),p=spots[spot];if(!b||!p)return null;
    const q=on[h]={h,spot,role,mode:0,tune:-1,t:0,k:0,out:0,hit:9,boo:9,key:3,side:1,heard:time,lost:0,from:{x:b.x,y:b.y,z:b.z,heading:b.heading},f:Object.assign({},plain),sway:idx(h)*1.3};
    if(role===PLAY)emit('sit',{h,x:p.x,z:p.z});return q
  }
  const report=h=>{const q=on[h];tell(1,idx(h),q&&!q.out?q.spot:-1,q?q.role:0,q?q.mode:0,q?q.tune:-1)};
  function enter(h,role){
    const s=seatFor(role,h);if(s<0||!mine(h)||!begin(h,s,role))return false;
    if(h===me()){desk={h,mode:'loop',echo:null,task:null,good:0,oops:0,paws:paws(h),blind:false};out=[];mail=[]}
    report(h);return true
  }
  function closeDesk(){if(!desk)return;flush();post();desk=null;out=[];mail=[];hush()}
  function down(q){
    const p=spots[q.spot];for(let d=0;d<1.2;d+=.08)for(let i=0;i<(d?12:1);i++){const a=i*PI/6,o={x:p.x-abs(sin(a))*d,z:p.z+cos(a)*d};if(w.nav.valid(o.x,o.z,.252)&&hypot(o.x-9.84,o.z+2.02)>.5)return o}
    return {x:8.6,z:-1.8}
  }
  function off(h,told=true){
    const q=on[h];if(!q)return;delete on[h];free(q);if(desk&&desk.h===h)closeDesk();
    const b=w.body(h);if(b&&!w.away(b)){const p=down(q);b.x=p.x;b.z=p.z;b.y=b.floor=ground;b.air=false;b.v=0;b.windup=0;b.speed=b.pace=0}
    if(told)tell(1,idx(h),-1,0,0,-1)
  }
  function leave(h=me()){const q=on[h];if(!q||q.out)return;q.out=1e-6;q.from=Object.assign({},down(q),{y:ground,heading:-PI/2});if(h===me())closeDesk();tell(1,idx(h),-1,0,0,-1)}

  // ---- What the bodies do
  function pose(q,b,dt){
    const f=q.f,h=q.h,p=spots[q.spot],e=smooth(q.k),kid=!paws(h),yay=smooth(now.yay*2.5),huh=smooth(now.huh*3),beatK=looping()&&loop.warm>.05?abs(sin(PI*(loop.t/beat/2))):0;
    for(const n in plain)f[n]=0;f.k=e;
    const a=q.spot<2?mix(PI/2,face(q.spot,q.key),.45*(1-yay)):PI/2+(q.spot===2?.1:.25),ring=exp(-q.hit*7),up=min(1,q.hit*4.5),bob=(1-beatK)*min(1,loop.warm);
    const to=keyAt(q.key),x=b.x,z=b.z,dx=to.x-x,dz=to.z-z,lx=dx*cos(b.heading)-dz*sin(b.heading),lz=dx*sin(b.heading)+dz*cos(b.heading);
    if(kid){
      sit(f,{seat:.13,lean:.16+.05*ring});f.toe=.2;f.hx=.14-.1*yay;f.hy=.34;f.hz=.12*sin(time*2.6+q.sway)*bob;f.mouth=.2*bob+.5*yay;f.laugh=.8*yay;f.puff=.3*huh;f.hz+=.15*huh;
      // Two sticks: the one on the side of the bar strikes, the other one waits.
      const L=q.side>0,sx=max(-.20,min(.20,lx)),rest=.10*bob;f.right=f.left=1;f.grip=.8;
      const hy=.40+.13*up*(1-.5*smooth(q.hit-1)),hz=min(.36,lz-.13);
      f.rx=L?-.13:sx;f.lx=L?sx:.13;f.ry=L?.47+rest:hy;f.ly=L?hy:.47+rest;f.rz=L?.26:hz;f.lz=L?hz:.26;
      if(yay>0){f.ry=mix(f.ry,.82,yay);f.ly=mix(f.ly,.82,yay);f.rx=mix(f.rx,-.18,yay);f.lx=mix(f.lx,.18,yay);f.rz=f.lz=mix(.27,.12,yay)}
    }else{
      const dog=h==='dog',sing=q.key===VOICE?exp(-q.hit*3.2):0;f.sit=1;f.wag=dog?1:.4*bob;f.squash=-.10*bob;f.hz=.14*sin(time*2.6+q.sway)*bob+.34*huh;f.wide=max(.5*ring*(q.key===DRUM?1:0),.6*huh);
      if(q.role===PLAY&&q.key!==VOICE){const s=q.side;f.paw=1;f.lefty=s>0?1:0;f.px=s*max(.02,min(.13,abs(lx)));f.py=(dog?.22:.19)+(dog?.15:.12)*up*(1-.4*smooth(q.hit-1.2));f.pz=dog?.40:.31;f.hx=.10*(1-.6*smooth(q.hit-1.4));f.hy=.38;f.tongue=dog?.4*smooth(q.hit-1.4):0}
      if(sing>0){f.mouth=.95*sing;f.hx=-.42*sing;f.neck=.5*sing;f.shut=dog?0:.8*sing}
      const boo=exp(-q.boo*2.6);if(boo>.03){f.wide=max(f.wide,boo);f.arch=boo;f.paw*=1-boo;f.puff=.6*boo}
      if(yay>0){f.hx=mix(f.hx,-.34,yay);f.hy=mix(f.hy,.38,yay)}
      f.whee=.7*yay;f.wag=max(f.wag,yay);f.paw*=1-yay;f.rear=q.spot>1?.9*yay:0;f.sit*=1-f.rear
    }
    b.fun=f;q.body=b;
    if(w.away(b))return;
    const cat=h==='cat'||h==='red',from=q.from,px=p.x+(q.spot<2&&cat?.09:0);let turn=a-from.heading;turn-=2*PI*round(turn/(2*PI));
    const goal=from.heading+turn*e;b.x=mix(from.x,px,e);b.z=mix(from.z,p.z,e);b.y=ground+(q.k<1?.08*sin(PI*e):0)+.10*yay*abs(sin(time*8+q.sway))+(q.boo<.42?.24*sin(PI*q.boo/.42):0);
    let d=goal-b.heading;d-=2*PI*round(d/(2*PI));b.heading+=d*(q.k<1?1:1-exp(-dt*9));if(yay>0&&q.spot>1)b.heading+=yay*sin(time*7+q.sway)*.06;
    b.floor=ground;b.tilt=b.bank=b.tumble=0;b.air=false;b.v=0;b.windup=b.impact=0;b.speed=b.pace=0
  }

  // ---- A sound. `how`: '' my own hand, 'show' the teacher, 'round' it comes again, 'far' a friend. `at`: when, on the clock of this game.
  const chord=step=>circle[floor(step/8)%4];
  function pitch(key,h,step,how){
    if(key<8)return 72+(how==='round'||how!=='far'&&!(desk&&desk.mode!=='loop')&&looping()?five:scale)[key];
    return key===VOICE?(({C:7,Am:4,F:5,G:7})[chord(step)]+(h==='dog'||h==='girl'?60:72)):0
  }
  function strike(h,key,how='',{at=time,gain=1,age=0}={}){
    const q=on[h],teacher=how==='show'?(on.dog?on.dog:q):q;
    if(teacher){teacher.hit=0;teacher.key=key;const p=spots[teacher.spot],a=w.body(teacher.h),s=a?(keyAt(key).x-a.x)*cos(a.heading)-(keyAt(key).z-a.z)*sin(a.heading):p.z-keyAt(key).z;teacher.side=key===DRUM?teacher.side>0&&a?-1:s>0?1:-1:abs(s)<.04?-teacher.side:s>0?1:-1}
    now.struck++;
    emit('note',{h:teacher?teacher.h:h,by:h,key,p:pitch(key,h,loop.step,how),how,at,gain:how==='round'&&desk&&desk.mode!=='loop'?gain*.3:gain,age,mine:h===me()&&how===''});
    // A drum right beside his ear.
    // A drum right beside his ear: every cat jumps, once in a while.
    if(key===DRUM&&how!=='round'&&how!=='show')for(const c of ['cat','red'])if(c!==h&&on[c]&&on[c].boo>3.5){on[c].boo=0;emit('boo',{h:c,x:spots[on[c].spot].x,z:spots[on[c].spot].z})}
  }
  const later=(at,h,key,how,gain=1)=>queue.push({at,h,key,how,gain}),hush=()=>{for(let i=queue.length;i--;)if(queue[i].h===me())queue.splice(i,1)};

  // ---- «Оркестр»
  function place(h,s,key,born){
    const same=loop.hits.filter(q=>q.h===h&&q.s===s&&q.key===key)[0];if(same){same.life=life;same.born=born;return same}
    const own=loop.hits.filter(q=>q.h===h);if(own.length>=20)loop.hits.splice(loop.hits.indexOf(own[0]),1);
    const q={h,s,key,life,born};loop.hits.push(q);return q
  }
  function roundTick(dt){
    if(!looping()){loop.hits.length=0;loop.warm=max(0,loop.warm-dt);loop.idle=99;return}
    loop.idle+=dt;loop.warm=max(0,min(1,loop.warm+(loop.idle<9?dt*3:-dt*.5)));
    loop.t+=dt;
    // A little ahead: the sound is laid out exactly on its moment, whatever the picture does.
    while((loop.step+1)*beat<=loop.t+.11){
      const n=++loop.step,s=n%STEPS,at=time+n*beat-loop.t;
      if(loop.warm>.02){
        emit('beat',{n,s,at,chord:chord(n),gain:loop.warm,fill:filled()});
        for(const h of heroes)if(on[h]&&on[h].role===BAND&&on[h].k>=1&&part[h].at.indexOf(s)>=0&&(h==='cat'||h==='girl'||floor(n/STEPS)%2===idx(h)%2))strike(h,part[h].key,'round',{at,gain:.45})
      }
      for(let i=loop.hits.length;i--;){
        const q=loop.hits[i];if(q.soon===n){q.soon=0;strike(q.h,q.key,'round',{at,gain:.9});continue}
        if(q.s!==s||n<=q.born)continue;
        strike(q.h,q.key,'round',{at,gain:.42+.12*q.life,age:life-q.life});if(--q.life<=0)loop.hits.splice(i,1)
      }
    }
    loop.rest=max(0,loop.rest-dt);
    if(loop.rest<=0&&filled()>=12&&players().some(h=>on[h].mode===0)){
      // Every screen sees its own round fill, and the feast is the same wherever it begins.
      loop.rest=9;now.yay=2.6;emit('feast',{x:stand.x,z:stand.z});if(desk&&desk.mode==='loop'){emit('medal',{id:'tunes-band'});tell(4,idx(me()),3)}
    }
  }
  function filled(){let n=0,seen=0;for(const q of loop.hits)if(!(seen&1<<q.s)){seen|=1<<q.s;n++}return n}
  const clear=()=>{for(let i=loop.hits.length;i--;)if(loop.hits[i].h===me())loop.hits.splice(i,1)};
  function loopTouch(key){
    loop.idle=0;if(loop.warm<.05&&!loop.hits.length){loop.t=0;loop.step=-1;loop.warm=.3}
    const n=max(0,round(loop.t/beat)),s=n%STEPS;place(me(),s,key,n);desk.good=1;
    if(!mail.length)mailAt=time;mail.push(s*16+key);if(mail.length>=6)post()
  }
  function post(){if(!mail.length)return;const m=mail;mail=[];if(on[me()])tell(3,idx(me()),...m)}
  function flush(){if(!out.length)return;const m=out;out=[];if(on[me()])tell(2,idx(me()),base,...m)}

  // ---- «Повтори»
  function mode(name){
    if(!desk||modes.indexOf(name)<0)return;
    hush();flush();post();desk.mode=name;desk.echo=desk.task=null;const q=my();if(q){q.mode=modes.indexOf(name);q.tune=-1;report(me())}
    if(name==='echo')ask(2)
  }
  function ask(n,had){
    const e=desk.echo={n,list:had||[],i:0,phase:'wait',t:0,slow:false,wrong:0,light:-1,k:-1};
    // From the fourth sound on the drum may be among them, from the fifth the voice.
    while(e.list.length<n){const l=e.list.length,last=e.list[l-1];let k=l>=3&&random()<.22?DRUM:l>=4&&random()<.22?VOICE:pool[floor(random()*pool.length)];if(k===last&&random()<.8)k=pool[(pool.indexOf(k)+1+floor(random()*2))%pool.length];e.list.push(k)}
  }
  function echoTick(dt){
    const e=desk.echo;e.t+=dt;const step=e.slow?.86:.56;
    if(e.phase==='wait'&&e.t>.7){e.phase='show';e.t=0;e.k=-1}
    if(e.phase==='show'){
      const k=floor(e.t/step);if(k!==e.k&&k<e.list.length){e.k=k;strike(me(),e.list[k],'show')}
      e.light=k<e.list.length&&e.t-k*step<step*.8?e.list[k]:-1;
      if(e.t>e.list.length*step+.12){e.phase='play';e.i=0;e.light=-1;e.t=0;emit('turn',{})}
    }
    if(e.phase==='good'&&e.t>1.1)ask(min(9,e.n+1),e.n<9?e.list:null);
    if(e.phase==='oops'&&e.t>1.1){e.phase='show';e.t=0;e.k=-1;e.slow=true}
  }
  function echoTouch(key){
    const e=desk.echo;if(e.phase!=='play')return;
    if(key!==e.list[e.i]){e.wrong++;e.phase='oops';e.t=0;desk.oops=1;now.huh=1.1;emit('oops',{});return}
    e.i++;desk.good=1;if(e.i<e.list.length)return;
    e.phase='good';e.t=0;emit('star',{n:e.n});tell(4,idx(me()),1);pro.record(desk.blind?'tunes-blind':'tunes-echo',e.n);
    if(e.n===6){now.yay=2;emit('medal',{id:'tunes-ear'});pro.grant('tunes','Ксилофон','tunes-ear')}
  }
  const blind=()=>{if(desk&&pro.open('tunes')){desk.blind=!desk.blind;if(desk.mode==='echo')ask(2)}};

  // ---- «Песенка». `at` runs in eighths and stops at the drop that nobody has caught yet.
  function pick(id,fast=0){
    const i=tunes.findIndex(t=>t.id===id);if(!desk||i<0)return false;const t=tunes[i],r=read(t);hush();
    desk.mode='tune';desk.echo=null;
    desk.task={id,fast,notes:r.notes,chords:r.chords,i:0,c:0,meter:t.meter,at:-t.meter/2-1.5,each:30/(t.bpm*[.68,.95,1.3][fast]),phase:'go',ok:0,wrong:0,row:0,best:0,t:0,stars:0,tapped:-99};
    const q=my();if(q){q.mode=2;q.tune=i;report(me())}return true
  }
  function taskTick(dt){
    const t=desk.task;t.t+=dt;if(t.phase==='done')return;if(t.phase==='end'){if(t.t>.7)finish(t);return}
    const n=t.notes[t.i],stop=n.at+.3;t.at=min(stop,t.at+dt/t.each);
    const s=floor(t.at/2);if(s!==t.tapped&&t.at<n.at+.05){t.tapped=s;emit('tick',{n:s,first:s*2%t.meter===0})}
  }
  function taskTouch(key){
    const t=desk.task;if(t.phase!=='go')return;const n=t.notes[t.i],early=n.at-t.at;
    if(key!==n.key){t.wrong++;t.row=0;desk.oops=.6;return}
    if(early>1.7)return;
    // In the beat: half an eighth early or late is nothing one hears at this age.
    const good=early<.62&&t.at<n.at+.28;if(good){t.ok++;t.row++;t.best=max(t.best,t.row);emit('spark',{key,row:t.row})}else t.row=0;
    if(early>0&&early<.62)t.at=n.at;
    t.i++;desk.good=1;while(t.c<t.chords.length&&t.chords[t.c].at<=n.at)t.c++;
    const c=t.chords[max(0,t.c-1)];if(c&&c!==t.said){t.said=c;emit('chord',{name:c.name,at:time})}
    if(t.i>=t.notes.length){t.phase='end';t.t=0}
  }
  function finish(t){
    t.phase='done';t.t=0;const part_=(t.ok-t.wrong*.5)/t.notes.length;t.stars=part_>=.72?3:part_>=.42?2:1;now.yay=2.4;emit('bravo',{stars:t.stars,x:stand.x,z:stand.z});tell(4,idx(me()),2);
    if(t.stars===3){emit('medal',{id:'tunes-star'});pro.record('tunes-'+t.id,t.fast+1)}
  }

  // ---- A finger on a bar, the drum or the paw
  function touch(key){
    if(!desk||!my()||!(key>=0&&key<=VOICE))return false;const e=desk.echo;if(e&&(e.phase==='show'||e.phase==='wait'))return false;
    strike(me(),key);
    if(desk.mode==='loop')loopTouch(key);
    else{if(!out.length){outAt=time;base=floor(time*100)%600000}out.push(min(400,floor((time-outAt)*100))*32+key);if(out.length>=5)flush();if(e)echoTouch(key);else if(desk.task)taskTouch(key)}
    return true
  }
  // What shines on the bars just now.
  function light(){
    if(!desk)return null;const e=desk.echo,t=desk.task;
    if(e)return e.light>=0&&!desk.blind?{key:e.light,show:true}:e.phase==='play'&&e.wrong>1?{key:e.list[e.i],faint:true}:null;
    // Nobody has struck anything yet: a soft light goes over the bars, «here!».
    if(desk.mode==='loop'&&!loop.hits.length&&(my()||loop).t>1.2)return {key:floor(time*1.6)%9,faint:true};
    if(t&&t.phase==='go'){const n=t.notes[t.i];return {key:n.key,wait:t.at>=n.at,soon:max(0,min(1,(n.at-t.at)/3))}}
    return null
  }

  // ---- Every step
  function tick(dt){
    if(sat){sat=false;if(!on[me()])enter(me(),PLAY)}
    while(join.length){const h=join.shift();if(!on[h]&&players().length&&mine(h)&&!w.live(h))enter(h,BAND)}
    time+=dt;now.yay=max(0,now.yay-dt);now.huh=max(0,now.huh-dt);
    if(desk&&(!my()||desk.h!==me())){desk=null;out=[];mail=[]}
    for(let i=0;i<queue.length;)if(queue[i].at<=time){const q=queue.splice(i,1)[0];if(on[q.h])strike(q.h,q.key,q.how,{gain:q.gain})}else i++;
    roundTick(dt);
    const some=players().length;
    for(const h of heroes){
      const q=on[h];if(!q)continue;const b=w.body(h);
      if(!b){free(q);delete on[h];if(desk&&desk.h===h)desk=null;continue}
      q.t+=dt;q.hit+=dt;q.boo+=dt;if(q.out){q.out+=dt;q.k=max(0,q.k-dt/.3);if(q.k<=0){off(h,false);continue}}else q.k=min(1,q.k+dt/.4);
      const own=!w.away(b);
      if(own&&!q.out){if(h!==me()&&(w.live(h)||taken(b)||!some||w.other(b))){off(h);continue}}
      else if(!own){q.lost=q.k>=1&&hypot(b.x-spots[q.spot].x,b.z-spots[q.spot].z)>.5?q.lost+dt:0;if(time-q.heard>15||q.lost>1.3){free(q);delete on[h];continue}}
      pose(q,b,dt)
    }
    said+=dt;if(said>3.5){said=0;for(const h of heroes)if(on[h]&&!on[h].out&&mine(h))report(h)}
    if(out.length&&time-outAt>.42)flush();if(mail.length&&time-mailAt>.42)post();
    if(some)invite(dt);
    if(!desk)return;desk.good=max(0,desk.good-dt*2.5);desk.oops=max(0,desk.oops-dt*1.6);
    if(desk.echo)echoTick(dt);else if(desk.task)taskTick(dt)
  }
  // Friends whom nobody plays hear it and come running. Whoever leads them sends them.
  function invite(dt){
    wish+=dt;if(wish<1.2)return;wish=0;if(rounds&&rounds.now&&rounds.now())return;
    for(const h of ['dog','cat','red','girl']){
      const b=w.body(h);if(!b||on[h]||h===me()||!w.here(h)||!w.alone(b)||w.live(h)||taken(b)||w.other(b)||w.aide.busy(h))continue;
      const s=seatFor(BAND,h);if(s<0)return;const p=spots[s];
      w.aide.start(function*(k){yield* k.bring(b,p,2.1,.12,9);if(players().length&&!on[h]&&gap(b,p)<.6){yield;join.push(h)}},h,{name:'tunes'});return
    }
  }
  function* walk(k){const s=seatFor(PLAY,me());if(s<0)return;const p=spots[s],b=w.lead();yield* k.bring(b,p,2.3,.1,8);if(gap(b,p)<.8)sat=true}
  const start=()=>{if(!on[me()])w.play(walk,{soft:true,name:'tunes'})};
  return {on,now,loop,queue,touch,light,mode,pick,leave,blind,clear,filled,players,
    again(){if(!desk)return;const e=desk.echo,t=desk.task;if(e&&e.phase==='play'){e.phase='show';e.t=0;e.k=-1}else if(t)pick(t.id,t.fast)},
    list(){if(desk){desk.task=null;desk.mode='tune'}},board:()=>desk,clock:()=>time,pro:()=>pro.open('tunes'),
    has:b=>!!on[heroOf(b)],busy:()=>!!my(),tick,
    offers(){return on[me()]||seatFor(PLAY,me())<0?none:[{id:players().length?'tunes-join':'tunes-play',label:players().length?'Вместе!':'Играть!',icon:'tunes',at:{x:9.30,z:-2.15},look:{x:9.84,z:-2.02},range:.95,bias:.05,soft:true,scene:walk}]},
    prompt:()=>null,nameless:b=>!!desk&&!!on[heroOf(b)],
    // The space bar of a computer is the drum. Only the cross leads away.
    jump(){if(!my())return false;touch(DRUM);return true},
    tap:()=>!!my(),steer:()=>!!my(),lumps:()=>[{x:9.84,z:-2.02,r:.3}],
    release(){if(my())off(me())},gone(h){if(on[h])off(h,mine(h))},
    greet(){for(const h of heroes)if(on[h]&&!on[h].out&&mine(h))report(h)},
    hear(from,n,i,...v){
      const h=heroes[i];if(!h||mine(h))return;
      if(n===1){
        const [s,role,m,tune]=v;let q=on[h];
        if(!(s>=0)){if(q&&!q.out)q.out=1e-6;return}
        // Two on one place: he who is later in the list looks for another one.
        const there=heroes.find(o=>o!==h&&on[o]&&on[o].spot===s&&!on[o].out);
        if(there&&mine(there)&&(on[there].role===BAND||role===PLAY&&idx(there)>idx(h))){const r=on[there].role,q2=on[there],d=there===me()?desk:null;delete on[there];free(q2);const t=seatFor(r,there,s);if(t<0){if(d)closeDesk();on[there]=q2;off(there)}else{const o=begin(there,t,r);if(o){o.mode=q2.mode;o.tune=q2.tune;o.k=.5}report(there)}}
        else if(there&&mine(there))report(there);
        if(q&&(q.out||q.role!==role||q.spot!==s)){free(q);q=null}if(!q)q=begin(h,s,role);if(q){q.heard=time;q.mode=m;q.tune=tune}
      }else if(n===2){
        const q=on[h];if(!q)return;q.heard=time;const [from_,...list]=v,at=from_/100,k=clocks[h],last=(list[list.length-1]>>5)/100;let shift=k===undefined?1e9:k;
        if(shift+at<time-.1||shift+at>time+1.6)shift=time+.12-at;clocks[h]=shift;
        for(const m of list)if(Number.isInteger(m)&&m>=0&&(m&31)<=VOICE)later(shift+at+(m>>5)/100,h,m&31,'far',.8)
      }else if(n===3){
        const q=on[h];if(!q)return;q.heard=time;loop.idle=0;
        // His stroke gets its place in my round. The first time it need not wait for the whole of it: half a round further is right as well.
        for(const m of v)if(Number.isInteger(m)&&m>=0&&(m&15)<=VOICE&&(m>>4)<STEPS){const s=m>>4;let n=loop.step+1;while(n%8!==s%8)n++;const o=place(h,s,m&15,n);o.soon=n}
      }else if(n===4){if(v[0]>1&&now.yay<.5){now.yay=2.4;emit(v[0]===3?'feast':'bravo',{stars:0,x:stand.x,z:stand.z,far:true})}if(v[0]===3)loop.rest=9}
    },
    // The players in the upper half, seen over the arm of the chair: their faces, their hands, the bars before them.
    view(){
      if(!desk)return null;const a=now.aspect;
      if(a<.8)return {x:9.93,y:1.42,z:-2.86,tx:9.40,ty:-.08,tz:-1.80,fov:66};
      if(a>1.7)return {x:9.93,y:1.36,z:-2.86,tx:9.30,ty:-.14,tz:-1.80,fov:60};
      return {x:9.93,y:1.36,z:-2.86,tx:9.32,ty:.02,tz:-1.80,fov:62}
    },
    menu:()=>[{id:'tunes',title:'Ксилофон',icon:'tunes',at:{x:9.2,z:-1.9},then:start}]
  }
}
