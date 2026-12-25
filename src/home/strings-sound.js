import {hertz,sound} from './strings-tunes.js';

// A plucked string, counted and not recorded: a short burst of noise runs round in a loop as long as one swing of
// the string, and loses a little of its edge every time (Karplus and Strong). Then the wooden body around it. No page
// in here: Node plucks every string and measures how high it sounds, see tests/home-strings.mjs.
export const rate=24000;
const {floor,PI,cos,sin,exp,abs,max,min,pow}=Math;
export function pluck(hz,seconds=2.6){
  const n=floor(rate*seconds),out=new Float32Array(n),period=rate/hz,blend=hz<150?.36:.44;
  // The loop is a whole number of steps, the blend of two neighbours is `blend` of one, an allpass has the rest.
  let N=floor(period-blend-.2),rest=period-blend-N;const c=(1-rest)/(1+rest),lose=pow(10,-3/(hz*(hz<120?5.2:hz<220?4.2:3.2)));
  // The same dice for every string: it always sounds alike. Plucked at a fifth of its length.
  let seed=7919+floor(hz*10);const dice=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648)-1;
  const burst=new Float32Array(N+2);let soft=0,mean=0;const edge=min(.72,.22+hz/900);
  for(let i=0;i<burst.length;i++){soft+=(dice()-soft)*edge;burst[i]=soft}
  const gap=max(1,floor(N*.21)),bite=burst.slice();for(let i=0;i<burst.length;i++)burst[i]=bite[i]-.85*bite[(i-gap+burst.length)%burst.length];
  for(const v of burst)mean+=v/burst.length;
  let last=0,held=0;
  for(let i=0;i<n;i++){
    const a=i-N,x=a<0?(i<burst.length?burst[i]-mean:0):(1-blend)*out[a]+blend*(a?out[a-1]:0);
    if(a<0){out[i]=x;last=x;held=x;continue}
    const y=c*x+last-c*held;last=x;held=y;out[i]=y*lose
  }
  // The box: two soft rooms in the wood.
  const wood=new Float32Array(n);
  for(const [f,q,g] of [[104,7,.34],[212,9,.26]]){
    const w=2*PI*f/rate,al=sin(w)/(2*q),a0=1+al,b=al/a0,a1=-2*cos(w)/a0,a2=(1-al)/a0;let x1=0,x2=0,y1=0,y2=0;
    for(let i=0;i<n;i++){const x=out[i],y=b*x-b*x2-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;wood[i]+=y*g*3}
  }
  let top=0;for(let i=0;i<n;i++){out[i]=(out[i]+wood[i])*(1-exp(-i/14));top=max(top,abs(out[i]))}
  const fade=floor(rate*.35),k=.9/(top||1);
  for(let i=0;i<n;i++)out[i]*=k*(i>n-fade?(n-i)/fade:1);
  return out
}

const made={},of=c=>made[c]||(made[c]=pluck(hertz(sound(c))));
// Recipes of the kitchen of yard-sounds.js. `note`: the place on the neck. A string that is struck again is silent first.
export const stringsGaps={'strings-pluck':.03,'strings-let':.03,'strings-thud':.06,'strings-tap':.12,'strings-star':.3,'strings-bravo':1,'strings-pick':.3,'strings-oops':.4};
export function stringsRecipes({tone,puff,chime,sample}){
  const ringing=[];
  return {
    'strings-pluck'(t,g,{note=0}={}){
      if(!sample)return;const c=min(23,note),s=c>>2;if(ringing[s])ringing[s](t,.012);
      ringing[s]=sample(t,of(c),rate,(c<8?.62:.74)*g)
    },
    // The finger has gone: the string sounds on for a moment, held it would sing longer.
    'strings-let'(t,g,{note=0}={}){const f=ringing[min(5,note)];if(f)f(t+.38,.3)},
    'strings-thud'(t,g){tone(t,96,.09,.24*g,{to:60,type:'triangle',attack:.004});puff(t,300,.06,.16*g,{to:170,attack:.004})},
    // A foot on the floor: the beat.
    'strings-tap'(t,g){tone(t,120,.1,.3*g,{to:58,attack:.005});puff(t,420,.07,.2*g,{to:200,attack:.004})},
    'strings-star'(t,g){[784,988,1175].forEach((k,i)=>chime(t+i*.08,k,.5,.07*g))},
    'strings-bravo'(t,g){for(let i=0;i<16;i++)puff(t+i*.085+Math.random()*.05,1150+Math.random()*700,.07,.2*g*(1-i/22),{to:800,q:.8,attack:.003});[659,784,988,1319].forEach((k,i)=>chime(t+.1+i*.1,k,.7,.06*g))},
    'strings-pick'(t,g){tone(t,170,.12,.18*g,{to:92,type:'triangle',attack:.008});puff(t,700,.16,.1*g,{to:420,attack:.02})},
    'strings-oops'(t,g){tone(t,392,.16,.09*g,{to:330,type:'triangle',attack:.02});tone(t+.15,330,.2,.08*g,{to:262,type:'triangle',attack:.02})}
  }
}
