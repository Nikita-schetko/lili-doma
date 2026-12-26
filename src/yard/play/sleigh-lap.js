import {clamp,turn} from '../../navigation.js';

// The lap of the sledge: from our porch over the pavements round the house, up the hill, down it and
// home through the yard. Eight gates, little snowmen beside the way, the medals of «Профи», and how
// Lili runs it when nobody plays her. No page and no three, Node plays it. Rules are in sleigh.js.
const {sin,cos,abs,min,max,hypot,atan2}=Math,gap=(a,b)=>hypot(a.x-b.x,a.z-b.z),at=([x,z])=>({x,z});

// ---- The way. `1`: here stands a gate.
const line=[
  [-6.15,-3],[-6.15,12,1],[-6.2,25.2],[-10.1,29.3],[-10.6,34.6,1],[-10.6,43.2],[-8.9,45.9],[0,46.3,1],[16.2,46.3],[18.8,43.8],[18.85,38.5,1],
  [18.9,33],[21.8,29.9],[25.4,24.6],[27.3,18.4],[28,14.6],[29.3,11.7],[29.3,10.2],[28.1,9.7],[27.2,11.3,1],[27.3,14.2],[27.6,16.9],[26.8,19.2],[26.15,20.55],[25.5,21.9],[24,24.2],[22.3,25.6],[20.4,26.25,1],
  [17.4,26.1],[14.5,25.4],[5.5,25.3],[3.1,22.5],[3.1,4,1],[3.1,-7.6],[1.2,-9.7],[-4.6,-9.7],[-6.2,-8.2],[-6.2,-5.6,1]
];
export const way=line.map(at),N=way.length;
export const marks=line.map((p,i)=>p[2]?{x:p[0],z:p[1],i}:null).filter(Boolean).map((m,k)=>{
  const a=way[(m.i+N-1)%N],b=way[(m.i+1)%N];return Object.assign(m,{k,h:k===4?.05:atan2(m.x-a.x,m.z-a.z)+turn(atan2(m.x-a.x,m.z-a.z),atan2(b.x-m.x,b.z-m.z))*.35})
});
export const CREST=4,FOOT=5,crest=marks[CREST],PASS=1.9;
// The way down: from here to there it is the hill.
export const top=crest.i,foot=marks[FOOT].i;
// How far it is from one place on the way to the next one, and all of it.
const lens=way.map((p,i)=>gap(p,way[(i+1)%N]));export const long=lens.reduce((a,b)=>a+b,0);
// The medals of «Профи» hang where the sledge swings out to in a bend.
export const golds=[[-5.2,26.3],[-11.2,43.6],[19.2,46.5],[18.3,30.2],[30.3,10.2],[23.2,26.2],[2.1,25.9],[3,-10.1]].map(at);
// So many seconds has whoever wants all eight paws at the end, see sleigh.js.
export const PAR=66;
// Little snowmen, and a big one where the hill ends. `s`: how big.
export const men=[[-5,3.4],[-7.4,17],[-11.3,40.9],[3.4,45.3],[12.6,45.4],[19.6,35.6],[20.7,26.15,1.5],[10.2,26.6],[4.1,10.5],[-3.2,-8.9]].map(([x,z,s])=>({x,z,s:s||1,r:.30*(s||1)}));
export const AGAIN=26;

// ---- A lap: which gate is the next one, how long it takes, and whether anybody has fallen off.
export const fresh=(pro=false)=>({n:0,t:0,clean:true,pro,got:0,on:false,laps:0});
export const count=m=>{let n=0;for(;m;m>>=1)n+=m&1;return n};
// Which paw of the eight one is at: each stands for the same time, the last one stays till the end.
export const paws=lap=>clamp(8-Math.floor(lap.t/(PAR/8)),0,8);

