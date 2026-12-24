import {makeAntics,anticShow} from './yard/antics.js';
import {makeAnticProps} from './yard/antic-props.js';

// The pranks of the yard in the flat, for all four, on a visit from the common yard. The
// bodies and the line are those of home-crew.js. A friend whom nobody plays answers by himself.
const order=['girl','dog','cat','red'];
export function makeHomeAntics({s,world,nav,show,play,flash,glass,model,go,stop,busy,say}){
  let props=null,house=null,run=null,time=0,dressed={};
  const me=()=>house.hero,body=h=>house.body(h);
  // Without the friends too: the dust of a nook, see home-nooks.js. Then `loose` seconds are left.
  const make=()=>props||(props=makeAnticProps({scene:world.scene,season:'summer',lightDevice:world.lightDevice}));let loose=0;
  const burst=(kind,x,y,z,gain)=>{if(!house)loose=2.5;make().burst(kind,x,y,z,gain)};
  // A place on somebody's model, for a star or a drop.
  const place={x:0,y:0,z:0};
  function spot(h,part){
    const m=house&&house.here(h)&&model(h),a=m&&m.points&&m.points[part],q=Array.isArray(a)?a[0]:a;
    if(!q)return null;
    const e=q.matrixWorld.elements;place.x=e[12];place.y=e[13];place.z=e[14];return place
  }
  const loud=d=>Math.max(0,Math.min(1,1.15-Math.hypot(d.x-s.p.x,d.z-s.p.z)/9));
  const seen=anticShow({winter:false,burst,flash,play:(name,d,gain=1,more)=>{const g=loud(d)*gain;if(g>.03)play(name,g,more)},
    hearts:(x,y,z)=>burst('hearts',x,y,z),sniff:()=>{},mine:d=>Math.hypot(d.x-s.p.x,d.z-s.p.z),spot,glass:(kind,k,from)=>glass(kind,k,from?Math.sign(Math.sin(Math.atan2(from.x-s.p.x,from.z-s.p.z)-s.heading))*-.6:0),own:()=>house?me():''});
  // Not through the wall. Side by side on a sofa is fine. Looked up four times in a second.
  const near={};
  function together(h){
    const q=near[h]||(near[h]={at:-9,ok:false}),b=body(h);
    if(time-q.at>.25||time<q.at){q.at=time;q.ok=Math.hypot(s.p.x-b.x,s.p.z-b.z)<.9||nav.clear(s.p,b)}
    return q.ok
  }
  const here=()=>order.filter(h=>house.here(h)&&(h===me()||together(h))&&!(s.nooks&&s.nooks.inside(h)));
  // Whoever is whirled round needs room on all sides.
  const roomy=(q,r)=>[0,1,2,3,4,5,6,7].every(i=>nav.valid(q.x+Math.sin(i*.785)*r,q.z+Math.cos(i*.785)*r,.12));
  const antics=makeAntics({winter:false,throws:false,me,body,here,there:h=>house.here(h),live:h=>house.crew.here(h),mine:h=>house.crew.mine(h),open:roomy,eye:()=>({x:world.camera.position.x-s.p.x,z:world.camera.position.z-s.p.z}),first:()=>house.crew.host()===me(),
    busy:()=>!!run||busy(),tell:(...n)=>house.tell('antic',...n),come(p){if(!run&&!busy()&&nav.valid(p.x,p.z,.25))go({x:p.x,z:p.z,stance:true})},
    emit(name,d){seen(name,d);if(name==='antic-bow'&&d.h===me())say(d.first?'Бантик тебе! Коснись друга.':'Бантик у тебя!',2.2)},
    run(o){run=Object.assign({t:0,asked:0},o);return true}});
  // Up to him, nose to nose. The stick or another wish calls it off.
  function approach(dt){
    if(!house.here(run.to)){run=null;stop();return}
    const own=body(me()),b=body(run.to),k=run.rear?b.heading+Math.PI:Math.atan2(own.x-b.x,own.z-b.z),d=Math.hypot(own.x-b.x,own.z-b.z);
    run.t+=dt;run.asked-=dt;
    if(d>run.reach+.2&&run.t<1.7){
      const q={x:b.x+Math.sin(k)*run.reach,z:b.z+Math.cos(k)*run.reach,stance:true};
      if(run.asked<=0){run.asked=.3;if(!nav.valid(q.x,q.z,.25)){q.x=b.x;q.z=b.z}go(q)}
      return
    }
    const o=run;run=null;stop();
    if(d<o.reach+.8){own.heading=Math.atan2(b.x-own.x,b.z-own.z);o.go()}
  }
  function open(h){
    house=h;antics.reset();run=null;dressed={};
    make();
    s.antics={look:antics.look,view:antics.view,held:a=>!!run&&body(run.to)===a||antics.kept(a)||!!antics.acting(me())&&a===body(me())}
  }
  function close(){
    if(!house)return;
    run=null;antics.reset();if(!house.mute)show(null);house=s.antics=null;
    // Not a hair of it stays on them for the other games.
    props.reset()
  }
  function frame(dt,quiet){
    if(!house){if(loose>0&&dt>0){loose-=dt;time+=dt;loose>0?props.update(dt,time,world.camera):props.reset()}return}
    if(dt>0){
      time+=dt;if(run)approach(dt);
      antics.tick(dt);
      props.bow(antics.bow()||null);
      for(const q of order){
        const m=house.here(q)&&model(q);
        if(!m){if(dressed[q]){dressed[q]=null;props.adopt(q,null)}continue}
        if(dressed[q]!==m){dressed[q]=m;props.adopt(q,m.root,m.points)}
        const o=antics.look(q);
        props.tuft(q,q==='girl'?0:o.wet);props.cap(q,o.white);props.kiss(q,o.kiss,1);
        props.sprinkle(q,o.snow);props.spray(q,o.spray,m.root.rotation.y);props.dizzy(q,o.dizzy)
      }
      props.balls(antics.balls());props.update(dt,time,world.camera)
    }
    if(!house.mute)show(quiet?null:antics.button(),antics.waiting())
  }
  return {open,close,frame,burst,hear:v=>{if(house)antics.hear(v[0],v[1],v[2],v[3])},offer:()=>house&&!run?antics.offer():null,
    use:()=>!!house&&antics.use(),press:()=>!!house&&antics.press(),call(){run=null},on:()=>!!house,acting:h=>/^(?:|five|bow|brr)$/.test(antics.acting(h))?'':antics.acting(h),antics}
}
