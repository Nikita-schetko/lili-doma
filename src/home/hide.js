// «Прятки дома»: hide and seek that begins right where everybody is, all over the flat. Rules only: no three,
// no page, no sound, Node plays them. The call, the time and the end are rounds.js, what the two rounds at
// home share is inplace.js, what the friends led by the game think of hide-bots.js, what one sees and hears
// hide-parts.js. The hiding places are those of nooks.js, as `w.nooks`: thirteen of them, each with its film.
//
// One pulls the sleeping mask with the big painted eyes over his own and counts to ten, the others creep into
// a nook or behind something. Then he looks («Кто тут?» at every nook, taken or not, the button does not tell),
// uses his sense: Lili smells a thing and sees the trail of whose it is, the girl listens, Winter sees what
// trembles, Ryzhik yells (../hide-senses.js, the same as in the yard), and pulls out whatever sticks out. Found ones help. Whoever sits in a nook when the
// seeker stands right before it may leap out with «Бу!»: that one tumbles, and he is free for a while.
//
// Who decides what. The boss of the round says who seeks, who has been found and where the chick sits, all of
// it in r.extra, so nobody who comes late or has missed a word is left out. In which nook somebody sits tells
// his body, see nooks.js. That he is found says whoever has found him. Lili alone at home plays with the
// clockwork chick: one time it hides, with its key sticking out, the other time it looks for her.
import {plain} from '../yard/antics.js';
import {heroes} from '../rounds.js';
import {makeHideBots} from './hide-bots.js';
import {bonus,smell,pause,makeSteps,makeTickle,makeTrail,leaveTrail,follow} from '../hide-senses.js';
import {all,no,gap,ease,turn,clamp,sin,cos,atan2,min,max,abs,PI,smooth,bump,hold,puss,titles,ground,touches,sees,steps,before,facing,makeChick} from './inplace.js';
export const hideMedals=[
  {id:'hide-mouse',name:'Тише мышки',hint:'Спрячься дома так, чтобы тебя не нашли.',icon:'hide-hush'},
  {id:'hide-all',name:'Домашний сыщик',hint:'Найди в домашних прятках всех до одного.',icon:'hide-look'},
  {id:'hide-boo',name:'Вот так сюрприз!',hint:'Выпрыгни с «Бу!» на того, кто тебя ищет.',icon:'hide-boo'}
];
export const hideFor=20,seekFor=60,numbers=['Раз','Два','Три','Четыре','Пять','Шесть','Семь','Восемь','Девять','Десять'];
export {smell,pause};
// How long nobody is caught after his «Бу!».
export const scared=5;
// Who runs is heard so far, in the black picture and later; so near somebody who seeks makes one giggle.
const wide=14,narrow=6.5,ticklish=2.5;
const senses={girl:'ear',dog:'nose',cat:'eye',red:'roar'};
// Where the mask hangs while nobody plays, on the wall of the living room, and where one stands to take it.
export const hook={x:-1.92,y:.74,z:-.06},under={x:-1.92,z:-.42};
// Where the chick squeezes in, `s` is where one stands before it. New ones to the end: the number is told to all.
export const perches=[
  {x:2.72,y:.40,z:3.55,h:3.14,s:[2.6,2.92]},{x:1.0,y:.13,z:2.86,h:-1.57,s:[.42,2.86]},{x:3.74,y:.785,z:-3.12,h:1.57,s:[4.44,-3.0]},{x:9.52,y:.45,z:-2.86,h:-1.57,s:[8.78,-2.86]},
  {x:-.98,y:.345,z:4.72,h:1.5,s:[-.3,4.55]},{x:4.47,y:.46,z:3.52,h:3.14,s:[4.47,2.96]},{x:5.78,y:.47,z:-6.1,h:-.6,s:[5.2,-5.8]},{x:-1.55,y:ground,z:-4.95,h:.3,s:[-1.5,-4.4]}
];
const COUNT=1,BOO=2,FOUND=3,SNIFF=4,TOY=5,PEEP=6,EMPTY=7,HINT=8,GIGGLE=9,GLANCE=10;

