// «Прятки»: hide and seek for everybody, all over the yard. Rules only: no three, no page, no sound,
// Node plays them. The round (call, time, end) is rounds.js, the places seek-places.js, how somebody
// sits in a bush seek-pose.js, what the friends led by the game think of seek-bots.js, what one sees
// and hears seek-parts.js.
//
// One seeks: Lili the first time, then somebody else each time. She stands at the rowan with her paws
// over her eyes, the others hide: in one of twenty places, or anywhere as something else (a bush, a
// box, a gnome; a snowman, a drift, a little fir). So dressed up one may sneak on, on little feet, and
// stands still as soon as the stick is let go. A few false ones stand about: there a pigeon flies out.
// Whoever runs is heard, whoever creeps is not; with the seeker right before him he has to hold back his
// giggle. Each seeker has a sense of his own: Lili smells a thing and sees the trail of whose it is, the
// girl listens, Winter sees a bush tremble, Ryzhik frightens them all with a yell. See ../../hide-senses.js.
//
// Who decides what. The boss of the round says who seeks and who has been found, both in r.extra, so
// that nobody who comes late or has missed a word is left out. Where somebody hides says whoever owns
// his body, again every few seconds. That he is found says whoever has found him.
import {clamp,turn} from '../../navigation.js';
import {sideOf} from '../layout.js';
import {heroes} from '../../rounds.js';
import {places,spots,base,kinds,sizes,sit,cat,gap,floorY,pools,pool,lay} from './seek-places.js';
import {bonus,smell,pause,makeSteps,makeTickle,makeTrail,leaveTrail,follow} from '../../hide-senses.js';
import {dress,undress} from './seek-pose.js';
import {makeBrains} from './seek-bots.js';
const {PI,sin,cos,abs,min,max,hypot,atan2,floor}=Math;
const ease=(dt,k)=>1-Math.exp(-dt*k);
export const seekMedals=[
  {id:'seek-invisible',name:'Невидимка',hint:'Спрячься в прятках так, чтобы тебя не нашли.',icon:'seek-ghost'},
  {id:'seek-nose',name:'Супернос',hint:'Найди в прятках всех до одного.',icon:'seek-nose'},
  {id:'seek-walker',name:'Ходячий куст',hint:'В маскировке прокрадись под носом у того, кто ищет.',icon:'seek-walker'}
];
// Words over the network: new ones to the end.
const IN=1,MASK=2,OUT=3,FOUND=4,POKE=5,HOP=6,SHOUT=7,SNIFF=8,PEEP=9,GIGGLE=10;
export const hideFor=20,seekFor=70;
export {smell,pause};
// How long he tumbles out.
export const popFor=.75;
const again=3,soon=.8,late=.85;
const bit=h=>1<<heroes.indexOf(h);
// The film when he is found: who has found him does it to him.
const joy={girl:{dog:'hug',cat:'carry',red:'carry'},dog:{girl:'lick',cat:'lick',red:'lick'},cat:{girl:'rub',dog:'rub',red:'rub'}};

