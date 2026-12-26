import {floorY} from '../layout.js';
import {surface,stages} from '../mud.js';
import {gap,smooth,hold,mask,clamp,turn,PI} from './party-kit.js';

// A cat washes his own paws. He gets them dirty where Lili does (mud.js), but no bath for him: he sits down and licks paw
// after paw, the brown socks get shorter, and in the end he is clean and very proud. He does it by himself, a finger on the
// button makes his tongue faster; too fast, and he has fur in his mouth: «Тьфу!». Lili wants to help, and gets a paw on
// her nose. A free Winter washes when nobody wants anything of him. The levels lie in the state of the game beside the mud of
// Lili, so they go with him into the flat, see home-mud.js. No polygons, no page and no sounds in here, see wash-parts.js.
const {sin,min,max,hypot,atan2,abs}=Math,none=[];
export const lasts={wash:14,clean:1.7,help:2.9,pfu:1.1},licks=5;
const LEVEL=1,ACT=2,acts=['','wash','clean','help','pfu'];
export const washMedals=[{id:'washClean',name:'Чистюля',hint:'Котик извозился по самые локти? Умойся до блеска сам!',icon:'wash'}];
export const cats=['cat','red'];
// The levels of both, 0…1, for the yard and the flat.
export const pawsOf=mud=>mud.cats||(mud.cats={cat:0,red:0});

