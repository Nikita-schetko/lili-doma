import {clamp} from '../../navigation.js';
import {men,AGAIN} from './sleigh-lap.js';

// Snowballs from the sledge, see sleigh.js. One presses the pink button while it runs: the ball flies to
// the nearest one before us, a snowman, a neighbour with his dog, a friend who stands about. Only from too
// far off it falls short. Whoever has thrown says so once, and it is the same ball on every screen.
// Neighbours look round, shake themselves and wave a mitten, and every third one throws back.
const {sin,cos,hypot,max,min,floor}=Math,heroes=['girl','dog','cat','red'],gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export const GROUND=0,MAN=1,NEIGHBOUR=2,HERO=3,BACK=4,REACH=7.6,PAUSE=.85;
const from={girl:1.02,dog:.5,cat:.72,red:.62},tall={girl:.75,dog:.36,cat:.24,red:.24};
const spot={x:0,z:0,y:0};
export function makeBalls({walk,body,free,emit=()=>{}}){
  // `men[i]`: when somebody has knocked him over. `shock[k]`: how long ago a neighbour was hit.
  const g={balls:[],men:men.map(()=>-99),shock:{},time:0,arm:{},hits:0,downs:0};
  const stands=i=>g.time-g.men[i]>AGAIN;
  g.stands=stands;
  const dogs=()=>walk.guests&&walk.guests.dogs||[],guest=i=>{const d=dogs()[floor(i/2)];return d?(i&1?d.master:d):null};
  function place(kind,i,o=spot){
    if(kind===MAN){const m=men[i];o.x=m.x;o.z=m.z;o.y=.42*m.s}
    else if(kind===NEIGHBOUR){const b=guest(i);if(!b)return null;o.x=b.x;o.z=b.z;o.y=i&1?1.05:.32}
    else if(kind===HERO||kind===BACK){const h=heroes[i],b=body(h);if(!b)return null;o.x=b.x;o.z=b.z;o.y=(b.y||0)+tall[h]}
    else return null;return o
  }
  // Whom do I see before me? Rather the one ahead than the one behind.
  g.target=(h,nose)=>{
    const a=body(h),n=sin(nose),c=cos(nose);let best=null,least=REACH+2.4;
    const look=(kind,i)=>{const q=place(kind,i);if(!q)return;const x=q.x-a.x,z=q.z-a.z,d=hypot(x,z);if(d<.9||d>REACH+1.6)return;const k=(x*n+z*c)/d,s=d+(1-k)*2.2-(kind===NEIGHBOUR?1.4:kind===HERO?.8:0);if(k>-.45&&s<least){least=s;best={kind,i,d}}};
    men.forEach((m,i)=>{if(stands(i))look(MAN,i)});dogs().forEach((d,i)=>{look(NEIGHBOUR,i*2);if(d.master&&!d.master.sit)look(NEIGHBOUR,i*2+1)});heroes.forEach((q,i)=>{if(q!==h&&free(q))look(HERO,i)});
    return best
  };
  g.toss=(h,kind,i,x,z,n=0)=>{
    const a=body(h);if(!a)return;const q={by:h,kind,i,n,t:0,sx:a.x,sz:a.z,sy:(a.y||0)+from[h],ax:x,az:z,ay:.08,x:a.x,y:from[h],z:a.z,short:false};
    const p=place(kind,i);if(p){const d=hypot(p.x-a.x,p.z-a.z);q.short=d>REACH;if(!q.short){q.ax=p.x;q.az=p.z;q.ay=p.y}else{q.kind=GROUND;q.ax=a.x+(p.x-a.x)*.8;q.az=a.z+(p.z-a.z)*.8}}
    q.T=.26+.055*hypot(q.ax-q.sx,q.az-q.sz);if(g.balls.length>5)g.balls.shift();g.balls.push(q);g.arm[h]=0;emit('toss',{who:h,x:q.sx,y:q.sy,z:q.sz})
  };
  function back(i,n){
    const b=guest(i);if(!b||!(i&1))return;const to=['girl','cat','red','dog'].find(h=>!free(h)&&body(h));if(!to)return;
    const q={by:'',kind:BACK,i:heroes.indexOf(to),n,t:-1.25,sx:b.x,sz:b.z,sy:1.35,ax:b.x,az:b.z,ay:1,x:b.x,y:1.35,z:b.z,of:i,T:.62};g.balls.push(q)
  }
  function hit(q){
    const at={x:q.ax,y:q.ay,z:q.az};
    if(q.kind===MAN&&stands(q.i)){g.knock(q.i,q.by);return}
    if(q.kind===NEIGHBOUR){
      const b=guest(q.i),d=dogs()[floor(q.i/2)];g.shock[q.i]=0;g.hits++;
      if(d){d.hold=max(d.hold||0,3);if(q.i&1&&b)b.wave=0}
      emit('who',{...at,by:q.by,man:!!(q.i&1),n:g.hits});if(q.i&1&&q.n%3===0)back(q.i,q.n)
    }else if(q.kind===HERO){emit('hit',{...at,by:q.by,who:heroes[q.i]});if(walk.antics&&walk.antics.free&&walk.antics.free(heroes[q.i])&&walk.antics.show)walk.antics.show('splat',heroes[q.i],q.by,0)}
    else if(q.kind===BACK)emit('back',{...at,who:heroes[q.i],n:q.n});
    else emit('flop',at)
  }
  // Over he goes, by a ball or by the sledge itself.
  g.knock=(i,by='')=>{if(!stands(i))return false;g.men[i]=g.time;g.downs++;emit('man',{x:men[i].x,y:.3,z:men[i].z,i,by,big:men[i].s>1.2});return true};
  g.run=(p,r,v)=>{let n=0;if(v>.9)men.forEach((m,i)=>{if(gap(p,m)<m.r+r&&g.knock(i))n++});return n};
  g.tick=dt=>{
    g.time+=dt;
    for(const h in g.arm)if((g.arm[h]+=dt)>.6)delete g.arm[h];
    // A neighbour who was hit: a start, off with the snow, and «Ну погоди!» with the mitten in the air.
    for(const k in g.shock){const t=g.shock[k]+=dt,b=guest(+k);if(!b||t>3){delete g.shock[k];continue}if(+k&1){b.wave=t>.7?.55+.45*sin(t*11):0;b.look=0}else b.shake=t>.3&&t<1.2?1:0}
    for(let j=g.balls.length;j--;){
      const q=g.balls[j];q.t+=dt;if(q.t<0){const b=guest(q.of);if(b){q.sx=b.x;q.sz=b.z}continue}
      if(q.kind!==GROUND){const p=place(q.kind,q.i);if(p){q.ax=p.x;q.az=p.z;q.ay=p.y}}
      const u=min(1,q.t/q.T);q.x=q.sx+(q.ax-q.sx)*u;q.z=q.sz+(q.az-q.sz)*u;q.y=q.sy+(q.ay-q.sy)*u+4*clamp(.10+.05*hypot(q.ax-q.sx,q.az-q.sz),0,.5)*u*(1-u);
      if(u>=1){g.balls.splice(j,1);hit(q)}
    }
  };
  g.clear=()=>{g.balls.length=0;for(const k in g.shock){const b=guest(+k);if(b){if(+k&1)b.wave=0;else b.shake=0}delete g.shock[k]}};
  return g
}
