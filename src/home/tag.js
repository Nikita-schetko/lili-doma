// «Догонялки»: tag at home that begins right where everybody is, all over the flat. Rules only: no three, no
// page, no sound, Node plays them. The call, the time and the end are rounds.js, what the two rounds at home
// share is inplace.js, what one sees and hears tag-parts.js.
//
// Who is «it» wears a big golden bell on a spring, one hears him come. A touch passes it on: the bell flies
// over, the new one turns round with stars before his eyes, and for two seconds nobody can be caught. The
// yellow button is a leap ahead («Цап!») for him, and for the others a somersault: in the middle of it nobody
// can be touched. Whoever misses slides over the floor on his belly. Far away one makes faces instead.
//
// Who decides what. A touch is seen by whoever owns the body of «it»: he says it with a number that only
// grows, and the boss repeats the last one in r.extra, so a lost word heals by itself. If «it» has gone home,
// the boss gives the bell to somebody else. Lili alone at home plays with the clockwork chick of inplace.js.
import {plain} from '../yard/antics.js';
import {heroes} from '../rounds.js';
import {all,no,gap,ease,turn,clamp,sin,cos,atan2,min,max,abs,PI,smooth,bump,hold,puss,paces,titles,ground,touches,flee,before,facing,aside,makeChick} from './inplace.js';
export const tagMedals=[
  {id:'tag-free',name:'Неуловимый хвост',hint:'Ни разу не попадись в домашних догонялках.',icon:'tag-wind'},
  {id:'tag-roll',name:'Кувырок-молния',hint:'Кувыркнись прямо из-под лап: два раза за одну игру.',icon:'tag-roll'},
  {id:'tag-bell',name:'Динь-динь!',hint:'Поймай троих за одни догонялки.',icon:'tag-game'}
];
// The seconds of the round, of the peace after a touch, of the stars, the leap, the slide, the somersault.
export const runFor=90,peace=2.2,stars=1.35,leapFor=.4,slide=.85,rollFor=.48,flight=.55;
// Where the bell hangs while nobody plays, on the wall of the living room, and where one stands to take it.
export const hook={x:-1.36,y:.74,z:-.06},under={x:-1.36,z:-.42};
const TAG=1,LEAP=2,ROLL=3,SLIP=4,TOY=5,DODGE=6,FACES=7;
const reach={girl:.78,dog:.68,cat:.62,red:.62,toy:.55},sofa={at:{x:1.12,z:-2.75},on:{x:1.98,z:-2.75}};

