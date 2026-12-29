// The blanket fort on the living room rug. At most one player per hero.
// The two clasps and the five lamps belong to everybody. Inside, every player
// keeps their own toy, torch and blanket. A change of room does not pack it up.
import {plain} from '../yard/antics.js';
import {turn,clamp} from '../navigation.js';

export const denMedals=[
  {id:'den-roof',name:'Наш домик',hint:'Натяни оба угла пледа на стулья!',icon:'den-fort'},
  {id:'den-stars',name:'Светлячки',hint:'Зажги все огоньки в домике!',icon:'den-star'}
];
export const heroes=['girl','dog','cat','red'];
const {sin,cos,min,max,exp,hypot,PI,abs}=Math,idx=h=>heroes.indexOf(h),valid=(n,limit)=>Number.isInteger(n)&&n>=0&&n<=limit;
const mix=(a,b,k)=>a+(b-a)*k,soft=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
// In the frame of the fort the chairs are on the left and right of the sofa.
export const origin={x:.44,z:-2.89};
export const place=(u,y,v)=>({x:origin.x-v,y,z:origin.z+u});
export const door=place(0,.018,1.38);
export const corner=(i,k)=>(place((i?1:-1)*mix(.36,1.01,k),mix(.22,1.13,k),mix(1.01,.84,k)));
export const lamps=[-.72,-.37,0,.37,.72].map(u=>({u,y:1.055+.14*u*u,v:.38}));
const choose=['den-dog','den-cat','den-tap'],words=['Гав!','Мяу!','Тук-тук!'];
const fresh=epoch=>({epoch,pins:0,secret:0,round:0,lights:0});
const color=['#ffd197','#ffbada','#b7e6ff'];
const pad=(id,label,k,lit=false)=>({id,icon:id,label,color:color[k],lit});
const close=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const bits=n=>n&3;
export function makeDen({w,heroOf,taken=()=>false,emit=()=>{},tell=()=>{}}){
  const s=Object.assign(fresh(0),{aspect:4/3,age:0,pulls:[0,0],clock:0,wait:0,done:10,star:{u:0,y:.8,v:.62},open:0});
  const guests={},me=w.me,mine=()=>guests[me()],inside=q=>q&&q.mode>=2;
  let now=0,again=0,drag=null,seq=0,last={},away=0,beamAt=0,flash=0,repeat=0;
  function friend(h,mode){
    const q=guests[h]||{h,age:0,t:0,doze:0,move:0,cloth:0,side:-1,toy:0,ray:0,u:0,y:.7,held:-1,pop:0,bend:0,reach:0,f:Object.assign({},plain)};
    if(q.mode===1&&mode!==1)q.t=0;
    q.mode=mode;q.age=0;guests[h]=q;return q
  }
  function remove(h){
    const q=guests[h];if(!q)return;
    const b=w.body(h);
    if(b&&b.fun===q.f)b.fun=null;
    delete guests[h];
    if(h===me()){
      drag=null;away=.8;
      if(b&&!w.away(b)){
        b.x=door.x;b.z=door.z+(empty()?0:[.93,-.95,.86,-.86][idx(h)]);b.y=b.floor=.018;b.speed=0;b.heading=-PI/2;
        b.air=false;b.windup=0;b.v=0
      }
    }
  }
  function leave(){if(!mine())return false;remove(me());repeat=now+8;report();return true}
  function empty(){return !heroes.some(h=>!!guests[h])}
  function reset(epoch){
    for(const h of heroes)remove(h);
    Object.assign(s,fresh(epoch));s.wait=0;s.done=10;s.open=s.pulls[0]=s.pulls[1]=0;
    drag=null;last={}
  }
  function fold(){if(!empty())return;reset(s.epoch+1);repeat=now+8;report();emit('fold',door)}
  function first(){return heroes.find(h=>inside(guests[h]))}
  // One repeatable snapshot under the eight-number limit. OR the clasps, take
  // the lower sound if two children chose at once, and max the lamp number
  // within a round. Thus a simultaneous catch never buys two lamps.
  function report(){
    const q=mine();again=now+2.4;seq=(seq+1)%999999;
    tell(1,s.epoch,seq,s.pins+4*s.secret,s.round,s.lights,q?q.mode+4*q.toy:0,s.clock%60)
  }
  function move(q){
    // Coordinates on the cloth, never those of one particular screen.
    tell(2,s.epoch,q.side,q.cloth,q.u,q.y,q.ray,q.held)
  }
  function pins(v,local){
    const added=v&~s.pins;if(!added)return;
    s.pins|=v;
    for(let i=0;i<2;i++)if(added&(1<<i))emit('clip',corner(i,1));
    if(s.pins===3){
      drag=null;emit('roof',door);
      if(local||mine())emit('medal',{id:'den-roof'})
    }
  }
  function lampsOn(round,count){
    if(round<s.round||round===s.round&&count<=s.lights)return;
    const plus=round===s.round&&count===s.lights+1;
    s.round=round;s.lights=count;s.wait=plus?.72:0;s.done=count===5?0:10;
    if(plus){
      const a=lamps[count-1];emit('light',place(a.u,a.y,a.v));
      if(count===5&&inside(mine()))emit('medal',{id:'den-stars'})
    }
  }
  function hear(h,n,epoch,...a){
    if(h===me()||idx(h)<0||!w.here(h)||!w.live(h)||!valid(epoch,999999))return;
    if(epoch<s.epoch){if(n===1&&now>=again)report();return}
    if(n===1){
      const [v,roof,round,count,r,clock]=a;
      if(!valid(v,999998)||!valid(roof,15)||roof>3&&bits(roof)!==3||!valid(round,999999)||!valid(count,5)||!valid(r,15)||!Number.isFinite(clock)||clock<0||clock>60)return;
      if((count||round||bits(r)>1)&&roof<4||r&&bits(r)===0)return;
      if(epoch>s.epoch){
        // A late arrival may already be standing at an empty rug when
        // the first greeting describing the newer fort reaches him.
        const waiting=mine()&&mine().mode===1&&!s.pins;
        reset(epoch);if(waiting)arrive()
      }
      if(last[h]!==undefined&&((v-last[h]+999999)%999999)>500000)return;
      last[h]=v;
      pins(bits(roof),false);
      const key=roof>>2;if(key)s.secret=s.secret?min(s.secret,key):key;
      lampsOn(round,count);
      if(bits(r)){
        const q=friend(h,bits(r));q.toy=r>>2;
        if(first()===h&&abs(clock-s.clock)>.35)s.clock=clock
      }else remove(h)
      // A guest may have missed every repeat after I left. Correct only the
      // shared state, at most once per reporting interval, even from outside.
      if(now>=again&&(roof!==s.pins+4*s.secret||round!==s.round||count!==s.lights))report()
    }else if(epoch===s.epoch&&n===2){
      const q=guests[h],[side,k,u,y,ray,held]=a;
      if(!q||!valid(side+1,2)||![k,u,y,ray].every(Number.isFinite))return;
      q.side=side;q.held=valid(held,4)?held:-1;q.cloth=clamp(k,0,1);q.move=.6;q.ray=clamp(ray,0,2);q.u=clamp(u,-.93,.93);q.y=clamp(y,.2,1.08)
    }else if(epoch===s.epoch&&n===3&&guests[h]&&valid(a[0],2))sound(h,a[0])
  }
  function sound(h,i){
    const q=guests[h];q.pop=.52;
    emit('password',Object.assign(place(0,.77,.6),{i,h}))
  }
  function knock(i){
    const q=mine();if(!q||inside(q)||s.pins!==3||q.pop>.4)return;
    sound(me(),i);tell(3,s.epoch,i);
    if(!s.secret)s.secret=i+1;
    if(s.secret!==i+1){q.bend=.56;return}
    q.mode=2;q.t=0;report();emit('enter',door)
  }
  function pin(i){
    if(!mine()||s.pins&(1<<i))return;
    pins(1<<i,true);mine().reach=.54;report()
  }
  function action(i){
    const q=mine();if(!q||i<0||i>2)return;
    if(s.pins!==3){if(i<2)pin(i);return}
    if(!inside(q)){knock(i);return}
    if(i===2){
      q.mode=q.mode===3?2:3;q.ray=0;emit(q.mode===3?'sleep':'wake',door)
    }else if(i===0){
      q.toy=(q.toy+1)%4;q.pop=.48;emit('toy',door)
    }else{
      q.mode=2;
      if(s.lights===5)lampsOn(s.round+1,0);
      q.u=s.star.u;q.y=s.star.y;q.ray=2;q.held=s.lights;move(q);emit('shine',door)
    }
    report()
  }
  function pads(){
    const q=mine();if(!q)return null;
    if(s.pins!==3)return {list:[0,1].map(i=>pad(i?'den-right':'den-left',i?'Натянуть справа':'Натянуть слева',i,!!(s.pins&(1<<i)))),down:action};
    if(!inside(q))return {list:choose.map((id,i)=>pad(id,words[i],i,i+1===s.secret)),down:action};
    return {list:[pad('den-bunny','Сменить игрушку',1,!!q.toy),s.lights===5?pad('den-again','Ещё светлячков!',0):pad('den-torch','Посветить',0,q.ray>0),q.mode===3?pad('den-sun','Проснуться',2,true):pad('den-night','Укрыться пледом',2)],down:action}
  }
  // Clamp to the two chairs. Even a short pull works. A tap on a clasp
  // does the same thing as dragging a corner of the blanket there.
  function finger(phase,p){
    const q=mine();if(!q)return false;
    if(phase===0){
      drag=null;
      if(s.pins!==3){
        const i=s.pins===1?1:s.pins===2?0:p.x>p.at(place(0,.6,.85)).x?1:0;
        const a=p.at(corner(i,0)),b=p.at(corner(i,1));
        drag={i,a,b};
        q.side=i
      }else if(q.mode===2)drag={i:-1}
    }
    if(!drag)return true;
    const {i,a,b}=drag;
    if(i>=0){
      const dx=b.x-a.x,dy=b.y-a.y;
      q.cloth=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/max(1,dx*dx+dy*dy),0,1);
      if(q.cloth>.65||phase===2&&(q.cloth>.36||hypot(p.x-b.x,p.y-b.y)<65)){
        q.side=-1;q.cloth=0;drag=null;pin(i)
      }
    }else if(q.mode===2){
      const a=p.at(place(-1,.72,.62)),b=p.at(place(1,.72,.62)),c=p.at(place(0,.22,.62)),d=p.at(place(0,1.22,.62));
      q.u=clamp(-1+2*(p.x-a.x)/max(1,b.x-a.x),-.93,.93);
      q.y=clamp(.22+(c.y-p.y)/max(1,c.y-d.y),.2,1.08);q.ray=1.5;q.held=-1;
      const star=s.star,l=p.at(place(star.u,star.y,star.v)),r=clamp((b.x-a.x)*.13,50,88);
      if(!drag.done&&s.lights<5&&s.wait<=0&&hypot(l.x-p.x,l.y-p.y)<r){
        drag.done=true;lampsOn(s.round,s.lights+1);q.reach=.5;report()
      }
    }
    if(phase===2){drag=null;q.side=-1;q.cloth=0}
    if(now>=beamAt||phase===2){beamAt=now+.14;move(q)}
    return true
  }
  function arrive(){
    if(mine())return;
    const q=friend(me(),1);q.t=0;s.age=0;report()
  }
  function* go(k){
    const b=w.lead();
    if(!(yield* k.bring(b,door,2.3,.1))&&close(b,door)>.68)return;
    yield* k.look(b,origin,.2);arrive()
  }
  const start=()=>w.play(go,{soft:true,name:'den'});
  function tick(dt,push){
    now+=dt;away-=dt;
    const my=mine();
    if(my&&push>.43){flash+=dt;if(flash>.34){flash=0;leave();return}}else flash=0;
    if(my)s.age+=dt;
    s.wait=max(0,s.wait-dt);s.done+=dt;
    const all=heroes.filter(h=>guests[h]);
    if(now>=again&&(my||repeat>now))report();
    if(!all.length&&!s.pins)return;
    s.clock=(s.clock+dt)%60;
    const insideList=all.filter(h=>inside(guests[h])),outside=all.filter(h=>!inside(guests[h]));
    const angle=s.clock*PI/30,star=s.star;
    star.u=.59*sin(8*angle+s.lights*2)+.115*cos(13*angle);
    star.y=.877+.085*sin(12*angle+1)+.055*sin(angle*19);
    // A beam directed at the firefly makes it wait so the other hand can catch it.
    for(const h of insideList){
      const q=guests[h];
      if(q.ray>0&&(q.held===s.lights||hypot(q.u-star.u,q.y-star.y)<.25)){
        star.u=mix(star.u,q.u,min(1,q.ray));star.y=mix(star.y,q.y,min(1,q.ray));break
      }
    }
    for(let i=0;i<2;i++){
      let k=s.pins&(1<<i)?1:0;
      for(const h of outside){const q=guests[h];if(q.side===i)k=max(k,q.cloth)}
      s.pulls[i]+=(k-s.pulls[i])*(1-exp(-dt*10))
    }
    s.open+=((s.pins===3?1:0)-s.open)*(1-exp(-dt*4));
    for(const h of all){
      const b=w.body(h),q=guests[h],active=h===me();
      if(!b||!w.here(h)||!active&&((q.age+=dt)>11||!w.live(h)||taken(b))){remove(h);continue}
      q.t+=dt;q.pop=max(0,q.pop-dt);q.move-=dt;q.reach=max(0,q.reach-dt);q.ray=max(0,q.ray-dt);q.bend=max(0,q.bend-dt);
      if(!active&&q.move<0)q.side=-1;
      q.doze+=((q.mode===3?1:0)-q.doze)*(1-exp(-dt*3));
      const within=inside(q),row=within?insideList:outside,n=row.length,a=row.indexOf(h)-(n-1)*.5;
      const u=!within&&insideList.length&&n===1?.82:a*min(.68,1.59/max(n-1,1)),v=within?(h==='girl'?-.37:-.04)+.08*abs(a):1.18;
      const dest=place(u,.018+(within?.064:0),v),ease=1-exp(-dt*6);
      const heading=within?-PI/2-u*.42:PI/2+u*.18;
      if(active&&!w.away(b)){
        b.x=mix(b.x,dest.x,ease);b.z=mix(b.z,dest.z,ease);b.y=b.floor=dest.y;
        b.heading+=turn(b.heading,heading)*ease;b.speed=clamp(close(dest,b)*1.5,0,.82);b.air=false;b.windup=0
      }
      const f=q.f,nap=q.doze,girl=h==='girl',sit=within?soft(q.t*2.1):1;
      Object.assign(f,plain);f.k=1;f.hx=.05*sin(q.t*2)+nap*.4-q.pop*.43;f.hy=.25*sin(q.t*1.8)+star.u*.16;
      f.hz=.12*sin(q.t*1.25)+nap*.27;f.shut=nap;f.squash=nap*.23;f.wag=1-nap;
      f.mouth=q.pop;f.tongue=.23*(1-nap);f.wide=q.reach;f.laugh=q.pop;
      if(girl){
        if(within){f.hip=sit;f.hipy=.17;f.feet=sit;f.ux=-.13;f.vx=.13;f.uy=f.vy=.06;f.uz=f.vz=.515;f.toe=-.32;f.bend=.09+.20*nap}
        f.right=f.left=1;f.rx=q.toy?-.098:-.16;f.lx=-f.rx;f.ry=f.ly=(within?(q.toy?.34:.28):.67)+q.reach*.35;f.rz=f.lz=.23;f.grip=.4
      }else{
        f.sit=sit;f.paw=(q.side>=0?.74:q.reach);f.py=.36;f.pz=.33;f.px=-.09;f.droop=nap
      }
      b.fun=f
    }
  }
  function lens(){
    const q=mine();if(!q)return null;
    const inDen=inside(q),aspect=clamp(s.aspect,.4,3);
    const z=inDen?2.16:2.92,y=inDen?.82:1.71,aim=inDen?.72:.78;
    const fov=max(inDen?48:52,360/PI*Math.atan((inDen?.605:.714)/aspect));
    const a=place(0,y,z);
    return {x:a.x,y:a.y,z:a.z,tx:origin.x,ty:aim,tz:origin.z,fov,follow:4,time:.62}
  }
  return {s,guests,mine,
    menu:()=>[{id:'den',title:'Наш домик',icon:'den-fort',mates:heroes.filter(h=>guests[h]).map(hero=>({hero})),go:start}],
    offers:()=>away>0?[]:[{id:'den',at:door,look:origin,range:1.08,bias:-.15,label:s.pins===3?'В домик!':'Наш домик',icon:'den-fort',soft:true,scene:go}],
    things:()=>s.pins?[Object.assign(place(0,.87,.89),{r:68,tap:start})]:[],
    extras:b=>s.pins&&empty()&&close(b,door)<.95?[{id:'den-fold',label:'Сложить плед',icon:'den-fold',tap:fold}]:[],
    has:b=>!!guests[heroOf(b)],nameless:b=>!!guests[heroOf(b)],busy:()=>!!mine(),full:()=>!!mine(),
    prompt:()=>mine()?{id:'den-out',label:'Выйти',icon:'den-out',at:door,tap:leave}:null,
    finger,tap:()=>!!mine(),pads,jump:leave,release:leave,view:lens,tick,
    gone:h=>{remove(h);delete last[h]},
    // The first greeting can get lost even though the fort is now empty.
    greet:()=>{if(mine()||s.pins||s.epoch){repeat=now+6;report()}},hear
  }
}
