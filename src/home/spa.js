// «Салон красоты Лили». One bath, one dog. The screen that moves Lili owns the bath,
// even if she is a free friend. Everybody keeps their own tool, the dog's player
// also decides when to put up a paw, cock an ear and spray everyone with suds.
// 1: call, 2: still here / left, 3: stroke, 4: whole bath, 5: out of the tub.
const {min,max,cos,sin,exp,PI,hypot,floor}=Math;
const heroes=['girl','dog','cat','red'],int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
export const SOAP=1,SHOWER=2,TOWEL=3,AIR=4,BRUSH=5,PAW=6,TILT=7,SHAKE=8;
export const spaMedals=[{id:'spa-style',name:'Пенная корона',hint:'Вытяни из пены корону, ушки и бороду за одно купание!',icon:'spa-crown'}];
export const tub={x:2.49,y:.426,z:3.57},mat={x:2.71,z:2.83};
const spots={dog:mat,girl:{x:2.20,z:2.90},cat:{x:2.22,z:2.34},red:{x:2.77,z:2.26}};
const near=b=>b&&hypot(b.x-mat.x,b.z-mat.z)<1.63;
const smoothWide=a=>max(0,min(1,(a-.82)*2));
const ease=t=>(t=max(0,min(1,t)),t*t*(3-2*t));
const fresh=()=>({id:0,host:'',t:0,points:null,foam:0,wet:0,brushed:0,style:0,size:0,collect:0,rinsed:0,
  shake:9,pose:9,paw:-1,tilt:0,tool:SOAP,working:{},splash:0,faces:[],ready:false});
