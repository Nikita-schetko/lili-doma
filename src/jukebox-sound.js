// The four little bands of the toy speaker, played by WebAudio of Safari 11 and later: no worklet, no files, a note is one or two
// nodes. src/jukebox.js says which note when; here is how it sounds and how the clock runs. Everything soft: no bright edges.
//
//   const box=makeJukebox({context:()=>ctx, out:()=>node});   both may be functions; `out` is where the sound goes, else the loudspeaker
//   box.songs(list); box.start(2,'box',12.5)    song 2 from second 12.5; is that beyond its end, the next ones follow, as everywhere else
//   box.sync(2,'box',12.5)                      the same, but silent when it already plays there: call it with every word from the leader
//   box.next(); box.stop(); box.volume(.4); box.style('paws'); box.place() -> {song,style,at,length} or null; box.onsong=(n)=>{}
import woof from './woof.ulaw';
import meow from './meow.ulaw';
import {arrange,BAND} from './jukebox.js';

const RATE=24000,TAU=Math.PI*2,{sin,exp,min,max,pow,floor,abs}=Math;
export const GAP=1.2;                                        // seconds of silence between two songs
const TOP=.8;                                                // the loudest moment of a song stays below the ceiling
const hz=p=>440*pow(2,(p-69)/12);
export function ulaw(bytes){
  const a=new Float32Array(bytes.length);
  for(let i=0;i<a.length;i++){const u=255-bytes[i],v=(((u&15)*8+132)<<((u>>>4)&7))-132;a[i]=(u&128?-v:v)/32768}
  return a
}
// Dice that fall the same on every screen.
const dice=(s=7)=>()=>(s=(Math.imul(s,1103515245)+12345)&0x7fffffff)/0x3fffffff-1;
const fill=(sec,fn)=>{const a=new Float32Array(floor(sec*RATE));for(let i=0;i<a.length;i++)a[i]=fn(i/RATE,i)*min(1,(a.length-i)/240);return a};
const level=(a,top)=>{let m=0;for(let i=0;i<a.length;i++)m=max(m,abs(a[i]));for(let i=0;i<a.length;i++)a[i]*=top/(m||1);return a};
function dull(a,f){let y=0;const k=1-exp(-TAU*f/RATE);for(let i=0;i<a.length;i++)a[i]=y+=k*(a[i]-y);return a}

