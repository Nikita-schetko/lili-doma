// Whoever comes by behind the windows: a neighbour with his dog on the path, a bird, a pigeon
// on the sill when a cat sits near, and the friends who are really out in the yard right now.
// No page and no pictures in here, a Node test runs it. Places of the yard, see street-frame.js;
// `flat` ones are places of the flat.
//   slots: 0 the path at the playground, 1–3 friends, 4 the walk below and the air, 5 the sill,
//   6 the path along the house across
import {anchor,leanOf} from './street-frame.js';
const slots=7,stride=4.4,family=['girl','dog','cat','red'];
// Where friends stand. First on the edge of the lawn before the motley fence, right of the arbour,
// then nearer, for a lens close to the sill. The small ones are drawn a little larger: from the
// 4th floor one must know who it is.
export const lawn=[[-50.2,-15],[-50.1,-13],[-50.2,-16.6],[-46.2,-10.6],[-45.6,-13.8],[-45.4,-17.4]];
export const sizes={girl:1.6,dog:2.05,cat:2.05,red:2.05};
// The windows of the flat: up to which x, the glass, its clear part, and the pots that hide something.
const windows=[{to:2.1,z:-5.39,x0:-.4,x1:1.6,low:.84,pots:[.92]},{to:6.35,z:-6.74,x0:2.8,x1:6.05,low:.3,pots:[4.85]},{to:99,z:-5.39,x0:7.15,x1:9.15,low:.84,pots:[7.5,8.7]}];
// Does the lens see this place of the yard, past the frame, the pots and the hero himself?
export function sees(spot,eye,hero){
  const x=anchor.flat+anchor.yard-eye.z,y=eye.y-anchor.high,z=eye.x-anchor.x+anchor.z,w=windows.find(w=>x<w.to),d=z-w.z,far=eye.x-spot[0];
  if(d<.3)return false;
  const at=x+(eye.z-spot[1])*d/far,foot=y+leanOf({x,y,z})*d-eye.y*d/far,own=hero&&z-hero.z>.3?x+(hero.x-x)*d/(z-hero.z):99;
  return at>w.x0&&at<w.x1&&foot>w.low&&foot<2&&Math.abs(at-own)>.32&&w.pots.every(p=>Math.abs(at-p)>.21)
}
// Near the glass one looks down on the near paths, from the middle of a room only to the far one.
export const ways=[{slot:0,x:-51.6,from:-21,to:-5.9,size:1.3},{slot:4,x:-26.6,from:-21,to:7,size:1.05},{slot:6,x:-65.3,from:-29,to:-4,size:1.4}];
const soft=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)},mix=(a,b,k)=>a+(b-a)*k,way=5;

