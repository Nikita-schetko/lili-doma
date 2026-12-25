import {heroes} from '../../rounds.js';
import {rings,within} from './hoop-flight.js';
import {MINUTE,MORE,spots} from './hoop-aim.js';

// «Пять точек», the «Профи» of basketball: five spots in an arc, a goal from each of them, one minute.
// The ball comes back by itself and his feet find the next spot, so that one finger is enough. The
// clock stands still while the ball dances on the ring. Whoever has three in a row burns, and every
// goal with the burning ball gives a little more time. One at a time: the others see his spots and
// his clock, may shout and may jump into the throw. A part of hoop.js, `c` is what it lends.
const {hypot,floor,min,max}=Math,gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export const SET=1,PLAY=2,WON=3,OVER=4;
const full=(1<<spots[0].length)-1;
export function makeFive(c){
  const {core,my,walk,kit,pro,tickets,emit}=c,all={};let again=0,seen=0;
  const own=()=>{const s=all[c.me()];return s&&s.mine?s:null};
  const running=()=>{const s=own();return !!s&&s.stage<WON};
  // Whose minute it is just now, on every screen: {h,hoop,i,got,left,stage}.
  const runner=()=>{for(const h of heroes)if(all[h])return all[h];return null};
  const say=s=>{s.said=0;c.word(s.stage,s.hoop,s.i,s.got,max(-9,s.left))};
  const shut=()=>!pro.open('hoop')?'Сначала три гола подряд!':'';
  const why=()=>{const r=runner(),q=c.holder();return shut()||(r&&!(r.mine&&r.stage>=WON)||c.away()||walk.over||q&&q!==c.me()&&c.live(q)?'busy':'')};
  const near=a=>gap(a,rings[0])<=gap(a,rings[1])?0:1;
  function start(){
    if(why())return false;
    return tickets.fee('pro',()=>{
      if(why()||!c.able(c.me()))return;
      const h=c.me();all[h]={h,mine:true,hoop:near(c.lead()),i:0,got:0,n:0,shots:0,left:MINUTE,used:0,stage:SET,t:0,said:0,tug:0,last:99,eye:{}};again=0;my.row=0;
      c.fresh();if(c.holder()!==h)c.take(h,'pro');core.hot=false;emit('five',{phase:'set',who:h,x:c.lead().x,z:c.lead().z});say(all[h])
    })
  }
  function stop(){const s=own();if(!s)return;delete all[s.h];s.stage=0;say(s)}
  function finish(won){
    const s=own();s.stage=won?WON:OVER;s.t=0;s.n=count();
    const time=Math.round(s.used*10)/10,was=pro.best('hoop'),best=won&&pro.record('hoop',time,true);again=9;
    emit('five',{phase:'end',who:s.h,won,n:s.n,time,best,first:was===null,x:c.lead().x,z:c.lead().z});if(won)emit('medal',{id:'hoop-pro'});
    c.cheer(won);say(s)
  }
  function goal(hot){
    const s=own();if(!s||s.stage!==PLAY)return;
    const p=spots[s.hoop][s.i];s.got|=1<<s.i;
    if(hot){s.left=min(MINUTE,s.left+MORE);emit('five',{phase:'more',x:p.x,z:p.z})}
    if(s.got===full)return finish(true);
    do s.i=(s.i+1)%spots[0].length;while(s.got>>s.i&1);
    s.eye={};emit('five',{phase:'spot',i:s.i,x:p.x,z:p.z});say(s)
  }
  function tick(dt,push){
    for(const h of heroes){
      const s=all[h];if(!s)continue;
      if(s.mine){if(h!==c.me()){delete all[h];s.stage=0;say(s)}continue}
      s.heard+=dt;s.t+=dt;if(s.stage===PLAY)s.left=max(0,s.left-dt);if(!c.live(h)||s.heard>6)delete all[h]
    }
    if(again>0&&((again-=dt)<0||push>.5&&again<7.5))again=0;
    const s=own();if(!s)return;
    const a=c.lead(),me=s.h;s.t+=dt;if((s.said+=dt)>1.3)say(s);
    if(c.away()||walk.over||a.perch||!within(a,2.5)||!c.there(me))return stop();
    if(s.stage>=WON){if(s.t>3.4)stop();return}
    const shot=core.where==='air'&&core.kind==='shot'&&core.by===me,up=shot&&!core.done,dance=up&&core.t>core.path.ring[0]&&core.t<core.path.ring[1];
    if(s.stage===SET&&my.charge){s.stage=PLAY;emit('five',{phase:'go',x:a.x,z:a.z});say(s)}
    if(s.stage===PLAY&&!dance){s.left-=dt;s.used+=dt;const n=Math.ceil(s.left);if(n!==s.last&&n<=10&&n>0)emit('five',{phase:'tick',n,x:a.x,z:a.z});s.last=n}
    // What is in the air still counts, and whoever aims may finish it.
    if(s.left<=0&&!up&&!(my.charge&&s.left>-1.5)){c.quit();return finish(false)}
    // The stick for a good second: enough of it.
    s.tug=push>.35&&!my.charge?s.tug+dt:0;if(s.tug>1.3){emit('five',{phase:'off',who:me});return stop()}
    const p=spots[s.hoop][s.i];
    if(c.holder()!==me&&!up){
      // Out of the net and back into his hands, as if the ring threw it over.
      const q=core.path,due=shot?core.t>(q.goal>=0?q.goal+.34:q.main+(core.shot.out===8?1.1:.5)):core.where==='air'&&core.kind==='pass'&&core.to===me?core.t>q.arrive+.65:core.t>.8;
      if(due)c.back(p)
    }
    if(!my.charge&&!a.air&&my.after<=0){if(gap(a,p)>.17)kit.go(a,p,3,dt,.1);else{kit.rest(a,dt);kit.face(a,rings[s.hoop],dt,12)}}
    // A finger that is on the button before he has got there.
    if(walk.hold&&walk.hold.on&&!my.charge&&ready())c.begin()
  }
  const ready=()=>{const s=own();return !!s&&s.stage<WON&&c.holder()===s.h&&gap(c.lead(),spots[s.hoop][s.i])<.4};
  function hear(h,stage,hoop,i,got,left){
    if(!stage){delete all[h];return}
    if(!(stage<=OVER)||!spots[hoop]||!spots[hoop][i])return;
    const was=all[h];if(was&&was.mine)return;all[h]={h,hoop,i,got:got&31,left,stage,heard:0,t:was&&was.stage===stage?was.t:0}
  }
  const count=()=>{const s=own();let n=0;for(let b=s?s.got:0;b;b>>=1)n+=b&1;return n};
  return {start,stop,goal,tick,hear,count,running,runner,own,ready,why,shut,again:()=>again>0&&again<8.4&&(!runner()||!!own())&&!running(),
    place:a=>spots[near(a)][0],release(){again=0;stop()}}
}
