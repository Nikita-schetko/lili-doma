import {spectate} from './spectator-link.js';
import {turn} from './navigation.js';
import {roomAt} from './world.js';
import {followJump,settleTimers} from './leap.js';
import {clock,hideouts,fraction,dashWait,dashTime,sniffWait,sniffTime} from './race-rules.js';

const $=id=>document.getElementById(id);
const text=(id,value)=>{const el=$(id);if(el.textContent!==value)el.textContent=value};
function pet(z){
  return {x:0,y:.018,z,heading:0,speed:0,floor:.018,bark:0,air:false,v:0,
    windup:0,impact:0,swat:0,age:5,at:0,move:null}
}
const names={dog:'Лили',cat:'Винтер'};
function time(ms){
  const t=Math.ceil(ms/1000);
  return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
}

// Separate display state. No player physics, bot, controls or outbound moves.
export function makeSpectator(s,world,follow,fun,sound,location){
  let pets,link,round,cut,focus,connected,ready,finished,previousFollow;
  function choose(role){
    if(!pets)return;
    focus=role;cut=true;follow.reset();
    s.tilt=0;s.resetCamera=true;
    $('view-cat').setAttribute('aria-pressed',String(role==='cat'));
    $('view-dog').setAttribute('aria-pressed',String(role==='dog'));
    document.title='Зритель · '+names[focus]+' · Лили дома'
  }
  function attach(){
    const p=pets[focus];
    s.p=p;s.role=focus;s.other=pets[focus==='dog'?'cat':'dog'];
    for(const field of ['heading','speed','floor','air','bark','v','windup','impact'])s[field]=p[field];
    if(cut){s.yaw=Math.PI-p.heading;s.resetCamera=true;cut=false}
    location()
  }
  function open(room){
    pets={cat:pet(-1.05),dog:pet(-3.55)};
    connected=ready=finished=false;round=null;
    previousFollow=s.follow;
    Object.assign(s,{mode:'watch',follow:true,hideMode:false,watchDog:false,stroll:false,
      boxIndex:-1,highlight:-1,revealBox:false,peek:false,dash:0,sniff:0,carry:false,hop:0,dip:0,shake:0});
    world.bones.forEach(b=>b.found=true);
    $('hud').hidden=false;$('viewer').hidden=false;
    $('hud').classList.add('watching');$('cover').hidden=true;
    document.body.classList.add('in-game');
    choose('dog');attach();cut=true;
    text('view-status','Подключаемся…');text('view-score','Зритель');
    link=spectate(room,status,receive)
  }
  function close(){
    if(!pets)return;
    link.disconnect();link=pets=null;follow.reset();s.follow=previousFollow;
    $('hud').classList.remove('watching');$('viewer').hidden=true;
    s.p={x:0,y:.018,z:-2.15};s.heading=0;s.speed=s.bark=s.windup=s.impact=s.v=s.swat=0;
    s.air=false;s.floor=.018;s.roomGame=null;
    fun.reset()
  }
  function status(m){
    connected=!!(m&&m.cat&&m.dog);
    if(!connected){
      ready=false;cut=true;
      pets.cat.move=pets.dog.move=null;
      text('view-status',!m?'Восстанавливаем связь…':m.cat?'Ждём Лили…':m.dog?'Ждём Винтера…':'Ждём Лили и Винтера…')
    }else if(!ready)text('view-status','Игра начинается…')
  }
  function receive(role,m){
    if(!roomAt(m.x,m.z)||m.y<0||m.y>3||m.i>hideouts.length)return;
    const p=pets[role],last=p.move;
    p.at=Date.now();p.move=m;
    if(!last||last.r!==m.r||Math.hypot(m.x-p.x,m.z-p.z)>1.75){
      Object.assign(p,{x:m.x,y:m.y,z:m.z,heading:m.h,air:false,v:0,floor:m.a?.018:m.y,
        impact:0,age:5,windup:0,bark:0});
      if(role===focus)cut=true
    }else if(m.v&&last.v!==m.v&&ready&&!m.p){
      p.age=0;sound.play(role==='cat'?'meow':'bark',m.v-1)
    }
    const cat=pets.cat.move,dog=pets.dog.move;
    if(!cat||!dog||cat.r!==dog.r||!!cat.c!==!!dog.c||!!cat.g!==!!dog.g){ready=false;return}
    if(cat.r!==round||s.hideMode!==!!cat.g||s.stroll!==!!cat.c){
      round=cat.r;finished=false;fun.reset();cut=true;
      s.hideMode=!!cat.g;s.stroll=!!cat.c
    }
    if(!ready){fun.receive(cat);fun.receive(dog)}else fun.receive(m);
    if(s.nooks&&s.stroll){if(!ready)s.nooks.reset();pets[role].nook=(m.nook||[0])[0];s.nooks.receive(m,role)}
    ready=true
  }
  function interpolate(p,dt,now,paused){
    const m=p.move,age=(now-p.at)*.001;
    const f=1-Math.exp(-dt*18);
    for(const k of ['x','y','z'])p[k]+=(m[k]-p[k])*f;
    p.heading+=turn(p.heading,m.h)*f;
    p.speed=paused||age>.48?0:m.s;
    settleTimers(p,dt);followJump(p,m,paused?0:age);
    if(!p.air)p.floor=m.y;
    p.age+=dt;
    p.bark=p.age<1?sound.pulse(m.v-1,p.age,p===pets.cat?'meow':'bark'):0
  }
  function frame(dt,drag){
    const cat=pets.cat,dog=pets.dog;
    if(!connected||!ready){
      s.speed=s.other.speed=0;
      if(connected)text('view-status','Новый раунд…');
      return false
    }
    const now=Date.now(),c=cat.move,d=dog.move;
    const stale=now-Math.min(cat.at,dog.at)>2600;
    const paused=stale||c.p||d.p;
    const won=c.n>=(s.hideMode?1:3),end=won||!c.ms;
    const freeze=!!paused||end;
    interpolate(cat,dt,now,freeze);interpolate(dog,dt,now,freeze);
    const index=s.hideMode&&c.i?c.i-1:-1;
    if(index!==s.boxIndex){cut=true;s.resetCamera=true}
    s.boxIndex=index;s.revealBox=index>=0&&end;s.peek=index>=0&&(focus==='cat'||end||cat.age<1.25);
    s.dash=fraction(c.d||0,dashWait,dashTime);s.sniff=fraction(d.u||0,sniffWait,sniffTime);
    attach();
    follow.update(dt,Math.sin(s.heading),Math.cos(s.heading),drag,false);
    const seconds=freeze?c.ms:Math.max(0,c.ms-Math.min(500,now-cat.at));
    const label=s.stroll?'Прогулка':s.hideMode?'Прятки':c.n+'/3';
    text('view-score',s.stroll?label:label+' · '+time(Math.min(clock,seconds)));
    const status=end?(won?(s.hideMode?'Лили нашла Винтера!':'Лили победила!'):'Винтер победил!'):
      stale?'Ждём связь…':paused?'Игра на паузе':c.ms>clock?
      (s.hideMode?'Винтер прячется · ':'Старт через ')+Math.ceil((c.ms-clock)/1000):'';
    text('view-status',status);
    if(end&&!finished){finished=true;world.burst(won?dog:cat)}
    return !freeze
  }
  return {open,close,frame,choose}
}
