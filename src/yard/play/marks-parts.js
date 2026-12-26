import * as T from 'three';
import {smooth,clamp,PI} from './party-kit.js';
import {heap,at} from './statue-parts.js';
import {lay} from '../door-paint.js';
import {heightAt} from '../terrain.js';
import {floorY} from '../layout.js';
import {posts,count,wells,beside} from './marks-posts.js';
import {HIT,lasts} from './marks.js';

// What one sees and hears of the flags, see marks.js: one mesh for all of them, painted anew in every frame for those near by
// (a stick, a cloth in the colour of the hero with his face on it, and the bow of the girl), bowls and baskets, a few
// sparkling drops, rings on the ground, a crown, and a strip with the count under the banner. Nothing marked: no draw at all.
const {sin,cos,min,max,abs,hypot,exp,random,floor}=Math,far=46,none=[];
export const dyes=[0xff7fb2,0x7ccb45,0x4fa9f2,0xf4782c];
const css=n=>'#'+('00000'+n.toString(16)).slice(-6),ink='#5f3a30';
const style=`
#marks-score{position:absolute;left:0;right:0;top:calc(var(--y) + var(--b)*1.32);text-align:center;pointer-events:none;white-space:nowrap}
#marks-score[hidden]{display:none}
#marks-score b{display:inline-block;position:relative;margin:0 4px;padding:2px 11px 2px calc(var(--b)*.66);min-width:1.1em;border-radius:99px;border:3px solid #fff9e8;box-shadow:0 3px 7px #4a1e1a55;color:#fff;font-size:calc(var(--b)*.42);line-height:1.25;text-shadow:0 1px 2px #4a1e1a88}
#marks-score b svg{position:absolute;left:calc(var(--b)*-.10);top:50%;width:calc(var(--b)*.72);height:calc(var(--b)*.72);margin-top:calc(var(--b)*-.38)}
#marks-score b.up{animation:marksUp .5s ease-out}#marks-score b.first:after{content:"";position:absolute;right:6px;left:42%;top:-.62em;height:.5em;background:#ffd23f;-webkit-clip-path:polygon(0 100%,0 0,25% 55%,50% 0,75% 55%,100% 0,100% 100%);clip-path:polygon(0 100%,0 0,25% 55%,50% 0,75% 55%,100% 0,100% 100%)}
@keyframes marksUp{0%{transform:none}35%{transform:scale(1.3)}100%{transform:none}}`;

