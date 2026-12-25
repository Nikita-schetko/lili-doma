// Sounds of the later games (games.js), cooked in the kitchen of yard-sounds.js.
// `gaps` says after how many seconds the same sound may come again. A recipe gets the time t
// and the loudness g: recipes.name=(t,g,{note,voice,n})=>{...}. The tools of `kitchen`:
// tone(t,hz,seconds,loud,{to,type,attack,trill}), puff(t,hz,seconds,loud,{to,q,type,attack}),
// throat, flutter, spring, chime(t,hz,seconds,loud). Soft and short, nothing sharp.
import {slideGaps,slideRecipes} from './slide-sounds.js';
import {kittenGaps,kittenSounds} from './kitten-sounds.js';
import {snowmanGaps,snowmanRecipes} from './sounds-snowman.js';
import {girlGaps,girlRecipes} from './sounds-girl.js';
import {grandGaps,grandRecipes} from './grand-sounds.js';
import {nookGaps,nookRecipes} from '../nook-sounds-b.js';
import {sledGaps,sledRecipes} from './sled-sounds.js';
import {liftGaps,liftRecipes} from './lift-sounds.js';
import {calmGaps,calmRecipes} from './sounds-calm.js';
import {gaps as playGaps,recipes as playRecipes} from './play/shows.js';
import {gaps as flatGaps,recipes as flatRecipes} from '../home/shows.js';
export const gaps=Object.assign({whine:.5,pads:.08},slideGaps,kittenGaps,snowmanGaps,girlGaps,grandGaps,liftGaps,calmGaps,sledGaps,nookGaps,playGaps,flatGaps);
export function moreRecipes(kitchen){return Object.assign({
  // One pad after the other begins to glow: a soft little ladder of notes, see paws-veil.js.
  pads(t,g,{note=0}={}){const k=[523,587,659,784,880,1047,1175,1319,1568,2093][Math.min(9,note)];kitchen.chime(t,k,.55,.11*g);kitchen.tone(t,k/2,.22,.05*g,{type:'triangle',attack:.02})},
  // «Мм-м?» through the nose: a dog who wants something and is far too polite to bark.
  whine(t,g){const {throat,puff}=kitchen;throat(t,.42,.2*g,{type:'triangle',pitch:[[0,640],[.35,930],[.7,860],[1,1010]],mouth:[[0,700],[.5,1150],[1,900]],rough:.08,hold:.6,attack:.07,q:1.5,top:2600});puff(t+.02,1500,.3,.02*g,{to:2300,attack:.1})}
},slideRecipes(kitchen),kittenSounds(kitchen),snowmanRecipes(kitchen),girlRecipes(kitchen),grandRecipes(kitchen),liftRecipes(kitchen),calmRecipes(kitchen),sledRecipes(kitchen),nookRecipes(kitchen),playRecipes(kitchen),flatRecipes(kitchen))}
