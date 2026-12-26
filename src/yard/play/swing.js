import {floorY} from '../layout.js';
import {clamp,turn} from '../../navigation.js';
import {resetJump} from '../../leap.js';
import {makeSkill} from '../../skill.js';
import {freely} from '../../tickets.js';
import {amateur} from '../../pro.js';
import * as F from './swing-films.js';

// The two swings on their ropes. Any of the four sits down on one, and it is a real pendulum: «Качай!»
// pressed when it is nearly at the back takes it higher, so does a friend who stands behind it and
// pushes in the same moment. The green part of the scale is that moment, and the higher one is the
// narrower it gets. Music is made of good pushes only: each brings the next bar, eight of them the whole
// song, the more in a row the richer it sounds. In the orange it goes flat, beside it the song breaks off.
// In the red, or too often up there, and he flies off in a big arc, head first into something soft.
// Hardly moving one yawns and falls asleep. The arrow is a jump on purpose, best half way up in front,
// and a flag stands where the longest one of the day has ended. «Профи»: ten times at the very top.
// Two side by side in time reach out and clap paws. The stick to the side winds up the ropes.
//
// Every screen lets both swings go by itself. The owner of whoever sits there says when he sits down,
// is pushed or flies off, and now and then how it stands, so that all of them see the same. The body of
// each rider is moved by its owner, see crew.js. No polygons, no page and no sounds in here: they are
// in swing-parts.js, places and poses in swing-films.js.
const {PI,sin,cos,abs,min,max,hypot,exp,floor,atan2}=Math;
const {heroes,rig,zone,W2,W}=F,none=[];
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export const swingMedals=[
  {id:'swing-tune',name:'Певучие качели',hint:'Качайся не низко и не высоко, пока песенка не кончится.',icon:'swing-tune'},
  {id:'swing-fly',name:'Дальний прыжок',hint:'Раскачайся и прыгни стрелкой, когда качели летят вперёд.',icon:'swing-fly'},
  {id:'swing-paws',name:'Лапка в лапку',hint:'Качайтесь рядом в такт и дотянитесь друг до друга.',icon:'swing-paws'}];
// How much one good push gives, what a poor one costs, how far the ropes can be wound up, and from
// how far away the friends come along.
const gain=.16,poor=.03,wound=11.5,call=14,fooling=1.35;
// How long after each other two pushes are still the same beat, on a slow line as well. And how many
// times at the very top make a star of him.
const beat=.95;export const ten=10;
// A jump as far as this is one to be proud of. In paws, as they stand on the flag.
export const farJump=17;