export function marksParts({season='summer',models={}}={}){
  const winter=season==='winter',root=new T.Group();root.name='Marks';
  // ---- The flags. Vertices for the most one could see at once.
  const MOST=posts.length,each=112,N=MOST*each,pos=new Float32Array(N*3),col=new Float32Array(N*3),uv=new Float32Array(N*2),nor=new Float32Array(N*3),idx=new Uint16Array(MOST*110*3);for(let i=0;i<N;i++)nor[i*3+1]=1;
  let map=null,rects=null;const g=new T.BufferGeometry(),put=(n,a,k)=>{const b=new T.BufferAttribute(a,k);b.setUsage(T.DynamicDrawUsage);g.setAttribute(n,b)};put('position',pos,3);put('color',col,3);put('uv',uv,2);g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setIndex(new T.BufferAttribute(idx,1));g.index.setUsage(T.DynamicDrawUsage);
  const cloth=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));cloth.name='Flags';cloth.frustumCulled=false;cloth.castShadow=false;cloth.visible=false;root.add(cloth);
  // The faces are the ones on the front door.
  function paper(){if(map||typeof document==='undefined')return;const q=lay({w:512,h:256,parts:[['girl',0,0,128,128],['dog',128,0,128,128],['cat',256,0,128,128],['red',384,0,128,128],['paw',0,128,128,128]]},1,winter);rects=q.rects;map=new T.CanvasTexture(q.canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;cloth.material.map=map;cloth.material.needsUpdate=true}
  const blank={x:.6,y:.6,w:.02,h:.02},right=new T.Vector3(),back=new T.Vector3(),c=new T.Color(),c2=new T.Color();let nv=0,ni=0;
  const vert=(x,y,z,k,r,u,v,s=1)=>{pos[nv*3]=x;pos[nv*3+1]=y;pos[nv*3+2]=z;col[nv*3]=k.r*s;col[nv*3+1]=k.g*s;col[nv*3+2]=k.b*s;uv[nv*2]=r.x+r.w*u;uv[nv*2+1]=1-(r.y+r.h*v);return nv++};
  const tri=(a,b,d)=>{idx[ni++]=a;idx[ni++]=b;idx[ni++]=d};
  const wood=new T.Color(0xb98352),white=new T.Color(0xffffff),pale=new T.Color(0xf2efe8),gold=new T.Color(0xffc21f),paint=dyes.map(d=>new T.Color(d));
  function flag(p,f,k,size,t,shine){
    const q=posts[p],y0=floorY+heightAt(q.x,q.z)+q.y,bush=q.kind==='bush',off=bush?.05:q.r+.035,h=.72*size,w=.56*size,l=.42*size,bx=q.x+right.x*off+back.x*.05,bz=q.z+right.z*off+back.z*.05,up=h*k,sway=.05*sin(t*2.1+p);
    // The stick leans out a little.
    const tx=bx+right.x*(.10+sway)*size,tz=bz+right.z*(.10+sway)*size,ty=y0+up,low=y0-(bush?.05:.2);
    for(const s of [-1,1])vert(bx+right.x*.013*s,low,bz+right.z*.013*s,wood,blank,0,0,s<0?1:.8);for(const s of [-1,1])vert(tx+right.x*.013*s,ty+.05,tz+right.z*.013*s,wood,blank,0,0,s<0?1:.8);tri(nv-4,nv-3,nv-2);tri(nv-3,nv-1,nv-2);
    const o=f.i,tone=shine?c.copy(gold).lerp(white,.35+.35*sin(t*7)):o<0?c.copy(pale):c.copy(paint[o]),wave=u=>.045*size*u*sin(t*5.2-u*5+p*1.7),W=w*min(1,k*1.1);
    // The cloth hangs from the stick to the right, its waves run outwards.
    const at=(u,v,d,k2,r,a,b,s)=>{const m=wave(u);return vert(tx+right.x*W*u+back.x*(d+m*.6),ty-l*v+m*.7-.05*u*size,tz+right.z*W*u+back.z*(d+m*.6),k2,r,a,b,s)};
    for(let i=0;i<=5;i++){const u=i/5,s=.93+.10*cos(t*5.2-u*5+p*1.7);at(u,0,.004,tone,blank,0,0,s);at(u,1,.004,tone,blank,0,0,s*.94);if(i){const n=nv-4;tri(n,n+1,n+2);tri(n+1,n+3,n+2)}}
    const r=rects?o<0?rects.paw:rects[['girl','dog','cat','red'][o]]:blank,mid=nv,ru=.41*l/w,rv=.41;at(.52,.5,.016,o<0&&!shine?pale:white,r,.5,.5,1);
    for(let i=0;i<=14;i++){const a=i/14*2*PI;at(.52+sin(a)*ru,.5-cos(a)*rv,.016,white,r,.5+.49*sin(a),.5-.49*cos(a),1);if(i)tri(mid,nv-2,nv-1)}
    if(o===0)bow(q,k,t,p)
  }
  // The girl ties a ribbon round it, the bow looks at whoever looks.
  function bow(q,k,t,p){
    const y=floorY+heightAt(q.x,q.z)+(q.kind==='bush'?.52:q.kind==='bin'?.5:.62),r=(q.kind==='bin'?.29:q.r+(q.kind==='bush'?.04:.022))*(.6+.4*k),n=q.kind==='bush'?14:9,tone=c2.copy(paint[0]).multiplyScalar(.96);
    for(let i=0;i<=n;i++){const a=i/n*2*PI,s=.86+.16*(sin(a)*back.x+cos(a)*back.z);vert(q.x+sin(a)*r,y-.04,q.z+cos(a)*r,tone,blank,0,0,s);vert(q.x+sin(a)*r,y+.04,q.z+cos(a)*r,tone,blank,0,0,s);if(i){const m=nv-4;tri(m,m+1,m+2);tri(m+1,m+3,m+2)}}
    const d=r+.03,X=q.x+back.x*d,Z=q.z+back.z*d,b=.19*k*(1+.05*sin(t*3+p)),pt=(x,yy,e,s)=>vert(X+right.x*x+back.x*e,y+yy,Z+right.z*x+back.z*e,tone,blank,0,0,s);
    for(const s of [-1,1]){const m=nv;pt(0,0,.02,.8);pt(s*b*.72,b*.52,.03,1.06);pt(s*b*1.05,b*.05,.035,1.12);pt(s*b*.75,-b*.42,.03,.98);tri(m,m+1,m+2);tri(m,m+2,m+3);const e=nv;pt(0,0,.012,.8);pt(s*b*.62,-b*1.25,.02,.94);pt(s*b*.22,-b*1.32,.02,.9);tri(e,e+1,e+2)}
    const m=nv;pt(-.032,-.036,.05,1.1);pt(.032,-.036,.05,1.1);pt(.032,.036,.05,1.18);pt(-.032,.036,.05,1.18);tri(m,m+1,m+2);tri(m,m+2,m+3)
  }
  // ---- A bowl, and a basket full of ribbons beside it.
  const h=heap();h.add(new T.CylinderGeometry(.165,.20,.10,20,1,true),0x3f9be0,at(0,.05,0));h.add(new T.TorusGeometry(.166,.018,8,22).rotateX(PI/2),0xffffff,at(0,.10,0));h.add(new T.CircleGeometry(.158,20).rotateX(-PI/2),0x9fe3ff,at(0,.082,0));h.add(new T.CircleGeometry(.05,12).rotateX(-PI/2),0xf0fbff,at(-.05,.084,-.04));
  const bx=beside;h.add(new T.CylinderGeometry(.19,.14,.17,16,1,true),0xd29a55,at(bx,.085,0));h.add(new T.TorusGeometry(.19,.02,7,20).rotateX(PI/2),0xa9713a,at(bx,.17,0));h.add(new T.TorusGeometry(.185,.012,6,18,PI),0xa9713a,at(bx,.17,0,0,.5));
  [[-.08,.17,.04,0xff7fb2],[.07,.18,.05,0xffd23f],[0,.185,-.07,0x7fd0ff],[.01,.21,.01,0xff5f9e],[-.05,.18,-.10,0xc79cff]].forEach(([x,y,z,k],i)=>h.add(new T.TorusGeometry(.055,.026,7,12),k,at(bx+x,y,z,1.2,i,.4)));
  const dish=new T.InstancedMesh(h.done(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),wells.length);dish.name='Bowls';dish.frustumCulled=false;dish.castShadow=false;dish.visible=false;wells.forEach((w,i)=>dish.setMatrixAt(i,at(w.x,floorY+heightAt(w.x,w.z),w.z)));root.add(dish);
  // ---- Drops, rings, the crown.
  const DROPS=44,drops=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshLambertMaterial({emissive:0x555555}),DROPS),rings=new T.InstancedMesh(new T.RingGeometry(.86,1,36).rotateX(-PI/2),new T.MeshBasicMaterial({transparent:true,opacity:.85,depthWrite:false}),3);
  drops.name='Marks drops';rings.name='Marks rings';rings.renderOrder=3;for(const m of [drops,rings]){m.frustumCulled=false;m.castShadow=false;m.visible=false;m.setColorAt(0,white);root.add(m)}
  const kr=heap();kr.add(new T.CylinderGeometry(.115,.10,.055,18,1,true),0xffc928,at(0,.028,0));for(let i=0;i<6;i++){const a=i*PI/3;kr.add(new T.ConeGeometry(.034,.085,4),0xffd94a,at(sin(a)*.108,.09,cos(a)*.108,.12*cos(a),0,-.12*sin(a)));kr.add(new T.SphereGeometry(.017,8,6),[0xff5f7e,0x4fb4f2,0x7ccb45][i%3],at(sin(a)*.114,.138,cos(a)*.114))}
  const crown=new T.Mesh(kr.done(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x3a2600}));crown.name='Crown';crown.castShadow=false;crown.visible=false;root.add(crown);
  const M=new T.Matrix4(),V=new T.Vector3(),Q=new T.Quaternion(),S=new T.Vector3();
  const hero=i=>i===3?models.red&&models.red():models[['girl','dog','cat'][i]];
  const bits=Array.from({length:DROPS},()=>({on:false,x:0,y:0,z:0,vx:0,vy:0,vz:0,r:0,c:new T.Color(),age:0}));let next=0,due={};
  function drop(x,y,z,vx,vy,vz,r,colour){const d=bits[next++%DROPS];Object.assign(d,{on:true,x,y,z,vx,vy,vz,r,age:0});d.c.set(colour).lerp(white,.55)}
  // A few sparks from him to the post: in a small bow, no more.
  function sprinkle(c,dt){
    if(c.act!=='mark'||c.i===0||c.t<.42||c.t>.98){if(c.act!=='mark')due[c.i]=0;return}
    due[c.i]=(due[c.i]||0)-dt;if(due[c.i]>0)return;due[c.i]=.062;const b=c.body,q=posts[c.post];if(!q)return;
    const dog=c.i===1,s=sin(b.heading),k=cos(b.heading),lx=dog?.11*(c.side||1):0,lz=dog?-.13:-.24,x=b.x+k*lx+s*lz,z=b.z-s*lx+k*lz,y=floorY+(dog?.33:.30),dx=q.x-x,dz=q.z-z,l=hypot(dx,dz)||1,T1=.26,go=max(.05,l-q.r);
    drop(x,y,z,dx/l*go/T1+(random()-.5)*.12,.95+.2*random(),dz/l*go/T1+(random()-.5)*.12,.013+.008*random(),dyes[c.i])
  }
  function rain(dt){
    let n=0;for(const d of bits)if(d.on){d.age+=dt;d.vy-=7.5*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;const low=floorY+heightAt(d.x,d.z)+.012;if(d.y<low){d.y=low;d.vx=d.vz=0;d.vy=0}if(d.age>.75){d.on=false;continue}const r=d.r*(d.age>.5?(.75-d.age)*4:1);drops.setMatrixAt(n,M.compose(V.set(d.x,d.y,d.z),Q.identity(),S.set(r,r*1.25,r)));drops.setColorAt(n++,d.c)}
    drops.count=n;drops.visible=n>0;if(n){drops.instanceMatrix.needsUpdate=true;drops.instanceColor.needsUpdate=true}
  }
  // ---- The strip with the count
  let strip=null,shown='',tools=null,lost=0,look=0,low=0;
  function board(game,dt){
    const now=game&&game.now,on=!!now&&now.on&&now.key!=='ready'&&!!game.mine();if(!strip){if(!on||typeof document==='undefined')return;const s=document.createElement('style');s.textContent=style;document.head.appendChild(s);strip=document.createElement('div');strip.id='marks-score';strip.setAttribute('aria-hidden','true');document.getElementById('hud').appendChild(strip)}
    if(!on){if(shown){shown='';strip.hidden=true;low=0}return}
    // Under the banner, wherever that is: on a phone held upright it hangs lower.
    if((look-=dt)<0){look=.5;const q=document.getElementById('play-round'),r=q&&!q.hidden?q.getBoundingClientRect():null,y=r?Math.round(r.bottom)+7:0;if(y&&y!==low){low=y;strip.style.top=y+'px'}}
    const l=game.kids.filter(c=>c.on).map(c=>({i:c.i,n:game.score(c.i)})),key=l.map(q=>q.i+':'+q.n).join();if(key===shown)return;const old=shown;shown=key;strip.hidden=false;const best=max.apply(null,l.map(q=>q.n));
    strip.innerHTML=l.map(q=>{const id=['girl-icon','lili-icon','winter-icon','cat-ryzhik'][q.i],was=old.split(',').find(s=>s.indexOf(q.i+':')===0);return '<b class="'+(was&&+was.slice(2)<q.n?'up ':'')+(q.n===best&&best&&l.filter(p=>p.n===best).length===1?'first':'')+'" style="background:'+css(dyes[q.i])+'"><svg viewBox="0 0 64 64"><use href="#'+id+'" xlink:href="#'+id+'"/></svg>'+q.n+'</b>'}).join('')
  }
  function update(dt,t,game,walk,camera){
    if(!game){root.visible=false;return}
    root.visible=true;const now=game.now,time=game.clock(),l=walk.lead(),run=now.on&&now.key==='run';board(game,dt);lost-=dt;
    let any=now.on;if(!any)for(const f of now.flags)if(f.i>=0){any=true;break}
    nv=ni=0;
    if(any&&camera){
      paper();const e=camera.matrixWorld.elements;right.set(e[0],0,e[2]).normalize();back.set(-right.z,0,right.x);const px=e[12],pz=e[14];
      for(let p=0;p<posts.length;p++){
        const f=now.flags[p],mine=now.on&&p<count;if(f.i<0&&!mine)continue;const q=posts[p],d=hypot(q.x-px,q.z-pz);if(d>far||d<1.6||(q.x-px)*-back.x+(q.z-pz)*-back.z<-1)continue;
        const a=time-f.at,k=f.i<0?1:a<.5&&a>=0?1+.45*sin(a*15)*exp(-a*7)-(a<.12?1-a/.12:0):1;flag(p,f,max(.05,k),mine?1.12+min(.75,max(0,d-7)*.045):.80,t,p===now.gold)
      }
    }
    cloth.visible=ni>0;if(ni){g.setDrawRange(0,ni);for(const n of ['position','color','uv']){const b=g.attributes[n];b.clearUpdateRanges();b.addUpdateRange(0,nv*b.itemSize);b.needsUpdate=true}g.index.clearUpdateRanges();g.index.addUpdateRange(0,ni);g.index.needsUpdate=true}
    dish.visible=run;
    let n=0;const ring=(x,z,r,colour)=>{rings.setMatrixAt(n,M.compose(V.set(x,floorY+heightAt(x,z)+.03,z),Q.identity(),S.set(r,1,r)));rings.setColorAt(n++,c.setHex(colour))};
    if(run&&now.gold>=0){const q=posts[now.gold];ring(q.x,q.z,q.r+.55+.12*sin(t*6),0xffc21f)}
    const me=game.mine();if(run&&me&&me.water<=1){let b=null,d=99;for(const w of wells){const x=hypot(w.x-l.x,w.z-l.z);if(x<d){d=x;b=w}}if(b)ring(b.x+(me.i?0:beside),b.z,.42+.06*sin(t*7),me.water?0xffffff:0x35b8ff)}
    rings.count=n;rings.visible=n>0;if(n){rings.instanceMatrix.needsUpdate=true;rings.instanceColor.needsUpdate=true}
    if(dt>0){for(const c of game.kids)if(c.act&&c.body)sprinkle(c,dt);rain(dt)}
    const w=now.on&&now.key==='best'&&now.winner>=0?hero(now.winner):null;crown.visible=!!w&&!!w.points&&!!w.points.crown&&now.r.t>.7;
    if(crown.visible){const m=w.points.crown.matrixWorld,u=clamp((now.r.t-.7)/.5,0,1),y=(1-u)*(1-u)*1.1+.10*abs(sin(u*PI*2))*(1-u);V.setFromMatrixPosition(m);Q.setFromRotationMatrix(M.extractRotation(m));crown.position.copy(V);crown.position.y+=y-(now.winner===0?.0:.012);crown.quaternion.copy(Q);crown.scale.setScalar(now.winner===0?1.25:now.winner===1?1.15:.95)}
  }
  const voice={girl:0,dog:1,cat:2,red:3};let taught={};
  function event(what,d,k){
    tools=k;const v={voice:voice[d.who]||0},g=d.own?1:.5,y=(d.y||0)+(d.who==='girl'?1.1:.5),once=(id,text,s)=>{if(!d.own||taught[id])return;taught[id]=true;k.say(text,s)};
    switch(what){
      case 'begin':taught={};if(d.mine)k.say('Ставь свои флажки на столбы!',2.4);break;
      case 'go':if(d.mine)k.play('marks-go',d,.8);break;
      case 'mark':if(d.who==='girl')k.play('marks-silk',d,.8*g);else{k.play('sniffs',d,.5*g);k.play('marks-psst',d,.8*g)}break;
      case 'flag':k.play('marks-flag',d,d.own?1:.45,{n:voice[d.who]});k.burst('puffs',d.x,1.0,d.z,d.own?.8:.5);if(d.own)k.burst('stars',d.x,1.25,d.z,.5);
        if(d.own&&!d.game)once('walk','Теперь это твой столб!',1.8);if(d.lost&&lost<0){lost=9;k.play('marks-lost',d,.6);k.say(({girl:'Эй! Девочка перевязала твой!',dog:'Эй! Лили пометила твой!',cat:'Эй! Винтер пометил твой!',red:'Эй! Рыжик пометил твой!'})[d.who]||'Эй!',1.5)}break;
      case 'empty':k.play('marks-drip',d,g);if(d.own)k.say(d.who==='girl'?'Бантики кончились! Беги к корзинке!':'Пусто! Беги пить!',1.8);if(d.who!=='girl')drop(d.x,floorY+.28,d.z,0,.2,0,.018,dyes[voice[d.who]]);break;
      case 'drink':if(d.who==='girl')k.play('marks-silk',d,.5*g);else{k.play('lap',d,.9*g);k.burst('drops',d.x+sin(0)*.1,.14,d.z,.14)}break;
      case 'hic':k.play('marks-hic',d,g,v);if(d.own)k.say(d.who==='girl'?'Корзинка полная!':'Ик! Хватит!',1.2);break;
      case 'boo':if(d.hit)k.burst('stars',d.x,y,d.z,.5);break;
      case 'kuku':k.play('marks-kuku',d,1);break;
      case 'cry':if(d.who==='dog')k.woof();else k.meow(d.who);break;
      case 'fright':k.play('gasp',d,g);k.play('boing',d,.7*g);k.play('giggle',d,.6,{voice:2});k.burst('puffs',d.x,.2,d.z,.8);for(let i=0;i<9;i++){const a=i*.7;if(d.who!=='girl')drop(d.x,floorY+.3,d.z,sin(a)*(.6+random()*.7),1.2+random(),cos(a)*(.6+random()*.7),.014+.008*random(),dyes[voice[d.who]])}if(d.own)k.say('Ой! Спугнули!',1.3);break;
      case 'shine':if(d.mine){k.play('marks-gold',d,.8);k.say('Золотой столб!',1.4)}break;
      case 'gold':k.play('marks-gold',d,1);k.burst('stars',d.x,1.3,d.z,1.5);if(d.own)k.say('Сразу три флажка!',1.8);break;
      case 'sniff':k.play('sniffs',d,.7);break;
      case 'reads':k.play('sniffs',d,.6);break;
      case 'answers':k.play('bark-'+d.breed,d,.8);k.hearts(d.x,.55,d.z);if(d.own&&d.near)k.say(d.name+': «Гав! Привет!»',1.8);break;
      case 'best':k.play('marks-win',d,1);k.burst('stars',d.x,y+.4,d.z,1.4);break;
      case 'join':k.burst('puffs',d.x,.1,d.z,1.2);break
    }
  }
  function clear(){for(const x of [cloth,dish,drops,rings,crown])x.visible=false;for(const d of bits)d.on=false;if(strip)strip.hidden=true;shown=''}
  return {root,event,update,clear,dispose(){clear();if(strip)strip.remove?strip.remove():strip.parentNode.removeChild(strip);strip=null;for(const x of [cloth,dish,drops,rings,crown]){x.geometry.dispose();x.material.dispose();if(x.dispose)x.dispose()}if(map)map.dispose()},
    cost:()=>({draws:[cloth,dish,drops,rings,crown].filter(x=>x.visible).length,flags:ni/3,dish:dish.geometry.index.count/3})}
}

