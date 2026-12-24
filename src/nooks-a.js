import {carton} from './nook-carton.js';
import {roll} from './nook-rug.js';
import {curtain} from './nook-curtain.js';
import {pram} from './nook-pram.js';
import {closet} from './nook-closet.js';

// Living room, hall, balcony: a carton to wear, a rug to be rolled up in, the curtain, the doll's
// pram, the wardrobe. Each has a file of its own, nook-a-kit.js is what they share, the pictures of
// the button are in icons-nook-a.js. The order goes over the network, see nooks-list.js.
export const nooksA=[carton,roll,curtain,pram,closet];
