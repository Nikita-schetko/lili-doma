// Building blocks and small things of the nursery. Rules only: no three, no page, no sound, Node plays them, see
// tests/home-tower.mjs and home-mischief.mjs. Models, pictures and sounds are in blocks-parts.js, the short films and
// the soft toys in prank.js.
//
// The tower: a toy helicopter carries the next cube to and fro over it, one press and the cube falls. Where it lies it
// lies. Neat: it rings, and three neat ones in a row are gold and straighten the whole tower a little. Crooked: the tower
// leans, and once the weight over some cube lies beside that cube it sways, holds its breath and comes down on everybody.
// Beside it: on his own head; the second one ends the game. Several build in turns. A friend without a player creeps up
// to it, or the robot: shout, or it comes down. A marble that is drawn back by hand, a robot that is wound up until it
// steams, one great leap: bang. Two soft toys fly at heads.
import {clamp,turn} from '../navigation.js';
import {makeFilms,makeToss,heroes,puss,gap,hands,flat as ground} from './prank.js';
const {PI,sin,cos,min,max,abs,hypot,atan2,floor,round,sqrt,sign}=Math,none=[];
export {heroes};
export const good=10;
export const blocksMedals=[
  {id:'blocks-tower',name:'Башня до неба',hint:'Построй башню в '+good+' этажей!',icon:'blocks-tower'},
  {id:'blocks-strike',name:'Страйк!',hint:'Сбей высокую башню шариком!',icon:'blocks-marble'},
  {id:'blocks-robot',name:'Главный механик',hint:'Заводи робота, пока пар не пойдёт! Три раза подряд!',icon:'blocks-robot'}
];
export const tower={x:8.15,z:-4.45,r:.18},most=18,size=.125,unit=size/18;
// Where one stands, and where he turns his chest: to the tower and half to the lens, so that one sees his face.
export const spots=[{x:8.78,z:-4.62,lx:8.10,lz:-3.80},{x:7.71,z:-4.80,lx:8.15,lz:-4.10},{x:8.86,z:-4.02,lx:8.15,lz:-4.20},{x:7.76,z:-3.84,lx:8.15,lz:-4.30}],box={x:7.15,z:-4.85};
// `sx,sz`: where the button for it is. `wx,wz`: there he winds it up or draws it back, beside it, so that one sees it.
export const homes=[{x:7.66,z:-5.10,sx:7.72,sz:-4.70,wx:8.07,wz:-4.89},{x:8.56,z:-5.06,sx:8.56,sz:-4.68,wx:9.03,wz:-4.88}],MARBLE=0,ROBOT=1;
export const toys=[{x:7.98,y:.02,z:-5.13,sx:8.04,sz:-4.88},{x:8.20,y:.02,z:-5.14,sx:8.18,sz:-4.88}];
export const STANDS=0,FELL=1,STRUCK=2,TIDY=3;
// How long it holds its breath, and when everything is back in the box.
export const breath=.95,over={[FELL]:4.9,[STRUCK]:4.0,[TIDY]:1.35};
const idx=h=>heroes.indexOf(h);

// ---- The tower is a list: how far each cube lies beside the one below, −9…9, nine is half a cube. The first one: beside
// the middle of the plate. A number on the way to the others may be a million at most and has two decimals: six cubes each.
export function pack(list){const out=[0,0,0];list.forEach((q,i)=>{out[floor(i/6)]+=(q+9)*Math.pow(19,i%6)});return out.map(v=>v/100)}
export const unpack=(three,n)=>Array.from({length:n},(_,i)=>floor(round(three[floor(i/6)]*100)/Math.pow(19,i%6))%19-9);
// How far the weight of all that lies over a cube is beside the middle of that cube, the worst of them all: ±1 is its edge.
export function strain(list){
  const x=[];let a=0,worst=0,sum=0;for(const q of list)x.push(a+=q);
  for(let k=x.length-1;k>0;k--){sum+=x[k];const c=(sum/(x.length-k)-x[k-1])/9;if(abs(c)>abs(worst))worst=c}
  return worst
}
// Neat; still on it, though it has to be pushed a little; how much more than the edge
// a tower bears; and after so many good ones the cube that fell beside it is forgotten.
export const limit=1.1,neat=2.5,rim=11.5,forgive=3;
// A strained tower leans as a whole, and that is where its top is.
export const tilt=list=>{const s=clamp(strain(list),-1.3,1.3);return .055*s*abs(s)};
export const middle=(list,i)=>{let a=0;for(let k=0;k<=i&&k<list.length;k++)a+=list[k];return a*unit+(i+.5)*size*sin(tilt(list))};
export const topX=list=>tower.x+(list.length?middle(list,list.length-1):0);

// ---- The flight: from the storey, a die and the seconds the same place on every screen. `x` beside the top of the tower.
export const come=.55,tired=6.0,spent=8.0;
export const height=n=>min(n*size+.30,2.27);
export function carry(n,die,t,o={}){
  const wide=min(.50,.215+.017*n),pace=(.150+.010*n+.0021*n*n)*(die>=100?.8:1),T=2*wide/pace,side=die%2?1:-1,k=die%100;
  let c=max(0,t-come),u=0;
  // From the ninth storey on it stops short now and then.
  for(let j=0;j<40;j++){
    const stop=n>=8&&(k*7+j*13)%10<4?.28+.44*((k*3+j*5)%2):0,rest=stop?.42:0;
    if(c>=T+rest){c-=T+rest;u++;continue}
    if(stop)c=c<stop*T?c:c<stop*T+rest?stop*T:c-rest;
    const e=c/T,way=.5*(2*e-1)-.5*cos(PI*e);o.x=side*(u%2?-1:1)*way*wide;break
  }
  const swing=n>=5?min(.052,.012+.006*(n-5)):0,s=sin(t*3.7+k);o.swing=swing*s/.20;
  // It comes down from above, not through the face of whoever stands there.
  if(t<come){const q=1-t/come;o.x-=side*q*q*.30;o.up=q*q*min(.85,2.5-height(n));o.swing=0}else{o.x+=swing*s*min(1,(t-come)*2);o.up=0}
  // The battery is nearly empty.
  o.weak=clamp((t-tired)/(spent-tired),0,1);return o
}

