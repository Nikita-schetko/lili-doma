import * as T from 'three';
import {group,box,torus,rod,bake,texture} from '../kit.js';
import {page,FLY} from './lessons.js';
import {makeStudio} from './art-studio.js';
import {studying} from '../study.js';
// Homework at the desk: what one sees and hears of it, its pictures and sounds. See shows.js beside it. The desk and
// the chair are those of the room (playroom.js). Of its own there are an open exercise book with a pencil and a pair
// of round glasses for an animal who does the sums. Nobody sits there: nothing of it is drawn.
const {PI,sin,cos,abs,max,min}=Math;
const symbol=(id,b)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="#5f3a30" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${b}</g></symbol>`;
export const lessonsIcons=
  symbol('lessons-five','<path d="M8 8H50Q56 8 56 14V50Q56 56 50 56H8Z" fill="#fffdf2"/><path d="M8 20H56M8 32H56M8 44H56" stroke="#a9d4ee" stroke-width="2"/><path d="M34 15H22L20 30Q34 24 36 36 36 48 20 46" fill="none" stroke="#e6535a" stroke-width="5.500"/><path d="M43 24V38M36.500 31H49.500" fill="none" stroke="#e6535a" stroke-width="4.500"/>')+
  symbol('lessons-topic','<path d="M4 24 32 12 60 24 32 36Z" fill="#5b6fd0"/><path d="M16 30V44Q32 54 48 44V30L32 37Z" fill="#7f91ea"/><path d="M56 26V42" fill="none"/><circle cx="56" cy="45" r="4" fill="#ffcf4d"/>')+
  symbol('lessons-lie','<path d="M6 44H58L52 58H12Z" fill="#fffdf2"/><path d="M10 40C10 26 22 22 34 24 46 22 56 30 54 42 52 48 14 48 10 40Z" fill="#f3e4cf"/><path d="M13 32 12 16 22 23ZM31 23 40 14 41 28Z" fill="#8b7b77"/><path d="M18 34q3 3 6 0M29 34q3 3 6 0M52 38Q62 34 58 24" fill="none"/>')+
  symbol('lessons-tip','<path d="M6 10H48Q54 10 54 16V32Q54 38 48 38H28L16 50V38H12Q6 38 6 32Z" fill="#fff"/><path d="M18 24H28M23 19V29M34 21H44M34 27H44" fill="none" stroke="#3f86c4" stroke-width="4"/><path d="M44 58Q48 46 58 48" fill="none" stroke="#e6535a" stroke-width="4"/>');
export const lessonsGaps={'lessons-flap':.2,'lessons-hat':.5,'lessons-bonk':.4,'lessons-sigh':1,'lessons-write':.5,'lessons-chair':.3};
export const lessonsRecipes=({tone,puff,throat})=>({
  // «Эх!» From the very bottom of the heart.
  'lessons-sigh'(t,g){throat(t,.5,.10*g,{type:'triangle',pitch:[[0,330],[.3,390],[1,190]],mouth:[[0,520],[.3,1000],[1,380]],rough:.3,hold:.5,attack:.12,q:1,top:2200});puff(t+.1,1300,.6,.16*g,{to:420,q:.6,attack:.12})},
  // Two covers beat the air; the book lands on a head; «бдымс», softly.
  'lessons-flap'(t,g){for(const d of [0,.16]){puff(t+d,900,.12,.16*g,{to:320,q:.8,attack:.02});tone(t+d,150,.06,.05*g,{to:110,type:'triangle',attack:.01})}},
  'lessons-hat'(t,g){tone(t,190,.16,.20*g,{to:120,type:'triangle',attack:.004});puff(t,1100,.12,.2*g,{to:500,attack:.004});tone(t+.14,520,.25,.10*g,{to:780,attack:.01,trill:17})},
  'lessons-bonk'(t,g){tone(t+.33,170,.14,.20*g,{to:95,type:'triangle',attack:.004});tone(t+.42,430,.4,.06*g,{to:610,attack:.02,trill:14})},
  'lessons-write'(t,g){for(let i=0;i<5;i++)puff(t+i*.09,2600+i%2*700,.06,.07*g,{to:1900,q:2,attack:.008})},
  'lessons-chair'(t,g){tone(t,240,.12,.10*g,{to:310,type:'triangle',attack:.03,trill:27});puff(t+.05,420,.1,.24*g,{to:200,attack:.006})}
});
export function lessonsParts(ctx){
  const {scene,models,tools}=ctx,studio=makeStudio(ctx);
  let paper,math,picture;
  let book=null,glasses=null,worn='',game=null,told='',bird=null,trip=null;const seat={x:7.1,z:-4.06};
  function make(){
    if(book)return;
    const sheet=texture(256,160,g=>{g.fillStyle='#fffdf4';g.fillRect(0,0,256,160);g.strokeStyle='#a9d4ee';g.lineWidth=1.5;for(let i=0;i<256;i+=13){g.beginPath();g.moveTo(i,0);g.lineTo(i,160);g.stroke()}for(let i=0;i<160;i+=13){g.beginPath();g.moveTo(0,i);g.lineTo(256,i);g.stroke()}
      g.fillStyle='#33507a';g.font='bold 26px sans-serif';g.fillText('8 + 5 = 13',12,40);g.fillText('9 − 4 = 5',12,79);g.fillText('7 + 6 =',12,118);g.fillStyle='#d3434a';g.font='bold 40px sans-serif';g.fillText('5+',188,60);g.strokeStyle='#c98a55';g.lineWidth=4;g.beginPath();g.moveTo(133,0);g.lineTo(133,160);g.stroke()});
    book=new T.Group();const leaf=new T.Mesh(new T.PlaneGeometry(.42,.27).rotateX(-PI/2),new T.MeshLambertMaterial({map:sheet}));leaf.position.y=.012;leaf.userData.keep=true;paper=leaf.material;math=sheet;
    const hard=group(book);box(hard,0x3f86c4,0,.004,0,.45,.012,.30,.003);rod(hard,0xffc62e,[.10,.022,.06],[.24,.022,.11],.006);rod(hard,0xe6535a,[.24,.022,.11],[.262,.022,.118],.0065);bake(hard);book.add(leaf);
    // Upright for whoever sits there and looks towards the wall.
    book.position.set(page.x+.09,.806,page.z);book.rotation.y=PI/2+.06;book.visible=false;scene.add(book);
    glasses=new T.Group();const f=group(glasses);for(const s of [-1,1]){torus(f,0x3a2b52,s*.052,0,0,.041,.0075);rod(f,0x3a2b52,[s*.093,.006,0],[s*.118,.012,-.10],.005)}rod(f,0x3a2b52,[-.012,.010,.004],[.012,.010,.004],.0055);bake(f).castShadow=false;glasses.visible=false
  }
  // The break: the exercise book flaps its covers, flies once round the lamp and sits down on his head as a hat.
  const HAT=14,V=new T.Vector3(),W=new T.Vector3();
  function wings(){
    if(bird)return bird;bird=new T.Group();bird.name='Book with wings';const map=book.children[book.children.length-1].material.map;
    for(const s of [-1,1]){const hinge=new T.Group(),g=group(hinge);box(g,0x3f86c4,s*.112,0,0,.224,.010,.30,.003);bake(g).castShadow=false;
      const leaf=new T.PlaneGeometry(.205,.27).rotateX(-PI/2),uv=leaf.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*.5+(s>0?.5:0));
      const m=new T.Mesh(leaf,new T.MeshLambertMaterial({map}));m.position.set(s*.108,.008,0);m.userData.keep=true;hinge.add(m);bird.add(hinge)}
    bird.visible=false;return bird
  }
  function lands(){if(!trip)return;trip=null;if(bird){bird.removeFromParent();bird.visible=false}}
  function soar(dt,t){
    const m=models[trip.h],head=m&&m.points&&m.points.crown;trip.t+=dt;if(!head||trip.t>FLY+HAT||game&&game.now.who===trip.h){lands();return}
    const [a,b]=bird.children,u=trip.t/FLY;
    if(u<1){
      if(bird.parent!==scene)scene.add(bird);const flap=.35+.75*sin(trip.t*17);a.rotation.z=-flap;b.rotation.z=flap;
      const e=max(0,(u-.6)/.4),k=e*e*(3-2*e),r=.42*min(1,u*3),w=u*9.5;W.set(seat.x-.25+r*sin(w),.85+.95*min(1,u*2.2)+.05*sin(trip.t*17),seat.z+r*cos(w)*.8);head.getWorldPosition(V);V.y+=.03;bird.position.copy(W).lerp(V,k);bird.rotation.set(0,w+PI/2+(1-k)*.2,.25*(1-k));
      if((trip.beat-=dt)<0){trip.beat=.36;tools.play('lessons-flap',W,.8)}
    }else{
      if(bird.parent!==head){head.add(bird);tools.play('lessons-hat',seat,1);tools.burst('stars',V.x,V.y+.1,V.z,.7);if(trip.h===tools.own())tools.say('Переменка!',1.8)}
      const [y,k]=hats[trip.h],q=trip.t-FLY,s=k*min(1,(FLY+HAT-trip.t)*4),jolt=1+.25*sin(min(1,q*3)*PI);a.rotation.z=.62-.1*sin(q*13)*max(0,1-q);b.rotation.z=-a.rotation.z;
      bird.position.set(0,y,-.01);bird.rotation.set(-.12+.05*sin(t*2),PI/2+.12,0);bird.scale.set(s,s*jolt,s);return
    }
    bird.scale.setScalar(1)
  }
  const hats={girl:[.075,.72],dog:[.075,.78],cat:[.055,.52],red:[.055,.52]};
  // On the nose of an animal. The girl does without.
  const fits={dog:[0,.010,.108,.02,1.02],cat:[0,.016,.092,-.08,.78],red:[0,.016,.092,-.08,.78]};
  function wear(h){
    if(h===worn)return;worn=h;glasses.removeFromParent();glasses.visible=false;const m=h&&fits[h]&&models[h],p=m&&m.points,at=p&&p.crown&&p.crown.parent;if(!at)return;
    const q=fits[h];at.add(glasses);glasses.position.set(q[0],q[1],q[2]);glasses.rotation.set(q[3],0,0);glasses.scale.setScalar(q[4]);glasses.visible=true
  }
  function open(){
    const s=studying();if(!s||!game){return}
    const mine=game;if(!s.open({why:'desk',seat:true,page:mine.pages.write,on(what){if(mine!==game||what==='close')return;mine.now.low=what==='ask'?0:what==='right'?mine.now.low:1;mine.feel(what)},done(){if(mine===game)mine.leave()}}))mine.leave()
  }
  const flat=()=>innerHeight<=520&&innerWidth>innerHeight?1:0;
  const shut=()=>{const s=studying();if(s&&s.seated())s.close(true)};
  return {root:null,
    update(dt,t,g){
      game=g;studio.update(dt,g);const h=g?g.now.who:'';if(h&&!book)make();if(!book)return;
      if(h&&g.now.art){
        if(!picture)picture=texture(256,192,c=>{c.fillStyle='#fffdf6';c.fillRect(0,0,256,192)});
        if(studio.paint(picture.image))picture.needsUpdate=true;
        paper.map=picture
      }else paper.map=math;
      book.visible=!!h;wear(h);if(trip)soar(dt,t);if(h&&(h===tools.own()||g.now.looking)&&g.now.side!==flat())g.now.side=flat()},
    event(what,d,q){
      const s=studying();
      if(what.indexOf('art-')===0){studio.event(what,d);return}
      if(what==='sit'&&d.drawing){q.play('lessons-chair',d,.8);q.say(d.mine?'Что нарисуем?':q.called(d.h)+' рисует!',2)}
      else if(what==='sit'){q.play('lessons-chair',d,.8);setTimeout(()=>{if(game&&game.now.who===d.h)q.play('lessons-sigh',d,d.h==='girl'?1:.7)},900);if(d.mine)q.say(d.h==='girl'?'Эх… Уроки!':'Я тоже учусь!',2);else q.say(q.called(d.h)+' делает уроки. Тс-с!',2.4)}
      else if(what==='up'){if(d.glad&&models[d.h]){lands();wings();bird.visible=true;trip={h:d.h,t:0,beat:0}}}
      else if(what==='open')open();
      else if(what==='look'){
        const pages=game.pages;
        if(!s||!s.open({seat:true,look:d.h,name:q.called(d.h),point:pages.point,done:pages.close}))pages.close()
      }
      else if(what==='page'&&s)s.read(d.page);
      else if(what==='readers'&&s)s.readers(d.heroes);
      else if(what==='point'&&s)s.point(d.i);
      else if(what==='shut'){studio.shut();shut()}
      else if(what==='book'){if(s)s.open({why:'more'})}
      else if(what==='mood'){if(d.what==='right'){q.burst('stars',d.x,1.35,d.z,.6);q.play('lessons-write',d,.6)}else if(d.what==='wrong')q.play('lessons-bonk',d,.8);else if(d.what==='end')q.burst('hearts',d.x,1.35,d.z)}
      else if(what==='lie'){q.meow(d.h,.8);if(d.mine&&s)s.prank(d.h)}
      else if(what==='tip'){if(d.h==='dog')q.woof(.7);else q.play('giggle',d,.7,{voice:0});if(d.mine&&s)s.whisper(d.h)}
      else if(what==='call'){q.woof(.7);q.say('Гав! Решим примеры? За них билетики!',3)}
    },
    clear(){studio.clear();shut();wearOff();lands();if(book)book.visible=false;game=null}
  };
  function wearOff(){if(glasses){worn='';glasses.removeFromParent();glasses.visible=false}}
}
