import {water,sniffs,toilets,props,spruce,meadow,zoneAt,front,paving,floorY} from './layout.js';
import {clamp,turn} from '../navigation.js';

// Who am I? The girl has hands, Lili a nose, a tongue and four paws. Here is what each of
// them can do (`offers`, `idle`), what each of them wants (`wish`), the scenes, every one
// for a single body, and the mind of a friend whom nobody plays (`mind`): she does her half
// by herself while the child's stick stays free. No polygons, a test plays it in Node.
//
// What lies about in the yard (bowl, ball, mess, bag) is the only thing that connects the
// two halves. So it does not matter who made it, who is played, or what was broken off in
// the middle: whoever comes next and has the right paws or hands goes on from there.
const {PI,sin,cos,abs,min,max,hypot,atan2}=Math;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const nearest=(p,list)=>list.reduce((a,b)=>!a||gap(b,p)<gap(a,p)?b:a,null);
const bins=props.concat(front.props).filter(p=>p.kind==='bin');
// Lawns with room to throw a ball.
const glade=front.zones.find(q=>q.id==='glade');
export const fields={meadow,glade};
// Where she stands before the water machine, holds the bowl under its tap and puts it down.
export const drink={x:water.standX,z:water.standZ},bowl={x:water.standX+1.05,z:water.standZ-.35};
const tap={x:water.x,z:water.z-.6},side=hypot(tap.x-bowl.x,tap.z-bowl.z);
const beside={x:bowl.x+(tap.x-bowl.x)/side*.5,z:bowl.z+(tap.z-bowl.z)/side*.5},dish={x:bowl.x+.52,z:bowl.z};
const hard=paving.concat(front.paving,front.roads);
export const softly=(x,z)=>!hard.some(r=>x>r.x0-.2&&x<r.x1+.2&&z>r.z0-.2&&z<r.z1+.2);
// How long each of them really takes, see films-roles.js.
const pourFor=1.2,carryFor=.85,downFor=.85;

