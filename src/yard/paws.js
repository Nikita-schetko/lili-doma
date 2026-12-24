import {spruce,bushes,props,trees,sideOf,courtyard} from './layout.js';
import {softly} from './roles.js';
import {clamp,turn} from '../navigation.js';

// «Где моя девочка?» and what else belongs to Lili alone: she puts her paws over her eyes, the
// girl hides, and a trail of pink shoe prints that only a nose can see leads round a lamp and
// along a path to a bush that giggles. Then both roll in the grass. Now and then the trail is
// a ring and the girl has been tiptoeing behind her all the time. A girl with a player of her
// own really hides, and the trail is the way she has really gone.
// Also here: the gallop, and the print that stays where Lili has rolled on her back.
// No polygons and no page: Node plays it. What one sees and hears of it is in paws-parts.js.
const {PI,sin,cos,abs,min,max,hypot,atan2}=Math;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const ease=(dt,k)=>1-Math.exp(-dt*k);
const toward=(a,b)=>atan2(b.x-a.x,b.z-a.z);
const bush=(id,x,z)=>Object.assign({id,kind:'bush'},bushes.filter(b=>b.x===x&&b.z===z)[0]);
const post=props.filter(p=>p.kind==='lamp'&&p.x===-3.9&&p.z===-1.6)[0];
// Where a girl can hide: all of them in the yard. Behind the lamp she only believes it.
export const places=[bush('door',-9.4,-12.9),bush('garden',1.4,-8),bush('lawn',-3.7,4.3),bush('fir',-3.6,19.8),bush('meadow',-18.7,-29.6),
  {id:'spruce',kind:'spruce',x:spruce.x,z:spruce.z,r:spruce.r,h:spruce.h},{id:'lamp',kind:'lamp',x:post.x,z:post.z,r:.1,h:post.h}];
// What she runs round once on her way, only to make Lili dizzy.
const poles=props.filter(p=>p.kind==='lamp').concat(trees).map(p=>({x:p.x,z:p.z}));
// One print every so many metres, and how far from her nose Lili still smells one.
export const stride=.44,scent=6.2;
// How long the paws stay over her eyes, at least and with a live girl, and the first invitation.
export const shut=3.5,shutLive=7;
// A live Lili who does not press closes her eyes by herself after so many seconds, unless she is
// about something. So long the girl who has asked for it waits at most.
export const nudge=5,waitFor=11;const first=24,again=95;
const hushed={right:1,left:1,flat:1,rx:-.05,ry:.735,rz:.17,lx:.05,ly:.735,lz:.17,shut:1,laugh:.3,hz:0},
  stiff={right:1,left:1,flat:1,rx:-.055,ry:1.12,rz:.14,lx:.055,ly:1.12,lz:.14,shut:1,laugh:.3,hz:0},
  // «Не подглядывай!»: one finger goes to and fro. And one on her lips, for the child to see.
  tut={right:1,rx:-.12,ry:1.02,rz:.30,laugh:.35,wide:.3,hx:.06,lean:.2,hz:0},hush={right:1,rx:0,ry:1.04,rz:.15,wide:.7,laugh:.2,hy:0};

