// Ready-made poses for games with things: a saddle, a chair, a swing, a bar, a ladder, a ball. Each
// writes its numbers into `f`, the object a game keeps in `body.fun` (all of `plain`, see antics.js),
// and gives it back. No three and no page in here. Metres and radians, in the space of the hero:
// his root is where the body stands, +Z ahead, his right hand and foot at −X. Weights come from the
// caller: fade the whole film with `f.k`, or go on from here and change single numbers.
const {PI,sin,cos,max,floor,abs}=Math;
const clamp=x=>x<0?0:x>1?1:x,soft=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};

// Her hips are so much higher than what she sits on.
export const over=.12;
export function hands(f,half,y,z,grip=1){f.right=f.left=1;f.rx=-half;f.lx=half;f.ry=f.ly=y;f.rz=f.lz=z;f.grip=grip;return f}
export function feet(f,half,y,z,toe=0){f.feet=1;f.ux=-half;f.vx=half;f.uy=f.vy=y;f.uz=f.vz=z;f.toe=toe;return f}

// On a chair, a bench, a step. `seat`: how high it is over the root, `back`: how far behind the
// root. The feet look for the ground by themselves (that is y 0) or hang if the seat is high.
// `loose` 1: there is no ground, the legs dangle.
export function sit(f,{seat=.34,back=0,lean=0,loose=0}={}){f.hip=1;f.hipy=seat+over;f.hipz=-back;f.bend=lean;f.dangle=loose;return f}

// On a sledge or a ring, legs ahead on the deck, heels down. `reins`: how far ahead the hands hold on.
export function sledge(f,{deck=.10,reins=.34,lean=-.10}={}){
  sit(f,{seat:deck,lean});feet(f,.10,deck+.06,.50,-.45);return reins?hands(f,.12,deck+.24,reins):f
}

// On a bicycle. The root is on the ground below the saddle. `turn`: how far the pedals have gone round,
// in radians, it grows as she rides on. The crank: its middle `cy` high and `cz` ahead, `r` long.
export function cycle(f,{saddle=.50,bar=[.17,.78,.36],cy=.21,cz=.13,r=.085,half=.075,turn=0,lean=.20}={}){
  sit(f,{seat:saddle,lean});hands(f,bar[0],bar[1],bar[2]);f.feet=1;
  f.ux=-half;f.uy=cy+r*cos(turn);f.uz=cz+r*sin(turn);f.vx=half;f.vy=cy-r*cos(turn);f.vz=cz-r*sin(turn);
  // One foot at the top, the other one at the bottom: a small nod of the toes is enough for both.
  f.toe=.10;f.hz=.03*sin(turn);return f
}

// On a swing with ropes. `pump` −1..1: 1 leans back with the legs ahead, −1 leans in with the legs
// below the seat. The whole swing is turned by the game, with `body.tilt`.
export function swing(f,{seat=.40,half=.19,high=.40,pump=0}={}){
  sit(f,{seat,lean:-.30*pump,loose:1});
  hands(f,half,seat+over+high,.03+.03*pump,-1);
  const y=seat+over;
  f.feet=.9*abs(pump);f.ux=-(f.vx=.07);f.uy=f.vy=y-.36+(pump>0?.25*pump:0);f.uz=f.vz=pump>0?.30+.25*pump:.30+.24*pump;f.toe=pump>0?.1:.55;return f
}

// On a bar, `y` metres over the root, arms straight, the legs swing by themselves.
export function hang(f,{y=1.45,z=0,half=.17}={}){hands(f,half,y,z);f.dangle=1;return f}

// From bar to bar, hand over hand. The bars lie across her way, `gap` apart, the first one at 0;
// `way`: how far she has come. The body has to be at that place, so hands are given from there.
export function monkey(f,{y=1.45,gap=.30,way=0,half=.13}={}){
  f.dangle=1;f.grip=1;const t=way/gap;
  for(const s of [-1,1]){
    // Each hand passes the other one and takes every second bar.
    const w=(t+(s<0?1:0)+.35)/2,n=floor(w),u=w-n,go=soft(.5,.96,u),bar=2*n-(s<0?1:0)+2*go,up=sin(PI*go),z=bar*gap-way;
    if(s<0){f.right=1-.5*up;f.rx=-half;f.ry=y-.07*up;f.rz=z}else{f.left=1-.5*up;f.lx=half;f.ly=y-.07*up;f.lz=z}
  }
  return f
}

// Up a ladder: rungs `gap` apart, the lowest at 0, `z` ahead of her. `way`: how high she has come,
// the body has to be at that height (`body.y`). Right hand and left foot, then the other two. Down it
// is the same with a `way` that falls.
export function climb(f,{way=0,gap=.24,z=.27,half=.11}={}){
  const u=way/gap,m=max(1,floor(1.08/gap)-1),rung=late=>{const w=u+late,n=floor(w),e=soft(.02,.44,w-n);return [(n+e-u)*gap,sin(PI*e)]};
  const [a,la]=rung(0),[b,lb]=rung(.5);
  sit(f,{seat:.62-over,lean:.04});f.feet=1;f.toe=-.05;f.right=f.left=1;f.grip=1;
  f.rx=-half-.02;f.ry=m*gap+a;f.rz=z-.07*la;f.lx=half+.02;f.ly=m*gap+b;f.lz=z-.07*lb;
  f.ux=-half+.02;f.uy=b+.012;f.uz=z+.01-.09*lb;f.vx=half-.02;f.vy=a+.012;f.vz=z+.01-.09*la;
  // She looks where she is going to.
  f.hx=-.16;f.hy=.10*sin(PI*2*u);return f
}

// A ball in both hands, `t` 0..1: from the chest (0) down and back (.35), then away (.6 is the moment
// it leaves her). `high`: from above the head, for a basket. `ball` gives where its middle is.
export function toss(f,{t=0,high=1,r=.11}={}){
  const wind=soft(.05,.38,t)*(1-soft(.42,.60,t)),fly=soft(.42,.60,t)*(1-soft(.72,1,t)),y0=.93,z0=.27;
  const y=y0+(high?.37*max(wind,fly):-.10*wind+.09*fly),z=z0+(high?-.17*wind-.08*fly:-.05*wind+.05*fly);
  // Over her head the hands are not beside the ball but a little below its middle: further they do not reach.
  const low=high?.055*max(wind,fly):0;hands(f,Math.sqrt(r*r-low*low)+.005,y-low,z,0);f.lean=.18*fly*(high?.4:1)-.16*wind;f.squash=-.25*wind+.35*fly;f.hx=-.22*(high?max(wind,fly):.4*fly);f.wide=.5*wind;f.mouth=.7*fly;
  f.ball={x:0,y,z};return f
}
