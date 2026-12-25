// The later games of the yard: models, pictures and sounds, one file for each, in the order of rules.js.
import {snowParts,snowIcons,snowGaps,snowRecipes} from './snow-parts.js';
import {battleParts,battleIcons,battleGaps,battleRecipes} from './battle-parts.js';
import {bikeParts,bikeIcons,bikeGaps,bikeRecipes} from './bike-parts.js';
import {sleighParts,sleighIcons,sleighGaps,sleighRecipes} from './sleigh-parts.js';
import {swingParts,swingIcons,swingGaps,swingRecipes} from './swing-parts.js';
import {spinParts,spinIcons,spinGaps,spinRecipes} from './spin-parts.js';
import {climbParts,climbIcons,climbGaps,climbRecipes} from './climb-parts.js';
import {gymParts,gymIcons,gymGaps,gymRecipes} from './gym-parts.js';
import {seekParts,seekIcons,seekGaps,seekRecipes} from './seek-parts.js';
import {marksParts,marksIcons,marksGaps,marksRecipes} from './marks-parts.js';
import {washParts,washIcons,washGaps,washRecipes} from './wash-parts.js';
import {wormParts,wormIcons,wormGaps,wormRecipes} from './worm-parts.js';
import {kidsParts,kidsIcons,kidsGaps,kidsRecipes} from './kids-parts.js';
import {hoopParts,hoopIcons,hoopGaps,hoopRecipes} from './hoop-parts.js';
import {bellsParts,bellsIcons,bellsGaps,bellsRecipes} from './bells-parts.js';
import {slipParts,slipIcons,slipGaps,slipRecipes} from './slip-parts.js';
import {sumsParts,sumsIcons,sumsGaps,sumsRecipes} from './sums-parts.js';
import {statueParts,statueIcons,statueGaps,statueRecipes} from './statue-parts.js';
import {potatoParts,potatoIcons,potatoGaps,potatoRecipes} from './potato-parts.js';
import {huntParts,huntIcons,huntGaps,huntRecipes} from '../hunt-parts.js';
import {catsParts,catsIcons,catsGaps,catsRecipes} from './cats-parts.js';
export const shows=[
  ['snow',snowParts],
  ['battle',battleParts],
  ['bike',bikeParts],
  ['sleigh',sleighParts],
  ['swing',swingParts],
  ['spin',spinParts],
  ['climb',climbParts],
  ['gym',gymParts],
  ['seek',seekParts],
  ['marks',marksParts],
  ['wash',washParts],
  ['worm',wormParts],
  ['kids',kidsParts],
  ['hoop',hoopParts],
  ['bells',bellsParts],
  ['slip',slipParts],
  ['sums',sumsParts],
  ['statue',statueParts],
  ['potato',potatoParts],
  ['hunt',huntParts],
  ['cats',catsParts]
];
export const icons=[snowIcons,battleIcons,bikeIcons,sleighIcons,swingIcons,spinIcons,climbIcons,gymIcons,seekIcons,marksIcons,washIcons,wormIcons,kidsIcons,hoopIcons,bellsIcons,slipIcons,sumsIcons,statueIcons,potatoIcons,huntIcons,catsIcons].join('');
export const gaps=Object.assign({},snowGaps,battleGaps,bikeGaps,sleighGaps,swingGaps,spinGaps,climbGaps,gymGaps,seekGaps,marksGaps,washGaps,wormGaps,kidsGaps,hoopGaps,bellsGaps,slipGaps,sumsGaps,statueGaps,potatoGaps,huntGaps,catsGaps);
export const recipes=kitchen=>Object.assign({},snowRecipes(kitchen),battleRecipes(kitchen),bikeRecipes(kitchen),sleighRecipes(kitchen),swingRecipes(kitchen),spinRecipes(kitchen),climbRecipes(kitchen),gymRecipes(kitchen),seekRecipes(kitchen),marksRecipes(kitchen),washRecipes(kitchen),wormRecipes(kitchen),kidsRecipes(kitchen),hoopRecipes(kitchen),bellsRecipes(kitchen),slipRecipes(kitchen),sumsRecipes(kitchen),statueRecipes(kitchen),potatoRecipes(kitchen),huntRecipes(kitchen),catsRecipes(kitchen));