// ---- Pictures
const icon=(id,b)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${b}</g></symbol>`;
const line=(d,w=3,k=ink)=>`<path d="${d}" fill="none" stroke="${k}" stroke-width="${w}"/>`,shape=(d,k,m='')=>`<path d="${d}" fill="${k}" ${m}/>`;
const paw=(x,y,s,k)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="${k}" stroke="none"><ellipse cx="0" cy="4" rx="7" ry="5.600"/><circle cx="-8" cy="-3" r="3"/><circle cx="-3" cy="-8" r="3.200"/><circle cx="3" cy="-8" r="3.200"/><circle cx="8" cy="-3" r="3"/></g>`;
const lamp=(x,k='#8fa3b8')=>shape(`M${x-3} 61V20h6V61Z`,k)+shape(`M${x-9} 20 ${x-6} 8h12l3 12Z`,'#ffe27a')+shape(`M${x-8} 8h16l-4-5h-8Z`,k);
const flagged=(x,y,k)=>shape(`M${x} ${y}Q${x+9} ${y-5} ${x+16} ${y}T${x+31} ${y}V${y+22}Q${x+23} ${y+26} ${x+16} ${y+22}T${x} ${y+22}Z`,k);
const drops3='<g fill="#5cc8f2" stroke-width="2"><path d="M36 30q5 7 0 10-6-3 0-10Z"/><path d="M45 38q6 8 0 11-6-3 0-11Z"/><path d="M33 46q5 7 0 10-6-3 0-10Z"/></g>';
const ribbon='<g fill="#ff7fb2"><path d="M32 34 20 58 29 55 34 38ZM32 34 45 58 36 55 31 38Z"/><path d="M31 29Q12 8 6 20 3 38 31 33ZM33 29Q52 8 58 20 61 38 33 33Z"/><path d="M27 25h11v12H27Z" fill="#ffa3c8"/></g>';
export const marksIcons=
  icon('marks',lamp(15)+flagged(19,17,'#7ccb45')+paw(34,29,.95,'#fff')+flagged(26,42,'#ff7fb2').replace('/>',' transform="translate(6 4) scale(.8)"/>'))+
  icon('marks-go',lamp(16)+drops3+flagged(25,6,'#7ccb45').replace('/>',' stroke-width="2.600"/>')+paw(40,18,.85,'#fff'))+
  icon('marks-bow',ribbon)+
  icon('marks-basket',shape('M10 34H54L48 58H16Z','#dba35c')+line('M14 34Q32 2 50 34',3.600,'#8f5b2d')+line('M13 43H51M15 51H49',2.200,'#a9713a')+'<g transform="translate(14 14) scale(.56)">'+ribbon+'</g>')+
  icon('marks-drink',shape('M6 34H58L50 56H14Z','#3f9be0')+'<ellipse cx="32" cy="34" rx="26" ry="7" fill="#a8e6ff"/>'+shape('M32 5q12 16 0 21-12-5 0-21Z','#5cc8f2')+line('M28 20q0 3 3 4',2.400,'#fff'))+
  icon('marks-bottle',shape('M25 5h14v9l6 8v32q0 6-6 6H25q-6 0-6-6V22l6-8Z','#e6f7ff')+shape('M21 34q6-4 11 0t11 0V54q0 4-4 4H25q-4 0-4-4Z','#4fb9f0','stroke="none"')+shape('M24 4h16v7H24Z','#ff8d5a')+paw(32,45,.7,'#fff'))+
  icon('marks-boo',shape('M6 34Q6 12 26 12 46 12 46 34 46 54 26 54 6 54 6 34Z','#ffd98a')+'<circle cx="19" cy="28" r="3" fill="#5f3a30"/><circle cx="33" cy="28" r="3" fill="#5f3a30"/><ellipse cx="26" cy="42" rx="8" ry="7.500" fill="#b23a48"/>'+line('M51 22 60 16M53 33H62M51 44 60 50',4,'#f4782c'))+
  icon('marks-gold',lamp(32,'#ffb91f')+line('M10 14 17 20M54 14 47 20M6 32H15M58 32H49M11 50 18 45M53 50 46 45',4,'#ffb91f'))+
  icon('marks-crown',shape('M8 20 20 32 32 10 44 32 56 20 51 52H13Z','#ffd23f')+'<circle cx="8" cy="18" r="4" fill="#ff5f7e"/><circle cx="32" cy="9" r="4" fill="#4fb4f2"/><circle cx="56" cy="18" r="4" fill="#7ccb45"/>'+paw(32,44,.62,'#b0701a'));