const lately={};let turnNo=0,caughtFirst='',chickSeeks=false;   // who has sought and when, who was found first: for this browser only
export function makeHide({w,nav,random=Math.random,rounds,emit,tell,heroOf}){
  const kit=w.kit,toy=makeChick(nav,random),N=w.nooks;
  const g={on:false,phase:'',seeker:'',st:{},toy,perch:-1,count:0,open:false,time:0,at:0,sniff:0,rest:0,trail:[],near:99,heat:0,left:0,of:0,blind:0,peep:0,checked:{},look:null,party:0,clock:0,things:[],nose:'',sense:'',held:false,tickle:makeTickle(),told:0};
  const legs=makeSteps();let pulse=0,giggled=-99;
  let R=null,armed=true,toldToy=0,ghost=null,done=0,lensAt='',lens=null,beat=0;
  const me=()=>w.me(),body=h=>h==='toy'?toy.on?toy:null:w.body(h),mine=h=>h==='toy'?!!R&&R.boss():!R||R.mine(h),live=h=>h!=='toy'&&!!R&&R.live(h);
  const blank=()=>({found:false,helper:false,at:-99,by:'',free:0,still:0,boo:false,seen:{},f:Object.assign({},plain),act:'',t:0,trail:makeTrail(),kuku:0});
  const st=h=>g.st[h]||(g.st[h]=blank()),playing=()=>!!R&&g.on&&(g.phase==='hide'||g.phase==='seek');
  const team=()=>R?R.players().concat(g.perch>=0||g.seeker==='toy'?['toy']:[]):[];
  const hiders=()=>team().filter(h=>h!==g.seeker&&!st(h).helper),hidden=h=>playing()&&h!==g.seeker&&team().indexOf(h)>=0&&!st(h).found&&!st(h).helper;
  const seeks=h=>playing()&&g.phase==='seek'&&(h===g.seeker||st(h).found&&g.time-st(h).at>1||st(h).helper);
  const inNook=h=>h!=='toy'&&!!N&&N.inside(h),place=h=>{if(h==='toy'&&g.seeker!=='toy'){const p=perches[g.perch];return p?{x:p.s[0],y:ground,z:p.s[1]}:null}return body(h)};
  const at=(h,more)=>{const b=body(h)||place(h);return Object.assign({h,x:b?b.x:0,y:b?b.y:0,z:b?b.z:0,mine:h===me()},more)};

  // ---- What stands in r.extra: who seeks, the five who may be found, and on which perch the chick sits.
  const packed=()=>1+no(g.seeker)+5*all.reduce((n,h,i)=>n+(g.st[h]&&(g.st[h].found||g.st[h].helper)?1<<i:0),0)+160*(g.perch+1);
  const share=()=>{if(R&&R.boss()&&g.seeker&&playing())R.share(packed())};
  function read(n){
    if(!n||!R)return;n--;const who=all[n%5],mask=Math.floor(n/5)%32,p=Math.floor(n/160)-1;
    if(p!==g.perch&&perches[p])perch(p);
    if(who!==g.seeker)appoint(who);
    all.forEach((h,i)=>{if(mask>>i&1&&h!==g.seeker&&team().indexOf(h)>=0&&!st(h).found&&!st(h).helper){if(g.phase==='seek')found(h,'',true);else st(h).helper=true}})
  }
  function perch(i){const p=perches[i];g.perch=i;toy.appear({x:p.s[0],z:p.s[1]});Object.assign(toy,{x:p.x,y:p.y,z:p.z,heading:p.h})}
  // Whoever was found first the last time seeks now, that is the old rule. Else whoever has not done it for the longest time.
  function choose(but=''){
    const list=(R.order.length?R.order:R.players()).concat(R.late).filter(h=>R.in(h)&&h!==but&&w.here(h));if(!list.length)return '';
    if(but){const q=list.find(h=>g.st[h]&&(st(h).found||st(h).helper));if(q)return q}
    if(!but&&list.indexOf(caughtFirst)>=0)return caughtFirst;
    return list.sort((a,b)=>(lately[a]||0)-(lately[b]||0))[0]
  }
  function appoint(h){
    const s=st(h),b=body(h);g.seeker=h;g.count=0;g.open=false;s.found=s.helper=false;if(h==='toy'&&g.perch<0&&!toy.on){const q=w.body(R.players()[0]);if(q)toy.appear({x:q.x+sin(q.heading)*1.6,z:q.z+cos(q.heading)*1.6})}
    if(b&&mine(h)&&h!=='toy'){if(inNook(h)&&h!==me())N.leave(h);if(!w.other(b))b.heading=facing(nav,b)}
    emit('seeker',at(h,{phase:g.phase}))
  }

  // ---- Found!
  // In the open air: who has found him does it to him. In a nook the film is that of nooks.js.
  const joy={girl:{dog:'hug',cat:'carry',red:'carry'},dog:{girl:'lick',cat:'lick',red:'lick'},cat:{girl:'rub',dog:'rub',red:'rub'}};
  function found(h,by,quiet){
    if(!hidden(h))return false;
    const s=st(h),nook=h!=='toy'&&!!N&&!!N.act(h);s.found=true;s.by=by;s.at=g.time;if(nook&&mine(h)&&h!==me()&&inNook(h))N.leave(h);if(!g.finds)g.first=h;g.finds=(g.finds||0)+1;done=0;g.look=null;
    // He no longer crouches, she no longer peers: in a pose of ours neither would be let into the film of the hug.
    for(const q of [h,by]){const c=q&&q!=='toy'&&body(q);if(c&&c.fun===st(q).f)c.fun=null}
    if(!quiet)emit('found',at(h,{by,nook,did:by===me(),left:hiders().filter(hidden).length}));
    if(h==='toy'&&g.perch>=0){const p=perches[g.perch];toy.y=ground;toy.x=p.s[0];toy.z=p.s[1];const b=by&&body(by);if(b&&gap(b,toy)<.5){toy.x=b.x+sin(b.heading)*.62;toy.z=b.z+cos(b.heading)*.62;if(!nav.valid(toy.x,toy.z,.15)){toy.x=p.s[0]+.3;toy.z=p.s[1]+.2}}toy.heading=b?atan2(b.x-toy.x,b.z-toy.z):0;toy.hop=.5}
    if(g.nose===h)g.nose='';if(hiders().some(hidden)&&g.phase==='seek'){if(!quiet)emit('plus',{n:bonus});if(R.boss())R.t-=bonus}
    share();return true
  }
  function boo(h,by){const s=st(h);if(s.free>g.time)return;s.free=g.time+scared;s.boo=true;emit('boo',at(h,{to:by}))}
  // Only just out of a nook: nobody is caught in the door of it.
  const loose=h=>!inNook(h)&&!(N&&N.act(h))&&st(h).free<g.time&&g.time-(st(h).out||-9)>.9;
  // I say it, or a friend of mine does. `film`: not in a nook, they fall round each other's necks.
  function catches(h,by,film){
    if(!found(h,by))return false;tell(FOUND,no(h),no(by));
    if(film&&by!=='toy'&&h!=='toy')w.film((joy[puss(by)?'cat':by]||{})[h]||'five',by,h,0);
    return true
  }
  // Somebody before the nook, or the nook itself: `n` its number, and who sits in it.
  const holder=n=>heroes.find(h=>hidden(h)&&inNook(h)&&N.act(h).n===n)||'';
  const nookAt=n=>N.list[n].spots[0];
  // What there is to look into from here: a nook, or the chick on its perch.
  function aim(b){
    let best=null,least=1.3;const room=w.roomOf(b);
    if(N)N.list.forEach((q,n)=>{
      if(q.room!==room||g.time-(g.checked[n]===undefined?-99:g.checked[n])<9&&!holder(n))return;
      for(const p of q.spots){const d=gap(b,p);if(d<least){least=d;best={n,p}}}
    });
    if(g.perch>=0&&hidden('toy')){const p=perches[g.perch],d=Math.hypot(b.x-p.s[0],b.z-p.s[1]);if(d<least&&w.roomOf({x:p.s[0],z:p.s[1]})===room)best={n:-1,p:{x:p.s[0],z:p.s[1],h:atan2(p.x-p.s[0],p.z-p.s[1])}}}
    return best
  }
  // «Кто тут?» He comes up, bends down, waits a moment, and either there is somebody or only dust.
  function look(q){
    const m=me(),joke=Math.floor(random()*3);
    return w.play(function*(k){
      const b=w.lead(),s=st(m);yield* k.bring(b,q.p,2.4,.1,2.5);yield* k.look(b,{x:b.x+sin(q.p.h),z:b.z+cos(q.p.h)},.18);
      emit('look',at(m));
      try{
        s.act='look';s.t=0;if(q.n<0&&hidden('toy')){g.shown=g.time+1.5;yield* k.wait(1.35);catches('toy',m);return}
        yield* k.wait(.62);const v=q.n<0?'':holder(q.n);
        if(v){
          // Somebody! From here on a thumb that still lies on the stick breaks nothing off. The tug is that of nooks.js.
          k.soft(false);s.act='';let c=null;for(let i=0;i<16&&hidden(v)&&inNook(v)&&!(c=N.beside(v,m));i++)yield* k.wait(.15);
          if(c)yield* k.bring(b,c,2.4,.08,2.5);
          if(hidden(v)&&!(c&&inNook(v)&&gap(b,c)<.5&&N.pull(m,v)))catches(v,m,!inNook(v)&&gap(b,body(v))<1.6);return
        }
        if(q.n<0)return;
        g.checked[q.n]=g.time;const c={x:b.x+sin(q.p.h)*.45,z:b.z+cos(q.p.h)*.45};
        emit('empty',{h:m,mine:true,x:c.x,z:c.z,joke,n:q.n});tell(EMPTY,no(m),Math.round(c.x*100),Math.round(c.z*100),joke);
        s.act='empty'+joke;s.t=0;yield* k.wait(.95)
      }finally{s.act=''}
    },{soft:true,name:'look'})
  }
  // Somebody who has not found a nook: seen from a few steps away, straight ahead, nothing before him.
  function spied(by,far=3.6,cone=.7){
    const b=body(by);if(!b)return '';
    return R.players().find(h=>{if(!hidden(h)||!loose(h))return false;const c=body(h);if(!c||w.other(c))return false;const d=gap(b,c);
      return d<far&&abs(turn(b.heading,atan2(c.x-b.x,c.z-b.z)))<cone&&sees(nav,b,c,h==='girl'?.55:.25,far)})||''
  }
  // The nearest one who is still hidden, a wall counts.
  function nearest(b){
    let best='',least=1e9;for(const h of hiders())if(hidden(h)){const c=place(h);if(!c)continue;const n=gap(b,c)+(w.roomOf(b)===w.roomOf(c)?0:2.2);if(n<least){least=n;best=h}}
    return {h:best,d:least}
  }
  // `h`: whose thing Lili has sniffed at; without it she goes on with the scent she has. `gift`: nobody was found for
  // long, the nearest one giggles and a few golden prints lead there.
  function sniff(gift,h=''){
    const m=me(),b=w.lead(),q=nearest(b);g.sniff=smell;g.wait=min(g.wait||0,14);let who=q.h;
    if(!gift){
      g.rest=smell+pause;g.sense=senses[m];pulse=0;st(m).act='sniff';st(m).t=0;
      if(m==='dog'){
        g.sense='';who=h||g.nose;if(!who||!hidden(who)){let d=1e9;who='';for(const o of hiders())if(hidden(o)){const p=follow(st(o).trail.l,b,30)[0],n=p?gap(p,b):20+gap(place(o)||b,b);if(n<d){d=n;who=o}}}
        g.nose=who
      }
      tell(SNIFF,no(m),m==='dog'?no(who)+1:0);if(m==='red')yell(b)
    }
    // Prints of his own feet, old ones pale; of the chick, or if there are none near, a few steps towards him.
    const own=!gift&&m==='dog'&&who?follow(st(who).trail.l,b,99):[];g.real=own.length>1;
    // Are they further off or in another room, then first the way to where they begin.
    g.trail=m!=='dog'&&!gift?[]:g.real?(gap(own[0],b)>1.1?steps(nav,b,own[0],5).map(p=>Object.assign(p,{t:own[0].t})):[]).concat(own).slice(0,60):who?steps(nav,b,place(who),gift?8:2.4):[];
    if(m==='cat'&&!gift&&!R.players().some(o=>hidden(o)&&gap(body(o),b)<5))emit('calm',at(m));
    emit('sniff',at(m,{gift:!!gift,kind:gift?'gift':senses[m],to:who&&(gift||m==='dog')?place(who):null,who,trail:g.trail,real:g.real,now:g.time}))
  }
  // Ryzhik yells: whoever sits near jumps in his nook.
  function yell(p){for(const h of heroes)if(hidden(h)&&body(h)&&gap(body(h),p)<4.6){if(mine(h)&&inNook(h))N.stir(h,random()<.5?-1:1);emit('giggle',at(h))}}
  // He could not hold it back any longer.
  function burst(h){st(h).kuku++;if(mine(h)&&inNook(h))N.stir(h,random()<.5?-1:1);emit('giggle',at(h,{own:h===me()}))}
  // ---- Who is heard: on the screen of whoever counts or looks, from where; on that of one who hides, his own feet.
  function hearing(dt){
    const m=me(),a=w.lead(),dark=m===g.seeker&&g.phase==='hide'&&R.in(m),ears=dark||seeks(m),q=body(g.seeker);if(!a)return;
    for(const h of R.players()){
      const b=body(h);if(!b)continue;const k=legs.move(h,b,dt);
      if(hidden(h)&&!inNook(h)&&!w.other(b)&&!b.air){const was=leaveTrail(st(h).trail,b,g.time,b.y>.12||b.floor>.12?'high':'',.25);if(was&&h===m)emit('lost',at(h))}
      if(dark&&hidden(h)&&!live(h)){const s=st(h);if((s.tease=(s.tease===undefined?2+random()*3:s.tease)-dt)<0){s.tease=3.5+random()*4;emit('tease',at(h,{k:1-.5*min(1,gap(a,b)/wide)}))}}
      if(!k||inNook(h)||w.other(b))continue;
      if(h===m){if(hidden(m))emit('feet',at(h,{k,seek:g.phase==='seek'}))}
      else if(ears&&hidden(h)){const d=gap(a,b),far=dark?wide:narrow;if(d<far)emit('noise',at(h,{k:k*(1-.6*d/far),dark}))}
      else if(hidden(m)&&h===g.seeker&&g.phase==='seek'){const d=gap(a,b);if(d<narrow)emit('noise',at(h,{k:k*(1-.6*d/narrow),foe:true}))}
      if(g.phase==='seek'&&live(h)&&hidden(h)&&q&&g.seeker!=='toy'&&mine(g.seeker)&&!live(g.seeker)&&gap(q,b)<2+3*k)bots.hears(g.seeker,b)
    }
  }
  function tickles(dt){
    const m=me(),b=w.lead(),q=g.tickle;let near=0;
    if(g.phase==='seek'&&hidden(m)&&b&&(inNook(m)&&N.act(m).phase==='stay'||st(m).still>.6))for(const h of team())if(seeks(h)){const c=body(h);if(c&&w.roomOf(c)===w.roomOf(b))near=max(near,clamp((ticklish-gap(b,c))/1.5,0,1))}
    if(q.tick(dt,near,g.held)){burst(m);tell(GIGGLE,no(m));if(g.time-giggled>9&&g.seeker!=='toy'&&mine(g.seeker)&&!live(g.seeker)){giggled=g.time;bots.hears(g.seeker,b)}}
    if(!q.on)g.held=false
  }
  function feels(dt){
    if(!g.sense||!(g.sniff>0)||g.sense==='roar'){g.sense='';return}
    const m=me(),a=w.lead(),ear=g.sense==='ear';if((pulse-=dt)>0)return;pulse=ear?.85:.8;
    for(const h of hiders())if(hidden(h)&&h!==m){const c=place(h);if(!c)continue;const d=gap(a,c),far=ear?12:5;if(d<far)emit(ear?'breath':'tremble',at(h,{x:c.x,z:c.z,k:1-.6*d/far}))}
  }

  // ---- The round, see rounds.js
  function begin(r){
    R=r;Object.assign(g,{on:true,phase:'',seeker:'',st:{},perch:-1,count:0,open:false,time:0,at:0,sniff:0,rest:0,trail:[],near:99,heat:0,blind:0,peep:0,checked:{},look:null,party:0,finds:0,first:'',shown:0,known:0,wait:0,things:[],nose:'',sense:'',held:false,told:0,spy:0,pause:2.5});g.tickle.reset();legs.reset();giggled=-99;
    toy.on=false;ghost=null;done=0;armed=true;lensAt='';toldToy=0;bots.reset();for(const h of r.players())st(h);
    if(r.boss()){
      g.phase='hide';
      if(r.players().length>1)appoint(choose());
      else if(chickSeeks){chickSeeks=false;appoint('toy')}
      else{chickSeeks=true;appoint(r.players()[0]);perch(Math.floor(r.dice(7)*perches.length))}
      share();g.phase=''
    }
  }
  function phase(r,key,late){
    R=r;g.phase=key;g.at=g.time;read(r.extra);done=0;
    if(key==='seek'){
      const m=me();g.of=hiders().length;g.sniff=0;g.rest=1;g.peep=0;things();if(g.seeker)lately[g.seeker]=++turnNo;
      emit('open',at(g.seeker||m,{did:g.seeker===m,late:!!late}))
    }else if(key==='hide')emit('hide',at(g.seeker||me(),{did:g.seeker===me()}))
  }
  // What they have left behind lies round Lili when she opens her eyes.
  function things(){
    g.things=[];const b=body('dog');if(g.seeker!=='dog'||!b)return;let a=b.heading+.7;
    for(const h of R.players())if(hidden(h))for(let i=0;i<24;i++){const r=i<14?.75:.55;a+=i?.45:0;const p={h,x:b.x+sin(a)*r,z:b.z+cos(a)*r};if(nav.valid(p.x,p.z,.16)&&w.roomOf(p)===w.roomOf(b)&&g.things.every(q=>gap(q,p)>.5)){g.things.push(p);a+=1.2;break}}
  }
  // Out of the nook, and not into one either.
  function out(h){if(!N)return;if(h===me())N.go();else if(inNook(h))N.leave(h)}
  function finish(){
    if(!g.on)return;
    const left=hiders().filter(hidden),was=g.phase;caughtFirst=g.first&&g.first!=='toy'?g.first:'';
    for(const h of heroes){const b=w.body(h),s=g.st[h];if(b&&s&&b.fun===s.f)b.fun=null;if(b&&R.in(h)&&mine(h))out(h)}
    if(was)emit('kuku',{list:left,mine:left.indexOf(me())>=0,x:w.lead()?w.lead().x:0,z:w.lead()?w.lead().z:0});
    if(toy.on&&g.perch>=0&&left.indexOf('toy')>=0){const p=perches[g.perch];toy.x=p.s[0];toy.z=p.s[1];toy.y=ground}
    g.on=false;g.phase='';g.seeker='';g.blind=0;g.perch=-1;g.party=toy.on?5.5:0;R=null
  }
  const round={title:'Прятки дома',icon:'hide-game',words:'Один ищет, остальные прячутся!',phases:[['hide',hideFor],['seek',seekFor]],min:1,max:4,bots:true,pranks:false,late:true,
    begin,phase,end:finish,
    extra(r){R=r;read(r.extra)},
    // Whoever comes while they count may still hide, later he helps to look.
    join(r,h){g.st[h]=blank();if(g.phase==='seek'){st(h).helper=true;share()}},
    part(r,h){const s=g.st[h],b=w.body(h);if(s&&b&&b.fun===s.f)b.fun=null;if(b&&mine(h))out(h);if(h===g.seeker)replace(h)},
    label(){
      const m=me(),of=hiders().length,left=hiders().filter(hidden).length;
      if(g.phase==='hide')return m===g.seeker?g.count<10?'Считай и слушай!':'Слушай, кто куда бежит…':inNook(m)?'Тс-с! Сиди тихо.':'Прячься скорее!';
      if(hidden(m))return g.tickle.on?'Тс-с! Не хихикай!':legs.loud(m)>.3&&!inNook(m)?'Тише! Тебя слышно!':g.near<3?'Тс-с! Замри!':'Тебя ищет '+titles[g.seeker||'dog']+'…';
      if(of&&!left)return 'Всех нашли!';
      return (g.near<3?'Горячо! ':g.near<6?'Теплее… ':'Холодно. ')+'Нашли: '+(of-left)+' из '+of
    },
    awards(r){
      const of=hiders(),won=of.length>0&&of.every(h=>!hidden(h));let n=0;
      return r.players().map(h=>{
        const s=st(h);
        if(h===g.seeker)return won?{hero:h,title:'Домашний сыщик',icon:'hide-look',medal:'hide-all'}:{hero:h,title:h==='girl'?'Зоркие глазки':'Чуткий нос',icon:h==='girl'?'hide-see':'hide-nose'};
        if(hidden(h))return {hero:h,title:'Тише мышки',icon:'hide-hush',medal:'hide-mouse'};
        if(s.boo)return {hero:h,title:'Мастер «Бу!»',icon:'hide-boo'};
        return {hero:h,title:s.helper?'Верный помощник':['Главный хихикун','Мастер пряток','Тихие лапки'][(n++)%3],icon:'hide-game'}
      })
    }};
  function replace(h){
    g.seeker='';if(!R.boss()||!R.players().length)return;
    const q=R.players().length>1||g.perch>=0?choose(h):'toy';if(q){appoint(q);share()}
  }

  // ---- Every small step
  const bots=makeHideBots({w,nav,random,g,N,kit,body,st,hidden,seeks,hiders,live,mine,catches,holder,nookAt,spied,nearest,place,round:()=>R,
    count(h){counts(h)},ask(h,yes){if(h!=='toy'&&N)N.ask(h,yes);else emit('ask',at(h,{yes}))},hint(h){emit('hint',at(h));tell(HINT,no(h))}});
  function counts(h){
    if(g.count>=10)return;g.count++;g.nod=1;g.told=R.t+1.75;emit('count',at(h,{n:g.count}));tell(COUNT,g.count);
  }
  // Everybody sits still: nobody has to wait for nothing.
  const settled=h=>{if(h==='toy')return true;const e=N&&N.act(h),s=st(h);return e?e.phase==='stay':live(h)?R.t>8&&s.still>3:R.t>9&&s.still>1.2};
  function lead(dt){
    if(!g.seeker||team().indexOf(g.seeker)<0){replace(g.seeker||'-');return}
    share();const list=hiders();
    if(g.phase==='hide'){if(R.t>4.5&&list.length&&list.every(settled)&&g.count>=10)R.next()}
    else if(list.every(h=>!hidden(h))){done+=dt;if(done>(list.length?4.6:1))R.next()}else done=0
  }
  function step(h,dt,push){
    const s=st(h),b=body(h);if(!b)return;s.t+=dt;const own=mine(h),other=h!=='toy'&&w.other(b);
    s.still=b.speed>.05||b.air?0:s.still+dt;
    if(h==='toy'){if(own){const was=toy.down;if(g.perch>=0&&hidden('toy')){toy.key+=dt*1.6;return}if(toy.tick(dt)){if(!toy.down&&was)emit('toy-up',at('toy'));return}if(toy.spring<=0){toy.topple();emit('toy-down',at('toy'));return}}else return}
    if(h!=='toy'&&hidden(h)){
      // Leapt out with «Бу!»: the seeker tumbles, and he is free to look for another place.
      const e=N&&N.act(h);
      if(e){s.out=g.time;if(e.phase==='out'&&e.boo&&(e.boo===g.seeker||seeks(e.boo))&&s.free<g.time){boo(h,e.boo);if(own)tell(BOO,no(h),no(e.boo));if(h===me()&&live(h))emit('medal',{id:'hide-boo'})}}
      // Pulled out of the nook, on every screen the same.
      if(e&&e.phase==='found'&&g.phase==='seek')found(h,e.by)
    }
    if(!own)return;
    if(other){if(hidden(h)&&!live(h)&&inNook(h))bots.fidget(h,dt);return}
    if(h===g.seeker&&g.phase==='hide'){
      if(h!=='toy')kit.rest(b,dt);else toy.rest(dt);
      if(!live(h)){bots.counts(h,b,dt);return}
      if(h!==me())return;
      // The number goes on by itself, the button only makes a rhythm of it.
      if(R.t>g.told){if(g.count<10)counts(h);g.told=R.t+1.75}
      // The thumb lifts the mask for a moment. Everybody hears of it.
      if(push<.2)armed=true;else if(push>.35&&armed&&R.t>1.2){armed=false;g.peep=1.25;g.told=R.t+2.6;g.count=max(0,g.count-2);emit('peep',at(h,{n:g.count}));tell(PEEP,no(h))}
      return
    }
    // He runs into somebody who has not hidden: found. Led or played, that is the screen of the seeker.
    if(seeks(h)&&(h==='toy'?!toy.down:true)){
      for(const q of R.players())if(q!==h&&hidden(q)&&loose(q)&&!w.other(w.body(q))&&touches(nav,w.roomOf,b,w.body(q),h==='toy'?.7:.92)){catches(q,h,true);return}
    }
    if(!live(h))seeks(h)?bots.seeks(h,b,dt):hidden(h)&&bots.hides(h,b,dt)
  }
  function pose(h,s,b,dt){
    const f=s.f,girl=h==='girl',t=g.time;for(const k in plain)f[k]=0;let k=0;const u=s.t;
    if(h===g.seeker&&g.phase==='hide'){
      // The mask is on. He sits, counts with his head, and cannot help grinning.
      const n=g.nod>0?g.nod:0,v=g.clock;k=smooth(v/.3);f.shut=1;f.hx=.22*n;f.mouth=.55*n;f.wag=.7;f.hz=.10*sin(t*2.1);f.laugh=girl?.5:0;
      if(girl){f.right=f.left=1;f.rx=-.115;f.lx=.115;f.ry=f.ly=1.03-.02*n;f.rz=f.lz=.13;f.flat=1}else f.sit=1
    }else if(s.act==='look'){k=min(1,u/.15);if(girl){f.lean=.75;f.right=f.left=1;f.rx=-.13;f.lx=.13;f.ry=f.ly=.52;f.rz=f.lz=.2;f.hz=.2*sin(u*5);f.wide=.5}else{f.bow=.8;f.aim=1;f.ax=.05*sin(u*6);f.ay=.12;f.az=.5;f.wag=1;f.wide=.4}}
    else if(s.act==='empty0'){
      // Dust in the nose: back, back, and «апчхи!»
      const a=bump(u,0,.5),c=bump(u,.46,.8);k=min(1,(.95-u)/.15);f.hx=-.45*a+.65*c;f.mouth=.6*a;f.shut=smooth(u/.25);f.squash=.25*a-.4*c;f.lean=girl?-.25*a+.5*c:0;f.neck=.2*a
    }else if(s.act==='empty1'){k=min(1,(.95-u)/.15);f.wide=1;f.squash=-.4*bump(u,0,.3);f.neck=.5*hold(u,0,.6);f.puff=girl?0:.8*hold(u,0,.7);f.mouth=.5;f.hz=.2*smooth((u-.4)/.2)}
    else if(s.act==='empty2'){k=min(1,(.95-u)/.15);f.hz=.45*smooth(u/.2)*(u<.5?1:-1);f.wide=.5;f.droop=.6;if(girl){f.right=f.left=smooth(u/.2);f.rx=-.33;f.lx=.33;f.ry=f.ly=.86;f.rz=f.lz=.13}}
    else if(s.act==='sniff'){
      if(u>1.5)s.act='';else{k=min(1,u/.15)*min(1,(1.5-u)/.2);if(girl){f.right=1;f.rx=-.155;f.ry=1.11;f.rz=.05;f.flat=1;f.hz=-.28;f.wide=.7}else if(h==='cat'){f.wide=1;f.neck=.5;f.hy=.8*sin(u*2.6)}else if(h==='red'){const o=sin(PI*min(1,u/1.1));f.mouth=o;f.hx=-.35*o;f.puff=o;f.wide=.6}else{f.hx=.35;f.aim=.8;f.ax=.10*sin(u*7);f.ay=.07;f.az=.42;f.wag=1}}
    }else if(hidden(h)&&!inNook(h)&&s.still>.7&&!(N&&N.act(h))){
      // Behind an armchair: as small as he can be.
      k=smooth((s.still-.7)/.3);f.wide=.5;f.hy=.5*sin(t*.9);if(girl){f.kneel=1;f.lean=.35;f.right=f.left=1;f.rx=-.04;f.lx=.04;f.ry=f.ly=.70;f.rz=f.lz=.2}else if(puss(h)){f.bow=.8;f.droop=.7}else f.low=1
    }else if(s.found&&t-s.at<1.2&&!inNook(h)&&(s.by==='toy'||!s.by)){k=hold(t-s.at,0,1.2);f.laugh=1;f.mouth=.5;f.wag=1}
    f.k=k;if(k>0)b.fun=f;else if(b.fun===f)b.fun=null
  }
  // The chick after the game: it turns and hops, and off it goes into its box.
  function party(dt){
    if(!(g.party>0))return;g.party=rounds.now()?0:g.party-dt;toy.t+=dt;toy.y=ground;toy.pace=0;toy.key+=dt*6;toy.heading+=dt*3;toy.hop-=dt;if(toy.hop<-.25)toy.hop=.4;
    if(g.party<=0){emit('toy-off',at('toy'));toy.on=false}
  }
  function tick(dt,push=0){
    if(!g.on){party(dt);return}
    if(!R||rounds.now()!==R){finish();return}
    if(!playing())return;
    g.time+=dt;g.clock=R.t;g.sniff=max(0,g.sniff-dt);g.rest=max(0,g.rest-dt);g.peep=max(0,g.peep-dt);g.nod=max(0,(g.nod||0)-dt*2.6);
    if(R.boss()){
      lead(dt);if(!playing())return;
      if(toy.on&&g.seeker==='toy'&&g.time-toldToy>1.2&&heroes.some(h=>h!==me()&&w.live(h)&&w.here(h))){toldToy=g.time;tell(TOY,Math.round(toy.x*100),Math.round(toy.z*100),Math.round(turn(0,toy.heading)*100),Math.round(toy.pace*100))}
    }else if(toy.on&&ghost){const k=ease(dt,3.5);toy.x+=(ghost.x-toy.x)*k;toy.z+=(ghost.z-toy.z)*k;toy.heading+=turn(toy.heading,ghost.a)*k;toy.pace=ghost.v;toy.key+=dt*4}
    if(!g.seeker)return;
    for(const h of team())step(h,dt,push);
    if(!playing())return;
    hearing(dt);tickles(dt);feels(dt);spying(dt);
    const m=me(),b=w.lead(),q=seeks(m)?nearest(b).d:hidden(m)&&body(g.seeker)&&g.phase==='seek'?gap(body(g.seeker),b)+(w.roomOf(b)===w.roomOf(body(g.seeker))?0:1.5):99;
    g.near=q;g.left=hiders().filter(hidden).length;g.of=hiders().length;g.heat+=(clamp((9-q)/7,0,1)-g.heat)*ease(dt,4);
    g.blind+=((m===g.seeker&&g.phase==='hide'&&R.in(m)?g.peep>0?.1:1:0)-g.blind)*ease(dt,g.peep>0?9:5);
    // Nobody found for a while: the hidden one cannot keep from giggling, and the prints show themselves. The
    // chick and whoever is led do it soon, a player keeps his secret longer.
    if(g.phase!=='seek'||!seeks(m)||g.finds!==g.known||g.sniff>0){g.known=g.finds;g.wait=g.phase==='seek'?g.wait||0:0;if(g.sniff>0)g.wait=min(g.wait,14)}
    if(g.phase==='seek'&&seeks(m)&&g.left&&!w.busy()&&(g.wait+=dt)>22){const c=nearest(b);if(c.h&&(!live(c.h)||g.wait>40)){sniff(true)}}
    if(g.phase==='seek'&&R.in(m)&&q<5&&(beat-=dt)<=0){beat=clamp(.4+q*.16,.45,1.3);emit('heart',at(m,{near:q,hid:hidden(m)}))}
    for(const h of R.players()){const c=w.body(h);if(c&&(!w.other(c)||c.fun===st(h).f))pose(h,st(h),c,dt)}
  }

  // ---- The yellow button
  const none=[],put=(id,label,icon,tap,hop=0,face)=>({id,label,icon,face,at:w.lead(),range:9,bias:-9,hop,soon:true,tap});
  // «Спрячь меня!»: a free nook that is not next door to the seeker, and his own legs know the way.
  function anywhere(){
    const m=me(),b=w.lead(),q=bots.pick(m,b,g.phase==='hide'?max(3,R.left-1.5):9);
    if(q&&N.set(q.n,q.slot,12))emit('run',at(m,{n:q.n}));
  }
  function offers(b){
    if(!playing())return rounds.now()||rounds.why('hide')?none:[{id:'hide-call',label:'Прятки!',icon:'hide-game',at:under,range:.95,bias:.1,tap:()=>rounds.start('hide')}];
    const m=me();if(!R.in(m)||!g.seeker||w.other(b)||N&&N.coming())return none;
    if(hidden(m)){
      if(g.tickle.on)return [hush()];
      if(!N)return none;const q=N.near();
      if(q)return [put('hide-in-'+q.n,N.list[q.n].label,'hide-where',()=>N.set(q.n,q.slot),1,'antic-'+N.list[q.n].icon)];
      return [put('hide-me','Спрячь меня!','hide-where',anywhere,g.phase==='hide'&&R.left<12?2:0)]
    }
    if(!seeks(m))return none;
    const v=spied(m);if(v)return [put('hide-see','Вижу!','hide-see',()=>{if(hidden(v))catches(v,m,gap(b,body(v))<2)},2)];
    const q=aim(b);if(q)return [put('hide-look'+q.n,'Кто тут?','hide-look',()=>look(q),1)];
    if(m==='dog'){const o=g.things.filter(o=>hidden(o.h)&&gap(o,b)<.6).sort((p,q)=>gap(p,b)-gap(q,b))[0];if(o&&(g.nose!==o.h||!(g.rest>0)))return [put('hide-thing-'+o.h,'Понюхать!','hush-'+o.h,()=>sniff(false,o.h),1)]}
    return g.rest>0?none:[put('hide-sniff',{dog:'Нюхать!',girl:'Слушать!',cat:'Приглядеться!',red:'Напугать!'}[m],{dog:g.nose&&hidden(g.nose)&&g.nose!=='toy'?'hush-'+g.nose:'hide-nose',girl:'hide-ear',cat:'hush-eye',red:'hush-shout'}[m],()=>sniff())]
  }
  // «Подглядеть!»: whoever sits in a nook has nothing else to do for a minute. As long as he holds the button he sees
  // the face of whoever looks for him, and his nook wiggles meanwhile: it is a risk, and one gets better at choosing when.
  const PEEK=2.4,PAUSE=5;let spot=null,spotAt=0;
  const cosy=()=>{const m=me(),e=N&&N.act(m);return playing()&&g.phase==='seek'&&R.in(m)&&hidden(m)&&!!e&&e.phase==='stay'&&!!body(g.seeker)};
  function spying(dt){
    g.pause=max(0,g.pause-dt);if(!(g.spy>0))return;
    g.spy+=dt;if(g.spy>PEEK||g.tickle.on||!cosy())unspy()
  }
  function unspy(){if(g.spy>0){g.spy=0;g.pause=PAUSE}}
  const peer=()=>Object.assign(put('hide-peek','Подглядеть!','hush-eye',null,1),{hold:{down(){if(!cosy()||g.pause>0)return;g.spy=.001;spotAt=-9;N.knock();tell(GLANCE,no(me()))},up:unspy}});
  function watched(){
    const c=body(g.seeker),girl=g.seeker==='girl',toy2=g.seeker==='toy';if(!c)return null;
    // He may run towards the lens: it keeps well before him.
    if(g.time-spotAt>.12){spotAt=g.time;spot=before(nav,{x:c.x+sin(c.heading)*.35*(c.speed||0),z:c.z+cos(c.heading)*.35*(c.speed||0),heading:c.heading},girl?2.3:1.9,.4)}
    return {x:spot.x,y:(girl?1.45:1.02)+.6*(1-min(1,spot.d/1.6)),z:spot.z,tx:c.x,ty:girl?1.0:toy2?.18:.42,tz:c.z,fov:60,time:.12,follow:9}
  }
  const hush=()=>Object.assign(put('hide-hush','Держи! Тс-с!','hush-shh',null,2),{hold:{down(){g.held=true},up(){g.held=false}}});
  const counting=()=>playing()&&g.phase==='hide'&&g.seeker===me()&&R.in(me());
  return {g,round,offers,tick,toy,body,hidden,seeks,inNook,bots,film:pose,perches,
    prompt:()=>counting()&&g.count<10?put('hide-count','Считай!','hide-count',()=>counts(me()),1):null,
    busy:counting,
    // In his nook he has a button of his own as long as it tickles.
    whisper:()=>playing()&&R.in(me())&&hidden(me())&&g.tickle.on?hush():g.spy>0||cosy()&&!(g.pause>0)?peer():null,
    gauge(){const q=g.tickle;return playing()&&q.on&&hidden(me())?{value:q.v,from:0,to:.5,warm:[.5,.78],hot:[.78,1],fill:true,icon:'hush-shh'}:null},
    has(b){if(!playing())return false;const h=heroOf(b);return !!h&&h===g.seeker&&g.phase==='hide'&&R.in(h)},
    nooks:()=>playing()&&R.in(me()),
    keeps:h=>playing()&&R.in(h)&&h!==g.seeker,
    secret:b=>{const h=heroOf(b);return !!h&&h!==me()&&playing()&&R.in(h)&&hidden(h)},
    nameless:b=>{const h=heroOf(b);return !!h&&playing()&&R.in(h)&&(hidden(h)||g.phase==='hide'&&h!==g.seeker)},
    // Whoever seeks is no slower than the others, and whoever has just said «Бу!» runs like the wind.
    speed(){const m=me();if(!playing()||!R.in(m))return 1;return st(m).free>g.time?1.18:m==='dog'?1:1.06},
    view(){
      if(g.spy>.12&&cosy())return watched();
      // Nose to beak with the chick, wherever it sits.
      if(playing()&&g.perch>=0&&g.shown>g.time){const q=perches[g.perch],a=atan2(q.x-q.s[0],q.z-q.s[1])+(q.side||.95);return {x:q.x-sin(a)*.78,y:q.y+.44,z:q.z-cos(a)*.78,tx:q.x-sin(a-.6)*.12,ty:q.y+.15,tz:q.z-cos(a-.6)*.12,fov:54,time:.35}}
      // First his own face with the mask, then the usual lens again: it is black before it.
      if(!counting()||g.peep>.35||R.t<.15||R.t>1.9)return null;
      const m=me(),b=w.lead(),girl=m==='girl';if(b.air)return null;
      if(lensAt!==R.id+m){lensAt=R.id+m;b.heading=facing(nav,b);lens=before(nav,b,girl?1.7:1.5,.38)}
      return {x:lens.x,y:(girl?1.34:.74)+.35*(1-min(1,lens.d/1.4)),z:lens.z,tx:b.x,ty:girl?1.17:.60,tz:b.z,fov:girl?52:54,time:.5}
    },
    // A finger while the mask is on counts, in a nook it is a wriggle, and for the seeker a nook is something to look into.
    tap(p,px){
      const m=me(),b=w.lead();if(!playing()||!R.in(m))return false;
      if(counting()){counts(m);return true}
      if(N&&N.busy()){N.knock();return true}
      if(!N||w.busy()||w.other(b))return false;
      const hit=q=>(q.finger||[]).some(c=>px({x:c[0],y:c[1],z:c[2]})<52);
      if(seeks(m)){
        const v=spied(m,4.5,3.2),c=v&&body(v);if(c&&px({x:c.x,y:c.y+.35,z:c.z})<56){catches(v,m,gap(b,c)<2);return true}
        const n=N.list.findIndex(q=>q.room===w.room()&&hit(q));
        if(n>=0&&gap(b,nookAt(n))<4.5){const p=N.list[n].spots.slice().sort((a,c)=>gap(a,b)-gap(c,b))[0];look({n,p});return true}
        return false
      }
      if(hidden(m)){const n=N.list.findIndex((q,i)=>q.room===w.room()&&N.who(i,m)&&N.free(i,m)>=0&&hit(q));if(n>=0){N.set(n,N.free(n,m),6);return true}}
      return false
    },
    release(){g.held=false;g.spy=0;const s=g.st[me()];if(s)s.act=''},
    gone(h){const s=g.st[h];if(s)s.act='';bots.forget(h)},
    greet(){share()},
    hear(from,n,a,b,c,d){
      if(!playing())return;
      if(n===FOUND){const h=all[a];if(h&&hidden(h)&&g.phase==='seek')found(h,all[b]||'');return}
      if(n===TOY){if(!R.boss()&&g.seeker==='toy'){ghost={x:a/100,z:b/100,a:c/100,v:d/100};if(!toy.on)toy.appear(ghost)}return}
      if(n===COUNT){if(!mine(g.seeker)&&a>g.count){g.count=min(10,a);g.nod=1;emit('count',at(g.seeker,{n:g.count}))}return}
      const h=all[a];if(!h||mine(h)||!body(h))return;
      if(n===BOO)boo(h,all[b]);
      else if(n===SNIFF){st(h).act='sniff';st(h).t=0;if(h==='red')yell(body(h));emit('sniff',at(h,{far:true,kind:senses[h],who:all[b-1]||''}))}
      else if(n===GIGGLE){if(hidden(h))burst(h)}
      else if(n===PEEP)emit('peep',at(h));
      else if(n===EMPTY){st(h).act='empty'+d;st(h).t=0;emit('empty',{h,mine:false,x:b/100,z:c/100,joke:d,n:-1})}
      else if(n===HINT)emit('hint',at(h));
      // The nook of somebody who peeps out rustles; one hears from where.
      else if(n===GLANCE&&seeks(me())){const d=gap(w.lead(),body(h));if(d<narrow)emit('noise',at(h,{k:.8-.4*d/narrow}))}
    }}
}
