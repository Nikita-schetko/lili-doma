import {pointIcon} from './icon.js';
import {makeBalloon} from './balloon.js';
import {makeMouse} from './mouse.js';
import {makeTower} from './tower.js';
import {clamp,turn} from './navigation.js';

const $=id=>document.getElementById(id);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const games=[null,
  {name:'balloon',make:makeBalloon,room:'lounge',goal:7,join:'К шарику',verb:'Отбить',title:'Шарик',
   cue:'Отбивай шарик лапкой или прыгай!',spots:[{x:1.075,z:-2.46},{x:-1.14,z:-2.46}]},
  {name:'mouse',make:makeMouse,room:'kitchen',goal:5,join:'К мышке',verb:'Поймать',title:'Мышка',
   cue:'Беги за мышкой или коснись её!',spots:[{x:4.86,z:-1.95},{x:4.17,z:-1.97}]},
  {name:'tower',make:makeTower,room:'playroom',goal:6,join:'К кубикам',verb:'Строить',title:'Замок',
   cue:'Коснись кубиков, чтобы построить замок!',spots:[{x:8.73,z:-2.89},{x:7.47,z:-2.88}]}
];
function show(el,on){if(el.hidden===on)el.hidden=!on}
function label(el,value){if(el.textContent!==value)el.textContent=value}
function icon(el,name){
  if(el.dataset.game===name)return;
  el.dataset.game=name;
  pointIcon(el.querySelector('use'),name+'-icon')
}

