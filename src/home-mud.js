import {makePrints,makeTrack,makeSteps} from './paw-prints.js';
import {makeShare,stages,dusty} from './yard/mud.js';
import {heroes} from './yard/crew.js';
import {prepareJump} from './leap.js';
import {clamp,turn} from './navigation.js';
import {tub} from './wash.js';
import {pawsOf} from './yard/play/wash.js';
import {paintPaws} from './cat-paws.js';

// Home with dirty paws: a chain of brown prints from the front door on, into every room she runs
// to. The girl claps a hand over her mouth and points, a cat sniffs at a print, shakes his paw and
// jumps over the next one. A bubble with a muddy paw and a drop hangs over Lili, golden dots lead
// to the bath, a finger on the bubble starts the washing of wash.js. There every paw gets clean
// where the water runs; then the prints vanish one after another, from the bath to the door. Who
// likes may walk over them and wipe them away instead. If nobody washes, the mud wears off by
// itself: nothing is said about it. The rules of the mud and the way to the others: yard/mud.js.
const $=id=>document.getElementById(id);
const {sin,cos,abs,min,max,hypot,atan2,PI}=Math;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),feline=h=>h==='cat'||h==='red';
// So many prints until she is only dusty, whatever she has brought along.
export const chain=36,bath={x:2.48,z:2.86};
const css=`
#mud-wish{position:absolute;left:0;top:0;width:calc(var(--b)*1.16);height:calc(var(--b)*1.16);margin:calc(var(--b)*-1.4) 0 0 calc(var(--b)*.2);padding:0;border-radius:50%;background:#fffdf2;border:3px solid #a4603d;box-shadow:0 4px 9px #4a1e1a40;pointer-events:auto;will-change:transform;align-items:center;justify-content:center}
#mud-wish:not([hidden]){display:flex}
#mud-wish svg{width:76%;height:76%;animation:mudWish 1.5s ease-in-out infinite}
#mud-wish:before,#mud-wish:after{content:"";position:absolute;border-radius:50%;background:#fffdf2;border:3px solid #a4603d}
#mud-wish:before{width:26%;height:26%;left:-9%;bottom:-13%}#mud-wish:after{width:14%;height:14%;left:-23%;bottom:-31%}
#mud-wish.left{margin-left:calc(var(--b)*-1.36)}#mud-wish.left:before{left:auto;right:-9%}#mud-wish.left:after{left:auto;right:-23%}
#hud.washing #mud-wish,#hud.yard #mud-wish,#hud.watching #mud-wish{display:none!important}
@keyframes mudWish{0%,100%{transform:scale(1) rotate(-4deg)}50%{transform:scale(1.1) rotate(4deg)}}
@media(prefers-reduced-motion:reduce){#mud-wish svg{animation:none}}`;