// ---- a little steel tongue: a pure tone with overtones that die at once
function tine(p){
  const f=hz(p),ring=1.25*pow(2,(72-p)/22),w=f*TAU;
  return level(fill(min(2.2,ring*2.6),t=>(1-exp(-t*900))*(exp(-t/ring*2.2)*sin(w*t)+.28*exp(-t/ring*5)*sin(w*2.003*t)+.1*exp(-t/ring*9)*sin(w*3.01*t)+(f*5.4<9000?.1*exp(-t*38)*sin(w*5.41*t):0))),.9)
}
function string(p,bright){
  const w=hz(p)*TAU,l=1.1*pow(2,(60-p)/24);
  return level(fill(l*1.3,t=>{let y=0;for(let h=1;h<9&&h*w<TAU*7000;h++)y+=sin(w*h*t*(1+.0002*h*h))*exp(-t/l*(2.6+h*bright))/pow(h,1.15);return y*(1-exp(-t*700))}),.9)
}
// ---- the cat: her own mew, ironed flat to one note (C6) by reading the recording faster where it sinks and slower where it rises
const BEND=[-246,-34,-145,-140,-97,-48,-25,19,49,102,106,94,85,69,66,42,20,5,-13,0,-46,-58,-63,-58,-38,-67,-48,-87,-65];   // cents off C6, every .02 s from .01
export const CAT=84,DOG=60;
export function cat(bytes=meow){
  const x=ulaw(bytes.subarray(0,13936)),out=new Float32Array(17000);let q=.012*RATE,n=0;
  for(;n<out.length&&q<x.length-2;n++){
    const k=max(0,min(BEND.length-1.001,(q/RATE-.01)/.02)),i=floor(k),c=BEND[i]+(BEND[i+1]-BEND[i])*(k-i),j=floor(q),f=q-j;
    out[n]=(x[j]*(1-f)+x[j+1]*f);q+=pow(2,-c/1200)
  }
  // Her loudness sags in the middle: a song wants it even.
  const y=out.slice(0,n),e=new Float32Array(n);let l=0;
  for(let i=0;i<n;i++){l=max(abs(y[i]),l*.9975);e[i]=l}
  for(let i=0;i<n;i++){const g=e[min(n-1,i+60)];y[i]*=.55/(.1+g)*min(1,i/300)*min(1,(n-i)/1500)}
  // A held note goes round in the middle of the mew: where the wave comes back most alike, and one end melts into the other.
  const a=floor(.2*RATE),w=600;let b=a+4400,best=-1e9;
  for(let k=a+4400;k<a+5600;k++){let s=0;for(let i=0;i<w;i+=2)s+=y[a-w+i]*y[k-w+i];if(s>best){best=s;b=k}}
  for(let i=0;i<w;i++)y[b-w+i]=y[b-w+i]*(1-i/w)+y[a-w+i]*i/w;
  y.loop=[a/RATE,b/RATE];return level(y,.9)
}
// ---- the dog: a bark has hardly any pitch, so small grains of it follow one another as often as the note swings
// Held longer than a bark, it is a howl: «a-uuu».
export function dog(p=DOG,howl=false,bytes=woof){
  const x=ulaw(bytes),n=floor((howl?.9:.62)*RATE),y=new Float32Array(n),P0=Math.round(RATE/hz(p));
  // Two grains that melt into each other, «wo» into «of»: one that wandered through the bark would bend the note.
  const A=floor(.092*RATE),B=floor(.128*RATE);let at=0;
  while(at<n){
    const t=at/RATE,P=P0*pow(2,(howl?.3:.24)*exp(-t/(howl?.05:.022))),shut=min(1,t/.22),w=floor(min(2*P,RATE*.012)),jaw=min(1,t/.018)*(howl||t<.2?1:exp(-(t-.2)*5.5));
    for(let j=0;j<w&&at+j<n;j++)y[floor(at)+j]+=(x[A+j]*(1-shut)+x[B+j]*shut)*(.5-.5*Math.cos(TAU*j/w))*jaw;
    // Once the note stands it swings in whole samples, so that a howl can go round without a seam.
    at=t>.3?floor(at)+P0:at+P
  }
  // The breath of the real bark on top of it.
  for(let i=0;i<.16*RATE;i++)y[i]+=.2*(x[floor(.07*RATE)+i]||0)*min(1,i/200)*min(1,(.16*RATE-i)/1200);
  dull(y,howl?2600:3600);y.hz=RATE/P0;if(howl){const a=floor(.45*RATE);y.loop=[a/RATE,(a+P0*floor(.35*RATE/P0))/RATE]}
  return level(y,.9)
}
const ROOTS={tine:[58,68,78,88],stab:[62,74],pluck:[57,69,81],plunk:[46],cat:[CAT],dog:[58,68],howl:[58,68]};
const BAKE={
  tine,stab:p=>string(p,1.6),pluck:p=>string(p,1.1),plunk:p=>dull(string(p,2.4),1500),cat:()=>cat(),dog:p=>dog(p),howl:p=>dog(p,true),
  kick:()=>level(fill(.24,t=>sin(TAU*(48*t+4.6*(1-exp(-t*26))))*exp(-t*13)+.25*sin(TAU*190*t)*exp(-t*60)),.95),
  tom:()=>level(fill(.26,t=>sin(TAU*(110*t+3*(1-exp(-t*18))))*exp(-t*11)),.9),
  snare:()=>{const r=dice(3);return level(dull(fill(.2,t=>r()*exp(-t*22)+.7*sin(TAU*196*t)*exp(-t*26)),4200),.8)},
  clap:()=>{const r=dice(5);return level(dull(fill(.2,t=>r()*(exp(-abs(t%.011)*200)*(t<.03?1:0)+exp(-max(0,t-.03)*28)*(t>=.03?.9:0))),3400),.75)},
  hat:()=>{const r=dice(9);let a=0;return level(fill(.06,t=>{const n=r(),y=n-a;a=n;return y*exp(-t*85)}),.5)},
  open:()=>{const r=dice(11);let a=0;return level(fill(.22,t=>{const n=r(),y=n-a;a=n;return y*exp(-t*20)}),.45)},
  bkick:()=>level(fill(.15,t=>{const x=sin(TAU*(62*t+5*(1-exp(-t*30))));return (x+.2*sin(3*Math.asin(x*.98)))*exp(-t*20)}),.9),
  bsnare:()=>{const r=dice(13);let h=0;return level(dull(fill(.13,(t,i)=>{if(i%5===0)h=r();return h*exp(-t*28)}),3600),.7)},
  bhat:()=>{const r=dice(17);let h=0;return level(dull(fill(.045,(t,i)=>{if(i%3===0)h=r();return h*exp(-t*95)}),5200),.4)},
  claw:()=>{const r=dice(19);return level(dull(fill(.05,t=>r()*exp(-t*150)+.8*sin(TAU*900*t)*exp(-t*120)),3200),.6)},
  woof:()=>level(dull(ulaw(woof).slice(floor(.05*RATE),floor(.45*RATE)),3600),.9)
};
// Held notes: overtones of a wave, attack, what is held after the first moment, release, and how loud beside the others.
const WAVE={
  chip:{h:[1,.62,.3,0,.14,.16,.09,0,.05,.05],a:.004,hold:.62,r:.03,g:.42},
  arp:{h:[1,0,.16,0,.05,0,.02],a:.004,hold:.4,r:.02,g:.6},
  tri:{h:[1,.28,.2,.05,.05],a:.004,hold:.85,r:.03,g:.75},
  lead:{h:[1,.42,.26,.13,.08,.05,.025],a:.014,hold:.72,r:.07,g:.46,twin:6},
  pad:{h:[1,.22,.14,.05],a:.09,hold:.95,r:.16,g:.6},
  bass:{h:[1,.55,.26,.1,.05],a:.006,hold:.7,r:.04,g:.72}
};
const TONE={box:9000,chip:5200,party:7600,paws:6500};         // where the style's top is cut off, Hz

