// What the friends led by the game think in «Прятки дома», see hide.js, and the clockwork chick when it is the
// one who seeks. They only say where to go and what to do, the rules are over there. A friend shall be found by
// a child of six, and a child in a nook shall have time to giggle: they look in the wrong places first.
import {all,gap,ease,turn,sin,cos,atan2,min,max,abs,PI} from './inplace.js';
const recent={};   // the last nooks of each hero: not the same one again and again
export function makeHideBots({w,nav,random,g,N,kit,body,st,hidden,seeks,hiders,live,mine,catches,holder,nookAt,spied,nearest,place,round,count,ask,hint}){
  let minds={};
  const mind=h=>minds[h]||(minds[h]={wait:.25+random()*.8,t:0});
  const length=(a,way)=>{let n=0,p=a;for(const q of way){n+=gap(p,q);p=q}return n};
  const go=(h,b,p,v,dt,near)=>h==='toy'?b.go(p,v,dt,near):kit.go(b,p,v,dt,near),rest=(h,b,dt)=>h==='toy'?b.rest(dt):kit.rest(b,dt);
  const face=(b,a,dt,k=7)=>{b.heading+=turn(b.heading,a)*ease(dt,k)};
  // A free nook for him that he reaches in `time` seconds, rather not the one of the last time, nor that at
  // which the seeker sits. {n,slot,p}
  function pick(h,b,time){
    if(!N)return null;const s=body(g.seeker),old=recent[h]||[];
    const list=[];N.list.forEach((q,n)=>{
      if(!N.who(n,h))return;const slot=N.free(n,h);if(slot<0||all.some(o=>o!==h&&minds[o]&&minds[o].nook&&minds[o].nook.n===n))return;
      const p=q.spots[slot];list.push({n,slot,p,k:random()*3-(old.indexOf(n)>=0?2.6:0)-(s&&gap(s,p)<1.6?2:0)-abs(gap(b,p)-4)*.16-(holder(n)?1.5:0)})
    });
    list.sort((p,q)=>q.k-p.k);
    for(const q of list){const way=nav.path(b,[q.p]);if(way.length&&length(b,way)/2.1<time)return q}
    return list.sort((p,q)=>gap(p.p,b)-gap(q.p,b))[0]||null
  }
  function hides(h,b,dt){
    const m=mind(h),r=round(),s=body(g.seeker);m.t+=dt;
    if(m.wait>0){m.wait-=dt;rest(h,b,dt);if(s)face(b,atan2(b.x-s.x,b.z-s.z),dt);return}
    if(m.stay>0){m.stay-=dt;rest(h,b,dt);return}
    if(!m.nook){m.nook=pick(h,b,g.phase==='hide'?max(2.5,r.left-1.5):6);m.way=0;if(!m.nook){rest(h,b,dt);return}}
    const q=m.nook,p=q.p;m.way+=dt;
    if(N.free(q.n,h)!==q.slot){m.nook=null;m.wait=.35;return}
    // A look back on the way, and hurry on.
    const v=g.phase==='hide'&&r.left<6?2.5:2.2;
    if(go(h,b,p,v,dt,.07)||gap(b,p)<.09){
      if(gap(b,p)<.2){N.enter(h,q.n,q.slot);(recent[h]||(recent[h]=[])).push(q.n);if(recent[h].length>4)recent[h].shift();m.nook=null;m.itch=2+random()*2}
      else{m.nook=null;m.wait=.4}
    }else if(m.way>15){m.nook=null}
  }
  // In his nook he cannot keep still: a rustle now and then, more of them the longer it takes.
  function fidget(h,dt){
    const m=mind(h);if(!N||!N.inside(h))return;
    m.itch=(m.itch===undefined?3:m.itch)-dt;if(m.itch<0){m.itch=max(1.6,4.2-g.time*.02)+random()*2;N.stir(h,random()<.5?-1:1)}
  }
  function counts(h,b,dt){
    const m=mind(h);if(!g.count&&!m.began){m.began=true;m.count=1.1}
    m.count-=dt;if(m.count<=0&&g.count<10){m.count=.8+random()*.35;count(h)}
  }
  // The order in which he looks: from near to far, with a good deal of chance in it.
  function tour(b){const out=[];if(N)N.list.forEach((q,n)=>out.push({n,k:gap(b,nookAt(n))+random()*5}));return out.sort((p,q)=>p.k-q.k).map(q=>q.n)}
  // Where he stops before it, for a look in vain.
  function stops(n){const p=N.list[n].spots[0];return nav.valid(p.x,p.z,.255)?{x:p.x,z:p.z,h:p.h}:null}
  function seeks_(h,b,dt){
    const m=mind(h),toy=h==='toy';m.t+=dt;
    if(!m.tour){m.tour=tour(b);m.next=13+random()*13;m.wait=toy?.6:1.1;m.stop=null}
    if(h!==g.seeker){helps(h,b,m,dt);return}
    // Somebody runs about: after him.
    const v=toy?'':spied(h,4.2,.9);
    if(v){m.stop=null;m.seen=(m.seen||0)+dt;if(m.seen>.35){const c=body(v);if(gap(b,c)<1){catches(v,h,true);return}go(h,b,c,2,dt,.5);return}}else m.seen=0;
    if(m.wait>0){
      m.wait-=dt;rest(h,b,dt);const q=m.stop;
      if(q)face(b,q.h+(q.v||toy?0:.5*sin(m.t*5)),dt,9);
      if(m.wait<=0&&q){
        // There he is! Or nobody, and on he goes.
        m.stop=null;if(q.v&&hidden(q.v)&&holder(q.n)===q.v){m.next=m.t+9+random()*9;if(toy){const c=q.v;N.leave(c);catches(c,h)}else{ask(h,true);m.pull={v:q.v,t:0}}}
      }
      return
    }
    if(m.pull){
      // Beside what sticks out, and then the tug of nooks.js.
      const e=m.pull;e.t+=dt;const p=hidden(e.v)&&N.beside(e.v,h);if(!p||e.t>6){m.pull=null;return}
      if(go(h,b,p,1.7,dt,.08)||gap(b,p)<.12){if(gap(b,p)<.45&&N.pull(h,e.v))m.pull=null;else if(e.t>4)m.pull=null}
      return
    }
    if(!m.stop){
      let late=m.t>m.next,n=-1,v='';const near=nearest(b).h;
      // A child who has kept every giggle in has a little more time.
      if(late&&near&&near!=='toy'&&live(near)&&!st(near).kuku&&!m.kind){m.kind=true;m.next=m.t+9;late=false}
      if(late&&near&&N&&N.inside(near)){n=N.act(near).n;v=near}
      else if(late&&near&&near!=='toy'){const c=place(near);if(c){m.stop={x:c.x,z:c.z,h:0,open:true};m.way=0}return}
      else while(m.tour.length&&n<0){const k=m.tour.shift();if(!holder(k)&&stops(k))n=k}
      if(n<0){m.tour=tour(b);if(!m.tour.length||!N){rest(h,b,dt);m.next=0}return}
      const p=stops(n);if(!p)return;m.stop=Object.assign({n,v},p);m.way=0
    }
    const q=m.stop;m.way+=dt;
    if(go(h,b,q,toy?1.75:1.65,dt,.1)||m.way>14){
      if(q.open){m.stop=null;return}
      // Somebody has crept in there meanwhile, right under his nose: not yet!
      m.wait=q.v?1.25:1.05;if(!q.v)ask(h,false);else if(toy)ask(h,true)
    }
  }
  // Somebody runs about loudly, or cannot keep from giggling: over there!
  function hears(h,p){const m=mind(h);if(m.pull||m.stop&&m.stop.v||m.wait>.4)return;m.stop={x:p.x,z:p.z,h:0,open:true};m.way=0;m.wait=0}
  // Found ones help: he stands near somebody who is still hidden, looks there, and now and then he calls.
  function helps(h,b,m,dt){
    if(m.idle===undefined){m.idle=1.5;m.call=7+random()*4}
    m.idle-=dt;const q=nearest(b);if(!q.h){rest(h,b,dt);return}
    const c=place(q.h);
    if(m.idle<=0){
      m.idle=6+random()*4;const e=N&&N.act(q.h),l=e&&N.list[e.n].look,near=(l||[]).slice().reverse().find(([x,z])=>nav.valid(x,z,.26)&&!all.some(o=>o!==h&&body(o)&&gap(body(o),{x,z})<.5));
      m.goal=g.time-g.at>14&&near?{x:near[0],z:near[1]}:null
    }
    if(m.goal){if(go(h,b,m.goal,1.7,dt,.12))m.goal=null;return}
    rest(h,b,dt);face(b,atan2(c.x-b.x,c.z-b.z)+.25*sin(m.t*1.3),dt,4);
    m.call-=dt;if(m.call<0){m.call=7+random()*5;if(gap(b,c)<4)hint(h)}
  }
  return {pick,hides(h,b,dt){if(N&&N.inside(h))fidget(h,dt);else hides(h,b,dt)},fidget,counts,seeks:seeks_,hears,forget(h){delete minds[h]},reset(){minds={}}}
}