export function makeSeek({walk,nav,season,random=Math.random,rounds=null,bodyOf=()=>null,heroOf=()=>'',emit=()=>{},tell=()=>{}}){
  const kit=walk.kit,masks=kinds[season==='winter'?'winter':'summer'],memory={},offer={},wishes={id:'seek-heat',icon:'seek-cold',at:null,rank:0,say:''};
  // For the pictures: everything that is going on, the same on every screen but for `mine`.
  const now={on:false,phase:'',seeker:'',st:{},fakes:[],checked:{},sniff:0,rest:0,heat:0,near:99,count:0,peek:0,look:0,aim:null,time:0,masks,places,left:0,of:0,late:0,pools,things:[],nose:'',scent:[],scentAt:0,sense:'',held:false,tickle:makeTickle(),shut:0};
  const steps=makeSteps();
  let R=null,time=0,said={},beatAt=0,lookAt=0,busyTill=0,shoutAt=-9,done=0,openAt=0,countAt=0,armed=true,pushed=0;
  const blank=()=>({mode:'run',i:-1,t:0,echo:0,found:false,helper:false,by:'',foundAt:-99,pop:null,film:0,hop:0,shiver:0,peep:0,moved:0,dare:0,dareAt:0,brave:false,kuku:0,kukuAt:-9,trail:makeTrail(),act:'',actT:0,from:null,as:'',wrong:0});
  const me=()=>walk.me?walk.me():walk.who,mine=h=>!R||R.mine(h),live=h=>!!R&&R.live(h);
  const playing=()=>!!R&&now.on&&(now.phase==='hide'||now.phase==='seek');
  const st=h=>now.st[h]||(now.st[h]=blank());
  const hidden=h=>{const s=now.st[h];return !!s&&!s.found&&!s.helper&&h!==now.seeker&&!!R&&R.in(h)};
  const seeks=h=>h===now.seeker||!!now.st[h]&&(now.st[h].found&&time-now.st[h].foundAt>1.6||now.st[h].helper);
  const hiders=()=>R?R.players().filter(h=>h!==now.seeker&&!(now.st[h]&&now.st[h].helper)):[];
  const seekerBody=()=>now.seeker&&R&&R.in(now.seeker)?bodyOf(now.seeker):null;
  const free=(p,r=.27)=>nav.valid(p.x,p.z,r);
  const holder=i=>heroes.find(h=>now.st[h]&&now.st[h].mode==='place'&&now.st[h].i===i&&hidden(h))||'';
  const icon=k=>'seek-'+k,here=()=>{const b=bodyOf(me());return {x:b?b.x:0,z:b?b.z:0}};

  // ---- What stands in r.extra: 1 + who seeks + 4 × who has been found or helps (four bits).
  const packed=()=>1+heroes.indexOf(now.seeker)+4*heroes.reduce((n,h)=>n+(now.st[h]&&(now.st[h].found||now.st[h].helper)?bit(h):0),0);
  const share=()=>{if(R&&R.boss()&&now.seeker&&playing())R.share(packed())};
  function read(n){
    if(!n||!R)return;
    const who=heroes[(n-1)%4],mask=floor((n-1)/4);if(who!==now.seeker)appoint(who);
    for(const h of heroes)if(mask&bit(h)&&h!==now.seeker&&R.in(h)&&!st(h).found&&!st(h).helper){const s=st(h);s.helper=now.phase==='hide'||s.mode==='run';s.found=!s.helper;s.foundAt=time-2;if(s.mode!=='run')leave(h,s,true)}
  }
  // Lili has the nose, so she begins. After that whoever has done it least, a player before a friend of the game.
  function choose(but=''){
    const list=(R.order||R.players()).concat(R.late).filter(h=>R.in(h)&&h!==but),n=h=>memory[h]||0;if(!list.length)return '';
    const helper=list.find(h=>now.st[h]&&(now.st[h].found||now.st[h].helper)&&live(h));if(but&&helper)return helper;
    if(!but&&list.indexOf('dog')>=0&&list.every(h=>!n(h)))return 'dog';
    return list.slice().sort((a,b)=>n(a)-n(b)||(live(a)?0:1)-(live(b)?0:1)||list.indexOf(a)-list.indexOf(b))[0]
  }
  function appoint(h){
    const s=st(h),b=bodyOf(h);now.seeker=h;now.count=0;
    if(s.mode!=='run')leave(h,s,true);s.found=s.helper=false;
    if(b)emit('seeker',{h,mine:h===me(),x:b.x,z:b.z,phase:now.phase})
  }

  // ---- In and out of a place. `h` is mine, or the word has come from whoever owns him.
  function enter(h,i,quiet){
    const s=st(h),p=places[i],b=bodyOf(h);if(!p||!b||s.found||s.helper||h===now.seeker||s.mode==='place'&&s.i===i)return;
    s.from={x:b.x,z:b.z};Object.assign(s,{mode:'place',i,t:0,as:p.kind,pop:null,turn:undefined});
    if(mine(h)){b.way=[];b.goal=null;b.pace=0}
    if(!quiet)emit('in',{h,mine:h===me(),x:p.x,z:p.z,kind:p.kind,i})
  }
  function mask(h,k,quiet){
    const s=st(h),b=bodyOf(h);if(!masks[k]||!b||s.found||s.helper||h===now.seeker||s.mode==='mask'&&s.i===k)return;
    Object.assign(s,{mode:'mask',i:k,t:0,as:masks[k],pop:null});if(mine(h)){b.way=[];b.goal=null}
    if(!quiet)emit('mask',{h,mine:h===me(),x:b.x,z:b.z,kind:masks[k]})
  }
  // Where he stands when he is out again: where he came from, or the nearest free ground towards `to`.
  function outside(b,from,to){
    const near=q=>q&&gap(q,b)<2.4&&free(q);if(!to&&near(from))return {x:from.x,z:from.z};
    let best=null,cost=1e9;
    for(const r of [0,.45,.8,1.1,1.5,2])for(let i=0;i<(r?16:1);i++){
      const q={x:b.x+sin(i*PI/8)*r,z:b.z+cos(i*PI/8)*r};if(!free(q))continue;
      const n=r+(to?.9*abs(gap(q,to)-1.02):0);if(n<cost){cost=n;best=q}
    }
    return best||{x:b.x,z:b.z}
  }
  // `found`: that has a noise of its own.
  function leave(h,s=st(h),quiet,to,found){
    if(s.mode==='run')return;
    const b=bodyOf(h),was=s.mode,i=s.i;s.mode='run';s.i=-1;s.t=0;s.moved=0;
    if(b&&mine(h)){
      const q=outside(b,s.from,to);
      if(quiet){b.x=q.x;b.z=q.z;b.y=b.floor=floorY;b.pace=b.speed=0}
      else s.pop={x:b.x,z:b.z,to:q,t:0,h:to?atan2(to.x-q.x,to.z-q.z):atan2(q.x-b.x,q.z-b.z)};
      b.way=[];b.goal=null
    }
    if(!quiet&&!found&&b)emit('out',{h,mine:h===me(),x:b.x,z:b.z,kind:was==='place'?places[i].kind:masks[i],mask:was==='mask'})
  }
  // What the others must know of a body of mine. Said again now and then: a word may be lost. Right
  // after something new twice in a hurry: two in one bush must not find out about each other late.
  function report(h,quiet){
    const s=st(h);said[h]=time;s.echo=quiet?max(0,s.echo-1):2;const n=heroes.indexOf(h);
    if(s.mode==='place')tell(IN,n,s.i,+!!quiet);else if(s.mode==='mask')tell(MASK,n,s.i,+!!quiet);else tell(OUT,n,+!!quiet)
  }
  const go=(h,i)=>{enter(h,i);report(h)},wear=(h,k)=>{mask(h,k);report(h)},quit=h=>{leave(h);report(h)};

  // ---- Found!
  function found(h,by,quiet){
    const s=st(h),b=bodyOf(h),q=by&&bodyOf(by);if(!R||!b||s.found||s.helper||h===now.seeker)return false;
    s.found=true;s.by=by;s.foundAt=said[h]=time;s.film=0;s.was=s.mode;now.late=time;
    const kind=s.mode==='place'?places[s.i].kind:s.mode==='mask'?masks[s.i]:'';
    leave(h,s,quiet,q,true);if(kind)s.as=kind;
    emit('found',{h,by,mine:h===me(),did:by===me(),x:b.x,z:b.z,kind,mask:s.was==='mask',left:hiders().filter(hidden).length});
    // The more are found, the longer the rest may be sought.
    const more=hiders().some(hidden);if(now.nose===h)now.nose='';if(more&&!quiet){emit('plus',{n:bonus});if(R.boss())R.t-=bonus}
    share();return true
  }
  // Somebody looks into a place, or behind a false snowman.
  function poke(what,i,by,quiet){
    const f=what?now.fakes[i]:places[i];if(!f)return;
    now.checked[what+':'+i]=time;if(what)f.gone=f.gone||time;
    if(!quiet)emit('poke',{what,i,by,mine:by===me(),x:f.x,z:f.z,kind:what?f.kind:f.kind,joke:floor(((f.x*7.3+f.z*3.1+(R?R.seed:0))%4+4)%4)})
  }
  // What there is to look into from here: a place, a thing that stands about, somebody who runs about.
  const target={what:0,i:0,x:0,z:0,d:9,h:''};
  function aim(b,own=true){
    target.d=1e9;target.h='';const see=(what,i,x,z,d,h='')=>{if(d<target.d){target.what=what;target.i=i;target.x=x;target.z=z;target.d=d;target.h=h}};
    places.forEach((p,i)=>{if(time-(now.checked['0:'+i]||-99)<9&&!holder(i))return;const d=gap(b,p);if(d<p.reach)see(0,i,p.x,p.z,d/p.reach,holder(i))});
    now.fakes.forEach((f,i)=>{if(!f.gone){const d=gap(b,f);if(d<1.3)see(1,i,f.x,f.z,d/1.3)}});
    for(const h of R.players()){const s=now.st[h];if(!s||!hidden(h)||s.mode==='place')continue;const a=bodyOf(h),d=gap(b,a);if(d<1.35)see(2,heroes.indexOf(h),a.x,a.z,d/1.35,h)}
    return target.d<=1?target:null
  }
  // «Кто тут?»: the same button for all of them, it does not tell.
  // `who`: a friend led by the game means him, though another one sits even nearer.
  function check(by,who=''){
    if(who&&found(who,by)){tell(FOUND,heroes.indexOf(who),heroes.indexOf(by));return true}
    const b=bodyOf(by),q=aim(b);if(!q||time<busyTill&&by===me())return false;
    const {what,i,h}=q;if(by===me())busyTill=time+.7;
    if(!walk.away(b))b.heading+=turn(b.heading,atan2(q.x-b.x,q.z-b.z));
    if(h){if(found(h,by))tell(FOUND,heroes.indexOf(h),heroes.indexOf(by));return true}
    st(by).wrong++;poke(what,i,by);tell(POKE,what,i,heroes.indexOf(by));return true
  }

  // ---- The voice. A bark near a bush: whoever sits in it cannot help giggling.
  function startle(x,z,far=7.5){
    for(const h of heroes)if(hidden(h)){const s=now.st[h],b=bodyOf(h);if(s.mode!=='run'&&hypot(b.x-x,b.z-z)<far){s.shiver=1.7;if(far>8)s.hop=.62;emit('giggle',Object.assign({h},spotOf(h,s,b)))}}
  }
  const spotOf=(h,s,b)=>{const p=s.mode==='place'?places[s.i]:null;return {x:b.x,z:b.z,kind:p?p.kind:s.as,r:p&&p.r||.4,mask:s.mode==='mask',px:p?p.x:b.x,pz:p?p.z:b.z}};
  // «Ку-ку!»: he hops where he sits, and everybody hears where that is.
  function cuckoo(h){
    const s=st(h),b=bodyOf(h);s.hop=.62;s.shiver=max(s.shiver,.7);s.kukuAt=time;s.kuku++;emit('cuckoo',Object.assign({h,mine:h===me()},spotOf(h,s,b)))
  }
  // Too soon after the last one he only hops: a button that does nothing is a broken one for a child.
  const call=h=>{
    if(time-st(h).kukuAt<1.6){const s=st(h);if(s.hop<=0){s.hop=.62;emit('hop',Object.assign({h},spotOf(h,s,bodyOf(h))));tell(HOP,heroes.indexOf(h),1)}return false}
    cuckoo(h);tell(HOP,heroes.indexOf(h));return true};
  // Nose, ear, eyes or a yell: what one sees of it on every screen.
  function sniffing(by,of=''){const b=bodyOf(by),s=st(by);s.act=senses[by];s.actT=0;emit('sniff',{h:by,of,kind:s.act,mine:by===me(),x:b.x,z:b.z});if(by==='red')startle(b.x,b.z,11)}
  // He could not hold it back any longer.
  function burst(h){const s=st(h),b=bodyOf(h);s.shiver=1.7;s.kuku++;emit('giggle',Object.assign({h,mine:h===me(),own:true},spotOf(h,s,b)))}

  // ---- The round, see rounds.js
  function reset(){for(const h in now.st)delete now.st[h];now.seeker='';now.phase='';now.on=false;now.sniff=now.rest=now.heat=now.count=now.peek=now.look=now.left=now.of=0;now.aim=null;now.near=99;now.checked={};now.fakes=[];said={};done=0;busyTill=countAt=0;shoutAt=-9;pushed=0;now.things=[];now.nose=now.sense='';now.scent=[];now.held=false;now.shut=0;giggled=-99;now.tickle.reset();steps.reset();brains.reset()}
  function begin(r){
    R=r;reset();now.on=true;time=0;
    // Six false ones, thrown by the dice of this round: the same on every screen.
    const all=spots.map((p,i)=>({p,k:r.dice(i+20)})).sort((a,b)=>a.k-b.k).slice(0,6);
    now.fakes=all.map(({p},i)=>({x:p[0],z:p[1],k:floor(r.dice(i+50)*3),kind:masks[floor(r.dice(i+50)*3)],a:r.dice(i+60)*6.28,size:.9+.2*r.dice(i+70),gone:0}));
    for(const h of r.players()){
      const b=bodyOf(h),s=st(h);s.t=0;
      // Off Lili's back and out of the tree: everybody hides on his own feet.
      if(cat(h)&&mine(h)&&walk.tom&&b===walk.cat){if(walk.tom.on)walk.tom.alight();else if(walk.tom.den)walk.tom.release()}
    }
    if(r.boss()){now.phase='hide';appoint(choose());share();now.phase=''}
  }
  function phase(r,name,late){
    R=r;now.phase=name;now.late=time;read(r.extra);
    if(name==='seek'){
      openAt=time;if(now.seeker===me()&&walk.ordered&&walk.ordered()){const b=bodyOf(me());walk.send({x:b.x,z:b.z})}
      now.of=hiders().length;memory[now.seeker]=(memory[now.seeker]||0)+1;
      for(const h of r.players())if(hidden(h)&&mine(h)&&!live(h)&&st(h).mode==='run'&&!st(h).pop)brains.hurry(h);
      now.peek=now.look=0;now.things=hiders().filter(hidden).map(h=>({h,x:base.x+lay[h][0],z:base.z+lay[h][1]}));if(late)now.rest=1;emit('open',Object.assign({h:now.seeker,mine:now.seeker===me(),late:!!late},here()))
    }else emit('hide',{h:now.seeker,mine:now.seeker===me(),late:!!late})
  }
  const round={title:'Прятки',icon:'seek-game',words:'Один ищет, остальные прячутся!',phases:[['hide',hideFor],['seek',seekFor]],min:2,max:4,bots:true,pranks:false,late:true,
    // Whom nobody plays comes along, the cat too: he is fetched before they are counted.
    call(){if(walk.tom&&!walk.tom.out&&walk.who!=='cat'&&(!walk.crew||walk.crew.owner(walk.crew.skin())===walk.crew.me()))walk.tom.come()},
    ok:()=>!walk.over&&!(walk.car&&walk.car.riding())&&!(walk.guests&&walk.guests.playing()),
    begin,phase,
    extra(r){R=r;read(r.extra)},
    // Whoever comes while they count may still hide, later he helps to seek.
    join(r,h){const s=now.st[h]=blank();if(now.phase==='seek'){s.helper=true;s.foundAt=time-2;share()}},
    part(r,h){
      const s=now.st[h];if(s&&s.mode!=='run')leave(h,s,!mine(h));
      if(bodyOf(h))undress(bodyOf(h));if(h===now.seeker){now.seeker='';if(r.boss()&&r.players().length)replace()}
    },
    tick(r,dt){
      if(!r.boss())return;
      if(!now.seeker||!r.in(now.seeker)){replace();return}
      if(now.phase==='hide'){
        // Nobody has to wait for nothing: all of them sit still, and she has stood at the tree. The rest is
        // counted in one breath, up to twenty, so that one knows: now she comes.
        const list=hiders();
        if(r.t>7&&list.length&&list.every(h=>{const s=now.st[h];return s&&s.mode!=='run'&&!s.pop&&s.t>(live(h)?s.mode==='mask'?5:3.2:1.2)})&&(r.t>13||gap(bodyOf(now.seeker),base)<.8))r.t=max(r.t,r.len-2.6)
      }else if(now.phase==='seek'){
        if(hiders().every(h=>!hidden(h))){done+=dt;if(done>4.4)r.next()}else done=0
      }
    },
    end(){finish()},
    label(r){
      const m=me(),left=hiders().filter(hidden).length,of=hiders().length;
      if(now.phase==='hide')return m===now.seeker?'Считай и слушай!':'Прячься скорее!';
      return hidden(m)?now.tickle.on?'Тс-с! Не хихикай!':steps.loud(m)>.3&&st(m).mode==='run'?'Тише! Слышно!':'Тс-с! Сиди тихо.':'Нашли: '+(of-left)+' из '+of
    },
    awards(r){
      const of=hiders(),all=of.length>0&&of.every(h=>!hidden(h));
      return r.players().map(h=>{
        const s=st(h);
        if(h===now.seeker)return all?{hero:h,title:'Супернос',icon:'seek-nose',medal:of.length>1||now.late-openAt<40?'seek-nose':''}:{hero:h,title:'Настоящий сыщик',icon:'seek-game'};
        if(hidden(h))return {hero:h,title:'Невидимка',icon:'seek-ghost',medal:time-openAt>35?'seek-invisible':''};
        if(s.helper&&!s.as)return {hero:h,title:'Быстрый помощник',icon:'seek-game'};
        return {hero:h,title:titles[s.as]||'Быстрые ноги',icon:'seek-game'}
      })
    }};
  // The seeker has gone: somebody else goes on.
  function replace(){const h=choose(now.seeker||'-');if(h){appoint(h);share()}}
  function finish(){
    // Everybody comes out by himself, onto his feet and with nothing of the game on him.
    for(const h of heroes){const b=bodyOf(h),s=now.st[h];if(!b)continue;if(s&&s.mode!=='run')leave(h,s,!R||!R.in(h));if(s&&s.pop&&mine(h)){b.x=s.pop.to.x;b.z=s.pop.to.z;s.pop=null}if(s&&mine(h)&&!free(b,.2)){const q=outside(b,null);b.x=q.x;b.z=q.z}if(s&&mine(h)){b.y=b.floor=floorY;b.pace=b.speed=0;b.way=[];b.goal=null}undress(b)}
    emit('off',{});now.on=false;now.phase='end'
  }

  // ---- Every small step
  const brains=makeBrains({walk,nav,random,now,places,masks,base,kit,st,hidden,seeks,hiders,bodyOf,free,holder,live,mine,go,wear,check,call,shout,sniffing,seeker:seekerBody,time:()=>time,since:()=>time-openAt,leave:quit,near:aim});
  function count(){if(now.count<20){now.count++;emit('count',Object.assign({n:now.count,h:now.seeker,mine:true},here()))}}
  function shout(by){
    const b=bodyOf(by);if(time-shoutAt<3)return;shoutAt=time;startle(b.x,b.z);tell(SHOUT,b.x,b.z)
  }
  function trace(h,s,b){
    if(b.air&&b.y>.05)return;
    const off=pool(b)?'wet':b.y>.28?'high':'',was=leaveTrail(s.trail,b,time,off);
    if(off==='wet'&&!s.wet)emit('wet',{h,x:b.x,z:b.z,k:clamp(b.pace/2.4,.3,1)});s.wet=off==='wet';
    if(was&&h===me()&&live(h))emit('lost',{h,x:b.x,z:b.z,why:was})
  }
  function step(h,dt,push,input){
    const s=st(h),b=bodyOf(h),own=h===me(),m=mine(h);if(!b)return;
    s.t+=dt;s.hop=max(0,s.hop-dt);s.shiver=max(0,s.shiver-dt);
    const q=seekerBody(),D=q&&now.phase==='seek'?gap(q,b):99;
    // He looks out now and then, and ducks when somebody comes near.
    const out=now.phase==='hide'||s.hop>0||D>3.4&&(time+heroes.indexOf(h)*1.7)%5.4<1.7;s.peep+=((out?1:0)-s.peep)*ease(dt,out?6:9);
    s.near=clamp((4.5-D)/2.5,0,1);
    if(hidden(h)&&s.mode!=='place')trace(h,s,b);if(s.act&&(s.actT+=dt)>(s.act==='ear'?smell:1.5))s.act='';if(s.act==='nose'&&m&&s.at&&(b.pace||0)<.6)b.heading+=turn(b.heading,atan2(s.at.x-b.x,s.at.z-b.z))*ease(dt,9);if(s.act==='nose'&&m)b.dip=max(b.dip||0,.85*max(0,sin(min(1,s.actT/1.4)*PI)));
    if(s.pop&&m){
      const p=s.pop;p.t+=dt;const u=min(1,p.t/popFor);b.x=p.x+(p.to.x-p.x)*u;b.z=p.z+(p.to.z-p.z)*u;b.heading+=turn(b.heading,p.h)*ease(dt,12);b.pace=b.speed=0;b.y=b.floor=floorY;if(u>=1)s.pop=null;return
    }
    if(s.found&&!s.film&&time-s.foundAt>late&&s.by&&mine(s.by)){
      // Found and out of the leaves: a hug or a lick, whoever has found him begins.
      s.film=1;const a=bodyOf(s.by),f=joy[cat(s.by)?'cat':s.by];if(a&&walk.antics&&gap(a,b)<2.2&&s.by!==h)walk.antics.film(f[h],s.by,h,0)
    }
    if(h===now.seeker&&now.phase==='hide'){
      if(!m)return;
      if(gap(b,base)>.14){if(kit.go(b,base,3.6,dt,.12)&&gap(b,base)<.9){b.x+=(base.x-b.x)*ease(dt,6);b.z+=(base.z-b.z)*ease(dt,6)}}
      else{kit.rest(b,dt);b.heading+=turn(b.heading,base.heading)*ease(dt,8)}
      if(!live(h)){brains.count(h,dt);return}
      if(!own)return;
      // The number goes on by itself, the button only makes a rhythm of it.
      now.shut+=dt;if(now.count<20&&time>countAt&&R.t>1.5+now.count*(hideFor-2)/20){countAt=time+.12;count()}
      // The thumb parts the paws a little, they close again by themselves. Everybody hears of it.
      if(push<.2)armed=true;else if(push>.35&&armed&&s.t>1.5){armed=false;now.look=1.15;emit('peep',{h,mine:true,x:b.x,z:b.z});tell(PEEP,heroes.indexOf(h))}
      now.look=max(0,now.look-dt);now.peek+=((now.look>0?1:0)-now.peek)*ease(dt,now.look>0?9:7);return
    }
    if(s.mode==='place'){
      const p=places[s.i];
      const taken=(holder(s.i)||h)!==h;
      if(!m){if(taken||gap(b,p)>2.6)s.lostFor=(s.lostFor||0)+dt;else s.lostFor=0;if(s.lostFor>1){s.mode='run';s.i=-1;s.lostFor=0}return}
      // Two have jumped into the same place: the first one of the four stays, the other one bounces off.
      // Never by who was there earlier: every screen has a clock of its own and would say «me». Nobody is
      // driven out of an old place by this, the button does not offer one that is taken. The others know
      // the rule too: whoever has lost the place there stands outside, even if his word got lost.
      if(taken){emit('full',{h,mine:own,x:b.x,z:b.z});quit(h);return}
      const from=now.phase==='seek'&&q||base;
      if(p.kind==='trunk'){const a=atan2(p.x-from.x,p.z-from.z);s.turn=s.turn===undefined?a:s.turn+clamp(turn(s.turn,a),-1.9*dt,1.9*dt);b.pace=min(1.2,abs(turn(s.turn,a))*3)}
      else b.pace=0;
      const to=sit(p,h,from,s.turn),k=s.t<.4?ease(dt,9):1;b.x+=(to.x-b.x)*k;b.z+=(to.z-b.z)*k;
      if(p.kind!=='bench'||s.t<.5)b.heading+=turn(b.heading,to.heading)*ease(dt,p.kind==='trunk'?14:s.t<.5?12:2.5);b.speed=clamp(b.pace/2.42,0,1);b.y=b.floor=floorY;
      // A firm push on the stick and he runs off.
      if(own&&live(h)){pushed=push>.4&&s.t>.6?pushed+dt:0;if(pushed>.32||s.t>.6&&walk.ordered&&walk.ordered()){pushed=0;quit(h)}}else brains.hide(h,dt);
      return
    }
    if(s.mode==='mask'){
      if(!m)return;
      if(own&&live(h)){
        const v=now.phase==='hide'?1.7:1.15,ox=b.x,oz=b.z,order=walk.ordered&&walk.ordered();
        if(push>.12)kit.step(b,input.x/push*2,input.z/push*2,v*min(1,push),dt);
        else if(order){if(kit.go(b,order,v,dt,.15))walk.send({x:b.x,z:b.z})}else{b.pace=0;b.speed=0}
        s.rest=push>.12||order?0:(s.rest||0)+dt;
        dared(s,hypot(b.x-ox,b.z-oz),D,dt)
      }else brains.hide(h,dt);
      return
    }
    if(!m)return;
    // On her own feet nobody runs right through a snowman.
    for(const f of now.fakes)if(!f.gone){const d=gap(b,f),r=.36;if(d<r&&b.pace>.1)nav.move(b,(b.x-f.x)/(d||1)*min(.05,r-d),(b.z-f.z)/(d||1)*min(.05,r-d),b.radius||.25)}
    if(own&&live(h))return;
    if(hidden(h))brains.hide(h,dt);else brains.seek(h,dt)
  }
  // ---- Who is heard. On the screen of whoever counts or seeks: where from. On that of one who hides: his own feet.
  function hearing(dt){
    const m=me(),a=bodyOf(m),dark=m===now.seeker&&now.phase==='hide',ears=dark||now.phase==='seek'&&!hidden(m),q=seekerBody();
    for(const h of R.players()){
      const b=bodyOf(h),s=st(h);if(!b)continue;const k=steps.move(h,b,dt);
      if(dark&&hidden(h)&&!live(h)&&(s.tease=(s.tease===undefined?2+random()*3:s.tease)-dt)<0){s.tease=3.5+random()*4;const d=gap(a,b);emit('tease',{h,x:b.x,z:b.z,k:1-.6*min(1,d/30)})}
      if(!k||s.mode!=='run'||s.pop)continue;
      if(h===m){if(hidden(m))emit('feet',{h,x:b.x,z:b.z,k,seek:now.phase==='seek',mine:true})}
      else if(ears&&hidden(h)){const d=gap(a,b),far=dark?30:16;if(d<far)emit('noise',{h,x:b.x,z:b.z,k:k*(1-.7*d/far),dark})}
      else if(hidden(m)&&h===now.seeker&&now.phase==='seek'){const d=gap(a,b);if(d<12)emit('noise',{h,x:b.x,z:b.z,k:k*(1-.7*d/12),foe:true})}
      // A seeker led by the game has ears as well.
      if(now.phase==='seek'&&live(h)&&hidden(h)&&q&&mine(now.seeker)&&!live(now.seeker)&&gap(q,b)<4+6*k)brains.hears(now.seeker,b)
    }
  }
  // Right before his nose stands somebody who seeks: it tickles. Hold the button, else one hears him.
  function tickles(dt){
    const m=me(),s=now.st[m],b=bodyOf(m),q=now.tickle;let near=0;
    if(now.phase==='seek'&&hidden(m)&&s&&s.mode!=='run'&&s.t>.8)for(const h of R.players())if(seeks(h)){const c=bodyOf(h);if(c)near=max(near,clamp((4.2-gap(b,c))/2.8,0,1))}
    if(q.tick(dt,near,now.held)){burst(m);tell(GIGGLE,heroes.indexOf(m));if(time-giggled>10&&!live(now.seeker)&&mine(now.seeker)){giggled=time;brains.hears(now.seeker,b)}}
    if(!q.on)now.held=false
  }
  // The girl hears each of them breathe, Winter sees every leaf that trembles, as long as the sense is awake.
  let pulse=0,giggled=-99;
  function feels(dt){
    if(!now.sense||!(now.sniff>0)){now.sense='';return}
    const m=me(),a=bodyOf(m),ear=now.sense==='ear';if((pulse-=dt)>0)return;pulse=ear?.85:.75;
    for(const h of R.players())if(hidden(h)&&h!==m){const s=st(h),b=bodyOf(h),d=gap(a,b),far=ear?20:11;if(d>far)continue;if(!ear)s.shiver=max(s.shiver,.8);emit(ear?'breath':'tremble',Object.assign({h,k:1-.7*d/far},spotOf(h,s,b)))}
  }
  // Under the very nose of the seeker, and she has not noticed: that is worth a medal.
  function dared(s,d,D,dt){
    if(now.phase!=='seek'||s.brave)return;
    if(D<6.5&&d>0){s.dare+=d;s.dareAt=time}else if(D>12)s.dare=max(0,s.dare-dt*.2);
    if(s.dare>2.4&&time-s.dareAt>4){s.brave=true;emit('brave',{});emit('medal',{id:'seek-walker'})}
  }
  function tick(dt,push=0,input){
    if(!playing()){if(now.phase==='end'||now.on)for(const h of heroes)if(bodyOf(h))undress(bodyOf(h));if(R&&(!rounds||rounds.now()!==R)){R=null;now.phase='';reset()}return}
    if(rounds&&rounds.now()!==R){finish();R=null;reset();return}
    time+=dt;now.time=time;now.sniff=max(0,now.sniff-dt);now.rest=max(0,now.rest-dt);
    if(!now.seeker)return;
    const m=me();for(const h of R.players())step(h,dt,push,input);
    hearing(dt);tickles(dt);feels(dt);
    // My own word, now and then once more.
    for(const h of R.players())if(mine(h)&&h!==now.seeker&&hidden(h)&&time-(said[h]||0)>(st(h).echo?soon:again))report(h,true);
    // Whoever has found somebody says so until the boss has it in his list, from there it comes to all.
    for(const h of R.players()){const s=st(h);if(s.found&&s.by&&mine(s.by)&&!R.boss()&&!(floor((R.extra-1)/4)&bit(h))&&time-(said[h]||0)>soon){said[h]=time;tell(FOUND,heroes.indexOf(h),heroes.indexOf(s.by))}}
    // How hot it is, and the heart: both for whoever seeks and for whoever is sought.
    const a=bodyOf(m);now.near=99;
    if(now.phase==='seek'&&a){
      if(hidden(m)){const q=seekerBody();if(q)now.near=gap(q,a)}
      else for(const h of R.players())if(hidden(h))now.near=min(now.near,gap(bodyOf(h),a));
      now.heat+=(clamp((13-now.near)/10.5,0,1)-now.heat)*ease(dt,4);
      if(now.near<7.5&&(beatAt-=dt)<=0){beatAt=clamp(.36+now.near*.13,.42,1.4);emit('heart',{x:a.x,z:a.z,near:now.near,mine:true})}
    }
    now.left=hiders().filter(hidden).length;now.of=hiders().length;
    // What they look like, on this very screen. Nobody in it: nothing of the game stays on him.
    for(const h of heroes){const b=bodyOf(h);if(!b)continue;if(R&&R.in(h))dress(b,h,st(h),{seeker:h===now.seeker,phase:now.phase,time,held:now.held&&h===me(),act:st(h).act,actT:st(h).actT,creep:hidden(h)&&st(h).mode==='run'&&steps.pace(h)>.35&&steps.pace(h)<1.65,place:st(h).mode==='place'?places[st(h).i]:null,since:time-st(h).foundAt,acting:!!walk.antics&&!!walk.antics.acting(h)},dt);else undress(b)}
  }

  // ---- The yellow button
  const put=(id,label,icon,at,range,bias,tap,hop=0,soon=false)=>Object.assign({},{id,label,icon,at,range,bias,tap,hop,soon});
  const word={bush:'В кустик!',trunk:'За дерево!',bench:'Под лавку!',castle:'В домик!',sand:'Под ведро!',wall:'К стенке!',heap:season==='winter'?'В сугроб!':'В сено!',table:'Под стол!',boughs:'Под ёлку!'};
  const spot=[];
  function offers(lead){
    spot.length=0;
    if(!playing()){
      // At the tree where one counts.
      if(rounds&&!rounds.now()&&hypot(lead.x-base.tree.x,lead.z-base.tree.z)<1.9&&!rounds.why('seek'))spot.push(put('seek-call','Прятки!','seek-game',base.tree,1.9,1.1,()=>rounds.start('seek')));
      return spot
    }
    const m=me(),s=st(m),b=bodyOf(m);if(!R.in(m)||s.pop||!now.seeker)return spot;
    if(m===now.seeker&&now.phase==='hide'){spot.push(put('seek-count',now.count<20?numbers[now.count]+'!':'Иду искать!','seek-count',lead,9,0,count,0,true));return spot}
    if(!hidden(m)){
      if(now.phase!=='seek'||time<busyTill)return spot;
      const q=aim(b);if(q){now.aim=Object.assign(now.aim||{},{x:q.x,z:q.z,t:time,w:q.what===0?1.25:1});spot.push(put('seek-look','Кто тут?','seek-look',lead,9,-4,()=>check(m),1,true))}
      if(m==='dog'){
        // One of the things they have left at the tree: whose nose has it, sees his trail.
        const o=now.things.filter(o=>hidden(o.h)&&gap(o,b)<.98).sort((p,q)=>gap(p,b)-gap(q,b))[0];
        if(o&&(now.nose!==o.h||!now.rest)){spot.push(put('seek-thing-'+o.h,'Понюхать!','hush-'+o.h,o,2,-2,()=>sniff(o.h),1,true));return spot}
      }
      if(!now.rest)spot.push(put('seek-sniff',{dog:'Нюх!',girl:'Слушать!',cat:'Приглядеться!',red:'Напугать!'}[m],{dog:now.nose&&hidden(now.nose)?'hush-'+now.nose:'seek-nose',girl:'hush-ear',cat:'hush-eye',red:'hush-shout'}[m],lead,9,0,()=>sniff()));
      return spot
    }
    if(s.mode==='run'){
      let i=-1,d=1e9;places.forEach((p,k)=>{const n=gap(b,p)/(p.reach+.35);if(n<1&&n<d&&!holder(k)&&!(p.kind==='bench'&&cat(m)===null)){d=n;i=k}});
      if(i>=0)spot.push(put('seek-in'+i,word[places[i].kind],'seek-in-'+(places[i].kind==='heap'&&season==='winter'?'drift':places[i].kind),lead,9,-4,()=>go(m,i),1,true));
      else spot.push(put('seek-mask','Маскировка!',icon(masks[next(s)]),lead,9,0,()=>wear(m,next(s)),now.phase==='seek'?1:0,true));
      return spot
    }
    if(now.tickle.on){spot.push(Object.assign(put('seek-hush','Держи! Тс-с!','hush-shh',lead,9,-6,null,2,true),{hold:{down(){now.held=true},up(){now.held=false}}}));return spot}
    if(s.mode==='mask'&&now.phase==='hide')spot.push(put('seek-other'+s.i,'Другая!',icon(masks[(s.i+1)%3]),lead,9,0,()=>{s.last=(s.i+1)%3;wear(m,s.last)},0,true));
    else spot.push(put('seek-cuckoo','Ку-ку!','cuckoo',lead,9,0,()=>call(m),0,true));
    return spot
  }
  const next=s=>s.last===undefined?s.last=floor(random()*3):s.last;
  // `h`: whose thing she has sniffed at. Without it she goes on with the scent she has, or takes the nearest one.
  function sniff(h=''){
    const m=me(),b=bodyOf(m);now.sniff=smell;now.rest=smell+pause;now.sense=senses[m];pulse=0;
    if(m==='dog'){
      let v=h||now.nose;if(!v||!hidden(v)){let d=1e9;v='';for(const o of hiders())if(hidden(o)){const n=follow(scentOf(o),b,40)[0],k=n?gap(n,b):30+gap(bodyOf(o),b);if(k<d){d=k;v=o}}}
      now.nose=v;now.scent=v?follow(scentOf(v),b,h?99:8):[];now.scentAt=time;now.sense=''
    }
    st(m).at=h?now.things.find(o=>o.h===h)||null:null;if(m==='red')shoutAt=time;
    if(m==='cat'&&!R.players().some(o=>hidden(o)&&gap(bodyOf(o),b)<11))emit('calm',{x:b.x,z:b.z});
    sniffing(m,m==='dog'?now.nose:'');tell(SNIFF,heroes.indexOf(m),m==='dog'?heroes.indexOf(now.nose)+1:0)
  }
  // The scent begins at the tree, whoever seeks starts there: along the ways to where his own trail comes
  // nearest, and from there as he has really run. Whoever has come late has not seen that: then all the way.
  function scentOf(h){
    const s=st(h),b=bodyOf(h),l=s.trail.l,out=[];if(!b)return out;
    let j=-1,d=1e9;l.forEach((p,i)=>{const n=gap(p,base)-i*.05;if(n<d){d=n;j=i}});const end=l.length>5?l[j]:b,t=l.length>5?l[j].t:openAt-6;
    let a={x:base.x,z:base.z},k=1;
    for(const q of nav.path(a,[{x:end.x,z:end.z}])){const n=gap(a,q),x=(q.x-a.x)/(n||1),z=(q.z-a.z)/(n||1);for(let d=.3;d<n;d+=.46){k=-k;out.push({x:a.x+x*d+z*.09*k,z:a.z+z*d-x*.09*k,a:atan2(x,z),s:k,t})}a=q}
    if(l.length>5)for(let i=j;i<l.length;i++)out.push(l[i]);return out
  }

  // ---- The round voice button: the seeker makes the bushes giggle, a hidden one gives himself away.
  function voice(){
    if(!playing())return false;
    const m=me(),b=bodyOf(m);if(!R.in(m)||!b)return false;
    const own=m!=='girl';
    if(hidden(m)&&st(m).mode!=='run'){if(!call(m))return true;return !own}
    if(now.phase==='seek'&&!hidden(m)){if(!own)emit('call',{x:b.x,z:b.z});shout(m);return !own}
    if(!own){emit('call',{x:b.x,z:b.z});return true}
    return false
  }
  // ---- What the lens shows
  const shot={id:'',x:0,z:0,yaw:0,far:2.2,y:.6,high:1.1,free:false,soft:true},thrill={on:false,side:1,a:0,far:3,t:0};
  // The middle of the picture must not lie in a wall: from in there the lens finds no way out. It moves
  // towards the lens then, which stays where it is and looks the same way.
  function before(a){
    let r=0;while(r<shot.far-.8&&!nav.valid(shot.x+sin(a)*r,shot.z+cos(a)*r,.2))r+=.1;
    shot.x+=sin(a)*r;shot.z+=cos(a)*r;shot.far-=r;shot.yaw=-a;return shot
  }
  // Nobody near: past his own head one looks to where the seeker is, so one sees her coming. When there is a wall
  // behind him the lens stands beside it. It turns slowly: she runs to and fro.
  const caughtOf={at:-1,a:0},guard={id:'',a:0,t:0,to:0,next:0};
  function watch(b,q,girl){
    const id='seek-watch'+now.st[me()].i,far=girl?3.3:2.7;
    if(time>guard.next||guard.id!==id){
      guard.next=time+.6;const line=atan2(b.x-q.x,b.z-q.z)+.22;let best=-9;
      for(let k=0;k<13;k++){const w=line+(k%2?1:-1)*floor((k+1)/2)*.3;let n=0;for(let i=1;i<8;i++){if(!nav.valid(b.x+sin(w)*(.5+far*i/8),b.z+cos(w)*(.5+far*i/8),.12))break;n++}const v=n-.55*floor((k+1)/2)-(guard.id===id?.5*abs(turn(guard.a,w)):0);if(v>best){best=v;guard.to=w}}
    }
    if(guard.id!==id){guard.id=id;guard.a=guard.to}else guard.a+=clamp(turn(guard.a,guard.to),-1,1)*ease(min(.1,max(0,time-guard.t)),1.3);
    guard.t=time;shot.id=id;shot.x=b.x;shot.z=b.z;shot.far=far;shot.y=girl?.85:.55;shot.high=girl?1.7:1.4;shot.soft=true;return before(guard.a)
  }
  function view(aspect=1.3){
    if(!playing())return null;
    const m=me(),s=now.st[m],b=bodyOf(m);if(!s||!b)return null;
    // Found! He tumbles out and is hugged: both of them from the side, on both screens.
    if(now.phase==='seek'&&!(walk.ordered&&walk.ordered()))for(const h of R.players()){
      const f=st(h),t=time-f.foundAt;if(!f.found||t>3.1||f.by!==m&&h!==m||!f.by||f.by===h)continue;const a=bodyOf(h),c=bodyOf(f.by);if(!a||!c||gap(a,c)>2.6)continue;
      if(caughtOf.at!==f.foundAt){
        const line=atan2(c.x-a.x,c.z-a.z),x=(a.x+c.x)/2,z=(a.z+c.z)/2;let best=-1;caughtOf.at=f.foundAt;
        for(const k of [1,-1,.6,-.6,1.4,-1.4]){const w=line+k*PI/2;let n=0;while(n<9&&nav.valid(x+sin(w)*(.4+n*.3),z+cos(w)*(.4+n*.3),.14))n++;if(n>best+(k===1||k===-1?0:.5)){best=n;caughtOf.a=w}}
      }
      shot.id='seek-found'+h;shot.x=(a.x+c.x)/2;shot.z=(a.z+c.z)/2;shot.far=2.5;shot.y=h==='girl'||f.by==='girl'?.7:.42;shot.high=shot.y+.45;shot.soft=true;return before(caughtOf.a)
    }
    if(!hidden(m)||s.mode==='run'||walk.ordered&&walk.ordered())return null;
    const p=s.mode==='place'?places[s.i]:null,q=seekerBody(),girl=m==='girl';
    // In the little house nothing but the round window shows him: from there, all the time, and no wall pushes the lens.
    if(p&&p.kind==='castle'){shot.id='seek-castle';shot.x=b.x;shot.z=b.z;shot.far=girl?3.1:2.7;shot.y=.95;shot.high=1.5;thrill.on=false;return before(p.a-.25)}
    // A snowman who has stood still for a while looks out for her as well. A push on the stick, and one walks on.
    if(s.mode==='mask'&&now.phase==='seek'&&s.rest>1.5&&s.t>3&&q)return watch(b,q,true);
    // First a look at his face among the leaves.
    const face=(more=0)=>{
      const a=p&&p.kind==='trunk'?b.heading+PI*.62:b.heading+(p&&p.kind==='wall'?.85:.4);
      shot.id='seek'+s.mode+s.i;shot.x=b.x;shot.z=b.z;shot.yaw=-a;shot.far=girl?2.5:2.1;shot.y=girl?.8:.45;shot.high=girl?1.25:.95;shot.far+=more;shot.high+=more*.3;shot.soft=true;thrill.on=false;return shot
    };
    if(s.t<2.3&&(p||b.pace<.1))return face();
    // The seeker is quite near: both in one picture, from the side, his held breath and her nose.
    const d=q&&now.phase==='seek'?gap(q,b):99,tall=aspect<1,near=p&&s.t>2.3&&d>.7&&d<(tall?thrill.on?2.4:1.6:thrill.on?5.4:4)&&(p.kind!=='wall'||sin(p.a)*(q.x-b.x)+cos(p.a)*(q.z-b.z)>-.2);
    // Flat against a wall the usual lens could stand behind it: so one goes on looking at him from the
    // front, also as long as the seeker is somewhere behind that wall.
    if(!near){thrill.on=false;return p&&p.kind==='wall'?face(1.1):p?watch(b,q&&now.phase==='seek'?q:base,girl):null}
    const x=(b.x+q.x)/2,z=(b.z+q.z)/2,line=atan2(q.x-b.x,q.z-b.z),far=tall?max(2.6,1.5+d*1.1):max(2.6,1.7+d*.78),clear=k=>{let n=0;for(let i=1;i<6;i++)if(nav.valid(x+sin(line+k*PI/2)*far*i/5,z+cos(line+k*PI/2)*far*i/5,.12))n++;return n};
    // With a wall at his back only the side before it is any good.
    const wall=p.kind==='wall';
    if(!thrill.on){const l=wall?cos(line+PI/2-p.a):clear(1),r=wall?-l:clear(-1);thrill.on=true;thrill.side=l===r?(abs(turn(b.heading,line+PI/2))<PI/2?1:-1):l>r?1:-1;thrill.a=line+thrill.side*PI/2;if(wall)thrill.a=p.a+clamp(turn(p.a,thrill.a),-.8,.8);thrill.far=far;thrill.t=time}
    const k=ease(min(.1,max(0,time-thrill.t)),1.8),to=line+thrill.side*PI/2;thrill.t=time;thrill.a+=turn(thrill.a,wall?p.a+clamp(turn(p.a,to),-.8,.8):to)*k;thrill.far+=(far-thrill.far)*k;
    shot.id='seek-near'+s.i;shot.x=x;shot.z=z;shot.far=thrill.far;shot.y=.55;shot.high=1.25+.12*thrill.far;shot.soft=true;return before(thrill.a)
  }
  const wish=()=>{
    if(!playing()||now.phase!=='seek'||hidden(me())||!R.in(me()))return null;
    // First of all the things at the tree.
    if(me()==='dog'&&!now.nose&&now.things.length&&!now.rest){const b=bodyOf('dog'),o=now.things.filter(o=>hidden(o.h)&&gap(o,b)<6).sort((p,q)=>gap(p,b)-gap(q,b))[0];if(o){wishes.icon='hush-'+o.h;wishes.at=o;wishes.say='Понюхай: чьё это?';return wishes}}
    const h=now.near<4.6?'seek-hot':now.near<9?'seek-warm':'seek-cold';wishes.icon=h;wishes.at=walk.lead();wishes.say=h==='seek-hot'?'Горячо! Совсем рядом!':h==='seek-warm'?'Теплее…':'Холодно. Беги дальше!';return wishes
  };
  const lump=[];
  // The giggle that wants out, red at the end.
  const gauge=()=>{const q=now.tickle;return playing()&&q.on&&hidden(me())?{value:q.v,from:0,to:.5,warm:[.5,.78],hot:[.78,1],fill:true,icon:'hush-shh'}:null};
  return {now,round,offers,voice,view,wish,tick,gauge,steps,sniff,scentOf,
    has(b){
      if(!playing())return false;
      const h=heroOf(b),s=now.st[h];if(!h||!s||!R.in(h))return false;
      return h===now.seeker&&now.phase==='hide'||s.mode!=='run'||!!s.pop||s.found&&time-s.foundAt<late+.3||!live(h)
    },
    loose:playing,still:playing,
    // Nobody may read on the screen where he is: no name, no face on the map, nobody runs to him.
    secret:b=>playing()&&hidden(heroOf(b))&&heroOf(b)!==me(),nameless:b=>playing()&&(hidden(heroOf(b))||now.phase==='hide'),
    lumps(){
      lump.length=0;if(!playing())return lump;
      for(const f of now.fakes)if(!f.gone)lump.push({x:f.x,z:f.z,r:.34,h:1});
      const p=places.find(p=>p.kind==='heap');lump.push({x:p.x,z:p.z,r:p.r,h:.6});
      for(const h of heroes){const s=now.st[h];if(s&&s.mode==='mask'&&hidden(h)&&h!==me()){const b=bodyOf(h);lump.push({x:b.x,z:b.z,r:.34,h:1})}}
      return lump
    },
    jump(){
      if(!playing()||!R.in(me()))return false;const m=me();
      if(m===now.seeker&&now.phase==='hide')return true;
      if(st(m).mode==='run')return false;
      if(st(m).hop<=0){st(m).hop=.62;const b=bodyOf(m);emit('hop',Object.assign({h:m},spotOf(m,st(m),b)));tell(HOP,heroes.indexOf(m),1)}return true
    },
    // Somebody has stopped the walk: up on his feet, the round goes on.
    release(){now.held=false;if(!playing())return;const m=me(),s=now.st[m];if(s&&s.mode!=='run'&&mine(m)&&walk.lead()===bodyOf(m)){leave(m,s,true);report(m)}},
    hear(from,op,...v){
      if(!playing())return;
      const h=heroes[v[0]];
      if(op===IN||op===MASK||op===OUT){
        if(!h||!R.in(h)||mine(h))return;
        if(op===IN)enter(h,v[1],!!v[2]);else if(op===MASK)mask(h,v[1],!!v[2]);else leave(h,st(h),!!v[1])
      }else if(op===FOUND){if(h&&R.in(h)&&heroes[v[1]])found(h,heroes[v[1]])}
      else if(op===POKE)poke(v[0]?v[0]:0,v[1],heroes[v[2]]);
      else if(op===HOP){if(h&&hidden(h)){if(v[1]){st(h).hop=.62;const b=bodyOf(h);emit('hop',Object.assign({h},spotOf(h,st(h),b)))}else cuckoo(h)}}
      else if(op===SHOUT)startle(v[0],v[1]);
      else if(op===SNIFF&&h&&bodyOf(h))sniffing(h,heroes[v[1]-1]);
      else if(op===GIGGLE&&h&&hidden(h)&&!mine(h))burst(h);
      else if(op===PEEP&&h&&bodyOf(h)){const b=bodyOf(h);emit('peep',{h,x:b.x,z:b.z})}
    },
    greet(){for(const h of heroes)if(playing()&&R.in(h)&&mine(h)&&now.st[h])said[h]=time-again+.4},
    // For a test and for the pictures.
    found,check,stateOf:st,hidden,hiders,seeks,aim,bodyOf}
}
const senses={girl:'ear',dog:'nose',cat:'eye',red:'roar'};
export const numbers=['Раз','Два','Три','Четыре','Пять','Шесть','Семь','Восемь','Девять','Десять','Одиннадцать','Двенадцать','Тринадцать','Четырнадцать','Пятнадцать','Шестнадцать','Семнадцать','Восемнадцать','Девятнадцать','Двадцать'];
// What the others are called at the end, after where they have been found.
const titles={bush:'Листик на макушке',trunk:'Друг деревьев',bench:'Король скамейки',castle:'Житель замка',sand:'Ведёрко с ушами',wall:'Тихий часовой',heap:'Голова из кучи',table:'Гость под столом',boughs:'Ёлочный житель',
  snowman:'Ходячий снеговик',drift:'Живой сугроб',fir:'Ёлочка с лапками',box:'Коробка с ушами',gnome:'Садовый гном'};