export function makeWash({walk,nav,season,random=Math.random,bodyOf,taken=()=>false,emit=()=>{},tell=()=>{}}){
  const winter=season==='winter',mud=walk.mud||(walk.mud={}),level=pawsOf(mud);
  const all=cats.map((h,i)=>({h,i,body:null,act:'',t:0,side:-1,n:0,rush:0,wait:0,beat:0,was:null,said:-9,out:0,top:0,fresh:-99,face:mask('wash'),shown:0}));
  const dog={face:mask('wash'),t:0,cat:null,to:null,near:null,rest:0,late:0,from:{x:0,z:0,h:0}};let time=0,greeted=false,idle=0,todo=null,told=false;
  const me=()=>walk.me?walk.me():walk.who,mine=b=>!!b&&(!walk.away||!walk.away(b)),out=h=>{const j=h===(walk.skin||'cat')?walk.tom:walk.mate;return !!j&&!!j.out};
  const stage=h=>{const l=level[h];return l<stages[0]?0:l<stages[1]?1:l<stages[2]?2:3},own=()=>all.find(c=>c.h===me())||null;
  const say=(what,c,more)=>emit(what,Object.assign({who:c.h,x:c.body.x,y:c.body.y,z:c.body.z,own:c.h===me()},more));
  const free=c=>!c.act&&!!c.body&&!c.body.air&&c.body.y<floorY+.15&&!(c.body===walk.cat&&walk.tom&&walk.tom.on);
  const share=c=>{c.said=time;c.out=level[c.h];tell(LEVEL,c.i,Math.round(level[c.h]*100))};

  // ---- By the metre, like Lili. A cat is small: it comes quicker.
  function grow(c,dt){
    const b=c.body,w=c.was;if(!w){c.was={x:b.x,z:b.z};return}
    const d=hypot(b.x-w.x,b.z-w.z);w.x=b.x;w.z=b.z;if(!mine(b)||c.act||b.air||b.y>.12||d>.6||d<=0||b.perch||walk.tom&&walk.tom.on&&b===walk.cat)return;
    const old=stage(c.h);level[c.h]=min(1,level[c.h]+surface(b.x,b.z,winter)*d*1.5);const now=stage(c.h);if(now>old&&now>1){c.fresh=time;say('dirty',c,{stage:now})}
    if(abs(level[c.h]-c.out)>.07&&time-c.said>1.5)share(c)
  }
  // ---- The film, the same on every screen. Whoever owns the cat counts.
  function begin(c,what,arg=0,heard){
    c.act=what;c.t=0;if(what==='wash'){c.side=-1;c.n=0;c.rush=0;c.beat=.5;c.top=level[c.h]}
    if(!heard){c.body.way=[];c.body.goal=null;tell(ACT,c.i,acts.indexOf(what),arg,Math.round(level[c.h]*100))}say(what,c,{by:arg})
  }
  function stop(c,heard){if(!c.act)return;c.act='';if(!heard&&mine(c.body)){tell(ACT,c.i,0,0,Math.round(level[c.h]*100));c.out=level[c.h]}}
  function lick(c,quick){
    if(c.act!=='wash'||c.wait>0)return;c.wait=.13;c.beat=.78;if(quick&&++c.rush>7){begin(c,'pfu');return}
    c.n++;level[c.h]=max(0,level[c.h]-max(.045,c.top/16));say('lick',c,{n:c.n});if(c.n%licks===0){c.side=-c.side;say('rub',c)}
    if(level[c.h]<=.03){level[c.h]=0;const dirty=c.top>stages[2];begin(c,'clean');if(c.h===me()&&dirty)emit('medal',{id:'washClean'})}
  }
  function film(c,dt){
    const b=c.body,t=c.t+=dt,f=c.face.begin();c.wait=max(0,c.wait-dt);c.rush=max(0,c.rush-dt*2.6);let k=1;
    if(mine(b)){b.pace=b.speed=0;b.way=[];b.goal=null}
    if(c.act==='wash'){
      if(mine(b)&&(c.beat-=dt)<=0)lick(c);if(c.act!=='wash')return;
      // After five licks the wet paw goes once behind the ear.
      const rub=c.n>0&&c.n%licks===0&&c.wait<=0&&c.beat>.05,q=t*1.05;f.groom=smooth(t/.35);f.groomSide=rub?-c.side:c.side;f.groomAt=rub?1.75+(.78-c.beat)*1.9:.22+q%1.05;f.wag=.25
    }else if(c.act==='pfu'){f.sit=1;const u=hold(t,.05,.95,.1);f.tongue=u;f.lap=sin(t*34);f.shut=u;f.hz=.35*sin(t*21)*u;f.mouth=.6*u;f.puff=.6*u}
    else if(c.act==='clean'){f.sit=1;f.hx=-.34*hold(t,.05,1.6,.25);f.shut=.7*hold(t,.3,1.4,.2);f.puff=.35;f.wag=1;f.paw=hold(t,.2,1.3,.2);f.px=-.05;f.py=.30;f.pz=.27;f.hy=.25*sin(t*2)}
    else if(c.act==='help'){
      // Shocked, then «Сам!»: a soft paw right on her nose.
      const pat=hold(t,1.18,1.9,.09,.2);f.sit=1;f.shut=.9*hold(t,.45,1.05,.1);f.arch=.5*hold(t,.4,1.2,.2);f.puff=hold(t,.4,1.4,.15);f.droop=hold(t,.4,1.2,.15);f.hx=-.10;f.paw=pat;f.px=-.02;f.py=.40;f.pz=.36;f.wide=hold(t,1.05,2.0,.1);f.lash=hold(t,.5,2.4,.2);
      if(t>1.24&&t-dt<=1.24)say('boop',c);if(dog.cat===c&&mine(b)&&walk.dog)b.heading+=turn(b.heading,atan2(walk.dog.x-b.x,walk.dog.z-b.z))*min(1,dt*10)
    }
    // On his own screen he has got up and runs, and that word has been lost.
    c.off=!mine(b)&&t>.6&&b.pace>.6?(c.off||0)+dt:0;if(c.off>.5){c.off=0;c.act='';c.face.bare(b);return}
    c.shown=.3;c.face.wear(b,k,dt,13);
    if(t<lasts[c.act])return;
    const was=c.act;if(was==='help'&&level[c.h]>stages[0]&&mine(b)){begin(c,'wash');return}if(was==='pfu'&&mine(b)){begin(c,'wash');c.rush=0;return}stop(c)
  }
  // ---- Lili comes with her tongue.
  function helps(dt){
    const c=dog.cat,b=walk.dog;if(!c)return;const t=dog.t+=dt,f=dog.face.begin();
    if(t>lasts.help||!c.body||b.fun&&!b.fun.wash&&b.fun.k>.1&&t>.3){letGo();return}
    if(mine(b)&&dog.to){const u=smooth(t/.4);b.x=dog.from.x+(dog.to.x-dog.from.x)*u;b.z=dog.from.z+(dog.to.z-dog.from.z)*u;b.heading=dog.from.h+turn(dog.from.h,dog.to.h)*u;b.pace=t<.4?gap(dog.from,dog.to)/.4:0;b.speed=min(1,b.pace/2.42);b.way=[];b.goal=null}
    const l=hold(t,.42,1.12,.08),hit=hold(t,1.24,2.3,.05,.3);f.hx=.18*l+.10;f.tongue=l;f.lap=sin(t*24);f.wag=1-hit;f.wide=hit;f.squash=.5*hold(t,1.24,1.5,.05);f.shut=hold(t,1.24,1.46,.04);f.droop=hit;f.hz=.22*hit;f.hx-=.30*hit;f.sit=smooth((t-1.4)/.3);
    if(t>1.05&&t-dt<=1.05&&mine(c.body))level[c.h]=max(0,level[c.h]-.12);dog.face.wear(b,1-smooth((t-2.6)/.3),dt,14)
  }
  function letGo(){if(!dog.cat)return;dog.cat=null;dog.to=null;if(walk.dog)dog.face.bare(walk.dog)}
  function join(c,heard){
    const b=walk.dog;if(!c.body||dog.cat)return;dog.cat=c;dog.t=0;dog.from.x=b.x;dog.from.z=b.z;dog.from.h=b.heading;dog.to=null;
    if(mine(b)){const a=atan2(b.x-c.body.x,b.z-c.body.z);for(const k of [0,.5,-.5,1,-1,1.6,-1.6]){const x=c.body.x+sin(a+k)*.70,z=c.body.z+Math.cos(a+k)*.70;if(nav.valid(x,z,.2)){dog.to={x,z,h:a+k+PI};break}}}
    c.act='help';c.t=0;say('help',c);if(!heard)tell(ACT,c.i,3,0,Math.round(level[c.h]*100))
  }
  // A Lili whom nobody plays sees him at it and cannot help herself. Not every time.
  function meddle(dt){
    const b=walk.dog;dog.rest-=dt;if(dog.cat)return;let c=dog.near;
    if(!c){c=all.find(q=>q.body&&q.act==='wash'&&q.n>3&&mine(q.body));if(!c||dog.rest>0||!walk.alone||!walk.alone(b)||taken(b)||walk.due&&walk.due(b)||b.air||gap(b,c.body)>5)return;dog.rest=25;dog.near=c;dog.late=0}
    if(c.act!=='wash'||!c.body||!walk.alone(b)||walk.given&&walk.given(b)||(dog.late+=dt)>5){dog.near=null;return}
    if(walk.kit.go(b,c.body,1.9,dt,.95)||gap(b,c.body)<1){dog.near=null;if(gap(b,c.body)<1.5)join(c)}
  }
  const near=()=>{const l=walk.lead();let best=null,d=1.55;for(const c of all)if(c.body&&out(c.h)&&(stage(c.h)>1||c.act==='wash')&&c.act!=='help'&&c.act!=='clean'&&c.body.y<floorY+.2&&!c.body.air){const n=gap(c.body,l);if(n<d){d=n;best=c}}return best};
  function tick(dt,push=0){
    if(!(dt>0))return;time+=dt;if(todo){const f=todo;todo=null;f()}
    for(const c of all){
      c.body=out(c.h)?bodyOf(c.h):null;
      // The second cat has lost his player: he is on his way home.
      if(c.body&&c.h!==me()&&mine(c.body)&&walk.alone&&!walk.alone(c.body)){c.face.bare(c.body);c.body=null}
      if(!c.body){if(c.act||c.shown>0){c.act='';c.shown=0;c.face.bare(bodyOf(c.h))}c.was=null;continue}
      grow(c,dt);const b=c.body;
      if(c.act){
        // Off he runs, or something stronger has him.
        const i=c.h===me()&&push>.3&&c.t>.35,busy=mine(b)&&(b.air||b.y>.3||walk.given&&walk.given(b)||taken(b));if(i&&c.act!=='help'||busy){stop(c);c.face.bare(b)}else film(c,dt)
      }else if(c.shown>0){c.shown-=dt;c.face.begin();c.face.wear(b,0,dt,14);if(c.shown<=0)c.face.bare(b)}
      // Winter whom nobody plays: when all is quiet.
      if(!c.act&&c.h!==me()&&mine(b)&&walk.alone&&walk.alone(b)&&stage(c.h)>1&&free(c)&&!taken(b)){idle=b.pace<.1&&walk.lead().pace<.1?idle+dt:0;if(idle>2.5&&!(walk.busy&&walk.busy())){idle=0;begin(c,'wash')}}
      if(mine(b)&&level[c.h]===0&&c.out>0&&time-c.said>1)share(c)
    }
    meddle(dt);helps(dt);if(greeted){greeted=false;for(const c of all)if(c.body&&mine(c.body)&&(level[c.h]>.05||c.out>0))share(c)}
  }
  const at={x:0,z:0},go={id:'wash-go',label:'Умыться',icon:'wash',at,range:9,bias:1.3,soon:true,tap(){const c=own();if(c&&free(c))begin(c,'wash')}},faster={id:'wash-lick',label:'Лизь!',icon:'wash-lick',at,now:true,hop:0,tap(){const c=own();if(c)lick(c,true)}};
  const aid={id:'wash-help',label:'Помогу!',icon:'wash-lick',at,range:1.6,bias:-.5,tap(){const c=near();if(c)join(c)}};
  const shot={id:'wash',x:0,z:0,yaw:0,far:1.75,y:.30,high:.42,free:false,soft:true};let faced='';
  return {all,level,stage,cat:own,mine:own,help:()=>{const c=near();if(c)join(c)},dog,
    offers(a){
      if(walk.over)return none;const l=[],c=own();
      if(c){if(c.body&&stage(c.h)>1&&free(c)){go.at=a;go.bias=time-c.fresh<9?-2.2:stage(c.h)>2?.7:1.4;l.push(go)}}
      else if(me()==='dog'&&!dog.cat&&!a.air){const q=near();if(q){aid.at=q.body;l.push(aid)}}
      return l},
    busy:()=>{const c=own();return !!c&&!!c.act||me()==='dog'&&!!dog.cat},prompt:()=>{const c=own();if(!c||c.act!=='wash')return null;faster.at=walk.lead();return faster},
    has:b=>all.some(c=>c.act&&c.body===b)||(!!dog.cat||!!dog.near)&&b===walk.dog,
    view(){
      const c=me()==='dog'?dog.cat:own();if(!c||!c.act||!c.body||c.t<.25){faced='';return null}const l=walk.lens,b=c.body;
      if(faced!==c.act){if(!faced&&l)shot.yaw=-atan2(l.x-b.x,l.z-b.z);faced=c.act}
      // He turns his face to us, so the lens need not run round him.
      if(c.act!=='help'&&mine(b))b.heading+=turn(b.heading,.45-shot.yaw)*.12;const two=c.act==='help'&&dog.cat===c;shot.x=two?(b.x+walk.dog.x)/2:b.x;shot.z=two?(b.z+walk.dog.z)/2:b.z;shot.far=two?2.2:1.75;shot.y=two?.40:.30;return shot},
    jump(){const c=own();if(c&&c.act){stop(c);c.face.bare(c.body);return false}return me()==='dog'&&!!dog.cat},
    tick,hear(from,kind,i,v,arg,n){
      const c=all[i];if(!c)return;if(c.body&&mine(c.body)&&!(kind===ACT&&acts[v]==='help'))return;
      if(kind===LEVEL){level[c.h]=clamp(v/100,0,1);return}
      if(kind!==ACT||!c.body)return;const what=acts[v];if(what==='help'){todo=()=>join(c,true);return}
      if(n>=0)level[c.h]=clamp(n/100,0,1);if(!what){c.act='';return}begin(c,what,arg,true)
    },
    greet(){greeted=true},
    // The others see him wash: they have to hear that he has stopped, or he would lick his paw all the way through the next game.
    release(){letGo();dog.near=null;for(const c of all)if(c.act){stop(c);c.face.bare(c.body)}},clock:()=>time}
}