export function makeStreetLife({sills=[],reduced=false,random=Math.random}={}){
  const list=[];for(let i=0;i<slots;i++)list.push({on:0,x:0,y:0,z:0,size:1,cell:'',turned:false,flat:false});
  const out={},cats=[],crowd=[],byDepth=(a,b)=>a.x-b.x;
  let time=0,guest=null,wait=9+random()*6,fed=14,asked=9,called=false,sung=9;
  const empty=()=>{for(const q of list)q.on=0};

  // ---- One small thing at a time
  function invite(eye){
    const sill=!reduced&&fed<=0&&sills.find(w=>cats.some(c=>Math.abs(c.x-w.x)<1.7&&c.z-w.z<2.1&&c.z>w.z));
    if(sill){guest={kind:'sill',t:0,sill,side:random()<.5?-1:1,stay:5.5+random()*3,gone:0};return}
    if(wait>0)return;
    if(!reduced&&random()<.36){guest={kind:'fly',t:0,side:random()<.5?-1:1,z:eye.z,y:4.6+random()*1.6,x:-33-random()*9};return}
    guest={kind:'walk',t:0,way:ways[eye.x<-17.2&&random()<.75?1:eye.x>-15?2:0],back:random()<.5}
  }
  function leave(){guest=null;wait=16+random()*18}
  function step(dt){
    const g=guest;g.t+=dt;
    if(g.kind==='walk'){
      const w=g.way,q=list[w.slot],l=Math.abs(w.to-w.from),d=g.t*.78;
      if(d>=l){leave();return}
      q.on=soft(d/1.4)*soft((l-d)/1.4);q.x=w.x;q.z=g.back?w.to-d*Math.sign(w.to-w.from):w.from+d*Math.sign(w.to-w.from);q.y=0;q.size=w.size;
      // On the picture they go to the right, and to the right is −z.
      q.turned=!g.back;q.cell='pair'+Math.floor(g.t*stride)%4;return
    }
    if(g.kind==='fly'){
      const q=list[4],k=g.t/6.4;if(k>=1){leave();return}
      const glide=g.t%2.6>1.9;
      q.on=soft(k*9)*soft((1-k)*9);q.x=g.x;q.z=g.z+g.side*mix(-21,21,k);q.y=g.y+1.3*Math.sin(k*3.1)+.12*Math.sin(g.t*3);q.size=1.7;q.turned=g.side>0;q.cell='fly'+(glide?0:Math.floor(g.t*11)%2);return
    }
    // The pigeon: down in a curve, a look round, a peck, and away.
    const q=list[5],w=g.sill,x=w.x+g.side*.42,z=w.z-.15;q.flat=true;q.size=.92;
    const come=soft(g.t/1.15),stays=g.t-1.15;
    if(!g.gone&&(stays>g.stay||stays>.3&&sung<.2))g.gone=g.t;
    if(g.gone){
      const k=(g.t-g.gone)/1.05;if(k>=1){fed=24+random()*20;leave();return}
      const e=k*k;q.on=1-soft((k-.72)*4);q.x=x+g.side*2.7*e;q.y=.862+1.5*k*(1-.35*k);q.z=z-1.5*k;q.turned=g.side<0;q.cell='fly'+Math.floor(g.t*17)%2;return
    }
    q.on=soft(g.t*4);q.x=x+g.side*2.4*(1-come);q.z=z-1.3*(1-come);q.y=.862+1.05*Math.pow(1-come,1.3)-.05*Math.sin(Math.PI*come);
    if(stays<0){q.turned=g.side>0;q.cell='fly'+Math.floor(g.t*15)%2;return}
    const beat=stays%2.9,hop=beat>1.5&&beat<1.66?Math.sin((beat-1.5)/.16*Math.PI):0;
    q.cell='bird'+(beat>1.6&&beat<2.5?1:0);q.turned=Math.floor(stays/2.9)%2===1;q.y+=.024*hop;q.x-=g.side*.05*Math.floor((stays+1.4)/2.9)
  }

  // ---- Friends
  const taken=(spot,me)=>family.some(h=>out[h]&&out[h]!==me&&out[h].k&&out[h].spot===spot);
  // A free place that the lens sees. The one he has is good enough if it is seen.
  function place(f,eye,hero){
    if(f.spot&&sees(f.spot,eye,hero))return;
    const free=lawn.filter(q=>!taken(q,f)),good=free.find(q=>sees(q,eye,hero));
    if(good||!f.spot)f.spot=good||free[0]
  }
  function greet(dt,here,eye,hero){
    crowd.length=0;
    for(const h of family){
      const f=out[h]||(out[h]={h,k:0,next:3+random()*5,wave:0,due:0,spot:null,x:0,z:0}),is=here.indexOf(h)>=0;
      if(is&&!f.k){f.spot=null;place(f,eye,hero);f.x=f.spot[0];f.z=f.spot[1]}
      f.k=Math.max(0,Math.min(1,f.k+(is?dt:-dt)/.6));
      if(!f.k||crowd.length>2)continue;
      f.next-=dt;f.wave=Math.max(0,f.wave-dt);
      // Called: over to where one can see him, and he waves.
      if(f.due>0&&(f.due-=dt)<=0){place(f,eye,hero);f.wave=2.5+Math.hypot(f.spot[0]-f.x,f.spot[1]-f.z)/way;f.next=6+random()*6}
      if(f.next<=0){place(f,eye,hero);f.wave=1.7;f.next=8+random()*8}
      const x=f.spot[0]-f.x,z=f.spot[1]-f.z,l=Math.hypot(x,z),k=l>1e-3?Math.min(1,way*dt/l):0;f.x+=x*k;f.z+=z*k;f.run=k>0&&k<1;
      crowd.push(f)
    }
    // The farthest one is drawn first.
    crowd.sort(byDepth).forEach((f,i)=>{
      const q=list[i+1],h=f.h,w=f.wave>0,beat=Math.floor(time*(h==='girl'?6:4.5))%2;
      q.on=soft(f.k);q.x=f.x;q.z=f.z;q.size=sizes[h];q.turned=false;q.flat=false;
      q.cell=h+(h==='girl'?w?1+beat:0:w?beat:0);
      // For joy the four-legged ones hop a little, and everybody hops on the run.
      q.y=f.run?.42*Math.abs(Math.sin(time*9)):w&&h!=='girl'?.16*Math.abs(Math.sin(time*7+f.x)):w?.05*Math.abs(Math.sin(time*7)):0
    })
  }

  // `s` is the state of the game, `eye` the lens in the yard.
  const here=[];
  function update(dt,s,eye){
    time+=dt;empty();
    if(!(dt>0)||s.mode==='menu'){wait=Math.max(wait,4);return list}
    const house=s.house;cats.length=0;
    if(house){for(const h of ['cat','red'])if(house.here(h))cats.push(house.body(h))}
    else if(s.mode==='chase'||s.mode==='watch'){const c=s.mode==='chase'&&s.role==='cat'?s.p:s.other;if(c)cats.push(c)}
    // Who is out is known from the messages of the yard anyway, see crew.js.
    if((asked+=dt)>.5){asked=0;here.length=0;if(house)for(const q of house.crew.view())if(q.inside)here.push(q.hero)}
    const voice=s.bark>.25||!!house&&house.hero==='girl'&&house.body('girl').wave>.2;
    sung=voice&&!called?0:sung+dt;
    // Called from near a window: they wave back.
    if(voice&&!called&&s.p.z<-3)here.forEach((h,i)=>{if(out[h])out[h].due=.45+.25*i});
    called=voice;greet(dt,here,eye,s.p);
    wait-=dt;fed-=dt;if(!guest)invite(eye);if(guest)step(dt);
    return list
  }
  return {update,list,guest:()=>guest&&guest.kind,call(kind,more){guest=Object.assign({kind,t:0,side:1,stay:6,gone:0,way:ways[0],z:-10,y:5.4,x:-36,sill:sills[0]},more)}}
}
