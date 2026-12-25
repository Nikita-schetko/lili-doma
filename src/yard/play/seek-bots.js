// What the friends think whom the game leads in «Прятки», see seek.js. They play for the child, not
// against her: they hide sensibly, giggle when it takes too long, follow the seeker as a snowman, and
// a Lili led by the game looks into two wrong bushes before the right one, passes by very close and
// comes to the child last. No three and no page: Node plays them.
import {turn} from '../../navigation.js';
import {sideOf} from '../layout.js';
const {PI,sin,cos,abs,min,max,hypot,atan2,floor}=Math;
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export function makeBrains({walk,nav,random,now,places,masks,base,kit,st,hidden,hiders,bodyOf,free,holder,live,go,wear,check,call,shout,sniffing,seeker,time,since,leave,near}){
  const minds={};let lead=0;
  const mind=h=>minds[h]||(minds[h]={wait:.3+random()*.9,goal:null,plan:'',i:-1,k:floor(random()*3),call:12+random()*8,creep:6+random()*9,to:null,look:0,next:0,last:'',tries:0,sniffs:0,stay:0,pass:random()<.32});
  const reset=()=>{for(const h in minds)delete minds[h];lead=0};
  const lumps=()=>walk.games?walk.games.lumps():null;
  const run=(b,q,v,dt,near=.25)=>kit.go(b,q,v,dt,near);
  const long=(a,b)=>{let n=0,p=a;for(const q of nav.path(a,[b],lumps())){n+=gap(p,q);p=q}return n+gap(p,b)};
  // ---- Hiding. A place not too near to the tree, that he can reach in time and nobody has yet.
  const wanted=i=>Object.keys(minds).some(h=>minds[h].plan==='place'&&minds[h].i===i);
  function plan(h,b){
    const m=mind(h),rest=17.5-time();m.plan='mask';m.goal=null;
    if(random()<.64){
      const list=places.map((p,i)=>({p,i,k:random()})).filter(({p,i})=>!holder(i)&&!wanted(i)&&gap(p,base)>5&&gap(p,b)<min(26,rest*2.4)&&(p.id!=='meadow'&&p.id!=='arch')).sort((a,b)=>a.k-b.k);
      for(const {p,i} of list.slice(0,4))if(long(b,p)<rest*2.7){m.plan='place';m.i=i;m.goal=p;return}
    }
    for(let i=0;i<14;i++){
      const a=random()*6.28,r=6+random()*11,q={x:base.x+sin(a)*r,z:base.z+cos(a)*r};
      if(free(q,.5)&&/^(yard)$/.test(sideOf(q.x,q.z))&&!places.some(p=>gap(p,q)<1.7)&&!now.fakes.some(f=>gap(f,q)<1.4)&&gap(q,b)<rest*2.4){m.goal=q;return}
    }
    m.goal={x:b.x,z:b.z}
  }
  // They have opened their eyes: whoever still runs about turns into something at once.
  function hurry(h){const m=mind(h);wear(h,m.k)}
  function hide(h,dt){
    const m=mind(h),s=st(h),b=bodyOf(h),q=seeker(),D=q?gap(q,b):99;
    if(s.mode==='run'){
      if((m.wait-=dt)>0){kit.rest(b,dt);return}
      if(!m.goal)plan(h,b);
      const p=m.plan==='place'?places[m.i]:null;
      if(p&&holder(m.i)){m.goal=null;m.plan='';return}
      const there=run(b,m.goal,now.phase==='hide'?3.2:2.6,dt,.2);
      if(p&&gap(b,p)<p.reach-.05){go(h,m.i);return}
      if(there){if(p&&gap(b,p)<p.reach+.5)go(h,m.i);else wear(h,m.k);m.goal=null;m.plan=''}
      return
    }
    if(now.phase!=='seek'){if(s.mode==='mask'){kit.rest(b,dt);if(q)b.heading+=turn(b.heading,atan2(base.x-b.x,base.z-b.z))*min(1,dt*3)}return}
    // It takes long: one hears a giggle, later «Ку-ку!».
    const slow=time()-now.late;
    if((m.call-=dt)<0){
      if(slow>22&&D<30||D<7&&random()<.5){call(h);m.call=slow>40?6:9+random()*5}else m.call=4+random()*6
    }
    if(s.mode!=='mask')return;
    // Does she look here just now?
    const sees=q&&D<11&&abs(turn(q.heading,atan2(b.x-q.x,b.z-q.z)))<1.05;
    if(m.to){
      if(sees&&D<9||D<2.6||run(b,m.to,1.15,dt,.2)||(m.stay-=dt)<0){m.to=null;m.creep=3+random()*6;b.pace=b.speed=0;b.way=[];b.goal=null}
      return
    }
    kit.rest(b,dt);if(q&&D>3)b.heading+=turn(b.heading,atan2(q.x-b.x,q.z-b.z))*min(1,dt*1.6);
    if((m.creep-=dt)>0||!q||sees)return;
    m.creep=5+random()*8;m.stay=3.5+random()*3;
    // Behind her back, or a little to the side.
    if(D<16&&D>4&&random()<.5)m.to={x:q.x-sin(q.heading)*3.4,z:q.z-cos(q.heading)*3.4};
    else{const a=random()*6.28;m.to={x:b.x+sin(a)*2.2,z:b.z+cos(a)*2.2}}
    if(!free(m.to,.3)){m.to=null;m.creep=2}
  }

  // ---- Counting at the tree: a number now and then, as children do.
  function count(h,dt){const m=mind(h);if((m.next-=dt)<0&&now.count<20){m.next=.9;now.count++}}
  // ---- Seeking. When it is whose turn: the friends early, whoever is played late and with luck never. Who has kept
  // every giggle in has more of that luck.
  const due=h=>{const all=hiders(),n=all.filter(o=>!hidden(o)).length,m=mind(h);if(!live(h))return 10+n*20;return (all.length>1?46:36)+n*3+(m.pass?120:0)+(st(h).kuku?0:15)};
  const secret={x:0,z:0};
  function choose(h,b){
    const m=mind(h),t=since(),list=hiders().filter(hidden).filter(o=>t>due(o)).sort((p,q)=>(live(p)?1:0)-(live(q)?1:0)||gap(bodyOf(p),b)-gap(bodyOf(q),b));
    m.look=0;m.stay=0;
    if(list.length&&m.tries>0){const o=bodyOf(list[0]),s=st(list[0]),p=s.mode==='place'?places[s.i]:o;m.to={x:p.x,z:p.z};m.what='hero';m.who=list[0];m.reach=s.mode==='place'?places[s.i].reach-.1:1;m.tries=0;return}
    m.tries++;
    // An empty bush or a false snowman near by. Now and then right beside a child who holds her breath.
    const kid=hiders().find(o=>hidden(o)&&live(o)),k=kid&&bodyOf(kid),wrong=[];
    if(k&&t>9&&m.tries>1&&!(time()-m.passed<24)){
      const a=atan2(b.x-k.x,b.z-k.z);for(const w of [0,.6,-.6,1.2,-1.2,2,-2,3]){const q={x:k.x+sin(a+w)*2.4,z:k.z+cos(a+w)*2.4};if(free(q,.3)){m.to=q;m.reach=.4;m.what='pass';return}}
    }
    places.forEach((p,i)=>{if(!holder(i)&&!(time()-(now.checked['0:'+i]||-99)<40)&&p.id!=='meadow'&&p.id!=='arch')wrong.push({x:p.x,z:p.z,r:p.reach-.1})});
    now.fakes.forEach(f=>{if(!f.gone)wrong.push({x:f.x,z:f.z,r:1.05})});
    const cost=q=>gap(q,b)+random()*7;wrong.forEach(q=>{q.c=cost(q)});wrong.sort((a,b)=>a.c-b.c);
    const q=wrong[0];if(!q){m.to={x:base.x,z:base.z};m.reach=.6;m.what='';return}
    m.to={x:q.x,z:q.z};m.reach=q.r;m.what='wrong'
  }
  function seek(h,dt){
    const m=mind(h),b=bodyOf(h);
    if(now.phase!=='seek'){kit.rest(b,dt);return}
    if(walk.antics&&walk.antics.acting(h)){b.pace=b.speed=0;m.to=null;m.wait=.4;return}
    if(h!==now.seeker){help(h,b,m,dt);return}
    if((m.wait-=dt)>0){kit.rest(b,dt);return}
    // Past a child in her bush she stops for a moment: was there something? No…
    const kid=hiders().find(o=>hidden(o)&&live(o)),k=kid&&bodyOf(kid);
    if(k&&!(time()-m.passed<20)&&m.what!=='hero'&&gap(k,b)<3&&since()>8){m.passed=time();m.hm=2.1;sniffing(h);b.goal=null}
    if(m.hm>0){m.hm-=dt;kit.rest(b,dt);b.heading+=turn(b.heading,atan2(k?k.x-b.x:0,k?k.z-b.z:1)+.5*sin(m.hm*4))*min(1,dt*6);if(h==='dog')b.dip=max(b.dip,.7*max(0,sin(m.hm*5)));if(m.hm<=0)m.hm=0;return}
    if(!m.to)choose(h,b);
    if((m.sniffs-=dt)<0){m.sniffs=9+random()*5;sniffing(h)}
    const d=gap(b,m.to),there=d<m.reach||run(b,m.to,2.35,dt,max(.3,m.reach-.25));
    if(h==='dog'&&b.pace>1)b.dip=max(b.dip,.75*max(0,sin(time()*2.1)));
    if(!there){if((m.stay+=dt)>26)m.to=null;return}
    // Nose to it, a moment of thought, then: who is there?
    m.look+=dt;kit.rest(b,dt);b.heading+=turn(b.heading,atan2(m.to.x-b.x,m.to.z-b.z))*min(1,dt*8);if(h==='dog')b.dip=max(b.dip,.8*min(1,m.look*3));
    if(m.look<.9)return;
    m.to=null;m.wait=1.1;if(m.what==='pass'){m.wait=.3;return}
    // Somebody has crept away meanwhile: well, then not. And she does not find the child by chance.
    // Unless it was so loud that she had to come.
    const q=near(b),o=m.what==='hero'&&hidden(m.who)&&gap(bodyOf(m.who),b)<2.4?m.who:'';if(o)check(h,o);else if(q&&!(q.h&&live(q.h)&&!(m.what==='noise'&&q.what===2)))check(h)
  }
  // Somebody runs about loudly, or cannot keep from giggling: there!
  function hears(h,p){const m=mind(h);if(m.what==='hero'&&m.to||m.hm>0)return;m.to={x:p.x,z:p.z};m.reach=1.1;m.what='noise';m.look=.35;m.stay=0;m.wait=min(m.wait,.15)}
  // ---- Found, and now on the side of the seeker: he trots along, and when a child looks for long he
  // runs ahead, sits down near the right bush and looks at it.
  function help(h,b,m,dt){
    if(time()-st(h).foundAt<4.6){kit.rest(b,dt);return}
    const q=seeker();if(!q){kit.rest(b,dt);return}
    const kid=now.seeker&&live(now.seeker),left=hiders().filter(hidden),slow=time()-now.late;let to=null,close=1.5;
    if(kid&&left.length&&slow>20){
      const o=left.map(bodyOf).sort((p,o)=>gap(p,q)-gap(o,q))[0],a=atan2(q.x-o.x,q.z-o.z);secret.x=o.x+sin(a)*2.3;secret.z=o.z+cos(a)*2.3;
      to=free(secret,.3)?secret:o;close=free(secret,.3)?.3:2.4;
      if(gap(b,to)<close+.3){kit.rest(b,dt);b.heading+=turn(b.heading,atan2(o.x-b.x,o.z-b.z))*min(1,dt*5);b.sit!==undefined&&(b.sit+=(.8-b.sit)*min(1,dt*5));if((m.call-=dt)<0){m.call=6;m.point=.9}return}
    }else{const k=h==='girl'?1:h==='dog'?-1:.4;secret.x=q.x-sin(q.heading)*1.5+cos(q.heading)*1.2*k;secret.z=q.z-cos(q.heading)*1.5-sin(q.heading)*1.2*k;to=free(secret,.3)?secret:q;close=to===q?1.6:.35}
    if(b.sit)b.sit*=1-min(1,dt*8);
    const d=gap(b,to);if(d>close)run(b,to,min(3.4,1.2+d*1.3),dt,close);else{kit.rest(b,dt);if(q.pace<.3)b.heading+=turn(b.heading,atan2(q.x-b.x,q.z-b.z))*min(1,dt*3)}
  }
  return {reset,hurry,hide,count,seek,plan,hears}
}
