import * as T from 'three';
import {shadowMap} from '../surfaces.js';
import {sideOf} from './layout.js';
import {castCar,castFolk,point} from './grand-cast.js';
import {auto,floor,seats,mix} from './grand-kit.js';
import {candyParts,glassesParts} from './grand-sweets.js';
import {fortParts} from './grand-fort-parts.js';
import {bonnetParts} from './grand-bonnet-parts.js';

// What one sees and hears of grand.js: the car, the two, her book, and what the acts bring along.
// The hands of everybody are measured here: see `touch` in grand.js.
// ---- The things of an act: one line at the END of this list, under the name of the act.
// `make({season,lightDevice,reduced,models,folk,car,point})` gives {root?,update?,event?,dispose?}:
//   folk.gran, folk.gramps   the models, folk.gran.hand.l and .r are the places in her hands
//   point(model,part,n,out)  a place on one of the two in the yard, for the names see grand-kit.js
//   update(dt,t,act,game,walk,camera)  every frame while one is near, `act` is what the act has given
//   away()                   from now on update() is not called, the lens has gone somewhere else or the yard is left in the middle
//                            of it: nothing on the page may be left, nobody may stay hidden
//   event(what,d,tools)      g.emit(what,d) of the act. For the tools see game-parts.js
// One mesh at rest at most, no `castShadow`, nothing new in update().
export const props=[
  ['hug',hugParts],
  ['candy',candyParts],
  ['glasses',glassesParts],
  ['fort',fortParts],
  ['bonnet',bonnetParts]
];
const far=46;