export function makeHomeMud({s,world,nav,fun,sound,noise=()=>{},season=()=>'summer',busy=()=>false}){
  const mud=s.mud,prints=makePrints({most:48,size:1.22}),track=makeTrack({most:chain+4,life:150,fade:7}),step=makeSteps();
  world.scene.add(prints.root);
  let house=null,link=null,time=0,since=99,drop=.0145,bubble=null,shown=false,way=[],wayAt=0,glad=0,hum=0,wash=null,left='',acts={},laughed=false,sniffed=0,licked={},heard=0,calm=0;
  const here=()=>!s.house||s.house.here('dog'),mine=()=>!s.house||s.house.crew.mine('dog');
  const live=()=>s.mode==='free'||s.mode==='play'||!!s.house;
  const dog=()=>s.house?s.house.body('dog'):s;
  const loud=(x,z)=>clamp(1.1-hypot(x-s.p.x,z-s.p.z)/7,0,1);

  // ---- The way to the others: the same crew as for everything else at home.
  function join(){
    house=s.house;link=null;acts={};
    if(house){const h=house;link=makeShare({mud,mine:()=>h.crew.mine('dog'),company:()=>h.crew.awaited(),tell:(...n)=>h.tell('mud',...n)})}
  }
  function hear(from,v){
    if(!house||!link)return;
    if(v[0]===4){const h=heroes[v[1]];if(h&&house.here(h)&&!house.crew.mine(h))react(h,{x:v[2],z:v[3]},v[4]===1);return}
    if(link.hear(house.crew.owner('dog')===from,...v))finish()
  }

  // ---- She comes in. `drop` is what one print takes along: the chain always leads as far as the bath.
  function enter(){
    if(s.house!==house)join();
    track.clear();since=0;laughed=false;sniffed=0;licked={};wayAt=0;mud.winter=season()==='winter';prints.tones(mud.winter);
    drop=.0022;return here()&&mud.stage>1
  }
  function finish(){track.vanish();glad=1.9}

  // ---- In the tub: each paw where it is washed, the belly under the towel.
  function bathe(dt){
    const w=s.wash,salon=s.games&&s.games.salon;
    // After a walk, rinsing all four spots also clears mud and footprints.
    if(salon&&salon.id&&salon.rinsed===15&&mine()&&(mud.level||mud.body)){mud.clean();finish()}
    if(!w){
      // Out of the tub she looks at us, and between us the first prints vanish. Whoever runs back sees
      // the others go out right before her nose, one after another.
      if(wash&&wash.done){finish();if(wash.mine&&s.room==='bath'&&track.size>3&&!s.air){s.heading=PI;s.speed=0}}
      // Gone in the middle of it: what is clean stays clean, and the splashes go with the last paw.
      else if(wash&&mud.known&&!mud.level&&mud.body){mud.body=0;finish()}
      wash=null;return
    }
    if(!wash||wash.id!==w.id)wash={id:w.id,legs:mud.legs.slice(),body:mud.body,done:false,was:mud.level>.1};
    if(w.focus)wash.mine=true;
    let all=true;
    for(let i=0;i<4;i++){
      const k=w.dry>0?0:w.paw===i?1-smooth((w.rinse-.26)/.72):w.mask&(1<<i)?0:1;if(k)all=false;
      if(wash.legs[i]*k<mud.legs[i]){mud.legs[i]=wash.legs[i]*k;mud.seen.legs[i]=mud.legs[i]}
    }
    if(w.dry>0)mud.body=min(mud.body,wash.body*(1-smooth((w.dry-.1)/.75)));
    // How brown the water runs: as long as there is mud on this very paw.
    w.mud=w.paw>=0&&!w.dry&&w.rinse>.2?min(1,wash.legs[w.paw]*1.25)*(1-smooth((w.rinse-.62)/.62)):0;w.slush=mud.winter;w.real=wash.was;
    if(all&&w.dry>1.2&&wash.was&&!wash.done){wash.done=true;mud.clean()}
  }

  // ---- What the friends make of it, if the game leads them. The one who leads them tells the others.
  const free=h=>{const a=house.body(h);return house.here(h)&&!house.crew.here(h)&&!a.air&&!a.windup&&a.y<.1&&!(s.antics&&s.antics.held(a))&&!(s.door&&s.door.holds(a))&&!(s.nooks&&s.nooks.held(a))};
  function react(h,at,lick){acts[h]={t:0,x:at.x,z:at.z,k:0,film:{k:0},step:lick?9:feline(h)?0:1,late:0}}
  function wonder(dt){
    if(!house||!(dt>0))return;
    if(since>1.7&&!s.wash&&mud.stage>1&&track.size>4){
      if(!laughed&&house.here('girl')&&house.crew.mine('girl')&&free('girl')&&!acts.girl){
        const g=house.body('girl'),p=nearest(g,2.6)||nearest(g,5,true);
        if(p){laughed=true;react('girl',p);house.tell('mud',4,0,p.x,p.z)}
      }
      for(const h of ['cat','red'])if(sniffed<2&&!acts[h]&&house.here(h)&&house.crew.mine(h)&&free(h)&&(!sniffed||since>14)){
        const c=house.body(h),p=nearest(c,2.4,true);
        if(p){sniffed++;react(h,p);house.tell('mud',4,heroes.indexOf(h),p.x,p.z,0)}
      }
    }
    // Cats see to that themselves: in from outside, sit down, lick one paw. Each of them once.
    if(since>4.4&&since<40&&!s.wash)for(const h of ['cat','red'])if(!licked[h]&&!acts[h]&&house.here(h)&&house.crew.mine(h)&&free(h)&&(mud.stage<2||since>9||pawsOf(mud)[h]>.3)){
      const c=house.body(h);if(c.speed>.05||hypot(c.x-s.p.x,c.z-s.p.z)<.5)continue;
      licked[h]=true;react(h,c,true);house.tell('mud',4,heroes.indexOf(h),c.x,c.z,1)
    }
    // A cat with dirty paws whom somebody plays: he does it as soon as he stands still.
    const me=house.hero;if(feline(me)&&pawsOf(mud)[me]>.3&&!acts[me]&&!s.wash){const c=house.body(me);calm=(c.speed||0)<.05&&!c.air&&c.y<.1&&!c.fun?calm+dt:0;if(calm>1.4){calm=0;react(me,c,true);house.tell('mud',4,heroes.indexOf(me),c.x,c.z,1)}}
    for(const h of ['cat','red'])if(world.cat&&house.here(h))paintPaws(h==='red'?world.ginger():world.cat(),pawsOf(mud)[h],mud.winter);
    for(const h in acts){const a=acts[h];if(a&&!(a.step===9?lick:feline(h)?sniff:point)(h,a,house.body(h),dt)){if(house.body(h).fun===a.film)house.body(h).fun=null;acts[h]=null}}
  }
  function nearest(a,far,clear=false){
    let best=null,d=far;
    for(const p of track.list)if(!p.end&&p.age>.5){const n=gap(p,a);if(n<d&&n>(clear?.34:.5)&&(!clear||nav.clear(a,p))){d=n;best=p}}
    return best
  }
  // One hand before her mouth, the other one points: look at that!
  function point(h,a,b,dt){
    const t=a.t+=dt,f=a.film,T=3.1,own=house.crew.mine(h);
    if(t>T||house.crew.here(h)||s.antics&&s.antics.held(b))return false;
    const w=smooth(t/.28)*smooth((T-t)/.35),out=smooth((t-.35)/.3)*smooth((T-.25-t)/.3),l=smooth((t-1.1)/.3)*smooth((T-t)/.4),off=turn(b.heading,atan2(a.x-b.x,a.z-b.z));
    if(own){b.heading+=off*(1-Math.exp(-dt*8));b.speed=abs(off)>.35?.22:0}
    f.k=w;f.left=1;f.lx=.03;f.ly=.968+.008*sin(t*21)*l;f.lz=.165;f.flat=1;f.wide=.9*w*(1-l);f.laugh=.8*l;f.shut=.35*l;
    // Not further than her arm: if she bends, the other hand loses her mouth.
    f.right=out;f.rx=-.17+.02*sin(t*11)*out;f.ry=.70+.02*sin(t*9);f.rz=.29;f.lean=.05*w;f.hx=.20+.08*sin(t*9)*l;f.hz=.10*w;
    b.fun=f;
    if(t-dt<.12&&t>=.12)noise('gasp',.6*loud(b.x,b.z));if(t-dt<1.15&&t>=1.15)noise('giggle',.8*loud(b.x,b.z),{voice:0});
    return true
  }
  function lick(h,a,b,dt){
    const t=a.t+=dt,f=a.film,T=3.9,q=(t-.75)*1.75,own=house.hero===h,paws=pawsOf(mud);
    if(t>T||house.crew.here(h)&&!own&&!(paws[h]>0)||own&&t>.3&&(b.speed||0)>.15)return false;
    if(house.crew.mine(h)&&!own)b.speed=0;
    // Each lick takes some of the mud along, see yard/play/wash.js.
    if(t>.8)paws[h]=max(0,paws[h]-dt*.42);
    const w=smooth(t/.35)*smooth((T-t)/.4),up=smooth((t-.3)/.35)*smooth((T-.3-t)/.35),on=smooth((t-.7)/.15)*smooth((3.1-t)/.15),l=q-Math.floor(q);
    f.k=w;f.sit=.95;f.paw=up;f.px=-.045;f.py=.335+.018*sin(l*PI)*on;f.pz=.235;f.hx=.42*up+.12*sin(l*2*PI)*on;f.hy=-.16*up;f.hz=-.14*up;f.shut=.75*on;f.tongue=on*(l<.72?1:.25);f.lap=clamp(l/.36-1,-1,1);
    if(on>.5&&Math.floor(q)!==a.late){a.late=Math.floor(q);noise('lap',.35*loud(b.x,b.z))}
    b.fun=f;return true
  }
  // He walks up to it, sniffs, finds it on his own paw, shakes it off, and takes the rest in one leap.
  function sniff(h,a,b,dt){
    const own=house.crew.mine(h),f=a.film,d=gap(a,b);
    if(house.crew.here(h)||(a.k+=dt)>9)return false;
    const to=atan2(a.x-b.x,a.z-b.z);
    if(a.step===0){
      if(!own){if(d<.40||a.k>2.6){a.step=1;a.t=0}return true}
      const want=.30;
      if(d>want+.03&&a.k<3){
        b.heading+=turn(b.heading,to)*(1-Math.exp(-dt*10));const n=min(1.15*dt,d-want),x=b.x,z=b.z;b.floor=b.y=nav.move(b,sin(to)*n,cos(to)*n);
        b.speed=clamp(hypot(b.x-x,b.z-z)/dt/2.42,0,1);if(b.speed<.05&&(a.late+=dt)>.4)return false;return true
      }
      if(abs(turn(b.heading,to))>.12&&a.k<4){b.heading+=turn(b.heading,to)*(1-Math.exp(-dt*12));b.speed=.12;return true}
      b.speed=0;a.step=1;a.t=0
    }
    const t=a.t+=dt,T=2.75;
    if(own&&a.step===1)b.speed=0;
    if(t<T){
      const nose=smooth((t-.05)/.3)*smooth((1.0-t)/.22),paw=smooth((t-1.02)/.22)*smooth((T-.1-t)/.22),shake=smooth((t-1.3)/.12)*smooth((2.0-t)/.12),see=paw*(1-shake);
      // Nose to the floor in front of him, the point seen from his own feet.
      const x=a.x-b.x,z=a.z-b.z,c=cos(b.heading),n=sin(b.heading);
      f.k=min(1,t/.15)*smooth((T-t)/.2);f.aim=nose;f.ax=c*x-n*z;f.ay=.035+.012*sin(t*26);f.az=n*x+c*z;f.bow=.35*nose;
      f.paw=paw;f.px=-.05+.045*shake*sin(t*48);f.py=.215+.03*shake*cos(t*41);f.pz=.27;f.hx=.42*see;f.hy=-.12*see;f.hz=.24*shake*sin(t*24);
      f.shut=.9*shake;f.wide=.8*see;f.arch=.25*shake;f.puff=.35*shake;f.tongue=.8*smooth((t-2.06)/.1)*smooth((2.5-t)/.1);f.lap=sin(t*17);f.droop=.6*max(nose*0,shake);
      b.fun=f;
      const q=loud(b.x,b.z);for(const m of [.3,.62])if(t-dt<m&&t>=m)noise('snuffle',.7*q);
      if(t-dt<1.34&&t>=1.34){noise('flaps',.45*q);for(let i=0;i<5;i++)prints.speck(b.x+sin(b.heading)*.27,b.y+.21,b.z+cos(b.heading)*.27,cos(i*2.4)*.5,.5+.12*i,sin(i*2.4)*.5,.0055,.7)}
      return true
    }
    if(b.fun===f)b.fun=null;
    if(!own)return t<T+.2;
    // Over it, all four paws in the air.
    if(a.step===1){a.step=2;if(!nav.valid(b.x+sin(to)*.95,b.z+cos(to)*.95,.26)||!nav.clear(b,{x:b.x+sin(to)*.95,z:b.z+cos(to)*.95}))return false;b.heading=to;prepareJump(b,true)}
    if(b.air)nav.move(b,sin(b.heading)*1.75*dt,cos(b.heading)*1.75*dt);
    return t<T+.12||b.air||b.windup>0
  }

  // ---- The bubble over her, and the golden dots.
  function wish(show){
    if(!bubble){
      if(!show||typeof document==='undefined')return;
      document.head.appendChild(Object.assign(document.createElement('style'),{textContent:css}));
      bubble=document.createElement('button');bubble.id='mud-wish';bubble.hidden=true;bubble.setAttribute('aria-label','Помыть лапки');
      bubble.innerHTML='<svg viewBox="0 0 64 64"><use href="#mud-icon" xlink:href="#mud-icon"/></svg>';
      bubble.onclick=()=>{sound.unlock();sound.play('hint');fun.wash.start();since=max(since,60)};
      $('hud').appendChild(bubble)
    }
    const a=dog(),v=show&&world.project(s.house?a.x:s.p.x,(s.house?a.y:s.p.y)+.98,s.house?a.z:s.p.z),on=!!v&&v.front&&(!s.house||s.house.hero==='dog'||world.sees(a.x,a.y+.7,a.z));
    if(bubble.hidden===on)bubble.hidden=!on;
    if(!on)return;
    const pad=bubble.offsetWidth||64,toLeft=v.x>innerWidth*.62;
    if((left==='l')!==toLeft){left=toLeft?'l':'r';bubble.classList.toggle('left',toLeft)}
    const x=max(pad*(toLeft?1.4:.2),min(innerWidth-pad*1.6,v.x)),y=max(pad*2.5,min(innerHeight-pad*2,v.y));
    bubble.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px)'
  }
  // For a while after she has come in, then only now and then: a thought and not a duty.
  const thinking=()=>since<26||(since-26)%48>38;
  function trail(){return shown&&s.room!=='bath'?way:none}
  const none=[],tend={k:0};let bent=null;

  // One paw has come down.
  function put(x,z,h,flip){
    const l=mud.level;
    if(mud.stage>1)track.add(x,world.dog.root.position.y,z,h,clamp(.55+(l-stages[1])*.9,.5,1),flip);
    if(l>stages[1])drop=max(drop,(l-stages[1]+.01)/chain);
    if(mine()&&l>dusty)mud.lose(l>stages[1]?drop:.03)
  }
  function frame(dt,still=false){
    if(s.house!==house)join();
    if(!live()){if(track.size||shown){track.clear();prints.clear();shown=false}wish(false);wash=null;return}
    time+=dt;since+=dt;hum=max(0,hum-dt);
    if(link)link.tick(dt);
    bathe(dt);
    const a=dog(),lili=here(),root=world.dog.root,at=root.position;
    if(dt>0){
      track.tick(dt);
      if(lili&&!s.wash&&!a.air&&(a.floor===undefined||a.floor<.1)&&at.y<.05)step(world.dog.feet,at.x,at.z,root.rotation.y,put);
      // The water is off and the lens is back: from the bath to the door one after another.
      for(const p of track.news){if(hum<=0&&loud(p.x,p.z)>.1){hum=.09;sound.play('pop',heard++%7,.16*loud(p.x,p.z))}}
      if(!track.sweeping)heard=0;
      // Feet wipe the floor, if somebody walks there on purpose. Not those of a dirty Lili, or it would be no mop.
      for(const h of heroes){
        if(s.house?!s.house.crew.here(h):h!=='dog')continue;
        const b=s.house?s.house.body(h):s,p=s.house?b:s.p;
        if(h==='dog'&&mud.stage>1||(b.speed||0)<.08||b.air)continue;
        if(track.wipe(p.x,p.z,h==='girl'?.17:.15,2.2)){prints.twinkle(p.x,at.y+.08,p.z,.05);if(hum<=0){hum=.22;noise('rub',.35*loud(p.x,p.z))}}
      }
      // Four clean paws shine for a moment.
      if(glad>0&&!s.wash&&lili){glad-=dt;if((glad*9|0)!==((glad+dt)*9|0)){const f=world.dog.feet[(glad*9|0)%4],c=cos(root.rotation.y),n=sin(root.rotation.y);prints.twinkle(at.x+c*f.x+n*f.z,at.y+.05,at.z-n*f.x+c*f.z,.055)}}
      wonder(dt)
    }
    // At the tub the girl bends over her: one hand holds, one hand washes.
    const nurse=s.house&&s.house.here('girl')?s.house.body('girl'):null;
    if(nurse&&s.wash&&(nurse.speed||0)<.1&&gap(nurse,tub)<.3&&abs(turn(nurse.heading,0))<.5&&(!nurse.fun||nurse.fun===tend)){
      const w=s.wash,b=w.paw>=0||w.aim||w.dry>0&&w.dry<.83?1:.25;tend.k=min(1,tend.k+dt*2.5);bent=nurse;
      tend.lean=(.30+.18*b)*(w.winter?.55:1);tend.right=tend.left=1;tend.lx=.24+.03*sin(time*9)*b;tend.ly=.62;tend.lz=w.winter?.36:.42;tend.rx=-.02;tend.ry=.60+.02*sin(time*11)*b;tend.rz=w.winter?.37:.44;tend.flat=1;tend.hx=.28;tend.hy=.35;tend.laugh=w.dry>.83?.8:.2;nurse.fun=tend
    }else if(tend.k&&((tend.k=max(0,tend.k-dt*3.5))===0||bent.fun!==tend||(bent.speed||0)>.3)){tend.k=0;if(bent.fun===tend)bent.fun=null}
    const me=s.house?s.house.hero:'dog',calm=!still&&!busy()&&!s.wash&&!(s.games&&s.games.salon&&s.games.salon.id)&&!s.carry&&!s.projecting&&!s.activity&&!(s.door&&s.door.busy())&&!(s.antics&&s.antics.view())&&!(s.nooks&&(s.nooks.busy()||s.nooks.inside('dog')));
    const on=calm&&lili&&mud.stage>1&&thinking()&&!fun.wash.waiting();
    if(on!==shown){shown=on;way=[];wayAt=0}
    if(on&&(wayAt-=dt)<=0){wayAt=.45;way=s.room==='bath'?[]:nav.path(s.p,[bath])}
    wish(on);
    prints.draw(track,dt,world.camera)
  }
  mud.holds=b=>!!house&&heroes.some(h=>acts[h]&&house.body(h)===b&&house.crew.mine(h)&&!(b.air||b.windup));
  // For home-visit.js, which has the line to the others.
  mud.hear=hear;mud.greet=()=>{if(link)link.greet()};
  return {enter,frame,trail,track,prints,acts:()=>acts,get shown(){return shown}}
}
