import * as T from 'three';
import {group,box,torus,rod,bake,texture} from '../kit.js';
import {page} from './lessons.js';
import {studying} from '../study.js';
// Homework at the desk: what one sees and hears of it, its pictures and sounds. See shows.js beside it. The desk and
// the chair are those of the room (playroom.js). Of its own there are an open exercise book with a pencil and a pair
// of round glasses for an animal who does the sums. Nobody sits there: nothing of it is drawn.
const {PI,sin,cos,abs,max,min}=Math;
const symbol=(id,b)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="#5f3a30" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${b}</g></symbol>`;
export const lessonsIcons=
  symbol('lessons-five','<path d="M8 8H50Q56 8 56 14V50Q56 56 50 56H8Z" fill="#fffdf2"/><path d="M8 20H56M8 32H56M8 44H56" stroke="#a9d4ee" stroke-width="2"/><path d="M34 15H22L20 30Q34 24 36 36 36 48 20 46" fill="none" stroke="#e6535a" stroke-width="5.500"/><path d="M43 24V38M36.500 31H49.500" fill="none" stroke="#e6535a" stroke-width="4.500"/>')+
  symbol('lessons-topic','<path d="M4 24 32 12 60 24 32 36Z" fill="#5b6fd0"/><path d="M16 30V44Q32 54 48 44V30L32 37Z" fill="#7f91ea"/><path d="M56 26V42" fill="none"/><circle cx="56" cy="45" r="4" fill="#ffcf4d"/>')+
  symbol('lessons-lie','<path d="M6 44H58L52 58H12Z" fill="#fffdf2"/><path d="M10 40C10 26 22 22 34 24 46 22 56 30 54 42 52 48 14 48 10 40Z" fill="#efe0cb"/><path d="M13 32 12 16 22 23ZM31 23 40 14 41 28Z" fill="#8b7b77"/><path d="M18 34q3 3 6 0M29 34q3 3 6 0M52 38Q62 34 58 24" fill="none"/>')+
  symbol('lessons-tip','<path d="M6 10H48Q54 10 54 16V32Q54 38 48 38H28L16 50V38H12Q6 38 6 32Z" fill="#fff"/><path d="M18 24H28M23 19V29M34 21H44M34 27H44" fill="none" stroke="#3f86c4" stroke-width="4"/><path d="M44 58Q48 46 58 48" fill="none" stroke="#e6535a" stroke-width="4"/>');
export const lessonsGaps={'lessons-sigh':1,'lessons-write':.5,'lessons-chair':.3};
export const lessonsRecipes=({tone,puff,throat})=>({
  // «Эх!» From the very bottom of the heart.
  'lessons-sigh'(t,g){throat(t,.5,.10*g,{type:'triangle',pitch:[[0,330],[.3,390],[1,190]],mouth:[[0,520],[.3,1000],[1,380]],rough:.3,hold:.5,attack:.12,q:1,top:2200});puff(t+.1,1300,.6,.16*g,{to:420,q:.6,attack:.12})},
  'lessons-write'(t,g){for(let i=0;i<5;i++)puff(t+i*.09,2600+i%2*700,.06,.07*g,{to:1900,q:2,attack:.008})},
  'lessons-chair'(t,g){tone(t,240,.12,.10*g,{to:310,type:'triangle',attack:.03,trill:27});puff(t+.05,420,.1,.24*g,{to:200,attack:.006})}
});
export function lessonsParts({scene,models,tools}){
  let book=null,glasses=null,worn='',game=null,told='';const seat={x:7.1,z:-4.06};
  function make(){
    if(book)return;
    const sheet=texture(256,160,g=>{g.fillStyle='#fffdf4';g.fillRect(0,0,256,160);g.strokeStyle='#a9d4ee';g.lineWidth=1.5;for(let i=0;i<256;i+=13){g.beginPath();g.moveTo(i,0);g.lineTo(i,160);g.stroke()}for(let i=0;i<160;i+=13){g.beginPath();g.moveTo(0,i);g.lineTo(256,i);g.stroke()}
      g.fillStyle='#33507a';g.font='bold 26px sans-serif';g.fillText('8 + 5 = 13',12,40);g.fillText('9 − 4 = 5',12,79);g.fillText('7 + 6 =',12,118);g.fillStyle='#d3434a';g.font='bold 40px sans-serif';g.fillText('5+',188,60);g.strokeStyle='#c98a55';g.lineWidth=4;g.beginPath();g.moveTo(133,0);g.lineTo(133,160);g.stroke()});
    book=new T.Group();const leaf=new T.Mesh(new T.PlaneGeometry(.42,.27).rotateX(-PI/2),new T.MeshLambertMaterial({map:sheet}));leaf.position.y=.012;leaf.userData.keep=true;
    const hard=group(book);box(hard,0x3f86c4,0,.004,0,.45,.012,.30,.003);rod(hard,0xffc62e,[.10,.022,.06],[.24,.022,.11],.006);rod(hard,0xe6535a,[.24,.022,.11],[.262,.022,.118],.0065);bake(hard);book.add(leaf);
    // Upright for whoever sits there and looks towards the wall.
    book.position.set(page.x+.09,.776,page.z);book.rotation.y=PI/2+.06;book.visible=false;scene.add(book);
    glasses=new T.Group();const f=group(glasses);for(const s of [-1,1]){torus(f,0x3a2b52,s*.052,0,0,.041,.0075);rod(f,0x3a2b52,[s*.093,.006,0],[s*.118,.012,-.10],.005)}rod(f,0x3a2b52,[-.012,.010,.004],[.012,.010,.004],.0055);bake(f).castShadow=false;glasses.visible=false
  }
  // On the nose of an animal. The girl does without.
  const fits={dog:[0,.036,.128,-.10,1.12],cat:[0,.016,.092,-.08,.78],red:[0,.016,.092,-.08,.78]};
  function wear(h){
    if(h===worn)return;worn=h;glasses.removeFromParent();glasses.visible=false;const m=h&&fits[h]&&models[h],p=m&&m.points,at=p&&p.crown&&p.crown.parent;if(!at)return;
    const q=fits[h];at.add(glasses);glasses.position.set(q[0],q[1],q[2]);glasses.rotation.set(q[3],0,0);glasses.scale.setScalar(q[4]);glasses.visible=true
  }
  function open(){
    const s=studying();if(!s||!game){return}
    const mine=game;if(!s.open({why:'desk',seat:true,on(what){if(mine===game&&what!=='close')mine.feel(what)},done(){if(mine===game)mine.leave()}}))mine.leave()
  }
  const shut=()=>{const s=studying();if(s&&s.showing()&&s.seated())s.close()};
  return {root:null,
    update(dt,t,g){game=g;const h=g?g.now.who:'';if(h&&!book)make();if(!book)return;book.visible=!!h;wear(h)},
    event(what,d,q){
      const s=studying();
      if(what==='sit'){q.play('lessons-chair',d,.8);setTimeout(()=>{if(game&&game.now.who===d.h)q.play('lessons-sigh',d,d.h==='girl'?1:.7)},900);if(d.mine)q.say(d.h==='girl'?'Эх… Уроки!':'Я тоже учусь!',2);else q.say(({girl:'Девочка',dog:'Лили',cat:'Винтер',red:'Рыжик'})[d.h]+' делает уроки. Тс-с!',2.4)}
      else if(what==='open')open();
      else if(what==='shut')shut();
      else if(what==='book'){if(s)s.open({why:'more'})}
      else if(what==='mood'){if(d.what==='right'){q.burst('stars',d.x,1.35,d.z,.6);q.play('lessons-write',d,.6)}else if(d.what==='end')q.burst('hearts',d.x,1.35,d.z)}
      else if(what==='lie'){q.meow(d.h,.8);if(d.mine&&s)s.prank(d.h)}
      else if(what==='tip'){if(d.h==='dog')q.woof(.7);else q.play('giggle',d,.7,{voice:0});if(d.mine&&s)s.whisper(d.h)}
      else if(what==='call'){q.woof(.7);q.say('Гав! Решим примеры? За них билетики!',3)}
    },
    clear(){shut();wearOff();if(book)book.visible=false;game=null}
  };
  function wearOff(){if(glasses){worn='';glasses.removeFromParent();glasses.visible=false}}
}
