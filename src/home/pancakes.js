// One kitchen per flat. The owner publishes a complete recipe, the guests ask for
// changes to one particular step. Only those who walked over take part.
import {makeBreakfast,readBreakfast,biteDuration} from './breakfast.js';
import {breakfastPose} from './breakfast-poses.js';
import {plain} from '../yard/antics.js';
import {cookbook} from './pancakes-ink.js';
export const pancakesMedals=[];
export const cooks=['girl','dog','cat','red'];
export const food=['egg','milk','flour','sugar'];
export const need=[2,3,2,1];
export const stove={x:5.76,y:.928,z:-3.106},bowl={x:5.69,y:.925,z:-2.70},table={x:3.71,y:.982,z:-3.12};
export const at={x:5.17,z:-2.82};
export const MIX=1,SECRET=2,POUR=3,FRY=4,TOSS=5,TOP=6,FEAST=7;
const {sin,min,max,round,floor,hypot}=Math,idx=h=>cooks.indexOf(h);
const valid=(x,n=999999)=>Number.isInteger(x)&&x>=0&&x<=n;
const fresh=()=>({term:0,step:0,items:[0,0,0,0],amount:0,receiver:0,secret:false,miss:false,age:0});
const spots=[at,{x:4.66,z:-3.27},{x:4.73,z:-2.49},{x:5.02,z:-3.75}];
// Pick up the supplies at the fridge or by the pantry. The owner of
// the hero walks, other screens animate the same parcel at the muzzle.
const pantry=[{x:3.59,z:-1.99},{x:3.62,z:-2.12},{x:5.18,z:-1.62},{x:5.18,z:-1.32},{x:4.05,z:-1.23}];
const visit=[{x:4.44,z:-3.31},{x:4.45,z:-2.65},{x:4.12,z:-3.89},{x:4.14,z:-2.36}];
export function makePancakes({w,emit=()=>{},tell=()=>{},heroOf,taken=()=>false,random=Math.random}){
  const q=Object.assign(fresh(),{sid:0,rev:0,owner:'',joined:false,crew:{},cook:'',artist:'',plate:0,offset:0});
  const me=w.me,mine=()=>q.joined,host=()=>q.owner===me()&&mine();
  const art=cookbook({q,tell,w,host});
  let beat=0,seen=0,serial=1+floor(random()*990000),shout=0,aspect=1,sniff=false,special=0,flour=0;
  const retired=[],poses={},trips={},seats={};
  const team=()=>cooks.filter(h=>!!q.crew[h]);
  let buddy=false;
  const diners=()=>buddy?team().concat('dog'):team();
  const breakfast=makeBreakfast({q,cooks,w,team,diners,mine,host,change,emit,tell}),{meal}=breakfast;
  // A free Lili may pull up a stool. Never take control of a second player.
  function company(){
    const b=w.body('dog');
    const want=q.step===FEAST&&host()&&team().length===1&&me()!=='dog'&&b&&w.alone&&
      w.alone(b)&&!w.live('dog')&&!taken(b)&&!b.air&&!w.other(b);
    if(buddy&&!want)releaseBuddy();
    if(want)buddy=true
  }
  function releaseBuddy(){
    if(!buddy)return;
    buddy=false;forget('dog')
  }
  const next=h=>{const list=team();return list[(list.indexOf(h)+1)%list.length]||h};
  const helper=()=>next(q.cook);
  function add(h){if(h==='dog')releaseBuddy();q.crew[h]=w.time+.001}
  function forget(h){
    delete q.crew[h];const b=w.body(h);if(b&&poses[h]&&b.fun===poses[h])b.fun=null;
    if(b&&seats[h]&&(h===me()||h==='dog'&&w.alone&&w.alone(b))){b.y=b.floor=.018;b.v=0;b.air=false}
    delete poses[h];delete trips[h];delete seats[h]
  }
  function set(sid,owner){
    if(q.sid!==sid){
      if(q.sid&&sid){retired.push(q.sid);if(retired.length>12)retired.shift()}
      releaseBuddy();breakfast.reset();
      for(const h of team())forget(h);
      Object.assign(q,fresh(),{sid,owner,cook:owner,artist:'',rev:0,offset:0,plate:0});
      art.clear();seen=w.time;beat=0;sniff=false;special=flour=0
    }
    q.owner=owner;
    if(owner)add(owner);if(mine())add(me())
  }
  function sync(){
    if(!host())return;
    const mask=team().reduce((bits,h)=>bits|1<<idx(h),0);
    const flags=2560*mask+q.step+8*idx(q.cook)+32*(idx(q.artist)+1)+160*q.receiver+640*(+q.secret)+1280*(+q.miss);
    const counts=q.items.reduce((a,n,i)=>a+(n<<(i*2)),0);
    const seated=q.step===FEAST;
    const where=seated?breakfast.pack():round((q.plate+1)*100)+256*round((q.offset+1)*100);
    tell(1,q.sid,q.rev,flags,counts+256*q.amount+4096*q.term,where,min(99999,round(100*(seated?meal.t:q.age))),art.count());
    beat=w.time+(seated&&(meal.phase==='bite'||meal.phase==='gift')?.51:2.1)
  }
  function change(){q.rev++;sync()}
  function step(n){
    q.step=n;q.age=0;q.amount=0;
    if(n===MIX){q.artist=helper();sniff=false}
    if(n===TOSS){
      q.receiver=idx(helper());q.offset=(Math.floor(random()*3)-1)*.8;
      q.plate=q.receiver===idx(q.cook)?q.offset:0;
    }
    if(n===FEAST)q.receiver=idx(q.cook);
    emit('phase',{n});change()
  }
  function rebalance(h){
    if(q.cook===h)q.cook=q.owner;
    if(h&&q.artist===h)q.artist=helper();
    if(cooks[q.receiver]===h)q.receiver=idx(helper());
    if(q.step===MIX&&q.artist===q.cook&&!art.any())q.artist=helper();
    if(host())change()
  }
  function gone(h){
    if(!q.crew[h])return;
    forget(h);
    if(q.owner===h){
      q.owner=team()[0]||'';
      if(!q.owner){set(0,'');return}
      // After a split, a later election wins even on the former owner's
      // tablet. Simultaneous successors use the same seat order everywhere.
      q.term=min(242,q.term+1);seen=w.time;
    }
    rebalance(h)
  }
  function leave(){
    if(!mine())return;
    releaseBuddy();breakfast.cancelPending();tell(2,q.sid,0);sniff=false;special=0;q.joined=false;gone(me());emit('close')
  }
  function open(){
    if(mine())return;
    q.joined=true;
    if(!q.sid){serial=serial%999999+1;set(serial,me());change()}
    else{add(me());seen=w.time;tell(2,q.sid,1);art.request()}
    emit('open')
  }
  function hello(){tell(2,q.sid,1,art.count())}
  function greet(){if(mine()){if(host())sync();else hello()}}
  function* approach(k){
    const b=w.lead();if(!(yield* k.bring(b,at,2.35,.15)))return;
    yield* k.look(b,stove,.18);
    if(hypot(b.x-at.x,b.z-at.z)<.94)open()
  }
  // Not a clock race. After the batter is smooth the artist may take as long as needed.
  function apply(h,n,v){
    if(!host()||!q.crew[h]||!valid(v,250))return;
    const chef=h===q.cook;
    if(n===0&&q.step===0&&v<4&&q.items[v]<need[v]){
      q.items[v]++;if(v===2&&q.items[2]===2)flour=w.time+1.65;emit('add',{i:v});
      if(q.items.every((x,i)=>x===need[i]))step(MIX);else change()
    }else if(n===1&&q.step===MIX){
      q.amount=min(8,q.amount+1);emit('mix');
      if(q.amount===8)step(q.secret?POUR:SECRET);else change()
    }else if(n===2&&(q.step===MIX||q.step===SECRET)&&h===q.artist&&!q.secret){
      q.secret=true;if(q.step===SECRET)step(POUR);else change()
    }else if(n===3&&q.step===POUR&&chef){
      q.amount++;if(q.amount===4)step(FRY);else change()
    }else if(n===4&&q.step===FRY&&chef&&q.age>.28)step(TOSS);
    else if(n===5&&q.step===TOSS&&idx(h)===q.receiver&&v<=200){
      q.plate=(v-100)/100;change()
    }else if(n===6&&q.step===TOP&&chef){step(FEAST)}
    else if(n===8&&q.step===FEAST&&chef&&!breakfast.active()){
      const crew=team(),who=next(h);
      serial=serial%999999+1;set(serial,me());crew.forEach(add);q.cook=who;q.rev=1;
      tell(4,q.sid,idx(who),crew.reduce((a,x)=>a|(1<<idx(x)),0));sync()
    }
  }
  function act(n,v=0){
    if(!mine())return;
    if(n===7&&q.step===FEAST){breakfast.treat(v);return}
    if(host())apply(me(),n,v);else tell(3,q.sid,n,v,q.step)
  }
  function search(on){if(q.step===0)sniff=!!on}
  function fetch(i){
    if(!mine()||q.step||!valid(i,4)||trips[me()])return;
    sniff=false;trips[me()]={i,age:0,returning:false};tell(9,q.sid,i)
  }
  function joke(i){
    if(!mine()||shout>w.time)return;
    shout=w.time+.5;tell(5,q.sid,i);emit('joke',{i,h:me()})
  }
  function read(h,id,rev,flags,counts,where,clock,marks){
    if(![rev,flags,counts,where,clock,marks].every(x=>valid(x))||!rev||flags>=40960||counts%4096>2303)return;
    const mask=floor(flags/2560),term=floor(counts/4096);
    flags%=2560;counts%=4096;
    if(!(mask&(1<<idx(h)))||term>242)return;
    const items=need.map((n,i)=>counts>>(2*i)&3),n=flags&7;
    if(items.some((v,i)=>v>need[i]))return;
    const serving=n===FEAST&&readBreakfast(where);
    if(n===FEAST?!serving:where%256>200||floor(where/256)>200)return;
    if(q.sid!==id){
      // A collision on entering the kitchen: the older recipe wins, then seat order.
      if(q.sid&&q.owner!==h&&w.live(q.owner)&&(q.rev>rev||q.rev===rev&&idx(q.owner)<idx(h)))return;
      const joined=mine(),list=team(),same=q.owner===h;
      set(id,h);
      if(same)list.forEach(add);
      if(joined)tell(2,id,1)
    }
    if(term<q.term)return;
    if(h!==q.owner||term>q.term){
      if(term===q.term&&idx(h)>idx(q.owner))return;
      q.owner=h;q.term=term;q.rev=0;
      if(mine())hello()
    }
    if(rev<q.rev)return;
    // An arrival can be missed by someone who is still just walking around.
    // Include the whole group so they know which friend takes over the pan.
    for(const guest of cooks)if(guest!==me()){
      if(mask&(1<<idx(guest))){if(w.live(guest))add(guest)}
      else if(n===FEAST&&rev>q.rev&&q.crew[guest])forget(guest)
    }
    add(h);seen=w.time;
    const before=q.step,old=q.items,oldAmount=q.amount;
    if(n===FEAST)breakfast.unpack(serving,clock/100);
    if(rev!==q.rev){
      Object.assign(q,{rev,items,step:n,cook:cooks[flags>>3&3],artist:cooks[floor(flags/32)%5-1]||'',
        receiver:floor(flags/160)%4,secret:floor(flags/640)%2===1,miss:flags>=1280,
        amount:floor(counts/256),plate:n===FEAST?0:where%256/100-1,offset:n===FEAST?0:floor(where/256)/100-1});
      q.age=n===FEAST?(before===n?q.age:0):n===before?max(q.age,clock/100):clock/100;
      if(before===0&&items[2]===2&&old[2]!==2)flour=w.time+1.65;
      if(before===0)items.forEach((v,i)=>{if(v>old[i])emit('add',{i})});
      if(n!==before){sniff=false;emit('phase',{n})}
      else if(n===MIX&&q.amount!==oldAmount)emit('mix')
    }
    art.check(marks)
  }
  function hear(h,n,id,...v){
    if(!id||!valid(id)||!w.live(h)||h===me()||!cooks.includes(h)||retired.includes(id))return;
    if(n===1){read(h,id,...v);return}
    if(n===4&&h===q.owner&&valid(v[0],3)&&valid(v[1],15)){
      set(id,h);q.cook=cooks[v[0]];cooks.forEach((a,i)=>{if((a!==me()||mine())&&v[1]&(1<<i))add(a)});return
    }
    if(id!==q.sid)return;
    if(n===2){
      if(v[0]===0)gone(h);
      else if(v[0]===1){const fresh=!q.crew[h];add(h);if(fresh)rebalance('');if(host()&&v[1]!==art.count())art.check(v[1])}
    }else if(n===3&&v[2]===q.step)apply(h,v[0],v[1]);
    else if(n===5&&q.crew[h]&&valid(v[0],4))emit('joke',{i:v[0],h});
    else if(n===9&&q.crew[h]&&valid(v[0],4)&&q.step===0)trips[h]={i:v[0],returning:false,age:0};
    else if(n===10&&trips[h])trips[h].returning=true;
    else if(n===11)delete trips[h];
    else if(n===12&&q.step===FEAST)breakfast.answer(h,v[0],v[1]);
    else if(n>=6)art.hear(h,n,...v)
  }
  function tick(dt){
    if(!q.sid)return;
    q.age+=dt;
    if(!host()&&w.time-seen>9){gone(q.owner);if(!q.sid)return}
    if(q.step===FEAST){company();breakfast.tick(dt)}
    for(const h of diners()){
      const b=w.body(h);
      if(!b||h!==me()&&h!==q.owner&&w.time-q.crew[h]>9){gone(h);continue}
      const i=h===q.cook?0:1+diners().filter(k=>k!==q.cook).indexOf(h);
      const p=(q.step===FEAST?visit:spots)[i]||at,job=trips[h];
      if(job){
        job.age+=dt;
        if(q.step||job.age>7)delete trips[h];
        else if(h===me()){
          const dest=job.returning?p:pantry[job.i];
          if(w.kit.go(b,dest,2.6,dt,.095)||job.age>(job.returning?6.5:3)){
            if(!job.returning){job.returning=true;tell(10,q.sid)}
            else{
              delete trips[h];tell(11,q.sid);joke(job.i);
              if(job.i<4)act(0,job.i);else special=w.time+1.2
            }
          }
          continue
        }
      }
      if(h===me()||buddy&&h==='dog'){
        const aim=q.step>=TOSS?table:stove;
        if(q.step!==FEAST&&seats[h]){b.y=b.floor=.018;delete seats[h]}
        if(hypot(b.x-p.x,b.z-p.z)>.1)w.kit.go(b,p,2.3,dt,.08);else w.kit.rest(b,dt);
        w.kit.face(b,aim,dt,6);
        if(h!=='girl'&&q.step===FEAST&&hypot(b.x-p.x,b.z-p.z)<.19){
          const k=seats[h]=min(1,(seats[h]||0)+dt*2.35);
          b.y=b.floor=.018+.664*k+.187*sin(Math.PI*k);b.air=false;b.v=0
        }
      }
      const f=poses[h]||(poses[h]=Object.assign({},plain,{k:1}));
      f.hz=.11*sin(w.time*2);f.hx=q.step===FEAST?.16+.09*sin(w.time*3):-.16;
      f.dust=h==='dog'&&flour>w.time&&!q.step;
      f.shut=f.dust&&flour-w.time>.86&&flour-w.time<1.18?1:0;
      if(f.dust){f.hz=.32*sin(w.time*14);f.hx=-.39+f.shut*.53}
      f.wag=1;f.mouth=.4;f.sit=h!=='girl'&&q.step===FEAST?1:0;
      const happy=q.step===FEAST&&idx(h)===q.receiver;
      f.laugh=happy?.9:0;f.wide=happy?.4:0;
      if(h==='girl'){
        f.right=f.left=q.step===FEAST?.94:.65;f.rx=-.17;f.lx=.17;f.ry=.84+(happy?.1*sin(w.time*5):0);f.ly=.82;f.rz=.32;f.lz=.29
      }
      if(q.step===FEAST)breakfastPose(f,h,meal,w.time);
      b.fun=f
    }
    if(!mine())return;
    if(w.time>beat){if(host())sync();else{hello();beat=w.time+2}}
    art.tick();
    if(host()&&q.step===TOSS&&q.age>1.7){
      q.miss=q.receiver!==idx(q.cook)&&Math.abs(q.offset-q.plate)>.57;step(TOP)
    }
  }
  function angle(){return mine()&&me()===q.artist&&!q.secret&&(q.step===SECRET||q.step===MIX&&q.artist!==q.cook)}
  function view(){
    if(!mine())return null;
    const s=q.step,secret=angle(),f=aspect<1?1/aspect:1;
    if(!s&&q.crew.dog&&flour>w.time){
      const b=w.body('dog');if(b)return {x:5.48,y:1.20,z:-3.59,tx:b.x,ty:.43,tz:b.z,fov:min(92,54*f),follow:9}
    }
    if(!s&&(sniff||trips[me()]||special>w.time)){
      const b=w.lead();return {x:4.39,y:2.26,z:-4.15,tx:b.x,ty:.48,tz:b.z+.15,fov:min(81,56*f),time:.48}
    }
    if(s===FEAST){
      const count=diners().length,wide=count>=3;
      const bite=meal.phase==='bite'||meal.phase==='gift';
      const lean=bite?sin(Math.PI*min(1,meal.t/biteDuration))**2:0;
      if(wide){
        return {x:2.83,y:1.53+.09*min(1,f-1),z:-3.12,tx:4.13,ty:1.05,tz:-3.12,
          fov:min(114,75*Math.pow(f,.6)),time:.55,follow:8}
      }
      return {x:3.02+.09*lean,y:1.53-.12*lean,z:-3.47+.09*lean,
        tx:4.13,ty:1.05+.12*lean,tz:-3.06,
        fov:min(105,(57-6*lean)*Math.pow(f,.7)),time:.55,follow:8}
    }
    if(s===TOP&&q.miss&&q.age<1.12){
      const b=w.body(cooks[q.receiver]);if(b)return {x:b.x-.7,y:1.23,z:b.z+.57,tx:b.x,ty:cooks[q.receiver]==='girl'?1.2:.49,tz:b.z,fov:61,cut:true}
    }
    const land=s===TOP||s===TOSS&&(me()!==q.cook||q.age>.68);
    const p=land?table:s===0||s===MIX&&!secret?bowl:stove;
    const up=land?.59:.50,far=land?.22:.16,draw=s===TOP||secret;
    return {x:p.x-(draw?.035:far),y:p.y+up*(draw?1:1.13),z:p.z,tx:p.x,ty:p.y+(land?.04:.07),tz:p.z,
      fov:Math.min(96,(land?50:48)*Math.pow(f,.78)),time:.64,follow:s===TOSS?13:7,cut:s===TOSS&&land}
  }
  const offer={id:'pancakes-start',icon:'pancakes',at,range:.87,bias:-.16,look:stove,scene:approach,soft:true};
  return {q,art,team,diners,meal,wish:breakfast.wish,target:breakfast.target,
    dine(){if(q.step===FEAST)breakfast.dine()},choose:breakfast.choose,search,fetch,trips,seats,mine,host,angle,act,joke,leave,view,open,hear,tick,greet,gone,helper,
    resize(a){aspect=a},
    menu(){return [{id:'pancakes',title:q.sid?'Помочь с блинами':'Лови блин!',icon:offer.icon,mates:team().map(hero=>({hero})),go:()=>w.play(approach,{soft:true,name:offer.id})}]},
    offers(){offer.label=q.sid?'Помочь!':'Блинчики!';return [offer]},
    has:b=>!!q.crew[heroOf(b)]||buddy&&heroOf(b)==='dog',busy:mine,nameless:b=>!!q.crew[heroOf(b)],
    release:leave,jump(){if(!mine())return false;leave();return true},tap:mine}
}