export function makeRoles({walk,nav,random,emit,steps,away,alone,held,claim,by,count,smelled,heel,start}){
  const {girl,dog,season}=walk,winter=season==='winter';
  const {wait,bring,look,face,go,rest,mime}=steps;
  const before=(a,r)=>({x:a.x+sin(a.heading)*r,z:a.z+cos(a.heading)*r});
  // A film of my own scene. Every screen shows it, see films-roles.js.
  const film=(r,kind,from,to='',x=0)=>{const ok=!!walk.antics&&walk.antics.film(kind,from,to,x);if(ok&&r)r.film=kind;return ok};
  // `quiet`: so long Lili's child has stood there and not wanted the ball. Then something else may be offered.
  const begged={};let asked=-9,handed=0,quiet=0;

  // ---- The scenes. `r` is the run of walk.js: `claim` says whose body it needs.
  function* sniff(r,spot){
    claim(r,dog,5.4,true);
    yield* bring(dog,spot,2.5,.1);
    r.soft=false;
    yield* look(dog,{x:spot.fx,z:spot.fz});
    emit('sniff',spot);
    yield* wait(1.75,u=>{
      dog.dip=.86*sin(PI*min(1,u*1.04))**.45;dog.shake=.22*sin(u*42)*dog.dip;
      if(u>.82&&!smelled.has(spot.id)){smelled.add(spot.id);emit('news',spot);count('sniff',dog)}
    });
    dog.dip=dog.shake=0
  }
  function* toilet(r,spot){
    claim(r,dog,6,true);
    yield* bring(dog,spot,2.3,.12);
    r.soft=false;emit('shy');
    try{
      const from=dog.heading;
      // Every dog has to turn round first. Nobody knows why.
      yield* wait(1.15,u=>{dog.heading=from+PI*3*u;dog.speed=.34});
      dog.speed=0;if(!away(girl))girl.look=1;
      yield* wait(1.7,u=>{dog.sit=sin(PI*u)**.4});
      dog.sit=0
    }finally{if(!away(girl))girl.look=0}
    walk.mess={x:dog.x-sin(dog.heading)*.36,z:dog.z-cos(dog.heading)*.36};
    emit('mess',walk.mess);
    yield* wait(.7,u=>{dog.shake=.7*sin(u*30)*(1-u)});
    dog.shake=0
  }
  // From behind the lens of a played Lili she comes round the side, never through it, and does
  // not stand between the child and Lili. Gives the side: 1 or -1, or 0 where it does not matter.
  function* pastLens(to=dog){
    const c=walk.lens;
    if(walk.who!=='dog'||!c||away(dog))return 0;
    const l=gap(c,dog)||1,x=(c.x-dog.x)/l,z=(c.z-dog.z)/l,r=(girl.x-dog.x)*x+(girl.z-dog.z)*z,k=(girl.x-dog.x)*z-(girl.z-dog.z)*x;
    const at=s=>({x:dog.x+x*.5+z*1.5*s,z:dog.z+z*.5-x*1.5*s}),s=[k<0?-1:1,k<0?1:-1].find(s=>nav.valid(at(s).x,at(s).z,.26));
    if(!s||l>5)return 0;
    // From behind it to Lili, or from Lili to something behind it.
    const there=(to.x-dog.x)*x+(to.z-dog.z)*z>l*.6;
    if(r>l*.6!==there&&abs(k)<1.6)yield* bring(girl,at(s),2.7,.45,3);
    return s
  }
  function* clean(r){
    claim(r,girl,5,true);
    const s=yield* pastLens();if(!walk.mess)return;
    // Beside it, seen from the lens.
    const m=walk.mess,c=walk.lens,l=s?gap(c,m)||1:1,q=s?{x:m.x+(c.z-m.z)/l*.5*s,z:m.z-(c.x-m.x)/l*.5*s}:m;
    if(s&&nav.valid(q.x,q.z,.25))yield* bring(girl,q,2.3,.12,5);
    yield* bring(girl,m,2.1,.62);
    if(!walk.mess)return;
    r.soft=false;yield* look(girl,walk.mess);
    emit('rustle');
    yield* wait(.95,u=>{girl.crouch=sin(PI*u)**.6;if(u>.5&&!walk.bag&&walk.mess){walk.bag=true;walk.mess=null;emit('bagged')}});
    girl.crouch=0;if(walk.who==='girl')emit('tip','Молодец! Теперь отнеси мешочек в урну.')
  }
  function* bin(r,target=nearest(girl,bins)){
    claim(r,girl,5,true);
    yield* pastLens(target);
    yield* bring(girl,target,2.2,.72,30);
    if(!walk.bag||gap(girl,target)>1.4)return;
    r.soft=false;yield* look(girl,target);
    let gone=false;
    yield* wait(.62,u=>{girl.throw=u;if(u>.7&&!gone){gone=true;walk.bag=false;emit('binned',target)}});
    girl.throw=0;count('toilet',target)
  }
  // What Lili has begged for is on its way.
  const heard=what=>{if(walk.asked&&walk.asked.what===what)walk.asked=null};
  // The bowl in both hands under the tap, a few steps, and down in front of her nose.
  function* serve(r){
    claim(r,girl,6,true);
    yield* pastLens();
    yield* bring(girl,tap,2.4,.07);
    if(walk.bowl||gap(girl,tap)>.4)return;
    r.soft=false;yield* look(girl,water,.16);
    let done=false;
    try{
      heard('water');walk.pouring=true;emit('pour',bowl);
      const on=film(r,'pour','girl');shot(r,{x:(tap.x+bowl.x)/2+.1,z:tap.z-.1},{yaw:PI-1.02,far:2.3,y:.76,high:1.22});
      yield* wait(pourFor,(u,dt)=>{face(girl,water,dt,12);if(!on)girl.reachUp=sin(PI*u);emit('fill',u)});
      girl.reachUp=0;
      shot(r,{x:bowl.x-.05,z:bowl.z+.1},{yaw:PI-.12,far:2.05,y:.42,high:.92,stay:4.2});
      for(let t=0;t<carryFor;){const dt=yield;t+=dt;if(go(girl,beside,1.4,dt,.05))face(girl,bowl,dt,12)}
      yield* wait(downFor*.78,(u,dt)=>{face(girl,bowl,dt,14);if(!on)girl.crouch=sin(PI*u)});
      walk.bowl={x:bowl.x,z:bowl.z,at:walk.time,since:walk.time};done=true;walk.pouring=false;emit('served',bowl);
      yield* wait(downFor*.5,(u,dt)=>face(girl,bowl,dt,8));
      girl.crouch=0
    }finally{walk.pouring=false;if(!done)emit('drunk',bowl)}
  }
  const waits={sit:1,wag:1,hx:-.32,mouth:.25,wide:.4},eagerly={bow:1,wag:1,mouth:.5,wide:.5,hx:-.3};
  function* lapUp(r){
    claim(r,dog,6,true);
    yield* bring(dog,dish,2.4,.07);
    // She is there before the bowl is: down on her haunches, she can hardly wait.
    for(let t=0;t<4&&walk.pouring&&!walk.bowl;){const dt=yield;t+=dt;rest(dog,dt);face(dog,bowl,dt,9);mime(dog,waits)}
    mime(dog,null);
    if(!walk.bowl||gap(dog,dish)>.5)return;
    r.soft=false;yield* look(dog,bowl,.18);
    const on=film(r,'drink','dog');shot(r,{x:bowl.x+.22,z:bowl.z},{yaw:PI-.1,far:1.7,y:.3,high:.62});
    let laps=0;
    yield* wait(2.4,(u,dt)=>{
      face(dog,bowl,dt,9);
      if(!on)dog.dip=min(1,u*6,(1-u)*7)*(.9+.07*sin(u*52));
      if(u*7>laps){laps++;emit('lap',bowl)}
      emit('fill',1-u*.85)
    });
    dog.dip=0;
    if(walk.bowl){walk.bowl=null;emit('drunk',bowl);count('water',dog)}
    yield* wait(.8)
  }
  // Away from the lens, so that the child sees it fly, or the way she looks.
  function landing(ahead){
    const zone=zoneAt(girl.x,girl.z)||{},field=fields[zone.id]||fields[(zoneAt(dog.x,dog.z)||{}).id]||meadow;
    for(const far of [6.4,5.4,4.4,3.4])for(const a of [0,.4,-.4,.9,-.9,1.5,-1.5,2.2,-2.2,PI]){
      const x=girl.x+sin(ahead+a)*far,z=girl.z+cos(ahead+a)*far;
      if(x>field.x0+.4&&x<field.x1-.4&&z>field.z0+.4&&z<field.z1-.2&&nav.valid(x,z,.4))return {x,z}
    }
    return {x:(field.x0+field.x1)/2,z:(field.z0+field.z1)/2}
  }
  function* toss(r,ahead=girl.heading){
    claim(r,girl,10.5);heard('ball');emit('ready');
    let thrown=false;
    try{
      const to=landing(ahead),flight=.62+gap(girl,to)*.075,eager=alone(dog)&&!held(dog)&&gap(girl,dog)<3.4;
      // Whoever is going to run for it is down on her elbows already.
      yield* wait(.3,(u,dt)=>{face(girl,to,dt,18);if(eager){face(dog,girl,dt,9);mime(dog,eagerly)}});
      yield* wait(.56,(u,dt)=>{
        girl.throw=u;if(eager&&!thrown)face(dog,girl,dt,9);
        if(u>.52&&!thrown){thrown=true;mime(dog,null);emit('throw',{to,flight,height:1.15+gap(girl,to)*.13});thrownTo(to,flight)}
      });
      girl.throw=0
    }finally{if(!thrown){mime(dog,null);emit('drop')}}
  }
  function thrownTo(to,flight){walk.toy={x:to.x,z:to.z,at:walk.time+flight,old:walk.time+flight+9};if(!away(dog)&&!walk.treasure){dog.carry=walk.fetched=false}}
  function grab(){
    const q=walk.toy;walk.toy=null;dog.carry=!winter;walk.fetched=!winter;emit('grab',{x:q.x,z:q.z});
    // A snowball falls to pieces on her nose.
    if(winter)count('ball',dog)
  }
  // Lili runs for it by herself, looks where it comes down and brings it back.
  function* fetch(r){
    claim(r,dog,10.5);r.loose=true;
    dog.goal=null;
    for(let t=0;t<11;){
      const dt=yield;t+=dt;const q=walk.toy;
      if(!q)return;
      if(t<.16){face(dog,q,dt,20);continue}
      if(go(dog,q,3.7,dt,.2)){face(dog,q,dt,8);if(walk.time>=q.at&&gap(dog,q)<.9)break}
    }
    if(!walk.toy)return;
    if(gap(dog,walk.toy)>1.2){walk.toy=null;emit('drop');return}
    yield* wait(.16,u=>{dog.dip=sin(PI*.5*u)});grab();
    yield* wait(.2,u=>{dog.dip=cos(PI*.5*u)});dog.dip=0;
    if(winter)yield* wait(.8,u=>{dog.shake=.9*sin(u*44)*sin(PI*u)});
    dog.shake=0;
    if(walk.fetched)yield* comeBack(r);else yield* bring(dog,()=>before(girl,.9),3,.3,8)
  }
  // With the ball in her mouth to the girl, who may be on her way: then she trots along and
  // waits until there is a hand for it.
  function* comeBack(r){
    claim(r,dog,10.5);r.loose=true;
    dog.goal=null;
    for(let t=0;t<40;){
      const dt=yield;t+=dt;
      if(!walk.fetched||!dog.carry)return;
      if(girl.pace>.5&&t<30){heel(dt);continue}
      const p=before(girl,.66),q=nav.valid(p.x,p.z,.25)?p:around(girl,.66);
      // Near enough comes first: with somebody standing in front of her she would turn to and fro for ever.
      if(gap(dog,girl)<.74||go(dog,q,3.1,dt,.09)){
        rest(dog,dt);face(dog,girl,dt,14);
        if(abs(turn(dog.heading,atan2(girl.x-dog.x,girl.z-dog.z)))<.25){yield* give(r);return}
      }
    }
  }
  const around=(a,r)=>{for(let i=0;i<12;i++){const k=a.heading+(i%2?1:-1)*Math.ceil(i/2)*PI/6,q={x:a.x+sin(k)*r,z:a.z+cos(k)*r};if(nav.valid(q.x,q.z,.25))return q}return {x:a.x,z:a.z}};
  // Out of her mouth into the hand, and the other hand says thank you.
  function* give(r){
    mime(dog,null);mime(girl,null);
    film(r,'give','dog','girl');
    yield* wait(.62,(u,dt)=>{face(dog,girl,dt,12);if(!away(girl)&&!walk.moving(girl))face(girl,dog,dt,12)});
    if(!walk.fetched||!dog.carry||gap(girl,dog)>1.5)return;
    walk.fetched=dog.carry=false;emit('give');count('ball',dog);
    yield* wait(1.05,(u,dt)=>{if(!away(girl)&&!walk.moving(girl))face(girl,dog,dt,9)})
  }
  // The same from the side of a played Lili: she carries it to her friend.
  function* hand(r){
    claim(r,dog,10.5,true);if(!away(girl)&&walk.who!=='girl')claim(r,girl,10.5,true);
    dog.goal=null;
    for(let t=0;t<9&&gap(dog,girl)>.72;){const dt=yield;t+=dt;if(go(dog,around(girl,.64),2.9,dt,.08))break}
    r.soft=false;if(gap(dog,girl)<1.3)yield* give(r)
  }
  // The girl plays with a Lili who has the stick: she claps, she opens her arms, and she
  // fetches the ball herself when Lili has other things in her head.
  function* guard(r){
    claim(r,girl,10.5);r.loose=true;
    let down=false;clap=claps=0;
    try{
      for(let t=0;t<90;){
        const dt=yield;t+=dt;const q=walk.toy,d=gap(girl,dog);
        if(q){
          rest(girl,dt);face(girl,d<9?dog:q,dt,6);applaud(dt);
          if(walk.time>q.old+(gap(dog,q)>2.4?0:9)||d>16){mime(girl,null);yield* pick(r);return}
        }else if(walk.fetched&&dog.carry){
          if(d>5.5){mime(girl,null);down=false;go(girl,dog,2.7,dt,4)}
          else{
            girl.goal=null;rest(girl,dt);face(girl,dog,dt,7);if(!down){down=true;emit('arms',girl)}
            mime(girl,arms);
            const to=abs(turn(dog.heading,atan2(girl.x-dog.x,girl.z-dog.z)));
            if(d<1.06&&(dog.pace<.6||to<.9)&&dog.y<.1){yield* give(r);return}
          }
        }else return
      }
    }finally{mime(girl,null)}
  }
  // Down on one knee, both arms wide open.
  const arms={kneel:1,laugh:.5,right:1,left:1,rx:-.27,ry:.55,rz:.34,lx:.27,ly:.55,lz:.34,flat:1,lean:.25};
  // Four claps, then she looks on with her hands on her knees, then again.
  let clap=0,claps=0;
  function applaud(dt){
    if((clap-=dt)<0){claps=(claps+1)%8;clap=claps<4?.36:.5;if(claps<4)emit('hands',girl)}
    mime(girl,claps<4?hands(clap/.36):knees)
  }
  // Both palms meet in front of her. `u` goes from 1 to 0 between two claps.
  const hands=u=>{const x=.17*sin(PI*clamp(u,0,1))**.8-.035;palms.rx=-x;palms.lx=x;return palms},palms={laugh:.45,mouth:.3,lean:.1,right:1,left:1,rx:0,ry:.88,rz:.26,lx:0,ly:.88,lz:.26};
  const knees={lean:.75,right:1,left:1,rx:-.1,ry:.44,rz:.17,lx:.1,ly:.44,lz:.17,wide:.4,laugh:.15,hx:-.35};
  // Down on one knee beside her while she drinks, for the pleasure of looking on.
  const cosy={kneel:1,laugh:.55,lean:.35,hx:-.12,hz:.1,right:1,left:1,rx:-.1,ry:.47,rz:.3,lx:.1,ly:.47,lz:.3};
  function* admire(r){
    claim(r,girl,6);
    try{mime(girl,cosy);for(let t=0;t<9&&walk.act==='lapUp';){const dt=yield;t+=dt;rest(girl,dt);face(girl,dog,dt,6)}}finally{mime(girl,null)}
  }
  function* pick(r){
    const q=walk.toy;if(!q)return;
    yield* bring(girl,q,2.5,.42,9);
    if(walk.toy!==q)return;
    if(gap(girl,q)<1)yield* wait(.8,u=>{girl.crouch=sin(PI*u)**.6;if(u>.5&&walk.toy===q){walk.toy=null;emit('drop')}});
    girl.crouch=0;if(walk.toy===q){walk.toy=null;emit('drop')}
  }
  function* light(r){
    claim(r,dog,6,true);
    const out=1.05+spruce.r,a=atan2(dog.x-spruce.x,dog.z-spruce.z);
    const stand={x:spruce.x+sin(a)*out,z:spruce.z+cos(a)*out};
    if(nav.valid(stand.x,stand.z,.3))yield* bring(dog,stand,2.3,.25);
    r.soft=false;yield* look(dog,spruce);
    emit('bark');
    const watch=(u,dt)=>{if(!away(girl)&&!held(girl)&&!walk.moving(girl)&&gap(girl,spruce)<8)face(girl,spruce,dt)};
    yield* wait(.45,watch);
    walk.lights=walk.lights>=3?1:walk.lights+1;
    emit('lights',walk.lights);
    if(!away(girl)&&!walk.moving(girl))girl.cheer=1;
    if(walk.lights===3)mime(dog,{wag:1,mouth:.6,hx:-.3,sit:1});
    yield* wait(walk.lights===3?1.1:.5,watch);
    mime(dog,null);count('tree',spruce)
  }
  // Really beside her: down on one knee, a hand on the curls, and Lili melts.
  function* pat(r){
    const mine=!away(dog);
    claim(r,girl,6,true);if(mine)claim(r,dog,6,true);
    for(let t=0;t<3.5;){
      const dt=yield;t+=dt;const d=gap(girl,dog);
      face(girl,dog,dt,14);if(mine)face(dog,girl,dt,14);
      if(d<.76&&t>.12)break;
      if(mine){if(go(dog,before(girl,.62),2,dt,.05))break}else if(go(girl,dog,2.3,dt,.7))break
    }
    if(gap(girl,dog)>1.4)return;
    const on=film(r,'pat','girl','dog');if(!on)emit('love');
    yield* wait(on?2.9:1.7,(u,dt)=>{face(girl,dog,dt);if(mine)face(dog,girl,dt);if(!on){girl.pet=sin(PI*u)**.5;if(mine)dog.sit=.4*girl.pet}});
    girl.pet=0;if(mine)dog.sit=0
  }
  // On her back in the grass, all fours in the air.
  function* roll(r){
    claim(r,dog,5,true);emit('roll',dog);film(r,'roll','dog');shot(r,dog,{far:1.65,y:.17,high:.66});
    yield* wait(3.4)
  }
  // No hands? Then a paw on her knee and the saddest eyes in the yard. A girl with a player
  // of her own gets a bubble over her head, a girl of the game does it at once.
  function* ask(r,what){
    const live=away(girl),long=!begged[what];
    claim(r,dog,9,true);if(!live)claim(r,girl,9,true);
    asked=walk.time;begged[what]=true;emit('beg',{what,live,x:dog.x,z:dog.z});
    mime(dog,{sit:.95,hx:-.34,wag:.5,droop:.5,wide:.5});
    // From beside the girl's shoulder: the eyes of the beggar are the whole story.
    if(gap(girl,dog)<9&&!live||gap(girl,dog)<1.8){const k=atan2(girl.x-dog.x,girl.z-dog.z);shot(r,{x:dog.x+sin(k)*.3,z:dog.z+cos(k)*.3},{from:[k+1.2,k-1.2],far:2.05,y:.62,high:.95})}
    if(!live){
      for(let t=0;t<3.2;){
        const dt=yield;t+=dt;face(dog,girl,dt,10);
        const d=gap(girl,dog),k=atan2(girl.x-dog.x,girl.z-dog.z),p={x:dog.x+sin(k)*.62,z:dog.z+cos(k)*.62};
        if(go(girl,nav.valid(p.x,p.z,.22)?p:dog,3,dt,.07)||d<.7)break
      }
      yield* look(girl,dog,.1)
    }else yield* wait(.3,(u,dt)=>face(dog,girl,dt,10));
    const near=gap(girl,dog)<1.45,on=film(r,'beg','dog',near?'girl':'',long?0:1);
    if(on)mime(dog,null);
    yield* wait(long?2.75:1.25,(u,dt)=>{face(dog,girl,dt,8);if(!live)face(girl,dog,dt,8);if(!on)dog.swat=.6*sin(PI*u)});
    if(!on)dog.swat=0;mime(dog,null);
    if(!live&&near)walk.asked={what,at:walk.time}
  }
  // Another player has shaken the spruce over her.
  function* snowed(r){
    claim(r,dog);
    yield* wait(1.35,u=>{dog.sit=min(1,u*9)});
    yield* wait(1.2,u=>{dog.sit=max(0,1-u*3);dog.shake=.95*sin(u*46)*sin(PI*min(1,u*1.1))});
    dog.sit=dog.shake=0
  }
  // A lens for a scene of my own hero, see `view` in walk.js. Without `yaw` it stays on the
  // side where it hangs now, or a little beside it if there is more room. `from`: two bearings
  // to choose from, seen from the place itself. `stay`: so many
  // seconds longer, as long as nobody touches the stick.
  let films=0;
  function shot(r,at,{yaw:fixed,from,far,y,high,stay=0}){
    const c=walk.lens;if(!c)return;
    const lead=walk.lead(),yaw0=atan2(lead.x-c.x,c.z-lead.z);let best=-9,yaw=yaw0;
    if(fixed!==undefined)yaw=fixed;
    else for(const k of from?[-from[0]-yaw0,-from[1]-yaw0]:[0,.35,-.35,.7,-.7]){
      const w=yaw0+k,dx=-sin(w),dz=cos(w);
      const room=nav.cameraSpace(at,dx,dz,far,high)-(nav.rounds.some(q=>{const x=q.x-at.x,z=q.z-at.z,t=x*dx+z*dz;return q.h>.3&&t>0&&t<far+.3&&abs(x*dz-z*dx)<q.r+.25})?1:0)-.3*abs(turn(0,k));
      if(room>best+.05){best=room;yaw=w}
    }
    r.shot={id:'role'+films++,x:at.x,z:at.z,yaw,far,y,high,free:false,soft:true,stay}
  }

  // ---- What the yellow button may say. `range` metres, `bias` as in walk.js.
  const busyGirl=()=>!!walk.mess||walk.bag;
  // Is there somebody with hands for what Lili asks?
  const help=()=>walk.time-asked>(away(girl)?4:0)&&(away(girl)||!busyGirl()&&!walk.asked&&!walk.aide.busy('girl')&&gap(girl,dog)<9);
  const lawn=a=>{const m=zoneAt(a.x,a.z);return !!m&&!!fields[m.id]};
  const again=id=>by(id).done;
  function offers(lead){
    const list=[],offer=(id,label,icon,at,range,bias,arg,hop)=>list.push({id,label,icon,at,range,bias,arg,hop});
    const ball=winter?'snow':'ball',wants=walk.asked&&walk.who==='girl'?walk.asked.what:'';
    if(walk.who==='girl'){
      if(walk.mess)offer('clean','Убрать','bag',walk.mess,4,-9);
      if(walk.bag){const q=nearest(lead,bins);offer('bin','Выбросить','bin',q,2.6,-8,q)}
      if(!walk.bowl&&!walk.pouring)offer('serve','Налить воды','drop',drink,wants==='water'?4:2.9,wants==='water'?-7:again('water')?2:-1,undefined,wants==='water'?2:0);
      if(lawn(lead)&&!busyGirl()&&!walk.treasure&&!carried()&&!(walk.toy&&walk.time<walk.toy.old))
        offer('toss',winter?'Бросить снежок':'Бросить мячик',ball,lead,1,wants==='ball'?-7:again('ball')?2.5:.9,undefined,wants==='ball'?2:0);
      return list
    }
    // The ball in her mouth, or it lies there for her: one invitation, not two. The button says
    // what the bubble says, from wherever she is.
    if(walk.fetched&&dog.carry&&!walk.treasure){offer('hand','Отдать','ball',girl,16,-3.4-.9*max(0,gap(lead,girl)-3));return list}
    if(walk.toy&&walk.time<walk.toy.old&&!walk.treasure)return list;
    if(!walk.mess&&!walk.bag&&!again('toilet')){const t=nearest(lead,toilets);offer('toilet','К кустику','bush',t,3.4,0,t)}
    if(walk.bowl&&walk.time>=(walk.bowl.at||0))offer('lapUp','Попить','drop',bowl,3.4,-2.6,undefined,1);
    else if(!walk.bowl&&!walk.pouring&&help())offer('ask','Попросить','beg-water',drink,3.4,again('water')?2:-1,'water');
    if(!walk.toy&&!walk.treasure&&!walk.bowl&&!walk.pouring&&lawn(lead)&&lawn(girl)&&help())offer('ask',begged.ball?'Ещё!':'Попросить','beg-'+ball,lead,1,(again('ball')?2.5:.9)+(quiet>7?3:0),'ball');
    if(winter)offer('light',walk.lights>=3?'Мигнуть ёлкой':'Зажечь ёлку','spruce',spruce,4.6,again('tree')?4:-1.4);
    const fresh=sniffs.filter(q=>!smelled.has(q.id));
    if(fresh.length){const q=nearest(lead,fresh);offer('sniff','Понюхать','nose',q,3.2,again('sniff')?1.4:0,q)}
    return list
  }
  // Nothing else near: `quiet` is how long nobody has touched the stick.
  function idle(lead,quiet,shown){
    if(walk.who==='girl')return quiet>.4&&dog.y<.1&&gap(girl,dog)<(shown==='pat'?1.95:1.4)&&!walk.aide.busy('dog')&&!(walk.games&&walk.games.has(dog))?{id:'pat',label:'Погладить',icon:'heart',at:dog,score:9}:null;
    return quiet>.8&&!dog.air&&dog.y<.1&&!walk.fetched&&softly(dog.x,dog.z)?{id:'roll',label:'Поваляться',icon:'roll',at:dog,score:9}:null
  }

  // The ball is in her mouth, on my screen or on hers: `fetched` is known to her own player alone.
  const carried=()=>walk.fetched||away(dog)&&!!dog.carry&&!walk.treasure;
  // ---- The bubble. The errands are common property, but each hero sees what she can do.
  const icons={sniff:'nose',toilet:'bush',water:'drop',ball:winter?'snow':'ball',tree:'spruce',pigeons:'bird',friends:'friends'};
  const mine={girl:['ball','water','friends','sniff','toilet','tree','pigeons'],dog:['sniff','toilet','friends','tree','water','ball','pigeons']};
  // `hot`: it has been begun, somebody waits for it. No game gets in between, see games.js.
  function wish(target){
    const kid=walk.who==='girl',led=!away(dog),lead=walk.lead(),of=(id,icon=icons[id],at=target(id))=>({id,icon,at,hot:true});
    // An open bag always comes first: nobody wants to carry it about.
    if(kid&&busyGirl())return of('toilet',walk.mess?'bag':'bin');
    if(kid&&walk.asked)return of(walk.asked.what,'beg-'+(walk.asked.what==='ball'&&winter?'snow':walk.asked.what),walk.asked.what==='water'?drink:lawn(girl)?dog:target('ball'));
    // Lili is about her half of it: that is what goes on now, as long as one sees her at it.
    if(kid&&gap(girl,dog)<9){const n=walk.aide.name,id=n==='fetch'||n==='comeBack'?'ball':n==='lapUp'?'water':'';if(id&&by(id)&&!by(id).done)return of(id,icons[id],{x:girl.x,z:girl.z})}
    if(!kid){
      if(walk.fetched&&dog.carry&&!walk.treasure)return of('ball','girl',{x:girl.x,z:girl.z});
      if(walk.toy)return of('ball',icons.ball,walk.toy);
      if(walk.aide.busy('toss')||walk.asked&&walk.asked.what==='ball')return of('ball',icons.ball,{x:girl.x,z:girl.z});
      if(walk.pouring||walk.aide.busy('serve')||walk.asked&&walk.asked.what==='water'||walk.bowl&&(walk.time-(walk.bowl.since||0)<40||!again('water')))return of('water','drop',dish)
    }
    const called=led&&walk.guests&&walk.guests.wish();
    if(called)return Object.assign(called,{hot:true});
    const nose=kid?alone(dog):true,hands=kid||alone(girl);
    const can={sniff:nose,toilet:nose&&!busyGirl(),tree:nose,friends:kid||led,water:hands&&!walk.bowl&&!walk.pouring&&(kid||!busyGirl()),ball:hands&&!walk.toy&&!carried()&&(kid||!busyGirl())};
    const id=mine[kid?'girl':'dog'].find(q=>{const t=by(q);return !!t&&!t.done&&can[q]!==false});
    // Another child has her ball: she goes and meets her.
    if(!id&&kid&&!led&&(walk.toy||carried())&&by('ball')&&!by('ball').done){const q=walk.toy?girl:dog;return of('ball',icons.ball,{x:q.x,z:q.z})}
    if(!id)return walk.lodger()&&walk.tasks.every(q=>q.done)?{id:'home',icon:'home',at:walk.threshold}:null;
    return {id,icon:kid&&id==='friends'?'cmd-pet':icons[id],at:target(id)}
  }

  // Is there something only she can finish? Then no game takes her away from it: the girl with a
  // bag in her hand, Lili who runs for the ball, somebody with water, or the girl has called her,
  // see girl-play.js. Looking on is not among it.
  const firm=/^(serve|toss|clean|bin|pick|fetch|comeBack|lapUp|toilet|hide|girl-.*)$/;
  function due(a){
    if(!alone(a))return false;
    if(walk.aide.busy(a===girl?'girl':'dog')&&firm.test(walk.aide.name))return true;
    return a===girl?!!walk.mess||walk.bag||!!walk.asked:a===dog&&!walk.treasure&&(!!walk.toy||walk.fetched&&dog.carry||!!walk.bowl||walk.pouring)
  }

  // ---- A friend whom nobody plays. What has been begun she finishes for everybody; ideas of
  // her own she only has next to the girl or Lili, never in the middle of a cat's film.
  let pause=3,mood='',stands=0,mineNow=true;
  function mind(dt){
    pause-=dt;stands=girl.pace<.3?stands+dt:0;
    if(mineNow!==alone(dog)){mineNow=!mineNow;pause=max(pause,3)}
    if(walk.over||walk.car&&walk.car.riding())return;
    const kid=walk.who==='girl',pup=walk.who==='dog',d=alone(dog)&&!held(dog)&&!dog.air,g=alone(girl)&&!held(girl),calm=kid||pup||!walk.busy();
    if(!calm)return;
    if(d&&!walk.treasure){
      if(walk.fetched&&dog.carry&&start(comeBack,dog,'comeBack'))return;
      if(walk.toy&&start(fetch,dog,'fetch'))return;
      if((walk.bowl||walk.pouring)&&start(lapUp,dog,'lapUp'))return
    }
    if(g){
      if(walk.mess&&start(clean,girl,'clean'))return;
      if(walk.bag&&start(bin,girl,'bin'))return;
      if(walk.asked){
        const {what}=walk.asked;walk.asked=null;
        const c=pup&&walk.lens,ahead=c?atan2(dog.x-c.x,dog.z-c.z):dog.heading;
        if(what==='water'?!walk.bowl&&start(serve,girl,'serve'):!walk.toy&&start(r=>toss(r,ahead),girl,'toss'))return
      }
      if((walk.toy||walk.fetched)&&pup&&start(guard,girl,'guard'))return;
      if(pup&&walk.act==='lapUp'&&walk.bowl&&gap(girl,dog)<2&&start(admire,girl,'admire'))return
    }
    if(d&&kid&&pause<=0)nosy()
  }
  // Lili next to her girl: a smell, a bush, the spruce. She does not ask for leave.
  function nosy(){
    if(walk.busy()||walk.treasure||walk.guests&&(walk.guests.playing()||walk.guests.quest&&walk.guests.quest())){pause=.5;return}
    const near=(q,far)=>gap(dog,q)<far&&gap(girl,q)<far+1.6&&stands>.8;
    pause=.4;
    const fresh=sniffs.filter(q=>!smelled.has(q.id)),spot=nearest(dog,fresh);
    if(spot&&near(spot,4.2)&&start(r=>sniff(r,spot),dog,'sniff')){pause=again('sniff')?9:2.2;return}
    if(winter&&!again('tree')&&near(spruce,5.2)&&start(light,dog,'light')){pause=1.4;return}
    if(!again('toilet')&&!busyGirl()){const q=nearest(dog,toilets);if(near(q,4.4)&&start(r=>toilet(r,q),dog,'toilet'))pause=3}
  }

  // The bowl comes down where the girl always puts it, and a Lili with a player may be standing
  // right there. She makes room herself, and turns up on the side where she will drink. With the
  // stick in the child's hand she is only pushed off softly: nobody stands with a paw in the water.
  let made=false;
  function clear(dt,b){
    const soon=walk.pouring||b&&walk.time>(b.at||0)-1.3;
    if(!soon){made=false;return}
    if(away(dog)||alone(dog)||held(dog)||dog.air||dog.y>.1)return;
    const x=dog.x-bowl.x,z=dog.z-bowl.z,d=hypot(x,z);
    if(d>.62)return;
    if(!made&&walk.who==='dog'&&dog.pace<.1&&!walk.ordered()&&nav.valid(dish.x,dish.z,dog.radius)){made=true;walk.send(dish);return}
    if(walk.ordered()||d>.46)return;
    const k=min(.46-d,1.6*dt),l=d||1;dog.floor=nav.move(dog,(d?x/l:1)*k,z/l*k,dog.radius)
  }
  // ---- Every step
  function tick(dt){
    const q=walk.toy;quiet=walk.who==='dog'&&dog.pace<.1&&!walk.busy()&&!walk.ordered()?quiet+dt:0;
    // My girl has done her half and leaves the stick alone: she goes down to see her drink,
    // she claps while Lili runs, and there are two open arms when Lili comes back.
    const still=walk.who==='girl'&&!walk.busy()&&!walk.ordered()&&girl.pace<.1,her=walk.aide.name,d=gap(girl,dog);
    const now=!still?'':her==='lapUp'&&walk.bowl&&d<1.9?'cosy':her==='fetch'&&q&&walk.time>q.at-.35?'palms':walk.fetched&&dog.carry&&(her==='fetch'||her==='comeBack')&&d<4.6&&!(walk.antics&&walk.antics.acting('girl'))?'arms':'';
    if(now!==mood){mood=now;claps=0;clap=.3;mime(girl,now==='cosy'?cosy:now==='arms'?arms:null);if(now==='arms')emit('arms',girl)}
    if(now)face(girl,dog,dt,6);
    if(now==='palms')applaud(dt);
    // Lili stands and waits for what the girl is doing for her: she does not turn her back to it.
    if(walk.who==='dog'&&!away(dog)&&!walk.busy()&&!walk.ordered()&&dog.pace<.05&&!dog.air&&/^(serve|toss|clean|pick)$/.test(walk.aide.name)&&gap(girl,dog)<7)face(dog,girl,dt,3.5);
    // Lili has the stick, or a cat on her back has it: she picks the ball up by touching it.
    if(!away(dog)&&!alone(dog)){
      if(q&&walk.time>=q.at&&!walk.treasure&&gap(dog,q)<.55&&dog.y<.5)grab();
      // A girl with a player of her own holds out her hand by herself.
      if(walk.fetched&&dog.carry&&!walk.treasure&&away(girl)&&gap(dog,girl)<1.05){
        if(!handed)film(null,'give','dog','girl');
        if((handed+=dt)>.55){handed=0;walk.fetched=dog.carry=false;emit('give');count('ball',dog)}
      }else handed=0
    }
    if(walk.fetched&&!away(dog)&&!dog.carry)walk.fetched=false;
    // Nobody wants it: the bowl is folded up again.
    const b=walk.bowl;
    clear(dt,b);
    if(b&&!b.since)b.since=walk.time;
    if(b&&!away(girl)&&!away(dog)&&walk.time-b.since>45&&gap(dog,b)>5&&!walk.aide.busy('dog')){walk.bowl=null;emit('drunk',bowl)}
    // Heard long ago, or her water stands there already: a late "please" leads nowhere.
    if(walk.asked&&(walk.time-walk.asked.at>(walk.who==='girl'&&away(dog)?14:9)||walk.asked.what==='water'&&(walk.bowl||walk.pouring)))walk.asked=null
  }
  return {scenes:{sniff,toilet,clean,bin,serve,lapUp,toss,ask,hand,light,pat,roll,snowed},offers,idle,wish,mind,due,tick,thrownTo,
    // Somebody else is played now: no ideas for a while.
    calm(n){pause=Math.max(pause,n)},
    reset(){pause=3;handed=0;mood='';walk.asked=null},
    target(id,lead){
      if(id==='toilet')return walk.mess||(walk.bag?nearest(lead,bins):nearest(lead,toilets));
      if(id==='sniff')return nearest(lead,sniffs.filter(q=>!smelled.has(q.id)))||sniffs[0];
      if(id==='water')return drink;
      if(id==='ball')return {x:-12.5,z:-26.5};
      if(id==='tree')return {x:spruce.x-2.9,z:spruce.z}
    }}
}