// A single shared toy per walk. Sequence numbers order restarts; within one
// game, steps only advance. Simultaneous taps produce one hit on both screens.
export function makeTricks(world,s,{go,stop,announce,burst,send,sound,practice,oldToy,underFinger}){
  const shelfButton=$('toybox'),list=$('trick-list'),bar=$('trick-state'),join=$('trick-join'),hit=$('trick-hit');
  const count=$('trick-count'),hitName=hit.querySelector('span'),joinName=join.querySelector('span');
  const models=[];
  let id=0,kind=0,score=0,age=0,actor=0,seen=0;
  let invited=0,chosen=0,approach=false,running=false,auto=false,queued=false,visible=0,ready=false;
  const me=()=>Number(s.role==='cat');
  const done=()=>!!kind&&score===games[kind].goal;
  const target=()=>games[kind].spots[me()];
  const canPlay=()=>s.mode==='chase'&&s.stroll&&ready;
  // In the flat of the common yard Lili and a cat must both be there, see home-crew.js: without
  // the other half the three toys are put away, and nobody waits for him.
  const lonely=()=>!!s.house&&!s.house.paired();
  function shelf(open){
    if(open&&!canPlay())return;
    list.hidden=!open;shelfButton.setAttribute('aria-expanded',String(open));
    if(open){stop();announce('');$('toy-balloon').focus({preventScroll:true})}
  }
  function cancel(){
    if(auto)return;
    if(approach){chosen=0;approach=false}
    queued=running=false
  }
  function leave(){
    chosen=s.activity=0;approach=queued=running=false;
    seen=id;bar.hidden=hit.hidden=true
  }
  function reset(){
    if(visible)models[visible].reset();
    invited=visible=id=kind=score=age=actor=0;leave();shelf(false);
    ready=false;$('tricks').hidden=join.hidden=true
  }
  function path(p){
    // navigate() cancels any previous automatic walk including a guitar cue.
    auto=true;go({x:p.x,z:p.z,stance:true});auto=false
  }
  function halt(){auto=true;stop();auto=false}
  function start(i,newRound=false){
    if(!canPlay()||lonely())return;
    halt();leave();shelf(false);
    if(newRound||i!==kind||done()){
      id=2*(1+Math.floor(id/2))+me();kind=i;actor=me();age=score=0;
    }
    chosen=seen=id;approach=true;send();
    path(target());announce('Бегу! '+games[i].title,1.18)
  }
  function bind(el,fn){
    $(el).onclick=()=>{if(canPlay()){sound.unlock();sound.play('tap');fn()}}
  }
  bind('toybox',()=>shelf(true));
  bind('trick-close',()=>shelf(false));
  list.onclick=e=>{if(e.target===list)shelf(false)};
  bind('trick-stop',()=>{halt();leave();announce('')});
  bind('trick-join',()=>start(kind));
  bind('trick-hit',use);
  games.forEach((g,i)=>{if(g)bind('toy-'+g.name,()=>start(i))});
  for(const key of ['guitar','paper','foam'])bind('toy-'+key,()=>{
    shelf(false);halt();leave();oldToy(key)
  });

  function pack(m){
    // Presence belongs to the sender. A previous hit can survive a reconnect
    // without keeping a spectator camera or an invitation stuck on that toy.
    if(id&&m.c===1)m.toy=[id,kind,score,Math.round(age*1000),actor,chosen?(approach?1:2):0]
  }
  function receive(m,restore){
    if(!m.c||!m.toy)return;
    const [next,game,step,ms,who,presence]=m.toy;
    if(next<id||!games[game]||step>games[game].goal)return;
    if(!restore)invited=presence?next:0;
    if(next===id){
      if(kind!==game||step<score)return;
      if(step===score){
        if(ms>age*1000+360)age=ms/1000;
        actor=Math.max(actor,who);
        return
      }
    }else{
      const same=chosen&&game===kind;
      if(!same){
        if(chosen){if(approach||running)halt();leave()}
      }else chosen=seen=next;
      id=next;kind=game
    }
    if(running)halt();
    running=queued=false;score=step;actor=who;age=ms/1000;
    if(restore&&presence){
      chosen=seen=id;approach=presence===1;
      if(approach)path(target())
    }else if(step&&ms<420)feedback()
  }
  function feedback(){
    const {room}=games[kind];
    if(s.room!==room)return;
    sound.play(kind===1?'volley':kind===2?'mouse':done()?'crumble':'block',score);
    if(!chosen)return;
    if(done())announce(kind===1?'Семь передач!':kind===2?'Поймали мышку!':'Ба-бах! Вот это грохот!',2.1);
    else if(kind===3&&score===5)announce('Готово! Теперь прыгай или жми «Бабах!»',2.3);
    else if(kind===1)announce(score%2?'Лови, Винтер!':'Лови, Лили!',.9)
  }
  function advance(who){
    if(done())return;
    if(running)halt();
    actor=who;queued=running=false;score++;age=0;feedback();send()
  }
  function cooldown(){
    if(done())return 2.05;
    if(kind===2)return 1.66;
    if(kind===3)return score===5?1.12:.58;
    return score%2===me()?1.25:2.5
  }
  function use(){
    if(!canPlay()||!chosen||approach||running||!list.hidden)return;
    if(done()){if(age>=2.05)start(kind,true);return}
    queued=true
  }
  function point(){
    return models[kind].point
  }
  function strike(){
    const p=point(),d=dist(s.p,p);
    if(kind===3){
      if(d<1.15){advance(me());return}
      path(target())
    }else{
      if(d<.57&&(kind===2||p.y<.73||s.air)){advance(me());return}
      if(d<.02)return;
      const dx=(s.p.x-p.x)/d,dz=(s.p.z-p.z)/d;
      path({x:p.x+dx*.26,z:p.z+dz*.26})
    }
    running=true
  }
  function companion(other){
    if(!chosen||!kind||done())return;
    const k=1-me(),spot=games[kind].spots[k];
    if(approach||visible!==kind)return spot;
    const p=point();
    if(kind===2&&score&&actor===me()&&age>=1.68&&!running)return p;
    if(dist(other,spot)<.11)other.heading=Math.atan2(p.x-other.x,p.z-other.z);
    return spot
  }
  function act(dt){
    const p=point(),d=dist(s.p,p),other=s.other;
    if(s.speed<.05&&d>.06)s.heading+=turn(s.heading,Math.atan2(p.x-s.p.x,p.z-s.p.z))*(1-Math.exp(-dt*13));
    if(!list.hidden||done())return;
    if(kind===1&&age>1&&d<.56&&s.air&&s.p.y+.72>p.y&&s.p.y-.09<p.y){advance(me());return}
    if(kind===2&&age>1.62&&d<.49){advance(me());return}
    if(kind===3&&score===5&&age>.75&&s.air&&d<1.18&&s.p.y>.25){advance(me());return}
    if(queued&&age>=cooldown()){
      if(!running)strike();
      else if(d<(kind===3?1.13:.57))advance(me());
      return
    }
    if(!practice()||running)return;
    if(kind===1&&score%2!==me()&&age>1.61&&dist(other,p)<.68)advance(1-me());
    else if(kind===2&&score&&actor===me()&&age>1.85&&dist(other,p)<.46)advance(1-me());
    else if(kind===3&&score>0&&score<5&&actor===me()&&age>1.26&&dist(other,p)<1.25)advance(1-me())
  }
  function tap(x,y){
    if(!canPlay()||!visible)return false;
    const p=models[visible].point;
    const size=visible===3?.64:visible===2?.35:.4;
    const radius=clamp(world.renderer.domElement.clientHeight*size/world.camera.position.distanceTo(p),41,185);
    if(!underFinger(x,y,p,radius))return false;
    if(!chosen||approach)start(visible);
    else use();
    return true
  }
  function controls(enabled){
    const active=!!chosen&&!approach,invite=!!kind&&!chosen&&invited===id&&id!==seen&&!done()&&!lonely();
    show($('tricks'),enabled);show(join,enabled&&invite);
    if(invite){icon(join,games[kind].name);label(joinName,games[kind].join)}
    show(bar,active);show(hit,enabled&&active);
    if(!active)return;
    const g=games[kind];
    icon(bar,g.name);
    if(+bar.dataset.step!==score)bar.dataset.step=String(score);
    label(count,done()?'Ура!':kind===3&&score===5?'Замок готов!':g.title+'  '+score+'/'+(kind===3?5:g.goal));
    const wait=age<cooldown()||running||queued;
    if(hit.disabled!==wait)hit.disabled=wait;
    label(hitName,done()?'Ещё раз':running?'Бегу!':kind===3&&score===5?'Бабах!':g.verb)
  }
  function update(dt,enabled,occupied){
    const playing=s.stroll&&(s.mode==='chase'||s.mode==='watch');
    ready=!!(playing&&enabled);
    if(!playing){if(id||visible||!$('tricks').hidden)reset();return}
    if(!ready&&!list.hidden)shelf(false);
    const prev=age;
    if(id)age=Math.min(60,age+dt);
    if(chosen&&approach&&dist(s.p,target())<.08&&!s.air){
      halt();approach=false;announce(games[kind].cue,2.15)
    }
    if(chosen&&!approach&&(s.room!==games[kind].room||
       kind!==2&&dist(s.p,kind===1?{x:0,z:-2.56}:{x:8.19,z:-3.53})>1.75))leave();
    const watch=s.mode==='watch';
    const here=games.findIndex(g=>g&&g.room===s.room);
    const game=here>0&&!occupied&&!lonely()?here:0;
    if(visible!==game){
      if(visible)models[visible].reset();
      visible=game;
      if(visible&&!models[game])models[game]=games[game].make(world.scene)
    }
    const live=visible&&visible===kind&&(chosen||!done()||age<2);
    if(game){
      if(live)models[game].update(age,score,done());
      else models[game].update(3,0,false)
    }
    const watchingToy=watch&&s.p.move?.toy?.[0]===id&&s.p.move.toy[5]===2;
    const camera=live&&(watchingToy||chosen&&!approach)?kind:0;
    if(camera!==s.activity){s.activity=camera;s.resetCamera=true}
    if(live&&dt>0){
      if(score&&age<.44){
        const animal=actor===me()?s:s.other;
        if(!animal.air)animal.swat=Math.sin(Math.PI*(age/.44*.72+.28))
      }
      const celebrate=kind===1?.85:kind===2?.28:.67;
      if(done()&&prev<celebrate&&age>=celebrate){
        burst(point());sound.play('win')
      }
      if(ready&&chosen&&!approach)act(dt)
    }
    controls(canPlay())
  }
  return {shelf,leave,hit:use,tap,pack,receive,reset,update,companion,cancel,selected:()=>!!chosen}
}
