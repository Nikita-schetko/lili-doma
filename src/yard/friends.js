import {dogs as pack,cats as clowder,chaseSpots,lostBall,party,props,south} from './front.js';
import {floorY} from './layout.js';
import {turn,clamp} from '../navigation.js';
import {makeCatFriends} from './cat-friends.js';
import {makeFright,unruffled} from './fright.js';

// Everybody else who lives by the house: six dogs, their people, five cats.
// Like walk.js this knows nothing about polygons. Each of them carries a few
// numbers from 0 to 1 which the models in dogs.js, people.js and cats.js draw.
// Nobody bites, nobody loses, and no game runs out of time.
const {PI,sin,cos,min,max,abs,hypot,atan2,exp,floor}=Math;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const ease=(dt,k)=>1-exp(-dt*k);
const at=([x,z])=>({x,z});
// From the middle of the body to the tip of the nose.
export const noses={puf:.27,bonya:.4,baton:.37,graf:.52,vjuga:.52,borya:.4,lili:.44,cat:.27};
const hints={
  puf:'Гуляет вдоль машин',bonya:'Гуляет по дорожке перед домом',baton:'Играет у лавочки на полянке',
  graf:'Носит палку на полянке',vjuga:'Бегает вдоль ограды',borya:'Дремлет у дальней лавочки',
  ryzhik:'Лежит на крыше навеса',dymka:'Греется на синей машине',ugol:'Прячется под жёлтой машиной',
  musya:'Сидит на старой липе',snezhok:'Гуляет по карнизу дома'
};
export const met={
  puf:'Он любит, когда ему отвечают.',bonya:'Она боится шума и любит тишину.',baton:'Его надо догонять!',
  graf:'Сильнее всех тянет палку!',vjuga:'Поёт громче всех.',borya:'Он нашёл свой мячик!',
  ryzhik:'Хозяин крыши.',dymka:'Знает все тёплые капоты.',ugol:'В темноте видны только глаза.',
  musya:'Лазает лучше всех.',snezhok:'У него глаза разного цвета.'
};
const small=new Set(['puf','bonya','baton','borya']);