export function makeSpa({w,taken,emit,tell}){
  const now=Object.assign(fresh(),{aspect:1.33,inside:false,waiting:false}),me=()=>w.me(),dog=()=>w.body('dog');
  const owns=()=>!!dog()&&!w.away(dog()),host=()=>now.host===me(),canPose=()=>!w.live('dog')||me()==='dog';
  let serial=floor(Math.random()*999999),rev=0,time=0,next=0,heard=0,reportAt=0,dirty=false,joinAt=0,arrived=0;
  // A guest can time out and come back to the very same bath. The host still
  // remembers the last stroke, so seq belongs to this stay at home, not to begin().
  let origin=null,asked='',pending=null,repeat=null,seq=0,sendAt=0,again=0;
  const goneIds=[],invites={},helpers={},seen={};
  function clear(o){for(const k in o)delete o[k]}
  function stand(b,p){
    if(!b||w.away(b))return;
    b.x=p.x;b.z=p.z;b.floor=b.y=.018;b.v=b.windup=b.impact=b.pace=b.speed=0;b.air=false;b.heading=0
  }
  function retire(id){goneIds.push(id);if(goneIds.length>12)goneIds.shift()}
  function end(told){
    const id=now.id;
    if(id){
      if(told){tell(5,id);retire(id)}
      if(owns()&&(host()||near(dog())&&dog().y>.13))stand(dog(),mat)
    }
    pending=repeat=null;rev=0;origin=null;asked='';clear(helpers);clear(invites);clear(seen);
    Object.assign(now,fresh(),{inside:false,waiting:false});emit('close')
  }
  function release(){
    if(now.waiting){tell(1,0);end(false);return}
    if(!now.inside)return;
    if(host()){end(true);return}
    tell(2,now.id,0);now.inside=false;pending=repeat=null;delete now.working[me()];emit('close')
  }
  // The whole result is small enough to show it again to a late friend, and repair a lost word.
  // zone bits: head, chest, back, rump. No coordinates of the screen or names on the line.
  function report(){
    if(!host())return;
    const a=now.foam+16*now.wet+256*now.brushed+4096*now.rinsed;
    const b=now.style+4*now.size+64*now.collect;
    const faces=heroes.reduce((m,h,i)=>m+(helpers[h]||now.inside&&me()===h?1<<i:0),0);
    tell(4,now.id,++rev,a,b,now.splash,faces);dirty=false;next=time+.16;reportAt=time+2.5
  }
  function begin(h,id){
    Object.assign(now,fresh(),{id,host:h,inside:now.waiting,waiting:false});
    rev=0;next=sendAt=joinAt=heard=time;pending=repeat=null;asked='';
    if(host()){origin={x:dog().x,z:dog().z};arrived=time;report()}
  }
  function climb(){
    if(now.id||!owns())return;
    serial=serial%999999+1;begin(me(),serial)
  }
  function* enter(k){
    const b=w.lead(),p=spots[me()];
    if(!(yield* k.bring(b,p,2.42,.09))||!near(b))return;
    yield* k.look(b,tub,.14);
    if(now.id){now.inside=true;now.ready=now.collect===7;joinAt=0;return}
    if(!dog()){emit('away');return}
    now.waiting=true;joinAt=0;
    if(me()==='dog')climb()
  }
  // An unattended Lili can come by herself. If somebody is playing her, only they can agree.
  function* fetch(k){
    const b=dog();
    if((yield* k.bring(b,mat,2.5,.12))&&near(b)&&wanted()&&w.alone(b))climb()
  }
  function wanted(){return now.waiting||heroes.some(h=>invites[h]>time)}
  function go(){w.play(enter,{soft:true,name:'spa'})}
  function gone(h){
    delete helpers[h];delete invites[h];delete now.working[h];delete seen[h];
    if(asked===h)asked='';
    if(now.id&&h===now.host)end(false)
  }
  function shake(){
    now.shake=0;now.paw=-1;now.tilt=0;now.pose=9;emit('shake')
  }
  function apply(h,tool,mask,target,style,size){
    now.working[h]={tool,target,age:0};
    if(tool<=BRUSH)emit('stroke',{tool,h,target});
    if((tool===PAW||tool===TILT)&&now.shake>1.2){
      now.pose=0;now.paw=tool===PAW?target:-1;now.tilt=tool===TILT?(target?1:-1):0
    }
    if(!host())return;
    if(tool===SOAP){
      now.foam|=mask;now.wet|=mask;now.brushed&=~mask;
      if(style&&mask&1){now.style=style;now.size=size;now.collect|=1<<(style-1)}
    }else if(tool===SHOWER||tool===TOWEL){
      if(tool===SHOWER){now.wet|=mask;now.rinsed|=mask;now.brushed&=~mask}
      else now.wet&=~mask;
      now.foam&=~mask;
      if(mask&1)now.style=now.size=0
    }else if(tool===AIR){now.wet&=~mask;now.brushed&=~mask}
    else if(tool===BRUSH)now.brushed|=mask;
    else if(tool===SHAKE&&now.shake>1.7){
      now.splash++;now.foam=now.wet=now.size=now.style=0;shake()
    }
    dirty=true
  }
  // A fresh stroke replaces the scheduled repeat. Carry that previous stroke
  // in the high bits of size until it has had its second chance. 3 + 4 + 2 + 2
  // + 4 bits, and 4 for the new size: the whole word still fits in 524287.
  function previous([,,,tool,mask,target,style,size]){
    return (tool-1)|(mask<<3)|(target<<7)|(style<<9)|((size&15)<<11)
  }
  function flush(){
    if(!pending||!now.inside)return;
    const backup=repeat?previous(repeat):0;
    repeat=[3,now.id,++seq,pending.tool,pending.mask,pending.target,pending.style,pending.size+(backup<<4)];
    tell(...repeat);pending=null;sendAt=time+.135;again=time+.42
  }
  function touch(tool,target=0,style=0,size=0){
    if(!now.inside||!int(tool,1,8)||tool>BRUSH&&!canPose()||!int(target,0,3)||!int(style,0,3)||!int(size,0,15))return;
    if(now.shake<.75||tool===SHAKE&&now.shake<1.7)return;
    if(pending&&pending.tool!==tool)flush();
    if(!pending)pending={tool,mask:0,style:0,size:0};
    pending.mask|=1<<target;pending.target=target;
    if(style){pending.style=style;pending.size=size}
    apply(me(),tool,1<<target,target,style,size);
    if(time>=sendAt)flush()
  }
  function stroke(h,v,tool,mask,target,style,size){
    if(v<=(seen[h]||0)||!(mask&(1<<target))||tool>BRUSH&&w.live('dog')&&h!=='dog')return;
    seen[h]=v;
    if(host())helpers[h]=time+7;
    apply(h,tool,mask,target,style,size)
  }
  function hear(h,n,id,v,a,b,c,d,e){
    if(h===me()||heroes.indexOf(h)<0||!w.live(h))return;
    if(n===1){
      if(!id){delete invites[h];if(asked===h)asked='';return}
      if(id!==1||!owns()||!near(w.body(h)))return;
      if(now.id){if(host())dirty=true;return}
      if(me()==='dog'&&!(invites[h]>time)){asked=h;emit('invite',{h})}
      invites[h]=time+5;return
    }
    if(!int(id,1,999999))return;
    if(n===4){
      if(owns()||w.live('dog')&&h!=='dog'||goneIds.indexOf(id)>=0||!int(v,1,1e6)||!int(a,0,65535)||!int(b,0,511)||!int(c,0,1e6)||!int(d,0,15))return;
      if(id!==now.id){
        // The previous goodbye could be the lost word. Changing baths always
        // releases the visitor and an older snapshot cannot revive the last one.
        if(now.id){if(h!==now.host)return;retire(now.id);end(false)}
        begin(h,id);now.splash=c
      }
      if(h!==now.host||v<=rev)return;
      rev=v;heard=time;
      now.foam=a&15;now.wet=(a>>4)&15;now.brushed=(a>>8)&15;now.rinsed=a>>12;
      now.style=b&3;now.size=(b>>2)&15;now.collect=b>>6;
      now.faces=heroes.filter((q,i)=>d&(1<<i));
      if(c>now.splash){now.splash=c;shake()}
      return
    }
    if(n===5&&(!now.id||id===now.id&&h===now.host)){
      if(now.id)end(false);retire(id);return
    }
    if(!now.id||id!==now.id)return;
    if(n===2&&host()){
      if(v===0){delete helpers[h];delete now.working[h];dirty=true}
      else if(v===1&&near(w.body(h))){helpers[h]=time+7;dirty=true}
    }
    if(n!==3||!int(v,1,1e6)||!int(a,1,8)||!int(b,1,15)||!int(c,0,3)||!(b&(1<<c))||!int(d,0,3)||!int(e,0,524287))return;
    if(h!==now.host&&!near(w.body(h)))return;
    const prev=e>>4;
    if(prev)stroke(h,v-1,1+(prev&7),(prev>>3)&15,(prev>>7)&3,(prev>>9)&3,prev>>11);
    stroke(h,v,a,b,c,d,e&15);
  }
  function tick(dt,push){
    time+=dt;
    if(asked&&!(invites[asked]>time))asked='';
    if(now.waiting&&(!dog()||push>.5)){release();return}
    if(now.waiting&&time>=joinAt){tell(1,1);joinAt=time+1.5}
    if(!now.id){
      if(wanted()&&w.alone(dog())&&!taken(dog()))w.aide.start(fetch,'dog',{name:'spa'});
      if(w.aide.name('dog')==='spa'&&!wanted())w.aide.stop('dog');
      return
    }
    if(!dog()||owns()!==host()||!host()&&(time-heard>8||now.t>2&&!near(dog()))){end(host());return}
    // A free dog summoned by another player must yield to a game that has
    // drafted her. Leave a live dog to her own player.
    if(host()&&!now.inside&&taken(dog())){end(true);return}
    now.t+=dt;now.pose+=dt;now.shake+=dt;
    for(const h in now.working){if((now.working[h].age+=dt)>.66)delete now.working[h]}
    if(pending&&time>=sendAt)flush();
    if(repeat&&time>=again){tell(...repeat);repeat=null}
    if(host()){
      const b=dog(),k=ease(now.t/.62);
      b.x=origin.x+(tub.x-origin.x)*k;b.z=origin.z+(tub.z-origin.z)*k;
      b.y=.018+(tub.y-.018)*k+.47*sin(PI*k);b.floor=b.y;
      b.heading+=Math.atan2(sin(-PI/2-b.heading),cos(-PI/2-b.heading))*(1-exp(-14*dt));
      b.air=false;b.v=b.windup=b.speed=b.pace=0;
      for(const h in helpers)if(helpers[h]<time||!w.live(h)||!near(w.body(h))){delete helpers[h];dirty=true}
      now.faces=heroes.filter(h=>helpers[h]||now.inside&&h===me());
      if(!now.inside&&!now.faces.length&&time-arrived>5){end(true);return}
      if(dirty&&time>=next||time>=reportAt)report()
    }else if(now.inside&&time>=joinAt){tell(2,now.id,1);joinAt=time+2}
    if(now.inside&&now.collect===7&&!now.ready){now.ready=true;emit('medal',{id:'spa-style'})}
  }
  return {now,tick,touch,release,gone,hear,canPose,greet(){if(host())report()},
    has:b=>!!b&&(!!now.id&&b===dog()||b===w.lead()&&(now.inside||now.waiting)),
    busy:()=>now.inside||now.waiting,nameless:()=>now.inside,
    offers:b=>[{id:'spa',label:asked?'В ванну!':now.id?'Помочь Лили':'Салон Лили',icon:'spa',at:asked?b:mat,look:tub,
      range:1.12,bias:asked?-8:-.08,soon:true,soft:true,scene:enter}],
    prompt:()=>now.waiting?{id:'spa-wait',at:mat,label:'Отмена',icon:'spa',tap:release}:null,
    menu:()=>[{id:'spa',title:'Салон красоты Лили',at:mat,icon:'spa',go,mates:now.faces.map(hero=>({hero}))}],
    view(){
      if(!now.inside)return null;
      const aspect=now.aspect;
      return {x:3.075,y:2.03,z:2.79,tx:2.49+.084*smoothWide(aspect),ty:.936,tz:3.565,fov:max(49,min(100,2*Math.atan(.46/aspect)*180/PI)),time:.66}
    }
  }
}