export function makeJukebox({context,out,clock=(typeof window==='undefined'?null:window),ahead=2.4}={}){
  let list=[],now=null,bus=null,comp=null,loud=.5,timer=0,home=null;
  const tables={},waves={},live=[],scores={};
  const ctx=()=>{const c=typeof context==='function'?context():context;if(c!==home){home=c;comp=bus=null;live.length=0;for(const k of Object.keys(tables))delete tables[k];for(const k of Object.keys(waves))delete waves[k]}return c&&c.state!=='closed'?c:null};
  const where=c=>(typeof out==='function'?out():out)||c.destination;
  function table(c,name,p){
    const roots=ROOTS[name]||[0];let r=roots[0];for(const x of roots)if(abs(x-p)<abs(r-p))r=x;
    const key=name+r;
    if(!tables[key]){const a=BAKE[name](r),b=c.createBuffer(1,a.length,RATE);b.getChannelData(0).set(a);tables[key]={buffer:b,loop:a.loop,hz:a.hz||hz(r)}}
    return {buffer:tables[key].buffer,loop:tables[key].loop,rate:ROOTS[name]?hz(p)/tables[key].hz:1}
  }
  function wave(c,name){
    if(!waves[name]){const h=WAVE[name].h,re=new Float32Array(h.length+1),im=new Float32Array(h.length+1);h.forEach((v,i)=>{im[i+1]=v});waves[name]=c.createPeriodicWave(re,im)}
    return waves[name]
  }
  function keep(node,env,end){const one={node,env,end};live.push(one);node.onended=()=>{const i=live.indexOf(one);if(i>=0)live.splice(i,1);try{env.disconnect();node.disconnect()}catch(_){}}}
  function note(c,to,n,t,late){
    const w=WAVE[n.i],env=c.createGain(),g=env.gain,d=n.d-late;
    if(w){
      const v=n.v*w.g,end=t+max(d,.05),osc=c.createOscillator();
      g.setValueAtTime(0,t);g.linearRampToValueAtTime(v,t+w.a);g.setTargetAtTime(v*w.hold,t+w.a,.12);g.setTargetAtTime(0,end,w.r/2.5);
      osc.setPeriodicWave(wave(c,n.i));osc.frequency.setValueAtTime(hz(n.p),t);osc.connect(env);env.connect(to);
      // A long note comes alive after a moment; the short ones have no time for it.
      if(n.d>.45&&(n.i==='lead'||n.i==='chip'))for(let x=t+.24;x<end;x+=.085)osc.frequency.setTargetAtTime(hz(n.p)*(1+(round2(x-t)%2?.0042:-.0042)),x,.03);
      osc.start(t);osc.stop(end+w.r*2);keep(osc,env,end+w.r*2);return
    }
    const s=c.createBufferSource(),b=table(c,n.i==='dog'&&n.d>.55?'howl':n.i,n.p),len=b.buffer.duration/b.rate,hit=BAND[n.i].hit,ring=BAND[n.i].ring;
    s.buffer=b.buffer;s.playbackRate.setValueAtTime(b.rate,t);
    let end=t+(hit?len:min(len-late,d+ring));
    g.setValueAtTime(n.v,t);
    if(b.loop&&n.d>len*.75){s.loop=true;s.loopStart=b.loop[0];s.loopEnd=b.loop[1];end=t+d+ring}
    if(!hit&&(s.loop||end<t+len-late)){const r=BAND[n.i].once?.09:.03;g.setTargetAtTime(0,max(t,end-r*3),r)}
    s.connect(env);env.connect(to);s.start(t,s.loop?min(late*b.rate,b.loop[0]):late*b.rate);s.stop(end+.02);keep(s,env,end+.02)
  }
  const round2=x=>floor(x/.085+.5);
  // A song, or a score that is ready: {length,gain,notes}.
  const score=(n,style)=>{const key=n+style;if(!scores[key])scores[key]=list[n].notes?list[n]:arrange(list[n],style);return scores[key]};
  const lengthOf=(n,style)=>score(n,style).length;
  function room(c){
    if(!comp){
      comp=c.createDynamicsCompressor();const set=(k,v)=>{if(comp[k]&&comp[k].setValueAtTime)comp[k].setValueAtTime(v,c.currentTime)};
      set('threshold',-14);set('knee',12);set('ratio',4);set('attack',.004);set('release',.18);
      comp.level=c.createGain();comp.level.gain.setValueAtTime(loud*TOP,c.currentTime);comp.connect(comp.level);comp.level.connect(where(c))
    }
    return comp
  }
  function hush(fade=.25){
    const c=ctx();if(!bus||!c){bus=null;return}
    const old=bus,t=c.currentTime;bus=null;
    old.fade.gain.cancelScheduledValues(t);old.fade.gain.setValueAtTime(1,t);old.fade.gain.linearRampToValueAtTime(0,t+fade);
    for(const x of live.slice()){try{x.node.stop(t+fade+.02)}catch(_){}}
    if(clock)clock.setTimeout(()=>{try{old.fade.disconnect()}catch(_){}},fade*1000+300)
  }
  function begin(c,n,style,at){
    const s=score(n,style),f=c.createBiquadFilter(),fade=c.createGain(),t=c.currentTime+.06;
    f.type='lowpass';f.frequency.setValueAtTime(TONE[style],t);f.Q.setValueAtTime(.3,t);
    fade.gain.setValueAtTime(at>.05?0:1,t);if(at>.05)fade.gain.linearRampToValueAtTime(1,t+.12);
    const g=c.createGain();g.gain.setValueAtTime(s.gain,t);g.connect(f);f.connect(fade);fade.connect(room(c));
    bus={to:g,fade};now={n,style,s,zero:t-at,i:0,from:at};
    pump()
  }
  function pump(){
    const c=ctx();if(!now||!bus)return;
    if(!c)return;
    const t=c.currentTime,s=now.s;
    while(now.i<s.notes.length){
      const n=s.notes[now.i],on=now.zero+n.t;
      if(on>t+ahead)break;
      now.i++;
      if(on>=t-.005)note(c,bus.to,n,max(t,on),0);
      // Joined in the middle, or the page slept: a long note is taken up where it is, a missed stroke is gone.
      else if(!BAND[n.i].hit&&n.d+on-t>.12)note(c,bus.to,n,t+.01,t+.01-on)
    }
    if(t>now.zero+s.length+GAP-.05){const n=(now.n+1)%list.length,style=now.style;bus=null;begin(c,n,style,0);if(api.onsong)api.onsong(n)}
  }
  function start(n,style,at=0){
    const c=ctx();if(!c||!list.length)return false;
    n=((n%list.length)+list.length)%list.length;at=max(0,+at||0);
    for(let k=0;k<400&&at>=lengthOf(n,style)+GAP;k++){at-=lengthOf(n,style)+GAP;n=(n+1)%list.length}
    hush(now?.12:.02);begin(c,n,style,at);
    if(clock){clock.clearInterval(timer);timer=clock.setInterval(pump,220)}
    return true
  }
  const place=()=>{const c=ctx();return now&&c?{song:now.n,style:now.style,at:max(0,c.currentTime-now.zero),length:now.s.length}:null};
  const api={
    onsong:null,pump,start,place,
    songs(l){if(l===list)return;list=l;for(const k of Object.keys(scores))delete scores[k];if(now)api.stop()},
    count:()=>list.length,length:lengthOf,
    // `since`: seconds since song n began on the common clock. An eighth of a second apart nobody hears.
    sync(n,style,since){
      // While the tablet holds its breath (a call, a locked screen) the clock of the sound stands still: later.
      const c=ctx();if(!c||c.state&&c.state!=='running')return false;
      const p=place();if(!p)return start(n,style,since);
      let k=n,at=since;for(let i=0;i<400&&at>=lengthOf(k,style)+GAP;i++){at-=lengthOf(k,style)+GAP;k=(k+1)%list.length}
      if(p.style===style&&p.song===k&&abs(p.at-at)<.14)return true;
      return start(k,style,at)
    },
    next(){return now?start(now.n+1,now.style,0):false},
    style(x){const p=place();return p?start(p.song,x,p.at):false},
    stop(fade=.35){hush(fade);now=null;if(clock)clock.clearInterval(timer);timer=0},
    volume(v){loud=max(0,min(1,v));if(comp&&ctx())comp.level.gain.setTargetAtTime(loud*TOP,home.currentTime,.05)},
    playing:()=>!!now,voices:()=>live.filter(x=>x.end>(home?home.currentTime:0)).length
  };
  return api
}
