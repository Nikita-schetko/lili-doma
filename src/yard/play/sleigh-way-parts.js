import * as T from 'three';
import {sculpt} from '../items.js';
import {floorY} from '../layout.js';
import {heightAt} from '../terrain.js';
import {makeBatch,pack,globe,carrot,stick,coal,bucket,rgb,spring,smooth,clamp,mix} from './snow-things.js';
import {marks,golds,men,ahead,paws,count,way} from './sleigh-lap.js';

// What stands along the way of the sledge, see sleigh-lap.js: the gates with their flags, little
// snowmen, the medals of «Профи», the board at the road, the snowballs. All of it is one mesh that is
// stamped anew in every frame, and nothing at all when nobody drives. The row of flags and paws at the
// top of the page is here as well.
const {PI,sin,cos,abs,min,max,hypot,exp}=Math,tau=PI*2,V2=(x,y)=>new T.Vector2(x,y);
const flat=(pts,deep)=>{const g=new T.ExtrudeGeometry(new T.Shape(pts),{depth:deep,bevelEnabled:false,curveSegments:4}).translate(0,0,-deep/2),n=[];for(let i=0;i<g.attributes.position.count;i++)n.push(i);g.setIndex(n);return g};

function pole(){
  const m=sculpt();m.add(new T.CylinderGeometry(.034,.042,2.05,7,10,true).translate(0,1.0,0),0xffffff,(p,n,c)=>{if(sin(p.y*16+Math.atan2(p.z,p.x))>0)c.set(0xf0483e)},.12);
  m.add(new T.SphereGeometry(.075,8,6).translate(0,2.06,0),0xffc93c,null,.2);return pack(m)
}
// Nine little flags on a string, for a gate two metres wide.
function bunting(){
  const m=sculpt(),W=2.16,y=u=>1.98-.20*4*u*(1-u),dyes=[0xf0483e,0xffc93c,0x2fb7c4,0x7cc95a,0xff8fb4];
  for(let i=0;i<9;i++){const u=(i+.5)/9,x=(u-.5)*W,h=y(u),g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([x-.10,h,0,x+.10,h,0,x,h-.22,.02,x-.10,h,0,x+.10,h,0,x,h-.22,.02],3));g.setAttribute('normal',new T.Float32BufferAttribute([0,.3,1,0,.3,1,0,.3,1,0,.3,-1,0,.3,-1,0,.3,-1],3));g.setIndex([0,2,1,3,4,5]);m.add(g,dyes[i%5],null,0)}
  for(let i=0;i<6;i++){const a=i/6,b=(i+1)/6,x0=(a-.5)*W,x1=(b-.5)*W,l=hypot(x1-x0,y(b)-y(a));m.add(new T.BoxGeometry(l,.016,.016).rotateZ(Math.atan2(y(b)-y(a),x1-x0)).translate((x0+x1)/2,(y(a)+y(b))/2,0),0xfff3dc,null,0)}
  return pack(m)
}
function star(r,deep,dye){const pts=[];for(let i=0;i<10;i++){const a=i/10*tau+PI/2,q=i%2?r*.46:r;pts.push(V2(cos(a)*q,sin(a)*q))}const m=sculpt();m.add(flat(pts,deep),dye,null,.12);return pack(m)}
function medal(){
  const m=sculpt();m.add(new T.CylinderGeometry(.21,.21,.05,18).rotateX(PI/2),0xffc62e,(p,n,c)=>{if(abs(n.z)>.5&&hypot(p.x,p.y)>.165)c.set(0xf09a1f)},.1);
  const pts=[];for(let i=0;i<10;i++){const a=i/10*tau+PI/2,q=i%2?.055:.12;pts.push(V2(cos(a)*q,sin(a)*q))}m.add(flat(pts,.075),0xfff6d8,null,0);
  for(const s of [-1,1])m.add(new T.BoxGeometry(.07,.19,.02).rotateZ(s*.42).translate(s*.055,.27,0),s>0?0xef5148:0x3f86c4,null,.1);return pack(m)
}
// A flat arrow on the snow: this way!
function arrow(){const m=sculpt();m.add(flat([V2(0,.34),V2(.34,-.02),V2(.34,-.24),V2(0,.10),V2(-.34,-.24),V2(-.34,-.02)],.03).rotateX(PI/2),0xffffff,null,0);return pack(m)}
// The board: a red ring, a car in it and a bar across. One understands it without reading.
function board(){
  const m=sculpt(),wood=0xc98645;m.add(new T.CylinderGeometry(.035,.04,1.1,7).translate(0,.5,0),wood,null,.2);
  const at=(g,y=1.22,z=0)=>g.translate(0,y,z);
  m.add(at(new T.CylinderGeometry(.42,.42,.04,26).rotateX(PI/2)),0xfffdf4,null,0);
  for(const s of [0,PI]){
    m.add(new T.TorusGeometry(.385,.045,6,28).translate(0,0,.02).rotateY(s).translate(0,1.22,0),0xe8382f,null,0);
    const car=(w,h,x,y,c,d=.03)=>m.add(new T.BoxGeometry(w,h,d).translate(x,y,.035).rotateY(s).translate(0,1.22,0),c,null,0);
    car(.44,.12,0,-.04,0x3f86c4);car(.25,.11,-.01,.07,0x3f86c4);car(.095,.07,-.065,.07,0xd9f1ff,.04);car(.095,.07,.055,.07,0xd9f1ff,.04);
    for(const x of [-.13,.13])m.add(new T.CylinderGeometry(.052,.052,.045,12).rotateX(PI/2).translate(x,-.11,.04).rotateY(s).translate(0,1.22,0),0x2d3340,null,0);
    m.add(new T.BoxGeometry(.72,.075,.03).rotateZ(-.78).translate(0,0,.06).rotateY(s).translate(0,1.22,0),0xe8382f,null,0)
  }
  return pack(m)
}
const css=`#sleigh-line{position:absolute;left:50%;top:82px;top:calc(env(safe-area-inset-top,0px) + 82px);-webkit-transform:translateX(-50%);transform:translateX(-50%);pointer-events:none;background:#fff5dcee;border:3px solid #a4603d;border-radius:18px;padding:3px 8px;text-align:center;white-space:nowrap}
#sleigh-line[hidden]{display:none}#sleigh-line p{margin:0;line-height:0}#sleigh-line svg{display:inline-block;width:26px;height:26px;margin:1px;opacity:.24;-webkit-transition:opacity .3s;transition:opacity .3s}#sleigh-line svg.on{opacity:1}#sleigh-line svg.now{opacity:.7;-webkit-animation:sleighNow .7s ease-in-out infinite;animation:sleighNow .7s ease-in-out infinite}
@-webkit-keyframes sleighNow{50%{-webkit-transform:scale(1.28)}}@keyframes sleighNow{50%{transform:scale(1.28)}}
@media(max-width:560px){#sleigh-line{top:100px;padding:1px 6px}#sleigh-line svg{width:20px;height:20px;margin:0}}@media(max-height:460px){#sleigh-line{top:58px}}`;
const row=(n,id)=>{let s='<p>';for(let i=0;i<n;i++)s+=`<svg viewBox="0 0 64 64"><use href="#${id}" xlink:href="#${id}"/></svg>`;return s+'</p>'};