export function makeBlocks({w,nav,random=Math.random,pro,emit,tell,taken,heroOf}){
  // `list` how each cube lies, `gold` one bit for each.
  const tw={ord:0,n:0,list:[],gold:0,mode:STANDS,by:'',dir:0,t:9,at:-99,quiet:0,roared:true},flights=[],A={},C={};
  // Who has the cube in the air. `last`: who had one before him, `rest`: how long nobody has.
  const crane={ord:0,who:'',n:0,die:0,t:0,last:'',rest:0,owed:0,at:-99,x:0,y:0};
  // My own part in it. `over`: so long one still looks at the end of this go.
  const build={on:false,i:0,t:0,miss:0,calm:0,hand:0,over:0,end:'',left:-99,shut:false,hint:false,told:0,word:null,wait:0,medal:false};
  // Whoever stands at the tower: when I heard it last, and whether he has the cube.
  const team={};
  const runs=homes.map((h,i)=>({i,ord:0,on:0,x:h.x,z:h.z,a:0,p:0,t:99,at:-99,path:none,by:'',last:-1,bumped:0})),wind={i:-1,t:0,max:2.4,full:false},P={x:0,z:0,a:0,v:0};
  let time=0,said=0,pushed=0,thief={h:'',t:0,near:false,scared:false,next:11},row=0,into=-1,kick=0;
  const me=()=>w.me(),body=h=>w.body(h),mine=h=>{const b=body(h);return !!b&&!w.away(b)},live=h=>w.here(h)&&w.live(h),first=()=>heroes.filter(live)[0];
  const inside=b=>b.x>6.25&&b.x<10.05&&b.z<-1.3&&b.z>-5.4;
  const films=makeFilms({w,emit,tell,op:5,pose}),{begin,doing}=films;
  const toss=makeToss({w,nav,emit,tell,op:6,homes:toys,random,films,inside});
  const rank=o=>(floor(o.ord/4)+1)*4+max(0,idx(me())),keeper=o=>{const h=heroes[o.ord%4];return live(h)?h:first()};

  // ---- The tower
  const sayTower=()=>{const [a,b,c]=pack(tw.list);tw.at=time;tell(1,tw.ord,(tw.n+32*tw.gold)/100,a,b,c,tw.mode*4+max(0,idx(tw.by)),round(tw.dir*100)/100)};
  const top=()=>topX(tw.list);
  function setTower(list,gold,mode,by,dir){
    const n=list.length,was=tw.n,mood=tw.mode;tw.n=n;tw.list=list;tw.gold=gold;tw.by=by;tw.dir=dir;
    if(mode!==mood||mode===STANDS&&n!==was){tw.mode=mode;tw.t=0}
    if(mode===STANDS){
      tw.roared=true;
      if(n>was){
        if(build.on&&n>=good&&was<good)build.medal=true;
        const s=strain(list),at={n,q:list[n-1],s,h:by,gold:!!(gold>>(n-1)&1),x:top(),y:n*size+.02,z:tower.z};emit(n>=most?'done':'block',at);
        if(n>=most)for(const h of heroes)if(w.here(h)&&inside(body(h)))begin(h,'cheer')
      }
    }else if(mode!==mood){
      if(mode===TIDY){tw.roared=true;emit('tidy',{n,mode,h:by,x:tower.x,y:n*size*.5,z:tower.z});return}
      tw.roared=mode===FELL?false:(roar(),true);
      // It sways: nobody wants to look.
      if(mode===FELL){emit('sway',{n,h:by,x:tower.x,y:n*size,z:tower.z});for(const h of heroes){const b=body(h);if(b&&w.here(h)&&inside(b))begin(h,h===by?'wait':'hide')}}
    }
  }
  function roar(){
    emit('crash',{n:tw.n,mode:tw.mode,h:tw.by,x:tower.x,y:tw.n*size*.5,z:tower.z});
    for(const h of heroes){const b=body(h);if(!b||!w.here(h)||!inside(b)||h===tw.by&&tw.mode===STRUCK)continue;begin(h,tw.mode===FELL&&h===tw.by?'buried':tw.mode===FELL?'laugh':'oi')}
  }
  function own(list,gold,mode,by=me(),dir=0){tw.ord=rank(tw);setTower(list,gold,mode,by,dir);sayTower()}
  const stands=()=>tw.mode===STANDS&&tw.n>0;
  function strike(by,dir){if(!stands())return false;own(tw.list,tw.gold,STRUCK,by,dir);return true}

  // ---- The helicopter. One of those who build, the first one, gives the cubes out in turn; whoever has it tells where it falls.
  const builders=()=>heroes.filter(h=>team[h]&&w.here(h)&&live(h));
  const sayCrane=()=>{crane.at=time;tell(7,crane.ord,max(0,idx(crane.who)),crane.n,crane.die,crane.t)};
  function setCrane(who,n,die,t){crane.who=who;crane.n=n;crane.die=die;crane.t=t;crane.rest=0;crane.owed=0;emit('bring',{h:who,n})}
  function give(h){crane.ord=rank(crane);setCrane(h,tw.n,floor(random()*100)+(h===me()&&build.hint&&tw.n<3?100:0),0);sayCrane()}
  const hanging=(o=A)=>{carry(crane.n,crane.die,crane.t,o);o.x+=top();o.y=height(crane.n);return o};
  const mayDrop=()=>build.on&&!build.over&&crane.who===me()&&crane.n===tw.n&&tw.mode===STANDS&&crane.t>come*.9;
  function press(){
    if(!mayDrop())return false;
    const d=(hanging().x-top())/unit,q=abs(d)<=neat?0:abs(d)<=rim?clamp(round(d),-9,9):sign(d)*min(99,round(abs(d))),x=(A.x-tower.x)/unit;
    build.hand=1;tell(3,idx(me()),crane.n,x,q);let_(me(),crane.n,x,q);return true
  }
  // It falls straight down. Beside the tower it hits the edge or the floor, and from there it hops on his head.
  function let_(h,n,x,q){
    const b=body(h),miss=abs(q)>9,edge=abs(q)<18,y=height(n),to=!miss?n*size:edge&&n?n*size-.03:0;
    if(crane.who===h){crane.who='';crane.last=h;crane.rest=0;crane.owed=miss?0:n+1}
    flights.push({h,n,q,miss,edge:edge&&n>0,x:tower.x+x*unit,y,to,t:0,T:sqrt(2*(y-to)/9.8),own:h===me(),down:false,done:false,side:sign(q)||1});
    emit('let',{h,n,q,x:tower.x+x*unit,y,z:tower.z})
  }
  const arc=.55,gone=.55;
  function falling(dt){
    for(let i=flights.length;i--;){
      const f=flights[i];f.t+=dt;
      if(!f.down&&f.t>=f.T){f.down=true;if(f.miss)emit('beside',{h:f.h,edge:f.edge,x:f.x,y:f.to,z:tower.z});else if(f.own)landed(f)}
      if(f.miss&&!f.done&&f.t>=f.T+arc){f.done=true;const b=body(f.h);if(b){begin(f.h,'bonk');emit('own',{h:f.h,x:b.x,z:b.z})}if(f.own)missed()}
      if(f.t>f.T+(f.miss?arc+gone:.9)||!f.miss&&f.down&&(tw.n>f.n||tw.mode!==STANDS))flights.splice(i,1)
    }
  }
  function landed(f){
    const h=me();if(tw.mode!==STANDS||tw.n!==f.n||tw.n>=most)return;
    let list=tw.list.concat(f.q),gold=tw.gold;
    if(abs(strain(list))>limit){own(list,gold,FELL,h,strain(list)>0?PI/2:-PI/2);return}
    // Three neat ones since the last gold.
    let k=0;while(k<list.length&&list[list.length-1-k]===0&&!(gold>>(list.length-1-k)&1))k++;
    if(k>=3){gold+=1<<(list.length-1);list=list.map(q=>q>0?floor(q*.5):-floor(-q*.5)||0)}
    if(build.hint&&list.length>2)build.hint=false;
    if(++build.calm>=forgive)build.miss=0;
    own(list,gold,STANDS,h)
  }
  function missed(){if(!build.on||build.over)return;build.calm=0;build.miss++;if(build.miss>=2)result(tw.n,2.2,'miss')}
  // This go is over: how high it has been. `look`: so long he still stands there.
  function result(n,look,why=''){
    if(build.end)return;build.end=why||'top';build.over=look;build.shut=why==='miss';const best=!!pro&&pro.record('blocks-tower',n);build.word={n,record:best&&n>1,why:build.end};build.wait=why==='fell'?breath+.55:.1
  }
  function craning(dt){
    crane.t+=dt;
    for(const h in team)if(h!==me()&&time-team[h].t>5||!w.here(h)||!live(h))delete team[h];
    const all=builders();
    // My go ends with the tower, whoever has brought it down. A new one may begin while the cubes still lie about.
    if(build.on&&!build.end&&(tw.mode===FELL||tw.mode===STRUCK)&&build.t>tw.t)result(tw.mode===FELL?tw.n-1:tw.n,tw.mode===FELL?breath+2.5:2.3,tw.mode===FELL?'fell':'struck');
    // Up to the ceiling: that was all of them who built it, not only he who laid the last one.
    if(build.on&&!build.end&&tw.mode===STANDS&&tw.n>=most){if(build.t>tw.t)result(tw.n,0);else leave()}
    if(all[0]!==me()){return}
    const c=crane.who,lost=!c||all.indexOf(c)<0||crane.n!==tw.n||c!==me()&&!team[c].has&&crane.t>2.6;
    if(tw.mode!==STANDS||tw.n>=most||!lost){crane.rest=0;return}
    crane.rest+=dt;const busy=flights.some(f=>f.miss||!f.down);
    if(busy||crane.rest<(crane.owed>tw.n?1.6:.22))return;
    const ready=all.filter(h=>!team[h].idle);if(!ready.length)return;
    let i=ready.indexOf(crane.last);give(ready[(i+1)%ready.length])
  }

  // ---- Building
  const freeSpot=()=>{const others=heroes.filter(h=>h!==me()&&w.here(h)).map(body);const i=spots.findIndex(s=>nav.valid(s.x,s.z,.25)&&!others.some(b=>gap(b,s)<.40));return i<0?0:i};
  const present=()=>{build.told=1.5;team[me()]={t:time,has:crane.who===me()?1:0,idle:!!build.over};tell(8,idx(me()),build.over?2:1,team[me()].has)};
  function enter(i){
    Object.assign(build,{on:true,i,t:0,miss:0,calm:0,hand:0,over:0,end:'',word:null,hint:!!pro&&pro.best('blocks-tower')===null});
    // The last go has ended with two cubes beside it: a new one begins with a new tower.
    if(build.shut&&stands()&&!builders().length)own(tw.list,tw.gold,TIDY);
    build.shut=false;present();emit('enter',{})
  }
  // The medal waits for the end: it would fly in right before the next cube.
  function leave(){if(!build.on)return;build.on=false;if(build.medal){build.medal=false;emit('medal',{id:'blocks-tower'})}build.left=time;delete team[me()];if(crane.who===me())crane.who='';tell(8,idx(me()),0,0);const b=body(me());if(b&&!w.away(b)&&!b.air)b.y=b.floor=nav.move(b,0,0)}
  // A friend without a player does not stand before the lens: he sits on the other side of the tower and looks on.
  let looks=0;
  function company(dt){
    if((looks-=dt)>0||tw.mode!==STANDS)return;looks=.4;if(!builders().length)return;
    for(const h of heroes){
      const b=body(h);if(h===me()||!b||!w.here(h)||!w.alone(b)||w.other(b)||w.aide.busy(h)||thief.h===h||taken(b)||gap(b,tower)>6.5)continue;
      const others=heroes.filter(q=>q!==h&&w.here(q)).map(body),s=[spots[1],{x:9.20,z:-4.82,lx:8.3,lz:-4.0},spots[0],spots[3]].find(s=>!others.some(q=>gap(q,s)<.40))||spots[3];
      w.aide.start(function*(k){
        try{
          yield* k.bring(b,s,2.2,.12,9);yield* k.look(b,{x:s.lx,z:s.lz},.2);
          // Who builds may have come to this very place meanwhile: then he looks for another one.
          for(let t=0;t<80&&(builders().length||tw.mode!==STANDS)&&!builders().some(q=>gap(body(q),s)<.40);){const dt=yield;t+=dt;k.face(b,{x:s.lx,z:s.lz},dt);k.rest(b,dt);w.mime(b,{sit:h==='girl'?0:1,hx:-min(.6,.12+.05*tw.n),wide:.3,wag:.6})}
        }finally{w.mime(b,null)}
      },h,{name:'blocks-watch'})
    }
  }
  // Two have run to the same place at the same time: the later one in the list of heroes takes the next free one.
  function apart(){
    const s=spots[build.i],h=me();if(!heroes.some(q=>idx(q)<idx(h)&&team[q]&&w.here(q)&&gap(body(q),s)<.30))return;
    let best=-1,d=9;spots.forEach((p,i)=>{if(i===build.i||!nav.valid(p.x,p.z,.25)||heroes.some(q=>q!==h&&w.here(q)&&gap(body(q),p)<.40))return;const g=gap(p,s);if(g<d){d=g;best=i}});if(best>=0)build.i=best
  }
  let coming=false;
  const toBuild=function*(k){const b=w.lead(),i=freeSpot(),s=spots[i];coming=true;try{if(!(yield* k.bring(b,s,2.2,.10,9))&&gap(b,s)>.5)return;yield* k.look(b,{x:s.lx,z:s.lz},.16);into=i}finally{coming=false}};
  // One great leap through it.
  const charge=function*(k){
    const b=w.lead(),h=me();leave();let a=atan2(b.x-tower.x,b.z-tower.z),at={x:tower.x+sin(a)*1.0,z:tower.z+cos(a)*1.0};if(!nav.valid(at.x,at.z,.25)){at={x:8.15,z:-3.45};a=0}
    yield* k.bring(b,at,2.4,.12,4);yield* k.look(b,tower,.12);if(!stands())return;begin(h,'charge',true);yield* k.wait(.44);
    const x=b.x,z=b.z;let hit=false;
    try{yield* k.wait(.42,u=>{b.x=x+(tower.x-x)*u*.82;b.z=z+(tower.z-z)*u*.82;b.y=ground+.34*4*u*(1-u);b.speed=.8;if(!hit&&u>.55){hit=true;strike(h,atan2(tower.x-x,tower.z-z))}})}
    finally{b.y=ground;b.speed=0;if(!nav.valid(b.x,b.z,.24)){b.x=x;b.z=z}b.floor=nav.move(b,0,0)}
    yield* k.wait(.3);begin(h,'laugh',true);yield* k.wait(.4)
  };

  // ---- The thief: a friend without a player who cannot bear that something stands
  function creeping(dt){
    const t=thief;if(t.robot){const r=runs[ROBOT];if(r.on!==4||!rolling(r)||!stands())t.robot=t.near=false;return}if(t.h){t.t+=dt;if(!w.aide.busy(t.h)&&t.t>.3){t.h='';t.near=false;t.next=13+random()*9}return}
    if(!build.on||tw.n<4||tw.n>=most||!stands())return;if((t.next-=dt/max(1,builders().length))>0)return;
    const can=h=>h!==me()&&w.here(h)&&w.alone(body(h))&&!w.other(body(h))&&(!w.aide.busy(h)||w.aide.name(h)==='blocks-watch')&&(w.aide.busy(h)||!taken(body(h))),h=heroes.find(h=>puss(h)&&can(h))||heroes.find(can);
    // Nobody else at home: the robot does it.
    if(!h){const r=runs[ROBOT];if(r.on){t.next=5;return}const p=homes[ROBOT];start(r,4,p.x,p.z,atan2(tower.x-p.x,tower.z-p.z),6);t.robot=t.near=true;t.next=16+random()*9;emit('sneak',{h:'robot',x:p.x,z:p.z});return}
    t.scared=false;t.near=false;if(w.aide.name(h)==='blocks-watch')w.aide.stop(h);
    if(w.aide.start(function*(k){
      const b=body(h),from={x:9.0,z:-3.3};yield* k.bring(b,from,2.4,.2,9);if(!stands())return;t.near=true;emit('sneak',{h,x:b.x,z:b.z});
      for(let s=0;s<4.2&&gap(b,tower)>.48&&!t.scared&&stands();){const dt=yield;s+=dt;w.mime(b,{bow:.55,hx:-.1,wide:.6,wag:.4});k.go(b,tower,s%1.1<.7?.52:.0001,dt,.42)}
      w.mime(b,null);t.near=false;
      if(t.scared){begin(h,'oi',true);emit('shoo',{h,x:b.x,z:b.z});w.leap(b);yield* k.wait(.5);yield* k.bring(b,{x:8.6,z:-2.1},3.2,.2,4);begin(h,'sly',true);yield* k.wait(1.5);return}
      if(!stands())return;yield* k.look(b,tower,.1);begin(h,'flick',true,.4);yield* k.wait(.22);strike(h,atan2(tower.x-b.x,tower.z-b.z));yield* k.wait(1);begin(h,'sly',true);yield* k.wait(1.6)
    },h,{name:'blocks-thief'})){t.h=h;t.t=0}else t.next=4
  }
  function shoo(){if(!thief.near)return false;if(thief.robot){const r=runs[ROBOT],p=where(r,{});thief.robot=thief.near=false;start(r,5,p.x,p.z,atan2(p.x-tower.x,p.z-tower.z),2.2);emit('shoo',{h:'robot',x:p.x,z:p.z});return true}if(!thief.h)return false;thief.scared=true;return true}

  // ---- Things that run by themselves: from the same four numbers the same way on every screen
  function trace(r){
    const out=[],dt=1/30;let {x,z,a}=r,v=r.i===MARBLE?r.p:r.on===3?1.3:r.on===5?.9:r.on===4?.15:.42;const wide=r.i===MARBLE?.06:.12,room=(x,z)=>x>6.3&&x<10&&z<-1.45&&z>-5.32,ok=(x,z)=>room(x,z)&&nav.valid(x,z,wide),long=r.i===MARBLE?7:r.p;
    let dx=sin(a),dz=cos(a);
    for(let t=0;t<long;t+=dt){
      out.push([x,z,atan2(dx,dz),v]);
      if(r.i===MARBLE){v=max(0,v-dt*(.18+.42*v));if(v<.05)break;const nx=x+dx*v*dt,nz=z+dz*v*dt;if(ok(nx,nz)||t<.5&&!ok(x,z)&&room(nx,nz)){x=nx;z=nz}else{if(!ok(nx,z))dx=-dx;if(!ok(x,nz))dz=-dz;v*=.86}}
      else{
        if(r.on===3){const b=atan2(dx,dz)+dt*(5*sin(t*4));dx=sin(b);dz=cos(b)}
        const nx=x+dx*v*dt,nz=z+dz*v*dt;if(ok(nx,nz)||t<1&&!ok(x,z)&&room(nx,nz)){x=nx;z=nz}else{const b=atan2(dx,dz)+1.9;dx=sin(b);dz=cos(b)}
      }
    }
    out.push([x,z,atan2(dx,dz),0]);return out
  }
  function where(r,o=P){
    if(!r.on){o.x=homes[r.i].x;o.z=homes[r.i].z;o.a=0;o.v=0;return o}
    const u=min(r.path.length-1,r.t*30),i=floor(u),p=r.path[i],q=r.path[min(r.path.length-1,i+1)],k=u-i;o.x=p[0]+(q[0]-p[0])*k;o.z=p[1]+(q[1]-p[1])*k;o.a=p[2];o.v=u>=r.path.length-1?0:p[3];return o
  }
  const rolling=r=>!!r.on&&r.t*30<r.path.length-1;
  const sayRun=r=>{r.at=time;tell(2,r.i,r.ord,r.on,r.x,r.z,r.a,r.p)};
  function setRun(r,on,x,z,a,p){const was=r.on;r.on=on;r.x=x;r.z=z;r.a=a;r.p=p;r.t=0;r.bumped=.3;r.path=on?trace(r):none;r.fell=false;r.crashed=false;emit(on?'run':'home',{i:r.i,on,was,x,z,p})}
  // The robot: 1 it walks and dances at the end, 2 hardly wound up, 3 overwound, 4 on the sly to the tower, 5 off with a fright.
  const cut=v=>round(v*1000)/1000;
  function start(r,on,x,z,a,p){r.ord=rank(r);setRun(r,on,cut(x),cut(z),cut(a),cut(p));sayRun(r)}
  function running(dt){
    for(const r of runs){
      r.t+=dt;if(!r.on)continue;const p=where(r),go=rolling(r);r.bumped-=dt;
      // It runs into the tower. He who has set it going says so.
      if(go&&stands()&&!r.crashed&&r.on!==5&&hypot(p.x-tower.x,p.z-tower.z)<(r.i===MARBLE?.17:.21)&&(r.i===MARBLE?p.v>.35:true)){r.crashed=true;if(keeper(r)===me()){const n=tw.n;strike(me(),p.a);if(r.i===MARBLE&&n>=5)emit('medal',{id:'blocks-strike'})}}
      if(!go&&!r.fell){r.fell=true;emit(r.i===MARBLE?'rest':'stop',{on:r.on,x:p.x,z:p.z});if(r.i===ROBOT&&r.on===1)for(const h of heroes)if(w.here(h)&&inside(body(h))&&!doing[h]&&!build.on)begin(h,'cheer')}
      if(r.bumped<=0)for(const h of heroes){
        const b=body(h);if(!b||!mine(h)||!w.here(h)||w.other(b)||b.y>.12||r.by===h&&r.t<1.4)continue;const d=hypot(p.x-b.x,p.z-b.z);
        // Whoever runs into the marble kicks it on.
        if(r.i===MARBLE&&d<.23&&(b.pace>.3||p.v>.3)&&kick<=0){kick=.35;start(r,1,p.x,p.z,atan2(p.x-b.x,p.z-b.z)+(random()-.5)*.3,min(3.4,1.3+.55*(b.pace||0)));begin(h,'bump',true);break}
        if(r.i===ROBOT&&go&&d<.30&&!doing[h]&&!(h===me()&&build.on)){r.bumped=2.2;begin(h,'whoops',true);break}
      }
      if(!go&&r.t*30>r.path.length+(r.i===MARBLE?420:170)&&keeper(r)===me())start(r,0,homes[r.i].x,homes[r.i].z,0,0)
    }
    kick=max(0,kick-dt)
  }
  // Friends run after it, one behind the other.
  function follow(r){
    let n=0;for(const h of heroes){
      const b=body(h);if(!b||h===me()||!w.alone(b)||w.other(b)||taken(b)||w.aide.busy(h)||gap(b,homes[0])>6.5)continue;const far=r.i===MARBLE?.12:.55+.5*n++;
      w.aide.start(function*(k){for(let t=0;t<8&&rolling(r);){const dt=yield;t+=dt;const p=where(r,{});if(r.i===ROBOT){p.x-=sin(p.a)*far;p.z-=cos(p.a)*far}k.go(b,p,r.i===MARBLE?2.7:1.5,dt,.08)}begin(h,'laugh',true);yield* k.wait(1.2)},h,{name:'blocks-follow'})
    }
  }
  // No scale anywhere: the robot trembles, hops and steams the more it is wound up, and one has to let go before the
  // spring jumps out. The marble one draws back with the paw: how far it lies back is how hard it runs.
  const steam=()=>wind.max-.75,drawn=()=>wind.i===MARBLE?min(1,wind.t/.95):0;
  const winder=i=>({down(){if(runs[i].on)return;wind.i=i;wind.t=0;wind.max=i===ROBOT?1.9+random()*.8:2.8},up(){
    if(wind.i!==i)return;const t=wind.t,full=wind.max;wind.i=-1;const r=runs[i],h=me(),b=body(h);if(!b||r.on||t<.09)return;
    if(i===ROBOT){
      const on=t>=full?3:t<.55?2:1,best=on===1&&t>=full-.75;row=best?row+1:0;if(row>=3){row=0;emit('medal',{id:'blocks-robot'})}
      start(r,on,homes[i].x,homes[i].z,-.35+random()*.7,on===1?4+7*t/full:on===2?1.6:3.4);r.by=h;begin(h,on===1?'laugh':on===2?'shrug':'oi',true);if(on===1)follow(r)
    }else{
      // Held too long it slips out of the paw.
      const u=min(1,t/.95),slips=t>=full,a=stands()?atan2(tower.x-homes[0].x,tower.z-homes[0].z)+(slips?.5:(random()-.5)*.04):2.2+.9*u;
      start(r,1,homes[0].x,homes[0].z,a,slips?1.0:.4+2.6*u*u);r.by=h;begin(h,slips?'oi':'flick',true,.12);follow(r)
    }}});
  const winders=[winder(0),winder(1)];

  function pose(h,f,d,b){
    const girl=h==='girl',dog=h==='dog';
    if(h===me()&&build.on){
      // He follows the cube with his eyes, and at the word his paw goes up.
      const v=build.hand,s=strain(tw.list),scared=stands()&&abs(s)>.6?min(1,(abs(s)-.6)*2.6):0,has=crane.who===h;
      const eye=b.y+(girl?1.15:dog?.62:.36),y=(has?height(crane.n):tw.n*size)+.06,x=has?hanging(C).x:top(),far=hypot(x-b.x,tower.z-b.z)||.3;
      f.hx=-min(girl?.62:.75,max(-.3,atan2(y-eye,far)*.8));f.hy=clamp(turn(b.heading,atan2(x-b.x,tower.z-b.z)),-.9,.9)*.75;f.wide=.35+.65*scared;f.wag=1;
      if(girl){f.right=1;f.rx=-.10-.06*v;f.ry=.92+.42*v;f.rz=.24+.10*v;f.flat=v>.3?1:0;f.left=1;f.lx=.10;f.ly=.90;f.lz=.22;f.squash=.12*v}
      else if(dog){f.paw=v;f.px=.02;f.py=.30;f.pz=.36;f.mouth=.14+.2*v;f.squash=.14*v}
      else{f.sit=1-v;f.rear=.5*v;f.paw=v;f.px=0;f.py=.34;f.pz=.22}
      if(scared&&!d){f.mouth=max(f.mouth,.35*scared);f.hz=.10*sin(time*9)*scared}
      return true
    }
    if(h===me()&&wind.i>=0){const s=sin(wind.t*(10+4*wind.t)),k=drawn();if(girl){f.lean=.8-.15*k;hands(f,.07,.38+.03*s,.38-.12*k);f.hx=.2;f.wide=.4}else{f.bow=.6;f.paw=1;f.px=.05*s;f.py=.12;f.pz=.32-.10*k;f.wag=1;f.wide=.4}return true}
    const o=toss.held(h);if(o){if(girl){f.right=f.left=1;f.rx=-.09;f.lx=.09;f.ry=f.ly=.86;f.rz=f.lz=.24}else{f.mouth=.28;f.hx=-.14;f.wag=1;f.hz=.12*sin(time*9)*min(1,b.pace)}return true}
    return false
  }

  function tick(dt,push=0){
    time+=dt;tw.t+=dt;const h=me(),b=body(h);
    if(build.on){
      if(!b||w.away(b)||w.other(b)||w.busy()||taken(b))leave();
      else{
        apart();const s=spots[build.i];build.t+=dt;b.speed=b.pace=0;if(!b.air){b.x+=(s.x-b.x)*min(1,dt*9);b.z+=(s.z-b.z)*min(1,dt*9);b.y=b.floor=ground}b.heading+=turn(b.heading,atan2(s.lx-b.x,s.lz-b.z))*min(1,dt*9);
        build.hand=max(0,build.hand-dt*2.2);
        // Nobody presses: the battery goes flat over there at the side, and the cube with it.
        if(mayDrop()&&crane.t>spent&&!thief.near&&(abs(hanging().x-top())>.15||crane.t>spent+4))press();
        // The word about it comes when the noise is over.
        if(build.word&&(build.wait-=dt)<=0){const q=build.word;build.word=null;emit('result',q)}
        if(build.over>0&&(build.over-=dt)<=0){build.over=0;leave()}
        // The flag is up, and he only stands there.
        else if(build.end==='top'&&tw.t>14)leave();
        pushed=push>.5?pushed+dt:0;if(pushed>.22){pushed=0;leave()}
        if(build.on&&(build.told-=dt)<=0)present()
      }
    }
    if(tw.mode===FELL&&!tw.roared&&tw.t>=breath){tw.roared=true;roar()}
    falling(dt);craning(dt);company(dt);
    if(wind.i>=0){
      wind.t+=dt;const p=homes[wind.i];if((wind.t%.16)<dt)emit(wind.i===ROBOT?'click':'aim',{x:p.x,z:p.z,n:floor(wind.t/.16)});if(wind.i===ROBOT&&wind.t>steam()&&(wind.t%.22)<dt)emit('steam',{x:p.x,z:p.z});
      if(b&&!w.away(b)&&!b.air&&w.kit.go(b,{x:p.wx,z:p.wz},2.3,dt,.05))w.kit.face(b,p,dt,12);
      if(!w.hold.on||runs[wind.i].on)wind.i=-1;else if(wind.t>=wind.max)winders[wind.i].up()
    }
    creeping(dt);running(dt);toss.tick(dt);
    if(tw.ord&&keeper(tw)===h){
      if(tw.mode!==STANDS&&tw.t>over[tw.mode])own([],0,STANDS);
      const near=heroes.some(g=>live(g)&&body(g)&&hypot(body(g).x-tower.x,body(g).z-tower.z)<4);tw.quiet=near||!tw.n?0:tw.quiet+dt;if(tw.quiet>26&&stands()){tw.quiet=0;own(tw.list,tw.gold,TIDY)}
    }
    if((said-=dt)<=0){
      said=1.4;const list=[tw,crane].concat(runs).filter(o=>o.ord&&keeper(o)===h&&(o===tw?tw.n>0||time-o.at<9:o===crane?!!crane.who:o.on||time-o.at<9)&&!(o!==tw&&o!==crane&&rolling(o)&&time-o.at<2)).sort((a,b)=>(a.heard||0)-(b.heard||0))[0];
      if(list){list.heard=time;const at=list.at;if(list===tw)sayTower();else if(list===crane)sayCrane();else sayRun(list);list.at=at}
    }
    films.dress(dt)
  }

  // Heard the moment the finger comes down.
  const put={id:'blocks-put',label:'Отпускай!',icon:'blocks-drop',at:null,hop:0,hold:{down:press}},bang={id:'blocks-bang',label:'Бабах!',icon:'blocks-bang',at:null,hop:1,soft:false,scene:charge},cry={id:'blocks-shoo',label:'Кыш!',icon:'blocks-cat',at:null,hop:3,soon:true,tap(){emit('voice',{h:me()});shoo()}};
  const play=(scene,name)=>w.play(scene,{soft:true,name}),wide=()=>g.now.aspect>=1;
  // May one begin: also while the cubes of the last go still lie about.
  const open=()=>tw.mode===STANDS?tw.n<most:tw.mode===TIDY||tw.t>(tw.mode===FELL?breath:0)+1.6;
  function offers(b){
    // As long as he holds it the button stays the same, though he has stepped beside it.
    if(wind.i>=0)return [{id:wind.i===ROBOT?'blocks-robot':'blocks-marble',label:wind.i===ROBOT?'Заведи!':stands()?'Тяни!':'Шарик!',icon:wind.i===ROBOT?'blocks-robot':'blocks-marble',at:b,range:9,bias:-8,soon:true,hold:winders[wind.i]}];
    if(!inside(b)&&!toss.held(me())||b.y>.35||w.other(b))return none;const out=toss.offers(b,'Возьми!','blocks-bear');if(toss.held(me()))return out;
    // Where he has just built: once more, before the robot beside him.
    const again=time-build.left<9&&gap(b,spots[build.i])<.45;
    if(open())out.push({id:'blocks-build',label:again?'Ещё раз!':'Строить!',icon:'blocks-tower',at:{x:tower.x,z:tower.z+.5},range:again?1.5:1.05,bias:again?-3:0,soft:true,scene:toBuild});
    if(tw.mode===STANDS&&tw.n>=3&&time-build.left>.6)out.push(Object.assign({},bang,{at:tower,range:1.7,bias:tw.n>=most?-.4:.42}));
    if(!runs[0].on)out.push({id:'blocks-marble',label:stands()?'Тяни!':'Шарик!',icon:'blocks-marble',at:{x:homes[0].sx,z:homes[0].sz},range:.55,bias:0,hold:winders[0]});
    if(!runs[1].on)out.push({id:'blocks-robot',label:'Заведи!',icon:'blocks-robot',at:{x:homes[1].sx,z:homes[1].sz},range:.55,bias:0,hold:winders[1]});
    return out
  }
  const shot={x:0,y:0,z:0,tx:0,ty:0,tz:0,fov:56,time:.7,follow:4,yaw:0};
  const g={inside(){const b=body(me());return !!b&&inside(b)},bodyOf:body,tw,build,crane,team,runs,flights,wind,thief,toss,doing,where,rolling,trace,stands,top,hanging,drawn,steam,mayDrop,press,setAll:own,now:{aspect:1.33},get time(){return time}};
  return Object.assign(g,{offers,
    tick(dt,push,input){if(into>=0){const i=into;into=-1;if(!taken(w.lead())&&!w.busy())enter(i)}tick(dt,push,input)},
    has:b=>build.on&&heroOf(b)===me(),busy:()=>build.on,steer:()=>build.on||wind.i>=0,
    prompt(){
      if(!build.on)return null;const b=body(me());
      if(build.end&&build.end!=='top')return null;
      if(thief.near){const h=me();cry.at=b;cry.label=h==='dog'?'Гав!':h==='girl'?'Кыш!':'Мяу!';cry.icon=thief.robot?'blocks-robot':thief.h==='dog'?'blocks-dog':'blocks-cat';return cry}
      if(tw.mode===STANDS&&tw.n>=most){bang.at=b;return Object.assign({},bang,{scene:undefined,tap(){leave();play(charge,'blocks-bang')}})}
      // It is somebody else's turn.
      if(tw.mode!==STANDS||crane.who!==me()&&(crane.who||builders().length>1))return null;
      // The first time the button hops when it is time.
      put.at=b;put.hop=build.hint&&mayDrop()&&abs(hanging().x-top())<.055?3:0;return put
    },
    // The whole picture is that button, too.
    // It has it until the noise is over as well: a finger that is still there or drums on would send him away under the
    // cubes, without a word how high it has been.
    finger(phase){if(!build.on||build.end==='top'&&tw.t>1.5)return false;if(phase===0&&!build.end&&!shoo())press();return true},
    view(){
      // Whoever has built or struck it sees it come down, too.
      const b=body(me()),falls=(tw.mode===FELL||tw.mode===STRUCK)&&tw.t<(tw.mode===FELL?breath+2.4:2.4)&&!!b&&inside(b)&&(tw.by===me()||build.on||time-build.left<9||gap(b,tower)<1.6),leaps=!!b&&w.busy()&&doing[me()]&&doing[me()].kind==='charge';
      const by=i=>wind.i===i||!!runs[i].on&&runs[i].t<1.7&&runs[i].by===me(),rolls=by(MARBLE),winds=by(ROBOT),n=tw.n,W=wide(),low=g.now.aspect>1.7;
      if(!build.on&&!falls&&!leaps&&!winds&&!(stands()&&rolls))return null;
      // From the side: one sees how the key turns, how far the marble is drawn back, and the paw.
      if(winds&&!build.on&&!falls)return Object.assign(shot,W?{x:8.50,y:.68,z:-3.40,tx:8.74,ty:low?.32:.26,tz:-4.95,fov:low?50:46}:{x:8.55,y:.78,z:-3.10,tx:8.76,ty:.10,tz:-4.95,fov:60});
      if(rolls&&!build.on&&!falls)return Object.assign(shot,W?{x:7.62,y:.88,z:-3.20,tx:7.92,ty:.26+.035*n,tz:-4.85,fov:47+n}:{x:7.68,y:.98,z:-2.85,tx:7.95,ty:.12+.035*n,tz:-4.85,fov:58+n*.6});
      const at=build.on?spots[build.i]:b;
      // At the end near to his face; before that wide enough for all that comes down.
      if(build.on&&(build.end==='fell'||build.end==='miss')&&(build.end==='miss'?build.over<1.9:tw.t>breath+.75)){const girl=me()==='girl';return Object.assign(shot,{x:at.x+(8.3-at.x)*.35,y:girl?1.0:.72,z:at.z+(W?1.75:2.15),tx:at.x+(8.15-at.x)*(W?.16:.05),ty:(girl?.62:.34)+(low?.30:0),tz:at.z,fov:W?low?52:46:54})}
      const up=n*size;
      if(falls||leaps)return Object.assign(shot,W?{x:8.42,y:1.05+.25*up,z:-1.72,tx:8.34,ty:.42+.32*up,tz:-4.4,fov:44+5*up}:{x:8.36,y:1.1+.2*up,z:-1.62,tx:8.36,ty:.30+.25*up,tz:-4.4,fov:62});
      // The lens climbs with the tower and looks down a little: the shadow of the cube lies on the topmost one.
      // The lamp hangs in the middle of the room: the higher the tower, the more the lens looks past it from the side.
      // The last storeys are as high as the lamp: from above it would hide a third of the flight, so the lens looks up under it.
      const past=clamp((n-5)/6,0,1),left=build.i%2?.15:0,under=clamp((n-12)/2,0,1);
      return Object.assign(shot,W?{x:8.40+.60*past-.35*under,y:min(2.4,1.12+.74*up)-1.1*under,z:-1.72-.42*past+.35*under,tx:8.38-.02*past,ty:.50+.53*up-.06*under,tz:-4.45,fov:35+10*up}:{x:8.34+.66*past-left-.35*under,y:min(2.4,1.2+.70*up)-1.1*under,z:-1.62-.42*past+.35*under,tx:8.34-.04*past-left,ty:.34+.46*up,tz:-4.45,fov:58+5*up})
    },
    things(){
      const list=[];if(w.room()!=='playroom')return list;
      if(tw.mode===STANDS)list.push({x:tw.n?tower.x:box.x,y:tw.n?tw.n*size*.6:.15,z:tw.n?tower.z:box.z,r:46,tap(){w.send({x:8.15,z:-3.5},()=>{if(!w.busy()&&!build.on){if(tw.n>=most)play(charge,'blocks-bang');else play(toBuild,'blocks-build')}})}});
      runs.forEach((r,i)=>{if(!r.on)list.push({x:r.x,y:.12,z:r.z,r:36,tap(){w.send({x:homes[i].sx,z:homes[i].sz},()=>{winders[i].down();wind.t=i===ROBOT?1.4:.8;winders[i].up()})}})});
      if(!toss.held(me()))for(const o of toss.items)if(o.kind===0||o.kind===3){const s=toys[o.i],at=o.kind?{x:o.x,z:o.z+.34}:{x:s.sx,z:s.sz};list.push({x:o.kind?o.x:s.x,y:.1,z:o.kind?o.z:s.z,r:36,tap(){w.send(nav.valid(at.x,at.z,.252)?at:{x:o.x+.34,z:o.z},()=>{if(gap(w.lead(),o)<.95)toss.take(me(),o)})}})}
      return list
    },
    tap(){if(!build.on||build.end)return false;return true},
    menu:()=>[{id:'blocks-tower',title:'Башня',icon:'blocks-tower',at:{x:8.15,z:-3.5},then(){if(!build.on&&!w.busy()&&open())play(toBuild,'blocks-build');else if(!build.on&&!w.busy()&&stands())play(charge,'blocks-build')}},
      {id:'blocks-robot',title:'Заводной робот',icon:'blocks-robot',at:{x:homes[1].sx,z:homes[1].sz}}],
    jump(){if(!build.on)return false;leave();return true},
    voice(){shoo();return false},
    // On the way to a game nobody picks up the hare that lies on the rug.
    full:()=>!!toss.held(me())||build.on||!!w.ordered()||w.busy()&&coming,
    speed:()=>doing[me()]&&(doing[me()].kind==='slip'||doing[me()].kind==='bonk'||doing[me()].kind==='buried')?.25:1,
    lumps:()=>stands()?[{x:tower.x,z:tower.z,r:tower.r}]:none,
    release(){leave();wind.i=-1;into=-1},
    gone(h){films.drop(h);toss.gone(h);delete team[h]},
    greet(){if(tw.ord&&keeper(tw)===me())sayTower();if(crane.who&&crane.ord&&keeper(crane)===me())sayCrane();for(const r of runs)if(r.ord&&keeper(r)===me())sayRun(r);toss.greet();if(build.on)present()},
    hear(from,op,a,b,c,d,e,f,goal){
      if(op===5){films.hear(from,a,b,c);return}
      if(op===6){toss.hear(a,b,c,d,e,f,goal);return}
      if(op===1){
        const both=round(b*100),n=both%32,mode=floor(f/4);
        if(!(a>tw.ord)){if(a<tw.ord&&keeper(tw)===me()&&time-tw.at>.6)sayTower();return}
        if(!(both>=0&&n<=most)||!(c>=0&&d>=0&&e>=0)||!(mode>=0&&mode<=3))return;tw.ord=a;setTower(unpack([c,d,e],n),floor(both/32),mode,heroes[f%4]||from,goal||0)
      }else if(op===2){
        const r=runs[a];if(!r)return;if(!(b>r.ord)){if(b<r.ord&&keeper(r)===me()&&time-r.at>.6)sayRun(r);return}r.ord=b;setRun(r,clamp(c|0,0,5),d,e,f,clamp(goal,0,12))
      }else if(op===3){
        const h=heroes[a];if(h&&h!==me()&&body(h)&&b>=0&&b<most&&abs(c)<200&&!flights.some(q=>q.h===h&&q.t<.3))let_(h,b,c,d)
      }else if(op===7){
        if(!(a>crane.ord)){if(a<crane.ord&&keeper(crane)===me()&&crane.who&&time-crane.at>.6)sayCrane();return}
        if(!heroes[b]||!(c>=0&&c<most)||!(e>=0))return;crane.ord=a;setCrane(heroes[b],c,d,e)
      }else if(op===8){
        const h=heroes[a];if(!h||h===me())return;if(b)team[h]={t:time,has:c,idle:b===2};else{delete team[h];if(crane.who===h)crane.who=''}
      }
    }
  })
}
