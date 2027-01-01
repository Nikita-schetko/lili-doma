import * as T from 'three';
import {makeHomeGames,list} from './games.js';
import {shows} from './shows.js';
import {makeJukebox,cat,dog} from '../jukebox-sound.js';
import {makeLoose} from '../nook-parts.js';
import {heroes} from '../rounds.js';
import {names as marks} from '../yard/keep.js';
import {rooms,roomAt} from '../world.js';
import {rules as made} from './rules.js';
import {shutters,waiting} from '../calendar.js';

// The page around games.js: whose flat it is just now, the yellow button, the window «Во что поиграем?»,
// the banner, the lens, the light, what one sees and hears of the games (shows.js). Two kinds of stay have
// it: everybody from the common yard (`s.house`) and Lili alone at home. Never the old games for two, never
// a spectator. The rules are made anew for every stay, the models once.
const css=`
#hud.flat-play #yard-act:not([hidden]){display:flex}
#hud.flat-first #play-object,#hud.flat-busy #go-out,#hud.flat-busy #toybox,#hud.flat-first #toss{display:none!important}
/* In the hall there is always something to play with: the way out stands above it and is never replaced by it. */
@media not all and (max-width:540px) and (orientation:portrait){#hud.flat-play.flat-act #go-out{bottom:calc(6% + 3.25*var(--b) + 8px)}}
#hud.flat-play #play-open{z-index:1}
/* What else one can do with it: small cream buttons over the yellow one, on a low screen to the left of it. */
#flat-more{position:absolute;right:4.4%;bottom:calc(6% + 3.3*var(--b) + 6px);display:flex;flex-direction:column-reverse;align-items:flex-end;pointer-events:none}#flat-more[hidden]{display:none}
#hud #flat-more button{position:relative;margin:0 0 8px;padding:.05em .8em .05em .35em;min-height:46px;font-size:calc(.33*var(--b));white-space:nowrap;pointer-events:auto;color:#69372a;background:linear-gradient(#fffdf6,#f4e8d3);border-color:#b98a6a;box-shadow:inset 0 -3px #e6d3b5,0 3px #a37456,0 6px 12px #5a241d2b;animation:yardPop .28s ease-out}
#hud #flat-more button[hidden]{display:none}#flat-more svg{width:1.95em;height:1.95em;margin-right:.3em}
#hud.flat-more #go-out{display:none!important}#hud:not(.flat-play) #flat-more,#hud.washing #flat-more,#hud.in-nook #flat-more{display:none}
@media(max-height:520px) and (orientation:landscape){#flat-more{flex-direction:row-reverse;bottom:calc(6% + 2.28*var(--b))}#hud #flat-more button{margin:0 8px 0 0}}
@media(max-width:590px) and (orientation:portrait){#flat-more{right:4%;bottom:calc(6% + 3.6*var(--b) + 8px)}#hud #flat-more button{font-size:16px}
 #hud.flat-more #tricks~#tip{bottom:auto;top:calc(var(--y) + 2*var(--b));max-width:58%}}
#hud.flat-play.rounding #wash-join{display:none!important}
#hud.flat-play.in-nook #play-open,#hud.flat-play.washing #yard-act,#hud.flat-play.washing #play-round,#hud.flat-play.washing #play-gauge{display:none}
@media(max-width:590px) and (orientation:portrait){#hud.flat-first #tricks #toybox,#hud.flat-play.flat-act #tricks #toybox{display:none}#hud.flat-play #yard-act{max-width:62vw;overflow:hidden;text-overflow:ellipsis}}`;
const titles={girl:'Девочка',dog:'Лили',cat:'Винтер',red:'Рыжик'},reasons={busy:'Сейчас уже играем!',few:'Нужны друзья! Позови их.',girl:'Это для Девочки!',dog:'Это для Лили!',cat:'Это для кота!',who:'Это не для тебя: смени героя!'};
const smooth=x=>x*x*(3-2*x),{hypot,min,max,exp}=Math;