export function wayParts(){
  const batch=makeBatch('SleighWay',6500,9000,2),ball=globe(9,7),snow=globe(5,4,0),nose=carrot(),arm=stick(),eye=coal(),hat=bucket(8),post=pole(),flags=bunting(),big=star(.30,.07,0xffc62e),coin=medal(),chevron=arrow(),sign=board();
  const root=batch.mesh,red=rgb(0xf0483e),blue=rgb(0x3f86c4),yellow=rgb(0xffc62e),white=rgb(0xffffff),pale=rgb(0xdfeaf4),green=rgb(0x7fd06a),spot={x:0,z:0};
  let line=null,key='',shown=false;
  const low=(x,z)=>heightAt(x,z)+floorY;
  // One of the little snowmen. `t`: how long ago he was knocked over; his pieces hop away and lie there.
  function man(m,i,t,time,grow){
    const s=m.s*grow,h=low(m.x,m.z),turn=i*1.9+.3,c=cos(turn),n=sin(turn),stands=t>26,k=stands?spring((t-26)*1.1):1;if(s*k<.03)return;
    if(!stands&&t>9)return;
    const fly=min(t,1.1),at=(p,x,y,z,vx,vy,vz,ry,rx,rz,sx,sy,sz,tone)=>{
      let X=x,Y=y,Z=z,a=rx,b=rz;if(!stands){X+=vx*fly;Z+=vz*fly;Y=max(.05*s,y+vy*t-4.6*t*t);a+=vx*fly*3;b+=vz*fly*3}
      const fade=stands?1:clamp((9-t)/1.5);batch.stamp(p,batch.place(m.x+c*X+n*Z,h+Y,m.z-n*X+c*Z,turn+ry,a,b,sx,sy,sz),tone||white,fade)
    };
    const r=.25*s*k,q=.18*s*k,sway=stands?.03*sin(time*1.6+i):0,y1=r*1.75+q*.62;
    at(ball,0,r*.86,0,.5,.8,-.3,0,0,0,r,r*.92,r);at(ball,sway,y1,0,-.9,2.2,.5,0,0,sway,q,q,q);
    at(nose,sway,y1,q*.92,.6,2.8,1.3,0,0,0,.62*s*k,.62*s*k,.62*s*k);for(const e of [-1,1])at(eye,sway+e*q*.36,y1+q*.30,q*.88,e*.9,2.4,.9,0,0,0,.030*s*k,.034*s*k,.018*s*k);
    for(const e of [-1,1])at(arm,e*r*.85,r*1.15,0,e*1.3,1.9,.2,0,0,-e*1.0+sway*3,.62*s*k,.62*s*k,.62*s*k);
    at(hat,sway,y1+q*.78,0,.8,3.6,-.9,0,-.12,.14,.92*s*k,.92*s*k,.92*s*k,i%3===0?red:i%3===1?blue:yellow)
  }
  function gate(m,next,time,grow){
    const h=low(m.x,m.z),c=cos(m.h),n=sin(m.h),k=smooth(grow);if(k<.02)return;
    for(const s of [-1,1]){const x=m.x+c*s*1.08,z=m.z-n*s*1.08;batch.stamp(post,batch.place(x,low(x,z)-(1-k)*2.2,z,m.h,0,0,1),white)}
    batch.stamp(flags,batch.place(m.x,h-(1-k)*2.2+.015*sin(time*2.3+m.k),m.z,m.h,.05*sin(time*1.7+m.k),0,1),next?white:pale);
    if(next)batch.stamp(big,batch.place(m.x,h+2.42+.09*sin(time*3.4)-(1-k)*2.5,m.z,m.h+.55*sin(time*1.9),0,0,1),white,1,.2)
  }
  function hud(run,mine){
    const l=run.lap,on=mine&&run.on&&run.go;if(on!==shown){shown=on;if(on&&!line){
      if(!document.getElementById('sleigh-style'))document.head.appendChild(Object.assign(document.createElement('style'),{id:'sleigh-style',textContent:css}));
      line=document.createElement('div');line.id='sleigh-line';const at=document.getElementById('hud');if(at)at.appendChild(line)}
      if(line)line.hidden=!on;key=''}
    if(!on||!line)return;const left=paws(l),want=[l.pro,l.n,l.got,left].join();if(want===key)return;const pro=key.split(',')[0]!==String(l.pro);key=want;
    if(pro)line.innerHTML=l.pro?row(8,'sleigh-medal-icon')+row(8,'paw'):row(8,'sleigh-flag-icon');
    const rows=line.querySelectorAll('p'),mark=(p,f)=>Array.from(p.children).forEach((e,i)=>e.setAttribute('class',f(i)));
    if(l.pro){mark(rows[0],i=>i<count(l.got)?'on':'');mark(rows[1],i=>i<left-1?'on':i===left-1?'now':'')}else mark(rows[0],i=>i<l.n?'on':i===l.n?'now':'')
  }
  return {root,
    update(dt,time,game,walk,eye3){
      const run=game.run,grow=run.grow,g=run.balls,l=run.lap;hud(run,!!game.my.on);batch.begin();
      if(grow>.01&&g){
        const far=q=>hypot(q.x-eye3.x,q.z-eye3.z),n=l.n%marks.length;
        men.forEach((m,i)=>{if(far(m)<24)man(m,i,g.time-g.men[i],time,smooth(grow*1.5-i*.05))});
        for(const k of [n,(n+1)%marks.length])if(far(marks[k])<48)gate(marks[k],k===n,time,grow);
        if(l.pro)golds.forEach((q,i)=>{if(!(l.got>>i&1)&&far(q)<34)batch.stamp(coin,batch.place(q.x,low(q.x,q.z)+.72+.06*sin(time*3+i),q.z,time*2.4+i,0,0,1.25*smooth(grow)),white,1,.35)});
        // Which way? Three arrows run on before Lili's nose.
        if(game.my.on&&run.go&&!run.tip&&game.guide){
          const d=walk.dog,w=Math.max(0,near(d,n));for(let i=0;i<3;i++){const u=(time*1.1+i/3)%1,a=2.3+u*3.6;ahead(d,w,a,spot);const x=spot.x,z=spot.z;ahead(d,w,a+.4,spot);const e=.030,sx=(heightAt(x+.3,z)-heightAt(x-.3,z))/.6,sz=(heightAt(x,z+.3)-heightAt(x,z-.3))/.6,h=Math.atan2(spot.x-x,spot.z-z);batch.stamp(chevron,batch.place(x,low(x,z)+e+.02,z,h,-(sx*sin(h)+sz*cos(h)),0,.8),yellow,.9*sin(PI*u)*smooth(grow))}
        }
      }
      // It goes over and she who sits there does not lean yet: two arrows beside her point to where she has to.
      {const T=run.team,b=T.bal,s=b>0?-1:1;if(game.my.on==='ride'&&walk.who!=='dog'&&run.go&&!run.tip&&run.acts.dog&&abs(b)>.40&&game.my.lean*s<.35)
        for(let i=0;i<2;i++){const u=(time*2.1+i*.5)%1,d=.58+.55*u;batch.stamp(chevron,batch.place(T.x+cos(T.h)*s*d,low(T.x,T.z)+T.y+.80,T.z-sin(T.h)*s*d,T.h+s*PI/2,0,s*1.05,.62),yellow,1-u*u,.55)}}
      if(run.sign){const q=run.sign,t=game.time()-q.at,k=spring(t*1.6)*(1-smooth((t-3.4)/.5));if(t<4&&k>.02)batch.stamp(sign,batch.place(q.x+sin(q.h)*.35,low(q.x,q.z)-(1-k)*1.5,q.z+cos(q.h)*.35,q.h+PI+.25*sin(t*13)*exp(-t*2.2),0,0,1),white)}
      if(g)for(const q of g.balls)if(q.t>=0){const y=q.y+heightAt(q.x,q.z);batch.stamp(ball,batch.place(q.x,y,q.z,q.t*9,q.t*7,0,.088),white);for(let i=1;i<4;i++){const u=max(0,q.t-i*.035)/q.T;batch.stamp(snow,batch.place(mix(q.sx,q.ax,u),mix(q.sy,q.ay,u)+.3*4*u*(1-u)*.5+heightAt(q.x,q.z),mix(q.sz,q.az,u),0,0,0,.05-.01*i),white,.7-.17*i)}}
      batch.end()
    },
    clear(){batch.begin();batch.end();shown=false;key='';if(line){line.remove();line=null}},
    dispose(){batch.dispose()}};
  // The piece of the way whoever steers is on just now.
  function near(d,n){let best=marks[n].i,least=1e9;const from=n?marks[n-1].i+1:0;for(let i=from;i<=marks[n].i;i++){const q=way[i],l=hypot(q.x-d.x,q.z-d.z)+(marks[n].i-i)*.8;if(l<least){least=l;best=i}}const q=way[best];if(best<marks[n].i&&hypot(q.x-d.x,q.z-d.z)<1.6)best++;return best}
}
