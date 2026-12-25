import {makePrints,makeTrack} from '../../paw-prints.js';
import {paintPaws} from '../../cat-paws.js';
import {softly} from '../roles.js';
import {floorY} from '../layout.js';

// What one sees and hears of the cats' dirty paws, see wash.js: brown socks in their own coat, a chain of small prints on the
// paving, one draw as long as there are any, and twinkles when they are clean.
const {sin,cos,hypot,random}=Math;
export function washParts({season,models}){
  const winter=season==='winter',prints=makePrints({most:30,size:.92}),track=makeTrack({most:30,life:12,fade:5}),was=[null,null];prints.tones(winter);let side=1;
  const model=h=>h==='red'?models.red&&models.red():models.cat;
  const fluff=(d,n)=>{for(let i=0;i<n;i++){const a=i*2.4+random();prints.speck(d.x+sin(a)*.05,.26+.04*random(),d.z+cos(a)*.05,sin(a)*.5,.5+.5*random(),cos(a)*.5,.007+.005*random(),.7)}};
  return {root:prints.root,
    update(dt,t,game,walk,camera){
      if(!game||!camera)return;
      if(dt>0){
        track.tick(dt);
        game.all.forEach((c,i)=>{
          const b=c.body,o=was[i];if(!b){was[i]=null;return}paintPaws(model(c.h),game.level[c.h],winter);
          if(!o){was[i]={x:b.x,z:b.z};return}const d=hypot(b.x-o.x,b.z-o.z);if(d<.15)return;o.x=b.x;o.z=b.z;
          if(d<.7&&game.stage(c.h)>1&&!b.air&&b.y<.1&&!softly(b.x,b.z)){side=-side;const s=sin(b.heading),k=cos(b.heading);track.add(b.x+k*.05*side,floorY,b.z-s*.05*side,b.heading,.5+.4*game.level[c.h],side>0)}
        })
      }
      prints.draw(track,dt,camera)
    },
    event(what,d,k){
      const g=d.own?1:.6;
      switch(what){
        case 'dirty':if(d.own){k.play('squeak',d,.4);k.say(d.stage>2?'Фу! Грязь по локти! Умойся!':'Лапки грязные! Умойся.',2)}break;
        case 'lick':k.play('lap',d,.55*g);if(d.n%2)k.burst('slobber',d.x,.28,d.z,.12);break;
        case 'rub':k.play('rub',d,.5*g);prints.twinkle(d.x,d.y+.12,d.z,.05);break;
        case 'pfu':k.play('wash-pfu',d,g);fluff(d,9);if(d.own)k.say('Тьфу! Шерсть! Не так быстро!',1.7);break;
        case 'clean':k.play('wash-shine',d,g);for(let i=0;i<8;i++)prints.twinkle(d.x+.2*sin(i*.8),d.y+.05+.05*(i%4),d.z+.2*cos(i*.8),.07,i*.06,.8);track.vanish();if(d.own){k.meow(d.who,.6);k.say('Чистый! Как новенький!',1.8)}break;
        case 'help':k.play('lap',d,.7*g);if(k.own()==='dog')k.say('Лили поможет!',1.2);break;
        case 'boop':k.play('wash-boop',d,1);k.burst('stars',d.x,.45,d.z,.5);k.play('giggle',d,.6,{voice:d.who==='red'?3:2});if(d.own||k.own()==='dog')k.say('Я сам!',1.3);break
      }
    },
    clear(){track.clear();prints.clear()},
    dispose(){prints.dispose()}}
}
const ink='#5f3a30',icon=(id,b)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${b}</g></symbol>`;
// A cat's paw held up, brown at the bottom, and a tongue. For the medal and the button the same picture.
const leg='<path d="M40 62V38Q40 32 45 28 52 20 47 12 41 4 32 5 21 5 17 13 14 21 21 28 25 32 25 38V62Z" fill="#f7ead6"/>',mud='<path d="M17 13Q21 5 32 5 41 4 47 12 50 17 48 22 43 19 39 23 34 18 29 23 24 19 17 22 15 17 17 13Z" fill="#7a5034" stroke="none"/><g fill="#5c3d28" stroke="none"><circle cx="24" cy="12" r="3"/><circle cx="32" cy="9.500" r="3"/><circle cx="40" cy="12" r="3"/></g>';
export const washIcons=icon('wash',leg+mud+'<path d="M52 34q9 12 0 17-10-4 0-17Z" fill="#5cc8f2"/><path d="M12 36q7 10 0 13-8-3 0-13Z" fill="#5cc8f2"/>')+
  icon('wash-lick',leg+mud+'<path d="M4 44Q4 34 14 34 26 34 34 24 42 20 45 27 47 34 38 42 28 53 14 54 4 53 4 44Z" fill="#ff8f9b"/><path d="M14 44Q27 43 37 31" fill="none" stroke="#c9535c" stroke-width="2.400"/>');
export const washGaps={'wash-pfu':.8,'wash-shine':1,'wash-boop':.5};
export const washRecipes=({tone,puff,chime})=>({
  'wash-pfu'(t,g){for(const a of [0,.22,.42]){puff(t+a,1500,.10,.26*g,{to:700,q:.9,attack:.006});tone(t+a,240,.07,.10*g,{to:150,attack:.005})}},
  'wash-shine'(t,g){[1319,1568,2093,2637].forEach((hz,i)=>chime(t+i*.08,hz,.35,.05*g))},
  'wash-boop'(t,g){tone(t,300,.09,.26*g,{to:520,attack:.004});tone(t+.09,620,.16,.16*g,{to:480,type:'triangle',attack:.01})}
});