// `outing` lends what the yard has already: the window (play), the medals, the button (face), the sounds (pranks), the marks (keep).
export function makeHomePlay({s,world,nav,outing,artFamily,sound,fun,toys,nooks,antics,say,go,halt,locate,quiet,paused,shelf}){
  const $=id=>document.getElementById(id),hud=$('hud'),{play:ui,medals,face,pranks,tickets,pro}=outing,reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  document.head.appendChild(Object.assign(document.createElement('style'),{textContent:css}));
  const doors=shutters('flat',made),games=list.slice(),parts=shows.filter(p=>doors.drawn(p[0]));
  const more=document.createElement('div'),pills=[0,1].map(i=>{const b=document.createElement('button');b.type='button';b.id='flat-more-'+i;b.className='pill';b.hidden=true;b.onclick=()=>{const o=extra[i];if(o&&rules&&!paused()){sound.unlock();sound.play('tap');o.tap()}};more.appendChild(b);return b});more.id='flat-more';more.hidden=true;hud.appendChild(more);
  let extra=[],written='';
  function others(list){
    extra=list;const act=$('yard-act'),low=innerHeight<=520&&innerWidth>innerHeight,sign=list.map(o=>o.id+o.label).join()+(low?'|'+(act.hidden?'':act.textContent)+innerWidth:'');if(sign===written)return;written=sign;
    more.hidden=!list.length;hud.classList.toggle('flat-more',!!list.length);
    pills.forEach((b,i)=>{const o=list[i];b.hidden=!o;if(o){b.innerHTML='<svg aria-hidden="true"><use href="#'+o.icon+'-icon" xlink:href="#'+o.icon+'-icon"/></svg><span></span>';b.lastChild.textContent=o.label;b.setAttribute('aria-label',o.label)}});
    more.style.right=low&&list.length&&!act.hidden?Math.round(innerWidth*.044+act.offsetWidth+10)+'px':''
  }
  let rules=null,salon=null,stay=null,all=null,watching=[],auto=false,lent=false,still=0,moved=0,won=false,shown=null,clean=true,last={};
  // Alone in the flat there is only Lili, and she is the state of the game itself.
  const solo={hero:'dog',out:true,wave:0,cheer:0,perch:0,nook:0,
    get x(){return s.p.x},set x(v){s.p.x=v},get y(){return s.p.y},set y(v){s.p.y=v},get z(){return s.p.z},set z(v){s.p.z=v},get pace(){return s.speed*2.42},set pace(v){s.speed=v/2.42}};
  for(const k of ['heading','speed','air','v','windup','impact','floor','bark','fun','quiet'])Object.defineProperty(solo,k,{get:()=>s[k],set(v){s[k]=v},enumerable:true});
  // On a slope, askew, head over heels: stage.js looks for it here, see slung() there.
  const slant={tilt:0,bank:0,tumble:0,sink:0};for(const k in slant)Object.defineProperty(solo,k,{get:()=>slant[k],set(v){slant[k]=v}});
  const where=()=>s.house||(s.mode==='free'||s.mode==='play'?solo:null),me=()=>s.house?s.house.hero:'dog';
  const body=h=>s.house?s.house.here(h)?s.house.body(h):null:h==='dog'?solo:null;
  // A nook, a prank, the door, the bath, the paws under the shower: whoever is in one of them is not for the games.
  function other(h){
    const b=body(h);if(!b)return true;
    return (h===me()?nooks.busy():nooks.held(b))||!!s.antics&&s.antics.held(b)||!!s.door&&(s.house?s.door.holds(b):s.door.busy())||!!s.house&&!!s.mud&&!!s.mud.holds&&s.mud.holds(b)||
      (h===me()?s.activity>0||!!s.wash:!!s.house&&b===s.other&&(s.activity>0||!!s.wash&&h!=='girl'))
  }
  // Nothing else has my hero, his mouth is empty and no window is open.
  const free=()=>!paused()&&!quiet()&&!s.activity&&!s.wash&&!s.carry&&!s.projecting&&!fun.busy()&&!toys.busy()&&!s.door.busy()&&!nooks.busy()&&!nooks.coming()&&!(s.antics&&s.antics.held(body(me())));
  const host={me,body,nav,nooks:nooks.rules,here:h=>s.house?s.house.here(h):h==='dog',live:h=>s.house?h===s.house.hero||s.house.crew.here(h):h==='dog',mine:h=>s.house?h===s.house.hero||s.house.crew.mine(h):h==='dog',
    other,free,room:()=>s.room,roomOf(p){const r=roomAt(p.x,p.z);return r?r.id:''},
    go(p){auto=true;go(p);auto=false},halt(){auto=true;halt();auto=false},
    film(kind,a,b,x){
      // Alone at home the line of the pranks is closed: it is lent for the length of the film.
      if(!s.house&&!antics.on()){antics.open({mute:true,hero:'dog',here:h=>h==='dog',body,tell(){},crew:{here:h=>h==='dog',mine:()=>true,host:()=>'dog'}});lent=true}
      still=0;return antics.antics.film(kind,a,b,x)
    }};
  // The marks that stay (yard/keep.js), told over the line of the flat.
  const keep={get:n=>outing.keep.get(n),has:(n,bit)=>outing.keep.has(n,bit),watch(f){watching.push(f)},
    add(n,bit){if(!outing.keep.add(n,bit))return false;if(s.house)s.house.tell('keep',marks.indexOf(n),outing.keep.get(n));return true}};
  outing.keep.watch((n,bits)=>{for(const f of watching)f(n,bits)});
  function hearKeep(v){outing.keep.hear(v[0],v[1])}

  // ---- What one sees and hears. The models are made with the first stay: the first picture comes sooner.
  const loud=p=>max(0,min(1,1.15-hypot(p.x-s.p.x,p.z-s.p.z)/9)),light={k:0,to:0,time:.8,windows:false,lamps:false},dims={};
  let barks=0,meows=0;
  const called=h=>s.house&&s.house.crew.name(h)||titles[h];
  const tools={artFamily,unlock:()=>sound.unlock(),play(name,at,gain=1,more){const g=(at?loud(at):1)*gain;if(g>.03)pranks.play(name,g,more)},burst:(...v)=>antics.burst(...v),hearts:(x,y,z)=>antics.burst('hearts',x,y,z),
    say,called,flash:pranks.flash,wire:()=>pranks.wire?pranks.wire():null,band:{makeJukebox,cat,dog},own:me,loud,medal:id=>medals.give(id),winter:false,
    woof(gain=1){sound.play('bark',barks++,gain);if(s.house)s.house.call('dog')},meow(h='cat',gain=1){sound.play('meow',meows++,gain);if(s.house)s.house.call(h)},
    // The whole flat goes dark, softly: k 0…1, `seconds`. `windows`, `lamps`: these stay bright. Whatever of a game
    // shall shine in the dark: a transparent material and renderOrder 62, see dim() in stage.js. Two games may want it
    // at once: each says who it is, `by`, and the darker wish counts.
    dim(k,{seconds=.8,windows=false,lamps=false,by=''}={}){dims[by]=max(0,min(1,k));light.to=0;for(const n in dims)light.to=max(light.to,dims[n]);light.time=max(.01,seconds);if(k>0){light.windows=windows;light.lamps=lamps}},
    // Whether one can look at this place just now, or a wall is before it: the rooms that stage.js draws.
    seen(x,z){const r=roomAt(x,z);return !r||!r.decor||r.decor.visible},
    // The shadows on the floor stand still. After a piece of furniture has moved: once, never in every frame.
    shadows(){world.renderer.shadowMap.needsUpdate=true}};
  function build(){
    if(all)return;
    const models={};for(const h of heroes)Object.defineProperty(models,h,{get:()=>world.model(h)});
    const loose=world.loose||(world.loose=makeLoose()),decor=id=>rooms.filter(r=>r.id===id)[0].decor;
    all=parts.map(([name,make])=>Object.assign({name},make({get season(){return outing.season()},lightDevice:world.lightDevice,reduced,models,scene:world.scene,world,rooms,decor,loose,find:(id,name)=>decor(id).getObjectByName(name),tools})));
    for(const p of all)if(p.root)world.scene.add(p.root)
  }
  function event(d){
    if(!rules)return;
    if(d.game==='rounds')party(d);
    else if(d.what==='medal')medals.give(d.id);
    else for(const p of all)if(p.name===d.game&&p.event)p.event(d.what,d,tools)
  }
  // What all rounds have in common, as in the yard.
  function party(d){
    if(d.what==='call'){pranks.play('friend',1);if(!d.mine){const r=rules.rounds.now();say(called(d.host)+' зовёт играть: '+(r?r.card.title:'').replace(/([^?!])$/,'$1!'),3)}}
    else if(d.what==='join'){if(!d.mine)sound.play('hint')}
    else if(d.what==='beat'){ui.count(String(d.n));pranks.play('car-tick',1)}
    else if(d.what==='phase'){if(d.mine)pranks.play('season-card',1)}
    else if(d.what==='end'){if(d.mine){ui.awards(d.list,me());pranks.play('fanfare',1);for(const q of d.list)if(q.hero===me()&&q.medal)medals.give(q.medal)}}
    else if(d.what==='off'){ui.awards(null);if(d.why==='few')say('Позови друзей: вместе веселее!',3)}
  }

  // To the front door and through it, false: just now he is busy.
  function out(){
    if(!rules||paused()||quiet()||s.door.busy()||rules.busy()||rules.only()||ui.showing())return false;
    if(nooks.busy())nooks.free();if(s.carry)toys.toss();rules.send({x:0,z:4.3},()=>s.door.out());return true
  }
  // ---- The window: what can be played at home, the old toys, and the way out
  function open(){
    if(!rules||paused()||quiet()||s.door.busy()||rules.busy()||rules.only()||ui.showing())return;
    halt(true);const list=rules.menu(),toybox=!$('tricks').hidden&&!hud.classList.contains('kid');
    for(const c of list)if(c.mates)for(const m of c.mates)m.name=called(m.hero);
    if(toybox)list.push({id:'flat:toys',title:'Шалости',icon:'tricks',go:shelf});
    list.push({id:'flat:out',title:'Гулять во дворе',icon:'outdoors',out:true,at:{x:0,z:4.3},then:()=>s.door.out()});
    const r=rules.rounds.now(),pals=r&&r.key!=='end'?r.players().filter(h=>h!==me()&&r.live(h)):[],card=pals.length&&list.find(c=>c.id==='round:'+r.name);if(card)card.mates=pals.map(h=>({hero:h,name:called(h)}));
    ui.window(outing.novelties('flat',list),{tickets,later:waiting('flat',outing.season()),place:'Дома',company:!!s.house&&['girl','dog','cat','red'].some(h=>h!==me()&&s.house.crew.here(h)),medals:medals.list,told:m=>say(medals.count(m.id)?m.name+'!':m.hint,3.2),pick(id){
      const g=list.find(q=>q.id===id);if(!g||!rules)return;
      outing.gifts.tried('flat',g.game);if(g.off){say(reasons[g.off]||g.off,2.4);return}
      // The window is still open at this moment, and with it nothing is free.
      ui.hide();if(nooks.busy())nooks.free();
      // With a toy in the mouth no game would begin, and nobody would know why.
      if(s.carry)toys.toss();
      if(g.go){g.go();return}
      if(g.at){rules.send(g.at,g.then);say('Бежим! '+g.title,1.6)}
    }})
  }

  // ---- A stay begins and ends
  function begin(){
    build();watching=[];const h=s.house;
    if(!h){for(const k in slant)slant[k]=0;s.slung=slant}
    rules=makeHomeGames({host,shut:doors.shut,season:outing.season(),keep,tickets,pro,emit:event,tell:(...v)=>{if(h&&s.house===h)h.tell('game',...v)},games});
    salon=rules.find('spa');clean=false;hud.classList.add('flat-play')
  }
  function reset(){
    if(!rules&&clean)return;
    const r=rules;if(r)r.close();rules=salon=stay=null;watching=[];shown=null;won=false;
    if(all)for(const p of all)if(p.clear)p.clear();
    light.k=light.to=0;for(const n in dims)dims[n]=0;world.dim(0);shot.k=0;shot.on=false;pairing=null;
    if(lent){lent=false;if(!s.house)antics.close()}
    if(!clean){clean=true;last={};others([]);ui.clear();face.act(null);face.hop(0);for(const c of ['flat-play','flat-first','flat-busy','flat-act'])hud.classList.remove(c)}
  }
  const flag=(name,on)=>{if(last[name]!==on){last[name]=on;hud.classList.toggle(name,on)}};
  function come(){if(!rules||!rules.rounds.open())return;if(nooks.busy())nooks.free();if(s.carry)toys.toss();halt(true);rules.rounds.join()}
  // The thing whose old button stands where the yellow one wants to be, and how far away it is.
  function rival(){
    let d=Infinity;const p=!hud.classList.contains('kid')&&!$('play-object').hidden&&fun.place();
    if(p)d=hypot(p.x-s.p.x,p.z-s.p.z);
    return d
  }
  function buttons(){
    const off=paused()||s.door.busy()||quiet()||nooks.busy()||s.activity>0||!!s.wash,name=rules.only(),hush=!paused()&&!!rules.whisper(),o=off&&!hush?null:rules.button();
    // One place, one button: that of the nearer thing. In the middle of a game it is the game's.
    let mine=!!o;if(o&&!rules.busy()&&!name&&!o.hop&&!o.soon)mine=hypot(o.at.x-s.p.x,o.at.z-s.p.z)<rival()+(won?.3:-.05);
    won=mine;shown=mine?o:null;face.act(shown);face.hop(shown&&shown.hop);
    flag('flat-first',mine||rules.busy()||!!name);flag('flat-busy',rules.busy()||!!name);flag('flat-act',mine);
    others(off?[]:rules.extras());
    ui.button(!off&&!rules.busy()&&!name&&!s.carry&&!s.projecting&&!nooks.coming());ui.news(outing.gifts.news('flat'));
    // Somebody calls while he sits in a nook, has a toy in his mouth or lies in the bunk: then it is the banner that asks.
    // The strings and the xylophone cover all the other buttons, only the banner with class `ask` shows through.
    const call=rules.rounds.view(),yes=!!call&&call.call&&(!(mine&&/^round-/.test(o.id))||/strings-on|tunes-on/.test(hud.className))&&!paused()&&!quiet()&&!s.door.busy()&&!s.activity&&!s.wash;ui.round(call,rules.rounds.quit,yes?come:null);{const c=off||paused()?null:rules.rounds.encore();ui.again(c,c&&(()=>rules.rounds.start(c.name)))}ui.gauge(off&&!hush?null:rules.gauge());ui.pads(off?null:rules.pads())
  }
  // Every frame, before the steps of my own hero. In a pause the others go on, my stick does not.
  function frame(dt,a,f){
    const now=where();if(now!==stay){if(rules||!clean)reset();stay=now;if(now)begin()}
    if(!rules)return;
    const held=paused(),halted=held&&!(s.house&&s.house.crew.company());if(held)a=f=0;
    moved=halted?0:dt;
    if(moved>0){
      const n=max(1,Math.ceil(dt/.02)),input={x:Math.cos(s.yaw)*a+Math.sin(s.yaw)*f,z:Math.sin(s.yaw)*a-Math.cos(s.yaw)*f,a,f};
      for(let i=0;i<n&&rules;i++)rules.tick(dt/n,input)
    }
    if(!rules)return;
    if(lent&&(still+=dt)>.4&&!antics.antics.acting('dog')){lent=false;if(!s.house)antics.close()}
    if(rules.drives()){const r=roomAt(s.p.x,s.p.z);if(r&&r.id!==s.room)locate()}
    buttons()
  }

  // ---- The picture: called by stage.js when the usual lens stands ready
  const shot={k:0,on:false},P=new T.Vector3(),Q=new T.Quaternion(),keys=['x','y','z','tx','ty','tz','fov'];let pairing=null;
  function draw(dt,time){
    if(!rules)return;
    const v=s.door.busy()||s.wash||s.activity?null:rules.view(),full=v&&v.tx!==undefined;pairing=v&&!full?v:null;
    shot.k=reduced?full?1:0:max(0,min(1,shot.k+(full?dt/(v.time||.6):-dt/.6)));
    if(full){const e=shot.on&&!v.cut?1-exp(-dt*(v.follow||5)):1;for(const n of keys){const to=v[n]===undefined?50:v[n];shot[n]=shot.on?shot[n]+(to-shot[n])*e:to}shot.on=true}
    // `yaw`: the usual lens waits behind this one with the same view, so that the stick leads where one sees it afterwards.
    if(full&&v.yaw!==undefined&&shot.k>=1)s.yaw=v.yaw;
    if(shot.k>0){
      const c=world.camera,k=smooth(shot.k),was=c.fov;P.copy(c.position);Q.copy(c.quaternion);
      c.position.set(shot.x,shot.y,shot.z);c.lookAt(shot.tx,shot.ty,shot.tz);
      Q.slerp(c.quaternion,k);P.lerp(c.position,k);c.quaternion.copy(Q);c.position.copy(P);c.fov=was+(shot.fov-was)*k
    }else shot.on=false;
    if(light.k!==light.to){const n=dt/light.time;light.k=light.to>light.k?min(light.to,light.k+n):max(light.to,light.k-n);world.dim(smooth(light.k),light)}
    for(const p of all)if(p.update)p.update(moved>0?dt:0,time,rules.find(p.name),rules.w,world.camera)
  }

  // ---- Fingers and keys
  function tap(x,y){
    if(!rules)return false;
    const off=p=>{const v=world.project(p.x,p.y||0,p.z);return v.front?hypot(v.x-x,v.y-y):1e9},floor=()=>world.groundPoint(x,y);
    if(rules.busy()){if(rules.tap(floor(),off))return true;rules.stop();return 'floor'}
    if(free()){
      const q=rules.things().filter(p=>off(p)<(p.r||46)&&world.sees(p.x,p.y||.2,p.z)).sort((a,b)=>off(a)-off(b))[0];
      if(q){q.tap();return true}
    }
    // In a round the floor is for running, the toys have to wait.
    if(rules.only())return rules.tap(floor(),off)||'floor';
    return false
  }
  function finger(phase,q){if(!rules)return false;if(phase===0&&(paused()||quiet()||s.door.busy()))return false;q.at=p=>world.project(p.x,p.y||0,p.z);return rules.finger(phase,q)}
  function click(id){
    if(!rules)return false;
    if(id==='yard-act-down')return !!shown&&rules.grab(true);
    if(id==='yard-act-up')return rules.grab(false);
    if(!shown)return false;sound.unlock();sound.play('tap');rules.press();return true
  }
  function key(code){
    if(!rules)return false;
    if(code==='KeyG'){open();return true}
    if(code!=='KeyX'&&code!=='Enter'||!shown)return false;
    if(!click('yard-act-down'))click('yard-act');return true
  }
  // A test puts a game of its own at the end of both lists: the numbers of the others stay.
  function plug(name,make,part){reset();games.push([name,make]);if(part){parts.push([name,part]);all=null}}
  return {plug,frame,draw,reset,tap,finger,click,key,out,keyup(code){if(rules&&(code==='KeyX'||code==='Enter'||!code))rules.grab(false)},window:open,
    // For main.js: my hero is led by a game, or a game wants the raw stick.
    steer:(a,f,dt)=>!!rules&&rules.steer(a,f,dt),drives:()=>!!rules&&rules.drives(),speed:()=>rules?rules.speed():1,
    busy:()=>!!rules&&rules.busy(),only:()=>rules?rules.only():'',full:()=>!!rules&&rules.full(),mute:()=>!!rules&&rules.mute(),
    call(){if(rules)rules.call()},free(){if(rules&&!auto)rules.call()},jump:()=>!!rules&&rules.jump(),voice:()=>!!rules&&rules.voice(),films:()=>lent,
    has:b=>!!rules&&rules.has(b),holds:b=>rules?rules.holds(b):0,nameless:b=>!!rules&&rules.nameless(b),
    secret:b=>!!rules&&rules.secret(b),nooks:()=>!!rules&&rules.nooks(),keeps:h=>!!rules&&rules.keeps(h),fit(b,h){if(rules)rules.fit(b,h)},
    pair:()=>pairing,close:()=>shot.k>.5,view:()=>!!rules&&(shot.k>.02||!!pairing),
    greet(h){if(rules)rules.greet(h);if(s.house)marks.forEach((n,i)=>{const v=outing.keep.get(n);if(v)s.house.tell('keep',i,v)})},hear(h,v){if(rules)rules.hear(h,v)},hearKeep,
    get rules(){return rules},get salon(){return salon&&salon.now},parts:()=>all,tools,shot,light}
}
