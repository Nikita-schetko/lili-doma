import {pointIcon} from './icon.js';
import * as T from 'three';
import {makeWash} from './wash.js';
import {makeTricks} from './tricks.js';
import {makePaper} from './paper.js';
import {makeBubbles} from './bubbles.js';
import {beat,firstStroke,guitarFX} from './guitar.js';
import {clamp} from './navigation.js';

const $=id=>document.getElementById(id);
const hitAt=.225,all=127;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const count=bits=>{let n=0;while(bits){bits&=bits-1;n++}return n};
function action(key,room,point,length){return {key,room,point,length,id:0,t:length,mask:0,shown:0}}
function alive(e){return e.id>0&&e.t<e.length}

// A newly opened tab needs the last id even when the animation has ended.
// Reserve the exact duration for "finished", including early completion.
export function packAction(e,m){
  if(!e.id)return;
  const end=Math.round(e.length*1000);
  m[e.key]=[e.id,alive(e)?Math.min(end-1,Math.round(e.t*1000)):end,e.mask]
}

export function receiveAction(e,packet){
  if(!packet||packet[0]<e.id)return false;
  const [id,ms,mask]=packet,newer=id>e.id;
  if(!newer&&!alive(e))return false;
  if(newer){
    // Joining a song halfway through must never replay its first notes.
    e.id=id;e.mask=e.shown=0;e.t=e.music?ms*.001:Math.min(.16,ms*.001)
  }
  // Combine simultaneous pops, but never let late packets rewind a roll,
  // revive a completed action or trigger a burst for last round's bubbles.
  e.mask|=mask;
  if(ms>=Math.round(e.length*1000)){
    e.t=e.length;e.shown=e.mask
  }else if(ms*.001>e.t+.4)e.t=ms*.001;
  return newer
}

