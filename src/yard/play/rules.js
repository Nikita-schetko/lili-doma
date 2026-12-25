// The later games of the yard, their rules. The place in this list goes over the network: new ones go to
// the end. `NAME.js` has the rules, `NAME-parts.js` models, pictures and sounds, see shows.js.
import {makeSnow,snowMedals} from './snow.js';
import {makeBattle,battleMedals} from './battle.js';
import {makeBike,bikeMedals} from './bike.js';
import {makeSleigh,sleighMedals} from './sleigh.js';
import {makeSwing,swingMedals} from './swing.js';
import {makeSpin,spinMedals} from './spin.js';
import {makeClimb,climbMedals} from './climb.js';
import {makeGym,gymMedals} from './gym.js';
import {makeSeek,seekMedals} from './seek.js';
import {makeMarks,marksMedals} from './marks.js';
import {makeWash,washMedals} from './wash.js';
import {makeWorm,wormMedals} from './worm.js';
import {makeKids,kidsMedals} from './kids.js';
import {makeHoop,hoopMedals} from './hoop.js';
import {makeBells,bellsMedals} from './bells.js';
import {makeSlip,slipMedals} from './slip.js';
import {makeSums,sumsMedals} from './sums.js';
import {makeStatue,statueMedals} from './statue.js';
import {makePotato,potatoMedals} from './potato.js';
import {makeHuntHelp} from '../hunt-help.js';
import {makeCats,catsMedals} from './cats.js';
export const rules=[
  ['snow',makeSnow],
  ['battle',makeBattle],
  ['bike',makeBike],
  ['sleigh',makeSleigh],
  ['swing',makeSwing],
  ['spin',makeSpin],
  ['climb',makeClimb],
  ['gym',makeGym],
  ['seek',makeSeek],
  ['marks',makeMarks],
  ['wash',makeWash],
  ['worm',makeWorm],
  ['kids',makeKids],
  ['hoop',makeHoop],
  ['bells',makeBells],
  ['slip',makeSlip],
  ['sums',makeSums],
  ['statue',makeStatue],
  ['potato',makePotato],
  // What friends do for a cat who hunts, and all that his hunt has to tell. His medals are in hunt.js.
  ['hunt',makeHuntHelp],
  ['cats',makeCats]
];
export const medals=[].concat(snowMedals,battleMedals,bikeMedals,sleighMedals,swingMedals,spinMedals,climbMedals,gymMedals,seekMedals,marksMedals,washMedals,wormMedals,kidsMedals,hoopMedals,bellsMedals,slipMedals,sumsMedals,statueMedals,potatoMedals,catsMedals);
