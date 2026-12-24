import {Vector3} from 'three';
import {clamp} from './navigation.js';
import {rinseTime} from './wash-timing.js';

// The two players own their own participation. Only Lili can bring the dog
// into the tub. Clean paws are a union, so simultaneous taps survive Wi-Fi lag.
const $=id=>document.getElementById(id);
const order=[2,3,0,1],duration=2.88;
const near=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)<.09;
const mat=[{x:2.71,z:2.83},{x:2.24,z:2.91}];
// Where the girl stands, at the head of Lili: the lens is her eyes then. See home-mud.js.
export const tub={x:2.20,z:2.92};
const pump={x:1.735,y:.694,z:3.819};
const active=a=>a&&a[2]>0&&a[2]<4;
function show(el,on){if(el.hidden===on)el.hidden=!on}

export function makeWash(s,{world,go,stop,send,sound,announce,practice,prepare,underFinger}){
  const panel=$('wash-panel'),join=$('wash-join'),dry=$('wash-dry');
  panel.style.setProperty('--rinse-duration',rinseTime+'s');
  const buttons=order.map(i=>$('wash-paw-'+i));
  const fx={focus:false,paw:-1,rinse:0,dry:0,mask:0,tips:[]};
  const ray=new Vector3(),screen=new Vector3(),canvas=world.renderer.domElement;
  let soap=0,soapAge=8,remoteSoap=8;
  let handle=null,aim=null,remoteAim=null,remoteAge=0;
  function release(){handle=aim=null}
  let mine=null,peer=null,enabled=false,auto=false,oldId=0,known=0,queue=0;
  const cat=()=>s.mode==='chase'&&s.role==='cat';
  const helper=()=>cat()&&!practice();
  const kid=()=>!!s.house&&s.house.hero==='girl',place=()=>kid()?tub:mat[+cat()];
  // What the girl sees of a live cat who helps too: he stands on his mat, so he sits on the rim.
  const onRim=h=>s.house.crew.here(h)&&s.house.body(h).speed<.05&&Math.hypot(s.house.body(h).x-mat[1].x,s.house.body(h).z-mat[1].z)<.2;
  const waitingCat=()=>helper()&&mine?.[2]===2&&(!active(peer)||peer[2]<2);
  function close(){
    if(!active(mine))return;
    release();mine[2]=4;mine[3]=0;
    send()
  }
  function cancel(){
    if(!auto&&(mine?.[2]===1||waitingCat()))close()
  }
  function path(){
    auto=true;go({...place(),stance:true});auto=false
  }
  function start(){
    if(!enabled)return;
    if(waitingCat()){close();announce('');return}
    if(active(mine))return;
    sound.unlock();sound.play('tap');prepare();
    const accept=active(peer)&&(helper()||peer[0]!==mine?.[0]);
    const id=accept?peer[0]:2*(1+Math.floor(Math.max(mine?.[0]||0,peer?.[0]||0)/2))+(cat()?0:1);
    mine=[id,accept?peer[1]:0,1,0];
    soapAge=8;
    path();send();
    announce(helper()&&!active(peer)?'Зову Лили в ванную!':'Бегу в ванную!',1.5)
  }
  function pack(m){
    if(m.c!==1||!mine)return;
    m.wash=mine.slice();
    // Coordinates in centimetres on the floor of this bath. No screen size
    // or pointer events are sent. The normal movement pulse carries the aim.
    if(aim&&mine[2]===2)m.jet=aim;
    if(soap&&soapAge<6&&mine[2]===2)m.soap=[soap,Math.round(soapAge*1000)]
  }
  function receive(m,restore){
    if(!m.c||s.mode==='watch')return;
    if(!m.wash){
      // A new tab may take a seat with no last activity to restore.
      if(!restore&&peer){peer=null;if(helper()&&active(mine))close()}
      return
    }
    const v=m.wash;nurse=puss=false;
    if(!restore){remoteAim=m.jet||null;remoteAge=0;remoteSoap=m.soap?m.soap[1]/1000:8}
    if(restore){
      mine=v.slice();
      if(m.soap){soap=m.soap[0];soapAge=m.soap[1]*.001}
      if(mine[2]===1)path();
      return
    }
    if(peer&&v[0]<peer[0])return;
    peer=v.slice();
    if(!active(mine))return;
    if(mine[0]!==v[0]){
      // When both choose the game at the same time, follow the dog.
      if(!helper()||!active(v)||v[0]<mine[0])return;
      mine=[v[0],0,mine[2],0]
    }
    if(!active(v)){if(helper())close();return}
    mine[1]|=v[1];
    if(v[2]===3&&mine[2]>=2){
      mine[2]=3;mine[3]=Math.max(mine[3],v[3])
    }
  }
  // A third one at the tub: his taps are added to mine. Without another partner (`alone`) he is the
  // other half of the pair, as Winter would be. If it is the girl, nobody sits on the rim.
  let nurse=false,puss=false;
  function help(m,alone,from){
    if(alone){receive(m,false);nurse=from==='girl';puss=!nurse;return}
    const v=m.wash;if(!v||!active(mine)||v[0]!==mine[0]||v[2]<2)return;
    mine[1]|=v[1];if(v[2]===3&&mine[2]===2&&mine[1]===15)mine[2]=3
  }
  function reset(){
    release();remoteAim=null;soap=0;soapAge=8;
    mine=peer=null;known=queue=oldId=0;enabled=nurse=puss=false;
    panel.hidden=join.hidden=true;s.wash=null;fx.focus=false;
    $('hud').classList.remove('washing')
  }
  // Whoever helped her has gone: she goes on alone.
  function part(){remoteAim=peer=null;remoteSoap=8;nurse=puss=false}
  function rinse(i){
    if(!enabled||!fx.focus||mine?.[2]!==2||mine[1]&(1<<i))return;
    sound.unlock();mine[1]|=1<<i;send()
  }
  function finish(){
    if(!enabled||!fx.focus||mine?.[2]!==2||mine[1]!==15||fx.paw!==-1||queue)return;
    sound.unlock();release();mine[2]=3;send()
  }
  function aimAt(x,y){
    const w=canvas.clientWidth,h=canvas.clientHeight,camera=world.camera;
    ray.set(x*2/w-1,1-y*2/h,.5).unproject(camera).sub(camera.position);
    if(ray.y>=-.00001)return;
    ray.multiplyScalar((.265-camera.position.y)/ray.y).add(camera.position);
    aim=[Math.round(clamp(ray.x,2.072,2.955)*100),Math.round(clamp(ray.z,3.416,3.76)*100)];
    // The front and back feet can overlap on a narrow screen. Pick the
    // nearest one, leaving a generous hit area for a small finger.
    let best=-1,dist=clamp(h*.066,38,62);
    for(const i of order){
      if(mine[1]&(1<<i)||!fx.tips[i])continue;
      screen.copy(fx.tips[i]).project(camera);
      const d=Math.hypot(x-(screen.x+1)*w*.5,y-(1-screen.y)*h*.5);
      if(d<dist){best=i;dist=d}
    }
    if(best>=0)rinse(best)
  }
  function pointer(type,id,x,y){
    if(!fx.focus||!enabled||mine?.[2]!==2){release();return}
    if(type===0){
      if(handle!==null)return;
      if(underFinger(x,y,pump,clamp(canvas.clientHeight*.071,31,66))){
        if(soapAge>.64){
          sound.unlock();soap++;soapAge=0;release();send()
        }
        return
      }
      if(mine[1]===15){
        if(fx.paw===-1&&!queue&&underFinger(x,y,{x:2.48,y:.57,z:3.57},canvas.clientHeight*.35))finish();
        return
      }
      sound.unlock();handle=id;
    }
    if(handle!==id)return;
    if(type===2){release();return}
    aimAt(x,y)
  }
  function tap(x,y){
    if(!s.wash?.focus)return false;
    pointer(0,-2,x,y);release();return true
  }
  // A single swipe also works on iPads predating PointerEvent.
  // Enqueue each crossed button once. Lili still offers one paw at a time.
  const feet=$('wash-feet');
  let sweep=null;
  function sweepTo(x,y,begin=false){
    if(begin)sweep={x,y};
    if(!sweep||!enabled||!fx.focus||feet.hidden)return;
    const start=sweep.x;
    for(let n=0;n<4;n++){
      const j=start<=x?n:3-n,r=buttons[j].getBoundingClientRect();
      if(y>=r.top-6&&y<=r.bottom+6&&Math.min(x,start)<=r.right&&Math.max(x,start)>=r.left)rinse(order[j])
    }
    sweep.x=x
  }
  if(window.PointerEvent){
    feet.onpointerdown=e=>{feet.setPointerCapture(e.pointerId);sweepTo(e.clientX,e.clientY,true)};
    feet.onpointermove=e=>{if(e.buttons)sweepTo(e.clientX,e.clientY)};
    feet.onlostpointercapture=()=>{sweep=null}
  }else{
    feet.ontouchstart=e=>sweepTo(e.touches[0].clientX,e.touches[0].clientY,true);
    feet.ontouchmove=e=>sweepTo(e.touches[0].clientX,e.touches[0].clientY);
    feet.ontouchend=feet.ontouchcancel=()=>{sweep=null}
  }
  buttons.forEach((b,j)=>b.onclick=()=>rinse(order[j]));
  dry.onclick=finish;join.onclick=start;
  $('wash-stop').onclick=()=>{if(enabled){close();announce('')}};
  function controls(mask,watch){
    const shaking=fx.dry>0,ready=mask===15&&fx.paw===-1&&!queue;
    const phase=shaking?'shake':ready?'dry':'wash';
    if(panel.dataset.mask!=mask)panel.dataset.mask=String(mask);
    if(panel.dataset.phase!==phase)panel.dataset.phase=phase;
    const title=shaking?(fx.dry<.83?'Вытираем лапки…':fx.dry<2.07?'Ой, брызги!':'Чистюля!'):
      ready?'Теперь полотенце!':'Лапки Лили';
    const play=watch||enabled?'running':'paused';
    if(panel.style.getPropertyValue('--washing-play')!==play)panel.style.setProperty('--washing-play',play);
    const count=order.filter(i=>mask&(1<<i)&&!(queue&(1<<i))&&fx.paw!==i).length;
    if($('wash-score').textContent!==count+'/4')$('wash-score').textContent=count+'/4';
    if($('wash-title').textContent!==title)$('wash-title').textContent=title;
    show($('wash-feet'),!shaking&&!ready);show(dry,ready&&!shaking);
    const blocked=watch||!enabled||!ready;
    if(dry.disabled!==blocked)dry.disabled=blocked;
    for(let j=0;j<4;j++){
      const b=buttons[j],i=order[j],clean=!!(mask&(1<<i)),busy=fx.paw===i;
      const state=busy?'rinsing':queue&(1<<i)?'next':clean?'clean':'dirty';
      if(b.dataset.state!==state)b.dataset.state=state;
      const off=watch||!enabled||clean;
      if(b.disabled!==off)b.disabled=off
    }
  }
  function update(dt,allow){
    const watch=s.mode==='watch',solo=s.mode==='play'||s.mode==='free';
    enabled=!!(allow&&!s.carry&&!s.projecting&&(solo||s.mode==='chase'&&s.stroll));
    if(!enabled)release();
    remoteAge+=dt;soapAge+=dt;
    if(!watch&&!solo&&!s.stroll){if(mine||peer||s.wash||!join.hidden)reset();return}
    if(enabled&&mine?.[2]===1&&near(s.p,place())&&!s.air&&!s.windup){
      auto=true;stop();auto=false;
      s.heading=0;mine[2]=2;announce('');send()
    }
    const other=watch?s.other.move?.wash:peer;
    const own=watch?s.p.move?.wash:mine;
    const dog=(watch?s.role==='cat':helper())?other:own;
    const running=active(dog)&&dog[2]>=2;
    const together=running&&active(own)&&own[0]===dog[0]&&own[2]>=2;
    const invite=active(peer)&&!active(mine)&&mine?.[0]!==peer[0];
    const available=enabled&&(waitingCat()||!active(mine)&&(invite||s.room==='bath'));
    show(join,!!available);
    if(available){
      const text=waitingCat()?'Ждём Лили · Отмена':cat()?(invite||running?'Помочь Лили':helper()?'Позвать Лили':'Помыть лапки'):'Помыть лапки';
      if(join.lastElementChild.textContent!==text)join.lastElementChild.textContent=text
    }
    const focus=!!together;
    if(fx.focus!==focus){
      fx.focus=focus;s.resetCamera=true;
      $('hud').classList.toggle('washing',focus);
    }
    show(panel,focus);
    s.wash=running?fx:null;
    if(!running)return;
    const winter=(watch?s.role==='cat':cat())?own:other;
    const mate=active(winter)&&winter[0]===dog[0]&&winter[2]>=2;
    fx.winter=kid()?puss&&active(peer)&&peer[0]===dog[0]&&peer[2]>=2||onRim('cat')||onRim('red'):!(nurse&&!cat()&&active(peer))&&!!((s.mode==='chase'&&practice())||mate);
    const shared=active(other)&&other[0]===dog[0]?other:null;
    const mask=dog[1]|(together?own[1]:0)|(shared?shared[1]:0);
    if(oldId!==dog[0]){
      oldId=dog[0];known=mask;queue=0;fx.paw=-1;fx.dry=fx.time=fx.rinse=0;fx.spray=0;fx.soap=8
    }
    fx.id=dog[0];fx.time+=dt;fx.dt=dt;
    const remote=watch?(s.p.move?.jet||s.other.move?.jet):remoteAge<.95&&shared&&remoteAim;
    fx.aim=aim||remote||null;
    const actor=watch?s.p.move:null,friend=watch?s.other.move:null;
    const myAge=watch?(actor?.soap?.[1]??8000)/1000+Math.max(0,Date.now()-s.p.at)/1000:soapAge;
    const theirAge=watch?(friend?.soap?.[1]??8000)/1000+Math.max(0,Date.now()-s.other.at)/1000:remoteSoap+remoteAge;
    const age=Math.min(together?myAge:8,shared?theirAge:8);
    if(age<.33&&fx.soap>.5&&focus&&dt)sound.play('pop',5,.9);
    fx.soap=age;
    if(panel.dataset.soap!==(age<5.9?'on':'off'))panel.dataset.soap=age<5.9?'on':'off';
    const elapsed=Math.max(dog[3],shared?.[3]||0,together?own[3]:0);
    if(dog[2]===3||shared?.[2]===3||together&&own[2]===3){
      const before=fx.dry;
      release();fx.aim=null;fx.soap=8;
      fx.dry=Math.max(fx.dry+dt*(fx.dry<.83?.53:fx.dry>2.07?.68:1),elapsed/1000,.001);
      queue=0;fx.paw=-1;
      if(focus&&dt){
        if(!before)sound.play('towel');
        if(before<.83&&fx.dry>=.83)sound.play('splatter');
        if(before<2.07&&fx.dry>=2.07)sound.play('found',4)
      }
      if(!watch&&together){
        mine[2]=3;mine[1]=15;mine[3]=Math.min(3000,Math.round(fx.dry*1000));
        if(fx.dry>=duration){close();announce('Лапки чистые!',1.7)}
      }
    }else{
      queue|=mask&~known;known=mask;
      if(fx.paw!==-1&&dt){
        fx.rinse+=dt;
        if(fx.rinse>=rinseTime){fx.paw=-1;if(focus)sound.play('pop',order.filter(i=>mask&(1<<i)).length,.68)}
      }
      if(queue&&fx.paw===-1&&dt){
        fx.paw=order.find(i=>queue&(1<<i));fx.rinse=0;queue&=~(1<<fx.paw);
        if(focus)sound.play('rinse',fx.paw)
      }
    }
    if(fx.aim&&fx.paw<0&&dt>0&&focus&&fx.dry===0&&mask!==15&&fx.time>=fx.spray){
      sound.play('rinse',1,.44);fx.spray=fx.time+.96
    }
    fx.mask=mask&~queue;
    if(focus)controls(mask,watch)
  }
  return {update,pack,receive,help,reset,part,cancel,start,close,tap,pointer,
    companion:()=>active(mine)&&!(nurse&&!cat()&&active(peer))?mat[+!cat()]:null,
    waiting:()=>active(mine),busy:()=>active(mine)&&mine[2]>=2&&!waitingCat()}
}