export function makePaws({walk,nav,random=Math.random,keep=null,emit=()=>{},tell=()=>{},taken=()=>false}){
  const {girl,dog}=walk,kit=walk.kit,out=[],offer={id:'shut',label:'Жмурься!',icon:'shut',at:girl,range:3.4,bias:0,hop:0,tap:null};
  // Not inside a drift or a snowman of the other games, and no way leads through one, see games.js.
  const lumps=()=>walk.games?walk.games.lumps():null,free=(p,r=.25)=>nav.valid(p.x,p.z,r)&&!(walk.games&&walk.games.bars(p.x,p.z,r*.6));
  // Whatever stands about and could hide them from the lens: bushes, trunks, posts, bins.
  const pins=nav.rounds.concat(nav.blocks.filter(b=>b.x1-b.x0<1.2&&b.z1-b.z0<1.2).map(b=>({x:(b.x0+b.x1)/2,z:(b.z0+b.z1)/2,r:max(b.x1-b.x0,b.z1-b.z0)/2,h:b.h}))).filter(b=>b.h>.35);
  // The game itself. `q` is mine as long as I am Lili; `her` is the same game for a live girl.
  const game={phase:'',trail:[],at:0,peek:0,glow:0,place:null,ring:false,live:false,marks:[],her:null,wide:.7,lost:0,dares:0,turn:0};
  // Who knows the game from an earlier walk is asked a little later.
  let q=null,her=null,time=0,due=keep&&keep.has('lili',0)?first*2:first,last='',rolled=false,since=0,run=0,rolling=0,tumbling=0,asked=-99,stood=0,rest=0,pause=6,later=0,ended=-99,called=false,early={prints:[],from:null};
  const film=(kind,from,to='',x=0)=>!!walk.antics&&walk.antics.film(kind,from,to,x),acting=h=>walk.antics?walk.antics.acting(h):'';
  const live=()=>!!walk.crew&&walk.crew.here('girl')&&walk.away(girl),liveDog=()=>!!walk.crew&&walk.crew.here('dog')&&walk.away(dog);
  const me=()=>walk.who==='dog'&&!walk.away(dog);

  // ---- The way of a girl led by the game: [{x,z}…], from her feet to where she hides.
  const length=way=>{let n=0;for(let i=1;i<way.length;i++)n+=gap(way[i-1],way[i]);return n};
  const path=(a,b)=>[{x:a.x,z:a.z}].concat(nav.path(a,[b],lumps()));
  function circle(c,a0,r,turns,side){
    const list=[];
    for(let k=0;k<=turns*12;k++){const a=a0+side*k*PI/6,p={x:c.x+sin(a)*r,z:c.z+cos(a)*r};if(!free(p,.27))return null;list.push(p)}
    return list
  }
  const inReach=(d,most=16)=>d>4.5&&d<most;
  function hideaway(most=16){
    const from=girl,list=places.filter(p=>p.id!==last).map(p=>({p,d:gap(from,p)})).filter(o=>inReach(o.d,most)).sort((a,b)=>a.d*(.7+.6*random())-b.d*(.7+.6*random()));
    for(const {p,d} of list){
      // On the far side of it, seen from where Lili is.
      const k=toward(dog,p),r=p.r+(p.kind==='lamp'?.20:.36);let stand=null;
      for(const a of [0,.35,-.35,.7,-.7]){const s={x:p.x+sin(k+a)*r,z:p.z+cos(k+a)*r};if(!stand&&free(s,.2))stand=s}
      if(!stand)continue;
      let way=path(from,stand);
      if(gap(way[way.length-1],stand)<.7)way.push(stand);
      if(gap(way[way.length-1],stand)>.1||length(way)>most+3)continue;
      // Once round a lamp or a young tree near the way.
      const x=(stand.x-from.x)/d,z=(stand.z-from.z)/d;
      if(length(way)<16)for(const c of poles){
        const u=(c.x-from.x)*x+(c.z-from.z)*z,off=(c.x-from.x)*z-(c.z-from.z)*x;
        if(u<1.8||u>d-1.8||abs(off)>3.6||gap(c,p)<2)continue;
        const loop=circle(c,toward(c,from),.78,1.25,off>0?-1:1);if(!loop)continue;
        const long=path(from,loop[0]).concat(loop,path(loop[loop.length-1],stand).slice(1),[stand]);
        if(length(long)<24&&gap(long[long.length-2],stand)<4){way=long;break}
      }
      return {place:p,stand,way,long:length(way)}
    }
    return null
  }
  // The joke: a ring that ends where it began, and she comes up behind Lili.
  function roundabout(){
    for(const r of [2.1,1.8,2.4])for(let i=0;i<8;i++){
      const a=dog.heading+(i%2?1:-1)*(i>>1)*PI/4,c={x:dog.x+sin(a)*r,z:dog.z+cos(a)*r},loop=circle(c,toward(c,dog),r,1,i%2?1:-1);
      if(loop&&loop.every((p,j)=>!j||nav.clear(loop[j-1],p,lumps())))return {place:null,ring:true,stand:{x:loop[0].x,z:loop[0].z},way:[{x:girl.x,z:girl.z}].concat(loop.slice(2,-1)),prints:loop,long:length(loop)}
    }
    return null
  }

  // ---- May we play?
  // Not while another game goes on, or has one of the two.
  const calm=()=>!(walk.games&&(walk.games.busy()||walk.games.engaged('lili')))&&!taken(dog)&&!taken(girl)&&!walk.over&&!walk.mess&&!walk.bag&&!walk.bowl&&!walk.pouring&&!walk.toy&&!walk.fetched&&!walk.treasure&&!walk.asked&&!(walk.car&&(walk.car.riding()||walk.car.out()))&&
    !(walk.guests&&(walk.guests.playing()||walk.guests.quest&&walk.guests.quest()))&&!(walk.tom&&(walk.tom.on||walk.tom.den));
  const ready=()=>!q&&me()&&calm()&&!dog.air&&!dog.perch&&!girl.perch&&dog.y<.1&&sideOf(dog.x,dog.z)==='yard'&&(live()||walk.alone(girl)&&!walk.aide.busy()&&!walk.due(girl)&&places.some(p=>inReach(gap(girl,p),23)));
  // For a moment after the girl has asked, the button is all hers. Otherwise it waits until there
  // is nothing else to do: on stone, where nobody rolls about, and after a roll in the grass.
  const again1=()=>time-ended>1.2&&time-ended<13.2;
  const invited=()=>time>due&&time<due+70,fresh=()=>time-asked<8,spell=()=>invited()&&(time-due)%30<8;
  // Her bubble asks for it: then there is a button wherever the two stand.
  const wanted=()=>!!walk.games&&walk.games.wanted('lili');
  const daring=()=>walk.who==='girl'&&!walk.away(girl)&&!her&&liveDog()&&time-asked>7&&calm()&&!girl.perch&&sideOf(girl.x,girl.z)==='yard';
  function offers(){
    out.length=0;
    if(walk.who==='dog'){
      const d=gap(girl,dog),beside=d<2.4&&girl.pace<.4,still=beside&&rest>7;
      // After a round she wants it again at once: «Ещё!», for a good while. Later it is there whenever
      // the girl stands beside her. On the grass a roll comes first, but not for long.
      if((d<3.4||fresh())&&(again1()||fresh()||wanted()||beside&&time>pause&&(!softly(dog.x,dog.z)||rolled&&time-since>3||still))&&ready()){
        offer.id='shut';offer.label=again1()&&!fresh()?'Ещё!':'Жмурься!';offer.icon='shut';offer.at=dog;offer.range=1;offer.hop=fresh()||again1()?1:0;offer.bias=again1()?-4:offer.hop?-1.9:wanted()?game.turn?.6:-.6:3.6;offer.tap=start;out.push(offer)
      }
    }else if(daring()&&gap(girl,dog)<4.2){
      if(again1()){offer.id='hide';offer.label='Ещё!';offer.icon='seek';offer.at=girl;offer.range=1;offer.hop=1;offer.bias=-4;offer.tap=dare;out.push(offer);return out}
      offer.id='hide';offer.label='Спрятаться!';offer.icon='seek';offer.at=girl;offer.range=1;offer.hop=spell()&&stood>1.5?1:0;offer.bias=offer.hop||wanted()?1.2:3.6;offer.tap=dare;out.push(offer)
    }
    return out
  }
  // ---- An invitation: hands over her eyes, a look between the fingers, and a finger at Lili.
  function invite(){
    if(walk.who!=='dog'||!invited()||!ready()||walk.busy()||live())return;
    const d=gap(girl,dog);
    if(time-asked<17||game.dares>2||rest<1||girl.pace>.15||d>2.6||acting('girl')||acting('dog')||walk.ordered())return;
    if(abs(turn(girl.heading,toward(girl,dog)))>.7){kit.face(girl,dog,.05,8);return}
    if(film('dare','girl')){asked=time;game.dares++;emit('dare',{x:girl.x,z:girl.z})}
  }
  // The live girl wants to hide: the live Lili sees it and closes her eyes, or not.
  // Hers begins with that: she may run off at once, and looks for a place meanwhile.
  function dare(){asked=time;film('dare','girl');tell(1);emit('dare',{x:girl.x,z:girl.z});hidden('wait',waitFor);emit('run',{x:girl.x,z:girl.z})}
  const hidden=(phase,need)=>{her=game.her={phase,t:0,all:0,need,still:0,low:false,meet:null,call:-9}};

  // ---- «Жмурься!»
  function start(){
    if(!ready())return;
    if(walk.antics){walk.antics.quit('dog');if(!live())walk.antics.quit('girl')}
    const l=live(),p=l?null:game.turn%4===3&&roundabout()||hideaway()||hideaway(23)||roundabout();
    // No place for her far and wide: she laughs, and that is all.
    if(!l&&!p){due=time+20;emit('giggle',{x:girl.x,z:girl.z,r:.3,h:1,kind:''});return}
    q={t:0,all:0,live:l,plan:p,need:l?shutLive:clamp(p.long/3.75,shut,5.2),hid:false,still:0,arm:true,meet:null,auto:0,slow:0,order:null,film:0,out:false,step:0};
    Object.assign(game,{phase:'shut',trail:[],at:0,peek:0,glow:0,live:l,ring:!!p&&!!p.ring,place:p&&p.place,lost:0,dares:0});
    if(!l){
      // The prints are where her feet have been. For a girl of the game they are known at once.
      lay(p.prints||p.way);last=p.place?p.place.id:last;
      if(!walk.aide.start(hide,'girl',{far:9,loose:true,name:'hide'})){drop();return}
    }
    // She may have run off already while Lili was thinking: that way counts too.
    else if(called){game.trail=early.prints;q.from=early.from}
    called=false;
    film('cover','dog');tell(2,l?1:0,q.need);
    emit('shut',{seconds:q.need,x:dog.x,z:dog.z})
  }
  function lay(way){
    let left=stride*1.6,s=1;
    for(let i=1;i<way.length;i++){
      const a=way[i-1],b=way[i],l=gap(a,b);if(l<1e-4)continue;
      const x=(b.x-a.x)/l,z=(b.z-a.z)/l;
      for(;left<=l;left+=stride){s=-s;game.trail.push({x:a.x+x*left+z*.10*s,z:a.z+z*left-x*.10*s,a:atan2(x,z),s})}
      left-=l
    }
  }
  // A live girl: one print more whenever she has gone a step.
  function follow(p=game.trail,o=q){
    const z=p[p.length-1]||o.from||(o.from={x:girl.x,z:girl.z}),d=gap(z,girl);
    if(d>stride&&p.length<400){const a=toward(z,girl),s=p.length%2?1:-1;p.push({x:girl.x+cos(a)*.10*s,z:girl.z-sin(a)*.10*s,a,s})}
  }

  // ---- What the girl does, when the game leads her. The second script of walk.js.
  const nobody=()=>!walk.crew||!walk.crew.company();
  function* hide(k){
    const p=q&&q.plan;if(!p)return;
    const mine=q;
    try{
      let i=1,gone=0;
      while(q===mine&&i<p.way.length){
        const dt=yield;if(q!==mine)return;
        const w=p.way[i],d=gap(girl,w);
        // Caught looking! She stands still and shakes a finger.
        if(game.phase==='shut'&&game.peek>.25){k.rest(girl,dt);k.face(girl,dog,dt,14);tut.rx=-.12+.07*sin(time*13);tut.hz=.12*sin(time*13);k.mime(girl,tut);continue}
        k.mime(girl,null);
        if(d<.24){i++;continue}
        // On tiptoe at first, then as fast as she can.
        const v=gone<1.3?1.35:game.phase==='shut'?4.1:3.7,x=girl.x,z=girl.z;
        k.step(girl,w.x-girl.x,w.z-girl.z,v,dt);gone+=gap(girl,{x,z});
        if(girl.stuck>.5){girl.stuck=0;i++}
        // The eyes are open and she is still on her way: nobody has seen how she did it.
        if(game.phase!=='shut'&&nobody()&&!p.ring){const e=p.way[p.way.length-1];if(gap(girl,e)>1.2)Object.assign(girl,{x:e.x,z:e.z,way:[],goal:null,stuck:0,pace:0});i=p.way.length}
      }
      if(q!==mine)return;
      q.hid=true;k.mime(girl,null);
      if(p.ring){yield* behind(k,mine);return}
      const lamp=p.place.kind==='lamp',tall=lamp||p.place.kind==='spruce';let to=null;
      while(q===mine&&game.phase!=='meet'){
        const dt=yield;if(q!==mine)return;
        if(q.out){
          // Lili has other things in her head: here I am!
          girl.crouch*=1-ease(dt,9);k.mime(girl,null);
          if(k.go(girl,dog,3,dt,1.25)){if(!to){to=true;meet()}}
          continue
        }
        k.rest(girl,dt);
        // She does not see Lili, so Lili cannot see her.
        if(lamp)k.face(girl,p.place,dt,8);else k.face(girl,{x:p.place.x*.7+dog.x*.3,z:p.place.z*.7+dog.z*.3},dt,6);
        if(!tall)girl.crouch+=(1-girl.crouch)*ease(dt,8);
        // She can hardly keep it in.
        q.merry=max(0,(q.merry||0)-dt*.9);const m=tall?stiff:hushed;m.laugh=.25+.75*min(1,q.merry*2);m.hz=.12*q.merry*sin(time*17);k.mime(girl,m)
      }
      k.mime(girl,null);
      while(q===mine){const dt=yield;girl.crouch*=1-ease(dt,10)}
    }finally{if(!walk.away(girl)){girl.crouch=0;k.mime(girl,null)}}
  }
  // On tiptoe behind Lili's back, at the edge of the picture, a finger on her lips.
  function* behind(k,mine){
    let side=0;
    while(q===mine&&game.phase!=='meet'){
      const dt=yield;if(q!==mine)return;
      const c=walk.lens,h=c&&gap(c,dog)>.8?toward(c,dog):dog.heading,far=c?gap(c,dog):2.4,w=clamp((far-.2)*game.wide*.60,.5,1.12);
      const at=s=>({x:dog.x-sin(h)*.22+cos(h)*w*s,z:dog.z-cos(h)*.22-sin(h)*w*s});
      if(!side)side=gap(girl,at(1))<gap(girl,at(-1))?1:-1;
      if(!free(at(side),.2)&&free(at(-side),.2))side=-side;
      const p=at(side),d=gap(girl,p);
      if(d>.16&&(dog.pace>.12||d>.6)){k.step(girl,p.x-girl.x,p.z-girl.z,clamp(d*3.4,.4,2.9),dt)}
      else{k.rest(girl,dt);k.face(girl,dog,dt,7)}
      // The look at the child: we two know something!
      const l=c?clamp(turn(girl.heading,toward(girl,c)),-1.2,1.2):0,still=dog.pace<.4||q.t<2.4;hush.hy+=((still?l:.2*l)-hush.hy)*ease(dt,6);k.mime(girl,hush)
    }
    k.mime(girl,null);while(q===mine)yield
  }

  // ---- Following the trail. Half the stick, half her nose: nobody can miss it, and whoever
  // does nothing arrives as well.
  function seek(dt,push,input){
    const p=game.trail,n=p.length,x=input?input.x||0:0,z=input?input.z||0:0,nose={x:dog.x+sin(dog.heading)*.36,z:dog.z+cos(dog.heading)*.36};
    // A live girl has hidden long enough: the whole trail lights up and draws Lili along.
    if(q.live){follow();if(q.t>18)game.glow=max(game.glow,.5)}
    const was=game.at;
    for(let j=min(n-1,game.at+5);j>=game.at;j--)if(gap(p[j],nose)<.5||gap(p[j],dog)<.42){game.at=j+1;break}
    if(game.at>was){q.step+=game.at-was;q.slow=0;if(q.step>=3){q.step=0;emit('whiff',{x:nose.x,z:nose.z})}}else q.slow+=dt;
    game.glow=max(0,game.glow-dt);
    const end=game.at>=n,to=end?q.live?girl:q.plan.stand:p[min(n-1,game.at+1)],d=gap(dog,to),u={x:(to.x-dog.x)/(d||1),z:(to.z-dog.z)/(d||1)},along=push>.1?(x*u.x+z*u.z)/push:0;
    game.lost=d>2.6?game.lost+dt:0;
    let nosing=0;
    if(push>.1){
      q.auto=0;q.order=null;
      // Near the trail and roughly along it the nose leads. Away from it she is free to go anywhere.
      const pull=along>-.35?clamp(1.5-d*.34,.25,1):0;nosing=d<1.9&&along>-.1?1:0;
      const mx=x/push*(1-.62*pull)+u.x*.95*pull,mz=z/push*(1-.62*pull)+u.z*.95*pull,l=hypot(mx,mz)||1;
      kit.step(dog,mx/l*2,mz/l*2,(nosing?1.95:2.42)*min(1,push),dt)
    }else if(q.order){
      if(kit.go(dog,q.order,2.3,dt,.14))q.order=null
    }else{
      q.auto+=dt;
      if(q.auto>(q.t<3?2.6:1.7)||game.glow>0){nosing=1;const v=game.glow>0?1.75:1.15;if(d>.2)kit.step(dog,to.x-dog.x,to.z-dog.z,v,dt);else kit.rest(dog,dt)}
      else{kit.rest(dog,dt);nosing=.4}
    }
    if(dog.stuck>.5&&nosing){dog.stuck=0;kit.go(dog,to,1.8,dt,.2)}
    // Nose to the ground, and now and then up for a moment.
    const lift=game.lost>.5?0:nosing*(sin(time*1.3)>.95?.25:1);
    dog.dip=max(dog.dip,1.18*lift);dog.shake=lift>.5?.06*sin(time*23):0;

    // A giggle from time to time, more of them the nearer she comes.
    const near=q.live?99:gap(dog,girl);
    q.still-=dt;if(!q.live&&!q.plan.ring&&q.hid&&!q.out&&q.still<0&&(near<6||game.lost>5)){q.still=near<3.4?2.1:3.2;giggle(q.plan.place)}

    // There she is, or the ring is closed.
    if(q.live){if(q.t>1.2&&gap(dog,girl)<1.35&&girl.y<.2)meet();else if(q.t>62||game.lost>40)drop();return}
    if(q.plan.ring){if(q.t>2.5&&(end||game.at>n-3||q.t>17))meet();return}
    if(q.hid&&(near<1.2||near<2.1&&(end||game.at>n-4||!q.plan.place||nav.clear(dog,girl))))meet();
    else if(!q.out&&(game.lost>13||q.slow>19||q.all>52)){q.out=true;emit('here',{x:girl.x,z:girl.z})}
  }
  function giggle(p){
    const at={x:p.x,z:p.z,r:p.r,h:min(p.h||1,1.3),kind:p.kind};
    q.merry=1;emit('giggle',at);tell(5,at.x,at.z,places.indexOf(p))
  }

  // How far a lens may stand off in this direction with nothing between it and the two of them.
  function sight(p,x,z){
    // On an upright telephone it stands farther off.
    const reach=game.wide<.5?4.7:3.5;let far=nav.cameraSpace(p,x,z,3.6,1);
    // A hedge grows all along the edge of the yard.
    const ex=x>0?courtyard.x1-1.6-p.x:p.x-courtyard.x0-1.6,ez=z>0?courtyard.z1-1.6-p.z:p.z-courtyard.z0-1.6;
    if(ex<abs(x)*reach||ez<abs(z)*reach)far=min(far,2);
    for(const b of pins){const X=b.x-p.x,Z=b.z-p.z,t=X*x+Z*z;if(t>-.1&&t<reach&&abs(X*z-Z*x)<b.r+max(.45,.95-.18*t))far=min(far,min(2.1,max(0,t)*.6))}
    return far
  }
  // ---- Found!
  // Is there grass or snow from her heels to the top of her head? See lying() in films-lili.js.
  const lawn=(g,s,c)=>[.6,.1,-.45,-.9].every(k=>softly(g.x+s*k,g.z+c*k));
  // Two places on open ground for the film: she falls over backwards, Lili jumps from the front.
  // Only into the grass or the snow, at most two steps away. Where there is none near a living
  // girl she goes down on her knees instead: `hard`.
  function stage(){
    return seat(true)||Object.assign(seat(false)||{g:{x:girl.x,z:girl.z},d:{x:dog.x,z:dog.z},h:toward(girl,dog)},{hard:true})
  }
  function seat(soft){
    let best=null,cost=1e9;const base=q.live?girl:{x:girl.x*.7+dog.x*.3,z:girl.z*.7+dog.z*.3};
    for(const r of [0,.45,.9,1.3,1.8,2.1,2.4])for(let i=0;i<(r?8:1);i++){
      const g={x:base.x+sin(i*PI/4)*r,z:base.z+cos(i*PI/4)*r};if(!free(g,.27)||gap(g,girl)>2.2)continue;
      for(let j=0;j<12;j++){
        const h=j*PI/6,s=sin(h),c=cos(h),d={x:g.x+s*1.05,z:g.z+c*1.05};if(soft&&!lawn(g,s,c))continue;
        if(!free(d,.3)||!free({x:g.x-s*.5,z:g.z-c*.5},.26)||!free({x:g.x-s*.85,z:g.z-c*.85},.18)||!free({x:g.x+c*.55,z:g.z-s*.55},.2)||!free({x:g.x-c*.55,z:g.z+s*.55},.2))continue;
        // The lens looks from the side and needs room there.
        const mid={x:(g.x+d.x)/2,z:(g.z+d.z)/2},room=max(sight(mid,c,-s),sight(mid,-c,s)),n=gap(g,girl)*1.2+gap(d,dog)+(room<2.2?4:0)+(pins.some(b=>gap(b,mid)<b.r+.85)?2.5:0)+(nav.clear(dog,d,lumps())?0:.8)+(nav.clear(girl,g)?0:1.2);
        if(n<cost){cost=n;best={g,d,h}}
      }
    }
    return best
  }
  function meet(){
    if(!q||game.phase==='meet')return;
    game.phase='meet';q.t=0;q.film=0;q.order=null;dog.shake=0;dog.goal=girl.goal=null;
    if(q.live){q.meet=stage();tell(4,q.meet.g.x,q.meet.g.z,q.meet.h)}
    else if(q.plan.ring)q.meet=null;
    else q.meet=stage();
    emit('spot',{x:girl.x,z:girl.z,ring:game.ring})
  }
  function meeting(dt,push){
    const m=q.meet,boo=!q.live&&q.plan.ring;
    dog.dip*=1-ease(dt,12);
    if(q.film){
      // The films have taken over. A firm push on the stick gets her up again.
      q.film+=dt;kit.rest(dog,dt);if(!q.live)kit.rest(girl,dt);
      q.push=push>.6&&q.film>2.6?(q.push||0)+dt:0;
      if(q.push>.5&&walk.antics){walk.antics.quit('dog');walk.antics.quit('girl');done();return}
      if(boo&&!q.hug&&q.film>2.2&&!acting('dog')&&!acting('girl')){q.hug=true;q.film=.5;if(!film('hug','girl','dog'))done();return}
      if(q.film>.6&&!acting('dog')&&!acting('girl'))done();
      return
    }
    if(boo){
      // The ring is closed. Where is she? Not here, not there…
      kit.rest(dog,dt);kit.rest(girl,dt);kit.face(girl,dog,dt,9);
      walk.mime(dog,puzzled(q.t));
      if(q.t>1.7){walk.mime(dog,null);walk.mime(girl,null);emit('boo',{x:dog.x,z:dog.z});if(gap(girl,dog)<1.7&&film('boo','girl','dog'))q.film=.01;else done()}
      return
    }
    // First she stands like a real hound, one paw up: there is something in that bush!
    if(q.t<.5){kit.rest(dog,dt);kit.face(dog,girl,dt,12);walk.mime(dog,point)}
    else{
      walk.mime(dog,null);if(!q.live)walk.mime(girl,null);
      const a=kit.go(dog,m.d,2.6,dt,.08)||gap(dog,m.d)<.1,b=q.live?q.t>1.15||gap(girl,m.g)<.12:kit.go(girl,m.g,2.6,dt,.07)||gap(girl,m.g)<.1;
      if(a||gap(dog,m.d)<.35)kit.face(dog,girl,dt,14);
      if(!q.live){girl.crouch*=1-ease(dt,11);if(b)kit.face(girl,m.d,dt,14)}
      const facing=abs(turn(girl.heading,m.h))<.25&&abs(turn(dog.heading,toward(dog,girl)))<.3;
      if(a&&b&&(facing||q.t>2.2)||q.t>3.2){
        if(!q.live)girl.crouch=0;
        if(gap(girl,dog)<1.6&&film(m.hard?'kneel':'tumble','dog','girl')){q.film=.01;emit('found',{x:girl.x,z:girl.z})}else done()
      }
    }
  }
  const point={paw:1,px:-.05,py:.20,pz:.20,hx:-.10,neck:.35,wide:.9,wag:.25},lost={sit:.9,hy:0,hz:0,wide:.8,hx:-.12};
  const puzzled=t=>{lost.hy=.85*sin(min(1,t/1.5)*PI*2);lost.hz=.3*sin(t*5);return lost};
  function done(){
    const at={x:dog.x,z:dog.z};game.turn++;ended=time;due=time+again;rolled=false;asked=-99;if(keep)keep.add('lili',0);
    drop(true);emit('happy',at)
  }
  // It is over, whatever the reason: paws down, everybody on the ground, nothing waits.
  function drop(well=false){
    if(!q)return;
    const was=q;q=null;pause=time+12;
    if(was.live&&!well)tell(6);
    if(acting('dog')==='cover')walk.antics.quit('dog');
    if(me()){dog.dip=dog.shake=0;walk.mime(dog,null);if(walk.ordered())walk.send(dog)}
    if(!walk.away(girl)){girl.crouch=0;walk.mime(girl,null)}
    if(walk.aide.busy('hide'))walk.aide.stop();
    Object.assign(game,{phase:'',trail:[],at:0,peek:0,glow:0,place:null,ring:false,live:false,lost:0});walk.roams=false;walk.hush='';
    if(!well){due=max(due,time+10);emit('off',{})}
  }

  // ---- The same game for a girl with a player of her own
  const caught=()=>/^(tumble|kneel)$/.test(acting('girl'));
  const found=(x,z,h)=>({x,z,h,g:{x,z},d:{x:x+sin(h)*1.05,z:z+cos(h)*1.05}});
  function hers(dt,push){
    if(walk.who!=='girl'||walk.away(girl)||!liveDog()||walk.over||girl.perch){leave();return}
    her.t+=dt;her.all+=dt;
    // The word «found» was lost on the way, the film was not.
    if(!her.meet&&caught())her.meet=found(girl.x,girl.z,girl.heading);
    if(her.meet){
      // Lili jumps at me: a step to the side, or I would fall into the bush.
      const m=her.meet;girl.crouch*=1-ease(dt,11);
      if(caught())m.on=true;
      if(!m.on&&her.t<1.6){kit.go(girl,m,2.6,dt,.07);if(gap(girl,m)<.16)girl.heading+=turn(girl.heading,m.h)*ease(dt,14)}else kit.rest(girl,dt);
      if(m.on?!acting('girl'):her.t>3.8)leave();
      return
    }
    // Nobody has closed her eyes for me: Lili is busy. Another time.
    if(her.phase==='wait'&&her.t>her.need){leave();emit('alone',{x:girl.x,z:girl.z});return}
    if(her.phase==='run'&&her.t>her.need){her.phase='hid';her.t=0;emit('coming',{})}
    if(push>.15||girl.air||walk.ordered()||walk.busy()){her.still=0;her.low=false}else her.still+=dt;
    const p=nook();
    if(p&&(her.still>.7||her.low)){her.low=true;kit.face(girl,p.kind==='lamp'?p:dog,dt,5)}
    if(!walk.busy())girl.crouch+=((her.low&&p&&p.kind==='bush'?1:0)-girl.crouch)*ease(dt,8);
    if(her.all>70)leave()
  }
  function nook(){let best=null,d=9;for(const p of places){const n=gap(girl,p)-p.r;if(n<d){d=n;best=p}}return d<1.1?best:null}
  function leave(){if(!her)return;her=game.her=null;later=time+45;if(!walk.away(girl)){girl.crouch=0;if(walk.who==='girl'&&walk.ordered())walk.send(girl)}emit('off',{})}
  function cuckoo(){her.call=time;girl.cheer=.5;emit('giggle',{x:girl.x,z:girl.z,r:.4,h:1,kind:''});tell(5,girl.x,girl.z,-1)}

  // ---- The gallop: the stick pushed right through for a while, and open ground ahead of her.
  // With a cat on her back she trots: he has to hold on. Nor does she leave a girl who runs after her far behind.
  function gallop(dt,push){
    const mine=walk.lead()===dog&&!walk.away(dog),s=sin(dog.heading),c=cos(dog.heading);
    const fast=mine&&!q&&!walk.busy()&&!walk.bag&&!(walk.tom&&walk.tom.on)&&!(walk.mate&&walk.mate.on)&&!(walk.alone(girl)&&gap(girl,dog)>12)&&push>.9&&dog.pace>2&&!dog.air&&nav.valid(dog.x+s*1.25,dog.z+c*1.25,.27)&&nav.valid(dog.x+s*.62,dog.z+c*.62,.27);
    run=fast?run+dt:dog.air&&mine?run:max(0,run-dt*5);
    const to=run>.75?1.56:1,was=walk.dash||1;walk.dash=was+(to-was)*ease(dt,to>was?2.6:6);if(abs(walk.dash-1)<.004)walk.dash=1
  }
  // ---- Where somebody has lain on the ground. Every screen sees it from the film.
  function marks(dt){
    rolling=acting('dog')==='roll'?rolling+dt:0;tumbling=acting('girl')==='tumble'?tumbling+dt:0;
    const put=(kind,x,z,a)=>{if(!softly(x,z))return;if(game.marks.length>7)game.marks.shift();game.marks.push({kind,x,z,a,age:0})};
    if(rolling>1.15&&rolling-dt<=1.15){rolled=true;since=time;const o=walk.antics.look('dog');put('dog',dog.x,dog.z,dog.heading+o.yaw)}
    if(tumbling>1&&tumbling-dt<=1)emit('flop',{x:girl.x-sin(girl.heading)*.15,z:girl.z-cos(girl.heading)*.15,soft:softly(girl.x,girl.z)});
    if(tumbling>1.25&&tumbling-dt<=1.25)put('girl',girl.x-sin(girl.heading)*.03,girl.z-cos(girl.heading)*.03,girl.heading+PI);
    for(const m of game.marks)m.age+=dt
  }

  function tick(dt,push=0,input){
    time+=dt;stood=girl.pace<.2?stood+dt:0;rest=push>.1||dog.pace>.4||walk.busy()||walk.ordered()?0:rest+dt;gallop(dt,push);marks(dt);
    if(her)hers(dt,push);
    // The live girl has asked, and Lili's child looks on: it begins by itself.
    if(!q&&called){
      if(time-asked>waitFor-1||!live()||walk.who!=='dog')called=false;
      else{follow(early.prints,early);if(time-asked>nudge&&rest>.3&&ready()&&!walk.busy()&&!walk.ordered())start()}
    }
    if(!q){const r=!!her&&!her.meet;if(walk.roams!==r)walk.roams=r;invite();return}
    if(!me()||walk.over||q.live!==live()||!q.live&&!walk.aide.busy('hide')||dog.perch||walk.car&&walk.car.riding()){drop();return}
    q.all+=dt;q.t+=dt;walk.roams=game.phase==='seek';walk.hush=q.live&&game.phase!=='meet'?'girl':'';
    if(walk.antics&&game.phase!=='seek')walk.antics.release();
    if(game.phase==='shut'){
      kit.rest(dog,dt);if(q.live)follow();
      // Behind the paws the lens keeps her in sight. Before they open it goes back to the first prints.
      if(game.peek<.02){
        const p=game.trail,o=p.length&&(q.t<.5||q.t>q.need-1.1)?p[min(p.length-1,game.ring?3:7)]:girl;
        if(o!==girl||gap(girl,dog)>1.1){if(!q.gaze)q.gaze={x:0,z:0};q.gaze.x=o.x;q.gaze.z=o.z}
      }
      if(q.gaze&&q.t>.3)kit.face(dog,q.gaze,dt,3.5);
      // The thumb parts the paws a little. They close again by themselves.
      if(push<.2)q.arm=true;
      if(push>.35&&q.arm&&q.t>.7){q.arm=false;q.look=1.15;emit('peep',{x:girl.x,z:girl.z})}
      q.look=max(0,(q.look||0)-dt);game.peek+=((q.look>0?1:0)-game.peek)*ease(dt,q.look>0?9:7);
      if(!q.live&&q.look>0)q.t-=dt*.8;
      if(q.live?q.t>q.need:q.t>q.need&&(q.hid||q.t>q.need+1.3)){
        game.phase='seek';game.peek=0;q.t=0;q.look=0;if(walk.antics)walk.antics.quit('dog');tell(3);emit('open',{x:dog.x,z:dog.z,ring:game.ring})
      }
      return
    }
    // Somebody has shaken the spruce over her: first that.
    if(walk.busy())return;
    if(game.phase==='seek')seek(dt,push,input);else if(game.phase==='meet')meeting(dt,push)
  }

  // ---- The button in the middle of it
  const sniffing={id:'follow',label:'Нюхать!',icon:'nose',at:dog,hop:0,tap(){if(!q)return;game.glow=3;q.order=null;q.auto=9;emit('sniffs',{x:dog.x,z:dog.z})}};
  const peekaboo={id:'cuckoo',label:'Ку-ку!',icon:'cuckoo',at:girl,hop:0,tap:cuckoo},duck={id:'duck',label:'Притаиться',icon:'seek',at:girl,hop:1,tap(){if(her)her.low=true,her.still=1}};
  function prompt(){
    if(q){if(game.phase!=='seek')return null;sniffing.hop=q.auto>1||game.lost>1.5?1:0;return sniffing}
    if(her&&!her.meet&&walk.who==='girl'){
      if(!her.low&&nook())return duck;
      if(time-(her.call||-9)<1)return null;
      peekaboo.hop=her.phase==='hid'&&her.t>9?1:0;return her.phase==='hid'||her.low?peekaboo:null
    }
    return null
  }
  const wishes={id:'seek',icon:'seek',at:dog,rank:1,say:'',quiet:false},errands=()=>walk.tasks.filter(t=>t.done).length;
  function wish(){
    wishes.quiet=false;
    // Behind the paws and in each other's arms nobody thinks of anything else.
    if(q&&game.phase!=='seek'||her&&her.meet){wishes.rank=0;wishes.quiet=true;wishes.at=walk.lead();return wishes}
    if(q){
      wishes.rank=0;wishes.at=game.trail[min(game.trail.length-1,game.at+8)]||girl;wishes.say='Где моя девочка? Ищи по следам!';return wishes
    }
    if(her){const p=closest();wishes.rank=0;wishes.at=p||girl;wishes.say=her.phase==='hid'?'Тихо! Лили тебя ищет.':'Прячься скорее!';return wishes}
    // A girl whose errands are all done, or are Lili's, has this one left: hide and let her seek.
    // Not again at once: Lili has errands of her own.
    if(daring()&&time>later){wishes.rank=2;wishes.at=dog;wishes.say='Спрячься, а Лили поищет!';return wishes}
    // She stands on the other side of the house: on the way there it would be over again.
    if(walk.who!=='dog'||!ready()||sideOf(girl.x,girl.z)!=='yard')return null;
    // After the first errands it is the great thing of this walk, once. Then it waits its turn.
    wishes.rank=fresh()&&gap(girl,dog)<4.5||!game.turn&&errands()>1?1:2;wishes.at=girl;wishes.say='Поиграем в прятки? Жмурься!';return wishes
  }
  function closest(){return places.reduce((a,b)=>!a||gap(girl,b)<gap(girl,a)?b:a,null)}

  // ---- The lens: from the side while they meet, otherwise as on any walk.
  const shot={id:'paws',x:0,z:0,yaw:0,far:2.5,y:.5,high:1,free:false,soft:true};
  // While her eyes are shut the lens turns to where the girl runs: that is where a peeping child
  // finds her, and where the trail begins.
  const shy={id:'shut',x:0,z:0,yaw:0,far:3.05,y:1.17,high:0,free:false,soft:true};
  // She asks: then the child has to see her, wherever she stood. Not while somebody steers.
  const ask={id:'ask',x:0,z:0,yaw:0,far:2.35,y:.78,high:1,free:false,soft:true,at:0};
  function view(){
    if(!q&&!her&&me()&&acting('girl')==='dare'&&rest>.25&&gap(girl,dog)<3.4){
      if(ask.at!==asked){ask.at=asked;const c=walk.lens,h=toward(dog,girl),now=c?toward(c,dog):h;ask.yaw=PI-h+(turn(h,now)>0?-.5:.5)}
      ask.x=(girl.x+dog.x)/2;ask.z=(girl.z+dog.z)/2;return ask
    }
    if(q&&game.phase==='shut'&&q.gaze){shy.x=dog.x;shy.z=dog.z;shy.yaw=PI-toward(dog,q.gaze);return shy}
    // Both children see it from the open side, whoever of them has found whom.
    const own=q||her,m=own&&own.meet;if(!m||q&&(game.phase!=='meet'||q.film)||her&&acting('girl'))return null;
    if(!own.shot){
      const c=walk.lens,now=c?atan2(m.g.x-c.x,c.z-m.g.z):0;let best=-9;
      for(const k of [1.5,-1.5]){const yaw=-(m.h+k),x=-sin(yaw),z=cos(yaw);const mid={x:(m.g.x+m.d.x)/2,z:(m.g.z+m.d.z)/2},far=sight(mid,x,z)-.25*abs(turn(now,yaw));if(far>best){best=far;shot.yaw=yaw}}
      own.shot=shot;shot.id='paws'+game.turn
    }
    shot.x=(m.g.x+m.d.x)/2;shot.z=(m.g.z+m.d.z)/2;return shot
  }

  // games.js copies this object: what changes all the time lives in `now`.
  return {now:game,offers,prompt,wish,view,tick,start,
    // The whole time it is mine: the stick, the button, the arrow and a finger on the ground.
    busy:()=>!!q||!!her,
    has:a=>a===dog?!!q&&me()&&!walk.busy():a===girl&&!!her&&!!her.meet,
    keepsOff:a=>a===girl&&!!q&&!q.live,
    jump(){if(her)return false;if(!q)return false;if(game.phase==='seek')walk.nudge();return true},
    // «Гав!» — «Хи-хи!»
    // Hidden, she does not call Lili to her place: she giggles.
    voice(who){if(her&&who==='girl'&&!her.meet){cuckoo();return true}if(q&&game.phase==='seek'&&!q.live&&!q.plan.ring&&who==='dog')q.still=min(q.still,.55);return false},
    tap(p){
      if(her){if(p)walk.send(p);return true}
      if(!q)return false;
      if(game.phase==='shut'){if(q.t>.7&&!(q.look>0)){q.look=1.15;emit('peep',{x:girl.x,z:girl.z})}}
      else if(game.phase==='seek'&&p&&gap(p,dog)<19){q.order={x:p.x,z:p.z};q.auto=0;emit('tap',{x:p.x,z:p.z})}
      return true
    },
    release(){drop();leave();walk.dash=1;run=0},
    greet(){},
    hear(hero,op,a,b,c){
      if(op===1&&hero==='girl'){if(walk.who==='dog'&&!q){asked=time;called=true;early={prints:[],from:null};emit('dared',{x:girl.x,z:girl.z})}}
      else if(op===2&&hero==='dog'){if(walk.who==='girl'&&a&&!walk.away(girl)){hidden('run',b||shutLive);if(walk.busy())walk.stop();emit('run',{x:girl.x,z:girl.z})}}
      else if(op===3&&hero==='dog'){if(her&&her.phase==='run'){her.phase='hid';her.t=0;emit('coming',{})}}
      else if(op===4&&hero==='dog'){if(her){her.meet=found(a,b,c);her.t=0;girl.goal=null;emit('spot',{x:girl.x,z:girl.z})}}
      else if(op===5){const p=places[c];emit('giggle',p?{x:p.x,z:p.z,r:p.r,h:min(p.h||1,1.3),kind:p.kind}:{x:a,z:b,r:.4,h:1,kind:''});if(q&&q.live){game.glow=2.2;q.slow=0}}
      else if(op===6&&hero==='dog')leave()
    }}
}