const lately={};let turnNo=0;   // who has begun with the bell, and when: for this browser only
export function makeTag({w,nav,random=Math.random,rounds,emit,tell,heroOf}){
  const kit=w.kit,toy=makeChick(nav,random),minds={},memo={};
  // Everything that is going on, the same on every screen.
  const g={on:false,phase:'',it:'',by:'',seq:0,at:-99,time:0,st:{},toy,solo:false,first:'',clock:0};
  let R=null,claimed=0,toldToy=0,toldWay=0,ghost=null;
  const body=h=>h==='toy'?toy.on?toy:null:w.body(h),me=()=>w.me(),mine=h=>h==='toy'?!!R&&R.boss():!R||R.mine(h),live=h=>h!=='toy'&&!!R&&R.live(h);
  const blank=()=>({caught:0,hit:0,dodges:0,held:0,calm:0,dizzy:0,joy:0,leap:null,roll:null,slip:0,rest:0,faces:0,f:Object.assign({},plain)});
  const st=h=>g.st[h]||(g.st[h]=blank()),name=h=>titles[h];
  const team=()=>R?R.players().concat(toy.on?['toy']:[]):[],runners=()=>team().filter(h=>h!==g.it);
  const playing=()=>!!R&&g.on,running=()=>playing()&&g.phase==='run',calm=()=>g.time-g.at<peace;
  const busy=h=>{const s=g.st[h];return !!s&&(s.dizzy>0||!!s.leap||!!s.roll||s.slip>0)};
  const at=(h,more)=>{const b=body(h);return Object.assign({h,x:b?b.x:0,y:b?b.y:0,z:b?b.z:0,mine:h===me()},more)};

  // ---- The bell goes over
  const packed=()=>g.seq*8+no(g.it)+1;
  function give(to,by,seq,quiet){
    if(seq<=g.seq||all.indexOf(to)<0)return false;
    if(!g.first){g.first=to;lately[to]=++turnNo}
    const was=g.it,s=st(to);g.seq=seq;g.it=to;g.by=by;g.at=g.time;g.from=was;
    s.calm=0;s.leap=s.roll=null;s.slip=0;s.rest=1.2;s.faces=0;if(minds[to])minds[to]={};
    if(by){const q=st(by);q.caught++;q.leap=null;q.slip=0;q.joy=1.1;q.rest=.6;s.hit++;s.dizzy=quiet?0:stars}
    if(!quiet)emit(by?'tag':'it',at(to,{by,did:by===me()}));
    if(by===me()&&live(by)&&st(by).caught===3)emit('medal',{id:'tag-bell'});
    return true
  }
  function pass(to,by){claimed=g.time;if(give(to,by,g.seq+1)){tell(TAG,g.seq,no(to),by?no(by):-1);share()}}
  const share=()=>{if(R&&R.boss()&&g.seq)R.share(packed())};
  // The boss may have given the bell away in the very moment when somebody else passed it on: then two have the
  // same number, and the word of the boss counts.
  function read(n){if(!n)return;const seq=Math.floor((n-1)/8),to=all[(n-1)%8];if(seq===g.seq&&to!==g.it)g.seq--;if(seq>g.seq)give(to,'',seq,g.it!=='')}
  // Who begins: whoever has not done it for the longest time, thrown by the dice of the round. With the chick it is the player.
  function pick(but){
    const list=(R.order.length?R.order:R.players()).concat(R.late).filter(h=>R.in(h)&&h!==but&&w.here(h));
    return list.sort((a,b)=>(lately[a]||0)-(lately[b]||0))[0]||R.players()[0]||''
  }

  // ---- The three things one can do, seen by all. `a`: where to.
  function leap(h,a){
    const s=st(h),b=body(h);if(!b)return;s.leap={t:0,a};s.rest=1.5;s.faces=0;
    if(h!=='toy'&&h!=='girl'&&mine(h)&&!b.air){b.v=2.35;b.air=true;b.windup=0}
    if(h==='toy')b.hop=.4;emit('leap',at(h))
  }
  function roll(h,a){const s=st(h);s.roll={t:0,a};s.rest=2.6;s.faces=0;emit('roll',at(h))}
  function slip(h,why){const s=st(h);s.leap=null;s.slip=slide;s.faces=0;if(h==='toy'&&toy.on)toy.topple();emit('slip',at(h,{why}))}
  // Turned to him who has the bell, or it is no teasing. The lens stands before the face for a moment.
  function faces(h){
    const s=st(h),b=body(h),q=body(g.it);s.faces=1.5;s.to=b&&q&&b!==q?atan2(q.x-b.x,q.z-b.z):null;
    s.lens=h===me()&&live(h)&&s.to!==null?before(nav,{x:b.x,z:b.z,heading:s.to},h==='girl'?1.7:1.4,.5):null;emit('faces',at(h))
  }
  const code=a=>Math.round(turn(0,a)*100);
  function doLeap(h){
    // Whoever is close before his nose is what he aims at, a child need not turn to a degree.
    const b=body(h);let a=b.heading,best=2.1;
    for(const q of runners()){const c=body(q);if(!c)continue;const d=gap(b,c),k=atan2(c.x-b.x,c.z-b.z);if(d<best&&abs(turn(b.heading,k))<1.15){best=d;a=k}}
    leap(h,a);tell(LEAP,no(h),code(a))
  }
  function doRoll(h,input){
    const b=body(h),q=body(g.it);let a=b.heading;
    if(input&&Math.hypot(input.x,input.z)>.3)a=atan2(input.x,input.z);
    // Never into the arms of him who comes, and never into a wall.
    else if(q&&gap(q,b)<2.6){const off=atan2(b.x-q.x,b.z-q.z);a=off+(turn(off,b.heading)<0?-.9:.9)}
    for(const k of [0,.5,-.5,1,-1,1.6,-1.6,2.4,-2.4,PI])if([.35,.7,1].every(d=>nav.valid(b.x+sin(a+k)*d,b.z+cos(a+k)*d,.22))){a+=k;break}
    roll(h,a);tell(ROLL,no(h),code(a))
  }

  // ---- The round, see rounds.js
  function appoint(but){const h=toy.on&&!but?R.players()[0]:pick(but);if(h)pass(h,'')}
  function company(){
    const alone=R.players().length===1;
    if(alone===g.solo)return;g.solo=alone;
    if(alone){const b=w.body(R.players()[0]);if(!b){g.solo=false;return}toy.appear({x:b.x+sin(b.heading)*1.9,z:b.z+cos(b.heading)*1.9});emit('toy',at('toy'))}
    else if(toy.on){emit('toy-off',at('toy'));toy.on=false;ghost=null}
  }
  function begin(r){R=r;Object.assign(g,{on:true,it:'',by:'',from:'',seq:0,at:-99,time:0,st:{},solo:false,first:''});claimed=toldToy=0;for(const h in minds)delete minds[h];for(const h of r.players())st(h)}
  function phase(r,key,late){
    R=r;g.phase=key;if(late)read(r.extra);company();
    if(key==='ready'){if(r.boss()&&!g.it)appoint();for(const h of r.players()){const b=w.body(h);if(b&&mine(h)&&h===g.it&&!w.other(b))b.heading=facing(nav,b)}}
    if(key==='run')emit('go',at(me()))
  }
  function finish(){
    if(!g.on)return;g.on=false;g.phase='';for(const h of heroes)clean(h);if(toy.on){emit('toy-off',at('toy'));toy.on=false}g.solo=false;R=null
  }
  function clean(h){const b=w.body(h),s=g.st[h];if(!s)return;s.leap=s.roll=null;s.slip=s.dizzy=s.joy=s.faces=0;if(b){if(b.fun===s.f)b.fun=null;if(s.turned){s.turned=false;b.tumble=b.sink=0}}}
  const round={title:'Догонялки',icon:'tag-game',words:'Догони и коснись! Дальше водит другой.',phases:[['ready',3.6],['run',runFor]],min:1,max:4,bots:true,pranks:false,late:true,
    begin,phase,end:finish,
    extra(r){R=r;read(r.extra)},
    join(r,h){delete g.st[h];st(h);company()},
    part(r,h){const s=g.st[h];if(s)clean(h);company();if(h===g.it&&r.boss()&&r.players().length)appoint(h)},
    label(){
      if(!g.it)return '';const m=me();
      if(m===g.it)return g.phase==='ready'?'Ты водишь! Сейчас побежишь…':'Ты водишь! Догоняй!';
      return g.phase==='ready'?'Водит '+name(g.it)+'. Беги!':calm()?'Динь! Водит '+name(g.it)+'.':'Водит '+name(g.it)+'. Убегай!'
    },
    awards(r){
      const list=r.players(),most=k=>max(0,...list.map(h=>st(h)[k])),who={caught:most('caught'),dodges:most('dodges'),held:most('held')};
      return list.map(h=>{
        const s=st(h),girl=h==='girl';
        if(!s.hit&&h!==g.first&&s.calm>50)return {hero:h,title:girl?'Неуловимые пятки':'Неуловимый хвост',icon:'tag-wind',medal:'tag-free'};
        if(s.caught&&s.caught===who.caught)return {hero:h,title:girl?'Ловкие руки':'Ловкие лапы',icon:'tag-paw'};
        if(s.dodges&&s.dodges===who.dodges)return {hero:h,title:'Мастер кувырков',icon:'tag-roll'};
        if(s.held&&s.held===who.held)return {hero:h,title:'Самый звонкий',icon:'tag-game'};
        return {hero:h,title:girl?'Быстрые пятки':'Весёлый хвост',icon:'tag-wind'}
      })
    }};

  // ---- Friends whom nobody plays, and the chick
  const go=(h,b,p,v,dt,near)=>h==='toy'?b.go(p,v,dt,near):kit.go(b,p,v,dt,near),rest=(h,b,dt)=>h==='toy'?b.rest(dt):kit.rest(b,dt);
  const face=(h,b,p,dt)=>{b.heading+=turn(b.heading,atan2(p.x-b.x,p.z-b.z))*ease(dt,9)};
  function runs(h,b,dt){
    const s=st(h),q=body(g.it),m=minds[h]||(minds[h]={});if(!q)return;
    const d=gap(b,q),human=live(g.it);m.t=(m.t||0)+dt;
    // Up on the sofa, where it is soft: a look back, and down again.
    if(m.sofa){
      m.up=(m.up||0)+dt;
      if(m.up>5||m.sofa==='up'&&m.up>1.5&&(d<1.1||m.up>2.8)){m.sofa='';m.goal=null;m.quiet=14;return}
      if(m.sofa==='way'){if(go(h,b,sofa.at,2.2,dt)){m.up=0;if(gap(b,sofa.at)<.3&&kit.leap(b))m.sofa='leap';else m.sofa=''}return}
      if(m.sofa==='leap'){if(b.air||b.windup>0||b.floor<.3)kit.step(b,sofa.on.x-b.x,sofa.on.z-b.z,2.2,dt);if(!b.air&&!b.windup&&b.floor>.3){m.sofa='up';m.up=0;faces(h);tell(FACES,no(h))}return}
      kit.rest(b,dt);face(h,b,q,dt);return
    }
    m.quiet=max(0,(m.quiet||0)-dt);
    // Close behind him for a while: he trips over his own feet. A child shall catch somebody.
    m.hunted=human&&d<1.5?(m.hunted||0)+dt:max(0,(m.hunted||0)-dt*.5);
    if(m.hunted>1.5+(m.nerve||0)&&!calm()){m.hunted=0;m.nerve=random()*1.4;if(h==='toy'||random()<.75){slip(h,'trip');tell(SLIP,no(h));return}}
    // A leap comes at him: now and then he is quicker.
    const l=g.st[g.it]&&g.st[g.it].leap;if(l&&l!==m.seen){m.seen=l;if(h!=='toy'&&d<1.7&&s.rest<=0&&random()<(human?.3:.5)){doRoll(h);return}}
    if(s.faces>0){rest(h,b,dt);face(h,b,q,dt);if(d<2.3)s.faces=0;else return}
    m.fresh=(m.fresh||0)+dt;
    if(m.goal&&m.fresh>1&&d<1.9&&gap(q,m.goal)<gap(b,m.goal)+.2)m.goal=null;
    if(!m.goal){
      if(!puss(h)&&h!=='dog'||m.quiet>0||w.roomOf(b)!=='lounge'||random()>.4){const p=flee(nav,b,q,random,m.last);m.goal=m.last=p;m.fresh=0;if(!p){rest(h,b,dt);return}}
      else{m.sofa='way';m.up=0;return}
    }
    const quick=d<1.3?2.15:d<2.6?1.95:1.4,v=(h==='toy'?quick*.95:quick)*(human?1:1.08);
    if(go(h,b,m.goal,v,dt,.2)){m.goal=null;if(d>3.2&&s.rest<=0&&random()<.7){faces(h);tell(FACES,no(h))}}
  }
  function chases(h,b,dt){
    const s=st(h),m=minds[h]||(minds[h]={});m.look=(m.look||0)-dt;
    if(!m.prey||m.look<=0||!body(m.prey)||m.prey===g.it){
      m.look=1.6;let least=1e9;m.prey='';
      for(const q of runners()){const c=body(q);if(!c||q!=='toy'&&w.other(c))continue;const n=gap(b,c)+(w.roomOf(b)===w.roomOf(c)?0:1.6)+(q===g.by?1.8:0)-(live(q)?1.1:0)+(m.last===q?-.6:0);if(n<least){least=n;m.prey=q}}
      m.last=m.prey
    }
    const c=body(m.prey);if(!c){rest(h,b,dt);return}
    const d=gap(b,c),a=turn(b.heading,atan2(c.x-b.x,c.z-b.z)),child=live(m.prey);
    // Kind at first. The longer he has the bell, the more he wants to get rid of it.
    const v=(d>4?2.25:child?1.85:2.05)+min(.4,s.held*.012);
    if(d<1.25&&abs(a)<.5&&s.rest<=0&&!calm()){m.aim=(m.aim||0)+dt;if(m.aim>(child?.42:.2)){m.aim=0;doLeap(h);return}}else m.aim=0;
    // One stands still and does not run: he comes slowly, so that she sees him and laughs.
    go(h,b,c,d<1.4&&child&&c.speed<.1?1.1:v,dt,.3)
  }

  // ---- What it looks like: the numbers of a film for body and face, on every screen
  function pose(h,s,b,dt){
    const f=s.f,girl=h==='girl',t=g.time;for(const k in plain)f[k]=0;let k=0,turned=0,up=0;
    if(s.dizzy>0){
      // Dzing! Up on the toes, once round himself, and a silly face.
      const u=stars-s.dizzy,a=bump(u,0,.34);k=min(1,u/.1)*min(1,s.dizzy/.2);
      f.squash=.5*bump(u,0,.16)-.35*a;f.wide=1-.4*smooth((u-.8)/.4);f.mouth=.8*hold(u,0,.9);f.hz=.4*sin(u*11)*smooth((u-.2)/.2);f.droop=.6*smooth((u-.3)/.3);
      if(girl){f.right=f.left=hold(u,.02,1.15,.12,.2);f.rx=-.17;f.lx=.17;f.ry=f.ly=1.13+.03*sin(u*22);f.rz=f.lz=.05}else f.puff=.7*(1-smooth((u-.7)/.4))
    }else if(s.leap){
      const u=s.leap.t/leapFor;k=min(1,u*6);f.wide=.6;f.mouth=.9;
      if(girl){f.right=f.left=1;f.rx=-.10;f.lx=.10;f.ry=f.ly=.80;f.rz=f.lz=.37;f.lean=.75*smooth(u*2);f.kick=.4}
    }else if(s.slip>0){
      // On the belly over the floor, all fours away from him; then he shakes himself.
      const u=slide-s.slip;k=min(1,u/.08)*min(1,s.slip/.18);f.splat=hold(u,-.1,slide-.22,.1,.2);f.wide=hold(u,.05,.45);f.shut=hold(u,.0,.2,.05);f.hz=.35*sin(u*24)*smooth((u-.5)/.12);f.mouth=.5;f.tongue=.7*hold(u,.2,slide);
      // A cat goes over onto his back and paddles.
      if(puss(h)){f.splat=0;f.back=hold(u,-.1,slide-.2,.1,.22);f.kick=f.back}
      if(girl){f.splat=0;f.seat=hold(u,-.1,slide-.16,.12,.2);f.right=f.left=f.seat;f.rx=-.24;f.lx=.24;f.ry=f.ly=.35;f.rz=f.lz=.05;f.laugh=smooth((u-.35)/.2)}
    }else if(s.roll){k=min(1,s.roll.t/.06);f.shut=1;f.squash=.55*bump(s.roll.t,0,rollFor);turned=smooth(s.roll.t/rollFor);up=(girl?.40:.24)*bump(s.roll.t,0,rollFor);if(girl){f.hug=0;f.kneel=.9*bump(s.roll.t,0,rollFor)}}
    else if(s.joy>0){k=min(1,(1.1-s.joy)/.12)*min(1,s.joy/.25);f.laugh=1;f.mouth=.6;f.wag=1;if(girl){f.right=f.left=1;f.rx=-.2;f.lx=.2;f.ry=f.ly=1.32+.05*sin(t*17);f.rz=f.lz=.08}}
    else if(s.faces>0){
      // «Бе-бе-бе!»: hands at the ears, tongue out; the others with the front down and the behind up.
      k=min(1,(1.5-s.faces)/.15)*min(1,s.faces/.2);f.tongue=1;f.mouth=.55;f.hz=.3*sin(t*9);
      if(girl){f.right=f.left=1;f.rx=-.155;f.lx=.155;f.ry=f.ly=1.13;f.rz=f.lz=.03;f.flat=1}else{f.bow=.9;f.wag=1}
    }else if(g.phase==='ready'&&h===g.it&&g.it!=='toy'){
      // The bell comes down on him from above: he sees it, ducks, and «dzing».
      const u=g.clock;k=smooth(u/.25);f.hx=-.5*hold(u,.2,1.0,.25,.12)+.35*bump(u,1.0,1.3);f.squash=.6*bump(u,1.0,1.28);f.wide=hold(u,.2,1.8);f.mouth=.5*hold(u,.3,1.4);f.wag=smooth((u-1.6)/.3);f.laugh=girl?smooth((u-1.7)/.3):0;f.hz=.16*sin(u*7)*smooth((u-1.4)/.3)
    }
    f.k=k;if(k>0)b.fun=f;else if(b.fun===f)b.fun=null;
    if(turned||s.turned){b.tumble=turned<1?turned:0;b.sink=-up}s.turned=turned>0
  }

  // ---- Every small step
  let push2=null;
  function move(h,dt){
    const s=st(h),b=body(h),own=mine(h);if(!b)return;const other=h!=='toy'&&w.other(b);
    const slow=s.dizzy>0;
    if(h===g.it){if(running())s.held+=dt;s.calm=0}else if(running())s.calm+=dt;
    s.rest=max(0,s.rest-dt);s.joy=max(0,s.joy-dt);s.faces=max(0,s.faces-dt);
    if(h==='toy'&&own){
      const was=toy.down;if(toy.tick(dt)){if(!toy.down&&was)emit('toy-up',at('toy'));if(s.dizzy>0)s.dizzy=max(0,s.dizzy-dt);if(s.slip>0)s.slip=max(0,s.slip-dt);return}
      if(toy.spring<=0){toy.topple();emit('toy-down',at('toy'));return}
    }
    if(s.dizzy>0){
      s.dizzy=max(0,s.dizzy-dt);if(own&&!other){const u=stars-s.dizzy;if(u>.24&&u<1.1)b.heading+=PI*2/.86*dt;rest(h,b,dt)}
    }else if(s.leap){
      const l=s.leap;l.t+=dt;
      if(own&&!other){if(h==='toy'){toy.shift(sin(l.a)*3*dt,cos(l.a)*3*dt);toy.heading+=turn(toy.heading,l.a)*ease(dt,14)}else kit.step(b,sin(l.a)*2,cos(l.a)*2,h==='girl'?3.9:4.1,dt)}
      if(l.t>=leapFor&&(!b.air||l.t>.7)){s.leap=null;if(h===g.it&&running())slip(h,'miss')}
    }else if(s.slip>0){
      if(own&&!other&&h!=='toy'){const v=1.9*smooth((s.slip-.35)/.45);if(v>.05)kit.step(b,sin(b.heading)*2,cos(b.heading)*2,v,dt);else kit.rest(b,dt)}
      s.slip=max(0,s.slip-dt)
    }else if(s.roll){
      const l=s.roll;l.t+=dt;if(own&&!other)kit.step(b,sin(l.a)*2,cos(l.a)*2,2.7,dt);
      // A leap went over him.
      const q=g.st[g.it];if(own&&!l.won&&q&&(q.leap||q.slip>slide-.25)&&body(g.it)&&gap(body(g.it),b)<1.25){l.won=true;dodge(h);tell(DODGE,no(h))}
      if(l.t>=rollFor)s.roll=null
    }else if(own&&!live(h)&&!other&&(running()||g.phase==='ready'&&R.t>.5&&h!==g.it)){h===g.it?chases(h,b,dt):runs(h,b,dt)}
    if(s.faces>0&&(slow||b.speed>.35&&h!=='toy'))s.faces=0;
    if(s.faces>0&&own&&live(h)&&!other&&s.to!==null)b.heading+=turn(b.heading,s.to)*ease(dt,12)
  }
  function dodge(h){const s=st(h);s.dodges++;emit('dodge',at(h));if(h===me()&&live(h)&&s.dodges===2)emit('medal',{id:'tag-roll'})}
  // Does «it» touch somebody? Only on the screen where his body belongs.
  function touch(){
    const h=g.it,b=body(h),s=st(h);if(!b||!mine(h)||calm()||s.dizzy>0||s.slip>0||h==='toy'&&toy.down||h!=='toy'&&w.other(b))return;
    let best='',least=9;
    for(const q of runners()){const c=body(q),r=st(q);if(!c||r.roll||q!=='toy'&&w.other(c))continue;const d=gap(b,c);if(d<least&&touches(nav,w.roomOf,b,c,reach[h]+(s.leap?.26:0))){least=d;best=q}}
    if(best)pass(best,h)
  }
  function tick(dt,push,input){
    push2=input&&push>.3?input:null;
    if(!g.on)return;if(!R||rounds.now()!==R){finish();return}
    if(g.phase!=='ready'&&g.phase!=='run')return;
    g.time+=dt;g.clock=R.t;company();
    if(R.boss()){
      if(!g.it||team().indexOf(g.it)<0)appoint(g.it||'');
      share();
      // The chick on the other screens: where it runs, now and then.
      if(toy.on&&(g.time-toldToy>1.2||g.time-toldToy>.5&&abs(turn(toldWay,toy.heading))>.8)&&heroes.some(h=>h!==me()&&w.live(h)&&w.here(h))){toldToy=g.time;toldWay=toy.heading;tell(TOY,Math.round(toy.x*100),Math.round(toy.z*100),code(toy.heading),Math.round(toy.pace*100),+(toy.down>0))}
    }else{
      if(toy.on&&ghost){const k=ease(dt,3.5);toy.x+=(ghost.x-toy.x)*k;toy.z+=(ghost.z-toy.z)*k;toy.heading+=turn(toy.heading,ghost.a)*k;toy.pace=ghost.v;toy.key+=dt*4;ghost.x+=sin(ghost.a)*ghost.v*dt*.8;ghost.z+=cos(ghost.a)*ghost.v*dt*.8}
      // My own word about a touch has not reached the boss yet.
      if(g.it&&claimed&&R.extra&&Math.floor((R.extra-1)/8)<g.seq&&g.time-claimed>1.2){claimed=g.time;tell(TAG,g.seq,no(g.it),g.by?no(g.by):-1)}
    }
    for(const h of team())move(h,dt);
    if(running())touch();
    for(const h of R.players()){const b=w.body(h);if(b&&!w.other(b))pose(h,st(h),b,dt)}
  }

  // ---- The yellow button
  const offer=(id,label,icon,tap,hop=0)=>[{id,label,icon,at:w.lead(),range:9,bias:-9,hop,tap}],none=[];
  function offers(lead){
    if(!playing())return rounds.now()||rounds.why('tag')?none:[{id:'tag-call',label:'Догонялки!',icon:'tag-game',at:under,range:.95,bias:.1,tap:()=>rounds.start('tag')}];
    const m=me(),s=st(m),b=lead;if(!R.in(m)||g.phase!=='run'||busy(m)||s.rest>0||w.other(b))return none;
    if(m===g.it){
      const near=runners().some(h=>body(h)&&gap(body(h),b)<1.7);
      return calm()?none:offer('tag-leap','Цап!','tag-paw',()=>doLeap(m),near?2:0)
    }
    const q=body(g.it),d=q?gap(q,b):9;
    return d>3.3&&!s.faces?offer('tag-faces','Бе-бе-бе!','tag-tongue',()=>{faces(m);s.rest=1.6;tell(FACES,no(m))}):offer('tag-roll','Кувырок!','tag-roll',()=>doRoll(m,push2),d<1.8?2:0)
  }
  // ---- The lens: him who gets the bell, and the two of them when it goes over
  function view(){
    if(!playing())return null;const m=me(),b=w.lead();if(!R.in(m)||!b)return null;
    if(g.phase==='ready'&&m===g.it&&R.t<2.7){
      const q=memo.at===g.seq?memo.v:(memo.at=g.seq,memo.v=before(nav,b,m==='girl'?2:1.75,.45)),girl=m==='girl';
      return {x:q.x,y:(girl?1.42:.8)+.4*(1-min(1,q.d/1.4)),z:q.z,tx:b.x,ty:girl?1.16:.66,tz:b.z,fov:girl?60:58,time:.45}
    }
    const s=st(m);if(s.faces>.2&&s.lens&&m!==g.it){const l=s.lens,girl=m==='girl';return {x:l.x,y:(girl?1.3:.66)+.3*(1-min(1,l.d/1.3)),z:l.z,tx:b.x,ty:girl?1.1:.5,tz:b.z,fov:girl?54:56,time:.25}}
    const t=g.time-g.at,q=m===g.it?g.by:g.by===m?g.it:'';
    if(!q||t>1.35||g.phase!=='run')return null;
    const c=body(q);if(!c||gap(c,b)>2)return null;
    // From the side, both of them whole: the bell over the head belongs into the picture.
    if(memo.pair!==g.seq){const tall=m==='girl'||q==='girl';memo.pair=g.seq;memo.w=tall?aside(nav,b,c,{r:2.1,y:1.12,ty:.86,fov:54}):aside(nav,b,c)}return memo.w
  }
  return {g,round,offers,view,tick,body,toy,film:pose,
    has(b){if(!playing())return false;const h=heroOf(b);return !!h&&R.in(h)&&(busy(h)||g.phase==='ready'&&h===g.it&&R.t<3.2)},
    // Whoever has the bell is a little quicker, the longer he has it the more; and nobody is slower than Lili by birth.
    speed(){
      const m=me();if(!playing()||!R.in(m))return 1;
      return (m===g.it?2.46+min(.3,max(0,st(m).held-12)*.02):st(m).faces>0?1.6:max(2.3,paces[m]))/paces[m]
    },
    // A finger on him who runs: a leap at him, if he is near.
    tap(p,px){
      const m=me(),b=w.lead();if(!running()||m!==g.it||busy(m)||st(m).rest>0||calm())return false;
      const q=runners().find(h=>{const c=body(h);return c&&gap(c,b)<1.5&&px({x:c.x,y:c.y+.35,z:c.z})<60});if(!q)return false;
      b.heading=atan2(body(q).x-b.x,body(q).z-b.z);doLeap(m);return true
    },
    release(){const s=g.st[me()];if(s&&playing()){s.leap=s.roll=null;s.slip=0;s.dizzy=min(s.dizzy,.05)}},
    gone(h){const s=g.st[h];if(s){s.leap=s.roll=null;s.slip=s.faces=0}delete minds[h]},
    greet(){if(R&&R.boss()&&g.it)tell(TAG,g.seq,no(g.it),-1)},
    hear(from,n,a,b,c,d,e){
      if(n===TAG){if(playing()&&all[b]&&give(all[b],all[c]||'',a)&&R.boss())share();return}
      if(!playing())return;
      if(n===TOY){if(!R.boss()&&R.players().length===1){ghost={x:a/100,z:b/100,a:c/100,v:d/100};if(!toy.on){toy.appear(ghost);emit('toy',at('toy'))}toy.down=e?.8:0}return}
      const h=all[a];if(!h||!body(h)||mine(h)&&h!=='toy')return;
      if(n===LEAP)leap(h,b/100);else if(n===ROLL)roll(h,b/100);else if(n===SLIP)slip(h,'trip');else if(n===FACES)faces(h);else if(n===DODGE)dodge(h)
    }}
}