// ---- Which piece of the way one is on: the point ahead. After a walk of one's own the nearest one that leads to the next gate.
export function find(p,n){
  const m=marks[n].i,from=n?marks[n-1].i:0;let best=m,least=1e9;
  for(let i=n?from+1:0;i<=m;i++){const d=gap(p,way[i])+(m-i)*.8;if(d<least){least=d;best=i}}
  return best
}
// The place `d` metres further on along the way.
export function ahead(p,w,d,o={x:0,z:0}){
  let i=w,x=p.x,z=p.z;for(let k=0;k<12;k++){const q=way[i],l=hypot(q.x-x,q.z-z);if(l>=d){o.x=x+(q.x-x)*d/(l||1);o.z=z+(q.z-z)*d/(l||1);return o}d-=l;x=q.x;z=q.z;i=(i+1)%N}
  o.x=x;o.z=z;return o
}
// ---- Lili when the game leads her. She likes to run; before a bend she remembers most of the time that
// somebody sits behind her. And now and then there is a squirrel.
export const ASIDE=1.5;
export function makeGuide(random=Math.random){
  // `side`, -1…1: where her passenger leans to, she runs a little on that side of the way (+1 left).
  const g={w:0,n:-1,off:0,side:0,wild:false,squirrel:0,next:9,flee:1,aim:{x:0,z:0},corner:0};
  const o={x:0,z:0,k:0};
  g.reset=(p,n)=>{g.n=n;g.off=0;g.w=find(p,n);g.squirrel=0;g.next=7+6*random();g.wild=false};
  // `eager` 0…1: what her passengers want. Gives where to and how firmly.
  g.steer=(p,h,v,n,dt,eager=.8,got=-1)=>{
    if(g.n!==n){const was=g.n;g.n=n;if(was<0||gap(p,way[g.w])>6)g.w=find(p,n)}
    let q=way[g.w];const reach=g.w===marks[n].i?1.0:1.35+v*.12;
    if(gap(p,q)<reach&&g.w!==marks[n].i){g.w=(g.w+1)%N;q=way[g.w];g.wild=random()<.34}
    ahead(p,g.w,1.5+v*.34,g.aim);
    // «Профи»: she goes for the medals on the outside, `got` is the mask of those they have.
if(got>=0){let least=6;golds.forEach((c,i)=>{const x=c.x-p.x,z=c.z-p.z,d=hypot(x,z);if(!(got>>i&1)&&d<least&&d>.2&&(x*sin(h)+z*cos(h))/d>.45&&gap(c,q)<8){least=d;g.aim.x=c.x;g.aim.z=c.z}})}
    // How sharp is it soon?
    const a=way[g.w],b=way[(g.w+1)%N],into=atan2(a.x-p.x,a.z-p.z),bend=g.w>=top&&g.w<foot?0:abs(turn(into,atan2(b.x-a.x,b.z-a.z))),near=gap(p,a);g.corner=bend;
    // On the straight whoever leans over steers: past a snowman or right into it. In a bend and on the hill he only leans.
    const free=g.w>=top-3&&g.w<=foot||bend>.55&&near<2.6+v*.5||got>=0?0:1;g.off+=(g.side*free*ASIDE-g.off)*(1-Math.exp(-dt*2.4));
    if(abs(g.off)>.05){const x=g.aim.x-p.x,z=g.aim.z-p.z,l=hypot(x,z)||1;g.aim.x+=z/l*g.off;g.aim.z-=x/l*g.off}
    let k=eager;if(bend>.55&&near<.6+v*.75)k=min(k,g.wild?.86:.60);
    let to=atan2(g.aim.x-p.x,g.aim.z-p.z);
    // First her ears go up, then she is off to one side, and back again.
    if(g.squirrel>0){g.squirrel-=dt;if(g.squirrel<.75&&g.squirrel>0)to+=g.flee*1.05;o.cue=false}
    else if((g.next-=dt)<0&&v>3.4&&bend<.35&&near>5&&!(g.w>=top-3&&g.w<=foot)){g.squirrel=1.6;g.next=13+11*random();g.flee=random()<.5?-1:1;o.cue=true}else o.cue=false;
    o.x=sin(to);o.z=cos(to);o.k=k;return o
  };
  return g
}
// The girl when the game leads her: she leans the right way, a little late, clings when it gets wild,
// and her arms get tired like everybody's. `dreamy`: she waves to somebody just now.
export function makeRider(random=Math.random){
  const g={lean:0,late:0,hold:false,dreamy:0,next:14};
  g.reset=()=>{g.lean=g.late=0;g.hold=false;g.dreamy=0;g.next=10+9*random()};
  g.step=(bal,load,grip,v,dt)=>{
    if(g.dreamy>0)g.dreamy-=dt;else if((g.next-=dt)<0&&v>2.5&&abs(load)<.2){g.dreamy=1.5;g.next=16+12*random()}
    const sees=g.dreamy>0?0:1;g.late=abs(bal)>.40?min(1,g.late+dt/.36):max(0,g.late-dt/.5);
    const to=sees&&g.late>=1?-Math.sign(bal)*.42:0;g.lean+=clamp(to-g.lean,-dt*2.8,dt*2.8);
    if(g.hold)g.hold=grip>.02&&abs(bal)>.25&&!!sees;else g.hold=!!sees&&g.late>=1&&abs(bal)>.56&&grip>.45;
    return g
  };
  return g
}
