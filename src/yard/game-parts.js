// What one sees and hears of the games in games.js, one part for each, under the same name.
// `make({season,lightDevice,reduced,models})` gives {root,update,event,clear?,dispose?}:
//   root           a group, put into the scene of the yard. Few meshes: see the budget in YARD.md
//   update(dt,t,game,walk,camera)  every frame, also while the game rests
//   clear()        the yard is left, at any moment: nothing of it stays on the page. A veil, a second
//                  button, a class on the HUD. After that no update() and no event() comes any more
//   event(what,d,tools)  what the game said with emit(). tools: play(sound,at,gain), burst(kind,x,y,z,gain),
//                  hearts(x,y,z), say(text,seconds), flash(), winter, own() (my hero), loud(at)
// `models` are the heroes {girl,dog,cat,red()}: read `points` from them, do not change them.
import {makeSlideParts} from './slide-parts.js';
import {makeKittenParts} from './kitten-parts.js';
import {makeSnowmanParts} from './snowman-parts.js';
import {makePawsParts} from './paws-parts.js';
import {girlParts,petParts} from './girl-parts.js';
import {doorParts} from './door-parts.js';
import {grandParts} from './grand-parts.js';
import {makeMudParts} from './mud-parts.js';
import {makeSledParts} from './sled-parts.js';
import {shows} from './play/shows.js';
export const parts=[
  ['slide',makeSlideParts],
  ['kitten',makeKittenParts],
  ['snowman',makeSnowmanParts],
  ['lili',makePawsParts],
  ['girl',girlParts],
  ['pets',petParts],
  ['door',doorParts],
  ['grand',grandParts],
  ['mud',makeMudParts],
  ['sled',makeSledParts]
].concat(shows);
export function makeParts(options,made=parts){
  const all=made.map(([name,make])=>Object.assign({name},make(options)));
  // Thirty parts, and of most of them nothing is in the picture. Then every fourth picture will do for them, with the time of all
  // four: `unseen(root)` of yard-stage.js knows it. Whoever is played, or has just had something to show, is asked every time.
  const naps=all.map((p,i)=>({n:i,late:0,off:false,till:0}));let now=0;
  return {roots:all.map(p=>p.root).filter(Boolean),
    update(dt,t,walk,camera,unseen){
      now+=dt;const G=walk.games;
      for(let i=0;i<all.length;i++){
        const p=all[i],q=naps[i];if(!p.update)continue;
        if(q.off&&q.till<now&&q.late+dt<.12&&!(G&&G.lively&&G.lively(p.name))&&++q.n%4){q.late+=dt;continue}
        p.update(dt+q.late,t,G?G.show?G.show(p.name):G.find(p.name):null,walk,camera);q.late=0;q.off=!!unseen&&!!p.root&&unseen(p.root)
      }
    },
    event(d,tools){for(let i=0;i<all.length;i++){const p=all[i];if(p.name===d.game){naps[i].till=now+1.5;if(p.event)p.event(d.what,d,tools)}}},
    clear(){for(const p of all)if(p.clear)p.clear()},
    dispose(){for(const p of all)if(p.dispose)p.dispose()}}
}