export function makePlaythings(world,s,{sound,go,stop,frame,announce,burst,send,practice}){
  const roll=makePaper(world.scene),bath=makeBubbles(world.scene);
  const paper=action('paper','wc',roll.point,7+hitAt);
  const duckHome=bath.duck.position.clone();let floating=false;
  const foam=action('foam','bath',{x:2.518,y:.66,z:3.43},18+hitAt);
  const guitar=guitarFX(world.scene);
  const strings=guitar.samples();
  const bass={...action('bass','lounge',strings[2].clone(),2),music:true,spot:{x:.89,z:-1.948}};
  const treble={...action('treble','lounge',strings[8].clone(),2),music:true,spot:{x:.963,z:-2.71}};
  const actions=[paper,foam,bass,treble],button=$('play-object'),label=$('object-label');
  const screen=new T.Vector3(),canvas=world.renderer.domElement;
  let pending=null,locked=0,focus=null,complete=0,answered=0;
  const cat=()=>(s.mode==='chase'||s.mode==='watch')&&s.role==='cat';
  const part=()=>cat()?treble:bass;
  const partner=e=>e===bass?treble:bass;
  // The girl washes a Lili whom the game leads as well: nothing is more natural after a walk.
  const nanny=()=>!!s.house&&s.house.hero==='girl'&&s.house.here('dog')&&s.house.crew.mine('dog');
  const wash=makeWash(s,{world,go,stop,send,sound,announce,practice:()=>practice()||nanny(),underFinger,
    prepare(){tricks.shelf(false);tricks.leave();stop();pending=null;foam.t=foam.length}
  });
  $('toy-wash').onclick=wash.start;
  const tricks=makeTricks(world,s,{go,stop,announce,burst,send,sound,practice,underFinger,
    oldToy(key){
      const e=key==='guitar'?part():key==='paper'?paper:foam;
      if(!alive(e)){use(e);return}
      if(nearby()===e)use(e);
      else go({...stance(e),stance:true})
    }
  });
  // `half`: only the other one of a pair has gone, see home-crew.js. Then the games for two end.
  // At home, true or false, a song keeps its id: a friend's row still on its way would start it anew.
  function reset(half){
    if(half===true){
      wash.part();tricks.reset();guitar.reset();answered=0;if(pending&&pending.music)pending=null;
      bass.t=bass.length;treble.t=treble.length;
      return
    }
    wash.reset();tricks.reset();
    for(const e of actions){if(half!==false||!e.music)e.id=0;e.t=e.length;e.mask=e.shown=0}
    pending=focus=null;complete=locked=s.swat=0;s.roomGame=null;button.hidden=true;
    answered=0;guitar.reset();roll.update(-1);bath.update(-1,0,0)
  }
  function nearby(){
    if(s.mode==='chase'&&s.stroll&&s.room==='lounge'&&distance(s.p,part().point)<2.85)return part();
    if(s.room==='wc'||s.room==='passage'&&s.p.z>1.24&&Math.abs(s.p.x-4.475)<.51)return paper;
    if(s.room==='bath'||s.room==='passage'&&s.p.z>1.24&&Math.abs(s.p.x-2.5)<.51)return foam;
    return null
  }
  function stance(e){
    if(e.music)return e.spot;
    return e===paper?(cat()?{x:4.252,z:2.916}:{x:4.388,z:2.828}):
      {x:2.475,z:cat()?2.925:2.849}
  }
  function beginPart(e){
    const other=partner(e);
    e.id=2*(1+Math.floor(e.id/2))+Number(e===treble);
    e.t=alive(other)?other.t%(beat/2):0
  }
  function companionMusic(other){
    if(wash.waiting())return wash.companion();
    if(tricks.selected())return tricks.companion(other);
    // A duet needs both of them. At home without a cat Lili plays for herself.
    if(s.house&&!s.house.paired())return null;
    const lead=part(),reply=partner(lead);
    if(pending!==lead&&!alive(lead)&&!alive(reply))return null;
    if(distance(other,reply.spot)<.045){
      other.heading=Math.atan2(reply.point.x-other.x,reply.point.z-other.z);
      if(alive(lead)&&lead.t>=firstStroke&&!alive(reply)&&lead.id!==answered){
        answered=lead.id;beginPart(reply)
      }
    }
    return reply.spot
  }
  function start(e){
    stop();pending=null;
    s.heading=Math.atan2(e.point.x-s.p.x,e.point.z-s.p.z);
    if(e.music){
      if(s.follow)frame(Math.PI/2+(cat()?.175:-.175));
      locked=.48;beginPart(e);send();return
    }
    if(s.follow)frame(e===paper?Math.PI+.095:Math.PI);
    locked=.43;
    // Low bit identifies the pet so both screens animate the same paw.
    e.id=2*(1+(e.id>>1))+Number(cat());e.mask=e.shown=0;e.t=0;
    if(e===foam)complete=0;
    send()
  }
  function use(e=focus){
    if(!e||locked||pending||s.air||s.windup)return;
    if(alive(e)){
      if(e===paper&&paper.t>1.69&&paper.t<5.5+hitAt){
        paper.t=5.5+hitAt;sound.play('rewind');send()
      }else if(e===foam&&e.mask!==all)announce('Лопай пузыри лапкой или пальцем!',1.9);
      return
    }
    if(e.music&&distance(s.p,e.spot)<.047){start(e);return}
    go({...stance(e),stance:true});pending=e
  }
  function underFinger(x,y,p,r){
    screen.set(p.x,p.y,p.z).project(world.camera);
    return screen.z>0&&screen.z<1&&Math.hypot(x-(screen.x+1)*canvas.clientWidth*.5,
      y-(1-screen.y)*canvas.clientHeight*.5)<r
  }
  function tap(x,y){
    if(wash.tap(x,y))return true;
    if(tricks.tap(x,y))return true;
    if(tricks.selected())return false;
    // With the toys of the free run about, a finger on the strings lets Lili dance as there.
    if(s.mode==='chase'&&s.stroll&&s.room==='lounge'&&!s.basket){
      for(const p of guitar.samples()){
        if(underFinger(x,y,p,clamp(canvas.clientHeight*.17/world.camera.position.distanceTo(p),30,74))){
          use(part());return true
        }
      }
      return false
    }
    if(!focus||focus.music)return false;
    if(focus===foam&&alive(foam)){
      let best=-1,near=Infinity;
      for(let i=0;i<bath.bubbles.length;i++){
        const b=bath.bubbles[i],p=b.position,d=world.camera.position.distanceTo(p);
        const radius=Math.max(32,canvas.clientHeight*b.scale.x/(d*2*Math.tan(world.camera.fov*Math.PI/360))+8);
        if(b.visible&&d<near&&underFinger(x,y,p,radius)){near=d;best=i}
      }
      if(best>=0){foam.mask|=1<<best;send();return true}
    }
    const point=focus.point;
    if(!underFinger(x,y,point,clamp(canvas.clientHeight*.19/world.camera.position.distanceTo(point),45,95)))return false;
    use();return true
  }
  function pack(m){
    wash.pack(m);tricks.pack(m);
    for(const e of actions)packAction(e,m)
  }
  function receive(m,restore=false){
    wash.receive(m,restore);tricks.receive(m,restore);
    for(const e of actions)if(receiveAction(e,m[e.key])){
      if(pending===e&&alive(e))pending=null;
      if(e===foam)complete=0
    }
  }
  function show(enabled){
    const e=enabled&&!s.carry&&!s.projecting?nearby():null;
    focus=e;
    const visible=!!e&&!pending&&!locked&&(!alive(e)||(e===paper?e.t>1.69&&e.t<5.5+hitAt:e===foam&&!complete));
    if(button.hidden===visible)button.hidden=!visible;
    if(!visible)return;
    const mode=e.music?'guitar':e.key;
    if(button.dataset.action!==mode){
      button.dataset.action=mode;pointIcon($('object-icon'),mode+'-icon')
    }
    const txt=e.music?(alive(partner(e))?'Подыграть':'Гитара'):
      e===paper?(alive(e)?'Смотать':'Размотать'):(alive(e)?'Пузыри  '+count(e.mask)+'/7':'Пузыри');
    if(label.textContent!==txt)label.textContent=txt
  }
  function strum(e,prev,gain,enabled){
    const age=e.t-firstStroke,k=Math.floor(age/beat);
    const actor=part()===e?s:s.other;
    if(actor&&!actor.air&&!actor.windup&&distance(actor===s?s.p:actor,e.spot)<.19){
      // One windup and four accented strokes. Moving away leaves the
      // strings ringing but immediately releases the paw for a jump.
      const stroke=Math.round(age/beat);
      if(stroke>=0&&stroke<4){
        const power=Math.cos(Math.PI*(age/beat-stroke))**2;
        actor.swat=power*(stroke%2?.977:1)
      }
    }
    if(gain<=0||k<0||k>3||prev>=firstStroke+k*beat)return;
    sound.play(e.key,4*((e.id>>1)-1)+k,gain);
    if(k===0&&enabled&&gain>.65){
      const other=partner(e);
      if(alive(other)&&other.t>=firstStroke)announce('Лили и Винтер — дуэт!',1.8);
      else announce(e===bass?'Лили играет бас!':'Винтер играет соло!',1.25)
    }
  }
  function update(dt,enabled){
    if(pending&&enabled&&!s.air&&!s.windup&&distance(s.p,stance(pending))<.047)start(pending);
    locked=Math.max(0,locked-dt);
    s.swat=0;
    if((s.mode==='chase'||s.mode==='watch'))s.other.swat=0;
    const listener=s.watchDog?s.other:s.p;
    for(const e of actions)if(alive(e)){
      const prev=e.t;e.t+=dt;
      const gain=clamp((5-distance(listener,e.point))/3,0,1);
      if(e.music){strum(e,prev,gain,enabled);continue}
      if(e.t<.48){
        const actor=Boolean(e.id&1)===cat()?s:s.other;
        if(actor)actor.swat=Math.sin(Math.PI*e.t/.48)**2
      }
      if(gain>0&&prev<hitAt&&e.t>=hitAt){
        sound.play(e===paper?'paper':'duck',0,gain);
        if(enabled&&nearby()===e)announce(e===paper?'Ой, до самого коридора!':'Лопни все 7 пузырей!',1.8)
      }
      if(e===paper&&gain>0&&prev<5.5+hitAt&&e.t>=5.5+hitAt)sound.play('rewind',0,gain)
    }
    guitar.update(alive(bass)?bass.t-firstStroke:-1,alive(treble)?treble.t-firstStroke:-1);
    roll.update(alive(paper)?paper.t-hitAt:-1);
    if(alive(foam)){
      const age=foam.t-hitAt;
      let popped=false;
      if(enabled&&s.room==='bath'&&age>.4){
        const h=s.p.y+(cat()?.51:.66);
        for(let i=0;i<bath.bubbles.length;i++){
          const b=bath.bubbles[i],p=b.position;
          if(b.visible&&!(foam.mask&(1<<i))&&age>i*.245+.54&&
            p.y>=s.p.y-.1&&p.y<=h+b.scale.x&&distance(s.p,p)<.25+b.scale.x){
            foam.mask|=1<<i;popped=true
          }
        }
      }
      if(popped)send();
      if(foam.mask!==foam.shown){
        const bits=foam.mask&~foam.shown;
        for(let i=0;i<7;i++)if(bits&(1<<i))bath.pop(i);
        foam.shown=foam.mask;
        const gain=clamp((5-distance(listener,foam.point))/3,0,1);
        if(gain>0)sound.play('pop',count(foam.mask)-1,gain);
        if(foam.mask===all){
          complete=1.25;
          if(gain>.6){
            sound.play('found',5);burst(foam.point);
            announce('Ура! Все семь лопнули!',2)
          }
        }
      }
      if(complete>0&&(complete-=dt)<=0)foam.t=foam.length;
    }
    // Quick paw wash keeps its own controls and protocol. The two games share one tub.
    const salon=s.games&&s.games.salon,inTub=!!(salon&&salon.id);
    if(inTub||salon&&salon.waiting)wash.cancel();
    wash.update(dt,enabled&&!inTub&&!(salon&&salon.waiting));
    bath.duck.visible=!s.wash;
    bath.update(alive(foam)&&!s.wash?foam.t-hitAt:-1,foam.mask,dt);
    if(inTub){
      bath.duck.position.set(3.152,.522+.011*Math.sin(salon.t*3.4),3.763);floating=true
    }else if(floating){bath.duck.position.copy(duckHome);floating=false}
    s.roomGame=s.room==='bath'&&alive(foam)?'bath':s.room==='wc'&&alive(paper)?'wc':null;
    tricks.update(dt,enabled&&!wash.busy(),!tricks.selected()&&(pending?.music||alive(bass)||alive(treble))&&s.room==='lounge');
    show(enabled&&!tricks.selected()&&!wash.waiting()&&!(s.wash&&nearby()===foam))
  }
  return {place:()=>button.hidden||!focus?null:focus.point,reset,use,tap,update,receive,pack,companionMusic,shelf:tricks.shelf,hit:tricks.hit,leave:tricks.leave,cancel:()=>{pending=null;tricks.cancel();wash.cancel()},busy:()=>locked>0||wash.busy(),wash,
    paper,foam,bubbles:bath.bubbles}
}