export function makeFriends({walk,nav,known=[],random=Math.random,emit=()=>{}}){
  const {girl,dog}=walk,mates=new Set(known),greeted=new Set();
  let game=null,quest=null,bubble=null,quiet=9,heard=0,taps=0,prompt=null,frozen=false,sing=0,time=0;
  // The girl may be far away from the cat who is played here.
  const lead=()=>walk.who==='dog'?dog:walk.who==='cat'?walk.cat:girl;
  // A played cat on his own feet: he makes friends himself, see cat-friends.js.
  const paws=()=>walk.who==='cat'&&!!walk.tom&&walk.tom.out&&!walk.tom.on;
  // Whom a neighbour looks at: Lili, or the cat when he is nearer.
  const guest=d=>paws()&&gap(d,walk.cat)<gap(d,dog)?walk.cat:dog;
  // Friends of the cats only: Lili and her game are still to come.
  const fresh=a=>!a.known||!!a.byCat;

  const dogs=pack.map(src=>{
    const p=at(src.route[0]);
    return {...src,kind:'dog',icon:'dog-'+src.id,hint:hints[src.id],...p,y:floorY,heading:src.owner?PI*random()*2:PI,speed:0,known:mates.has(src.id),
      hold:0,rest:2+random()*4,leg:0,dir:1,hello:0,seen:0,joy:0,act:null,ball:src.id==='borya'&&mates.has('borya'),stick:src.id==='graf',
      sit:0,lie:0,sleep:0,sniff:0,nose:0,wag:.3,bark:0,howl:0,shy:0,play:0,tug:0,shake:0,lick:0,fond:0,look:0,laid:null,habit:'',habitFor:0,sated:0,byCat:false,
      master:src.owner?{kind:src.owner,x:p.x-.7,z:p.z,heading:0,speed:0,sit:0,wave:0,clap:0,pull:0,look:0,read:0,throw:0}:null}
  });
  const cats=clowder.map(src=>({...src,kind:'cat',icon:'cat-'+src.id,hint:hints[src.id],...src.perch,heading:PI*(random()-.5),speed:0,known:mates.has(src.id),
    act:null,place:'perch',home:src.pose,habitFor:3+random()*6,leap:0,arch:0,nose:0,purr:0,look:0,turn:0,hang:src.id==='musya'?1:0,wash:0,wag:.2,box:0,snug:0,sated:0,byCat:false,...unruffled()}));
  const everyone=dogs.concat(cats),find=id=>everyone.find(q=>q.id===id);
  const reader=dogs.find(d=>d.owner==='reader');
  const seat=props.find(p=>p.kind==='bench'&&p.x===-13.6);
  if(reader)Object.assign(reader.master,{x:seat.x,z:seat.z,heading:-PI/2,sit:1,read:1});

  const bodies=[girl,dog,walk.cat].filter(Boolean).concat(dogs,dogs.map(d=>d.master).filter(Boolean));

  // ---- Small steps
  function* pause(seconds,each){for(let t=0;t<seconds;){const dt=yield;t+=dt;each&&each(min(1,t/seconds),dt)}}
  // Bodies have weight: a turn starts softly and is never faster than legs allow.
  function swing(a,to,dt,k=7){
    const most=a.kind==='dog'?6.5:a.kind==='cat'?6:3.4;
    if(!(a.swung>time-.2))a.spin=0;
    a.swung=time;a.spin=(a.spin||0)+(clamp(turn(a.heading,to)*k,-most,most)-(a.spin||0))*ease(dt,18);
    a.heading+=a.spin*dt
  }
  const face=(a,p,dt,k=7)=>swing(a,atan2(p.x-a.x,p.z-a.z),dt,k);
  function stride(a,p,speed,dt,R){
    const dx=p.x-a.x,dz=p.z-a.z,n=hypot(dx,dz);
    if(n<.04){a.speed*=1-ease(dt,12);return true}
    a.speed+=(min(speed,.25+n*4)-a.speed)*ease(dt,6);
    const off=turn(a.heading,atan2(dx,dz));
    swing(a,atan2(dx,dz),dt,9);
    // Nobody walks sideways: first they turn, then they go.
    const d=min(n,a.speed*dt*(n>.5?clamp(.15+cos(off),.12,1):1));
    if(!R){a.x+=dx/n*d;a.z+=dz/n*d}
    else{
      const x=a.x,z=a.z;nav.move(a,dx/n*d,dz/n*d,R);
      // Something is in the way: no running on the spot.
      if(hypot(a.x-x,a.z-z)<d*.25)a.speed*=1-ease(dt,20)
    }
    return n-d<.05
  }
  // Round everybody's feet, never through them. The side once chosen is kept.
  function around(a,q){
    const x=q.x-a.x,z=q.z-a.z,l=hypot(x,z);
    if(l<.6)return q;
    const ux=x/l,uz=z/l;let hit=null,first=min(l,1.8),side=0;
    for(const o of bodies){
      if(o===a||o===walk.cat&&!(walk.tom&&walk.tom.out&&!walk.tom.on)||reader&&o===reader.master||a.master===undefined&&o.master===a)continue;
      const gx=o.x-a.x,gz=o.z-a.z,along=gx*ux+gz*uz,off=gx*uz-gz*ux;
      if(along<=0||along>=first||abs(off)>.45||gap(q,o)<.5)continue;
      hit=o;first=along;side=off
    }
    if(!hit)return q;
    if(a.bent!==hit||!(a.bentAt>time-.6)){
      const free=k=>nav.valid(hit.x+uz*k,hit.z-ux*k,.16);
      a.bent=hit;a.bend=side>0?-.62:.62;if(!free(a.bend)&&free(-a.bend))a.bend=-a.bend
    }
    a.bentAt=time;return {x:hit.x+uz*a.bend,z:hit.z-ux*a.bend}
  }
  const still=(a,dt)=>{a.speed*=1-ease(dt,10);if(a.speed<.01)a.speed=0};
  // The same on a stroll: the last step rolls out, the paws do not slip.
  const halt=(a,dt)=>{still(a,dt);if(a.speed>.05)nav.move(a,sin(a.heading)*a.speed*dt,cos(a.heading)*a.speed*dt,a.kind==='dog'?.14:.2)};
  function* run(a,p,speed,near=.12){
    let way=nav.path(a,[p]);
    for(let t=0;way.length&&t<16;){
      const dt=yield;t+=dt;
      if(stride(a,around(a,way[0]),way.length>1?speed+2:speed,dt,.2)&&gap(a,way[0])<.1||gap(a,way[0])<(way.length>1?.3:near))way.shift()
    }
  }
  const voice=(d,quietly)=>{d.bark=1;emit('voice',{id:d.id,breed:d.breed,x:d.x,z:d.z,quiet:quietly})};
  // A cat's friendship counts for the album. The errand of Lili and her game with this one stay hers.
  function friend(a,byCat){
    const first=!a.known;
    a.known=true;a.joy=4;mates.add(a.id);a.byCat=byCat?first||a.byCat:false;
    // Everybody is glad: her hands go up, his person claps.
    if(a.kind==='dog'){girl.cheer=1;if(a.master)a.master.glad=2.6}
    emit('love',a);
    if(first)emit('friend',{id:a.id,name:a.name,kind:a.kind,icon:a.icon,text:met[a.id],x:a.x,z:a.z,total:mates.size,all:mates.size===everyone.length});
    if(!byCat)greet(a)
  }
  function greet(a){
    if(greeted.has(a.id))return;
    greeted.add(a.id);walk.count('friends',{x:a.x,z:a.z})
  }

  // ---- Where to look from. Two noses are the picture, so the lens goes to the
  // side of them where no person, trunk or wall stands in the way.
  let film=null;
  const frame=(a,far=small.has(a.id)||a.kind==='cat'?2.75:3.2,b=dog,low=null)=>{film=Object.assign({a,b,far,yaw:null,free:false},low)};
  function shot(yaw0){
    if(!film)return null;
    if(!walk.busy()&&!(film.till>time)&&!(game&&game.d===film.a&&film.a.hold>50&&gap(film.a,lead())<3.4)){film=null;return null}
    const {a,b,far}=film,x=(a.x+b.x)/2,z=(a.z+b.z)/2;
    if(film.yaw===null)film.yaw=side(film,yaw0).yaw;
    return {x,z,yaw:film.yaw,far,free:film.free,film,y:film.y,high:film.high,own:!!film.own}
  }
  // `cost`: how good the best side is. Whoever may choose where to kneel asks before, see girl-friends.js.
  function side(film,yaw0,who=film.b){
    const {a,b,far}=film,x=(a.x+b.x)/2,z=(a.z+b.z)/2,out={yaw:0,cost:Infinity};
    {
      const line=atan2(a.x-b.x,a.z-b.z),people=(who===girl?[]:who===dog?[girl]:[girl,dog]).concat(dogs.map(d=>d.master).filter(Boolean));let best=Infinity;
      for(let i=0;i<24;i++){
        const k=i*PI/12,dx=sin(k),dz=cos(k),yaw=-k;
        // Of the girl who strokes somebody one wants to see the face.
        let score=1.3*abs(cos(k-line))+(yaw0===null?0:.22*abs(turn(yaw0,yaw)))+(who===girl?1.7*max(0,.3-cos(k-line)):0);
        const block=(p,w,cost)=>{const px=p.x-x,pz=p.z-z,t=px*dx+pz*dz,off=abs(px*dz-pz*dx);if(t>.1&&t<far+.7)score+=cost*max(0,1-off/w)};
        for(const p of people){
          block(p,.8,12);if(hypot(p.x-x-dx*far,p.z-z-dz*far)<1)score+=6;
          // Low in the grass and near: a pair of legs beside them would fill half the picture.
          if(film.high){const t=(p.x-x)*dx+(p.z-z)*dz,off=abs((p.x-x)*dz-(p.z-z)*dx);if(t>.2&&t<far&&off<.45+.8*(far-t))score+=2.5+3*t/far}
        }
        for(const c of nav.rounds)if(hypot(c.x-x,c.z-z)<far+c.r+1)block(c,c.r+.6,c.h>1?14:3.5);
        for(const o of dogs)if(o.id!==a.id&&gap(o,{x,z})<far+1)block(o,.6,5);
        // From the noses up to the lens: a car or a bench must not cut the line.
        for(let t=.5;t<=far+.3;t+=.35){
          const px=x+dx*t,pz=z+dz*t,h=film.high?film.y+(film.high-film.y)*t/far:.45+.95*t/far,w=film.high?.5:.22;
          // The back of a bench is higher than its seat.
          for(const b of nav.blocks)if((b.id==='bench'?.95:b.h)>h-.12&&px>b.x0-w&&px<b.x1+w&&pz>b.z0-w&&pz<b.z1+w){score+=b.id==='bench'?3:1.6;break}
        }
        // A low lens right beside the back of a bench: the boards would fill a third of the picture.
        if(film.high)for(let t=.6;t<=far+.2;t+=.4)for(let u=-.9;u<1;u+=.6){
          const off=u*(.35+.8*(far-t)),px=x+dx*t+dz*off,pz=z+dz*t-dx*off,h=film.y+(film.high-film.y)*t/far;
          for(const b of nav.blocks)if((b.id==='bench'?.95:b.h)>h&&px>b.x0-.15&&px<b.x1+.15&&pz>b.z0-.15&&pz<b.z1+.15){score+=.7*t/far;break}
        }
        // Beyond the street fence stand the bus stop and the lamps.
        if(z+dz*far>south.z1-.3)score+=3;
        score+=4*max(0,1-nav.cameraSpace({x,z},dx,dz,far,1.4)/far);
        if(score<best){best=score;out.yaw=yaw;out.cost=score}
      }
    }
    return out
  }

  // ---- Games in the open: the player walks about while they run.
  function begin(d,make){end();take(d);game={id:d.id,d,wish:null,offer:null};game.gen=make(d,game);emit('play',d);game.gen.next()}
  function end(){if(!game)return;const d=game.d;game=null;bubble=null;d.hold=min(d.hold,.5);d.act=null;d.play=d.howl=0;for(const q of dogs)if(q.howl&&!q.act)q.howl=q.sit=0}
  // Wait for the player. Walking far away simply ends the game.
  // So does half a minute in which nobody comes any closer: no words, no fault.
  function* until(d,test,far,remind,every=7,patience=45){
    for(let t=0,away=0,dull=0,best=Infinity;;){
      const dt=yield,r=gap(d,lead());t+=dt;away=r>far?away+dt:0;
      if(r<best-.5){best=r;dull=0}else if(!walk.busy())dull+=dt;
      if(test(dt))return true;
      if(away>3||dull>patience)return false;
      if(remind&&t>every){t=0;yield* remind()}
    }
  }
  // Pufik barks, Lili answers as many times.
  function* answer(d,g){
    const ask=function*(n){for(let i=0;i<n;i++){voice(d);yield* pause(.52)}};
    const first=random()<.5?1:2;
    frame(d);
    for(const n of [first,first+1]){
      d.hold=99;bubble=null;yield* pause(.7);
      heard=0;yield* ask(n);
      heard=0;const say=()=>{bubble={id:d.id,icon:'woof',count:max(1,n-heard),tone:'ask'}};
      say();g.offer={id:'reply',label:'Гавкнуть',icon:'woof'};g.wish='woof';
      const ok=yield* until(d,()=>{say();return heard>=n},8,function*(){if(!heard){g.offer=null;yield* ask(n);g.offer={id:'reply',label:'Гавкнуть',icon:'woof'}}});
      g.offer=null;
      if(!ok)return;
      yield* pause(.45);
      bubble={id:d.id,icon:'heart',tone:'love'};d.play=1;emit('right',d);yield* pause(1.1);d.play=0
    }
    friend(d);yield* pause(1.6)
  }
  // Baton hides nowhere, he only wants to be caught three times.
  function* chase(d,g){
    let last=null;
    for(let caught=0;caught<3;){
      const me=lead(),free=chaseSpots.filter(q=>q!==last&&gap(q,me)>4.5&&gap(q,d)>3);
      last=(free.length?free:chaseSpots.filter(q=>q!==last))[floor(random()*max(1,free.length))]||chaseSpots[0];
      const ask={id:d.id,icon:'chase',count:3-caught,tone:'ask'};bubble=ask;d.play=0;voice(d);
      yield* run(d,last,4.1);
      g.wish='chase';d.play=1;
      const ok=yield* until(d,dt=>{still(d,dt);face(d,lead(),dt);if(!bubble&&!walk.busy())bubble=ask;return min(gap(d,girl),gap(d,dog),walk.who==='cat'?gap(d,walk.cat):9)<1.3},26,function*(){voice(d);yield* pause(.1)},3.4,30);
      if(!ok)return;
      caught++;d.play=0;d.shake=1;emit('caught',{x:d.x,z:d.z,n:caught});yield* pause(.7);d.shake=0
    }
    d.play=1;friend(d);yield* pause(1.6)
  }
  // Vjuga sings a line, Lili repeats it. The third line is for everybody.
  function* song(d,g){
    frame(d);
    for(let note=0;note<3;note++){
      d.hold=99;d.sit=1;yield* pause(note?.3:.8);
      bubble={id:d.id,icon:'howl',tone:'love'};d.howl=1;emit('howl',{note,id:d.id,x:d.x,z:d.z});yield* pause(1.6);d.howl=0;
      heard=0;bubble={id:d.id,icon:'howl',count:3-note,tone:'ask'};
      g.offer={id:'reply',label:'Подпевать',icon:'howl'};g.wish='howl';g.note=note;
      const ok=yield* until(d,()=>heard>0,8);
      g.offer=null;
      if(!ok)return;
      if(note===2){
        bubble={id:d.id,icon:'howl',tone:'love'};
        for(const q of dogs)if(q!==d&&!q.sleep){q.howl=1;q.sit=1}
        d.howl=1;emit('choir',{x:d.x,z:d.z});yield* pause(2.4);
        for(const q of dogs){q.howl=0;if(q!==d)q.sit=0}
      }else yield* pause(1.5)
    }
    d.sit=0;friend(d);yield* pause(1.4)
  }
  const games={answer:['woof',answer],chase:['chase',chase],song:['howl',song]};

  // ---- Scenes: the walk lends its own steps, so nobody has to steer.
  // Where to stand nose to nose. Turns around the other dog until there is room.
  // `back` is the room Lili needs behind her.
  function meeting(a,far,apart,back=.2){
    const first=atan2(dog.x-a.x,dog.z-a.z),m=a.master&&!a.master.sit?a.master:null;
    const crowd=(x,z,r)=>dogs.some(o=>o!==a&&o.master!==a&&(hypot(o.x-x,o.z-z)<r||o.master&&!o.master.sit&&o.master!==a&&hypot(o.master.x-x,o.master.z-z)<r*.7));
    // First away from the other dog's person and from sleepers, then wherever there is room.
    for(let i=0;i<32;i++){
      const n=i%16,k=first+(n%2?1:-1)*Math.ceil(n/2)*PI/8,dx=sin(k),dz=cos(k),q={x:a.x+dx*far,z:a.z+dz*far};
      if(i<16&&(m&&hypot(a.x+dx*far/2-m.x,a.z+dz*far/2-m.z)<far/2+.5||crowd(q.x+dx*back,q.z+dz*back,.95)||!nav.valid(q.x+dx*back,q.z+dz*back,.24)))continue;
      if(!nav.valid(q.x,q.z,.26)||a.y<.1&&!nav.clear(q,{x:a.x+dx*.45,z:a.z+dz*.45})&&far>.7)continue;
      for(const s of [.55,-.55,1.1,-1.1]){
        const g={x:a.x+sin(k+s*.8)*(far+apart),z:a.z+cos(k+s*.8)*(far+apart)};
        if(nav.valid(g.x,g.z,.26)&&!(m&&gap(g,m)<.6)&&(i>15||!crowd(g.x,g.z,.6)))return {dog:q,girl:g}
      }
    }
    return {dog:{x:a.x+sin(first)*far,z:a.z+cos(first)*far},girl:{x:girl.x,z:girl.z}}
  }
  // Whatever a neighbour was busy with is over: now he has a guest.
  function take(d){
    if(d.act){d.act=null;Object.assign(d,{howl:0,shake:0,lie:0,play:0,sit:0,sniff:0})}
    if(d.chum)d.nose=d.go=d.play=0;
    d.to=d.chum=d.laid=null;d.hold=99
  }
  // Graf needs his mouth for a friend: the stick waits in the grass. Later he fetches it.
  const lay=d=>{if(d.stick)d.laid={x:d.x+sin(d.heading)*.62+cos(d.heading)*.3,z:d.z+cos(d.heading)*.62-sin(d.heading)*.3,heading:d.heading+1.9}};
  function* pick(d){
    yield* pause(1.2);
    const q=d.laid;d.hold=max(d.hold,1.6);
    for(let t=0;q&&t<1;){const dt=yield;t+=dt;still(d,dt);face(d,q,dt,9);d.sniff=t>.25?1:0}
    d.laid=null;yield* pause(.3);d.sniff=0
  }
  // His person takes a step back, so that nobody stands in the dogs.
  function giveWay(m,c,r,dt){
    const x=m.x-c.x,z=m.z-c.z,l=hypot(x,z)||1;
    if(l<r){nav.move(m,x/l*min(.9*dt,r-l),z/l*min(.9*dt,r-l),.2);m.speed=.5}
  }
  // `d` is the host: he stands and watches them come.
  let walking=false;
  function* gather(k,spot,limit=9,d=null,each=null){
    girl.goal=dog.goal=null;walking=true;
    for(let t=0;t<limit;){
      const dt=yield;t+=dt;
      const a=k.go(dog,spot.dog,2.5,dt,.1),b=k.go(girl,spot.girl,2.3,dt,.2);
      if(d){
        still(d,dt);if(!d.sleep)face(d,dog,dt,5);
        if(d.master&&!d.master.sit)giveWay(d.master,{x:(d.x+spot.dog.x)/2,z:(d.z+spot.dog.z)/2},gap(d,spot.dog)/2+.62,dt)
      }
      each&&each(dt);
      if(a&&b)break
    }
    walking=false
  }
  const together=(k,a,dt)=>{k.face(dog,a,dt,14);k.face(girl,a,dt,8)};
  function* nose(d,k){
    take(d);k.lock(true,true,6,true);
    yield* gather(k,meeting(d,noses[d.id]+noses.lili+.03,.55),9,d);
    k.lock(true,true,6);frame(d);
    yield* pause(.35,(u,dt)=>{together(k,d,dt);face(d,dog,dt,12)});
    d.sleep=0;d.nose=1;emit('nose',{x:(d.x+dog.x)/2,z:(d.z+dog.z)/2});
    // Lili bends down to the little ones.
    const bow=d.id==='puf'?1.4:small.has(d.id)?1.05:.14;
    yield* pause(1.1,(u,dt)=>{dog.dip=bow*sin(PI*u)**.5+.05*sin(u*40);face(d,dog,dt)});
    dog.dip=d.nose=0;
    if(d.id!=='borya'){
      // The proper way for dogs to say hello is to walk round each other once.
      const cx=(d.x+dog.x)/2,cz=(d.z+dog.z)/2,r=gap(d,dog)/2+.04,a0=atan2(dog.x-cx,dog.z-cz);
      let room=true;
      for(let i=0;i<12;i++)if(!nav.valid(cx+sin(i*PI/6)*r,cz+cos(i*PI/6)*r,.2))room=false;
      for(const o of bodies)if(o!==d&&o!==dog&&!(reader&&o===reader.master)&&hypot(o.x-cx,o.z-cz)<r+(o===girl?.24:.4))room=false;
      if(room){
        d.wag=1;const h0=dog.heading,h1=d.heading;
        yield* pause(2.1,u=>{
          const v=u*u*(3-2*u),a=a0+PI*2*v,turnIn=min(1,u*5,(1-u)*5);
          dog.x=cx+sin(a)*r;dog.z=cz+cos(a)*r;d.x=cx-sin(a)*r;d.z=cz-cos(a)*r;
          dog.heading=h0+PI*2*v-PI/2*.8*turnIn;d.heading=h1+PI*2*v-PI/2*.8*turnIn;
          const s=PI*2*r/2.1*6*u*(1-u);dog.pace=s;dog.speed=min(1,s/2.42);d.speed=s;
          dog.dip=d.sniff=.35*turnIn
        });
        dog.dip=d.sniff=d.speed=dog.pace=0
      }
    }
    greet(d);d.hold=3;
    if(!fresh(d)){d.joy=3;d.play=1;emit('love',d);emit('hail',d);yield* pause(1.2,(u,dt)=>{together(k,d,dt);dog.shake=.3*sin(u*30)*(1-u)});dog.shake=0;d.play=0;return}
    if(d.game==='lost'){
      bubble={id:d.id,icon:'ball',tone:'sad'};emit('ask',d);quest={id:d.id,step:'find'};
      yield* pause(1.6,(u,dt)=>together(k,d,dt));bubble=null;return
    }
    if(games[d.game])after=()=>begin(d,games[d.game][1]);
    else if(d.game==='tug')after=()=>walk.play('guest',kit=>tug(d,kit))
  }
  let after=null;
  // Two pull on one stick. Every press helps, waiting only slows it down.
  function* tug(d,k){
    take(d);k.lock(true,true,6,true);
    const far=noses[d.id]+noses.lili+.4;
    yield* gather(k,meeting(d,far,.6,.55),9,d);
    k.lock(true,true,6);frame(d);
    yield* pause(.4,(u,dt)=>{together(k,d,dt);face(d,dog,dt,12)});
    const ax=(dog.x-d.x)/gap(d,dog),az=(dog.z-d.z)/gap(d,dog),L={x:dog.x,z:dog.z},D={x:d.x,z:d.z};
    d.tug=1;walk.stick=true;dog.carry=true;emit('play',d);taps=0;
    prompt={id:'pull',label:'Тяни!',icon:'stick',at:dog,tap(){taps++;emit('tug',{x:dog.x,z:dog.z})}};
    let pull=.25,shown=.25,effort=0;
    for(let t=0,idle=0;pull<1;){
      const dt=yield;t+=dt;idle+=dt;effort=max(0,effort-dt*3);
      if(taps){pull+=.13*taps;taps=0;idle=0;effort=1}
      pull=max(.2,pull-dt*.05);
      if(idle>6||t>15){pull+=dt*.12;if(idle>6&&idle-dt<=6)emit('tip','Нажимай на жёлтую кнопку!')}
      shown+=(min(1,pull)-shown)*ease(dt,7);
      const s=(shown-.25)*.62+.022*sin(t*17)*(.4+effort);
      const p={x:L.x+ax*s,z:L.z+az*s};
      if(nav.valid(p.x,p.z,.2)){dog.x=p.x;dog.z=p.z;d.x=D.x+ax*s;d.z=D.z+az*s}
      together(k,d,dt);dog.sit=.42+.2*effort;dog.shake=.55*sin(t*21)*(.25+effort);
      bubble={id:d.id,icon:'stick',count:max(1,Math.ceil((1-pull)*4)),tone:'ask'}
    }
    prompt=null;bubble=null;d.tug=0;d.stick=false;walk.stick=false;walk.won=true;dog.sit=dog.shake=0;emit('won',d);if(d.master)d.master.clap=1;
    const h=dog.heading;
    yield* pause(1.3,u=>{dog.heading=h+PI*2*u*u*(3-2*u);dog.speed=.35;girl.cheer=abs(sin(PI*2*u))});
    girl.cheer=0;
    yield* gather(k,meeting(d,noses[d.id]+noses.lili+.05,.6),3,d);
    yield* pause(.4,(u,dt)=>{together(k,d,dt);face(d,dog,dt,12)});
    walk.won=false;dog.carry=false;d.stick=true;emit('gift',d);friend(d);
    yield* pause(1.1,(u,dt)=>{together(k,d,dt);d.play=1});d.play=0;d.hold=2;if(d.master)d.master.clap=0
  }
  // Bonya peeps out from behind her mistress, always on the same side of her.
  function hide(d,dt){
    const m=d.master,a=atan2(m.x-dog.x,m.z-dog.z),spot=s=>({x:m.x+sin(a+s*.68)*.74,z:m.z+cos(a+s*.68)*.74});
    if(!d.shy)d.peep=gap(d,spot(1))<gap(d,spot(-1))?1:-1;
    const q=spot(d.peep);
    d.shy=1;d.sit=d.sniff=d.look=0;
    if(d.lean=m.speed>.1||gap(d,q)>(d.lean?.1:.4))stride(d,around(d,q),1.7,dt,.12);else{still(d,dt);face(d,dog,dt)}
    return !d.lean
  }
  // She comes out by herself when it is quiet.
  function* hush(d,k){
    take(d);k.lock(true,true,6,true);
    const m=d.master,s=meeting(m,1.85,.5);let hidden=false;
    yield* gather(k,s,9,null,dt=>{hidden=hide(d,dt)});
    k.lock(true,true,6);frame(d,3.3);emit('hush',d);
    for(let t=0;!hidden&&t<1.6;){const dt=yield;t+=dt;hidden=hide(d,dt);together(k,d,dt)}
    // Her way in the frame of the two: `f` towards Lili, `p` to the side. It
    // bends round the shoes of the mistress.
    const a=atan2(dog.x-m.x,dog.z-m.z),fx=sin(a),fz=cos(a),end=gap(dog,m)-noses.lili-noses[d.id]-.03;
    const f0=(d.x-m.x)*fx+(d.z-m.z)*fz,p0=(d.x-m.x)*fz-(d.z-m.z)*fx,s0=p0>0?1:-1;
    const curve=(u,b,c,e,g)=>{const v=1-u;return v*v*v*b+3*v*v*u*c+3*v*u*u*e+u*u*u*g};
    let calm=0,bold=0,bangs=0;
    for(;calm<4.4;){
      const dt=yield;calm+=dt;
      // One bark is one fright. After the fourth she would rather wait for a quiet day.
      if(quiet===0){
        calm=max(0,calm-2.6);
        if(++bangs>3){emit('tip','Боня подождёт, когда станет тихо.');break}
        emit('scared',d)
      }
      together(k,d,dt);dog.sit+=(1-dog.sit)*ease(dt,5);girl.crouch+=(.55-girl.crouch)*ease(dt,4);
      // Three brave little steps with a stop after each.
      const step=min(3,floor(calm/1.35)),goal=(step+min(1,(calm-step*1.35)/.6))/4;
      bold+=(min(1,goal)-bold)*ease(dt,goal<bold?9:4);
      const f=curve(bold,f0,-.1,.62,end),p=curve(bold,p0,s0*.8,s0*.72,0),px=m.x+fx*f+fz*p,pz=m.z+fz*f-fx*p;
      const x=px-d.x,z=pz-d.z,v=hypot(x,z)/dt;d.speed+=(min(2,v)-d.speed)*ease(dt,12);
      if(v>.25&&goal>=bold)swing(d,atan2(x,z),dt,9);else face(d,dog,dt);
      d.x=px;d.z=pz;d.shy=max(0,1-bold*1.15);
      bubble={id:d.id,icon:'shh',count:max(1,3-floor(calm/1.45)),tone:'shy'}
    }
    bubble=null;
    if(bangs>3){const c=girl.crouch,q=dog.sit;yield* pause(.5,(u,dt)=>{girl.crouch=c*(1-u);dog.sit=q*(1-u);hide(d,dt)});girl.crouch=dog.sit=0;d.hold=1;return}
    d.speed=d.shy=0;d.nose=1;emit('nose',{x:(d.x+dog.x)/2,z:(d.z+dog.z)/2});
    yield* pause(1.3,(u,dt)=>{dog.sit=1-u;dog.dip=.5*sin(PI*u);girl.crouch=.55*(1-u);face(d,dog,dt)});
    d.nose=0;girl.crouch=dog.sit=dog.dip=0;friend(d);d.hold=2.5;
    yield* pause(.8,(u,dt)=>together(k,d,dt))
  }
  function* findBall(k){
    k.lock(true,true,7,true);
    const s={dog:{x:lostBall.x,z:lostBall.z-.42},girl:{x:lostBall.x-1.1,z:lostBall.z-1}};
    yield* gather(k,s);k.lock(true,true,7);frame({...lostBall,kind:'cat'});
    yield* pause(1.1,(u,dt)=>{k.face(dog,lostBall,dt,16);k.face(girl,lostBall,dt,8);dog.sit=.7*sin(PI*u);dog.dip=min(1,u*3);dog.shake=.3*sin(u*30)*u});
    dog.sit=dog.shake=0;dog.carry=true;walk.treasure='ball';if(quest)quest.step='carry';emit('treasure',lostBall);
    yield* pause(.5,(u,dt)=>{dog.dip=1-u;k.face(dog,girl,dt)});dog.dip=0
  }
  function* bringBall(d,k){
    take(d);k.lock(true,true,6,true);
    yield* gather(k,meeting(d,noses[d.id]+noses.lili+.05,.55),9,d);k.lock(true,true,6);frame(d);
    yield* pause(.5,(u,dt)=>{together(k,d,dt);d.sleep=d.lie=0;d.sit=1;face(d,dog,dt,9);dog.dip=.5*u});
    walk.treasure='';dog.carry=false;d.ball=true;quest=null;emit('returned',d);
    yield* pause(1,(u,dt)=>{dog.dip=.5*(1-u);d.shake=sin(PI*u);together(k,d,dt)});
    dog.dip=d.shake=0;friend(d);yield* pause(1,(u,dt)=>{together(k,d,dt);d.sit=0;d.play=1});d.play=0;d.hold=2
  }
  // «Кис-кис!» The cat decides. It always decides to come.
  function* call(c,k){called=c;try{yield* calling(c,k)}finally{called=null}}
  function* calling(c,k){
    k.lock(true,true,6,true);
    // One who walks along with us is met where he stands.
    const down=c.place==='ground'&&!c.leap,g={...(down?at([c.x,c.z]):c.ground),y:0},high=!down&&c.y>2;
    if(down){c.act=null;c.speed=c.go=0;c.pose='sit'}
    yield* gather(k,meeting(g,.95,.62));k.lock(true,true,6);
    // The lens steps back to show the leap from a roof, then comes closer again.
    frame({...g,kind:'cat'},high?4.2:2.9);const lens=film;
    emit('kis',c);
    yield* pause(.8,(u,dt)=>{together(k,g,dt);girl.crouch=.6*u;dog.sit=.9*u});
    const hold=dt=>{together(k,c.place==='ground'?c:g,dt);girl.crouch=.6;dog.sit=.9};
    // Nobody is caught in the middle of a leap.
    for(let t=0;c.leap&&t<3;){const dt=yield;t+=dt;hold(dt)}
    c.act=null;c.stroll=c.guest=0;
    if(c.place!=='ground'){c.look=1;yield* pause(.7,(u,dt)=>hold(dt));yield* hop(c,g,floorY,hold);c.place='ground'}
    lens.far=2.9;
    c.pose='stand';
    const near=noses.lili+noses.cat+.02;
    for(let t=0;t<4;){
      const dt=yield;t+=dt;hold(dt);const a=atan2(c.x-dog.x,c.z-dog.z),p={x:dog.x+sin(a)*near,z:dog.z+cos(a)*near};
      if(stride(c,p,.75,dt))break
    }
    c.speed=0;c.nose=1;c.look=0;emit('nose',{x:(c.x+dog.x)/2,z:(c.z+dog.z)/2});
    yield* pause(1,(u,dt)=>{hold(dt);face(c,dog,dt,10);dog.dip=.45*sin(PI*u)});
    c.nose=dog.dip=0;c.purr=1;emit('purr',c);
    // Rubs past Lili's chest and back again.
    const a=atan2(c.x-dog.x,c.z-dog.z);
    yield* pause(2.4,(u,dt)=>{
      hold(dt);const k1=a+.75*sin(PI*2*u),px=dog.x+sin(k1)*(near-.1),pz=dog.z+cos(k1)*(near-.1),v=hypot(px-c.x,pz-c.z);
      if(v>1e-4)c.heading+=turn(c.heading,atan2(px-c.x,pz-c.z))*ease(dt,8);
      c.speed=v/dt;c.x=px;c.z=pz
    });
    c.speed=0;friend(c);
    yield* pause(.7,(u,dt)=>{hold(dt);girl.crouch=.6*(1-u);dog.sit=.9*(1-u);face(c,girl,dt)});
    girl.crouch=dog.sit=0;c.pose='sit';c.wash=1;
    c.act=visit(c)
  }
  function* visit(c){
    yield* pause(2.5);c.wash=0;
    // A new friend walks along for a while, the tail up.
    for(let t=0;t<(paws()?30:16)&&gap(c,c.ground)<(paws()?16:11);){
      const dt=yield;t+=dt;
      const b=paws()?walk.cat:girl,o=b===girl?dog:girl,w=b===girl?.62:.46;
      const h=b.heading,s=cos(h)*(o.x-b.x)-sin(h)*(o.z-b.z)>0?-w:w,q={x:b.x+cos(h)*s-sin(h)*.35,z:b.z-sin(h)*s-cos(h)*.35};
      c.go=gap(c,q)>(c.go?.15:.6)&&nav.valid(q.x,q.z,.14);
      if(c.go){c.pose='stand';stride(c,around(c,q),b===girl?1.9:2.6,dt,.12)}else{still(c,dt);c.pose='sit';face(c,b,dt,5)}
    }
    c.purr=c.go=0;c.pose='stand';yield* back(c,'perch')
  }
  function* back(c,to){
    const p=c[to];
    if(c.place==='ground'){c.pose='stand';if(gap(c,c.ground)>1)yield* run(c,c.ground,1.6);for(let t=0;t<5;){const dt=yield;t+=dt;if(stride(c,c.ground,1.1,dt))break}}
    c.speed=0;yield* hop(c,p,p.y);c.place=to;c.pose=c.home
  }
  // One long jump with a crouch before it. Under a car it is a crawl.
  function* hop(c,p,y,each){
    const x=c.x,z=c.z,y0=c.y,far=hypot(p.x-x,p.z-z),flat=abs(y-y0)<.05,dash=1.1,T=flat?far/dash:.42+.12*max(far,abs(y-y0));
    if(far<.02&&flat)return;
    const h=atan2(p.x-x,p.z-z);
    if(!flat){c.pose='crouch';yield* pause(.35,(u,dt)=>{c.heading+=turn(c.heading,h)*ease(dt,14);each&&each(dt)})}
    yield* pause(T,(u,dt)=>{
      c.heading+=turn(c.heading,h)*ease(dt,14);c.x=x+(p.x-x)*u;c.z=z+(p.z-z)*u;
      const up=max(.25,y-y0+.3);
      c.y=flat?y:y0+(y-y0)*u+4*(y>y0?up*.5:.28)*u*(1-u);
      c.leap=flat?0:sin(PI*u)**.5;c.speed=flat?dash:0;c.pose=flat?'crouch':'stand';each&&each(dt)
    });
    c.leap=c.speed=0;c.x=p.x;c.z=p.z;c.y=y
  }
  // Whoever called her was called away while she was in the air: she comes down all the same.
  function* land(c){
    const {x,y,z}=c,g=c.ground,l=c.leap;
    yield* pause(.12+.1*max(.5,y),u=>{c.x=x+(g.x-x)*u;c.z=z+(g.z-z)*u;c.y=y+(floorY-y)*u*u;c.leap=l*(1-u*u*u)});
    c.leap=0;c.y=floorY;c.place='ground';c.pose='sit';c.speed=0;yield* pause(1.2);yield* back(c,'perch')
  }
  // Whom she has frightened with her bark. In the middle of a scene, whoever plays it, a cat only starts.
  let called=null;
  const petted=()=>{const p=walk.games&&walk.games.find('pets');return p&&p.host()};
  const fright=makeFright({walk,nav,cats,emit,run,stride,around,still,turnTo:face,hop,visit,back,frame,lens:()=>film,
    busy:c=>called===c||pals.host()===c||petted()===c||!!walk.games&&walk.games.has(c)});

  const pals=makeCatFriends({walk,nav,dogs,random,emit,face,stride,still,voice,friend,take,giveWay,frame,hop,lay,lens:()=>film,follow(a){if(a.kind==='cat')a.act=visit(a);else if(a.laid)a.act=pick(a)}});
  // ---- What the yellow button may offer here
  // The cat: a stranger next to him is more important than any joke he has done already.
  // Old friends have a game for him, and a rest after it.
  function pussOffers(me){
    const list=[];
    if(game&&game.offer)return [{...game.offer,label:game.d.game==='song'?'Подпевать':'Мяукнуть',at:game.d,range:8,bias:-20,tap:()=>emit('meow',{x:me.x,z:me.z})}];
    for(const d of dogs){
      if(game&&game.d===d||d.gone)continue;
      if(!d.known)list.push({id:'puss',label:'Понюхаться',icon:'friends',face:d.icon,at:d,range:3.4,bias:-3.4,scene:pals.meet(d)});
      else if(d.sated<=0)list.push({id:'puss-rub',label:'Потереться',icon:'heart',face:d.icon,at:d,range:2.6,bias:d.rubbed?-.2:-1,scene:pals.nuzzle(d)})
    }
    for(const c of cats){
      if(c.gone||c.place==='safe'||c.act&&!c.known&&!c.stroll&&!c.guest||c.known&&c.sated>0)continue;
      const down=c.place==='ground'&&!c.leap,more={icon:'cat',face:c.icon,at:down?c:c.ground};
      if(!c.known)list.push({id:down?'puss':'puss-call',label:down?'Понюхаться':'Позвать',range:down?3.4:4.2,bias:-3.4,scene:pals.greet(c),...more});
      else list.push({id:down?'puss-play':'puss-call',label:down?'Играть':'Позвать',range:down?2.8:3.2,bias:c.played?-.3:-1,scene:pals.romp(c),...more})
    }
    if(mates.size>=3&&gap(me,party)<3.2)list.push({id:'photo',label:'Сфотографироваться',icon:'camera',at:party,range:3.2,bias:.6,tap:()=>emit('photo')});
    return list
  }
  // The nearest one he does not know yet. `skip` says of whom he is tired for a while.
  function stranger(me,skip=()=>false){
    let best=null,score=Infinity;
    for(const a of everyone){
      if(a.known||a.gone||a.place==='safe'||game&&game.d===a||skip(a.id))continue;
      const p=a.kind==='cat'&&a.place!=='ground'?a.ground:a,q=gap(p,me);
      if(q<score){score=q;best=a}
    }
    return best
  }
  const nearby=a=>beside(a.kind==='cat'&&a.place!=='ground'?a.ground:a,.95);
  function offers(me){
    if(frozen)return [];
    if(walk.who==='cat')return paws()&&me===walk.cat&&!me.air&&me.y<.1&&!walk.tom.arc&&!walk.tom.den?pussOffers(me):[];
    const list=[];
    if(game){
      if(game.offer)list.push({...game.offer,at:game.d,range:8,bias:-20,tap:()=>emit('bark')});
      // Baton does not mind waiting. Meanwhile the others may be greeted.
      if(game.d.game!=='chase')return list
    }
    if(walk.treasure){
      const d=find('borya');list.push({id:'gift',label:'Отдать мячик',icon:'ball',at:d,range:3.4,bias:-9,scene:k=>bringBall(d,k)});return list
    }
    if(quest&&quest.step==='find')list.push({id:'reach',label:'Достать мячик',icon:'ball',at:lostBall,range:3.6,bias:-8,scene:findBall});
    for(const d of dogs){
      if(game&&game.d===d)continue;
      if(d.game==='quiet'&&fresh(d))list.push({id:'hush',label:'Тихо постоять',icon:'shh',at:d,range:4.4,bias:-3,scene:k=>hush(d,k)});
      else if(quest&&quest.id===d.id)continue;
      else if(!greeted.has(d.id)||fresh(d))list.push({id:'nose',label:'Понюхаться',icon:'friends',face:d.icon,at:d,range:3.6,bias:-3.2,scene:k=>nose(d,k)});
      else if(d.joy<=0&&games[d.game])list.push({id:'again',label:{answer:'Поболтать',chase:'Догонять!',song:'Спеть'}[d.game],icon:games[d.game][0],at:d,range:3,bias:-.4,tap:()=>begin(d,games[d.game][1])});
      else if(d.joy<=0&&d.game==='tug')list.push({id:'again',label:'Тянуть палку',icon:'stick',at:d,range:3,bias:-.4,scene:k=>tug(d,k)})
      // These two were known for good after one time, also when it was the cat who had met them.
      else if(d.joy<=0&&d.game==='quiet')list.push({id:'again',label:'Тихо постоять',icon:'shh',at:d,range:3,bias:.4,scene:k=>hush(d,k)});
      else if(d.joy<=0&&d.game==='lost')list.push({id:'again',label:'Искать мячик',icon:'ball',at:d,range:2.4,bias:.4,tap(){d.ball=false;d.joy=6;d.sleep=0;quest={id:d.id,step:'find'};emit('ask',d)}})
    }
    fright.offers(me,list);
    for(const c of cats){
      if(c.gone||c.place==='safe'||c.act&&!c.known&&!c.stroll&&!c.guest||c.joy>0||c.known&&fright.step(c))continue;
      list.push({id:'kis',label:c.known?'Погладить кота':'Кис-кис!',icon:'cat',face:c.icon,at:(c.known||c.guest)&&c.place==='ground'&&!c.leap?c:c.ground,range:c.known?2.6:4.2,bias:c.known?.6:-2.6,scene:k=>call(c,k)})
    }
    if(mates.size>=3&&gap(me,party)<3.2)list.push({id:'photo',label:'Сфотографироваться',icon:'camera',at:party,range:3.2,bias:-.8,tap:()=>emit('photo')});
    return list
  }
  // A step away from somebody, on the side the player comes from.
  function beside(a,far=1.15,stay=far+.1){
    const me=lead(),d=gap(a,me)||1;
    if(d<stay)return {x:me.x,z:me.z};
    const q={x:a.x+(me.x-a.x)/d*far,z:a.z+(me.z-a.z)/d*far};
    return nav.valid(q.x,q.z,.3)?q:{x:a.x,z:a.z}
  }
  // Somebody not greeted yet: strangers first, the shy and the sleepy last.
  function target(me){
    let best=null,score=Infinity;
    for(const d of dogs){
      if(greeted.has(d.id))continue;
      const q=gap(d,me)+(d.known?9:0)+(d.id==='bonya'?7:d.id==='borya'?12:0);
      if(q<score){score=q;best=d}
    }
    return best&&beside(best)
  }
  function wish(){
    if(game&&game.wish)return {id:'friends',icon:game.wish,at:game.wish==='chase'?beside(game.d,.5):beside(game.d,1.3,2.6)};
    if(quest){const d=find(quest.id);return {id:'friends',icon:'ball',at:quest.step==='find'?{x:lostBall.x,z:lostBall.z-.5}:beside(d)}}
    return null
  }
  // Lili barked. Returns what she really sang, so that the page plays it.
  // `soft`: it was Winter. A meow counts as an answer and frightens nobody.
  // `gently`: only a greeting, nobody jumps.
  function hear(soft,from=dog,gently=false){
    if(!soft)quiet=0;
    heard++;
    calls.push({x:from.x,z:from.z,soft:!!soft,r:0,said:0,came:0,told:[]});if(calls.length>4)calls.shift();
    if(game&&game.d.game==='song'&&game.offer){sing=1.35;return {howl:game.note}}
    if(!soft&&!gently)scare(from);
    return null
  }
  // Every cat near her gets a fright, see fright.js. Also while I play a game here and she has barked
  // on another screen: then it is no answer in my game.
  function scare(from=dog){const c=fright.bark(from);if(c){emit('hiss',c);glimpse(c)}return c}
  // The first time one wants to see it from near: up he goes, the legs run, he does not. Two seconds,
  // for each cat once in a walk, only for whoever stands still, and the stick ends it at once.
  let glimpsed=-99;const starred=new Set();
  function glimpse(c){
    const me=lead();
    if(starred.has(c.id)||time-glimpsed<18||walk.away(dog)||walk.busy()||game||me.pace>.3||fright.step(c)!=='fly'||walk.see&&walk.see.riding()||walk.games&&walk.games.busy()||walk.car&&walk.car.riding())return;
    starred.add(c.id);glimpsed=time;c.fr.slow=true;
    // Him under the car one sees from before the car, he creeps back into the dark.
    if(c.perch.y<.1&&c.place!=='ground'){
      const k=atan2(c.perch.x-c.safe.x,c.perch.z-c.safe.z),at={x:c.x,z:c.z};
      for(let s=.3;s<2.4&&!nav.valid(at.x,at.z,.3);s+=.1){at.x=c.x+sin(k)*s;at.z=c.z+cos(k)*s}
      frame(at,.95,at,{yaw:-k,y:.14,high:.36,own:true,till:time+3.4});return
    }
    const y=c.y+.26,up=c.y>2;
    frame(c,up?2.3:1.4,{x:c.x+(dog.x-c.x)*.02,z:c.z+(dog.z-c.z)*.02,y:c.y,kind:'cat'},{y:y-(up?.1:0),high:y+(up?.5:.42),till:time+2.7})
  }
  // A voice goes through the yard like a ring on water. Whom it reaches looks up: dogs
  // answer a bark and tilt their heads at a meow, cats prick their ears at a bark and
  // come to a meow. No errand, no count: the yard simply answers.
  const calls=[];
  function spread(dt){
    for(let i=0;i<calls.length;){
      const q=calls[i],far=q.soft?11:15;q.r+=13*dt;
      for(const a of everyone)if(!a.gone&&q.told.indexOf(a)<0&&gap(a,q)<min(q.r,far)){q.told.push(a);if(a.kind==='dog')prick(a,q);else lure(a,q)}
      if(q.r>far)calls.splice(i,1);else i++
    }
  }
  function prick(d,q){
    // Borya answers in his sleep.
    if(d.id==='borya'){if(d.sleep&&!q.soft&&!(d.saidAt>time-4)){d.saidAt=time;emit('snore',{x:d.x,z:d.z})}return}
    // Bonya is afraid of noise and has a game of her own about it. Nobody looks up all the time.
    if(d.act||d.sleep||d.chum||d.hold>50||game&&game.d===d||walk.act==='guest'&&gap(d,dog)<4||d.game==='quiet'&&fresh(d)||d.mindAt>time-3.2)return;
    d.mindAt=time;d.mind={x:q.x,z:q.z,t:q.soft?1.5:1.8,soft:q.soft,say:0};
    if(!q.soft&&q.said<3&&!(d.saidAt>time-4)){d.saidAt=time;d.mind.say=.25+.32*q.said++}
  }
  function mind(d,dt){
    const q=d.mind,m=d.master&&!d.master.sit?d.master:null;
    q.t-=dt;if(q.say>0&&(q.say-=dt)<=0){voice(d);if(gap(d,q)<5)emit('chat',d)}
    halt(d,dt);face(d,q,dt,6);if(m){halt(m,dt);face(m,q,dt,2.6)}
    // Head to one side: what was that? To a bark he is ready to play.
    d.sit=q.soft?1:0;d.sniff=d.nose=0;d.look=q.soft?.55*sin(min(1,(1.5-q.t)*3)*PI/2)*(q.x>d.x?1:-1):0;d.play=!q.soft&&d.known&&q.t<1?1:0;d.wag=1;
    if(q.t<=0){d.mind=null;d.play=d.look=0;d.sit=0}
  }
  function lure(c,q){
    if(c.fr)return;
    c.alert={x:q.x,z:q.z,t:2.2};
    if(!q.soft||c.act||c.place==='ground'||game&&game.d===c||walk.act==='guest')return;
    if(q.said<2&&!(c.saidAt>time-4)){c.saidAt=time;c.mew=.3+.4*q.said++}
    // One comes, not the whole clowder. Whom she does not know yet stays a little further off.
    if(!q.came&&c.place==='perch'&&gap(c.ground,q)<9&&!(c.cameAt>time-22)&&nav.valid(c.ground.x,c.ground.z,.14)){q.came=1;c.cameAt=time;c.guest=1;c.act=come(c,q)}
  }
  function* come(c,q){
    c.wash=0;c.pose='stand';yield* pause(.8);
    yield* hop(c,c.ground,floorY);c.place='ground';c.pose='stand';
    const r=c.known?.75:1.5,a=atan2(c.x-q.x,c.z-q.z),p={x:q.x+sin(a)*r,z:q.z+cos(a)*r};
    if(gap(c,q)>r&&nav.valid(p.x,p.z,.2))yield* run(c,p,1.8);
    c.pose='sit';if(c.known){c.purr=1;emit('love',{x:c.x,y:.2,z:c.z})}
    // A played cat needs a moment to come up to her.
    for(let t=0;t<(paws()&&!c.known&&gap(c,walk.cat)<5?14:4);){const dt=yield;t+=dt;still(c,dt);face(c,lead(),dt,5)}
    c.purr=0;c.pose='stand';yield* back(c,'perch')
  }

  // A friend who sees Lili again shows what he can do.
  const show=(d,seconds,each)=>pause(seconds,(u,dt)=>{still(d.master,dt);face(d.master,lead(),dt,3.5);each(u,dt)});
  const tricks={
    // Round and round after his own tail.
    *puf(d){
      const h=d.heading,x=d.x,z=d.z;
      yield* show(d,1.7,u=>{
        const a=PI*4*u*u*(3-2*u),q={x:x+.13*(sin(h+a-PI/2)-sin(h-PI/2)),z:z+.13*(cos(h+a-PI/2)-cos(h-PI/2))};
        d.heading=h+a;d.speed=1.1*sin(PI*u);if(nav.valid(q.x,q.z,.2)){d.x=q.x;d.z=q.z}
      });
      d.speed=0;d.play=1
    },
    *vjuga(d){d.howl=1;emit('howl',{note:1,id:d.id,x:d.x,z:d.z});yield* show(d,1.5,(u,dt)=>{d.sit=1;face(d,guest(d),dt)});d.howl=d.sit=0;d.play=1},
    *graf(d){yield* show(d,1.4,(u,dt)=>{d.shake=sin(PI*u);face(d,guest(d),dt)});d.shake=0;d.play=1},
    *bonya(d){yield* show(d,1.6,(u,dt)=>{d.lie=sin(PI*u)>.3?1:0;face(d,guest(d),dt)});d.lie=0;d.play=1}
  };
  // Two neighbours who meet say hello to each other too: nose to nose, then a bow.
  let chatAt=6;
  function gossip(dt){
    if((chatAt-=dt)>0||game||walk.busy())return;
    chatAt=1;
    const idle=d=>!(d.act||d.sleep||d.hold||d.chum||d.shy)&&gap(d,guest(d))>3;
    for(const a of dogs)for(const b of dogs){
      if(a.id>=b.id||!idle(a)||!idle(b)||gap(a,b)>4||gap(a,lead())>16||!nav.clear(a,b))continue;
      for(const [p,q] of [[a,b],[b,a]]){p.chum=q;p.chumFor=5.5;p.to=null}
      voice(a,true);chatAt=40;return
    }
  }
  function chat(d,dt){
    const q=d.chum,m=d.master,was=d.chumFor,r=gap(d,q),near=noses[d.id]+noses[q.id]+.06,tied=a=>a.master&&!a.master.sit;
    d.chumFor-=dt;d.wag=1;d.sit=d.sniff=d.look=0;
    // Who has no strap comes all the way. Two on straps meet in the middle.
    const comes=tied(d)?tied(q):!tied(q)&&d.id>q.id||tied(q),k=tied(d)?.5+near/2/r:near/r;
    const to={x:q.x+(d.x-q.x)*k,z:q.z+(d.z-q.z)*k},met=r<near+(d.go?.06:.3),talk=d.chumFor>1.7;
    if(tied(d)){
      if(comes&&talk&&!met&&gap(m,d)>1.1&&gap(m,to)>1.2)stride(m,to,.8,dt,.2);
      else{halt(m,dt);face(m,q,dt,3)}
    }
    if(comes&&talk&&!met&&(!tied(d)||gap(m,to)<1.6||gap(m,to)<gap(m,d))){d.go=1;stride(d,to,1.7,dt,.12)}
    else{d.go=0;halt(d,dt);face(d,q,dt)}
    d.nose=r<near+.25&&talk?1:0;
    if(d.id>q.id&&was>1.5&&d.chumFor<=1.5)voice(d,true);
    d.play=d.chumFor<1.5?1:0;
    if(d.chumFor<=0||q.chum!==d||gap(d,guest(d))<2.2){d.chum=null;d.play=d.nose=d.go=0;d.rest=max(d.rest,.6)}
  }
  // While two noses are being filmed the others stop and look on, so that
  // nobody walks through the picture. Not for ever: a long game lets them go.
  function watch(d,dt){
    if(!film||film.yaw===null||film.a.id===d.id||d.sleep){d.watched=0;return false}
    const m=d.master&&!d.master.sit?d.master:null,c={x:(film.a.x+film.b.x)/2,z:(film.a.z+film.b.z)/2};
    if(gap(m||d,c)>5.6||m&&gap(m,d)>1.9||(d.watched=(d.watched||0)+dt)>15)return false;
    if(m){halt(m,dt);face(m,c,dt,3)}
    halt(d,dt);face(d,c,dt,4);d.chum=null;d.sit=1;d.nose=d.play=d.look=d.sniff=d.lean=d.trot=0;d.to=null;return true
  }
  // ---- Every frame
  function habits(d,dt){
    // What a dog does while its people stand and talk.
    d.habitFor-=dt;
    if(d.habitFor<=0){d.habitFor=2.5+random()*3.5;d.habit=['sit','sniff','look','sit','stand'][floor(random()*5)]}
    d.sit=d.habit==='sit'?1:0;d.sniff=d.habit==='sniff'?.8:0;d.look=d.habit==='look'?sin(time*.9)*.8:0;d.play=0
  }
  function dogTick(d,dt){
    const m=d.master,me=lead(),her=guest(d),near=gap(d,her),mine=game&&game.d===d;
    // Every threshold has a margin, or a dog on the border would shiver.
    d.meet=near<(d.meet?6.2:5.2);
    d.bark=max(0,d.bark-dt/.32);d.hold=max(0,d.hold-dt);d.joy=max(0,d.joy-dt);d.hello=max(0,d.hello-dt);d.seen=max(0,d.seen-dt);d.sated=max(0,d.sated-dt);
    if(m){m.wave=max(0,m.wave-dt/1.6);m.glad=max(0,(m.glad||0)-dt);if(!walk.stick&&!walk.won)m.clap=m.glad>0?1:0;m.look=clamp(turn(m.heading,atan2(me.x-m.x,me.z-m.z)),-1,1)*(d.meet?1:0)}
    d.wag=d.joy>0||mine?1:d.shy>.3?0:d.meet?.75:.25;
    if(d.id==='borya'){
      const awake=!fresh(d)||quest&&quest.id===d.id;
      // A cat who comes to him has his own way to wake him up.
      if(pals.host()===d){halt(d,dt);return}
      d.sleep=awake||gap(d,dog)<1.6&&walk.act==='guest'&&!paws()?0:1;d.lie=d.sit||d.play?0:1;halt(d,dt);
      if(d.sleep&&(d.habitFor-=dt)<=0){d.habitFor=3.2;emit('snore',{x:d.x,z:d.z})}
      return
    }
    if(d.chum&&(mine||d.hold>0)){d.chum=null;d.nose=d.go=0}
    if(!mine&&d.hold<50&&watch(d,dt))return;
    if(d.chum){chat(d,dt);return}
    if(d.mind&&(mine||d.hold>50||m&&gap(d,m)>1.9))d.mind=null;
    if(d.mind){mind(d,dt);return}
    if(d.owner==='reader'){
      if(mine)return;
      // Baton keeps himself busy around the bench.
      m.read=near<(m.read?4:5.5)||m.glad>0?0:1;
      if(walk.act==='guest'&&d.hold>50)return;
      if(d.hold>0){halt(d,dt);if(d.meet)face(d,her,dt);return}
      d.rest-=dt;
      if(!d.to&&d.rest<=0){const a=random()*7,r=.5+random()*1.6,q={x:d.route[0][0]-.8+sin(a)*r,z:d.route[0][1]+cos(a)*r};if(nav.valid(q.x,q.z,.3)&&nav.clear(d,q))d.to=q;else if(d.rest<-6||gap(d,at(d.route[0]))>4||!nav.valid(d.x,d.z,.3))d.act=run(d,{x:d.route[0][0]-.8,z:d.route[0][1]},1.6);d.late=0}
      if(d.to){d.sit=d.sniff=d.play=0;if(stride(d,around(d,d.to),1.3,dt,.2)&&gap(d,d.to)<.1||(d.late+=dt)>4){d.to=null;d.rest=2+random()*3}}
      else{halt(d,dt);if(d.meet){face(d,her,dt,5);d.sit=d.sniff=0;d.play=!d.known||d.joy?1:0}else habits(d,dt)}
      return
    }
    if(!m)return;
    // On a lead: the person goes, the dog runs ahead of the hand.
    const meet=d.meet;
    if(meet&&!d.seen&&!d.hold&&!mine&&walk.act!=='guest'){d.seen=17;d.hold=5.5;m.wave=1;if(d.known){d.joy=2.5;voice(d,true);if(tricks[d.id])d.act=tricks[d.id](d)}else if(d.game!=='quiet')voice(d,true)}
    if(d.hold<=0&&!d.joy)d.play=0;
    const next=at(d.route[d.leg]),way=atan2(next.x-m.x,next.z-m.z),far=m.wait>0?1.6:1.3;
    // Polite: people stop before the two, wait a little and then walk round them.
    const stop=(paws()?[girl,dog,walk.cat]:[girl,dog]).some(p=>gap(m,p)<far&&cos(turn(way,atan2(p.x-m.x,p.z-m.z)))>(m.wait>0?.1:.3));
    m.wait=stop?(m.wait||0)+dt:0;
    if(d.guide&&time-d.guide.at>4){d.guide=null;let far=Infinity;d.route.forEach((q,i)=>{const r=gap(m,at(q));if(r<far){far=r;d.leg=i}})}
    // Nor does one walk off while his dog is still far behind.
    const blocked=stop&&m.wait%9<3.5||gap(d,m)>2.6;
    if(d.hold>0||blocked){
      halt(m,dt);if(meet)face(m,d.hold>0?me:next,dt,3.5)
    }else if(d.guide){
      // Another player's yard says where they are: come along, or be there when nobody looks.
      const g=d.guide,e=gap(m,g);
      if(e>7&&gap(m,me)>15&&gap(g,me)>15){for(const a of [m,d]){a.x+=g.x-m.x;a.z+=g.z-m.z}m.x=g.x;m.z=g.z}
      else if(e>(m.going?.15:.6)){m.going=1;stride(m,around(m,g),min(2.3,d.pace*.7+e*.4),dt)}else{m.going=0;halt(m,dt)}
    }else if(d.rest>0){d.rest-=dt;halt(m,dt);if(d.rest<=0)turnBack(d)}
    else if(stride(m,around(m,next),d.pace,dt)&&gap(m,next)<.1){
      if(d.rest_.includes(d.leg))d.rest=4+random()*5;else turnBack(d)
    }
    m.pull=d.hold>0&&!d.known?.3:0;
    if(walk.act==='guest'&&d.hold>50)return;
    // Asked a question, he stands and looks at Lili.
    if(mine){halt(d,dt);face(d,dog,dt,5);return}
    // Of Lili, not of a cat: he makes no noise.
    if(d.game==='quiet'&&fresh(d)&&gap(d,dog)<(d.shy?6.6:5.5)&&!(her!==dog&&near<2.6)){hide(d,dt);return}
    d.shy=0;
    // Left behind for some reason: back to the hand first.
    if(d.back=gap(d,m)>(d.back?1.3:2.3)){d.sit=d.look=d.sniff=0;stride(d,around(d,m),2.6,dt,.12);return}
    const went=d.trot;
    if(d.trot=m.speed>(went?.06:.3)){
      // Ahead of the hand, on the side where he stands already. The aim is a
      // little further on, so that he slows down instead of turning back.
      const fx=sin(way),fz=cos(way),x=d.x-m.x,z=d.z-m.z,s=d.id==='vjuga'?1.25:.95;
      if(!went)d.flank=x*fz-z*fx<0?-1:1;
      const q={x:m.x+fx*s+fz*.46*d.flank,z:m.z+fz*s-fx*.46*d.flank},lag=(q.x-d.x)*fx+(q.z-d.z)*fz;
      d.sit=d.look=d.sniff=0;
      if(lag>-.9)stride(d,around(d,{x:q.x+fx*.8,z:q.z+fz*.8}),clamp(m.speed+lag*1.8,0,m.speed+2.2),dt,.12);
      else{halt(d,dt);face(d,m,dt,4)}
    }else if(meet){
      // Lean towards Lili as far as the strap allows.
      const a=atan2(her.x-m.x,her.z-m.z),r=min(1.35,gap(m,her)-.95),q={x:m.x+sin(a)*r,z:m.z+cos(a)*r};
      d.sit=d.sniff=d.look=0;
      if(d.lean=r>(d.lean?.3:.5)&&gap(d,q)>(d.lean?.1:.5))stride(d,around(d,q),1.5,dt,.12);else{halt(d,dt);face(d,her,dt,5)}
    }else{halt(d,dt);habits(d,dt)}
  }
  function turnBack(d){
    if(d.leg+d.dir<0||d.leg+d.dir>=d.route.length)d.dir=-d.dir;
    d.leg+=d.dir
  }
  function catTick(c,dt){
    const her=guest(c),near=gap(c,her);
    c.look=near<7?1:0;c.turn=near<7?clamp(turn(c.heading,atan2(her.x-c.x,her.z-c.z)),-1.1,1.1):0;
    // Somebody has called: up, and look where it came from.
    const q=c.alert;
    if(q){
      q.t-=dt;c.look=1;c.turn=clamp(turn(c.heading,atan2(q.x-c.x,q.z-c.z)),-1.1,1.1);c.wash=0;c.habitFor=max(c.habitFor,1.5);
      if(c.pose!=='hang'&&!c.hang)c.pose='sit';if(q.t<=0){c.alert=null;c.pose=c.home}
      return
    }
    c.habitFor-=dt;
    if(c.habitFor<=0){
      c.habitFor=4+random()*7;const k=floor(random()*4);
      c.wash=k===1?1:0;c.pose=c.id==='ugol'?'crouch':k===1?'sit':k===2?'stretch':c.home;
      // A short stroll along the roof or the ledge, and back.
      if(k===3&&(c.id==='ryzhik'||c.id==='snezhok')&&walk.act!=='guest'){c.stroll=1;c.act=patrol(c)}
    }
  }
  function* patrol(c){
    for(const to of ['safe','perch']){
      c.pose='stand';for(let t=0;t<9;){const dt=yield;t+=dt;if(stride(c,c[to],.42,dt))break}
      c.speed=0;c.pose='sit';yield* pause(2+random()*3)
    }
    c.pose=c.home
  }
  // Nobody walks through anybody.
  function part(a,b,least,share){
    const x=a.x-b.x,z=a.z-b.z,d=hypot(x,z);
    if(d>=least||d<1e-4)return;
    const k=least-d;
    if(share<1&&!(a.y>.1)){
      // Slip past the shoulder as well, or two who meet on a path stand there
      // for ever. Whoever chose a side keeps to it for a moment.
      if(!(a.slipFor>time)){
        const s=sin(a.heading)*z-cos(a.heading)*x>=0?1:-1;
        a.slip=nav.valid(a.x+z/d*.4*s,a.z-x/d*.4*s,.25)?s:-s
      }
      a.slipFor=time+.8;
      const side=a.pace>.02?a.slip*(min(k,.03)+.012):0;
      nav.move(a,x/d*k*(1-share)+z/d*side,z/d*k*(1-share)-x/d*side,a.radius||.24)
    }
    if(share>0)nav.move(b,-x/d*k*share,-z/d*k*share,.14)
  }
  // Two neighbours in one place step apart, slowly and both.
  function aside(dt){
    for(let i=0;i<dogs.length;i++)for(let j=i+1;j<dogs.length;j++){
      const a=dogs[i],b=dogs[j],x=a.x-b.x,z=a.z-b.z,l=hypot(x,z);
      if(l>.55||l<1e-4)continue;
      const k=min(.55-l,.9*dt)/l;
      if(!(a.hold>50)&&!a.sleep)nav.move(a,x*k,z*k,.14);
      if(!(b.hold>50)&&!b.sleep)nav.move(b,-x*k,-z*k,.14)
    }
  }
  function tick(dt){
    if(frozen)return;
    time+=dt;quiet+=dt;
    if(sing>0){sing=max(0,sing-dt);dog.dip=-1.05*sin(PI*min(1,(1.35-sing)/1.35))**.6}
    if(calls.length)spread(dt);
    gossip(dt);
    // In the family car nobody can be nudged.
    const me=lead(),riding=!!walk.car&&walk.car.riding();
    for(const d of dogs){
      if(gap(d,me)>42&&!d.act&&!(game&&game.d===d)){d.play=d.howl=d.shake=d.bark=d.nose=0;d.chum=d.mind=null;continue}
      if(d.act){if(d.act.next(dt).done)d.act=null}else dogTick(d,dt);
      if(riding||walk.act==='guest'&&!walking)continue;
      // One who sits and plays keeps the place, or he would be pushed away for good.
      const w=small.has(d.id)?.5:.58,give=d.hold>50||!d.master?0:.7;
      if(walk.act==='guest'&&d.hold>50)continue;
      part(dog,d,w,give);part(girl,d,w,give);
      if(d.master&&!d.master.sit){part(girl,d.master,.56,0);part(dog,d.master,.5,0)}
    }
    // Winter keeps out of their fur as well.
    const tom=walk.tom;
    if(tom&&tom.out&&!tom.on&&!tom.den&&!tom.arc&&!riding&&walk.act!=='guest')for(const d of dogs){
      part(walk.cat,d,.42,0);if(d.master&&!d.master.sit)part(walk.cat,d.master,.45,0)
    }
    // Another cat makes room for him, he does not have to look where he is going.
    if(paws()&&walk.act!=='guest')for(const c of cats)if(!c.gone&&c.place==='ground'&&!c.leap)part(walk.cat,c,.34,1);
    // Somebody plays Ryzhik from now on: then he is no longer a neighbour.
    if(pals.host()&&pals.host().gone)walk.stop();
    aside(dt);
    fright.tick(dt);
    if(film&&film.till&&lead().pace>.35)film.till=0;
    for(const c of cats){
      if(c.gone||gap(c,me)>42&&!c.act){c.alert=null;continue}
      c.joy=max(0,(c.joy||0)-dt);c.sated=max(0,c.sated-dt);
      if(c.mew>0&&(c.mew-=dt)<=0)emit('mew',c);
      // Down here she looks straight at him, from up there she follows him with her eyes.
      if(c.act){c.turn=0;if(c.act.next(dt).done){c.act=null;c.stroll=c.guest=0}}
      else if(pals.host()===c)c.turn=c.place==='ground'||c.leap?0:clamp(turn(c.heading,atan2(walk.cat.x-c.x,walk.cat.z-c.z)),-1.1,1.1);
      else catTick(c,dt)
    }
    if(game&&game.gen.next(dt).done)end();
    if(after&&!walk.busy()){const f=after;after=null;f()}
  }
  for(const d of dogs){d.rest_=pack.find(q=>q.id===d.id).rest;d.rest=2+random()*3}

  // A scene was called off half way: put everything back.
  function release(){
    prompt=null;after=null;walking=false;if(!game)bubble=null;
    pals.release();
    if(walk.stick||walk.won){walk.stick=walk.won=false;dog.carry=false;find('graf').stick=true;emit('drop')}
    for(const d of dogs){if(d.hold>50&&!(game&&game.d===d)){d.hold=.5;d.play=d.howl=d.shake=d.sniff=0}d.tug=d.nose=d.lick=d.fond=0;if(!d.act)d.laid=null;if(d.master)d.master.clap=0}
    for(const c of cats)if(c.leap&&!c.act)c.act=land(c);else if(c.place==='ground'&&!c.act){c.nose=c.purr=c.box=c.snug=c.wash=0;c.act=paws()&&c.known?visit(c):back(c,'perch')}
  }
  // Everybody in two rows for the picture; afterwards back to where they were.
  let before=null;
  function portrait(on){
    if(on){
      end();walk.stop();before=everyone.concat([girl,dog]).concat(dogs.map(d=>d.master).filter(Boolean)).map(a=>[a,{...a}]);frozen=true;
      const put=(a,x,z,more)=>Object.assign(a,{x:party.x+x,z:party.z+z,y:floorY,heading:PI,speed:0},more);
      const calm={sit:0,lie:0,sleep:0,sniff:0,nose:0,wag:1,bark:0,howl:0,shy:0,play:0,tug:0,shake:0,lick:0,fond:0,look:0};
      const low=[['puf',-1.75],['bonya',-.75],['baton',.72],['borya',2.15]],tall=[['graf',-1.2],['vjuga',1.42]],cat=[-1.28,-.38,.38,1.2,-2.3];
      const behind={granny:-2.05,boy:-1.3,student:-.55,reader:.8,runner:1.65};
      put(dog,0,-.55,{pace:0,air:false,dip:0,sit:0,shake:0});put(girl,.12,.3,{pace:0});
      for(const [id,x] of low)put(find(id),x,-.5,{...calm,sit:id==='bonya'?0:1});
      for(const [id,x] of tall)put(find(id),x,.28,{...calm,sit:id==='graf'?1:0});
      cats.forEach((c,i)=>put(c,cat[i],i%2?-.95:-1,{pose:'sit',act:null,leap:0,arch:0,nose:0,purr:1,look:0,wash:0,box:0,snug:0,fr:null,...unruffled()}));
      dogs.filter(d=>d.master).forEach(d=>put(d.master,behind[d.owner],d.owner==='boy'?1.05:1.25,{sit:0,read:0,wave:d.owner==='student'?1:0,clap:0,pull:0,look:0}))
    }else if(before){
      for(const [a,was] of before)Object.assign(a,was);
      before=null;frozen=false;girl.way=[];dog.way=[];girl.goal=dog.goal=null
    }
  }
  // With several players the walks of the neighbours are the same for all: the first
  // player says where the four who stroll about are, see crew.js.
  const strollers=dogs.filter(d=>d.master&&d.owner!=='reader');
  const where=()=>[].concat(...strollers.map(d=>[d.master.x,d.master.z]));
  const guide=list=>strollers.forEach((d,i)=>{if(isFinite(list[i*2+1]))d.guide={x:list[i*2],z:list[i*2+1],at:time}});
  return {lostBall,holder:()=>dog,where,guide,pulling:()=>!!walk.stick,lent:()=>!!walk.won,
    // Under the car, in Lili's teeth, or with its happy owner.
    ball:()=>walk.treasure?'lili':find('borya').ball?'borya':'lost',
    dogs,cats,everyone,tick,offers,wish,target,hear,release,portrait,prompt:()=>prompt,bubble:()=>bubble,quest:()=>quest,
    // After a change of the weather Borya's ball goes on where it was, see season-stay.js.
    resume(q){quest=q},
    // Who Lili is talking to, when both stand still.
    host:()=>game&&game.d.hold>50&&gap(game.d,dog)<3?game.d:null,
    shot,look(){if(film)film.free=true},beside,
    // For a played cat: who is still a stranger, and what his nose is after, see company.js.
    stranger,nearby,contact:()=>fright.contact()||pals.contact(),scare,fright,
    // For the girl who strokes them, see girl-friends.js.
    kit:{friend,greet,take,giveWay,hop,lay,pick,visit,back,land,face,stride,still,frame,side,lens:()=>film,say(q){bubble=q}},
    playing:()=>game&&game.d.id,known:()=>[...mates],greeted,find,party,
    // For the album and the map: who, where, and how to find them.
    list:()=>everyone.map(a=>({id:a.id,kind:a.kind,name:a.name,icon:a.icon,known:a.known,hint:a.hint,x:a.kind==='cat'?a.ground.x:a.x,z:a.kind==='cat'?a.ground.z:a.z}))}
}