// ---- Sounds
export const marksGaps={'marks-psst':.3,'marks-silk':.18,'marks-flag':.06,'marks-lost':1,'marks-drip':.5,'marks-hic':.4,'marks-gold':1,'marks-go':1,'marks-win':2,'marks-kuku':.6};
export const marksRecipes=({tone,puff,throat,spring,chime})=>({
  // A tiny fountain made of glass, nothing more.
  'marks-psst'(t,g){for(let i=0;i<8;i++){const a=t+.40+i*.062;chime(a,1760+((i*577)%5)*180,.12,.035*g);tone(a,1500-(i*90),.05,.05*g,{to:900,attack:.004})}puff(t+.40,4200,.5,.035*g,{to:3000,q:.8,attack:.05})},
  'marks-silk'(t,g){for(let i=0;i<3;i++)puff(t+i*.13,1800+i*500,.13,.13*g,{to:3400+i*500,q:.8,attack:.04})},
  // {n}: each has a note of his own.
  'marks-flag'(t,g,{n=0}={}){const hz=[784,659,880,587][n]||659;tone(t,hz/2,.10,.22*g,{to:hz,type:'triangle',attack:.005});chime(t+.08,hz,.30,.10*g);puff(t+.03,900,.14,.16*g,{to:2200,attack:.01})},
  'marks-lost'(t,g){tone(t,520,.13,.14*g,{to:420,type:'triangle',attack:.01});tone(t+.15,390,.22,.14*g,{to:290,type:'triangle',attack:.01})},
  'marks-drip'(t,g){tone(t+.62,700,.09,.20*g,{to:1500,attack:.004});tone(t+.95,300,.25,.10*g,{to:180,type:'triangle',attack:.02})},
  'marks-hic'(t,g){throat(t+.28,.13,.26*g,{type:'triangle',pitch:[[0,380],[.5,900],[1,700]],mouth:[[0,700],[1,1700]],rough:.05,hold:.4,attack:.008,q:1.3,top:3200})},
  'marks-gold'(t,g){[1047,1319,1568,2093].forEach((hz,i)=>chime(t+i*.07,hz,.4,.08*g))},
  'marks-go'(t,g){[523,659,784].forEach((hz,i)=>tone(t+i*.11,hz,.14,.14*g,{type:'triangle',attack:.008}))},
  'marks-kuku'(t,g){tone(t,880,.17,.20*g,{to:860,type:'triangle',attack:.012});tone(t+.22,698,.26,.20*g,{to:680,type:'triangle',attack:.012})},
  'marks-win'(t,g){[[0,523],[.14,523],[.28,784],[.46,1047],[.62,988],[.76,1175],[.92,1568]].forEach(([a,k])=>{chime(t+a,k,.5,.08*g);tone(t+a,k/2,.15,.08*g,{type:'triangle',attack:.008})})}
});