export function makeSwing({walk,nav,season='summer',emit:show=()=>{},tell:post=()=>{},taken=()=>false,tickets=freely,pro=amateur,rounds=null}){
  const winter=season==='winter',{girl,dog,cat}=walk,kit=walk.kit;
  // What follows from a message of somebody else is only told, and a medal only given, in the next step:
  // until then the yard takes everything for an echo of him.
  let hearing=false;const later=[];
  const tell=(...v)=>{if(hearing)later.push(()=>post(...v));else post(...v)},emit=(what,d)=>{if(hearing&&what==='medal')later.push(()=>show(what,d));else show(what,d)};
  // games.js makes a copy of what comes out of here, so everything that changes lives one step deeper.
  const seats=[0,1].map(i=>({i,kind:F.kinds[i],a:.05*(i?-1:1),v:0,A:.05,goal:0,till:0,twist:0,tv:0,peak:0,held:0,show:0,side:0,slack:0,hit:9,h:'',stage:'',t:0,from:null,low:0,sleep:0,yawn:0,joy:0,fear:0,
    huh:9,wob:9,kick:0,brake:0,braking:false,wind:0,trick:-1,tk:0,out:0,meet:rig.x,beat:0,note:0,off:0,hits:0,pusher:null,lost:0,said:0,rope:[0,0,0,0,0,0,0,0],good:0,fix:0,fixv:0,charge:0,row:0,sour:9,hitAt:-9,over:-9,wild:0,m:F.marks(.05)}));
  const air={},knocks={},flags={},jobs={},clear={},now={near:9,aspect:1.33,claps:0,pair:0,pairT:0,clap:9,chord:0,rode:0,time:0,both:-9,duo:0,count:0,most:0,countT:9};
  const game={seats,air,flags,knocks,jobs,now};
  const my={on:'',seat:0,t:0,tug:0,loose:true,stick:0,x:0,z:0,side:0,ahead:0,pushes:0,pro:false,want:false};
  let skill=null;const eased=()=>skill?skill.help:1;
  const pose=F.pose(),spare=F.pose(),spot={x:0,z:0};
  let time=0,film=0,lens=null,last=-1;

  const mine=a=>!!a&&!walk.away(a);
  const me=()=>walk.who==='cat'?walk.skin||'cat':walk.who;
  const body=h=>h==='girl'?girl:h==='dog'?dog:h===(walk.skin||'cat')?cat:walk.mate;
  const lead=()=>walk.who==='cat'?cat:walk.who==='dog'?dog:girl;
  const slot=h=>h===(walk.skin||'cat')?walk.tom:walk.mate;
  const there=h=>{if(h==='girl'||h==='dog')return true;const j=slot(h);return !!j&&j.out&&!j.on&&!j.den};
  const live=h=>h===me()||!!walk.crew&&walk.crew.here(h);
  // Led by the game on this very screen: nobody plays him, and nobody else needs him just now.
  const led=h=>{const a=body(h);return !!a&&mine(a)&&a!==lead()&&there(h)&&!taken(a)&&!walk.due(a)&&!a.perch&&!(walk.tom&&walk.tom.arc&&a===cat)};
  const seatOf=h=>seats.find(s=>s.h===h)||null;
  const riding=h=>{const s=seatOf(h);return !!s&&s.stage!=='go'};
  const played=h=>!!h&&live(h);
  const on=s=>s.stage==='on';
  // Dice of its own: nobody else's walk goes another way because somebody swings.
  let dice=0;const random=()=>{if(!dice)dice=floor(abs(girl.x*7919.3+dog.z*104729.7+cat.x*1299.7+time*15485.9))%2147483646+1;dice=(Math.imul(dice,48271)>>>0)%2147483647||1;return dice/2147483647};
  // The colours of the scale stand still while the mark comes: they change in front only.
  const paint=s=>F.marks(s.A,s.i===my.seat&&(my.on==='ride'||my.on==='push')?eased():1,my.pro&&my.on==='ride'&&s.i===my.seat,s.m);
  const here=(s,more)=>{F.hang(s,0,-rig.board,0,spot);return Object.assign({x:spot.x,y:spot.y,z:spot.z,i:s.i,who:s.h},more)};
  const say=(s,force)=>{if(!on(s)||!mine(body(s.h)))return;s.said=time;tell(2,s.i,heroes.indexOf(s.h),s.a,s.v,s.goal>0&&time<s.till?s.goal:0,s.low,s.twist)};

  // ---- Is my hero free to do it?
  function ready(){
    const a=lead();
    return !my.on&&!air[me()]&&!knocks[me()]&&!walk.over&&mine(a)&&!a.perch&&!a.air&&a.y<.3&&!walk.treasure&&there(me())&&!(walk.tom&&walk.tom.arc&&a===cat)&&!(walk.hunt&&walk.hunt.on)&&!(walk.car&&walk.car.riding())&&!(walk.see&&walk.see.riding())
  }
  // A seat for me: an empty one, or that of a friend whom nobody plays. He gives way.
  const free=s=>!s.h||!played(s.h)&&mine(body(s.h));
  function nearest(p,test=free){return seats.filter(test).sort((a,b)=>(a.h?3:0)-(b.h?3:0)+abs(p.x-F.seatX(a.i))-abs(p.x-F.seatX(b.i)))[0]||null}

  // ---- Down one sits
  function sit(i){
    if(!ready())return false;
    const s=i!==undefined&&free(seats[i])?seats[i]:nearest(lead());if(!s)return false;
    if(walk.busy())walk.stop();if(walk.tom&&walk.tom.on&&walk.who==='cat')walk.tom.alight();
    if(s.h)leaveSeat(s,true);
    begin(s,me(),'go');lead().goal=null;my.pro=my.want;my.want=false;now.count=now.most=0;now.countT=9;skill=makeSkill({random});now.given=my.pro?9:0;my.on='ride';my.seat=s.i;my.t=my.tug=0;my.loose=my.stick<.2;now.rode++;tell(1,s.i,heroes.indexOf(me()),0);
    emit('come',{x:F.seatX(s.i),z:rig.z,who:me()});return true
  }
  function begin(s,h,stage){
    Object.assign(s,{h,stage,t:0,low:0,sleep:0,yawn:0,joy:0,fear:0,slack:0,hits:0,off:0,note:0,brake:0,braking:false,brakeT:0,asleep:false,giddy:0,wind:0,held:0,show:0,tk:0,out:0,good:0,lost:0,wob:9,huh:9,kick:0,charge:0,row:0,sour:9,hitAt:-9,over:-9,wild:0});paint(s)
  }
  // From the ground, up and round, and plump.
  function hop(s,quiet){
    const b=body(s.h);s.stage='hop';s.t=0;s.from={x:b.x,y:max(0,b.y-floorY),z:b.z,h:b.heading};b.goal=null;
    if(!quiet&&mine(b))tell(1,s.i,heroes.indexOf(s.h),1);emit('hop',{who:s.h,x:b.x,y:b.y,z:b.z})
  }
  function getOn(s,dt){
    const b=body(s.h);s.t+=dt;
    if(s.stage==='go'){
      if(!mine(b)){if(s.t>8)leaveSeat(s,false);return}
      const back=b.z<rig.z-.3,p=F.door(s.i,back);
      if(kit.go(b,p,3.2,dt,.16)&&gap(b,p)<.75||s.t>2.6&&gap(b,p)<1.5)hop(s);
      else if(s.t>6)leaveSeat(s,true)
    }else if(s.stage==='hop'&&s.t>=F.HOP){
      s.stage='on';s.t=0;s.v+=.55;s.hit=0;emit('sit',here(s,{chair:s.i===1}));if(mine(b))say(s)
    }
  }
  // Whoever sits there does not any more, without a film.
  function leaveSeat(s,tellIt){
    const h=s.h,b=body(h),up=s.stage!=='go';s.h='';s.stage='';s.goal=0;s.wind=0;s.braking=false;s.t=0;s.low=s.sleep=s.yawn=0;
    // The seat hardly moves after that: it does not come after him.
    if(up){s.v*=.25;s.a*=.35;clear[h]=time+3}
    if(b&&up){bare(b);if(mine(b))ground(b,F.door(s.i,false))}
    if(tellIt&&b&&mine(b))tell(8,s.i,heroes.indexOf(h));
    if(h===me()&&my.on==='ride'){my.on='';if(my.pro){reckon();my.pro=false}}delete jobs[h]
  }
  // On his own feet in a free place near `to`, or near where he is.
  function ground(b,to){
    const p=to||{x:b.x,z:b.z};let q=null;
    for(const k of [0,.25,.5,.8,1.2,1.7,2.3])for(let i=0;i<(k?10:1)&&!q;i++){const s={x:p.x+sin(i*PI/5)*k,z:p.z+cos(i*PI/5)*k};if(nav.valid(s.x,s.z,.24))q=s}
    q=q||{x:rig.x,z:rig.z+1.6};b.x=q.x;b.z=q.z;resetJump(b);b.y=b.floor=floorY;b.air=false;b.v=0;b.pace=b.speed=0;b.goal=null;b.way=[];b.stuck=0;if(b!==girl&&b!==dog){b.flop=b.creep=b.wiggle=b.perk=0;b.low=false}
  }

  // ---- The pendulum
  function sway(s,dt){
    const rider=on(s),coming=!!s.h&&!rider,n=max(1,Math.ceil(dt/.009)),d=dt/n,other=seats[1-s.i];
    // Two on one beam take each other along, if they are nearly in time already.
    // It only turns them a little on their way, so nobody gets any lower by it.
    const pals=rider&&on(other)&&!s.braking&&!other.braking&&s.A>.2&&other.A>.2,late=pals?turn(phase(s),phase(other)):0,k=!pals?0:!played(s.h)?.55:!mine(body(s.h))?.4:played(other.h)?.13:0;
    const D=s.braking?2.6:coming?3.4:rider?.045:.34,shift=clamp(late*1.5,-k,k)*d,sc=cos(shift),ss=sin(shift);
    for(let i=0;i<n;i++){
      let f=-W2*sin(s.a)-D*s.v;
      // Nobody on it: gusts, the seat never quite stops.
      if(!s.h)f+=.32*sin(time*1.9+s.i*2.4)*(.6+.4*sin(time*.33));
      if(s.goal>0){if(time>s.till||s.A>=s.goal)s.goal=0;else f+=(abs(s.v)<.05?(s.a>0?-1:1):s.v>0?1:-1)*min(3.6,1.2+16*(s.goal-s.A))}
      s.v+=f*d;s.a+=s.v*d;
      if(k){const a=s.a,v=s.v;s.a=a*sc+v/W*ss;s.v=v*sc-W*a*ss}
      s.A=F.ampOf(s.a,s.v);
      // Up to there and no further, whatever happens.
      if(s.A>zone.most){s.v*=.985;s.goal=0}
    }
    if(s.fix||s.fixv){const e=1-exp(-dt*7);s.a+=s.fix*e;s.v+=s.fixv*e;s.fix*=1-e;s.fixv*=1-e;if(abs(s.fix)+abs(s.fixv)<.002)s.fix=s.fixv=0}
    // The ropes, wound up by whoever sits there.
    // First he plays the fool with his face to the lens and the seat only wriggles. Who holds the stick
    // longer winds them up.
    if(s.wind&&rider&&(s.held+=dt)<fooling){const to=.42*s.wind*sin(s.held*9)*(1-s.held/fooling*.4);s.tv=(to-s.twist)*9}
    else if(s.wind&&rider){s.tv+=(s.wind*3.6-s.tv)*(1-exp(-dt*5));if(abs(s.twist)>wound&&s.twist*s.wind>0){s.tv=0;if(!s.tight){s.tight=1;emit('tight',here(s))}}}
    else{s.tight=0;s.tv+=(-4.4*clamp(s.twist,-2.4,2.4)-(rider?1.05:1.5)*s.tv)*dt;s.tv=clamp(s.tv,-10,10)}
    s.twist+=s.tv*dt;s.peak=max(s.peak,abs(s.twist));if(abs(s.twist)>wound+.4){s.twist=clamp(s.twist,-wound-.4,wound+.4);s.tv=0}
    if(!s.wind&&s.peak>5&&abs(s.twist)<.8&&abs(s.tv)<3.4){s.peak=0;s.giddy=2.6;if(rider)emit('giddy',here(s))}
    if(!s.wind&&abs(s.twist)<.3&&abs(s.tv)<.3)s.peak=0;
    if(s.giddy>0)s.giddy=max(0,s.giddy-dt)
  }
  const phase=s=>atan2(-s.v/W,s.a);
  // How far back it is just now, for the friends: they look at the seat and not at the scale.
  const backness=s=>clamp(.5-.5*s.a/max(s.A,.13),0,1);
  // What happens to whoever sits there: noises, notes, sleep, joy, fear.
  function feel(s,dt){
    const b=body(s.h),own=mine(b),ease=k=>1-exp(-dt*k),A=s.A,q=s.a>=0?s.v>=0?0:1:s.v<0?2:3;
    s.t+=dt;s.hit+=dt;s.huh+=dt;s.wob+=dt;s.kick*=exp(-dt*1.4);
    // Low for a while: a yawn, another one, and off.
    if(A<zone.low&&!s.braking&&!s.wind&&s.tk<=0&&abs(s.twist)<1)s.low+=dt;else s.low=max(0,s.low-dt*(A>zone.good?9:3));
    const was=s.asleep;s.asleep=s.low>10.4;s.yawn=F.yawnAt(s.low);s.sleep=F.sleepAt(s.low);
    if(s.asleep&&!was)emit('asleep',here(s));if(was&&!s.asleep){s.huh=0;emit('huh',here(s))}
    if(s.low>4.3&&s.low-dt<=4.3||s.low>7.6&&s.low-dt<=7.6)emit('yawn',here(s));
    if(s.asleep){s.a*=1-ease(.5);if(floor(s.low/3.1)!==floor((s.low-dt)/3.1))emit('snore',here(s))}
    const over=time-s.over<4;s.joy+=((A>zone.good&&!over&&!s.braking?s.charge>0?1:.55:0)-s.joy)*ease(2.2);s.fear+=(max(over?1:0,clamp((A-zone.fine)/(zone.off-zone.fine),0,1))-s.fear)*ease(5);
    s.brake+=((s.braking?1:0)-s.brake)*ease(7);
    s.show=max(0,s.show-dt);s.tk=s.show>0&&abs(s.twist)<1.4?min(1,s.tk+dt*4.5):max(0,s.tk-dt*2.6);
    s.slack=max(0,s.slack-dt*2.4);
    if(q!==s.beat){
      const turned=q===1||q===3;s.beat=q;
      if(turned&&A>.12)emit('creak',here(s,{A,front:q===1}));
      if(!turned&&A>.7)emit('rush',here(s,{A}));
      if(s.charge>0&&!s.braking){s.charge--;s.off=0;const n=s.note%F.tune.length,first=leads(s);if(first)now.chord=F.tune[n][1];emit('note',here(s,{n,step:F.tune[n][0],chord:first?F.tune[n][1]:now.chord,second:!first,A,rich:s.row>5?2:s.row>2?1:0}));s.note++;if(n===F.tune.length-1)sung(s)}
      // No push came: the tune waits. For longer: from the beginning of the line.
      else{s.off++;if(s.off===6)s.row=0;if(s.off>11)s.note=floor((s.note%F.tune.length)/8)*8}
      if(q===1){
        paint(s);
        if(A>zone.high){s.slack=1;s.hit=-.18;s.hits++;emit('slack',here(s,{A}))}else s.hits=0;
        if(own&&s.t>1&&(over||A>zone.off||s.hits>3))return launch(s,F.THROWN);
        if(my.pro&&s.h===me())tally(A)
      }
    }
    if(own&&s.braking&&(A<.24||s.brakeT>1.5))return launch(s,F.STEP);
    s.brakeT=s.braking?(s.brakeT||0)+dt:0;
    if(own&&time-s.said>1.2)say(s)
  }
  // Two of them sing: one has the tune, mine if I sit there, the other goes along softly.
  const leads=s=>{const q=seats[1-s.i];return !on(q)||q.joy<.4||(my.on==='ride'||my.on==='push'?my.seat===s.i:s.i===0)};
  // The whole tune, from the first note to the last one.
  function sung(s){
    emit('sung',here(s));if(s.h!==me()&&!(my.on==='push'&&my.seat===s.i&&my.pushes>2))return;
    emit('medal',{id:'swing-tune'});my.pushes=0;
    // From the first note to the last without a wrong one: that is what opens the harder one.
    if(s.h===me()&&!s.sour)pro.grant('swing','Качели','swing-ride');s.sour=0
  }
  // «Профи»: how often in a row it has been up there. Not high enough once, and it begins anew.
  function tally(A){
    if(A>=zone.proud){now.count++;now.countT=0;now.most=max(now.most,now.count);const s=seats[my.seat];emit('count',here(s,{n:now.count}));if(now.count===ten)emit('ten',here(s,{first:!(pro.best('swing')>=ten)}))}
    else if(now.count){reckon();emit('lost',here(seats[my.seat],{n:now.count}));now.count=0}
  }
  const reckon=()=>{if(now.most&&pro.record('swing',now.most))emit('best',{n:now.most,x:rig.x,y:1,z:rig.z})};

  // ---- Higher! `q` 0…1 is how good the moment was.
  function heave(s,q,by){
    const A=s.A,from=s.asleep?.5:A,to=min(zone.top,max(.22,from+(from<.45?gain:from<.85?.13:.10)*(my.pro&&s.h===me()&&A<.85?1.35:1)*q));
    if(s.low>3)s.low=0;s.goal=max(to,time<s.till?s.goal:0);s.till=time+1.3;s.kick=q;s.good++;emit('up',here(s,{q,by:by||s.h,A}))
  }
  const grade=s=>s.asleep||s.A<.15?2:F.gradeOf(F.beatOf(s),s.m);
  // Just right: the next bar, and the other one beside him in the same beat makes a chord of it.
  function exact(s,by){
    if(!(s.note%F.tune.length))s.sour=0;s.charge=min(5,s.charge+4);s.off=0;s.row++;s.wild=0;s.hitAt=time;s.over=-9;
    emit('exact',here(s,{row:s.row,chord:F.tune[s.note%F.tune.length][1],by:by||s.h}));
    const q=seats[1-s.i];if(on(s)&&on(q)&&time-q.hitAt<beat&&time-now.both>1.5){now.duo=time-now.both<4?now.duo+1:1;now.both=time;emit('both',{x:rig.x,y:1.1,z:rig.z+.2,n:now.duo,chord:F.tune[s.note%F.tune.length][1]})}
  }
  // Nearly: half a push and a bent note. Beside it: the song breaks off.
  function flat(s,much){s.sour++;s.row=0;if(much){s.charge=0;s.note=floor((s.note%F.tune.length)/8)*8}else{s.charge=min(2,s.charge);if(s.A>1){s.slack=1;s.hit=-.18}}}
  // In the red, or too often: up it goes, and in front he is on his own.
  function overdo(s){s.over=time;s.goal=zone.most-.02;s.till=time+2;s.kick=1;s.wob=9;flat(s,true);emit('over',here(s,{A:s.A}))}
  function pump(){
    const s=seats[my.seat];if(!on(s)||s.h!==me())return true;
    if(s.asleep){s.pumpAt=time;s.low=0;heave(s,1);say(s);return true}
    if(s.braking){s.braking=false;return true}
    if(time-s.over<4)return true;
    const g=grade(s),since=time-(s.pumpAt||-9),hasty=time-(s.badAt||-9)<1.3,high=s.A>.92;
    // A finger that bounces. And once for every time it comes back: up there more is too much.
    if(since<.35)return true;
    if(since<1.5){if(!high)s.badAt=time;else if(++s.wild>2){overdo(s);tell(11,s.i,3,s.note,0)}else if(s.wild>1){s.slack=.7;emit('rattle',here(s))}return true}
    // Whoever only hammers on the button gets half way up, no further and not off either.
    if(g===3&&(high||!hasty)){s.pumpAt=time;skill.done(false);overdo(s);tell(11,s.i,3,s.note,0)}
    else if(g===2){s.pumpAt=time;if(!hasty){skill.done(true);exact(s);tell(11,s.i,2,s.note,s.row)}heave(s,hasty?.4:1);say(s)}
    else if(g===1&&time>s.till-.35){s.pumpAt=time;if(!hasty){skill.done(false);flat(s);emit('near',here(s));tell(11,s.i,1,s.note,0)}s.badAt=time;heave(s,hasty?.3:.5);say(s)}
    else{
      s.badAt=time;
      if(time-(s.missAt||-9)>1){s.missAt=time;skill.done(false);flat(s,true);s.wob=0;s.tv+=(s.i?-1:1)*1.7;s.v*=1-poor;emit('miss',here(s));tell(5,s.i,0,-1)}
    }
    return true
  }

  // ---- Off!
  function launch(s,kind,film=-1){
    const h=s.h,b=body(h);if(!on(s)||!b)return false;
    let n=0;if(kind===F.THROWN){n=floor(random()*3);if(n===last)n=(n+1)%3;if(film>=0)n=film;last=n}
    // Thrown off one always ends in the soft place, only a jump may go beyond it.
    F.fresh(spare);F.seated(s,h,spare);const x0=spare.x,z0=spare.z,far=kind===F.JUMP?F.carry(s.a,s.v):kind===F.THROWN?rig.z+[2.9,2.6,2.3][n]+[1.6,1.4,1.1][n]*random()-z0:kind===F.STEP?.55:0;
    // Down the lane, into its middle the further he goes, and not onto a friend.
    const lane=F.seatX(s.i)+(rig.x-F.seatX(s.i))*.62*clamp((far-1.6)/2,0,1),slide=kind===F.THROWN?[1.2,.95,1.55][n]:0;
    let z1=kind===F.SLIP?clamp(z0,rig.z-.2,rig.z+.55):min(z0+far,rig.z+7.1-slide),x1=lane;if(kind!==F.SLIP)z1=max(z1,rig.z+1.14);
    if(kind!==F.SLIP){let best=9e9;for(const k of [0,.35,-.35,.65,-.65,.95,-.95]){const p={x:lane+k,z:z1+slide};let c=abs(k);if(!nav.valid(p.x,p.z,.27))c+=20;for(const q of heroes){const a=body(q);if(q!==h&&a&&there(q)&&!riding(q)&&gap(a,p)<.7)c+=5}if(c<best){best=c;x1=p.x}}}
    if(mine(b))tell(3,s.i,heroes.indexOf(h),kind+10*n,x1,z1,s.a,s.v);
    fly(s,h,kind,n,x0,z0,x1,z1);return true
  }
  function fly(s,h,kind,n,x0,z0,x1,z1){
    F.fresh(spare);F.seated(s,h,spare);
    const f=air[h]=F.flight(h,s.i,kind,n,x0,max(0,spare.y),z0,s.a,x1,z1,kind===F.SLIP?F.returns(s.a,s.v):0);f.score=F.score(f);
    if(kind===F.JUMP)f.paws=F.paws(z1);
    if(h===me()&&my.pro){reckon();my.pro=false;my.again=true}
    s.charge=0;s.over=-9;s.h='';s.stage='';s.t=0;s.goal=0;s.wind=0;s.braking=false;s.low=s.sleep=0;delete jobs[h];
    // The empty seat goes on, but not for long.
    if(h===me()){my.on='fly';my.t=0}
    emit('off',{who:h,x:x0,y:f.y0+.4,z:z0,kind,n,i:s.i})
  }
  function soar(dt){
    for(const h of heroes){
      const f=air[h];if(!f)continue;const b=body(h),was=f.t;f.t+=dt;
      if(!b||!there(h)||!mine(b)&&!live(h)){delete air[h];if(b)bare(b);continue}
      for(const [t,what] of f.score)if(was<t&&f.t>=t){F.fresh(spare);F.flying(f,spare,winter);emit('film',{cue:what,who:h,x:spare.x,y:spare.y,z:spare.z,kind:f.kind,n:f.n})}
      if(was<f.T&&f.t>=f.T&&f.kind===F.JUMP)flag(h,f);
      if(f.t>=f.end){
        F.fresh(spare);F.flying(f,spare,winter);const p={x:spare.x,z:spare.z};delete air[h];bare(b);if(mine(b))ground(b,f.kind===F.SLIP?{x:F.seatX(f.i),z:rig.z+1.2}:p);
        if(h===me()&&my.on==='fly'){my.on=f.kind===F.STEP?'':'after';my.t=0}
      }
    }
  }
  // The flag of each of them stands where his longest jump has ended.
  function flag(h,f){
    const best=!flags[h]||f.paws>flags[h].paws;if(f.paws<7)return;
    if(best)flags[h]={paws:f.paws,x:F.edge[h],z:f.z1,t:0};
    emit('far',{who:h,paws:f.paws,best,x:f.x1,z:f.z1});
    if(h===me()&&best&&mine(body(h)))tell(9,heroes.indexOf(h),f.paws,flags[h].z);
    if(h===me()&&f.paws>=farJump)emit('medal',{id:'swing-fly'})
  }
  // The arrow. Forwards it is a jump, any other time it is a joke.
  function leap(){
    const s=seats[my.seat];if(!on(s)||s.h!==me())return true;
    if(s.asleep)return pump();
    return launch(s,s.A<.2?F.STEP:s.v>-.12&&s.a>-.12||s.a>.72*s.A&&s.a>.3?F.JUMP:F.SLIP)
  }

  // ---- Behind it: whoever pushes. `p` lies on the seat: {h,t,k,miss,z,n}.
  function stand(s,h){s.pusher={h,t:0,k:9,miss:9,z:body(h)?body(h).z:rig.z-1.4,n:0}}
  function push(s,q){
    const p=s.pusher;if(!p)return;p.n++;
    if(q>0){p.k=0;if(on(s)&&q>=4)overdo(s);else if(on(s)){if(q>=1)exact(s,p.h);else flat(s);heave(s,q,p.h)}else{s.goal=max(.42,min(.7,s.A+.2));s.till=time+1.2}emit('shove',here(s,{by:p.h,q}))}
    else{p.miss=0;emit('air',{who:p.h,x:F.seatX(s.i),y:.5,z:p.z})}
  }
  function shove(){
    const s=seats[my.seat],p=s.pusher;if(!p||p.h!==me()||p.t<.25||p.k<.8||p.miss<1.1)return true;
    // Nobody up there: a friend comes along, and meanwhile the empty one gets a push.
    const g=grade(s),q=!on(s)&&g>1?1:g===3?4:g===2?1:g===1?.5:0;if(skill)skill.done(g===2);push(s,q);my.pushes+=q>0&&q<4?1:0;tell(4,s.i,heroes.indexOf(me()),q);return true
  }
  function help(i){
    const s=i!==undefined?seats[i]:nearest(lead(),s=>s.h!==me()&&!s.pusher);
    if(!s||s.pusher||!ready())return false;
    if(walk.busy())walk.stop();if(walk.tom&&walk.tom.on&&walk.who==='cat')walk.tom.alight();
    my.on='push';my.seat=s.i;my.t=my.tug=0;my.loose=my.stick<.2;my.pushes=0;my.pro=my.want=false;skill=makeSkill({random});stand(s,me());tell(7,s.i,heroes.indexOf(me()),1);emit('behind',{x:F.seatX(s.i),z:rig.z-1.4,who:me()});return true
  }
  function stepBack(s,tellIt=true){
    const p=s.pusher;s.pusher=null;if(!p)return;const b=body(p.h);if(b)bare(b);
    if(b&&mine(b)){if(tellIt)tell(7,s.i,heroes.indexOf(p.h),0);if(!nav.valid(b.x,b.z,.2))ground(b,F.door(s.i,true));else{b.y=b.floor=floorY;b.goal=null;b.way=[]}}
    clear[p.h]=time+1.6;if(p.h===me()&&my.on==='push')my.on=''
  }
  function shoving(s,dt){
    const p=s.pusher,b=body(p.h);p.t+=dt;p.k+=dt;p.miss+=dt;
    if(!b||!there(p.h)||!mine(b)&&!live(p.h)||p.h===s.h){stepBack(s,false);return}
    const to=F.behind(s,p.h);p.z+=clamp((to-p.z)*(1-exp(-dt*6)),-1.7*dt,1.7*dt);
    // The seat comes back and nobody has taken care: bump.
    if(mine(b)&&p.k>.7&&p.miss>.45&&p.miss<1.0&&s.A>.45&&s.a<-.75*s.A){knock(p.h,-1,s);stepBack(s)}
  }

  // ---- Nobody walks through a flying seat
  const tall={girl:1.12,dog:.72,cat:.36,red:.36};
  function knock(h,way,s,x,z){
    const b=body(h);if(!b||knocks[h])return;let dz=way*.85;while(abs(dz)>.1&&!nav.valid(b.x,b.z+dz,.24))dz*=.8;if(abs(dz)<=.1)dz=0;
    knocks[h]={h,t:0,x:b.x,z:b.z,dz,h0:b.heading};if(mine(b)){tell(10,heroes.indexOf(h),way);b.goal=null}
    if(h===me()&&my.on){my.on=''}if(s)s.v*=.72;emit('bump',{who:h,x:b.x,y:tall[h]*.6,z:b.z,me:h===me()})
  }
  function bumps(dt){
    for(const s of seats)if(abs(s.v)*rig.L>.75&&s.A>.38){
      F.hang(s,0,-rig.board-(on(s)?.22:.04),0,spot);const way=s.v>0?1:-1;
      for(const h of heroes){
        const b=body(h);if(!b||!mine(b)||!there(h)||h===s.h||air[h]||knocks[h]||riding(h)||s.pusher&&s.pusher.h===h||b.perch||b.y>.4||time<(clear[h]||0))continue;
        const x=abs(b.x-spot.x),z=(b.z-spot.z)*way;if(x>.40||z<-.12||z>.40)continue;
        if(spot.y<tall[h]+b.y&&!taken(b)){knock(h,way,s);break}
        // Whoever is small enough feels the wind and pulls in his ears.
        if(tall[h]<.5&&spot.y<.95&&time-(b.duckAt||-9)>.8){b.duckAt=time;emit('duck',{who:h,x:b.x,y:.3,z:b.z})}
      }
    }
    for(const h of heroes){const k=knocks[h];if(!k)continue;const b=body(h);k.t+=dt;if(!b||!there(h)||k.t>=F.KNOCK){delete knocks[h];if(b){F.fresh(spare);if(k.t>=F.KNOCK)F.bumped(Object.assign(k,{t:F.KNOCK}),spare);bare(b);if(mine(b))ground(b,k.t>=F.KNOCK?{x:spare.x,z:spare.z}:null)}}}
  }

  // ---- Side by side, in time: out go the paws, and clap
  function together(dt){
    const [p,q]=seats,ok=on(p)&&on(q)&&!p.asleep&&!q.asleep&&!p.braking&&!q.braking&&p.A>.40&&q.A>.40&&p.A<zone.high+.06&&q.A<zone.high+.06&&abs(p.twist)<1&&abs(q.twist)<1&&abs(p.A-q.A)<.42&&abs(turn(phase(p),phase(q)))<.52;
    now.pair=ok?now.pair+dt:0;now.pairT=ok?0:now.pairT+dt;if(now.pairT>4)now.claps=0;now.clap+=dt;
    const u=p.a/max(.2,p.A),want=now.pair>1.1&&p.v>0&&u>-.78&&u<.42?1:0;
    for(const s of seats){
      s.out+=(want-s.out)*(1-exp(-dt*(want?8:6)));if(s.out<.003)s.out=0;const lean=on(s)?(s.i?-1:1)*(s.h==='girl'?.29:.36)*(now.pair>.6?.35+.65*s.out:s.out):0;s.side+=(lean-s.side)*(1-exp(-dt*5));
      if(on(p)&&on(q))s.meet=F.meetX(p.h,q.h)
    }
    if(want&&p.a>=0&&!now.met){now.met=true;if(mine(body(p.h))){clapped(now.claps+1);tell(6,now.claps)}}
    if(p.v<0)now.met=false
  }
  function clapped(n){
    now.claps=n;now.clap=0;const [p,q]=seats;emit('clap',{x:p.meet,y:1.02,z:rig.z+.12,n});
    if(n===3&&(p.h===me()||q.h===me()))emit('medal',{id:'swing-paws'})
  }

  // ---- The friends whom nobody plays. One pushes, one takes the other swing, the rest look on. Has
  // the one up there fallen asleep, somebody comes on tiptoe from behind.
  const handy=['girl','dog','cat','red'];
  function friends(dt){
    const s=my.on==='ride'||my.on==='push'?seats[my.seat]:null;
    if(!s||my.on==='ride'&&s.stage==='go'&&s.t<.2){for(const h in jobs)endJob(h);return}
    const list=handy.filter(h=>h!==me()&&(jobs[h]||led(h)&&gap(body(h),rig)<call&&!air[h]&&!knocks[h])&&body(h)&&mine(body(h))&&body(h)!==lead());
    for(const h of Object.keys(jobs))if(list.indexOf(h)<0)endJob(h);
    const other=seats[1-s.i],nobody=!s.pusher||!played(s.pusher.h),spots=[];
    let helper='',partner='';
    if(my.on==='ride'){
      // Somebody already pushes or sits there: he goes on with it.
      const lone=list.length===1,sleepy=s.low>11.6;
      helper=nobody?list.find(h=>jobs[h]&&jobs[h].kind==='push')||'':'';
      if(!helper&&nobody&&on(s)&&(sleepy||now.given<3&&s.t>.4))helper=list.find(h=>!seatOf(h))||(sleepy?list[0]:'')||'';
      if(helper&&!jobs[helper]&&!sleepy&&now.given>=3)helper='';
      partner=!other.h?list.find(h=>h!==helper&&(!lone||now.given>=3&&s.t>4))||'':other.h&&list.indexOf(other.h)>=0?other.h:'';
      if(partner===helper)partner=''
    }else{
      // I stand behind: somebody has to sit there.
      partner=s.h&&list.indexOf(s.h)>=0?s.h:'';if(!s.h)partner=list.find(h=>!seatOf(h))||list[0]||''
    }
    list.forEach((h,k)=>{
      const kind=h===helper?'push':h===partner?'sit':seatOf(h)?'sit':'watch',was=jobs[h];
      if(!was||was.kind!==kind){if(was)endJob(h);jobs[h]={kind,t:0,seat:kind==='sit'&&my.on==='push'?s.i:kind==='sit'?seatOf(h)?seatOf(h).i:other.i:s.i,n:0}}
    });
    let place=0;for(const h of list){const j=jobs[h];if(!j)continue;j.t+=dt;
      // First he has to come down from the other swing.
      if(j.kind!=='sit'&&(riding(h)||air[h]))continue;
      if(j.kind==='push')helps(h,j,s,dt);else if(j.kind==='sit')rides(h,j,dt);else looksOn(h,j,s,place++,dt)}
  }
  function endJob(h){
    const j=jobs[h];delete jobs[h];if(!j)return;const s=seatOf(h);
    if(j.kind==='push')for(const q of seats)if(q.pusher&&q.pusher.h===h)stepBack(q);
    if(j.kind==='sit'&&s){if(on(s)){if(s.A<.4)launch(s,F.STEP);else s.braking=true}else leaveSeat(s,true)}
    const b=body(h);if(b&&!air[h]&&!riding(h)&&!knocks[h]){if(b.fun&&b.fun.swing)bare(b)}
  }
  function helps(h,j,s,dt){
    const b=body(h),p=s.pusher,sneak=s.low>10;
    if(!p){
      const to={x:F.seatX(s.i),z:rig.z-1.42};
      if(kit.go(b,to,sneak&&gap(b,to)<2.4?1.1:3.1,dt,.16)||j.t>5&&gap(b,to)<1){stand(s,h);tell(7,s.i,heroes.indexOf(h),1)}
      else if(j.t>11){now.given=3;endJob(h)}
      return
    }
    if(p.h!==h||p.t<.45)return;
    if(sneak){if(p.t>1.0){s.low=0;s.asleep=true;emit('boo',{who:h,x:b.x,y:.6,z:b.z});push(s,2.3);say(s);tell(4,s.i,heroes.indexOf(h),2.3);now.given=2}return}
    // Each time it comes back, three times. After that one has to do it oneself.
    if(p.k>1.4&&(s.A<.15?p.t>.8:s.a<-.86*s.A&&s.v>=0)&&s.goal<=0){if(now.given>=3||s.A>.72){now.given=3;endJob(h);return}now.given++;push(s,1.35);say(s);tell(4,s.i,heroes.indexOf(h),1.35)}
  }
  function rides(h,j,dt){
    const s=seats[j.seat],b=body(h);
    if(s.h&&s.h!==h){endJob(h);return}
    if(!s.h){if(j.t<(j.n?1.1:.5))return;if(s.lent&&time-s.lent<1)return;begin(s,h,'go');b.goal=null;tell(1,s.i,heroes.indexOf(h),0);j.n++;return}
    if(!on(s)||my.on==='push'&&my.seat===s.i)return joking(s,j,dt);
    // Beside me he keeps up with me, so that our paws can meet.
    const q=seats[1-s.i],want=on(q)&&!q.asleep?clamp(q.A,.5,.95):.7;
    if(s.t>1&&s.goal<=0&&s.A<want-.05&&(s.A<.15||backness(s)>.86&&s.v>=0)&&time-(s.pumpAt||-9)>1){s.pumpAt=time;s.goal=min(want,s.A+gain);s.till=time+1.3;s.low=0;s.kick=.8;exact(s);tell(11,s.i,2,s.note,s.row);say(s)}
    joking(s,j,dt)
  }
  // A joke with his face to the lens.
  function fool(s,n){s.trick=n;s.held=0;s.show=1.75;s.low=0;emit('fool',here(s,{n}))}
  // Now and then he plays the fool up there.
  function joking(s,j,dt){
    if(!on(s))return;j.fool=(j.fool===undefined?5+3*random():j.fool)-dt;
    if(j.fool<0&&s.joy>.6){j.fool=8+6*random();fool(s,(s.trick+1)%3);tell(5,s.i,7,s.trick)}
  }
  function looksOn(h,j,s,k,dt){
    const b=body(h),p=F.watch[k%3];if(kit.go(b,p,2.6,dt,.25)){kit.rest(b,dt);kit.face(b,{x:rig.x,z:rig.z},dt,5);j.there=true}else j.there=false;
    // They clap when it sings.
    if(j.there&&h==='girl'&&s.joy>.8&&floor(j.t/4)!==floor((j.t-dt)/4)){b.cheer=1;emit('cheer',{who:h,x:b.x,y:.9,z:b.z})}
  }

  // ---- What of a pose belongs to the body, and what is only drawn over it
  function wear(b,o){
    b.fun=Object.assign(b.fun&&b.fun.swing?b.fun:{swing:1},o.f);b.tilt=o.tilt;b.bank=o.bank;b.tumble=o.tumble;
    const x=b.fx&&b.fx.swing?b.fx:b.fx={swing:1,white:0,snow:0,spray:0,dizzy:0};x.white=winter?o.white:0;x.snow=winter?o.snow:0;x.spray=winter&&o.spray>0&&o.spray<1?o.spray:0;x.dizzy=o.dizzy;
    if(b!==girl&&b!==dog){b.flop=o.flop;b.creep=o.creep;b.wiggle=o.wiggle;b.perk=o.perk;b.low=o.flop>.3}
  }
  const bare=b=>{if(!b)return;if(b.fun&&b.fun.swing)b.fun=null;if(b.fx&&b.fx.swing)b.fx=null;b.tilt=b.bank=b.tumble=b.sink=0;if(b!==girl&&b!==dog){b.flop=b.creep=b.wiggle=b.perk=0;b.low=false}};
  function put(b,o){
    b.x=o.x;b.z=o.z;b.y=max(0,o.y)+floorY;b.sink=max(0,o.sink||0);b.heading=o.h;b.floor=floorY;b.pace=o.pace;b.speed=clamp(o.pace/2.42,0,1);b.air=false;b.v=o.air?o.v||.01:0;b.windup=0;b.impact=o.impact||0;b.goal=null;if(b.way&&b.way.length)b.way=[]
  }
  // How h looks at this moment. Nothing: he goes on his own feet.
  function shape(h,o){
    const f=air[h],s=seatOf(h);if(!f&&!knocks[h]&&!(s&&s.stage!=='go')&&!seats.some(q=>q.pusher&&q.pusher.h===h))return null;
    F.fresh(o);if(f)return F.flying(f,o,winter);
    if(knocks[h])return F.bumped(knocks[h],o);
    if(s&&s.stage!=='go'){F.seated(s,h,o);if(s.stage==='hop'&&s.from)F.hopOn(s,h,o);o.dizzy=s.giddy>0?min(1,s.giddy):0;if(o.dizzy){o.f.hz+=.3*sin(time*6)*o.dizzy;o.f.wide=max(o.f.wide,.6*o.dizzy)}for(let i=0;i<8;i++)s.rope[i]=o.rope[i];return o}
    for(const q of seats)if(q.pusher&&q.pusher.h===h){F.pushing(q.pusher,q,o);return o}
    return null
  }

  // ---- Every step
  function tick(dt,push2=0,input=null){
    if(!(dt>0))return;
    while(later.length)later.shift()();
    time+=dt;now.time=time;my.stick=push2;my.x=input&&push2>.02?input.x:0;my.z=input&&push2>.02?input.z:0;if(push2<.2)my.loose=true;
    now.near=gap(lead(),rig);
    // A game for everybody begins: whoever takes part comes down.
    const round=rounds&&rounds.now();if(round&&round.key!=='end')for(const h of heroes)if(mine(body(h))&&round.in(h)&&(my.on&&h===me()||seatOf(h)||air[h]||seats.some(q=>q.pusher&&q.pusher.h===h))){release();break}
    // I play somebody now who sits there already or stands behind it: from here on it is me who does it.
    if(!my.on&&mine(lead())){const h=me(),s=seatOf(h),p=seats.find(q=>q.pusher&&q.pusher.h===h);if(s||p){my.on=s?'ride':'push';my.seat=(s||p).i;my.t=my.tug=0;my.loose=push2<.2;delete jobs[h];now.given=9}else if(air[h])my.on='fly'}
    if(my.on)my.t+=dt;
    // Nobody anywhere near and all of it at rest: only the wind.
    for(const s of seats){
      if(s.h){const b=body(s.h);if(!b||!there(s.h)||!mine(b)&&!live(s.h)){leaveSeat(s,false)}}
      sway(s,dt);
      if(s.h&&!on(s))getOn(s,dt);else if(s.h)feel(s,dt);
      if(s.pusher)shoving(s,dt)
    }
    steer(dt);friends(dt);together(dt);soar(dt);bumps(dt);
    for(const s of seats){
      if(!on(s))for(let i=0;i<8;i++)s.rope[i]*=.9;
      // Somebody of mine is still up there though I am gone: he comes down by himself.
      if(on(s)&&mine(body(s.h))&&s.h!==me()&&!jobs[s.h]&&!s.braking&&s.t>1)s.braking=true
    }
    for(const h of heroes){
      const b=body(h);if(!b)continue;const o=there(h)?shape(h,pose):null;
      if(o){if(mine(b))put(b,o);wear(b,o)}
      else if(jobs[h]&&jobs[h].kind==='watch'&&jobs[h].there){F.fresh(pose);b.kindOf=h;F.watching(b,seats[jobs[h].seat],pose,time);wear(b,pose)}
      else if(b.fun&&b.fun.swing)bare(b)
    }
    for(const h in flags)flags[h].t+=dt;
    shoot(dt)
  }
  // The stick: to the side one plays the fool, ahead or back one puts the feet down.
  function steer(dt){
    const s=seats[my.seat];
    if(my.on==='ride'){
      if(s.h!==me()){my.on='';return}
      if(s.stage==='go'){my.tug=my.stick>.35?my.tug+dt:0;if(my.tug>(my.loose?.32:1.7)){leaveSeat(s,true);emit('cancel',{})}return}
      const y=lens?lens.yaw:0,side=my.x*cos(y)+my.z*sin(y),ahead=my.x*sin(y)-my.z*cos(y),dir=my.loose&&my.stick>.35&&abs(side)>abs(ahead)*1.05?side>0?1:-1:0;
      if(dir!==s.wind&&on(s)){if(dir&&!s.wind)fool(s,(s.trick+1)%3);s.wind=dir;tell(5,s.i,dir,s.trick)}
      my.tug=my.loose&&my.stick>.55&&!dir?my.tug+dt:0;if(my.tug>.42&&on(s)&&!s.braking){s.braking=true;emit('brake',here(s));tell(5,s.i,9,s.trick)}
    }else if(my.on==='push'){
      if(!s.pusher||s.pusher.h!==me()){my.on='';return}
      my.tug=my.stick>.35?my.tug+dt:0;if(my.tug>(my.loose?.26:1.6))stepBack(s)
    }else if(my.on==='after'){
      if(my.stick>.3&&(my.loose||my.t>.5)||my.t>3.2)my.on='';else kit.rest(lead(),dt)
    }
    if(my.on!=='ride'&&my.on!=='push')now.given=0
  }

  // ---- The heroes of the others: on the swing as it is on this very screen
  const strayed=(q,b,x,z,far)=>{if(hypot(b.x-x,b.z-z)<far)q.lost=0;else if(!q.lost)q.lost=time;return q.lost>0&&time-q.lost>1};
  function fit(b,h){
    if(mine(b))return;const s=seatOf(h),f=air[h],p=seats.find(q=>q.pusher&&q.pusher.h===h);
    if(s&&s.stage!=='go'&&strayed(s,b,F.seatX(s.i),rig.z,3.4)){leaveSeat(s,false);return}
    if(f&&strayed(f,b,f.x1,f.z1,9)){delete air[h];bare(b);return}
    if(p&&!s&&p.pusher.t>1.2&&strayed(p.pusher,b,F.seatX(p.i),p.pusher.z,2.2)){stepBack(p,false);return}
    if(knocks[h]&&!f&&!s)return;
    const o=shape(h,spare);if(o)put(b,o)
  }

  // ---- What the others say
  // Two of them behind one swing: as with the seat, a player before a friend of the game, then the first
  // in the row. False: he who stands there already is mine and stays.
  function behindIt(s,who){
    const p=s.pusher;if(p&&p.h===who)return true;
    if(p){if(mine(body(p.h))&&played(p.h)&&heroes.indexOf(p.h)<heroes.indexOf(who))return false;stepBack(s)}
    stand(s,who);return true
  }
  function hear(...v){hearing=true;try{heard(...v)}finally{hearing=false}}
  function heard(h,kind,...v){
    const s=seats[v[0]],who=heroes[v[1]],b=who&&body(who);
    if(kind===1||kind===2){
      if(!s||!b||mine(b))return;const steps=kind===2;
      if(s.h&&s.h!==who){
        // Two on one seat. Whoever is played goes before a friend of the game, who already sits before
        // who is on his way, then the first in the row.
        const a=body(s.h),rank=(q,up)=>(played(q)?0:100)+(up?0:10)+heroes.indexOf(q);
        if(mine(a)&&rank(who,steps)>rank(s.h,on(s)))return;
        const own=s.h===me()&&my.on==='ride';leaveSeat(s,true);if(own){const q=seats[1-s.i];if(!q.h){begin(q,me(),'go');my.on='ride';my.seat=q.i;my.t=0;tell(1,q.i,heroes.indexOf(me()),0)}}
      }
      const old=seatOf(who);if(old&&old!==s)leaveSeat(old,false);
      if(air[who]&&steps)return;
      if(!s.h)begin(s,who,'go');
      if(!steps){if(v[2]===1&&s.stage==='go')hop(s,true);return}
      if(!on(s)){s.stage='on';s.t=max(s.t,1);s.lost=0;s.a=v[2];s.v=v[3];s.A=F.ampOf(s.a,s.v)}
      // As it stands there. Is it only a little off, nobody sees it being put right.
      s.fix=turn(s.a,v[2]);s.fixv=v[3]-s.v;
      // Beside me: what he says is a moment old. Is he nearly in time, he keeps the time that he has on
      // this screen, or two on a slow line would never meet: only how high he goes is put right.
      const q=seats[1-s.i],A=F.ampOf(v[2],v[3]);
      if(on(q)&&mine(body(q.h))&&s.A>.15&&A>.15&&abs(turn(phase(s),atan2(-v[3]/W,v[2])))<1.25){s.fix=s.a*(A/s.A-1);s.fixv=s.v*(A/s.A-1)}
      if(v[4]>0){if(!(s.goal>0))emit('up',here(s,{q:1,by:who,A:s.A}));s.goal=v[4];s.till=time+1.2}
      if(v[5]<s.low-2)s.low=0;else s.low=max(s.low*.5,v[5]);if(abs(v[6]-s.twist)>.6)s.twist+=(v[6]-s.twist)*.7
    }else if(kind===3){
      if(!s||!b||mine(b))return;if(s.h!==who){if(!air[who]&&!s.h)begin(s,who,'on');else if(s.h!==who)return}
      s.stage='on';s.a=v[5];s.v=v[6];s.fix=s.fixv=0;F.fresh(spare);F.seated(s,who,spare);fly(s,who,v[2]%10,floor(v[2]/10),spare.x,spare.z,v[3],v[4])
    }else if(kind===4){
      if(!s||!b||mine(b)||!behindIt(s,who))return;
      if(v[2]>2&&v[2]<3)s.asleep=true;push(s,v[2]);if(on(s)&&mine(body(s.h)))say(s)
    }else if(kind===5){
      if(!s||!s.h||mine(body(s.h)))return;const dir=v[1];
      if(v[2]<0){flat(s,true);s.wob=0;s.tv+=(s.i?-1:1)*1.7;emit('miss',here(s));return}
      if(dir===9){s.braking=true;s.wind=0;emit('brake',here(s));return}
      if(dir&&!s.wind)fool(s,v[2]);s.wind=dir===7?0:dir
    }else if(kind===11){
      // How good it was, so that the music is the same everywhere: 3 red, 2 green, 1 orange.
      if(!s||!s.h||mine(body(s.h))||!on(s))return;s.note=max(0,floor(v[2]))%F.tune.length;
      if(v[1]===3)overdo(s);else if(v[1]===2){exact(s);s.row=max(1,floor(v[3]))}else{flat(s);emit('near',here(s))}
    }else if(kind===6)clapped(v[0]);
    else if(kind===7){if(!s||!b||mine(b))return;if(v[2])behindIt(s,who);else if(s.pusher&&s.pusher.h===who)stepBack(s,false)}
    else if(kind===8){if(s&&s.h===who&&b&&!mine(b))leaveSeat(s,false)}
    else if(kind===9){const q=heroes[v[0]];if(q&&(!flags[q]||v[1]>flags[q].paws))flags[q]={paws:v[1],x:F.edge[q],z:v[2],t:9}}
    else if(kind===10){const q=heroes[v[0]],a=q&&body(q);if(a&&!mine(a))knock(q,v[1],null)}
  }
  // Whoever comes in the middle of it sees it as well.
  function gone(h){for(const s of seats){if(s.h===h)leaveSeat(s,false);if(s.pusher&&s.pusher.h===h)stepBack(s,false)}if(air[h]){delete air[h];const b=body(h);bare(b);if(b&&mine(b))ground(b)}}
  function greet(){
    for(const s of seats){if(on(s))say(s);if(s.pusher&&mine(body(s.pusher.h)))tell(7,s.i,heroes.indexOf(s.pusher.h),1)}
    const f=flags[me()];if(f)tell(9,heroes.indexOf(me()),f.paws,f.z)
  }

  // ---- The lens: from the front and a little aside, so that one looks into his face and he comes
  // flying towards it. When he jumps it goes back before him down the lane.
  const eye={x:0,z:0,y:1,far:4,high:1.3,yaw:0,id:''};
  // How far they slide on after a throw: the lens is there before them.
  const far0=[0,.95,1.55];
  function shoot(dt){
    const h=me(),s=seats[my.seat],b=lead();let x=0,z=0,y=.95,far=4,high=1.35,yaw=0,id='';
    if(my.on==='ride'&&s.h===h&&s.stage!=='go'){
      const pal=on(seats[1-s.i]),up=smoothly(s.A,.4,1.2),duo=now.pair>.8?1:0;id='ride';yaw=(s.i?1:-1)*(s.pusher&&!pal?.52:.34-.14*duo);x=F.seatX(s.i)+(rig.x-F.seatX(s.i))*(pal?.42+.4*duo:.12);z=rig.z+.10+.30*sin(s.a);y=.98+.16*up;far=(3.05+.85*up+(pal?.55:0))*(now.aspect<1?.86:1);high=1.12+.28*up
    }else if(my.on==='push'){
      id='ride';yaw=(s.i?1:-1)*.62;x=F.seatX(s.i);z=rig.z-.55;y=.85;far=4;high=1.4
    }else if(air[h]&&air[h].kind!==F.STEP){
      const f=air[h],u=f.t/f.T;id='ride';yaw=(f.i?1:-1)*.24;x=b.x;z=b.z;y=u<1?.45+.72*b.y:h==='girl'?.62:.40;far=u<.75?4.1:h==='girl'?2.2:1.65;high=u<.75?1.35:.95;if(f.kind===F.SLIP){far=2.6;y=.62;high=1}if(f.kind===F.THROWN&&u>.7){z=f.z1+far0[f.n];if(h!=='girl')y=.30}
    }else if(my.on==='after'){id='ride';yaw=eye.yaw;x=b.x;z=b.z;y=h==='girl'?.66:.36;far=h==='girl'?2.4:1.8;high=h==='girl'?1:.85}
    if(!id){lens=null;eye.id='';return}
    if(!eye.id){eye.id='swing'+(++film);Object.assign(eye,{x,z,y,far,high,yaw});lens={id:eye.id,x,z,yaw,far,y,high,free:false,own:true,melt:true}}
    const e=1-exp(-dt*(air[h]?7:4)),q=1-exp(-dt*(air[h]?4:2.2));eye.x+=(x-eye.x)*e;eye.z+=(z-eye.z)*e;eye.y+=(y-eye.y)*e;eye.far+=(far-eye.far)*q;eye.high+=(high-eye.high)*q;eye.yaw+=(yaw-eye.yaw)*q;
    lens.x=eye.x;lens.z=eye.z;lens.y=eye.y;lens.far=eye.far;lens.high=eye.high;lens.yaw=eye.yaw
  }
  const smoothly=(x,a,b)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k)},mix2=(a,b,k)=>a+(b-a)*k;

  // ---- What the button says
  const go={id:'swing',ride:true,label:'Качели!',icon:'swing-ride',at:{x:0,z:0},range:1.75,bias:-1.7,hop:1,tap:()=>{my.again=false;return sit(go.seat)},seat:0},aid={id:'swing-push',ride:true,label:'Толкай!',icon:'swing-push',at:{x:0,z:0},range:1.9,bias:-2.6,hop:1,tap:()=>help(aid.seat),seat:0},mid={id:'',label:'',icon:'',at:lead(),hop:0,tap:press};
  function offers(a){
    if(!ready())return none;const out=[],back=a.z<rig.z-.4;
    // Behind a swing one pushes: him who sits there, or a friend who would like to.
    const pals=handy.some(h=>h!==me()&&led(h)&&gap(body(h),rig)<call),s=nearest(a,s=>!s.pusher&&(s.h?s.h!==me():pals));
    if(back&&s&&abs(a.x-F.seatX(s.i))<.95){aid.seat=s.i;aid.at.x=F.seatX(s.i);aid.at.z=rig.z-1.35;out.push(aid)}
    const q=nearest(a);if(q){go.seat=q.i;const d=F.door(q.i,back);go.at.x=d.x;go.at.z=d.z;go.hop=now.rode?0:1;out.push(go)}
    return out
  }
  function press(){
    if(my.on==='ride')return pump();if(my.on==='push')return shove();
    if(my.on==='after'){my.on='';if(my.again){hard();return true}return sit()}
    return true
  }
  function prompt(){
    if(!my.on||my.on==='fly')return null;mid.at=lead();const s=seats[my.seat],good=grade(s)===2&&time-(s.pumpAt||-9)>1.5;mid.hop=0;
    if(my.on==='push'){mid.id='swing-shove';mid.label='Толкай!';mid.icon='swing-push';mid.hop=good?1:0}
    else if(my.on==='ride'){const z=s.asleep;mid.id=z?'swing-wake':'swing-pump';mid.label=z?'Проснись!':'Качай!';mid.icon=z?'swing-wake':'swing-pump';mid.hop=z||good?1:0}
    else{mid.id='swing-more';mid.label='Ещё!';mid.icon='swing-ride'}
    return mid
  }
  const scale={value:0,from:.8,to:1,warm:[[0,0],[0,0]],hot:null,icon:'swing-seat'},ends=[0,1];
  function gauge(){const s=seats[my.seat];if(my.on==='ride'&&on(s)&&!s.asleep&&!s.braking||my.on==='push'&&s.pusher&&(on(s)||s.A>.2)){const m=s.m;scale.value=F.beatOf(s);scale.from=m.from;scale.to=m.to;scale.warm[0][0]=m.near;scale.warm[0][1]=m.from;scale.warm[1][0]=m.to;scale.warm[1][1]=m.hot;ends[0]=m.hot;scale.hot=m.hot<.995?ends:null;return scale}return null}
  const dream={id:'swing',icon:'swing-ride',at:{x:rig.x,z:rig.z+1.3},rank:2,say:''};
  const words={girl:'Бежим на качели!',dog:'Лили хочет на качели!',cat:'Винтер хочет на качели!',red:'Рыжик хочет на качели!'};
  function wish(){dream.quiet=!!my.on;dream.rank=my.on?0:2;dream.say=words[me()];return dream}
  const touch=seats.map(s=>({x:0,y:.6,z:0,r:44,tap(){walk.send(F.door(s.i,lead().z<rig.z-.4),()=>{sit(s.i)})}}));
  function things(){
    if(!ready()||now.near>13)return none;
    return touch.filter((q,i)=>{const s=seats[i];if(!free(s))return false;F.hang(s,0,-rig.board,0,spot);q.x=spot.x;q.y=spot.y+.1;q.z=spot.z;return true})
  }
  const hard=()=>tickets.fee('pro',()=>{my.want=true;if(!sit()){my.want=false;tickets.back('pro')}});
  function menu(){
    const q=nearest(lead()),p=F.door(q?q.i:0,false),at={x:p.x,z:p.z+.1},best=pro.best('swing');
    return [{id:'swing',title:'Качели',icon:'swing-ride',at,off:q?'':'заняты',then:()=>{my.again=false;sit()}},
      {id:'swing-pro',title:best?'Высота! Рекорд '+best:'Десять раз на высоте',icon:'swing-top',pro:true,ticket:'pro',at,off:!pro.open('swing')?'Сначала песенка без ошибок!':q?'':'заняты',then:hard}]
  }
  // Whatever was going on is over: down on the ground, no trace left.
  function release(){
    for(const s of seats){
      if(s.h&&(s.h===me()||mine(body(s.h))))leaveSeat(s,true);
      if(s.pusher&&mine(body(s.pusher.h)))stepBack(s)
    }
    for(const h of heroes){const b=body(h);if(!b||!mine(b))continue;if(air[h]){const f=air[h];delete air[h];bare(b);ground(b,f.t>f.T?{x:b.x,z:b.z}:{x:f.x1,z:f.z1});tell(8,f.i,heroes.indexOf(h))}if(knocks[h]){delete knocks[h];bare(b);ground(b,null)}if(b.fun&&b.fun.swing)bare(b)}
    for(const h in jobs)delete jobs[h];if(my.pro)reckon();my.on='';my.pro=my.want=my.again=false;lens=null;eye.id='';now.given=0
  }
  const heroOf=b=>heroes.find(h=>body(h)===b);
  const has=b=>{
    if(b===lead()&&my.on&&my.on!=='after')return true;
    const h=heroOf(b);if(!h)return false;const s=seatOf(h);
    return !!(s||air[h]||knocks[h]||jobs[h]||seats.some(q=>q.pusher&&q.pusher.h===h))
  };
  now.given=0;
  return Object.assign(game,{body,offers,prompt,wish,has,tick,hear,greet,gone,release,fit,menu,gauge,things,sit,help,pump,shove,leap,press,launch,my,pose:shape,
    busy:()=>!!my.on,view(aspect){now.aspect=aspect;return lens},
    jump(){if(my.on==='ride')return leap();if(my.on==='push'){const b=lead();if(b===girl)b.cheer=1;return true}return my.on==='fly'},
    tap(){if(my.on==='after'){my.on='';return false}if(!my.on)return false;press();return true},
    loose:()=>['girl','dog'].some(h=>seatOf(h)||air[h]||knocks[h]||jobs[h]||seats.some(q=>q.pusher&&q.pusher.h===h)),
    still:()=>!!my.on,nameless:b=>{const h=heroOf(b);return !!h&&(riding(h)||!!air[h])},
    post:b=>{const h=heroOf(b);return h&&riding(h)?{x:rig.x,z:rig.z+1.9}:null}})
}
