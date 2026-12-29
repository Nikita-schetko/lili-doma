// The later games of the flat, their rules. The place in this list goes over the network: new ones go to
// the end. `NAME.js` has the rules, `NAME-parts.js` models, pictures and sounds, see shows.js.
import {makeBunk,bunkMedals} from './bunk.js';
import {makeLessons,lessonsMedals} from './lessons.js';
import {makeHall,hallMedals} from './hall.js';
import {makeBlocks,blocksMedals} from './blocks.js';
import {makeTunes,tunesMedals} from './tunes.js';
import {makeSpeaker,speakerMedals} from './speaker.js';
import {makeShelf,shelfMedals} from './shelf.js';
import {makeCinema,cinemaMedals} from './cinema.js';
import {makeTag,tagMedals} from './tag.js';
import {makeHide,hideMedals} from './hide.js';
import {makeStrings,stringsMedals} from './strings.js';
import {makePancakes,pancakesMedals} from './pancakes.js';
import {makeDen,denMedals} from './den.js';
import {makeSpa,spaMedals} from './spa.js';
import {makePaint,paintMedals} from './paint.js';
export const rules=[
  ['bunk',makeBunk],
  ['lessons',makeLessons],
  ['hall',makeHall],
  ['blocks',makeBlocks],
  ['tunes',makeTunes],
  ['speaker',makeSpeaker],
  ['shelf',makeShelf],
  ['cinema',makeCinema],
  ['tag',makeTag],
  ['hide',makeHide],
  ['strings',makeStrings],
  ['pancakes',makePancakes],
  ['den',makeDen],
  ['spa',makeSpa],
  ['paint',makePaint]
];
export const medals=[].concat(bunkMedals,lessonsMedals,hallMedals,blocksMedals,tunesMedals,speakerMedals,shelfMedals,cinemaMedals,tagMedals,hideMedals,stringsMedals,pancakesMedals,denMedals,spaMedals,paintMedals);
