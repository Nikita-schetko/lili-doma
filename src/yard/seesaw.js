import {props,floorY} from './layout.js';
import {turn} from '../navigation.js';
import {resetJump} from '../leap.js';

// The seesaw in the yard, used as a catapult. No polygons here: a test plays it
// in Node. Who sits where is written on the body itself as `perch`: 0 on the
// ground, 1 on the end towards -X, 2 on the other one. The plank is worked out on
// every screen from these numbers and from the pushes, so it needs no messages.
const {PI,sin,cos,abs,min,max,hypot,atan2,ceil}=Math;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const base=props.find(p=>p.kind==='seesaw');
// Height of the pivot, of a seat over the plank, and how far the plank can tilt
// before it meets its tyres.
export const board={x:base.x,z:base.z,pivot:.32,seat:1.03,top:.135,max:.165};
// How high the friend flies, and how long.
export const flight={height:2.4,time:1.35};
const squat=.15,hopUp=.34,hopTime=.42,hard=3.1;
// Where on the end each of them sits: a dog is longer than a child.
const place={girl:.98,dog:.95,cat:.87},weight={girl:3,dog:2,cat:1};
const side=end=>end===1?-1:1;
const soft=u=>u*u*(3-2*u);

export function makeSeesaw({walk,nav,random=Math.random,emit=()=>{}}){
  const {girl,dog,cat}=walk;
  const see={tilt:board.max,spin:0,bump:0};
  // What only this screen has to know about a body: his hop, his flight, how far he
  // has sat down. `ghost` is the flight of somebody else's hero, see fit().
  const notes=new Map();
  const note=a=>{let r=notes.get(a);if(!r)notes.set(a,r={arc:null,ghost:null,tired:0,want:false,sit:0,dip:0,shape:{lean:0,rear:0,flip:0,sit:0,fly:0,dip:0,haunch:0}});return r};
  let on=false,leave=null,pal=null,patience=0,answer=2,prompt=null,tug=0,loose=true,awake=0,rest=1,lift=0,sure=false;
  // Both seats are taken: whoever stands there stamps his feet, and the plank throws them up.
  let stamp=0,stampAt=0,rested=0;

  const away=a=>!!walk.crew&&walk.crew.far(a);
  const kind=a=>a===girl?'girl':a===dog?'dog':'cat';
  const hero=()=>walk.who==='cat'?cat:walk.who==='dog'?dog:girl;
  const second=()=>walk.mate&&walk.mate.out?walk.mate:null;
  const everyone=()=>[girl,dog].concat(walk.tom&&walk.tom.out?[cat]:[],second()||[]);
  const mine=()=>everyone().filter(a=>!away(a)&&a!==walk.mate);
  // Somebody else really plays this one here, he is not just a puppet.
  const heroes=['girl','dog','cat','red'];
  const played=a=>away(a)&&heroes.some(h=>walk.crew.body(h)===a&&walk.crew.here(h));
  const sitter=(end,but)=>everyone().find(a=>a!==but&&a.perch===end)||null;
  // Whose seat it is when two sit down in the same moment. A friend nobody plays gives way.
  const rank=a=>(a===hero()||played(a)?0:10)+(a===girl?0:a===dog?1:(a===cat)===(walk.skin!=='red')?2:3);

  // Thrown up by the plank, not just hopping.
  const flying=a=>{const r=notes.get(a);return !!r&&!!(r.ghost||r.arc&&r.arc.how==='fly')};
  const has=a=>!!a.perch||!!(notes.get(a)&&notes.get(a).arc);
  // The place of a sitter, on the plank as it lies right now.
  function seat(end,who='girl'){
    const s=side(end),r=place[who],c=cos(see.tilt),n=sin(see.tilt);
    return {x:board.x+c*r*s-n*board.top,y:board.pivot+n*r*s+c*board.top,z:board.z}
  }
  const facing=end=>end===1?PI/2:-PI/2;
  // Firm ground next to an end, as close as possible to `p` or in the direction `to`.
  function ground(end,a,p,to){
    const s=side(end),x=board.x+s*place[kind(a)];let best=null,cost=Infinity;
    for(const [dx,dz] of [[0,.62],[0,-.62],[s*.3,.66],[s*.3,-.66],[-s*.35,.62],[-s*.35,-.62],[s*.68,0],[s*.3,1],[s*.3,-1],[-s*.4,1.05],[-s*.4,-1.05],[0,1.5],[0,-1.5]]){
      const q={x:x+dx,z:board.z+dz};
      if(!nav.valid(q.x,q.z,.27))continue;
      const l=hypot(dx,dz);let k=1.4*l+(p?.6*gap(p,q):0)-(to?1.2*(dx*to.x+dz*to.z)/l:0);
      for(const b of everyone())if(b!==a&&!b.perch&&gap(b,q)<.5)k+=3;
      if(k<cost){cost=k;best=q}
    }
    return best||{x:x,z:board.z+1.5}
  }

  // ---- In the air
  function arc(a,how,height,time,wait,to){
    const r=note(a);
    r.arc={how,height,time,t:-wait,wait,to,from:null,end:a.perch};r.ghost=null;r.want=false;
    a.pace=a.speed=0;a.v=0
  }
  // Up onto the end, with a short crouch before it. The seat is his from the take-off.
  function climb(a,end){const far=gap(a,seat(end))>1.6;arc(a,'on',far?.75:.3,far?.62:.4,squat,null);note(a).arc.end=end}
  function down(a,to){
    const q=ground(a.perch,a,null,to);
    arc(a,'off',.3,.42,.06,{x:q.x,y:floorY,z:q.z})
  }
  const bounce=a=>arc(a,'hop',hopUp,hopTime,squat,null);
  function fly(a){
    // Thrown up in the middle of his own bounce: he makes up for it as soon as he is back.
    const r=note(a),again=r.want||!!r.arc;
    arc(a,'fly',flight.height,flight.time,0,null);r.want=again;
    if(a===girl)girl.cheer=1
  }
  function glide(a,r,dt){
    const c=r.arc,p=c.to||seat(c.end,kind(a));
    c.t+=dt;
    if(c.t<0){
      if(c.how!=='on')sitDown(a,dt);
      a.windup=max(.001,-c.t/c.wait*.17);
      if(c.how==='on')a.heading+=turn(a.heading,atan2(p.x-a.x,p.z-a.z))*(1-Math.exp(-dt*22));
      return
    }
    if(!c.from){
      c.from={x:a.x,y:a.y,z:a.z};a.windup=0;a.impact=0;
      if(c.how==='on'){a.perch=c.end;emit('seesaw-on',{x:p.x,z:p.z,end:c.end,me:a===hero()})}
      if(c.how==='off')a.perch=0
    }
    const u=min(1,c.t/c.time),f=c.from;
    a.x=f.x+(p.x-f.x)*u;a.z=f.z+(p.z-f.z)*u;a.y=f.y+(p.y-f.y)*u+c.height*4*u*(1-u);
    a.v=((p.y-f.y)+c.height*4*(1-2*u))/c.time;a.air=true;a.impact=0;a.floor=min(p.y,a.y);
    a.heading+=turn(a.heading,c.how==='off'?atan2(p.x-f.x,p.z-f.z):facing(c.end))*(1-Math.exp(-dt*12));
    if(u<1)return;
    r.arc=null;a.air=false;a.v=0;a.y=a.floor=p.y;a.impact=.235;r.dip=1;
    if(c.how==='off'){a.goal=null;a.way=[];return}
    // Down comes his end, softly after a flight and with all his might after a bounce.
    if(c.how==='hop'){emit('seesaw-push',{end:c.end,x:p.x,y:p.y,z:p.z});push(c.end)}
    else{see.spin-=side(c.end)*(c.how==='fly'?.9:.6)*weight[kind(a)]/3;emit('seesaw-land',{x:p.x,y:p.y,z:p.z,flew:c.how==='fly'});if(a===pal)answer=.7+random()*.9}
  }
  function sitDown(a,dt){
    const p=seat(a.perch,kind(a));
    a.x=p.x;a.y=a.floor=p.y;a.z=p.z;a.air=false;a.v=0;a.pace=a.speed=0;
    a.heading+=turn(a.heading,facing(a.perch))*(1-Math.exp(-dt*14))
  }

  // ---- The plank
  // Somebody has landed on this end with a thump. Whoever sits on the other one
  // goes up. Every screen does this by itself when it hears of it; the body is
  // moved by its owner, the others show the same flight at once, see fit().
  function push(end){
    see.spin=-side(end)*hard;
    const b=sitter(3-end);
    if(!b)return;
    const r=note(b);
    if(away(b)){if(r.ghost||b.air)return;r.ghost={t:0,y:b.y};r.tired=0}
    else{if(r.arc&&r.arc.how!=='hop')return;fly(b)}
    // Whoever looks on throws up her arms as well.
    if(on&&!girl.perch&&!away(girl))girl.cheer=1;
    emit('seesaw-fly',{x:b.x,y:b.y,z:b.z,end:3-end,who:kind(b),body:b,me:b===hero()})
  }
  function swing(dt){
    let a=0,b=0;
    for(const q of everyone())if(q.perch&&!q.air){const w=weight[kind(q)];if(q.perch===1)a+=w;else b+=w}
    // Two of the same weight sway about the middle, an empty plank falls back to its last side.
    const pull=a||b?20*(a-b)/(a+b+.6):3*rest,level=a&&a===b?9:0;
    for(let n=ceil(dt/.008),h=dt/n;n--;){
      let f=pull-level*see.tilt-1.7*see.spin;
      const over=abs(see.tilt)-board.max;
      // The tyres: they give a little and push back.
      if(over>0){
        const s=see.tilt>0?1:-1;
        if(see.spin*s>.55&&!see.bump){see.bump=1;emit('seesaw-bump',{x:board.x-s*board.seat,z:board.z,end:s>0?1:2,force:min(1,see.spin*s/hard)})}
        f-=s*over*2600+30*see.spin
      }else if(over<-.03)see.bump=0;
      see.spin+=f*h;see.tilt+=see.spin*h
    }
    if(abs(see.tilt)>board.max*.6)rest=see.tilt>0?1:-1;
    if(!(abs(see.tilt)<1)){see.tilt=board.max*rest;see.spin=0}
  }

  // ---- The heroes of other players
  // Their message is a little late, the plank is here. Whoever sits is shown on this
  // plank, and a flight begins with the push instead of a third of a second later.
  function fit(a){
    if(!a.perch||!away(a)){const r=notes.get(a);if(r&&r.ghost&&away(a))r.ghost=null;return}
    const r=note(a),p=seat(a.perch,kind(a)),g=r.ghost;
    if(g){
      const u=min(1,g.t/flight.time);
      a.x=p.x;a.z=p.z;a.y=g.y+(p.y-g.y)*u+flight.height*4*u*(1-u);a.air=true;a.v=((p.y-g.y)+flight.height*4*(1-2*u))/flight.time;a.floor=p.y;return
    }
    if(!a.air)r.tired=0;
    if(!a.air||r.tired>0){a.x=p.x;a.y=a.floor=p.y;a.z=p.z;a.air=false;a.v=0}
  }

  // ---- Friends
  const near=(p,far)=>everyone().some(a=>played(a)&&!a.perch&&gap(a,p)<far);
  function choose(){
    const c=seat(1);
    return mine().filter(a=>a!==hero()&&!a.perch&&!note(a).arc&&!(a===cat&&walk.tom.on)&&gap(a,c)<12)
      .sort((a,b)=>gap(a,board)+(a===cat?1.6:0)-gap(b,board)-(b===cat?1.6:0))[0]||null
  }
  function friends(k,dt,me){
    const end=3-me.perch,who=sitter(end);
    if(who&&!away(who)&&who!==me)pal=who;else if(who||pal===me)pal=null;
    if(who&&who===pal){
      const r=note(pal);
      // A real player stands next to it and wants to sit here.
      if(!r.arc&&near(seat(end),1.7)){down(pal);pal=null;patience=6}
      else if(!r.arc&&!note(me).arc&&(answer-=dt)<0){r.want=true;answer=2.6+random()*2.4}
    }else if(!who){
      // But one who only looks on does not keep the seat empty for ever.
      if(awake<9&&near(board,3.2))patience=max(patience,3);
      if((patience-=dt)<0){
        if(!pal)pal=choose();
        const r=pal&&note(pal);
        if(pal&&!r.arc){
          const p=ground(end,pal,pal),s=seat(end,kind(pal));
          if(k.go(pal,p,2.7,dt,.14)||patience<-1&&gap(pal,s)<.95){
            if(gap(pal,s)<1.5)climb(pal,end);else{pal=null;patience=4}
            answer=1.6+random()
          }else if(patience<-9){pal=null;patience=4}
        }
      }
    }
    // Whoever has no seat stands behind the plank and looks on.
    let n=0;
    for(const a of mine())if(a!==me&&a!==pal&&!a.perch&&!note(a).arc&&!(a===cat&&walk.tom.on)){
      const q={x:board.x-(n++?1:.3),z:board.z-1.35};
      if(k.go(a,q,2.2,dt,.2))k.face(a,{x:board.x+(a===cat?.2:0),z:board.z},dt,5)
    }
  }

  // ---- The scene of whoever is played
  function free(me){
    return [1,2].filter(e=>{const b=sitter(e,me);return !b||!away(b)&&b!==me&&rank(b)>9}).sort((a,b)=>gap(me,seat(a))-gap(me,seat(b)))[0]||0
  }
  const above=a=>!a.air&&a.floor>.3&&abs(a.x-board.x)<base.w/2+.3&&abs(a.z-board.z)<base.d/2+.3;
  const under=a=>abs(a.x-board.x)<base.w/2+.15&&abs(a.z-board.z)<base.d/2+.15;
  function* ride(k){
    let me=hero(),end=free(me);
    if(!end)return;
    const lock=gentle=>k.lock(gentle?me===girl:true,gentle?me===dog:true,9,gentle,gentle?me===cat:true);
    lock(true);
    for(let t=0;walk.tom&&walk.tom.arc&&t<1;)t+=yield;
    // Somebody was quicker: the other end will do as well.
    const taken=()=>{const b=sitter(end,me);return !!b&&(played(b)||b===me)};
    if(!above(me)){
      me.goal=null;let p=ground(end,me,me);
      for(let t=0;t<9;){
        const dt=yield;t+=dt;
        if(taken()){end=free(me);if(!end)return;p=ground(end,me,me);me.goal=null}
        if(k.go(me,p,2.6,dt,.12)||t>.8&&gap(me,seat(end))<.9)break
      }
    }
    if(taken())end=free(me);
    if(!end||gap(me,seat(end))>(above(me)?3:1.5))return;
    lock(false);
    on=true;leave=null;tug=0;loose=false;pal=null;answer=2.2;awake=0;lift=0;sure=false;
    // With other players about the seat is left to them for a while.
    patience=walk.crew&&walk.crew.company()&&near(board,9)?4:.35;
    climb(me,end);
    prompt={id:'seesaw-jump',label:'Прыг!',icon:'jump',face:'antic-jump',at:me,tap(){const a=hero();if(a.perch)note(a).want=true}};
    for(;;){
      const dt=yield;
      me=hero();prompt.at=me;awake+=dt;
      const r=note(me);
      if(!r.arc&&!me.perch)break;
      // Two may have jumped for the same seat. By now it is known whose it is.
      if(!sure&&awake>1.5&&me.perch&&!r.arc&&!leave){sure=true;emit('seesaw-seat',{x:me.x,z:me.z,end:me.perch})}
      if(me.perch)friends(k,dt,me);
      if(leave&&me.perch&&!r.arc)down(me,leave);
    }
    // Back on the ground. The friend follows by himself, see tick().
    quit()
  }
  function quit(){on=false;leave=null;pal=null;prompt=null;tug=0}

  // ---- Every frame
  function tick(dt,stick=0,input=null){
    if(!(dt>0))return;
    rested=max(0,rested-dt);
    if(stamp>0&&(stamp-=dt)<=0){stamp=0;const me=hero(),p=seat(stampAt);if(sitter(stampAt)&&!me.perch&&gap(me,p)<3){emit('seesaw-push',{end:stampAt,x:p.x,y:p.y,z:p.z});push(stampAt)}}
    // A cat who has gone home leaves his seat to the next one.
    if(walk.tom&&!walk.tom.out&&cat.perch){cat.perch=0;note(cat).arc=null}
    if(walk.mate&&!walk.mate.out)walk.mate.perch=0;
    // Nobody near, the plank at rest: nothing to do for the whole walk.
    if(!on&&abs(see.spin)<.02&&abs(see.tilt)>board.max-.01&&!everyone().some(a=>has(a)||note(a).sit||gap(a,board)<3))return;
    swing(dt);
    for(const a of everyone()){
      const r=note(a);
      r.sit+=((a.perch&&!(r.arc&&r.arc.how==='on'&&!r.arc.from)?1:0)-r.sit)*(1-Math.exp(-dt*11));if(r.sit<.002)r.sit=0;
      r.dip=max(0,r.dip-dt*3.2);
      if(away(a)){
        r.arc=null;r.want=false;r.tired=max(0,r.tired-dt);
        if(r.ghost&&(r.ghost.t+=dt)>=flight.time){r.ghost=null;r.tired=.9;emit('seesaw-land',{x:a.x,y:a.y,z:a.z,flew:true})}
        // fit() follows from crew.js, right after his own message has been put on.
        continue
      }
      if(r.arc){glide(a,r,dt);continue}
      if(!a.perch){
        // With an ordinary jump onto the plank one sits down as well.
        if(a!==girl&&above(a)&&!(a===cat&&walk.tom.on)){if(a===hero()&&!walk.busy()&&free(a))walk.play('guest',ride);else slip(a)}
        // Winter comes out next to the girl, and she may be up here right now: not under the plank.
        else if(a.y<.1&&!a.air&&under(a)){const q=ground(a.x<board.x?1:2,a,a);a.x=q.x;a.z=q.z;a.goal=null}
        continue
      }
      sitDown(a,dt);
      // The same seat for two: the first in the row keeps it.
      const b=sitter(a.perch,a);
      if(b&&rank(b)<rank(a)){if(a===hero()&&on&&free(a)&&!sitter(3-a.perch)){const e=3-a.perch;climb(a,e)}else down(a);continue}
      // Nobody of mine stays up here without the game: his player has left, or it is over.
      if(!on){down(a);continue}
      if(r.want){r.want=false;bounce(a)}
    }
    if(on){
      // A firm push on the stick means: down again.
      if(stick<.2)loose=true;
      tug=stick>.35?tug+dt:0;
      if(tug>(loose?.22:2.5)&&!leave)leave=input&&stick>0?{x:input.x/stick,z:input.z/stick}:{x:0,z:0};
      const up=everyone().some(flying);
      lift+=((up?1:0)-lift)*(1-Math.exp(-dt*(up?3.6:1.6)))
    }
    // Lili needs her back: the cat gets off when she sits up here.
    if(dog.perch&&walk.tom&&walk.tom.on&&!away(cat))walk.tom.alight()
  }
  // Off the plank without a seat of his own.
  function slip(a){
    const e=a.x<board.x?1:2,q=ground(e,a,a);arc(a,'off',.22,.36,0,{x:q.x,y:floorY,z:q.z})
  }

  // ---- For walk.js, outing.js and the view
  function offers(){
    const me=hero(),end=!on&&!me.perch&&!me.air&&!walk.treasure&&me.y<.1+(walk.tom&&walk.tom.on&&me===cat?.6:0)&&free(me);
    if(!end){
      const a=sitter(1),b=sitter(2);
      if(on||end!==0||!a||!b||a===me||b===me||walk.busy()||walk.tom&&walk.tom.on&&me===cat)return [];
      const near=gap(me,seat(1))<gap(me,seat(2))?1:2,p=seat(near);
      return [{id:'seesaw-toss',label:'Подкинь!',icon:'jump',face:'antic-jump',at:{x:p.x,z:p.z},range:2.3,bias:-2,tap:()=>toss(near)}]
    }
    const p=seat(end);
    return [{id:'seesaw',label:'На качели!',icon:'seesaw',face:'antic-seesaw',at:{x:p.x,z:p.z},range:1.9,bias:-2.2,scene:ride}]
  }
  // One jump beside the plank, and up he goes on the other end.
  function toss(end){
    const me=hero();emit('seesaw-stamp',{x:me.x,y:me.y,z:me.z,who:kind(me)});
    if(me===girl)girl.cheer=max(girl.cheer||0,1);else if(!me.air)walk.hop();
    if(stamp>0||rested>0)return;
    stamp=me===girl?.5:.88;stampAt=end;rested=2.1
  }
  // A finger on the ground in front of the plank: where to hop off to. Anywhere else it is a bounce.
  function off(q){
    const x=q.x-board.x,z=q.z-board.z,l=hypot(x,z),n=-sin(film.yaw)*x+cos(film.yaw)*z;
    return n>.9&&l<6?{x:x/l,z:z/l}:null
  }
  // The arrow, or a finger on the ground in front: down from here, towards the lens.
  function jump(to){if(!on||!hero().perch)return !!on;if(!leave)leave=to||{x:-sin(film.yaw),z:cos(film.yaw)};return true}
  // Whatever was going on is over: everybody of mine stands on firm ground.
  function release(){
    quit();stamp=0;
    for(const a of [girl,dog,cat]){
      const r=note(a);
      if(away(a))continue;
      const c=r.arc,up=a.perch||c&&c.from;
      r.arc=r.ghost=null;r.want=false;r.sit=r.dip=0;
      if(!c&&!a.perch)continue;
      if(up){const q=c&&c.how==='off'?c.to:ground(a.perch||1,a);a.x=q.x;a.z=q.z}
      a.perch=0;resetJump(a);a.y=a.floor=floorY;a.pace=a.speed=0;a.goal=null;a.way=[]
    }
  }
  // How a body is drawn, for yard-stage.js: `lean` with the plank, `flip` 0..-1 one turn
  // backwards, `fly` 0..1 all paws spread, `sit` 0..1, `rear` and `haunch` how, `dip` the landing.
  function pose(a){
    const r=notes.get(a);
    if(!r||!r.sit&&!a.perch)return null;
    const g=r.ghost||r.arc&&r.arc.how==='fly'&&r.arc,u=g?min(1,max(0,g.t)/flight.time):0,o=r.shape;
    o.fly=g?min(1,6*u,7*(1-u)):0;o.sit=r.sit;o.dip=r.dip;o.haunch=.8*r.sit;
    o.lean=a.perch?side(a.perch)*see.tilt*r.sit*(1-min(1,8*u*(1-u))):0;
    // The pets sit up, with the forepaws on the handle.
    o.rear=a===girl?0:.42*r.sit*(1-o.fly);
    o.flip=g?-soft(min(1,max(0,(u-.1)/.76))):0;
    return o
  }
  const film={id:'seesaw',x:board.x+.12,z:board.z,yaw:-.45,far:3.7,y:1,high:1.25,free:false};
  function view(aspect=1.33){
    if(!on||!hero().perch||away(hero()))return null;
    // Close while they sit, further off for the flight. A lying phone is wide but low.
    const calm=aspect>1.6?3.05:3.55;
    film.y=.9+(aspect>1.6?1.3:1.1)*lift;film.far=calm+((aspect>1.6?5.2:4.6)-calm)*lift;film.high=1.25+.35*lift;
    return film
  }
  return Object.assign(see,{ride,tick,push,offers,jump,off,release,view,pose,fit,seat,sitter,quit,
    prompt:()=>prompt,riding:()=>on,has,flying,friend:()=>pal})
}