export function grandParts(options){
  const {season,models}=options,winter=season==='winter',root=new T.Group(),near=new T.Group();root.name='Grand';root.add(near);
  const car=castCar(season),folk={gran:castFolk('gran',season),gramps:castFolk('gramps',season)};
  car.root.position.set(auto.x,0,auto.z);car.root.rotation.y=auto.ry;root.add(car.root);near.add(folk.gran.root,folk.gramps.root);folk.gran.root.name='Grandma';folk.gramps.root.name='Grandpa';
  for(const o of [car.root,near])o.traverse(m=>{if(m.isMesh)m.castShadow=false});
  // The car never goes away, so its shadow lies in the still map: a silhouette nobody sees throws it.
  const side=new T.Shape();[[-2.05,.3],[2.05,.3],[2.05,.66],[1.0,.98],[.3,1.42],[-1.3,1.42],[-2.0,.95]].forEach(([x,y],i)=>i?side.lineTo(x,y):side.moveTo(x,y));
  const shade=new T.Mesh(new T.ExtrudeGeometry(side,{depth:1.56,bevelEnabled:false}).translate(0,0,-.78).rotateY(-Math.PI/2),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
  if(car.shadow)car.shadow.castShadow=true;else{shade.position.copy(car.root.position);shade.rotation.y=auto.ry;shade.castShadow=true;root.add(shade)}
  const spots=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:shadowMap(),transparent:true,depthWrite:false,opacity:.55,color:winter?0x3d4a70:0x33402c}),2);
  spots.frustumCulled=false;spots.renderOrder=3;near.add(spots);
  const book=makeBook();near.add(book.mesh);
  const cast=options.models,all=props.map(([name,make])=>Object.assign({name},make(Object.assign({},options,{folk,car,point}))));
  for(const p of all)if(p.root)near.add(p.root);

  const v=new T.Vector3(),w=new T.Vector3(),m4=new T.Matrix4(),q4=new T.Quaternion(),one=new T.Vector3();
  let late=0,told=false;const slides={gran:0,gramps:0},leans={gran:0,gramps:0};
  const hero=h=>h==='red'?cast.red():cast[h];let fitted=null;
  function seat(b,m,dt){
    const s=m.sitting,k=b.on;let x=b.x,y=0,z=b.z;
    slides[b.id]+=(b.slide-slides[b.id])*(1-Math.exp(-dt*3));leans[b.id]+=((b.ahead||0)-leans[b.id])*(1-Math.exp(-dt*5));
    if(k>0){
      // The cushion of the real model, wherever it moves, instead of the place the rules think of.
      car.seats[b.seat].getWorldPosition(v);const at=seats[b.seat].at,ahead=s.z*b.p.sit+leans[b.id];
      x+=(v.x-at.x)*k+Math.sin(b.heading)*ahead;z+=(v.z-at.z)*k+Math.cos(b.heading)*ahead;y=(v.y+s.y)*k;
      const aside=slides[b.id]*k*seats[b.seat].side;x-=Math.cos(auto.ry)*aside;z+=Math.sin(auto.ry)*aside
    }
    b.ox=x-b.x;b.oy=y-b.y;b.oz=z-b.z;if(m.settle&&Math.hypot(m.root.position.x-x,m.root.position.z-z)>1.5)m.settle(b.p);m.root.position.set(x,y,z);m.root.rotation.y=b.heading;
    // He leans on her real shoulder, wherever she has it now.
    if(b.id==='gramps'&&b.p.nap>0&&folk.gran.points){m.root.updateMatrixWorld(true);m.root.worldToLocal(folk.gran.points.shoulder[1].getWorldPosition(v)).toArray(b.p.beside||(b.p.beside=[0,0,0]))}
    m.update(dt,b.p)
  }
  function measure(game){
    const beat=game.beat();
    for(const c of game.contacts){
      if(c.beat!==beat||typeof c.who!=='string'){c.seen=false;continue}
      const m=folk[c.who];
      if(m)point(m,c.part,c.n,w);
      else{
        const a=hero(c.who),p=a&&a.root.visible&&a.points&&a.points[c.part==='hand'?'palm':c.part],o=Array.isArray(p)?p[c.n<0?0:1]:p;
        if(!o){c.seen=false;continue}w.setFromMatrixPosition(o.matrixWorld)
      }
      c.at.x=w.x;c.at.y=w.y;c.at.z=w.z;c.seen=true
    }
  }
  const away=()=>{for(const p of all)if(p.away)p.away()};
  return {root,car,folk,book,
    update(dt,t,game,walk,camera){
      if(!game){root.visible=false;away();return}
      if(fitted!==game){fitted=game;if(car.bonnet)game.car.bonnet=car.bonnet;if(car.roof)game.car.roof=car.roof;if(car.screen)game.car.screen=car.screen;if(car.wiper)game.car.wiper=car.wiper}
      second(game);
      const l=walk.lead(),d=Math.hypot(l.x-auto.x,l.z-auto.z),there=sideOf(l.x,l.z)!=='yard'||l.z<-12;
      root.visible=there;if(!there){away();return}
      near.visible=d<far;late+=dt;
      if(!near.visible){away();car.update(late,game.car);late=0;return}
      // Far away twenty pictures in a second are enough.
      if(d>17&&late<.045&&dt>0)return;
      const n=late;late=0;car.update(n,game.car);car.root.updateMatrixWorld(true);
      let i=0;
      for(const b of [game.gran,game.gramps]){
        const m=folk[b.id];seat(b,m,n);m.root.updateMatrixWorld(true);
        const s=.62*(1-b.on);spots.setMatrixAt(i++,m4.compose(v.set(b.x,floor+.007,b.z),q4,one.set(s,1,s)))
      }
      spots.instanceMatrix.needsUpdate=true;spots.visible=game.gran.on<1||game.gramps.on<1;
      measure(game);const reader=game.gramps.p.read>game.gran.p.read?game.gramps:game.gran;book.update(reader,folk[reader.id]);
      for(const p of all)if(p.update)p.update(n,t,game.find(p.name),game,walk,camera)
    },
    event(what,d,tools){
      if(d.act){for(const p of all)if(p.name===d.act&&p.event)p.event(what,d,tools);return}
      const {play,say}=tools;
      switch(what){
        // A small toot from behind the corner, and our own car knows it.
        case 'toot':play('grand-toot',d,.75);break;
        case 'answer':play('car-honk',d,.5);break;
        case 'beep':play('grand-beep',d,.95);if(!told){told=true;say('Би-би-бип! Бабушка и дедушка приехали!',3)}break;
        case 'snore':play('grand-snore',d,.6);break;
        case 'page':play('grand-page',d,.6);break;
        case 'start':play('grand-start',d,.9);break;
        case 'door':play('grand-door',d,.9);break;
        case 'clunk':play('grand-clunk',d,.7);break;
        // Later awakenings: a tiny toot, a sneeze out of a dream, a laugh.
        case 'wink':play('grand-toot',d,.6);break;
        case 'sneeze':play('grand-sneeze',d,.9);break;
        case 'laugh':play('grand-ho',d,.8);break;
        // Somebody waits for his turn.
        case 'cheer':if(d.h==='girl'){play('clap',d,.6);play('giggle',d,.6,{voice:0})}else if(d.h==='dog')play('yip',d,.8);else play('purr',d,.8);break;
        case 'giggle':play('giggle',d,.6,{voice:{girl:0,dog:1,cat:2,red:3}[tools.own()]});break
      }
    },
    // The yard is left, at any moment: no second button, no class, nothing of an act on the page.
    clear(){away();second(null)},
    dispose(){away();for(const p of all)if(p.dispose)p.dispose();second(null)}
  }
}
// What one hears of the first act, see grand-hug.js.
function hugParts({season}){
  const voice={girl:0,dog:1,cat:2,red:3};
  return {event(what,d,{play,hearts,burst,meow}){
    switch(what){
      case 'ah':play('grand-ah',d,1);break;
      case 'hug':play('oof',d,.35);play('giggle',d,.9,{voice:0});play('fluff',d,.4);hearts(d.x,d.y+.3,d.z);break;
      case 'all':play('grand-ho',d,.8);play('grand-hum',d,.7);break;
      case 'love':hearts(d.x,d.y,d.z);play('grand-ha',d,.8);break;
      case 'kiss':play('smooch',d,.7);hearts(d.x,d.y,d.z);break;
      case 'lick':play('slurp',d,d.big?1:.8,{voice:d.big?0:1});if(d.big)burst('drops',d.x,d.y,d.z,.5);break;
      case 'askew':play('grand-ho',d,1);play('boing',d,.35);break;
      case 'purr':play('purr',d,.9);break;
      case 'tickle':play('grand-ha',d,.8);break;
      case 'more':play('fluff',d,.5);if(d.kind==='girl'){play('giggle',d,.8,{voice:0});play('grand-hum',d,.5)}else if(d.kind==='dog')play('grand-ho',d,.8);else play('purr',d,.8);hearts(d.x,d.y+(d.kind==='girl'?.3:.05),d.z);break;
      case 'giggle':play('giggle',d,.9,{voice:voice[d.h]||0});break;
      case 'yip':play('yip',d,.8);break;
      case 'mew':meow(d.h);break
    }
  }}
}
// ---- Two pictures instead of one button, see `choice` in grand.js: the yellow button is the first one.
const css=`#grand-other{position:absolute;pointer-events:auto}
#hud.grand-choice #yard-act,#hud #grand-other{display:block;bottom:calc(6% + 2.28 * var(--b));width:calc(var(--b)*2.05);min-width:92px;height:auto;padding:.32em .2em .4em;text-align:center;border-radius:26px;white-space:nowrap}
#hud.grand-choice #yard-act{right:4.4%}#hud #grand-other{right:calc(4.4% + var(--b)*2.05 + 14px);background:linear-gradient(#ffe07a,#ffcb45);border-color:#fff4cf}
#hud.grand-choice #yard-act svg,#grand-other svg{display:block;margin:0 auto .1em;width:calc(var(--b)*1.32);height:calc(var(--b)*1.32);min-width:60px;min-height:60px}
#hud.grand-choice #yard-act span,#grand-other span{font-size:15px;line-height:18px}
#hud.grand-choice #yard-act,#hud #grand-other{animation:yardPop .28s ease-out,grandNod 1.5s ease-in-out .5s infinite}#hud #grand-other{animation-delay:0s,1.25s}
@keyframes grandNod{0%,60%,to{transform:none}20%{transform:translateY(-7px) rotate(-2deg)}40%{transform:translateY(0) rotate(2deg)}}
@media(max-aspect-ratio:1/1){#hud.grand-choice #yard-act{right:4%}#hud #grand-other{right:calc(4% + var(--b)*2.05 + 16px)}#hud.grand-choice #yard-act,#hud #grand-other{bottom:calc(6% + 2.6 * var(--b))}}
#hud #grand-other[hidden],#hud:not(.yard) #grand-other,#hud.done #grand-other,#hud.car-ride #grand-other{display:none}
@media(prefers-reduced-motion:reduce){#hud.grand-choice #yard-act,#hud #grand-other{animation:none}}`;
let other=null,asker=null,shownFor='';
function second(game){
  if(typeof document==='undefined')return;
  const hud=document.getElementById('hud');if(!hud)return;
  asker=game;const c=game&&game.choice&&hud.classList.contains('yard')?game.choice():null,key=c?c[1][1]+c[1][0]:'';
  if(key===shownFor)return;shownFor=key;
  if(!other){
    if(!key)return;
    document.head.appendChild(Object.assign(document.createElement('style'),{textContent:css}));
    other=document.createElement('button');other.id='grand-other';other.className='pill';other.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true"><use/></svg><span></span>';
    other.onclick=()=>{if(asker)asker.pick(1)};hud.appendChild(other)
  }
  other.hidden=!key;hud.classList.toggle('grand-choice',!!key);if(!key)return;
  const u=other.querySelector('use'),id='#'+c[1][1]+'-icon';u.setAttribute('href',id);u.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href',id);
  other.querySelector('span').textContent=c[1][0];other.setAttribute('aria-label',c[1][0]);other.style.animation='none';void other.offsetWidth;other.style.animation=''
}
// Two covers, two halves of pages and the one that is being turned, in one mesh.
function makeBook(){
  const pos=[],rgb=[],index=[],c=new T.Color(),W=.105,H=.15;
  const leaf=(x0,x1,y,color,h=H,lift=0)=>{const n=pos.length/3;c.set(color);for(const [x,z] of [[x0,-h/2],[x1,-h/2],[x1,h/2],[x0,h/2]]){pos.push(x,y+(abs(x)>.02?lift:0),z);rgb.push(c.r,c.g,c.b)}index.push(n,n+2,n+1,n,n+3,n+2);return n};
  const {abs,sin,cos,PI}=Math;
  leaf(-W-.008,0,-.012,0xd0486a,H+.016,.02);leaf(0,W+.008,-.012,0xd0486a,H+.016,.02);leaf(-W,0,0,0xfff6e2,H,.02);leaf(0,W,0,0xfff6e2,H,.02);const page=leaf(0,W,.004,0xfffbef,H,.02);
  // On the cover a house under the sun: so one sees from outside when somebody holds it the wrong way round, `p.flip`.
  const front=(x0,x1,z0,z1,c,up,peak)=>{const n=leaf(x0,x1,0,c);[z0,z0,z1,z1].forEach((z,i)=>{const o=(n+i)*3;if(peak&&i<2)pos[o]=(x0+x1)/2;pos[o+1]=-.012+.177*abs(pos[o])-up;pos[o+2]=z})};
  front(.021,.099,-.062,.062,0xfff1cf,.0015);front(.038,.082,-.040,.000,0xe8743c,.003);front(.030,.090,.034,-.002,0x4a8f6a,.0035,true);front(.053,.067,-.040,-.014,0x6b3f2a,.0045);front(.028,.044,.039,.055,0xffb52e,.003);
  // A few lines and one picture.
  for(const s of [-1,1])for(let i=0;i<4;i++)if(s<0||i>1)leaf(s*.02,s*.088,.0035+.01,0x8f7f74,.004,.008),shift(i*.03-.045);
  leaf(.025,.085,.0135,0x7fc4a8,.045,.008);shift(-.035);
  function shift(z){for(let i=pos.length/3-4;i<pos.length/3;i++)pos[i*3+2]+=z}
  const geo=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(pos),3);geo.setAttribute('position',p);geo.setAttribute('color',new T.BufferAttribute(new Float32Array(rgb),3));geo.setIndex(index);geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));mesh.name='Book';mesh.frustumCulled=false;mesh.visible=false;
  const a=new T.Vector3(),b=new T.Vector3(),h=new T.Vector3(),x=new T.Vector3(),y=new T.Vector3(),z=new T.Vector3(),m=new T.Matrix4();let was=-1;
  return {mesh,update(gran,model){
    const k=gran.p.read,leaf=gran.p.page;mesh.visible=k>.06;if(!mesh.visible)return;
    if(leaf!==was){was=leaf;const u=PI*leaf,cx=cos(u)*W,cy=.004+sin(u)*W+.02*abs(cos(u));for(const i of [page+1,page+2])p.setXY(i,-cx,cy);p.needsUpdate=true}
    if(model.book&&!gran.p.flip){model.book.matrixWorld.decompose(mesh.position,mesh.quaternion,mesh.scale);mesh.scale.setScalar(mix(.4,1,Math.min(1,k*1.5)));return}
    // Between her two hands, open towards her face. While she turns a page the left hand holds it.
    model.hand.l.getWorldPosition(a);model.hand.r.getWorldPosition(b);model.head.getWorldPosition(h);
    const s=sin(gran.heading),o=cos(gran.heading),turning=leaf>0&&leaf<1;
    x.set(o,0,-s);const t=turning?0:.5;
    mesh.position.copy(a).addScaledVector(x,-.115);if(!turning)mesh.position.lerp(m2.copy(a).add(b).multiplyScalar(.5),.8);mesh.position.x+=s*.035;mesh.position.z+=o*.035;mesh.position.y+=.02;
    y.copy(h).sub(mesh.position).normalize();z.crossVectors(x,y).normalize();x.crossVectors(y,z);if(gran.p.flip){x.negate();z.negate()}
    // Seen by her the lines run from left to right: her left is +x, so the top of the page is ahead of her.
    mesh.quaternion.setFromRotationMatrix(m.makeBasis(x,y,z));mesh.scale.setScalar(mix(.4,1,Math.min(1,k*1.5)))
  }}
}
const m2=new T.Vector3();
