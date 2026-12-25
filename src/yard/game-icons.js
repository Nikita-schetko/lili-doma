// Pictures for the buttons and bubbles of the games in games.js. Every game keeps its own
// in a file `icons-….js` as one string of <symbol id="NAME-icon" viewBox="0 0 64 64">, drawn
// like those in antic-icons.js: one big shape first, a story second.
import {rolesIcons} from './icons-roles.js';
import {slideIcons} from './icons-slide.js';
import {kittenIcons} from './icons-kitten.js';
import {snowmanIcons} from './icons-snowman.js';
import {liliIcons} from './icons-lili.js';
import {girlIcons} from './icons-girl.js';
import {doorIcons} from './icons-door.js';
import {grandIcons} from './icons-grand.js';
import {sledIcons} from './icons-sled.js';
import {nookIcons} from '../icons-nook.js';
import {nookIconsB} from '../icons-nook-b.js';
import {nookIconsA} from '../icons-nook-a.js';
import {mudIcons} from './icons-mud.js';
import {calmIcons} from './icons-calm.js';
import {icons} from './play/shows.js';
import {icons as flat} from '../home/shows.js';
export const gameIcons=[rolesIcons,slideIcons,kittenIcons,snowmanIcons,liliIcons,girlIcons,doorIcons,grandIcons,mudIcons,calmIcons,nookIcons,nookIconsA,nookIconsB,sledIcons,icons,flat].join('');
