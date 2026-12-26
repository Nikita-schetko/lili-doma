import {resetJump} from '../../leap.js';
import {plain} from '../antics.js';
import {court,floorY} from '../layout.js';
import {decode} from '../../study-topics.js';
import {pupil} from '../../study-rules.js';
// «Бегом к ответу!»: a round for everybody, see ../../rounds.js. On the court four big circles are painted, each
// with a number. A sum stands on the board: run to the right one. In it stars go up and one dances, the others
// are trampolines: boing, and one sits there and wonders. Five sums, a ticket for everybody who was with it.
// The boss throws one whole number for each sum (codeOf in study-topics.js) and says it with his ordinary word, so
// every screen has the same sum and the same circles. Where a hero stood says his owner, tell(1), twice.
// Rules only: no three, no page, no sound, Node plays them. See rules.js beside it.
export const sumsMedals=[{id:'sums-all',name:'Быстрый счёт',hint:'Прибеги к верному ответу пять раз из пяти!',icon:'sums'}];
const {PI,sin,cos,abs,min,max,hypot,atan2,exp,floor}=Math,heroes=['girl','dog','cat','red'],none=[];
export const mid={x:(court.x0+court.x1)/2,z:(court.z0+court.z1)/2},SUMS=5,THINK=17,SHOW=4.4,reach=1.32;
// From left to right; held upright the phone looks along the court, then it is from below upwards.
export const pads=[[-4.35,.45],[-1.45,-1.45],[1.45,.45],[4.35,-1.45]].map(([x,z])=>({x:mid.x+x,z:mid.z+z}));
const NUDGE=.7,starts=[[-.75,2.25],[.75,2.25],[-2.2,2.4],[2.2,2.4]].map(([x,z])=>({x:mid.x+x,z:mid.z+z}));
export const field={x0:court.x0+1,x1:court.x1-1,z0:court.z0+.7,z1:court.z1-.6};
const names=[];for(let i=1;i<=SUMS;i++)names.push(['ask'+i,THINK],['show'+i,SHOW,true]);
const turn=(a,b)=>atan2(sin(b-a),cos(b-a)),clamp=(x,a,b)=>x<a?a:x>b?b:x,soft=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
// Which circle has this place, −1: none.
export const padAt=(b,count=4)=>{for(let i=0;i<count;i++)if(hypot(b.x-pads[i].x,b.z-pads[i].z)<reach)return i;return -1};
export function makeSums({walk,random=Math.random,rounds,emit=()=>{},tell=()=>{},bodyOf,heroOf,tickets}){
  const {kit}=walk,now={on:false,key:'',n:0,t:0,code:0,task:null,right:-1,at:{},got:{},film:{},hint:null,yaw:0};
  let r=null,time=0,brains={},calm=0,said=0,pay=0;
  const me=()=>walk.me?walk.me():walk.who,body=h=>bodyOf(h),mine=h=>{const b=body(h);return !!b&&!walk.away(b)};
  const inside=()=>now.on&&!!r&&r.in(me()),asking=()=>now.key.slice(0,3)==='ask',showing=()=>now.key.slice(0,4)==='show';
  const count=h=>{let n=0,m=now.got[h]||0;while(m){n+=m&1;m>>=1}return n},pad=i=>pads[min(i,3)];
  // Three answers only (< = >): the first three circles.
  const many=()=>now.task?now.task.options.length:4;

  // ---- The sum of the moment, out of the number of the boss
  function read(){
    if(!r||r.extra===now.code)return;const t=decode(r.extra);if(!t)return;
    now.code=r.extra;now.task=t;now.right=t.options.indexOf(t.answer);now.hint=null;brains={};emit('task',{n:now.n,mine:inside()})
  }
  function fresh(){
    if(!r||!r.boss())return;let code=0;for(let i=0;i<9;i++){code=pupil().code(random);const t=decode(code);if(code!==now.code&&t.options.every(o=>o.length<12)&&(!now.task||t.text!==now.task.text||t.topic!==now.task.topic))break}
    r.share(code);read()
  }
  function put(b,q,heading=PI){
    const t=b===walk.cat?walk.tom:null;if(t){t.on=false;t.arc=null;t.den=null}
    resetJump(b);b.goal=null;b.way=[];b.stuck=0;b.floor=b.y=floorY;b.air=false;b.x=q.x;b.z=q.z;b.heading=heading;b.pace=b.speed=0
  }
  function gather(h,k){const b=body(h);if(!b||!mine(h))return;if(b.x>field.x0&&b.x<field.x1&&b.z>field.z0&&b.z<field.z1)return;emit('puff',{x:b.x,z:b.z});put(b,starts[k%4]);emit('puff',{x:b.x,z:b.z})}
  function bare(h){const b=body(h),f=now.film[h];if(b&&f&&b.fun===f)b.fun=null;delete now.film[h];if(b&&f&&mine(h)&&b.y>floorY&&!b.air)b.y=b.floor=floorY}

  // ---- Time is up, or everybody has chosen
  function judge(late){
    read();now.at={};
    for(const h of r.players()){const b=body(h);if(!b)continue;now.at[h]=padAt(b,many());now.film[h]=Object.assign({},plain)}
    if(!late)for(const h of r.players())if(mine(h)){mark(h);say(h)}
    if(r.in(me())&&!late&&now.task){const p=now.at[me()];if(p>=0)pupil().ran(p===now.right);pay++}
    emit('judge',{right:now.right,x:pad(now.right).x,z:pad(now.right).z,mine:inside(),ok:now.at[me()]===now.right,pad:now.at[me()]})
  }
  // How many each of them has, as one number: the boss lays it into his ordinary word when the round ends (r.extra),
  // and says it again and again. No task has a number that high. So everybody praises the same one, whatever was lost.
  const FINAL=900000,total=()=>FINAL+heroes.reduce((n,h,i)=>n+min(SUMS,count(h))*Math.pow(6,i),0);
  const scored=(q,h)=>q.extra>=FINAL?floor((q.extra-FINAL)/Math.pow(6,heroes.indexOf(h)))%6:count(h);
  const mark=h=>{if(now.at[h]===now.right)now.got[h]=(now.got[h]||0)|1<<now.n-1};
  const say=h=>tell(1,heroes.indexOf(h),now.n,now.at[h]===undefined?-1:now.at[h],now.got[h]||0);
  function films(dt){
    const t=now.t;
    for(const h of r.players()){
      const b=body(h),f=now.film[h];if(!b||!f)continue;
      const good=now.at[h]===now.right,none_=now.at[h]===undefined||now.at[h]<0,wait=.35+.1*heroes.indexOf(h),u=t-wait;for(const n in f)f[n]=0;f.sums=1;if(u<0)continue;
      let y=0;f.k=soft(u/.2)*soft((SHOW-.25-t)/.4);
      if(good){
        // Hop, hop, and round once.
        const beat=abs(sin(u*PI*1.7));y=u<2.7?.26*beat:0;f.wide=1;f.mouth=.8*beat;f.laugh=1;f.wag=1;f.whee=u<1.2?1:0;
        if(h==='girl'){f.right=f.left=1;f.rx=-.24;f.lx=.24;f.ry=f.ly=1.18;f.rz=f.lz=.10}else f.rear=.35*beat;
        if(mine(h)&&u>.9&&u<1.8)b.heading+=dt*PI*2/.9;else if(mine(h)&&walk.lens)kit.face(b,walk.lens,dt,7)
      }else if(none_){f.hz=.3*sin(u*3);f.wide=1;f.mouth=.2;if(mine(h)&&walk.lens)kit.face(b,walk.lens,dt,6)}
      else{
        // The circle throws him up, he comes down on his bottom and shakes his head.
        const up=u<.95?4*(u/.95)*(1-u/.95):u<1.4?.18*4*((u-.95)/.45)*(1-(u-.95)/.45):0,sat=soft((u-1.2)/.2)*soft((SHOW-.6-t)/.3);y=1.25*up;
        f.wide=1;f.mouth=.7*(u<1.2?1:.3);f.whee=u<.95?1:0;f.shut=u>1.4&&u<1.8?1:0;f.hz=u>1.5?.28*sin((u-1.5)*9)*soft((3-u)/.8):0;f.laugh=u>2.3?1:0;
        if(h==='girl'){f.kneel=.0;if(u<1.1){f.right=f.left=1;f.rx=-.34;f.lx=.34;f.ry=f.ly=1.1;f.rz=f.lz=.05}else{f.hip=sat;f.hipy=.17;f.hipz=-.05;f.bend=-.05}}else f.sit=sat;
        if(mine(h)&&walk.lens&&u>.6)kit.face(b,walk.lens,dt,7)
      }
      b.fun=f;if(mine(h)){b.y=b.floor=floorY+y*soft((SHOW-.25-t)/.4);b.air=false;kit.rest(b,dt)}
    }
  }

  // ---- Friends led by the game: they think, and now and then they are mistaken. Never quicker than a child
  function think(h,dt){
    const b=body(h),i=heroes.indexOf(h);let q=brains[h];
    if(!q){const wrong=random()<.34;q=brains[h]={t:4.2+4.5*random(),pick:wrong?floor(random()*many()):now.right,turn:random()<.3?1.6+random():0,goal:null}}
    if(!now.task)return;q.t-=dt;
    // To and fro before the circles while he thinks.
    if(q.t>0){if(!q.goal||hypot(q.goal.x-b.x,q.goal.z-b.z)<.2&&random()<dt*.6)q.goal={x:mid.x+(random()-.5)*6,z:mid.z+2.1+random()*.5};if(!kit.go(b,q.goal,1.3,dt,.16))return;kit.rest(b,dt);return}
    // First this one, no, that one!
    let to=q.pick;if(q.turn&&q.t>-q.turn)to=(q.pick+1)%many();
    const c=pads[to],goal={x:c.x+.46*cos(i*PI/2+.6),z:c.z+.46*sin(i*PI/2+.6)};if(kit.go(b,goal,h==='girl'?2.7:3,dt,.14)){kit.rest(b,dt);if(walk.lens)kit.face(b,walk.lens,dt,5)}
  }
  function step(dt,push){
    now.t+=dt;read();
    if(showing()){films(dt);
      // Said twice, and after the last sum seven times: a word may be lost, and the praise shall be the same everywhere.
      const k=now.n*10+(now.n===SUMS?clamp(floor((now.t-.9)/.45),0,6):now.t>1.5?1:0);if(k%10&&k>said){said=k;for(const h of r.players())if(mine(h))say(h)}return
    }
    if(!asking()||!now.task)return;
    for(const h of r.players()){
      const b=body(h);if(!b||!mine(h))continue;
      if(!r.live(h))think(h,dt);
      b.x=clamp(b.x,field.x0,field.x1);b.z=clamp(b.z,field.z0,field.z1)
    }
    // Nobody runs any more, everybody stands in a circle: no need to wait.
    if(r.boss()){
      const all=r.players(),still=now.t>2.5&&all.every(h=>{const b=body(h);return b&&padAt(b,many())>=0&&(b.pace||0)<.35});
      calm=still?calm+dt:0;if(calm>1.1){calm=0;r.next()}
    }
  }
  function phase(q,name,late){
    now.key=name;now.t=late?q.t:0;now.n=+name.slice(-1);calm=0;
    if(asking()){for(const h of heroes)bare(h);if(r.boss())fresh();else read();emit('ask',{n:now.n,mine:inside(),late})}
    else if(showing())judge(late)
  }
  const lens={id:'sums',x:0,z:0,yaw:0,far:5,y:.3,high:7,free:false,own:true,sky:true};let pushed=0;
  const help={id:'sums-help',label:'Подскажи!',icon:'lili',at:null,range:9,bias:-40,soon:true,tap(){
    // Lili blows wrong circles away until two are left. Only on this screen: whoever needs it.
    const away=now.task.options.map((o,i)=>i).filter(i=>i!==now.right),keep=away.splice(floor(random()*away.length),1);now.hint=away;emit('hint',{away,keep:keep[0]})}};
  return {now,pads,count,
    round:{title:'Бегом к ответу!',icon:'sums',words:'Реши и беги в нужный круг!',phases:names,min:1,max:4,bots:true,late:true,pranks:false,
      call(){if(walk.tom&&!walk.tom.out&&walk.tom.come&&walk.alone&&!walk.away(walk.cat)&&walk.who!=='cat')walk.tom.come()},
      begin(q){r=q;Object.assign(now,{on:true,key:'',n:0,t:0,code:0,task:null,right:-1,at:{},got:{},film:{},hint:null});brains={};pay=said=0;
        if(walk.see&&walk.see.riding&&walk.see.riding())walk.stop();if(walk.tom&&walk.tom.on&&!walk.away(walk.cat))walk.tom.alight();
        q.order.concat(q.late).forEach((h,k)=>gather(h,k));emit('begin',{mine:q.in(me()),x:mid.x,z:mid.z})},
      phase,tick(q,dt){if(r&&now.on)step(dt,pushed)},extra(){read()},
      join(q,h){if(now.on)gather(h,heroes.indexOf(h))},part(q,h){bare(h);delete brains[h];delete now.at[h]},
      end(){for(const h of heroes)bare(h);Object.assign(now,{on:false,key:'',task:null});r=null;emit('end')},
      label(){const n=count(me());return asking()?'Пример '+now.n+' из '+SUMS+(n?', верно: '+n:''):now.at[me()]===now.right?'Верно!':'Ответ: '+(now.task?now.task.answer:'')},
      awards(q){
        // A ticket for whoever has been with it for most of the time, however it went.
        if(tickets&&q.in(me())&&pay>=3)tickets.earn(1);
        if(q.boss())q.extra=total();
        const used={},titles=[['Лучший прыгун','Король батута','Летает выше всех','Бо-ойнг!'],['Весёлый бегун','Хитрый нос','Быстрые лапки','Мастер прыжка'],['Умная голова','Считает на бегу','Быстрый ум','Острый глаз'],['Почти профессор','Считает как ракета','Мастер счёта','Чемпион примеров'],['Профессор!','Академик!','Гений!','Звезда счёта!']];
        const words={};for(const h of heroes)if(q.in(h)){const k=max(0,scored(q,h)-1),i=used[k]=(used[k]||0)+1;words[h]=titles[k][i-1]}
        // The medal is for his own screen, and that one knows for sure.
        return q.players().map(h=>({hero:h,title:words[h],icon:'sums',medal:(h===me()?count(h):scored(q,h))>=SUMS&&q.live(h)?'sums-all':undefined}))
      }},
    tick(dt,push){pushed=push||0;time+=dt},
    offers(a){if(!inside()||!asking()||!now.task||now.hint||now.t<5)return none;help.at=a;return [help]},
    has(b){if(!now.on||!r)return false;const h=heroOf(b);return !!h&&r.in(h)&&mine(h)&&(showing()||asking()&&!r.live(h))},
    // One lens for all of it: high, never turning, all four circles in the picture.
    view(aspect=1.33){
      if(!inside()||!now.key)return null;const b=body(me());now.aspect=aspect;
      lens.y=.3;
      // Time is up: near to him who flies up from his trampoline or dances. From high above one saw only a dot of it.
      // Whoever has not come to any circle sees all of them, and the lens stays on this side of the fence.
      if(b&&showing()&&now.film[me()]&&now.at[me()]>=0&&now.t>.15&&now.t<SHOW-.75){
        // The nearest circle on a phone held upright lies right below the basket: him one sees from the side.
        const tall=me()==='girl',along=aspect<=1&&now.at[me()]!==0;lens.yaw=along?PI/2:0;lens.x=b.x;lens.z=b.z;lens.far=along?3.5:min(aspect>1.8?3.6:2.9,(court.z1-.4-b.z)/(aspect<=1?1.5:1));const up=max(0,b.y-floorY);lens.high=(tall?2.5:2.1)+.3*up;lens.y=(tall?.95:.75)+.6*up;now.yaw=lens.yaw;return lens
      }
      if(aspect<=1){lens.yaw=PI/2;lens.far=5.6;lens.high=10.6;lens.x=mid.x-.9;lens.z=mid.z+NUDGE}
      else{const low=clamp((aspect-1.45)/.6,0,1);lens.yaw=0;lens.far=5.0-.7*low;lens.high=7.4-1.3*low;lens.x=mid.x+clamp((b.x-mid.x)*.12,-.4,.4);lens.z=mid.z+.15}
      now.yaw=lens.yaw;return lens
    },
    steady:inside,loose:()=>now.on,still:inside,
    release(){if(!now.on)for(const h of heroes)bare(h)},
    // A finger on the ground runs there, that is the walk itself.
    hear(from,n,i,q,at,mask){const h=heroes[i];if(n!==1||!h||!now.on||!r)return;now.got[h]=(now.got[h]||0)|mask;if(q===now.n&&showing()&&!mine(h))now.at[h]=at},
    menu:()=>[{id:'sums-book',title:'Уроки',icon:'study',go:()=>emit('book')}]}
}
